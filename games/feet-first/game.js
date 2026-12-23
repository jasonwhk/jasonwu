import * as THREE from 'three';
import { make, pilot, POLES, STEP, wrap, BODY } from './engine.js';
import { LEVELS, ACTS } from './levels.js';
import { Cat, FRONT, BACK, blend } from './cat.js';
import { SCENES, props, points, V } from './stage.js';

const $ = id => document.getElementById(id), RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = p => p * p * (3 - 2 * p);
const calmEyes = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, far: 0, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('feet-first') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('feet-first', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, air, airF;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    if (!air) {
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; airF = ac.createBiquadFilter(); airF.type = 'bandpass'; airF.Q.value = 1.4; air = ac.createGain(); air.gain.value = 0; s.connect(airF).connect(air).connect(ac.destination); s.start(); wake.noise = b;
    }
  } catch {}
}
const hush = (v, f = 400) => { if (air) { air.gain.setTargetAtTime(save.sound ? v : 0, ac.currentTime, .06); airF.frequency.setTargetAtTime(f, ac.currentTime, .06); } };
function tone(f, at = 0, len = .3, type = 'triangle', vol = .15, to) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .01); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
function puff(len, f, vol, q = .7) { if (!ac || !save.sound || !wake.noise) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = wake.noise; b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * .2, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random()); s.stop(t + len); }
function meow(sad) {
  if (!ac || !save.sound) return; const t = ac.currentTime + .05, L = sad ? .7 : .5, o = ac.createOscillator(), b = ac.createBiquadFilter(), v = ac.createGain(); o.type = 'sawtooth'; b.type = 'bandpass'; b.Q.value = 3;
  o.frequency.setValueAtTime(sad ? 620 : 520, t); o.frequency.linearRampToValueAtTime(sad ? 700 : 860, t + L * .35); o.frequency.linearRampToValueAtTime(sad ? 330 : 600, t + L);
  b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(2300, t + L * .4); b.frequency.linearRampToValueAtTime(800, t + L); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.2, t + .07); v.gain.linearRampToValueAtTime(.14, t + L * .6); v.gain.linearRampToValueAtTime(0, t + L); o.connect(b).connect(v).connect(ac.destination); o.start(t); o.stop(t + L);
}

/* ---------- Drawing set-up ---------- */
const cv = $('view'), gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); gl.autoClear = false; gl.setClearColor(0, 0);
const cam = new THREE.PerspectiveCamera(30, 1, .5, 140), cat = new Cat(), ghost = new Cat(true);
const UP = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)), SIDE = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1)), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
for (const c of [cat, ghost]) c.root.matrixAutoUpdate = false;
const scenes = {}; let S;
function stageFor(name) {
  if (!scenes[name]) {
    const s = SCENES[name](); s.scene = new THREE.Scene(); s.scene.add(s.g, new THREE.HemisphereLight(...s.hemi)); const d = new THREE.DirectionalLight(s.sunC, s.sunI); d.position.set(...s.sun).multiplyScalar(20); s.scene.add(d); s.extra = new THREE.Group(); s.scene.add(s.extra); scenes[name] = s;
  }
  S = scenes[name]; S.extra.clear(); S.scene.add(cat.root); cat.sun.set(...S.sun).normalize(); cat.dark.set(S.dark); $('stage').style.background = S.sky;
}
/* The second view: a pale cat that shows how she will arrive */
const mini = new THREE.Scene(), miniCam = new THREE.PerspectiveCamera(30, 1, .5, 60), floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshBasicMaterial({ color: '#1fa9c4' })), miniHoop = props.shadow(1); mini.add(ghost.root, floor); miniCam.position.set(0, 0, 14.5);
{ const h = new THREE.Mesh(new THREE.TorusGeometry(1.75, .13, 8, 40).rotateX(Math.PI / 2 - .3), new THREE.MeshBasicMaterial({ color: '#ffb400' })); mini.add(h); mini.hoop = h; }

let W = 1, H = 1; const eye = { x: 0, y: 0, fresh: true };
function size() { const r = $('stage').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(W, H, false); if (sim) draw(0); }
function aim(x, y, dt) {
  const [sw, sh] = S.see, asp = W / H, t = Math.tan(15 * RAD), d = Math.max(sh / 2 / t, sw / 2 / t / asp), f = V(...(L.tool === 'wheel' ? [7.5, 1.7, 11] : S.from)).normalize().multiplyScalar(d), k = eye.fresh ? 1 : 1 - Math.exp(-dt * 9); eye.fresh = false;
  eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k; cam.aspect = asp; cam.position.set(eye.x + S.look[0] + f.x, eye.y + S.look[1] + f.y, S.look[2] + f.z); cam.lookAt(eye.x + S.look[0], eye.y + S.look[1], S.look[2]); cam.updateProjectionMatrix();
}

