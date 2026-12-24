import * as THREE from './vendor/three.module.js';
import { LEVELS } from './levels.js';
import { maze, imp, flask, shellBox, gate, shotgun, glow, flick, rng, TALL } from './world.js';
import { wake, mute, play, music } from './sound.js';

const $ = id => document.getElementById(id), cv = $('view'), body = document.body;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('doomish.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('doomish.' + k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let quiet = load('quiet', false), open = load('open', 1), best = load('best', {}), room = 0, state = 'title';
body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);

let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { $('text').textContent = 'This browser cannot draw the maze. It needs WebGL.'; $('go').hidden = true; throw new Error('no webgl'); }
R.autoClear = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25;
const eye = new THREE.PerspectiveCamera(70, 1, .03, 70), handEye = new THREE.PerspectiveCamera(58, 1, .02, 10), hands = new THREE.Scene(), gun = shotgun(), handLight = new THREE.HemisphereLight(0xffe0c0, 0x30202c, 1), handKey = new THREE.DirectionalLight(0xffb070, 2.4), handPop = new THREE.PointLight(0xffa040, 0, 4);
handKey.position.set(-1, 2, 1.2); handPop.position.set(0, .3, -1); hands.add(gun.g, handLight, handKey, handPop);
let scene, M, L, imps, things, balls, seen, exit, me, won, kills, clock, dist, distAt, shots;

/* ---------- embers ---------- */
const EM = 700, ep = new Float32Array(EM * 3), ec = new Float32Array(EM * 3), ev = Array.from({ length: EM }, () => ({ l: 0 })); let ei = 0; const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('color', new THREE.BufferAttribute(ec, 3)); ep.fill(-9);
const embers = new THREE.Points(eg, new THREE.PointsMaterial({ size: .045, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, map: glow(0xffffff, 1).material.map })); embers.frustumCulled = false;
function burst(x, h, y, n, col, pow) { const c = new THREE.Color(col); for (let i = 0; i < n; i++) { const e = ev[ei], a = Math.random() * 7, b = Math.random() * 2 - 1, s = pow * (.3 + Math.random()); Object.assign(e, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, vh: b * s + pow * .7, l: .4 + Math.random() * .7, m: 1, r: c.r, g: c.g, b: c.b }); e.m = e.l; ep.set([x, h, y], ei * 3); ei = (ei + 1) % EM; } }
function fly(dt) { for (let i = 0; i < EM; i++) { const e = ev[i]; if (e.l <= 0) continue; e.l -= dt; const j = i * 3; if (e.l <= 0) { ep[j + 1] = -9; continue; } e.vh -= 3.4 * dt; ep[j] += e.vx * dt; ep[j + 1] += e.vh * dt; ep[j + 2] += e.vy * dt; if (ep[j + 1] < .015) { ep[j + 1] = .015; e.vh *= -.35; e.vx *= .6; e.vy *= .6; } const k = Math.min(1, e.l / e.m * 1.6) * 1.8; ec[j] = e.r * k; ec[j + 1] = e.g * k; ec[j + 2] = e.b * k; } eg.attributes.position.needsUpdate = eg.attributes.color.needsUpdate = true; }

