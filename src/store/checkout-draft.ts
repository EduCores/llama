"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { chileRegions } from "@/lib/mock-data";
import type { PaymentMethod } from "@/types";

export const DEFAULT_CHECKOUT_REGION =
  chileRegions.find((r) => r.zone === "rm")?.name ?? chileRegions[0].name;

export interface CheckoutDraftData {
  email: string;
  rut: string;
  nombre: string;
  razonSocial: string;
  telefono: string;
  direccion: string;
  region: string;
  comuna: string;
  paymentMethod: PaymentMethod;
}

export const INITIAL_CHECKOUT_DRAFT: CheckoutDraftData = {
  email: "",
  rut: "",
  nombre: "",
  razonSocial: "",
  telefono: "",
  direccion: "",
  region: DEFAULT_CHECKOUT_REGION,
  comuna: "",
  paymentMethod: "webpay",
};

interface CheckoutDraftState extends CheckoutDraftData {
  patchDraft: (partial: Partial<CheckoutDraftData>) => void;
  resetDraft: () => void;
}

export const useCheckoutDraft = create<CheckoutDraftState>()(
  persist(
    (set) => ({
      ...INITIAL_CHECKOUT_DRAFT,
      patchDraft: (partial) =>
        set((state) => {
          let changed = false;
          const next: Partial<CheckoutDraftData> = {};
          for (const key of Object.keys(partial) as Array<keyof CheckoutDraftData>) {
            const val = partial[key];
            if (val !== undefined && state[key] !== val) {
              (next as Record<string, unknown>)[key] = val;
              changed = true;
            }
          }
          return changed ? { ...state, ...next } : state;
        }),
      resetDraft: () => set({ ...INITIAL_CHECKOUT_DRAFT }),
    }),
    {
      name: "llama-checkout-draft",
    }
  )
);
