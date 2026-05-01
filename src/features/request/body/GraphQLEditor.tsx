import React, { useMemo, useState } from "react";
import TextArea from "@/components/TextArea";
import { GraphQLBody } from "@/features/request/types";
import { z } from "zod";

const VarsSchema = z.union([z.record(z.string(), z.any()), z.null()]);

export default function GraphQLEditor({ value, onChange }:{
  value: GraphQLBody; onChange: (next: GraphQLBody)=>void;
}) {
  const [err, setErr] = useState<string | null>(null);

  const check = useMemo(() => {
    try {
      if (value.variables.trim() === "") { setErr(null); return true; }
      const parsed = JSON.parse(value.variables);
      const r = VarsSchema.safeParse(parsed);
      setErr(r.success ? null : "Variables must be an object or null");
      return r.success;
    } catch (e: any) {
      setErr(String(e.message || e)); return false;
    }
  }, [value.variables]);

  return (
    <div className="columns">
      <div className="column">
        <p className="heading">Query</p>
        <TextArea value={value.query} onChange={(v)=>onChange({ ...value, query: v })}
          placeholder={'query Example { viewer { id } }'} rows={12}/>
      </div>
      <div className="column">
        <p className="heading">Variables {err ? <span className="tag is-danger is-light">Invalid</span> : <span className="tag is-light is-rounded">OK</span>}</p>
        <TextArea value={value.variables} onChange={(v)=>onChange({ ...value, variables: v })}
          placeholder='{"id":"123"}' rows={12}/>
      </div>
    </div>
  );
}
