import { Download } from "lucide-react";
import { WindowState } from "../os/types";

export function ImageViewerApp({ win }: { win: WindowState }) {
  const src = win.payload?.imageSrc || "";
  const name = win.payload?.imageName || "gorsel.png";

  const handleDownload = () => {
    if (!src) return;
    const a = document.createElement("a");
    a.href = src;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0D0B0A]">
      <div className="h-10 px-3 border-b border-white/8 bg-[#15110F] flex items-center justify-between shrink-0">
        <span className="text-[12px] text-[#D8CBC0] truncate">{name}</span>
        <button
          type="button"
          onClick={handleDownload}
          className="px-3 py-1 rounded-md bg-[#FF6B1A] text-white text-[12px] font-medium flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          İndir
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center p-4 overflow-auto anka-scroll">
        {src ? (
          <img
            src={src}
            alt={name}
            className="max-w-full max-h-full object-contain rounded-lg border border-white/10"
          />
        ) : (
          <p className="text-[#9E8B7C] text-[13px]">Görsel yüklenemedi.</p>
        )}
      </div>
    </div>
  );
}
