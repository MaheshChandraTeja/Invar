import { create } from "zustand";

type KV = { key: string; value: string };
type EnvState = {
  activeEnvId: string | null;
  globals: KV[];
  locals: KV[];
  setActiveEnv: (id: string | null) => void;
  setGlobals: (kvs: KV[]) => void;
  setLocals: (kvs: KV[]) => void;
};

export const useEnvStore = create<EnvState>((set) => ({
  activeEnvId: null,
  globals: [],
  locals: [],
  setActiveEnv: (id) => set({ activeEnvId: id }),
  setGlobals: (kvs) => set({ globals: kvs }),
  setLocals: (kvs) => set({ locals: kvs }),
}));
