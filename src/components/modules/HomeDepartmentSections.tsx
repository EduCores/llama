"use client";

import { useMemo, useState } from "react";
import { Flame, Sparkles, Star } from "lucide-react";
import { products, superCategories } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { MarketplaceProductCard } from "@/components/modules/MarketplaceProductCard";
import type { Product, SuperCategoryId } from "@/types";

interface DepartmentConfig {
  id: string;
  title: string;
  subtitle: string;
  categoryIds: SuperCategoryId[];
}

const DEPARTMENTS: DepartmentConfig[] = [
  {
    id: "dept-iluminacion-seguridad",
    title: "Iluminación & Seguridad",
    subtitle: "La mejor gama en LED, tubos especiales y control eléctrico",
    categoryIds: [
      "iluminacion-led-neon",
      "tubos-lamparas-especiales",
      "seguridad-control-electrico",
    ],
  },
  {
    id: "dept-herramientas-medicion",
    title: "Herramientas & Medición",
    subtitle: "Maquinarias, soldadura e instrumentos de precisión",
    categoryIds: [
      "herramientas-maquinarias",
      "fuentes-poder-soldadura",
      "instrumentos-medicion",
    ],
  },
  {
    id: "dept-baterias-electronica",
    title: "Baterías & Electrónica",
    subtitle: "Cargadores, power banks y componentes electrónicos",
    categoryIds: ["pilas-baterias-cargadores", "electronica-miscelaneos"],
  },
];

function pickRow(sorted: Product[], exclude: Set<string>, count = 5): Product[] {
  const row: Product[] = [];
  for (const p of sorted) {
    if (row.length >= count) break;
    if (!exclude.has(p.id) && !row.some((x) => x.id === p.id)) {
      row.push(p);
    }
  }
  if (row.length < count) {
    for (const p of sorted) {
      if (row.length >= count) break;
      if (!row.some((x) => x.id === p.id)) {
        row.push(p);
      }
    }
  }
  return row;
}

function DepartmentFeedSection({ dept }: { dept: DepartmentConfig }) {
  const [selectedCat, setSelectedCat] = useState<SuperCategoryId | "all">("all");

  const deptCategories = useMemo(
    () =>
      dept.categoryIds
        .map((id) => superCategories.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [dept.categoryIds]
  );

  const subsections = useMemo(() => {
    const allowed = new Set<SuperCategoryId>(dept.categoryIds);
    const pool = products.filter((p) =>
      selectedCat === "all" ? allowed.has(p.categoryId) : p.categoryId === selectedCat
    );

    const bestSorted = [...pool].sort((a, b) => b.soldCount - a.soldCount);
    const bestSellers = pickRow(bestSorted, new Set(), 5);
    const usedAfterBest = new Set(bestSellers.map((p) => p.id));

    const featuredSorted = [...pool].sort(
      (a, b) =>
        Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
        b.rating - a.rating ||
        (b.discount ?? 0) - (a.discount ?? 0)
    );
    const featured = pickRow(featuredSorted, usedAfterBest, 5);
    const usedAfterFeatured = new Set([
      ...Array.from(usedAfterBest),
      ...featured.map((p) => p.id),
    ]);

    const suggestedSorted = [...pool].sort(
      (a, b) =>
        (b.discount ?? 0) - (a.discount ?? 0) ||
        Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) ||
        b.reviewCount - a.reviewCount
    );
    const suggested = pickRow(suggestedSorted, usedAfterFeatured, 5);

    return [
      { key: "best", title: "Más Vendidos", Icon: Flame, items: bestSellers },
      { key: "featured", title: "Destacados", Icon: Star, items: featured },
      { key: "suggested", title: "Sugeridos para ti", Icon: Sparkles, items: suggested },
    ];
  }, [dept.categoryIds, selectedCat]);

  return (
    <section id={dept.id} className="container px-4 space-y-5">
      <div className="space-y-3">
        <div>
          <h2 className="text-[24px] font-black text-slate-900 dark:text-white">
            {dept.title}
          </h2>
          <p className="text-[15px] text-slate-500 dark:text-slate-400">
            {dept.subtitle}
          </p>
        </div>

        {/* Department Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat("all")}
            className={cn(
              "px-4 py-1.5 rounded-full rounded-full-keep text-[14px] font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer",
              selectedCat === "all"
                ? "bg-[#E62E04] text-white border-[#E62E04]"
                : "bg-white text-slate-700 border-slate-200 hover:border-[#E62E04]/50 dark:bg-[#0C1A2E] dark:text-slate-200 dark:border-blue-800/70 dark:hover:bg-[#162D4D]"
            )}
          >
            Todo
          </button>
          {deptCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={cn(
                "px-4 py-1.5 rounded-full rounded-full-keep text-[14px] font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                selectedCat === cat.id
                  ? "bg-[#E62E04] text-white border-[#E62E04]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#E62E04]/50 dark:bg-[#0C1A2E] dark:text-slate-200 dark:border-blue-800/70 dark:hover:bg-[#162D4D]"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Subsections: Más Vendidos, Destacados, Sugeridos para ti */}
      <div className="space-y-6">
        {subsections.map(({ key, title, Icon, items }) => (
          <div key={key} className="space-y-3">
            <h3 className="flex items-center gap-2 text-[17px] font-black text-slate-900 dark:text-white">
              <Icon className="h-[18px] w-[18px] text-[#E62E04] dark:text-[#F5C542]" />
              {title}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {items.map((p, idx) => (
                <div
                  key={`${key}-${p.id}`}
                  className={idx === 4 ? "hidden xl:block" : undefined}
                >
                  <MarketplaceProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomeDepartmentSections() {
  return (
    <div className="space-y-10 md:space-y-12">
      {DEPARTMENTS.map((dept) => (
        <DepartmentFeedSection key={dept.id} dept={dept} />
      ))}
    </div>
  );
}
