# World optimisation (#54) — first performance pass
Base: main 29e722d, merged Real World Phases 1–3. This branch preserves all 354 registered GLBs, named vehicle selection, Finishline van, map coordinates, progression and authoritative physics. No source map or model edits.

## Changes
- Asphalt, lane markings and wear geometry partitioned into 240 m render tiles with exact triangle ownership, original attributes and shared material. Frustum culling now rejects distant tiles instead of submitting each full-island mesh. Collision and GPS remain on the existing full geometry/index. Tiling adds a one-time CPU/geometry creation cost and boundary vertex copies; actual GPU improvement must be measured.
- Terrain patch uses rolling exact height samples. High/Ultra grid 160², Medium 128², Low 80²; all cover 1280 m. Adjacent shifts reuse overlapping heights. Low reduces terrain triangles from 51,200 to 12,800; medium to 32,768. Physics always samples original height function, not visual LOD.
- Bounded sidewalk/ribbon caches and derived unloaded collision proxy cache. Loading and unloading do not change parcel collision tests; existing kerb/parking limitations remain. Chunk queue refreshed by direction and quality every 250 ms, retains existing bounded 5×5 resident region and synchronously loads current chunk.
- GLB fit bounds cached for right-angle rotations and actual baked templates; arbitrary rotations keep exact scene traversal. No deletion of asset templates currently.
- Lighting moved from physics steps into rendering. Shadow maps refreshed at roughly 15/24/30 Hz on Medium/High/Ultra; Low disables shadows. Automatic quality starts Medium and downgrades sustained >250 ms frames instead of ignoring them indefinitely, with recovery hysteresis. Manual presets remain fixed.
- Smoke test uses fixed Low on software WebGL and waits for actual movement while holding the key instead of relying on 1.4 seconds of wall time. This does not bypass movement assertions.

## Test evidence and limitations
The pre-optimisation integrated browser run reached geographic mode but failed its driving movement assertion; SwiftShader reported 0.60 median FPS and 5333 ms p95 on Ultra. This was software rendering, not real GPU performance. The same run passed regression and Windows launcher jobs. New geometry/rolling-grid/governor assertions are isolated CPU tests. At high grid size, moving 80 m horizontally requires 1,610 new height samples instead of 25,921 (93.8% fewer); diagonals reuse less. No verified FPS uplift yet. Review screenshot/shadow quality, visual terrain LOD gaps, startup cost, full browser regression and mixed route on real hardware. Full map planning is still synchronous; worker-based preplanning, asset residency eviction, terrain seam refinement, full 15-minute drive and actual hardware profiling remain outstanding.

## Run
node malta-highway/tests/optimisation.test.mjs
node malta-highway/tests/core.test.mjs
node malta-highway/tools/performance-driving.test.mjs
node malta-highway/tests/world-planner.test.mjs
node malta-highway/tests/world-map.test.mjs
# serve repo root and install Playwright per CORE-QA.md
node malta-highway/tests/browser.mjs
node malta-highway/tests/asset-benchmark.mjs

Rollback: revert optimisation PR. No new save schema or asset format. Do not mark #54 complete until actual browser and hardware benchmarks pass.