/* Drops, confetti and hay */
const bits = []; const bitGeo = new THREE.PlaneGeometry(.16, .16);
function burst(n, at, cols, up = 7, wide = 4, g = 14, shape = 1) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(bitGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide })); m.position.set(at[0] + (Math.random() - .5) * wide * .3, at[1], at[2] + (Math.random() - .5)); m.scale.set(shape, 1, 1).multiplyScalar(.7 + Math.random()); m.rotation.z = Math.random() * 6; S.scene.add(m); bits.push({ m, v: [(Math.random() - .5) * wide * 1.6, up * (.4 + Math.random() * .7), (Math.random() - .2) * wide * .7], g, t: 0, s: S.scene, r: Math.random() * 8 - 4 }); } }
function moveBits(dt) { for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; b.v[1] -= b.g * dt; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += b.v[2] * dt; b.m.rotation.x += b.r * dt; b.m.rotation.z += b.r * dt; if (b.t > 2.6 || b.s !== S.scene) { b.s.remove(b.m); b.m.material.dispose(); bits.splice(i, 1); } } }
const PARTY = ['#ffd23f', '#ff5a4e', '#22a08e', '#ff8fb0', '#6fc3e8', '#fff'];

/* ---------- The level ---------- */
let L, sim, mode, auto, hinted = 0, pole, post, clock = 0, keyed = {}, X = {}, noteT = 0, seen = 0, righted, mood = 'calm', legsUsed;
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#ff9a3c' : 'none'}" stroke="${i < n ? '#b5501b' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .45}"/>`).join('') + '</svg>';
const say = t => { $('msg').textContent = t; };
function note(t, good, hold = 1.4) { $('note').textContent = t; $('note').classList.toggle('good', !!good); noteT = t ? hold : 0; }

function start(n, replay) {
  save.at = clamp(n | 0, 0, LEVELS.length - 1); keep(); const same = L === LEVELS[save.at]; L = LEVELS[save.at]; if (!same) { hinted = 0; pole = L.picks ? 'short' : L.pole; }
  auto = null; if (!replay || !same) say(L.say); fresh();
  $('name').innerHTML = `<span>${save.at + 1}. ${L.t}</span>`; if (L.endless) { if (save.far) $('name').innerHTML += `<span>Best ${save.far} m</span>`; } else $('name').innerHTML += starRow(save.stars[save.at] || 0);
  buttons();
}
function fresh() {
  sim = make(L, pole, L.endless ? 1 + Math.random() * 9 : 1); mode = L.scene === 'space' ? 'run' : 'ready'; post = 0; seen = 0; righted = false; mood = 'calm'; note(''); eye.fresh = true; keyed = {};
  stageFor(L.scene); props3d(); hush(0); document.querySelectorAll('.down').forEach(b => b.classList.remove('down'));
}
/* What stands around her in this level */
function props3d() {
  X = {}; const E = S.extra, put = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); E.add(o); return o; };
  const wear = X.wear = L.scene === 'ice' ? props.scarf() : L.scene === 'space' ? props.helmet() : L.scene === 'dive' ? props.cap() : L.scene === 'wire' ? props.bow() : props.scarf('#2b62b8'); wear.matrixAutoUpdate = false; E.add(wear);
  if (L.scene === 'ice') {
    X.shadow = put(props.shadow(1.1), 0, .05); if (L.snow) X.balls = [put(props.snowball()), put(props.snowball())];
    X.blades = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .5, .05), new THREE.MeshLambertMaterial({ color: '#e6eef5' })); b.matrixAutoUpdate = false; E.add(b); return b; });
    if (L.marks) { const as = [...new Set(L.marks.map(m => m.a))]; X.photo = {}; as.forEach((a, i) => { const p = put(props.photographer(['#ff5a4e', '#ffb400', '#2b62b8'][i % 3]), Math.sin(a * RAD) * 3.4, 0, Math.cos(a * RAD) * 3.4); p.rotation.y = a * RAD + Math.PI; X.photo[a] = p; });
      X.wedge = put(props.wedge(L.marks[0].tol), 0, .06); X.timer = put(props.timer(), 0, .08); if (!L.blind) X.arrow = put(props.arrow(), 0, .1); }
  }
  if (S.hoop) { const m = L.marks.find(q => q.open); S.hoop.visible = !!m; if (m) { const p = divePath(m.t); S.hoop.position.set(p[0], p[1], 0); } }
  if (L.kind === 'turn') { X.curls = ['#ffd23f', '#ff5a4e'].map(c => { const q = props.curl(c); q.scale.setScalar(1); E.add(q); return q; }); if (L.tool === 'wheel') X.wheel = put(props.wheel()); }
  if (L.scene === 'fall' && L.push) { X.parrot = put(parrot(), -2.6, S.top + 1.6, 1); }
  if (L.scene === 'wire') { X.pole = put(props.pole(POLES[pole])); X.bird = put(props.pigeon()); X.bird.visible = false; const flat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }); X.dot = put(new THREE.Mesh(new THREE.CircleGeometry(.17, 20), flat('#ff3b30'))); X.rim = put(new THREE.Mesh(new THREE.CircleGeometry(.23, 20), flat('#fff'))); X.plumb = put(new THREE.Mesh(new THREE.PlaneGeometry(.06, 1), flat('#ff3b30'))); X.dot.renderOrder = 12; X.rim.renderOrder = 11; X.plumb.renderOrder = 10;
    X.gust = []; for (let i = 0; i < 12; i++) { const q = put(new THREE.Mesh(new THREE.PlaneGeometry(1.3, .045), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })), (Math.random() - .5) * 9, Math.random() * 6 - 1.5, 1.6 + Math.random()); X.gust.push(q); } }
}
function parrot() { const g = props.pigeon(); g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.color.set('#7dffa0'); } }); g.scale.setScalar(1.7); return g; }