/* ---------- set up a maze ---------- */
const lamp = new THREE.PointLight(0xffcf9a, 1.1, 6, 1.6), pop = new THREE.PointLight(0xffa040, 0, 9, 1.4), fire1 = new THREE.PointLight(0xff6a20, 0, 5, 1.5);
function build(n) {
  if (scene) scene.traverse(o => { if (o.isMesh && o.geometry.attributes.bake) o.geometry.dispose(); });
  room = n; L = LEVELS[n]; M = maze(L, n); scene = new THREE.Scene(); scene.background = new THREE.Color(M.fog); scene.fog = new THREE.Fog(M.fog, 2, n === 2 ? 26 : 13); scene.add(M.group, embers, lamp, pop, fire1, new THREE.HemisphereLight(0xffd0a0, 0x402838, .75));
  me = { x: L.spawn[0], y: L.spawn[1], a: L.spawn[2], p: 0, hp: 100, shells: me && won ? Math.max(12, me.shells) : 12, vx: 0, vy: 0, wait: 0, kick: 0, step: 0, hurt: 0, good: 0, shake: 0 };
  imps = []; things = []; balls = []; seen = new Uint8Array(256); kills = 0; clock = 0; distAt = -1; shots = 0; won = false;
  const spots = L.imps.slice(), rand = rng(n * 31 + 7), free = []; paths(); for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) if (dist[y * 16 + x] < 999 && Math.hypot(x + .5 - me.x, y + .5 - me.y) > 4.5 && !M.clear(x + .5, y + .5, me.x, me.y)) free.push([x + .5, y + .5, rand()]);
  free.sort((a, b) => a[2] - b[2]); for (const f of free) if (spots.length < [6, 8, 11][n] && spots.every(s => Math.hypot(s[0] - f[0], s[1] - f[1]) > 2.4)) spots.push(f);
  spots.forEach(([x, y], i) => { const k = n === 0 ? 0 : i % 3 === 0 && n === 2 ? 2 : i % (n + 1) ? 1 : 0, m = imp(k, M.lit(x, y)); m.g.position.set(x, 0, y); scene.add(m.g); imps.push({ x, y, k, m, hp: L.hp + (k - n) * 12, a: rand() * 6, t: rand() * 5, mode: 'wait', hold: 0, cool: 1 + rand(), pain: 0, vx: 0, vy: 0 }); });
  const put = (kind, x, y) => { const o = kind === 'flask' ? flask() : shellBox(); o.position.set(x, .05, y); scene.add(o); things.push({ kind, x, y, o }); };
  L.health.forEach(p => put('flask', ...p)); L.shells.forEach(p => put('shells', ...p)); for (const f of free.slice(-3 - n)) if (things.every(t => Math.hypot(t.x - f[0], t.y - f[1]) > 1)) put(f[2] > .93 ? 'flask' : 'shells', f[0], f[1]);
  exit = gate(); exit.position.set(L.exit[0], 0, L.exit[1]); const e = L.exit; exit.rotation.y = M.at(e[0] + 1 | 0, e[1] | 0) && M.at(e[0] - 1 | 0, e[1] | 0) ? 0 : M.at(e[0] | 0, e[1] + 1 | 0) && M.at(e[0] | 0, e[1] - 1 | 0) ? Math.PI / 2 : Math.PI / 4; scene.add(exit); drop = put; look(); size();
}
let drop;
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.setSize(w, h, false); for (const [c, wide, lo, hi] of [[eye, 88, 56, 84], [handEye, 80, 48, 66]]) { c.aspect = w / h; c.fov = Math.min(hi, Math.max(lo, 2 * Math.atan(Math.tan(wide * Math.PI / 360) / c.aspect) * 180 / Math.PI)); c.updateProjectionMatrix(); } }
addEventListener('resize', size);

/* ---------- keys, mouse, thumbs ---------- */
const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, drag = { id: null, x: 0 }; let firing = false, mouse = false;
const K = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
addEventListener('keydown', e => { if (e.target.closest?.('button,a') && ['Enter', 'Space'].includes(e.code)) return; if (state === 'play') { if (K[e.code]) { keys.add(K[e.code]); e.preventDefault(); } if (e.code === 'Space') { firing = true; e.preventDefault(); } if (e.code === 'KeyP' || e.code === 'Escape') pause(); if (e.code === 'KeyR' && !e.repeat && !e.metaKey && !e.ctrlKey) start(room); } else if (!e.repeat && ['Enter', 'Space', 'KeyP'].includes(e.code)) { e.preventDefault(); $('go').click(); } });
addEventListener('keyup', e => { keys.delete(K[e.code]); if (e.code === 'Space') firing = false; }); addEventListener('blur', () => { if (state === 'play') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
const turn = (dx, dy, k) => { me.a += dx * k; me.p = Math.max(-.45, Math.min(.45, me.p - dy * k * .6)); };
cv.addEventListener('pointerdown', e => {
  if (state !== 'play') return; if (e.pointerType === 'mouse') { body.classList.remove('touch'); if (document.pointerLockElement !== cv) { lock(); drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; } if (e.button === 0) firing = true; return; }
  body.classList.add('touch'); try { cv.setPointerCapture(e.pointerId); } catch {} if (e.clientX < innerWidth * .45 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; const s = $('stick'); s.style.left = e.clientX - 64 + 'px'; s.style.bottom = innerHeight - e.clientY - 64 + 'px'; } else { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }
});
addEventListener('pointermove', e => {
  if (state !== 'play') return; if (document.pointerLockElement === cv) { turn(e.movementX, e.movementY, .0023); return; }
  if (e.pointerId === stick.id) { const dx = (e.clientX - stick.ox) / 52, dy = (e.clientY - stick.oy) / 52, l = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = dy / l; $('stick').firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; } else if (e.pointerId === drag.id) { turn(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === 'mouse' ? .004 : .0075); drag.x = e.clientX; drag.y = e.clientY; }
});
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').removeAttribute('style'); $('stick').firstElementChild.style.transform = ''; } if (e.pointerId === drag.id) drag.id = null; if (e.pointerType === 'mouse') firing = false; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
// the fire button also turns you, so one thumb can aim and shoot
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); firing = true; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) $('fire').addEventListener(n, () => firing = false);
function lock() { if (body.classList.contains('touch') || !cv.requestPointerLock) return; try { const p = cv.requestPointerLock(); p?.catch?.(() => {}); } catch {} } let locked = false;
document.addEventListener('pointerlockchange', () => { const n = document.pointerLockElement === cv; if (locked && !n && state === 'play') pause(); locked = n; });

