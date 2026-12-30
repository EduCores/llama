"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Flame,
  ChevronRight,
  Truck,
  ShieldCheck,
  Building2,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { products, superCategories } from "@/lib/mock-data";
import { useCountdown } from "@/hooks/use-countdown";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import { formatCLP, cn } from "@/lib/utils";
import { MarketplaceProductCard } from "@/components/modules/MarketplaceProductCard";
import { AgentPrompterSection } from "@/components/modules/AgentPrompterSection";
import { FlipCountdown } from "@/components/modules/FlipCountdown";
import { HomeDepartmentSections } from "@/components/modules/HomeDepartmentSections";
import { B2BBanner } from "@/components/modules/B2BBanner";
import { HomeBottomCarousels } from "@/components/modules/HomeBottomCarousels";

export function MarketplaceHome() {
  const { addItem } = useCart();

  const countdownTarget = useMemo(() => {
    const t = new Date();
    t.setHours(23, 59, 59, 999);
    t.setDate(t.getDate() + 1);
    return t;
  }, []);

  const timeLeft = useCountdown(countdownTarget);
  const hh = String(timeLeft?.hours ?? 0).padStart(2, "0");
  const mm = String(timeLeft?.minutes ?? 0).padStart(2, "0");
  const ss = String(timeLeft?.seconds ?? 0).padStart(2, "0");

  const topDeals = useMemo(
    () =>
      [...products]
        .filter((p) => (p.discount ?? 0) > 0)
        .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0))
        .slice(0, 9),
    []
  );

  const dealPages = useMemo(() => {
    const pages: typeof topDeals[] = [];
    for (let i = 0; i < topDeals.length; i += 3) {
      pages.push(topDeals.slice(i, i + 3));
    }
    return pages;
  }, [topDeals]);

  const dealTouchStartX = useRef<number | null>(null);
  const [dealPage, setDealPage] = useState(0);
  const [dealsPaused, setDealsPaused] = useState(false);

  const goToDealPage = useCallback(
    (nextPage: number) => {
      if (dealPages.length === 0) return;
      const target = ((nextPage % dealPages.length) + dealPages.length) % dealPages.length;
      setDealPage(target);
    },
    [dealPages.length]
  );

  useEffect(() => {
    if (dealsPaused || dealPages.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setDealPage((prev) => (prev + 1) % dealPages.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [dealsPaused, dealPages.length]);

  const flashSaleProducts = useMemo(
    () => products.filter((p) => p.isFlashSale).slice(0, 5),
    []
  );

  const flashPages = useMemo(() => {
    const items = [...flashSaleProducts];
    if (items.length < 6) {
      const extras = [...products]
        .filter((p) => (p.discount ?? 0) > 0 && !items.some((x) => x.id === p.id))
        .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
      for (const ex of extras) {
        if (items.length >= 6) break;
        items.push(ex);
      }
    }
    const pages: typeof items[] = [];
    for (let i = 0; i < items.slice(0, 6).length; i += 2) {
      pages.push(items.slice(i, i + 2));
    }
    return pages;
  }, [flashSaleProducts]);

  const flashTouchStartX = useRef<number | null>(null);
  const [flashPage, setFlashPage] = useState(0);
  const [flashPaused, setFlashPaused] = useState(false);

  const goToFlashPage = useCallback(
    (nextPage: number) => {
      if (flashPages.length === 0) return;
      const target = ((nextPage % flashPages.length) + flashPages.length) % flashPages.length;
      setFlashPage(target);
    },
    [flashPages.length]
  );

  useEffect(() => {
    if (flashPaused || flashPages.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setFlashPage((prev) => (prev + 1) % flashPages.length);
    }, 4600);
    return () => window.clearInterval(id);
  }, [flashPaused, flashPages.length]);

  const choiceProducts = useMemo(
    () =>
      [...products]
        .filter((p) => p.isBestSeller || p.isFeatured)
        .sort((a, b) => b.soldCount - a.soldCount)
        .slice(0, 5),
    []
  );

  const categoryTiles = useMemo(
    () =>
      superCategories.map((cat) => {
        const catProducts = products.filter((p) => p.categoryId === cat.id);
        return {
          ...cat,
          count: catProducts.length,
          thumb: catProducts[0]?.images[0] ?? cat.image,
        };
      }),
    []
  );

  return (
    <div className="pb-14 space-y-6 md:space-y-8">
      {/* 0. Gemini-Style E-Commerce Agent Prompter */}
      <AgentPrompterSection />

      {/* 1. Promotional Bento Grid */}
      <section className="container px-4 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Hero Showcase */}
          <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#E62E04] via-[#EE3B17] to-[#FF6A3D] text-white p-6 md:p-8 shadow-md flex flex-col justify-between gap-6 overflow-hidden relative">
            <div className="space-y-3 max-w-xl relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full rounded-full-keep bg-white/20 backdrop-blur-sm border border-white/30 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
                Importadora Directa · Chile
              </span>
              <h1 className="text-[26px] md:text-[36px] font-black leading-[1.08] tracking-tight">
                Precios de Mayorista para Todo Chile
              </h1>
              <p className="text-[14px] md:text-[15px] text-white/95 leading-snug">
                Descuentos por volumen hasta 30% · Envío Gratis RM desde $49.990 · Garantía y certificación SEC
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/ofertas"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full rounded-full-keep bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A] text-[13px] font-black shadow-sm transition-colors"
                >
                  <Flame className="h-4 w-4" /> Ver Súper Ofertas
                </Link>
                <Link
                  href="/cotizaciones-b2b"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full rounded-full-keep bg-white/15 hover:bg-white/25 border border-white/50 text-white text-[13px] font-bold transition-colors"
                >
                  <Building2 className="h-4 w-4" /> Cotizar B2B
                </Link>
              </div>
            </div>

            {/* Embedded 3-card mini deal carousel */}
            <div
              className="relative z-10 space-y-2.5"
              onMouseEnter={() => setDealsPaused(true)}
              onMouseLeave={() => setDealsPaused(false)}
            >
              <div className="relative">
                <div
                  className="overflow-hidden"
                  onTouchStart={(e) => {
                    dealTouchStartX.current = e.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    if (dealTouchStartX.current === null) return;
                    const endX = e.changedTouches[0]?.clientX ?? dealTouchStartX.current;
                    const dx = endX - dealTouchStartX.current;
                    dealTouchStartX.current = null;
                    if (Math.abs(dx) > 40) {
                      goToDealPage(dx < 0 ? dealPage + 1 : dealPage - 1);
                    }
                  }}
                >
                  <div
                    className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                    style={{ transform: `translate3d(-${dealPage * 100}%, 0, 0)` }}
                  >
                    {dealPages.map((page, pageIdx) => (
                      <div
                        key={pageIdx}
                        className={cn(
                          "w-full shrink-0 grid grid-cols-3 gap-2.5 md:gap-3.5 transition-opacity duration-700 ease-out",
                          pageIdx === dealPage ? "opacity-100" : "opacity-40"
                        )}
                      >
                        {page.map((p) => {
                          const soldPct = Math.min(
                            100,
                            Math.round((p.soldCount / Math.max(1, p.soldCount + p.stock)) * 100)
                          );
                          const minTierPrice = p.tierPrices?.length
                            ? p.tierPrices[p.tierPrices.length - 1].price
                            : null;
                          return (
                            <Link
                              key={p.id}
                              href={`/producto/${p.id}`}
                              className="group bg-white dark:bg-[#0C1A2E] rounded-xl overflow-hidden border border-white/30 dark:border-blue-900/60 shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col"
                            >
                              <div className="relative aspect-square bg-slate-50 dark:bg-[#10213A] overflow-hidden">
                                <Image
                                  src={p.images[0]}
                                  alt={p.name}
                                  width={300}
                                  height={300}
                                  priority={pageIdx === 0}
                                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {p.discount && (
                                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#E62E04] text-white text-[10px] font-black">
                                    -{p.discount}%
                                  </span>
                                )}
                                {p.secCertified && (
                                  <span className="absolute bottom-1.5 left-1.5 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shadow-sm">
                                    <ShieldCheck className="h-2.5 w-2.5" /> SEC
                                  </span>
                                )}
                              </div>
                              <div className="px-2 sm:px-2.5 py-2 flex flex-col flex-1 gap-1.5 text-left">
                                <div className="text-[11px] sm:text-[12px] md:text-[13px] font-bold leading-snug line-clamp-2 min-h-[30px] sm:min-h-[34px] text-slate-900 dark:text-white group-hover:text-[#E62E04] transition-colors">
                                  {p.name}
                                </div>
                                <div className="flex items-baseline flex-wrap gap-1.5">
                                  <span className="text-[13px] md:text-[15px] font-black text-[#E62E04] dark:text-[#F5C542] leading-tight">
                                    {formatCLP(p.price)}
                                  </span>
                                  {p.originalPrice && (
                                    <span className="text-[10px] text-slate-400 line-through truncate">
                                      {formatCLP(p.originalPrice)}
                                    </span>
                                  )}
                                </div>
                                {minTierPrice !== null ? (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded w-fit truncate max-w-full">
                                    Mayorista {formatCLP(minTierPrice)}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-500 truncate">{p.brand}</span>
                                )}
                                <div className="mt-auto pt-0.5 space-y-1">
                                  <div className="h-1.5 bg-[#FFEBE6] rounded-full rounded-full-keep overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-[#E62E04] to-[#FF6A3D] rounded-full rounded-full-keep"
                                      style={{ width: `${soldPct}%` }}
                                    />
                                  </div>
                                  <div className="flex justify-between gap-1 text-[10px] font-semibold text-slate-500">
                                    <span className="hidden sm:inline">{soldPct}% vendido</span>
                                    <span>Quedan {p.stock}</span>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {dealPages.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {dealPages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToDealPage(idx)}
                      aria-label={`Ir a grupo de ofertas ${idx + 1}`}
                      className={cn(
                        "h-1.5 rounded-full rounded-full-keep transition-all",
                        idx === dealPage
                          ? "bg-[#F5C542] w-5"
                          : "bg-white/45 hover:bg-white/75 w-1.5"
                      )}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Súper Ofertas Relámpago */}
            <div className="bg-white dark:bg-[#0C1A2E] rounded-2xl border border-slate-200 dark:border-blue-900/60 p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Flame className="h-5 w-5 text-[#E62E04]" />
                  <h2 className="text-[17px] font-black text-slate-900 dark:text-white">
                    Súper Ofertas
                  </h2>
                </div>
                <div className="flex items-center gap-1 font-mono text-[11px] font-black">
                  <span className="bg-[#191919] dark:bg-[#10213A] text-white dark:text-[#F5C542] px-1.5 py-0.5 rounded">
                    {hh}
                  </span>
                  <span className="text-[#E62E04]">:</span>
                  <span className="bg-[#191919] dark:bg-[#10213A] text-white dark:text-[#F5C542] px-1.5 py-0.5 rounded">
                    {mm}
                  </span>
                  <span className="text-[#E62E04]">:</span>
                  <span className="bg-[#191919] dark:bg-[#10213A] text-white dark:text-[#F5C542] px-1.5 py-0.5 rounded">
                    {ss}
                  </span>
                </div>
              </div>

              <div
                className="space-y-2"
                onMouseEnter={() => setFlashPaused(true)}
                onMouseLeave={() => setFlashPaused(false)}
              >
                <div className="relative">
                  <div
                    className="overflow-hidden"
                    onTouchStart={(e) => {
                      flashTouchStartX.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(e) => {
                      if (flashTouchStartX.current === null) return;
                      const endX = e.changedTouches[0]?.clientX ?? flashTouchStartX.current;
                      const dx = endX - flashTouchStartX.current;
                      flashTouchStartX.current = null;
                      if (Math.abs(dx) > 40) {
                        goToFlashPage(dx < 0 ? flashPage + 1 : flashPage - 1);
                      }
                    }}
                  >
                    <div
                      className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                      style={{ transform: `translate3d(-${flashPage * 100}%, 0, 0)` }}
                    >
                      {flashPages.map((page, pageIdx) => (
                        <div
                          key={pageIdx}
                          className={cn(
                            "w-full shrink-0 grid grid-cols-2 gap-3 transition-opacity duration-700 ease-out",
                            pageIdx === flashPage ? "opacity-100" : "opacity-40"
                          )}
                        >
                          {page.map((p) => {
                            const soldPct = Math.min(
                              100,
                              Math.round((p.soldCount / Math.max(1, p.soldCount + p.stock)) * 100)
                            );
                            const minTierPrice = p.tierPrices?.length
                              ? p.tierPrices[p.tierPrices.length - 1].price
                              : null;
                            return (
                              <Link
                                key={p.id}
                                href={`/producto/${p.id}`}
                                className="group rounded-xl border border-slate-100 dark:border-blue-900/50 bg-slate-50 dark:bg-[#10213A] overflow-hidden hover:border-[#E62E04]/50 transition-colors flex flex-col"
                              >
                                <div className="relative aspect-square overflow-hidden">
                                  <Image
                                    src={p.images[0]}
                                    alt={p.name}
                                    width={260}
                                    height={260}
                                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  {p.discount && (
                                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#E62E04] text-white text-[10px] font-black">
                                      -{p.discount}%
                                    </span>
                                  )}
                                  {p.secCertified && (
                                    <span className="absolute bottom-1.5 left-1.5 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shadow-sm">
                                      <ShieldCheck className="h-2.5 w-2.5" /> SEC
                                    </span>
                                  )}
                                </div>
                                <div className="px-2.5 py-2 flex flex-col flex-1 gap-1.5">
                                  <div className="text-[12px] md:text-[13px] font-bold leading-snug line-clamp-2 min-h-[34px] text-slate-900 dark:text-white group-hover:text-[#E62E04] transition-colors">
                                    {p.name}
                                  </div>
                                  <div className="flex items-baseline flex-wrap gap-1.5">
                                    <span className="text-[14px] font-black text-[#E62E04] dark:text-[#F5C542] leading-tight">
                                      {formatCLP(p.price)}
                                    </span>
                                    {p.originalPrice && (
                                      <span className="text-[10px] text-slate-400 line-through truncate">
                                        {formatCLP(p.originalPrice)}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    {minTierPrice !== null && (
                                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded w-fit truncate max-w-full">
                                        Mayorista {formatCLP(minTierPrice)}
                                      </span>
                                    )}
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                      {p.soldCount}+ vendidos
                                    </div>
                                  </div>
                                  <div className="mt-auto pt-0.5 space-y-1">
                                    <div className="h-1.5 bg-[#FFEBE6] rounded-full rounded-full-keep overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-[#E62E04] to-[#FF6A3D] rounded-full rounded-full-keep"
                                        style={{ width: `${soldPct}%` }}
                                      />
                                    </div>
                                    <div className="flex justify-between gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                      <span>{soldPct}% vendido</span>
                                      <span>Quedan {p.stock}</span>
                                    </div>
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {flashPages.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5">
                    {flashPages.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => goToFlashPage(idx)}
                        aria-label={`Ir a grupo de Súper Ofertas ${idx + 1}`}
                        className={cn(
                          "h-1.5 rounded-full rounded-full-keep transition-all",
                          idx === flashPage
                            ? "bg-[#E62E04] dark:bg-[#F5C542] w-4"
                            : "bg-slate-300 dark:bg-blue-900 hover:bg-slate-400 w-1.5"
                        )}
                      />
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/ofertas"
                className="flex items-center justify-center gap-1 text-[14px] font-bold text-[#E62E04] dark:text-[#F5C542] hover:underline pt-0.5"
              >
                Ver todas las ofertas <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Beneficios Express */}
            <div className="bg-white dark:bg-[#0C1A2E] rounded-2xl border border-slate-200 dark:border-blue-900/60 p-5 grid grid-cols-1 gap-2.5 shadow-sm mt-auto">
              {[
                {
                  href: "/envios-retiros",
                  Icon: Truck,
                  title: "Envío Gratis RM desde $49.990",
                  sub: "Retiro gratis en Metro República",
                  tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
                },
                {
                  href: "/garantias-sec",
                  Icon: ShieldCheck,
                  title: "Certificación SEC & Garantía",
                  sub: "Sello QR verificable · Ley 19.496",
                  tint: "bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542]",
                },
                {
                  href: "/cotizaciones-b2b",
                  Icon: Building2,
                  title: "Atención Empresas B2B",
                  sub: "Factura electrónica · hasta 30% OFF",
                  tint: "bg-[#FFEBE6] text-[#E62E04] dark:bg-red-950/50 dark:text-red-300",
                },
              ].map(({ href, Icon, title, sub, tint }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#10213A] border border-slate-100 dark:border-blue-900/50 hover:border-[#E62E04]/40 dark:hover:border-[#F5C542]/40 transition-colors"
                >
                  <div className={cn("h-9 w-9 rounded-full rounded-full-keep flex items-center justify-center shrink-0", tint)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold text-slate-900 dark:text-white truncate">
                      {title}
                    </div>
                    <div className="text-[13px] text-slate-500 dark:text-slate-400 truncate">
                      {sub}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Súper Ofertas del Día */}
      <section className="container px-4">
        <div className="bg-white dark:bg-[#0C1A2E] rounded-2xl border border-slate-200 dark:border-blue-900/60 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-r from-[#E62E04] via-[#EE3B17] to-[#FF6A3D] text-white px-5 md:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Flame className="h-5 w-5 text-[#F5C542]" />
              <h2 className="text-[20px] font-black tracking-tight">
                Súper Ofertas del Día
              </h2>
              <FlipCountdown hours={hh} minutes={mm} seconds={ss} />
            </div>
            <Link
              href="/ofertas"
              className="text-[15px] font-bold text-white inline-flex items-center gap-0.5 hover:underline"
            >
              Ver todas <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="p-5 md:p-6 grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {flashSaleProducts.map((p, idx) => {
              const savings = p.originalPrice ? Math.max(0, p.originalPrice - p.price) : 0;
              const soldPct = Math.min(
                100,
                Math.round((p.soldCount / Math.max(1, p.soldCount + p.stock)) * 100)
              );
              return (
                <div
                  key={p.id}
                  className={cn(
                    "group bg-white dark:bg-[#10213A] rounded-xl border border-slate-200/80 dark:border-blue-900/60 overflow-hidden flex-col hover:shadow-md transition-shadow",
                    idx === 4 ? "hidden xl:flex" : "flex"
                  )}
                >
                  <Link href={`/producto/${p.id}`} className="relative aspect-square bg-slate-50 dark:bg-[#0C1A2E] overflow-hidden block">
                    <Image
                      src={p.images[0]}
                      alt={p.name}
                      width={400}
                      height={400}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {savings > 0 && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full rounded-full-keep bg-[#E62E04] text-white text-[10px] font-black shadow-sm">
                        Ahorras {formatCLP(savings)}
                      </span>
                    )}
                  </Link>
                  <div className="px-3.5 py-2.5 flex flex-col flex-1 gap-1.5">
                    <Link
                      href={`/producto/${p.id}`}
                      className="text-[15px] font-bold leading-snug line-clamp-2 min-h-[42px] text-slate-900 dark:text-slate-100 hover:text-[#E62E04] dark:hover:text-[#F5C542] transition-colors"
                    >
                      {p.name}
                    </Link>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[17px] font-black text-[#E62E04] dark:text-[#F5C542]">
                        {formatCLP(p.price)}
                      </span>
                      {p.originalPrice && (
                        <span className="text-[11px] line-through text-slate-400">
                          {formatCLP(p.originalPrice)}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 mt-auto pt-1">
                      <div className="h-2 bg-[#FFEBE6] dark:bg-blue-950 rounded-full rounded-full-keep overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#E62E04] to-[#FF6A3D] rounded-full rounded-full-keep"
                          style={{ width: `${soldPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        <span>{soldPct}% vendido</span>
                        <span>Quedan {p.stock}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addItem(p);
                        toast("Agregado al carrito", {
                          variant: "success",
                          description: p.name,
                        });
                      }}
                      className="mt-1.5 w-full h-9 rounded-full rounded-full-keep bg-[#191919] hover:bg-[#E62E04] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] text-[14px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Agregar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Selección Llama */}
      <section id="mk-choice" className="container px-4 scroll-mt-32">
        <div className="rounded-2xl bg-gradient-to-r from-[#FFF5F0] via-[#FFF8F0] to-[#FFFBEB] dark:from-[#0C1A2E] dark:via-[#0E1E36] dark:to-[#10213A] border border-[#FFE0D4] dark:border-blue-900/60 p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] px-3 py-1 text-[14px] font-black shadow-sm">
                <Flame className="h-3.5 w-3.5" /> Selección Llama
              </span>
              <span className="text-[15px] font-semibold text-slate-700 dark:text-slate-200">
                Envío rápido 24-48h · Stock verificado en Santiago
              </span>
            </div>
            <Link
              href="/busqueda"
              className="text-[15px] font-bold text-[#E62E04] dark:text-[#F5C542] inline-flex items-center gap-0.5 hover:underline"
            >
              Ver catálogo <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {choiceProducts.map((p, idx) => (
              <div
                key={p.id}
                className={idx === 4 ? "hidden xl:block" : undefined}
              >
                <MarketplaceProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Explora por Categoría */}
      <section className="container px-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] font-black text-slate-900 dark:text-white">
            Explora por categoría
          </h2>
          <Link
            href="/busqueda"
            className="text-[15px] font-bold text-[#E62E04] dark:text-[#F5C542] inline-flex items-center gap-0.5 hover:underline"
          >
            Ver todo <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categoryTiles.map((cat) => (
            <Link
              key={cat.id}
              href={`/categoria/${cat.slug}`}
              className="group bg-white dark:bg-[#0C1A2E] rounded-2xl border border-slate-200/80 dark:border-blue-900/60 p-2.5 flex flex-col items-center text-center gap-2 hover:shadow-md hover:border-[#E62E04]/40 dark:hover:border-[#F5C542]/40 transition-all"
            >
              <div className="w-full aspect-[1/1] rounded-xl overflow-hidden bg-slate-50 dark:bg-[#10213A] border border-slate-200/80 dark:border-blue-800/70">
                <Image
                  src={cat.thumb}
                  alt={cat.name}
                  width={240}
                  height={240}
                  className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="text-[14px] font-bold leading-tight text-slate-800 dark:text-slate-100 line-clamp-2">
                {cat.name.split("&")[0].trim()}
              </div>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {cat.count} productos
              </span>
            </Link>
          ))}
        </div>
      </section>

      <HomeDepartmentSections />

      <B2BBanner />

      <HomeBottomCarousels />
    </div>
  );
}
