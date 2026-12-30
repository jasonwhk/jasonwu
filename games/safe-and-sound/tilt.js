// Reads the phone as a knob. Tilt.ask() from a tap, then Tilt.dial() (radians the phone was twisted clockwise, seen from the front, since the last call)
// and Tilt.lean(grip, dt) (how far the picture has to be turned on the screen, clockwise, to stay upright for the person holding it).
// Works held upright in front of the face, flat on a table, and anywhere in between.
const Tilt = (() => {
const rad = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let seen = 0, M0 = null, acc = 0, phi = 0, grav = null, on = false, perms = null, permState = '';
const framed = !!window.claude?.use; // a claude.ai page has to ask claude.ai first, and that reloads the page
if (framed) window.claude.use('permissions').then(async p => { perms = p; permState = p ? String(await p.state?.('motion') ?? '') : 'unavailable'; }).catch(() => { permState = 'unavailable'; });
function read(e) { if (e.beta == null || e.gamma == null) return; const a = (e.alpha || 0) * rad, b = e.beta * rad, g = e.gamma * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const M = [ca * cg - sa * sb * sg, -sa * cb, ca * sg + sa * sb * cg, sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * sb * cg, -cb * sg, sb, cb * cg];
  // the twist since the last reading, about the axis that comes out of the screen
  if (M0) { const D = (i, j) => M0[i] * M[j] + M0[3 + i] * M[3 + j] + M0[6 + i] * M[6 + j], d = Math.atan2(D(1, 0) - D(0, 1), D(0, 0) + D(1, 1)); if (Math.abs(d) < .8) { phi = wrap(phi + d); if (Math.abs(d) > .0006) acc -= d; } }
  M0 = M; const gx = cb * sg, gy = -sb; grav = Math.hypot(gx, gy) > .5 ? Math.atan2(-gx, -gy) : null; seen = performance.now(); }
function center() { phi = grav ?? 0; acc = 0; }
// answers 'on', 'denied' or 'none'. Must be called straight from a tap: iPhones only ask then.
async function ask() { const D = window.DeviceOrientationEvent, E = window.DeviceMotionEvent; if (!D) return 'none'; let denied = false;
  if (framed && permState !== 'granted' && perms?.request) { if (permState === 'unavailable') return 'none'; try { await perms.request(['motion']); permState = String(await perms.state('motion')); } catch { return 'none'; } if (permState !== 'granted') return permState === 'denied' ? 'denied' : 'none'; }
  const asks = [D, E].filter(k => typeof k?.requestPermission === 'function').map(k => { try { return k.requestPermission(); } catch (e) { return Promise.reject(e); } });
  if (asks.length) { const r = await Promise.allSettled(asks); if (r[0].status === 'rejected') return 'none'; denied = r[0].value !== 'granted'; } if (denied) return 'denied';
  if (!on) addEventListener('deviceorientation', read); const t0 = performance.now(); while (performance.now() - t0 < 1100) { if (seen > t0 - 300 && seen) { on = true; center(); return 'on'; } await new Promise(r => setTimeout(r, 40)); } if (!on) removeEventListener('deviceorientation', read); return 'none'; }
return { ask, center, framed, dial() { const a = acc; acc = 0; return a; }, get on() { return on; },
  lean(grip, dt) { if (!on) return 0; if (grav != null) phi = wrap(phi + wrap(grav - phi) * Math.min(1, dt * 5)); else if (!grip) phi *= Math.exp(-dt * 1.2); return wrap(phi - (screen.orientation?.angle ?? window.orientation ?? 0) * rad); } };
})();
