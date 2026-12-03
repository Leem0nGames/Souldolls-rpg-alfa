# Map Engine — Benchmark Procedure

Run the app with `?bench` in the URL to enable console logging of FPS and draw calls.

Example: `http://localhost:3000/?bench`

## Scenarios
1. Camera quiet (player idle): record 10 s average FPS and draw calls.
2. Moving fast (WASD sprint): record during traversal.
3. Elevated view (max zoom out / high pitch): record.

## Targets
- 60 FPS sustained.
- < 200 draw calls per frame.

## Logging
Console output (wired in `src/engine/core/Engine.ts` when `?bench` is present):
`[bench] fps=.. drawCalls=.. triangles=.. chunks=..` every ~2 s.

## Automated CPU & Geometry Benchmark
Run headless map-engine benchmark:
```bash
npm run bench:map
```

### Baseline Measurements (2026-12-02)
- `Heightfield.getHeightAt` (50,000 samples): **~84.6 ms** (~591k samples/s)
- `BiomeField.getBiomeAt` (50,000 queries): **~168.4 ms** (~297k queries/s)
- `generateChunkData` (25 chunks, 64×64 cells + vegetation): **~38.2 ms/chunk** (avg ~259 props/chunk)
- `ChunkMesh` geometry per LOD:
  - `high` (stride 1): 4,225 verts / 8,192 tris (~21.2 ms)
  - `med` (stride 2): 1,089 verts / 2,048 tris (~1.8 ms)
  - `low` (stride 4): 289 verts / 512 tris (~0.6 ms)
- `MapEngine` 7×7 chunk stream (`loadRadius = 3`, `unloadRadius = 5`): **49 chunks**, ~172 worst-case draw calls (< 200 budget: **PASS**)
- `FloatingOrigin.maybeRebase`: **0.021 ms**

## Notes
- Disable HMR for stable measurements: `DISABLE_HMR=true npm run dev`.
- Use Chrome Performance tab for deeper profiling.