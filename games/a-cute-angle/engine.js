/* Points are [x, y] with y going up. */
const R = Math.PI / 180;
export const at = (o, deg, len) => [o[0] + Math.cos(deg * R) * len, o[1] + Math.sin(deg * R) * len];
export const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / R;
/* Where the line from p in direction a meets the line from q in direction b. */
export function meet(p, a, q, b) { const [c, s, d, t] = [Math.cos(a * R), Math.sin(a * R), Math.cos(b * R), Math.sin(b * R)], k = ((q[0] - p[0]) * t - (q[1] - p[1]) * d) / (c * t - s * d); return [p[0] + c * k, p[1] + s * k]; }
/* The angle at v between a and b, 0 to 180. */
export const angle = (v, a, b) => { const d = Math.abs(dir(v, a) - dir(v, b)) % 360; return d > 180 ? 360 - d : d; };
/* +1 if the short way from a to b around v goes against the clock. */
export const turn = (v, a, b) => ((dir(v, b) - dir(v, a)) % 360 + 360) % 360 < 180 ? 1 : -1;
export const asked = L => { const [v, a, b] = L.fig.ask; return Math.round(angle(L.fig.p[v], L.fig.p[a], L.fig.p[b])); };
