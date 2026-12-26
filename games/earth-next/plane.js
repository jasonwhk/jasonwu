// The airplane: take off from any street, fly over the city, fly to any place on earth and land again.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as LA from './land.js?v=28';
import {arc,course,rad,km,checkpoints,line,nearLine,picture,mini,icon} from './flight.js?v=28';
const $=id=>document.getElementById(id),{PI,sin,cos,atan2,asin,hypot,min,max,abs,exp,floor,round,sqrt,log2}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),RAD=PI/180;
// speeds in m/s; a flight of more than HOP metres is a trip with checkpoints, flown the whole way
const SLOW=30,CRUISE=62,FAST=135,CEIL=2600,HOP=15000,NEAR=3600,WARP={1:135,2:270,4:540,99:1500},PASS={1:105,2:150,4:210,99:220};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;},KEY='city-flight';
// daylight on a long flight, as parts of 1600 km
const DAY=[[.4,'day'],[.55,'dusk'],[.72,'night'],[.82,'dawn'],[1,'day']];

// ---------- the machine: a small float plane, nose towards -z, floats at y=0
function build(paint,glow){const g=new THREE.Group(),M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o}),skin=(m,k)=>{worn(m,k);return m;},cream=skin(M('#f2e8d8',{metalness:.15,roughness:.42}),1),dark=M('#23202a'),glass=M('#16202c',{metalness:.7,roughness:.12,envMapIntensity:1.8});
 const add=(m,...G)=>{const q=new THREE.Mesh(mergeGeometries(G.map(x=>{const y=x.index?x.toNonIndexed():x;for(const k of Object.keys(y.attributes))if(!/^(position|normal|uv)$/.test(k))y.deleteAttribute(k);return y;})),m);q.castShadow=true;g.add(q);return q;};
 // a round body with changing width and height: [z, half width, half height, middle]
 const loft=(R,n=18)=>{const p=[],u=[],I=[];R.forEach(([z,w,h,y],i)=>{for(let j=0;j<=n;j++){const a=j/n*2*PI,c=cos(a),s=sin(a);p.push(Math.sign(c)*abs(c)**.8*w,y+Math.sign(s)*abs(s)**.8*h,z);u.push(j/n,i/R.length);}});for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,a+1,b,a+1,b+1,b);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));q.setIndex(I);q.computeVertexNormals();return q;};
 // a wing: an airfoil drawn out sideways, getting narrower; x0…x1, chord c0…c1, front edge z0…z1, height y0…y1
 const wing=(x0,x1,c0,c1,z0,z1,y0,y1,t=.13)=>{const F=[[0,0],[.04,.35],[.15,.8],[.35,1],[.7,.6],[1,.04],[.7,-.1],[.35,-.3],[.12,-.35],[.03,-.2]],p=[],I=[],n=F.length;for(const[x,c,z,y]of[[x0,c0,z0,y0],[x1,c1,z1,y1]])for(const[a,b]of F)p.push(x,y+b*t*c,z+a*c);const f=x1>x0;const tri=(a,b,c)=>f?I.push(a,b,c):I.push(a,c,b);for(let i=0;i<n;i++){const j=(i+1)%n;tri(i,i+n,j);tri(j,i+n,j+n);}for(let i=1;i<n-1;i++){tri(0,i,i+1);tri(n,n+i+1,n+i);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));q.setIndex(I);const o=q.toNonIndexed();o.computeVertexNormals();return o;};
 const bar=(a,b,r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),q=new THREE.CylinderGeometry(r,r,d.length(),7);q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));q.translate(...A.add(B).multiplyScalar(.5).toArray());return q;};
 add(paint,loft([[-2.95,.3,.3,1.95],[-2.9,.52,.54,1.95],[-2.5,.62,.64,1.95],[-1.7,.66,.68,1.97],[-1,.68,.72,2],[.9,.66,.72,2.02],[2.2,.46,.52,2.1],[3.7,.22,.28,2.22],[4.5,.07,.12,2.3]]));
 // tail
 add(paint,(()=>{const q=wing(0,1.75,1.45,.75,0,.65,0,0,.07);q.rotateZ(PI/2);q.translate(0,2.3,3.15);return q;})());
 add(cream,wing(0,2.15,1.05,.7,3.55,3.8,2.35,2.35,.09),wing(0,-2.15,1.05,.7,3.55,3.8,2.35,2.35,.09));
 // the wing on top, with coloured tips
 add(cream,wing(0,4.3,1.75,1.65,-1.35,-1.3,2.98,3.12),wing(0,-4.3,1.75,1.65,-1.35,-1.3,2.98,3.12));
 add(paint,wing(4.3,5.9,1.66,1.1,-1.3,-1.05,3.12,3.2),wing(-4.3,-5.9,1.66,1.1,-1.3,-1.05,3.12,3.2));
 // cabin
 add(glass,loft([[-1.75,.3,.1,2.55],[-1.2,.56,.42,2.62],[-.6,.6,.46,2.66],[.7,.58,.44,2.66],[1.5,.3,.16,2.6]],14));
 add(cream,loft([[-2.62,.63,.65,1.95],[-2.5,.65,.67,1.95],[-2.3,.66,.68,1.96],[-2.2,.64,.66,1.96]]));
 // struts and floats
 const S=[];for(const s of[-1,1])S.push(bar([s*.6,1.7,-.7],[s*3,3.02,-.75],.045),bar([s*.6,1.7,-.1],[s*3,3.02,0],.04),bar([s*.45,1.5,-1.4],[s*1.25,.62,-1.5],.05),bar([s*.45,1.5,.8],[s*1.25,.62,.9],.05),bar([s*.45,1.5,.8],[s*1.25,.62,-1.5],.035));S.push(bar([-1.25,.6,-1.5],[1.25,.6,-1.5],.04),bar([-1.25,.6,.9],[1.25,.6,.9],.04));add(dark,...S);
 add(cream,...[-1,1].map(s=>loft([[-3.3,.04,.05,.62],[-3,.22,.2,.48],[-2.2,.34,.3,.36],[-.6,.36,.34,.34],[.4,.34,.3,.38],[2.2,.16,.16,.52],[2.7,.04,.05,.58]],12).translate(s*1.25,0,0)));
 // exhaust, a pipe that feels for the wind, an aerial, steps, cleats and the number
 add(M('#5a5148',{metalness:.8,roughness:.45}),...[-1,1].flatMap(s=>[bar([s*.42,1.45,-2.2],[s*.62,1.3,-1.75],.055),bar([s*.62,1.3,-1.75],[s*.66,1.27,-1.35],.06)]));add(dark,bar([-3.6,3,-1.25],[-3.6,2.86,-1.75],.022),bar([0,3.1,.6],[0,3.62,.85],.016),bar([0,3.62,.85],[0,3.02,3.9],.007),...[-1,1].flatMap(s=>[bar([s*.62,1.15,-.5],[s*.95,1.15,-.5],.022),bar([s*1.25,.7,-2.7],[s*1.25,.82,-2.7],.03),bar([s*1.25,.55,2.55],[s*1.25,.34,2.75],.04)]),...[-2.55,2.55].map(x=>new THREE.BoxGeometry(.05,.05,.35).translate(x,2.95,.32)));
 {const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d');q.font='700 190px "Barlow Condensed",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#1d1a24';q.fillText('ACM 07',256,136,480);q.globalCompositeOperation='destination-out';for(let i=0;i<260;i++){q.globalAlpha=Math.random()*.5;q.fillRect(Math.random()*512,Math.random()*256,Math.random()*12,1.5);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false});const w=new THREE.PlaneGeometry(2.1,.95).rotateX(-PI/2).rotateZ(-.028).translate(-2.7,3.262,-.52);g.add(new THREE.Mesh(w,m));for(const s of[-1,1])g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.15,.5).rotateY(s*PI/2).rotateY(s*-.1).translate(s*.545,2.12,1.75),m));}
 // propeller
 const prop=new THREE.Group();prop.position.set(0,1.95,-3.05);const pb=new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(.17,2.3,.05),new THREE.BoxGeometry(2.3,.17,.05)]),dark),nose=new THREE.Mesh(new THREE.ConeGeometry(.24,.5,14).rotateX(-PI/2),cream),disc=new THREE.Mesh(new THREE.CircleGeometry(1.2,28),new THREE.MeshBasicMaterial({color:'#fff1dc',transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}));prop.add(pb,nose,disc);g.add(prop);
 // lights at the tips, red to the left and green to the right
 for(const[x,c]of[[-5.9,'#ff2a2a'],[5.9,'#2aff6a']]){const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(c).multiplyScalar(1.6),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));l.position.set(x,3.25,-.6);l.scale.setScalar(.7);g.add(l);}
 g.userData={prop,pb,disc};g.rotation.order='YXZ';return g;}

