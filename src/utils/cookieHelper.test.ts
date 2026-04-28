import { describe, it, expect } from "vitest";
import { normalizeCookie } from "./cookieHelper";

describe("normalizeCookie", () => {
  it("keeps cookie unchanged when both skey and wr_skey exist", () => {
    const cookie = "skey=abc; wr_skey=abc";
    expect(normalizeCookie(cookie)).toBe("skey=abc; wr_skey=abc");
  });

  it("adds wr_skey when only skey exists", () => {
    const result = normalizeCookie("skey=hello; other=val");
    expect(result).toContain("skey=hello");
    expect(result).toContain("wr_skey=hello");
  });

  it("adds skey when only wr_skey exists", () => {
    const result = normalizeCookie("wr_skey=world; other=val");
    expect(result).toContain("wr_skey=world");
    expect(result).toContain("skey=world");
  });

  it("handles empty cookie", () => {
    expect(normalizeCookie("")).toBe("");
  });

  it("handles cookie with neither skey", () => {
    expect(normalizeCookie("foo=bar; baz=qux")).toBe("foo=bar; baz=qux");
  });
});
