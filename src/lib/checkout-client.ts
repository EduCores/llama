"use client";

import type { Order } from "@/types";
import type { ConfirmedOrder } from "@/lib/llama-agent-types";
import { DEFAULT_CHECKOUT_REGION } from "@/store/checkout-draft";

export function buildOrderFromConfirmed(order: ConfirmedOrder): Order {
  return {
    orderId: `#${order.folio}`,
    items: order.items.map((i) => ({
      id: i.productId,
      name: i.name,
      price: i.unitPrice,
      quantity: i.quantity,
      image: i.image ?? "/logo1.png",
    })),
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    grandTotal: order.grandTotal,
    paymentMethod: order.paymentMethod,
    region:
      order.region ||
      (order.deliveryMode === "envio_regiones" ? "Regiones" : DEFAULT_CHECKOUT_REGION),
    comuna: order.comuna,
    customer: {
      nombre: order.razonSocial ? `${order.razonSocial} (${order.nombre})` : order.nombre,
      email: order.correo || "ventas@llamaimport.cl",
      rut: order.rut || "",
      telefono: order.telefono,
      direccion: order.direccion,
    },
    estimatedDays: order.estimatedDays,
    createdAt: new Date().toISOString(),
  };
}

export function saveOrderToSession(order: Order): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem("llama-last-order", JSON.stringify(order));
  } catch {}
}

export async function executePaymentGateway(params: {
  order: Order;
  clearCart: () => void;
  onNavigate: (path: string) => void;
  persistToApi?: boolean;
}): Promise<void> {
  const { order, clearCart, onNavigate, persistToApi = false } = params;

  saveOrderToSession(order);

  if (persistToApi) {
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    }).catch(() => {});
  }

  const buyOrder = order.orderId.replace(/^#/, "").replace(/[^A-Za-z0-9]/g, "").slice(0, 26);

  if (order.paymentMethod === "transferencia") {
    clearCart();
    onNavigate("/checkout/success?gateway=transferencia");
    return;
  }

  if (order.paymentMethod === "webpay") {
    const origin = window.location.origin;
    const sessionId = `S${Date.now()}`;
    const returnUrl = `${origin}/checkout/webpay/return`;

    const res = await fetch("/api/webpay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ buyOrder, sessionId, amount: order.grandTotal, returnUrl }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Error iniciando Webpay");

    window.location.href = `${json.url}?token_ws=${json.token}`;
    return;
  }

  if (order.paymentMethod === "mercadopago") {
    const origin = window.location.origin;
    const mpItems = order.items.map((it) => ({
      title: it.name,
      quantity: it.quantity,
      unit_price: it.price,
    }));

    const res = await fetch("/api/mercadopago", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: mpItems,
        payer: { email: order.customer.email },
        externalReference: buyOrder,
        backUrls: {
          success: `${origin}/checkout/success?gateway=mercadopago`,
          failure: `${origin}/checkout/success?gateway=mercadopago&status=failure`,
          pending: `${origin}/checkout/success?gateway=mercadopago&status=pending`,
        },
        notificationUrl: `${origin}/api/mercadopago/webhook`,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Error creando preferencia MercadoPago");

    const redirectUrl = json.init_point || json.sandbox_init_point;
    if (!redirectUrl) throw new Error("MercadoPago no devolvió init_point");
    window.location.href = redirectUrl;
  }
}
