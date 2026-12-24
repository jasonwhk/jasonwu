import { build, step, lifted, train, room, worth, pace, PULL, TOP } from './engine.js';
import { LEVELS, ACTS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), copy = o => JSON.parse(JSON.stringify(o)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
LEVELS.forEach(pace);

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('one-mouse-power') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('one-mouse-power', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, noise;
function audio() { if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = save.sound ? .5 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
function note(f, at = 0, len = .3, vol = .2, type = 'triangle', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
function hush(at, len, vol, f, q = 1) { if (!ac || !save.sound) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .8, len); }
const SOUND = {
  tap: () => { note(330, 0, .12, .2); hush(0, .05, .25, 2400); }, tie: () => { note(440, 0, .14, .22); note(660, .07, .2, .22); }, no: () => note(150, 0, .2, .3, 'square', 110), clack: () => { hush(0, .06, .5, 1300, 3); note(210, 0, .1, .25); },
  tick: () => hush(0, .035, .22, 900 + Math.random() * 500, 4), creak: () => note(95 + Math.random() * 30, 0, .22, .1, 'sawtooth', 70), thud: () => { note(90, 0, .3, .6, 'sine', 40); hush(0, .12, .3, 300); }, boing: () => note(180, 0, .5, .3, 'sine', 900),
  won: () => { [392, 523, 659, 784, 1047].forEach((f, i) => note(f, i * .11, .5, .2)); for (let i = 0; i < 90; i++) hush(.3 + Math.random() * 2.4, .04 + Math.random() * .04, .1 + Math.random() * .16, 1100 + Math.random() * 1500, 1.5); },
};

/* ---------- The show ---------- */
let n, level, rig, S, mode, tries, t = 0, over = 0, demo = false, script = [], wait = 0, drag = null, focus = -1, showFocus = false, picked = null, spin = 0, roses = [], phase = {}, view = $('view'), c = view.getContext('2d'), k = 40, dpr = 1, W = 0, H = 0, V = { l: 0, r: 10, b: -1, t: 10.8 }, scene = null, sceneOf = '', shake = 0, told = null, wasGood = false;
const star = () => Object.keys(level.loads).find(id => level.loads[id].goal != null), stars = () => Object.keys(level.loads).filter(id => level.loads[id].goal != null), The = id => `The ${art.NAMES[level.loads[id].kind]}`, kg = v => `${Math.round(v).toLocaleString('en')} kg`, m = v => `${v >= 100 ? Math.round(v) : v.toFixed(1)} m`;

function open(i) { n = clamp(i | 0, 0, LEVELS.length - 1); level = LEVELS[n]; rig = copy(level.rig); tries = 0; demo = false; script = []; picked = null; focus = -1; roses = []; save.at = n; keep(); measure(); reset(); say(`${n + 1}. ${level.t}`, level.say); }
function reset() { S = build(level, rig); mode = 'rig'; over = 0; spin = 0; wasGood = false; picked = null; phases(); buttons(); }
function say(title, text, won) { $('name').textContent = title; $('msg').textContent = text; $('bill').classList.toggle('won', !!won); }
function buttons() { const b = $('heave'); b.textContent = mode === 'won' ? (demo || n === LEVELS.length - 1 ? 'Again' : 'Next act') : mode === 'pull' ? 'Let go' : level.toss ? 'Drop!' : level.winch ? 'Run!' : 'Heave!'; b.classList.toggle('on', mode === 'pull'); $('show').textContent = script.length || (demo && mode !== 'won') ? 'Stop' : 'Show me'; $('gauges').style.visibility = level.toss ? 'hidden' : ''; }
/* The player changed something, so any earlier try is over. */
function edit() { audio(); if (demo) { demo = false; script = []; } if (mode !== 'rig') { roses = []; reset(); } }
function changed(sound = 'tap') { const at = picked; S = build(level, rig); picked = at; phases(); SOUND[sound]?.(); if (told) { say(`${n + 1}. ${level.t}`, level.say); told = null; } }

function heave() {
  audio(); if (mode === 'won') { if (demo) { demo = false; rig = copy(level.rig); reset(); say(`${n + 1}. ${level.t}`, level.say); } else if (n === LEVELS.length - 1) { rig = copy(level.rig); roses = []; reset(); say(`${n + 1}. ${level.t}`, level.say); } else open(n + 1); return; }
  if (mode === 'pull') { S.on = false; reset(); return; } if (mode === 'fail') reset(); picked = null; tries++; mode = 'pull'; S.on = true; showFocus = false; buttons(); if (level.toss) SOUND.creak();
}
function finish() {
  const how = S.over; over = t; if (how === 'won') {
    const first = tries === 1, watched = demo; mode = 'won'; if (!watched) { save.done[n] = Math.max(save.done[n] || 0, first ? 2 : 1); keep(); } SOUND.won(); for (let i = 0; i < (calm ? 0 : 26); i++) roses.push({ x: V.l + Math.random() * (V.r - V.l), y: 1.2, vx: (Math.random() - .5) * 4, vy: -7 - Math.random() * 7, a: Math.random() * 6, w: (Math.random() - .5) * 9, d: .2 + Math.random() * 1.3, col: ['#d3322b', '#ff8fb0', '#f4b52e'][i % 3] });
    say(watched ? 'That is one way to do it' : first ? '★ Bravo, on the first heave!' : n === LEVELS.length - 1 ? 'Bravo! The whole programme!' : 'Bravo!', level.why, true); buttons(); return;
  }
  mode = 'fail'; S.on = false; if (how !== 'high' && how !== 'low') { shake = .5; SOUND.thud(); } told = why(how); say(...told); buttons(); if (demo) demo = false;
}
/* What went wrong, in numbers the player can use. */
function why(how) {
  const l = level, id = stars().sort((a, b) => lifted(S, a) / l.loads[a].goal - lifted(S, b) / l.loads[b].goal)[0], L = l.loads[id];
  if (how === 'loose') return ['The rope came loose', 'A rope has to end on a hook, or there is nothing to pull against. Tap one of the brass hooks.'];
  if (how === 'short') return ['The rope is too short', `This route needs ${Math.ceil(S.short.real)} metres and there are only ${S.short.len}. Use fewer wheels.`];
  if (how === 'jam') return ['Crunch! The gears jam', 'Two gears that touch turn opposite ways. Three in a ring can never agree.'];
  if (how === 'free') return ['The winch does not turn', level.winch.out ? 'The turning has to travel from Pim’s wheel to the purple drum, gear by gear, and the teeth must touch.' : 'There is no drum on the axle to wind the rope.'];
  if (how === 'low') return ['Too low', `The hedgehog reached ${m(Math.max(0, S.peak))} and the trapeze hangs at ${m(L.goal)}. The longer its arm, the faster it flies.`];
  if (how === 'high') return ['Ouch, the lamps!', 'Too fast. A shorter arm on the hedgehog’s side gives it less speed.'];
  if (how === 'tired') return ['Pim fell asleep', `Pim ran ${m(l.limit)} and ${The(id).replace('The', 'the')} rose only ${m(lifted(S, id))}. This rig is stronger than it needs to be, or slower than you can afford.`];
  if (how === 'far') { if (stars().length > 1) { const [a, b] = stars(); return ['Not both of them', `Every strand pulls with at most 100 kg. ${The(a)} needs ${Math.ceil(l.loads[a].kg / PULL)} strands and ${The(b).replace('The', 'the')} needs ${Math.ceil(l.loads[b].kg / PULL)}.`]; } return ['Strong enough, but too low', `${The(id)} ran out of room below the line. Give up some force to get more height.`]; }
  if (stars().length > 1) { const [a, b] = stars(); return ['Too heavy', `Every strand pulls with at most 100 kg. ${The(a)} needs ${Math.ceil(l.loads[a].kg / PULL)} strands and ${The(b).replace('The', 'the')} needs ${Math.ceil(l.loads[b].kg / PULL)}.`]; }
  const w = worth(l, rig)[id]; if (!w) return ['It will not budge', 'Pim pulls and pulls, but nothing holds the load up. Lead the rope so that it lifts.'];
  const f = PULL * w.ma, help = w.help > 1 ? ` and the bear adds ${kg(w.help)}` : '', got = f + Math.max(0, w.help), h = got > L.kg * .97 ? L.kg * .97 : got; return ['Too heavy', `This rig turns Pim’s 100 kg into ${kg(f)}${help}. ${The(id)} weighs ${kg(L.kg)}${got >= L.kg * .97 && got < L.kg * 1.03 ? ', so it only just stays put' : ''}.`];
}

/* ---------- Touching the rig ---------- */
/* Everything that can be tapped or dragged, as spots on the stage. */
const ropeNow = () => (level.ropes || []).findIndex((r, i) => { const last = rig.ropes[i].at(-1); return !last || !art.node(level, last).end; });
const free = () => Object.keys(level.winch?.pegs || {}).filter(p => !level.winch.fixed?.includes(p));
const laceable = () => level.ropes?.some((_, i) => !level.rig.ropes[i].length);
function tray() { const w = level.winch; if (!w?.tray) return []; const used = free().map(p => rig.gears[p]).filter(x => x != null), left = [...w.tray], res = []; const total = w.tray.length, x0 = w.trayX ?? 7.4, gap = Math.min(1.35, 4.9 / total); for (const u of used) left[left.indexOf(u)] = null; left.forEach((p, i) => res.push({ p, i, x: x0 + (i - (total - 1) / 2) * gap, y: 8.25 })); return res; }
const size = p => { const r = Math.max(...art.layers(p), typeof p === 'number' ? p : 0); return typeof p === 'number' ? .62 : Math.min(.55, .62 / r); };
function handles() {
  const h = []; if (level.move?.includes('f')) h.push({ id: 'f', kind: 'slide', x: art.beamX(level, rig, rig.f), y: .75, r: .75, tall: level.beam.H });
  for (const id in level.loads) if (level.move?.includes(id)) { const p = where(id); h.push({ id, kind: 'slide', x: p.x, y: p.y - .02, r: 1, box: [art.WIDTH[level.loads[id].kind] / 2, level.loads[id].h] }); }
  if (level.move?.includes('gears')) { for (const q of tray()) if (q.p != null) h.push({ id: 'tray' + q.i, kind: 'gear', piece: q.p, x: q.x, y: q.y, r: .62 }); for (const p of free()) h.push({ id: p, kind: 'peg', piece: rig.gears[p], x: level.winch.pegs[p].x, y: level.winch.pegs[p].y, r: rig.gears[p] != null ? Math.max(.5, ...art.layers(rig.gears[p])) : .5 }); }
  if (laceable()) { const now = ropeNow(); if (now >= 0) for (const q of art.targets(level, rig, now)) if (!rig.ropes[now].includes(q.id)) { const s = art.spot(S, q.id); h.push({ id: q.id, kind: 'lace', rope: now, x: s.x, y: s.y, r: .45, end: q.end }); } rig.ropes.forEach((r, i) => r.forEach(id => { const s = art.spot(S, id); h.push({ id, kind: 'undo', rope: i, x: s.x, y: s.y, r: .45 }); })); }
  return h;
}
function where(id) { const at = rig.at?.[id], x = at != null ? art.beamX(level, rig, at, S.B[S.ix.beam].q) : level.loads[id].x; return { x, y: art.y(S, id) }; }
function lace(h) { const r = rig.ropes[h.rope]; if (h.kind === 'undo') { r.length = r.indexOf(h.id); for (let i = h.rope + 1; i < rig.ropes.length; i++) rig.ropes[i] = []; changed('clack'); } else { r.push(h.id); changed(h.end ? 'tie' : 'tap'); } }
function slide(id, x) { const list = id === 'f' ? level.beam.fs : level.loads[id].notches, now = id === 'f' ? rig.f : rig.at[id]; let best = now, d = 9; for (const q of list) { if (id !== 'f' && q <= rig.f && level.beam.fs.length > 1) continue; if (id === 'f' && Object.entries(rig.at).some(([o, a]) => level.loads[o].notches && a <= q)) continue; const e = Math.abs(art.beamX(level, rig, q) - x); if (e < d) { d = e; best = q; } } if (best !== now) { if (id === 'f') rig.f = best; else rig.at[id] = best; changed('clack'); } }
function drop(p, from, x, y) { /* a gear lands on the nearest axle, or goes back to its shelf */
  const pegs = free().map(q => ({ q, d: Math.hypot(level.winch.pegs[q].x - x, level.winch.pegs[q].y - y) })).sort((a, b) => a.d - b.d), to = pegs[0]?.d < .75 ? pegs[0].q : null, was = to && rig.gears[to]; if (from) delete rig.gears[from]; if (!to) { changed(from ? 'clack' : 'tap'); return; }
  delete rig.gears[to]; const ok = room(level, rig, to, p); if (ok) { rig.gears[to] = p; changed('tie'); } else { if (from) rig.gears[from] = p; if (was != null && to !== from) rig.gears[to] = was; changed('no'); told = ['No room there', 'That one bumps into a gear next to it. Try a smaller one, or move the other away.']; say(...told); }
}
const at = e => { const r = view.getBoundingClientRect(); return { x: V.l + (e.clientX - r.left) / k, y: V.t - (e.clientY - r.top) / k }; };
function hit(p) { let best = null, bd = 9; for (const h of handles()) { let d = Math.hypot(h.x - p.x, h.y - p.y) - h.r; if (h.tall && Math.abs(p.x - h.x) < .95 && p.y < h.tall + .3) d = Math.min(d, .05); if (h.box && Math.abs(p.x - h.x) < h.box[0] && p.y > h.y - .2 && p.y < h.y + h.box[1]) d = Math.min(d, -.1); if (h.kind === 'peg' && h.piece == null && !picked) d += .2; if (d < bd) { bd = d; best = h; } } return bd < .22 ? best : null; }
view.onpointerdown = e => {
  if (drag) return; showFocus = false; const p = at(e); if (mode === 'pull') return; let h = hit(p); if (mode === 'won' && !h) return; if (h || mode === 'fail') edit(); h = hit(p);
  if (picked) { const from = picked; picked = null; if (!h || h.kind !== 'gear' || h.id === from.id) { drop(from.piece, from.kind === 'peg' ? from.id : null, p.x, p.y); return; } }
  if (!h || (h.kind === 'peg' && h.piece == null)) return; if (h.kind === 'lace' || h.kind === 'undo') { lace(h); return; } drag = { h, id: e.pointerId, p, x0: p.x, y0: p.y, dx: h.x - p.x, moved: false }; try { view.setPointerCapture(e.pointerId); } catch {}
};
view.onpointermove = e => { if (!drag) { view.style.cursor = mode !== 'pull' && hit(at(e)) ? 'pointer' : ''; return; } if (e.pointerId !== drag.id) return; const p = at(e); drag.p = p; if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > .2) drag.moved = true; if (drag.h.kind === 'slide' && drag.moved) slide(drag.h.id, p.x + drag.dx); };
view.onpointerup = view.onpointercancel = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.h.kind === 'slide') return; if (d.moved && e.type === 'pointerup') drop(d.h.piece, d.h.kind === 'peg' ? d.h.id : null, d.p.x, d.p.y); else if (!d.moved) { picked = d.h; SOUND.tap(); } };
view.oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === ' ' && !(e.target.closest && e.target.closest('button,a'))) { e.preventDefault(); if (!e.repeat) heave(); return; }
  if (!e.key.startsWith('Arrow') && e.key !== 'Enter') return; if (e.target.closest && e.target.closest('button,a') && e.key === 'Enter') return; if (mode === 'pull') return; e.preventDefault(); if (mode !== 'rig') edit(); showFocus = true; const list = handles(); if (!list.length) return;
  if (e.key === 'Enter') { const h = list[focus]; if (!h) { focus = 0; return; } if (picked) { const f = picked; picked = null; if (f.kind !== 'slide') drop(f.piece, f.kind === 'peg' ? f.id : null, h.x, h.y); return; } if (h.kind === 'lace' || h.kind === 'undo') { lace(h); const at2 = handles().findIndex(q => q.kind === 'lace'); focus = Math.max(0, at2); } else if (h.piece != null || h.kind === 'slide') { picked = h; SOUND.tap(); } return; }
  const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1; if (picked?.kind === 'slide') { const id = picked.id, q = id === 'f' ? level.beam.fs : level.loads[id].notches, v = id === 'f' ? rig.f : rig.at[id], i = clamp(q.indexOf(v) + d, 0, q.length - 1), keepIt = picked; slide(id, art.beamX(level, rig, q[i])); picked = keepIt; return; } focus = (focus + d + list.length) % list.length;
});

