import * as THREE from 'three';
import { ELEMENT_MAP, ElementId } from '../magic/Elements';

function hash01(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Generates a 64x16 (4 frames of 16x16) deterministic pixel-art micro-sprite atlas:
 *  Frame 0: 4-point crisp spark star
 *  Frame 1: Diagonal sharp spark fleck
 *  Frame 2: Jagged chunky slag / cinder / stone fragment
 *  Frame 3: Soft glowing aura orb / spore / droplet
 */
function createMicroParticleAtlas(): THREE.Texture {
  const w = 64;
  const h = 16;
  const data = new Uint8Array(w * h * 4);

  const setPx = (fx: number, y: number, r: number, g: number, b: number, a: number) => {
    if (fx < 0 || fx >= w || y < 0 || y >= h) return;
    const idx = (y * w + fx) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = a;
  };

  // Frame 0 (x: 0..15): 4-point spark star
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - 7.5);
      const dy = Math.abs(y - 7.5);
      const cross = (dx <= 1.2 && dy <= 6.5) || (dy <= 1.2 && dx <= 6.5);
      const core = dx + dy <= 3.2;
      if (core) setPx(x, y, 255, 255, 255, 255);
      else if (cross) {
        const d = Math.max(dx, dy);
        setPx(x, y, 255, 255, 255, Math.max(85, Math.round(255 * (1 - d / 7.2))));
      }
    }
  }

  // Frame 1 (x: 16..31): Diagonal spark streak
  for (let i = 2; i <= 13; i++) {
    const t = Math.abs(i - 7.5) / 5.5;
    const a = Math.round(255 * (1 - t * 0.55));
    setPx(16 + i, i, 255, 255, 255, a);
    setPx(16 + i, Math.min(15, i + 1), 240, 245, 255, Math.round(a * 0.65));
    if (i >= 5 && i <= 10) {
      setPx(16 + i - 1, i, 255, 255, 255, 235);
    }
  }

  // Frame 2 (x: 32..47): Chunky asymmetric jagged slag / cinder chunk
  for (let y = 3; y <= 12; y++) {
    for (let x = 3; x <= 12; x++) {
      const dx = x - 7.5;
      const dy = y - 7.5;
      const d = Math.hypot(dx, dy);
      const notch = Math.sin(x * 1.9 + y * 1.3) * 0.9;
      if (d <= 4.3 + notch) {
        const highlight = dx + dy < -1.5;
        const edge = d > 3.1 + notch;
        const shade = highlight ? 255 : edge ? 150 : 210;
        setPx(32 + x, y, shade, shade, shade, edge ? 235 : 255);
      }
    }
  }

  // Frame 3 (x: 48..63): Glowing aura orb / ember mote
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d <= 6.5) {
        const n = 1 - d / 6.5;
        const a = Math.round(255 * Math.pow(n, 1.35));
        const b = d <= 2.4 ? 255 : 235;
        setPx(48 + x, y, b, b, 255, a);
      }
    }
  }

  let tex: THREE.Texture;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(w, h);
      imgData.data.set(data);
      ctx.putImageData(imgData, 0, 0);
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
      tex.flipY = true;
    }
  } else {
    tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.flipY = true;
  }

  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aFrame;
  attribute vec3 aColor;
  uniform float uViewportScale;
  varying float vAlpha;
  varying float vFrame;
  varying vec3 vColor;

  void main() {
    vAlpha = aAlpha;
    vFrame = aFrame;
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp(aSize * (uViewportScale / dist), 2.0, 64.0);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uAtlas;
  varying float vAlpha;
  varying float vFrame;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    float u = (floor(vFrame + 0.5) + clamp(gl_PointCoord.x, 0.04, 0.96)) * 0.25;
    float v = 1.0 - clamp(gl_PointCoord.y, 0.04, 0.96);
    vec4 texel = texture2D(uAtlas, vec2(u, v));
    float alpha = texel.a * vAlpha;
    if (alpha <= 0.02) discard;
    gl_FragColor = vec4(texel.rgb * vColor, alpha);
  }
