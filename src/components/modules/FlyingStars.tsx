"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Fly = { id: number; x: number; y: number };

export function FlyingStars() {
  const [flies, setFlies] = useState<Fly[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (!detail) return;
      const id = Date.now() + Math.random();
      setFlies((f) => [...f, { id, x: detail.x, y: detail.y }]);
      setTimeout(() => setFlies((f) => f.filter((x) => x.id !== id)), 900);
    };
    window.addEventListener("star-fly" as any, handler);
    return () => window.removeEventListener("star-fly" as any, handler);
  }, []);

  const getCartPos = () => {
    const el = document.querySelector('button[aria-label^="Carrito con"]') as HTMLElement | null;
    if (el) {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth - 40, y: 32 };
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden" aria-hidden>
      <AnimatePresence>
        {flies.map((f) => {
          const target = getCartPos();
          return (
            <motion.div
              key={f.id}
              initial={{ x: f.x - 16, y: f.y - 16, scale: 0.7, opacity: 1, rotate: 0 }}
              animate={{ x: target.x - 16, y: target.y - 16, scale: 0.4, opacity: 0.95, rotate: 360 }}
              exit={{ opacity: 0, scale: 0 }}
              transition={{ duration: 0.85, ease: [0.4, 0, 0.2, 1] }}
              className="absolute"
            >
              <img
                src="/logo1.png"
                alt=""
                className="h-8 w-8 rounded-md object-contain ring-2 ring-[#F5C542] shadow-[0_0_10px_rgba(245,197,66,0.9)]"
              />
              <motion.span
                initial={{ opacity: 0.8, scale: 1 }}
                animate={{ opacity: 0, scale: 1.7 }}
                transition={{ duration: 0.85 }}
                className="absolute inset-0 rounded-full rounded-full-keep bg-[#F5C542]/40 blur-[2px]"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
