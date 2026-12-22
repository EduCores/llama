"use client";
import { useCart } from "@/store/cart";
import { formatCLP } from "@/lib/utils";
import { chileRegions, getChileShipping, products } from "@/lib/mock-data";
import { ShippingRegionComunaSelect } from "@/components/modules/ShippingRegionComunaSelect";
import { PaymentMethod, Order } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Truck, Lock, CreditCard, Landmark } from "lucide-react";
import { toast } from "@/store/toast";
import { useCheckoutDraft } from "@/store/checkout-draft";
import { useAgent } from "@/store/agent";
import { executePaymentGateway } from "@/lib/checkout-client";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { PaymentTrustBadges, PAYMENT_LOGOS } from "@/components/modules/PaymentTrustBadges";
import Link from "next/link";

const schema = z.object({
  email: z.string().email("Email inválido"),
  rut: z.string().min(8, "RUT requerido"),
  nombre: z.string().min(2, "Nombre requerido"),
  telefono: z.string().min(8, "Teléfono requerido"),
  direccion: z.string().min(5, "Dirección requerida"),
  region: z.string().min(1, "Región requerida"),
  comuna: z.string().min(2, "Comuna requerida"),
});

type FormData = z.infer<typeof schema>;

interface PaymentOption {
  id: PaymentMethod;
  label: string;
  desc: string;
  /** Logo de la pasarela en /public (opcional: sin logo se usa icono + texto). */
  logo?: string;
  logoAlt?: string;
  /** Dimensiones reales del logo: reservan espacio antes de cargar. */
  logoW?: number;
  logoH?: number;
  /** Clases del <img>: alto calibrado por lockup (ver PAYMENT_LOGOS). */
  logoClassName?: string;
}

// Rutas y tamaños vienen de PAYMENT_LOGOS: el alto de cada lockup está calibrado ahí y
// duplicarlo aquí los desincronizaría (WebPay necesita más alto que MercadoPago).
const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: "webpay",
    label: "WebPay",
    desc: "Tarjeta / Transbank",
    logo: PAYMENT_LOGOS.webpay.src,
    logoAlt: PAYMENT_LOGOS.webpay.alt,
    logoW: PAYMENT_LOGOS.webpay.w,
    logoH: PAYMENT_LOGOS.webpay.h,
    logoClassName: PAYMENT_LOGOS.webpay.className,
  },
  {
    id: "mercadopago",
    label: "MercadoPago",
    desc: "Cuotas",
    logo: PAYMENT_LOGOS.mercadopago.src,
    logoAlt: PAYMENT_LOGOS.mercadopago.alt,
    logoW: PAYMENT_LOGOS.mercadopago.w,
    logoH: PAYMENT_LOGOS.mercadopago.h,
    logoClassName: PAYMENT_LOGOS.mercadopago.className,
  },
  { id: "transferencia", label: "Transferencia B2B", desc: "Factura" },
];

