import React from "react";
import MethodRail from "@/components/MethodRail";
import RequestToolbar from "@/features/request/RequestToolbar";
import ParamsPanel from "@/features/request/ParamsPanel";
import HeadersPanel from "@/features/request/HeadersPanel";
import BodyPanel from "@/features/request/BodyPanel";
import AuthPanel from "@/features/request/AuthPanel";
import EnvPanel from "@/features/env/EnvPanel";
import ChecksPanel from "@/features/checks/ChecksPanel";
import SaveBar from "./SaveBar";

import type { KV } from "@/features/request/types";
import type { AuthConfig, BodyKind, RequestInput, MultipartBody, RawBody, GraphQLBody, BinaryBody } from "@/features/request/types";
import type { Check } from "@/features/checks/logic";

type Section = "params" | "headers" | "auth" | "body" | "env";

type Props = {
  // state
  method: string;
  setMethod: (v: any) => void;
  url: string;
  setUrl: (v: string) => void;
  sending: boolean;
  onSend: () => void;

  bodyKind: BodyKind;
  setBodyKind: (v: BodyKind) => void;

  params: KV[];
  setParams: (v: KV[]) => void;
  headers: KV[];
  setHeaders: (v: KV[]) => void;

  auth: AuthConfig;
  setAuth: (v: AuthConfig) => void;

  openSection: Section;
  setOpenSection: (v: Section) => void;
  activeEnvId?: string | null;

  // body editors
  body: string; setBody: (v: string) => void;
  formFields: KV[]; setFormFields: (v: KV[]) => void;
  multipart: MultipartBody; setMultipart: (v: MultipartBody) => void;
  rawBody: RawBody; setRawBody: (v: RawBody) => void;
  gqlBody: GraphQLBody; setGqlBody: (v: GraphQLBody) => void;
  binBody: BinaryBody; setBinBody: (v: BinaryBody) => void;

  // checks
  checks: Check[]; setChecks: (v: Check[]) => void;

  // request for save/open
  requestPayload: RequestInput;

  // SaveBar deps
  quickSave: (name: string, req: RequestInput, auth: AuthConfig) => Promise<void>;
  exportAllToJson: () => Promise<void>;
  importAllFromJson: () => Promise<void>;
  ensureDefaultCollection: () => Promise<{ id: string }>;
  listSavedRequests: (collectionId: string) => Promise<Array<{ name: string; request: any }>>;
};

export default function ComposerPane(props: Props) {
  const {
    method, setMethod, url, setUrl, sending, onSend,
    bodyKind, setBodyKind, params, setParams, headers, setHeaders,
    auth, setAuth, openSection, setOpenSection, activeEnvId,
    body, setBody, formFields, setFormFields, multipart, setMultipart,
    rawBody, setRawBody, gqlBody, setGqlBody, binBody, setBinBody,
    checks, setChecks,
    requestPayload,
    quickSave, exportAllToJson, importAllFromJson, ensureDefaultCollection, listSavedRequests,
  } = props;

  return (
    <div className="composer-inner">
      <aside className="rail rail--classic">
        <MethodRail method={method as any} onChange={setMethod as any} disabled={sending} />
      </aside>

      <div className="composer-main">
        <RequestToolbar
          method={method as any}
          setMethod={setMethod as any}
          url={url}
          setUrl={setUrl}
          sending={sending}
          onSend={onSend}
          bodyKind={bodyKind}
          className="is-compact-toolbar"
        />

        <SaveBar
          method={method}
          url={url}
          requestPayload={requestPayload}
          auth={auth}
          quickSave={quickSave}
          exportAllToJson={exportAllToJson}
          importAllFromJson={importAllFromJson}
          ensureDefaultCollection={ensureDefaultCollection}
          listSavedRequests={listSavedRequests}
          setMethod={setMethod as any}
          setUrl={setUrl}
          setParams={setParams}
          setHeaders={setHeaders}
          setBodyKind={setBodyKind as any}
          setBody={setBody}
          setAuth={setAuth}
          setOpenSection={setOpenSection as any}
        />

        <div className="invar-accordion">
          <section className="invar-acc-item">
            <header className="invar-acc-head" onClick={() => setOpenSection("params")} role="button" tabIndex={0}>
              <span>Params</span>
              <span className="tag is-rounded is-light">{params.filter(p => p.key.trim()).length}</span>
            </header>
            {openSection === "params" && <ParamsPanel params={params} onChange={setParams} />}
          </section>

          <section className="invar-acc-item">
            <header className="invar-acc-head" onClick={() => setOpenSection("headers")} role="button" tabIndex={0}>
              <span>Headers</span>
              <span className="tag is-rounded is-light">{headers.filter(h => h.enabled !== false && h.key.trim()).length}</span>
            </header>
            {openSection === "headers" && <HeadersPanel headers={headers} onChange={setHeaders} />}
          </section>

          <section className="invar-acc-item">
            <header className="invar-acc-head" onClick={() => setOpenSection("env")} role="button" tabIndex={0}>
              <span>Environment</span>
              <span className="tag is-rounded is-light">{activeEnvId ? "Active" : "None"}</span>
            </header>
            {openSection === "env" && <EnvPanel />}
          </section>

          <section className="invar-acc-item">
            <header className="invar-acc-head" onClick={() => setOpenSection("auth")} role="button" tabIndex={0}>
              <span>Auth</span>
              <span className="tag is-rounded is-light">{auth.kind}</span>
            </header>
            {openSection === "auth" && <AuthPanel auth={auth} onChange={setAuth} />}
          </section>

          <section className="invar-acc-item">
            <header className="invar-acc-head" onClick={() => setOpenSection("body")} role="button" tabIndex={0}>
              <span>Body</span>
              <span className="tag is-rounded is-light">{bodyKind}</span>
            </header>
            {openSection === "body" && (
              <BodyPanel
                bodyKind={bodyKind} onChangeKind={setBodyKind}
                body={body} onChangeBody={setBody}
                form={formFields} onChangeForm={setFormFields}
                multipart={multipart} onChangeMultipart={setMultipart}
                raw={rawBody} onChangeRaw={setRawBody}
                graphql={gqlBody} onChangeGraphQL={setGqlBody}
                binary={binBody} onChangeBinary={setBinBody}
              />
            )}
          </section>
        </div>

        <div className="checks-panel-wrap" style={{ marginTop: "1rem" }}>
          <ChecksPanel checks={checks} onChange={setChecks} resp={null as any} />
        </div>
      </div>
    </div>
  );
}
