/* The town in 3D. engine.js says where everything is for the chosen observer; this file only draws it. */
import * as T from 'three';
import { B, NX, NZ, BRIDGES, PARK, look, doppler, along } from './engine.js';

const WALL = ['#fbf7ef', '#d6503c', '#f4b63f', '#2f62b8', '#74c2bd', '#ee8fa4', '#923b3f', '#f1dcc0', '#3f8a6b', '#fbf7ef', '#c9683f'], ROOF = ['#e2683a', '#c94a34', '#3a4a70', '#e2683a', '#5a5f78'];
let seed = 11; const rnd = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a), pick = l => l[Math.floor(rnd(0, l.length))];

/* Collects coloured triangles into one mesh, so that the whole town is a single draw call. */
class Heap {
  constructor() { this.p = []; this.c = []; this.at(0, 0, 0); }
  at(x, z, turn, y = 0) { this.x = x; this.z = z; this.y = y; this.k = Math.cos(turn); this.s = Math.sin(turn); return this; }
  tri(a, b, c, col) { const q = tint(col); for (const [x, y, z] of [a, b, c]) { this.p.push(this.x + x * this.k + z * this.s, this.y + y, this.z - x * this.s + z * this.k); this.c.push(q.r, q.g, q.b); } }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  flat(x0, z0, x1, z1, y, col) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col); }
  box(x0, y0, z0, x1, y1, z1, col, top = col) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col); this.flat(x0, z0, x1, z1, y1, top);
  }
  cone(x, y0, z, r0, y1, r1, n, col) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (r, y, t) => [x + r * Math.cos(t), y, z - r * Math.sin(t)]; r1 ? this.quad(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a), col) : this.tri(P(r0, y0, a), P(r0, y0, b), [x, y1, z], col); if (r1) this.tri(P(r1, y1, a), P(r1, y1, b), [x, y1, z], col); }
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}
const tints = {}, tint = c => tints[c] ||= new T.Color(c);

function house(h, x, z, turn, w, big = 1) {
  h.at(x, z, turn); const H = rnd(.5, .72) * big, d = .6, r = rnd(.16, .24), wall = pick(WALL), roof = pick(ROOF), a = w / 2, trim = wall === '#fbf7ef' || wall === '#f1dcc0' ? '#c9d3e4' : '#ffffff', kind = Math.floor(rnd(0, 3)), f = .035;
  h.box(-a, 0, -d, a, H, 0, wall);
  h.quad([-a - .015, H, 0], [0, H + r, 0], [0, H + r, -d], [-a - .015, H, -d], roof); h.quad([0, H + r, 0], [a + .015, H, 0], [a + .015, H, -d], [0, H + r, -d], roof);
  h.tri([a, H, -d], [-a, H, -d], [0, H + r, -d], wall);
  if (kind === 0) { h.box(-a, H, 0, a, H + .03, f, trim); for (let i = 0; i < 3; i++) { const q = a * (1 - (i + 1) * .24), y = H + .03 + i * (r + .04) / 3; h.box(-q, y, 0, q, y + (r + .04) / 3, f, i === 2 ? trim : wall, trim); } }
  else if (kind === 1) { h.box(-a, H, 0, a, H + .035, f, trim); h.box(-a * .5, H + .03, 0, a * .5, H + r + .05, f, wall, trim); h.box(-a * .58, H + r + .04, 0, a * .58, H + r + .075, f + .01, trim); }
  else { h.tri([-a, H, f], [a, H, f], [0, H + r + .03, f], wall); h.quad([-a, H, f], [0, H + r + .03, f], [0, H + r + .03, -.02], [-a, H, -.02], trim); h.quad([0, H + r + .03, f], [a, H, f], [a, H, -.02], [0, H + r + .03, -.02], trim); }
  h.box(-a, 0, 0, a, H, f, wall);
  const cols = w > .5 ? 3 : 2, door = Math.floor(rnd(0, cols)), glass = rnd() < .12 ? '#ffd76a' : '#26406e';
  for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) {
    const X = (i + .5) / cols * w - a, y = j ? H * .6 : H * .16, q = w / cols * .27, k = H * .24;
    if (!j && i === door) { h.quad([X - q, 0, f + .006], [X + q, 0, f + .006], [X + q, H * .42, f + .006], [X - q, H * .42, f + .006], trim); h.quad([X - q * .75, 0, f + .01], [X + q * .75, 0, f + .01], [X + q * .75, H * .37, f + .01], [X - q * .75, H * .37, f + .01], pick(['#1d3fa6', '#1f6b4c', '#a62f2f'])); }
    else { h.quad([X - q, y, f + .006], [X + q, y, f + .006], [X + q, y + k, f + .006], [X - q, y + k, f + .006], trim); h.quad([X - q * .74, y + .018, f + .01], [X + q * .74, y + .018, f + .01], [X + q * .74, y + k - .018, f + .01], [X - q * .74, y + k - .018, f + .01], glass); }
  }
  if (rnd() < .6) h.box(a * .35, H, -d * .7, a * .6, H + r + .07, -d * .52, '#b5452f', '#fff');
}
function tree(h, x, z, s = 1) { h.at(x, z, rnd(0, 6)); h.box(-.02, 0, -.02, .02, .2 * s, .02, '#7a4a2c'); const c = pick(['#3f9a55', '#58ad5a', '#2f8652']); h.cone(0, .13 * s, 0, .1 * s, .25 * s, .17 * s, 7, c); h.cone(0, .25 * s, 0, .17 * s, .44 * s, .07 * s, 7, c); }
export const TOWERS = [[0, 4], [2, 4], [4, 4], [6, 4], [8, 4], [10, 4], [12, 4], [3, 2], [9, 2], [6, 0], [1, 0], [11, 0], [3, 6], [9, 6]].map(([x, z]) => [x * B + .64, z * B - .64]);

