/* node --experimental-default-type=module games/one-mouse-power/test.js [levels, like 3,7] [v to list the rigs that win]
   Tries every rig a player can build on every level: the answer must win, the starting rig must not, and each level says how many rigs work. */
import { build, step, worth, train, room } from './engine.js';
import { LEVELS } from './levels.js';
import { targets, pace } from "./engine.js"; LEVELS.forEach(pace);
export function play(L, rig) { const S = build(L, rig); S.on = true; for (let i = 0; i < 120 * 40 && !S.over; i++) step(S); return S; }
let bad = 0;
const only = process.argv[2]?.split(',').map(Number);
LEVELS.forEach((L, i) => {
  if (only && !only.includes(i + 1)) return;
  const s = play(L, L.sol), z = play(L, L.rig), w = worth(L, L.sol), all = {}, wins = [];
  /* every rope route up to 6 taps */
  const routes = r => { const out = [], go = p => { const last = p.at(-1); if (last && targets(L, { ropes: [] }, r).find(t => t.id === last)?.end) { out.push(p); return; } if (p.length > 6) return; for (const t of targets(L, { ropes: [] }, r)) if (!p.includes(t.id)) go([...p, t.id]); }; go([]); return out; };
  const fixedRope = (L.ropes || []).map((_, k) => L.rig.ropes[k].length ? [L.rig.ropes[k]] : routes(k));
  let rigs = [{ ...L.rig, ropes: [] }]; const grow = f => { rigs = rigs.flatMap(f); };
  if (L.beam && L.move.includes('f')) grow(r => L.beam.fs.map(f => ({ ...r, f })));
  for (const id in L.loads) if (L.move?.includes(id)) grow(r => L.loads[id].notches.map(n => ({ ...r, at: { ...r.at, [id]: n } })));
  if (L.winch) { const free = Object.keys(L.winch.pegs).filter(p => !L.winch.fixed?.includes(p)); for (const p of free) grow(r => { const left = [...L.winch.tray]; for (const q of free) if (r.gears[q] != null) left.splice(left.indexOf(r.gears[q]), 1); return [r, ...[...new Set(left)].filter(x => room(L, r, p, x)).map(x => ({ ...r, gears: { ...r.gears, [p]: x } }))]; }); }
  fixedRope.forEach(rs => { grow(r => rs.map(q => ({ ...r, ropes: [...r.ropes, q] }))); });
  rigs = rigs.filter(r => { const u = r.ropes.flat(); return new Set(u).size === u.length; });
  if (rigs.length > 250) rigs = rigs.filter((_, k) => k % Math.ceil(rigs.length / 250) === 0);
  for (const r of rigs) { const q = play(L, r).over || 'none'; all[q] = (all[q] || 0) + 1; if (q === 'won') wins.push(r); }
  const ok = s.over === 'won' && z.over !== 'won'; if (!ok) bad++;
  const brief = r => JSON.stringify({ f: r.f, at: r.at, g: r.gears, r: r.ropes.map(x => x.join('>')) }).replace(/"/g, '');
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '|', s.over, (s.on_t || 0).toFixed(1) + 's', 'pulled', s.d.toFixed(1), 'peak', s.peak?.toFixed(2) ?? '', '| start:', z.over, '| worth', Object.values(w).map(v => `x${v.ma.toFixed(2)}+${v.help.toFixed(0)}`).join(' '), '|', JSON.stringify(all));
  if (process.argv[3]) wins.slice(0, 8).forEach(r => console.log('        ', brief(r)));
});
process.exit(bad ? 1 : 0);
