import { STARS, NAMES, CONS, PULSARS } from './data.js';
const A = window.Astronomy, $ = i => document.getElementById(i), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('lookup-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('lookup-' + k, JSON.stringify(v)); } catch {} } };
const dir = (ra, dec) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
const mul = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), T3 = m => [0, 1, 2].map(i => m.map(r => r[i])), mm = (a, b) => { const t = T3(b); return a.map(r => t.map(c => r[0] * c[0] + r[1] * c[1] + r[2] * c[2])); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;

/* ---------- things in the sky ---------- */
const BONN = [50.735, 7.1, 'Bonn'];
let here = store.get('here') || BONN, obs = new A.Observer(here[0], here[1], 60), ms = Date.now(), live = true, running = false, radio = false, pick = null;
const O = []; const add = o => (O.push(o), o);
const PL = [
  ['Sun', '#ffd45e', 'Never look at it through anything that magnifies. Its light left eight minutes ago.'],
  ['Moon', '#fdf4d4', 'Look along the line between light and dark. The craters stand out best there, even in small binoculars.'],
  ['Mercury', '#d8c4a8', 'Always close to the Sun, so you only get it low down in twilight. Many people never notice it.'],
  ['Venus', '#fff6da', 'The brightest thing up there after the Sun and Moon. Through a small telescope it has phases, like the Moon.'],
  ['Mars', '#ff8f5e', 'Clearly orange to the naked eye. Iron rust in its dust does that.'],
  ['Jupiter', '#ffe6bd', 'Hold binoculars very still and you can see up to four moons lined up beside it, as Galileo did in 1610.'],
  ['Saturn', '#f3dc9c', 'A calm yellowish light. Even a small telescope shows the rings.'],
  ['Uranus', '#a9e6e8', 'Just at the limit of good eyes under a very dark sky. Binoculars make it easy.'],
  ['Neptune', '#7fa2ff', 'You need binoculars or a telescope. It was found in 1846 because the sums said it had to be there.']
].map(([n, c, fun]) => add({ n, c, fun, body: n, kind: n === 'Sun' || n === 'Moon' ? '' : 'Planet', v: [0, 0, 1], rgb: [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), mag: 0 }));
const [SUN, MOON] = PL;
const FUN = {
  Sirius: 'The brightest star in the night sky, and one of the nearest: 8.6 light years. When it is low it flashes red, green and blue, because our air bends its light about.',
  Arcturus: 'An orange giant 37 light years away. Follow the curve of the Plough’s handle to find it.', Vega: 'In about 12,000 years this will be the pole star. It is 25 light years away.',
  Capella: 'It looks like one star but holds four, two of them yellow giants circling each other. 43 light years away.', Rigel: 'A blue supergiant, around a hundred thousand times brighter than our Sun.',
  Procyon: 'A close neighbour, 11.5 light years away. Its name means “before the dog”, because it rises before Sirius.', Betelgeuse: 'A red supergiant. Put it where the Sun is and it would swallow Earth. It will explode one day, perhaps within 100,000 years.',
  Altair: 'It spins so fast, about once in nine hours, that it is flattened. 17 light years away.', Aldebaran: 'The eye of the bull. It is not one of the Hyades around it, only in front of them.',
  Antares: 'Its name means “rival of Mars”, because it is just as red. A supergiant like Betelgeuse.', Spica: 'Two blue stars so close that they circle each other in four days. About 250 light years away.',
  Pollux: 'An orange giant 34 light years away, with a planet bigger than Jupiter.', Deneb: 'One of the farthest stars you can see easily. It is so far that nobody knows the distance well: roughly 1,500 to 2,600 light years.',
  Regulus: 'The heart of the lion, about 79 light years away. It spins so fast it is egg-shaped.', Castor: 'It looks like one star. It is six.', Polaris: 'The North Star. Everything else turns around it. Its height above the horizon is your latitude.',
  Fomalhaut: 'A lonely bright star in a dim part of the autumn sky, 25 light years away, with a ring of dust around it.', Algol: 'The demon star. Every 2.9 days a dimmer star passes in front and it fades for a few hours.', Mizar: 'Look closely: a fainter star, Alcor, sits right beside it. It is an old test of good eyes.'
};
const LAT = {}; for (const c of CONS) LAT[c[0]] = c;
for (const [i, [n, c]] of Object.entries(NAMES)) { const k = i * 4, m = STARS[k + 2] / 100; add({ n, star: true, mag: m, v: dir(STARS[k] / 100, STARS[k + 1] / 100), kind: `Star in ${LAT[c]?.[1] || 'the sky'}`, fun: FUN[n] || `A star in ${LAT[c]?.[1] || 'the sky'}${LAT[c] && LAT[c][1] !== LAT[c][2] ? ', the ' + LAT[c][2] : ''}. ${m < 2 ? 'One of the brightest in the sky.' : m < 3.5 ? 'Easy to see, even from a town.' : 'You need a fairly dark sky for it.'}` }); }
const conObj = CONS.map(c => { const L = c[6].map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(dir(l[i] / 100, l[i + 1] / 100)); return o; }); const all = L.flat(), mid = all.length ? unit(all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0])) : dir(c[4], c[5]);
  return add({ n: c[1], con: true, rank: c[3], v: mid, lines: L, kind: 'Constellation', fun: { Ori: 'Three stars in a row make the belt. Follow them down to Sirius and up to Aldebaran. Under the belt hangs a nebula where stars are being born.', UMa: 'The Plough is its brightest part. The two stars at the end of the pan point to Polaris.', Cas: 'A big W that never sets over Germany. It is on the other side of Polaris from the Plough.', Cyg: 'A cross, or a swan flying down the Milky Way. Deneb is its tail.', Leo: 'The backwards question mark is the lion’s head and mane.', Tau: 'The V is the bull’s face. The Pleiades ride on its shoulder.', Gem: 'Two bright stars, Castor and Pollux, are the heads of the twins.' }[c[0]] || (c[1] === c[2] ? `The constellation ${c[1]}.` : `Its name means “${c[2]}”.`) }); });
