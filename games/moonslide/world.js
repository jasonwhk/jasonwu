// Moonslide: builds a mountain from a road. Terrain, tarmac, rails, lamps, trees, sky and town. Lamp light is worked out once and stored in the vertices;
// headlights, brake lights and underglow are added per pixel by the shared light code below.
const World = (() => {
const T = THREE, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = Sim.clamp, HALF = Sim.HALF, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => hash(x * 1.31 + y * 57.77);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };

// uniforms shared by every material
const U = { uTime: { value: 0 }, uFogC: { value: V3() }, uFogD: { value: .004 }, uMoonD: { value: V3(.3, .5, -.8).normalize() }, uMoonC: { value: V3() }, uSky: { value: V3() }, uGnd: { value: V3() }, uTop: { value: V3() }, uHor: { value: V3() }, uWet: { value: 0 }, uSnow: { value: 0 }, uCityC: { value: V3() }, uCity: { value: 1 }, uExp: { value: 1 },
  uCarP: { value: [V3(0, -999), V3(0, -999)] }, uCarF: { value: [V3(0, 0, -1), V3(0, 0, -1)] }, uHead: { value: [1, 0] }, uBrake: { value: [0, 0] }, uGlow: { value: [V3(), V3()] }, uLampP: { value: Array.from({ length: 6 }, () => V3(0, -999)) }, uLampC: { value: V3(1, .7, .4) }, uPix: { value: 600 } };
const LIGHT = `
uniform float uTime,uFogD,uWet,uSnow,uExp; uniform vec3 uFogC,uMoonD,uMoonC,uSky,uGnd,uTop,uHor,uLampC; uniform vec3 uCarP[2],uCarF[2],uGlow[2],uLampP[6]; uniform float uHead[2],uBrake[2];
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float beam(vec3 p,int i){vec3 F=uCarF[i],d=p-uCarP[i]-F*1.9-vec3(0,.62,0);float r=length(d);d/=r;float f=dot(d,F),u=d.y-F.y+.035;return smoothstep(.62,.97,f)*exp(-u*u*(u>0.?60.:9.))*95./(r*r*.9+95.)*smoothstep(130.,50.,r)*uHead[i];}
vec3 lit(vec3 p,vec3 n,vec3 baked){
  vec3 L=mix(uGnd,uSky,n.y*.5+.5)+uMoonC*.30*max(dot(n,uMoonD),0.)+baked;
  for(int i=0;i<2;i++){ if(uCarP[i].y<-900.) continue; vec3 F=uCarF[i],d=p-uCarP[i]; if(dot(d,d)>17000.) continue;
    L+=vec3(1.,.95,.84)*beam(p,i)*(.75+.45*max(dot(n,normalize(uCarP[i]+vec3(0,.7,0)-p)),0.))*5.5;
    vec3 b=d+F*2.6-vec3(0,.5,0); L+=vec3(1.,.05,.03)*uBrake[i]*.55*smoothstep(.6,-1.2,dot(d,F)+1.6)/(1.+dot(b,b)*.22);
    vec2 q=abs(vec2(d.x*-F.z+d.z*F.x,d.x*F.x+d.z*F.z))-vec2(.72,1.75); float sd=length(max(q,0.))+min(max(q.x,q.y),0.), low=exp(-max(d.y-.1,0.)*1.6)*step(-1.5,d.y);
    L*=1.-.88*(1.-smoothstep(-.35,.42,sd))*step(d.y,.25)*low; L+=uGlow[i]*exp(-max(sd,0.)*1.15)*low*(.35+.65*smoothstep(-.5,.3,sd)); }
  return L; }
vec3 skyc(vec3 d){float h=clamp(d.y*1.7+.08,0.,1.);vec3 c=mix(uHor,uTop,pow(h,.5));float m=max(dot(d,uMoonD),0.);return c+uMoonC*(pow(m,24.)*.16+pow(m,3.)*.05);}
vec3 done(vec3 c,vec3 p){vec3 d=p-cameraPosition;float r=length(d);vec3 f=uFogC*(1.+.8*pow(max(dot(d/r,uMoonD),0.),4.));c=mix(f,c,exp(-pow(r*uFogD,1.25)));c*=uExp;c=c*(1.+c*.12)/(1.+c*.85);return pow(max(c,0.),vec3(.4545));}`;
const STEP = 'float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n'; // like smoothstep, but the edges may run either way
const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: STEP + vs.replaceAll('smoothstep(', 'sst('), fragmentShader: STEP + fs.replaceAll('smoothstep(', 'sst('), ...Object.fromEntries(Object.entries(o).filter(e => e[0] !== 'uniforms')) });

const SOLID_V = `attribute vec3 col,lit0;varying vec3 vC,vL,vN,vP;varying vec2 vU;void main(){vC=col;vL=lit0;vN=normal;vP=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const VARY = `varying vec3 vC,vL,vN,vP;varying vec2 vU;`;
const M = {};
function materials(tex) {
  M.solid = mat(SOLID_V, LIGHT + VARY + `void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float g=ns(vP.xz*1.7+vP.y*2.1)*.6+ns(vP.zx*.35+vP.y)*.6;vec3 c=vC*(.55+.75*g);gl_FragColor=vec4(done(c*lit(vP,n,vL),vP),1.);}`, { side: T.DoubleSide });
  M.road = mat(SOLID_V, LIGHT + VARY + `