function town() {
  const h = new Heap(), e = .5, W = NX * B, D = NZ * B, C0 = 2 * B + e, C1 = 3 * B - e;
  h.flat(-260, C1, 300, 260, -.03, '#69b85e'); h.flat(-260, -260, 300, C0, -.03, '#69b85e');
  h.flat(-e, -e, W + e, C0, 0, '#aab6cc'); h.flat(-e, C1, W + e, D + e, 0, '#aab6cc');
  h.flat(-260, C0, 300, C1, -.12, '#2f86dc'); for (const [z, y] of [[C0, 1], [C1, -1]]) h.box(-260, -.12, z - .03, 300, .03, z + .03, '#dfe5f0');
  for (let i = 0; i < 150; i++) { const x = rnd(-40, 76), z = rnd(C0 + .2, C1 - .2), l = rnd(.15, .4); h.flat(x, z, x + l, z + .025, -.115, '#8cc4f5'); }
  /* streets: the red strip is the bike lane */
  const lane = (x0, z0, x1, z1) => h.flat(x0, z0, x1, z1, .008, '#cb5a45');
  for (let j = 0; j <= NZ; j++) { lane(-.2, j * B - .2, W + .2, j * B + .2); for (let x = -.05; x < W; x += .5) for (const s of [-.2, .2]) h.flat(x, j * B + s - .014, x + .25, j * B + s + .014, .016, '#fff'); }
  for (let i = 0; i <= NX; i++) for (let j = 0; j < NZ; j++) {
    const cross = j === 2; if (cross && !BRIDGES.includes(i) || i === PARK[0] + 1 && j === PARK[1]) continue;
    if (cross) { h.box(i * B - e, -.1, C0 - .12, i * B + e, .004, C1 + .12, '#e8d9c2', '#c3ccdc'); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) h.box(i * B + s * .47 - .02, 0, C0 + k * .25 - .02, i * B + s * .47 + .02, .14, C0 + k * .25 + .02, '#fff'); for (const s of [-1, 1]) h.box(i * B + s * .47 - .025, .13, C0 - .1, i * B + s * .47 + .025, .16, C1 + .1, '#fff'); }
    lane(i * B - .2, j * B + .2, i * B + .2, (j + 1) * B - .2);
    for (let z = j * B + .25; z < (j + 1) * B - .25; z += .5) for (const s of [-.2, .2]) h.flat(i * B + s - .014, z, i * B + s + .014, z + .25, .016, '#fff');
  }
  /* blocks */
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    if (j === 2) continue; const x = i * B + 1.5, z = j * B + 1.5, park = j === PARK[1] && (i === PARK[0] || i === PARK[0] + 1), square = i === 5 && j === 3;
    if (park) {
      if (i !== PARK[0]) continue; const X = x + 1.5; h.at(0, 0, 0); h.box(X - 2.5, 0, z - 1, X + 2.5, .03, z + 1, '#e7ebf3', '#e7ebf3'); h.flat(X - 2.4, z - .9, X + 2.4, z + .9, .04, '#62b765');
      h.at(X + .5, z, 0); h.cone(0, .02, 0, .55, .046, .55, 18, '#f1e2bd'); h.cone(0, .03, 0, .48, .052, .48, 18, '#3f97e6');
      for (let k = 0; k < 34; k++) { const a = X + rnd(-2.25, 2.25), b = z + rnd(-.8, .8); if (Math.hypot(a - X - .5, b - z) > .72) tree(h, a, b, rnd(.9, 1.4)); } continue;
    }
    h.at(0, 0, 0); h.box(x - 1, 0, z - 1, x + 1, .03, z + 1, '#e7ebf3', '#e7ebf3');
    if (square) { // market square with the church
      h.at(x, z, 0); h.box(-.75, 0, -.25, .35, .75, .3, '#f4ead7'); h.quad([-.78, .72, .33], [.36, .72, .33], [.36, 1.15, .02], [-.78, 1.15, .02], '#3a4a70'); h.quad([.36, .72, -.28], [-.78, .72, -.28], [-.78, 1.15, .02], [.36, 1.15, .02], '#3a4a70'); h.tri([-.75, .72, -.25], [-.75, .72, .3], [-.75, 1.14, .02], '#f4ead7');
      h.box(.35, 0, -.22, .82, 1.5, .27, '#f4ead7'); h.at(x + .585, z + .025, Math.PI / 4); h.cone(0, 1.5, 0, .36, 2.5, 0, 4, '#2f8f83'); h.at(x, z, 0);
      for (let k = 0; k < 4; k++) h.quad([-.62 + k * .25, .2, .306], [-.5 + k * .25, .2, .306], [-.5 + k * .25, .55, .306], [-.62 + k * .25, .55, .306], '#26406e'); h.quad([.5, 0, .276], [.68, 0, .276], [.68, .34, .276], [.5, .34, .276], '#a62f2f');
      for (let k = 0; k < 6; k++) { const c = pick(['#ff6a1f', '#1d3fa6', '#f4b63f']), X = -.85 + k * .31; h.at(x + X, z + .72, 0); h.box(-.1, 0, -.08, .1, .12, .08, '#fff'); h.quad([-.13, .2, .12], [.13, .2, .12], [.13, .27, 0], [-.13, .27, 0], c); h.quad([.13, .2, -.12], [-.13, .2, -.12], [-.13, .27, 0], [.13, .27, 0], c); }
      continue;
    }
    h.flat(x - .72, z - .36, x + .72, z + .36, .036, '#7cc46a');
    for (const [tz, turn] of [[.94, 0], [-.94, Math.PI]]) { let a = -.96; const n = 4, w = Array.from({ length: n }, () => rnd(.8, 1.2)), sum = w.reduce((p, q) => p + q); w.forEach(q => { const l = q / sum * 1.92; const X = a + l / 2; house(h, x + X, z + tz, turn, l - .012); a += l; }); }
    house(h, x + .94, z, Math.PI / 2, .56, .9); house(h, x - .94, z, -Math.PI / 2, .56, .9); tree(h, x + rnd(-.2, .2), z + rnd(-.15, .15), 1.1);
  }
  for (let i = 0; i < NX; i++) for (const z of [C0 - .16, C1 + .16]) for (let k = 0; k < 4; k++) tree(h, i * B + .75 + k * .5, z, .8);
  /* clock towers */
  for (const [x, z] of TOWERS) { h.at(x, z, 0); h.box(-.09, 0, -.09, .09, 1.25, .09, '#1d3fa6'); h.box(-.13, 1.25, -.13, .13, 1.3, .13, '#fff'); }
  /* tulip fields and windmills around the town */
  const TULIP = ['#ff5a3c', '#ffc93a', '#f46fa6', '#fff2ea', '#9a5bd0', '#e33b4e']; h.at(0, 0, 0);
  for (let gx = -14; gx < 26; gx++) for (let gz = -8; gz < 14; gz++) {
    const x = gx * B, z = gz * B; if (x > -B && x < W + .1 && z > -B && z < D + .1 || z > C0 - B && z < C1) continue; if (rnd() < .22) { for (let k = 0; k < 4; k++) tree(h, x + rnd(.5, 2.5), z + rnd(.5, 2.5), rnd(1.2, 1.8)); h.at(0, 0, 0); continue; }
    const c = pick(TULIP), c2 = pick(TULIP), across = rnd() < .5; for (let k = 0; k < 8; k++) { const o = .3 + k * .3, q = k % 4 < 2 ? c : c2; across ? h.box(x + .25, -.03, z + o, x + 2.75, .03, z + o + .19, '#3f9a4c', q) : h.box(x + o, -.03, z + .25, x + o + .19, .03, z + 2.75, '#3f9a4c', q); }
  }
  for (const [x, z] of [[-4.5, 4.5], [40.5, 13.5], [16.5, -4.5], [28.5, 22.5], [4.5, 22.5], [-4.5, 16.5]]) { h.at(x, z, 0); h.cone(0, 0, 0, .5, 1.2, .3, 8, '#8f4a35'); h.cone(0, 1.2, 0, .34, 1.55, 0, 8, '#3a4a70'); for (let k = 0; k < 4; k++) { const a = .5 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); h.quad([0, 1.2, .42], [c * 1 - s * .02, 1.2 + s * 1 + c * .02, .42], [c * 1 - s * .2, 1.2 + s * 1 + c * .2, .42], [c * .2 - s * .18, 1.2 + s * .2 + c * .18, .42], '#fff'); h.quad([c * .2 - s * .18, 1.2 + s * .2 + c * .18, .42], [c - s * .2, 1.2 + s + c * .2, .42], [c - s * .02, 1.2 + s + c * .02, .42], [0, 1.2, .42], '#fff'); } }
  return h.geo();
}

