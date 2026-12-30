"use client";
import { useState } from "react";
import Link from "next/link";
import { products } from "@/lib/mock-data";
import { ProductCard } from "./ProductCard";
import { Stagger, StaggerItem } from "@/components/ui/reveal";

type Tab = "destacados" | "nuevos" | "populares";

export function ProductGrid() {
  const [tab, setTab] = useState<Tab>("destacados");

  const filtered = (() => {
    if (tab === "nuevos") {
      return products
        .filter((p) => p.isNew || p.id === "p005" || p.id === "p013")
        .slice(0, 8);
    }
    if (tab === "populares") {
      return products.filter((p) => p.isBestSeller).slice(0, 8);
    }
    return products.filter((p) => p.isFeatured).slice(0, 12);
  })();

  const tabs: { id: Tab; label: string }[] = [
    { id: "destacados", label: "Destacados" },
    { id: "nuevos", label: "Nuevos" },
    { id: "populares", label: "Más Populares" },
  ];

  return (
    <section id="mas-vendidos" className="container px-4 max-w-full overflow-hidden">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 overflow-hidden shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-[22px] font-black text-slate-900">
            Productos Destacados
          </h2>
          <div className="flex bg-slate-100 p-1 rounded-full rounded-full-keep">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-1.5 rounded-full rounded-full-keep text-sm font-bold transition cursor-pointer ${
                  tab === t.id
                    ? "bg-[#E62E04] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <Stagger key={tab} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {filtered.map((p) => (
            <StaggerItem key={p.id}>
              <ProductCard product={p} showOriginalPrice />
            </StaggerItem>
          ))}
        </Stagger>

        <div className="text-center mt-6">
          <Link
            href="/busqueda"
            className="inline-flex items-center justify-center rounded-full rounded-full-keep border border-slate-200 bg-white hover:border-[#E62E04] hover:text-[#E62E04] px-8 h-10 text-sm font-bold text-slate-800 transition-colors"
          >
            Ver más productos
          </Link>
        </div>
      </div>
    </section>
  );
}