function buttons() {
  const over = mode === 'over', watch = !!auto; document.body.classList.toggle('over', over); document.body.classList.toggle('two', L.kind === 'turn' && L.tool !== 'wheel' && !L.push);
  $('go').hidden = mode !== 'ready'; $('go').textContent = { ice: 'Start spinning', dive: 'Jump', fall: 'Let go', wire: 'Walk' }[L.scene];
  const live = mode === 'run' || mode === 'post';
  $('hold').hidden = !(live && L.kind === 'spin'); $('hold').textContent = L.verb || ''; $('hold').disabled = watch;
  $('turn').hidden = !live || L.kind === 'spin' || L.push; $('legs').hidden = !live || L.kind !== 'turn' || L.tool === 'wheel'; $('end').hidden = !over; $('picks').hidden = !(L.picks && mode === 'ready');
  const words = L.kind === 'wire' ? ['Dip pole left', 'Dip pole right'] : L.tool === 'wheel' ? ['Wheel away', 'Wheel toward you'] : L.tool === 'tail' ? ['Whirl tail away', 'Whirl tail toward you'] : ['Twist front away', 'Twist front toward you'];
  const icons = L.kind === 'wire' ? ['<path d="M25 7L5 21M5 12V21H14"/>', '<path d="M3 7L23 21M23 12V21H14"/>'] : ['<path d="M4 20A10 10 0 0 1 24 17M17 13L24 18L27 10"/>', '<path d="M24 20A10 10 0 0 0 4 17M11 13L4 18L1 10"/>'];
  document.querySelectorAll('#turn button').forEach((b, i) => { b.disabled = watch; b.innerHTML = `<svg viewBox="0 0 28 28" aria-hidden="true">${icons[i]}</svg><span>${words[i]}</span>`; }); legButtons();
  if (L.picks) $('picks').innerHTML = L.picks.map(p => `<button data-pole="${p}" aria-pressed="${p === pole}"><svg viewBox="0 0 74 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="${{ short: 'M22 9H52', long: 'M3 9H71', low: 'M8 22C14 2 60 2 66 22' }[p]}"/><circle cx="37" cy="${p === 'low' ? 7 : 9}" r="3" fill="currentColor"/>${p === 'low' ? '<circle cx="8" cy="22" r="4" fill="currentColor"/><circle cx="66" cy="22" r="4" fill="currentColor"/>' : ''}</svg>${POLES[p].name}</button>`).join('');
  $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = watch || L.endless && hinted > 0; $('reset').disabled = mode === 'ready' && !watch;
  if (over) { const won = sim.status === 'won'; $('again').textContent = won || L.endless ? 'Play again' : 'All levels'; $('next').textContent = !won ? 'Try again' : save.at < LEVELS.length - 1 ? 'Next level' : 'All levels'; }
}
function legButtons() {
  if (L.kind !== 'turn') return;
  document.querySelectorAll('#legs button').forEach(b => { const i = +b.dataset.leg, inn = !!sim.legs[i], t = `${i ? 'Back' : 'Front'} paws ${inn ? 'in' : 'out'}`; if (b.dataset.t !== t) { b.dataset.t = t; b.setAttribute('aria-pressed', inn); b.innerHTML = `<svg viewBox="0 0 40 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9H36" stroke-width="10"/><path d="${inn ? 'M14 13L9 20L17 22M26 13L21 20L29 22' : 'M13 13L10 29M27 13L30 29'}"/></svg><span>${t}</span>`; } b.disabled = !!auto; });
}

