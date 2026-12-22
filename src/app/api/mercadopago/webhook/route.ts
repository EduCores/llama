import { NextRequest, NextResponse } from "next/server";
import { Payment } from "mercadopago";
import { db } from "@/data";
import {
  getMercadoPagoClient,
  mpStatusToOrderStatus,
  verifyMercadoPagoWebhookSignature,
} from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const search = new URL(req.url).searchParams;
    const rawPaymentId = body?.data?.id ?? search.get("data.id") ?? search.get("id");
    const paymentId = rawPaymentId != null && String(rawPaymentId).trim() ? String(rawPaymentId).trim() : null;
    const topic = body?.type || body?.topic || search.get("type") || search.get("topic");

    // Solo procesamos eventos de pago; consultamos el pago real en la API de MP.
    if (topic && topic !== "payment" && topic !== "payment.created" && topic !== "payment.updated") {
      return NextResponse.json({ received: true, ignored: topic });
    }

    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
    if (webhookSecret) {
      const valid = verifyMercadoPagoWebhookSignature({
        xSignature: req.headers.get("x-signature"),
        xRequestId: req.headers.get("x-request-id"),
        dataId: paymentId,
        secret: webhookSecret,
      });
      if (!valid) {
        console.warn(`[MercadoPago webhook] firma inválida para payment=${paymentId ?? "-"}`);
        return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
      }
    }

    if (paymentId && process.env.MERCADOPAGO_ACCESS_TOKEN?.trim()) {
      const payment = new Payment(getMercadoPagoClient());
      const p = await payment.get({ id: paymentId });
      const status = mpStatusToOrderStatus(p.status);

      console.log(
        `[MercadoPago webhook] payment=${paymentId} status=${p.status} detail=${p.status_detail ?? "-"} amount=${p.transaction_amount ?? "-"} ref=${p.external_reference ?? "-"}`
      );

      const ref = p.external_reference;
      if (ref) {
        const order = await db.orders.findByExternalRef(ref);
        if (order) await db.orders.updateStatus(order.orderId, status);
      }
    } else {
      console.log(`[MercadoPago webhook] recibido payment=${paymentId ?? "-"} (sin token para validar)`);
    }

    return NextResponse.json({ received: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error en webhook MercadoPago";
    console.error("[MercadoPago webhook]", msg);
    return NextResponse.json({ received: true, warning: msg });
  }
}

export async function GET() {
  return NextResponse.json({
    status: "MercadoPago webhook activo. Use POST.",
    configured: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim()),
    signatureRequired: Boolean(process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim()),
  });
}
