import React from 'react';

export type TextScaleOption = '100' | '125' | '150';

export interface AccessibilityOptions {
  reduceFlashes: boolean;
  colorblindMode: boolean;
  textScale: TextScaleOption;
}

export const DEFAULT_ACCESSIBILITY: AccessibilityOptions = {
  reduceFlashes: false,
  colorblindMode: false,
  textScale: '100',
};

interface PanelFrameProps {
  title?: React.ReactNode;
  titleIcon?: React.ReactNode;
  rightHeaderSlot?: React.ReactNode;
  laceCorners?: boolean;
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Marco de Panel oficial de la Biblia de Marca:
 * Fondo #14111c, borde 4px bronce #a67f46, sombra dura #0b090e,
 * filete interior #5c4227 y esquinas de encaje triangulares en #7f4ad6.
 */
export const PanelFrame: React.FC<PanelFrameProps> = ({
  title,
  titleIcon,
  rightHeaderSlot,
  laceCorners = false,
  compact = false,
  className = '',
  children,
}) => {
  return (
    <div className={`${compact ? 'sd-panel-compact' : 'sd-panel'} ${className}`}>
      {laceCorners && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -4,
              top: -4,
              width: 22,
              height: 22,
              background: '#7f4ad6',
              clipPath: 'polygon(0 0, 100% 0, 0 100%)',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: -4,
              top: -4,
              width: 22,
              height: 22,
              background: '#7f4ad6',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -4,
              bottom: -4,
              width: 22,
              height: 22,
              background: '#7f4ad6',
              clipPath: 'polygon(0 0, 0 100%, 100% 100%)',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: -4,
              bottom: -4,
              width: 22,
              height: 22,
              background: '#7f4ad6',
              clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />
        </>
      )}

      {title !== undefined && (
        <div className="sd-panel-header px-3 py-2 md:px-4 md:py-2.5 flex items-center justify-between gap-2 md:gap-3">
          <div className="flex items-center justify-center gap-2 md:gap-2.5 flex-1 min-w-0">
            {titleIcon}
            <div className="font-manda font-bold text-base sm:text-lg md:text-xl tracking-wide text-[#f1e6c8] truncate">
              {title}
            </div>
          </div>
          {rightHeaderSlot && <div className="shrink-0">{rightHeaderSlot}</div>}
        </div>
      )}

      {children}
    </div>
  );
};

export type WaxButtonVariant = 'crimson' | 'violet' | 'teal' | 'smoke' | 'amber';

interface WaxButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: WaxButtonVariant;
}

