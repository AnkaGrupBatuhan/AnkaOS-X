import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Home,
  Moon,
  Plus,
  Puzzle,
  RotateCw,
  Search,
  Shield,
  StickyNote,
  X,
} from "lucide-react";
import { useOs } from "../os/OsContext";
import { BrowserExtension } from "../os/types";
import { formatBytes } from "../os/vfsUtils";

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  histIdx: number;
  searchQuery?: string;
}

const CHROMIUM_REPO_URL = "https://github.com/chromium/chromium.git";

interface ElectronBridge {
  isElectron?: boolean;
  platform?: string;
  versions?: {
    chrome?: string;
    electron?: string;
    node?: string;
  };
}

function getElectronBridge(): ElectronBridge | undefined {
  return (window as unknown as { AnkaElectron?: ElectronBridge }).AnkaElectron;
}

function getChromiumVersionLabel(): string {
  const bridge = getElectronBridge();
  if (bridge?.versions?.chrome) {
    return `Chromium ${bridge.versions.chrome} (Electron ${bridge.versions.electron ?? ""})`;
  }
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const match = ua.match(/(?:Chrome|Chromium|Edg)\/([0-9.]+)/);
  if (match) {
    return `Chromium ${match[1]} (Tarayıcı Motoru)`;
  }
  return "Chromium Uyumlu Web Motoru";
}

const SAMPLE_DOWNLOADS = [
  {
    fileName: "ankaos-x-baslangic.md",
    label: "AnkaOS X Başlangıç Rehberi (Markdown)",
    sizeLabel: "2.4 KB",
    mimeType: "text/markdown",
    content: `# AnkaOS X Başlangıç Rehberi\n\nAnka Tarayıcı (Chromium) içinden indirildi ve otomatik olarak \`/indirilenler\` klasörüne kaydedildi.\n\n## Özellikler\n- Sol görev çubuğu ve animasyonlu turuncu kenarlar\n- AnkaCode Stüdyo & Anka Terminal entegrasyonu\n- Anka Mağaza uygulama ekosistemi\n- Saf Chromium tabanlı Anka Tarayıcı (uzantılar & indirmeler)\n- Bağımsız AnkaAI uygulaması`,
  },
  {
    fileName: "ornek-turuncu-arayuz.html",
    label: "Hazır Turuncu Mini Uygulama (HTML)",
    sizeLabel: "1.8 KB",
    mimeType: "text/html",
    content: `<!doctype html>\n<html lang="tr">\n<head><meta charset="UTF-8" /><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#120F0E;color:#fff;font-family:system-ui,sans-serif}.box{padding:28px;border:1px solid #FF6B1A;border-radius:16px;text-align:center;background:#1C1613}h2{color:#FF9A3C;margin:0 0 8px}</style></head>\n<body><div class="box"><h2>Tarayıcıdan İndirilen Uygulama</h2><p>Bu dosya Anka Tarayıcı ile indirildi ve doğrudan AnkaOS X'te çalıştırıldı!</p></div></body></html>`,
  },
  {
    fileName: "ankaos-ayar-yedek.json",
    label: "Örnek Tarayıcı Yapılandırması (JSON)",
    sizeLabel: "0.6 KB",
    mimeType: "application/json",
    content: JSON.stringify(
      {
        os: "AnkaOS X",
        browser: "Anka Tarayıcı (Chromium)",
        upstream: CHROMIUM_REPO_URL,
        chromiumExtensions: ["adshield", "dark-mode", "quick-note", "source-inspector"],
      },
      null,
      2
    ),
  },
];

