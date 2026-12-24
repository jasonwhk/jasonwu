/* A bet is a list of equally likely outcomes, or a function that plays it once together with the known odds.
   An outcome is { show: what the player sees, hit: [does racer 1 move, does racer 2, ...] }. */
export const cross = (...lists) => lists.reduce((all, l) => all.flatMap(a => l.map(b => [...a, b])), [[]]);
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const setup = (L, n) => {
  const made = L.make(n), out = { ...made, racers: typeof L.racers === 'function' ? L.racers(n) : L.racers };
  out.odds = made.odds || out.racers.map((_, i) => made.all.filter(o => o.hit[i]).length / made.all.length); return out;
};
export const draw = (S, rnd = Math.random) => S.all ? S.all[Math.floor(rnd() * S.all.length)] : S.play(rnd);
/* Which choices are right: racer numbers for a bet, dial positions for a level with a dial. */
export function answers(L) {
  if (!L.dial) { const { odds } = setup(L), top = Math.max(...odds); return odds.map((p, i) => p > top - 1e-9 ? i : -1).filter(i => i >= 0); }
  const all = range(L.dial.min, L.dial.max).map(n => [n, setup(L, n).odds]);
  if (L.goal === 'fair') return all.filter(q => Math.abs(q[1][0] - q[1][1]) < 1e-9).map(q => q[0]);
  if (L.goal === 'first over half') return [all.find(q => q[1][0] > .5)[0]];
  const top = Math.max(...all.map(q => q[1][0])); return all.filter(q => q[1][0] > top - 1e-9).map(q => q[0]);
}
