"use client";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Star, ShieldCheck, FileText } from "lucide-react";
import { Product } from "@/types";
import { formatCLP, cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useFavorites } from "@/store/favorites";
import { useAgent } from "@/store/agent";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { toast } from "@/store/toast";

export function MarketplaceProductCard({ product }: { product: Product }) {
  const mounted = useIsMounted();
  const { addItem } = useCart();
  const { has, toggle } = useFavorites();
  const openAgent = useAgent((s) => s.openWithProduct);
  const isFav = mounted && has(product.id);
  const hasDiscount = Boolean(product.discount && product.originalPrice);
  const minTierPrice = product.tierPrices?.length
    ? product.tierPrices[product.tierPrices.length - 1].price
    : null;

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("star-fly", {
        detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
      })
    );
    addItem(product);
    toast("Agregado al carrito", {
      variant: "success",
      description: product.name,
    });
  };

  const handleFavorite = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !isFav;
    toggle(product.id);
    toast(next ? "Guardado en favoritos" : "Eliminado de favoritos", {
      variant: next ? "success" : "info",
      description: product.name,
    });
  };

  return (
    <div className="group bg-white rounded-xl border border-slate-200/80 hover:shadow-lg hover:border-slate-300 transition-all overflow-hidden flex flex-col">
      <Link
        href={`/producto/${product.id}`}
        className="relative block aspect-square bg-slate-50 overflow-hidden"
      >
        <Image
          src={product.images[0]}
          alt={product.name}
          width={500}
          height={500}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top-left badges */}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {hasDiscount && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full rounded-full-keep bg-[#E62E04] text-white text-[11px] font-black shadow-sm">
              -{product.discount}%
            </span>
          )}
          {product.isBestSeller ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] text-[11px] font-black shadow-sm">
              Más Vendido
            </span>
          ) : product.isNew ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full rounded-full-keep bg-[#191919] text-white text-[11px] font-black shadow-sm">
              Nuevo
            </span>
          ) : null}
        </div>

        {/* Top-right Favorite */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-pressed={isFav}
          aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className="absolute top-2 right-2 h-8 w-8 rounded-full rounded-full-keep bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              isFav ? "fill-[#E62E04] text-[#E62E04]" : "text-slate-600"
            )}
          />
        </button>

        {/* Bottom-left SEC badge */}
        {product.secCertified && (
          <span className="absolute bottom-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shadow-sm">
            <ShieldCheck className="h-3 w-3" /> SEC
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-2">
        <div className="text-[11px] font-medium text-slate-500 truncate">
          {product.brand} · {product.sku}
        </div>

        <Link
          href={`/producto/${product.id}`}
          className="text-[15px] font-bold leading-snug line-clamp-2 min-h-[42px] text-slate-900 hover:text-[#E62E04] transition-colors"
        >
          {product.name}
        </Link>

        {/* 5-star rating + reviews + sold */}
        <div className="flex items-center gap-1 flex-wrap text-[11px] text-slate-500">
          <div className="flex items-center shrink-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-3 w-3",
                  i < Math.floor(product.rating)
                    ? "fill-[#F5C542] text-[#E5AF1E]"
                    : "text-slate-300"
                )}
              />
            ))}
          </div>
          <span className="font-semibold text-slate-700">({product.reviewCount})</span>
          <span>· {product.soldCount} vendidos</span>
        </div>

        {/* Bottom pricing & actions */}
        <div className="mt-auto pt-2 space-y-2 border-t border-slate-100">
          {/* Price row */}
          <div className="flex items-baseline flex-wrap gap-1.5">
            <span className="text-[18px] font-black leading-none text-[#191919] tracking-tight">
              {formatCLP(product.price)}
            </span>
            {hasDiscount && product.originalPrice && (
              <span className="text-[11px] text-slate-400 line-through">
                {formatCLP(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Value chips */}
          {(minTierPrice !== null || product.price >= 49990) && (
            <div className="flex flex-wrap items-center gap-1">
              {minTierPrice !== null && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  Mayorista: {formatCLP(minTierPrice)}
                </span>
              )}
              {product.price >= 49990 && (
                <span className="text-[11px] font-bold text-[#9A6700] bg-[#FFFBEB] border border-[#F5C542]/60 px-1.5 py-0.5 rounded">
                  Envío gratis RM
                </span>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleQuickAdd}
              className="h-8 rounded-lg bg-[#E62E04] hover:bg-[#C92603] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Agregar
            </button>
            <button
              type="button"
              onClick={() => openAgent(product.name)}
              className="h-8 rounded-lg border border-slate-200 bg-white hover:border-[#E62E04] hover:text-[#E62E04] text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Cotizar
            </button>
          </div>

          {/* Stock & shipping */}
          <div className="text-[11px] text-emerald-700 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full rounded-full-keep shrink-0" />
            <span>Stock: {product.stock} · Envío 24h</span>
          </div>
        </div>
      </div>
    </div>
  );
}
