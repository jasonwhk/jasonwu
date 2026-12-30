// Which way the phone points. Look.ask() from a tap, then Look.yaw (clockwise, keeps counting past a full turn), Look.pitch (up > 0,
// from the resting position), Look.roll, and Look.onshake. Uses the whole attitude, because alpha alone jumps when a phone is held upright.
const Look = (() => {
const rad = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let seen = 0, head = null, yaw = 0, elev = 0, rest = 0, pitch = 0, roll = 0, on = false, perms = null, permState = '', fresh = true;
const framed = !!window.claude?.use; // a claude.ai page has to ask claude.ai first, and that reloads the page
if (framed) window.claude.use('permissions').then(async p => { perms = p; permState = p ? String(await p.state?.('motion') ?? '') : 'unavailable'; }).catch(() => { permState = 'unavailable'; });
function read(e) { if (e.alpha == null || e.beta == null || e.gamma == null) return; const a = e.alpha * rad, b = e.beta * rad, g = e.gamma * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g), o = (screen.orientation?.angle ?? window.orientation ?? 0) * rad, co = Math.cos(o), so = Math.sin(o);
  // the phone's axes in the world (x east, y north, z up): X right, Y top, F out of the back
  const X = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg], Y = [-sa * cb, ca * cb, sb], F = [-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg), -cb * cg], up = Y.map((v, i) => v * co + X[i] * so), right = X.map((v, i) => v * co - Y[i] * so);
  // upright: the way the back faces. Nearly flat: the way the top points
  const flat = Math.hypot(F[0], F[1]), w = clamp((flat - .15) / .3, 0, 1), hx = F[0] * w + up[0] * (1 - w), hy = F[1] * w + up[1] * (1 - w), h = Math.atan2(hx, hy);
  if (performance.now() - seen > 1500) head = null; seen = performance.now(); if (head != null) { const d = wrap(h - head); if (Math.abs(d) < 1.2) yaw += d; } head = h; elev = Math.asin(clamp(F[2], -1, 1)); if (fresh) { rest = elev; fresh = false; }
  // the resting position follows slowly, so tired arms don't spoil the aim
  pitch = clamp(elev - rest, -.7, 1.1); if (Math.abs(pitch) < .2) rest += (elev - rest) * .002; roll = clamp(Math.atan2(right[2], Math.max(.2, up[2])), -.6, .6) * w; }
let jolt = 0, dir = 0, first = 0; const api = {};
function shake(e) { const a = e.acceleration?.x != null ? e.acceleration : null, g = e.accelerationIncludingGravity, m = a ? Math.hypot(a.x, a.y, a.z) : g?.x != null ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8) : 0, t = performance.now(); if (m > 11 && t - jolt > 70) { if (t - first > 900) { first = t; dir = 0; } jolt = t; if (++dir >= 2) { dir = 0; first = 0; api.onshake?.(); } } }
function center() { fresh = true; pitch = 0; }
// answers 'on', 'denied' or 'none'. Must be called straight from a tap: iPhones only ask then.
async function ask() { const D = window.DeviceOrientationEvent, E = window.DeviceMotionEvent; if (!D) return 'none';
  if (framed && permState !== 'granted' && perms?.request) { if (permState === 'unavailable') return 'none'; try { await perms.request(['motion']); permState = String(await perms.state('motion')); } catch { return 'none'; } if (permState !== 'granted') return permState === 'denied' ? 'denied' : 'none'; }
  const asks = [D, E].filter(k => typeof k?.requestPermission === 'function').map(k => { try { return k.requestPermission(); } catch (e) { return Promise.reject(e); } });
  if (asks.length) { const r = await Promise.allSettled(asks); if (r[0].status === 'rejected') return 'none'; if (r[0].value !== 'granted') return 'denied'; }
  if (!on) { addEventListener('deviceorientation', read); addEventListener('devicemotion', shake); } const t0 = performance.now(); while (performance.now() - t0 < 1100) { if (seen && seen > t0 - 300) { on = true; center(); return 'on'; } await new Promise(r => setTimeout(r, 40)); }
  if (!on) { removeEventListener('deviceorientation', read); removeEventListener('devicemotion', shake); } return 'none'; }
Object.assign(api, { ask, center, framed });
return Object.defineProperties(api, { yaw: { get: () => yaw }, pitch: { get: () => pitch }, roll: { get: () => roll }, on: { get: () => on }, live: { get: () => performance.now() - seen < 700 } });
})();
