import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCLP(value: number) {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

/** Normaliza un folio (#ORD-12345 / #LL-9042) a referencia alfanumérica apta para WebPay y Mercado Pago. */
export function normalizeExternalRef(orderId: string): string {
  return orderId.replace(/^#/, "").replace(/[^A-Za-z0-9]/g, "").slice(0, 26);
}
