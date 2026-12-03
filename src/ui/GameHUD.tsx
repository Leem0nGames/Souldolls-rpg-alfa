import React, { useEffect, useState } from 'react';
import { EngineStats } from '../engine/core/Engine';
import { NPCDialogue } from '../engine/entities/NPC';
import { QuestRuntimeState, QuestObjective } from '../engine/quests/QuestData';
import { ELEMENT_MAP, ElementId, getElementMultiplier } from '../engine/magic/Elements';
import { ELEMENT_PRIMARY_SPELL, SPELL_CATALOG } from '../engine/magic/SpellData';
import { DollAppearance, DollSprite } from './brand/DollSprite';
import { ElementChip, ElementIcon } from './brand/ElementUI';
import {
  AccessibilityOptions,
  BicolorBar,
  HexRankBadge,
  PanelFrame,
  WaxButton,
} from './brand/VellumbraUIKit';
import {
  Compass,
  MapPin,
  Scroll,
  Sword,
  X,
  CheckCircle2,
  HelpCircle,
  Menu,
  BookOpen,
  Settings,
  Scissors,
  Home,
} from 'lucide-react';

interface GameHUDProps {
  stats: EngineStats | null;
  dialogue?: NPCDialogue | null;
  appearance: DollAppearance;
  accessibility: AccessibilityOptions;
  toastMessage: string | null;
  onCloseDialogue?: () => void;
  onInteract?: () => void;
  onCastSpell?: (spellId: string) => void;
  onAttack?: () => void;
  onAcceptQuest?: (questId: string) => void;
  onDeliverQuest?: (questId: string) => void;
  onOpenWorkshop: () => void;
  onOpenGrimorio: () => void;
  onOpenOptions: () => void;
  onOpenCover: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  dialogue,
  appearance,
  accessibility,
  toastMessage,
  onCloseDialogue,
  onInteract,
  onCastSpell,
  onAttack,
  onAcceptQuest,
  onDeliverQuest,
  onOpenWorkshop,
  onOpenGrimorio,
  onOpenOptions,
  onOpenCover,
}) => {
  const [showHelp, setShowHelp] = useState(false);
  const [showQuestLog, setShowQuestLog] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeElement: ElementId = stats?.activeElement || 'marea';
  const soulSpellId = ELEMENT_PRIMARY_SPELL[activeElement];
  const soulSpell = SPELL_CATALOG[soulSpellId];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyQ') {
        setShowQuestLog((prev) => !prev);
      } else if (e.code === 'Digit1' && onCastSpell) {
        onCastSpell('fireball');
      } else if (e.code === 'Digit2' && onCastSpell) {
        onCastSpell('heal');
      } else if (e.code === 'Digit3' && onCastSpell) {
        onCastSpell('shockwave');
      } else if (e.code === 'Digit4' && onCastSpell && soulSpell) {
        onCastSpell(soulSpell.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCastSpell, soulSpell]);

  const hpPercent = stats ? Math.max(0, Math.min(100, (stats.playerHp / stats.playerMaxHp) * 100)) : 100;
  const manaPercent = stats ? Math.max(0, Math.min(100, (stats.playerMana / stats.playerMaxMana) * 100)) : 100;
  const xpPercent = stats ? Math.max(0, Math.min(100, (stats.playerXp / stats.playerMaxXp) * 100)) : 0;

  const activeQuestsCount =
    stats?.quests?.filter((q) => q.status === 'active' || q.status === 'completed').length || 0;

  const targetMult =
    stats?.targetInfo ? getElementMultiplier(activeElement, stats.targetInfo.element) : 1;

  const hotbarSpells = [
    { keyLabel: '1', spell: SPELL_CATALOG.fireball },
    { keyLabel: '2', spell: SPELL_CATALOG.heal },
    { keyLabel: '3', spell: SPELL_CATALOG.shockwave },
    ...(soulSpell && !['fireball', 'heal', 'shockwave'].includes(soulSpell.id)
      ? [{ keyLabel: '4', spell: soulSpell }]
      : []),
  ];

  const handleMenuAction = (fn: () => void) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none px-2.5 pb-3 sd-safe-top md:p-4 flex flex-col justify-between font-manda z-30">
      {/* Backdrop transparente para cerrar menú móvil tocando fuera */}
      {mobileMenuOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 bg-[#0b090e]/35 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Bloque Superior del HUD */}
      <div className="flex flex-col gap-1.5 md:gap-2.5 w-full relative z-40">
        {/* Fila principal: Tarjeta vital izq + Menú compacto der (móvil/tablet) o Barra completa (escritorio) */}
        <div className="flex items-start justify-between gap-2 w-full">
          {/* Arriba-Izquierda: Marco vital compacto de Muñeca Aprendiz */}
          <PanelFrame
            compact
            className="pointer-events-auto p-1.5 md:p-2.5 flex-1 min-w-0 max-w-[calc(100%-54px)] sm:max-w-[330px] lg:flex-none lg:min-w-[290px]"
          >
            <div className="flex items-center gap-2 md:gap-3">
              {/* Retrato Doll: 44x44 en móvil, 64x64 en escritorio */}
              <div className="relative w-11 h-11 md:w-16 md:h-16 shrink-0 border-[3px] border-[#8a6a3b] bg-[#24123a] overflow-hidden">
                <div className="md:hidden" style={{ position: 'absolute', left: -5, top: -3 }}>
                  <DollSprite
                    px={2}
                    alma={appearance.alma}
                    vestido={appearance.vestido}
                    cabello={appearance.cabello}
                    mascara={appearance.mascara}
                    reduceFlash={accessibility.reduceFlashes}
                  />
                </div>
                <div className="hidden md:block" style={{ position: 'absolute', left: -3, top: -6 }}>
                  <DollSprite
                    px={3}
                    alma={appearance.alma}
                    vestido={appearance.vestido}
                    cabello={appearance.cabello}
                    mascara={appearance.mascara}
                    reduceFlash={accessibility.reduceFlashes}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-manda font-bold text-xs md:text-sm text-[#fff9ef] truncate">
                      Muñeca Aprendiz
                    </span>
                    <span className="md:hidden inline-flex items-center gap-1 px-1 py-0.5 bg-[#1b1226] border border-[#3d3242] shrink-0">
                      <ElementIcon elementId={activeElement} size={11} />
                      <span className="font-susurra text-[8px] text-[#f1e6c8]">
                        {ELEMENT_MAP[activeElement].name.slice(0, 4)}
                      </span>
                    </span>
                  </div>
                  <span className="font-susurra text-[9px] md:text-[10px] text-[#e8b84a] shrink-0">
                    NV {stats ? stats.playerLevel : 1}
                  </span>
                </div>

                <div className="hidden md:flex items-center justify-between gap-2">
                  <ElementChip
                    elementId={activeElement}
                    size="sm"
                    showTag={accessibility.colorblindMode}
                  />
                </div>

                <BicolorBar
                  compact
                  label="HP"
                  valueText={`${stats ? stats.playerHp : 100}/${stats ? stats.playerMaxHp : 100}`}
                  percent={hpPercent}
                  kind="hp"
                  colorblindMode={accessibility.colorblindMode}
                  height={9}
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <BicolorBar
                    compact
                    label="ALMA"
                    valueText={`${stats ? stats.playerMana : 100}`}
                    percent={manaPercent}
                    kind="mana"
                    height={7}
                  />
                  <BicolorBar
                    compact
                    label="EXP"
                    valueText={`${stats ? stats.playerXp : 0}/${stats ? stats.playerMaxXp : 100}`}
                    percent={xpPercent}
                    kind="exp"
                    height={7}
                  />
                </div>
              </div>
            </div>
          </PanelFrame>

          {/* Arriba-Centro en Escritorio (lg+): Tarjeta completa de Objetivo */}
          {stats?.targetInfo && (
            <PanelFrame
              compact
              className="hidden lg:block pointer-events-auto p-2.5 min-w-[270px] max-w-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <HexRankBadge rank={stats.targetInfo.rank} size={30} />
                  <div className="min-w-0">
                    <div className="font-manda font-bold text-sm text-[#ffd6e4] truncate">
                      {stats.targetInfo.name}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <ElementChip
                        elementId={stats.targetInfo.element}
                        size="sm"
                        showTag={accessibility.colorblindMode}
                      />
                      {targetMult !== 1 && (
                        <span
                          className="font-susurra text-[10px] px-1.5 py-0.5"
                          style={{
                            backgroundColor: targetMult === 2 ? '#e8b84a' : '#3c1c6f',
                            color: targetMult === 2 ? '#14111c' : '#d1befe',
                          }}
                        >
                          {targetMult === 2 ? '×2' : '½'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="font-susurra text-[10px] text-[#f06060] shrink-0">
                  NV {stats.targetInfo.level}
                </span>
              </div>

              <BicolorBar
                label="VITALIDAD"
                valueText={`${stats.targetInfo.hp}/${stats.targetInfo.maxHp}`}
                percent={(stats.targetInfo.hp / stats.targetInfo.maxHp) * 100}
                kind="hp"
                colorblindMode={accessibility.colorblindMode}
                height={12}
              />
            </PanelFrame>
          )}

          {/* Arriba-Derecha (Móvil / Tablet < lg): Botón Menú Compacto Desplegable */}
          <div className="pointer-events-auto relative lg:hidden shrink-0" data-hud-interactive="true">
            <WaxButton
              variant={mobileMenuOpen ? 'crimson' : 'violet'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="relative w-11 h-11 p-0"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Cerrar menú del juego' : 'Abrir menú del juego'}
              title="Menú de Vellumbra"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-[#fff9ef]" />
              ) : (
                <Menu className="w-5 h-5 text-[#fff9ef]" />
              )}
              {!mobileMenuOpen && activeQuestsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#ffaa01] border-2 border-[#0b090e] text-[#14111c] font-susurra text-[9px] font-bold flex items-center justify-center">
                  {activeQuestsCount}
                </span>
              )}
            </WaxButton>

            {mobileMenuOpen && (
              <PanelFrame
                compact
                className="absolute top-full right-0 mt-1.5 w-60 p-2.5 space-y-2 z-50"
              >
                {/* Ubicación y Coordenadas */}
                <div className="bg-[#24123a] border-2 border-[#3d3242] px-2.5 py-2 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5fe4d3]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {stats?.inDungeon
                        ? 'Cripta de las Almas'
                        : stats?.regionName || 'Umbral de Vellumbra'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-susurra text-[#a79ba7]">
                    <Compass className="w-3 h-3 text-[#e8b84a]" />
                    <span>
                      X: {stats ? stats.playerPos.x : 0} · Z: {stats ? stats.playerPos.z : 0}
                    </span>
                  </div>
                </div>

                {/* Accesos Rápidos con hitbox >= 44px */}
                <div className="flex flex-col gap-1.5">
                  <WaxButton
                    variant="crimson"
                    onClick={() => handleMenuAction(onOpenWorkshop)}
                    className="w-full min-h-[44px] justify-between px-3 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-[#fcecb8]" />
                      Taller de Costura
                    </span>
                    <span className="font-susurra text-[9px] text-[#fcecb8]">T</span>
                  </WaxButton>

                  <WaxButton
                    variant="violet"
                    onClick={() => handleMenuAction(onOpenGrimorio)}
                    className="w-full min-h-[44px] justify-between px-3 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#d1befe]" />
                      Grimorio Elemental
                    </span>
                    <span className="font-susurra text-[9px] text-[#d1befe]">G</span>
                  </WaxButton>

                  <WaxButton
                    variant="amber"
                    onClick={() => handleMenuAction(() => setShowQuestLog(true))}
                    className="w-full min-h-[44px] justify-between px-3 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <Scroll className="w-4 h-4 text-[#fcecb8]" />
                      Diario de Misiones
                    </span>
                    {activeQuestsCount > 0 ? (
                      <span className="px-1.5 py-0.5 bg-[#ffaa01] text-[#14111c] font-susurra text-[9px] font-bold">
                        {activeQuestsCount}
                      </span>
                    ) : (
                      <span className="font-susurra text-[9px] text-[#fcecb8]">Q</span>
                    )}
                  </WaxButton>

                  <WaxButton
                    variant="teal"
                    onClick={() => handleMenuAction(onOpenOptions)}
                    className="w-full min-h-[44px] justify-between px-3 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-[#d8fbf7]" />
                      Opciones
                    </span>
                    <span className="font-susurra text-[9px] text-[#d8fbf7]">O</span>
                  </WaxButton>

                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t-2 border-[#2a1f2d]">
                    <WaxButton
                      variant="smoke"
                      onClick={() => handleMenuAction(() => setShowHelp(true))}
                      className="min-h-[44px] px-2 text-xs"
                    >
                      <HelpCircle className="w-4 h-4 text-[#e8b84a]" />
                      Guía
                    </WaxButton>
                    <WaxButton
                      variant="smoke"
                      onClick={() => handleMenuAction(onOpenCover)}
                      className="min-h-[44px] px-2 text-xs"
                    >
                      <Home className="w-4 h-4 text-[#e8b84a]" />
                      Portada
                    </WaxButton>
                  </div>
                </div>
              </PanelFrame>
            )}
          </div>

          {/* Arriba-Derecha (Escritorio lg+): Barra Rápida Clásica */}
          <div className="pointer-events-auto hidden lg:flex flex-wrap items-center gap-1.5">
            <PanelFrame compact className="px-2.5 py-1.5 text-xs flex items-center gap-2.5">
              {stats?.regionName && (
                <div className="flex items-center gap-1.5 text-[#5fe4d3] font-semibold border-r-2 border-[#3d3242] pr-2.5">
                  <MapPin className="w-3.5 h-3.5 text-[#5fe4d3]" />
                  <span>{stats.inDungeon ? 'Cripta de las Almas' : stats.regionName}</span>
                </div>
              )}
              <div className="flex items-center gap-1 text-[#a79ba7] font-susurra text-[10px]">
                <Compass className="w-3.5 h-3.5 text-[#e8b84a]" />
                <span>
                  {stats ? stats.playerPos.x : 0},{stats ? stats.playerPos.z : 0}
                </span>
              </div>
            </PanelFrame>

            <WaxButton
              variant="crimson"
              onClick={onOpenWorkshop}
              className="px-2.5 py-1.5 text-xs"
              title="Abrir Taller de Costura (T)"
            >
              Taller <span className="font-susurra text-[9px] text-[#fcecb8]">T</span>
            </WaxButton>

            <WaxButton
              variant="violet"
              onClick={onOpenGrimorio}
              className="px-2.5 py-1.5 text-xs"
              title="Abrir Grimorio Elemental (G)"
            >
              Grimorio <span className="font-susurra text-[9px] text-[#d1befe]">G</span>
            </WaxButton>

            <WaxButton
              variant="amber"
              onClick={() => setShowQuestLog(true)}
              className="relative px-2.5 py-1.5 text-xs"
              title="Diario de Misiones (Q)"
            >
              <Scroll className="w-3.5 h-3.5 text-[#fcecb8]" />
              <span>Diario</span>
              {activeQuestsCount > 0 && (
                <span className="ml-0.5 px-1 bg-[#ffaa01] text-[#14111c] font-susurra text-[9px] font-bold">
                  {activeQuestsCount}
                </span>
              )}
            </WaxButton>

            <WaxButton
              variant="teal"
              onClick={onOpenOptions}
              className="px-2.5 py-1.5 text-xs"
              title="Opciones y Accesibilidad (O)"
            >
              Opciones
            </WaxButton>

            <WaxButton
              variant="smoke"
              onClick={() => setShowHelp((prev) => !prev)}
              className="px-2 py-1.5 text-xs"
              title="Ayuda y Portada"
              aria-label="Ayuda"
            >
              <HelpCircle className="w-4 h-4 text-[#e8b84a]" />
            </WaxButton>
          </div>
        </div>

        {/* Barra de Objetivo Ultra-Delgada en Móvil / Tablet (< lg) */}
        {stats?.targetInfo && (
          <PanelFrame compact className="lg:hidden pointer-events-auto px-2 py-1.5 w-full sm:max-w-md">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <HexRankBadge rank={stats.targetInfo.rank} size={22} />
                <span className="font-manda font-bold text-xs text-[#ffd6e4] truncate">
                  {stats.targetInfo.name}
                </span>
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 shrink-0"
                  style={{
                    backgroundColor: ELEMENT_MAP[stats.targetInfo.element].deep,
                    border: `2px solid ${ELEMENT_MAP[stats.targetInfo.element].main}`,
                  }}
                >
                  <ElementIcon elementId={stats.targetInfo.element} size={11} />
                  <span className="font-manda text-[10px] text-[#f1e6c8]">
                    {ELEMENT_MAP[stats.targetInfo.element].name}
                  </span>
                </span>
                {targetMult !== 1 && (
                  <span
                    className="font-susurra text-[9px] px-1 py-0.5 shrink-0"
                    style={{
                      backgroundColor: targetMult === 2 ? '#e8b84a' : '#3c1c6f',
                      color: targetMult === 2 ? '#14111c' : '#d1befe',
                    }}
                  >
                    {targetMult === 2 ? '×2' : '½'}
                  </span>
                )}
              </div>
              <span className="font-susurra text-[9px] text-[#f06060] shrink-0">
                NV {stats.targetInfo.level}
              </span>
            </div>

            <BicolorBar
              compact
              label="VITALIDAD"
              valueText={`${stats.targetInfo.hp}/${stats.targetInfo.maxHp}`}
              percent={(stats.targetInfo.hp / stats.targetInfo.maxHp) * 100}
              kind="hp"
              colorblindMode={accessibility.colorblindMode}
              height={8}
            />
          </PanelFrame>
        )}
      </div>

      {/* Aviso Central estilo UIKit */}
      {toastMessage && (
        <div className="pointer-events-none mx-auto my-auto sd-panel-compact flex bg-[#14111c] max-w-[90vw] sm:max-w-md z-30">
          <div className="w-2.5 sm:w-3 bg-[#e8b84a] shrink-0" />
          <div className="px-3 py-2 sm:px-4 font-manda text-xs sm:text-sm font-bold text-[#fff9ef]">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Aviso de proximidad NPC (Rhogar) elevado en móvil para no chocar con controles */}
      {stats?.nearNpc && !dialogue && (
        <div className="pointer-events-auto mx-auto mb-48 md:my-auto z-30">
          <WaxButton
            variant="violet"
            onClick={onInteract}
            className="min-h-[44px] px-4 py-2.5 md:px-5 md:py-3 text-xs sm:text-sm"
          >
            Hablar con Rhogar <span className="hidden md:inline">(Pulsa E)</span>
          </WaxButton>
        </div>
      )}

      {/* Caja de Diálogo Oficial (sin desbordamiento en móvil) */}
      {dialogue && (
        <div
          className="pointer-events-auto fixed inset-x-3 md:inset-x-auto md:bottom-24 md:left-1/2 md:-translate-x-1/2 z-40 max-w-xl md:w-full"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <PanelFrame className="p-3 md:p-4">
            <div className="flex gap-3 md:gap-4">
              {/* Retrato adaptado: 56x56 en móvil, 80x80 en escritorio */}
              <div className="relative flex-none w-14 h-14 md:w-20 md:h-20 border-[3px] md:border-4 border-[#8a6a3b] bg-[#24123a] overflow-hidden">
                <div className="md:hidden" style={{ position: 'absolute', left: -3, top: 0 }}>
                  <DollSprite
                    px={3}
                    alma="#e8b84a"
                    vestido="noche"
                    cabello="hueso"
                    reduceFlash={accessibility.reduceFlashes}
                  />
                </div>
                <div className="hidden md:block" style={{ position: 'absolute', left: -6, top: 2 }}>
                  <DollSprite
                    px={4}
                    alma="#e8b84a"
                    vestido="noche"
                    cabello="hueso"
                    reduceFlash={accessibility.reduceFlashes}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block px-2 py-0.5 bg-[#e8b84a] text-[#14111c] font-susurra text-[10px] md:text-xs font-bold tracking-wider truncate">
                    {dialogue.name}
                  </span>
                  <button
                    type="button"
                    onClick={onCloseDialogue}
                    className="min-w-[44px] min-h-[44px] -my-2 -mr-2 flex items-center justify-center text-[#a79ba7] hover:text-[#fff9ef] cursor-pointer"
                    aria-label="Cerrar diálogo"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="font-susurra text-[10px] text-[#9b6bff] mt-1">
                  {dialogue.title}
                </div>
                <p className="font-manda text-sm md:text-base leading-snug text-[#f1e6c8] mt-1.5 max-h-32 overflow-y-auto sd-scroll-touch pr-1">
                  {dialogue.text}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t-2 border-[#2a1f2d] flex flex-wrap items-center justify-end gap-2 pr-4">
              {dialogue.availableQuest && onAcceptQuest && (
                <WaxButton
                  variant="amber"
                  onClick={() => onAcceptQuest(dialogue.availableQuest!.id)}
                  className="min-h-[44px] text-xs px-3 py-1.5"
                >
                  Aceptar: {dialogue.availableQuest.title}
                </WaxButton>
              )}

              {dialogue.completedQuest && onDeliverQuest && (
                <WaxButton
                  variant="teal"
                  onClick={() => onDeliverQuest(dialogue.completedQuest!.id)}
                  className="min-h-[44px] text-xs px-3 py-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#fcecb8]" />
                  Reclamar Recompensa
                </WaxButton>
              )}

              <WaxButton
                variant="smoke"
                onClick={onCloseDialogue}
                className="min-h-[44px] text-xs px-3 py-1.5"
              >
                Cerrar
              </WaxButton>
            </div>

            {/* Indicador triangular inferior derecho (#e8b84a) */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: 12,
                bottom: 10,
                width: 14,
                height: 10,
                backgroundColor: '#e8b84a',
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              }}
            />
          </PanelFrame>
        </div>
      )}

      {/* Modal Diario de Misiones */}
      {showQuestLog && (
        <div className="pointer-events-auto fixed inset-0 z-50 bg-[#0b090e]/88 flex items-center justify-center p-3 md:p-4">
          <PanelFrame
            laceCorners
            className="max-w-lg w-full max-h-[90dvh] flex flex-col"
            title="DIARIO DE MISIONES"
            titleIcon={<Scroll className="w-5 h-5 text-[#e8b84a]" />}
            rightHeaderSlot={
              <button
                type="button"
                onClick={() => setShowQuestLog(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#a79ba7] hover:text-[#fff9ef] cursor-pointer"
                aria-label="Cerrar diario"
              >
                <X className="w-5 h-5" />
              </button>
            }
          >
            <div className="p-3.5 md:p-4 flex-1 overflow-y-auto sd-scroll-touch space-y-3">
              <p className="font-cuenta text-base md:text-lg text-[#d1befe] border-b-2 border-[#2a1f2d] pb-2">
                Crónica de los hilos anudados bajo las velas de Vellumbra.
              </p>

              {stats?.quests && stats.quests.length > 0 ? (
                stats.quests.map((q: QuestRuntimeState) => {
                  const statusMap: Record<string, { label: string; bd: string; fg: string }> = {
                    available: { label: 'DISPONIBLE', bd: '#a67f46', fg: '#e8b84a' },
                    active: { label: 'ACTIVA', bd: '#7f4ad6', fg: '#d1befe' },
                    completed: { label: 'COMPLETADA', bd: '#32a89c', fg: '#5fe4d3' },
                    delivered: { label: 'ENTREGADA', bd: '#3d3242', fg: '#a79ba7' },
                  };
                  const st = statusMap[q.status] || statusMap.available;

                  return (
                    <div
                      key={q.id}
                      className="p-3 md:p-3.5 bg-[#24123a]/60 space-y-2"
                      style={{ border: `3px solid ${st.bd}` }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-manda font-bold text-sm md:text-base text-[#fff9ef]">
                          {q.title}
                        </h4>
                        <span
                          className="font-susurra text-[10px] px-2 py-0.5 bg-[#14111c] border-2"
                          style={{ borderColor: st.bd, color: st.fg }}
                        >
                          [{st.label}]
                        </span>
                      </div>
                      <p className="font-manda text-xs md:text-sm text-[#a79ba7] leading-snug">
                        {q.description}
                      </p>

                      <div className="space-y-1 pt-2 border-t-2 border-[#3d3242]">
                        {q.objectives.map((obj: QuestObjective, oIdx: number) => (
                          <div key={oIdx} className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={
                                obj.completed ? 'line-through text-[#6b5c6f]' : 'text-[#f1e6c8]'
                              }
                            >
                              · {obj.description}
                            </span>
                            <span
                              className="font-susurra text-[11px] shrink-0"
                              style={{ color: obj.completed ? '#00e739' : '#ffaa01' }}
                            >
                              {obj.currentCount}/{obj.targetCount}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="font-susurra text-[10px] text-[#e8b84a] pt-1">
                        RECOMPENSA: {q.rewards.rewardText}
                      </div>

                      {q.status === 'available' && onAcceptQuest && (
                        <WaxButton
                          variant="amber"
                          onClick={() => onAcceptQuest(q.id)}
                          className="w-full min-h-[44px] py-2 text-xs"
                        >
                          Aceptar Encargo
                        </WaxButton>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center text-sm text-[#a79ba7] py-6">
                  Sin encargos registrados todavía.
                </div>
              )}
            </div>

            <div className="p-3 border-t-2 border-[#2a1f2d] sd-safe-bottom">
              <WaxButton
                variant="smoke"
                onClick={() => setShowQuestLog(false)}
                className="w-full min-h-[44px] py-2 text-sm"
              >
                Volver a Vellumbra
              </WaxButton>
            </div>
          </PanelFrame>
        </div>
      )}

      {/* Barra Inferior Clásica (solo Tablet / Escritorio md+ · en móvil los hechizos van en arco táctil) */}
      <div className="hidden md:flex justify-center w-full">
        <PanelFrame compact className="pointer-events-auto p-1.5 flex items-center gap-2">
          {/* Ataque Básico con elemento de Alma */}
          <button
            type="button"
            onClick={onAttack}
            className="h-12 px-2.5 bg-[#24123a] border-[3px] border-[#a67f46] hover:border-[#e8b84a] flex items-center gap-2 text-[#fff9ef] cursor-pointer"
            title={`Ataque con Alma de ${ELEMENT_MAP[activeElement].name} (Espacio)`}
          >
            <Sword className="w-5 h-5 text-[#e8b84a] shrink-0" />
            <div className="text-left leading-none">
              <div className="font-manda text-xs font-bold">Espada</div>
              <div className="font-susurra text-[9px] text-[#e8b84a] mt-0.5">
                {ELEMENT_MAP[activeElement].name}
              </div>
            </div>
          </button>

          {/* Ranuras de Hechizos Elementales (1-4) */}
          {hotbarSpells.map(({ keyLabel, spell }) => {
            const elem = ELEMENT_MAP[spell.element];
            return (
              <button
                key={spell.id}
                type="button"
                onClick={() => onCastSpell && onCastSpell(spell.id)}
                className="h-12 px-2.5 flex items-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: elem.deep,
                  border: `3px solid ${elem.main}`,
                  color: '#f1e6c8',
                }}
                title={`${spell.name} (${elem.name} · ${spell.manaCost} Maná)`}
              >
                <ElementIcon elementId={spell.element} size={18} />
                <div className="text-left leading-none">
                  <div className="font-manda text-xs font-bold whitespace-nowrap">{elem.name}</div>
                  <div className="font-susurra text-[9px] text-[#e8b84a] mt-0.5">
                    {keyLabel} · {spell.manaCost}M
                  </div>
                </div>
              </button>
            );
          })}
        </PanelFrame>
      </div>

      {/* Modal Guía de Controles y Navegación */}
      {showHelp && (
        <div className="pointer-events-auto fixed inset-0 z-50 bg-[#0b090e]/88 flex items-center justify-center p-3 md:p-4">
          <PanelFrame
            laceCorners
            className="max-w-md w-full max-h-[90dvh] flex flex-col"
            title="GUÍA DE VELLUMBRA"
            rightHeaderSlot={
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#a79ba7] hover:text-[#fff9ef] cursor-pointer"
                aria-label="Cerrar guía"
              >
                <X className="w-5 h-5" />
              </button>
            }
          >
            <div className="p-4 md:p-5 space-y-3 font-manda text-sm text-[#f1e6c8] overflow-y-auto sd-scroll-touch">
              <div className="space-y-1">
                <div className="font-susurra text-[11px] text-[#e8b84a]">EXPLORACIÓN Y TÁCTIL</div>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Joystick / WASD:</strong> Mover a la muñeca.
                </p>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Arrastre Derecho:</strong> Rotar cámara libre.
                </p>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Arco Derecho / 1–4:</strong> Hechizos
                  elementales alrededor del botón de Espada.
                </p>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Chispa / E:</strong> Hablar con Rhogar o
                  entrar a la Cripta.
                </p>
              </div>

              <div className="space-y-1 border-t-2 border-[#2a1f2d] pt-2">
                <div className="font-susurra text-[11px] text-[#9b6bff]">TALLER Y GRIMORIO</div>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Taller (T):</strong> Ranuras, vestido, cabello
                  y sintonía elemental.
                </p>
                <p className="text-[#a79ba7]">
                  · <strong className="text-[#f1e6c8]">Grimorio (G):</strong> Los 9 elementos y
                  matriz ×2 / ½.
                </p>
              </div>

              <div className="pt-2 flex gap-2">
                <WaxButton
                  variant="smoke"
                  onClick={() => {
                    setShowHelp(false);
                    onOpenCover();
                  }}
                  className="flex-1 min-h-[44px] py-2 text-xs"
                >
                  Ir a Portada
                </WaxButton>
                <WaxButton
                  variant="crimson"
                  onClick={() => setShowHelp(false)}
                  className="flex-1 min-h-[44px] py-2 text-xs"
                >
                  Continuar
                </WaxButton>
              </div>
            </div>
          </PanelFrame>
        </div>
      )}
    </div>
  );
};
