# Map Engine — Progress & Harness State

Last updated: M8 chunk mesh cache delivered; M7d overworld integration complete.

## Status checklist

- [x] M0 Audit delivered (`docs/map-engine.md` §2).
- [x] M1 seeds + noise (determinism tests)
- [x] M2 heightfield (finite, falloff, macro fields)
- [x] M3 chunks (streaming, LOD, culling) + worker
- [x] M4 biomes (Voronoi, data-driven, blend)
- [x] M5 vegetation (placement rules, instancing prep, L-system pre-gen)
- [x] M6 floating origin
- [x] M7 integration into Engine (demo runs, build ok)
- [x] M7c visual polish: Minecraft grass texture on chunks, procedural-only world (no fixed houses), sprite inset disabled for testing
- [x] M7b benchmark + final docs polish
- [x] M7d overworld integration: Engine now streams MapEngine chunks, samples biomes via BiomeField, uses FloatingOrigin; legacy Terrain retained for authored dungeon surfaces. 

## Current milestone

All M1–M7b milestones complete. **M7d (overworld integration) complete** — the live Engine now runs the overworld on the new MapEngine.

## Milestones log

- **M8 (delivered)**: Chunk mesh cache in `ChunkManager` — unloaded chunks are parked and re-attached from cache on re-entry instead of regenerating. Covered by new M8 tests in `test_map_chunks.ts`.

## Conventions

- New code lives under `src/map/`.
- No `Math.random()` in generation.
- Pure functions importable by tests.
- Run `npm run lint`, `npm run test`, `npm run test:map`, and `npm run bench:map`.

## Integration state

- `Engine` consumes the overworld through `MapEngine` (`getHeightAt`, `update(playerX, playerZ) -> biomeId/biomeName`, `floatingOrigin.worldRoot`, `chunks`).
- Entities (Player/NPC/Enemy/Camera/Magic/DungeonBoss) ground via the unified `TerrainSampler` interface (now satisfied by both legacy `Terrain` and `MapEngine`/`Heightfield`).
- Volumetric env props are reparented under `FloatingOrigin.worldRoot`; overworld portal follows the same root.
- Biome visuals (fog/background/ground) are driven by the new `BiomeField` (via `BIOME_DEFINITIONS`); change detection uses the sampled `biomeId`.
- Legacy `Terrain` is retained only for authored dungeon surfaces; chunk terrain renders via `Chunk` meshes with baked vertex colors.

## Test commands

- `npm run lint`
- `npm run test` (60/60 QA suite)
- `npm run test:map` (map engine determinism & chunk/biome tests)
- `npm run bench:map` (M7b CPU, geometry & draw-call budget benchmark)

## Notes

- Worker integrated via `src/map/workers/chunk.worker.ts`.
- Floating origin integrated via `MapEngine.floatingOrigin`.
- `loadRadius = 3` / `unloadRadius = 5` keeps loaded window (49 chunks) within the `< 200` draw call budget (~172 worst-case, ~55 inside frustum).
- `?bench` instrumentation enabled in `Engine.ts` (`[bench] fps=.. drawCalls=.. triangles=.. chunks=..`).
- Legacy `src/game/engine.ts` and unused `src/components/*` modals removed; `RegionManager`/`Terrain` retained for runtime overworld hub & QA suite compatibility.