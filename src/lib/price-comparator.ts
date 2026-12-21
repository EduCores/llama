/**
 * Comparador de precios — ensamblado de la comparativa.
 *
 * IMPORTANTE: este módulo NO inventa precios. Recibe ofertas (reales si el
 * endpoint `/api/price-compare` las consiguió, referenciales si no) y se
 * encarga de ordenarlas, igualar el precio de Llama Import y marcar el más bajo.
 * Los datos de cada tienda (bandas, envío, mock creíble, extractor) viven en
 * `price-competitors.ts`.
 *
 * MÉTRICA DE COMPARACIÓN: el PRECIO del producto, no el total. Llama Import cobra
 * $3.990 de despacho en productos bajo $49.990, así que comparar por total
 * haría que nunca pudiéramos quedar primeros (y "bajar el precio" no lo
 * arregla: el envío no se negocia). El envío de cada tienda se sigue
 * mostrando por fila, como información.
 */
import { Product } from "@/types";
import {
  applyPriceMatch,
  autoMatchToBest,
  buildMockOffers,
  matchPctFor,
  starshopShipping,
  type MockOffer,
  type StoreKind,
} from "./price-competitors";

export type CompetitorOffer = {
  storeId: string;
  store: string;
  kind: StoreKind;
  storeUrl: string;
  price: number;
  shippingCost: number;
  deliveryTime: string;
  /** true = precio leído de la web de esa tienda; false = referencial. */
  live: boolean;
  accent: string;
  initial: string;
  /** Hora de consulta (solo cuando `live`). */
  fetchedAt?: string;
};

export type PriceOffer = CompetitorOffer & {
  /** Precio + envío (informativo; el badge usa el precio). */
  total: number;
  isStarshop: boolean;
  isLowest: boolean;
  /** Precio ANTES del ajuste, para tacharlo. Solo si se ajustó. */
  originalPrice?: number;
  /** % aplicado por el ajuste (mínimo 1 si se ajustó). */
  adjustedPct?: number;
  /** Cuánto se bajó en pesos. */
  adjustedDelta?: number;
};

export type PriceComparison = {
  productId: string;
  /** `offers[0]` es SIEMPRE Llama Import; el resto de menor a mayor precio. */
  offers: PriceOffer[];
  competitorCount: number;
  /** Precio más bajo entre la competencia (con quién). */
  lowestPrice: number;
  lowestStore: string;
  /** Promedio de precios de la competencia. */
  marketAverage: number;
  /** Precio mostrado de Llama Import (ya igualado si hizo falta). */
  starshopPrice: number;
  starshopShipping: number;
  /** > 0 = en Llama Import ahorras vs. el promedio del mercado. */
  starshopSavings: number;
  /** Cuántas tiendas respondieron de verdad en la última consulta. */
  liveCount: number;
  source: "live" | "mock" | "mixed";
  checkedAt: string | null;
};

export function toCompetitorOffers(mock: MockOffer[]): CompetitorOffer[] {
  return mock.map((m) => ({
    storeId: m.storeId,
    store: m.store,
    kind: m.kind,
    storeUrl: m.url,
    price: m.price,
    shippingCost: m.shippingCost,
    deliveryTime: m.deliveryTime,
    live: false as const,
    accent: m.accent,
    initial: m.initial,
  }));
}

/**
 * Ensambla la comparativa completa.
 *
 * - Orden de la UI: Llama Import fijo arriba (con su banda), después las Competidoras
 *   de menor a mayor precio.
 * - `autoMatch` (comparativa referencial): si alguna tienda nos sale más barata,
 *   se iguala el precio y se baja un poco, de modo que el precio anterior queda
 *   tachado. Respeta el piso de margen (MARGIN_FLOOR).
 * - Con datos reales (`autoMatch` desactivado) solo manda `priceMatchPct` del
 *   producto, que es una decisión explícita del dueño.
 */
export function assembleComparison(
  product: Product,
  competitors: CompetitorOffer[],
  opts?: { checkedAt?: string | null; autoMatch?: boolean }
): PriceComparison {
  const checkedAt = opts?.checkedAt ?? null;
  const ordered = [...competitors].sort((a, b) => a.price - b.price);
  const prices = ordered.map((o) => o.price);
  const lowestCompetitorPrice = prices.length > 0 ? Math.min(...prices) : null;

  const precio = opts?.autoMatch
    ? autoMatchToBest(product.price, lowestCompetitorPrice)
    : (() => {
        const m = applyPriceMatch(product.price, matchPctFor(product), lowestCompetitorPrice);
        return {
          price: m.price,
          from: product.price,
          delta: m.adjusted ? product.price - m.price : 0,
          applied: m.adjusted,
        };
      })();
  const pctAplicado = precio.applied && precio.from > 0 ? Math.max(1, Math.round((precio.delta / precio.from) * 100)) : 0;

  const ship = starshopShipping(precio.price);
  const starshopIsLowest = lowestCompetitorPrice === null || precio.price <= lowestCompetitorPrice;

  const offers: PriceOffer[] = [
    {
      storeId: "starshop",
      store: "Llama Import",
      kind: "mayorista",
      storeUrl: "",
      price: precio.price,
      shippingCost: ship.cost,
      total: precio.price + ship.cost,
      deliveryTime: ship.time,
      // El precio propio no hay que verificarlo: siempre es dato real.
      live: true,
      isStarshop: true,
      isLowest: starshopIsLowest,
      accent: "bg-[#F5C542] text-black",
      initial: "S",
      ...(precio.applied
        ? { originalPrice: precio.from, adjustedPct: pctAplicado, adjustedDelta: precio.delta }
        : {}),
    },
    ...ordered.map<PriceOffer>((o) => ({
      ...o,
      total: o.price + o.shippingCost,
      isStarshop: false,
      isLowest: !starshopIsLowest && o.price === lowestCompetitorPrice,
    })),
  ];

  const liveCount = offers.filter((o) => !o.isStarshop && o.live).length;
  const marketAverage =
    prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : precio.price;

  return {
    productId: product.id,
    offers,
    competitorCount: ordered.length,
    lowestPrice: lowestCompetitorPrice ?? precio.price,
    lowestStore: starshopIsLowest ? "Llama Import" : (ordered[0]?.store ?? "Llama Import"),
    marketAverage,
    starshopPrice: precio.price,
    starshopShipping: ship.cost,
    starshopSavings: marketAverage - precio.price,
    liveCount,
    source: liveCount === 0 ? "mock" : liveCount === ordered.length ? "live" : "mixed",
    checkedAt,
  };
}

/**
 * Igualación automática en la comparativa REFERENCIAL.
 * Se desactiva con PRICE_COMPARE_AUTOMATCH=off (el precio queda como está).
 */
export function autoMatchEnabled(): boolean {
  return (process.env.PRICE_COMPARE_AUTOMATCH ?? "on").toLowerCase() !== "off";
}

/**
 * Comparación REFERENCIAL (mock creíble) para pintar de inmediato en el
 * servidor, sin esperar red. La UI la reemplaza por los datos reales cuando
 * `/api/price-compare` responde.
 */
export function getPriceComparison(product: Product): PriceComparison {
  return assembleComparison(product, toCompetitorOffers(buildMockOffers(product)), {
    autoMatch: autoMatchEnabled(),
  });
}

