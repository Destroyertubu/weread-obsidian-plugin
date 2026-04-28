import { requestUrl } from "obsidian";
import { WEREAD_API, WEREAD_DEFAULT_UA, API_ENDPOINTS } from "../constants";
import { normalizeCookie } from "../utils/cookieHelper";
import type { WereadClient } from "./wereadClient";
import type {
  WereadBook,
  WereadChapter,
  WereadHighlight,
  WereadReview,
  WereadUser,
} from "../types";
import { createLogger } from "../utils/logger";

const log = createLogger("CookieWereadClient");

interface UserNotebookResponse {
  user?: { vid: string; name: string; avatar: string };
  books?: Array<{ bookId: string; [key: string]: unknown }>;
}

interface BookInfoResponse {
  bookId?: string;
  id?: string;
  title: string;
  author: string;
  translator?: string;
  cover: string;
  isbn?: string;
  publisher?: string;
  publishTime?: string;
  category?: string;
  categoryName?: string;
  intro?: string;
  rating?: { count: number; score: number };
  mprating?: number;
  status?: string;
  readProgress?: number;
  readingDate?: string;
  finishedDate?: string;
  readTime?: number;
  totalMarks?: number;
  totalReviews?: number;
  noteCount?: number;
  updated?: string;
  [key: string]: unknown;
}

interface ChapterInfosResponse {
  data: Array<{
    bookId: string;
    chapterUpdateTime?: number;
    updated: Array<{
      chapterUid: number;
      chapterIdx?: number;
      title: string;
      level: number;
      wordCount?: number;
      isMPChapter?: number;
      updateTime?: number;
    }>;
  }>;
}

