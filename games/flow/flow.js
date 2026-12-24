'use strict';
{
const $ = id => document.getElementById(id), cv = $('c'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
const load = (k, d) => { try { return localStorage.getItem('flow.' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('flow.' + k, v); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// ground, slow colour, middle, fast colour
const LOOKS = { Reef: ['#071c22', '#0f8f8c', '#5fe3b0', '#fff2b0'], Ember: ['#220a10', '#b3202f', '#ff7a2f', '#ffe9a0'], Bloom: ['#1d0b2b', '#7a35d6', '#ff5fa8', '#ffe0ee'], Moon: ['#0b1230', '#3458c9', '#8fc1ff', '#ffffff'], Candy: ['#24103a', '#1fb6ff', '#ff4fa3', '#ffe14f'] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
let look = LOOKS[load('look')] ? load('look') : 'Reef', act = load('act', 'pull'), seed = Math.random() * 100;

if (!gl) { $('hint').textContent = 'This browser cannot draw it. It needs WebGL 2.'; return_(); }
function return_() { throw new Error('no WebGL 2'); }
const NOISE = `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
vec2 curl(vec2 p,float t){float e=.05;return vec2(noise(vec3(p.x,p.y+e,t))-noise(vec3(p.x,p.y-e,t)),noise(vec3(p.x-e,p.y,t))-noise(vec3(p.x+e,p.y,t)))/(2.*e);}`;
// Every grain moves on the graphics chip: position and speed go in, come out one step later.
const MOVE = `#version 300 es
precision highp float;layout(location=0) in vec4 s;out vec4 o;uniform float dt,t,seed,scale;uniform vec2 asp;uniform vec4 f[6];uniform vec2 fv[6];uniform int n;uniform float act;${NOISE}
float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=s.xy,v=s.zw;vec2 q=p*asp*scale;
 vec2 w=curl(q+seed,t*.06)*.34+curl(q*2.3-seed,t*.09+9.)*.10;
 float drag=1.9;
 for(int i=0;i<n;i++){vec2 d=(f[i].xy-p)*asp;float l=length(d)+.02;vec2 u=d/l;float g=f[i].z*exp(-l*l*2.6);
  if(act<.5)w+=u*g*1.5*smoothstep(.0,.22,l)+vec2(-u.y,u.x)*g*.45;else if(act<1.5)w-=u*g*2.2;else w+=vec2(-u.y,u.x)*g*1.9+u*g*.22;
  w+=fv[i]*exp(-l*l*14.)*.9;}
 v+=(w-v)*min(1.,dt*drag*(.7+.6*r(vec2(float(gl_VertexID),1.))));p+=v*dt/asp;
 float k=r(vec2(float(gl_VertexID),floor(t*.25+r(vec2(float(gl_VertexID),3.))*8.)));
 if(abs(p.x)>1.06||abs(p.y)>1.06||r(vec2(float(gl_VertexID)*.37,fract(t)*91.))<dt*.055){p=vec2(r(vec2(k,t)),r(vec2(t,k+.3)))*2.1-1.05;v=vec2(0);}
 o=vec4(p,v);gl_Position=vec4(0,0,0,1);}`;
const DOT = `#version 300 es
precision highp float;layout(location=0) in vec4 s;out float q;uniform float size;void main(){q=length(s.zw);gl_Position=vec4(s.xy,0,1);gl_PointSize=size*(.8+.7*fract(float(gl_VertexID)*.618));}`;
const DOTF = `#version 300 es
precision highp float;in float q;out vec4 c;uniform vec3 a,b,d;uniform float al;void main(){float r=length(gl_PointCoord-.5);float k=clamp(q*1.5,0.,1.);vec3 h=k<.45?mix(a,b,k/.45):mix(b,d,(k-.45)/.55);c=vec4(h*al*(.5+k)*smoothstep(.5,.15,r),1);}`;
const QUAD = `#version 300 es
out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0,1);}`;
const FADE = `#version 300 es
precision highp float;in vec2 u;out vec4 c;uniform sampler2D x;uniform float k;void main(){c=vec4(max(vec3(0),texture(x,u).rgb*k-.0025),1);}`;
const SHOW = `#version 300 es
precision highp float;in vec2 u;out vec4 c;uniform sampler2D x;uniform vec3 g;uniform vec2 px;void main(){vec3 s=texture(x,u).rgb*.5;for(int i=0;i<8;i++){float a=float(i)*.785;s+=texture(x,u+vec2(cos(a),sin(a))*px*1.6).rgb*.075;}float m=max(s.r,max(s.g,s.b))+1e-4;vec3 h=s/m*(1.-exp(-m*1.15));h=mix(h,vec3(1),smoothstep(1.6,7.,m)*.6);vec2 v=u-.5;vec3 o=g*(1.25-dot(v,v)*1.5);c=vec4(o+h*(1.-o),1);}`;
function prog(v, f, tf) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f || '#version 300 es\nprecision lowp float;out vec4 c;void main(){c=vec4(0);}']]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } if (tf) gl.transformFeedbackVaryings(p, ['o'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; }
const move = prog(MOVE, null, true), dot = prog(DOT, DOTF), fade = prog(QUAD, FADE), showP = prog(QUAD, SHOW);

const MAX = 200000; let N = Math.min(MAX, matchMedia('(pointer:coarse)').matches ? 90000 : 160000), W, H, tex = [], fbo = [], hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
const start = new Float32Array(MAX * 4); for (let i = 0; i < MAX; i++) { start[i * 4] = Math.random() * 2.1 - 1.05; start[i * 4 + 1] = Math.random() * 2.1 - 1.05; }
const buf = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY); return b; });
const vao = buf.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); return v; }), none = gl.createVertexArray(), xf = gl.createTransformFeedback(); gl.bindBuffer(gl.ARRAY_BUFFER, null);
function size() {
  const d = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(innerWidth * d); H = cv.height = Math.round(innerHeight * d); tex.forEach(t => gl.deleteTexture(t)); fbo.forEach(f => gl.deleteFramebuffer(f));
  const make = () => { tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); hdr ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }); fbo = tex.map(t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }); };
  make(); if (hdr && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { hdr = false; make(); }
}
/* ---------- fingers, and a wandering ghost while nobody touches ---------- */
const fingers = new Map(); let quietSince = 0, touched = false;
const at = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2];
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} const [x, y] = at(e); fingers.set(e.pointerId, { x, y, px: x, py: y, vx: 0, vy: 0, f: 0 }); if (!touched) { touched = true; $('hint').classList.add('gone'); } if (document.body.classList.contains('quiet')) { document.body.classList.remove('quiet'); } });
cv.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f) [f.x, f.y] = at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => fingers.delete(e.pointerId));