/* ---------- Input ---------- */
function press(b, on) { b.classList.toggle('down', on); }
function hold(v) { if (auto || L.kind !== 'spin') return; if (v) wake(); sim.hold = v && mode === 'run'; press($('hold'), v); }
const downPads = new Set();
function pad(d, on) { if (auto || L.kind === 'spin') return; if (on) { wake(); downPads.add(d); } else downPads.delete(d); const both = downPads.size === 2, v = mode === 'run' ? both ? d : [...downPads][0] || 0 : 0; sim.press(v); document.querySelectorAll('#turn button').forEach(b => press(b, downPads.has(+b.dataset.pad))); }
function leg(i) { if (auto || mode !== 'run' || L.kind !== 'turn' || L.tool === 'wheel') return; wake(); sim.leg(i); tone(sim.legs[i] ? 520 : 390, 0, .09, 'sine', .1); legButtons(); }
$('hold').onpointerdown = e => { e.preventDefault(); try { $('hold').setPointerCapture(e.pointerId); } catch {} hold(true); };
for (const k of ['onpointerup', 'onpointercancel', 'onlostpointercapture']) $('hold')[k] = () => hold(false);
document.querySelectorAll('#turn button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} pad(+b.dataset.pad, true); }; for (const k of ['onpointerup', 'onpointercancel', 'onlostpointercapture']) b[k] = () => pad(+b.dataset.pad, false); });
document.querySelectorAll('#legs button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); leg(+b.dataset.leg); }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) leg(+b.dataset.leg); } }; });
document.oncontextmenu = e => { if (e.target.closest('#pads')) e.preventDefault(); };
$('picks').onclick = e => { const b = e.target.closest('button'); if (!b) return; pole = b.dataset.pole; fresh(); buttons(); $('picks').querySelector(`[data-pole=${pole}]`).focus({ preventScroll: true }); };
function go() { if (mode !== 'ready') return; wake(); mode = 'run'; if (L.scene === 'dive') tone(180, 0, .35, 'triangle', .2, 320); if (L.scene === 'fall') meow(true); buttons(); }
$('go').onclick = go;
$('reset').onclick = () => { wake(); start(save.at); };
$('again').onclick = () => { if (sim.status !== 'won' && !L.endless) return openLevels(); start(save.at); };
$('next').onclick = () => { wake(); if (sim.status !== 'won') return start(save.at, false); if (save.at < LEVELS.length - 1) start(save.at + 1); else openLevels(); };
$('hint').onclick = () => { wake(); if (!hinted) { hinted = 1; say(L.hint); if (mode === 'over') { start(save.at); say(L.hint); } buttons(); return; } if (L.picks) pole = 'low'; fresh(); say(L.hint); auto = pilot(sim); mode = 'run'; buttons(); note('Watch how it goes', false, 2.5); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); if (save.sound) { wake(); tone(660); } else hush(0); sound(); };
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
onkeydown = e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), onB = e.target.closest?.('button, a');
  if (k === ' ') { if (onB && onB.id !== 'hold' && onB.id !== 'go') return; e.preventDefault(); if (e.repeat) return; if (mode === 'ready') go(); else if (mode === 'over') $('next').click(); else hold(true); }
  else if (k === 'enter' && onB?.id === 'hold') { e.preventDefault(); if (!e.repeat) hold(true); }
  else if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); if (!e.repeat) pad(k === 'arrowleft' ? -1 : 1, true); } else if (k === 'f' && !e.repeat) leg(0); else if (k === 'b' && !e.repeat) leg(1); else if (k === 'r') $('reset').click();
};
onkeyup = e => { const k = e.key.toLowerCase(); if (k === ' ' || k === 'enter') hold(false); else if (k === 'arrowleft') pad(-1, false); else if (k === 'arrowright') pad(1, false); };
onblur = () => { hold(false); downPads.clear(); pad(0, false); };

/* ---------- Dialogs ---------- */
function openLevels() {
  let act = -1; $('list').innerHTML = LEVELS.map((q, i) => (q.act !== act ? `<h3>${ACTS[act = q.act]}</h3>` : '') + `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${i + 1}</span><span>${q.t}</span>${q.endless ? `<small>${save.far ? save.far + ' m' : ''}</small>` : starRow(save.stars[i] || 0)}</button>`).join(''); $('levels').showModal(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
$('levelsB').onclick = openLevels; $('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } };
$('helpB').onclick = () => $('help').showModal();
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; });

/* ---------- Winning and losing ---------- */
const deg = e => { const n = Math.round(Math.abs(e)); return n < 2 ? 'Spot on!' : `${n}° off`; };
const WHY = {
  over: () => L.scene === 'ice' ? 'She had already turned past the camera. Let go a little earlier.' : 'She turned too far and hit the water flat. Stretch out a little earlier.',
  under: () => L.scene === 'ice' ? 'She was not facing the camera yet. Stay pulled in a little longer.' : 'She had not turned far enough. Stay curled up a little longer.',
  curled: () => 'She was still curled up at the hoop. Let go earlier so that she can stretch out.', ring: () => 'She came to the hoop crooked. She has to be upright or upside down there.',
  twisted: () => 'She was still twisted when she landed. Twist back before the ground comes.',
  side: () => { const e = Math.round(Math.abs(wrap((sim.af + sim.ab) / 2))); return e > 120 ? 'She landed on her back in the hay. Turn her until all her paws point down.' : `She landed ${e}° off, on her side in the hay. Her paws have to point down.`; },
  fell: () => L.picks ? `The wind threw her off with the ${POLES[pole].name.toLowerCase()}. Try another one.` : 'She fell into the canal. Cats hate that. Dip the pole to the side she is falling to, and do it early.',
};
function settle() { // the moment the level is decided
  mode = 'post'; post = 0; const won = sim.status === 'won'; mood = won ? 'glad' : 'shock'; sim.hold = false; press($('hold'), false); hush(0);
  if (L.kind === 'turn' && L.T) { S.hit = true; puff(.4, 900, .4); burst(26, [cat.root.matrix.elements[12], 1.6, .6], ['#ffd76a', '#f3bb3e', '#ffe59a'], 6, 5, 14, 3); }
  if (won) { [523, 659, 784, 1047].forEach((f, i) => tone(f, .1 + i * .09, .4)); setTimeout(() => meow(false), 550); } else meow(true);
  if (won && L.scene !== 'dive') burst(46, [eye.x, eye.y + 2.6, 1], PARTY, 5, 6, 8);
}
function finish() {
  mode = 'over'; const won = sim.status === 'won', shown = !!auto; auto = null;
  if (L.endless) { const m = Math.floor(sim.x), best = m > save.far; if (best) { save.far = m; keep(); } say(`She walked ${m} metres${best && m > 5 ? ', a new best!' : `. Your best is ${save.far}.`} The longer the pole, the slower she tips, and that is all the time she gets.`); }
  else if (won) { const s = sim.stars(); if (!shown) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); } $('name').innerHTML = `<span>${save.at + 1}. ${L.t}</span>` + (shown ? starRow(save.stars[save.at] || 0) : starRow(s)); say(shown ? 'That is how it goes. Now you!' : L.fact); }
  else say(WHY[sim.why]());
  buttons(); if (won && shown) { $('next').textContent = 'Try it yourself'; $('next').onclick2 = true; }
}
{ const f = $('next').onclick; $('next').onclick = () => { if ($('next').textContent === 'Try it yourself') { wake(); return start(save.at); } f(); }; }