/* ---------- Drawing ---------- */
function measure() { const r = $('stage').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3); view.width = Math.round(W * dpr); view.height = Math.round(H * dpr); k = Math.min(W / 10.1, H / 11.15); const w = W / k, h = H / k, spare = h - 11.15; V = { l: 5 - w / 2, r: 5 + w / 2, b: -.8 - spare * .3, t: 10.35 + spare * .7 }; art.forget(); sceneOf = ''; }
/* Turn each gear a little so that teeth meet gaps. */
function phases() { phase = {}; if (!level.winch) return; const w = level.winch, seen = ['A']; phase.A = [0, 0]; const L = (p, i) => art.layers(rig.gears[p])[i], z = p => w.pegs[p].z || 0; while (seen.length) { const a = seen.pop(), pa = w.pegs[a]; for (const b in w.pegs) if (!phase[b] && rig.gears[b] != null) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const r = L(a, i), q = L(b, j), pb = w.pegs[b]; if (!r || !q || z(a) + i !== z(b) + j || Math.abs(Math.hypot(pa.x - pb.x, pa.y - pb.y) - r - q) > .03) continue; const f = Math.atan2(pa.y - pb.y, pb.x - pa.x), na = Math.round(r * 16), nb = Math.round(q * 16), u = (f - phase[a][i]) * na / Math.PI / 2; phase[b] = [0, 0]; phase[b][j] = f + Math.PI - (.5 - u) * Math.PI * 2 / nb; seen.push(b); } } }
const angle = (p, i) => (phase[p]?.[i] || 0) + (S.train.turn[p] || 0) * spin;

