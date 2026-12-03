import * as THREE from 'three';
import type { DollAppearance, DollCabello, DollVestido } from '../../ui/brand/DollSprite';
import type { DollSlotId, EquipmentPiece } from '../../ui/workshop/WorkshopTypes';
import { ELEMENT_MAP } from '../magic/Elements';

export const DEFAULT_DOLL_APPEARANCE: DollAppearance = {
  alma: '#5fe4d3',
  vestido: 'lirio',
  cabello: 'ciruela',
  mascara: false,
};

export type EquippedDollSlots = Partial<Record<DollSlotId, EquipmentPiece | null>>;

export interface DollSpriteSheetBundle {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

const FRAME_W = 32;
const FRAME_H = 64;
const COLS = 4;
const ROWS = 4;

const VESTIDO_PAL: Record<DollVestido, { main: string; deep: string; light: string; sash: string; sashDeep: string }> = {
  lirio: { main: '#5d329e', deep: '#3c1c6f', light: '#7f4ad6', sash: '#c2234b', sashDeep: '#6e0c25' },
  granate: { main: '#911934', deep: '#6e0c25', light: '#c2234b', sash: '#e8b84a', sashDeep: '#8a6a3b' },
  musgo: { main: '#4c5c37', deep: '#2a3c24', light: '#7a8a3f', sash: '#c2234b', sashDeep: '#6e0c25' },
  noche: { main: '#2a1f2d', deep: '#14111c', light: '#3d3242', sash: '#c2234b', sashDeep: '#6e0c25' },
};

const CABELLO_PAL: Record<DollCabello, { main: string; deep: string }> = {
  ciruela: { main: '#6c3b8a', deep: '#3c1c6f' },
  hueso: { main: '#f1e6c8', deep: '#c2a77c' },
  vino: { main: '#911934', deep: '#490b18' },
  noche: { main: '#3d3242', deep: '#24123a' },
};

interface DollPalette {
  outline: string;
  skin: string;
  skinShade: string;
  cheek: string;
  joint: string;
  jointDark: string;
  glove: string;
  gloveHi: string;
  lace: string;
  laceShade: string;
  boot: string;
  bootHi: string;
  sole: string;
  hair: string;
  hairDeep: string;
  lock: string;
  dress: string;
  dressDeep: string;
  dressHi: string;
  sash: string;
  sashDeep: string;
  eye: string;
  lash: string;
  gold: string;
  mask: string;
  maskShade: string;
  stitch: string;
  steel: string;
  steelBright: string;
}

interface ResolvedGearVisuals {
  hasCofia: boolean;
  cabezaAccent: string;
  hasTorsoTrim: boolean;
  torsoAccent: string;
  hasBrazoIzq: boolean;
  brazoIzqAccent: string;
  hasBrazoDer: boolean;
  brazoDerAccent: string;
  hasBoots: boolean;
  hasNucleo: boolean;
  nucleoColor: string;
  hasArtefacto: boolean;
  artefactoColor: string;
}

function resolveGearVisuals(equipped?: EquippedDollSlots): ResolvedGearVisuals {
  if (!equipped) {
    return {
      hasCofia: true,
      cabezaAccent: '#e8b84a',
      hasTorsoTrim: true,
      torsoAccent: '#5fe4d3',
      hasBrazoIzq: true,
      brazoIzqAccent: '#c2234b',
      hasBrazoDer: true,
      brazoDerAccent: '#e8b84a',
      hasBoots: true,
      hasNucleo: true,
      nucleoColor: '#5fe4d3',
      hasArtefacto: false,
      artefactoColor: '#e8b84a',
    };
  }

  const elemHex = (piece: EquipmentPiece | null | undefined, fallback: string) =>
    piece ? ELEMENT_MAP[piece.element]?.main || fallback : fallback;

  return {
    hasCofia: Boolean(equipped.cabeza),
    cabezaAccent: elemHex(equipped.cabeza, '#e8b84a'),
    hasTorsoTrim: Boolean(equipped.torso),
    torsoAccent: elemHex(equipped.torso, '#5fe4d3'),
    hasBrazoIzq: Boolean(equipped.brazo_izq),
    brazoIzqAccent: elemHex(equipped.brazo_izq, '#c2234b'),
    hasBrazoDer: Boolean(equipped.brazo_der),
    brazoDerAccent: elemHex(equipped.brazo_der, '#e8b84a'),
    hasBoots: Boolean(equipped.piernas),
    hasNucleo: Boolean(equipped.nucleo),
    nucleoColor: elemHex(equipped.nucleo, '#5fe4d3'),
    hasArtefacto: Boolean(equipped.artefacto),
    artefactoColor: elemHex(equipped.artefacto, '#e8b84a'),
  };
}

function buildPalette(app: DollAppearance): DollPalette {
  const v = VESTIDO_PAL[app.vestido] || VESTIDO_PAL.lirio;
  const c = CABELLO_PAL[app.cabello] || CABELLO_PAL.ciruela;
  return {
    outline: '#0b090e',
    skin: '#fff9ef',
    skinShade: '#dfd3c3',
    cheek: '#ffd6e4',
    joint: '#2a1f2d',
    jointDark: '#14111c',
    glove: '#2a1f2d',
    gloveHi: '#4c5564',
    lace: '#f1e6c8',
    laceShade: '#a79ba7',
    boot: '#3b2b1b',
    bootHi: '#7a4f2d',
    sole: '#14111c',
    hair: c.main,
    hairDeep: c.deep,
    lock: app.cabello === 'hueso' ? c.main : '#f3effe',
    dress: v.main,
    dressDeep: v.deep,
    dressHi: v.light,
    sash: v.sash,
    sashDeep: v.sashDeep,
    eye: app.alma || '#5fe4d3',
    lash: '#24123a',
    gold: '#e8b84a',
    mask: '#c2a77c',
    maskShade: '#9e7d5a',
    stitch: '#c2234b',
    steel: '#6b778d',
    steelBright: '#a79ba7',
  };
}

class PixelFrameBuffer {
  private grid: Array<string | null>;
  private normalZone: Uint8Array; // 0 = empty/outline, 1 = head sphere, 2 = torso/limb cylinder, 3 = raised detail
  public readonly w = FRAME_W;
  public readonly h = FRAME_H;

