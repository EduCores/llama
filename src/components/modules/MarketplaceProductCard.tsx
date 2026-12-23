"use client";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Star, ShieldCheck } from "lucide-react";
import { Product } from "@/types";
import { formatCLP, cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useFavorites } from "@/store/favorites";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { toast } from "@/store/toast";

export function MarketplaceProductCard({ product }: { product: Product }) {
  const mounted = useIsMounted();
  const { addItem } = useCart();
  const { has, toggle } = useFavorites();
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
    <div className="group bg-white dark:bg-[#0C1A2E] rounded-xl border border-slate-200/80 dark:border-blue-900/60 hover:shadow-lg hover:border-slate-300 dark:hover:border-blue-700 transition-all overflow-hidden flex flex-col">
      <Link
        href={`/producto/${product.id}`}
        className="relative block aspect-square bg-slate-50 dark:bg-[#10213A] overflow-hidden"
      >
        <Image
          src={product.images[0]}
          alt={product.name}
          width={500}
          height={500}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top-left micro-badge */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isBestSeller ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#F5C542] text-[#0B172A] text-[12px] font-black uppercase tracking-wide shadow-sm">
              Selección
            </span>
          ) : product.secCertified ? (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[12px] font-bold shadow-sm">
              <ShieldCheck className="h-3 w-3" /> SEC
            </span>
          ) : null}
        </div>

        {/* Top-right Favorite */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-pressed={isFav}
          aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className="absolute top-2 right-2 h-8 w-8 rounded-full rounded-full-keep bg-white/95 dark:bg-[#10213A]/95 border border-slate-200 dark:border-blue-800/70 shadow-sm flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              isFav
                ? "fill-[#E62E04] text-[#E62E04]"
                : "text-slate-600 dark:text-slate-300"
            )}
          />
        </button>

        {/* Bottom-right Quick Add */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={`Agregar ${product.name} al carrito`}
          className="absolute bottom-2 right-2 h-9 w-9 rounded-full rounded-full-keep bg-white dark:bg-[#10213A] text-slate-900 dark:text-white border border-slate-200 dark:border-blue-800/70 shadow-md flex items-center justify-center hover:bg-[#191919] hover:text-white hover:border-[#191919] dark:hover:bg-[#F5C542] dark:hover:text-[#0B172A] dark:hover:border-[#F5C542] transition-colors cursor-pointer"
        >
          <ShoppingCart className="h-4 w-4" />
        </button>
      </Link>

      {/* Body */}
      <div className="px-3.5 py-2.5 flex flex-col flex-1 gap-1.5">
        <Link
          href={`/producto/${product.id}`}
          className="text-[15px] font-medium leading-snug line-clamp-2 min-h-[42px] text-slate-800 dark:text-slate-100 hover:text-[#E62E04] dark:hover:text-[#F5C542] transition-colors"
        >
          {product.name}
        </Link>

        {/* Price Row */}
        <div className="flex items-baseline flex-wrap gap-1.5 mt-auto pt-0.5">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            CLP
          </span>
          <span className="text-[18px] font-black leading-none text-[#191919] dark:text-white tracking-tight">
            {formatCLP(product.price)}
          </span>
          {hasDiscount && product.originalPrice && (
            <span className="text-[11px] text-slate-400 line-through">
              {formatCLP(product.originalPrice)}
            </span>
          )}
          {hasDiscount && (
            <span className="text-[11px] font-bold bg-[#FFEBE6] text-[#E62E04] dark:bg-red-950/60 dark:text-red-300 px-1.5 py-0.5 rounded leading-none">
              -{product.discount}%
            </span>
          )}
        </div>

        {/* Social proof */}
        <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
          <Star className="h-3.5 w-3.5 fill-[#191919] text-[#191919] dark:fill-[#F5C542] dark:text-[#F5C542] shrink-0" />
          <span className="font-bold text-slate-800 dark:text-slate-200">
            {product.rating.toFixed(1)}
          </span>
          <span>· {product.soldCount}+ vendidos</span>
        </div>

        {/* Value chips */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {product.price >= 49990 && (
            <span className="text-[12px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Envío gratis RM
            </span>
          )}
          {minTierPrice !== null && (
            <span className="font-bold px-1.5 py-0.5 rounded bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542]">
              <span className="text-[12px]">Mayorista</span>{" "}
              <span className="text-[11px]">{formatCLP(minTierPrice)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
