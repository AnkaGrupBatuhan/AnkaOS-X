import { Play, RotateCcw } from "lucide-react";
import { useOs } from "../os/OsContext";
import { WALLPAPERS } from "../os/seedData";

export function SettingsApp() {
  const {
    settings,
    updateSettings,
    resetSystem,
    replayBootVideo,
    nodes,
    installedAppIds,
    downloads,
  } = useOs();

  return (
    <div className="w-full h-full overflow-y-auto bg-[#110E0D] text-[#F5EFEA] p-6 space-y-7 anka-scroll">
      <div>
        <h1 className="text-[22px] font-semibold font-display text-white">
          AnkaOS X Ayarları
        </h1>
        <p className="text-[13px] text-[#A89688] mt-1">
          Görünüm, duvar kağıdı, kullanıcı profili ve sistem tercihleri.
        </p>
      </div>

      {/* Wallpaper */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-semibold text-[#FFB06A]">Masaüstü Duvar Kağıdı</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {WALLPAPERS.map((wp) => {
            const active = settings.wallpaperId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => updateSettings({ wallpaperId: wp.id })}
                className={`rounded-xl overflow-hidden border text-left transition-all ${
                  active
                    ? "border-[#FF6B1A] ring-1 ring-[#FF6B1A]"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <img
                  src={wp.src}
                  alt={wp.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-28 object-cover"
                />
                <div className="px-3 py-2 bg-[#181311] text-[12px] font-medium flex items-center justify-between">
                  <span>{wp.label}</span>
                  {active && <span className="text-[#FF9A3C]">Seçili</span>}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Visual & Profile */}
      <section className="space-y-4 border-t border-white/8 pt-5">
        <h2 className="text-[14px] font-semibold text-[#FFB06A]">Kişiselleştirme</h2>

        <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#181311] border border-white/8">
          <div>
            <div className="text-[13px] font-medium text-white">Animasyonlu Turuncu Kenarlar</div>
            <div className="text-[12px] text-[#9E8B7C]">
              Sol görev çubuğu ve aktif pencere kenarlarında canlı kor efekti.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.animatedBorders}
            onChange={(e) => updateSettings({ animatedBorders: e.target.checked })}
            className="w-5 h-5 accent-[#FF6B1A]"
          />
        </label>

        <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#181311] border border-white/8">
          <div>
            <div className="text-[13px] font-medium text-white">Açılış Videosu</div>
            <div className="text-[12px] text-[#9E8B7C]">
              AnkaOS X başlatma animasyonunu yeniden oynatın.
            </div>
          </div>
          <button
            type="button"
            onClick={replayBootVideo}
            className="px-3.5 py-2 rounded-lg bg-[#FF6B1A] hover:brightness-110 text-white text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Oynat
          </button>
        </div>

        <label className="block p-3.5 rounded-xl bg-[#181311] border border-white/8 space-y-2">
          <div className="text-[13px] font-medium text-white">Kullanıcı Adı</div>
          <input
            type="text"
            value={settings.userName}
            onChange={(e) => updateSettings({ userName: e.target.value })}
            className="w-full max-w-xs px-3 py-2 rounded-lg bg-[#0E0B0A] border border-white/12 text-[13px] text-white focus:border-[#FF6B1A] focus:outline-none"
          />
        </label>
      </section>

      {/* Storage summary & Reset */}
      <section className="border-t border-white/8 pt-5 space-y-3">
        <h2 className="text-[14px] font-semibold text-[#FFB06A]">Depolama Özeti</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#181311] border border-white/8">
            <div className="text-[20px] font-semibold font-mono text-white tabular-nums">
              {nodes.filter((n) => !n.trashed).length}
            </div>
            <div className="text-[12px] text-[#9E8B7C]">Kayıtlı Öğe</div>
          </div>
          <div className="p-3 rounded-xl bg-[#181311] border border-white/8">
            <div className="text-[20px] font-semibold font-mono text-white tabular-nums">
              {installedAppIds.length}
            </div>
            <div className="text-[12px] text-[#9E8B7C]">Kurulu Uygulama</div>
          </div>
          <div className="p-3 rounded-xl bg-[#181311] border border-white/8">
            <div className="text-[20px] font-semibold font-mono text-white tabular-nums">
              {downloads.length}
            </div>
            <div className="text-[12px] text-[#9E8B7C]">İndirme Kaydı</div>
          </div>
        </div>

        <button
          type="button"
          onClick={resetSystem}
          className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-500/35 text-red-200 hover:bg-red-600/30 text-[13px] font-medium flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Sistemi Varsayılanlara Sıfırla
        </button>
      </section>
    </div>
  );
}
