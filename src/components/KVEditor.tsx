import React from "react";

export type KV = { key: string; value: string; enabled?: boolean };

export interface KVEditorProps {
  label?: string;
  value: KV[];
  onChange: (next: KV[]) => void;
  allowToggle?: boolean;
  addLabel?: string;
  placeholderKey?: string;
  placeholderValue?: string;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  showBulkPaste?: boolean;
}

function normalize(rows: KV[]) {
  if (!rows.length) return [{ key: "", value: "", enabled: true }];
  return rows.map((r) => ({ enabled: r.enabled ?? true, ...r }));
}

export default function KVEditor({
  label,
  value,
  onChange,
  allowToggle = false,
  addLabel = "Add",
  placeholderKey = "Key",
  placeholderValue = "Value",
  compact = false,
  disabled = false,
  className = "",
  style,
  showBulkPaste = true,
}: KVEditorProps) {
  const rows = normalize(value);

  const update = (index: number, field: keyof KV, val: string | boolean) => {
    const next = [...rows];
    (next[index] as any)[field] = val;
    onChange(next);
  };

  const addRow = () => {
    onChange([...rows, { key: "", value: "", enabled: true }]);
  };

  const removeRow = (i: number) => {
    const next = [...rows];
    next.splice(i, 1);
    onChange(normalize(next));
  };

  const onBulkPaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) return;
      const parsed = clip
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const kv = line.split(/[:=](.*)/).filter((x) => x !== undefined);
          const key = (kv[0] || "").trim();
          const value = (kv[1] || "").trim();
          return { key, value, enabled: true } as KV;
        })
        .filter((kv) => kv.key.length);
      if (parsed.length) onChange([...rows, ...parsed]);
    } catch {
    }
  };

  return (
    <div className={`box ${className}`} style={{ padding: compact ? "0.75rem" : undefined, ...style }}>
      {label && <h4 className="title is-6" style={{ marginBottom: "0.5rem" }}>{label}</h4>}

      <div className="buttons are-small" style={{ marginBottom: "0.75rem" }}>
        <button type="button" className="button is-dark" onClick={addRow} disabled={disabled}>
          <span className="icon">+</span>
          <span>{addLabel}</span>
        </button>
        {showBulkPaste && (
          <button type="button" className="button is-light" onClick={onBulkPaste} disabled={disabled}>
            <span className="icon">📋</span>
            <span>Paste lines</span>
          </button>
        )}
      </div>

      <div className="content" style={{ marginBottom: 0 }}>
        {rows.map((row, i) => (
          <div key={i} className="columns is-vcentered" style={{ marginBottom: "0.5rem" }}>
            {allowToggle && (
              <div className="column is-narrow">
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={row.enabled !== false}
                    onChange={(e) => update(i, "enabled", e.target.checked)}
                    disabled={disabled}
                  />{" "}
                  <span className="is-size-7 has-text-grey">on</span>
                </label>
              </div>
            )}

            <div className={`column ${compact ? "is-3" : "is-4"}`}>
              <div className="field">
                <div className="control">
                  <input
                    className="input"
                    placeholder={placeholderKey}
                    value={row.key}
                    onChange={(e) => update(i, "key", e.target.value)}
                    disabled={disabled}
                  />
                </div>
              </div>
            </div>

            <div className="column">
              <div className="field">
                <div className="control">
                  <input
                    className="input"
                    placeholder={placeholderValue}
                    value={row.value}
                    onChange={(e) => update(i, "value", e.target.value)}
                    disabled={disabled || row.enabled === false}
                  />
                </div>
              </div>
            </div>

            <div className="column is-narrow">
              <button
                type="button"
                className="button is-light is-danger is-rounded is-small"
                onClick={() => removeRow(i)}
                disabled={disabled}
                title="Remove"
                aria-label="Remove row"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
