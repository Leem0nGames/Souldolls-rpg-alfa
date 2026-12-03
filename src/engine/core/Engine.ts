import * as THREE from 'three';
import { Terrain, TerrainSampler } from '../world/Terrain';
import { MapEngine } from '../../map/MapEngine';
import { Environment } from '../world/Environment';
import { BiomeType } from '../world/types';
import { Player } from '../entities/Player';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { InputManager } from '../input/InputManager';
import { NPC, NPCDialogue } from '../entities/NPC';
import { Enemy } from '../entities/Enemy';
import { RegionManager, BIOME_DEFINITIONS } from '../world/RegionManager';
import { MagicSystem } from '../magic/MagicSystem';
import { QuestSystem, QuestRuntimeState } from '../quests/QuestSystem';
import { Dungeon } from '../world/Dungeon';
import { EnvironmentParticles } from '../world/EnvironmentParticles';
import { packTextureLoader } from '../assets/PackTextureLoader';
import { spriteLoader } from '../assets/SpriteLoader';
import { ASSET_CATALOG } from '../assets/catalog';
import { LightingDirector } from '../graphics/LightingDirector';
import { PostFxPipeline } from '../graphics/PostFx';
import { ELEMENT_MAP, ElementId, getElementMultiplier } from '../magic/Elements';
import type { CraftRank } from '../../ui/brand/VellumbraUIKit';


export interface EngineStats {
  fps: number;
  playerPos: { x: number; y: number; z: number };
  speed: number;
  isMoving: boolean;
  nearNpc: boolean;
  enemyCount: number;
  regionName: string;
  regionCoord: { rx: number; rz: number };
  biomeName: string;
  playerHp: number;
  playerMaxHp: number;
  playerMana: number;
  playerMaxMana: number;
  playerLevel: number;
  playerXp: number;
  playerMaxXp: number;
  activeElement: ElementId;
  inDungeon: boolean;
  targetInfo: {
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    element: ElementId;
    rank: CraftRank;
  } | null;
  quests: QuestRuntimeState[];
}

export interface EngineLoadingState {
  progress: number;
  status: string;
  isComplete: boolean;
}

/**
 * Main Engine class orchestrating Three.js WebGL rendering,
 * the 3D world scene, physics, player kinematics, articulated NPCs,
 * 3D enemies, Magic System, Quests, and the animation loop.
 */
export class Engine {
  public container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;

  public terrain: Terrain;
  public environment: Environment;
  public player: Player;
  public tpCamera: ThirdPersonCamera;
  public input: InputManager;
  public regionManager: RegionManager;
  public mapEngine: MapEngine;
  private currentBiomeId: string = 'grassland';
  private lastAppliedBiomeId: string = '';
  public magicSystem: MagicSystem;
  public questSystem: QuestSystem;

  public npc: NPC;
  public enemies: Enemy[] = [];
  public dungeon: Dungeon;
  public inDungeon: boolean = false;
  public particles: EnvironmentParticles;
  public lighting: LightingDirector;

  public activeDialogue: NPCDialogue | null = null;
  public onDialogueChange?: (dialogue: NPCDialogue | null) => void;
  public onStatsUpdate?: (stats: EngineStats) => void;
  public onSpellCastMessage?: (msg: string) => void;
  public onLoadingProgress?: (state: EngineLoadingState) => void;
  public onMaterialDrop?: (materialId: string, amount: number, label: string) => void;

  private clock = new THREE.Clock();
  private animationFrameId: number | null = null;
  private isDestroyed = false;
  private totalTime = 0;
  private overworldPortalMesh?: THREE.Mesh;
  private overworldPortalLight?: THREE.PointLight;
  private postFx?: PostFxPipeline;

  // FPS & Benchmark tracking (?bench)
  private frameCount = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private benchEnabled =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('bench');
  private benchTimer = 0;
  private dungeonTerrain: TerrainSampler = { getHeightAt: () => 0 };

  public getPlayer(): Player {
    return this.player;
  }