`;

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  floorY: number;
  bounce: number;
  swayAmp: number;
  swayFreq: number;
  elapsed: number;
  duration: number;
  startSize: number;
  endSize: number;
  frame: number;
  hotR: number;
  hotG: number;
  hotB: number;
  coolR: number;
  coolG: number;
  coolB: number;
  baseAlpha: number;
}

class ParticlePool {
  public readonly maxCount: number;
  public readonly slots: ParticleSlot[];
  public readonly geometry: THREE.BufferGeometry;
  public readonly material: THREE.ShaderMaterial;
  public readonly points: THREE.Points;

  private readonly posArr: Float32Array;
  private readonly sizeArr: Float32Array;
  private readonly alphaArr: Float32Array;
  private readonly frameArr: Float32Array;
  private readonly colorArr: Float32Array;
  private cursor = 0;

  constructor(
    scene: THREE.Scene,
    atlas: THREE.Texture,
    maxCount: number,
    additive: boolean
  ) {
    this.maxCount = maxCount;
    this.posArr = new Float32Array(maxCount * 3);
    this.sizeArr = new Float32Array(maxCount);
    this.alphaArr = new Float32Array(maxCount);
    this.frameArr = new Float32Array(maxCount);
    this.colorArr = new Float32Array(maxCount * 3);

    this.slots = new Array<ParticleSlot>(maxCount);
    for (let i = 0; i < maxCount; i++) {
      this.slots[i] = {
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        drag: 1,
        floorY: 0,
        bounce: 0,
        swayAmp: 0,
        swayFreq: 0,
        elapsed: 0,
        duration: 1,
        startSize: 0.3,
        endSize: 0.1,
        frame: 0,
        hotR: 1,
        hotG: 1,
        hotB: 1,
        coolR: 0.2,
        coolG: 0.2,
        coolB: 0.2,
        baseAlpha: 1,
      };
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.posArr, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizeArr, 1));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaArr, 1));
    this.geometry.setAttribute('aFrame', new THREE.BufferAttribute(this.frameArr, 1));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colorArr, 3));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas },
        uViewportScale: { value: 650 },
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 12 : 10;
    scene.add(this.points);
  }

  public alloc(): ParticleSlot {
    for (let n = 0; n < this.maxCount; n++) {
      const idx = (this.cursor + n) % this.maxCount;
      if (!this.slots[idx].active) {
        this.cursor = (idx + 1) % this.maxCount;
        return this.slots[idx];
      }
    }
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;
    return this.slots[idx];
  }

  public update(dt: number, viewportHeight: number) {
    this.material.uniforms.uViewportScale.value = Math.max(360, viewportHeight * 0.92);
    let activeAny = false;

    for (let i = 0; i < this.maxCount; i++) {
      const s = this.slots[i];
      if (!s.active) {
        this.alphaArr[i] = 0;
        continue;
      }

      s.elapsed += dt;
      if (s.elapsed >= s.duration) {
        s.active = false;
        this.alphaArr[i] = 0;
        continue;
      }

      activeAny = true;
      const prog = s.elapsed / s.duration;

      s.vy -= s.gravity * dt;
      if (s.drag < 1) {
        const damp = Math.pow(s.drag, dt * 60);
        s.vx *= damp;
        s.vz *= damp;
      }

      const sway = s.swayAmp > 0 ? Math.sin(s.elapsed * s.swayFreq + i) * s.swayAmp * dt : 0;
      s.x += (s.vx * dt) + sway;
      s.y += s.vy * dt;
      s.z += (s.vz * dt) - sway * 0.7;

      if (s.bounce > 0 && s.y <= s.floorY) {
        s.y = s.floorY;
        if (Math.abs(s.vy) > 0.85) {
          s.vy = Math.abs(s.vy) * s.bounce;
          s.vx *= 0.62;
          s.vz *= 0.62;
        } else {
          s.vy = 0;
          s.vx *= 0.82;
          s.vz *= 0.82;
        }
      }

      const p3 = i * 3;
      this.posArr[p3] = s.x;
      this.posArr[p3 + 1] = s.y;
      this.posArr[p3 + 2] = s.z;

      this.sizeArr[i] = s.startSize + (s.endSize - s.startSize) * prog;
      this.frameArr[i] = s.frame;

      // Cool/shift color from hot emission to deeper elemental tone
      const coolT = Math.min(1, prog * 1.25);
      this.colorArr[p3] = s.hotR + (s.coolR - s.hotR) * coolT;
      this.colorArr[p3 + 1] = s.hotG + (s.coolG - s.hotG) * coolT;
      this.colorArr[p3 + 2] = s.hotB + (s.coolB - s.hotB) * coolT;

      const fade = prog < 0.15 ? prog / 0.15 : prog > 0.65 ? (1 - prog) / 0.35 : 1;
      this.alphaArr[i] = s.baseAlpha * Math.max(0, Math.min(1, fade));
    }

    if (activeAny || this.geometry.attributes.aAlpha.needsUpdate === false) {
      (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
      (this.geometry.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
      (this.geometry.attributes.aFrame as THREE.BufferAttribute).needsUpdate = true;
      (this.geometry.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  public dispose(scene: THREE.Scene) {
    scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}

const _cMain = new THREE.Color();
const _cDeep = new THREE.Color();

/**
 * High-performance deterministic particle engine providing:
 *  - Bright additive sparks & rising embers
 *  - Physical falling slag/cinders/stone/ice chunks with gravity, ground bounce & cooling
 *  - Ambient & combat elemental auras around the Souldoll player, spells, and Boss
 */
export class VfxParticles {
  private scene: THREE.Scene;
  private atlas: THREE.Texture;
  private additivePool: ParticlePool;
  private slagPool: ParticlePool;
  private seedCounter = 1;
  private auraAccumulator = 0;
  private reduceFlashes = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.atlas = createMicroParticleAtlas();
    this.additivePool = new ParticlePool(scene, this.atlas, 380, true);
    this.slagPool = new ParticlePool(scene, this.atlas, 240, false);
  }

  public setReduceFlashes(reduce: boolean) {
    this.reduceFlashes = reduce;
  }

  private getElementColors(element: ElementId, boost = 1.65) {
    const def = ELEMENT_MAP[element];
    _cMain.set(def?.main || '#5fe4d3').multiplyScalar(this.reduceFlashes ? 1.0 : boost);
    _cDeep.set(def?.deep || '#2a1f2d');
    return {
      hotR: _cMain.r,
      hotG: _cMain.g,
      hotB: _cMain.b,
      coolR: _cDeep.r,
      coolG: _cDeep.g,
      coolB: _cDeep.b,
    };
  }

  /** Fast radial burst of glowing sparks & velocity flecks */
  public emitSparkBurst(
    pos: THREE.Vector3,
    element: ElementId,
    count = 16,
    speed = 6.5,
    size = 0.42
  ) {
    const seedBase = this.seedCounter++ * 43;
    const cols = this.getElementColors(element, 1.8);

    for (let i = 0; i < count; i++) {
      const h1 = hash01(seedBase + i * 7 + 1);
      const h2 = hash01(seedBase + i * 11 + 3);
      const h3 = hash01(seedBase + i * 17 + 5);

      const ang = (i / count) * Math.PI * 2 + (h1 - 0.5) * 0.5;
      const spd = speed * (0.45 + h2 * 0.85);
      const slot = this.additivePool.alloc();
      slot.active = true;
      slot.x = pos.x + Math.cos(ang) * 0.15;
      slot.y = pos.y + 0.65 + h3 * 0.35;
      slot.z = pos.z + Math.sin(ang) * 0.15;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = 1.8 + h3 * speed * 0.78;
      slot.vz = Math.sin(ang) * spd;
      slot.gravity = 9.5;
      slot.drag = 0.96;
      slot.floorY = pos.y + 0.06;
      slot.bounce = 0.35;
      slot.swayAmp = 0;
      slot.swayFreq = 0;
      slot.elapsed = 0;
      slot.duration = 0.34 + h2 * 0.28;
      slot.startSize = size * (0.75 + h1 * 0.65);
      slot.endSize = size * 0.15;
      slot.frame = i % 2 === 0 ? 0 : 1;
      slot.hotR = Math.min(2.2, cols.hotR * 1.2 + 0.25);
      slot.hotG = Math.min(2.2, cols.hotG * 1.2 + 0.25);
      slot.hotB = Math.min(2.2, cols.hotB * 1.2 + 0.25);
      slot.coolR = cols.hotR * 0.85;
      slot.coolG = cols.hotG * 0.85;
      slot.coolB = cols.hotB * 0.85;
      slot.baseAlpha = this.reduceFlashes ? 0.65 : 0.96;
    }
  }

  /** Directional cone of sparks for melee needle slashes */
  public emitDirectionalSparks(
    pos: THREE.Vector3,
    yaw: number,
    element: ElementId,
    count = 14,
    speed = 6.2,
    size = 0.38
  ) {
    const seedBase = this.seedCounter++ * 37;
    const cols = this.getElementColors(element, 1.75);

    for (let i = 0; i < count; i++) {
      const h1 = hash01(seedBase + i * 5 + 2);
      const h2 = hash01(seedBase + i * 13 + 4);
      const h3 = hash01(seedBase + i * 19 + 6);

      const spread = (h1 - 0.5) * 1.65;
      const ang = yaw + spread;
      const spd = speed * (0.55 + h2 * 0.8);

      const slot = this.additivePool.alloc();
      slot.active = true;
      slot.x = pos.x + Math.sin(yaw) * 0.55;
      slot.y = pos.y + 0.92 + (h3 - 0.5) * 0.35;
      slot.z = pos.z + Math.cos(yaw) * 0.55;
      slot.vx = Math.sin(ang) * spd;
      slot.vy = 0.8 + h3 * 3.2;
      slot.vz = Math.cos(ang) * spd;
      slot.gravity = 11.0;
      slot.drag = 0.95;
      slot.floorY = pos.y + 0.06;
      slot.bounce = 0.3;
      slot.swayAmp = 0;
      slot.swayFreq = 0;
      slot.elapsed = 0;
      slot.duration = 0.28 + h2 * 0.22;
      slot.startSize = size * (0.7 + h1 * 0.6);
      slot.endSize = size * 0.12;
      slot.frame = i % 3 === 0 ? 0 : 1;
      slot.hotR = Math.min(2.1, cols.hotR + 0.35);
      slot.hotG = Math.min(2.1, cols.hotG + 0.35);
      slot.hotB = Math.min(2.1, cols.hotB + 0.35);
      slot.coolR = cols.hotR * 0.8;
      slot.coolG = cols.hotG * 0.8;
      slot.coolB = cols.hotB * 0.8;
      slot.baseAlpha = this.reduceFlashes ? 0.65 : 0.95;
    }
  }

  /**
   * Physical falling slag / cinders / shattered fragments ("escoria que cae"):
   * arcs upward on blast, falls rapidly under gravity, bounces/skitters on the floor,
   * cools from glowing elemental hot to dark charred cinder, and lingers before fading.
   */
  public emitFallingSlag(
    pos: THREE.Vector3,
    element: ElementId,
    count = 16,
    speed = 5.4,
    size = 0.42
  ) {
    const seedBase = this.seedCounter++ * 53;
    const cols = this.getElementColors(element, 1.25);

    for (let i = 0; i < count; i++) {
      const h1 = hash01(seedBase + i * 7 + 1);
      const h2 = hash01(seedBase + i * 13 + 5);
      const h3 = hash01(seedBase + i * 23 + 9);

      const ang = (i / count) * Math.PI * 2 + (h1 - 0.5) * 0.55;
      const spd = speed * (0.35 + h2 * 0.85);

      const slot = this.slagPool.alloc();
      slot.active = true;
      slot.x = pos.x + Math.cos(ang) * (0.2 + h1 * 0.35);
      slot.y = pos.y + 0.75 + h3 * 0.9;
      slot.z = pos.z + Math.sin(ang) * (0.2 + h1 * 0.35);
      slot.vx = Math.cos(ang) * spd;
      slot.vy = 3.2 + h3 * 6.2;
      slot.vz = Math.sin(ang) * spd;
      slot.gravity = 19.5;
      slot.drag = 0.985;
      slot.floorY = pos.y + 0.08;
      slot.bounce = 0.38;
      slot.swayAmp = 0;
      slot.swayFreq = 0;
      slot.elapsed = 0;
      slot.duration = 0.85 + h2 * 0.55;
      slot.startSize = size * (0.75 + h1 * 0.65);
      slot.endSize = size * 0.48;
      slot.frame = 2; // chunky jagged slag fragment
      slot.hotR = Math.min(1.4, cols.hotR * 0.95);
      slot.hotG = Math.min(1.4, cols.hotG * 0.95);
      slot.hotB = Math.min(1.4, cols.hotB * 0.95);
      // Cool down to dark charred slag / ash tone
      slot.coolR = Math.max(0.08, cols.coolR * 0.45);
      slot.coolG = Math.max(0.07, cols.coolG * 0.45);
      slot.coolB = Math.max(0.09, cols.coolB * 0.45);
      slot.baseAlpha = 0.94;
    }
  }

  /** Buoyant rising embers / spores / wisps inside an area or explosion column */
  public emitRisingEmbers(
    pos: THREE.Vector3,
    element: ElementId,
    radius = 1.6,
    count = 12,
    riseSpeed = 2.6,
    size = 0.34
  ) {
    const seedBase = this.seedCounter++ * 61;
    const cols = this.getElementColors(element, 1.55);

    for (let i = 0; i < count; i++) {
      const h1 = hash01(seedBase + i * 9 + 1);
      const h2 = hash01(seedBase + i * 15 + 3);
      const h3 = hash01(seedBase + i * 21 + 7);

      const ang = h1 * Math.PI * 2;
      const r = Math.sqrt(h2) * radius;

      const slot = this.additivePool.alloc();
      slot.active = true;
      slot.x = pos.x + Math.cos(ang) * r;
      slot.y = pos.y + 0.25 + h3 * 0.6;
      slot.z = pos.z + Math.sin(ang) * r;
      slot.vx = Math.cos(ang) * 0.45;
      slot.vy = riseSpeed * (0.65 + h3 * 0.75);
      slot.vz = Math.sin(ang) * 0.45;
      slot.gravity = -0.5; // gentle upward buoyancy
      slot.drag = 0.98;
      slot.floorY = pos.y + 0.05;
      slot.bounce = 0;
      slot.swayAmp = 0.85;
      slot.swayFreq = 4.2 + h1 * 3.0;
      slot.elapsed = 0;
      slot.duration = 0.75 + h2 * 0.65;
      slot.startSize = size * (0.7 + h1 * 0.55);
      slot.endSize = size * 0.14;
      slot.frame = i % 2 === 0 ? 3 : 0;
      slot.hotR = cols.hotR;
      slot.hotG = cols.hotG;
      slot.hotB = cols.hotB;
      slot.coolR = cols.hotR * 0.55;
      slot.coolG = cols.hotG * 0.55;
      slot.coolB = cols.hotB * 0.55;
      slot.baseAlpha = this.reduceFlashes ? 0.55 : 0.88;
    }
  }

  /**
   * Continuous elemental aura orbiting & rising around the player (or boss/sanctuary).
   * Element-aware: Escarcha/Piedra shed heavier crystals/pebbles, Brasa/Vela rise warmly, etc.
   */
  public emitActorAuraStep(
    pos: THREE.Vector3,
    element: ElementId,
    dt: number,
    intensityScale = 1.0
  ) {
    this.auraAccumulator += dt * (11 * intensityScale);
    if (this.auraAccumulator < 1) return;

    const toSpawn = Math.min(3, Math.floor(this.auraAccumulator));
    this.auraAccumulator -= toSpawn;
    const cols = this.getElementColors(element, 1.45);
    const seedBase = this.seedCounter++ * 29;

    const falls = element === 'escarcha' || element === 'piedra' || element === 'marea';

    for (let i = 0; i < toSpawn; i++) {
      const h1 = hash01(seedBase + i * 7 + 1);
      const h2 = hash01(seedBase + i * 13 + 3);
      const h3 = hash01(seedBase + i * 19 + 5);

      const ang = h1 * Math.PI * 2;
      const orbitR = 0.48 + h2 * 0.45;
      const startY = pos.y + (falls ? 1.15 + h3 * 0.85 : 0.22 + h3 * 0.75);

      const slot = this.additivePool.alloc();
      slot.active = true;
      slot.x = pos.x + Math.cos(ang) * orbitR;
      slot.y = startY;
      slot.z = pos.z + Math.sin(ang) * orbitR;
      slot.vx = -Math.sin(ang) * 0.65;
      slot.vy = falls ? -(0.6 + h3 * 0.9) : 0.85 + h3 * 1.15;
      slot.vz = Math.cos(ang) * 0.65;
      slot.gravity = falls ? 2.2 : 0;
      slot.drag = 0.985;
      slot.floorY = pos.y + 0.06;
      slot.bounce = falls ? 0.2 : 0;
      slot.swayAmp = 0.45;
      slot.swayFreq = 5.0;
      slot.elapsed = 0;
      slot.duration = 0.65 + h2 * 0.45;
      slot.startSize = (0.24 + h1 * 0.16) * Math.max(0.85, intensityScale * 0.85);
      slot.endSize = 0.08;
      slot.frame = i % 2 === 0 ? 3 : 0;
      slot.hotR = cols.hotR;
      slot.hotG = cols.hotG;
      slot.hotB = cols.hotB;
      slot.coolR = cols.hotR * 0.6;
      slot.coolG = cols.hotG * 0.6;
      slot.coolB = cols.hotB * 0.6;
      slot.baseAlpha = this.reduceFlashes ? 0.42 : 0.78;
    }
  }

  public update(dt: number, viewportHeight = 720) {
    this.additivePool.update(dt, viewportHeight);
    this.slagPool.update(dt, viewportHeight);
  }

  public dispose() {
    this.additivePool.dispose(this.scene);
    this.slagPool.dispose(this.scene);
    this.atlas.dispose();
  }
}
