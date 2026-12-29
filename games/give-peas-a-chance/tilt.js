// Reads how the phone is held. Works on its own: Tilt.ask() from a tap, then Tilt.x, Tilt.y (radians away from the resting position,
// x > 0 right edge down, y > 0 bottom edge down) and Tilt.turn() (how far the phone was turned round since the last call).
const Tilt = (() => {
const rad = Math.PI / 180; let P = 0, Q = 0, P0 = 0, Q0 = 0, sx = 0, sy = 0, seen = 0, M0 = null, yaw = 0, on = false, perms = null, permState = '';
const framed = !!window.claude?.use; // a claude.ai page has to ask claude.ai first, and that reloads the page
if (framed) window.claude.use('permissions').then(async p => { perms = p; permState = p ? String(await p.state?.('motion') ?? '') : 'unavailable'; }).catch(() => { permState = 'unavailable'; });
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function read(e) { if (e.beta == null || e.gamma == null) return; const a = (e.alpha || 0) * rad, b = e.beta * rad, g = e.gamma * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  // gravity along the phone's own axes, then along the screen's, which differ once the screen has rotated
  const gx = cb * sg, gy = -sb, gz = cb * cg, o = (screen.orientation?.angle ?? window.orientation ?? 0) * rad, X = gx * Math.cos(o) - gy * Math.sin(o), Y = gx * Math.sin(o) + gy * Math.cos(o);
  const first = performance.now() - seen > 1500; Q = Math.asin(Math.max(-1, Math.min(1, X))); P = Math.atan2(-Y, gz); seen = performance.now(); if (first && !on) center();
  const k = .45, near = v => Math.abs(v) < .01 ? 0 : v; sx += (near(Q - Q0) - sx) * k; sy += (near(wrap(P - P0)) - sy) * k;
  // turning round, seen from above: compare this attitude with the last one
  const M = [ca * cg - sa * sb * sg, -sa * cb, ca * sg + sa * sb * cg, sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * sb * cg]; if (M0) { const m = (i, j) => M[i * 3] * M0[j * 3] + M[i * 3 + 1] * M0[j * 3 + 1] + M[i * 3 + 2] * M0[j * 3 + 2], d = Math.atan2(m(1, 0) - m(0, 1), m(0, 0) + m(1, 1)); if (Math.abs(d) > .0012 && Math.abs(d) < .5) yaw += d; } M0 = M; }
function center() { P0 = P; Q0 = Q; sx = sy = 0; yaw = 0; }
// answers 'on', 'denied' or 'none'. Must be called straight from a tap: iPhones only ask then.
async function ask() { const D = window.DeviceOrientationEvent, E = window.DeviceMotionEvent; if (!D) return 'none'; let denied = false;
  if (framed && permState !== 'granted' && perms?.request) { if (permState === 'unavailable') return 'none'; try { await perms.request(['motion']); permState = String(await perms.state('motion')); } catch { return 'none'; } if (permState !== 'granted') return permState === 'denied' ? 'denied' : 'none'; }
  const asks = [D, E].filter(k => typeof k?.requestPermission === 'function').map(k => { try { return k.requestPermission(); } catch (e) { return Promise.reject(e); } });
  if (asks.length) { const r = await Promise.allSettled(asks); if (r[0].status === 'rejected') return 'none'; denied = r[0].value !== 'granted'; } if (denied) return 'denied';
  if (!on) addEventListener('deviceorientation', read); const t0 = performance.now(); while (performance.now() - t0 < 1100) { if (seen > t0 - 300 && seen) { on = true; center(); return 'on'; } await new Promise(r => setTimeout(r, 40)); } if (!on) removeEventListener('deviceorientation', read); return 'none'; }
return { ask, center, framed, get x() { return sx; }, get y() { return sy; }, turn() { const y = yaw; yaw = 0; return y; }, get on() { return on; }, get fresh() { return performance.now() - seen < 700; } };
})();
