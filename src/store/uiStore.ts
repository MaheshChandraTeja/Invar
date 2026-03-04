import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

type Theme = "system" | "light" | "dark";

export interface Notice {
  id: string;
  kind: "info" | "success" | "warning" | "danger";
  message: string;
  ts: number;
}

export interface UIState {
  theme: Theme;
  sidebarCollapsed: boolean;

  showSettings: boolean;

  notices: Notice[];

  setTheme: (t: Theme) => void;
  toggleSidebar: () => void;

  setShowSettings: (v: boolean) => void;

  pushNotice: (n: Omit<Notice, "id" | "ts"> & { id?: string }) => string;
  dismissNotice: (id: string) => void;
  clearNotices: () => void;
}

const genId = () => "ntf_" + Math.random().toString(36).slice(2, 10);

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      immer<UIState>((set) => ({
        theme: "system",
        sidebarCollapsed: false,
        showSettings: false,
        notices: [],

        setTheme: (t) => set((s) => { s.theme = t; }),
        toggleSidebar: () => set((s) => { s.sidebarCollapsed = !s.sidebarCollapsed; }),

        setShowSettings: (v) => set((s) => { s.showSettings = v; }),

        pushNotice: (n) => {
          const id = n.id || genId();
          set((s) => {
            s.notices.unshift({
              id,
              kind: n.kind,
              message: n.message,
              ts: Date.now(),
            });
            s.notices = s.notices.slice(0, 20);
          });
          return id;
        },

        dismissNotice: (id: string) =>
        set((s: UIState) => {
          s.notices = s.notices.filter((x: Notice) => x.id !== id);
        }),

        clearNotices: () => set((s) => { s.notices = []; }),
      })),
      { name: "invar:ui" }
    )
  )
);

export default useUIStore;

export function applyTheme(theme: Theme) {
  const el = document.documentElement;
  el.dataset.theme = theme;
}
