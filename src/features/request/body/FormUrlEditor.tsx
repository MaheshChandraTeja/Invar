import React from "react";
import { KV } from "@/features/request/types";
import KVEditor from "@/components/KVEditor";

export default function FormUrlEditor({
  fields, onChange,
}: { fields: KV[]; onChange: (next: KV[]) => void; }) {
  return (
    <KVEditor value={fields} onChange={onChange}
      placeholderKey="key" placeholderValue="value"
      addLabel="Add field" />
  );
}
