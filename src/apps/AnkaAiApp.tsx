import React, { useEffect, useRef, useState } from "react";
import { Code2, Play, Send, Sparkles, Terminal as TerminalIcon, Trash2 } from "lucide-react";
import { AiChatMessage, askAnkaAiStream } from "../os/aiClient";
import { useOs } from "../os/OsContext";
import { WindowState } from "../os/types";

interface UiMessage extends AiChatMessage {
  id: string;
  error?: boolean;
}

function extractCodeBlocks(text: string): { lang: string; code: string }[] {
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const out: { lang: string; code: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    out.push({
      lang: (match[1] || "txt").toLowerCase(),
      code: match[2].trim(),
    });
  }
  return out;
}

export function AnkaAiApp({ win }: { win: WindowState }) {
  const { openApp, runHtmlInWindow, executeCommand, writeFile, notify } = useOs();
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Merhaba! Ben **AnkaAI**. Gemini 3.5 Flash Lite ile anında yanıt veririm.\n\nBenden uygulama kodu yazmamı, terminal komutu üretmemi veya dosya sistemi üzerinde yardım etmemi isteyebilirsin.",
    },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const sentInitialRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || streaming) return;
    if (!textOverride) setInput("");

    const userMsg: UiMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: prompt,
    };
    const botId = `a-${Date.now() + 1}`;
    const botPlaceholder: UiMessage = {
      id: botId,
      role: "assistant",
      content: "",
    };

    const historyForApi: AiChatMessage[] = messages
      .filter((m) => m.id !== "welcome" && !m.error && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, botPlaceholder]);
    setStreaming(true);

    try {
      await askAnkaAiStream({
        message: prompt,
        history: historyForApi,
        systemMode: "assistant",
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId ? { ...m, content: m.content + chunk } : m
            )
          );
        },
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Bilinmeyen hata";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, content: errMsg, error: true } : m
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  useEffect(() => {
    if (win.payload?.initialPrompt && !sentInitialRef.current) {
      sentInitialRef.current = true;
      void sendMessage(win.payload.initialPrompt);
    }
  }, [win.payload?.initialPrompt]);

  const QUICK_PROMPTS = [
    "AnkaOS X için turuncu temalı mini bir hava durumu / sayaç HTML uygulaması yaz",
    "Dosya sisteminde /projeler klasörünü kontrol edecek terminal komutlarını listele",
    "Electron ile tek dosya portable .exe oluşturma adımlarını özetle",
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#110E0D] text-[#F5EFEA]">
      {/* Header */}
      <div className="h-11 px-4 border-b border-white/8 bg-[#171210] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FF9A3C]" />
          <span className="text-[13px] font-semibold text-white">AnkaAI</span>
          <span className="text-[11px] text-[#9E8B7C]">· Gemini 3.5 Flash Lite</span>
        </div>
        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: "welcome-reset",
                role: "assistant",
                content: "Sohbet temizlendi. Nasıl yardımcı olabilirim?",
              },
            ])
          }
          title="Sohbeti Temizle"
          className="p-1.5 rounded-md text-[#A89688] hover:text-white hover:bg-white/8"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 anka-scroll">
        {messages.map((msg) => {
          const blocks = msg.role === "assistant" && !msg.error ? extractCodeBlocks(msg.content) : [];
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-[#FF6B1A] to-[#D9450B] text-white"
                    : msg.error
                    ? "bg-red-950/60 border border-red-500/40 text-red-200"
                    : "bg-[#1B1613] border border-white/8 text-[#F2E9E1]"
                }`}
              >
                {msg.content || (streaming ? "Yazıyor..." : "")}
              </div>

              {/* Actionable buttons for generated code blocks */}
              {blocks.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[90%]">
                  {blocks.map((blk, idx) => {
                    const isHtml = blk.lang === "html" || blk.code.includes("<html");
                    const isBash = blk.lang === "bash" || blk.lang === "sh" || blk.lang === "shell";
                    const ext = isHtml ? "html" : blk.lang === "javascript" || blk.lang === "js" ? "js" : "txt";
                    return (
                      <div key={idx} className="flex items-center gap-1.5 flex-wrap">
                        {isHtml && (
                          <button
                            type="button"
                            onClick={() => runHtmlInWindow("AnkaAI Uygulaması", blk.code)}
                            className="px-2.5 py-1 rounded-lg bg-[#FF6B1A] text-white text-[11px] font-medium flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Doğrudan Çalıştır
                          </button>
                        )}
                        {isBash && (
                          <button
                            type="button"
                            onClick={async () => {
                              const firstCmd = blk.code
                                .split("\n")
                                .map((l) => l.trim())
                                .find((l) => l && !l.startsWith("#"));
                              if (firstCmd) {
                                openApp("terminal");
                                await executeCommand(firstCmd);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#261D17] border border-[#FF6B1A]/40 text-[#FFB06A] text-[11px] flex items-center gap-1"
                          >
                            <TerminalIcon className="w-3 h-3" />
                            Terminalde Çalıştır
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const targetPath = `/projeler/ankaai-${Date.now().toString(36).slice(-4)}.${ext}`;
                            writeFile(targetPath, blk.code);
                            openApp("code", { payload: { filePath: targetPath, code: blk.code } });
                            notify(`${targetPath} AnkaCode Stüdyo'da açıldı.`, "AnkaAI", "success");
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#241D19] hover:bg-[#312620] border border-white/10 text-[#E6D9CE] text-[11px] flex items-center gap-1"
                        >
                          <Code2 className="w-3 h-3 text-[#FF9A3C]" />
                          AnkaCode'da Aç ({blk.lang})
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {messages.length === 1 && (
          <div className="pt-2 space-y-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="w-full text-left px-3 py-2 rounded-xl bg-[#181310] hover:bg-[#241C17] border border-white/8 text-[12px] text-[#D8C9BD] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-3 border-t border-white/8 bg-[#15110F] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          disabled={streaming}
          onChange={(e) => setInput(e.target.value)}
          placeholder="AnkaAI'ye bir soru sorun veya uygulama kodu isteyin..."
          className="flex-1 px-3 py-2 rounded-xl bg-[#0D0A09] border border-white/12 text-[13px] text-white placeholder-[#827164] focus:border-[#FF6B1A] focus:outline-none"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          aria-label="Gönder"
          className="p-2.5 rounded-xl bg-gradient-to-br from-[#FF6B1A] to-[#D9450B] text-white disabled:opacity-40 hover:brightness-110 transition-all"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
