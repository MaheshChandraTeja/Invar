import React from "react";
import { AuthConfig, AuthKind } from "./types";

type Props = {
  auth: AuthConfig;
  onChange: (next: AuthConfig) => void;
  className?: string;
  style?: React.CSSProperties;
};

const KINDS: AuthKind[] = ["None", "Bearer", "Basic", "APIKey"];

export default function AuthPanel({ auth, onChange, className = "", style }: Props) {
  const set = (patch: Partial<AuthConfig>) => onChange({ ...(auth as any), ...patch } as AuthConfig);

  return (
    <div className={`box ${className}`} style={style}>
      <div className="field is-horizontal">
        <div className="field-label is-normal"><label className="label">Type</label></div>
        <div className="field-body">
          <div className="field">
            <div className="control">
              <div className="select">
                <select
                  value={auth.kind}
                  onChange={(e) => {
                    const k = e.target.value as AuthKind;
                    switch (k) {
                      case "None":  onChange({ kind: "None" }); break;
                      case "Bearer": onChange({ kind: "Bearer", token: "" }); break;
                      case "Basic":  onChange({ kind: "Basic", username: "", password: "" }); break;
                      case "APIKey": onChange({ kind: "APIKey", location: "Header", name: "", value: "" }); break;
                    }
                  }}
                >
                  {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {auth.kind === "Bearer" && (
        <div className="field">
          <label className="label">Token</label>
          <div className="control">
            <input
              className="input is-family-monospace"
              type="password"
              placeholder="eyJhbGciOi..."
              value={auth.token}
              onChange={(e) => set({ token: e.target.value })}
            />
          </div>
          <p className="help">Sent as <code>Authorization: Bearer &lt;token&gt;</code>.</p>
        </div>
      )}

      {auth.kind === "Basic" && (
        <>
          <div className="field">
            <label className="label">Username</label>
            <div className="control">
              <input className="input" value={auth.username}
                     onChange={(e) => set({ username: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label className="label">Password</label>
            <div className="control">
              <input className="input" type="password" value={auth.password}
                     onChange={(e) => set({ password: e.target.value })} />
            </div>
            <p className="help">Sent as <code>Authorization: Basic base64(username:password)</code>.</p>
          </div>
        </>
      )}

      {auth.kind === "APIKey" && (
        <>
          <div className="field is-horizontal">
            <div className="field-label is-normal"><label className="label">Location</label></div>
            <div className="field-body">
              <div className="field">
                <div className="control">
                  <div className="select">
                    <select
                      value={auth.location}
                      onChange={(e) => set({ location: e.target.value as any })}
                    >
                      <option>Header</option>
                      <option>Query</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="field is-horizontal">
            <div className="field-label is-normal"><label className="label">
              {auth.location === "Header" ? "Header name" : "Query name"}
            </label></div>
            <div className="field-body">
              <div className="field">
                <div className="control">
                  <input className="input is-family-monospace"
                         placeholder={auth.location === "Header" ? "X-API-Key" : "api_key"}
                         value={auth.name}
                         onChange={(e) => set({ name: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <div className="control">
                  <input className="input is-family-monospace" type="password"
                         placeholder="••••••••"
                         value={auth.value}
                         onChange={(e) => set({ value: e.target.value })} />
                </div>
              </div>
            </div>
          </div>
          <p className="help">
            {auth.location === "Header"
              ? <>Sends <code>{auth.name || "X-API-Key"}: &lt;value&gt;</code> in headers.</>
              : <>Appends <code>?{auth.name || "api_key"}=&lt;value&gt;</code> to the URL.</>}
          </p>
        </>
      )}
    </div>
  );
}