/* ---------- Where she is ---------- */
const LIFT = 2.12;
function divePath(t) { const T = L.marks[L.marks.length - 1].t, y0 = S.top - 1.86 + LIFT, v = 5, g = 2 * (y0 - 1.5 + v * T) / T ** 2, x = -2.5 + 2.7 * Math.min(1, t / (T * .7)); if (t <= T) return [x, y0 + v * t - g * t * t / 2]; const q = t - T; return [x, 1.5 - 4.3 * (1 - Math.exp(-q * 2.6))]; }
const HAY = 2.72, fallY = t => HAY + (S.top - 1) * (L.high || 1) * (1 - Math.min(1, t / L.T) ** 1.5);
const frontOf = k => [[FRONT.wide, FRONT.hug], [FRONT.reach, FRONT.knees], [FRONT.stand, FRONT.tuck]][k];

function place(dt) {
  const t = clock, o = { tail: { side: Math.sin(t * 1.7) * .35, lift: .85 } }; let x = 0, y = 0, shut = 0;
  if (L.scene === 'ice') {
    const p = ease(sim.p), sway = Math.min(1, sim.w / 300); o.nod = 1; o.front = [0, 1].map(() => blend(FRONT.wide, FRONT.hug, p)); o.back = [BACK.leg, blend(BACK.kick, BACK.leg, p)]; o.tail = { side: -.3 - .9 * sway * (1 - p), lift: .75 };
    cat.pose(o); cat.root.matrix.makeRotationY(sim.a * RAD).setPosition(0, LIFT + .22, 0).multiply(UP);
    X.blades.forEach((b, i) => { const q = cat.paws[2 + i]; b.matrix.copy(cat.root.matrix).multiply(M.makeTranslation(q.x - .24, q.y - .06, q.z)); });
    if (X.balls) X.balls.forEach((b, i) => b.position.copy(cat.paws[i]).add(V(0, -.12, 0)).applyMatrix4(cat.root.matrix));
    if (X.wedge) iceMarks(); S.tick(t, dt); aim(0, 0, dt); hush(mode === 'run' ? .03 + .05 * p : 0, 700 + sim.w * 1.6);
  } else if (L.scene === 'dive') {
    const T = L.marks[L.marks.length - 1].t, u = sim.t + (mode === 'post' || mode === 'over' ? post : 0), p = ease(sim.p); [x, y] = divePath(mode === 'ready' ? 0 : u);
    if (mode === 'post' && sim.t < T - .01) y -= 0; const j = mode === 'ready' ? 1 : clamp(1 - sim.t / .4, 0, 1);
    o.nod = lerp(.55, .85, p); o.curl = 1.9 * p; o.front = [0, 1].map(() => blend(blend(FRONT.reach, FRONT.knees, p), { p: [-.9, -.05, .35], c: [-.45, 0, .5] }, j)); o.back = [0, 1].map(() => blend(BACK.straight, BACK.curl, p)); o.tail = { side: 0, lift: .25 + .3 * p }; cat.pose(o);
    let a = sim.a; if (post && sim.t >= T) a += sim.w * .3 * (1 - Math.exp(-post * 3)); cat.root.matrix.makeRotationZ(-a * RAD).setPosition(x, y, 0).multiply(SIDE);
    S.tick(t); if (mode === 'run' || mode === 'post') { /* splash once */ if (!X.wet && y < .9) { X.wet = true; const e = sim.status === 'won' ? sim.stars() : 0; burst(e === 3 ? 22 : e ? 40 : 90, [x, .2, .6], ['#e6fbff', '#8be0ea', '#fff'], e === 3 ? 6 : 9, e === 3 ? 1.6 : 5); puff(e === 3 ? .35 : .9, e === 3 ? 1400 : 2600, .5); } }
    aim(x * .35 + .35, Math.max(y, 1.7), dt); hush(mode === 'run' ? .02 + .1 * u / T : 0, 400 + 500 * u / T);
  } else if (L.kind === 'turn') {
    const land = L.T && sim.t >= L.T; if (L.scene === 'fall') { y = mode === 'ready' ? fallY(0) + Math.sin(t * 3) * .05 : fallY(sim.t); }
    const hit = land ? Math.exp(-post * 6) * Math.sin(post * 16) * .22 : 0;
    const legs = i => { const q = ease(land && sim.status === 'won' ? 0 : i ? sim.pb : sim.pf), A = i ? BACK : FRONT; let v = blend(A.stand, A.tuck, q); if (L.tool === 'wheel') v = i ? blend(A.stand, A.tuck, .25) : { p: [-.32, -1.5, .1], c: [.05, -.9, .42] }; const w = !land && !q ? Math.sin(t * 5 + i * 2) * .06 : 0; return [0, 1].map(m => ({ p: [v.p[0] + w * (m ? 1 : -1), v.p[1], v.p[2]], c: v.c })); };
    Object.assign(o, { af: sim.af, ab: sim.ab, front: legs(0), back: legs(1), nod: 0, tail: { side: Math.sin(t * 2) * .3, lift: L.tool === 'tail' ? .75 : .8, whirl: L.tool === 'tail' ? sim.spin : 0 } });
    if (land && sim.status !== 'won') { const e = wrap((sim.af + sim.ab) / 2), lean = clamp(Math.abs(e) / 90, 0, 1); y -= lean * .95; }
    cat.pose(o); cat.root.matrix.makeTranslation(0, y - hit + (L.scene === 'space' ? Math.sin(t * .8) * .06 : 0), 0);
    if (X.wheel) { const c = V(.3, -1.75, 0).applyAxisAngle(V(1, 0, 0), sim.ab * RAD); X.wheel.position.copy(c); X.wheel.rotation.x = (sim.ab + sim.spin) * RAD; }
    [[sim.wf, .74, sim.af], [sim.wb, -.72, sim.ab]].forEach(([w, px, a], i) => { const q = X.curls[i], v = mode === 'run' && L.tool !== 'wheel' ? w : 0; q.sweep(clamp(v / 85, -2.6, 2.6)); q.position.set(px, y, 0); q.rotation.set(0, Math.PI / 2, 0); q.scale.multiplyScalar(1); const k = 1.72; q.scale.set(-k, k * Math.sign(q.scale.y || 1), k); q.rotation.set(0, Math.PI / 2, 0); });
    if (S.wind) { const v = mode === 'run' ? 10 + 16 * sim.t / L.T : 0; S.wind.visible = v > 0; S.wind.position.set(0, y, 0); for (const m of S.wind.children) { m.position.y += v * dt; if (m.position.y > 6) m.position.y -= 12; } hush(v ? .02 + .12 * sim.t / L.T : 0, 300 + 600 * sim.t / L.T); }
    else hush(L.tool === 'wheel' ? Math.min(.06, Math.abs(sim.W) / 14000) : 0, 200 + Math.abs(sim.W));
    S.tick(t, dt); aim(0, L.scene === 'fall' ? Math.max(y - .1, 3.1) : 0, dt);
  } else wirePlace(o, t, dt);
  /* clothes */
  M.copy(cat.root.matrix); if (L.scene === 'dive') M.multiply(cat.head.matrix); else if (L.scene === 'space') M.multiply(cat.head.matrix); else M.multiply(M2.copy(cat.chest).multiply(new THREE.Matrix4().makeTranslation(.3, L.scene === 'fall' ? .12 : 0, 0))); X.wear.matrix.copy(M);
  cat.look(mood === 'calm' && mode === 'run' && (L.scene === 'fall' && !righted) ? 'shock' : mood, t);
}
function iceMarks() {
  const m = sim.mark || L.marks[L.marks.length - 1], prev = sim.n ? L.marks[sim.n - 1].t : 0, on = mode === 'run' || mode === 'ready', left = clamp((m.t - sim.t) / (m.t - prev), 0, 1); X.wedge.visible = X.timer.visible = on;
  X.wedge.rotation.y = m.a * RAD; X.timer.position.set(Math.sin(m.a * RAD) * 3.4, .09, Math.cos(m.a * RAD) * 3.4); X.timer.scale.setScalar(.75 + 1.5 * left);
  for (const a in X.photo) X.photo[a].bulb.scale.setScalar(+a === m.a && on ? 1.25 + .3 * Math.sin(clock * 9) : .8);
  if (X.arrow) { X.arrow.visible = on; const f = sim.forecast(); X.arrow.rotation.y = f * RAD; X.arrow.material.color.set(Math.abs(wrap(f - m.a)) < m.tol ? '#0f9d6c' : '#ff5a4e'); }
}
function wirePlace(o, t, dt) {
  const P = sim.pole, walk = mode === 'run' ? sim.x * 3.4 : 0, fell = sim.status === 'lost', drop = fell ? post : 0; let a = sim.a + Math.sign(sim.a) * Math.min(150, drop * 160), y = -9 * drop * drop + (fell ? drop * 1.5 : 0);
  o.nod = 1; const b = sim.b, k = Math.sin(b * RAD) * .74; o.front = [1, -1].map(m => fell ? blend(FRONT.carry, FRONT.wide, Math.min(1, drop * 4)) : { p: [FRONT.carry.p[0] + m * k, FRONT.carry.p[1], FRONT.carry.p[2]], c: [FRONT.carry.c[0] + m * k * .4, FRONT.carry.c[1], FRONT.carry.c[2]] });
  o.back = [0, 1].map(i => { const s = mode === 'run' ? Math.sin(walk + i * Math.PI) : i ? .25 : -.25, l = mode === 'run' ? Math.max(0, Math.cos(walk + i * Math.PI)) : 0; return { p: [-1.3 + l * .4, -.05 - s * .42 + .05, -.2], c: [-.6 + l * .2, -.12 - s * .1 - l * .4, 0] }; }); o.tail = { side: clamp(sim.w / 40, -1, 1) + Math.sin(t * 2) * .2, lift: .8 };
  cat.pose(o); const R = M.makeRotationZ(-a * RAD); cat.root.matrix.copy(R).multiply(M2.makeTranslation(0, LIFT, 0)).multiply(UP); cat.root.matrix.elements[13] += y; if (fell) cat.root.matrix.elements[12] += Math.sign(sim.a) * drop * 2;
  const grip = V(0, LIFT + .28, .7).applyMatrix4(R); X.pole.position.set(grip.x + (fell ? -Math.sign(sim.a) * drop * 2 : 0), grip.y + y * 1.1, grip.z); X.pole.rotation.z = -(sim.a + b) * RAD - drop * 2;
  const B = L.bird && L.bird.find(q => sim.t > q.t - 1.2 && sim.t < q.t + q.len + 1.2); X.bird.visible = !!B && !fell; if (B) { const into = clamp((sim.t - B.t + 1.2) / 1.2, 0, 1), out = clamp((sim.t - B.t - B.len) / 1.2, 0, 1), f = (1 - into) + out, c = -(sim.a + b) * RAD, h = P.half * 1.18 * .95 * B.side; X.bird.position.set(grip.x + Math.cos(c) * h + f * B.side * 4, grip.y + Math.sin(c) * h + .08 + f * 3.4 + (f ? Math.abs(Math.sin(t * 16)) * .16 : 0), .7); X.bird.rotation.y = B.side > 0 ? Math.PI : 0; }
  const hc = (1 + P.m * P.h) / (1 + P.m) * 2, d = V(0, hc, 1.25).applyMatrix4(M.makeRotationZ(-sim.a * RAD)), show = mode !== 'over' && !fell; for (const q of [X.dot, X.rim, X.plumb]) q.visible = show; X.dot.position.copy(d); X.rim.position.copy(d); X.rim.position.z -= .01; X.plumb.position.set(d.x, d.y / 2, d.z - .02); X.plumb.scale.y = Math.abs(d.y) || .01;
  const wind = mode === 'run' ? sim.wind : 0; for (const q of X.gust) { q.position.x += clamp(wind * .35, -16, 16) * dt; if (Math.abs(q.position.x) > 5) q.position.x = -Math.sign(q.position.x) * 4.9; q.material.opacity = clamp(Math.abs(wind) / 40, 0, .7); }
  S.walk(sim.x, L.endless ? 1e9 : L.far); if (fell && !X.wet && drop > .75) { X.wet = true; puff(.7, 1800, .4); } aim(0, 1.15, dt); hush(mode === 'run' ? .015 + Math.min(.12, Math.abs(wind) / 500) : 0, 350 + Math.abs(wind) * 5);
}

