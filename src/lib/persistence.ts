import { Store } from "@tauri-apps/plugin-store";
import { AuthConfig, RequestInput } from "@/features/request/types";

let store: Store | null = null;
const FILE = ".invar-store.json";
const KEY = "invar";

type ID = string;
type ISO = string;

export type SavedRequest = {
  id: ID;
  name: string;
  request: RequestInput & { auth?: AuthConfig };
  tags?: string[];
  createdAt: ISO;
  updatedAt: ISO;
};

export type Collection = {
  id: ID;
  name: string;
  items: SavedRequest[];
  updatedAt: ISO;
};

export type HistoryItem = {
  id: ID;
  ts: ISO;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  sizeBytes: number;
};

type Root = {
  v: number;
  collections: Collection[];
  history: HistoryItem[];
};

const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const sanitizeAuth = (a?: AuthConfig): AuthConfig | undefined => {
  if (!a) return undefined;
  switch (a.kind) {
    case "Bearer": return { kind: "Bearer", token: "" };
    case "Basic":  return { kind: "Basic", username: a.username || "", password: "" };
    case "APIKey": return { kind: "APIKey", location: a.location, name: a.name || "", value: "" };
    default:       return { kind: "None" };
  }
};

async function getStore(): Promise<Store> {
  if (!store) store = await Store.load(FILE);
  return store!;
}
async function readRoot(): Promise<Root> {
  const s = await getStore();
  const current = (await s.get<Root>(KEY)) || null;
  if (current && typeof current === "object" && Array.isArray(current.collections)) return current;
  const fresh: Root = { v: 1, collections: [], history: [] };
  await s.set(KEY, fresh); await s.save();
  return fresh;
}
async function writeRoot(next: Root) {
  const s = await getStore();
  await s.set(KEY, next);
  await s.save();
}

export async function listCollections(): Promise<Collection[]> {
  const r = await readRoot(); return r.collections;
}

export async function ensureDefaultCollection(): Promise<Collection> {
  const r = await readRoot();
  let c = r.collections.find(c => c.name === "Default");
  if (!c) {
    c = { id: uid(), name: "Default", items: [], updatedAt: now() };
    r.collections.unshift(c);
    await writeRoot(r);
  }
  return c;
}

export async function saveRequestToCollection(
  name: string,
  req: RequestInput,
  auth?: AuthConfig,
  collectionId?: ID
): Promise<SavedRequest> {
  const r = await readRoot();
  const cid = collectionId ?? (await ensureDefaultCollection()).id;
  const col = r.collections.find(c => c.id === cid)!;
  const item: SavedRequest = {
    id: uid(),
    name: name.trim() || deriveName(req),
    request: { ...req, auth: sanitizeAuth(auth) },
    createdAt: now(),
    updatedAt: now(),
  };
  col.items.unshift(item);
  col.updatedAt = now();
  await writeRoot(r);
  return item;
}

export async function listSavedRequests(cid: ID): Promise<SavedRequest[]> {
  const r = await readRoot();
  return r.collections.find(c => c.id === cid)?.items ?? [];
}

export async function loadRequestById(id: ID): Promise<SavedRequest | null> {
  const r = await readRoot();
  for (const c of r.collections) {
    const f = c.items.find(i => i.id === id);
    if (f) return f;
  }
  return null;
}

export async function deleteSavedRequest(id: ID): Promise<boolean> {
  const r = await readRoot();
  let changed = false;
  r.collections = r.collections.map(c => {
    const before = c.items.length;
    c.items = c.items.filter(i => i.id !== id);
    if (c.items.length !== before) { c.updatedAt = now(); changed = true; }
    return c;
  });
  if (changed) await writeRoot(r);
  return changed;
}

export async function appendHistory(h: Omit<HistoryItem, "id" | "ts">) {
  const r = await readRoot();
  r.history.unshift({ id: uid(), ts: now(), ...h });
  if (r.history.length > 500) r.history.length = 500;
  await writeRoot(r);
}
export async function listHistory(): Promise<HistoryItem[]> {
  const r = await readRoot(); return r.history;
}

function deriveName(req: RequestInput) {
  try {
    const u = new URL(req.url);
    const last = u.pathname.split("/").filter(Boolean).pop() || "/";
    return `${req.method} ${last}`;
  } catch { return `${req.method} ${req.url}`; }
}

export async function quickSave(nameHint: string, req: RequestInput, auth?: AuthConfig) {
  const name = nameHint || deriveName(req);
  return saveRequestToCollection(name, req, auth);
}
