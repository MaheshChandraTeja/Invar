// src/features/checks/logic.ts
import type { ResponseOutput } from "../response/types";
import { safeParseJSON } from "@/lib/json";
import { z, ZodSchema } from "zod";
import Ajv from "ajv";

const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export type CheckKind =
  | "statusEquals"
  | "headerContains"
  | "jsonPathEquals"
  | "timeLessThan"
  | "schemaZod"
  | "schemaJson";

export interface BaseCheck {
  id: string;
  kind: CheckKind;
  enabled: boolean;
  label?: string;
}

export interface StatusEqualsCheck extends BaseCheck {
  kind: "statusEquals";
  expected: number;
}

export interface HeaderContainsCheck extends BaseCheck {
  kind: "headerContains";
  header: string;
  contains: string;
}

export interface JsonPathEqualsCheck extends BaseCheck {
  kind: "jsonPathEquals";
  path: string;              // dot path: a.b.c
  expected: any;
}

export interface TimeLessThanCheck extends BaseCheck {
  kind: "timeLessThan";
  ms: number;                // threshold in milliseconds
}

export interface SchemaZodCheck extends BaseCheck {
  kind: "schemaZod";
  zod: string;               // e.g. "z.object({ ok: z.boolean() })"
}

export interface SchemaJsonCheck extends BaseCheck {
  kind: "schemaJson";
  schema: string;            // JSON Schema as string
}

export type Check =
  | StatusEqualsCheck
  | HeaderContainsCheck
  | JsonPathEqualsCheck
  | TimeLessThanCheck
  | SchemaZodCheck
  | SchemaJsonCheck;

export type CheckEval = {
  id: string;
  pass: boolean;
  info: string;
  error?: string;
  details?: string;
};

export function isComplete(check: Check): boolean {
  return isCheckConfigValid(check);
}

export function evaluateChecks(
  checks: unknown,
  resp: Pick<ResponseOutput, "status" | "durationMs" | "headers" | "body">
): { results: CheckEval[]; allPass: boolean } {
  const list = asArray<Check>(checks);
  const enabled = list.filter(c => c && (c as any).enabled !== false && isCheckConfigValid(c));
  const results = enabled.map(c => ({ id: c.id, ...runCheck(c, resp) }));
  return { results, allPass: results.every(r => r.pass) };
}

export const genId = () => Math.random().toString(36).slice(2);

// helpers
const getHeader = (headers: { key: string; value: string }[], name: string) =>
  headers.find(h => h.key.toLowerCase() === name.toLowerCase())?.value ?? "";

const getByDotPath = (root: any, path: string) => {
  if (!path) return undefined;
  return path.split(".").reduce((acc, k) => (acc == null ? undefined : acc[k]), root);
};

export function createDefaultCheck(kind: CheckKind): Check {
  switch (kind) {
    case "statusEquals":
      return { id: genId(), kind, enabled: true, label: "Status is 200", expected: 200 };
    case "headerContains":
      return { id: genId(), kind, enabled: true, label: "Header contains json", header: "content-type", contains: "json" };
    case "jsonPathEquals":
      return { id: genId(), kind, enabled: true, label: "json.args.foo == bar", path: "args.foo", expected: "bar" };
    case "timeLessThan":
      return { id: genId(), kind, enabled: true, label: "Time < 500ms", ms: 500 };
    case "schemaZod":
      return { id: genId(), kind, enabled: true, label: "Body matches Zod schema", zod: "z.object({ ok: z.boolean() })" };
    case "schemaJson":
      return { id: genId(), kind, enabled: true, label: "Body matches JSON Schema", schema: "{\"type\":\"object\"}" };
  }
}

