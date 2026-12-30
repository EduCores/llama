"use client";
import { products } from "@/lib/mock-data";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import type {
  AgentTurnResponse,
  CartActionPayload,
  HarnessState,
} from "@/lib/llama-agent-types";

export function findCatalogProduct(skuOrId?: string) {
  const key = (skuOrId ?? "").trim().toLowerCase();
  if (!key) return undefined;
  return products.find(
    (p) =>
      p.sku.toLowerCase() === key ||
      p.id.toLowerCase() === key ||
      p.slug.toLowerCase() === key
  );
}

export function makeMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function readableUserEcho(raw: string): string {
  if (raw === "__SHUFFLE__") return "Ver otras 3 opciones";
  if (/^cat:/i.test(raw)) return raw.replace(/^cat:/i, "").replace(/-/g, " ");
  if (/^horario:/i.test(raw)) {
    const [, hora] = raw.split("|");
    return `Horario elegido: ${(hora ?? "").trim()}`;
  }
  if (/^entrega:/i.test(raw)) {
    const qty = raw.match(/cantidad=(\d+)/i)?.[1] ?? "1";
    const mode = raw.match(/modalidad=([^|]+)/i)?.[1]?.trim() ?? "despacho_rm";
    const label =
      mode === "envio_regiones"
        ? "Envío a Regiones"
        : mode === "retiro_tienda"
          ? "Retiro Santiago Centro"
          : "Despacho 24h RM";
    return `${qty} ${Number(qty) === 1 ? "unidad" : "unidades"} · ${label}`;
  }
  if (/^volumen_b2b:/i.test(raw)) {
    const doc = raw.match(/documento=(\w+)/i)?.[1] ?? "factura";
    const itemsRaw = raw.match(/items=([^|]+)/i)?.[1] ?? "";
    const count = itemsRaw.split(",").filter(Boolean).length;
    return `Volumen B2B: ${count} ${count === 1 ? "producto" : "productos"} · ${doc === "factura" ? "Factura B2B" : "Boleta"}`;
  }
  if (/^datos(_b2b)?:/i.test(raw)) {
    const nombre = raw.match(/nombre=([^|]+)/i)?.[1]?.trim() ?? "";
    const correo = raw.match(/correo=([^|]+)/i)?.[1]?.trim() ?? "";
    const comuna = raw.match(/comuna=([^|]+)/i)?.[1]?.trim() ?? "";
    const tel = raw.match(/telefono=([^|]+)/i)?.[1]?.trim() ?? "";
    return `Mis datos: ${nombre}${correo ? ` · ${correo}` : ""}${tel ? ` · ${tel}` : ""}${comuna ? ` · ${comuna}` : ""}`;
  }
  return raw;
}

export function buildPageContext(pathname: string) {
  const cartState = useCart.getState();
  const prodMatch = pathname.match(/^\/producto\/([^/?#]+)/i);
  const viewing = prodMatch ? findCatalogProduct(decodeURIComponent(prodMatch[1])) : undefined;
  return {
    pathname,
    ...(viewing
      ? {
          currentProduct: {
            id: viewing.id,
            sku: viewing.sku,
            name: viewing.name,
            price: viewing.price,
            stock: viewing.stock,
          },
        }
      : {}),
    cart: {
      items: cartState.items.map((i) => ({
        sku: i.product.sku,
        name: i.product.name,
        qty: i.quantity,
        price: i.product.price,
      })),
      count: cartState.count(),
      total: cartState.total(),
    },
  };
}

export function applyCartActions(actions: CartActionPayload[]) {
  if (!actions.length) return;
  const cartState = useCart.getState();
  for (const act of actions) {
    if (act.action === "open") {
      cartState.setOpen(true);
    } else if (act.action === "clear") {
      cartState.clearCart();
      toast("Carrito vaciado", { variant: "info" });
    } else if (act.action === "remove" && act.sku) {
      const existing = cartState.items.find(
        (i) =>
          i.product.sku.toLowerCase() === act.sku!.toLowerCase() ||
          i.product.id.toLowerCase() === act.sku!.toLowerCase()
      );
      if (existing) {
        cartState.removeItem(existing.product.id);
        toast(`Quitado del carrito: ${existing.product.name}`, { variant: "info" });
      }
    } else if ((act.action === "add" || act.action === "update_qty") && act.sku) {
      const prod = findCatalogProduct(act.sku);
      const qty = Math.max(1, Number(act.qty ?? 1));
      if (prod) {
        if (act.action === "add") {
          cartState.addItem(prod, qty);
          toast(`Agregado al carrito: ${prod.name}`, {
            description: `Cantidad: ${qty}`,
            variant: "success",
          });
        } else {
          const exists = cartState.items.some((i) => i.product.id === prod.id);
          if (exists) cartState.updateQty(prod.id, qty);
          else cartState.addItem(prod, qty);
          toast(`Carrito actualizado: ${prod.name} x${qty}`, { variant: "success" });
        }
      }
    }
  }
}

export async function callAgentTurn(params: {
  message: string;
  triggerProduct?: string;
  history: Array<{ role: "user" | "agent"; text: string }>;
  state: HarnessState;
  pathname: string;
}): Promise<AgentTurnResponse> {
  const res = await fetch("/api/agent/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: params.message,
      triggerProduct: params.triggerProduct,
      history: params.history.slice(-10),
      state: params.state,
      pageContext: buildPageContext(params.pathname),
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as AgentTurnResponse;
}
