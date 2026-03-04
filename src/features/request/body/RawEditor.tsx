import React from "react";
import TextArea from "@/components/TextArea";
import { RawBody } from "@/features/request/types";

export default function RawEditor({ value, onChange }:{
  value: RawBody; onChange: (next: RawBody)=>void;
}) {
  return (
    <div>
      <div className="field is-grouped" style={{ marginBottom: 8 }}>
        <p className="control is-expanded">
          <input
            className="input is-family-monospace"
            placeholder="Content-Type (e.g., text/plain, text/html, text/xml)"
            value={value.contentType}
            onChange={(e)=>onChange({ ...value, contentType: e.target.value })}
          />
        </p>
      </div>
      <TextArea value={value.text} onChange={(v)=>onChange({ ...value, text: v })}
        placeholder="Raw text / XML / HTML…" rows={12}/>
    </div>
  );
}
