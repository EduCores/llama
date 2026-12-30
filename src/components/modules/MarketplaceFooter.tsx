import Link from "next/link";
import {
  BadgePercent,
  Truck,
  ShieldCheck,
  Headphones,
  MapPin,
  TrainFront,
  Mail,
  Phone,
  MessageCircle,
  Clock,
} from "lucide-react";
import { PaymentTrustBadges } from "@/components/modules/PaymentTrustBadges";

const VALUE_ITEMS = [
  {
    Icon: BadgePercent,
    title: "Precios Mayoristas Directos",
    desc: "Importación propia y descuentos por volumen hasta 30%.",
  },
  {
    Icon: Truck,
    title: "Envío a 16 Regiones",
    desc: "Envío gratis en RM sobre $49.990 y retiro en tienda.",
  },
  {
    Icon: ShieldCheck,
    title: "Compra Protegida",
    desc: "Pagos seguros con WebPay, Mercado Pago y factura B2B.",
  },
  {
    Icon: Headphones,
    title: "Certificación SEC & Soporte",
    desc: "Productos certificados y asesoría técnica en Chile.",
  },
];

export function MarketplaceFooter() {
  return (
    <footer className="mt-10">
      {/* Top 4-column Value Strip */}
      <div className="bg-white dark:bg-[#0C1A2E] border-t border-slate-200 dark:border-blue-900/60">
        <div className="container px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {VALUE_ITEMS.map(({ Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-full rounded-full-keep bg-[#FFEBE6] text-[#E62E04] dark:bg-[#10213A] dark:text-[#F5C542] border border-transparent dark:border-blue-800/70 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-[16px] font-bold text-slate-900 dark:text-white leading-tight">
                  {title}
                </h4>
                <p className="text-[14px] text-slate-500 dark:text-slate-400 leading-snug">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Directory */}
      <div className="bg-[#F0F2F5] dark:bg-[#0B172A] border-t border-slate-200 dark:border-blue-900/60 text-slate-700 dark:text-slate-300">
        <div className="container px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Marca & Horario */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 select-none notranslate" translate="no">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo1.png" alt="Llama Import" className="h-10 w-10 object-contain" />
              <span className="text-[20px] font-black tracking-tight">
                <span className="text-[#E62E04] dark:text-[#FF5A36]">LLAMA</span>{" "}
                <span className="text-[#191919] dark:text-white">IMPORT</span>
              </span>
            </Link>
            <p className="text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Importadora y distribuidor mayorista de herramientas, iluminación LED e instrumentos de medición para todo Chile.
            </p>
            <div className="pt-2 space-y-1 text-[13px]">
              <div className="flex items-center gap-1.5 text-[15px] font-bold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542]" />
                Horario de atención
              </div>
              <div>Lun - Jue: 10:00 - 18:00h</div>
              <div>Vie: 10:00 - 16:00h</div>
              <div className="text-[15px]">Sáb - Dom: Cerrado</div>
            </div>
          </div>

          {/* Ayuda */}
          <div className="space-y-3">
            <h4 className="text-[16px] font-black text-slate-900 dark:text-white uppercase tracking-wide">
              Ayuda y Soporte
            </h4>
            <ul className="space-y-2 text-[15px]">
              {[
                { label: "Centro de Ayuda", href: "/centro-de-ayuda" },
                { label: "Envíos & Retiros", href: "/envios-retiros" },
                { label: "Garantías SEC", href: "/garantias-sec" },
                { label: "Cotizaciones B2B", href: "/cotizaciones-b2b" },
                { label: "Blog y Guías Técnicas", href: "/blog" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categorías */}
          <div className="space-y-3">
            <h4 className="text-[16px] font-black text-slate-900 dark:text-white uppercase tracking-wide">
              Categorías Populares
            </h4>
            <ul className="space-y-2 text-[15px]">
              {[
                { label: "Súper Ofertas del Día", href: "/ofertas" },
                { label: "Iluminación LED & Neón", href: "/categoria/iluminacion-led-neon" },
                { label: "Herramientas & Maquinarias", href: "/categoria/herramientas-maquinarias" },
                { label: "Instrumentos de Medición", href: "/categoria/instrumentos-medicion" },
                { label: "Seguridad & Control Eléctrico", href: "/categoria/seguridad-control-electrico" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div className="space-y-3">
            <h4 className="text-[16px] font-black text-slate-900 dark:text-white uppercase tracking-wide">
              Contacto Directo
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li className="flex items-center gap-2 text-[15px]">
                <MapPin className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542] shrink-0" />
                <span>Santiago Centro - Chile</span>
              </li>
              <li className="flex items-center gap-2 text-[15px]">
                <TrainFront className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542] shrink-0" />
                <span>Metro: República</span>
              </li>
              <li className="flex items-center gap-2 text-[15px]">
                <Mail className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542] shrink-0" />
                <a href="mailto:ventas@llamaimport.cl" className="hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline">
                  ventas@llamaimport.cl
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542] shrink-0" />
                <a href="tel:+56223456789" className="hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline">
                  22 345 6789
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#E62E04] dark:text-[#F5C542] shrink-0" />
                <a
                  href="https://wa.me/56937479835"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E62E04] dark:hover:text-[#F5C542] hover:underline"
                >
                  +56 9 3747 9835 (WhatsApp)
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Trust Bar */}
      <div className="bg-[#191919] dark:bg-[#07101E] text-slate-300 py-5 px-4 border-t border-white/10">
        <div className="container space-y-3 text-center">
          <PaymentTrustBadges variant="dark" caption="Pagos seguros:" />
          <p className="text-[13px] text-slate-400">
            © 2027 Llama Import SpA. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
