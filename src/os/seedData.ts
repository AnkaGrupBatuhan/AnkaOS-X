import {
  BrowserExtension,
  CustomAppDefinition,
  OsSettings,
  VfsNode,
  WallpaperOption,
} from "./types";

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: "ember",
    label: "Anka Köz",
    src: "/src/assets/images/anka_wallpaper_ember_1798552926061.jpg",
  },
  {
    id: "volcanic",
    label: "Bazalt Bakır",
    src: "/src/assets/images/anka_wallpaper_volcanic_1798552927451.jpg",
  },
  {
    id: "aurora",
    label: "Alacakaranlık",
    src: "/src/assets/images/anka_wallpaper_aurora_1798552926713.jpg",
  },
];

export const USER_AVATAR_SRC = "/src/assets/images/anka_avatar_user_1798552926918.jpg";

export const DEFAULT_SETTINGS: OsSettings = {
  wallpaperId: "ember",
  animatedBorders: true,
  accentIntensity: "vivid",
  userName: "Anka Kullanıcısı",
  browserHomeUrl: "anka://newtab",
};

export const DEFAULT_EXTENSIONS: BrowserExtension[] = [
  {
    id: "adshield",
    name: "Anka AdShield",
    description: "Dahili sayfalarda ve önizlemelerde izleyici ve dikkat dağıtıcı reklamları engeller.",
    version: "2.4.0",
    enabled: true,
    pinned: true,
    category: "Gizlilik",
    iconKey: "shield",
  },
  {
    id: "dark-mode",
    name: "Karanlık Okuyucu",
    description: "Tarayıcı içindeki açık sayfaları AnkaOS X gece temasına uyumlu hale getirir.",
    version: "1.8.2",
    enabled: true,
    pinned: true,
    category: "Görünüm",
    iconKey: "moon",
  },
  {
    id: "quick-note",
    name: "Hızlı Web Notu",
    description: "Gezdiğiniz sayfayla ilgili anlık not alın ve doğrudan /belgeler klasörüne kaydedin.",
    version: "1.2.0",
    enabled: true,
    pinned: true,
    category: "Verimlilik",
    iconKey: "sticky",
  },
  {
    id: "source-inspector",
    name: "Kaynak İnceleyici",
    description: "Sayfa kaynağını görüntüler ve tek tıkla AnkaCode Stüdyo'ya aktarır.",
    version: "3.0.1",
    enabled: true,
    pinned: true,
    category: "Geliştirici",
    iconKey: "code",
  },
];

