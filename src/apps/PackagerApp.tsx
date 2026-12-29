import { useEffect, useState } from "react";
import { Check, Copy, Download, Package } from "lucide-react";

const KIT_FILES = [
  { name: "build-windows-exe.yml", label: "GitHub Actions (.EXE)" },
  { name: "main.cjs", label: "Electron Ana Süreç" },
  { name: "preload.cjs", label: "Güvenli Köprü" },
  { name: "electron-builder.json", label: "Tek Dosya .EXE Ayarı" },
  { name: "build-exe.bat", label: "Windows Derleme Betiği" },
  { name: "README.md", label: "Kurulum Rehberi" },
];

export function PackagerApp() {
  const [selected, setSelected] = useState("main.cjs");
  const [contents, setContents] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (contents[selected]) return;
    setLoading(true);
    fetch(`/api/electron-kit/${encodeURIComponent(selected)}`)
      .then((res) => res.text())
      .then((text) => setContents((prev) => ({ ...prev, [selected]: text })))
      .catch(() =>
        setContents((prev) => ({ ...prev, [selected]: "Dosya yüklenemedi." }))
      )
      .finally(() => setLoading(false));
  }, [contents, selected]);

  const activeText = contents[selected] || "";

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#110E0D] text-[#F5EFEA]">
      <div className="px-5 py-4 border-b border-white/8 bg-[#161210] flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF6B1A]/20 border border-[#FF6B1A]/40 text-[#FF9A3C] flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[17px] font-semibold font-display text-white">
              Electron + Chromium Tek Dosya .EXE Paketi
            </h1>
            <p className="text-[12px] text-[#A89688]">
              Bu web çalışma ortamı doğrudan Windows ikili dosyası (.exe) derleyemez; hazır Electron yapılandırmasını indirip Windows'ta tek komutla derleyebilirsiniz.
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex">
        <aside className="w-56 shrink-0 border-r border-white/8 bg-[#14100E] p-3 space-y-1 overflow-y-auto anka-scroll">
          {KIT_FILES.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => setSelected(f.name)}
              className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                selected === f.name
                  ? "bg-[#FF6B1A]/20 text-[#FFB06A]"
                  : "text-[#D4C5B9] hover:bg-white/6"
              }`}
            >
              <div className="text-[12px] font-mono truncate">{f.name}</div>
              <div className="text-[11px] text-[#968476] truncate">{f.label}</div>
            </button>
          ))}

          <div className="pt-4 mt-4 border-t border-white/8 space-y-2">
            <div className="text-[11px] font-semibold text-[#9E8B7C]">
              Derleme Komutu
            </div>
            <div className="p-2.5 rounded-lg bg-[#0B0908] border border-white/10 font-mono text-[11px] text-[#FFBA7A] break-all">
              npm run build && npx electron-builder --win portable --config electron/electron-builder.json
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="h-10 px-4 border-b border-white/8 bg-[#171210] flex items-center justify-between shrink-0">
            <span className="text-[12px] font-mono text-[#D8CBC0]">
              electron/{selected}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1 rounded bg-[#241D19] hover:bg-[#312620] text-[12px] flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Kopyalandı" : "Kopyala"}
              </button>
              <a
                href={`/api/electron-kit/${encodeURIComponent(selected)}?download=1`}
                className="px-3 py-1 rounded bg-[#FF6B1A] text-white text-[12px] font-medium flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                İndir
              </a>
            </div>
          </div>
          <pre className="flex-1 overflow-auto p-4 font-mono text-[12px] leading-relaxed text-[#F2E7DC] bg-[#0C0A09] anka-scroll select-text">
            {loading ? "Dosya yükleniyor..." : activeText}
          </pre>
        </div>
      </div>
    </div>
  );
}