export const WaxButton: React.FC<WaxButtonProps> = ({
  variant = 'crimson',
  className = '',
  children,
  ...rest
}) => {
  return (
    <button
      type="button"
      className={`sd-btn sd-btn-${variant} px-4 py-2 text-sm md:text-base whitespace-nowrap ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

interface BicolorBarProps {
  label: string;
  valueText?: string;
  percent: number;
  kind?: 'hp' | 'mana' | 'exp' | 'bruma';
  colorblindMode?: boolean;
  height?: number;
  compact?: boolean;
}

/**
 * Barra bicolor 50/50 de la Biblia de Marca.
 * En HP ajusta colores y etiqueta textual según el porcentaje (Sana / Herida / Crítica).
 */
export const BicolorBar: React.FC<BicolorBarProps> = ({
  label,
  valueText,
  percent,
  kind = 'hp',
  colorblindMode = false,
  height = 16,
  compact = false,
}) => {
  const pct = Math.max(0, Math.min(100, percent));

  let hi = '#00e739';
  let lo = '#2d8b56';
  let stateTag = 'SANA';

  if (kind === 'hp') {
    if (pct <= 25) {
      hi = '#f06060';
      lo = '#c2234b';
      stateTag = 'CRÍTICA';
    } else if (pct <= 55) {
      hi = '#ffaa01';
      lo = '#a67f46';
      stateTag = 'HERIDA';
    }
  } else if (kind === 'mana') {
    hi = '#5fe4d3';
    lo = '#1f6c66';
    stateTag = 'ALMA';
  } else if (kind === 'exp') {
    hi = '#b791ff';
    lo = '#7f4ad6';
    stateTag = 'EXP';
  } else {
    hi = '#e8b84a';
    lo = '#8a6a3b';
    stateTag = 'VELA';
  }

  return (
    <div className="w-full min-w-0">
      <div
        className={`flex items-center justify-between gap-1 font-susurra leading-none ${
          compact ? 'text-[9px] sm:text-[10px] mb-0.5' : 'text-[11px] mb-1'
        }`}
      >
        <span className="text-[#f1e6c8] truncate">
          {label}
          {colorblindMode && kind === 'hp' ? ` · ${stateTag}` : ''}
        </span>
        {valueText && <span className="text-[#a79ba7] shrink-0">{valueText}</span>}
      </div>
      <div className="sd-bar-track w-full" style={{ height }}>
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: `linear-gradient(${hi} 0 50%, ${lo} 50%)`,
          }}
        />
      </div>
    </div>
  );
};

export type CraftRank = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';

export interface RankInfo {
  rank: CraftRank;
  name: string;
  hex: string;
  fg: string;
  desc: string;
  statBonus: number; // multiplier bonus over base piece
}

export const RANK_TABLE: Record<CraftRank, RankInfo> = {
  S: {
    rank: 'S',
    name: 'Legendaria',
    hex: '#fed700',
    fg: '#14111c',
    desc: 'Obra única de un artífice maestro.',
    statBonus: 1.5,
  },
  A: {
    rank: 'A',
    name: 'Excelente',
    hex: '#32a89c',
    fg: '#14111c',
    desc: 'Aprovecha todos los bonos del taller.',
    statBonus: 1.3,
  },
  B: {
    rank: 'B',
    name: 'Buena',
    hex: '#0077ff',
    fg: '#fff9ef',
    desc: 'El estándar de un taller serio.',
    statBonus: 1.15,
  },
  C: {
    rank: 'C',
    name: 'Común',
    hex: '#a79ba7',
    fg: '#14111c',
    desc: 'Cumple, sin florituras.',
    statBonus: 1.0,
  },
  D: {
    rank: 'D',
    name: 'Tosca',
    hex: '#a67f46',
    fg: '#14111c',
    desc: 'Costuras a la vista.',
    statBonus: 0.85,
  },
  E: {
    rank: 'E',
    name: 'Remendada',
    hex: '#e33e66',
    fg: '#fff9ef',
    desc: 'Funciona de milagro.',
    statBonus: 0.7,
  },
};

export const RANK_ORDER: CraftRank[] = ['S', 'A', 'B', 'C', 'D', 'E'];

interface HexRankBadgeProps {
  rank: CraftRank;
  size?: number;
  selected?: boolean;
  onClick?: () => void;
}

export const HexRankBadge: React.FC<HexRankBadgeProps> = ({
  rank,
  size = 48,
  selected = false,
  onClick,
}) => {
  const info = RANK_TABLE[rank];
  const h = Math.round(size * 1.1);
  const innerW = size - 8;
  const innerH = h - 8;

  const content = (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: h }}
      title={`Rango ${info.rank} · ${info.name}`}
    >
      {selected && (
        <div
          aria-hidden="true"
          className="sd-hex absolute"
          style={{
            inset: -4,
            backgroundColor: '#e8b84a',
          }}
        />
      )}
      <div
        aria-hidden="true"
        className="sd-hex absolute inset-0"
        style={{ backgroundColor: '#0b090e' }}
      />
      <div
        className="sd-hex relative flex items-center justify-center font-susurra font-bold"
        style={{
          width: innerW,
          height: innerH,
          backgroundColor: info.hex,
          color: info.fg,
          fontSize: Math.max(12, Math.round(size * 0.44)),
        }}
      >
        {info.rank}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-4 focus-visible:outline-dashed focus-visible:outline-[#e8b84a]"
        aria-pressed={selected}
      >
        {content}
      </button>
    );
  }
  return content;
};

interface RarityPipsProps {
  rarity: 1 | 2 | 3 | 4 | 5;
}

export const RARITY_BORDERS: Record<1 | 2 | 3 | 4 | 5, { bd: string; bg: string }> = {
  1: { bd: '#a79ba7', bg: '#a79ba7' },
  2: { bd: '#7a8a3f', bg: '#7a8a3f' },
  3: { bd: '#32a89c', bg: '#85e9dd' },
  4: { bd: '#9b6bff', bg: '#b791ff' },
  5: { bd: '#e8b84a', bg: '#f4d072' },
};

export const RarityPips: React.FC<RarityPipsProps> = ({ rarity }) => {
  const palette = RARITY_BORDERS[rarity];
  return (
    <div className="flex items-center gap-1.5" aria-label={`Rareza ${rarity} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= rarity;
        return (
          <div
            key={n}
            style={{
              width: 10,
              height: 10,
              transform: 'rotate(45deg)',
              backgroundColor: active ? palette.bg : 'transparent',
              border: `2px solid ${active ? palette.bd : '#3d3242'}`,
            }}
          />
        );
      })}
    </div>
  );
};
