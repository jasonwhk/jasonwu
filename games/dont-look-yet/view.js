'use strict';
/* Pictures: the lawn, the hedges, the rabbit, and the wave itself (drawn by the graphics chip). */
const View = (() => {
const C = { night: '#123b32', lawn: '#a9dc9a', lawn2: '#9bd28e', hedge: '#1b5a45', leaf: '#2c7d57', light: '#4c9f63', thin: '#5fa653', thin2: '#7dbd62', straw: '#ffd45c', cream: '#fff6df', pink: '#c9125f', ink: '#1c2b26', blush: '#ffe4de', dusk: '#7fbfa0' };
const TAU = Math.PI * 2;
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const disc = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (c) { g.fillStyle = c; g.fill(); } };
const oval = (g, x, y, a, b, t, c) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } };

/* ---------- Plants. All sizes are in cells of the big garden. ---------- */
function hedge(g, [x, y, w, h], seed) {
  const r = rng(seed * 77 + x * 13 + y * 7 + 5), n = Math.max(6, w * h / 9), blobs = [];
  for (let i = 0; i < n; i++) { const s = 3 + r() * 2.2; blobs.push([x + Math.min(s, w / 2) * .75 + r() * Math.max(0, w - Math.min(s, w / 2) * 1.5), y + Math.min(s, h / 2) * .75 + r() * Math.max(0, h - Math.min(s, h / 2) * 1.5), s, r()]); }
  g.fillStyle = C.hedge; g.beginPath(); g.roundRect(x, y, w, h, 2); g.fill();
  for (const [a, b, s] of blobs) disc(g, a, b, s, C.hedge);
  for (const [a, b, s, q] of blobs) if (q < .7) disc(g, a - .7, b - .9, s * .62, C.leaf);
  for (const [a, b, s, q] of blobs) if (q < .42) disc(g, a - 1.3, b - 1.6, s * .3, C.light);
  for (const [a, b, , q] of blobs) if (q > .955) { for (let i = 0; i < 5; i++) disc(g, a + 1.15 * Math.cos(i * TAU / 5), b + 1.15 * Math.sin(i * TAU / 5), .95, '#ff9db4'); disc(g, a, b, .8, C.straw); }
}
function shade(g, [x, y, w, h], c = '#2f7d5a55') { g.fillStyle = c; g.beginPath(); g.roundRect(x + 1, y + 2.5, w + 1, h + 2, 4); g.fill(); }
function sprigs(g, [x, y, w, h], seed) { // a thin hedge: light, and you can see through it
  const r = rng(seed * 31 + x + y * 3 + 9), along = w > h, len = along ? w : h, wide = along ? h : w;
  g.fillStyle = '#6fb35a99'; g.beginPath(); g.roundRect(x, y, w, h, 1.5); g.fill();
  for (let d = 1; d < len - .5; d += 2.1) { const k = wide * (.25 + .5 * r()), px = along ? x + d : x + k, py = along ? y + k : y + d, a = r() * TAU; for (const s of [0, 2.2, 4.3]) oval(g, px + 1 * Math.cos(a + s), py + 1 * Math.sin(a + s), 1.35, .7, a + s, s === 2.2 ? C.thin2 : C.thin); }
}
function tree(g, x, y, s) { disc(g, x + s * .15, y + s * .25, s, '#0c2b2488'); disc(g, x, y, s, '#17503e'); disc(g, x - s * .15, y - s * .18, s * .72, '#22694f'); disc(g, x - s * .28, y - s * .32, s * .36, '#358862'); }

