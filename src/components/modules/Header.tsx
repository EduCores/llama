"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { superCategories, products } from "@/lib/mock-data";
import { useCart } from "@/store/cart";
import { useAgent } from "@/store/agent";
import { useIsMounted } from "@/hooks/use-is-mounted";
import Image from "next/image";
import { formatCLP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Bot,
  ShoppingCart,
  User,
  Menu,
  X,
  MapPin,
  Phone,
  FileText,
  MessageCircle,
  ChevronDown,
  Star,
  Flame,
  Award,
  Package,
  Grid3X3,
  Sun,
  Moon,
  Truck,
  ShieldCheck,
  Mail,
  Clock,
  Smartphone,
  Lightbulb,
  Wrench,
  Gauge,
  FlaskConical,
  Zap,
  BatteryCharging,
  Cpu,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { useSession, signOut } from "next-auth/react";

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

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none notranslate" translate="no">
      <Image
        src="/logo1.png"
        alt="Llama Import"
        width={44}
        height={44}
        priority
        className={`${compact ? "h-9 w-9 md:h-10 md:w-10" : "h-10 w-10 md:h-11 md:w-11"} rounded-none object-contain llama-logo-badge`}
      />
      <span className="flex flex-col leading-none">
        <span className={`${compact ? "text-[20px] md:text-[22px]" : "text-[21px] md:text-[24px]"} font-black tracking-tight`}>
          <span className="text-[#163A6B] dark:text-white">LLAMA</span>{" "}
          <span className="text-[#B47B08] dark:text-[#F5C542]">IMPORT</span>
        </span>
        {!compact && (
          <span className="hidden md:block text-[9px] font-semibold tracking-widest text-slate-500 dark:text-slate-400 mt-0.5">
            LLAMA CHILE · MAYORISTA
          </span>
        )}
      </span>
    </span>
  );
}

