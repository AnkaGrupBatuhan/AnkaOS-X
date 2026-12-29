import React, { useEffect, useMemo, useState } from "react";
import {
  FilePlus2,
  Play,
  Rocket,
  Save,
  Sparkles,
  Terminal as TerminalIcon,
  X,
} from "lucide-react";
import { FileNodeIcon } from "../components/AppIcons";
import { useOs } from "../os/OsContext";
import { CustomAppDefinition, WindowState } from "../os/types";
import { getNodePath, resolveNodeByPath } from "../os/vfsUtils";
import { TerminalConsole } from "./TerminalApp";

export function CodeStudioApp({ win }: { win: WindowState }) {
  const {
    nodes,
    writeFile,
    runHtmlInWindow,
    publishCustomApp,
    executeCommand,
    openApp,
    notify,
  } = useOs();

  const allFiles = useMemo(
    () =>
      nodes
        .filter((n) => n.type === "file" && !n.trashed)
        .filter((n) => !n.content?.startsWith("data:image/"))
        .map((n) => ({ node: n, path: getNodePath(nodes, n.id) }))
        .sort((a, b) => a.path.localeCompare(b.path, "tr")),
    [nodes]
  );

  const [openTabs, setOpenTabs] = useState<string[]>(() => {
    const requested = win.payload?.filePath;
    if (requested) return [requested];
    return ["/projeler/merhaba.html", "/projeler/sistem-bilgi.js"];
  });

  const [activePath, setActivePath] = useState<string>(
    win.payload?.filePath || "/projeler/merhaba.html"
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState("/projeler/yeni-uygulama.html");
  const [publishModal, setPublishModal] = useState(false);
  const [pubName, setPubName] = useState("Benim Uygulamam");
  const [pubDesc, setPubDesc] = useState("AnkaCode Stüdyo ile yazıldı.");
  const [pubCategory, setPubCategory] =
    useState<CustomAppDefinition["category"]>("Kullanıcı");

  // React to payload filePath updates from other apps (e.g. Explorer / AnkaAI)
  useEffect(() => {
    if (win.payload?.filePath) {
      const target = win.payload.filePath;
      setOpenTabs((prev) => (prev.includes(target) ? prev : [...prev, target]));
      setActivePath(target);
      if (typeof win.payload.code === "string") {
        setDrafts((prev) => ({ ...prev, [target]: win.payload!.code! }));
      }
    }
  }, [win.payload?.filePath, win.payload?.code]);

  const activeNode = useMemo(
    () => resolveNodeByPath(nodes, activePath),
    [nodes, activePath]
  );

  const currentCode =
    drafts[activePath] !== undefined ? drafts[activePath] : activeNode?.content ?? "";
  const isDirty =
    drafts[activePath] !== undefined &&
    drafts[activePath] !== (activeNode?.content ?? "");

  const handleSave = () => {
    writeFile(activePath, currentCode);
    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[activePath];
      return copy;
    });
    notify(`${activePath} kaydedildi.`, "AnkaCode Stüdyo", "success");
  };

  const handleRun = async () => {
    writeFile(activePath, currentCode);
    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[activePath];
      return copy;
    });

    const lower = activePath.toLowerCase();
    if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".anka")) {
      const name = activePath.split("/").pop() || "Anka Uygulama";
      runHtmlInWindow(name, currentCode, activePath);
      notify(`${name} doğrudan AnkaOS X içinde çalıştırıldı.`, "AnkaCode Stüdyo", "success");
      return;
    }

    setTerminalOpen(true);
    if (lower.endsWith(".js") || lower.endsWith(".mjs")) {
      await executeCommand(`run "${activePath}"`);
    } else {
      await executeCommand(`cat "${activePath}"`);
    }
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFileName.trim();
    if (!cleaned) return;
    const path = cleaned.startsWith("/") ? cleaned : `/projeler/${cleaned}`;
    const starter = path.endsWith(".html")
      ? `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #110F0E; color: #F5EFEA; font-family: system-ui, sans-serif; }
  .card { padding: 28px; border-radius: 16px; background: #1B1614; border: 1px solid rgba(255,107,26,0.45); text-align: center; }
  button { background: #FF6B1A; color: #fff; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <div class="card">
    <h2>Yeni AnkaOS X Uygulaması</h2>
    <p>AnkaCode Stüdyo ile canlı olarak geliştirildi.</p>
    <button onclick="window.AnkaOS?.notify('Merhaba AnkaOS X!')">Bildirim Testi</button>
  </div>
</body>
</html>`
      : path.endsWith(".js")
      ? `console.log("Anka Terminal üzerinde çalışıyor!");\n`
      : "";

    writeFile(path, starter);
    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
    setActivePath(path);
    setNewFileModal(false);
    notify(`${path} oluşturuldu.`, "AnkaCode Stüdyo", "success");
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubName.trim()) return;
    writeFile(activePath, currentCode);
    const wrappedCode =
      activePath.toLowerCase().endsWith(".js")
        ? `<!doctype html><html lang="tr"><body style="background:#110F0E;color:#F5EFEA;font-family:monospace;padding:16px;"><pre id="out"></pre><script>const out=document.getElementById("out");const console={log:(...a)=>{out.textContent+=a.join(" ")+"\\n";},error:(...a)=>{out.textContent+="[HATA] "+a.join(" ")+"\\n";}};${currentCode}</script></body></html>`
        : currentCode;

    publishCustomApp({
      name: pubName,
      shortDesc: pubDesc,
      category: pubCategory,
      code: wrappedCode,
      sourcePath: activePath.endsWith(".html") ? activePath : undefined,
      iconKey: "rocket",
    });
    setPublishModal(false);
  };

  const lineCount = Math.max(1, currentCode.split("\n").length);

  return (
    <div className="w-full h-full flex flex-col bg-[#0F0C0B] text-[#F5EFEA] relative">
      {/* Top Toolbar */}
      <div className="h-11 px-3 border-b border-white/8 bg-[#171210] flex items-center justify-between gap-2 shrink-0 overflow-x-auto anka-scroll">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNewFileName("/projeler/yeni-uygulama.html");
              setNewFileModal(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#231C18] hover:bg-[#2F2520] text-[12px] flex items-center gap-1.5 whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-[#FF9A3C]" />
            Yeni Dosya
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-2.5 py-1.5 rounded-lg bg-[#231C18] hover:bg-[#2F2520] text-[12px] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#FF9A3C]" />
            Kaydet{isDirty ? " *" : ""}
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FF6B1A] to-[#D9450B] hover:brightness-110 text-white text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Çalıştır
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const base = (activePath.split("/").pop() || "uygulama")
                .replace(/\.(html|js|css|txt)$/i, "");
              setPubName(base.charAt(0).toUpperCase() + base.slice(1));
              setPublishModal(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#2A1D15] border border-[#FF6B1A]/40 text-[#FFB06A] hover:bg-[#3A271B] text-[12px] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Rocket className="w-3.5 h-3.5" />
            Mağaza'ya Yayınla
          </button>
          <button
            type="button"
            onClick={() =>
              openApp("ai", {
                payload: {
                  initialPrompt: `Şu AnkaOS X kodumu iyileştir veya açıkla (${activePath}):\n\`\`\`\n${currentCode.slice(0, 2200)}\n\`\`\``,
                },
              })
            }
            className="px-2.5 py-1.5 rounded-lg bg-[#231C18] hover:bg-[#2F2520] text-[12px] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF9A3C]" />
            AnkaAI
          </button>
          <button
            type="button"
            onClick={() => setTerminalOpen((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 whitespace-nowrap ${
              terminalOpen ? "bg-[#FF6B1A]/20 text-[#FFB06A]" : "bg-[#231C18] text-[#CBBFB4]"
            }`}
          >
            <TerminalIcon className="w-3.5 h-3.5" />
            Terminal
          </button>
        </div>
      </div>

      {/* Main Split: Explorer + Editor + Terminal */}
      <div className="flex-1 min-h-0 flex">
        {/* File Tree */}
        <aside className="w-52 shrink-0 border-r border-white/8 bg-[#13100E] flex flex-col overflow-hidden">
          <div className="px-3 py-2 text-[11px] font-semibold text-[#9E8B7C] border-b border-white/6">
            Dosya Sistemi
          </div>
          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 anka-scroll">
            {allFiles.map(({ node, path }) => {
              const active = path === activePath;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
                    setActivePath(path);
                  }}
                  title={path}
                  className={`w-full px-2 py-1.5 rounded-md flex items-center gap-2 text-left text-[12px] transition-colors ${
                    active
                      ? "bg-[#FF6B1A]/20 text-[#FFB06A]"
                      : "text-[#D4C5B9] hover:bg-white/6"
                  }`}
                >
                  <FileNodeIcon node={node} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate flex-1">{node.name}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Editor & Bottom Terminal */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Open Tabs */}
          <div className="h-9 bg-[#14100E] border-b border-white/8 flex items-center overflow-x-auto anka-scroll shrink-0">
            {openTabs.map((tabPath) => {
              const label = tabPath.split("/").pop() || tabPath;
              const active = tabPath === activePath;
              return (
                <div
                  key={tabPath}
                  onClick={() => setActivePath(tabPath)}
                  className={`h-full px-3 flex items-center gap-2 border-r border-white/6 text-[12px] cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#0F0C0B] text-[#FFB06A] border-b-2 border-b-[#FF6B1A]"
                      : "text-[#9E8B7C] hover:bg-white/5"
                  }`}
                >
                  <span>{label}</span>
                  {openTabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = openTabs.filter((t) => t !== tabPath);
                        setOpenTabs(next);
                        if (active) setActivePath(next[0]);
                      }}
                      className="hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Code Editor Area */}
          <div className="flex-1 min-h-0 flex overflow-hidden bg-[#0E0B0A]">
            {/* Line Numbers */}
            <div className="w-11 py-3 pr-2 text-right font-mono text-[12px] leading-[1.6] text-[#66564A] bg-[#110E0D] border-r border-white/6 select-none overflow-hidden tabular-nums shrink-0">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={currentCode}
              spellCheck={false}
              onChange={(e) =>
                setDrafts((prev) => ({ ...prev, [activePath]: e.target.value }))
              }
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                  e.preventDefault();
                  handleSave();
                } else if (e.key === "Tab") {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const next =
                    currentCode.slice(0, start) + "  " + currentCode.slice(end);
                  setDrafts((prev) => ({ ...prev, [activePath]: next }));
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + 2;
                  });
                }
              }}
              className="flex-1 min-w-0 p-3 bg-transparent text-[#F7ECE2] font-mono text-[13px] leading-[1.6] resize-none focus:outline-none anka-scroll whitespace-pre"
            />
          </div>

          {/* Integrated Anka Terminal Drawer */}
          {terminalOpen && (
            <div className="h-[190px] shrink-0 border-t border-[#FF6B1A]/30">
              <TerminalConsole compact />
            </div>
          )}
        </div>
      </div>

      {/* New File Modal */}
      {newFileModal && (
        <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-30 p-4">
          <form
            onSubmit={handleCreateFile}
            className="w-full max-w-sm rounded-xl bg-[#191412] border border-[#FF6B1A]/45 p-4 space-y-3"
          >
            <h3 className="text-[15px] font-semibold text-white">Yeni Dosya Oluştur</h3>
            <input
              type="text"
              autoFocus
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="/projeler/uygulama.html"
              className="w-full px-3 py-2 rounded-lg bg-[#0E0B0A] border border-white/15 text-[13px] text-white focus:border-[#FF6B1A] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFileModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white/8 text-[12px]"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-semibold"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Publish to Anka Store Modal */}
      {publishModal && (
        <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-30 p-4">
          <form
            onSubmit={handlePublish}
            className="w-full max-w-md rounded-xl bg-[#191412] border border-[#FF6B1A]/50 p-5 space-y-3.5"
          >
            <h3 className="text-[16px] font-semibold font-display text-white">
              Anka Mağaza'ya Yayınla
            </h3>
            <p className="text-[12px] text-[#B3A192]">
              Bu kod paketlenip Anka Mağaza, Başlat Menüsü ve Masaüstü'ne entegre edilir.
            </p>
            <label className="block space-y-1 text-[12px] text-[#D2C3B7]">
              <span>Uygulama Adı</span>
              <input
                type="text"
                required
                value={pubName}
                onChange={(e) => setPubName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0E0B0A] border border-white/15 text-[13px] text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[#D2C3B7]">
              <span>Kısa Açıklama</span>
              <input
                type="text"
                value={pubDesc}
                onChange={(e) => setPubDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0E0B0A] border border-white/15 text-[13px] text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[#D2C3B7]">
              <span>Kategori</span>
              <select
                value={pubCategory}
                onChange={(e) =>
                  setPubCategory(e.target.value as CustomAppDefinition["category"])
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0E0B0A] border border-white/15 text-[13px] text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                <option value="Kullanıcı">Kullanıcı</option>
                <option value="Araçlar">Araçlar</option>
                <option value="Üretkenlik">Üretkenlik</option>
                <option value="Geliştirici">Geliştirici</option>
                <option value="Medya">Medya</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPublishModal(false)}
                className="px-3.5 py-2 rounded-lg bg-white/8 text-[12px]"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#FF6B1A] to-[#D9450B] text-white text-[12px] font-semibold"
              >
                Yayınla ve Kur
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
