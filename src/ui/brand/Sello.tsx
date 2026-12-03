import React, { useMemo } from 'react';

interface SelloProps {
  /** Pixel scale factor (multiples of 16px: 1=16px, 2=32px, 3=48px, 4=64px, 6=96px). */
  px?: number;
  className?: string;
}

const SELLO_GRID = [
  '....KKKKKKKK....',
  '..KKhhRRRRRRKK..',
  '.KhhRRRRRRRNNrK.',
  '.KhRRRRRRRNAArK.',
  'KKhRRRRRRNRRAArK',
  'KhRRRRRRNRRRRArK',
  'KhRRRRRNRRRRAArK',
  'KhRRRRNRRRRAARrK',
  'KRRRRNRRRRAARRrK',
  'KRRRNRRRAARRRRrK',
  'KRRNRRRARRRRRrrK',
  '.KNRRRSARRRRrrK.',
  '.KRRRRRRRRRrrK..',
  '..KKRRRRRRrrKK..',
  '....KKrrrrKK....',
  '......KKKK......',
].map((s) => s.padEnd(16, '.').slice(0, 16));

const SELLO_PAL: Record<string, string> = {
  K: '#0b090e',
  R: '#c2234b',
  r: '#911934',
  h: '#e33e66',
  N: '#f1e6c8',
  A: '#e8b84a',
  S: '#5fe4d3',
};

/**
 * Sello de Cera y Hilo oficial (16×16 píxeles escalado por múltiplos enteros).
 */
export const Sello: React.FC<SelloProps> = ({ px = 4, className = '' }) => {
  const scale = Math.max(1, Math.round(px));
  const size = 16 * scale;

  const rows = useMemo(() => {
    return SELLO_GRID.map((rowStr) => {
      const runs: Array<{ w: number; c: string }> = [];
      let cur = rowStr[0];
      let count = 0;
      for (let i = 0; i < rowStr.length; i++) {
        const ch = rowStr[i];
        if (ch === cur) {
          count++;
        } else {
          runs.push({ w: count * scale, c: SELLO_PAL[cur] || 'transparent' });
          cur = ch;
          count = 1;
        }
      }
      runs.push({ w: count * scale, c: SELLO_PAL[cur] || 'transparent' });
      return runs;
    });
  }, [scale]);

  return (
    <div
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size, flex: 'none', imageRendering: 'pixelated' }}
    >
      {rows.map((runs, rIdx) => (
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
  );
};