export function Header() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [showMega, setShowMega] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const mounted = useIsMounted();
  const { setOpen, count } = useCart();
  const setAgentOpen = useAgent((s) => s.setOpen);
  const cartCount = count();
  const [cartBurst, setCartBurst] = useState(0);
  const prevCartRef = useRef(0);
  useEffect(() => {
    if (!mounted) return;
    if (cartCount > prevCartRef.current) {
      setCartBurst((k) => k + 1);
      const t = setTimeout(() => setCartBurst(0), 900);
      return () => clearTimeout(t);
    }
    prevCartRef.current = cartCount;
  }, [cartCount, mounted]);
  useEffect(() => {
    prevCartRef.current = cartCount;
  }, [mounted, cartCount]);

  const { resolvedTheme, setTheme } = useTheme();
  const isDark = mounted ? resolvedTheme === "dark" : false;
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  const { data: session } = useSession();

  const filteredProducts = useMemo(() => {
    if (!search) return [];
    const q = search.toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)).slice(0, 6);
  }, [search]);

  const router = useRouter();
  const goToSearch = () => {
    const q = search.trim();
    if (!q) return;
    setShowAutocomplete(false);
    router.push(`/busqueda?q=${encodeURIComponent(q)}`);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value);
    setShowAutocomplete(false);
    const category = superCategories.find((c) => c.name === value);
    if (category) {
      router.push(`/categoria/${category.slug}`);
    } else {
      const q = search.trim();
      router.push(q ? `/busqueda?q=${encodeURIComponent(q)}` : "/busqueda");
    }
  };

  const megaCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openMega = () => {
    if (megaCloseTimer.current) {
      clearTimeout(megaCloseTimer.current);
      megaCloseTimer.current = null;
    }
    setShowMega(true);
  };
  const closeMega = () => {
    megaCloseTimer.current = setTimeout(() => setShowMega(false), 300);
  };
  useEffect(() => {
    return () => {
      if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current);
    };
  }, []);

  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > 180);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* STICKY HEADER - solo LOGO + BUSCADOR + TEMA + CARRITO */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur text-slate-900 border-b border-slate-200 shadow-sm dark:bg-[#0E1E36]/95 dark:text-white dark:border-blue-900/50"
          >
            <div className="container flex h-[60px] items-center gap-2 md:gap-4 px-4 relative">
              <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Llama Import - Inicio">
                <BrandLogo compact />
              </Link>
              <div className="hidden md:block flex-1 max-w-3xl mx-2 md:mx-4">
                <div className="flex">
                  <Input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setShowAutocomplete(true);
                    }}
                    onFocus={() => setShowAutocomplete(true)}
                    onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
                    onKeyDown={(e) => e.key === "Enter" && goToSearch()}
                    placeholder="Buscar herramientas, LED, instrumentos..."
                    className="h-10 rounded-l-md rounded-r-none bg-white text-slate-900 border border-slate-300 placeholder:text-slate-500 dark:bg-[#0B172A] dark:text-white dark:border-blue-800/70 dark:placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#1E4E8C] dark:focus-visible:ring-[#F5C542] text-sm flex-1"
                  />
                  <Button
                    aria-label="Agente IA Llama Import"
                    onClick={() => (search.trim() ? goToSearch() : setAgentOpen(true))}
                    className="h-10 rounded-l-none rounded-r-md bg-[#F5C542] hover:bg-[#E5AF1E] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-[#0B172A] dark:text-[#0B172A] px-4 border border-l-0 border-slate-300 dark:border-blue-800/70"
                  >
                    <Bot className="h-5 w-5" />
                  </Button>
                </div>
                {showAutocomplete && filteredProducts.length > 0 && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-[95vw] max-w-[760px] bg-white text-slate-900 dark:bg-[#10213A] dark:text-white rounded-md shadow-2xl border border-slate-200 dark:border-blue-900/60 z-50 max-h-[420px] overflow-auto mt-2">
                    {filteredProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/producto/${p.id}`}
                        className="flex items-center gap-3 p-3 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] border-b last:border-0 border-slate-100 dark:border-blue-900/50"
                        onClick={() => setShowAutocomplete(false)}
                      >
                        <Image src={p.images[0]} alt={p.name} width={40} height={40} className="h-10 w-10 object-cover rounded border border-slate-200 dark:border-blue-800/60" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{p.brand} • {p.sku}</div>
                        </div>
                        <div className="text-sm font-bold text-[#163A6B] dark:text-[#F5C542]">{formatCLP(p.price)}</div>
                      </Link>
                    ))}
                    {search.trim() && (
                      <Link
                        href={`/busqueda?q=${encodeURIComponent(search.trim())}`}
                        onClick={() => setShowAutocomplete(false)}
                        className="block p-2.5 text-center text-xs font-semibold text-[#1E4E8C] dark:text-[#F5C542] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D]"
                      >
                        Ver todos los resultados para &quot;{search.trim()}&quot;
                      </Link>
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={toggleTheme}
                aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                className="ml-auto md:ml-0 p-2 rounded-md text-slate-700 hover:bg-[#EBF2FA] dark:text-[#F5C542] dark:hover:bg-white/10 transition-colors shrink-0"
              >
                {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <button
                onClick={() => setOpen(true)}
                className="relative flex items-center gap-1 p-1.5 rounded-sm group hover:text-[#1E4E8C] dark:hover:text-[#F5C542] transition-colors shrink-0"
                aria-label={`Carrito con ${mounted ? cartCount : 0} productos`}
              >
                <div className="relative">
                  <ShoppingCart className="h-7 w-7 transition-colors" />
                  {mounted && cartCount > 0 && (
                    <motion.span
                      key={`sticky-badge-${cartBurst}-${cartCount}`}
                      initial={{ scale: 0.9 }}
                      animate={{ scale: cartBurst ? [1, 1.28, 1] : 1, rotate: cartBurst ? [0, -10, 10, 0] : 0 }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                      className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] ring-2 ring-[#163A6B] dark:ring-[#0E1E36] text-[11px] font-extrabold shadow-md flex items-center justify-center leading-none"
                      aria-hidden
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </motion.span>
                  )}
                </div>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="w-full">
        {/* TOPBAR */}
        <div className="bg-[#163A6B] text-white dark:bg-[#0B192E] dark:text-slate-200 dark:border-b dark:border-blue-900/50 text-xs md:text-[13px] block">
          <div className="container flex h-8 items-center justify-between px-4">
            <div className="flex items-center gap-4">
              <span className="hidden lg:flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#F5C542]" />
                Enviar a <strong>Chile</strong> • CLP $
              </span>
              <span className="hidden lg:inline text-white/30">|</span>
              <Link href="/cotizacion" className="flex items-center gap-1.5 hover:text-[#F5C542] transition-colors">
                <FileText className="h-3.5 w-3.5" /> Cotizaciones B2B
              </Link>
            </div>
            <div className="flex items-center gap-2 lg:gap-3">
              <Link href="/#b2b" className="flex items-center gap-1.5 hover:text-[#F5C542] transition-colors">
                <Package className="h-3.5 w-3.5" /> Venta Mayorista
              </Link>
              <motion.a
                href="mailto:ventas@llamaimport.cl"
                whileHover={{ scale: 1.05 }}
                className="hidden xl:flex items-center gap-1.5 hover:text-[#F5C542] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" /> ventas@llamaimport.cl
              </motion.a>
              <a href="tel:+56223456789" className="hidden lg:flex items-center gap-1.5 hover:text-[#F5C542] transition-colors">
                <Phone className="h-3.5 w-3.5" /> 22 345 6789
              </a>
              <a
                href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20hacer%20una%20consulta"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:flex items-center gap-1.5 bg-[#25D366] px-2 py-0.5 rounded-full text-white font-medium hover:bg-[#128C7E] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" /> +56 9 3747 9835
              </a>
              <a
                href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20hacer%20una%20consulta"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:flex items-center gap-1.5 bg-[#128C7E] px-2 py-0.5 rounded-full text-white font-medium hover:bg-[#075E54] transition-colors"
              >
                <Smartphone className="h-3.5 w-3.5" /> +56 9 3747 9835
              </a>
              <span className="hidden 2xl:flex items-center gap-1.5 text-slate-300">
                <Clock className="h-3.5 w-3.5" /> Lun-Jue 10-18h | Vie 10-16h
              </span>
              <button
                onClick={toggleTheme}
                aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                title={isDark ? "Modo claro" : "Modo oscuro"}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-white/15 rounded transition-colors text-[#F5C542]"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* MAIN HEADER */}
        <div className="bg-white/95 backdrop-blur text-slate-900 border-b border-slate-200 shadow-sm dark:bg-[#0E1E36]/95 dark:text-white dark:border-blue-900/50 transition-colors">
          <div className="container flex h-[62px] md:h-[68px] items-center gap-2 md:gap-4 px-4 relative">
            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 -ml-2 text-slate-800 dark:text-white"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              aria-label="Menú"
            >
              {showMobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            {/* LOGO OFICIAL */}
            <Link href="/" className="flex items-center gap-2 shrink-0 notranslate" aria-label="Llama Import - Inicio" translate="no">
              <BrandLogo />
            </Link>

            {/* DELIVER TO */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs shrink-0 bg-[#EBF2FA] text-[#163A6B] hover:bg-[#DCE7F5] dark:bg-[#162D4D] dark:text-white dark:hover:bg-[#1E3A63] px-2.5 py-1.5 rounded-md cursor-pointer transition-colors">
              <MapPin className="h-3.5 w-3.5 text-[#1E4E8C] dark:text-[#F5C542]" />
              <span className="leading-none">
                <span className="text-slate-600 dark:text-slate-300 hidden sm:inline">A todo </span>
                <span className="font-bold">Chile</span>
              </span>
            </div>

            {/* MEGA SEARCHBAR - desktop */}
            <div className="llama-mega-search hidden lg:flex flex-1 max-w-4xl mx-2 md:mx-4">
              <div className="relative hidden md:flex items-center shrink-0 bg-slate-100 text-slate-800 border border-r-0 border-slate-300 dark:bg-[#162D4D] dark:text-slate-100 dark:border-blue-800/70 text-xs rounded-l-md cursor-pointer hover:bg-slate-200 dark:hover:bg-[#1E3A63] focus-within:ring-2 focus-within:ring-[#1E4E8C] dark:focus-within:ring-[#F5C542] transition-colors">
                <span className="pointer-events-none inline-flex items-center gap-1 pl-2.5 pr-1.5 py-2 font-medium whitespace-nowrap max-w-[130px]">
                  <span className="truncate">{categoryFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-300" aria-hidden />
                </span>
                <select
                  value={categoryFilter}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                  aria-label="Categoría"
                >
                  <option value="Todas" className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100">Todas</option>
                  {superCategories.map((c) => (
                    <option key={c.id} value={c.name} className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowAutocomplete(true);
                  }}
                  onFocus={() => setShowAutocomplete(true)}
                  onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
                  onKeyDown={(e) => e.key === "Enter" && goToSearch()}
                  placeholder="Buscar herramientas, LED, instrumentos..."
                  className="h-10 rounded-none bg-white text-slate-900 border border-slate-300 placeholder:text-slate-500 dark:bg-[#0B172A] dark:text-white dark:border-blue-800/70 dark:placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#1E4E8C] dark:focus-visible:ring-[#F5C542] text-sm"
                />
                {showAutocomplete && filteredProducts.length > 0 && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-[95vw] max-w-[760px] bg-white text-slate-900 dark:bg-[#10213A] dark:text-white rounded-md shadow-2xl border border-slate-200 dark:border-blue-900/60 z-50 max-h-[420px] overflow-auto">
                    {filteredProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/producto/${p.id}`}
                        className="flex items-center gap-3 p-3 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] border-b last:border-0 border-slate-100 dark:border-blue-900/50"
                        onClick={() => setShowAutocomplete(false)}
                      >
                        <Image src={p.images[0]} alt={p.name} width={40} height={40} className="h-10 w-10 object-cover rounded border border-slate-200 dark:border-blue-800/60" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{p.brand} • {p.sku}</div>
                        </div>
                        <div className="text-sm font-bold text-[#163A6B] dark:text-[#F5C542]">{formatCLP(p.price)}</div>
                      </Link>
                    ))}
                    <div className="p-2 text-center border-t border-slate-200 dark:border-blue-900/50">
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">{filteredProducts.length} resultados</span>
                      <Link
                        href={`/busqueda?q=${encodeURIComponent(search.trim())}`}
                        onClick={() => setShowAutocomplete(false)}
                        className="text-xs font-semibold text-[#1E4E8C] dark:text-[#F5C542] hover:underline"
                      >
                        Ver todos los resultados para &quot;{search.trim()}&quot;
                      </Link>
                    </div>
                  </div>
                )}
              </div>
              <Button
                aria-label="Agente IA Llama Import"
                onClick={() => (search.trim() ? goToSearch() : setAgentOpen(true))}
                className="h-10 rounded-l-none rounded-r-md bg-[#F5C542] hover:bg-[#E5AF1E] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-[#0B172A] dark:text-[#0B172A] px-4 md:px-5 border border-l-0 border-slate-300 dark:border-blue-800/70"
              >
                <Bot className="h-5 w-5" />
              </Button>
            </div>

            {/* RIGHT ACTIONS */}
            <div className="flex items-center gap-1 md:gap-2 shrink-0 ml-auto lg:ml-0">
              {session?.user ? (
                <div className="hidden md:flex flex-col leading-tight p-1.5 rounded-sm">
                  <span className="text-xs text-slate-500 dark:text-slate-300">
                    Hola, {(session.user as unknown as { name?: string }).name || session.user.email}
                  </span>
                  <span className="text-sm font-bold flex items-center gap-1">
                    Cuenta {(session.user as unknown as { role?: string }).role === "B2B" ? "Empresa" : ""}{" "}
                    <button onClick={() => signOut()} className="ml-1 text-xs font-normal underline hover:text-[#1E4E8C] dark:hover:text-[#F5C542]">
                      Salir
                    </button>
                  </span>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="hidden md:flex flex-col leading-tight p-1.5 rounded-sm group hover:text-[#1E4E8C] dark:hover:text-[#F5C542] transition-colors"
                >
                  <span className="text-xs text-slate-500 dark:text-slate-300 group-hover:text-[#1E4E8C] dark:group-hover:text-[#F5C542] transition-colors">
                    Hola, identifícate
                  </span>
                  <span className="text-sm font-bold flex items-center gap-1">
                    Cuenta y Listas <ChevronDown className="h-3 w-3" />
                  </span>
                </Link>
              )}
              <Link
                href="#"
                className="hidden md:flex flex-col leading-tight p-1.5 rounded-sm group hover:text-[#1E4E8C] dark:hover:text-[#F5C542] transition-colors"
              >
                <span className="text-xs text-slate-500 dark:text-slate-300 group-hover:text-[#1E4E8C] dark:group-hover:text-[#F5C542] transition-colors">
                  Devoluciones
                </span>
                <span className="text-sm font-bold">y Pedidos</span>
              </Link>

              <button
                onClick={() => setOpen(true)}
                className="relative flex items-end gap-1 p-1.5 rounded-sm group hover:text-[#1E4E8C] dark:hover:text-[#F5C542] transition-colors"
                aria-label={`Carrito con ${mounted ? cartCount : 0} productos`}
              >
                <div className="relative">
                  <ShoppingCart className="h-7 w-7 md:h-7 md:w-7 transition-colors" />
                  {mounted && cartCount > 0 && (
                    <motion.span
                      key={`badge-${cartBurst}-${cartCount}`}
                      initial={{ scale: 0.9 }}
                      animate={{ scale: cartBurst ? [1, 1.28, 1] : 1, rotate: cartBurst ? [0, -10, 10, 0] : 0 }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                      className="absolute -top-2 -right-2 min-w-[24px] h-[24px] px-1 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] ring-2 ring-[#163A6B] dark:ring-[#0E1E36] text-[12px] font-extrabold shadow-md flex items-center justify-center leading-none"
                      aria-hidden
                    >
                      <motion.span
                        key={cartCount}
                        initial={{ scale: 0.3 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 600, damping: 14 }}
                      >
                        {cartCount > 99 ? "99+" : cartCount}
                      </motion.span>
                      <AnimatePresence>
                        {cartBurst > 0 &&
                          Array.from({ length: 6 }).map((_, i) => {
                            const angle = (i * 60 * Math.PI) / 180;
                            const dist = 20 + (i % 2) * 6;
                            return (
                              <motion.span
                                key={`${cartBurst}-${i}`}
                                initial={{ x: 0, y: 0, opacity: 1, scale: 0.9 }}
                                animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0, scale: 0.2 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.65, ease: "easeOut", delay: i * 0.03 }}
                                className="absolute left-1/2 top-1/2 -ml-1 -mt-1 pointer-events-none h-2 w-2 rounded-full rounded-full-keep bg-[#F5C542] shadow-sm"
                              />
                            );
                          })}
                      </AnimatePresence>
                    </motion.span>
                  )}
                </div>
                <span className="hidden md:inline text-sm font-bold mb-1">Carrito</span>
              </button>

              <Link href="/login" className="md:hidden p-2 text-slate-800 dark:text-white" aria-label="Mi cuenta">
                <User className="h-6 w-6" />
              </Link>
            </div>
          </div>

          {/* SEARCH ROW MOBILE/TABLET */}
          <div className="lg:hidden container pb-3 px-4 relative">
            <div className="flex">
              <div className="relative flex items-center shrink-0 bg-slate-100 text-slate-800 border border-r-0 border-slate-300 dark:bg-[#162D4D] dark:text-slate-100 dark:border-blue-800/70 text-xs rounded-l-md focus-within:ring-2 focus-within:ring-[#1E4E8C] dark:focus-within:ring-[#F5C542]">
                <span className="pointer-events-none inline-flex items-center gap-1 pl-2.5 pr-1.5 py-2 font-medium whitespace-nowrap max-w-[110px]">
                  <span className="truncate">{categoryFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-300" aria-hidden />
                </span>
                <select
                  value={categoryFilter}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                  aria-label="Categoría"
                >
                  <option value="Todas" className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100">Todas</option>
                  {superCategories.map((c) => (
                    <option key={c.id} value={c.name} className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowAutocomplete(true);
                  }}
                  onFocus={() => setShowAutocomplete(true)}
                  onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
                  onKeyDown={(e) => e.key === "Enter" && goToSearch()}
                  placeholder="Buscar productos..."
                  className="h-10 rounded-none bg-white text-slate-900 border border-slate-300 placeholder:text-slate-500 dark:bg-[#0B172A] dark:text-white dark:border-blue-800/70 dark:placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#1E4E8C] dark:focus-visible:ring-[#F5C542] text-sm"
                />
                {showAutocomplete && filteredProducts.length > 0 && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-[92vw] max-w-[760px] bg-white text-slate-900 dark:bg-[#10213A] dark:text-white rounded-md shadow-2xl border border-slate-200 dark:border-blue-900/60 z-50 max-h-[420px] overflow-auto">
                    {filteredProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/producto/${p.id}`}
                        className="flex items-center gap-3 p-3 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] border-b last:border-0 border-slate-100 dark:border-blue-900/50"
                        onClick={() => setShowAutocomplete(false)}
                      >
                        <Image src={p.images[0]} alt={p.name} width={40} height={40} className="h-10 w-10 object-cover rounded border border-slate-200 dark:border-blue-800/60" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{p.brand} • {p.sku}</div>
                        </div>
                        <div className="text-sm font-bold text-[#163A6B] dark:text-[#F5C542]">{formatCLP(p.price)}</div>
                      </Link>
                    ))}
                    {search.trim() && (
                      <Link
                        href={`/busqueda?q=${encodeURIComponent(search.trim())}`}
                        onClick={() => setShowAutocomplete(false)}
                        className="block p-2.5 text-center text-xs font-semibold text-[#1E4E8C] dark:text-[#F5C542] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] border-t border-slate-200 dark:border-blue-900/50"
                      >
                        Ver todos los resultados para &quot;{search.trim()}&quot;
                      </Link>
                    )}
                  </div>
                )}
              </div>
              <Button
                aria-label="Agente IA Llama Import"
                onClick={() => (search.trim() ? goToSearch() : setAgentOpen(true))}
                className="h-10 rounded-l-none rounded-r-md bg-[#F5C542] hover:bg-[#E5AF1E] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-[#0B172A] dark:text-[#0B172A] px-4 border border-l-0 border-slate-300 dark:border-blue-800/70"
              >
                <Bot className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* CATEGORY BAR */}
        <div
          className="bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] text-white border-b border-white/15 dark:bg-none dark:bg-[#13294B] dark:text-slate-100 dark:border-blue-900/50 text-sm hidden md:block transition-colors"
          onMouseLeave={closeMega}
        >
          <div className="container flex items-center gap-1 llama-category-bar">
            <button
              onMouseEnter={openMega}
              onFocus={openMega}
              onClick={() => setShowMega(!showMega)}
              onKeyDown={(e) => e.key === "Escape" && setShowMega(false)}
              className="flex items-center gap-2 font-bold text-white hover:text-[#F5C542] transition-colors px-2 py-1 rounded-sm h-8"
              aria-expanded={showMega}
              aria-haspopup="true"
            >
              <Menu className="h-7 w-7" /> Todas las categorías
            </button>

            <nav className="flex items-center gap-1 ml-2 font-semibold">
              <Link href="/#flash-sale" className="flex items-center gap-1.5 px-3 py-1 font-semibold hover:text-[#F5C542] transition-colors rounded-sm">
                <Flame className="h-5 w-5 text-[#F5C542]" /> Ofertas Relámpago
              </Link>
              <Link href="/#mas-vendidos" className="flex items-center gap-1.5 px-3 py-1 font-semibold hover:text-[#F5C542] transition-colors rounded-sm">
                <Star className="h-5 w-5 text-[#F5C542]" /> Más Vendidos
              </Link>
              <Link href="/#b2b" className="flex items-center gap-1.5 px-3 py-1 font-semibold hover:text-[#F5C542] transition-colors rounded-sm">
                <Award className="h-5 w-5 text-sky-300 dark:text-[#60A5FA]" /> Venta Mayorista / B2B
              </Link>
              <Link href="#" className="flex items-center gap-1.5 px-3 py-1 font-semibold hover:text-[#F5C542] transition-colors rounded-sm">
                <MessageCircle className="h-5 w-5 text-emerald-300 dark:text-emerald-400" /> Servicio al Cliente
              </Link>
              <Link href="/cotizacion" className="flex items-center gap-1.5 px-3 py-1 font-semibold hover:text-[#F5C542] transition-colors rounded-sm hidden xl:inline-flex">
                <FileText className="h-5 w-5 text-sky-300 dark:text-sky-400" /> Cotizador Express
              </Link>
            </nav>

            <div className="ml-auto hidden lg:flex items-center gap-2 text-xs font-bold bg-white/15 text-white border border-white/25 dark:bg-[#1B3763] dark:text-slate-100 dark:border-blue-800/50 px-3 py-1.5 rounded-sm">
              <span className="flex items-center gap-1">
                <Truck className="h-4 w-4 text-emerald-300 dark:text-emerald-400" /> Envíos a todo Chile
              </span>
              <span className="opacity-50">|</span>
              <span className="flex items-center gap-1">
                <Zap className="h-4 w-4 text-[#F5C542]" /> Despacho 24h RM
              </span>
            </div>
          </div>

          {/* MEGA MENU */}
          <AnimatePresence>
            {showMega && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="absolute left-0 right-0 bg-white text-slate-900 dark:bg-[#10213A] dark:text-white shadow-2xl border-t-4 border-[#1E4E8C] dark:border-[#F5C542] z-40"
              >
                <div className="container py-6 grid grid-cols-4 gap-6 max-h-[70vh] overflow-auto">
                  {superCategories.map((cat) => {
                    const Icon = SUPER_ICON_MAP[cat.icon];
                    return (
                      <div key={cat.id} className="space-y-2">
                        <h3 className="font-bold text-sm flex items-center gap-2 border-b border-slate-200 dark:border-blue-900/50 pb-2">
                          <span className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${cat.color}`}>
                            {Icon && <Icon className="h-3.5 w-3.5 text-white" />}
                          </span>
                          {cat.name}
                        </h3>
                        <ul className="space-y-1">
                          {cat.subcategories.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={`/categoria/${cat.slug}`}
                                className="text-xs text-slate-600 dark:text-slate-300 hover:text-[#1E4E8C] dark:hover:text-[#F5C542] hover:underline flex justify-between"
                              >
                                <span>{sub.name}</span>
                                <span className="text-slate-400">({sub.count})</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
                <div className="bg-[#F4F7FB] dark:bg-[#0B192E] border-t border-slate-200 dark:border-blue-900/50 px-6 py-3 flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-200 font-bold">
                    ¿Eres empresa? Obtén precios mayoristas y facturación directa.
                  </span>
                  <Link
                    href="/#b2b"
                    className="bg-[#1E4E8C] hover:bg-[#163A6B] text-white dark:bg-[#F5C542] dark:text-[#0B172A] dark:hover:bg-[#E5AF1E] px-4 py-1.5 rounded font-bold transition-colors"
                  >
                    Solicitar Cuenta B2B
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* MOBILE MENU */}
        {showMobileMenu && (
          <div className="md:hidden bg-white text-slate-900 dark:bg-[#10213A] dark:text-white absolute inset-x-0 top-[10vh] shadow-2xl border-b border-slate-200 dark:border-blue-900/50 z-50 max-h-[80vh] overflow-auto">
            <div className="p-4 pb-10 space-y-4">
              <div className="bg-[#163A6B] dark:bg-[#0B192E] text-white -m-4 p-4 mb-4 flex items-center gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                    <User className="h-5 w-5" />
                  </div>
                  {session?.user ? (
                    <div>
                      <div className="font-bold text-sm">{(session.user as unknown as { name?: string }).name || session.user.email}</div>
                      <div className="text-xs text-slate-200">
                        ir a mi cuenta •{" "}
                        <button onClick={() => signOut()} className="underline">
                          Salir
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold text-sm">Hola, Usuario</div>
                      <Link href="/login" onClick={() => setShowMobileMenu(false)} className="text-xs text-[#F5C542] underline">
                        ir a mi cuenta
                      </Link>
                    </div>
                  )}
                </div>
                <h4 className="ml-auto font-bold text-sm flex items-center gap-2">
                  <Grid3X3 className="h-4 w-4" /> Categorías
                </h4>
              </div>
              <div>
                <div className="grid grid-cols-2 gap-2">
                  {superCategories.map((c) => {
                    const Icon = SUPER_ICON_MAP[c.icon];
                    return (
                      <Link
                        key={c.id}
                        href={`/categoria/${c.slug}`}
                        onClick={() => setShowMobileMenu(false)}
                        className="flex items-center gap-2 rounded p-2 text-[1rem] font-medium text-slate-900 dark:text-white hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D]"
                      >
                        <span className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${c.color}`}>
                          {Icon && <Icon className="h-4 w-4 text-white" />}
                        </span>
                        <span>{c.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-3 text-base border-t border-slate-200 dark:border-blue-900/50 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a href="mailto:ventas@llamaimport.cl" className="flex items-center gap-3 py-1">
                    <Mail className="h-5 w-5 text-[#1E4E8C] dark:text-[#F5C542]" /> ventas@llamaimport.cl
                  </a>
                  <a href="tel:+56223456789" className="flex items-center gap-3 py-1">
                    <Phone className="h-5 w-5 text-[#1E4E8C] dark:text-[#F5C542]" /> 22 345 6789
                  </a>
                  <a href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20hacer%20una%20consulta" className="flex items-center gap-3 py-1">
                    <Smartphone className="h-5 w-5 text-[#1E4E8C] dark:text-[#F5C542]" /> +56 9 3747 9835
                  </a>
                </div>
                <div className="flex items-center gap-2 py-2 text-xs bg-[#EBF2FA] dark:bg-[#162D4D] rounded-lg px-3 border border-slate-200 dark:border-blue-900/50">
                  <Clock className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542]" /> Lun-Jue 10:00-18:00h | Vie 10:00-16:00h
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
