export function tokenizePath(path: string): string[] {
  if (!path) return [];
  let p = path.replace(/\[(\d+)\]/g, ".$1");
  p = p.replace(/\[["']([^"']+)["']\]/g, ".$1");
  return p
    .split(".")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

export function getByDotPath<T = unknown>(obj: any, path: string): T | undefined {
  if (obj == null) return undefined;
  const tokens = tokenizePath(path);
  let cur: any = obj;
  for (const k of tokens) {
    if (cur == null) return undefined;
    cur = cur[k as any];
  }
  return cur as T | undefined;
}

export function setByDotPath(obj: any, path: string, value: unknown): any {
  const tokens = tokenizePath(path);
  if (!tokens.length) return obj;

  let cur = obj ?? {};
  let root = obj ?? {};
  for (let i = 0; i < tokens.length; i++) {
    const key = tokens[i];
    const last = i === tokens.length - 1;
    if (last) {
      (cur as any)[key] = value;
    } else {
      const nextKey = tokens[i + 1];
      const shouldBeArray = /^\d+$/.test(nextKey);
      if (!(key in (cur as any)) || (cur as any)[key] == null) {
        (cur as any)[key] = shouldBeArray ? [] : {};
      }
      cur = (cur as any)[key];
    }
  }
  return root;
}

export function hasPath(obj: any, path: string): boolean {
  return getByDotPath(obj, path) !== undefined;
}
