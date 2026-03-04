import { describe, expect, it } from "vitest";
import { formatBytes, getHeader, guessContentType, isJsonContentType, tryPrettifyJSON } from "@/features/response/types";

describe("Responses", () => {
  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
  });

  it("reads headers case-insensitively", () => {
    const headers = [{ key: "Content-Type", value: "application/json" }];
    expect(getHeader(headers, "content-type")).toBe("application/json");
  });

  it("guesses content type when missing", () => {
    expect(guessContentType([])).toBe("text/plain");
  });

  it("detects JSON content type", () => {
    expect(isJsonContentType("application/json; charset=utf-8")).toBe(true);
    expect(isJsonContentType("text/plain")).toBe(false);
  });

  it("prettifies JSON body", () => {
    const pretty = tryPrettifyJSON("{\"ok\":true}");
    expect(pretty).toContain("\n");
  });
});
