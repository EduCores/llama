"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FaqCategory =
  | "Todas"
  | "Pedidos y Pagos"
  | "Envíos y Retiros"
  | "Garantías SEC"
  | "Ventas B2B";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "Todas">;
  question: string;
  answer: string;
}

const CATEGORIES: FaqCategory[] = [
  "Todas",
  "Pedidos y Pagos",
  "Envíos y Retiros",
  "Garantías SEC",
  "Ventas B2B",
];

const FAQS: FaqItem[] = [
  {
    id: "pagos-medios",
    category: "Pedidos y Pagos",
    question: "¿Qué medios de pago aceptan en la tienda?",
    answer:
      "Aceptamos WebPay (tarjetas de débito, crédito y prepago vía Transbank), Mercado Pago (incluye cuotas según tarjeta) y Transferencia B2B para empresas y compras con factura.",
  },
  {
    id: "pagos-guest",
    category: "Pedidos y Pagos",
    question: "¿Necesito crear una cuenta para comprar?",
    answer:
      "No. Contamos con Guest Checkout para finalizar tu compra rápido solo con tus datos de contacto, despacho y documento tributario.",
  },
  {
    id: "pagos-factura",
    category: "Pedidos y Pagos",
    question: "¿Emiten boleta y factura electrónica con IVA?",
    answer:
      "Sí. Todos nuestros precios publicados incluyen IVA (19%). Puedes solicitar boleta o factura electrónica ingresando tu RUT y razón social en el checkout.",
  },
  {
    id: "envios-gratis",
    category: "Envíos y Retiros",
    question: "¿Cuándo tengo envío gratis en la Región Metropolitana?",
    answer:
      "El envío en la Región Metropolitana es gratis para pedidos iguales o superiores a $49.990. Para montos menores, la tarifa RM es de $3.990 con plazo estimado de 24 a 48 horas hábiles.",
  },
  {
    id: "envios-regiones",
    category: "Envíos y Retiros",
    question: "¿Despachan a todo Chile y cuáles son los plazos?",
    answer:
      "Sí, cubrimos las 16 regiones de Chile: Zona Central $4.990 (48-72h), Zona Norte y Sur $6.990 (3-4 días hábiles) y Zonas Extremas $9.990 (4-6 días hábiles). Puedes estimar tu envío en la página Envíos y Retiros.",
  },
  {
    id: "envios-retiro",
    category: "Envíos y Retiros",
    question: "¿Dónde y en qué horario puedo retirar mi pedido?",
    answer:
      "Puedes retirar gratis en Santiago Centro, cerca de Metro República. Nuestro horario de atención es de lunes a jueves de 10:00 a 18:00h y viernes de 10:00 a 16:00h (sábados y domingos cerrado). Espera la confirmación por email o WhatsApp antes de venir.",
  },
  {
    id: "sec-certificacion",
    category: "Garantías SEC",
    question: "¿Cómo verifico que un producto cuenta con certificación SEC?",
    answer:
      "Los artículos eléctricos e iluminación LED sujetos a normativa incluyen sello QR oficial verificable directamente en sec.cl. Si necesitas el certificado o ficha técnica antes de comprar, escríbenos por WhatsApp con el SKU.",
  },
  {
    id: "garantia-legal",
    category: "Garantías SEC",
    question: "¿Cómo funciona la garantía legal en Chile?",
    answer:
      "Conforme a la Ley 19.496, cuentas con 6 meses desde la recepción del producto para optar por cambio, reparación gratuita o devolución del dinero en caso de fallas de fábrica.",
  },
  {
    id: "garantia-comercial",
    category: "Garantías SEC",
    question: "¿Qué diferencia hay entre garantía legal y comercial?",
    answer:
      "Además de la garantía legal de 6 meses, diversas líneas de herramientas, instrumentos de medición y equipos industriales cuentan con garantía comercial extendida de 6 a 24 meses según fabricante y modelo.",
  },
  {
    id: "b2b-descuentos",
    category: "Ventas B2B",
    question: "¿Ofrecen descuentos por volumen para empresas o contratistas?",
    answer:
      "Sí. Ofrecemos precios escalonados por cantidad con descuentos de hasta 30% según línea de producto. Puedes revisar los tramos en cada ficha o pedir una propuesta formal en Cotizaciones B2B.",
  },
  {
    id: "b2b-oc",
    category: "Ventas B2B",
    question: "¿Trabajan con órdenes de compra y transferencia B2B?",
    answer:
      "Sí. Para compras corporativas, obras y distribuidores aceptamos transferencia bancaria y coordinación con orden de compra. Envíanos tu solicitud con RUT empresa y detalle de SKU.",
  },
  {
    id: "b2b-cotizacion",
    category: "Ventas B2B",
    question: "¿Cómo solicito una cotización formal rápida?",
    answer:
      "Usa el formulario en Cotizaciones B2B para obtener un folio inmediato y enviarlo por WhatsApp o descargar el resumen en TXT. Si ya armaste tu carrito, puedes ir directo al Cotizador Express.",
  },
];

export function HelpCenterFaq() {
  const [category, setCategory] = useState<FaqCategory>("Todas");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (category !== "Todas" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-4 md:p-5 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en preguntas frecuentes (ej. envío gratis, SEC, factura)..."
            aria-label="Buscar preguntas frecuentes"
            className="pl-9 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#163A6B] text-white border-[#163A6B] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#F5C542]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#EBF2FA] dark:bg-[#10213A] dark:text-slate-200 dark:border-blue-800/70 dark:hover:bg-[#162D4D]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-8 text-center">
          <p className="font-bold text-slate-800 dark:text-slate-100">
            No encontramos preguntas para &quot;{query}&quot;
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Prueba con otra palabra clave o escríbenos directo por WhatsApp.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 p-4 md:p-5 text-left hover:bg-slate-50 dark:hover:bg-[#10213A] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70">
                      {item.category}
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white leading-snug">
                      {item.question}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 shrink-0 text-[#1E4E8C] dark:text-[#F5C542] transition-transform duration-200",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 md:px-5 pb-5 pt-0 border-t border-slate-100 dark:border-blue-900/50">
                    <p className="pt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
