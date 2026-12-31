"use client";

import type { Order } from "@/types";
import type { ConfirmedOrder } from "@/lib/llama-agent-types";
import { DEFAULT_CHECKOUT_REGION } from "@/store/checkout-draft";
import { normalizeExternalRef } from "@/lib/utils";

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

  const buyOrder = normalizeExternalRef(order.orderId);

  if (persistToApi) {
    try {
      const saveRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, gatewayRef: buyOrder }),
      });
      if (!saveRes.ok) {
        console.warn("[checkout] No se pudo persistir la orden previa al pago:", saveRes.status);
      }
    } catch (err) {
      console.warn("[checkout] Error persistiendo orden previa al pago:", err);
    }
  }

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

    const form = document.createElement("form");
    form.method = "POST";
    form.action = json.url;
    const tokenInput = document.createElement("input");
    tokenInput.type = "hidden";
    tokenInput.name = "token_ws";
    tokenInput.value = json.token;
    form.appendChild(tokenInput);
    document.body.appendChild(form);
    form.submit();
    return;
  }

  if (order.paymentMethod === "mercadopago") {
    const origin = window.location.origin;
    const mpItems = order.items.map((it) => ({
      id: it.id,
      title: it.name,
      quantity: it.quantity,
      unit_price: it.price,
    }));
    const refQuery = `&ref=${encodeURIComponent(buyOrder)}`;

    const res = await fetch("/api/mercadopago", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: mpItems,
        shippingCost: order.shippingCost,
        payer: { name: order.customer.nombre, email: order.customer.email },
        externalReference: buyOrder,
        backUrls: {
          success: `${origin}/checkout/success?gateway=mercadopago${refQuery}`,
          failure: `${origin}/checkout/success?gateway=mercadopago&status=failure${refQuery}`,
          pending: `${origin}/checkout/success?gateway=mercadopago&status=pending${refQuery}`,
        },
        notificationUrl: `${origin}/api/mercadopago/webhook`,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Error creando preferencia MercadoPago");

    const redirectUrl = json.redirect_url || json.init_point || json.sandbox_init_point;
    if (!redirectUrl) throw new Error("MercadoPago no devolvió init_point");
    window.location.href = redirectUrl;
  }
}