[['Andromeda Galaxy', 10.68, 41.27, 'The farthest thing most people can see with their own eyes. The light you catch tonight set out about 2.5 million years ago.'], ['Pleiades', 56.87, 24.12, 'The Seven Sisters. Most people count six. Binoculars show dozens, all born together.'], ['Orion Nebula', 83.82, -5.39, 'A soft smudge below the belt. New stars are forming inside it.', 1], ['Beehive', 130.1, 19.67, 'A misty patch that turns into a swarm of stars in binoculars.'], ['Hercules Cluster', 250.42, 36.46, 'Hundreds of thousands of old stars in one ball.'], ['Double Cluster', 35, 57.13, 'Two star clusters side by side. One of the best sights in binoculars.'],
  ['Cassiopeia A', 350.86, 58.81, 'You see nothing here with your eyes. In radio it is one of the brightest things in the sky: the wreck of a star that blew up around 340 years ago.', 2], ['Cygnus A', 299.87, 40.73, 'A galaxy hundreds of millions of light years away. Its black hole fires two jets that glow in radio.', 2], ['Virgo A', 187.71, 12.39, 'The galaxy M87. The first picture of a black hole, in 2019, was taken in its middle.', 2], ['Centre of the Milky Way', 266.42, -29.01, 'A black hole of four million Suns sits here. Dust hides it from our eyes, but radio waves come straight through.', 2]
].forEach(([n, a, d, fun, r]) => add({ n, dso: r !== 2, src: !!r, v: dir(a, d), kind: r === 2 ? 'Radio source' : 'Deep sky', fun }));
const PF = { 'B1919+21': 'The first pulsar ever found. Jocelyn Bell spotted it in 1967, and its ticking was so regular that it was jokingly labelled LGM, for little green men.', 'B0531+21': 'The Crab Pulsar. Chinese astronomers saw its star explode in the year 1054. What is left is the size of a city.', 'B0833-45': 'The Vela Pulsar, the brightest pulsar in the radio sky. It never rises over Germany.', 'B0329+54': 'The brightest pulsar in the northern sky. Radio telescopes often use it to check that everything works.', 'B1937+21': 'The first millisecond pulsar, found in 1982. It turns so fast that you hear a note, not ticks.', 'B0950+08': 'One of the nearer pulsars, under a thousand light years away.', 'B0525+21': 'A slow one. It takes nearly four seconds to turn once.' };
const PSR = PULSARS.map(([b, a, d, P]) => add({ n: { 'B0531+21': 'Crab Pulsar', 'B0833-45': 'Vela Pulsar' }[b] || 'Pulsar ' + b.replace('-', '−'), id: b, P, v: dir(a, d), kind: 'Pulsar', fun: (PF[b] || 'The core of a dead star, heavier than the Sun and only about 20 km wide.') + ' ' + (P > .9 ? `One turn every ${P.toFixed(2)} seconds.` : `It turns ${1 / P < 10 ? (1 / P).toFixed(1) : Math.round(1 / P)} times a second.`) }));

/* ---------- where everything is ---------- */
const ENU = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
function eqToHor(t) { const r = A.Rotation_EQJ_HOR(A.MakeTime(new Date(t)), obs).rot; return mm(ENU, T3(r)); }
let H = eqToHor(ms), sunAlt = 0, placedAt = 0, magAt = 0;
function place() {
  H = eqToHor(ms); const t = A.MakeTime(new Date(ms));
  if (Math.abs(ms - placedAt) > 20000 || !placedAt) { placedAt = ms; for (const p of PL) { const e = A.Equator(p.body, t, obs, false, true); p.v = dir(e.ra * 15, e.dec); }
    if (Math.abs(ms - magAt) > 864e5 / 2 || !magAt) { magAt = ms; for (const p of PL) if (p !== SUN) p.mag = A.Illumination(p.body, t).mag; } }
  sunAlt = Math.asin(mul(H, SUN.v)[2]) / RAD;
}
const altaz = (v, h = H) => { const e = mul(h, v); return [Math.asin(clamp(e[2], -1, 1)) / RAD, (Math.atan2(e[0], e[1]) / RAD + 360) % 360]; };
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], side = az => DIRS[Math.round(az / 45) % 8];
const hm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
function nextCross(o, up) { // next rise or set, in ms
  if (o.body) { const r = A.SearchRiseSet(o.body, obs, up ? 1 : -1, new Date(ms), 2); return r && r.date.getTime(); }
  const f = t => altaz(o.v, eqToHor(t))[0] + .57; let a = ms, fa = f(a);
  for (let i = 1; i <= 100; i++) { const b = ms + i * 9e5, fb = f(b); if (up ? fa < 0 && fb >= 0 : fa >= 0 && fb < 0) { let lo = a, hi = b; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; f(m) >= 0 === up ? hi = m : lo = m; } return hi; } a = b; fa = fb; } return null;
}

/* ---------- the camera ---------- */
let az = 180, alt = 17, fov = 74, C, K, W, Hh, dpr, holding = false, dev = null, yawFix = 0, fly = null;
function aim() {
  if (holding && dev) { const c = Math.cos(yawFix), s = Math.sin(yawFix), z = v => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; C = dev.map(z); }
  else { const a = az * RAD, h = alt * RAD, f = [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)], r = [Math.cos(a), -Math.sin(a), 0]; C = [r, cross(r, f), f]; }
  K = Math.max(Hh, W * .75) / 2 / (2 * Math.tan(fov * RAD / 4));
}
function toScreen(e) { const c = mul(C, e); if (c[2] < -.6) return [0, 0, c[2], c]; const k = 2 * K / (1 + c[2]); return [W / 2 + c[0] * k, Hh / 2 - c[1] * k, c[2], c]; }
function goTo(o, close) { const [h, a] = altaz(o.v); let d = a - az; d = ((d + 540) % 360) - 180; const lift = innerWidth < 900 ? fov * .17 : 0; fly = { a0: az, d, h0: alt, h1: clamp(h - lift, -30, 88), f0: fov, f1: close ? clamp(fov, 30, 62) : fov, t: 0 }; }

