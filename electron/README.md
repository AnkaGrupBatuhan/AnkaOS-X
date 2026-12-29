# AnkaOS X — Electron + Chromium Tek Dosya (.EXE) Kurulumu

Bu klasör, **AnkaOS X** arayüzünü **Chromium (Electron)** içine gömerek tek dosya taşınabilir Windows uygulaması (`AnkaOS-X-Portable.exe`) olarak paketlemek için gerekli tüm yapılandırmayı içerir.

## Hızlı Derleme (Windows)

1. Proje dosyalarını bilgisayarınıza alın ve Node.js 20+ kurulu olduğundan emin olun.
2. `electron/build-exe.bat` dosyasına çift tıklayın **veya** terminalde şu komutu çalıştırın:

```bash
npm install
npm install --save-dev electron electron-builder
npm run build
npx electron-builder --win portable --config electron/electron-builder.json
```

3. Derleme bittiğinde tek dosya çalıştırılabilir uygulama burada oluşur:
   `release/AnkaOS-X-Portable.exe`

## Gemini 3.5 Flash Lite (AnkaAI)

Masaüstü `.exe` sürümünde AnkaAI sohbetinin çalışması için çalışan sunucu adresini `ANKA_START_URL` ortam değişkeniyle bağlayabilir veya yerel `server.ts` sürecinde `GEMINI_API_KEY` tanımlayabilirsiniz.
