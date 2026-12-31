import { chileRegions, getChileShipping, products, superCategories } from "@/lib/mock-data";
import { searchProductsGeneric } from "@/lib/search";
import { normalizeExternalRef } from "@/lib/utils";
import { db } from "@/data";
import type { Order, PaymentMethod, Product, SuperCategoryId } from "@/types";
import {
  calcNetoIva,
  fmtCLP,
  FREE_SHIPPING_RM_THRESHOLD,
  getTierUnitPrice,
  SHIPPING_COST_REGIONES,
  SHIPPING_COST_RM,
} from "./llama-agent-protocol";
export { getTierUnitPrice };
import type {
  CartActionPayload,
  ConfirmedOrder,
  DeliveryMode,
  DeliverySlotDay,
  HarnessState,
  LeadData,
  QuotedOption,
  QuoteLineItem,
} from "./llama-agent-types";

const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const MONTH_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Horario oficial Llama Import: Lun–Jue 10:00–18:00, Vie 10:00–16:00
const SLOTS_MON_THU = ["10:00", "12:00", "14:00", "16:00"];
const SLOTS_FRI = ["10:00", "12:00", "14:00"];

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function calcShippingCost(
  deliveryMode: DeliveryMode,
  subtotal: number,
  region?: string
): { cost: number; estimatedDays: string } {
  if (deliveryMode === "retiro_tienda") {
    return { cost: 0, estimatedDays: "Retiro en el día (Lun–Jue 10–18h / Vie 10–16h)" };
  }
  if (region && chileRegions.some((r) => r.name === region)) {
    return getChileShipping(region, subtotal);
  }
  if (deliveryMode === "envio_regiones") {
    return { cost: SHIPPING_COST_REGIONES, estimatedDays: "2 a 4 días hábiles" };
  }
  const free = subtotal >= FREE_SHIPPING_RM_THRESHOLD;
  return { cost: free ? 0 : SHIPPING_COST_RM, estimatedDays: "24 horas hábiles RM" };
}

export function toQuotedOptions(selected: Product[], qty = 1): QuotedOption[] {
  const labels = ["Económica", "Recomendada", "Profesional"];
  return selected.slice(0, 3).map((p, idx) => {
    const unitPrice = getTierUnitPrice(p, qty);
    const subtotal = unitPrice * qty;
    const { neto, iva, total } = calcNetoIva(subtotal);
    return {
      optionNumber: idx + 1,
      label: selected.length === 1 ? "Recomendada" : labels[idx] ?? `Opción ${idx + 1}`,
      productId: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      image: p.images[0] ?? "/logo1.png",
      warranty: p.warranty,
      stock: p.stock,
      secCertified: p.secCertified,
      unitPrice,
      quantity: qty,
      subtotal,
      neto,
      iva,
      total,
      tierPrices: p.tierPrices,
    };
  });
}

function pickThreeBalanced(pool: Product[]): Product[] {
  const inStock = pool.filter((p) => p.stock > 0);
  const src = inStock.length >= 3 ? inStock : pool;
  if (src.length <= 3) return src;
  const byPrice = [...src].sort((a, b) => a.price - b.price);
  const low = byPrice[0];
  const mid = byPrice[Math.floor(byPrice.length / 2)];
  const high = byPrice[byPrice.length - 1];
  const unique: Product[] = [];
  for (const p of [low, mid, high]) {
    if (!unique.some((u) => u.id === p.id)) unique.push(p);
  }
  for (const p of byPrice) {
    if (unique.length >= 3) break;
    if (!unique.some((u) => u.id === p.id)) unique.push(p);
  }
  return unique.slice(0, 3);
}

