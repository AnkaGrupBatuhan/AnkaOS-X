import React, { useRef } from "react";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import { useOs } from "../os/OsContext";
import { WindowState } from "../os/types";
import { BuiltinAppIcon } from "./AppIcons";

interface WindowFrameProps {
  win: WindowState;
  children: React.ReactNode;
}

export const WindowFrame = React.memo(function WindowFrame({ win, children }: WindowFrameProps) {
  const {
    activeWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    updateWindowBounds,
    settings,
  } = useOs();

  const rafRef = useRef<number | null>(null);

  if (win.minimized) return null;

  const isActive = activeWindowId === win.id;
  const dockOffset = 72;

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    focusWindow(win.id);
    if (win.maximized) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = win.x;
    const origY = win.y;

    const onMove = (ev: PointerEvent) => {
      const nextX = Math.max(dockOffset + 2, Math.min(window.innerWidth - 180, origX + (ev.clientX - startX)));
      const nextY = Math.max(2, Math.min(window.innerHeight - 52, origY + (ev.clientY - startY)));
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        updateWindowBounds(win.id, { x: nextX, y: nextY });
      });
    };
    const onUp = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    focusWindow(win.id);
    if (win.maximized) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = win.width;
    const origH = win.height;

    const onMove = (ev: PointerEvent) => {
      const w = Math.max(380, origW + (ev.clientX - startX));
      const h = Math.max(300, origH + (ev.clientY - startY));
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        updateWindowBounds(win.id, { width: w, height: h });
      });
    };
    const onUp = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const frameStyle: React.CSSProperties = win.maximized
    ? {
        position: "fixed",
        left: dockOffset + 6,
        top: 6,
        right: 6,
        bottom: 6,
        zIndex: win.zIndex,
      }
    : {
        position: "fixed",
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
        willChange: isActive ? "left, top, width, height" : undefined,
      };

  const frameClass =
    isActive && settings.animatedBorders
      ? "anka-active-frame"
      : isActive
      ? "rounded-[14px] p-[1.5px] bg-[#FF6B1A] shadow-[0_18px_45px_rgba(0,0,0,0.55)]"
      : "anka-inactive-frame";

  return (
    <section
      style={frameStyle}
      onMouseDown={() => {
        if (!isActive) focusWindow(win.id);
      }}
      className={frameClass}
    >
      <div className="w-full h-full rounded-[12.5px] bg-[#13100F] flex flex-col overflow-hidden relative">
        {/* Title bar */}
        <div
          onPointerDown={onHeaderPointerDown}
          onDoubleClick={() => toggleMaximizeWindow(win.id)}
          className={`h-10 shrink-0 px-3 flex items-center justify-between border-b select-none cursor-grab active:cursor-grabbing ${
            isActive
              ? "bg-[#1A1411] border-[#FF6B1A]/25"
              : "bg-[#141110] border-white/8"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className={isActive ? "text-[#FF9A3C]" : "text-[#9B8A7C]"}>
              <BuiltinAppIcon appId={win.appId} className="w-4 h-4" />
            </span>
            <h2
              className={`text-[13px] font-medium truncate ${
                isActive ? "text-[#F8F3EE]" : "text-[#B5A598]"
              }`}
            >
              {win.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => minimizeWindow(win.id)}
              title="Küçült"
              aria-label="Küçült"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#BDAFA3] hover:bg-white/10 hover:text-white transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleMaximizeWindow(win.id)}
              title={win.maximized ? "Eski Boyut" : "Büyüt"}
              aria-label={win.maximized ? "Eski Boyut" : "Büyüt"}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#BDAFA3] hover:bg-white/10 hover:text-white transition-colors"
            >
              {win.maximized ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => closeWindow(win.id)}
              title="Kapat"
              aria-label="Kapat"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#BDAFA3] hover:bg-[#D93B0E] hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
          {children}
        </div>

        {!win.maximized && (
          <div
            onPointerDown={onResizePointerDown}
            aria-label="Boyutlandır"
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-20"
          />
        )}
      </div>
    </section>
  );
});
