export interface WereadBook {
  bookId: string;
  title: string;
  author?: string;
  translator?: string;
  cover?: string;
  coverPath?: string;
  isbn?: string;
  publisher?: string;
  publishTime?: string;
  category?: string;
  categoryName?: string;
  intro?: string;
  rating?: number;
  myRating?: number;
  status?: string;
  progress?: number;
  readingDate?: string;
  finishedDate?: string;
  readingTime?: number;
  markCount?: number;
  reviewCount?: number;
  noteCount?: number;
  sort?: number;
  updatedAt?: string;
}

export interface WereadHighlight {
  id: string;
  bookId: string;
  chapterUid?: number;
  chapterTitle?: string;
  markText: string;
  note?: string;
  style?: number;
  colorStyle?: number;
  type?: number;
  createTime?: string;
  updateTime?: string;
  range?: string;
  abstract?: string;
}

export interface WereadReview {
  id: string;
  bookId: string;
  content: string;
  abstract?: string;
  chapterUid?: number;
  chapterTitle?: string;
  createTime?: string;
  updateTime?: string;
  type?: number;
  star?: number;
  range?: string;
}

export interface WereadChapter {
  chapterUid: number;
  title: string;
  level: number;
  wordCount?: number;
  chapterIdx?: number;
}

export interface WereadNotebookItem {
  bookId: string;
  sort: number;
  reviewCount: number;
  noteCount: number;
}

export interface WereadUser {
  vid: string;
  name: string;
  avatar: string;
}

export type ErrorCategory = "network" | "auth" | "parse" | "vault" | "unknown";

export interface FailedBook {
  bookId: string;
  title: string;
  reason: string;
  category: ErrorCategory;
}

export interface SyncResult {
  totalBooks: number;
  syncedBooks: number;
  skippedBooks: number;
  failedBooks: FailedBook[];
  syncAt: string;
}

export interface SyncSnapshot {
  bookId: string;
  contentHash: string;
  lastSyncAt: string;
  markCount: number;
  reviewCount: number;
}