function ExtensionIcon({
  iconKey,
  className,
}: {
  iconKey: BrowserExtension["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "shield":
      return <Shield className={className} />;
    case "moon":
      return <Moon className={className} />;
    case "sticky":
      return <StickyNote className={className} />;
    case "code":
      return <Code2 className={className} />;
  }
}

export function BrowserApp() {
  const {
    extensions,
    toggleExtension,
    togglePinExtension,
    downloads,
    startDownload,
    clearDownloads,
    openApp,
    openNode,
    getNodeByPath,
    writeFile,
    notify,
  } = useOs();

  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: "tab-1",
      title: "Yeni Sekme",
      url: "anka://newtab",
      history: ["anka://newtab"],
      histIdx: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState("tab-1");
  const [addressInput, setAddressInput] = useState("anka://newtab");
  const [activeExtPopup, setActiveExtPopup] = useState<string | null>(null);
  const [downloadsPopover, setDownloadsPopover] = useState(false);
  const [quickNote, setQuickNote] = useState("");
  const [searchBox, setSearchBox] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const isElectron = Boolean(getElectronBridge()?.isElectron);
  const chromiumVersion = useMemo(() => getChromiumVersionLabel(), []);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const darkReaderEnabled =
    extensions.find((e) => e.id === "dark-mode")?.enabled ?? false;
  const adShieldEnabled =
    extensions.find((e) => e.id === "adshield")?.enabled ?? false;
  const pinnedExtensions = extensions.filter((e) => e.pinned);
  const activeDownloadsCount = downloads.filter(
    (d) => d.status === "downloading"
  ).length;

  const titleForUrl = (url: string, q?: string): string => {
    if (url === "anka://newtab") return "Yeni Sekme";
    if (url === "anka://extensions") return "Uzantılar";
    if (url === "anka://downloads") return "İndirilenler";
    if (url === "anka://demo-docs") return "İndirme Merkezi";
    if (url === "anka://chromium") return "Chromium Motoru";
    if (url.startsWith("anka://search")) return `Arama: ${q || ""}`;
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const navigate = (rawInput: string, targetTabId = activeTab.id) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    let nextUrl = trimmed;
    let searchQuery: string | undefined;

    if (trimmed.startsWith("anka://")) {
      nextUrl = trimmed;
      if (trimmed.startsWith("anka://search?q=")) {
        searchQuery = decodeURIComponent(
          trimmed.slice("anka://search?q=".length)
        );
      }
    } else if (/^https?:\/\//i.test(trimmed)) {
      nextUrl = trimmed;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) {
      nextUrl = `https://${trimmed}`;
    } else {
      searchQuery = trimmed;
      nextUrl = `anka://search?q=${encodeURIComponent(trimmed)}`;
    }

    const title = titleForUrl(nextUrl, searchQuery);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== targetTabId) return t;
        const nextHist = [...t.history.slice(0, t.histIdx + 1), nextUrl];
        return {
          ...t,
          url: nextUrl,
          title,
          history: nextHist,
          histIdx: nextHist.length - 1,
          searchQuery,
        };
      })
    );
    if (targetTabId === activeTab.id) {
      setAddressInput(nextUrl);
    }
    setActiveExtPopup(null);
    setDownloadsPopover(false);
    setReloadKey((k) => k + 1);
  };

  const openNewTab = (url = "anka://newtab") => {
    const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newTab: BrowserTab = {
      id,
      title: titleForUrl(url),
      url,
      history: [url],
      histIdx: 0,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
    setAddressInput(url);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigate("anka://newtab", id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const nextTabs = tabs.filter((t) => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      const fallback = nextTabs[Math.max(0, idx - 1)];
      setActiveTabId(fallback.id);
      setAddressInput(fallback.url);
    }
  };

  const goBack = () => {
    if (activeTab.histIdx <= 0) return;
    const nextIdx = activeTab.histIdx - 1;
    const nextUrl = activeTab.history[nextIdx];
    const searchQuery = nextUrl.startsWith("anka://search?q=")
      ? decodeURIComponent(nextUrl.slice("anka://search?q=".length))
      : undefined;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              histIdx: nextIdx,
              url: nextUrl,
              title: titleForUrl(nextUrl, searchQuery),
              searchQuery,
            }
          : t
      )
    );
    setAddressInput(nextUrl);
  };

  const goForward = () => {
    if (activeTab.histIdx >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.histIdx + 1;
    const nextUrl = activeTab.history[nextIdx];
    const searchQuery = nextUrl.startsWith("anka://search?q=")
      ? decodeURIComponent(nextUrl.slice("anka://search?q=".length))
      : undefined;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              histIdx: nextIdx,
              url: nextUrl,
              title: titleForUrl(nextUrl, searchQuery),
              searchQuery,
            }
          : t
      )
    );
    setAddressInput(nextUrl);
  };

  const triggerDownloadToHost = (
    fileName: string,
    content: string,
    mimeType: string
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleExtensionClick = (ext: BrowserExtension) => {
    if (activeExtPopup === ext.id) {
      setActiveExtPopup(null);
      return;
    }
    setDownloadsPopover(false);
    setActiveExtPopup(ext.id);
  };

  const isExternal =
    activeTab.url.startsWith("http://") || activeTab.url.startsWith("https://");
  const isBlockedFrameHost =
    /google\.|youtube\.|github\.|x\.com|twitter\.|instagram\./i.test(
      activeTab.url
    );

  return (
    <div className="w-full h-full flex flex-col bg-[#120F0E] text-[#F5EFEA] relative">
      {/* Chromium Tab Strip */}
      <div className="h-9 px-2 pt-1 bg-[#0C0A09] flex items-end gap-1 overflow-x-auto anka-scroll shrink-0 border-b border-white/6">
        {tabs.map((tab) => {
          const active = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={() => {
                setActiveTabId(tab.id);
                setAddressInput(tab.url);
                setActiveExtPopup(null);
                setDownloadsPopover(false);
              }}
              className={`group h-8 px-3 rounded-t-lg flex items-center gap-2 text-[12px] cursor-pointer max-w-[190px] min-w-[110px] transition-colors shrink-0 ${
                active
                  ? "bg-[#1A1513] text-white border-t border-x border-[#FF6B1A]/40"
                  : "text-[#9C8B7E] hover:bg-white/6"
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#FF9A3C] shrink-0" />
              <span className="truncate flex-1">{tab.title}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="p-0.5 rounded hover:bg-white/15"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => openNewTab()}
          title="Yeni Sekme"
          className="h-7 w-7 mb-0.5 rounded-md flex items-center justify-center text-[#BDAFA3] hover:bg-white/10 shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Chromium Navigation + Omnibox + Extensions + Downloads */}
      <div className="h-11 px-2.5 bg-[#1A1513] border-b border-white/8 flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={activeTab.histIdx <= 0}
            onClick={goBack}
            title="Geri"
            className="p-1.5 rounded-full text-[#CBBFB4] hover:bg-white/10 disabled:opacity-30"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={activeTab.histIdx >= activeTab.history.length - 1}
            onClick={goForward}
            title="İleri"
            className="p-1.5 rounded-full text-[#CBBFB4] hover:bg-white/10 disabled:opacity-30"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Yenile"
            className="p-1.5 rounded-full text-[#CBBFB4] hover:bg-white/10"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => navigate("anka://newtab")}
            title="Ana Sayfa"
            className="p-1.5 rounded-full text-[#CBBFB4] hover:bg-white/10"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Omnibox */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex-1 min-w-0 flex items-center bg-[#0E0B0A] border border-white/12 focus-within:border-[#FF6B1A] rounded-full px-3 h-8"
        >
          <Search className="w-3.5 h-3.5 text-[#8E7D70] mr-2 shrink-0" />
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Google'da ara veya URL girin..."
            className="flex-1 min-w-0 bg-transparent text-[13px] text-white placeholder-[#7E6D61] focus:outline-none"
          />
        </form>

        {/* Visible Chromium Extensions Toolbar (Pure Browser Extensions) */}
        <div className="flex items-center gap-1 border-l border-white/10 pl-2 shrink-0">
          {pinnedExtensions.map((ext) => (
            <button
              key={ext.id}
              type="button"
              onClick={() => handleExtensionClick(ext)}
              title={`${ext.name} (${ext.enabled ? "Etkin" : "Kapalı"})`}
              className={`p-1.5 rounded-lg transition-colors ${
                activeExtPopup === ext.id
                  ? "bg-[#FF6B1A] text-white"
                  : ext.enabled
                  ? "text-[#FFB06A] hover:bg-white/10"
                  : "text-[#6D5F54] hover:bg-white/6"
              }`}
            >
              <ExtensionIcon iconKey={ext.iconKey} className="w-4 h-4" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate("anka://extensions")}
            title="Tüm Uzantıları Yönet"
            className={`p-1.5 rounded-lg hover:bg-white/10 ${
              activeTab.url === "anka://extensions"
                ? "text-[#FF9A3C] bg-white/10"
                : "text-[#CBBFB4]"
            }`}
          >
            <Puzzle className="w-4 h-4" />
          </button>

          {/* Downloads Trigger */}
          <button
            type="button"
            onClick={() => {
              setActiveExtPopup(null);
              setDownloadsPopover((v) => !v);
            }}
            title="İndirmeler"
            className={`relative p-1.5 rounded-lg hover:bg-white/10 flex items-center ${
              downloadsPopover || activeTab.url === "anka://downloads"
                ? "text-[#FF9A3C] bg-white/10"
                : "text-[#CBBFB4]"
            }`}
          >
            <Download className="w-4 h-4" />
            {downloads.length > 0 && (
              <span className="ml-1 text-[10px] font-mono text-[#FFB06A] tabular-nums">
                {activeDownloadsCount > 0 ? "..." : downloads.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bookmarks Bar */}
      <div className="h-8 px-3 bg-[#15110F] border-b border-white/6 flex items-center gap-3 text-[12px] overflow-x-auto anka-scroll shrink-0">
        {[
          { label: "Yeni Sekme", url: "anka://newtab" },
          { label: "Uzantılar", url: "anka://extensions" },
          { label: "İndirilenler", url: "anka://downloads" },
          { label: "İndirme Merkezi", url: "anka://demo-docs" },
          { label: "Chromium Motoru", url: "anka://chromium" },
          { label: "Wikipedia", url: "https://tr.wikipedia.org" },
        ].map((bm) => (
          <button
            key={bm.url}
            type="button"
            onClick={() => navigate(bm.url)}
            className="text-[#C8B7A9] hover:text-[#FF9A3C] whitespace-nowrap shrink-0 transition-colors"
          >
            {bm.label}
          </button>
        ))}
      </div>

      {/* Extension Popup */}
      {activeExtPopup && (
        <div className="absolute right-12 top-[118px] w-72 rounded-xl bg-[#191412] border border-[#FF6B1A]/45 shadow-2xl p-3.5 z-40 space-y-2.5">
          {(() => {
            const ext = extensions.find((e) => e.id === activeExtPopup);
            if (!ext) return null;
            return (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ExtensionIcon
                      iconKey={ext.iconKey}
                      className="w-4 h-4 text-[#FF9A3C]"
                    />
                    <span className="text-[13px] font-semibold text-white">
                      {ext.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleExtension(ext.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      ext.enabled
                        ? "bg-[#FF6B1A] text-white"
                        : "bg-white/10 text-[#B8A596]"
                    }`}
                  >
                    {ext.enabled ? "Açık" : "Kapalı"}
                  </button>
                </div>
                <p className="text-[12px] text-[#B8A698] leading-snug">
                  {ext.description}
                </p>

                {ext.id === "adshield" && (
                  <div className="text-[12px] text-[#E6D9CE] pt-1 border-t border-white/8">
                    Durum:{" "}
                    {adShieldEnabled
                      ? "Koruma etkin — izleyiciler filtreleniyor."
                      : "Devre dışı."}
                  </div>
                )}

                {ext.id === "quick-note" && (
                  <div className="space-y-2 pt-1 border-t border-white/8">
                    <textarea
                      value={quickNote}
                      onChange={(e) => setQuickNote(e.target.value)}
                      rows={3}
                      placeholder="Bu sayfa hakkında not alın..."
                      className="w-full p-2 rounded-lg bg-[#0E0B0A] border border-white/12 text-[12px] text-white focus:border-[#FF6B1A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!quickNote.trim()) return;
                        const name = `web-not-${Date.now().toString(36).slice(-4)}.txt`;
                        writeFile(
                          `/belgeler/${name}`,
                          `Kaynak: ${activeTab.url}\n\n${quickNote}`
                        );
                        setQuickNote("");
                        notify(
                          `${name} /belgeler klasörüne kaydedildi.`,
                          "Hızlı Web Notu",
                          "success"
                        );
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-medium"
                    >
                      Belgeler'e Kaydet
                    </button>
                  </div>
                )}

                {ext.id === "source-inspector" && (
                  <button
                    type="button"
                    onClick={() => {
                      const sampleSource = `<!-- Anka Tarayıcı (Chromium) Kaynak Çıktısı: ${activeTab.url} -->\n<!doctype html>\n<html lang="tr">\n<body style="background:#120F0E;color:#fff;font-family:sans-serif;padding:24px">\n  <h1>${activeTab.title}</h1>\n  <p>Kaynak: ${activeTab.url}</p>\n</body>\n</html>`;
                      openApp("code", {
                        payload: {
                          filePath: "/projeler/sayfa-kaynak.html",
                          code: sampleSource,
                        },
                      });
                      setActiveExtPopup(null);
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-medium"
                  >
                    AnkaCode Stüdyo'da Aç
                  </button>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Downloads Popover Shelf */}
      {downloadsPopover && (
        <div className="absolute right-3 top-[118px] w-80 rounded-xl bg-[#191412] border border-[#FF6B1A]/45 shadow-2xl p-3.5 z-40">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] font-semibold text-white">
              Son İndirmeler
            </span>
            <button
              type="button"
              onClick={() => {
                setDownloadsPopover(false);
                navigate("anka://downloads");
              }}
              className="text-[11px] text-[#FF9A3C] hover:underline"
            >
              Tümünü Gör
            </button>
          </div>
          {downloads.length === 0 ? (
            <div className="text-[12px] text-[#9E8B7C] py-3 text-center">
              Henüz indirme yok. İndirme Merkezi'nden dosya indirebilirsiniz.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto anka-scroll">
              {downloads.slice(0, 6).map((dl) => (
                <div
                  key={dl.id}
                  className="p-2 rounded-lg bg-[#110E0D] border border-white/8 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate font-medium text-white">
                      {dl.fileName}
                    </span>
                    <span className="text-[11px] text-[#9E8B7C] shrink-0 tabular-nums">
                      {formatBytes(dl.sizeBytes)}
                    </span>
                  </div>
                  {dl.status === "downloading" ? (
                    <div className="h-1.5 w-full rounded bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B1A] transition-all duration-200"
                        style={{ width: `${dl.progress}%` }}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          const node = getNodeByPath(dl.vfsPath);
                          if (node) openNode(node);
                        }}
                        className="text-[#FF9A3C] hover:underline"
                      >
                        Aç
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openApp("explorer", {
                            payload: { folderPath: "/indirilenler" },
                          })
                        }
                        className="text-[#D2C2B6] hover:underline"
                      >
                        Klasörde Göster
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Browser Viewport */}
      <div
        className={`flex-1 min-h-0 overflow-y-auto anka-scroll ${
          darkReaderEnabled
            ? "bg-[#0F0C0B] text-[#F5EFEA]"
            : "bg-[#F4EFEA] text-[#1C1613]"
        }`}
      >
        {/* NEW TAB (Clean Chromium + Google Search) */}
        {activeTab.url === "anka://newtab" && (
          <div className="min-h-full flex flex-col items-center justify-center px-6 py-10 max-w-2xl mx-auto text-center">
            <h1 className="text-[40px] font-bold font-display tracking-tight mb-2">
              <span className="text-[#FF6B1A]">Anka</span> Tarayıcı
            </h1>
            <p
              className={`text-[13px] mb-6 ${
                darkReaderEnabled ? "text-[#A89688]" : "text-[#63564C]"
              }`}
            >
              {chromiumVersion} · {extensions.filter((e) => e.enabled).length}{" "}
              uzantı etkin
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(searchBox);
              }}
              className="w-full flex items-center gap-2 rounded-full border border-[#FF6B1A]/45 bg-[#1B1614] px-4 py-2.5 shadow-lg mb-8"
            >
              <Search className="w-4 h-4 text-[#FF9A3C] shrink-0" />
              <input
                type="text"
                value={searchBox}
                onChange={(e) => setSearchBox(e.target.value)}
                placeholder="Google'da ara veya URL yazın..."
                className="flex-1 bg-transparent text-[14px] text-white placeholder-[#8D7C6F] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-[#FF6B1A] text-white text-[12px] font-semibold"
              >
                Ara
              </button>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
              {[
                {
                  label: "Uzantılar",
                  desc: `${extensions.length} uzantı`,
                  url: "anka://extensions",
                },
                {
                  label: "İndirilenler",
                  desc: `${downloads.length} dosya`,
                  url: "anka://downloads",
                },
                {
                  label: "Chromium",
                  desc: "Kaynak & motor",
                  url: "anka://chromium",
                },
                {
                  label: "Wikipedia",
                  desc: "Ansiklopedi",
                  url: "https://tr.wikipedia.org",
                },
              ].map((card) => (
                <button
                  key={card.url}
                  type="button"
                  onClick={() => navigate(card.url)}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    darkReaderEnabled
                      ? "bg-[#191412] border-white/10 hover:border-[#FF6B1A]/50 text-white"
                      : "bg-white border-black/10 hover:border-[#FF6B1A] text-[#1C1613]"
                  }`}
                >
                  <div className="text-[13px] font-semibold">{card.label}</div>
                  <div className="text-[11px] opacity-65 mt-0.5">
                    {card.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PURE SEARCH LAUNCH PAGE (No AI) */}
        {activeTab.url.startsWith("anka://search") && activeTab.searchQuery && (
          <div className="max-w-2xl mx-auto p-6 space-y-5">
            <div className="border-b border-current/10 pb-3">
              <h2 className="text-[19px] font-semibold">
                "{activeTab.searchQuery}" araması
              </h2>
              <p className="text-[12px] opacity-70 mt-1">
                Doğrudan arama motoru sonuçlarını açın:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  name: "Google Arama",
                  desc: "google.com üzerinde ara",
                  href: `https://www.google.com/search?q=${encodeURIComponent(
                    activeTab.searchQuery
                  )}`,
                },
                {
                  name: "DuckDuckGo",
                  desc: "Gizlilik odaklı arama",
                  href: `https://duckduckgo.com/?q=${encodeURIComponent(
                    activeTab.searchQuery
                  )}`,
                },
                {
                  name: "Bing",
                  desc: "bing.com üzerinde ara",
                  href: `https://www.bing.com/search?q=${encodeURIComponent(
                    activeTab.searchQuery
                  )}`,
                },
                {
                  name: "Wikipedia (TR)",
                  desc: "Ansiklopedide ara",
                  href: `https://tr.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(
                    activeTab.searchQuery
                  )}`,
                },
              ].map((engine) => (
                <a
                  key={engine.name}
                  href={engine.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    darkReaderEnabled
                      ? "bg-[#181310] border-white/10 hover:border-[#FF6B1A]/60 text-white"
                      : "bg-white border-black/10 hover:border-[#FF6B1A] text-[#1C1613]"
                  }`}
                >
                  <div>
                    <div className="text-[14px] font-semibold">
                      {engine.name}
                    </div>
                    <div className="text-[12px] opacity-65">{engine.desc}</div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#FF6B1A] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* CHROMIUM ENGINE INFO PAGE */}
        {activeTab.url === "anka://chromium" && (
          <div className="max-w-3xl mx-auto p-6 space-y-5">
            <div>
              <h2 className="text-[22px] font-semibold font-display">
                Chromium Tarayıcı Motoru
              </h2>
              <p className="text-[13px] opacity-75 mt-1">
                Anka Tarayıcı, yapay zekadan tamamen ayrılmış saf Chromium
                deneyimi sunar.
              </p>
            </div>

            <div
              className={`p-4 rounded-xl border space-y-2.5 ${
                darkReaderEnabled
                  ? "bg-[#181310] border-white/10"
                  : "bg-white border-black/10"
              }`}
            >
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span className="opacity-70">Aktif Motor</span>
                <span className="font-mono font-medium">{chromiumVersion}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span className="opacity-70">Çalışma Modu</span>
                <span className="font-medium">
                  {isElectron
                    ? "Electron Yerel Chromium (WebView)"
                    : "Web Önizleme (Chromium Iframe)"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span className="opacity-70">Kaynak Deposu</span>
                <a
                  href={CHROMIUM_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[#FF6B1A] hover:underline flex items-center gap-1"
                >
                  github.com/chromium/chromium.git
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="flex items-center justify-between gap-4 text-[13px]">
                <span className="opacity-70">İndirme Dizini</span>
                <button
                  type="button"
                  onClick={() =>
                    openApp("explorer", {
                      payload: { folderPath: "/indirilenler" },
                    })
                  }
                  className="font-mono text-[#FF6B1A] hover:underline"
                >
                  /indirilenler
                </button>
              </div>
            </div>

            <div
              className={`p-4 rounded-xl border text-[13px] leading-relaxed space-y-2 ${
                darkReaderEnabled
                  ? "bg-[#181310] border-[#FF6B1A]/35"
                  : "bg-white border-[#FF6B1A]/40"
              }`}
            >
              <p>
                Tam Chromium C++ kaynak kodu (~100 GB) web tarayıcısı içinde
                doğrudan derlenemez. Bunun yerine <strong>AnkaOS X</strong>'in{" "}
                <strong>EXE Paketleyici</strong> sürümü gerçek Chromium'u
                Electron içinde yerel olarak gömer ve tam web gezintisi,{" "}
                <code>&lt;webview&gt;</code>, uzantılar ve indirme desteğini
                sağlar.
              </p>
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => openApp("packager")}
                  className="px-3.5 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-semibold"
                >
                  Electron Paketleyiciyi Aç
                </button>
                <a
                  href="https://github.com/chromium/chromium"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-lg border border-current/20 text-[12px] flex items-center gap-1"
                >
                  Chromium GitHub
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* EXTENSIONS MANAGER */}
        {activeTab.url === "anka://extensions" && (
          <div className="max-w-4xl mx-auto p-6 space-y-4">
            <div>
              <h2 className="text-[22px] font-semibold font-display">
                Tarayıcı Uzantıları
              </h2>
              <p className="text-[13px] opacity-70 mt-1">
                Araç çubuğunda hangi uzantıların görüneceğini sabitleyin veya
                açıp kapatın.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {extensions.map((ext) => (
                <div
                  key={ext.id}
                  className={`p-4 rounded-xl border flex flex-col gap-3 ${
                    darkReaderEnabled
                      ? "bg-[#181310] border-white/10"
                      : "bg-white border-black/10"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#FF6B1A]/15 text-[#FF7A1A] flex items-center justify-center shrink-0">
                      <ExtensionIcon
                        iconKey={ext.iconKey}
                        className="w-5 h-5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[14px] font-semibold">{ext.name}</h3>
                      <div className="text-[11px] opacity-65">
                        {ext.category} · v{ext.version}
                      </div>
                    </div>
                  </div>
                  <p className="text-[12px] opacity-80 flex-1">
                    {ext.description}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-current/10">
                    <button
                      type="button"
                      onClick={() => togglePinExtension(ext.id)}
                      className="text-[12px] hover:underline opacity-85"
                    >
                      {ext.pinned ? "Çubuktan Kaldır" : "Çubuğa Sabitle"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExtension(ext.id)}
                      className={`px-3 py-1 rounded-md text-[12px] font-medium ${
                        ext.enabled
                          ? "bg-[#FF6B1A] text-white"
                          : "bg-white/10 opacity-80"
                      }`}
                    >
                      {ext.enabled ? "Etkin" : "Kapalı"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DOWNLOADS PAGE */}
        {activeTab.url === "anka://downloads" && (
          <div className="max-w-3xl mx-auto p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-[22px] font-semibold font-display">
                  İndirilenler
                </h2>
                <p className="text-[13px] opacity-70">
                  İndirilen tüm dosyalar otomatik olarak /indirilenler klasörüne
                  kaydedilir.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("anka://demo-docs")}
                  className="px-3 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-medium"
                >
                  İndirme Merkezi
                </button>
                {downloads.length > 0 && (
                  <button
                    type="button"
                    onClick={clearDownloads}
                    className="px-3 py-1.5 rounded-lg border border-current/20 text-[12px]"
                  >
                    Listeyi Temizle
                  </button>
                )}
              </div>
            </div>

            {downloads.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-current/20 text-center text-[13px] opacity-70">
                Henüz bir dosya indirmediniz. İndirme Merkezi'nden örnek
                dosyaları deneyebilirsiniz.
              </div>
            ) : (
              <div className="space-y-2.5">
                {downloads.map((dl) => (
                  <div
                    key={dl.id}
                    className={`p-4 rounded-xl border flex flex-col gap-2 ${
                      darkReaderEnabled
                        ? "bg-[#181310] border-white/10"
                        : "bg-white border-black/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold truncate">
                          {dl.fileName}
                        </div>
                        <div className="text-[11px] opacity-65 font-mono truncate">
                          {dl.vfsPath} · {formatBytes(dl.sizeBytes)}
                        </div>
                      </div>
                      <span className="text-[12px] text-[#FF9A3C] shrink-0">
                        {dl.status === "completed"
                          ? "Tamamlandı"
                          : `%${dl.progress}`}
                      </span>
                    </div>
                    {dl.status === "downloading" ? (
                      <div className="h-1.5 rounded bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#FF6B1A] transition-all"
                          style={{ width: `${dl.progress}%` }}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const node = getNodeByPath(dl.vfsPath);
                            if (node) openNode(node);
                          }}
                          className="px-2.5 py-1 rounded-md bg-[#FF6B1A] text-white text-[12px]"
                        >
                          Sistemde Aç
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openApp("explorer", {
                              payload: { folderPath: "/indirilenler" },
                            })
                          }
                          className="px-2.5 py-1 rounded-md border border-current/20 text-[12px] flex items-center gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          Klasörde Göster
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownloadToHost(
                              dl.fileName,
                              dl.content,
                              dl.mimeType
                            )
                          }
                          className="px-2.5 py-1 rounded-md border border-current/20 text-[12px]"
                        >
                          Bilgisayara İndir
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DEMO DOWNLOADS GALLERY */}
        {activeTab.url === "anka://demo-docs" && (
          <div className="max-w-3xl mx-auto p-6 space-y-4">
            <h2 className="text-[22px] font-semibold font-display">
              İndirme Merkezi
            </h2>
            <p className="text-[13px] opacity-75">
              Aşağıdaki dosyaları Anka Tarayıcı ile indirip ilerleme çubuğunu
              izleyin ve doğrudan /indirilenler klasöründe açın.
            </p>
            <div className="space-y-3">
              {SAMPLE_DOWNLOADS.map((item) => (
                <div
                  key={item.fileName}
                  className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                    darkReaderEnabled
                      ? "bg-[#181310] border-white/10"
                      : "bg-white border-black/10"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold">
                      {item.label}
                    </div>
                    <div className="text-[12px] opacity-65 font-mono">
                      {item.fileName} · {item.sizeLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      startDownload({
                        fileName: item.fileName,
                        url: `anka://demo-docs/${item.fileName}`,
                        content: item.content,
                        mimeType: item.mimeType,
                      });
                      setDownloadsPopover(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    İndir
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EXTERNAL URL (Native Chromium <webview> in Electron EXE, sandboxed iframe in web preview) */}
        {isExternal &&
          (isElectron ? (
            React.createElement("webview", {
              key: `${activeTab.id}-${reloadKey}`,
              src: activeTab.url,
              className: "w-full h-full border-none bg-white",
            })
          ) : isBlockedFrameHost ? (
            <div className="max-w-xl mx-auto p-8 text-center space-y-4">
              <Globe className="w-10 h-10 text-[#FF9A3C] mx-auto" />
              <h2 className="text-[18px] font-semibold">{activeTab.title}</h2>
              <p className="text-[13px] opacity-75 leading-relaxed">
                Bu site web önizleme çerçevesinde görüntülenmeye izin vermiyor.
                Yeni sekmede açabilir veya tam yerel Chromium deneyimi için
                Electron (.exe) sürümünü kullanabilirsiniz.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <a
                  href={activeTab.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#FF6B1A] text-white text-[13px] font-medium flex items-center gap-1.5"
                >
                  Yeni Sekmede Aç
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => navigate("anka://chromium")}
                  className="px-4 py-2 rounded-lg border border-current/20 text-[13px]"
                >
                  Chromium Bilgisi
                </button>
              </div>
            </div>
          ) : (
            <iframe
              key={`${activeTab.id}-${reloadKey}`}
              title={activeTab.title}
              src={activeTab.url}
              className="w-full h-full border-none bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms"
            />
          ))}
      </div>
    </div>
  );
}
