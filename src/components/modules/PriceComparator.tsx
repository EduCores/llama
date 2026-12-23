"use client";
import { useEffect, useMemo, useState } from "react";
import { Product } from "@/types";
import { getPriceComparison, type PriceComparison } from "@/lib/price-comparator";
import { cn, formatCLP } from "@/lib/utils";
import {
  Scale,
  ChevronDown,
  ChevronUp,
  TrendingDown,
  Store,
  ExternalLink,
  ArrowDownWideNarrow,
  Sparkles,
  Info,
  ShoppingCart,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLayoutMode } from "@/store/layout-mode";
import { useIsMounted } from "@/hooks/use-is-mounted";

/** Etiqueta del tipo de tienda: comparar un mayorista con un retail sin decirlo
 *  engaña (mismo producto, segmentos y márgenes distintos). */
const KIND_LABEL: Record<string, string> = {
  retail: "Retail",
  mayorista: "Mayorista",
  marketplace: "Marketplace",
};

/**
 * Comparador de precios — Llama Import vs. competencia REAL.
 *
 * - Pinta al instante con el mock creíble que llega del servidor (sin espera).
 * - Después consulta `/api/price-compare`, que lee los precios de verdad de las
 *   tiendas que respondieron (Sodimac, Hites, Imperial, Electroferretero) y los
 *   reemplaza. Las que no respondieron NO aparecen: nunca se inventan filas.
 * - Llama Import va SIEMPRE primero, con una banda que lo destaca gane o no.
 * - "Mejor precio" se lo lleva el menor TOTAL (precio + envío), que es lo que
 *   el cliente realmente paga.
 */
