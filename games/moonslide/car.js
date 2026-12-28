// Moonslide: the cars, shaped from the numbers in courses.js. The body is a skin stretched over cross-sections; arches, windows and trim lines are cut per pixel.
const Car3 = (() => {
const T = THREE, { clamp } = Sim, sm = World.smooth, lerp = (a, b, t) => a + (b - a) * t;
const VS = `attribute vec3 col;attribute float part;attribute vec2 gv;varying vec3 vC,vN,vP,vO;varying float vK;varying vec2 vG;void main(){vC=col;vK=part;vG=gv;vO=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
// part: 0 paint, 1 trim, 2 cabin (glass cut out of paint), 3 tail light, 4 head light, 5 metal, 6 plate, 7 indicator
const FS = World.LIGHT + `uniform vec3 uPaint,uBaked,uNeon;uniform vec4 uAxle;uniform float uStop,uLit,uBoxy;varying vec3 vC,vN,vP,vO;varying float vK;varying vec2 vG;
void main(){ vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n; vec3 v=normalize(vP-cameraPosition),base=vC,emit=vec3(0);float gl=.0,sp=.25; int k=int(vK+.5);
 if(k==0||k==2){ base=uPaint; gl=.55; sp=1.; }
 if(k==0){ if(abs(vO.x)>.45){float a=min(length(vec2(vO.z-uAxle.x,vO.y-.33)),length(vec2(vO.z-uAxle.y,vO.y-.33)));if(a<uAxle.z)discard;if(a<uAxle.z+.022)base*=.45;}
   float ln=min(abs(vO.z+.42),abs(vO.z-.62)); if(abs(vO.x)>.5&&vO.y>.26&&vO.y<uAxle.w-.06) base*=mix(.25,1.,smoothstep(.004,.012,ln)); base*=mix(.18,1.,smoothstep(.20,.235,vO.y)); if(vO.z<-.7) base*=mix(.35,1.,smoothstep(.004,.012,abs(abs(vO.x)-.60+.05*vO.z)+step(vO.y,uAxle.w-.25))); }
 if(k==2){ float t=vG.x,q=vG.y; vec2 w=fwidth(vG)+.0015; float ws=smoothstep(.035,.035+w.x,t)*smoothstep(.265+w.x,.265,t)*smoothstep(.60+w.y,.60,q), rw=smoothstep(.775,.775+w.x,t)*smoothstep(.965+w.x,.965,t)*smoothstep(.60+w.y,.60,q);
   float x0=.10+.17*(1.-smoothstep(.62,1.,q))*1.0, sd=smoothstep(.70,.70+w.y,q)*smoothstep(.965+w.y,.965,q)*smoothstep(x0,x0+w.x,t)*smoothstep(.90-.12*(1.-smoothstep(.62,1.,q))+w.x,.90-.12*(1.-smoothstep(.62,1.,q)),t)*smoothstep(.006,.006+w.x,abs(t-.56)-.006);
   float g=max(max(ws,rw),sd); base=mix(base,vec3(.006,.008,.011),g); sp=mix(1.,1.3,g); gl=mix(gl,1.,g); }
 if(k==3){ emit=vec3(1.,.012,.010)*(.7+uStop*3.)*uLit; gl=.4; } if(k==4){ emit=vec3(1.,.95,.82)*2.6*uLit; gl=.5; } if(k==5){ gl=.8; sp=1.2; } if(k==6) emit=vec3(.55,.55,.48)*uLit; if(k==7) emit=vec3(1.,.4,.05)*.25;
 vec3 L=mix(uGnd,uSky,n.y*.5+.5)*2.2+uMoonC*max(dot(n,uMoonD),0.)*.8+uBaked*(.22+.6*max(n.y,0.));
 vec3 r=reflect(v,n); float fr=.04+.96*pow(1.-max(dot(-v,n),0.),5.); vec3 env=mix(uGnd*.5,skyc(r),smoothstep(-.12,.10,r.y))*3.; env+=(uHor*2.6+uLampC*.05)*exp(-abs(r.y-.02)*11.);
 vec3 s=env*(fr*.9+.085)*gl;
 for(int i=0;i<6;i++){ vec3 q=uLampP[i]-vP;float d2=dot(q,q);if(d2>3600.||uLampP[i].y<-900.)continue;q/=sqrt(d2);float a=max(dot(r,q),0.);s+=uLampC*(pow(a,420.)*7.+pow(a,34.)*.22)*sp*gl*smoothstep(3600.,300.,d2);L+=uLampC*max(dot(n,q),0.)*70./(d2+40.)*.35; }
 float low=exp(-max(vO.y-.15,0.)*4.5)*(.35+.65*max(-n.y+.5,0.)); L+=uNeon*low*.7; s+=uNeon*gl*.10*pow(max(-r.y,0.),1.5);
 for(int i=0;i<2;i++){ vec3 d=vP-uCarP[i]; if(dot(d,d)<9.||uCarP[i].y<-900.)continue; L+=vec3(1.,.95,.85)*beam(vP,i)*1.6*max(dot(n,normalize(uCarP[i]-vP)),.1); }
 gl_FragColor=vec4(done(base*L+s+emit,vP),1.); }`;
function make(S) {
  const p = [], c = [], k = [], g = [], id = [], N = [], v = (x, y, z, part, col = [0, 0, 0], gv = [0, 0]) => { p.push(x, y, z); c.push(...col); k.push(part); g.push(...gv); return p.length / 3 - 1; };
  const quad = (a, b, d, e, part, col) => { const i = [a, b, d, e].map(q => v(q[0], q[1], q[2], part, col)); id.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  const box = (x, y, z, w, h, l, part, col, tl = 0) => { const P = (a, b, q) => [x + a * w * (b > 0 ? 1 - tl : 1), y + b * h, z + q * l]; for (const f of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) quad(...f.map(q => P(...q)), part, col); };
  const L = S.l, W = S.w, bx = S.boxy ? .5 : 1, ax = [-L * .62, L * .60], ar = .385 + (S.flare ? .02 : 0), [f0, f1, r1, r0] = S.line;
  const deckY = z => z < f0 ? lerp(S.nose, S.belt, Math.pow(clamp((z + L) / (f0 + L), 0, 1), .55)) : z < r0 ? lerp(S.belt, S.deck, (z - f0) / (r0 - f0)) : lerp(S.deck, S.deck - .02, (z - r0) / Math.max(.05, L - r0));
  const wide = z => { const t = Math.abs(z) / L; let w = W * (1 - .16 * bx * Math.pow(t, 5) - .02 * t); for (const a of ax) w += (S.flare ? .05 : .022) * Math.exp(-((z - a) ** 2) / .09); return w; };
  // body skin
  const nz = 46, np = 11, hp = z => { const w = wide(z), y = deckY(z), e = clamp((L - Math.abs(z)) / .16, 0, 1), rd = Math.sqrt(1 - (1 - e) ** 2), yb = lerp(.36, .19, rd), yt = lerp(y - .13, y, rd), w2 = w * lerp(.9, 1, rd); return [[0, yt + .025], [w2 * .35, yt + .022], [w2 * .66, yt + .008], [w2 * .86, yt - .012], [w2 * .945, yt - .045], [w2 * .985, yt - .11], [w2, lerp(yt, yb, .42)], [w2 * .985, lerp(yt, yb, .62)], [w2 * .99, lerp(yt, yb, .8)], [w2 * .965, yb + .02], [w2 * .8, yb]]; };
  const zs = []; for (let i = 0; i <= nz; i++) { const t = i / nz * 2 - 1; zs.push(Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35) * L); }
  for (const s of [1, -1]) { let pr = null; for (const z of zs) { const r = hp(z).map(q => v(q[0] * s, q[1], z, 0)); if (pr) for (let j = 0; j < np - 1; j++) s > 0 ? id.push(pr[j], r[j], r[j + 1], pr[j], r[j + 1], pr[j + 1]) : id.push(pr[j], r[j + 1], r[j], pr[j], pr[j + 1], r[j + 1]); pr = r; } }
  for (const s of [1, -1]) { const z = s * L, h = hp(z), mid = v(0, .5, z, 0); let pr = null; const ring = [...h.map(q => [q[0], q[1]]), ...h.slice().reverse().map(q => [-q[0], q[1]])]; for (const q of ring) { const i = v(q[0], q[1], z, 0); if (pr !== null) s > 0 ? id.push(mid, i, pr) : id.push(mid, pr, i); pr = i; } }
  box(0, .42, 0, W * .74, .2, L * .9, 1, [.006, .006, .008]);
  // cabin
  const nt = 40, roofY = t => { const a = .27, b = .77; return t < a ? lerp(S.belt - .02, S.roof - .02, Math.sin(t / a * Math.PI / 2) ** 1.05) : t > b ? lerp(S.deck - .03, S.roof - .05, Math.sin((1 - t) / (1 - b) * Math.PI / 2) ** (S.boxy ? .7 : 1.05)) : S.roof - .02 - .035 * ((t - .5) / .27) ** 2 + .02; }, zt = t => t < .27 ? lerp(f0, f1, t / .27) : t > .77 ? lerp(r1, r0, (t - .77) / .23) : lerp(f1, r1, (t - .27) / .5), cw = W * .80, qs = [0, .22, .42, .56, .64, .69, .74, .86, 1];
  for (const s of [1, -1]) { let pr = null; for (let i = 0; i <= nt; i++) { const t = i / nt, z = zt(t), y = roofY(t), b = deckY(z) - .03, hh = Math.max(.001, y - b), full = clamp(hh / (S.roof - S.belt), 0, 1), tw = cw * lerp(.93, .80 + (S.boxy ? .06 : 0), full), bw = cw * 1.06; const r = qs.map(q => { let x, yy; if (q <= .64) { const u = q / .64; x = tw * u; yy = y - .035 * u ** 3; } else { const u = (q - .64) / .36; x = lerp(tw, bw, u ** .8) + .02 * Math.sin(u * 3.14); yy = lerp(y - .035, b, u); } return v(x * s, Math.max(yy, b), z, 2, [0, 0, 0], [t, q]); }); if (pr) for (let j = 0; j < qs.length - 1; j++) s > 0 ? id.push(pr[j], r[j], r[j + 1], pr[j], r[j + 1], pr[j + 1]) : id.push(pr[j], r[j + 1], r[j], pr[j], pr[j + 1], r[j + 1]); pr = r; } }
  // nose and tail
  const D = [.012, .012, .015], yd = S.deck, ye = deckY(L), Z = L + .012, panel = (x, y, w, h, z, part, col) => { quad([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], part, col); }, front = (x, y, w, h, z, part, col) => quad([x + w, y - h, z], [x - w, y - h, z], [x - w, y + h, z], [x + w, y + h, z], part, col), disc = (x, y, r, z, part, col, s = 1) => { const m = v(x, y, z, part, col); let pr = null; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.2832, q = v(x + Math.cos(a) * r, y + Math.sin(a) * r, z, part, col); if (pr !== null) s > 0 ? id.push(m, pr, q) : id.push(m, q, pr); pr = q; } };
  const ty = ye - .27, wb = W * .74;
  panel(0, .315, W * .70, .075, Z, 1, D); for (let i = -2; i < 3; i++) box(i * .22, .27, L - .02, .012, .07, .07, 1, D);
  if (S.tail === 'round') { panel(0, ty, wb, .085, Z, 1, D); for (const s of [1, -1]) { disc(s * wb * .80, ty, .074, Z + .012, 3); disc(s * wb * .80, ty, .03, Z + .016, 1, D); disc(s * wb * .52, ty, .074, Z + .012, 3); disc(s * wb * .52, ty, .03, Z + .016, 1, D); } }
  else if (S.tail === 'bar') { panel(0, ty + .02, wb * 1.02, .06, Z, 1, D); panel(0, ty + .02, wb * .98, .026, Z + .01, 3); for (const s of [1, -1]) panel(s * wb * .84, ty + .02, .1, .046, Z + .012, 3); }
  else if (S.tail === 'tall') for (const s of [1, -1]) { panel(s * wb * .97, ty + .04, .075, .17, Z, 1, D); panel(s * wb * .97, ty + .09, .06, .10, Z + .01, 3); panel(s * wb * .97, ty - .07, .06, .04, Z + .01, 7); }
  else for (const s of [1, -1]) { panel(s * wb * .74, ty + .02, .23, .075, Z, 1, D); panel(s * wb * .74, ty + .045, .215, .032, Z + .01, 3); panel(s * wb * .88, ty - .015, .1, .022, Z + .01, 3); panel(s * wb * .60, ty - .015, .07, .022, Z + .01, 7); }
  panel(0, ty - (S.tail === 'round' ? .16 : .11), .2, .05, Z + .008, 6, [.5, .5, .45]);
  for (const s of S.wing || S.flare ? [1, -1] : [1]) { disc(s * W * .52, .29, .062, Z + .035, 5, [.4, .4, .42]); disc(s * W * .52, .29, .046, Z + .04, 1, [.004, .004, .004]); }
  const ny = S.nose - .10; for (const s of [1, -1]) { front(s * W * .60, ny, .19, .05, -L - .012, 1, D); front(s * W * .60, ny, .15, .034, -L - .022, 4); box(s * W * .66, ny + .01, -L + .05, .14, .03, .05, 4); front(s * W * .62, .33, .08, .025, -L - .016, 7); } front(0, .33, W * .42, .075, -L - .013, 1, D); front(0, ny, W * .3, .03, -L - .013, 1, D);
  for (const s of [1, -1]) { box(s * (cw + .13), S.belt + .06, f1 - .28, .085, .05, .05, 2, [0, 0, 0]); box(s * W * .96, .19, 0, .03, .045, L * .42, 1, D); } box(0, .175, -L + .06, W * .84, .018, .1, 1, D);
  if (S.wing === 1) { box(0, yd + .13, L - .13, W * .86, .013, .11, 0); for (const s of [1, -1]) box(s * W * .66, yd + .05, L - .13, .018, .08, .06, 1, D); }
  if (S.wing === 2) { box(0, yd + .34, L - .08, W * .98, .016, .16, 1, D); for (const s of [1, -1]) { box(s * W * .98, yd + .32, L - .08, .012, .10, .19, 0); box(s * W * .48, yd + .16, L - .12, .016, .18, .07, 1, D); } } else if (!S.wing && !S.boxy) box(0, yd + .012, L - .09, W * .70, .022, .05, 0, [0, 0, 0], .06);
  const geo = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(new Float32Array(a), n); geo.setAttribute('position', F(p, 3)); geo.setAttribute('col', F(c, 3)); geo.setAttribute('part', F(k, 1)); geo.setAttribute('gv', F(g, 2)); geo.setIndex(id); geo.computeVertexNormals();
  // one wheel, turning about x
  const w = { p: [], c: [], k: [], id: [] }, wv = (x, y, z, k, c) => { w.p.push(x, y, z); w.c.push(...c); w.k.push(k); return w.p.length / 3 - 1; }, seg = 26, rr = .325, tw = .12, ring = (r, x, k, c) => Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * 6.28318; return wv(x, Math.cos(a) * r, Math.sin(a) * r, k, c); }), join = (a, b) => { for (let i = 0; i < seg; i++) w.id.push(a[i], b[i], a[i + 1], a[i + 1], b[i], b[i + 1]); }, rub = [.016, .016, .018], rim = [.34, .35, .38];
  const R1 = [ring(rr - .02, -tw, 1, rub), ring(rr, -tw + .03, 1, rub), ring(rr, tw - .03, 1, rub), ring(rr - .02, tw, 1, rub), ring(.235, tw, 1, rub)]; for (let i = 0; i < 4; i++) join(R1[i], R1[i + 1]); join(ring(.235, tw + .002, 5, rim), ring(.212, tw - .012, 5, rim)); const cc = ring(.212, tw - .05, 1, [.01, .01, .012]), hub = ring(.01, tw - .05, 1, [.01, .01, .012]); join(cc, hub);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318, d = .032, q = [[.03, -d], [.215, -d * .8], [.215, d * .8], [.03, d]].map(([r, o]) => wv(tw - .012, Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o, 5, rim)); w.id.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const wg = new T.BufferGeometry(); wg.setAttribute('position', F(w.p, 3)); wg.setAttribute('col', F(w.c, 3)); wg.setAttribute('part', F(w.k, 1)); wg.setAttribute('gv', F(new Array(w.p.length / 3 * 2).fill(0), 2)); wg.setIndex(w.id); wg.computeVertexNormals();
  return { geo, wg, ax, ar, tail: [wb * .8, ty, L + .06] };
}
const made = {};
function build(S, paint, neon) {
  const m = made[S.id] ||= make(S), V = a => new T.Vector3(...a), u = { uPaint: { value: V(paint) }, uBaked: { value: V([0, 0, 0]) }, uNeon: { value: V(neon) }, uAxle: { value: new T.Vector4(m.ax[0], m.ax[1], m.ar, S.belt) }, uStop: { value: 0 }, uLit: { value: 1 }, uBoxy: { value: 0 } };
  const mt = World.mat(VS, FS, { uniforms: u, side: T.DoubleSide }), root = new T.Group(), body = new T.Group(); body.add(new T.Mesh(m.geo, mt)); root.add(body); const wheels = [];
  for (const z of [0, 1]) for (const s of [-1, 1]) { const st = new T.Group(), sp = new T.Mesh(m.wg, mt); if (s < 0) { st.scale.x = -1; } st.position.set(s * (S.w - .12 + (S.flare ? .05 : .01)), .325, m.ax[z]); st.add(sp); root.add(st); wheels.push({ st, sp, front: !z }); }
  return { root, body, wheels, u, tail: m.tail, S };
}
return { build };
})();
