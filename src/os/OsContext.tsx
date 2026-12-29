import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BUILTIN_STORE_APPS,
  createSeedVfs,
  DEFAULT_EXTENSIONS,
  DEFAULT_SETTINGS,
  INITIAL_INSTALLED_STORE_IDS,
  WALLPAPERS,
} from "./seedData";
import { askAnkaAiOnce } from "./aiClient";
import {
  BrowserExtension,
  BuiltinAppId,
  CustomAppDefinition,
  DownloadItem,
  OsSettings,
  OsToast,
  TerminalEntry,
  VfsNode,
  WindowState,
} from "./types";
import {
  detectMimeType,
  formatBytes,
  getBaseName,
  getChildren,
  getNodePath,
  getParentPath,
  makeUniqueName,
  normalizePath,
  resolveNodeByPath,
} from "./vfsUtils";

const STORAGE_KEYS = {
  vfs: "anka_os_vfs_v1",
  settings: "anka_os_settings_v1",
  customApps: "anka_os_custom_apps_v1",
  installedIds: "anka_os_installed_ids_v1",
  extensions: "anka_os_extensions_v1",
  downloads: "anka_os_downloads_v1",
};

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const BUILTIN_APP_META: Record<
  BuiltinAppId,
  { title: string; defaultWidth: number; defaultHeight: number }
> = {
  browser: { title: "Anka Tarayıcı", defaultWidth: 1020, defaultHeight: 650 },
  explorer: { title: "Dosya Gezgini", defaultWidth: 920, defaultHeight: 590 },
  code: { title: "AnkaCode Stüdyo", defaultWidth: 1060, defaultHeight: 680 },
  terminal: { title: "Anka Terminal", defaultWidth: 780, defaultHeight: 490 },
  store: { title: "Anka Mağaza", defaultWidth: 940, defaultHeight: 620 },
  paint: { title: "Anka Paint", defaultWidth: 940, defaultHeight: 620 },
  ai: { title: "AnkaAI", defaultWidth: 520, defaultHeight: 640 },
  packager: { title: "Electron EXE Paketleyici", defaultWidth: 840, defaultHeight: 580 },
  settings: { title: "Ayarlar", defaultWidth: 760, defaultHeight: 520 },
  imageviewer: { title: "Görsel Görüntüleyici", defaultWidth: 720, defaultHeight: 520 },
  runner: { title: "Anka Uygulama", defaultWidth: 560, defaultHeight: 520 },
};

interface OsContextValue {
  // VFS
  nodes: VfsNode[];
  ensureFolder: (fullPath: string) => VfsNode;
  writeFile: (fullPath: string, content: string, mimeType?: string) => VfsNode;
  createFolder: (parentPath: string, name: string) => VfsNode | null;
  renameNode: (nodeId: string, newName: string) => boolean;
  deleteNode: (nodeId: string, permanent?: boolean) => void;
  restoreNode: (nodeId: string) => void;
  emptyTrash: () => void;
  moveNode: (nodeId: string, targetFolderPath: string) => boolean;
  copyNode: (nodeId: string, targetFolderPath: string) => boolean;
  getNodeByPath: (pathStr: string) => VfsNode | null;

  // Windows
  windows: WindowState[];
  activeWindowId: string | null;
  openApp: (
    appId: BuiltinAppId,
    options?: { title?: string; payload?: WindowState["payload"]; width?: number; height?: number }
  ) => string;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  updateWindowBounds: (id: string, bounds: Partial<Pick<WindowState, "x" | "y" | "width" | "height">>) => void;
  runHtmlInWindow: (title: string, code: string, sourcePath?: string) => void;
  openCustomApp: (app: CustomAppDefinition) => void;
  openNode: (node: VfsNode) => void;

  // Store & Custom Apps
  allStoreApps: CustomAppDefinition[];
  installedAppIds: string[];
  installStoreApp: (appId: string) => void;
  uninstallStoreApp: (appId: string) => void;
  deleteStoreApp: (appId: string) => void;
  publishCustomApp: (params: {
    name: string;
    shortDesc: string;
    category: CustomAppDefinition["category"];
    code: string;
    sourcePath?: string;
    iconKey?: CustomAppDefinition["iconKey"];
  }) => CustomAppDefinition;

  // Shared Terminal
  terminalLines: TerminalEntry[];
  terminalCwd: string;
  terminalHistory: string[];
  terminalBusy: boolean;
  executeCommand: (rawCmd: string) => Promise<void>;
  clearTerminal: () => void;
  appendTerminalLine: (type: TerminalEntry["type"], text: string) => void;

  // Browser Extensions & Downloads
  extensions: BrowserExtension[];
  toggleExtension: (id: string) => void;
  togglePinExtension: (id: string) => void;
  downloads: DownloadItem[];
  startDownload: (params: {
    fileName: string;
    url: string;
    content: string;
    mimeType?: string;
  }) => DownloadItem;
  clearDownloads: () => void;

  // Settings & Wallpaper
  settings: OsSettings;
  updateSettings: (partial: Partial<OsSettings>) => void;
  currentWallpaperSrc: string;

  // UI Helpers
  startMenuOpen: boolean;
  setStartMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toasts: OsToast[];
  notify: (message: string, title?: string, tone?: OsToast["tone"]) => void;
  dismissToast: (id: string) => void;
  resetSystem: () => void;
  bootReplayKey: number;
  replayBootVideo: () => void;
}

const OsContext = createContext<OsContextValue | null>(null);

const WELCOME_TERMINAL: TerminalEntry[] = [
  {
    id: "boot-1",
    type: "success",
    text: "AnkaOS X Kabuğu hazır. Komut listesi için 'help' yazabilirsiniz.",
    timestamp: Date.now(),
  },
];