function draw() {
  const act = level.act, tag = `${act} ${W} ${H} ${dpr}`; if (sceneOf !== tag) { scene = art.theatre(act, V, k * dpr); sceneOf = tag; }
  const q = shake > 0 && !calm ? Math.sin(t * 60) * shake * .08 : 0; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(scene, 0, 0); c.setTransform(k * dpr, 0, 0, k * dpr, (-V.l + q) * k * dpr, V.t * k * dpr); c.lineCap = c.lineJoin = 'round';
  const L = level, live = mode === 'pull', good = mode === 'won', hang = TOP + .62;
  if (good) { const p = where(star()), top = V.t; c.fillStyle = 'rgba(255,246,200,.34)'; for (const x of [V.l + 1, V.r - 1]) { c.beginPath(); c.moveTo(x, -top); c.lineTo(p.x - 2.6, 0); c.lineTo(p.x + 2.6, 0); c.closePath(); c.fill(); } }
  for (const id of stars()) if (!L.toss) { const p = where(id), l = L.loads[id]; art.goal(c, p.x, l.goal, (l.w || art.WIDTH[l.kind]) / 2 + .16, art.y(S, id) >= l.goal - .02, t); }
  if (L.toss) { const l = L.loads.hedgehog, x = where('hedgehog').x; c.strokeStyle = art.INK; c.lineWidth = .05; c.beginPath(); c.moveTo(x - .55, -hang); c.lineTo(x - .55, -l.goal - .95); c.moveTo(x + .55, -hang); c.lineTo(x + .55, -l.goal - .95); c.stroke(); c.strokeStyle = art.PAPER; c.lineWidth = .2; c.beginPath(); c.moveTo(x - .65, -l.goal - .95); c.lineTo(x + .65, -l.goal - .95); c.stroke(); c.strokeStyle = art.RED; c.lineWidth = .11; c.stroke(); for (const d of [-1.1, 1.1]) { c.fillStyle = art.PAPER; c.beginPath(); c.moveTo(x + d - .3, -8.5); c.lineTo(x + d + .3, -8.5); c.lineTo(x + d + .14, -hang); c.lineTo(x + d - .14, -hang); c.fill(); c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(x + d, -8.5, .24, 0, Math.PI); c.fill(); } const h = L.loads.hippo, hx = where('hippo').x; if (mode === 'rig') { c.strokeStyle = art.INK; c.lineWidth = .08; c.beginPath(); c.moveTo(hx, -hang); c.lineTo(hx, -h.y - 1.9); c.stroke(); } }
  /* machines */
  if (L.beam) { const s = S.B[S.ix.beam].q, b = L.beam, x = b.x + rig.f; art.trestle(c, x, b.H, b.H < 2); art.plank(c, x, b.H, s, rig.f, b.len, L.move.includes('f') ? b.fs : L.loads[L.move[0]]?.notches || []); }
  if (L.winch) { const w = L.winch; art.runner(c, w, spin, false); if (w.out) { const p = w.pegs[w.out]; c.strokeStyle = art.INK; c.lineWidth = .16; } const order = Object.keys(w.pegs).sort((a, b) => (w.pegs[a].z || 0) - (w.pegs[b].z || 0)); for (const p of order) { const g = rig.gears[p], a = w.pegs[p]; if (g == null || (drag?.moved && drag.h.kind === 'peg' && drag.h.id === p)) { c.fillStyle = art.PAPER; c.beginPath(); c.arc(a.x, -a.y, .2, 0, 7); c.fill(); c.fillStyle = art.INK; c.beginPath(); c.arc(a.x, -a.y, .13, 0, 7); c.fill(); if (mode === 'rig') art.pulse(c, a.x, a.y, .2, t, picked || drag?.moved); } else art.piece(c, g, a.x, a.y, typeof g === 'number' ? [angle(p, 0)] : [angle(p, 0), angle(p, 1)], a.z || 0); } if (w.out) art.drum(c, w.pegs[w.out].x, w.pegs[w.out].y, Math.max(w.drum, .2), (S.train.turn[w.out] || 0) * spin); }
  /* loads */
  const mood = good ? 'joy' : live && (S.good > 0 || S.B[S.ix[star()]].v > .02) ? 'fright' : '', sway = i => calm ? 0 : Math.sin(t * 1.6 + i) * (live ? .02 : .007);
  Object.entries(L.loads).forEach(([id, l], i) => { const p = where(id); if (l.line) { const hx = p.x, hy = L.beam.H + (rig.at[id] - rig.f) * S.B[S.ix.beam].q; c.strokeStyle = art.INK; c.lineWidth = .08; c.beginPath(); c.moveTo(hx, -hy); c.lineTo(hx, -p.y - l.h); c.stroke(); } if (!L.toss && !l.bare) art.frame(c, l, p.x, p.y, l.kind); art.actor(c, l.kind, p.x, p.y + (L.toss ? (id === 'hippo' || art.y(S, id) < 4 ? .14 : 0) : l.bare ? 0 : .5), k * dpr, L.toss ? (good ? 'joy' : live ? 'fright' : '') : mood, L.toss && live && id === 'hedgehog' ? -t * 9 * (p.y > 2 ? 1 : 0) : sway(i)); if (!L.toss && !l.bare) art.board(c, l, p.x, p.y, l.kind, good); else if (l.bare) art.text(c, `${l.kg} kg`, p.x, -p.y + .3, .36, art.PAPER, art.INK); else if (mode === 'rig') art.text(c, `${l.kg.toLocaleString('en')} kg`, p.x, -p.y + (id === 'hippo' ? -2.25 : -1.15), .36, art.PAPER, art.INK); });
  /* wheels, hooks and ropes */
  for (const id in L.tops || {}) { const a = L.tops[id], up = a.y ?? TOP; if (a.ring) art.hook(c, a.x, up, a.ground ? 0 : hang); else art.wheel(c, a.x, up, .3, 0, hang); }
  for (const id in L.frees || {}) { const s = art.spot(S, id), h = art.spot(S, id + '.h'); c.strokeStyle = art.INK; c.lineWidth = .1; c.beginPath(); c.moveTo(s.x, -s.y); c.lineTo(s.x, -h.y); c.stroke(); art.wheel(c, s.x, s.y, .3, 0); art.hook(c, h.x, h.y, 0); }
  for (const id in L.loads) { const l = L.loads[id]; (l.wheels || []).forEach((_, i) => { const s = art.spot(S, `${id}.${i}`); art.wheel(c, s.x, s.y, .3, 0); }); if (l.ring != null) { const s = art.spot(S, `${id}.r`); art.hook(c, s.x, s.y, 0); } }
  if (L.beam && laceable()) { const s = art.spot(S, 'beam.w'); art.wheel(c, s.x, s.y, .3, 0, s.y + .5); }
  const now = mode === 'rig' && laceable() ? ropeNow() : -1, lead = L.pim ?? 8.7;
  (L.ropes || []).forEach((r, i) => { const done = rig.ropes[i].length && art.node(L, rig.ropes[i].at(-1)).end; if (!rig.ropes[i].length && i && ropeNow() !== i) return; const pts = [r.from, ...(r.via || []), ...rig.ropes[i]].map(id => art.spot(S, id)); if (r.from === 'drum') pts[0] = { ...pts[0], x: pts[0].x - Math.max(L.winch.drum ?? S.train.drum, .2), y: pts[0].y }; if (pts.length < 2) { if (i === now) { const p = pts[0]; art.knot(c, { x: p.x, y: -p.y }, t); } return; } const g = art.rope(c, pts, i, !done); art.stripes(c, g, 0); if (i === now) g.ends.forEach(e => art.knot(c, e, t));
    const T = S.ropes[i]?.tension; if (live && done && T > 3 && !S.short) g.mids.forEach((q, j) => { if (q.len > 1.3 && (j || r.from !== 'drum')) art.text(c, `${Math.round(T).toLocaleString('en')}`, q.x, q.y + (j % 3 - 1) * .46, .34, art.INK, '#ffe9a0'); }); });
  if (now >= 0) for (const h of handles()) if (h.kind === 'lace') art.pulse(c, h.x, h.y, h.end ? .2 : .32, t, true);
  /* Pim */
  const pull = L.ropes?.length && L.ropes[0].from === 'pim', side = lead > 9 ? -1 : 1, moving = live && S.B[S.ix.drive].v > .05; if (L.winch) { const a = L.winch.pegs.A, sleep = mode === 'fail' && S.over === 'tired'; art.runner(c, L.winch, spin, true); art.pim(c, a.x - (live && !moving && S.train.k ? .25 : 0), a.y - L.winch.R + .02, sleep ? 'sleep' : good ? 'joy' : live ? (moving || !S.train.k ? 'run' : 'strain') : 'idle', t, 1, .92); if (sleep) for (let i = 0; i < 3; i++) art.text(c, 'z', a.x + .3 + i * .3, -a.y + .3 - i * .35 - Math.sin(t * 2 + i) * .06, .35 + i * .1, art.INK); }
  else if (pull) { const x = lead + .42 * side, pose = good ? 'joy' : live ? (S.short ? 'joy' : moving ? 'pull' : 'strain') : 'hold'; if (S.short && live) { c.fillStyle = art.PAPER; } else { const p = Math.min(1.1, S.d * .12); if (p > .03) { c.strokeStyle = art.INK; for (let i = 0; i < p * 9; i++) { c.lineWidth = .13; c.beginPath(); c.ellipse(lead - .35 * side, -.05 - i * .06, .34 - i * .012, .08, 0, 0, 7); c.strokeStyle = art.INK; c.stroke(); c.lineWidth = .08; c.strokeStyle = i % 3 ? art.PAPER : art.RED; c.stroke(); } } } art.pim(c, x, 0, pose, t, side, 1, lead); }
  else if (L.toss) art.pim(c, 5.2 + (rig.f > 3.4 && rig.f < 5 ? -2 : 0), 0, good ? 'joy' : 'idle', t, 1, .9);
  /* the shelf with gears, and what is being carried */
  if (L.winch?.tray && mode !== 'pull') for (const g of tray()) if (g.p != null && !(drag?.moved && drag.h.id === 'tray' + g.i)) { c.fillStyle = 'rgba(67,24,44,.62)'; c.beginPath(); c.roundRect(g.x - .62, -g.y - .62, 1.24, 1.24, .2); c.fill(); art.piece(c, g.p, g.x, g.y, [t * .3, t * .3], 0, size(g.p)); }
  if (mode === 'rig' || mode === 'fail') for (const h of handles()) if (h.kind === 'slide') art.arrows(c, h.x, h.id === 'f' ? Math.min(.62, level.beam.H * .4) : h.y - .42, t, drag?.h.id === h.id || picked?.id === h.id);
  if (picked && picked.kind !== 'slide') art.pulse(c, picked.x, picked.y, picked.r, t, true); if (showFocus) { const h = handles()[focus]; if (h) { c.strokeStyle = art.INK; c.lineWidth = .16; c.beginPath(); c.arc(h.x, -h.y, Math.max(.5, h.r) + .16, 0, 7); c.stroke(); c.strokeStyle = '#ffe07a'; c.lineWidth = .09; c.stroke(); } }
  if (drag?.moved && drag.h.piece != null) art.piece(c, drag.h.piece, drag.p.x, drag.p.y + .3, [0, 0], 0);
  if (L.limit && L.winch && mode !== 'won') { const f = clamp(1 - S.d / L.limit, 0, 1), a = L.winch.pegs.A; c.strokeStyle = art.INK; c.lineWidth = .22; c.beginPath(); c.arc(a.x, -a.y, L.winch.R + .36, -Math.PI * .5, Math.PI * .25); c.stroke(); c.strokeStyle = f < .25 ? '#ff6b57' : '#ffe07a'; c.lineWidth = .13; if (f > 0) { c.beginPath(); c.arc(a.x, -a.y, L.winch.R + .36, Math.PI * (.25 - .75 * f), Math.PI * .25); c.stroke(); } }
  for (const r of roses) art.rose(c, r.x, r.y, r.a, r.col);
}
function gauges() { if (level.toss) return; const id = stars().reduce((a, b) => lifted(S, b) < lifted(S, a) ? b : a), put = (e, v) => { if ($(e).textContent !== v) $(e).textContent = v; }, L = level.loads[id], on = mode === 'pull' || mode === 'won'; if (mode === 'pull') S.shown = Math.max(0, S.force || 0) * .1 + (S.shown || 0) * .9; put('pimF', on ? kg(Math.min(PULL, S.shown || 0)) : '0 kg'); put('pimD', `${level.winch ? 'ran' : 'pulled'} ${m(Math.max(0, S.d))}`); put('loadN', stars().length > 1 ? 'pig and sea lion' : art.NAMES[L.kind]); put('loadF', kg(stars().reduce((s, i) => s + level.loads[i].kg, 0))); put('loadD', `up ${m(Math.max(0, lifted(S, id)))}`); }

