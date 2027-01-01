// What your hand feels. Android can play patterns. iPhones only tick when a finger works a real switch, so the trigger is one:
// a tap clicks it (one tick), and while a thumb rests on it, moving the switch under the thumb makes the thumb cross its middle (one tick).
// The second trick needs iOS to be tracking the switch, which starts 200 ms after the touch, and a small move of the finger.
// How WebKit tracks a switch was learnt from github.com/ilyassesalama/vibration.
const Haptic = (() => {
const can = typeof navigator.vibrate === 'function', apple = !can && 'switch' in HTMLInputElement.prototype, W = 4000; let on = true, sw = null, touch = null, due = 0, last = 0;
const PAT = { shot: [16], big: [45], popper: [55], hose: [9], lock: [7], charged: [12, 30, 12], hit: [10], clonk: [6, 25, 6], out: [14, 30, 26], hurt: [140, 50, 70], loaded: [10, 40, 18], dry: [5], g_pistol: [14], g_smg: [20], g_shotgun: [60, 40, 14, 70, 18], g_rifle: [55, 30, 12], head: [8, 18, 22], clack: [9], clunk: [18], hole: [8, 60, 8, 60, 8], burst: [70], boss: [60, 40, 60, 40, 180], won: [30, 60, 30, 60, 90], lost: [220, 80, 220] };
const RANK = { clack: 0, clunk: 0, head: 1, g_pistol: 1, g_smg: 1, g_shotgun: 2, g_rifle: 2, lock: 0, hit: 0, hose: 0, hole: 0, charged: 1, clonk: 1, shot: 1, loaded: 1, big: 2, popper: 2, out: 2, burst: 3, hurt: 4, boss: 4, won: 5, lost: 5 }; let rank = 0, until = 0;
function play(k) { if (!on) return; if (can) { const t = performance.now(), r = RANK[k] ?? 0; if (t < until && r < rank) return; rank = r; until = t + PAT[k].reduce((a, b) => a + b, 0); try { navigator.vibrate(PAT[k]); } catch {} } else if (apple && touch) due = Math.min(3, due + ({ hurt: 3, out: 2, burst: 2, big: 0, shot: 0, popper: 0, g_pistol: 0, g_smg: 0, g_shotgun: 0, g_rifle: 0 }[k] ?? 1)); }
// the knocks of a reload, in time with the hands
function reload(g, T) { const a = g === 'shotgun' ? [[.19, 'clack'], [.375, 'clack'], [.56, 'clack'], [.745, 'clack'], [.88, 'clunk']] : g === 'rifle' ? [[.14, 'clack'], [.52, 'clunk'], [.84, 'clunk']] : [[.18, 'clack'], [.62, 'clunk'], [.78, 'clack']]; for (const [t, k] of a) setTimeout(() => play(k), t * T * 1000); }
function rest() { sw.style.cssText = ''; }
function attach(input) { sw = input; if (!apple) return; const o = { passive: true };
  sw.addEventListener('touchstart', e => { if (touch) return; const t = e.changedTouches[0]; touch = { id: t.identifier, t: performance.now(), side: 0 }; due = 0; rest(); }, o);
  sw.addEventListener('touchmove', e => { const t = touch && [...e.changedTouches].find(t => t.identifier === touch.id), now = performance.now(); if (!t || now - touch.t < 215) return; if (due > 0 && now - last > 45) { due--; last = now; touch.side ^= 1; }
    sw.style.cssText = `position:fixed;top:${t.clientY - 4}px;left:${t.clientX - W * (touch.side ? .75 : .25)}px;width:${W}px;height:8px`; void sw.offsetWidth; }, o);
  const end = e => { if (touch && [...e.changedTouches].some(t => t.identifier === touch.id)) { touch = null; due = 0; setTimeout(() => { if (!touch) rest(); }, 60); } }; sw.addEventListener('touchend', end, o); sw.addEventListener('touchcancel', end, o); }
return { play, reload, attach, can, apple, set on(v) { on = v; if (!v && can) navigator.vibrate(0); }, stop() { if (can) navigator.vibrate(0); }, PAT, get due() { return due; } };
})();
