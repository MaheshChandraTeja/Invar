import React from "react";
import { BodyKind, HttpMethod } from "./types";

type Props = {
  method: HttpMethod;
  setMethod: (m: HttpMethod) => void;
  url: string;
  setUrl: (v: string) => void;
  sending: boolean;
  onSend: () => void;
  bodyKind: BodyKind;
  className?: string;
};

export default function RequestToolbar({
  method, setMethod, url, setUrl, sending, onSend, bodyKind, className = ""
}: Props) {
  const sendDisabled = sending || !url.trim();

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Enter") && (e.metaKey || e.ctrlKey) && !sendDisabled) onSend();
  };

  return (
    <div className={`box request-box ${className}`}>
      <p className="heading">Request</p>

      <div className="rb-wrap">
        <input
          className="input rb-input is-family-monospace"
          placeholder="https://api.example.com/…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={handleKey}
          spellCheck={false}
        />

        <button
          className={`button rb-send ${sending ? "is-loading" : ""}`}
          aria-label="Send"
          title="Send (Ctrl/⌘+Enter)"
          onClick={onSend}
          disabled={sendDisabled}
        >
          <span className="rb-label">Send</span>
          <svg className="rb-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12h9M13 12l-4-4m4 4l-4 4M14 3l7 9-7 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <p className="help rb-hint">
        Body: <strong>{bodyKind}</strong> • Tip: Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> to send.
      </p>
    </div>
  );
}
