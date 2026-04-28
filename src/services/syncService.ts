import { App } from "obsidian";
import { type WereadPluginSettings } from "../settings";
import type { WereadClient } from "./wereadClient";
import { MarkdownRenderer } from "./markdownRenderer";
import { VaultWriter } from "./vaultWriter";
import { sanitizeFilename } from "../utils/sanitizeFilename";
import type { ErrorCategory, FailedBook, SyncResult, WereadBook, WereadHighlight, WereadReview } from "../types";
import { createLogger } from "../utils/logger";

const log = createLogger("SyncService");

function classifyError(e: unknown): ErrorCategory {
  const msg = String(e).toLowerCase();
  if (msg.includes("net::") || msg.includes("econn") || msg.includes("fetch") || msg.includes("network") || msg.includes("timeout")) {
    return "network";
  }
  if (msg.includes("401") || msg.includes("403") || msg.includes("cookie") || msg.includes("unauthorized")) {
    return "auth";
  }
  if (msg.includes("parse") || msg.includes("json") || msg.includes("syntax") || msg.includes("unexpected token")) {
    return "parse";
  }
  if (msg.includes("vault") || msg.includes("file") || msg.includes("permission") || msg.includes("write")) {
    return "vault";
  }
  return "unknown";
}

function makeFailedBook(bookId: string, title: string, e: unknown): FailedBook {
  return {
    bookId,
    title,
    reason: String(e),
    category: classifyError(e),
  };
}

export class SyncService {
  private renderer: MarkdownRenderer;
  private vaultWriter: VaultWriter;

  constructor(
    private app: App,
    private settings: WereadPluginSettings,
    private client: WereadClient,
  ) {
    this.renderer = new MarkdownRenderer();
    this.vaultWriter = new VaultWriter(app, settings);
  }

  async runSync(
    onProgress?: (msg: string) => void,
    bookIds?: string[],
    preloadedBooks?: WereadBook[],
  ): Promise<SyncResult> {
    const syncAt = new Date().toISOString();
    const result: SyncResult = {
      totalBooks: 0,
      syncedBooks: 0,
      skippedBooks: 0,
      failedBooks: [],
      syncAt,
    };

    const notify = (msg: string) => {
      log.info(msg);
      onProgress?.(msg);
    };

    let books: WereadBook[];
    if (preloadedBooks) {
      books = preloadedBooks;
      notify(`使用预加载的 ${books.length} 本书`);
    } else {
      notify("正在获取书籍列表...");
      try {
        books = await this.client.getBooks();
      } catch (e) {
        const msg = `获取书籍列表失败: ${e}`;
        notify(msg);
        log.error(msg, e);
        return { ...result, failedBooks: [makeFailedBook("", "全部", e)] };
      }
    }

    result.totalBooks = books.length;
    notify(`找到 ${books.length} 本书，开始同步...`);

    const filteredBooks = bookIds
      ? books.filter((b) => bookIds.includes(b.bookId))
      : books;

    notify(`将同步 ${filteredBooks.length} 本`);

    const template = this.settings.noteTemplate;

    for (let i = 0; i < filteredBooks.length; i++) {
      const book = filteredBooks[i];
      notify(`(${i + 1}/${books.length}) ${book.title}`);

      try {
        const highlights = await this.client.getHighlights(book.bookId);
        const reviews = await this.client.getReviews(book.bookId);
        const chapters = await this.client.getChapters(book.bookId);
        const bookInfo = await this.client.getBookInfo(book.bookId);
        const progress = await this.client.getReadingProgress(book.bookId);

        const mergedBook = {
          ...bookInfo,
          ...book,
          readingTime: progress.readingTime || bookInfo.readingTime || book.readingTime || 0,
          progress: progress.progress || bookInfo.progress || book.progress || 0,
        };

        const { mergedHighlights, bookReviews } = this.mergeNotesIntoHighlights(
          highlights,
          reviews,
        );

        const coverPath = this.settings.coverDownloadEnabled
          ? `${this.settings.syncFolder}/covers/${sanitizeFilename(book.title)}.jpg`
          : "";

        const fileContent = this.renderer.render(
          {
            book: mergedBook,
            highlights: mergedHighlights,
            reviews: bookReviews,
            chapters,
            lastSyncAt: syncAt,
            coverPath,
          },
          template,
        );

        const filename = this.buildFilename(book);
        const filePath = `${this.settings.syncFolder}/${filename}.md`;

        await this.vaultWriter.writeFile(filePath, fileContent);

        if (i < books.length - 1) {
          await this.applyRateLimit(i + 1, books.length);
        }

        result.syncedBooks++;
      } catch (e) {
        const fb = makeFailedBook(book.bookId, book.title, e);
        result.failedBooks.push(fb);
        log.error(`❌ ${book.title} (${fb.category})`, e);
      }
    }

    notify(`完成: ${result.syncedBooks}/${result.totalBooks}`);
    return result;
  }

