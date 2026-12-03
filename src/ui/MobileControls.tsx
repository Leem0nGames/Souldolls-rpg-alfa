import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VirtualJoystick } from './VirtualJoystick';
import { Sword, Wind, Sparkles } from 'lucide-react';
import { ELEMENT_MAP, ElementId } from '../engine/magic/Elements';
import { ELEMENT_PRIMARY_SPELL, SPELL_CATALOG } from '../engine/magic/SpellData';
import { ElementIcon } from './brand/ElementUI';

interface MobileControlsProps {
  activeElement: ElementId;
  colorblindMode?: boolean;
  onMove: (x: number, y: number) => void;
  onCameraRotate: (dx: number, dy: number) => void;
  onAttack: () => void;
  onDodge: () => void;
  onAction: () => void;
  onCastSpell: (spellId: string) => void;
}

const ARC_COORDS_4 = [
  { right: 136, bottom: 32 },
  { right: 115, bottom: 83 },
  { right: 74, bottom: 121 },
  { right: 21, bottom: 137 },
];

const ARC_COORDS_3 = [
  { right: 132, bottom: 38 },
  { right: 100, bottom: 96 },
  { right: 42, bottom: 132 },
];

export const MobileControls: React.FC<MobileControlsProps> = ({
  activeElement,
  colorblindMode = false,
  onMove,
  onCameraRotate,
  onAttack,
  onDodge,
  onAction,
  onCastSpell,
}) => {
  const cameraTouchRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);
  const lastTouchTimeRef = useRef<number>(0);
  const [isDesktopWidth, setIsDesktopWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktopWidth(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const triggerOnce = (fn: () => void, isTouch: boolean) => {
    const now = performance.now();
    if (isTouch) {
      lastTouchTimeRef.current = now;
      fn();
    } else if (now - lastTouchTimeRef.current > 450) {
      fn();
    }
  };

  const arcSpells = useMemo(() => {
    const soulSpellId = ELEMENT_PRIMARY_SPELL[activeElement];
    const soulSpell = SPELL_CATALOG[soulSpellId];
    const base = [
      { keyLabel: '1', spell: SPELL_CATALOG.fireball },
      { keyLabel: '2', spell: SPELL_CATALOG.heal },
      { keyLabel: '3', spell: SPELL_CATALOG.shockwave },
    ];
    if (soulSpell && !['fireball', 'heal', 'shockwave'].includes(soulSpell.id)) {
      base.push({ keyLabel: '4', spell: soulSpell });
    }
    return base;
  }, [activeElement]);

  const arcCoords = arcSpells.length === 3 ? ARC_COORDS_3 : ARC_COORDS_4;

  const handleCameraTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement).closest('.touch-button, [data-hud-interactive]')) return;
    if (cameraTouchRef.current !== null) return;

    const touch = e.changedTouches[0];
    cameraTouchRef.current = {
      id: touch.identifier,
      lastX: touch.clientX,
      lastY: touch.clientY,
    };
  };

  const handleCameraTouchMove = (e: React.TouchEvent) => {
    if (!cameraTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === cameraTouchRef.current.id) {
        const dx = touch.clientX - cameraTouchRef.current.lastX;
        const dy = touch.clientY - cameraTouchRef.current.lastY;
        cameraTouchRef.current.lastX = touch.clientX;
        cameraTouchRef.current.lastY = touch.clientY;

        onCameraRotate(dx, dy);
        break;
      }
    }
  };

  const handleCameraTouchEnd = (e: React.TouchEvent) => {
    if (!cameraTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === cameraTouchRef.current.id) {
        cameraTouchRef.current = null;
        break;
      }
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {/* Zona derecha táctil (solo móvil) para rotar cámara sin bloquear ratón en escritorio */}
      <div
        onTouchStart={handleCameraTouchStart}
        onTouchMove={handleCameraTouchMove}
        onTouchEnd={handleCameraTouchEnd}
        onTouchCancel={handleCameraTouchEnd}
        className="pointer-events-auto md:hidden absolute right-0 top-16 bottom-0 w-1/2 touch-none z-10"
      />

      {/* Abajo-Izquierda: Joystick Compacto (94px en móvil vertical, 120px en tablet/escritorio) */}
      <div
        className="pointer-events-auto absolute left-3 md:left-8 z-20"
        style={{ bottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
      >
        <VirtualJoystick onMove={onMove} size={isDesktopWidth ? 120 : 94} />
      </div>

      {/* Abajo-Derecha (Móvil < md): Botón Ataque + Esquivar + Interactuar + Arco de Hechizos */}
      <div
        className="pointer-events-auto md:hidden absolute right-3 z-20 w-[184px] h-[184px]"
        style={{ bottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
      >
        {/* Arco exterior de hechizos (44x44 cada uno) */}
        {arcSpells.map(({ keyLabel, spell }, idx) => {
          const elem = ELEMENT_MAP[spell.element];
          const pos = arcCoords[idx];
          return (
            <button
              key={spell.id}
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                triggerOnce(() => onCastSpell(spell.id), true);
              }}
              onClick={() => triggerOnce(() => onCastSpell(spell.id), false)}
              className="touch-button touch-control absolute w-11 h-11 flex items-center justify-center cursor-pointer active:translate-y-0.5"
              style={{
                right: pos.right,
                bottom: pos.bottom,
                backgroundColor: elem.deep,
                border: `3px solid ${elem.main}`,
                boxShadow: '0 3px 0 0 #0b090e',
                touchAction: 'manipulation',
              }}
              title={`${spell.name} (${elem.name} · ${spell.manaCost}M)`}
              aria-label={`Hechizo ${spell.name} (${elem.name})`}
            >
              <ElementIcon elementId={spell.element} size={18} />
              <span
                className="absolute -bottom-1.5 -right-1 px-1 bg-[#14111c] border border-[#3d3242] font-susurra text-[8px] leading-tight text-[#e8b84a]"
                aria-hidden="true"
              >
                {colorblindMode ? elem.name.slice(0, 2) : keyLabel}
              </span>
            </button>
          );
        })}

        {/* Esquivar (anillo interior izquierdo al botón de Ataque) */}
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onDodge, true);
          }}
          onClick={() => triggerOnce(onDodge, false)}
          className="touch-button touch-control absolute right-[74px] bottom-0 w-12 h-12 sd-btn sd-btn-teal p-0"
          title="Esquivar (Shift)"
          aria-label="Esquivar"
        >
          <Wind className="w-5 h-5 text-[#d8fbf7]" />
        </button>

        {/* Interactuar (anillo interior superior al botón de Ataque) */}
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onAction, true);
          }}
          onClick={() => triggerOnce(onAction, false)}
          className="touch-button touch-control absolute right-0 bottom-[74px] w-12 h-12 sd-btn sd-btn-amber p-0"
          title="Interactuar (E)"
          aria-label="Interactuar"
        >
          <Sparkles className="w-5 h-5 text-[#fcecb8]" />
        </button>

        {/* Atacar principal (anclado en esquina inferior derecha) */}
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onAttack, true);
          }}
          onClick={() => triggerOnce(onAttack, false)}
          className="touch-button touch-control absolute right-0 bottom-0 w-16 h-16 sd-btn sd-btn-crimson p-0"
          title="Atacar (Espacio)"
          aria-label="Atacar"
        >
          <Sword className="w-7 h-7 text-[#fff9ef]" />
        </button>
      </div>

      {/* Abajo-Derecha (Tablet/Escritorio md:+): Botones clásicos de sello de cera */}
      <div className="pointer-events-auto hidden md:flex absolute bottom-8 right-8 items-end gap-3 z-20">
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onDodge, true);
          }}
          onClick={() => triggerOnce(onDodge, false)}
          className="touch-button touch-control w-14 h-14 sd-btn sd-btn-teal p-0"
          title="Esquivar (Shift)"
          aria-label="Esquivar"
        >
          <Wind className="w-6 h-6 text-[#d8fbf7]" />
        </button>

        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onAction, true);
          }}
          onClick={() => triggerOnce(onAction, false)}
          className="touch-button touch-control w-14 h-14 sd-btn sd-btn-amber p-0 mb-8"
          title="Interactuar (E)"
          aria-label="Interactuar"
        >
          <Sparkles className="w-6 h-6 text-[#fcecb8]" />
        </button>

        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            triggerOnce(onAttack, true);
          }}
          onClick={() => triggerOnce(onAttack, false)}
          className="touch-button touch-control w-18 h-18 sd-btn sd-btn-crimson p-0"
          title="Atacar (Espacio)"
          aria-label="Atacar"
        >
          <Sword className="w-7 h-7 text-[#fff9ef]" />
        </button>
      </div>
    </div>
  );
};