// sheet metal: seams between the panels, rivets along them, scuffs and streaks of oil and soot drawn out by the wind
function worn(m,k){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO,vON;float pH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pH(i),pH(i+vec2(1,0)),f.x),mix(pH(i+vec2(0,1)),pH(i+vec2(1,1)),f.x),f.y);}
float seam(float x,float w){float d=abs(fract(x)-.5),f=max(fwidth(x),1e-4);d=.5-d;float a=max(w,f*.8);return(1.-smoothstep(a*.6,a,d))*min(1.,w/a*1.6);}float gSeam,gWear;`)
 .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 a=abs(vON);bool top=a.y>max(a.x,a.z*.6);vec2 q=top?vO.xz:vO.yz;vec2 c=top?vec2(q.x/.78+.5,q.y/.56+.13):vec2(q.x/.52+.2,q.y/.71+.4);
 gSeam=max(seam(c.x,.011),seam(c.y,.014));vec2 rv=vec2(q.x,q.y)*11.;vec2 rf=fract(rv)-.5;float edge=max(1.-smoothstep(.03,.055,abs(.5-abs(fract(c.x)-.5))),1.-smoothstep(.03,.07,abs(.5-abs(fract(c.y)-.5))));float riv=edge*(1.-smoothstep(.1,.2,length(rf)))*(1.-smoothstep(.1,.45,fwidth(rv.x)+fwidth(rv.y)));
 float st=pN(vec2(q.x*9.,q.y*.7))*pN(vec2(q.x*31.,q.y*1.9+7.)),bl=pN(q*2.3+3.);gWear=smoothstep(.28,.62,st)*.55+smoothstep(.62,.9,bl)*.35;float soot=smoothstep(-2.4,-1.2,vO.z)*(1.-smoothstep(-1.2,2.2,vO.z))*smoothstep(2.0,1.45,vO.y)*step(abs(vO.x),.9)*.5;
 diffuseColor.rgb*=(1.-.62*gSeam)*(1.-.3*riv)*(1.-.26*gWear)*(.94+.1*pH(floor(c)))*(1.-soot*(.4+.6*st));}`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.3*gWear+.3*gSeam,.05,1.);');};m.customProgramCacheKey=()=>'worn'+k;}
