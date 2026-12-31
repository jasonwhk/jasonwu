// Snow: what falls, how it lies (grain, drifts, glints in the sun, soft rims on the eaves) and the tracks that wheels and shoes press into it.
// How much of it lies is weather.P.cov in sky.js; the materials take the pieces of shader from here.
import * as THREE from 'three';
import {relief} from './scans.js?v=58';
const {PI,sin,cos,tan,min,max,exp,hypot,floor,random}=Math,clamp=(v,a,b)=>min(b,max(a,v));

// tSn the scanned relief, uOwn how much lies on the player's own car
export const snowU={tSn:{value:relief('snow')},uOwn:{value:0}};
// GLSL. lie(): lean of the surface (world x and z) and how light it is, at p (world, metres) seen from d metres away; three sizes, so that no pattern repeats.
// glint(): single crystals that flash as the eye moves. dent(): turns a height in metres into a lean
const few=typeof matchMedia!='undefined'&&matchMedia('(pointer:coarse)').matches; // phones: two sizes instead of three
export const SNOW=`uniform sampler2D tSn;
float sH(vec2 p){p=mod(p,1871.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 lie(vec2 p,float d){vec3 a=texture2D(tSn,p/1.9).rgb-.5,b=texture2D(tSn,vec2(p.y,-p.x)/8.3+.37,1.5).rgb-.5,c=${few?'vec3(0.)':'texture2D(tSn,p.yx/53.+.2,3.5).rgb-.5'};float k=exp(-d*.06),m=exp(-d*.012);
 return vec3(vec2(a.r,-a.g)*.75*k+vec2(b.g,b.r)*.6*m+vec2(c.r,-c.g)*1.5*exp(-d*.004),.86+a.b*.22*k+b.b*.24*m+c.b*.24);}
float glint(vec3 p,vec3 v,float d){if(d>26.)return 0.;float s=exp2(floor(log2(max(d,1.6)*.0052)));vec2 q=p.xz/s,c=floor(q);float h=sH(c);q=fract(q)-.5;vec3 e=v/d;return step(.9925,fract(h*61.7+dot(e,vec3(5.1,3.7,4.3))*(1.+h)))*smoothstep(.5,.2,length(q))*smoothstep(26.,9.,d);}
vec3 dent(vec3 n,float h){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),a=cross(Y,n),b=cross(n,X);float D=dot(X,a);vec3 g=sign(D)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(D)*n-clamp(g,-abs(D)*.8,abs(D)*.8)+n*1e-12);}`;
export const WHITE='vec3(.86,.9,.97)';
// the glints take their light from the sun that reaches the place, so none shine in the shade
export const GLINT=(k,p)=>`reflectedLight.directDiffuse*=1.+${k}*7.*glint(${p},vViewPosition,length(vViewPosition));`;

// ---------- on roofs, landmarks, cars, furniture: whatever looks up. k is how much of the snow stays there
export function snowy(m,key,U,{k='1.',from='.12',to='.5',up='normal.y'}={}){const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);Object.assign(s.uniforms,snowU);s.uniforms.uCov=U.uCov;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vUp;varying vec3 vSP;').replace('#include <project_vertex>',`vUp=${up};{vec4 q_=vec4(transformed,1.);
#ifdef USE_INSTANCING
 q_=instanceMatrix*q_;
#endif
 vSP=(modelMatrix*q_).xyz;}