export function OsProvider({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = useState<VfsNode[]>(() =>
    safeLoad<VfsNode[]>(STORAGE_KEYS.vfs, createSeedVfs())
  );
  const [settings, setSettings] = useState<OsSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...safeLoad<Partial<OsSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [customApps, setCustomApps] = useState<CustomAppDefinition[]>(() =>
    safeLoad<CustomAppDefinition[]>(STORAGE_KEYS.customApps, [])
  );
  const [installedAppIds, setInstalledAppIds] = useState<string[]>(() =>
    safeLoad<string[]>(STORAGE_KEYS.installedIds, INITIAL_INSTALLED_STORE_IDS)
  );
  const [extensions, setExtensions] = useState<BrowserExtension[]>(() =>
    safeLoad<BrowserExtension[]>(STORAGE_KEYS.extensions, DEFAULT_EXTENSIONS).filter(
      (ext) => ext.id !== "anka-ai-summary"
    )
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>(() =>
    safeLoad<DownloadItem[]>(STORAGE_KEYS.downloads, [])
  );

  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const zCounterRef = useRef(20);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<OsToast[]>([]);
  const [bootReplayKey, setBootReplayKey] = useState(0);

  // Terminal state (shared across standalone Anka Terminal & AnkaCode Studio drawer)
  const [terminalLines, setTerminalLines] = useState<TerminalEntry[]>(WELCOME_TERMINAL);
  const [terminalCwd, setTerminalCwd] = useState<string>("/projeler");
  const [terminalHistory, setTerminalHistory] = useState<string[]>([]);
  const [terminalBusy, setTerminalBusy] = useState(false);

  // Refs for latest state inside iframe bridge & terminal
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const cwdRef = useRef(terminalCwd);
  cwdRef.current = terminalCwd;

  // Debounced localStorage persistence so rapid interactions never stall the UI
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.vfs, JSON.stringify(nodes));
      } catch {
        // ignore quota
      }
    }, 280);
    return () => window.clearTimeout(t);
  }, [nodes]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
      } catch {
        // ignore
      }
    }, 220);
    return () => window.clearTimeout(t);
  }, [settings]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(customApps));
      } catch {
        // ignore
      }
    }, 220);
    return () => window.clearTimeout(t);
  }, [customApps]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.installedIds, JSON.stringify(installedAppIds));
      } catch {
        // ignore
      }
    }, 220);
    return () => window.clearTimeout(t);
  }, [installedAppIds]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.extensions, JSON.stringify(extensions));
      } catch {
        // ignore
      }
    }, 220);
    return () => window.clearTimeout(t);
  }, [extensions]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.downloads, JSON.stringify(downloads.slice(0, 40)));
      } catch {
        // ignore
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [downloads]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, title = "AnkaOS X", tone: OsToast["tone"] = "default") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const appendTerminalLine = useCallback((type: TerminalEntry["type"], text: string) => {
    setTerminalLines((prev) => [
      ...prev.slice(-260),
      {
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        text,
        timestamp: Date.now(),
      },
    ]);
  }, []);

  // VFS operations
  const ensureFolder = useCallback((fullPath: string): VfsNode => {
    const norm = normalizePath(fullPath);
    const segments = norm.split("/").filter(Boolean);
    let createdNode: VfsNode | null = null;

    setNodes((prev) => {
      const next = [...prev];
      let parent = next.find((n) => n.parentId === null && n.type === "folder");
      if (!parent) return prev;
      for (const seg of segments) {
        let existing = next.find(
          (n) =>
            !n.trashed &&
            n.type === "folder" &&
            n.parentId === parent!.id &&
            n.name.toLowerCase() === seg.toLowerCase()
        );
        if (!existing) {
          existing = {
            id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: seg,
            type: "folder",
            parentId: parent.id,
            size: 0,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          next.push(existing);
        }
        parent = existing;
      }
      createdNode = parent;
      return next;
    });

    return (
      createdNode ??
      resolveNodeByPath(nodesRef.current, norm) ?? {
        id: "root",
        name: "/",
        type: "folder",
        parentId: null,
        size: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    );
  }, []);

  const writeFile = useCallback(
    (fullPath: string, content: string, mimeType?: string): VfsNode => {
      const norm = normalizePath(fullPath);
      const parentPath = getParentPath(norm);
      const fileName = getBaseName(norm);
      const resolvedMime = mimeType ?? detectMimeType(fileName);
      const byteSize = new Blob([content]).size;
      const now = Date.now();
      let resultNode: VfsNode | null = null;

      setNodes((prev) => {
        const next = [...prev];
        let parent = next.find((n) => n.parentId === null && n.type === "folder");
        if (!parent) return prev;

        const parentSegs = parentPath.split("/").filter(Boolean);
        for (const seg of parentSegs) {
          let folder = next.find(
            (n) =>
              !n.trashed &&
              n.type === "folder" &&
              n.parentId === parent!.id &&
              n.name.toLowerCase() === seg.toLowerCase()
          );
          if (!folder) {
            folder = {
              id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: seg,
              type: "folder",
              parentId: parent.id,
              size: 0,
              createdAt: now,
              updatedAt: now,
            };
            next.push(folder);
          }
          parent = folder;
        }

        const existingIdx = next.findIndex(
          (n) =>
            !n.trashed &&
            n.type === "file" &&
            n.parentId === parent!.id &&
            n.name.toLowerCase() === fileName.toLowerCase()
        );

        if (existingIdx >= 0) {
          const updated: VfsNode = {
            ...next[existingIdx],
            content,
            mimeType: resolvedMime,
            size: byteSize,
            updatedAt: now,
          };
          next[existingIdx] = updated;
          resultNode = updated;
        } else {
          const created: VfsNode = {
            id: `file-${now}-${Math.random().toString(36).slice(2, 7)}`,
            name: fileName,
            type: "file",
            parentId: parent.id,
            content,
            mimeType: resolvedMime,
            size: byteSize,
            createdAt: now,
            updatedAt: now,
          };
          next.push(created);
          resultNode = created;
        }
        return next;
      });

      return (
        resultNode ?? {
          id: `file-${now}`,
          name: fileName,
          type: "file",
          parentId: "root",
          content,
          mimeType: resolvedMime,
          size: byteSize,
          createdAt: now,
          updatedAt: now,
        }
      );
    },
    []
  );

  const createFolder = useCallback((parentPath: string, name: string): VfsNode | null => {
    const clean = name.trim().replace(/[\\/]/g, "");
    if (!clean) return null;
    let created: VfsNode | null = null;
    setNodes((prev) => {
      const parent = resolveNodeByPath(prev, parentPath);
      if (!parent || parent.type !== "folder") return prev;
      const finalName = makeUniqueName(prev, parent.id, clean);
      created = {
        id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: finalName,
        type: "folder",
        parentId: parent.id,
        size: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      return [...prev, created];
    });
    return created;
  }, []);

  const renameNode = useCallback((nodeId: string, newName: string): boolean => {
    const clean = newName.trim().replace(/[\\/]/g, "");
    if (!clean) return false;
    let ok = false;
    setNodes((prev) => {
      const target = prev.find((n) => n.id === nodeId);
      if (!target || target.parentId === null) return prev;
      const conflict = prev.some(
        (n) =>
          n.id !== nodeId &&
          !n.trashed &&
          n.parentId === target.parentId &&
          n.name.toLowerCase() === clean.toLowerCase()
      );
      if (conflict) return prev;
      ok = true;
      return prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              name: clean,
              mimeType: n.type === "file" ? detectMimeType(clean) : n.mimeType,
              updatedAt: Date.now(),
            }
          : n
      );
    });
    return ok;
  }, []);

  const deleteNode = useCallback((nodeId: string, permanent = false) => {
    setNodes((prev) => {
      const target = prev.find((n) => n.id === nodeId);
      if (!target || target.parentId === null) return prev;
      // Don't delete top-level system folders
      if (
        ["desktop", "documents", "pictures", "downloads", "projects", "system", "trash", "apps"].includes(
          target.id
        )
      ) {
        return prev;
      }

      if (permanent || target.trashed) {
        const toRemove = new Set<string>([nodeId]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const n of prev) {
            if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
              toRemove.add(n.id);
              changed = true;
            }
          }
        }
        return prev.filter((n) => !toRemove.has(n.id));
      }

      const trash = prev.find((n) => n.id === "trash");
      if (!trash) return prev;
      return prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              trashed: true,
              originalParentId: n.parentId,
              parentId: trash.id,
              updatedAt: Date.now(),
            }
          : n
      );
    });
  }, []);

  const restoreNode = useCallback((nodeId: string) => {
    setNodes((prev) => {
      const target = prev.find((n) => n.id === nodeId);
      if (!target || !target.trashed) return prev;
      const origParent =
        prev.find((n) => n.id === target.originalParentId && !n.trashed) ??
        prev.find((n) => n.id === "documents") ??
        prev.find((n) => n.id === "root");
      if (!origParent) return prev;
      return prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              trashed: false,
              parentId: origParent.id,
              name: makeUniqueName(prev, origParent.id, n.name),
              updatedAt: Date.now(),
            }
          : n
      );
    });
  }, []);

  const emptyTrash = useCallback(() => {
    setNodes((prev) => {
      const trash = prev.find((n) => n.id === "trash");
      if (!trash) return prev;
      const toRemove = new Set<string>();
      for (const n of prev) {
        if (n.parentId === trash.id || n.trashed) {
          toRemove.add(n.id);
        }
      }
      let changed = true;
      while (changed) {
        changed = false;
        for (const n of prev) {
          if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
            toRemove.add(n.id);
            changed = true;
          }
        }
      }
      return prev.filter((n) => !toRemove.has(n.id));
    });
  }, []);

  const moveNode = useCallback((nodeId: string, targetFolderPath: string): boolean => {
    let ok = false;
    setNodes((prev) => {
      const target = prev.find((n) => n.id === nodeId);
      const dest = resolveNodeByPath(prev, targetFolderPath);
      if (!target || !dest || dest.type !== "folder" || target.id === dest.id) return prev;
      if (["desktop", "documents", "pictures", "downloads", "projects", "system", "trash", "apps"].includes(target.id)) {
        return prev;
      }
      ok = true;
      return prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              trashed: dest.id === "trash",
              parentId: dest.id,
              name: makeUniqueName(prev, dest.id, n.name),
              updatedAt: Date.now(),
            }
          : n
      );
    });
    return ok;
  }, []);

  const copyNode = useCallback((nodeId: string, targetFolderPath: string): boolean => {
    let ok = false;
    setNodes((prev) => {
      const target = prev.find((n) => n.id === nodeId);
      const dest = resolveNodeByPath(prev, targetFolderPath);
      if (!target || !dest || dest.type !== "folder" || target.type !== "file") return prev;
      ok = true;
      const cloned: VfsNode = {
        ...target,
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        parentId: dest.id,
        name: makeUniqueName(prev, dest.id, target.name),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      return [...prev, cloned];
    });
    return ok;
  }, []);

  const getNodeByPath = useCallback(
    (pathStr: string) => resolveNodeByPath(nodes, pathStr),
    [nodes]
  );

  // Window management
  const openApp = useCallback(
    (
      appId: BuiltinAppId,
      options?: { title?: string; payload?: WindowState["payload"]; width?: number; height?: number }
    ): string => {
      setStartMenuOpen(false);
      const meta = BUILTIN_APP_META[appId];
      const dockWidth = 76;
      const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
      const vh = typeof window !== "undefined" ? window.innerHeight : 900;

      // Focus existing singleton apps unless it's runner/imageviewer/code with new file
      const isMulti = appId === "runner" || appId === "imageviewer";
      if (!isMulti) {
        const existing = windows.find((w) => w.appId === appId);
        if (existing && !options?.payload) {
          zCounterRef.current += 1;
          const nextZ = zCounterRef.current;
          setWindows((prev) =>
            prev.map((w) =>
              w.id === existing.id ? { ...w, minimized: false, zIndex: nextZ } : w
            )
          );
          setActiveWindowId(existing.id);
          return existing.id;
        }
        if (existing && options?.payload) {
          zCounterRef.current += 1;
          const nextZ = zCounterRef.current;
          setWindows((prev) =>
            prev.map((w) =>
              w.id === existing.id
                ? {
                    ...w,
                    title: options.title ?? w.title,
                    payload: { ...w.payload, ...options.payload },
                    minimized: false,
                    zIndex: nextZ,
                  }
                : w
            )
          );
          setActiveWindowId(existing.id);
          return existing.id;
        }
      }

      const w = Math.min(options?.width ?? meta.defaultWidth, vw - dockWidth - 36);
      const h = Math.min(options?.height ?? meta.defaultHeight, vh - 56);
      const offset = (windows.length % 5) * 28;
      const x = Math.max(dockWidth + 16, Math.round((vw - dockWidth - w) / 2) + dockWidth + offset - 32);
      const y = Math.max(16, Math.round((vh - h) / 2) + offset - 20);

      zCounterRef.current += 1;
      const id = `win-${appId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const newWin: WindowState = {
        id,
        appId,
        title: options?.title ?? meta.title,
        x,
        y,
        width: w,
        height: h,
        zIndex: zCounterRef.current,
        minimized: false,
        maximized: false,
        payload: options?.payload,
      };
      setWindows((prev) => [...prev, newWin]);
      setActiveWindowId(id);
      return id;
    },
    [windows]
  );

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const next = prev.filter((w) => w.id !== id);
      if (next.length > 0) {
        const top = next.reduce((a, b) => (a.zIndex > b.zIndex ? a : b));
        setActiveWindowId(top.id);
      } else {
        setActiveWindowId(null);
      }
      return next;
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, maximized: !w.maximized, minimized: false, zIndex: z } : w
      )
    );
    setActiveWindowId(id);
  }, []);

  const focusWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: false, zIndex: z } : w))
    );
    setActiveWindowId(id);
  }, []);

  const updateWindowBounds = useCallback(
    (id: string, bounds: Partial<Pick<WindowState, "x" | "y" | "width" | "height">>) => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, ...bounds } : w)));
    },
    []
  );

  const runHtmlInWindow = useCallback(
    (title: string, code: string, sourcePath?: string) => {
      openApp("runner", {
        title,
        payload: { code, filePath: sourcePath },
        width: 620,
        height: 520,
      });
    },
    [openApp]
  );

  const allStoreApps = useMemo(
    () => [...customApps, ...BUILTIN_STORE_APPS],
    [customApps]
  );

  const openCustomApp = useCallback(
    (app: CustomAppDefinition) => {
      const node = resolveNodeByPath(nodesRef.current, app.sourcePath);
      const code = node?.content ?? app.code;
      openApp("runner", {
        title: app.name,
        payload: { code, customAppId: app.id, filePath: app.sourcePath },
        width: 580,
        height: 500,
      });
    },
    [openApp]
  );

  const installStoreApp = useCallback(
    (appId: string) => {
      const app = [...customApps, ...BUILTIN_STORE_APPS].find((a) => a.id === appId);
      if (!app) return;
      writeFile(app.sourcePath, app.code, "text/html");
      setInstalledAppIds((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
      notify(`${app.name} kuruldu ve Başlat Menüsü ile masaüstüne eklendi.`, "Anka Mağaza", "success");
    },
    [customApps, notify, writeFile]
  );

  const uninstallStoreApp = useCallback(
    (appId: string) => {
      setInstalledAppIds((prev) => prev.filter((id) => id !== appId));
      setWindows((prev) => prev.filter((w) => w.payload?.customAppId !== appId));
      const app = [...customApps, ...BUILTIN_STORE_APPS].find((a) => a.id === appId);
      if (app) {
        notify(`${app.name} sistemden kaldırıldı.`, "Anka Mağaza");
      }
    },
    [customApps, notify]
  );

  const deleteStoreApp = useCallback(
    (appId: string) => {
      const target = [...customApps, ...BUILTIN_STORE_APPS].find((a) => a.id === appId);
      setInstalledAppIds((prev) => prev.filter((id) => id !== appId));
      setWindows((prev) => prev.filter((w) => w.payload?.customAppId !== appId));
      if (target?.isUserCreated) {
        setCustomApps((prev) => prev.filter((a) => a.id !== appId));
      }
      if (target?.sourcePath) {
        const node = resolveNodeByPath(nodesRef.current, target.sourcePath);
        if (node) {
          deleteNode(node.id, true);
        }
      }
      if (target) {
        notify(
          target.isUserCreated
            ? `${target.name} kalıcı olarak silindi.`
            : `${target.name} sistemden kaldırıldı ve dosyası temizlendi.`,
          "Uygulama Silindi"
        );
      }
    },
    [customApps, deleteNode, notify]
  );

  const publishCustomApp = useCallback(
    (params: {
      name: string;
      shortDesc: string;
      category: CustomAppDefinition["category"];
      code: string;
      sourcePath?: string;
      iconKey?: CustomAppDefinition["iconKey"];
    }): CustomAppDefinition => {
      const slug = params.name
        .toLowerCase()
        .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
        .replace(/^-|-$/g, "") || `uygulama-${Date.now()}`;
      const id = `user-${slug}-${Date.now().toString(36).slice(-4)}`;
      const appPath = params.sourcePath || `/sistem/uygulamalar/${slug}.html`;
      writeFile(appPath, params.code, "text/html");

      const newApp: CustomAppDefinition = {
        id,
        name: params.name.trim(),
        shortDesc: params.shortDesc.trim() || "AnkaCode Stüdyo ile oluşturulmuş özel AnkaOS X uygulaması.",
        category: params.category,
        author: settings.userName,
        version: "1.0.0",
        iconKey: params.iconKey ?? "rocket",
        code: params.code,
        sourcePath: appPath,
        isUserCreated: true,
        sizeLabel: formatBytes(new Blob([params.code]).size),
      };

      setCustomApps((prev) => [newApp, ...prev]);
      setInstalledAppIds((prev) => (prev.includes(id) ? prev : [id, ...prev]));
      notify(
        `${newApp.name} yayınlandı! Anka Mağaza, Başlat Menüsü ve Masaüstü'nden açabilirsiniz.`,
        "Uygulama Yayınlandı",
        "success"
      );
      return newApp;
    },
    [notify, settings.userName, writeFile]
  );

  const openNode = useCallback(
    (node: VfsNode) => {
      const pathStr = getNodePath(nodesRef.current, node.id);
      if (node.type === "folder") {
        openApp("explorer", { payload: { folderPath: pathStr } });
        return;
      }
      const lower = node.name.toLowerCase();
      if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".svg")) {
        openApp("imageviewer", {
          title: node.name,
          payload: { imageSrc: node.content ?? "", imageName: node.name, filePath: pathStr },
        });
        return;
      }
      if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".anka")) {
        runHtmlInWindow(node.name, node.content ?? "", pathStr);
        return;
      }
      openApp("code", { payload: { filePath: pathStr } });
    },
    [openApp, runHtmlInWindow]
  );

  // Listen to safe postMessage bridge from AnkaApp runner iframes
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data || data.source !== "anka-os-app") return;
      if (data.action === "notify" && typeof data.message === "string") {
        notify(data.message, "Uygulama Bildirimi", "success");
      } else if (
        data.action === "saveFile" &&
        typeof data.path === "string" &&
        typeof data.content === "string"
      ) {
        writeFile(data.path, data.content);
        notify(`${data.path} dosyası kaydedildi.`, "Dosya Sistemi", "success");
      } else if (data.action === "openTerminal") {
        openApp("terminal");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [notify, openApp, writeFile]);

  // Browser Extensions
  const toggleExtension = useCallback((id: string) => {
    setExtensions((prev) =>
      prev.map((ext) => (ext.id === id ? { ...ext, enabled: !ext.enabled } : ext))
    );
  }, []);

  const togglePinExtension = useCallback((id: string) => {
    setExtensions((prev) =>
      prev.map((ext) => (ext.id === id ? { ...ext, pinned: !ext.pinned } : ext))
    );
  }, []);

  // Browser Downloads integrated directly into /indirilenler
  const startDownload = useCallback(
    (params: { fileName: string; url: string; content: string; mimeType?: string }): DownloadItem => {
      const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeName = params.fileName.trim() || "indirilen-dosya.txt";
      const vfsPath = `/indirilenler/${safeName}`;
      const mimeType = params.mimeType ?? detectMimeType(safeName);
      const sizeBytes = new Blob([params.content]).size;
      const item: DownloadItem = {
        id,
        fileName: safeName,
        url: params.url,
        vfsPath,
        sizeBytes,
        progress: 12,
        status: "downloading",
        mimeType,
        startedAt: Date.now(),
        content: params.content,
      };
      setDownloads((prev) => [item, ...prev]);

      // Progressive realistic completion writing directly into VFS
      window.setTimeout(() => {
        setDownloads((prev) =>
          prev.map((d) => (d.id === id ? { ...d, progress: 64 } : d))
        );
      }, 280);

      window.setTimeout(() => {
        writeFile(vfsPath, params.content, mimeType);
        setDownloads((prev) =>
          prev.map((d) =>
            d.id === id ? { ...d, progress: 100, status: "completed" } : d
          )
        );
        notify(`${safeName} indirildi → /indirilenler`, "Anka İndirmeler", "success");
      }, 650);

      return item;
    },
    [notify, writeFile]
  );

  const clearDownloads = useCallback(() => {
    setDownloads([]);
  }, []);

  const updateSettings = useCallback((partial: Partial<OsSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const currentWallpaperSrc = useMemo(() => {
    return (
      WALLPAPERS.find((w) => w.id === settings.wallpaperId)?.src ?? WALLPAPERS[0].src
    );
  }, [settings.wallpaperId]);

  const clearTerminal = useCallback(() => {
    setTerminalLines([]);
  }, []);

  // Shared Anka Terminal command engine
  const executeCommand = useCallback(
    async (rawCmd: string) => {
      const input = rawCmd.trim();
      const cwd = cwdRef.current;
      if (!input) return;

      setTerminalHistory((prev) => [input, ...prev.filter((c) => c !== input)].slice(0, 60));
      setTerminalLines((prev) => [
        ...prev.slice(-260),
        {
          id: `in-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          type: "input",
          text: input,
          cwd,
          timestamp: Date.now(),
        },
      ]);

      const parts = input.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((p) => p.replace(/^"|"$/g, "")) ?? [];
      const cmd = (parts[0] ?? "").toLowerCase();
      const args = parts.slice(1);
      const currentNodes = nodesRef.current;

      if (cmd === "clear" || cmd === "cls") {
        setTerminalLines([]);
        return;
      }

      if (cmd === "help" || cmd === "yardim") {
        appendTerminalLine(
          "output",
          [
            "Anka Terminal Komutları:",
            "  ls [yol]                 Klasör içeriğini listele",
            "  cd <yol>                 Klasör değiştir",
            "  pwd                      Geçerli dizini göster",
            "  mkdir <ad>               Yeni klasör oluştur",
            "  touch <dosya>            Boş dosya oluştur",
            "  cat <dosya>              Dosya içeriğini yazdır",
            "  write <dosya> <metin>    Dosyaya metin yaz",
            "  rm <dosya/klasör>        Çöp kutusuna taşı",
            "  cp <kaynak> <hedef>      Dosya kopyala",
            "  mv <kaynak> <hedef>      Taşı veya yeniden adlandır",
            "  tree [yol]               Dizin ağacını göster",
            "  find <aranan>            Dosya ve klasör ara",
            "  open <uygulama|dosya>    Uygulamayı veya dosyayı aç",
            "  code <dosya>             AnkaCode Stüdyo'da düzenle",
            "  run <dosya.js|.html>     Kodu AnkaOS X'te çalıştır",
            "  store list               Mağaza uygulamalarını listele",
            "  store install <id>       Mağazadan uygulama kur",
            "  downloads                Son indirmeleri listele",
            "  ai <soru>                Gemini 3.5 Flash Lite ile hızlı yanıt",
            "  neofetch                 Sistem bilgisini göster",
            "  clear                    Ekranı temizle",
          ].join("\n")
        );
        return;
      }

      if (cmd === "pwd") {
        appendTerminalLine("output", cwd);
        return;
      }

      if (cmd === "whoami") {
        appendTerminalLine("output", settings.userName);
        return;
      }

      if (cmd === "date") {
        appendTerminalLine("output", new Date().toLocaleString("tr-TR"));
        return;
      }

      if (cmd === "uname") {
        appendTerminalLine("output", "AnkaOS X Kernel 5.0 (Electron/Chromium Uyumlu Web Runtime)");
        return;
      }

      if (cmd === "echo") {
        appendTerminalLine("output", args.join(" "));
        return;
      }

      if (cmd === "neofetch") {
        appendTerminalLine(
          "success",
          [
            "    /\\_/\\      AnkaOS X",
            "   ( o.o )     -------------------------",
            "  // \\^/ \\\\    Çekirdek: AnkaX Web/Electron",
            " //  /_\\  \\\\   Kabuk: Anka Terminal",
            "     / \\       Yapay Zeka: Gemini 3.5 Flash Lite",
            `               Kullanıcı: ${settings.userName}`,
            `               Dosya Sayısı: ${currentNodes.filter((n) => !n.trashed).length}`,
            `               Kurulu Mağaza Uygulaması: ${installedAppIds.length}`,
          ].join("\n")
        );
        return;
      }

      if (cmd === "ls" || cmd === "dir") {
        const targetPath = args[0] ? normalizePath(args[0], cwd) : cwd;
        const folder = resolveNodeByPath(currentNodes, targetPath);
        if (!folder || folder.type !== "folder") {
          appendTerminalLine("error", `Klasör bulunamadı: ${targetPath}`);
          return;
        }
        const kids = getChildren(currentNodes, folder.id);
        if (kids.length === 0) {
          appendTerminalLine("output", "(boş klasör)");
          return;
        }
        appendTerminalLine(
          "output",
          kids
            .map((k) =>
              k.type === "folder"
                ? `[DİZİN]  ${k.name}/`
                : `[DOSYA]  ${k.name.padEnd(28)} ${formatBytes(k.size)}`
            )
            .join("\n")
        );
        return;
      }

      if (cmd === "cd") {
        const dest = args[0] ?? "/";
        const resolved = normalizePath(dest, cwd);
        const node = resolveNodeByPath(currentNodes, resolved);
        if (!node || node.type !== "folder") {
          appendTerminalLine("error", `Dizin bulunamadı: ${resolved}`);
          return;
        }
        setTerminalCwd(resolved);
        return;
      }

      if (cmd === "mkdir") {
        if (!args[0]) {
          appendTerminalLine("error", "Kullanım: mkdir <klasör-adı>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        const parent = getParentPath(target);
        const name = getBaseName(target);
        createFolder(parent, name);
        appendTerminalLine("success", `Klasör oluşturuldu: ${target}`);
        return;
      }

      if (cmd === "touch") {
        if (!args[0]) {
          appendTerminalLine("error", "Kullanım: touch <dosya-adı>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        writeFile(target, "");
        appendTerminalLine("success", `Dosya oluşturuldu: ${target}`);
        return;
      }

      if (cmd === "cat") {
        if (!args[0]) {
          appendTerminalLine("error", "Kullanım: cat <dosya>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        const node = resolveNodeByPath(currentNodes, target);
        if (!node || node.type !== "file") {
          appendTerminalLine("error", `Dosya bulunamadı: ${target}`);
          return;
        }
        appendTerminalLine("output", node.content || "(boş dosya)");
        return;
      }

      if (cmd === "write") {
        if (args.length < 2) {
          appendTerminalLine("error", "Kullanım: write <dosya> <metin>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        const body = args.slice(1).join(" ");
        writeFile(target, body);
        appendTerminalLine("success", `Yazıldı: ${target} (${body.length} karakter)`);
        return;
      }

      if (cmd === "rm") {
        if (!args[0]) {
          appendTerminalLine("error", "Kullanım: rm <dosya|klasör>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        const node = resolveNodeByPath(currentNodes, target);
        if (!node) {
          appendTerminalLine("error", `Bulunamadı: ${target}`);
          return;
        }
        deleteNode(node.id, false);
        appendTerminalLine("output", `Çöp kutusuna taşındı: ${target}`);
        return;
      }

      if (cmd === "cp") {
        if (args.length < 2) {
          appendTerminalLine("error", "Kullanım: cp <kaynak> <hedef-klasör>");
          return;
        }
        const src = resolveNodeByPath(currentNodes, args[0], cwd);
        if (!src) {
          appendTerminalLine("error", `Kaynak bulunamadı: ${args[0]}`);
          return;
        }
        const dst = normalizePath(args[1], cwd);
        if (copyNode(src.id, dst)) {
          appendTerminalLine("success", `Kopyalandı → ${dst}`);
        } else {
          appendTerminalLine("error", "Kopyalama başarısız. Hedef geçerli bir klasör olmalı.");
        }
        return;
      }

      if (cmd === "mv") {
        if (args.length < 2) {
          appendTerminalLine("error", "Kullanım: mv <kaynak> <hedef-klasör|yeni-ad>");
          return;
        }
        const src = resolveNodeByPath(currentNodes, args[0], cwd);
        if (!src) {
          appendTerminalLine("error", `Kaynak bulunamadı: ${args[0]}`);
          return;
        }
        const maybeFolder = resolveNodeByPath(currentNodes, args[1], cwd);
        if (maybeFolder && maybeFolder.type === "folder") {
          moveNode(src.id, normalizePath(args[1], cwd));
          appendTerminalLine("success", `Taşındı → ${args[1]}`);
        } else {
          renameNode(src.id, args[1]);
          appendTerminalLine("success", `Yeniden adlandırıldı → ${args[1]}`);
        }
        return;
      }

      if (cmd === "tree") {
        const startPath = args[0] ? normalizePath(args[0], cwd) : cwd;
        const startNode = resolveNodeByPath(currentNodes, startPath);
        if (!startNode || startNode.type !== "folder") {
          appendTerminalLine("error", `Dizin bulunamadı: ${startPath}`);
          return;
        }
        const lines: string[] = [startPath];
        const walk = (folderId: string, prefix: string) => {
          const kids = getChildren(currentNodes, folderId);
          kids.forEach((k, idx) => {
            const last = idx === kids.length - 1;
            lines.push(`${prefix}${last ? "└── " : "├── "}${k.name}${k.type === "folder" ? "/" : ""}`);
            if (k.type === "folder") walk(k.id, `${prefix}${last ? "    " : "│   "}`);
          });
        };
        walk(startNode.id, "");
        appendTerminalLine("output", lines.join("\n"));
        return;
      }

      if (cmd === "find") {
        const q = (args[0] ?? "").toLowerCase();
        if (!q) {
          appendTerminalLine("error", "Kullanım: find <aranan>");
          return;
        }
        const matches = currentNodes.filter(
          (n) => !n.trashed && n.name.toLowerCase().includes(q)
        );
        if (matches.length === 0) {
          appendTerminalLine("output", "Eşleşme bulunamadı.");
          return;
        }
        appendTerminalLine(
          "output",
          matches.map((m) => getNodePath(currentNodes, m.id)).join("\n")
        );
        return;
      }

      if (cmd === "code") {
        const target = args[0] ? normalizePath(args[0], cwd) : undefined;
        openApp("code", target ? { payload: { filePath: target } } : undefined);
        appendTerminalLine("success", `AnkaCode Stüdyo açılıyor${target ? `: ${target}` : ""}`);
        return;
      }

      if (cmd === "open") {
        const target = args.join(" ").toLowerCase();
        const appMap: Record<string, BuiltinAppId> = {
          tarayici: "browser",
          browser: "browser",
          google: "browser",
          dosya: "explorer",
          explorer: "explorer",
          gezgini: "explorer",
          code: "code",
          ankacode: "code",
          terminal: "terminal",
          magaza: "store",
          store: "store",
          paint: "paint",
          ai: "ai",
          ankaai: "ai",
          exe: "packager",
          packager: "packager",
          ayarlar: "settings",
          settings: "settings",
        };
        if (appMap[target]) {
          openApp(appMap[target]);
          appendTerminalLine("success", `Açılıyor: ${BUILTIN_APP_META[appMap[target]].title}`);
          return;
        }
        const storeMatch = [...customApps, ...BUILTIN_STORE_APPS].find(
          (a) => a.id === target || a.name.toLowerCase() === target
        );
        if (storeMatch) {
          openCustomApp(storeMatch);
          appendTerminalLine("success", `Açılıyor: ${storeMatch.name}`);
          return;
        }
        const node = args[0] ? resolveNodeByPath(currentNodes, args[0], cwd) : null;
        if (node) {
          openNode(node);
          appendTerminalLine("success", `Açılıyor: ${node.name}`);
          return;
        }
        appendTerminalLine("error", `Uygulama veya dosya bulunamadı: ${args.join(" ")}`);
        return;
      }

      if (cmd === "run") {
        if (!args[0]) {
          appendTerminalLine("error", "Kullanım: run <dosya.js|.html>");
          return;
        }
        const target = normalizePath(args[0], cwd);
        const node = resolveNodeByPath(currentNodes, target);
        if (!node || node.type !== "file") {
          appendTerminalLine("error", `Çalıştırılacak dosya bulunamadı: ${target}`);
          return;
        }
        if (node.name.endsWith(".html") || node.name.endsWith(".htm") || node.name.endsWith(".anka")) {
          runHtmlInWindow(node.name, node.content ?? "", target);
          appendTerminalLine("success", `${node.name} pencere içinde çalıştırıldı.`);
          return;
        }
        if (node.name.endsWith(".js") || node.name.endsWith(".mjs")) {
          const logs: string[] = [];
          const customConsole = {
            log: (...items: unknown[]) => logs.push(items.map(String).join(" ")),
            warn: (...items: unknown[]) => logs.push("[UYARI] " + items.map(String).join(" ")),
            error: (...items: unknown[]) => logs.push("[HATA] " + items.map(String).join(" ")),
          };
          try {
            const fn = new Function("console", "AnkaOS", node.content ?? "");
            fn(customConsole, {
              notify,
              saveFile: (p: string, c: string) => writeFile(p, c),
              cwd,
            });
            if (logs.length > 0) {
              appendTerminalLine("output", logs.join("\n"));
            }
            appendTerminalLine("success", `${node.name} başarıyla tamamlandı.`);
          } catch (err) {
            appendTerminalLine(
              "error",
              `Çalıştırma hatası: ${err instanceof Error ? err.message : String(err)}`
            );
          }
          return;
        }
        appendTerminalLine("error", "Yalnızca .html, .anka ve .js dosyaları doğrudan çalıştırılabilir.");
        return;
      }

      if (cmd === "store") {
        const sub = (args[0] ?? "list").toLowerCase();
        const catalog = [...customApps, ...BUILTIN_STORE_APPS];
        if (sub === "list") {
          appendTerminalLine(
            "output",
            catalog
              .map(
                (a) =>
                  `${installedAppIds.includes(a.id) ? "[KURULU]" : "[HAZIR] "} ${a.id.padEnd(18)} ${a.name} (${a.category})`
              )
              .join("\n")
          );
          return;
        }
        if (sub === "install" && args[1]) {
          const target = catalog.find((a) => a.id === args[1]);
          if (!target) {
            appendTerminalLine("error", `Mağaza uygulaması bulunamadı: ${args[1]}`);
            return;
          }
          installStoreApp(target.id);
          appendTerminalLine("success", `${target.name} kuruldu.`);
          return;
        }
        appendTerminalLine("error", "Kullanım: store list | store install <id>");
        return;
      }

      if (cmd === "downloads") {
        if (downloads.length === 0) {
          appendTerminalLine("output", "Henüz tarayıcı indirmesi yok.");
          return;
        }
        appendTerminalLine(
          "output",
          downloads
            .map((d) => `${d.status === "completed" ? "[TAMAM]" : "[İNDİR]"} ${d.fileName} → ${d.vfsPath}`)
            .join("\n")
        );
        return;
      }

      if (cmd === "ai") {
        const prompt = args.join(" ").trim();
        if (!prompt) {
          appendTerminalLine("error", "Kullanım: ai <sorunuz>");
          return;
        }
        setTerminalBusy(true);
        appendTerminalLine("output", "AnkaAI (Gemini 3.5 Flash Lite) yanıtlıyor...");
        try {
          const answer = await askAnkaAiOnce({ message: prompt, systemMode: "terminal" });
          appendTerminalLine("ai", answer || "(Boş yanıt döndü)");
        } catch (err) {
          appendTerminalLine(
            "error",
            err instanceof Error ? err.message : "AnkaAI hatası."
          );
        } finally {
          setTerminalBusy(false);
        }
        return;
      }

      appendTerminalLine(
        "error",
        `Bilinmeyen komut: '${cmd}'. Yardım için 'help' yazın.`
      );
    },
    [
      appendTerminalLine,
      copyNode,
      createFolder,
      customApps,
      deleteNode,
      downloads,
      installStoreApp,
      installedAppIds,
      moveNode,
      notify,
      openApp,
      openCustomApp,
      openNode,
      renameNode,
      runHtmlInWindow,
      settings.userName,
      writeFile,
    ]
  );

  const replayBootVideo = useCallback(() => {
    setStartMenuOpen(false);
    setBootReplayKey((k) => k + 1);
  }, []);

  const resetSystem = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    setNodes(createSeedVfs());
    setSettings(DEFAULT_SETTINGS);
    setCustomApps([]);
    setInstalledAppIds(INITIAL_INSTALLED_STORE_IDS);
    setExtensions(DEFAULT_EXTENSIONS);
    setDownloads([]);
    setWindows([]);
    setActiveWindowId(null);
    setTerminalLines(WELCOME_TERMINAL);
    notify("AnkaOS X varsayılan ayarlarına döndürüldü.", "Sistem", "success");
  }, [notify]);

  const value: OsContextValue = {
    nodes,
    ensureFolder,
    writeFile,
    createFolder,
    renameNode,
    deleteNode,
    restoreNode,
    emptyTrash,
    moveNode,
    copyNode,
    getNodeByPath,
    windows,
    activeWindowId,
    openApp,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    focusWindow,
    updateWindowBounds,
    runHtmlInWindow,
    openCustomApp,
    openNode,
    allStoreApps,
    installedAppIds,
    installStoreApp,
    uninstallStoreApp,
    deleteStoreApp,
    publishCustomApp,
    terminalLines,
    terminalCwd,
    terminalHistory,
    terminalBusy,
    executeCommand,
    clearTerminal,
    appendTerminalLine,
    extensions,
    toggleExtension,
    togglePinExtension,
    downloads,
    startDownload,
    clearDownloads,
    settings,
    updateSettings,
    currentWallpaperSrc,
    startMenuOpen,
    setStartMenuOpen,
    toasts,
    notify,
    dismissToast,
    resetSystem,
    bootReplayKey,
    replayBootVideo,
  };

  return <OsContext.Provider value={value}>{children}</OsContext.Provider>;
}

export function useOs(): OsContextValue {
  const ctx = useContext(OsContext);
  if (!ctx) throw new Error("useOs must be used within OsProvider");
  return ctx;
}