export default function CheckoutPage() {
  const { items, total, clearCart, addItem } = useCart();
  const router = useRouter();
  const [region, setRegion] = useState(chileRegions[0].name);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("webpay");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Evita mismatch de hidratación: el carrito viene de localStorage (Zustand persist).
  // Servidor y primer render del cliente ven carrito vacío; el estado real se aplica post-montaje.
  const [mounted, setMounted] = useState(false);
  const hydratedSkuRef = useRef(false);
  useEffect(() => {
    setMounted(true);
    if (hydratedSkuRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sku = (params.get("sku") ?? "").trim();
    const qty = Math.max(1, Number(params.get("qty") ?? 1) || 1);
    if (sku) {
      hydratedSkuRef.current = true;
      const prod = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase() || p.id.toLowerCase() === sku.toLowerCase());
      if (prod && !useCart.getState().items.some((i) => i.product.id === prod.id)) {
        addItem(prod, qty);
      }
    }
  }, [addItem]);
  const subtotal = total();
  const shippingInfo = getChileShipping(region, subtotal);
  const shippingCost = shippingInfo.cost;
  const estimatedDays = shippingInfo.estimatedDays;
  const grandTotal = subtotal + shippingCost;

  const draftHydratedRef = useRef(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { region: chileRegions[0].name, comuna: "" },
  });
  const comunaValue = watch("comuna");

  useEffect(() => {
    if (!mounted || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    const draft = useCheckoutDraft.getState();
    const lead = useAgent.getState().harnessState.lead;
    const nextEmail = draft.email || lead.correo || "";
    const nextRut = draft.rut || lead.rut || "";
    const nextNombre = draft.nombre || lead.nombre || "";
    const nextTelefono = draft.telefono || lead.telefono || "";
    const nextDireccion = draft.direccion || lead.direccion || "";
    const candidateRegion = draft.region || lead.region || "";
    const nextRegion = chileRegions.some((r) => r.name === candidateRegion)
      ? candidateRegion
      : region;
    const regObj = chileRegions.find((r) => r.name === nextRegion);
    const candidateComuna = draft.comuna || lead.comuna || "";
    const nextComuna = regObj?.communes.includes(candidateComuna) ? candidateComuna : "";
    const nextPay = draft.paymentMethod || lead.paymentMethod;

    if (nextEmail) setValue("email", nextEmail);
    if (nextRut) setValue("rut", nextRut);
    if (nextNombre) setValue("nombre", nextNombre);
    if (nextTelefono) setValue("telefono", nextTelefono);
    if (nextDireccion) setValue("direccion", nextDireccion);
    if (nextRegion) {
      setRegion(nextRegion);
      setValue("region", nextRegion);
    }
    if (nextComuna) setValue("comuna", nextComuna);
    if (nextPay) setPaymentMethod(nextPay);
  }, [mounted, region, setValue]);

  useEffect(() => {
    if (!mounted) return;
    const sub = watch((values) => {
      if (!draftHydratedRef.current) return;
      useCheckoutDraft.getState().patchDraft({
        email: values.email ?? "",
        rut: values.rut ?? "",
        nombre: values.nombre ?? "",
        telefono: values.telefono ?? "",
        direccion: values.direccion ?? "",
        region: values.region ?? region,
        comuna: values.comuna ?? "",
      });
    });
    return () => sub.unsubscribe();
  }, [mounted, region, watch]);

  const onSubmit = async (data: FormData) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    void trackMetaEvent("InitiateCheckout", { value: grandTotal, currency: "CLP", content_ids: items.map((i) => i.product.id) });

    const orderId = `#ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const buyOrder = orderId.replace("#ORD-", "ORD");
    const order: Order = {
      orderId,
      items: items.map((i) => ({
        id: i.product.id,
        name: i.product.name,
        price: i.product.price,
        quantity: i.quantity,
        image: i.product.images[0],
      })),
      subtotal,
      shippingCost,
      grandTotal,
      paymentMethod,
      region,
      comuna: data.comuna,
      customer: {
        nombre: data.nombre,
        email: data.email,
        rut: data.rut,
        telefono: data.telefono,
        direccion: data.direccion,
      },
      estimatedDays,
      createdAt: new Date().toISOString(),
    };

    try {
      if (paymentMethod === "transferencia") {
        useAgent.getState().syncExternalOrderConfirmation(order);
      }
      await executePaymentGateway({
        order,
        clearCart,
        onNavigate: (path) => router.push(path),
        persistToApi: true,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error procesando el pago";
      toast("No se pudo procesar el pago", { variant: "error", description: msg, duration: 6000 });
      setIsSubmitting(false);
    }
  };

  if (!mounted || items.length === 0) {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-2xl font-bold">{mounted ? "Tu carrito está vacío" : "Cargando checkout..."}</h1>
        <p className="text-zinc-500 mt-2">
          {mounted ? "Agrega productos para continuar al checkout" : "Restaurando tu carrito"}
        </p>
        {mounted && (
          <Link href="/" className="inline-block mt-4">
            <Button variant="brand">Volver a la tienda</Button>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 grid lg:grid-cols-3 gap-6 min-w-0">
      {/* Form */}
      <div className="lg:col-span-2 min-w-0 bg-white dark:bg-[#0C1A2E] rounded-lg border p-6">
        <h1 className="text-xl font-black flex items-center gap-2">
          <Lock className="h-5 w-5" /> Checkout Seguro
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Guest Checkout — No necesitas crear cuenta. Factura B2B disponible.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Email *</label>
              <Input placeholder="empresa@correo.cl" {...register("email")} className="mt-1" />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium">RUT / DNI *</label>
              <Input placeholder="76.123.456-7" {...register("rut")} className="mt-1" />
              {errors.rut && <p className="text-xs text-red-600 mt-1">{errors.rut.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium">Nombre / Razón Social *</label>
              <Input placeholder="Llama Import SpA" {...register("nombre")} className="mt-1" />
              {errors.nombre && <p className="text-xs text-red-600 mt-1">{errors.nombre.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium">Teléfono *</label>
              <Input placeholder="+56 9 8765 4321" {...register("telefono")} className="mt-1" />
              {errors.telefono && <p className="text-xs text-red-600 mt-1">{errors.telefono.message}</p>}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Dirección *</label>
            <Input placeholder="Av. Matta 1234, Depto 5" {...register("direccion")} className="mt-1" />
            {errors.direccion && <p className="text-xs text-red-600 mt-1">{errors.direccion.message}</p>}
          </div>

          <ShippingRegionComunaSelect
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
            comunaClassName="mt-0"
            region={region}
            comuna={comunaValue}
            comunaError={errors.comuna?.message}
            onRegionChange={(v) => {
              setRegion(v);
              setValue("region", v, { shouldValidate: false });
              setValue("comuna", "", { shouldValidate: false });
              useCheckoutDraft.getState().patchDraft({ region: v, comuna: "" });
            }}
            onComunaChange={(v) => {
              setValue("comuna", v, { shouldValidate: true });
              useCheckoutDraft.getState().patchDraft({ comuna: v });
            }}
          />

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2 text-sm">
            <Truck className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold text-black">Envío: {formatCLP(shippingCost)} • {estimatedDays}</div>
              <div className="text-zinc-600 text-xs">Envío gratis RM sobre $49.990. Factura y cotización B2B disponible post-compra.</div>
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <CreditCard className="h-4 w-4" /> Método de pago
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {PAYMENT_OPTIONS.map((m) => (
                <label
                  key={m.id}
                  className={`border rounded-lg px-3.5 py-3 cursor-pointer flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-stretch sm:justify-between sm:gap-2 transition ${
                    paymentMethod === m.id
                      ? "border-[#1E4E8C] bg-[#EBF2FA] dark:border-[#F5C542] dark:bg-[#13294B] ring-1 ring-[#1E4E8C]/30 dark:ring-[#F5C542]/40"
                      : "border-slate-200 dark:border-blue-900/60 hover:border-zinc-300 dark:hover:border-blue-700"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="radio"
                      name="payment"
                      value={m.id}
                      checked={paymentMethod === m.id}
                      onChange={() => {
                        setPaymentMethod(m.id as PaymentMethod);
                        useCheckoutDraft.getState().patchDraft({ paymentMethod: m.id as PaymentMethod });
                      }}
                      className="h-4 w-4 shrink-0 accent-[#1E4E8C] dark:accent-[#F5C542]"
                    />
                    <div className="min-w-0">
                      <span className="block font-bold text-sm leading-tight truncate">{m.label}</span>
                      <span className="block sm:hidden text-xs text-zinc-500 dark:text-slate-400 leading-tight mt-0.5 truncate">{m.desc}</span>
                    </div>
                  </div>
                  {m.logo ? (
                    <span
                      data-testid="payment-option-logo-chip"
                      /* Chip oscuro obligatorio: los .webp son el arte blanco del logo. */
                      className="inline-flex h-9 sm:h-10 items-center self-center sm:self-start rounded-md border border-zinc-700/60 bg-[#163A6B] px-2.5 sm:px-3 py-1.5 shrink-0"
                    >
                      <img
                        src={m.logo}
                        alt={m.logoAlt ?? m.label}
                        width={m.logoW}
                        height={m.logoH}
                        className={m.logoClassName}
                        decoding="async"
                      />
                    </span>
                  ) : (
                    <span className="inline-flex h-9 sm:h-10 items-center gap-1.5 self-center sm:self-start rounded-md border border-slate-200 dark:border-blue-800/70 bg-slate-100 dark:bg-[#162D4D] px-2.5 sm:px-3 text-xs font-bold text-[#163A6B] dark:text-[#F5C542] shrink-0">
                      <Landmark className="h-4 w-4 shrink-0" aria-hidden />
                      <span>B2B</span>
                    </span>
                  )}
                  <span className="hidden sm:block sm:mt-auto pt-0.5 text-xs text-zinc-500 dark:text-slate-400">{m.desc}</span>
                </label>
              ))}
            </div>
          </div>

          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full bg-[#F7BC1C] hover:bg-[#E0A812] dark:bg-[#F7BC1C] dark:hover:bg-[#E0A812] text-[#0B172A] dark:text-[#0B172A] border border-[#F7BC1C] dark:border-[#F7BC1C] font-black text-base disabled:opacity-60">
            {isSubmitting ? "Procesando..." : `Pagar ${formatCLP(grandTotal)} • Pedido Seguro`}
          </Button>
        </form>
      </div>

      {/* Summary */}
      <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border p-6 h-fit min-w-0">
        <h2 className="font-bold">Resumen del pedido</h2>
        <div className="divide-y mt-4">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="py-3 flex gap-3">
              <img src={product.images[0]} alt={product.name} className="h-16 w-16 object-cover rounded border" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium line-clamp-2 leading-tight">{product.name}</div>
                <div className="text-xs text-zinc-500">Cant: {quantity}</div>
              </div>
              <div className="text-sm font-bold text-[#6b7280] dark:text-[#f9fafb]">{formatCLP(product.price * quantity)}</div>
            </div>
          ))}
        </div>
        <div className="border-t mt-4 pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="text-[#6b7280] dark:text-[#f9fafb]">{formatCLP(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Envío ({estimatedDays})</span>
            <span className={shippingCost === 0 ? "text-emerald-600 font-bold" : ""}>{shippingCost === 0 ? "GRATIS" : formatCLP(shippingCost)}</span>
          </div>
          <div className="flex justify-between font-black text-base border-t pt-2">
            <span>Total</span>
            <span className="text-[#6b7280] dark:text-[#f9fafb]">{formatCLP(grandTotal)}</span>
          </div>
        </div>
        <div className="mt-4 h-2 bg-zinc-200 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (subtotal / 49990) * 100)}%` }} />
        </div>
        <p className="text-xs text-zinc-500 mt-2 text-center">Compra protegida Llama Import • Cambios 30 días</p>
        <PaymentTrustBadges variant="light" showSecNote={false} className="mt-3" />
      </div>
    </div>
  );
}