const APP_CALC_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #110F0E; color: #F5EFEA; display: flex; flex-direction: column; height: 100vh; padding: 14px; }
  .display { background: #1A1614; border: 1px solid rgba(255,107,26,0.35); border-radius: 12px; padding: 16px; text-align: right; margin-bottom: 12px; }
  .expr { font-size: 13px; color: #A69588; min-height: 18px; font-variant-numeric: tabular-nums; }
  .val { font-size: 34px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; flex: 1; }
  button { border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; background: #1E1A17; color: #F5EFEA; font-size: 18px; font-weight: 600; cursor: pointer; transition: 120ms ease; }
  button:hover { background: #2B241F; }
  .op { color: #FF9A3C; background: #241C16; }
  .eq { background: linear-gradient(135deg, #FF6B1A, #D9450B); color: #fff; border: none; }
  .eq:hover { filter: brightness(1.08); }
  .clear { color: #FF785A; }
  .span2 { grid-column: span 2; }
</style>
</head>
<body>
  <div class="display">
    <div class="expr" id="expr"></div>
    <div class="val" id="val">0</div>
  </div>
  <div class="grid">
    <button class="clear" onclick="clr()">C</button>
    <button class="op" onclick="del()">⌫</button>
    <button class="op" onclick="add('%')">%</button>
    <button class="op" onclick="add('/')">÷</button>
    <button onclick="add('7')">7</button>
    <button onclick="add('8')">8</button>
    <button onclick="add('9')">9</button>
    <button class="op" onclick="add('*')">×</button>
    <button onclick="add('4')">4</button>
    <button onclick="add('5')">5</button>
    <button onclick="add('6')">6</button>
    <button class="op" onclick="add('-')">−</button>
    <button onclick="add('1')">1</button>
    <button onclick="add('2')">2</button>
    <button onclick="add('3')">3</button>
    <button class="op" onclick="add('+')">+</button>
    <button class="span2" onclick="add('0')">0</button>
    <button onclick="add('.')">.</button>
    <button class="eq" onclick="calc()">=</button>
  </div>
  <script>
    let current = "";
    const valEl = document.getElementById("val");
    const exprEl = document.getElementById("expr");
    function render() { valEl.textContent = current || "0"; }
    function add(ch) { current += ch; render(); }
    function clr() { current = ""; exprEl.textContent = ""; render(); }
    function del() { current = current.slice(0, -1); render(); }
    function calc() {
      if (!current) return;
      try {
        if (!/^[0-9+\\-*/().% ]+$/.test(current)) throw new Error("Geçersiz");
        exprEl.textContent = current + " =";
        const result = Function('"use strict";return (' + current + ')')();
        current = String(Number.isFinite(result) ? +result.toFixed(8) : "Hata");
        render();
      } catch {
        valEl.textContent = "Hata";
        current = "";
      }
    }
    window.addEventListener("keydown", (e) => {
      if (/[0-9+\\-*/.%]/.test(e.key)) add(e.key);
      else if (e.key === "Enter") calc();
      else if (e.key === "Backspace") del();
      else if (e.key === "Escape") clr();
    });
  </script>
</body>
</html>`;

const APP_TIMER_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #110F0E; color: #F5EFEA; padding: 20px; display: flex; flex-direction: column; height: 100vh; }
  .tabs { display: flex; gap: 6px; background: #1B1715; padding: 4px; border-radius: 10px; margin-bottom: 20px; }
  .tabs button { flex: 1; background: transparent; border: none; color: #9E8D80; padding: 8px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  .tabs button.active { background: #FF6B1A; color: #fff; }
  .clock { text-align: center; margin: 18px 0; font-size: 52px; font-weight: 700; font-family: 'JetBrains Mono', monospace; color: #FFB06A; font-variant-numeric: tabular-nums; }
  .controls { display: flex; gap: 10px; justify-content: center; margin-bottom: 18px; }
  .btn { padding: 10px 20px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: #211C19; color: #fff; font-weight: 600; cursor: pointer; }
  .btn.primary { background: #FF6B1A; border: none; }
  .laps { flex: 1; overflow-y: auto; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 10px; }
  .lap { display: flex; justify-content: space-between; padding: 6px 4px; font-size: 13px; border-bottom: 1px solid rgba(255,255,255,0.05); font-family: monospace; color: #CBB9AC; }
</style>
</head>
<body>
  <div class="tabs">
    <button id="t-sw" class="active" onclick="setMode('sw')">Kronometre</button>
    <button id="t-pomo" onclick="setMode('pomo')">Odak (25 dk)</button>
  </div>
  <div class="clock" id="display">00:00.00</div>
  <div class="controls">
    <button class="btn primary" id="startBtn" onclick="toggle()">Başlat</button>
    <button class="btn" onclick="lapOrReset()">Tur</button>
    <button class="btn" onclick="resetAll()">Sıfırla</button>
  </div>
  <div class="laps" id="laps"></div>
  <script>
    let mode = "sw", running = false, timer = null, elapsed = 0, pomoLeft = 25 * 60 * 1000, laps = [];
    const disp = document.getElementById("display"), startBtn = document.getElementById("startBtn"), lapsEl = document.getElementById("laps");
    function fmt(ms, showCs = true) {
      const totalSec = Math.floor(ms / 1000);
      const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
      const s = String(totalSec % 60).padStart(2, "0");
      if (!showCs) return m + ":" + s;
      const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, "0");
      return m + ":" + s + "." + cs;
    }
    function render() {
      disp.textContent = mode === "sw" ? fmt(elapsed, true) : fmt(Math.max(0, pomoLeft), false);
    }
    function setMode(m) {
      if (running) toggle();
      mode = m;
      document.getElementById("t-sw").classList.toggle("active", m === "sw");
      document.getElementById("t-pomo").classList.toggle("active", m === "pomo");
      render();
    }
    function toggle() {
      running = !running;
      startBtn.textContent = running ? "Duraklat" : "Devam";
      if (running) {
        let last = Date.now();
        timer = setInterval(() => {
          const now = Date.now(), dt = now - last; last = now;
          if (mode === "sw") elapsed += dt;
          else { pomoLeft -= dt; if (pomoLeft <= 0) { pomoLeft = 0; toggle(); window.AnkaOS?.notify("Odak süresi tamamlandı!"); } }
          render();
        }, 40);
      } else {
        clearInterval(timer);
      }
    }
    function lapOrReset() {
      if (mode !== "sw" || elapsed === 0) return;
      laps.unshift(fmt(elapsed, true));
      lapsEl.innerHTML = laps.map((l, i) => '<div class="lap"><span>Tur #' + (laps.length - i) + '</span><span>' + l + '</span></div>').join("");
    }
    function resetAll() {
      running = false; clearInterval(timer); startBtn.textContent = "Başlat";
      elapsed = 0; pomoLeft = 25 * 60 * 1000; laps = []; lapsEl.innerHTML = "";
      render();
    }
    render();
  </script>
</body>
</html>`;

const APP_NOTES_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #12100F; color: #F5EFEA; display: flex; flex-direction: column; height: 100vh; }
  header { padding: 10px 14px; display: flex; gap: 8px; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08); }
  input { flex: 1; background: #1C1816; border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 7px 10px; border-radius: 8px; font-size: 13px; }
  button { background: #FF6B1A; color: #fff; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px; }
  main { flex: 1; display: grid; grid-template-columns: 1fr 1fr; }
  textarea { background: #12100F; color: #F5EFEA; border: none; border-right: 1px solid rgba(255,255,255,0.08); padding: 14px; font-family: 'JetBrains Mono', monospace; font-size: 13px; resize: none; outline: none; line-height: 1.6; }
  .preview { padding: 14px 18px; overflow-y: auto; line-height: 1.65; font-size: 14px; }
  .preview h1, .preview h2 { color: #FF9A3C; margin-top: 0; }
  .preview code { background: #241D18; padding: 2px 6px; border-radius: 4px; color: #FFB37A; }
</style>
</head>
<body>
  <header>
    <input id="fname" value="hizli-not.md" />
    <button onclick="saveToOs()">Belgeler'e Kaydet</button>
  </header>
  <main>
    <textarea id="src"># AnkaOS X Notları

Bugün yapılacaklar:
- AnkaCode Stüdyo'da yeni uygulama yaz
- **Anka Mağaza** üzerinde yayınla
- \`AnkaAI\` ile kod optimizasyonu dene</textarea>
    <div class="preview" id="prev"></div>
  </main>
  <script>
    const src = document.getElementById("src"), prev = document.getElementById("prev");
    function render() {
      const escaped = src.value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      prev.innerHTML = escaped
        .replace(/^## (.+)$/gm, "<h2>$1</h2>")
        .replace(/^# (.+)$/gm, "<h1>$1</h1>")
        .replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>")
        .replace(/\`(.+?)\`/g, "<code>$1</code>")
        .replace(/^- (.+)$/gm, "• $1<br/>")
        .replace(/\\n/g, "<br/>");
    }
    function saveToOs() {
      const name = document.getElementById("fname").value.trim() || "not.md";
      window.AnkaOS?.saveFile("/belgeler/" + name, src.value);
      window.AnkaOS?.notify(name + " /belgeler klasörüne kaydedildi.");
    }
    src.addEventListener("input", render);
    render();
  </script>
</body>
</html>`;

const APP_COLOR_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #12100F; color: #F5EFEA; padding: 18px; display: flex; flex-direction: column; gap: 14px; height: 100vh; }
  .preview { height: 150px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.12); display: flex; align-items: flex-end; padding: 14px; }
  .code { background: #1C1715; border: 1px solid rgba(255,255,255,0.08); padding: 10px 12px; border-radius: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #FFBA7A; word-break: break-all; }
  .row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
  label { font-size: 12px; color: #A69588; display: flex; flex-direction: column; gap: 6px; }
  input[type="color"] { width: 100%; height: 40px; border: none; border-radius: 8px; background: transparent; cursor: pointer; }
  input[type="range"] { width: 100%; accent-color: #FF6B1A; }
  button { background: #FF6B1A; color: #fff; border: none; padding: 10px 14px; border-radius: 10px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <div class="preview" id="box"></div>
  <div class="row">
    <label>Başlangıç Rengi<input type="color" id="c1" value="#ff6b1a" /></label>
    <label>Bitiş Rengi<input type="color" id="c2" value="#c72c08" /></label>
    <label>Açı (<span id="angLbl">135</span>°)<input type="range" id="ang" min="0" max="360" value="135" /></label>
  </div>
  <div class="code" id="css"></div>
  <button onclick="copyCss()">CSS Kodunu Kopyala</button>
  <script>
    const c1 = document.getElementById("c1"), c2 = document.getElementById("c2"), ang = document.getElementById("ang");
    const box = document.getElementById("box"), css = document.getElementById("css"), angLbl = document.getElementById("angLbl");
    function update() {
      angLbl.textContent = ang.value;
      const g = "linear-gradient(" + ang.value + "deg, " + c1.value + ", " + c2.value + ")";
      box.style.background = g;
      css.textContent = "background: " + g + ";";
    }
    function copyCss() {
      navigator.clipboard?.writeText(css.textContent);
      window.AnkaOS?.notify("CSS gradyanı panoya kopyalandı.");
    }
    [c1, c2, ang].forEach(el => el.addEventListener("input", update));
    update();
  </script>
</body>
</html>`;

const APP_JSON_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #12100F; color: #F5EFEA; padding: 14px; display: flex; flex-direction: column; gap: 10px; height: 100vh; }
  .bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  button { background: #231D19; border: 1px solid rgba(255,255,255,0.1); color: #F5EFEA; padding: 7px 12px; border-radius: 8px; font-weight: 600; font-size: 12px; cursor: pointer; }
  button.primary { background: #FF6B1A; border: none; color: #fff; }
  textarea { flex: 1; background: #191513; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; color: #FFE1C7; font-family: 'JetBrains Mono', monospace; font-size: 13px; padding: 12px; resize: none; outline: none; }
  .status { font-size: 12px; color: #A69588; }
</style>
</head>
<body>
  <div class="bar">
    <button class="primary" onclick="formatJson()">Biçimlendir</button>
    <button onclick="minifyJson()">Sıkıştır</button>
    <button onclick="validateJson()">Doğrula</button>
    <span class="status" id="st">Hazır</span>
  </div>
  <textarea id="ta">{"os":"AnkaOS X","ai":"Gemini 3.5 Flash Lite","features":["AnkaCode","Terminal","Tarayıcı","Mağaza","Paint"]}</textarea>
  <script>
    const ta = document.getElementById("ta"), st = document.getElementById("st");
    function parse() { return JSON.parse(ta.value); }
    function formatJson() {
      try { ta.value = JSON.stringify(parse(), null, 2); st.textContent = "Biçimlendirildi."; st.style.color = "#4ade80"; }
      catch (e) { st.textContent = "Hata: " + e.message; st.style.color = "#f87171"; }
    }
    function minifyJson() {
      try { ta.value = JSON.stringify(parse()); st.textContent = "Sıkıştırıldı."; st.style.color = "#4ade80"; }
      catch (e) { st.textContent = "Hata: " + e.message; st.style.color = "#f87171"; }
    }
    function validateJson() {
      try { const d = parse(); st.textContent = "Geçerli JSON (" + Object.keys(d).length + " kök anahtar)"; st.style.color = "#4ade80"; }
      catch (e) { st.textContent = "Geçersiz: " + e.message; st.style.color = "#f87171"; }
    }
  </script>
</body>
</html>`;

const APP_SYNTH_CODE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; background: #12100F; color: #F5EFEA; padding: 16px; display: flex; flex-direction: column; gap: 14px; height: 100vh; justify-content: center; }
  h2 { margin: 0; font-size: 16px; color: #FF9A3C; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .pad { aspect-ratio: 1; background: #1F1A17; border: 1px solid rgba(255,107,26,0.3); border-radius: 12px; color: #F5EFEA; font-weight: 700; font-size: 13px; cursor: pointer; transition: 90ms ease; }
  .pad:active, .pad.hit { background: linear-gradient(135deg, #FF6B1A, #D93B0E); transform: scale(0.95); color: #fff; }
  p { margin: 0; font-size: 12px; color: #9E8D80; }
</style>
</head>
<body>
  <h2>Anka Ritim & Synth Pad</h2>
  <div class="grid" id="grid"></div>
  <p>Tıklayın veya klavyeden A, S, D, F, J, K, L, ; tuşlarını kullanın.</p>
  <script>
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [
      { label: "Kick", key: "a", type: "sine", freq: 110, dur: 0.25 },
      { label: "Sub", key: "s", type: "triangle", freq: 65, dur: 0.35 },
      { label: "C3", key: "d", type: "sawtooth", freq: 130.8, dur: 0.22 },
      { label: "E3", key: "f", type: "triangle", freq: 164.8, dur: 0.25 },
      { label: "G3", key: "j", type: "triangle", freq: 196.0, dur: 0.25 },
      { label: "A3", key: "k", type: "sine", freq: 220.0, dur: 0.3 },
      { label: "C4", key: "l", type: "sine", freq: 261.6, dur: 0.3 },
      { label: "E4", key: ";", type: "triangle", freq: 329.6, dur: 0.32 }
    ];
    function play(n, el) {
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, ctx.currentTime);
      if (n.label === "Kick") osc.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.28, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + n.dur);
      if (el) { el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 120); }
    }
    const grid = document.getElementById("grid");
    notes.forEach(n => {
      const b = document.createElement("button");
      b.className = "pad"; b.textContent = n.label + " (" + n.key.toUpperCase() + ")";
      b.onclick = () => play(n, b);
      n.el = b; grid.appendChild(b);
    });
    window.addEventListener("keydown", e => {
      const n = notes.find(x => x.key === e.key.toLowerCase());
      if (n) play(n, n.el);
    });
  </script>
</body>
</html>`;

export const BUILTIN_STORE_APPS: CustomAppDefinition[] = [
  {
    id: "hesap-makinesi",
    name: "Hesap Makinesi",
    shortDesc: "Klavye destekli hızlı, sade ve hassas masaüstü hesap makinesi.",
    category: "Araçlar",
    author: "Anka Ekibi",
    version: "1.4.0",
    iconKey: "calculator",
    code: APP_CALC_CODE,
    sourcePath: "/sistem/uygulamalar/hesap-makinesi.html",
    sizeLabel: "24 KB",
  },
  {
    id: "odak-kronometre",
    name: "Odak & Kronometre",
    shortDesc: "Pomodoro odak zamanlayıcısı ve tur kayıtlı hassas kronometre.",
    category: "Üretkenlik",
    author: "Anka Ekibi",
    version: "1.2.1",
    iconKey: "clock",
    code: APP_TIMER_CODE,
    sourcePath: "/sistem/uygulamalar/odak-kronometre.html",
    sizeLabel: "19 KB",
  },
  {
    id: "markdown-not",
    name: "Markdown Notlar",
    shortDesc: "Canlı önizlemeli not editörü. Tek tıkla /belgeler klasörüne kaydeder.",
    category: "Üretkenlik",
    author: "Anka Ekibi",
    version: "2.0.0",
    iconKey: "filetext",
    code: APP_NOTES_CODE,
    sourcePath: "/sistem/uygulamalar/markdown-not.html",
    sizeLabel: "31 KB",
  },
  {
    id: "renk-studyosu",
    name: "Turuncu Palet Stüdyosu",
    shortDesc: "CSS gradyan ve renk uyumu oluşturucu, tek tıkla kopyala.",
    category: "Geliştirici",
    author: "Anka Ekibi",
    version: "1.1.0",
    iconKey: "palette",
    code: APP_COLOR_CODE,
    sourcePath: "/sistem/uygulamalar/renk-studyosu.html",
    sizeLabel: "16 KB",
  },
  {
    id: "json-araclari",
    name: "JSON Araçları",
    shortDesc: "JSON verilerini doğrulayın, biçimlendirin ve sıkıştırın.",
    category: "Geliştirici",
    author: "Anka Ekibi",
    version: "1.5.2",
    iconKey: "braces",
    code: APP_JSON_CODE,
    sourcePath: "/sistem/uygulamalar/json-araclari.html",
    sizeLabel: "22 KB",
  },
  {
    id: "anka-ritim",
    name: "Anka Ritim Pad",
    shortDesc: "Web Audio API ile gerçek zamanlı ses üreten 8 pad'li mini synthesizer.",
    category: "Medya",
    author: "Anka Ses Lab",
    version: "1.0.4",
    iconKey: "music",
    code: APP_SYNTH_CODE,
    sourcePath: "/sistem/uygulamalar/anka-ritim.html",
    sizeLabel: "28 KB",
  },
];

export const INITIAL_INSTALLED_STORE_IDS = ["hesap-makinesi", "markdown-not"];

const SAMPLE_HTML_APP = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #100E0D;
      color: #F5EFEA;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .panel {
      width: 100%;
      max-width: 460px;
      padding: 28px;
      border-radius: 18px;
      background: #1A1614;
      border: 1px solid rgba(255, 107, 26, 0.45);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      text-align: center;
    }
    h1 { margin: 0 0 8px; font-size: 26px; color: #FF9A3C; }
    p { margin: 0 0 20px; color: #C2B0A2; line-height: 1.55; font-size: 14px; }
    .count { font-size: 46px; font-weight: 700; font-family: monospace; margin: 12px 0 20px; color: #fff; }
    .actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
    button {
      border: none;
      border-radius: 10px;
      padding: 10px 18px;
      font-weight: 600;
      cursor: pointer;
      background: linear-gradient(135deg, #FF6B1A, #D9450B);
      color: white;
    }
    button.alt { background: #2A231E; color: #F5EFEA; border: 1px solid rgba(255,255,255,0.12); }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Merhaba AnkaOS X!</h1>
    <p>Bu uygulama <strong>AnkaCode Stüdyo</strong> içinden çalıştırıldı. Kodu değiştirip tekrar Çalıştır'a basabilir veya Mağaza'ya ekleyebilirsiniz.</p>
    <div class="count" id="c">0</div>
    <div class="actions">
      <button onclick="inc()">Artır (+1)</button>
      <button class="alt" onclick="saveLog()">Belgelere Kaydet</button>
      <button class="alt" onclick="ping()">Bildirim Gönder</button>
    </div>
  </div>
  <script>
    let count = 0;
    function inc() {
      count++;
      document.getElementById("c").textContent = count;
    }
    function ping() {
      window.AnkaOS?.notify("Özel uygulama sayaç değeri: " + count);
    }
    function saveLog() {
      window.AnkaOS?.saveFile("/belgeler/sayac-kaydi.txt", "AnkaOS X Sayaç Değeri: " + count);
    }
  </script>
</body>
</html>`;

const SAMPLE_JS_SCRIPT = `// Anka Terminal'de çalışacak örnek JavaScript betiği
console.log("AnkaOS X betik motoru başlatıldı.");
const ozellikler = ["AnkaCode Stüdyo", "Anka Terminal", "Anka Mağaza", "Anka Paint", "AnkaAI"];
ozellikler.forEach((ad, i) => {
  console.log((i + 1) + ". Modül hazır -> " + ad);
});
console.log("Toplam " + ozellikler.length + " modül doğrulandı.");`;

export function createSeedVfs(): VfsNode[] {
  const now = Date.now();
  const makeFolder = (id: string, name: string, parentId: string | null): VfsNode => ({
    id,
    name,
    type: "folder",
    parentId,
    size: 0,
    createdAt: now,
    updatedAt: now,
  });

  const makeFile = (
    id: string,
    name: string,
    parentId: string,
    content: string,
    mimeType: string
  ): VfsNode => ({
    id,
    name,
    type: "file",
    parentId,
    content,
    mimeType,
    size: new Blob([content]).size,
    createdAt: now,
    updatedAt: now,
  });

  return [
    makeFolder("root", "/", null),
    makeFolder("desktop", "masaüstü", "root"),
    makeFolder("documents", "belgeler", "root"),
    makeFolder("pictures", "resimler", "root"),
    makeFolder("downloads", "indirilenler", "root"),
    makeFolder("projects", "projeler", "root"),
    makeFolder("system", "sistem", "root"),
    makeFolder("apps", "uygulamalar", "system"),
    makeFolder("trash", "çöp", "root"),

    makeFile(
      "f-welcome",
      "hosgeldiniz.txt",
      "desktop",
      "AnkaOS X'e hoş geldiniz!\n\n- Sol görev çubuğundan tüm uygulamalara erişebilirsiniz.\n- AnkaCode Stüdyo'da yazdığınız HTML/JS uygulamaları doğrudan masaüstünde çalışır.\n- Anka Tarayıcı'daki uzantılar ve indirmeler gerçek dosya sistemine (/indirilenler) bağlıdır.\n- AnkaAI (Gemini 3.5 Flash Lite) saniyeler içinde yanıt verir ve kod üretebilir.\n- Windows tek dosya .exe derlemek için 'Anka Paketleyici' uygulamasını açın.",
      "text/plain"
    ),
    makeFile(
      "f-guide",
      "anka-rehber.md",
      "documents",
      "# AnkaOS X Kullanım Rehberi\n\n## Terminal Komutları\n- `ls`, `cd`, `mkdir`, `touch`, `cat`, `rm`, `cp`, `mv`, `tree`\n- `open <uygulama|dosya>` : Doğrudan açar\n- `run /projeler/sistem-bilgi.js` : Betiği çalıştırır\n- `code /projeler/merhaba.html` : AnkaCode Stüdyo'da açar\n- `store list` / `store install <id>` : Mağaza yönetimi\n- `ai <sorunuz>` : Gemini 3.5 Flash Lite ile anında yanıt",
      "text/markdown"
    ),
    makeFile(
      "f-hello-app",
      "merhaba.html",
      "projects",
      SAMPLE_HTML_APP,
      "text/html"
    ),
    makeFile(
      "f-js-demo",
      "sistem-bilgi.js",
      "projects",
      SAMPLE_JS_SCRIPT,
      "application/javascript"
    ),
    makeFile(
      "f-app-calc",
      "hesap-makinesi.html",
      "apps",
      APP_CALC_CODE,
      "text/html"
    ),
    makeFile(
      "f-app-notes",
      "markdown-not.html",
      "apps",
      APP_NOTES_CODE,
      "text/html"
    ),
    makeFile(
      "f-sample-dl",
      "ankaos-electron-ozet.txt",
      "downloads",
      "AnkaOS X Electron Masaüstü Paketi Özeti\nProje kökündeki electron/ klasörünü ve npm run electron:build komutunu kullanarak tek dosya portable Windows .exe üretebilirsiniz.",
      "text/plain"
    ),
  ];
}
