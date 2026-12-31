// What your hand feels. Android can play patterns. iPhones only tick when a finger works a real switch, so the screen is one while you play:
// a tap clicks it (one tick), and while a thumb rests on it, moving the switch under the thumb makes the thumb cross its middle (one tick).
// The second trick needs iOS to be tracking the switch, which starts 200 ms after the touch, and a small move of the finger.
// How WebKit tracks a switch was learnt from github.com/ilyassesalama/vibration.
const Haptic = (() => {
const can = typeof navigator.vibrate === 'function', apple = !can && 'switch' in HTMLInputElement.prototype, W = 4000; let on = true, sw = null, touch = null, due = 0, last = 0;
const PAT = { tap: [7], step: [9], gun: [30], perfect: [16], good: [10], ok: [6], miss: [5], splosh: [30, 30, 30], stumble: [40], take: [22], foot: [12], turn: [9], throw: [40], thud: [60], sand: [50], jump: [22], tuck: [6], rip: [18], splash: [40], flop: [130], draw: [5], full: [12], loose: [26], thunk: [16], gold: [20, 40, 30], clean: [30], heave: [18, 30, 18], light: [14], drop: [120, 40, 60], kick: [26], goal: [30, 50, 60], save: [50], foul: [60, 50, 60], line: [40, 40, 80], fanfare: [30, 60, 30, 60, 90] };
const RANK = { tap: 0, step: 0, ok: 0, tuck: 0, draw: 0, turn: 0, good: 1, full: 1, foul: 4, line: 4, fanfare: 5 }; let rank = 0, until = 0;
function play(k) { if (!on) return; if (can) { const t = performance.now(), r = RANK[k] ?? 2; if (!PAT[k] || t < until && r < rank) return; rank = r; until = t + PAT[k].reduce((a, b) => a + b, 0); try { navigator.vibrate(PAT[k]); } catch {} } else if (apple && touch) due = Math.min(3, due + ({ step: 0, draw: 0, kick: 0, gold: 2, goal: 2 }[k] ?? 1)); }
function rest() { sw.style.cssText = ''; }
function attach(input) { sw = input; if (!apple) return; const o = { passive: true };
  sw.addEventListener('touchstart', e => { if (touch) return; const t = e.changedTouches[0]; touch = { id: t.identifier, t: performance.now(), side: 0 }; due = 0; rest(); }, o);
  sw.addEventListener('touchmove', e => { const t = touch && [...e.changedTouches].find(t => t.identifier === touch.id), now = performance.now(); if (!t || now - touch.t < 215) return; if (due > 0 && now - last > 45) { due--; last = now; touch.side ^= 1; }
    sw.style.cssText = `position:fixed;top:${t.clientY - 4}px;left:${t.clientX - W * (touch.side ? .75 : .25)}px;width:${W}px;height:8px`; void sw.offsetWidth; }, o);
  const end = e => { if (touch && [...e.changedTouches].some(t => t.identifier === touch.id)) { touch = null; due = 0; setTimeout(() => { if (!touch) rest(); }, 60); } }; sw.addEventListener('touchend', end, o); sw.addEventListener('touchcancel', end, o); }
return { play, attach, can, apple, set on(v) { on = v; if (!v && can) navigator.vibrate(0); }, stop() { if (can) navigator.vibrate(0); }, PAT, get due() { return due; } };
})();
