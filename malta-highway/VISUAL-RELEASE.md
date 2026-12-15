# Integrated visual preview — 2026.12.16-r4-visual

Consolidates #36 (foundation), #38 (environment) and #37 (immersion). Refs #26–#35. Preserve main's map and original assets: asset tree 424607762878cd603fb5b0b54e1e4fc3500ef589 (465 files, 316 GLBs); map tree 6a93397dfaf36ccfa84739678fc13b58b8543ea4, both identical to pre-integration main 40d71f4c2f330d386b008c59a7326b91914b4124.

## Play
Close any running local game server. In the existing clean clone, run `git pull --ff-only origin main` once after merge to get the new launchers. Double-click `PLAY.bat` or `UPDATE-AND-PLAY.bat` for future releases. Same localhost origin (http://localhost:8000/malta-highway/) preserves local browser saves. Press Ctrl+F5 if an older page is cached. Build number and graphics/asset controls are under More → Graphics & diagnostics. P opens phone, M opens radio. ZIP downloads can use PLAY.bat but cannot update through Git.

## Integrated changes
- Safe Windows update/start scripts, bounded priority GLB loading, per-category diagnostics and deferred static swaps.
- Deterministic frontage, roundabout approach masks (20 geographic m = 8.4 scene units), fields, trimmed sidewalk/kerb ribbons, sign placement and original procedural coastal sky.
- Expanded traffic/pedestrian models, independent brake/indicator lights, Finishline decals, smoother chase/cockpit camera and compact HUD.
- Optional chunk prefetch/rebatch throttled by graphics preset (48/30/18/16 ms), immediate center chunk unchanged; batches of two or more compatible static meshes; indexed POI exclusions and reduced repeated camera blocker queries. Track chunk timings, JS heap where exposed, draw/triangle/geometry/texture counts. No FPS gain assumed.
- Existing road topology, simulation, missions, save schema and radio retained.

## Verification so far
Source harnesses: core geometry 17 cases; fixed clock 300 ticks at 30/60/120 simulated Hz and equal distance, wet braking, fleet, lane direction and cache; gameplay and migration, radio and modes, catalogue/queue, 25 world/sky assertions, 18 legacy gameplay assertions, visual policies, real map routing and world planning pass. Actual-map geometry fixture (without service POIs): 25,197 segments; 11,043 buildings; 1,627 fields; 3,512 signs; 896 roundabout approach records; no planned building/road or exclusion intersections. Frontage on unobstructed synthetic straight road 100%; island-wide accepted candidate frontage ~62%. Actual visible counts, fit and 85% selected urban goal unverified. Planner took ~6.8s in isolated test runtime, not a frame-time benchmark.
Phase 1 CI on commit 488c380e: Windows launcher unit tests and regression job passed, both browser jobs failed before launching because ubuntu-latest resolved to Ubuntu 26.04 unsupported by Playwright 1.51.1. Combined workflow pins Ubuntu 24.04 and includes all suites, rendered browser smoke, four-preset screenshots and resource snapshots. Native Windows .bat click-through and actual user's GPU performance still need validation.

## Release limitations
This is an integrated preview, not a certified production release. Browser smoke results, actual driving/roundabouts/delivery/replay/audio, frame times on user hardware, mobile UI, long-route resource use, exact coastline intersections, true pavement polygon union, graph-direction sign arrows and full lane-level navigation remain acceptance items. 60 FPS is a target, not a result. FM remains external official links; SoundCloud playback depends on embeddability. Existing issues remain open until verified. Rollback: revert consolidated merge commit, retaining original map and models. Do not separately merge #36/#37/#38 afterward.
