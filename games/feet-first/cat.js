/* Biscuit. Her body, legs and tail are soft tubes that are rebuilt every frame from a pose, so she can twist, curl and stretch.
   In her own space the head is at +x, the back is +y and the paws are at -y. */
import * as THREE from 'three';
const RAD = Math.PI / 180, SEG = 16, lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* A pose: where each paw is and where the elbow or knee bends, both from the shoulder or hip. z is always "outwards". */
const FRONT = {
  stand: { p: [.3, -1.3, .3], c: [.0, -.7, .4] }, tuck: { p: [.42, -.42, -.1], c: [-.35, -.75, .22] },
  wide: { p: [.2, -.1, 1.42], c: [.05, -.05, .7] }, hug: { p: [-.12, -.5, -.22], c: [-.62, -.5, .5] },
  reach: { p: [1.5, -.12, .12], c: [.8, -.1, .32] }, knees: { p: [-.45, -.95, -.05], c: [-.05, -.75, .3] },
  carry: { p: [-.3, -.52, .5], c: [-.5, -.2, .42] },
};
const BACK = {
  stand: { p: [-.5, -1.28, .28], c: [.25, -.65, .4] }, tuck: { p: [.45, -.42, -.08], c: [.5, -.75, .25] },
  leg: { p: [-1.3, -.05, -.18], c: [-.6, -.08, -.02] }, kick: { p: [-.62, .55, .95], c: [-.45, .1, .55] },
  straight: { p: [-1.45, .02, -.08], c: [-.7, -.02, .06] }, curl: { p: [-.1, -1.05, .0], c: [1.15, -1.0, .24] },
};
export { FRONT, BACK };
const both = (A, B, t) => ({ p: mix(A.p, B.p, t), c: mix(A.c, B.c, t) });
export const blend = both;

