import React, { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useOs } from "../os/OsContext";

interface TerminalConsoleProps {
  compact?: boolean;
  onAfterRun?: () => void;
}

export function TerminalConsole({ compact = false }: TerminalConsoleProps) {
  const {
    terminalLines,
    terminalCwd,
    terminalHistory,
    terminalBusy,
    executeCommand,
    clearTerminal,
  } = useOs();

  const [input, setInput] = useState("");
  const [historyIdx, setHistoryIdx] = useState(-1);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLines, terminalBusy]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput("");
    setHistoryIdx(-1);
    await executeCommand(cmd);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (terminalHistory.length === 0) return;
      const nextIdx = Math.min(historyIdx + 1, terminalHistory.length - 1);
      setHistoryIdx(nextIdx);
      setInput(terminalHistory[nextIdx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput("");
        return;
      }
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setInput(terminalHistory[nextIdx]);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={`w-full h-full flex flex-col bg-[#0C0A09] font-mono text-[#EFE6DE] ${
        compact ? "text-[12px]" : "text-[13px]"
      }`}
    >
      {/* Subtle bar */}
      <div className="h-8 px-3 border-b border-white/8 flex items-center justify-between bg-[#14100E] shrink-0">
        <span className="text-[11px] text-[#B59F8E] truncate">
          Anka Terminal · {terminalCwd}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              executeCommand("help");
            }}
            className="text-[11px] text-[#C8B5A6] hover:text-[#FF9A3C] transition-colors"
          >
            help
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearTerminal();
            }}
            title="Temizle"
            aria-label="Terminali Temizle"
            className="text-[#9E8B7C] hover:text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Output */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1.5 anka-scroll select-text">
        {terminalLines.map((line) => {
          if (line.type === "input") {
            return (
              <div key={line.id} className="whitespace-pre-wrap break-words">
                <span className="text-[#FF7A1A] font-semibold">anka</span>
                <span className="text-[#7E6D61]">:</span>
                <span className="text-[#FFB06A]">{line.cwd}</span>
                <span className="text-[#9E8D80]">$ </span>
                <span className="text-white">{line.text}</span>
              </div>
            );
          }
          const color =
            line.type === "error"
              ? "text-red-400"
              : line.type === "success"
              ? "text-emerald-300"
              : line.type === "ai"
              ? "text-[#FFD0A3]"
              : "text-[#D9CCC2]";
          return (
            <div key={line.id} className={`whitespace-pre-wrap break-words leading-relaxed ${color}`}>
              {line.text}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Prompt */}
      <form
        onSubmit={handleSubmit}
        className="px-3 py-2 border-t border-white/8 bg-[#100D0B] flex items-center gap-1.5 shrink-0"
      >
        <span className="text-[#FF7A1A] font-semibold whitespace-nowrap">anka</span>
        <span className="text-[#7E6D61]">:</span>
        <span className="text-[#FFB06A] whitespace-nowrap max-w-[160px] truncate">
          {terminalCwd}
        </span>
        <span className="text-[#9E8D80]">$</span>
        <input
          ref={inputRef}
          type="text"
          disabled={terminalBusy}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={terminalBusy ? "AnkaAI yanıtlıyor..." : "Komut yazın (ör: ls, run merhaba.html, ai merhaba)"}
          className="flex-1 min-w-0 bg-transparent border-none text-white placeholder-[#6F5F53] focus:outline-none"
        />
      </form>
    </div>
  );
}

export function TerminalApp() {
  return <TerminalConsole />;
}
