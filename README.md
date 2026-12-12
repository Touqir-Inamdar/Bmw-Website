# BMW M4 Spatial Studio — 3D Website (Node.js & Three.js)

Interactive 3D BMW M4 Competition web experience powered by Node.js, Express, and Three.js.

## Features

- **Live Cinematic Driving Film (`/`)**: Real 3D BMW M4 Competition (`bmw-m4.glb`) running along Nürburgring Dusk and Midnight Autobahn 360° environments (`GroundedSkybox`), with spinning & steerable wheels, dynamic camera director cuts (`Front Track`, `Side Pan`, `Chase Cam`, `Aerial Drone`), M Downshift Boost exhaust flames, paint switcher, photorealistic stills gallery, and test-drive reservation API (`POST /api/contact`).
- **Real Showroom Interior & Exploded Parts (`/showroom`)**: Ground-projected 360° flagship dealership showroom interior with `RectAreaLight` overhead lighting, touch-to-spread / touch-again-to-rearrange breakdown across all 34 real BMW meshes (engine, M cockpit, dashboard, bodywork, lights, wheels, calipers), hover part inspector, and **Inside Cockpit** driver view.

## Quick Start

```bash
npm install
npm start
```

Open `http://localhost:3000` (and `http://localhost:3000/showroom`).

## 3D Model Attribution

See `public/models/ATTRIBUTION.md` (BMW M4 Competition M Package by SRT Performance™, CC BY 4.0).
