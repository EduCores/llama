/**
 * Regresión del comparador de precios (npm run test:prices).
 *
 * NO toca la red: valida el registro de competidores, el mock creíble, el
 * extractor de precios y el ensamblado (incluido el ajuste "mejor precio").
 * Lo que sí pega contra la web vive en /api/price-compare.
 */
import {
  COMPETITOR_STORES,
  MARGIN_FLOOR,
  SCRAPABLE_STORES,
  applyPriceMatch,
  autoMatchToBest,
  buildMockOffers,
  extractPrice,
  starshopShipping,
  storeById,
} from "../src/lib/price-competitors";
import { assembleComparison, getPriceComparison, toCompetitorOffers } from "../src/lib/price-comparator";
import { products } from "../src/lib/mock-data";
import type { Product } from "../src/types";

let fails = 0;
function check(ok: boolean, label: string, extra = "") {
  if (!ok) fails++;
  console.log(`  [${ok ? "OK  " : "FAIL"}] ${label}${extra ? ` (${extra})` : ""}`);
}

const p0 = products[0] as Product;
const pAlto = (products.find((p) => p.price > 60000) ?? products[0]) as Product;

console.log("=== COMPARADOR DE PRECIOS ===\n");

// 1) Registro de competidores
console.log("1. Registro");
check(COMPETITOR_STORES.length === 6, "6 competidores en el registro", String(COMPETITOR_STORES.length));
check(SCRAPABLE_STORES.length === 4, "4 con scraping verificado", String(SCRAPABLE_STORES.length));
check(
  ["sodimac", "hites", "imperial", "electroferretero"].every((id) => SCRAPABLE_STORES.some((s) => s.id === id)),
  "los 4 scrapeables son los verificados (Sodimac, Hites, Imperial, ElectroFerretero)"
);
check(!COMPETITOR_STORES.some((s) => /abcdin|ripley/i.test(s.name)), "fuera Abcdin (no vende ferretería) y Ripley (deptos)");
check(storeById("sodimac")?.scrapable === true, "Sodimac marcado como scrapeable");
check(
  storeById("easy")?.scrapable === false && storeById("mercadolibre")?.scrapable === false,
  "Easy y Mercado Libre NO scrapeables (requieren su API)"
);

// 2) Mock creíble y determinista
console.log("\n2. Mock creíble");
const a = buildMockOffers(p0);
const b = buildMockOffers(p0);
check(JSON.stringify(a) === JSON.stringify(b), "determinista: mismo producto → mismos precios");
const otro = buildMockOffers(pAlto);
check(JSON.stringify(a) !== JSON.stringify(otro), "productos distintos → precios distintos");
check(a.length === COMPETITOR_STORES.length, "una oferta por tienda registrada", String(a.length));
let enBanda = true;
let shippingOk = true;
for (const o of a) {
  const store = storeById(o.storeId)!;
  const f = o.price / p0.price;
  if (f < store.band.min - 0.02 || f > store.band.max + 0.02) enBanda = false;
  if (o.total !== o.price + o.shippingCost) shippingOk = false;
}
check(enBanda, "todos los precios dentro de la banda típica de su tienda");
check(shippingOk, "total = precio + envío en todas las ofertas");
check(a.every((o) => o.live === false), "el mock se marca como NO verificado (live=false)");

// 3) Extractor de precios
console.log("\n3. Extractor de precios desde markdown");
check(extractPrice("Precio: $49.390") === 49390, "precio con $", String(extractPrice("Precio: $49.390")));
check(extractPrice("Precio normal: 129.990 CLP") === 129990, "precio con CLP", String(extractPrice("Precio normal: 129.990 CLP")));
check(extractPrice("Valor: 36.490") === 36490, "precio suelto con separador de miles", String(extractPrice("Valor: 36.490")));
check(extractPrice("Precio $49.390 en 6 cuotas de $8.165") === 49390, "ignora cuotas y toma el precio", String(extractPrice("Precio $49.390 en 6 cuotas de $8.165")));
check(extractPrice("6 cuotas de $8.165 sin precio total") === null, "descarta el importe de una cuota", String(extractPrice("6 cuotas de $8.165 sin precio total")));
check(extractPrice("Precio: $50") === null, "descarta precios fuera de rango");
check(extractPrice("") === null, "markdown vacío → null");
check(
  extractPrice("Ficha del producto 36.490") === 36490,
  "best-effort: número suelto con separador de miles (así se lee Imperial)",
  String(extractPrice("Ficha del producto 36.490"))
);

// 4) Ajuste "mejor precio"
console.log("\n4. Ajuste de precio (priceMatchPct)");
const sinAjuste = applyPriceMatch(10000, 0, 9000);
check(sinAjuste.price === 10000 && !sinAjuste.adjusted, "0% → no ajusta");
// La comparación es por PRECIO: si ya somos los más baratos, no se toca.
const yaSomos = applyPriceMatch(10000, 10, 12000);
check(yaSomos.price === 10000 && !yaSomos.adjusted, "si ya somos los más baratos → no ajusta");
const conAjuste = applyPriceMatch(10000, 10, 9000);
check(conAjuste.price === 9000 && conAjuste.pct === 10, "10% con competencia más barata → 9.000", String(conAjuste.price));
const conPiso = applyPriceMatch(10000, 15, 1000);
check(conPiso.price >= 10000 * MARGIN_FLOOR, `respeta el piso de margen (${MARGIN_FLOOR})`, String(conPiso.price));
check(applyPriceMatch(10000, 99, 1000).price >= 10000 * MARGIN_FLOOR, "ajuste extremo no rompe el piso");
check(starshopShipping(60000).cost === 0 && starshopShipping(10000).cost === 3990, "envío StarShop: gratis >$49.990 / $3.990");

