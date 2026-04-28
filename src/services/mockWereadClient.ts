import type {
  WereadBook,
  WereadChapter,
  WereadHighlight,
  WereadReview,
  WereadUser,
} from "../types";
import type { WereadClient } from "./wereadClient";

const MOCK_USER: WereadUser = {
  vid: "12345678",
  name: "微信读书用户",
  avatar:
    "https://weread.qq.com/avatar/default.png",
};

const MOCK_BOOKS: Record<string, WereadBook> = {
  mock_book_001: {
    bookId: "mock_book_001",
    title: "深度工作",
    author: "卡尔·纽波特",
    translator: "宋伟",
    cover:
      "https://cdn.weread.qq.com/weread/cover/mock_001.jpg",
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
    markCount: 15,
    reviewCount: 2,
    noteCount: 8,
    sort: 1,
    updatedAt: "2026-04-20T10:00:00+08:00",
  },
  mock_book_002: {
    bookId: "mock_book_002",
    title: "思考，快与慢",
    author: "丹尼尔·卡尼曼",
    translator: "胡晓姣",
    cover:
      "https://cdn.weread.qq.com/weread/cover/mock_002.jpg",
    isbn: "9787508633558",
    publisher: "中信出版社",
    publishTime: "2012-07",
    category: "心理学",
    categoryName: "心理学/认知科学",
    intro:
      "诺贝尔经济学奖得主丹尼尔·卡尼曼的经典之作，揭示了人类思维的两种模式：快思考与慢思考。",
    rating: 4.5,
    myRating: 4,
    status: "在读",
    progress: 65,
    readingDate: "2025-06-01",
    readingTime: 8900,
    markCount: 22,
    reviewCount: 3,
    noteCount: 12,
    sort: 2,
    updatedAt: "2026-04-22T15:30:00+08:00",
  },
};

const MOCK_CHAPTERS: Record<string, WereadChapter[]> = {
  mock_book_001: [
    { chapterUid: 1, title: "前言", level: 1, chapterIdx: 0 },
    { chapterUid: 2, title: "第一部分：深度工作的价值", level: 1, chapterIdx: 1 },
    { chapterUid: 3, title: "第一章 深度工作是稀有能力", level: 2, chapterIdx: 2 },
    { chapterUid: 4, title: "第二章 深度工作让你更高效", level: 2, chapterIdx: 3 },
    { chapterUid: 5, title: "第二部分：如何深度工作", level: 1, chapterIdx: 4 },
    { chapterUid: 6, title: "第三章 拥抱无聊", level: 2, chapterIdx: 5 },
    { chapterUid: 7, title: "第四章 戒掉社交媒体", level: 2, chapterIdx: 6 },
    { chapterUid: 8, title: "结语", level: 1, chapterIdx: 7 },
  ],
  mock_book_002: [
    { chapterUid: 1, title: "序言", level: 1, chapterIdx: 0 },
    { chapterUid: 2, title: "第一部分：两个系统", level: 1, chapterIdx: 1 },
    { chapterUid: 3, title: "第1章 故事中的角色", level: 2, chapterIdx: 2 },
    { chapterUid: 4, title: "第2章 注意与努力", level: 2, chapterIdx: 3 },
    { chapterUid: 5, title: "第二部分：启发法与偏见", level: 1, chapterIdx: 4 },
    { chapterUid: 6, title: "第10章 小数定律", level: 2, chapterIdx: 5 },
    { chapterUid: 7, title: "第11章 锚定效应", level: 2, chapterIdx: 6 },
    { chapterUid: 8, title: "结语", level: 1, chapterIdx: 7 },
  ],
};

