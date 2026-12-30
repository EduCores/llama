"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  CheckCircle2,
  Flame,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from "lucide-react";
import { products } from "@/lib/mock-data";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import { cn, formatCLP } from "@/lib/utils";
import { MarketplaceProductCard } from "@/components/modules/MarketplaceProductCard";
import type { Product } from "@/types";

function chunkArray<T>(list: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < list.length; i += size) {
    pages.push(list.slice(i, i + size));
  }
  return pages;
}

function roundTo10(n: number): number {
  return Math.round(n / 10) * 10;
}

function getLargeCardDetails(p: Product) {
  const specEntries = Object.entries(p.specs ?? {})
    .slice(0, 2)
    .map(([k, v]) => `${k}: ${v}`);

  const extraFeatures = [
    p.secCertified ? "Certificación SEC verificable" : "Uso profesional continuo",
    `Garantía oficial ${p.warranty}`,
    "Despacho 24h RM y regiones",
    "Factura B2B disponible",
    `Stock inmediato (${p.stock} u.)`,
  ];

  const specsList = [...specEntries, ...extraFeatures].slice(0, 4);

  const wholesaleTiers =
    p.tierPrices && p.tierPrices.length > 0
      ? [...p.tierPrices].sort((a, b) => a.minQty - b.minQty)
      : [
          { minQty: 5, price: roundTo10(p.price * 0.9) },
          { minQty: 10, price: roundTo10(p.price * 0.82) },
        ];

  const bestWholesale = wholesaleTiers.reduce(
    (best, cur) => (cur.price < best.price ? cur : best),
    wholesaleTiers[0]
  );

  const savingsPct = Math.max(
    1,
    Math.round(((p.price - bestWholesale.price) / Math.max(1, p.price)) * 100)
  );

  return { specsList, wholesaleTiers, bestWholesale, savingsPct };
}

