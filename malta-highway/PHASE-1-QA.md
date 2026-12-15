# Phase 1 — updater and asset foundation (r3)
Issues #26 and #27. This branch is a review candidate, not a fully browser-certified release.

## Windows
One-time setup: open CMD in your preferred parent folder, run `git clone https://github.com/jokollox-line/anyroad.git`, open the resulting anyroad folder. If you already have that clone, use it rather than cloning again. After this PR is merged, run `git pull --ff-only origin main` once to obtain the launchers.
- PLAY.bat: launch the installed revision (also works from ZIP).
- UPDATE.bat: fetch and fast-forward a clean clone on main, without starting a server.
- UPDATE-AND-PLAY.bat: update, then start the newly installed launcher. Recommended after each release.
- PLAY-MALTA-HIGHWAY.bat: compatible alias for PLAY.bat.
Close old server using Ctrl+C before updating. The launchers print the real commit, check server readiness and use the same localhost:8000 origin, preserving browser localStorage saves. They never force/reset/stash or kill a process. For conflicts, inspect Git status yourself. Don't put extra ZIPs or benchmark artifacts in the clone; untracked files deliberately block updates.

## Asset system
Registry validates unique model IDs, canonical paths and byte counts. Four concurrent jobs; higher priority for player, then core prewarm and characters, traffic and scenery. Geographic map boot is independent of model download. Missing models retain procedural fallbacks; late-loaded static assets swap only visuals and schedule a bounded chunk rebatch. Cached templates share geometry/materials; mutable vehicle geometry is per instance. Texture-bearing meshes are not partially baked. Asset diagnostics reports phase, specific registry/CDN/network/parse errors, pending queue, per-category loaded count, historical fallback requests, frustum-visible mesh/instance estimates and renderer total draw/triangle counts. Visible counts are estimates, not actual asset-only GPU draw calls.

## Verified audit
Original ZIP contains 465 files/316 GLBs; all headers, declared byte sizes, registry paths and positive declared bounds checked. Git asset subtree SHA `424607762878cd603fb5b0b54e1e4fc3500ef589` matches the extracted original archive exactly. 31 vehicles have 4 named wheels, 2 have 2; 33 vehicles declare +Z forward; 35 buildings declare +Z facade; all 20 character files contain walk/run/idle/carry/jump/sit/talk/work/enter_vehicle clips. This does not certify visual orientation, collision fit or animation quality.

## Verification
- Python launcher: six unit tests executed on Linux using the exact committed launcher source (Git blob SHA verified); real local Git clone with spaces, fast-forward, no-op update, local-change refusal and live HTTP readiness check passed. Windows batch execution and real remote fetch not run here.
- Core, performance, gameplay, radio and modes regression harness bodies passed against source in isolated JS; catalogue validation/role/queue/summary tests passed with actual Git registry. File byte sizes independently audited from exact matching ZIP tree.
- Chromium smoke and four-preset benchmark configured in GitHub Actions, with fresh default San Ġwann context, screenshots, frame samples, renderer counts, missing-registry fallback and repeated map reload resource snapshots. Live browser runs not executed here; local DNS cannot reach GitHub/CDN. Software WebGL CI is not comparable to the user's GPU.
- User screenshot ~29 FPS Low / 95 draws was a single observation, not a measured benchmark. No new FPS claim.

Run `python malta-highway/tools/launcher_test.py`, `python malta-highway/tools/audit_assets.py`, `node malta-highway/tools/asset-catalogue.test.mjs` and the existing QA commands. With Playwright installed and a localhost server, `node malta-highway/tests/asset-benchmark.mjs` exports malta-benchmark/results.json and screenshots (set MALTA_BENCH_DIR outside repo to keep clone clean). For release rollback, revert the reviewed PR commit; asset/map subtrees remain unchanged. Keep both issues open until Windows and rendered browser acceptance checks pass.
