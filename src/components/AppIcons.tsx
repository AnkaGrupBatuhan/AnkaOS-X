import {
  AppWindow,
  Box,
  Braces,
  Calculator,
  Clock,
  Code2,
  Cpu,
  FileCode2,
  FileImage,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  Image as ImageIcon,
  Music,
  Package,
  Palette,
  Paintbrush,
  Rocket,
  Settings,
  Sparkles,
  Store,
  Terminal,
} from "lucide-react";
import { BuiltinAppId, CustomAppDefinition, VfsNode } from "../os/types";

export function BuiltinAppIcon({
  appId,
  className = "w-5 h-5",
}: {
  appId: BuiltinAppId;
  className?: string;
}) {
  switch (appId) {
    case "browser":
      return <Globe className={className} />;
    case "explorer":
      return <FolderOpen className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "terminal":
      return <Terminal className={className} />;
    case "store":
      return <Store className={className} />;
    case "paint":
      return <Paintbrush className={className} />;
    case "ai":
      return <Sparkles className={className} />;
    case "packager":
      return <Package className={className} />;
    case "settings":
      return <Settings className={className} />;
    case "imageviewer":
      return <ImageIcon className={className} />;
    case "runner":
      return <AppWindow className={className} />;
    default:
      return <Cpu className={className} />;
  }
}

export function StoreAppIcon({
  iconKey,
  className = "w-5 h-5",
}: {
  iconKey: CustomAppDefinition["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "calculator":
      return <Calculator className={className} />;
    case "clock":
      return <Clock className={className} />;
    case "filetext":
      return <FileText className={className} />;
    case "palette":
      return <Palette className={className} />;
    case "braces":
      return <Braces className={className} />;
    case "music":
      return <Music className={className} />;
    case "rocket":
      return <Rocket className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "globe":
      return <Globe className={className} />;
    default:
      return <Box className={className} />;
  }
}

export function FileNodeIcon({
  node,
  className = "w-5 h-5",
}: {
  node: VfsNode;
  className?: string;
}) {
  if (node.type === "folder") {
    if (node.id === "root") return <HardDrive className={`${className} text-[#FF9A3C]`} />;
    return <Folder className={`${className} text-[#FF9A3C]`} />;
  }
  const lower = node.name.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".anka")) {
    return <AppWindow className={`${className} text-[#FF7A1A]`} />;
  }
  if (lower.endsWith(".js") || lower.endsWith(".ts") || lower.endsWith(".css")) {
    return <FileCode2 className={`${className} text-amber-300`} />;
  }
  if (lower.endsWith(".json")) {
    return <FileJson className={`${className} text-orange-300`} />;
  }
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".svg")
  ) {
    return <FileImage className={`${className} text-rose-300`} />;
  }
  return <FileText className={`${className} text-[#D8CBC0]`} />;
}
