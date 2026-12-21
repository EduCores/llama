/**
 * Competidores del comparador de precios: registro único, mock creíble y
 * extracción de precio desde markdown.
 *
 * POR QUÉ ESTE MÓDULO ES EL "ÚNICO LUGAR DE LA VERDAD"
 * ----------------------------------------------------
 * Antes, `price-comparator.ts` inventaba los precios de la competencia con un
 * factor aleatorio (0.85-1.15) por tienda. Eso no es comparable con nada y
 * hacía que la sección fuera teatro. AcáLive hay dos capas, separadas a propósito:
 *
 *   1) REAL (src/app/api/price-compare): busca la ficha del producto en cada
 *      tienda y lee el precio. Probado el 28/09/2026, con el mismo mecanismo
 *      que usa el agente (Jina Reader `r.jina.ai`):
 *        - Sodimac, Hites, Imperial, Electroferretero  → LEE el precio ✔
 *        - Easy (403 Cloudflare) y Mercado Libre (shadow DOM) → hay que usar sus
 *          APIs (registro gratuito en ML). Se omiten si no responden.
 *      Solo se muestran las tiendas que respondieron de verdad.
 *
 *   2) MOCK (este archivo): si ninguna tienda responde (o la API no está
 *      configurada), se muestran precios REFERENCIALES con bandas típicas por
 *      tipo de tienda y se etiquetan "Estimado". Nunca se venden como reales.
 *
 * Las bandas del mock son rangos típicos del mercado chileno (no cotizaciones):
 * retail suele estar por ENCIMA del precio mayorista y los mayoristas alrededor.
 * Si algún día tenés precios reales de tu competencia, se ajustan acá y en
 * ningún otro lado.
 */
import { Product } from "@/types";

export type StoreKind = "retail" | "mayorista" | "marketplace";

export type ShippingOption = { cost: number; time: string };

export type CompetitorStore = {
  id: string;
  name: string;
  kind: StoreKind;
  domain: string;
  accent: string;
  initial: string;
  /** true = se pudo leer el precio real por scrape (probado 28/09/2026). */
  scrapable: boolean;
  /** Banda típica de precio vs. Llama Import (solo para el mock). */
  band: { min: number; max: number };
  shipping: ShippingOption[];
  /** URL de búsqueda en la tienda (intento directo; el buscador asíncrono es
   *  el plan B porque algunas la bloquean). */
  searchUrl: (q: string) => string;
  /** Patrón de URL de ficha de producto, para validar lo que devuelve el buscador. */
  productUrlPattern: RegExp;
};

const enc = (q: string) => encodeURIComponent(q);

/**
 * REGISTRO DE COMPETIDORES REALES.
 * - NO incluye Abcdin/abc.cl: no vende ferretería (solo TVs/electrodomésticos).
 * - NO incluye Ripley: tienda por departamentos, no compite producto a producto.
 */
