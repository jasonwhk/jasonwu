/* The five places Biscuit performs in. Everything is built from simple coloured shapes, merged into one mesh per scene. */
import * as THREE from 'three';
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const LINE = '#3b1620';

/* ---------- A box of building blocks ---------- */
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new THREE.Matrix4(); this.k = new THREE.Color(); this.nm = new THREE.Matrix3(); }
  at(x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) { this.m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z); return this; }
  add(g, color) {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal, v = V(); this.k.set(color); this.nm.getNormalMatrix(this.m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(this.m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(this.nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(this.k.r, this.k.g, this.k.b); }
    return this;
  }
  box(x, y, z, w, h, d, c) { return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c); }
  ball(x, y, z, r, c, sx = 1, sy = 1, sz = 1, seg = 14) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)).scale(sx, sy, sz).translate(x, y, z), c); }
  cyl(x, y, z, r1, r2, h, c, seg = 14) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y, z), c); }
  ring(x, y, z, r, t, c, rx = 0) { return this.add(new THREE.TorusGeometry(r, t, 8, 40).rotateX(rx).translate(x, y, z), c); }
  slab(pts, z, d, c) { return this.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: d, bevelEnabled: false }).translate(0, 0, z), c); }
  rod(a, b, r, c) { const d = V(...b).sub(V(...a)), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return this.add(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c); }
  mesh(mat = new THREE.MeshLambertMaterial({ vertexColors: true })) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, mat); }
}
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: o.opacity !== undefined, depthWrite: o.opacity === undefined, side: THREE.DoubleSide, ...o });

/* A tall canal house. Its front looks at +z and stands on y = 0. */
function house(K, r, o) {
  const { w, floors, wall, trim = '#fff7ea', roof = '#7d3b45', d = 5, glass = '#33566e', lit = '#ffd46b', snow, gable = Math.floor(r() * 4), litShare = 0, shutters, fh = 2.3 } = o, h = floors * fh + .6, n = w > 4 ? 3 : 2, s = w / 2;
  K.box(0, h / 2, -d / 2, w, h, d, wall);
  const G = [
    [[-s, 0], [s, 0], [s, .5], [s * .74, .5], [s * .74, 1.1], [s * .48, 1.1], [s * .48, 1.7], [s * .22, 1.7], [s * .22, 2.3], [-s * .22, 2.3], [-s * .22, 1.7], [-s * .48, 1.7], [-s * .48, 1.1], [-s * .74, 1.1], [-s * .74, .5], [-s, .5]],
    [[-s, 0], [s, 0], [s, .25], [s * .8, .5], [s * .62, 1.2], [s * .45, 1.8], [s * .2, 2.15], [0, 2.25], [-s * .2, 2.15], [-s * .45, 1.8], [-s * .62, 1.2], [-s * .8, .5], [-s, .25]],
    [[-s, 0], [s, 0], [s, .15], [0, 2.2], [-s, .15]],
    [[-s, 0], [s, 0], [s, .3], [s * .5, .45], [s * .42, 1.9], [0, 2.3], [-s * .42, 1.9], [-s * .5, .45], [-s, .3]],
  ][gable].map(([x, y]) => [x, y + h]);
  K.slab(G, -.35, .35, wall); K.slab([[-s, h], [s, h], [0, h + 1.9]], -d, d - .35, snow ? '#f4fbff' : roof);
  K.box(0, h + .02, .03, w + .12, .16, .18, trim); K.box(0, h + 1.05, .02, .62, .8, .08, trim); K.box(0, h + 1.05, .05, .44, .62, .08, glass);
  if (snow) for (let i = 0; i < G.length - 1; i++) { const [a, b] = [G[i], G[i + 1]]; if (Math.abs(a[1] - b[1]) < .05 && a[1] > h + .2 && Math.abs(a[0] - b[0]) > .15) K.box((a[0] + b[0]) / 2, a[1] + .06, -.12, Math.abs(a[0] - b[0]) + .08, .16, .6, '#fbfeff'); }
  if (snow) K.box(0, h + .14, .05, w + .16, .1, .26, '#fbfeff');
  const ww = Math.min(.95, w / n * .56);
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w / n, y = f * fh + 1.35, on = r() < litShare;
    if (f === 0 && i === (floors % n)) { K.box(x, .95, .03, 1.02, 1.9, .1, trim); K.box(x, .9, .07, .8, 1.75, .1, o.door || '#1f6b62'); K.ball(x + .27, .9, .14, .05, '#ffd46b'); continue; }
    K.box(x, y, .02, ww + .2, 1.5, .1, trim); K.box(x, y, .05, ww, 1.3, .1, on ? lit : glass); K.box(x, y, .1, .06, 1.3, .06, trim); K.box(x, y + .16, .1, ww, .06, .06, trim);
    K.box(x, y - .8, .08, ww + .34, .1, .26, snow ? '#fbfeff' : trim);
    if (shutters) for (const m of [-1, 1]) K.box(x + m * (ww * .5 + .3), y, .06, .3, 1.42, .08, shutters);
    if (o.flowers && (i + f) % 2 === 0) { K.box(x, y - .66, .28, ww + .1, .26, .34, '#a5502f'); for (let q = 0; q < 6; q++) K.ball(x - ww / 2 + q * ww / 5, y - .47 + r() * .08, .3 + r() * .1, .13, ['#ff5d6c', '#ffd23f', '#ff8fb0', '#4f9e58'][q % 4], 1, 1, 1, 8); }
  }
  return h;
}
const WALLS = ['#e8604c', '#f3b23e', '#2f8f83', '#f08fa0', '#3f6fa8', '#f5e3c4', '#b64a5a', '#7fb8a4'];
function tree(K, x, y, z, s, snow) { K.cyl(x, y + .5 * s, z, .12 * s, .16 * s, s, '#7a4a34', 8); for (let i = 0; i < 3; i++) { K.cyl(x, y + (1.3 + i * .85) * s, z, .02, (1.15 - i * .28) * s, 1.25 * s, '#2c7a63', 9); if (snow) K.cyl(x, y + (1.52 + i * .85) * s, z, .02, (.8 - i * .2) * s, .86 * s, '#f6fcff', 9); } }
const cloud = (K, x, y, z, s, c = '#fff') => [[0, 0, 1], [.9, -.15, .75], [-.95, -.2, .7], [.35, .4, .7], [1.6, -.35, .45]].forEach(([a, b, r]) => K.ball(x + a * s, y + b * s, z, r * s, c, 1, .8, .5, 12));

