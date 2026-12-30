"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  ShoppingCart,
  User,
  Moon,
  Flame,
  LayoutGrid,
  ChevronDown,
  Building2,
  FileText,
  Package,
  Mail,
  Phone,
  LogOut,
  Lightbulb,
  Wrench,
  Gauge,
  FlaskConical,
  Zap,
  BatteryCharging,
  ShieldCheck,
  Cpu,
  type LucideIcon,
} from "lucide-react";
import { superCategories } from "@/lib/mock-data";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import { useIsMounted } from "@/hooks/use-is-mounted";

const SUPER_ICON_MAP: Record<string, LucideIcon> = {
  Lightbulb,
  Wrench,
  Gauge,
  FlaskConical,
  Zap,
  BatteryCharging,
  ShieldCheck,
  Cpu,
};

export function MarketplaceHeader() {
  const mounted = useIsMounted();
  const { data: session } = useSession();
  const { count, setOpen } = useCart();

  const [showMega, setShowMega] = useState(false);
  const megaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setShowMega(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowMega(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const cartCount = mounted ? count() : 0;

  return (
    <>
      {/* Top Promo Strip */}
      <div className="bg-[#191919] dark:bg-[#07101E] text-white border-b border-white/10">
        <div className="container px-4 py-1.5 flex items-center justify-between gap-4 text-[14px]">
          <div className="flex items-center gap-4 min-w-0">
            <p className="truncate text-slate-200 font-medium">
              Envío <span className="text-[#F5C542] font-bold">GRATIS RM</span> sobre $49.990
            </p>
            <Link
              href="/cotizaciones-b2b"
              className="hidden lg:inline-flex items-center gap-1.5 text-slate-200 hover:text-[#F5C542] transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span>Cotizaciones B2B</span>
            </Link>
          </div>
          <div className="hidden md:flex items-center gap-4 shrink-0 text-slate-200">
            <Link
              href="/cotizaciones-b2b"
              className="inline-flex items-center gap-1.5 hover:text-[#F5C542] transition-colors whitespace-nowrap"
            >
              <Package className="h-3.5 w-3.5 shrink-0 text-[#F5C542]" />
              <span>
                Venta Mayorista <span className="text-[#F5C542] font-bold">hasta 30%</span>
              </span>
            </Link>
            <a
              href="mailto:ventas@llamaimport.cl"
              className="hidden xl:inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>ventas@llamaimport.cl</span>
            </a>
            <a
              href="tel:+56223456789"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" />
              <span>22 345 6789</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header
        ref={megaRef}
        onMouseLeave={() => setShowMega(false)}
        className="sticky top-0 z-40 relative bg-white dark:bg-[#0C1A2E] border-b border-slate-200 dark:border-blue-900/60 shadow-sm transition-colors"
      >
        <div className="container px-4 py-3 space-y-2.5">
          {/* Row 1: Logo + Utilities */}
          <div className="flex items-center justify-between gap-3 md:gap-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 shrink-0 select-none notranslate"
              translate="no"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo1.png"
                alt="Llama Import"
                className="h-9 w-9 md:h-10 md:w-10 object-contain"
              />
              <span className="hidden sm:flex items-center gap-1.5 leading-none">
                <span className="text-[20px] md:text-[22px] font-black tracking-tight">
                  <span className="text-[#E62E04] dark:text-[#FF5A36]">LLAMA</span>{" "}
                  <span className="text-[#191919] dark:text-white">IMPORT</span>
                </span>
                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full rounded-full-keep bg-[#FFEBE6] text-[#E62E04] dark:bg-red-950/60 dark:text-red-300">
                  CL
                </span>
              </span>
            </Link>

            <button
              type="button"
              aria-expanded={showMega}
              aria-haspopup="true"
              onMouseEnter={() => setShowMega(true)}
              onFocus={() => setShowMega(true)}
              onClick={() => setShowMega((v) => !v)}
              className="h-9 px-3.5 rounded-full rounded-full-keep bg-slate-100 hover:bg-slate-200 dark:bg-[#10213A] dark:hover:bg-[#162D4D] border border-slate-200 dark:border-blue-800/70 inline-flex items-center gap-1.5 text-[14px] font-bold text-slate-900 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542]" />
              <span>Todas las categorías</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showMega ? "rotate-180" : ""}`} />
            </button>

            {/* Right Utility Cluster */}
            <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  toast("Modo oscuro próximamente", {
                    variant: "info",
                    description: "Esta versión estará disponible pronto.",
                  })
                }
                title="Modo oscuro próximamente"
                aria-label="Modo oscuro próximamente"
                className="h-10 w-10 rounded-full rounded-full-keep flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Moon className="h-5 w-5" />
              </button>

              {session?.user ? (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full rounded-full-keep border border-slate-200 dark:border-blue-800/70 bg-slate-50 dark:bg-[#10213A]">
                  <User className="h-4 w-4 text-[#163A6B] dark:text-[#F5C542]" />
                  <span className="text-[14px] font-bold max-w-[100px] truncate text-slate-800 dark:text-slate-100">
                    {(session.user as unknown as { name?: string }).name || session.user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    aria-label="Cerrar sesión"
                    className="text-slate-400 hover:text-[#E62E04] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full rounded-full-keep text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162D4D] transition-colors text-[15px] font-semibold"
                >
                  <User className="h-5 w-5" />
                  <span className="hidden lg:inline">Ingresar</span>
                </Link>
              )}

              <Link
                href="/cotizaciones-b2b"
                className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full rounded-full-keep border border-slate-200 dark:border-blue-800/70 bg-slate-50 dark:bg-[#10213A] hover:border-[#E62E04] dark:hover:border-[#F5C542] text-[14px] font-bold text-slate-800 dark:text-slate-100 transition-colors"
              >
                <Building2 className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542]" />
                <span>Mayorista B2B</span>
              </Link>

              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={`Abrir carrito (${cartCount} productos)`}
                className="relative h-10 px-3 rounded-full rounded-full-keep flex items-center gap-1.5 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-[#162D4D] transition-colors cursor-pointer"
              >
                <ShoppingCart className="h-5 w-5" />
                <span className="hidden lg:inline text-[15px] font-bold">Carrito</span>
                <span className="h-5 min-w-[20px] px-1 rounded-full rounded-full-keep bg-[#E62E04] text-white text-[11px] font-black flex items-center justify-center">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Row 2: Category Pill Bar */}
          <div className="flex items-center gap-2.5">
            <nav className="flex items-center gap-2.5 overflow-x-auto scrollbar-hide pb-0.5 min-w-0 flex-1">
              <Link
                href="/ofertas"
                className="h-9 px-3 rounded-full rounded-full-keep inline-flex items-center gap-1 text-[14px] font-black text-[#E62E04] dark:text-[#FF7A59] hover:bg-[#FFEBE6] dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0"
              >
                <Flame className="h-4 w-4" /> Súper Ofertas
              </Link>
              <Link
                href="/#mk-choice"
                className="h-9 px-3 rounded-full rounded-full-keep inline-flex items-center gap-1 text-[14px] font-bold text-amber-700 dark:text-[#F5C542] hover:bg-amber-50 dark:hover:bg-[#10213A] transition-colors whitespace-nowrap shrink-0"
              >
                <Flame className="h-4 w-4" /> Selección Llama
              </Link>
              <Link
                href="/cotizaciones-b2b"
                className="h-9 px-3 rounded-full rounded-full-keep inline-flex items-center gap-1 text-[14px] font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#162D4D] transition-colors whitespace-nowrap shrink-0"
              >
                Mayorista B2B
              </Link>

              <span className="h-4 w-px bg-slate-200 dark:bg-blue-900/60 shrink-0" aria-hidden />

              {superCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categoria/${cat.slug}`}
                  className="h-9 px-2.5 rounded-full rounded-full-keep inline-flex items-center text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:bg-slate-50 dark:hover:bg-[#10213A] transition-colors whitespace-nowrap shrink-0"
                >
                  {cat.name.split("&")[0].trim()}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Full-width Mega Menu (outside overflow-x-auto to prevent clipping) */}
        {showMega && (
          <div className="absolute left-0 right-0 top-full z-50 bg-white text-slate-900 dark:bg-[#0C1A2E] dark:text-white shadow-2xl border-t-2 border-[#E62E04] dark:border-[#F5C542] border-b border-slate-200 dark:border-blue-900/60">
            <div className="container px-4 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-h-[70vh] overflow-y-auto">
              {superCategories.map((cat) => {
                const Icon = SUPER_ICON_MAP[cat.icon];
                return (
                  <div key={cat.id} className="space-y-2">
                    <Link
                      href={`/categoria/${cat.slug}`}
                      onClick={() => setShowMega(false)}
                      className="font-bold text-[15px] flex items-center gap-2 border-b border-slate-200 dark:border-blue-900/50 pb-2 text-slate-900 dark:text-white hover:text-[#E62E04] dark:hover:text-[#F5C542] transition-colors"
                    >
                      <span
                        className={`h-7 w-7 rounded-full rounded-full-keep flex items-center justify-center shrink-0 ${cat.color}`}
                      >
                        {Icon && <Icon className="h-3.5 w-3.5 text-white" />}
                      </span>
                      <span className="leading-tight">{cat.name}</span>
                    </Link>
                    <ul className="space-y-1">
                      {cat.subcategories.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            href={`/categoria/${cat.slug}`}
                            onClick={() => setShowMega(false)}
                            className="text-[14px] text-slate-600 dark:text-slate-300 hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline flex justify-between gap-2"
                          >
                            <span>{sub.name}</span>
                            <span className="text-[12px] text-slate-400 shrink-0">({sub.count})</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <div className="bg-slate-50 dark:bg-[#0B172A] border-t border-slate-200 dark:border-blue-900/60 px-4 py-3">
              <div className="container flex flex-wrap items-center justify-between gap-3">
                <span className="text-[14px] font-bold text-slate-700 dark:text-slate-200">
                  ¿Eres empresa? Obtén precios mayoristas y facturación directa.
                </span>
                <Link
                  href="/cotizaciones-b2b"
                  onClick={() => setShowMega(false)}
                  className="bg-[#E62E04] hover:bg-[#C92603] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] px-4 py-1.5 rounded-full rounded-full-keep text-[14px] font-bold transition-colors"
                >
                  Solicitar Cuenta B2B
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