/* ---------- drawing the sky ---------- */
const cv = $('sky'), gl = cv.getContext('webgl2', { antialias: false, alpha: false }), ink = $('ink'), g = ink.getContext('2d');
if (!gl) $('note').textContent = 'This browser cannot draw the sky. It needs WebGL 2.';
const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
const HILL = `float hill(float a){return .018+.016*sin(a*3.+1.)+.011*sin(a*7.+4.)+.005*sin(a*17.)+.0025*sin(a*41.+2.);}`;
const SKY = prog(`in vec2 q;out vec2 s;uniform vec2 S;void main(){s=q*S;gl_Position=vec4(q,0,1);}`, `in vec2 s;out vec4 o;uniform mat3 C,G;uniform vec3 sun,moon;uniform float alt,radio,moonUp;uniform sampler2D mw;${HILL}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.z*37.;vec2 e=vec2(0,1);
 float x=mix(mix(h1(i.xy+a),h1(i.xy+e.yx+a),f.x),mix(h1(i.xy+e.xy+a),h1(i.xy+e.yy+a),f.x),f.y);a+=37.;float y=mix(mix(h1(i.xy+a),h1(i.xy+e.yx+a),f.x),mix(h1(i.xy+e.xy+a),h1(i.xy+e.yy+a),f.x),f.y);return mix(x,y,f.z);}
void main(){vec2 a=s*.5;float r=dot(a,a);vec3 c=vec3(2.*a,1.-r)/(1.+r),d=C*c,g=G*d;float az=atan(d.x,d.y),e=asin(clamp(d.z,-1.,1.));
 float day=smoothstep(-8.,6.,alt),tw=smoothstep(-17.,-3.,alt)*(1.-smoothstep(2.,14.,alt)),up=max(d.z,0.);
 float near=dot(normalize(vec3(d.xy,0.)+1e-5),normalize(vec3(sun.xy,0.)+1e-5))*.5+.5;
 vec3 night=mix(vec3(.105,.135,.31),vec3(.022,.034,.115),smoothstep(0.,.75,up));
 vec3 blue=mix(vec3(.60,.78,.93),vec3(.13,.34,.72),pow(up,.55));vec3 col=mix(night,blue,day);
 vec3 glow=mix(vec3(.93,.42,.22),vec3(.98,.72,.42),smoothstep(-8.,2.,alt));
 col=mix(col,glow,tw*exp(-up*7.)*(.12+.8*near*near));col+=vec3(.35,.13,.26)*tw*exp(-abs(up-.22)*7.)*.45*(1.-day);
 col+=vec3(.10,.13,.2)*moonUp*(1.-day)*(.12+.5*exp(-acos(clamp(dot(d,moon),-1.,1.))*5.));
 float l=atan(g.y,g.x),m=texture(mw,vec2(.5-l/6.28318,.5-asin(clamp(g.z,-1.,1.))/3.14159)).r;
 float w=n3(g*9.)*.5+n3(g*21.)*.3+n3(g*47.)*.2;float mk=m*(.35+1.15*w);
 col+=mix(vec3(.30,.34,.55),vec3(.62,.52,.46),m)*mk*.95*(1.-smoothstep(-13.,-5.,alt))*(1.-.4*moonUp);
 col+=vec3(1.,.9,.65)*(exp(-acos(clamp(dot(d,sun),-1.,1.))*38.)*1.6+exp(-acos(clamp(dot(d,sun),-1.,1.))*7.)*.35)*smoothstep(-3.,1.,alt);
 float core=.62+.38*g.x;float hot=m*(.75+.8*w)*core+.16*n3(g*3.)+.10*n3(g*8.)+exp(-abs(g.z)*20.)*.62*core*(.55+.9*w)+exp(-abs(g.z)*4.5)*.24*core;vec3 rad=mix(vec3(.085,.02,.12),vec3(.60,.09,.24),smoothstep(.08,.55,hot));rad=mix(rad,vec3(.98,.45,.2),smoothstep(.4,.95,hot));rad=mix(rad,vec3(1.,.88,.6),smoothstep(.9,1.5,hot));
 col=mix(col,rad,radio);
 float hh=hill(az),px=fwidth(e)+1e-5;float gr=smoothstep(hh+px,hh-px,e);vec3 land=mix(mix(vec3(.018,.026,.07),vec3(.10,.24,.20),day),vec3(.05,.008,.03),radio);land=mix(land,col,.16*exp(-max(hh-e,0.)*14.));land*=1.-.35*smoothstep(0.,.9,-e);
 float h2=hh*.5-.012+.012*sin(az*5.+2.);land=mix(land,land*.72,smoothstep(h2+px,h2-px,e));col=mix(col,land,gr*mix(.95,1.,day));
 col+=(h1(gl_FragCoord.xy)-.5)/200.;o=vec4(col,1);}`);
const DOT = prog(`in vec3 p;in vec4 a;in float b;out vec4 k;out float big;uniform mat3 M,Z;uniform vec2 S;uniform float dpr,t,gain,dim,calm;${HILL}
void main(){vec3 c=M*p,d=Z*p;if(c.z<-.6){gl_Position=vec4(2,2,2,1);return;}vec2 q=2.*c.xy/(1.+c.z)/S;gl_Position=vec4(q,0,1);float m=a.x-gain,r=clamp(pow(1.36,3.9-m),.5,8.5);
 float e=asin(clamp(d.z,-1.,1.)),low=smoothstep(.5,.02,e);float tw=1.-calm*b*(.10+.35*low)*(.5+.5*sin(t*(5.+fract(p.x*91.)*6.)+p.y*400.));
 float f=clamp(1.25-(m-3.8)*.27,.22,1.);if(e<hill(atan(d.x,d.y)))f*=.13;k=vec4(a.yzw,f*tw*dim);big=r;gl_PointSize=(r*7.+3.)*dpr;}`,
  `in vec4 k;in float big;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float s=(big*7.+3.)*.5*d;float c=smoothstep(big+.7,big-.5,s),h=exp(-d*5.5)*(1.-d)*.8*smoothstep(.8,3.5,big);vec3 col=mix(k.rgb,vec3(1),c*.4);o=vec4(col*(c+h)*k.a,0.);}`);
