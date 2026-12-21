import { FileText, Landmark, ShieldCheck } from "lucide-react";

type BadgeVariant = "dark" | "light";

export interface PaymentTrustBadgesProps {
  /** "dark" = fondo negro (footer) · "light" = fondo claro (checkout). */
  variant?: BadgeVariant;
  /** Texto guía a la izquierda de los badges. */
  caption?: string;
  /** Muestra el desglose "Certificación SEC disponible en productos seleccionados". */
  showSecNote?: boolean;
  className?: string;
}

/** Tamaño real (px) de cada logo y alto al que se RENDERIZA.
 *  Fuente única de verdad: la usa también /checkout para no desincronizar tamaños.
 *
 *  Los dos archivos son el ARTE BLANCO del logo (medido: >98% de los píxeles opacos con
 *  luminancia > 230, fondo transparente), o sea vienen pensados para fondos oscuros. Por
 *  eso SIEMPRE van sobre chip oscuro (#163A6B): con chip blanco quedaban "cargados pero
 *  invisibles". Van eager (no lazy): pesan ~16 KB entre los dos y son logos de confianza
 *  que deben verse siempre; con lazy quedaban al final de la cola de red.
 *
 *  El alto NO es el mismo para los dos: los lockups no son ópticamente equivalentes. El de
 *  WebPay trae la palabra a media altura del lienzo (medido: filas 19-89 de 141 → el 50%,
 *  con padding transparente arriba/abajo) mientras MercadoPago llena su caja al 100%; a
 *  igual alto de caja el de WebPay se leía la mitad de grande. WebPay va más alto (h-7) y
 *  su archivo ya viene recortado al contenido (300x106, sin padding muerto).
 *  El chip mide 40 px con 6 px de padding vertical → 28 px útiles: entra el h-7. */
export interface PaymentLogo {
  src: string;
  alt: string;
  title: string;
  /** Dimensiones REALES del archivo: reservan espacio y evitan saltos de layout. */
  w: number;
  h: number;
  /** Clases del <img> (alto calibrado por lockup). */
  className: string;
}

export const PAYMENT_LOGOS = {
  webpay: {
    src: "/webpay-logo-300x106.webp",
    alt: "WebPay",
    title: "WebPay — Transbank",
    w: 300,
    h: 106,
    className: "h-7 w-auto max-w-[110px] object-contain",
  },
  mercadopago: {
    src: "/mercadopago.webp",
    alt: "Mercado Pago",
    title: "Mercado Pago — Tarjetas y cuotas",
    w: 300,
    h: 76,
    className: "h-6 w-auto max-w-[110px] object-contain",
  },
} as const satisfies Record<string, PaymentLogo>;

const CARD_LOGOS = [PAYMENT_LOGOS.webpay, PAYMENT_LOGOS.mercadopago];


/** Medios sin logo provisto: se representan con icono + etiqueta. */
const TEXT_BADGES = [
  { Icon: Landmark, label: "Transferencia", title: "Transferencia bancaria B2B" },
  { Icon: FileText, label: "Factura B2B", title: "Factura y cotización para empresas" },
  { Icon: ShieldCheck, label: "Certificación SEC", title: "Productos certificados SEC en ítems seleccionados" },
] as const;

const STYLES: Record<
  BadgeVariant,
  { caption: string; logoChip: string; textChip: string; icon: string }
> = {
  dark: {
    caption: "text-blue-100/90 dark:text-slate-300",
    logoChip: "bg-[#163A6B] border border-blue-400/20",
    textChip: "border-white/20 bg-white/10 text-white dark:border-white/15 dark:bg-white/5 dark:text-slate-200",
    icon: "text-[#F5C542]",
  },
  light: {
    caption: "text-slate-500 dark:text-slate-400",
    logoChip: "bg-[#163A6B] border border-[#1E4E8C]/50",
    textChip: "border-slate-200 bg-white text-slate-700 dark:border-blue-900/60 dark:bg-[#10213A] dark:text-slate-200",
    icon: "text-[#1E4E8C] dark:text-[#F5C542]",
  },
};

export function PaymentTrustBadges({
  variant = "light",
  caption = "Pagos seguros:",
  showSecNote = true,
  className = "",
}: PaymentTrustBadgesProps) {
  const s = STYLES[variant];

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {caption ? (
          <span className={`text-xs font-bold uppercase tracking-wide ${s.caption}`}>{caption}</span>
        ) : null}

        {CARD_LOGOS.map((logo) => (
          <span
            key={logo.src}
            title={logo.title}
            data-testid="payment-logo-chip"
            className={`inline-flex h-10 items-center rounded-md px-3 py-1.5 ${s.logoChip}`}
          >
            <img
              src={logo.src}
              alt={logo.alt}
              width={logo.w}
              height={logo.h}
              className={logo.className}
              decoding="async"
            />
          </span>
        ))}

        {TEXT_BADGES.map(({ Icon, label, title }) => (
          <span
            key={label}
            title={title}
            className={`inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-xs font-bold ${s.textChip}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${s.icon}`} />
            {label}
          </span>
        ))}
      </div>

      {showSecNote ? (
        <p className={`text-center text-xs ${s.caption}`}>
          Certificación SEC disponible en productos seleccionados
        </p>
      ) : null}
    </div>
  );
}
