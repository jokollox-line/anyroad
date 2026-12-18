# Malta reconstruction pilot

Base 13898d1 (Carlos Patch 03.1). Review with #41–43 before merging.
The original road shards, home indices, fictional destinations and 316 legacy
GLBs remain. Phone → Maps → Places searches by name, category or nearest
locality. Try Lidl, San Gwann, supermarket or hospital. Stops represent
approximate road access. Services are fictional and imply no affiliation.

## Geographic database

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The databases in data/districts.json and data/pilot-footprints.json and
the way centres in reconstruction.mjs are available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Both files include the Geofabrik download URL, SHA-256 and replication
timestamp 2026-12-16T21:21:18Z. Retain the matching PBF for exact rebuilds.
Append node/ID or way/ID to https://www.openstreetmap.org/ to inspect a source.

| Array | Fields in order |
|---|---|
| districts | OSM centre name, longitude, latitude, node ID, style, candidate POIs, pilot envelopes |
| sites | way ID, longitude, latitude, depth and width in metres, rotation in radians, height in metres, height method, building tag |
| places | object key, label, category, longitude, latitude, nearest centre |

Centres approximate localities rather than council boundaries. Only San Ġwann
has an outline pilot. Nine envelopes use levels × 3.1 m and 45 use an
estimated 10 m. None use measured heights. Rectangles enclose the original
polygons and face the nearest road where possible. Reject conflicting
placements instead of moving real sites. Other districts use procedural lots.
Source models use metres. The runtime fits them to the existing 0.42 projection
and vehicle colliders. Recheck proportions after #41 and terrain after #42.

Original meshes and PBR colours come from tools/reconstruction.py.
No imagery, manufacturer meshes or third-party logos are embedded.
Finishline uses newly drawn block lettering. City, roadster, compact and
coupe are generic interpretations. Boat, quay, kiosk and solar models are
catalogue-only. Landmarks are artistic prototypes. No PA imagery, DSM,
LiDAR or photographic comparisons were used.

## Rebuild and test

Use Python 3.12 with numpy 2.3.5, osmium 4.4.0, shapely 2.2.0 and Node 24.
Review manual way centres and save compatibility after PBF updates.

    python tools/districts.py /path/to/malta-latest.osm.pbf
    python tools/reconstruction.py
    node tools/district-report.mjs
    python tools/audit_assets.py
    for t in tests/*.test.mjs tools/*.test.mjs; do node "$t" || exit 1; done
    python tools/launcher_test.py
    python tests/district-browser.py

The smoke test needs Python Playwright, Chromium and three@0.169.0.
Set CHROMIUM to the browser executable and THREE_DIR to the three package
directory if outside defaults. The test serves CDN modules locally.
The 51 new GLBs total 845,372 bytes. Tests cap each at 90,000 bytes,
6,000 triangles and 16 materials. They share the template cache, four
concurrent loads and chunk instancing. Separate mesh LODs and texture
atlases are outstanding.

## Browser observations

Single fresh San Ġwann boot at 960 × 600 in headless Chromium with SwiftShader.
The QA frame window includes startup and cannot predict driving FPS.

| Metric | [Patch 03.1](evidence/baseline.png) | [Pilot](evidence/san-gwann.png) |
|---|---:|---:|
| Plan build, ms | 1287 | 2653 |
| Draw calls | 362 | 285 |
| Triangles | 933679 | 998269 |
| Median frame, ms | 83.3 | 83.4 |
| Reported JS heap, MB | 68 | 60.3 |

38 San Ġwann envelopes, four of seven landmark anchors and 27 street
props passed placement. Of 235 candidate places, 173 had separate road stops.
GPS returned a route from spawn to the first Lidl result in Ħal Qormi.
Missing OSM pickups fall back to the original San Ġwann depot on reload.
No save schema migration. Finish or cancel active OSM deliveries before
reverting the whole commit including the registry. Remaining gates include
faster planning, GPU drives, walk-up and mission completion, visual comparisons,
vehicle damage and replay checks, access verification and shared scale and terrain.

## Integrated release vehicle cleanup
The 13 generic mt_* vehicle substitutes are retired; all 38 mt_* buildings and street props remain. Traffic uses named real-car models and functional utility vehicles from the original catalogue, with finishline_service_van restored as the default player vehicle. The reconstruction generator no longer emits the retired vehicle variants. Original GLBs are retained for the named cars and service fleet; these are original game models, not scanned or manufacturer-supplied meshes.