/* ---------- Rabbit, owl, bell ---------- */
function rabbit(g, x, y, s, o = {}) { // s: size, o.up: how surprised (0 to 1), o.shut: eyes shut
  const up = o.up || 0, ink = '#4a2a35';
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .9; g.strokeStyle = ink; g.lineJoin = 'round';
  oval(g, 0, 8.6, 8.5, 2.3, 0, '#1b5a4555');
  disc(g, 6.6, 5, 2.5, '#fff'); g.stroke();
  oval(g, 0, 4, 7, 5.6, 0, '#fff'); g.stroke();
  for (const m of [-1, 1]) { const t = m * (.2 + .22 * (1 - up)), h = 6.2 + up * 1.6; g.save(); g.translate(m * 2.6, -6.5); g.rotate(t); oval(g, 0, -h + 1, 2.1, h, 0, '#fff'); g.stroke(); oval(g, 0, -h + 1.3, 1.05, h * .7, 0, '#ff9db4'); g.restore(); }
  oval(g, 0, -2.6, 6.1, 5.3, 0, '#fff'); g.stroke();
  oval(g, -3.9, -.9, 1.25, .8, 0, '#ffb9c6'); oval(g, 3.9, -.9, 1.25, .8, 0, '#ffb9c6');
  if (o.shut) { for (const m of [-1, 1]) { g.beginPath(); g.arc(m * 2.4, -3.4, 1.15, .15, Math.PI - .15); g.stroke(); } }
  else for (const m of [-1, 1]) { disc(g, m * 2.4, -3.2, 1 + .5 * up, ink); disc(g, m * 2.4 + .35, -3.6, .42, '#fff'); }
  g.beginPath(); g.moveTo(-.8, -1.6); g.lineTo(.8, -1.6); g.lineTo(0, -.7); g.closePath(); g.fillStyle = '#e8507c'; g.fill();
  if (up > .4) oval(g, 0, .6, .8, 1, 0, ink);
  oval(g, -2.4, 8.2, 2.3, 1.35, 0, '#fff'); g.stroke(); oval(g, 2.4, 8.2, 2.3, 1.35, 0, '#fff'); g.stroke();
  g.restore();
}
function owl(g, x, y, s, awake) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .8; g.strokeStyle = '#3a1d3d';
  oval(g, .8, 7, 7, 2, 0, '#0c2b2477');
  g.beginPath(); g.moveTo(-6, -7.6); g.quadraticCurveTo(0, -4.8, 6, -7.6); g.quadraticCurveTo(8.4, 7.6, 0, 7.8); g.quadraticCurveTo(-8.4, 7.6, -6, -7.6); g.fillStyle = '#8b5a94'; g.fill(); g.stroke();
  oval(g, 0, 3.4, 3.6, 3.7, 0, '#e4c3dd');
  for (const m of [-1, 1]) { disc(g, m * 2.8, -2.2, 2.7, awake ? '#fff6df' : '#a877af'); g.stroke(); if (awake) { disc(g, m * 2.8, -2.2, 1.9, C.straw); disc(g, m * 2.8, -2.2, 1.1, '#2a1230'); } else { g.beginPath(); g.arc(m * 2.8, -2.6, 1.6, .2, Math.PI - .2); g.stroke(); } }
  g.beginPath(); g.moveTo(-1, -.6); g.lineTo(1, -.6); g.lineTo(0, 1.4); g.closePath(); g.fillStyle = '#f59a3c'; g.fill();
  g.restore();
}

/* ---------- The ground under the wave ---------- */
function ground(g, L, f, W, H) { // f: { x, y, k, u } place and scale of the garden, u big cells per level cell
  g.fillStyle = C.night; g.fillRect(0, 0, W, H);
  const r = rng(7), gw = L.W || 180, gh = L.H || 200, w = gw * f.u, h = gh * f.u;
  g.save(); g.translate(f.x, f.y); g.scale(f.k, f.k);
  const x0 = -f.x / f.k, x1 = (W - f.x) / f.k, y0 = -f.y / f.k, y1 = (H - f.y) / f.k;
  for (let y = y0 - 5; y < y1 + 12; y += 11) for (let x = x0 - 5; x < x1 + 12; x += 11) { const a = x + r() * 7, b = y + r() * 7, s = 8 + r() * 4; if (a > 12 && a < w - 12 && b > 12 && b < h - 12) continue; tree(g, a, b, s); }
  g.beginPath(); g.roundRect(0, 0, w, h, 5); g.fillStyle = C.lawn; g.fill(); g.save(); g.clip();
  g.fillStyle = C.lawn2; for (let x = 0; x < w; x += 30) g.fillRect(x, 0, 15, h);
  g.scale(f.u, f.u);
  for (const [x, y, a, b] of L.drops || []) { g.fillStyle = '#5fa99a'; g.fillRect(x, y, a, b); for (let i = 1; i < 4; i++) { g.fillStyle = '#3f887d66'; g.fillRect(x, y + b - 7 + i * 1.6, a, 7 - i * 1.6); } g.fillStyle = '#e9f3c5'; g.fillRect(x, y + b, a, 1.4); g.strokeStyle = '#2f6d66'; g.lineWidth = .8; for (let i = x + 2; i < x + a; i += 4) { g.beginPath(); g.moveTo(i, y + b - .5); g.lineTo(i + .6, y + b - 5 - (i * 7 % 3)); g.stroke(); } }
  for (const [x, y, q, v] of L.hills || []) for (const [m, c] of [[1.55, '#78bd9099'], [1.15, '#5aa58599'], [.75, '#418e7a99'], [.35, '#2f796e99']]) disc(g, x, y, q * m, c);
  if (L.atom) { const [x, y, q] = L.atom; for (const [m, c] of [[1.45, '#8fce93'], [1.2, '#6fb58c'], [1, '#4a9580'], [.8, '#3a8474']]) disc(g, x, y, q * m, c); }
  if (L.woods) { const z = rng(3); const [l, u, a, b] = L.woods; for (let i = 0; i < 90; i++) { const e = i % 4, d = [l, u, a, b][e]; if (d < 1) continue; const t = z(), k = z() * d * .45; const p = e === 0 ? [k, t * gh] : e === 1 ? [t * gw, k] : e === 2 ? [gw - k, t * gh] : [t * gw, gh - k]; tree(g, p[0], p[1], (5 + z() * 3) / f.u); } }
  for (const n of L.nest || []) blanket(g, n, f.u);
  for (const s of L.hedges || []) shade(g, s);
  const t = rng(11); for (let i = 0; i < 70; i++) { const x = t() * gw, y = t() * gh; g.strokeStyle = '#78bb77'; g.lineWidth = .7 / f.u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1 / f.u, y - 2.4 / f.u); g.moveTo(x, y); g.lineTo(x + 1 / f.u, y - 2.4 / f.u); g.stroke(); }
  g.restore(); g.restore();
}
function blanket(g, [x, y, w, h], u) {
  g.save(); g.fillStyle = '#2f7d5a44'; g.fillRect(x + .8, y + 1.6, w, h); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = C.cream; g.fillRect(x, y, w, h); const s = 4 / u; g.fillStyle = '#ffcf4a88';
  for (let i = 0; i * s < w; i += 2) g.fillRect(x + i * s, y, s, h); for (let j = 0; j * s < h; j += 2) g.fillRect(x, y + j * s, w, s);
  g.restore(); g.strokeStyle = '#d99a1e'; g.lineWidth = 1.2 / u; g.strokeRect(x, y, w, h);
}

