import { invoke } from "@tauri-apps/api/core";
import type { RequestInput } from "../features/request/types";
import type { ResponseOutput } from "../features/response/types";

export function buildUrl(
  base: string,
  params: { key: string; value: string }[]
): string {
  try {
    const url = new URL(base);
    params
      .filter((p) => p.key.trim().length)
      .forEach((p) => url.searchParams.append(p.key.trim(), p.value));
    return url.toString();
  } catch {
    const qs = params
      .filter((p) => p.key.trim().length)
      .map((p) => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value)}`)
      .join("&");
    if (!qs) return base;
    return base.includes("?") ? `${base}&${qs}` : `${base}?${qs}`;
  }
}

export interface SendOptions {
  timeoutMs?: number;
}

export async function sendRequestRaw(
  req: RequestInput,
  opts: SendOptions = {}
): Promise<ResponseOutput> {
  const { timeoutMs } = opts;

  let timer: number | undefined;
  const timeout = timeoutMs
    ? new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error(`Request timed out after ${timeoutMs} ms`)),
          timeoutMs
        );
      })
    : null;

  try {
    const p = invoke<ResponseOutput>("send_request", { req });
    const res = (timeout ? Promise.race([p, timeout]) : p) as Promise<ResponseOutput>;
    const out = await res;
    return out;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function sendRequestSafe(
  req: RequestInput,
  opts: SendOptions = {}
): Promise<ResponseOutput> {
  try {
    return await sendRequestRaw(req, opts);
  } catch (e: any) {
    return {
      ok: false,
      status: 0,
      statusText: "",
      durationMs: 0,
      sizeBytes: 0,
      headers: [],
      body: "",
      error: String(e?.message ?? e),
    };
  }
}
