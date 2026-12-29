import { useMemo } from "react";
import { Code2, RotateCw } from "lucide-react";
import { useState } from "react";
import { useOs } from "../os/OsContext";
import { WindowState } from "../os/types";

const BRIDGE_SCRIPT = `
<script>
window.AnkaOS = {
  notify: function(message) {
    window.parent.postMessage({ source: "anka-os-app", action: "notify", message: String(message) }, "*");
  },
  saveFile: function(path, content) {
    window.parent.postMessage({ source: "anka-os-app", action: "saveFile", path: String(path), content: String(content) }, "*");
  },
  openTerminal: function() {
    window.parent.postMessage({ source: "anka-os-app", action: "openTerminal" }, "*");
  }
};
</script>
`;

export function AppRunnerWindow({ win }: { win: WindowState }) {
  const { openApp, allStoreApps, getNodeByPath } = useOs();
  const [reloadKey, setReloadKey] = useState(0);

  const sourcePath = win.payload?.filePath;
  const rawCode = useMemo(() => {
    if (sourcePath) {
      const node = getNodeByPath(sourcePath);
      if (node?.content) return node.content;
    }
    if (win.payload?.code) return win.payload.code;
    if (win.payload?.customAppId) {
      return allStoreApps.find((a) => a.id === win.payload!.customAppId)?.code ?? "";
    }
    return "";
  }, [allStoreApps, getNodeByPath, sourcePath, win.payload]);

  const srcDoc = useMemo(() => {
    if (rawCode.includes("</head>")) {
      return rawCode.replace("</head>", `${BRIDGE_SCRIPT}</head>`);
    }
    return `${BRIDGE_SCRIPT}${rawCode}`;
  }, [rawCode]);

  return (
    <div className="w-full h-full flex flex-col bg-[#0F0C0B]">
      {sourcePath && (
        <div className="h-8 px-3 border-b border-white/8 bg-[#161210] flex items-center justify-between shrink-0">
          <span className="text-[11px] font-mono text-[#A69487] truncate">{sourcePath}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="px-2 py-0.5 rounded bg-white/6 hover:bg-white/12 text-[11px] text-[#E6D9CE] flex items-center gap-1"
            >
              <RotateCw className="w-3 h-3" />
              Yenile
            </button>
            <button
              type="button"
              onClick={() => openApp("code", { payload: { filePath: sourcePath } })}
              className="px-2 py-0.5 rounded bg-[#FF6B1A]/20 hover:bg-[#FF6B1A]/35 text-[11px] text-[#FFB06A] flex items-center gap-1"
            >
              <Code2 className="w-3 h-3" />
              Kodu Düzenle
            </button>
          </div>
        </div>
      )}
      <iframe
        key={reloadKey}
        title={win.title}
        srcDoc={srcDoc}
        sandbox="allow-scripts allow-forms allow-modals"
        className="flex-1 w-full border-none bg-[#110F0E]"
      />
    </div>
  );
}
