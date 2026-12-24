/* Honest animals only say true things, liars only say false things.
   Statements: ['H',x] honest, ['L',x] liar, ['and',a,b], ['or',a,b], ['if',a,b], ['not',a],
   ['same',x,y], ['diff',x,y], ['n',k] exactly k liars, ['min',k] at least k, ['odd'], ['fact',text,truth]. */
export const NAMES = { O: 'Olga', B: 'Bruno', P: 'Pippa', T: 'Otto', Z: 'Ziggy' };
const NUM = ['none', 'one', 'two', 'three', 'four', 'five'];

export function truth(s, w) {
  const liars = Object.values(w).filter(h => !h).length;
  switch (s[0]) {
    case 'H': return w[s[1]];
    case 'L': return !w[s[1]];
    case 'and': return truth(s[1], w) && truth(s[2], w);
    case 'or': return truth(s[1], w) || truth(s[2], w);
    case 'if': return !truth(s[1], w) || truth(s[2], w);
    case 'not': return !truth(s[1], w);
    case 'same': return w[s[1]] === w[s[2]];
    case 'diff': return w[s[1]] !== w[s[2]];
    case 'n': return liars === s[1];
    case 'min': return liars >= s[1];
    case 'odd': return liars % 2 === 1;
    case 'fact': return s[2];
  }
  throw Error(s[0]);
}
/* Everyone's statement has to be true exactly when they are honest. */
export const clash = (says, w) => Object.keys(says).filter(x => truth(says[x], w) !== w[x]);
export function solve(says) {
  const who = Object.keys(says), all = [];
  for (let m = 0; m < 2 ** who.length; m++) { const w = Object.fromEntries(who.map((x, i) => [x, !!(m >> i & 1)])); if (!clash(says, w).length) all.push(w); }
  return all;
}
export function words(s, me) { const t = part(s, me); return t[0].toUpperCase() + t.slice(1) + '.'; }
function part(s, me) {
  const is = (x, h) => `${x === me ? 'I am' : NAMES[x] + ' is'} ${h ? 'honest' : 'a liar'}`, pair = (x, y) => x === me ? `${NAMES[y]} and I` : y === me ? `${NAMES[x]} and I` : `${NAMES[x]} and ${NAMES[y]}`;
  switch (s[0]) {
    case 'H': return is(s[1], true);
    case 'L': return is(s[1], false);
    case 'and': return s[1][0] === s[2][0] && 'HL'.includes(s[1][0]) ? `${pair(s[1][1], s[2][1])} are both ${s[1][0] === 'H' ? 'honest' : 'liars'}` : `${part(s[1], me)} and ${part(s[2], me)}`;
    case 'or': return `${part(s[1], me)} or ${part(s[2], me)}, or both`;
    case 'if': return `if ${part(s[1], me)}, then ${part(s[2], me)}`;
    case 'not': return `it is not true that ${part(s[1], me)}`;
    case 'same': return `${pair(s[1], s[2])} are the same: both honest or both liars`;
    case 'diff': return `one of ${pair(s[1], s[2]).replace(/ I$/, ' me')} is honest, the other is a liar`;
    case 'n': return `exactly ${NUM[s[1]]} of us ${s[1] === 1 ? 'is a liar' : 'are liars'}`;
    case 'min': return `at least ${NUM[s[1]]} of us ${s[1] === 1 ? 'is a liar' : 'are liars'}`;
    case 'odd': return 'the number of liars here is odd';
    case 'fact': return s[1];
  }
}