#include <project_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vUp;varying vec3 vSP;uniform float uCov,uOwn;float sK=0.;vec3 sL=vec3(0.);'+SNOW)
   // thin places melt first, in patches and along the rim
   .replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
{float c_=uCov*${k};if(c_>.01&&vUp>0.){sL=lie(vSP.xz,length(vViewPosition));float t_=texture2D(tSn,vSP.xz/3.1+vSP.y*.21).b;sK=smoothstep(.16,.5,c_*1.35*smoothstep(${from},${to},vUp)-(t_-.2)*.62*(1.2-c_*.75))*min(1.,c_*3.);diffuseColor.rgb=mix(diffuseColor.rgb,${WHITE}*sL.z,sK*.97);}}`)
   .replace('#include <lights_physical_fragment>','if(sK>.01){roughnessFactor=mix(roughnessFactor,.8,sK);metalnessFactor*=1.-sK;normal=normalize(mix(normal,normalize(vNormal),sK*.9)+(viewMatrix*vec4(sL.x,0.,sL.y,0.)).xyz*sK*.8);normal=dent(normal,sK*.035*smoothstep(40.,12.,length(vViewPosition)));}\n#include <lights_physical_fragment>')
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+GLINT('sK','vSP'));};const c=m.customProgramCacheKey;m.customProgramCacheKey=()=>key??c.call(m)+'sn'+k;return m;}

// ---------- the rounded rim that hangs over the eaves and lies on the ledges. The worker sends the shape; uv holds metres along it and the height above the roof
export function rim(U){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide}),h={value:0};m.visible=false;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,snowU,{uH:h});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uH;varying vec3 vSP;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y-=uv.y*(1.-uH);vSP=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSP;vec3 sL;'+SNOW).replace('#include <map_fragment>',`sL=lie(vSP.xz+vSP.y,length(vViewPosition));diffuseColor.rgb=${WHITE}*sL.z;`)
   .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(sL.x,0.,sL.y,0.)).xyz*.6);').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+GLINT('1.','vSP'));};
 m.customProgramCacheKey=()=>'rim';m.userData.lie=c=>{m.visible=c>.3;h.value=clamp((c-.25)/.6,0,1);};return m;}

// ---------- rain and snow: boxes of drops that travel with the camera. Snow fills three of them, one inside the other: a few large flakes
// close by, out of focus; the many that one sees; and small ones far out that thicken the air
export function falling(touch,lum){const N=touch?8000:16000,BIG=12,B=new THREE.Vector3(25,17,25),g=new THREE.InstancedBufferGeometry(),a=new Float32Array(N*4);for(let i=0;i<a.length;i++)a[i]=random();
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=0;
 const u={uB:{value:B},uOff:{value:new THREE.Vector3()},uAx:{value:new THREE.Vector3(0,-1,0)},uLen:{value:.4},uSn:{value:0},uIn:{value:-9},uT:{value:0},uPx:{value:.001},uCol:{value:new THREE.Color()},uA:{value:.3},uCar:{value:new THREE.Vector4(0,-1e5,0,0)},uDir:{value:new THREE.Vector3(0,0,-1)}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,uniforms:u,
  vertexShader:`attribute vec4 aS;varying vec2 vC;varying vec4 vF;varying float vA;uniform vec3 uB,uOff,uAx,uDir;uniform vec4 uCar;uniform float uLen,uSn,uT,uPx,uIn;
void main(){vC=position.xy;vF=vec4(0.);float w=aS.w;
 if(uSn>.5){float t=fract(w*37.),k=t<.04?.25:t<.66?1.:3.;vec3 b=uB*k,s=aS.xyz*b+uOff;s.y-=uT*b.y/600.*floor(w*(k>2.?6.:k<.5?90.:22.));
  // every flake sways in its own way, and gusts carry whole swarms along
  s.x+=sin(uT*(.7+w)+w*40.)*.3+sin(uT*.31+aS.z*6.28)*.5*k;s.z+=cos(uT*(.6+w*.8)+w*70.)*.3+cos(uT*.23+aS.x*6.28)*.5*k;
  vec3 q=mod(s,b)-.5*b,v=mat3(viewMatrix)*q;float d=max(.01,-v.z),L=length(q),r=k<.5?.008+.008*fract(w*91.):k<2.?.026+.03*pow(fract(w*91.),2.):.07+.06*fract(w*91.);
  // what comes very close goes out of focus, what is smaller than a dot of the picture grows faint instead
  float bl=.0035*max(0.,1.6/d-1.),R=r+bl,m_=d*uPx*.9,f=R<m_?pow(R/m_,1.3):1.;vF=vec4(clamp(bl/r,0.,1.),fract(w*17.),k>2.?1.:0.,0.);R=max(R,m_);
  float o=uT*(fract(w*53.)-.5)*3.+w*50.,c=cos(o),n=sin(o);vec2 p=mat2(c,n,-n,c)*(position.xy*vec2(1.,.72+.28*sin(uT*2.*fract(w*7.)+w*9.)));vec3 a=mat3(viewMatrix)*uAx;
  vec3 P=v+vec3(p*R,0.)+a*dot(position.xy,vec2(0.,1.))*uLen*.5*(k>2.?.5:1.);
  float e=b.x*.5;vA=smoothstep(uIn,uIn+.5,L)*(k<.5?smoothstep(.35,.8,d)*(1.-smoothstep(e*.6,e,L)):k<2.?smoothstep(.8,2.2,d)*(1.-smoothstep(e*.62,e,L)):smoothstep(6.,13.,L)*(1.-smoothstep(e*.6,e,L))*.8)*f*mix(1.,.4,vF.x);
  // the headlamps pick out what falls in front of the car
  vec3 h=q+cameraPosition-uCar.xyz;float l=length(h);vF.w=uCar.w*smoothstep(.86,.97,dot(h,uDir)/max(l,.01))*exp(-l*.07)*smoothstep(.5,3.,l);
  gl_Position=projectionMatrix*vec4(P,1.);}
 else{vec3 q=mod(aS.xyz*uB+uOff,uB)-.5*uB,v=mat3(viewMatrix)*q;float d=max(.01,-v.z);vec3 a=mat3(viewMatrix)*uAx,s=cross(a,v);s=s/max(length(s),.001);vec3 p=v+a*position.y*uLen*(.6+.8*w)*.5+s*position.x*max(.0045,d*uPx*.75);
  vA=smoothstep(uIn,uIn+.5,length(q))*smoothstep(.7,2.4,d)*(1.-smoothstep(8.,12.4,length(q)));gl_Position=projectionMatrix*vec4(p,1.);}}`,
  // a flake is a clump of crystals with a ragged rim, not a disc
  fragmentShader:`varying vec2 vC;varying vec4 vF;varying float vA;uniform vec3 uCol;uniform float uA,uSn;