/* ---------- The wave ---------- */
const VS = `#version 300 es
in vec2 p; out vec2 q; void main() { q = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D T; uniform vec2 S, O, Z; uniform float R, K; in vec2 q; out vec4 o;
/* smooth lookup from the sixteen nearest cells */
vec4 w4(float t) { float a = 1. - t; return vec4(a * a * a, 3. * t * t * t - 6. * t * t + 4., 3. * a * a * a - 6. * a * a + 4., t * t * t) / 6.; }
vec4 look(vec2 c) { c -= .5; vec2 b = floor(c), f = c - b; vec4 x = w4(f.x), y = w4(f.y), s = vec4(0); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += x[i] * y[j] * texelFetch(T, clamp(ivec2(b) + ivec2(i - 1, j - 1), ivec2(0), ivec2(S) - 1), 0); return s; }
void main() {
  vec2 c = (vec2(q.x, 1. - q.y) - O) / Z * S;
  if (c.x < 0. || c.y < 0. || c.x > S.x || c.y > S.y) { o = vec4(0); return; }
  vec4 v = look(c); float d = v.x * v.x + v.y * v.y, e = d + v.z, b = sqrt(e / R);
  float seen = v.z / (e + 1e-12), phase = v.x / sqrt(d + 1e-12) * smoothstep(1., .3, seen);
  float crest = smoothstep(-.35, .35, phase);
  /* flat steps of colour, like cut paper */
  float w = max(fwidth(b), .004), a = 0.; vec3 col = mix(vec3(.93, .25, .52), vec3(1., .56, .48), crest);
  a = .32 * smoothstep(.10 - w, .10 + w, b) + .26 * smoothstep(.24 - w, .24 + w, b) + .20 * smoothstep(.42 - w, .42 + w, b) + .16 * smoothstep(.64 - w, .64 + w, b);
  col = mix(col, mix(vec3(.72, .03, .36), vec3(1., .42, .38), crest), smoothstep(.2, .7, b));
  col = mix(col, vec3(1., .93, .86), .85 * smoothstep(.8 - w, .8 + w, b) * smoothstep(.2, .9, phase));
  col = mix(col, vec3(.42, .2, .62), .9 * smoothstep(.15, .85, seen)); // the part the owl has seen
  a = clamp(a + .05 * smoothstep(0., .1, b), 0., .96) * K; o = vec4(col * a, a);
}`;
function painter(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  const U = n => gl.getUniformLocation(pr, n), at = { S: U('S'), O: U('O'), Z: U('Z'), R: U('R'), K: U('K') }; let buf, ref = 0, last;
  return (w, f, CW, CH, strength, dt) => {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!w || strength <= 0) return;
    const n = w.re.length; if (!buf || buf.length !== n * 4) buf = new Float32Array(n * 4);
    let top = 0; const { re, im, two } = w;
    for (let i = 0, j = 0; i < n; i++, j += 4) { const a = buf[j] = re[i], b = buf[j + 1] = im[i], c = buf[j + 2] = two ? two.re[i] * two.re[i] + two.im[i] * two.im[i] : 0, d = a * a + b * b + c; if (d > top) top = d; }
    ref = last === w ? ref + (top - ref) * Math.min(1, dt * 4) : top; last = w;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w.W, w.H, 0, gl.RGBA, gl.FLOAT, buf);
    gl.uniform2f(at.S, w.W, w.H); gl.uniform2f(at.O, f.x / CW, f.y / CH); gl.uniform2f(at.Z, w.W * f.u * f.k / CW, w.H * f.u * f.k / CH); gl.uniform1f(at.R, Math.max(ref * .8, 1e-6)); gl.uniform1f(at.K, strength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
return { C, TAU, rng, disc, oval, hedge, sprigs, shade, rabbit, owl, ground, painter };
})();
