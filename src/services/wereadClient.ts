import { type WereadBook, type WereadHighlight, type WereadReview, type WereadChapter, type WereadUser } from "../types";

export interface WereadClient {
  getCurrentUser(): Promise<WereadUser>;
  getBooks(): Promise<WereadBook[]>;
  getHighlights(bookId: string): Promise<WereadHighlight[]>;
  getReviews(bookId: string): Promise<WereadReview[]>;
  getChapters(bookId: string): Promise<WereadChapter[]>;
  getBookInfo(bookId: string): Promise<WereadBook>;
  getReadingProgress(bookId: string): Promise<{ readingTime: number; progress: number }>;
}