  constructor() {
    this.grid = new Array<string | null>(FRAME_W * FRAME_H).fill(null);
    this.normalZone = new Uint8Array(FRAME_W * FRAME_H);
  }

  public set(x: number, y: number, color: string | null, zone: 1 | 2 | 3 = 2) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = iy * this.w + ix;
    this.grid[idx] = color;
    this.normalZone[idx] = color ? zone : 0;
  }

  public fillRect(x: number, y: number, w: number, h: number, color: string, zone: 1 | 2 | 3 = 2) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, color, zone);
      }
    }
  }

  public hLine(x1: number, x2: number, y: number, color: string, zone: 1 | 2 | 3 = 2) {
    const start = Math.min(x1, x2);
    const end = Math.max(x1, x2);
    for (let x = start; x <= end; x++) {
      this.set(x, y, color, zone);
    }
  }

  /** Draws a clean 1px 4-connected outline around every non-empty pixel. */
  public applyOutline(outlineColor: string) {
    const copy = this.grid.slice();
    const has = (x: number, y: number) =>
      x >= 0 && x < this.w && y >= 0 && y < this.h && copy[y * this.w + x] !== null;

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (copy[y * this.w + x] !== null) continue;
        if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) {
          const idx = y * this.w + x;
          this.grid[idx] = outlineColor;
          this.normalZone[idx] = 0;
        }
      }
    }
  }

  public paintToCanvases(
    colorCtx: CanvasRenderingContext2D,
    normalCtx: CanvasRenderingContext2D,
    offsetX: number,
    offsetY: number,
    mirrorX = false
  ) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const idx = y * this.w + x;
        const c = this.grid[idx];
        if (!c) continue;

        const drawX = mirrorX ? offsetX + (this.w - 1 - x) : offsetX + x;
        const drawY = offsetY + y;
        colorCtx.fillStyle = c;
        colorCtx.fillRect(drawX, drawY, 1, 1);

        // Compute tangent-space pixel normal for HD-2D lighting rig
        const zone = this.normalZone[idx];
        let nx = 0;
        let ny = 0;
        let nz = 1;

        if (zone === 1) {
          // Spherical normal over head center (15.5, 11)
          const mx = mirrorX ? this.w - 1 - x : x;
          nx = Math.max(-0.85, Math.min(0.85, (mx - 15.5) / 8.5));
          ny = Math.max(-0.85, Math.min(0.85, -(y - 11) / 8.5));
          nz = Math.sqrt(Math.max(0.2, 1 - nx * nx - ny * ny));
        } else if (zone === 2 || zone === 3) {
          // Cylindrical normal for body/dress/limbs, raised slightly if gear accent
          const mx = mirrorX ? this.w - 1 - x : x;
          nx = Math.max(-0.8, Math.min(0.8, (mx - 15.5) / 9.0));
          ny = zone === 3 ? 0.25 : 0.05;
          nz = Math.sqrt(Math.max(0.25, 1 - nx * nx - ny * ny));
        }

        const r = Math.max(0, Math.min(255, Math.round(128 + nx * 115)));
        const g = Math.max(0, Math.min(255, Math.round(128 + ny * 115)));
        const b = Math.max(128, Math.min(255, Math.round(128 + nz * 127)));
        normalCtx.fillStyle = `rgb(${r},${g},${b})`;
        normalCtx.fillRect(drawX, drawY, 1, 1);
      }
    }
  }
}

/**
 * Draws the 4-head-tall stylized Doll head (Head #1, rows ~3..19) with delicate feminine features & flowing hair.
 */
