import React, { useEffect, useState } from 'react';
import { Engine } from '../engine/core/Engine';

interface SpriteDiagnosticOverlayProps {
  engine: Engine | null;
}

export const SpriteDiagnosticOverlay: React.FC<SpriteDiagnosticOverlayProps> = ({ engine }) => {
  const [visible, setVisible] = useState(false);
  const [stats, setStats] = useState({
    frame: 0,
    row: 0,
    timer: 0,
    interval: 0.14,
    cols: 4,
    rows: 4,
  });

  useEffect(() => {
    if (!engine || !visible) return;
    const interval = setInterval(() => {
      const player = engine.getPlayer();
      if (player) {
        const bb = player.getBillboard();
        if (bb) {
          setStats({
            frame: bb.getCurrentFrame(),
            row: bb.getCurrentRow(),
            timer: Number(bb.getAnimTimer().toFixed(3)),
            interval: bb.getFrameInterval(),
            cols: bb.getCols(),
            rows: bb.getRows(),
          });
        }
      }
    }, 80);
    return () => clearInterval(interval);
  }, [engine, visible]);

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => setVisible(true)}
        className="hidden md:block fixed bottom-3 left-3 z-30 bg-[#14111c] hover:bg-[#24123a] text-[#a79ba7] hover:text-[#f1e6c8] px-2.5 py-1 font-susurra text-[10px] border-[3px] border-[#3d3242] shadow-[0_3px_0_0_#0b090e] cursor-pointer"
        title="Inspección técnica de Spritesheet"
      >
        Sprite Debug
      </button>
    );
  }

  const totalDuration = Number((stats.cols * stats.interval).toFixed(3));

  return (
    <div className="fixed bottom-3 left-3 z-40 sd-panel-compact p-3.5 w-72 font-manda text-xs">
      <div className="flex justify-between items-center mb-2 border-b-2 border-[#3d3242] pb-1.5">
        <span className="font-susurra text-[11px] text-[#e8b84a]">SpriteSheet Debug</span>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="font-susurra text-[10px] text-[#f1e6c8] px-2 py-0.5 bg-[#3d3242] border-2 border-[#14111c] cursor-pointer"
        >
          Ocultar
        </button>
      </div>
      <div className="space-y-1 text-[#f1e6c8]">
        <div className="flex justify-between">
          <span className="text-[#a79ba7]">Frame:</span>
          <span className="font-susurra text-[#e8b84a]">
            {stats.frame} / {stats.cols - 1}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#a79ba7]">Fila (Dirección):</span>
          <span className="font-susurra text-[#e8b84a]">{stats.row}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#a79ba7]">Timer:</span>
          <span className="font-susurra text-[#5fe4d3]">{stats.timer}s</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#a79ba7]">Ciclo:</span>
          <span className="font-susurra text-[#d1befe]">{totalDuration}s</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#a79ba7]">Grilla:</span>
          <span className="font-susurra text-[#f1e6c8]">
            {stats.cols} × {stats.rows}
          </span>
        </div>
      </div>
    </div>
  );
};