/** Tool 1: buscar_catalogo */
export function toolBuscarCatalogo(params: {
  query?: string;
  categoryId?: SuperCategoryId;
  maxPrice?: number;
  exactProductName?: string;
  qty?: number;
  excludeIds?: string[];
  allowFallback?: boolean;
}): { options: QuotedOption[]; totalFound: number; categoryName?: string } {
  const qty = Math.max(1, params.qty ?? 1);
  const excludeSet = new Set(params.excludeIds ?? []);
  let pool: Product[] = [];
  let categoryName: string | undefined;

  if (params.exactProductName) {
    const target = params.exactProductName.trim().toLowerCase();
    const exact = products.find(
      (p) =>
        p.name.toLowerCase() === target ||
        p.sku.toLowerCase() === target ||
        p.id.toLowerCase() === target ||
        p.slug.toLowerCase() === target
    );
    if (exact) {
      const siblings = products
        .filter((p) => p.categoryId === exact.categoryId && p.id !== exact.id && p.stock > 0)
        .sort((a, b) => Math.abs(a.price - exact.price) - Math.abs(b.price - exact.price));
      const picked = [exact, ...siblings.slice(0, 2)].sort((a, b) => a.price - b.price);
      // Put exact product always in options (preserve order by price, or exact first if single)
      return {
        options: toQuotedOptions(picked, qty),
        totalFound: picked.length,
        categoryName: superCategories.find((c) => c.id === exact.categoryId)?.name,
      };
    }
  }

  if (params.categoryId) {
    pool = products.filter((p) => p.categoryId === params.categoryId);
    categoryName = superCategories.find((c) => c.id === params.categoryId)?.name;
  }

  if (params.query && params.query.trim().length > 0) {
    const found = searchProductsGeneric(params.query.trim(), 20).map((r) => r.product);
    if (pool.length > 0) {
      const filtered = found.filter((p) => p.categoryId === params.categoryId);
      pool = filtered.length > 0 ? filtered : found;
    } else {
      pool = found;
    }
  }

  if (pool.length === 0) {
    const isBrowseAll = !params.query?.trim() && !params.categoryId;
    const isOffersQuery = params.query?.trim().toLowerCase() === "ofertas";
    if (params.allowFallback === true || isBrowseAll || isOffersQuery) {
      pool = products.filter((p) => p.isBestSeller || p.isFeatured || p.isFlashSale);
    } else {
      return { options: [], totalFound: 0, categoryName };
    }
  }

  if (typeof params.maxPrice === "number" && params.maxPrice > 0) {
    const under = pool.filter((p) => p.price <= params.maxPrice!);
    if (under.length > 0) pool = under;
  }

  let candidatePool = pool;
  if (excludeSet.size > 0) {
    const fresh = pool.filter((p) => !excludeSet.has(p.id));
    if (fresh.length > 0) {
      candidatePool = fresh;
    } else {
      // Fallback: rotate from full catalog excluding already seen
      const globalFresh = products.filter((p) => p.stock > 0 && !excludeSet.has(p.id));
      if (globalFresh.length > 0) candidatePool = globalFresh;
    }
  }

  const picked = pickThreeBalanced(candidatePool);
  return {
    options: toQuotedOptions(picked, qty),
    totalFound: pool.length,
    categoryName,
  };
}

/** Tool 2: cotizar_pedido */
export function toolCotizarPedido(params: {
  items: Array<{ productId?: string; sku?: string; quantity: number }>;
  deliveryMode?: DeliveryMode;
  region?: string;
}): {
  items: QuoteLineItem[];
  subtotal: number;
  shippingCost: number;
  neto: number;
  iva: number;
  grandTotal: number;
  savings: number;
  estimatedDays: string;
  freeShippingGap: number;
} {
  const deliveryMode: DeliveryMode = params.deliveryMode ?? "despacho_rm";
  const lineItems: QuoteLineItem[] = [];
  let subtotal = 0;
  let savings = 0;

  for (const req of params.items) {
    const key = (req.productId || req.sku || "").trim().toLowerCase();
    const product = products.find(
      (p) => p.id.toLowerCase() === key || p.sku.toLowerCase() === key || p.slug.toLowerCase() === key
    );
    if (!product) continue;
    const qty = Math.max(1, Math.floor(req.quantity || 1));
    const unitPrice = getTierUnitPrice(product, qty);
    const lineTotal = unitPrice * qty;
    const { neto, iva } = calcNetoIva(lineTotal);
    const lineSavings = Math.max(0, (product.price - unitPrice) * qty);
    subtotal += lineTotal;
    savings += lineSavings;
    lineItems.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      image: product.images[0] ?? "/logo1.png",
      brand: product.brand,
      warranty: product.warranty,
      quantity: qty,
      unitPrice,
      lineTotal,
      neto,
      iva,
      savings: lineSavings,
    });
  }

  const ship = calcShippingCost(deliveryMode, subtotal, params.region);
  const grandTotal = subtotal + ship.cost;
  const { neto, iva } = calcNetoIva(grandTotal);
  const freeShippingGap =
    deliveryMode === "despacho_rm" ? Math.max(0, FREE_SHIPPING_RM_THRESHOLD - subtotal) : 0;

  return {
    items: lineItems,
    subtotal,
    shippingCost: ship.cost,
    neto,
    iva,
    grandTotal,
    savings,
    estimatedDays: ship.estimatedDays,
    freeShippingGap,
  };
}

