import React from "react";
import Badge from "../../components/Badge";
import { ResponseOutput, formatBytes } from "./types";

export interface ResponseMetaProps {
  resp: ResponseOutput | null;
  className?: string;
  style?: React.CSSProperties;
}

function statusTone(code: number, ok: boolean) {
  if (code === 0) return "danger";
  if (code >= 500) return "danger";
  if (code >= 400) return "warning";
  if (code >= 300) return "link";
  if (ok) return "success";
  return "dark";
}

export default function ResponseMeta({
  resp,
  className = "",
  style
}: ResponseMetaProps) {
  if (!resp) {
    return (
      <div className={`box ${className}`} style={style}>
        <p className="help has-text-grey">Send a request to see the response.</p>
      </div>
    );
  }

  const sLabel = `Status: ${resp.status}${resp.statusText ? " " + resp.statusText : ""}`;
  const tLabel = `Time: ${resp.durationMs} ms`;
  const zLabel = `Size: ${formatBytes(resp.sizeBytes)}`;

  return (
    <div className={`box ${className}`} style={style}>
      <div className="level" style={{ marginBottom: "0.25rem" }}>
        <div className="level-left">
          <p className="heading" style={{ marginBottom: 0 }}>Response</p>
        </div>
      </div>

      <div className="buttons">
        <Badge text={sLabel} tone={statusTone(resp.status, resp.ok) as any} rounded />
        <Badge text={tLabel} tone="default" rounded />
        <Badge text={zLabel} tone="default" rounded />
      </div>

      {resp.error && (
        <article className="message is-danger" style={{ marginTop: "0.5rem" }}>
          <div className="message-body is-family-monospace">
            {resp.error}
          </div>
        </article>
      )}
    </div>
  );
}
