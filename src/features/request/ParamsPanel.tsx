import React from "react";
import KVEditor, { KV as ComponentKV } from "../../components/KVEditor";
import { KV } from "./types";

export interface ParamsPanelProps {
  params: KV[];
  onChange: (next: KV[]) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export default function ParamsPanel({
  params,
  onChange,
  disabled = false,
  className = "",
  style,
}: ParamsPanelProps) {
  const toComponent = (v: KV[]): ComponentKV[] =>
    v.map((r) => ({ key: r.key, value: r.value, enabled: r.enabled ?? true }));
  const fromComponent = (v: ComponentKV[]): KV[] =>
    v.map((r) => ({ key: r.key, value: r.value, enabled: r.enabled }));

  return (
    <KVEditor
      label="Query Params"
      value={toComponent(params)}
      onChange={(rows) => onChange(fromComponent(rows))}
      addLabel="Add param"
      placeholderKey="name"
      placeholderValue="value"
      compact
      disabled={disabled}
      className={className}
      style={style}
      allowToggle={false}
      showBulkPaste={true}
    />
  );
}
