# Osprey Rescue

3D Osprey tiltrotor rescue game — phone tilt controls, dusk coastal scene, Three.js.

## Play

GitHub Pages is deployed via **Actions** (`.github/workflows/pages.yml`).  
After the workflow runs: `https://xz64uj777.github.io/osprey-rescue/`

Locally: serve the folder (ES modules need a server).

## Features

- Tilt / stick flight with nacelle tilt (HELI → PLANE)
- 3 rescue missions + score (fuel + time)
- Compass to target
- Hoist cable when close for pickup
- Wind drift + light rain
- Hard-landing damage (DMG meter; 100% = fail)
- Rotor / wind audio + success/fail tones
- Landing lights, rotor wash dust

## Structure

```
index.html
js/
  main.js      # scene, flight, visuals, loop
  mission.js   # missions + score
  audio.js     # Web Audio
.github/workflows/pages.yml
LICENSE        # MIT
```

## Controls

- **Tilt** (Enable Tilt) or stick  
- THR +/- · NAC ↑↓ · YAW L/R  
- Pinch zoom · drag orbit  
- `C` camera modes  

## License

MIT