export function createPlane(X){const{W,S,T,scene,touch,key_,stick,nav,streets,H,wetAt,level,walls,surf,long,toW,toU,lat,lon,mx,my,note,chime,show,thud,go,fogBase}=X;
 let on=false,phase='',t=0,v=0,bank=0,pitch=0,dest=null,auto=false,ground=false,L=null,spin=0,bumpT=0,moving=false,fast=0,slow=0,told=false,hudT=0,shown='',warn=0,circ=0,calm=0,Tr=null,aim=null,warp=1,saveT=0,miniT=0,townT=0,shifting=false,plan=0,town='';const TW=new Map();
 let g=null,coat=null;const blob=new THREE.Mesh(new THREE.PlaneGeometry(13,10).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:X.glow,color:0,transparent:true,depthWrite:false}));blob.renderOrder=3;blob.visible=false;scene.add(blob);
 const fx=()=>-sin(S.h),fz=()=>-cos(S.h);
 // ---------- the land further out: map squares of about six kilometres, painted flat, under and beyond the real streets
 const C=new Map();let cbusy=0,cgen=0;const N=touch?64:128;
 const cell=(x,z)=>[floor((W.X+(x+W.fx)/W.ts)/4),floor((W.Y+(z+W.fy)/W.ts)/4)];
 const org=c=>[(c.x*4-W.X)*W.ts-W.fx,(c.y*4-W.Y)*W.ts-W.fy];
 function carpetH(x,z){const[a,b]=cell(x,z),c=C.get(a+','+b);if(!c?.h)return null;const[ox,oz]=org(c),u=clamp((x-ox)/W.ts/4*N,0,N-.001),w=clamp((z-oz)/W.ts/4*N,0,N-.001),i=floor(u),j=floor(w),k=j*(N+1)+i,p=u-i,q=w-j;return lerp(lerp(c.h[k],c.h[k+1],p),lerp(c.h[k+N+1],c.h[k+N+2],p),q);}
 function carpet(){const la=min(14,9000/max(1,v)),ax=S.x+S.vx*la,az=S.z+S.vz*la,[a,b]=cell(ax,az),side=W.ts*4;for(const c of C.values()){const[ox,oz]=org(c),d=hypot(ox+side/2-S.x,oz+side/2-S.z);if(d>side*2.4){C.delete(c.k);free(c);}}
  let best=null,bd=1e9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=a+i,y=b+j,k=x+','+y;if(y<0||y>4095)continue;const o=C.get(k);if(o&&!(o.st=='err'&&performance.now()>o.again))continue;const[ox,oz]=org({x,y}),d=hypot(ox+side/2-ax,oz+side/2-az);if(d<bd){bd=d;best={k,x,y,n:o?.n||0};}}
  if(best&&cbusy<(v>300?4:2)){const c=best,my_=cgen;C.set(c.k,c);cbusy++;long({carpet:[((c.x%4096)+4096)%4096,c.y,touch?512:1024,X.soil(),N,LA.treeLine(lat((c.y+.5)/4096))]}).then(r=>{cbusy--;if(my_!=cgen||C.get(c.k)!=c){r?.img.close();return;}if(!r){c.st='err';c.n++;c.again=performance.now()+2000*c.n;return;}lay(c,r);});}
  // where the real squares stand, the painted land makes room
  for(const c of C.values())if(c.m)for(let j=0;j<4;j++)for(let i=0;i<4;i++){const q=T.get(c.x*4+i+','+(c.y*4+j));c.mask[j*4+i]=q?.solid?1:0;}}
 function lay(c,r){c.h=r.h;c.low=r.h.reduce((a,b)=>min(a,b),1e9);const s=W.ts*4,E=4*N,V=(N+1)**2+E*2,P=new Float32Array(V*3),U=new Float32Array(V*2),I=[];for(let j=0,k=0;j<=N;j++)for(let i=0;i<=N;i++,k++){P.set([i/N*s,r.h[k]-2,j/N*s],k*3);U.set([i/N,j/N],k*2);if(i<N&&j<N)I.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);}
  // a hem all around, so that no gap shows where two squares meet
  {const at=(j,i)=>j*(N+1)+i,R=[];for(let i=0;i<N;i++)R.push(at(0,i));for(let i=0;i<N;i++)R.push(at(i,N));for(let i=N;i>0;i--)R.push(at(N,i));for(let i=N;i>0;i--)R.push(at(i,0));const o=(N+1)**2;R.forEach((k,i)=>{for(const[b,dy]of[[0,0],[1,70]]){const v=o+i*2+b;P.set([P[k*3],P[k*3+1]-dy,P[k*3+2]],v*3);U.set([U[k*2],U[k*2+1]],v*2);}const a=o+i*2,b=o+(i+1)%E*2;I.push(a,b,a+1,b,b+1,a+1,a,a+1,b,b,a+1,b+1);});}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('uv',new THREE.BufferAttribute(U,2));{const n=new Int8Array(V*3);for(let k=0;k<V;k++)n[k*3+1]=127;q.setAttribute('normal',new THREE.BufferAttribute(n,3,true));}q.setIndex(V>65535?new THREE.BufferAttribute(new Uint32Array(I),1):I);const x=new THREE.Texture(r.img);x.flipY=false;x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;x.onUpdate=()=>{r.img.close();x.onUpdate=null;};x.needsUpdate=true;
  const y=new THREE.DataTexture(r.x,256,256);y.minFilter=THREE.LinearMipmapLinearFilter;y.magFilter=THREE.LinearFilter;y.generateMipmaps=true;y.anisotropy=4;y.needsUpdate=true;c.aux=r.x;{const la=lat((c.y+.5)/4096),t=LA.treeLine(la);c.tree=t-(W.e0||0);c.fir=h=>clamp((abs(la)-42)/22+(h+(W.e0||0)-500)/900,.12,.96);}
  c.mask=new Float32Array(16);c.s0=s;const m=new THREE.MeshStandardMaterial({map:x,roughness:1});m.onBeforeCompile=s=>{s.uniforms.uM={value:c.mask};s.uniforms.tX={value:y};s.uniforms.tW={value:X.waves};s.uniforms.uWo={value:X.waves.offset};Object.assign(s.uniforms,X.season,LA.landU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D tX;uniform float uM[16];uniform float uCov;uniform vec3 uGrass;'+LA.ROCK+LA.WAVES).replace('#include <map_fragment>',`ivec2 kM=ivec2(clamp(vMapUv*4.,0.,3.99));if(uM[kM.y*4+kM.x]>.5)discard;
vec4 aX=texture2D(tX,vMapUv);vec2 nX=(aX.xy*255.-127.5)/127.;vec3 gN=normalize(vec3(nX.x,sqrt(max(.04,1.-dot(nX,nX))),nX.y));float wat=smoothstep(.35,.65,aX.a),wod=smoothstep(.3,.7,aX.b)*(1.-wat);
#include <map_fragment>
Rock rk=rock(vW,gN,.8,.66);float rA=rk.a*(1.-wat),k2=rk.s;vec3 gr=diffuseColor.rgb*(1.+k2*.35)*uGrass;gr=mix(gr,gr*vec3(.42,.5,.42)*(1.+k2*.9),wod);gr=alp(gr,vW,k2);gr=mix(gr,rk.c,rA);
float sn=max(snowAt(vW,gN,k2),uCov*smoothstep(.45,.75,gN.y+k2*.1)*(1.-.45*wod))*(1.-wat);gr=mix(gr,vec3(.8,.84,.91),sn);diffuseColor.rgb=mix(gr,vec3(.1,.145,.21),wat);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.96,.62,sn),.17,wat);').replace('#include <metalnessmap_fragment>','float metalnessFactor=.85*wat;')
   .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);vec2 wX=dFdx(vW.xz),wY=dFdy(vW.xz);vec3 lean=rk.n*(rA*1.15+.2*wod)*(1.-.75*sn);if(wat>.004)lean=mix(lean,waves(vW.xz,length(vViewPosition),wX,wY),wat);'+LA.BEND('lean','1.'));};m.customProgramCacheKey=()=>'carpet';
  c.m=new THREE.Mesh(q,m);const[ox,oz]=org(c);c.m.position.set(ox,0,oz);c.m.renderOrder=6;c.m.matrixAutoUpdate=false;c.m.updateMatrix();c.x_=x;c.y_=y;scene.add(c.m);c.st='ok';}
 // the origin has moved: the painted land stays where it is on the globe
 function relay(){for(const c of C.values())if(c.m){const[ox,oz]=org(c),k=W.ts*4/c.s0;c.mask.fill(0);c.m.scale.set(k,1,k);c.m.position.set(ox,0,oz);c.m.updateMatrix();}wood.clear();}
 const wood=LA.createForest({scene,touch,season:X.season,W,C,org,N,gy:(x,z)=>{const q=X.tileAt(x,z);return q?.HG&&q.o?H(x,z):carpetH(x,z);}});
 function free(c){if(!c.m)return;scene.remove(c.m);c.m.geometry.dispose();c.m.material.dispose();c.x_.dispose();c.y_.dispose();c.m=c.aux=null;wood.forget(c);}
 function strip(){cgen++;for(const c of C.values())free(c);C.clear();}
 const low=()=>{let y=1e9;for(const c of C.values())if(c.low<y)y=c.low;return y;};
 // the ground or the water under a point
 function gy(x,z){const q=X.tileAt(x,z);if(q?.HG&&q.o){const h=H(x,z);return wetAt(x,z)?level(q,h):h;}return carpetH(x,z)??(ground?S.y:min(S.y,X.last??0));}

 // ---------- up and away
 const legs=o=>{document.body.classList.toggle('fly',o);for(const i of['stick','fastB','slowB'])show(i,o);document.body.classList.remove('airtrip','selfair','bound');show('fast',false);if(!o){fast=slow=0;for(const i of['fastB','slowB'])$(i).classList.remove('on');stick.x=stick.y=0;}};
 function begin(){if(!g){coat=X.paint().clone();coat.side=THREE.FrontSide;worn(coat,2);g=build(coat,X.glow);scene.add(g);}coat.color.copy(X.paint().color);on=S.plane=S.fly=true;S.nr=null;S.wet=false;g.visible=blob.visible=true;X.car().visible=false;legs(true);bank=pitch=0;ground=false;L=null;X.snap();$('door').textContent='Land';show('door',true);$('street').firstChild.textContent='In the air';X.street('');}
 function launch(){if(on||moving||S.deep||S.foot||S.sunk)return false;const trip=X.trip(),was=trip.on;if(trip.live)trip.leave();nav.setAuto(false);nav.stop();X.setFast(1);begin();phase='up';t=0;v=max(9,abs(S.vf||0)*.8);auto=false;dest=null;thud(.5);if(!told||was){told=true;note('Up you go',was?'Your road trip waits. Carry on with it from Go to.':touch?'Stick: up climbs, down dives, sideways turns':'Up climbs, down dives, left and right turn. Shift is faster, Space slower',5);}return true;}
 // back to being a car, on the street where the plane has come down
 function end(){if(!on)return;if(Tr){save();Tr=null;show('over',false);document.body.classList.remove('tripping');}aim=null;mark_(1);on=S.plane=S.fly=false;phase='';auto=false;dest=null;legs(false);if(g)g.visible=false;blob.visible=false;X.car().visible=true;X.fog(null);panel(false);$('auto').classList.remove('on');S.shake=0;S.vy=S.roll=S.pitch=S.yaw=S.steer=S.slip=0;X.snap();}
 function settle(q,sp=0){const e=q.e,A=nav.nodes[e.a],B=nav.nodes[e.b],l=e.l||1,ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,o=X.side()*(e.r.o?0:min(e.r.w/4,2.4)),x=q.x-uz*o,z=q.z+ux*o;end();X.onStreet(x,z,surf(e.r,x,z),atan2(-ux,-uz),sp);}
 const spot=(x,z)=>nav.snaps(x,z,e=>e.r.t?1e5:e.r.b?500:e.r.k<2||e.r.k>5||e.r.l?120:0,3).find(q=>!q.e.r.t);
 function land(){if(!on||phase=='down'||moving)return;const near=dest&&hypot(dest.x-S.x,dest.z-S.z)<1500,q=(near&&spot(dest.x,dest.z))||(ground?spot(S.x,S.z):spot(S.x+fx()*250,S.z+fz()*250)||spot(S.x,S.z));
  if(!q||q.d>1400){note('No street down there','Fly closer to land, or set it down on the water',4);return;}
  // glide in along the street, over the roofs first
  const A=nav.nodes[q.e.a],B=nav.nodes[q.e.b],l=q.e.l||1;let ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,flip=false;if(!q.e.r.o&&ux*(q.x-S.x)+uz*(q.z-S.z)<0){ux=-ux;uz=-uz;flip=true;}const o=X.side()*(q.e.r.o?0:min(q.e.r.w/4,2.4)),x=q.x-uz*o,z=q.z+ux*o,y=surf(q.e.r,x,z),d=hypot(x-S.x,z-S.z),up=max(0,S.y-y),c=min(130,40+d*.3);
  const T_=clamp(max(d/50,up/45),3.4,15),k=clamp(v*T_/4.8,25,900);L={q,flip,ux,uz,p:[[S.x,S.y,S.z],[S.x+fx()*k,S.y+min(20,up*.1),S.z+fz()*k],[x-ux*c,y+min(max(40,up*.35),110),z-uz*c],[x,y,z]],T:T_,arrive:near?dest:null};phase='down';t=0;ground=false;if(near)panel(false);for(const c of streets.TR)if(hypot(c.x-x,c.z-z)<14)streets.lose(c);}
 function glide(dt){t+=dt;const k=min(1,t/L.T),u=1-(1-k)**1.6,m=1-u,[a,b,c,d]=L.p,f=i=>m*m*m*a[i]+3*m*m*u*b[i]+3*m*u*u*c[i]+u*u*u*d[i],ox=S.x,oy=S.y,oz=S.z;S.x=f(0);S.y=max(f(1),min(oy,(X.tileAt(S.x,S.z)?.HG?H(S.x,S.z):-1e9)+.1));S.z=f(2);const dx=S.x-ox,dz=S.z-oz,l=hypot(dx,dz);if(l>1e-4&&dt){const h=atan2(-dx,-dz),r=wrap(h-S.h);bank=lerp(bank,clamp(r/dt*.7,-.7,.7)*(1-u*u*u),1-exp(-5*dt));S.h+=r*(1-exp(-9*dt));v=l/dt;pitch=lerp(pitch,u>.93?.1:clamp(atan2(S.y-oy,l),-.6,.3)*.7,1-exp(-6*dt));S.vx=dx/dt;S.vz=dz/dt;}S.vf=v;pose(dt);
  if(k>=1){const q=L.q,at=L.arrive,tr=at&&Tr;if(tr){Tr=null;forgetSaved();show('over',false);document.body.classList.remove('tripping');}let e2=q.e;if(L.flip){const r=nav.nodes[e2.b].out.find(e=>e.b==e2.a&&e.r==e2.r);if(r)e2=r;}thud(.8);settle({...q,e:e2},min(12,v*.6));S.shake=.5;chime();note(at?at.name:'Down safe',at?'You have landed':S.nr?.n||'',4);if(tr)sheet(tr);}}
 const nope=(a,b)=>{if(warn<=0){warn=4;note(a,b,2.5);}};

 // ---------- flying
 function step(dt){if(moving)return;warn-=dt;bumpT-=dt;if(phase=='down'){glide(dt);return;}t+=dt;
  let l=clamp(key_.left-key_.right-stick.x,-1,1),u=clamp(key_.up-key_.down+stick.y,-1,1),want=CRUISE,G=gy(S.x,S.z);const f=fast||X.shiftKey(),s=slow||key_.hand;
  if(auto&&dest&&phase!='up'){if(abs(l)>.35||abs(u)>.35){auto=false;label();note('You’re flying',dest.name+' is still marked',2.6);}else if(aim){[l,u,want]=pilot(G);}else want=FAST;}else if(phase!='up')want=f?FAST:s?SLOW:CRUISE;
  if(phase=='up'){// straight up between the houses first, then forwards
   const k=min(1,t/4.2);v=lerp(v,8+54*k*k,1-exp(-3*dt));pitch=lerp(pitch,.42*(1-k*k*k)+.05,1-exp(-5*dt));bank=lerp(bank,l*.4*k,1-exp(-3*dt));S.vy=lerp(S.vy||0,30*sin(PI*min(1,k*.9+.1)),1-exp(-4*dt));S.y+=S.vy*dt;S.h+=bank*.5*dt;if(k>=1)phase='fly';move(dt,cos(pitch)*v);X.fog(S.y-G);pose(dt);return;}
  if(ground){// on the water or in a field
   want=f||u>.2||auto?48:s||u<-.2?0:v>16?0:0;v+=clamp(want-v,-(s||u<-.2?16:7)*dt,15*dt);bank=lerp(bank,0,1-exp(-6*dt));pitch=lerp(pitch,0,1-exp(-6*dt));S.h+=l*min(1,v/8)*.8*dt;move(dt,v);G=gy(S.x,S.z);if(G-S.y>2.2){bounce(null,G);}else S.y=G;if(v>27&&(u>.2||auto||f)){ground=false;pitch=.22;S.y+=.4;}pose(dt);return;}
  {const r=auto&&(Tr||warp>1)||v>FAST+5?max(26,v*.16,warp>1?60:0):26;v+=clamp(want-v,-max(r,v>FAST+5&&!auto?220:0)*dt,r*dt);}if(Tr)Tr.flown+=v*dt/1000;bank=lerp(bank,l*1.02,1-exp(-3.4*dt));let climb=u*(u>0?.52:.6);const top=S.y-G;if(top>CEIL-300)climb=min(climb,(CEIL-top)/300*.5);pitch=lerp(pitch,climb,1-exp(-2.8*dt));
  S.h+=sin(bank)*.95*min(1.25,72/max(v,40))*dt;S.vy=sin(pitch)*v;S.y+=S.vy*dt;move(dt,cos(pitch)*v);
  G=gy(S.x,S.z);X.last=G;if(S.y<=G+.05){const n=gy(S.x+fx()*8,S.z+fz()*8);if(S.vy<-17||n-G>4)bounce(null,G);else{ground=true;S.y=G;S.vy=0;thud(.7);if(wetAt(S.x,S.z))X.splash();if(!calm){calm=1;note(wetAt(S.x,S.z)?'Splashdown':'Touchdown',touch?'Stick up takes off again':'Up takes off again',3.5);}}}
  X.fog(S.y-G);pose(dt);if(dest)towards(dt);}
 function move(dt,sp){const hit=phase=='fly'&&!auto,n=hit?max(1,Math.ceil(sp*dt/1.6)):1;for(let i=0;i<n;i++){S.x+=fx()*sp*dt/n;S.z+=fz()*sp*dt/n;if(hit&&crash())break;}S.vx=fx()*sp;S.vz=fz()*sp;S.vf=sp;S.spin=0;}
 // houses: bounce off the walls, hop over the roofs
 function crash(){let r=null;for(const o of[2.4,-1.5]){let bd=1e9,b=null;walls(S.x+fx()*o,S.z+fz()*o,(s,i,px,pz)=>{if(S.y>s[i+7]+.2||S.y+2.6<s[i+6])return;const dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],l=hypot(dx,dz)||1,q=((px-s[i])*dx+(pz-s[i+1])*dz)/l,c=clamp(q,0,l),d=hypot(px-s[i]-dx/l*c,pz-s[i+1]-dz/l*c);if(d<bd){bd=d;b=[s[i+4],s[i+5],(px-s[i])*s[i+4]+(pz-s[i+1])*s[i+5],c==q,s[i+7]];}});if(b&&(b[2]>=0?bd<2.2:b[3]&&bd<18)){r=[...b,bd];break;}}
  if(!r)return false;const[nx,nz,sd,,roof]=r;if(roof-S.y<5||sd<-3){S.y=roof+.6;pitch=max(pitch,.18);knock(.35);return false;}const vn=fx()*nx+fz()*nz;S.x+=nx*(2.4-sd);S.z+=nz*(2.4-sd);if(vn<0){const a=fx()-1.7*vn*nx,b=fz()-1.7*vn*nz;S.h=atan2(-a,-b);v=max(SLOW,v*(1+vn*.5));}pitch=max(pitch,.35);knock(1);nope('Bump','Mind the houses');return true;}
 const knock=k=>{if(bumpT<=0){bumpT=.5;thud(k);knocked=k;S.shake=max(S.shake,k);}};
 function bounce(n,G){S.y=G+1.2;pitch=.4;v=max(SLOW,v*.65);ground=false;knock(1);}
 function pose(dt){place_();spin+=dt*(ground&&v<2?9:34);const{prop,pb}=g.userData;prop.rotation.z=spin;pb.visible=true;}
 function place_(){g.position.set(S.x,S.y+(ground&&wetAt(S.x,S.z)?sin(X.time()*1.9)*.07-.25:0),S.z);g.rotation.set(pitch,S.h,bank);}
 // ---------- flying by itself
 function pilot(G){const{x,z,d,cp}=aim,dx=x-S.x,dz=z-S.z;let e=wrap(atan2(-dx,-dz)-S.h),hi=G;for(const q of[300,700,1200,v*3,v*6])hi=max(hi,gy(S.x+fx()*q,S.z+fz()*q));
  if(Tr&&(cp||d>HOP)){// over the checkpoints low and slow enough to see them, in between high and fast
   const last=Tr.cps[Tr.i-1],off_=last&&!last.open?arc(here(),rad(last)).d:1e9,open=!cp||aim.open,edge=open?-1:3400,low_=!open&&d<edge+v*9||off_<2300,alt=hi+(low_?430:900);let w=WARP[warp];if(off_<2300)w=PASS[warp];if(!open)w=min(w,sqrt(PASS[warp]**2+max(0,d-edge)*2*max(20,v*.11)));
   // no faster than the land ahead can be painted
   if(w>150){let r=0;while(r<13500&&carpetH(S.x+fx()*(r+1500),S.z+fz()*(r+1500))!=null)r+=1500;w=min(w,140+r/8);}if(abs(e)>.3)w=min(w,FAST);return[clamp(e*1.7,-1,1),clamp((alt-S.y)/max(70,v*1.2),-.8,1),w];}
  const alt=hi+clamp(d*.16,190,460);if(d<650)circ=1;if(circ&&d<1100)e=wrap(atan2(-dx,-dz)-S.h-1.45*clamp(1-(d-420)/600,0,1));return[clamp(e*1.7,-1,1),clamp((alt-S.y)/max(70,v*1.2),-.8,1),d<1500?46:warp>1?min((Tr?PASS:WARP)[warp],50+(d-1500)*.045):d>5000?FAST:CRUISE];}
 function set(it){let[x,z]=it.lat!=null?toW(mx(it.lon),my(it.lat)):[it.x,it.z];const[u,w]=toU(x,z);return{...it,x,z,lat:it.lat??lat(w),lon:it.lon??lon(u)};}
 const here=()=>{const[u,w]=toU(S.x,S.z);return[lat(w)*RAD,lon(u)*RAD];},herePt=()=>{const[a,b]=here();return{lat:a/RAD,lon:wrap(b)/RAD};};
 const G_={mx,my,lat,lon,long};
 function flyTo(it,was){if(moving)return;if(S.foot)X.pickCar();const d=set(it);if(!on&&!launch()){note('Not from here','Drive out into the open first',4);return;}if(phase=='down')phase='fly';Tr=null;dest=d;auto=true;circ=0;aim=null;label();const D=arc(here(),rad(d)).d;if(D>HOP)embark(was);else note('To '+d.name,'The plane flies by itself. Move the stick to take over.',4.5);}
 // ---------- a long flight: a trip through checkpoints
 const save=()=>{if(!Tr||moving)return;const p=herePt();try{localStorage.setItem(KEY,JSON.stringify({v:1,to:Tr.to,from:Tr.from,flown:Tr.flown,skipped:Tr.skipped,seen:Tr.seen,left:left(),lat:p.lat,lon:p.lon,town}));}catch{}offer();},forgetSaved=()=>{try{localStorage.removeItem(KEY);}catch{}offer();};
 const load=()=>{try{const c=JSON.parse(localStorage.getItem(KEY));return c&&c.v==1&&c.to&&isFinite(c.to.lat)&&isFinite(c.to.lon)&&isFinite(c.lat)&&isFinite(c.lon)?c:null;}catch{return null;}};
 // kilometres still to go, from checkpoint to checkpoint
 const left=()=>{let a=here(),s=0;for(const p of[...Tr.cps.slice(Tr.i),Tr.to]){const b=rad(p);s+=arc(a,b).d;a=b;}return s/1000;};
 async function embark(was,quiet){const a=herePt(),{name,cc,street}=dest,to={name,lat:dest.lat,lon:dest.lon,cc:cc||'',street:street||''},t0=Tr={to,from:was?.from||X.place(),a,cps:[],i:0,flown:was?.flown||0,skipped:was?.skipped||0,seen:was?.seen||[],line:null,busy:true},my_=++plan;t0.line=line([a,to],G_);document.body.classList.add('airtrip');label();if(!quiet)note('To '+name,`${km(left()*1000)}. Looking for checkpoints`,8);let L=[];try{L=await checkpoints(a,to,G_);}catch(e){console.warn('checkpoints',e);}
  t0.busy=false;if(my_!=plan||Tr!=t0)return;for(const c of L){c.u=mx(c.lon);c.v=my(c.lat);}t0.cps=L;t0.line=line([a,...L,to],G_);t0.i=0;pass(true);const n=L.length;if(!quiet)note('To '+name,`${km(left()*1000)}${n?`, ${n} checkpoint${n>1?'s':''}`:''}. ${touch?'Tap':'Press'} 2×, 4× or Max to go faster`,6);save();}
 // checkpoints that already lie behind, when one has flown past by hand
 function pass(){if(!Tr)return;const a=here(),b=rad(Tr.to),d=arc(a,b).d;while(Tr.i<Tr.cps.length&&arc(rad(Tr.cps[Tr.i]),b).d>d+(auto?25000:3000)){Tr.cps[Tr.i].done=1;Tr.i++;}}
 function reach(){const c=Tr.cps[Tr.i],n=Tr.cps.length;c.done=1;Tr.i++;if(!c.open){Tr.seen.push(c.name);if(Tr.seen.length>200)Tr.seen.shift();town=c.name;$('street').lastChild.textContent=c.name;}chime();note(c.name,`Checkpoint ${Tr.i} of ${n}. ${km(left()*1000)} to ${Tr.to.name}`,4.5);save();miniT=0;}
 const mePt=()=>{const p=herePt();return nearLine(Tr.line,mx(p.lon),my(p.lat));};
 function mark_(x){warp=x;document.querySelectorAll('#fast button').forEach(b=>{const o=+b.dataset.x==x;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o);});}
 function sheet(done){const R=done||Tr;if(!R)return;X.pause(true);const box=$('tripL'),H=$('tripH').firstElementChild,l=done?0:left(),close=()=>{show('tripBox',false);X.pause(false);};H.children[0].textContent=done?'You made it to '+R.to.name:'Flying to '+R.to.name;H.children[1].textContent=done?`${km(R.flown*1000)} flown from ${R.from}${R.skipped>1?', '+km(R.skipped*1000)+' skipped':''}.`:`${km(R.flown*1000)} flown, ${km(l*1000)} to go.`;box.textContent='';const cv=document.createElement('canvas');box.append(cv);
  if(!done){box.append(el('h3',R.cps.length?'Checkpoints ahead':R.busy?'Looking for checkpoints':'No checkpoints on this flight'));let a=here(),s=0;[...R.cps.slice(R.i),R.to].forEach((c,j)=>{const b=rad(c);s+=arc(a,b).d;a=b;const r=el('div',null,'row'),t=el('div',c.name),q=el('button','Skip there');t.append(el('span','in '+km(s)));q.type='button';q.setAttribute('aria-label','Skip to '+c.name);q.disabled=s<9000;q.style.opacity=q.disabled?.4:1;q.onclick=()=>{close();skip(R.i+j);};r.append(t,q);box.append(r);});}
  if(R.seen.length){box.append(el('h3','Flown over'));box.append(el('p',R.seen.slice().reverse().join(', ')));}
  $('tripOn').textContent=done?'Look around':'Fly on';$('tripOn').onclick=$('tripX').onclick=close;const E=$('tripEnd');E.hidden=!!done;E.textContent='End the trip';let sure=false;E.onclick=()=>{if(!sure){sure=true;E.textContent='Really end it?';return;}close();forget();forgetSaved();};show('tripBox',true);
  const P=R.line,m=done?{i:P.length-1,u:P.at(-1)[0],v:P.at(-1)[1]}:mePt();picture(cv,P,()=>m,R.cps,long,64);}
 function forget(){if(Tr){save();Tr=null;plan++;show('over',false);document.body.classList.remove('tripping','airtrip');}dest=aim=null;auto=false;mark_(1);label();panel(false);}
 for(const id of['over','tripB'])document.addEventListener('click',e=>{if(on&&Tr&&!moving&&e.target.closest?.('#'+id)){e.stopPropagation();e.preventDefault();$(id).blur();sheet();}},true);
 // the flight that was broken off: from here if the plane is about, otherwise from where it was
 async function resume(){const c=load();if(!c||moving)return;if(X.playing()){flyTo(c.to,c);return;}moving=true;const ok=await go(c.town||'On the way',c.lat,c.lon,'',{h:course(rad(c),rad(c.to)),air:600,sky:1});moving=false;if(!ok)return;up(course(rad(c),rad(c.to)));town=c.town||'';flyTo(c.to,c);}
 const saved=()=>{const c=Tr?null:load();return c?{name:'Carry on flying to '+c.to.name,sub:km((c.left||0)*1000)+' to go',run:resume}:null;};
 function offer(){const c=saved(),b=$('contAir');b.hidden=!c;if(c){b.textContent=c.name+', '+c.sub;b.onclick=resume;}}
 // what lies below, by name
 function below(){const[u,w]=toU(S.x,S.z),n=1024,k=((floor(u*n)%n)+n)%n+','+floor(w*n);if(!TW.has(k)){TW.set(k,[]);const[a,b]=k.split(',').map(Number);long({towns:[10,a,b]}).then(L=>{if(L)TW.set(k,L);else TW.delete(k);});if(TW.size>8)TW.delete(TW.keys().next().value);}let b=null,bs=1;for(const L of TW.values())for(const t of L){const[x,z]=toW(t.u,t.v),q=hypot(x-S.x,z-S.z)/{city:7000,town:4000,village:v>300?0:1800}[t.c];if(q<bs){bs=q;b=t;}}if(b&&b.name!=town){town=b.name;$('street').lastChild.textContent=town;}}
 function label(){$('auto').textContent=auto?'Take over':'Self-fly';$('auto').classList.toggle('on',auto);const f=!!(auto&&dest);show('fast',!!dest);document.body.classList.toggle('bound',!!dest);document.body.classList.toggle('selfair',f);if(!f)mark_(1);}
 function panel(o){show('nav',o);show('auto',o);document.body.classList.toggle('navon',o);shown='';if(!o)$('navA').style.transform='';}
 // where a place on the globe lies from here: exactly when near, otherwise as a direction
 function locate(p){const a=here(),b=rad(p),A=arc(a,b),d=A.d;if(d<HOP){let u=mx(p.lon);const[u0]=toU(S.x,S.z);u+=round(u0-u);const[x,z]=toW(u,my(p.lat));return{x,z,d};}const h=course(a,A.at(min(.5,3e4/d)));return{x:S.x-sin(h)*d,z:S.z-cos(h)*d,d};}
 function towards(dt){const c=Tr?.cps[Tr.i],q=locate(c||dest);aim={...q,cp:!!c,open:c?.open,name:(c||dest).name};const d=aim.d;if(c){const o=locate(dest);dest.x=o.x;dest.z=o.z;}else{dest.x=q.x;dest.z=q.z;}
  if(c&&d<max(c.open?3000:900,v*1.3)){reach();return;}
  if((hudT-=dt)<0){hudT=.15;if(!shown)panel(true);if(Tr&&!auto)pass();const big=d>HOP;$('navA').setAttribute('d','M30 52V12M18 24 30 11l12 13');$('navA').style.transformOrigin='30px 30px';$('navA').style.transform=`rotate(${-wrap(atan2(-(aim.x-S.x),-(aim.z-S.z))-S.h)/RAD}deg)`;const s=[km(d),aim.name,Tr&&c?km(left()*1000)+' to '+dest.name:auto?'The plane flies by itself':dest.hand?'Set it down by hand, not with Land':d<1500?'Press Land to go down here':big?'Self-fly takes you there':'You are flying'].join('|');if(s!=shown){shown=s;const[a,b,e]=s.split('|');$('navD').textContent=a;$('navT').textContent=b;$('navR').textContent=e;}}
  if(!c&&auto&&d<1000){const q=spot(dest.x,dest.z);if(q&&q.d<1400&&X.tileAt(dest.x,dest.z)?.solid)land();else if(X.tileAt(dest.x,dest.z)?.done){nope(dest.name,'There is no street to land on. Take over and set it down on the water.');warn=20;}}}
 // ---------- skipping ahead: the world is taken down here and set up again a little before the checkpoint
 async function skip(i){if(moving||!Tr)return;const tr=Tr,it=tr.cps[i]||tr.to,w=warp,a=here(),b=rad(it),A=arc(a,b),p=A.at(max(0,1-NEAR/A.d)),h=course(p,b),d0=dest,l0=left();plan++;moving=true;
  const land_=ok=>{if(!ok)return false;up(h);tr.cps.forEach((c,k)=>{if(k<i)c.done=1;});tr.i=min(i,tr.cps.length);Tr=tr;tr.busy=false;dest=set({...tr.to});auto=true;circ=0;aim=null;town='';document.body.classList.add('airtrip');label();mark_(w);panel(true);tr.skipped+=max(0,l0-left());save();note(it.name,tr.cps[i]?'Next checkpoint, straight ahead':'Straight ahead',4);return true;};
  // up over the globe and down again, without a cut
  if(X.space()){show('post',false);const ok=await go(it.name,p[0]/RAD,p[1]/RAD,it.cc||'',{h,air:430,at:[it.lat,it.lon],sky:1});moving=false;land_(ok);return;}
  const t0=performance.now(),P=line([{lat:a[0]/RAD,lon:a[1]/RAD},it],G_),cv=$('post').children[1];card(it.name,`Skipping ${km(A.d)}`);const f=()=>{const e=clamp((performance.now()-t0)/2600,0,1)*(P.length-1),k=min(P.length-2,floor(e));return{i:k,u:lerp(P[k][0],P[k+1][0],e-k),v:lerp(P[k][1],P[k+1][1],e-k)};},done=picture(cv,P,f,[],long);
  const ok=await go(it.name,p[0]/RAD,p[1]/RAD,it.cc||'',{h,air:430,at:[it.lat,it.lon]});await new Promise(r=>setTimeout(r,max(0,2800-performance.now()+t0)));done();show('post',false);moving=false;if(!land_(ok))lost();}
 function up(h){begin();phase='fly';t=0;v=CRUISE;S.h=h;S.vy=0;S.vx=fx()*v;S.vz=fz()*v;X.fog(400);place_();}
 function lost(){on||begin();end();X.title();}
 // far from where the city was set up, numbers get coarse and memory fills: move the origin here while flying on
 async function rebase(){if(shifting||moving||phase!='fly'||ground)return;shifting=true;const p=herePt();let r=null;try{r=await X.region(p.lat,p.lon);}catch{}if(!on||moving||phase!='fly'||ground){shifting=false;return;}const had=T.size>0&&v<300;try{if(await X.shift(r,town)){relay();carpet();aim=null;if(dest)panel(true);label();if(had)$('zap')?.animate([{opacity:.85},{opacity:0}],{duration:1400,easing:'ease-out'});if(r?.abroad&&Tr)note(r.country,'You have crossed the border',4);}}finally{shifting=false;}}
 function card(a,b){const p=$('post');p.children[0].textContent=a;p.children[1].style.display='';p.children[2].textContent=b;show('post',true);}
 // the destination on the round map: at the rim while it is further away
 function mark(c,z){if(!aim)return;const dx=aim.x-S.x,dz=aim.z-S.z,d=hypot(dx,dz)||1,k=min(1,130/z/d);c.strokeStyle='#46e6ff';c.lineWidth=4/z;c.setLineDash([8/z,10/z]);c.beginPath();c.moveTo(0,0);c.lineTo(dx*k,dz*k);c.stroke();c.setLineDash([]);c.fillStyle='#46e6ff';c.beginPath();c.arc(dx*k,dz*k,9/z,0,7);c.fill();}
 // ---------- every frame, after the step
 const cp=new THREE.Vector3(),ct=new THREE.Vector3(),cl=new THREE.Vector3(),off=new THREE.Vector3();let roll=0,ca=0;
 function camera(cam,dt,mode,snap,orbit){const k=snap?1:1-exp(-4.2*dt);ca+=wrap(S.h-ca)*k;const a=ca+orbit;g.userData.disc.visible=mode!=2;if(mode==2){g.updateMatrixWorld();cp.set(0,2.95,-1.55).applyMatrix4(g.matrixWorld);ct.set(-sin(orbit)*40,2.2,-1.55-cos(orbit)*40).applyMatrix4(g.matrixWorld);cam.position.copy(cp);cam.up.set(0,1,0).applyQuaternion(g.quaternion);cam.lookAt(ct);cam.up.set(0,1,0);return;}
  const D=(mode?24:15.5)*(cam.aspect<1?1.18:1),cz=mode?8:5.2;cp.set(sin(a)*D,cz-sin(pitch)*D*.55,cos(a)*D);off.y=lerp(off.y,cp.y,k);off.x=cp.x;off.z=cp.z;cam.position.set(S.x+off.x,S.y+off.y,S.z+off.z);const G=gy(cam.position.x,cam.position.z)+2;if(cam.position.y<G)cam.position.y=G;ct.set(-sin(a)*14,1.6+sin(pitch)*9,-cos(a)*14);cl.set(ct.x,lerp(cl.y,ct.y,k),ct.z);roll=lerp(roll,bank*.28*cos(orbit),k);cam.up.set(0,1,0);cam.lookAt(S.x+cl.x,S.y+cl.y,S.z+cl.z);cam.rotateZ(roll);}
 function draw(){if(!on)return;const G=gy(S.x,S.z),h=S.y-G;blob.position.set(S.x,G+.25,S.z);blob.rotation.y=S.h;blob.material.opacity=.6*clamp(1-h/160,0,1);blob.visible=h<160;blob.scale.setScalar(1+h/90);g.visible=true;}
 // what the plane does to the air and the water
 const tip=[new THREE.Vector3(),new THREE.Vector3()];
 function effects(dt,P){if(!g||!on)return;const G=gy(S.x,S.z),h=S.y-G,wet=wetAt(S.x,S.z),bx=-fx(),bz=-fz(),rr=Math.random;g.updateMatrixWorld();
  if(ground&&v>3){const n=min(70,v*2.2);P.rate('float',n,dt,()=>{const s=rr()<.5?-1:1;P.add(wet?'spray':'dust',S.x+cos(S.h)*s*1.3+bx*(1+rr()*2),S.y+.3,S.z-sin(S.h)*s*1.3+bz*(1+rr()*2),fx()*v*.35+cos(S.h)*s*(1+v*.07),wet?1.5+v*.07:.6,fz()*v*.35-sin(S.h)*s*(1+v*.07),1+v*.02);});}
  else if(h<13&&v>24&&phase!='down'&&wet)P.rate('wash',(touch?60:110)*(1-h/13),dt,()=>{const s=rr()<.5?-1:1,k=rr();P.add(k<.6?'spray':'mist',S.x+bx*(1+rr()*5)+cos(S.h)*s*(1+rr()*1.6),G+.3,S.z+bz*(1+rr()*5)-sin(S.h)*s*(1+rr()*1.6),fx()*v*.8+cos(S.h)*s*(3+rr()*3),1.4+rr()*2.4,fz()*v*.8-sin(S.h)*s*(3+rr()*3),1.3);});
  if(phase=='up'&&t<2.6)P.rate('wash',34,dt,()=>{const a=rr()*6.3;P.add(wet?'mist':'dust',S.x+cos(a)*2,G+.4,S.z+sin(a)*2,cos(a)*8,.8,sin(a)*8,1.1);});
  if(knocked>0){P.burst('spark',touch?14:24,S.x+fx()*2,S.y+1.4,S.z+fz()*2,8*knocked,fx()*v*.4,1,fz()*v*.4);P.burst('soot',5,S.x+fx()*2,S.y+1.6,S.z+fz()*2,2,fx()*v*.3,1,fz()*v*.3);knocked=0;}
  // threads of vapour from the tips of the wing in a hard turn, or when it goes fast
  const o=ground||phase!='fly'?0:clamp(abs(bank)*.75-.32+(v-105)/220+abs(pitch)*.2,0,.5);for(const i of[0,1]){tip[i].set(i?5.85:-5.85,3.2,-.1).applyMatrix4(g.matrixWorld);P.trail(i,tip[i].x,tip[i].y,tip[i].z,v>400?0:o);}}
 let knocked=0;
 function tick(){if(moving)return;if(!on){if(!S.deep)carpet();return;}carpet();const D=hypot(S.x,S.z),near_=Tr&&aim&&(aim.d<7000&&!aim.open||Tr.i&&arc(here(),rad(Tr.cps[Tr.i-1])).d<4000);if((D>60000||nav.nodes.length>(touch?45000:90000)&&D>7000)&&(!near_||D>90000))rebase();
  if((townT-=1)<0){townT=4;below();}if(!Tr)return;if((saveT-=1)<0){saveT=20;save();}
  if(!X.trip().ownTime){const k=((Tr.flown+Tr.skipped)/1600)%1;X.mood(DAY.find(d=>k<d[0])[1]);}
  if((miniT-=1)<0){miniT=2;show('over',true);document.body.classList.add('tripping');mini($('over'),Tr.line,mePt(),Tr.cps);}}
 for(const[id,f]of[['fastB',o=>fast=o],['slowB',o=>slow=o]]){const b=$(id),s=o=>{f(o);b.classList.toggle('on',!!o);};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}s(1);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>s(0));b.addEventListener('contextmenu',e=>e.preventDefault());}
 return{get on(){return on;},get moving(){return moving;},get alt(){return S.y-gy(S.x,S.z);},get ground(){return ground;},get bank(){return bank;},get auto(){return auto;},get dest(){return dest;},get phase(){return phase;},get C(){return C;},wood,strip,get v(){return v;},get Tr(){return Tr;},get aim(){return aim;},get shifting(){return shifting;},launch,land,end,step,flyTo,camera,draw,tick,effects,mark,icon,gy,low,skip,rebase,build,sheet,resume,saved,offer,forget,left:()=>Tr?left():0,
  warp(x){if(!dest||moving)return;if(!auto){if(x==1)return;auto=true;circ=0;pass();label();note('Self-flying','Move the stick to take over',2.6);}mark_(warp==x?1:x);},
  self(){if(!dest)return;auto=!auto;circ=0;if(auto)pass();label();note(auto?'Self-flying':'You’re flying',auto?'Move the stick to take over':dest.name+' is still marked',2.6);},
  // on the ground right away, for whatever needs a car now
  drop(){if(!on)return;const q=spot(S.x,S.z);if(q)settle(q);else{end();S.y=S.g=X.groundY(S.x,S.z,S.y);}}};}