void main(){float f;vec3 c=uCol;if(uSn>.5){float r=length(vC),t=atan(vC.y,vC.x),s=vF.y*6.283,e=.68+.12*sin(t*2.+s*5.)+.09*sin(t*3.-s*9.)+.05*sin(t*7.+s*3.);e=mix(e,.72,max(vF.x,vF.z));f=1.-smoothstep(e*mix(.3,.05,max(vF.x,vF.z)),e*1.25,r);
  f*=mix(.72+.28*sin(vC.x*7.+s)*sin(vC.y*8.-s*2.),1.,vF.x);c=c*(.9+.2*vC.y)+vec3(1.,.9,.74)*vF.w;}else f=(1.-abs(vC.x))*(1.-vC.y*vC.y);gl_FragColor=vec4(c,clamp(f*vA*uA,0.,1.));}`}));
 m.frustumCulled=false;m.renderOrder=6;m.visible=false;m.name='falling';
 const last=new THREE.Vector3(),cv=new THREE.Vector3(),off=new THREE.Vector3(),vel=new THREE.Vector3(),t=new THREE.Vector3();let first=true;
 return{m,u,step(dt,cam,p,o,on,h){const n=max(p.ra,p.sn);if(!on||n<.02){m.visible=false;first=true;return;}m.visible=true;const sn=p.sn>p.ra?1:0;g.instanceCount=floor((sn?N:touch?3200:6000)*clamp(n,0,1));
   t.copy(cam.position).sub(last);last.copy(cam.position);if(first||t.length()>60*max(dt,.016)*4)t.set(0,0,0);first=false;t.divideScalar(max(dt,.004));cv.lerp(t,1-exp(-9*dt));
   // the offset runs on for several boxes, so that boxes of every size meet its end at their own rim
   const w=1+p.wi*(sn?3.4:5.5);vel.set(w*.8,sn?-1.25:-10.5,w*.45);off.addScaledVector(vel,dt);for(const k of['x','y','z']){const b=B[k]*BIG;off[k]=(off[k]%b+b)%b;u.uOff.value[k]=((off[k]-cam.position[k])%b+b)%b;}
   t.copy(vel).sub(cv);const s=t.length();u.uAx.value.copy(t).divideScalar(max(s,.01));u.uLen.value=sn?clamp(s*.011-.04,0,.42):clamp(s*.034,.3,1.5);u.uSn.value=sn;u.uT.value=(u.uT.value+dt)%600;u.uPx.value=2*tan(cam.fov*PI/360)/max(h,200);
   const l=lum(o.hem)*o.hi*(sn?1.25:.85)+(sn?.12:.1);u.uCol.value.setRGB(l*.95,l,l*1.06);u.uA.value=sn?.95:.34/(1+max(0,s-40)*.012);}};}

// ---------- tracks of the player's wheels and shoes: short strips on the ground, the oldest is used again for the newest
export function createTracks({scene,U,touch,at}){const N=touch?520:1500,P=new Float32Array(N*12),A=new Float32Array(N*16),I=new Uint16Array(N*6),g=new THREE.BufferGeometry();for(let i=0;i<N;i++)I.set([0,1,2,2,1,3].map(k=>k+i*4),i*6);
 const q=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),a=new THREE.BufferAttribute(A,4).setUsage(THREE.DynamicDrawUsage),nor=new Int8Array(N*12);for(let i=1;i<nor.length;i+=3)nor[i]=127;
 g.setAttribute('position',q);g.setAttribute('aA',a);g.setAttribute('normal',new THREE.BufferAttribute(nor,3,true));g.setIndex(new THREE.BufferAttribute(I,1));
 // aA: across −1…1, metres along (below 0: a shoe), depth, and how much had fallen when it was made
 const u={uFell:{value:0}},m=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.85,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-14});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,snowU,u,{uCov:U.uCov});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aA;varying vec4 vA;varying vec3 vSP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aA;vSP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vA;varying vec3 vSP;uniform float uFell,uCov;float hT=0.;'+SNOW).replace('#include <map_fragment>',`float d_=length(vViewPosition),x=abs(vA.x),k=vA.z*clamp(1.-(uFell-vA.w),0.,1.)*smoothstep(.15,.45,uCov),n_=texture2D(tSn,vSP.xz/.9).b-.5,fine=smoothstep(16.,5.,d_);vec3 l_=lie(vSP.xz,d_);
