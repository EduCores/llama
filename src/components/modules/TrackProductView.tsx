"use client";
import { useEffect } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

/** Ficha de producto: evento ViewContent. */
export function TrackProductView({ id, name, price }: { id: string; name: string; price: number }) {
  useEffect(() => {
    void trackMetaEvent("ViewContent", { content_ids: [id], content_name: name, value: price, currency: "CLP" });
  }, [id, name, price]);
  return null;
}