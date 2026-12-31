/* Wind, small noises, and German read aloud. */
const Snd = (() => {
  let ac, wind;
  const on = () => { try { ac = ac || new (self.AudioContext || self.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { } return ac && S.sound; };
  const tone = (f, at, d, v = .1, type = 'triangle') => { if (!on()) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .015); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + .05); };
  const play = (notes, v, type) => notes.forEach(([n, at, d]) => tone(220 * 2 ** (n / 12), at, d, v, type));
  // the storm: brown noise through a slowly moving filter
  const storm = v => { if (!on()) { if (wind) wind.g.gain.value = 0; return; }
    if (!wind) { const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), q = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .8; o.frequency.value = .11; q.gain.value = 230; o.connect(q).connect(f.frequency); g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); s.start(); o.start(); wind = { g }; }
    wind.g.gain.setTargetAtTime(v, ac.currentTime, .6); };
  return { storm, tap: () => tone(330, 0, .06, .05), page: () => { tone(500, 0, .05, .04); tone(700, .05, .06, .04); }, clue: () => play([[3, 0, .3], [7, .09, .3], [10, .18, .5]], .09), right: () => play([[0, 0, .2], [7, .1, .4]], .1), wrong: () => play([[-9, 0, .22], [-10, .12, .35]], .11, 'sawtooth'),
    reveal: () => play([[-12, 0, 3], [-5, .1, 3], [0, .35, 2.8], [3, .6, 2.6], [7, .85, 2.6], [12, 1.2, 2.8]], .09), win: () => play([[0, 0, .2], [4, .15, .2], [7, .3, .2], [12, .45, .5], [7, .7, .2], [12, .85, .9]], .1) };
})();
/* Claude's voice on claude.ai, else a German voice of the device. Neither: no speaker buttons. */
const Say = { t: null, v: null, get ok() { return !!(this.t || this.v); } };
const VOICE = { fiete: 'rounded', pastor: 'rounded', stelzer: 'glassy', quast: 'airy', wiebke: 'buttery', ottilie: 'airy' };
(async () => { try { Say.t = await self.claude?.use?.('tts') || null; if (Say.t) redraw(); } catch { } })();
{ const find = () => { try { const v = speechSynthesis.getVoices().find(v => /^de([-_]|$)/i.test(v.lang)) || null; if (!Say.v && v) { Say.v = v; redraw(); } } catch { } }; setTimeout(find); try { speechSynthesis.addEventListener('voiceschanged', find); } catch { } }
function hush() { try { Say.t?.stop(); } catch { } try { if (Say.v) speechSynthesis.cancel(); } catch { } }
async function speak(text, who) {
  text = text.replace(/[„“…]/g, ' ').trim(); if (!text) return; const p = PEOPLE[who] || { pitch: 1, rate: .9 };
  if (Say.t) { try { await Say.t.speak(text, { language: 'de', rate: p.rate, voice: VOICE[who] || 'buttery' }); } catch (e) { if (e?.code === 'not_granted') { Say.t = null; redraw(); } } return; }
  if (Say.v) try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = Say.v; u.lang = Say.v.lang; u.rate = p.rate; u.pitch = p.pitch; speechSynthesis.speak(u); } catch { }
}
