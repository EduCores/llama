"use client";
import { useState } from "react";
import { Product, ShippingOption } from "@/types";
import { formatCLP } from "@/lib/utils";
import { chileRegions, getChileShipping } from "@/lib/mock-data";
import { ShippingRegionComunaSelect } from "@/components/modules/ShippingRegionComunaSelect";
import { Star, ShieldCheck, Truck, FileDown, Minus, Plus, ShoppingCart, Heart, Share2, Award, Check, Scale, Facebook, Instagram, MessageCircle, Link2 } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/store/cart";
import { useFavorites } from "@/store/favorites";
import { toast } from "@/store/toast";
import { motion, useAnimation } from "framer-motion";
import { PriceComparator } from "@/components/modules/PriceComparator";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { useLayoutMode } from "@/store/layout-mode";

export function ProductDetail({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showShare, setShowShare] = useState(false);
  const [region, setRegion] = useState(chileRegions.find((r) => r.zone === "rm")?.name ?? chileRegions[0].name);
  const [comuna, setComuna] = useState("");
  const { addItem, setOpen } = useCart();
  const mounted = useIsMounted();
  const layoutMode = useLayoutMode((s) => s.mode);
  const isMarketplace = (mounted ? layoutMode : "marketplace") === "marketplace";
  const { has, toggle } = useFavorites();
  // El estado persistido solo es seguro leerlo tras el montaje (evita mismatch de hidratación)
  const isSaved = mounted && has(product.id);
  const heartControls = useAnimation();

  const tierPrice = product.tierPrices?.find((t) => qty >= t.minQty && (t.maxQty === undefined || qty <= t.maxQty))?.price ?? product.price;
  const total = tierPrice * qty;
  const shippingInfo = getChileShipping(region, total);

  const handleSave = () => {
    const next = !isSaved;
    toggle(product.id);
    // Animación del corazón: pop + giro, re-ejecuta en cada clic
    heartControls.start({
      scale: [1, 1.5, 1],
      rotate: [0, -15, 15, 0],
      transition: { duration: 0.5, ease: "easeOut" },
    });
    toast(next ? "Guardado en favoritos" : "Eliminado de favoritos", {
      variant: next ? "success" : "info",
      description: product.name,
    });
  };

  return (
    <div
      className={`container mt-4 bg-white dark:bg-[#0C1A2E] border overflow-hidden ${
        isMarketplace ? "rounded-2xl" : "rounded-lg"
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4 md:p-6">
        {/* Gallery */}
        <div className="space-y-3 min-w-0">
          <div className="aspect-square bg-zinc-50 dark:bg-[#10213A] rounded-lg overflow-hidden border">
            <Image src={product.images[selectedImage]} alt={product.name} width={600} height={600} priority className="h-full w-full object-contain p-4" />
          </div>
           <div className="flex gap-2 overflow-x-auto">
             {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelectedImage(i)}
                className={`h-16 w-16 rounded border-2 overflow-hidden ${selectedImage === i ? "border-[#1E4E8C] dark:border-[#F5C542]" : "border-slate-200 dark:border-blue-900/50"}`}
              >
                <Image src={img} alt="" width={64} height={64} className="h-full w-full object-cover" />
              </button>
            ))}
            <div className="h-16 w-16 rounded border border-dashed flex flex-col items-center justify-center text-[10px] text-zinc-500">
              <FileDown className="h-4 w-4" /> Ficha PDF
            </div>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded">
              <ShieldCheck className="h-3 w-3" /> Certificación SEC
            </span>
            <span className="flex items-center gap-1 bg-slate-100 dark:bg-[#10213A] dark:text-slate-200 px-2 py-1 rounded">Garantía {product.warranty}</span>
          </div>
        </div>

        {/* Info */}
        <div id="buy-box" className="space-y-4 min-w-0">
          <div>
            <div className="text-xs text-zinc-500">
              {product.brand} • SKU: {product.sku} • {product.subcategory}
            </div>
            <h1 className="text-xl md:text-2xl font-bold leading-tight mt-1">{product.name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < Math.floor(product.rating) ? "fill-[#F5C542] text-[#E5AF1E]" : "text-slate-300 dark:text-slate-600"}`} />
                ))}
              </div>
              <span className="text-sm font-medium">{product.rating}</span>
              <a href="#reviews" className="text-sm text-[#1E4E8C] dark:text-[#60A5FA] hover:underline">
                {product.reviewCount} calificaciones
              </a>
              <span className="text-zinc-300">|</span>
              <span className="text-sm text-emerald-600 font-medium">Vendidos {product.soldCount}+</span>
            </div>
          </div>

          <div className="border-y py-4 space-y-2">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-[#163A6B] dark:text-[#F5C542]">{formatCLP(tierPrice)}</span>
              {product.originalPrice && product.originalPrice !== tierPrice && (
                <Badge variant="discount">-{product.discount}% OFF</Badge>
              )}
            </div>
            <div className="text-xs text-zinc-600">
              Precio sin IVA: {formatCLP(Math.round(tierPrice / 1.19))} • IVA incluido • Factura B2B disponible
            </div>
            <a href="#comparador" className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4E8C] dark:text-[#60A5FA] hover:underline">
              <Scale className="h-3 w-3" /> Comparar precios en el mercado
            </a>
            {product.tierPrices && (
              <div className="mt-3">
                <div className="text-xs font-bold flex items-center gap-1">
                  <Award className="h-3 w-3 text-amber-600" /> Descuento por Volumen
                </div>
                 <div className="grid grid-cols-3 gap-2 mt-2">
                   {product.tierPrices.map((t) => (
                     <div key={t.label} className={`border rounded p-2 text-center text-xs ${qty >= t.minQty && (t.maxQty === undefined || qty <= t.maxQty) ? "border-[#1E4E8C] bg-[#EBF2FA] dark:border-[#F5C542] dark:bg-[#13294B]" : "bg-slate-50 dark:bg-[#0E1E36] border-slate-200 dark:border-blue-900/50"}`}>
                       <div className="font-bold text-slate-700 dark:text-slate-200">{t.label}</div>
                        <div className="font-black text-[#163A6B] dark:text-[#F5C542]">{formatCLP(t.price)}</div>
                       {qty >= t.minQty && (t.maxQty === undefined || qty <= t.maxQty) && <div className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1"><Check className="h-3 w-3" /> Activo</div>}
                     </div>
                   ))}
                 </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium dark:text-zinc-200">Cantidad:</span>
              <div className="flex items-center border rounded-full dark:border-blue-800/70 dark:bg-[#10213A]">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-8 w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#162D4D] dark:text-slate-200 rounded-full">
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-bold dark:text-white">{qty}</span>
                <button onClick={() => setQty(qty + 1)} className="h-8 w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#162D4D] dark:text-slate-200 rounded-full">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{product.stock} disponibles</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="lg"
                variant={isMarketplace ? undefined : "brand"}
                className={
                  isMarketplace
                    ? "flex-1 min-w-[200px] gap-2 rounded-full rounded-full-keep bg-[#E62E04] hover:bg-[#C92603] dark:bg-[#E62E04] dark:hover:bg-[#FF4747] text-white border-0 font-black"
                    : "flex-1 min-w-[200px] gap-2"
                }
                onClick={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  window.dispatchEvent(new CustomEvent("star-fly", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
                  setTimeout(() => addItem(product, qty), 850);
                  setTimeout(() => setOpen(true), 1550);
                }}
              >
                <ShoppingCart className="h-5 w-5" /> Agregar al Carrito
              </Button>
              <Button
                size="lg"
                variant="outline"
                aria-pressed={isSaved}
                onClick={handleSave}
                className={`gap-2 ${isMarketplace ? "rounded-full rounded-full-keep " : ""}${isSaved ? "border-[#1E4E8C] bg-[#EBF2FA] dark:border-[#F5C542] dark:bg-[#13294B] text-[#1E4E8C] dark:text-[#F5C542]" : ""}`}
              >
                <motion.span animate={heartControls} className="inline-flex">
                  <Heart
                    className={`h-4 w-4 transition-colors duration-200 ${
                      isSaved ? "fill-[#1E4E8C] text-[#1E4E8C] dark:fill-[#F5C542] dark:text-[#F5C542]" : "text-slate-500 dark:text-slate-400"
                    }`}
                  />
                </motion.span>
                {isSaved ? "Guardado" : "Guardar"}
              </Button>
              <div className="relative">
                <Button size="icon" variant="ghost" aria-label="Compartir en redes sociales" aria-expanded={showShare} onClick={() => setShowShare((v) => !v)}>
                  <Share2 className="h-4 w-4" />
                </Button>
                {showShare ? (
                  <div className="absolute right-0 top-11 z-20 flex items-center gap-1 rounded-lg border bg-white p-2 shadow-lg dark:border-blue-900/60 dark:bg-[#0C1A2E]">
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Compartir en Facebook"
                      className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-[#162D4D]"
                    >
                      <Facebook className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      aria-label="Compartir en Instagram"
                      title="Copiar enlace para Instagram"
                      className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-[#162D4D]"
                      onClick={() => {
                        const url = window.location.href;
                        if (navigator.clipboard) {
                          navigator.clipboard.writeText(url).then(
                            () => toast("Enlace copiado para Instagram", { variant: "success" }),
                            () => toast("No se pudo copiar", { variant: "info" })
                          );
                        } else {
                          toast(url, { variant: "info" });
                        }
                        setShowShare(false);
                      }}
                    >
                      <Instagram className="h-4 w-4" />
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${product.name} ${typeof window !== "undefined" ? window.location.href : ""}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Compartir por WhatsApp"
                      className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-[#162D4D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      aria-label="Copiar enlace"
                      title="Copiar enlace"
                      className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-[#162D4D]"
                      onClick={() => {
                        const url = window.location.href;
                        if (navigator.clipboard) {
                          navigator.clipboard.writeText(url).then(
                            () => toast("Enlace copiado", { variant: "success" }),
                            () => toast("No se pudo copiar", { variant: "info" })
                          );
                        } else {
                          toast(url, { variant: "info" });
                        }
                        setShowShare(false);
                      }}
                    >
                      <Link2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="text-center text-sm font-bold text-[#163A6B] dark:text-[#F5C542]">Subtotal ({qty}): {formatCLP(total)}</div>
          </div>

          <div className="border rounded-lg p-4 md:p-5 space-y-4 bg-white dark:bg-[#0C1A2E]">
            <div className="flex items-center gap-2.5 text-[15px] font-bold">
              <Truck className="h-5 w-5 text-emerald-600 shrink-0" />
              Calcula tu envío
            </div>
            <ShippingRegionComunaSelect
              region={region}
              comuna={comuna}
              onRegionChange={(v) => {
                setRegion(v);
                setComuna("");
              }}
              onComunaChange={setComuna}
            />
            <div className="border-t border-slate-200 dark:border-blue-900/60 pt-4 space-y-2">
              <span className="inline-block text-sm font-bold px-3.5 py-2 bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 rounded-lg shadow-sm">
                {formatCLP(shippingInfo.cost)} • {shippingInfo.estimatedDays}
              </span>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">✓ Envío gratis RM sobre {formatCLP(49990)}</div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-bold">Especificaciones</h3>
             <div className="grid grid-cols-2 gap-2">
               {Object.entries(product.specs).map(([k, v]) => (
                 <div key={k} className="flex justify-between gap-2 border-b py-1.5 text-xs min-w-0">
                   <span className="text-zinc-500 shrink-0">{k}</span>
                   <span className="font-medium text-right break-words min-w-0">{v}</span>
                 </div>
               ))}
             </div>
            <a href="#" className="inline-flex items-center gap-1 text-[#1E4E8C] dark:text-[#60A5FA] hover:underline text-xs">
              <FileDown className="h-3 w-3" /> Descargar ficha técnica PDF
            </a>
          </div>
        </div>
      </div>

      <PriceComparator product={product} />
    </div>
  );
}
