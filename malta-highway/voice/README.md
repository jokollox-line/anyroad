# Malta Highway voice lab

Development only; do not expose this unauthenticated signalling server to the internet.

From the repository root:
```sh
cd malta-highway/voice
npm install --no-save ws
node --test test.mjs
node server.mjs
```
In another terminal, from the same directory:
```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
Open http://127.0.0.1:8000/lab.html in two tabs, enable voice, use headphones. Hold V to speak, B to switch range. Change position and locality to test attenuation. Closed vehicle windows muffle voice. Use two browser profiles or devices for more realistic tests; the current server binds to loopback only.

## Game integration
Import connectVoice from client.mjs. Call it only after an explicit user gesture. Each frame call connection.update({position:{x,y,z},locality,vehicleId,insideVehicle,windowsOpen}, cameraForward). Coordinates must be in metres. Call connection.close() when leaving multiplayer. Use connection.remotes for HUD indicators. The default development transport has no authentication and trusts reported player state.

## Release blockers
Authenticated WSS, authoritative positions, TURN credentials, server-enforced routing, reporting/blocking, browser interoperability, device selection, multiplayer integration and real-world load testing. Mesh voice is only intended for small sessions; use an SFU for larger worlds. Local mute is not a privacy boundary. No recording is implemented.
