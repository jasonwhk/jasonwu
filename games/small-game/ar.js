// The phone as a window: AR.start() from a tap asks for motion and the camera, then AR.right, AR.up and AR.ahead say how the phone
// is held (x right, y up, -z ahead, as in the game) and AR.video shows what is behind it. AR.fov() is the camera's angle of view.
const AR = (() => {
const rad = Math.PI / 180, video = document.querySelector('#cam'); let seen = 0, on = false, B = null, base = 0, stream = null, camState = 'off', perms = null, pst = {}, ready;
const framed = !!window.claude?.use; // inside claude.ai the page has to ask claude.ai first, and a yes reloads the page
ready = framed ? window.claude.use('permissions').then(async p => { perms = p; for (const k of ['motion', 'camera']) pst[k] = p ? String(await p.state?.(k) ?? '') : 'unavailable'; }).catch(() => { pst = { motion: 'unavailable', camera: 'unavailable' }; }) : Promise.resolve();
function read(e) { if (e.alpha == null || e.beta == null || e.gamma == null) return; const a = e.alpha * rad, b = e.beta * rad, g = e.gamma * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g), o = (screen.orientation?.angle ?? window.orientation ?? 0) * rad, co = Math.cos(o), so = Math.sin(o);
  // the phone's axes in the world (x east, y north, z up), then turned to match the screen
  const X = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg], Y = [-sa * cb, ca * cb, sb], F = [-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg), -cb * cg], up = Y.map((v, i) => v * co + X[i] * so), right = X.map((v, i) => v * co - Y[i] * so);
  B = [right, up, F]; seen = performance.now(); }
// turn the world so that "ahead" is where the phone points now
function center() { if (!B) return; const F = B[2], U = B[1], flat = Math.hypot(F[0], F[1]); base = flat > .25 ? Math.atan2(F[0], F[1]) : Math.atan2(U[0], U[1]) ; }
const turn = v => { const c = Math.cos(base), s = Math.sin(base); return [v[0] * c - v[1] * s, v[2], -(v[0] * s + v[1] * c)]; };
async function motion() { const D = window.DeviceOrientationEvent; if (!D) return 'none'; if (on && performance.now() - seen < 900) return 'on';
  if (typeof D.requestPermission === 'function') { let r; try { r = await D.requestPermission(); } catch { return 'none'; } if (r !== 'granted') return 'denied'; }
  removeEventListener('deviceorientation', read); addEventListener('deviceorientation', read); const t0 = performance.now(); while (performance.now() - t0 < 1500) { if (seen > t0) { on = true; center(); return 'on'; } await new Promise(r => setTimeout(r, 40)); } removeEventListener('deviceorientation', read); return 'none'; }
async function camera() { if (stream?.getVideoTracks()[0]?.readyState === 'live') { video.play().catch(() => {}); return camState = 'on'; } if (!navigator.mediaDevices?.getUserMedia) return camState = 'none';
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60, min: 24 } } }); } catch (e) { if (e.name === 'OverconstrainedError') try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { return camState = 'denied'; } else return camState = e.name === 'NotAllowedError' ? 'denied' : 'none'; }
  video.srcObject = stream; const back = stream.getVideoTracks()[0].getSettings?.().facingMode !== 'user'; video.classList.toggle('front', !back); try { await video.play(); } catch {} return camState = 'on'; }
function stop() { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; if (camState === 'on') camState = 'off'; }
// must be called straight from a tap: iPhones only ask for motion then
async function start(wantCam) { if (framed) { const want = ['motion', ...(wantCam ? ['camera'] : [])].filter(k => pst[k] !== 'granted' && pst[k] !== 'unavailable'); if (want.length && perms?.request) try { await perms.request(want); for (const k of want) pst[k] = String(await perms.state(k)); } catch {} }
  const m = motion(), c = wantCam ? camera() : Promise.resolve('off'); return { motion: await m, camera: await c }; }
// how the video covers the screen: scale and corner of the picture
function cover() { const W = innerWidth, H = innerHeight, w = video.videoWidth, h = video.videoHeight; if (!w) return null; const s = Math.max(W / w, H / h); return { s, x: (W - w * s) / 2, y: (H - h * s) / 2, w, h }; }
// phone cameras see about 65 degrees along the long side of a video picture
function fov(z = 1) { const v = wide() * rad / 2; return 2 * Math.atan(Math.tan(v) / z) / rad; }
function wide() { const c = camState === 'on' && cover(); if (!c) return innerWidth > innerHeight ? 52 : 68; const f = Math.max(c.w, c.h) / 2 / Math.tan(32.5 * rad) * c.s; return 2 * Math.atan(innerHeight / 2 / f) / rad; }
return { start, stop, center, cover, fov, video, framed, ready, camera, get cam() { return camState === 'on' && video.videoWidth > 0; }, get camState() { return camState; }, get live() { return on && performance.now() - seen < 900; }, get blocked() { return framed && pst.motion === 'unavailable'; }, get basis() { return B && { right: turn(B[0]), up: turn(B[1]), ahead: turn(B[2]) }; } };
})();
