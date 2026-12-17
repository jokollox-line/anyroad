# Phase 3 — cinematic Mediterranean rendering (#51)
Candidate branch initially based on main 13898d1 (Carlos Patch 03.1), reconciled with main 09af1b5 after Phase 2 PR #56 merged. Phase 1 PR #55 remains a separate draft. Rendering-only work; reconcile the small index.html integration points and remove duplicate Phase 1 night-light pools when integrating; do not overwrite Phase 2 registry/asset changes.

## Look
- ACES filmic tone mapping and exposure driven by existing clock and wetness; warmer low sun, blue night ambient and wet-weather distance haze.
- Original world-space limestone joint/noise and asphalt microdetail with derivative normal perturbation, detail fading at distance, compatible with batched instancing. Shared baked GLB materials for buildings/vehicles; vehicle paint/glass reflectivity approximated from existing vertex colors rather than copying models or adding texture assets.
- Procedural sky environment probe, roughness and puddle variation, sea Fresnel and sun glints. These are reflection approximations, not ray tracing, screen-space reflections or real HDR capture.
- One headlight beam, up to three pooled nearby warm street lights and a soft contact shadow under the player on approximately flat ground. Contact shadow is not full-scene SSAO. 
- High/Ultra: one capped HDR render target, subtle four-tap highlight glow, grading and vignette. Low/Medium: direct rendering without full-screen post. Existing adaptive quality still controls resolution, scenery and shadows. Float-render-target capability gate and direct fallback; render target disposed on disable or low preset. No new external dependencies or imagery. Toggle cinematic off in existing graphics panel for original-style rendering.
- Existing clock, weather, camera, physics, save schema, GLBs and OSM unchanged.

## QA
Run `node malta-highway/tests/cinematic-rendering.test.mjs` for policy/shader injection checks. Run `node malta-highway/tests/cinematic-browser.mjs` with local HTTP server and Playwright installed. The latter uses QA-only presentation overrides, freezes simulation for 8 matched screenshots (day, golden hour, night, rain), checks no shader/page errors, compares low/high frame samples, and checks target allocation/disposal. Browser timing is SwiftShader software rendering, not real GPU FPS. QA reports and screenshots are uploaded by dedicated workflow.

## Release gate
No GPU rendering or real screenshots have been verified in this coding session. Verify actual shaders compile, look matches intended visual direction, GLB surfaces remain distinct, night lighting is usable, wet roads don't look like mirrors, and compare actual device performance. Low preset should remain playable on modest hardware. Reconcile #55, rerun full integration and get approval before merging. Existing light/material values are initial art tuning, not measured physical parameters.
