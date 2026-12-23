import type { Metadata } from "next";
import Link from "next/link";
import {
  Truck,
  MapPin,
  TrainFront,
  Clock,
  CheckCircle2,
  Package,
  Store,
  LifeBuoy,
  Tag,
} from "lucide-react";
import { chileRegionCosts, type ChileRegionZone } from "@/lib/mock-data";
import { formatCLP } from "@/lib/utils";
import { ShippingCalculatorCard } from "@/components/modules/ShippingCalculatorCard";
import { Button } from "@/components/ui/button";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://llamaimport.cl").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Envíos y Retiros",
  description:
    "Conoce nuestras tarifas de despacho a las 16 regiones de Chile, envío gratis en RM sobre $49.990 y retiro gratuito en Santiago Centro (Metro República).",
  alternates: { canonical: `${SITE_URL}/envios-retiros` },
};

const ZONE_META: {
  zone: ChileRegionZone;
  label: string;
  regions: string;
  note?: string;
}[] = [
  {
    zone: "rm",
    label: "Región Metropolitana",
    regions: "Santiago y comunas RM",
    note: "Gratis sobre $49.990",
  },
  {
    zone: "central",
    label: "Zona Central",
    regions: "Valparaíso, O'Higgins, Maule",
  },
  {
    zone: "norte",
    label: "Zona Norte",
    regions: "Arica y Parinacota a Coquimbo",
  },
  {
    zone: "sur",
    label: "Zona Sur",
    regions: "Ñuble a Los Lagos",
  },
  {
    zone: "extremo",
    label: "Zonas Extremas",
    regions: "Aysén y Magallanes",
  },
];

const PICKUP_STEPS = [
  {
    step: "1",
    title: "Realiza tu compra online",
    desc: "Agrega tus productos al carrito y finaliza el pago por WebPay, Mercado Pago o Transferencia B2B.",
  },
  {
    step: "2",
    title: "Espera confirmación",
    desc: "Te avisaremos por email o WhatsApp cuando tu pedido esté embalado y listo para entrega.",
  },
  {
    step: "3",
    title: "Retira cerca de Metro República",
    desc: "Preséntate con tu número de pedido y cédula de identidad en Santiago Centro dentro del horario de atención.",
  },
];

export default function EnviosRetirosPage() {
  return (
    <div className="container py-8 space-y-8">
      {/* Hero */}
      <section className="rounded-lg bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] dark:from-[#0B192E] dark:via-[#10213A] dark:to-[#162D4D] text-white p-6 md:p-8 border border-white/15 dark:border-blue-900/60 shadow-sm">
        <div className="flex items-start gap-4 max-w-3xl">
          <div className="h-12 w-12 rounded-lg bg-[#F5C542] text-[#0B172A] flex items-center justify-center shrink-0">
            <Truck className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/15 border border-white/25 text-[#F5C542]">
              Despacho Nacional
            </span>
            <h1 className="text-2xl md:text-3xl font-black leading-tight">
              Envíos &amp; Retiros
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              Despachamos a las 16 regiones de Chile con seguimiento y tarifas claras.
              También puedes retirar gratis en nuestro punto de entrega en Santiago Centro.
            </p>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 space-y-2">
          <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            Envío gratis RM sobre {formatCLP(49990)}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">
            Para pedidos en la Región Metropolitana desde {formatCLP(49990)}, el despacho no tiene costo.
          </p>
        </div>

        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 space-y-2">
          <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
            <Package className="h-5 w-5" />
          </div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            Cobertura 16 regiones
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">
            Enviamos desde Arica hasta Punta Arenas en embalaje reforzado para herramientas e iluminación.
          </p>
        </div>

        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 space-y-2">
          <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
            <Store className="h-5 w-5" />
          </div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            Retiro gratis en tienda
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">
            Santiago Centro · Metro República. Retira sin costo esperando confirmación previa.
          </p>
        </div>
      </section>

      {/* Tabla de tarifas por zona */}
      <section className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 overflow-hidden">
        <div className="p-5 md:p-6 border-b border-slate-200 dark:border-blue-900/60">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Tarifas y plazos por zona
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Plazos expresados en días hábiles desde la confirmación del pago.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-[#10213A] border-b border-slate-200 dark:border-blue-900/60 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="px-5 py-3.5 font-bold">Zona</th>
                <th className="px-5 py-3.5 font-bold">Regiones incluidas</th>
                <th className="px-5 py-3.5 font-bold">Plazo estimado</th>
                <th className="px-5 py-3.5 font-bold text-right">Tarifa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-blue-900/50">
              {ZONE_META.map((item) => {
                const info = chileRegionCosts[item.zone];
                return (
                  <tr
                    key={item.zone}
                    className="hover:bg-slate-50 dark:hover:bg-[#10213A]/60 transition-colors"
                  >
                    <td className="px-5 py-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {item.label}
                      {item.note && (
                        <span className="ml-2 inline-block text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                          {item.note}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                      {item.regions}
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {info.estimatedDays}
                    </td>
                    <td className="px-5 py-4 font-black text-right text-[#163A6B] dark:text-[#F5C542] whitespace-nowrap">
                      {formatCLP(info.cost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Simulador */}
      <ShippingCalculatorCard />

      {/* Retiro en tienda */}
      <section className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-blue-900/50 pb-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Retiro en tienda (Santiago Centro)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sin costo de envío para todos los pedidos confirmados.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70">
              <MapPin className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542]" />
              Santiago Centro - Chile
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70">
              <TrainFront className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542]" />
              Metro: República
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PICKUP_STEPS.map((s) => (
            <div
              key={s.step}
              className="rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 p-4 space-y-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full rounded-full-keep bg-[#163A6B] text-white dark:bg-[#F5C542] dark:text-[#0B172A] font-black text-sm">
                {s.step}
              </span>
              <h3 className="font-bold text-slate-900 dark:text-white">{s.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-[#EBF2FA] dark:bg-[#13294B] border border-slate-200 dark:border-blue-800/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-[#163A6B] dark:text-[#F5C542] shrink-0 mt-0.5" />
            <div className="text-sm text-slate-800 dark:text-slate-200">
              <div className="font-bold">Horario de retiro y atención</div>
              <div>Lun - Jue: 10:00 - 18:00h · Vie: 10:00 - 16:00h · Sáb - Dom: Cerrado</div>
            </div>
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-300">
            Si retira un tercero, indica nombre completo y RUT al confirmar tu pedido.
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="flex flex-wrap gap-3">
        <Link href="/ofertas">
          <Button variant="brand" size="lg" className="gap-2">
            <Tag className="h-4 w-4" /> Ver Ofertas
          </Button>
        </Link>
        <Link href="/centro-de-ayuda">
          <Button variant="outline" size="lg" className="gap-2">
            <LifeBuoy className="h-4 w-4" /> Ir al Centro de Ayuda
          </Button>
        </Link>
      </section>
    </div>
  );
}
