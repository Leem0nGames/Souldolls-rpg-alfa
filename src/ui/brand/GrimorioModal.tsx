import React, { useState } from 'react';
import {
  ELEMENTS,
  ElementId,
  getElementLosesNames,
  getElementMultiplier,
  getElementWinsNames,
} from '../../engine/magic/Elements';
import { ELEMENT_PRIMARY_SPELL, SPELL_CATALOG } from '../../engine/magic/SpellData';
import { ElementChip, ElementIcon } from './ElementUI';
import {
  AccessibilityOptions,
  HexRankBadge,
  PanelFrame,
  RANK_ORDER,
  RANK_TABLE,
  WaxButton,
} from './VellumbraUIKit';
import { X } from 'lucide-react';

interface GrimorioModalProps {
  activeElement: ElementId;
  accessibility: AccessibilityOptions;
  onSelectElement: (elementId: ElementId) => void;
  onCastSpell: (spellId: string) => void;
  onClose: () => void;
}

export const GrimorioModal: React.FC<GrimorioModalProps> = ({
  activeElement,
  accessibility,
  onSelectElement,
  onCastSpell,
  onClose,
}) => {
  const [tab, setTab] = useState<'elements' | 'matrix' | 'ranks'>('elements');

  return (
    <div className="fixed inset-0 z-50 sd-dvh-screen bg-[#0b090e]/88 flex items-center justify-center p-2.5 sm:p-4 md:p-6">
      <PanelFrame
        laceCorners
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden"
        title="GRIMORIO DE VELLUMBRA"
        rightHeaderSlot={
          <WaxButton
            variant="smoke"
            onClick={onClose}
            className="min-h-[44px] px-3 py-1 text-xs"
            aria-label="Cerrar Grimorio"
          >
            <X className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline">Cerrar</span>
          </WaxButton>
        }
      >
        {/* Pestañas de navegación responsivas */}
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 px-3 sm:px-4 pt-2.5 pb-2 border-b-2 border-[#2a1f2d] bg-[#14111c] shrink-0">
          <button
            type="button"
            onClick={() => setTab('elements')}
            className="min-h-[44px] sm:min-h-[38px] px-2 sm:px-3 py-1.5 font-susurra text-[10px] sm:text-xs cursor-pointer truncate"
            style={{
              backgroundColor: tab === 'elements' ? '#5d329e' : '#24123a',
              border: `3px solid ${tab === 'elements' ? '#e8b84a' : '#3d3242'}`,
              color: tab === 'elements' ? '#fff9ef' : '#a79ba7',
            }}
          >
            <span className="sm:hidden">9 Elementos</span>
            <span className="hidden sm:inline">Los Nueve Elementos</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className="min-h-[44px] sm:min-h-[38px] px-2 sm:px-3 py-1.5 font-susurra text-[10px] sm:text-xs cursor-pointer truncate"
            style={{
              backgroundColor: tab === 'matrix' ? '#5d329e' : '#24123a',
              border: `3px solid ${tab === 'matrix' ? '#e8b84a' : '#3d3242'}`,
              color: tab === 'matrix' ? '#fff9ef' : '#a79ba7',
            }}
          >
            <span className="sm:hidden">Matriz 9×9</span>
            <span className="hidden sm:inline">Matriz de Ventajas (9×9)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ranks')}
            className="min-h-[44px] sm:min-h-[38px] px-2 sm:px-3 py-1.5 font-susurra text-[10px] sm:text-xs cursor-pointer truncate"
            style={{
              backgroundColor: tab === 'ranks' ? '#5d329e' : '#24123a',
              border: `3px solid ${tab === 'ranks' ? '#e8b84a' : '#3d3242'}`,
              color: tab === 'ranks' ? '#fff9ef' : '#a79ba7',
            }}
          >
            <span className="sm:hidden">Rangos S–E</span>
            <span className="hidden sm:inline">Calidad de Rango (S–E)</span>
          </button>
        </div>

        {/* Contenido Desplazable */}
        <div className="p-3 sm:p-4 overflow-y-auto sd-scroll-touch flex-1">
          {tab === 'elements' && (
            <div className="space-y-3">
              <p className="font-manda text-xs sm:text-sm text-[#a79ba7]">
                Nueve elementos. El color nunca va solo: siempre ícono y nombre. Sintoniza un alma
                para cambiar el elemento de tu ataque básico o lanza su hechizo directo.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ELEMENTS.map((el) => {
                  const isActive = el.id === activeElement;
                  const spellId = ELEMENT_PRIMARY_SPELL[el.id];
                  const spell = SPELL_CATALOG[spellId];
                  return (
                    <div
                      key={el.id}
                      className="flex flex-col justify-between bg-[#14111c] shadow-[0_0_0_3px_#0b090e]"
                      style={{
                        border: `4px solid ${isActive ? '#e8b84a' : el.main}`,
                      }}
                    >
                      <div>
                        <div
                          className="flex items-center gap-3 px-3 py-2"
                          style={{ backgroundColor: el.deep }}
                        >
                          <div
                            className="w-10 h-10 flex items-center justify-center shrink-0"
                            style={{
                              border: `3px solid ${el.main}`,
                              backgroundColor: '#14111c99',
                            }}
                          >
                            <ElementIcon elementId={el.id} size={22} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-manda text-lg sm:text-xl font-bold text-[#f1e6c8] leading-none">
                              {el.name}
                            </div>
                            {isActive && (
                              <div className="font-susurra text-[10px] text-[#00e739] mt-1">
                                [ACTIVO EN MUÑECA]
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="p-3 space-y-1 text-xs sm:text-sm font-manda leading-snug">
                          <div>
                            <span className="font-susurra text-[10px] text-[#e8b84a]">
                              GANA A{' '}
                            </span>
                            {getElementWinsNames(el.id)}
                          </div>
                          <div>
                            <span className="font-susurra text-[10px] text-[#e8b84a]">
                              PIERDE CON{' '}
                            </span>
                            {getElementLosesNames(el.id)}
                          </div>
                          <div>
                            <span className="font-susurra text-[10px] text-[#e8b84a]">ALMAS </span>
                            {el.souls}
                          </div>
                          <div className="text-[#a79ba7] text-xs pt-0.5">{el.mood}</div>
                        </div>
                      </div>

                      <div className="px-3 pb-3 pt-1 flex gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectElement(el.id)}
                          className="flex-1 min-h-[44px] py-1.5 font-susurra text-[11px] cursor-pointer"
                          style={{
                            backgroundColor: isActive ? '#8a6a3b' : '#24123a',
                            border: `2px solid ${isActive ? '#e8b84a' : '#6b5c6f'}`,
                            color: '#fff9ef',
                          }}
                        >
                          {isActive ? 'Sintonizada' : 'Sintonizar'}
                        </button>
                        {spell && (
                          <button
                            type="button"
                            onClick={() => {
                              onCastSpell(spell.id);
                              onClose();
                            }}
                            className="min-h-[44px] px-3 py-1.5 font-susurra text-[11px] cursor-pointer bg-[#1f6c66] border-2 border-[#32a89c] text-[#fff9ef]"
                            title={spell.description}
                          >
                            Lanzar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'matrix' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="font-susurra text-[11px] sm:text-xs text-[#a79ba7]">
                  FILA ATACA · COLUMNA DEFIENDE
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-manda">
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 bg-[#e8b84a] text-[#14111c] font-susurra text-[11px] font-bold flex items-center justify-center">
                      ×2
                    </span>
                    <span>Eficaz</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 bg-[#3c1c6f] text-[#d1befe] font-susurra text-[11px] font-bold flex items-center justify-center">
                      ½
                    </span>
                    <span>Poco eficaz</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 bg-[#1b1226] text-[#6b5c6f] font-susurra text-[11px] font-bold flex items-center justify-center">
                      ·
                    </span>
                    <span>Neutro</span>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto pb-2" style={{ touchAction: 'pan-x pan-y' }}>
                <div className="inline-flex flex-col gap-0.5 min-w-max">
                  <div className="flex gap-0.5">
                    <div className="sticky left-0 z-10 w-24 h-9 sm:h-10 bg-[#14111c]" />
                    {ELEMENTS.map((col) => (
                      <div
                        key={col.id}
                        className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center"
                        style={{ backgroundColor: col.deep }}
                        title={col.name}
                      >
                        <ElementIcon elementId={col.id} size={18} />
                      </div>
                    ))}
                  </div>
                  {ELEMENTS.map((row) => (
                    <div key={row.id} className="flex gap-0.5">
                      <div
                        className="sticky left-0 z-10 w-24 h-9 sm:h-10 px-2 flex items-center gap-1.5 font-manda text-xs font-semibold border-r-2 border-[#0b090e]"
                        style={{ backgroundColor: row.deep, color: '#f1e6c8' }}
                      >
                        <ElementIcon elementId={row.id} size={14} />
                        <span className="truncate">{row.name}</span>
                      </div>
                      {ELEMENTS.map((col) => {
                        const mult = getElementMultiplier(row.id, col.id);
                        const cell =
                          mult === 2
                            ? { t: '×2', bg: '#e8b84a', fg: '#14111c' }
                            : mult === 0.5
                            ? { t: '½', bg: '#3c1c6f', fg: '#d1befe' }
                            : { t: '·', bg: '#1b1226', fg: '#6b5c6f' };
                        return (
                          <div
                            key={col.id}
                            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center font-susurra text-xs font-bold"
                            style={{ backgroundColor: cell.bg, color: cell.fg }}
                          >
                            {cell.t}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <p className="font-manda text-xs sm:text-sm text-[#a79ba7] border-[3px] border-[#3d3242] p-3 bg-[#14111c]">
                Si el defensor tiene ventaja sobre el atacante, el golpe vale ×½.{' '}
                <span className="text-[#f1e6c8]">Sombra y Vela</span> son la excepción: se anulan y
                valen ×2 en ambos sentidos.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-susurra text-xs text-[#e8b84a]">ELEMENTO ACTIVO:</span>
                <ElementChip
                  elementId={activeElement}
                  showTag={accessibility.colorblindMode}
                />
              </div>
            </div>
          )}

          {tab === 'ranks' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {RANK_ORDER.map((r) => {
                  const info = RANK_TABLE[r];
                  return (
                    <div
                      key={r}
                      className="flex items-center gap-3.5 p-3 border-[3px] border-[#3d3242] bg-[#24123a]/50"
                    >
                      <HexRankBadge rank={r} size={48} />
                      <div>
                        <div className="font-manda text-base sm:text-lg font-bold text-[#f1e6c8]">
                          {info.name}
                        </div>
                        <div className="font-manda text-xs sm:text-sm text-[#a79ba7] leading-snug">
                          {info.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="border-[3px] border-[#3d3242] p-3 sm:p-3.5 font-manda text-sm sm:text-base text-[#f1e6c8]">
                El rango (E a S) cuenta cómo se fabricó una pieza. La rareza (1 a 5 estrellas)
                cuenta qué tan escasa es. Son dos ejes y no se mezclan: una pieza común puede salir
                en rango S.
              </div>
            </div>
          )}
        </div>
      </PanelFrame>
    </div>
  );
};