/** Tool 3: ver_horarios_despacho */
export function toolVerHorariosDespacho(occupiedInput?: Record<string, string[]>): {
  slots: DeliverySlotDay[];
  occupied: Record<string, string[]>;
} {
  const occupied: Record<string, string[]> = { ...(occupiedInput ?? {}) };
  const slots: DeliverySlotDay[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  let added = 0;
  let dayIndex = 0;
  while (added < 6) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow === 0 || dow === 6) continue;
    const dateKey = ymd(cursor);
    const baseSlots = dow === 5 ? SLOTS_FRI : SLOTS_MON_THU;

    if (!occupied[dateKey]) {
      occupied[dateKey] = baseSlots.filter((_, j) => (dayIndex * 7 + j * 3) % 5 === 0);
    }

    const free = baseSlots
      .filter((s) => !occupied[dateKey].includes(s))
      .map((s) => {
        const startH = Number(s.slice(0, 2));
        return `${s} a ${String(startH + 2).padStart(2, "0")}:00`;
      });

    if (free.length > 0) {
      slots.push({
        fecha: dateKey,
        diaLabel: `${DAY_SHORT[dow]} ${cursor.getDate()} ${MONTH_SHORT[cursor.getMonth()]}`,
        diaFull: `${DAY_NAMES[dow]} ${cursor.getDate()} de ${MONTH_NAMES[cursor.getMonth()]}`,
        bloques: free,
      });
    }

    added++;
    dayIndex++;
  }

  return { slots, occupied };
}

/** Tool 4: guardar_datos_cliente */
export function toolGuardarDatosCliente(state: HarnessState, data: Partial<LeadData>): HarnessState {
  const nextLead: LeadData = { ...state.lead };
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      (nextLead as Record<string, unknown>)[k] = v;
    }
  }
  return { ...state, lead: nextLead };
}

function generateFolio(flow: "compra" | "mayorista"): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rnd = String(Math.floor(100 + Math.random() * 900));
  return `${flow === "mayorista" ? "LI-B2B" : "LI-WEB"}-${yy}${mm}${dd}-${rnd}`;
}

function emitidaHoy(): string {
  const now = new Date();
  return `${now.getDate()} de ${MONTH_NAMES[now.getMonth()]} de ${now.getFullYear()}`;
}

