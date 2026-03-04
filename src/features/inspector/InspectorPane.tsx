import React from "react";
import ResponseMeta from "@/features/response/ResponseMeta";
import ResponseHeaders from "@/features/response/ResponseHeaders";
import ResponseBody from "@/features/response/ResponseBody";
import type { ResponseOutput } from "@/features/response/types";

type Props = {
  resp: ResponseOutput | null;
  sending: boolean;
  url: string;
  onSend: () => void;
  curl: string;
};

export default function InspectorPane({ resp, sending, url, onSend, curl }: Props) {
  return (
    <div className="box inspector-card">
      <div className="level">
        <div className="level-left">
          <p className="heading" style={{ marginBottom: 0 }}>Inspector</p>
        </div>
        <div className="level-right">
          {!resp && (
            <button
              className={`button is-primary is-small ${sending ? "is-loading" : ""}`}
              onClick={onSend}
              disabled={sending || !url.trim()}
            >
              Send
            </button>
          )}
        </div>
      </div>

      {!resp ? (
        <>
          <p className="help has-text-grey" style={{ margin: "0.25rem 0 0.5rem" }}>
            Preview of the request you’re about to send (copyable cURL).
          </p>
          <pre className="is-family-monospace" style={{ maxHeight: 420, overflow: "auto" }}>
{curl}
          </pre>
          <div className="buttons are-small">
            <button
              className="button is-light"
              onClick={async () => { try { await navigator.clipboard.writeText(curl); } catch {} }}
            >Copy cURL</button>
          </div>
        </>
      ) : (
        <>
          <ResponseMeta resp={resp} />
          <ResponseHeaders headers={resp.headers} />
          <ResponseBody
            body={resp.body}
            headers={resp.headers}
            sizeBytes={resp.sizeBytes}
            bodyTruncated={(resp as any).bodyTruncated ?? false}
            bodyPath={(resp as any).bodyPath ?? null}
          />
        </>
      )}
    </div>
  );
}
