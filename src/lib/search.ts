import { products, superCategories } from "@/lib/mock-data";
import type { Product, SuperCategory } from "@/types";

/**
 * Búsqueda genérica de catálogo: busca un término libre (ej: "taladro")
 * en TODO el catálogo (nombre, SKU, descripción, marca, subcategoría y tags),
 * sin quedar limitado a una sola categoría.
 */

export interface SearchResult {
  product: Product;
  score: number;
}

// Normaliza: minúsculas y sin acentos, para que "multimetro" matchee "multímetro"
function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Singulariza simple: "taladros" -> "taladro", "prensas" -> "prensa"
function stems(token: string): string[] {
  const list = [token];
  if (token.endsWith("es") && token.length > 4) list.push(token.slice(0, -2));
  if (token.endsWith("s") && token.length > 3) list.push(token.slice(0, -1));
  return list;
}

/**
 * Sinónimos del rubro: lo que escribe el cliente → término que usa el catálogo.
 * Alineado con el buscador del agente (ACS, agent/lib/search/synonyms.ts):
 * "talador" / "taladores" / "taladors" deben encontrar el taladro igual.
 */
const SYNONYMS: Record<string, string[]> = {
  // Herramientas
  taladro: ["taladradora", "talador", "taladores", "rotomartillo", "perforadora"],
  taladradora: ["taladro", "talador"],
  talador: ["taladro", "taladradora"],
  taladores: ["taladro", "taladros"],
  perforadora: ["taladro"],
  rotomartillo: ["taladro"],
  atornillador: ["destornillador", "tornillador", "atornilladora"],
  destornillador: ["atornillador", "tornillador"],
  amoladora: ["esmeril", "radial", "esmeriladora"],
  esmeril: ["amoladora", "radial", "esmeriladora"],
  radial: ["amoladora", "esmeril"],
  sierra: ["caladora"],
  caladora: ["sierra"],
  // Medición
  multimetro: ["tester", "multitester", "polimetro"],
  tester: ["multimetro", "multitester", "polimetro"],
  multitester: ["multimetro"],
  polimetro: ["multimetro"],
  distanciometro: ["medidor laser", "metro laser"],
  "medidor laser": ["distanciometro", "metro laser"],
  // Soldadura / redes
  cautin: ["soldador", "soldadura"],
  soldador: ["cautin"],
  crimpadora: ["ponchadora"],
  ponchadora: ["crimpadora"],
  // Iluminación
  "lampara uv": ["tubo uv", "luz ultravioleta", "germicida"],
  germicida: ["uv", "luz ultravioleta"],
  // Estado del producto
  inalambrico: ["a bateria", "sin cable", "recargable"],
  "a bateria": ["inalambrico"],
};

/** Variantes de un token: él mismo + plurales + sinónimos del diccionario. */
function expandToken(token: string): string[] {
  const out = new Set<string>();
  for (const variant of stems(token)) {
    out.add(variant);
    for (const synonym of SYNONYMS[variant] ?? []) out.add(synonym);
  }
  return Array.from(out);
}

/** Distancia de Levenshtein (mide errores de tipeo: "taldro" ↔ "taladro"). */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[b.length];
}

/**
 * ¿La palabra del catálogo está a uno o dos errores de tipeo del token?
 * Solo con tokens de 5+ letras: los cortos generan falsos positivos.
 */
function typoMatch(token: string, word: string): boolean {
  if (token.length < 5 || word.length < 5) return false;
  if (Math.abs(token.length - word.length) > 2) return false;
  return levenshtein(token, word) <= (Math.max(token.length, word.length) >= 8 ? 2 : 1);
}

export function scoreProductForQuery(p: Product, query: string): number {
  const q = normalize(query).trim();
  if (!q) return 0;
  // Tokens sin puntuación de borde ("taladros?" → "taladros"): el chat del agente
  // pasa la frase tal cual y el "?" dejaba el token inservible.
  const tokens = q
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter(Boolean);
  if (!tokens.length) return 0;

  const name = normalize(p.name);
  const sku = normalize(p.sku);
  const brand = normalize(p.brand);
  const tags = normalize((p.tags ?? []).join(" "));
  const subcategory = normalize(p.subcategory);
  const body = normalize([p.description, p.shortDescription].join(" "));

  let score = 0;
  for (const raw of tokens) {
    for (const t of expandToken(raw)) {
      // El término literal pesa más que su plural/sinónimo: el orden entre
      // productos que calzan por diccionario sigue siendo predecible.
      const literal = t === raw;
      if (sku.includes(t)) score += literal ? 6 : 5;
      if (name.includes(t)) score += literal ? 5 : 4;
      if (tags.includes(t)) score += literal ? 3 : 2;
      if (subcategory.includes(t)) score += 2;
      if (brand.includes(t)) score += 2;
      if (body.includes(t)) score += 1;
    }
    // Errores de tipeo ("taldro", "siera"): calza débil contra las palabras del
    // nombre y, con menos peso, contra tags/subcategoría/marca.
    for (const word of name.split(/[^a-z0-9]+/)) {
      if (typoMatch(raw, word)) {
        score += 4;
        break;
      }
    }
    for (const word of `${tags} ${subcategory} ${brand}`.split(/[^a-z0-9]+/)) {
      if (typoMatch(raw, word)) {
        score += 2;
        break;
      }
    }
  }
  return score;
}

export function searchProductsGeneric(query: string, limit?: number): SearchResult[] {
  const qn = normalize(query).trim();

  // Colecciones especiales: "ofertas" y "destacados" no son búsquedas de texto,
  // son filtros categóricos del catálogo.
  if (/^(ofertas?|descuentos?|promos?|promociones?|remates?|cyber(day)?|sale|liquidacion(es)?|ofertas flash)$/.test(qn)) {
    const ofertas = products
      .filter((p) => (p.originalPrice && p.originalPrice > p.price) || p.isFlashSale)
      .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0) || b.soldCount - a.soldCount);
    return (limit ? ofertas.slice(0, limit) : ofertas).map((product) => ({ product, score: 100 }));
  }
  if (/^(destacados?|recomendados?|featured|populares|mas vendidos|mejores vendidos|bestsellers?|lo mas vendido|top( ventas)?)$/.test(qn)) {
    const destacados = products
      .filter((p) => p.isFeatured || p.isBestSeller)
      .sort((a, b) => Number(b.isFeatured ?? false) - Number(a.isFeatured ?? false) || b.soldCount - a.soldCount);
    return (limit ? destacados.slice(0, limit) : destacados).map((product) => ({ product, score: 100 }));
  }

  const results = products
    .map((p) => ({ product: p, score: scoreProductForQuery(p, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.product.soldCount - a.product.soldCount);
  return limit ? results.slice(0, limit) : results;
}

// Categorías cuyo nombre o subcategorías coinciden con la búsqueda (para chips de acceso directo)
export function matchCategories(query: string): SuperCategory[] {
  const q = normalize(query).trim();
  if (!q) return [];
  const tokens = q
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter((t) => t.length >= 3);
  if (!tokens.length) return [];
  return superCategories.filter((c) => {
    const names = [c.name, ...c.subcategories.map((s) => s.name)].map(normalize);
    return names.some((n) => tokens.some((t) => expandToken(t).some((s) => n.includes(s))));
  });
}