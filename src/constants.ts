export const PLUGIN_ID = "weread-obsidian";

export const WEREAD_API = "https://weread.qq.com";
export const WEREAD_WEB = "https://weread.qq.com";

export const SYNC_BLOCK_START = "<!-- WEREAD_SYNC_START -->";
export const SYNC_BLOCK_END = "<!-- WEREAD_SYNC_END -->";

export const WEREAD_DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export const API_ENDPOINTS = {
  userNotebooks: "/api/user/notebook",
  bookInfo: "/web/book/info",
  chapterInfos: "/web/book/chapterInfos",
  bookmarklist: "/web/book/bookmarklist",
  reviews: "/web/review/list",
  bookProgress: "/web/book/getProgress",
} as const;
