"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function FlipDigit({ digit }: { digit: string }) {
  const [current, setCurrent] = useState(digit);
  const [prev, setPrev] = useState(digit);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipKey, setFlipKey] = useState(0);
  const currentRef = useRef(digit);

  useEffect(() => {
    if (digit === currentRef.current) return;
    const oldVal = currentRef.current;
    currentRef.current = digit;
    setPrev(oldVal);
    setCurrent(digit);
    setFlipKey((k) => k + 1);
    setIsFlipping(true);
    const t = window.setTimeout(() => setIsFlipping(false), 460);
    return () => window.clearTimeout(t);
  }, [digit]);

  const topHalfSurface =
    "bg-gradient-to-b from-[#FF6A3D] to-[#E62E04] text-white";
  const bottomHalfSurface =
    "bg-gradient-to-b from-[#C92603] to-[#9E1C00] text-[#FFF3D6]";

  return (
    <span className="flip-card-perspective relative inline-block w-[21px] h-[28px] sm:w-[23px] sm:h-[32px] overflow-visible rounded-md ring-1 ring-[#F5C542]/75 shadow-[0_3px_8px_rgba(0,0,0,0.38)] font-mono text-[15px] sm:text-[17px] font-black tabular-nums select-none">
      {/* Static top half (reveals incoming digit) */}
      <span
        className={cn(
          "absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-md",
          topHalfSurface
        )}
      >
        <span className="block h-[28px] leading-[28px] sm:h-[32px] sm:leading-[32px] text-center">
          {current}
        </span>
      </span>

      {/* Static bottom half (holds outgoing digit while flipping) */}
      <span
        className={cn(
          "absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-md",
          bottomHalfSurface
        )}
      >
        <span className="block h-[28px] -mt-[14px] leading-[28px] sm:h-[32px] sm:-mt-[16px] sm:leading-[32px] text-center">
          {isFlipping ? prev : current}
        </span>
      </span>

      {/* Animated top flap dropping down (outgoing digit) */}
      {isFlipping && (
        <span
          key={`t-${flipKey}`}
          aria-hidden
          className={cn(
            "flip-flap-top absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-md z-20",
            topHalfSurface
          )}
        >
          <span className="block h-[28px] leading-[28px] sm:h-[32px] sm:leading-[32px] text-center">
            {prev}
          </span>
        </span>
      )}

      {/* Animated bottom flap unfolding down (incoming digit) */}
      {isFlipping && (
        <span
          key={`b-${flipKey}`}
          aria-hidden
          className={cn(
            "flip-flap-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-md z-20",
            bottomHalfSurface
          )}
        >
          <span className="block h-[28px] -mt-[14px] leading-[28px] sm:h-[32px] sm:-mt-[16px] sm:leading-[32px] text-center">
            {current}
          </span>
        </span>
      )}

      {/* Center split seam */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-black/35 z-30"
      />
    </span>
  );
}

function FlipPair({ value }: { value: string }) {
  const digits = value.padStart(2, "0").split("");
  return (
    <div className="flex items-center gap-0.5">
      {digits.map((d, i) => (
        <FlipDigit key={digits.length - 1 - i} digit={d} />
      ))}
    </div>
  );
}

function DigitalColon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex flex-col items-center justify-center gap-1 px-0.5 transition-opacity duration-200",
        active ? "opacity-100" : "opacity-45"
      )}
    >
      <span className="h-1 w-1 rounded-full rounded-full-keep bg-[#F5C542] shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
      <span className="h-1 w-1 rounded-full rounded-full-keep bg-[#F5C542] shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
    </span>
  );
}

export function FlipCountdown({
  hours,
  minutes,
  seconds,
  className,
}: {
  hours: string;
  minutes: string;
  seconds: string;
  className?: string;
}) {
  const colonBright = Number(seconds) % 2 === 0;

  return (
    <div
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`Termina en ${hours}:${minutes}:${seconds}`}
    >
      <FlipPair value={hours} />
      <DigitalColon active={colonBright} />
      <FlipPair value={minutes} />
      <DigitalColon active={colonBright} />
      <FlipPair value={seconds} />
    </div>
  );
}
