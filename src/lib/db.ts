import Dexie, { Table } from "dexie";
import type { RequestInput, KV } from "@/features/request/types";
import type { AuthConfig } from "@/features/request/types";

export type ID = string;
export type ISO = string;

export type HistoryRow = {
  id: ID;
  ts: ISO;
  reqHash: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  sizeBytes: number;
  label?: string;
};

export type CollectionRow = {
  id: ID;
  name: string;
  updatedAt: ISO;
};

export type SavedRequestRow = {
  id: ID;
  collectionId: ID;
  name: string;
  request: RequestInput & { auth?: AuthConfig };
  examples?: Array<{ name: string; request: RequestInput & { auth?: AuthConfig } }>;
  createdAt: ISO;
  updatedAt: ISO;
};

export type EnvironmentRow = {
  id: ID;
  name: string;
  updatedAt: ISO;
};

export type EnvVarRow = {
  id?: number;
  envId: ID;
  key: string;
  value: string;
};

class InvarDB extends Dexie {

  history!: Table<HistoryRow, ID>;
  collections!: Table<CollectionRow, ID>;
  requests!: Table<SavedRequestRow, ID>;
  envs!: Table<EnvironmentRow, ID>;
  envVars!: Table<EnvVarRow, number>;

  constructor() {
    super("invar_db");

    this.version(1).stores({
      history:    "id, ts, reqHash, url, method, status",
      collections:"id, name, updatedAt",
      requests:   "id, collectionId, name, updatedAt",
      envs:       "id, name, updatedAt",
      envVars:    "++id, envId, key"
    });

    this.version(2).stores({
      history:    "id, ts, reqHash, url, method, status",
      collections:"id, name, updatedAt",
      requests:   "id, collectionId, name, updatedAt, [collectionId+updatedAt]",
      envs:       "id, name, updatedAt",
      envVars:    "++id, envId, key"
    }).upgrade(() => {
    });
  }
}

export const db = new InvarDB();
export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const now = () => new Date().toISOString();
