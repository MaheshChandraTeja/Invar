import React, { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";

type Props = {
  value: string;
  onChange: (next: string) => void;
};

export default function JsonEditor({ value, onChange }: Props) {
  const [err, setErr] = useState<string | null>(null);

  const pretty = useMemo(() => {
    try { return value ? JSON.stringify(JSON.parse(value), null, 2) : ""; }
    catch { return value; }
  }, [value]);

  useEffect(() => {
    try { if (value) JSON.parse(value); setErr(null); }
    catch (e: any) { setErr(String(e.message || e)); }
  }, [value]);

  return (
    <div>
      <div className="mb-2 is-flex is-align-items-center is-justify-content-space-between">
        <span className="tag is-rounded is-light">{err ? "Invalid JSON" : "Valid JSON"}</span>
        <button className="button is-small is-light"
                onClick={() => { try { onChange(JSON.stringify(JSON.parse(value || "{}"), null, 2)); } catch {} }}>
          Prettify
        </button>
      </div>
      <div style={{ border: "1px solid #1f2532", borderRadius: 8, overflow: "hidden" }}>
        <Editor
          height="300px"
          defaultLanguage="json"
          value={pretty}
          onChange={(v) => onChange(v ?? "")}
          options={{
            minimap: { enabled: false },
            wordWrap: "on",
            fontLigatures: true,
            lineNumbers: "on",
            tabSize: 2,
            scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
            padding: { top: 8, bottom: 8 },
            renderWhitespace: "selection",
          }}
          theme="vs-dark"
        />
      </div>
      {err && <p className="help is-danger" style={{ marginTop: 6 }}>{err}</p>}
    </div>
  );
}
