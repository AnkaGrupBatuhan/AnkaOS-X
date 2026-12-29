import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const BOOT_VIDEO_SRC = "/assets/aistudio/gemini_generated_video__1__a62e8c31.mp4";

export function BootScreen({ onFinish }: { onFinish: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [fading, setFading] = useState(false);
  const [muted, setMuted] = useState(true);
  const finishedRef = useRef(false);

  const complete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFading(true);
    window.setTimeout(() => {
      onFinish();
    }, 450);
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Fallback: if autoplay is completely blocked, wait briefly for interaction or skip button
      });
    }
  }, []);

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !muted;
    vid.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      void vid.play().catch(() => {});
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[2000] bg-[#04070A] flex items-center justify-center transition-opacity duration-500 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src={BOOT_VIDEO_SRC}
        autoPlay
        muted={muted}
        playsInline
        preload="auto"
        onEnded={complete}
        onError={complete}
        className="w-full h-full object-contain bg-[#04070A]"
      />

      <div className="fixed bottom-6 right-6 flex items-center gap-2 z-[2010]">
        <button
          type="button"
          onClick={toggleMute}
          className="px-3.5 py-2 rounded-lg bg-black/65 hover:bg-black/85 border border-white/20 text-white text-[12px] font-medium flex items-center gap-1.5 backdrop-blur-md transition-colors whitespace-nowrap"
        >
          {muted ? (
            <>
              <VolumeX className="w-4 h-4" />
              Sesi Aç
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" />
              Sesi Kapat
            </>
          )}
        </button>
        <button
          type="button"
          onClick={complete}
          className="px-4 py-2 rounded-lg bg-[#FF6B1A]/90 hover:bg-[#FF6B1A] text-white text-[12px] font-semibold backdrop-blur-md transition-colors whitespace-nowrap"
        >
          Atla
        </button>
      </div>
    </div>
  );
}
