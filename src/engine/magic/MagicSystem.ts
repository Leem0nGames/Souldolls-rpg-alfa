import * as THREE from 'three';
import { SpellDefinition, SPELL_CATALOG } from './SpellData';
import { ELEMENT_MAP, ElementId, getElementMultiplier } from './Elements';
import { Enemy } from '../entities/Enemy';
import { DungeonBoss } from '../entities/DungeonBoss';
import { Player } from '../entities/Player';
import { TerrainSampler } from '../world/Terrain';
import { ProjectileVfxHandle, VfxManager } from '../vfx/VfxManager';
import type { VfxSpriteId } from '../vfx/CoSpriteVfxSpec';

const SPELL_VFX_MAP: Record<string, VfxSpriteId> = {
  fireball: 'vfx_brasa_orbe',
  heal: 'vfx_vela_luz',
  shockwave: 'vfx_tormenta_pulso',
  marea_oleaje: 'vfx_marea_oleaje',
  raiz_esporas: 'vfx_raiz_esporas',
  escarcha_cristal: 'vfx_escarcha_cristal',
  piedra_monolito: 'vfx_piedra_monolito',
  sombra_cuervo: 'vfx_sombra_cuervo',
  hilo_corte: 'vfx_hilo_corte',
};

interface ActiveProjectile {
  visual: ProjectileVfxHandle;
  vfxId: VfxSpriteId;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  damage: number;
  element: ElementId;
  maxDistance: number;
  distanceTraveled: number;
  trailTimer: number;
}

interface ActiveAreaZone {
  center: THREE.Vector3;
  followTarget?: THREE.Vector3;
  radius: number;
  element: ElementId;
  vfxId: VfxSpriteId;
  tickDamage: number;
  tickHeal: number;
  onlySombraDamage?: boolean;
  elapsed: number;
  duration: number;
  tickTimer: number;
  tickInterval: number;
}

export class MagicSystem {
  public vfx: VfxManager;
  private projectiles: ActiveProjectile[] = [];
  private areaZones: ActiveAreaZone[] = [];
  public cooldowns: Record<string, number> = {}; // spellId -> remaining seconds
  public onHitFeedback?: (message: string) => void;

  constructor(scene: THREE.Scene, vfx?: VfxManager) {
    this.vfx = vfx ?? new VfxManager(scene);
  }

  public getSpell(id: string): SpellDefinition | undefined {
    return SPELL_CATALOG[id];
  }

  public isOnCooldown(id: string): boolean {
    return (this.cooldowns[id] || 0) > 0;
  }

  private spawnZone(params: {
    center: THREE.Vector3;
    followTarget?: THREE.Vector3;
    radius: number;
    element: ElementId;
    vfxId: VfxSpriteId;
    tickDamage: number;
    tickHeal?: number;
    onlySombraDamage?: boolean;
    duration: number;
    tickInterval: number;
  }) {
    const zoneCenter = params.center.clone();
    this.vfx.spawnAreaZone(zoneCenter, params.element, {
      radius: params.radius,
      duration: params.duration,
      spriteId: params.vfxId,
      followTarget: params.followTarget,
      pulseInterval: 0.24,
    });
    this.areaZones.push({
      center: zoneCenter,
      followTarget: params.followTarget,
      radius: params.radius,
      element: params.element,
      vfxId: params.vfxId,
      tickDamage: params.tickDamage,
      tickHeal: params.tickHeal ?? 0,
      onlySombraDamage: params.onlySombraDamage,
      elapsed: 0,
      duration: params.duration,
      tickTimer: 0,
      tickInterval: params.tickInterval,
    });
  }

  private applyBossDamage(
    boss: DungeonBoss,
    rawDmg: number,
    element: ElementId
  ): { finalDmg: number; mult: 2 | 0.5 | 1; defeated: boolean } {
    const prevPhase = boss.phase;
    const mult = getElementMultiplier(element, boss.element);
    const finalDmg = Math.max(1, Math.round(rawDmg * mult));
    const defeated = boss.takeDamage(finalDmg);
    if (boss.phase === 2 && prevPhase === 1 && !defeated) {
      this.vfx.spawnExplosion(boss.position, 'sombra', {
        scale: 3.1,
        intensity: 'boss',
        accentSprite: 'vfx_sombra_cuervo',
      });
    }
    if (defeated) {
      this.vfx.spawnExplosion(boss.position, element, {
        scale: 3.5,
        intensity: 'boss',
        accentSprite: 'vfx_explosion_core',
      });
    }
    return { finalDmg, mult, defeated };
  }

