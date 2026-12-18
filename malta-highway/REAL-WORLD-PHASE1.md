# Real World Phase 1 — metre scale and terrain-aware arcade driving
Addresses #41–#45. Base main 13898d1 (Carlos Patch 03.1). Candidate only; not merged.
## Design
Arcade street driving inspired by responsive Need for Speed handling and Hill Climb Racing-style terrain/suspension, not a simulator or copied game engine. Keep 150 km/h road limit, reverse, 120 Hz car substeps, keyboard bindings and existing progression. Separate road class and surface data; grass, dirt, gravel, mud and sand have lower traction, acceleration and top speed; wet grip, incline acceleration, handbrake slip and visual terrain suspension. Player is allowed on land, not only road. Low-speed kerbs can be mounted; higher-speed kerbs, buildings, parked cars, field walls and sea remain obstacles. Reset stays road-only. The non-road default is grass; detailed land-cover polygons are not yet integrated.
- One scene unit is one geographic metre, using the existing local equirectangular origin. Save position scaleVersion 2 migrates old .42 coordinates once. GPS converts metres to km; old career data, mission IDs and original source map stay untouched. Old city radius normalization is deliberately retained for scenery density. Width uses actual numeric OSM width or road-class defaults, parking adds shoulders where allowed, explicit narrow streets are retained. Procedural facades use approximately 3 m storeys and larger parcels; catalogue geometry is still fitted rather than surveyed.
- Nodes own a single terrain-conforming hub rather than per-segment end caps; lane target uses a continuous incoming/outgoing quadratic approach. Road-strip overlap and grade-separated height/bridge deck geometry still need polygon union and vertical alignment work. Existing lane graph and OSM restrictions retained. Traffic is not fully redesigned.
- Terrain-conforming lane and edge paint quads use deterministic wear and way-relative dash phase. Junction trim suppresses cross-traffic paint. Full zebra/stop arrows/parking marking survey remains pending; tracks, service/shared streets and explicit unmarked roads are deliberately exempt.
- 16 real 30 m Copernicus GLO-30 DSM tiles from national-data@c8c49c61 around the central pilot; not a bare-earth heightmap and not island-wide. NoData/outside coverage falls back to original synthetic terrain, edges blend over 250 m; source label exposed in status and QA. Roads, cars, terrain mesh, props and camera share height function. Coarse DSM can include roof heights; bridge/tunnel deck grades, retaining walls and full LiDAR are outstanding. Source: existing national-data/worlds/ATTRIBUTION.txt and https://registry.opendata.aws/copernicus-dem/; licence attribution also in pack.
- Golden-hour existing sky retained; ambient light dims at night, one pooled vehicle beam and up to three warm street lights illuminate nearby terrain. No external shader/imagery. Google Earth can be used for general reference viewing under applicable terms; no Google Earth 3D geometry or screenshots embedded/traced into assets.
## Expand terrain
Run from repo root; use a separate worktree for national-data:
```sh
git fetch origin national-data
git worktree add ../malta-national origin/national-data
python malta-highway/tools/pack_elevation.py --worlds ../malta-national/worlds --source "Copernicus DEM GLO-30 (surface model)" --source-ref "national-data: verified revision" --attribution "© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018; Copernicus DEM licence; cropped/resampled" --out malta-highway/data/elevation-pilot.json
```
For verified PA bare-earth DTM raster use `--dtm path.tif --step 10` instead of `--worlds`; supply verified source/ref/attribution and vertical datum. Inspect existing LiDAR WCS workflows and coverage report; do not call the DSM LiDAR. Raster mode requires rasterio/numpy. Validate complete coverage, coastal elevations, vertical datum and 10+ independent reference samples before release. This generator has not been run on a full GeoTIFF in this session. Keep current pilot if acquisition fails.
## Test evidence and gates
```sh
node malta-highway/tests/real-world-phase1.test.mjs
node malta-highway/tests/core.test.mjs
node malta-highway/tools/performance-driving.test.mjs
node malta-highway/tests/world-planner.test.mjs
node malta-highway/tests/world-map.test.mjs
node malta-highway/tests/map-gameplay.test.mjs
```
30 new assertions, 25 existing world assertions, 17 core cases and fixed-step harness passed in JS runtime. Actual original-map fixture (POIs omitted, no fictional city extension): 25,197 segments, 22,233 planned buildings, 3,000 fields, 4,362 signs, 896 roundabout approach records, no footprint intersections with roads or reserved masks. Approx 10 s plan generation in test runtime; not live FPS. Sample route San Ġwann to Birkirkara 5,595 m. Full browser regression, actual road/field transition, collision on slopes, daylight/night screenshots, road marking quality, save migration with old save, actual FPS, and DTM coverage verification required before main merge. 
Rollback: revert PR and restore a backup of pre-migration save if downgrading. No original OSM shards or existing GLB assets modified. Do not close #41–#45 until acceptance criteria pass.
