import React, { useEffect, useMemo, useState } from "react";
import { Trash2, X } from "lucide-react";
import { BuiltinAppIcon, FileNodeIcon, StoreAppIcon } from "./AppIcons";
import { LeftDock } from "./LeftDock";
import { StartMenu } from "./StartMenu";
import { ToastLayer } from "./ToastLayer";
import { WindowFrame } from "./WindowFrame";
import { useOs } from "../os/OsContext";
import { BuiltinAppId, WindowState } from "../os/types";
import { getChildren } from "../os/vfsUtils";

import { AnkaAiApp } from "../apps/AnkaAiApp";
import { AppRunnerWindow } from "../apps/AppRunnerWindow";
import { BrowserApp } from "../apps/BrowserApp";
import { CodeStudioApp } from "../apps/CodeStudioApp";
import { FileExplorerApp } from "../apps/FileExplorerApp";
import { ImageViewerApp } from "../apps/ImageViewerApp";
import { PackagerApp } from "../apps/PackagerApp";
import { PaintApp } from "../apps/PaintApp";
import { SettingsApp } from "../apps/SettingsApp";
import { StoreApp } from "../apps/StoreApp";
import { TerminalApp } from "../apps/TerminalApp";

const DESKTOP_SHORTCUTS: { id: BuiltinAppId; label: string }[] = [
  { id: "browser", label: "Anka Tarayıcı" },
  { id: "explorer", label: "Dosya Gezgini" },
  { id: "code", label: "AnkaCode Stüdyo" },
  { id: "terminal", label: "Anka Terminal" },
  { id: "store", label: "Anka Mağaza" },
  { id: "paint", label: "Anka Paint" },
  { id: "ai", label: "AnkaAI" },
  { id: "packager", label: "EXE Paketleyici" },
];

const DesktopClock = React.memo(function DesktopClock() {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const heroTime = clock.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const heroDate = clock.toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="fixed top-7 right-9 text-right pointer-events-none z-10 hidden sm:block">
      <div className="text-[52px] font-light font-display tracking-tight leading-none text-white/90 tabular-nums drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)]">
        {heroTime}
      </div>
      <div className="text-[14px] text-[#FFD7B3]/85 mt-1.5 capitalize drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
        {heroDate}
      </div>
    </div>
  );
});

function renderWindowContent(win: WindowState) {
  switch (win.appId) {
    case "browser":
      return <BrowserApp />;
    case "explorer":
      return <FileExplorerApp win={win} />;
    case "code":
      return <CodeStudioApp win={win} />;
    case "terminal":
      return <TerminalApp />;
    case "store":
      return <StoreApp />;
    case "paint":
      return <PaintApp />;
    case "ai":
      return <AnkaAiApp win={win} />;
    case "packager":
      return <PackagerApp />;
    case "settings":
      return <SettingsApp />;
    case "imageviewer":
      return <ImageViewerApp win={win} />;
    case "runner":
      return <AppRunnerWindow win={win} />;
    default:
      return null;
  }
}

