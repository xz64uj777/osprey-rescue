# Osprey Rescue

3D Osprey tiltrotor rescue game — phone tilt controls, dusk coastal scene, Three.js.

## Structure

```
index.html          # shell + UI
js/
  main.js           # scene, flight, input, loop
  mission.js        # mission definitions + state machine
```

## Missions

1. Coastal Boat Rescue
2. Shore Extraction
3. Distant Vessel

Complete a mission → **Next Mission** appears → aircraft resets on the pad with full fuel.

## Controls

- **Tilt** (after Enable Tilt) or on-screen stick
- THR +/- collective
- NAC ↑↓ nacelle tilt (heli ↔ plane)
- YAW L/R
- Pinch to zoom, drag to orbit camera
- `C` key cycles camera modes (desktop)

## Run

Open `index.html` locally or via GitHub Pages. Needs a local server for ES modules (or just use the live Pages link once enabled).
