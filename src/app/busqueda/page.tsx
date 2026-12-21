import type { Metadata } from "next";
import { SearchResultsView } from "@/components/modules/SearchResultsView";
import { searchProductsGeneric, matchCategories } from "@/lib/search";
import { products } from "@/lib/mock-data";

// Búsqueda genérica: /busqueda?q=taladro -> ventana con TODOS los taladros del catálogo
// También acepta ?skus=SKU1,SKU2 (desde búsqueda híbrida RAG del agente ACS) para
// mostrar resultados semánticos aunque el texto no coincida literalmente con el título.

type Props = { searchParams?: { q?: string; skus?: string } };

export function generateMetadata({ searchParams }: Props): Metadata {
  const q = (searchParams?.q ?? "").trim();
  const title = q ? `Resultados para "${q}" | Llama Import` : "Buscador | Llama Import";
  const description = q
    ? `Encuentra ${q} y todo en herramientas, iluminación LED e instrumentos de medición en Llama Import Chile. Despacho 24h RM y productos certificados SEC.`
    : "Busca en todo el catálogo Llama Import Chile: herramientas, iluminación LED, medición, seguridad y energía.";
  return {
    title,
    description,
    robots: { index: false, follow: true },
  };
}

export default function BusquedaPage({ searchParams }: Props) {
  const q = (searchParams?.q ?? "").trim();
  const skuList = (searchParams?.skus ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const bySku = skuList
    .map((sku) => products.find((p) => p.sku.toLowerCase() === sku || p.id.toLowerCase() === sku))
    .filter((p): p is (typeof products)[number] => Boolean(p));

  const localResults = searchProductsGeneric(q).map((r) => r.product);
  const seen = new Set<string>();
  const results = [...bySku, ...localResults].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  const categories = matchCategories(q);

  return <SearchResultsView query={q} results={results} categories={categories} />;
}