/**
 * Regresión del buscador del storefront (determinística, sin navegador).
 * Caso real reportado: "taladors" / "taladores" / "taladros?" deben llegar al
 * Taladro Percutor (p018) y NO a una ventana de resultados vacía.
 *   npx tsx scripts/test-search.ts
 * Falla (exit 1) si algún caso no da el top-1 esperado.
 */
import { searchProductsGeneric, matchCategories } from "../src/lib/search";

let fails = 0;

function topIs(query: string, expectedId: string) {
  const [first] = searchProductsGeneric(query);
  const got = first?.product.id ?? "(vacío)";
  const ok = got === expectedId;
  if (!ok) fails++;
  const title = first?.product.name.slice(0, 42) ?? "-";
  console.log(`${ok ? "OK  " : "FAIL"} "${query}" -> ${got} ${title}${ok ? "" : ` (esperado ${expectedId})`}`);
}

function hasResults(query: string) {
  const n = searchProductsGeneric(query).length;
  const ok = n > 0;
  if (!ok) fails++;
  console.log(`${ok ? "OK  " : "FAIL"} "${query}" -> ${n} resultado(s)`);
}

function categoryChip(query: string, expectedName: string) {
  const ok = matchCategories(query).some(
    (c) => c.name.includes(expectedName) || c.subcategories.some((s) => s.name.includes(expectedName))
  );
  if (!ok) fails++;
  console.log(`${ok ? "OK  " : "FAIL"} categorías de "${query}" incluyen "${expectedName}"`);
}

// Taladro percutor (p018): la consulta con falta de tipeo que reportó el cliente.
topIs("taladro", "p018");
topIs("taladros", "p018");
topIs("taladros?", "p018");
topIs("taladors", "p018");
topIs("taladores", "p018");
topIs("talador", "p018");
topIs("taladro percutor", "p018");
topIs("hola tienes taladors por ahí?", "p018");
topIs("taldro", "p018"); // typo Levenshtein 1
// Otros rubros: plurales, sinónimos y typos.
topIs("siera calar", "p035");
topIs("ampolletas", "p025");
topIs("distanciometro", "p040");
topIs("pinza amperimetrica", "p019");
hasResults("taladors");
hasResults("esmeril");
categoryChip("taladors", "Taladros");
categoryChip("taladros?", "Taladros");

console.log(fails ? `FALLARON ${fails}` : "SEARCH OK");
process.exit(fails ? 1 : 0);
