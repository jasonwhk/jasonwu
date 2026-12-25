/* One character is one cell: . button, 1 button over a hole, 2 over a hole that needs two buttons, x sewn-on button, X sewn-on over a hole,
   k knot of wool, K knot over a hole, m moth, M moth over a hole, c thimble, space no cloth.
   use: which colours fall. want: colour to number. moves: length of the tape. par: moves for three gold buttons (see test.js). */
const L = (t, say, map, moves, par, more = {}) => ({ t, say, map: map.split('/'), moves, par, ...more });
export const CUSTOMERS = [
  { who: 'Hedgehog', cloth: 'denim', about: 'cannot keep a jumper whole for a day' },
  { who: 'Giraffe', cloth: 'cord', about: 'needs more scarf than most' },
  { who: 'Flamingo', cloth: 'velvet', about: 'has cold knees' },
  { who: 'Rhino', cloth: 'tweed', about: 'is going to the opera' },
  { who: 'Sheep', cloth: 'tartan', about: 'would like to look like a wolf' },
  { who: 'Emperor', cloth: 'silk', about: 'was told his last suit was invisible' },
];
export const LEVELS = [
  L('Pocket flap', 'Swipe a button to swap it with its neighbour. Line up three.', '......./......./......./......./......./.......', 12, 7, { use: '0124', want: { 0: 30 } }),
  L('Left elbow', 'Hedgehog has made holes. Match buttons on top of a hole to mend it.', '......./......./.11111./.11111./.11111./......./.......', 12, 7, { use: '01235' }),
  L('Right elbow', 'Four in a row makes a zip. Match the zip to open it.', '1.....1/.1...1./......./.11111./......./.1...1./1.....1', 27, 14, { use: '01245' }),
  L('Prickly collar', 'An L or a T makes a pincushion. It bursts everything around it.', '1.....1/......./..1.1../......./..1.1../......./1.....1/.......', 22, 13, { use: '01345', want: { 0: 25 } }),
  L('Whole jumper', 'Five in a row makes a spool. Swap it with a button to take every button like it.', '.......1/1.....11/11...111/.111111./..1111../..1111../..1111../........', 21, 12, { use: '01234' }),

  L('Long scarf', 'Some holes go right through the lining. Mend those twice.', '......./..222../......./..222../......./..222../......./.......', 13, 8, { use: '01235' }),
  L('Polo neck', 'Webster has dropped his thimbles. Let them fall off the bottom of the cloth.', '..c.c../......./......./......./......./......./......./......./.......', 45, 20, { use: '012345' }),
  L('Longer scarf', 'Swap a zip with a zip, or with a pincushion, and see.', '1.. ..1/1.. ..1/1.. ..1/1.....1/......./1.....1/1.. ..1/1.. ..1/1.. ..1', 44, 20, { use: '01234' }),
  L('Four long socks', '', '.c. .c./... .../... .../......./......./... .../... .../... .../... ...', 23, 11, { use: '0134' }),
  L('Far too much scarf', '', ' ..... /.22222./.2...2./.2.c.2./.2...2./.2...2./.22222./......./ ..... ', 23, 15, { use: '01235' }),

  L('Left leg warmer', 'Some buttons are sewn on. Match one to cut its thread, then match it again.', '......./..xxx../......./..xxx../......./..xxx../......./.......', 45, 32, { use: '012345', want: { 4: 35 } }),
  L('Right leg warmer', '', '......./.X...X./..X.X../...X.../..X.X../.X...X./......./.......', 40, 22, { use: '012345' }),
  L('Feather boa', '', '..... ../.1... 1./..1.. .1/x..1...x/x...1..x/1. ..1../.1 ...1./.. .....', 16, 10, { use: '0345', want: { 4: 40 } }),
  L('Knee mittens', '', '...c.../......./xxxxxxx/......./.11.11./.11.11./.11.11./.......', 45, 24, { use: '012345' }),
  L('Evening tutu', '', '  ....  / ...... /...11.../..X11X../.X1111X./X111111X/......../........', 45, 23, { use: '012345' }),

  L('Bow tie', 'Knots do not move. Match right beside one to pull it loose.', '......./......./K.....K/KK...KK/K.....K/......./......./.......', 38, 25, { use: '012345', want: { 5: 30 } }),
  L('Horn cosy', '', '...2.../...2.../..222../..222../.KKKKK./......./......./.......', 24, 14, { use: '012345' }),
  L('Opera gloves', '', '......../......../.K....K./.KK..KK./.KK..KK./..K..K../......../........', 32, 22, { use: '012345', want: { 1: 30 } }),
  L('Cummerbund', '', '.c...c./......./kkk.kkk/......./.2.2.2./......./.2.2.2./.......', 28, 14, { use: '01345' }),
  L('Very large waistcoat', '', '......../..k..k../.2k..k2./.2x..x2./.2x..x2./.2k..k2./..k..k../........', 41, 25, { use: '012345', want: { 0: 30, 2: 30 } }),

  L('Wolf ears', 'A moth! It chews a new hole every turn, unless you match right beside it.', '......./.1...1./......./...m.../......./.1...1./......./.......', 18, 11, { use: '01235', shoo: true, want: { 5: 30 } }),
  L('Wolf paws', '', '1.....1/.1...1./......./..M.M../......./.1...1./1.....1/.......', 43, 21, { use: '012345', shoo: true }),
  L('Bushy tail', '', '......22/.....22./....22../...M..../..22..../.22...../22....../........', 45, 28, { use: '012345', shoo: true }),
  L('Big teeth', '', '......./m.....m/......./k.k.k.k/.1.1.1./.1.1.1./......./.......', 27, 11, { use: '012345', shoo: true }),
  L('Sheepskin wolfskin', '', '......../.m....m./...11.../..1221../..1221../...11.../...xx.../........', 22, 11, { use: '012345', shoo: true }),

  L('Velvet slippers', '', '... .../... .../.2. .2./222.222/222.222/.2. .2./......./.......', 29, 17, { use: '01345' }),
  L('Ermine trim', '', '......../xXxXxXxX/......../..k11k../..k11k../......../XxXxXxXx/........', 45, 23, { use: '01235' }),
  L('Imperial cape', '', '...cc.../......../..x..x../.kx..xk./.1.11.1./11.11.11/11....11/........', 45, 27, { use: '012345' }),
  L('Long live the train', '', '...  .../.c.  .c./...  .../kkk..kkk/......../.222222./.2....2./.222222./........', 35, 18, { use: '01234' }),
  L('The new clothes', 'Every last button, please.', '...cc.../.m....m./......../kx.11.xk/..1221../..1221../..1111../........', 45, 24, { use: '012345', shoo: true }),
];
export const ENDLESS = { t: 'The button jar', say: 'The tape gets longer for every zip, pincushion, spool and long chain.', jar: true, map: Array(8).fill('.......') };
