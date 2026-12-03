import React, { useMemo } from 'react';

export type DollVestido = 'lirio' | 'granate' | 'musgo' | 'noche';
export type DollCabello = 'ciruela' | 'hueso' | 'vino' | 'noche';

export interface DollAppearance {
  alma: string;
  vestido: DollVestido;
  cabello: DollCabello;
  mascara: boolean;
}

interface DollSpriteProps {
  px?: number;
  alma?: string;
  vestido?: DollVestido;
  cabello?: DollCabello;
  mascara?: boolean;
  reduceFlash?: boolean;
  className?: string;
}

// Mitad izquierda del sprite (24 × 46). La derecha se genera en espejo exacto de Doll.dc.html.
const DOLL_HALF = [
  '......KKKKKK',
  '....KKBBBBBB',
  '...KBBbbbbBB',
  '..KBBbBBBBBB',
  '..KBBBBBBBBB',
  '.KBLLLLLLLLL',
  '.KLlHHHHHHHH',
  '.KLHHHhHHHHH',
  '.KLHHhPPPPPP',
  '.KLHHhPPPPPP',
  '.KLHHhPeeePP',
  '.KLHHhPEWEPP',
  '.KLHHhPEEEPP',
  '.KLHHhPpPPPP',
  '.KLHHhPPPPPM',
  '..KHHhKPPPPP',
  '..KHHhhKKPPP',
  '..KHHhhhhKPP',
  '..KHHhhhKLLL',
  '..KHHhhKLLRR',
  '...KKKDDDDrR',
  '..KDDKDDvDcc',
  '..KDdKDDvcCC',
  '..KdDKDDvcCC',
  '..KTTKDDvDcc',
  '..KPpKDDvDDD',
  '..KPpKqQQQQQ',
  '..KTTKDDDvDD',
  '..KPPKDDDvDD',
  '...KKDDDDvDD',
  '...KDDDDDvDD',
  '..KDDdDDDvDD',
  '..KDdDDDDvDD',
  '.KDdDDDDDvDD',
  '.KLLLLLLLLLL',
  '.KlLlLlLlLlL',
  '..KKKKKKKKKK',
  '......KSSSK.',
  '......KsssK.',
  '......KTTTK.',
  '......KsssK.',
  '......KSSSK.',
  '......KsssK.',
  '.....KOOOoK.',
  '.....KOOOOK.',
  '.....KKKKKK.',
];

const VESTIDO_PAL: Record<DollVestido, [string, string, string]> = {
  lirio: ['#5d329e', '#3c1c6f', '#7f4ad6'],
  granate: ['#911934', '#6e0c25', '#c2234b'],
  musgo: ['#4c5c37', '#2a3c24', '#7a8a3f'],
  noche: ['#2a1f2d', '#14111c', '#3d3242'],
};

const CABELLO_PAL: Record<DollCabello, [string, string]> = {
  ciruela: ['#6c3b8a', '#3c1c6f'],
  hueso: ['#f1e6c8', '#c2a77c'],
  vino: ['#911934', '#490b18'],
  noche: ['#3d3242', '#24123a'],
};

/**
 * Componente Souldoll oficial en matriz pixelada 24×46 espejada.
 */
