import React, { useEffect, useState } from 'react';
import { Sello } from './brand/Sello';
import { DollAppearance, DollSprite } from './brand/DollSprite';
import { BicolorBar, PanelFrame } from './brand/VellumbraUIKit';

interface LoadingScreenProps {
  progress: number;
  status: string;
  isComplete: boolean;
  appearance?: DollAppearance;
  reduceFlashes?: boolean;
}

const LORE_TIPS = [
  'Hace siglos, la Gran Costurera cosió la primera Souldoll para darle refugio a un alma perdida en la Bruma.',
  'Sombra y Vela son la excepción elemental: se anulan y valen ×2 en ambos sentidos.',
  'Visita el Taller de Costura para equipar piezas de rango S–E y sintonizar tu alma.',
  'Rhogar custodia el Umbral de Vellumbra; acércate y habla con él para recibir encargos.',
  'Usa el botón de bruma o Shift para esquivar ataques con inmunidad breve.',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  progress,
  status,
  isComplete,
  appearance = {
    alma: '#5fe4d3',
    vestido: 'lirio',
    cabello: 'ciruela',
    mascara: false,
  },
  reduceFlashes = false,
}) => {
  const [tipIndex, setTipIndex] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LORE_TIPS.length);
    }, 3400);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isComplete) {
      const timer = setTimeout(() => {
        setFadeOut(true);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isComplete]);

  const clampedProgress = Math.min(100, Math.max(0, progress));

  return (
    <div
      className={`fixed inset-0 z-50 sd-dvh-screen overflow-y-auto flex flex-col items-center justify-between px-4 py-4 sd-safe-top sd-safe-bottom md:p-6 select-none transition-opacity duration-300 ${
        fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#14111c',
        backgroundImage: reduceFlashes
          ? 'linear-gradient(#24123a 0%, #14111c 50%, #0b090e 100%)'
          : 'radial-gradient(circle at 50% 42%, #3c1c6f66 0%, #14111c 62%, #0b090e 100%)',
      }}
    >
      {/* Cabecera Oficial con Sello y Wordmark */}
      <div className="relative z-10 flex flex-col items-center mt-1 md:mt-4 text-center">
        <div className="mb-2 md:mb-3">
          <Sello px={3} />
        </div>
        <h1
          className="font-talla leading-none text-[#f1e6c8] whitespace-nowrap"
          style={{
            fontSize: 'clamp(3rem, 15vw, 6rem)',
            textShadow: '4px 4px 0 #5d329e, 8px 8px 0 #24123a',
          }}
        >
          SoulDolls
        </h1>
        <div className="sd-stitch-line w-56 sm:w-64 md:w-80 mt-2 md:mt-3" />
        <p className="font-susurra text-[10px] sm:text-xs md:text-sm tracking-[2px] md:tracking-[4px] text-[#e8b84a] mt-2 md:mt-3">
          CRÓNICAS DE VELLUMBRA
        </p>
      </div>

      {/* Centro · Muñeca de Porcelana Oficial */}
      <div className="relative z-10 flex flex-col items-center justify-center my-2 md:my-auto">
        <div className="sm:hidden">
          <DollSprite
            px={3}
            alma={appearance.alma}
            vestido={appearance.vestido}
            cabello={appearance.cabello}
            mascara={appearance.mascara}
            reduceFlash={reduceFlashes}
          />
        </div>
        <div className="hidden sm:block">
          <DollSprite
            px={4}
            alma={appearance.alma}
            vestido={appearance.vestido}
            cabello={appearance.cabello}
            mascara={appearance.mascara}
            reduceFlash={reduceFlashes}
          />
        </div>
        <div
          aria-hidden="true"
          className="w-24 sm:w-28 h-3 mt-1"
          style={{ background: 'radial-gradient(ellipse, #0b090ecc 0%, transparent 72%)' }}
        />
        <div className="mt-2 md:mt-3 px-3 py-1 bg-[#24123a] border-[3px] border-[#8a6a3b] font-susurra text-[10px] md:text-[11px] text-[#5fe4d3]">
          MUÑECA APRENDIZ
        </div>
      </div>

      {/* Progreso bicolor + Lore en IM Fell English */}
      <div className="relative z-10 w-full max-w-lg flex flex-col gap-2.5 md:gap-3 mb-1 md:mb-2">
        <PanelFrame compact className="p-3 md:p-4">
          <BicolorBar
            label={status || 'Sincronizando con el Umbral de Vellumbra...'}
            valueText={`${Math.round(clampedProgress)}%`}
            percent={clampedProgress}
            kind="mana"
            height={16}
          />
          <div className="flex justify-between mt-2 px-0.5">
            {[0, 20, 40, 60, 80, 100].map((step) => (
              <span
                key={step}
                className="w-2 h-2"
                style={{
                  backgroundColor: clampedProgress >= step ? '#e8b84a' : '#24123a',
                  border: `2px solid ${clampedProgress >= step ? '#f4d072' : '#3d3242'}`,
                }}
              />
            ))}
          </div>
        </PanelFrame>

        <div className="bg-[#14111c] border-[3px] border-[#3d3242] shadow-[0_3px_0_0_#0b090e] px-3 py-2 md:px-4 md:py-2.5 text-center">
          <p className="font-cuenta text-sm sm:text-base md:text-lg text-[#d1befe] leading-snug">
            “{LORE_TIPS[tipIndex]}”
          </p>
        </div>
      </div>
    </div>
  );
};
