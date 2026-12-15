# Malta Highway core engine / release QA
Related: #2, #3, #4, #5, #16. OSM is still the default; the original world remains a regression fixture.

## Architecture
- One RAF scheduler owns shared input, clocks, weather, survival, walking, camera, fuel and replay capture. World-specific update adapters handle road constraints, local traffic and map UI.
- Geographic movement uses 120 Hz substeps with oriented rectangular overlap, relative velocity impulses, limited deformation and recovery. The legacy fixture uses the same impulse solver but keeps its original traffic/road rules.
- Geographic walkability uses road/sidewalk proximity, mainland polygons and generated scenery blockers. Reset searches valid oriented road footprints, respects one-way heading and avoids occupied cars.
- Replay samples carry actual simulation timestamps and object identity; playback temporarily applies render poses and restores live transforms. Deformation is bounded and intentionally stylised.
- Diagnostic read-only state is enabled only with the `?qa=1` query.

## Test commands
From repository root with Node 20+:
```sh
node malta-highway/tests/core.test.mjs
npm install --no-save playwright
npx playwright install chromium
python3 -m http.server 8000
# separate terminal
node malta-highway/tests/browser.mjs
BENCH_SECONDS=600 node malta-highway/tests/browser.mjs
```
For the original baseline checkout, run browser.mjs with `--baseline` (boot-only, no diagnostics). Set MALTA_URL to an alternate local server if needed. The smoke harness uses a fresh browser context; it does not touch player saves. Chromium software WebGL results must not be presented as real hardware FPS.

## Manual release checklist (both maps)
- [ ] Boot with empty IndexedDB; cached boot; malformed map import retains existing map; two repeated map switches.
- [ ] W/A/S/D + arrows, Space handbrake, C camera, touch controls; F exit at rest, denied at speed; on-foot Space jump and Shift sprint, tight corners and curbs, proximity re-entry.
- [ ] Reset using R and button, 20 consecutive resets, at coast/roundabout, while walking and during replay. No off-road/water spawn; no duplicate traffic.
- [ ] Head-on, rear-end and side collisions at low and high speed, inspect both meshes, damage and movement; low-speed contacts do not replay, severe crashes show three slow-motion angles, any key restores control. Repeat at 30/60 FPS and in curves. Check for tunnelling and traffic recovery.
- [ ] Legacy delivery from cashier to client; reload and check funds, inventory, fuel, XP and delivery progression. Geographic missions are not implemented by this PR; free drive remains available.
- [ ] Ten-minute continuous geographic drive from the default San Ġwann spawn toward Birkirkara, through a roundabout, then coast; record actual route, browser version, hardware, resolution, quality, p50/p95 frame time, memory start/end and console output. Compare the same route/settings on baseline and candidate. Repeat on a physical low-end device.
- [ ] Resize desktop/mobile; check cockpit HUD, replay overlay, graphics quality controls and map UI.

## Limits / release status
The physics is a kinematic approximation, not a full rigid-body or continuous swept collider. Fixed geographic substeps reduce tunnelling; extreme relative speeds and legacy variable stepping require browser verification. Road footprint tests may need tuning for tight junctions and narrow roads. Buildings are generated and approximate, not surveyed collision shapes. Replay renders historical transforms, not per-frame deformation snapshots. Geographic-specific delivery missions are outside this batch. Do not merge until the smoke harness and manual release checklist are completed on actual browsers. No FPS or memory improvements claimed without measured results.
