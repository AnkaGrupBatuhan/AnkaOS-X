import { X } from "lucide-react";
import { useOs } from "../os/OsContext";

export function ToastLayer() {
  const { toasts, dismissToast } = useOs();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[990] flex flex-col gap-2 w-[320px] max-w-[calc(100vw-96px)] pointer-events-none">
      {toasts.map((toast) => {
        const borderClass =
          toast.tone === "error"
            ? "border-red-500/50"
            : toast.tone === "warning"
            ? "border-amber-500/50"
            : "border-[#FF6B1A]/50";
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl bg-[#161210]/95 backdrop-blur-xl border ${borderClass} p-3 shadow-[0_12px_36px_rgba(0,0,0,0.55)] flex items-start justify-between gap-2.5`}
          >
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-[#FF9A3C] leading-tight">
                {toast.title}
              </div>
              <div className="text-[12px] text-[#EDE3DA] mt-1 leading-snug break-words">
                {toast.message}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Kapat"
              className="p-1 rounded-md text-[#9E8D80] hover:text-white hover:bg-white/10 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
