"use client";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { LayoutGrid, Store, Minimize2 } from "lucide-react";
import { useLayoutMode, type LayoutMode } from "@/store/layout-mode";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { toast } from "@/store/toast";
import { cn } from "@/lib/utils";

export function LayoutSwitcher() {
  const mounted = useIsMounted();
  const { setTheme } = useTheme();
  const { mode, setMode } = useLayoutMode();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("layout");
    if (param === "marketplace") {
      setMode("marketplace");
      setTheme("light");
    } else if (param === "classic") {
      setMode("classic");
    }
  }, [setMode, setTheme]);

  const activeMode: LayoutMode = mounted ? mode : "marketplace";

  const handleSelect = (next: LayoutMode) => {
    if (next === activeMode) return;
    setMode(next);
    if (next === "marketplace") {
      setTheme("light");
    }
    toast(
      next === "marketplace" ? "Vista Marketplace activada" : "Vista Clásica activada",
      {
        variant: "info",
        description:
          next === "marketplace"
            ? "Diseño clean-room estilo marketplace"
            : "Diseño original Llama Import",
      }
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (collapsed) {
    return (
      <div data-layout-switcher="true" className="fixed bottom-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Abrir selector de vista"
          title="Cambiar vista (Clásico / Marketplace)"
          className="h-11 w-11 rounded-full rounded-full-keep shadow-2xl border border-slate-200 dark:border-blue-800/80 bg-white/95 dark:bg-[#0C1A2E]/95 backdrop-blur-md text-[#163A6B] dark:text-[#F5C542] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-layout-switcher="true"
      className="fixed bottom-4 left-4 z-50 rounded-full rounded-full-keep shadow-2xl border border-slate-200 dark:border-blue-800/80 bg-white/95 dark:bg-[#0C1A2E]/95 backdrop-blur-md px-2 py-1.5 flex items-center gap-1"
      role="group"
      aria-label="Selector de diseño"
    >
      <span className="hidden sm:inline-flex items-center gap-1 pl-2 pr-1 text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <LayoutGrid className="h-3.5 w-3.5" /> Vista:
      </span>
      <button
        type="button"
        aria-pressed={activeMode === "marketplace"}
        onClick={() => handleSelect("marketplace")}
        className={cn(
          "px-3 py-1.5 rounded-full rounded-full-keep text-[13px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap",
          activeMode === "marketplace"
            ? "bg-[#E62E04] text-white shadow-sm"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162D4D]"
        )}
      >
        <Store className="h-3.5 w-3.5" />
        <span>Marketplace</span>
      </button>
      <button
        type="button"
        aria-pressed={activeMode === "classic"}
        onClick={() => handleSelect("classic")}
        className={cn(
          "px-3 py-1.5 rounded-full rounded-full-keep text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap",
          activeMode === "classic"
            ? "bg-[#163A6B] text-white dark:bg-[#F5C542] dark:text-[#0B172A] shadow-sm"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162D4D]"
        )}
      >
        Clásico
      </button>
      <button
        type="button"
        onClick={() => setCollapsed(true)}
        aria-label="Minimizar selector de vista"
        title="Minimizar"
        className="h-7 w-7 rounded-full rounded-full-keep flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-[#162D4D] transition-colors cursor-pointer shrink-0"
      >
        <Minimize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