  constructor(container: HTMLElement) {
    this.container = container;

    // 1. Scene setup with HD-2D fantasy atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x709fc2); // Deep fantasy sky
    this.scene.fog = new THREE.FogExp2(0x709fc2, 0.010);

    // 2. Camera setup
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 500);
    this.tpCamera = new ThirdPersonCamera(this.camera);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    // 4. Lighting rig
    // 4. Lighting rig — three-point HD-2D rig (key/fill/rim) with player-following shadows
    this.lighting = new LightingDirector(this.scene);

    // 4.1 Post-processing pipeline: bloom for emissives + HD-2D grade pass
    this.postFx = new PostFxPipeline(this.renderer, this.scene, this.camera);

    // 5. World construction (conventional 3D geometry + pixel-art textures)
    // Kick off asynchronous sprite preloads (hero, enemies, NPC, billboard props)
    // so external PNGs download in parallel while the scene builds synchronously.
    void spriteLoader.preloadAssets(Object.keys(ASSET_CATALOG));

    this.regionManager = new RegionManager(133742, 70);
    this.terrain = new Terrain(140, 70); // Legacy terrain retained for authored dungeon surfaces

    this.mapEngine = new MapEngine({ scene: this.scene, masterSeed: 133742, worldSize: 8192 });
    this.currentBiomeId = this.mapEngine.biomeField.getBiomeAt(0, 0).primary;
    this.lastAppliedBiomeId = this.currentBiomeId;

    this.environment = new Environment(this.scene, this.mapEngine);
    // Reparent volumetric env props under the floating-origin root so they follow world rebases
    this.environment.group.parent = this.mapEngine.floatingOrigin.worldRoot;

    // 5.2 Atmospheric particles (fireflies, campfire embers, soul wisps)
    this.particles = new EnvironmentParticles(this.scene);

    // 5.5 Dungeon Construction
    this.dungeon = new Dungeon(this.scene, this.terrain);

    // Overworld Portal to Dungeon with rotating arcane seal & soul glow
    const portalTex = packTextureLoader.getSubTexture('esoteric_arcane_seal');
    const portalGeo = new THREE.CircleGeometry(1.6, 24);
    portalGeo.rotateX(-Math.PI / 2);
    const portalMat = new THREE.MeshStandardMaterial({
      map: portalTex,
      color: 0xb691ff,
      emissive: 0x9b6bff,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.92,
      roughness: 0.3,
    });
    this.overworldPortalMesh = new THREE.Mesh(portalGeo, portalMat);
    const portalY = this.mapEngine.getHeightAt(6, 6) + 0.08;
    this.overworldPortalMesh.position.set(6, portalY, 6);
    this.mapEngine.floatingOrigin.worldRoot.add(this.overworldPortalMesh);

    this.overworldPortalLight = new THREE.PointLight(0x9b6bff, 1.8, 8);
    this.overworldPortalLight.position.set(6, portalY + 0.8, 6);
    this.mapEngine.floatingOrigin.worldRoot.add(this.overworldPortalLight);
    this.environment.obstacles.push({ x: 6, z: 6, radius: 1.0 });

    // 6. Magic System & Quest System
    this.magicSystem = new MagicSystem(this.scene);
    this.magicSystem.vfx.onImpactShake = (intensity) => {
      if (!this.player.reduceFlashes) {
        this.tpCamera.addShake(intensity);
      }
    };
    this.magicSystem.onHitFeedback = (msg) => {
      if (this.onSpellCastMessage) this.onSpellCastMessage(msg);
    };
    this.questSystem = new QuestSystem();
    this.questSystem.onQuestNotification = (msg) => {
      if (this.onSpellCastMessage) this.onSpellCastMessage(msg);
    };

    // 7. Player construction
    this.player = new Player(this.scene, 0, 0, this.mapEngine);

    // 8. 3D Articulated NPC (Rhogar) near the path
    this.npc = new NPC(this.scene, 2.5, 2.5, this.mapEngine);
    this.environment.obstacles.push({ x: 2.5, z: 2.5, radius: 0.8 });