/* The second view */
function insetView() {
  const m = L.kind === 'spin' ? L.scene === 'dive' && !L.blind && sim.mark : L.push && { ground: true }, on = !!m && (mode === 'run' || mode === 'ready'), box = $('inset'); box.hidden = !on; if (!on) return;
  const cap = m.ground ? 'On the ground' : m.open ? 'In the hoop' : 'At the water'; if (box.firstChild.textContent !== cap) box.firstChild.textContent = cap; const f = sim.forecast(); mini.hoop.visible = !!m.open; floor.visible = !m.open;
  if (m.ground) { ghost.pose({ af: f, ab: f, nod: 0, tail: { lift: .7, side: 0 } }); ghost.root.matrix.identity(); floor.material.color.set('#f3bb3e'); floor.position.set(0, -6.5, -2); miniCam.position.set(3.6, 1.2, 9); }
  else { ghost.pose({ nod: .55, front: [FRONT.reach, FRONT.reach], back: [BACK.straight, BACK.straight], tail: { lift: .25, side: 0 } }); ghost.root.matrix.makeRotationZ(-f * RAD).multiply(SIDE); floor.material.color.set('#1fa9c4'); floor.position.set(0, -7, 0); miniCam.position.set(0, 0, 11); }
  miniCam.lookAt(0, 0, 0); const s = $('stage').getBoundingClientRect(), r = box.getBoundingClientRect(), x = r.left - s.left + 6, y = r.top - s.top + 6, w = r.width - 12, h = r.height - 32; miniCam.aspect = w / h; miniCam.updateProjectionMatrix();
  gl.setScissorTest(true); gl.setViewport(x, H - y - h, w, h); gl.setScissor(x, H - y - h, w, h); gl.setClearColor('#d6f1f8', 1); gl.clear(); gl.render(mini, miniCam); gl.setClearColor(0, 0); gl.setScissorTest(false); gl.setViewport(0, 0, W, H);
  const good = m.ground ? Math.abs(wrap(f)) < 35 : Math.abs(sim.miss(m, f)) < m.tol; box.style.borderColor = good ? '#ffd54a' : '#fff';
}

