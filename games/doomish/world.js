// Builds everything you can see: stone, torches, imps, the gun
import * as THREE from './vendor/three.module.js';

export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const TALL = 1.12;

/* ---------- textures, worked out point by point ---------- */
const N = 256;
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y, per, s) { // tiles every `per` steps
  const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = n => ((n % per) + per) % per;
  return (hash(m(a), m(b), s) * (1 - u) + hash(m(a + 1), m(b), s) * u) * (1 - v) + (hash(m(a), m(b + 1), s) * (1 - u) + hash(m(a + 1), m(b + 1), s) * u) * v;
}
const rough = (u, v, k, s) => noise(u * k, v * k, k, s) * .55 + noise(u * k * 2, v * k * 2, k * 2, s + 1) * .3 + noise(u * k * 4, v * k * 4, k * 4, s + 2) * .15;
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// a grid of blocks; gives distance to the nearest gap, and which block this is
function blocks(u, v, nx, ny, shift) { const y = v * ny, r = Math.floor(y), x = u * nx + (r % 2) * shift, c = Math.floor(x), fx = x - c, fy = y - r; return { d: Math.min(Math.min(fx, 1 - fx) / nx, Math.min(fy, 1 - fy) / ny), id: hash(((c % nx) + nx) % nx, r, 5), fx, fy }; }
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const looks = {
  brick(u, v) { const b = blocks(u, v, 4, 8, .5), n = rough(u, v, 8, 1), in_ = step(.006, .022, b.d + (n - .5) * .014), h = in_ * (.7 + b.id * .3) + n * .25; let c = mix([122, 58, 38], [186, 104, 66], b.id * .6 + n * .5); if (b.id > .86) c = mix(c, [70, 40, 40], .7); return [h, mix([34, 24, 22], c, in_), .9]; },
  iron(u, v) { const b = blocks(u, v, 2, 2, 0), n = rough(u, v, 6, 11), in_ = step(.004, .016, b.d); let h = in_ * .7 + n * .06; const rx = Math.min(b.fx, 1 - b.fx), ry = Math.min(b.fy, 1 - b.fy), r = Math.hypot(rx - .1, ry - .1); const riv = step(.045, .03, r); h += riv * .35; const rust = step(.5, .7, n + (1 - step(0, .12, b.d)) * .14); let c = mix([82, 96, 108], [126, 142, 150], b.id * .6 + n * .4); c = mix(c, [146, 74, 34], rust * .8); return [h, mix([18, 20, 24], c, in_ * (1 - (r < .06 && r > .045 ? .5 : 0))), .5 + rust * .4]; },
  hazard(u, v) { const n = rough(u, v, 8, 21), band = v > .3 && v < .7, s = ((u * 4 + v * 4) % 1 + 1) % 1, y = step(.0, .04, s) * step(.54, .5, s); let c = band ? mix([28, 24, 22], [240, 168, 24], y) : mix([70, 62, 60], [98, 88, 82], n); const wear = step(.6, .68, n); c = mix(c, [84, 60, 46], wear * .8); const edge = Math.min(Math.abs(v - .3), Math.abs(v - .7)), ge = Math.min(u, 1 - u), in_ = step(.004, .014, Math.min(edge, ge)); return [in_ * .6 + n * .15 + (band ? .2 : 0), mix([16, 12, 12], c, in_), .75]; },
  slab(u, v) { const b = blocks(u, v, 2, 2, .5), n = rough(u, v, 8, 31), in_ = step(.004, .02, b.d + (n - .5) * .012), crack = step(.02, .0, Math.abs(rough(u, v, 4, 40) - .5)) * (b.id > .5 ? 1 : .3); const c = mix([74, 62, 58], [128, 110, 98], b.id * .5 + n * .6); return [in_ * (.6 + b.id * .25) + n * .3 - crack * .3, mix(mix([26, 20, 20], c, in_), [30, 22, 22], crack * .7), .85]; },
  plate(u, v) { const x = u * 8, y = v * 8, a = (Math.floor(x) + Math.floor(y)) % 2, fx = x % 1 - .5, fy = y % 1 - .5, l = a ? Math.hypot((fx + fy) * .8, (fx - fy) * 2.6) : Math.hypot((fx - fy) * .8, (fx + fy) * 2.6), k = step(.5, .4, l), n = rough(u, v, 6, 51), b = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)), in_ = step(.003, .012, b); return [k * .4 + in_ * .5, mix([14, 14, 18], mix(mix([66, 70, 78], [98, 104, 112], n + k * .3), [120, 66, 36], step(.55, .7, n) * .6), in_), .5]; },
};
const cache = {};
export function surface(name) {
  if (cache[name]) return cache[name];
  const f = looks[name], H = new Float32Array(N * N), C = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), R = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, [h, c, r] = f((x + .5) / N, (y + .5) / N); H[i] = h; for (let k = 0; k < 3; k++) { C[i * 4 + k] = c[k]; R[i * 4 + k] = r * 255; } C[i * 4 + 3] = R[i * 4 + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x], l = Math.hypot(dx * 3, dy * 3, 1); B[i * 4] = 127.5 - dx * 3 / l * 127.5; B[i * 4 + 1] = 127.5 - dy * 3 / l * 127.5; B[i * 4 + 2] = 127.5 + 127.5 / l; B[i * 4 + 3] = 255; }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const m = new THREE.MeshStandardMaterial({ map: tex(C, 1), normalMap: tex(B), roughnessMap: tex(R), metalness: .05 });
  // light from the torches is worked out once per corner and stored
  m.onBeforeCompile = s => { s.uniforms.flick = flick; s.vertexShader = 'attribute vec3 bake;varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bake;'); s.fragmentShader = 'varying vec3 vB;uniform float flick;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vB*flick*(.7+.6*normal.y*.5+.15);'); };
  return cache[name] = m;
}
export const flick = { value: 1 };