export function HomeBottomCarousels() {
  const { addItem } = useCart();

  // Section A: Automatic product carousel (12 items -> 3 pages of 4)
  const featuredPages = useMemo<Product[][]>(() => {
    const sorted = [...products]
      .sort((a, b) => {
        const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
        if (featDiff !== 0) return featDiff;
        return b.soldCount - a.soldCount;
      })
      .slice(0, 12);
    return chunkArray(sorted, 4);
  }, []);

  const [featuredPage, setFeaturedPage] = useState(0);
  const [featuredPaused, setFeaturedPaused] = useState(false);
  const featuredTouchStartX = useRef<number | null>(null);

  const goToFeaturedPage = useCallback(
    (nextPage: number) => {
      if (featuredPages.length === 0) return;
      setFeaturedPage(((nextPage % featuredPages.length) + featuredPages.length) % featuredPages.length);
    },
    [featuredPages.length]
  );

  useEffect(() => {
    if (featuredPaused || featuredPages.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setFeaturedPage((prev) => (prev + 1) % featuredPages.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [featuredPaused, featuredPages.length]);

  // Section B: Split-in-two large product slider (6 highest-value flagship items -> 3 pages of 2)
  const largePages = useMemo<Product[][]>(() => {
    const sorted = [...products]
      .sort((a, b) => b.price - a.price)
      .slice(0, 6);
    return chunkArray(sorted, 2);
  }, []);

  const [largePage, setLargePage] = useState(0);
  const [largePaused, setLargePaused] = useState(false);
  const largeTouchStartX = useRef<number | null>(null);

  const goToLargePage = useCallback(
    (nextPage: number) => {
      if (largePages.length === 0) return;
      setLargePage(((nextPage % largePages.length) + largePages.length) % largePages.length);
    },
    [largePages.length]
  );

  useEffect(() => {
    if (largePaused || largePages.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setLargePage((prev) => (prev + 1) % largePages.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [largePaused, largePages.length]);

  return (
    <>
      {/* 6. Destacados de la tienda (Automatic Carousel) */}
      <section
        className="container px-4 space-y-3.5"
        onMouseEnter={() => setFeaturedPaused(true)}
        onMouseLeave={() => setFeaturedPaused(false)}
      >
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-[#E62E04]" />
          <h2 className="text-[22px] font-black text-slate-900 dark:text-white">
            Destacados de la tienda
          </h2>
        </div>

        <div
          className="overflow-hidden"
          onTouchStart={(e) => {
            featuredTouchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (featuredTouchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? featuredTouchStartX.current;
            const dx = endX - featuredTouchStartX.current;
            featuredTouchStartX.current = null;
            if (Math.abs(dx) > 40) {
              goToFeaturedPage(dx < 0 ? featuredPage + 1 : featuredPage - 1);
            }
          }}
        >
          <div
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(-${featuredPage * 100}%, 0, 0)` }}
          >
            {featuredPages.map((page, pageIdx) => (
              <div
                key={pageIdx}
                className={cn(
                  "w-full shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3.5 transition-opacity duration-700 ease-out",
                  pageIdx === featuredPage ? "opacity-100" : "opacity-40"
                )}
              >
                {page.map((p) => (
                  <MarketplaceProductCard key={p.id} product={p} />
                ))}
              </div>
            ))}
          </div>
        </div>

        {featuredPages.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {featuredPages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToFeaturedPage(idx)}
                aria-label={`Ir a grupo de destacados ${idx + 1}`}
                className={cn(
                  "h-1.5 rounded-full rounded-full-keep transition-all",
                  idx === featuredPage
                    ? "bg-[#E62E04] dark:bg-[#F5C542] w-5"
                    : "bg-slate-300 dark:bg-blue-900 hover:bg-slate-400 w-1.5"
                )}
              />
            ))}
          </div>
        )}
      </section>

      {/* 7. Productos de Gran Formato (Split-in-Two Slider) */}
      <section
        className="container px-4 space-y-3.5"
        onMouseEnter={() => setLargePaused(true)}
        onMouseLeave={() => setLargePaused(false)}
      >
        <div>
          <h2 className="text-[22px] font-black text-slate-900 dark:text-white">
            Productos de Gran Formato
          </h2>
          <p className="text-[14px] text-slate-500 dark:text-slate-400">
            Equipos principales y soluciones profesionales de alto rendimiento
          </p>
        </div>

        <div
          className="overflow-hidden"
          onTouchStart={(e) => {
            largeTouchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (largeTouchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? largeTouchStartX.current;
            const dx = endX - largeTouchStartX.current;
            largeTouchStartX.current = null;
            if (Math.abs(dx) > 40) {
              goToLargePage(dx < 0 ? largePage + 1 : largePage - 1);
            }
          }}
        >
          <div
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(-${largePage * 100}%, 0, 0)` }}
          >
            {largePages.map((page, pageIdx) => (
              <div
                key={pageIdx}
                className={cn(
                  "w-full shrink-0 grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity duration-700 ease-out",
                  pageIdx === largePage ? "opacity-100" : "opacity-40"
                )}
              >
                {page.map((p) => {
                  const { specsList, wholesaleTiers, bestWholesale, savingsPct } =
                    getLargeCardDetails(p);
                  return (
                  <article
                    key={p.id}
                    className="group rounded-2xl border border-slate-200 dark:border-blue-900/60 bg-white dark:bg-[#0C1A2E] shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
                  >
                    <Link
                      href={`/producto/${p.id}`}
                      className="relative w-full h-[320px] sm:h-[380px] md:h-[440px] bg-slate-50 dark:bg-[#10213A] overflow-hidden block"
                    >
                      <Image
                        src={p.images[0]}
                        alt={p.name}
                        width={900}
                        height={600}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {p.discount && p.discount > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#E62E04] text-white text-[11px] font-black">
                          -{p.discount}%
                        </span>
                      )}
                      {p.secCertified && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          <ShieldCheck className="h-3 w-3" /> SEC
                        </span>
                      )}
                    </Link>

                    <div className="flex-1 p-5 md:p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#E62E04] dark:text-[#F5C542]">
                            {p.brand} · {p.subcategory}
                          </div>
                          <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                              <Star className="h-3.5 w-3.5 fill-[#F5C542] text-[#F5C542]" />
                              {p.rating.toFixed(1)}
                              <span className="font-normal text-slate-400">({p.reviewCount})</span>
                            </span>
                            <span className="text-[11px] font-mono">SKU: {p.sku}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Link
                            href={`/producto/${p.id}`}
                            className="block text-[18px] md:text-[20px] font-black leading-snug text-slate-900 dark:text-white hover:text-[#E62E04] dark:hover:text-[#F5C542] line-clamp-2 transition-colors"
                          >
                            {p.name}
                          </Link>
                          <p className="text-[14px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {p.shortDescription}
                          </p>
                        </div>

                        {/* Características destacadas */}
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px] text-slate-600 dark:text-slate-300 pt-0.5">
                          {specsList.map((spec) => (
                            <li key={spec} className="flex items-start gap-1.5 min-w-0">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#E62E04] dark:text-[#F5C542]" />
                              <span className="line-clamp-1">{spec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-3">
                        {/* Bloque Minorista vs Mayorista */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl border border-slate-200 dark:border-blue-900/60 bg-slate-50/80 dark:bg-[#10213A]/70 p-3 flex flex-col justify-between gap-0.5">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Minorista (1 u.)
                            </span>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-[20px] font-black text-slate-900 dark:text-white leading-tight">
                                {formatCLP(p.price)}
                              </span>
                              {p.originalPrice && (
                                <span className="text-[11px] text-slate-400 line-through">
                                  {formatCLP(p.originalPrice)}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              IVA incluido
                            </span>
                          </div>

                          <div className="rounded-xl border border-[#F5C542]/70 bg-[#FFFBEB] dark:bg-[#13294B] p-3 flex flex-col justify-between gap-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#9A6700] dark:text-[#F5C542]">
                                <Building2 className="h-3 w-3 shrink-0" />
                                Mayorista ({bestWholesale.minQty}+ u.)
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-[20px] font-black text-[#E62E04] dark:text-[#F5C542] leading-tight">
                                {formatCLP(bestWholesale.price)}
                              </span>
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#E62E04] text-white">
                                Ahorra {savingsPct}%
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-600 dark:text-slate-300">
                              c/u · Factura B2B
                            </span>
                          </div>
                        </div>

                        {/* Tramos + envío */}
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-blue-900/50 pt-2">
                          <span className="font-semibold">
                            {wholesaleTiers
                              .map((t) => `${t.minQty}+ u.: ${formatCLP(t.price)}`)
                              .join(" · ")}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                            <Truck className="h-3.5 w-3.5" />
                            Despacho a todo Chile
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/producto/${p.id}`}
                            className="flex-1 h-10 px-4 rounded-full rounded-full-keep bg-[#191919] hover:bg-[#E62E04] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] text-[14px] font-bold inline-flex items-center justify-center transition-colors"
                          >
                            Ver detalle
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(p, 1);
                              toast(`Agregado al carrito: ${p.name}`, {
                                description: "Cantidad: 1",
                                variant: "success",
                              });
                            }}
                            className="h-10 px-4 rounded-full rounded-full-keep border border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#10213A] hover:border-[#E62E04] hover:text-[#E62E04] dark:hover:border-[#F5C542] dark:hover:text-[#F5C542] text-slate-800 dark:text-slate-100 text-[14px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ShoppingCart className="h-4 w-4" />
                            Agregar
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {largePages.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {largePages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToLargePage(idx)}
                aria-label={`Ir a grupo de productos grandes ${idx + 1}`}
                className={cn(
                  "h-1.5 rounded-full rounded-full-keep transition-all",
                  idx === largePage
                    ? "bg-[#E62E04] dark:bg-[#F5C542] w-6"
                    : "bg-slate-300 dark:bg-blue-900 hover:bg-slate-400 w-1.5"
                )}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
