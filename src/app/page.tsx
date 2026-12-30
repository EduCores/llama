import { MarketplaceHome } from "@/components/modules/MarketplaceHome";

// ISR: la home se regenera como máximo cada hora (futuro CMS/API de precios
// dinámicos sin perder el prerender estático que necesita el SEO).
export const revalidate = 3600;

export default function Home() {
  return <MarketplaceHome />;
}