function drawHead(
  fb: PixelFrameBuffer,
  pal: DollPalette,
  gear: ResolvedGearVisuals,
  dir: 'front' | 'back' | 'side',
  bobY: number,
  mask: boolean
) {
  const y0 = bobY;

  if (dir === 'front' || dir === 'back') {
    // 1. Lace Cofia / Bonnet Crown (only if cabeza slot is equipped)
    if (gear.hasCofia) {
      fb.hLine(11, 20, 3 + y0, pal.lace, 1);
      fb.hLine(10, 21, 4 + y0, pal.lace, 1);
      fb.hLine(9, 22, 5 + y0, pal.laceShade, 1);
      // Crimson Cofia Ribbon + Elemental clasp
      fb.fillRect(19, 3 + y0, 3, 2, pal.sash, 3);
      fb.set(20, 5 + y0, pal.sashDeep, 3);
      fb.set(19, 4 + y0, gear.cabezaAccent, 3);
    } else {
      // Bare hair top curve when cofia removed
      fb.hLine(12, 19, 4 + y0, pal.hair, 1);
      fb.hLine(10, 21, 5 + y0, pal.hair, 1);
    }

    // 2. Cranium & Cheeks (distinctive wide stylized cheek flare from reference)
    fb.hLine(10, 21, 6 + y0, pal.hair, 1);
    fb.hLine(9, 22, 7 + y0, pal.hair, 1);
    fb.hLine(9, 22, 8 + y0, pal.hair, 1);
    fb.hLine(8, 23, 9 + y0, pal.hair, 1);
    fb.hLine(8, 23, 10 + y0, pal.hairDeep, 1);
    fb.hLine(8, 23, 11 + y0, pal.hairDeep, 1);

    if (dir === 'front') {
      // Delicate oval porcelain face tapering smoothly to a dainty chin
      fb.hLine(11, 20, 10 + y0, pal.skin, 1);
      fb.hLine(10, 21, 11 + y0, pal.skin, 1);
      fb.hLine(9, 22, 12 + y0, pal.skin, 1);
      fb.hLine(9, 22, 13 + y0, pal.skin, 1);
      fb.hLine(10, 21, 14 + y0, pal.skin, 1);
      fb.hLine(11, 20, 15 + y0, pal.skin, 1);
      fb.hLine(12, 19, 16 + y0, pal.skin, 1);
      fb.hLine(14, 17, 17 + y0, pal.skinShade, 1);

      // Flowing side locks framing face & stopping cleanly above bust
      fb.fillRect(9, 10 + y0, 2, 7, pal.hair, 1);
      fb.fillRect(21, 10 + y0, 2, 7, pal.hair, 1);
      fb.fillRect(10, 17 + y0, 1, 3, pal.hairDeep, 1);
      fb.set(11, 20 + y0, pal.hairDeep, 1);

      // Lirio's white memory lock draping gracefully down the right cheek
      fb.set(20, 8 + y0, pal.lock, 1);
      fb.set(21, 9 + y0, pal.lock, 1);
      fb.fillRect(21, 10 + y0, 1, 9, pal.lock, 1);
      fb.set(20, 19 + y0, pal.lock, 1);
      fb.set(20, 20 + y0, pal.hairDeep, 1);

      // Soft parted bangs
      fb.hLine(11, 13, 9 + y0, pal.hair, 1);
      fb.hLine(18, 20, 9 + y0, pal.hair, 1);
      fb.set(12, 10 + y0, pal.hair, 1);
      fb.set(19, 10 + y0, pal.hair, 1);
      fb.set(15, 9 + y0, pal.hairDeep, 1);
      fb.set(16, 9 + y0, pal.hairDeep, 1);

      if (mask) {
        for (let y = 10; y <= 16; y++) {
          const left = y <= 11 ? 11 : y <= 13 ? 10 : y === 14 ? 10 : y - 4;
          const right = 31 - left;
          fb.hLine(left, right, y + y0, y % 2 === 0 ? pal.mask : pal.maskShade, 3);
        }
        fb.set(15, 11 + y0, pal.stitch, 3);
        fb.set(16, 11 + y0, pal.stitch, 3);
        for (let sx = 12; sx <= 19; sx += 2) {
          fb.set(sx, 14 + y0, pal.stitch, 3);
        }
      } else {
        // Expressive eyes with delicate outer eyelash wings
        fb.hLine(10, 12, 12 + y0, pal.lash, 1);
        fb.set(11, 13 + y0, pal.eye, 3);
        fb.set(12, 13 + y0, pal.eye, 3);

        fb.hLine(19, 21, 12 + y0, pal.lash, 1);
        fb.set(19, 13 + y0, pal.eye, 3);
        fb.set(20, 13 + y0, pal.eye, 3);

        // Rosy porcelain blush, delicate rose lip hint & kintsugi crack
        fb.set(10, 14 + y0, pal.cheek, 1);
        fb.set(21, 14 + y0, pal.cheek, 1);
        fb.set(15, 16 + y0, pal.cheek, 1);
        fb.set(16, 16 + y0, pal.cheek, 1);
        fb.set(12, 15 + y0, pal.gold, 1);
        fb.set(12, 16 + y0, pal.gold, 1);
      }
    } else {
      // Back view: lush sculpted hair cascading smoothly over upper shoulders
      fb.hLine(8, 23, 12 + y0, pal.hair, 1);
      fb.hLine(9, 22, 13 + y0, pal.hair, 1);
      fb.hLine(9, 22, 14 + y0, pal.hairDeep, 1);
      fb.hLine(10, 21, 15 + y0, pal.hairDeep, 1);
      fb.hLine(10, 21, 16 + y0, pal.hairDeep, 1);
      fb.hLine(11, 20, 17 + y0, pal.hair, 1);
      fb.hLine(11, 20, 18 + y0, pal.hairDeep, 1);
      fb.hLine(11, 20, 19 + y0, pal.hairDeep, 1);
      fb.hLine(12, 19, 20 + y0, pal.hair, 1);
      fb.hLine(13, 18, 21 + y0, pal.hairDeep, 1);
      fb.hLine(15, 16, 22 + y0, pal.hairDeep, 1);
      fb.fillRect(19, 8 + y0, 2, 12, pal.lock, 1);
      if (gear.hasCofia) {
        fb.hLine(14, 17, 6 + y0, pal.sash, 3);
        fb.set(14, 7 + y0, pal.sashDeep, 3);
        fb.set(17, 7 + y0, pal.sashDeep, 3);
      }
    }

    // Slender porcelain neck with ball-joint collar ring
    fb.fillRect(15, 18 + y0, 2, 1, pal.skinShade, 2);
    fb.fillRect(15, 19 + y0, 2, 1, pal.joint, 2);
  } else {
    // SIDE PROFILE HEAD (facing LEFT)
    if (gear.hasCofia) {
      fb.hLine(12, 20, 3 + y0, pal.lace, 1);
      fb.hLine(11, 21, 4 + y0, pal.lace, 1);
      fb.hLine(10, 22, 5 + y0, pal.laceShade, 1);
      fb.fillRect(18, 4 + y0, 2, 2, pal.sash, 3);
      fb.set(18, 4 + y0, gear.cabezaAccent, 3);
    } else {
      fb.hLine(12, 20, 4 + y0, pal.hair, 1);
      fb.hLine(11, 21, 5 + y0, pal.hair, 1);
    }

    fb.hLine(11, 21, 6 + y0, pal.hair, 1);
    fb.hLine(10, 22, 7 + y0, pal.hair, 1);
    fb.hLine(10, 22, 8 + y0, pal.hair, 1);
    fb.hLine(10, 22, 9 + y0, pal.hair, 1);
    fb.hLine(10, 22, 10 + y0, pal.hairDeep, 1);

    fb.hLine(10, 16, 11 + y0, pal.skin, 1);
    fb.hLine(10, 16, 12 + y0, pal.skin, 1);
    fb.hLine(9, 16, 13 + y0, pal.skin, 1);
    fb.hLine(10, 17, 14 + y0, pal.skin, 1);
    fb.hLine(10, 16, 15 + y0, pal.skin, 1);
    fb.hLine(11, 16, 16 + y0, pal.skin, 1);
    fb.hLine(13, 16, 17 + y0, pal.skinShade, 1);

    // Side hair & cascading back lock
    fb.fillRect(17, 11 + y0, 5, 6, pal.hair, 1);
    fb.fillRect(16, 12 + y0, 2, 3, pal.skinShade, 1);
    fb.hLine(16, 21, 17 + y0, pal.hairDeep, 1);
    fb.hLine(17, 21, 18 + y0, pal.hair, 1);
    fb.hLine(17, 21, 19 + y0, pal.hairDeep, 1);
    fb.hLine(18, 20, 20 + y0, pal.hairDeep, 1);
    fb.hLine(18, 20, 21 + y0, pal.hair, 1);
    fb.fillRect(19, 10 + y0, 2, 9, pal.lock, 1);

    if (mask) {
      fb.fillRect(10, 11 + y0, 6, 6, pal.mask, 3);
      fb.set(11, 14 + y0, pal.stitch, 3);
      fb.set(13, 14 + y0, pal.stitch, 3);
    } else {
      fb.hLine(11, 13, 12 + y0, pal.lash, 1);
      fb.set(11, 13 + y0, pal.eye, 3);
      fb.set(12, 13 + y0, pal.eye, 3);
      fb.set(13, 14 + y0, pal.cheek, 1);
    }

    // Slender side neck
    fb.fillRect(15, 18 + y0, 2, 1, pal.skinShade, 2);
    fb.fillRect(15, 19 + y0, 2, 1, pal.joint, 2);
  }
}