/* ---------- a maze with its light ---------- */
const THEMES = [
  { floor: 'slab', roof: 'slab', walls: { 1: 'brick', 2: 'iron', 3: 'hazard' }, fog: 0x1a0a06, torch: [1, .5, .17], dim: [.06, .035, .035] },
  { floor: 'plate', roof: 'plate', walls: { 1: 'iron', 2: 'hazard', 3: 'brick' }, fog: 0x08141a, torch: [.35, .85, 1], dim: [.03, .05, .065] },
  { floor: 'slab', roof: null, walls: { 1: 'brick', 2: 'iron', 3: 'hazard' }, fog: 0x3a0f1c, torch: [1, .42, .12], dim: [.24, .09, .14] },
];
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffffa0'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const flameTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); for (const [s, col] of [[1, '#ffffff60'], [.75, '#ffffffa0'], [.45, '#fff']]) { g.save(); g.translate(32, 88); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-34, -4, -28, -40, -8, -56); g.bezierCurveTo(-10, -66, -2, -76, 3, -86); g.bezierCurveTo(4, -66, 30, -44, 24, -18); g.bezierCurveTo(22, -4, 10, 0, 0, 0); g.fill(); g.restore(); } return new THREE.CanvasTexture(c); })();
export const glow = (color, size, o = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); s.scale.setScalar(size); return s; };

