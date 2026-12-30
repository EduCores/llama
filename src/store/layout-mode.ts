"use client";
import { create } from "zustand";

export type LayoutMode = "marketplace";

interface LayoutModeState {
  mode: LayoutMode;
  setMode: (mode: LayoutMode) => void;
  toggle: () => void;
}

export const useLayoutMode = create<LayoutModeState>()(() => ({
  mode: "marketplace",
  setMode: () => {},
  toggle: () => {},
}));
