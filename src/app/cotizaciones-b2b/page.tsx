import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Percent,
  FileText,
  Landmark,
  Truck,
  MessageCircle,
} from "lucide-react";
import { B2BQuoteForm } from "@/components/modules/B2BQuoteForm";
import { Button } from "@/components/ui/button";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://llamaimport.cl").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Cotizaciones B2B",
  description:
    "Solicita cotizaciones mayoristas B2B con descuentos por volumen hasta 30%, factura electrónica 19% IVA, transferencia B2B y despacho consolidado a todo Chile.",
  alternates: { canonical: `${SITE_URL}/cotizaciones-b2b` },
};

const BENEFITS = [
  {
    Icon: Percent,
    title: "Descuentos hasta 30%",
    desc: "Precios escalonados por volumen para constructoras, instaladores y distribuidores.",
  },
  {
    Icon: FileText,
    title: "Factura electrónica 19% IVA",
    desc: "Documentación tributaria al día con desglose neto e IVA para tu contabilidad.",
  },
  {
    Icon: Landmark,
    title: "Transferencia B2B y OC",
    desc: "Pago por transferencia bancaria y coordinación ágil con orden de compra.",
  },
  {
    Icon: Truck,
    title: "Despacho consolidado",
    desc: "Envíos directos a obra, faena o bodega en las 16 regiones de Chile.",
  },
];

const TIERS = [
  { range: "5 – 19 unidades", discount: "Hasta 10% OFF", note: "Ideal pymes y mantención" },
  { range: "20 – 49 unidades", discount: "Hasta 20% OFF", note: "Obras e instalaciones" },
  { range: "50+ unidades", discount: "Hasta 30% OFF", note: "Distribuidores e industria" },
];

export default function CotizacionesB2BPage() {
  return (
    <div className="container py-8 space-y-8">
      {/* Hero */}
      <section className="rounded-lg bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] dark:from-[#0B192E] dark:via-[#10213A] dark:to-[#162D4D] text-white p-6 md:p-8 border border-white/15 dark:border-blue-900/60 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="h-12 w-12 rounded-lg bg-[#F5C542] text-[#0B172A] flex items-center justify-center shrink-0">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/15 border border-white/25 text-[#F5C542]">
                Venta Mayorista · Empresas
              </span>
              <h1 className="text-2xl md:text-3xl font-black leading-tight">
                Cotizaciones B2B
              </h1>
              <p className="text-sm text-blue-100 leading-relaxed">
                Descuentos por volumen hasta 30% y factura electrónica para empresas,
                contratistas, industrias y distribuidores en todo Chile.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/cotizacion">
              <Button variant="brand" size="lg" className="gap-2">
                <FileText className="h-4 w-4" /> Cotizador Express
              </Button>
            </Link>
            <a
              href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20una%20cotizaci%C3%B3n%20mayorista%20B2B"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                variant="outline"
                size="lg"
                className="gap-2 bg-white/10 border-white/70 text-white hover:bg-white hover:text-[#163A6B] dark:bg-white/10 dark:border-white/70 dark:text-white dark:hover:bg-white dark:hover:text-[#0B172A]"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp B2B
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BENEFITS.map(({ Icon, title, desc }) => (
          <div
            key={title}
            className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 space-y-2.5"
          >
            <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">{desc}</p>
          </div>
        ))}
      </section>

      {/* Escala referencial por volumen */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TIERS.map((tier) => (
          <div
            key={tier.range}
            className="rounded-lg bg-[#EBF2FA] dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 p-5 flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {tier.range}
              </div>
              <div className="text-[13px] text-slate-500 dark:text-slate-400">
                {tier.note}
              </div>
            </div>
            <span className="text-sm font-black px-3 py-1.5 rounded-lg bg-[#F5C542] text-[#0B172A] shrink-0">
              {tier.discount}
            </span>
          </div>
        ))}
      </section>

      {/* Formulario B2B */}
      <B2BQuoteForm />
    </div>
  );
}