const MOCK_HIGHLIGHTS: Record<string, WereadHighlight[]> = {
  mock_book_001: [
    {
      id: "hl_001_1",
      bookId: "mock_book_001",
      chapterUid: 3,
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
      id: "hl_001_2",
      bookId: "mock_book_001",
      chapterUid: 3,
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
      id: "hl_001_3",
      bookId: "mock_book_001",
      chapterUid: 4,
      chapterTitle: "第二章 深度工作让你更高效",
      markText:
        "忙碌并不代表高效。忙碌可能只是避免深度工作的一种方式。",
      note: "这句话扎心了。我以前就是典型的'伪忙碌'。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-03-18T14:20:00+08:00",
      range: "5-6",
      abstract: "",
    },
    {
      id: "hl_001_4",
      bookId: "mock_book_001",
      chapterUid: 4,
      chapterTitle: "第二章 深度工作让你更高效",
      markText:
        "如果你想成为领域内的顶尖人物，你需要培养两种核心能力：快速掌握复杂工具的能力，以及在质量和速度上都达到精英水平的能力。",
      note: "",
      style: 2,
      colorStyle: 1,
      type: 1,
      createTime: "2025-03-18T14:35:00+08:00",
      range: "30-33",
      abstract: "",
    },
    {
      id: "hl_001_5",
      bookId: "mock_book_001",
      chapterUid: 6,
      chapterTitle: "第三章 拥抱无聊",
      markText:
        "如果你不能忍受无聊，你就无法进入深度工作的状态。训练自己抵抗分心的能力，就像训练肌肉一样需要持续练习。",
      note: "把专注力类比为肌肉，这个比喻很好。需要刻意练习。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-03-22T09:15:00+08:00",
      range: "15-18",
      abstract: "",
    },
    {
      id: "hl_001_6",
      bookId: "mock_book_001",
      chapterUid: 6,
      chapterTitle: "第三章 拥抱无聊",
      markText:
        "与其偶尔断网一整天，不如安排固定的上网时间。提前决定自己什么时候使用网络，然后在这些时间段之外坚决不上网。",
      note: "这个方法比完全断网更可行。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-03-22T09:30:00+08:00",
      range: "40-42",
      abstract: "",
    },
    {
      id: "hl_001_7",
      bookId: "mock_book_001",
      chapterUid: 7,
      chapterTitle: "第四章 戒掉社交媒体",
      markText:
        "不要用网络来消遣。在碎片时间里，与其刷社交媒体，不如做一些有意义的替代活动，比如阅读、思考或与朋友面对面交流。",
      note: "",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-03-25T16:00:00+08:00",
      range: "25-27",
      abstract: "",
    },
  ],
  mock_book_002: [
    {
      id: "hl_002_1",
      bookId: "mock_book_002",
      chapterUid: 3,
      chapterTitle: "第1章 故事中的角色",
      markText:
        "系统1的运行是无意识且快速的，不怎么费脑力，没有感觉，完全处于自主控制状态。系统2将注意力转移到需要费脑力的活动上来。",
      note: "系统1 = 直觉，系统2 = 理性。这个概念框架太经典了。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-05T20:00:00+08:00",
      range: "8-12",
      abstract: "",
    },
    {
      id: "hl_002_2",
      bookId: "mock_book_002",
      chapterUid: 3,
      chapterTitle: "第1章 故事中的角色",
      markText:
        "系统1的一个主要功能是维护和更新你对世界的认知模型，这个模型代表了你环境中事物的正常状态。",
      note: "",
      style: 1,
      colorStyle: 2,
      type: 1,
      createTime: "2025-06-05T20:15:00+08:00",
      range: "20-22",
      abstract: "",
    },
    {
      id: "hl_002_3",
      bookId: "mock_book_002",
      chapterUid: 4,
      chapterTitle: "第2章 注意与努力",
      markText:
        "瞳孔是心灵的窗户。当我们的大脑进行高强度思考时，瞳孔会放大。系统2的运作需要消耗大量的能量。",
      note: "瞳孔实验太有意思了。说明思考确实是消耗能量的。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-10T21:30:00+08:00",
      range: "15-18",
      abstract: "",
    },
    {
      id: "hl_002_4",
      bookId: "mock_book_002",
      chapterUid: 4,
      chapterTitle: "第2章 注意与努力",
      markText:
        "系统2在忙碌时，系统1对行为的影响更大。当你同时进行认知任务和抵抗诱惑时，你更容易屈从于诱惑。",
      note: "所以疲惫的时候更容易刷手机，有科学依据了。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-10T21:45:00+08:00",
      range: "30-32",
      abstract: "",
    },
    {
      id: "hl_002_5",
      bookId: "mock_book_002",
      chapterUid: 6,
      chapterTitle: "第10章 小数定律",
      markText:
        "小数定律：人们倾向于从小样本中得出过强的结论。我们对样本大小不够敏感，容易夸大小样本结果的一致性。",
      note: "这个认知偏差太普遍了。很多'成功学'就是基于小数定律。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-18T19:00:00+08:00",
      range: "5-8",
      abstract: "",
    },
    {
      id: "hl_002_6",
      bookId: "mock_book_002",
      chapterUid: 6,
      chapterTitle: "第10章 小数定律",
      markText:
        "随机过程的统计特征需要足够大的样本才能显现出来。但我们的系统1会自动寻找模式，即使模式根本不存在。",
      note: "",
      style: 2,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-18T19:15:00+08:00",
      range: "18-20",
      abstract: "",
    },
    {
      id: "hl_002_7",
      bookId: "mock_book_002",
      chapterUid: 7,
      chapterTitle: "第11章 锚定效应",
      markText:
        "锚定效应：人们在做出判断时会受到之前接触到的数字信息的过度影响，即使这个数字与判断任务完全无关。",
      note: "谈判中的'开高价'策略就是这个原理的应用。",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-22T20:30:00+08:00",
      range: "3-6",
      abstract: "",
    },
    {
      id: "hl_002_8",
      bookId: "mock_book_002",
      chapterUid: 7,
      chapterTitle: "第11章 锚定效应",
      markText:
        "锚定效应有两种解释：一种是有意识的调整过程，另一种是自动的启动效应。实验证明，即使给被试者明确的警示，锚定效应仍然存在。",
      note: "",
      style: 0,
      colorStyle: 1,
      type: 1,
      createTime: "2025-06-22T20:45:00+08:00",
      range: "15-18",
      abstract: "",
    },
  ],
};

