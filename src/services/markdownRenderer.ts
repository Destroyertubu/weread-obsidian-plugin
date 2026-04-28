import Handlebars from "handlebars";
import type { WereadBook, WereadHighlight, WereadReview, WereadChapter } from "../types";

export interface RenderContext {
  book: WereadBook;
  highlights: WereadHighlight[];
  reviews: WereadReview[];
  chapters: WereadChapter[];
  lastSyncAt: string;
  coverPath: string;
}

interface ChapterWithMarks {
  title: string;
  chapterUid: number;
  marks: Array<{
    markText: string;
    note: string | null;
    createTime: string;
  }>;
}

interface ReviewView {
  content: string;
  createTime: string;
}

export class MarkdownRenderer {
  render(context: RenderContext, template: string): string {
    const data = this.prepareData(context);
    const compiled = Handlebars.compile(template, { noEscape: true });
    return compiled(data);
  }

  private prepareData(context: RenderContext): Record<string, unknown> {
    const { book, highlights, reviews, chapters, lastSyncAt, coverPath } = context;

    const highlightMap = new Map<number, WereadHighlight[]>();
    for (const hl of highlights) {
      const uid = hl.chapterUid ?? -1;
      if (!highlightMap.has(uid)) highlightMap.set(uid, []);
      highlightMap.get(uid)!.push(hl);
    }

    const chaptersWithMarks: ChapterWithMarks[] = chapters
      .filter((ch) => highlightMap.has(ch.chapterUid))
      .map((ch) => {
        const marks = (highlightMap.get(ch.chapterUid) ?? [])
          .slice()
          .sort((a, b) => parseRangeStart(a.range) - parseRangeStart(b.range))
          .map((hl) => ({
            markText: hl.markText,
            note: hl.note || null,
            createTime: hl.createTime ?? "",
          }));
        return {
          title: ch.title,
          chapterUid: ch.chapterUid,
          marks,
        };
      });

    // Include highlights whose chapterUid doesn't match any chapter in the
    // chapters list (e.g. two different API endpoints return different UID schemes).
    const matchedUids = new Set(chaptersWithMarks.map((ch) => ch.chapterUid));
    for (const [uid, hls] of highlightMap) {
      if (!matchedUids.has(uid)) {
        const title = hls[0]?.chapterTitle || "未分类";
        const sorted = [...hls].sort(
          (a, b) => parseRangeStart(a.range) - parseRangeStart(b.range),
        );
        chaptersWithMarks.push({
          title,
          chapterUid: uid,
          marks: sorted.map((hl) => ({
            markText: hl.markText,
            note: hl.note || null,
            createTime: hl.createTime ?? "",
          })),
        });
      }
    }

    // Sort chapters to match book reading order using chapterIdx from the
    // chapters API. Fallback chapters (with uid not in chapters list) are
    // positioned by comparing their uid to nearby known uids.
    const chapterIdxMap = new Map<number, number>();
    chapters.forEach((ch) => {
      if (ch.chapterIdx !== undefined && ch.chapterUid !== undefined) {
        chapterIdxMap.set(ch.chapterUid, ch.chapterIdx);
      }
    });
    chaptersWithMarks.sort((a, b) => {
      const aIdx = chapterIdxMap.get(a.chapterUid);
      const bIdx = chapterIdxMap.get(b.chapterUid);
      if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
      if (aIdx !== undefined) return -1;
      if (bIdx !== undefined) return 1;
      return a.chapterUid - b.chapterUid;
    });

    const reviewViews: ReviewView[] = reviews.map((r) => ({
      content: r.content,
      createTime: r.createTime ?? "",
    }));

    return {
      title: book.title,
      author: book.author ?? "",
      translator: book.translator ?? "",
      publisher: book.publisher ?? "",
      isbn: book.isbn ?? "",
      coverPath: coverPath || book.cover || "",
      category: book.category ?? "",
      rating: book.rating ?? "",
      myRating: book.myRating ?? "",
      status: book.status ?? "",
      progress: book.progress ?? 0,
      readingDate: book.readingDate ?? "",
      finishedDate: book.finishedDate ?? "",
      readingTime: book.readingTime ?? 0,
      markCount: book.markCount || highlights.length,
      reviewCount: book.reviewCount || reviews.length,
      intro: book.intro ?? "",
      sourceUrl: book.bookId
        ? `https://weread.qq.com/web/reader/${book.bookId}`
        : `https://weread.qq.com/web/search/books?keyword=${encodeURIComponent(book.title)}`,
      lastSyncAt,
      readingTimeFormatted: this.formatReadingTime(book.readingTime ?? 0),
      reviews: reviewViews,
      chapters: chaptersWithMarks,
    };
  }

  private formatReadingTime(seconds: number): string {
    if (seconds <= 0) return "0分钟";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0 && minutes > 0) return `${hours}小时${minutes}分钟`;
    if (hours > 0) return `${hours}小时`;
    return `${minutes}分钟`;
  }
}

function parseRangeStart(range?: string): number {
  if (!range) return Number.MAX_SAFE_INTEGER;
  const dash = range.indexOf("-");
  if (dash === -1) return parseInt(range, 10) || Number.MAX_SAFE_INTEGER;
  return parseInt(range.substring(0, dash), 10) || Number.MAX_SAFE_INTEGER;
}