void main(){ vec3 n=vec3(0,1,0); float x=vU.x,s=vU.y,fw=fwidth(x)+.004,far=smoothstep(.6,.02,fwidth(s)*.35);
  float g=ns(vec2(x,s)*9.)*.5+hs(floor(vec2(x,s)*34.))*.5, big=ns(vec2(x*.35,s*.06)+3.), wear=exp(-pow(abs(abs(x)-3.1)-.75,2.)*3.);
  vec3 c=vec3(.062,.064,.072)*(.72+.5*mix(.5,g,far)+.35*big-.18*wear);
  float seam=smoothstep(.05,.0,abs(fract(s/38.)-.5)*38.-.03)*far; c*=1.-.4*seam;
  float worn=.62+.38*smoothstep(.25,.6,ns(vec2(x*3.,s*1.4)));
  float e=1.-smoothstep(.07,.07+fw,abs(abs(x)-5.75)), d=(1.-smoothstep(.065,.065+fw,abs(x)))*smoothstep(.0,.06,abs(fract(s/9.)-.5)-.24);
  c=mix(c,vec3(.62,.62,.58),max(e,d)*worn*.9);
  float w=uWet*(.35+.65*smoothstep(.35,.7,ns(vec2(x*.5,s*.13)+9.)+uWet*.35));
  if(uSnow>.5){ float k=smoothstep(2.6,5.2,abs(x)+2.*ns(vec2(x*.8,s*.25))-.8); k=max(k,.75*smoothstep(1.5,.5,abs(x)+.9*ns(vec2(x,s*.2)))); k=max(k,.34*ns(vec2(x*2.5,s*.12))); c=mix(c,vec3(.55,.60,.68)*(.8+.3*g),k); w*=1.-k; }
  c*=1.-.35*w;
  vec3 col=c*lit(vP,n,vL);
  // light lying on the damp road: each lamp drawn out into a streak towards the eye
  vec3 v=normalize(vP-cameraPosition); float rip=(ns(vec2(x*2.2,s*1.1)+uTime*.0)-.5)*.05+(uWet>.9?(ns(vP.xz*7.+uTime*5.)-.5)*.05:0.);
  vec3 r=vec3(v.x+rip,-v.y,v.z+rip); float fr=.06+.94*pow(1.-max(-v.y,0.),5.);
  col+=skyc(normalize(r))*fr*w*.55;
  for(int i=0;i<6;i++){ vec3 q=uLampP[i]-vP; float l=length(q); q/=l; float side=(q.x*r.z-q.z*r.x)/max(length(r.xz),.05), up=q.y-r.y; col+=uLampC*exp(-side*side*(700.-430.*w)-up*up*(26.-18.*w))*(.025+w*1.1)*smoothstep(90.,30.,l)*smoothstep(-.2,.4,dot(normalize(q.xz),normalize(v.xz+1e-4))); }
  gl_FragColor=vec4(done(col,vP),1.); }`);
  M.sign = mat(SOLID_V, LIGHT + VARY + `uniform sampler2D map;void main(){vec4 t=texture2D(map,vU);if(t.a<.5)discard;float b=beam(vP,0)+beam(vP,1)*.6;vec3 c=t.rgb*(lit(vP,normalize(vN),vL)*.7+vec3(1.,.97,.9)*b*2.2+vC);gl_FragColor=vec4(done(c,vP),1.);}`, { uniforms: { map: { value: tex.signs } }, side: T.DoubleSide });
  M.tree = mat(`attribute vec4 iPos,iLit,iCell;varying vec3 vL,vN,vP;varying vec2 vU;varying float vT;uniform float uTime;
