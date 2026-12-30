import type { PaymentMethod, SuperCategoryId, TierPrice } from "@/types";

export type AgentFlow = "compra" | "mayorista";

export type AgentDirective =
  | "MISION_INICIO"
  | "ELEGIR_CATEGORIA"
  | "ELEGIR_OPCION"
  | "CANTIDAD_ENTREGA"
  | "VOLUMEN_B2B"
  | "ELEGIR_HORARIO"
  | "FORMULARIO"
  | "FORMULARIO_B2B"
  | "CENTRO_AYUDA"
  | null;

export type DeliveryMode = "despacho_rm" | "envio_regiones" | "retiro_tienda";

export interface AgentStepState {
  flow: AgentFlow;
  step: number; // 1..5 active, 6 confirmed/completed
}

export interface LeadData {
  nombre?: string;
  razonSocial?: string;
  rut?: string;
  telefono?: string;
  correo?: string;
  region?: string;
  comuna?: string;
  direccion?: string;
  tipo?: "B2C" | "B2B";
  documento?: "boleta" | "factura";
  paymentMethod?: PaymentMethod;
  busqueda?: string;
  categoria?: string;
  detalle?: string;
  deliveryMode?: DeliveryMode;
  fecha?: string;
  hora?: string;
}

export interface QuotedOption {
  optionNumber: number; // 1..3
  label: string; // Económica | Recomendada | Profesional
  productId: string;
  sku: string;
  name: string;
  brand: string;
  image: string;
  warranty: string;
  stock: number;
  secCertified: boolean;
  unitPrice: number; // IVA incluido (precio catálogo o tramo)
  quantity: number;
  subtotal: number; // unitPrice * quantity (IVA incluido)
  neto: number;
  iva: number;
  total: number; // IVA incluido
  tierPrices?: TierPrice[];
}

export interface QuoteLineItem {
  productId: string;
  sku: string;
  name: string;
  image?: string;
  brand?: string;
  warranty?: string;
  quantity: number;
  unitPrice: number; // IVA incluido (aplicando tierPrices si corresponde)
  lineTotal: number;
  neto: number;
  iva: number;
  savings: number;
}

export interface DeliverySlotDay {
  fecha: string; // YYYY-MM-DD
  diaLabel: string; // ej. "Lun 21 dic"
  diaFull: string; // ej. "lunes 21 de diciembre"
  bloques: string[]; // ej. ["10:00 a 12:00", "12:00 a 14:00"]
}

export interface ConfirmedOrder {
  folio: string; // LI-WEB-YYMMDD-XXX o LI-B2B-YYMMDD-XXX
  flow: AgentFlow;
  emitida: string;
  nombre: string;
  razonSocial?: string;
  rut?: string;
  telefono: string;
  correo?: string;
  region?: string;
  comuna: string;
  direccion: string;
  documento: "boleta" | "factura";
  paymentMethod: PaymentMethod;
  deliveryMode: DeliveryMode;
  fecha: string;
  hora: string;
  estimatedDays: string;
  options: QuotedOption[];
  selectedOptionNumber?: number;
  items: QuoteLineItem[];
  subtotal: number; // IVA incluido (productos)
  shippingCost: number;
  neto: number;
  iva: number;
  grandTotal: number;
  savings: number;
  trabajoResumen: string;
}

export interface CartActionPayload {
  action: "add" | "remove" | "update_qty" | "open" | "clear";
  sku?: string;
  title?: string;
  price?: number;
  qty?: number;
}

export interface HarnessState {
  paso: AgentStepState | null;
  lead: LeadData;
  lastCategoryId?: SuperCategoryId;
  lastQuery?: string;
  quotedOptions: QuotedOption[];
  selectedOptionNumber: number | null;
  draftItems: Array<{ productId: string; quantity: number }>;
  seenProductIds?: string[];
  availableSlots: DeliverySlotDay[];
  occupiedSlots: Record<string, string[]>; // fecha -> ["10:00", ...]
  confirmedOrders: ConfirmedOrder[];
  closedByUser?: boolean;
  greeted?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "agent";
  text: string;
  paso?: AgentStepState | null;
  options?: string[];
  directive?: AgentDirective;
  confirmedOrder?: ConfirmedOrder;
  directAction?: boolean;
  createdAt: number;
}

export interface AgentTurnRequest {
  message: string;
  history: Array<{ role: "user" | "agent"; text: string }>;
  state: HarnessState;
  pageContext?: {
    pathname?: string;
    currentProduct?: {
      id?: string;
      sku: string;
      name: string;
      price: number;
      stock: number;
    };
    cart?: {
      items: Array<{ sku: string; name: string; qty: number; price: number }>;
      count: number;
      total: number;
    };
  };
  /** Disparo directo desde el botón "Cotizar" de una tarjeta de producto. */
  triggerProduct?: string;
}

export interface AgentTurnResponse {
  text: string;
  paso: AgentStepState | null;
  options: string[];
  directive: AgentDirective;
  state: HarnessState;
  confirmedOrder?: ConfirmedOrder;
  cartActions?: CartActionPayload[];
  navigateTo?: string;
  engine: "llm" | "deterministic";
}

export function createInitialHarnessState(): HarnessState {
  return {
    paso: null,
    lead: {},
    quotedOptions: [],
    selectedOptionNumber: null,
    draftItems: [],
    seenProductIds: [],
    availableSlots: [],
    occupiedSlots: {},
    confirmedOrders: [],
    closedByUser: false,
    greeted: true,
  };
}