const f32 = m => new Float32Array(m.flat());
const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); { const l = gl.getAttribLocation(SKY.p, 'q'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
function cloud(n) { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, n * 32, gl.DYNAMIC_DRAW); for (const [a, s, o] of [['p', 3, 0], ['a', 4, 12], ['b', 1, 28]]) { const l = gl.getAttribLocation(DOT.p, a); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); } return { vao, n, d: new Float32Array(n * 8), up() { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d); } }; }
const tint = b => { const t = clamp((b + .3) / 1.9, 0, 1), S = [[.62, .74, 1], [.86, .91, 1], [1, .96, .86], [1, .82, .58], [1, .62, .4]], i = Math.min(3, Math.floor(t * 4)), f = t * 4 - i; return S[i].map((x, k) => mix(x, S[i + 1][k], f)); };
const nS = STARS.length / 4, stars = cloud(nS), worlds = cloud(PL.length - 2), beams = cloud(PSR.length + 6), srcs = O.filter(o => o.src);
for (let i = 0; i < nS; i++) stars.d.set([...dir(STARS[i * 4] / 100, STARS[i * 4 + 1] / 100), STARS[i * 4 + 2] / 100, ...tint(STARS[i * 4 + 3] / 100), 1], i * 8); stars.up();
const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
{ const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }; im.src = 'milkyway.webp'; }
const GAL = [[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.44482963, .7469822445], [-.867666149, -.1980763734, .4559837762]];
let eyes = 0; // 0 light, 1 radio
const beat = (o, t) => { if (o.P < .06) return .75; const ph = (t / o.P) % 1; return ph < .5 ? Math.exp(-ph * Math.max(5, 7 * o.P)) : .0; };
function paint(t) {
  gl.viewport(0, 0, cv.width, cv.height); const S = [W / 2 / K, Hh / 2 / K], M = mm(C, H), day = clamp((sunAlt + 8) / 12, 0, 1), sun = mul(H, SUN.v), moon = mul(H, MOON.v);
  gl.disable(gl.BLEND); gl.useProgram(SKY.p); gl.bindVertexArray(quad); let u = SKY.u; gl.uniform2fv(u.S, S); gl.uniformMatrix3fv(u.C, true, f32(T3(C))); gl.uniformMatrix3fv(u.G, true, f32(mm(GAL, T3(H)))); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.moon, moon); gl.uniform1f(u.alt, sunAlt); gl.uniform1f(u.radio, eyes); gl.uniform1f(u.moonUp, clamp(moon[2] * 5, 0, 1) * moonLit); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(DOT.p); u = DOT.u; gl.uniform2fv(u.S, S); gl.uniformMatrix3fv(u.M, true, f32(M)); gl.uniformMatrix3fv(u.Z, true, f32(H)); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.t, t); gl.uniform1f(u.calm, calm ? 0 : 1); gl.uniform1f(u.gain, clamp(Math.log2(72 / fov) * .9, -.4, 3));
  const dim = mix(1, .3, day) * mix(1, .1, eyes); gl.uniform1f(u.dim, dim); gl.bindVertexArray(stars.vao); gl.drawArrays(gl.POINTS, 0, nS);
  PL.slice(2).forEach((p, i) => worlds.d.set([...p.v, p.mag - .5, ...p.rgb, 0], i * 8)); worlds.up(); gl.uniform1f(u.dim, mix(1, .55, day) * mix(1, .25, eyes)); gl.bindVertexArray(worlds.vao); gl.drawArrays(gl.POINTS, 0, worlds.n);
  if (eyes > .02) { PSR.forEach((o, i) => { const b = beat(o, t); beams.d.set([...o.v, 1.6 - b * 2.6, 1, .92, .75, 0], i * 8); }); srcs.slice(0, 6).forEach((o, i) => beams.d.set([...o.v, -1.2, 1, .75, .45, 0], (PSR.length + i) * 8)); beams.up(); gl.uniform1f(u.dim, eyes); gl.bindVertexArray(beams.vao); gl.drawArrays(gl.POINTS, 0, PSR.length + srcs.length); }
}