/* ---------- rules ---------- */
const solid = (x, y, r) => M.at(x - r | 0, y - r | 0) || M.at(x + r | 0, y - r | 0) || M.at(x - r | 0, y + r | 0) || M.at(x + r | 0, y + r | 0);
const go = (o, dx, dy, r) => { if (!solid(o.x + dx, o.y, r)) o.x += dx; if (!solid(o.x, o.y + dy, r)) o.y += dy; };
function paths() { const c = (me.y | 0) * 16 + (me.x | 0); if (c === distAt) return; distAt = c; dist = new Int16Array(256).fill(999); dist[c] = 0; const q = [c]; for (let i = 0; i < q.length; i++) for (const d of [1, -1, 16, -16]) { const k = q[i] + d; if (dist[k] === 999 && !M.at(k & 15, k >> 4)) { dist[k] = dist[q[i]] + 1; q.push(k); } } }
const near = o => Math.max(.12, 1 - Math.hypot(o.x - me.x, o.y - me.y) / 11);
function shoot() {
  if (me.wait > 0) return; if (!me.shells) { me.wait = .35; play('empty'); say('Out of shells!'); return; }
  me.shells--; me.wait = .82; me.kick = 1; shots++; play('shot'); pop.intensity = 4.5; handPop.intensity = 3; paths(); for (const m of imps) if (m.mode === 'wait' && dist[(m.y | 0) * 16 + (m.x | 0)] < 9) wakeImp(m);
  // a little help with aiming, more of it for thumbs
  let a = me.a, bestD = body.classList.contains('touch') ? .2 : .06; for (const m of imps) if (m.mode !== 'gone' && M.clear(me.x, me.y, m.x, m.y)) { const d = Math.atan2(Math.sin(Math.atan2(m.y - me.y, m.x - me.x) - me.a), Math.cos(Math.atan2(m.y - me.y, m.x - me.x) - me.a)); if (Math.abs(d) < Math.abs(bestD)) { bestD = d; a = me.a + d; } }
  let any = 0; const got = new Map(); for (let i = 0; i < 8; i++) { const b = a + (i - 3.5) * .026 + (Math.random() - .5) * .02, c = Math.cos(b), s = Math.sin(b); let w = 0; while (w < 20 && !M.at(me.x + c * w | 0, me.y + s * w | 0)) w += .03; let hit = null; for (const m of imps) { if (m.mode === 'gone') continue; const t = (m.x - me.x) * c + (m.y - me.y) * s, o = Math.abs((m.x - me.x) * s - (m.y - me.y) * c); if (t > 0 && t < w && o < .24 * (1 + m.k * .08)) { w = t; hit = m; } } const h = .5 + Math.tan(me.p) * w + (Math.random() - .5) * .05 * w; if (hit) { got.set(hit, (got.get(hit) || 0) + 1); any = 1; burst(me.x + c * (w - .15), .3 + Math.random() * .3, me.y + s * (w - .15), 5, 0xffb040, .8); } else burst(me.x + c * (w - .05), Math.max(.05, Math.min(TALL - .05, h)), me.y + s * (w - .05), 4, 0xffd9a0, .7); }
  for (const [m, n] of got) { m.hp -= n * 8; m.pain = .28; m.vx += Math.cos(a) * n * .35; m.vy += Math.sin(a) * n * .35; wakeImp(m, 1); if (m.hp <= 0) { m.mode = 'gone'; m.hold = 0; kills++; play('poof', near(m)); burst(m.x, .4, m.y, 90, 0xff7a20, 1.7); burst(m.x, .4, m.y, 40, m.m.color, 1.4); if (Math.random() < .55 || me.shells < 4) setTimeout(() => state === 'play' && imps.includes(m) && drop('few', m.x, m.y), 450); if (kills === imps.length) say('That was the last imp. Find the gate!'); } else play('yelp', near(m)); }
  if (any) { const x = $('aim').classList; x.add('hit'); setTimeout(() => x.remove('hit'), 130); }
}
function wakeImp(m, sure) { if (m.mode === 'wait') { m.mode = 'hunt'; m.hold = sure ? 0 : .3; play('growl', near(m)); } }
function hurt(n, x, y) { if (state !== 'play') return; me.hp = Math.max(0, me.hp - n); me.hurt = 1; me.shake = .3; play('hurt'); if (me.hp <= 0) { play('over'); finish('dead'); } }
function thinkImp(m, dt) {
  m.t += dt; m.cool -= dt; m.pain = Math.max(0, m.pain - dt); m.vx *= Math.exp(-dt * 7); m.vy *= Math.exp(-dt * 7); go(m, m.vx * dt, m.vy * dt, .2);
  const G = m.m, dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy), sees = d < 11 && M.clear(m.x, m.y, me.x, me.y); let walk = 0;
  if (m.mode === 'gone') { m.hold += dt; const k = Math.min(1, m.hold / .45); G.g.scale.set(1 + k * .5, Math.max(.001, 1 - k), 1 + k * .5); G.flash(1 - k * .4); if (k >= 1) { scene.remove(G.g); m.dead = 1; } return; }
  if (m.mode === 'wait') { const f = Math.cos(m.a) * dx + Math.sin(m.a) * dy; if (sees && (f > 0 || d < 2.2) && d < 8) wakeImp(m); m.a += Math.sin(m.t * .7) * dt * .5; }
  else if (m.pain > .1) { /* stunned */ }
  else if (m.mode === 'hunt') {
    m.hold -= dt; if (sees) m.a = Math.atan2(dy, dx); if (m.hold < 0) {
      if (d < .82 && sees) { if (m.cool < 0) { m.mode = 'claw'; m.hold = .34; } }
      else if (sees && m.k > 0 && d > 1.8 && d < 8 && m.cool < 0) { m.mode = 'throw'; m.hold = .5; play('growl', near(m) * .6); }
      else { let tx = me.x, ty = me.y; if (!sees || d > 1.4) { const c = (m.y | 0) * 16 + (m.x | 0); let b = c; for (const q of [1, -1, 16, -16]) if (dist[c + q] < dist[b]) b = c + q; if (b !== c && !(sees && !solid(m.x + dx / d * .4, m.y + dy / d * .4, .2))) { tx = (b & 15) + .5; ty = (b >> 4) + .5; } } const a = Math.atan2(ty - m.y, tx - m.x), s = [1.35, 1.5, 1.7][m.k] * (d < .7 ? 0 : 1); if (!sees) m.a = a; go(m, Math.cos(a) * s * dt, Math.sin(a) * s * dt, .2); walk = s; for (const o of imps) if (o !== m && o.mode !== 'gone') { const x = m.x - o.x, y = m.y - o.y, l = Math.hypot(x, y); if (l < .5 && l > .001) go(m, x / l * dt * 1.2, y / l * dt * 1.2, .2); } } }
  }
  else { m.hold -= dt; m.a = Math.atan2(dy, dx); if (m.hold < 0) { if (m.mode === 'claw') { if (d < 1.05 && sees) hurt(9 + m.k * 2); m.cool = .75; } else { const o = new THREE.Group(); o.add(glow(0xff6a18, .5), glow(0xffe08a, .24)); o.position.set(m.x + dx / d * .3, .5, m.y + dy / d * .3); scene.add(o); const s = 3 + m.k * .4; balls.push({ x: m.x + dx / d * .3, y: m.y + dy / d * .3, vx: dx / d * s, vy: dy / d * s, o, n: 8 + m.k * 2 }); play('ball', near(m)); m.cool = 2.4 + Math.random() * 1.6; } m.mode = 'hunt'; m.hold = .15; } }
  // the puppet
  const sw = walk ? Math.sin(m.t * 9) : 0, up = m.mode === 'claw' ? 1 - Math.abs(m.hold - .12) * 3 : 0, th = m.mode === 'throw' ? Math.min(1, (.5 - m.hold) * 3) : 0; G.g.position.set(m.x, 0, m.y); G.g.rotation.y = Math.atan2(Math.cos(m.a), Math.sin(m.a)); G.body.position.y = walk ? Math.abs(sw) * .03 : Math.sin(m.t * 2.4) * .008; G.body.rotation.x = (walk ? .16 : 0) + up * .3 - th * .2 - m.pain * 1.4; G.body.rotation.z = sw * .07; G.head.rotation.x = -up * .3 - th * .2; G.head.rotation.z = m.mode === 'wait' ? Math.sin(m.t * .9) * .2 : 0; G.legs[0].rotation.x = sw * .75; G.legs[1].rotation.x = -sw * .75; G.arms[0].rotation.x = -sw * .5 - .15 - up * 1.8 - th * 2.6; G.arms[1].rotation.x = sw * .5 - .15 - up * 1.4 - th * 2.6; const lifted = m.mode === 'hunt' ? .5 : 0; G.arms[0].rotation.z = -lifted * .4; G.arms[1].rotation.z = lifted * .4; G.jaw.scale.y = .036 + (up + th) * .02 + (m.mode === 'hunt' ? .008 : 0); G.flash(Math.max(m.pain * 3, th * .3));
}
const angle = () => Math.atan2(L.exit[1] - me.y, L.exit[0] - me.x);
function tick(dt) {
  clock += dt; me.wait -= dt; const t = (keys.has('tr') ? 1 : 0) - (keys.has('tl') ? 1 : 0); me.a += t * dt * 2.6; if (t) me.p *= Math.exp(-dt * 4);
  let f = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - stick.y, s = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + stick.x; const l = Math.max(1, Math.hypot(f, s)), c = Math.cos(me.a), n = Math.sin(me.a), tx = (c * f - n * s) / l * 3, ty = (n * f + c * s) / l * 3, k = 1 - Math.exp(-dt * 11); me.vx += (tx - me.vx) * k; me.vy += (ty - me.vy) * k; go(me, me.vx * dt, me.vy * dt, .2); me.step += Math.hypot(me.vx, me.vy) * dt;
  for (const m of imps) if (m.mode !== 'gone') { const x = me.x - m.x, y = me.y - m.y, q = Math.hypot(x, y); if (q < .48 && q > .001) go(me, x / q * (.48 - q), y / q * (.48 - q), .2); }
  if (firing) shoot(); paths(); imps.forEach(m => m.dead || thinkImp(m, dt));
  for (const b of balls) { b.x += b.vx * dt; b.y += b.vy * dt; b.o.position.set(b.x, .5, b.y); if (Math.random() < .5) burst(b.x, .5, b.y, 1, 0xff7a20, .15); if (Math.hypot(b.x - me.x, b.y - me.y) < .3) { hurt(b.n); b.off = 1; } else if (M.at(b.x | 0, b.y | 0)) b.off = 1; if (b.off) { scene.remove(b.o); burst(b.x - b.vx * .03, .5, b.y - b.vy * .03, 24, 0xff8a30, 1.1); } } balls = balls.filter(b => !b.off); if (balls[0]) { fire1.position.copy(balls[0].o.position); fire1.intensity = 2.4; } else fire1.intensity = 0;
  for (const o of things) if (!o.off && Math.hypot(o.x - me.x, o.y - me.y) < .48) { if (o.kind === 'flask') { if (me.hp >= 100) continue; me.hp = Math.min(100, me.hp + 25); play('gulp'); say('Healing potion. Tastes of cherries.'); } else { const q = o.kind === 'few' ? 2 : 6; me.shells += q; play('clink'); say(q + ' shells'); } o.off = 1; me.good = 1; scene.remove(o.o); } things = things.filter(o => !o.off);
  for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const i = (me.x | 0) + x, j = (me.y | 0) + y; if (i >= 0 && j >= 0 && i < 16 && j < 16 && (Math.max(Math.abs(x), Math.abs(y)) < 2 || M.clear(me.x, me.y, i + .5, j + .5))) seen[j * 16 + i] = 1; }
  if (Math.hypot(L.exit[0] - me.x, L.exit[1] - me.y) < .42) { play('gate'); finish('won'); }
}

