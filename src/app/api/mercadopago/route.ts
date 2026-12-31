import { NextRequest, NextResponse } from "next/server";
import { Preference } from "mercadopago";
import {
  getMercadoPagoClient,
  getMercadoPagoToken,
  isMercadoPagoSandbox,
  isPublicHttpsUrl,
} from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IncomingItem {
  id?: string;
  title?: string;
  quantity?: number;
  unit_price?: number;
  picture_url?: string;
}

function extractMpErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object") {
    const obj = err as { message?: unknown; cause?: unknown };
    if (typeof obj.message === "string" && obj.message) return obj.message;
    if (Array.isArray(obj.cause) && obj.cause.length > 0) {
      const first = obj.cause[0] as { description?: unknown; message?: unknown };
      if (typeof first?.description === "string") return first.description;
      if (typeof first?.message === "string") return first.message;
    }
  }
  return "Error creando preferencia MercadoPago";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { items, shippingCost, payer, externalReference, notificationUrl, backUrls } = body as {
      items?: IncomingItem[];
      shippingCost?: number;
      payer?: { name?: string; email?: string };
      externalReference?: string;
      notificationUrl?: string;
      backUrls?: { success?: string; failure?: string; pending?: string };
    };

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Faltan items para la preferencia" }, { status: 400 });
    }

    const mappedItems = [];
    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      const title = String(it?.title ?? "").trim();
      const qty = Number(it?.quantity);
      const unitPrice = Number(it?.unit_price);
      if (!title || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
        return NextResponse.json(
          { error: `Item inválido en posición ${idx + 1} (título, cantidad y precio requeridos)` },
          { status: 400 }
        );
      }
      mappedItems.push({
        id: String(it?.id || `llama-${idx + 1}`),
        title: title.slice(0, 250),
        quantity: Math.max(1, Math.round(qty)),
        unit_price: Math.round(unitPrice),
        currency_id: "CLP",
        ...(it?.picture_url && isPublicHttpsUrl(it.picture_url) ? { picture_url: it.picture_url } : {}),
      });
    }

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      new URL(req.url).origin;

    const refQuery = externalReference ? `&ref=${encodeURIComponent(externalReference)}` : "";
    const resolvedBackUrls = {
      success: backUrls?.success || `${origin}/checkout/success?gateway=mercadopago${refQuery}`,
      failure: backUrls?.failure || `${origin}/checkout/success?gateway=mercadopago&status=failure${refQuery}`,
      pending: backUrls?.pending || `${origin}/checkout/success?gateway=mercadopago&status=pending${refQuery}`,
    };

    const candidateNotificationUrl =
      process.env.MERCADOPAGO_WEBHOOK_URL?.trim() ||
      notificationUrl ||
      `${origin}/api/mercadopago/webhook`;

    const token = getMercadoPagoToken();
    const sandbox = isMercadoPagoSandbox(token);
    const client = getMercadoPagoClient();
    const preference = new Preference(client);

    const parsedShipping = Number(shippingCost ?? 0);
    const hasShipping = Number.isFinite(parsedShipping) && parsedShipping > 0;

    // En sandbox, enviar un payer.email real (no @testuser.com) provoca:
    // "Una de las partes con la que intentas hacer el pago es de prueba."
    const rawPayerEmail = payer?.email?.trim() || "";
    const resolvedPayerEmail = sandbox
      ? rawPayerEmail.toLowerCase().endsWith("@testuser.com")
        ? rawPayerEmail
        : process.env.MERCADOPAGO_TEST_PAYER_EMAIL?.trim() || undefined
      : rawPayerEmail || undefined;

    const resolvedPayer =
      resolvedPayerEmail || payer?.name
        ? {
            ...(payer?.name ? { name: payer.name } : {}),
            ...(resolvedPayerEmail ? { email: resolvedPayerEmail } : {}),
          }
        : undefined;

    const result = await preference.create({
      body: {
        items: mappedItems,
        ...(hasShipping
          ? { shipments: { cost: Math.round(parsedShipping), mode: "not_specified" } }
          : {}),
        payer: resolvedPayer,
        external_reference: externalReference || undefined,
        back_urls: resolvedBackUrls,
        ...(isPublicHttpsUrl(resolvedBackUrls.success) ? { auto_return: "approved" } : {}),
        ...(isPublicHttpsUrl(candidateNotificationUrl)
          ? { notification_url: candidateNotificationUrl }
          : {}),
        statement_descriptor: "LLAMA IMPORT",
      },
    });

    // Mercado Pago deprecó sandbox_init_point para credenciales modernas (APP_USR-):
    // el entorno (prueba vs producción) lo define el Access Token y siempre se usa init_point.
    const redirectUrl = result.init_point || result.sandbox_init_point;

    return NextResponse.json({
      id: result.id,
      init_point: result.init_point,
      sandbox_init_point: result.sandbox_init_point,
      redirect_url: redirectUrl,
      sandbox,
    });
  } catch (err: unknown) {
    const msg = extractMpErrorMessage(err);
    const isMissingToken = msg.includes("MERCADOPAGO_ACCESS_TOKEN");
    console.error("[MercadoPago create]", msg, err);
    return NextResponse.json({ error: msg }, { status: isMissingToken ? 503 : 500 });
  }
}