/* The boxes: width is spread, height is speed */
const gc = $('gauge'), g = gc.getContext('2d');
function gauge() {
  const wire = L.kind === 'wire'; $('gauge').hidden = wire; let read = '';
  if (wire) read = L.endless ? `${Math.floor(sim.x)} m` : `${Math.min(L.far, Math.floor(sim.x))} of ${L.far} m`;
  else {
    const D = Math.min(2, devicePixelRatio || 1); if (gc.width !== 108 * D) { gc.width = 108 * D; gc.height = 78 * D; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, 108, 78); g.font = '500 14px Gabarito, sans-serif'; g.textAlign = 'center';
    const line = y => { g.fillStyle = '#ffffff'; g.fillRect(0, y - 1, 108, 2); };
    if (L.kind === 'spin') { const w = 96 * sim.I / L.out, h = 68 * (sim.w / (L.mom / L.in)); g.fillStyle = '#ff9a3c'; g.fillRect(54 - w / 2, 76 - h, w, h); line(77); const n = sim.w / 360; read = `${n.toFixed(1)} turns a second`; }
    else {
      read = `Paws ${Math.round(Math.max(Math.abs(wrap(sim.af)), Math.abs(wrap(sim.ab))))}° off`; const tool = L.tool, wheel = tool === 'wheel', two = tool ? [[wheel ? 'Wheel' : 'Tail', wheel ? BODY.wheel : BODY.tail, sim.W + (sim.wb || 0)], ['Cat', sim.If + sim.Ib, sim.wb]] : [['Back', sim.Ib, sim.wb], ['Front', sim.If, sim.wf]];
      const kx = tool ? 4.6 : 9.2, max = tool ? wheel ? 1000 : 1000 : 230; two.forEach(([n, I, w], i) => { const x = tool ? i ? 72 : 20 : i ? 80 : 28, b = I * kx, h = clamp(w / max, -1.1, 1.1) * 31; g.fillStyle = i ? '#ffd23f' : '#ff7a6e'; g.fillRect(x - b / 2, h > 0 ? 32 - h : 32, b, Math.max(1, Math.abs(h))); g.fillStyle = '#fff'; g.fillText(n, clamp(x, 20, 88), 72); }); line(32);
    }
  }
  if ($('read').textContent !== read) $('read').textContent = read;
  const d = $('drop'); d.hidden = !(L.scene === 'dive' || L.scene === 'fall'); if (!d.hidden) { const y = L.scene === 'dive' ? clamp(1 - (divePath(mode === 'ready' ? 0 : sim.t)[1] - 1.5) / S.top, 0, 1) : mode === 'ready' ? 0 : Math.min(1, sim.t / L.T) ** 1.5; d.firstElementChild.style.top = `calc(${(y * 100).toFixed(1)}% - ${(y * 14).toFixed(0)}px)`; }
}

