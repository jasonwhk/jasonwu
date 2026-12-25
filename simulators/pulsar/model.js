// Pulsar emission model. Units: light-cylinder radius R_LC = c = Omega = 1, so a phase in radians is also a light travel distance.
// Everything is a snapshot at t = 0 with the magnetic axis in the x-z plane and the spin axis along +z.
// The whole pattern turns rigidly, so a photon leaving position p along unit vector n arrives at phase
//   phase = -azimuth(n) - p.n      (Bai & Spitkovsky 2010, eq. 5)
const Pulsar = (() => {
  const TAU = 2 * Math.PI, KM_RLC = 299792.458 / TAU; // R_LC in km for P = 1 s
  const R_STAR = 12, COMPACT = 2 * 1.4 * 1.476625 / R_STAR; // 12 km, 1.4 solar masses, u = r_s / R
  let sa = 0, ca = 1, retarded = true, bx = 0, by = 0, bz = 0; // bx, by, bz: last field direction

  function field(x, y, z) {
    const r2 = x * x + y * y + z * z, r = Math.sqrt(r2), i = 1 / r, X = x * i, Y = y * i, Z = z * i;
    if (!retarded) {
      const d = 3 * (sa * X + ca * Z);
      bx = d * X - sa; by = d * Y; bz = d * Z - ca;
    } else { // times r^3: m + r m' + r^2 m'' at the retarded time -r
      const c = Math.cos(r) * sa, s = -Math.sin(r) * sa;
      const ax = c - r * s, ay = s + r * c, qx = -r2 * c, qy = -r2 * s;
      const d = X * (3 * ax + qx) + Y * (3 * ay + qy) + Z * 3 * ca;
      bx = d * X - ax - qx; by = d * Y - ay - qy; bz = d * Z - ca;
    }
    const n = 1 / Math.sqrt(bx * bx + by * by + bz * bz);
    bx *= n; by *= n; bz *= n;
  }
  // Photon direction: a particle at c sliding out along B while the pattern turns, beta = k b + Omega x r with |beta| = 1.
  function beam(x, y, z, out) {
    field(x, y, z);
    if (!retarded) { out[0] = bx; out[1] = by; out[2] = bz; return out; }
    const vx = -y, vy = x, d = bx * vx + by * vy, k = -d + Math.sqrt(Math.max(0, d * d + 1 - vx * vx - vy * vy));
    out[0] = k * bx + vx; out[1] = k * by + vy; out[2] = k * bz;
    return out;
  }
  // One midpoint step along B, sign = +1 or -1
  const pos = [0, 0, 0];
  function step(h) {
    field(pos[0], pos[1], pos[2]);
    const x = pos[0] + bx * h / 2, y = pos[1] + by * h / 2, z = pos[2] + bz * h / 2;
    field(x, y, z);
    pos[0] += bx * h; pos[1] += by * h; pos[2] += bz * h;
  }
  const rad = () => Math.hypot(pos[0], pos[1], pos[2]);
  // Point at magnetic colatitude th, magnetic azimuth a, radius r
  function foot(th, a, r) {
    const s = Math.sin(th) * r, c = Math.cos(th) * r, u = s * Math.cos(a), v = s * Math.sin(a);
    pos[0] = u * ca + c * sa; pos[1] = v; pos[2] = -u * sa + c * ca;
  }
  const colat = () => { // magnetic colatitude and azimuth of pos
    const r = rad(), u = pos[0] * ca - pos[2] * sa, c = pos[0] * sa + pos[2] * ca;
    return [Math.acos(Math.max(-1, Math.min(1, c / r))), Math.atan2(pos[1], u)];
  };
  function opens(th, a, r0) {
    foot(th, a, r0);
    let top = 0;
    for (let i = 0; i < 1500; i++) {
      const r = rad();
      step(Math.min(.03, .06 * r));
      if (pos[0] * pos[0] + pos[1] * pos[1] >= 1) return true;
      const q = rad();
      if (q > top) top = q; else if (q < .8 * top) return false;
    }
    return true;
  }
  const lerpRing = (ring, a) => {
    const n = ring.length, f = ((a / TAU) % 1 + 1) % 1 * n, i = Math.floor(f), t = f - i;
    return ring[i % n] * (1 - t) + ring[(i + 1) % n] * t;
  };

  // Rim of the open field lines, as magnetic colatitude against azimuth
  function rim(r0, N) {
    const out = new Float64Array(N), guess = Math.asin(Math.sqrt(Math.min(.9, r0)));
    for (let j = 0; j < N; j++) {
      let lo = .4 * guess, hi = 2.2 * guess;
      for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2; if (opens(m, j / N * TAU, r0)) lo = m; else hi = m; }
      out[j] = (lo + hi) / 2;
    }
    return out;
  }
  // The same rim carried along the field lines to another radius
  function carry(ring, r0, r) {
    if (r <= r0) return ring.map(t => t * Math.sqrt(r / r0));
    const N = ring.length, a = [], t = [];
    for (let j = 0; j < N; j++) {
      foot(ring[j], j / N * TAU, r0);
      let q = r0;
      for (let i = 0; i < 2000 && q < r * .99999; i++) { step(Math.min(.02, .04 * q, Math.max(1e-5, r - q))); q = rad(); }
      const c = colat(); a.push((c[1] + TAU) % TAU); t.push(c[0]);
    }
    const order = a.map((_, i) => i).sort((i, j) => a[i] - a[j]), out = new Float64Array(N);
    for (let j = 0, k = 0; j < N; j++) {
      const x = j / N * TAU;
      while (k < N && a[order[k]] < x) k++;
      const i1 = order[k % N], i0 = order[(k + N - 1) % N];
      const x0 = a[i0] - (k === 0 ? TAU : 0), x1 = a[i1] + (k === N ? TAU : 0);
      out[j] = t[i0] + (t[i1] - t[i0]) * (x1 > x0 ? (x - x0) / (x1 - x0) : 0);
    }
    return out;
  }

  const NP = 180, NZ = 90; // sky map: 2 degrees of phase by 2 degrees of viewing angle
  function gamma(o, ring, r0, fine) {
    const map = new Float64Array(NP * NZ), P = [], dir = [0, 0, 0]; let count = 0; // points are kept for drawing only, one in three
    const put = (ph, ze, w) => {
      const f = ph * NP - .5, g = ze / Math.PI * NZ - .5, i = Math.floor(f), j = Math.floor(g), u = f - i, v = g - j;
      for (let b = 0; b < 2; b++) {
        const jj = j + b; if (jj < 0 || jj >= NZ) continue;
        for (let a = 0; a < 2; a++) map[jj * NP + (i + a + NP) % NP] += w * (a ? u : 1 - u) * (b ? v : 1 - v);
      }
    };
    const emit = (w, onMap) => {
      const [x, y, z] = pos, ze = Math.acos(Math.max(-1, Math.min(1, dir[2])));
      let ph = -Math.atan2(dir[1], dir[0]);
      if (retarded) ph -= x * dir[0] + y * dir[1] + z * dir[2];
      ph = ((ph / TAU) % 1 + 1) % 1;
      const p2 = (ph + .5) % 1; // the other pole is the mirror image through the centre
      if (count++ % 3 === 0) P.push(x, y, z, ph, ze, w, -x, -y, -z, p2, Math.PI - ze, w);
      if (onMap) { put(ph, ze, w); put(p2, Math.PI - ze, w); }
    };
    if (o.site === 'sheet') {
      // Striped wind: the sheet sits where the retarded moment is perpendicular to the radius, and beams radially outward.
      const d = .03 + .5 * o.gap;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NP; i++) {
        const ze = (j + .5) / NZ * Math.PI, c = ca * Math.cos(ze) + sa * Math.sin(ze) * Math.cos((i + .5) / NP * TAU);
        map[j * NP + i] = Math.sin(ze) ** 2 * Math.exp(-c * c / (2 * d * d));
      }
      const nz = fine ? 70 : 40;
      for (let j = 0; j < nz; j++) {
        const ze = (j + .5) / nz * Math.PI / 2 + 0, c = -ca / Math.tan(ze) / (sa || 1e-9);
        if (Math.abs(c) >= 1) continue;
        for (const s of [-1, 1]) for (let r = 1; r < 1.6; r += .03) {
          const a = s * Math.acos(c) - r;
          dir[0] = Math.sin(ze) * Math.cos(a); dir[1] = Math.sin(ze) * Math.sin(a); dir[2] = Math.cos(ze);
          pos[0] = r * dir[0]; pos[1] = r * dir[1]; pos[2] = r * dir[2];
          emit(Math.sin(ze) ** 2, false);
        }
      }
    } else {
      const og = o.site === 'outer', NA = fine ? 300 : 120, NL = fine ? 5 : 3, h = fine ? .012 : .025;
      for (let l = 0; l < NL; l++) {
        const t = (l + .5) / NL, lay = og ? 1 - o.gap * (.75 + .5 * t) : 1 - o.gap * t, wl = Math.sin(Math.PI * t) * lay;
        for (let k = 0; k < NA; k++) {
          const a = (k + (l % 2) / 2) / NA * TAU, th = lerpRing(ring, a);
          foot(th * lay, a, r0);
          field(pos[0], pos[1], pos[2]);
          let on = !og, sign = Math.sign(bz), w0 = wl * (th / Math.sqrt(r0)) ** 2;
          for (let i = 0; i < 1200; i++) {
            const r = rad(), rho = Math.hypot(pos[0], pos[1]), ds = Math.min(h, .06 * r);
            if (og ? rho > .97 || r > 1.3 : rho > .75 || r > 1) break;
            beam(pos[0], pos[1], pos[2], dir);
            if (!on && bz * sign < 0) on = true;
            if (on) emit(w0 * ds, true);
            step(ds);
          }
        }
      }
      for (let j = 0; j < NZ; j++) { const s = 1 / Math.sin((j + .5) / NZ * Math.PI); for (let i = 0; i < NP; i++) map[j * NP + i] *= s; }
      smooth(map);
    }
    return { map, points: Float32Array.from(P) };
  }
  function smooth(m) { // 1-2-1 both ways, about 2 degrees
    const t = new Float64Array(m.length);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NP; i++) t[j * NP + i] = (m[j * NP + (i + NP - 1) % NP] + 2 * m[j * NP + i] + m[j * NP + (i + 1) % NP]) / 4;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NP; i++) m[j * NP + i] = (t[Math.max(0, j - 1) * NP + i] + 2 * t[j * NP + i] + t[Math.min(NZ - 1, j + 1) * NP + i]) / 4;
  }
  function slice(map, zeta) {
    const g = zeta / Math.PI * NZ - .5, j = Math.max(0, Math.min(NZ - 1, Math.floor(g))), k = Math.min(NZ - 1, j + 1), t = Math.max(0, Math.min(1, g - j));
    const out = new Float64Array(NP);
    for (let i = 0; i < NP; i++) out[i] = map[j * NP + i] * (1 - t) + map[k * NP + i] * t;
    return out;
  }

  // Radio: which point of the emission sphere (radius r) shines along the sight line when the star has turned by psi?
  const d3 = [0, 0, 0], e3 = [0, 0, 0];
  function sightPoint(psi, zeta, r, pole) {
    const nx = Math.sin(zeta) * Math.cos(psi), ny = -Math.sin(zeta) * Math.sin(psi), nz = Math.cos(zeta);
    const mx = pole * sa, mz = pole * ca, c = nx * mx + nz * mz;
    if (c < -.2) return null;
    // start from a static dipole: field direction angle from its position angle
    const thb = Math.acos(Math.min(1, c)), th = thb * 2 / 3;
    const s = Math.sin(thb) || 1e-9, ka = Math.sin(thb - th) / s, kb = Math.sin(th) / s;
    let x = ka * mx + kb * nx, y = kb * ny, z = ka * mz + kb * nz;
    for (let i = 0; i < 14; i++) {
      beam(x * r, y * r, z * r, d3);
      if (pole < 0) { // B points inward at the south pole: slide out against it
        if (retarded) { beam(-x * r, -y * r, -z * r, d3); d3[0] = -d3[0]; d3[1] = -d3[1]; d3[2] = -d3[2]; } else { d3[0] = -d3[0]; d3[1] = -d3[1]; d3[2] = -d3[2]; }
      }
      const ex = nx - d3[0], ey = ny - d3[1], ez = nz - d3[2];
      x += ex * .66; y += ey * .66; z += ez * .66;
      const n = 1 / Math.sqrt(x * x + y * y + z * z); x *= n; y *= n; z *= n;
      if (ex * ex + ey * ey + ez * ez < 1e-13) break;
    }
    return { x: x * r, y: y * r, z: z * r, nx, ny, nz, phase: psi - (retarded ? r * (x * nx + y * ny + z * nz) : 0) };
  }
  // Fraction of the way from the magnetic axis to the rim of the open field lines
  function inBeam(q, r, ringR, pole) {
    const u = pole * (q.x * ca - q.z * sa), v = pole * q.y, c = pole * (q.x * sa + q.z * ca);
    return Math.atan2(Math.hypot(u, v), c) / lerpRing(ringR, Math.atan2(v, u));
  }
  const shape = { cone: s => Math.exp(-(((s - .75) / .11) ** 2) / 2), both: s => Math.exp(-((s / .17) ** 2) / 2) + .6 * Math.exp(-(((s - .75) / .1) ** 2) / 2), core: s => Math.exp(-((s / .38) ** 2) / 2) };
  const radio = (kind, s) => s >= 1 ? 0 : shape[kind](s) * Math.min(1, (1 - s) / .06);

  // Position angle: the electric vector lies along the acceleration of the particle, projected on the sky (curvature radiation).
  function angle(q, pole) {
    const h = 1e-3, k = pole, px = k * q.x, py = k * q.y, pz = k * q.z, a = [0, 0, 0], b = [0, 0, 0];
    const at = t => { // beta at time t for a photon-speed particle passing (px,py,pz), field pattern turned by t
      const X = px + dn[0] * t, Y = py + dn[1] * t, Z = pz + dn[2] * t, c = retarded ? Math.cos(t) : 1, s = retarded ? Math.sin(t) : 0;
      beam(X * c + Y * s, -X * s + Y * c, Z, e3);
      return [e3[0] * c - e3[1] * s, e3[0] * s + e3[1] * c, e3[2]];
    };
    const dn = [...beam(px, py, pz, [0, 0, 0])], step = h * Math.hypot(px, py, pz);
    const f = at(step), g = at(-step);
    let ax = f[0] - g[0], ay = f[1] - g[1], az = f[2] - g[2];
    const n = [k * q.nx, k * q.ny, k * q.nz], d = ax * n[0] + ay * n[1] + az * n[2];
    ax -= d * n[0]; ay -= d * n[1]; az -= d * n[2];
    // sky basis: north = projected spin axis, east = n x north
    const s = Math.hypot(n[0], n[1]), N = [-n[2] * n[0] / s, -n[2] * n[1] / s, s], E = [-n[1] / s, n[0] / s, 0];
    return Math.atan2(ax * E[0] + ay * E[1], ax * N[0] + ay * N[1] + az * N[2]);
  }
  function radioCurve(o, zeta, ringR, r) {
    const pts = [], M = 1440;
    for (const pole of [1, -1]) for (let i = 0; i < M; i++) {
      const q = sightPoint((i / M - .5) * TAU + (pole < 0 ? Math.PI : 0), zeta, r, pole);
      if (!q) continue;
      const s = inBeam(q, r, ringR, pole);
      if (s > 1.35) continue;
      pts.push({ ...q, s, pole, f: ((q.phase / TAU) % 1 + 1) % 1, I: radio(o.beam, s), pa: s < 1 ? angle(q, pole) : null, i });
    }
    const n = 720, I = new Float64Array(n);
    for (let k = 1; k < pts.length; k++) { // pts run in phase order inside each pole
      const a = pts[k - 1], b = pts[k];
      if (a.pole !== b.pole || b.i !== a.i + 1) continue;
      let f0 = a.f * n, f1 = b.f * n; if (f1 < f0 - n / 2) f1 += n;
      for (let j = Math.ceil(f0); j <= f1; j++) { const t = (j - f0) / (f1 - f0 || 1); I[j % n] = Math.max(I[j % n], a.I + t * (b.I - a.I)); }
    }
    return { I, track: pts };
  }
  function radioMap(o, ringR, r) {
    const map = new Float64Array(NP * NZ);
    for (const pole of [1, -1]) for (let j = 0; j < NZ; j++) for (let i = 0; i < NP * 2; i++) {
      const q = sightPoint(i / NP * Math.PI, (j + .5) / NZ * Math.PI, r, pole);
      if (!q) continue;
      const v = radio(o.beam, inBeam(q, r, ringR, pole));
      if (v > 0) { const k = j * NP + Math.floor((((q.phase / TAU) % 1 + 1) % 1) * NP) % NP; if (v > map[k]) map[k] = v; }
    }
    return map;
  }

  // Heated polar caps with light bending (Beloborodov 2002), Doppler boost and travel time (Poutanen & Beloborodov 2006)
  function xray(zeta, ringS, rs) {
    const n = 360, F = new Float64Array(n), u = COMPACT, W = 1 / Math.sqrt(1 - u), patches = [];
    for (const k of [0, .5, 1]) for (let a = 0; a < (k ? 12 : 1); a++) {
      const az = a / 12 * TAU; foot(lerpRing(ringS, az) * k * .9, az, 1); patches.push([...pos, k || .1]);
    }
    for (const pole of [1, -1]) for (const [x, y, z, w] of patches) {
      const col = Math.acos(pole * z), lon = Math.atan2(pole * y, pole * x), v = Math.min(.9, rs * Math.sin(col) * W);
      let pf = null, pv = 0;
      for (let i = 0; i <= n; i++) {
        const ps = i / n * TAU, cp = Math.cos(zeta) * Math.cos(col) + Math.sin(zeta) * Math.sin(col) * Math.cos(ps);
        const cs = u + (1 - u) * cp; let val = 0;
        if (cs > 0) {
          const sp = Math.sqrt(Math.max(1e-12, 1 - cp * cp)), sn = Math.sqrt(1 - cs * cs);
          const xi = -(sp < 1e-5 ? Math.sqrt(1 - u) : sn / sp) * Math.sin(zeta) * Math.sin(ps), D = Math.sqrt(1 - v * v) / (1 - v * xi);
          val = D ** 5 * cs * w;
        }
        const yy = 1 - cp, f = (ps - lon + rs * (yy * (1 + u * yy / 8 * (1 + yy * (1 / 3 - u / 14))) - 1)) / TAU * n;
        if (pf !== null) for (let j = Math.ceil(pf); j < f; j++) F[((j % n) + n) % n] += pv + (val - pv) * (j - pf) / (f - pf);
        pf = f; pv = val;
      }
    }
    return F;
  }

  function lines(rs) { // field lines to draw: [kind, xyz...]
    const out = [], start = rs, ring = carry(state.ring, state.r0, start);
    const add = (k, frac, n, far) => {
      for (let j = 0; j < n; j++) {
        const a = (j + .5) / n * TAU; foot(Math.min(1.5, lerpRing(ring, a) * frac), a, start);
        const L = [...pos];
        for (let i = 0; i < 900; i++) {
          const r = rad(); step(Math.min(.035, .1 * r)); L.push(...pos);
          const q = rad(); if (q < start || q > far) break;
        }
        out.push({ k, p: Float32Array.from(L) });
        if (k !== 'closed') out.push({ k, p: Float32Array.from(L, v => -v) });
      }
    };
    add('closed', 1.6, 12, 3); add('closed', 1.22, 12, 3); add('rim', .995, 20, 2.1); add('open', .55, 10, 2.1);
    return out;
  }

  let state = {};
  function solve(o, fine = true) { // o: alpha (deg), P (s), height (km), gap, site, beam, retarded
    const al = o.alpha * Math.PI / 180, RLC = KM_RLC * o.P, rs = R_STAR / RLC, r0 = Math.max(rs, .01);
    sa = Math.sin(al); ca = Math.cos(al); retarded = o.retarded;
    const ring = rim(r0, fine ? 96 : 40), re = Math.max(rs, Math.min(.4, o.height / RLC));
    state = { o, RLC, rs, r0, ring, re, ringR: carry(ring, r0, re), ringS: carry(ring, r0, rs) };
    Object.assign(state, gamma(o, ring, r0, fine));
    state.radioMap = radioMap(o, state.ringR, re);
    state.lines = lines(rs);
    const circle = (r3, r, frac) => Float32Array.from({ length: 48 }, (_, i) => i).reduce((l, i) => { foot(lerpRing(r3, i / 48 * TAU) * frac, i / 48 * TAU, r); l.push(...pos); return l; }, []);
    state.cap = circle(state.ringS, rs, 1); state.rimR = circle(state.ringR, re, 1);
    state.spot = []; state.rays = []; // radio beam pattern on the emission sphere, and rays along its rim
    for (let i = 0; i < 14; i++) { const f = (i + .5) / 14, n = Math.max(4, Math.round(f * 44)); for (let a = 0; a < n; a++) { foot(lerpRing(state.ringR, a / n * TAU) * f, a / n * TAU, re); state.spot.push(...pos, radio(o.beam, f)); } }
    for (let a = 0; a < 26; a++) { foot(lerpRing(state.ringR, a / 26 * TAU) * .97, a / 26 * TAU, re); state.rays.push(...pos, ...beam(...pos, d3)); }
    return state;
  }
  function view(zdeg) {
    const z = Math.max(.5, Math.min(179.5, zdeg)) * Math.PI / 180, r = radioCurve(state.o, z, state.ringR, state.re);
    return { gamma: slice(state.map, z), radio: r.I, track: r.track, xray: xray(z, state.ringS, state.rs), zeta: z };
  }
  return { solve, view, NP, NZ, COMPACT, R_STAR, KM_RLC, sightPoint, angle, foot: (t, a, r) => { foot(t, a, r); return [...pos]; }, lerpRing };
})();
// Answer one request: the solved pattern if the pulsar changed, and the profiles for one sight line
Pulsar.answer = m => {
  const out = { id: m.id, fine: m.fine };
  if (m.o) { const s = Pulsar.solve(m.o, m.fine); out.s = {}; for (const k of ['map', 'radioMap', 'points', 'lines', 'cap', 'rimR', 'spot', 'rays', 're', 'rs', 'RLC']) out.s[k] = s[k]; }
  out.v = Pulsar.view(m.zeta);
  return out;
};
if (typeof importScripts === 'function') onmessage = e => postMessage(Pulsar.answer(e.data));
if (typeof module !== 'undefined') module.exports = Pulsar;
