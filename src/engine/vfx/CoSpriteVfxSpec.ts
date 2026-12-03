/**
 * CoSprite-style deterministic layered pixel-art VFX specification & RGBA compiler.
 *
 * Mirrors CoSprite's structured sprite document workflow (layers, frames, fps, palettes)
 * in pure TypeScript with zero Math.random() and zero DOM dependencies so both:
 *   1. scripts/generate-vfx-sprites.ts compiles real .png files to public/assets/vfx/
 *   2. Runtime VfxManager synthesizes identical immediate fallback DataTextures
 *      prior to async .webp/.png load (or in headless test environments).
 */

export type VfxSpriteId =
  | 'vfx_projectile_orb'
  | 'vfx_impact_burst'
  | 'vfx_heal_aura'
  | 'vfx_aoe_shockwave'
  | 'vfx_needle_slash'
  | 'vfx_brasa_orbe'
  | 'vfx_vela_luz'
  | 'vfx_tormenta_pulso'
  | 'vfx_marea_oleaje'
  | 'vfx_raiz_esporas'
  | 'vfx_escarcha_cristal'
  | 'vfx_piedra_monolito'
  | 'vfx_sombra_cuervo'
  | 'vfx_hilo_corte'
  | 'vfx_explosion_core'
  | 'vfx_blast_ring'
  | 'vfx_area_sigil'
  | 'vfx_pillar_eruption';

export interface CoSpriteVfxDoc {
  id: VfxSpriteId;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  fps: number;
  loop: boolean;
  layers: string[];
  description: string;
}

export const VFX_DOCS: Record<VfxSpriteId, CoSpriteVfxDoc> = {
  vfx_projectile_orb: {
    id: 'vfx_projectile_orb',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 14,
    loop: true,
    layers: ['outer_aura', 'core_orb', 'orbit_sparks'],
    description: 'Swirling arcane elemental orb projectile with orbiting pixel sparks.',
  },
  vfx_impact_burst: {
    id: 'vfx_impact_burst',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 18,
    loop: false,
    layers: ['flash_core', 'shock_ring', 'shard_sparks'],
    description: 'High-contrast pixel-art starburst and dispersing elemental shards on hit.',
  },
  vfx_heal_aura: {
    id: 'vfx_heal_aura',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 10,
    loop: false,
    layers: ['base_halo', 'rising_helix', 'candle_glints'],
    description: 'Ascending restorative light wisps, base seal halo, and cross sparkles.',
  },
  vfx_aoe_shockwave: {
    id: 'vfx_aoe_shockwave',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 14,
    loop: false,
    layers: ['outer_ring', 'arcane_runes', 'radial_rays'],
    description: 'Expanding concentric magic circle with cardinal runes and shockwave rays.',
  },
  vfx_needle_slash: {
    id: 'vfx_needle_slash',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 22,
    loop: false,
    layers: ['crescent_arc', 'edge_gleam', 'stitch_sparks'],
    description: 'Sweeping Key-Needle crescent blade arc with luminous thread stitch sparks.',
  },
  vfx_brasa_orbe: {
    id: 'vfx_brasa_orbe',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 16,
    loop: true,
    layers: ['flame_crown', 'ember_core', 'rising_cinders'],
    description: 'Orbe Ígneo (Brasa): blazing flame tongues with white-hot ember core and cinders.',
  },
  vfx_vela_luz: {
    id: 'vfx_vela_luz',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 10,
    loop: false,
    layers: ['lantern_seal', 'candle_flame', 'wax_sparkles'],
    description: 'Luz de Vela (Vela): sanctuary sigil, central teardrop flame, and rising sparkles.',
  },
  vfx_tormenta_pulso: {
    id: 'vfx_tormenta_pulso',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 16,
    loop: false,
    layers: ['bell_wave', 'zigzag_bolts', 'arc_sparks'],
    description: 'Pulso de Tormenta (Tormenta): crackling electric shockwave ring with branching lightning bolts.',
  },
  vfx_marea_oleaje: {
    id: 'vfx_marea_oleaje',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 14,
    loop: true,
    layers: ['tidal_vortex', 'water_crest', 'foam_droplets'],
    description: 'Gotina de Marea (Marea): swirling tidal spiral crest with orbiting water droplets.',
  },
  vfx_raiz_esporas: {
    id: 'vfx_raiz_esporas',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 12,
    loop: true,
    layers: ['leaf_whirl', 'seed_heart', 'floating_spores'],
    description: 'Espora de Raíz (Raíz): spinning 3-leaf botanical pod releasing luminous moss spores.',
  },
  vfx_escarcha_cristal: {
    id: 'vfx_escarcha_cristal',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 14,
    loop: true,
    layers: ['hex_crystal', 'frost_chevrons', 'ice_glints'],
    description: 'Aguja de Escarcha (Escarcha): rotating 6-point ice crystal star with sharp frost barbs.',
  },
  vfx_piedra_monolito: {
    id: 'vfx_piedra_monolito',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 13,
    loop: false,
    layers: ['seismic_octagon', 'monolith_shards', 'gravel_dust'],
    description: 'Golpe de Piedra (Piedra): heavy seismic fracture ring with shattering monolith shards.',
  },
  vfx_sombra_cuervo: {
    id: 'vfx_sombra_cuervo',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 15,
    loop: true,
    layers: ['wing_shadow', 'triple_talon', 'feather_wisps'],
    description: 'Garra de Sombra (Sombra): spectral triple crow-claw arc with drifting shadow feathers.',
  },
  vfx_hilo_corte: {
    id: 'vfx_hilo_corte',
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    fps: 16,
    loop: true,
    layers: ['destiny_thread', 'cross_stitch', 'needle_gleam'],
    description: 'Puntada de Hilo (Hilo): rotating sewing cross-stitch, needle lance, and silk loop.',
  },
  vfx_explosion_core: {
    id: 'vfx_explosion_core',
    frameWidth: 48,
    frameHeight: 48,
    frameCount: 6,
    fps: 18,
    loop: false,
    layers: ['ignition_flash', 'fireball_crown', 'blast_spikes', 'ember_chunks'],
    description: 'Multi-stage pixel-art detonation core: flash star, billowing fireball dome, hollow shock ring, and dispersing embers.',
  },
  vfx_blast_ring: {
    id: 'vfx_blast_ring',
    frameWidth: 48,
    frameHeight: 48,
    frameCount: 6,
    fps: 16,
    loop: false,
    layers: ['outer_wave', 'inner_shock', 'fracture_rays'],
    description: 'Expanding horizontal shockwave ring with double wave front, cardinal arrowheads, and radial fracture spikes.',
  },
  vfx_area_sigil: {
    id: 'vfx_area_sigil',
    frameWidth: 48,
    frameHeight: 48,
    frameCount: 6,
    fps: 8,
    loop: true,
    layers: ['outer_seal', 'octagram_star', 'orbit_nodes'],
    description: 'Persistent arcane area field sigil with rotating rune circle, 8-point compass star, and cardinal diamond nodes.',
  },
  vfx_pillar_eruption: {
    id: 'vfx_pillar_eruption',
    frameWidth: 32,
    frameHeight: 64,
    frameCount: 6,
    fps: 15,
    loop: false,
    layers: ['ground_flare', 'rising_column', 'ascending_rings', 'crown_sparks'],
    description: 'Tall vertical 1:2 elemental geyser eruption column with base flare, ascending shock rings, and apex sparks.',
  },
};

