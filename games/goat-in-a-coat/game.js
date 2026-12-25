'use strict';
{
  const $ = id => document.getElementById(id), KEY = 'goat-in-a-coat';
  // Each item is [picture, sound, words on the plate]. Words for feeding avoid other hard sounds where they can.
  const plain = s => s.split(' ').map(w => [w, w, w]);
  const LEVELS = [
    { name: 'Funny Noises', sub: 'k, g, coo, go', icon: 'cough', prize: 'cap', intro: 'l_noises', all: true, items: [['cough', 'k-k-k', 'k k k', 'l_cough'], ['gulp', 'g-g-g', 'g g g', 'l_gulp'], ['crow', 'caw-caw-caw', 'caw caw caw'], ['dove', 'coo-coo-coo', 'coo coo coo'], ['baby', 'goo-goo-goo', 'goo goo goo'], ['racer', 'go-go-go', 'go go go']] },
    { name: 'Book or Boot?', sub: 'Listen to the end', icon: 'boot', prize: 'goggles', pairs: [['book', 'boot'], ['bike', 'bite'], ['beak', 'beach'], ['back', 'bat'], ['knock', 'knot']] },
    { name: 'K at the End', sub: 'book, sock, milk', icon: 'book', prize: 'boots', items: plain('book sock bike milk snake rock lock shark') },
    { name: 'Silly Snacks', sub: 'sock cake, milk cow', icon: 'sock-cake', prize: 'kilt', intro: 'l_silly', all: true, items: ['sock-cake', 'rock-cake', 'book-cake', 'snake-cake', 'milk-cow'].map(w => [w, w, w.replace('-', ' ')]) },
    { name: 'Car or Jar?', sub: 'Listen to the start', icon: 'jar', prize: 'scarf', pairs: [['car', 'jar'], ['kick', 'chick'], ['keys', 'cheese'], ['key', 'tea'], ['cap', 'tap'], ['goose', 'juice']] },
    { name: 'K at the Start', sub: 'car, cow, cookie', icon: 'car', prize: 'coat', items: plain('car cow cup cake key corn cookie koala camel') },
    { name: 'G at the End', sub: 'pig, egg, frog', icon: 'pig', prize: 'cape', items: plain('pig egg bug frog bag leg flag') },
    { name: 'G at the Start', sub: 'goose, game, girl', icon: 'goose', prize: 'crown', items: plain('goose gorilla game garlic girl goggles') },
  ];
  let saved = { done: [], wear: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) saved = { done: s.done.filter(k => CLOTHES[k]), wear: s.wear.filter(k => CLOTHES[k]) }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const any = a => a[Math.random() * a.length | 0], calm = matchMedia('(prefers-reduced-motion:reduce)');
  let level = 0, queue = [], total = 0, now = null, busy = false, cheer = 0;

  /* The goat */
  const mood = m => document.querySelectorAll('.goat').forEach(g => g.setAttribute('class', 'goat ' + (m || '')));
  let rest = '';
  const talk = on => mood(on ? 'talk' : rest);
  const say = (...list) => Sound.say(list.flat(), talk);
  function wear(item) {
    if (saved.wear.includes(item)) saved.wear = saved.wear.filter(w => w !== item);
    else saved.wear = [...saved.wear.filter(w => CLOTHES[w].layer !== CLOTHES[item].layer), item];
    save();
  }

  /* Start page */
  function home() {
    Sound.hush(); Sound.micOff(); showMic(); busy = false; now = null; rest = '';
    $('game').hidden = true; $('home').hidden = false; $('hello').innerHTML = goatSVG(saved.wear);
    $('wardrobe').innerHTML = saved.done.map(k => `<button data-k="${k}" aria-pressed="${saved.wear.includes(k)}" aria-label="${CLOTHES[k].name}">${prizePic(k)}</button>`).join('');
    const next = LEVELS.findIndex(l => !saved.done.includes(l.prize));
    $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-i="${i}"${i === next ? ' class="next"' : ''}>${pic(l.icon)}<span><b>${l.name}</b>${l.sub}</span>${saved.done.includes(l.prize) ? `<i aria-label="done">${prizePic(l.prize)}</i>` : ''}</button></li>`).join('');
  }
  const BOX = { cape: '40 240 320 230', boots: '110 400 180 90', kilt: '86 340 228 104', coat: '90 250 220 160', scarf: '120 250 160 125', goggles: '94 100 212 100', cap: '94 14 212 120', crown: '116 12 168 106' };
  const prizePic = k => `<svg viewBox="${BOX[k]}" aria-hidden="true">${CLOTHES[k].svg}</svg>`;
  $('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
  $('wardrobe').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; wear(k); home(); $('wardrobe').querySelector(`[data-k=${k}]`).focus(); };
  $('hello').onclick = () => say('l_hello');

  /* A round */
  function start(i) {
    level = i; const l = LEVELS[i]; Sound.wake(); rest = ''; cheer = 0;
    queue = l.pairs ? shuffle(l.pairs).map((p, n) => ({ pair: shuffle(p), want: p[n % 3 === 2 ? 1 : 0] })) : l.all ? [...l.items] : shuffle(l.items).slice(0, 6);
    total = queue.length; busy = false;
    $('home').hidden = true; $('game').hidden = false; $('end').hidden = true; $('feed').hidden = !!l.pairs; $('pick').hidden = !l.pairs; $('copy').hidden = !!l.pairs; $('note').hidden = true;
    if (l.pairs) { Sound.micOff(); showMic(); }
    $('goat').innerHTML = goatSVG(saved.wear); scrollTo(0, 0); $('back').focus({ preventScroll: true });
    l.pairs ? ask(true) : serve(true);
  }
  function count() { $('left').innerHTML = Array.from({ length: total }, (_, i) => `<i${i < total - queue.length ? ' class="on"' : ''}></i>`).join(''); $('left').setAttribute('aria-label', `${total - queue.length} of ${total} eaten`); }

  /* Say it, then feed it */
  async function serve(first) {
    count(); now = queue[0]; busy = false; rest = 'wait';
    const [p, s, text, lead] = now; $('food').innerHTML = pic(p); $('food').setAttribute('aria-label', `Hear “${text}”`); $('word').textContent = text; if (!calm.matches) $('food').animate([{ transform: 'translateY(60px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    const intro = first ? [LEVELS[level].intro || 'l_hungry', 250] : [];
    turnTo(await say(intro, lead ? [lead, 250] : [], 'w_' + s, first && !lead ? [350, 'l_turn'] : []));
  }
  // The goat holds its mouth open. With "Copy me" on, it also repeats what it heard.
  async function turnTo(ok) {
    if (!ok || !Sound.mic || busy) return;
    await Sound.wait(120); const mine = Sound.turn; $('copy').classList.add('live');
    const heard = await Sound.listen(); if (mine === Sound.turn) $('copy').classList.remove('live');
    if (!heard || mine !== Sound.turn || busy) return;
    talk(true); await Sound.play(heard); if (mine === Sound.turn) talk(false);
  }
  const hear = async () => { if (now && !busy) turnTo(await say('w_' + now[1])); };
  $('slow').onclick = async () => {
    if (!now || busy) return; const s = now[1], two = s.split('-');
    const slow = level === 0 ? ['w_' + s] : two.length > 1 ? ['s_' + two[0], 250, 's_' + two[1]] : ['s_' + s];
    turnTo(await say(slow, 450, 'w_' + s));
  };
  async function eat(from) {
    if (busy) return; busy = true; Sound.hush(); mood('wait');
    const mouth = $('goat').querySelector('.open').getBoundingClientRect(), box = from.getBoundingClientRect(), mx = mouth.x + mouth.width / 2 - box.x - box.width / 2, my = mouth.y + mouth.height / 2 - box.y - box.height / 2;
    const here = getComputedStyle(from).transform; const base = here === 'none' ? '' : here;
    await from.animate([{ transform: base || 'none' }, { transform: `translate(${mx}px,${my}px) scale(.12)`, opacity: 1, offset: .95 }, { transform: `translate(${mx}px,${my}px) scale(.1)`, opacity: 0 }], { duration: calm.matches ? 1 : 420, easing: 'ease-in', fill: 'forwards' }).finished;
    from.style.transform = ''; mood('chewing'); Sound.munch(); await Sound.wait(1050);
  }
  $('give').onclick = async () => {
    if (!now || busy) return; const me = now, food = $('food'); await eat(food); if (me !== now) return;
    queue.shift(); count(); rest = ''; const ok = await say(`l_yum${cheer++ % 5 + 1}`); if (me !== now || !ok) return;
    food.getAnimations().forEach(a => a.cancel()); queue.length ? serve() : finish();
  };
  // The picture can be tapped to hear the word, or dragged into the goat's mouth.
  let drag = null;
  $('food').onpointerdown = e => { if (busy) return; drag = { x: e.clientX, y: e.clientY, far: false }; $('food').setPointerCapture(e.pointerId); };
  $('food').onpointermove = e => { if (!drag) return; const x = e.clientX - drag.x, y = e.clientY - drag.y; if (Math.hypot(x, y) > 12) drag.far = true; if (drag.far) $('food').style.transform = `translate(${x}px,${y}px)`; };
  const drop = e => {
    if (!drag) return; const d = drag; drag = null; if (!d.far) return; skip = true; setTimeout(() => skip = false, 50);
    const g = $('goat').getBoundingClientRect(); if (e.type === 'pointerup' && e.clientX > g.left && e.clientX < g.right && e.clientY > g.top && e.clientY < g.bottom) $('give').click(); else $('food').style.transform = '';
  };
  let skip = false; $('food').onpointerup = drop; $('food').onpointercancel = drop;
  $('food').onclick = () => { if (!skip) hear(); };

  /* Which word did you hear? */
  async function ask(first) {
    count(); now = queue[0]; busy = true; rest = ''; const { pair, want } = now, me = now;
    $('pick').innerHTML = pair.map(w => `<button data-w="${w}">${pic(w)}<span>${w}</span></button>`).join('');
    const show = async w => { const b = $('pick').querySelector(`[data-w=${w}]`); b.classList.add('named'); const ok = await say('w_' + w, 250); b.classList.remove('named'); return ok && me === now; };
    if (!await show(pair[0]) || !await show(pair[1])) return;
    busy = false; rest = 'ears'; say(first ? 'l_listen' : 'l_which', 200, 'w_' + want);
  }
  $('goat').onclick = () => { if (busy || !now) return; now.want ? say('w_' + now.want) : hear(); };
  $('pick').onclick = async e => {
    const b = e.target.closest('button'); if (!b || busy || !now) return; const me = now, w = b.dataset.w;
    if (w !== me.want) { if (!calm.matches) b.animate([0, -9, 9, -6, 6, 0].map(x => ({ transform: `translateX(${x}px)` })), 320); return say('l_thatis', 40, 'w_' + w, 450, 'l_again', 200, 'w_' + me.want); }
    busy = true; b.classList.add('right'); rest = ''; if (!await say(`l_yes${cheer++ % 3 + 1}`, 60, 'w_' + w) || me !== now) return;
    busy = false; await eat(b); if (me !== now) return; queue.shift(); queue.length ? ask() : finish();
  };

  function finish() {
    count(); now = null; busy = false; rest = ''; const k = LEVELS[level].prize, fresh = !saved.done.includes(k);
    if (fresh) saved.done.push(k); if (!saved.wear.includes(k)) wear(k); save();
    $('goat').innerHTML = goatSVG(saved.wear); $('feed').hidden = $('pick').hidden = true; $('copy').hidden = true; Sound.micOff(); showMic(); $('end').hidden = false; $('next').hidden = level === LEVELS.length - 1;
    $('goat').firstElementChild.animate(calm.matches ? [] : [{ transform: 'none' }, { transform: 'translateY(-26px)' }, { transform: 'none' }], { duration: 380, iterations: 3 });
    say(fresh ? 'l_p_' + k : 'l_done'); ($('next').hidden ? $('more') : $('next')).focus({ preventScroll: true });
  }
  $('more').onclick = () => start(level); $('next').onclick = () => start(level + 1); $('back').onclick = home;

  /* Copy me */
  function showMic() { $('copy').setAttribute('aria-pressed', Sound.mic); $('copy').classList.remove('live'); }
  $('copy').onclick = async () => {
    if (Sound.mic) { Sound.hush(); Sound.micOff(); talk(false); return showMic(); }
    const me = now;
    try { await Sound.micOn(); if (me !== now || !now) { Sound.micOff(); return showMic(); } $('note').textContent = 'Say the word, and the goat says it back in your voice. Nothing is saved or sent.'; showMic(); hear(); }
    catch { $('note').textContent = 'The microphone isn’t available here. The game works without it.'; }
    $('note').hidden = false; setTimeout(() => $('note').hidden = true, 6000);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Sound.hush(); Sound.micOff(); showMic(); talk(false); } });
  home();
}
