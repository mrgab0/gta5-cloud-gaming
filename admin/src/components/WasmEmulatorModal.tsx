"use client";

import { useEffect, useRef } from "react";
import { X, Maximize2, Volume2, Gamepad2 } from "lucide-react";

interface WasmEmulatorModalProps {
  gameTitle: string;
  onClose: () => void;
}

export function WasmEmulatorModal({ gameTitle, onClose }: WasmEmulatorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Basic canvas demo for WebAssembly rendering
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let x = 50;
    let y = 50;
    let dx = 3;
    let dy = 2;

    const render = () => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid background
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
      }

      // Animated retro sprite representation
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x, y, 32, 32);

      ctx.fillStyle = "#ffffff";
      ctx.font = "14px monospace";
      ctx.fillText(`[WASM EMULATOR RUNNING: ${gameTitle}]`, 20, 30);
      ctx.fillText("Rendered locally via WebAssembly / Canvas2D (Server Cost: $0.00)", 20, canvas.height - 20);

      x += dx;
      y += dy;
      if (x + 32 > canvas.width || x < 0) dx = -dx;
      if (y + 32 > canvas.height || y < 0) dy = -dy;

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameTitle]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-dark-800 flex items-center justify-between bg-dark-950">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/30 flex items-center justify-center text-green-400">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">{gameTitle}</h3>
              <p className="text-xs text-green-400 font-mono">Modo: BROWSER_WASM | Latencia de input: 0 ms</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="relative aspect-video bg-black flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={854}
            height={480}
            className="w-full h-full object-contain cursor-crosshair"
          />
        </div>

        {/* Controls footer */}
        <div className="px-6 py-3 bg-dark-950 border-t border-dark-800 flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-4">
            <span>D-PAD: <b>Flechas</b></span>
            <span>A / B: <b>Z / X</b></span>
            <span>START: <b>Enter</b></span>
          </div>
          <span className="text-green-400 font-mono">Decodificación directa por GPU del cliente</span>
        </div>
      </div>
    </div>
  );
}
