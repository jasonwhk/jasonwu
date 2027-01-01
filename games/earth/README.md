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

Trees (v28): `tools/grow.js` grows seven kinds of trees and some ground plants once, offline: clouds of foliage, limbs that reach for them, thickness from what each branch carries, and shade inside the crown, in three steps of detail. `tools/trees.html` models the leaves one by one and photographs them into one picture. The results lie in `trees/` (about 1.7 MB); `tools/trees.cjs` and `tools/trees.py` make them again. `trees.js` gives every tree of the map a kind that suits the latitude, height and country (one kind per street, small groups in parks), draws the nearest ones in detail and lets the steps dissolve into each other; ground plants stand only below trees near the player. Seasons, snow and wind come from `sky.js` and the shader. Palms are still drawn by `local.js`. Bark: bark_brown_02 from [Poly Haven](https://polyhaven.com/license), CC0. The way the crowns are built is learned from KOMOREBI; the code is our own.

Traffic lights (v29): `lights.js`. The map squares carry no traffic lights, so the game works out where they stand: where bigger streets of a town cross, more often in a North American grid. Junctions of split carriageways count as one, all lights follow the clock and the place alone. Cars, the self-driving car and whoever waits behind the player respect them; the player may do as they like, and "Max" ignores them. Posts at the stop line with an arm in most countries, across the junction in North America and East Asia, lying flat in East Asia.

Rush hours (v29): `rush.js` holds how full streets and pavements are at which hour and day; `clock()` in `sky.js` says what time it is at the place, or at the time picked in the Sky panel. Up to 44 cars on phones and 76 on computers.

Spoken directions (v29): `voice.js` uses the voices of the device (Web Speech). Turns are announced early and again just before; street names are read by a voice of the country where the device has one.

Car radio (v29): `music.js` streams the files in `radio/` through the game's volume. All from Freesound, all CC0 1.0: Easy Going Music Loop (691837) and Chance (686644) by Seth_Makes_Sounds, 80s synthWAVE Vibe Loop (386941) by SSS_Samples, Circuit Synthwave Alt (460358) by Doctor_Dreamchip, Slow Afternoon (883530) and Lobby Bossa (883494) by caboodle.tools (these two composed with an AI model, says their author). Levelled to about -18 LUFS. The Sound button opens the choice of stations, directions on or off, and mute (key M).

Looks (v30): `shops.js` draws thirteen kinds of shops; the worker picks the kind from the map (a hairdresser gets mirrors, a bakery loaves) and sends it in the colour of the shop front. `glass.js` is the curtain wall of office towers, worked out in the shader: leaning panes, a mirrored sky and made-up skyline, blinds, lit floors at night. `aged()` in `scans.js` lets walls fade and streak. `classics.js` holds rough boxes of the great deserts, where bare ground is sand and parks stay green. In Europe and Latin America pedestrian zones and the small streets that lead to them are cobbled (the map does not say which streets really are). `palms.js` makes coconut, date and fan palms. New scans from [Poly Haven](https://polyhaven.com/license), CC0: cobblestone_floor_08, coast_sand_02, snow_02 (sand and snow hold relief in red and green, light and dark in blue).

Motorcycle (v31, new model in v39): `moto.js` puts the Nachtigall and its rider together from the parts in `cars/moto.bin`. It leans with speed and turn (`lean()`), and the camera has a rider's view: arms on the bars, a speed display and two mirrors, which show a small picture of the street behind, taken every second frame.

Challenges (v31): `play.js`, opened with "Play" or the L key. Parcel run: five deliveries, each with a clock worked out from the length of its route. Time attack: a round of seven gates through the streets around the player, with the ghost of the best run; the course is kept, so times can be compared. Land it: three landings by hand on a target, points for close, soft and level. Best results stay on the device. Rounds that self-drive helped with do not count as a best.

Playing with friends (v31): `friends.js`. A room has a code of five letters and holds eight players; the link with `?room=CODE` lands a friend in the same city, next to the others. Everybody sees the others' cars, bikes, planes and walkers, and a time attack can be raced together. Phones reach each other through the small relay in `../any-city-relay`, which passes messages on and keeps nothing. Sent are the name one typed, the vehicle and the place in the game, never the real place of the player. `RELAY` in `friends.js` holds its address; without one this part stays hidden. On localhost `?relay=ws://localhost:8787` sets it for tests.

People (v33): `people.js` with the files in `people/`. Eight people were made once, offline, with `tools/people`: bodies, clothes, hair and skins from [MakeHuman](http://www.makehumancommunity.org/) (assets CC0), posed, the cloth let fall in Blender, then baked to a small shape and one picture. The walk bends hips, knees, shoulders and elbows in the vertex shader; far away a lighter shape stands in. Who is about depends on region and season (`cast()`).

Cars (v33): `cars.js` with `cars/`, made by `tools/cars`: bodies drawn from a few outlines per kind, seams, lamps, windows and handles painted by formula. Traffic, parked cars and five cars of the garage share them. Paint is a mask, so every colour works. A soft dark slab under each car stands in for the shade that a shadow map is too coarse for.

Street furniture (v33): `props.js` with `props/`: lamps, benches, café tables, hydrants, junction boxes, boards, bins and electricity poles from Poly Haven (CC0: street_lamp_01, modular_street_seating, outdoor_table_chair_set_01, fire_hydrant, utility_box_01, utility_box_02, standing_chalkboard_01, metal_trash_can, modular_electricity_poles), made lighter by `tools/props`; bicycles, racks, bollards and signs are our own. `WAY` says what is usual where.

Water (v33): five layers of waves in `land.js`. The water writes no alpha, and by that the last pass in `clouds.js` (`banks()`) finds it and mirrors what the picture already shows of the banks, bridges and lights.

Landmarks (v33): `marble.js` works out what walls are made of from the place on the wall, without pictures: courses of stone, pointed windows with tracery, marble, concrete, riveted iron, panes, steel, tiles. `MADE` in `marks.js` names the material of each landmark; `masonry()` does the same for quays, chimneys and ordinary churches.

## v34: the jet

`jet.js` builds a twin-engined jet in the paint of the car, with its flames, the shell of vapour at the speed of sound and its sound (`createRoar`). `hull.js` holds the parts that both aircraft share. `CRAFT` in `plane.js` has the numbers of each: the jet cruises at 270 m/s, reaches 480 m/s near the ground and 950 m/s high up with the afterburner, and climbs to 20,000 m. The button Jet / Propeller in the bar (key J) changes the aircraft in the air; the choice is kept in `city-craft`. Pressing Land from high up lets the jet come down by itself first.

From about 1,000 m the globe of `space.js` is drawn behind the city by the game's own camera (`under`), and from 6,500 m alone; the painted squares fade at their rim (`EDGE`). `space.height` gives the height of the land where no square is loaded. `below` and `flightFrame` in `world.js` hold it together.

Date line (v37): the map has an edge at 180°, the world does not. `toW()` in `world.js` takes the nearer copy of a place, `toU()` stays between 0 and 1, and the worker fetches squares beyond the edge from the other end. The line of a trip may run on below 0 or above 1 (`plan.js`), and `here()` in `trip.js` counts along with it. San Francisco to Tokyo off-road is 9,534 km that way, not 27,426.

Jet challenges (v38): `aces.js`, in the Play panel under "With the jet". Canyon runs: four ways through the Alps (`CANYONS`), rings worked out from the height map so that the line between them stays clear of the ground. Ring race: twelve rings over the place where one is, a loop or an eight, kept in `city-rings` so that the same one can be flown again. Speed record: from one city to another by hand, with the nearest big cities offered first; it ends five kilometres from the middle of the destination. A missed ring costs ten seconds, touching the ground only speed. Best times and the ghost of the best run stay on the device (`city-jets`). `PACE` holds the speeds for the medals. A run that self-fly helped with does not count. In a room everybody is asked to join, wherever they are; those further away are brought to the start and the race begins after 45 seconds instead of 18. The relay passes these races on without a change, and versions before v38 ignore them.

## v39: motorcycle, Appassionata and Sonata

These three have models of their own, made offline by `tools/cars` (`bike.py`, `rider.py`, `parts.py`, `finepaint.py`; `make.sh` runs everything). The two bodies are painted like the other cars, with pictures for each. Everything else (engine, wire wheels, lamps, chrome, cabin, rider) is a kit: solid parts whose corners carry colour, shade, polish, metal and paint, so they need no pictures. `kit.js` loads and lights them and adds the grain of leather and cloth from close by. Files ending in `-s` are the light versions for phones.

They are fetched when somebody first drives them (`parts()` in `garage.js`), and the pictures of cars that the player does not drive leave the graphics memory (`rest()` in `cars.js`). The Sonata's cabin serves the driver's view as well; the other cars have cabins of their own (v48).

## v40: night rides

`rides.js` holds ready-made motorcycle tours through six cities after dark: the start, the sights, and for each sight a street from which it can really be seen in the direction one comes along (found by drawing small pictures with and without the landmark). One tap on the start page, or "Night rides" under "Go to", dives there, puts the player on the Nachtigall in the rider's view and sets off. Each sight is the end of one leg for `nav.js`; the next leg is worked out while the current one is ridden, so there is no pause, and 2×, 4× and Max stay on. `glance()` turns the rider's head towards a sight that comes near (not when the system asks for less motion). `weather.hold` in `sky.js` keeps the night until the player picks a time or goes elsewhere; then the own car and view come back too. Landmarks are floodlit after dark (`marble.js`).

## v41: snow

`snow.js` holds everything about snow; `weather.P.cov` in `sky.js` still says how much of it lies.

- Falling: flakes fill three boxes around the camera, one inside the other: a few close by and out of focus, the many that one sees, and small ones up to 35 m away. Each is a ragged clump that turns and sways; after dark the headlamps pick them out.
- Lying: `lie()` mixes the scanned relief at three sizes (two on phones) into grain and drifts, `glint()` lets single crystals flash in sunlight, `dent()` turns a height into a lean. `snowy()` puts this on whatever looks up: roofs, landmarks, awnings, window sills, street furniture, cars. Parked cars are snowed in, moving ones hardly; the player's car collects snow while it stands in a snowfall and loses it while driving (`uOwn`).
- Streets have two worn ruts per lane. For that the worker adds the width of the street, in hundreds of metres, to the kind of surface in `aT`. Round it before use: an interpolated number flickers between two counts of lanes.
- The eaves carry a soft roll of snow (`roll()` in `worker.js`, material `snow`), which is hidden and costs no drawing time without snow.
- Tracks: `createTracks()` lays strips behind the wheels and prints behind the shoes, the oldest strip being used again for the newest. Falling snow fills them in after about two and a half minutes.

## v42: less to draw, less to load

After a video on speeding up games in the browser (culling, simpler shapes, pooling, smaller files). Most of its other techniques were in the game already: trees and people in steps of detail, one draw for many equal things, streets and houses made from numbers.

What is out of sight is not drawn. `blocks()` in `worker.js` sorts the walls and roofs of a square into blocks of about 96 m and notes how far each reaches. `sight.js` tests them for every picture: is the block inside the picture, and does a row of houses stand in front of it? For the second question rays run out from the eye and remember how high the walls rise that they cross (the horizon), from where the camera is and from where it will be a moment later. The tests stop at walls that turn their back or do not reach the ground. In the air and at "Max" only the first test counts. Shadows have a list of blocks of their own. A camera other than the main one (mirrors) gets everything.

Cars, moving and parked, share a few meshes that `draw()` in `streets.js` fills for every picture: the nearest in full, further ones with 1,200 and 600 instead of 3,300 triangles, shadows with 300. The simpler shapes are lists of corners of the full one, made by `tools/cars/steps.mjs` and kept at the end of `cars.bin`.

The trees load while the player chooses a place, and three.js is the short version.

## v43: cards for distant trees

Trees further away than 95 m (phones) or 170 m (computers) are drawn as cards of two triangles that look at the eye, one draw for all the trees of a square. `photos()` in `trees.js` takes the pictures for them when the game starts: seven kinds, from six or eight sides and three heights, into two atlases that hold colour, normal, shade and wood. The light, seasons and snow are therefore worked out on a card just as on a tree; when the leaves fall or come back, the pictures are taken anew. Between two views, and between tree and card, the points of the picture go over one by one; while that happens both lie nearly flat in depth (`FLAT`), because the soft shade would otherwise see holes. Shadows come from the simple tree near the eye and from cards that face the sun beyond. The third step of detail, which used to stand for every tree of the map, now fills a small pool around the eye.

## v44: a dive without stops

Two things used to stop the picture in the clouds. The fall waited at 9.5 km until the first square of the city was there, and the first picture of the city (at 4.8 km) had to translate some thirty shaders and hand over all shapes at once.

`warm.js` now gets the city ready in steps of 5 to 7 ms per picture: shaders are translated in the background, then five objects at a time are drawn once into a picture of 16 by 16 points that nobody sees. What is not ready is kept out of the real picture. In orbit it does the same for everything that is there from the start. `space.js` asks `X.set()` whether the city is ready; until then the fall slows down but goes on, down to `WAIT` at the lowest. The mist that hides the edge of the city is made of torn clouds instead of an even layer, so that one sees the land coming closer. `tools/pace.cjs` measures how evenly a dive goes (heights over time, time spent nearly still, longest step).


## v45: a shade of its own for the motorcycle

The motorcycle used the dark slab made for cars (`ownDark` in `streets.js`), which is twice as wide as the bike and showed as a black rectangle on snow. It now has `bikeDark`: slim, faint, and darkest where the wheels touch the ground. The round shade of `world.js` (`shadeP`) is off for it as well.

## v46: city jobs

Four jobs under Play, in any city, paid in coins that buy seven more cars.

- `missions.js`: `createJobs(X, host)` holds all four. **Taxi shift**: people wave at the kerb (`guest()` in `people.js`), every fare adds time, tips depend on time, knocks and drifting; when the clock runs out the last passenger still has to get home. **Courier**: a board with three orders, a pickup, a deadline (half pay when late), knocks cost a share that depends on the goods. **Catch the thief**: stay within 15 m or bump the car until the bar is full; twelve thieves, each a little quicker. **Getaway**: two to four police cars follow; reach the hideout without being boxed in.
- The other cars in a chase (`drive`, `flee`, `hunt`) follow the same street graph as the self-drive and are kept in `pool`. They are hidden while the camera is inside them.
- Pay: `SHARE` in `missions.js`. Self-drive at 1× halves it, 2×, 4× and Max pay nothing. The older challenges pay as well: parcels their coins, the others 20 per star.
- `purse.js`: coins and bought cars, `city-purse` in localStorage. Progress of the jobs is in `city-jobs`.
- Cars for sale are the `tuned(...)` lines in `garage.js`: a base car, a price, `wear` (roof fittings, built in `extras.js`) and `livery` (stripes, a piece of GLSL in `LIVERY`). Cars without a `price` are free. To test, `W_.play.jobs.purse.earn(5000)` in the console.

## v47: twenty more landmarks

`marks2.js` holds them and `marks.js` adds them to its list: Empire State, Flatiron, Chrysler, One World Trade Center and the Statue of Liberty in New York, Burj Khalifa, Petronas Towers, Notre-Dame, St Paul's, St Peter's, Florence Cathedral, Parthenon, Reichstag, Willis Tower, the Capitol, Bank of China Tower, Shanghai Tower, Temple of Heaven, Post Tower in Bonn, Pantheon.

- Place, direction, outline and heights come from the building outlines of the map tiles; `put(a, o, x, z)` moves a place by metres. Everything else is drawn from memory of what they look like, in simple shapes.
- Helpers for further ones: `prism` (walls over any outline), `skin` (a curved surface with soft shade), `limb`, `gable`, `col`, `rose`.
- `marble.js` has three new materials for houses with many windows: `bays` (windows between piers that run all the way up), `rows` (one by one), `bands` (around the house). The number behind it widens the bays. Some windows are lit after dark.
- `hide` leaves out the map's own buildings and trees in that box, `solid` keeps cars out. `foot` (set for all of them) puts them at the middle height of the ground around, on a plinth 15 m deep, because the height map has holes and hills. `far` lets one be seen from further away: the Statue of Liberty stands out in the water.
- `tools/marks.html?n=Chrysler&h=30&night=1` shows one alone.

## v48: cabins

From the driver's seat every closed car used to show an older model's bonnet, or nothing at all. Now there are six cabins, one per body: `coupe` (Loreley, Rhapsodie), `hatch` (Flitzer, Kugelblitz), `sedan` (Kanzler, Droschke, Streife), `suv` (Drachenfels, Fennek), `van` (Kasten, Eisbär), `super` (Appassionata, Prestissimo). Cars borrowed from the street have them too. The older models (`seat.glb`, `seats.glb`) are gone.

- `tools/cars/cabin.py` makes them from the same outlines as the bodies (`KIND` in `car.py`), so pillars, belt and roof fit. `CF` holds what differs: eye, dashboard, colours, seats. `look` as a last word draws three test pictures. The eye must agree with `eye` in `garage.js` (height, ahead, right).
- `cars/<body>-in.bin` (`-s` for phones) is a kit like those of v39, with `meta`: where steering wheel, needles and wipers turn. It is fetched when somebody first looks from the seat (or picks the view before it) and leaves the graphics memory with that view.
- `cabin.js` moves the parts. The body is drawn as always: its walls look outwards and vanish from inside, the bonnet and the mirrors stay.
- `sunny()` in `kit.js` works out for every point whether the way to the sun leaves through a window or through roof and doors, so patches of sun wander through the cabin in a bend.
- The camera is fixed to the car body and takes over six tenths of its roll (none if the system asks for less motion). In a closed cabin rain and snow keep 1.25 m away (`uIn` in `snow.js`) and the near plane is at 0.12 m.

## v49: leaf by leaf, and what grows below

- `leaves.js`: a tree nearby is made of some six hundred cards with the picture of a spray of leaves. A card closer than about 9 m (phones 5 m) gives way to the leaves of that picture, one by one, in the same places: folded, veined, each with its own tone, trembling in the wind. Firs get their needles. `tools/trees.html` writes down where each leaf of a picture lies (`leaf-…` and `twig-…` at the end of `trees.bin`), so card and leaves match and the change needs no dissolving. At most 260 sprays at once (phones 90), nearest first; fewer at speed, none in the air or once a slow computer has stepped down (`me` in `world.js`).
- Phones now draw the nearest four trees in full detail (`CAP`, `R0` in `trees.js`). The nearest crowns are drawn twice: first only their depth (`early`), so that light is worked out for the foremost leaf alone.
- `floor.js`: grass in blades, ferns, bushes, young trees, fallen branches and trunks, daisies, white herbs, dry leaves, up to 44 m around the eye (phones 21 m), in two steps of detail. The worker says what the ground is (`mask`: 1 water, 2 lawn, 3 wood, 4 open land); what stands where follows from the place alone. Nothing grows on streets, pavements, paths, in deserts or above the tree line. Under snow the grass disappears and the flowers with it. Plants bend down under the car and the feet (`uMe`).
- The shapes come from `floor_()` in `tools/grow.js`. `bundle()` only appends to `trees.bin`; the pictures stay as they are as long as the dice (`rng`) in `trees.html` are not touched.
- The floor of a wood is brown with fallen leaves: `litter()` in `world.js`, wherever the worker painted `#50ff00`.
- Trap: a card that dissolves into leaves point by point turns nearly black in the soft shade (see v43), therefore the change happens at once.

## v50: the parts kit, and light between the houses (computers only)

Houses near the eye are put together from real parts instead of being painted. The parts know nothing about a city, so they can be used anywhere; phones keep the painted houses of `fronts.js`.

- `tools/pieces/pieces.py` makes the parts in Blender (`python pieces.py ../../pieces [look]`, needs `bpy`, `numpy`, `scipy`; `look` adds test pictures). Every part comes twice, full and light (`name-`), in `pieces/pieces.bin`: windows, surrounds, shutters, doors, balconies, railings, ledges, shop fronts, signs, lanterns and so on.
- To add a part: write a function there, call it in `build()`, run the script. Vertex colour holds the shade, `paint` says whether a surface takes the first or the second colour that the game chooses.
- `pieces.js`: `KIND` says for every style of house where the openings are, the colour and pattern of its wall; `dress()` holds the rules which part goes where. A new style of house is a row in `KIND` and a few lines in `dress()`. `openings()` cuts the holes into the wall material, `inside()` works out the rooms behind the glass.
- Parts stand up to 150 m around the eye, in full within 46 m, at most 26,000 at once (`R`, `FULL`, `PER`). Values that are the same for a whole part must be `flat varying`: interpolated, they differ by a hair from pixel to pixel and the dice (`rh`) turn that into noise.
- The worker marks walls that take parts by adding 32 to u, plinths and parapets by adding 64.
- `canyon.js`: two small height maps from above say how much sky every spot sees and how much sunny ground lies nearby. `clouds.js` lays that over the picture: narrow streets are darker, walls above sunny ground glow. Worked out again only after 24 m, new houses or a moved sun.
- `lacquer()` in `kit.js`: car paint with houses mirrored in it. `../any-city/scans/hi` holds finer surfaces (Poly Haven, CC0: white_stucco_02, painted_plaster_wall, brick_wall_006, clay_roof_tiles_03, asphalt_04, concrete_pavement_02, cobblestone_floor_08).

## v56: people with faces, and real rooms behind the shop windows (computers only)

- `tools/folk/folk.py` makes the people: bodies, clothes, hair, shoes and skins of MakeHuman, fitted to sixteen different bodies, posed, thinned, and laid out on one sheet (`people/folk-c.webp` colour and hair edges, `folk-n.jpg` relief, `folk.bin` shapes in three steps of detail). It needs `bpy`, `numpy`, `scipy`, `fast-simplification`, and two folders: `MH` (`makehuman/data` of github.com/makehumancommunity/makehuman) and `DEB` (`makehuman/data` of the older package 1.1.1, where clothes, hair and skins are included). A new person is a row in `CAST` and one in `FOLK` (`people.js`).
- Licence: the MakeHuman project released all its core assets under CC0 in September 2020 (`LICENSE.md`, section C, and "What changed regarding the license in 2020?" on makehumancommunity.org). The headers in the 2016 package still show the older licence. The makers' marks on shirts and shoes are painted over.
- Colours of clothes and hair come from the game (`iA`, `iB`, `iC`); skin, shoes, ties and eyes keep their own picture. Phones still use `people.bin` and `people-*.jpg`.
- `tools/rooms/rooms.py` makes furniture, goods, staff, guests and dressed dummies in Blender (`rooms/rooms.bin`, each full and light). Goods carry u, v and a chance instead of a colour; `goods()` in `rooms.js` turns that into tins, books, bottles, bread, fruit, posters or screens, different in every shop.
- `rooms.js`: `LAYOUT` says for each of the thirteen kinds of shop what stands where. A new kind is a new entry there and in `SHOPS`. The worker sends one row per shop (`rooms`, `ROOM_N` numbers). Rooms open up to 48 m around the eye, beyond that the painted rooms of `shops.js` remain.
- A room is drawn just behind its pane (`gl_FragDepth`), whatever the house behind it looks like. The sun falls through the panes: every spot looks up the shadow where its ray leaves the room.

v57 to v59: the people's big pictures are unpacked with `createImageBitmap` and handed to the graphics card in strips of 512 rows, one per frame (`picture()` in people.js), which took a stop of a third of a second out of the dive. `gl_FragDepth` of the rooms is worked out from the distance to the eye instead of the place in the world: the latter is too coarse and made posters flicker from afar. Socks are narrowed where trousers hide them (folk.py).

## v60: the jump from orbit

Choosing a place in orbit (list, search or a click on the globe) no longer flies the camera down by itself. An astronaut stands on a platform 420 km up, under a sign with the name of the place, jumps, falls, opens a parachute and lands beside the parked car. Night rides, trips, flights, resumed games and friends still use the plain dive (`go()` in world.js; `enter()` is the one with the jump).

- `suit.js`: the shapes, made in code. Astronaut with poses (`POSE`, `mix`, `stroll`), platform with the sign, parachute, glow and wind, the pillar of light over the car. `GLOW` makes the figure readable at night.
- `jump.js`: what happens, in phases: wait, come, stand, leap, fall, chute, land. The numbers to tune are at the top: platform at `TOP`, parachute opens by itself at `PULL`, the fall waits at `WAIT` (5,300 m) until the streets are ready. `move()` steers, and glides to the mark when nobody does; `houses()` keeps the landing out of walls and off roofs.
- `space.js`: mode `jump` takes the eye from jump.js; the closed cloud layer (`uK` in the mist) hides the swap from globe to city between 8,500 and 2,000 m; `skip()` is the short way down.
- `world.js`: the pass `falling` draws the figure over planet and city with the eye as origin, so that nothing trembles at 420 km. `waiting()` parks the car and picks the landing mark.
- Keys: Space or Enter jumps and opens the parachute, arrows or WASD or the stick steer, F runs to the car, Esc or Skip goes straight to the car.
- Tests: project files earth/tools/jump (drop.cjs takes pictures of one whole jump, sc.cjs runs single cases: skip1 skip2 skip3 walls water slow moto ride again base leave).

### v61: roofs

Steer under the parachute and a roof is a place to land; let go of the stick above one and you come straight down. Without any steering it still glides over the roofs to the car.

- `roofs.js`: `pack()` (in the worker) collects the triangles that look up, within 560 m (phone) or 800 m of the place, into squares of 6 m; `under()` gives the highest surface below a height and its slope. Only made when somebody jumps (`CFG.roofs`), 1 to 4 MB.
- `world.js`: `roofAt()` asks houses and landmarks, `footY()` is where a foot stands, `overhead()` is the wall test on roofs, `onRoof()` decides about the button. Steeper than about 53 degrees cannot be stood on: one slides off.
- Down again: "Jump off" (F or Space) lifts off with the jets of the suit, as high as the way to the car needs (`leap(true)`, phase `lift`); running over the edge jumps (`leap(false)`); walking stops at the edge.
- Tests: project files earth/tools/jump/roof.cjs (land, walk, jump off; JET=1 uses the button) and lm.cjs (landmarks).

## v62: places where another game begins

Three real places lead to other games of the site: the Effelsberg telescope (Lost in the Noise, pulsar simulator), an arcade on Münsterplatz in Bonn (Snake, Tetris, Multiball, Sokoban, Gravity duel; the arcade itself is invented) and a ski start below the Hahnenkamm in Kitzbühel (the steep Val d’Aube and Col Bleu of powder-rush-test, since v63, and Powder Rush). They are on the start page, in Play under "Where other games begin", and as a pink dot on the small map. At the pink light a button (key E) opens them; the way back leads to the same spot.

- `places.js`: one entry per place, with its shape, its door and its games. **A new place is a new entry in `PLACES`, nothing else.** The shape follows the rules of marks2.js. `also` is a second building with a ground height of its own (the control room at Effelsberg, because the land falls away there). `square` starts exactly at `at`, for places without a street.
- `doors.js`: the light at the door, the button, the sheet with the games, and the way back. `world.js` stops drawing and sound while `doors.on`.
- `stage.js`: the other game in a frame, under a bar with the way back. Its own links to the lists of the site (Games, Simulators and so on) lead back too, and the back button of the browser.
- `big: 1` marks a game that is too heavy beside a city on a phone. There, and only there, the city is left for `inside.html`, and the page builds it again on the way back. The spot waits in `sessionStorage` (`city-back`), which also brings the player back if the phone throws the page away or it is reloaded.
- Tests: project files earth/tools/doors (e2e.cjs place phone|desk, more.cjs, chip.cjs, site.cjs).
