import { useMemo, useState } from "react";
import { Code2, Download, Play, Search, Trash2 } from "lucide-react";
import { StoreAppIcon } from "../components/AppIcons";
import { useOs } from "../os/OsContext";
import { CustomAppDefinition } from "../os/types";

const CATEGORIES: Array<"Tümü" | CustomAppDefinition["category"]> = [
  "Tümü",
  "Üretkenlik",
  "Geliştirici",
  "Araçlar",
  "Medya",
  "Kullanıcı",
];

export function StoreApp() {
  const {
    allStoreApps,
    installedAppIds,
    installStoreApp,
    uninstallStoreApp,
    deleteStoreApp,
    openCustomApp,
    openApp,
  } = useOs();

  const [category, setCategory] = useState<"Tümü" | CustomAppDefinition["category"]>("Tümü");
  const [query, setQuery] = useState("");
  const [onlyInstalled, setOnlyInstalled] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allStoreApps.filter((app) => {
      if (onlyInstalled && !installedAppIds.includes(app.id)) return false;
      if (category !== "Tümü" && app.category !== category) return false;
      if (
        q &&
        !app.name.toLowerCase().includes(q) &&
        !app.shortDesc.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allStoreApps, category, installedAppIds, onlyInstalled, query]);

  return (
    <div className="w-full h-full flex flex-col bg-[#110E0D] text-[#F5EFEA]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/8 bg-[#161210] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[20px] font-semibold font-display text-white leading-tight">
            Anka Mağaza
          </h1>
          <p className="text-[12px] text-[#A89688] mt-0.5">
            {allStoreApps.length} uygulama · {installedAppIds.length} kurulu
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E7D70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Uygulama ara..."
              className="pl-9 pr-3 py-1.5 w-52 rounded-lg bg-[#0E0B0A] border border-white/10 text-[13px] text-white placeholder-[#7C6B5E] focus:border-[#FF6B1A] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => openApp("code")}
            className="px-3 py-1.5 rounded-lg bg-[#241C17] border border-[#FF6B1A]/35 text-[#FFB06A] text-[12px] font-medium hover:bg-[#31251E] whitespace-nowrap"
          >
            Kendi Uygulamanı Kodla
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="px-5 py-2.5 border-b border-white/8 flex items-center justify-between gap-3 overflow-x-auto anka-scroll shrink-0">
        <div className="flex items-center gap-1 p-1 bg-[#1A1513] rounded-lg shrink-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                category === cat
                  ? "bg-[#FF6B1A] text-white"
                  : "text-[#C5B5A8] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOnlyInstalled((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
            onlyInstalled
              ? "bg-[#FF6B1A]/20 border-[#FF6B1A]/50 text-[#FFB06A]"
              : "bg-transparent border-white/10 text-[#C5B5A8] hover:bg-white/6"
          }`}
        >
          Yalnızca Kurulu Olanlar
        </button>
      </div>

      {/* Apps Grid */}
      <div className="flex-1 overflow-y-auto p-5 anka-scroll">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-[#9E8B7C] text-[14px] gap-2">
            <p>Eşleşen uygulama bulunamadı.</p>
            <button
              type="button"
              onClick={() => {
                setCategory("Tümü");
                setQuery("");
                setOnlyInstalled(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-medium"
            >
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((app) => {
              const isInstalled = installedAppIds.includes(app.id);
              return (
                <article
                  key={app.id}
                  className="p-4 rounded-xl bg-[#181412] border border-white/8 hover:border-[#FF6B1A]/40 transition-colors flex flex-col gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FF6B1A]/25 to-[#D93B0E]/15 border border-[#FF6B1A]/35 text-[#FF9A3C] flex items-center justify-center shrink-0">
                      <StoreAppIcon iconKey={app.iconKey} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-semibold text-white truncate">
                        {app.name}
                      </h3>
                      <div className="text-[12px] text-[#9E8B7C] mt-0.5 truncate">
                        {app.category} · {app.author} · {app.sizeLabel}
                      </div>
                    </div>
                  </div>

                  <p className="text-[13px] text-[#CBBFB4] leading-relaxed flex-1">
                    {app.shortDesc}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    {isInstalled ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openCustomApp(app)}
                          className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-[#FF6B1A] to-[#D9450B] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 hover:brightness-110"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Aç
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openApp("code", {
                              payload: { filePath: app.sourcePath, code: app.code },
                            })
                          }
                          title="Kaynağı AnkaCode'da Düzenle"
                          className="p-2 rounded-lg bg-[#241D19] hover:bg-[#312620] text-[#FFB06A]"
                        >
                          <Code2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            app.isUserCreated
                              ? deleteStoreApp(app.id)
                              : uninstallStoreApp(app.id)
                          }
                          title={app.isUserCreated ? "Kalıcı Sil" : "Kaldır"}
                          className="p-2 rounded-lg bg-[#241D19] hover:bg-red-500/25 text-[#B8A596] hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => installStoreApp(app.id)}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#261D17] hover:bg-[#FF6B1A] border border-[#FF6B1A]/40 text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          İndir ve Kur
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openApp("code", {
                              payload: { filePath: app.sourcePath, code: app.code },
                            })
                          }
                          title="Kodu İncele"
                          className="p-2 rounded-lg bg-[#201A17] hover:bg-[#2C231E] text-[#D2C2B6]"
                        >
                          <Code2 className="w-4 h-4" />
                        </button>
                        {app.isUserCreated && (
                          <button
                            type="button"
                            onClick={() => deleteStoreApp(app.id)}
                            title="Kalıcı Sil"
                            className="p-2 rounded-lg bg-[#201A17] hover:bg-red-500/25 text-[#B8A596] hover:text-red-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
