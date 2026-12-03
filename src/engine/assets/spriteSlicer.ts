/**
 * Frame-slicing utility for spritesheets.
 * Automatically calculates grid columns, rows, and frame dimensions based on total image dimensions.
 */

export interface SpriteGrid {
  cols: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
}

export function calculateSpriteGrid(
  imageWidth: number,
  imageHeight: number,
  preferredCols = 4,
  preferredRows = 4
): SpriteGrid {
  let cols = preferredCols;
  let rows = preferredRows;

  if (imageWidth > 0 && imageHeight > 0) {
    // Heuristics for standard RPG Maker / pixel-art sheets
    if (imageWidth % 4 === 0 && imageHeight % 4 === 0) {
      cols = 4;
      rows = 4;
    } else if (imageWidth % 3 === 0 && imageHeight % 4 === 0) {
      cols = 3;
      rows = 4;
    } else if (imageWidth % 8 === 0 && imageHeight % 8 === 0) {
      cols = 8;
      rows = 8;
    } else if (imageWidth === imageHeight) {
      cols = 4;
      rows = 4;
    }
  }

  const frameWidth = Math.max(1, Math.floor(imageWidth / cols));
  const frameHeight = Math.max(1, Math.floor(imageHeight / rows));

  return { cols, rows, frameWidth, frameHeight };
}