function points(n, size, color, place) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set(place(i), i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.arc(16, 16, 14, 0, TAU); q.fill();
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size, color, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.frustumCulled = false; return m; }

/* ---------- Scenes. sky: css behind the canvas. see: size of the box that must fit on screen. ---------- */
export const SCENES = {
  ice() {
    const g = new THREE.Group(), K = new Kit(), r = rng(5);
    K.at(0, -.06, 0).add(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), '#eaf6fb');
    K.at(0, 0, 0).add(new THREE.CircleGeometry(1, 60).rotateX(-Math.PI / 2).scale(7.4, 1, 5.6), '#fbfeff'); K.at(0, .02, 0).add(new THREE.CircleGeometry(1, 60).rotateX(-Math.PI / 2).scale(6.9, 1, 5.1), '#a9dcec');
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 1 + r() * 3.4, w = .5 + r() * 1.6; K.at(Math.cos(a) * d, .035, Math.sin(a) * d * .8, r() * TAU).add(new THREE.RingGeometry(w, w + .035, 20, 1, 0, 1.2 + r()).rotateX(-Math.PI / 2), '#dcf4fb'); }
    let x = -21; for (let i = 0; i < 11; i++) { const w = 3.3 + r() * 1.3; K.at(x + w / 2, -.1, -12.5 - r() * .6); house(K, r, { w, floors: 2 + Math.floor(r() * 2.4), wall: WALLS[(i * 3 + 1) % 8], snow: true, litShare: .7, door: WALLS[(i * 5) % 8], glass: '#2c4a6e' }); x += w + .12; }
    K.at(); for (const [a, z, s] of [[-7.6, -6.3, 1.2], [8.3, -6.6, 1.35], [-10.5, -7.5, 1.6], [11.2, -5.5, 1.1], [-8.6, -1.5, .9], [9.3, -.5, 1]]) tree(K, a, 0, z, s, true);
    for (const m of [-1, 1]) K.cyl(m * 5.6, 2.1, -6, .07, .1, 4.4, '#27405e', 8);
    const n = 15; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, y = 4.2 - (1 - u * u) * .8; K.ball(u * 5.6, y - .14, -6, .13, ['#ffd23f', '#ff6b6b', '#fff2c9', '#6fe0c0'][i % 4], 1, 1.2, 1, 8); if (i < n) { const w = (i + 1) / n * 2 - 1; K.rod([u * 5.6, y, -6], [w * 5.6, 4.2 - (1 - w * w) * .8, -6], .022, '#27405e'); } }
    g.add(K.mesh());
    const snow = points(130, .13, '#fff', () => [(r() - .5) * 18, r() * 10, (r() - .5) * 12]); g.add(snow);
    return { g, sky: 'linear-gradient(#5d7fc2, #a9b9e4 34%, #f8cfd0 58%, #ffe3cf)', sun: [.35, .75, .6], sunC: '#fff0e0', sunI: 2.1, hemi: ['#dfeaff', '#b4bfe0', 1.9], dark: '#a08cb4', see: [8.6, 6.3], look: [0, 1.65, 0], from: [0, 5.2, 13],
      tick(t, dt) { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (.5 + (i % 5) * .13); if (y < 0) y += 10; p.setXYZ(i, p.getX(i) + Math.sin(t + i) * dt * .2, y, p.getZ(i)); } p.needsUpdate = true; } };
  },
  dive() {
    const g = new THREE.Group(), K = new Kit(), r = rng(9), top = 27;
    /* pool */
    K.at(0, -.2, -11.2).box(0, 0, 0, 60, .5, 14, '#ffe9c9'); K.at(0, .02, -4.3).box(0, 0, 0, 60, .5, .9, '#fff8ea');
    for (let i = -10; i < 10; i++) K.at(i * 3, .02, -3.83).box(0, 0, 0, 1.5, .5, .06, '#ff6b5e');
    /* far bank: umbrellas, palms, houses */
    for (let i = 0; i < 9; i++) { const x = -20 + i * 5 + r(), z = -8 - r() * 3, c = ['#ff6b5e', '#ffd23f', '#22a08e', '#f58fb0'][i % 4]; K.at(x, 0, z); K.cyl(0, 1.5, 0, .05, .05, 3, '#fff', 6); for (let q = 0; q < 8; q++) K.add(new THREE.ConeGeometry(1.7, .85, 3, 1, true, q * TAU / 8, TAU / 8).translate(0, 3.1, 0), q % 2 ? '#fff' : c); K.box(1.5, .45, .3, .9, .14, 2, c); }
    let x = -26; for (let i = 0; i < 12; i++) { const w = 3.6 + r() * 1.4; K.at(x + w / 2, 0, -20 - r()); house(K, r, { w, floors: 2 + Math.floor(r() * 3), wall: WALLS[(i * 3 + 2) % 8], shutters: i % 2 ? '#2f8f83' : null, flowers: i % 3 === 0, glass: '#3e7f9b' }); x += w + .1; }
    for (const [cx, cy, s] of [[-7, 13, 1.7], [6, 17, 1.4], [-3, 22, 1.2], [8, 25, 1.7], [-8, 29, 1.5], [3, 33, 1.3], [-10, 6.5, 1.1]]) { K.at(); cloud(K, cx, cy, -18, s); }
    /* tower */
    K.at(-5.9, 0, -.4); for (const m of [-1, 1]) for (const z of [-.8, .8]) K.box(m * .85, top / 2 - 1.5, z, .2, top - 1, .2, '#f4f8fb'); for (let y = .6; y < top - 2; y += .75) K.box(.0, y, .8, 1.6, .09, .1, '#22a08e');
    for (const y of [9, 18]) K.box(.3, y, 0, 3, .22, 2, '#ff6b5e');
    K.box(.6, top - 2.05, 0, 3.4, .3, 2.2, '#ff6b5e'); K.box(2.5, top - 1.94, 0, 2.6, .16, 1.1, '#fff8ea'); for (const z of [-1, 1]) { K.rod([-1, top - .8, z], [1.6, top - .8, z], .06, '#22a08e'); for (const q of [-1, .3, 1.6]) K.rod([q, top - 2, z], [q, top - .8, z], .06, '#22a08e'); }
    g.add(K.mesh());
    const water = new THREE.Mesh(new THREE.BoxGeometry(80, 9, 9), basic('#1fa9c4', { opacity: .72 })); water.position.set(0, -4.5, .6); water.renderOrder = 3; g.add(water);
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(90, 12), basic('#0f7f9e')); deep.position.set(0, -6, -3.9); g.add(deep);
    const W = new Kit(); for (let i = 0; i < 26; i++) W.at(-12 + r() * 24, -.35 - r() * 3.5, 5.15).box(0, 0, 0, .5 + r() * 1.1, .07, .02, '#8be0ea'); const glint = W.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); glint.renderOrder = 4; g.add(glint);
    const hoop = new THREE.Group(), H = new Kit(); H.ring(0, 0, 0, 1.75, .13, '#ffd23f', Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; H.at(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75).ball(0, 0, 0, .19, '#ff6b5e', 1, 1, 1, 8); } hoop.add(H.mesh()); g.add(hoop);
    return { g, hoop, top, sky: 'linear-gradient(#2fb1dc, #8fdcee 60%, #d9f6ee)', sun: [.45, .8, .55], sunC: '#fff6df', sunI: 2.3, hemi: ['#e8fbff', '#ffe2c0', 1.9], dark: '#c08a80', see: [7.6, 7], from: [0, .6, 15], look: [0, 0, 0], tick(t) { glint.position.x = Math.sin(t * .7) * .5; water.position.y = -4.5 + Math.sin(t * 1.3) * .05; } };
  },
  space() {
    const g = new THREE.Group(), K = new Kit(), r = rng(3), R = 4.6, L = 30;
    /* a round room lying on its side, cut open towards us */
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, mid = (a + b) / 2, z = Math.cos(mid), y = Math.sin(mid); if (z > .25) continue; const w = 2 * R * Math.sin(Math.PI / 12);
      for (let j = -5; j < 5; j++) { const skip = y > -.3 && y < .3 && z < -.9 && (j === -1 || j === 0); if (skip) continue; const c = y < -.8 ? '#ff9b7d' : y > .8 ? '#f7f3ff' : (i + j) % 2 ? '#b7aff2' : '#cbc5fa'; K.at(j * 3 + 1.5, y * R, z * R, 0, 0, 0); const q = new THREE.BoxGeometry(2.94, w - .06, .2).rotateX(-mid + Math.PI / 2 - Math.PI / 2).toNonIndexed(); K.add(q, c); if (y > .8) K.add(new THREE.BoxGeometry(1.8, .3, .1).translate(0, 0, -.1).rotateX(-mid), '#fffbd2'); } }
    for (let j = -5; j <= 5; j++) K.at(j * 3, 0, 0).add(new THREE.TorusGeometry(R - .05, .1, 8, 40, Math.PI * 1.1).rotateZ(Math.PI * .45).rotateY(-Math.PI / 2), '#8a80de');
    K.at(0, 0, -R + .15).ring(0, 0, 0, 1.75, .26, '#f7f3ff'); K.at(0, 0, -R + .28).ring(0, 0, 0, 1.5, .06, '#5d53b0');
    /* corner fillers around the round window */
    { const s = new THREE.Shape([[-3, -2.45], [3, -2.45], [3, 2.45], [-3, 2.45]].map(q => new THREE.Vector2(...q))), h = new THREE.Path(); h.absarc(0, 0, 1.55, 0, TAU); s.holes.push(h); K.at(0, 0, -R + .02).add(new THREE.ShapeGeometry(s, 40), '#cbc5fa'); }
    /* table with dinner on the floor */
    K.at(.3, -R + .15, .4); K.cyl(0, .12, 0, 1.25, 1.35, .24, '#f7f3ff', 28); K.cyl(0, .42, 0, .78, .55, .36, '#2fb7a3', 24); K.ball(0, .58, 0, .66, '#8a4b32', 1, .3, 1); K.at(.3, -R + 1, .4, 0, .3); K.ball(0, 0, 0, .3, '#8fd0ea', 1.4, .75, .4); K.slab([[-.36, 0], [-.72, .25], [-.72, -.25]], -.05, .1, '#8fd0ea'); K.ball(.25, .06, .12, .045, LINE);
    for (const [px, py, c] of [[-5.4, 1.9, '#ffd23f'], [5.6, -1.4, '#ff6b6b'], [-6.4, -1.6, '#2fb7a3'], [6.3, 1.8, '#ffd23f']]) { K.at(px, py, -3.3); K.box(0, 0, 0, 1.5, 1, .3, '#f7f3ff'); for (let i = 0; i < 6; i++) K.box(-.5 + (i % 3) * .5, .2 - Math.floor(i / 3) * .4, .17, .26, .2, .06, i % 3 ? c : '#5d53b0'); }
    g.add(K.mesh());
    /* the Earth outside */
    const E = new THREE.Group(); const sky = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), basic('#150f3a')); sky.position.z = -9; E.add(sky); const st = points(70, .07, '#fff', () => [(r() - .5) * 9, (r() - .5) * 7, -8.9]); E.add(st);
    const ek = new Kit(); ek.ball(0, 0, 0, 3.2, '#2f8fd6', 1, 1, 1, 36); for (let i = 0; i < 16; i++) { const a = r() * TAU, b = (r() - .5) * 2.2; const n = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).multiplyScalar(2.82); ek.ball(n.x, n.y, n.z, .55 + r() * .45, i % 3 ? '#5fbf77' : '#fff', 1, 1, 1, 12); } const globe = ek.mesh(); globe.position.set(1.4, -2.7, -7.4); globe.scale.setScalar(.9); globe.rotation.z = .4; E.add(globe); g.add(E);
    const bits = []; for (let i = 0; i < 7; i++) { const b = new Kit(); if (i % 3 === 0) { b.ball(0, 0, 0, .16, '#8fd0ea', 1.5, .8, .5, 10); b.slab([[-.2, 0], [-.4, .15], [-.4, -.15]], -.03, .06, '#8fd0ea'); } else if (i % 3 === 1) b.ball(0, 0, 0, .13, '#ffd23f', 1, 1, 1, 10); else { b.cyl(0, 0, 0, .05, .05, .5, '#ff6b6b', 8); b.cyl(0, .4, 0, .025, .025, .4, '#dfe6f2', 6); } const m = b.mesh(); m.position.set((r() - .5) * 9, (r() - .3) * 4.5, -2.4 + r()); m.userData.v = [r() - .5, r() - .5, r()]; bits.push(m); g.add(m); }
    return { g, sky: '#7d73cf', sun: [.4, .8, .6], sunC: '#fff6ea', sunI: 1.5, hemi: ['#f6f3ff', '#d9ccff', 2.5], dark: '#a487b8', see: [6.8, 8.3], from: [3.2, 1.7, 13], look: [.25, -.75, 0], tick(t, dt) { globe.rotation.y = t * .05; for (const b of bits) { b.rotation.x += b.userData.v[0] * dt; b.rotation.y += b.userData.v[1] * dt; b.position.y += Math.sin(t * .5 + b.position.x) * .06 * dt; } } };
  },
  fall() {
    const g = new THREE.Group(), K = new Kit(), r = rng(21), top = 40, Z = -4.4;
    const walls = ['#e8604c', '#f5c04e', '#2f8f83', '#f29aa8']; let i = 0;
    for (const [x, w] of [[-9.6, 6], [-3, 7], [4, 6.8], [10.4, 5.8]]) { K.at(x, 0, Z - (i % 2) * .25); house(K, r, { w: w - .08, floors: 15 + (i % 2), wall: walls[i], fh: 2.9, d: 3, shutters: ['#8f2f3b', '#1f6b62', '#fff0cf', '#3f6fa8'][i], flowers: true, glass: '#2f5a78', litShare: .12, door: walls[(i + 2) % 4] }); i++; }
    /* balconies, washing, awnings */
    for (let y = 5; y < 42; y += 5.8) { const m = (y / 5.8 | 0) % 2 ? 1 : -1, x = m > 0 ? 4 : -3; K.at(x, y, Z + .7); K.box(0, 0, 0, 3.6, .2, 1.5, '#fff7ea'); for (let q = 0; q <= 9; q++) K.box(-1.7 + q * .378, .45, .7, .07, .9, .07, '#27405e'); K.box(0, .92, .7, 3.6, .09, .12, '#27405e');
      K.at(0, y + 3.1, Z + 1.05); const a = [-4.8, .4], b = [5.6, .1]; K.rod([a[0], a[1], 0], [b[0], b[1], 0], .025, '#fff'); for (let q = 0; q < 6; q++) { const u = .1 + q * .16, cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, c = ['#fff', '#ffd23f', '#6fc3e8', '#ff8fb0', '#fff', '#ff6b5e'][(q + (y | 0)) % 6]; if (q % 3 === 1) { K.box(cx, cy - .5, 0, .8, 1, .05, c); K.box(cx - .52, cy - .25, 0, .4, .34, .05, c); K.box(cx + .52, cy - .25, 0, .4, .34, .05, c); } else if (q % 3 === 2) { K.box(cx - .13, cy - .4, 0, .2, .8, .05, c); K.box(cx + .16, cy - .4, 0, .2, .8, .05, c); } else K.box(cx, cy - .45, 0, .95, .9, .04, c); } }
    /* street, hay cart to land on */
    K.at(0, -.25, 0).box(0, 0, 0, 60, .5, 20, '#d8c3b4'); for (let q = 0; q < 60; q++) K.at((r() - .5) * 22, .01, -4 + r() * 9).box(0, 0, 0, .7, .03, .4, '#c7ab9c');
    K.at(0, 0, 0); K.box(0, .55, 0, 5.4, .3, 2.6, '#8a4b32'); for (const m of [-1, 1]) { K.box(m * 2.7, 1, 0, .16, 1.1, 2.6, '#a5603c'); K.ring(m * 1.6, .55, 1.4, .55, .1, '#5a2c20'); K.box(m * 1.6, .55, 1.4, 1.05, .09, .08, '#5a2c20'); K.box(m * 1.6, .55, 1.4, .09, 1.05, .08, '#5a2c20'); }
    for (let q = 0; q < 90; q++) K.at((r() - .5) * 4.8, .95 + r() * .32, (r() - .5) * 2.1, r() * 6, r() - .5).box(0, 0, 0, 1.3, .16, .16, ['#ffd76a', '#f3bb3e', '#ffe59a'][q % 3]); K.at(0, .95, 0).box(0, 0, 0, 5.1, .6, 2.3, '#f3bb3e');
    for (const [x, c] of [[-6.2, '#ff6b5e'], [6.4, '#22a08e']]) { K.at(x, 0, -2.2); for (let q = 0; q < 6; q++) K.box(-1.5 + q * .6, 2.9, 0, .6, .14, 2.2, q % 2 ? '#fff' : c); for (const m of [-1.7, 1.7]) K.box(m, 1.4, .9, .1, 2.9, .1, '#fff7ea'); K.box(0, .7, .3, 3.2, 1.2, 1.2, '#a5603c'); for (let q = 0; q < 14; q++) K.ball(-1.4 + (q % 7) * .46, 1.42, .1 + Math.floor(q / 7) * .42, .21, ['#ff8a2a', '#e8483f', '#8cc152'][q % 3], 1, 1, 1, 8); }
    g.add(K.mesh());
    const wind = new THREE.Group(), wk = basic('#fff', { opacity: .55 }); for (let q = 0; q < 12; q++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.045, 1.1 + r() * 1.3), wk); m.position.set((r() - .5) * 9, (r() - .5) * 12, 1.8 + r()); wind.add(m); } g.add(wind);
    return { g, top, wind, sky: 'linear-gradient(#6cc5ea, #cdeefa)', sun: [.45, .7, .7], sunC: '#fff3dc', sunI: 2.3, hemi: ['#eef9ff', '#ffd9c0', 1.8], dark: '#b98a9a', see: [6.4, 6.6], from: [4.4, 1.4, 13], look: [.25, 0, 0], tick() {} };
  },
  wire() {
    const g = new THREE.Group(), r = rng(12), LEN = 48, rows = [];
    for (let k = 0; k < 2; k++) { const K = new Kit(), rr = rng(12); for (const m of [-1, 1]) { let z = -LEN / 2, i = 0; while (z < LEN / 2 - .1) { let w = 3.4 + rr() * 1.5; if (LEN / 2 - z - w < 2.5) w = LEN / 2 - z; const f = 2 + Math.floor(rr() * 3); K.at(m * (7.6 + rr() * 1.2), -14.5, z + w / 2, -m * Math.PI / 2); house(K, rr, { w: w - .06, floors: f, wall: WALLS[(i * 3 + (m > 0 ? 1 : 4)) % 8], litShare: .6, glass: '#4a3f78', roof: ['#a03c4c', '#7b3560', '#c25a4a'][i % 3], d: 7 }); if (i % 2) { K.at(m * 11, -14.5, z + w / 2); K.box(0, f * 2.3 + 2.4, 0, .7, 1.8, .7, '#8f3f4d'); K.box(0, f * 2.3 + 3.3, 0, .9, .2, .9, '#fff0d8'); } z += w; i++; } K.at(m * 6.1, -14.45, 0).box(0, 0, 0, 3.4, .3, LEN, '#e9b79c'); for (let q = -3; q < 3; q++) { K.at(m * 5, -14.4, q * 8 + 2); K.cyl(0, 1.3, 0, .06, .09, 2.6, '#3c2a5c', 6); K.ball(0, 2.8, 0, .26, '#ffe08a'); } }
      K.at(0, -15, 0).box(0, 0, 0, 9, .2, LEN, '#7a5fa8'); for (let q = 0; q < 26; q++) K.at((rr() - .5) * 8, -14.88, (rr() - .5) * LEN).box(0, 0, 0, .8 + rr() * 1.6, .02, .1, '#ffb79a');
      for (const [bx, bz, c] of [[-1.8, -10, '#ff6b5e'], [2, 9, '#22a08e']]) { K.at(bx, -14.8, bz); K.box(0, .3, 0, 1.6, .7, 4.4, c); K.box(0, .85, -.4, 1.2, .6, 2, '#fff0d8'); }
      const m = K.mesh(); rows.push(m); g.add(m); }
    const far = new Kit(); far.at(-7, -14, -60).box(0, 8, 0, 4, 16, 4, '#c98aa0'); far.at(-7, -14, -60).add(new THREE.ConeGeometry(3, 9, 4).rotateY(Math.PI / 4).translate(0, 20.4, 0), '#7b4a80'); far.ball(0, 13, 2, 1.1, '#fff0d8', 1, 1, .1); far.at(); far.add(new THREE.CircleGeometry(5.5, 40).translate(7, 2.5, -70), '#fff1b8'); for (const [cx, cy, s] of [[-12, 9, 1.8], [10, 13, 2.2], [0, 17, 1.6]]) cloud(far, cx, cy, -66, s, '#ffd3c2'); g.add(far.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 90, 8).rotateX(Math.PI / 2), basic('#3b1a4c')); rope.position.z = -30; g.add(rope);
    /* little flags on the wire, one every five metres */
    const flags = new THREE.Group(); for (let i = 0; i < 14; i++) { const f = new Kit(); f.slab([[-.3, 0], [.3, 0], [0, -.62]], 0, .02, ['#ffd23f', '#ff6b5e', '#6fe0c0'][i % 3]); const m = f.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.z = -i * 6; flags.add(m); } g.add(flags);
    const end = new Kit(); end.box(0, -.3, 1.2, 4, .4, 3.4, '#ff6b5e'); end.box(0, -.08, 1.2, 4.1, .1, 3.5, '#fff0d8'); for (const m of [-1, 1]) end.box(m * 1.7, -7, 1.4, .25, 14, .25, '#fff0d8'); const goal = end.mesh(); g.add(goal);
    return { g, goal, rope, sky: 'linear-gradient(#6a4fa3, #e0709a 45%, #ffad7a 72%, #ffd59a)', sun: [.5, .6, .65], sunC: '#ffe6c4', sunI: 2.1, hemi: ['#ffd9e6', '#9a7ad0', 1.9], dark: '#a86a94', see: [7.5, 6.7], from: [0, 1.7, 14], look: [0, .9, 0],
      walk(x, far2) { const s = 1.2, d = x * s; rows.forEach((m, k) => m.position.z = ((d + k * LEN) % (2 * LEN)) - LEN * 1.25); flags.position.z = d % 18; goal.visible = far2 < 1e6; goal.position.z = (x - far2) * s; rope.position.z = goal.visible ? Math.min(-30 + 0, -30) : -30; }, tick() {} };
  },
};

