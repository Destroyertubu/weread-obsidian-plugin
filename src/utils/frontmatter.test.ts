import { describe, it, expect } from "vitest";
import { generateFrontmatter } from "./frontmatter";

describe("generateFrontmatter", () => {
  it("generates basic frontmatter", () => {
    const result = generateFrontmatter({ title: "深度工作" });
    expect(result).toBe("---\ntitle: 深度工作\n---");
  });

  it("skips null and undefined values", () => {
    const result = generateFrontmatter({ a: "x", b: null, c: undefined });
    expect(result).not.toContain("b:");
    expect(result).not.toContain("c:");
  });

  it("renders array values as list", () => {
    const result = generateFrontmatter({ tags: ["weread", "book"] });
    expect(result).toContain("tags:");
    expect(result).toContain("  - weread");
    expect(result).toContain("  - book");
  });

  it("handles empty object", () => {
    expect(generateFrontmatter({})).toBe("---\n---");
  });
});