/** Tool 5: confirmar_pedido_cotizacion */
export async function toolConfirmarPedidoCotizacion(params: {
  state: HarnessState;
  flow: "compra" | "mayorista";
  nombre: string;
  telefono: string;
  comuna: string;
  region?: string;
  direccion: string;
  razonSocial?: string;
  rut?: string;
  correo?: string;
  documento?: "boleta" | "factura";
  paymentMethod?: PaymentMethod;
  deliveryMode?: DeliveryMode;
  fecha?: string;
  hora?: string;
  items?: Array<{ productId?: string; sku?: string; quantity: number }>;
}): Promise<{
  ok: boolean;
  error?: string;
  order?: ConfirmedOrder;
  state: HarnessState;
  cartActions?: CartActionPayload[];
}> {
  const nombre = params.nombre?.trim();
  const digits = String(params.telefono ?? "").replace(/\D/g, "");
  const comuna = params.comuna?.trim();
  const direccion = params.direccion?.trim();

  if (!nombre || digits.length < 8 || !comuna || !direccion) {
    return {
      ok: false,
      error: "Faltan datos obligatorios (nombre, celular válido de 8 dígitos, comuna y dirección).",
      state: params.state,
    };
  }

  const deliveryMode: DeliveryMode = params.deliveryMode ?? params.state.lead.deliveryMode ?? "despacho_rm";
  const schedule = toolVerHorariosDespacho(params.state.occupiedSlots);
  const chosenDay =
    schedule.slots.find((d) => d.fecha === (params.fecha ?? params.state.lead.fecha)) ?? schedule.slots[0];

  if (!chosenDay || chosenDay.bloques.length === 0) {
    return {
      ok: false,
      error: "No hay bloques disponibles en esa fecha. Por favor elige otro bloque libre.",
      state: { ...params.state, availableSlots: schedule.slots, occupiedSlots: schedule.occupied },
    };
  }

  const requestedHora = (params.hora ?? params.state.lead.hora ?? "").trim();
  const requestedStart = requestedHora.slice(0, 5);
  const matchedBlock =
    chosenDay.bloques.find((b) => b.startsWith(requestedStart)) ?? chosenDay.bloques[0];
  const blockStart = matchedBlock.slice(0, 5);

  const requestedItems =
    params.items && params.items.length > 0
      ? params.items
      : params.state.draftItems.length > 0
        ? params.state.draftItems
        : params.state.selectedOptionNumber
          ? (() => {
              const op = params.state.quotedOptions.find(
                (o) => o.optionNumber === params.state.selectedOptionNumber
              );
              return op ? [{ productId: op.productId, quantity: op.quantity }] : [];
            })()
          : params.state.quotedOptions[0]
            ? [{ productId: params.state.quotedOptions[0].productId, quantity: params.state.quotedOptions[0].quantity }]
            : [];

  if (requestedItems.length === 0) {
    return {
      ok: false,
      error: "No hay productos seleccionados para confirmar. Elige primero una opción del catálogo.",
      state: params.state,
    };
  }

  const resolvedRegion =
    params.region?.trim() ||
    params.state.lead.region ||
    (deliveryMode === "envio_regiones" ? "Regiones" : "Región Metropolitana de Santiago");

  const quote = toolCotizarPedido({ items: requestedItems, deliveryMode, region: resolvedRegion });
  if (quote.items.length === 0) {
    return {
      ok: false,
      error: "No pude validar los productos en el catálogo. Intenta elegir nuevamente.",
      state: params.state,
    };
  }

  const folio = generateFolio(params.flow);
  const phoneFormatted = `+56 9 ${digits.slice(-8, -4)} ${digits.slice(-4)}`;
  const paymentMethod: PaymentMethod =
    params.paymentMethod ??
    params.state.lead.paymentMethod ??
    (params.flow === "mayorista" ? "transferencia" : "webpay");
  const documento: "boleta" | "factura" =
    params.documento ?? params.state.lead.documento ?? (params.flow === "mayorista" ? "factura" : "boleta");

  const trabajoResumen = quote.items
    .map((i) => `${i.quantity}x ${i.name}`)
    .join(", ")
    .slice(0, 200);

  const confirmed: ConfirmedOrder = {
    folio,
    flow: params.flow,
    emitida: emitidaHoy(),
    nombre,
    razonSocial: params.razonSocial?.trim() || params.state.lead.razonSocial,
    rut: params.rut?.trim() || params.state.lead.rut,
    telefono: phoneFormatted,
    correo: params.correo?.trim() || params.state.lead.correo,
    region: resolvedRegion,
    comuna,
    direccion,
    documento,
    paymentMethod,
    deliveryMode,
    fecha: chosenDay.diaFull,
    hora: matchedBlock,
    estimatedDays: quote.estimatedDays,
    options: params.state.quotedOptions,
    selectedOptionNumber: params.state.selectedOptionNumber ?? 1,
    items: quote.items,
    subtotal: quote.subtotal,
    shippingCost: quote.shippingCost,
    neto: quote.neto,
    iva: quote.iva,
    grandTotal: quote.grandTotal,
    savings: quote.savings,
    trabajoResumen,
  };

  // Persist order via existing app provider (writes to data/orders.json in local mode)
  const orderRecord: Order = {
    orderId: `#${folio}`,
    items: quote.items.map((i) => ({
      id: i.productId,
      name: i.name,
      price: i.unitPrice,
      quantity: i.quantity,
      image: i.image ?? "/logo1.png",
    })),
    subtotal: quote.subtotal,
    shippingCost: quote.shippingCost,
    grandTotal: quote.grandTotal,
    paymentMethod,
    region: resolvedRegion,
    comuna,
    customer: {
      nombre: confirmed.razonSocial ? `${confirmed.razonSocial} (${nombre})` : nombre,
      email: confirmed.correo || "ventas@llamaimport.cl",
      rut: confirmed.rut || "",
      telefono: phoneFormatted,
      direccion,
    },
    estimatedDays: quote.estimatedDays,
    createdAt: new Date().toISOString(),
  };

  try {
    await db.orders.save(orderRecord, {
      gateway: paymentMethod,
      gatewayRef: normalizeExternalRef(folio),
    });
  } catch (err) {
    console.warn("[llama-agent] No se pudo persistir orden:", err);
  }

  // Reserve chosen slot locally inside session state
  const nextOccupied = { ...schedule.occupied };
  nextOccupied[chosenDay.fecha] = [...(nextOccupied[chosenDay.fecha] ?? []), blockStart];

  const cartActions: CartActionPayload[] = quote.items.map((item) => ({
    action: "update_qty",
    sku: item.sku,
    title: item.name,
    price: item.unitPrice,
    qty: item.quantity,
  }));

  const requiresOnlinePayment =
    paymentMethod === "webpay" || paymentMethod === "mercadopago";

  const nextState: HarnessState = {
    ...params.state,
    paso: { flow: params.flow, step: requiresOnlinePayment ? 5 : 6 },
    lead: {
      ...params.state.lead,
      nombre,
      telefono: phoneFormatted,
      region: resolvedRegion,
      comuna,
      direccion,
      razonSocial: confirmed.razonSocial,
      rut: confirmed.rut,
      correo: confirmed.correo,
      documento,
      paymentMethod,
      deliveryMode,
      fecha: chosenDay.fecha,
      hora: matchedBlock,
      tipo: params.flow === "mayorista" ? "B2B" : "B2C",
      detalle: trabajoResumen,
    },
    occupiedSlots: nextOccupied,
    availableSlots: schedule.slots,
    confirmedOrders: [...params.state.confirmedOrders, confirmed],
  };

  return { ok: true, order: confirmed, state: nextState, cartActions };
}

