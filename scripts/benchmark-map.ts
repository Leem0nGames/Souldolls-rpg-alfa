import * as THREE from 'three';
import { performance } from 'perf_hooks';
import { Heightfield } from '../src/map/heightfield/Heightfield';
import { BiomeField } from '../src/map/biomes/BiomeField';
import { generateChunkData } from '../src/map/chunks/generateChunkData';
import { buildChunkMesh } from '../src/map/chunks/ChunkMesher';
import { DEFAULT_CHUNK_CONFIG } from '../src/map/chunks/ChunkTypes';
import { MapEngine } from '../src/map/MapEngine';

function fmt(n: number, digits = 2): string {
  return n.toFixed(digits);
}

async function runBenchmark() {
  const SEED = 133742;
  const WORLD_SIZE = 8192;

  console.log('====================================================');
  console.log('SOULDOLLS MAP ENGINE — M7b BENCHMARK SUITE');
  console.log('====================================================');

  // 1. Heightfield sampling throughput
  const hf = new Heightfield({ worldSize: WORLD_SIZE, masterSeed: SEED });
  const heightSamples = 50_000;
  let sink = 0;
  const tH0 = performance.now();
  for (let i = 0; i < heightSamples; i++) {
    const x = ((i * 73) % WORLD_SIZE) - WORLD_SIZE / 2;
    const z = ((i * 137) % WORLD_SIZE) - WORLD_SIZE / 2;
    sink += hf.getHeightAt(x, z);
  }
  const tH1 = performance.now();
  const heightMs = tH1 - tH0;
  const heightRate = (heightSamples / heightMs) * 1000;

  // 2. BiomeField Voronoi query throughput
  const bf = new BiomeField(SEED, WORLD_SIZE);
  const biomeSamples = 50_000;
  const tB0 = performance.now();
  for (let i = 0; i < biomeSamples; i++) {
    const x = ((i * 89) % WORLD_SIZE) - WORLD_SIZE / 2;
    const z = ((i * 193) % WORLD_SIZE) - WORLD_SIZE / 2;
    sink += bf.getBiomeAt(x, z).blend;
  }
  const tB1 = performance.now();
  const biomeMs = tB1 - tB0;
  const biomeRate = (biomeSamples / biomeMs) * 1000;

  // 3. Chunk generation (5x5 window = 25 chunks)
  const chunksToGen: Array<[number, number]> = [];
  for (let cx = -2; cx <= 2; cx++) {
    for (let cz = -2; cz <= 2; cz++) {
      chunksToGen.push([cx, cz]);
    }
  }
  const chunkDatas = [];
  let totalPlacements = 0;
  const tC0 = performance.now();
  for (const [cx, cz] of chunksToGen) {
    const data = generateChunkData(cx, cz, DEFAULT_CHUNK_CONFIG, SEED);
    chunkDatas.push(data);
    totalPlacements += data.placements.length;
  }
  const tC1 = performance.now();
  const chunkGenMs = tC1 - tC0;
  const avgChunkMs = chunkGenMs / chunksToGen.length;

  // 4. Chunk mesher per LOD (high=1, med=2, low=4)
  const sampleData = chunkDatas[12]; // center chunk (0, 0)
  const lodStats: Array<{ lod: string; ms: number; verts: number; tris: number }> = [];
  for (const [lod, stride] of [
    ['high', 1],
    ['med', 2],
    ['low', 4],
  ] as const) {
    const tM0 = performance.now();
    const mesh = buildChunkMesh(sampleData, stride);
    const tM1 = performance.now();
    const verts = mesh.geometry.attributes.position.count;
    const tris = (mesh.geometry.index?.count ?? 0) / 3;
    lodStats.push({ lod, ms: tM1 - tM0, verts, tris });
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }

  // 5. MapEngine streaming + FloatingOrigin rebase
  const scene = new THREE.Scene();
  const mapEngine = new MapEngine({ scene, masterSeed: SEED, worldSize: WORLD_SIZE });
  const tE0 = performance.now();
  mapEngine.update(0, 0);
  const tE1 = performance.now();
  const initialStreamMs = tE1 - tE0;
  const loadedChunks = mapEngine.chunks.getLoadedCount();

  // Trigger rebase (> 1000m threshold)
  const tR0 = performance.now();
  const rebased = mapEngine.floatingOrigin.maybeRebase(new THREE.Vector3(1500, 0, -1200));
  const tR1 = performance.now();

  // Estimate draw calls for 9x9 loaded window: 1 terrain mesh + ~3 instanced vegetation batches per chunk
  const estTerrainDrawCalls = loadedChunks;
  const estInstancedBatches = Math.round(loadedChunks * 2.5);
  const estTotalDrawCalls = estTerrainDrawCalls + estInstancedBatches;

  console.log(`Heightfield (${heightSamples} samples): ${fmt(heightMs)} ms (${Math.round(heightRate).toLocaleString()} samples/s)`);
  console.log(`BiomeField (${biomeSamples} samples):   ${fmt(biomeMs)} ms (${Math.round(biomeRate).toLocaleString()} queries/s)`);
  console.log(`Chunk Gen (${chunksToGen.length} chunks):      ${fmt(chunkGenMs)} ms total (${fmt(avgChunkMs)} ms/chunk, avg ${fmt(totalPlacements / chunksToGen.length, 1)} props/chunk)`);
  for (const l of lodStats) {
    console.log(`ChunkMesh [${l.lod.padEnd(4)}]:           ${fmt(l.ms, 3)} ms | ${l.verts} verts | ${l.tris} tris`);
  }
  console.log(`MapEngine initial stream:    ${fmt(initialStreamMs)} ms | ${loadedChunks} chunks loaded`);
  console.log(`FloatingOrigin rebase:       ${rebased ? 'YES' : 'NO'} in ${fmt(tR1 - tR0, 3)} ms | worldRoot=(${mapEngine.floatingOrigin.worldRoot.position.x}, ${mapEngine.floatingOrigin.worldRoot.position.z})`);
  console.log(`Estimated draw calls (${loadedChunks} ch): ~${estTotalDrawCalls} (< 200 budget: ${estTotalDrawCalls < 200 ? 'PASS' : 'OVER'})`);
  console.log(`Checksum sink:               ${fmt(sink, 4)}`);

  mapEngine.chunks.dispose();
}

runBenchmark().catch((err) => {
  console.error('Benchmark error:', err);
  process.exit(1);
});
