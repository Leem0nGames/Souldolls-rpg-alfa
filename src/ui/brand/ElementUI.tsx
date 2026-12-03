import React from 'react';
import { ELEMENT_MAP, ElementId } from '../../engine/magic/Elements';

interface ElementIconProps {
  elementId: ElementId;
  size?: number;
  strokeWidth?: number;
}

export const ElementIcon: React.FC<ElementIconProps> = ({
  elementId,
  size = 20,
  strokeWidth = 2.2,
}) => {
  const def = ELEMENT_MAP[elementId];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={def.main}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={def.iconPath} />
    </svg>
  );
};

interface ElementChipProps {
  elementId: ElementId;
  size?: 'sm' | 'md';
  showTag?: boolean;
  className?: string;
}

/**
 * Chip elemental oficial: el color nunca va solo (siempre ícono SVG + nombre).
 */
export const ElementChip: React.FC<ElementChipProps> = ({
  elementId,
  size = 'md',
  showTag = false,
  className = '',
}) => {
  const def = ELEMENT_MAP[elementId];
  const isSm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-manda font-semibold whitespace-nowrap shrink-0 ${
        isSm ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      } ${className}`}
      style={{
        backgroundColor: def.deep,
        border: `3px solid ${def.main}`,
        color: '#f1e6c8',
      }}
    >
      <ElementIcon elementId={elementId} size={isSm ? 14 : 18} />
      <span>{def.name}</span>
      {showTag && (
        <span className="font-susurra text-[10px] text-[#e8b84a] ml-0.5">
          [{def.name.slice(0, 3)}]
        </span>
      )}
    </span>
  );
};
