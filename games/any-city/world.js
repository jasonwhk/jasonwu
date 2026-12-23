// Any City: type a place, and the streets around it are built in the browser from OpenStreetMap while you drive.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as LK from './looks.js?v=4';
import {createGarage,CARS} from './garage.js?v=4';
import {createNav,norm} from './nav.js?v=4';
import {createStreets} from './streets.js?v=4';
import {createPeople} from './people.js?v=4';
let nav=null,streets=null,people=null,fast=1,left=false;const side=()=>left?-1:1;let film=null,glb=null,paused=false,night=false,playing=false,camSnap=true;
const $=id=>document.getElementById(id), V3=THREE.Vector3, {PI,sin,cos,hypot,atan2,abs,min,max,exp,floor,round}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a));
let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, pick=a=>a[floor(rnd()*a.length)];
const touch=matchMedia('(pointer:coarse)').matches; if(touch)document.body.classList.add('touch');

// ---------- atmosphere: haze that glows towards the sun
const SUN=new V3(-.955,.105,.2).normalize();
const fogU={uFogSun:{value:new THREE.Color()},uSunDir:{value:SUN}};
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogW=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogW; uniform float fogDensity;\n#endif';
const setFogChunk=(r,g,b)=>`#ifdef USE_FOG
 float fD=length(vFogW); float fF=1.-exp(-fogDensity*fogDensity*fD*fD);
 float fS=pow(max(dot(normalize(vFogW),vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})),0.),4.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+fS*vec3(${r},${g},${b})),fF);
 gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,60.);
#endif`;
THREE.ShaderChunk.fog_fragment=setFogChunk('1.5','.75','.1');

const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.NoToneMapping; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.3,9000); scene.fog=new THREE.FogExp2(0xffffff,.00095);
const sun=new THREE.DirectionalLight(0xffffff,3); sun.castShadow=true; sun.shadow.mapSize.setScalar(touch?1024:2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:10,far:700}); sun.shadow.bias=-.0004; sun.shadow.normalBias=.35; scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x554455,.5); scene.add(hemi);

