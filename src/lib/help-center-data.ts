export type FaqCategory =
  | "Todas"
  | "Pedidos y Pagos"
  | "Envíos y Retiros"
  | "Garantías SEC"
  | "Ventas B2B";

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "Todas">;
  question: string;
  answer: string;
  relatedHref?: string;
  relatedLabel?: string;
}

export type HelpQuickLinkIcon = "Truck" | "ShieldCheck" | "FileText" | "BookOpen";

export interface HelpQuickLink {
  href: string;
  icon: HelpQuickLinkIcon;
  title: string;
  desc: string;
}

export const HELP_CENTER_CATEGORIES: FaqCategory[] = [
  "Todas",
  "Pedidos y Pagos",
  "Envíos y Retiros",
  "Garantías SEC",
  "Ventas B2B",
];

export const HELP_CENTER_QUICK_LINKS: HelpQuickLink[] = [
  {
    href: "/envios-retiros",
    icon: "Truck",
    title: "Envíos & Retiros",
    desc: "Tarifas por región, envío gratis RM y retiro en tienda.",
  },
  {
    href: "/garantias-sec",
    icon: "ShieldCheck",
    title: "Garantías SEC",
    desc: "Certificación eléctrica, garantía legal y comercial.",
  },
  {
    href: "/cotizaciones-b2b",
    icon: "FileText",
    title: "Cotizaciones B2B",
    desc: "Descuentos por volumen hasta 30% y factura.",
  },
  {
    href: "/blog",
    icon: "BookOpen",
    title: "Blog y Guías",
    desc: "Guías técnicas y comparativas para tus proyectos.",
  },
];

export const HELP_CENTER_FAQS: FaqItem[] = [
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
    relatedHref: "/envios-retiros",
    relatedLabel: "Ver Envíos & Retiros",
  },
  {
    id: "envios-regiones",
    category: "Envíos y Retiros",
    question: "¿Despachan a todo Chile y cuáles son los plazos?",
    answer:
      "Sí, cubrimos las 16 regiones de Chile: Zona Central $4.990 (48-72h), Zona Norte y Sur $6.990 (3-4 días hábiles) y Zonas Extremas $9.990 (4-6 días hábiles). Puedes estimar tu envío en la página Envíos y Retiros.",
    relatedHref: "/envios-retiros",
    relatedLabel: "Calcular envío por región",
  },
  {
    id: "envios-retiro",
    category: "Envíos y Retiros",
    question: "¿Dónde y en qué horario puedo retirar mi pedido?",
    answer:
      "Puedes retirar gratis en Santiago Centro, cerca de Metro República. Nuestro horario de atención es de lunes a jueves de 10:00 a 18:00h y viernes de 10:00 a 16:00h (sábados y domingos cerrado). Espera la confirmación por email o WhatsApp antes de venir.",
    relatedHref: "/envios-retiros",
    relatedLabel: "Detalles de retiro",
  },
  {
    id: "sec-certificacion",
    category: "Garantías SEC",
    question: "¿Cómo verifico que un producto cuenta con certificación SEC?",
    answer:
      "Los artículos eléctricos e iluminación LED sujetos a normativa incluyen sello QR oficial verificable directamente en sec.cl. Si necesitas el certificado o ficha técnica antes de comprar, escríbenos por WhatsApp con el SKU.",
    relatedHref: "/garantias-sec",
    relatedLabel: "Ver Garantías SEC",
  },
  {
    id: "garantia-legal",
    category: "Garantías SEC",
    question: "¿Cómo funciona la garantía legal en Chile?",
    answer:
      "Conforme a la Ley 19.496, cuentas con 6 meses desde la recepción del producto para optar por cambio, reparación gratuita o devolución del dinero en caso de fallas de fábrica.",
    relatedHref: "/garantias-sec",
    relatedLabel: "Revisar cobertura",
  },
  {
    id: "garantia-comercial",
    category: "Garantías SEC",
    question: "¿Qué diferencia hay entre garantía legal y comercial?",
    answer:
      "Además de la garantía legal de 6 meses, diversas líneas de herramientas, instrumentos de medición y equipos industriales cuentan con garantía comercial extendida de 6 a 24 meses según fabricante y modelo.",
    relatedHref: "/garantias-sec",
    relatedLabel: "Ver Garantías SEC",
  },
  {
    id: "b2b-descuentos",
    category: "Ventas B2B",
    question: "¿Ofrecen descuentos por volumen para empresas o contratistas?",
    answer:
      "Sí. Ofrecemos precios escalonados por cantidad con descuentos de hasta 30% según línea de producto. Puedes revisar los tramos en cada ficha o pedir una propuesta formal en Cotizaciones B2B.",
    relatedHref: "/cotizaciones-b2b",
    relatedLabel: "Ir a Cotizaciones B2B",
  },
  {
    id: "b2b-oc",
    category: "Ventas B2B",
    question: "¿Trabajan con órdenes de compra y transferencia B2B?",
    answer:
      "Sí. Para compras corporativas, obras y distribuidores aceptamos transferencia bancaria y coordinación con orden de compra. Envíanos tu solicitud con RUT empresa y detalle de SKU.",
    relatedHref: "/cotizaciones-b2b",
    relatedLabel: "Solicitar atención B2B",
  },
  {
    id: "b2b-cotizacion",
    category: "Ventas B2B",
    question: "¿Cómo solicito una cotización formal rápida?",
    answer:
      "Usa el formulario en Cotizaciones B2B para obtener un folio inmediato y enviarlo por WhatsApp o descargar el resumen en TXT. Si ya armaste tu carrito, puedes ir directo al Cotizador Express.",
    relatedHref: "/cotizaciones-b2b",
    relatedLabel: "Abrir Cotizaciones B2B",
  },
];