export interface CompiledRgbaSheet {
  width: number;
  height: number;
  data: Uint8Array;
}

type Rgba = [number, number, number, number];

class FrameRgbaCanvas {
  public readonly w: number;
  public readonly h: number;
  public readonly buf: Uint8Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 4);
  }

  public blend(x: number, y: number, rgba: Rgba) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = (iy * this.w + ix) * 4;
    const srcA = rgba[3] / 255;
    if (srcA <= 0) return;

    const dstA = this.buf[idx + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;

    this.buf[idx] = Math.min(255, Math.round((rgba[0] * srcA + this.buf[idx] * dstA * (1 - srcA)) / outA));
    this.buf[idx + 1] = Math.min(255, Math.round((rgba[1] * srcA + this.buf[idx + 1] * dstA * (1 - srcA)) / outA));
    this.buf[idx + 2] = Math.min(255, Math.round((rgba[2] * srcA + this.buf[idx + 2] * dstA * (1 - srcA)) / outA));
    this.buf[idx + 3] = Math.min(255, Math.round(outA * 255));
  }

  public setMax(x: number, y: number, rgba: Rgba) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = (iy * this.w + ix) * 4;
    if (rgba[3] >= this.buf[idx + 3]) {
      this.buf[idx] = rgba[0];
      this.buf[idx + 1] = rgba[1];
      this.buf[idx + 2] = rgba[2];
      this.buf[idx + 3] = rgba[3];
    }
  }

  public drawLine(x0: number, y0: number, x1: number, y1: number, rgba: Rgba, thick = false) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      this.setMax(px, py, rgba);
      if (thick) {
        this.blend(px + 1, py, [rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * 0.65)]);
        this.blend(px, py + 1, [rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * 0.65)]);
      }
    }
  }

  public drawStar(cx: number, cy: number, radius: number, rgba: Rgba) {
    this.setMax(cx, cy, rgba);
    for (let i = 1; i <= radius; i++) {
      const a = Math.max(80, Math.round(rgba[3] * (1 - i / (radius + 1))));
      const c: Rgba = [rgba[0], rgba[1], rgba[2], a];
      this.setMax(cx + i, cy, c);
      this.setMax(cx - i, cy, c);
      this.setMax(cx, cy + i, c);
      this.setMax(cx, cy - i, c);
    }
  }
}

const C_WHITE: Rgba = [255, 255, 255, 255];
const C_BRIGHT: Rgba = [245, 245, 255, 245];
const C_MID: Rgba = [210, 215, 235, 215];
const C_GLOW: Rgba = [175, 185, 220, 145];
const C_FAINT: Rgba = [150, 165, 205, 85];

function renderProjectileFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const t = (frame / total) * Math.PI * 2;
  const pulse = Math.sin(t) * 0.8;

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const lobe = Math.sin(angle * 4 - t) * 1.15;
      if (d <= 8.5 + pulse + lobe && d > 5.0) {
        fb.blend(x, y, d > 7.4 ? C_FAINT : C_GLOW);
      } else if (d <= 5.0 && d > 3.2) {
        fb.blend(x, y, C_MID);
      } else if (d <= 3.2 && d > 1.8) {
        fb.setMax(x, y, C_BRIGHT);
      } else if (d <= 1.8) {
        fb.setMax(x, y, C_WHITE);
      }
    }
  }

  for (let k = 0; k < 4; k++) {
    const a = t * 0.5 + (k * Math.PI) / 2;
    for (let r = 4; r <= 8; r++) {
      fb.setMax(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r <= 5 ? C_WHITE : C_BRIGHT);
    }
  }

  for (let s = 0; s < 3; s++) {
    const a = -t + (s * Math.PI * 2) / 3;
    const rad = 10.5 + Math.sin(t + s) * 1.2;
    const sx = cx + Math.cos(a) * rad;
    const sy = cy + Math.sin(a) * rad;
    fb.setMax(sx, sy, C_WHITE);
    fb.blend(sx - Math.cos(a), sy - Math.sin(a), C_MID);
  }
}

function renderImpactBurstFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const cy = 15.5;
  const p = frame / 5;

  if (frame <= 2) {
    const coreR = frame === 0 ? 5.2 : frame === 1 ? 4.0 : 2.2;
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= coreR) {
          fb.setMax(x, y, d <= coreR * 0.65 ? C_WHITE : C_BRIGHT);
        }
      }
    }
  }

  const ringR = 4.2 + p * 9.5;
  const ringThick = Math.max(0.9, 2.2 - p * 1.2);
  const ringColor: Rgba = frame <= 1 ? C_WHITE : frame <= 3 ? C_MID : C_FAINT;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (Math.abs(d - ringR) <= ringThick) {
        const angle = Math.atan2(y - cy, x - cx);
        if (frame >= 3 && Math.sin(angle * 6 + frame) < -0.15) continue;
        fb.blend(x, y, ringColor);
      }
    }
  }

  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + (k % 2 === 0 ? 0.1 : -0.1);
    const startR = 3 + p * 8.5;
    const len = Math.max(1, 5 - frame);
    for (let r = 0; r < len; r++) {
      const dist = startR + r;
      const alpha = Math.max(70, Math.round(255 * (1 - p * 0.72)));
      fb.setMax(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, [255, 255, 255, alpha]);
    }
  }
}

function renderHealAuraFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const p = frame / 5;

  if (frame <= 3) {
    const haloA = Math.round(210 * (1 - frame / 4));
    const rx = 10 + frame * 1.1;
    const ry = 3.2;
    for (let x = 2; x < 30; x++) {
      for (let y = 21; y < 31; y++) {
        const d = Math.hypot((x - cx) / rx, (y - 26) / ry);
        if (Math.abs(d - 1) <= 0.25) {
          fb.blend(x, y, [245, 245, 255, haloA]);
        }
      }
    }
  }

  for (let strand = 0; strand < 2; strand++) {
    const phase = strand * Math.PI + p * Math.PI * 1.5;
    for (let step = 0; step < 12; step++) {
      const y = 27 - frame * 2.5 - step * 1.1;
      if (y < 2 || y > 29) continue;
      const x = cx + Math.sin(phase + step * 0.45) * (7.5 - step * 0.2);
      const fade = Math.max(70, Math.round(240 * (1 - p * 0.45) * (1 - step / 15)));
      fb.blend(x, y, [255, 255, 255, fade]);
      fb.blend(x + (strand === 0 ? 1 : -1), y, [215, 225, 245, Math.round(fade * 0.7)]);
    }
  }

  const glints: Array<[number, number, number]> = [
    [9, 24 - frame * 3, 2],
    [22, 22 - frame * 3, 2],
    [15, 20 - frame * 3, 3],
    [12, 16 - frame * 2, 1],
    [20, 15 - frame * 2, 1],
  ];
  for (const [gx, gy, size] of glints) {
    if (gy < 2 || gy > 29) continue;
    const a = Math.max(60, Math.round(255 * (1 - p * 0.55)));
    fb.drawStar(gx, gy, size, [255, 255, 255, a]);
  }
}

function renderShockwaveFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const cy = 15.5;
  const p = frame / 5;
  const outerR = 4.5 + p * 10.5;
  const innerR = Math.max(0, outerR - (3.2 - p * 1.4));

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= outerR && d >= innerR) {
        const edge = Math.abs(d - outerR) < 0.85;
        const alpha = Math.max(70, Math.round((edge ? 255 : 175) * (1 - p * 0.55)));
        fb.blend(x, y, [255, 255, 255, alpha]);
      }
    }
  }

  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + p * 0.45;
    const rx = cx + Math.cos(a) * outerR;
    const ry = cy + Math.sin(a) * outerR;
    const alpha = Math.max(85, Math.round(255 * (1 - p * 0.5)));
    fb.setMax(rx, ry, [255, 255, 255, alpha]);
    if (k % 2 === 0 && frame <= 4) {
      fb.drawStar(rx, ry, 1, [245, 245, 255, alpha]);
    }
  }

  if (frame <= 2) {
    fb.drawStar(cx, cy, 4 - frame, [255, 255, 255, 230 - frame * 60]);
  }
}

function renderNeedleSlashFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 14;
  const cy = 16;
  const p = frame / 5;
  const sweepHead = -1.7 + p * 3.1;
  const sweepTail = sweepHead - (1.85 - p * 0.5);

  for (let y = 1; y < 31; y++) {
    for (let x = 1; x < 31; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d < 7.2 || d > 14.5) continue;

      const angle = Math.atan2(dy, dx);
      if (angle >= sweepTail && angle <= sweepHead) {
        const arcProgress = (angle - sweepTail) / Math.max(0.01, sweepHead - sweepTail);
        const targetR = 11.2 + Math.sin(arcProgress * Math.PI) * 1.4;
        const thickness = 0.65 + arcProgress * 2.1 * (1 - p * 0.45);
        if (Math.abs(d - targetR) <= thickness) {
          const isOuterEdge = d >= targetR + thickness * 0.25 || arcProgress > 0.78;
          const fade = 1 - p * 0.55;
          const alpha = Math.max(60, Math.round((isOuterEdge ? 255 : 195) * fade * (0.35 + arcProgress * 0.65)));
          fb.setMax(x, y, isOuterEdge ? [255, 255, 255, alpha] : [215, 220, 245, alpha]);
        }
      }
    }
  }

  const stitchCount = frame <= 4 ? 3 : 2;
  for (let s = 0; s < stitchCount; s++) {
    const a = sweepTail + 0.35 + s * 0.55;
    const sr = 10.5 + (s % 2 === 0 ? 1.5 : -1.2);
    const sx = cx + Math.cos(a) * sr;
    const sy = cy + Math.sin(a) * sr;
    const aVal = Math.max(70, Math.round(240 * (1 - p * 0.55)));
    fb.setMax(sx, sy, [255, 255, 255, aVal]);
    fb.blend(sx - 1, sy - 1, [220, 225, 255, Math.round(aVal * 0.7)]);
    fb.blend(sx + 1, sy + 1, [220, 225, 255, Math.round(aVal * 0.7)]);
  }
}

// --- 9 BESPOKE SPELL VFX SPRITE RENDERERS ---

/** 1. Orbe Ígneo (Brasa): roaring flame orb with upward licking fire tongues & rising cinders */
function renderBrasaOrbeFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 17.5;
  const t = (frame / total) * Math.PI * 2;

  for (let y = 2; y < 30; y++) {
    for (let x = 2; x < 30; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const flameWobble = Math.sin(y * 0.55 + t * 2) * (dy < 0 ? 1.3 : 0.4);
      const stretchedDy = dy < 0 ? dy * 0.68 : dy * 1.05;
      const d = Math.hypot(dx + flameWobble * 0.55, stretchedDy);
      const tongue = Math.sin(Math.atan2(dy, dx) * 3 - t) * 1.4;

      if (d <= 8.8 + tongue && d > 5.4) {
        fb.blend(x, y, [220, 195, 190, 145]);
      } else if (d <= 5.4 && d > 3.1) {
        fb.blend(x, y, [255, 232, 220, 230]);
      } else if (d <= 3.1) {
        fb.setMax(x, y, C_WHITE);
      }
    }
  }

  // Flickering twin flame tips & rising embers
  for (let k = 0; k < 4; k++) {
    const phase = (frame + k * 1.5) % total;
    const ey = 22 - phase * 3.1;
    const ex = cx + Math.sin(t + k * 1.8) * (4.5 + k);
    if (ey >= 2) {
      fb.setMax(ex, ey, C_WHITE);
      fb.blend(ex, ey + 1, C_MID);
    }
  }
}

/** 2. Luz de Vela (Vela): glowing sanctuary floor ring, central candle flame, and warm sparkles */
function renderVelaLuzFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const p = frame / 5;

  // Base sacred ring
  const rx = 9.5 + p * 3.5;
  const ry = 3.3;
  const ringA = Math.round(230 * (1 - p * 0.65));
  for (let x = 2; x < 30; x++) {
    for (let y = 21; y < 31; y++) {
      const d = Math.hypot((x - cx) / rx, (y - 26) / ry);
      if (Math.abs(d - 1) <= 0.28) {
        fb.blend(x, y, [255, 248, 220, ringA]);
      }
    }
  }

  // Central teardrop candle flame rising slightly
  const flameY = 17 - Math.round(p * 4);
  for (let dy = -6; dy <= 4; dy++) {
    const halfW = dy < 0 ? Math.max(0.5, (6 + dy) * 0.55) : Math.max(0.5, (4 - dy) * 0.85);
    for (let dx = -4; dx <= 4; dx++) {
      if (Math.abs(dx) <= halfW) {
        const sway = dy < -1 ? Math.sin(frame * 1.3) * 0.7 : 0;
        const distNorm = Math.hypot(dx, dy * 0.7) / 4.5;
        const alpha = Math.max(60, Math.round((1 - p * 0.45) * (distNorm < 0.45 ? 255 : 205)));
        fb.setMax(cx + dx + sway, flameY + dy, [255, 255, 240, alpha]);
      }
    }
  }

  // Blooming golden cross glints
  const stars: Array<[number, number, number]> = [
    [8, 20 - frame * 2, 2],
    [23, 19 - frame * 2, 2],
    [15, 9 - frame, 2],
    [11, 13 - frame * 2, 1],
    [20, 12 - frame * 2, 1],
  ];
  for (const [sx, sy, rad] of stars) {
    if (sy >= 2 && sy <= 28) {
      fb.drawStar(sx, sy, rad, [255, 255, 235, Math.round(255 * (1 - p * 0.5))]);
    }
  }
}

