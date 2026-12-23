import type { Metadata } from "next";
import Link from "next/link";
import {
  LifeBuoy,
  Truck,
  ShieldCheck,
  FileText,
  BookOpen,
  MessageCircle,
  Mail,
  Phone,
  Clock,
  MapPin,
  TrainFront,
  ChevronRight,
} from "lucide-react";
import { HelpCenterFaq } from "@/components/modules/HelpCenterFaq";
import { Button } from "@/components/ui/button";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://llamaimport.cl").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Centro de Ayuda",
  description:
    "Resuelve tus dudas sobre compras, pagos WebPay/Mercado Pago, envíos a todo Chile, retiros en Metro República, garantías SEC y ventas B2B.",
  alternates: { canonical: `${SITE_URL}/centro-de-ayuda` },
};

const QUICK_LINKS = [
  {
    href: "/envios-retiros",
    Icon: Truck,
    title: "Envíos & Retiros",
    desc: "Tarifas por región, envío gratis RM y retiro en tienda.",
  },
  {
    href: "/garantias-sec",
    Icon: ShieldCheck,
    title: "Garantías SEC",
    desc: "Certificación eléctrica, garantía legal y comercial.",
  },
  {
    href: "/cotizaciones-b2b",
    Icon: FileText,
    title: "Cotizaciones B2B",
    desc: "Descuentos por volumen hasta 30% y factura.",
  },
  {
    href: "/blog",
    Icon: BookOpen,
    title: "Blog y Guías",
    desc: "Guías técnicas y comparativas para tus proyectos.",
  },
];

export default function CentroDeAyudaPage() {
  return (
    <div className="container py-8 space-y-8">
      {/* Hero */}
      <section className="rounded-lg bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] dark:from-[#0B192E] dark:via-[#10213A] dark:to-[#162D4D] text-white p-6 md:p-8 border border-white/15 dark:border-blue-900/60 shadow-sm">
        <div className="flex items-start gap-4 max-w-3xl">
          <div className="h-12 w-12 rounded-lg bg-[#F5C542] text-[#0B172A] flex items-center justify-center shrink-0">
            <LifeBuoy className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white/15 border border-white/25 text-[#F5C542]">
              Soporte Llama Import
            </span>
            <h1 className="text-2xl md:text-3xl font-black leading-tight">
              Centro de Ayuda
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              Encuentra respuestas rápidas sobre pedidos, medios de pago, despachos a todo Chile,
              garantías con certificación SEC y atención mayorista B2B.
            </p>
          </div>
        </div>
      </section>

      {/* Accesos rápidos */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_LINKS.map(({ href, Icon, title, desc }) => (
          <Link
            key={href}
            href={href}
            className="group bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 hover:border-[#1E4E8C] dark:hover:border-[#F5C542] hover:bg-[#F8FAFC] dark:hover:bg-[#10213A] transition-colors flex flex-col gap-2"
          >
            <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
              <Icon className="h-5 w-5" />
            </div>
            <div className="font-bold flex items-center justify-between gap-2 text-slate-900 dark:text-white">
              <span>{title}</span>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#1E4E8C] dark:group-hover:text-[#F5C542] transition-colors" />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug">{desc}</p>
          </Link>
        ))}
      </section>

      {/* FAQ */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Preguntas Frecuentes
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Filtra por tema o escribe una palabra clave para encontrar tu respuesta.
          </p>
        </div>
        <HelpCenterFaq />
      </section>

      {/* Contacto directo */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          ¿Necesitas atención directa?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 flex flex-col gap-3">
            <div className="h-10 w-10 rounded-full rounded-full-keep bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white">WhatsApp</div>
              <div className="text-sm text-slate-600 dark:text-slate-300">+56 9 3747 9835</div>
            </div>
            <a
              href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20necesito%20ayuda%20con%20un%20pedido"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto"
            >
              <Button variant="brand" className="w-full gap-2">
                <MessageCircle className="h-4 w-4" /> Chatear ahora
              </Button>
            </a>
          </div>

          <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 flex flex-col gap-3">
            <div className="h-10 w-10 rounded-full rounded-full-keep bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] flex items-center justify-center">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Correo electrónico</div>
              <div className="text-sm text-slate-600 dark:text-slate-300 break-all">
                ventas@llamaimport.cl
              </div>
            </div>
            <a href="mailto:ventas@llamaimport.cl" className="mt-auto">
              <Button variant="outline" className="w-full gap-2">
                <Mail className="h-4 w-4" /> Enviar correo
              </Button>
            </a>
          </div>

          <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 flex flex-col gap-3">
            <div className="h-10 w-10 rounded-full rounded-full-keep bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] flex items-center justify-center">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Teléfono fijo</div>
              <div className="text-sm text-slate-600 dark:text-slate-300">22 345 6789</div>
            </div>
            <a href="tel:+56223456789" className="mt-auto">
              <Button variant="outline" className="w-full gap-2">
                <Phone className="h-4 w-4" /> Llamar
              </Button>
            </a>
          </div>

          <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 space-y-2.5">
            <div className="h-10 w-10 rounded-full rounded-full-keep bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
            <div className="font-bold text-slate-900 dark:text-white">Horario y Ubicación</div>
            <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
              <li>Lun - Jue: 10:00 - 18:00h</li>
              <li>Vie: 10:00 - 16:00h</li>
              <li>Sáb - Dom: Cerrado</li>
            </ul>
            <div className="pt-2 border-t border-slate-100 dark:border-blue-900/50 space-y-1 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542] shrink-0" />
                <span>Santiago Centro - Chile</span>
              </div>
              <div className="flex items-center gap-1.5">
                <TrainFront className="h-4 w-4 text-[#1E4E8C] dark:text-[#F5C542] shrink-0" />
                <span>Metro: República</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
