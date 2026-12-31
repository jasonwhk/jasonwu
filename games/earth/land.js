// The land beyond the streets: bare rock on whatever is steep, snow above the snow line, waves on the water, and forests of simple trees
// that stand wherever the map says "wood". The same shading is used for the squares with streets and for the painted land around them.
import * as THREE from 'three';
import {scanned,relief} from './scans.js?v=52';
const {floor,min,max,hypot,ceil,abs,sqrt}=Math,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>min(b,max(a,v));
const mid=()=>{const c=document.createElement('canvas');c.width=c.height=4;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,4,4);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};

// how high trees grow and from where snow stays, in metres above the sea, by latitude (rough averages)
const TREE=[[0,3900],[25,3900],[38,2900],[46,2050],[55,1100],[62,820],[69,350],[74,0]],SNOW=[[0,4900],[28,5500],[38,4000],[46,2850],[55,1900],[62,1350],[70,850],[80,150]];
const table=(T,x)=>{x=abs(x);let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1));};
export const treeLine=la=>table(TREE,la),snowLine=la=>table(SNOW,la);

export const landU={tR:{value:scanned('rock',mid())},tRN:{value:relief('rock-n')},uLine:{value:new THREE.Vector2(9e3,9e3)}};
export const setLines=(la,e0)=>landU.uLine.value.set(treeLine(la)-e0,snowLine(la)-e0);
// GLSL. rock(): what colour and which way a steep place at p (world) with the normal n looks; needs tR, tRN, uLine
export const ROCK=`uniform sampler2D tR,tRN;uniform vec2 uLine;
struct Rock{vec3 c;vec3 n;float a;float s;};
// flat places get no rock and skip all the lookups (hence the slopes of p worked out beforehand: they are undefined inside a branch)
Rock rock(vec3 p,vec3 n,float from,float to){Rock r;r.c=vec3(0.);r.n=vec3(0.);r.a=0.;r.s=0.;vec3 X=dFdx(p),Y=dFdy(p);float flat_=smoothstep(.975,.93,n.y);if(flat_<=0.)return r;
 vec2 w=n.xz*n.xz;w/=max(w.x+w.y,1e-4);w=smoothstep(.12,.88,w);vec2 a=p.zy,b=p.xy,aX=X.zy,aY=Y.zy,bX=X.xy,bY=Y.xy;bool A=w.x>0.,B=w.y>0.;vec3 q=vec3(0.),fine=q,ta=q,tb=q;
 if(A)q+=w.x*vec3(textureGrad(tR,a/310.,aX/310.,aY/310.).g,textureGrad(tR,a/74.,aX/74.,aY/74.).g,0.);if(B)q+=w.y*vec3(textureGrad(tR,b/310.+.3,bX/310.,bY/310.).g,textureGrad(tR,b/74.,bX/74.,bY/74.).g,0.);
 float big=q.x/.216,mid_=q.y/.216,k=((big-1.)*.55+(mid_-1.)*.4)*flat_;r.s=k;
 // above the trees less and less soil holds
 float up=smoothstep(uLine.x-100.,uLine.x+900.,p.y+k*200.);
 r.a=smoothstep(mix(from,.93,up),mix(to,.82,up),n.y+k*.2);if(r.a<=0.)return r;
 if(A){fine+=w.x*textureGrad(tR,a/19.,aX/19.,aY/19.).rgb;ta=textureGrad(tRN,a/74.,aX/74.,aY/74.).xyz*2.-1.+(textureGrad(tRN,a/310.,aX/310.,aY/310.).xyz*2.-1.);}
 if(B){fine+=w.y*textureGrad(tR,b/19.,bX/19.,bY/19.).rgb;tb=textureGrad(tRN,b/74.,bX/74.,bY/74.).xyz*2.-1.+(textureGrad(tRN,b/310.+.3,bX/310.,bY/310.).xyz*2.-1.);}
 r.n=vec3(tb.x*w.y,(ta.y*w.x+tb.y*w.y)*.6,ta.x*w.x);
 r.c=mix(vec3(.17,.155,.13),vec3(.34,.315,.27),clamp(.5+k*1.6,0.,1.))*(.1+.9*big)*(.2+.8*mid_)*(.4+.6*fine/.216);return r;}
float snowAt(vec3 p,vec3 n,float k){return smoothstep(-230.,260.,p.y-uLine.y+k*420.)*smoothstep(.52,.72,n.y+k*.12);}
// thin grass and moss towards the tree line, seen from far away
vec3 alp(vec3 c,vec3 p,float k){float t=smoothstep(uLine.x-300.,uLine.x+500.,p.y+k*220.);return mix(c,vec3(.115,.108,.05)*(1.+k*.6),t*.75);}`;
// lean the surface by a relief given in world directions
export const BEND=(v,k)=>`normal=normalize(normal+(viewMatrix*vec4(${v},0.)).xyz*(${k}));`;
// waves: five layers of the same relief at different sizes and speeds, from the swell to the ripples at one's feet;
// each fades out where it gets smaller than the picture can show
export const WAVES=`uniform sampler2D tW;uniform vec2 uWo;
vec3 waves(vec2 p,float d,vec2 X,vec2 Y){mat2 R1=mat2(.8,.6,-.6,.8),R2=mat2(.28,-.96,.96,.28),R3=mat2(-.52,.85,-.85,-.52);
#define LAYER(q,l,o) (textureGrad(tW,(q)*p/l+uWo*o,(q)*X/l,(q)*Y/l).xy-.502)
 vec2 a=(textureGrad(tW,p/83.+uWo,X/83.,Y/83.).xy-.502)*.55,b=LAYER(R1,391.,-.37)*.5,c=LAYER(R2,23.,2.3)*.75,e=LAYER(R3,7.7,5.1)*.8,g=LAYER(R1,2.6,-9.)*.6;
 // calmer and rougher patches, as gusts leave them
 float w=.55+.9*smoothstep(.40,.62,textureGrad(tW,p/640.+uWo*.1,X/640.,Y/640.).x);float f=1./(1.+d*.0011);
 vec2 s=(a*f+b*(.35+.65*f)+(c*exp(-d*.004)+e*exp(-d*.010)+g*exp(-d*.035))*w)*.2;return vec3(s.x,0.,s.y);}`;
