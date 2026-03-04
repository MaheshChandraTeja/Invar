import { describe, expect, it } from "vitest";
import { applyVarsToString, applyVarsToKVs, applyVarsToRequest, composeVars } from "@/lib/variables";
import type { RequestInput } from "@/features/request/types";

describe("Variables", () => {
  it("replaces missing tokens with empty string", () => {
    expect(applyVarsToString("hello {{name}}", {})).toBe("hello ");
  });

  it("replaces tokens in keys and values", () => {
    const out = applyVarsToKVs([{ key: "x-{{k}}", value: "{{v}}" }], { k: "id", v: "42" });
    expect(out).toEqual([{ key: "x-id", value: "42" }]);
  });

  it("composes multiple layers with later overrides", () => {
    const vars = composeVars({ a: "1", b: "1" }, { b: "2", c: "3" });
    expect(vars).toEqual({ a: "1", b: "2", c: "3" });
  });

  it("applies vars to request url/headers/params/body", () => {
    const req: RequestInput = {
      method: "POST",
      url: "https://{{host}}/v{{v}}",
      headers: [{ key: "X-{{h}}", value: "{{hv}}" }],
      params: [{ key: "q", value: "{{q}}" }],
      bodyKind: "Text",
      body: "{{body}}",
    };
    const out = applyVarsToRequest(req, { host: "example.com", v: "1", h: "Env", hv: "A", q: "b", body: "ok" });
    expect(out.url).toBe("https://example.com/v1");
    expect(out.headers[0]).toEqual({ key: "X-Env", value: "A", enabled: undefined });
    expect(out.params[0]).toEqual({ key: "q", value: "b" });
    expect(out.body).toBe("ok");
  });
});