export const COMPETITOR_STORES: CompetitorStore[] = [
  {
    id: "sodimac",
    name: "Sodimac",
    kind: "retail",
    domain: "sodimac.cl",
    accent: "bg-orange-500 text-white",
    initial: "S",
    scrapable: true,
    band: { min: 1.08, max: 1.24 },
    shipping: [
      { cost: 3990, time: "Despacho 3-5 días" },
      { cost: 5990, time: "Despacho 5-8 días" },
      { cost: 0, time: "Retiro gratis en tienda" },
    ],
    searchUrl: (q) => `https://www.sodimac.cl/sodimac/search?Ntt=${enc(q)}`,
    productUrlPattern: /sodimac\.cl\/sodimac-cl\/articulo\/\d+/i,
  },
  {
    id: "hites",
    name: "Hites",
    kind: "retail",
    domain: "hites.com",
    accent: "bg-fuchsia-600 text-white",
    initial: "H",
    scrapable: true,
    band: { min: 1.05, max: 1.18 },
    shipping: [
      { cost: 3990, time: "Despacho 3-5 días" },
      { cost: 0, time: "Despacho gratis" },
    ],
    searchUrl: (q) => `https://www.hites.com/search?q=${enc(q)}`,
    productUrlPattern: /hites\.com\/.*\/p\/\d+/i,
  },
  {
    id: "imperial",
    name: "Imperial",
    kind: "mayorista",
    domain: "imperial.cl",
    accent: "bg-emerald-700 text-white",
    initial: "I",
    scrapable: true,
    band: { min: 0.94, max: 1.08 },
    shipping: [
      { cost: 0, time: "Retiro en tienda" },
      { cost: 4990, time: "Despacho 2-4 días" },
    ],
    searchUrl: (q) => `https://www.imperial.cl/es/buscar?query=${enc(q)}`,
    productUrlPattern: /imperial\.cl\/.*\/product\/\d+/i,
  },
  {
    id: "electroferretero",
    name: "Electro Ferretero",
    kind: "mayorista",
    domain: "electroferretero.cl",
    accent: "bg-sky-700 text-white",
    initial: "E",
    scrapable: true,
    band: { min: 0.9, max: 1.05 },
    shipping: [
      { cost: 0, time: "Envío gratis" },
      { cost: 2990, time: "Despacho 2-3 días" },
    ],
    searchUrl: (q) => `https://electroferretero.cl/search?q=${enc(q)}`,
    productUrlPattern: /electroferretero\.cl\/(single|product)\?/i,
  },
  {
    id: "easy",
    name: "Easy",
    // (bloque movido al final del archivo)


    kind: "retail",
    domain: "easy.cl",
    accent: "bg-red-500 text-white",
    initial: "E",
    scrapable: false, // 403 Cloudflare: requiere API de afiliados
    band: { min: 0.99, max: 1.16 },
    shipping: [
      { cost: 5990, time: "Despacho 4-7 días" },
      { cost: 0, time: "Retiro gratis en tienda" },
    ],
    searchUrl: (q) => `https://www.easy.cl/buscar/?q=${enc(q)}`,
    productUrlPattern: /easy\.cl\/.*\/p$/i,
  },
  {
    id: "mercadolibre",
    name: "Mercado Libre",
    kind: "marketplace",
    domain: "mercadolibre.cl",
    accent: "bg-amber-300 text-black",
    initial: "M",
    scrapable: false, // shadow DOM: requiere su API (registro gratuito)
    band: { min: 0.92, max: 1.28 },
    shipping: [
      { cost: 4990, time: "Envío Full 3-5 días" },
      { cost: 0, time: "Envío Full gratis" },
      { cost: 6990, time: "Envío estándar 5-7 días" },
    ],
    searchUrl: (q) => `https://listado.mercadolibre.cl/${q.toLowerCase().replace(/\s+/g, "-")}`,
    productUrlPattern: /mercadolibre\.cl\/.*\/p\/MLC\d+/i,
  },
];

/** Tiendas cuyo precio se puede consultar de verdad ahora mismo. */
export const SCRAPABLE_STORES = COMPETITOR_STORES.filter((s) => s.scrapable);


/* ─────────────────── Extracción de precio desde markdown ─────────────────── */

function collectCandidates(text: string, source: string, flags: string): Array<{ n: number; i: number }> {
  const out: Array<{ n: number; i: number }> = [];
  const rx = new RegExp(source, flags.includes("g") ? flags : `${flags}g`);
  let m: RegExpExecArray | null = rx.exec(text);
  while (m !== null) {
    const n = Number(m[1].replace(/\./g, ""));
    if (Number.isFinite(n) && n > 0) out.push({ n, i: m.index ?? 0 });
    m = rx.exec(text);
    if (out.length > 300) break;
  }
  return out;
}

/**
 * "¿6 cuotas de $8.165?" NO es el precio del producto.
 * Se mira SOLO lo que precede al importe: así "Precio $49.390 en 6 cuotas" conserva
 * el precio real (49.390) y descarta el de la cuota (8.165).
 */
function looksLikeInstallment(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 45), index).toLowerCase();
  return /cuota|cuotas|sin inter[eé]s|financiamiento|descuento|ahorra|env[ií]o/.test(before);
}

/**
 * Extrae el precio de una ficha en markdown (lo que devuelve Jina Reader).
 * Formatos chilenos: "$49.390", "49.390", "CLP 49.390".
 * Prioriza el número que aparece junto a "precio"/"CLP"/"$"; si no hay ninguno,
 * toma el primer importe con separador de miles que no sea cuota ni descuento.
 */