  private buildFilename(book: { title: string; author?: string; category?: string; bookId: string }): string {
    const category = book.category ?? "未分类";
    const author = book.author ?? "未知作者";
    const title = sanitizeFilename(book.title);

    const filename = this.settings.filenameTemplate
      .replace(/{{category}}/g, sanitizeFilename(category))
      .replace(/{{author}}/g, sanitizeFilename(author))
      .replace(/{{title}}/g, title)
      .replace(/{{bookId}}/g, book.bookId);

    return sanitizeFilename(filename);
  }

  /**
   * Merge paragraph-level thoughts/reviews into highlights as notes.
   * - type=4 reviews are book-level → kept in reviews list
   * - All other reviews (paragraph thoughts) → matched to highlights by abstract == markText,
   *   or added as standalone notes if no matching highlight found.
   *   Paragraph thoughts also remain in the reviews list so they appear in the 书评 section.
   */
  private mergeNotesIntoHighlights(
    highlights: WereadHighlight[],
    reviews: WereadReview[],
  ): { mergedHighlights: WereadHighlight[]; bookReviews: WereadReview[] } {
    const mergedHighlights = highlights.map((hl) => ({ ...hl }));
    // All reviews pass through to the 书评 section
    const bookReviews: WereadReview[] = [...reviews];

    for (const review of reviews) {
      if (review.type === 4) continue;

      const abstract = (review.abstract ?? "").trim();
      if (!abstract) continue;

      const matchedHl = mergedHighlights.find(
        (hl) => hl.markText.trim() === abstract,
      );
      if (matchedHl) {
        matchedHl.note = review.content;
      } else {
        mergedHighlights.push({
          id: review.id,
          bookId: review.bookId,
          chapterUid: review.chapterUid,
          chapterTitle: review.chapterTitle ?? "",
          markText: abstract,
          note: review.content,
          createTime: review.createTime ?? "",
          range: review.range,
        });
      }
    }

    return { mergedHighlights, bookReviews };
  }

  private async applyRateLimit(currentIndex: number, total: number): Promise<void> {
    if (currentIndex >= total) return;

    const isLongRest =
      this.settings.rateLimitLongRestInterval > 0 &&
      currentIndex % this.settings.rateLimitLongRestInterval === 0;

    if (isLongRest) {
      const delay =
        this.settings.rateLimitLongRestDelayMin +
        Math.random() *
          (this.settings.rateLimitLongRestDelayMax - this.settings.rateLimitLongRestDelayMin);
      log.info(`长休 ${Math.round(delay)}ms (已处理 ${currentIndex}/${total} 本)`);
      await this.sleep(delay);
    } else {
      const delay =
        this.settings.rateLimitDelayMin +
        Math.random() * (this.settings.rateLimitDelayMax - this.settings.rateLimitDelayMin);
      await this.sleep(delay);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
