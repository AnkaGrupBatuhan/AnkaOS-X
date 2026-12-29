import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Code2,
  Copy,
  Download,
  FilePlus2,
  FolderPlus,
  Grid,
  Home,
  Image as ImageIcon,
  List,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { FileNodeIcon } from "../components/AppIcons";
import { useOs } from "../os/OsContext";
import { VfsNode, WindowState } from "../os/types";
import {
  formatBytes,
  getChildren,
  getNodePath,
  getParentPath,
  normalizePath,
  resolveNodeByPath,
} from "../os/vfsUtils";

const SIDEBAR_LOCATIONS = [
  { label: "Ana Dizin", path: "/" },
  { label: "Masaüstü", path: "/masaüstü" },
  { label: "Belgeler", path: "/belgeler" },
  { label: "Projeler", path: "/projeler" },
  { label: "Resimler", path: "/resimler" },
  { label: "İndirilenler", path: "/indirilenler" },
  { label: "Uygulamalar", path: "/sistem/uygulamalar" },
  { label: "Çöp Kutusu", path: "/çöp" },
];

export function FileExplorerApp({ win }: { win: WindowState }) {
  const {
    nodes,
    createFolder,
    writeFile,
    renameNode,
    deleteNode,
    restoreNode,
    emptyTrash,
    copyNode,
    moveNode,
    openNode,
    openApp,
    updateSettings,
    notify,
  } = useOs();

  const initialPath = normalizePath(win.payload?.folderPath || "/");
  const [history, setHistory] = useState<string[]>([initialPath]);
  const [histIdx, setHistIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<{ mode: "copy" | "cut"; nodeId: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [newItemMode, setNewItemMode] = useState<"folder" | "file" | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentPath = history[histIdx] ?? "/";
  const currentFolder = useMemo(
    () => resolveNodeByPath(nodes, currentPath),
    [nodes, currentPath]
  );

  const isTrashView = currentPath === "/çöp";

  const items = useMemo(() => {
    let list: VfsNode[] = [];
    if (isTrashView) {
      list = nodes.filter((n) => n.trashed);
    } else if (currentFolder) {
      list = getChildren(nodes, currentFolder.id);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((n) => n.name.toLowerCase().includes(q));
    }
    return list;
  }, [currentFolder, isTrashView, nodes, search]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId]
  );

  const navigate = (nextPath: string) => {
    const norm = normalizePath(nextPath);
    if (norm === currentPath) return;
    const nextHist = [...history.slice(0, histIdx + 1), norm];
    setHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setSelectedId(null);
    setRenamingId(null);
    setNewItemMode(null);
  };

  const canGoBack = histIdx > 0;
  const canGoForward = histIdx < history.length - 1;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newItemName.trim();
    if (!clean) {
      setNewItemMode(null);
      return;
    }
    if (newItemMode === "folder") {
      createFolder(currentPath, clean);
      notify(`'${clean}' klasörü oluşturuldu.`, "Dosya Gezgini", "success");
    } else if (newItemMode === "file") {
      const targetPath = currentPath === "/" ? `/${clean}` : `${currentPath}/${clean}`;
      const template = clean.endsWith(".html")
        ? `<!doctype html>\n<html lang="tr">\n<body style="background:#12100F;color:#F5EFEA;font-family:sans-serif;padding:24px;">\n  <h1>${clean}</h1>\n</body>\n</html>`
        : "";
      writeFile(targetPath, template);
      notify(`'${clean}' dosyası oluşturuldu.`, "Dosya Gezgini", "success");
    }
    setNewItemName("");
    setNewItemMode(null);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renamingId && renameText.trim()) {
      const ok = renameNode(renamingId, renameText.trim());
      if (!ok) {
        notify("Aynı isimde bir öğe zaten var veya yeniden adlandırılamıyor.", "Uyarı", "warning");
      }
    }
    setRenamingId(null);
  };

  const handlePaste = () => {
    if (!clipboard || isTrashView) return;
    if (clipboard.mode === "copy") {
      copyNode(clipboard.nodeId, currentPath);
      notify("Dosya kopyalandı.", "Dosya Gezgini", "success");
    } else {
      moveNode(clipboard.nodeId, currentPath);
      setClipboard(null);
      notify("Öğe taşındı.", "Dosya Gezgini", "success");
    }
  };

  const handleUploadRealFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    const isImage = file.type.startsWith("image/");
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const target = currentPath === "/" ? `/${file.name}` : `${currentPath}/${file.name}`;
      writeFile(target, content, file.type || undefined);
      notify(`${file.name} sisteme yüklendi.`, "Dosya Gezgini", "success");
    };
    if (isImage) reader.readAsDataURL(file);
    else reader.readAsText(file);
    e.target.value = "";
  };

  const handleDownloadToHost = (node: VfsNode) => {
    if (node.type !== "file") return;
    const content = node.content ?? "";
    const a = document.createElement("a");
    if (content.startsWith("data:image/")) {
      a.href = content;
    } else {
      const blob = new Blob([content], { type: node.mimeType || "text/plain" });
      a.href = URL.createObjectURL(blob);
    }
    a.download = node.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const breadcrumbs = useMemo(() => {
    const segs = currentPath.split("/").filter(Boolean);
    const out = [{ label: "Anka Disk", path: "/" }];
    let acc = "";
    for (const seg of segs) {
      acc += `/${seg}`;
      out.push({ label: seg, path: acc });
    }
    return out;
  }, [currentPath]);

  return (
    <div className="w-full h-full flex bg-[#120F0E] text-[#F5EFEA]">
      {/* Left Navigation Sidebar */}
      <aside className="w-48 shrink-0 border-r border-white/8 bg-[#161210] p-2.5 flex flex-col gap-1 overflow-y-auto anka-scroll">
        <div className="text-[11px] font-semibold text-[#9E8B7C] px-2 py-1">
          Hızlı Erişim
        </div>
        {SIDEBAR_LOCATIONS.map((loc) => {
          const active = currentPath === loc.path;
          return (
            <button
              key={loc.path}
              type="button"
              onClick={() => navigate(loc.path)}
              className={`px-2.5 py-2 rounded-lg text-left text-[13px] transition-colors flex items-center justify-between ${
                active
                  ? "bg-[#FF6B1A]/20 text-[#FFB06A] font-medium"
                  : "text-[#D4C6BA] hover:bg-white/6"
              }`}
            >
              <span className="truncate">{loc.label}</span>
              {loc.path === "/çöp" && nodes.some((n) => n.trashed) && (
                <span className="text-[11px] font-mono text-[#FF9A3C] tabular-nums">
                  {nodes.filter((n) => n.trashed).length}
                </span>
              )}
            </button>
          );
        })}

        <div className="mt-auto pt-3 border-t border-white/8 px-2 text-[11px] text-[#8E7C6E] tabular-nums">
          {nodes.filter((n) => n.type === "file" && !n.trashed).length} dosya ·{" "}
          {nodes.filter((n) => n.type === "folder" && !n.trashed).length} klasör
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Nav & Breadcrumb Bar */}
        <div className="h-11 px-3 border-b border-white/8 bg-[#15110F] flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={() => canGoBack && setHistIdx(histIdx - 1)}
              title="Geri"
              className="p-1.5 rounded-md text-[#CBBFB4] hover:bg-white/8 disabled:opacity-30"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canGoForward}
              onClick={() => canGoForward && setHistIdx(histIdx + 1)}
              title="İleri"
              className="p-1.5 rounded-md text-[#CBBFB4] hover:bg-white/8 disabled:opacity-30"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPath === "/"}
              onClick={() => navigate(getParentPath(currentPath))}
              title="Üst Klasör"
              className="p-1.5 rounded-md text-[#CBBFB4] hover:bg-white/8 disabled:opacity-30"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              title="Ana Dizin"
              className="p-1.5 rounded-md text-[#CBBFB4] hover:bg-white/8"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E0B0A] border border-white/10 overflow-x-auto anka-scroll text-[12px]">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={b.path}>
                {i > 0 && <span className="text-[#6F5E52]">/</span>}
                <button
                  type="button"
                  onClick={() => navigate(b.path)}
                  className="whitespace-nowrap shrink-0 text-[#E6D9CE] hover:text-[#FF9A3C] transition-colors"
                >
                  {b.label}
                </button>
              </React.Fragment>
            ))}
          </div>

          <div className="relative w-44 shrink-0 hidden sm:block">
            <Search className="w-3.5 h-3.5 text-[#8E7C6E] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Klasörde ara..."
              className="w-full pl-8 pr-2.5 py-1 rounded-lg bg-[#0E0B0A] border border-white/10 text-[12px] text-white placeholder-[#7C6B5E] focus:border-[#FF6B1A] focus:outline-none"
            />
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="px-3 py-2 border-b border-white/8 bg-[#120F0E] flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {!isTrashView ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setNewItemMode("folder");
                    setNewItemName("Yeni Klasör");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1F1A17] hover:bg-[#2B221D] text-[12px] flex items-center gap-1.5 transition-colors"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#FF9A3C]" />
                  Klasör
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewItemMode("file");
                    setNewItemName("yeni-dosya.txt");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1F1A17] hover:bg-[#2B221D] text-[12px] flex items-center gap-1.5 transition-colors"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-[#FF9A3C]" />
                  Dosya
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1F1A17] hover:bg-[#2B221D] text-[12px] flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-[#FF9A3C]" />
                  Yükle
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleUploadRealFile}
                />
                {clipboard && (
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FF6B1A]/20 text-[#FFB06A] text-[12px] border border-[#FF6B1A]/35"
                  >
                    Yapıştır
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => {
                  emptyTrash();
                  setSelectedId(null);
                  notify("Çöp kutusu boşaltıldı.", "Dosya Gezgini");
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-300 border border-red-500/35 text-[12px] disabled:opacity-40"
              >
                Çöp Kutusunu Boşalt
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Simge Görünümü"
              className={`p-1.5 rounded-md ${
                viewMode === "grid" ? "bg-[#FF6B1A]/25 text-[#FFB06A]" : "text-[#9E8B7C] hover:bg-white/6"
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Liste Görünümü"
              className={`p-1.5 rounded-md ${
                viewMode === "list" ? "bg-[#FF6B1A]/25 text-[#FFB06A]" : "text-[#9E8B7C] hover:bg-white/6"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline New Item Form */}
        {newItemMode && (
          <form
            onSubmit={handleCreateSubmit}
            className="px-3 py-2 bg-[#1D1612] border-b border-[#FF6B1A]/30 flex items-center gap-2 shrink-0"
          >
            <span className="text-[12px] text-[#FF9A3C] shrink-0">
              {newItemMode === "folder" ? "Yeni Klasör:" : "Yeni Dosya:"}
            </span>
            <input
              type="text"
              autoFocus
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="flex-1 px-2.5 py-1 rounded bg-[#0E0B0A] border border-[#FF6B1A]/50 text-[12px] text-white focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1 rounded bg-[#FF6B1A] text-white text-[12px] font-medium"
            >
              Oluştur
            </button>
            <button
              type="button"
              onClick={() => setNewItemMode(null)}
              className="px-2.5 py-1 rounded bg-white/8 text-[12px]"
            >
              İptal
            </button>
          </form>
        )}

        {/* File Viewport */}
        <div
          className="flex-1 overflow-y-auto p-3 anka-scroll"
          onClick={() => setSelectedId(null)}
        >
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#948274] gap-2">
              <p className="text-[14px]">
                {isTrashView ? "Çöp kutusu boş." : "Bu klasör boş."}
              </p>
              {!isTrashView && (
                <button
                  type="button"
                  onClick={() => {
                    setNewItemMode("file");
                    setNewItemName("not.txt");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-medium"
                >
                  İlk Dosyayı Oluştur
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {items.map((node) => {
                const selected = selectedId === node.id;
                const isRenaming = renamingId === node.id;
                return (
                  <div
                    key={node.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (node.trashed) return;
                      if (node.type === "folder") navigate(getNodePath(nodes, node.id));
                      else openNode(node);
                    }}
                    className={`p-3 rounded-xl border text-center cursor-pointer transition-colors flex flex-col items-center gap-2 ${
                      selected
                        ? "bg-[#FF6B1A]/18 border-[#FF6B1A]/55"
                        : "bg-[#181412]/70 border-white/6 hover:bg-[#221B17]"
                    }`}
                  >
                    {node.type === "file" &&
                    node.content?.startsWith("data:image/") ? (
                      <img
                        src={node.content}
                        alt={node.name}
                        className="w-12 h-12 rounded-lg object-cover border border-white/10"
                      />
                    ) : (
                      <FileNodeIcon node={node} className="w-10 h-10" />
                    )}
                    {isRenaming ? (
                      <form onSubmit={handleRenameSubmit} onClick={(e) => e.stopPropagation()} className="w-full">
                        <input
                          type="text"
                          autoFocus
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          onBlur={handleRenameSubmit}
                          className="w-full px-1.5 py-0.5 text-[12px] text-center bg-[#0C0A09] border border-[#FF6B1A] rounded text-white focus:outline-none"
                        />
                      </form>
                    ) : (
                      <div className="w-full">
                        <div className="text-[12px] text-[#F5EFEA] truncate">{node.name}</div>
                        <div className="text-[11px] text-[#8E7D70] tabular-nums">
                          {node.type === "folder" ? "Klasör" : formatBytes(node.size)}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-white/6">
              {items.map((node) => {
                const selected = selectedId === node.id;
                return (
                  <div
                    key={node.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (node.trashed) return;
                      if (node.type === "folder") navigate(getNodePath(nodes, node.id));
                      else openNode(node);
                    }}
                    className={`h-10 px-2.5 rounded-lg flex items-center justify-between gap-3 cursor-pointer ${
                      selected ? "bg-[#FF6B1A]/18" : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileNodeIcon node={node} className="w-4 h-4 shrink-0" />
                      <span className="text-[13px] truncate">{node.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[12px] text-[#9A887B] shrink-0 tabular-nums font-mono">
                      <span>{node.type === "folder" ? "Klasör" : formatBytes(node.size)}</span>
                      <span className="hidden md:inline">
                        {new Date(node.updatedAt).toLocaleDateString("tr-TR")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Item Action Bar */}
        {selectedNode && (
          <div className="px-3 py-2 border-t border-white/8 bg-[#161210] flex items-center justify-between gap-2 flex-wrap shrink-0">
            <div className="text-[12px] text-[#D8CBC0] truncate">
              <span className="font-medium text-white">{selectedNode.name}</span> ·{" "}
              {selectedNode.type === "folder" ? "Klasör" : formatBytes(selectedNode.size)}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {selectedNode.trashed ? (
                <>
                  <button
                    type="button"
                    onClick={() => restoreNode(selectedNode.id)}
                    className="px-2.5 py-1 rounded bg-[#FF6B1A] text-white text-[12px] flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Geri Yükle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteNode(selectedNode.id, true);
                      setSelectedId(null);
                    }}
                    className="px-2.5 py-1 rounded bg-red-600/25 text-red-300 text-[12px]"
                  >
                    Kalıcı Sil
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      selectedNode.type === "folder"
                        ? navigate(getNodePath(nodes, selectedNode.id))
                        : openNode(selectedNode)
                    }
                    className="px-2.5 py-1 rounded bg-[#FF6B1A] text-white text-[12px] flex items-center gap-1"
                  >
                    <Play className="w-3 h-3" />
                    Aç
                  </button>
                  {selectedNode.type === "file" && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          openApp("code", {
                            payload: { filePath: getNodePath(nodes, selectedNode.id) },
                          })
                        }
                        className="px-2.5 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px] flex items-center gap-1"
                      >
                        <Code2 className="w-3.5 h-3.5 text-[#FF9A3C]" />
                        Kodla
                      </button>
                      {selectedNode.content?.startsWith("data:image/") && (
                        <button
                          type="button"
                          onClick={() => {
                            updateSettings({ wallpaperId: "ember" });
                            notify(
                              "Görsel önizleyicide 'İndir' ile kaydedebilirsiniz.",
                              "Resimler"
                            );
                            openNode(selectedNode);
                          }}
                          className="px-2.5 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px] flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-[#FF9A3C]" />
                          Görüntüle
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadToHost(selectedNode)}
                        className="px-2 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px]"
                        title="Bilgisayara İndir"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setClipboard({ mode: "copy", nodeId: selectedNode.id });
                          notify("Kopyalandı.", "Dosya Gezgini");
                        }}
                        className="px-2 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px]"
                        title="Kopyala"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setClipboard({ mode: "cut", nodeId: selectedNode.id });
                      notify("Taşımak için kesildi.", "Dosya Gezgini");
                    }}
                    className="px-2 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px]"
                    title="Kes"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(selectedNode.id);
                      setRenameText(selectedNode.name);
                    }}
                    className="px-2.5 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px]"
                  >
                    Adlandır
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteNode(selectedNode.id, false);
                      setSelectedId(null);
                    }}
                    className="px-2 py-1 rounded bg-red-600/20 hover:bg-red-600/35 text-red-300 text-[12px]"
                    title="Çöp Kutusuna Taşı"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
