import { AuthConfig, KV, RequestInput } from "@/features/request/types";

const lc = (s: string) => s.toLowerCase();

const setHeader = (headers: KV[], key: string, value: string) => {
  const kLc = lc(key);
  const without = headers.filter((h) => lc(h.key) !== kLc);
  return [...without, { key, value, enabled: true }];
};

const setQuery = (params: KV[], key: string, value: string) => {
  const kLc = lc(key);
  const without = params.filter((p) => lc(p.key) !== kLc);
  return [...without, { key, value }];
};

const b64 = (s: string) => {
  try {
    return btoa(unescape(encodeURIComponent(s)));
  } catch {
    return btoa(s);
  }
};

export function applyAuth(req: RequestInput, auth?: AuthConfig): RequestInput {
  if (!auth || auth.kind === "None") return req;

  let headers = req.headers.slice();
  let params = req.params.slice();

  headers = headers.filter((h) => lc(h.key) !== "authorization");

  switch (auth.kind) {
    case "Bearer":
      if (auth.token.trim()) {
        headers = setHeader(headers, "Authorization", `Bearer ${auth.token.trim()}`);
      }
      break;

    case "Basic":
      if (auth.username || auth.password) {
        const token = b64(`${auth.username ?? ""}:${auth.password ?? ""}`);
        headers = setHeader(headers, "Authorization", `Basic ${token}`);
      }
      break;

    case "APIKey":
      if (auth.name && auth.value) {
        if (auth.location === "Header") {
          headers = setHeader(headers, auth.name, auth.value);
        } else {
          params = setQuery(params, auth.name, auth.value);
        }
      }
      break;
  }

  return { ...req, headers, params };
}
