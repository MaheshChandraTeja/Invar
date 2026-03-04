import React, { useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import JsonTree from "@/components/JsonTree";

type H = { key: string; value: string };
type Props = {
  body: string;                     // text preview (when previewIsText)
  headers: H[];
  sizeBytes: number;
  bodyTruncated?: boolean;
  bodyPath?: string | null;
  contentType?: string | null;
  previewBase64?: string | null;    // when binary/image
  previewIsText?: boolean;
};

const isJsonCt = (ct?: string | null) =>
  !!ct && (/\bjson\b/i.test(ct) || /\+json\b/i.test(ct));

const findHeader = (headers: H[], name: string) =>
  headers.find(h => h.key.toLowerCase() === name.toLowerCase())?.value || "";

export default function ResponseBody({
  body,
  headers,
  sizeBytes,
  bodyTruncated,
  bodyPath,
  contentType,
  previewBase64,
  previewIsText,
}: Props) {
  const ct = contentType || findHeader(headers, "content-type") || "";
  const looksJson = isJsonCt(ct);

  const parsed = useMemo(() => {
    if (!previewIsText) return { ok: false, pretty: "", raw: "" };
    try {
      const obj = JSON.parse(body);
      return { ok: true, pretty: JSON.stringify(obj, null, 2), raw: body };
    } catch {
      return { ok: false, pretty: "", raw: body };
    }
  }, [body, previewIsText]);

  const isJson = previewIsText && (looksJson || parsed.ok);
  const [view, setView] = useState<"pretty" | "raw" | "tree" | "image" | "binary">(
    previewBase64 && /^image\//i.test(ct) ? "image" :
    previewBase64 && !previewIsText ? "binary" :
    isJson ? "pretty" : "raw"
  );

  // "Load more" state for text
  const [loadedChars, setLoadedChars] = useState(body.length);
  const [textBuf, setTextBuf] = useState(previewIsText ? body : "");
  const loadingMoreRef = useRef(false);

  const loadMore = async () => {
    if (loadingMoreRef.current || !bodyPath) return;
    loadingMoreRef.current = true;
    try {
      // read next 512KB
      const next = await invoke<string>("read_file_range", {
        path: bodyPath,
        offset: loadedChars,
        maxBytes: 512 * 1024,
      });
      // base64 → utf8 string
      const bytes = Uint8Array.from(atob(next), c => c.charCodeAt(0));
      const chunk = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      setTextBuf(prev => prev + chunk);
      setLoadedChars(prev => prev + bytes.length);
    } finally {
      loadingMoreRef.current = false;
    }
  };

  const saveAs = async () => {
    if (!bodyPath) return;
    const dest = prompt("Save as (full path):", "");
    if (!dest) return;
    try { await invoke("copy_file", { src: bodyPath, dest }); alert("Saved."); }
    catch (e) { alert(String(e)); }
  };

  return (
    <div className="box" style={{ marginTop: "0.75rem" }}>
      <div className="level" style={{ marginBottom: 8 }}>
        <div className="level-left">
          <p className="heading" style={{ margin: 0 }}>Body</p>
        </div>
        <div className="level-right" style={{ gap: 8 }}>
          {previewBase64 && /^image\//i.test(ct) && (
            <button className={`button is-small ${view==="image"?"is-primary":""}`} onClick={() => setView("image")}>Image</button>
          )}
          {previewBase64 && !previewIsText && (
            <button className={`button is-small ${view==="binary"?"is-primary":""}`} onClick={() => setView("binary")}>Binary</button>
          )}
          {previewIsText && isJson && (
            <>
              <button className={`button is-small ${view==="pretty"?"is-primary":""}`} onClick={() => setView("pretty")}>Pretty</button>
              <button className={`button is-small ${view==="tree"?"is-primary":""}`} onClick={() => setView("tree")}>Tree</button>
            </>
          )}
          {previewIsText && (
            <button className={`button is-small ${view==="raw"?"is-primary":""}`} onClick={() => setView("raw")}>Raw</button>
          )}
        </div>
      </div>

      {/* IMAGE */}
      {view === "image" && previewBase64 && (
        <div style={{ display: "grid", placeItems: "center", background: "#0b0f15", border: "1px solid #1f2532", borderRadius: 8, padding: 10, maxHeight: 420, overflow: "auto" }}>
          <img
            alt="preview"
            src={`data:${ct};base64,${previewBase64}`}
            style={{ maxWidth: "100%", maxHeight: 400, objectFit: "contain" }}
          />
        </div>
      )}

      {/* BINARY (non-image) */}
      {view === "binary" && previewBase64 && !previewIsText && (
        <div style={{ background: "#0b0f15", border: "1px solid #1f2532", borderRadius: 8, padding: 10 }}>
          <p className="has-text-grey">Binary preview (base64, first chunk shown). Use “Save as…” to download full file.</p>
          <textarea className="textarea is-family-monospace" readOnly rows={10} value={previewBase64} />
        </div>
      )}

      {/* TEXT (pretty/raw/tree) */}
      {previewIsText && (view === "pretty" || view === "raw" || view === "tree") && (
        <div
          style={{
            background: "#0b0f15",
            border: "1px solid #1f2532",
            borderRadius: 8,
            padding: 10,
            maxHeight: 420,
            overflow: "auto",
          }}
        >
          {view === "tree" && isJson ? (
            <JsonTree data={useMemo(() => { try { return JSON.parse(textBuf); } catch { return textBuf; } }, [textBuf])} />
          ) : (
            <pre className="is-family-monospace" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0 }}>
{view === "pretty" && isJson ? (() => {
  try { return JSON.stringify(JSON.parse(textBuf), null, 2); } catch { return textBuf; }
})() : textBuf}
            </pre>
          )}
        </div>
      )}

      {/* Footer badges & actions */}
      <div className="is-flex is-justify-content-space-between is-align-items-center" style={{ marginTop: 8, gap: 8, flexWrap: "wrap" }}>
        <span className="tag is-light is-rounded">{ct || "unknown content-type"}</span>
        <span className="tag is-light is-rounded">{(sizeBytes ?? 0).toLocaleString()} bytes</span>

        <span style={{ marginLeft: "auto" }}>
          {bodyPath && (
            <div className="buttons are-small">
              {previewIsText && bodyTruncated && (
                <button className="button is-light" onClick={loadMore}>Load more</button>
              )}
              <button className="button is-light" onClick={saveAs}>Save as…</button>
            </div>
          )}
        </span>
      </div>

      {bodyTruncated && bodyPath && !previewIsText && (
        <p className="help" style={{ marginTop: 8 }}>
          Preview truncated. Full body saved to: <code>{bodyPath}</code>
        </p>
      )}
    </div>
  );
}
