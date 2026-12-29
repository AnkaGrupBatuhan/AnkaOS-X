export type BuiltinAppId =
  | "browser"
  | "explorer"
  | "code"
  | "terminal"
  | "store"
  | "paint"
  | "ai"
  | "packager"
  | "settings"
  | "imageviewer"
  | "runner";

export interface VfsNode {
  id: string;
  name: string;
  type: "folder" | "file";
  parentId: string | null;
  content?: string;
  mimeType?: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  trashed?: boolean;
  originalParentId?: string | null;
}

export interface CustomAppDefinition {
  id: string;
  name: string;
  shortDesc: string;
  category: "Üretkenlik" | "Geliştirici" | "Medya" | "Araçlar" | "Kullanıcı";
  author: string;
  version: string;
  iconKey:
    | "calculator"
    | "clock"
    | "filetext"
    | "palette"
    | "braces"
    | "music"
    | "rocket"
    | "sparkles"
    | "globe"
    | "box";
  code: string;
  sourcePath: string;
  isUserCreated?: boolean;
  sizeLabel: string;
}

export interface WindowState {
  id: string;
  appId: BuiltinAppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  payload?: {
    filePath?: string;
    fileId?: string;
    folderPath?: string;
    code?: string;
    customAppId?: string;
    initialPrompt?: string;
    initialUrl?: string;
    imageSrc?: string;
    imageName?: string;
  };
}

export interface DownloadItem {
  id: string;
  fileName: string;
  url: string;
  vfsPath: string;
  sizeBytes: number;
  progress: number; // 0-100
  status: "downloading" | "completed" | "failed";
  mimeType: string;
  startedAt: number;
  content: string;
}

export interface BrowserExtension {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
  pinned: boolean;
  category: "Gizlilik" | "Görünüm" | "Verimlilik" | "Geliştirici";
  iconKey: "shield" | "moon" | "sticky" | "code";
}

export interface TerminalEntry {
  id: string;
  type: "input" | "output" | "error" | "success" | "ai";
  text: string;
  cwd?: string;
  timestamp: number;
}

export interface OsToast {
  id: string;
  title: string;
  message: string;
  tone?: "default" | "success" | "warning" | "error";
}

export interface WallpaperOption {
  id: string;
  label: string;
  src: string;
}

export interface OsSettings {
  wallpaperId: string;
  animatedBorders: boolean;
  accentIntensity: "soft" | "vivid";
  userName: string;
  browserHomeUrl: string;
}
