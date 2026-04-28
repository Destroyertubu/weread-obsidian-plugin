import type { RenderContext } from "./markdownRenderer";

const PREVIEW_BOOK = {
  bookId: "preview_book_001",
  title: "深度工作",
  author: "卡尔·纽波特",
  translator: "宋伟",
  cover: "https://cdn.weread.qq.com/weread/cover/preview.jpg",
  isbn: "9787210093213",
  publisher: "江西人民出版社",
  publishTime: "2017-09",
  category: "个人成长",
  categoryName: "个人成长/效率",
  intro:
    "本书介绍了深度工作的概念、价值和实践方法，帮助读者在碎片化时代重新获得专注的能力。",
  rating: 4.6,
  myRating: 5,
  status: "已读",
  progress: 100,
  readingDate: "2025-03-10",
  finishedDate: "2025-04-20",
  readingTime: 14320,
  markCount: 3,
  reviewCount: 1,
  noteCount: 2,
  sort: 1,
  updatedAt: "2026-04-20T10:00:00+08:00",
};

const PREVIEW_CHAPTERS = [
  { chapterUid: 1, title: "第一部分：深度工作的价值", level: 1, chapterIdx: 0 },
  { chapterUid: 2, title: "第一章 深度工作是稀有能力", level: 2, chapterIdx: 1 },
  { chapterUid: 3, title: "第二章 深度工作让你更高效", level: 2, chapterIdx: 2 },
];

const PREVIEW_HIGHLIGHTS = [
  {
    id: "hl_preview_1",
    bookId: "preview_book_001",
    chapterUid: 2,
    chapterTitle: "第一章 深度工作是稀有能力",
    markText:
      "深度工作：在无干扰的状态下进行专注的职业活动，使个人的认知能力达到极限。这种努力能够创造新价值，提升技能，而且难以复制。",
    note: "这个定义很精准，把深度工作和普通专注区分开了。",
    style: 0,
    colorStyle: 1,
    type: 1,
    createTime: "2025-03-15T10:30:00+08:00",
    range: "10-15",
    abstract: "",
  },
  {
    id: "hl_preview_2",
    bookId: "preview_book_001",
    chapterUid: 2,
    chapterTitle: "第一章 深度工作是稀有能力",
    markText:
      "高质量工作产出 = 时间 × 专注度。当你从一项任务切换到另一项任务时，会留下'注意力残留'，持续影响你的表现。",
    note: "",
    style: 1,
    colorStyle: 2,
    type: 1,
    createTime: "2025-03-15T10:45:00+08:00",
    range: "20-22",
    abstract: "",
  },
  {
    id: "hl_preview_3",
    bookId: "preview_book_001",
    chapterUid: 3,
    chapterTitle: "第二章 深度工作让你更高效",
    markText:
      "忙碌并不代表高效。忙碌可能只是避免深度工作的一种方式。",
    note: "这句话扎心了。",
    style: 0,
    colorStyle: 1,
    type: 1,
    createTime: "2025-03-18T14:20:00+08:00",
    range: "5-6",
    abstract: "",
  },
];

const PREVIEW_REVIEWS = [
  {
    id: "rv_preview_1",
    bookId: "preview_book_001",
    content:
      "这是一本改变工作方式的书。深度工作的概念并不复杂，但真正难的是在碎片化的环境中坚持执行。推荐给所有知识工作者。",
    createTime: "2025-04-20T18:00:00+08:00",
    type: 1,
    star: 5,
  },
];

export const MOCK_DATA: RenderContext = {
  book: PREVIEW_BOOK,
  highlights: PREVIEW_HIGHLIGHTS,
  reviews: PREVIEW_REVIEWS,
  chapters: PREVIEW_CHAPTERS,
  lastSyncAt: new Date().toISOString(),
  coverPath: "Weread/covers/深度工作.jpg",
};