/* ---------- what you see ---------- */
let T = 0, sayT = 0; const say = s => { $('say').textContent = s; $('say').classList.add('on'); sayT = 1.7; };
const put = (id, v) => { const b = $(id).firstElementChild; if (b.textContent !== String(v)) b.textContent = v; };
function look() { eye.position.set(me.x, .5 + (calm ? 0 : Math.sin(me.step * 7.5) * .014 * Math.min(1, Math.hypot(me.vx, me.vy) / 2)), me.y); eye.rotation.set(me.p + (calm ? 0 : me.kick * .035), -me.a - Math.PI / 2, calm ? 0 : (Math.random() - .5) * me.shake * .12, 'YXZ'); }
function chart() {
  const c = $('map'), g = c.getContext('2d'), S = 264, z = 26; g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip(); g.fillStyle = '#160805c8'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); g.rotate(-me.a - Math.PI / 2); g.scale(z, z); g.translate(-me.x, -me.y);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (seen[y * 16 + x]) { g.fillStyle = M.at(x, y) ? '#c2683c' : '#4a2a1ed0'; g.fillRect(x, y, 1.03, 1.03); }
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; for (const o of things) if (seen[(o.y | 0) * 16 + (o.x | 0)]) dot(o.x, o.y, .17, o.kind === 'flask' ? '#ff4a5a' : '#ffd23c'); for (const m of imps) if (m.mode !== 'gone' && m.mode !== 'wait' && seen[(m.y | 0) * 16 + (m.x | 0)]) dot(m.x, m.y, .28, '#fff'); g.restore();
  // the gate: on the map if near, else a mark on the rim
  const d = Math.hypot(L.exit[0] - me.x, L.exit[1] - me.y), a = angle() - me.a - Math.PI / 2, r = Math.min(d * z, S / 2 - 15); g.fillStyle = '#6fe3ff'; g.beginPath(); g.arc(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, 11, 0, 7); g.fill(); g.fillStyle = '#ffe9c4'; g.beginPath(); g.moveTo(S / 2, S / 2 - 15); g.lineTo(S / 2 + 11, S / 2 + 12); g.lineTo(S / 2, S / 2 + 6); g.lineTo(S / 2 - 11, S / 2 + 12); g.fill(); g.strokeStyle = '#ffe9c4'; g.lineWidth = 4; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.stroke();
}
function draw(dt) {
  T += dt; flick.value = calm ? 1 : 1 + Math.sin(T * 11) * .035 + Math.sin(T * 17.3) * .03; for (const [i, t] of M.torches.entries()) { const k = calm ? 0 : Math.sin(T * 13 + i * 2) * .5 + Math.sin(T * 21 + i * 5) * .5; t.f.scale.set(.125 + k * .008, .2 + k * .02, 1); t.f.material.rotation = k * .06; t.g.material.opacity = .32 + k * .04; }
  exit.userData.u.t.value = T; things.forEach((o, i) => { o.o.rotation.y = T * 1.6 + i; o.o.position.y = .1 + Math.sin(T * 2.6 + i) * .03; if (o.kind === 'few') o.o.scale.setScalar(.72); });
  for (const k of ['hurt', 'good']) me[k] = Math.max(0, me[k] - dt * 2.4); me.shake = Math.max(0, me.shake - dt); me.kick = Math.max(0, me.kick - dt * 5); pop.intensity *= Math.exp(-dt * 22); handPop.intensity *= Math.exp(-dt * 22); lamp.position.set(me.x, .62, me.y); pop.position.set(me.x + Math.cos(me.a) * .4, .55, me.y + Math.sin(me.a) * .4); fly(dt);
  const h = $('hurt'); h.className = me.good > me.hurt ? 'good' : ''; h.style.opacity = state === 'dead' ? .8 : Math.max(me.hurt, me.good) * .8; if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  R.clear(); R.render(scene, eye);
  if (state === 'play' || state === 'pause') { const w = me.wait > 0 && me.shells + me.kick >= 0 ? 1 - Math.min(1, Math.max(0, me.wait / .82)) : 1, rack = w > .35 && w < .85 ? Math.sin((w - .35) / .5 * Math.PI) : 0, b = Math.min(1, Math.hypot(me.vx, me.vy) / 2) * (calm ? 0 : 1), tall = innerHeight > innerWidth; gun.pump.position.z = rack * .13; gun.g.position.set((tall ? .1 : .19) + Math.sin(me.step * 3.75) * .014 * b, -.27 + Math.abs(Math.cos(me.step * 3.75)) * .012 * b - rack * .025, -.36 + me.kick * me.kick * .13); gun.g.rotation.set(me.kick * me.kick * .22 + rack * .06, (tall ? .05 : .11), -rack * .12); gun.flash.visible = me.kick > .72; gun.flash.rotation.z = shots; const l = M.lit(me.x, me.y), m = Math.min(1.3, (l[0] + l[1] + l[2]) / 3 + .3); handLight.intensity = 1 * m; handKey.intensity = 2.6 * m; handKey.color.setRGB(M.torch[0], M.torch[1] * .8 + .2, M.torch[2] * .8 + .2); R.clearDepth(); R.render(hands, handEye);
    put('health', me.hp); put('shells', me.shells); put('left', imps.length - kills); $('health').classList.toggle('low', me.hp < 30); $('shells').classList.toggle('low', me.shells < 3); chart(); }
}

