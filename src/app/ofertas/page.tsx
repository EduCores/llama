import type { Metadata } from "next";
import { SearchResultsView } from "@/components/modules/SearchResultsView";
import { products, superCategories } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Todas las Ofertas y Ofertas Relámpago | Llama Import",
  description:
    "Explora todas las ofertas relámpago y descuentos en herramientas, iluminación LED e instrumentos de medición en Llama Import Chile.",
};

export default function OfertasPage() {
  const offerProducts = products.filter((p) => p.isFlashSale || (p.discount ?? 0) > 0);
  const offerCategories = superCategories.filter((c) =>
    offerProducts.some((p) => p.categoryId === c.id)
  );

  return (
    <SearchResultsView
      mode="offers"
      query=""
      results={offerProducts}
      categories={offerCategories}
    />
  );
}
