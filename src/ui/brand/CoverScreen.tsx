import React from 'react';
import { DollAppearance, DollSprite } from './DollSprite';
import { Sello } from './Sello';
import { AccessibilityOptions, WaxButton } from './VellumbraUIKit';
import { ELEMENT_MAP, ElementId } from '../../engine/magic/Elements';

interface CoverScreenProps {
  appearance: DollAppearance;
  soulElement: ElementId;
  accessibility: AccessibilityOptions;
  onEnterWorld: () => void;
  onOpenWorkshop: () => void;
  onOpenGrimorio: () => void;
  onOpenOptions: () => void;
}

const FIREFLIES = [
  { x: '8%', y: '18%', s: 4, o: 0.7 },
  { x: '18%', y: '62%', s: 6, o: 0.85 },
  { x: '34%', y: '24%', s: 4, o: 0.5 },
  { x: '46%', y: '76%', s: 4, o: 0.65 },
  { x: '58%', y: '14%', s: 6, o: 0.75 },
  { x: '72%', y: '44%', s: 4, o: 0.8 },
  { x: '86%', y: '28%', s: 6, o: 0.6 },
  { x: '91%', y: '68%', s: 4, o: 0.75 },
  { x: '26%', y: '86%', s: 4, o: 0.55 },
  { x: '64%', y: '82%', s: 6, o: 0.65 },
];

const PILLARS = [
  {
    name: 'CÁLIDO',
    color: '#e8b84a',
    text: 'Ámbar de vela, madera y lana en el centro del encuadre.',
  },
  {
    name: 'GÓTICO',
    color: '#9b6bff',
    text: 'Encaje, porcelana agrietada e hilo rojo en los bordes.',
  },
  {
    name: 'PIXEL',
    color: '#5fe4d3',
    text: 'HD-2D: sprites nítidos sobre un diorama 3D, grilla de 4 px.',
  },
  {
    name: 'EXTRAÑO',
    color: '#f06060',
    text: 'Adorable hasta que la bruma se acerca. Nunca cruel.',
  },
];

/**
 * Portada oficial de SoulDolls · Crónicas de Vellumbra adaptada a móvil vertical y escritorio.
 */
