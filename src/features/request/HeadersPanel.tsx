import React from "react";
import KVEditor, { KV as ComponentKV } from "../../components/KVEditor";
import { KV } from "./types";

export interface HeadersPanelProps {
  headers: KV[];
  onChange: (next: KV[]) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export default function HeadersPanel({
  headers,
  onChange,
  disabled = false,
  className = "",
  style,
}: HeadersPanelProps) {
  const toComponent = (v: KV[]): ComponentKV[] =>
    v.map((r) => ({ key: r.key, value: r.value, enabled: r.enabled ?? true }));
  const fromComponent = (v: ComponentKV[]): KV[] =>
    v.map((r) => ({ key: r.key, value: r.value, enabled: r.enabled }));

  return (
    <KVEditor
      label="Headers"
      value={toComponent(headers)}
      onChange={(rows) => onChange(fromComponent(rows))}
      addLabel="Add header"
      placeholderKey="Header-Name"
      placeholderValue="value"
      compact
      disabled={disabled}
      className={className}
      style={style}
      allowToggle={true}
      showBulkPaste={true}
    />
  );
}
