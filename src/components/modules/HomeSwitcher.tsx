"use client";
import { MarketplaceHome } from "@/components/modules/MarketplaceHome";
import { useLayoutMode } from "@/store/layout-mode";
import { useIsMounted } from "@/hooks/use-is-mounted";

export function HomeSwitcher({ classicHome }: { classicHome: React.ReactNode }) {
  const mounted = useIsMounted();
  const mode = useLayoutMode((s) => s.mode);
  const activeMode = mounted ? mode : "marketplace";

  if (activeMode === "marketplace") {
    return <MarketplaceHome />;
  }
  return <>{classicHome}</>;
}
