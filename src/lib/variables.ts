import type { KV, RequestInput } from "@/features/request/types";

const tokenRx = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;

export type VarLayer = Record<string, string>;

export function composeVars(...layers: VarLayer[]): VarLayer {
  return Object.assign({}, ...layers);
}

export function applyVarsToString(s: string, vars: VarLayer): string {
  return s.replace(tokenRx, (_, key) => (vars[key] ?? ""));
}

export function applyVarsToKVs(kvs: KV[], vars: VarLayer): KV[] {
  return kvs.map(k => ({
    ...k,
    key: applyVarsToString(k.key, vars),
    value: applyVarsToString(k.value, vars),
  }));
}

export function applyVarsToRequest(req: RequestInput, vars: VarLayer): RequestInput {
  const url = applyVarsToString(req.url, vars);
  const headers = applyVarsToKVs(req.headers, vars);
  const params = applyVarsToKVs(req.params, vars);
  const body =
    req.bodyKind === "None" || req.body == null ? null : applyVarsToString(req.body, vars);
  return { ...req, url, headers, params, body };
}
