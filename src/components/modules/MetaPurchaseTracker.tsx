"use client";
import { useEffect } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

const ACS_URL = process.env.NEXT_PUBLIC_ACS_API_URL ?? "https://agentic-commerce-stack.vercel.app";

function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : undefined;
}

/**
 * Purchase: dispara el evento en el Pixel (client-side) y en la Conversions API
 * (server-side vía ACS) con el MISMO event_id para dedup de Meta.
 * Guard: se evita duplicar por orderId (sessionStorage).
 */
export function MetaPurchaseTracker({ when = true }: { when?: boolean }) {
  useEffect(() => {
    if (!when) return;
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem("llama-last-order");
    } catch {
      return;
    }
    if (!raw) return;

    let order: {
      orderId?: string;
      grandTotal?: number;
      items?: Array<{ id: string }>;
      customer?: { email?: string };
    };
    try {
      order = JSON.parse(raw);
    } catch {
      return;
    }
    const orderId = order?.orderId;
    if (!orderId) return;
    try {
      if (sessionStorage.getItem("llama-meta-purchase-fired") === orderId) return;
      sessionStorage.setItem("llama-meta-purchase-fired", orderId);
    } catch {
      /* si falla el guard, igual intentamos enviar */
    }

    const value = Number(order.grandTotal ?? 0);
    const currency = "CLP";
    const content_ids = (order.items ?? []).map((i) => i.id);
    const email = order.customer?.email;
    const fbp = getCookie("_fbp");
    const event_source_url = window.location.href;

    void trackMetaEvent("Purchase", { value, currency, content_ids }, { eventID: orderId });

    fetch(`${ACS_URL}/api/meta/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        events: [{ event_name: "Purchase", event_id: orderId, email, value, currency, content_ids, fbp, event_source_url }],
      }),
    }).catch(() => {});
  }, [when]);

  return null;
}