export function maze(L, n) {
  const T = THEMES[n], g = L.grid, S = g.length, at = (x, y) => +(g[y]?.[x] ?? 1), group = new THREE.Group(), R = rng(n * 77 + 5), torches = [];
  const clear = (ax, ay, bx, by) => { const d = Math.hypot(bx - ax, by - ay), k = Math.ceil(d * 12); for (let i = 1; i < k; i++) if (at(Math.floor(ax + (bx - ax) * i / k), Math.floor(ay + (by - ay) * i / k))) return false; return true; };
  // torches: spread along the walls, never too close together
  const spots = []; for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) if (!at(x, y)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, y + dy)) spots.push({ x: x + .5 + dx * .43, y: y + .5 + dy * .43, dx, dy, r: R() });
  spots.sort((a, b) => a.r - b.r); for (const s of spots) if (torches.every(t => Math.hypot(t.x - s.x, t.y - s.y) > 2.7)) torches.push(s);
  const lit = (x, h, y, nx, nh, ny) => { let e = T.dim[0], f = T.dim[1], b = T.dim[2]; for (const t of torches) { const lx = t.x - t.dx * .12 - x, ly = t.y - t.dy * .12 - y, lh = .68 - h, d2 = lx * lx + ly * ly + lh * lh; if (d2 > 22) continue; const d = Math.sqrt(d2), c = (lx * nx + ly * ny + lh * nh) / d; if (c <= -.1 || !clear(x, y, x + lx, y + ly)) continue; const k = (Math.max(0, c) * .85 + .15) * 1.25 / (.35 + d2 * 1.5) * (1 - d2 / 22); e += T.torch[0] * k; f += T.torch[1] * k; b += T.torch[2] * k; } return [e, f, b]; };
  const parts = {}; const Q = 6;
  // one square made of small squares: corner o, edges a and b, facing n
  function face(mat, o, a, b, nn, uv) {
    const p = parts[mat] ||= { pos: [], nor: [], uv: [], bake: [], ix: [] }, base = p.pos.length / 3;
    for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) { const s = i / Q, t = j / Q, x = o[0] + a[0] * s + b[0] * t, h = o[1] + a[1] * s + b[1] * t, y = o[2] + a[2] * s + b[2] * t; p.pos.push(x, h, y); p.nor.push(...nn); p.uv.push(uv[0] + s, uv[1] + t);
      const cx = Math.floor(o[0] + (a[0] + b[0]) * .5 + nn[0] * .1), cy = Math.floor(o[2] + (a[2] + b[2]) * .5 + nn[2] * .1), px = Math.min(cx + .97, Math.max(cx + .03, x)), py = Math.min(cy + .97, Math.max(cy + .03, y)); const l = lit(px, h, py, nn[0], nn[1], nn[2]);
      let ao = 1; if (nn[1]) { for (const [dx, dy, e] of [[1, 0, cx + 1 - x], [-1, 0, x - cx], [0, 1, cy + 1 - y], [0, -1, y - cy]]) if (at(cx + dx, cy + dy)) ao *= .5 + .5 * Math.min(1, e * 3); } else ao = .5 + .5 * Math.min(1, h * 4); p.bake.push(l[0] * ao, l[1] * ao, l[2] * ao); }
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const k = base + j * (Q + 1) + i; p.ix.push(k, k + 1, k + Q + 2, k, k + Q + 2, k + Q + 1); }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (at(x, y)) { if (!T.roof) face(T.walls[1], [x, TALL, y + 1], [1, 0, 0], [0, 0, -1], [0, 1, 0], [x, y]); continue; }
    face(T.floor, [x, 0, y + 1], [1, 0, 0], [0, 0, -1], [0, 1, 0], [x, y]); if (T.roof) face(T.roof, [x, TALL, y], [1, 0, 0], [0, 0, 1], [0, -1, 0], [x + .5, y + .5]);
    if (at(x, y - 1)) face(T.walls[at(x, y - 1)], [x, 0, y], [1, 0, 0], [0, TALL, 0], [0, 0, 1], [x, 0]);
    if (at(x, y + 1)) face(T.walls[at(x, y + 1)], [x + 1, 0, y + 1], [-1, 0, 0], [0, TALL, 0], [0, 0, -1], [x, 0]);
    if (at(x - 1, y)) face(T.walls[at(x - 1, y)], [x, 0, y + 1], [0, 0, -1], [0, TALL, 0], [1, 0, 0], [y, 0]);
    if (at(x + 1, y)) face(T.walls[at(x + 1, y)], [x + 1, 0, y], [0, 0, 1], [0, TALL, 0], [-1, 0, 0], [y, 0]);
  }
  for (const k in parts) { const p = parts[k], G = new THREE.BufferGeometry(); for (const [a, b, c] of [['position', p.pos, 3], ['normal', p.nor, 3], ['uv', p.uv, 2], ['bake', p.bake, 3]]) G.setAttribute(a, new THREE.Float32BufferAttribute(b, c)); G.setIndex(p.ix); group.add(new THREE.Mesh(G, surface(k))); }
  // the torches themselves
  const col = new THREE.Color(...T.torch), iron = new THREE.MeshStandardMaterial({ color: 0x3a2a24, roughness: .7, emissive: col, emissiveIntensity: .06 }), cup = new THREE.CylinderGeometry(.05, .03, .06, 8), rod = new THREE.CylinderGeometry(.014, .014, .15, 6); rod.rotateX(Math.PI / 2);
  for (const t of torches) { const b = new THREE.Group(), c = new THREE.Mesh(cup, iron), r = new THREE.Mesh(rod, iron); c.position.z = .02; r.position.set(0, -.02, -.05); b.add(c, r); b.position.set(t.x - t.dx * .04, .62, t.y - t.dy * .04); b.rotation.y = Math.atan2(-t.dx, -t.dy); group.add(b); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: new THREE.Color(Math.min(1, T.torch[0] * 1.2 + .1), Math.min(1, T.torch[1] * 1.35), Math.min(1, T.torch[2] * 1.4)), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.center.set(.5, .06); f.position.set(t.x - t.dx * .07, .64, t.y - t.dy * .07); f.scale.set(.13, .2, 1); t.f = f; const w = glow(col, .8, .34); w.position.copy(f.position); w.position.y += .07; t.g = w; group.add(f, w); }
  if (!T.roof) group.add(sky());
  return { group, torches, at, clear, S, fog: T.fog, lit: (x, y) => lit(x, .4, y, 0, 1, 0), torch: T.torch };
}
function sky() { // a red evening with a big moon over far towers
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d'), R = rng(9), G = g.createLinearGradient(0, 0, 0, 512); G.addColorStop(0, '#180a26'); G.addColorStop(.5, '#6b1430'); G.addColorStop(.8, '#e0481c'); G.addColorStop(1, '#ffb04a'); g.fillStyle = G; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,235,220,${R() * .8})`; g.fillRect(R() * 2048, R() * 230, 2, 2); }
  g.fillStyle = '#ffe6bd'; g.beginPath(); g.arc(620, 200, 62, 0, 7); g.fill(); g.fillStyle = '#eec493'; for (const [x, y, r] of [[600, 185, 14], [640, 215, 18], [645, 170, 9], [598, 228, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (const [k, col] of [[1, '#7a1d2a'], [0, '#2c0b18']]) for (let x = -20; x < 2048;) { const w = 24 + R() * 70, h = 60 + R() * 110 + k * 60; g.fillStyle = col; g.fillRect(x, 512 - h, w, h); if (R() < .5) { g.beginPath(); g.moveTo(x - 4, 512 - h); g.lineTo(x + w / 2, 512 - h - w * 1.3); g.lineTo(x + w + 4, 512 - h); g.fill(); } else for (let i = 0; i < 3; i++) g.fillRect(x + i * w / 2.7, 512 - h - 10, w / 5, 12); if (!k) { g.fillStyle = '#ff9a3c'; for (let i = 0; i < 3; i++) if (R() < .6) g.fillRect(x + w * (.2 + R() * .5), 512 - h * (.3 + R() * .5), 4, 9); } x += w + R() * 40; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 46, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); m.position.set(8, 17, 8); const lid = new THREE.Mesh(new THREE.CircleGeometry(41, 32), new THREE.MeshBasicMaterial({ color: 0x180a26, side: THREE.DoubleSide, fog: false })); lid.rotation.x = Math.PI / 2; lid.position.y = 23; m.add(lid); return m;
}

/* ---------- imps ---------- */
const KINDS = [
  { skin: 0xb3371f, belly: 0xe08a4a, horn: 0xf3dcae, eye: 0xffe14a, size: 1 },
  { skin: 0x3f7d4a, belly: 0xb9c465, horn: 0x3a2a24, eye: 0xff5a2a, size: 1.08 },
  { skin: 0x6a3a9a, belly: 0xd58ac8, horn: 0xffc23c, eye: 0x7dffef, size: 1.18 },
];
export function imp(kind, light) {
  const K = KINDS[kind], l = Math.min(1.1, .22 + (light[0] + light[1] + light[2]) / 3), mat = (c, r = .62) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r }); m.emissive.set(c); m.emissiveIntensity = l * .55; return m; };
  const skin = mat(K.skin), belly = mat(K.belly), horn = mat(K.horn, .35), dark = mat(0x1c0a0a), white = mat(0xfff4dc, .3), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const ball = (m, x, y, z, a, b = a, c = a, to = body) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), m); o.position.set(x, y, z); o.scale.set(a, b, c); to.add(o); return o; };
  const limb = (m, a, b, r1, r2, to) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), 10), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); to.add(o); return o; };
  ball(skin, 0, .36, 0, .165, .175, .14); ball(belly, 0, .335, .045, .125, .135, .11); ball(skin, 0, .47, 0, .15, .1, .11);
  const head = new THREE.Group(); head.position.set(0, .6, .03); body.add(head);
  ball(skin, 0, 0, 0, .135, .115, .12, head); ball(skin, 0, -.045, .05, .11, .075, .09, head); ball(skin, 0, .0, .13, .032, .026, .03, head);
  const jaw = ball(dark, 0, -.06, .085, .075, .036, .062, head); for (const [x, s] of [[-.05, 1], [-.018, .7], [.018, .7], [.05, 1]]) { const t = new THREE.Mesh(new THREE.ConeGeometry(.012, .038 * s, 6), white); t.position.set(x, -.036 - .01 * s, .138 - Math.abs(x) * .5); t.rotation.x = Math.PI; head.add(t); const q = t.clone(); q.rotation.x = 0; q.position.y = -.082; q.position.x *= .75; head.add(q); }
  const eyeM = new THREE.MeshBasicMaterial({ color: K.eye }); for (const s of [-1, 1]) {
    const e = ball(eyeM, s * .05, .035, .1, .029, .024, .02, head); e.rotation.z = s * .35; ball(dark, s * .046, .033, .117, .009, .016, .006, head); const brow = ball(skin, s * .055, .064, .1, .044, .014, .03, head); brow.rotation.z = s * .5;
    let p = [s * .075, .08, .01]; for (let i = 0; i < 4; i++) { const q = [p[0] + s * (.04 - i * .016), p[1] + .026 + i * .014, p[2] + (i > 1 ? .014 : 0)]; limb(horn, p, q, .032 - i * .008, .025 - i * .008, head); p = q; }
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.032, .12, 8), skin); ear.position.set(s * .16, .02, -.01); ear.rotation.z = -s * 1.75; ear.scale.z = .45; head.add(ear);
  }
  const arms = [], legs = []; for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * .14, .49, 0); body.add(a); ball(skin, 0, 0, 0, .056, .056, .056, a); limb(skin, [0, 0, 0], [s * .07, -.11, .02], .042, .034, a); ball(skin, s * .07, -.11, .02, .036, .036, .036, a); limb(skin, [s * .07, -.11, .02], [s * .06, -.2, .1], .034, .03, a); ball(skin, s * .06, -.205, .11, .044, .036, .044, a); for (const k of [-1, 0, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.0125, .062, 6), horn); c.position.set(s * .06 + k * .024, -.215, .16); c.rotation.x = Math.PI / 2 + .25; a.add(c); } arms.push(a);
    const q = new THREE.Group(); q.position.set(s * .075, .25, 0); g.add(q); limb(skin, [0, .02, 0], [s * .025, -.1, .035], .062, .04, q); limb(skin, [s * .025, -.1, .035], [s * .025, -.2, -.015], .04, .026, q); const f = ball(dark, s * .025, -.225, .015, .042, .028, .06, q); f.position.y = -.222; legs.push(q);
  }
  let p = [0, .28, -.11]; for (let i = 0; i < 6; i++) { const q = [Math.sin(i * .9) * .025, p[1] + (i < 2 ? -.04 : .045), p[2] - .045]; limb(skin, p, q, .026 - i * .003, .023 - i * .003, body); p = q; } const tip = new THREE.Mesh(new THREE.ConeGeometry(.032, .07, 4), skin); tip.position.set(p[0], p[1] + .03, p[2]); body.add(tip);
  g.scale.setScalar(K.size); const shade = new THREE.Mesh(new THREE.CircleGeometry(.2, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .5, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = .012; g.add(shade);
  const mats = [skin, belly, horn, dark, white]; return { g, body, head, arms, legs, jaw, flash(k) { for (const m of mats) m.emissiveIntensity = l * .55 + k * 1.6; }, color: K.skin };
}

/* ---------- things to pick up, and the gate ---------- */
export function flask() { const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: 0xff2030, roughness: .12, emissive: 0xc00818, emissiveIntensity: .9 }), pts = [[0, 0], [.07, .005], [.1, .05], [.095, .1], [.05, .15], [.032, .17], [.032, .21], [.042, .215]].map(p => new THREE.Vector2(...p)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), glass)); const cork = new THREE.Mesh(new THREE.CylinderGeometry(.034, .028, .05, 10), new THREE.MeshStandardMaterial({ color: 0xc08a4a, emissive: 0x4a2c12 })); cork.position.y = .235; g.add(cork); const w = glow(0xff3040, .55, .5); w.position.y = .1; g.add(w); return g; }
export function shellBox() { const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xd8321a, roughness: .5, emissive: 0x7a1608 }), brass = new THREE.MeshStandardMaterial({ color: 0xffc552, metalness: .4, roughness: .3, emissive: 0x7a4c10 }); for (let i = 0; i < 5; i++) { const x = (i % 3 - 1) * .062 + (i > 2 ? .031 : 0), z = i > 2 ? .055 : 0, a = new THREE.Mesh(new THREE.CylinderGeometry(.027, .027, .12, 12), red), b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .045, 12), brass); a.position.set(x, .095, z); b.position.set(x, .022, z); g.add(a, b); } const w = glow(0xffa030, .5, .42); w.position.y = .08; g.add(w); return g; }
export function gate() { const g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0x5a4a5a, roughness: .7, emissive: 0x2a1a3a }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(.17, .1, .13), stone); b.position.set(Math.sin(a) * .39, .5 + Math.cos(a) * .39, 0); b.rotation.z = -a; g.add(b); } const u = { t: { value: 0 } }, m = new THREE.Mesh(new THREE.CircleGeometry(.36, 40), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'varying vec2 p;void main(){p=position.xy/.36;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t;void main(){float r=length(p),a=atan(p.y,p.x);float s=sin(a*3.+log(r+.05)*6.+t*3.),q=sin(a*5.-log(r+.05)*9.+t*2.);vec3 c=mix(vec3(.12,.02,.4),vec3(.2,.95,1.),smoothstep(-.4,1.,s*.7+q*.4));c+=vec3(1.)*pow(1.-r,3.);gl_FragColor=vec4(c,1.);}' })); m.position.y = .5; g.add(m); const w = glow(0x59c8ff, 1.7, .5); w.position.y = .5; g.add(w); g.userData.u = u; return g; }