export function labelOf(c: Check): string {
  switch (c.kind) {
    case "statusEquals":   return `status == ${(c as StatusEqualsCheck).expected}`;
    case "headerContains": { const { header, contains } = c as HeaderContainsCheck; return `header ${header} contains "${contains}"`; }
    case "jsonPathEquals": { const { path, expected } = c as JsonPathEqualsCheck;   return `json.${path} == ${JSON.stringify(expected)}`; }
    case "timeLessThan":   return `time < ${(c as TimeLessThanCheck).ms}ms`;
    case "schemaZod":      return `zod schema`;
    case "schemaJson":     return `json schema`;
  }
}

export function isCheckConfigValid(check: Check): boolean {
  switch (check.kind) {
    case "statusEquals":   return Number.isFinite((check as StatusEqualsCheck).expected);
    case "headerContains": return Boolean((check as HeaderContainsCheck).header) && (check as HeaderContainsCheck).contains !== undefined;
    case "jsonPathEquals": return Boolean((check as JsonPathEqualsCheck).path);
    case "timeLessThan":   return Number.isFinite((check as TimeLessThanCheck).ms);
    case "schemaZod":      return Boolean((check as SchemaZodCheck).zod?.trim());
    case "schemaJson":     return Boolean((check as SchemaJsonCheck).schema?.trim());
  }
}

export type CheckRunResult = {
  pass: boolean;
  info: string;
  error?: string;
  details?: string;
};

export function runCheck(
  check: Check,
  resp: Pick<ResponseOutput, "status" | "durationMs" | "headers" | "body">
): CheckRunResult {
  try {
    switch (check.kind) {
      case "statusEquals": {
        const exp = (check as StatusEqualsCheck).expected;
        return { pass: resp.status === Number(exp), info: `status=${resp.status}` };
      }
      case "headerContains": {
        const { header, contains } = check as HeaderContainsCheck;
        const v = getHeader(resp.headers as any, header || "");
        return { pass: v.toLowerCase().includes(String(contains ?? "").toLowerCase()), info: v };
      }
      case "jsonPathEquals": {
        const { path, expected } = check as JsonPathEqualsCheck;
        const parsed = safeParseJSON(resp.body);
        if (!parsed.ok) return { pass: false, info: "invalid json" };
        const v = getByDotPath(parsed.value, path || "");
        const pass = String(v) === String(expected);
        return { pass, info: String(v) };
      }
      case "timeLessThan": {
        const ms = (check as TimeLessThanCheck).ms;
        const pass = (resp.durationMs ?? 0) < ms;
        return { pass, info: `${resp.durationMs}ms < ${ms}ms` };
      }
      case "schemaZod": {
        const src = (check as SchemaZodCheck).zod || "z.any()";
        const parsed = safeParseJSON(resp.body);
        if (!parsed.ok) return { pass: false, info: "invalid json" };
        let schema: ZodSchema<any>;
        try {
          const factory = new Function("z", `return (${src});`) as (zodApi: typeof z) => ZodSchema<any>;
          schema = factory(z);
        } catch (e: any) {
          return { pass: false, info: `invalid zod: ${String(e)}` };
        }
        const r = schema.safeParse(parsed.value);
        return { pass: r.success, info: r.success ? "ok" : JSON.stringify((r as any).error?.issues?.slice?.(0,3) ?? "invalid") };
      }
      case "schemaJson": {
        const ajv = new Ajv({ allErrors: true, strict: false });
        let schemaObj: any;
        try { schemaObj = JSON.parse((check as SchemaJsonCheck).schema || "{}"); }
        catch (e: any) { return { pass: false, info: `invalid schema json: ${String(e)}` }; }
        const validate = ajv.compile(schemaObj);
        const parsed = safeParseJSON(resp.body);
        if (!parsed.ok) return { pass: false, info: "invalid json" };
        const ok = validate(parsed.value) as boolean;
        return { pass: ok, info: ok ? "ok" : JSON.stringify(validate.errors?.slice(0,3) ?? []) };
      }
    }
  } catch (e: any) {
    return { pass: false, info: String(e) };
  }
}