/* ---------- lines, names, the Moon ---------- */
let foot = [0, 0, 0, 0], boxes = [], moonLit = 0, seen = [];
function word(s, x, y, size, col, o, under) { g.font = `600 ${size}px Figtree,system-ui,sans-serif`; const w = g.measureText(s).width, bx = [x - w / 2 - 5, y - size, x + w / 2 + 5, y + 6]; if (bx[0] < 4 || bx[2] > W - 4 || y < 20) return false; if ((o !== pick) && boxes.some(b => b[0] < bx[2] && b[2] > bx[0] && b[1] < bx[3] && b[3] > bx[1])) return false; boxes.push(bx); g.globalAlpha = under ? .35 : 1; g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1; return true; }
function drawMoon(x, y) {
  const r = Math.max(12, K * .0045 * 1.6), [sx, sy] = (() => { const s = toScreen(mul(H, SUN.v)); const c = mul(C, mul(H, SUN.v)), m = mul(C, mul(H, MOON.v)); const d = c.map((v, i) => v - m[i] * dot(c, m)); return [d[0], -d[1]]; })(), a = Math.atan2(sy, sx), k = moonLit;
  g.save(); g.translate(x, y); g.globalAlpha = mix(1, .3, eyes); const gr = g.createRadialGradient(0, 0, r, 0, 0, r * 5); gr.addColorStop(0, `rgba(255,244,210,${.4 * k})`); gr.addColorStop(1, 'rgba(255,244,210,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 5, 0, 7); g.fill();
  g.fillStyle = '#39406b'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.save(); g.rotate(a); g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(1 - 2 * k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < .5); g.closePath(); g.fillStyle = '#fff6d9'; g.fill(); g.clip(); g.rotate(-a); g.fillStyle = '#cdbf9e'; for (const [mx, my, q] of [[-.3, -.35, .3], [.2, -.3, .22], [.42, -.02, .2], [-.5, .1, .26], [-.12, .32, .18]]) { g.beginPath(); g.arc(mx * r, my * r, q * r, 0, 7); g.fill(); } g.restore(); g.restore();
}
function dish(t) { // a small radio telescope on the hill, turning to what you picked
  const [x, y, z] = toScreen([Math.sin(244 * RAD) * .999, Math.cos(244 * RAD) * .999, .02]); if (z < .1 || eyes < .1) return; const s = K * .085, tgt = pick ? toScreen(mul(H, pick.v)) : null; let a = -Math.PI / 2 - .5; if (tgt) { a = Math.atan2(tgt[1] - y + s, tgt[0] - x); if (a > 0) a = a > Math.PI / 2 ? -Math.PI + .15 : -.15; } let d = a - (dish.a ?? a); dish.a = (dish.a ?? a) + d * .04;
  g.save(); g.globalAlpha = eyes; g.translate(x, y); g.strokeStyle = g.fillStyle = '#7a3350'; g.lineWidth = s * .05; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * .42, s * .12); g.lineTo(0, -s * .55); g.lineTo(s * .42, s * .12); g.moveTo(-s * .2, -s * .22); g.lineTo(s * .2, -s * .22); g.stroke(); g.translate(0, -s * .55); g.rotate(dish.a); g.beginPath(); g.moveTo(s * .3, -s * .72); g.quadraticCurveTo(-s * .36, 0, s * .3, s * .72); g.quadraticCurveTo(s * .06, 0, s * .3, -s * .72); g.fill(); g.strokeStyle = '#ffb08a'; g.lineWidth = s * .022; g.beginPath(); g.moveTo(s * .3, -s * .72); g.quadraticCurveTo(s * .02, 0, s * .3, s * .72); g.stroke(); g.strokeStyle = g.fillStyle = '#c4677a'; g.lineWidth = s * .03; g.beginPath(); g.moveTo(s * .22, -s * .5); g.lineTo(s * .62, 0); g.lineTo(s * .22, s * .5); g.stroke(); g.beginPath(); g.arc(s * .62, 0, s * .05, 0, 7); g.fill(); g.restore();
}
function scribble(t) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh); g.textAlign = 'center'; boxes = [[0, 0, 215, 124], [W - 125, 0, W, 60], foot]; seen = []; g.shadowColor = '#000a'; g.shadowBlur = 0; const day = clamp((sunAlt + 8) / 12, 0, 1), M = mm(C, H), scr = v => { const c = mul(M, v); if (c[2] < -.25) return null; const k = 2 * K / (1 + c[2]); return [W / 2 + c[0] * k, Hh / 2 - c[1] * k]; };
  g.lineWidth = 1.2; g.lineJoin = 'round'; const lineCol = a => `rgba(${eyes > .5 ? '255,170,150' : '170,190,255'},${a})`;
  for (const pass of [0, 1]) { g.strokeStyle = pass ? '#ffe9a3' : lineCol(mix(.36, .1, Math.max(eyes, day * .6))); g.lineWidth = pass ? 2 : 1.2; g.beginPath(); for (const o of conObj) if ((o === pick) === !!pass) for (const l of o.lines) { let on = false; for (const v of l) { const p = pass || dot(H[2], v) > .01 ? scr(v) : null; if (p) { on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } else on = false; } } g.stroke(); }
  dish(t);
  const show = (o, r) => { const e = mul(H, o.v), [x, y, z] = toScreen(e); if (z < 0 || x < -60 || y < -60 || x > W + 60 || y > Hh + 60) return null; seen.push([o, x, y, r]); return [x, y, e[2] < .01]; };
  { const p = show(MOON, 24); if (p && !p[2]) drawMoon(p[0], p[1]); }
  g.shadowBlur = 5; const names = [];
  if (pick) { const p = show(pick, 26); if (p) { g.strokeStyle = eyes > .5 ? '#ffb08a' : '#ffe9a3'; g.lineWidth = 2; if (!pick.con) { g.beginPath(); g.arc(p[0], p[1], pick === MOON ? 26 : 19, 0, 7); g.stroke(); if (pick.P && !calm) { const T = Math.max(pick.P, .5), q = (t / T) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.arc(p[0], p[1], 19 + q * 46, 0, 7); g.stroke(); g.globalAlpha = 1; } } word(pick.n, p[0], p[1] - 30, 17, '#fff', pick, false); } }
  const far = Math.log2(72 / fov);
  if (eyes > .5) { for (const o of [...srcs, ...PSR]) if (o !== pick) { const p = show(o, 24); if (p && !p[2]) names.push([o.P ? (o.id === 'B0531+21' || o.id === 'B0833-45' ? o.n : o.id.replace('-', '−')) : o.n, p, o, o.P ? 13 : 15, o.P ? '#ffd9bd' : '#ffb08a']); } }
  for (const o of PL) if (o !== pick) { const p = show(o, 26); if (p) names.push([o.n, p, o, 15, o.c]); }
  if (eyes < .5) for (const o of O) { if (o === pick) continue; if (o.star && o.mag < 1.65 + far * 1.5) { const p = show(o, 20); if (p) names.push([o.n, p, o, 13, '#e3e6ff']); } else if (o.star && o.mag < 4.6) show(o, 14); else if (o.dso) { const p = show(o, 18); if (p) { if (!p[2]) { g.globalAlpha = .7; g.setLineDash([2, 3]); g.strokeStyle = '#a9d8ff'; g.lineWidth = 1.3; g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } if (far > -.2) names.push([o.n, p, o, 13, '#a9d8ff']); } } }
  for (const [s, p, o, z, c] of names) word(s, p[0], p[1] + (o === MOON ? 34 : 24), z, c, o, p[2]);
  if (eyes < .5) for (const o of conObj) if (o !== pick && o.rank <= 2 + (far > .5)) { const p = show(o, 30); if (p && !p[2]) { g.font = `400 15px Marcellus,serif`; const w = g.measureText(o.n).width, b = [p[0] - w / 2, p[1] - 14, p[0] + w / 2, p[1] + 5]; if (b[0] > 4 && b[2] < W - 4 && !boxes.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) { boxes.push(b); g.fillStyle = 'rgba(176,194,255,.75)'; g.fillText(o.n, p[0], p[1]); } } }
  for (let i = 0; i < 8; i++) { const a = i * 45 * RAD, [x, y, z] = toScreen([Math.sin(a), Math.cos(a), -.035]); if (z > 0) { g.font = `400 ${i % 2 ? 15 : 24}px Marcellus,serif`; g.fillStyle = i % 2 ? '#ffffff99' : '#fff'; g.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i], x, y + 8); } }
  if (pick) { const [x, y, z, c] = toScreen(mul(H, pick.v)); const top = 130, bot = Hh - document.querySelector('footer').offsetHeight - 24; if (z < 0 || x < 20 || x > W - 20 || y < top - 60 || y > Hh) { const a = Math.atan2(-c[1], c[0]), cx = W / 2, cy = (top + bot) / 2, rr = Math.min((W / 2 - 40) / Math.max(.01, Math.abs(Math.cos(a))), ((bot - top) / 2 - 10) / Math.max(.01, Math.abs(Math.sin(a)))); g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a); g.fillStyle = '#ffe9a3'; g.beginPath(); g.moveTo(20, 0); g.lineTo(-12, -15); g.lineTo(-5, 0); g.lineTo(-12, 15); g.fill(); g.restore(); } }
}

