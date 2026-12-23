"use client";

import { useState } from "react";
import { Truck, CheckCircle2 } from "lucide-react";
import { chileRegions, getChileShipping } from "@/lib/mock-data";
import { formatCLP, cn } from "@/lib/utils";
import { ShippingRegionComunaSelect } from "@/components/modules/ShippingRegionComunaSelect";
import { Input } from "@/components/ui/input";

const PRESETS = [25000, 50000, 120000];

export function ShippingCalculatorCard() {
  const defaultRegion =
    chileRegions.find((r) => r.zone === "rm")?.name ?? chileRegions[0].name;
  const [region, setRegion] = useState(defaultRegion);
  const [comuna, setComuna] = useState("");
  const [subtotal, setSubtotal] = useState(50000);

  const shipping = getChileShipping(region, subtotal);
  const missingForFreeRm = Math.max(0, 49990 - subtotal);
  const isRm = chileRegions.find((r) => r.name === region)?.zone === "rm";

  return (
    <div className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Truck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Simulador de envío
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Calcula el costo y plazo estimado según tu región y monto de compra.
          </p>
        </div>
      </div>

      <ShippingRegionComunaSelect
        region={region}
        comuna={comuna}
        onRegionChange={(next) => {
          setRegion(next);
          setComuna("");
        }}
        onComunaChange={setComuna}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        comunaClassName="mt-0"
      />

      <div className="space-y-2.5">
        <label
          htmlFor="shipping-subtotal"
          className="text-sm font-medium text-slate-800 dark:text-slate-200 block"
        >
          Monto estimado del pedido (CLP)
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            id="shipping-subtotal"
            type="number"
            min={0}
            step={1000}
            value={Number.isNaN(subtotal) ? "" : subtotal}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setSubtotal(Number.isFinite(val) && val >= 0 ? val : 0);
            }}
            className="sm:max-w-[220px] bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
          />
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((amount) => {
              const active = subtotal === amount;
              return (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setSubtotal(amount)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-[#163A6B] text-white border-[#163A6B] dark:bg-[#F5C542] dark:text-[#0B172A] dark:border-[#F5C542]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#EBF2FA] dark:bg-[#10213A] dark:text-slate-200 dark:border-blue-800/70 dark:hover:bg-[#162D4D]"
                  )}
                >
                  {formatCLP(amount)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Resultado estimado
          </div>
          <div className="font-bold text-slate-900 dark:text-white truncate">
            {region}
            {comuna ? ` · ${comuna}` : ""}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300">
            Plazo estimado: <span className="font-semibold">{shipping.estimatedDays}</span>
          </div>
          {isRm && missingForFreeRm > 0 && (
            <div className="text-[13px] text-[#1E4E8C] dark:text-[#F5C542] font-medium">
              Agrega {formatCLP(missingForFreeRm)} más para obtener envío gratis en RM.
            </div>
          )}
        </div>

        <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2">
          {shipping.free ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-base font-black">
              <CheckCircle2 className="h-5 w-5" /> Gratis
            </span>
          ) : (
            <span className="inline-block rounded-lg bg-[#163A6B] text-white dark:bg-[#F5C542] dark:text-[#0B172A] px-4 py-2 text-lg font-black">
              {formatCLP(shipping.cost)}
            </span>
          )}
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Pedido: {formatCLP(subtotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
