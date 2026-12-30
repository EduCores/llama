import type { TierPrice } from "@/types";
import type {
  AgentDirective,
  AgentFlow,
  AgentStepState,
  ConfirmedOrder,
  DeliveryMode,
} from "./llama-agent-types";

export function getTierUnitPrice(
  product: { price: number; tierPrices?: TierPrice[] },
  qty: number
): number {
  const safeQty = Math.max(1, Math.floor(qty));
  if (!product.tierPrices || product.tierPrices.length === 0) return product.price;
  const sorted = [...product.tierPrices].sort((a, b) => a.minQty - b.minQty);
  let matched = product.price;
  for (const t of sorted) {
    const okMin = safeQty >= t.minQty;
    const okMax = t.maxQty === undefined || safeQty <= t.maxQty;
    if (okMin && okMax) matched = t.price;
    else if (safeQty >= t.minQty && t.maxQty === undefined) matched = t.price;
  }
  return matched;
}

export const FLOW_STEPS: Record<AgentFlow, string[]> = {
  compra: [
    "Qué buscas",
    "Opciones y precio",
    "Cantidad y entrega",
    "Tus datos",
    "Confirmación",
  ],
  mayorista: [
    "Línea / Rubro",
    "Productos y volumen",
    "Opciones y precio",
    "Despacho y horario",
    "Datos empresa",
  ],
};

export const COMUNAS_CHILE: string[] = [
  "Santiago",
  "Providencia",
  "Las Condes",
  "Vitacura",
  "Lo Barnechea",
  "Ñuñoa",
  "La Reina",
  "Macul",
  "Peñalolén",
  "San Miguel",
  "San Joaquín",
  "La Florida",
  "Puente Alto",
  "Maipú",
  "Estación Central",
  "Quinta Normal",
  "Pudahuel",
  "Lo Prado",
  "Cerro Navia",
  "Renca",
  "Quilicura",
  "Huechuraba",
  "Conchalí",
  "Independencia",
  "Recoleta",
  "Cerrillos",
  "Pedro Aguirre Cerda",
  "Lo Espejo",
  "La Cisterna",
  "El Bosque",
  "La Granja",
  "San Ramón",
  "La Pintana",
  "San Bernardo",
  "Colina",
  "Lampa",
  "Padre Hurtado",
  "Talagante",
  "Pirque",
  "San José de Maipo",
  "Otra (Regiones)",
];

export const FREE_SHIPPING_RM_THRESHOLD = 49990;
export const SHIPPING_COST_RM = 4990;
export const SHIPPING_COST_REGIONES = 7990;

export const WHATSAPP_NUMBER = "56937479835";
export const CONTACT_EMAIL = "ventas@llamaimport.cl";
export const CONTACT_PHONE = "22 345 6789";

export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  despacho_rm: "Despacho 24h RM",
  envio_regiones: "Envío a Regiones (2–4 días)",
  retiro_tienda: "Retiro Santiago Centro (Metro República)",
};

export function fmtCLP(amount: number): string {
  return "$" + Math.round(amount).toLocaleString("es-CL");
}

export function calcNetoIva(totalConIva: number): { neto: number; iva: number; total: number } {
  const total = Math.round(totalConIva);
  const neto = Math.round(total / 1.19);
  const iva = total - neto;
  return { neto, iva, total };
}

export interface ParsedAgentText {
  cleanText: string;
  paso: AgentStepState | null;
  directive: AgentDirective;
  options: string[];
}

