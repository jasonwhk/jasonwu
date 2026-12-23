/* The seaside park: everything that is drawn in 3D. The game tells it which track to show and where the car is. */
import * as T from 'three';
import { LEAD } from './track.js';

/* One time of day per chapter. */
const LIGHT = [
  { top: '#4db8e8', low: '#fbe6c4', sun: '#fff0cf', power: 2.5, fill: '#bfe3ff', ground: '#f0cf9a', amb: 1.5, sea: '#1fa7b5', deep: '#0f7f9e', at: [-60, 70, 60] },
  { top: '#2b9be6', low: '#cdeffb', sun: '#ffffff', power: 2.8, fill: '#cfeaff', ground: '#ecd3a4', amb: 1.5, sea: '#18b3bd', deep: '#0a86b0', at: [-25, 95, 45] },
  { top: '#5aa6d8', low: '#ffd79a', sun: '#ffdf9e', power: 2.7, fill: '#ffe2c0', ground: '#e8b878', amb: 1.25, sea: '#2a9aa8', deep: '#1a6f93', at: [70, 55, 60] },
  { top: '#5a4a9c', low: '#ff9a62', sun: '#ffb070', power: 2.6, fill: '#c7a0d8', ground: '#c98a6a', amb: 1.25, sea: '#b8688a', deep: '#5a4790', at: [85, 32, 50] },
  { top: '#2a2562', low: '#d0608a', sun: '#ff9fa0', power: 1.7, fill: '#8f82d8', ground: '#7a5a80', amb: 1.35, sea: '#6a4a90', deep: '#2f2a6a', at: [90, 26, 40], lamps: .75 },
  { top: '#0b1030', low: '#2c3f7e', sun: '#a9bdff', power: 1.1, fill: '#5a6cc0', ground: '#2c3058', amb: 1.25, sea: '#1c3468', deep: '#0c1a40', at: [-50, 80, 55], lamps: 1, stars: 1 },
];
export const COLOUR = { height: '#2f86e0', motion: '#ffc21f', heat: '#ee3d3d', rail: '#7038c4' };