export function extractPrice(markdown: string, opts?: { min?: number; max?: number }): number | null {
  const min = opts?.min ?? 990;
  const max = opts?.max ?? 5_000_000;
  const text = markdown.replace(/\u00a0/g, " ");

  const labeled = collectCandidates(
    text,
    "(?:precio|CLP|\\$)\\s*:?\\s*\\$?\\s*([0-9]{1,3}(?:\\.[0-9]{3}){1,3})",
    "gi"
  ).filter((c) => c.n >= min && c.n <= max && !looksLikeInstallment(text, c.i));
  if (labeled.length > 0) return labeled[0].n;

  const loose = collectCandidates(text, "(?<![0-9.])([0-9]{1,3}(?:\\.[0-9]{3}){1,3})(?![0-9])", "g").filter(
    (c) => c.n >= min && c.n <= max && !looksLikeInstallment(text, c.i)
  );
  return loose.length > 0 ? loose[0].n : null;
}

/** Busca una tienda del registro por id (para el endpoint y los tests). */
export function storeById(id: string): CompetitorStore | undefined {
  return COMPETITOR_STORES.find((s) => s.id === id);
}

/**
 * Escalera de consultas para encontrar el producto en la web.
 *
 * POR QUÉ: el catálogo de Llama Import usa marcas y nombres internos (ej. "Lumex
 * Ampoleta GU10 LED 7W 3000K Pack x4" o "TALADRO-20V-13MM-4AH") que no existen
 * literales en las tiendas reales: buscar eso con `site:dominio` no devuelve
 * nada. Se degrada la consulta hasta algo que sí existe en el mercado:
 *   1. marca + nombre + dominio
 *   2. nombre + dominio (sin marca)
 *   3. palabras clave + dominio
 *
 * MEDIDO 28/09/2026: con la consulta 3 el buscador de Jina sí devuelve fichas
 * reales del dominio (ej. 10 resultados en imperial.cl).
 *
 * OJO: así el precio puede ser de un producto "parecido" y no del mismo SKU.
 * Por eso la UI lo aclara y existe el filtro de rango (35-250%).
 */
export function searchLadder(product: Product, store: CompetitorStore): string[] {
  const nombre = product.name.replace(/\s+/g, " ").trim();
  const palabras = nombre
    .split(" ")
    .filter((w) => w.length > 3)
    .slice(0, 5)
    .join(" ");
  const candidatas = [
    `${product.brand} ${nombre} ${store.domain}`,
    `${nombre} ${store.domain}`,
    `${palabras} ${store.domain}`,
  ];
  return candidatas.filter((q, i) => q.trim().length > 0 && candidatas.indexOf(q) === i);
}



/* ─────────────────── Envío y ajuste "mejor precio" (Llama Import) ─────────────────── */

/** Regla de envío oficial de Llama Import (fuente de verdad: mock-data.ts). */
export const RM_SHIPPING_COST = 3990;
export const FREE_SHIPPING_THRESHOLD = 49990;

/**
 * Ajuste "para quedar con el mejor precio" (campo editable por producto).
 * - `product.priceMatchPct` = 0 por defecto (no cambia nada hasta que lo actives).
 * - Rango 0..15% (PRICE_MATCH_PCT_MAX).
 * - Solo se aplica si Llama Import NO es el más barato.
 * - PISO DE MARGEN: el precio ajustado nunca baja del 70% del precio actual
 *   (MARGIN_FLOOR). Sin este piso, encadenar ajustes termina comiendo el
 *   margen sin que nadie lo note.
 */
export const PRICE_MATCH_PCT_DEFAULT = 0;
export const PRICE_MATCH_PCT_MAX = 15;
export const MARGIN_FLOOR = 0.7;

export function matchPctFor(product: Product): number {
  const raw = typeof product.priceMatchPct === "number" ? product.priceMatchPct : PRICE_MATCH_PCT_DEFAULT;
  if (!Number.isFinite(raw)) return PRICE_MATCH_PCT_DEFAULT;
  return Math.max(0, Math.min(PRICE_MATCH_PCT_MAX, Math.round(raw)));
}

export function starshopShipping(price: number): ShippingOption {
  return price >= FREE_SHIPPING_THRESHOLD
    ? { cost: 0, time: "Envío gratis Región Metropolitana (24-48 h)" }
    : { cost: RM_SHIPPING_COST, time: "Despacho Región Metropolitana (24-48 h)" };
}

export type PriceMatch = { price: number; adjusted: boolean; pct: number };

/**
 * Calcula el precio de Llama Import aplicando el ajuste manual del producto.
 * Compara por PRECIO (no por total: el envío de $3.990 no se puede igualar).
 * Se llama DESPUÉS de conocer el precio más bajo de la competencia.
 */
