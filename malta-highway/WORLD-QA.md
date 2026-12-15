# Phase 2 — world and environment (#28–#32)
Candidate branch from 40d71f4. The permanent OSM shards, model catalogue, progression, radio, voice and physics/routing data are unchanged. Issue #27 is an open prerequisite: do not merge until reviewed.

## Changes
- world-planner.mjs: map-wide deterministic frontage parcels from near-collinear OSM way chains, oriented footprint distance to road capsules, spatial occupancy, sampled mainland and POI exclusions, rear row and smaller infill, per-chunk ownership.
- Roundabout approach corridors: detect tagged roundabout/circular segments with production node keys, traverse connected approach segments in both directions for 20 geographic m = 8.4 scene units. The conservative mask adds road half-width + 2.05 sidewalk + 2 sightline margin. Degree-three junctions use smaller point masks. Low field patches, rubble walls and prickly pear are outside the road envelope.
- Trim sidewalk/kerb strips against every neighboring road capsule; reject overlapping strips by stable segment priority. Pedestrians patrol contiguous valid intervals. Existing player crossing and driving envelopes unchanged. Acute corner transitions are conservative gaps, not a fully mitered polygon union; curb ramps and asphalt/marking changes are not implemented.
- Signs use left-hand shoulders, road-facing orientation and known numeric maxspeed tags; speed model fallback, generated roundabout warnings/give-way, one-way and road/locality labels. These are game placements, not surveyed traffic regulations or official signs. Graph-based directional arrows and tagged stop control are still outstanding.
- Original procedural gradient dome with warm horizon, rain haze and optional cloud noise on High/Ultra. No external sky imagery or new licence needed; existing HDR remains untouched. It follows the camera and shares the existing daylight and rain values. Model catalogue GLBs reused where loaded, procedural fallback otherwise.
- New read-only worldPlan QA diagnostics and optional `?qa=1&clearance=1` orange approach strip overlay. Browser CI pinned to Ubuntu 24.04 to avoid previously observed Playwright 1.51.1 incompatibility with Ubuntu 26.04.

## Verification
```sh
node malta-highway/tests/world-planner.test.mjs
node malta-highway/tests/world-map.test.mjs
node malta-highway/tests/core.test.mjs
node malta-highway/tools/performance-driving.test.mjs
node malta-highway/tools/gameplay.test.mjs
node malta-highway/tools/radio.test.mjs
node malta-highway/tools/modes.test.mjs
node malta-highway/tests/gameplay.test.mjs
node malta-highway/tests/map-gameplay.test.mjs
# serve repo root and install Playwright as documented in CORE-QA.md
node malta-highway/tests/browser.mjs
```
Actual 25,197-segment map geometry run (no service POIs in isolated fixture): 11,043 buildings, 1,627 fields, 3,512 signs, 896 approach records. Zero planned building/road or junction-mask violations; unique IDs. 62% candidate frontage accepted (includes exclusions), 100% on unobstructed straight synthetic street. Selected actual urban 85% goal is not verified. Sampled land checks are not exact coastline polygon intersection. Actual in-game POIs may reduce placements. Runtime planner took roughly 6 seconds in the JS test harness; browser load time and frame cost unmeasured.

## Release gate / rollback
Before merge, playtest a minimum of three tagged roundabouts and photograph clear, rain and sunset, urban/crossroads/motorway, low/high presets; compare matched baseline and candidate FPS, memory, walking/entry and resets. Confirm asset face orientations and model fit visually; shader compilation/appearance and GLB use are not proven by geometry tests. Inspect approaches shorter than 8.4 units where map dead-ends. Planner executes synchronously on map load; profile and consider moving to a worker if slow. CI browser screenshots are configured but no screenshots were captured in this implementation session. Revert the candidate PR to roll back; there are no save-schema or OSM changes.
