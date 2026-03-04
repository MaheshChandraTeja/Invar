import React from "react";
import { BodyKind, KV, MultipartBody, GraphQLBody, RawBody, BinaryBody } from "@/features/request/types";
import JsonEditor from "./body/JsonEditor";
import FormUrlEditor from "./body/FormUrlEditor";
import MultipartEditor from "./body/MultipartEditor";
import RawEditor from "./body/RawEditor";
import GraphQLEditor from "./body/GraphQLEditor";
import BinaryEditor from "./body/BinaryEditor";

type Props = {
  bodyKind: BodyKind;
  onChangeKind: (k: BodyKind) => void;

  body: string;
  onChangeBody: (next: string) => void;

  form?: KV[]; onChangeForm?: (next: KV[]) => void;
  multipart?: MultipartBody; onChangeMultipart?: (next: MultipartBody) => void;
  raw?: RawBody; onChangeRaw?: (next: RawBody) => void;
  graphql?: GraphQLBody; onChangeGraphQL?: (next: GraphQLBody) => void;
  binary?: BinaryBody; onChangeBinary?: (next: BinaryBody) => void;
};

const KINDS: BodyKind[] = ["None", "JSON", "Text", "Form", "Multipart", "GraphQL", "Binary"];

export default function BodyPanel(p: Props) {
  return (
    <div className="box">
      <div className="field is-grouped" style={{ marginBottom: 12 }}>
        <div className="control">
          <div className="select">
            <select value={p.bodyKind} onChange={(e)=>p.onChangeKind(e.target.value as BodyKind)}>
              {KINDS.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
        </div>
      </div>

      {p.bodyKind === "None" && <p className="help">No body will be sent.</p>}

      {p.bodyKind === "JSON" && (
        <JsonEditor value={p.body} onChange={p.onChangeBody}/>
      )}

      {p.bodyKind === "Text" && (
        <RawEditor value={p.raw || { contentType: "text/plain", text: p.body }}
                   onChange={p.onChangeRaw!}/>
      )}

      {p.bodyKind === "Form" && (
        <FormUrlEditor fields={p.form || []} onChange={p.onChangeForm!}/>
      )}

      {p.bodyKind === "Multipart" && (
        <MultipartEditor mp={p.multipart || { fields: [], files: [] }}
                         onChange={p.onChangeMultipart!}/>
      )}

      {p.bodyKind === "GraphQL" && (
        <GraphQLEditor value={p.graphql || { query: "", variables: "{}" }}
                       onChange={p.onChangeGraphQL!}/>
      )}

      {p.bodyKind === "Binary" && (
        <BinaryEditor value={p.binary || {}}
                      onChange={p.onChangeBinary!}/>
      )}
    </div>
  );
}
