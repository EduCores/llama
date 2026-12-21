"use client";
import { useEffect } from "react";
import { initMetaPixel } from "@/lib/meta-pixel";

/** Carga el pixel en el layout (una vez por navegador). Sin pixel configurado: no-op. */
export function MetaPixelInit() {
  useEffect(() => {
    void initMetaPixel();
  }, []);
  return null;
}