/* ---------- the gun ---------- */
export function shotgun() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x59606a, metalness: .65, roughness: .32 }), dark = new THREE.MeshStandardMaterial({ color: 0x2c2f36, metalness: .5, roughness: .5 }), wood = new THREE.MeshStandardMaterial({ color: 0x9a4f22, roughness: .5 }), glove = new THREE.MeshStandardMaterial({ color: 0x7d5a2e, roughness: .85 }), cuff = new THREE.MeshStandardMaterial({ color: 0x3f5a2c, roughness: .9 });
  const add = (geo, m, x, y, z, to = g, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); to.add(o); return o; }, H = Math.PI / 2;
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.034, .036, .95, 20), steel, s * .036, .02, -.62, g, H); add(new THREE.TorusGeometry(.034, .009, 8, 20), dark, s * .036, .02, -1.095); add(new THREE.CircleGeometry(.03, 16), new THREE.MeshBasicMaterial({ color: 0 }), s * .036, .02, -1.09, g, 0, Math.PI); }
  add(new THREE.BoxGeometry(.018, .016, .9), dark, 0, .053, -.6); add(new THREE.SphereGeometry(.011, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc552 }), 0, .068, -1.06); add(new THREE.BoxGeometry(.13, .12, .26), steel, 0, 0, -.05); add(new THREE.BoxGeometry(.134, .02, .2), dark, 0, .035, -.05); for (const z of [-.13, .03]) for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.014, .014, .01, 10), dark, s * .067, -.015, z, g, 0, 0, H);
  const pump = new THREE.Group(); g.add(pump); add(new THREE.CapsuleGeometry(.056, .24, 6, 16), wood, 0, -.035, -.56, pump, H); for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(.0565, .006, 6, 18), dark, 0, -.035, -.67 + i * .044, pump);
  // left hand on the pump
  add(new THREE.SphereGeometry(.07, 16, 12), glove, -.052, -.085, -.55, pump).scale.set(1, .8, 1.35); for (let i = 0; i < 4; i++) { add(new THREE.CapsuleGeometry(.021, .07, 5, 10), glove, .045, -.055, -.63 + i * .046, pump, 0, 0, .55); add(new THREE.SphereGeometry(.022, 10, 8), glove, .062, -.018, -.63 + i * .046, pump); } add(new THREE.CapsuleGeometry(.024, .07, 5, 10), glove, -.075, -.03, -.56, pump, .9); add(new THREE.CylinderGeometry(.055, .085, .5, 16), cuff, -.17, -.27, -.35, pump, .75, 0, -.55);
  // stock and right hand
  add(new THREE.CapsuleGeometry(.05, .2, 6, 14), wood, 0, -.06, .16, g, H - .4).scale.x = .8; add(new THREE.SphereGeometry(.075, 16, 12), glove, .02, -.08, .1).scale.set(1, .95, 1.1); add(new THREE.CylinderGeometry(.06, .09, .5, 16), cuff, .1, -.24, .34, g, -.9, 0, .35);
  const flash = new THREE.Group(); flash.position.set(0, .02, -1.2); const a = glow(0xffd070, .75), b = glow(0xff7a1a, 1.4, .8); flash.add(b, a); flash.visible = false; g.add(flash);
  return { g, pump, flash };
}
