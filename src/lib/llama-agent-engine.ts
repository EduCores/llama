import { products, superCategories } from "@/lib/mock-data";
import type { PaymentMethod, SuperCategoryId } from "@/types";
import { buildLlamaSystemPrompt, buildStateSnapshot } from "./llama-agent-prompt";
import {
  CONTACT_EMAIL,
  DELIVERY_MODE_LABELS,
  fmtCLP,
  FREE_SHIPPING_RM_THRESHOLD,
  parseAgentResponse,
  WHATSAPP_NUMBER,
} from "./llama-agent-protocol";
import {
  LLM_TOOL_DEFINITIONS,
  toolBuscarCatalogo,
  toolConfirmarPedidoCotizacion,
  toolCotizarPedido,
  toolGuardarDatosCliente,
  toolVerHorariosDespacho,
} from "./llama-agent-tools";
import type {
  AgentFlow,
  AgentTurnRequest,
  AgentTurnResponse,
  CartActionPayload,
  ConfirmedOrder,
  DeliveryMode,
  HarnessState,
} from "./llama-agent-types";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function detectCategoryFromText(text: string): SuperCategoryId | undefined {
  const catPrefix = text.trim().match(/^cat:([a-z0-9-]+)$/i);
  if (catPrefix) {
    const found = superCategories.find((c) => c.id === catPrefix[1].toLowerCase());
    if (found) return found.id;
  }
  const n = norm(text);
  const exactCat = superCategories.find(
    (c) => norm(c.name) === n || norm(c.slug) === n
  );
  if (exactCat) return exactCat.id;
  if (/(led|neon|proyector|panel|ampolleta|iluminacion|foco|cinta)/.test(n)) return "iluminacion-led-neon";
  if (/(taladro|crimpadora|prensa|herramienta|pelacable|sierra|esmeril|maquinaria|ponchadora)/.test(n)) {
    return "herramientas-maquinarias";
  }
  if (/(multimetro|pinza|pirometro|termografic|medicion|medidor|tester|flir)/.test(n)) return "instrumentos-medicion";
  if (/(tubo|uv-?c|germicida|halogena|infrarroj|mosquito|lampara)/.test(n)) return "tubos-lamparas-especiales";
  if (/(cautin|soldad|fuente|transformador|inversor|ups)/.test(n)) return "fuentes-poder-soldadura";
  if (/(pila|bateria|cargador|power\s*bank|18650|21700|litio)/.test(n)) return "pilas-baterias-cargadores";
  if (/(disyuntor|diferencial|interruptor|enchufe|alarma|camara|seguridad|domotica|tablero)/.test(n)) {
    return "seguridad-control-electrico";
  }
  if (/(arduino|protoboard|cable|utp|rj45|electronica|audio|parlante|componente)/.test(n)) {
    return "electronica-miscelaneos";
  }
  return undefined;
}

function parseFormPayload(text: string): Partial<{
  isB2B: boolean;
  razonSocial: string;
  rut: string;
  nombre: string;
  telefono: string;
  correo: string;
  region: string;
  comuna: string;
  direccion: string;
  documento: "boleta" | "factura";
  paymentMethod: PaymentMethod;
}> | null {
  if (!/^datos(_b2b)?:/i.test(text.trim())) return null;
  const isB2B = /^datos_b2b:/i.test(text.trim());
  const body = text.trim().replace(/^datos(_b2b)?:\s*/i, "");
  const map: Record<string, string> = {};
  for (const chunk of body.split("|")) {
    const idx = chunk.indexOf("=");
    if (idx === -1) continue;
    const k = chunk.slice(0, idx).trim().toLowerCase();
    const v = chunk.slice(idx + 1).trim();
    if (k && v) map[k] = v;
  }
  if (!map.nombre && !map.razon && !map.telefono) return null;
  return {
    isB2B,
    razonSocial: map.razon,
    rut: map.rut,
    nombre: map.nombre || map.contacto || map.razon || "",
    telefono: map.telefono || "",
    correo: map.correo || "",
    region: map.region || "",
    comuna: map.comuna || "",
    direccion: map.direccion || "",
    documento: map.documento === "factura" ? "factura" : "boleta",
    paymentMethod:
      map.pago === "transferencia" || map.pago === "mercadopago" || map.pago === "webpay"
        ? map.pago
        : isB2B
          ? "transferencia"
          : "webpay",
  };
}

function parseQuantityDeliveryPayload(text: string): { quantity: number; deliveryMode: DeliveryMode } | null {
  if (!/^entrega:/i.test(text.trim())) return null;
  const body = text.trim().replace(/^entrega:\s*/i, "");
  const map: Record<string, string> = {};
  for (const chunk of body.split("|")) {
    const idx = chunk.indexOf("=");
    if (idx === -1) continue;
    map[chunk.slice(0, idx).trim().toLowerCase()] = chunk.slice(idx + 1).trim();
  }
  const quantity = Math.max(1, parseInt(map.cantidad || "1", 10) || 1);
  const modeRaw = (map.modalidad || "").toLowerCase();
  const deliveryMode: DeliveryMode = modeRaw.includes("region")
    ? "envio_regiones"
    : modeRaw.includes("retiro")
      ? "retiro_tienda"
      : "despacho_rm";
  return { quantity, deliveryMode };
}

