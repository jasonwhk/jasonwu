/* Progress, sound and speech.
   Progress lives in localStorage under derdiedachs.v1, and on claude.ai also in the player's own private document, so it follows them to other devices. */
const KEY = 'derdiedachs.v1';
const blank = () => ({ les: {}, boss: {}, larder: [], xp: 0, hi: {}, day: 0, streak: 0, level: 'a1', sound: 1, mod: 0 });
let save = blank();
try { save = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }

const Cloud = { doc: null, busy: false, again: false };
function keep() {
  save.mod = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { }
  push();
}
async function push() {
  if (!Cloud.doc) return; if (Cloud.busy) { Cloud.again = true; return; }
  Cloud.busy = true; try { await Cloud.doc.set(JSON.parse(JSON.stringify(save))); } catch { } Cloud.busy = false;
  if (Cloud.again) { Cloud.again = false; push(); }
}
/* two saves become one: the better result of each lesson, and the larder of the newer one */
function merge(a, b) {
  const n = a.mod >= b.mod ? a : b, o = n === a ? b : a, m = { ...blank(), ...n, les: { ...n.les }, boss: { ...o.boss, ...n.boss }, hi: { ...n.hi }, xp: Math.max(a.xp || 0, b.xp || 0) };
  if (n.reset && n.reset > (o.mod || 0)) return { ...blank(), ...n };
  for (const [k, v] of Object.entries(o.les || {})) { const x = m.les[k]; m.les[k] = x ? { p: Math.max(x.p, v.p), s: Math.max(x.s, v.s) } : v; }
  for (const [k, v] of Object.entries(o.hi || {})) m.hi[k] = Math.max(m.hi[k] || 0, v);
  if ((o.day || 0) > (m.day || 0)) { m.day = o.day; m.streak = o.streak; }
  return m;
}
async function cloud(changed) {
  try {
    const c = self.claude; if (!c?.use) return;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc(`data/users/${id}/save`), snap = await doc.get();
    if (!snap.exists && snap.metadata?.fromCache) return;            // offline: nothing is known about the stored copy
    if (snap.exists) { const there = JSON.parse(JSON.stringify(snap.data())), before = JSON.stringify(save); save = merge(save, { ...blank(), ...there }); if (JSON.stringify(save) !== before) { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } changed(); } }
    if (snap.metadata?.fromCache) return;
    Cloud.doc = doc; if (save.mod) push();
  } catch { }
}
function earn(n) {
  save.xp += n; const d = today(); if (save.day !== d) { save.streak = save.day === d - 1 ? save.streak + 1 : 1; save.day = d; }
}
const streakNow = () => save.day >= today() - 1 ? save.streak : 0;
const due = () => save.larder.filter(x => x.due <= today());

const Snd = (() => {
  let ac; const on = () => { try { ac = ac || new (self.AudioContext || self.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { } return ac && save.sound; };
  const tone = (f, g, d, v = .12, type = 'triangle', at = 0) => { if (!on()) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + .02); };
  return {
    right: (n = 0) => { const f = 440 * 2 ** (Math.min(n, 10) / 12); tone(f, f, .1); tone(f * 1.5, f * 1.5, .2, .12, 'triangle', .09); },
    wrong: () => { tone(190, 120, .28, .1, 'sawtooth'); }, tap: () => tone(520, 480, .05, .05), hit: () => { tone(160, 50, .22, .2, 'square'); },
    win: () => [0, 4, 7, 12].forEach((s, i) => tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), .26, .13, 'triangle', i * .12)),
  };
})();

/* Reading aloud: Claude's voice on claude.ai, else a German voice of the device. No voice, no button. */
const Say = { t: null, v: null, get ok() { return !!(this.t || this.v); } };
(async () => { try { Say.t = await self.claude?.use?.('tts') || null; } catch { } })();
{ const find = () => { try { Say.v = speechSynthesis.getVoices().find(v => /^de([-_]|$)/i.test(v.lang)) || null; } catch { } }; find(); try { speechSynthesis.addEventListener('voiceschanged', find); } catch { } }
async function speak(text) {
  if (Say.t) { try { await Say.t.speak(text, { language: 'de', rate: .9 }); } catch (e) { if (e?.code === 'not_granted') Say.t = null; } return; }
  if (Say.v) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = Say.v; u.lang = Say.v.lang; u.rate = .9; speechSynthesis.speak(u); } catch { } }
}