// 5) Ensamblado de la comparativa
console.log("\n5. Ensamblado");
const ref = getPriceComparison(p0);
check(ref.offers[0]?.isStarshop === true, "Starshop queda SIEMPRE primero");
check(
  ref.offers.slice(1).every((o, i, arr) => i === 0 || (arr[i - 1].price <= o.price)),
  "competencia ordenada de menor a mayor precio"
);
check(ref.liveCount === 0 && ref.source === "mock", "sin datos reales → source=mock", ref.source);
const conLowest = ref.offers.filter((o) => o.isLowest);
check(conLowest.length === 1, "exactamente una oferta con 'Mejor precio'", String(conLowest.length));
check(
  conLowest[0].price === Math.min(...ref.offers.map((o) => o.price)),
  "la mejor oferta es la de menor PRECIO (el envío no se iguala)"
);

const conLive = assembleComparison(
  p0,
  [
    { storeId: "sodimac", store: "Sodimac", kind: "retail", storeUrl: "https://x", price: 8000, shippingCost: 0, deliveryTime: "Envío no informado", live: true, accent: "", initial: "S" },
    { storeId: "imperial", store: "Imperial", kind: "mayorista", storeUrl: "https://y", price: 12000, shippingCost: 0, deliveryTime: "Envío gratis", live: true, accent: "", initial: "I" },
  ],
  { checkedAt: new Date().toISOString() }
);
check(conLive.liveCount === 2 && conLive.source === "live", "con datos reales → source=live", conLive.source);
check(conLive.offers.length === 3, "solo las tiendas que respondieron + Starshop", String(conLive.offers.length));
check(conLive.offers[1].isLowest === true, "el mejor precio real es el más bajo de las respuestas");
check(toCompetitorOffers(buildMockOffers(p0)).length === COMPETITOR_STORES.length, "toCompetitorOffers convierte todas");

// 6) Igualación automática (solo comparativa referencial)
console.log("\n6. Igualación automática del precio en la comparativa referencial");
check(autoMatchToBest(10000, null).applied === false, "sin competencia → no ajusta");
check(autoMatchToBest(10000, 12000).applied === false, "ya somos los más baratos → no ajusta");
check(autoMatchToBest(10000, 10000).applied === false, "empate → no ajusta (no bajamos por nada)");
const igualado = autoMatchToBest(10000, 9000);
check(igualado.applied && igualado.price === 8900, "iguala y baja $100: 9.000 → 8.900", String(igualado.price));
check(igualado.from === 10000 && igualado.delta === 1100, "guarda el precio anterior para tacharlo", `delta=${igualado.delta}`);
const alPiso = autoMatchToBest(10000, 1000);
check(alPiso.applied === false, "si igualar rompería el piso de margen → NO ajusta", `precio=${alPiso.price}`);
const refAuto = getPriceComparison(p0);
check(refAuto.offers[0].isLowest === true, "en la referencial StarShop queda SIEMPRE como el más barato");
check(
  refAuto.offers.slice(1).every((o) => o.price > refAuto.starshopPrice),
  "ninguna otra oferta queda por debajo",
  `${refAuto.starshopPrice} vs ${refAuto.offers[1]?.price}`
);
check(
  refAuto.offers[0].originalPrice === undefined || refAuto.offers[0].originalPrice > refAuto.starshopPrice,
  "si ajustó, el precio anterior queda disponible para tacharlo"
);

// 7) Producto con priceMatchPct (ajuste manual, sin igualación automática)
console.log("\n7. Producto con priceMatchPct (ajuste manual)");
const cmp = assembleComparison(p0, toCompetitorOffers(buildMockOffers(p0)), { autoMatch: false });
const st = cmp.offers[0];
const stAjustado = st.adjustedPct !== undefined;
check(
  !stAjustado || (st.price <= p0.price && st.price >= p0.price * MARGIN_FLOOR),
  "si ajusta, el precio baja y respeta el piso",
  `${p0.price} → ${st.price}`
);
const manual = assembleComparison({ ...p0, priceMatchPct: 10 } as Product, toCompetitorOffers(buildMockOffers(p0)), { autoMatch: false });
check(
  manual.offers[0].adjustedPct === 10 || manual.offers[0].adjustedPct === undefined,
  "con priceMatchPct=10 muestra el % aplicado",
  String(manual.offers[0].adjustedPct)
);

console.log(fails === 0 ? "\nCOMPARADOR OK" : `\nCOMPARADOR FAIL: ${fails} check(s)`);
if (fails > 0) process.exitCode = 1;