function parseVolumeB2BPayload(text: string): {
  items: Array<{ productId: string; quantity: number }>;
  documento: "boleta" | "factura";
} | null {
  if (!/^volumen_b2b:/i.test(text.trim())) return null;
  const body = text.trim().replace(/^volumen_b2b:\s*/i, "");
  const map: Record<string, string> = {};
  for (const chunk of body.split("|")) {
    const idx = chunk.indexOf("=");
    if (idx === -1) continue;
    map[chunk.slice(0, idx).trim().toLowerCase()] = chunk.slice(idx + 1).trim();
  }
  const items: Array<{ productId: string; quantity: number }> = [];
  for (const pair of (map.items || "").split(",")) {
    const [id, qtyStr] = pair.split(":");
    const cleanId = (id || "").trim();
    const qty = Math.max(1, parseInt(qtyStr || "1", 10) || 1);
    if (cleanId) items.push({ productId: cleanId, quantity: qty });
  }
  if (items.length === 0) return null;
  return {
    items,
    documento: map.documento === "boleta" ? "boleta" : "factura",
  };
}

function ensureSchedule(state: HarnessState): HarnessState {
  const sched = toolVerHorariosDespacho(state.occupiedSlots);
  return {
    ...state,
    availableSlots: sched.slots,
    occupiedSlots: sched.occupied,
  };
}

