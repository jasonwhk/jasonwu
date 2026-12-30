// What your hand feels. Android can play patterns. iPhones only tick when a finger works a real switch, so the trigger is one:
// a tap clicks it (one tick), and while a thumb rests on it, moving the switch under the thumb makes the thumb cross its middle (one tick).
// The second trick needs iOS to be tracking the switch, which starts 200 ms after the touch, and a small move of the finger.
// How WebKit tracks a switch was learnt from github.com/ilyassesalama/vibration.
const Haptic = (() => {
const can = typeof navigator.vibrate === 'function', apple = !can && 'switch' in HTMLInputElement.prototype, W = 4000; let on = true, sw = null, touch = null, due = 0, last = 0;
const PAT = { shoot: [14], catch: [28, 30, 12], cog: [6], kick: [22, 30, 22, 30, 22], calm: [5], snap: [80], bonk: [40], aboard: [12, 40, 12, 40, 30], smash: [45], boom: [160, 40, 90, 40, 50], creak: [8], seal: [10], thud: [90], low: [12, 60, 12], gone: [60, 60, 30], whale: [30, 60, 45, 60, 60], won: [30, 60, 30, 60, 90], lost: [220, 80, 220], beat: [18, 90, 10] };
const RANK = { cog: 0, creak: 0, calm: 0, seal: 0, beat: 1, low: 1, shoot: 1, catch: 2, kick: 2, bonk: 2, smash: 2, aboard: 3, snap: 4, thud: 4, whale: 1, gone: 3, boom: 5, won: 5, lost: 5 }; let rank = 0, until = 0;
function play(k) { if (!on) return; if (can) { const t = performance.now(), r = RANK[k] ?? 0; if (t < until && r < rank) return; rank = r; until = t + PAT[k].reduce((a, b) => a + b, 0); try { navigator.vibrate(PAT[k]); } catch {} } else if (apple && touch) due = Math.min(3, due + ({ shoot: 0, kick: 3, snap: 3, boom: 3, aboard: 3, catch: 2, bonk: 2, smash: 2 }[k] ?? 1)); }
function rest() { sw.style.cssText = ''; }
function attach(input) { sw = input; if (!apple) return; const o = { passive: true };
  sw.addEventListener('touchstart', e => { if (touch) return; const t = e.changedTouches[0]; touch = { id: t.identifier, t: performance.now(), side: 0 }; due = 0; rest(); }, o);
  sw.addEventListener('touchmove', e => { const t = touch && [...e.changedTouches].find(t => t.identifier === touch.id), now = performance.now(); if (!t || now - touch.t < 215) return; if (due > 0 && now - last > 45) { due--; last = now; touch.side ^= 1; }
    sw.style.cssText = `position:fixed;top:${t.clientY - 4}px;left:${t.clientX - W * (touch.side ? .75 : .25)}px;width:${W}px;height:8px`; void sw.offsetWidth; }, o);
  const end = e => { if (touch && [...e.changedTouches].some(t => t.identifier === touch.id)) { touch = null; due = 0; setTimeout(() => { if (!touch) rest(); }, 60); } }; sw.addEventListener('touchend', end, o); sw.addEventListener('touchcancel', end, o); }
return { play, attach, can, apple, set on(v) { on = v; if (!v && can) navigator.vibrate(0); }, stop() { if (can) navigator.vibrate(0); }, PAT, get due() { return due; } };
})();
