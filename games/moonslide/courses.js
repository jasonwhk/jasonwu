// Moonslide: the five roads and the five cars. A road is a line of pieces: s90 is 90 m straight, r60x40 turns right 60 degrees at a 40 m radius.
const ROADS = [
  { id: 'lantern', name: 'Lantern Pass', word: 'Dry cedar forest, plenty of lamps', head: 0, grade: 6.5, tilt: .52, seed: 3,
    path: 's170 r40x90 s40 l75x60 s60 r80x50 s60 l45x80 r55x45 s80 l150x26 s120 r165x24 s110 l70x50 s50 r45x70 l35x90 s110 r60x60 s60 l100x40 s80 r130x32 s70 l75x50 r50x55 s70 l155x25 s100 r90x60 s180',
    lamp: 40, lampCol: [1, .62, .28], sky: [[.010, .018, .055], [.075, .085, .19]], fog: .0042, moon: [.30, .38, .62], ground: [.055, .085, .05], trees: 1, tree: 0, wet: .12, city: 1, cityCol: [1, .72, .42],
    stars: [10000, 26000, 48000], rival: ['Odd Jonas', .86, 1] },
  { id: 'reservoir', name: 'Reservoir Road', word: 'Mist, fast sweepers, a gallery by the water', head: 50, grade: 5.5, tilt: .55, seed: 11,
    path: 's180 l60x100 s80 r95x70 s60 l110x55 s160 r70x60 s50 l50x45 r60x45 l75x40 s90 r130x30 s110 l100x36 s80 r40x100 s120 l65x80 s60 r85x60 s90 l120x34 s70 r70x40 l45x60 r60x90 s150 l50x110 s190',
    lamp: 46, lampCol: [.62, .95, .86], sky: [[.008, .026, .040], [.07, .15, .165]], fog: .0066, moon: [.26, .44, .50], ground: [.04, .075, .06], trees: .8, tree: 1, wet: .4, city: .35, cityCol: [.8, .95, .9], lake: 1, gallery: [[640, 800]],
    stars: [10000, 26000, 44000], rival: ['Mirelle Tams', .9, 3] },
  { id: 'nineteen', name: 'Nineteen Bends', word: 'Hairpin after hairpin after hairpin', head: 90, grade: 7.5, tilt: .2, seed: 7,
    path: 's120 l175x22 s115 r172x20 s90 l45x40 r50x40 s50 l178x20 s120 r178x22 s80 r25x50 l30x50 s60 l175x19 s115 r175x20 s70 l40x45 r40x45 s50 l172x22 s110 r172x21 s90 l178x19 s120 r176x22 s60 l50x40 r50x40 s60 l175x20 s110 r90x40 s170',
    lamp: 34, lampCol: [1, .55, .22], sky: [[.022, .012, .050], [.20, .085, .16]], fog: .0036, moon: [.44, .34, .50], ground: [.085, .07, .05], trees: .55, tree: 2, wet: .15, city: 1.4, cityCol: [1, .62, .45],
    stars: [14000, 34000, 60000], rival: ['The Postman', .93, 2] },
  { id: 'rainline', name: 'Rainline', word: 'Pouring rain and a road like a mirror', head: -40, grade: 6.5, tilt: -.52, seed: 23,
    path: 's150 r70x55 s60 l85x45 r60x50 l60x40 s90 r140x26 s120 l150x24 s80 r60x40 l70x38 r80x38 l60x45 s110 r110x30 s90 l130x28 s70 r60x70 s80 l80x45 r70x42 s100 l140x25 s110 r125x28 s70 l50x60 r65x60 s180',
    lamp: 32, lampCol: [.95, .75, .95], sky: [[.012, .014, .030], [.085, .080, .125]], fog: .0072, moon: [.24, .27, .38], ground: [.045, .06, .05], trees: .9, tree: 0, wet: 1, city: .8, cityCol: [1, .6, .75], rain: 1, gallery: [[1060, 1160]],
    stars: [14000, 38000, 66000], rival: ['Ines Vark', .93, 4] },
  { id: 'whiteline', name: 'Snowgate', word: 'Ploughed snow, very little grip, long drop', head: 90, grade: 8, tilt: -.25, seed: 31,
    path: 's140 l170x24 s100 r40x50 l45x50 s70 r175x22 s140 l80x40 r85x40 s60 l175x20 s110 r60x60 l65x55 s60 r175x24 s110 l60x35 r60x35 l70x40 s80 l110x26 s80 r175x23 s120 l45x50 r40x55 s60 l172x22 s100 r100x34 s190',
    lamp: 38, lampCol: [1, .68, .36], sky: [[.014, .030, .070], [.11, .17, .27]], fog: .0050, moon: [.46, .58, .84], ground: [.50, .58, .70], trees: .8, tree: 3, wet: .3, city: .9, cityCol: [1, .78, .5], snow: 1, slick: .82,
    stars: [14000, 38000, 64000], rival: ['Old Halvard', 1, 0] },
];
// w width, l length, belt and roof heights, roofline z points; pow engine, grip tyres, ang how far it likes to hang out
const CARS = [
  { id: 'kestrel', name: 'Kestrel', word: 'Light coupé, easy to throw', stars: 0, w: .86, l: 2.10, belt: .80, nose: .62, roof: 1.27, line: [-.62, -.02, .72, 1.42], deck: .84, tail: 'round', wing: 0, pow: 1, grip: 1, ang: 1, paint: 0 },
  { id: 'brick', name: 'Brick 240', word: 'Old family wagon with a big turbo', stars: 3, w: .87, l: 2.28, belt: .90, nose: .82, roof: 1.42, line: [-.62, -.16, 1.95, 2.22], deck: .93, tail: 'tall', wing: 0, pow: 1.05, grip: .97, ang: 1.06, paint: 1, boxy: 1 },
  { id: 'wedge', name: 'Vesper', word: 'Low wedge that grips hard', stars: 6, w: .91, l: 2.12, belt: .74, nose: .50, roof: 1.14, line: [-.92, -.06, .52, 1.62], deck: .82, tail: 'bar', wing: 1, pow: 1.06, grip: 1.09, ang: .95, paint: 2 },
  { id: 'saloon', name: 'Margrave', word: 'Heavy saloon that swings wide', stars: 10, w: .92, l: 2.36, belt: .88, nose: .74, roof: 1.36, line: [-.74, -.06, .92, 1.52], deck: .92, tail: 'wide', wing: 0, pow: 1.13, grip: 1, ang: 1.1, paint: 3 },
  { id: 'comet', name: 'Nachtfalter', word: 'Wide body, huge wing, huge angle', stars: 15, w: .97, l: 2.20, belt: .80, nose: .60, roof: 1.22, line: [-.70, -.04, .62, 1.54], deck: .88, tail: 'round', wing: 2, pow: 1.17, grip: 1.07, ang: 1.12, paint: 4, flare: 1 },
];
const PAINTS = [['Tail-light red', [.62, .02, .03]], ['Bone', [.78, .74, .62]], ['Sea glass', [.05, .42, .38]], ['Ink', [.025, .03, .05]], ['Lilac', [.38, .26, .66]], ['Signal blue', [.02, .13, .58]], ['Silver', [.46, .49, .53]], ['Lime', [.42, .62, .04]]];
const GLOWS = [['Off', [0, 0, 0]], ['Blue', [.08, .30, 1.5]], ['Pink', [1.4, .10, .75]], ['Green', [.10, 1.2, .32]], ['Violet', [.60, .16, 1.5]], ['Red', [1.5, .08, .06]], ['White', [.8, .85, 1]]];
if (typeof module !== 'undefined') module.exports = { ROADS, CARS };
