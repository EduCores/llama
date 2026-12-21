"use client";
import { ShieldCheck, Truck, RefreshCcw, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

const items = [
  {
    icon: ShieldCheck,
    title: "Garantía Oficial",
    desc: "Hasta 3 años",
    chip: "bg-amber-50 text-[#B47B08] dark:bg-[#F5C542]/15 dark:text-[#F5C542]",
  },
  {
    icon: Truck,
    title: "Despacho 24h RM",
    desc: "Todo Chile 2-4 días",
    chip: "bg-blue-50 text-[#1E4E8C] dark:bg-sky-500/15 dark:text-sky-300",
  },
  {
    icon: RefreshCcw,
    title: "Cambios 30 días",
    desc: "Sin costo",
    chip: "bg-sky-50 text-sky-700 dark:bg-blue-500/15 dark:text-blue-300",
  },
  {
    icon: MessageCircle,
    title: "Soporte WhatsApp",
    desc: "Lun-Sáb 9-19h",
    chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
];

export function TrustBand() {
  return (
    <section className="container mt-8">
      <div className="relative overflow-hidden rounded-lg bg-white border border-slate-200 shadow-sm dark:bg-gradient-to-r dark:from-[#10213A] dark:to-[#0B192E] dark:border-blue-900/50 transition-colors">
        {/* Detalle decorativo superior con paleta Llama Import */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1E4E8C] via-[#F5C542] to-[#2563EB]" aria-hidden />

        <div className="grid grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.08 }}
              className={`flex items-center gap-3 p-4 md:p-5 ${
                i % 2 === 1 ? "border-l border-slate-200 dark:border-white/10" : ""
              } ${i >= 2 ? "max-lg:border-t max-lg:border-slate-200 dark:max-lg:border-white/10" : ""} ${
                i > 0 ? "lg:border-l lg:border-slate-200 dark:lg:border-white/10" : ""
              } group`}
            >
              <div className={`h-11 w-11 shrink-0 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${item.chip}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{item.title}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
