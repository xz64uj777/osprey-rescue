# Osprey Rescue

3D Osprey tiltrotor rescue game — phone tilt controls, dusk coastal scene, Three.js.

## Play

Open `index.html` (needs a local server for ES modules) or enable **GitHub Pages** on this repo (Settings → Pages → Deploy from `main`).

## Structure

```
index.html          # shell + UI
js/
  main.js           # scene, flight, input, loop
  mission.js        # mission definitions + state machine
LICENSE             # MIT
.gitignore
```

## Missions

1. Coastal Boat Rescue  
2. Shore Extraction  
3. Distant Vessel  

Flow: brief → fly to target → pickup → return to pad → score (fuel + time bonus) → **Restart** or **Next Mission**.

## Controls

- **Tilt** (after Enable Tilt) or on-screen stick  
- THR +/- collective  
- NAC ↑↓ nacelle tilt (heli ↔ plane)  
- YAW L/R  
- Pinch zoom, drag orbit  
- `C` cycles camera modes (desktop)  

## License

MIT
