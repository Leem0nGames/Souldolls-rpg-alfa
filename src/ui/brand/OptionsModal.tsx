import React from 'react';
import {
  AccessibilityOptions,
  PanelFrame,
  TextScaleOption,
  WaxButton,
} from './VellumbraUIKit';
import { X } from 'lucide-react';

interface OptionsModalProps {
  options: AccessibilityOptions;
  onChange: (next: AccessibilityOptions) => void;
  onClose: () => void;
}

/**
 * Opciones y Accesibilidad de la Biblia de Marca adaptada a móviles.
 */
export const OptionsModal: React.FC<OptionsModalProps> = ({
  options,
  onChange,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 sd-dvh-screen bg-[#0b090e]/88 flex items-center justify-center p-3 md:p-4">
      <PanelFrame
        laceCorners
        className="w-full max-w-md max-h-[90dvh] flex flex-col"
        title="OPCIONES Y ACCESIBILIDAD"
        rightHeaderSlot={
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#a79ba7] hover:text-[#fff9ef] cursor-pointer"
            aria-label="Cerrar opciones"
          >
            <X className="w-5 h-5" />
          </button>
        }
      >
        <div className="p-4 sm:p-5 space-y-3 font-manda overflow-y-auto sd-scroll-touch">
          {/* Reducir destellos */}
          <div className="flex items-center justify-between gap-3 min-h-[56px]">
            <div className="min-w-0">
              <div className="text-base sm:text-lg text-[#f1e6c8]">Reducir destellos</div>
              <div className="text-xs text-[#a79ba7] leading-snug">
                Desactiva brillos intensos y flashes de combate.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={options.reduceFlashes}
              aria-label="Reducir destellos"
              onClick={() =>
                onChange({ ...options, reduceFlashes: !options.reduceFlashes })
              }
              className="relative w-16 h-9 cursor-pointer shrink-0"
              style={{
                backgroundColor: options.reduceFlashes ? '#1f6c66' : '#3d3242',
                border: `4px solid ${
                  options.reduceFlashes ? '#123f3c' : '#2a1f2d'
                }`,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  left: options.reduceFlashes ? undefined : 4,
                  right: options.reduceFlashes ? 4 : undefined,
                  width: 20,
                  height: 20,
                  backgroundColor: options.reduceFlashes ? '#f1e6c8' : '#a79ba7',
                }}
              />
            </button>
          </div>

          {/* Modo daltónico */}
          <div className="flex items-center justify-between gap-3 min-h-[56px] border-t-2 border-[#2a1f2d] pt-3">
            <div className="min-w-0">
              <div className="text-base sm:text-lg text-[#f1e6c8]">Modo daltónico</div>
              <div className="text-xs text-[#a79ba7] leading-snug">
                Refuerza etiquetas textuales en barras y elementos.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={options.colorblindMode}
              aria-label="Modo daltónico"
              onClick={() =>
                onChange({ ...options, colorblindMode: !options.colorblindMode })
              }
              className="relative w-16 h-9 cursor-pointer shrink-0"
              style={{
                backgroundColor: options.colorblindMode ? '#1f6c66' : '#3d3242',
                border: `4px solid ${
                  options.colorblindMode ? '#123f3c' : '#2a1f2d'
                }`,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  left: options.colorblindMode ? undefined : 4,
                  right: options.colorblindMode ? 4 : undefined,
                  width: 20,
                  height: 20,
                  backgroundColor: options.colorblindMode ? '#f1e6c8' : '#a79ba7',
                }}
              />
            </button>
          </div>

          {/* Tamaño de texto */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[56px] border-t-2 border-[#2a1f2d] pt-3">
            <div className="text-base sm:text-lg text-[#f1e6c8]">Tamaño de texto</div>
            <div className="flex">
              {(['100', '125', '150'] as TextScaleOption[]).map((scale) => {
                const active = options.textScale === scale;
                return (
                  <button
                    key={scale}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...options, textScale: scale })}
                    className="h-11 w-14 font-susurra text-xs cursor-pointer"
                    style={{
                      backgroundColor: active ? '#5d329e' : '#24123a',
                      border: `3px solid ${active ? '#e8b84a' : '#3d3242'}`,
                      color: active ? '#fff9ef' : '#a79ba7',
                    }}
                  >
                    {scale}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3">
            <WaxButton variant="crimson" onClick={onClose} className="w-full min-h-[48px] py-2.5">
              Guardar y Cerrar
            </WaxButton>
          </div>
        </div>
      </PanelFrame>
    </div>
  );
};
