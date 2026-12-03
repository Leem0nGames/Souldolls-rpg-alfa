import * as THREE from 'three';
import { resolveSpriteCandidates } from '../assets/optimizedSrc';
import { ELEMENT_MAP, ElementId } from '../magic/Elements';
import { VFX_DOCS, VfxSpriteId, compileVfxToRgba } from './CoSpriteVfxSpec';
import { VfxParticles } from './VfxParticles';

interface ActiveVfxInstance {
  id: VfxSpriteId;
  mesh: THREE.Mesh;
  geometry: THREE.PlaneGeometry;
  material: THREE.MeshBasicMaterial;
  elapsed: number;
  duration: number;
  frameCount: number;
  startScaleX: number;
  endScaleX: number;
  startScaleY: number;
  endScaleY: number;
  billboard: boolean;
  followTarget?: THREE.Vector3;
  offsetY: number;
  rotY: number;
  spinZ: number;
  baseOpacity: number;
  loop: boolean;
}

interface DebrisParticle {
  mesh: THREE.Mesh;
  geometry: THREE.PlaneGeometry;
  material: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  floorY: number;
  elapsed: number;
  duration: number;
  startScale: number;
  baseOpacity: number;
}

interface FlashLightInstance {
  light: THREE.PointLight;
  elapsed: number;
  duration: number;
  peakIntensity: number;
}

interface PendingAction {
  delay: number;
  run: () => void;
}

interface ActiveAreaEmitter {
  center: THREE.Vector3;
  followTarget?: THREE.Vector3;
  element: ElementId;
  radius: number;
  spriteId: VfxSpriteId;
  elapsed: number;
  duration: number;
  wispTimer: number;
  pulseInterval: number;
  seedOffset: number;
}

export interface ProjectileVfxHandle {
  mesh: THREE.Object3D;
  update: (dt: number, cameraYaw: number) => void;
  dispose: () => void;
}

export interface ExplosionOptions {
  scale?: number;
  intensity?: 'hit' | 'mega' | 'boss';
  accentSprite?: VfxSpriteId;
  shakeIntensity?: number;
}

export interface AreaZoneVisualOptions {
  radius: number;
  duration: number;
  spriteId: VfxSpriteId;
  followTarget?: THREE.Vector3;
  pulseInterval?: number;
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function setStripFrameUvs(geo: THREE.PlaneGeometry, frame: number, frameCount: number, sheetWidth: number) {
  const inset = sheetWidth > 0 ? 0.25 / sheetWidth : 0;
  const u0 = frame / frameCount + inset;
  const u1 = (frame + 1) / frameCount - inset;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  // PlaneGeometry vertex order: top-left (0), top-right (1), bottom-left (2), bottom-right (3)
  uv.setXY(0, u0, 1);
  uv.setXY(1, u1, 1);
  uv.setXY(2, u0, 0);
  uv.setXY(3, u1, 0);
  uv.needsUpdate = true;
}

function makeHdrElementColor(element: ElementId, boost = 1.45): THREE.Color {
  const hex = ELEMENT_MAP[element]?.main || '#5fe4d3';
  const color = new THREE.Color(hex);
  color.multiplyScalar(boost);
  return color;
}

/**
 * Manages composite, layered HD-2D pixel-art VFX in Three.js:
 *  - Multi-stage explosions (ignition flash, pillar eruption, expanding blast rings, satellite detonations)
 *  - Persistent ground area sigils & rising elemental wisps
 *  - Deterministic ballistic pixel debris shards & dynamic explosion flash lights
 *  - Camera trauma callbacks respecting accessibility (reduceFlashes)
 */
export class VfxManager {
  private scene: THREE.Scene;
  private textures = new Map<VfxSpriteId, THREE.Texture>();
  private instances: ActiveVfxInstance[] = [];
  private debris: DebrisParticle[] = [];
  private flashLights: FlashLightInstance[] = [];
  private pending: PendingAction[] = [];
  private areaEmitters: ActiveAreaEmitter[] = [];
  private reduceFlashes = false;
  private loader = new THREE.TextureLoader();
  private deterministicCounter = 1;
  public particles: VfxParticles;
  public onImpactShake?: (intensity: number) => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.particles = new VfxParticles(scene);
    this.initTextures();
  }

  public setReduceFlashes(reduce: boolean) {
    this.reduceFlashes = reduce;
    this.particles.setReduceFlashes(reduce);
  }

