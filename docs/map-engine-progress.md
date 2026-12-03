# Map Engine — Progress & Harness State

Last updated: M1-M7b implemented, benchmarked, and verified.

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

## Current milestone

All M1–M7b milestones complete.

## Conventions

- New code lives under `src/map/`.
- No `Math.random()` in generation.
- Pure functions importable by tests.
- Run `npm run lint`, `npm run test`, `npm run test:map`, and `npm run bench:map`.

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