/** 3. Pulso de Tormenta (Tormenta): jagged electric shockwave ring + 8 crackling lightning bolts */
function renderTormentaPulsoFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const cy = 15.5;
  const p = frame / 5;
  const ringR = 5.0 + p * 9.5;
  const alpha = Math.max(80, Math.round(255 * (1 - p * 0.45)));

  // Jagged electrified shock ring
  const segs = 24;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const j0 = Math.sin(i * 3.7 + frame * 2.3) * 1.4;
    const j1 = Math.sin((i + 1) * 3.7 + frame * 2.3) * 1.4;
    fb.drawLine(
      cx + Math.cos(a0) * (ringR + j0),
      cy + Math.sin(a0) * (ringR + j0),
      cx + Math.cos(a1) * (ringR + j1),
      cy + Math.sin(a1) * (ringR + j1),
      [255, 255, 255, alpha],
      frame <= 2
    );
  }

  // 8 Crooked branching lightning bolts
  for (let k = 0; k < 8; k++) {
    const baseA = (k * Math.PI) / 4 + p * 0.25;
    const r0 = 2.5 + p * 3;
    const rMid = r0 + 4.2;
    const rEnd = Math.min(14.5, r0 + 8.5);
    const zig = ((k + frame) % 2 === 0 ? 1 : -1) * 0.24;
    const x0 = cx + Math.cos(baseA) * r0;
    const y0 = cy + Math.sin(baseA) * r0;
    const xm = cx + Math.cos(baseA + zig) * rMid;
    const ym = cy + Math.sin(baseA + zig) * rMid;
    const x1 = cx + Math.cos(baseA - zig * 0.5) * rEnd;
    const y1 = cy + Math.sin(baseA - zig * 0.5) * rEnd;

    fb.drawLine(x0, y0, xm, ym, [255, 255, 255, alpha], false);
    fb.drawLine(xm, ym, x1, y1, [230, 235, 255, Math.round(alpha * 0.85)], false);
  }

  if (frame <= 1) {
    fb.drawStar(cx, cy, 4, C_WHITE);
  }
}

/** 4. Gotina de Marea (Marea): swirling tidal wave vortex & orbiting sea foam droplets */
function renderMareaOleajeFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const t = (frame / total) * Math.PI * 2;

  // Twin spiral tidal arms
  for (let arm = 0; arm < 2; arm++) {
    const baseA = t + arm * Math.PI;
    for (let step = 0; step < 18; step++) {
      const r = 1.2 + step * 0.55;
      const a = baseA + step * 0.26;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      const c: Rgba = step < 6 ? C_WHITE : step < 12 ? C_BRIGHT : C_MID;
      fb.setMax(px, py, c);
      fb.blend(px + Math.cos(a + 1.5), py + Math.sin(a + 1.5), C_GLOW);
    }
  }

  // Droplet core
  for (let y = 12; y <= 19; y++) {
    for (let x = 12; x <= 19; x++) {
      if (Math.hypot(x - cx, y - cy) <= 2.6) {
        fb.setMax(x, y, C_WHITE);
      }
    }
  }

  // 4 Orbiting foam bubbles
  for (let b = 0; b < 4; b++) {
    const ba = t + (b * Math.PI) / 2 + 0.5;
    const br = 11.2 + Math.sin(t * 2 + b) * 1.1;
    const bx = cx + Math.cos(ba) * br;
    const by = cy + Math.sin(ba) * br;
    fb.setMax(bx, by, C_WHITE);
    fb.blend(bx + 1, by, C_GLOW);
  }
}

/** 5. Espora de Raíz (Raíz): spinning 3-leaf botanical pod + glowing drifting moss spores */
function renderRaizEsporasFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const t = (frame / total) * Math.PI * 2;

  // 3 Leaf-blade petals rotating clockwise
  for (let y = 3; y < 29; y++) {
    for (let x = 3; x < 29; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= 2.3) {
        fb.setMax(x, y, C_WHITE);
        continue;
      }
      const a = Math.atan2(dy, dx);
      const petal = Math.cos((a - t) * 3 - d * 0.18);
      if (d <= 9.5 && petal > 0.35) {
        fb.setMax(x, y, petal > 0.72 ? C_BRIGHT : C_MID);
      }
    }
  }

  // 5 Glowing moss spores drifting outward/orbiting
  for (let s = 0; s < 5; s++) {
    const a = -t * 0.7 + (s * Math.PI * 2) / 5;
    const dist = 10.5 + ((frame + s) % 3) * 1.2;
    const sx = cx + Math.cos(a) * dist;
    const sy = cy + Math.sin(a) * dist;
    fb.drawStar(sx, sy, s % 2 === 0 ? 1 : 0, C_WHITE);
  }
}

/** 6. Aguja de Escarcha (Escarcha): sharp 6-point rotating ice crystal snowflake & frost shards */
function renderEscarchaCristalFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const rot = (frame / total) * (Math.PI / 3); // 60° symmetry seamless loop

  // 6 Main crystalline spikes + chevron barbs
  for (let k = 0; k < 6; k++) {
    const a = rot + (k * Math.PI) / 3;
    const ex = cx + Math.cos(a) * 12;
    const ey = cy + Math.sin(a) * 12;
    fb.drawLine(cx, cy, ex, ey, C_WHITE, false);

    // Chevron barbs at r = 7.5
    const mx = cx + Math.cos(a) * 7.5;
    const my = cy + Math.sin(a) * 7.5;
    for (const side of [-1, 1]) {
      const ba = a + side * 0.7;
      fb.drawLine(mx, my, mx + Math.cos(ba) * 3.6, my + Math.sin(ba) * 3.6, C_BRIGHT, false);
    }
  }

  // Hexagonal frost core
  for (let y = 12; y <= 19; y++) {
    for (let x = 12; x <= 19; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= 2.8) fb.setMax(x, y, C_WHITE);
      else if (d <= 4.3) fb.blend(x, y, C_GLOW);
    }
  }
}