export function PriceComparator({ product }: { product: Product }) {
  const mounted = useIsMounted();
  const mode = useLayoutMode((s) => s.mode);
  const isMarketplace = (mounted ? mode : "marketplace") === "marketplace";
  const [expanded, setExpanded] = useState(true);
  const [cheapestFirst, setCheapestFirst] = useState(true);
  const [live, setLive] = useState<PriceComparison | null>(null);
  const [loading, setLoading] = useState(true);

  // 1) Al instante: comparativa referencial (SSR, determinista).
  const referencial = useMemo(() => getPriceComparison(product), [product]);

  // 2) Después: precios reales. Si el endpoint falla, se queda la referencial.
  useEffect(() => {
    let cancelado = false;
    const t = setTimeout(() => {
      fetch(`/api/price-compare?id=${encodeURIComponent(product.id)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelado && data?.comparison) setLive(data.comparison as PriceComparison);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelado) setLoading(false);
        });
    }, 400);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [product.id]);

  const comparison = live ?? referencial;

  const offers = useMemo(() => {
    // Llama Import SIEMPRE primero; el resto en el orden pedido.
    const [starshop, ...rest] = comparison.offers;
    return cheapestFirst ? [starshop, ...rest] : [starshop, ...rest.reverse()];
  }, [comparison, cheapestFirst]);

  const hora = comparison.checkedAt
    ? new Date(comparison.checkedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <section
      id="comparador"
      className="border-t border-slate-200 dark:border-blue-900/60 px-4 md:px-6 py-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-black leading-tight">Comparador de precios</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {hora ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {comparison.liveCount} de {comparison.competitorCount} tiendas con precio verificado ·
                  consultado hoy {hora}
                  {loading ? " · actualizando…" : ""}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Comparativa referencial de {comparison.competitorCount} tiendas del mercado chileno
                  {loading ? " · consultando precios reales…" : ""}
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={expanded ? "Ocultar comparador" : "Mostrar comparador"}
          className="p-2 -m-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162D4D] text-zinc-500"
        >
          {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
      </div>


      {expanded && (
        <>
          {/* Resumen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 md:gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 px-4 py-3">
              <TrendingDown className="h-5 w-5 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-400 font-bold">
                  Precio más bajo
                </div>
                <div className="text-[15px] font-black text-emerald-800 dark:text-emerald-300 truncate">
                  {formatCLP(comparison.lowestPrice)} · {comparison.lowestStore}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border bg-white dark:bg-[#0C1A2E] border-slate-200 dark:border-blue-900/60 px-4 py-3">
              <Store className="h-5 w-5 text-zinc-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs uppercase tracking-wide text-zinc-500 font-bold">Promedio mercado</div>
                <div className="text-[15px] font-black">{formatCLP(comparison.marketAverage)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 px-4 py-3">
              <Sparkles className="h-5 w-5 text-amber-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs uppercase tracking-wide text-[#1E4E8C] dark:text-[#F5C542] font-bold">En Llama Import</div>
                <div className="text-[15px] font-black truncate">
                  {formatCLP(comparison.starshopPrice)}
                  {comparison.starshopSavings > 0 && (
                    <span className="font-semibold text-xs text-emerald-600 dark:text-emerald-400">
                      {" "}· ahorras {formatCLP(comparison.starshopSavings)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Acciones */}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs text-zinc-400 inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0" /> La comparación es por precio; el total incluye el envío de cada tienda.
            </span>
            <button
              type="button"
              onClick={() => setCheapestFirst((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4E8C] dark:text-[#60A5FA] hover:underline"
            >
              <ArrowDownWideNarrow className="h-3.5 w-3.5" />
              Ordenar competencia: {cheapestFirst ? "menor a mayor" : "mayor a menor"}
            </button>
          </div>


          {/* Lista: Llama Import siempre arriba (con banda) + competencia ordenada */}
          <ul className="divide-y divide-slate-100 dark:divide-blue-900/60 rounded-lg border border-slate-200 dark:border-blue-900/60 overflow-hidden bg-white dark:bg-[#0C1A2E]">
            {offers.map((offer) => (
              <li
                key={offer.storeId}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 py-3.5",
                  // BANDA de Llama Import: fondo azul hielo + filo azul/dorado (claro y oscuro).
                  offer.isStarshop &&
                    (isMarketplace
                      ? "bg-[#FFF5F0] dark:bg-[#13294B] border-l-4 border-l-[#E62E04] dark:border-l-[#F5C542]"
                      : "bg-[#EBF2FA] dark:bg-[#13294B] border-l-4 border-l-[#1E4E8C] dark:border-l-[#F5C542]"),
                  !offer.isStarshop && offer.isLowest && "bg-emerald-50/70 dark:bg-emerald-950/30"
                )}
              >
                {/* Tienda */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={cn(
                      "h-10 w-10 rounded-full rounded-full-keep flex items-center justify-center text-xs font-black shrink-0",
                      offer.accent
                    )}
                  >
                    {offer.initial}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[15px] font-bold truncate">{offer.store}</span>
                      {offer.isStarshop && (
                        <Badge className="bg-[#F5C542] text-[#0B172A] font-bold text-[11px] px-2 py-0.5">Te lo vendemos</Badge>
                      )}
                      {offer.isLowest && (
                        <Badge className="bg-emerald-600 text-white text-[11px] px-2 py-0.5">Mejor precio</Badge>
                      )}
                      {offer.adjustedPct ? (
                        <Badge className="bg-amber-500 text-white text-[11px] px-2 py-0.5">
                          Ajuste -{offer.adjustedPct}%
                        </Badge>
                      ) : null}
                    </div>
                    <div className="text-xs text-zinc-500 truncate">{offer.deliveryTime}</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#10213A] text-slate-600 dark:text-slate-300 font-semibold">
                        {KIND_LABEL[offer.kind] ?? offer.kind}
                      </span>
                      {offer.isStarshop ? (
                        <span className="text-xs text-zinc-400">Precio nuestro</span>
                      ) : offer.live ? (
                        <span className="text-xs inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <ShieldCheck className="h-3.5 w-3.5" /> Verificado
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">Estimado</span>
                      )}
                    </div>
                  </div>
                </div>
                {/* Precio / total / CTA */}
                <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-5 sm:flex-1 sm:shrink-0 border-t border-slate-100 dark:border-blue-900/60 sm:border-0 pt-3 sm:pt-0">
                  <div className="text-right shrink-0">
                    <div className="text-[15px] font-black">
                      {offer.isStarshop && offer.originalPrice ? (
                        <>
                          <span className="text-zinc-400 dark:text-zinc-500 line-through text-xs mr-1.5">
                            {formatCLP(offer.originalPrice)}
                          </span>
                          {formatCLP(offer.price)}
                        </>
                      ) : (
                        formatCLP(offer.price)
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {offer.shippingCost > 0
                        ? `+ ${formatCLP(offer.shippingCost)} envío`
                        : offer.deliveryTime === "Envío no informado"
                          ? "Envío no informado"
                          : "Envío gratis"}
                    </div>
                  </div>
                  <div className="text-right shrink-0 w-24">
                    <div className="text-xs uppercase tracking-wide text-zinc-400 font-bold">Total</div>
                    <div
                      className={cn(
                        "text-[15px] font-black",
                        offer.isLowest && "text-emerald-700 dark:text-emerald-400"
                      )}
                    >
                      {formatCLP(offer.total)}
                    </div>
                  </div>
                  {offer.isStarshop ? (
                    <a
                      href="#buy-box"
                      className={
                        isMarketplace
                          ? "inline-flex items-center gap-1.5 text-xs font-bold h-9 px-4 rounded-full rounded-full-keep bg-[#E62E04] hover:bg-[#C92603] text-white border-0 shrink-0"
                          : "inline-flex items-center gap-1.5 text-xs font-bold h-9 px-4 rounded-lg bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A] border border-[#D9A314] shrink-0"
                      }
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Comprar
                    </a>
                  ) : (
                    <a
                      href={offer.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold h-9 px-4 rounded-lg border border-slate-300 dark:border-blue-800/70 hover:bg-slate-100 dark:hover:bg-[#162D4D] text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Ver oferta
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs text-zinc-400 leading-relaxed">
            {comparison.liveCount > 0 ? (
              <>
                * Los precios <span className="font-semibold">Verificado</span> se leyeron hoy {hora} en la web de cada
                tienda; los <span className="font-semibold">Estimado</span> son referenciales. Corresponden al
                producto más similar encontrado en esa tienda, así que el modelo puede diferir. Llama Import vende con
                precio mayorista y factura B2B.
              </>
            ) : (
              <>
                * No pudimos consultar los precios de las tiendas en este momento: se muestran valores
                referenciales, que no constituyen una oferta real. Vuelve a cargar en unos minutos.
              </>
            )}
          </p>
        </>
      )}
    </section>
  );
}

