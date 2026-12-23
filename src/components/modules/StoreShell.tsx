"use client";
import { useEffect } from "react";
import { Header } from "@/components/modules/Header";
import { MarketplaceHeader } from "@/components/modules/MarketplaceHeader";
import { ClassicFooter } from "@/components/modules/ClassicFooter";
import { MarketplaceFooter } from "@/components/modules/MarketplaceFooter";
import { CartDrawer } from "@/components/modules/CartDrawer";
import { FloatingButtons } from "@/components/modules/FloatingButtons";
import { FlyingStars } from "@/components/modules/FlyingStars";
import { MetaPixelInit } from "@/components/modules/MetaPixelInit";
import { LayoutSwitcher } from "@/components/modules/LayoutSwitcher";
import { useLayoutMode } from "@/store/layout-mode";
import { useIsMounted } from "@/hooks/use-is-mounted";

export function StoreShell({ children }: { children: React.ReactNode }) {
  const mounted = useIsMounted();
  const mode = useLayoutMode((s) => s.mode);
  const activeMode = mounted ? mode : "marketplace";

  useEffect(() => {
    document.documentElement.dataset.layout = activeMode;
  }, [activeMode]);

  return (
    <>
      {activeMode === "marketplace" ? <MarketplaceHeader /> : <Header />}
      <CartDrawer />
      <FloatingButtons />
      <FlyingStars />
      <MetaPixelInit />
      <main
        className={
          activeMode === "marketplace"
            ? "min-h-screen max-w-full overflow-x-hidden bg-[#F5F5F5] dark:bg-[#081221] transition-colors"
            : "min-h-screen max-w-full overflow-x-hidden"
        }
      >
        {children}
      </main>
      {activeMode === "marketplace" ? <MarketplaceFooter /> : <ClassicFooter />}
      <LayoutSwitcher />
    </>
  );
}
