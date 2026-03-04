import { describe, expect, it } from "vitest";
import type { RequestInput } from "@/features/request/types";
import { applyAuth } from "@/lib/auth";

describe("Auth", () => {
  const baseReq: RequestInput = {
    method: "GET",
    url: "https://example.com",
    headers: [{ key: "Authorization", value: "OLD", enabled: true }],
    params: [],
    bodyKind: "None",
    body: null,
  };

  it("applies Bearer token header", () => {
    const out = applyAuth(baseReq, { kind: "Bearer", token: "abc" });
    const auth = out.headers.find((h) => h.key === "Authorization")?.value;
    expect(auth).toBe("Bearer abc");
  });

  it("applies Basic auth header", () => {
    const out = applyAuth(baseReq, { kind: "Basic", username: "user", password: "pass" });
    const auth = out.headers.find((h) => h.key === "Authorization")?.value ?? "";
    expect(auth.startsWith("Basic ")).toBe(true);
  });

  it("applies API key as header", () => {
    const out = applyAuth(baseReq, { kind: "APIKey", location: "Header", name: "X-API", value: "123" });
    const key = out.headers.find((h) => h.key === "X-API")?.value;
    expect(key).toBe("123");
  });

  it("applies API key as query param", () => {
    const out = applyAuth(baseReq, { kind: "APIKey", location: "Query", name: "api_key", value: "999" });
    const param = out.params.find((p) => p.key === "api_key")?.value;
    expect(param).toBe("999");
  });

  it("leaves request untouched when auth is None", () => {
    const out = applyAuth(baseReq, { kind: "None" });
    expect(out.headers.length).toBe(1);
    expect(out.params.length).toBe(0);
  });
});
