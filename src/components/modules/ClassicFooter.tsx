import Link from "next/link";
import {
  TrainFront,
  MapPin,
  Mail,
  Phone,
  MessageCircle,
  Smartphone,
  Clock,
  LifeBuoy,
  Truck,
  ShieldCheck,
  FileText,
  Lightbulb,
  Wrench,
  Ruler,
  ShieldAlert,
  Instagram,
  Facebook,
} from "lucide-react";
import { PaymentTrustBadges } from "@/components/modules/PaymentTrustBadges";

export function ClassicFooter() {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-r from-[#163A6B] via-[#1E4E8C] to-[#1f5098] text-white border-t border-white/15 dark:bg-none dark:bg-[#07101E] dark:text-white dark:border-blue-950 mt-12 transition-colors">
      {/* Halo sutil azul cobalto + dorado */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.08),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(245,197,66,0.12),transparent_50%)] dark:bg-[radial-gradient(ellipse_at_top_left,rgba(59,130,246,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(245,197,66,0.08),transparent_50%)]"
      />
      <div className="relative z-10 container py-12 px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        {/* Marca */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-3">
            <Link href="/" className="inline-flex items-center gap-2.5 select-none notranslate" translate="no">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo1.png"
                alt="Llama Import"
                className="h-12 w-12 rounded-none object-contain drop-shadow-md llama-logo-badge"
              />
              <span className="flex flex-col leading-none">
                <span className="text-[22px] font-black tracking-tight">
                  <span className="text-white">LLAMA</span>{" "}
                  <span className="text-[#F5C542]">IMPORT</span>
                </span>
                <span className="text-[9px] font-semibold tracking-widest text-blue-200 dark:text-slate-400 mt-1">
                  LLAMA CHILE · MAYORISTA
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <a
                href="#"
                aria-label="Instagram"
                className="h-8 w-8 rounded-full bg-[#F5C542] text-[#0B172A] hover:bg-[#E5AF1E] flex items-center justify-center transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="Facebook"
                className="h-8 w-8 rounded-full bg-[#F5C542] text-[#0B172A] hover:bg-[#E5AF1E] flex items-center justify-center transition-colors"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://wa.me/56937479835"
                aria-label="WhatsApp"
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 w-8 rounded-full bg-[#F5C542] text-[#0B172A] hover:bg-[#E5AF1E] flex items-center justify-center transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>
          <p className="text-blue-100 dark:text-slate-300 leading-relaxed">
            Importadora y distribuidor mayorista de herramientas, iluminación LED y artículos eléctricos.
            Más de 15 años abasteciendo a contratistas e industrias en todo Chile.
          </p>
          <p className="mt-3 text-white dark:text-slate-200 font-medium">
            © 2026 Llama Import SpA. Todos los derechos reservados.
          </p>
          <h4 className="text-base font-bold mt-6 mb-3 flex items-center gap-2 text-white">
            <Clock className="h-6 w-6 shrink-0 text-[#F5C542]" />
            Horario Atención
          </h4>
          <ul className="space-y-3 text-base text-blue-100 dark:text-slate-300">
            <li className="flex items-center gap-3">
              <span>Lun - Jue</span>
              <span className="text-white font-medium">10:00 - 18:00h</span>
            </li>
            <li className="flex items-center gap-3">
              <span>Vie</span>
              <span className="text-white font-medium">10:00 - 16:00h</span>
            </li>
            <li className="flex items-center gap-3">
              <span>Sáb - Dom</span>
              <span>Cerrado</span>
            </li>
          </ul>
        </div>

        {/* Categorías */}
        <div>
          <h4 className="text-base font-bold mb-3 text-white">Categorías</h4>
          <ul className="space-y-3 text-base text-blue-100 dark:text-slate-300">
            {[
              { Icon: Lightbulb, label: "Iluminación LED", slug: "iluminacion-led-neon" },
              { Icon: Wrench, label: "Herramientas", slug: "herramientas-maquinarias" },
              { Icon: Ruler, label: "Instrumentos de Medición", slug: "instrumentos-medicion" },
              { Icon: ShieldAlert, label: "Seguridad Eléctrica", slug: "seguridad-control-electrico" },
            ].map(({ Icon, label, slug }) => (
              <li key={label}>
                <Link
                  href={`/categoria/${slug}`}
                  className="flex items-center gap-3 hover:text-[#F5C542] hover:underline transition-colors"
                >
                  <Icon className="h-6 w-6 shrink-0 text-[#F5C542]" />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Ayuda */}
        <div>
          <h4 className="text-base font-bold mb-3 text-white">Ayuda</h4>
          <ul className="space-y-3 text-base text-blue-100 dark:text-slate-300">
            {[
              { Icon: LifeBuoy, label: "Centro de Ayuda", href: "/centro-de-ayuda" },
              { Icon: Truck, label: "Envíos & Retiros", href: "/envios-retiros" },
              { Icon: ShieldCheck, label: "Garantías SEC", href: "/garantias-sec" },
              { Icon: FileText, label: "Cotizaciones B2B", href: "/cotizaciones-b2b" },
              { Icon: FileText, label: "Blog y Guías Técnicas", href: "/blog" },
            ].map(({ Icon, label, href }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="flex items-center gap-3 hover:text-[#F5C542] hover:underline transition-colors"
                >
                  <Icon className="h-6 w-6 shrink-0 text-[#F5C542]" />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contacto */}
        <div>
          <h4 className="text-base font-bold mb-3 text-white">Contacto</h4>
          <ul className="space-y-3 text-base text-blue-100 dark:text-slate-300">
            <li className="flex items-center gap-3">
              <MapPin className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <span>Santiago Centro - Chile</span>
            </li>
            <li className="flex items-center gap-3">
              <TrainFront className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <span>Metro: República</span>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <a
                href="mailto:ventas@llamaimport.cl"
                className="hover:text-[#F5C542] hover:underline transition-colors"
              >
                ventas@llamaimport.cl
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <a
                href="tel:+56223456789"
                className="hover:text-[#F5C542] hover:underline transition-colors"
              >
                22 345 6789
              </a>
            </li>
            <li className="flex items-center gap-3">
              <MessageCircle className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <a
                href="https://wa.me/56937479835"
                className="hover:text-[#F5C542] hover:underline transition-colors"
              >
                +56 9 3747 9835
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Smartphone className="h-6 w-6 shrink-0 text-[#F5C542]" />
              <a
                href="https://wa.me/56937479835"
                className="hover:text-[#F5C542] hover:underline transition-colors"
              >
                +56 9 3747 9835
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative z-10 border-t border-white/15 dark:border-white/10 py-4 px-4">
        <PaymentTrustBadges variant="dark" caption="Pagos seguros:" />
      </div>
    </footer>
  );
}