/* ---------- Clock ---------- */
let then = 0, acc = 0, beat = 0; const DT = 1 / 120;
function tick() { const d0 = S.d; step(S, DT); if (level.winch) spin += (S.train.k || level.winch.out ? (S.d - d0) / level.winch.R : 0) * Math.min(1, 9 / Math.max(1, level.v)); beat += (S.d - d0) / Math.max(level.v, .1); if (mode === 'pull' && beat > .16) { beat = 0; SOUND.tick(); } if (S.over && mode === 'pull') finish(); }
function frame(now) {
  const dt = Math.min(.05, (now - then) / 1000 || 0); then = now; if (!document.querySelector('dialog[open]')) { t += dt; acc += dt; while (acc >= DT) { acc -= DT; if (mode === 'pull' || mode === 'fail') tick(); }
    if (mode === 'pull' && S.still > .2 && Math.random() < dt * 5) SOUND.creak(); shake = Math.max(0, shake - dt); if (mode === 'fail' && t - over > 1.7) { const w = told; reset(); told = w; }
    for (const r of roses) { r.d -= dt; if (r.d > 0) continue; r.vy += 13 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.w * dt; if (r.vy > 0 && r.y > -.12) { r.y = -.12; r.vy = r.vx = r.w = 0; } }
    if (script.length && (wait -= dt) < 0) { wait = .55; script.shift()(); if (!script.length) { heave(); } } draw(); gauges(); } requestAnimationFrame(frame);
}