// open water for the squares with streets. It writes no alpha: by that the last pass knows where the banks are to be mirrored
export function water(m,tW){const uWo={value:tW.offset};m.normalMap=null;m.onBeforeCompile=s=>{s.uniforms.tW={value:tW};s.uniforms.uWo=uWo;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;'+WAVES).replace('#include <roughnessmap_fragment>','float wd=length(vViewPosition),roughnessFactor=mix(.07,.34,1.-exp(-wd*.006));').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BEND('waves(vQ,wd,dFdx(vQ),dFdy(vQ))','1.'))
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=0.;');};m.customProgramCacheKey=()=>'waves';return m;}

// ---------- forests
// one simple tree of 25 triangles that is either a fir or a round crown: the vertices know both shapes
function treeShape(){const n=5,F=[[1,.1],[.4,.5],[.72,.44],[0,1.05]],R=[[.55,.16],[1,.44],[.74,.8],[0,1.02]],a=[],b=[],na=[],nb=[],I=[];
 const nr=(L,k,c,s)=>{const p=L[max(0,k-1)],q=L[min(L.length-1,k+1)];let x=q[1]-p[1],y=(p[0]-q[0]);if(L===F){x=.8;y=.5;}const l=hypot(x,y)||1;return[c*x/l,y/l+(k==3?1:0),s*x/l];};
 for(let k=0;k<4;k++)for(let i=0;i<n;i++){const t=(i+(k%2)*.5)/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t);a.push(c*F[k][0],F[k][1],s*F[k][0]);b.push(c*R[k][0],R[k][1],s*R[k][0]);na.push(...nr(F,k,c,s));nb.push(...nr(R,k,c,s));if(k<3){const j=(i+1)%n,p=k*n+i,q=k*n+j,u=p+n,v=q+n;if(k<2)I.push(p,u,q,q,u,v);else I.push(p,u,q);}}
 const f=(x,k=3)=>new THREE.BufferAttribute(new Float32Array(x),k);return{position:f(a),aB:f(b),normal:f(na),aBn:f(nb),index:new THREE.BufferAttribute(new Uint16Array(I),1)};}
export function createForest({scene,touch,season,W,C,org,gy,N}){const base=treeShape(),P=new Map(),REACH=touch?1400:2500,GAP=touch?14.5:11,BUDGET=touch?17000:62000;
 const u={uCam:{value:new THREE.Vector3()},uR:{value:new THREE.Vector2(0,REACH)}},m=new THREE.MeshLambertMaterial({color:0xffffff});let total=0;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,season);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 aB,aBn;attribute vec4 aP;attribute vec2 aK;uniform vec3 uCam;uniform vec2 uR;varying vec3 vT;varying float vUp;uniform float uAut,uBlo,uBare,uCov;uniform vec3 uGrass;`)
  .replace('#include <beginnormal_vertex>','float leaf=step(.5,fract(aK.x)*2.);vec3 objectNormal=normalize(mix(normal,aBn,leaf));')
  .replace('#include <begin_vertex>',`float tD=distance(aP.xyz,uCam),keep=mix(1.,.42,smoothstep(500.,1700.,tD)),
 tS=aP.w*step(aK.y,keep)*(1.+.5*(1.-keep))*(1.-smoothstep(uR.y*.82,uR.y,tD))*smoothstep(uR.x*.75,uR.x+.01,tD);float hh=fract(aK.x*7.31),ca=cos(aK.x*40.),sa=sin(aK.x*40.);
vec3 q=mix(position*vec3(.27,1.,.27),aB*vec3(.36,.95,.36),leaf);q.xz*=.8+.45*hh;q.xz=mat2(ca,sa,-sa,ca)*q.xz;vec3 transformed=aP.xyz+q*tS;
 float y=mix(position.y,aB.y,leaf);vUp=y;vec3 fir=mix(vec3(.022,.05,.024),vec3(.045,.085,.032),hh),lf=mix(vec3(.034,.07,.02),vec3(.07,.1,.026),hh)*uGrass;
 lf=mix(lf,mix(vec3(.42,.2,.02),vec3(.3,.065,.015),step(.6,fract(hh*5.))),uAut*.9);lf=mix(lf,vec3(.085,.07,.058),uBare);vT=mix(fir,lf,leaf)*(.35+.95*y);vT=mix(vT,vec3(.62,.67,.76),uCov*smoothstep(.25,.9,y)*mix(.62,.4,leaf));`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;varying float vUp;').replace('#include <color_fragment>','diffuseColor.rgb=vT;');};
 m.customProgramCacheKey=()=>'forest';
 const rnd=k=>{let s=k%2147483646+1;return()=>(s=(s*16807)%2147483647)/2147483647;};
 // one patch: a jittered grid, trees only where the mask of the land says wood
 function plant(k,c,i,j,n){const[ox,oz]=org(c),side=W.ts*4,s=side/n,q=max(4,floor(s/GAP)),r=rnd(abs(c.x*73856093^c.y*19349663)%2147480000+i*131+j*7919),L=[];const fir=c.fir;
  for(let b=0;b<q;b++)for(let a=0;a<q;a++){const x=(i+(a+.15+r()*.7)/q)*s,z=(j+(b+.15+r()*.7)/q)*s,h=r(),t=r(),o=r(),A=c.aux,p=(min(255,floor(z/side*256))*256+min(255,floor(x/side*256)))*4;if(A[p+2]<128||A[p+3]>90)continue;const y=gy(ox+x,oz+z,c);if(y==null)continue;const nx=(A[p]-127.5)/127,nz=(A[p+1]-127.5)/127,up=sqrt(max(0,1-nx*nx-nz*nz));if(up<.62+.1*t||y>c.tree+t*160-80)continue;
   const thin=clamp((c.tree-y)/500,.35,1),leaf=t>fir(y)?1:0;L.push(ox+x,y-.8,oz+z,(leaf?13:16)*(.62+.7*h)*thin,leaf*.5+t*.4999*.98+.002,o);}
  const cnt=L.length/6;if(!cnt)return{k,c,x:ox+(i+.5)*s,z:oz+(j+.5)*s,n:0};
  // in the order of who goes first when it gets far away
  const O=[...Array(cnt).keys()].sort((a,b)=>L[a*6+5]-L[b*6+5]),aP=new Float32Array(cnt*4),aK=new Float32Array(cnt*2);let lo=1e9,hi=-1e9;O.forEach((o,z)=>{for(let e=0;e<4;e++)aP[z*4+e]=L[o*6+e];aK[z*2]=L[o*6+4];aK[z*2+1]=(z+.5)/cnt;lo=min(lo,L[o*6+1]);hi=max(hi,L[o*6+1]);});
  const g=new THREE.InstancedBufferGeometry();for(const e of['position','aB','normal','aBn'])g.setAttribute(e,base[e]);g.setIndex(base.index);g.setAttribute('aP',new THREE.InstancedBufferAttribute(aP,4));g.setAttribute('aK',new THREE.InstancedBufferAttribute(aK,2));g.instanceCount=cnt;const x=ox+(i+.5)*s,z=oz+(j+.5)*s;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,(lo+hi)/2+8,z),hypot(s*.71,(hi-lo)/2+14));
  const o=new THREE.Mesh(g,m);o.matrixAutoUpdate=false;o.receiveShadow=o.castShadow=false;scene.add(o);total+=cnt;return{k,c,x,z,n:cnt,o};}
 const cut=p=>{if(p.o){scene.remove(p.o);for(const e of['position','aB','normal','aBn'])p.o.geometry.deleteAttribute(e);p.o.geometry.setIndex(null);p.o.geometry.dispose();total-=p.n;}P.delete(p.k);};
 return{P,m,get total(){return total;},clear(){for(const p of[...P.values()])cut(p);},forget(c){for(const p of[...P.values()])if(p.c==c)cut(p);},
  // near: how far the detailed trees of the squares reach when one is on the ground
  update(cam,near,work=2){u.uCam.value.copy(cam);u.uR.value.x=near;for(const p of P.values()){const d=hypot(p.x-cam.x,p.z-cam.z);if(d>REACH*1.25)cut(p);else if(p.o){p.o.visible=d<REACH*1.12;p.o.geometry.instanceCount=ceil(p.n*lerp(1,.42,clamp((d-900)/1200,0,1)));}}
   const L=[];for(const c of C.values()){if(!c.aux||!c.m)continue;const side=W.ts*4,n=max(8,Math.round(side/240)),s=side/n,[ox,oz]=org(c);if(cam.x<ox-REACH||cam.x>ox+side+REACH||cam.z<oz-REACH||cam.z>oz+side+REACH)continue;const f=(v)=>clamp(floor(v/s),0,n-1);for(let j=f(cam.z-oz-REACH);j<=f(cam.z-oz+REACH);j++)for(let i=f(cam.x-ox-REACH);i<=f(cam.x-ox+REACH);i++){const d=hypot(ox+(i+.5)*s-cam.x,oz+(j+.5)*s-cam.z),k=c.k+'/'+i+'/'+j;if(d<REACH&&!P.has(k))L.push([d,k,c,i,j,n]);}}
   if(!L.length)return;L.sort((a,b)=>a[0]-b[0]);const t=performance.now();for(const[d,k,c,i,j,n]of L){if(total>BUDGET&&d>REACH*.45||performance.now()-t>work)break;P.set(k,plant(k,c,i,j,n));}}};}
