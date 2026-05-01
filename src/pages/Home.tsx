import React, { useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import MethodRail from "@/components/MethodRail";

import RequestToolbar from "@/features/request/RequestToolbar";
import ParamsPanel from "@/features/request/ParamsPanel";
import HeadersPanel from "@/features/request/HeadersPanel";
import BodyPanel from "@/features/request/BodyPanel";
import AuthPanel from "@/features/request/AuthPanel";
import { BodyKind, HttpMethod, KV, RequestInput } from "@/features/request/types";
import { AuthConfig } from "@/features/request/types";
import { applyAuth } from "@/lib/auth";

import ResponseMeta from "@/features/response/ResponseMeta";
import ResponseHeaders from "@/features/response/ResponseHeaders";
import ResponseBody from "@/features/response/ResponseBody";
import { ResponseOutput } from "@/features/response/types";

import ChecksPanel from "@/features/checks/ChecksPanel";
import { Check, createDefaultCheck } from "@/features/checks/logic";
import { buildUrl } from "@/lib/tauri";
import { saveRequestToCollectionDexie as quickSave, appendHistoryDexie as appendHistory, ensureDefaultCollectionDexie as ensureDefaultCollection, listSavedRequestsDexie as listSavedRequests } from "@/lib/persistence.dexie";
import EnvPanel from "@/features/env/EnvPanel";
import { useEnvStore } from "@/store/envStore";
import { composeVars, applyVarsToRequest } from "@/lib/variables";
import { listEnvVars } from "@/lib/persistence.dexie";
import { exportAllToJson, importAllFromJson } from "@/lib/persistence.dexie";

import RequestTabs from "@/components/RequestTabs";
import { useTabsStore } from "@/store/tabsStore";
import { useSplit } from "@/lib/useSplit";
import type { RawBody, MultipartBody, GraphQLBody, BinaryBody } from "@/features/request/types";

import SplitView from "@/layout/SplitView";
import ComposerPane from "@/features/request/ComposerPane";
import InspectorPane from "@/features/inspector/InspectorPane";

type Section = "params" | "headers" | "env" | "auth" | "body";
const LS_KEY = "invar:last-request";

export default function Home() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [url, setUrl] = useState<string>("https://httpbin.org/get");
  const [params, setParams] = useState<KV[]>([{ key: "", value: "" }]);
  const [headers, setHeaders] = useState<KV[]>([{ key: "", value: "", enabled: true }]);
  const [bodyKind, setBodyKind] = useState<BodyKind>("None");
  const [body, setBody] = useState<string>("");
  const [auth, setAuth] = useState<AuthConfig>({ kind: "None" });
  const [formFields, setFormFields] = useState<KV[]>([]);
  const [multipart, setMultipart] = useState<MultipartBody>({ fields: [], files: [] });
  const [rawBody, setRawBody] = useState<RawBody>({ contentType: "text/plain", text: "" });
  const [gqlBody, setGqlBody] = useState<GraphQLBody>({ query: "", variables: "{}" });
  const [binBody, setBinBody] = useState<BinaryBody>({});

  const [openSection, setOpenSection] = useState<Section>("params");
  const [sending, setSending] = useState(false);
  const [resp, setResp] = useState<ResponseOutput | null>(null);
  const [checks, setChecks] = useState<Check[]>([createDefaultCheck("statusEquals")]);
  const [timeoutMs, setTimeoutMs] = useState<number>(30000);
  const [followRedirects, setFollowRedirects] = useState<boolean>(true);
  const [proxyMode, setProxyMode] = useState<"off" | "env" | "custom">("off");
  const [proxyUrl, setProxyUrl] = useState<string>("");

  const [caPem, setCaPem] = useState<string>("");
  const [clientCertPem, setClientCertPem] = useState<string>("");
  const [clientKeyPem, setClientKeyPem] = useState<string>("");
  const [cookieJarOn, setCookieJarOn] = useState<boolean>(false);
  const requestIdRef = useRef<string | null>(null);

  const PERSIST_VERSION = 1;

  type Persisted = {
    v: number;
    method: HttpMethod;
    url: string;
    params: KV[];
    headers: KV[];
    bodyKind: BodyKind;
    body: string | null;
    auth?: AuthConfig;
  };

  const redactHeaders = (hs: KV[]) =>
    hs.map(h => {
      const k = (h.key || "").toLowerCase();
      const looksSecret = /(authorization|cookie|token|apikey|api-key|x-api-key)/i.test(k);
      return looksSecret ? { ...h, value: "•••" } : h;
    });

  const migrate = (raw: any): Persisted | null => {
    if (!raw || typeof raw !== "object") return null;
    if (!("v" in raw)) {
      return {
        v: PERSIST_VERSION,
        method: raw.method ?? "GET",
        url: typeof raw.url === "string" ? raw.url : "",
        params: Array.isArray(raw.params) ? raw.params : [],
        headers: Array.isArray(raw.headers) ? raw.headers : [],
        bodyKind: raw.bodyKind ?? "None",
        body: typeof raw.body === "string" ? raw.body : null,
        auth: raw.auth ?? { kind: "None" },
      };
    }
    return {
      v: Number(raw.v) || PERSIST_VERSION,
      method: raw.method ?? "GET",
      url: typeof raw.url === "string" ? raw.url : "",
      params: Array.isArray(raw.params) ? raw.params : [],
      headers: Array.isArray(raw.headers) ? raw.headers : [],
      bodyKind: raw.bodyKind ?? "None",
      body: typeof raw.body === "string" ? raw.body : raw.body ?? null,
      auth: raw.auth ?? { kind: "None" },
    };
  };

  const hydratedRef = React.useRef(false);
  const prevStrRef = React.useRef<string | null>(null);
  const saveTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = migrate(JSON.parse(raw));
        if (parsed) {
          parsed.method && setMethod(parsed.method);
          parsed.url && setUrl(parsed.url);
          Array.isArray(parsed.params) && setParams(parsed.params);
          Array.isArray(parsed.headers) && setHeaders(parsed.headers);
          parsed.bodyKind && setBodyKind(parsed.bodyKind);
          if (parsed.auth) setAuth(parsed.auth);
          if (typeof parsed.body === "string") setBody(parsed.body);
        }
      }
    } catch {
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  const { activeEnvId, globals, locals } = useEnvStore();
  const [collectionVars, setCollectionVars] = useState<Record<string,string>>({});
  useEffect(() => { setCollectionVars({}); }, []);

  const sanitizeAuth = (a: AuthConfig): AuthConfig => {
    switch (a?.kind) {
      case "Bearer": return { kind: "Bearer", token: "" };
      case "Basic":  return { kind: "Basic", username: a.username || "", password: "" };
      case "APIKey": return { kind: "APIKey", location: a.location, name: a.name || "", value: "" };
      default:       return { kind: "None" };
    }
  };

  useEffect(() => { ensureDefaultCollection().catch(() => {}); }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;

    const payload: Persisted = {
      v: PERSIST_VERSION,
      method,
      url,
      params,
      headers: redactHeaders(headers),
      bodyKind,
      body: bodyKind === "None" ? null : body,
      auth: sanitizeAuth(auth),
    };

    const nextStr = JSON.stringify(payload);
    if (prevStrRef.current === nextStr) return;

    prevStrRef.current = nextStr;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      try { localStorage.setItem(LS_KEY, nextStr); } catch {}
    }, 200);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [method, url, params, headers, bodyKind, body]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LS_KEY || !e.newValue) return;
      try {
        const s = migrate(JSON.parse(e.newValue));
        if (!s) return;
        setMethod(s.method);
        setUrl(s.url);
        setParams(s.params);
        setHeaders(s.headers);
        setBodyKind(s.bodyKind);
        setBody(typeof s.body === "string" ? s.body : "");
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const requestPayload = useMemo<RequestInput>(() => {
    const cleanHeaders = headers
      .filter((h) => (h.enabled !== false) && h.key.trim())
      .map((h) => ({ key: h.key.trim(), value: h.value }));
    const cleanParams = params
      .filter((p) => p.key.trim())
      .map((p) => ({ key: p.key.trim(), value: p.value }));
    return {
      method,
      url: url.trim(),
      headers: cleanHeaders,
      params: cleanParams,
      bodyKind,
      body: bodyKind === "None" ? null : body,
      form: formFields,
      multipart,
      raw: rawBody,
      graphql: gqlBody,
      binary: binBody,
    };
  }, [method, url, headers, params, bodyKind, body, formFields, multipart, rawBody, gqlBody, binBody]);

  const [envVarsMap, setEnvVarsMap] = useState<Record<string,string>>({});
  useEffect(() => {
    (async () => {
      if (!activeEnvId) { setEnvVarsMap({}); return; }
      const vars = await listEnvVars(activeEnvId);
      const m: Record<string,string> = {};
      vars.forEach((v: { key: string; value: string }) => {
        m[v.key] = v.value;
      });
      setEnvVarsMap(m);
    })();
  }, [activeEnvId]);

  const vars = useMemo(() => composeVars(
    Object.fromEntries(locals.map(v => [v.key, v.value])),
    collectionVars,
    envVarsMap,
    Object.fromEntries(globals.map(v => [v.key, v.value])),
  ), [locals, collectionVars, envVarsMap, globals]);

  const requestWithVars = useMemo(
    () => applyVarsToRequest(requestPayload, vars),
    [requestPayload, vars]
  );

  const requestWithAuth = useMemo<RequestInput>(
    () => applyAuth({ ...requestWithVars, auth }, auth),
    [requestWithVars, auth]
  );

  const mask = (s: string) => "•••";

  const curl = useMemo(() => {
  const full = buildUrl(requestWithAuth.url, requestWithAuth.params.map(p =>
      /(token|key|secret)/i.test(p.key) ? { ...p, value: mask(p.value) } : p
   ));
    const q = (s: string) => s.replace(/"/g, '\\"');
    const parts = [`curl "${q(full)}"`, `-X ${requestWithAuth.method}`];
    requestWithAuth.headers.forEach((h) => {
      const val = /authorization/i.test(h.key) ? mask(h.value) : h.value;
      parts.push(`-H "${q(`${h.key}: ${val}`)}"`);
    });
    if (requestWithAuth.bodyKind !== "None" && requestWithAuth.body != null) {
      parts.push(`--data-binary "${q(requestWithAuth.body)}"`);
    }
    return parts.join(" \\\n  ");
  }, [requestWithAuth]);

  const onSend = async () => {
    setSending(true);
    setResp(null);

    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;

    try {
      const r = await invoke<ResponseOutput>("send_request", {
        req: {
          ...requestWithAuth,
          timeoutMs,
          followRedirects,
          proxy:
            proxyMode === "env"
              ? { kind: "env" }
              : proxyMode === "custom" && proxyUrl
              ? { kind: "custom", url: proxyUrl }
              : undefined,
          mtls:
            caPem || clientCertPem || clientKeyPem
              ? { caPem, clientCertPem, clientKeyPem }
              : undefined,
          useCookieJar: cookieJarOn,
          cookieScope: activeEnvId || "default",
          requestId,
        },
      });

      setResp(r);
    } catch (e: any) {
    } finally {
      setSending(false);
      requestIdRef.current = null;
    }
  };

  const onCancel = async () => {
    const id = requestIdRef.current;
    if (!id) return;
    try { await invoke<boolean>("cancel_request", { id }); } catch {}
  };

  const onSendRef = useRef(onSend);
  useEffect(() => { onSendRef.current = onSend; }, [onSend]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.isComposing) return;

      const isEnter =
        e.key === "Enter" ||
        (e as any).code === "NumpadEnter" ||
        (e as any).keyCode === 13;

      if ((e.ctrlKey || e.metaKey) && isEnter) {
        if (!sending && url.trim()) {
          e.preventDefault();
          onSendRef.current();
        }
      }
    };

    window.addEventListener("keydown", handler, { capture: true });
    return () => window.removeEventListener("keydown", handler, { capture: true } as any);
  }, [sending, url]);

  const tabs = useTabsStore();
  useEffect(() => {
    if (!tabs.activeId) {
      tabs.newFrom({ title: "Start", method, url, params, headers, bodyKind, body, auth });
    }

    tabs.updateActive({ title: url || "Untitled", method, url, params, headers, bodyKind, body, auth });
  }, [method, url, params, headers, bodyKind, body, auth]);

  const loadTab = (id: string) => {
    const t = tabs.tabs.find(x => x.id === id); if (!t) return;
    setMethod(t.method); setUrl(t.url); setParams(t.params); setHeaders(t.headers);
    setBodyKind(t.bodyKind); setBody(t.body); setAuth(t.auth);
  };

  const newFromCurrent = () => {
    tabs.newFrom({ title: url || "Untitled", method, url, params, headers, bodyKind, body, auth });
  };

  const { pct, startDrag } = useSplit(62);

  return (
    <section className="section" style={{ paddingTop: "1.25rem" }}>
      <div className="container is-fluid">
        <div className="level" style={{ marginBottom: "0.75rem" }}>
          <div className="level-left">
            <h1 className="title is-4" style={{ margin: 0 }}>
              Invar <span className="has-text-grey is-size-6">— Composer • Inspector</span>
            </h1>
          </div>
        </div>

        {/* Tabs stay on top */}
        <RequestTabs onLoadTab={loadTab} onNewFromCurrent={newFromCurrent} />

        {/* 3-pane layout: rail • composer • inspector */}
        <div className="invar-split-root">
          {/* LEFT: Method rail */}
          <aside className="invar-split-left composer-rail">
            <MethodRail method={method} onChange={setMethod} disabled={sending} />
          </aside>

          {/* CENTER: Composer */}
          <main className="invar-split-center">
            <RequestToolbar
              method={method}
              setMethod={setMethod}
              url={url}
              setUrl={setUrl}
              sending={sending}
              onSend={onSend}
              bodyKind={bodyKind}
              className="is-compact-toolbar"
            />

            <div className="buttons are-small" style={{ marginTop: ".5rem" }}>
              {/* Save / Export / Import / Open buttons go here (unchanged) */}
            </div>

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
                    bodyKind={bodyKind}
                    onChangeKind={setBodyKind}
                    body={body}
                    onChangeBody={setBody}
                  />
                )}
              </section>
            </div>

            <div className="checks-panel-wrap" style={{ marginTop: "1rem" }}>
              <ChecksPanel checks={checks} onChange={setChecks} resp={resp} />
            </div>
          </main>

          {/* RIGHT: Inspector */}
          <aside className="invar-split-right inspector-wrap">
            <div className="box inspector-card">
              {!resp ? (
                <>
                  <p className="help has-text-grey" style={{ margin: "0.25rem 0 0.5rem" }}>
                    Preview of the request you’re about to send (copyable cURL).
                  </p>
                  <pre className="is-family-monospace" style={{ maxHeight: 420, overflow: "auto" }}>
        {curl}
                  </pre>
                  <div className="buttons are-small">
                    <button
                      className="button is-light"
                      onClick={async () => { try { await navigator.clipboard.writeText(curl); } catch {} }}
                    >Copy cURL</button>
                  </div>
                </>
              ) : (
                <>
                  <ResponseMeta resp={resp} />
                  <ResponseHeaders headers={resp.headers} />
                  <ResponseBody body={resp.body} headers={resp.headers} sizeBytes={resp.sizeBytes} />
                </>
              )}
            </div>
          </aside>
        </div>

        <p className="has-text-grey is-size-7" style={{ marginTop: "0.5rem" }}>
          Tip: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> to send.
        </p>
      </div>
    </section>
  );
}
