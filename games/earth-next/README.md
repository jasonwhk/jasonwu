# Any City Madness, from orbit to the street

The main version, linked from the games page. It is `../any-city` with the whole Earth around it; `../any-city` stays online as the lighter version for older phones. It shares the cars, fonts and three.js of that folder.

The Earth: `space.js` is one camera from orbit down to the car, without a cut. `earth()` in `worker.js` paints the squares of the globe from map data and heights; the atmosphere and the clouds are computed per pixel. The city is built during the dive and shown below the clouds. In orbit the land in view is always in daylight; the dive turns the clock to the evening of the game. `tools/earth_textures.py` makes the two pictures `earth-land.jpg` (NASA Blue Marble) and `earth-aux.jpg` (city lights from NASA Black Marble, water, clouds from noise).

Type a place and drive through its real streets. Everything is built in the browser: `worker.js` downloads the map squares around the car, turns them into buildings, streets, water and hills in the background, and `world.js` draws and drives. `nav.js` finds routes and drives by itself, `streets.js` runs the traffic and parked cars, `people.js` the people on the pavements.

Local character: `style.js` says what houses look like from country to country, `local.js` paints the façades, signs and palms, `marks.js` holds the famous landmarks as simple shapes at their real places. Styles go by country (and a few cities), not by the single house.

Road trips: `plan.js` finds the way over any distance on the small-scale map (a few MB), `trip.js` turns it into real streets a few kilometres at a time and sets the world up afresh every 60 km or so, which keeps memory level.

Off-road: where no road connects, `plan.js` can bridge the gap across open country and water. `nav.js` steers around buildings there, and on such a trip the car floats.

World map: `atlas.js` is the map on which a start or a destination can be pinned ("Go to" and the start page). It draws the same map squares as plain lines and lets go of them when it closes. Naming a pin takes one Nominatim request.

Off-road classics: `classics.js` holds the ready-made trips (start, line, time of day) and the places with bare ground, rock and snow instead of grass.

Airplane: `plane.js` holds the float plane ("Fly"), its handling, landing on the nearest street or on water, and "Fly there". A flight of more than 15 km is a trip that is flown the whole way, over land and sea: `flight.js` finds cities along the shortest route as checkpoints and draws the route map; the plane goes high and fast in between (2×, 4×, Max), low and slower over each checkpoint. Far from the starting point the origin of the world moves along (`shift()` in `world.js`). The trip sheet can skip to any checkpoint, and landing keeps the flight for later ("Carry on flying"). Land beyond the built streets is a painted, coarse version from `carpet()` in `worker.js`.

Time of day, seasons and weather: `sky.js`, the same file in both versions. Left on "Live", the sun stands where it really is for the place and the moment, the season follows the date and the side of the equator, and the weather is the current one from Open-Meteo (free for non-commercial use, one request per place and quarter of an hour). The Sky button (K) sets each of the three by hand; road trips and long flights keep their own day, which passes with the kilometres. `palette()` holds the colours by height of the sun, `U` the numbers that the materials share (snow cover, wetness, autumn, blossom, bare trees). The orbit view always stays in daylight.

- Sights on road trips: Wikipedia's public place search (name and short description), about one request every 13 to 25 km
- Map data © OpenStreetMap contributors (ODbL), served as vector tiles by OpenFreeMap © OpenMapTiles
- Heights: Terrain Tiles on AWS (Mapzen, Linux Foundation)
- Weather: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Place search: Nominatim, one or two requests per search and one per pin, only when the player asks for one
- three.js (MIT), earcut (ISC), fonts Shrikhand and Barlow Condensed (OFL)

Speed buttons: 2×, 4× and Max are on the screen whenever there is somewhere to go, by car or by plane, near or far, self-driving or not. One tap also switches self-drive or self-fly on. `nav.js` shows them with the route, `label()` in `plane.js` with the flight's destination.

