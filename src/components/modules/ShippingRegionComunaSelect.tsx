"use client";

import { chileRegions } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export function ShippingRegionComunaSelect({
  region,
  comuna,
  onRegionChange,
  onComunaChange,
  regionLabel = "Región *",
  comunaLabel = "Comuna *",
  comunaError,
  className = "",
  comunaClassName = "",
}: {
  region: string;
  comuna: string;
  onRegionChange: (region: string) => void;
  onComunaChange: (comuna: string) => void;
  regionLabel?: string;
  comunaLabel?: string;
  comunaError?: string;
  className?: string;
  comunaClassName?: string;
}) {
  const selected = chileRegions.find((r) => r.name === region);

  return (
    <div className={className}>
      <div className="min-w-0">
        <label className="text-sm font-medium">{regionLabel}</label>
        <select
          value={region}
          onChange={(e) => onRegionChange(e.target.value)}
          className="mt-1 w-full min-w-0 max-w-full truncate border border-slate-300 dark:border-blue-800 rounded-md h-9 px-3 text-sm bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]"
        >
          {chileRegions.map((r) => (
            <option
              key={r.name}
              value={r.name}
              className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100"
            >
              {r.name}
            </option>
          ))}
        </select>
      </div>
      <div className={cn("min-w-0 mt-2", comunaClassName)}>
        <label className="text-sm font-medium">{comunaLabel}</label>
        <select
          value={comuna}
          onChange={(e) => onComunaChange(e.target.value)}
          className="mt-1 w-full min-w-0 max-w-full truncate border border-slate-300 dark:border-blue-800 rounded-md h-9 px-3 text-sm bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]"
        >
          <option value="" className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100">
            Selecciona una comuna
          </option>
          {selected?.communes.map((c) => (
            <option
              key={c}
              value={c}
              className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100"
            >
              {c}
            </option>
          ))}
        </select>
        {comunaError && <p className="text-xs text-red-600 mt-1">{comunaError}</p>}
      </div>
    </div>
  );
}