let a = 0, last = 0, t = 0, slow = 0, frames = 0;
function step(dt) {
  t += dt; const asp = [Math.max(1, W / H), Math.max(1, H / W)], F = new Float32Array(24), V = new Float32Array(12); let n = 0;
  for (const f of fingers.values()) { if (n === 6) break; f.f = Math.min(1, f.f + dt * 4); const vx = (f.x - f.px) / dt * asp[0], vy = (f.y - f.py) / dt * asp[1]; f.vx += (vx - f.vx) * .4; f.vy += (vy - f.vy) * .4; f.px = f.x; f.py = f.y; F.set([f.x, f.y, f.f, 0], n * 4); V.set([f.vx, f.vy], n * 2); n++; quietSince = t; }
  if (!n && t - quietSince > 5 && !calm || !touched) { const k = t * .35, g = Math.min(1, (t - quietSince) / 8 + (touched ? 0 : .6)); F.set([Math.sin(k * 1.3) * .62, Math.sin(k * 1.9 + 1) * .58, g * .75, 0], 0); n = 1; }
  gl.useProgram(move.p); const u = move.u; gl.uniform1f(u.dt, dt); gl.uniform1f(u.t, t); gl.uniform1f(u.seed, seed); gl.uniform1f(u.scale, 1.25); gl.uniform2fv(u.asp, asp); gl.uniform4fv(u.f, F); gl.uniform2fv(u.fv, V); gl.uniform1i(u.n, n); gl.uniform1f(u.act, { pull: 0, push: 1, swirl: 2 }[act] ?? 0);
  gl.bindVertexArray(vao[a]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, xf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buf[1 - a]); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, N); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  // old light fades, new grains are added on top
  gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - a]); gl.bindVertexArray(none); gl.useProgram(fade.p); gl.bindTexture(gl.TEXTURE_2D, tex[a]); gl.uniform1f(fade.u.k, Math.pow(.9, dt * 60)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  a = 1 - a; const c = LOOKS[look].map(rgb), d = Math.min(2, devicePixelRatio || 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dot.p); gl.uniform1f(dot.u.size, 1.7 * d); gl.uniform1f(dot.u.al, .19 * Math.sqrt(W * H / d / d / 900000) * 160000 / N * dt * 60 * (N < 60000 ? .7 : 1)); gl.uniform3fv(dot.u.a, c[1]); gl.uniform3fv(dot.u.b, c[2]); gl.uniform3fv(dot.u.d, c[3]); gl.bindVertexArray(vao[a]); gl.drawArrays(gl.POINTS, 0, N);
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(none); gl.useProgram(showP.p); gl.bindTexture(gl.TEXTURE_2D, tex[a]); gl.uniform3fv(showP.u.g, c[0]); gl.uniform2f(showP.u.px, 1 / W, 1 / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function frame(now) {
  const raw = now - last; last = now; step(Math.min(.033, Math.max(.004, raw / 1000)) * (calm ? .4 : 1));
  if (++frames > 60 && raw < 400) { slow = slow * .97 + (raw > 24 ? .03 : 0); if (slow > .6 && N > 25000) { N = N * .7 | 0; slow = 0; frames = 0; } } // fewer grains on slower devices
  requestAnimationFrame(frame);
}
function marks() { for (const b of $('act').children) b.setAttribute('aria-pressed', b.dataset.v === act); for (const b of $('look').children) b.setAttribute('aria-pressed', b.dataset.v === look); document.querySelector('meta[name=theme-color]').content = LOOKS[look][0]; }
$('look').innerHTML = Object.entries(LOOKS).map(([k, c]) => `<button type="button" data-v="${k}" aria-label="${k} colours" style="background-image:linear-gradient(135deg,${c[1]},${c[2]},${c[3]})"></button>`).join('');
$('act').onclick = e => { const v = e.target.dataset.v; if (v) { act = v; save('act', v); marks(); } }; $('look').onclick = e => { const v = e.target.dataset.v; if (v) { look = v; save('look', v); marks(); } };
$('shape').onclick = () => seed = Math.random() * 100; $('hide').onclick = () => { document.body.classList.add('quiet'); $('hide').blur(); };
addEventListener('keydown', e => { if (e.key === 'h') document.body.classList.toggle('quiet'); if (e.key === 'Escape') document.body.classList.remove('quiet'); }); document.addEventListener('focusin', e => { if (e.target.closest('footer,header')) document.body.classList.remove('quiet'); });
addEventListener('resize', size); size(); marks(); requestAnimationFrame(frame);
}
