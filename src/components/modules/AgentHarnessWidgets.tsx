"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Check,
  FileText,
  Printer,
  ShoppingCart,
  MessageCircle,
  Plus,
  Trash2,
  X,
  ClipboardList,
  Truck,
  Store,
  MapPin,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Building2,
  Flame,
  HelpCircle,
  Shuffle,
  ShieldCheck,
  Sparkles,
  Clock,
  Calendar,
  Lightbulb,
  Wrench,
  Gauge,
  FlaskConical,
  Zap,
  BatteryCharging,
  Cpu,
  RotateCcw,
  Lock,
  CreditCard,
  Landmark,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { chileRegions, getChileShipping, products, superCategories } from "@/lib/mock-data";
import {
  buildQuoteHtml,
  buildWhatsAppSummaryUrl,
  DELIVERY_MODE_LABELS,
  FLOW_STEPS,
  fmtCLP,
  FREE_SHIPPING_RM_THRESHOLD,
  getTierUnitPrice,
} from "@/lib/llama-agent-protocol";
import { ShippingRegionComunaSelect } from "./ShippingRegionComunaSelect";
import { PAYMENT_LOGOS } from "./PaymentTrustBadges";
import { useAgent } from "@/store/agent";
import { DEFAULT_CHECKOUT_REGION, useCheckoutDraft } from "@/store/checkout-draft";
import { buildOrderFromConfirmed, executePaymentGateway } from "@/lib/checkout-client";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import type {
  AgentStepState,
  ConfirmedOrder,
  DeliveryMode,
  DeliverySlotDay,
  HarnessState,
  QuotedOption,
} from "@/lib/llama-agent-types";
import type { PaymentMethod } from "@/types";

const CAT_ICONS: Record<string, LucideIcon> = {
  Lightbulb,
  Wrench,
  Gauge,
  FlaskConical,
  Zap,
  BatteryCharging,
  ShieldCheck,
  Cpu,
};

