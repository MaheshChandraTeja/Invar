import { describe, expect, it } from "vitest";
import type { RequestInput } from "@/features/request/types";
import { applyVarsToKVs, applyVarsToRequest } from "@/lib/variables";

describe("Params", () => {
  it("applies variables to params", () => {
    const params = [{ key: "page", value: "{{page}}" }];
    const out = applyVarsToKVs(params, { page: "2" });
    expect(out).toEqual([{ key: "page", value: "2" }]);
  });
});

describe("Headers", () => {
  it("applies variables to headers", () => {
    const headers = [{ key: "X-Env", value: "{{env}}" }];
    const out = applyVarsToKVs(headers, { env: "staging" });
    expect(out).toEqual([{ key: "X-Env", value: "staging" }]);
  });
});

describe("Body", () => {
  it("applies variables to body when bodyKind is not None", () => {
    const req: RequestInput = {
      method: "POST",
      url: "https://example.com",
      headers: [],
      params: [],
      bodyKind: "JSON",
      body: "{\"name\":\"{{name}}\"}",
    };
    const out = applyVarsToRequest(req, { name: "sarah" });
    expect(out.body).toBe("{\"name\":\"sarah\"}");
  });

  it("keeps body null when bodyKind is None", () => {
    const req: RequestInput = {
      method: "GET",
      url: "https://example.com",
      headers: [],
      params: [],
      bodyKind: "None",
      body: null,
    };
    const out = applyVarsToRequest(req, { name: "sarah" });
    expect(out.body).toBeNull();
  });
});