/* ---------- menus ---------- */
const time = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function menu(title, text, button, sums = []) {
  body.classList.remove('play'); $('hud').hidden = $('aim').hidden = true; $('title').textContent = title; $('title').className = title === 'Doomish' ? '' : 'small'; $('text').textContent = text; $('go').textContent = button; $('sums').replaceChildren(...sums.map(([v, n]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = v; p.append(b, n); return p; }));
  $('rooms').replaceChildren(...LEVELS.map((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i < open ? l.name + (best[i] ? ' ' + time(best[i]) : '') : l.name; b.disabled = i >= open; b.setAttribute('aria-pressed', i === room); b.onclick = () => { me = null; if (state === 'title') { build(i); menu('Doomish', $('text').textContent, 'Play'); } else start(i); }; return b; }));
  $('how').textContent = body.classList.contains('touch') ? 'Left thumb walks, right thumb looks around. Hold the red button to fire.' : 'W A S D or the up and down arrows walk, the mouse or the side arrows turn. Click or Space fires. P pauses.'; $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', !quiet);
}
function run() { state = 'play'; body.classList.add('play'); $('hud').hidden = $('aim').hidden = false; keys.clear(); firing = false; stick.id = drag.id = null; stick.x = stick.y = 0; document.activeElement?.blur(); lock(); }
function start(n) { wake(); mute(quiet); build(n); run(); say(L.name); }
function finish(how) {
  state = how; if (document.pointerLockElement) document.exitPointerLock(); const sums = [[time(clock), 'Time'], [`${kills} of ${imps.length}`, 'Imps']];
  if (how === 'won') { won = true; if (!best[room] || clock < best[room]) { best[room] = Math.floor(clock); save('best', best); } open = Math.max(open, Math.min(3, room + 2)); save('open', open); if (room < 2) menu('Out alive', kills === imps.length ? 'Not a single imp left behind you.' : 'A few imps are still in there, waving.', 'On to ' + LEVELS[room + 1].name, sums); else menu('You made it!', 'Fresh air, a big moon, and no more imps. You beat all three mazes.', 'Play again', sums); }
  else menu('The imps got you', 'Tip: shoot, then step back while the gun reloads.', 'Try again', sums);
}
function pause() { state = 'pause'; if (document.pointerLockElement) document.exitPointerLock(); menu('Paused', '', 'Carry on'); }
$('stop').onclick = pause; $('go').onclick = () => { wake(); mute(quiet); if (state === 'pause') run(); else if (state === 'won') { const n = (room + 1) % 3; if (!n) me = null; start(n); } else start(room); };
$('sound').onclick = () => { quiet = !quiet; save('quiet', quiet); wake(); mute(quiet); $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', !quiet); };
let last = 0; function frame(now) { requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (state === 'play') { for (let r = dt; r > 0 && state === 'play'; r -= .017) tick(Math.min(r, .017)); look(); } else if (state === 'title') { me.a += dt * (calm ? 0 : .1); look(); imps.forEach(m => m.dead || (m.t += dt)); } if (state !== 'pause' || dt === 0) draw(state === 'pause' ? 0 : dt); music(room, state === 'play' && !quiet); }
room = Math.min(open - 1, 2); build(room); menu('Doomish', 'Three mazes, one shotgun, and a lot of grumpy imps. Find the blue gate.', 'Play'); requestAnimationFrame(frame);