/* ---------- Show me: set up one answer, part by part, then heave ---------- */
function showMe() { audio(); if (demo && mode !== 'won') { demo = false; script = []; rig = copy(level.rig); reset(); say(`${n + 1}. ${level.t}`, level.say); return; } roses = []; rig = copy(level.rig); reset(); say(`${n + 1}. ${level.t}`, level.say); demo = true; wait = .5; const s = level.sol; script = []; const add = (f, snd) => script.push(() => { f(); changed(snd); });
  if (s.f !== rig.f) add(() => { rig.f = s.f; }, 'clack'); for (const id in s.at || {}) if (s.at[id] !== rig.at[id]) add(() => { rig.at[id] = s.at[id]; }, 'clack'); for (const p in s.gears || {}) if (s.gears[p] !== rig.gears[p]) add(() => { rig.gears[p] = s.gears[p]; }, 'tie'); s.ropes.forEach((r, i) => r.slice(rig.ropes[i].length).forEach(id => add(() => { rig.ropes[i].push(id); }, 'tap'))); script.push(() => {}); buttons(); }

/* ---------- Buttons ---------- */
$('heave').onclick = () => { if (script.length) return; heave(); }; $('show').onclick = showMe;
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); audio(); if (out) out.gain.value = save.sound ? .5 : 0; soundLabel(); }; soundLabel();
$('levelsB').onclick = () => { $('list').innerHTML = ACTS.map((a, ch) => `<h3>${a}</h3><div>${LEVELS.map((l, i) => l.act === ch ? `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}${save.done[i] > 1 ? ' star' : ''}" ${i === n ? 'aria-current="true"' : ''} aria-label="${i + 1}, ${l.t}${['', ', done', ', done with a star'][save.done[i] || 0]}">${i + 1}</button>` : '').join('')}</div>`).join(''); $('levels').showModal(); };
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { $('levels').close(); audio(); open(+b.dataset.n); } }; $('helpB').onclick = () => $('help').showModal();
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
let resizing; new ResizeObserver(() => { clearTimeout(resizing); resizing = setTimeout(() => { const r = $('stage').getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) measure(); }, 100); }).observe($('stage'));
document.addEventListener('visibilitychange', () => { then = 0; if (document.hidden) ac?.suspend(); else if (ac) ac.resume(); });

open(save.at); requestAnimationFrame(q => { then = q; frame(q); });
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { open, showMe, heave, handles, get S() { return S; }, get rig() { return rig; }, set rig(r) { rig = r; reset(); }, get mode() { return mode; }, get V() { return { ...V, k }; }, LEVELS };
