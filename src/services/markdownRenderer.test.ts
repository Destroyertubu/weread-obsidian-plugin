import { describe, it, expect } from "vitest";
import { MarkdownRenderer } from "./markdownRenderer";
import type { RenderContext } from "./markdownRenderer";

function makeContext(overrides?: Partial<RenderContext>): RenderContext {
  return {
    book: {
      bookId: "test_1",
      title: "测试书名",
      author: "测试作者",
      translator: "",
      cover: "",
      isbn: "",
      publisher: "",
      category: "技术",
      rating: 4.5,
      readingTime: 3661,
      markCount: 3,
      reviewCount: 1,
    },
    highlights: [
      {
        id: "hl1",
        bookId: "test_1",
        chapterUid: 1,
        chapterTitle: "第一章",
        markText: "这是划线内容",
        note: "这是笔记",
        createTime: "2025-01-01",
      },
      {
        id: "hl2",
        bookId: "test_1",
        chapterUid: 1,
        chapterTitle: "第一章",
        markText: "第二条划线",
        note: "",
        createTime: "2025-01-02",
      },
    ],
    reviews: [
      {
        id: "rv1",
        bookId: "test_1",
        content: "好书推荐",
        createTime: "2025-01-10",
      },
    ],
    chapters: [
      { chapterUid: 1, title: "第一章", level: 1, chapterIdx: 0 },
      { chapterUid: 2, title: "第二章", level: 1, chapterIdx: 1 },
    ],
    lastSyncAt: "2026-01-01T00:00:00Z",
    coverPath: "Weread/covers/测试书名.jpg",
    ...overrides,
  };
}

describe("MarkdownRenderer", () => {
  const renderer = new MarkdownRenderer();

  it("renders simple template with book variables", () => {
    const ctx = makeContext();
    const output = renderer.render(ctx, "书名: {{title}}, 作者: {{author}}");
    expect(output).toBe("书名: 测试书名, 作者: 测试作者");
  });

  it("renders highlights grouped by chapter", () => {
    const ctx = makeContext();
    const template = `{{#each chapters}}{{this.title}}: {{#each this.marks}}{{this.markText}} {{/each}}{{/each}}`;
    const output = renderer.render(ctx, template);
    expect(output).toContain("第一章");
    expect(output).toContain("这是划线内容");
    expect(output).toContain("第二条划线");
    expect(output).not.toContain("第二章");
  });

  it("renders reviews", () => {
    const ctx = makeContext();
    const output = renderer.render(ctx, "{{#each reviews}}{{this.content}}{{/each}}");
    expect(output).toBe("好书推荐");
  });

  it("renders readingTimeFormatted", () => {
    const ctx = makeContext();
    const output = renderer.render(ctx, "{{readingTimeFormatted}}");
    expect(output).toBe("1小时1分钟");
  });

  it("renders 0 minutes for zero reading time", () => {
    const ctx = makeContext({ book: { bookId: "b", title: "t", readingTime: 0 } });
    const output = renderer.render(ctx, "{{readingTimeFormatted}}");
    expect(output).toBe("0分钟");
  });

  it("renders sourceUrl from bookId", () => {
    const ctx = makeContext();
    const output = renderer.render(ctx, "{{sourceUrl}}");
    expect(output).toBe("https://weread.qq.com/web/reader/test_1");
  });

  it("renders empty string for missing optional fields", () => {
    const ctx = makeContext({
      book: { bookId: "b", title: "t" },
      highlights: [],
      reviews: [],
      chapters: [],
    });
    const output = renderer.render(ctx, "[{{publisher}}] [{{isbn}}] [{{translator}}]");
    expect(output).toBe("[] [] []");
  });
});
