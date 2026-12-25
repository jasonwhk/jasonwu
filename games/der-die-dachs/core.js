/* The rules of the game, with no screen: reads the lessons, checks answers, picks questions and plans reviews.
   Runs in the page and in Node (tests/). */
const LEVELS = [], LESSONS = [];
const LEVEL = (id, name, layer, about) => LEVELS.push({ id, name, layer, about, lessons: [] });

const L = (id, sign, title, de, text) => {
  const o = { id, sign, title, de, level: LEVELS.at(-1), rules: [], table: [], ex: [], items: [], drills: [] };
  for (const raw of text.trim().split('\n')) {
    const c = raw[0], rest = raw.slice(1).trim();
    if (c === '-') o.rules.push(rest);
    else if (c === '|') o.table.push(raw.slice(1).split('|').map(x => x.trim()));
    else if (c === 'e') o.ex.push(rest.split(' = '));
    else if (c === '@') { const [n, a] = rest.split(':'); o.drills.push([n, a]); }
    else o.items.push(raw.trim());
  }
  o.level.lessons.push(o); LESSONS.push(o);
};

/* One line of a lesson becomes a question:
   gap    parts: strings and gaps {opts, right} or {typed, right, hint}
   build  first, orders (all accepted), end
   fix    words, bad (which one is wrong), right
   match  pairs */
function parse(line) {
  const k = line[0]; let s = line.slice(1).trim(), why = '', en = '';
  if (k === '&') return { k: 'match', line, pairs: s.split('; ').map(p => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }) };
  let i = s.indexOf(' # '); if (i > 0) { why = s.slice(i + 3); s = s.slice(0, i); }
  i = s.indexOf(' = '); if (i > 0) { en = s.slice(i + 3); s = s.slice(0, i); }
  const q = { line, en: en.trim(), why: why.trim() };
  if (k === '?') {
    q.k = 'gap'; q.parts = s.split(/(\{.*?\}|\[.*?\])/).filter(x => x).map(p => {
      if (p[0] === '{') { const opts = p.slice(1, -1).split('|'); return { opts, right: opts[0] }; }
      if (p[0] === '[') { const m = p.match(/^\[(.*?)(?:<(.*)>)?\]$/), all = m[1].split('/'); return { typed: all, right: all[0], hint: m[2] || '' }; }
      return p;
    });
    q.full = q.parts.map(p => p.right ?? p).join('').replace(/– /g, '').replace(/ {2,}/g, ' ');
  } else if (k === '>') {
    q.k = 'build'; const all = s.split(' ~ ').map(o => o.split('|').map(x => x.trim())); q.first = all[0][0]; q.orders = all.map(o => o.slice(1));
    q.end = /[?]$/.test(q.en) ? '?' : /!$/.test(q.en) ? '!' : '.'; q.full = all[0].join(' ') + q.end;
  } else if (k === '!') {
    q.k = 'fix'; q.words = []; s.split(/(\*.*?\*[.,!?]*)/).forEach(p => {
      if (p[0] === '*') { const m = p.match(/^\*(.*?)>(.*?)\*(.*)$/); q.bad = q.words.length; q.right = m[2]; q.words.push(m[1] + m[3]); q.tail = m[3]; } else q.words.push(...p.trim().split(' ').filter(x => x));
    });
    q.full = q.words.map((w, j) => j === q.bad ? q.right + (q.right ? q.tail : '') : w).filter(x => x).join(' ');
  }
  return q;
}

const tidy = s => s.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/[.!?]$/, '');
const plain = s => tidy(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
/* 'yes', 'almost' (accepted: capitals, or ae for ä) or 'no' */
function checkTyped(given, all) {
  if (all.some(a => tidy(a) === tidy(given))) return 'yes';
  return all.some(a => plain(a) === plain(given)) ? 'almost' : 'no';
}
const checkBuild = (given, q) => q.orders.some(o => o.join(' ') === given.join(' '));

function randomFrom(seed) {
  let a = seed >>> 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const r = { f, n: m => Math.floor(f() * m), chance: p => f() < p, pick: l => l[Math.floor(f() * l.length)], shuffle: l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, some: (l, n) => r.shuffle(l).slice(0, n) };
  return r;
}
const drillLine = ([name, arg], r) => DRILLS[name](r, arg);
const hash = s => { let h = 5381; for (const c of s) h = h * 33 ^ c.codePointAt(0); return h >>> 0; };

/* The questions of one run through a lesson: unseen ones first (plays = how often it was finished), easy kinds before hard ones. */
const RANK = { gap: 0, match: 1, fix: 2, build: 3 };
function lessonRun(l, plays, r, size = 12) {
  const order = randomFrom(hash(l.id)).shuffle(l.items), drills = l.drills.length ? 3 : 0, need = Math.min(size - drills, order.length), at = plays * need;
  const lines = Array.from({ length: need }, (_, i) => order[(at + i) % order.length]);
  for (let g = 0; lines.length < need + drills && g < 60; g++) { const d = drillLine(r.pick(l.drills), r); if (!lines.includes(d)) lines.push(d); }
  const rank = q => RANK[q.k] + (q.k === 'gap' && q.parts.some(p => p.typed) ? 2.5 : 0);
  return lines.map(x => ({ ...parse(x), lesson: l.id })).sort((a, b) => rank(a) - rank(b));
}
/* Mixed questions from many lessons (bosses, level test, sprint). only: a test for the question. */
function mixed(lessons, n, r, only = () => true) {
  const out = [], seen = new Set(), bag = r.shuffle(lessons);
  for (let i = 0; out.length < n && i < n * 40; i++) {
    const l = bag[i % bag.length], line = l.drills.length && r.chance(.3) ? drillLine(r.pick(l.drills), r) : r.pick(l.items);
    if (seen.has(line)) continue;
    const q = parse(line); if (only(q)) { seen.add(line); out.push({ ...q, lesson: l.id }); }
  }
  return out;
}

/* Reviews: a wrong answer goes to the larder and comes back after 1, 3, 7, 16 and 35 days, then it is learnt. */
const GAPS = [0, 1, 3, 7, 16, 35];
const today = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
function storeWrong(larder, q, day) {
  const e = larder.find(x => x.q === q.line); if (e) { e.box = 0; e.due = day; return; }
  larder.push({ q: q.line, l: q.lesson, box: 0, due: day }); if (larder.length > 300) larder.splice(larder.findIndex(x => x.box === Math.max(...larder.map(y => y.box))), 1);
}
function reviewed(larder, line, ok, day) {
  const i = larder.findIndex(x => x.q === line); if (i < 0) return; const e = larder[i];
  if (!ok) { e.box = 0; e.due = day; return; }
  if (++e.box >= GAPS.length) larder.splice(i, 1); else e.due = day + GAPS[e.box];
}
const starsFor = wrong => wrong <= 1 ? 3 : wrong <= 4 ? 2 : 1;
if (typeof module !== 'undefined') module.exports = { LEVELS, LESSONS, LEVEL, L, parse, checkTyped, checkBuild, randomFrom, lessonRun, mixed, storeWrong, reviewed, today, starsFor, drillLine, GAPS };