/* ---------- Things she holds or meets ---------- */
export const props = {
  snowball() { const K = new Kit(); K.ball(0, 0, 0, .36, '#fbfeff'); K.ball(.12, .1, .1, .27, '#e4f3fb'); return K.mesh(); },
  scarf(c = '#1f9c8c') { const K = new Kit(); K.at(0, 0, 0, Math.PI / 2).ring(0, 0, 0, .4, .13, c); K.at(0, -.05, 0, 0, 0, 0); K.box(-.35, -.42, .2, .62, .1, .24, c); K.box(-.68, -.42, .2, .08, .11, .25, '#fff6ea'); return K.mesh(); },
  bow() { const K = new Kit(); K.at(0, 0, 0, Math.PI / 2).ring(0, 0, 0, .41, .05, '#27405e'); K.at(0, -.47, 0); for (const m of [-1, 1]) K.add(new THREE.ConeGeometry(.2, .36, 10).rotateX(-m * Math.PI / 2).translate(0, 0, m * .19), '#27405e'); K.ball(0, 0, 0, .09, '#ffd23f'); return K.mesh(); },
  cap() { const K = new Kit(); K.add(new THREE.SphereGeometry(.645, 28, 10, 0, TAU, 0, 1.05).scale(.93, .9, 1.08), '#22a08e'); K.ring(0, .3, 0, .575, .05, '#fff', Math.PI / 2); return K.mesh(); },
  helmet() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(1.02, 30, 22), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: .2, depthWrite: false })); m.renderOrder = 5; const K = new Kit(); K.at(-.62, -.3, 0, Math.PI / 2 - .0, 0).ring(0, 0, 0, .74, .1, '#f7f3ff'); const h = new THREE.Mesh(new THREE.TorusGeometry(.86, .035, 6, 14, .9), basic('#fff', { opacity: .8 })); h.rotation.set(0, .5, .6); h.renderOrder = 6; g.add(m, h, K.mesh()); return g; },
  wheel() { const K = new Kit(); K.at(0, 0, 0, Math.PI / 2).ring(0, 0, 0, 1.1, .17, '#1f9c8c'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.at().rod([0, 0, 0], [0, Math.cos(a) * 1.05, Math.sin(a) * 1.05], .045, '#f7f3ff'); K.at(0, Math.cos(a) * 1.1, Math.sin(a) * 1.1).ball(0, 0, 0, .23, i % 3 ? '#fff' : '#ff5a4e', 1, 1, 1, 10); } K.at(0, 0, 0, 0, Math.PI / 2).cyl(0, 0, 0, .1, .1, .9, '#ffd23f'); return K.mesh(); },
  pole(P) { const K = new Kit(), S = 1.18, h = P.half * S, pts = []; for (let i = -8; i <= 8; i++) { const u = i / 8; pts.push([u * h, P.bend ? -2.6 * u * u * Math.abs(u) ** .4 : -.1 * u * u, 0]); } for (let i = 0; i < 16; i++) K.rod(pts[i], pts[i + 1], .065, i % 4 < 2 ? '#fff0d8' : '#ff6b5e'); for (const q of [pts[0], pts[16]]) P.bend ? K.ball(q[0], q[1] - .25, 0, .42, '#27405e') : K.ball(q[0], q[1], 0, .1, '#ffd23f'); return K.mesh(); },
  pigeon() { const K = new Kit(); K.ball(0, .3, 0, .27, '#8fa3b8', 1.25, 1, .9); K.ball(.27, .62, 0, .16, '#5f7a8f'); K.slab([[-.3, .3], [-.72, .28], [-.68, .44], [-.3, .45]], -.08, .16, '#5f7a8f'); K.add(new THREE.ConeGeometry(.05, .16, 8).rotateZ(-Math.PI / 2).translate(.48, .6, 0), '#ffb03a'); for (const m of [-1, 1]) { K.ball(.33, .66, m * .12, .035, LINE); K.ball(-.05, .34, m * .22, .2, '#6d86a0', 1.3, .8, .4); K.cyl(.02, .05, m * .08, .02, .02, .16, '#ff8a5e', 5); } return K.mesh(); },
  photographer(c) { const g = new THREE.Group(), K = new Kit(); for (const a of [0, 2.1, 4.2]) K.rod([0, 1.05, 0], [Math.cos(a) * .42, 0, Math.sin(a) * .42], .045, '#5a3a34'); K.box(0, 1.28, 0, .72, .54, .5, c); K.at(0, 1.28, .36, 0, 0, Math.PI / 2).cyl(0, 0, 0, .2, .17, .28, '#27405e'); K.at(0, 1.28, .51, 0, 0, Math.PI / 2).cyl(0, 0, 0, .13, .13, .02, '#bfe9f5');
    K.at(0, 0, -.62); K.ball(0, .62, 0, .42, '#9b8fb0', 1, 1.25, 1); K.ball(0, 1.42, 0, .34, '#b3a8c6'); for (const m of [-1, 1]) { K.ball(m * .3, 1.75, 0, .23, '#b3a8c6', 1, 1, .4); K.ball(m * .3, 1.75, .06, .15, '#f5b7bd', 1, 1, .4); } g.add(K.mesh()); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3bd' })); bulb.position.set(.24, 1.72, .08); g.add(bulb); g.bulb = bulb; return g; },
  /* a flat arrow lying on the ice, pointing away from her feet */
  arrow() { const s = new THREE.Shape([[-.2, .95], [.2, .95], [.2, 1.75], [.5, 1.75], [0, 2.45], [-.5, 1.75], [-.2, 1.75]].map(q => new THREE.Vector2(...q))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2), basic('#ff5a4e')); return m; },
  wedge(tol) { const a = tol * Math.PI / 180, m = new THREE.Mesh(new THREE.RingGeometry(.9, 2.75, 30, 1, Math.PI / 2 - a, 2 * a).rotateX(Math.PI / 2), basic('#fff3a6', { opacity: .75 })); m.renderOrder = 1; return m; },
  timer() { const m = new THREE.Mesh(new THREE.RingGeometry(.8, .92, 40).rotateX(-Math.PI / 2), basic('#ff5a4e')); return m; },
  shadow(r, c = '#1d3b5c') { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 30).rotateX(-Math.PI / 2), basic(c, { opacity: .22 })); m.renderOrder = 1; return m; },
  curl(c) { const g = new THREE.Group(), n = 28, m = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 6, n, 1), basic(c)); g.add(m); const h = new THREE.Mesh(new THREE.ConeGeometry(.2, .36, 10), basic(c)); g.add(h); g.sweep = a => { const s = Math.abs(a); g.visible = s > .12; if (!g.visible) return; m.geometry.dispose(); m.geometry = new THREE.TorusGeometry(1, .07, 6, n, s); h.position.set(Math.cos(s), Math.sin(s), 0); h.rotation.z = s; g.scale.y = Math.sign(a); }; return g; },
};
export { points, basic, V };