export function AgentStepper({
  paso,
  onBack,
  disabled,
}: {
  paso: AgentStepState | null;
  onBack?: () => void;
  disabled?: boolean;
}) {
  if (!paso) return null;
  const steps = FLOW_STEPS[paso.flow];

  if (paso.step > steps.length) {
    return (
      <div className="flex items-center gap-2.5 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/50 text-sm font-bold text-emerald-800 dark:text-emerald-300">
        <span className="h-6 w-6 rounded-md bg-emerald-600 text-white grid place-items-center shrink-0">
          <Check className="h-3.5 w-3.5" />
        </span>
        <span>
          ¡Completado! {paso.flow === "mayorista" ? "Cotización mayorista emitida" : "Solicitud confirmada"}
        </span>
        <span className="ml-auto text-xs px-2 py-0.5 rounded-md bg-emerald-600 text-white">100%</span>
      </div>
    );
  }

  const pct = Math.round((paso.step / steps.length) * 100);
  const currentLabel = steps[Math.max(0, paso.step - 1)] ?? "";

  return (
    <div className="border-b border-slate-200 dark:border-blue-900/50 bg-[#F4F7FB] dark:bg-[#0B192E] px-4 py-3 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        {onBack && (
          <button
            type="button"
            disabled={disabled}
            onClick={onBack}
            title="Volver a la etapa anterior"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] text-sm font-bold text-[#163A6B] dark:text-[#F5C542] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] disabled:opacity-40 transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Atrás
          </button>
        )}
        <div className="min-w-0 flex-1 text-sm font-bold text-slate-600 dark:text-slate-300 truncate">
          {paso.step} de {steps.length} ·{" "}
          <span className="text-[#163A6B] dark:text-[#F5C542]">{currentLabel}</span>
        </div>
        <span className="shrink-0 rounded-md bg-white dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 px-2 py-0.5 text-xs font-extrabold text-[#163A6B] dark:text-[#F5C542]">
          {pct}%
        </span>
      </div>

      <div className="h-1.5 bg-slate-200 dark:bg-blue-950 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-[#ed8700] to-[#F5C542] rounded-full"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      <ol
        aria-label="Etapas de compra"
        className="flex items-center justify-between gap-2.5 pt-0.5"
      >
        {steps.map((label, idx) => {
          const num = idx + 1;
          const done = num < paso.step;
          const active = num === paso.step;
          return (
            <li
              key={label}
              title={label}
              className="flex items-center gap-2.5 flex-1 last:flex-none"
            >
              <span
                className={`h-7 w-7 rounded-md grid place-items-center text-xs font-black shrink-0 transition-transform ${
                  active
                    ? "bg-[#F5C542] text-[#0B172A] scale-105 ring-2 ring-[#1E4E8C]/30 dark:ring-[#F5C542]/40"
                    : done
                      ? "bg-[#1E4E8C] text-white"
                      : "bg-slate-200 dark:bg-blue-950 text-slate-500 dark:text-slate-400"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : num}
              </span>
              {idx < steps.length - 1 && (
                <span
                  className={`h-0.5 flex-1 rounded-full ${
                    done ? "bg-[#1E4E8C] dark:bg-[#F5C542]" : "bg-slate-200 dark:bg-blue-950"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function MissionStartCards({
  onSelect,
  disabled,
  wide = false,
  embedded = false,
}: {
  onSelect: (value: string) => void;
  disabled?: boolean;
  wide?: boolean;
  embedded?: boolean;
}) {
  const cards = [
    {
      label: "Compra rápida",
      send: "Comprar ahora",
      sub: "Paso a paso en 1 min",
      Icon: ShoppingCart,
      badge: "bg-[#1E4E8C] text-white",
    },
    {
      label: "Mayorista B2B",
      send: "Cotización mayorista B2B",
      sub: "Precios por tramo + factura",
      Icon: Building2,
      badge: "bg-[#F5C542] text-[#0B172A]",
    },
    {
      label: "Ofertas del día",
      send: "Ver ofertas LED y herramientas",
      sub: "Destacados con descuento",
      Icon: Flame,
      badge: "bg-red-600 text-white",
    },
    {
      label: "Tengo una duda",
      send: "Tengo una duda",
      sub: "Envíos, SEC, garantía",
      Icon: HelpCircle,
      badge: "bg-emerald-600 text-white",
    },
  ];

  const gridClass = embedded
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
    : wide
      ? "grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1"
      : "grid grid-cols-2 gap-2 pt-1";

  const buttonClass = embedded
    ? "group text-left rounded-xl border border-slate-200/90 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] hover:border-[#E62E04] dark:hover:border-[#F5C542] hover:bg-orange-50/40 dark:hover:bg-[#102442] hover:shadow-md px-3.5 py-3.5 min-h-[76px] flex items-center gap-3 transition-[border-color,background-color,box-shadow] disabled:cursor-wait"
    : "text-left rounded-xl border border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] hover:border-[#1E4E8C] dark:hover:border-[#F5C542] hover:shadow-md p-3 flex flex-col gap-1.5 transition-[border-color,background-color,box-shadow] disabled:cursor-wait";

  return (
    <div className={gridClass}>
      {cards.map((c) => (
        <motion.button
          key={c.label}
          type="button"
          disabled={disabled}
          initial={false}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelect(c.send)}
          className={buttonClass}
        >
          <span
            className={
              embedded
                ? `h-11 w-11 rounded-xl grid place-items-center shrink-0 shadow-sm ${c.badge}`
                : `h-8 w-8 rounded-lg grid place-items-center shrink-0 ${c.badge}`
            }
          >
            <c.Icon className={embedded ? "h-5 w-5" : "h-4 w-4"} />
          </span>
          <div className={embedded ? "min-w-0 flex-1" : undefined}>
            <div
              className={
                embedded
                  ? "text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight"
                  : "text-sm font-extrabold text-slate-900 dark:text-white leading-tight"
              }
            >
              {c.label}
            </div>
            <div
              className={
                embedded
                  ? "text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5"
                  : "text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5"
              }
            >
              {c.sub}
            </div>
          </div>
          {embedded && (
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#E62E04] dark:group-hover:text-[#F5C542] group-hover:translate-x-0.5 transition-all" />
          )}
        </motion.button>
      ))}
    </div>
  );
}

export function CategoryPickerGrid({
  onSelect,
  disabled,
  wide = false,
}: {
  onSelect: (categoryId: string, label: string) => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1" : "grid grid-cols-2 gap-1.5 pt-1"}>
      {superCategories.map((cat) => {
        const Icon = CAT_ICONS[cat.icon] ?? Cpu;
        const count = cat.subcategories.reduce((a, b) => a + b.count, 0);
        return (
          <motion.button
            key={cat.id}
            type="button"
            disabled={disabled}
            initial={false}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(`cat:${cat.id}`, cat.name)}
            className="text-left rounded-xl border border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] hover:border-[#1E4E8C] dark:hover:border-[#F5C542] hover:shadow-sm p-2 flex items-center gap-2 transition-[border-color,background-color,box-shadow] disabled:cursor-wait"
          >
            <span className={`h-8 w-8 rounded-lg grid place-items-center shrink-0 text-white ${cat.color}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-900 dark:text-white leading-tight line-clamp-2">
                {cat.name}
              </span>
              <span className="block text-xs text-slate-400">{count} ítems</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function ProductOptionCards({
  options,
  onChoose,
  onShuffle,
  onDoubt,
  disabled,
  wide = false,
}: {
  options: QuotedOption[];
  onChoose: (optionNumber: number, label: string) => void;
  onShuffle: () => void;
  onDoubt: () => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  if (!options.length) return null;

  const badgeStyles: Record<string, string> = {
    Económica: "bg-slate-100 text-slate-700 dark:bg-[#10213A] dark:text-slate-200",
    Recomendada: "bg-[#F5C542] text-[#0B172A]",
    Profesional: "bg-[#1E4E8C] text-white dark:bg-[#2563EB]",
  };

  if (wide) {
    return (
      <div className="space-y-3 pt-1">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {options.map((op) => {
            const isRec = op.label === "Recomendada";
            const handleQuickAdd = () => {
              const prod = products.find((p) => p.id === op.productId);
              if (!prod) return;
              useCart.getState().addItem(prod, 1);
              toast(`Agregado al carrito: ${prod.name}`, {
                description: "Cantidad: 1",
                variant: "success",
              });
            };
            return (
              <motion.div
                key={op.productId}
                role="button"
                tabIndex={disabled ? -1 : 0}
                initial={false}
                whileHover={disabled ? undefined : { y: -3 }}
                onClick={() => {
                  if (!disabled) {
                    onChoose(op.optionNumber, `Opción ${op.optionNumber}: ${op.name}`);
                  }
                }}
                onKeyDown={(e) => {
                  if (!disabled && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onChoose(op.optionNumber, `Opción ${op.optionNumber}: ${op.name}`);
                  }
                }}
                className={`rounded-2xl border p-3.5 flex flex-col gap-3 transition-[border-color,background-color,box-shadow] hover:shadow-md cursor-pointer ${
                  disabled ? "pointer-events-none cursor-wait" : ""
                } ${
                  isRec
                    ? "border-[#F5C542] bg-[#FFFBEB] dark:bg-[#13294B] shadow-sm"
                    : "border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] hover:border-[#1E4E8C] dark:hover:border-[#F5C542]"
                }`}
              >
                <div className="h-40 w-full rounded-xl bg-white border border-slate-100 dark:border-blue-900/60 p-3 flex items-center justify-center relative overflow-hidden">
                  <span
                    className={`absolute top-2 left-2 text-[11px] font-black uppercase px-2 py-0.5 rounded-md shadow-xs ${
                      badgeStyles[op.label] ?? badgeStyles.Económica
                    }`}
                  >
                    {isRec ? "★ Recomendada" : op.label}
                  </span>
                  {op.secCertified && (
                    <span className="absolute top-2 right-2 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 inline-flex items-center gap-0.5">
                      <ShieldCheck className="h-3 w-3" /> SEC
                    </span>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={op.image}
                    alt={op.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="truncate uppercase tracking-wide">{op.brand}</span>
                    <span className="shrink-0 px-2 py-0.5 rounded-full rounded-full-keep bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold">
                      Stock: {op.stock}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                    {op.name}
                  </div>
                  {op.warranty && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Garantía: {op.warranty}
                    </div>
                  )}
                  <div className="pt-1 mt-auto">
                    <div className="text-lg font-black text-[#163A6B] dark:text-[#F5C542] leading-tight">
                      {fmtCLP(op.total)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      ({fmtCLP(op.neto)} + IVA)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChoose(op.optionNumber, `Opción ${op.optionNumber}: ${op.name}`);
                    }}
                    className={`flex-1 h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-50 ${
                      isRec
                        ? "bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A]"
                        : "bg-[#1E4E8C] hover:bg-[#163A6B] text-white"
                    }`}
                  >
                    Elegir opción <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickAdd();
                    }}
                    title="Agregar al carrito"
                    aria-label={`Agregar ${op.name} al carrito`}
                    className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 dark:border-blue-800 bg-white dark:bg-[#10213A] hover:border-[#1E4E8C] dark:hover:border-[#F5C542] text-[#163A6B] dark:text-[#F5C542] grid place-items-center transition-colors disabled:opacity-50"
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/producto/${op.productId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="h-9 px-2.5 shrink-0 rounded-xl border border-slate-200 dark:border-blue-800 bg-white dark:bg-[#10213A] hover:border-[#1E4E8C] dark:hover:border-[#F5C542] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors"
                  >
                    Ver ficha
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={onShuffle}
            className="h-9 px-4 rounded-xl border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#0B192E] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] text-sm font-bold text-[#163A6B] dark:text-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" /> Ver otras 3 opciones
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onDoubt}
            className="h-9 px-4 rounded-xl border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#0B192E] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] text-sm font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Tengo una duda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 pt-1">
      {options.map((op) => {
        const isRec = op.label === "Recomendada";
        return (
          <motion.button
            key={op.productId}
            type="button"
            disabled={disabled}
            initial={false}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onChoose(op.optionNumber, `Opción ${op.optionNumber}: ${op.name}`)}
            className={`w-full text-left rounded-xl border p-2.5 flex gap-2.5 items-center transition-[border-color,background-color,box-shadow] disabled:cursor-wait ${
              isRec
                ? "border-[#F5C542] bg-[#FFFBEB] dark:bg-[#13294B] shadow-sm"
                : "border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] hover:border-[#1E4E8C] dark:hover:border-[#F5C542]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={op.image}
              alt={op.name}
              className="h-14 w-14 rounded-lg object-cover border border-slate-200 dark:border-blue-900 bg-white shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span
                  className={`text-xs font-black uppercase px-1.5 py-0.5 rounded ${
                    badgeStyles[op.label] ?? badgeStyles.Económica
                  }`}
                >
                  {isRec ? "★ Recomendada" : op.label}
                </span>
                {op.secCertified && (
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center gap-0.5">
                    <ShieldCheck className="h-3 w-3" /> SEC
                  </span>
                )}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                {op.name}
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-0.5">
                <div>
                  <span className="text-base font-black text-[#163A6B] dark:text-[#F5C542]">
                    {fmtCLP(op.total)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                    ({fmtCLP(op.neto)} + IVA)
                  </span>
                </div>
                <span className="text-sm font-bold text-[#1E4E8C] dark:text-[#F5C542] inline-flex items-center gap-0.5 shrink-0">
                  Elegir <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </motion.button>
        );
      })}

      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={onShuffle}
          className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#0B192E] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] text-sm font-bold text-[#163A6B] dark:text-slate-100 flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
        >
          <Shuffle className="h-3.5 w-3.5" /> Ver otras 3
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onDoubt}
          className="px-3 h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#0B192E] hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
        >
          <HelpCircle className="h-3.5 w-3.5" /> Duda
        </button>
      </div>
    </div>
  );
}

export function SchedulePickerCard({
  slots,
  onSelect,
  disabled,
  wide = false,
}: {
  slots: DeliverySlotDay[];
  onSelect: (fecha: string, bloque: string, displayLabel: string) => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  if (!slots.length) {
    return (
      <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-200">
        No hay bloques libres cargados. Escribe el día que prefieras y te ayudamos.
      </div>
    );
  }

  const activeDay = slots[Math.min(selectedDayIdx, slots.length - 1)];

  return (
    <div className="mt-2 rounded-xl border border-[#1E4E8C]/35 dark:border-[#F5C542]/45 bg-[#F4F7FB] dark:bg-[#0B192E] p-3 space-y-2.5 text-sm">
      <div className="flex items-center gap-1.5 font-bold text-[#163A6B] dark:text-[#F5C542]">
        <Calendar className="h-3.5 w-3.5" /> Elige día y bloque (2h)
      </div>

      {/* Day tabs */}
      <div className={wide ? "flex flex-wrap gap-2 pb-0.5" : "flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5"}>
        {slots.map((day, idx) => (
          <button
            key={day.fecha}
            type="button"
            disabled={disabled}
            onClick={() => setSelectedDayIdx(idx)}
            className={`${wide ? "px-3.5 py-2" : "px-2.5 py-1.5"} rounded-lg border text-sm font-bold shrink-0 transition-colors ${
              idx === selectedDayIdx
                ? "bg-[#1E4E8C] text-white border-[#1E4E8C] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#D9A314]"
                : "bg-white dark:bg-[#10213A] border-slate-200 dark:border-blue-900 text-slate-700 dark:text-slate-300 hover:border-[#1E4E8C]"
            }`}
          >
            {day.diaLabel}
          </button>
        ))}
      </div>

      {/* Time blocks grid */}
      <div className={wide ? "grid grid-cols-2 sm:grid-cols-4 gap-2" : "grid grid-cols-2 gap-1.5"}>
        {activeDay.bloques.map((bloque) => (
          <motion.button
            key={`${activeDay.fecha}-${bloque}`}
            type="button"
            disabled={disabled}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(activeDay.fecha, bloque, `${activeDay.diaLabel} · ${bloque}`)}
            className="h-10 rounded-lg border border-[#1E4E8C]/30 dark:border-[#F5C542]/40 bg-white dark:bg-[#10213A] hover:bg-[#F5C542] hover:text-[#0B172A] hover:border-[#D9A314] dark:hover:bg-[#F5C542] dark:hover:text-[#0B172A] font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" /> {bloque}
          </motion.button>
        ))}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Lun–Jue 10:00–18:00 · Vie 10:00–16:00. Despacho 24h RM o retiro en Metro República.
      </p>
    </div>
  );
}

export function QuickOptionChips({
  options,
  onSelect,
  disabled,
}: {
  options: string[];
  onSelect: (value: string) => void;
  disabled?: boolean;
}) {
  if (!options.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(opt)}
          className="px-3.5 py-2 text-sm font-semibold rounded-full bg-white dark:bg-[#10213A] text-[#163A6B] dark:text-slate-100 border border-[#1E4E8C]/40 dark:border-[#F5C542]/50 hover:bg-[#F5C542] hover:text-[#0B172A] hover:border-[#D9A314] dark:hover:bg-[#F5C542] dark:hover:text-[#0B172A] disabled:opacity-50 transition-colors shadow-sm text-left"
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function QuantityDeliveryForm({
  option,
  onSubmit,
  disabled,
}: {
  option?: QuotedOption;
  onSubmit: (payload: string) => void;
  disabled?: boolean;
}) {
  const [qty, setQty] = useState(option?.quantity ?? 1);
  const [mode, setMode] = useState<DeliveryMode>("despacho_rm");

  const product = useMemo(
    () => (option ? products.find((p) => p.id === option.productId) : undefined),
    [option]
  );

  const unitPrice = product ? getTierUnitPrice(product, qty) : option?.unitPrice ?? 0;
  const baseUnitPrice = product ? product.price : option?.unitPrice ?? 0;
  const subtotal = unitPrice * qty;
  const savings = Math.max(0, (baseUnitPrice - unitPrice) * qty);
  const freeRM = mode === "despacho_rm" && subtotal >= FREE_SHIPPING_RM_THRESHOLD;
  const freePct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_RM_THRESHOLD) * 100));
  const missingRM = Math.max(0, FREE_SHIPPING_RM_THRESHOLD - subtotal);

  const modes: Array<{ id: DeliveryMode; label: string; sub: string; Icon: typeof Truck }> = [
    {
      id: "despacho_rm",
      label: "Despacho 24h RM",
      sub: freeRM ? "¡Gratis!" : "$4.990 (gratis ≥ $49.990)",
      Icon: Truck,
    },
    { id: "envio_regiones", label: "Envío Regiones", sub: "$7.990 · 2–4 días", Icon: MapPin },
    { id: "retiro_tienda", label: "Retiro Santiago Centro", sub: "Gratis · Metro República", Icon: Store },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled) return;
        onSubmit(`entrega: cantidad=${qty} | modalidad=${mode}`);
      }}
      className="mt-2 rounded-xl border border-[#1E4E8C]/35 dark:border-[#F5C542]/45 bg-[#F4F7FB] dark:bg-[#0B192E] p-3 space-y-3 text-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#163A6B] dark:text-[#F5C542]">Cantidad y entrega</span>
        {savings > 0 && (
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Ahorras {fmtCLP(savings)}
          </span>
        )}
      </div>

      <div>
        <div className="flex items-center gap-1.5 mb-2">
          {[1, 3, 5, 10, 20].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setQty(preset)}
              className={`px-2.5 py-1 rounded-md text-sm font-bold border transition-colors ${
                qty === preset
                  ? "bg-[#1E4E8C] text-white border-[#1E4E8C] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#D9A314]"
                  : "bg-white dark:bg-[#10213A] border-slate-200 dark:border-blue-900 text-slate-600 dark:text-slate-300"
              }`}
            >
              x{preset}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="h-9 w-9 rounded border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] font-bold"
          >
            -
          </button>
          <input
            type="number"
            min={1}
            max={999}
            value={qty}
            onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || "1", 10) || 1))}
            className="h-9 w-16 text-center rounded border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] font-bold"
          />
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(999, q + 1))}
            className="h-9 w-9 rounded border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] font-bold"
          >
            +
          </button>
          <span className="ml-auto font-black text-base text-[#163A6B] dark:text-[#F5C542]">
            {fmtCLP(subtotal)}
          </span>
        </div>
        {product?.tierPrices && product.tierPrices.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {product.tierPrices.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => setQty(t.minQty)}
                className={`px-2.5 py-1 rounded border text-xs font-semibold ${
                  qty >= t.minQty
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-[#10213A] border-slate-200 dark:border-blue-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t.label}: {fmtCLP(t.price)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live free shipping progress */}
      {mode === "despacho_rm" && (
        <div className="rounded-lg bg-white dark:bg-[#10213A] border border-slate-200 dark:border-blue-900/60 p-2 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            {freeRM ? (
              <span className="text-emerald-600 dark:text-emerald-400">
                ¡Envío gratis RM desbloqueado!
              </span>
            ) : (
              <span className="text-slate-600 dark:text-slate-300">
                Te faltan <b>{fmtCLP(missingRM)}</b> para envío gratis RM
              </span>
            )}
            <span className="text-[#1E4E8C] dark:text-[#F5C542]">{freePct}%</span>
          </div>
          <div className="h-1.5 bg-slate-200 dark:bg-blue-950 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${
                freeRM ? "bg-emerald-500" : "bg-gradient-to-r from-[#ed8700] to-[#F5C542]"
              }`}
              initial={false}
              animate={{ width: `${freePct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        {modes.map(({ id, label, sub, Icon }) => (
          <label
            key={id}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 cursor-pointer transition-colors ${
              mode === id
                ? "border-[#1E4E8C] bg-[#EBF2FA] dark:border-[#F5C542] dark:bg-[#13294B]"
                : "border-slate-200 dark:border-blue-900/50 bg-white dark:bg-[#10213A]"
            }`}
          >
            <input
              type="radio"
              name="deliveryMode"
              checked={mode === id}
              onChange={() => setMode(id)}
              className="accent-[#1E4E8C] dark:accent-[#F5C542]"
            />
            <Icon className="h-3.5 w-3.5 text-[#1E4E8C] dark:text-[#F5C542] shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-100">{label}</span>
            <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{sub}</span>
          </label>
        ))}
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="w-full h-10 rounded-lg bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A] border border-[#D9A314] font-bold text-sm disabled:opacity-50 transition-colors flex items-center justify-center gap-1"
      >
        Siguiente: elegir horario <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}

