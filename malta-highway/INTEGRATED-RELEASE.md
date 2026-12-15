# Malta Highway — integrated preview 2026.12.15-r1
This is the single reconciled test build for PRs #17, #18, #20, #21 and #22. It retains the permanent OSM map and existing career-save fields.

## Play on Windows
1. Download the ZIP from GitHub and extract all files.
2. Close the terminal running any previous version on port 8000.
3. Double-click `PLAY-MALTA-HIGHWAY.bat`. Python 3 is required. The launcher binds to localhost only.
4. Open http://localhost:8000/malta-highway/ if the browser does not open automatically. Confirm the top-left version reads `Integrated preview · 2026.12.15-r1`.
5. If you have an older cached page, press Ctrl+F5. Same origin/port retains existing local career data.

## Controls
WASD/arrows drive or walk, F exits/enters a stopped vehicle, Space handbrake/jump, Shift sprints, E interacts, C camera, R safe reset, Q/X indicators, Escape pauses or closes a menu.
Game modes: Career, Free roam, 90-second Highway challenge, Sandbox. Career save is isolated from other modes. Restart resets the selected challenge or sandbox; Career restart resets vehicle only.
Open Jobs on phone's Maps screen to accept a delivery. Fuel/Garage/Store guide to reachable service markers. All businesses are fictional gameplay locations.
Radio source menu: Original, Vibe FM and Bay official external players, SoundCloud official widget, Off. External FM tabs cannot be muted by the game. Live FM embedding not authorized. Public SoundCloud item availability and actual audio playback are unverified.

## Regression
Run:
```sh
node malta-highway/tests/core.test.mjs
node malta-highway/tools/performance-driving.test.mjs
node malta-highway/tools/gameplay.test.mjs
node malta-highway/tools/radio.test.mjs
node malta-highway/tools/modes.test.mjs
```
All five harness bodies passed in an isolated JS runtime during integration; real browser smoke is configured in GitHub Actions. Real bundled map check with renderer stubs: 5,357 ways, 25,197 segments, 59 POIs, valid San Ġwann spawn and safe exit, connected San Ġwann–Birkirkara delivery. This is not a full rendered drive.
See RADIO-QA.md for radio test cases (older branch name there is historical). Browser smoke: `malta-highway/tests/browser.mjs`.

## Release limitations
This is a test build, not a fully browser-certified release. Full driving, dense traffic, actual collision/replay visuals, delivery playthrough, audio, mobile UI, GPU performance and asset pop-in still need manual verification. Procedural assets remain the fallback; no new external GLBs were present. Gear/RPM and mirror are simulated/decorative. GPS uses directed segment topology, not lane-level turn restrictions. Highway Challenge scoring uses fixed-step distance and damage. Do not mark the issues resolved until their acceptance tests pass.
