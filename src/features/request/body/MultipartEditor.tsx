import React from "react";
import { KV, MultipartBody } from "@/features/request/types";
import KVEditor from "@/components/KVEditor";

function toBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res((fr.result as string).split(",")[1] || "");
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

export default function MultipartEditor({
  mp, onChange,
}: { mp: MultipartBody; onChange: (next: MultipartBody) => void; }) {
  const setFields = (next: KV[]) => onChange({ ...mp, fields: next });

  return (
    <div>
      <p className="heading">Fields</p>
      <KVEditor value={mp.fields} onChange={setFields}
        placeholderKey="field name" placeholderValue="value" addLabel="Add field" />

      <hr style={{ margin: "0.75rem 0" }} />
      <p className="heading">Files</p>

      {(mp.files || []).map((f, i) => (
        <div key={f.id} className="field is-grouped" style={{ gap: 8, alignItems: "center" }}>
          <p className="control is-expanded">
            <input className="input is-family-monospace" placeholder="field"
                   value={f.field} onChange={(e)=> {
                     const files = [...mp.files]; files[i] = { ...files[i], field: e.target.value }; onChange({ ...mp, files });
                   }} />
          </p>
          <p className="control">
            <input type="file" className="file-input"
                   onChange={async (e) => {
                     const file = e.target.files?.[0]; if (!file) return;
                     const base64 = await toBase64(file);
                     const files = [...mp.files];
                     files[i] = {
                       ...files[i],
                       fileName: file.name,
                       contentType: file.type || undefined,
                       base64,
                     };
                     onChange({ ...mp, files });
                   }} />
          </p>
          <p className="control is-expanded">
            <input className="input" placeholder="content-type (optional)"
                   value={f.contentType || ""} onChange={(e)=> {
                     const files = [...mp.files]; files[i] = { ...files[i], contentType: e.target.value || undefined }; onChange({ ...mp, files });
                   }} />
          </p>
          <p className="control">
            <button className="button is-light" onClick={()=>{
              const files = [...mp.files]; files.splice(i,1); onChange({ ...mp, files });
            }}>×</button>
          </p>
        </div>
      ))}

      <button className="button is-light" onClick={()=>{
        onChange({ ...mp, files: [...(mp.files||[]), { id: Math.random().toString(36).slice(2), field: "", enabled: true }] });
      }}>Add file</button>
    </div>
  );
}
