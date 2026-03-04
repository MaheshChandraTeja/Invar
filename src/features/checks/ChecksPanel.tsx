import React from "react";
import Badge from "../../components/Badge";
import { ResponseOutput } from "../response/types";
import {
  Check,
  CheckKind,
  createDefaultCheck,
  evaluateChecks,
  isComplete,
  labelOf,
} from "./logic";

export interface ChecksPanelProps {
  checks: Check[];
  onChange: (next: Check[]) => void;
  resp: ResponseOutput | null;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const KIND_OPTIONS: { id: CheckKind; label: string }[] = [
  { id: "statusEquals", label: "Status equals" },
  { id: "headerContains", label: "Header contains" },
  { id: "jsonPathEquals", label: "JSON path equals" },
];

export default function ChecksPanel({
  checks: checksProp,
  onChange,
  resp,
  disabled = false,
  className = "",
  style,
}: ChecksPanelProps) {
  const checks = Array.isArray(checksProp) ? checksProp : [];

  const { results } = evaluateChecks(checks, {
    status: resp?.status ?? 0,
    durationMs: resp?.durationMs ?? 0,
    headers: resp?.headers ?? [],
    body: resp?.body ?? "",
  });

  const upd = (i: number, patch: Partial<Check>) => {
    const next = [...checks];
    next[i] = { ...next[i], ...patch } as Check;
    onChange(next);
  };

  const changeKind = (i: number, kind: CheckKind) => {
    const old = checks[i];
    const newer = createDefaultCheck(kind);
    onChange([
      ...checks.slice(0, i),
      { ...newer, id: old.id, enabled: old.enabled } as Check,
      ...checks.slice(i + 1),
    ]);
  };

  const remove = (i: number) => {
    const next = [...checks];
    next.splice(i, 1);
    onChange(next);
  };

  const add = (kind: CheckKind) => onChange([...checks, createDefaultCheck(kind)]);
  const getResultFor = (id: string) => results.find((r) => r.id === id);

  return (
    <div className={`box ${className}`} style={style}>
      <div className="level" style={{ marginBottom: "0.25rem" }}>
        <div className="level-left">
          <p className="heading" style={{ marginBottom: 0 }}>Checks</p>
        </div>
        <div className="level-right">
          <div className="buttons are-small">
            {KIND_OPTIONS.map((k) => (
              <button
                key={k.id}
                className="button is-dark"
                onClick={() => add(k.id)}
                disabled={disabled}
              >
                + {k.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!checks.length && (
        <p className="help has-text-grey">No checks yet. Add one from the buttons above.</p>
      )}

      <div className="content" style={{ marginBottom: 0 }}>
        {checks.map((c, i) => {
          const res = getResultFor(c.id);
          const complete = isComplete(c);
          const tone = res ? (res.pass ? "success" : "danger") : complete ? "light" : "warning";

          return (
            <div key={c.id} className="box" style={{ padding: "0.75rem", marginBottom: "0.75rem" }}>
              <div className="level">
                <div className="level-left">
                  <div className="field has-addons" style={{ marginBottom: 0 }}>
                    <p className="control">
                      <span className="select is-small">
                        <select
                          value={c.kind}
                          onChange={(e) => changeKind(i, e.target.value as CheckKind)}
                          disabled={disabled}
                          aria-label="Check type"
                        >
                          {KIND_OPTIONS.map((k) => (
                            <option key={k.id} value={k.id}>{k.label}</option>
                          ))}
                        </select>
                      </span>
                    </p>
                    <p className="control is-expanded">
                      <input
                        className="input is-small"
                        placeholder={labelOf(c)}
                        value={c.label || ""}
                        onChange={(e) => upd(i, { label: e.target.value })}
                        disabled={disabled}
                        aria-label="Check label"
                      />
                    </p>
                    <p className="control">
                      <label className="checkbox is-size-7" style={{ padding: "0.5rem 0.75rem", display: "inline-block" }}>
                        <input
                          type="checkbox"
                          checked={c.enabled}
                          onChange={(e) => upd(i, { enabled: e.target.checked })}
                          disabled={disabled}
                          aria-label="Enable check"
                        />{" "}
                        on
                      </label>
                    </p>
                  </div>
                </div>

                <div className="level-right">
                  <Badge
                    text={res ? (res.pass ? "PASS" : "FAIL") : complete ? "READY" : "INCOMPLETE"}
                    tone={tone as any}
                    size="small"
                  />
                  <button
                    className="button is-light is-small"
                    style={{ marginLeft: 8 }}
                    onClick={() => remove(i)}
                    disabled={disabled}
                    title="Remove check"
                    aria-label="Remove check"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="columns is-multiline" style={{ marginTop: "0.25rem" }}>
                {c.kind === "statusEquals" && (
                  <div className="column is-3">
                    <label className="label is-size-7">Expected status</label>
                    <input
                      className="input is-small is-family-monospace"
                      type="number"
                      min={0}
                      placeholder="200"
                      value={(c as any).expected ?? 200}
                      onChange={(e) => upd(i, { ...(c as any), expected: Number(e.target.value) || 0 })}
                      disabled={disabled}
                      aria-label="Expected status"
                    />
                  </div>
                )}

                {c.kind === "headerContains" && (
                  <>
                    <div className="column is-4">
                      <label className="label is-size-7">Header</label>
                      <input
                        className="input is-small is-family-monospace"
                        placeholder="content-type"
                        value={(c as any).header || ""}
                        onChange={(e) => upd(i, { ...(c as any), header: e.target.value })}
                        disabled={disabled}
                        aria-label="Header name"
                      />
                    </div>
                    <div className="column is-6">
                      <label className="label is-size-7">Contains</label>
                      <input
                        className="input is-small is-family-monospace"
                        placeholder="json"
                        value={(c as any).contains || ""}
                        onChange={(e) => upd(i, { ...(c as any), contains: e.target.value })}
                        disabled={disabled}
                        aria-label="Header contains text"
                      />
                    </div>
                  </>
                )}

                {c.kind === "jsonPathEquals" && (
                  <>
                    <div className="column is-5">
                      <label className="label is-size-7">JSON path</label>
                      <input
                        className="input is-small is-family-monospace"
                        placeholder="data.id"
                        value={(c as any).path || ""}
                        onChange={(e) => upd(i, { ...(c as any), path: e.target.value })}
                        disabled={disabled}
                        aria-label="JSON path"
                      />
                    </div>
                    <div className="column is-5">
                      <label className="label is-size-7">Expected value</label>
                      <input
                        className="input is-small is-family-monospace"
                        placeholder="42"
                        value={(c as any).expected ?? ""}
                        onChange={(e) => upd(i, { ...(c as any), expected: e.target.value })}
                        disabled={disabled}
                        aria-label="Expected value"
                      />
                    </div>
                  </>
                )}
              </div>

              {(() => {
                const res = getResultFor(c.id);
                if (!res || (!res.error && !res.details)) return null;
                return (
                  <article className={`message is-${res.pass ? "success" : "danger"} is-small`} style={{ marginTop: "0.5rem" }}>
                    <div className="message-body is-family-monospace">
                      {res.error ? res.error : res.details}
                    </div>
                  </article>
                );
              })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}
