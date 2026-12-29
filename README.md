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
- Map data: © OpenStreetMap contributors, licensed under the Open Database Licence (ODbL),
  https://www.openstreetmap.org/copyright. The game's processed map (public/map/) is a derived
  database, offered under the ODbL (public/map/LICENSE.txt).
- Elevation: produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- 1944 airfields and town populations: Wikipedia and French Wikipedia (citing the EHESS "Cassini"
  census database and INSEE); details in docs/MAP_DATA.md.
- Aircraft data sources are listed in docs/AIRCRAFT_DATA.md.
- Built with Three.js, Vite and Vitest (MIT licence).
