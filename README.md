# WW2 Ground Attack 1944

A single-player browser flight simulator. Fly ground attack missions over central and northern
France in summer 1944 (P-47D, Typhoon, P-38J, Mosquito), or intercept them (Bf 109 G-6, Fw 190 A-8,
Me 262) against AI opponents at three skill levels.

Status: Phase 0 (foundations and research). See docs/PROGRESS.md.

## Running it
```
npm install
npm run dev      # then open the address it prints
npm test         # run all tests
npm run build    # production build in dist/
```

## Credits
- Map data (from Phase 4): © OpenStreetMap contributors, licensed under the Open Database Licence
  (ODbL), https://www.openstreetmap.org/copyright
- Elevation (proposed): Copernicus DEM, provided under COPERNICUS by the European Union and ESA
  (exact credit wording to be confirmed; see docs/MAP_DATA.md).
- Aircraft data sources are listed in docs/AIRCRAFT_DATA.md.
- Built with Three.js, Vite and Vitest (MIT licence).