/**
 * Draws Feminine Hourglass Torso, Slender Articulated Arms & Tapered Hands, Contoured Legs, Heeled Boots, and Equipped Artifact.
 */
function drawBody(
  fb: PixelFrameBuffer,
  pal: DollPalette,
  gear: ResolvedGearVisuals,
  dir: 'front' | 'back' | 'side',
  phase: 'idleA' | 'idleB' | 'stepL' | 'stepR'
) {
  const bobY = phase === 'stepL' || phase === 'stepR' ? -1 : phase === 'idleB' ? 1 : 0;

  if (dir === 'front' || dir === 'back') {
    // --- TORSO & HOURGLASS BODICE (Head #2: y=20..37) ---
    // Delicate sloped shoulders & open lace décolletage
    fb.hLine(12, 19, 20 + bobY, pal.lace, 2);
    fb.hLine(11, 20, 21 + bobY, pal.lace, 2);
    if (dir === 'front') {
      fb.set(15, 21 + bobY, pal.skin, 2);
      fb.set(16, 21 + bobY, pal.skin, 2);
    }

    // Maximized sculpted bust (y=22..25) tapering dramatically into pinched corset waist (y=26..27)
    const torsoRows: Array<[number, number, number]> = [
      [22, 11, 20],
      [23, 10, 21],
      [24, 10, 21],
      [25, 11, 20],
      [26, 14, 17],
      [27, 14, 17],
      [28, 13, 18],
    ];

    for (const [y, x1, x2] of torsoRows) {
      fb.hLine(x1, x2, y + bobY, pal.dress, 2);
      if (y <= 25 || y === 28) {
        fb.set(x1, y + bobY, gear.hasTorsoTrim ? gear.torsoAccent : pal.dressDeep, 3);
        fb.set(x2, y + bobY, gear.hasTorsoTrim ? gear.torsoAccent : pal.dressDeep, 3);
      } else {
        fb.set(x1, y + bobY, pal.dressDeep, 2);
        fb.set(x2, y + bobY, pal.dressDeep, 2);
      }
    }

    if (dir === 'front') {
      // Full bust volumetric highlights, cleavage contour & deep under-bust shadow
      fb.hLine(12, 14, 22 + bobY, pal.dressHi, 3);
      fb.hLine(17, 19, 22 + bobY, pal.dressHi, 3);
      fb.set(15, 22 + bobY, pal.skinShade, 2);
      fb.set(16, 22 + bobY, pal.skinShade, 2);

      fb.hLine(11, 14, 23 + bobY, pal.dressHi, 3);
      fb.hLine(17, 20, 23 + bobY, pal.dressHi, 3);
      fb.set(15, 23 + bobY, pal.dressDeep, 2);
      fb.set(16, 23 + bobY, pal.dressDeep, 2);

      fb.hLine(12, 14, 24 + bobY, pal.dressHi, 3);
      fb.hLine(17, 19, 24 + bobY, pal.dressHi, 3);
      fb.set(11, 24 + bobY, pal.dress, 2);
      fb.set(20, 24 + bobY, pal.dress, 2);

      fb.hLine(12, 14, 25 + bobY, pal.dressDeep, 2);
      fb.hLine(17, 19, 25 + bobY, pal.dressDeep, 2);

      if (gear.hasNucleo) {
        // Ornate Soul Core crystal nestled between the bust
        fb.set(15, 24 + bobY, gear.nucleoColor, 3);
        fb.set(16, 24 + bobY, pal.eye, 3);
        fb.set(15, 25 + bobY, pal.gold, 3);
        fb.set(16, 25 + bobY, pal.gold, 3);
      } else {
        fb.set(15, 24 + bobY, pal.dressDeep, 2);
        fb.set(16, 24 + bobY, pal.dressDeep, 2);
        fb.set(15, 25 + bobY, pal.dressDeep, 2);
        fb.set(16, 25 + bobY, pal.dressDeep, 2);
      }

      if (gear.hasTorsoTrim) {
        fb.set(15, 26 + bobY, pal.dressHi, 2);
        fb.set(16, 27 + bobY, gear.torsoAccent, 3);
      }
    } else {
      for (let y = 22; y <= 28; y++) {
        fb.set(15, y + bobY, pal.dressDeep, 2);
        fb.set(16, y + bobY, gear.hasTorsoTrim ? gear.torsoAccent : pal.dressHi, 2);
      }
    }

    // Pinched Waist Sash & Hip Flare Ribbon
    fb.hLine(13, 18, 29 + bobY, pal.sash, 3);
    fb.hLine(12, 19, 30 + bobY, pal.sashDeep, 3);
    fb.set(15, 30 + bobY, pal.sash, 3);
    fb.set(16, 30 + bobY, pal.sash, 3);

    // Flared Bell-Shaped Gothic Skirt (y=31..37)
    const skirtRows: Array<[number, number, number]> = [
      [31, 11, 20],
      [32, 10, 21],
      [33, 10, 21],
      [34, 9, 22],
      [35, 9, 22],
      [36, 8, 23],
    ];

    for (const [y, x1, x2] of skirtRows) {
      fb.hLine(x1, x2, y + bobY, pal.dress, 2);
      fb.set(x1 + 1, y + bobY, pal.dressDeep, 2);
      fb.set(x2 - 1, y + bobY, pal.dressDeep, 2);
      if (y >= 32) {
        fb.set(13, y + bobY, pal.dressHi, 2);
        fb.set(18, y + bobY, pal.dressHi, 2);
      }
      if (y % 2 === 1) {
        fb.set(15, y + bobY, pal.dressHi, 2);
        fb.set(16, y + bobY, pal.dressHi, 2);
      }
    }
    if (dir === 'back') {
      // Back bow tails draped cleanly over top of skirt
      fb.set(14, 31 + bobY, pal.sash, 3);
      fb.set(17, 31 + bobY, pal.sash, 3);
      fb.set(14, 32 + bobY, pal.sashDeep, 3);
      fb.set(17, 32 + bobY, pal.sashDeep, 3);
    }

    // Scalloped lace petticoat hem
    for (let x = 8; x <= 23; x++) {
      fb.set(x, 37 + bobY, x % 2 === 0 ? pal.lace : pal.laceShade, 2);
    }
    for (const px of [9, 13, 18, 22]) {
      fb.set(px, 38 + bobY, pal.lace, 2);
    }

    // --- SLENDER CLOSER-SET LEGS, KNEE JOINTS, ANKLE TAPER & HEELED BOOTS ---
    const lLift = phase === 'stepL' ? -3 : phase === 'stepR' ? 1 : 0;
    const rLift = phase === 'stepR' ? -3 : phase === 'stepL' ? 1 : 0;

    const drawLeg = (cx: number, lift: number, isLeft: boolean) => {
      const outerX = isLeft ? cx : cx + 1;
      const innerX = isLeft ? cx + 1 : cx;

      // Thighs
      for (let y = 37; y <= 45 + Math.min(0, lift); y++) {
        fb.set(outerX, y, pal.skin, 2);
        fb.set(innerX, y, pal.skinShade, 2);
      }

      // Articulated doll knee joint
      const kneeY = 46 + lift;
      fb.hLine(cx, cx + 1, kneeY, pal.joint, 2);
      fb.hLine(cx, cx + 1, kneeY + 1, pal.jointDark, 2);

      // Contoured calf tapering to slim 1px ankle
      for (let y = kneeY + 2; y <= 52 + lift; y++) {
        fb.set(outerX, y, pal.skin, 2);
        fb.set(innerX, y, pal.skinShade, 2);
      }
      fb.set(innerX, 53 + lift, pal.skin, 2);
      fb.set(innerX, 54 + lift, pal.skinShade, 2);

      if (gear.hasBoots) {
        const bootTop = 55 + lift;
        // Slim ankle shaft (2px)
        fb.hLine(cx, cx + 1, bootTop, pal.lace, 3);
        fb.set(outerX, bootTop + 1, pal.bootHi, 3);
        fb.set(innerX, bootTop + 1, pal.boot, 3);
        fb.set(outerX, bootTop + 2, pal.gold, 3);
        fb.set(innerX, bootTop + 2, pal.boot, 3);

        // Sleek tapered heeled Victorian boot toe (3px wide max)
        const bL = isLeft ? cx - 1 : cx;
        const bR = isLeft ? cx + 1 : cx + 2;
        for (let y = bootTop + 3; y <= 60 + lift; y++) {
          fb.hLine(bL, bR, y, pal.bootHi, 3);
          fb.set(isLeft ? bL : bR, y, pal.boot, 3);
        }
        fb.hLine(bL, bR, 61 + lift, pal.sole, 3);
        // Distinct tapered heel/toe silhouette on row 62
        fb.hLine(isLeft ? cx - 1 : cx + 1, isLeft ? cx : cx + 2, 62 + lift, pal.sole, 3);
      } else {
        // Delicate bare ankles & Mary-Jane doll slippers
        for (let y = 55 + lift; y <= 58 + lift; y++) {
          fb.set(innerX, y, y % 2 === 0 ? pal.skinShade : pal.skin, 2);
        }
        fb.hLine(cx, cx + 1, 59 + lift, pal.joint, 2);
        fb.hLine(cx, cx + 1, 60 + lift, pal.sole, 2);
        fb.hLine(cx, cx + 1, 61 + lift, pal.sole, 2);
      }
    };

    drawLeg(13, lLift, true);
    drawLeg(17, rLift, false);

    // --- SLENDER TUCKED ARTICULATED ARMS + TAPERED GLOVED HANDS + ARTEFACTO ---
    const lArmY = phase === 'stepL' ? 1 : phase === 'stepR' ? -2 : 0;
    const rArmY = phase === 'stepR' ? 1 : phase === 'stepL' ? -2 : 0;

    const drawArm = (side: -1 | 1, armShiftY: number) => {
      const shX = side === -1 ? 10 : 21;
      const ay = bobY + armShiftY;
      const hasArmGear = side === -1 ? gear.hasBrazoIzq : gear.hasBrazoDer;
      const armAccent = side === -1 ? gear.brazoIzqAccent : gear.brazoDerAccent;

      // Dainty shoulder joint tucked next to collar, clearing the full bustline
      fb.set(shX, 21 + ay, pal.joint, 2);
      fb.set(shX, 22 + ay, pal.jointDark, 2);

      // Slender 1px upper arm framing an open hourglass space beside the pinched waist
      for (let y = 23; y <= 27; y++) {
        const ax = shX + side * (y >= 25 ? 2 : 1);
        fb.set(ax, y + ay, y % 2 === 1 ? pal.skin : pal.skinShade, 2);
      }

      // Elbow joint
      const elX = shX + side * 2;
      fb.set(elX, 28 + ay, pal.joint, 2);

      // Graceful angled forearm
      for (let y = 29; y <= 33; y++) {
        const fx = elX + side * (y >= 31 ? 2 : 1);
        fb.set(fx, y + ay, pal.skin, 2);
        if (y >= 32) {
          fb.set(fx + side, y + ay, pal.skinShade, 2);
        }
      }

      // Lace wrist cuff & slim tapered gloved hand (2px wide tapering to 1px fingertip)
      const hx = elX + side * 2;
      fb.hLine(hx, hx + side, 34 + ay, hasArmGear ? armAccent : pal.lace, 3);
      for (let y = 35; y <= 38; y++) {
        fb.set(hx, y + ay, pal.gloveHi, 3);
        fb.set(hx + side, y + ay, pal.glove, 3);
      }
      fb.set(hx, 39 + ay, pal.glove, 3);

      // Equipped Artefacto (Key-Needle Blade) held cleanly in right hand
      const isArtifactHand = (dir === 'front' && side === 1) || (dir === 'back' && side === -1);
      if (gear.hasArtefacto && isArtifactHand) {
        const kx = hx + side;
        const bowX = side === 1 ? kx : kx - 2;
        const ky = 36 + ay;
        fb.fillRect(bowX, ky - 4, 3, 3, gear.artefactoColor, 3);
        fb.set(bowX + 1, ky - 3, pal.outline, 3);
        for (let i = 0; i <= 11; i++) {
          fb.set(kx + side * (i > 6 ? 1 : 0), ky + i - 1, i > 8 ? pal.steelBright : pal.steel, 3);
        }
        fb.set(kx + side, ky + 7, gear.artefactoColor, 3);
        fb.set(kx + side * 2, ky + 9, gear.artefactoColor, 3);
      }
    };

    drawArm(-1, lArmY);
    drawArm(1, rArmY);
  } else {
    // --- SIDE PROFILE (facing LEFT) WITH S-CURVE FEMININE SILHOUETTE ---
    fb.hLine(14, 17, 20 + bobY, pal.lace, 2);
    fb.hLine(12, 18, 21 + bobY, pal.lace, 2);
    fb.set(13, 21 + bobY, pal.skin, 2);

    const sideTorsoRows: Array<[number, number, number]> = [
      [22, 10, 18],
      [23, 9, 18],
      [24, 9, 18],
      [25, 10, 18],
      [26, 13, 17],
      [27, 13, 17],
      [28, 13, 18],
    ];
    for (const [y, x1, x2] of sideTorsoRows) {
      fb.hLine(x1, x2, y + bobY, pal.dress, 2);
      fb.set(x1, y + bobY, gear.hasTorsoTrim ? gear.torsoAccent : pal.dressHi, 3);
      fb.set(x2, y + bobY, pal.dressDeep, 2);
    }
    // Pronounced bust curve highlights & deep under-bust contour
    fb.hLine(11, 13, 22 + bobY, pal.dressHi, 3);
    fb.hLine(10, 13, 23 + bobY, pal.dressHi, 3);
    fb.hLine(10, 12, 24 + bobY, pal.dressHi, 3);
    fb.hLine(11, 12, 25 + bobY, pal.dressDeep, 2);
    if (gear.hasNucleo) {
      fb.set(9, 24 + bobY, gear.nucleoColor, 3);
      fb.set(10, 24 + bobY, pal.gold, 3);
    }

    // Pinched sash + hip curve + back bow knot
    fb.hLine(13, 18, 29 + bobY, pal.sash, 3);
    fb.set(19, 29 + bobY, pal.sashDeep, 3);
    fb.hLine(12, 19, 30 + bobY, pal.sashDeep, 3);

    // Curved bell-shaped skirt with gentle back bustle sway
    const sideSkirtRows: Array<[number, number, number]> = [
      [31, 12, 19],
      [32, 11, 20],
      [33, 11, 21],
      [34, 10, 21],
      [35, 10, 22],
      [36, 9, 22],
    ];
    for (const [y, x1, x2] of sideSkirtRows) {
      fb.hLine(x1, x2, y + bobY, pal.dress, 2);
      fb.set(x2, y + bobY, pal.dressDeep, 2);
      if (y % 2 === 0) {
        fb.set(x1 + 2, y + bobY, pal.dressHi, 2);
      }
    }
    fb.set(20, 31 + bobY, pal.sash, 3);
    for (let x = 9; x <= 22; x++) {
      fb.set(x, 37 + bobY, x % 2 === 0 ? pal.lace : pal.laceShade, 2);
    }
    for (const px of [10, 14, 18, 21]) {
      fb.set(px, 38 + bobY, pal.lace, 2);
    }

    const stride = phase === 'stepL' ? -2 : phase === 'stepR' ? 2 : 0;

    const drawSideLeg = (offsetX: number, liftY: number, shaded: boolean) => {
      const legCol = shaded ? pal.skinShade : pal.skin;
      const bootCol = shaded ? pal.boot : pal.bootHi;
      // Contoured thigh tapering toward knee
      for (let y = 37; y <= 45 + liftY; y++) {
        const lx = 14 + offsetX + Math.round(((y - 37) / 9) * (offsetX * 0.4));
        const width = y <= 41 ? 2 : 1;
        fb.hLine(lx, lx + width, y, legCol, 2);
      }
      const kx = 14 + Math.round(offsetX * 1.2);
      const ky = 46 + liftY;
      fb.hLine(kx, kx + 1, ky, pal.joint, 2);
      fb.hLine(kx, kx + 1, ky + 1, pal.jointDark, 2);

      // Sculpted calf curve -> slim ankle
      for (let y = ky + 2; y <= 55 + liftY; y++) {
        const calfW = y >= 49 + liftY && y <= 51 + liftY ? 2 : y <= 52 + liftY ? 1 : 0;
        fb.hLine(kx, kx + calfW, y, legCol, 2);
      }

      if (gear.hasBoots) {
        // Slim Victorian heeled ankle boot
        fb.hLine(kx, kx + 1, 56 + liftY, pal.lace, 3);
        fb.hLine(kx, kx + 1, 57 + liftY, bootCol, 3);
        fb.hLine(kx, kx + 1, 58 + liftY, bootCol, 3);
        fb.set(kx, 58 + liftY, pal.gold, 3);
        fb.hLine(kx - 2, kx + 1, 59 + liftY, bootCol, 3);
        fb.hLine(kx - 2, kx + 1, 60 + liftY, bootCol, 3);
        fb.hLine(kx - 2, kx + 1, 61 + liftY, pal.sole, 3);
        // Arched feminine heel & toe contact
        fb.hLine(kx - 2, kx - 1, 62 + liftY, pal.sole, 3);
        fb.set(kx + 1, 62 + liftY, pal.sole, 3);
      } else {
        for (let y = 56 + liftY; y <= 58 + liftY; y++) {
          fb.set(kx, y, legCol, 2);
        }
        fb.hLine(kx - 1, kx + 1, 59 + liftY, pal.joint, 2);
        fb.hLine(kx - 1, kx + 1, 60 + liftY, pal.sole, 2);
        fb.hLine(kx - 1, kx + 1, 61 + liftY, pal.sole, 2);
      }
    };

    if (stride === 0) {
      drawSideLeg(1, -1, true);
      drawSideLeg(0, 0, false);
    } else {
      drawSideLeg(-stride, stride > 0 ? -2 : 0, true);
      drawSideLeg(stride, stride < 0 ? -2 : 0, false);
    }

    // Foreground slender articulated side arm + dainty tapered hand + optional Artefacto
    const armSwing = phase === 'stepL' ? 2 : phase === 'stepR' ? -2 : 0;
    const ax0 = 15;
    fb.hLine(ax0, ax0 + 1, 21 + bobY, pal.joint, 2);
    fb.set(ax0, 22 + bobY, pal.jointDark, 2);
    for (let y = 23; y <= 27; y++) {
      const x = ax0 + Math.round(((y - 23) / 4) * (armSwing * 0.4));
      fb.set(x, y + bobY, pal.skin, 2);
      fb.set(x + 1, y + bobY, pal.skinShade, 2);
    }
    const ex = ax0 + Math.round(armSwing * 0.5);
    fb.hLine(ex, ex + 1, 28 + bobY, pal.joint, 2);
    for (let y = 29; y <= 33; y++) {
      const x = ex + Math.round(((y - 29) / 4) * (armSwing * 0.7));
      fb.set(x, y + bobY, pal.skin, 2);
      if (y <= 31) fb.set(x + 1, y + bobY, pal.skinShade, 2);
    }
    const hx = ex + Math.round(armSwing * 0.8);
    fb.hLine(hx, hx + 1, 34 + bobY, gear.hasBrazoDer ? gear.brazoDerAccent : pal.lace, 3);
    for (let y = 35; y <= 38; y++) {
      fb.set(hx, y + bobY, pal.gloveHi, 3);
      fb.set(hx + 1, y + bobY, pal.glove, 3);
    }
    fb.set(hx, 39 + bobY, pal.glove, 3);

    if (gear.hasArtefacto) {
      // Forward-angled Key-Needle blade held in side hand
      const gripY = 37 + bobY;
      fb.fillRect(hx + 2, gripY - 1, 2, 3, gear.artefactoColor, 3);
      for (let i = 1; i <= 10; i++) {
        fb.set(hx - i, gripY - Math.floor(i / 4), i > 7 ? pal.steelBright : pal.steel, 3);
      }
      fb.set(hx - 7, gripY, gear.artefactoColor, 3);
      fb.set(hx - 9, gripY - 1, gear.artefactoColor, 3);
    }
  }
}