void main(){float a=iLit.w,c=cos(a),s=sin(a);vec3 p=position*vec3(iPos.w*iCell.z,iPos.w,iPos.w*iCell.z);p.xz=mat2(c,s,-s,c)*p.xz;p.x+=sin(uTime*1.3+iPos.x)*position.y*position.y*.12*step(iCell.w,.5);vP=p+iPos.xyz;vec3 o=vec3(normal.x*c-normal.z*s,0.,normal.x*s+normal.z*c);vN=normalize(vec3(p.x,iPos.w*.22,p.z)+o*.2);vL=iLit.rgb*(.62-position.y*.42);vT=.7+.6*fract(iPos.x*7.7);vU=vec2(uv.x*.125+iCell.x*.125,uv.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    LIGHT + `uniform sampler2D map;varying vec3 vL,vN,vP;varying vec2 vU;varying float vT;void main(){vec4 t=texture2D(map,vU);if(t.a<.42)discard;gl_FragColor=vec4(done(t.rgb*vT*lit(vP,normalize(vN),vL),vP),1.);}`, { uniforms: { map: { value: tex.trees } }, side: T.DoubleSide });
  M.glow = mat(`attribute vec3 col;attribute vec3 par;varying vec3 vC;varying float vK;uniform float uPix;` + LIGHT + `void main(){vec4 m=viewMatrix*vec4(position,1.);float z=-m.z,k=1.;if(par.y>.5&&par.y<1.5)k=min((beam(position,0)*6.+beam(position,1)*3.),2.2);else if(par.y>1.5&&par.y<2.5)k=pow(max(sin(uTime*(1.1+par.z)+par.z*40.),0.),60.)*3.;else if(par.y>2.5)k=.65+.35*sin(uTime*5.+par.z*9.);
vC=col*k*exp(-z*uFogD*.75);float s=par.x*uPix/max(z,.1);vK=clamp(s/3.,0.,1.);gl_PointSize=clamp(s,2.,190.);gl_Position=k<.02?vec4(2.,2.,2.,1.):projectionMatrix*m;}`,
    `varying vec3 vC;varying float vK;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float g=pow(1.-r,3.)*.55+smoothstep(.17,.07,r)*1.6;gl_FragColor=vec4(vC*mix(1.-r,g,vK),1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  M.city = mat(`attribute vec3 col;attribute float ph;varying vec3 vC;uniform float uTime,uPix;void main(){vec4 m=viewMatrix*vec4(position,1.);vC=col*(.75+.25*sin(uTime*(1.+ph*2.)+ph*50.));gl_PointSize=clamp(4.6*uPix/-m.z*(1.+ph),2.,8.);gl_Position=projectionMatrix*m;}`, `varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vC*smoothstep(1.,.1,r),1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  M.sky = mat(`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, LIGHT + `uniform vec3 uCityC;uniform float uCity;varying vec3 vD;
float ridge(float a,float s,float o){return ns(vec2(a*s+o,o))*.6+ns(vec2(a*s*2.7+o,o+4.))*.28+ns(vec2(a*s*7.+o,o+8.))*.12;}
void main(){vec3 d=normalize(vD);vec3 c=skyc(d);float az=atan(d.x,-d.z);
  vec2 g=vec2(az*90.,d.y*110.);vec2 i=floor(g);float h=hs(i);vec2 f=fract(g)-.5-(vec2(hs(i+3.),hs(i+7.))-.5)*.7;float clr=1.-uWet*.9;
  c+=vec3(.85,.9,1.)*smoothstep(.09,.0,length(f))*step(.86,h)*(.3+3.*pow(hs(i+11.),5.))*(.7+.3*sin(uTime*2.+h*90.))*smoothstep(.03,.3,d.y)*clr;
  float cl=ns(vec2(az*3.+uTime*.004,d.y*13.))*.6+ns(vec2(az*8.+uTime*.007,d.y*30.))*.4;float mo=max(dot(d,uMoonD),0.);
  float ang=acos(min(mo,1.));float disc=smoothstep(.047,.0445,ang);vec3 mc=vec3(1.,.96,.86)*(1.45-.35*ns(d.xy*70.)-.25*ns(d.xy*34.+5.));c=mix(c,mc,disc*(clr*.75+.25));c+=uMoonC*exp(-ang*13.)*1.3;
  c=mix(c,uHor*.8+uMoonC*exp(-ang*3.5)*.55,smoothstep(.52,.85,cl+uWet*.25)*smoothstep(.0,.12,d.y)*.7);
  float town=exp(-pow(az*.95,2.))*uCity;c+=uCityC*town*exp(-max(d.y+.01,0.)*11.)*.30;
  float a2=az+10.;float r1=.035+.085*ridge(a2,2.3,3.),r2=.0+.075*ridge(a2,3.7,9.);
  c=mix(c,mix(uHor*.42+uTop*.3,uTop*.7,.35)+uCityC*town*.03,smoothstep(.003,-.003,d.y-r1));c=mix(c,uHor*.2+uTop*.42,smoothstep(.003,-.003,d.y-r2));c=mix(c,uFogC,smoothstep(.01,-.10,d.y)*.8);
  c*=uExp;c=c*(1.+c*.12)/(1.+c*.85);gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}`, { side: T.BackSide, depthWrite: false });
  M.water = mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, LIGHT + `varying vec3 vP;void main(){vec3 v=normalize(vP-cameraPosition);float r=length(vP-cameraPosition);vec2 w=vec2(ns(vP.xz*.35+uTime*.5)-.5,ns(vP.zx*.3-uTime*.4)-.5)*.10+vec2(ns(vP.xz*1.7-uTime)-.5,ns(vP.zx*1.9+uTime)-.5)*.07*smoothstep(400.,40.,r);vec3 q=normalize(vec3(v.x+w.x,-v.y+.03,v.z+w.y));float f=.08+.92*pow(1.-abs(v.y),4.);vec3 c=mix(vec3(.004,.012,.016),skyc(q),f);c+=uMoonC*4.*pow(max(dot(q,uMoonD),0.),180.);gl_FragColor=vec4(done(c,cameraPosition+v*min(r,300.)),1.);}`);
  M.rain = mat(`attribute float e;uniform vec3 uVel;varying float vA;uniform float uTime;void main(){vec3 b=vec3(26.,16.,26.);vec3 p=position*b;vec3 v=vec3(-1.5,-17.,1.);p+=v*uTime;p=mod(p-cameraPosition,b)-b*.5;p+=(v-uVel)*e*.022;vA=(1.-e)*.5;gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}`, `uniform vec3 uLampC;varying float vA;void main(){gl_FragColor=vec4((uLampC*.4+vec3(.4,.45,.55))*vA*.55,1.);}`, { uniforms: { uVel: { value: V3() } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  M.flake = mat(`uniform float uTime,uPix;varying float vA;void main(){vec3 b=vec3(30.,16.,30.);vec3 p=position*b;p+=vec3(sin(uTime*.7+position.x*40.)*.8+uTime*.8,-1.9*uTime,cos(uTime*.6+position.z*40.)*.8);p=mod(p-cameraPosition,b)-b*.5;vec4 m=viewMatrix*vec4(p+cameraPosition,1.);vA=smoothstep(15.,4.,-m.z);gl_PointSize=clamp(.05*uPix/max(-m.z,.3),1.5,14.);gl_Position=projectionMatrix*m;}`, `varying float vA;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vec3(.8,.88,1.)*vA*.75*smoothstep(1.,.2,r),1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
}

// pictures drawn once: trees and people, signs
function textures() {
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, tx = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
  const [tc, g] = cv(2048, 512); let r = 1; const rnd = () => hash(r++), W = 256;
  const cedar = (o, col, wide, snow, gaps) => { g.save(); g.beginPath(); g.rect(o, 0, W, 512); g.clip(); g.fillStyle = '#1d130d'; g.fillRect(o + 122, 60, 12, 452);
    for (let y = 14; y < 480; y += 3.4) { const t = (y - 10) / 470, half = (6 + wide * Math.pow(t, .82)) * (.74 + .4 * rnd()); if (gaps && rnd() < gaps) continue;
      for (const s of [-1, 1]) for (let q = 0; q < 8; q++) { const l = half * (.35 + .65 * rnd()), sh = .32 + rnd() ** 1.6 * 1.15 - .22 * (1 - l / half); g.strokeStyle = snow && rnd() < .5 ? `rgb(${190 * sh | 0},${205 * sh | 0},${225 * sh | 0})` : `rgb(${col[0] * sh | 0},${col[1] * sh | 0},${col[2] * sh | 0})`; g.lineWidth = 1.2 + rnd() * 2.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(o + 128, y - 6); g.quadraticCurveTo(o + 128 + s * l * .6, y - 5 + rnd() * 5, o + 128 + s * l, y + 7 + l * .16 + rnd() * 9); g.stroke(); } } g.restore(); };
  cedar(0, [62, 92, 58], 92); cedar(W, [48, 86, 66], 66); cedar(W * 2, [74, 88, 52], 108, 0, .22); cedar(W * 3, [52, 78, 68], 104, 1);
  // a broad crown
  g.strokeStyle = '#2a1c12'; g.lineWidth = 15; g.beginPath(); g.moveTo(W * 4 + 128, 512); g.lineTo(W * 4 + 124, 300); g.stroke(); for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()), x = W * 4 + 128 + Math.cos(a) * d * 104, y = 200 + Math.sin(a) * d * 165, s = .5 + rnd() * .6 + (200 - y) * .001; g.fillStyle = `rgb(${96 * s | 0},${92 * s | 0},${46 * s | 0})`; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 9, 4 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); }
  // grass and ferns, along the ground
  for (let i = 0; i < 260; i++) { const x = W * 5 + 20 + rnd() * 216, h = 120 + rnd() * 330 * (1 - Math.abs(x - W * 5 - 128) / 150), s = .5 + rnd() * .7; g.strokeStyle = `rgb(${92 * s | 0},${104 * s | 0},${54 * s | 0})`; g.lineWidth = 3 + rnd() * 5; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x, 512 - h * .7, x + (rnd() - .5) * 110, 512 - h); g.stroke(); }
  // people watching from behind the rail, some holding a phone up
  const coats = ['#7a3030', '#30507a', '#7c7466', '#3b3b44', '#6a7c3c', '#8c5a2c', '#584078', '#a09a90'];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const x = W * (6 + k) + 34 + i * 62, y = 250 + rnd() * 40, up = rnd() < .5, c = coats[(k * 4 + i) % 8]; g.fillStyle = '#23222b'; g.fillRect(x - 13, y + 130, 11, 140); g.fillRect(x + 2, y + 130, 11, 140); g.fillStyle = c; g.beginPath(); g.roundRect(x - 20, y + 36, 40, 112, 14); g.fill(); g.strokeStyle = c; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 15, y + 50); up ? g.lineTo(x - 24, y - 4) : g.lineTo(x - 21, y + 116); g.moveTo(x + 15, y + 50); up && k ? g.lineTo(x + 24, y - 8) : g.lineTo(x + 20, y + 112); g.stroke(); g.fillStyle = ['#c99b7c', '#8a5f46', '#e0b797', '#6d4836'][(i + k) % 4]; g.beginPath(); g.arc(x, y + 14, 14, 0, 7); g.fill(); g.fillStyle = i % 2 ? '#1b1512' : c; g.beginPath(); g.arc(x, y + 10, 15, 3.1, 6.3); g.fill(); }
  const trees = tx(tc); trees.wrapS = T.ClampToEdgeWrapping;
  const [sc, s] = cv(1024, 512), chev = (x, dir) => { s.fillStyle = '#f4f2ee'; s.fillRect(x, 0, 256, 256); s.fillStyle = '#d5122a'; for (let q = -1; q < 3; q++) { const a = x + q * 128 + 20, z = v => dir > 0 ? v : 2 * x + 256 - v; s.beginPath(); [[a, 0], [a + 62, 0], [a + 126, 128], [a + 62, 256], [a, 256], [a + 64, 128]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](clamp(z(p[0]), x, x + 256), p[1])); s.fill(); } };
  chev(0, 1); chev(256, -1); s.fillStyle = '#1550b8'; s.fillRect(0, 256, 1024, 256); s.strokeStyle = '#fff'; s.lineWidth = 10; s.strokeRect(14, 270, 996, 228); s.fillStyle = '#fff'; s.textAlign = 'center'; s.textBaseline = 'middle';
  const signs = tx(sc); const board = (name, sub) => { s.fillStyle = '#1550b8'; s.fillRect(24, 280, 976, 208); s.fillStyle = '#fff'; s.font = 'italic 900 112px Overpass, sans-serif'; s.fillText(name, 512, 368, 930); s.font = '700 50px Overpass, sans-serif'; s.fillText(sub, 512, 452, 900);
    s.fillStyle = '#fff'; s.fillRect(512, 0, 256, 256); s.fillStyle = '#111'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) s.fillRect(512 + i * 32, j * 32, 32, 32);
    s.fillStyle = '#e9f2ff'; s.fillRect(768, 0, 256, 256); s.fillStyle = '#c8102e'; s.fillRect(778, 10, 236, 50); s.fillStyle = '#fff'; s.font = 'italic 900 40px Overpass, sans-serif'; s.fillText('HOT TEA', 896, 37); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { s.fillStyle = ['#d8452e', '#2a7d4f', '#e8b23a', '#2456a8', '#7a4a2a'][(i * 2 + j) % 5]; s.fillRect(788 + i * 38, 72 + j * 60, 26, 42); }
    signs.needsUpdate = true; };
  return { trees, signs, board };
}
let tex = null;

