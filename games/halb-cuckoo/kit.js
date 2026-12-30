/* Shared by the three small German games (hand-in-glove, halb-cuckoo, wurst-case): saving, sound, voice. The original is site-tools/german-kit.js; site-tools/make-german.py copies it as kit.js. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rich = s => esc(s).replace(/_(.+?)_/g, '<i lang="de">$1</i>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const pick = a => a[Math.random() * a.length | 0];
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function store(key, start) { let s = structuredClone(start); try { s = { ...s, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { } return { s, keep() { try { localStorage.setItem(key, JSON.stringify(s)); } catch { } } }; }
const starRow = (n, big) => `<span class="stars${big ? ' big' : ''}" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 20 20" class="${i <= n ? 'on' : ''}"><path d="M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15.100 4.700 18l1.100-6L1.400 7.800l6-.8z"/></svg>`).join('')}</span>`;
const IC = { back: '<path d="M15 5l-7 7 7 7"/>', on: '<path d="M4 9v6h4l5 4V5L8 9zM17 8q3 4 0 8"/>', off: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', hint: '<path d="M9 17h6M10 20h4M12 3a6 6 0 00-3 11v1h6v-1a6 6 0 00-3-11z"/>', book: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>', say: '<path d="M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6M18.500 6q4 6 0 12"/>', eye: '<path d="M2 12q10-14 20 0-10 14-20 0z"/><circle cx="12" cy="12" r="3"/>', ear: '<path d="M7 10a5 5 0 0110 0c0 4-4 4-4 8a3 3 0 01-5 1M10 10a2 2 0 014 0"/>' };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

/* Sound. Clips are whole mp3s inside voice.mp3 and are decoded one at a time, so a phone never holds minutes of audio.
   The file may start with an ID3 tag (project files adds one that says the audio is AI-made; keep it), so offsets count from after it. */
const Snd = (() => {
  let ac, bytes, base = 0, src, mute = false, done = () => { };
  const cache = new Map(), ready = fetch('voice.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const h = new Uint8Array(b, 0, 10); if (h[0] === 73 && h[1] === 68 && h[2] === 51) base = 10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9]); bytes = b; }).catch(() => { });
  const ctx = () => { try { if (!ac) { ac = new (self.AudioContext || self.webkitAudioContext)(); try { navigator.audioSession.type = 'playback'; } catch { } } if (ac.state !== 'running') ac.resume(); } catch { } return ac; };
  for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, ctx, { passive: true });
  const tone = (f, g, d, v = .1, type = 'triangle', at = 0) => { if (mute || !ctx()) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + d); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + .02); };
  const hush = () => { try { src?.stop(); } catch { } src = null; done(); done = () => { }; };
  /* say a clip; resolves when it has been said, or at once when there is no sound. rate above 1 is higher and faster */
  async function say(name, rate = 1) {
    hush(); if (mute || !CLIPS[name] || !ctx()) return false; let dead = false; const over = new Promise(r => { done = () => { dead = true; r(false); }; }); await ready; if (dead || !bytes) return false;
    let b = cache.get(name); if (!b) { const [a, n] = CLIPS[name]; try { b = await ac.decodeAudioData(bytes.slice(base + a, base + a + n)); } catch { return false; } cache.set(name, b); if (cache.size > 24) cache.delete(cache.keys().next().value); }
    if (dead) return false; const s = src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 1.6; s.buffer = b; s.playbackRate.value = rate; s.connect(g).connect(ac.destination); s.start();
    return Promise.race([over, new Promise(r => { s.onended = () => r(true); setTimeout(() => r(true), b.duration / rate * 1000 + 400); })]);
  }
  return { say, hush, tone, get base() { return base; }, get mute() { return mute; }, set mute(v) { mute = v; if (v) hush(); },
    tap: () => tone(520, 470, .05, .05), good: (n = 0) => { const f = 440 * 2 ** (Math.min(n, 9) / 12); tone(f, f, .12); tone(f * 1.5, f * 1.5, .22, .1, 'triangle', .09); }, bad: () => tone(200, 120, .28, .08, 'sawtooth'), win: () => [0, 4, 7, 12, 16].forEach((s, i) => tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), .3, .1, 'triangle', i * .11)) };
})();
const muteBtn = st => { const b = $('#mute'), show = () => { b.innerHTML = ic(st.s.mute ? 'off' : 'on'); b.setAttribute('aria-label', st.s.mute ? 'Turn sound on' : 'Turn sound off'); Snd.mute = !!st.s.mute; }; b.onclick = () => { st.s.mute = !st.s.mute; st.keep(); show(); }; show(); };