export function applyPriceMatch(price: number, pct: number, lowestCompetitorPrice: number | null): PriceMatch {
  if (pct <= 0) return { price, adjusted: false, pct: 0 };
  // Ya somos los más baratos: no se toca el precio.
  if (lowestCompetitorPrice !== null && price <= lowestCompetitorPrice) {
    return { price, adjusted: false, pct: 0 };
  }
  const target = price * (1 - pct / 100);
  const floored = Math.max(target, price * MARGIN_FLOOR);
  if (floored >= price) return { price, adjusted: false, pct: 0 };
  return { price: Math.round(floored), adjusted: true, pct };
}

/* ─────────────────── Igualación automática (modo referencial) ─────────────────── */

/**
 * Cuánto se baja "un poco" al igualar: se gana por $100, no en guerra de precios.
 * Ajustable con PRICE_MATCH_MIN_DELTA.
 */
export const PRICE_MATCH_MIN_DELTA = 100;

export type AutoMatch = { price: number; from: number; delta: number; applied: boolean };

/**
 * Igualación automática: si la competencia tiene un precio MÁS BAJO que el
 * nuestro, se iguala y se baja un poco para quedarnos primeros (el precio
 * anterior queda tachado en la UI).
 *
 * - Solo se usa en la COMPARATIVA REFERENCIAL (mock). Con precios reales, bajar
 *   el precio automáticamente es una decisión de negocio, no de presentación.
 * - Compara por PRECIO, no por total (el despacho de $3.990 no se iguala).
 * - Respeta el piso de margen (MARGIN_FLOOR): si igualar lo dejaría bajo el
 *   piso, NO se toca el precio (preferimos no romper el margen por un badge).
 * - Redondea a $10 como el resto de los precios del sitio.
 */
export function autoMatchToBest(price: number, lowestCompetitorPrice: number | null): AutoMatch {
  const sinCambio: AutoMatch = { price, from: price, delta: 0, applied: false };
  if (lowestCompetitorPrice === null) return sinCambio;
  if (price <= lowestCompetitorPrice) return sinCambio;

  const deltaMin = Math.max(10, Math.round(Number(process.env.PRICE_MATCH_MIN_DELTA ?? 100)));
  const piso = Math.ceil((price * MARGIN_FLOOR) / 10) * 10;
  const arranque = Math.floor((lowestCompetitorPrice - deltaMin) / 10) * 10;

  for (let candidato = arranque; candidato >= piso; candidato -= 10) {
    if (candidato < lowestCompetitorPrice) {
      return { price: candidato, from: price, delta: price - candidato, applied: true };
    }
  }
  return sinCambio; // igualar rompería el piso de margen
}

/* ───────────────────────────── Mock creíble ───────────────────────────── */

export type MockOffer = {
  storeId: string;
  store: string;
  kind: StoreKind;
  url: string;
  price: number;
  shippingCost: number;
  total: number;
  deliveryTime: string;
  accent: string;
  initial: string;
  /** false = precio referencial, NO verificado. */
  live: false;
};

/** Hash determinista de string → seed (mismo algoritmo que el mock anterior). */
function hashCode(value: string): number {
  let h = 5381;
  for (let i = 0; i < value.length; i++) h = ((h << 5) + h) ^ value.charCodeAt(i);
  return h >>> 0;
}

/** PRNG determinista (mulberry32): la demo es estable entre renders y servidor. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundPrice(value: number): number {
  return Math.max(990, Math.round(value / 10) * 10);
}

/**
 * Precios REFERENCIALES por tienda, deterministas por producto.
 * NO son cotizaciones: se etiquetan "Estimado" en la UI. Sirven para que la
 * página nunca se vea vacía cuando el scrape o las APIs fallan.
 */
export function buildMockOffers(product: Product): MockOffer[] {
  const rand = mulberry32(hashCode(`${product.id}|${product.sku}`));
  return COMPETITOR_STORES.map((store) => {
    const factor = store.band.min + rand() * (store.band.max - store.band.min);
    const price = roundPrice(product.price * factor);
    const ship = store.shipping[Math.floor(rand() * store.shipping.length)];
    return {
      storeId: store.id,
      store: store.name,
      kind: store.kind,
      url: store.searchUrl(`${product.brand} ${product.name}`),
      price,
      shippingCost: ship.cost,
      total: price + ship.cost,
      deliveryTime: ship.time,
      accent: store.accent,
      initial: store.initial,
      live: false as const,
    };
  });
}

