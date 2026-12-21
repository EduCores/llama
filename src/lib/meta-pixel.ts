/**
 * Meta Pixel ligero para Llama Import — carga dinámica sin tocar el layout estático.
 * - initMetaPixel(): pregunta a ACS por el Pixel ID (no es secreto) e inyecta fbq.
 * - trackMetaEvent(): envia eventos estandar con cola segura (inicis antes de cargar).
 * Sin pixel configurado en ACS: no hace nada (la tienda no se rompe).
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

const ACS_URL = process.env.NEXT_PUBLIC_ACS_API_URL ?? "https://agentic-commerce-stack.vercel.app";

let ready: Promise<string | null> | null = null;

function injectBaseScript(pid: string) {
  if (typeof window === "undefined") return;
  if ((window as { fbq?: unknown }).fbq) return;
  // Cola de respaldo: fbevents.js la drena al cargar (mismo comportamiento del snippet oficial).
  const w = window;
  w.fbq = (...args: unknown[]) => {
    w._fbq = w._fbq || [];
    (w._fbq as unknown[]).push(args);
  };
  w.fbq("init", pid);
  w.fbq("track", "PageView");
  const s = document.createElement("script");
  s.async = true;
  s.defer = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
}

export function initMetaPixel(): Promise<string | null> {
  if (ready) return ready;
  ready = (async () => {
    try {
      const r = await fetch(`${ACS_URL}/api/meta/pixel`, { cache: "no-store" });
      if (!r.ok) return null;
      const j = (await r.json().catch(() => ({}))) as { pixelId?: string | null };
      const pid = typeof j.pixelId === "string" && j.pixelId ? j.pixelId : null;
      if (pid) injectBaseScript(pid);
      return pid;
    } catch {
      return null;
    }
  })();
  return ready;
}

export async function trackMetaEvent(event: string, data?: Record<string, unknown>, opts?: { eventID?: string }) {
  if (typeof window === "undefined") return;
  const pid = await initMetaPixel();
  if (!pid) return;
  const w = window as { fbq?: (...args: unknown[]) => void };
  if (typeof w.fbq !== "function") return;
  if (opts?.eventID) {
    w.fbq("track", event, data ?? {}, { eventID: opts.eventID });
  } else {
    w.fbq("track", event, data ?? {});
  }
}