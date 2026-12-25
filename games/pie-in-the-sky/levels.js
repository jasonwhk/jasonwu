/* The five stretches of coast. Each flight line reads: second, bird, path, place, how many, extras.
   Birds: gull, bag (bursts into chips), brolly (hovers), gannet (plunges), tub (tough).
   Place is x at the top, or y for paths that come in from the side.
   Extras: R comes from the right, = comes from both sides, v flies in a V, r flies in a row,
   *cherry, *lemon, *duck and *tea make it a red scarf squadron that leaves that behind when all are hit. */
const STAGES = [
  { t: 'Paddling Bay', boss: 'tub', v: 145, shoot: .2, pace: 175, land: 'beach', flights: `
    2 gull drop 90 4
    5 gull drop 90 4 R
    8 gull loop 110 5 *cherry
    12.5 gull dip 60 4 =
    16.5 gull weave 180 6
    20 gull hook 60 4 =
    24 gull loop 110 5 R *lemon
    28 brolly hover 180 1
    33 gull drop 180 5 v
    36 bag drop 100 1 =
    40 gull cross 110 6
    42 gull cross 170 6 R
    46 gull loop 90 5 *duck
    50 brolly hover 90 1 =
    56 gull weave 100 5 =
    60 tub drop 180 1
    64 gull dip 70 4 = ` },
  { t: 'The Old Harbour', boss: 'shop', v: 155, shoot: .3, pace: 185, land: 'harbour', flights: `
    2 gull dip 60 5
    4 gull dip 60 5 R
    7.5 gull hook 90 5 *lemon
    11 gannet plunge 180 1
    13.5 bag drop 80 1 =
    17 gull weave 180 7
    20 gannet plunge 100 1 =
    24 brolly hover 110 1 =
    28 gull loop 100 5 R *duck
    32 gull drop 70 4 = r
    36 tub drop 110 1
    40 gannet plunge 60 1 =
    43 gull cross 90 7
    45 gull cross 150 7 R
    49 bag drop 180 3 r
    53 gull curl 120 5 *cherry
    57 brolly hover 80 1 =
    59 gull hook 120 4 =
    64 tub drop 250 1
    67 gull dip 90 5 = ` },
  { t: 'The Pink Salt Pans', boss: 'albert', v: 170, shoot: .34, pace: 195, land: 'salt', flights: `
    2 gull curl 110 6
    5 gull curl 110 6 R
    9 gull rise 50 5 *cherry
    13 gannet plunge 90 1 =
    16 bag weave 180 3
    20 gull drop 180 7 v
    23 tub drop 90 1
    26 gull rise 40 4 =
    31 brolly hover 70 1 =
    33 gannet plunge 180 1
    36 gull loop 90 5 R *lemon
    40 gull cross 70 7 =
    44 bag drop 60 1 =
    46 gannet plunge 120 1 =
    50 gull rise 40 5 R *duck
    54 tub drop 270 1
    57 gull weave 90 6 =
    61 brolly hover 180 1
    63 gannet plunge 60 1 =
    66 gull hook 70 5 = ` },
  { t: 'Lemon Hill', boss: 'band', v: 175, shoot: .4, pace: 205, land: 'lemon', flights: `
    2 gull drop 180 7 v
    5 brolly hover 80 1 =
    9 gull loop 80 5 *lemon
    12 gannet plunge 70 1 =
    14 gannet plunge 180 1
    17 bag drop 90 2 = r
    21 gull rise 40 5 =
    25 tub drop 100 1 =
    30 gull curl 100 6 R *cherry
    34 gull cross 60 8
    35.5 gull cross 130 8 R
    39 gannet plunge 110 1 =
    42 bag weave 180 5
    46 brolly hover 120 1 =
    48 gull dip 60 6 =
    53 gull hook 80 5 *tea
    56 tub drop 180 1
    59 gannet plunge 50 1 =
    61 gannet plunge 130 1 =
    65 gull rise 60 6 =
    68 bag drop 180 5 r ` },
  { t: 'The Pier at Night', boss: 'fish', v: 185, shoot: .45, pace: 215, land: 'pier', flights: `
    2 gull curl 90 6 =
    7 gull loop 100 5 *cherry
    10 gannet plunge 60 1 =
    11.5 gannet plunge 180 1
    14 tub drop 90 1 =
    18 gull rise 40 6 =
    22 bag drop 60 2 = r
    25 brolly hover 60 1 =
    27 brolly hover 180 1
    31 gull weave 180 5 *lemon
    34 gull cross 60 8 =
    37 gannet plunge 100 1 =
    39 gannet plunge 40 1 =
    42 bag weave 90 4 =
    46 tub drop 180 1
    48 gull hook 60 6 =
    52 gull loop 90 5 R *duck
    55 brolly hover 100 1 =
    57 gull rise 30 6 =
    61 gannet plunge 60 1 =
    62 gannet plunge 140 1 =
    65 tub drop 80 1 =
    69 gull drop 180 9 v ` },
].map(s => ({ ...s, flights: s.flights.trim().split('\n').map(l => {
  const [at, k, path, place, n, ...x] = l.trim().split(/\s+/), star = x.find(e => e[0] === '*');
  return { at: +at, k, path, place: +place, n: +n, right: x.includes('R'), both: x.includes('='), form: x.includes('v') ? 'v' : x.includes('r') ? 'r' : '', gift: star && star.slice(1) };
}) }));
if (typeof module !== 'undefined') module.exports = { STAGES };
