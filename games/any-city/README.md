# Any City Madness (test version)

Type a place and drive through its real streets. Everything is built in the browser: `worker.js` downloads the map squares around the car, turns them into buildings, streets, water and hills in the background, and `world.js` draws and drives. `nav.js` finds routes and drives by itself, `streets.js` runs the traffic and parked cars, `people.js` the people on the pavements.

- Map data © OpenStreetMap contributors (ODbL), served as vector tiles by OpenFreeMap © OpenMapTiles
- Heights: Terrain Tiles on AWS (Mapzen, Linux Foundation)
- Place search: Nominatim, one or two requests per search, only when the player submits one
- three.js (MIT), earcut (ISC), fonts Shrikhand and Barlow Condensed (OFL)
