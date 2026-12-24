/* Shared by the math games: levels, saving, sound, dialogs, and a board that always fills its space.
   A game gives kit() its levels and a few functions; see the comment at kit(). */
export const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* A small random source that gives the same numbers for the same seed, for scenery. */
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Sound ---------- */
let ctx, loud = true;
export function tone(f, { at = 0, len = .18, type = 'triangle', vol = .16, to } = {}) {
  if (!loud) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .03);
  } catch {}
}
export const sound = {
  tap: () => tone(420, { len: .08 }),
  good: (n = 0) => { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][n % 8] / 12); tone(f, { len: .3 }); tone(f * 2, { len: .2, vol: .05 }); },
  bad: () => tone(170, { len: .3, to: 90, type: 'square', vol: .06 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: .1 + i * .11, len: i === 3 ? .7 : .25 })),
};

/* kit({ id, levels, box, draw, start, hint, undo, canUndo })
   id       name for saving on this device
   levels   [{ t: title, say: text at the start, why: text after winning, ... }]
   box      level => [width, height] that must always be visible, starting at 0,0
   start    level => set the level up (the kit calls draw right after)
   draw     view => draw everything; view is { x, y, w, h }, the box widened to the shape of the screen
   hint     () => text to show, or nothing
   undo     () => take back one step; canUndo says if there is one. Leave both out if there is nothing to undo. */
export function kit(game) {
  const { levels } = game, key = 'math-' + game.id, board = $('board');
  let save = { at: 0, done: {}, sound: true }, run = 0;
  try { save = { ...save, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch {}
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(save)); } catch {} };

  document.querySelector('footer').innerHTML = `<div class="top"><h2 id="name"></h2><span id="count"></span></div><p id="msg" role="status"></p><div id="controls"></div><button id="next" class="main" hidden></button>
    <div id="tools"><button id="levelsB">Levels</button><button id="undo">Undo</button><button id="reset">Restart</button><button id="hint">Hint</button><button id="helpB">Help</button></div>`;
  document.body.insertAdjacentHTML('beforeend', '<dialog id="levels" aria-labelledby="levelsT"><h2 id="levelsT" tabindex="-1" autofocus>Levels</h2><div id="list"></div><button class="close">Close</button></dialog>');

  const api = {
    level: null, won: false, view: null, board,
    tell(text) { $('msg').textContent = text; },
    count(text) { $('count').textContent = text; },
    /* Draw again, keeping the keyboard focus on the same piece. */
    draw() {
      const f = document.activeElement?.closest?.('#board [data-f]')?.dataset.f;
      game.draw(api.view); if (game.undo) $('undo').disabled = api.won || !game.canUndo();
      if (f) board.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
    },
    win(text = api.level.why) {
      api.won = true; save.done[save.at] = 1; keep(); sound.win(); api.tell(text);
      $('next').textContent = save.at < levels.length - 1 ? 'Next level' : 'Pick another level';
      $('next').hidden = false; $('controls').hidden = true; $('hint').disabled = true; if (game.undo) $('undo').disabled = true;
    },
    /* f gets 0 to 1. Resolves to false if the level was left or restarted meanwhile. */
    tween(ms, f, ease = t => t * t * (3 - 2 * t)) {
      const mine = run;
      if (calm.matches || ms <= 0) { f(1); return Promise.resolve(true); }
      return new Promise(done => { const t0 = performance.now(); const step = now => { if (mine !== run) return done(false); const t = clamp((now - t0) / ms, 0, 1); f(ease(t)); t < 1 ? requestAnimationFrame(step) : done(true); }; requestAnimationFrame(step); });
    },
    wait(ms) { const mine = run; return new Promise(done => setTimeout(() => done(mine === run), ms)); },
    /* Where a pointer is, in board units. */
    at(e) { const r = board.getBoundingClientRect(), v = api.view; return [v.x + (e.clientX - r.x) / r.width * v.w, v.y + (e.clientY - r.y) / r.height * v.h]; },
    open(n) {
      run++; save.at = clamp(n | 0, 0, levels.length - 1); keep(); const L = api.level = levels[save.at];
      api.won = false; $('name').textContent = `${save.at + 1}. ${L.t}`; api.tell(L.say); api.count('');
      $('next').hidden = true; $('controls').hidden = false; $('hint').disabled = false;
      game.start(L, save.at); fit();
    },
  };
  function fit() {
    const r = board.getBoundingClientRect(); if (!r.width || !r.height) return;
    const [w, h] = game.box(api.level, r.width / r.height), k = Math.min(r.width / w, r.height / h), W = r.width / k, H = r.height / k;
    api.view = { x: (w - W) / 2, y: (h - H) / 2, w: W, h: H };
    board.setAttribute('viewBox', `${api.view.x} ${api.view.y} ${W} ${H}`); api.draw();
  }

  if (!game.undo) $('undo').remove();
  const setSound = on => { loud = save.sound = on; $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); keep(); };
  setSound(save.sound); $('sound').onclick = () => { setSound(!loud); sound.tap(); };
  if (game.undo) $('undo').onclick = () => { sound.tap(); game.undo(); api.draw(); };
  $('reset').onclick = () => { sound.tap(); api.open(save.at); };
  $('hint').onclick = () => { const text = game.hint(); if (text) api.tell(text); };
  $('helpB').onclick = () => $('help').showModal();
  $('levelsB').onclick = () => {
    $('list').innerHTML = levels.map((L, i) => `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}" aria-label="${i + 1}. ${L.t}${save.done[i] ? ', solved' : ''}" ${i === save.at ? 'aria-current="true"' : ''}>${i + 1}</button>`).join('');
    $('levels').showModal();
  };
  $('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); api.open(+b.dataset.n); } };
  $('next').onclick = () => { if (save.at < levels.length - 1) { api.open(save.at + 1); $('board').focus?.({ preventScroll: true }); } else $('levelsB').click(); };
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.classList.contains('close')) d.close(); });
  /* A piece that can be tapped also answers to Enter and Space. */
  board.addEventListener('keydown', e => { const t = e.target.closest('.tap'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); game.press?.(t); } });
  new ResizeObserver(() => { if (api.level) fit(); }).observe(board);
  api.first = () => api.open(save.at);
  return api;
}
