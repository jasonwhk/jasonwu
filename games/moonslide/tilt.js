// Moonslide: steering by leaning the phone like a wheel. start() has to be called straight from a tap, because iPhones only ask for motion access then.
const Tilt = (() => {
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v; let on = false, roll = 0, zero = 0, seen = 0, angle = null, waiting = null, hooked = false, trying = null;
const turned = () => (screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : +window.orientation || 0) * RAD;
// Which way is up, seen from the screen. Going through this direction instead of the raw angles gives no jumps, however the phone is held.
function lean(beta, gamma, a) { const b = beta * RAD, g = gamma * RAD, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b); return Math.asin(clamp(-(x * Math.cos(a) - y * Math.sin(a)), -1, 1)) / RAD; }
function hear(e) { if (e.beta === null || e.gamma === null || e.beta === undefined) return; const a = turned(), r = lean(e.beta, e.gamma, a); if (angle !== a) { angle = a; roll = r; zero = clamp(r, -20, 20); } roll += (r - roll) * .6; seen = performance.now(); on = true; if (waiting) { waiting('ok'); waiting = null; } }
// answers 'ok', 'denied' (the person or the phone said no) or 'none' (no sensor, or a frame that blocks it)
function start() { if (on && performance.now() - seen < 1500) return Promise.resolve('ok'); return trying ||= (async () => { on = false; const D = window.DeviceOrientationEvent; if (!D) return 'none';
  if (typeof D.requestPermission === 'function') { let r; try { r = await D.requestPermission(); } catch { return 'none'; } if (r !== 'granted') return 'denied'; }
  if (!hooked) { addEventListener('deviceorientation', hear); hooked = true; } return new Promise(ok => { waiting = ok; setTimeout(() => { if (waiting === ok) { waiting = null; ok('none'); } }, 1000); }); })().finally(() => { trying = null; }); }
return { start, lean, get on() { return on; }, level() { zero = clamp(roll, -20, 20); }, settle(k) { zero += (clamp(roll, -20, 20) - zero) * k; }, steer(full) { const d = roll - zero, a = Math.max(0, Math.abs(d) - 1.2) / (full - 1.2); return Math.sign(d) * Math.min(1, a) ** 1.15; } };
})();