export function WholesaleVolumeForm({
  suggestedOptions,
  onSubmit,
  disabled,
}: {
  suggestedOptions: QuotedOption[];
  onSubmit: (payload: string) => void;
  disabled?: boolean;
}) {
  const pool = useMemo(() => {
    const ids = new Set(suggestedOptions.map((o) => o.productId));
    const first = products.filter((p) => ids.has(p.id));
    const rest = products.filter((p) => !ids.has(p.id)).slice(0, 15);
    return [...first, ...rest];
  }, [suggestedOptions]);

  const [rows, setRows] = useState<Array<{ productId: string; quantity: number }>>(() => [
    { productId: pool[0]?.id ?? "p001", quantity: 10 },
  ]);
  const [documento, setDocumento] = useState<"factura" | "boleta">("factura");

  const summary = useMemo(() => {
    let total = 0;
    let savings = 0;
    for (const r of rows) {
      const p = pool.find((item) => item.id === r.productId);
      if (!p) continue;
      const unit = getTierUnitPrice(p, r.quantity);
      total += unit * r.quantity;
      savings += Math.max(0, (p.price - unit) * r.quantity);
    }
    return { total, savings };
  }, [rows, pool]);

  const addRow = () =>
    setRows((r) => [...r, { productId: pool[r.length % pool.length]?.id ?? "p001", quantity: 5 }]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled) return;
        const encoded = rows.map((r) => `${r.productId}:${Math.max(1, r.quantity)}`).join(",");
        onSubmit(`volumen_b2b: items=${encoded} | documento=${documento}`);
      }}
      className="mt-2 rounded-xl border border-[#1E4E8C]/35 dark:border-[#F5C542]/45 bg-[#F4F7FB] dark:bg-[#0B192E] p-3 space-y-2.5 text-sm"
    >
      <div className="flex items-center justify-between">
        <span className="font-bold text-[#163A6B] dark:text-[#F5C542]">Productos y volumen B2B</span>
        {summary.savings > 0 && (
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Ahorras {fmtCLP(summary.savings)}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <select
              value={row.productId}
              onChange={(e) =>
                setRows((curr) => curr.map((r, i) => (i === idx ? { ...r, productId: e.target.value } : r)))
              }
              className="flex-1 min-w-0 h-9 rounded border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2 text-sm"
            >
              {pool.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name.slice(0, 36)} ({fmtCLP(p.price)})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={9999}
              value={row.quantity}
              onChange={(e) =>
                setRows((curr) =>
                  curr.map((r, i) =>
                    i === idx ? { ...r, quantity: Math.max(1, parseInt(e.target.value || "1", 10) || 1) } : r
                  )
                )
              }
              aria-label="Cantidad"
              className="w-16 h-9 rounded border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] text-center font-bold"
            />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => setRows((curr) => curr.filter((_, i) => i !== idx))}
                className="p-1.5 text-slate-400 hover:text-red-500"
                aria-label="Quitar ítem"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="w-full h-9 rounded border border-dashed border-slate-300 dark:border-blue-800 text-sm font-semibold flex items-center justify-center gap-1 hover:bg-white dark:hover:bg-[#10213A]"
      >
        <Plus className="h-3.5 w-3.5" /> Agregar otro producto
      </button>

      <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white dark:bg-[#10213A] border border-slate-200 dark:border-blue-900">
        <span className="text-sm text-slate-600 dark:text-slate-300">Subtotal estimado c/IVA</span>
        <span className="font-black text-base text-[#163A6B] dark:text-[#F5C542]">
          {fmtCLP(summary.total)}
        </span>
      </div>

      <div className="flex gap-2">
        {(["factura", "boleta"] as const).map((doc) => (
          <label
            key={doc}
            className={`flex-1 text-center py-1.5 rounded border cursor-pointer font-semibold ${
              documento === doc
                ? "bg-[#1E4E8C] text-white border-[#1E4E8C] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#D9A314]"
                : "bg-white dark:bg-[#10213A] border-slate-200 dark:border-blue-900 text-slate-600 dark:text-slate-300"
            }`}
          >
            <input
              type="radio"
              name="docB2B"
              checked={documento === doc}
              onChange={() => setDocumento(doc)}
              className="sr-only"
            />
            {doc === "factura" ? "Factura B2B" : "Boleta"}
          </label>
        ))}
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="w-full h-10 rounded-lg bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A] border border-[#D9A314] font-bold disabled:opacity-50 flex items-center justify-center gap-1"
      >
        Siguiente: elegir horario <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}

export function CustomerDataForm({
  isB2B,
  lead,
  items,
  deliveryMode = "despacho_rm",
  onOpenWebCheckout,
  onSubmit,
  disabled,
}: {
  isB2B: boolean;
  lead: HarnessState["lead"];
  items?: Array<{ productId: string; quantity: number }>;
  deliveryMode?: DeliveryMode;
  onOpenWebCheckout?: () => void;
  onSubmit: (payload: string) => void;
  disabled?: boolean;
}) {
  const draft = useCheckoutDraft();
  const patchDraft = useCheckoutDraft((s) => s.patchDraft);

  const initialRegion = useMemo(() => {
    const candidate = draft.region || lead.region || DEFAULT_CHECKOUT_REGION;
    return chileRegions.some((r) => r.name === candidate) ? candidate : DEFAULT_CHECKOUT_REGION;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [email, setEmail] = useState(draft.email || lead.correo || "");
  const [razonSocial, setRazonSocial] = useState(draft.razonSocial || lead.razonSocial || "");
  const [rut, setRut] = useState(draft.rut || lead.rut || "");
  const [nombre, setNombre] = useState(draft.nombre || lead.nombre || "");
  const [telDigits, setTelDigits] = useState(() =>
    String(draft.telefono || lead.telefono || "")
      .replace(/\D/g, "")
      .replace(/^569|^56/, "")
      .slice(-8)
  );
  const [region, setRegion] = useState(initialRegion);
  const [comuna, setComuna] = useState(() => {
    const candidate = draft.comuna || lead.comuna || "";
    const reg = chileRegions.find((r) => r.name === initialRegion);
    return reg?.communes.includes(candidate) ? candidate : "";
  });
  const [direccion, setDireccion] = useState(draft.direccion || lead.direccion || "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    draft.paymentMethod || lead.paymentMethod || (isB2B ? "transferencia" : "webpay")
  );
  const [error, setError] = useState("");

  const displayTel = telDigits.length > 4 ? `${telDigits.slice(0, 4)} ${telDigits.slice(4)}` : telDigits;

  const subtotal = useMemo(() => {
    if (items && items.length > 0) {
      let sum = 0;
      for (const it of items) {
        const prod = products.find((p) => p.id === it.productId || p.sku === it.productId);
        if (prod) sum += getTierUnitPrice(prod, it.quantity) * it.quantity;
      }
      return sum;
    }
    return useCart.getState().total();
  }, [items]);

  const shippingInfo = useMemo(() => {
    if (deliveryMode === "retiro_tienda") {
      return { cost: 0, estimatedDays: "Retiro en el día · Metro República" };
    }
    return getChileShipping(region, subtotal);
  }, [deliveryMode, region, subtotal]);

  const grandTotal = subtotal + shippingInfo.cost;

  const paymentOptions: Array<{
    id: PaymentMethod;
    label: string;
    desc: string;
    logo?: string;
    logoAlt?: string;
    logoW?: number;
    logoH?: number;
    logoClassName?: string;
  }> = [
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
      desc: "Mercado Libre · Cuotas",
      logo: PAYMENT_LOGOS.mercadopago.src,
      logoAlt: PAYMENT_LOGOS.mercadopago.alt,
      logoW: PAYMENT_LOGOS.mercadopago.w,
      logoH: PAYMENT_LOGOS.mercadopago.h,
      logoClassName: PAYMENT_LOGOS.mercadopago.className,
    },
    { id: "transferencia", label: "Transferencia B2B", desc: "Factura" },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled) return;
        const cleanEmail = email.trim();
        const cleanRut = rut.trim();
        const cleanNombre = nombre.trim();
        const cleanRazon = razonSocial.trim();
        const cleanDireccion = direccion.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          setError("Ingresa un email válido.");
          return;
        }
        if (cleanRut.length < 8) {
          setError("Ingresa un RUT / DNI válido.");
          return;
        }
        if (isB2B && cleanRazon.length < 2) {
          setError("Ingresa la razón social de tu empresa.");
          return;
        }
        if (cleanNombre.length < 2) {
          setError("Ingresa tu nombre completo.");
          return;
        }
        if (telDigits.length !== 8) {
          setError("El celular debe tener 8 dígitos después de +56 9.");
          return;
        }
        if (cleanDireccion.length < 5) {
          setError("Ingresa la dirección de entrega.");
          return;
        }
        if (!comuna.trim()) {
          setError("Selecciona una comuna.");
          return;
        }
        setError("");
        const phoneFull = `+56 9 ${displayTel}`;
        patchDraft({
          email: cleanEmail,
          rut: cleanRut,
          nombre: cleanNombre,
          razonSocial: cleanRazon,
          telefono: phoneFull,
          region,
          comuna,
          direccion: cleanDireccion,
          paymentMethod,
        });
        const prefix = isB2B ? "datos_b2b" : "datos";
        const parts = [
          `correo=${cleanEmail}`,
          isB2B && cleanRazon ? `razon=${cleanRazon}` : "",
          `rut=${cleanRut}`,
          `nombre=${cleanNombre}`,
          `telefono=${phoneFull}`,
          `region=${region}`,
          `comuna=${comuna}`,
          `direccion=${cleanDireccion}`,
          `documento=${isB2B ? "factura" : lead.documento ?? "boleta"}`,
          `pago=${paymentMethod}`,
        ].filter(Boolean);
        onSubmit(`${prefix}: ${parts.join(" | ")}`);
      }}
      className="mt-2 rounded-xl border border-[#1E4E8C]/35 dark:border-[#F5C542]/45 bg-[#F4F7FB] dark:bg-[#0B192E] p-3.5 space-y-3 text-sm"
    >
      <div>
        <div className="font-black text-base text-[#163A6B] dark:text-[#F5C542] flex items-center gap-1.5">
          <Lock className="h-4 w-4 shrink-0" />
          {isB2B ? "Checkout Seguro B2B" : "Checkout Seguro"}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Guest Checkout — No necesitas crear cuenta. Factura B2B disponible.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Email *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              const v = e.target.value;
              setEmail(v);
              patchDraft({ email: v });
            }}
            placeholder="empresa@correo.cl"
            required
            className="w-full h-9 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            RUT / DNI *
          </label>
          <input
            value={rut}
            onChange={(e) => {
              const v = e.target.value;
              setRut(v);
              patchDraft({ rut: v });
            }}
            placeholder="76.123.456-7"
            required
            className="w-full h-9 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        {isB2B && (
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Razón Social *
            </label>
            <input
              value={razonSocial}
              onChange={(e) => {
                const v = e.target.value;
                setRazonSocial(v);
                patchDraft({ razonSocial: v });
              }}
              placeholder="Llama Import SpA"
              required
              className="w-full h-9 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {isB2B ? "Nombre contacto *" : "Nombre / Razón Social *"}
          </label>
          <input
            value={nombre}
            onChange={(e) => {
              const v = e.target.value;
              setNombre(v);
              patchDraft({ nombre: v });
            }}
            placeholder={isB2B ? "Juan Pérez" : "Llama Import SpA"}
            required
            className="w-full h-9 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Teléfono *
          </label>
          <div className="flex items-stretch rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] overflow-hidden">
            <span className="px-2 flex items-center bg-slate-200 dark:bg-[#162D4D] text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
              +56 9
            </span>
            <input
              value={displayTel}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
                setTelDigits(digits);
                const formatted = digits.length > 4 ? `${digits.slice(0, 4)} ${digits.slice(4)}` : digits;
                patchDraft({ telefono: digits ? `+56 9 ${formatted}` : "" });
              }}
              placeholder="1234 5678"
              inputMode="numeric"
              required
              className="flex-1 min-w-0 h-9 px-2 bg-transparent outline-none text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          Dirección *
        </label>
        <input
          value={direccion}
          onChange={(e) => {
            const v = e.target.value;
            setDireccion(v);
            patchDraft({ direccion: v });
          }}
          placeholder="Av. Matta 1234, Depto 5"
          required
          className="w-full h-9 rounded-md border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] px-2.5 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      <ShippingRegionComunaSelect
        className="grid grid-cols-1 sm:grid-cols-2 gap-2"
        comunaClassName="!mt-0"
        region={region}
        comuna={comuna}
        onRegionChange={(v) => {
          setRegion(v);
          const reg = chileRegions.find((r) => r.name === v);
          const nextComuna = reg?.communes.includes(comuna) ? comuna : "";
          setComuna(nextComuna);
          patchDraft({ region: v, comuna: nextComuna });
        }}
        onComunaChange={(v) => {
          setComuna(v);
          patchDraft({ comuna: v });
        }}
      />

      <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 rounded-lg p-2.5 flex gap-2 text-sm">
        <Truck className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="font-bold text-slate-900 dark:text-amber-200">
            Envío: {shippingInfo.cost === 0 ? "GRATIS" : fmtCLP(shippingInfo.cost)} • {shippingInfo.estimatedDays}
          </div>
          <div className="text-slate-600 dark:text-amber-100/80 text-xs">
            Envío gratis RM sobre {fmtCLP(FREE_SHIPPING_RM_THRESHOLD)}. Factura y cotización B2B disponible post-compra.
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-blue-900/70 bg-white dark:bg-[#10213A] px-3.5 py-3 space-y-2">
        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <CreditCard className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542]" /> Método de pago
        </div>
        <div className="flex flex-col gap-2">
          {paymentOptions.map((m) => (
            <label
              key={m.id}
              className={`border rounded-lg px-3 py-2.5 cursor-pointer flex items-center justify-between gap-2.5 transition-colors ${
                paymentMethod === m.id
                  ? "border-[#1E4E8C] bg-[#EBF2FA] dark:border-[#F5C542] dark:bg-[#13294B] ring-1 ring-[#1E4E8C]/30 dark:ring-[#F5C542]/40"
                  : "border-slate-200 dark:border-blue-900/60 hover:border-slate-300 dark:hover:border-blue-700"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <input
                  type="radio"
                  name="agent-payment"
                  value={m.id}
                  checked={paymentMethod === m.id}
                  onChange={() => {
                    setPaymentMethod(m.id);
                    patchDraft({ paymentMethod: m.id });
                  }}
                  className="h-4 w-4 shrink-0 accent-[#1E4E8C] dark:accent-[#F5C542]"
                />
                <div className="min-w-0">
                  <span className="block font-bold text-[13px] leading-tight text-slate-900 dark:text-slate-100 truncate">
                    {m.label}
                  </span>
                  <span className="block text-[11px] leading-tight text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {m.desc}
                  </span>
                </div>
              </div>
              {m.logo ? (
                <span
                  data-testid="agent-payment-option-logo-chip"
                  className="inline-flex h-8 items-center rounded-md border border-zinc-700/60 bg-[#163A6B] px-2 py-1 shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.logo}
                    alt={m.logoAlt ?? m.label}
                    width={m.logoW}
                    height={m.logoH}
                    className="h-5 w-auto max-w-[88px] object-contain"
                    decoding="async"
                  />
                </span>
              ) : (
                <span className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 dark:border-blue-800/70 bg-slate-100 dark:bg-[#162D4D] px-2.5 text-[11px] font-bold text-[#163A6B] dark:text-[#F5C542] shrink-0">
                  <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>B2B</span>
                </span>
              )}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400 font-medium">{error}</p>}

      <button
        type="submit"
        disabled={disabled}
        className={`w-full h-10 rounded-lg bg-[#F7BC1C] hover:bg-[#E0A812] dark:bg-[#F7BC1C] dark:hover:bg-[#E0A812] text-[#0B172A] dark:text-[#0B172A] border border-[#F7BC1C] dark:border-[#F7BC1C] font-black text-sm disabled:opacity-80 transition-colors inline-flex items-center justify-center gap-2 ${
          disabled ? "shimmer" : ""
        }`}
      >
        {disabled ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            <span>
              {paymentMethod === "webpay"
                ? "Redirigiendo a WebPay..."
                : paymentMethod === "mercadopago"
                  ? "Redirigiendo a Mercado Pago..."
                  : "Confirmando pedido..."}
            </span>
          </>
        ) : grandTotal > 0 ? (
          `Confirmar y Pagar ${fmtCLP(grandTotal)} · Pedido Seguro`
        ) : isB2B ? (
          "Emitir cotización B2B"
        ) : (
          "Confirmar pedido seguro"
        )}
      </button>

      {onOpenWebCheckout && (
        <button
          type="button"
          onClick={onOpenWebCheckout}
          className="w-full text-center text-xs font-semibold text-[#1E4E8C] dark:text-[#F5C542] hover:underline py-1"
        >
          ¿Prefieres completar en la página de checkout?
        </button>
      )}
    </form>
  );
}

export function OrderConfirmCard({
  order,
  onPreview,
  onRestart,
  paymentPending = false,
  redirecting = false,
  paymentError = null,
}: {
  order: ConfirmedOrder;
  onPreview: (order: ConfirmedOrder) => void;
  onRestart?: () => void;
  paymentPending?: boolean;
  redirecting?: boolean;
  paymentError?: string | null;
}) {
  const router = useRouter();
  const clearCart = useCart((s) => s.clearCart);
  const [paying, setPaying] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(order.paymentMethod);

  useEffect(() => {
    setSelectedMethod(order.paymentMethod);
  }, [order.folio, order.paymentMethod]);

  const effectiveError = localError || paymentError;

  const waUrl = buildWhatsAppSummaryUrl(order);
  const printQuote = () => {
    const win = window.open("", "_blank", "width=900,height=780");
    if (!win) return;
    win.document.open();
    win.document.write(buildQuoteHtml(order));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
  };

  const handleCompletePayment = async () => {
    if (paying || redirecting) return;
    setLocalError(null);
    setPaying(true);
    try {
      const builtOrder = buildOrderFromConfirmed({
        ...order,
        paymentMethod: selectedMethod,
      });
      useCheckoutDraft.getState().patchDraft({ paymentMethod: selectedMethod });
      if (selectedMethod === "transferencia") {
        useAgent.getState().syncExternalOrderConfirmation(builtOrder);
      }
      await executePaymentGateway({
        order: builtOrder,
        clearCart,
        onNavigate: (path) => router.push(path),
        persistToApi: true,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error procesando el pago";
      setLocalError(msg);
      toast("No se pudo iniciar el pago", { variant: "error", description: msg, duration: 6000 });
      setPaying(false);
    }
  };

  const isBusy = paying || redirecting;
  const primaryCtaLabel = isBusy
    ? "Redirigiendo..."
    : selectedMethod === "transferencia"
      ? "Confirmar B2B"
      : `Pagar ${fmtCLP(order.grandTotal)}`;

  const confirmedPaymentLabel =
    order.paymentMethod === "webpay"
      ? "Pagado · WebPay"
      : order.paymentMethod === "mercadopago"
        ? "Pagado · Mercado Pago"
        : "Transferencia B2B";

  const methodTabs: Array<{ id: PaymentMethod; label: string }> = [
    { id: "webpay", label: "WebPay" },
    { id: "mercadopago", label: "Mercado Pago" },
    { id: "transferencia", label: "Transferencia B2B" },
  ];

  return (
    <motion.div
      initial={false}
      className="mt-2 rounded-xl border-2 border-[#1E4E8C] dark:border-[#F5C542] bg-white dark:bg-[#0B192E] p-3 space-y-2.5 text-sm shadow-lg"
    >
      <div className="flex items-center gap-2 bg-[#EBF2FA] dark:bg-[#13294B] -m-3 mb-2 p-2.5 rounded-t-[10px] border-b border-slate-200 dark:border-blue-900/50">
        <span
          className={`h-7 w-7 rounded-full rounded-full-keep grid place-items-center shrink-0 ${
            paymentPending
              ? "bg-amber-400 text-[#0B172A]"
              : "bg-emerald-600 text-white"
          }`}
        >
          {paymentPending ? <Clock className="h-4 w-4" /> : <Check className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-black text-[#163A6B] dark:text-[#F5C542] truncate">
            {paymentPending
              ? `Pago pendiente · Folio ${order.folio}`
              : `¡Listo! Folio ${order.folio}`}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Total {fmtCLP(order.grandTotal)} c/IVA · {DELIVERY_MODE_LABELS[order.deliveryMode]}
          </div>
        </div>
        {!paymentPending && (
          <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full rounded-full-keep bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {confirmedPaymentLabel}
          </span>
        )}
      </div>

      {paymentPending && (
        <>
          {redirecting && (
            <div className="rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 px-3 py-2 text-xs font-semibold text-[#163A6B] dark:text-blue-200 flex items-center gap-2">
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-[#1E4E8C] dark:text-[#F5C542] shrink-0"
                aria-hidden="true"
              />
              <span>Redirigiendo a la pasarela de pago...</span>
            </div>
          )}

          {effectiveError && (
            <div className="rounded-lg border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/35 px-3 py-2 text-xs font-semibold text-red-800 dark:text-red-200">
              {effectiveError}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 dark:border-blue-900/60 bg-slate-50 dark:bg-[#091527] p-2 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Medio de pago:
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {methodTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setLocalError(null);
                    setSelectedMethod(tab.id);
                  }}
                  className={`h-8 px-1.5 rounded-md text-[11px] font-bold border transition-colors truncate disabled:opacity-50 ${
                    selectedMethod === tab.id
                      ? "bg-[#1E4E8C] text-white border-[#1E4E8C] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#D9A314]"
                      : "bg-white dark:bg-[#10213A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-blue-800/70 hover:border-[#1E4E8C]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleCompletePayment()}
              className={`h-9 rounded-lg bg-[#F7BC1C] hover:bg-[#E0A812] text-[#0B172A] border border-[#F7BC1C] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-80 transition-colors ${
                isBusy ? "shimmer" : ""
              }`}
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">{primaryCtaLabel}</span>
            </button>
            <Link
              href="/checkout"
              className="h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] font-semibold text-xs sm:text-sm text-[#163A6B] dark:text-[#F5C542] flex items-center justify-center gap-1 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] transition-colors"
            >
              Ir al checkout
            </Link>
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onPreview(order)}
          className="h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-[#F4F7FB] dark:bg-[#10213A] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D]"
        >
          <FileText className="h-3.5 w-3.5" /> Ver cotización
        </button>
        <button
          type="button"
          onClick={printQuote}
          className="h-9 rounded-lg bg-[#1E4E8C] hover:bg-[#163A6B] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1"
        >
          <Printer className="h-3.5 w-3.5" /> Guardar PDF
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 rounded-lg bg-[#25D366] hover:bg-[#128C7E] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" /> Enviar a WhatsApp
        </a>
        {onRestart ? (
          <button
            type="button"
            onClick={onRestart}
            className="h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm hover:border-[#1E4E8C] dark:hover:border-[#F5C542] flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" /> Nueva compra
          </button>
        ) : (
          <Link
            href={`/checkout/success?gateway=${order.paymentMethod}`}
            className="h-9 rounded-lg border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm hover:border-[#1E4E8C] dark:hover:border-[#F5C542] flex items-center justify-center gap-1.5 transition-colors"
          >
            Ver comprobante
          </Link>
        )}
      </div>
    </motion.div>
  );
}

export function QuotePreviewModal({
  order,
  onClose,
}: {
  order: ConfirmedOrder | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [order, onClose]);

  if (!order) return null;
  const html = buildQuoteHtml(order);

  const printQuote = () => {
    const win = window.open("", "_blank", "width=900,height=780");
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-[#191919]/75 dark:bg-[#060D1A]/80 backdrop-blur-sm p-3 md:p-6 flex items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Cotización ${order.folio}`}
    >
      <div
        className="w-full max-w-4xl h-[90vh] bg-[#F5F5F5] dark:bg-[#0C1A2E] rounded-2xl border border-slate-200/80 dark:border-blue-900/70 overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#E62E04] via-[#FF6A3D] to-[#F5C542] shrink-0" />
        <div className="bg-white dark:bg-[#0C1A2E] px-4 py-3 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-900/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#FFF5F0] dark:bg-[#10213A] border border-[#FFE0D4] dark:border-blue-800/70 p-1 flex items-center justify-center shrink-0">
              <Image
                src="/logo1.png"
                alt="Llama Import"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="font-black text-[15px] sm:text-[16px] tracking-tight truncate">
                  <span className="text-[#E62E04] dark:text-[#FF5A36]">LLAMA</span>{" "}
                  <span className="text-[#191919] dark:text-white">IMPORT</span>
                </div>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full rounded-full-keep bg-[#FFEBE6] text-[#E62E04] dark:bg-red-950/60 dark:text-red-300 text-[10px] font-black uppercase tracking-wide shrink-0">
                  {order.flow === "mayorista" ? "Cotización B2B" : "Resumen de Pedido"}
                </span>
              </div>
              <div className="text-[12px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                Folio {order.folio} · Total {fmtCLP(order.grandTotal)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={printQuote}
              className="h-9 px-4 rounded-full rounded-full-keep bg-[#E62E04] hover:bg-[#CC2803] dark:bg-[#F5C542] dark:hover:bg-[#E5AF1E] text-white dark:text-[#0B172A] text-[13px] font-black inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-full rounded-full-keep bg-slate-100 hover:bg-slate-200 dark:bg-[#10213A] dark:hover:bg-[#162D4D] border border-slate-200/80 dark:border-blue-800/70 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Cerrar vista previa"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <iframe
          title={`Vista previa ${order.folio}`}
          srcDoc={html}
          className="flex-1 w-full bg-[#F5F5F5] border-0"
        />
      </div>
    </div>
  );
}

export function AgentLeadDrawer({
  state,
  onPreviewOrder,
}: {
  state: HarnessState;
  onPreviewOrder: (order: ConfirmedOrder) => void;
}) {
  const leadEntries = Object.entries(state.lead).filter(([, v]) => Boolean(v));
  const labels: Record<string, string> = {
    nombre: "Nombre",
    razonSocial: "Empresa",
    rut: "RUT",
    telefono: "Celular",
    correo: "Correo",
    region: "Región",
    comuna: "Comuna",
    direccion: "Dirección",
    tipo: "Tipo",
    documento: "Documento",
    paymentMethod: "Pago",
    busqueda: "Búsqueda",
    categoria: "Categoría",
    detalle: "Producto",
    deliveryMode: "Entrega",
    fecha: "Fecha",
    hora: "Bloque",
  };

  return (
    <div className="max-h-52 overflow-y-auto px-3 py-2.5 bg-[#EBF2FA] dark:bg-[#0B192E] border-b border-slate-200 dark:border-blue-900/50 text-sm space-y-2">
      <div className="flex items-center gap-1.5 font-bold text-[#163A6B] dark:text-[#F5C542]">
        <ClipboardList className="h-3.5 w-3.5" /> Datos capturados ({leadEntries.length})
      </div>
      {leadEntries.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Aún sin datos. Se llenan automáticamente al avanzar.
        </p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-sm">
          {leadEntries.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate-500 dark:text-slate-400 font-medium">{labels[k] ?? k}:</dt>
              <dd className="text-slate-900 dark:text-slate-100 truncate">{String(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {state.confirmedOrders.length > 0 && (
        <div className="pt-1.5 border-t border-slate-300/60 dark:border-blue-900/60 space-y-1">
          <div className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
            Confirmados ({state.confirmedOrders.length})
          </div>
          {state.confirmedOrders.map((o) => (
            <button
              key={o.folio}
              type="button"
              onClick={() => onPreviewOrder(o)}
              className="w-full text-left flex items-center justify-between px-2 py-1.5 rounded bg-white dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/60 hover:border-[#1E4E8C] text-sm"
            >
              <span className="font-bold truncate">{o.folio}</span>
              <span className="font-black text-[#163A6B] dark:text-[#F5C542]">{fmtCLP(o.grandTotal)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