const VERT = `attribute vec3 tag; varying vec3 vN; varying vec3 vTag; varying vec3 vP; uniform float fat;
void main(){ vTag = tag; vP = position; vec4 w = modelMatrix * vec4(position + normal * fat, 1.); vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
/* tag.x: 0 body, 1 leg, 2 tail, 3 head. tag.y: how far along. tag.z: 1 on the belly side, -1 on the back. */
const FRAG = `varying vec3 vN; varying vec3 vTag; varying vec3 vP; uniform vec3 sun, dark, fur, stripe, milk; uniform float ghost;
float band(float x, float w){ float f = fwidth(x) * 1.2; return smoothstep(w + f, w - f, abs(fract(x) - .5)); }
void main(){
  float u = vTag.y, b = vTag.z, k = vTag.x; vec3 c = fur; float e = .02 + fwidth(b);
  if (k < .5) { float s = band(u * 6.5 + b * .25, .17 - .15 * smoothstep(-.6, .45, b)); c = mix(c, stripe, s * step(.1, u) * step(u, .93)); c = mix(c, milk, smoothstep(.62 - e, .62 + e, b + .08 * sin(u * 30.))); }
  else if (k < 1.5) { c = mix(c, stripe, band(u * 7. + .1, .16) * step(.12, u) * step(u, .62)); c = mix(c, milk, smoothstep(.7, .71 + fwidth(u), u)); }
  else if (k < 2.5) { c = mix(c, stripe, band(u * 7., .2) * step(u, .84)); c = mix(c, milk, smoothstep(.85, .86, u)); }
  else { float top = vP.y; float s = band(vP.z * 6.2 + .5, .19) * step(.2, top) * step(-.1, vP.x) * step(abs(vP.z), .26); s = max(s, band(vP.y * 5.2 + .1, .14) * step(.42, abs(vP.z)) * step(-.22, vP.y) * step(vP.y, .2) * step(vP.x, .32)); c = mix(c, stripe, s);
    float d = length(vec2(vP.z * .72, vP.y + .27)); c = mix(c, milk, smoothstep(.25, .24, d) * step(.2, vP.x)); }
  float l = dot(normalize(vN), sun); c *= mix(dark, vec3(1.), smoothstep(-.12, -.06, l)); c += .1 * smoothstep(.72, .76, l);
  if (ghost > 0.) c = mix(vec3(.93, .97, 1.), vec3(.62, .76, .86), smoothstep(.0, -.05, l) * .6 + .25 * float(dot(c, vec3(.33)) < .4));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
const col = h => new THREE.Color(h);
const LINE = '#3b1620';

export class Cat {
  constructor(ghost) {
    this.root = new THREE.Group(); this.sun = new THREE.Vector3(.45, .75, .5).normalize(); this.dark = col('#b98a9a');
    this.skin = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { fat: { value: 0 }, ghost: { value: ghost ? 1 : 0 }, sun: { value: this.sun }, dark: { value: this.dark }, fur: { value: col('#f7912f') }, stripe: { value: col('#c9531c') }, milk: { value: col('#fff6ea') } } });
    this.line = new THREE.ShaderMaterial({ vertexShader: VERT, side: THREE.BackSide, uniforms: { fat: { value: .035 }, ink: { value: col(ghost ? '#4b7488' : LINE) } }, fragmentShader: 'uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.);\n#include <colorspace_fragment>\n}' });
    this.parts = [{ k: 0, n: 30 }, { k: 1, n: 20 }, { k: 1, n: 20 }, { k: 1, n: 20 }, { k: 1, n: 20 }, { k: 2, n: 26 }];
    let v = 0; const idx = []; for (const q of this.parts) { q.at = v; for (let i = 0; i < q.n - 1; i++) for (let j = 0; j < SEG; j++) { const a = v + i * SEG + j, b = v + i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); } v += q.n * SEG; }
    const G = this.geo = new THREE.BufferGeometry(), at = (n) => { const a = new THREE.BufferAttribute(new Float32Array(v * 3), 3); a.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, a); return a.array; };
    this.P = at('position'); this.N = at('normal'); this.T = at('tag'); G.setIndex(idx);
    for (const m of [this.skin, this.line]) { const q = new THREE.Mesh(G, m); q.frustumCulled = false; this.root.add(q); }
    this.head = this.buildHead(ghost); this.root.add(this.head); this.chest = new THREE.Matrix4(); this.hip = new THREE.Matrix4(); this.paws = [0, 1, 2, 3].map(() => new THREE.Vector3());
  }
  buildHead(ghost) {
    const H = new THREE.Group(), flat = c => new THREE.MeshBasicMaterial({ color: ghost ? '#4b7488' : c });
    const tagged = g => { const n = g.attributes.position.count, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) t[i * 3] = 3; g.setAttribute('tag', new THREE.BufferAttribute(t, 3)); return g; };
    const add = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); H.add(q); return q; };
    const ball = new THREE.SphereGeometry(.6, 32, 24); ball.scale(.93, .88, 1.08); tagged(ball); add(ball, this.skin); add(ball, this.line);
    for (const m of [1, -1]) {
      const ear = tagged(new THREE.LatheGeometry([[.24, -.23], [.2, -.08], [.13, .09], [.07, .19], [.045, .225], [.02, .24], [0, .243]].map(q => new THREE.Vector2(...q)), 18)); ear.scale(.55, 1, 1); ear.rotateX(m * .42); ear.translate(-.02, .58, m * .36); add(ear, this.skin); add(ear, this.line);
      const inn = new THREE.ConeGeometry(.14, .3, 14); inn.scale(.4, 1, 1); inn.rotateX(m * .42); inn.translate(.085, .56, m * .355); add(inn, flat('#f7a8a0'));
      const cheek = tagged(new THREE.SphereGeometry(.17, 16, 12)); cheek.scale(.8, .82, 1.05); cheek.translate(.48, -.2, m * .13); add(cheek, new THREE.MeshBasicMaterial({ color: ghost ? '#eef8ff' : '#fff6ea' }));
      for (const [i, y] of [-.14, -.22].entries()) { const w = new THREE.CylinderGeometry(.009, .009, .5, 4); w.rotateX(Math.PI / 2 - m * (.12 - i * .3)); add(w, flat(LINE), .46, y, m * .47); }
    }
    const nose = new THREE.SphereGeometry(.065, 12, 8); nose.scale(.7, .75, 1.2); add(nose, flat('#e0565f'), .62, -.1, 0);
    this.eyes = [1, -1].map(m => { const g = new THREE.Group(); g.position.set(.485, .07, m * .25); g.rotation.y = -m * .42;
      const o = new THREE.SphereGeometry(.1, 16, 12); o.scale(.45, 1.25, 1); const q = new THREE.Mesh(o, flat('#24121c')); g.add(q); const s = new THREE.Mesh(new THREE.SphereGeometry(.032, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); s.position.set(.045, .055, .02); g.add(s);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(.085, .02, 6, 14, Math.PI), flat('#24121c')); arc.rotation.y = Math.PI / 2; arc.position.set(.03, -.03, 0); g.add(arc); H.add(g); return { open: [q, s], shut: arc, g }; });
    this.mouth = add(new THREE.SphereGeometry(.075, 12, 10), flat('#7c1f2e'), .56, -.27, 0); this.look('calm'); return H;
  }
  /* calm, glad (eyes shut in a smile), shock (big eyes, open mouth) */
  look(m, t = 0) {
    const blink = m === 'calm' && t % 3.7 > 3.55, shut = m === 'glad' || blink;
    for (const e of this.eyes || []) { for (const q of e.open) q.visible = !shut; e.shut.visible = shut; e.g.scale.setScalar(m === 'shock' ? 1.28 : 1); }
    if (this.mouth) this.mouth.scale.set(.5, m === 'shock' ? 1.3 : m === 'glad' ? .8 : .01, m === 'shock' ? .9 : 1.1);
  }
  /* o: af, ab roll of the front and back half in degrees. curl in radians. nod 0 looks along the body, 1 looks out of the belly.
     front, back: [left, right] leg poses. tail: { lift, side, whirl }. */
  pose(o) {
    const Lb = 1.75, n = 40, curl = o.curl || 0, af = (o.af || 0) * RAD, ab = (o.ab || 0) * RAD, C = [];
    let x = 0, y = 0; for (let i = 0; i <= n; i++) { const s = i / n, f = curl * (.5 - s); C.push([x, y, f]); x += Math.cos(f) * Lb / n; y += Math.sin(f) * Lb / n; }
    let mx = 0, my = 0; for (const c of C) { mx += c[0]; my += c[1]; } mx /= n + 1; my /= n + 1; my -= Math.sin(Math.min(1.5, Math.abs(curl) / 2)) * .3 * Math.sign(curl);
    const frame = s => {
      const i = Math.min(n - 1, Math.max(0, Math.floor(s * n))), k = s * n - i, a = C[i], b = C[i + 1], f = lerp(a[2], b[2], k), r = ab + (af - ab) * smooth(.12, .88, s), cr = Math.cos(r), sr = Math.sin(r), T = [Math.cos(f), Math.sin(f), 0], U = [-T[1], T[0], 0];
      return { o: [lerp(a[0], b[0], k) - mx, lerp(a[1], b[1], k) - my, 0], x: T, y: [U[0] * cr, U[1] * cr, sr], z: [-U[0] * sr, -U[1] * sr, cr] };
    };
    const place = (F, p) => [0, 1, 2].map(i => F.o[i] + F.x[i] * p[0] + F.y[i] * p[1] + F.z[i] * p[2]);
    /* body */
    { const q = this.parts[0], R = []; for (let i = 0; i < q.n; i++) { const w = 1 - Math.cos(Math.PI * i / (q.n - 1)), s = w / 2, F = frame(s), e = 2 * s - 1, r = Math.sqrt(Math.max(0, 1 - e ** 4)) * (.47 + .05 * Math.sin(s * 5.5 + 2.4)); R.push({ c: F.o, y: F.y, z: F.z, x: F.x, r, u: s }); } this.tube(q, R); }
    const Fc = frame(.84), Fh = frame(.15), set = (M, F) => M.set(F.x[0], F.y[0], F.z[0], F.o[0], F.x[1], F.y[1], F.z[1], F.o[1], F.x[2], F.y[2], F.z[2], F.o[2], 0, 0, 0, 1);
    set(this.chest, Fc); set(this.hip, Fh);
    /* legs */
    const limb = (part, F, S, L, m, r0) => {
      const g = (a, k) => [S[0] + a[0] * k, S[1] + a[1] * k, m * (S[2] + a[2] * k)], A = place(F, [S[0], S[1], S[2] * m]), B = place(F, g(L.c, 1)), D = place(F, g(L.p, 1));
      this.curve(part, t => [0, 1, 2].map(i => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * B[i] + t * t * D[i]), F.x, t => (t < .8 ? lerp(r0, .15, t / .8) : lerp(.15, .205, smooth(.8, .9, t))));
      this.paws[part - 1].set(...D);
    };
    const f = o.front || [FRONT.stand, FRONT.stand], b = o.back || [BACK.stand, BACK.stand];
    limb(1, Fc, [.02, -.16, .26], f[0], 1, .22); limb(2, Fc, [.02, -.16, .26], f[1], -1, .22);
    limb(3, Fh, [-.02, -.12, .24], b[0], 1, .27); limb(4, Fh, [-.02, -.12, .24], b[1], -1, .27);
    /* tail: whirl swings the whole tail round the body's long axis */
    { const F = frame(.03), t = { lift: .9, side: 0, whirl: 0, ...o.tail }, w = t.whirl * RAD, cw = Math.cos(w), sw = Math.sin(w), rot = p => [p[0], p[1] * cw - p[2] * sw, p[1] * sw + p[2] * cw];
      const pts = [[0, .12, 0], [-.55, .1 + .12 * t.lift, t.side * .1], [-1.05, .25 + .75 * t.lift, t.side * .5], [-.85 - .35 * (1 - t.lift), .4 + 1.45 * t.lift, t.side]].map(p => place(F, rot(p)));
      this.curve(5, k => { const a = 1 - k; return [0, 1, 2].map(i => a * a * a * pts[0][i] + 3 * a * a * k * pts[1][i] + 3 * a * k * k * pts[2][i] + k * k * k * pts[3][i]); }, F.y, () => .125); }
    /* head */
    const nod = o.nod || 0, E = frame(1), hp = place(E, [lerp(.42, .5, nod), lerp(.34, -.04, nod), 0]);
    this.head.matrixAutoUpdate = false; const M = this.M ||= new THREE.Matrix4(), Q = this.Q ||= new THREE.Matrix4();
    set(M, { ...E, o: hp }); Q.makeRotationZ(-nod * Math.PI / 2); M.multiply(Q); if (o.turn) M.multiply(Q.makeRotationY(o.turn)); if (o.cock) M.multiply(Q.makeRotationX(o.cock)); this.head.matrix.copy(M);
    for (const k of ['position', 'normal', 'tag']) this.geo.attributes[k].needsUpdate = true;
  }
  curve(part, at, up, rad) {
    const q = this.parts[part], R = [], e = .004; let y = up;
    for (let i = 0; i < q.n; i++) {
      const m0 = q.n - 7, t = i < 4 ? [0, .012, .045, .1][i] : i < m0 ? .1 + .77 * (i - 3) / (m0 - 3) : .87 + .13 * [0, .4, .66, .84, .95, .99, 1][i - m0], a = at(Math.max(0, t - e)), b = at(Math.min(1, t + e));
      let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T) || 1; T = T.map(v => v / l);
      const d = y[0] * T[0] + y[1] * T[1] + y[2] * T[2]; let Y = y.map((v, j) => v - d * T[j]); const m = Math.hypot(...Y) || 1; Y = Y.map(v => v / m); y = Y;
      const Z = [T[1] * Y[2] - T[2] * Y[1], T[2] * Y[0] - T[0] * Y[2], T[0] * Y[1] - T[1] * Y[0]];
      const cap = t > .87 ? Math.sqrt(Math.max(0, 1 - ((t - .87) / .13) ** 2)) : t < .12 && part < 5 ? Math.sqrt(Math.max(0, 1 - ((.12 - t) / .12) ** 2)) : 1; R.push({ c: at(t), x: T, y: Y, z: Z, r: rad(t) * cap, u: t });
    }
    this.tube(q, R);
  }
  tube(q, R) {
    const { P, N, T } = this; let v = q.at * 3;
    for (let i = 0; i < R.length; i++) {
      const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], g = R[i], ds = Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]) || 1e-4, sl = Math.max(-6, Math.min(6, (a.r - b.r) / ds)), h = Math.hypot(1, sl);
      for (let j = 0; j < SEG; j++, v += 3) {
        const t = j / SEG * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
        for (let k = 0; k < 3; k++) { const d = g.y[k] * c + g.z[k] * s; P[v + k] = g.c[k] + d * g.r; N[v + k] = (d + g.x[k] * sl) / h; }
        T[v] = q.k; T[v + 1] = g.u; T[v + 2] = -c;
      }
    }
  }
}