// growing vertex lists
class Bag { constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.u = []; this.i = []; }
  v(p, n, c, l, u = [0, 0]) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.l.push(l[0], l[1], l[2]); this.u.push(u[0], u[1]); return this.p.length / 3 - 1; }
  geo(flatNormals) { const g = new T.BufferGeometry(), f = (a, k) => new T.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('col', f(this.c, 3)); g.setAttribute('lit0', f(this.l, 3)); g.setAttribute('uv', f(this.u, 2)); g.setIndex(this.i); if (flatNormals) g.computeVertexNormals(); return g; } }

function build(R, gfx) {
  const D = R.def, group = new T.Group(), n = R.n, cosh = R.h.map(Math.cos), sinh = R.h.map(Math.sin); if (!tex) { tex = textures(); materials(tex); } tex.board(D.name, 'Downhill, ' + (R.len / 1000).toFixed(1) + ' km');
  const at = (i, lat, y = 0) => [R.x[i] + cosh[i] * lat, R.y[i] + y, R.z[i] + sinh[i] * lat];
  // --- the shape of the mountain
  const ex = R.x[n - 1] - R.x[0], ez = R.z[n - 1] - R.z[0], el = Math.hypot(ex, ez), ax = ex / el, az = ez / el, drop = R.y[n - 1];
  const base = (x, z) => { const px = x - R.x[0], pz = z - R.z[0], a = px * ax + pz * az, b = px * -az + pz * ax, t = a / el; return (t < 1 ? drop * t : drop - (1 - Math.exp(-(a - el) / 160)) * 60) + D.tilt * b * (1 - .3 * Math.min(1, Math.abs(b) / 500)) + 13 * Math.sin(b * .016 + a * .006 + D.seed) + 9 * Math.sin(a * .019 + D.seed * 2); };
  const knots = []; for (let i = 0; i < n; i += 5) knots.push([R.x[i], R.z[i], R.y[i] - base(R.x[i], R.z[i]), i]);
  function ground(x, z) { let sw = 1 / 130 ** 4, sr = 0, bd = 1e12, bi = 0; for (const k of knots) { const d = (k[0] - x) ** 2 + (k[1] - z) ** 2; if (d < bd) { bd = d; bi = k[3]; } const w = 1 / (d + 20) ** 2; sw += w; sr += w * k[2]; }
    let near = bd, ni = bi; if (bd < 90 * 90) for (let j = Math.max(0, bi - 5); j <= Math.min(n - 1, bi + 5); j++) { const d = (R.x[j] - x) ** 2 + (R.z[j] - z) ** 2; if (d < near) { near = d; ni = j; } }
    const d = Math.sqrt(near), far = smooth(12, 60, d); let y = base(x, z) + sr / sw + (noise(x * .035 + 9, z * .035) - .5) * 24 * far + (noise(x * .13, z * .13 + 5) - .5) * 5 * smooth(11, 26, d); const m = smooth(10.4, 21, d); y = (R.y[ni] - .8) * (1 - m) + y * m; return [y, d, ni]; }
  // --- lamps
  const lamps = [], inGal = m => (D.gallery || []).some(g => m > g[0] && m < g[1]);
  const sideUp = []; for (let i = 0; i < n; i++) sideUp.push([-1, 1].map(s => { if (i % 6) return 0; const p = at(i, s * 23); return ground(p[0], p[2])[0] - R.y[i] > 1; })); for (let i = 0; i < n; i++) sideUp[i] = sideUp[i - i % 6];
  let run = [0, 0]; for (const s of [0, 1]) for (let i = 0; i < n; i++) { if (i && sideUp[i][s] === sideUp[i - 1][s]) { run[s]++; continue; } if (i && run[s] < 14) for (let j = i - run[s] - 1; j < i; j++) if (j >= 0) sideUp[j] = [...sideUp[j]], sideUp[j][s] = sideUp[i][s]; run[s] = 0; }
  const step = Math.round(D.lamp / 2); for (let i = 8, k = 0; i < n; i += step, k++) { if (inGal(i * 2)) continue; if (hash(k * 3.7 + D.seed) < .1) continue; const s = Math.abs(R.k[i]) > .012 ? -Math.sign(R.k[i]) : k % 2 ? 1 : -1; lamps.push({ i, s, p: at(i, s * 4.9, 6.6), e: 1 }); }
  for (const g of D.gallery || []) for (let m = g[0] + 6; m < g[1]; m += 13) lamps.push({ i: m / 2 | 0, s: 0, p: at(m / 2 | 0, 0, 5), e: .55, gal: 1 });
  const cells = new Map(), ck = (x, z) => Math.floor(x / 32) + ',' + Math.floor(z / 32); for (const l of lamps) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = ck(l.p[0] + a * 32, l.p[2] + b * 32); cells.has(k) || cells.set(k, []); cells.get(k).push(l); }
  const lc = D.lampCol, bake = (p, N) => { let s = 0; for (const l of cells.get(ck(p[0], p[2])) || []) { const dx = l.p[0] - p[0], dy = l.p[1] - p[1], dz = l.p[2] - p[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > 1000 || dy < -1) continue; const d = Math.sqrt(d2), c = N ? Math.max(0, (dx * N[0] + dy * N[1] + dz * N[2]) / d) : .6; s += l.e * 88 * (c * .85 + .15) / (d2 + 14) * (1 - d2 / 1000); } return [lc[0] * s, lc[1] * s, lc[2] * s]; };
  // --- tarmac and roadside, in lengths of 60 samples
  const con = D.snow ? [.52, .55, .62] : [.30, .30, .29], bank = D.snow ? [.62, .68, .78] : [D.ground[0] * 1.5, D.ground[1] * 1.35, D.ground[2] * 1.2], steel = [.62, .64, .66], glows = { p: [], c: [], q: [] }, glow = (p, c, s, k = 0, ph = 0) => { glows.p.push(...p); glows.c.push(...c); glows.q.push(s, k, ph); };
  const add = (bag, m, calc) => { const q = new T.Mesh(bag.geo(calc), m); q.matrixAutoUpdate = false; group.add(q); return q; };
  const box = (b, i, lat, y0, y1, wl, wa, c, l) => { const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]], f = [sinh[i], -cosh[i]], r = [cosh[i], sinh[i]], P = (q, y) => [R.x[i] + r[0] * (lat + q[0] * wl) + f[0] * q[1] * wa, R.y[i] + y, R.z[i] + r[1] * (lat + q[0] * wl) + f[1] * q[1] * wa];
    for (let k = 0; k < 4; k++) { const a = o[k], e = o[(k + 1) % 4], N0 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], N = [r[0] * N0[0] + f[0] * N0[1], 0, r[1] * N0[0] + f[1] * N0[1]], pts = [P(a, y0), P(e, y0), P(e, y1), P(a, y1)], id = pts.map(p => b.v(p, N, c, l || bake(p, N))); b.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); } const t = o.map(q => P(q, y1)), id = t.map(p => b.v(p, [0, 1, 0], c, l || bake(p, [0, 1, 0]))); b.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); };
  for (let a = 0; a < n - 1; a += 60) {
    const b = Math.min(n - 1, a + 60), road = new Bag(), side = new Bag(), hard = new Bag(), nx = 11;
    for (let i = a; i <= b; i++) for (let j = 0; j < nx; j++) { const lat = (j / (nx - 1) * 2 - 1) * (HALF + .3), p = at(i, lat), v = road.v(p, [0, 1, 0], [0, 0, 0], bake(p, [0, 1, 0]), [lat, i * 2]); if (i < b && j < nx - 1) road.i.push(v, v + 1, v + nx, v + 1, v + nx + 1, v + nx); }
    const rm = add(road, M.road);
    for (const s of [0, 1]) { const sg = s ? 1 : -1, row = []; let prev = null;
      for (let i = a; i <= b; i++) { const up = sideUp[i][s], w = clamp((() => { let c = 0; for (let j = -4; j <= 4; j++) c += sideUp[clamp(i + j, 0, n - 1)][s] ? 1 : 0; return c / 9; })(), 0, 1), out = at(i, sg * 12.8), oy = ground(out[0], out[2])[0] - R.y[i] + .12, th = 1.25 * w, face = [-sg * cosh[i], 0, -sg * sinh[i]], top = [0, 1, 0];
        const pf = [[HALF + .1, 0, top, con], [HALF + .45, .02, top, con], [HALF + .5, .02, face, con], [HALF + .6, th + .03, face, con], [HALF + .6, th + .03, top, con], [HALF + .95, th + .02, top, con], [HALF + 1, th - .02, [face[0] * .5, .86, face[2] * .5], bank], [HALF + 3.4, th * .8 + (oy) * .35 + (hash(i * 3 + s) - .3) * .5 * w, [face[0] * .4 * w, .9, face[2] * .4 * w], bank], [12.8, oy, [face[0] * .4 * w, .9, face[2] * .4 * w], bank]];
        row.push(pf.map(q => { const p = at(i, sg * q[0], q[1]); return side.v(p, q[2], q[3], bake(p, q[2]), [q[0], i * 2]); }));
        if (w < .5) { const R0 = [.42, .55, .62, .7, .85].map((y, k) => { const p = at(i, sg * (HALF + .28 + [0, .07, .02, .07, 0][k]), y), N = [face[0], [.4, -.4, 0, .4, .5][k], face[2]]; return hard.v(p, N, steel, bake(p, N)); }); if (prev) for (let k = 0; k < 4; k++) hard.i.push(prev[k], prev[k + 1], R0[k], prev[k + 1], R0[k + 1], R0[k]); prev = R0; if (i % 2 === 0 && i < b) box(hard, i, sg * (HALF + .45), -.4, .8, .05, .06, [.4, .4, .4]); if (i % 5 === 0 && i < b) glow(at(i, sg * (HALF + .24), .95), i % 10 ? [1, .35, .1] : [1, 1, .95], .34, 1); } else { prev = null; if (i % 6 === 0 && i < b) glow(at(i, sg * (HALF + .5), .9), [1, .4, .1], .3, 1); } }
      for (let i = 0; i < row.length - 1; i++) for (const k of [0, 2, 4, 6, 7]) side.i.push(row[i][k], row[i][k + 1], row[i + 1][k], row[i][k + 1], row[i + 1][k + 1], row[i + 1][k]); }
    for (const l of lamps) if (l.i >= a && l.i < b) { if (l.gal) { box(hard, l.i, 0, 5, 5.12, .5, .12, [3, 3, 3], lc); glow(at(l.i, 0, 4.95), lc.map(v => v * .8), 1.6); continue; } const dim = [.10, .10, .11]; box(hard, l.i, l.s * (HALF + .75), -1, 7, .075, .075, dim); for (let q = 0; q < 4; q++) box(hard, l.i, l.s * (HALF + .5 - q * .42), 6.9 + q * .02, 6.98 + q * .02, .22, .05, dim); box(hard, l.i, l.s * 4.9, 6.78, 6.92, .42, .13, [2.5, 2.5, 2.5], lc); glow(at(l.i, l.s * 4.9, 6.68), lc.map(v => v * 1.3), 7); }
    for (const g of D.gallery || []) { const s0 = Math.max(a, g[0] / 2), s1 = Math.min(b, g[1] / 2); if (s0 >= s1) continue; let pr = null; for (let i = s0; i <= s1; i++) { const N = [0, -1, 0], q = [[-8.2, 5.2, N], [8.2, 5.2, N], [8.2, 5.2, [cosh[i], 0, sinh[i]]], [8.2, 6, [cosh[i], 0, sinh[i]]], [8.2, 6, [0, 1, 0]], [-8.2, 6, [0, 1, 0]], [-8.2, 6, [-cosh[i], 0, -sinh[i]]], [-8.2, 5.2, [-cosh[i], 0, -sinh[i]]]].map(k => { const p = at(i, k[0], k[1]); return hard.v(p, k[2], con, k[1] < 5.5 ? bake(p, k[2]).map(v => v + .02) : [0, 0, 0]); }); if (pr) for (const k of [0, 2, 4, 6]) hard.i.push(pr[k], pr[k + 1], q[k], pr[k + 1], q[k + 1], q[k]); pr = q; if (i % 3 === 0) for (const s of [0, 1]) box(hard, i, (s ? 1 : -1) * 7.8, -1, 5.2, .28, sideUp[i][s] ? 3.1 : .28, con); } }
    add(side, M.solid); add(hard, M.solid);
  }
  // --- terrain: a fine mesh beside the road and a coarse one beyond
  const rough = (x, z, y, slope) => { const g = D.ground, r = noise(x * .09, z * .09), rock = smooth(.55, .95, slope + r * .2); return D.snow ? [g[0] * (1 - rock * .7), g[1] * (1 - rock * .7), g[2] * (1 - rock * .68)] : [g[0] * (.7 + r * .6) * (1 - rock) + .10 * rock, g[1] * (.7 + r * .6) * (1 - rock) + .095 * rock, g[2] * (.8 + r * .4) * (1 - rock) + .09 * rock]; };
  const mesh = (cell, block, want, sink) => { const hs = new Map(), hy = (i, j) => { const k = i * 8192 + j; let v = hs.get(k); if (!v) { const x = i * cell, z = j * cell, g = ground(x, z); v = [g[0] - (sink && g[1] < 44 ? 9 : 0), g[1]]; hs.set(k, v); } return v; };
    for (const [bi, bj] of want) { const bag = new Bag(), id = new Map(); const vert = (i, j) => { const k = i * 8192 + j; if (id.has(k)) return id.get(k); const x = i * cell, z = j * cell, y = hy(i, j)[0], dx = hy(i + 1, j)[0] - hy(i - 1, j)[0], dz = hy(i, j + 1)[0] - hy(i, j - 1)[0], q = Math.hypot(dx, 2 * cell, dz), N = [-dx / q, 2 * cell / q, -dz / q], p = [x, y, z], v = bag.v(p, N, rough(x, z, y, 1 - N[1] + .3 * (1 - N[1])), bake(p, N)); id.set(k, v); return v; };
      for (let i = 0; i < block; i++) for (let j = 0; j < block; j++) { const x = bi * block + i, z = bj * block + j; if (sink ? hy(x, z)[1] < 30 && hy(x + 1, z + 1)[1] < 30 : hy(x, z)[1] > 62) continue; const A = vert(x, z), B = vert(x + 1, z), C = vert(x, z + 1), E = vert(x + 1, z + 1); bag.i.push(A, C, B, B, C, E); } if (bag.i.length) add(bag, M.solid); } };
  const fine = new Map(), F = 3.4, FB = 20, fs = F * FB; for (let i = 0; i < n; i += 4) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = [Math.floor((R.x[i] + a * 62) / fs), Math.floor((R.z[i] + b * 62) / fs)]; fine.set(q.join(), q); } mesh(F, FB, fine.values(), 0);
  const x0 = Math.min(...R.x) - 300, x1 = Math.max(...R.x) + 300, z0 = Math.min(...R.z) - 300, z1 = Math.max(...R.z) + 300, C = 17, CB = 14, cs = C * CB, rough2 = []; for (let i = Math.floor(x0 / cs); i <= x1 / cs; i++) for (let j = Math.floor(z0 / cs); j <= z1 / cs; j++) rough2.push([i, j]); mesh(C, CB, rough2, 1);
  // --- trees, grass, people
  const quads = []; { const p = [], u = [], N = [], id = []; for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, c = Math.cos(a) * .5, s = Math.sin(a) * .5, o = p.length / 3; p.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); u.push(.01, 0, .99, 0, .99, 1, .01, 1); for (let q = 0; q < 4; q++) N.push(-s * 2, 0, c * 2); id.push(o, o + 1, o + 2, o, o + 2, o + 3); } quads.push(p, u, N, id); }
  const flat = [quads[0].slice(0, 12), quads[1].slice(0, 8), quads[2].slice(0, 12), quads[3].slice(0, 6)], bins = new Map(), plant = (x, y, z, s, cell, wide, still, rot) => { const k = Math.floor(x / 90) + ',' + Math.floor(z / 90) + (still ? 'p' : ''); bins.has(k) || bins.set(k, { still, a: [] }); const l = bake([x, y + s * .35, z]); bins.get(k).a.push([x, y, z, s, l[0], l[1], l[2], rot ?? hash(x * 3 + z) * 6.28, cell, 0, wide, still ? 1 : 0]); };
  let r = D.seed * 1000; const rnd = () => hash(r++), dens = D.trees * (gfx ? 1 : .55);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { if (rnd() > dens * .62) continue; const lat = s * (11 + rnd() ** 1.5 * 62), p = at(i, lat); p[0] += rnd() * 3; const g = ground(p[0], p[2]); if (g[1] < 10.5 || Math.abs(g[2] - i) > 12 || (D.lake && g[0] < drop - 13)) continue; const broad = rnd() < (D.tree === 2 ? .6 : .16), low = g[0] < R.y[i] - .5, tall = broad ? 6 + rnd() * 4 : 9 + rnd() * 9; if (low && g[0] + tall > R.y[i] + 1.5 && rnd() < .93) continue; plant(p[0], g[0] - .5, p[2], tall, broad && !D.snow ? 4 : D.tree, broad ? .8 : .52); }
  if (!D.snow) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (rnd() > .5) continue; const p = at(i, s * (HALF + 1.9 + rnd() * 3.5)), up = sideUp[i][s > 0 ? 1 : 0]; const g = ground(p[0], p[2])[0]; plant(p[0], up ? R.y[i] + .8 : Math.max(g, R.y[i] - .5), p[2], .8 + rnd() * .9, 5, 1.6); }
  const sharp = R.corners.filter(c => c.turn > 1.9), sign = new Bag(), panel = (i, lat, y, w, h, uv, face, e = 0, off = 0) => { const f = [sinh[i], -cosh[i]], c = [cosh[i], sinh[i]], a = face, X = c[0] * Math.cos(a) + f[0] * Math.sin(a), Z = c[1] * Math.cos(a) + f[1] * Math.sin(a), o = [R.x[i] + c[0] * lat + f[0] * off, R.y[i] + y, R.z[i] + c[1] * lat + f[1] * off], N = [-f[0] * Math.cos(a) + c[0] * Math.sin(a), 0, -f[1] * Math.cos(a) + c[1] * Math.sin(a)]; const id = [[-1, 0, uv[0], uv[1]], [1, 0, uv[2], uv[1]], [1, 1, uv[2], uv[3]], [-1, 1, uv[0], uv[3]]].map(q => { const p = [o[0] + X * q[0] * w / 2, o[1] + q[1] * h, o[2] + Z * q[0] * w / 2]; return sign.v(p, N, [e, e, e], bake(p, N), [q[2], q[3]]); }); sign.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); };
  for (const c of R.corners) if (c.top > .02) { const s = -c.dir; for (let i = c.a + 3; i < c.b + 2; i += c.top > .03 ? 3 : 5) panel(clamp(i, 0, n - 1), s * (HALF + 1), .95, 1.5, 1, c.dir > 0 ? [0, .5, .25, 1] : [.25, .5, .5, 1], c.dir * -.35); }
  for (const c of sharp) { const s = -c.dir; for (let i = c.a + 4; i < c.b; i += 1) { if (rnd() < .32) continue; const lat = s * (HALF + 2.3 + rnd() * 1.6), p = at(clamp(i, 0, n - 1), lat), up = sideUp[i][s > 0 ? 1 : 0]; plant(p[0], R.y[i] + (up ? .9 : -.25), p[2], 3.6, rnd() < .5 ? 6 : 7, .5, 1, Math.atan2(sinh[i], cosh[i]) + (rnd() - .5) * .5); if (rnd() < .6) glow([p[0], R.y[i] + (up ? 2.6 : 1.5), p[2]], [1, 1, 1], 1.5, 2, rnd()); } }
  for (const [k, b] of bins) { const base = b.still ? flat : quads, g = new T.InstancedBufferGeometry(), at2 = (a, k) => new T.BufferAttribute(new Float32Array(a), k), ia = (o) => new T.InstancedBufferAttribute(new Float32Array(b.a.flatMap(q => q.slice(o, o + 4))), 4); g.setAttribute('position', at2(base[0], 3)); g.setAttribute('uv', at2(base[1], 2)); g.setAttribute('normal', at2(base[2], 3)); g.setIndex(base[3]); g.setAttribute('iPos', ia(0)); g.setAttribute('iLit', ia(4)); g.setAttribute('iCell', ia(8)); g.instanceCount = b.a.length;
    const B = new T.Box3(); for (const q of b.a) { B.expandByPoint(V3(q[0], q[1], q[2])); B.expandByPoint(V3(q[0], q[1] + q[3], q[2])); } g.boundingSphere = B.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 6; const m = new T.Mesh(g, M.tree); m.matrixAutoUpdate = false; group.add(m); }
  // --- gantries at the start and the finish, tea machines, apex lights
  const st = new Bag(); for (const [i, e] of [[R.start + 9, 0], [R.finish, 1]]) { for (const s of [-1, 1]) box(st, i, s * (HALF + .9), -1, 7.4, .16, .16, [.4, .42, .45]); box(st, i, 0, 5.5, 5.7, HALF + .9, .1, [.4, .42, .45]); box(st, i, 0, 7.2, 7.4, HALF + .9, .1, [.4, .42, .45]); if (e) for (let q = -3; q < 3; q++) panel(i, q * 2 + 1, 5.6, 2, 1.7, [.5, .5, .75, 1], 0, .5, -.15); else panel(i, 0, 5.3, 8.6, 2.15, [0, 0, 1, .5], 0, .5, -.15); glow(at(i, -HALF - .9, 7.6), [1, .1, .1], 1.4); glow(at(i, HALF + .9, 7.6), [1, .1, .1], 1.4); }
  for (let q = 1; q < 5; q++) { let i = Math.round(n * q / 5 + rnd() * 30); while (Math.abs(R.k[i]) > .004 && i < n - 70) i++; const s = sideUp[i][1] ? -1 : 1; if (inGal(i * 2) || sideUp[i][s > 0 ? 1 : 0]) continue; box(st, i, s * 9.1, -.9, 1.35, .42, .55, [.5, .08, .1]); const f = panel(i, s * 8.67, -.55, 1, 1.8, [.755, .5, .995, 1], s * Math.PI / 2, 1.1, 0); glow(at(i, s * 8.4, .5), [.75, .85, 1], 2.6); }
  for (const c of R.corners) { const i = c.apex, l = c.dir * (HALF - .15); box(st, i, l, 0, .7, .09, .09, [1, 1, 1], [.3, 1.6, 1.3]); glow(at(i, l, .75), [.15, 1, .8], 1.5, 3, i); }
  add(st, M.solid); add(sign, M.sign);
  const pts = (o, m, extra) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(o.p), 3)); if (o.c) g.setAttribute('col', new T.BufferAttribute(new Float32Array(o.c), 3)); if (extra) g.setAttribute(extra[0], new T.BufferAttribute(new Float32Array(o.q), extra[1])); const q = new T.Points(g, m); q.frustumCulled = false; group.add(q); return q; };
  pts(glows, M.glow, ['par', 3]).renderOrder = 5;
  // --- the town in the valley: streets of lights running out from a few centres
  const ct = { p: [], c: [], q: [] }, cx = R.x[n - 1] + ax * 1100, cz = R.z[n - 1] + az * 1100, cy = drop - (D.lake ? 6 : 95); const dot = (x, z, w, y = 0) => { ct.p.push(x, cy + y + noise(x * .004, z * .004) * 30, z); const c = rnd() < .12 ? [.7, .85, 1] : rnd() < .05 ? [1, .25, .2] : D.cityCol; const v = (.6 + rnd() * 1.5) * w; ct.c.push(c[0] * v, c[1] * v, c[2] * v); ct.q.push(rnd()); };
  const sx = -az, sz = ax; for (let q = 0; q < 46 * D.city; q++) { const a0 = (rnd() - .5) * 2400 * (.4 + rnd()), b0 = rnd() * 1500 - 150, l = 150 + rnd() * 700, dir = rnd() < .55; for (let t = 0; t < l; t += 13 + rnd() * 9) { const u = a0 + (dir ? t - l / 2 : 0) + (rnd() - .5) * 5, v = b0 + (dir ? (t - l / 2) * .12 : t); if (v > -250) dot(cx + sx * u + ax * v, cz + sz * u + az * v, .9); } }
  for (let q = 0; q < 2600 * D.city; q++) { const a = (rnd() + rnd() + rnd() - 1.5) * 1700, b = rnd() ** 1.5 * 2300 - 200; dot(cx + sx * a + ax * b, cz + sz * a + az * b, .55); }
  for (let q = 0; q < 14 * D.city; q++) { const a = (rnd() - .5) * 900, b = 100 + rnd() * 700, h = 20 + rnd() * 75; for (let y = 0; y < h; y += 6) for (let w = 0; w < 3; w++) if (rnd() < .6) dot(cx + sx * (a + w * 7) + ax * b, cz + sz * (a + w * 7) + az * b, .6, y); }
  pts(ct, M.city, ['ph', 1]).renderOrder = 4;
  if (D.lake) { const g = new T.PlaneGeometry(6000, 6000, 1, 1); g.rotateX(-Math.PI / 2); g.translate(cx, drop - 14, cz); group.add(new T.Mesh(g, M.water)); }
  const sky = new T.Mesh(new T.SphereGeometry(10, 32, 24), M.sky); sky.frustumCulled = false; sky.renderOrder = -10; group.add(sky);
  if (D.rain) { const p = [], e = []; for (let i = 0; i < (gfx ? 1500 : 700); i++) { const q = [rnd(), rnd(), rnd()]; p.push(...q, ...q); e.push(0, 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('e', new T.BufferAttribute(new Float32Array(e), 1)); const m = new T.LineSegments(g, M.rain); m.frustumCulled = false; m.renderOrder = 8; group.add(m); }
  if (D.snow) { const p = []; for (let i = 0; i < 1100; i++) p.push(rnd(), rnd(), rnd()); pts({ p }, M.flake).renderOrder = 8; }
  // --- light and air
  const set = (u, a, k = 1) => U[u].value.set(a[0] * k, a[1] * k, a[2] * k); set('uTop', D.sky[0], .55); set('uHor', D.sky[1], .62); set('uFogC', D.sky[1], .30); set('uSky', D.moon, .055); set('uGnd', D.sky[1], .07); set('uMoonC', D.moon, .55); set('uLampC', lc); set('uCityC', D.cityCol); U.uCity.value = D.city; U.uFogD.value = D.fog; U.uWet.value = D.wet; U.uSnow.value = D.snow ? 1 : 0; U.uExp.value = 1.55;
  U.uMoonD.value.set(ax * .82 + sx * .42, .30, az * .82 + sz * .42).normalize();
  return { group, R, lamps, ground, bake, at, sideUp, free() { group.traverse(o => o.geometry && o.geometry.dispose()); },
    // the six lamps nearest the car light the wet road and the paint
    near(i) { const a = lamps.filter(l => l.i > i - 14 && l.i < i + 60).slice(0, 6); U.uLampP.value.forEach((v, k) => a[k] ? v.set(...a[k].p) : v.set(0, -999, 0)); } };
}
return { U, M, LIGHT, mat, build, noise, hash, smooth, get tex() { return tex; } };
})();
