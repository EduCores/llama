"use client";

import type { ReactNode } from "react";
import { ChevronUp, GripHorizontal, Minus, X } from "lucide-react";
import { useDraggableWindow } from "./useDraggableWindow";

export interface FloatingAgentWindowProps {
  storageKey: string;
  title: ReactNode;
  headerActions?: ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClose?: () => void;
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number;
  minHeight?: number;
  resizable?: boolean;
  defaultRight?: number;
  defaultBottom?: number;
  expandedHeightClass?: string;
  topSlot?: ReactNode;
  children: ReactNode;
}

/**
 * Contenedor flotante, arrastrable, redimensionable y colapsable para la ventana del agente en Llama Import.
 * Conserva el estado del cuerpo montado con `hidden` al colapsar.
 */
export function FloatingAgentWindow({
  storageKey,
  title,
  headerActions,
  collapsed,
  onToggleCollapse,
  onClose,
  defaultWidth = 440,
  defaultHeight = 600,
  minWidth = 340,
  minHeight = 360,
  resizable = true,
  defaultRight = 24,
  defaultBottom = 96,
  expandedHeightClass = "h-[min(600px,calc(100vh-24px))]",
  topSlot,
  children,
}: FloatingAgentWindowProps) {
  const { windowRef, pos, size, dragging, resizing, onDragStart, onResizeStart } = useDraggableWindow({
    storageKey,
    defaultWidth,
    defaultHeight,
    minWidth,
    minHeight,
    defaultRight,
    defaultBottom,
    active: true,
    collapsed,
  });

  return (
    <div
      ref={windowRef}
      style={{
        transform: pos ? `translate3d(${pos.x}px, ${pos.y}px, 0)` : undefined,
        width: size ? `${size.width}px` : undefined,
        height: collapsed ? undefined : size ? `${size.height}px` : undefined,
        visibility: pos ? "visible" : "hidden",
      }}
      className={`fixed left-0 top-0 z-50 flex w-[min(440px,calc(100vw-16px))] flex-col overflow-hidden rounded-2xl border-[3px] border-slate-200 bg-white shadow-2xl dark:border-blue-800/70 dark:bg-[#10213A] ${
        collapsed ? "h-auto" : expandedHeightClass
      } ${resizing ? "select-none" : ""}`}
    >
      {resizable && !collapsed && (
        <>
          {/* Bordes redimensionables */}
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("n", e)}
            aria-hidden
            className="absolute left-3.5 right-3.5 top-0 z-30 h-1.5 cursor-ns-resize touch-none select-none"
          />
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("s", e)}
            aria-hidden
            className="absolute bottom-0 left-3.5 right-3.5 z-30 h-1.5 cursor-ns-resize touch-none select-none"
          />
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("w", e)}
            aria-hidden
            className="absolute bottom-3.5 left-0 top-3.5 z-30 w-1.5 cursor-ew-resize touch-none select-none"
          />
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("e", e)}
            aria-hidden
            className="absolute bottom-3.5 right-0 top-3.5 z-30 w-1.5 cursor-ew-resize touch-none select-none"
          />

          {/* Esquinas redimensionables */}
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("nw", e)}
            title="Arrastra para redimensionar"
            aria-label="Redimensionar ventana"
            className="group absolute left-0 top-0 z-30 flex h-4 w-4 cursor-nwse-resize items-start justify-start p-1 touch-none select-none"
          >
            <svg
              viewBox="0 0 10 10"
              aria-hidden
              className="pointer-events-none h-2.5 w-2.5 text-white/40 transition-colors group-hover:text-white/90"
            >
              <path
                d="M1 7L7 1M1 3.5L3.5 1"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("ne", e)}
            title="Arrastra para redimensionar"
            aria-label="Redimensionar ventana"
            className="absolute right-0 top-0 z-30 h-3 w-3 cursor-nesw-resize touch-none select-none"
          />
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("sw", e)}
            title="Arrastra para redimensionar"
            aria-label="Redimensionar ventana"
            className="absolute bottom-0 left-0 z-30 h-4 w-4 cursor-nesw-resize touch-none select-none"
          />
          <div
            data-no-drag="true"
            onPointerDown={(e) => onResizeStart("se", e)}
            title="Arrastra para redimensionar"
            aria-label="Redimensionar ventana"
            className="group absolute bottom-0 right-0 z-30 flex h-4 w-4 cursor-nwse-resize items-end justify-end p-1 touch-none select-none"
          >
            <svg
              viewBox="0 0 10 10"
              aria-hidden
              className="pointer-events-none h-2.5 w-2.5 text-slate-400/70 transition-colors group-hover:text-[#1E4E8C] dark:text-slate-400/60 dark:group-hover:text-[#F5C542]"
            >
              <path
                d="M9 3L3 9M9 6.5L6.5 9"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </>
      )}
      <div
        onPointerDown={onDragStart}
        onDoubleClick={onToggleCollapse}
        title="Arrastra para mover · Doble clic para colapsar"
        className={`flex select-none touch-none items-center justify-between gap-2 bg-gradient-to-r from-[#163A6B] to-[#1E4E8C] px-3.5 py-2.5 text-white ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5 text-base font-bold">
          <GripHorizontal className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
          <div className="flex min-w-0 items-center gap-1.5 truncate">{title}</div>
        </div>
        <div
          data-no-drag="true"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="flex shrink-0 items-center gap-1"
        >
          {headerActions}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expandir chat" : "Colapsar chat"}
            aria-label={collapsed ? "Expandir chat" : "Colapsar chat"}
            className="rounded p-1 hover:bg-white/15"
          >
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Cerrar chat"
              aria-label="Cerrar"
              className="rounded p-1 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <div className={collapsed ? "hidden" : "flex min-h-0 flex-1 flex-col"}>
        {topSlot}
        {children}
      </div>
    </div>
  );
}