export function parseAgentResponse(raw: string): ParsedAgentText {
  let text = String(raw || "");
  let paso: AgentStepState | null = null;
  let directive: AgentDirective = null;
  let options: string[] = [];

  // Extract PASO: compra N | mayorista N
  const pasoMatch = text.match(/^\s*PASO:\s*(compra|mayorista)\s*(\d)\s*$/im);
  if (pasoMatch) {
    paso = {
      flow: pasoMatch[1].toLowerCase() as AgentFlow,
      step: Number(pasoMatch[2]),
    };
    text = text.replace(pasoMatch[0], "");
  }

  // Extract inline interactive directive (must be a standalone line near the end)
  const dirMatch = text.match(
    /^\s*(MISION_INICIO|ELEGIR_CATEGORIA|ELEGIR_OPCION|CANTIDAD_ENTREGA|VOLUMEN_B2B|ELEGIR_HORARIO|FORMULARIO_B2B|FORMULARIO|CENTRO_AYUDA)\s*$/im
  );
  if (dirMatch) {
    directive = dirMatch[1].toUpperCase() as AgentDirective;
    text = text.replace(dirMatch[0], "");
  }

  // Extract OPCIONES: a | b | c | d
  const optMatch = text.match(/^\s*OPCIONES:\s*(.+)\s*$/im);
  if (optMatch) {
    options = optMatch[1]
      .split("|")
      .map((s) => s.trim().replace(/\*\*/g, ""))
      .filter(Boolean)
      .slice(0, 4);
    text = text.replace(optMatch[0], "");
  }

  // Strip stray trailing markers while streaming
  text = text.replace(/\n{3,}/g, "\n\n").trim();

  // Never show quick options together with a full form directive
  if (directive) options = [];

  return { cleanText: text, paso, directive, options };
}

function escapeHtml(value: string): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[ch] ?? ch;
  });
}

