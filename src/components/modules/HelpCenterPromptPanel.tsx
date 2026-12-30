"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  LifeBuoy,
  Truck,
  ShieldCheck,
  FileText,
  BookOpen,
  Search,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  Mail,
  Phone,
  Clock,
  ShoppingCart,
  Building2,
} from "lucide-react";
import {
  HELP_CENTER_CATEGORIES,
  HELP_CENTER_FAQS,
  HELP_CENTER_QUICK_LINKS,
  type FaqCategory,
  type HelpQuickLinkIcon,
} from "@/lib/help-center-data";
import { cn } from "@/lib/utils";

const QUICK_LINK_ICONS: Record<HelpQuickLinkIcon, typeof Truck> = {
  Truck,
  ShieldCheck,
  FileText,
  BookOpen,
};

const DEFAULT_VISIBLE_FAQS = 4;

export function HelpCenterPromptPanel({
  onAction,
  disabled,
  compact = false,
}: {
  onAction?: (prompt: string) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [category, setCategory] = useState<FaqCategory>("Todas");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(HELP_CENTER_FAQS[0]?.id ?? null);
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HELP_CENTER_FAQS.filter((item) => {
      if (category !== "Todas" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const isFiltering = category !== "Todas" || query.trim().length > 0;
  const visibleFaqs =
    isFiltering || showAll ? filtered : filtered.slice(0, DEFAULT_VISIBLE_FAQS);
  const hiddenCount = Math.max(0, filtered.length - visibleFaqs.length);

  const handleSelectCategory = (next: FaqCategory) => {
    setCategory(next);
    const firstMatch = HELP_CENTER_FAQS.find(
      (item) => next === "Todas" || item.category === next
    );
    setOpenId(firstMatch?.id ?? null);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-blue-900/70 bg-white dark:bg-[#0C1A2E] overflow-hidden shadow-sm">
      <div className="h-1 w-full bg-gradient-to-r from-[#E62E04] via-[#FF6A3D] to-[#F5C542]" />

      {/* Header */}
      <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-blue-900/60 bg-gradient-to-r from-[#FFF5F0] via-white to-[#FFFBEB] dark:from-[#0E1E36] dark:via-[#0C1A2E] dark:to-[#10213A]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white grid place-items-center shrink-0 shadow-sm">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[16px] sm:text-[17px] font-black leading-tight text-slate-900 dark:text-white truncate">
              Centro de Ayuda
            </h3>
            <p className="text-[12px] sm:text-[13px] text-slate-600 dark:text-slate-300 leading-snug truncate">
              Guía interactiva: envíos, garantías SEC, pagos y ventas B2B
            </p>
          </div>
        </div>

        <Link
          href="/centro-de-ayuda"
          className="h-8 px-3.5 rounded-full rounded-full-keep bg-[#E62E04] hover:bg-[#CC2803] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] text-[12px] font-black inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
        >
          <span>Abrir página completa</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="p-3.5 sm:p-4 space-y-4">
        {/* Paso 1: Accesos rápidos */}
        <div className="space-y-2">
          <div className="text-[11px] font-black uppercase tracking-wider text-[#E62E04] dark:text-[#F5C542]">
            1 · Accesos directos por sección
          </div>
          <div
            className={
              compact
                ? "grid grid-cols-2 gap-2"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
            }
          >
            {HELP_CENTER_QUICK_LINKS.map((item) => {
              const Icon = QUICK_LINK_ICONS[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-xl border border-slate-200/90 dark:border-blue-800/70 bg-slate-50/70 dark:bg-[#10213A] hover:border-[#E62E04]/50 dark:hover:border-[#F5C542]/60 hover:bg-[#FFF5F0]/70 dark:hover:bg-[#13294B] p-3 flex flex-col gap-1.5 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-8 w-8 rounded-lg bg-[#FFEBE6] text-[#E62E04] dark:bg-[#162D4D] dark:text-[#F5C542] grid place-items-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#E62E04] dark:group-hover:text-[#F5C542] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="text-[13px] font-extrabold text-slate-900 dark:text-white leading-tight">
                    {item.title}
                  </div>
                  {!compact && (
                    <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                      {item.desc}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Paso 2: Preguntas frecuentes buscables */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-[#E62E04] dark:text-[#F5C542]">
              2 · Preguntas frecuentes
            </div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}
            </span>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar duda: ej. envío gratis, SEC, factura..."
              aria-label="Buscar en preguntas frecuentes del Centro de Ayuda"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#E62E04] dark:focus:border-[#F5C542] transition-colors"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {HELP_CENTER_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={cn(
                    "px-3 py-1 rounded-full rounded-full-keep border text-[12px] font-bold transition-colors cursor-pointer",
                    active
                      ? "bg-[#E62E04] text-white border-[#E62E04] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#F5C542]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#E62E04]/50 dark:bg-[#10213A] dark:text-slate-200 dark:border-blue-800/70 dark:hover:border-[#F5C542]/60"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-blue-900/60 bg-slate-50/70 dark:bg-[#10213A] p-4 text-center space-y-1">
              <div className="text-[13px] font-bold text-slate-800 dark:text-slate-100">
                Sin resultados para &quot;{query}&quot;
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                Prueba otra palabra clave o escríbenos directo por WhatsApp.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleFaqs.map((item) => {
                const isOpen = openId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200/90 dark:border-blue-900/60 bg-white dark:bg-[#0B192E] overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#10213A] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <span className="inline-block text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full rounded-full-keep bg-[#FFEBE6] text-[#E62E04] dark:bg-[#13294B] dark:text-[#F5C542]">
                          {item.category}
                        </span>
                        <div className="text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
                          {item.question}
                        </div>
                      </div>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-[#E62E04] dark:text-[#F5C542] transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3 pt-0 border-t border-slate-100 dark:border-blue-900/50 space-y-2">
                        <p className="pt-2.5 text-[12.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.answer}
                        </p>
                        {item.relatedHref && (
                          <Link
                            href={item.relatedHref}
                            className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[#E62E04] dark:text-[#F5C542] hover:underline"
                          >
                            {item.relatedLabel ?? "Ver más"}
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!isFiltering && filtered.length > DEFAULT_VISIBLE_FAQS && (
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="w-full h-9 rounded-xl border border-dashed border-slate-300 dark:border-blue-800 bg-slate-50/70 dark:bg-[#10213A] hover:border-[#E62E04] dark:hover:border-[#F5C542] text-[12px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {showAll
                    ? "Mostrar menos preguntas"
                    : `Ver todas las preguntas (${hiddenCount} más)`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Paso 3: Atención directa */}
        <div className="space-y-2">
          <div className="text-[11px] font-black uppercase tracking-wider text-[#E62E04] dark:text-[#F5C542]">
            3 · Atención directa y horario
          </div>
          <div
            className={
              compact
                ? "grid grid-cols-1 gap-2"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
            }
          >
            <a
              href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20necesito%20ayuda%20con%20un%20pedido"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 px-3 py-2.5 flex items-center gap-2.5 transition-colors"
            >
              <span className="h-8 w-8 rounded-full rounded-full-keep bg-emerald-600 text-white grid place-items-center shrink-0">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold text-emerald-900 dark:text-emerald-200 leading-tight">
                  WhatsApp
                </div>
                <div className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 truncate">
                  +56 9 3747 9835
                </div>
              </div>
            </a>

            <a
              href="mailto:ventas@llamaimport.cl"
              className="rounded-xl border border-slate-200 dark:border-blue-800/70 bg-slate-50/70 dark:bg-[#10213A] hover:border-[#E62E04]/40 dark:hover:border-[#F5C542]/50 px-3 py-2.5 flex items-center gap-2.5 transition-colors"
            >
              <span className="h-8 w-8 rounded-full rounded-full-keep bg-[#191919] dark:bg-[#F5C542] text-white dark:text-[#0B172A] grid place-items-center shrink-0">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold text-slate-900 dark:text-white leading-tight">
                  Correo
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  ventas@llamaimport.cl
                </div>
              </div>
            </a>

            <a
              href="tel:+56223456789"
              className="rounded-xl border border-slate-200 dark:border-blue-800/70 bg-slate-50/70 dark:bg-[#10213A] hover:border-[#E62E04]/40 dark:hover:border-[#F5C542]/50 px-3 py-2.5 flex items-center gap-2.5 transition-colors"
            >
              <span className="h-8 w-8 rounded-full rounded-full-keep bg-[#191919] dark:bg-[#F5C542] text-white dark:text-[#0B172A] grid place-items-center shrink-0">
                <Phone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold text-slate-900 dark:text-white leading-tight">
                  Teléfono
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  22 345 6789
                </div>
              </div>
            </a>

            <div className="rounded-xl border border-[#FFE0D4] dark:border-blue-800/70 bg-[#FFF5F0]/80 dark:bg-[#10213A] px-3 py-2.5 flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] grid place-items-center shrink-0">
                <Clock className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold text-slate-900 dark:text-white leading-tight">
                  Horario · Retiro
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight">
                  Lun–Jue 10–18 · Vie 10–16 · Metro República
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Paso 4: Siguientes pasos en el asistente */}
        {onAction && (
          <div className="pt-3 border-t border-slate-100 dark:border-blue-900/50 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              ¿Listo para avanzar?
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("Comprar ahora")}
              className="h-8 px-3.5 rounded-full rounded-full-keep bg-[#191919] hover:bg-[#E62E04] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Compra rápida
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("Cotización mayorista B2B")}
              className="h-8 px-3.5 rounded-full rounded-full-keep bg-white dark:bg-[#10213A] border border-slate-300 dark:border-blue-800 hover:border-[#E62E04] dark:hover:border-[#F5C542] text-slate-800 dark:text-slate-100 text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-[#E62E04] dark:text-[#F5C542]" /> Cotización mayorista B2B
            </button>
            <Link
              href="/centro-de-ayuda"
              className="ml-auto text-[12px] font-bold text-[#E62E04] dark:text-[#F5C542] hover:underline inline-flex items-center gap-1"
            >
              Ver Centro de Ayuda completo <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
