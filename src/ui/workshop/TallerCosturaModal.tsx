import React, { useState } from 'react';
import {
  AccessibilityOptions,
  BicolorBar,
  CraftRank,
  HexRankBadge,
  PanelFrame,
  RANK_ORDER,
  RANK_TABLE,
  RarityPips,
  WaxButton,
} from '../brand/VellumbraUIKit';
import { DollCabello, DollSprite, DollVestido } from '../brand/DollSprite';
import { ELEMENT_MAP, ELEMENTS, ElementId } from '../../engine/magic/Elements';
import { ElementChip, ElementIcon } from '../brand/ElementUI';
import {
  buildCraftedPiece,
  DOLL_SLOTS,
  DollSlotId,
  getDiscountedRecipe,
  MATERIALS_CATALOG,
  MaterialId,
  WorkshopState,
} from './WorkshopTypes';
import { X } from 'lucide-react';

interface TallerCosturaModalProps {
  workshop: WorkshopState;
  playerLevel: number;
  playerHp: number;
  playerMaxHp: number;
  accessibility: AccessibilityOptions;
  onUpdateWorkshop: (next: WorkshopState) => void;
  onRepairDoll: () => void;
  onClose: () => void;
}

const MaterialPixelIcon: React.FC<{ id: MaterialId }> = ({ id }) => {
  switch (id) {
    case 'hilo_seda':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div style={{ position: 'absolute', left: 8, top: 2, width: 22, height: 6, background: '#f1e6c8' }} />
          <div style={{ position: 'absolute', left: 8, top: 30, width: 22, height: 6, background: '#f1e6c8' }} />
          <div style={{ position: 'absolute', left: 11, top: 8, width: 16, height: 22, background: '#b791ff' }} />
          <div style={{ position: 'absolute', left: 11, top: 14, width: 16, height: 3, background: '#7f4ad6' }} />
          <div style={{ position: 'absolute', left: 11, top: 21, width: 16, height: 3, background: '#7f4ad6' }} />
        </div>
      );
    case 'porcelana':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div
            style={{
              position: 'absolute',
              left: 6,
              top: 6,
              width: 26,
              height: 26,
              background: '#fff9ef',
              clipPath: 'polygon(10% 0, 100% 20%, 85% 100%, 0 80%)',
            }}
          />
          <div style={{ position: 'absolute', left: 18, top: 8, width: 3, height: 22, background: '#e8b84a' }} />
        </div>
      );
    case 'madera_lunar':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div
            style={{
              position: 'absolute',
              left: 4,
              top: 9,
              width: 30,
              height: 20,
              background: '#7a4f2d',
              border: '3px solid #3b2b1b',
            }}
          />
          <div style={{ position: 'absolute', left: 24, top: 11, width: 8, height: 16, background: '#a67f46' }} />
          <div style={{ position: 'absolute', left: 8, top: 15, width: 14, height: 3, background: '#5c4227' }} />
          <div style={{ position: 'absolute', left: 8, top: 21, width: 14, height: 3, background: '#5c4227' }} />
        </div>
      );
    case 'hierro':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div
            style={{
              position: 'absolute',
              left: 5,
              top: 10,
              width: 28,
              height: 17,
              background: '#a79ba7',
              border: '3px solid #2f3640',
              transform: 'skewX(-20deg)',
            }}
          />
        </div>
      );
    case 'cera_vela':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div
            style={{
              position: 'absolute',
              left: 9,
              top: 13,
              width: 19,
              height: 20,
              background: '#fcecb8',
              border: '3px solid #a67f46',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: 2,
              width: 6,
              height: 10,
              background: '#e8b84a',
              clipPath: 'polygon(50% 0, 100% 70%, 50% 100%, 0 70%)',
            }}
          />
        </div>
      );
    case 'encaje_sombrio':
      return (
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
          <div
            style={{
              position: 'absolute',
              left: 4,
              top: 4,
              width: 30,
              height: 30,
              background: '#2a1f2d',
              border: '3px solid #a79ba7',
            }}
          />
          <div style={{ position: 'absolute', left: 12, top: 12, width: 14, height: 14, background: '#6c3b8a' }} />
        </div>
      );
  }
};

