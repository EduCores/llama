"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type WindowPosition = { x: number; y: number };
export type WindowSize = { width: number; height: number };
export type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export type UseDraggableWindowOptions = {
  storageKey: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultRight?: number;
  defaultBottom?: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  active: boolean;
  collapsed: boolean;
};

const VIEWPORT_MARGIN = 8;

function clampPosition(
  pos: WindowPosition,
  width: number,
  height: number,
): WindowPosition {
  if (typeof window === "undefined") return pos;
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, pos.x), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, pos.y), maxY),
  };
}

function clampSize(
  size: WindowSize,
  minWidth: number,
  minHeight: number,
  maxWidth?: number,
  maxHeight?: number,
): WindowSize {
  if (typeof window === "undefined") return size;
  const maxW = Math.min(maxWidth ?? Infinity, Math.max(240, window.innerWidth - VIEWPORT_MARGIN * 2));
  const maxH = Math.min(maxHeight ?? Infinity, Math.max(240, window.innerHeight - VIEWPORT_MARGIN * 2));
  const effMinW = Math.min(minWidth, maxW);
  const effMinH = Math.min(minHeight, maxH);
  return {
    width: Math.round(Math.min(Math.max(effMinW, size.width), maxW)),
    height: Math.round(Math.min(Math.max(effMinH, size.height), maxH)),
  };
}

function defaultPositionFor(
  width: number,
  height: number,
  defaultRight: number,
  defaultBottom: number,
): WindowPosition {
  if (typeof window === "undefined") return { x: VIEWPORT_MARGIN, y: VIEWPORT_MARGIN };
  return clampPosition(
    {
      x: window.innerWidth - width - defaultRight,
      y: window.innerHeight - height - defaultBottom,
    },
    width,
    height,
  );
}

/**
 * Hook SSR-safe para hacer cualquier ventana fija arrastrable y redimensionable por el viewport
 * con límites automáticos, soporte táctil/mouse (Pointer Events) y persistencia en localStorage.
 */
