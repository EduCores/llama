/**
 * GET /api/price-compare?id=p018
 *
 * Compara el precio de un producto con las tiendas COMPETIDORAS REALES.
 * Flujo por tienda (en paralelo, con timeout y caché de 6 h):
 *   1) descubre la URL de la ficha (Jina Search con `site:` → si no, la página
 *      de búsqueda de la tienda leída con Jina Reader);
 *   2) lee la ficha y extrae el precio con `extractPrice`.
 *
 * Reglas de la respuesta (son las que pidió el dueño):
 *   - Si 1+ tiendas respondieron → se devuelven SOLO esas (nunca se inventan
 *     filas para completar la lista).
 *   - Si ninguna respondió → se devuelve el mock creíble, marcado como
 *     referencial (`source: "mock"`), y la UI lo etiqueta "Estimado".
 *
 * ENV:
 *   JINA_API_KEY            recomendado: sin key funciona en modo anónimo (más lento y limitado)
 *   PRICE_COMPARE_ENABLED   off | on (default on)
 *   PRICE_COMPARE_TTL_HOURS caché por producto (default 6)
 */
import { NextResponse } from "next/server";
import { products } from "@/lib/mock-data";
import {
  COMPETITOR_STORES,
  SCRAPABLE_STORES,
  buildMockOffers,
  extractPrice,
  searchLadder,
  type CompetitorStore,
} from "@/lib/price-competitors";
import {
  assembleComparison,
  autoMatchEnabled,
  toCompetitorOffers,
  type CompetitorOffer,
} from "@/lib/price-comparator";

export const dynamic = "force-dynamic";

const JINA_READ = "https://r.jina.ai/";
const JINA_SEARCH = "https://s.jina.ai/";
const PER_STORE_TIMEOUT_MS = 12_000;
/** La búsqueda responde rápido; si no, no vale la pena esperar (hay escalera). */
const SEARCH_TIMEOUT_MS = 9_000;

/**
 * Semáforo de scraping.
 *
 * MEDIDO 28/09/2026 en producción: con las 4 tiendas en paralelo (y su escalera
 * de hasta 3 búsquedas cada una = 12 requests juntas) Jina empieza a colgarse y
 * varias tiendas dan timeout, aunque la misma llamada aislada responde en 0,5 s.
 * Es un límite de concurrencia del lado de ellos, no un problema de key: con este
 * semáforo procesamos de a `MAX_PARALELO` tiendas la primera vez y el resto
 * espera su turno (el comparador igual pinta al instante con el mock).
 */
const MAX_PARALELO = Number(process.env.PRICE_COMPARE_CONCURRENCY ?? 2);
let activas = 0;
const esperando: Array<() => void> = [];

async function conPermiso<T>(fn: () => Promise<T>): Promise<T> {
  if (activas >= MAX_PARALELO) await new Promise<void>((r) => esperando.push(r));
  activas++;
  try {
    return await fn();
  } finally {
    activas--;
    esperando.shift()?.();
  }
}

type StoreStatus = { id: string; name: string; ok: boolean; price?: number; note?: string };
type CacheEntry = { at: number; offers: CompetitorOffer[]; status: StoreStatus[] };

/** Caché en memoria del serverless (se recalienta sola, no es un problema). */
const cache = new Map<string, CacheEntry>();

function enabled(): boolean {
  return (process.env.PRICE_COMPARE_ENABLED ?? "on").toLowerCase() !== "off";
}

function ttlMs(): number {
  const hours = Number(process.env.PRICE_COMPARE_TTL_HOURS ?? 6);
  return (Number.isFinite(hours) && hours > 0 ? hours : 6) * 3_600_000;
}

/**
 * User-Agent de navegador.
 *
 * MEDIDO 28/09/2026: con el User-Agent por defecto de Node (undici) las llamadas
 * a Jina DESDE VERCEL se cuelgan (timeout de 7-12 s) mientras que desde el
 * computador del dueño responden en 1-3 s. Eso apunta a que el WAF de Jina
 * descarta en silencio el tráfico de clientes HTTP desconocidos. Mandar un
 * User-Agent de navegador lo descarta; si no funciona, el bloqueo es por IP de
 * datacenter y hay que cambiar de proveedor (ver `?probe=1`).
 */
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36";

function jinaHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "text/markdown",
    "X-Retain-Images": "none",
    "User-Agent": BROWSER_UA,
  };
  if (process.env.JINA_API_KEY) h.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  return h;
}

/** ¿Hay key de Jina? Sin ella el buscador (`s.jina.ai`) no resuelve URLs. */
function jinaKeyConfigured(): boolean {
  return Boolean(process.env.JINA_API_KEY);
}

/**
 * `?probe=1` → requests de diagnóstico a Jina y devuelve status, latencia y el
 * error exacto de CADA endpoint por separado. Sirve para separar:
 *   - "key mala" (401)
 *   - "nos bloquean desde Vercel" (timeout)
 *   - "un endpoint va bien y el otro no" (lo que se midió el 28/09/2026: el
 *     lector r.jina.ai responde en 7-49 ms y el buscador s.jina.ai se cuelga).
 * `?probe=search=1` agrega una búsqueda real.
 */
async function probeJina(buscar = false): Promise<Record<string, unknown>> {
  const destino = process.env.JINA_PROBE_URL ?? "https://example.com";
  const base = {
    userAgent: BROWSER_UA.slice(0, 40) + "...",
    keyLength: (process.env.JINA_API_KEY ?? "").length,
  };
  const timings: Record<string, unknown> = {};

  // 1) Lector (r.jina.ai)
  {
    const started = Date.now();
    try {
      const r = await fetch(`${JINA_READ}${destino}`, {
        headers: jinaHeaders(),
        signal: AbortSignal.timeout(12_000),
      });
      const body = await r.text();
      timings.lector = { status: r.status, ms: Date.now() - started, chars: body.length };
    } catch (e) {
      const cause = e instanceof Error ? (e.cause as { code?: string; message?: string } | undefined) : undefined;
      timings.lector = {
        status: 0,
        ms: Date.now() - started,
        error: e instanceof Error ? `${e.name}: ${cause?.code ?? cause?.message ?? e.message}` : String(e),
      };
    }
  }

  // 2) Buscador (s.jina.ai) — opcional, es el que consume cuota.
  if (buscar) {
    const started = Date.now();
    try {
      const r = await fetch(`${JINA_SEARCH}${encodeURIComponent("panel led 600x600 imperial.cl")}`, {
        headers: { ...jinaHeaders(), Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      const body = await r.text();
      let items = 0;
      try {
        const j = JSON.parse(body) as { data?: unknown[]; results?: unknown[] };
        items = (j.data ?? j.results ?? []).length;
      } catch {
        /* respuesta no JSON */
      }
      timings.buscador = { status: r.status, ms: Date.now() - started, chars: body.length, items };
    } catch (e) {
      const cause = e instanceof Error ? (e.cause as { code?: string; message?: string } | undefined) : undefined;
      timings.buscador = {
        status: 0,
        ms: Date.now() - started,
        error: e instanceof Error ? `${e.name}: ${cause?.code ?? cause?.message ?? e.message}` : String(e),
      };
    }
  }

  return { ...base, target: destino, ...timings };
}

/**
 * Nota legible para el diagnóstico de por qué una tienda no respondió.
 * Incluye el status real del buscador: 401 = key inválida o mal copiada,
 * 402/429 = sin saldo o límite, 200 = el buscador respondió pero sin resultados.
 */
function failNote(found: Discovery): string {
  if (found.url) return "ficha sin precio legible";
  const st = found.searchStatus;
  if (st === 401 || st === 403) {
    return `Jina rechazó la key (HTTP ${st}): revisa que JINA_API_KEY en Vercel sea la key completa, sin comillas`;
  }
  if (st === 402) return "Jina: sin saldo de tokens (HTTP 402)";
  if (st === 429) return "Jina: límite de requests alcanzado (HTTP 429), se reintenta en la próxima caché";
  if (st === 408 || st === 0) return "Jina no respondió (timeout/red) en el buscador ni en la lectura";
  if (st === 200) return `el buscador no encontró el producto (${found.resultsFound} resultados en el sitio)`;
  return `buscador HTTP ${st} y la tienda bloquea la lectura directa`;
}

type ReadResult = { text: string; status: number };

/** Lee una URL como markdown con Jina Reader. "" si falla o da error upstream. */
async function readUrl(url: string): Promise<ReadResult> {
  try {
    const headers = jinaHeaders();
    // Mercado Libre y algunas tiendas renderizan el precio dentro de shadow DOM,
    // por lo que sin esto la lectura sale vacía. Se activa con
    // JINA_SHADOW_DOM=1 (cuesta un poco más de cómputo).
    if ((process.env.JINA_SHADOW_DOM ?? "").trim() === "1") {
      headers["X-With-Shadow-Dom"] = "true";
    }
    const r = await fetch(`${JINA_READ}${url}`, {
      headers,
      signal: AbortSignal.timeout(PER_STORE_TIMEOUT_MS),
    });
    if (!r.ok) return { text: "", status: r.status };
    const body = await r.text();
    // Jina contesta 200 aunque el destino haya fallado: lo avisa en el cuerpo.
    if (/Target URL returned error \d{3}/i.test(body)) return { text: "", status: 599 };
    return { text: body, status: 200 };
  } catch (e) {
    return { text: "", status: e instanceof Error && e.name === "TimeoutError" ? 408 : 0 };
  }
}

type Discovery = { url: string; searchStatus: number; resultsFound: number };

/**
 * Paso 1: encontrar la URL de la ficha del producto en esa tienda.
 *
 * MEDIDO 28/09/2026 (con key): el buscador `s.jina.ai` devuelve resultados
 * útiles SOLO si el dominio va escrito en la consulta. Con el encabezado
 * `X-Site` o con `site:dominio` dentro de la consulta, responde 200 pero sin
 * resultados utilizables. Por eso las consultas llevan el dominio como palabras
 * (ver `searchLadder`: marca → sin marca → palabras clave, porque el catálogo
 * usa nombres internos que no existen en las tiendas reales) y después validamos
 * que la URL sea de ese dominio y tenga forma de ficha.
 *
 * Devuelve también el status del buscador y cuántos resultados traía: sin eso
 * no se distingue "la tienda no tiene el producto" de "la key está mala" (401),
 * que es un problema muy distinto.
 */
async function discoverProductUrl(store: CompetitorStore, queries: string[]): Promise<Discovery> {
  const domainRe = store.domain.replace(/\./g, "\\.");
  const urlRe = new RegExp(`https?://[\\w.-]*${domainRe}[^\\s)"'<>\\]]+`, "i");
  let searchStatus = 0;
  let resultsFound = 0;

  // 1a) Buscador (con key), probando cada consulta de la escalera.
  for (const consulta of queries) {
    try {
      const headers: Record<string, string> = { ...jinaHeaders(), Accept: "application/json" };
      if ((process.env.JINA_SEARCH_FULL ?? "").toLowerCase() === "1") {
        headers["X-Respond-With"] = "full-content";
      }
      const r = await fetch(`${JINA_SEARCH}${encodeURIComponent(consulta)}`, {
        headers,
        signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
      });
      searchStatus = r.status;
      if (!r.ok) continue;
      const text = await r.text();
      // a) JSON estructurado (respuesta normal con key)
      try {
        const j = JSON.parse(text) as { data?: Array<{ url?: string }>; results?: Array<{ url?: string }> };
        const candidatos = [...(j.data ?? []), ...(j.results ?? [])]
          .map((d) => (typeof d?.url === "string" ? d.url : ""))
          .filter((u) => u.includes(store.domain));
        resultsFound = candidatos.length;
        const ficha = candidatos.find((u) => store.productUrlPattern.test(u));
        if (ficha) return { url: ficha, searchStatus, resultsFound };
      } catch {
        // no es JSON: seguimos con la búsqueda por texto
      }
      // b) Texto plano (respuesta asíncrona o sin key)
      const m = text.match(urlRe);
      if (m) {
        const candidate = m[0].replace(/[.,)]+$/, "");
        if (store.productUrlPattern.test(candidate)) return { url: candidate, searchStatus, resultsFound: 1 };
      }
    } catch {
      // sin buscador: seguimos con la búsqueda de la tienda
    }
  }

  // 1b) La página de búsqueda de la tienda, leída con Jina Reader (plan B).
  const planB = await readUrl(store.searchUrl(queries[queries.length - 1] ?? ""));
  if (planB.text) {
    const m = planB.text.match(urlRe);
    if (m) {
      const candidate = m[0].replace(/[.,)]+$/, "");
      if (store.productUrlPattern.test(candidate)) return { url: candidate, searchStatus, resultsFound };
    }
  }
  return { url: "", searchStatus, resultsFound };
}

/**
 * Filtro de sanity del precio consultado.
 *
 * Un precio muy lejos del nuestro casi siempre es OTRO producto con nombre
 * parecido (distinta potencia/medida): el 28/09/2026, la búsqueda en Hites
 * devolvió $18.990 para un taladro de $129.990. Mostrar eso como "otra tienda
 * más barata" es engañoso y además dispararía el ajuste de precio.
 *
 * Rango por defecto: 35% - 250% del precio de Llama Import.
 * Ajustable con PRICE_COMPARE_BAND_MIN / PRICE_COMPARE_BAND_MAX.
 */
function bandLimits(price: number): { lo: number; hi: number } {
  const min = Number(process.env.PRICE_COMPARE_BAND_MIN ?? 0.35);
  const max = Number(process.env.PRICE_COMPARE_BAND_MAX ?? 2.5);
  return {
    lo: price * (Number.isFinite(min) && min > 0 ? min : 0.35),
    hi: price * (Number.isFinite(max) && max > 1 ? max : 2.5),
  };
}

/** Paso 2: precio de una tienda (ficha → si no, página de búsqueda). */
async function fetchStoreOffer(
  store: CompetitorStore,
  queries: string[],
  basePrice: number
): Promise<{ offer: CompetitorOffer | null; status: StoreStatus }> {
  const base = { id: store.id, name: store.name } as const;
  const { lo, hi } = bandLimits(basePrice);
  const inBand = (n: number) => n >= lo && n <= hi;
  const found = await discoverProductUrl(store, queries);

  if (found.url) {
    const ficha = await readUrl(found.url);
    const price = extractPrice(ficha.text, { min: 990, max: 10_000_000 });
    if (price) {
      if (!inBand(price)) {
        return {
          offer: null,
          status: { ...base, ok: false, price, note: "precio fuera de rango: no parece el mismo producto" },
        };
      }
      return {
        offer: {
          storeId: store.id,
          store: store.name,
          kind: store.kind,
          storeUrl: found.url,
          price,
          // El envío de la competencia todavía no se extrae: se informa 0 y la
          // UI lo muestra como "no informado" (mejor que inventar un despacho).
          shippingCost: 0,
          deliveryTime: "Envío no informado",
          live: true,
          accent: store.accent,
          initial: store.initial,
          fetchedAt: new Date().toISOString(),
        },
        status: { ...base, ok: true, price, note: found.url },
      };
    }
  }

  // Último recurso: precio directo de la página de búsqueda de la tienda.
  //
  // DESACTIVADO POR DEFECTO (PRICE_COMPARE_SEARCHPAGE_FALLBACK=on lo activa):
  // la página de resultados trae importes sueltos (cuotas, precios de otros
  // productos) y el extractor tomaba el primero — el 28/09/2026 devolvió
  // $5.001 para un producto de $6.990. Un precio inventado marcado "Verificado"
  // es peor que no mostrar precio: preferimos el mock referencial.
  if ((process.env.PRICE_COMPARE_SEARCHPAGE_FALLBACK ?? "off").toLowerCase() === "on") {
    const consulta = queries[queries.length - 1] ?? "";
    const price = extractPrice((await readUrl(store.searchUrl(consulta))).text, { min: 990, max: 10_000_000 });
    if (price) {
      if (!inBand(price)) {
        return {
          offer: null,
          status: { ...base, ok: false, price, note: "precio fuera de rango: no parece el mismo producto" },
        };
      }
      return {
        offer: {
          storeId: store.id,
          store: store.name,
          kind: store.kind,
          storeUrl: store.searchUrl(consulta),
          price,
          shippingCost: 0,
          deliveryTime: "Envío no informado",
          live: true,
          accent: store.accent,
          initial: store.initial,
          fetchedAt: new Date().toISOString(),
        },
        status: { ...base, ok: true, price, note: "precio tomado de la página de búsqueda" },
      };
    }
  }

  return {
    offer: null,
    status: { ...base, ok: false, note: failNote(found) },
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = (url.searchParams.get("id") ?? url.searchParams.get("slug") ?? "").trim();
  const refresh = url.searchParams.get("refresh") === "1";
  const product = products.find((p) => p.id === id || p.slug === id || p.sku === id);
  const probe = url.searchParams.get("probe") === "1";
  if (probe) {
    return NextResponse.json({
      ok: true,
      jinaKey: jinaKeyConfigured(),
      probe: await probeJina(url.searchParams.get("search") === "1"),
    });
  }
  if (!product) {
    return NextResponse.json({ ok: false, error: "Producto no encontrado" }, { status: 404 });
  }

  if (!enabled()) {
    return NextResponse.json({
      ok: true,
      source: "mock",
      checkedAt: null,
      note: "PRICE_COMPARE_ENABLED=off",
      storeStatus: [],
      comparison: assembleComparison(product, toCompetitorOffers(buildMockOffers(product)), {
        checkedAt: null,
        autoMatch: autoMatchEnabled(),
      }),
    });
  }

  const cached = cache.get(product.id);
  if (!refresh && cached && Date.now() - cached.at < ttlMs()) {
    const at = new Date(cached.at).toISOString();
    return NextResponse.json({
      ok: true,
      cached: true,
      source: "live",
      checkedAt: at,
      storeStatus: cached.status,
      comparison: assembleComparison(product, cached.offers, { checkedAt: at }),
    });
  }

  const startedAt = Date.now();
  const results = await Promise.all(
    SCRAPABLE_STORES.map(async (store) => {
      try {
        return await conPermiso(() => fetchStoreOffer(store, searchLadder(product, store), product.price));
      } catch (e) {
        return {
          offer: null,
          status: {
            id: store.id,
            name: store.name,
            ok: false,
            note: e instanceof Error ? e.message.slice(0, 80) : "error",
          },
        };
      }
    })
  );

  const offers = results.map((r) => r.offer).filter((o): o is CompetitorOffer => o !== null);
  const storeStatus = results.map((r) => r.status);
  const checkedAt = new Date().toISOString();

  // Solo se cachean ofertas REALES: si nadie respondió, cada visita reintenta
  // (el TTL evita martillar contra Jina en cada render).
  if (offers.length > 0) cache.set(product.id, { at: Date.now(), offers, status: storeStatus });

  const useMock = offers.length === 0;
  const comparison = assembleComparison(
    product,
    useMock ? toCompetitorOffers(buildMockOffers(product)) : offers,
    // La igualación automática es solo de la comparativa REFERENCIAL: con datos
    // reales manda el `priceMatchPct` del producto (decisión del dueño).
    { checkedAt: useMock ? null : checkedAt, autoMatch: useMock && autoMatchEnabled() }
  );

  return NextResponse.json({
    ok: true,
    cached: false,
    source: comparison.source,
    checkedAt: useMock ? null : checkedAt,
    elapsedMs: Date.now() - startedAt,
    queried: SCRAPABLE_STORES.length,
    totalStores: COMPETITOR_STORES.length,
    jinaKey: jinaKeyConfigured(),
    hint: jinaKeyConfigured()
      ? null
      : "Sin JINA_API_KEY el buscador web no está disponible: solo se pueden leer fichas por URL directa. Configúrala en Vercel (o .env.local) para que Imperial, ElectroFerretero y Sodimac entreguen precio.",
    storeStatus,
    comparison,
  });
}

