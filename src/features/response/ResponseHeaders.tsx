import React, { useMemo, useState } from "react";
import { HeaderOut } from "./types";

export interface ResponseHeadersProps {
  headers: HeaderOut[];
  className?: string;
  style?: React.CSSProperties;
}

export default function ResponseHeaders({
  headers,
  className = "",
  style
}: ResponseHeadersProps) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return headers;
    return headers.filter(h =>
      h.key.toLowerCase().includes(term) || h.value.toLowerCase().includes(term)
    );
  }, [headers, q]);

  const copyAll = async () => {
    const text = headers.map(h => `${h.key}: ${h.value}`).join("\n");
    try { await navigator.clipboard.writeText(text); } catch {}
  };

  return (
    <div className={`box ${className}`} style={style}>
      <div className="level">
        <div className="level-left">
          <p className="heading" style={{ marginBottom: 0 }}>Headers</p>
        </div>
        <div className="level-right">
          <div className="field has-addons">
            <p className="control is-expanded">
              <input
                className="input is-small"
                placeholder="Filter headers…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </p>
            <p className="control">
              <button className="button is-small is-light" onClick={copyAll}>
                Copy all
              </button>
            </p>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="table is-striped is-hoverable is-fullwidth is-narrow">
          <thead>
            <tr>
              <th className="is-size-7">Header</th>
              <th className="is-size-7">Value</th>
              <th className="is-size-7" style={{ width: 1 }} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((h, i) => (
              <tr key={`${h.key}-${i}`}>
                <td className="is-family-monospace is-size-7">{h.key}</td>
                <td className="is-family-monospace is-size-7">{h.value}</td>
                <td className="is-size-7" style={{ whiteSpace: "nowrap" }}>
                  <button
                    className="button is-small is-light"
                    onClick={async () => {
                      try { await navigator.clipboard.writeText(`${h.key}: ${h.value}`); } catch {}
                    }}
                    title="Copy header"
                  >
                    Copy
                  </button>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={3} className="has-text-grey has-text-centered is-size-7">
                  No headers match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