/* ---------- Every frame ---------- */
let flashV = 0, last = 0, rest = 0;
function snap() { flashV = calmEyes ? .25 : .8; puff(.12, 5000, .25); tone(1900, .02, .06, 'square', .04); }
function advance(dt) {
  clock += dt; if (noteT > 0 && (noteT -= dt) <= 0) note('');
  if (mode === 'run') {
    if (auto) { auto(); press($('hold'), !!sim.hold && L.kind === 'spin'); if (L.kind !== 'spin') document.querySelectorAll('#turn button').forEach(b => press(b, +b.dataset.pad === sim.pad)); legButtons(); }
    const quick = L.T && righted && sim.aligned && !sim.pad && !L.push ? 5 : 1; rest += dt * quick;
    while (rest >= STEP) { rest -= STEP; sim.step(STEP); if (sim.status !== 'go') { rest = 0; break; } }
    if (L.kind === 'spin' && sim.err.length > seen) { seen = sim.err.length; if (L.scene === 'ice') snap(); if (sim.status !== 'lost') { note(deg(sim.err[seen - 1]), true, 1.6); if (sim.status === 'go') tone(880, .05, .3); } }
    if (L.T && !L.push && sim.status === 'go') { const ok = sim.aligned && Math.abs(sim.wf) < 20; if (ok && !righted) { note('Right side up!', true, 2); tone(784); tone(1047, .1); } righted = ok; }
    if (sim.status !== 'go') { settle(); buttons(); }
  } else if (mode === 'post') { post += dt; if (post > (L.scene === 'dive' ? 1.5 : sim.status === 'won' ? 1.3 : 1.15)) finish(); } else if (mode === 'over') post += dt;
}
function frame(now) {
  requestAnimationFrame(frame); if (window.__hold) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || document.querySelector('dialog[open]')) return; draw(dt);
}
function draw(dt) { advance(dt); place(dt); moveBits(dt); flashV = Math.max(0, flashV - dt * 2.4); $('flash').style.opacity = flashV; gl.setViewport(0, 0, W, H); gl.clear(); gl.render(S.scene, cam); insetView(); gauge(); }
if (location.hostname === 'localhost') window.__game = { info: gl.info, draw, start, get sim() { return sim; }, get mode() { return mode; }, LEVELS, go, show() { hinted = 1; $('hint').click(); } };
sound(); start(save.at); size(); new ResizeObserver(size).observe($('stage')); requestAnimationFrame(frame);