const MOCK_REVIEWS: Record<string, WereadReview[]> = {
  mock_book_001: [
    {
      id: "rv_001_1",
      bookId: "mock_book_001",
      content:
        "这是一本改变工作方式的书。深度工作的概念并不复杂，但真正难的是在碎片化的环境中坚持执行。书中给出的方法论很具体，比如'深度工作日程表'、'罗斯福冲锋'等，可以直接落地。推荐给所有知识工作者。",
      createTime: "2025-04-20T18:00:00+08:00",
      type: 4,
      star: 5,
    },
    {
      id: "rv_001_2",
      bookId: "mock_book_001",
      content:
        "读完最大的感悟：注意力管理比时间管理更重要。以前我总觉得自己时间不够用，现在明白很多人是'注意力的穷人'——有时间但无法专注。",
      createTime: "2025-04-22T10:30:00+08:00",
      type: 4,
      star: 4,
    },
  ],
  mock_book_002: [
    {
      id: "rv_002_1",
      bookId: "mock_book_002",
      content:
        "卡尼曼的这本书是我读过最好的心理学著作之一。它不只是告诉你'人会犯什么错'，更深入解释了为什么犯错、错误背后的认知机制是什么。系统1/系统2的框架已经成为我理解人类行为的基础模型。",
      createTime: "2025-07-15T14:00:00+08:00",
      type: 4,
      star: 5,
    },
    {
      id: "rv_002_2",
      bookId: "mock_book_002",
      content:
        "第一次读有点吃力，信息密度太高。建议结合日常生活中的例子来理解，会发现书中描述的每一个认知偏差几乎都能在自己的决策中找到影子。",
      createTime: "2025-08-01T09:00:00+08:00",
      type: 4,
      star: 4,
    },
    {
      id: "rv_002_3",
      bookId: "mock_book_002",
      content:
        "读过之后做投资决策时会更警惕锚定效应和过度自信。这本书对决策质量的提升是实质性的，不是那种'看完感觉很有道理但生活没变化'的类型。",
      createTime: "2025-08-15T16:00:00+08:00",
      type: 4,
      star: 5,
    },
  ],
};

export class MockWereadClient implements WereadClient {
  async getCurrentUser(): Promise<WereadUser> {
    return { ...MOCK_USER };
  }

  async getBooks(): Promise<WereadBook[]> {
    return Object.values(MOCK_BOOKS);
  }

  async getBookInfo(bookId: string): Promise<WereadBook> {
    const book = MOCK_BOOKS[bookId];
    if (!book) throw new Error(`Book not found: ${bookId}`);
    return { ...book };
  }

  async getChapters(bookId: string): Promise<WereadChapter[]> {
    return (MOCK_CHAPTERS[bookId] ?? []).map((ch) => ({ ...ch }));
  }

  async getHighlights(bookId: string): Promise<WereadHighlight[]> {
    return (MOCK_HIGHLIGHTS[bookId] ?? []).map((hl) => ({ ...hl }));
  }

  async getReviews(bookId: string): Promise<WereadReview[]> {
    return (MOCK_REVIEWS[bookId] ?? []).map((rv) => ({ ...rv }));
  }

  async getReadingProgress(_bookId: string): Promise<{ readingTime: number; progress: number }> {
    const book = MOCK_BOOKS[_bookId];
    return {
      readingTime: book?.readingTime ?? 0,
      progress: book?.progress ?? 0,
    };
  }
}
