import { useMemo, useState } from "react";
import { Folder, RotateCcw, Search, Settings, Trash2 } from "lucide-react";
import { useOs } from "../os/OsContext";
import { BuiltinAppId } from "../os/types";
import { USER_AVATAR_SRC } from "../os/seedData";
import { BuiltinAppIcon, StoreAppIcon } from "./AppIcons";

const CORE_APPS: { id: BuiltinAppId; label: string; desc: string }[] = [
  { id: "browser", label: "Anka Tarayıcı", desc: "Chromium tabanlı tarayıcı" },
  { id: "explorer", label: "Dosya Gezgini", desc: "Tam sanal dosya sistemi" },
  { id: "code", label: "AnkaCode Stüdyo", desc: "Kod yaz, çalıştır, yayınla" },
  { id: "terminal", label: "Anka Terminal", desc: "Entegre komut satırı" },
  { id: "store", label: "Anka Mağaza", desc: "Uygulama indir ve sil" },
  { id: "paint", label: "Anka Paint", desc: "Çizim ve görsel düzenleme" },
  { id: "ai", label: "AnkaAI", desc: "Gemini 3.5 Flash Lite" },
  { id: "packager", label: "EXE Paketleyici", desc: "Electron & GitHub derleme" },
];

const QUICK_FOLDERS = [
  { label: "Masaüstü", path: "/masaüstü" },
  { label: "Belgeler", path: "/belgeler" },
  { label: "Projeler", path: "/projeler" },
  { label: "İndirilenler", path: "/indirilenler" },
  { label: "Resimler", path: "/resimler" },
];

export function StartMenu() {
  const {
    startMenuOpen,
    setStartMenuOpen,
    openApp,
    allStoreApps,
    installedAppIds,
    openCustomApp,
    uninstallStoreApp,
    deleteStoreApp,
    settings,
    resetSystem,
  } = useOs();

  const [query, setQuery] = useState("");

  const installedApps = useMemo(
    () => allStoreApps.filter((a) => installedAppIds.includes(a.id)),
    [allStoreApps, installedAppIds]
  );

  const q = query.trim().toLowerCase();
  const filteredCore = CORE_APPS.filter(
    (a) => !q || a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)
  );
  const filteredInstalled = installedApps.filter(
    (a) => !q || a.name.toLowerCase().includes(q) || a.shortDesc.toLowerCase().includes(q)
  );

  if (!startMenuOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[940]"
        onClick={() => setStartMenuOpen(false)}
      />
      <div
        role="dialog"
        aria-label="AnkaOS X Başlat Menüsü"
        className="fixed left-[84px] top-3 bottom-3 w-[440px] max-w-[calc(100vw-100px)] max-h-[640px] z-[950] anka-active-frame"
      >
        <div className="w-full h-full rounded-[12.5px] bg-[#13100E]/96 backdrop-blur-md flex flex-col overflow-hidden">
          {/* Header & Search */}
          <div className="p-4 border-b border-white/8">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <img
                  src={USER_AVATAR_SRC}
                  alt="AnkaOS X"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover ring-1 ring-[#FF6B1A]/50"
                />
                <div>
                  <div className="text-[16px] font-semibold font-display text-white leading-tight">
                    AnkaOS X
                  </div>
                  <div className="text-[12px] text-[#A89688]">{settings.userName}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openApp("settings")}
                className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#E6DAD0] hover:bg-white/8 flex items-center gap-1.5 transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                Ayarlar
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#9B897B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Uygulama veya araç ara..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#1D1815] border border-white/10 text-[13px] text-white placeholder-[#8B7A6D] focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 anka-scroll">
            {/* Built-in apps */}
            <section>
              <h3 className="text-[12px] font-semibold text-[#A89688] mb-2.5">
                Sistem Uygulamaları
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {filteredCore.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openApp(app.id)}
                    className="flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-[#FF6B1A]/14 border border-transparent hover:border-[#FF6B1A]/30 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#221B17] text-[#FF9A3C] flex items-center justify-center shrink-0">
                      <BuiltinAppIcon appId={app.id} className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#F5EFEA] truncate">
                        {app.label}
                      </div>
                      <div className="text-[11px] text-[#968476] truncate">{app.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Installed Store & User Apps */}
            {filteredInstalled.length > 0 && (
              <section>
                <h3 className="text-[12px] font-semibold text-[#A89688] mb-2.5">
                  Kurulu Mağaza & Özel Uygulamalar
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {filteredInstalled.map((app) => (
                    <div
                      key={app.id}
                      className="group relative flex items-center gap-2 p-2 rounded-xl hover:bg-[#FF6B1A]/14 border border-transparent hover:border-[#FF6B1A]/30 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => openCustomApp(app)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#2A1C14] text-[#FFB06A] flex items-center justify-center shrink-0">
                          <StoreAppIcon iconKey={app.iconKey} className="w-[18px] h-[18px]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#F5EFEA] truncate">
                            {app.name}
                          </div>
                          <div className="text-[11px] text-[#968476] truncate">
                            {app.category}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          app.isUserCreated
                            ? deleteStoreApp(app.id)
                            : uninstallStoreApp(app.id)
                        }
                        title={app.isUserCreated ? "Kalıcı Sil" : "Kaldır"}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-[#B8A596] hover:text-red-300 hover:bg-red-500/20 transition-opacity shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quick Folders */}
            <section>
              <h3 className="text-[12px] font-semibold text-[#A89688] mb-2.5">
                Hızlı Klasörler
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FOLDERS.map((fld) => (
                  <button
                    key={fld.path}
                    type="button"
                    onClick={() => openApp("explorer", { payload: { folderPath: fld.path } })}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1815] hover:bg-[#29201B] text-[12px] text-[#E6DAD0] border border-white/8 transition-colors"
                  >
                    <Folder className="w-3.5 h-3.5 text-[#FF9A3C]" />
                    <span>{fld.label}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-white/8 flex items-center justify-between bg-[#0F0C0B]/80">
            <span className="text-[12px] text-[#9C8B7D]">
              AnkaOS X · {installedApps.length} kurulu uygulama
            </span>
            <button
              type="button"
              onClick={() => {
                setStartMenuOpen(false);
                resetSystem();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] text-[#E0CFC2] hover:bg-red-500/20 hover:text-red-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sistemi Sıfırla
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
