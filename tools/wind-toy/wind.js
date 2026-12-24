'use strict';
{
const $ = id => document.getElementById(id), cv = $('air'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
const load = (k, d) => { try { return localStorage.getItem('wind.' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('wind.' + k, v); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCENES = { leaves: 'Leaves', snow: 'Snow', ink: 'Ink', fireflies: 'Fireflies' }, TOOLS = { wind: 'Wind', warm: 'Warm', cold: 'Cold', wall: 'Wall', clear: 'Clear' };
let scene = SCENES[load('scene')] ? load('scene') : 'leaves', tool = 'wind';
if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { $('hint').textContent = 'This browser cannot move the air. It needs WebGL 2.'; throw new Error('no float targets'); }

/* ---------- shaders ---------- */
const V = `#version 300 es
out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0,1);}`, H = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 c;uniform vec2 px;`;
function prog(v, f, out) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + s.slice(0, 200)); gl.attachShader(p, h); } if (out) gl.transformFeedbackVaryings(p, out, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
const P = {
  // carry a field along with the air
  carry: prog(V, H + `uniform sampler2D vel,src;uniform float dt,keep;uniform vec2 asp;void main(){vec2 p=u-texture(vel,u).xy*dt/asp;c=texture(src,p)*keep;}`),
  splat: prog(V, H + `uniform sampler2D src;uniform vec2 a,b,asp;uniform vec4 v;uniform float r;void main(){vec2 p=(u-a)*asp,d=(b-a)*asp;float t=clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.);p-=d*t;c=texture(src,u)+v*exp(-dot(p,p)/r);}`),
  // warm air rises, cold air sinks, and eddies are kept alive
  force: prog(V, H + `uniform sampler2D vel,heat,wall;uniform float dt,curl,t,breeze;float w(vec2 o){vec2 q=u+o*px;return(texture(vel,q+vec2(px.x,0)).y-texture(vel,q-vec2(px.x,0)).y-texture(vel,q+vec2(0,px.y)).x+texture(vel,q-vec2(0,px.y)).x)*.5;}
   void main(){vec2 v=texture(vel,u).xy;float k=w(vec2(0));vec2 g=vec2(abs(w(vec2(0,1)))-abs(w(vec2(0,-1))),abs(w(vec2(-1,0)))-abs(w(vec2(1,0))));g/=length(g)+1e-4;v+=g*k*curl*dt;v.y+=texture(heat,u).x*dt*1.5;
   v+=breeze*dt*vec2(.5+.5*sin(u.y*7.+t*.4+sin(t*.23)*3.),.45*sin(u.x*6.+t*.55));v*=1.-texture(wall,u).x;c=vec4(clamp(v,-6.,6.),0,1);}`),
  div: prog(V, H + `uniform sampler2D vel;void main(){c=vec4((texture(vel,u+vec2(px.x,0)).x-texture(vel,u-vec2(px.x,0)).x+texture(vel,u+vec2(0,px.y)).y-texture(vel,u-vec2(0,px.y)).y)*.5,0,0,1);}`),
  press: prog(V, H + `uniform sampler2D prs,dv,wall;float g(vec2 o,float m){return mix(texture(prs,u+o*px).x,m,step(.5,texture(wall,u+o*px).x));}void main(){float m=texture(prs,u).x;c=vec4((g(vec2(1,0),m)+g(vec2(-1,0),m)+g(vec2(0,1),m)+g(vec2(0,-1),m)-texture(dv,u).x)*.25,0,0,1);}`),
  free: prog(V, H + `uniform sampler2D prs,vel,wall;float g(vec2 o,float m){return mix(texture(prs,u+o*px).x,m,step(.5,texture(wall,u+o*px).x));}void main(){float m=texture(prs,u).x;vec2 v=texture(vel,u).xy-.5*vec2(g(vec2(1,0),m)-g(vec2(-1,0),m),g(vec2(0,1),m)-g(vec2(0,-1),m));c=vec4(v*(1.-texture(wall,u).x),0,1);}`),
  // smoke, ink and warmth
  show: prog(V, H + `uniform sampler2D dye,heat,wall;uniform int s;uniform vec3 wc;void main(){vec4 d=texture(dye,u);float h=texture(heat,u).x,w=smoothstep(.35,.65,texture(wall,u).x);vec4 o;
   if(s==2){float a=1.-exp(-(d.r+d.g+d.b)*1.1);vec3 k=vec3(.05,.12,.42)*d.r+vec3(.78,.08,.22)*d.g+vec3(.02,.45,.42)*d.b;k/=max(d.r+d.g+d.b,1e-3);o=vec4(k*a*.95,a*.95);}
   else{float a=1.-exp(-(d.r+d.g+d.b)*(s==3?.35:.5));vec3 k=s==0?vec3(1.,.93,.78):s==1?vec3(1.):vec3(.55,.95,.6);o=vec4(k*a,a)*(s==3?.4:.5);}
   float ha=clamp(abs(h)*.42,0.,.5);vec3 hc=h>0.?vec3(1.,.32,.08):vec3(.2,.62,1.);o=o*(1.-ha)+vec4(hc*ha,ha);
   vec2 l=vec2(texture(wall,u-vec2(px.x,-px.y)*1.5).x-texture(wall,u+vec2(px.x,-px.y)*1.5).x,0);o=mix(o,vec4(wc*(.95+l.x*.35),1),w);c=o;}`),
  move: prog(`#version 300 es
precision highp float;precision highp sampler2D;layout(location=0) in vec4 s;layout(location=1) in vec4 q;out vec4 o;out vec4 r;uniform sampler2D vel,wall;uniform float dt,t;uniform vec2 asp;uniform int k;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){float id=float(gl_VertexID),m=h(id*1.17);vec2 p=s.xy,v=s.zw;vec2 a=textureLod(vel,p,0.).xy;
 vec2 g=k==0?vec2(sin(t*1.3+id)*.05,-.045-.05*m):k==1?vec2(sin(t*.7+id*2.)*.03,-.05-.06*m):vec2(sin(t*.8+id*3.),cos(t*.63+id*5.))*.05;
 v+=(a*(k==0?.85:1.)+g-v)*min(1.,dt*(k==0?3.5:k==1?5.:4.));vec2 n=p+v*dt/asp;if(textureLod(wall,n,0.).x>.5){n=p;v*=-.2;n.y+=k==3?.001:0.;}
 float sp=length(v);r=vec4(q.x+(sp*7.+.5)*dt*(m-.5)*2.,q.y+(sp*5.+.7)*dt,q.zw);
 if(n.x<-.05)n.x+=1.1;if(n.x>1.05)n.x-=1.1;if(n.y<-.05){n.y+=1.1;n.x=h(id+t);v=vec2(0);}if(n.y>1.05)n.y-=1.1;
 o=vec4(n,v);gl_Position=vec4(0,0,0,1);}`, '#version 300 es\nprecision mediump float;out vec4 c;void main(){c=vec4(0);}', ['o', 'r']),
  // one small painted thing per grain
  draw: prog(`#version 300 es
precision highp float;layout(location=0) in vec4 s;layout(location=1) in vec4 q;out vec2 p;flat out vec4 z;out float tw;uniform vec2 asp;uniform int k;uniform float t,sc;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float id=float(gl_InstanceID),m=h(id*3.71);p=e;z=vec4(m,h(id*7.3),h(id*2.9),length(s.zw));float a=q.x,b=k==0?max(.22,abs(cos(q.y))):1.;tw=k==3?pow(.5+.5*sin(t*(1.+m*1.5)+id),3.)*.9+.1:q.y;
 float size=(k==0?.014+.017*m*m:k==1?.003+.008*m*m*m:.02+.02*m)*sc;vec2 d=e*vec2(1.,b);d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;gl_Position=vec4((s.xy+d*size/asp)*2.-1.,0,1);}`,
  `#version 300 es
precision highp float;in vec2 p;flat in vec4 z;in float tw;out vec4 c;uniform highp int k;
void main(){float l=length(p);if(k==1){float a=smoothstep(1.,.35,l)*(.65+.35*z.y);c=vec4(vec3(1)*a,a);return;}
 if(k==3){float g=exp(-l*l*9.)*.55+smoothstep(.2,.08,l);g*=tw;c=vec4(vec3(.95,1.,.42)*g,g*.25)*step(l,1.);return;}
 vec3 col=z.y<.28?vec3(.80,.16,.09):z.y<.55?vec3(.95,.45,.08):z.y<.8?vec3(1.,.74,.14):vec3(.55,.14,.12);float a;float th=atan(p.x,p.y);
 if(z.z<.5){float r=.55+.25*cos(th*5.)*step(-.8,p.y)+.1*cos(th*15.);r*=.8+.2*cos(th);a=smoothstep(r+.05,r,l);a=max(a,step(abs(p.x),.045)*step(-.95,p.y)*step(p.y,0.));}
 else{float w=.42*(1.-p.y*p.y*1.15)*(1.-.25*p.y);a=smoothstep(w+.04,w,abs(p.x));a=max(a,step(abs(p.x),.04)*step(-1.,p.y)*step(p.y,-.6));}
 col*=1.-.28*step(abs(p.x),.035)-.2*step(0.,p.x);col*=.72+.38*abs(cos(tw));if(a<.02)discard;c=vec4(col*a,a);}`),
};

/* ---------- fields ---------- */
const none = gl.createVertexArray(); let W, Hh, sim, dyeSize, F = {}, asp = [1, 1];
function target(w, h, near) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h }; }
const pair = (w, h) => ({ a: target(w, h), b: target(w, h), swap() { [this.a, this.b] = [this.b, this.a]; } });
function run(p, out, tex, uni = {}) { gl.useProgram(p.p); let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k].t); gl.uniform1i(p.u[k], i++); } for (const k in uni) { const v = uni[k], l = p.u[k]; if (l === undefined) continue; Array.isArray(v) ? gl['uniform' + v.length + 'fv'](l, v) : gl.uniform1f(l, v); } if (p.u.px) gl.uniform2f(p.u.px, 1 / (uni.res || F.vel.a).w, 1 / (uni.res || F.vel.a).h); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : W, out ? out.h : Hh); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function size() {
  const d = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(innerWidth * d); Hh = cv.height = Math.round(innerHeight * d); asp = [Math.max(1, W / Hh), Math.max(1, Hh / W)];
  for (const k in F) for (const q of F[k].a ? [F[k].a, F[k].b] : [F[k]]) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); }
  const s = 144, w = Math.round(s * asp[0]), h = Math.round(s * asp[1]); F = { vel: pair(w, h), heat: pair(w, h), prs: pair(w, h), dv: target(w, h), wall: pair(w * 2, h * 2), dye: pair(w * 4, h * 4) }; paint();
}
/* ---------- grains ---------- */
const MAX = 9000, first = new Float32Array(MAX * 8); for (let i = 0; i < MAX; i++) first.set([Math.random(), Math.random(), 0, 0, Math.random() * 6, Math.random() * 6, 0, 0], i * 8);
const buf = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, first, gl.DYNAMIC_COPY); return b; });
const arr = inst => buf.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, inst); } return v; }), one = arr(0), many = arr(1), tf = gl.createTransformFeedback(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
let side = 0, t = 0; const COUNT = { leaves: 620, snow: 7000, ink: 0, fireflies: 420 }, ID = { leaves: 0, snow: 1, ink: 2, fireflies: 3 };

/* ---------- the four places, painted once ---------- */
function paint() {
  const c = $('back'), w = c.width = W, h = c.height = Hh, g = c.getContext('2d'), m = Math.min(w, h); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const sky = (...s) => { const G = g.createLinearGradient(0, 0, 0, h); s.forEach((q, i) => G.addColorStop(i / (s.length - 1), q)); g.fillStyle = G; g.fillRect(0, 0, w, h); }, hill = (y, a, f, o, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 9; x += 9) g.lineTo(x, h * y + Math.sin(x / m * f + o) * m * a + Math.sin(x / m * f * 2.7 + o * 2) * m * a * .3); g.lineTo(w, h); g.fill(); }, disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (scene === 'leaves') { sky('#f7a24b', '#ffcf7d', '#ffe9b0'); disc(w * .74, h * .3, m * .13, '#fff3c9'); hill(.62, .05, 3, 1, '#f0a557'); hill(.7, .05, 4, 3, '#d97b3c'); for (let i = 0; i < 26; i++) { const x = R() * w, y = h * (.74 + R() * .04), r = m * (.03 + R() * .045); g.fillStyle = '#6d2c17'; g.fillRect(x - r * .09, y - r * .2, r * .18, r * 1.7); disc(x, y - r * .6, r, ['#b93f1e', '#d8622a', '#a22f20', '#e08a2c'][R() * 4 | 0]); disc(x - r * .25, y - r * .85, r * .55, '#ffffff20'); } hill(.8, .03, 5, 5, '#9c4524'); hill(.9, .03, 6, 2, '#6d2c17'); }
  else if (scene === 'snow') { sky('#6fa8dc', '#b9dcf4', '#f1f8ff'); const peak = (y, n, col, cap) => { for (let i = 0; i < n; i++) { const x = (i + .3 + R() * .4) / n * w * 1.1 - w * .05, s = m * (.3 + R() * .3), H = s * (.6 + R() * .4); g.fillStyle = col; g.beginPath(); g.moveTo(x - s, h * y); g.lineTo(x, h * y - H); g.lineTo(x + s, h * y); g.fill(); g.fillStyle = cap; g.beginPath(); g.moveTo(x, h * y - H); g.lineTo(x - s * .32, h * y - H * .68); g.lineTo(x - s * .1, h * y - H * .76); g.lineTo(x + s * .06, h * y - H * .64); g.lineTo(x + s * .32, h * y - H * .68); g.fill(); } }; peak(.72, 4, '#7ba3cc', '#fff'); hill(.72, .02, 4, 1, '#dcebf8'); for (let i = 0; i < 34; i++) { const x = R() * w, y = h * (.75 + R() * .12), s = m * (.05 + R() * .06); for (let k = 0; k < 3; k++) { g.fillStyle = '#2f6a76'; g.beginPath(); g.moveTo(x, y - s * (1.7 - k * .45)); g.lineTo(x - s * (.3 + k * .13), y - s * (.9 - k * .45)); g.lineTo(x + s * (.3 + k * .13), y - s * (.9 - k * .45)); g.fill(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.moveTo(x, y - s * (1.7 - k * .45)); g.lineTo(x - s * .16, y - s * (1.3 - k * .45)); g.lineTo(x + s * .1, y - s * (1.35 - k * .45)); g.fill(); } } hill(.88, .025, 5, 4, '#f5faff'); }
  else if (scene === 'ink') { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = R() < .5 ? '#0000000b' : '#ffffff90'; g.lineWidth = 1 + R() * 1.500; const x = R() * w, y = R() * h, a = R() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * m * .025, y + Math.sin(a) * m * .025); g.stroke(); } }
  else { sky('#0a1c33', '#134a4e', '#2f7f62'); for (let i = 0; i < 90; i++) { g.globalAlpha = .3 + R() * .6; disc(R() * w, R() * h * .5, m * .0018 * (1 + R()), '#fff'); } g.globalAlpha = 1; disc(w * .24, h * .2, m * .075, '#f6f3d2'); disc(w * .24 + m * .03, h * .2 - m * .012, m * .065, '#103a46'); hill(.66, .05, 3, 2, '#175349'); hill(.76, .04, 4, 5, '#0f3f3c'); g.lineCap = 'round'; for (let i = 0; i < w / m * 90; i++) { const x = R() * w, H = m * (.07 + R() * .16), b = (R() - .5) * m * .08; g.strokeStyle = ['#0a2b2e', '#0c3634', '#08262a'][R() * 3 | 0]; g.lineWidth = m * (.004 + R() * .005); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h - H * .6, x + b, h - H - h * .06); g.stroke(); } }
}
/* ---------- fingers ---------- */
const fingers = new Map(); let touched = false, energy = 0, ghost = null, hue = 0;
const at = e => [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
const mist = k => scene === 'ink' ? [[.9, 0, 0, 0], [0, .9, 0, 0], [0, 0, .9, 0]][k % 3] : [.10, .10, .10, 0];
function stroke(f, dt) {
  const [x, y] = f.to, [a, b] = f.at, dx = (x - a) * asp[0], dy = (y - b) * asp[1], sp = Math.hypot(dx, dy) / Math.max(dt, .008); energy = Math.min(1, energy + sp * .04);
  if (tool === 'wind' || f.ghost) { if (sp > .01) { const k = Math.min(1, 5 / sp) * .85; run(P.splat, F.vel.b, { src: F.vel.a }, { a: f.at, b: f.to, asp, v: [dx / dt * k * .5, dy / dt * k * .5, 0, 0], r: .0032 }); F.vel.swap(); } const q = mist(f.k).map(v => v * (scene === 'ink' ? .35 : 1) * Math.min(1.500, .25 + sp)); run(P.splat, F.dye.b, { src: F.dye.a }, { a: f.at, b: f.to, asp, v: q, r: scene === 'ink' ? .0007 : .0016, res: F.dye.a }); F.dye.swap(); }
  else if (tool === 'warm' || tool === 'cold') { run(P.splat, F.heat.b, { src: F.heat.a }, { a: f.at, b: f.to, asp, v: [(tool === 'warm' ? 1 : -1) * dt * 5, 0, 0, 0], r: .004 }); F.heat.swap(); if (scene === 'ink') { run(P.splat, F.dye.b, { src: F.dye.a }, { a: f.at, b: f.to, asp, v: mist(tool === 'warm' ? 1 : 0).map(v => v * dt * 3), r: .002 }); F.dye.swap(); } }
  else if (tool === 'wall') { run(P.splat, F.wall.b, { src: F.wall.a }, { a: f.at, b: f.to, asp, v: [1.200, 0, 0, 0], r: .00065 }); F.wall.swap(); }
  f.at = [x, y];
}
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} const p = at(e); fingers.set(e.pointerId, { at: p, to: p, k: hue++ }); if (!touched) { touched = true; $('hint').classList.add('gone'); } });
cv.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f) f.to = at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => fingers.delete(e.pointerId));

let last = 0;
function step(dt) {
  t += dt; for (const f of fingers.values()) stroke(f, dt);
  if (!touched && !calm) { const k = t * .9, to = [.5 + .36 * Math.sin(k), .52 + .2 * Math.sin(k * 2.1)]; ghost ||= { at: to, k: 0, ghost: 1 }; ghost.k = t / 3 | 0; ghost.to = to; stroke(ghost, dt); }
  run(P.carry, F.vel.b, { vel: F.vel.a, src: F.vel.a }, { dt, keep: Math.exp(-dt * .38), asp }); F.vel.swap();
  run(P.carry, F.heat.b, { vel: F.vel.a, src: F.heat.a }, { dt, keep: Math.exp(-dt * .28), asp }); F.heat.swap();
  run(P.carry, F.dye.b, { vel: F.vel.a, src: F.dye.a }, { dt, keep: Math.exp(-dt * (scene === 'ink' ? .035 : .55)), asp }); F.dye.swap();
  run(P.force, F.vel.b, { vel: F.vel.a, heat: F.heat.a, wall: F.wall.a }, { dt, curl: 9, t, breeze: scene === 'ink' ? .02 : .13 }); F.vel.swap();
  run(P.div, F.dv, { vel: F.vel.a }); for (let i = 0; i < 22; i++) { run(P.press, F.prs.b, { prs: F.prs.a, dv: F.dv, wall: F.wall.a }); F.prs.swap(); }
  run(P.free, F.vel.b, { prs: F.prs.a, vel: F.vel.a, wall: F.wall.a }); F.vel.swap();
  const n = COUNT[scene]; if (n) { const p = P.move; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.vel.a.t); gl.uniform1i(p.u.vel, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, F.wall.a.t); gl.uniform1i(p.u.wall, 1); gl.uniform1f(p.u.dt, dt); gl.uniform1f(p.u.t, t); gl.uniform2fv(p.u.asp, asp); gl.uniform1i(p.u.k, ID[scene]); gl.bindVertexArray(one[side]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buf[1 - side]); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); side = 1 - side; }
}
function draw() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P.show.p); gl.uniform1i(P.show.u.s, ID[scene]); run(P.show, null, { dye: F.dye.a, heat: F.heat.a, wall: F.wall.a }, { wc: { leaves: [.42, .17, .09], snow: [.97, .99, 1], ink: [.72, .66, .56], fireflies: [.03, .16, .17] }[scene], res: F.wall.a });
  const n = COUNT[scene]; if (n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const p = P.draw; gl.useProgram(p.p); gl.uniform2fv(p.u.asp, asp); gl.uniform1i(p.u.k, ID[scene]); gl.uniform1f(p.u.t, t); gl.uniform1f(p.u.sc, 1.1); gl.bindVertexArray(many[side]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); }
}
function frame(now) { const dt = Math.min(.033, Math.max(.006, (now - last) / 1000)); last = now; step(calm ? dt * .5 : dt); draw(); energy *= Math.exp(-dt * 1.1); if (wind) { const T = ac.currentTime; wind.g.gain.setTargetAtTime(.02 + energy * .3, T, .2); wind.f.frequency.setTargetAtTime(240 + energy * 1100 + Math.sin(t * .7) * 60, T, .25); } requestAnimationFrame(frame); }

/* ---------- sound: filtered noise that follows how hard you blow ---------- */
let ac, wind = null; $('sound').onclick = () => { if (wind) { wind.s.stop(); wind = null; } else try { ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume(); const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) d[i] = (v = v * .96 + (Math.random() * 2 - 1) * .1) * 1.500; const n = d.length, k = ac.sampleRate / 4 | 0; for (let i = 0; i < k; i++) d[n - k + i] = d[n - k + i] * (1 - i / k) + d[i] * i / k; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = k / ac.sampleRate; f.type = 'bandpass'; f.Q.value = .8; g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); s.start(); wind = { s, f, g }; } catch {} $('sound').textContent = wind ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', !!wind); };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : wind && ac.resume(); });

function wipe() { for (const k of ['dye', 'heat', 'wall', 'vel', 'prs']) for (const q of [F[k].a, F[k].b]) { gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); gl.clear(gl.COLOR_BUFFER_BIT); } }
function marks() { document.documentElement.dataset.scene = scene; const m = (id, set, on) => $(id).innerHTML = Object.entries(set).map(([k, v]) => `<button type="button" data-v="${k}" ${k === 'clear' ? '' : `aria-pressed="${k === on}"`}>${v}</button>`).join(''); m('scenes', SCENES, scene); m('tools', TOOLS, tool); document.querySelector('meta[name=theme-color]').content = { leaves: '#f7a24b', snow: '#6fa8dc', ink: '#f7f3ea', fireflies: '#0a1c33' }[scene]; }
$('scenes').onclick = e => { const v = e.target.dataset.v; if (!v) return; scene = v; save('scene', v); wipe(); paint(); marks(); $('scenes').querySelector(`[data-v=${v}]`).focus(); };
$('tools').onclick = e => { const v = e.target.dataset.v; if (!v) return; if (v === 'clear') return wipe(); tool = v; marks(); $('tools').querySelector(`[data-v=${v}]`).focus(); };
let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(size, 150); }); size(); marks(); requestAnimationFrame(frame);
}