Shop names: `worker.js` gives each named shop, café or bar of the map to the nearest shopfront; `names.js` paints the boards of the nearest ones into one shared picture, so memory stays the same everywhere.

City sound: `sound.js` plays traffic, passing cars, people, birds, crickets and a dog around the player, quieter in the car, fading with height in the plane. The recordings lie in `../any-city/audio/`, cut from Freesound recordings that are all CC0 1.0: HWY-I90 by davenatale (184609), Cars driving on a wet road (3) by macdaddyno1 (396488), City_Ambience_Cars_Night by kmyers1316 (344573), folla_fiera by Flylab (121877), Car by med Civic by Donmann (233467), Dog Bark 1 by esperri (118961). Birds and crickets are computed.

Scanned surfaces: `scans.js` loads small pictures from `../any-city/scans/` for asphalt, paving, grass, roof tiles, brick and plaster (about 600 KB together). Asphalt, paving, grass and roofs replace the painted textures; brick and plaster are laid over the painted façades wherever the painter left bare wall, which it marks in the blue channel of the roughness picture. Dry asphalt is dull by day and shines at night and in the rain. All from [Poly Haven](https://polyhaven.com/license), CC0: asphalt_04, concrete_pavement_02, leafy_grass, clay_roof_tiles_03, brick_wall_006, painted_plaster_wall. `tools/surfaces.py` makes the small versions.

Harder daylight (v23): by day the sun stands lower and is stronger, colours are calmer (`uDay` in the film pass; evening and night keep their own look). `worker.js` paints zebra crossings and stop lines where streets meet, a double yellow line in North America, and hangs awnings (part `Y`) over some shop windows. The road material adds tar in old cracks, mended patches and worn paint. `setBack()` in `looks.js` puts window panes 20 cm behind the wall by shifting the picture with the eye.

Six methods for the land and the air (v24). 1. Shape: finer heights and simple instanced forests where the map says wood (`createForest` in `land.js`), more parts and panel seams on the plane. 2. Surfaces: `rock()` in `land.js` puts scanned cliff rock on steep places, snow lies above the snow line and trees stop at the tree line (both by latitude), water has three layers of waves. 3. Air: the haze chunk in `world.js` thins with height and scatters blue more. 4. Clouds: `clouds.js` marches through a 3D noise (made in the worker) at a quarter (touch) or a third of the picture's size; they show in flight, and while driving only on fast computers. 5. Particles: `puffs.js` (tyre smoke, dust, spray, snow, sparks, vapour from the wing tips). 6. Blur by movement: the film pass in `looks.js` works out from the depth where every point was one frame ago; it is off when the system asks for less motion. The rock pictures `rock.jpg` and `rock-n.jpg` are made from Poly Haven's `marble_cliff_04` (CC0) by `tools/surfaces.py`. Shaders use slopes worked out before a branch (`textureGrad`) so that flat land skips the rock.

Buildings (v26): `worker.js` cuts long blocks into rows of houses (`rows`), paints long walls of other blocks as several houses (`look`), looks through each wall for a neighbour (`next`) so that hidden walls are left out, and gives roofs ledges, gutters, tiled slopes and dormers. For each front it sends one row of numbers (`fronts`); `fronts.js` turns those near the player into sills, shutters, balconies, bay windows and doorsteps that sit on the painted windows. Outlines and heights come from the map; the fronts themselves are invented in the style of each country.

Light (v27): `light.js`. `Shade` works out from the depth of the picture how much sky each point sees (soft shade under cars, awnings and in corners) and measures how bright the picture is, so that the film pass can settle the exposure and bend very bright walls gently. `Mirror` draws the street around the car into a small cube, one side per picture, for the paint and the windows; phones and slow computers mirror the sky alone. The shade is adapted from [KOMOREBI](https://github.com/Leonxlnx/komorebi) by Leonxlnx (MIT, see `LICENSE-komorebi.txt`), and the other two follow its ideas.
