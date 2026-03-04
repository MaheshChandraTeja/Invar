import React, { useEffect, useRef } from "react";

export interface TextAreaProps {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  monospace?: boolean;
  canFormatJSON?: boolean;
  showCount?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function tryPrettifyJSON(s: string): string {
  try {
    const parsed = JSON.parse(s);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return s;
  }
}

export default function TextArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 10,
  monospace = true,
  canFormatJSON = true,
  showCount = true,
  disabled = false,
  className = "",
  style,
}: TextAreaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 520) + "px";
  }, [value]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
    }
  };

  const clear = () => onChange("");

  const formatJSON = () => {
    if (!value.trim()) return;
    const pretty = tryPrettifyJSON(value);
    onChange(pretty);
  };

  return (
    <div className={`box ${className}`} style={style}>
      <div className="is-flex is-justify-content-space-between is-align-items-center" style={{ marginBottom: "0.5rem" }}>
        {label ? <label className="label" style={{ marginBottom: 0 }}>{label}</label> : <span />}
        <div className="buttons are-small">
          {canFormatJSON && (
            <button className="button is-dark" onClick={formatJSON} disabled={disabled}>
              Format JSON
            </button>
          )}
          <button className="button is-light" onClick={copyToClipboard} disabled={disabled}>
            Copy
          </button>
          <button className="button is-light" onClick={clear} disabled={disabled}>
            Clear
          </button>
        </div>
      </div>

      <div className="field">
        <div className="control">
          <textarea
            ref={ref}
            className={`textarea ${monospace ? "is-family-monospace" : ""}`}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            spellCheck={false}
            disabled={disabled}
            style={{ resize: "vertical", minHeight: rows * 20 }}
          />
        </div>
      </div>

      {showCount && (
        <p className="help has-text-grey is-size-7" style={{ textAlign: "right" }}>
          {value.length} characters
        </p>
      )}
    </div>
  );
}