export class DollSpriteSheetGenerator {
  private static cache = new Map<string, DollSpriteSheetBundle>();

  private static bundleKey(app: DollAppearance, gear: ResolvedGearVisuals): string {
    return [
      app.alma,
      app.vestido,
      app.cabello,
      app.mascara ? 1 : 0,
      gear.hasCofia ? gear.cabezaAccent : '0',
      gear.hasTorsoTrim ? gear.torsoAccent : '0',
      gear.hasBrazoIzq ? gear.brazoIzqAccent : '0',
      gear.hasBrazoDer ? gear.brazoDerAccent : '0',
      gear.hasBoots ? '1' : '0',
      gear.hasNucleo ? gear.nucleoColor : '0',
      gear.hasArtefacto ? gear.artefactoColor : '0',
    ].join('_');
  }

  private static createHeadlessBundle(width: number, height: number): DollSpriteSheetBundle {
    const colorData = new Uint8Array(width * height * 4);
    const normData = new Uint8Array(width * height * 4);
    for (let i = 0; i < colorData.length; i += 4) {
      colorData[i] = 241;
      colorData[i + 1] = 230;
      colorData[i + 2] = 200;
      colorData[i + 3] = 255;

      normData[i] = 128;
      normData[i + 1] = 128;
      normData[i + 2] = 255;
      normData[i + 3] = 255;
    }

    const map = new THREE.DataTexture(colorData, width, height, THREE.RGBAFormat) as unknown as THREE.CanvasTexture;
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.needsUpdate = true;

    const normalMap = new THREE.DataTexture(normData, width, height, THREE.RGBAFormat) as unknown as THREE.CanvasTexture;
    normalMap.magFilter = THREE.NearestFilter;
    normalMap.minFilter = THREE.NearestFilter;
    normalMap.generateMipmaps = false;
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.needsUpdate = true;

    return { map, normalMap };
  }