interface BookmarkResponse {
  synckey?: number;
  updated?: Array<{
    bookmarkId: string;
    chapterUid: number;
    text?: string;
    markText?: string;
    note?: string;
    style?: number;
    colorStyle?: number;
    type?: number;
    createTime: number;
    range?: string;
    abstract?: string;
    chapterName?: string;
    chapterTitle?: string;
    [key: string]: unknown;
  }>;
  bookmarks?: Array<{
    bookmarkId: string;
    chapterUid: number;
    text?: string;
    markText?: string;
    note?: string;
    style?: number;
    colorStyle?: number;
    type?: number;
    createTime: number;
    range?: string;
    abstract?: string;
    chapterName?: string;
    chapterTitle?: string;
    [key: string]: unknown;
  }>;
  chapters?: Array<{
    chapterUid: number;
    title: string;
    level?: number;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

interface ReviewListResponse {
  reviews: Array<{
    reviewId: string;
    review: {
      abstract?: string;
      chapterName?: string;
      chapterUid?: number;
      content: string;
      createTime: number;
      title?: string;
      type?: number;
      range?: string;
      star?: number;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  }>;
}

export class CookieWereadClient implements WereadClient {
  private cookie: string;

  constructor(cookie: string) {
    this.cookie = normalizeCookie(cookie);
  }

  updateCookie(cookie: string): void {
    this.cookie = normalizeCookie(cookie);
  }

  private async fetch<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    let url = WEREAD_API + endpoint;
    if (params) {
      const query = new URLSearchParams(params).toString();
      url += "?" + query;
    }

    const response = await requestUrl({
      url,
      method: "GET",
      headers: {
        Cookie: this.cookie,
        "User-Agent": WEREAD_DEFAULT_UA,
      },
    });

    if (response.status !== 200) {
      throw new Error("微信读书 API 返回 " + response.status);
    }

    const body = response.json as Record<string, unknown>;
    if ((body as { errcode?: number }).errcode === -2012) {
      throw new Error("Cookie 已过期，请重新登录");
    }

    return body as T;
  }

  private async post<T>(endpoint: string, bodyObj: Record<string, unknown>): Promise<T> {
    const response = await requestUrl({
      url: WEREAD_API + endpoint,
      method: "POST",
      headers: {
        Cookie: this.cookie,
        "User-Agent": WEREAD_DEFAULT_UA,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyObj),
    });

    if (response.status !== 200) {
      throw new Error("微信读书 API 返回 " + response.status);
    }

    const body = response.json as Record<string, unknown>;
    if ((body as { errcode?: number }).errcode === -2012) {
      throw new Error("Cookie 已过期，请重新登录");
    }

    return body as T;
  }

  async getCurrentUser(): Promise<WereadUser> {
    const data = await this.fetch<UserNotebookResponse>(API_ENDPOINTS.userNotebooks);
    return data.user ?? { vid: "", name: "未知用户", avatar: "" };
  }

  async getBooks(): Promise<WereadBook[]> {
    const data = await this.fetch<UserNotebookResponse>(API_ENDPOINTS.userNotebooks);
    const notebooks = data.books ?? [];

    const books: WereadBook[] = [];
    for (const item of notebooks) {
      try {
        const info = await this.getBookInfo(item.bookId);
        books.push(info);
      } catch (e) {
        log.warn("跳过书籍 " + item.bookId + ": " + e);
      }
    }
    return books;
  }

  async getBookInfo(bookId: string): Promise<WereadBook> {
    const data = await this.fetch<BookInfoResponse>(API_ENDPOINTS.bookInfo, { bookId });
    return {
      bookId: data.bookId || (data as unknown as { id?: string }).id || "",
      title: data.title,
      author: data.author ?? "",
      translator: data.translator ?? "",
      cover: data.cover ?? "",
      isbn: data.isbn ?? "",
      publisher: data.publisher ?? "",
      publishTime: data.publishTime ?? "",
      category: data.category ?? "",
      categoryName: data.categoryName ?? "",
      intro: data.intro ?? "",
      rating: data.rating?.score ?? 0,
      myRating: data.mprating,
      status: data.status,
      progress: data.readProgress,
      readingDate: data.readingDate,
      finishedDate: data.finishedDate,
      readingTime: data.readTime,
      markCount: data.totalMarks,
      reviewCount: data.totalReviews,
      noteCount: data.noteCount,
      updatedAt: data.updated,
      sort: 0,
    };
  }

  async getChapters(bookId: string): Promise<WereadChapter[]> {
    const data = await this.post<ChapterInfosResponse>(API_ENDPOINTS.chapterInfos, {
      bookIds: [bookId],
    });
    // chapters are nested in data[i].updated for each book
    const chapters: WereadChapter[] = [];
    for (const bookData of data.data ?? []) {
      for (const ch of bookData.updated ?? []) {
        chapters.push({
          chapterUid: ch.chapterUid,
          title: ch.title,
          level: ch.level,
          wordCount: ch.wordCount,
          chapterIdx: ch.chapterIdx,
        });
      }
    }
    return chapters;
  }

  async getHighlights(bookId: string): Promise<WereadHighlight[]> {
    const data = await this.fetch<BookmarkResponse>(API_ENDPOINTS.bookmarklist, { bookId });

    // WeRead API puts bookmarks in "updated" array; fallback to "bookmarks" for older API versions
    const items: Record<string, unknown>[] =
      (data.updated as Record<string, unknown>[]) ??
      (data.bookmarks as Record<string, unknown>[]) ??
      [];

    return items.map((bm) => ({
      id: String(bm.bookmarkId ?? ""),
      bookId,
      chapterUid: (bm.chapterUid as number) ?? 0,
      chapterTitle: (bm.chapterName as string) ?? (bm.chapterTitle as string) ?? "",
      markText: (bm.markText as string) ?? (bm.text as string) ?? "",
      note: (bm.note as string) ?? "",
      style: bm.style as number | undefined,
      colorStyle: bm.colorStyle as number | undefined,
      type: bm.type as number | undefined,
      createTime: bm.createTime
        ? new Date((bm.createTime as number) * 1000).toISOString()
        : "",
      range: bm.range as string | undefined,
      abstract: bm.abstract as string | undefined,
    }));
  }

  async getReviews(bookId: string): Promise<WereadReview[]> {
    const data = await this.fetch<ReviewListResponse>(API_ENDPOINTS.reviews, {
      bookId,
      listType: "11",
      mine: "1",
      synckey: "0",
    });
    return (data.reviews ?? []).map((rv) => {
      const rd = (rv.review as Record<string, unknown> | undefined) ?? rv;
      return {
        id: String(rv.reviewId ?? ""),
        bookId,
        content: (rd.content as string) ?? "",
        abstract: (rd.abstract as string) ?? "",
        chapterUid: rd.chapterUid as number | undefined,
        chapterTitle: (rd.chapterName as string) ?? "",
        createTime: rd.createTime
          ? new Date((rd.createTime as number) * 1000).toISOString()
          : "",
        type: rd.type as number | undefined,
        range: rd.range as string | undefined,
        star: rd.star as number | undefined,
      };
    });
  }

  async getReadingProgress(bookId: string): Promise<{ readingTime: number; progress: number }> {
    try {
      const data = await this.fetch<Record<string, unknown>>(API_ENDPOINTS.bookProgress, { bookId });
      const bookData = (data.book as Record<string, unknown> | undefined) ?? data;
      return {
        readingTime: (bookData.readingTime as number) ?? 0,
        progress: (bookData.progress as number) ?? 0,
      };
    } catch {
      return { readingTime: 0, progress: 0 };
    }
  }
}
