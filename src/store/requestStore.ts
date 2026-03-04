import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import type { BodyKind, HttpMethod, KV, RequestInput } from "../features/request/types";
import type { ResponseOutput } from "../features/response/types";
import type { Check, CheckKind } from "../features/checks/logic";
import { createDefaultCheck } from "../features/checks/logic";
import { sendRequestSafe } from "../lib/tauri";

type ReqTab = "params" | "headers" | "body";

export interface RequestState {
  method: HttpMethod;
  url: string;
  params: KV[];
  headers: KV[];
  bodyKind: BodyKind;
  body: string;
  sending: boolean;
  resp: ResponseOutput | null;
  checks: Check[];
  activeReqTab: ReqTab;

  setMethod: (m: HttpMethod) => void;
  setUrl: (u: string) => void;

  setParams: (rows: KV[]) => void;
  addParam: () => void;
  updateParam: (i: number, patch: Partial<KV>) => void;
  removeParam: (i: number) => void;

  setHeaders: (rows: KV[]) => void;
  addHeader: () => void;
  updateHeader: (i: number, patch: Partial<KV>) => void;
  removeHeader: (i: number) => void;

  setBodyKind: (k: BodyKind) => void;
  setBody: (b: string) => void;

  setActiveReqTab: (t: ReqTab) => void;

  setChecks: (c: Check[]) => void;
  addCheck: (kind: CheckKind) => void;
  updateCheck: (i: number, patch: Partial<Check>) => void;
  removeCheck: (i: number) => void;

  clearResponse: () => void;
  resetRequest: () => void;

  send: (opts?: { timeoutMs?: number }) => Promise<ResponseOutput>;
}

const DEFAULT_HEADERS: KV[] = [{ key: "", value: "", enabled: true }];
const DEFAULT_PARAMS: KV[] = [{ key: "", value: "" }];

export const useRequestStore = create<RequestState>()(
  devtools(
    persist(
      immer<RequestState>((set, get) => ({
        method: "GET",
        url: "https://httpbin.org/get",
        params: DEFAULT_PARAMS,
        headers: DEFAULT_HEADERS,
        bodyKind: "None",
        body: "",

        sending: false,
        resp: null,

        checks: [createDefaultCheck("statusEquals")],

        activeReqTab: "params",

        setMethod: (m) => set((s) => { s.method = m; }),
        setUrl: (u) => set((s) => { s.url = u; }),

        setParams: (rows) => set((s) => { s.params = rows.length ? rows : DEFAULT_PARAMS; }),
        addParam: () => set((s) => { s.params.push({ key: "", value: "" }); }),
        updateParam: (i, patch) => set((s) => { Object.assign(s.params[i], patch); }),
        removeParam: (i) => set((s) => {
          s.params.splice(i, 1);
          if (s.params.length === 0) s.params = DEFAULT_PARAMS;
        }),

        setHeaders: (rows) => set((s) => { s.headers = rows.length ? rows : DEFAULT_HEADERS; }),
        addHeader: () => set((s) => { s.headers.push({ key: "", value: "", enabled: true }); }),
        updateHeader: (i, patch) => set((s) => { Object.assign(s.headers[i], patch); }),
        removeHeader: (i) => set((s) => {
          s.headers.splice(i, 1);
          if (s.headers.length === 0) s.headers = DEFAULT_HEADERS;
        }),

        setBodyKind: (k) => set((s) => { s.bodyKind = k; if (k === "None") s.body = ""; }),
        setBody: (b) => set((s) => { s.body = b; }),

        setActiveReqTab: (t) => set((s) => { s.activeReqTab = t; }),

        setChecks: (c) => set((s) => { s.checks = c; }),
        addCheck: (kind) => set((s) => { s.checks.push(createDefaultCheck(kind)); }),
        updateCheck: (i, patch) => set((s) => { Object.assign(s.checks[i], patch); }),
        removeCheck: (i) => set((s) => { s.checks.splice(i, 1); }),

        clearResponse: () => set((s) => { s.resp = null; }),
        resetRequest: () =>
          set((s) => {
            s.method = "GET";
            s.url = "https://httpbin.org/get";
            s.params = DEFAULT_PARAMS;
            s.headers = DEFAULT_HEADERS;
            s.bodyKind = "None";
            s.body = "";
            s.resp = null;
            s.activeReqTab = "params";
            s.checks = [createDefaultCheck("statusEquals")];
          }),

        async send(opts) {
          const { timeoutMs } = opts || {};
          set((s) => { s.sending = true; s.resp = null; });

          const st = get();
          const cleanHeaders = st.headers
            .filter((h) => (h.enabled !== false) && h.key.trim().length > 0)
            .map((h) => ({ key: h.key.trim(), value: h.value }));
          const cleanParams = st.params
            .filter((p) => p.key.trim().length > 0)
            .map((p) => ({ key: p.key.trim(), value: p.value }));

          const req: RequestInput = {
            method: st.method,
            url: st.url.trim(),
            headers: cleanHeaders,
            params: cleanParams,
            bodyKind: st.bodyKind,
            body: st.bodyKind === "None" ? null : st.body,
          };

          const r = await sendRequestSafe(req, { timeoutMs });
          set((s) => { s.sending = false; s.resp = r; });
          return r;
        },
      })),
      { name: "invar:req" }
    )
  )
);

export default useRequestStore;