export function buildWhatsAppSummaryUrl(order: ConfirmedOrder): string {
  const modeLabel = DELIVERY_MODE_LABELS[order.deliveryMode];
  const lines = [
    "Hola Llama Import, confirmé mi solicitud por el chat web y quiero recibir el detalle por aquí:",
    "",
    `Folio: ${order.folio}`,
    `Tipo: ${order.flow === "mayorista" ? "Cotización Mayorista B2B" : "Compra Web"}`,
    order.razonSocial ? `Empresa: ${order.razonSocial} (${order.rut || "sin RUT"})` : "",
    `Contacto: ${order.nombre}`,
    order.correo ? `Email: ${order.correo}` : "",
    `Resumen: ${order.trabajoResumen}`,
    `Entrega: ${modeLabel} — ${order.fecha} (${order.hora})`,
    `Dirección: ${order.direccion}, ${order.comuna}${order.region ? `, ${order.region}` : ""}`,
    `Documento: ${order.documento === "factura" ? "Factura B2B" : "Boleta"}`,
    `Total: ${fmtCLP(order.grandTotal)} (${fmtCLP(order.neto)} + IVA ${fmtCLP(order.iva)})`,
  ].filter(Boolean);

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildQuoteHtml(order: ConfirmedOrder): string {
  const e = escapeHtml;
  const isB2B = order.flow === "mayorista";
  const modeLabel = DELIVERY_MODE_LABELS[order.deliveryMode];
  const payLabel =
    order.paymentMethod === "webpay"
      ? "Webpay Plus (Transbank)"
      : order.paymentMethod === "mercadopago"
        ? "Mercado Pago"
        : "Transferencia bancaria";

  const rowsHtml =
    order.items.length > 0
      ? order.items
          .map(
            (item, i) => `
      <tr>
        <td><span class="badge-num">${i + 1}</span><b>${e(item.name)}</b><div class="sm">SKU: ${e(item.sku)}${item.brand ? ` · ${e(item.brand)}` : ""}</div></td>
        <td class="c">${item.quantity}</td>
        <td class="r">${fmtCLP(item.unitPrice)}</td>
        <td class="r">${fmtCLP(item.neto)}</td>
        <td class="r tot">${fmtCLP(item.lineTotal)}</td>
      </tr>`
          )
          .join("")
      : order.options
          .map((op) => {
            const selected = op.optionNumber === order.selectedOptionNumber;
            return `
      <tr class="${selected ? "rec" : ""}">
        <td><span class="badge-num">${op.optionNumber}</span><b>${e(op.name)}</b>${selected ? '<span class="tag">ELEGIDA</span>' : ""}<div class="sm">${e(op.label)} · Garantía ${e(op.warranty)}</div></td>
        <td class="c">${op.quantity}</td>
        <td class="r">${fmtCLP(op.unitPrice)}</td>
        <td class="r">${fmtCLP(op.neto)}</td>
        <td class="r tot">${fmtCLP(op.total)}</td>
      </tr>`;
          })
          .join("");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Cotización ${e(order.folio)} — Llama Import</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:24px;background:#F5F5F5;font-family:Inter,system-ui,Arial,sans-serif;color:#191919;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .doc{max-width:820px;margin:0 auto;background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 12px 32px rgba(25,25,25,.08)}
  .hd{background:linear-gradient(135deg,#191919 0%,#262626 100%);color:#fff;padding:22px 32px;display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:4px solid #E62E04}
  .brand{display:flex;align-items:center;gap:14px}
  .brand img{height:52px;width:52px;border-radius:12px;object-fit:contain;background:#fff;padding:4px;border:1px solid rgba(255,255,255,.15)}
  .brand .name{font-size:21px;font-weight:900;letter-spacing:-.3px;line-height:1.1}
  .brand .name .red{color:#FF5A36}
  .brand .name .cl{display:inline-block;background:#E62E04;color:#fff;font-size:9px;font-weight:900;letter-spacing:.5px;padding:2px 7px;border-radius:9999px;vertical-align:middle;margin-left:4px}
  .brand .sub{font-size:10px;letter-spacing:1.6px;color:#94a3b8;margin-top:4px;font-weight:700}
  .meta{text-align:right}
  .meta h1{margin:0;font-size:20px;font-weight:900;letter-spacing:.4px}
  .meta .folio{display:inline-block;background:#F5C542;color:#0B172A;font-size:12px;font-weight:900;padding:3px 10px;border-radius:9999px;margin-top:6px}
  .meta .date{font-size:11px;color:#cbd5e1;margin-top:5px}
  .body{padding:24px 32px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .box{background:#FAFAFA;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;font-size:12px;line-height:1.5}
  .box h2{margin:0 0 6px;font-size:10px;letter-spacing:1.4px;color:#E62E04;font-weight:900}
  .box p{margin:2px 0;color:#334155}
  .box p b{color:#191919}
  h3{font-size:11px;letter-spacing:1px;color:#191919;margin:22px 0 8px;border-left:4px solid #E62E04;padding-left:10px;font-weight:900}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{background:#191919;color:#fff;font-size:10px;text-transform:uppercase;letter-spacing:.5px;padding:9px 10px;text-align:left}
  thead th:first-child{border-radius:8px 0 0 0}
  thead th:last-child{border-radius:0 8px 0 0}
  td{padding:10px;border-bottom:1px solid #e2e8f0;vertical-align:middle}
  .r{text-align:right;white-space:nowrap}
  .c{text-align:center;white-space:nowrap}
  .sm{font-size:10.5px;color:#64748b;margin-top:2px}
  .tot{font-weight:800;color:#191919}
  tr.rec td{background:#FFF5F0}
  .badge-num{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:9999px;background:#FFEBE6;color:#E62E04;font-size:10px;font-weight:900;margin-right:6px;vertical-align:middle}
  tr.rec .badge-num{background:#E62E04;color:#fff}
  .tag{display:inline-block;margin-left:6px;background:#F5C542;color:#0B172A;font-size:9px;font-weight:900;padding:2px 7px;border-radius:9999px}
  .totals{margin-top:16px;margin-left:auto;width:320px;background:#FAFAFA;border:1px solid #e2e8f0;border-radius:12px;padding:12px 16px;font-size:12.5px}
  .totals div{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #cbd5e1}
  .totals .grand{font-size:17px;font-weight:900;color:#E62E04;border-bottom:0;border-top:2px solid #F5C542;padding-top:9px;margin-top:4px}
  .note{background:linear-gradient(90deg,#FFF5F0,#FFFBEB);border:1px solid #FFE0D4;border-radius:12px;padding:12px 16px;font-size:11.5px;margin-top:16px;line-height:1.55;color:#191919}
  ul{margin:6px 0;padding-left:18px;font-size:11.5px;line-height:1.6;color:#334155}
  .ft{background:#191919;color:#cbd5e1;font-size:10.5px;padding:14px 32px;display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:3px solid #E62E04}
  .ft b{color:#F5C542}
  @media print{body{padding:0;background:#fff}.doc{box-shadow:none;border:0;border-radius:0}}
</style>
</head>
<body>
<div class="doc">
  <div class="hd">
    <div class="brand">
      <img src="/logo1.png" alt="Llama Import" />
      <div>
        <div class="name"><span class="red">LLAMA</span> IMPORT <span class="cl">CL</span></div>
        <div class="sub">IMPORTADORA DIRECTA · CHILE</div>
      </div>
    </div>
    <div class="meta">
      <h1>${isB2B ? "COTIZACIÓN B2B" : "RESUMEN DE PEDIDO"}</h1>
      <div class="folio">Folio ${e(order.folio)}</div>
      <div class="date">Santiago, ${e(order.emitida)} · Vigencia 7 días</div>
    </div>
  </div>
  <div class="body">
    <div class="grid">
      <div class="box">
        <h2>CLIENTE</h2>
        ${order.razonSocial ? `<p><b>${e(order.razonSocial)}</b></p>` : ""}
        <p><b>${e(order.nombre)}</b></p>
        ${order.rut ? `<p>RUT: ${e(order.rut)}</p>` : ""}
        <p>${e(order.telefono)}</p>
        ${order.correo ? `<p>Email: ${e(order.correo)}</p>` : ""}
        <p>${e(order.direccion)}, ${e(order.comuna)}${order.region ? `, ${e(order.region)}` : ""}</p>
      </div>
      <div class="box">
        <h2>EMISOR</h2>
        <p><b>Llama Import SpA</b></p>
        <p>Santiago Centro · Metro República</p>
        <p>WhatsApp: +56 9 3747 9835 · Fijo: ${CONTACT_PHONE}</p>
        <p>Correo: ${CONTACT_EMAIL}</p>
        <p>Horario: Lun–Jue 10:00–18:00 · Vie 10:00–16:00</p>
      </div>
    </div>

    <h3>DETALLE DE PRODUCTOS</h3>
    <table>
      <thead>
        <tr>
          <th>Producto</th>
          <th class="c" style="width:64px">Cant.</th>
          <th class="r" style="width:92px">Unitario</th>
          <th class="r" style="width:92px">Neto</th>
          <th class="r" style="width:100px">Total c/IVA</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals">
      <div><span>Neto (incluye despacho)</span><span>${fmtCLP(order.neto)}</span></div>
      <div><span>IVA 19%</span><span>${fmtCLP(order.iva)}</span></div>
      <div><span>Despacho (${e(modeLabel)})</span><span>${order.shippingCost === 0 ? "Gratis" : fmtCLP(order.shippingCost)}</span></div>
      ${order.savings > 0 ? `<div style="color:#067d62;font-weight:700"><span>Ahorro volumen</span><span>-${fmtCLP(order.savings)}</span></div>` : ""}
      <div class="grand"><span>TOTAL</span><span>${fmtCLP(order.grandTotal)}</span></div>
    </div>

    <div class="note">
      <b>Coordinación de entrega:</b> ${e(modeLabel)} · Fecha estimada: <b>${e(order.fecha)}</b> · Bloque: <b>${e(order.hora)}</b> · Documento: <b>${order.documento === "factura" ? "Factura B2B" : "Boleta"}</b> · Medio de pago: <b>${e(payLabel)}</b>.
    </div>

    <h3>CONDICIONES GENERALES</h3>
    <ul>
      <li>Envío gratis en Región Metropolitana en compras desde ${fmtCLP(FREE_SHIPPING_RM_THRESHOLD)}.</li>
      <li>Despacho 24h hábiles en RM y 2–4 días hábiles a regiones. Retiro sin costo en Santiago Centro (Metro República).</li>
      <li>Todos los precios del catálogo incluyen IVA 19% (desglosado arriba para referencia contable).</li>
      <li>Garantía oficial y certificación SEC en productos eléctricos seleccionados.</li>
      <li>Para confirmar pagos por transferencia o coordinar crédito 30 días empresas, responde a ${CONTACT_EMAIL} indicando tu folio <b>${e(order.folio)}</b>.</li>
    </ul>
  </div>
  <div class="ft">
    <span><b>Llama Import SpA</b> · Herramientas, LED e Instrumentos</span>
    <span>llamaimport.cl · ${CONTACT_EMAIL} · +56 9 3747 9835</span>
  </div>
</div>
</body>
</html>`;
}
