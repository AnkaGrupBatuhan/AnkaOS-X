import React, { useEffect, useState } from "react";
import { useOs } from "../os/OsContext";
import { BuiltinAppId } from "../os/types";
import { USER_AVATAR_SRC } from "../os/seedData";
import { BuiltinAppIcon } from "./AppIcons";

const PINNED_APPS: { id: BuiltinAppId; label: string }[] = [
  { id: "browser", label: "Anka Tarayıcı" },
  { id: "explorer", label: "Dosya Gezgini" },
  { id: "code", label: "AnkaCode Stüdyo" },
  { id: "terminal", label: "Anka Terminal" },
  { id: "store", label: "Anka Mağaza" },
  { id: "paint", label: "Anka Paint" },
  { id: "ai", label: "AnkaAI" },
  { id: "packager", label: "EXE Paketleyici" },
];

const DockClock = React.memo(function DockClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = now.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
  });

  return (
    <div className="flex flex-col items-center leading-tight text-center tabular-nums">
      <span className="text-[12px] font-semibold text-[#F5EFEA] font-mono">
        {timeStr}
      </span>
      <span className="text-[10px] text-[#9E8E82] font-mono">{dateStr}</span>
    </div>
  );
});

export const LeftDock = React.memo(function LeftDock() {
  const {
    windows,
    activeWindowId,
    openApp,
    focusWindow,
    minimizeWindow,
    startMenuOpen,
    setStartMenuOpen,
    settings,
  } = useOs();

  const handleDockClick = (appId: BuiltinAppId) => {
    const matching = windows.filter((w) => w.appId === appId);
    if (matching.length === 0) {
      openApp(appId);
      return;
    }
    const target = matching[matching.length - 1];
    if (activeWindowId === target.id && !target.minimized) {
      minimizeWindow(target.id);
    } else {
      focusWindow(target.id);
    }
  };

  const extraOpenWindows = windows.filter(
    (w) => !PINNED_APPS.some((p) => p.id === w.appId)
  );

  return (
    <aside
      aria-label="AnkaOS X Sol Görev Çubuğu"
      className={`fixed left-0 top-0 bottom-0 w-[72px] z-[900] flex flex-col items-center py-3 bg-[#100D0C]/92 backdrop-blur-md select-none ${
        settings.animatedBorders ? "anka-dock-edge" : "border-r border-[#FF6B1A]/40"
      }`}
    >
      {/* Start / Anka Emblem */}
      <button
        type="button"
        onClick={() => setStartMenuOpen((prev) => !prev)}
        title="Başlat Menüsü"
        aria-label="Başlat Menüsü"
        className={`group relative w-12 h-12 rounded-xl overflow-hidden transition-transform duration-150 active:scale-95 mb-3 ${
          startMenuOpen
            ? "ring-2 ring-[#FF6B1A] shadow-[0_0_20px_rgba(255,107,26,0.45)]"
            : "ring-1 ring-[#FF6B1A]/45 hover:ring-[#FF9A3C]"
        }`}
      >
        <img
          src={USER_AVATAR_SRC}
          alt="AnkaOS X"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </button>

      <div className="w-8 h-px bg-[#FF9A3C]/20 mb-2.5" />

      {/* Pinned Core Apps */}
      <nav className="flex-1 flex flex-col items-center gap-1.5 overflow-y-auto overflow-x-hidden w-full px-1.5 anka-scroll">
        {PINNED_APPS.map((item) => {
          const isOpen = windows.some((w) => w.appId === item.id);
          const isActive = windows.some(
            (w) => w.appId === item.id && w.id === activeWindowId && !w.minimized
          );
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleDockClick(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`group relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-150 shrink-0 ${
                isActive
                  ? "bg-gradient-to-br from-[#FF6B1A] to-[#C83D0A] text-white"
                  : isOpen
                  ? "bg-[#231C18] text-[#FFAD66] ring-1 ring-[#FF6B1A]/35 hover:bg-[#2E241E]"
                  : "text-[#CBBFB4] hover:bg-[#221B17] hover:text-[#FFB06A]"
              }`}
            >
              {isOpen && (
                <span
                  aria-hidden="true"
                  className={`absolute -left-[6px] top-1/2 -translate-y-1/2 w-[3px] rounded-r-full ${
                    isActive ? "h-6 bg-[#FF9A3C]" : "h-2.5 bg-[#FF6B1A]/60"
                  }`}
                />
              )}
              <BuiltinAppIcon appId={item.id} className="w-[21px] h-[21px]" />
            </button>
          );
        })}

        {extraOpenWindows.length > 0 && (
          <div className="w-8 h-px bg-[#FF9A3C]/20 my-1 shrink-0" />
        )}
        {extraOpenWindows.map((win) => {
          const isActive = activeWindowId === win.id && !win.minimized;
          return (
            <button
              key={win.id}
              type="button"
              onClick={() =>
                isActive ? minimizeWindow(win.id) : focusWindow(win.id)
              }
              title={win.title}
              aria-label={win.title}
              className={`relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-150 shrink-0 ${
                isActive
                  ? "bg-gradient-to-br from-[#FF6B1A] to-[#C83D0A] text-white"
                  : "bg-[#231C18] text-[#FFAD66] ring-1 ring-[#FF6B1A]/30 hover:bg-[#2E241E]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute -left-[6px] top-1/2 -translate-y-1/2 w-[3px] rounded-r-full ${
                  isActive ? "h-6 bg-[#FF9A3C]" : "h-2.5 bg-[#FF6B1A]/60"
                }`}
              />
              <BuiltinAppIcon appId={win.appId} className="w-[20px] h-[20px]" />
            </button>
          );
        })}
      </nav>

      <div className="w-8 h-px bg-[#FF9A3C]/20 my-2.5" />

      <button
        type="button"
        onClick={() => openApp("settings")}
        title="Ayarlar"
        aria-label="Ayarlar"
        className="w-11 h-11 rounded-xl flex items-center justify-center text-[#CBBFB4] hover:bg-[#221B17] hover:text-[#FFB06A] transition-colors mb-2"
      >
        <BuiltinAppIcon appId="settings" className="w-[19px] h-[19px]" />
      </button>

      <DockClock />
    </aside>
  );
});
