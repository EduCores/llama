"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  HELP_CENTER_CATEGORIES,
  HELP_CENTER_FAQS,
  type FaqCategory,
} from "@/lib/help-center-data";
import { cn } from "@/lib/utils";

export function HelpCenterFaq() {
  const [category, setCategory] = useState<FaqCategory>("Todas");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(HELP_CENTER_FAQS[0]?.id ?? null);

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

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-4 md:p-5 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en preguntas frecuentes (ej. envío gratis, SEC, factura)..."
            aria-label="Buscar preguntas frecuentes"
            className="pl-9 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {HELP_CENTER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#163A6B] text-white border-[#163A6B] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#F5C542]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#EBF2FA] dark:bg-[#10213A] dark:text-slate-200 dark:border-blue-800/70 dark:hover:bg-[#162D4D]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-8 text-center">
          <p className="font-bold text-slate-800 dark:text-slate-100">
            No encontramos preguntas para &quot;{query}&quot;
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Prueba con otra palabra clave o escríbenos directo por WhatsApp.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 p-4 md:p-5 text-left hover:bg-slate-50 dark:hover:bg-[#10213A] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70">
                      {item.category}
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white leading-snug">
                      {item.question}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 shrink-0 text-[#1E4E8C] dark:text-[#F5C542] transition-transform duration-200",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 md:px-5 pb-5 pt-0 border-t border-slate-100 dark:border-blue-900/50">
                    <p className="pt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
