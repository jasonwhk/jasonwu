'use strict';
/* w: width of the gap. pins: bolts in the rock, besides the two edges of the path. go: who wants to cross.
   mats: what may be used (r road, t timber, c rope). fix: pieces that stay. old: pieces that are there and can go.
   kr: the purse. par: what the troll says it costs. no: boxes that must stay empty. s: a bridge that works. */
const LEVELS = (() => {
  const R = (w, from = 0) => { let o = ''; for (let x = from; x < w; x += 2) o += `r${x},0,${x + 2},0 `; return o; };
  return [
    { ch: 'Triangles', t: 'Trip, trap', w: 4, pins: [[2, 0]], y0: 0, y1: 0, go: ['kid', 'kid'], mats: 'r', kr: 40, par: 40, s: R(4),
      say: 'Two kids want the grass on the other side. Drag from the bolt on the left to the one on the rock, then on to the right. Then press Go.',
      why: 'Each plank rests on two bolts and shares the weight between them. In the middle of a plank a kid weighs the same on both ends.' },
    { t: 'The sag', w: 4, pins: [[0, -2], [4, -2]], go: ['nanny', 'gruff'], mats: 'rt', kr: 120, par: 96, s: R(4) + 't0,-2,2,0 t4,-2,2,0',
      say: 'No rock this time. Lay the road, press Go and see what the grown-ups do to it. Then prop up the middle with timber from the bolts in the cliff.',
      why: 'A flat road can only hold weight by sagging, and then it pulls on itself with far more than the weight. The props turn that pull into a push, straight into the rock.' },
    { t: 'The wobbly square', w: 6, go: ['nanny', 'gruff'], mats: 't', kr: 30, par: 28, fix: R(6) + 't0,0,2,-2 t2,-2,4,-2 t4,-2,6,0 t2,-2,2,0 t4,-2,4,0', s: 't2,-2,4,0',
      say: 'This bridge has a square in the middle, and Gruff will push it over. You can afford one piece of timber.',
      why: 'A square of four beams folds flat without any beam getting longer or shorter. A triangle cannot do that. Its three sides would have to stretch or squash first.' },
    { t: 'Your own bridge', w: 6, go: ['nanny', 'gruff'], mats: 'rt', mirror: 1, kr: 210, par: 160, s: R(6) + 't0,0,2,-2 t2,-2,4,-2 t4,-2,6,0 t2,-2,2,0 t4,-2,4,0 t2,-2,4,0',
      say: 'An empty gap and a full purse. Hang triangles under the road. Mirror builds the other half for you.',
      why: 'This is a truss. Every beam in it is only pulled or squashed, never bent, so thin wood carries a heavy goat. Most railway bridges work this way.' },
    { t: 'Firewood', w: 6, go: ['gruff'], mats: '', kr: 150, par: 144, fix: R(6), old: 't0,0,2,-2 t2,-2,4,-2 t4,-2,6,0 t2,-2,2,0 t4,-2,4,0 t2,-2,4,0 t2,0,4,-2 t2,-2,3,-3 t3,-3,4,-2 t0,0,1,2 t1,2,2,0 t1,2,3,1 t3,1,4,0 t2,0,3,1', s: 't0,0,2,-2 t2,-2,4,-2 t4,-2,6,0 t2,-2,2,0 t4,-2,4,0 t2,-2,4,0',
      say: 'Somebody built too much. The troll wants firewood, so tap beams to take them out until the price fits the purse. Gruff still has to get across.',
      why: 'Some beams carry nothing at all. Engineers call them zero-force members. Colours show you which ones: they stay pale while Gruff walks over.' },

    { ch: 'Stretch and squash', t: 'Hang on', w: 4, y0: 0, deep: 2, pins: [[-1, 3], [5, 3]], go: ['kid', 'gruff'], mats: 'rc', mirror: 1, kr: 80, par: 57, s: R(4) + 'c-1,3,2,0 c5,3,2,0',
      say: 'The river is high, so nothing fits below. But there are bolts up on the crags, and you have rope.',
      why: 'Rope can only pull. That is all you need here: the ropes pull the road up as hard as Gruff pushes it down. Rope is cheap, light and strong.' },
    { t: 'The troll’s bet', bet: 1, w: 10, pins: [[4, 0], [0, -1], [4, -1]], go: [{ who: 'troll', kg: 700 }], mats: '', fix: R(4) + 'r4,0,7,0 r7,0,10,0 t2,-2,2,-1 t2,-1,2,0 t0,-1,2,-1 t2,-1,4,-1 c0,0,2,-2 c2,-2,4,0 t7,-1,7,0 c4,0,7,-1 c7,-1,10,0', ans: ['4,0,7,-1', '7,-1,10,0'],
      say: '“I walk over this myself, and something snaps. Bet you can’t tell me what.” Tap the piece you think goes first, then press Go.',
      why: 'The flat ropes. To hold up the same weight, a flat rope has to pull much harder than a steep one, because only the upward part of its pull helps.' },
    { t: 'Cheap as rope', w: 6, go: ['nanny', 'gruff'], mats: 'tc', kr: 110, par: 80, fix: R(6), old: 't0,0,2,-2 t2,-2,4,-2 t4,-2,6,0 t2,-2,2,0 t4,-2,4,0 t2,-2,4,0', s: 'c0,0,2,-2 c2,-2,4,-2 c4,-2,6,0 t2,-2,2,0 t4,-2,4,0 t2,-2,4,0',
      say: 'A good bridge, but too expensive. Rope costs less than half. Press Go and watch: whatever turns red is pulled and can be rope. Draw over a beam to swap it.',
      why: 'The bottom of a sagging bridge is stretched, so rope can do that job. The posts are squashed, and rope just goes slack when you push it.' },
    { t: 'High water', w: 6, y0: 0, deep: 2, go: ['nanny', 'gruff'], mats: 'rtc', mirror: 1, kr: 250, par: 190, s: R(6) + 't0,0,1,2 t1,2,3,2 t3,2,5,2 t5,2,6,0 t1,2,2,0 t2,0,3,2 t3,2,4,0 t4,0,5,2',
      say: 'High river and no crags. Build the triangles on top of the road this time.',
      why: 'Turn a truss over and the forces trade places. Now the beams along the top are squashed, and the ones that hold the road are pulled.' },
    { t: 'Longship', w: 8, y1: 3, deep: 4, no: [[1.5, -9, 6.5, -.4]], ship: 1, go: ['nanny', 'gruff'], mats: 'rtc', mirror: 1, kr: 340, par: 300, s: R(8) + 't0,0,1,2 t1,2,3,2 t3,2,5,2 t5,2,7,2 t7,2,8,0 t1,2,2,0 t2,0,3,2 t3,2,4,0 t4,0,5,2 t5,2,6,0 t6,0,7,2',
      say: 'A longship is moored here, and its owner does not like timber on his deck. Stay out of the striped box.',
      why: 'The wider the gap, the harder the middle works. Twice the span means about twice the push and pull along the top and bottom of the same bridge.' },

    { ch: 'Long and thin', t: 'Long and short', bet: 1, w: 8, deep: 5, pins: [[2, -1], [4, -3], [6, -2]], go: ['cart'], mats: '', fix: R(8) + 't2,-1,2,0 t4,-3,4,0 t6,-2,6,0', ans: ['4,-3,4,0'],
      say: '“Three posts from the same tree. The hay cart is coming. Which one goes first?” Tap it, then press Go.',
      why: 'The longest. Push on a long thin post and it bows out sideways, well before the wood is crushed. Twice as long means only a quarter of the strength.' },
    { t: 'Long legs', w: 6, y0: -4, deep: 5, pins: [[2, -4], [4, -4]], go: ['cart'], mats: 'rt', mirror: 1, kr: 220, par: 170, s: R(6) + 't2,-4,2,-2 t2,-2,2,0 t4,-4,4,-2 t4,-2,4,0 t2,-2,4,-2 t2,-2,4,-4',
      say: 'The river bed is a long way down, and long posts bow out. Give them a joint halfway, and something to hold that joint still.',
      why: 'A brace in the middle turns one long post into two short ones. Each half is four times as strong. That is why pylons and cranes are full of little crosses.' },
    { t: 'Uphill', w: 6, h: 2, deep: 4, pins: [[6, -1]], go: ['nanny', 'nanny', 'gruff'], mats: 'rtc', kr: 240, par: 160, s: 'r0,0,2,0 r2,0,4,1 r4,1,6,2 t0,0,1,-1 t1,-1,2,0 t1,-1,3,-1 t2,0,3,-1 t3,-1,4,1 t3,-1,5,0 t5,0,4,1 t5,0,6,2 t5,0,6,-1',
      say: 'The far side is higher. Goats don’t mind a slope, as long as it isn’t steeper than one up for each one along.',
      why: 'At every joint the pushes and pulls cancel out exactly, sideways as well as up and down. That is what standing still means, on a slope too.' },
    { t: 'Under full sail', w: 8, y1: 4, deep: 4, no: [[2.2, -9, 5.8, .6]], ship: 2, go: ['nanny', 'gruff'], mats: 'rtc', mirror: 1, kr: 290, par: 240, s: 'r0,0,2,1 r2,1,4,1 r4,1,6,1 r6,1,8,0 t0,0,1,1 t1,1,2,2 t2,2,4,2 t4,2,6,2 t6,2,7,1 t7,1,8,0 t1,1,2,1 t2,1,2,2 t2,1,4,2 t4,1,4,2 t4,1,6,2 t6,1,6,2 t6,1,7,1',
      say: 'The longship put its sail up. The road has to climb over it and come down again.',
      why: 'A humped road leans on both banks and squashes itself together. Long beams along the top would bow out, so the short ones do the work.' },

    { ch: 'Great bridges', t: 'The bow', w: 8, y1: 0, deep: 5, pins: [[0, -3], [8, -3]], go: ['cart'], mats: 'rt', mirror: 1, kr: 350, par: 290, s: R(8) + 't0,-3,2,-2 t2,-2,3,-1 t3,-1,5,-1 t5,-1,6,-2 t6,-2,8,-3 t3,-1,2,0 t3,-1,4,0 t5,-1,4,0 t5,-1,6,0 t2,-2,2,0 t6,-2,6,0 t2,-2,0,0 t6,-2,8,0',
      say: 'No rope today. Use the low bolts and build an arch, so that everything leans on everything else.',
      why: 'In an arch nearly every part is squashed. Stone hates being pulled but loves being squashed, so the Romans built arches, and many still stand after 2000 years.' },
    { t: 'By a thread', w: 10, y0: 0, y1: 4, deep: 2, pins: [[-1, 4], [11, 4]], go: ['nanny', 'kid', 'nanny'], mats: 'rc', mirror: 1, kr: 200, par: 170, s: R(10) + 'c-1,4,2,2 c2,2,4,1 c4,1,6,1 c6,1,8,2 c8,2,11,4 c2,2,2,0 c4,1,4,0 c6,1,6,0 c8,2,8,0',
      say: 'The widest gap so far, and only rope. Hang one long rope from crag to crag, and hang the road from that.',
      why: 'A suspension bridge. The big cable carries it all to the rock at both ends. The longest bridges in the world are built like this, with spans of two kilometres.' },
    { t: 'One tall mast', w: 10, y0: -1, y1: 4, deep: 4, pins: [[4, -1], [6, -1]], go: ['nanny', 'gruff'], mats: 'rtc', mirror: 1, kr: 240, par: 190, s: R(10) + 't4,-1,4,0 t6,-1,6,0 t4,0,4,1 t6,0,6,1 c4,1,2,0 c6,1,8,0 c4,0,6,1 c6,0,4,1',
      say: 'One rock in the middle. Stand a mast on it and let ropes hold the road on both sides.',
      why: 'A cable-stayed bridge. The ropes pull on both sides, their sideways pulls cancel, and the mast is only pushed straight down into the rock.' },
    { t: 'Half a bridge', w: 4, edge: 'left', y1: 4, deep: 5, pins: [[-1, 3], [0, -2]], go: ['nanny', 'gruff'], mats: 'rtc', kr: 170, par: 140, s: 'r0,0,1,0 r1,0,2,0 r2,0,4,0 c4,0,-1,3 t2,-1,2,0 c1,0,-1,3 t0,0,2,-1 c2,-1,1,0 c4,0,2,-1',
      say: 'The far cliff is crumbling, so nothing can be bolted to it. Reach all the way across from your own side.',
      why: 'A cantilever, like a diving board or your outstretched arm. The top is pulled, the bottom is squashed, and the rock behind has to hold on to both.' },

    { ch: 'Heavy traffic', t: 'Hay day', w: 8, deep: 4, go: ['cart', 'gruff'], mats: 'rtc', mirror: 1, kr: 240, par: 200, s: R(8) + 't2,-2,2,0 t4,-2,4,0 t6,-2,6,0 c0,0,2,-2 c2,-2,4,-2 c4,-2,6,-2 c6,-2,8,0 c2,0,4,-2 c6,0,4,-2',
      say: 'Gruff has bought a cart of hay, 400 kilos of it. He is walking behind to make sure nobody eats it.',
      why: 'A bridge has to survive its worst moment, not its average one. Each beam has its own worst moment, while the load passes just there.' },
    { t: 'The troll goes home', w: 8, deep: 5, pins: [[0, -2], [8, -2], [-1, 4], [9, 4]], y1: 4, go: ['kid', 'troll'], mats: 'rtc', mirror: 1, kr: 250, par: 175, s: R(8) + 'c-1,4,2,0 c9,4,6,0 c-1,4,3,2 c3,2,4,0 c9,4,5,2 c5,2,4,0 c3,2,5,2 t2,0,3,2 t6,0,5,2',
      say: 'Nobody ever asked the troll where he wants to go. It turns out he wants to go over the bridge, like everybody else. He weighs 650 kilos.',
      why: 'You know what he knows now: triangles, ropes for the pull, short beams for the push. Next time you cross a bridge, look for them.' },

    { free: 1, t: 'How strong?', w: 8, y0: -3, y1: 4, deep: 5, pins: [[0, -3], [8, -3], [-1, 4], [9, 4]], go: ['gruff'], mats: 'rtc', mirror: 1, kr: 300, s: '',
      say: 'Build the strongest bridge you can for 300 kr. Gruff walks over, eats, comes back heavier and tries again, until something snaps.' },
  ];
})();
if (typeof module !== 'undefined') module.exports = LEVELS;