/** 7. Golpe de Piedra (Piedra): octagonal seismic ring + erupting monolith shards & dust */
function renderPiedraMonolitoFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const cy = 15.5;
  const p = frame / 5;
  const r = 5.0 + p * 9.5;
  const alpha = Math.max(75, Math.round(255 * (1 - p * 0.5)));

  // Heavy angular octagonal shock ring
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2 + 0.2;
    const a1 = ((i + 1) / sides) * Math.PI * 2 + 0.2;
    fb.drawLine(
      cx + Math.cos(a0) * r,
      cy + Math.sin(a0) * r,
      cx + Math.cos(a1) * r,
      cy + Math.sin(a1) * r,
      [255, 250, 240, alpha],
      true
    );
  }

  // 6 Jagged stone monolith blocks flying radially outward
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.3;
    const dist = 3.2 + p * 9.2;
    const bx = cx + Math.cos(a) * dist;
    const by = cy + Math.sin(a) * dist;
    const sz = frame <= 3 ? 2 : 1;
    for (let dy = -sz; dy <= sz; dy++) {
      for (let dx = -sz; dx <= sz; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= sz + 1) {
          fb.setMax(bx + dx, by + dy, dx <= 0 && dy <= 0 ? [255, 255, 255, alpha] : [205, 195, 185, alpha]);
        }
      }
    }
  }

  // Center impact cross-crack
  if (frame <= 3) {
    fb.drawStar(cx, cy, 4 - frame, [255, 255, 255, 240 - frame * 55]);
  }
}

/** 8. Garra de Sombra (Sombra): sweeping triple crow-claw arc + fluttering shadow feathers */
function renderSombraCuervoFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const t = (frame / total) * Math.PI * 2;

  // 3 Parallel curved talon arcs rotating energetically
  for (let talon = -1; talon <= 1; talon++) {
    const rad = 7.5 + talon * 2.8;
    const startA = t - 0.9 + talon * 0.15;
    const endA = t + 0.9 + talon * 0.15;
    for (let s = 0; s <= 14; s++) {
      const u = s / 14;
      const a = startA + (endA - startA) * u;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      const edgeAlpha = Math.round(255 * Math.sin(u * Math.PI));
      fb.setMax(px, py, [255, 255, 255, Math.max(90, edgeAlpha)]);
      fb.blend(px - Math.cos(a), py - Math.sin(a), [190, 180, 215, Math.round(edgeAlpha * 0.7)]);
    }
  }

  // Glowing spectral crow-eye core + 3 trailing feather flecks
  fb.drawStar(cx, cy, 2, C_WHITE);
  for (let f = 0; f < 3; f++) {
    const fa = t + Math.PI + (f - 1) * 0.45;
    const fx = cx + Math.cos(fa) * (8.5 + f * 1.4);
    const fy = cy + Math.sin(fa) * (8.5 + f * 1.4);
    fb.drawLine(fx, fy, fx + Math.cos(fa + 0.3) * 2.5, fy + Math.sin(fa + 0.3) * 2.5, C_BRIGHT, false);
  }
}

/** 9. Puntada de Hilo (Hilo): spinning glowing sewing cross-stitch, needle lance, & silk thread wave */
function renderHiloCorteFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 15.5;
  const cy = 15.5;
  const t = (frame / total) * Math.PI * 2;

  // Rotating glowing X-stitch core
  for (let arm = 0; arm < 2; arm++) {
    const a = t + (arm === 0 ? Math.PI / 4 : -Math.PI / 4);
    const dx = Math.cos(a) * 9.5;
    const dy = Math.sin(a) * 9.5;
    fb.drawLine(cx - dx, cy - dy, cx + dx, cy + dy, C_WHITE, arm === 0);
  }

  // Orbiting silk thread ring with sinusoidal stitch knots
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const waveR = 11.0 + Math.sin(a * 4 - t * 2) * 1.6;
    const px = cx + Math.cos(a) * waveR;
    const py = cy + Math.sin(a) * waveR;
    fb.blend(px, py, i % 3 === 0 ? C_WHITE : C_MID);
  }

  // Needle eye glint
  fb.drawStar(cx, cy, 2, C_WHITE);
}