if(k<.02)discard;float tread,wall;
if(vA.y>=0.){x+=n_*.16;tread=smoothstep(.6,.5,x);wall=smoothstep(.5,.66,x)*smoothstep(1.,.72,x);float z=vA.y*16.+abs(vA.x)*3.2;hT=wall*.02-tread*(.03+.008*fine*smoothstep(.3,.6,abs(fract(z)-.5)*2.)*step(.05,abs(fract(vA.x*2.4)-.5)));}
else{float y=(-vA.y-1.)*2.-1.,e=length(vec2(vA.x*(1.5+.35*y),y));tread=smoothstep(.98,.8,e+n_*.2)*(.75+.25*step(.12,abs(y+.25)));wall=0.;hT=-.05*tread;}
// pressed snow is greyer and bluer, and the light sinks into the furrow
diffuseColor.rgb=mix(${WHITE}*l_.z*1.02,vec3(.5,.55,.64)*(.9+n_*.35),tread);diffuseColor.a=k*max(tread*.9,wall*.85);hT*=k;`)
   .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(l_.x,0.,l_.y,0.)).xyz*.5);normal=dent(normal,hT*smoothstep(30.,10.,d_));');};m.customProgramCacheKey=()=>'tracks';
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=-4.5;mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.name='tracks';scene.add(mesh);
 let i=0,n=0,last=null,run=0,foot=0,side=1,dirty=[];
 const quad=(p,w)=>{P.set(p,i*12);A.set(w,i*16);dirty.push(i);i=(i+1)%N;n=min(N,n+1);},y=(x,z,h)=>at(x,z,h)+.025;
 const self={mesh,get n(){return n;},clear(){n=i=0;last=null;mesh.visible=false;A.fill(0);a.needsUpdate=true;},
  // K: where the player is and which way he looks; w: half the track of the vehicle (0 one wheel, null on foot); deep: 0…1; on: does he touch the ground
  step(dt,K,{w,back,deep,on,fall,cov}){u.uFell.value+=fall*dt/150;if(cov<.12){if(n)self.clear();return;}mesh.visible=n>0;const fx=-sin(K.h),fz=-cos(K.h),rx=cos(K.h),rz=-sin(K.h),X=K.x-fx*back,Z=K.z-fz*back,W=w==null?'foot':w;
   if(!on){last=null;return;}if(!last||last.W!=W||hypot(X-last.X,Z-last.Z)>14){last={X,Z,W,rx,rz,h:K.y};return;}const dx=X-last.X,dz=Z-last.Z,l=hypot(dx,dz),f=u.uFell.value;
   if(w==null){if(l<.68)return;side=-side;const c=dx/l,s=dz/l,x=X-s*side*.11,z=Z+c*side*.11,p=[];for(const e of[-1,1])for(const b of[-1,1]){const px=x+c*e*.15-s*b*.075,pz=z+s*e*.15+c*b*.075;p.push(px,y(px,pz,K.y),pz);}quad(p,[-1,-1.0001,deep,f,1,-1.0001,deep,f,-1,-1.9999,deep,f,1,-1.9999,deep,f]);last={X,Z,W,rx,rz,h:K.y};mesh.visible=true;return;}
   if(l<.45)return;const H=.24;for(const o of w?[-w,w]:[0]){const p=[];for(const[x,z,a_,b_,h]of[[last.X,last.Z,last.rx,last.rz,last.h],[X,Z,rx,rz,K.y]])for(const e of[-H,H]){const px=x+a_*(o+e),pz=z+b_*(o+e);p.push(px,y(px,pz,h),pz);}quad(p,[-1,run,deep,f,1,run,deep,f,-1,run+l,deep,f,1,run+l,deep,f]);}
   run=(run+l)%1000;last={X,Z,W,rx,rz,h:K.y};mesh.visible=true;},
  flush(){if(!dirty.length)return;for(const[b,k]of[[q,12],[a,16]]){for(const j of dirty)b.addUpdateRange(j*k,k);b.needsUpdate=true;}dirty=[];g.setDrawRange(0,n*6);}};
 return self;}
