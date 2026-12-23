import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  QrCode,
  Scale,
  Award,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Mail,
  LifeBuoy,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://llamaimport.cl").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Garantías y Certificación SEC",
  description:
    "Información sobre certificación SEC con sello QR verificable, garantía legal de 6 meses (Ley 19.496) y garantía comercial en Llama Import Chile.",
  alternates: { canonical: `${SITE_URL}/garantias-sec` },
};

const PILLARS = [
  {
    Icon: QrCode,
    title: "Certificación SEC",
    badge: "Sello QR verificable",
    desc: "Nuestras líneas eléctricas e iluminación LED sujetas a normativa cuentan con sello QR oficial verificable en sec.cl para garantizar seguridad y cumplimiento técnico.",
  },
  {
    Icon: Scale,
    title: "Garantía Legal Chile",
    badge: "6 meses · Ley 19.496",
    desc: "Desde la recepción de tu pedido dispones de 6 meses ante fallas de fabricación para elegir cambio de producto, reparación gratuita o devolución del dinero.",
  },
  {
    Icon: Award,
    title: "Garantía Comercial",
    badge: "6 a 24 meses",
    desc: "Herramientas, instrumentos de medición y equipos industriales seleccionados incluyen cobertura extendida según marca y línea de producto.",
  },
];

const STEPS = [
  {
    n: "1",
    title: "Reúne tu comprobante",
    desc: "Ten a mano tu boleta o factura electrónica, número de pedido y el SKU del producto.",
  },
  {
    n: "2",
    title: "Contáctanos con evidencia",
    desc: "Envíanos una foto o video breve de la falla por WhatsApp o correo a ventas@llamaimport.cl.",
  },
  {
    n: "3",
    title: "Evaluación técnica",
    desc: "Nuestro equipo revisa el caso en un plazo de 24 a 48 horas hábiles para confirmar cobertura.",
  },
  {
    n: "4",
    title: "Solución rápida",
    desc: "Gestionamos el cambio por unidad nueva, reparación autorizada o nota de crédito según corresponda.",
  },
];

const COVERED = [
  "Fallas de fabricación o defectos en componentes internos.",
  "Equipos eléctricos que no encienden siguiendo el manual de uso.",
  "Diferencias entre el producto recibido y el SKU facturado.",
  "Daños de transporte informados dentro de las primeras 48 horas.",
  "Accesorios o piezas faltantes de origen en empaque sellado.",
];

const EXCLUSIONS = [
  "Daños ocasionados por caídas, golpes, humedad o mal uso.",
  "Instalaciones eléctricas fuera de norma o sobrevoltajes externos.",
  "Intervención, reparación o apertura por terceros no autorizados.",
  "Desgaste natural de consumibles (brocas, discos, puntas, pilas).",
  "Productos sin comprobante tributario o fuera del plazo de vigencia.",
];

export default function GarantiasSecPage() {
  return (
    <div className="container py-8 space-y-8">
      {/* Hero */}
      <section className="rounded-lg bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] dark:from-[#0B192E] dark:via-[#10213A] dark:to-[#162D4D] text-white p-6 md:p-8 border border-white/15 dark:border-blue-900/60 shadow-sm">
        <div className="flex items-start gap-4 max-w-3xl">
          <div className="h-12 w-12 rounded-lg bg-[#F5C542] text-[#0B172A] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/15 border border-white/25 text-[#F5C542]">
              Seguridad &amp; Respaldo
            </span>
            <h1 className="text-2xl md:text-3xl font-black leading-tight">
              Garantías y Certificación SEC
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              Respaldamos tus compras con certificación normativa SEC verificable, garantía legal
              chilena (Ley 19.496) y soporte técnico directo en Santiago.
            </p>
          </div>
        </div>
      </section>

      {/* Pilares */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PILLARS.map(({ Icon, title, badge, desc }) => (
          <div
            key={title}
            className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                {badge}
              </span>
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">{title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* Proceso */}
      <section className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Cómo gestionar tu garantía
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sigue estos 4 pasos para una revisión ágil sin filas innecesarias.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 p-4 space-y-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full rounded-full-keep bg-[#163A6B] text-white dark:bg-[#F5C542] dark:text-[#0B172A] font-black text-sm">
                {s.n}
              </span>
              <h3 className="font-bold text-slate-900 dark:text-white">{s.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Qué cubre / Exclusiones */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Qué cubre</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {COVERED.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-[#F5C542] shrink-0" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Exclusiones</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {EXCLUSIONS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-[#F5C542] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Soporte CTA */}
      <section className="bg-[#EBF2FA] dark:bg-[#13294B] rounded-lg border border-slate-200 dark:border-blue-800/70 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            ¿Tienes un equipo en garantía o necesitas el sello SEC?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Escríbenos con tu boleta/factura y te ayudamos en horario hábil (Lun–Jue 10:00–18:00h · Vie 10:00–16:00h).
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20gestionar%20una%20garant%C3%ADa%20o%20consultar%20certificaci%C3%B3n%20SEC"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="brand" className="gap-2">
              <MessageCircle className="h-4 w-4" /> WhatsApp Soporte
            </Button>
          </a>
          <a href="mailto:ventas@llamaimport.cl?subject=Solicitud%20de%20Garantia%20SEC">
            <Button variant="outline" className="gap-2">
              <Mail className="h-4 w-4" /> ventas@llamaimport.cl
            </Button>
          </a>
          <Link href="/centro-de-ayuda">
            <Button variant="outline" className="gap-2">
              <LifeBuoy className="h-4 w-4" /> Centro de Ayuda
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
