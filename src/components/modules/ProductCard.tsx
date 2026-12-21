"use client";
import { Product } from "@/types";
import { formatCLP } from "@/lib/utils";
import { Star, ShoppingCart, FileText, ShieldCheck, Heart, Eye, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/store/cart";
import { useAgent } from "@/store/agent";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

export function ProductCard({
  product,
  showOriginalPrice = false,
  addButtonVariant = "default" as const,
}: {
  product: Product;
  showOriginalPrice?: boolean;
  addButtonVariant?: "default" | "brand" | "starshop";
}) {
  const { addItem, setOpen } = useCart();
  const openAgent = useAgent((s) => s.openWithProduct);
  const hasDiscount = product.discount && product.originalPrice;

  const handleAdd = (e?: React.MouseEvent) => {
    if (e) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      window.dispatchEvent(new CustomEvent("star-fly", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
    }
    setTimeout(() => addItem(product), 850);
    setTimeout(() => setOpen(true), 1550);
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group bg-white dark:bg-[#10213A] rounded-lg border border-slate-200 dark:border-blue-900/50 hover:shadow-xl hover:border-[#1E4E8C]/40 dark:hover:border-[#F5C542]/40 transition-all flex flex-col overflow-hidden"
    >
      <Link href={`/producto/${product.id}`} className="relative aspect-square bg-slate-50 dark:bg-[#162D4D] overflow-hidden block sm:aspect-auto sm:max-h-[220px]">
        <Image
          src={product.images[0]}
          alt={product.name}
          width={600}
          height={600}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {hasDiscount && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}>
              <Badge variant="discount">-{product.discount}%</Badge>
            </motion.div>
          )}
          {product.isNew && <Badge variant="new">NUEVO</Badge>}
          {product.isBestSeller && <Badge className="bg-[#F5C542] text-[#0B172A] font-bold">Más Vendido</Badge>}
        </div>
        {/* Wishlist & quick view */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
          <button
            className="h-7 w-7 bg-white dark:bg-[#0E1E36] rounded-full shadow flex items-center justify-center text-slate-900 dark:text-white hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] transition-transform hover:scale-110 border border-slate-200 dark:border-blue-800"
            aria-label="Favorito"
          >
            <Heart className="h-3.5 w-3.5" />
          </button>
          <button
            className="h-7 w-7 bg-white dark:bg-[#0E1E36] rounded-full shadow flex items-center justify-center text-slate-900 dark:text-white hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] transition-transform hover:scale-110 border border-slate-200 dark:border-blue-800"
            aria-label="Vista rápida"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
        </div>
        {product.secCertified && (
          <span className="absolute bottom-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> SEC
          </span>
        )}
      </Link>

      <div className="p-3 flex flex-col flex-1 gap-1.5">
        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          {product.brand} • {product.sku}
        </div>
        <Link
          href={`/producto/${product.id}`}
          className="text-sm font-medium leading-tight line-clamp-2 sm:min-h-[32px] text-slate-900 dark:text-slate-100 hover:text-[#1E4E8C] dark:hover:text-[#F5C542] hover:underline transition-colors"
        >
          {product.name}
        </Link>

        <div className="flex items-center gap-1">
          <div className="flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-3 w-3 ${i < Math.floor(product.rating) ? "fill-[#F5C542] text-[#E5AF1E]" : "text-slate-300 dark:text-slate-600"}`}
              />
            ))}
          </div>
          <span className="text-xs text-[#1E4E8C] dark:text-[#60A5FA] hover:underline cursor-pointer">({product.reviewCount})</span>
          <span className="text-xs text-slate-400">• Vendidos {product.soldCount}</span>
        </div>

        <div className="mt-auto space-y-1.5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-black text-[#163A6B] dark:text-[#F5C542]">{formatCLP(product.price)}</span>
            {showOriginalPrice && product.originalPrice && (
              <span className="text-xs line-through text-slate-400">{formatCLP(product.originalPrice)}</span>
            )}
          </div>
          {product.tierPrices && (
            <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60 px-1.5 py-0.5 rounded w-fit">
              Mayorista: {formatCLP(product.tierPrices[product.tierPrices.length - 1].price)}
            </div>
          )}
          <Link
            href={`/producto/${product.id}#comparador`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4E8C] dark:text-[#60A5FA] hover:underline"
          >
            <Scale className="h-3 w-3" /> Comparar precios en el mercado
          </Link>
          <div className="grid grid-cols-1 gap-1.5 pt-1">
            <Button size="sm" variant={addButtonVariant} className="h-8 text-xs font-bold gap-1 w-full" onClick={handleAdd}>
              <ShoppingCart className="h-3.5 w-3.5" /> Agregar
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1 w-full"
              onClick={() => openAgent(product.name)}
            >
              <FileText className="h-3.5 w-3.5" /> Cotizar
            </Button>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full rounded-full-keep" /> Stock: {product.stock} • Envío 24h
          </div>
        </div>
      </div>
    </motion.div>
  );
}
