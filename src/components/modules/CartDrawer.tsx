"use client";
import { useCart } from "@/store/cart";
import { useLayoutMode } from "@/store/layout-mode";
import Image from "next/image";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { formatCLP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { X, Plus, Minus, ShoppingCart, Truck, Trash2, ShieldCheck } from "lucide-react";
import Link from "next/link";

const FREE_SHIPPING_THRESHOLD = 49990;

export function CartDrawer() {
  const { items, isOpen, setOpen, updateQty, removeItem, total } = useCart();
  const mode = useLayoutMode((s) => s.mode);
  const mounted = useIsMounted();
  if (!mounted) return null;

  const isMarketplace = mode === "marketplace";
  const subtotal = total();
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/55 z-[60]" onClick={() => setOpen(false)} aria-hidden />}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] ${
          isMarketplace ? "bg-white dark:bg-[#0C1A2E]" : "bg-white dark:bg-[#0E1E36]"
        } text-slate-900 dark:text-slate-100 shadow-2xl z-[70] transition-transform duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
      >
        {/* Header */}
        <div
          className={
            isMarketplace
              ? "bg-white dark:bg-[#0C1A2E] text-[#191919] dark:text-white p-4 flex items-center justify-between border-b border-slate-200 dark:border-blue-900/60"
              : "bg-[#163A6B] dark:bg-[#0B192E] text-white p-4 flex items-center justify-between border-b border-blue-900/40"
          }
        >
          <h2 className="font-bold flex items-center gap-2">
            <ShoppingCart
              className={
                isMarketplace
                  ? "h-5 w-5 text-[#E62E04] dark:text-[#F5C542]"
                  : "h-5 w-5 text-[#F5C542]"
              }
            />{" "}
            Carrito
            <span
              className={
                isMarketplace
                  ? "bg-[#E62E04] text-white text-xs px-2.5 py-0.5 rounded-full rounded-full-keep font-bold"
                  : "bg-[#F5C542] text-[#0B172A] text-xs px-2 py-0.5 rounded-full font-bold"
              }
            >
              {items.reduce((a, b) => a + b.quantity, 0)} items
            </span>
          </h2>
          <button
            onClick={() => setOpen(false)}
            className={
              isMarketplace
                ? "p-1 hover:bg-slate-100 dark:hover:bg-[#162D4D] rounded-full rounded-full-keep"
                : "p-1 hover:bg-white/10 rounded"
            }
            aria-label="Cerrar carrito"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping bar */}
        <div
          className={
            isMarketplace
              ? "p-4 bg-[#FFF5F0] dark:bg-[#10213A] border-b border-[#FFE0D4] dark:border-blue-900/60"
              : "p-4 bg-[#EBF2FA] dark:bg-[#13294B] border-b border-slate-200 dark:border-blue-900/50"
          }
        >
          <div className="flex items-center gap-2 text-sm">
            <Truck
              className={`h-4 w-4 ${
                freeShipping
                  ? "text-emerald-600 dark:text-emerald-400"
                  : isMarketplace
                  ? "text-[#E62E04] dark:text-[#F5C542]"
                  : "text-[#1E4E8C] dark:text-[#F5C542]"
              }`}
            />
            {freeShipping ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">¡Felicidades! Tienes envío gratis</span>
            ) : (
              <span className="text-slate-700 dark:text-slate-200">
                Agrega{" "}
                <strong
                  className={
                    isMarketplace
                      ? "text-[#E62E04] dark:text-[#F5C542]"
                      : "text-[#163A6B] dark:text-[#F5C542]"
                  }
                >
                  {formatCLP(remaining)}
                </strong>{" "}
                para <strong>Envío Gratis</strong> RM
              </span>
            )}
          </div>
          <div
            className={`mt-2 h-2 bg-slate-200 dark:bg-[#0B172A] overflow-hidden ${
              isMarketplace ? "rounded-full rounded-full-keep" : "rounded-full"
            }`}
          >
            <div
              className={`h-full transition-all duration-500 ${
                isMarketplace
                  ? "bg-gradient-to-r from-[#E62E04] to-[#FF6A3D]"
                  : "bg-gradient-to-r from-[#ed8700] to-[#F5C542]"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div
                className={
                  isMarketplace
                    ? "h-24 w-24 rounded-full rounded-full-keep bg-[#FFEBE6] dark:bg-[#10213A] flex items-center justify-center mb-4"
                    : "h-24 w-24 rounded-full bg-[#EBF2FA] dark:bg-[#162D4D] flex items-center justify-center mb-4"
                }
              >
                <ShoppingCart
                  className={
                    isMarketplace
                      ? "h-10 w-10 text-[#E62E04] dark:text-[#F5C542]"
                      : "h-10 w-10 text-[#1E4E8C] dark:text-[#F5C542]"
                  }
                />
              </div>
              <h3 className="font-bold">Tu carrito está vacío</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Explora ofertas y agrega productos para verlos aquí</p>
              <Button
                onClick={() => setOpen(false)}
                className={
                  isMarketplace
                    ? "mt-4 rounded-full rounded-full-keep bg-[#191919] hover:bg-[#E62E04] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] border-0 font-bold px-6"
                    : "mt-4"
                }
                variant={isMarketplace ? undefined : "brand"}
              >
                Seguir comprando
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-blue-900/50">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="p-4 flex gap-3">
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    width={80}
                    height={80}
                    className={`h-20 w-20 object-cover border border-slate-200 dark:border-blue-800/60 bg-white ${
                      isMarketplace ? "rounded-xl" : "rounded"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/producto/${product.id}`}
                      onClick={() => setOpen(false)}
                      className={`text-sm font-medium line-clamp-2 leading-tight ${
                        isMarketplace
                          ? "hover:text-[#E62E04] dark:hover:text-[#F5C542]"
                          : "hover:text-[#1E4E8C] dark:hover:text-[#F5C542]"
                      }`}
                    >
                      {product.name}
                    </Link>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {product.brand} • {product.sku}
                    </div>
                    {product.secCertified && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60 px-1.5 py-0.5 rounded mt-1">
                        <ShieldCheck className="h-3 w-3" /> SEC
                      </span>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span
                        className={
                          isMarketplace
                            ? "font-black text-[#191919] dark:text-white"
                            : "font-bold text-[#163A6B] dark:text-[#F5C542]"
                        }
                      >
                        {formatCLP(product.price)}
                      </span>
                      <div
                        className={`flex items-center gap-1 border border-slate-300 dark:border-blue-800 ${
                          isMarketplace ? "rounded-full rounded-full-keep" : "rounded-full"
                        }`}
                      >
                        <button
                          onClick={() => updateQty(product.id, quantity - 1)}
                          className={`h-7 w-7 flex items-center justify-center ${
                            isMarketplace
                              ? "hover:bg-slate-100 dark:hover:bg-[#162D4D] rounded-full rounded-full-keep"
                              : "hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] rounded-full"
                          }`}
                          aria-label="Disminuir"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-sm font-medium w-6 text-center">{quantity}</span>
                        <button
                          onClick={() => updateQty(product.id, quantity + 1)}
                          className={`h-7 w-7 flex items-center justify-center ${
                            isMarketplace
                              ? "hover:bg-slate-100 dark:hover:bg-[#162D4D] rounded-full rounded-full-keep"
                              : "hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] rounded-full"
                          }`}
                          aria-label="Aumentar"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => removeItem(product.id)} className="self-start p-1 text-slate-400 hover:text-red-600" aria-label="Eliminar">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div
            className={`border-t border-slate-200 dark:border-blue-900/50 p-4 space-y-3 ${
              isMarketplace ? "bg-[#F5F5F5] dark:bg-[#0B172A]" : "bg-[#F4F7FB] dark:bg-[#0B192E]"
            }`}
          >
            <div className="flex justify-between text-sm">
              <span>Subtotal ({items.reduce((a, b) => a + b.quantity, 0)} productos)</span>
              <span
                className={`text-lg ${
                  isMarketplace
                    ? "font-black text-[#E62E04] dark:text-[#F5C542]"
                    : "font-bold text-[#163A6B] dark:text-[#F5C542]"
                }`}
              >
                {formatCLP(subtotal)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Impuestos y envío calculados en el checkout</p>
            <Link href="/checkout" onClick={() => setOpen(false)} className="block">
              <Button
                className={
                  isMarketplace
                    ? "w-full rounded-full rounded-full-keep bg-[#E62E04] hover:bg-[#C92603] dark:bg-[#E62E04] dark:hover:bg-[#FF4747] text-white border-0 font-black h-11"
                    : "w-full bg-[#F7BC1C] hover:bg-[#E0A812] dark:bg-[#F7BC1C] dark:hover:bg-[#E0A812] text-[#0B172A] dark:text-[#0B172A] border border-[#F7BC1C] dark:border-[#F7BC1C] font-bold h-10"
                }
              >
                Proceder al Pago
              </Button>
            </Link>
            <Button
              variant="outline"
              className={isMarketplace ? "w-full rounded-full rounded-full-keep" : "w-full"}
              onClick={() => setOpen(false)}
            >
              Seguir comprando
            </Button>
            <div className="flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck
                className={
                  isMarketplace
                    ? "h-3 w-3 text-[#E62E04] dark:text-[#F5C542]"
                    : "h-3 w-3 text-[#1E4E8C] dark:text-[#F5C542]"
                }
              />{" "}
              Pago seguro • Garantía Llama Import • Factura B2B
            </div>
          </div>
        )}
      </div>
    </>
  );
}
