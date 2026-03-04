import { create } from "zustand";
import type { BodyKind, HttpMethod, KV } from "@/features/request/types";
import type { AuthConfig } from "@/features/request/types";

export type TabSnapshot = {
  id: string;
  title: string;
  method: HttpMethod;
  url: string;
  params: KV[];
  headers: KV[];
  bodyKind: BodyKind;
  body: string;
  auth: AuthConfig;
};

type TabsState = {
  tabs: TabSnapshot[];
  activeId: string | null;
  newFrom: (snap: Omit<TabSnapshot,"id">) => string;
  updateActive: (partial: Partial<Omit<TabSnapshot,"id">>) => void;
  switchTo: (id: string) => void;
  close: (id: string) => void;
  getActive: () => TabSnapshot | null;
};

const uid = () => Math.random().toString(36).slice(2);

export const useTabsStore = create<TabsState>((set, get) => ({
  tabs: [],
  activeId: null,
  newFrom: (snap) => {
    const id = uid();
    const t: TabSnapshot = { id, ...snap, title: snap.title || snap.url || "Untitled" };
    set(s => ({ tabs: [...s.tabs, t], activeId: id }));
    return id;
  },
  updateActive: (partial) => set(s => {
    if (!s.activeId) return s;
    return { tabs: s.tabs.map(t => t.id===s.activeId ? { ...t, ...partial } : t) };
  }),
  switchTo: (id) => set({ activeId: id }),
  close: (id) => set(s => {
    const idx = s.tabs.findIndex(t => t.id===id);
    const tabs = s.tabs.filter(t => t.id!==id);
    let activeId = s.activeId;
    if (activeId === id) activeId = tabs[idx] ? tabs[idx].id : (tabs[idx-1]?.id ?? null);
    return { tabs, activeId };
  }),
  getActive: () => {
    const s = get(); return s.tabs.find(t => t.id===s.activeId) ?? null;
  }
}));