export function World(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 2600);
  scene.fog = new T.Fog('#fff', 260, 1100);
  const sun = new T.DirectionalLight('#fff', 2.5), amb = new T.HemisphereLight('#fff', '#fff', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12;
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 62, bottom: -45, near: 1, far: 260 });
  scene.add(sun, sun.target, amb);

  let seed = 7; const rnd = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  const mat = (color, more) => new T.MeshLambertMaterial({ color, ...more });
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n);
  const M = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), K = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  const many = (g, m, list, cast = true) => { // list of [x, y, z, scale, turn, colour]
    const o = new T.InstancedMesh(g, m, list.length); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false;
    list.forEach((p, i) => { const s = p[3] ?? 1; M.compose(V.set(p[0], p[1], p[2]), Q.setFromAxisAngle(UP, p[4] || 0), Array.isArray(s) ? K.set(...s) : K.set(s, s, s)); o.setMatrixAt(i, M); if (p[5]) o.setColorAt(i, new T.Color(p[5])); });
    return o;
  };
  const stripes = (a, b, n) => { const c = document.createElement('canvas'); c.width = n * 2; c.height = 1; const g = c.getContext('2d'); for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i, 0, 1, 1); } const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; return t; };

  /* ---------- Sky and sea ---------- */
  const sky = new T.Mesh(new T.SphereGeometry(2000, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() }, sunC: { value: new T.Color() }, dir: { value: new T.Vector3() }, stars: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low, sunC, dir; uniform float stars;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){ vec3 n = normalize(d); float y = max(n.y, 0.);
        vec3 c = mix(low, top, pow(smoothstep(0., .55, y), .75));
        float s = dot(n, dir); c = mix(c, sunC, smoothstep(.9975, .9982, s)); c += sunC * .28 * pow(max(s, 0.), 60.);
        if (stars > 0.) { vec2 g = vec2(atan(n.x, -n.z) * 90., n.y * 100.), f = fract(g) - .5, i = floor(g); float r = h(i);
          c += stars * step(.93, r) * smoothstep(.16, .0, length(f - (r - .965) * 9.)) * smoothstep(.03, .2, y); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -2; scene.add(sky);
  const sea = new T.Mesh(new T.PlaneGeometry(4000, 2000), new T.ShaderMaterial({
    uniforms: { near: { value: new T.Color() }, deep: { value: new T.Color() }, low: { value: new T.Color() }, glint: { value: new T.Color() }, t: { value: 0 }, eye: { value: new T.Vector3() }, sx: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 near, deep, low, glint, eye; uniform float t, sx;
      void main(){ float shore = -w.z - 34., far = length(w - eye);
        vec3 c = mix(near, deep, smoothstep(0., 170., shore));
        float a = sin(w.x * .21 + t * .8 + sin(w.z * .13) * 2.) + sin(w.x * .37 - t * .6 + w.z * .31) + sin(w.z * .9 + t * 1.1 + sin(w.x * .09) * 3.);
        c = mix(c, glint, smoothstep(2.05, 2.25, a) * .55 * exp(-far * .0022));
        float path = exp(-abs(w.x - eye.x - sx * (eye.z - w.z)) * .025);
        c = mix(c, glint, path * smoothstep(.9, 1.6, a) * .5);
        float foam = shore - 2.2 - 1.3 * sin(w.x * .12 + t * .5) - .8 * sin(w.x * .31 - t * .7);
        c = mix(c, vec3(1.), smoothstep(1.3, .2, abs(foam)) * .85); c = mix(vec3(1.), c, .25 + .75 * smoothstep(-1.5, .6, foam));
        c = mix(c, low, smoothstep(260., 1300., far) * .85);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(100, -.6, -1030); scene.add(sea);

  /* ---------- Beach, boardwalk and park ---------- */
  const X0 = -170, X1 = 460, park = new T.Group(); scene.add(park);
  const sand = mesh(new T.PlaneGeometry(1400, 260), mat('#f3d79f'), 140, -.05, 94, false); sand.rotation.x = -Math.PI / 2; park.add(sand);
  const slope = mesh(new T.PlaneGeometry(1400, 14), mat('#dfbb80'), 140, -.45, -39, false); slope.rotation.x = -Math.PI / 2 - .06; park.add(slope);
  { // boardwalk in front of the track
    const planks = [], posts = [];
    for (let x = X0; x < X1; x += 1.5) planks.push([x, .28, 17, [1.34, .22, 9], 0, ['#c98b58', '#bd7f4e', '#d39a66'][Math.floor(rnd(0, 3))]]);
    for (let x = X0; x < X1; x += 6) posts.push([x, 1, 12.8, [.22, 1.6, .22]], [x, 1, 21.2, [.22, 1.6, .22]]);
    park.add(many(box(1, 1, 1), mat('#fff'), planks, false), many(box(1, 1, 1), mat('#fff8ea'), posts));
    for (const z of [12.8, 21.2]) park.add(mesh(box(X1 - X0, .14, .16), mat('#fff8ea'), (X0 + X1) / 2, 1.8, z));
  }
  const SUNNY = ['#ff5a4e', '#ffc21f', '#2fb8a6', '#ff8fb0', '#fff4dc', '#3f7fe0'];
  const pick = a => a[Math.floor(rnd(0, a.length))];
  { // people, umbrellas, towels
    const bodies = [], heads = [], poles = [], tops = [], towels = [];
    for (let i = 0; i < 95; i++) { const x = rnd(-60, 330), z = rnd(13.8, 20.2), h = rnd(.8, 1.1); bodies.push([x, .4 + .75 * h, z, h, 0, pick(SUNNY)]); heads.push([x, .4 + 1.72 * h, z, h, 0, pick(['#f3c49a', '#b97b4f', '#7a4a2e', '#e9ae7e'])]); }
    for (let i = 0; i < 110; i++) {
      const front = i % 3, x = rnd(X0, X1), z = front ? rnd(27, 74) : rnd(-31, -13), s = rnd(.9, 1.25), r = rnd(0, 6);
      poles.push([x, 1.3 * s, z, s]); tops.push([x, 2.7 * s, z, s, r, pick(SUNNY)]); towels.push([x + 2, .02, z + .8, [1.1, .06, 2.1], r, pick(SUNNY)]);
    }
    const people = [many(cyl(.16, .46, 1.5, 8), mat('#fff'), bodies), many(new T.SphereGeometry(.34, 10, 8), mat('#fff'), heads)];
    park.add(...people, many(cyl(.07, .07, 2.7, 6), mat('#fff8ea'), poles), many(new T.ConeGeometry(2, .95, 8), mat('#fff', { flatShading: true }), tops), many(box(1, 1, 1), mat('#fff'), towels, false));
  }
  const tentMap = stripes('#ff5a4e', '#fff4dc', 9), tentMap2 = stripes('#2fb8a6', '#fff4dc', 9);
  const lampMat = new T.MeshBasicMaterial({ color: '#fff' }); // all light bulbs of the park
  const bulbs = [];
  for (const [x, z, s, m] of [[-34, -24, 1, tentMap], [22, -27, .8, tentMap2], [96, -25, 1.1, tentMap], [168, -27, .85, tentMap2], [232, -24, 1, tentMap], [300, -26, 1, tentMap2]]) {
    const g = new T.Group(), wall = mat('#fff', { map: m }); g.position.set(x, 0, z); g.scale.setScalar(s);
    g.add(mesh(cyl(6, 6, 4.4, 27), wall, 0, 2.2), mesh(new T.ConeGeometry(7, 5, 27), wall, 0, 6.9), mesh(cyl(.08, .08, 2.4, 6), mat('#fff8ea'), 0, 10.2), mesh(box(1.5, .8, .06), mat('#ffc21f'), .8, 10.9));
    for (let i = 0; i < 18; i++) bulbs.push([x + Math.cos(i / 18 * 6.283) * 7 * s, 4.4 * s, z + Math.sin(i / 18 * 6.283) * 7 * s, .2]);
    park.add(g);
  }
  // the big wheels, on piers over the water
  const wheels = [];
  for (const [x, z, R] of [[58, -78, 25], [262, -84, 28], [-120, -90, 26]]) {
    const pier = mesh(box(64, 1, 22), mat('#c98b58'), x, 1.2, z), g = new T.Group(); park.add(pier);
    const legs = []; for (let i = -30; i <= 30; i += 6) for (const d of [-9, 9]) legs.push([x + i, -.6, z + d, [.7, 3.6, .7]]); park.add(many(box(1, 1, 1), mat('#8a5a38'), legs, false));
    g.position.set(x, R + 5, z); const white = mat('#fff8ea');
    for (const d of [-1.4, 1.4]) { const r = mesh(new T.TorusGeometry(R, .28, 6, 48), white, 0, 0, d); g.add(r, mesh(new T.TorusGeometry(R * .55, .16, 6, 36), white, 0, 0, d)); }
    const cabins = [];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, sp = mesh(box(R * 2, .2, .2), white, 0, 0, 0); sp.rotation.z = a; if (i < 7) g.add(sp);
      const c = new T.Group(); c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); c.add(mesh(cyl(1.5, 1.2, 1.9, 8), mat(SUNNY[i % 6]), 0, -2.1), mesh(new T.ConeGeometry(1.8, 1.1, 8), white, 0, -.6)); g.add(c); cabins.push(c);
      for (let j = 0; j < 4; j++) { const b = mesh(new T.SphereGeometry(.34, 6, 5), lampMat, Math.cos(a + j * .112) * R, Math.sin(a + j * .112) * R, 1.8, false); g.add(b); }
    }
    for (const d of [-3, 3]) for (const e of [-1, 1]) { const l = mesh(cyl(.4, .55, R + 7, 8), mat(COLOUR.rail), x + e * R * .22, (R + 5) / 2, z + d); l.rotation.z = e * .43; park.add(l); }
    park.add(g); wheels.push({ g, cabins });
  }
  { // lighthouse, islands, boats
    const rock = mat('#8fae8a', { flatShading: true });
    for (const [x, z, s] of [[-330, -620, 90], [-190, -760, 130], [420, -700, 120], [610, -640, 95], [150, -900, 100]]) { const r = mesh(new T.IcosahedronGeometry(1, 1), rock, x, -s * .12, z, false); r.scale.set(s * 1.7, s * .42, s * .6); park.add(r); }
    const lh = new T.Group(); lh.position.set(168, 0, -210); lh.scale.setScalar(1.5);
    const isle = mesh(new T.IcosahedronGeometry(1, 1), mat('#a89a86', { flatShading: true }), 0, -1, 0, false); isle.scale.set(20, 5, 10);
    lh.add(isle, ...[0, 1, 2, 3, 4].map(i => mesh(cyl(2.6 - i * .28, 2.88 - i * .28, 5, 16), mat(i % 2 ? '#fff8ea' : '#ff5a4e'), 0, 5.5 + i * 5, 0)), mesh(cyl(1.3, 1.3, 2.6, 12), lampMat, 0, 29.4), mesh(new T.ConeGeometry(2, 2, 12), mat('#ff5a4e'), 0, 31.6)); park.add(lh);
  }
  const boats = Array.from({ length: 9 }, (_, i) => {
    const g = new T.Group(), s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0, 8), new T.Vector2(4.4, 0)]), s2 = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0, 6), new T.Vector2(-2.7, 0)]);
    const sail = mat(i % 3 ? '#fff8ea' : '#ffc21f', { side: T.DoubleSide }), hull = mesh(box(6, 1.1, 1.8), mat(pick(SUNNY)), .4, .1, 0, false);
    g.add(hull); for (const [q, x] of [[s, .3], [s2, -.1]]) { const m = mesh(new T.ShapeGeometry(q), sail, x, 1.1, 0, false); g.add(m); }
    g.position.set(rnd(-160, 420), 0, rnd(-330, -120)); g.scale.setScalar(rnd(1, 1.6)); park.add(g); return g;
  });
  const cloudMat = new T.MeshLambertMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .35, fog: false });
  { const puffs = []; for (let i = 0; i < 17; i++) { const x = rnd(-560, 800), y = rnd(120, 330), z = rnd(-820, -620), s = rnd(14, 26); for (let j = 0; j < 6; j++) puffs.push([x + (j - 2.5) * s * .85, y + rnd(-.1, .25) * s, z + rnd(-8, 8), [s * rnd(.7, 1.15), s * rnd(.45, .75), s * .7]]); } const c = many(new T.SphereGeometry(1, 14, 10), cloudMat, puffs, false); c.receiveShadow = false; park.add(c); }
  { // lamp posts with strings of bulbs along the boardwalk
    const posts = [];
    for (let x = X0; x < X1; x += 18) { posts.push([x, 3, 12.8, [1, 1, 1]]); for (let j = 0; j < 12; j++) { const t = j / 12; bulbs.push([x + t * 18, 5.9 - 4 * t * (1 - t) * 1.5, 12.8, j ? .13 : .32]); } }
    park.add(many(cyl(.1, .14, 6, 6), mat('#fff8ea'), posts), many(new T.SphereGeometry(1, 6, 5), lampMat, bulbs, false));
  }

  /* ---------- The track, rebuilt whenever the player moves it ---------- */
  const RINGS = 1500, SIDES = 6, TUBES = [[-.62, 0, .15], [.62, 0, .15], [0, -.62, .3]];
  const railGeo = new T.BufferGeometry(), vCount = RINGS * SIDES * TUBES.length, pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), idx = new Uint32Array((RINGS - 1) * SIDES * TUBES.length * 6);
  { let k = 0; for (let r = 0; r < RINGS - 1; r++) for (let t = 0; t < TUBES.length; t++) for (let j = 0; j < SIDES; j++) { const a = (r * TUBES.length + t) * SIDES, b = a + TUBES.length * SIDES, n = (j + 1) % SIDES; idx.set([a + j, a + n, b + j, b + j, a + n, b + n], k); k += 6; } }
  railGeo.setAttribute('position', new T.BufferAttribute(pos, 3)); railGeo.setAttribute('normal', new T.BufferAttribute(nor, 3)); railGeo.setIndex(new T.BufferAttribute(idx, 1));
  const rails = new T.Mesh(railGeo, mat(COLOUR.rail)); rails.castShadow = rails.receiveShadow = true; rails.frustumCulled = false; scene.add(rails);
  const pool = (g, m, n, cast = true) => { const o = new T.InstancedMesh(g, m, n); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; };
  const timber = pool(box(1, 1, 1), mat('#fffaf0'), 7000), ties = pool(box(.26, .16, 1.7), mat('#fff1d6'), 900), steel = pool(cyl(1, 1, 1, 10), mat('#ff8fb0'), 40);
  const trackBulbs = pool(new T.SphereGeometry(1, 6, 5), lampMat, 900, false);
  const A = new T.Vector3(), B = new T.Vector3(), Xa = new T.Vector3(), Ya = new T.Vector3(), Za = new T.Vector3();
  function beam(o, ax, ay, az, bx, by, bz, w, round) { // a bar from a to b
    if (o.count >= o.instanceMatrix.count) return;
    A.set(ax, ay, az); B.set(bx, by, bz); Ya.subVectors(B, A); const len = Ya.length(); Ya.divideScalar(len || 1);
    Xa.set(0, 0, 1); if (Math.abs(Ya.z) > .9) Xa.set(1, 0, 0); Xa.cross(Ya).normalize(); Za.crossVectors(Xa, Ya);
    M.makeBasis(Xa.multiplyScalar(w), Ya.multiplyScalar(len), Za.multiplyScalar(w)); M.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); o.setMatrixAt(o.count++, M);
  }
  const basis = (p, dz = 0) => { Xa.set(Math.cos(p.f), Math.sin(p.f), dz).normalize(); Ya.set(-Math.sin(p.f), Math.cos(p.f), 0); Za.crossVectors(Xa, Ya).normalize(); };

  let track, level;
  function setTrack(tr, L) {
    track = tr; level = L; const S = tr.S, step = Math.max(2, Math.ceil(S.length / (RINGS - 2)));
    let r = 0, k = 0;
    for (let i = 0; ; i += step) {
      const last = i >= S.length - 1, p = S[Math.min(i, S.length - 1)], q = S[Math.min(i + 1, S.length - 1)], o = S[Math.max(0, Math.min(i, S.length - 1) - 1)];
      basis(p, (q.z - o.z) / ((q.s - o.s) || 1));
      for (const [side, up, rad] of TUBES) for (let j = 0; j < SIDES; j++) {
        const a = j / SIDES * 6.2832, c = Math.cos(a), s = Math.sin(a);
        const nx = Za.x * c + Ya.x * s, ny = Za.y * c + Ya.y * s, nz = Za.z * c + Ya.z * s;
        pos[k] = p.x + Za.x * side + Ya.x * up + nx * rad; pos[k + 1] = p.y + Za.y * side + Ya.y * up + ny * rad; pos[k + 2] = p.z + Za.z * side + Ya.z * up + nz * rad;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; k += 3;
      }
      r++; if (last || r >= RINGS) break;
    }
    railGeo.setDrawRange(0, (r - 1) * SIDES * TUBES.length * 6); railGeo.attributes.position.needsUpdate = railGeo.attributes.normal.needsUpdate = true;
    for (const o of [timber, ties, steel, trackBulbs]) o.count = 0;
    let next = 0, nb = 0; const foot = new Map(), GRID = 4;
    for (let i = 1; i < S.length - 1; i++) {
      const p = S[i], o = S[i - 1];
      if (p.s >= next && ties.count < 900) { next += 1; basis(p, (S[i + 1].z - o.z) / (S[i + 1].s - o.s)); M.makeBasis(Xa, Ya, Za); M.setPosition(p.x - Ya.x * .2, p.y - Ya.y * .2, p.z); ties.setMatrixAt(ties.count++, M); }
      if (p.s >= nb && trackBulbs.count < 899) { nb += 1.8; basis(p); for (const d of [1, -1]) { M.makeScale(.16, .16, .16); M.setPosition(p.x + Ya.x * -.35, p.y - Ya.y * .35, p.z + d * 1.05); trackBulbs.setMatrixAt(trackBulbs.count++, M); } }
      if (p.l < 0) { const g = Math.floor(p.x / GRID); if (g !== Math.floor(o.x / GRID) && o.l < 0 && p.x > o.x) foot.set(g, { x: g * GRID, y: p.y - .9, z: p.z }); }
    }
    const out = (h, y) => 1 + (h - y) * .1; // legs spread towards the ground
    for (const [g, a] of foot) {
      const n = foot.get(g + 1), b = n && Math.abs(n.z - a.z) < .1 ? n : null;
      for (const d of [1, -1]) beam(timber, a.x, a.y, a.z + d, a.x, 0, a.z + d * out(a.y, 0), .26);
      beam(timber, a.x, a.y, a.z - 1.1, a.x, a.y, a.z + 1.1, .24);
      for (let y = 0; y < a.y - .5; y += GRID) {
        const wide = out(a.y, y), top = Math.min(y + GRID, a.y), w2 = out(a.y, top);
        if (y) beam(timber, a.x, y, a.z - wide, a.x, y, a.z + wide, .17);
        if (a.y > 3) beam(timber, a.x, y, a.z - wide, a.x, top, a.z + w2, .12);
        if (!b) continue;
        for (const d of [1, -1]) {
          const w = out(b.y, y);
          if (y && y < b.y - .3) beam(timber, a.x, y, a.z + d * wide, b.x, y, b.z + d * w, .17);
          const [lo, hi] = g % 2 ? [b, a] : [a, b];
          if (y < lo.y - .5) { const t = Math.min(y + GRID, hi.y); beam(timber, lo.x, y, lo.z + d * out(lo.y, y), hi.x, t, hi.z + d * out(hi.y, t), .12); }
        }
      }
      if (b) for (const d of [1, -1]) beam(timber, a.x, a.y - .1, a.z + d, b.x, b.y - .1, b.z + d, .3);
    }
    level.n.forEach((n, i) => { // loops hang between steel columns
      if (!n.loop) return;
      const a = tr.at[i], ln = S[a].l; let e = a; while (S[e] && S[e].l === ln) e++;
      const by = f => { for (let j = a; j < e; j++) if (S[j].f >= f * 2 * Math.PI) return S[j]; return S[e - 1]; };
      const T0 = by(.5), h = T0.y; const c = (p, x, z, w) => { beam(steel, p.x, p.y + (p === T0 ? .7 : 0), p.z + Math.sign(z - p.z) * 1.05, x, 0, z, w); };
      c(T0, T0.x, T0.z - 3.5 - h * .16, .32);
      const R = by(.3), Lf = by(.7); c(R, R.x + 2.5, R.z - 5, .26); c(R, R.x + 2.5, R.z + 5, .26); c(Lf, Lf.x - 2.5, Lf.z + 5, .26); c(Lf, Lf.x - 2.5, Lf.z - 5, .26);
      for (const q of [by(.03), by(.1), by(.9), by(.97)]) if (q.y > 1) beam(steel, q.x, q.y - .8, q.z, q.x, 0, q.z, .24);
    });
    for (const o of [timber, ties, steel, trackBulbs]) o.instanceMatrix.needsUpdate = true;
    place();
  }

  /* ---------- Energy line and the coloured curtain ---------- */
  const line = pool(box(1.7, .3, .3), new T.MeshBasicMaterial({ color: '#2c1a4d', fog: false }), 260, false), sunk = pool(box(1, .26, .26), new T.MeshBasicMaterial({ color: COLOUR.heat, fog: false }), 500, false);
  line.receiveShadow = sunk.receiveShadow = false;
  function setLine(E) { // where the car could climb without friction
    line.count = 0; const end = track.S[track.S.length - 1].x;
    for (let x = -LEAD + 1; x < end; x += 2.9) { M.makeTranslation(x, E, 0); line.setMatrixAt(line.count++, M); } line.instanceMatrix.needsUpdate = true;
  }
  const CUR = 1400, curtain = ['height', 'motion', 'heat'].map(k => {
    const g = new T.BufferGeometry(), a = new Float32Array(CUR * 6), ix = []; for (let i = 0; i < CUR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: COLOUR[k], transparent: true, opacity: k === 'height' ? .4 : .5, side: T.DoubleSide, depthWrite: false, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; scene.add(m); return m;
  });
  let cuts = [];
  function setRide(R) { // one strip of the curtain for every half metre the car gets ahead
    cuts = []; sunk.count = 0; let far = -99, n = 0, was = -1, dash = 0; const [h, m, w] = curtain.map(c => c.geometry.attributes.position.array);
    if (R) R.frames.forEach((f, i) => {
      if (f.air || f.s < far + .45 || n >= CUR - 2) return; far = f.s;
      const put = (a, y0, y1, gap) => { a.set([f.x, y0, f.z, f.x, gap ? y0 : y1, f.z], n * 6); };
      if (f.l !== was || f.l >= 0) { if (n) for (const a of [h, m, w]) { const [x, y, z] = [a[n * 6 - 6], a[n * 6 - 5], a[n * 6 - 4]]; a.set([x, y, z, x, y, z], n * 6); } if (n) { cuts.push([i, n]); n++; } if (f.l >= 0) { was = f.l; if (n) return; } for (const a of [h, m, w]) a.set([f.x, 0, f.z, f.x, 0, f.z], n * 6); n++; was = f.l; }
      const top = R.E - f.heat; put(h, 0, f.y); put(m, f.y, Math.max(f.y, top)); put(w, Math.max(f.y, top), Math.max(f.y, R.E)); cuts.push([i, n]); n++;
      if (f.heat > .3 && !f.brake && f.s > dash) { dash = f.s + 1.6; M.makeTranslation(f.x, top, f.z); sunk.setMatrixAt(sunk.count++, M); }
    });
    for (const c of curtain) { c.geometry.attributes.position.needsUpdate = true; c.visible = !!R; c.geometry.setDrawRange(0, 0); }
    sunk.instanceMatrix.needsUpdate = true; sunk.visible = false;
  }
  function reveal(frame) { let n = 0; for (const c of cuts) { if (c[0] > frame) break; n = c[1]; } for (const c of curtain) c.geometry.setDrawRange(0, n * 6); }

  /* ---------- Signs, balloons, stations ---------- */
  const extras = new T.Group(); scene.add(extras); let balloons = [], signs = [], flags = [];
  function sign(big, small, colour = '#2c1a4d') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d');
    g.fillStyle = colour; g.beginPath(); g.roundRect(4, 4, 504, 292, 60); g.fill(); g.lineWidth = 16; g.strokeStyle = '#ffc21f'; g.beginPath(); g.roundRect(22, 22, 468, 256, 44); g.stroke();
    g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.font = '122px Bungee, sans-serif'; const w = g.measureText(big).width; if (w > 420) g.font = `${122 * 420 / w}px Bungee, sans-serif`; g.fillText(big, 256, 168); g.font = '700 66px Gabarito, sans-serif'; g.fillText(small, 256, 242);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const o = new T.Group(); o.add(mesh(new T.PlaneGeometry(8.2, 4.8), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, fog: false }), 0, 7.4, 0, false));
    for (const d of [-1.7, 1.7]) o.add(mesh(cyl(.13, .13, 6, 6), mat('#fff8ea'), 0, 2.4, d)); o.add(mesh(box(.26, .26, 3.7), mat('#fff8ea'), 0, 5.2, 0)); return o;
  }
  const roofMap = stripes('#ff5a4e', '#fff4dc', 7);
  function station(end) {
    const g = new T.Group(), w = 9; g.userData.end = end;
    g.add(mesh(box(w + 3, .3, 2.2), mat('#c98b58'), 0, -.2, -2.4));
    if (end) { g.add(mesh(box(w + 3, .3, 2.2), mat('#c98b58'), 0, -.2, 2.4)); for (const x of [-w / 2, w / 2]) for (const d of [-3, 3]) g.add(mesh(cyl(.13, .13, 5, 6), mat('#fff8ea'), x, 2.4, d));
      const s = new T.Shape([new T.Vector2(-3.9, 0), new T.Vector2(0, 2.2), new T.Vector2(3.9, 0)]), e = new T.ExtrudeGeometry(s, { depth: w + 2, bevelEnabled: false }), roof = mesh(e, [mat('#fff4dc'), mat('#fff', { map: roofMap })], -(w + 2) / 2, 4.8, 0); roof.rotation.y = Math.PI / 2; roofMap.wrapS = T.RepeatWrapping;
      const uv = e.attributes.uv, ps = e.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getZ(i) / (w + 2), 0); g.add(roof); }
    const pole = mesh(cyl(.09, .09, 6, 6), mat('#fff8ea'), end ? 0 : -3, end ? 9 : 4, end ? 0 : -2.6), flag = mesh(new T.PlaneGeometry(3, 1.7, 8, 1), mat(end ? '#2fb8a6' : '#ffc21f', { side: T.DoubleSide }), pole.position.x + 1.5, end ? 11.1 : 6.1, pole.position.z, false); g.add(pole, flag); flags.push(flag); return g;
  }
  function setLevel(L, theme) {
    extras.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { if (m?.map && m.map !== roofMap) m.map.dispose(); m?.dispose(); } }); extras.clear(); balloons = []; signs = []; flags = []; level = L;
    (L.balloons || []).forEach((b, i) => {
      const g = new T.Group(), m = mat(SUNNY[[0, 1, 5][i % 3]], { emissive: SUNNY[[0, 1, 5][i % 3]], emissiveIntensity: .25 }), ball = mesh(new T.SphereGeometry(1.25, 18, 14), m); ball.scale.y = 1.15;
      g.add(ball, mesh(new T.ConeGeometry(.28, .4, 8), m, 0, -1.5), mesh(cyl(.035, .035, 2.6, 4), mat('#fff8ea'), 0, -2.9), mesh(new T.SphereGeometry(.26, 8, 6), new T.MeshBasicMaterial({ color: '#fff' }), -.45, .55, 1.02, false)); g.position.set(b[0], b[1], 0); extras.add(g); balloons.push(g);
    });
    (L.gates || []).forEach((q, i) => { const o = sign(q.lo && q.hi ? `${q.lo}\u2013${q.hi}` : q.lo ? `${q.lo}+` : `\u2264 ${q.hi}`, 'km/h'); o.userData.gate = i; extras.add(o); signs.push(o); });
    if (L.float) { const o = sign('Float', 'on this hill', '#1d6fae'); o.userData.node = L.float.n; extras.add(o); signs.push(o); }
    extras.add(...(signs.stations = [station(0), station(1)]));
    const l = LIGHT[theme], set = (u, c) => u.value.set(c), S = sky.material.uniforms, W = sea.material.uniforms, dir = new T.Vector3(...l.at).normalize();
    set(S.top, l.top); set(S.low, l.low); set(S.sunC, l.sun); S.stars.value = l.stars || 0; S.dir.value.set(theme < 2 ? -.12 : .16, theme === 5 ? .3 : theme > 2 ? .045 : .24, -1).normalize();
    set(W.near, l.sea); set(W.deep, l.deep); set(W.low, l.low); set(W.glint, theme > 2 ? l.sun : '#ffffff'); W.sx.value = theme < 2 ? -.12 : .16;
    scene.fog.color.set(l.low); sun.color.set(l.sun); sun.intensity = l.power; sun.userData.at = dir.multiplyScalar(130); amb.color.set(l.fill); amb.groundColor.set(l.ground); amb.intensity = l.amb;
    line.material.color.set(theme > 3 ? '#fff4dc' : '#2c1a4d'); lampMat.color.set(l.lamps ? '#ffe9a0' : '#fff6e0'); trackBulbs.visible = !!l.lamps; cloudMat.color.set(theme === 5 ? '#3a4684' : theme > 2 ? '#ffb7a0' : '#ffffff'); cloudMat.emissive.set(theme === 5 ? '#1c2658' : theme > 2 ? '#b06a90' : '#cfe3f2'); glow.visible = !!l.lamps;
    setRide(null);
  }
  function place() { // things that stand on the track move with it
    const S = track.S, e = S[S.length - 1];
    for (const o of signs) { const g = level.gates?.[o.userData.gate], n = g ? g.n : o.userData.node, p = n === undefined ? S.find(q => q.s >= track.end) : S[track.at[n]]; o.position.set(p.x, p.y, p.z); }
    signs.stations[0].position.set(-6, S[0].y - .3, S[0].z); signs.stations[1].position.set(e.x - 6.5, e.y - .3, e.z);
    if (glow.visible) { const a = []; for (let i = 0; i < S.length; i += 9) a.push(S[i].x, S[i].y - .3, S[i].z + 1); glow.geometry.dispose(); glow.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([...a, ...bulbGlow], 3)); }
  }
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const g = dot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,130,.75)'); r.addColorStop(.3, 'rgba(255,180,80,.22)'); r.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const bulbGlow = bulbs.filter((b, i) => i % 2 === 0).flatMap(b => b.slice(0, 3));
  const glow = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map: new T.CanvasTexture(dot), size: 4.2, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); glow.frustumCulled = false; glow.visible = false; scene.add(glow);

  /* ---------- The car and its riders ---------- */
  const car = new T.Group(), arms = [], chutes = [], riders = []; scene.add(car);
  { const side = new T.Shape(); side.moveTo(-2.1, .25); side.lineTo(-2.2, 1.5); side.quadraticCurveTo(-2.1, 1.75, -1.8, 1.7); side.lineTo(-1.5, .95); side.lineTo(.95, .95); side.quadraticCurveTo(1.7, 1.25, 2.55, .55); side.quadraticCurveTo(2.65, .3, 2.4, .25); side.closePath();
    const b = new T.ExtrudeGeometry(side, { depth: 1.7, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }); b.translate(0, 0, -.85); car.add(mesh(b, mat('#ffc21f')));
    car.add(mesh(box(3.9, .22, 2.02), mat('#ee3d3d'), .1, .5, 0), mesh(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial({ color: '#fffbe0' }), 2.45, .5, .5), mesh(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial({ color: '#fffbe0' }), 2.45, .5, -.5));
    for (const x of [-1.4, 1.4]) for (const d of [-.62, .62]) { const w = mesh(cyl(.3, .3, .22, 12), mat('#2c1a4d'), x, .22, d); w.rotation.x = Math.PI / 2; car.add(w); }
    [[.35, .42, '#ff5a4e', '#5b2c14', '#f3c49a'], [.35, -.42, '#2fb8a6', '#1d1420', '#b97b4f'], [-.95, .42, '#3f7fe0', '#d9973a', '#f0b98c'], [-.95, -.42, '#ff8fb0', '#2b1a12', '#7a4a2e']].forEach(([x, z, shirt, hair, skin]) => {
      const g = new T.Group(); g.position.set(x, .95, z); g.add(mesh(cyl(.24, .3, .75, 10), mat(shirt), 0, .3), mesh(new T.SphereGeometry(.31, 14, 12), mat(skin), 0, .95)); const h = mesh(new T.SphereGeometry(.33, 14, 8, 0, 6.3, 0, 1.75), mat(hair), -.05, 1, 0); h.rotation.z = .4; g.add(h);
      for (const d of [-.25, .25]) { const a = new T.Group(); a.position.set(0, .55, d); a.add(mesh(cyl(.08, .08, .72, 6), mat(shirt), 0, .36), mesh(new T.SphereGeometry(.12, 8, 6), mat(skin), 0, .76)); g.add(a); arms.push(a); }
      car.add(g); riders.push(g);
      const c = new T.Group(); c.add(mesh(new T.SphereGeometry(1.5, 14, 6, 0, 6.3, 0, 1.4), mat(shirt, { side: T.DoubleSide }), 0, 4.4)); for (const d of [-1, 1]) { const s = mesh(cyl(.03, .03, 3.4, 4), mat('#fff'), d * .7, 2.8); s.rotation.z = -d * .4; c.add(s); } c.position.set(x * 2.2, 1, z * 2.6); c.visible = false; car.add(c); chutes.push(c);
    });
    car.scale.setScalar(1.12); }
  const spring = new T.Group(); { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 16; pts.push(new T.Vector3(i / 160, Math.cos(a) * .75, Math.sin(a) * .75)); } spring.coil = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 320, .1, 6), mat('#ee3d3d')); spring.add(spring.coil, spring.plate = mesh(box(.3, 2, 2), mat('#2c1a4d'))); scene.add(spring); }
  let raise = 0;
  function setCar(f, dt) {
    const show = f; basis(show); M.makeBasis(Xa, Ya, new T.Vector3(0, 0, 1)); car.quaternion.setFromRotationMatrix(M); car.position.set(show.x, show.y, show.z);
    raise += ((f.air || f.g < .55 && Math.abs(f.v) > 3 ? 1 : 0) - raise) * Math.min(1, dt * 9); arms.forEach((a, i) => a.rotation.z = -1.25 + raise * (1.25 + Math.sin(performance.now() / 90 + i) * .18)); chutes.forEach(c => { c.visible = !!f.chute; });
  }
  function setSpring(pull) { // metres, or null when this level has none
    spring.visible = pull !== null; if (pull === null) return; const p = track.S[0], back = -15.4, tip = -6.7 - pull * .75;
    spring.position.set(back, p.y + .9, p.z); spring.coil.scale.set(tip - back, 1, 1); spring.plate.position.x = tip - back;
  }

  /* ---------- Confetti: pops and fireworks ---------- */
  const BITS = 500, bits = pool(box(.42, .42, .08), new T.MeshBasicMaterial({ color: '#fff', fog: false }), BITS, false), bit = Array.from({ length: BITS }, () => ({ life: 0 })); bits.count = BITS; let nextBit = 0;
  for (let i = 0; i < BITS; i++) { M.makeScale(0, 0, 0); bits.setMatrixAt(i, M); bits.setColorAt(i, new T.Color(SUNNY[i % 6])); }
  function burst(x, y, z, n, speed, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = speed * (.6 + Math.random() * .5); Object.assign(bit[nextBit], { life: 1.7, x, y, z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v + up, vz: Math.sin(b) * Math.sin(a) * v, r: Math.random() * 6 }); nextBit = (nextBit + 1) % BITS; } }
  function pop(i) { const b = balloons[i]; if (!b || !b.visible) return; b.visible = false; burst(b.position.x, b.position.y, b.position.z, 26, 9); }
  const unpop = () => balloons.forEach(b => b.visible = true);

  /* ---------- One picture ---------- */
  const E = new T.Euler(); let w = 0, h = 0, clock = 0;
  function resize(W, H) { w = W; h = H; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; }
  function draw(dt, c, still) { // c: camera {x,y,z, tx,ty,tz, ux,uy,uz, fov, ox, oy}
    clock += still ? 0 : dt; const S = sea.material.uniforms; S.t.value = clock; 
    cam.position.set(c.x, c.y, c.z); cam.up.set(c.ux || 0, c.uy ?? 1, c.uz || 0); cam.lookAt(c.tx, c.ty, c.tz); cam.fov = c.fov; cam.setViewOffset(w, h, c.ox, c.oy, w, h);
    S.eye.value.copy(cam.position); sky.position.copy(cam.position);
    const mid = c.focus ?? c.x; sun.target.position.set(mid, 8, 0); sun.position.set(mid + sun.userData.at.x, 8 + sun.userData.at.y, sun.userData.at.z);
    wheels.forEach((q, i) => { q.g.rotation.z = clock * .07 * (i % 2 ? -1 : 1) + i; q.cabins.forEach(k => k.rotation.z = -q.g.rotation.z); });
    boats.forEach((b, i) => { b.position.x += (still ? 0 : dt) * (i % 2 ? 1.1 : .7); if (b.position.x > 460) b.position.x = -200; b.rotation.z = Math.sin(clock * .9 + i) * .05; });
    balloons.forEach((b, i) => b.rotation.z = Math.sin(clock * 1.3 + i * 2) * .06);
    for (const f of flags) { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2 - clock * 6) * .16 * (p.getX(i) + 1.5) / 3); p.needsUpdate = true; }
    for (let i = 0; i < BITS; i++) { const b = bit[i]; if (b.life <= 0) continue; b.life -= dt; b.vy -= 9 * dt; const k = Math.exp(-1.4 * dt); b.vx *= k; b.vy *= k; b.vz *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 7; const s = Math.max(0, Math.min(1, b.life * 2)); M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.r, b.r * .7, 0)), K.set(s, s, s)); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true;
    gl.render(scene, cam);
  }
  return { resize, draw, setLevel, setTrack, setLine, setRide, reveal, setCar, setSpring, pop, unpop, burst, park, curtain: v => { for (const c of curtain) c.visible = v; }, sunk: v => { sunk.visible = v; }, seated: v => { for (const r of riders) r.visible = !v; glow.material.opacity = v ? .16 : .8; }, gl };
}
