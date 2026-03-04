export type SafeParseResult<T = unknown> =
  | { ok: true; value: T }
  | { ok: false; error: Error };

export function safeParseJSON<T = unknown>(text: string): SafeParseResult<T> {
  try {
    return { ok: true, value: JSON.parse(text) as T };
  } catch (err: any) {
    return { ok: false, error: err instanceof Error ? err : new Error(String(err)) };
  }
}

export function prettyPrintJSON(text: string, indent = 2): string {
  const parsed = safeParseJSON(text);
  if (!parsed.ok) return text;
  try {
    return JSON.stringify(parsed.value, null, indent);
  } catch {
    return text;
  }
}

export function compactPrintJSON(text: string): string {
  const parsed = safeParseJSON(text);
  if (!parsed.ok) return text;
  try {
    return JSON.stringify(parsed.value);
  } catch {
    return text;
  }
}

export function looksLikeJSON(text: string): boolean {
  const s = text.trim();
  if (!s) return false;
  if ((s.startsWith("{") && s.endsWith("}")) || (s.startsWith("[") && s.endsWith("]"))) {
    const maybe = safeParseJSON(s);
    return maybe.ok;
  }
  return false;
}