/** 10. Multi-stage Explosion Core (48x48): blinding ignition -> fireball crown -> hollowing shock ring -> embers */
function renderExplosionCoreFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 23.5;
  const cy = 23.5;

  if (frame === 0) {
    // Blinding ignition flash + cardinal blast cross
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= 8) {
          fb.setMax(x, y, C_WHITE);
        } else if (d <= 14) {
          fb.blend(x, y, [255, 255, 255, Math.round(230 * (1 - (d - 8) / 6))]);
        }
      }
    }
    fb.drawLine(cx - 19, cy, cx + 19, cy, C_WHITE, true);
    fb.drawLine(cx, cy - 19, cx, cy + 19, C_WHITE, true);
    fb.drawLine(cx - 12, cy - 12, cx + 12, cy + 12, C_BRIGHT, false);
    fb.drawLine(cx - 12, cy + 12, cx + 12, cy - 12, C_BRIGHT, false);
    return;
  }

  const prog = frame / 5;
  const outerR = 9.5 + frame * 2.6;
  const innerHoleR = frame <= 1 ? 0 : (frame - 1) * 3.1;

  // Turbulent scalloped fireball/smoke shell
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const lobe = Math.sin(ang * 7 + frame * 1.1) * 1.8 + Math.cos(ang * 5 - frame * 0.8) * 1.2;
      const maxR = outerR + lobe;
      if (d <= maxR && d >= innerHoleR - lobe * 0.45) {
        const shellPos = (d - innerHoleR) / Math.max(1, maxR - innerHoleR);
        const fade = Math.max(0.15, 1 - prog * 0.65);
        const alpha = Math.round(255 * fade * (shellPos < 0.45 ? 1 : 0.88 - (shellPos - 0.45) * 0.4));
        const tone = shellPos < 0.35 ? 255 : shellPos < 0.72 ? 235 : 200;
        fb.blend(x, y, [tone, tone, 255, Math.min(255, alpha)]);
      }
    }
  }

  // Sharp radial blast spikes (frames 1-3)
  if (frame <= 3) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + frame * 0.22;
      const r0 = outerR * 0.65;
      const r1 = Math.min(22.5, outerR + 5.5 - frame * 0.7);
      fb.drawLine(
        cx + Math.cos(a) * r0,
        cy + Math.sin(a) * r0,
        cx + Math.cos(a) * r1,
        cy + Math.sin(a) * r1,
        C_WHITE,
        i % 2 === 0
      );
    }
  }

  // Flying pixel blast chunks
  for (let p = 0; p < 10; p++) {
    const pa = (p / 10) * Math.PI * 2 + 0.31 + frame * 0.14;
    const pr = 7 + frame * 3.1 + (p % 3) * 1.2;
    if (pr < 22.5) {
      const px = cx + Math.cos(pa) * pr;
      const py = cy + Math.sin(pa) * pr;
      const alpha = Math.max(60, 255 - frame * 38);
      fb.drawStar(px, py, p % 3 === 0 ? 1 : 0, [255, 255, 255, alpha]);
    }
  }
}

/** 11. Expanding Ground Blast Ring (48x48): double shock front + cardinal tips + stress cracks */
function renderBlastRingFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 23.5;
  const cy = 23.5;
  const mainR = 5.5 + frame * 3.2;
  const innerR = Math.max(2, mainR - 4.8);
  const fade = Math.max(0.22, 1 - frame * 0.14);

  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const ripple = Math.sin(ang * 12 + frame) * 0.7;

      const distOuter = Math.abs(d - (mainR + ripple));
      if (distOuter <= 1.45) {
        const a = Math.round(255 * fade * (1 - distOuter / 1.6));
        fb.setMax(x, y, [255, 255, 255, Math.max(40, a)]);
      }

      const distInner = Math.abs(d - innerR);
      if (distInner <= 1.0 && frame < 5) {
        const a = Math.round(210 * fade * (1 - distInner / 1.1));
        fb.blend(x, y, [230, 235, 255, Math.max(20, a)]);
      }
    }
  }

  // 8 Radial fracture / shockwave rays + cardinal arrowheads
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rStart = Math.max(2, innerR - 1.5);
    const rEnd = Math.min(22.5, mainR + 2.4);
    fb.drawLine(
      cx + Math.cos(a) * rStart,
      cy + Math.sin(a) * rStart,
      cx + Math.cos(a) * rEnd,
      cy + Math.sin(a) * rEnd,
      [255, 255, 255, Math.round(220 * fade)],
      i % 2 === 0
    );
  }
}

/** 12. Persistent Arcane Area Sigil (48x48): rotating double seal + 8-point star + orbiting nodes */
function renderAreaSigilFrame(fb: FrameRgbaCanvas, frame: number, total: number) {
  const cx = 23.5;
  const cy = 23.5;
  const t = (frame / total) * Math.PI * 2;
  const pulse = Math.sin(t * 2) * 0.7;

  // Outer dashed rune circle + inner ring
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) - t * 0.5;

      if (Math.abs(d - (19.5 + pulse * 0.5)) <= 0.85) {
        const tick = Math.sin(ang * 16) > -0.35;
        fb.setMax(x, y, tick ? [255, 255, 255, 225] : [205, 215, 240, 120]);
      }
      if (Math.abs(d - 13.5) <= 0.7) {
        fb.blend(x, y, [240, 245, 255, 195]);
      }
      if (Math.abs(d - (6.0 + pulse * 0.4)) <= 0.7) {
        fb.blend(x, y, C_BRIGHT);
      }
    }
  }

  // Two counter-rotating inscribed squares (8-point star seal)
  for (let sq = 0; sq < 2; sq++) {
    const rot = (sq === 0 ? t * 0.5 : -t * 0.5 + Math.PI / 4);
    const rad = sq === 0 ? 18.2 : 13.2;
    for (let c = 0; c < 4; c++) {
      const a0 = rot + (c * Math.PI) / 2;
      const a1 = rot + ((c + 1) * Math.PI) / 2;
      fb.drawLine(
        cx + Math.cos(a0) * rad,
        cy + Math.sin(a0) * rad,
        cx + Math.cos(a1) * rad,
        cy + Math.sin(a1) * rad,
        [235, 240, 255, sq === 0 ? 185 : 155],
        false
      );
    }
  }

  // 4 Orbiting cardinal diamond nodes
  for (let n = 0; n < 4; n++) {
    const na = t + (n * Math.PI) / 2;
    fb.drawStar(cx + Math.cos(na) * 19.5, cy + Math.sin(na) * 19.5, 2, C_WHITE);
  }
}