export function Desktop() {
  const {
    currentWallpaperSrc,
    nodes,
    windows,
    openApp,
    openCustomApp,
    openNode,
    allStoreApps,
    installedAppIds,
    uninstallStoreApp,
    deleteStoreApp,
    createFolder,
    writeFile,
    deleteNode,
    setStartMenuOpen,
    notify,
    settings,
  } = useOs();

  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);

  const desktopFiles = useMemo(() => {
    const desktopFolder = nodes.find((n) => n.id === "desktop");
    if (!desktopFolder) return [];
    return getChildren(nodes, desktopFolder.id);
  }, [nodes]);

  const installedStoreApps = useMemo(
    () => allStoreApps.filter((a) => installedAppIds.includes(a.id)),
    [allStoreApps, installedAppIds]
  );

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("section")) return;
    e.preventDefault();
    setStartMenuOpen(false);
    setCtxMenu({
      x: Math.min(e.clientX, window.innerWidth - 210),
      y: Math.min(e.clientY, window.innerHeight - 220),
    });
  };

  return (
    <div
      onContextMenu={handleContextMenu}
      onClick={() => {
        if (ctxMenu) setCtxMenu(null);
      }}
      className="relative w-screen h-screen overflow-hidden bg-[#0B0A09] select-none"
    >
      {/* Wallpaper */}
      <img
        src={currentWallpaperSrc}
        alt="AnkaOS X Masaüstü"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-black/45 via-black/15 to-black/35 pointer-events-none"
      />

      {settings.animatedBorders && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-[72px] right-0 h-[2px] z-[800] anka-orange-border-bar opacity-80 pointer-events-none"
        />
      )}

      <DesktopClock />

      <LeftDock />

      <StartMenu />

      {/* Desktop Shortcuts Grid */}
      <main className="absolute left-[72px] top-0 right-0 bottom-0 p-5 overflow-auto anka-scroll">
        <div className="flex flex-col flex-wrap content-start gap-2 h-full max-h-full">
          {DESKTOP_SHORTCUTS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => openApp(sc.id)}
              className="w-[96px] p-2.5 rounded-xl flex flex-col items-center gap-1.5 text-center hover:bg-black/40 border border-transparent hover:border-[#FF6B1A]/40 transition-colors duration-150 group"
            >
              <div className="w-12 h-12 rounded-xl bg-[#161210]/88 border border-[#FF6B1A]/35 text-[#FF9A3C] flex items-center justify-center shadow-md group-hover:bg-gradient-to-br group-hover:from-[#FF6B1A] group-hover:to-[#D9450B] group-hover:text-white transition-colors">
                <BuiltinAppIcon appId={sc.id} className="w-6 h-6" />
              </div>
              <span className="text-[12px] font-medium text-white leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] line-clamp-2">
                {sc.label}
              </span>
            </button>
          ))}

          {installedStoreApps.map((app) => (
            <div
              key={app.id}
              className="relative group w-[96px]"
            >
              <button
                type="button"
                onClick={() => openCustomApp(app)}
                className="w-full p-2.5 rounded-xl flex flex-col items-center gap-1.5 text-center hover:bg-black/40 border border-transparent hover:border-[#FF6B1A]/40 transition-colors duration-150"
              >
                <div className="w-12 h-12 rounded-xl bg-[#1F1510]/88 border border-amber-400/35 text-[#FFB870] flex items-center justify-center shadow-md">
                  <StoreAppIcon iconKey={app.iconKey} className="w-6 h-6" />
                </div>
                <span className="text-[12px] font-medium text-white leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] line-clamp-2">
                  {app.name}
                </span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (app.isUserCreated) deleteStoreApp(app.id);
                  else uninstallStoreApp(app.id);
                }}
                title={app.isUserCreated ? "Uygulamayı Kalıcı Sil" : "Uygulamayı Kaldır"}
                aria-label={`${app.name} kaldır`}
                className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600/90 hover:bg-red-500 text-white flex items-center justify-center transition-opacity shadow"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {desktopFiles.map((node) => (
            <div
              key={node.id}
              className="relative group w-[96px]"
            >
              <button
                type="button"
                onClick={() => openNode(node)}
                className="w-full p-2.5 rounded-xl flex flex-col items-center gap-1.5 text-center hover:bg-black/40 border border-transparent hover:border-[#FF6B1A]/40 transition-colors duration-150"
              >
                <div className="w-12 h-12 rounded-xl bg-[#161210]/85 border border-white/15 flex items-center justify-center shadow-md">
                  <FileNodeIcon node={node} className="w-6 h-6" />
                </div>
                <span className="text-[12px] font-medium text-white leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] line-clamp-2 break-all">
                  {node.name}
                </span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNode(node.id, false);
                  notify(`${node.name} çöp kutusuna taşındı.`, "Dosya Sistemi");
                }}
                title="Sil (Çöp Kutusuna Taşı)"
                aria-label={`${node.name} sil`}
                className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center transition-opacity"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </main>

      {/* Open OS Windows */}
      {windows.map((win) => (
        <WindowFrame key={win.id} win={win}>
          {renderWindowContent(win)}
        </WindowFrame>
      ))}

      {/* Right-click Desktop Context Menu */}
      {ctxMenu && (
        <div
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          className="fixed w-48 rounded-xl bg-[#181310]/96 border border-[#FF6B1A]/40 shadow-2xl py-1.5 z-[960] text-[13px]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              createFolder("/masaüstü", "Yeni Klasör");
              setCtxMenu(null);
              notify("Masaüstünde yeni klasör oluşturuldu.", "Dosya Sistemi", "success");
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            Yeni Klasör
          </button>
          <button
            type="button"
            onClick={() => {
              const name = `not-${Date.now().toString(36).slice(-3)}.txt`;
              writeFile(`/masaüstü/${name}`, "AnkaOS X hızlı not");
              setCtxMenu(null);
              notify(`${name} masaüstüne eklendi.`, "Dosya Sistemi", "success");
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            Yeni Metin Dosyası
          </button>
          <div className="h-px bg-white/10 my-1" />
          <button
            type="button"
            onClick={() => {
              openApp("store");
              setCtxMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            Anka Mağaza (Yönet / Sil)
          </button>
          <button
            type="button"
            onClick={() => {
              openApp("code");
              setCtxMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            AnkaCode Stüdyo
          </button>
          <button
            type="button"
            onClick={() => {
              openApp("terminal");
              setCtxMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            Anka Terminal
          </button>
          <button
            type="button"
            onClick={() => {
              openApp("settings");
              setCtxMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-[#F5EFEA] hover:bg-[#FF6B1A]/20"
          >
            Duvar Kağıdını Değiştir
          </button>
        </div>
      )}

      <ToastLayer />
    </div>
  );
}