function matchSelectedSlot(text: string, state: HarnessState): { fecha: string; hora: string } | null {
  const exactPrefix = text.trim().match(/^horario:\s*(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/i);
  if (exactPrefix) {
    return { fecha: exactPrefix[1].trim(), hora: exactPrefix[2].trim() };
  }
  const n = norm(text);
  const hasDateHint = /\b(lun|mar|mie|jue|vie|\d{1,2}:\d{2}|10:00|12:00|14:00|16:00)\b/.test(n);
  if (!hasDateHint) return null;
  for (const day of state.availableSlots) {
    const shortMatch = n.includes(norm(day.diaLabel.split(" ")[0])) && n.includes(day.diaLabel.split(" ")[1]);
    for (const b of day.bloques) {
      const start = b.slice(0, 5);
      if (shortMatch && n.includes(start)) return { fecha: day.fecha, hora: b };
    }
  }
  const hourMatch = text.match(/\b(10|12|14|16):00\b/);
  if (hourMatch && state.availableSlots.length > 0) {
    const h = `${hourMatch[1]}:00`;
    for (const day of state.availableSlots) {
      const found = day.bloques.find((b) => b.startsWith(h));
      if (found) return { fecha: day.fecha, hora: found };
    }
  }
  return null;
}

function mergeSeen(prev: string[] | undefined, optionIds: string[]): string[] {
  const set = new Set([...(prev ?? []), ...optionIds]);
  return Array.from(set);
}

function getCrossSellHint(productName: string): string | null {
  const n = norm(productName);
  if (/(neon\s*flex|cinta\s*led).*12v/.test(n) || /12v.*(neon\s*flex|cinta\s*led)/.test(n)) {
    const psu = products.find((p) => /mean well/i.test(p.brand) && /360w/i.test(p.name) && p.stock > 0);
    if (psu) {
      return `Sugerencia técnica: considera la **${psu.name}** (${fmtCLP(psu.price)}) aplicando un 20% de margen de seguridad.`;
    }
  }
  if (/disyuntor/.test(n) && !/tablero/.test(n)) {
    const tablero = products.find((p) => /tablero el[eé]ctrico/i.test(p.name) && p.stock > 0);
    const pelacable = products.find((p) => /pelacables autom/i.test(p.name) && p.stock > 0);
    if (tablero && pelacable) {
      return `Complementos útiles: **${tablero.name}** (${fmtCLP(tablero.price)}) o **${pelacable.name}** (${fmtCLP(pelacable.price)}).`;
    }
  }
  if (/18650/.test(n) && !/cargador/.test(n)) {
    const charger = products.find((p) => /xtar vc4/i.test(p.name) && p.stock > 0);
    if (charger) {
      return `Complemento recomendado: **${charger.name}** (${fmtCLP(charger.price)}).`;
    }
  }
  return null;
}

function getFreeShippingUpsellHint(subtotal: number, deliveryMode: DeliveryMode): string | null {
  if (deliveryMode !== "despacho_rm") return null;
  if (subtotal < 35000 || subtotal >= FREE_SHIPPING_RM_THRESHOLD) return null;
  const gap = FREE_SHIPPING_RM_THRESHOLD - subtotal;
  const candidate = [...products]
    .filter((p) => p.stock > 0 && p.price >= gap && p.price <= 20000)
    .sort((a, b) => a.price - b.price)[0];
  if (!candidate) {
    return `Te faltan **${fmtCLP(gap)}** para envío gratis en RM.`;
  }
  return `Te faltan **${fmtCLP(gap)}** para envío gratis en RM: podrías sumar **${candidate.name}** (${fmtCLP(candidate.price)}).`;
}

function answerFaqIfMatched(msg: string, state: HarnessState): AgentTurnResponse | null {
  const n = norm(msg);

  if (/^(no gracias|no quiero seguir|dejarlo hasta aqui|nada mas|chao|adios|cerrar|cancelar)$/.test(n)) {
    return {
      text: "Perfecto, gracias por visitar Llama Import. Cuando quieras retomar una compra o cotización, aquí estaré.",
      paso: state.paso,
      options: [],
      directive: null,
      state: { ...state, closedByUser: true },
      engine: "deterministic",
    };
  }

  if (/(hablar con|ejecutivo|persona|humano|whatsapp|asesor humano)/.test(n)) {
    return {
      text: `Puedes escribir directo a un ejecutivo en WhatsApp (+56 9 3747 9835) o al correo ${CONTACT_EMAIL}. Atendemos lunes a jueves de 10:00 a 18:00 y viernes de 10:00 a 16:00. ¿Cómo prefieres continuar?`,
      paso: state.paso,
      options: [],
      directive: "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  if (/(horario|hora atienden|cuando abren|sabado|domingo|fin de semana)/.test(n) && !/^horario:/i.test(msg)) {
    return {
      text: "Atendemos y despachamos lunes a jueves de 10:00 a 18:00 y viernes de 10:00 a 16:00 (sábado y domingo cerrado). Elige cómo quieres empezar:",
      paso: state.paso,
      options: [],
      directive: "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  if (/(envio gratis|costo de envio|despacho|regiones|retiro|donde estan|direccion|metro)/.test(n) && !/^entrega:/i.test(msg)) {
    return {
      text: `En RM despachamos en 24h hábiles (gratis desde **${fmtCLP(FREE_SHIPPING_RM_THRESHOLD)}**, si no $4.990). A regiones demora 2 a 4 días hábiles ($7.990). También puedes retirar sin costo en Santiago Centro, Metro República. ¿Te ayudo a elegir?`,
      paso: state.paso,
      options: [],
      directive: "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  if (/(factura|boleta|credito|pago|webpay|mercado pago|transferencia|sec|garantia)/.test(n) && !state.lead.hora) {
    return {
      text: "Aceptamos Webpay Plus, Mercado Pago y transferencia bancaria. Emitimos boleta y factura B2B (crédito 30 días sujeto a evaluación para empresas) y productos eléctricos seleccionados cuentan con certificación SEC y garantía oficial. Elige una opción para comenzar:",
      paso: state.paso,
      options: [],
      directive: "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  return null;
}

function handleBackStep(state: HarnessState): AgentTurnResponse {
  const current = state.paso;
  if (!current || current.step <= 1 || current.step >= 6) {
    return {
      text: "Volvimos al inicio. Elige cómo quieres avanzar hoy:",
      paso: null,
      options: [],
      directive: "MISION_INICIO",
      state: { ...state, paso: null },
      engine: "deterministic",
    };
  }

  const flow = current.flow;
  const prevStep = current.step - 1;

  if (flow === "compra") {
    if (prevStep === 1) {
      return {
        text: "Retrocedimos a la **Etapa 1**. Elige una categoría de Llama Import:",
        paso: { flow, step: 1 },
        options: [],
        directive: "ELEGIR_CATEGORIA",
        state: { ...state, paso: { flow, step: 1 } },
        engine: "deterministic",
      };
    }
    if (prevStep === 2) {
      if (state.quotedOptions.length === 0) {
        const res = toolBuscarCatalogo({ categoryId: state.lastCategoryId, query: state.lastQuery });
        state = { ...state, quotedOptions: res.options };
      }
      return {
        text: "Volvimos a la **Etapa 2**. Elige la opción que prefieras o toca **Ver otras 3**:",
        paso: { flow, step: 2 },
        options: [],
        directive: "ELEGIR_OPCION",
        state: { ...state, paso: { flow, step: 2 } },
        engine: "deterministic",
      };
    }
    if (prevStep === 3) {
      return {
        text: "Volvimos a la **Etapa 3**. Ajusta la cantidad o modalidad de entrega:",
        paso: { flow, step: 3 },
        options: [],
        directive: "CANTIDAD_ENTREGA",
        state: { ...state, paso: { flow, step: 3 } },
        engine: "deterministic",
      };
    }
    if (prevStep === 4) {
      const nextState = ensureSchedule({ ...state, paso: { flow, step: 4 } });
      return {
        text: "Volvimos a la **Etapa 4**. Elige el día y bloque horario:",
        paso: nextState.paso,
        options: [],
        directive: "ELEGIR_HORARIO",
        state: nextState,
        engine: "deterministic",
      };
    }
  }

  // Mayorista B2B
  if (prevStep === 1) {
    return {
      text: "Volvimos a la **Etapa 1**. Selecciona la línea para tu cotización B2B:",
      paso: { flow, step: 1 },
      options: [],
      directive: "ELEGIR_CATEGORIA",
      state: { ...state, paso: { flow, step: 1 } },
      engine: "deterministic",
    };
  }
  if (prevStep === 2 || prevStep === 3) {
    return {
      text: "Volvimos a tus productos mayoristas. Ajusta ítems o cantidades:",
      paso: { flow, step: 2 },
      options: [],
      directive: "VOLUMEN_B2B",
      state: { ...state, paso: { flow, step: 2 } },
      engine: "deterministic",
    };
  }
  const nextState = ensureSchedule({ ...state, paso: { flow, step: 4 } });
  return {
    text: "Volvimos a la **Etapa 4**. Selecciona el día y bloque para tu despacho o retiro:",
    paso: nextState.paso,
    options: [],
    directive: "ELEGIR_HORARIO",
    state: nextState,
    engine: "deterministic",
  };
}

/** Deterministic state-machine harness — powers playful step-by-step interactive cards */
async function runDeterministicHarness(req: AgentTurnRequest): Promise<AgentTurnResponse> {
  const msg = req.message.trim();
  const n = norm(msg);
  let state: HarnessState = {
    ...req.state,
    lead: { ...req.state.lead },
    quotedOptions: [...req.state.quotedOptions],
    draftItems: [...req.state.draftItems],
    seenProductIds: [...(req.state.seenProductIds ?? [])],
    availableSlots: [...req.state.availableSlots],
    occupiedSlots: { ...req.state.occupiedSlots },
    confirmedOrders: [...req.state.confirmedOrders],
  };

  // Back navigation
  if (msg === "__BACK__") {
    return handleBackStep(state);
  }

  // Shuffle / "Ver otras 3"
  if (msg === "__SHUFFLE__") {
    const res = toolBuscarCatalogo({
      categoryId: state.lastCategoryId,
      query: state.lastQuery,
      excludeIds: state.seenProductIds,
      qty: 1,
      allowFallback: true,
    });
    const nextSeen = mergeSeen(
      state.seenProductIds,
      res.options.map((o) => o.productId)
    );
    state = {
      ...state,
      quotedOptions: res.options,
      selectedOptionNumber: null,
      seenProductIds: nextSeen,
      paso: { flow: state.paso?.flow ?? "compra", step: 2 },
    };
    return {
      text: "Aquí tienes 3 alternativas distintas (precios con neto + IVA incluido). Toca la que más te guste:",
      paso: state.paso,
      options: [],
      directive: "ELEGIR_OPCION",
      state,
      engine: "deterministic",
    };
  }

  // Direct trigger from ProductCard "Cotizar" button
  if (req.triggerProduct) {
    const res = toolBuscarCatalogo({ exactProductName: req.triggerProduct, qty: 1 });
    state = toolGuardarDatosCliente(state, { tipo: "B2C", detalle: req.triggerProduct, busqueda: req.triggerProduct });
    state = {
      ...state,
      paso: { flow: "compra", step: 2 },
      quotedOptions: res.options,
      selectedOptionNumber: null,
      lastQuery: req.triggerProduct,
      seenProductIds: mergeSeen(
        state.seenProductIds,
        res.options.map((o) => o.productId)
      ),
    };
    return {
      text: "**2 de 5** · Compara estas opciones (neto + IVA incluido) y elige tu favorita:",
      paso: state.paso,
      options: [],
      directive: "ELEGIR_OPCION",
      state,
      engine: "deterministic",
    };
  }

  // 1. Handle structured FORMULARIO / FORMULARIO_B2B submission
  const formData = parseFormPayload(msg);
  if (formData) {
    const flow: AgentFlow = formData.isB2B ? "mayorista" : state.paso?.flow ?? "compra";
    const result = await toolConfirmarPedidoCotizacion({
      state,
      flow,
      nombre: formData.nombre || "",
      razonSocial: formData.razonSocial,
      rut: formData.rut,
      telefono: formData.telefono || "",
      correo: formData.correo,
      region: formData.region,
      comuna: formData.comuna || "",
      direccion: formData.direccion || "",
      documento: formData.documento,
      paymentMethod: formData.paymentMethod,
      deliveryMode: state.lead.deliveryMode ?? "despacho_rm",
      fecha: state.lead.fecha,
      hora: state.lead.hora,
    });

    if (!result.ok || !result.order) {
      return {
        text: `${result.error || "No pude confirmar la solicitud."} Revisa tus datos para completarla:`,
        paso: state.paso,
        options: [],
        directive: flow === "mayorista" ? "FORMULARIO_B2B" : "FORMULARIO",
        state: result.state,
        engine: "deterministic",
      };
    }

    const o: ConfirmedOrder = result.order;
    const requiresOnlinePayment =
      o.paymentMethod === "webpay" || o.paymentMethod === "mercadopago";
    const gatewayLabel =
      o.paymentMethod === "webpay" ? "WebPay (Transbank)" : "Mercado Pago";
    const raw = requiresOnlinePayment
      ? [
          `PASO: ${flow} 5`,
          `Folio **${o.folio}** generado. Redirigiendo a **${gatewayLabel}** para completar tu pago de **${fmtCLP(o.grandTotal)}** (${fmtCLP(o.neto)} + IVA ${fmtCLP(o.iva)})...`,
        ].join("\n\n")
      : [
          `PASO: ${flow} 6`,
          `¡Excelente ${o.nombre}! Tu ${flow === "mayorista" ? "cotización mayorista" : "solicitud de pedido"} quedó lista con folio **${o.folio}**.`,
          `Entrega: ${DELIVERY_MODE_LABELS[o.deliveryMode]} · ${o.fecha} (${o.hora}) en ${o.direccion}, ${o.comuna}.`,
          `Total: **${fmtCLP(o.grandTotal)}** (${fmtCLP(o.neto)} + IVA ${fmtCLP(o.iva)}).`,
        ].join("\n\n");
    const parsed = parseAgentResponse(raw);
    return {
      text: parsed.cleanText,
      paso: parsed.paso,
      options: [],
      directive: null,
      state: result.state,
      confirmedOrder: o,
      cartActions: result.cartActions,
      engine: "deterministic",
    };
  }

  // 2. Handle structured CANTIDAD_ENTREGA submission -> move to Etapa 4 (ELEGIR_HORARIO)
  const qtyDeliv = parseQuantityDeliveryPayload(msg);
  if (qtyDeliv) {
    const selectedOpt =
      state.quotedOptions.find((o) => o.optionNumber === (state.selectedOptionNumber ?? 1)) ?? state.quotedOptions[0];
    if (selectedOpt) {
      const quote = toolCotizarPedido({
        items: [{ productId: selectedOpt.productId, quantity: qtyDeliv.quantity }],
        deliveryMode: qtyDeliv.deliveryMode,
      });
      state = toolGuardarDatosCliente(state, { deliveryMode: qtyDeliv.deliveryMode });
      state = ensureSchedule({
        ...state,
        draftItems: [{ productId: selectedOpt.productId, quantity: qtyDeliv.quantity }],
        quotedOptions: state.quotedOptions.map((o) =>
          o.optionNumber === selectedOpt.optionNumber && quote.items[0]
            ? {
                ...o,
                quantity: qtyDeliv.quantity,
                unitPrice: quote.items[0].unitPrice,
                subtotal: quote.items[0].lineTotal,
                neto: quote.items[0].neto,
                iva: quote.items[0].iva,
                total: quote.items[0].lineTotal,
              }
            : o
        ),
        paso: { flow: "compra", step: 4 },
      });

      const ahorroTxt = quote.savings > 0 ? ` · Ahorro volumen: **${fmtCLP(quote.savings)}**` : "";
      const envioTxt = quote.shippingCost === 0 ? "Gratis" : fmtCLP(quote.shippingCost);
      const upsellHint = getFreeShippingUpsellHint(quote.subtotal, qtyDeliv.deliveryMode);
      return {
        text: `**4 de 5** · ${qtyDeliv.quantity}x ${selectedOpt.name}. Envío: ${envioTxt}${ahorroTxt}.\nTotal: **${fmtCLP(quote.grandTotal)}** (${fmtCLP(quote.neto)} + IVA ${fmtCLP(quote.iva)}).${upsellHint ? `\n${upsellHint}` : ""}\n\nToca el día y bloque que te acomoda:`,
        paso: state.paso,
        options: [],
        directive: "ELEGIR_HORARIO",
        state,
        cartActions: quote.items.map((item) => ({
          action: "update_qty",
          sku: item.sku,
          title: item.name,
          price: item.unitPrice,
          qty: item.quantity,
        })),
        engine: "deterministic",
      };
    }
  }

  // 3. Handle structured VOLUMEN_B2B submission -> move to Etapa 4 (ELEGIR_HORARIO)
  const b2bVol = parseVolumeB2BPayload(msg);
  if (b2bVol) {
    const quote = toolCotizarPedido({
      items: b2bVol.items,
      deliveryMode: state.lead.deliveryMode ?? "despacho_rm",
    });
    state = toolGuardarDatosCliente(state, { tipo: "B2B", documento: b2bVol.documento });
    const quotedOps = quote.items.slice(0, 3).map((item, idx) => ({
      optionNumber: idx + 1,
      label: `Ítem ${idx + 1}`,
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      brand: item.brand ?? "Llama Import",
      image: item.image ?? "/logo1.png",
      warranty: item.warranty ?? "12 meses",
      stock: products.find((p) => p.id === item.productId)?.stock ?? 10,
      secCertified: products.find((p) => p.id === item.productId)?.secCertified ?? false,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.lineTotal,
      neto: item.neto,
      iva: item.iva,
      total: item.lineTotal,
    }));
    state = ensureSchedule({
      ...state,
      draftItems: b2bVol.items,
      quotedOptions: quotedOps,
      selectedOptionNumber: 1,
      paso: { flow: "mayorista", step: 4 },
    });

    const ahorroTxt = quote.savings > 0 ? ` · Ahorro mayorista: **${fmtCLP(quote.savings)}**` : "";
    const envioTxt = quote.shippingCost === 0 ? "Gratis" : fmtCLP(quote.shippingCost);
    return {
      text: `**4 de 5** · Propuesta B2B (${b2bVol.documento === "factura" ? "Factura B2B" : "Boleta"}) con ${quote.items.length} ${quote.items.length === 1 ? "ítem" : "ítems"}. Despacho RM: ${envioTxt}${ahorroTxt}.\nTotal final: **${fmtCLP(quote.grandTotal)}** (${fmtCLP(quote.neto)} + IVA ${fmtCLP(quote.iva)}).\n\nElige el día y bloque para coordinar:`,
      paso: state.paso,
      options: [],
      directive: "ELEGIR_HORARIO",
      state,
      cartActions: quote.items.map((item) => ({
        action: "update_qty",
        sku: item.sku,
        title: item.name,
        price: item.unitPrice,
        qty: item.quantity,
      })),
      engine: "deterministic",
    };
  }

  // 4. FAQ / exit / human handoff checks
  const faq = answerFaqIfMatched(msg, state);
  if (faq) return faq;

  // 4a. Help Center / Doubt interactive panel
  if (
    /(tengo una duda|centro de ayuda|preguntas frecuentes|\bfaq\b|soporte tecnico|ayuda con mi pedido)/.test(
      n
    )
  ) {
    return {
      text: "Aquí tienes nuestro **Centro de Ayuda** interactivo. Explora las secciones rápidas, filtra las preguntas frecuentes o contáctanos directo:",
      paso: state.paso,
      options: [],
      directive: "CENTRO_AYUDA",
      state,
      engine: "deterministic",
    };
  }

  // 4b. Conversational greetings / identity / help / acknowledgements (no catalog search)
  const cleanConv = n.replace(/[¡!¿?.,;:()]+/g, " ").replace(/\s+/g, " ").trim();
  if (
    /^(hola+|holi+|buenas|buenos dias|buenas tardes|buenas noches|hey+|hi+|hello+|alo+|saludos|que tal|como estas)(?:\s+(?:amigo|llama|equipo|a todos|como estas|que tal|buenos dias|buenas tardes|buenas noches))?$/.test(
      cleanConv
    )
  ) {
    return {
      text: "¡Hola! Qué gusto saludarte. Soy el asistente de **Llama Import** y te ayudo a buscar productos, cotizar al detalle o mayorista B2B y coordinar tu despacho. ¿Qué estás buscando hoy o cómo prefieres empezar?",
      paso: state.paso,
      options: [],
      directive: state.paso ? null : "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  if (
    /(quien eres|que eres|que haces|como funciona|en que me puedes ayudar|necesito ayuda|que venden|que productos tienen)/.test(
      cleanConv
    ) ||
    /^ayuda$/.test(cleanConv)
  ) {
    return {
      text: "Soy el asistente de **Llama Import**. Trabajamos **iluminación LED y neón**, **herramientas eléctricas**, **instrumentos de medición**, **pilas y baterías**, **seguridad eléctrica SEC** y **electrónica**. Escríbeme lo que necesitas o elige una opción para empezar:",
      paso: state.paso,
      options: [],
      directive: "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  if (
    /^(gracias|muchas gracias|ok|okay|vale|dale|perfecto|genial|super|bacan|excelente|listo)$/.test(
      cleanConv
    )
  ) {
    return {
      text: "¡Con gusto! Cuéntame qué producto necesitas, si quieres cotizar por volumen o revisar un envío, y avanzamos.",
      paso: state.paso,
      options: [],
      directive: state.paso ? null : "MISION_INICIO",
      state,
      engine: "deterministic",
    };
  }

  // 5. Slot selection -> Etapa 5 (FORMULARIO / FORMULARIO_B2B)
  if (
    state.paso &&
    (state.paso.step === 4 || state.paso.step === 5) &&
    (state.availableSlots.length > 0 || /^horario:/i.test(msg)) &&
    !parseFormPayload(msg)
  ) {
    const slot = matchSelectedSlot(msg, state);
    if (slot) {
      const flow = state.paso.flow;
      state = toolGuardarDatosCliente(state, { fecha: slot.fecha, hora: slot.hora });
      state = {
        ...state,
        paso: { flow, step: 5 },
      };
      const directive = flow === "mayorista" ? "FORMULARIO_B2B" : "FORMULARIO";
      return {
        text:
          flow === "mayorista"
            ? `**5 de 5** · ¡Último paso! Bloque ${slot.hora} reservado. Completa los datos de tu empresa:`
            : `**5 de 5** · ¡Último paso! Bloque ${slot.hora} preseleccionado. Completa tus datos para confirmar:`,
        paso: state.paso,
        options: [],
        directive,
        state,
        engine: "deterministic",
      };
    }
  }

  // 6. Selecting one of the quoted options -> Etapa 3 (CANTIDAD_ENTREGA)
  const optionMatch = n.match(/^(?:opcion\s*|la\s*|quiero\s+la\s*)?([123])\b/);
  if (optionMatch && state.quotedOptions.length > 0) {
    const num = Number(optionMatch[1]);
    const picked = state.quotedOptions.find((o) => o.optionNumber === num);
    if (picked) {
      const flow = state.paso?.flow ?? "compra";
      state = {
        ...state,
        selectedOptionNumber: num,
        draftItems: [{ productId: picked.productId, quantity: picked.quantity }],
        paso: { flow, step: 3 },
      };
      state = toolGuardarDatosCliente(state, { detalle: picked.name });
      const crossSell = getCrossSellHint(picked.name);
      return {
        text: `**3 de 5** · ¡Gran elección! **${picked.name}**.${crossSell ? `\n${crossSell}` : ""} Ajusta la cantidad y elige cómo recibirlo:`,
        paso: state.paso,
        options: [],
        directive: "CANTIDAD_ENTREGA",
        state,
        engine: "deterministic",
      };
    }
  }

  // 7. Doubt / Other options
  if (/(tengo una duda|ver otras opciones)/.test(n)) {
    if (n.includes("otras opciones")) {
      return runDeterministicHarness({ ...req, message: "__SHUFFLE__" });
    }
    return {
      text: "Aquí tienes nuestro **Centro de Ayuda** interactivo. Explora las secciones rápidas, filtra las preguntas frecuentes o contáctanos directo:",
      paso: state.paso,
      options: [],
      directive: "CENTRO_AYUDA",
      state,
      engine: "deterministic",
    };
  }

  // 8. Flow entry: Wholesale B2B -> Etapa 1 (ELEGIR_CATEGORIA)
  if (/(mayorista|b2b|empresa|volumen|cotizacion mayorista|cotizar empresa)/.test(n)) {
    state = toolGuardarDatosCliente(state, { tipo: "B2B", documento: "factura" });
    state = { ...state, paso: { flow: "mayorista", step: 1 } };
    return {
      text: "**1 de 5** · Cotización Mayorista B2B. Toca la línea de productos que necesitas:",
      paso: state.paso,
      options: [],
      directive: "ELEGIR_CATEGORIA",
      state,
      engine: "deterministic",
    };
  }

  // 9. Flow entry: Quick purchase -> Etapa 1 (ELEGIR_CATEGORIA)
  if (/^(comprar ahora|quiero comprar|comprar|empezar|seguir cotizando aqui)$/.test(n)) {
    state = toolGuardarDatosCliente(state, { tipo: "B2C" });
    state = { ...state, paso: { flow: "compra", step: 1 } };
    return {
      text: "**1 de 5** · ¡Vamos! Elige la categoría que buscas o escríbeme el nombre del producto:",
      paso: state.paso,
      options: [],
      directive: "ELEGIR_CATEGORIA",
      state,
      engine: "deterministic",
    };
  }

  // 10. Offers shortcut -> Etapa 2 (ELEGIR_OPCION)
  if (/(ver ofertas|ofertas led|ofertas|flash|descuentos)/.test(n)) {
    const res = toolBuscarCatalogo({ query: "ofertas", allowFallback: true });
    state = {
      ...state,
      paso: { flow: "compra", step: 2 },
      quotedOptions: res.options,
      selectedOptionNumber: null,
      lastQuery: "ofertas",
      lastCategoryId: undefined,
      seenProductIds: mergeSeen(
        state.seenProductIds,
        res.options.map((o) => o.productId)
      ),
    };
    return {
      text: "**2 de 5** · ¡Ofertas destacadas de hoy! Toca la tarjeta que prefieras o explora otras 3:",
      paso: state.paso,
      options: [],
      directive: "ELEGIR_OPCION",
      state,
      engine: "deterministic",
    };
  }

  // 11. Category or free-text product search
  const detectedCat = detectCategoryFromText(msg);
  if (state.paso?.flow === "mayorista" && state.paso.step === 1 && detectedCat) {
    const res = toolBuscarCatalogo({ categoryId: detectedCat, qty: 1 });
    state = toolGuardarDatosCliente(state, { categoria: res.categoryName, tipo: "B2B" });
    state = {
      ...state,
      lastCategoryId: detectedCat,
      quotedOptions: res.options,
      paso: { flow: "mayorista", step: 2 },
    };
    return {
      text: `**2 de 5** · Línea **${res.categoryName || "seleccionada"}**. Arma tu lista de productos y cantidades con precios por tramo:`,
      paso: state.paso,
      options: [],
      directive: "VOLUMEN_B2B",
      state,
      engine: "deterministic",
    };
  }

  const searchRes = toolBuscarCatalogo({
    categoryId: detectedCat,
    query: /^cat:/i.test(msg) ? undefined : msg,
    qty: 1,
  });

  if (searchRes.options.length > 0) {
    const flow: AgentFlow = state.paso?.flow ?? "compra";
    state = toolGuardarDatosCliente(state, {
      busqueda: /^cat:/i.test(msg) ? searchRes.categoryName : msg,
      categoria: searchRes.categoryName ?? state.lead.categoria,
    });
    state = {
      ...state,
      lastCategoryId: detectedCat,
      lastQuery: /^cat:/i.test(msg) ? undefined : msg,
      quotedOptions: searchRes.options,
      selectedOptionNumber: null,
      seenProductIds: mergeSeen(
        state.seenProductIds,
        searchRes.options.map((o) => o.productId)
      ),
      paso: { flow, step: 2 },
    };

    const catLabel = searchRes.categoryName ? ` en **${searchRes.categoryName}**` : "";
    return {
      text: `**2 de 5** · Encontré ${searchRes.totalFound} productos${catLabel}. Elige una tarjeta para avanzar:`,
      paso: state.paso,
      options: [],
      directive: "ELEGIR_OPCION",
      state,
      engine: "deterministic",
    };
  }

  return {
    text: `No encontré un producto exacto para **"${msg}"** en el catálogo. Cuéntame un poco más qué necesitas (ej. paneles LED, taladro 20V, disyuntores SEC, baterías 18650) o elige una opción para guiarte paso a paso:`,
    paso: state.paso,
    options: [],
    directive: "MISION_INICIO",
    state,
    engine: "deterministic",
  };
}

/** Optional LLM runner with tool calling via OpenRouter when OPENROUTER_API_KEY is configured */
async function tryOpenRouterTurn(req: AgentTurnRequest): Promise<AgentTurnResponse | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;

  // Deterministic handling for interactive step widgets & instant controls
  if (
    req.triggerProduct ||
    req.message.trim() === "__BACK__" ||
    req.message.trim() === "__SHUFFLE__" ||
    /^cat:/i.test(req.message.trim()) ||
    /^horario:/i.test(req.message.trim()) ||
    /^datos(_b2b)?:/i.test(req.message.trim()) ||
    /^entrega:/i.test(req.message.trim()) ||
    /^volumen_b2b:/i.test(req.message.trim()) ||
    /(tengo una duda|centro de ayuda|preguntas frecuentes|\bfaq\b)/.test(norm(req.message))
  ) {
    return null;
  }

  let state: HarnessState = {
    ...req.state,
    lead: { ...req.state.lead },
    quotedOptions: [...req.state.quotedOptions],
    draftItems: [...req.state.draftItems],
    seenProductIds: [...(req.state.seenProductIds ?? [])],
    availableSlots: [...req.state.availableSlots],
    occupiedSlots: { ...req.state.occupiedSlots },
    confirmedOrders: [...req.state.confirmedOrders],
  };

  let confirmedOrder: ConfirmedOrder | undefined;
  let cartActions: CartActionPayload[] | undefined;

  const model = process.env.LLAMA_AGENT_MODEL?.trim() || "openai/gpt-4o-mini";
  const systemContent = buildLlamaSystemPrompt() + buildStateSnapshot(state);

  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: systemContent },
    ...req.history.slice(-10).map((m) => ({
      role: m.role === "agent" ? "assistant" : "user",
      content: m.text,
    })),
    { role: "user", content: req.message },
  ];

  for (let iter = 0; iter < 4; iter++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        tools: LLM_TOOL_DEFINITIONS,
        tool_choice: "auto",
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const choiceMsg = data?.choices?.[0]?.message;
    if (!choiceMsg) return null;

    const toolCalls = choiceMsg.tool_calls;
    if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
      const content = String(choiceMsg.content ?? "").trim();
      if (!content) return null;
      const parsed = parseAgentResponse(content);
      const nextPaso = parsed.paso ?? state.paso;
      state = { ...state, paso: nextPaso };
      return {
        text: parsed.cleanText,
        paso: nextPaso,
        options: parsed.options,
        directive: parsed.directive,
        state,
        confirmedOrder,
        cartActions,
        engine: "llm",
      };
    }

    messages.push(choiceMsg);
    for (const tc of toolCalls) {
      const fnName = tc?.function?.name;
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc?.function?.arguments || "{}");
      } catch {
        args = {};
      }

      let toolOutput: unknown = { ok: false, error: "Herramienta no reconocida" };

      if (fnName === "buscar_catalogo") {
        const out = toolBuscarCatalogo({
          query: typeof args.query === "string" ? args.query : undefined,
          categoryId:
            typeof args.categoryId === "string" &&
            superCategories.some((c) => c.id === args.categoryId)
              ? (args.categoryId as SuperCategoryId)
              : undefined,
          maxPrice: typeof args.maxPrice === "number" ? args.maxPrice : undefined,
        });
        state = { ...state, quotedOptions: out.options };
        toolOutput = out;
      } else if (fnName === "cotizar_pedido") {
        const out = toolCotizarPedido({
          items: Array.isArray(args.items) ? (args.items as Array<{ productId?: string; sku?: string; quantity: number }>) : [],
          deliveryMode: args.deliveryMode as DeliveryMode | undefined,
        });
        toolOutput = out;
      } else if (fnName === "ver_horarios_despacho") {
        const out = toolVerHorariosDespacho(state.occupiedSlots);
        state = { ...state, availableSlots: out.slots, occupiedSlots: out.occupied };
        toolOutput = out.slots;
      } else if (fnName === "guardar_datos_cliente") {
        state = toolGuardarDatosCliente(state, args);
        toolOutput = { ok: true, lead: state.lead };
      } else if (fnName === "confirmar_pedido_cotizacion") {
        const out = await toolConfirmarPedidoCotizacion({
          state,
          flow: args.flow === "mayorista" ? "mayorista" : "compra",
          nombre: String(args.nombre || ""),
          razonSocial: args.razonSocial ? String(args.razonSocial) : undefined,
          rut: args.rut ? String(args.rut) : undefined,
          telefono: String(args.telefono || ""),
          correo: args.correo ? String(args.correo) : undefined,
          comuna: String(args.comuna || ""),
          direccion: String(args.direccion || ""),
          documento: args.documento === "factura" ? "factura" : "boleta",
          paymentMethod: args.paymentMethod as PaymentMethod | undefined,
          deliveryMode: args.deliveryMode as DeliveryMode | undefined,
          fecha: args.fecha ? String(args.fecha) : undefined,
          hora: args.hora ? String(args.hora) : undefined,
        });
        state = out.state;
        if (out.ok && out.order) {
          confirmedOrder = out.order;
          cartActions = out.cartActions;
        }
        toolOutput = { ok: out.ok, error: out.error, folio: out.order?.folio };
      }

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(toolOutput),
      });
    }
  }

  return null;
}

export async function runLlamaAgentTurn(req: AgentTurnRequest): Promise<AgentTurnResponse> {
  try {
    const llmRes = await tryOpenRouterTurn(req);
    if (llmRes) return llmRes;
  } catch (err) {
    console.warn("[llama-agent] Fallback a motor determinista:", err);
  }
  return runDeterministicHarness(req);
}
