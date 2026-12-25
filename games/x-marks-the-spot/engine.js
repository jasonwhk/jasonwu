/* Clues are small lists, so that the text and the check can never disagree. */
const sg = n => String(n).replace('-', '−'), pt = ([x, y]) => `(${sg(x)}, ${sg(y)})`, way = (n, a, b) => `${Math.abs(n)} ${n > 0 ? a : b}`;
const steps = (dx, dy) => [dx && way(dx, 'right', 'left'), dy && way(dy, 'up', 'down')].filter(Boolean).join(' and ');
const term = (m, c) => `y = ${m === 1 ? '' : m === -1 ? '−' : m === .5 ? '½' : sg(m)}x${c ? (c > 0 ? ' + ' : ' − ') + Math.abs(c) : ''}`;
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const NAMES = { palm: 'the palm tree', skull: 'the skull', hut: 'the hut', boat: 'the boat', rock: 'the volcano' };
const CLUES = {
  at: [(M, x, y) => `The chest is at ${pt([x, y])}.`, (p, M, x, y) => p[0] === x && p[1] === y],
  x: [(M, v) => `x = ${sg(v)}`, (p, M, v) => p[0] === v], y: [(M, v) => `y = ${sg(v)}`, (p, M, v) => p[1] === v],
  line: [(M, m, c) => term(m, c), (p, M, m, c) => p[1] === m * p[0] + c],
  sum: [(M, n) => `x + y = ${sg(n)}`, (p, M, n) => p[0] + p[1] === n], diff: [(M, n) => `x − y = ${sg(n)}`, (p, M, n) => p[0] - p[1] === n], prod: [(M, n) => `x × y = ${sg(n)}`, (p, M, n) => p[0] * p[1] === n],
  neg: [(M, a) => `${a} is negative.`, (p, M, a) => p[a === 'x' ? 0 : 1] < 0], more: [(M, a, b) => `${a} is greater than ${b}.`, (p, M, a) => a === 'x' ? p[0] > p[1] : p[1] > p[0]],
  step: [(M, a, dx, dy) => `From ${NAMES[a]}, go ${steps(dx, dy)}.`, (p, M, a, dx, dy) => p[0] === M[a][0] + dx && p[1] === M[a][1] + dy],
  mid: [(M, a, b) => `Exactly halfway between ${NAMES[a]} and ${NAMES[b]}.`, (p, M, a, b) => p[0] * 2 === M[a][0] + M[b][0] && p[1] * 2 === M[a][1] + M[b][1]],
  beyond: [(M, a, b) => `Walk from ${NAMES[a]} to ${NAMES[b]}, then the same way again.`, (p, M, a, b) => p[0] === 2 * M[b][0] - M[a][0] && p[1] === 2 * M[b][1] - M[a][1]],
  even: [(M, a, b) => `Just as far from ${NAMES[a]} as from ${NAMES[b]}.`, (p, M, a, b) => d2(p, M[a]) === d2(p, M[b])],
  far: [(M, a, d) => `Exactly ${d} away from ${NAMES[a]}, as the parrot flies.`, (p, M, a, d) => d2(p, M[a]) === d * d], zero: [(M, d) => `Exactly ${d} away from (0, 0), as the parrot flies.`, (p, M, d) => d2(p, [0, 0]) === d * d],
  on: [(M, a, b) => `In one straight line with ${NAMES[a]} and ${NAMES[b]}.`, (p, M, a, b) => (M[b][0] - M[a][0]) * (p[1] - M[a][1]) === (M[b][1] - M[a][1]) * (p[0] - M[a][0])],
  flip: [(M, a, axis) => `Where ${NAMES[a]} lands if you flip it over the ${axis}-axis.`, (p, M, a, axis) => axis === 'y' ? p[0] === -M[a][0] && p[1] === M[a][1] : p[0] === M[a][0] && p[1] === -M[a][1]],
  turn: [(M, a) => `Where ${NAMES[a]} lands after a quarter turn to the left around (0, 0).`, (p, M, a) => p[0] === -M[a][1] && p[1] === M[a][0]],
  box: [(M, a, b, c) => `The fourth corner of a rectangle with ${NAMES[a]}, ${NAMES[b]} and ${NAMES[c]}.`, (p, M, a, b, c) => p[0] === M[a][0] + M[c][0] - M[b][0] && p[1] === M[a][1] + M[c][1] - M[b][1]],
};
export const text = (L, c) => CLUES[c[0]][0](L.marks || {}, ...c.slice(1));
export const fits = (L, c, p) => CLUES[c[0]][1](p, L.marks || {}, ...c.slice(1));
export const points = L => { const [a, b] = L.grid, all = []; for (let x = a; x <= b; x++) for (let y = a; y <= b; y++) all.push([x, y]); return all; };
export const solve = L => points(L).filter(p => L.clues.every(c => fits(L, c, p)));
export { pt };
