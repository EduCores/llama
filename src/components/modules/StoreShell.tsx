"use client";
import { useEffect } from "react";
import { MarketplaceHeader } from "@/components/modules/MarketplaceHeader";
import { MarketplaceFooter } from "@/components/modules/MarketplaceFooter";
import { CartDrawer } from "@/components/modules/CartDrawer";
import { FloatingButtons } from "@/components/modules/FloatingButtons";
import { FlyingStars } from "@/components/modules/FlyingStars";
import { MetaPixelInit } from "@/components/modules/MetaPixelInit";
import { Toaster } from "@/components/ui/toast";

export function StoreShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.layout = "marketplace";
  }, []);

  return (
    <>
      <MarketplaceHeader />
      <CartDrawer />
      <FloatingButtons />
      <FlyingStars />
      <MetaPixelInit />
      <Toaster />
      <main className="min-h-screen max-w-full overflow-x-hidden bg-[#F5F5F5] transition-colors">
        {children}
      </main>
      <MarketplaceFooter />
    </>
  );
}