/* ---------- hands ---------- */
const hands = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} if (!hands.size) moved = 0; hands.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; fly = null; });
cv.addEventListener('pointermove', e => { const h = hands.get(e.pointerId); if (!h) return; const dx = e.clientX - h[0], dy = e.clientY - h[1]; moved += Math.abs(dx) + Math.abs(dy); h[0] = e.clientX; h[1] = e.clientY; if (moved < 7) return;
  if (hands.size === 1) { const s = 1 / K / RAD; if (holding) yawFix -= dx / K; else { az = (az - dx * s / Math.max(.3, Math.cos(alt * RAD)) + 360) % 360; alt = clamp(alt + dy * s, -40, 89.5); } }
  else { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; } });
const zoom = k => { fov = clamp(fov * k, 12, 125); }, up = e => { if (!hands.delete(e.pointerId)) return; pinch = 0; if (e.type === 'pointerup' && !hands.size && moved < 9) { let b = null, m = 1; for (const [o, x, y, r] of seen) { const d = Math.hypot(x - e.clientX, y - e.clientY) / (r + 8) + (o.con ? .35 : 0) + (o.star ? clamp(o.mag * .05, 0, .3) : 0); if (d < m) { m = d; b = o; } } choose(b); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest('input,dialog') || e.metaKey || e.ctrlKey) return; const s = fov / 14; if (e.key === 'ArrowLeft') az -= s; else if (e.key === 'ArrowRight') az += s; else if (e.key === 'ArrowUp') alt = clamp(alt + s, -40, 89.5); else if (e.key === 'ArrowDown') alt = clamp(alt - s, -40, 89.5); else if (e.key === '+' || e.key === '=') zoom(.85); else if (e.key === '-') zoom(1.18); else if (e.key === 'Escape') choose(null); else return; fly = null; e.preventDefault(); });

/* ---------- pointing the phone ---------- */
let gotAbs = false, iosOff = null, listening = false;
function turned(e) {
  if (!holding || e.beta == null) return; if (e.type === 'deviceorientationabsolute') gotAbs = true; else if (gotAbs) return;
  let al = e.alpha || 0; if (e.webkitCompassHeading >= 0) { const up = Math.abs(e.beta) < 65 && Math.abs(e.gamma) < 65; let o = 360 - e.webkitCompassHeading - al; o = ((o + 540) % 360) - 180; if (iosOff === null) iosOff = o; else if (up) { let d = ((o - iosOff + 540) % 360) - 180; iosOff += d * .05; } al += iosOff; }
  const a = al * RAD, b = e.beta * RAD, c = (e.gamma || 0) * RAD, cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(c), sG = Math.sin(c);
  const x = [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG, -cB * sG], y = [-sA * cB, cA * cB, sB], z = [cA * sG + sA * sB * cG, sA * sG - cA * sB * cG, cB * cG];
  const q = (screen.orientation?.angle ?? window.orientation ?? 0) * RAD, r = x.map((v, i) => v * Math.cos(q) - y[i] * Math.sin(q)), f = z.map(v => -v), s = dev ? .22 : 1;
  const F = unit(dev ? dev[2].map((v, i) => mix(v, f[i], s)) : f); let R0 = dev ? dev[0].map((v, i) => mix(v, r[i], s)) : r; const k = dot(R0, F); R0 = unit(R0.map((v, i) => v - F[i] * k)); dev = [R0, cross(R0, F), F];
}
async function hold() {
  if (holding) return letGo(); const D = window.DeviceOrientationEvent;
  try { if (D?.requestPermission && await D.requestPermission() !== 'granted') return note('Without motion access the sky cannot follow your phone. You can still drag it.'); } catch { return note('Motion access was refused here. You can still drag the sky.'); }
  holding = true; dev = null; gotAbs = false; iosOff = null; if (!listening) { listening = true; addEventListener('deviceorientationabsolute', turned); addEventListener('deviceorientation', turned); }
  goLive(); fov = 66; $('hold').setAttribute('aria-pressed', 'true'); $('hold').textContent = 'Stop following';
  setTimeout(() => { if (holding && !dev) { letGo(); note('No motion sensor here. Open this on your phone, or drag the sky.'); } else if (holding) note('Hold it up against the sky. If it is a bit off, drag sideways until the Moon or a bright star fits.', 8000); }, 1200);
}
function letGo() { if (dev) { aim(); const f = C[2]; alt = clamp(Math.asin(clamp(f[2], -1, 1)) / RAD, -40, 89); az = (Math.atan2(f[0], f[1]) / RAD + 360) % 360; } holding = false; dev = null; $('hold').setAttribute('aria-pressed', 'false'); $('hold').textContent = 'Point my phone'; }

/* ---------- sound of a pulsar ---------- */
let AC, src = null; function hush() { if (src) { try { src.stop(); } catch {} src = null; } $('hear').textContent = 'Hear it'; }
function hear() {
  if (src) return hush(); AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); const P = pick.P, n = Math.max(1, Math.round(1.6 / P)), len = Math.round(n * P * AC.sampleRate), b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0), w = P < .01 ? P * .12 : Math.min(.012, P * .06);
  for (let i = 0; i < len; i++) { const t = i / AC.sampleRate, ph = t % P, c = ph - Math.min(P * .3, .05); d[i] = Math.exp(-c * c / (2 * w * w)) * (P < .01 ? .5 : (Math.random() * 2 - 1) * .55 + Math.sin(t * 6.283 * 190) * .4) + (Math.random() - .5) * .025; }
  const g = AC.createGain(); g.gain.value = .55; src = AC.createBufferSource(); src.buffer = b; src.loop = true; src.connect(g).connect(AC.destination); src.start(); $('hear').textContent = 'Stop';
}

