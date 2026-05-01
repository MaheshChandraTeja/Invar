import { db, uid, now, type ID, type HistoryRow, type CollectionRow, type SavedRequestRow, type EnvironmentRow, type EnvVarRow } from "@/lib/db";
import type { RequestInput } from "@/features/request/types";
import type { AuthConfig } from "@/features/request/types";
import { hashRequestLike } from "@/lib/hash";
import { save, open } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

export async function appendHistoryDexie(r: {
  method: string; url: string; status: number; durationMs: number; sizeBytes: number; label?: string;
  normalizedForHash?: string;
}) {
  const base = r.normalizedForHash ?? `${r.method} ${r.url}`;
  const id = uid();
  const reqHash = await hashRequestLike(base);
  const row: HistoryRow = { id, ts: now(), reqHash, method: r.method, url: r.url, status: r.status, durationMs: r.durationMs, sizeBytes: r.sizeBytes, label: r.label };
  await db.history.add(row);
  const count = await db.history.count();
  if (count > 1000) {
    const old = await db.history.orderBy("ts").limit(count - 1000).toArray();
    await db.history.bulkDelete(old.map((x: HistoryRow) => x.id));
  }
}

export const listHistoryDexie = () => db.history.orderBy("ts").reverse().toArray();

export async function ensureDefaultCollectionDexie() {
  const hit = await db.collections.where("name").equals("Default").first();
  if (hit) return hit;
  const row = { id: uid(), name: "Default", updatedAt: now() };
  await db.collections.add(row);
  return row;
}

export const listCollectionsDexie = () => db.collections.orderBy("updatedAt").reverse().toArray();
export const listSavedRequestsDexie = async (collectionId: string) => {
  const items = await db.requests
    .where("collectionId")
    .equals(collectionId)
    .sortBy("updatedAt");
  return items.reverse();
};

const sanitizeAuth = (a?: AuthConfig): AuthConfig | undefined => {
  if (!a) return undefined;
  switch (a.kind) {
    case "Bearer": return { kind: "Bearer", token: "" };
    case "Basic":  return { kind: "Basic", username: a.username || "", password: "" };
    case "APIKey": return { kind: "APIKey", location: a.location, name: a.name || "", value: "" };
    default: return { kind: "None" };
  }
};

export async function saveRequestToCollectionDexie(name: string, req: RequestInput, auth?: AuthConfig, collectionId?: ID) {
  const col = collectionId ? await db.collections.get(collectionId) : await ensureDefaultCollectionDexie();
  if (!col) throw new Error("Collection not found");
  const row: SavedRequestRow = {
    id: uid(),
    collectionId: col.id,
    name: name.trim() || `${req.method} ${req.url}`,
    request: { ...req, auth: sanitizeAuth(auth) },
    createdAt: now(),
    updatedAt: now()
  };
  await db.requests.add(row);
  await db.collections.update(col.id, { updatedAt: now() });
  return row;
}

export const loadRequestByIdDexie = (id: ID) => db.requests.get(id);
export const deleteSavedRequestDexie = (id: ID) => db.requests.delete(id);

export async function createEnvironment(name: string): Promise<EnvironmentRow> {
  const row: EnvironmentRow = { id: uid(), name: name.trim(), updatedAt: now() };
  await db.envs.add(row);
  return row;
}
export const listEnvironments = () => db.envs.orderBy("updatedAt").reverse().toArray();
export const listEnvVars = (envId: ID) => db.envVars.where("envId").equals(envId).toArray();
export const setEnvVars = async (envId: ID, vars: EnvVarRow[]) => {
  await db.envVars.where("envId").equals(envId).delete();
  vars.forEach(v => (v.envId = envId));
  await db.envVars.bulkAdd(vars);
  await db.envs.update(envId, { updatedAt: now() });
};

type ExportShape = {
  v: number;
  exportedAt: string;
  collections: Array<CollectionRow & { items: SavedRequestRow[] }>;
  environments: Array<EnvironmentRow & { vars: EnvVarRow[] }>;
};

export async function exportAllToJson() {
  const collections = await db.collections.toArray();
  const out: ExportShape = {
    v: 1,
    exportedAt: now(),
    collections: await Promise.all(
      collections.map(async (c: CollectionRow) => ({
        ...c,
        items: await db.requests.where("collectionId").equals(c.id).toArray(),
      }))
    ),
    environments: await Promise.all(
      (await db.envs.toArray()).map(async (e: EnvironmentRow) => ({
        ...e,
        vars: await db.envVars.where("envId").equals(e.id).toArray(),
      }))
    ),
  };

  const json = JSON.stringify(out, null, 2);

  try {
    const w = window as any;
    if (typeof w.showSaveFilePicker === "function") {
      const handle = await w.showSaveFilePicker({
        suggestedName: "invar-export.json",
        types: [{ description: "JSON", accept: { "application/json": [".json"] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(json);
      await writable.close();
      return;
    }
  } catch (e) {
    console.warn("showSaveFilePicker failed; falling back:", e);
  }

  try {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "invar-export.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  } catch (e) {
    console.warn("Anchor download fallback failed; falling back to clipboard:", e);
  }

  try {
    await navigator.clipboard.writeText(json);
    alert("Export JSON copied to clipboard.");
  } catch {
    alert("Export failed. See console.");
  }
}

export async function importAllFromJson() {
  try {
    const w = window as any;
    if (typeof w.showOpenFilePicker === "function") {
      const [handle] = await w.showOpenFilePicker({
        multiple: false,
        types: [{ description: "JSON", accept: { "application/json": [".json"] } }],
      });
      const file = await handle.getFile();
      const text = await file.text();
      await importJsonPayload(text);
      return;
    }
  } catch (e) {
    console.warn("showOpenFilePicker failed; falling back:", e);
  }

  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  const file: File | null = await new Promise((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
  if (!file) return;
  const text = await file.text();
  await importJsonPayload(text);
}

async function importJsonPayload(text: string) {
  const data = JSON.parse(text) as any;
  if (!data?.v) throw new Error("Invalid export file");

  await db.transaction("rw", db.collections, db.requests, db.envs, db.envVars, async () => {
    for (const c of data.collections ?? []) {
      const newColId = uid();
      await db.collections.add({ id: newColId, name: c.name, updatedAt: now() });
      for (const item of c.items ?? []) {
        await db.requests.add({
          ...item,
          id: uid(),
          collectionId: newColId,
          createdAt: now(),
          updatedAt: now(),
        });
      }
    }
    for (const e of data.environments ?? []) {
      const newEnvId = uid();
      await db.envs.add({ id: newEnvId, name: e.name, updatedAt: now() });
      for (const v of e.vars ?? []) {
        await db.envVars.add({ envId: newEnvId, key: v.key, value: v.value });
      }
    }
  });
}