export const TallerCosturaModal: React.FC<TallerCosturaModalProps> = ({
  workshop,
  playerLevel,
  playerHp,
  playerMaxHp,
  accessibility,
  onUpdateWorkshop,
  onRepairDoll,
  onClose,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<DollSlotId>('artefacto');
  const [targetRank, setTargetRank] = useState<CraftRank>('A');
  const [notice, setNotice] = useState<{ title: string; detail: string } | null>(null);

  const selectedSlotDef = DOLL_SLOTS.find((s) => s.id === selectedSlot) || DOLL_SLOTS[0];
  const equippedPiece = workshop.equipped[selectedSlot];
  const recipe = getDiscountedRecipe(selectedSlotDef, targetRank);

  const canAfford = (Object.keys(recipe) as MaterialId[]).every(
    (mat) => (workshop.materials[mat] || 0) >= recipe[mat]
  );

  const soulElemDef = ELEMENT_MAP[workshop.soulElement];
  const hpPct = playerMaxHp > 0 ? Math.round((playerHp / playerMaxHp) * 100) : 100;

  const pushNotice = (title: string, detail: string) => {
    setNotice({ title, detail });
    setTimeout(() => {
      setNotice((cur) => (cur?.title === title ? null : cur));
    }, 3600);
  };

  const handleAppearanceChange = (
    patch: Partial<{ vestido: DollVestido; cabello: DollCabello; mascara: boolean }>
  ) => {
    onUpdateWorkshop({
      ...workshop,
      appearance: { ...workshop.appearance, ...patch },
    });
  };

  const handleSoulElementChange = (elementId: ElementId) => {
    const def = ELEMENT_MAP[elementId];
    onUpdateWorkshop({
      ...workshop,
      soulElement: elementId,
      appearance: {
        ...workshop.appearance,
        alma: def.main,
      },
    });
    pushNotice('Alma sintonizada', `Tu muñeca ahora brilla con ${def.name}.`);
  };

  const handleCraft = () => {
    if (!canAfford) {
      pushNotice('Materiales insuficientes', 'Derrota enemigos en Vellumbra o desmonta piezas.');
      return;
    }
    const nextMaterials = { ...workshop.materials };
    (Object.keys(recipe) as MaterialId[]).forEach((mat) => {
      nextMaterials[mat] = Math.max(0, (nextMaterials[mat] || 0) - recipe[mat]);
    });

    const newPiece = buildCraftedPiece(selectedSlotDef, targetRank, workshop.soulElement);
    let nextExp = workshop.artisanExp + 120;
    let nextLevel = workshop.artisanLevel;
    let nextMax = workshop.artisanMaxExp;
    if (nextExp >= nextMax) {
      nextExp -= nextMax;
      nextLevel += 1;
      nextMax = Math.round(nextMax * 1.2);
    }

    onUpdateWorkshop({
      ...workshop,
      materials: nextMaterials,
      equipped: {
        ...workshop.equipped,
        [selectedSlot]: newPiece,
      },
      artisanExp: nextExp,
      artisanLevel: nextLevel,
      artisanMaxExp: nextMax,
    });

    pushNotice(
      'Pieza cosida y equipada',
      `${newPiece.name} · +${newPiece.attackBonus} ATQ · +${newPiece.hpBonus} HP`
    );
  };

  const handleRepair = () => {
    onRepairDoll();
    pushNotice('Porcelana restaurada', 'Las grietas han sido selladas con hilo dorado.');
  };

  const handleDismantle = () => {
    if (!equippedPiece) {
      pushNotice('Ranura vacía', 'Selecciona una ranura equipada para desmontar.');
      return;
    }
    const nextMaterials = { ...workshop.materials };
    (Object.keys(selectedSlotDef.recipe) as MaterialId[]).forEach((mat) => {
      const base = selectedSlotDef.recipe[mat];
      if (base > 0) {
        nextMaterials[mat] = (nextMaterials[mat] || 0) + Math.max(1, Math.floor(base * 0.6));
      }
    });

    onUpdateWorkshop({
      ...workshop,
      materials: nextMaterials,
      equipped: {
        ...workshop.equipped,
        [selectedSlot]: null,
      },
    });
    pushNotice('Pieza desmontada', `${equippedPiece.name} reciclada en materiales.`);
  };

  const leftSlots = DOLL_SLOTS.slice(0, 4);
  const rightSlots = DOLL_SLOTS.slice(4, 7);

  return (
    <div
      className="fixed inset-0 z-50 sd-dvh-screen flex flex-col overflow-hidden"
      style={{
        backgroundColor: '#14111c',
        backgroundImage: accessibility.reduceFlashes
          ? 'repeating-linear-gradient(90deg, #5c4227 0 118px, #3b2b1b 118px 122px)'
          : 'radial-gradient(ellipse 380px 300px at 90px 90px, #e8b84a44 0%, transparent 70%), radial-gradient(ellipse 100% 100% at 50% 50%, transparent 35%, #0b090e 100%), repeating-linear-gradient(90deg, #5c4227 0 118px, #3b2b1b 118px 122px)',
      }}
    >
      {/* Cabecera Fija del Taller */}
      <div className="shrink-0 px-3 sd-safe-top pb-2 md:px-6 md:pt-4 max-w-[1340px] w-full mx-auto">
        <PanelFrame laceCorners className="w-full px-3 py-2 md:px-4 md:py-3">
          <div className="flex items-center justify-between gap-2 md:gap-4">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#e8b84a" strokeWidth="2" strokeLinecap="square" aria-hidden="true" className="hidden sm:block shrink-0">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" />
            </svg>
            <h2 className="font-manda font-bold text-base sm:text-xl md:text-3xl tracking-wide text-left sm:text-center text-[#f1e6c8] flex-1 truncate">
              TALLER — Mesa de Costura · Candelilla
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden min-w-[44px] min-h-[44px] -my-1 -mr-1 flex items-center justify-center text-[#a79ba7] hover:text-[#fff9ef] cursor-pointer"
              aria-label="Cerrar Taller"
            >
              <X className="w-5 h-5" />
            </button>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#5fe4d3" strokeWidth="2" strokeLinecap="square" aria-hidden="true" className="hidden lg:block shrink-0">
              <path d="M15 4a5 5 0 0 0-4 7L4 18l2 2 7-7a5 5 0 0 0 7-4l-3 3-3-1-1-3z" />
            </svg>
          </div>
        </PanelFrame>
      </div>

      {/* Área Desplazable Central */}
      <div className="flex-1 overflow-y-auto sd-scroll-touch px-3 py-1 md:px-6 md:py-2">
        <div className="max-w-[1340px] w-full mx-auto flex flex-col gap-3 md:gap-4 pb-3">
          {/* Aviso flotante visible arriba dentro del scroll si existe */}
          {notice && (
            <div className="sd-panel-compact flex bg-[#14111c] lg:hidden">
              <div className="w-2.5 bg-[#e8b84a] shrink-0" />
              <div className="px-3 py-2">
                <div className="font-manda text-sm font-bold text-[#fff9ef]">{notice.title}</div>
                <div className="font-manda text-xs text-[#a79ba7]">{notice.detail}</div>
              </div>
            </div>
          )}

          {/* Cuerpo en dos columnas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 items-stretch">
            {/* Panel Izquierdo · Muñeca Actual + Ranuras + Personalización */}
            <PanelFrame
              className="lg:col-span-5 flex flex-col justify-between"
              title={
                <div className="text-center leading-tight">
                  <span>MUÑECA ACTUAL — </span>
                  <span className="text-[#e8b84a] tracking-widest text-sm md:text-base">
                    APRENDIZ
                  </span>
                </div>
              }
            >
              <div className="p-3 md:p-4 flex flex-col gap-3">
                {/* Visor de muñeca con las 7 ranuras alrededor */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 items-center relative">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-10 sm:inset-x-16 top-6 bottom-6 sd-ambient-glow"
                    style={{
                      background: `radial-gradient(circle, ${workshop.appearance.alma}33 0%, transparent 68%)`,
                    }}
                  />

                  {/* Ranuras Izquierdas (4) */}
                  <div className="flex flex-col gap-2 z-10">
                    {leftSlots.map((slot) => {
                      const eq = workshop.equipped[slot.id];
                      const isSel = selectedSlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlot(slot.id)}
                          className="min-h-[44px] flex flex-col items-center text-center cursor-pointer bg-transparent p-1 focus-visible:outline-4 focus-visible:outline-dashed focus-visible:outline-[#e8b84a]"
                        >
                          <div
                            className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center bg-[#24123a]"
                            style={{
                              border: `3px solid ${isSel ? '#e8b84a' : eq ? '#a67f46' : '#3d3242'}`,
                              boxShadow: isSel ? '0 0 0 3px #e8b84a55' : 'none',
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="22"
                              height="22"
                              fill="none"
                              stroke={eq ? '#e8b84a' : '#6b5c6f'}
                              strokeWidth="2"
                              strokeLinecap="square"
                              aria-hidden="true"
                            >
                              <path d={slot.iconPath} />
                            </svg>
                          </div>
                          <span className="font-manda text-xs sm:text-sm font-semibold text-[#f1e6c8] mt-0.5 leading-tight truncate max-w-full">
                            {slot.label}
                          </span>
                          <span
                            className="font-susurra text-[9px] sm:text-[10px]"
                            style={{ color: eq ? '#00e739' : '#a79ba7' }}
                          >
                            [{eq ? 'EQUIP.' : 'VACÍO'}]
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Muñeca Central (px=4 en móvil, px=5 en sm+) */}
                  <div className="flex flex-col items-center justify-center z-10 py-1">
                    <div className="sm:hidden">
                      <DollSprite
                        px={4}
                        alma={workshop.appearance.alma}
                        vestido={workshop.appearance.vestido}
                        cabello={workshop.appearance.cabello}
                        mascara={workshop.appearance.mascara}
                        reduceFlash={accessibility.reduceFlashes}
                      />
                    </div>
                    <div className="hidden sm:block">
                      <DollSprite
                        px={5}
                        alma={workshop.appearance.alma}
                        vestido={workshop.appearance.vestido}
                        cabello={workshop.appearance.cabello}
                        mascara={workshop.appearance.mascara}
                        reduceFlash={accessibility.reduceFlashes}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="w-24 sm:w-28 h-4 mt-1"
                      style={{ background: 'radial-gradient(ellipse, #0b090ecc 0%, transparent 72%)' }}
                    />
                  </div>

                  {/* Ranuras Derechas (3) */}
                  <div className="flex flex-col gap-2 z-10 self-start pt-2">
                    {rightSlots.map((slot) => {
                      const eq = workshop.equipped[slot.id];
                      const isSel = selectedSlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlot(slot.id)}
                          className="min-h-[44px] flex flex-col items-center text-center cursor-pointer bg-transparent p-1 focus-visible:outline-4 focus-visible:outline-dashed focus-visible:outline-[#e8b84a]"
                        >
                          <div
                            className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center bg-[#24123a]"
                            style={{
                              border: `3px solid ${isSel ? '#e8b84a' : eq ? '#a67f46' : '#3d3242'}`,
                              boxShadow: isSel ? '0 0 0 3px #e8b84a55' : 'none',
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="22"
                              height="22"
                              fill="none"
                              stroke={eq ? '#e8b84a' : '#6b5c6f'}
                              strokeWidth="2"
                              strokeLinecap="square"
                              aria-hidden="true"
                            >
                              <path d={slot.iconPath} />
                            </svg>
                          </div>
                          <span className="font-manda text-xs sm:text-sm font-semibold text-[#f1e6c8] mt-0.5 leading-tight truncate max-w-full">
                            {slot.label}
                          </span>
                          <span
                            className="font-susurra text-[9px] sm:text-[10px]"
                            style={{ color: eq ? '#00e739' : '#a79ba7' }}
                          >
                            [{eq ? 'EQUIP.' : 'VACÍO'}]
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Etiqueta de Alma y Nivel + Barra HP */}
                <div className="border-[3px] border-[#8a6a3b] bg-[#24123a] px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm md:text-base font-semibold">
                  <ElementIcon elementId={workshop.soulElement} size={18} />
                  <span className="truncate">
                    Nivel {playerLevel} · {soulElemDef.souls.split(',')[0]} ·{' '}
                    <span className="font-susurra" style={{ color: soulElemDef.main }}>
                      {soulElemDef.name}
                    </span>
                  </span>
                </div>

                <BicolorBar
                  label="HP"
                  valueText={`${playerHp}/${playerMaxHp}`}
                  percent={hpPct}
                  kind="hp"
                  colorblindMode={accessibility.colorblindMode}
                  height={16}
                />

                {/* Personalización directa de la muñeca */}
                <div className="border-t-2 border-[#3d3242] pt-3 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <span className="font-susurra text-[11px] text-[#e8b84a]">VESTIDO</span>
                    <div className="grid grid-cols-4 sm:flex gap-1.5">
                      {(['lirio', 'granate', 'musgo', 'noche'] as DollVestido[]).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleAppearanceChange({ vestido: v })}
                          className="min-h-[40px] sm:min-h-[34px] px-2 py-1 font-susurra text-[10px] cursor-pointer"
                          style={{
                            backgroundColor: workshop.appearance.vestido === v ? '#5d329e' : '#24123a',
                            border: `2px solid ${
                              workshop.appearance.vestido === v ? '#e8b84a' : '#3d3242'
                            }`,
                            color: workshop.appearance.vestido === v ? '#fff9ef' : '#a79ba7',
                          }}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <span className="font-susurra text-[11px] text-[#e8b84a]">CABELLO</span>
                    <div className="grid grid-cols-4 sm:flex gap-1.5">
                      {(['ciruela', 'hueso', 'vino', 'noche'] as DollCabello[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleAppearanceChange({ cabello: c })}
                          className="min-h-[40px] sm:min-h-[34px] px-2 py-1 font-susurra text-[10px] cursor-pointer"
                          style={{
                            backgroundColor: workshop.appearance.cabello === c ? '#5d329e' : '#24123a',
                            border: `2px solid ${
                              workshop.appearance.cabello === c ? '#e8b84a' : '#3d3242'
                            }`,
                            color: workshop.appearance.cabello === c ? '#fff9ef' : '#a79ba7',
                          }}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 min-h-[44px]">
                    <span className="font-susurra text-[11px] text-[#e8b84a]">MÁSCARA HILO CORTADO</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={workshop.appearance.mascara}
                      onClick={() =>
                        handleAppearanceChange({ mascara: !workshop.appearance.mascara })
                      }
                      className="relative w-14 h-8 cursor-pointer shrink-0"
                      style={{
                        backgroundColor: workshop.appearance.mascara ? '#1f6c66' : '#3d3242',
                        border: `3px solid ${
                          workshop.appearance.mascara ? '#123f3c' : '#2a1f2d'
                        }`,
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: 3,
                          left: workshop.appearance.mascara ? undefined : 3,
                          right: workshop.appearance.mascara ? 3 : undefined,
                          width: 18,
                          height: 18,
                          backgroundColor: workshop.appearance.mascara ? '#f1e6c8' : '#a79ba7',
                        }}
                      />
                    </button>
                  </div>

                  <div className="pt-1">
                    <div className="font-susurra text-[11px] text-[#e8b84a] mb-1.5">
                      ALMA SINTONIZADA (9 ELEMENTOS)
                    </div>
                    <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
                      {ELEMENTS.map((el) => {
                        const active = el.id === workshop.soulElement;
                        return (
                          <button
                            key={el.id}
                            type="button"
                            onClick={() => handleSoulElementChange(el.id)}
                            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center sm:justify-start gap-1 px-2 py-1 text-xs font-manda cursor-pointer"
                            style={{
                              backgroundColor: active ? el.deep : '#14111c',
                              border: `2px solid ${active ? '#e8b84a' : el.main}`,
                              color: '#f1e6c8',
                            }}
                          >
                            <ElementIcon elementId={el.id} size={14} />
                            <span className="truncate">{el.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </PanelFrame>

            {/* Columna Derecha · Materiales, Calidad de Rango y Artífice */}
            <div className="lg:col-span-7 flex flex-col gap-3 md:gap-4">
              {/* Panel Materiales */}
              <PanelFrame title="MATERIALES">
                <div className="p-3 md:p-4 grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3">
                  {MATERIALS_CATALOG.map((mat) => {
                    const qty = workshop.materials[mat.id] || 0;
                    const cost = recipe[mat.id] || 0;
                    return (
                      <div
                        key={mat.id}
                        className="flex flex-col border-[3px] border-[#8a6a3b] bg-[#24123a]"
                      >
                        <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-2 flex-1">
                          <MaterialPixelIcon id={mat.id} />
                          <div className="min-w-0">
                            <div className="font-manda text-xs sm:text-base font-semibold leading-tight text-[#f1e6c8] truncate">
                              {mat.name}
                            </div>
                            {cost > 0 && (
                              <div
                                className="font-susurra text-[9px] sm:text-[10px] mt-0.5"
                                style={{ color: qty >= cost ? '#5fe4d3' : '#f06060' }}
                              >
                                COSTE: {cost}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="h-5 bg-[#ffaa01] text-[#14111c] text-center font-susurra text-xs font-bold leading-5">
                          x{qty}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </PanelFrame>

              {/* Panel Inspección de Ranura + Calidad de Rango */}
              <PanelFrame title="CALIDAD DE RANGO">
                <div className="p-3 md:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
                    {RANK_ORDER.map((r) => (
                      <HexRankBadge
                        key={r}
                        rank={r}
                        size={44}
                        selected={targetRank === r}
                        onClick={() => setTargetRank(r)}
                      />
                    ))}
                  </div>
                  <div className="text-center font-manda text-xs sm:text-sm text-[#a79ba7]">
                    Rango de crafteo:{' '}
                    <span className="text-[#e8b84a] font-semibold">
                      {targetRank} · {RANK_TABLE[targetRank].name}
                    </span>{' '}
                    ({RANK_TABLE[targetRank].desc})
                  </div>

                  {/* Ficha de la pieza seleccionada */}
                  <div className="border-[3px] border-[#3d3242] bg-[#24123a]/70 p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <div className="font-susurra text-[10px] sm:text-[11px] text-[#e8b84a]">
                        RANURA: {selectedSlotDef.label}
                      </div>
                      {equippedPiece ? (
                        <div className="mt-1 space-y-1">
                          <div className="font-manda text-sm sm:text-base font-bold text-[#fff9ef] flex flex-wrap items-center gap-2">
                            <span>{equippedPiece.name}</span>
                            <ElementChip
                              elementId={equippedPiece.element}
                              size="sm"
                              showTag={accessibility.colorblindMode}
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#a79ba7]">
                            <span>+{equippedPiece.attackBonus} ATQ</span>
                            <span>+{equippedPiece.hpBonus} HP</span>
                            <span>+{equippedPiece.defenseBonus} DEF</span>
                            <RarityPips rarity={equippedPiece.rarity} />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 font-manda text-xs sm:text-sm text-[#a79ba7]">
                          [VACÍO] · Puedes coser <span className="text-[#f1e6c8]">{selectedSlotDef.craftName}</span>
                        </div>
                      )}
                    </div>
                    <div className="font-susurra text-[10px] text-[#a79ba7] max-w-xs">
                      RANGO (S–E) = HECHURA · RAREZA (1–5) = ESCASEZ
                    </div>
                  </div>
                </div>
              </PanelFrame>

              {/* Panel Artífice */}
              <PanelFrame title="ARTÍFICE">
                <div className="p-3 md:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 items-center">
                  <div className="space-y-1 font-manda text-base md:text-lg leading-snug">
                    <div className="text-[#5fe4d3] font-bold">Artífice: Ofelia</div>
                    <div className="flex items-center gap-2">
                      <span>Rango:</span>
                      <HexRankBadge rank="S" size={28} />
                    </div>
                    <div className="text-sm md:text-base">
                      Bonif: <span className="text-[#e8b84a]">+25% Éxito · −10% Costo</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <BicolorBar
                      label="EXP ARTESANA"
                      valueText={`Lv. ${workshop.artisanLevel} · ${workshop.artisanExp}/${workshop.artisanMaxExp}`}
                      percent={(workshop.artisanExp / workshop.artisanMaxExp) * 100}
                      kind="exp"
                      colorblindMode={accessibility.colorblindMode}
                      height={16}
                    />
                  </div>
                </div>
              </PanelFrame>

              {/* Aviso estilo UIKit en escritorio */}
              {notice && (
                <div className="hidden lg:flex sd-panel-compact bg-[#14111c]">
                  <div className="w-3 bg-[#e8b84a] shrink-0" />
                  <div className="px-4 py-2.5">
                    <div className="font-manda text-base font-bold text-[#fff9ef]">{notice.title}</div>
                    <div className="font-manda text-sm text-[#a79ba7]">{notice.detail}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Barra Inferior Fija de Acciones (Sellos de Cera siempre al alcance del pulgar) */}
      <div className="shrink-0 bg-[#0b090e]/95 lg:bg-transparent border-t-[3px] border-[#8a6a3b] lg:border-t-0 px-3 pt-2 sd-safe-bottom md:px-6 md:pb-4 max-w-[1340px] w-full mx-auto">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
          <WaxButton
            variant="crimson"
            onClick={handleCraft}
            className="min-h-[46px] md:h-14 px-1 sm:px-4 text-[11px] sm:text-base md:text-xl tracking-wide flex-col sm:flex-row gap-0.5 sm:gap-2"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff9ef" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M14 4l6 6-3 3-6-6zM11 7L4 14l2 2 7-7" />
            </svg>
            <span>CRAFTEAR</span>
          </WaxButton>
          <WaxButton
            variant="violet"
            onClick={handleRepair}
            className="min-h-[46px] md:h-14 px-1 sm:px-4 text-[11px] sm:text-base md:text-xl tracking-wide flex-col sm:flex-row gap-0.5 sm:gap-2"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff9ef" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M15 4a5 5 0 0 0-4 7L4 18l2 2 7-7a5 5 0 0 0 7-4l-3 3-3-1-1-3z" />
            </svg>
            <span>REPARAR</span>
          </WaxButton>
          <WaxButton
            variant="teal"
            onClick={handleDismantle}
            className="min-h-[46px] md:h-14 px-1 sm:px-4 text-[11px] sm:text-base md:text-xl tracking-wide flex-col sm:flex-row gap-0.5 sm:gap-2"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff9ef" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
            <span>DESMONTAR</span>
          </WaxButton>
          <WaxButton
            variant="smoke"
            onClick={onClose}
            className="min-h-[46px] md:h-14 px-1 sm:px-4 text-[11px] sm:text-base md:text-xl tracking-wide flex-col sm:flex-row gap-0.5 sm:gap-2"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff9ef" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M9 7L4 12l5 5M4 12h12a4 4 0 0 1 4 4v1" />
            </svg>
            <span>VOLVER</span>
          </WaxButton>
        </div>
      </div>
    </div>
  );
};