/* ---------- words ---------- */
let noteT; function note(s, d = 5000) { $('note').textContent = s; clearTimeout(noteT); if (s) noteT = setTimeout(() => $('note').textContent = '', d); }
function where(o) { const [h, a] = altaz(o.v), r = Math.round(h); if (h < -.5) { const t = nextCross(o, true); return t ? `Below the horizon now. Comes up in the ${side(altaz(o.v, eqToHor(t))[1])} at ${hm(t)}.` : `Never comes up over ${here[2]}.`; } const s = nextCross(o, false), f = h / 10; return `${h > 80 ? 'Almost straight up' : `In the ${side(a)}, ${r}° up${h > 7 ? `, about ${f < 1.75 ? 'one fist' : Math.round(f) + ' fists'} at arm’s length` : ', very low'}`}. ${s ? `Sets at ${hm(s)}.` : 'Never sets.'}`; }
let whereAt = 0; function card() { const c = $('card'); c.hidden = !pick; if (!pick) return; c.querySelector('h2').textContent = pick.n; $('fun').textContent = pick === MOON ? `${phase()} ${pick.fun}` : pick.fun; $('where').textContent = where(pick); whereAt = ms; $('hear').hidden = !pick.P; }
function choose(o, go) { if (o !== pick) hush(); pick = o; if (o) { if ((o.P || (o.src && !o.dso)) && !radio) eyesTo(true); note(''); if (go && !holding) goTo(o, true); } card(); }
const phase = () => { const a = A.MoonPhase(new Date(ms)), p = Math.round(moonLit * 100), w = a < 8 || a > 352 ? 'New Moon' : a < 82 ? 'A growing crescent' : a < 98 ? 'First quarter' : a < 172 ? 'Nearly full and growing' : a < 188 ? 'Full Moon' : a < 262 ? 'Past full and shrinking' : a < 278 ? 'Last quarter' : 'A thin old crescent'; return `${w}, ${p}% lit.`; };
function eyesTo(r) { radio = r; document.body.classList.toggle('radio', r); $('radB').setAttribute('aria-pressed', r); if (calm) eyes = +r; if (!r && pick && (pick.P || !pick.dso && pick.src)) choose(null); note(r ? 'A sketch of the radio sky. The pulsars blink at their real speed. Tap one to hear it.' : ''); }
$('radB').onclick = () => eyesTo(!radio); $('hold').onclick = hold; $('shut').onclick = () => choose(null); $('hear').onclick = hear;
$('redB').onclick = () => { const on = $('red').hidden; $('red').hidden = !on; $('redB').setAttribute('aria-pressed', on); };

/* ---------- time ---------- */
let noon = 0; const noonOf = t => { const d = new Date(t); if (d.getHours() < 12) d.setDate(d.getDate() - 1); d.setHours(12, 0, 0, 0); return d.getTime(); };
function track() { const c = []; for (let i = 0; i <= 24; i++) { const h = altaz(A && (() => { const e = A.Equator('Sun', new Date(noon + i * 36e5), obs, false, true); return dir(e.ra * 15, e.dec); })(), eqToHor(noon + i * 36e5))[0]; c.push(h > 5 ? '#6fb1ee' : h > -1 ? '#f0a35c' : h > -7 ? '#a8587e' : h > -14 ? '#3a3a85' : '#0d1440'); } $('slide').style.setProperty('--track', `linear-gradient(90deg,${c.join()})`); }
function clock() { const n = noonOf(ms); if (n !== noon) { noon = n; track(); } if (document.activeElement !== $('slide') || live || running) $('slide').value = Math.round((ms - noon) / 6e4); const d = new Date(ms), day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); const s = `${live ? 'Now' : day}, ${hm(ms)}, ${here[2]}`; if ($('when').textContent !== s) $('when').textContent = s; $('slide').setAttribute('aria-valuetext', s); $('now').setAttribute('aria-pressed', live); }
function setRun(r) { running = r; $('play').setAttribute('aria-pressed', r); } function goLive() { live = true; setRun(false); ms = Date.now(); placedAt = 0; if (sunAlt > 0 && !holding) note('The Sun is up, so only the Moon and perhaps Venus will really show.'); card(); }
$('slide').oninput = e => { live = false; setRun(false); ms = noon + e.target.value * 6e4; place(); clock(); }; $('slide').onchange = card; $('now').onclick = () => { ms = Date.now(); place(); goLive(); }; $('play').onclick = () => { if (!running) { live = false; const m = (ms - noon) / 6e4; if (m > 1400) ms = noon + 4 * 36e5; } setRun(!running); if (!running) card(); };