  public update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    terrain: TerrainSampler,
    boss?: DungeonBoss,
    cameraYaw = 0
  ) {
    this.vfx.setReduceFlashes(player.reduceFlashes);
    this.vfx.emitActorAura(
      player.position,
      player.activeElement,
      dt,
      player.isAttacking ? 2.2 : player.isMoving ? 1.35 : 0.9
    );
    if (boss && !boss.isDead && boss.mesh.visible) {
      this.vfx.emitActorAura(
        boss.position,
        boss.phase === 2 ? 'brasa' : 'sombra',
        dt,
        boss.phase === 2 ? 2.0 : 1.2
      );
    }
    this.vfx.update(dt, cameraYaw);

    // 1. Update cooldown timers
    for (const id in this.cooldowns) {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      }
    }

    // 2. Update active spell projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      const step = 18 * dt;
      proj.position.addScaledVector(proj.velocity, step);
      proj.distanceTraveled += step;

      const groundY = terrain.getHeightAt(proj.position.x, proj.position.z);
      proj.position.y = Math.max(groundY + 0.65, proj.position.y);
      proj.visual.mesh.position.copy(proj.position);
      proj.visual.update(dt, cameraYaw);

      proj.trailTimer += dt;
      if (proj.trailTimer >= 0.06) {
        proj.trailTimer = 0;
        this.vfx.spawnTrailSpark(proj.position, proj.element, 0.58, proj.vfxId);
      }

      let hit = false;
      let hitScale = 2.15;
      let hitIntensity: 'hit' | 'mega' = 'hit';
      let primaryEnemy: Enemy | null = null;
      const blastPos = new THREE.Vector3(proj.position.x, groundY, proj.position.z);

      // Check collision with overworld enemies
      for (const enemy of enemies) {
        if (enemy.isDead) continue;
        const dist = Math.hypot(proj.position.x - enemy.position.x, proj.position.z - enemy.position.z);
        if (dist <= 1.55) {
          primaryEnemy = enemy;
          const mult = getElementMultiplier(proj.element, enemy.element);
          const finalDmg = Math.max(1, Math.round(proj.damage * mult));
          const died = enemy.takeDamage(finalDmg);
          hit = true;
          hitScale = mult === 2 ? 2.75 : 2.1;
          hitIntensity = mult === 2 || died ? 'mega' : 'hit';
          blastPos.copy(enemy.position);

          if (died) {
            this.vfx.spawnExplosion(enemy.position, enemy.element, {
              scale: 2.25,
              intensity: 'hit',
              accentSprite: proj.vfxId,
            });
          }

          if (this.onHitFeedback && mult !== 1) {
            const def = ELEMENT_MAP[proj.element];
            this.onHitFeedback(
              mult === 2
                ? `${def.name} sobre ${ELEMENT_MAP[enemy.element].name}: ¡Eficaz ×2 (${finalDmg})!`
                : `${def.name} sobre ${ELEMENT_MAP[enemy.element].name}: Poco eficaz ×½ (${finalDmg})`
            );
          }
          break;
        }
      }

      // Check collision with Dungeon Boss
      if (!hit && boss && !boss.isDead && boss.mesh.visible) {
        const dist = Math.hypot(proj.position.x - boss.position.x, proj.position.z - boss.position.z);
        if (dist <= 2.1) {
          const { finalDmg, mult } = this.applyBossDamage(boss, proj.damage, proj.element);
          hit = true;
          hitScale = mult === 2 ? 2.95 : 2.35;
          hitIntensity = mult === 2 ? 'mega' : 'hit';
          blastPos.copy(boss.position);
          if (this.onHitFeedback && mult !== 1) {
            const def = ELEMENT_MAP[proj.element];
            this.onHitFeedback(
              mult === 2
                ? `${def.name} sobre ${ELEMENT_MAP[boss.element].name}: ¡Eficaz ×2 (${finalDmg})!`
                : `${def.name} sobre ${ELEMENT_MAP[boss.element].name}: Poco eficaz ×½ (${finalDmg})`
            );
          }
        }
      }

      if (hit || proj.distanceTraveled >= proj.maxDistance) {
        if (hit) {
          // Composite multi-stage detonation + splash AoE + lingering elemental zone
          this.vfx.spawnExplosion(blastPos, proj.element, {
            scale: hitScale,
            intensity: hitIntensity,
            accentSprite: proj.vfxId,
          });

          const splashRadius = 2.65;
          for (const other of enemies) {
            if (other.isDead || other === primaryEnemy) continue;
            const dSplash = Math.hypot(blastPos.x - other.position.x, blastPos.z - other.position.z);
            if (dSplash <= splashRadius) {
              const mult = getElementMultiplier(proj.element, other.element);
              const splashDmg = Math.max(1, Math.round(proj.damage * 0.45 * mult));
              const splashDied = other.takeDamage(splashDmg);
              this.vfx.spawnImpactBurst(other.position, proj.element, 1.55, proj.vfxId);
              if (splashDied) {
                this.vfx.spawnExplosion(other.position, other.element, {
                  scale: 2.0,
                  intensity: 'hit',
                  accentSprite: proj.vfxId,
                });
              }
            }
          }

          // Leave a brief elemental ground zone on impact
          this.spawnZone({
            center: blastPos,
            radius: 2.35,
            element: proj.element,
            vfxId: proj.vfxId,
            tickDamage: Math.max(6, Math.round(proj.damage * 0.22)),
            duration: 1.8,
            tickInterval: 0.6,
          });
        } else {
          // Max-range airburst dissipation
          this.vfx.spawnExplosion(proj.position, proj.element, {
            scale: 1.55,
            intensity: 'hit',
            accentSprite: proj.vfxId,
            shakeIntensity: 0.06,
          });
        }
        proj.visual.dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // 3. Update active persistent Area Zones (pulsing damage / sanctuary heal)
    for (let i = this.areaZones.length - 1; i >= 0; i--) {
      const zone = this.areaZones[i];
      zone.elapsed += dt;
      zone.tickTimer += dt;
      const origin = zone.followTarget ?? zone.center;

      if (zone.tickTimer >= zone.tickInterval) {
        zone.tickTimer = 0;

        if (zone.tickHeal > 0) {
          player.heal(zone.tickHeal);
        }

        if (zone.tickDamage > 0) {
          for (const enemy of enemies) {
            if (enemy.isDead) continue;
            if (zone.onlySombraDamage && enemy.element !== 'sombra') continue;
            const d = Math.hypot(origin.x - enemy.position.x, origin.z - enemy.position.z);
            if (d <= zone.radius) {
              const mult = getElementMultiplier(zone.element, enemy.element);
              const dmg = Math.max(1, Math.round(zone.tickDamage * mult));
              const died = enemy.takeDamage(dmg);
              this.vfx.spawnImpactBurst(enemy.position, zone.element, 1.25, zone.vfxId);
              if (died) {
                this.vfx.spawnExplosion(enemy.position, enemy.element, {
                  scale: 2.0,
                  intensity: 'hit',
                  accentSprite: zone.vfxId,
                });
              }
            }
          }
          if (boss && !boss.isDead && boss.mesh.visible) {
            if (!zone.onlySombraDamage || boss.element === 'sombra') {
              const d = Math.hypot(origin.x - boss.position.x, origin.z - boss.position.z);
              if (d <= zone.radius + 0.8) {
                this.applyBossDamage(boss, zone.tickDamage, zone.element);
                this.vfx.spawnImpactBurst(boss.position, zone.element, 1.45, zone.vfxId);
              }
            }
          }
        }
      }

      if (zone.elapsed >= zone.duration) {
        this.areaZones.splice(i, 1);
      }
    }
  }

  public castSpell(
    spellId: string,
    player: Player,
    enemies: Enemy[],
    boss?: DungeonBoss
  ): { success: boolean; message: string; manaCost: number } {
    const spell = this.getSpell(spellId);
    if (!spell) return { success: false, message: 'Hechizo desconocido.', manaCost: 0 };

    if (this.isOnCooldown(spellId)) {
      return { success: false, message: `${spell.name} está en enfriamiento.`, manaCost: 0 };
    }

    if (player.mana < spell.manaCost) {
      return { success: false, message: 'Maná insuficiente.', manaCost: 0 };
    }

    this.cooldowns[spellId] = spell.cooldown;
    const elemDef = ELEMENT_MAP[spell.element];

    if (spell.kind === 'projectile') {
      const vfxId = SPELL_VFX_MAP[spell.id] ?? 'vfx_projectile_orb';
      const dir = new THREE.Vector3(Math.sin(player.rotationY), 0, Math.cos(player.rotationY)).normalize();
      const spawnPos = player.position.clone().add(new THREE.Vector3(0, 1.05, 0)).addScaledVector(dir, 0.9);

      const visual = this.vfx.createProjectileVisual(spell.element, vfxId);
      visual.mesh.position.copy(spawnPos);
      this.vfx.spawnTrailSpark(spawnPos, spell.element, 1.05, vfxId);

      this.projectiles.push({
        visual,
        vfxId,
        position: spawnPos,
        velocity: dir,
        damage: spell.damage,
        element: spell.element,
        maxDistance: spell.range,
        distanceTraveled: 0,
        trailTimer: 0,
      });

      if (spell.heal > 0) {
        player.heal(spell.heal);
        this.vfx.spawnHealAura(player.position, spell.element, 1.85, 'vfx_heal_aura');
      }
    } else if (spell.kind === 'heal') {
      player.heal(spell.heal);
      const healVfx = SPELL_VFX_MAP[spell.id] ?? 'vfx_heal_aura';
      this.vfx.spawnHealAura(player.position, spell.element, 2.5, healVfx);
      this.spawnZone({
        center: player.position,
        followTarget: player.position,
        radius: 3.6,
        element: spell.element,
        vfxId: healVfx,
        tickDamage: 10,
        tickHeal: 8,
        onlySombraDamage: true,
        duration: 3.0,
        tickInterval: 0.9,
      });

      // Light of candle also erupts against nearby Shadow enemies (Vela ↔ Sombra ×2)
      let bonusTag = '';
      for (const enemy of enemies) {
        if (enemy.isDead) continue;
        const dist = Math.hypot(player.position.x - enemy.position.x, player.position.z - enemy.position.z);
        if (dist <= spell.range && enemy.element === 'sombra') {
          const mult = getElementMultiplier(spell.element, enemy.element);
          const died = enemy.takeDamage(Math.round(spell.damage * mult));
          this.vfx.spawnExplosion(enemy.position, spell.element, {
            scale: died ? 2.4 : 1.9,
            intensity: died ? 'mega' : 'hit',
            accentSprite: healVfx,
          });
          bonusTag = ' · ¡Deslumbró Sombra ×2!';
        }
      }
      if (boss && !boss.isDead && boss.mesh.visible) {
        const dist = Math.hypot(player.position.x - boss.position.x, player.position.z - boss.position.z);
        if (dist <= spell.range) {
          this.applyBossDamage(boss, spell.damage, spell.element);
          this.vfx.spawnExplosion(boss.position, spell.element, {
            scale: 2.4,
            intensity: 'mega',
            accentSprite: healVfx,
          });
          bonusTag = ' · ¡Luz sobre Sombra ×2!';
        }
      }
      return {
        success: true,
        message: `${elemDef.name} · ${spell.name} (+${spell.heal} HP)${bonusTag}`,
        manaCost: spell.manaCost,
      };
    } else if (spell.kind === 'aoe') {
      const aoeVfx = SPELL_VFX_MAP[spell.id] ?? 'vfx_aoe_shockwave';
      this.vfx.spawnShockwave(player.position, spell.element, spell.range, aoeVfx);
      this.spawnZone({
        center: player.position,
        radius: spell.range * 0.88,
        element: spell.element,
        vfxId: aoeVfx,
        tickDamage: Math.max(8, Math.round(spell.damage * 0.28)),
        duration: 2.8,
        tickInterval: 0.7,
      });

      let hits = 0;
      let effectiveHits = 0;
      for (const enemy of enemies) {
        if (enemy.isDead) continue;
        const dist = Math.hypot(player.position.x - enemy.position.x, player.position.z - enemy.position.z);
        if (dist <= spell.range) {
          const mult = getElementMultiplier(spell.element, enemy.element);
          const died = enemy.takeDamage(Math.max(1, Math.round(spell.damage * mult)));
          this.vfx.spawnExplosion(enemy.position, spell.element, {
            scale: mult === 2 || died ? 2.45 : 1.85,
            intensity: mult === 2 || died ? 'mega' : 'hit',
            accentSprite: aoeVfx,
          });
          hits++;
          if (mult === 2) effectiveHits++;
        }
      }
      if (boss && !boss.isDead && boss.mesh.visible) {
        const dist = Math.hypot(player.position.x - boss.position.x, player.position.z - boss.position.z);
        if (dist <= spell.range + 1) {
          const { mult } = this.applyBossDamage(boss, spell.damage, spell.element);
          this.vfx.spawnExplosion(boss.position, spell.element, {
            scale: mult === 2 ? 2.7 : 2.1,
            intensity: 'mega',
            accentSprite: aoeVfx,
          });
          hits++;
          if (mult === 2) effectiveHits++;
        }
      }
      const suffix = effectiveHits > 0 ? ' · ¡Eficaz ×2!' : hits > 0 ? ` · ${hits} impacto(s)` : '';
      return {
        success: true,
        message: `${elemDef.name} · ${spell.name}${suffix}`,
        manaCost: spell.manaCost,
      };
    }

    return {
      success: true,
      message: `${elemDef.name} · ${spell.name}`,
      manaCost: spell.manaCost,
    };
  }

  public dispose() {
    this.projectiles.forEach((proj) => {
      proj.visual.dispose();
    });
    this.projectiles = [];
    this.areaZones = [];
    this.vfx.dispose();
  }
}
