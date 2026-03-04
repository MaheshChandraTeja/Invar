import React from "react";
import type { RequestInput, KV } from "@/features/request/types";
import type { AuthConfig } from "@/features/request/types";

type Props = {
  method: string;
  url: string;
  requestPayload: RequestInput;
  auth: AuthConfig;

  quickSave: (name: string, req: RequestInput, auth: AuthConfig) => Promise<void>;
  exportAllToJson: () => Promise<void>;
  importAllFromJson: () => Promise<void>;
  ensureDefaultCollection: () => Promise<{ id: string }>;
  listSavedRequests: (collectionId: string) => Promise<Array<{ name: string; request: RequestInput & { auth?: AuthConfig } }>>;

  setMethod: (v: any) => void;
  setUrl: (v: string) => void;
  setParams: (v: KV[]) => void;
  setHeaders: (v: KV[]) => void;
  setBodyKind: (v: any) => void;
  setBody: (v: string) => void;
  setAuth: (v: AuthConfig) => void;
  setOpenSection: (v: "params" | "headers" | "auth" | "body" | "env") => void;
};

export default function SaveBar(props: Props) {
  const {
    method, url, requestPayload, auth,
    quickSave, exportAllToJson, importAllFromJson,
    ensureDefaultCollection, listSavedRequests,
    setMethod, setUrl, setParams, setHeaders, setBodyKind, setBody, setAuth, setOpenSection,
  } = props;

  return (
    <div className="buttons are-small" style={{ marginTop: ".5rem" }}>
      <button
        className="button is-light"
        onClick={async () => {
          try {
            const name = window.prompt("Save as:", `${method} ${url}`);
            if (name === null) return;
            await quickSave(name, { ...requestPayload, auth }, auth);
            console.log("Saved:", name);
          } catch (e) {
            console.error("Save failed:", e);
            alert("Save failed. See console.");
          }
        }}
      >
        Save
      </button>

      <button className="button is-light" onClick={async () => {
        try { await exportAllToJson(); } catch (e) { alert(String(e)); }
      }}>
        Export
      </button>

      <button className="button is-light" onClick={async () => {
        try { await importAllFromJson(); } catch (e) { alert(String(e)); }
      }}>
        Import
      </button>

      <button
        className="button is-light"
        onClick={async () => {
          try {
            const col = await ensureDefaultCollection();
            const items = await listSavedRequests(col.id);
            if (!items.length) { alert("Nothing saved yet."); return; }

            const pick = window.prompt(
              "Open by # (most recent first):\n" +
              items.map((i, idx) => `${idx + 1}. ${i.name}`).slice(0, 12).join("\n"),
              "1"
            );
            if (!pick) return;

            const idx = Number(pick) - 1;
            const it = items[idx];
            if (!it) return;

            const rq = it.request;
            setMethod(rq.method as any);
            setUrl(rq.url);
            setParams(rq.params);
            setHeaders(rq.headers);
            setBodyKind(rq.bodyKind as any);
            setBody((rq as any).body ?? "");
            if ((rq as any).auth) setAuth((rq as any).auth);
            setOpenSection("params");
          } catch (e) {
            console.error("Open failed:", e);
            alert("Open failed. See console.");
          }
        }}
      >
        Open…
      </button>
    </div>
  );
}