  /**
   * Generates paired 4x4 RPG Maker XP format Doll spritesheets (128x256 px, 32x64 per frame):
   * - map: sRGB pixel-art albedo synced with Taller appearance & equipped gear
   * - normalMap: volumetric HD-2D tangent-space normal map matching pixel silhouettes
   */
  public static createDollSpriteSheetBundle(
    appearance: DollAppearance = DEFAULT_DOLL_APPEARANCE,
    equipped?: EquippedDollSlots
  ): DollSpriteSheetBundle {
    const gear = resolveGearVisuals(equipped);
    const key = this.bundleKey(appearance, gear);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const sheetW = FRAME_W * COLS; // 128
    const sheetH = FRAME_H * ROWS; // 256

    if (typeof document === 'undefined' || !document.createElement) {
      const fallback = this.createHeadlessBundle(sheetW, sheetH);
      this.cache.set(key, fallback);
      return fallback;
    }

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = sheetW;
    colorCanvas.height = sheetH;
    const colorCtx = colorCanvas.getContext('2d');

    const normalCanvas = document.createElement('canvas');
    normalCanvas.width = sheetW;
    normalCanvas.height = sheetH;
    const normalCtx = normalCanvas.getContext('2d');

    if (!colorCtx || !normalCtx) {
      const fallback = this.createHeadlessBundle(sheetW, sheetH);
      this.cache.set(key, fallback);
      return fallback;
    }

    colorCtx.imageSmoothingEnabled = false;
    colorCtx.clearRect(0, 0, sheetW, sheetH);

    normalCtx.imageSmoothingEnabled = false;
    normalCtx.fillStyle = 'rgb(128,128,255)';
    normalCtx.fillRect(0, 0, sheetW, sheetH);

    const pal = buildPalette(appearance);
    const phases: Array<'idleA' | 'stepL' | 'idleB' | 'stepR'> = ['idleA', 'stepL', 'idleB', 'stepR'];
    const rowConfigs: Array<{ row: number; dir: 'front' | 'side' | 'back'; mirrorX?: boolean }> = [
      { row: 0, dir: 'front' },
      { row: 1, dir: 'side', mirrorX: false },
      { row: 2, dir: 'side', mirrorX: true },
      { row: 3, dir: 'back' },
    ];

    for (const cfg of rowConfigs) {
      for (let col = 0; col < COLS; col++) {
        const phase = phases[col];
        const bobY = phase === 'stepL' || phase === 'stepR' ? -1 : phase === 'idleB' ? 1 : 0;
        const fb = new PixelFrameBuffer();

        drawBody(fb, pal, gear, cfg.dir, phase);
        drawHead(fb, pal, gear, cfg.dir, bobY, appearance.mascara);
        fb.applyOutline(pal.outline);

        fb.paintToCanvases(colorCtx, normalCtx, col * FRAME_W, cfg.row * FRAME_H, Boolean(cfg.mirrorX));
      }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;

    const normalMap = new THREE.CanvasTexture(normalCanvas);
    normalMap.magFilter = THREE.NearestFilter;
    normalMap.minFilter = THREE.NearestFilter;
    normalMap.generateMipmaps = false;
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.colorSpace = THREE.NoColorSpace;
    normalMap.needsUpdate = true;

    const bundle = { map, normalMap };
    this.cache.set(key, bundle);
    return bundle;
  }

  public static createDollSpriteSheet(
    appearance: DollAppearance = DEFAULT_DOLL_APPEARANCE,
    equipped?: EquippedDollSlots
  ): THREE.CanvasTexture {
    return this.createDollSpriteSheetBundle(appearance, equipped).map;
  }
}
