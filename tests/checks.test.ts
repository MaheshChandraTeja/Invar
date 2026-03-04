import { describe, expect, it } from "vitest";
import { createDefaultCheck, evaluateChecks, runCheck } from "@/features/checks/logic";

const resp = {
  status: 200,
  durationMs: 120,
  headers: [{ key: "content-type", value: "application/json; charset=utf-8" }],
  body: "{\"ok\":true,\"args\":{\"foo\":\"bar\"}}",
};

describe("Checks", () => {
  it("passes all default check kinds against a good response", () => {
    const checks = [
      createDefaultCheck("statusEquals"),
      createDefaultCheck("headerContains"),
      createDefaultCheck("jsonPathEquals"),
      createDefaultCheck("timeLessThan"),
      { ...createDefaultCheck("schemaZod"), zod: "z.object({ ok: z.boolean(), args: z.object({ foo: z.string() }) })" },
      { ...createDefaultCheck("schemaJson"), schema: "{\"type\":\"object\",\"properties\":{\"ok\":{\"type\":\"boolean\"}},\"required\":[\"ok\"]}" },
    ];

    const result = evaluateChecks(checks, resp);
    expect(result.allPass).toBe(true);
    expect(result.results.every((r) => r.pass)).toBe(true);
  });

  it("runs a single check", () => {
    const check = { ...createDefaultCheck("statusEquals"), expected: 200 };
    const out = runCheck(check, resp);
    expect(out.pass).toBe(true);
  });

  it("fails when status does not match", () => {
    const check = { ...createDefaultCheck("statusEquals"), expected: 201 };
    const out = runCheck(check, resp);
    expect(out.pass).toBe(false);
  });

  it("fails when header does not contain value", () => {
    const check = { ...createDefaultCheck("headerContains"), header: "server", contains: "nginx" };
    const out = runCheck(check, resp);
    expect(out.pass).toBe(false);
  });

  it("fails jsonPath when JSON is invalid", () => {
    const bad = { ...resp, body: "not-json" };
    const check = { ...createDefaultCheck("jsonPathEquals"), path: "a.b", expected: "x" };
    const out = runCheck(check, bad);
    expect(out.pass).toBe(false);
    expect(out.info).toBe("invalid json");
  });

  it("fails schemaZod for invalid schema source", () => {
    const check = { ...createDefaultCheck("schemaZod"), zod: "z.object({" };
    const out = runCheck(check, resp);
    expect(out.pass).toBe(false);
    expect(out.info.startsWith("invalid zod")).toBe(true);
  });

  it("fails schemaJson for invalid schema JSON", () => {
    const check = { ...createDefaultCheck("schemaJson"), schema: "{not valid}" };
    const out = runCheck(check, resp);
    expect(out.pass).toBe(false);
    expect(out.info.startsWith("invalid schema json")).toBe(true);
  });

  it("ignores disabled and invalid checks", () => {
    const ok = createDefaultCheck("statusEquals");
    const disabled = { ...createDefaultCheck("statusEquals"), enabled: false };
    const invalid = { ...createDefaultCheck("headerContains"), header: "", contains: "x" };
    const result = evaluateChecks([ok, disabled, invalid], resp);
    expect(result.results.length).toBe(1);
    expect(result.allPass).toBe(true);
  });

  it("handles light load without failing", () => {
    const checks = [createDefaultCheck("statusEquals")];
    for (let i = 0; i < 250; i++) {
      const result = evaluateChecks(checks, resp);
      if (!result.allPass) throw new Error("unexpected fail");
    }
    expect(true).toBe(true);
  });
});
