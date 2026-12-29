import { VfsNode } from "./types";

export function normalizePath(inputPath: string, cwd = "/"): string {
  const raw = inputPath.trim();
  if (!raw) return normalizePath(cwd, "/");

  const combined = raw.startsWith("/") ? raw : `${cwd === "/" ? "" : cwd}/${raw}`;
  const parts = combined.split("/").filter(Boolean);
  const stack: string[] = [];

  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") {
      stack.pop();
      continue;
    }
    stack.push(part);
  }
  return "/" + stack.join("/");
}

export function getNodePath(nodes: VfsNode[], nodeId: string | null): string {
  if (!nodeId) return "/";
  const parts: string[] = [];
  let cursor = nodes.find((n) => n.id === nodeId);
  let guard = 0;
  while (cursor && cursor.parentId !== null && guard < 60) {
    parts.unshift(cursor.name);
    cursor = nodes.find((n) => n.id === cursor!.parentId);
    guard++;
  }
  return "/" + parts.join("/");
}

export function resolveNodeByPath(nodes: VfsNode[], inputPath: string, cwd = "/"): VfsNode | null {
  const normalized = normalizePath(inputPath, cwd);
  const root = nodes.find((n) => n.parentId === null && n.type === "folder");
  if (!root) return null;
  if (normalized === "/") return root;

  const segments = normalized.split("/").filter(Boolean);
  let current: VfsNode | undefined = root;

  for (const seg of segments) {
    if (!current || current.type !== "folder") return null;
    current = nodes.find(
      (n) =>
        !n.trashed &&
        n.parentId === current!.id &&
        n.name.toLowerCase() === seg.toLowerCase()
    );
  }
  return current ?? null;
}

export function getChildren(nodes: VfsNode[], folderId: string, includeTrashed = false): VfsNode[] {
  return nodes
    .filter((n) => n.parentId === folderId && (includeTrashed ? true : !n.trashed))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name, "tr");
    });
}

export function getParentPath(pathStr: string): string {
  const norm = normalizePath(pathStr);
  if (norm === "/") return "/";
  const idx = norm.lastIndexOf("/");
  if (idx <= 0) return "/";
  return norm.slice(0, idx);
}

export function getBaseName(pathStr: string): string {
  const norm = normalizePath(pathStr);
  if (norm === "/") return "/";
  return norm.slice(norm.lastIndexOf("/") + 1);
}

export function detectMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".anka")) {
    return "text/html";
  }
  if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "text/typescript";
  if (lower.endsWith(".css")) return "text/css";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "text/plain";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function makeUniqueName(nodes: VfsNode[], parentId: string, desired: string): string {
  const existing = new Set(
    nodes.filter((n) => n.parentId === parentId && !n.trashed).map((n) => n.name.toLowerCase())
  );
  if (!existing.has(desired.toLowerCase())) return desired;

  const dot = desired.lastIndexOf(".");
  const base = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : "";
  let idx = 2;
  while (existing.has(`${base} (${idx})${ext}`.toLowerCase())) {
    idx++;
  }
  return `${base} (${idx})${ext}`;
}
