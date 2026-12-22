import { createHmac, timingSafeEqual } from "crypto";
import { MercadoPagoConfig } from "mercadopago";
import type { OrderStatus } from "@/data";

export function getMercadoPagoToken(): string {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new Error("Falta MERCADOPAGO_ACCESS_TOKEN en las variables de entorno");
  }
  return token;
}

export function getMercadoPagoClient(): MercadoPagoConfig {
  return new MercadoPagoConfig({ accessToken: getMercadoPagoToken() });
}

export function isMercadoPagoSandbox(token?: string): boolean {
  if (process.env.MERCADOPAGO_SANDBOX === "true") return true;
  if (process.env.MERCADOPAGO_SANDBOX === "false") return false;
  const effective = (token ?? process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").trim();
  return effective.startsWith("TEST-");
}

export function isPublicHttpsUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname !== "localhost" &&
      u.hostname !== "127.0.0.1" &&
      !u.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

export function mpStatusToOrderStatus(status: string | undefined): OrderStatus {
  switch (status) {
    case "approved":
      return "approved";
    case "pending":
    case "in_process":
    case "authorized":
    case "in_mediation":
      return "pending";
    case "rejected":
    case "cancelled":
    case "refunded":
    case "charged_back":
      return "rejected";
    default:
      return "failed";
  }
}

export function verifyMercadoPagoWebhookSignature(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
}): boolean {
  const { xSignature, xRequestId, dataId, secret } = params;
  if (!xSignature || !secret) return false;

  let ts: string | undefined;
  let v1: string | undefined;
  for (const part of xSignature.split(",")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "ts") ts = val;
    else if (key === "v1") v1 = val;
  }

  if (!ts || !v1) return false;

  const manifestParts: string[] = [];
  if (dataId) manifestParts.push(`id:${dataId.toLowerCase()};`);
  if (xRequestId) manifestParts.push(`request-id:${xRequestId};`);
  manifestParts.push(`ts:${ts};`);
  const manifest = manifestParts.join("");

  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(v1.toLowerCase(), "utf8");
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}
