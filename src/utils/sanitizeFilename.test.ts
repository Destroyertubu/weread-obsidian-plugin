import { describe, it, expect } from "vitest";
import { sanitizeFilename } from "./sanitizeFilename";

describe("sanitizeFilename", () => {
  it("replaces backslash with underscore", () => {
    expect(sanitizeFilename("a\\b")).toBe("a_b");
  });

  it("replaces colon with underscore", () => {
    expect(sanitizeFilename("a:b")).toBe("a_b");
  });

  it("replaces multiple illegal chars", () => {
    expect(sanitizeFilename("a<b>c?d*e")).toBe("a_b_c_d_e");
  });

  it("collapses whitespace", () => {
    expect(sanitizeFilename("  a   b  ")).toBe("a b");
  });

  it("trims leading/trailing whitespace", () => {
    expect(sanitizeFilename("  hello  ")).toBe("hello");
  });

  it("truncates to 200 chars", () => {
    const long = "x".repeat(300);
    expect(sanitizeFilename(long).length).toBe(200);
  });

  it("keeps normal filename unchanged", () => {
    expect(sanitizeFilename("深度工作-卡尔·纽波特")).toBe("深度工作-卡尔·纽波特");
  });
});