export const CoverScreen: React.FC<CoverScreenProps> = ({
  appearance,
  soulElement,
  accessibility,
  onEnterWorld,
  onOpenWorkshop,
  onOpenGrimorio,
  onOpenOptions,
}) => {
  const soulName = ELEMENT_MAP[soulElement].name;

  return (
    <div
      className="fixed inset-0 z-40 sd-dvh-screen overflow-y-auto sd-scroll-touch flex flex-col justify-between px-4 py-4 sd-safe-top sd-safe-bottom md:p-10"
      style={{
        backgroundColor: '#14111c',
        backgroundImage: accessibility.reduceFlashes
          ? 'linear-gradient(#24123a 0%, #14111c 50%, #0b090e 100%)'
          : 'radial-gradient(ellipse 680px 580px at 78% 52%, #3c1c6f88 0%, transparent 70%), radial-gradient(ellipse 560px 380px at 18% 92%, #e8b84a26 0%, transparent 70%), linear-gradient(#24123a 0%, #14111c 45%, #0b090e 100%)',
      }}
    >
      {/* Luciérnagas deterministas en grilla de 4px */}
      {!accessibility.reduceFlashes && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          {FIREFLIES.map((f, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: f.x,
                top: f.y,
                width: f.s,
                height: f.s,
                backgroundColor: '#fcecb8',
                opacity: f.o,
                boxShadow: '0 0 10px 2px #e8b84a88',
              }}
            />
          ))}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 180,
              background: 'linear-gradient(transparent, #6b5c6f22 65%, #a79ba72a)',
            }}
          />
        </div>
      )}

      {/* Contenido Principal */}
      <div className="relative z-10 max-w-6xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        {/* Columna Izquierda · Marca, Esencia y Acciones */}
        <div className="lg:col-span-7 flex flex-col items-center text-center lg:items-start lg:text-left">
          <div className="flex items-center gap-3 md:gap-4 mb-2 md:mb-3">
            <Sello px={3} />
            <div className="font-susurra text-[10px] sm:text-xs md:text-sm tracking-[2px] text-[#e8b84a]">
              VELA EN LA BRUMA · VELLUMBRA
            </div>
          </div>

          <h1
            className="font-talla leading-none text-[#f1e6c8] whitespace-nowrap"
            style={{
              fontSize: 'clamp(3.25rem, 15vw, 7.25rem)',
              textShadow: '4px 4px 0 #5d329e, 8px 8px 0 #24123a',
            }}
          >
            SoulDolls
          </h1>

          <div className="sd-stitch-line w-full max-w-xs sm:max-w-lg mt-2.5 md:mt-4" />

          <div className="mt-2.5 md:mt-4 font-susurra text-sm sm:text-lg md:text-2xl tracking-[2px] md:tracking-[4px] text-[#e8b84a]">
            CRÓNICAS DE VELLUMBRA
          </div>

          <p className="mt-2 md:mt-4 font-cuenta text-xl md:text-3xl leading-snug text-[#d1befe]">
            Un cuento de hadas gótico que abraza.
          </p>

          {/* Vista Compacta de Muñeca en Móvil Vertical (sobre el pliegue junto al CTA) */}
          <div className="lg:hidden my-3 flex items-center justify-center gap-4 bg-[#14111c]/80 border-[3px] border-[#8a6a3b] px-4 py-2.5 w-full max-w-sm">
            <div className="relative shrink-0">
              <DollSprite
                px={3}
                alma={appearance.alma}
                vestido={appearance.vestido}
                cabello={appearance.cabello}
                mascara={appearance.mascara}
                reduceFlash={accessibility.reduceFlashes}
              />
            </div>
            <div className="text-left min-w-0">
              <div className="font-susurra text-[10px] tracking-wider text-[#e8b84a]">
                MUÑECA APRENDIZ
              </div>
              <div className="font-manda text-sm font-bold text-[#fff9ef] mt-0.5">
                Alma de {soulName}
              </div>
              <p className="font-manda text-xs text-[#a79ba7] leading-snug mt-1">
                Cada muñeca de porcelana guarda un alma que merece un cuerpo.
              </p>
            </div>
          </div>

          <p className="hidden lg:block mt-3 max-w-xl font-manda text-base md:text-lg leading-relaxed text-[#a79ba7]">
            La calidez de un taller de costura a la luz de las velas, frente a un mundo cubierto de
            bruma. Cada muñeca de porcelana guarda un alma; cada alma, una historia que merece un
            cuerpo.
          </p>

          {/* Acciones Principales (CTA full-width arriba en móvil + 3 secundarios en fila) */}
          <div className="mt-3 md:mt-7 w-full max-w-sm sm:max-w-none flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 md:gap-3">
            <WaxButton
              variant="crimson"
              onClick={onEnterWorld}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 md:py-3.5 text-base md:text-xl tracking-wide"
            >
              Entrar a Vellumbra
            </WaxButton>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 md:gap-3">
              <WaxButton
                variant="violet"
                onClick={onOpenWorkshop}
                className="min-h-[44px] px-2.5 sm:px-5 py-2.5 md:py-3.5 text-xs sm:text-base"
              >
                Taller
              </WaxButton>
              <WaxButton
                variant="teal"
                onClick={onOpenGrimorio}
                className="min-h-[44px] px-2.5 sm:px-5 py-2.5 md:py-3.5 text-xs sm:text-base"
              >
                Grimorio
              </WaxButton>
              <WaxButton
                variant="smoke"
                onClick={onOpenOptions}
                className="min-h-[44px] px-2.5 sm:px-5 py-2.5 md:py-3.5 text-xs sm:text-base"
              >
                Opciones
              </WaxButton>
            </div>
          </div>
        </div>

        {/* Columna Derecha Escritorio · Marioneta suspendida con hilos rojos */}
        <div className="hidden lg:flex lg:col-span-5 flex-col items-center relative pt-4">
          {!accessibility.reduceFlashes && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 w-72 h-72"
              style={{
                background: `radial-gradient(circle, ${appearance.alma}38 0%, transparent 65%)`,
              }}
            />
          )}

          {/* Barra de control e hilos rojos */}
          <div aria-hidden="true" className="relative w-52 flex flex-col items-center">
            <div className="w-1 h-6 bg-[#c2234b]" />
            <div className="relative w-48 h-3 bg-[#7a4f2d] border-[3px] border-[#3b2b1b]">
              <div className="absolute -left-2 -top-1.5 w-3 h-5 bg-[#a67f46] border-[3px] border-[#3b2b1b]" />
              <div className="absolute -right-2 -top-1.5 w-3 h-5 bg-[#a67f46] border-[3px] border-[#3b2b1b]" />
            </div>
            <div className="relative w-44 h-8 flex justify-between px-3">
              <div className="w-[3px] h-16 bg-[#c2234b]" />
              <div className="w-[3px] h-8 bg-[#c2234b]" />
              <div className="w-[3px] h-16 bg-[#c2234b]" />
            </div>
          </div>

          <div className="relative z-10 -mt-1">
            <DollSprite
              px={7}
              alma={appearance.alma}
              vestido={appearance.vestido}
              cabello={appearance.cabello}
              mascara={appearance.mascara}
              reduceFlash={accessibility.reduceFlashes}
            />
          </div>

          <div
            aria-hidden="true"
            className="w-44 h-5 mt-1"
            style={{ background: 'radial-gradient(ellipse, #0b090ecc 0%, transparent 70%)' }}
          />

          <div className="mt-3 w-full max-w-[290px] bg-[#14111c] border-4 border-[#8a6a3b] shadow-[0_0_0_4px_#0b090e] p-3">
            <div className="font-susurra text-xs tracking-wider text-[#e8b84a]">
              MUÑECA APRENDIZ · {soulName}
            </div>
            <div className="mt-1 font-manda text-sm text-[#a79ba7] leading-snug">
              Ojos y núcleo brillan con el color del alma que la posee.
            </div>
          </div>
        </div>
      </div>

      {/* Cuatro Pilares de la Biblia de Marca */}
      <div className="relative z-10 max-w-6xl w-full mx-auto mt-4 md:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3">
        {PILLARS.map((p) => (
          <div
            key={p.name}
            className="bg-[#14111c] border-[3px] md:border-4 border-[#3d3242] shadow-[0_0_0_3px_#0b090e] md:shadow-[0_0_0_4px_#0b090e]"
          >
            <div style={{ height: 5, backgroundColor: p.color }} />
            <div className="p-2.5 md:p-3">
              <div
                className="font-susurra text-[10px] md:text-xs tracking-wider"
                style={{ color: p.color }}
              >
                {p.name}
              </div>
              <div className="mt-1 font-manda text-xs md:text-sm leading-snug text-[#f1e6c8]">
                {p.text}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
