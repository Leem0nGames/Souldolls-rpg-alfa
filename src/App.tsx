import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Engine, EngineStats, EngineLoadingState } from './engine/core/Engine';
import { NPCDialogue } from './engine/entities/NPC';
import { MobileControls } from './ui/MobileControls';
import { GameHUD } from './ui/GameHUD';
import { LoadingScreen } from './ui/LoadingScreen';
import { CoverScreen } from './ui/brand/CoverScreen';
import { TallerCosturaModal } from './ui/workshop/TallerCosturaModal';
import { GrimorioModal } from './ui/brand/GrimorioModal';
import { OptionsModal } from './ui/brand/OptionsModal';
import {
  AccessibilityOptions,
  DEFAULT_ACCESSIBILITY,
} from './ui/brand/VellumbraUIKit';
import {
  computeWorkshopBonuses,
  INITIAL_WORKSHOP_STATE,
  MaterialId,
  WorkshopState,
} from './ui/workshop/WorkshopTypes';
import { ELEMENT_MAP, ElementId } from './engine/magic/Elements';
import { SpriteDiagnosticOverlay } from './components/SpriteDiagnosticOverlay';

const ACCESSIBILITY_STORAGE_KEY = 'souldolls_vellumbra_accessibility_v1';

function loadAccessibility(): AccessibilityOptions {
  try {
    const raw = localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_ACCESSIBILITY, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_ACCESSIBILITY;
}

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const [stats, setStats] = useState<EngineStats | null>(null);
  const [dialogue, setDialogue] = useState<NPCDialogue | null>(null);
  const [loadingState, setLoadingState] = useState<EngineLoadingState>({
    progress: 10,
    status: 'Invocando el Umbral de Vellumbra...',
    isComplete: false,
  });
  const [showLoadingScreen, setShowLoadingScreen] = useState(true);
  const [showCoverScreen, setShowCoverScreen] = useState(true);
  const [activeOverlay, setActiveOverlay] = useState<'none' | 'workshop' | 'grimorio' | 'options'>(
    'none'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [accessibility, setAccessibility] = useState<AccessibilityOptions>(loadAccessibility);
  const [workshop, setWorkshop] = useState<WorkshopState>(INITIAL_WORKSHOP_STATE);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  // Apply accessibility attributes to <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-text-scale', accessibility.textScale);
    root.setAttribute('data-reduce-flash', String(accessibility.reduceFlashes));
    root.setAttribute('data-colorblind', String(accessibility.colorblindMode));

    if (engineRef.current) {
      engineRef.current.player.reduceFlashes = accessibility.reduceFlashes;
    }

    try {
      localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(accessibility));
    } catch {
      // ignore
    }
  }, [accessibility]);

  // Sync workshop appearance, soul element, and equipment bonuses with 3D Player
  useEffect(() => {
    if (!engineRef.current) return;
    const bonuses = computeWorkshopBonuses(workshop.equipped);
    engineRef.current.player.applyWorkshopBonuses(
      workshop.soulElement,
      bonuses.attackBonus,
      bonuses.hpBonus,
      bonuses.defenseBonus
    );
    engineRef.current.player.setAppearance(workshop.appearance, workshop.equipped);
  }, [workshop]);

  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new Engine(containerRef.current);
    engineRef.current = engine;

    // Initial sync
    const initBonuses = computeWorkshopBonuses(workshop.equipped);
    engine.player.reduceFlashes = accessibility.reduceFlashes;
    engine.player.applyWorkshopBonuses(
      workshop.soulElement,
      initBonuses.attackBonus,
      initBonuses.hpBonus,
      initBonuses.defenseBonus
    );
    engine.player.setAppearance(workshop.appearance, workshop.equipped);

    engine.onLoadingProgress = (state) => {
      setLoadingState(state);
      if (state.isComplete) {
        setTimeout(() => {
          setShowLoadingScreen(false);
        }, 500);
      }
    };

    engine.onStatsUpdate = (newStats) => {
      setStats(newStats);
    };

    engine.onDialogueChange = (newDialogue) => {
      setDialogue(newDialogue);
    };

    engine.onSpellCastMessage = (msg) => {
      showToast(msg);
    };

    engine.onMaterialDrop = (materialId, amount, label) => {
      setWorkshop((prev) => ({
        ...prev,
        materials: {
          ...prev.materials,
          [materialId as MaterialId]: (prev.materials[materialId as MaterialId] || 0) + amount,
        },
      }));
      showToast(`Material obtenido: +${amount} ${label}`);
    };

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global keyboard shortcuts (T Taller, G Grimorio, O Opciones, Escape)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (showLoadingScreen) return;
      if (e.code === 'Escape') {
        if (activeOverlay !== 'none') {
          setActiveOverlay('none');
        }
        return;
      }
      if (showCoverScreen && activeOverlay === 'none') return;

      if (e.code === 'KeyT') {
        setActiveOverlay((cur) => (cur === 'workshop' ? 'none' : 'workshop'));
      } else if (e.code === 'KeyG') {
        setActiveOverlay((cur) => (cur === 'grimorio' ? 'none' : 'grimorio'));
      } else if (e.code === 'KeyO') {
        setActiveOverlay((cur) => (cur === 'options' ? 'none' : 'options'));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeOverlay, showCoverScreen, showLoadingScreen]);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    if (engineRef.current) {
      engineRef.current.input.setJoystickInput(x, y);
    }
  }, []);

  const handleCameraRotate = useCallback((dx: number, dy: number) => {
    if (engineRef.current) {
      engineRef.current.input.addCameraDelta(dx, dy);
    }
  }, []);

  const handleAttack = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.handlePlayerAttack();
    }
  }, []);

  const handleCastSpell = useCallback((spellId: string) => {
    if (engineRef.current) {
      engineRef.current.handleCastSpell(spellId);
    }
  }, []);

  const handleDodge = useCallback(() => {
    if (engineRef.current) {
      const moveDir = engineRef.current.input.moveVector;
      engineRef.current.player.triggerDodge(
        new THREE.Vector3(moveDir.x, 0, moveDir.y),
        engineRef.current.tpCamera.yaw
      );
    }
  }, []);

  const handleAction = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.handlePlayerAction();
    }
  }, []);

  const handleCloseDialogue = useCallback(() => {
    setDialogue(null);
    if (engineRef.current) {
      engineRef.current.activeDialogue = null;
    }
  }, []);

  const handleAcceptQuest = useCallback((questId: string) => {
    if (engineRef.current) {
      engineRef.current.acceptQuest(questId);
    }
  }, []);

  const handleDeliverQuest = useCallback((questId: string) => {
    if (engineRef.current) {
      engineRef.current.deliverQuest(questId);
    }
  }, []);

  const handleSelectElement = useCallback(
    (elementId: ElementId) => {
      const def = ELEMENT_MAP[elementId];
      setWorkshop((prev) => ({
        ...prev,
        soulElement: elementId,
        appearance: { ...prev.appearance, alma: def.main },
      }));
      showToast(`Alma sintonizada: ${def.name}`);
    },
    [showToast]
  );

  const handleRepairDoll = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.player.hp = engineRef.current.player.maxHp;
      engineRef.current.player.mana = engineRef.current.player.maxMana;
    }
    showToast('Muñeca reparada al 100%');
  }, [showToast]);

  return (
    <div className="sd-scaled-ui relative w-full sd-dvh-screen overflow-hidden bg-[#0b090e] text-[#f1e6c8] select-none touch-none">
      {/* 3D WebGL Canvas Viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Mobile Touch Controls */}
      {!showCoverScreen && activeOverlay === 'none' && !dialogue && (
        <MobileControls
          activeElement={stats?.activeElement || workshop.soulElement}
          colorblindMode={accessibility.colorblindMode}
          onMove={handleJoystickMove}
          onCameraRotate={handleCameraRotate}
          onAttack={handleAttack}
          onDodge={handleDodge}
          onAction={handleAction}
          onCastSpell={handleCastSpell}
        />
      )}

      {/* Game HUD Crónicas de Vellumbra */}
      {!showCoverScreen && (
        <GameHUD
          stats={stats}
          dialogue={dialogue}
          appearance={workshop.appearance}
          accessibility={accessibility}
          toastMessage={toastMessage}
          onCloseDialogue={handleCloseDialogue}
          onInteract={handleAction}
          onCastSpell={handleCastSpell}
          onAttack={handleAttack}
          onAcceptQuest={handleAcceptQuest}
          onDeliverQuest={handleDeliverQuest}
          onOpenWorkshop={() => setActiveOverlay('workshop')}
          onOpenGrimorio={() => setActiveOverlay('grimorio')}
          onOpenOptions={() => setActiveOverlay('options')}
          onOpenCover={() => setShowCoverScreen(true)}
        />
      )}

      {/* Portada Oficial SoulDolls · Crónicas de Vellumbra */}
      {!showLoadingScreen && showCoverScreen && (
        <CoverScreen
          appearance={workshop.appearance}
          soulElement={workshop.soulElement}
          accessibility={accessibility}
          onEnterWorld={() => setShowCoverScreen(false)}
          onOpenWorkshop={() => setActiveOverlay('workshop')}
          onOpenGrimorio={() => setActiveOverlay('grimorio')}
          onOpenOptions={() => setActiveOverlay('options')}
        />
      )}

      {/* Taller de Costura · Mesa de Candelilla */}
      {activeOverlay === 'workshop' && (
        <TallerCosturaModal
          workshop={workshop}
          playerLevel={stats ? stats.playerLevel : 1}
          playerHp={stats ? stats.playerHp : 100}
          playerMaxHp={stats ? stats.playerMaxHp : 100}
          accessibility={accessibility}
          onUpdateWorkshop={setWorkshop}
          onRepairDoll={handleRepairDoll}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {/* Grimorio de los 9 Elementos y Rangos S–E */}
      {activeOverlay === 'grimorio' && (
        <GrimorioModal
          activeElement={workshop.soulElement}
          accessibility={accessibility}
          onSelectElement={handleSelectElement}
          onCastSpell={handleCastSpell}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {/* Opciones y Accesibilidad */}
      {activeOverlay === 'options' && (
        <OptionsModal
          options={accessibility}
          onChange={setAccessibility}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {/* Pantalla de Carga Oficial */}
      {showLoadingScreen && (
        <LoadingScreen
          progress={loadingState.progress}
          status={loadingState.status}
          isComplete={loadingState.isComplete}
          appearance={workshop.appearance}
          reduceFlashes={accessibility.reduceFlashes}
        />
      )}

      {/* Sprite Debug discreto en esquina inferior izquierda */}
      {!showCoverScreen && activeOverlay === 'none' && (
        <SpriteDiagnosticOverlay engine={engineRef.current} />
      )}
    </div>
  );
}
