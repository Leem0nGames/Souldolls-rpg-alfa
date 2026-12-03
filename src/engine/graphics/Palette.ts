/**
 * SOULDOLLS · Crónicas de Vellumbra — Paleta Oficial de 64 Casillas
 *
 * 10 familias cromáticas con regla estricta: nunca negro puro (#000000) ni blanco puro (#ffffff) en UI.
 * Proporción en pantalla: 60% Noche/Violeta · 20% Ámbar/Madera · 12% Hueso · 8% Hilo/Bruma.
 */

export const PALETTE = {
  // 1. Core Brand Colors
  BRAND: {
    CRYPT_INK: '#14111c',       // Noche (fondo de panel y lectura)
    SMOKED_WOOD: '#2a1f2d',     // Humo de noche
    OLD_BRONZE: '#8a6a3b',      // Bronce
    RESONANT_GOLD: '#e8b84a',   // Ámbar vela (corazón cálido)
    PORCELAIN: '#f1e6c8',       // Hueso (texto principal y porcelana)
    KI_CYAN: '#5fe4d3',         // Bruma turquesa
    SOUL_VIOLET: '#9b6bff',     // Violeta alma
    RIFT_CRIMSON: '#c2234b',    // Carmesí hilo rojo
    PORCELAIN_PINK: '#ff8eb9',  // Rosa hilo
  },

  // 2. Noche y Neutros
  NEUTRAL: {
    VOID_BLACK: '#0b090e',      // Noche profunda (sombras duras, nunca #000000)
    ABYSS_INK: '#0b090e',       // Noche profunda
    ASH_PURPLE: '#3d3242',      // Ceniza
    COLD_STONE: '#6b5c6f',      // Piedra
    BONE_GRAY: '#a79ba7',       // Niebla (texto secundario)
    WARM_WHITE: '#fff9ef',      // Porcelana clara (nunca #ffffff)
  },

  // 3. Madera, Cuero y Ámbar Vela
  WOOD: {
    DARK_OAK: '#3b2b1b',        // Roble
    BURNT_UMBER: '#5c4227',     // Sombra de madera / filete interior
    TARNISHED_GOLD: '#a67f46',  // Latón / marco exterior
    BRIGHT_BRASS: '#f4d072',    // Vela
    PALE_GOLD: '#fcecb8',       // Luz de vela / luciérnagas
    RUST: '#6f3a1b',            // Óxido
    LEATHER_BROWN: '#7a4f2d',   // Cuero
  },

  // 4. Hilo Rojo (Rojos y Rosas)
  VITALITY: {
    DRIED_BLOOD: '#490b18',
    BLOOD_MOON: '#6e0c25',
    ROSEWOOD: '#911934',
    RUBY_GLOW: '#e33e66',
    CORAL_RED: '#f06060',
    PEACH_BLUSH: '#ffb3cf',
    PALE_ROSE: '#ffd6e4',
    CHERRY_BLOSSOM: '#ffecf2',
  },

  // 5. Violeta Alma
  ARCANE: {
    NIGHTSHADE: '#24123a',
    DEEP_AMETHYST: '#3c1c6f',
    ROYAL_PURPLE: '#5d329e',
    ARCANE_LILAC: '#7f4ad6',
    ETHEREAL_ORCHID: '#b791ff',
    GHOST_VIOLET: '#d1befe',
    LAVENDER_MIST: '#f3effe',
    HEX_PURPLE: '#6c3b8a',
  },

  // 6. Bruma Turquesa
  AETHER: {
    DARK_SLATE: '#1b2b2b',
    DEEP_ABYSS: '#123f3c',
    OCEANIC_TEAL: '#1f6c66',
    VIBRANT_AQUA: '#32a89c',
    NEON_MINT: '#85e9dd',
    ICE_CYAN: '#b7f4ed',
    FROSTED_GLASS: '#d8fbf7',
    EMERALD: '#2d8b56',
  },

  // 7. Musgo, Piedra y Entorno
  NATURE: {
    PITCH_BLACK_GREEN: '#10150e',
    FOREST_GREEN: '#2a3c24',
    OLIVE_DRAB: '#4c5c37',
    MOSS_GREEN: '#7a8a3f',
    DIRT_BROWN: '#443321',
    STONE_SHADOW: '#2f3640',
    STONE_MID: '#4c5564',
    STONE_HIGHLIGHT: '#6b778d',
    SAND_DESERT: '#c2a77c',
    WOOD_HIGHLIGHT: '#9e7d5a',
  },

  // 8. Señales (solo interfaz y depuración)
  UI: {
    DANGER: '#fe0000',
    WARNING: '#ffaa01',
    SUCCESS: '#00e739',
    MANA_INFO: '#0077ff',
    POISON: '#9000ff',
    GOLD: '#fed700',
    PURE_WHITE: '#fff9ef',
  },
} as const;

export type PaletteCategory = keyof typeof PALETTE;

export function getPaletteColor(category: PaletteCategory, color: string): string {
  const cat = PALETTE[category] as Record<string, string>;
  return cat[color] || '#9b6bff';
}