export function useDraggableWindow({
  storageKey,
  defaultWidth,
  defaultHeight,
  defaultRight = 24,
  defaultBottom = 96,
  minWidth = 340,
  minHeight = 360,
  maxWidth,
  maxHeight,
  active,
  collapsed,
}: UseDraggableWindowOptions) {
  const windowRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<WindowPosition | null>(null);
  const [size, setSize] = useState<WindowSize | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);

  const posRef = useRef<WindowPosition | null>(null);
  const sizeRef = useRef<WindowSize | null>(null);
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;

  const persistState = useCallback(
    (nextPos: WindowPosition, nextSize: WindowSize | null) => {
      try {
        const payload = nextSize
          ? { x: nextPos.x, y: nextPos.y, width: nextSize.width, height: nextSize.height }
          : nextPos;
        localStorage.setItem(storageKey, JSON.stringify(payload));
      } catch {}
    },
    [storageKey],
  );

  const measureSize = useCallback(() => {
    const el = windowRef.current;
    const fallbackW =
      sizeRef.current?.width ??
      Math.min(defaultWidth, typeof window !== "undefined" ? window.innerWidth - 16 : defaultWidth);
    const fallbackH = collapsedRef.current
      ? 52
      : sizeRef.current?.height ??
        Math.min(defaultHeight, typeof window !== "undefined" ? window.innerHeight - 24 : defaultHeight);
    const width = el?.offsetWidth || fallbackW;
    const height = el?.offsetHeight || fallbackH;
    return { width, height };
  }, [defaultHeight, defaultWidth]);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const raf = window.requestAnimationFrame(() => {
      let parsed: Partial<WindowPosition & WindowSize> | null = null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          parsed = JSON.parse(raw) as Partial<WindowPosition & WindowSize>;
        }
      } catch {}

      const initialSize = clampSize(
        {
          width:
            typeof parsed?.width === "number" && Number.isFinite(parsed.width)
              ? parsed.width
              : defaultWidth,
          height:
            typeof parsed?.height === "number" && Number.isFinite(parsed.height)
              ? parsed.height
              : defaultHeight,
        },
        minWidth,
        minHeight,
        maxWidth,
        maxHeight,
      );

      const effHeight = collapsedRef.current
        ? windowRef.current?.offsetHeight || 52
        : initialSize.height;

      const initialPos =
        typeof parsed?.x === "number" &&
        Number.isFinite(parsed.x) &&
        typeof parsed?.y === "number" &&
        Number.isFinite(parsed.y)
          ? clampPosition({ x: parsed.x, y: parsed.y }, initialSize.width, effHeight)
          : defaultPositionFor(initialSize.width, effHeight, defaultRight, defaultBottom);

      sizeRef.current = initialSize;
      posRef.current = initialPos;
      setSize(initialSize);
      setPos(initialPos);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [active, defaultBottom, defaultHeight, defaultRight, defaultWidth, maxHeight, maxWidth, minHeight, minWidth, storageKey]);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const reclamp = () => {
      const prevSize = sizeRef.current;
      const clampedSize = prevSize
        ? clampSize(prevSize, minWidth, minHeight, maxWidth, maxHeight)
        : null;
      if (clampedSize) {
        sizeRef.current = clampedSize;
        setSize((curr) =>
          curr && curr.width === clampedSize.width && curr.height === clampedSize.height
            ? curr
            : clampedSize,
        );
      }

      const prevPos = posRef.current;
      if (prevPos) {
        const effWidth = clampedSize?.width ?? windowRef.current?.offsetWidth ?? defaultWidth;
        const effHeight = collapsed
          ? windowRef.current?.offsetHeight || 52
          : clampedSize?.height ?? windowRef.current?.offsetHeight ?? defaultHeight;
        const clampedPos = clampPosition(prevPos, effWidth, effHeight);
        posRef.current = clampedPos;
        setPos((curr) =>
          curr && curr.x === clampedPos.x && curr.y === clampedPos.y ? curr : clampedPos,
        );
      }
    };
    const raf = window.requestAnimationFrame(reclamp);
    window.addEventListener("resize", reclamp);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", reclamp);
    };
  }, [active, collapsed, defaultHeight, defaultWidth, maxHeight, maxWidth, minHeight, minWidth]);

  const onDragStart = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, select, [data-no-drag="true"]')) {
        return;
      }
      const startPos = posRef.current;
      if (!startPos) return;
      e.preventDefault();

      const offsetX = e.clientX - startPos.x;
      const offsetY = e.clientY - startPos.y;
      const { width, height } = measureSize();
      let latest = startPos;
      const prevUserSelect = document.body.style.userSelect;
      document.body.style.userSelect = "none";
      setDragging(true);

      const onMove = (ev: PointerEvent) => {
        latest = clampPosition({ x: ev.clientX - offsetX, y: ev.clientY - offsetY }, width, height);
        posRef.current = latest;
        setPos(latest);
      };

      const onUp = () => {
        document.body.style.userSelect = prevUserSelect;
        setDragging(false);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        persistState(latest, sizeRef.current);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [measureSize, persistState],
  );

  const onResizeStart = useCallback(
    (direction: ResizeDirection, e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (collapsedRef.current || !posRef.current || !sizeRef.current) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const startY = e.clientY;
      const startLeft = posRef.current.x;
      const startTop = posRef.current.y;
      const startWidth = sizeRef.current.width;
      const startHeight = sizeRef.current.height;
      const startRight = startLeft + startWidth;
      const startBottom = startTop + startHeight;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxW = Math.min(maxWidth ?? Infinity, Math.max(240, vw - VIEWPORT_MARGIN * 2));
      const maxH = Math.min(maxHeight ?? Infinity, Math.max(240, vh - VIEWPORT_MARGIN * 2));
      const effMinW = Math.min(minWidth, maxW);
      const effMinH = Math.min(minHeight, maxH);

      let latestPos: WindowPosition = { x: startLeft, y: startTop };
      let latestSize: WindowSize = { width: startWidth, height: startHeight };

      const prevUserSelect = document.body.style.userSelect;
      document.body.style.userSelect = "none";
      setResizing(true);

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        let newWidth = startWidth;
        let newX = startLeft;
        if (direction.includes("e")) {
          const availW = Math.min(maxW, vw - VIEWPORT_MARGIN - startLeft);
          newWidth = Math.min(Math.max(effMinW, startWidth + dx), Math.max(effMinW, availW));
          newX = startLeft;
        } else if (direction.includes("w")) {
          const availW = Math.min(maxW, startRight - VIEWPORT_MARGIN);
          newWidth = Math.min(Math.max(effMinW, startWidth - dx), Math.max(effMinW, availW));
          newX = startRight - newWidth;
        }

        let newHeight = startHeight;
        let newY = startTop;
        if (direction.includes("s")) {
          const availH = Math.min(maxH, vh - VIEWPORT_MARGIN - startTop);
          newHeight = Math.min(Math.max(effMinH, startHeight + dy), Math.max(effMinH, availH));
          newY = startTop;
        } else if (direction.includes("n")) {
          const availH = Math.min(maxH, startBottom - VIEWPORT_MARGIN);
          newHeight = Math.min(Math.max(effMinH, startHeight - dy), Math.max(effMinH, availH));
          newY = startBottom - newHeight;
        }

        latestPos = { x: Math.round(newX), y: Math.round(newY) };
        latestSize = { width: Math.round(newWidth), height: Math.round(newHeight) };
        posRef.current = latestPos;
        sizeRef.current = latestSize;
        setPos(latestPos);
        setSize(latestSize);
      };

      const onUp = () => {
        document.body.style.userSelect = prevUserSelect;
        setResizing(false);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        persistState(latestPos, latestSize);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [maxHeight, maxWidth, minHeight, minWidth, persistState],
  );

  const resetPosition = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    const nextSize = clampSize(
      { width: defaultWidth, height: defaultHeight },
      minWidth,
      minHeight,
      maxWidth,
      maxHeight,
    );
    const effHeight = collapsedRef.current
      ? windowRef.current?.offsetHeight || 52
      : nextSize.height;
    const nextPos = defaultPositionFor(nextSize.width, effHeight, defaultRight, defaultBottom);
    sizeRef.current = nextSize;
    posRef.current = nextPos;
    setSize(nextSize);
    setPos(nextPos);
  }, [defaultBottom, defaultHeight, defaultRight, defaultWidth, maxHeight, maxWidth, minHeight, minWidth, storageKey]);

  return { windowRef, pos, size, dragging, resizing, onDragStart, onResizeStart, resetPosition };
}
