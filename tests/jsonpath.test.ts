import { describe, expect, it } from "vitest";
import { tokenizePath, getByDotPath, setByDotPath, hasPath } from "@/lib/jsonPath";

describe("jsonPath", () => {
  it("tokenizes dotted and bracket paths", () => {
    expect(tokenizePath("a.b[0].c")).toEqual(["a", "b", "0", "c"]);
    expect(tokenizePath("a['k.e.y']")).toEqual(["a", "k", "e", "y"]);
    expect(tokenizePath("a[\"b\"].c")).toEqual(["a", "b", "c"]);
  });

  it("gets values by path", () => {
    const obj = { a: { b: [{ c: 10 }] } };
    expect(getByDotPath(obj, "a.b[0].c")).toBe(10);
    expect(getByDotPath(obj, "a.b[1].c")).toBeUndefined();
  });

  it("sets values by path and creates arrays/objects", () => {
    const obj: any = {};
    setByDotPath(obj, "a.b[0].c", 7);
    expect(obj.a.b[0].c).toBe(7);
  });

  it("hasPath returns false for missing paths", () => {
    const obj = { a: { b: 1 } };
    expect(hasPath(obj, "a.b")).toBe(true);
    expect(hasPath(obj, "a.c")).toBe(false);
  });
});
