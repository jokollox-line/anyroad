# Geographic gameplay and immersion (#11–#14)
Stacked on the core engine branch / PR #17. Do not merge before core QA.

## Play
The geographic map uses a directed road graph; open the phone Jobs tab to select delivery or service GPS. Follow the blue route, stop near a colored marker and press E. Collect every client-account item and load cargo, then deliver to the designated fictional client marker. Cash and XP are awarded once. The geographic mission number, items, stage and destination IDs persist inside the existing mh-demo save; the original delivery campaign remains separate. Cash, fuel, skills, vehicle fleet, supplies and career counters are shared. Cancel a partially collected order via Jobs. Fuel, workshop/dealership and market use the existing shared menus. Service markers are fictional roadside interaction zones, not surveyed businesses or physically separated parking bays.

Cockpit displays speed, estimated RPM, gear, fuel and damage. I toggles an indicator sound, Media controls engine/environment, decorative mirror and master volume. Original generated radio and imported audio remain available. No live rear-view rendering or new licensed audio files; audio synthesises engine, road/tyre, rain and impact tones. Audio requires a user gesture.

Asset registry lists the existing procedural vehicle variants, architecture and furniture. Deterministic limestone materials, shutters, cornices and enclosed balcony variants blend density by proximity to city anchors. Scenery prefetches up to three additional forward chunks and uses a visibility buffer; locality banners are debounced without changing coordinates or rebuilding the map. No GLB files are bundled. These are approximations, not accurate individual buildings or administrative boundaries.

## Verification
```sh
node malta-highway/tests/core.test.mjs
node malta-highway/tests/gameplay.test.mjs
node malta-highway/tests/map-gameplay.test.mjs
# serve repo root, install Playwright/Chromium as in CORE-QA.md
node malta-highway/tests/browser.mjs
```
In the actual bundled map, routing graph contains 25,197 segments and 23,935 nodes; 24,883 segments are reachable in both directions from the nearest San Ġwann road segment; a sample route toward Birkirkara is about 5,595 geographic metres (182 route points). This is a graph calculation, not measured driving time. Routes respect one-way tags and avoid explicit private/no access; turn restrictions and grade separation are not modeled beyond existing road endpoints.

Manual release tests: complete two OSM deliveries, reload mid-pickup and mid-delivery, cancel partial order, repeatedly interact with completed stop (no extra cash), drive away from route and confirm reroute, select fuel/garage/store, test insufficient funds and repair/upgrade, check panel size and keyboard focus, radio/mute/visibility, cockpit telemetry, low preset and night/rain, drive across locality/chunk boundaries. Record actual performance and browser console logs. Browser completion and performance remain unverified; no claim that pop-in is eliminated.