/* ---------- tonight ---------- */
function alts(b, t) { const e = A.Equator(b, new Date(t), obs, false, true); return altaz(dir(e.ra * 15, e.dec), eqToHor(t)); }
const sunAt = (from, h, up) => { const r = A.SearchAltitude('Sun', obs, up ? 1 : -1, new Date(from), 1, h); return r && r.date.getTime() < noon + 864e5 ? r.date.getTime() : null; };
function tonight() {
  const a = sunAt(noon, -12, false), b = a && sunAt(a, -12, true), set = A.SearchRiseSet('Sun', obs, -1, new Date(noon), 1), d = new Date(noon), today = noonOf(Date.now()) === noon || noonOf(Date.now()) + 864e5 === noon && new Date().getHours() < 12; $('tonH').textContent = today ? 'Tonight' : 'Night of ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  $('tonP').textContent = a && b ? `Dark from ${hm(a)} to ${hm(b)}.` : set ? 'It does not get properly dark this night.' : ''; const keep = [], no = [];
  const show = (p, from, to, text) => keep.push([p, from, to, text]);
  for (const p of PL.slice(1, 7)) { let f = 0, l = 0, top = -9, tt = 0, ta = 0; for (let t = noon; t < noon + 864e5; t += 12e5) { if (alts('Sun', t)[0] > (p === MOON ? -1 : p.n === 'Venus' ? -4 : -7)) continue; const [h, z] = alts(p.body, t); if (h > (p === MOON ? 2 : 6)) { f = f || t; l = t; if (h > top) { top = h; tt = t; ta = z; } } } f ? show(p, tt, 0, `${hm(f)} to ${hm(l)}. Best around ${hm(tt)} in the ${side(ta)}, ${Math.round(top)}° up.`) : no.push(p.n); }
  $('tonL').replaceChildren(...keep.map(([p, t, , s]) => { const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('b'), x = document.createElement('span'); b.type = 'button'; i.style.setProperty('--c', p.c); n.textContent = p.n; x.textContent = (p === MOON ? `${(() => { const k = moonLit, w = ms; ms = t; moonLit = A.Illumination('Moon', new Date(t)).phase_fraction; const r = phase(); ms = w; moonLit = k; return r; })()} ` : '') + s; b.append(i, n, x); b.onclick = () => { $('ton').close(); if (holding) letGo(); live = false; setRun(false); ms = t; placedAt = 0; place(); choose(p, true); }; li.append(b); return li; }));
  $('tonN').textContent = no.length ? `Not this night: ${no.join(', ')}.` : ''; $('locP').textContent = `Worked out for ${here[2]}.`;
}
$('tonB').onclick = () => { tonight(); $('ton').showModal(); }; const shift = d => { live = false; setRun(false); const x = new Date(ms); x.setDate(x.getDate() + d); ms = x.getTime(); placedAt = 0; place(); clock(); tonight(); card(); }; $('prev').onclick = () => shift(-1); $('next').onclick = () => shift(1);
$('loc').onclick = () => { $('locP').textContent = 'Looking for you.'; if (!navigator.geolocation) return $('locP').textContent = `No location here. Still using ${here[2]}.`; navigator.geolocation.getCurrentPosition(p => { here = [p.coords.latitude, p.coords.longitude, 'your place']; store.set('here', here); obs = new A.Observer(here[0], here[1], 60); placedAt = noon = 0; place(); clock(); tonight(); card(); }, () => $('locP').textContent = `Your location was not shared. Still using ${here[2]}.`, { timeout: 9000 }); };

/* ---------- find ---------- */
function hits() { const q = $('q').value.trim().toLowerCase(), l = q ? O.filter(o => (o.n + ' ' + o.kind).toLowerCase().includes(q)).sort((a, b) => a.n.toLowerCase().indexOf(q) - b.n.toLowerCase().indexOf(q) && (b.n.toLowerCase().startsWith(q) - a.n.toLowerCase().startsWith(q)) || (a.mag ?? 2) - (b.mag ?? 2)).slice(0, 30) : ['Moon', 'Jupiter', 'Saturn', 'Orion', 'Ursa Major', 'Polaris', 'Pleiades', 'Andromeda Galaxy', 'Crab Pulsar'].map(n => O.find(o => o.n === n)).filter(Boolean);
  $('hits').replaceChildren(...l.map(o => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'), h = altaz(o.v)[0]; b.type = 'button'; n.textContent = o.n; s.textContent = [o.kind, h > 0 ? 'up now' : 'below the horizon'].filter(Boolean).join(', '); b.append(n, s); b.onclick = () => { $('find').close(); choose(o, true); }; li.append(b); return li; })); if (!l.length) { const li = document.createElement('li'); li.textContent = 'Nothing by that name.'; $('hits').append(li); } }
$('findB').onclick = () => { $('q').value = ''; hits(); $('find').showModal(); $('q').focus(); }; $('q').oninput = hits; $('q').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(), $('hits').querySelector('button')?.click(); };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.x').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }

/* ---------- go ---------- */
function size() { W = innerWidth; Hh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [cv, ink]) { c.width = W * dpr; c.height = Hh * dpr; } }
let last = 0, tick = 9; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (live) ms = Date.now(); else if (running) { ms += dt * 1000 * 1500; if (ms > noon + 864e5 - 6e4) { ms = noon + 864e5 - 6e4; setRun(false); card(); } }
  if ((tick += dt) > .25 || running) { if (tick > .25) { moonLit = A.Illumination('Moon', new Date(ms)).phase_fraction; if (pick && Math.abs(ms - whereAt) > (running ? 6e5 : 6e4)) card(); tick = 0; const r = $('time').getBoundingClientRect(); foot = [r.left, r.top, r.right, Hh]; } place(); clock(); }
  eyes += clamp((radio ? 1 : 0) - eyes, -dt * 1.8, dt * 1.8); if (fly) { fly.t = calm ? 1 : Math.min(1, fly.t + dt / 1.3); const e = fly.t * fly.t * (3 - 2 * fly.t); az = (fly.a0 + fly.d * e + 360) % 360; alt = mix(fly.h0, fly.h1, e); fov = mix(fly.f0, fly.f1, e); if (fly.t === 1) fly = null; }
  aim(); paint(t / 1000); scribble(t / 1000);
}
addEventListener('resize', size); size(); place(); clock();
if (sunAlt > -8) { live = false; const s = A.SearchAltitude('Sun', obs, -1, new Date(noonOf(ms) + (new Date(ms).getHours() < 12 ? 864e5 : 0)), 1, -14); ms = s ? s.date.getTime() + 126e5 : ms; placedAt = 0; place(); clock(); note('It is still light, so this is tonight’s sky. Slide to change the time.', 7000); }
{ // open facing the liveliest part of the sky
  const L = [...PL.slice(1, 7).map(p => [altaz(p.v), p === MOON ? 2.2 : 1.6]), ...O.filter(o => o.star && o.mag < 2.1).map(o => [altaz(o.v), 1.1 - o.mag * .3])].filter(([h]) => h[0] > 8 && h[0] < 52); let top = -1;
  for (let a = 0; a < 360; a += 5) { let q = 0; for (const [[, z], w] of L) { const d = Math.abs(((z - a + 540) % 360) - 180); if (d < 24) q += w * (1 - d / 40); } if (q > top) { top = q; az = a; } } }
document.fonts?.load('20px Marcellus'); requestAnimationFrame(frame);