  public emitActorAura(pos: THREE.Vector3, element: ElementId, dt: number, intensityScale = 1.0) {
    this.particles.emitActorAuraStep(pos, element, dt, intensityScale);
  }

  private initTextures() {
    const ids = Object.keys(VFX_DOCS) as VfxSpriteId[];
    for (const id of ids) {
      const compiled = compileVfxToRgba(id);
      let tex: THREE.Texture;

      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = compiled.width;
        canvas.height = compiled.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const imgData = ctx.createImageData(compiled.width, compiled.height);
          imgData.data.set(compiled.data);
          ctx.putImageData(imgData, 0, 0);
          tex = new THREE.CanvasTexture(canvas);
        } else {
          tex = new THREE.DataTexture(
            compiled.data,
            compiled.width,
            compiled.height,
            THREE.RGBAFormat
          );
          tex.flipY = true;
        }
      } else {
        tex = new THREE.DataTexture(
          compiled.data,
          compiled.width,
          compiled.height,
          THREE.RGBAFormat
        );
        tex.flipY = true;
      }

      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      this.textures.set(id, tex);

      if (typeof document !== 'undefined') {
        this.upgradeTextureFromDisk(id, tex);
      }
    }
  }

  private upgradeTextureFromDisk(id: VfxSpriteId, fallbackTex: THREE.Texture) {
    const candidates = resolveSpriteCandidates(`/assets/vfx/${id}.png`);
    const tryLoad = (idx: number) => {
      if (idx >= candidates.length) return;
      this.loader.load(
        candidates[idx],
        (loaded) => {
          loaded.magFilter = THREE.NearestFilter;
          loaded.minFilter = THREE.NearestFilter;
          loaded.generateMipmaps = false;
          loaded.wrapS = THREE.ClampToEdgeWrapping;
          loaded.wrapT = THREE.ClampToEdgeWrapping;
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.needsUpdate = true;

          this.textures.set(id, loaded);
          for (const inst of this.instances) {
            if (inst.material.map === fallbackTex) {
              inst.material.map = loaded;
              inst.material.needsUpdate = true;
            }
          }
          for (const d of this.debris) {
            if (d.material.map === fallbackTex) {
              d.material.map = loaded;
              d.material.needsUpdate = true;
            }
          }
          fallbackTex.dispose();
        },
        undefined,
        () => {
          tryLoad(idx + 1);
        }
      );
    };
    tryLoad(0);
  }

  public createProjectileVisual(
    element: ElementId,
    spriteId: VfxSpriteId = 'vfx_projectile_orb'
  ): ProjectileVfxHandle {
    const group = new THREE.Group();

    const doc = VFX_DOCS[spriteId] ?? VFX_DOCS.vfx_projectile_orb;
    const tex = this.textures.get(spriteId) ?? this.textures.get('vfx_projectile_orb')!;
    const geo = new THREE.PlaneGeometry(1, 1);
    const sheetW = doc.frameWidth * doc.frameCount;
    setStripFrameUvs(geo, 0, doc.frameCount, sheetW);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: makeHdrElementColor(element, this.reduceFlashes ? 1.05 : 1.72),
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const coreMesh = new THREE.Mesh(geo, mat);
    coreMesh.scale.setScalar(1.18);
    group.add(coreMesh);

    // Secondary outer aura halo layered slightly behind for richer composite silhouette
    const haloDoc = VFX_DOCS.vfx_projectile_orb;
    const haloTex = this.textures.get('vfx_projectile_orb')!;
    const haloGeo = new THREE.PlaneGeometry(1, 1);
    const haloSheetW = haloDoc.frameWidth * haloDoc.frameCount;
    setStripFrameUvs(haloGeo, 0, haloDoc.frameCount, haloSheetW);

    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: makeHdrElementColor(element, this.reduceFlashes ? 0.75 : 1.15),
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = -0.04;
    haloMesh.scale.setScalar(1.52);
    group.add(haloMesh);

    this.scene.add(group);

    let elapsed = 0;
    let lastFrame = 0;
    let lastHaloFrame = 0;
    return {
      mesh: group,
      update: (dt: number, cameraYaw: number) => {
        elapsed += dt;
        const frame = Math.floor(elapsed * doc.fps) % doc.frameCount;
        if (frame !== lastFrame) {
          lastFrame = frame;
          setStripFrameUvs(geo, frame, doc.frameCount, sheetW);
        }
        const haloFrame = Math.floor(elapsed * haloDoc.fps) % haloDoc.frameCount;
        if (haloFrame !== lastHaloFrame) {
          lastHaloFrame = haloFrame;
          setStripFrameUvs(haloGeo, haloFrame, haloDoc.frameCount, haloSheetW);
        }

        const pulse = 1.12 + Math.sin(elapsed * 18) * 0.12;
        coreMesh.scale.setScalar(pulse);
        haloMesh.scale.setScalar(pulse * 1.32);
        haloMesh.rotation.z = -elapsed * 3.2;
        group.rotation.y = cameraYaw + Math.PI;
      },
      dispose: () => {
        this.scene.remove(group);
        geo.dispose();
        mat.dispose();
        haloGeo.dispose();
        haloMat.dispose();
      },
    };
  }

  private spawnOneShot(params: {
    id: VfxSpriteId;
    pos: THREE.Vector3;
    element: ElementId;
    startScale: number;
    endScale: number;
    startScaleY?: number;
    endScaleY?: number;
    billboard: boolean;
    offsetY?: number;
    rotX?: number;
    rotY?: number;
    spinZ?: number;
    followTarget?: THREE.Vector3;
    boost?: number;
    speedMult?: number;
    durationOverride?: number;
    opacity?: number;
    loop?: boolean;
  }) {
    const doc = VFX_DOCS[params.id];
    const tex = this.textures.get(params.id);
    if (!tex) return;

    const geo = new THREE.PlaneGeometry(1, 1);
    setStripFrameUvs(geo, 0, doc.frameCount, doc.frameWidth * doc.frameCount);

    const boost = this.reduceFlashes ? 1.0 : (params.boost ?? 1.48);
    const baseOpacity = (this.reduceFlashes ? 0.68 : 0.96) * (params.opacity ?? 1);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: makeHdrElementColor(params.element, boost),
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: params.rotX !== undefined,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const mesh = new THREE.Mesh(geo, mat);
    const offsetY = params.offsetY ?? 0;
    mesh.position.set(params.pos.x, params.pos.y + offsetY, params.pos.z);
    if (params.rotX !== undefined) {
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = params.rotX;
    }
    const rotY = params.rotY ?? 0;
    mesh.rotation.y = rotY;
    const startScaleY = params.startScaleY ?? params.startScale;
    const endScaleY = params.endScaleY ?? params.endScale;
    mesh.scale.set(params.startScale, startScaleY, 1);
    this.scene.add(mesh);

    const duration =
      params.durationOverride ?? doc.frameCount / (doc.fps * (params.speedMult ?? 1));
    this.instances.push({
      id: params.id,
      mesh,
      geometry: geo,
      material: mat,
      elapsed: 0,
      duration,
      frameCount: doc.frameCount,
      startScaleX: params.startScale,
      endScaleX: params.endScale,
      startScaleY,
      endScaleY,
      billboard: params.billboard,
      followTarget: params.followTarget,
      offsetY,
      rotY,
      spinZ: params.spinZ ?? 0,
      baseOpacity,
      loop: params.loop ?? false,
    });
  }

  private spawnFlashLight(pos: THREE.Vector3, element: ElementId, intensity: number, distance: number, duration: number) {
    if (this.reduceFlashes || this.flashLights.length >= 4) return;
    const colorHex = ELEMENT_MAP[element]?.main || '#e8b84a';
    const light = new THREE.PointLight(colorHex, intensity, distance, 1.8);
    light.position.set(pos.x, pos.y + 1.25, pos.z);
    this.scene.add(light);
    this.flashLights.push({
      light,
      elapsed: 0,
      duration,
      peakIntensity: intensity,
    });
  }

  private spawnDebrisCluster(
    pos: THREE.Vector3,
    element: ElementId,
    count: number,
    speed: number,
    scale: number,
    spriteId: VfxSpriteId = 'vfx_impact_burst'
  ) {
    const doc = VFX_DOCS[spriteId];
    const tex = this.textures.get(spriteId);
    if (!tex) return;

    const baseSeed = this.deterministicCounter++;
    const baseOpacity = this.reduceFlashes ? 0.65 : 0.95;

    for (let i = 0; i < count; i++) {
      const h1 = hash01(baseSeed * 31 + i * 7 + 1);
      const h2 = hash01(baseSeed * 31 + i * 13 + 3);
      const h3 = hash01(baseSeed * 31 + i * 19 + 5);

      const angle = (i / count) * Math.PI * 2 + (h1 - 0.5) * 0.45;
      const horizSpeed = speed * (0.55 + h2 * 0.75);
      const vy = speed * (0.6 + h3 * 0.85);

      const geo = new THREE.PlaneGeometry(1, 1);
      const frameIdx = i % doc.frameCount;
      setStripFrameUvs(geo, frameIdx, doc.frameCount, doc.frameWidth * doc.frameCount);

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: makeHdrElementColor(element, this.reduceFlashes ? 1.0 : 1.75),
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x, pos.y + 0.65, pos.z);
      const pScale = scale * (0.65 + h1 * 0.6);
      mesh.scale.setScalar(pScale);
      this.scene.add(mesh);

      this.debris.push({
        mesh,
        geometry: geo,
        material: mat,
        vx: Math.cos(angle) * horizSpeed,
        vy,
        vz: Math.sin(angle) * horizSpeed,
        floorY: pos.y + 0.08,
        elapsed: 0,
        duration: 0.42 + h2 * 0.28,
        startScale: pScale,
        baseOpacity,
      });
    }
  }

  private triggerShake(intensity: number) {
    if (this.reduceFlashes || intensity <= 0) return;
    this.onImpactShake?.(intensity);
  }

  public spawnImpactBurst(
    pos: THREE.Vector3,
    element: ElementId,
    scale = 1.75,
    accentSprite?: VfxSpriteId
  ) {
    this.spawnOneShot({
      id: 'vfx_impact_burst',
      pos,
      element,
      startScale: scale * 0.75,
      endScale: scale * 1.28,
      billboard: true,
      offsetY: 0.75,
      boost: 1.72,
    });
    if (accentSprite) {
      this.spawnOneShot({
        id: accentSprite,
        pos,
        element,
        startScale: scale * 0.55,
        endScale: scale * 1.05,
        billboard: true,
        offsetY: 0.85,
        boost: 1.55,
        speedMult: 1.35,
      });
    }
    this.spawnDebrisCluster(pos, element, 6, 4.8, scale * 0.22);
    this.particles.emitSparkBurst(pos, element, 14, 5.8, 0.36);
    this.particles.emitFallingSlag(pos, element, 8, 4.2, 0.34);
  }

  /**
   * Multi-stage composite explosion:
   *  - Stage 0: Blinding core detonation + vertical elemental geyser pillar + ground blast ring + ballistic debris + PointLight flash
   *  - Stage 1 (~85ms): Outer shock ring + element-themed burst plume
   *  - Stage 2 (~165ms, mega/boss): Perimeter cluster sub-explosions
   */
  public spawnExplosion(pos: THREE.Vector3, element: ElementId, options: ExplosionOptions = {}) {
    const scale = options.scale ?? 2.35;
    const intensity = options.intensity ?? 'hit';
    const accent = options.accentSprite ?? 'vfx_impact_burst';
    const basePos = pos.clone();

    // Stage 0: Core flash, vertical column, ground blast wave, debris, light, shake
    this.spawnOneShot({
      id: 'vfx_explosion_core',
      pos: basePos,
      element,
      startScale: scale * 0.65,
      endScale: scale * 1.65,
      billboard: true,
      offsetY: 0.9,
      boost: 1.85,
    });
    this.spawnOneShot({
      id: 'vfx_pillar_eruption',
      pos: basePos,
      element,
      startScale: scale * 0.52,
      endScale: scale * 0.85,
      startScaleY: scale * 0.95,
      endScaleY: scale * 1.95,
      billboard: true,
      offsetY: scale * 0.78,
      boost: 1.65,
      speedMult: 1.15,
    });
    this.spawnOneShot({
      id: 'vfx_blast_ring',
      pos: basePos,
      element,
      startScale: scale * 0.55,
      endScale: scale * 2.15,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.14,
      boost: 1.68,
    });

    const shardCount = intensity === 'boss' ? 16 : intensity === 'mega' ? 12 : 8;
    const shardSpeed = intensity === 'boss' ? 8.2 : intensity === 'mega' ? 6.8 : 5.4;
    this.spawnDebrisCluster(basePos, element, shardCount, shardSpeed, scale * 0.18, accent);
    this.particles.emitSparkBurst(
      basePos,
      element,
      intensity === 'boss' ? 42 : intensity === 'mega' ? 28 : 18,
      intensity === 'boss' ? 10.5 : 7.8,
      0.48
    );
    this.particles.emitFallingSlag(
      basePos,
      element,
      intensity === 'boss' ? 28 : intensity === 'mega' ? 18 : 12,
      intensity === 'boss' ? 7.8 : 5.6,
      0.45
    );
    this.particles.emitRisingEmbers(
      basePos,
      element,
      scale * 0.75,
      intensity === 'boss' ? 24 : 14,
      3.2,
      0.38
    );
    this.spawnFlashLight(
      basePos,
      element,
      intensity === 'boss' ? 9 : intensity === 'mega' ? 6.5 : 4.2,
      intensity === 'boss' ? 12 : 8.5,
      intensity === 'boss' ? 0.55 : 0.36
    );
    this.triggerShake(options.shakeIntensity ?? (intensity === 'boss' ? 0.48 : intensity === 'mega' ? 0.28 : 0.14));

    // Stage 1: Delayed expanding element signature + secondary outer ring
    this.pending.push({
      delay: 0.08,
      run: () => {
        this.spawnOneShot({
          id: accent,
          pos: basePos,
          element,
          startScale: scale * 0.85,
          endScale: scale * 1.48,
          billboard: true,
          offsetY: 1.15,
          boost: 1.6,
          speedMult: 1.25,
        });
        this.spawnOneShot({
          id: 'vfx_blast_ring',
          pos: basePos,
          element,
          startScale: scale * 0.9,
          endScale: scale * 2.55,
          billboard: false,
          rotX: -Math.PI / 2,
          offsetY: 0.18,
          boost: 1.35,
          opacity: 0.78,
          speedMult: 1.2,
        });
      },
    });

    // Stage 2: Perimeter satellite cluster detonations for mega / boss explosions
    if (intensity === 'mega' || intensity === 'boss') {
      const clusterCount = intensity === 'boss' ? 5 : 3;
      const seed = this.deterministicCounter++;
      this.pending.push({
        delay: 0.16,
        run: () => {
          for (let c = 0; c < clusterCount; c++) {
            const ang = (c / clusterCount) * Math.PI * 2 + hash01(seed + c) * 0.6;
            const dist = scale * (0.78 + hash01(seed * 7 + c) * 0.45);
            const subPos = new THREE.Vector3(
              basePos.x + Math.cos(ang) * dist,
              basePos.y,
              basePos.z + Math.sin(ang) * dist
            );
            this.spawnOneShot({
              id: 'vfx_explosion_core',
              pos: subPos,
              element,
              startScale: scale * 0.42,
              endScale: scale * 0.98,
              billboard: true,
              offsetY: 0.72,
              boost: 1.65,
              speedMult: 1.25,
            });
            this.spawnOneShot({
              id: 'vfx_impact_burst',
              pos: subPos,
              element,
              startScale: scale * 0.45,
              endScale: scale * 0.9,
              billboard: true,
              offsetY: 0.85,
              boost: 1.4,
            });
            this.particles.emitSparkBurst(subPos, element, 10, 6.4, 0.36);
            this.particles.emitFallingSlag(subPos, element, 7, 4.6, 0.36);
          }
        },
      });
    }
  }

  /**
   * Persistent ground Area-of-Effect zone with rotating arcane seal, inner elemental ring,
   * and continuous deterministic rising wisps/mini-pillars over its lifetime.
   */
  public spawnAreaZone(pos: THREE.Vector3, element: ElementId, options: AreaZoneVisualOptions) {
    const center = pos.clone();
    const diameter = Math.max(2.6, options.radius * 1.9);

    // 1. Rotating outer arcane seal on ground
    this.spawnOneShot({
      id: 'vfx_area_sigil',
      pos: center,
      followTarget: options.followTarget,
      element,
      startScale: diameter * 0.78,
      endScale: diameter,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.1,
      spinZ: 0.45,
      boost: 1.38,
      durationOverride: options.duration,
      opacity: 0.84,
      loop: true,
    });

    // 2. Counter-rotating inner spell-themed ground halo
    this.spawnOneShot({
      id: options.spriteId,
      pos: center,
      followTarget: options.followTarget,
      element,
      startScale: diameter * 0.42,
      endScale: diameter * 0.62,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.14,
      spinZ: -0.75,
      boost: 1.48,
      durationOverride: options.duration,
      opacity: 0.78,
      loop: true,
    });

    this.areaEmitters.push({
      center,
      followTarget: options.followTarget,
      element,
      radius: options.radius,
      spriteId: options.spriteId,
      elapsed: 0,
      duration: options.duration,
      wispTimer: 0,
      pulseInterval: options.pulseInterval ?? 0.22,
      seedOffset: this.deterministicCounter++ * 17,
    });
  }

  public spawnTrailSpark(
    pos: THREE.Vector3,
    element: ElementId,
    scale = 0.68,
    spriteId: VfxSpriteId = 'vfx_impact_burst'
  ) {
    this.spawnOneShot({
      id: spriteId,
      pos,
      element,
      startScale: scale,
      endScale: scale * 0.28,
      billboard: true,
      offsetY: 0,
      boost: 1.3,
      speedMult: 1.55,
    });
    this.particles.emitSparkBurst(pos, element, 3, 2.2, 0.24);
    this.particles.emitFallingSlag(pos, element, 2, 1.4, 0.24);
  }

  public spawnHealAura(
    followPos: THREE.Vector3,
    element: ElementId = 'vela',
    scale = 2.2,
    spriteId: VfxSpriteId = 'vfx_heal_aura'
  ) {
    // 1. Ground sanctuary seal following the doll
    this.spawnOneShot({
      id: 'vfx_area_sigil',
      pos: followPos,
      followTarget: followPos,
      element,
      startScale: scale * 1.1,
      endScale: scale * 1.55,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.1,
      spinZ: 0.65,
      boost: 1.35,
      durationOverride: 1.05,
      opacity: 0.85,
      loop: true,
    });

    // 2. Central candle flame / sanctuary spire
    this.spawnOneShot({
      id: spriteId,
      pos: followPos,
      followTarget: followPos,
      element,
      startScale: scale * 0.92,
      endScale: scale * 1.18,
      billboard: true,
      offsetY: 1.05,
      boost: 1.6,
      durationOverride: 0.95,
    });

    // 3. Ascending sanctuary aura embers + sparks + warm light
    this.particles.emitRisingEmbers(followPos, element, 1.45, 18, 2.5, 0.36);
    this.particles.emitSparkBurst(followPos, element, 10, 3.6, 0.32);
    this.spawnFlashLight(followPos, element, 3.8, 7.5, 0.45);
  }

  public spawnShockwave(
    pos: THREE.Vector3,
    element: ElementId,
    range = 5.5,
    spriteId: VfxSpriteId = 'vfx_aoe_shockwave'
  ) {
    const basePos = pos.clone();
    const ringScale = Math.max(4.8, range * 1.85);

    // 1. Expanding ground blast wave + elemental rune wave
    this.spawnOneShot({
      id: 'vfx_blast_ring',
      pos: basePos,
      element,
      startScale: 1.8,
      endScale: ringScale * 1.08,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.13,
      boost: 1.72,
    });
    this.spawnOneShot({
      id: spriteId,
      pos: basePos,
      element,
      startScale: 1.75,
      endScale: ringScale * 0.94,
      billboard: false,
      rotX: -Math.PI / 2,
      offsetY: 0.17,
      boost: 1.58,
    });

    // 2. Central core detonation + tall vertical elemental geyser column
    this.spawnOneShot({
      id: 'vfx_explosion_core',
      pos: basePos,
      element,
      startScale: 1.6,
      endScale: 3.6,
      billboard: true,
      offsetY: 1.05,
      boost: 1.78,
    });
    this.spawnOneShot({
      id: 'vfx_pillar_eruption',
      pos: basePos,
      element,
      startScale: 1.4,
      endScale: 2.3,
      startScaleY: 2.4,
      endScaleY: 4.8,
      billboard: true,
      offsetY: 1.9,
      boost: 1.65,
    });

    // 3. Perimeter radial sub-eruptions around the AoE ring
    const perimeterCount = 5;
    const subRadius = Math.max(2.0, range * 0.65);
    this.pending.push({
      delay: 0.09,
      run: () => {
        for (let i = 0; i < perimeterCount; i++) {
          const ang = (i / perimeterCount) * Math.PI * 2 + 0.35;
          const subPos = new THREE.Vector3(
            basePos.x + Math.cos(ang) * subRadius,
            basePos.y,
            basePos.z + Math.sin(ang) * subRadius
          );
          this.spawnOneShot({
            id: spriteId,
            pos: subPos,
            element,
            startScale: 1.15,
            endScale: 2.25,
            billboard: true,
            offsetY: 0.95,
            boost: 1.5,
            speedMult: 1.15,
          });
          this.spawnOneShot({
            id: 'vfx_pillar_eruption',
            pos: subPos,
            element,
            startScale: 0.8,
            endScale: 1.25,
            startScaleY: 1.5,
            endScaleY: 2.8,
            billboard: true,
            offsetY: 1.15,
            boost: 1.38,
            speedMult: 1.3,
          });
        }
      },
    });

    this.spawnDebrisCluster(basePos, element, 12, 7.2, 0.42, spriteId);
    this.particles.emitSparkBurst(basePos, element, 28, 8.5, 0.46);
    this.particles.emitFallingSlag(basePos, element, 18, 6.4, 0.44);
    this.particles.emitRisingEmbers(basePos, element, range * 0.75, 18, 2.9, 0.38);
    this.spawnFlashLight(basePos, element, 7.0, Math.max(9, range * 1.8), 0.45);
    this.triggerShake(0.32);
  }

  public spawnNeedleSlash(pos: THREE.Vector3, rotationY: number, element: ElementId, scale = 2.55) {
    const fwdX = Math.sin(rotationY);
    const fwdZ = Math.cos(rotationY);
    const slashPos = new THREE.Vector3(pos.x + fwdX * 0.95, pos.y, pos.z + fwdZ * 0.95);

    // 1. Sweeping forward-tilted blade crescent in direction of attack
    this.spawnOneShot({
      id: 'vfx_needle_slash',
      pos: slashPos,
      element,
      startScale: scale * 0.95,
      endScale: scale * 1.42,
      billboard: false,
      rotX: -Math.PI / 2 + 0.35,
      rotY: rotationY,
      offsetY: 1.05,
      boost: 1.82,
    });

    // 2. Camera-facing slash gleam so the swing reads crisply from any angle
    this.spawnOneShot({
      id: 'vfx_needle_slash',
      pos: slashPos,
      element,
      startScale: scale * 0.78,
      endScale: scale * 1.18,
      billboard: true,
      offsetY: 1.05,
      boost: 1.55,
      speedMult: 1.15,
    });

    // 3. Directional blade sparks, falling hot slag flakes, and blade flash light
    this.spawnDebrisCluster(slashPos, element, 6, 4.4, scale * 0.16, 'vfx_needle_slash');
    this.particles.emitDirectionalSparks(pos, rotationY, element, 16, 6.8, 0.38);
    this.particles.emitFallingSlag(slashPos, element, 7, 3.8, 0.32);
    this.spawnFlashLight(slashPos, element, 2.8, 5.5, 0.22);
  }

  public update(dt: number, cameraYaw: number) {
    // 1. Trigger delayed composite explosion stages
    for (let i = this.pending.length - 1; i >= 0; i--) {
      this.pending[i].delay -= dt;
      if (this.pending[i].delay <= 0) {
        const action = this.pending[i];
        this.pending.splice(i, 1);
        action.run();
      }
    }

    // 2. Update persistent area emitters (spawning rising wisps/sparks within radius)
    for (let i = this.areaEmitters.length - 1; i >= 0; i--) {
      const em = this.areaEmitters[i];
      em.elapsed += dt;
      em.wispTimer += dt;
      const origin = em.followTarget ?? em.center;

      if (em.wispTimer >= em.pulseInterval) {
        em.wispTimer = 0;
        const stepIdx = Math.floor(em.elapsed * 15) + em.seedOffset;
        const ang = hash01(stepIdx * 11 + 1) * Math.PI * 2;
        const rad = Math.sqrt(hash01(stepIdx * 17 + 3)) * em.radius * 0.82;
        const wispPos = new THREE.Vector3(
          origin.x + Math.cos(ang) * rad,
          origin.y + 0.15,
          origin.z + Math.sin(ang) * rad
        );
        this.spawnOneShot({
          id: em.spriteId,
          pos: wispPos,
          element: em.element,
          startScale: 0.72,
          endScale: 0.32,
          billboard: true,
          offsetY: 0.45 + hash01(stepIdx * 23 + 5) * 0.85,
          boost: 1.38,
          speedMult: 1.35,
          opacity: 0.85,
        });
        this.particles.emitRisingEmbers(origin, em.element, em.radius * 0.85, 4, 2.3, 0.36);
        this.particles.emitFallingSlag(origin, em.element, 2, 1.8, 0.3);
      }

      if (em.elapsed >= em.duration) {
        this.areaEmitters.splice(i, 1);
      }
    }

    // 3. Update active sprite billboards & ground decals
    for (let i = this.instances.length - 1; i >= 0; i--) {
      const inst = this.instances[i];
      inst.elapsed += dt;
      const progress = Math.min(1, inst.elapsed / inst.duration);

      if (inst.followTarget) {
        inst.mesh.position.set(
          inst.followTarget.x,
          inst.followTarget.y + inst.offsetY,
          inst.followTarget.z
        );
      }

      if (inst.billboard) {
        inst.mesh.rotation.y = cameraYaw + Math.PI;
      }
      if (inst.spinZ !== 0) {
        inst.mesh.rotation.z += inst.spinZ * dt;
      }

      const sx = THREE.MathUtils.lerp(inst.startScaleX, inst.endScaleX, progress);
      const sy = THREE.MathUtils.lerp(inst.startScaleY, inst.endScaleY, progress);
      inst.mesh.scale.set(sx, sy, 1);

      if (progress > 0.7) {
        const fade = 1 - (progress - 0.7) / 0.3;
        inst.material.opacity = inst.baseOpacity * Math.max(0, fade);
      }

      const doc = VFX_DOCS[inst.id];
      const frame = inst.loop
        ? Math.floor(inst.elapsed * doc.fps) % inst.frameCount
        : Math.min(inst.frameCount - 1, Math.floor(progress * inst.frameCount));
      setStripFrameUvs(inst.geometry, frame, inst.frameCount, doc.frameWidth * inst.frameCount);

      if (inst.elapsed >= inst.duration) {
        this.scene.remove(inst.mesh);
        inst.geometry.dispose();
        inst.material.dispose();
        this.instances.splice(i, 1);
      }
    }

    // 4. Update ballistic debris shards
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.elapsed += dt;
      const prog = Math.min(1, d.elapsed / d.duration);

      d.vy -= 14.5 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y < d.floorY) {
        d.mesh.position.y = d.floorY;
        d.vy = Math.abs(d.vy) * 0.42;
        d.vx *= 0.72;
        d.vz *= 0.72;
      }

      d.mesh.rotation.y = cameraYaw + Math.PI;
      d.mesh.rotation.z += 7.5 * dt;
      const sc = d.startScale * (1 - prog * 0.75);
      d.mesh.scale.setScalar(Math.max(0.05, sc));
      d.material.opacity = d.baseOpacity * Math.max(0, 1 - prog);

      if (d.elapsed >= d.duration) {
        this.scene.remove(d.mesh);
        d.geometry.dispose();
        d.material.dispose();
        this.debris.splice(i, 1);
      }
    }

    // 5. Decay dynamic explosion flash lights
    for (let i = this.flashLights.length - 1; i >= 0; i--) {
      const fl = this.flashLights[i];
      fl.elapsed += dt;
      const prog = Math.min(1, fl.elapsed / fl.duration);
      fl.light.intensity = fl.peakIntensity * Math.pow(1 - prog, 1.8);
      if (fl.elapsed >= fl.duration) {
        this.scene.remove(fl.light);
        this.flashLights.splice(i, 1);
      }
    }

    // 6. Advance GPU spark, rising ember, aura, and falling slag pools
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 720;
    this.particles.update(dt, viewportHeight);
  }

  public dispose() {
    this.pending = [];
    this.areaEmitters = [];

    for (const inst of this.instances) {
      this.scene.remove(inst.mesh);
      inst.geometry.dispose();
      inst.material.dispose();
    }
    this.instances = [];

    for (const d of this.debris) {
      this.scene.remove(d.mesh);
      d.geometry.dispose();
      d.material.dispose();
    }
    this.debris = [];

    for (const fl of this.flashLights) {
      this.scene.remove(fl.light);
    }
    this.flashLights = [];

    this.particles.dispose();

    this.textures.forEach((tex) => tex.dispose());
    this.textures.clear();
  }
}
