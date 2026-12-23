# Bonn Madness

A 3D open-world driving game set in the real city of Bonn, from Alfter to Königswinter and the Siebengebirge.
Static files only: open `index.html` through any web server. No build step.

- `game.js` main loop, driving, camera, loading the map in pieces
- `nav.js` address search, routes, self-driving
- `terrain.js`, `looks.js`, `people.js`, `transit.js`, `buses.js`, `garage.js` the rest of the world
- `city.json` roads and sights; `c/` one file per square kilometre of terrain, buildings and trees

## Sources

- Streets, addresses and bus lines: © OpenStreetMap contributors, ODbL
- Terrain, building shapes and heights: Geobasis NRW, dl-de/zero-2-0
- [three.js](https://threejs.org), MIT licence (in `vendor/`)
- Fonts Shrikhand and Barlow Condensed, SIL Open Font License
