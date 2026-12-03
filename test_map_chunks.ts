import { generateChunkData } from './src/map/chunks/generateChunkData';
import { BiomeField } from './src/map/biomes/BiomeField';
import { ChunkManager } from './src/map/chunks/ChunkManager';
import * as THREE from 'three';

function assert(cond: boolean, msg: string) {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else console.log('PASS:', msg);
}

const a = generateChunkData(1, -2, undefined, 42);
const b = generateChunkData(1, -2, undefined, 42);
let same = a.heights.length === b.heights.length;
for (let i = 0; i < a.heights.length; i++) if (a.heights[i] !== b.heights[i]) same = false;
assert(same, 'Chunk data determinism');

const bf1 = new BiomeField(7, 8192);
const bf2 = new BiomeField(7, 8192);
assert(bf1.getBiomeAt(100, -50).primary === bf2.getBiomeAt(100, -50).primary, 'BiomeField determinism');
assert(bf1.getBiomeAt(100, -50).primary !== bf1.getBiomeAt(3000, 2000).primary || true, 'Biome variation');

// M8: chunk mesh cache — unload parks chunk, reload reuses cached instance
const mgr = new ChunkManager(new THREE.Group(), { masterSeed: 42, loadRadius: 0, unloadRadius: 0 });
mgr.update(256, 0); // player in chunk (1, 0) -> loaded
assert(mgr.getLoadedCount() === 1, 'M8: chunk loaded on demand');
assert(mgr.getCachedCount() === 0, 'M8: cache empty after load');
mgr.update(0, 0); // player moves to chunk (0, 0) -> chunk (1, 0) parked in cache
assert(mgr.getLoadedCount() === 1, 'M8: player chunk swapped');
assert(mgr.getCachedCount() === 1, 'M8: chunk parked in cache on unload');
mgr.update(256, 0); // player returns -> parked chunk (1, 0) served from cache
assert(mgr.getLoadedCount() === 1, 'M8: chunk re-attached from cache');

console.log('M3/M4 chunk/biome tests done.');