/** OpenAI-compatible tool definitions for optional OpenRouter tool calling */
export const LLM_TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "buscar_catalogo",
      description:
        "Busca productos reales en el catálogo de Llama Import y devuelve hasta 3 opciones (Económica, Recomendada, Profesional) con precios neto + IVA.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Producto o término buscado, ej. taladro, panel led, multimetro" },
          categoryId: {
            type: "string",
            enum: superCategories.map((c) => c.id),
          },
          maxPrice: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cotizar_pedido",
      description:
        "Calcula total exacto con tramos mayoristas, despacho (gratis RM desde $49.990), neto e IVA 19%.",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                productId: { type: "string" },
                sku: { type: "string" },
                quantity: { type: "integer" },
              },
              required: ["quantity"],
            },
          },
          deliveryMode: {
            type: "string",
            enum: ["despacho_rm", "envio_regiones", "retiro_tienda"],
          },
        },
        required: ["items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "ver_horarios_despacho",
      description: "Devuelve los próximos días hábiles y bloques de 2 horas libres (Lun–Jue 10–18h, Vie 10–16h).",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "guardar_datos_cliente",
      description: "Guarda datos nuevos del cliente en el estado de la conversación.",
      parameters: {
        type: "object",
        properties: {
          nombre: { type: "string" },
          razonSocial: { type: "string" },
          rut: { type: "string" },
          telefono: { type: "string" },
          correo: { type: "string" },
          comuna: { type: "string" },
          direccion: { type: "string" },
          tipo: { type: "string", enum: ["B2C", "B2B"] },
          detalle: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirmar_pedido_cotizacion",
      description:
        "Confirma y guarda un pedido o cotización oficial generando el folio LI-WEB o LI-B2B. Úsala solo cuando ya tengas nombre, teléfono, comuna y dirección.",
      parameters: {
        type: "object",
        properties: {
          flow: { type: "string", enum: ["compra", "mayorista"] },
          nombre: { type: "string" },
          razonSocial: { type: "string" },
          rut: { type: "string" },
          telefono: { type: "string" },
          correo: { type: "string" },
          comuna: { type: "string" },
          direccion: { type: "string" },
          documento: { type: "string", enum: ["boleta", "factura"] },
          paymentMethod: { type: "string", enum: ["webpay", "mercadopago", "transferencia"] },
          deliveryMode: { type: "string", enum: ["despacho_rm", "envio_regiones", "retiro_tienda"] },
          fecha: { type: "string" },
          hora: { type: "string" },
        },
        required: ["flow", "nombre", "telefono", "comuna", "direccion"],
      },
    },
  },
];

export function formatOptionsText(options: QuotedOption[]): string {
  return options
    .map(
      (op) =>
        `**Opción ${op.optionNumber} · ${op.name}** (${op.label}): total **${fmtCLP(op.total)}** (${fmtCLP(op.neto)} + IVA). Garantía ${op.warranty}. Stock: ${op.stock}.`
    )
    .join("\n");
}
