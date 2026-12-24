// Twelve biscuits to a row. Letters are icing colours: p pink, w white, y yellow, m mint, b blue, r red,
// o orange, g green, c chocolate, k liquorice. G is gingerbread (two bites), # a baking tray (never breaks),
// ! a shaken can (bursts and takes its neighbours along), ? a parcel that always holds a treat.
// slide: rows that move sideways. cat: the row whose top the cat walks on.
export const CHAPTERS = ['Breakfast', 'Tea time', 'Baking day', 'Midnight snack'];
export const LEVELS = [
  { t: 'Elevenses', say: 'Drag to move Long Dog. Let go to throw the ball.', map: [
    'pppppppppppp', 'wwwwwwwwwwww', '.yyyyyyyyyy.', '..m?mmmm?m..'] },
  { t: 'Big Bone', say: 'Sausages make a long dog longer.', map: [
    '.ww......ww.', 'wwww....wwww', 'wwww....wwww', '.wwwwwwwwww.', '..www??www..', '.wwwwwwwwww.', 'wwww....wwww', 'wwww....wwww', '.ww......ww.'] },
  { t: 'Battenberg', say: 'The ball flies off to the side you catch it on.', map: [
    'cccccccccccc', 'cpppppyyyyyc', 'cpppppyyyyyc', 'cpppp?yyyyyc', 'cyyyyy?ppppc', 'cyyyyypppppc', 'cyyyyypppppc', 'cccccccccccc'] },
  { t: 'Sunny Side Up', say: 'Long Dog does not like lettuce. It makes a short dog.', map: [
    '...wwwwww...', '..wwwwwwwww.', '.wwwyyyywwww', 'wwwyyooyywww', 'wwwyo??oyww.', '.wwyyooyywww', '..wwyyyywwww', '...wwwwwwww.', '....www.....'] },
  { t: 'Not the Cat!', say: 'Get the ball up behind the ears.', map: [
    'oo........oo', 'ooo......ooo', 'oooooooooooo', 'oooooooooooo', 'okkooooookko', 'okgoo??oogko', 'oooooppooooo', 'owwwwkkwwwwo', '.owwwwwwwwo.', '..oooooooo..'] },

  { t: 'Catch Me If You Can', say: 'Gingerbread is hard. It takes two hits.', map: [
    '....GGGG....', '...GwGGwG...', '...GGrrGG...', '....cccc....', 'GGGccccccGGG', 'GwGcc??ccGwG', '....cccc....', '...GGppGG...', '...GG..GG...', '..GGG..GGG..'] },
  { t: 'One Strawberry', say: 'Hit many biscuits before the ball comes back and each one counts for more.', map: [
    '....gggg....', '..gggggggg..', '.rrrggggrrr.', 'rryrrrrrryrr', 'rrrrry?rrrrr', '.rryrrrryrr.', '.rrrrrrrrrr.', '..rryrryrr..', '...rrrrrr...', '....rrrr....'] },
  { t: 'Shaken, Not Stirred', say: 'Somebody shook the cans. Hit one!', map: [
    'bbbbbbbbbbbb', 'bb!bbbbbb!bb', 'bbbbbbbbbbbb', 'wwww!ww!wwww', 'wwwwwwwwwwww', 'pp!pp??pp!pp', 'pppppppppppp'] },
  { t: 'Fish Fingers', say: 'A chilli burns right through.', map: [
    '....bbbb....', 'b..bbbbbbb..', 'bb.bmmmmbbb.', 'bbbbmm?mbkwb', 'bbbbmmmmbbbb', 'bb.bmmmmbbb.', 'b..bbbbbbb..', '....bbbb....'] },
  { t: 'Top Shelf', say: 'The cat was here first. She will not move for a ball.', cat: 6, map: [
    'yyyyyyyyyyyy', 'oooooooooooo', 'pp?pppppp?pp', '............', '............', '............', 'wwGGwwwwGGww', 'cccccccccccc'] },

  { t: 'Tray Bake', say: 'Baking trays never break. Go around them.', map: [
    'pppppppppppp', 'p#pppppppp#p', 'yy##yyyy##yy', 'yyyyyyyyyyyy', 'ooo#oooo#ooo', 'oooo?oo?oooo', '##..oooo..##'] },
  { t: 'Short and Stout', say: 'Tip it over, pour it out.', map: [
    '.....kk.....', '...bbbbbb...', 'b..bwbbwbbbb', 'bb.bbwwbb..b', '.bbbw??wb..b', '..bbbwwbb.bb', '...bbbbbbbb.', '...bbbbbb...', '..GGGGGGGG..'] },
  { t: 'After the Rain', say: 'Something is hidden at the end of it.', map: [
    '..rrrrrrrr..', '.roooooooor.', 'royyyyyyyyor', 'royggggggyor', 'roygbbbbgyor', 'roygb..bgyor', 'roygb..bgyor', 'wwww....wwww', 'w?www..www?w'] },
  { t: 'Drawers', say: 'Who left the drawers open?', slide: { 0: 1, 2: -1, 4: 1, 6: -1, 8: 1 }, map: [
    '..pppppppp..', '............', '..yyy??yyy..', '............', '..GGGGGGGG..', '............', '..mmm!!mmm..', '............', '..bbbbbbbb..'] },
  { t: 'The Postman', say: 'Long Dog has waited for this all day.', map: [
    'GGGGGGGGGGGG', 'wrwwwwwwwwrw', 'wwrwwwwwwrww', 'wwwrwwwwrwww', 'wwwwrrrrwwww', 'wwwwwrrwwwww', 'wwwwwwwwwwww', 'wwwbb??bbwww', 'GGGGGGGGGGGG'] },

  { t: 'Swiss Roll', say: 'Everybody is asleep. Crunch quietly.', map: [
    'cccccccccccc', 'cwwwwwwwwwwc', 'cwccccccccwc', 'cwcwwwwwwcwc', 'cwcwccccwcwc', 'cwcwcp?cwcwc', 'cwcwcwwwwcwc', 'cwcwccccccwc', 'cwcwwwwwwwwc', 'cwcccccccccc'] },
  { t: 'Fast Food', say: 'The burger is moving. That is a bad sign.', slide: { 0: 1, 1: 1, 3: -1, 5: 1, 7: -1, 8: -1 }, map: [
    '...oooooo...', '..oowoowoo..', '............', '..gggggggg..', '............', '..!GGGGGG!..', '............', '..oooooooo..', '...oo??oo...'] },
  { t: 'Witch’s Cottage', say: 'Nobody home? Start with the roof.', map: [
    '.....rr..kk.', '.....ww..kk.', '....wGGw.kk.', '...wGGGGwkk.', '..wGG??GGww.', '.wGGGGGGGGw.', 'wwwwwwwwwwww', '.GyyGccGyyG.', '.GyyGccGyyG.', '.GGGGccGGGG.'] },
  { t: 'Moon Cheese', say: 'The cat is awake as well.', cat: 10, map: [
    'y...yyyy....', '...yyyy....y', '..yyyy......', '..yyyy..w...', '..yy?y....!.', '...yyyyy..y.', '....yyyyyy..', '............', '............', '............', '##bbbbbbbb##', 'bb?bbbbbb?bb'] },
  { t: 'Many Happy Returns', say: 'It is Long Dog’s birthday. The whole cake is for him.', map: [
    '.y..y..y..y.', '.r..b..m..p.', '.r..b..m..p.', 'wwwwwwwwwwww', 'wpwwpwwpwwpw', 'pppppppppppp', 'pGppG??GppGp', 'cccccccccccc', 'yy!yyyyyy!yy', 'cccccccccccc', '#..#....#..#'] },
];
export const ENDLESS = { t: 'Bottomless Tin', say: 'The biscuits keep coming. Do not let them reach the dog.', endless: true, map: ['pppppppppppp', 'yyyyy??yyyyy', 'mmmmmmmmmmmm', 'bbbbbbbbbbbb'] };
