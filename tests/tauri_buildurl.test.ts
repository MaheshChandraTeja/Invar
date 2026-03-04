import { describe, expect, it } from "vitest";
import { buildUrl } from "@/lib/tauri";

describe("buildUrl", () => {
  it("appends params to a valid URL", () => {
    const out = buildUrl("https://example.com/path", [
      { key: "a", value: "1" },
      { key: "b", value: "two" },
    ]);
    expect(out).toBe("https://example.com/path?a=1&b=two");
  });

  it("appends params to an existing query", () => {
    const out = buildUrl("https://example.com/path?q=x", [
      { key: "a", value: "1" },
    ]);
    expect(out).toBe("https://example.com/path?q=x&a=1");
  });

  it("handles invalid URLs by constructing a query string", () => {
    const out = buildUrl("/relative", [
      { key: "a", value: "1" },
      { key: "sp", value: "a b" },
    ]);
    expect(out).toBe("/relative?a=1&sp=a%20b");
  });

  it("ignores empty keys", () => {
    const out = buildUrl("https://example.com", [
      { key: "", value: "x" },
      { key: "a", value: "1" },
    ]);
    expect(out).toBe("https://example.com/?a=1");
  });
});
