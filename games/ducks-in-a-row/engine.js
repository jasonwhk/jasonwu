/* The rule makes the whole row, so the gaps and the right eggs follow from it. */
export const row = L => [...Array(L.n).keys()].map(i => String(L.rule(i)));
export const eggs = L => { const r = row(L), all = [...L.gaps.map(i => r[i]), ...L.more.map(String)]; return all.map((v, i) => [v, (i * 7 + 3) % 11 + i / 20]).sort((a, b) => a[1] - b[1]).map(e => e[0]); };
export const wrong = (L, put) => { const r = row(L); return L.gaps.filter(g => put[g] !== undefined && put[g] !== r[g]); };