/* A colour for a wavelength in nanometres. Outside the visible range it goes dark. */
export function spectrum(nm) {
  let r = 0, g = 0, b = 0; if (nm >= 380 && nm < 440) { r = (440 - nm) / 60 * .8; b = 1; } else if (nm < 490 && nm >= 440) { g = (nm - 440) / 50; b = 1; } else if (nm < 510 && nm >= 490) { g = 1; b = (510 - nm) / 20; } else if (nm < 580 && nm >= 510) { r = (nm - 510) / 70; g = 1; } else if (nm < 645 && nm >= 580) { r = 1; g = (645 - nm) / 65; } else if (nm < 780 && nm >= 645) r = 1;
  const k = nm < 380 || nm > 780 ? 0 : nm < 420 ? .4 + .6 * (nm - 380) / 40 : nm > 700 ? .3 + .7 * (780 - nm) / 80 : 1; return [r, g, b].map(v => Math.round(255 * Math.pow(v * k, .8)));
}

export function World(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.setClearColor('#69b85e');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 400), PITCH = 58 * Math.PI / 180;
  const sun = new T.DirectionalLight('#fff3dc', 2.7), amb = new T.HemisphereLight('#dcebff', '#9fb38a', 1.55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02; scene.add(sun, sun.target, amb);
  const wash = { w: { value: new T.Vector2() }, me: { value: new T.Vector2() } };
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  /* A light hint of the Doppler effect: bluish ahead, reddish behind. */
  paint.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uW: wash.w, uMe: wash.me });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform vec2 uW, uMe;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 n = vAt - uMe; float far = length(n); n /= max(far, .001); float D = log2((1. + dot(uW, n)) / sqrt(1. - dot(uW, uW))) * smoothstep(.3, 3., far);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (D > 0. ? vec3(.5, .82, 1.45) : vec3(1.35, .68, .5)), clamp(abs(D) * .42, 0., .8));`);
  };
  const mat = c => new T.MeshLambertMaterial({ color: c }), glow = c => new T.MeshBasicMaterial({ color: c });
  const obj = () => { const g = new T.Group(); g.matrixAutoUpdate = false; scene.add(g); return g; };
  const add = (g, geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const ground = obj(); { const m = add(ground, town(), paint); m.frustumCulled = false; }

  /* the bike, drawn a little larger than life; it points along +x */
  const bike = obj(), body = new T.Group(); body.scale.setScalar(2.1); bike.add(body); const wheels = [];
  { const navy = mat('#16307f'), orange = mat('#ff6a1f'), dark = mat('#1b2240'), skin = mat('#f2b48c'), white = mat('#ffffff'), card = mat('#d9a066');
    for (const x of [-.17, .2]) { const w = new T.Group(); w.position.set(x, .07, 0); add(w, new T.TorusGeometry(.062, .013, 6, 16), dark); for (let k = 0; k < 3; k++) { const s = add(w, box(.12, .008, .008), white); s.rotation.z = k * Math.PI / 3; } body.add(w); wheels.push(w); }
    add(body, box(.2, .1, .15), orange, .1, .14, 0); add(body, box(.17, .02, .12), dark, .1, .185, 0); add(body, box(.08, .08, .07), card, .13, .21, .02); add(body, box(.06, .06, .06), white, .06, .2, -.025);
    const bar = add(body, box(.2, .018, .018), navy, -.09, .1, 0); bar.rotation.z = .1; add(body, box(.018, .1, .018), navy, -.15, .13, 0); add(body, box(.07, .02, .05), dark, -.15, .185, 0); add(body, box(.018, .12, .018), navy, 0, .17, 0); add(body, box(.018, .018, .13), dark, -.01, .235, 0);
    const torso = add(body, box(.075, .14, .1), mat('#1f55d8'), -.12, .265, 0); torso.rotation.z = -.25; for (const s of [-1, 1]) { const arm = add(body, box(.12, .025, .025), mat('#1f55d8'), -.06, .27, s * .06); arm.rotation.z = -.35; const leg = add(body, box(.03, .13, .032), dark, -.11, .13, s * .035); leg.rotation.z = .35; }
    add(body, new T.SphereGeometry(.043, 12, 10), skin, -.095, .375, 0); add(body, new T.SphereGeometry(.05, 12, 8, 0, 7, 0, 1.6), orange, -.1, .385, 0); }
  const twin = new T.Group(); { add(twin, box(.06, .1, .07), mat('#e33b4e'), .08, .24, 0); add(twin, new T.SphereGeometry(.036, 10, 8), mat('#f2b48c'), .08, .32, 0); body.add(twin); }
  const ladder = new T.Group(); bike.add(ladder);

  const line = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#fff200', depthTest: false, side: T.DoubleSide })); line.renderOrder = 1; line.frustumCulled = false; ground.add(line); bike.traverse(o => { o.renderOrder = 2; o.layers.enable(1); }); sun.layers.enable(1); amb.layers.enable(1);
  const props = new T.Group(); ground.add(props);
  const boats = [[-6, 14, .35, '#ff6a1f', 7.1], [10, 34, .5, '#fff', 7.9], [2, 26, .22, '#f4b63f', 7.5], [20, 44, .4, '#d6503c', 7.2]].map(([a, b, v, c, z]) => { const g = obj(); add(g, box(.7, .1, .24), mat(c), 0, -.05, 0); add(g, box(.3, .1, .18), mat('#f6f3ee'), -.08, .05, 0); add(g, box(.34, .02, .2), mat('#1d3fa6'), -.08, .11, 0); return { g, a, b, v, z }; });
  const tram = obj(); { add(tram, box(2, .34, .34), mat('#ffd02e'), 1, .24, 0); add(tram, box(2.02, .1, .36), glow('#26406e'), 1, .3, 0, false); add(tram, box(2, .05, .3), mat('#fff'), 1, .43, 0); for (let k = 0; k < 9; k++) add(tram, box(.03, .1, .365), mat('#ffd02e'), .1 + k * .225, .3, 0, false); add(tram, box(1.8, .08, .26), mat('#1b2240'), 1, .05, 0); }
  const flying = obj(); add(flying, box(.18, .16, .16), mat('#d9a066'), 0, .14, 0); add(flying, box(.185, .165, .04), mat('#ff6a1f'), 0, .14, 0);
  const pulse = obj(); const ring = add(pulse, new T.TorusGeometry(.42, .035, 8, 24, Math.PI), glow('#fff7b0'), 0, 0, 0, false); ring.rotation.y = Math.PI / 2;
  let doors = [], lamps = [], L = null, lineEnds = [], W = 1, H = 1, off = 0;

  const M = new T.Matrix4(), M2 = new T.Matrix4(), V = new T.Vector3(), ray = new T.Raycaster();
  const place = (g, q, y = 0) => { const m = q.m; g.matrix.set(m[0], 0, m[1], q.x, 0, 1, 0, y, m[2], 0, m[3], q.z, 0, 0, 0, 1); g.matrixWorldNeedsUpdate = true; };
  const st = { w: [0, 0], c: [0, 0], V: 12 };

  return {
    level(l) {
      L = l; props.clear(); doors = []; lamps = []; ladder.clear(); twin.visible = (l.goals || []).some(g => g.icon === 'twin');
      if (l.ladder) { const m = mat('#ffd92e'), n = Math.round(l.ladder / .24); for (const z of [-.13, .13]) add(ladder, box(l.ladder, .07, .06), m, .45 - l.ladder / 2, .92, z); for (let i = 0; i <= n; i++) add(ladder, box(.05, .04, .28), m, .45 - l.ladder * (i + .5) / (n + 1), .92, 0); ladder.traverse(o => o.renderOrder = 2); }
      if (l.shed) {
        const a = l.shed[0] * B, b = l.shed[1] * B, z = 4 * B, w = .4, f = mat('#1d3fa6'), glass = new T.MeshLambertMaterial({ color: '#bfe3ff', transparent: true, opacity: .28, depthWrite: false });
        for (let i = 0; i <= 6; i++) { const x = a + (b - a) * i / 6; for (const s of [-1, 1]) add(props, box(.05, 1.1, .05), f, x, .55, z + s * w); add(props, box(.05, .05, 2 * w), f, x, 1.1, z); }
        for (const s of [-1, 0, 1]) add(props, box(b - a, .05, .05), f, (a + b) / 2, 1.1, z + s * w); add(props, box(b - a, .02, 2 * w), glass, (a + b) / 2, 1.13, z, false);
        for (const x of [a, b]) { const d = add(props, box(.05, 1.08, 2 * w), mat('#ff6a1f'), x, .54, z); d.at = x; doors.push(d); }
      }
      for (const q of l.lamps || []) { const x = q.at[0] * B, z = q.at[1] * B; add(props, box(.05, 1.3, .05), mat('#1b2240'), x, .65, z - .42); add(props, box(.05, .05, .5), mat('#1b2240'), x, 1.3, z - .2); add(props, box(.1, .26, .26), mat('#1b2240'), x + .06, 1.28, z); const o = add(props, new T.SphereGeometry(.13, 16, 12), glow('#f00'), x, 1.28, z, false); lamps.push({ o, q, x, z }); }
      for (const q of l.bangs || []) { const x = q.at[0] * B, z = q.at[1] * B; const c = add(props, new T.CylinderGeometry(.1, .12, .3, 10), mat('#ff6a1f'), x, .2, z); c.castShadow = true; }
      if (l.mat) add(props, box((l.mat[1] - l.mat[0]) * B, .02, .4), mat('#2f62e8'), (l.mat[0] + l.mat[1]) / 2 * B, .012, 4 * B, false);
      this.path(null);
    },
    path(p) { // the planned ride as a ribbon on the street
      lineEnds = []; line.visible = !!p; if (!p) return; const v = [], n = Math.ceil(p.len / .12), w = .055; let a = null;
      const at = Array.from({ length: n + 1 }, (_, i) => i / n * p.len); p.bits.forEach(b => at.push(b.s, b.s + b.len)); at.sort((q, r) => q - r);
      for (const s of at) { const q = along(p, s), l = [q.x - q.dz * w, q.z + q.dx * w], r = [q.x + q.dz * w, q.z - q.dx * w]; if (a) { v.push(a.l[0], .02, a.l[1], a.r[0], .02, a.r[1], r[0], .02, r[1], a.l[0], .02, a.l[1], r[0], .02, r[1], l[0], .02, l[1]); lineEnds.push(s); } a = { l, r }; }
      line.geometry.dispose(); line.geometry = new T.BufferGeometry(); line.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    },
    size(w, h, dpr, shift) { W = w; H = h; off = shift; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, 0, -shift, w, h); cam.updateProjectionMatrix(); },
    /* run: the ride, k: 1 for the rider's view, 0 for the town's, c and V: middle and width of the picture */
    draw(run, k, c, vw, vh) {
      const v = run.v, w = [v[0] * k, v[1] * k]; st.w = w; st.run = run; const g = look(w, [0, 0], [-run.x, -run.z]); place(ground, { x: g.m[0] * -run.x + g.m[1] * -run.z, z: g.m[2] * -run.x + g.m[3] * -run.z, m: g.m });
      wash.w.value.set(...w); wash.me.value.set(run.x, run.z);
      place(bike, look(w, v, [0, 0])); M2.makeRotationY(Math.atan2(-run.dz, run.dx)); bike.matrix.multiply(M2); wheels.forEach(q => q.rotation.z = -run.gone / .14);
      if (line.visible) { let i = lineEnds.findIndex(s => s > run.s); if (i < 0) i = lineEnds.length; line.geometry.setDrawRange(i * 6, 1e9); }
      for (const b of boats) { const n = b.b - b.a; let t = run.t, X = 0, u = 0; for (let i = 0; i < 12; i++) { const q = ((t * b.v / n) % 2 + 2) % 2; X = b.a + (q < 1 ? q : 2 - q) * n; u = q < 1 ? b.v : -b.v; t = run.t + w[0] * (X - run.x) + w[1] * (b.z - run.z); } const q = look(w, [u, 0], [X - u * (t - run.t) - run.x, b.z - run.z]); place(b.g, q); }
      tram.visible = !!L.tram; if (L.tram) place(tram, look(w, [L.tram.v, 0], [L.tram.x * B + L.tram.v * run.t - run.x, 4 * B - run.z]));
      const th = run.thrown; flying.visible = !!th; if (th) place(flying, look(w, [th.v, 0], [th.x + th.v * (run.t - th.t) - run.x, th.z - run.z]), .05 + .9 * Math.max(0, .35 - (run.t - th.t)));
      pulse.visible = !!L.pulse && run.t > 0; if (pulse.visible) { const X = (L.start[0] * B + run.t - run.x) / (1 - w[0]); pulse.matrix.makeTranslation(X * Math.sqrt(1 - w[0] * w[0]), 0, 4 * B - run.z); }
      const tc = run.shut ?? run.soon; for (const d of doors) { const q = tc == null ? 9 : Math.abs(run.local(d.at, 4 * B, w) - tc), y = Math.max(.12, Math.min(1, 1.35 - q * 3)); d.scale.y = y; d.position.y = 1.08 - .54 * y; }
      for (const l of lamps) { const nm = l.q.nm / doppler(w[0], w[1], l.x - run.x, l.z - run.z), c = spectrum(nm); l.nm = nm; l.o.material.color.setRGB(...c.map(q => Math.max(.06, q / 255)), T.SRGBColorSpace); }
      const half = Math.tan(cam.fov / 2 * Math.PI / 180), usable = (H - 2 * off) / H, dist = Math.max(vw / 2 / (half * cam.aspect), vh * Math.sin(PITCH) / 2 / (half * usable));
      cam.position.set(c[0], dist * Math.sin(PITCH), c[1] + dist * Math.cos(PITCH)); cam.lookAt(c[0], 0, c[1]); cam.near = dist * .4; cam.far = dist * 2.5; cam.updateProjectionMatrix();
      const r = Math.min(34, dist * half * Math.max(1.2, cam.aspect) * 1.25 + 2); sun.target.position.set(c[0], 0, c[1]); sun.position.set(c[0] - 14, 26, c[1] + 11); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix();
      scene.updateMatrixWorld(); gl.render(scene, cam); /* the rider once more on top, so that no house hides you */ gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.clearDepth(); cam.layers.set(1); gl.render(scene, cam); cam.layers.set(0); gl.autoClear = gl.shadowMap.autoUpdate = true;
    },
    /* where a still place in town is on the screen */
    spot(x, z, y = 0) { return this.screen(V.set(x, y, z).applyMatrix4(ground.matrix)); },
    screen(p) { V.copy(p).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; },
    of(which, y = .5) { const m = { tram, flying, pulse, bike }[which].matrix; return this.screen(new T.Vector3(which === 'tram' ? 1 : 0, y, 0).applyMatrix4(m)); },
    lamps: () => lamps,
    pick(px, py) { ray.setFromCamera({ x: px / W * 2 - 1, y: 1 - py / H * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction, t = -o.y / d.y; V.set(o.x + d.x * t, 0, o.z + d.z * t).applyMatrix4(M.copy(ground.matrix).invert()); return [V.x / B, V.z / B]; },
    unit: () => W / 2 / (Math.tan(cam.fov / 2 * Math.PI / 180) * cam.aspect * cam.position.y / Math.sin(PITCH)),
  };
}
