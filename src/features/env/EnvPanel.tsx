import React, { useEffect, useState } from "react";
import { useEnvStore } from "@/store/envStore";
import { listEnvironments, listEnvVars, createEnvironment, setEnvVars } from "@/lib/persistence.dexie";

type KV = { key: string; value: string };

export default function EnvPanel() {
  const { activeEnvId, setActiveEnv, globals, setGlobals, locals, setLocals } = useEnvStore();
  const [envs, setEnvs] = useState<{ id: string; name: string }[]>([]);
  const [vars, setVars] = useState<KV[]>([]);

  useEffect(() => { (async () => setEnvs(await listEnvironments()))(); }, []);
  useEffect(() => { (async () => { if (activeEnvId) setVars(await listEnvVars(activeEnvId)); })(); }, [activeEnvId]);

  return (
    <div className="box">
      <div className="field is-horizontal">
        <div className="field-label is-normal"><label className="label">Environment</label></div>
        <div className="field-body">
          <div className="field has-addons">
            <div className="control is-expanded">
              <div className="select is-fullwidth">
                <select value={activeEnvId ?? ""} onChange={(e) => setActiveEnv(e.target.value || null)}>
                  <option value="">— None —</option>
                  {envs.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
            </div>
            <div className="control">
              <button className="button is-light" onClick={async () => {
                const name = prompt("New environment name:"); if (!name) return;
                const env = await createEnvironment(name);
                setEnvs(await listEnvironments());
                setActiveEnv(env.id);
              }}>New</button>
            </div>
            {activeEnvId && (
              <div className="control">
                <button className="button is-light" onClick={async () => {
                  await setEnvVars(activeEnvId, vars.map(v => ({ ...v } as any)));
                }}>Save Vars</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeEnvId && (
        <>
          <p className="heading">Environment Variables</p>
          {vars.map((v, i) => (
            <div className="field is-grouped" key={i} style={{ marginBottom: 6 }}>
              <p className="control is-expanded"><input className="input is-family-monospace" placeholder="KEY" value={v.key} onChange={(e)=>{ const n=[...vars]; n[i]={...n[i], key:e.target.value}; setVars(n); }} /></p>
              <p className="control is-expanded"><input className="input is-family-monospace" placeholder="value" value={v.value} onChange={(e)=>{ const n=[...vars]; n[i]={...n[i], value:e.target.value}; setVars(n); }} /></p>
              <p className="control"><button className="button is-light" onClick={()=>{ const n=[...vars]; n.splice(i,1); setVars(n); }}>×</button></p>
            </div>
          ))}
          <button className="button is-light" onClick={()=> setVars([...vars, {key:"", value:""}])}>Add var</button>
        </>
      )}

      <hr />
      <p className="heading">Globals</p>
      {globals.map((v, i) => (
        <div className="field is-grouped" key={i} style={{ marginBottom: 6 }}>
          <p className="control is-expanded"><input className="input is-family-monospace" placeholder="KEY" value={v.key} onChange={(e)=>{ const n=[...globals]; n[i]={...n[i], key:e.target.value}; setGlobals(n); }} /></p>
          <p className="control is-expanded"><input className="input is-family-monospace" placeholder="value" value={v.value} onChange={(e)=>{ const n=[...globals]; n[i]={...n[i], value:e.target.value}; setGlobals(n); }} /></p>
          <p className="control"><button className="button is-light" onClick={()=>{ const n=[...globals]; n.splice(i,1); setGlobals(n); }}>×</button></p>
        </div>
      ))}
      <button className="button is-light" onClick={()=> setGlobals([...globals, {key:"", value:""}])}>Add global</button>

      <hr />
      <p className="heading">Locals (this request only)</p>
      {locals.map((v, i) => (
        <div className="field is-grouped" key={i} style={{ marginBottom: 6 }}>
          <p className="control is-expanded"><input className="input is-family-monospace" placeholder="KEY" value={v.key} onChange={(e)=>{ const n=[...locals]; n[i]={...n[i], key:e.target.value}; setLocals(n); }} /></p>
          <p className="control is-expanded"><input className="input is-family-monospace" placeholder="value" value={v.value} onChange={(e)=>{ const n=[...locals]; n[i]={...n[i], value:e.target.value}; setLocals(n); }} /></p>
          <p className="control"><button className="button is-light" onClick={()=>{ const n=[...locals]; n.splice(i,1); setLocals(n); }}>×</button></p>
        </div>
      ))}
      <button className="button is-light" onClick={()=> setLocals([...locals, {key:"", value:""}])}>Add local</button>
    </div>
  );
}