const skyU={uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uSun:{value:SUN},uGlow:{value:1},uNight:{value:0},uT:{value:0}};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
fragmentShader:`varying vec3 d;uniform vec3 uTop,uMid,uLow,uSun;uniform float uGlow,uNight,uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,uSun),0.);
 vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y));c=mix(c,uTop,smoothstep(.1,.62,y));
 c+=vec3(1.,.42,.1)*pow(s,5.)*.75*uGlow+vec3(1.,.6,.25)*pow(s,60.)*1.6*uGlow+vec3(1.,.75,.45)*smoothstep(.9991,.9996,s)*14.*uGlow;
 vec2 q=v.xz/(y+.09);float cl=smoothstep(.47,.78,fb(q*vec2(.55,1.25)+uT*.004+3.));cl*=smoothstep(.0,.12,y)*(1.-.35*y);
 vec3 lit=mix(vec3(.95,.3,.42),vec3(1.7,.72,.3),pow(s,2.));c=mix(c,mix(lit,vec3(.05,.04,.1),uNight),cl*.72);
 float st=step(.9975,h(floor(v.xz/(abs(v.y)+.3)*230.)))*smoothstep(.08,.4,y);c+=st*uNight*(1.-cl);
 gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),skyMat); sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky);
const skyScene=new THREE.Scene(); skyScene.add(new THREE.Mesh(sky.geometry,skyMat)); const pm=new THREE.PMREMGenerator(renderer); let envRT;

// ---------- canvas textures
function tex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(o.srgb!==false)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const speck=(g,w,h,n,a,b,al)=>{for(let i=0;i<n;i++){const v=floor(lerp(a,b,rnd()));g.fillStyle=`rgba(${v},${v},${v},${al})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}};
const blotch=(g,w,h,n,r0,r1,col)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=lerp(r0,r1,rnd());for(const dx of[-w,0,w])for(const dy of[-h,0,h]){const k=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);k.addColorStop(0,col);k.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.fillStyle=k;g.fillRect(x+dx-r,y+dy-r,2*r,2*r);}}};
const asphalt=tex(512,512,(g,w,h)=>{g.fillStyle='#47454c';g.fillRect(0,0,w,h);speck(g,w,h,16000,30,120,.35);blotch(g,w,h,16,40,120,'rgba(20,18,26,.35)');});
const wet=tex(512,512,(g,w,h)=>{g.fillStyle='rgb(0,165,0)';g.fillRect(0,0,w,h);blotch(g,w,h,26,30,110,'rgba(0,18,0,.95)');},{srgb:false});
const paver=tex(256,256,(g,w,h)=>{g.fillStyle='#8d8480';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=120+rnd()*34;g.fillStyle=`rgb(${v+6},${v},${v-4})`;g.fillRect(x*32+(y%2)*16+1,y*32+1,30,30);}speck(g,w,h,3000,60,180,.2);});
const cobble=tex(256,256,(g,w,h)=>{g.fillStyle='#4c3d3a';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<17;x++){const v=100+rnd()*50;g.fillStyle=`rgb(${v+18},${v},${v-8})`;g.beginPath();g.roundRect(x*16-(y%2)*8+1,y*16+1,14,14,4);g.fill();}});
const grass=tex(512,512,(g,w,h)=>{g.fillStyle='#4c5a33';g.fillRect(0,0,w,h);blotch(g,w,h,40,30,110,'rgba(84,92,46,.5)');blotch(g,w,h,30,20,80,'rgba(44,58,34,.5)');for(let i=0;i<14000;i++){g.fillStyle=`rgba(${60+rnd()*60},${80+rnd()*60},${30+rnd()*30},.35)`;g.fillRect(rnd()*w,rnd()*h,1,3);}});
const FAC=[LK.facade('ornate'),LK.facade('plain'),LK.facade('brick'),LK.facade('modern')],baseShop=LK.shopFront(),baseHome=LK.groundFloor(),_=0;
const roofMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,map:tex(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let y=0;y<16;y++){g.fillStyle='#0004';g.fillRect(0,y*16,256,2);for(let x=0;x<16;x++){g.fillStyle=`rgba(0,0,0,${rnd()*.22})`;g.fillRect(x*16+(y%2)*8,y*16,15,15);}}})});
const glow=tex(128,128,g=>{const k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.35,'rgba(255,255,255,.4)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128);});
let waterN;{waterN=tex(256,256,(g,w,h)=>{const im=g.createImageData(w,h),H=(x,y)=>{let s=0;for(const[a,b,k,p]of[[2,3,1,0],[5,-2,.7,1],[-3,7,.5,2],[9,4,.35,4],[-11,8,.25,.5],[13,-15,.18,3]])s+=k*sin(2*PI*(a*x/w+b*y/h)+p);return s;};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,dx=(H(x+1,y)-H(x-1,y))*3.2,dy=(H(x,y+1)-H(x,y-1))*3.2,l=hypot(dx,dy,1);im.data[k]=128-dx/l*127;im.data[k+1]=128-dy/l*127;im.data[k+2]=128+127/l;im.data[k+3]=255;}g.putImageData(im,0,0);},{srgb:false});}
// ---------- materials for the parts that the worker sends
const dec=(ro,f)=>{const m=new THREE.MeshStandardMaterial({map:asphalt,roughnessMap:wet,roughness:1,metalness:.08,envMapIntensity:1.5,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:f*3});m.onBeforeCompile=s=>{s.uniforms.tP={value:paver};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aT;varying float vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;').replace('#include <color_vertex>','vColor=color*1.5;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vT;uniform sampler2D tP;').replace('#include <map_fragment>','vec4 kA=texture2D(map,vMapUv),kP=texture2D(tP,vMapUv);diffuseColor*=vT<.5?kA:vT<1.5?kP:vec4(1.);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=vT<.5?roughnessFactor:vT<1.5?min(1.,roughnessFactor*1.2):.6;');};m.customProgramCacheKey=()=>'dec';m.userData.ro=ro;return m;};
const MAT={A:FAC[0],B:FAC[1],C:FAC[2],D:FAC[3],S:baseShop,H:baseHome,R:roofMat,r0:dec(-7,-2),r1:dec(-6,-3),r2:dec(-5,-4),b0:null,water:new THREE.MeshStandardMaterial({color:0x5a6c88,metalness:.85,roughness:.2,normalMap:waterN,normalScale:new THREE.Vector2(.045,.045)}),stone:new THREE.MeshStandardMaterial({map:paver,vertexColors:true,roughness:.9})};
MAT.water.userData.ro=-8.5;MAT.stone.userData.ro=-8;MAT.b0=dec(-7.5,-1);MAT.b0.depthWrite=true;
// the worker packs colours as 0…1.5
for(const k of['A','B','C','D','S','H','R','stone']){const m=MAT[k],o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#ifdef USE_COLOR\nvColor=color*1.5;\n#endif');};m.customProgramCacheKey=()=>'w'+(k=='S'?k:'');}
const groundMat=t=>{const m=new THREE.MeshStandardMaterial({roughness:1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tG:{value:t},tA:{value:grass},tP:{value:paver},uTS:{value:W.ts}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;varying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;vQ=(modelMatrix*vec4(position,1.)).xz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP,vQ;uniform sampler2D tG,tA,tP;uniform float uTS;').replace('#include <map_fragment>',`vec3 w=texture2D(tG,vP/uTS).rgb;if(w.r>.5)discard;vec3 gr=(texture2D(tA,vQ/19.).rgb*.55+texture2D(tA,vQ/5.3).rgb*.45)*mix(vec3(1.5,1.75,1.25),vec3(2.1,1.95,1.7),clamp(texture2D(tA,vQ/170.).g*3.-.1,0.,1.)),pv=texture2D(tP,vQ/4.).rgb*.86,sd=vec3(.55,.45,.3);
  vec3 c=mix(gr,pv,smoothstep(.3,.7,w.b)*(1.-step(.5,w.g)*step(w.b,w.g)));c=mix(c,sd,step(.6,w.g)*step(.6,w.b));diffuseColor.rgb*=c;`);};m.customProgramCacheKey=()=>'ground';return m;};

// ---------- the world: squares of the map around the player
const TILES='https://tiles.openfreemap.org/planet',DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const Z14=16384,W={ts:1541,X:0,Y:0,fx:0,fy:0,dem:null,url:null},T=new Map(),WK=[],jobs=[];let gen=0,TG={};
const mx=lon=>(lon+180)/360*Z14,my=lat=>(1-Math.asinh(Math.tan(lat*PI/180))/PI)/2*Z14,lonOf=x=>(x/Z14)*360-180,latOf=y=>Math.atan(Math.sinh(PI*(1-2*y/Z14)))*180/PI;
const LOAD=touch?620:1100,DROP=LOAD+700,near=(X,Y,x=S.x,z=S.z)=>{const a=(X-W.X)*W.ts-W.fx,b=(Y-W.Y)*W.ts-W.fy;return hypot(max(0,a-x,x-a-W.ts),max(0,b-z,z-b-W.ts));};
const S={x:0,z:0,y:0,vy:0,h:0,vx:0,vz:0,steer:0,yaw:0,pitch:0,roll:0,sunk:0,shake:0,rev:0,slip:0},key_={up:0,down:0,left:0,right:0,hand:0};let ctl=key_;
const tileAt=(x,z)=>T.get(floor((x+W.fx)/W.ts)+W.X+','+(floor((z+W.fy)/W.ts)+W.Y));
function workers(){if(WK.length)return;for(let i=0;i<(navigator.hardwareConcurrency>5?3:2);i++){const w=new Worker(new URL('./worker.js?v=4',import.meta.url),{type:'module'});w.busy=null;w.onerror=e=>{console.error('worker',e.message);fail('This browser could not start the city builder.');};w.onmessage=e=>{const d=e.data;if(d.net){const f=NR.get(d.net);NR.delete(d.net);f?.(d.g);return;}if('probe'in d){w.pr?.(d.probe);return;}const b=w.busy;w.busy=null;const t=T.get(b?.k);if(b&&b.gen==gen&&t&&t.st=='load'){if(d.err){console.warn('square',b.k,d.err);t.st='err';t.try=(t.try||0)+1;t.again=performance.now()+1500*t.try;}else{t.st='got';t.ms=performance.now()-b.t0;accept(t,d.o);}}pump();};WK.push(w);}}
const NR=new Map(),NQ=new Map();let nr=0;
// the street network of a square, with or without its houses
const addNet=(k,g)=>{const[X,Y]=k.split(',').map(Number);nav.add(k,g,(X-W.X)*W.ts-W.fx,(Y-W.Y)*W.ts-W.fy);};
function net(x,z,ask){const X=floor((x+W.fx)/W.ts)+W.X,Y=floor((z+W.fy)/W.ts)+W.Y,k=X+','+Y;if(ask)return nav.has(k)||NQ.has(k);if(nav.has(k))return Promise.resolve();let p=NQ.get(k);if(!p){const g=gen;p=new Promise((ok,no)=>{const id=++nr;NR.set(id,n=>{if(g!=gen)return no(0);if(!n){NQ.delete(k);return no(1);}addNet(k,n);ok();});WK[id%WK.length].postMessage({net:id,X,Y});});p.catch(()=>{});NQ.set(k,p);}return p;}
function pump(){for(const w of WK){if(w.busy)continue;let b=null,bd=1e9;for(const t of T.values())if(t.st=='want'){const d=near(t.X,t.Y,S.x+S.vx*4,S.z+S.vz*4);if(d<bd){bd=d;b=t;}}if(!b)return;b.st='load';w.busy={k:b.k,gen,t0:performance.now()};w.postMessage({id:b.k,X:b.X,Y:b.Y});}}
function stream(){const cx=floor((S.x+W.fx)/W.ts)+W.X,cy=floor((S.z+W.fy)/W.ts)+W.Y,n=ceil(LOAD/W.ts);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const X=cx+a,Y=cy+b,k=X+','+Y;if(!T.has(k)&&near(X,Y)<LOAD)T.set(k,{k,X,Y,st:'want'});}
 for(const t of T.values()){if(t.st=='err'&&performance.now()>t.again)t.st='want';if(near(t.X,t.Y)>DROP&&t.st!='load')drop(t);}pump();}
function drop(t){T.delete(t.k);streets?.unpark(t);for(const m of t.m||[]){scene.remove(m);if(!m.userData.keep||m.userData.solo)m.geometry?.dispose();m.isInstancedMesh&&m.dispose();}t.tex?.dispose();t.gm?.dispose();}
const ceil=Math.ceil;
function accept(t,o){Object.assign(t,{o,m:[],ox:(t.X-W.X)*W.ts-W.fx,oz:(t.Y-W.Y)*W.ts-W.fy,HG:o.HG,HB:o.HB});const own=f=>()=>{if(T.get(t.k)==t)f();};
 // hand the parts to the graphics card a few at a time
 jobs.push(own(()=>{const g=new THREE.BufferGeometry(),N=64,I=new Uint16Array(N*N*6);let q=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;I.set([k,k+N+1,k+1,k+1,k+N+1,k+N+2],q);q+=6;}g.setAttribute('position',new THREE.BufferAttribute(o.gp,3));g.setAttribute('normal',new THREE.BufferAttribute(o.gn,3,true));g.setIndex(new THREE.BufferAttribute(I,1));t.tex=new THREE.CanvasTexture(o.paint);t.tex.flipY=false;t.tex.generateMipmaps=false;t.tex.minFilter=THREE.LinearFilter;t.gm=groundMat(t.tex);add(t,new THREE.Mesh(g,t.gm),-9);t.solid=true;}),own(()=>addNet(t.k,o.net)));
 const P=o.parts,by=[];for(const p of P)(by[p.m[0]=='r'||p.m=='b0'||p.m=='water'||p.m=='stone'?0:1]??=[]).push(p);for(const L of by)if(L)for(let i=0;i<L.length;i+=6)jobs.push(own(()=>{for(const p of L.slice(i,i+6)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p.p,3));g.setAttribute('normal',new THREE.BufferAttribute(p.n,3,true));g.setAttribute('uv',new THREE.BufferAttribute(p.u,2));if(p.c)g.setAttribute('color',new THREE.BufferAttribute(p.c,3,true));if(p.t)g.setAttribute('aT',new THREE.BufferAttribute(p.t,1));g.setIndex(new THREE.BufferAttribute(p.i,1));const m=new THREE.Mesh(g,MAT[p.m]);m.castShadow=p.m.length==1||p.m=='stone';add(t,m,MAT[p.m].userData.ro??0);}}));
 jobs.push(own(()=>{trees(t);t.ts=W.ts;jobs.push(...streets.park(t,m=>{m.userData.keep=1;add(t,m,0);}).map(own),own(()=>{t.done=true;}));}));}
function add(t,m,ro){m.position.set(t.ox,0,t.oz);m.renderOrder=ro;m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);t.m.push(m);}
const LEAF=['#7d9c3c','#90ac46','#688c3c','#5f7d30','#6c8a36','#aab545'].map(c=>new THREE.Color(c));
function trees(t){const A=t.o.trees,n=A.length/4,C=4,cs=W.ts/C,by=[...Array(C*C)].map(()=>[]);for(let i=0;i<n;i++)by[min(C-1,floor(A[i*4+2]/cs))*C+min(C-1,floor(A[i*4]/cs))].push(i);const o=new THREE.Object3D();
 for(const L of by){if(!L.length)continue;for(const[g,m]of[[TG.trunk,TG.bark],[TG.crown,TG.leaf]]){const q=new THREE.InstancedMesh(g,m,L.length);L.forEach((i,j)=>{o.position.set(A[i*4],A[i*4+1]-.1,A[i*4+2]);o.rotation.y=i*2.4;o.scale.setScalar(A[i*4+3]);o.updateMatrix();q.setMatrixAt(j,o.matrix);if(m==TG.leaf)q.setColorAt(j,LEAF[i%6]);});q.castShadow=true;q.computeBoundingSphere();q.userData.keep=1;q.userData.far=touch?520:900;add(t,q,0);}}}
// ---------- questions about the ground
const grid=(t,G,x,z)=>{const u=clamp((x-t.ox)/W.ts*64,0,63.9999),v=clamp((z-t.oz)/W.ts*64,0,63.9999),i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*65+i;return a+b<1?G[k]+(G[k+1]-G[k])*a+(G[k+65]-G[k])*b:G[k+66]+(G[k+65]-G[k+66])*(1-a)+(G[k+1]-G[k+66])*(1-b);};
let onRoad=null;
// the nearest street and, if the car is on a bridge, the height of its deck
function road(x,z,y){const t=tileAt(x,z);if(!t?.o)return null;const X=x-t.ox,Z=z-t.oz,C=t.o.CN,c=floor(Z/32)*C+floor(X/32),s=t.o.seg,[a,L]=t.o.sg;let b=null,bd=1e9;for(let k=a[c];k<a[c+1];k++){const i=L[k]*11,dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],q=clamp(((X-s[i])*dx+(Z-s[i+1])*dz)/(dx*dx+dz*dz||1),0,1),d=hypot(X-s[i]-dx*q,Z-s[i+1]-dz*q)-s[i+4]/2;let e=d;if(y!=null&&s[i+8]&&abs(grid(t,t.HB,x,z)-y)<1.6)e-=1.5;if(e<bd){bd=e;b={d,w:s[i+4],r:s[i+5],n:t.o.names[s[i+6]],o:s[i+7],br:s[i+8],x:s[i]+dx*q+t.ox,z:s[i+1]+dz*q+t.oz,dx,dz};}}return b;}
const H=(x,z)=>{const t=tileAt(x,z);return t?.HG?grid(t,t.HG,x,z):S.y;};
const wetAt=(x,z)=>{const t=tileAt(x,z);if(!t?.o)return false;const R=t.o.R;return t.o.mask[clamp(floor((z-t.oz)/W.ts*R),0,R-1)*R+clamp(floor((x-t.ox)/W.ts*R),0,R-1)]==1;};
function groundY(x,z,y){const t=tileAt(x,z);if(!t?.HG)return y;const h=grid(t,t.HG,x,z);const r=road(x,z,y);if(r&&r.br&&r.d<.9){const b=grid(t,t.HB,x,z)+.08;if(b-y<1.4&&b>h-.3)return max(b,h);}if(wetAt(x,z)&&!(r&&r.d<1.5))return h-3.2;return h+(r&&r.d<0?.08:0);}
function walls(x,z,f){const t=tileAt(x,z);if(!t?.o)return;const X=x-t.ox,Z=z-t.oz,C=t.o.CN,c=floor(Z/32)*C+floor(X/32),s=t.o.wall,[a,L]=t.o.wg;for(let k=a[c];k<a[c+1];k++)f(s,L[k]*8,X,Z);}

// how far to the nearest wall; nothing inside a building
const wallDist=(x,z)=>{let b=9,sd=1;walls(x,z,(s,i,X,Z)=>{if(s[i+6]>H(x,z)+3)return;const dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],t=clamp(((X-s[i])*dx+(Z-s[i+1])*dz)/(dx*dx+dz*dz||1),0,1),d=hypot(X-s[i]-dx*t,Z-s[i+1]-dz*t);if(d<b){b=d;sd=(X-s[i])*s[i+4]+(Z-s[i+1])*s[i+5];}});return sd<-.05?0:b;};
const surf=(r,x,z)=>{const t=tileAt(x,z);return t?.HG?(r.b?grid(t,t.HB,x,z):grid(t,t.HG,x,z))+.08:S.y;};
let car,carBody,wheels=[],head,paint,garage=null,CAR=CARS[0];
function carLook(o){o.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;if(m.material.name=='paint')m.material=paint;if(m.material.name=='carglass'){m.material.envMapIntensity=1.6;}if(m.material.name=='tail'){m.material.color.set('#400');m.material.emissive.set('#ff0818');m.material.emissiveIntensity=2.2;}});return o;}
function buildCar(){
 paint=new THREE.MeshPhysicalMaterial({color:0xd8124f,metalness:.45,roughness:.32,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5});
 car=new THREE.Group();carBody=new THREE.Group();car.add(carBody);scene.add(car);
 const plate=tex(256,64,g=>{g.fillStyle='#f4f2ec';g.fillRect(0,0,256,64);g.fillStyle='#2347a8';g.fillRect(0,0,26,64);g.fillStyle='#111';g.font='700 50px "Barlow Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('GO 1770',142,35,218);});
 const p=new THREE.Mesh(new THREE.PlaneGeometry(.54,.135),new THREE.MeshStandardMaterial({map:plate,roughness:.4}));
 garage=createGarage({glb,car,body:carBody,paint,look:carLook,plate:p,S,onChange:c=>{CAR=c;},onOpen:o=>{paused=o;camSnap=true;for(const k in key_)key_[k]=0;}});wheels=garage.wheels;
 head=new THREE.SpotLight(0xffe6c4,120,75,.5,.7,1.4);head.position.set(0,.8,-2);head.target.position.set(0,-.2,-26);car.add(head,head.target);
 const u=new THREE.Mesh(new THREE.PlaneGeometry(2.6,5.4).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:glow,color:0,transparent:true,opacity:.75,depthWrite:false}));u.position.y=.09;car.add(u);
}
const roof=()=>0;
let safe={x:0,z:0,y:0,h:0},safeT=0;
function rescue(){if(S.foot){beside(S.own);camSnap=true;return;}Object.assign(S,safe,{vx:0,vz:0,vy:0,sunk:0,yaw:0,roll:0,pitch:0});camSnap=true;}
function hit(nx,nz,dep,e=.25){S.x+=nx*dep;S.z+=nz*dep;const v=S.vx*nx+S.vz*nz;if(v<0){S.vx-=nx*v*(1+e);S.vz-=nz*v*(1+e);const fr=1-min(.35,-v*.025);S.vx*=fr;S.vz*=fr;if(-v>3){S.hits=(S.hits||0)+1;S.shake=min(1,-v/22);thud(min(1,-v/18));}const f=[-sin(S.h),-cos(S.h)],side=f[0]*nz-f[1]*nx;S.yaw+=clamp(side*v*.05,-1.2,1.2);}}
function step(dt){if(S.sunk){S.sunk+=dt;S.y-=dt*1.6;S.vx*=.96;S.vz*=.96;S.x+=S.vx*dt;S.z+=S.vz*dt;if(S.sunk>1.9)rescue();return;}
 const fx=-sin(S.h),fz=-cos(S.h),rx=cos(S.h),rz=-sin(S.h);let vf=S.vx*fx+S.vz*fz,vl=S.vx*rx+S.vz*rz;const nr=S.nr,off=!nr||nr.d>3,air=S.y>(S.g??0)+.15,thr=ctl.up,brk=ctl.down,tgt=ctl.left-ctl.right;S.steer+=clamp(tgt-S.steer,-dt*(tgt?4.2:7),dt*(tgt?4.2:7));
 if(!air){let a=0;if(thr)a+=vf<-.5?22:CAR.acc*(1-min(1,(max(0,vf)/(off?(CAR.off?CAR.top*.9:32):CAR.top))**1.6));if(brk)a-=vf>.6?24:(vf>-11?8:0);if(!thr&&!brk)a-=clamp(vf,-1,1)*2.2;a-=vf*(off?(CAR.off?.06:.22):.012);if(ctl.hand)a-=clamp(vf,-1,1)*7;vf+=a*dt;const grip=ctl.hand?1.5:(abs(vl)>5?3.6*CAR.grip/9:CAR.grip*(off?.75:1)),was=vl;vl*=exp(-grip*dt);if(ctl.hand)vf+=abs(was-vl)*.35*Math.sign(vf);
  const ms=.62/(1+abs(vf)*.052),want=vf/2.72*Math.tan(S.steer*ms)*(ctl.hand?1.55:1);S.yaw=lerp(S.yaw,want,1-exp(-(ctl.hand?5:11)*dt));S.pitch=lerp(S.pitch,clamp(a*.0028,-.05,.045),1-exp(-7*dt));}
 S.h+=S.yaw*dt;S.roll=lerp(S.roll,clamp(S.yaw*vf*.0042*CAR.roll,-.075*CAR.roll,.075*CAR.roll),1-exp(-7*dt));S.vf=vf;S.slip=air?0:max(0,abs(vl)-2.6)+(ctl.hand&&abs(vf)>5?2:0)+(brk&&vf>9?1:0);S.vx=fx*vf+rx*vl;S.vz=fz*vf+rz*vl;S.x+=S.vx*dt;S.z+=S.vz*dt;S.spin=(S.spin||0)+vf*dt/CAR.r;
 const ho=CAR.len/2-.95,r=1.02;for(const o of[-ho,0,ho])walls(S.x+fx*o,S.z+fz*o,(s,i,X,Z)=>{if(S.y>s[i+7]||S.y<s[i+6]-3)return;const ax=s[i],az=s[i+1],dx=s[i+2]-ax,dz=s[i+3]-az,l=hypot(dx,dz)||1,px=X-ax,pz=Z-az,t=(px*dx+pz*dz)/l,q=clamp(t,0,l),ex=px-dx/l*q,ez=pz-dz/l*q,d=hypot(ex,ez);if(d>=1.6)return;const sd=px*s[i+4]+pz*s[i+5];if(q!=t||sd>0){if(d<r&&d>1e-4)hit(ex/d,ez/d,r-d);}else if(sd>-1.6)hit(s[i+4],s[i+5],r-sd);});S.ease=max(0,(S.ease||0)-dt);streets.bump([-ho,0,ho],r);
 const g=S.g=groundY(S.x,S.z,S.y+.2);if(S.y>g+.02){S.vy-=22*dt;S.y+=S.vy*dt;if(S.y<=g){if(S.vy<-5){S.shake=.5;thud(.5);}S.y=g;S.vy=0;}else if(S.y-g<.45&&S.vy>-3){S.y=g;S.vy=0;}}else{S.y=g;S.vy=0;}
 S.nr=road(S.x,S.z,S.y);if(wetAt(S.x,S.z)&&!(S.nr&&S.nr.d<1.5)&&S.y<H(S.x,S.z)-1.5){S.sunk=.01;splash();note('Splash','Fishing you out');}
 safeT+=dt;if(safeT>1&&S.nr&&S.nr.d<-1&&!S.sunk){safeT=0;safe={x:S.x,z:S.z,y:S.y,h:S.h};}}
function setTime(n){night=n;const c=(u,h,k=1)=>u.value.set(h).multiplyScalar(k);
 if(!n){c(skyU.uTop,'#3d4aa6',.62);c(skyU.uMid,'#ff6d93',.8);c(skyU.uLow,'#ffa55c',1.15);skyU.uGlow.value=1;skyU.uNight.value=0;scene.fog.color.set('#e08088').multiplyScalar(.62);scene.fog.density=.0008;sun.color.set('#ff9a55');sun.intensity=5.2;hemi.color.set('#ff9fb8');hemi.groundColor.set('#5a4a78');hemi.intensity=.75;renderer.toneMappingExposure=1.08;}
 else{c(skyU.uTop,'#070a22',.6);c(skyU.uMid,'#1a1646',.65);c(skyU.uLow,'#5a2c6a',.5);skyU.uGlow.value=.05;skyU.uNight.value=1;scene.fog.color.set('#2a1840').multiplyScalar(.5);scene.fog.density=.0013;sun.color.set('#8fa4ff');sun.intensity=.45;hemi.color.set('#7a74d8');hemi.groundColor.set('#3a2440');hemi.intensity=.7;renderer.toneMappingExposure=1.75;}
 const k=n?1:0;FAC.forEach(m=>m.emissiveIntensity=lerp(.75,1.9,k));LK.carLights.value=lerp(.7,1.6,k);if(film){film.uniforms.uNight.value=k;}baseShop.emissiveIntensity=lerp(1.15,1.9,k);baseHome.emissiveIntensity=lerp(.6,1.4,k);head&&(head.intensity=lerp(50,420,k));
 envRT?.dispose();envRT=pm.fromScene(skyScene,.01);scene.environment=envRT.texture;scene.environmentIntensity=n?1.7:1.05;$('bNight').textContent=n?'Sunset':'Night';}

let ac,eng,skG,muted=false,master;
function audio(){if(ac)return;try{ac=new AudioContext();}catch{return;}master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=ac.createGain();g.gain.value=.12;f.connect(g).connect(master);const os=[1,.5,1.505].map((m,i)=>{const o=ac.createOscillator();o.type=i==1?'square':'sawtooth';const q=ac.createGain();q.gain.value=[.5,.35,.18][i];o.connect(q).connect(f);o.start();return[o,m];});eng={f,g,os};
 const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=()=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s;};const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1150;bp.Q.value=3;skG=ac.createGain();skG.gain.value=0;n().connect(bp).connect(skG).connect(master);const wl=ac.createBiquadFilter();wl.type='lowpass';wl.frequency.value=700;eng.wind=ac.createGain();eng.wind.gain.value=0;n().connect(wl).connect(eng.wind).connect(master);eng.nb=nb;}
function burst(freq,g,t){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),q=ac.createGain();s.buffer=eng.nb;f.type='lowpass';f.frequency.value=freq;q.gain.setValueAtTime(g,ac.currentTime);q.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t);s.connect(f).connect(q).connect(master);s.start();s.stop(ac.currentTime+t);}
const thud=v=>burst(420,v*1.3,.28),splash=()=>burst(1600,.9,1.3);
function sound(){if(!ac||!eng)return;if(S.foot){const t=ac.currentTime;for(const g of[eng.g,skG,eng.wind])g.gain.setTargetAtTime(0,t,.15);return;}const v=abs(S.vf||0),gr=[0,11,20,31,44,80],i=gr.findIndex(q=>v<q)-1,lo=gr[max(0,i)],r=clamp((v-lo)/(gr[max(0,i)+1]-lo),0,1),rpm=.22+(i>0?.25:0)+r*(i>0?.5:.7)+(ctl.up?.05:0);S.rev=lerp(S.rev,rpm,.12);const t=ac.currentTime;for(const[o,m]of eng.os)o.frequency.setTargetAtTime(42+S.rev*150*m*1.2,t,.03);eng.f.frequency.setTargetAtTime(260+S.rev*900+(ctl.up?700:0),t,.05);eng.g.gain.setTargetAtTime(.1+(ctl.up?.1:0),t,.06);skG.gain.setTargetAtTime(min(.32,S.slip*.06),t,.05);eng.wind.gain.setTargetAtTime(min(.35,v*v*.00012),t,.1);}
function chime(){if(!ac)return;[659,880,1319].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.11;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g).connect(master);o.start(t);o.stop(t+.8);});}
// ---------- camera and picture
let comp,bloom,dpr=min(devicePixelRatio,touch?1.25:1.6),camMode=0,camH=0,orbit=0,orbitT=0,shT=0,SX=0;const cp=new V3,ct=new V3,cl=new V3;
const sv3=new V3();function filmFrame(){const u=film.uniforms;sv3.copy(SUN).multiplyScalar(500).add(cam.position).project(cam);const f=new V3();cam.getWorldDirection(f);const vis=clamp((f.dot(SUN)-.1)*2,0,1);u.uSun.value.set(sv3.x*.5+.5,sv3.y*.5+.5,night?0:vis);u.uExp.value=renderer.toneMappingExposure;u.uT.value=TT%7;u.uAsp.value=cam.aspect;u.uSpeed.value=playing?clamp((hypot(S.vx,S.vz)-22)/38,0,1):0;}
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();comp.setPixelRatio(dpr);comp.setSize(w,h);}
function camera(dt){const v=hypot(S.vx,S.vz),sp=min(1,v/55),rev=S.vf<-3?PI:0;orbitT-=dt;if(orbitT<0)orbit*=exp(-3*dt);
 if(S.foot&&camMode==2){cam.position.set(S.x,S.y+1.66,S.z);cam.lookAt(S.x-sin(camH)*cos(footP-.16)*10,S.y+1.66-sin(footP-.16)*10,S.z-cos(camH)*cos(footP-.16)*10);}
 else if(camMode==2){const[ey,ef,ex]=CAR.eye;cam.position.set(S.x-sin(S.h)*ef+cos(S.h)*(ex||0),S.y+ey,S.z-cos(S.h)*ef-sin(S.h)*(ex||0));cam.lookAt(S.x-sin(S.h+orbit)*20,S.y+1.1+S.pitch*20,S.z-cos(S.h+orbit)*20);}
 else{const ft=S.foot,R=camMode?5.6:3.5,mv=v>4&&!S.sunk?atan2(-S.vx,-S.vz):S.h,th=v>4&&!rev?S.h+wrap(mv-S.h)*.45:S.h;if(!ft)camH+=wrap(th-camH)*(camSnap?1:1-exp(-5.5*dt));const a=ft?camH:camH+orbit,D=ft?R*cos(footP):(camMode?8.6:5.7)+CAR.cd+sp*1.3,HC=ft?1.45+R*sin(footP):(camMode?3.1:1.85)+CAR.ch;cp.set(S.x+sin(a)*D,S.y+HC,S.z+cos(a)*D);if(ft)ct.set(S.x-sin(a)*.4,S.y+1.45,S.z-cos(a)*.4);else ct.set(S.x-sin(a)*2.5,S.y+1.15,S.z-cos(a)*2.5);
  let k=1;const X=cp.x-S.x,Z=cp.z-S.z;for(const q of[.3,.65,1])walls(S.x+X*q,S.z+Z*q,(s,i,px,pz)=>{if(S.y>s[i+7]||S.y<s[i+6]-3)return;const ox=S.x+X*q-px,oz=S.z+Z*q-pz,den=X*s[i+4]+Z*s[i+5];if(den>-1e-6)return;const wx=s[i]+ox,wz=s[i+1]+oz,t=((wx-S.x)*s[i+4]+(wz-S.z)*s[i+5])/den;if(t<=0||t>=k)return;const dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],l=hypot(dx,dz),u=((S.x+X*t-wx)*dx+(S.z+Z*t-wz)*dz)/l;if(u>-.3&&u<l+.3)k=t;});if(k<1){k=max(.28,k-.07);cp.x=S.x+X*k;cp.z=S.z+Z*k;cp.y+=(1-k)*1.1;}
  if(!S.sunk)cp.y=max(cp.y,min(S.y+7,H(cp.x,cp.z)+(ft?.3:.75)));if(ft)for(const q of streets.boxes(cp.x,cp.z,3))if(boxDist(q,cp.x,cp.z)<.35)cp.y=max(cp.y,q.y+2.15);cam.position.lerp(cp,camSnap?1:1-exp(-16*dt));cl.lerp(ct,camSnap?1:1-exp(-20*dt));cam.lookAt(cl);}
 camSnap=false;S.shake*=exp(-5*dt);shT+=dt*40;const j=S.shake*.14+sp*sp*.008;cam.position.x+=sin(shT*1.3)*j;cam.position.y+=sin(shT*1.7)*j;cam.fov=lerp(cam.fov,(innerWidth<innerHeight?72:58)+sp*17,1-exp(-4*dt));cam.updateProjectionMatrix();}
// ---------- on the screen
const show=(id,on)=>$(id).classList.toggle('off',!on);let noteT=0;function note(a,b,t=3.5){$('card').children[0].textContent=a;$('card').children[1].textContent=b;show('card',true);noteT=t;}
const fail=t=>{$('msg').textContent=t;$('msg').classList.add('bad');busy(false);};
function drawMap(){const g=$('map').getContext('2d'),R=188,z=.75;g.save();g.clearRect(0,0,376,376);g.beginPath();g.arc(R,R,R,0,7);g.clip();g.fillStyle='#4a2f55';g.fillRect(0,0,376,376);g.translate(R,R+50);g.rotate(camMode==2?S.h:camH);g.scale(z,z);for(const t of T.values())if(t.o?.map&&t.solid)g.drawImage(t.o.map,t.ox-S.x,t.oz-S.z,W.ts+1,W.ts+1);nav.draw(g,1,z);g.restore();g.save();g.translate(R,R+50);g.rotate((camMode==2?S.h:camH)-S.h);g.fillStyle='#fff';g.strokeStyle='#1a0620';g.lineWidth=4;g.beginPath();g.moveTo(0,-17);g.lineTo(12,13);g.lineTo(0,6);g.lineTo(-12,13);g.closePath();g.stroke();g.fill();g.restore();}
let lastN='',mapT=0,strT=0,place='';
function hud(dt){$('speed').firstChild.textContent=round(hypot(S.vx,S.vz)*3.6);const n=S.nr&&S.nr.d<6&&S.nr.n||'';if(n&&n!=lastN){lastN=n;$('street').firstChild.textContent=n;}if(noteT>0&&(noteT-=dt)<=0)show('card',false);if((mapT-=dt)<0){mapT=1/30;drawMap();}}
// ---------- controls
const KM={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand'};
addEventListener('keydown',e=>{if(!playing||e.ctrlKey||e.metaKey||garage?.open||nav?.open)return;if(e.key=='Shift')runK=1;if(KM[e.code]){key_[KM[e.code]]=1;e.preventDefault();}else if(!e.repeat){if(e.code=='KeyC')$('bCam').click();if(e.code=='KeyR')rescue();if(e.code=='KeyN')$('bNight').click();if(e.code=='KeyF')useDoor();if(e.code=='KeyV'&&!S.foot)garage.show();if(e.code=='KeyG'){e.preventDefault();nav.show();}if(e.code=='KeyP'&&nav.active&&!S.foot)$('auto').click();if(nav.auto&&/^Digit[124]$/.test(e.code))setFast(+e.code[5]);}});addEventListener('keyup',e=>{if(e.key=='Shift')runK=0;if(KM[e.code])key_[KM[e.code]]=0;});addEventListener('blur',()=>{runK=0;for(const k in key_)key_[k]=0;});
document.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k,set=v=>{key_[k]=v;b.classList.toggle('on',!!v);};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}set(1);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>set(0));b.addEventListener('contextmenu',e=>e.preventDefault());});
let drag=null;$('view').addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};});addEventListener('pointermove',e=>{if(drag?.id==e.pointerId&&playing){const dx=e.clientX-drag.x;if(S.foot){camH-=dx*.0062;footP=clamp(footP+(e.clientY-drag.y)*.0045,-.35,1.1);footT=1.8;}else{orbit-=dx*.007;orbitT=1.6;}drag.x=e.clientX;drag.y=e.clientY;}});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag?.id==e.pointerId)drag=null;});
$('bCam').onclick=e=>{camMode=(camMode+1)%3;camSnap=true;e.currentTarget.blur();};$('bReset').onclick=e=>{rescue();e.currentTarget.blur();};$('bNight').onclick=e=>{setTime(!night);e.currentTarget.blur();};$('bCar').onclick=e=>{e.currentTarget.blur();garage.show();};$('bSound').onclick=e=>{muted=!muted;if(master)master.gain.value=muted?0:.5;e.currentTarget.textContent=muted?'Muted':'Sound';e.currentTarget.blur();};
$('bGo').onclick=e=>{e.currentTarget.blur();nav.show();};
function setFast(x){fast=x;document.querySelectorAll('#fast button').forEach(b=>{const on=+b.dataset.x==x;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}
document.querySelectorAll('#fast button').forEach(b=>b.onclick=()=>{b.blur();setFast(fast==+b.dataset.x?1:+b.dataset.x);});
$('bCity').onclick=e=>{e.currentTarget.blur();nav.setAuto(false);nav.stop();playing=false;show('door',false);show('stick',false);show('run',false);ac?.suspend();show('title',true);for(const i of['map','street','speed','bar','padL','padR','hold'])show(i,false);$('msg').textContent='';};
{const el=$('stick'),kn=el.firstElementChild;let id=null;const mv=e=>{const r=el.getBoundingClientRect(),R=r.width*.36;let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const d=hypot(x,y),k=d>R?R/d:1;x*=k;y*=k;stick.x=x/R;stick.y=-y/R;kn.style.transform=`translate(${x}px,${y}px)`;},end=()=>{id=null;stick.x=stick.y=0;kn.style.transform='';};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id);}catch{}mv(e);});el.addEventListener('pointermove',e=>{if(e.pointerId==id)mv(e);});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,end);el.addEventListener('contextmenu',e=>e.preventDefault());
 $('run').onclick=e=>{runB=!runB;e.currentTarget.classList.toggle('on',runB);e.currentTarget.setAttribute('aria-pressed',runB);e.currentTarget.blur();};$('door').onclick=e=>{e.currentTarget.blur();useDoor();};}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():playing&&ac.resume();});
// ---------- choosing a place
const SPOTS=[['Cologne',50.9405,6.9583],['Paris',48.8712,2.3035],['New York',40.7549,-73.984],['San Francisco',37.7989,-122.4075],['Rome',41.8932,12.4830],['Tokyo',35.6595,139.7005],['London',51.5077,-.128],['Bonn',50.7346,7.0999]];
for(const s of SPOTS){const b=document.createElement('button');b.type='button';b.textContent=s[0];b.onclick=()=>go(...s,{Tokyo:'jp',London:'gb'}[s[0]]||'-');$('spots').append(b);}
const busy=on=>{for(const b of document.querySelectorAll('#title button,#q'))b.disabled=on;};
$('form').onsubmit=async e=>{e.preventDefault();const q=$('q').value.trim();if(!q)return;$('q').blur();$('msg').classList.remove('bad');$('msg').textContent='Looking for '+q;busy(true);
 try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=en&q='+encodeURIComponent(q));if(!r.ok)throw 0;const a=(await r.json())[0];if(!a)return fail('No place called “'+q+'” was found. Try adding the country.');go(a.name||q,+a.lat,+a.lon,land(a));}catch{fail('The place search is not answering. Try one of the cities below.');}};
// countries that drive on the left
const LEFT=new Set('gb ie mt cy je gg im au nz jp in pk bd lk np bt th my sg id bn tl za na bw zw zm mw mz ke tz ug ls sz mu sc jm tt bb bs gy sr fj pg sb to ws tv ki nr mv ag dm gd kn lc vc ky vg vi tc ms ai bm fk sh hk mo'.split(' '));
const land=a=>{const d=a.address||{};return/HK|MO$/.test(d['ISO3166-2-lvl3']||'')&&d.country_code=='cn'?'hk':d.country_code||'-';};
// a destination: first near here, then anywhere
async function find(q){const la=latOf(W.Y+(S.z+W.fy)/W.ts),lo=lonOf(W.X+(S.x+W.fx)/W.ts),dy=.13,dx=dy/cos(la*PI/180),ask=async b=>{const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&accept-language=en&viewbox=${(lo-dx).toFixed(3)},${(la+dy).toFixed(3)},${(lo+dx).toFixed(3)},${(la-dy).toFixed(3)}&bounded=${b}&q=${encodeURIComponent(q)}`);if(!r.ok)throw 0;return r.json();};
 let A=await ask(1);if(!A.length){await new Promise(r=>setTimeout(r,1100));A=await ask(0);}
 const seen=new Set();return A.map(a=>{const x=(mx(+a.lon)-W.X)*W.ts-W.fx,z=(my(+a.lat)-W.Y)*W.ts-W.fy,d=a.address||{},st=d.road||'',nm=a.name||[st,d.house_number].filter(Boolean).join(' ')||a.display_name.split(',')[0],dist=hypot(x-S.x,z-S.z),sub=[a.name&&st!=a.name?st:'',d.suburb||d.city_district||d.neighbourhood||'',d.city||d.town||d.village||''].filter((v,i,L)=>v&&L.indexOf(v)==i).slice(0,2).join(', ');return{name:nm.slice(0,60),sub:[sub,dist<950?round(dist/10)*10+' m':(dist/1000).toFixed(1)+' km'].filter(Boolean).join(', '),x,z,dist,street:st?norm(st):''};}).filter(a=>{const k=a.name+a.sub;return!seen.has(k)&&seen.add(k);}).filter((a,i,L)=>!L.slice(0,i).some(b=>b.name==a.name&&hypot(a.x-b.x,a.z-b.z)<1500));}
const tune=(la,lo)=>({brick:lo<-30&&la>38?.5:lo>-11&&lo<2&&la>50?.62:lo>3&&lo<7.2&&la>51?.55:.17,tile:la>35&&la<46.5&&lo>-10&&lo<30?.95:lo<-30?.15:.5,flat:lo<-100?.55:lo<-30?.35:la<35?.75:lo>125&&lo<146?.6:.12});
async function go(name,lat,lon,cc){const my_=++gen,t0=performance.now();busy(true);$('msg').classList.remove('bad');$('msg').textContent='Building '+name;place=name;stats.length=0;for(const t of[...T.values()])drop(t);T.clear();jobs.length=0;NR.clear();NQ.clear();nav.setAuto(false);nav.clear();seat();streets.reset();people.reset();setFast(1);workers();for(const w of WK)w.busy=null;
 const X=mx(lon),Y=my(lat);Object.assign(W,{ts:40075016.7/Z14*cos(lat*PI/180),X:floor(X),Y:floor(Y)});W.name=name;W.key=lat.toFixed(5)+','+lon.toFixed(5);W.fx=(X%1)*W.ts;W.fy=(Y%1)*W.ts;
 try{W.url??=(await(await fetch(TILES)).json()).tiles[0];}catch{return fail('The map server is not answering. Try again in a moment.');}
 if(!cc)try{const a=await(await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=5&accept-language=en&lat=${lat}&lon=${lon}`)).json();cc=land(a);}catch{cc='-';}if(my_!=gen)return;left=LEFT.has(cc);
 // how high does this place lie? without the height map everything is flat
 const base={tiles:W.url,ts:W.ts,touch,e0:0,dem:DEM,...tune(lat,lon)};WK[0].postMessage({cfg:base});const e0=await new Promise(r=>{WK[0].pr=r;WK[0].postMessage({probe:[X/4,Y/4]});});if(my_!=gen)return;W.dem=e0!=null;const cfg={...base,e0:e0||0,dem:e0==null?null:DEM};for(const w of WK)w.postMessage({cfg});
 Object.assign(S,{x:0,z:0,y:0,vx:0,vz:0,vy:0,h:0,sunk:0,nr:null,g:0});stream();
 const t=()=>tileAt(0,0);for(;;){await new Promise(r=>setTimeout(r,60));if(my_!=gen)return;while(jobs.length)jobs.shift()();const q=t();if(q?.st=='err'&&q.try>3)return fail('This part of the map could not be loaded. Try again in a moment.');if(q?.solid)break;stream();}
 // start on the nearest proper street
 {const q=t(),s=q.o.seg;let b=-1,bd=1e9;for(let i=0;i<s.length;i+=11){if(s[i+5]<2||s[i+5]>5||s[i+8])continue;const x=(s[i]+s[i+2])/2+q.ox,z=(s[i+1]+s[i+3])/2+q.oz,l=hypot(s[i+2]-s[i],s[i+3]-s[i+1]),d=hypot(x,z)-min(l,60)*2;if(d<bd&&l>12){bd=d;b=i;}}if(b<0)return fail('There are no streets to drive on here. Try a town nearby.');const dx=s[b+2]-s[b],dz=s[b+3]-s[b+1],l=hypot(dx,dz),o=s[b+7]?0:side()*s[b+4]/4;S.x=(s[b]+s[b+2])/2+q.ox-dz/l*o;S.z=(s[b+1]+s[b+3])/2+q.oz+dx/l*o;S.h=atan2(-dx,-dz);S.y=S.g=groundY(S.x,S.z,99);S.nr=road(S.x,S.z,S.y);safe={x:S.x,z:S.z,y:S.y,h:S.h};camH=S.h;}
 stats.ready=round(performance.now()-t0);busy(false);playing=true;audio();ac?.resume();camSnap=true;show('title',false);for(const i of['map','street','speed','bar','padL','padR','stick','run'])show(i,true);lastN='';$('street').firstChild.textContent=S.nr?.n||'';$('street').lastChild.textContent=name;try{history.replaceState(0,'','#'+[lat.toFixed(5),lon.toFixed(5),encodeURIComponent(name),cc].join('/'));}catch{}
 note(name,left?'They drive on the left here':touch?'':'Arrow keys or WASD to drive, G to go somewhere',4);}
const stats=[];
// ---------- on foot: get out anywhere, walk about, take your own car again or any other that stands still
const PK=[],stood=[],stick={x:0,y:0};let footP=.16,footT=0,runK=0,runB=false,doorT=0,stepP=0,told=false;
const boxDist=(c,x=S.x,z=S.z)=>{const dx=x-c.x,dz=z-c.z,f=abs(dx*sin(c.h)+dz*cos(c.h))-(c.len||4.6)/2,s=abs(dx*cos(c.h)-dz*sin(c.h))-.92;return hypot(max(0,f),max(0,s));};
// is there room for a person here, on about the same level?
function roomy(x,z,y){if(wallDist(x,z)<.42)return false;const g=groundY(x,z,y-.4);if(abs(g-y)>.9)return false;return!streets.boxes(x,z,3).some(c=>boxDist(c,x,z)<.4);}
function beside(c){const rx=cos(c.h),rz=-sin(c.h),L=(c.len||4.6)/2+.7,o=side()*-1.5,spots=[[o,.2],[-o,.2],[o,1.5],[-o,1.5],[0,-L],[0,L],[o*1.6,0],[-o*1.6,0]];let p=spots[0];for(const q of spots){const x=c.x+rx*q[0]+sin(c.h)*q[1],z=c.z+rz*q[0]+cos(c.h)*q[1];if(roomy(x,z,c.y)){p=q;break;}}S.x=c.x+rx*p[0]+sin(c.h)*p[1];S.z=c.z+rz*p[0]+cos(c.h)*p[1];S.y=groundY(S.x,S.z,c.y-.4);S.vx=S.vz=S.vy=0;}
function getOut(){if(S.foot||S.sunk||nav.auto||hypot(S.vx,S.vz)>3)return;const c=S.own={x:S.x,z:S.z,y:S.y,h:S.h,v:0,len:CAR.len,id:CAR.id,col:garage.col};S.foot=true;Object.assign(S,{vx:0,vz:0,vf:0,yaw:0,pitch:0,roll:0,slip:0,steer:0});beside(c);streets.put(c);PK.push(c);ctl=key_;for(const k in key_)key_[k]=0;footP=.16;footT=1;camH=S.h;orbit=0;setFast(1);document.body.classList.add('foot');thud(.5);doorT=0;if(!told){told=true;note('On foot',touch?'Stick to walk, drag to look round':'WASD to walk, Shift to run, F to get in',4.5);}}
const forget=c=>{streets.lift(c);const i=PK.indexOf(c);if(i>=0)PK.splice(i,1);};
// leave the present car standing where it is and take another one
function leaveCar(){const c=S.own,m=car.clone(true),bad=[];m.traverse(o=>{if(o.isLight)bad.push(o,o.target);});for(const o of bad)o?.removeFromParent();c.paint=paint.clone();m.traverse(o=>{if(o.isMesh&&o.material==paint)o.material=c.paint;});m.visible=true;scene.add(m);c.m=m;stood.push(c);if(stood.length>4)scrap(stood[0]);}
function scrap(c){const i=stood.indexOf(c);if(i>=0)stood.splice(i,1);forget(c);scene.remove(c.m);c.paint.dispose();}
function getIn(q){const o=S.own;if(!S.foot)return;let c=o;if(q.own)forget(o);else{leaveCar();c=q.c;if(q.stood){scrap(c);garage.dress(c.id,c.col);garage.use(c.id);}else if(q.park){streets.lift(c);c.m.setMatrixAt(c.i,new THREE.Matrix4().makeScale(0,0,0));c.m.instanceMatrix.needsUpdate=true;garage.dress(c.k,c.col);garage.use(c.k);S.ease=3;}else{const t=q.c;garage.dress(t.kind,streets.colour(t));c={x:t.x,z:t.z,y:t.y,h:t.h};streets.lose(t);garage.use(t.kind);people.alight(c.x-cos(c.h)*1.7,c.z+sin(c.h)*1.7,.15);}}
 S.foot=false;S.own=null;Object.assign(S,{x:c.x,z:c.z,h:c.h,vx:0,vz:0,vy:0,vf:0,yaw:0,sunk:0});S.y=S.g=groundY(S.x,S.z,(c.y??H(c.x,c.z))+.3);S.nr=road(S.x,S.z,S.y);safe={x:S.x,z:S.z,y:S.y,h:S.h};stick.x=stick.y=0;orbit=wrap(camH-S.h);orbitT=.4;camH=S.h;document.body.classList.remove('foot');for(const k in key_)key_[k]=0;thud(.6);doorT=0;}
// the car comes to the nearest street
function bring(){const c=S.own,n=nav.snaps(S.x,S.z,e=>e.r.k<1||e.r.k>5||e.r.b?60:0,1)[0];if(!n)return;const N=nav.nodes,a=N[n.e.a],b=N[n.e.b],ux=(b.x-a.x)/n.e.l,uz=(b.z-a.z)/n.e.l,o=side()*max(0,n.e.r.w/2-1.05);streets.lift(c);c.x=n.x-uz*o;c.z=n.z+ux*o;c.y=surf(n.e.r,c.x,c.z);c.h=atan2(-ux,-uz);c.tilt=null;for(const t of streets.TR)if(hypot(t.x-c.x,t.z-c.z)<6)streets.lose(t);if(boxDist(c)<.5)beside(c);streets.put(c);thud(.4);note('Here is your car','');}
function findCar(){let b=null,bd=1.5;const t=(c,q,m=1.5)=>{if(abs((c.y??S.y)-S.y)>2)return;const d=boxDist(c);if(d<min(bd,m)){bd=d;b=q;}};t(S.own,{own:1},1.9);if(b)return b;for(const c of stood)t(c,{c,stood:1});for(const c of streets.boxes(S.x,S.z,5))if(c.m&&c.k)t(c,{c,park:1});for(const c of streets.TR)if(c.e&&c.v<2&&abs(c.x-S.x)<5&&abs(c.z-S.z)<5)t(c,{c},1.3);return b;}
function doorway(dt){if((doorT-=dt)>0)return;doorT=.15;let s='';if(S.foot){const q=findCar();s=q?q.own||q.stood?'Get in':'Take this car':boxDist(S.own)>45?'Bring my car':'';}else if(!S.sunk&&!nav.auto&&hypot(S.vx,S.vz)<2.2)s='Get out';if(s)$('door').textContent=s;show('door',!!s);}
function useDoor(){if(!playing)return;if(!S.foot)getOut();else{const q=findCar();if(q)getIn(q);else if(boxDist(S.own)>45)bring();}doorT=0;}
function walk(dt){footT-=dt;let x=stick.x+(key_.right-key_.left),z=stick.y+(key_.up-key_.down),m=hypot(x,z);if(m>1){x/=m;z/=m;m=1;}const run=runK||runB,want=m<.08?0:run?6.6:m<.62?1.7:3.4,wx=-sin(camH)*z+cos(camH)*x,wz=-cos(camH)*z-sin(camH)*x,k=1-exp(-9*dt);
 if(want){const h=atan2(-wx,-wz);S.h+=wrap(h-S.h)*(1-exp(-11*dt));if(footT<0&&camMode!=2){const d=wrap(S.h-camH);if(abs(d)<2.2)camH+=d*(1-exp(-(run?1.3:.8)*dt));}if(camMode==2&&footT<0)camH-=x*.9*dt*m;}
 const q=m>.08?want/m:0;S.vx=lerp(S.vx,wx*q,k);S.vz=lerp(S.vz,wz*q,k);const n=max(1,ceil(hypot(S.vx,S.vz)*dt/.12)),ox=S.x,oz=S.z;for(let i=0;i<n;i++)stride(S.vx*dt/n,S.vz*dt/n);
 const g=groundY(S.x,S.z,S.y-.4);if(S.y>g+.06){S.vy-=20*dt;S.y=max(g,S.y+S.vy*dt);if(S.y==g)S.vy=0;}else{S.y=lerp(S.y,g,1-exp(-22*dt));S.vy=0;}
 S.vf=hypot(S.x-ox,S.z-oz)/max(dt,.001);S.nr=road(S.x,S.z,S.y);}
function stride(dx,dz){const l=hypot(dx,dz);if(l<1e-6)return;const okay=(x,z)=>{const g=groundY(x,z,S.y-.4),h=groundY(x+dx/l*.3,z+dz/l*.3,S.y-.4);return h-S.y<.62&&g-S.y<.62&&S.y-g<1.6&&S.y-h<1.6;};
 if(okay(S.x+dx,S.z+dz)){S.x+=dx;S.z+=dz;}else if(okay(S.x+dx,S.z))S.x+=dx;else if(okay(S.x,S.z+dz))S.z+=dz;else{S.vx=S.vz=0;}
 const r=.36,push=(nx,nz,d)=>{S.x+=nx*d;S.z+=nz*d;};
 for(let k=0;k<2;k++)walls(S.x,S.z,(s,i)=>{const t0=tileAt(S.x,S.z);if(!t0||S.y>s[i+7]||S.y<s[i+6]-3)return;const ax=s[i]+t0.ox,az=s[i+1]+t0.oz,L=hypot(s[i+2]-s[i],s[i+3]-s[i+1])||1,ux=(s[i+2]-s[i])/L,uz=(s[i+3]-s[i+1])/L,px=S.x-ax,pz=S.z-az,t=px*ux+pz*uz,q=clamp(t,0,L),ex=px-ux*q,ez=pz-uz*q,d=hypot(ex,ez);if(d>=1)return;const sd=px*s[i+4]+pz*s[i+5];if(q!=t||sd>0){if(d<r&&d>1e-4)push(ex/d,ez/d,r-d);}else if(sd>-1)push(s[i+4],s[i+5],r-sd);});
 const solid=(x,z,c,s,w,d)=>{const X=S.x-x,Z=S.z-z,lx=X*c-Z*s,lz=X*s+Z*c,a=w+r-abs(lx),b=d+r-abs(lz);if(a<=0||b<=0)return false;if(a<b){const q=Math.sign(lx)||1;push(q*c,-q*s,a);}else{const q=Math.sign(lz)||1;push(q*s,q*c,b);}return true;};
 for(const q of streets.boxes(S.x,S.z,4))if(abs(S.y-q.y)<1.8)solid(q.x,q.z,q.c,q.s,.9,q.l);
 for(const c of streets.TR)if(c.e&&abs(c.x-S.x)<6&&abs(c.z-S.z)<6&&abs(c.y-S.y)<2)if(solid(c.x,c.z,cos(c.h),sin(c.h),.92,streets.LEN[c.kind]/2)&&c.v>3){S.shake=.5;thud(.5);c.v*=.3;}}
const fM=new THREE.Matrix4(),fQ=new THREE.Quaternion(),fU=new THREE.Vector3(0,1,0),fA=new THREE.Vector3(),fB=new THREE.Vector3();
function figure(dt){const w=people.me;w.m.visible=!!S.foot&&playing&&camMode!=2;if(!S.foot)return;const v=S.vf||0,p0=stepP;stepP+=dt*v*3.9/(1+v*.17);if(v>.6&&floor(stepP/PI)!=floor(p0/PI))burst(v>5?900:620,v>5?.16:.09,.06);if(!w.m.visible)return;w.pose(stepP,clamp((v-2.6)/3.4,0,1),min(1,v/1.3));fQ.setFromAxisAngle(fU,S.h);w.m.setMatrixAt(0,fM.compose(fA.set(S.x,S.y+.03,S.z),fQ,fB.set(1.04,1.04,1.04)));w.m.instanceMatrix.needsUpdate=true;}
function seat(){if(S.foot){S.foot=false;S.own=null;document.body.classList.remove('foot');}while(stood.length)scrap(stood[0]);PK.length=0;S.ease=0;show('door',false);}

// ---------- frame
let last=0,TT=0,tileT=0,acc=0,ft=16,ftN=0,tier=0,holdOn=false;const waterCopy=waterN;
function cull(){for(const t of T.values())for(const m of t.m||[])if(m.userData.far){const c=m.boundingSphere.center;m.visible=hypot(c.x+t.ox-S.x,c.z+t.oz-S.z)<m.userData.far+m.boundingSphere.radius*(tier?0:.5);}}
function sim(dt){if(S.foot){walk(dt);streets.traffic(dt,PK);return;}if(nav.auto){if(key_.up||key_.down||key_.left||key_.right||key_.hand)nav.setAuto(false,'Self-driving is off');else ctl=nav.pilot(dt);}if(!nav.auto)ctl=key_;acc+=dt;let n=0;while(acc>1/120&&n++<12){step(1/120);acc-=1/120;}streets.traffic(dt,PK);nav.update(dt);}
function update(dt){TT+=dt;const wait=playing&&!tileAt(S.x,S.z)?.solid;if(wait!=holdOn){holdOn=wait;show('hold',wait);}if(playing&&!paused&&!wait){for(let i=0;i<fast;i++)sim(dt);people.update(min(.1,dt*fast));streets.draw();}
 const K=S.foot?S.own:S;figure(dt);if(playing&&!paused)doorway(dt);car.position.set(K.x,K.y,K.z);const n=groundY(K.x-sin(K.h)*1.3,K.z-cos(K.h)*1.3,K.y+.3),m=groundY(K.x+sin(K.h)*1.3,K.z+cos(K.h)*1.3,K.y+.3),sl=abs(n-m)<1.4?atan2(n-m,2.6):0;S.tilt=lerp(S.tilt||0,sl,1-exp(-14*dt));car.rotation.set(S.foot?K.tilt??=sl:S.tilt-(S.sunk?min(.5,S.sunk*.4):0),K.h,0,'YXZ');carBody.rotation.set(S.pitch,0,S.roll);for(const w of wheels){w.g.rotation.y=w.front?S.steer*.42:0;w.w.rotation.x=-(S.spin||0);}
 camera(dt);sky.position.copy(cam.position);skyU.uT.value=TT;waterN.offset.set(TT*.012,TT*.021);far.position.set(S.x,S.y-26,S.z);
 const sx=round(S.x/4)*4,sz=round(S.z/4)*4;sun.target.position.set(sx-sin(camH)*45,round(S.y/4)*4,sz-cos(camH)*45);sun.position.copy(sun.target.position).add(new V3(SUN.x,.34,SUN.z).normalize().multiplyScalar(330));
 if((tileT-=dt)<0&&W.url){tileT=.4;if(playing)stream();cull();}{const t=performance.now();while(jobs.length&&performance.now()-t<(touch?5:7))jobs.shift()();}if(playing){hud(dt);sound();}}
function frame(t){requestAnimationFrame(frame);if(window.__stop)return;const raw=t-last;last=t;const dt=clamp(raw/1000,.001,.05);if(!playing&&!T.size)return;if(!playing){return;}update(dt);filmFrame();comp.render();if(raw<200){ft=lerp(ft,raw,.05);if(++ftN>90){ftN=0;const d=dpr;if(ft>24&&dpr>.75)dpr*=.85;else if(ft>27&&tier<2){tier++;if(tier==1){sun.shadow.mapSize.setScalar(1024);sun.shadow.map?.dispose();sun.shadow.map=null;}else{bloom.enabled=false;people.P.forEach((p,i)=>{if(i%2)p.off=1;});}}else if(ft<14&&dpr<min(devicePixelRatio,1.6)&&up++<3)dpr*=1.1;if(d!=dpr)size();}}}
let up=0;const far=new THREE.Mesh(new THREE.CircleGeometry(9000,48).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x6b625c,roughness:1}));far.renderOrder=-9.5;scene.add(far);
async function boot(){const g=await Promise.all([fetch('car.json?v=4').then(r=>r.json()).then(s=>{const q=atob(s),b=new Uint8Array(q.length);for(let i=0;i<q.length;i++)b[i]=q.charCodeAt(i);return new GLTFLoader().parseAsync(b.buffer,'');}),...['400 40px Shrikhand','600 40px "Barlow Condensed"','700 40px "Barlow Condensed"'].map(f=>document.fonts.load(f).catch(()=>0))]);glb=g[0].scene;glb.children.forEach(o=>o.position.set(0,0,0));buildCar();
 TG={crown:LK.leafCrown(false,touch?26:40,1.6),leaf:LK.leafMaterial(),bark:new THREE.MeshStandardMaterial({color:0x4a3830,roughness:1}),trunk:new THREE.CylinderGeometry(.13,.26,4.8,6).translate(0,2.4,0)};
 const moving=[];nav=createNav({W,S,scene,H,surf,wallDist,net,note,chime,side,find,far:(x,z,k)=>floor((x+W.fx)/W.ts)+W.X+','+(floor((z+W.fy)/W.ts)+W.Y)!=k,TR:moving,cars:moving,onPick(){if(S.foot){if(boxDist(S.own)>30)bring();getIn({own:1});}},onAuto:on=>{show('fast',on);if(!on)setFast(1);},onPlace:(x,z,y,h)=>{Object.assign(S,{x,z,y,h,vx:0,vz:0,vy:0,yaw:0,sunk:0});camSnap=true;},onOpen:o=>{paused=o;for(const k in key_)key_[k]=0;if(ac)o?ac.suspend():ac.resume();}});
 streets=createStreets({S,scene,LK,glb,H,surf,nav,wallDist,road,hit,ready:(x,z)=>!!tileAt(x,z)?.solid,touch,side,wet:wetAt});people=createPeople({H,scene,S,nearRoad:nav.walkway,wallDist,TR:streets.TR,count:touch?64:130,sound:()=>0});streets.people=people.P;moving.push(...streets.TR);
 const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:touch?2:4});comp=new EffectComposer(renderer,rt);comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.34,.65,1.05);comp.addPass(bloom);film=new ShaderPass(LK.filmShader);comp.addPass(film);setTime(false);size();addEventListener('resize',size);
 window.W_={getOut,getIn,useDoor,findCar,bring,boxDist,PK,stood,stick,foot(o){if('run'in o)runK=o.run;if('h'in o)camH=o.h;},get nav(){return nav;},get streets(){return streets;},get people(){return people;},get left(){return left;},setFast,find,wallDist,get film(){return film;},get comp(){return comp;},get bloom(){return bloom;},S,T,W,jobs,key_,update,scene,cam,renderer,go,stats,road,groundY,H,wetAt,WK,setTime,render(){filmFrame();comp.render();},snap(){camSnap=true;},cull,stream,get camMode(){return camMode;},set camMode(v){camMode=v;}};
 busy(false);$('msg').textContent='';requestAnimationFrame(t=>{last=t;frame(t);});const h=location.hash.slice(1).split('/');if(h.length>1&&isFinite(h[0])&&isFinite(h[1])&&abs(h[0])<80&&abs(h[1])<=180){let n='Here';try{n=decodeURIComponent(h[2]||'Here').slice(0,60);}catch{}$('last').hidden=false;$('last').textContent='Drive in '+n;$('last').onclick=()=>go(n,+h[0],+h[1],/^[a-z]{2}$|^-$/.test(h[3])?h[3]:'');}
 {const q=(new URLSearchParams(location.search).get('q')||'').trim().slice(0,120);if(q&&h.length<2){$('q').value=q;$('form').requestSubmit();}}}
busy(true);boot().catch(e=>{console.error(e);fail('Could not load. Reload to try again.');});