export const DollSprite: React.FC<DollSpriteProps> = ({
  px = 8,
  alma = '#5fe4d3',
  vestido = 'lirio',
  cabello = 'ciruela',
  mascara = false,
  reduceFlash = false,
  className = '',
}) => {
  const scale = Math.max(1, Math.round(px));

  const rendered = useMemo(() => {
    const rows = DOLL_HALF.map((s) => (s + s.split('').reverse().join('')).split(''));
    const set = (r: number, c: number, ch: string) => {
      if (rows[r]) rows[r][c] = ch;
    };

    // Mechón blanco (recuerdo de Lirio), grieta kintsugi y lazo de la cofia.
    if (cabello !== 'hueso') {
      [
        [6, 14],
        [6, 15],
        [7, 15],
        [7, 16],
      ].forEach(([r, c]) => set(r, c, 'W'));
      for (let r = 8; r <= 19; r++) set(r, 19, 'W');
    }
    set(13, 9, 'G');
    set(14, 8, 'G');
    set(15, 9, 'G');
    (
      [
        [2, 18, 'R'],
        [2, 19, 'R'],
        [3, 19, 'R'],
        [3, 20, 'R'],
        [3, 18, 'r'],
        [4, 19, 'r'],
      ] as Array<[number, number, string]>
    ).forEach(([r, c, ch]) => set(r, c, ch));

    // Máscara de tela cosida (muñecas de la Orden del Hilo Cortado).
    if (mascara) {
      for (let r = 8; r <= 15; r++) {
        for (let c = 6; c <= 17; c++) {
          const ch = rows[r][c];
          if (ch === 'P' || ch === 'G') rows[r][c] = 'm';
          else if (ch === 'p') rows[r][c] = 'n';
          else if (ch === 'M') rows[r][c] = 'T';
        }
      }
      for (let c = 7; c <= 16; c += 2) set(14, c, 'T');
      set(9, 12, 'T');
      set(9, 11, 'T');
    }

    const vCol = VESTIDO_PAL[vestido] || VESTIDO_PAL.lirio;
    const hCol = CABELLO_PAL[cabello] || CABELLO_PAL.ciruela;
    const sash = vestido === 'granate' ? ['#e8b84a', '#8a6a3b'] : ['#c2234b', '#6e0c25'];

    const pal: Record<string, string> = {
      K: '#0b090e',
      B: '#2a1f2d',
      b: '#3d3242',
      L: '#f1e6c8',
      l: '#a79ba7',
      R: '#c2234b',
      r: '#6e0c25',
      H: hCol[0],
      h: hCol[1],
      W: '#f3effe',
      P: '#fff9ef',
      p: '#ffd6e4',
      E: alma,
      e: '#24123a',
      G: '#e8b84a',
      M: '#e33e66',
      D: vCol[0],
      d: vCol[1],
      v: vCol[2],
      C: alma,
      c: '#e8b84a',
      T: '#c2234b',
      S: '#f1e6c8',
      s: '#2a1f2d',
      O: '#3b2b1b',
      o: '#7a4f2d',
      Q: sash[0],
      q: sash[1],
      m: '#c2a77c',
      n: '#9e7d5a',
    };

    return rows.map((row) => {
      const runs: Array<{ w: number; c: string }> = [];
      let cur = row[0];
      let n = 0;
      row.forEach((ch) => {
        if (ch === cur) {
          n++;
        } else {
          runs.push({ w: n * scale, c: ch === '.' ? 'transparent' : pal[ch] || 'transparent' });
          cur = ch;
          n = 1;
        }
      });
      runs.push({ w: n * scale, c: cur === '.' ? 'transparent' : pal[cur] || 'transparent' });
      return runs;
    });
  }, [scale, alma, vestido, cabello, mascara]);

  const width = 24 * scale;
  const height = DOLL_HALF.length * scale;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width,
        height,
        flex: 'none',
        imageRendering: 'pixelated',
      }}
    >
      <div style={{ position: 'relative' }}>
        {rendered.map((runs, rIdx) => (
          <div key={rIdx} style={{ display: 'flex', height: scale }}>
            {runs.map((run, cIdx) => (
              <div
                key={cIdx}
                style={{
                  flex: 'none',
                  width: run.w,
                  height: scale,
                  backgroundColor: run.c,
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Brillo de núcleo y ojos sincronizado con el alma */}
      {!reduceFlash && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 4 * scale,
              top: 15 * scale,
              width: 16 * scale,
              height: 16 * scale,
              mixBlendMode: 'screen',
              pointerEvents: 'none',
              background: `radial-gradient(circle, ${alma}66 0%, transparent 62%)`,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 5 * scale,
              top: 8.5 * scale,
              width: 14 * scale,
              height: 6 * scale,
              mixBlendMode: 'screen',
              pointerEvents: 'none',
              background: `radial-gradient(ellipse, ${alma}44 0%, transparent 70%)`,
            }}
          />
        </>
      )}
    </div>
  );
};