    // 9. 3D Articulated Enemies with SoulDolls elements
    this.enemies.push(
      new Enemy(this.scene, 14, -8, this.mapEngine, {
        name: 'Brotín de Musgo',
        element: 'raiz',
        rank: 'C',
        level: 2,
      })
    );
    this.enemies.push(
      new Enemy(this.scene, -6, 16, this.mapEngine, {
        name: 'Ascuita Errante',
        element: 'brasa',
        rank: 'B',
        level: 3,
      })
    );
    this.enemies.push(
      new Enemy(this.scene, 10, 16, this.mapEngine, {
        name: 'Piedrito de Tumba',
        element: 'piedra',
        rank: 'B',
        level: 3,
      })
    );

    // 10. Input binding
    this.input = new InputManager();
    this.input.attachToElement(this.renderer.domElement);

    this.input.onAttack = () => this.handlePlayerAttack();
    this.input.onDodge = () => {
      const moveDir = new THREE.Vector3(this.input.moveVector.x, 0, this.input.moveVector.y);
      this.player.triggerDodge(moveDir);
    };
    this.input.onAction = () => this.handlePlayerAction();

    window.addEventListener('resize', this.onWindowResize);

    // Start 60fps render loop
    this.startLoop();

    // Trigger asset preload & loading lifecycle on next microtask so listeners can bind
    queueMicrotask(() => {
      void this.runLoadingLifecycle();
    });
  }

  private async runLoadingLifecycle(): Promise<void> {
    const notify = (progress: number, status: string, isComplete = false) => {
      if (this.onLoadingProgress) {
        this.onLoadingProgress({ progress, status, isComplete });
      }
    };

    notify(12, 'Conectando con el Umbral de Vellumbra...');

    // Phase 1: Preload sprite assets from catalog
    const catalogKeys = Object.keys(ASSET_CATALOG);
    let loadedSprites = 0;
    await Promise.all(
      catalogKeys.map(async (key) => {
        try {
          const def = ASSET_CATALOG[key];
          if (def) await spriteLoader.loadSprite(def);
        } catch (e) {
          console.warn('[Engine] Warning preloading sprite:', key, e);
        }
        loadedSprites++;
        const pct = 12 + Math.round((loadedSprites / catalogKeys.length) * 38);
        notify(pct, `Invocando sprites de Vellumbra (${loadedSprites}/${catalogKeys.length})...`);
      })
    );

    notify(52, 'Sincronizando atlas del taller y la cripta...');

    // Phase 2: Preload pack images
    const packFiles = [
      'Vegetation.webp',
      'Walls.webp',
      'Roofs.webp',
      'Dungeon_Tiles.webp',
      'Dungeon_Props.webp',
      'Props.webp',
      'Rocks.webp',
      'Farm.webp',
      'Size_03.webp',
      'Size_02.webp',
      'Size_04.webp',
      'Esoteric.webp',
    ];

    let loadedPack = 0;
    await Promise.all(
      packFiles.map(async (file) => {
        try {
          await packTextureLoader.loadBaseImage(file);
        } catch (e) {
          console.warn('[Engine] Warning preloading pack image:', file, e);
        }
        loadedPack++;
        const pct = 52 + Math.round((loadedPack / packFiles.length) * 32);
        notify(pct, `Tejiendo mapas de la Cripta (${loadedPack}/${packFiles.length})...`);
      })
    );

    // Phase 3: GPU Shader warmup
    notify(88, 'Encendiendo las velas del umbral...');
    if (this.renderer && this.scene && this.camera) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (err) {
        console.warn('[Engine] Shader warmup note:', err);
      }
    }

    notify(96, 'Cosiendo el alma a su porcelana...');

    // Smooth polish pause
    await new Promise((res) => setTimeout(res, 280));

    notify(100, '¡El alma ha despertado en Vellumbra!', true);
  }

  public handlePlayerAttack() {
    this.player.triggerAttack();
    this.magicSystem.vfx.spawnNeedleSlash(
      this.player.position,
      this.player.rotationY,
      this.player.activeElement,
      2.35
    );

    const dropPool: Array<[string, string]> = [
      ['hilo_seda', 'Hilo de Seda Lunar'],
      ['porcelana', 'Porcelana Pálida'],
      ['cera_vela', 'Cera de Vela'],
      ['encaje_sombrio', 'Encaje Sombrío'],
    ];

    // Check hit against 3D enemies in range
    const attackRange = 2.8;
    this.enemies.forEach((enemy, idx) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(this.player.position.x - enemy.position.x, this.player.position.z - enemy.position.z);
      if (dist <= attackRange) {
        const mult = getElementMultiplier(this.player.activeElement, enemy.element);
        const dmg = Math.max(1, Math.round(this.player.attackPower * mult));
        const defeated = enemy.takeDamage(dmg);
        this.magicSystem.vfx.spawnImpactBurst(
          enemy.position,
          this.player.activeElement,
          mult === 2 ? 2.15 : 1.55
        );
        if (this.onSpellCastMessage && mult !== 1) {
          this.onSpellCastMessage(
            mult === 2
              ? `${ELEMENT_MAP[this.player.activeElement].name} → ${ELEMENT_MAP[enemy.element].name}: ¡Eficaz ×2 (${dmg})!`
              : `${ELEMENT_MAP[this.player.activeElement].name} → ${ELEMENT_MAP[enemy.element].name}: ×½ (${dmg})`
          );
        }
        if (defeated) {
          this.magicSystem.vfx.spawnExplosion(enemy.position, enemy.element, {
            scale: 2.25,
            intensity: 'mega',
          });
          const cur = this.regionManager.getCurrentRegion();
          this.regionManager.markRegionModified(cur.coord.rx, cur.coord.rz, {
            [`enemy_${idx}_defeated`]: true,
          });

          this.questSystem.updateObjective('defeat_enemies', 1);
          this.grantXp(35);

          const [matId, matLabel] = dropPool[idx % dropPool.length];
          if (this.onMaterialDrop) {
            this.onMaterialDrop(matId, 2, matLabel);
          }
        }
      }
    });

    // Check hit against Crypt Guardian Boss if inside dungeon
    if (this.inDungeon && this.dungeon && this.dungeon.boss && !this.dungeon.boss.isDead) {
      const boss = this.dungeon.boss;
      const bossDist = Math.hypot(this.player.position.x - boss.position.x, this.player.position.z - boss.position.z);
      if (bossDist <= attackRange) {
        const prevPhase = boss.phase;
        const mult = getElementMultiplier(this.player.activeElement, boss.element);
        const dmg = Math.max(1, Math.round(this.player.attackPower * mult));
        const bossDefeated = boss.takeDamage(dmg);
        this.magicSystem.vfx.spawnImpactBurst(
          boss.position,
          this.player.activeElement,
          mult === 2 ? 2.3 : 1.8
        );
        if (boss.phase === 2 && prevPhase === 1 && !bossDefeated) {
          this.magicSystem.vfx.spawnExplosion(boss.position, 'sombra', {
            scale: 3.1,
            intensity: 'boss',
            accentSprite: 'vfx_sombra_cuervo',
          });
        }
        if (bossDefeated) {
          this.magicSystem.vfx.spawnExplosion(boss.position, this.player.activeElement, {
            scale: 3.5,
            intensity: 'boss',
            accentSprite: 'vfx_explosion_core',
          });
          this.questSystem.updateObjective('defeat_boss', 1);
          this.grantXp(300);
          if (this.onMaterialDrop) {
            this.onMaterialDrop('encaje_sombrio', 3, 'Encaje Sombrío');
          }
          if (this.onSpellCastMessage) {
            this.onSpellCastMessage('Has derrotado a Cuervánima. El alma atrapada vuelve al Taller.');
          }
        }
      }
    }
  }

  public grantXp(amount: number) {
    this.player.xp += amount;
    if (this.player.xp >= this.player.maxXp) {
      this.player.level++;
      this.player.xp = 0;
      this.player.maxXp = Math.floor(this.player.maxXp * 1.5);
      this.player.baseMaxHp += 20;
      this.player.maxHp += 20;
      this.player.hp = this.player.maxHp;
      this.player.maxMana += 15;
      this.player.mana = this.player.maxMana;
      if (this.onSpellCastMessage) {
        this.onSpellCastMessage(`Subiste al Nivel ${this.player.level} en Vellumbra`);
      }
    }
  }

  public handleCastSpell(spellId: string) {
    const spell = this.magicSystem.getSpell(spellId);
    if (!spell) return;

    if (this.player.mana < spell.manaCost) {
      if (this.onSpellCastMessage) this.onSpellCastMessage('Maná insuficiente para lanzar el hechizo.');
      return;
    }

    const res = this.magicSystem.castSpell(
      spellId,
      this.player,
      this.enemies,
      this.inDungeon ? this.dungeon.boss : undefined
    );
    if (res.success) {
      this.player.consumeMana(res.manaCost);
      if (this.onSpellCastMessage) this.onSpellCastMessage(res.message);
    } else {
      if (this.onSpellCastMessage) this.onSpellCastMessage(res.message);
    }
  }

  public handlePlayerAction() {
    // Check Overworld Portal to enter Dungeon
    const distToPortal = Math.hypot(this.player.position.x - 6, this.player.position.z - 6);
    if (!this.inDungeon && distToPortal <= 2.0) {
      this.inDungeon = true;
      this.dungeon.setVisible(true);
      this.mapEngine.chunks.setVisible(false);
      this.environment.group.visible = false;
      this.npc.mesh.visible = false;
      this.player.position.set(this.dungeon.entrancePosition.x, 0, this.dungeon.entrancePosition.z);
      this.scene.fog = new THREE.FogExp2(0x111122, 0.04);
      this.scene.background = new THREE.Color(0x111122);
      this.questSystem.updateObjective('explore_dungeon', 1);
      if (this.onSpellCastMessage) {
        this.onSpellCastMessage('¡Has entrado en la Cripta de las Almas Perdidas!');
      }
      return;
    }

    // Check Dungeon Exit Portal to return to Overworld
    const distToExit = Math.hypot(this.player.position.x - this.dungeon.exitPosition.x, this.player.position.z - this.dungeon.exitPosition.z);
    if (this.inDungeon && distToExit <= 2.5) {
      this.inDungeon = false;
      this.dungeon.setVisible(false);
      this.mapEngine.chunks.setVisible(true);
      this.environment.group.visible = true;
      this.npc.mesh.visible = true;
      this.player.position.set(6, this.mapEngine.getHeightAt(6, 6), 8);
      const currentRegion = this.regionManager.getCurrentRegion();
      const biomeDef = BIOME_DEFINITIONS[currentRegion.biome];
      this.scene.fog = new THREE.FogExp2(biomeDef.fogColor, biomeDef.fogDensity);
      this.scene.background = new THREE.Color(biomeDef.fogColor);
      if (this.onSpellCastMessage) {
        this.onSpellCastMessage('¡Has regresado al Umbral!');
      }
      return;
    }

    if (this.npc.isNearPlayer(this.player.position)) {
      this.regionManager.markRegionModified(0, 0, { npc_talked: true });

      // Update talk objective
      this.questSystem.updateObjective('talk_to_npc', 1, 'npc_elder_rhogar');

      if (this.activeDialogue) {
        this.activeDialogue = null;
      } else {
        this.activeDialogue = this.npc.getDialogue(this.questSystem);
      }
      if (this.onDialogueChange) this.onDialogueChange(this.activeDialogue);
    }
  }

  public acceptQuest(questId: string) {
    this.questSystem.acceptQuest(questId);
    if (this.activeDialogue) {
      this.activeDialogue = this.npc.getDialogue(this.questSystem);
      if (this.onDialogueChange) this.onDialogueChange(this.activeDialogue);
    }
  }

  public deliverQuest(questId: string) {
    const res = this.questSystem.deliverQuest(questId);
    if (res.success) {
      this.grantXp(res.xpReward);
    }
    if (this.activeDialogue) {
      this.activeDialogue = this.npc.getDialogue(this.questSystem);
      if (this.onDialogueChange) this.onDialogueChange(this.activeDialogue);
    }
  }

  private startLoop() {
    const loop = () => {
      if (this.isDestroyed) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);

      // Track FPS
      this.frameCount++;
      this.fpsTimer += dt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.round((this.frameCount / this.fpsTimer));
        this.frameCount = 0;
        this.fpsTimer = 0;
      }

      // 1. Process Input
      this.input.update();

      // 2. Camera rotation
      const { yaw, pitch } = this.input.consumeCameraDeltas();
      if (yaw !== 0 || pitch !== 0) {
        this.tpCamera.rotate(yaw, pitch);
      }

      // 3. Update Player against active surface & obstacles
      const activeTerrain: TerrainSampler = this.inDungeon ? this.dungeonTerrain : this.mapEngine;
      const obstacles = this.inDungeon ? this.dungeon.obstacles : this.environment.obstacles;
      this.player.update(
        dt,
        this.input.moveVector,
        this.tpCamera.yaw,
        activeTerrain,
        obstacles
      );
      if (!this.inDungeon) {
        const halfBound = this.mapEngine.worldSize / 2 * 0.48;
        this.player.position.x = Math.max(-halfBound, Math.min(halfBound, this.player.position.x));
        this.player.position.z = Math.max(-halfBound, Math.min(halfBound, this.player.position.z));

        // Stream deterministic chunks + sample biome via the new MapEngine (floating origin rebase included)
        const biomeInfo = this.mapEngine.update(this.player.position.x, this.player.position.z);
        this.currentBiomeId = biomeInfo.biomeId;
      }

      // 3.5 Update Dungeon if inside
      if (this.inDungeon) {
        this.dungeon.update(dt);
        if (this.dungeon.boss && !this.dungeon.boss.isDead) {
          this.dungeon.boss.update(dt, this.player.position, activeTerrain, this.tpCamera.yaw);
          const distToBoss = Math.hypot(this.player.position.x - this.dungeon.boss.position.x, this.player.position.z - this.dungeon.boss.position.z);
          if (distToBoss <= 2.5) {
            const died = this.player.takeDamage(this.dungeon.boss.attackPower * dt * 2.0);
            if (died) {
              this.player.hp = Math.floor(this.player.maxHp * 0.5);
            }
          }
        }
      }

      // 4. Update Magic System (projectiles, animated VFX & cooldowns)
      this.magicSystem.update(
        dt,
        this.player,
        this.enemies,
        activeTerrain,
        this.inDungeon ? this.dungeon.boss : undefined,
        this.tpCamera.yaw
      );

      // 5. Update NPC
      this.npc.update(dt, this.player.position, this.tpCamera.yaw, this.questSystem);

      // 6. Update Enemies & check attack on player
      let nearestEnemy: Enemy | null = null;
      let minEnemyDist = 999;

      this.enemies.forEach((enemy) => {
        enemy.update(dt, this.player.position, activeTerrain, this.tpCamera.yaw, this.environment.obstacles);
        if (!enemy.isDead) {
          const dist = Math.hypot(this.player.position.x - enemy.position.x, this.player.position.z - enemy.position.z);
          if (dist < minEnemyDist) {
            minEnemyDist = dist;
            nearestEnemy = enemy;
          }
          if (dist <= 1.5) {
            const died = this.player.takeDamage(enemy.attackPower * dt * 3.0);
            if (died) {
              this.player.hp = Math.floor(this.player.maxHp * 0.5);
            }
          }
        }
      });

      this.totalTime += dt;

      // Animate overworld arcane portal rotation and pulse
      if (this.overworldPortalMesh) {
        this.overworldPortalMesh.rotation.z = this.totalTime * 0.6;
      }
      if (this.overworldPortalLight) {
        this.overworldPortalLight.intensity = 1.6 + Math.sin(this.totalTime * 3.5) * 0.4;
      }

      // 6.5 Update Atmospheric Environmental Particles (fireflies, embers, soul wisps)
      this.particles.update(dt, this.totalTime);

      // 7. Update Environment Billboard Props, pond water, and lights
      this.environment.update(this.tpCamera.yaw, dt, this.totalTime);

      // 8. Update Camera tracking
      this.tpCamera.update(dt, this.player.position, activeTerrain);

      // 9. Stats update callback to React HUD
      if (this.onStatsUpdate) {
        const livingEnemies = this.enemies.filter((e) => !e.isDead).length;
        this.regionManager.updatePlayerPosition(
          this.player.position.x,
          this.player.position.z
        );
        const currentRegion = this.regionManager.getCurrentRegion();
        const biomeId = this.currentBiomeId;
        const biomeDef = BIOME_DEFINITIONS[biomeId as BiomeType];

        if (biomeId !== this.lastAppliedBiomeId) {
          this.lastAppliedBiomeId = biomeId;
          this.scene.fog = new THREE.FogExp2(biomeDef.fogColor, biomeDef.fogDensity);
          this.scene.background = new THREE.Color(biomeDef.fogColor);
          this.terrain.setBiomeGroundColor(biomeDef.groundColor);
        }

        // Update explore region objective
        this.questSystem.updateObjective('explore_region', 1, `${currentRegion.coord.rx},${currentRegion.coord.rz}`);

        const bossTarget =
          this.inDungeon && this.dungeon.boss && !this.dungeon.boss.isDead
            ? {
                name: this.dungeon.boss.name,
                level: this.dungeon.boss.level,
                hp: Math.round(this.dungeon.boss.hp),
                maxHp: this.dungeon.boss.maxHp,
                element: this.dungeon.boss.element,
                rank: this.dungeon.boss.rank,
              }
            : null;

        const targetInfo =
          bossTarget ||
          (nearestEnemy && minEnemyDist <= 12
            ? {
                name: (nearestEnemy as Enemy).name,
                level: (nearestEnemy as Enemy).level,
                hp: Math.round((nearestEnemy as Enemy).hp),
                maxHp: (nearestEnemy as Enemy).maxHp,
                element: (nearestEnemy as Enemy).element,
                rank: (nearestEnemy as Enemy).rank,
              }
            : null);

        this.onStatsUpdate({
          fps: this.currentFps,
          playerPos: {
            x: Number(this.player.position.x.toFixed(1)),
            y: Number(this.player.position.y.toFixed(1)),
            z: Number(this.player.position.z.toFixed(1)),
          },
          speed: this.player.speed,
          isMoving: this.player.isMoving,
          nearNpc: this.npc.isNearPlayer(this.player.position),
          enemyCount: livingEnemies,
          regionName: `${biomeDef.name} [${currentRegion.coord.rx}, ${currentRegion.coord.rz}]`,
          regionCoord: currentRegion.coord,
          biomeName: biomeDef.name,
          playerHp: Math.round(this.player.hp),
          playerMaxHp: this.player.maxHp,
          playerMana: Math.round(this.player.mana),
          playerMaxMana: this.player.maxMana,
          playerLevel: this.player.level,
          playerXp: this.player.xp,
          playerMaxXp: this.player.maxXp,
          activeElement: this.player.activeElement,
          inDungeon: this.inDungeon,
          targetInfo,
          quests: this.questSystem.getAllQuests(),
        });
      }

      // 10. Lighting follow + Post-processed render
      this.lighting.update(this.player.position);
      if (this.postFx) {
        this.postFx.render(dt);
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.benchEnabled) {
        this.benchTimer += dt;
        if (this.benchTimer >= 2.0) {
          this.benchTimer = 0;
          const calls = this.renderer.info.render.calls;
          const tris = this.renderer.info.render.triangles;
          const activeMeshes = this.inDungeon ? this.dungeon.rooms.length : 1;
          console.log(
            `[bench] fps=${this.currentFps} drawCalls=${calls} triangles=${tris} chunks=${activeMeshes}`
          );
        }
      }

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  private onWindowResize = () => {
    if (!this.container || this.isDestroyed) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.postFx?.setSize(width, height);
  };

  public destroy() {
    this.isDestroyed = true;
    window.removeEventListener('resize', this.onWindowResize);

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }

    this.input.dispose();
    this.player.dispose();
    this.magicSystem.dispose();
    this.npc.dispose();
    this.enemies.forEach((e) => e.dispose());
    this.environment.dispose();
    this.particles.dispose();
    this.dungeon.dispose();
    this.terrain.dispose();
    this.mapEngine.chunks.dispose();
    this.lighting.dispose(this.scene);
    this.postFx?.dispose();

    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
