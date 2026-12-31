"use client";
import { create } from "zustand";
import type { Order } from "@/types";
import { GREETING_MESSAGE } from "@/lib/llama-agent-prompt";
import { calcNetoIva, fmtCLP, parseAgentResponse } from "@/lib/llama-agent-protocol";
import {
  createInitialHarnessState,
  type ChatMessage,
  type ConfirmedOrder,
  type HarnessState,
} from "@/lib/llama-agent-types";

interface AgentState {
  isOpen: boolean;
  pendingProduct: string | null;
  messages: ChatMessage[];
  harnessState: HarnessState;
  setOpen: (open: boolean) => void;
  setPendingProduct: (name: string | null) => void;
  openWithProduct: (productName: string) => void;
  setMessages: (msgs: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  setHarnessState: (state: HarnessState | ((prev: HarnessState) => HarnessState)) => void;
  syncExternalOrderConfirmation: (order: Order) => void;
  clearMessages: () => void;
}

const INITIAL_PARSED = parseAgentResponse(GREETING_MESSAGE);

function createGreetingMsg(): ChatMessage {
  return {
    id: "greeting",
    role: "agent",
    text: INITIAL_PARSED.cleanText,
    options: INITIAL_PARSED.options,
    paso: null,
    directive: INITIAL_PARSED.directive ?? "MISION_INICIO",
    createdAt: Date.now(),
  };
}

const MAX_STORED = 40;

function cap(msgs: ChatMessage[]): ChatMessage[] {
  if (msgs.length <= MAX_STORED) return msgs;
  return [msgs[0], ...msgs.slice(-(MAX_STORED - 1))];
}

if (typeof window !== "undefined") {
  try {
    localStorage.removeItem("llama-agent");
  } catch {}
}

export const useAgent = create<AgentState>((set) => ({
  isOpen: false,
  pendingProduct: null,
  messages: [createGreetingMsg()],
  harnessState: createInitialHarnessState(),
  setOpen: (isOpen) => set({ isOpen }),
  setPendingProduct: (pendingProduct) => set({ pendingProduct }),
  openWithProduct: (productName: string) => set({ isOpen: true, pendingProduct: productName }),
  setMessages: (msgs) =>
    set((s) => ({
      messages: cap(typeof msgs === "function" ? msgs(s.messages) : msgs),
    })),
  setHarnessState: (state) =>
    set((s) => ({
      harnessState: typeof state === "function" ? state(s.harnessState) : state,
    })),
  syncExternalOrderConfirmation: (order: Order) =>
    set((s) => {
      const folio = order.orderId.replace(/^#/, "");
      if (s.harnessState.confirmedOrders.some((o) => o.folio === folio)) {
        if ((s.harnessState.paso?.step ?? 0) <= 5) {
          return {
            harnessState: {
              ...s.harnessState,
              paso: { flow: s.harnessState.paso?.flow ?? "compra", step: 6 },
            },
          };
        }
        return s;
      }
      const flow = s.harnessState.paso?.flow ?? "compra";
      const { neto, iva } = calcNetoIva(order.grandTotal);
      const isRM = order.region.toLowerCase().includes("metropolitana");
      const items = order.items.map((it) => {
        const lineTotal = it.price * it.quantity;
        const lineTax = calcNetoIva(lineTotal);
        return {
          productId: it.id,
          sku: it.id,
          name: it.name,
          image: it.image,
          quantity: it.quantity,
          unitPrice: it.price,
          lineTotal,
          neto: lineTax.neto,
          iva: lineTax.iva,
          savings: 0,
        };
      });
      const trabajoResumen = items
        .map((i) => `${i.quantity}x ${i.name}`)
        .join(", ")
        .slice(0, 200);
      const confirmedOrder: ConfirmedOrder = {
        folio,
        flow,
        emitida: new Date(order.createdAt).toLocaleDateString("es-CL"),
        nombre: order.customer.nombre,
        rut: order.customer.rut,
        telefono: order.customer.telefono,
        correo: order.customer.email,
        region: order.region,
        comuna: order.comuna,
        direccion: order.customer.direccion,
        documento: order.paymentMethod === "transferencia" ? "factura" : "boleta",
        paymentMethod: order.paymentMethod,
        deliveryMode: isRM ? "despacho_rm" : "envio_regiones",
        fecha: "Confirmado en Checkout Web",
        hora: order.estimatedDays,
        estimatedDays: order.estimatedDays,
        options: s.harnessState.quotedOptions,
        items,
        subtotal: order.subtotal,
        shippingCost: order.shippingCost,
        neto,
        iva,
        grandTotal: order.grandTotal,
        savings: 0,
        trabajoResumen,
      };
      const nextMsg: ChatMessage = {
        id: `web-order-${folio}`,
        role: "agent",
        text: `¡Listo ${order.customer.nombre}! Confirmamos tu pedido **#${folio}** por **${fmtCLP(order.grandTotal)}** (${fmtCLP(neto)} + IVA ${fmtCLP(iva)}).`,
        paso: { flow, step: 6 },
        directive: null,
        confirmedOrder,
        createdAt: Date.now(),
      };
      return {
        messages: cap([...s.messages, nextMsg]),
        harnessState: {
          ...s.harnessState,
          paso: { flow, step: 6 },
          lead: {
            ...s.harnessState.lead,
            nombre: order.customer.nombre,
            rut: order.customer.rut,
            telefono: order.customer.telefono,
            correo: order.customer.email,
            region: order.region,
            comuna: order.comuna,
            direccion: order.customer.direccion,
            paymentMethod: order.paymentMethod,
            documento: confirmedOrder.documento,
            deliveryMode: confirmedOrder.deliveryMode,
            detalle: trabajoResumen,
          },
          confirmedOrders: [...s.harnessState.confirmedOrders, confirmedOrder],
        },
      };
    }),
  clearMessages: () =>
    set({
      messages: [createGreetingMsg()],
      harnessState: createInitialHarnessState(),
    }),
}));
