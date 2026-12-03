/**
 * CoSprite-style VFX PNG compiler CLI (analogous to CoSprite's bin/sprite.mjs render).
 *
 * Compiles every layered VFX sprite specification in src/engine/vfx/CoSpriteVfxSpec.ts
 * into real pixel-art PNG sprite sheets under public/assets/vfx/ plus a CoSprite-style
 * JSON manifest describing frames, layers, and playback parameters.
 *
 * Usage:
 *   npm run vfx:build
 */
import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';
import { VFX_DOCS, VfxSpriteId, compileVfxToRgba } from '../src/engine/vfx/CoSpriteVfxSpec';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'vfx');

async function main(): Promise<void> {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const manifest: Record<string, unknown> = {
    format: 'cosprite-vfx-sheet-v1',
    generatedBy: 'scripts/generate-vfx-sprites.ts',
    sprites: {} as Record<string, unknown>,
  };

  const ids = Object.keys(VFX_DOCS) as VfxSpriteId[];
  for (const id of ids) {
    const doc = VFX_DOCS[id];
    const rgba = compileVfxToRgba(id);
    const pngPath = path.join(OUT_DIR, `${id}.png`);

    await sharp(rgba.data, {
      raw: {
        width: rgba.width,
        height: rgba.height,
        channels: 4,
      },
    })
      .png({ compressionLevel: 9 })
      .toFile(pngPath);

    (manifest.sprites as Record<string, unknown>)[id] = {
      ...doc,
      file: `/assets/vfx/${id}.png`,
      sheetWidth: rgba.width,
      sheetHeight: rgba.height,
    };

    console.log(
      `[vfx:build] Compiled ${id}.png (${rgba.width}x${rgba.height}, ${doc.frameCount} frames @ ${doc.fps}fps)`
    );
  }

  const manifestPath = path.join(OUT_DIR, 'vfx_manifest.sprite.json');
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`[vfx:build] Manifest written to ${path.relative(ROOT, manifestPath)}`);
}

main().catch((err) => {
  console.error('[vfx:build] Error compiling VFX sprite sheets:', err);
  process.exit(1);
});