/** 13. Vertical Elemental Pillar Eruption (32x64): tall geyser column + ascending shock rings */
function renderPillarEruptionFrame(fb: FrameRgbaCanvas, frame: number) {
  const cx = 15.5;
  const baseY = 58;
  const grow = frame <= 2 ? (frame + 1) / 3 : 1;
  const fade = frame <= 2 ? 1 : Math.max(0.18, 1 - (frame - 2) * 0.25);
  const topY = Math.round(baseY - 52 * grow);
  const colHalfW = frame === 0 ? 5.5 : frame <= 2 ? 7.2 : Math.max(2.5, 6.5 - (frame - 2) * 1.4);

  // Tall glowing vertical geyser column
  for (let y = Math.max(2, topY); y <= baseY; y++) {
    const hNorm = (baseY - y) / Math.max(1, baseY - topY);
    const flareBase = Math.pow(1 - hNorm, 2.2) * 5.0;
    const ripple = Math.sin(y * 0.45 - frame * 1.6) * 1.4;
    const halfW = Math.max(1.2, colHalfW * (1 - hNorm * 0.45) + flareBase + ripple * 0.4);

    for (let x = 0; x < 32; x++) {
      const dx = Math.abs(x - cx);
      if (dx <= halfW) {
        const edgeRatio = dx / Math.max(0.5, halfW);
        const coreBoost = edgeRatio < 0.45 ? 1 : 0.72;
        const alpha = Math.round(255 * fade * coreBoost * (1 - hNorm * 0.25));
        const bright = edgeRatio < 0.4 ? 255 : 225;
        fb.blend(x, y, [bright, bright, 255, Math.min(255, alpha)]);
      }
    }
  }

  // Two ascending horizontal shock ellipses wrapping the pillar
  for (let r = 0; r < 2; r++) {
    const ringY = baseY - ((frame * 9 + r * 18) % 48);
    if (ringY >= topY && ringY <= baseY) {
      const rx = 8.5 + r * 2.5 - frame * 0.4;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const px = cx + Math.cos(a) * rx;
        const py = ringY + Math.sin(a) * 2.4;
        fb.setMax(px, py, [255, 255, 255, Math.round(235 * fade)]);
      }
    }
  }

  // Apex sparks shooting above the column
  for (let s = 0; s < 5; s++) {
    const sx = cx + ((s - 2) * 3.2) + Math.sin(frame + s) * 1.2;
    const sy = Math.max(2, topY - 2 - (s % 2) * 3 - frame * 0.8);
    fb.drawStar(sx, sy, 1, [255, 255, 255, Math.round(240 * fade)]);
  }
}

export function compileVfxToRgba(id: VfxSpriteId): CompiledRgbaSheet {
  const doc = VFX_DOCS[id];
  const sheetW = doc.frameWidth * doc.frameCount;
  const sheetH = doc.frameHeight;
  const out = new Uint8Array(sheetW * sheetH * 4);

  for (let f = 0; f < doc.frameCount; f++) {
    const fb = new FrameRgbaCanvas(doc.frameWidth, doc.frameHeight);
    switch (id) {
      case 'vfx_projectile_orb':
        renderProjectileFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_impact_burst':
        renderImpactBurstFrame(fb, f);
        break;
      case 'vfx_heal_aura':
        renderHealAuraFrame(fb, f);
        break;
      case 'vfx_aoe_shockwave':
        renderShockwaveFrame(fb, f);
        break;
      case 'vfx_needle_slash':
        renderNeedleSlashFrame(fb, f);
        break;
      case 'vfx_brasa_orbe':
        renderBrasaOrbeFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_vela_luz':
        renderVelaLuzFrame(fb, f);
        break;
      case 'vfx_tormenta_pulso':
        renderTormentaPulsoFrame(fb, f);
        break;
      case 'vfx_marea_oleaje':
        renderMareaOleajeFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_raiz_esporas':
        renderRaizEsporasFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_escarcha_cristal':
        renderEscarchaCristalFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_piedra_monolito':
        renderPiedraMonolitoFrame(fb, f);
        break;
      case 'vfx_sombra_cuervo':
        renderSombraCuervoFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_hilo_corte':
        renderHiloCorteFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_explosion_core':
        renderExplosionCoreFrame(fb, f);
        break;
      case 'vfx_blast_ring':
        renderBlastRingFrame(fb, f);
        break;
      case 'vfx_area_sigil':
        renderAreaSigilFrame(fb, f, doc.frameCount);
        break;
      case 'vfx_pillar_eruption':
        renderPillarEruptionFrame(fb, f);
        break;
    }

    const offsetX = f * doc.frameWidth;
    for (let y = 0; y < doc.frameHeight; y++) {
      for (let x = 0; x < doc.frameWidth; x++) {
        const srcIdx = (y * doc.frameWidth + x) * 4;
        const dstIdx = (y * sheetW + (offsetX + x)) * 4;
        out[dstIdx] = fb.buf[srcIdx];
        out[dstIdx + 1] = fb.buf[srcIdx + 1];
        out[dstIdx + 2] = fb.buf[srcIdx + 2];
        out[dstIdx + 3] = fb.buf[srcIdx + 3];
      }
    }
  }

  return { width: sheetW, height: sheetH, data: out };
}
