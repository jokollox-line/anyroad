# Radio and release playtest

This is a stacked preview on gameplay PR #21. It does not include the separate critical-engine branch or unfinished shared modes (#15). Do not merge until the release gate (#16) passes.

## Local launch
Download the branch ZIP from GitHub, extract it, open a terminal in its root and run `python -m http.server 8000` (Windows: `py -m http.server 8000`). Open http://localhost:8000/malta-highway/ in a WebGL-capable browser. Internet is required for Three.js and external audio. The bundled OSM map is served locally.

## Automated tests
```sh
node malta-highway/tools/performance-driving.test.mjs
node malta-highway/tools/gameplay.test.mjs
node malta-highway/tools/radio.test.mjs
```

## Manual checks
- Start game; verify OSM map loads and no console errors. Drive, switch camera, accept and deliver a job, switch localities, reload.
- Select 88.7 Vibe FM and 89.7 Bay: verify labels and official player links. These are external links only, not authorized in-game streams. Close the external player yourself before selecting another radio source; game cannot control a different tab.
- Select SoundCloud, enter a public embeddable mix or playlist, click Load and press play in the official visible player. Try https://soundcloud.com/frekwenza-music/frekwenza-b2b-morris-vampa if public and embeddable. Verify provider title, volume and mute, pause, next/previous where supported.
- Invalid URL, unavailable item, network disconnect, retry and original fallback. Rapidly switch sources during connecting; old widget must be removed and old callbacks ignored.
- Camera/locality transitions preserve audio; hidden tab pauses widget; return and explicitly resume. Verify reload retains preference but does not autoplay a widget.
- Radio off leaves engine effects; master mute silences both in-game effects and in-game radio. External FM tabs have their own controls.
- Measure frame times and memory in representative routes before release.

## Provider references
Vibe official listening: https://vibe.mt/uncategorized/all-the-ways-you-can-listen-to-vibe-fm/ and https://vibe.mt/player/
Bay official player: https://bay.com.mt/player/; terms: https://bay.com.mt/termsandconditions/ (links permitted subject to terms; framing requires consent).
SoundCloud: https://developers.soundcloud.com/docs/oembed and https://developers.soundcloud.com/docs/api/html5-widget/
No broadcaster embedding permission was established. No audio is downloaded, proxied or redistributed.

## Verification limitations
Unit/regression harnesses and syntax checked in an isolated JS runtime. Live browser audio/WebGL and release performance were not verified. Bay player returned an anti-bot interstitial in web retrieval. No live FM stream was tested inside the game.
