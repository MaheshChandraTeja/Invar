export type HeaderOut = { key: string; value: string };

export interface ResponseOutput {
  ok: boolean;
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: HeaderOut[];
  body: string;
  error?: string | null;

  httpVersion?: string;
  bodyTruncated?: boolean;
  bodyPath?: string | null;
  contentType?: string | null;
  previewBase64?: string | null;
  previewIsText?: boolean;
}

export const formatBytes = (n: number) => {
  if (!Number.isFinite(n) || n < 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

export const getHeader = (headers: HeaderOut[], name: string) =>
  headers.find(h => h.key.toLowerCase() === name.toLowerCase())?.value ?? "";

export const guessContentType = (headers: HeaderOut[]) => {
  const ct = getHeader(headers, "content-type");
  return ct || "text/plain";
};

export const isJsonContentType = (ct: string) =>
  /(^|\s|;|,)(application\/json|[\w.+-]+\/[\w.+-]*\+json)(\s|;|,|$)/i.test(ct);

export const tryPrettifyJSON = (s: string) => {
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
};
