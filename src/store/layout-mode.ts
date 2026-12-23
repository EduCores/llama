"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LayoutMode = "classic" | "marketplace";

interface LayoutModeState {
  mode: LayoutMode;
  setMode: (mode: LayoutMode) => void;
  toggle: () => void;
}

export const useLayoutMode = create<LayoutModeState>()(
  persist(
    (set) => ({
      mode: "marketplace",
      setMode: (mode) => set({ mode }),
      toggle: () =>
        set((s) => ({
          mode: s.mode === "classic" ? "marketplace" : "classic",
        })),
    }),
    { name: "llama-layout-mode-v2" }
  )
);
