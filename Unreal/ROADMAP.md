# FinishLine Simulator • From browser to Unreal

**Decision** — maintain a playable browser reference while building one small Unreal experience. Keep the GitHub slug `jokollox-line/anyroad`. All player-facing Unreal branding uses FinishLine Simulator. The new branch begins at [ea8dfc130041](https://github.com/jokollox-line/anyroad/commit/ea8dfc130041c438c28148261ae387aef900515d), the Patch 03.7 campaign startup repair. No browser code or saves are modified by this foundation.

## What the first playable experience should prove

Mr. Genius leaves his two-storey home in Pembroke, drives his service van to the ironmonger, pays for materials, parks at a client's house, walks to the door, hands over the materials and earns money and XP. Saving, quitting and loading must preserve the outcome exactly once. Keep the loop short enough to replay on every change.

The current scripts cover **practice geometry and setup checks**. Engine installation, the first template drive, model import and in-editor testing are pending. The prototype's features are a reference, not a promise that they already work in Unreal.

## Repository audit

| Source | Evidence | Migration decision |
| --- | --- | --- |
| [Asset registry](../malta-highway/assets/config/assets.json) | 357 GLBs in the baseline. 115 street, 60 environment, 59 buildings, 45 commercial, 33 vehicles, 25 vegetation, 20 people. An older asset README lists 316. | Start with one prop. Check scale, origin, normals, textures, collision, performance and provenance before batch import. |
| [Streetlight](../malta-highway/assets/models/street/streetlight_01.glb) | 10,384 bytes, 4 meshes, approximately 3.56 m tall | Establish a known scale with this static prop. |
| [Service van](../malta-highway/assets/models/vehicles/finishline_service_van.glb) | 96,140 bytes, 33 meshes, four named rigid wheel nodes, no skins. Registry width 1.95 m, height 2.4 m, length 5.1 m. Exterior with trim approximately 2.338 × 2.4 × 5.223 m. | Preserve source. Inspect all six views. Build a skeletal version with a root and four aligned wheel bones, physics asset, wheel classes and animation Blueprint for [Chaos Vehicles](https://dev.epicgames.com/documentation/en-us/unreal-engine/how-to-set-up-vehicles-in-unreal-engine). Validate wheel radius and mass before using the 0.31 m and 2,200 kg tuning assumptions. |
| [Roads](../malta-highway/data/map-manifest.json) and [districts](../malta-highway/data/districts.json) | 5,357 road ways across seven parts, 60 district centres, 235 places and 54 sites. Nearest browser road segment to the Pembroke anchor (35.9281313 N, 14.4795722 E) is roughly 537 m away by local projection. | Keep locality names and IDs. Check actual connectivity and left-hand access. A district label alone cannot define a driveway. |
| [Footprints](../malta-highway/data/pilot-footprints.json) and [elevation](../malta-highway/data/elevation-pilot.json) | Pilot data includes 54 footprint ways and 16 elevation tiles. | Inspect coverage and vertical reference. Avoid draping roads directly over rooftops or treating samples as surveyed kerbs. |
| [National tile 9_-2](https://github.com/jokollox-line/anyroad/blob/c8c49c61db66d01ba6479ff8658ea6a8b0660275/worlds/9_-2.json) | Separate snapshot for Pembroke. Manifest reports 451 roads and 419 buildings. Copernicus GLO-30 surface samples are too coarse for pavement details. | Extracted two residential ways into [PembrokeWays.json](Data/PembrokeWays.json). No buildings or elevation imported. Review provenance, attribution and vertical datum before terrain work. |
| [Campaign](../malta-highway/campaign.mjs), [gameplay](../malta-highway/gameplay.mjs), [garage](../malta-highway/garage-options.mjs) | Character unlocks, jobs, progression and upgrade rules | Write behaviour tests first. Use Unreal data assets for tuning, components for inventory and interaction, and a single transaction per job. |
| [Drivetrain](../malta-highway/drivetrain.mjs), [driver view](../malta-highway/driver-view.mjs), [world metrics](../malta-highway/world-metrics.mjs) | Handling, cameras and scale references | Rebuild with Enhanced Input, Chaos and camera components. Compare stopping distances and steering response. Rebuild browser interfaces in UMG. |
| [Save contract](../malta-highway/campaign-saves.mjs) | Browser storage key `fls2027-campaign-slots-v2`, ten slots, three main character choices, main saves and autosaves | Preserve the browser origin and data. Create a versioned Unreal SaveGame using stable IDs. Any future importer needs an explicit export, preview and rollback. |

### Coordinate and asset conventions

The registry uses metres, +Y up, +Z forward. Verify imported orientation in Unreal (+Z up, +X forward) and size in centimetres. Let the importer perform its unit conversion once. Road points are longitude then latitude. The T-junction is the local origin. The practice layout uses +X north, +Y east and a short-distance approximation of 111,320 metres per degree of latitude with a cosine correction on longitude. The script simplifies each street to an endpoint chord. Both are tagged residential, one lane and two-way. The wide practice lanes, flat surface, open garage and bay offsets are design choices. Use a documented projected coordinate system and georeferencing test points before expanding across Malta.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep the extract, attribution and source together. Review database obligations, music rights, branding, models, textures and other third-party content before distribution.

## Milestones

| Stage | Work | Evidence required to move on |
| --- | --- | --- |
| 0 • Preserve and inspect | Separate branch, audit, data sample, setup checks | Offline tests pass, branch diff confined to Unreal, browser baseline identified |
| 1 • First drive | [Workshop](README.md), template vehicle, streetlight, test course | Reopen and drive the course, see the imported prop, compile RouteProbe |
| 2 • Service van | Rig, wheel geometry, braking, reverse, gearing, traction, cockpit and chase view | Stop straight from 50 km/h three times, reverse into garage, no spin at rest, test at 30 and 60 fps |
| 3 • Pembroke | Road splines, collision, kerbs, door clearance, property details, garage, depot and client | Traverse both directions without wheel snags, floating feet or blocked doors |
| 4 • First paid job | Exit, walk, buy, load, park, deliver and settle | Insufficient funds blocks purchase. Repeating interaction cannot pay twice. Closing balance equals opening cash minus costs plus payment |
| 5 • Persistence | Versioned profiles, main and automatic saves, three leads and story locks | Ten slots maximum. Quit and reload before purchase, in transit and after payment. Recover safely from one damaged autosave |
| 6 • Living streets | Traffic, pedestrians, bus stops, animals, sound, changing light and storms | Record an intersection test, check left-hand flow, wet braking, lights and frame time |
| 7 • Wider simulation | More trades, garage economy, skills, stories and locality expansion | Add one job and one connected district from data. Check finances, navigation and save compatibility |
| 8 • Scale and quality | Compare streaming approaches, profile CPU, GPU and memory, evaluate World Partition and PCG | Validate representative hardware, accessibility, controls and packaged Windows performance |
| 9 • Release readiness | Rights register, packaging, QA, distribution planning and multiplayer feasibility | Clean-machine launch without the editor, reproducible build, recovery test and release checklist |

## Engineering habits

- **Director** sets one observable player outcome. **Engineering** implements the smallest change that achieves it. **Teaching** asks Carlos to make one independent change and explain the result.
- Use small feature branches from unreal-development. Keep browser repairs isolated on their own branches. Record engine version, setup steps, expected result, observed result, metrics and rollback in each pull request. Coordinate binary map edits before starting.
- Keep gameplay in the project. Python is for editor automation and offline verification. Place project assets below Content/FinishLine by domain. Keep independent calculations testable without a rendered scene.
- On a blank screen, distinguish a process starting from a level actually rendering. Check the first error, verify the default map and pawn, then retry with a clean test profile while preserving the original. Record the failing commit and exact steps before changing code.
