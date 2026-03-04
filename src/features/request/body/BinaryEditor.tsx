import React from "react";
import { BinaryBody } from "@/features/request/types";

function toBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res((fr.result as string).split(",")[1] || "");
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

export default function BinaryEditor({ value, onChange }:{
  value: BinaryBody; onChange: (next: BinaryBody)=>void;
}) {
  return (
    <div>
      <div className="field is-grouped" style={{ gap: 8 }}>
        <p className="control">
          <input type="file" className="file-input"
                 onChange={async (e) => {
                   const file = e.target.files?.[0]; if (!file) return;
                   const base64 = await toBase64(file);
                   onChange({ base64, fileName: file.name, contentType: file.type || "application/octet-stream" });
                 }} />
        </p>
        <p className="control is-expanded">
          <input className="input is-family-monospace" placeholder="Content-Type"
                 value={value.contentType || ""} onChange={(e)=>onChange({ ...value, contentType: e.target.value })}/>
        </p>
      </div>
      {value.fileName && (
        <p className="help">Selected: {value.fileName} ({Math.round(((value.base64?.length||0)*3)/4/1024)} KB)</p>
      )}
    </div>
  );
}
