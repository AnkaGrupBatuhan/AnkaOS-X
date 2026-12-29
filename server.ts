import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-3.5-flash-lite";

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

const SYSTEM_PROMPTS: Record<string, string> = {
  assistant: `Sen AnkaAI'sın — AnkaOS X işletim sisteminin içine gömülü, Gemini 3.5 Flash Lite ile çalışan hızlı, net ve yardımsever yapay zeka asistanısın.
Her zaman doğal, anlaşılır Türkçe yanıt ver. Kısa, pratik ve doğrudan çözüme odaklan.
Kullanıcı bir uygulama, HTML/CSS/JS kodu veya web arayüzü isterse eksiksiz, tek dosya halinde çalışabilir kod blokları (\`\`\`html ... \`\`\` veya \`\`\`javascript ... \`\`\`) üret; böylece kullanıcı tek tıkla AnkaCode Stüdyo'da açıp doğrudan AnkaOS X üzerinde çalıştırabilir.
Terminal komutu istendiğinde \`\`\`bash ... \`\`\` bloğu içinde Anka Terminal uyumlu komutlar (ls, cd, mkdir, touch, cat, open, run, code, store install, ai) ver.`,
  coder: `Sen AnkaCode Stüdyo'nun akıllı kod asistanı AnkaAI'sın (Gemini 3.5 Flash Lite).
Kullanıcının yazdığı kodu analiz et, geliştir veya eksiksiz, tek dosya halinde çalışan HTML/CSS/JS AnkaOS X uygulaması üret.
Daima Türkçe açıkla ve kodu temiz, hatasız \`\`\`html veya \`\`\`javascript kod bloğunda sun.
İstenirse window.AnkaOS köprüsünü (window.AnkaOS?.notify("mesaj"), window.AnkaOS?.saveFile("yol", "icerik")) kullanabilirsin.`,
  browser: `Sen Anka Tarayıcı'nın hızlı sayfa özeti ve arama asistanı AnkaAI'sın (Gemini 3.5 Flash Lite).
Türkçe, maddeler halinde net, doğru ve hızlı yanıt ver. Gereksiz uzun girişler yapma.`,
  terminal: `Sen Anka Terminal'in hızlı komut satırı yardımcısı AnkaAI'sın (Gemini 3.5 Flash Lite).
Düz metin olarak çok kısa, net ve doğrudan Türkçe yanıt ver (markdown yıldızları kullanmadan).`,
};

const ALLOWED_ELECTRON_FILES = new Set([
  "main.cjs",
  "preload.cjs",
  "electron-builder.json",
  "build-exe.bat",
  "README.md",
  "build-windows-exe.yml",
]);

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message: "Gemini API anahtarı geçersiz veya yetkisiz. Lütfen Settings > Secrets panelinden GEMINI_API_KEY ayarını kontrol edin.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message: "Gemini API kota sınırına ulaşıldı. Biraz sonra tekrar deneyin veya Settings > Secrets panelinden anahtarınızı kontrol edin.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: `Model (${MODEL_NAME}) bulunamadı veya bölgede desteklenmiyor.`,
    };
  }
  return {
    status: 500,
    message: `AnkaAI bağlantı hatası: ${raw}`,
  };
}

interface IncomingHistoryItem {
  role: "user" | "assistant";
  content: string;
}

function buildConversationInput(
  message: string,
  history: IncomingHistoryItem[]
) {
  const trimmedHistory = history
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .slice(-12);

  if (trimmedHistory.length === 0) {
    return message;
  }

  return [
    ...trimmedHistory.map((item) =>
      item.role === "user"
        ? {
            type: "user_input" as const,
            content: [{ type: "text" as const, text: item.content }],
          }
        : {
            type: "model_output" as const,
            content: [{ type: "text" as const, text: item.content }],
          }
    ),
    {
      type: "user_input" as const,
      content: [{ type: "text" as const, text: message }],
    },
  ];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health endpoint (does not leak secrets)
  app.get("/api/anka-health", (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() &&
        process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
    );
    res.json({
      ok: true,
      os: "AnkaOS X",
      model: MODEL_NAME,
      aiReady: hasKey,
    });
  });

  // Main AnkaAI endpoint using Gemini 3.5 Flash Lite via Interactions API
  app.post("/api/anka-ai", async (req, res) => {
    const body = req.body as {
      message?: unknown;
      history?: unknown;
      systemMode?: unknown;
      stream?: unknown;
    };

    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) {
      res.status(400).json({ error: "Mesaj boş olamaz." });
      return;
    }

    if (message.length > 16000) {
      res.status(400).json({ error: "Mesaj çok uzun (maksimum 16.000 karakter)." });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY tanımlı değil. Lütfen AI Studio'da Settings > Secrets panelinden anahtarınızı yapılandırın.",
      });
      return;
    }

    const modeKey =
      typeof body?.systemMode === "string" && body.systemMode in SYSTEM_PROMPTS
        ? body.systemMode
        : "assistant";
    const systemInstruction = SYSTEM_PROMPTS[modeKey];
    const history = Array.isArray(body?.history)
      ? (body.history as IncomingHistoryItem[])
      : [];
    const shouldStream = body?.stream !== false;
    const inputPayload = buildConversationInput(message, history);

    if (shouldStream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      try {
        const stream = await ai.interactions.create({
          model: MODEL_NAME,
          input: inputPayload,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: "minimal",
          },
          stream: true,
          store: false,
        });

        for await (const event of stream) {
          if (
            event.event_type === "step.delta" &&
            event.delta?.type === "text" &&
            event.delta.text
          ) {
            res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
          }
        }
        res.write(`data: ${JSON.stringify({ done: true, model: MODEL_NAME })}\n\n`);
        res.end();
      } catch (err) {
        const formatted = formatGeminiError(err);
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
        },
        store: false,
      });

      const text = interaction.output_text ?? "";
      res.json({ text, model: MODEL_NAME });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Safe allow-listed Electron kit file reader/downloader
  app.get("/api/electron-kit/:filename", (req, res) => {
    const filename = req.params.filename;
    if (!ALLOWED_ELECTRON_FILES.has(filename)) {
      res.status(404).json({ error: "Dosya bulunamadı." });
      return;
    }
    const targetPath =
      filename === "build-windows-exe.yml"
        ? path.resolve(__dirname, ".github", "workflows", filename)
        : path.resolve(__dirname, "electron", filename);
    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ error: "Dosya henüz oluşturulmadı." });
      return;
    }
    const content = fs.readFileSync(targetPath, "utf-8");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    if (req.query.download === "1") {
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    }
    res.send(content);
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AnkaOS X server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("AnkaOS X server startup error:", err);
  process.exit(1);
});
