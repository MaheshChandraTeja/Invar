import React, { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ensureDefaultCollectionDexie as ensureDefaultCollection, listSavedRequestsDexie as listSaved } from "@/lib/persistence.dexie";
import { applyAuth } from "@/lib/auth";
import { runCheck } from "@/features/checks/logic";
import type { TimeLessThanCheck } from "@/features/checks/logic";
import type { RequestInput } from "@/features/request/types";

type Row = {
  id: string;
  name: string;
  request: RequestInput & { auth?: any };
  selected: boolean;
  result?: { pass: boolean; timeMs: number; status: number };
};

export default function Runner() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    (async () => {
      const col = await ensureDefaultCollection();
      const items = await listSaved(col.id);
      setRows(items.map((it: { id: string; name: string; request: RequestInput }) => ({
        id: it.id,
        name: it.name,
        request: it.request as any,
        selected: true,
      })));
    })().catch(console.error);
  }, []);

  const selected = useMemo(() => rows.filter(r => r.selected), [rows]);

  const runAll = async () => {
    setRunning(true);
    const next = [...rows];

    for (let i = 0; i < next.length; i++) {
      if (!next[i].selected) continue;
      const req = applyAuth(next[i].request as any, next[i].request.auth as any);

      const t0 = performance.now();
      try {
        const resp = await invoke<any>("send_request", { req });
        const timeMs = Math.round(performance.now() - t0);

        // simple built-in pass rule: status 2xx & time < 2s
        const basePass = resp.ok && timeMs < 2000;
        // optional: run any default checks
        const timingCheck: TimeLessThanCheck = {
          id: "t",
          kind: "timeLessThan",
          enabled: true,
          label: "Time < 2s",
          ms: 2000,
        };

        const timing = runCheck(timingCheck, resp);

        next[i].result = { pass: basePass && timing.pass, timeMs, status: resp.status };
      } catch {
        const timeMs = Math.round(performance.now() - t0);
        next[i].result = { pass: false, timeMs, status: 0 };
      }
      setRows([...next]); // update after each
    }
    setRunning(false);
  };

  return (
    <section className="section">
      <div className="container is-fluid">
        <h1 className="title is-5">Collection Runner</h1>

        <div className="buttons are-small">
          <button className={`button is-primary ${running ? "is-loading":""}`} onClick={runAll} disabled={running || !selected.length}>
            Run Selected
          </button>
          <button className="button" onClick={() => setRows(rs => rs.map(r => ({ ...r, selected: true })))} disabled={running}>Select all</button>
          <button className="button" onClick={() => setRows(rs => rs.map(r => ({ ...r, selected: false })))} disabled={running}>Clear</button>
        </div>

        <table className="table is-fullwidth is-striped is-hoverable is-narrow">
          <thead>
            <tr>
              <th style={{ width: 36 }}></th>
              <th>Name</th>
              <th>Status</th>
              <th>Time</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td>
                  <input type="checkbox" checked={r.selected} onChange={e => {
                    const v = e.target.checked;
                    setRows(old => old.map(x => x.id===r.id ? { ...x, selected: v } : x));
                  }} />
                </td>
                <td>{r.name}</td>
                <td>{r.result ? r.result.status : "-"}</td>
                <td>{r.result ? `${r.result.timeMs} ms` : "-"}</td>
                <td>
                  {r.result
                    ? (r.result.pass
                        ? <span className="tag is-success is-light is-rounded">PASS</span>
                        : <span className="tag is-danger is-light is-rounded">FAIL</span>)
                    : <span className="tag is-light is-rounded">Pending</span>}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={5} className="has-text-grey">No saved requests yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
