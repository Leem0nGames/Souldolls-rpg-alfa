import React, { useRef, useState, useCallback } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
  size?: number;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, size = 96 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const touchIdRef = useRef<number | null>(null);

  const radius = size / 2;
  const maxDistance = radius * 0.68;
  const knobSize = Math.max(36, Math.round(size * 0.37));

  const updateKnob = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + radius;
      const centerY = rect.top + radius;

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > maxDistance) {
        dx = (dx / dist) * maxDistance;
        dy = (dy / dist) * maxDistance;
      }

      setKnobPos({ x: dx, y: dy });

      const normX = dx / maxDistance;
      const normY = -dy / maxDistance;
      onMove(normX, normY);
    },
    [maxDistance, onMove, radius]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setActive(true);
    updateKnob(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateKnob(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="touch-control relative bg-[#14111c]/95 border-[3px] md:border-[4px] border-[#a67f46] shadow-[0_4px_0_0_#0b090e] flex items-center justify-center select-none touch-none"
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-label="Joystick de movimiento"
    >
      <div className="absolute inset-1.5 border-2 border-dashed border-[#5c4227]" />
      <div className="absolute top-1 w-1.5 h-1.5 bg-[#e8b84a]" />
      <div className="absolute bottom-1 w-1.5 h-1.5 bg-[#e8b84a]" />
      <div className="absolute left-1 w-1.5 h-1.5 bg-[#e8b84a]" />
      <div className="absolute right-1 w-1.5 h-1.5 bg-[#e8b84a]" />

      <div
        className="border-[3px] border-[#e8b84a] shadow-[0_3px_0_0_#0b090e] flex items-center justify-center"
        style={{
          width: `${knobSize}px`,
          height: `${knobSize}px`,
          backgroundColor: active ? '#5d329e' : '#24123a',
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
        }}
      >
        <div className="w-2.5 h-2.5 bg-[#f1e6c8]" />
      </div>
    </div>
  );
};
