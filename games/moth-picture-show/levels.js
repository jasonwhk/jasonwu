/* lamp: a = direction, r = slide radius, fan = half angle of light from each point (none: a straight beam), aim = where the fans meet.
   screen: S = half height, want = radius of the picture we hope for. glass n: see engine.js. p = lens power in thousandths.
   knobs: what the player may change; go = start, sol = one answer (test.js checks both).
   say = task, why = what it showed. */
const A = 45, scr = (want = 19, x = 168) => ({ x, y: A, a: 0, S: 25, want });
const fan = (o = {}) => ({ x: 24, y: A, a: 0, r: 7, fan: 11, aim: 42, ...o });
const lens = (x, p, o = {}) => ({ x, y: A, h: 15, p, ...o });
const slide = (of, go, sol, min, max) => ({ of, key: 'x', go, sol, min, max, l: 'Lens position' });
const bulge = (of, go, sol, min, max, l = 'Bulge') => ({ of, key: 'p', go, sol, min, max, l });
const turn = (of, go, sol, min, max, l = 'Turn', notch) => ({ of, key: 'a', go, sol, min, max, l, notch }); // notch: clicks into place at multiples of this
const flip = { of: 'lamp', key: 'flip', go: 0, sol: 1, min: 0, max: 1, l: 'Flip the slide' };
const block = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const corner = s => [[-s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]]; // right angle, bottom left
const wedge = (w, h) => [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

export const CHAPTERS = [['Focus', 4], ['Bending', 4], ['Trapped light', 4], ['Two lenses', 5], ['Tricky glass', 3]];
export const LEVELS = [
  { t: 'Lights down', say: 'Drag the lens along the bench until the moths can see the picture.',
    why: 'Rays from one point spread out. The lens brings them back together at one point, and there the picture is sharp.',
    lamp: fan({ flip: 1, r: 8 }), screen: scr(17), glass: [lens(100, 32)], knobs: [slide(0, 98, 70, 46, 104)] },
  { t: 'Wrong way up', say: 'Get it sharp, then tap the slide if something looks odd.',
    why: 'Rays cross on their way through a lens, so top lands at the bottom. Projectionists really do load slides upside down.',
    lamp: fan({ r: 8 }), screen: scr(18), glass: [lens(48, 33)], knobs: [slide(0, 48, 67, 46, 104), flip] },
  { t: 'Bigger, please', say: 'Two lens spots give a sharp picture. Only one fills the gold ring.',
    why: 'A lens close to the slide throws a big picture far away. Swap the two distances and it comes out small instead.',
    lamp: fan({ flip: 1, r: 8 }), screen: scr(20), sized: 1, glass: [lens(134, 34)], knobs: [slide(0, 118, 65, 46, 150)] },
  { t: 'Fat glass, thin glass', say: 'This lens is screwed down. Change how much it bulges.',
    why: 'A fatter lens bends light harder, so it focuses closer. The distance where it gathers straight rays is its focal length.',
    lamp: fan({ flip: 1 }), screen: scr(17), glass: [lens(66, 12)], knobs: [bulge(0, 12, 33, 8, 60)] },

  { t: 'The side step', say: 'The gap is lower than the lantern. Turn the glass block.',
    why: 'Light slows down in glass, so it bends on the way in. It bends back by the same amount on the way out.',
    lamp: { x: 18, y: 34, a: 0, r: 8, flip: 0 }, screen: { x: 168, y: 50, a: 0, S: 16, want: 8 }, walls: [[134, 0, 134, 40], [134, 60, 134, 90]],
    glass: [{ x: 78, y: 40, pts: block(38, 74) }], knobs: [turn(0, 0, 50, -75, 75)] },
  { t: 'The wedge', say: 'Drag the prism until the beam lands in the ring.',
    why: 'The two sides of a prism are not parallel, so the second bend adds to the first. Light always turns towards the thick end.',
    lamp: { x: 18, y: 24, a: 0, r: 7, flip: 0 }, screen: { x: 164, y: 62, a: 21, S: 18, want: 7 },
    glass: [{ x: 130, y: 26, pts: wedge(32, 44) }], knobs: [{ ...slide(0, 128, 70, 45, 140), l: 'Prism position' }] },
  { t: 'Out of the pond', say: 'The lantern fell in the pond. Aim it so the beam reaches the screen.',
    why: 'Leaving water, light speeds up and bends towards the surface. That is why a pool looks shallower than it is.',
    lamp: { x: 34, y: 74, a: -80, r: 7, flip: 0 }, screen: { x: 95, y: 20, a: -37, S: 16, want: 6 }, water: { x0: 0, x1: 180, y: 52, y1: 90 }, walls: [],
    glass: [], knobs: [turn('lamp', -84, -53, -90, -20, 'Aim')] },
  { t: 'Just add water', say: 'The screen sits deep in the tank. Change the water level.',
    why: 'More water means the light bends down sooner. Fill a cup and a hidden coin at the bottom comes into view the same way.',
    lamp: { x: 22, y: 17, a: 30, r: 5.5, flip: 0 }, screen: { x: 106, y: 77, a: 50, S: 15, want: 8 }, water: { x0: 50, x1: 172, y: 84, y1: 90 }, walls: [[50, 46, 50, 90]],
    glass: [], knobs: [{ of: 'water', key: 'y', go: 82, sol: 54, min: 46, max: 84, l: 'Water level' }] },

  { t: 'The silver ceiling', say: 'The screen hides behind a rock. Aim for the underside of the water.',
    why: 'Hit the surface at a flat enough angle and no light gets out. All of it bounces back. This is total internal reflection.',
    lamp: { x: 22, y: 76, a: -70, r: 7, flip: 1 }, screen: { x: 160, y: 68, a: 33, S: 18, want: 7 }, water: { x0: 0, x1: 180, y: 26, y1: 90 }, walls: [[92, 48, 92, 90]],
    glass: [], knobs: [turn('lamp', -68, -33, -80, -5, 'Aim')] },
  { t: 'Glass corner', say: 'The screen is on the floor. Move and turn the prism.',
    why: 'Inside glass, light that meets a side at more than 42° cannot leave. Binoculars fold their light with prisms like this one.',
    lamp: { x: 18, y: 28, a: 0, r: 8, flip: 1 }, screen: { x: 118, y: 84, a: 90, S: 18, want: 8 },
    glass: [{ x: 70, y: 28, pts: corner(34) }], knobs: [{ ...slide(0, 66, 118, 45, 150), l: 'Prism position' }, turn(0, 60, 0, -180, 180, 'Turn', 45)] },
  { t: 'Periscope', say: 'Up, over the wall and on. Two prisms, two turns.',
    why: 'Each bounce flips the picture over, so two bounces put it right again. Submarine periscopes work like this.',
    lamp: { x: 17, y: 68, a: 0, r: 7, flip: 0 }, screen: { x: 168, y: 22, a: 0, S: 18, want: 7 }, walls: [[112, 42, 112, 90]],
    glass: [{ x: 60, y: 68, pts: corner(30) }, { x: 60, y: 22, pts: corner(30) }], knobs: [turn(0, -20, 90, -180, 180, 'Turn lower prism', 45), { ...slide(1, 110, 60, 36, 130), l: 'Upper prism position' }, turn(1, 20, -90, -180, 180, 'Turn upper prism', 45)] },
  { t: 'The glass pipe', say: 'Aim the light into the glass pipe. Go in crooked and the picture comes out in slices.',
    why: 'The light bounces along inside and never leaks out. Glass fibres thinner than a hair carry the internet this way.',
    lamp: { x: 18, y: 52, a: 0, r: 7, flip: 0 }, screen: { x: 168, y: 20, a: 0, S: 14, want: 7 }, walls: [[52, 0, 52, 57], [52, 79, 52, 90]],
    glass: [{ x: 0, y: 0, still: 1, pts: [[46, 58], [80, 58], [80, 32], [100, 12], [144, 12], [144, 32], [100, 32], [100, 60], [82, 78], [46, 78]] }], knobs: [{ of: 'lamp', key: 'y', go: 40, sol: 68, min: 14, max: 78, l: 'Lantern height' }, turn('lamp', 36, 0, -60, 60, 'Aim')] },

  { t: 'The hollow lens', say: 'The big lens focuses too early. Slide the hollow lens to push the focus back.',
    why: 'A lens that is thin in the middle spreads light out. Behind a normal lens it pushes the focus further away.',
    lamp: fan({ flip: 1, r: 3, fan: 15 }), screen: scr(19), glass: [lens(60, 40), lens(140, -45, { h: 13 })], knobs: [{ ...slide(1, 152, 126, 72, 156), l: 'Hollow lens position' }] },
  { t: 'Glasses for an owl', say: 'This is the owl’s eye. Far things look blurry to her. Grind her glasses.',
    why: 'Her eye focuses in front of the retina, so she is short-sighted. A hollow lens moves the focus back to where it belongs.',
    eye: 1, lamp: fan({ x: 17, r: 12, fan: 3.1, aim: 112 }), screen: { x: 160, y: A, a: 0, S: 3.4, want: 2.5 }, glass: [lens(100, 0, { h: 13 }), lens(128, 48, { h: 10, fixed: 1 })], knobs: [bulge(0, 14, -19.9, -34, 34, 'Glasses')] },
  { t: 'Reading glasses', say: 'His old eye lens has gone stiff and flat. What does he need?',
    why: 'His eye cannot bend near light enough. A bulging lens helps it along. That is all a pair of reading glasses does.',
    eye: 1, lamp: fan({ x: 54, r: 8, fan: 6, aim: 72 }), screen: { x: 160, y: A, a: 0, S: 6, want: 4.5 }, glass: [lens(108, 0, { h: 13 }), lens(128, 34, { h: 11, fixed: 1 })], knobs: [bulge(0, -14, 15.6, -30, 40, 'Glasses')] },
  { t: 'The stuck slide', say: 'The slide is jammed the right way up. One lens flips the picture. So does another.',
    why: 'The first lens makes a picture in mid-air. The second lens takes that picture and projects it again.',
    lamp: fan({ r: 6, fan: 10, aim: 26 }), screen: scr(14), glass: [lens(52, 60, { h: 14 }), lens(140, 58, { h: 14 })], knobs: [{ ...slide(0, 78, 54, 40, 88), l: 'First lens position' }, { ...slide(1, 146, 116, 94, 152), l: 'Second lens position' }] },
  { t: 'Zoom', say: 'Fill the gold ring and keep it sharp. You need both lenses for that.',
    why: 'One lens sets the size and the other keeps it sharp. A zoom lens in a camera slides its glass around in the same way.',
    lamp: fan({ flip: 1, r: 4, fan: 15 }), screen: scr(19), sized: 1, glass: [lens(60, 44), lens(120, -36, { h: 14 })], knobs: [{ ...slide(0, 48, 64, 42, 84), l: 'Lens position' }, { ...slide(1, 146, 98, 88, 156), l: 'Hollow lens position' }] },

  { t: 'Flooded', say: 'It was sharp before the pipe burst. Now the lens is under water.',
    why: 'Bending depends on the change in speed. Water slows light too, so glass bends it far less there. That is why you see badly under water.',
    lamp: fan({ flip: 1 }), screen: scr(17), water: { x0: 0, x1: 180, y: 6, y1: 90 }, glass: [lens(66, 33, { h: 13 })], knobs: [bulge(0, 33, 131, 20, 170)] },
  { t: 'Coloured edges', say: 'Blue bends more than red, so the edges glow. Add a hollow lens of heavy glass.',
    why: 'The heavy glass spreads the colours the other way and cancels them out. Good camera lenses are all built from such pairs.',
    colours: 1, lamp: fan({ flip: 1, r: 6, fan: 13 }), screen: scr(19), glass: [lens(62, 40, { n: 'crownC', h: 13 }), lens(68, 0, { n: 'flintC', h: 13 })], knobs: [bulge(0, 34, 54.9, 20, 80, 'Clear lens'), bulge(1, 0, -24.5, -50, 20, 'Heavy lens')] },
  { t: 'The last reel', say: 'Focus it, turn it round the corner, and mind which way is up.',
    why: 'One lens to focus, one prism to steer. Cameras, telescopes and your own eyes all come down to bending light like this.',
    lamp: fan({ x: 17, y: 28, fan: 6, r: 6, aim: 42 }), screen: { x: 128, y: 86, a: 90, S: 20, want: 15 }, glass: [lens(90, 31, { y: 28, h: 13 }), { x: 100, y: 28, n: 'heavy', pts: corner(40) }],
    knobs: [slide(0, 84, 61, 38, 84), { ...slide(1, 146, 128, 108, 150), l: 'Prism position' }, turn(1, -50, 0, -180, 180, 'Turn prism', 45), { ...flip, go: 1, sol: 0 }] },
];
export const FREE = { t: 'Open bench', free: 1, say: 'Nothing to solve. Drag the glass into the light, turn it and see what happens.', why: '',
  lamp: fan({ flip: 1, y: 34 }), screen: { x: 168, y: 34, a: 0, S: 25, want: 19 },
  glass: [lens(64, 27, { y: 34 }), lens(40, -25, { y: 72, h: 11 }), { x: 86, y: 74, pts: wedge(26, 26) }, { x: 134, y: 74, pts: block(38, 20) }],
  knobs: [0, 1, 2, 3].flatMap(i => [['x', 34, 158], ['y', 14, 78], ['a', -180, 180]].map(([key, min, max]) => ({ of: i, key, min, max, l: ['Lens', 'Hollow lens', 'Prism', 'Block'][i] + { x: ' left and right', y: ' up and down', a: ' turn' }[key] }))).concat([bulge(0, 27, 27, 5, 60, 'Bulge'), bulge(1, -25, -25, -60, -5, 'Hollow')]) };
for (const k of FREE.knobs) k.go = k.sol = k.go ?? FREE.glass[k.of][k.key] ?? 0;
