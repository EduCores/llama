import { NextRequest, NextResponse } from "next/server";
import { Payment } from "mercadopago";
import { db } from "@/data";
import { getMercadoPagoClient, mpStatusToOrderStatus } from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const paymentId = (searchParams.get("payment_id") || searchParams.get("collection_id") || "").trim() || null;
    const externalRef = (searchParams.get("external_reference") || searchParams.get("ref") || "").trim() || null;

    if (paymentId && /^\d+$/.test(paymentId) && process.env.MERCADOPAGO_ACCESS_TOKEN?.trim()) {
      const payment = new Payment(getMercadoPagoClient());
      const p = await payment.get({ id: paymentId });
      const status = mpStatusToOrderStatus(p.status);
      const ref = p.external_reference || externalRef || null;

      let order = ref ? await db.orders.findByExternalRef(ref) : undefined;
      if (order && order.status !== status) {
        order = (await db.orders.updateStatus(order.orderId, status)) ?? order;
      }

      return NextResponse.json({
        verified: true,
        paymentId: String(p.id ?? paymentId),
        mpStatus: p.status ?? null,
        mpStatusDetail: p.status_detail ?? null,
        status,
        externalReference: ref,
        order: order ?? null,
      });
    }

    const order = externalRef ? await db.orders.findByExternalRef(externalRef) : undefined;
    return NextResponse.json({
      verified: false,
      paymentId,
      mpStatus: null,
      mpStatusDetail: null,
      status: order?.status ?? null,
      externalReference: externalRef,
      order: order ?? null,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error verificando pago en MercadoPago";
    console.error("[MercadoPago verify]", msg);
    return NextResponse.json({ verified: false, error: msg }, { status: 500 });
  }
}
