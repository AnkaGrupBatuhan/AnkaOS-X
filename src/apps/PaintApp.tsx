import React, { useEffect, useRef, useState } from "react";
import {
  Circle,
  Download,
  Eraser,
  Minus,
  PaintBucket,
  PenTool,
  Redo2,
  Save,
  SprayCan,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { useOs } from "../os/OsContext";

type Tool = "brush" | "eraser" | "line" | "rect" | "circle" | "spray" | "fill";

const PALETTE = [
  "#FF6B1A",
  "#FF9A3C",
  "#FFD166",
  "#EF476F",
  "#F5EFEA",
  "#110F0E",
  "#38BDF8",
  "#34D399",
  "#A78BFA",
  "#94A3B8",
  "#DC2626",
  "#7C2D12",
];

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b, 255];
}

export function PaintApp() {
  const { writeFile, notify } = useOs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const drawingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });

  const [tool, setTool] = useState<Tool>("brush");
  const [color, setColor] = useState("#FF6B1A");
  const [size, setSize] = useState(6);
  const [fileName, setFileName] = useState("cizimim.png");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#181412";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setUndoStack([canvas.toDataURL("image/png")]);
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snap = canvas.toDataURL("image/png");
    setUndoStack((prev) => [...prev.slice(-24), snap]);
    setRedoStack([]);
  };

  const restoreDataUrl = (url: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const floodFill = (sx: number, sy: number, fillHex: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const x0 = Math.floor(sx);
    const y0 = Math.floor(sy);
    if (x0 < 0 || x0 >= w || y0 < 0 || y0 >= h) return;

    const idx0 = (y0 * w + x0) * 4;
    const tR = data[idx0];
    const tG = data[idx0 + 1];
    const tB = data[idx0 + 2];
    const [fR, fG, fB] = hexToRgba(fillHex);

    if (Math.abs(tR - fR) < 4 && Math.abs(tG - fG) < 4 && Math.abs(tB - fB) < 4) return;

    const stack: [number, number][] = [[x0, y0]];
    const visited = new Uint8Array(w * h);
    const match = (i: number) =>
      Math.abs(data[i] - tR) <= 18 &&
      Math.abs(data[i + 1] - tG) <= 18 &&
      Math.abs(data[i + 2] - tB) <= 18;

    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const p = y * w + x;
      if (visited[p]) continue;
      const i = p * 4;
      if (!match(i)) continue;
      visited[p] = 1;
      data[i] = fR;
      data[i + 1] = fG;
      data[i + 2] = fB;
      data[i + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(img, 0, 0);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pt = getCoords(e);

    if (tool === "fill") {
      floodFill(pt.x, pt.y, color);
      pushHistory();
      return;
    }

    drawingRef.current = true;
    startRef.current = pt;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (tool === "brush" || tool === "eraser") {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = tool === "eraser" ? size * 2.2 : size;
      ctx.strokeStyle = tool === "eraser" ? "#181412" : color;
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pt = getCoords(e);

    if (tool === "brush" || tool === "eraser") {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      return;
    }

    if (tool === "spray") {
      ctx.fillStyle = color;
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * size * 2.4;
        ctx.fillRect(pt.x + Math.cos(ang) * rad, pt.y + Math.sin(ang) * rad, 1.5, 1.5);
      }
      return;
    }

    if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (tool === "line") {
      ctx.moveTo(startRef.current.x, startRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === "rect") {
      ctx.strokeRect(
        startRef.current.x,
        startRef.current.y,
        pt.x - startRef.current.x,
        pt.y - startRef.current.y
      );
    } else if (tool === "circle") {
      const rx = Math.abs(pt.x - startRef.current.x) / 2;
      const ry = Math.abs(pt.y - startRef.current.y) / 2;
      const cx = (startRef.current.x + pt.x) / 2;
      const cy = (startRef.current.y + pt.y) / 2;
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const onPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    snapshotRef.current = null;
    pushHistory();
  };

  const handleUndo = () => {
    if (undoStack.length <= 1) return;
    const current = undoStack[undoStack.length - 1];
    const prev = undoStack[undoStack.length - 2];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [current, ...r]);
    restoreDataUrl(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setUndoStack((s) => [...s, next]);
    restoreDataUrl(next);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#181412";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pushHistory();
  };

  const handleSaveToOs = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const clean = fileName.trim().endsWith(".png")
      ? fileName.trim()
      : `${fileName.trim() || "cizim"}.png`;
    const dataUrl = canvas.toDataURL("image/png");
    writeFile(`/resimler/${clean}`, dataUrl, "image/png");
    notify(`${clean} /resimler klasörüne kaydedildi.`, "Anka Paint", "success");
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = fileName.trim() || "anka-cizim.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const TOOLS: { id: Tool; label: string; icon: React.ReactNode }[] = [
    { id: "brush", label: "Fırça", icon: <PenTool className="w-4 h-4" /> },
    { id: "spray", label: "Sprey", icon: <SprayCan className="w-4 h-4" /> },
    { id: "fill", label: "Boya Kovası", icon: <PaintBucket className="w-4 h-4" /> },
    { id: "line", label: "Çizgi", icon: <Minus className="w-4 h-4" /> },
    { id: "rect", label: "Dikdörtgen", icon: <Square className="w-4 h-4" /> },
    { id: "circle", label: "Daire", icon: <Circle className="w-4 h-4" /> },
    { id: "eraser", label: "Silgi", icon: <Eraser className="w-4 h-4" /> },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#120F0E] text-[#F5EFEA]">
      {/* Toolbar */}
      <div className="px-3 py-2 border-b border-white/8 bg-[#171210] flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1 flex-wrap">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              title={t.label}
              className={`p-2 rounded-lg transition-colors ${
                tool === t.id
                  ? "bg-[#FF6B1A] text-white"
                  : "bg-[#231C18] text-[#CBBFB4] hover:bg-[#2F2620]"
              }`}
            >
              {t.icon}
            </button>
          ))}
          <div className="w-px h-6 bg-white/10 mx-1" />
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length <= 1}
            title="Geri Al"
            className="p-2 rounded-lg bg-[#231C18] text-[#CBBFB4] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Yinele"
            className="p-2 rounded-lg bg-[#231C18] text-[#CBBFB4] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Temizle"
            className="p-2 rounded-lg bg-[#231C18] text-[#CBBFB4] hover:text-red-300"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-36 px-2.5 py-1.5 rounded-lg bg-[#0E0B0A] border border-white/10 text-[12px] text-white focus:border-[#FF6B1A] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveToOs}
            className="px-3 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-[12px] font-semibold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Resimlere Kaydet
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 py-1.5 rounded-lg bg-[#241D19] text-[#E6D9CE] text-[12px] flex items-center gap-1"
            title="PNG İndir"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Palette & Brush size */}
      <div className="px-3 py-2 border-b border-white/8 bg-[#14100E] flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Renk ${c}`}
              style={{ backgroundColor: c }}
              className={`w-6 h-6 rounded-md border transition-transform ${
                color.toLowerCase() === c.toLowerCase()
                  ? "border-white scale-110"
                  : "border-white/20"
              }`}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-7 h-6 rounded cursor-pointer bg-transparent border-none"
            title="Özel Renk"
          />
        </div>
        <label className="flex items-center gap-2 text-[12px] text-[#CBBFB4]">
          <span>Kalınlık</span>
          <input
            type="range"
            min={1}
            max={40}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-28 accent-[#FF6B1A]"
          />
          <span className="w-7 text-right font-mono tabular-nums">{size}</span>
        </label>
      </div>

      {/* Canvas */}
      <div className="flex-1 overflow-auto bg-[#0B0908] flex items-center justify-center p-4 anka-scroll">
        <canvas
          ref={canvasRef}
          width={920}
          height={540}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="max-w-full max-h-full rounded-lg border border-[#FF6B1A]/30 shadow-2xl cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
}
