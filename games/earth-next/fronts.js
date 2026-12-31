// What stands out from the fronts of the houses near the player: sills, lintels, shutters, balconies with railings, bay windows, doorsteps.
// The worker only sends one short row of numbers per front (see FRONT_N); the boxes are made here when a front comes near, sit exactly on
// the painted windows, and are thrown away again when it is far. Everything is one box shape, drawn many times.
import * as THREE from 'three';
import {snowy} from './sky.js?v=50';
const {floor,min,max,hypot,ceil,round}=Math,hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-floor(s);};
// a front: ax az ex ez · height of the first floor line, bottom and top of the painted wall · kind · first column and row of the painting · bays ·
// ground floor (0 none, 1 homes, 2 shops), its height above the sea · chance · red green blue · height of a floor
export const FRONT_N=18,KINDS='ABCDFIGNWVXKJT';
const SOLID=0,BARS=1,GLASS=2,GREEN=3,GF=3.7;
export function createFronts({scene,touch,T,glow}){const R=touch?84:165,CELL=touch?40:48,cells=new Map(),PER=touch?5200:26000;let total=0,wait=0;
 const base=new THREE.BoxGeometry(1,1,1).translate(0,.5,.5);{const I=[...base.index.array];I.splice(30,6);base.setIndex(I);}
 const u={uEye:{value:new THREE.Vector3()},uFar:{value:R}},m=new THREE.MeshStandardMaterial({roughness:.8});m.alphaToCoverage=true;
 const HEAD='attribute vec4 aP,aD;attribute vec3 aS;uniform vec3 uEye;uniform float uFar;';
 const MOVE=`vec3 wO=(modelMatrix*vec4(aP.xyz,1.)).xyz;float near_=1.-smoothstep(uFar*.72,uFar*.98,distance(wO,uEye));vec3 dA=vec3(aD.x,0.,aD.y),dN=vec3(-aD.y,0.,aD.x);`;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uGlow:glow});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD+'attribute vec3 aC;varying vec3 vC,vB,vF,vZ;varying float vMo,vR;').replace('#include <beginnormal_vertex>',MOVE+'vec3 objectNormal=dA*normal.x+vec3(0.,normal.y,0.)+dN*normal.z;')
  .replace('#include <begin_vertex>','vec3 transformed=aP.xyz+dA*position.x*aS.x+vec3(0.,position.y*aS.y,0.)+dN*(aD.z+position.z*aS.z)*near_;vC=aC*1.5;vB=(position+vec3(.5,0.,0.))*aS;vF=normal;vZ=aS;vMo=aP.w;vR=aD.w;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vC,vB,vF,vZ;varying float vMo,vR;uniform float uGlow;float fN(vec2 p){return fract(sin(dot(floor(p),vec2(12.98,78.2)))*43758.5);}
float line(float x,float gap,float w){float f=fwidth(x)/gap,q=abs(fract(x/gap)-.5)*gap,s=max(fwidth(x)*.7,1e-4);return mix(1.-smoothstep(w*.5-s*.5,w*.5+s*.5,q),w/gap,smoothstep(.3,.8,f));}`).replace('#include <color_fragment>',`diffuseColor.rgb=vC;float pane=0.;vec2 q=abs(vF.x)>.5?vB.zy:vB.xy;float wide=abs(vF.x)>.5?vZ.z:vZ.x;
if(vMo>.5&&vMo<1.5){float a=max(line(q.x,.125,.028),max(step(vZ.y-.055,q.y),step(q.y,.05)));if(abs(vF.y)>.5)a=0.;diffuseColor.a=a;if(a<.08)discard;}
else if(vMo>1.5&&vMo<2.5&&abs(vF.y)<.5){float n=max(1.,floor(wide/.75+.5)),x=fract(q.x/wide*n)*wide/n,y=q.y;float e=min(min(x,wide/n-x),min(y,vZ.y-y));e=min(e,abs(y-vZ.y*.72));pane=smoothstep(.045,.055+fwidth(q.x),e);diffuseColor.rgb=mix(vC,vec3(.028,.03,.04)+.03*fN(vec2(vR*91.,floor(q.x/wide*n))),pane);}
else if(vMo>2.5){float n=fN(q*26.)*.6+fN(q*61.)*.4;diffuseColor.rgb=n>.86?mix(vec3(.75,.1,.16),vec3(.9,.55,.6),step(.5,vR)):vec3(.035,.085,.02)*(.5+1.3*n);}
else diffuseColor.rgb*=.93+.1*fN(q*23.);
diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.12,vB.z+step(.5,vF.z)));`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.07,pane);').replace('#include <metalnessmap_fragment>','float metalnessFactor=pane*.35;').replace('#include <emissivemap_fragment>','if(pane>.0&&vR<.42)totalEmissiveRadiance+=vec3(1.,.55,.24)*pane*uGlow*(.5+.5*smoothstep(0.,1.6,vB.y));');};m.customProgramCacheKey=()=>'fronts';snowy(m,'frontsS');
 // the same shape for the shadows; railings throw none
 const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <begin_vertex>',MOVE+'vec3 transformed=aP.xyz+(dA*position.x*aS.x+vec3(0.,position.y*aS.y,0.)+dN*(aD.z+position.z*aS.z)*near_)*(abs(aP.w-1.)<.5?0.:1.);');};dm.customProgramCacheKey=()=>'frontsD';

 // all boxes of one front, the big ones apart from the small ones
 function dress(F,k,ox,BIG,FINE){const a=F.subarray(k,k+FRONT_N),[ax,az,ex,ez,y0,ys,top,kn,uo,vo,n,gk,gy,rnd]=a,FL=a[17],l=hypot(ax-ex,az-ez),dx=(ax-ex)/l,dz=(az-ez)/l,K=KINDS[kn],w=l/n,col=[a[14],a[15],a[16]];
  const lift=(c,k,t=[.7,.66,.59])=>c.map((v,i)=>v+(t[i]-v)*k),trim=/[CGN]/.test(K)?[.62,.57,.48]:lift(col,.5),iron=[.018,.017,.021],shut=[[.11,.2,.13],[.14,.08,.06],[.075,.125,.18],[.19,.07,.06]];
  const box=(x,y,W,H,off,D,c=trim,mode=SOLID,big=D+off>.32||W>4)=>{if(H<.02||W<.02)return;(big?BIG:FINE).push(ex+dx*x,y,ez+dz*x,mode,dx,dz,off,hash(rnd*97+x,y),W,H,D,c[0],c[1],c[2]);};
  // a balcony between two places along the wall: floor, railing and the brackets below
  const balcony=(x0,x1,y,D,style,c=trim)=>{const W=x1-x0,x=(x0+x1)/2;box(x,y-.16,W,.16,0,D,c);if(style)box(x,y,W-.06,.98,.04,D-.06,iron,BARS,true);else{box(x,y,W,.95,D-.09,.09,lift(col,.2));for(const s of[x0+.045,x1-.045])box(s,y,.09,.95,0,D-.09,lift(col,.2));}if(!touch&&hash(rnd*31+x0,y)<.3)box(x+(hash(x0,y)-.5)*W*.5,y+.62,W*.4,.4,D-.2,.3,[.1,.2,.05],GREEN);};
  const r2=hash(rnd,2),r3=hash(rnd,3),floors=[];for(let q=0;y0+(q+1)*FL<=top+.05;q++)floors.push(q);const nf=floors.length;
  // homes of the plainer kinds get balconies in one or two columns, above one another
  const own=/[ABCD]/.test(K)&&l>7&&nf>1&&r2<(K=='D'?.4:.5),pair=r3<.45,cN=floor(hash(rnd,5)*max(1,n-(pair?1:0)));
  floors.forEach((q,qi)=>{const yb=y0+q*FL,f=3-(((round(vo*4)+q)%4)+4)%4,Y=p=>yb+FL*(1-p/256);
   if(K=='A')box(l/2,Y(252),l,.17,0,.12);else if(K=='F')box(l/2,Y(253),l,.1,0,.1);else if(K=='D')box(l/2,Y(209),l,.17,0,.3,lift(col,.25));else if(K=='B'&&r3<.4&&qi==0)box(l/2,yb-.08,l,.16,0,.1);
   if(K=='F'&&(f==1||f==3))balcony(.05,l-.05,Y(243),.8,1);
   for(let j=0;j<n;j++){const c=(round(uo*4)+j)%4,i=f*4+c,X=p=>(j+p/256)*w,at=(p0,p1,q0,q1,off,D,co,mode,big)=>box((X(p0)+X(p1))/2,Y(q1),X(p1)-X(p0),(q1-q0)/256*FL,off,D,co,mode,big);
    const bal=own&&qi>0&&(pair?j==cN||j==cN+1:j==cN);
    if(bal){if(!pair||j==cN){balcony(X(pair?26:-6),X(pair?486:262),yb+.1,K=='D'?1.35:1.1,r3*7%1<.62?1:0,lift(col,.3));}box(X(128),yb+.12,w*.42,2.3,.02,.05,lift(col,.7),GLASS,true);continue;}
    if(K=='A'){at(54,72,46,226,0,.08);at(184,202,46,226,0,.08);at(44,212,36,47,0,.17);at(46,210,225,237,0,.2);if((f+c)%2){at(60,196,24,36,0,.13);at(90,166,12,24,0,.1);}else at(117,139,8,40,0,.15);}
    else if(K=='B'||K=='C'){const s=K=='B'&&(i*7%5)<3,W=s?88:104,p=128-W/2;at(p-13,p+W+13,200,211,0,.16);at(p-9,p+W+9,K=='B'?42:40,K=='B'?54:60,0,K=='B'?.09:.045);if(s)for(const z of[p-44,p+W+12])at(z,z+32,58,206,0,.055,shut[f]);}
    else if(K=='F'){at(66,79,33,242,0,.09);at(177,190,33,242,0,.09);at(60,196,20,33,0,.2);if(f==0||f==2)at(58,198,194,243,0,.2,iron,BARS,false);}
    else if(K=='I'){const o=((c+f%2)*5+f)%4;at(77,179,205,215,0,.16);if(o!=1)for(const z of[89-38,89+83])at(z,z+33,63,207,0,.055,shut[f]);if(o==2)balcony(X(36),X(220),Y(219),.75,1);if(o==3)at(92,164,190,205,.02,.22,trim,GREEN,false);}
    else if(K=='G'){at(66,190,206,218,0,.15);at(70,186,36,59,0,.045,[.5,.27,.18]);}
    else if(K=='N'){at(68,188,32,43,0,.18);at(70,186,201,212,0,.17);if(c==1||c==2){const L=c==1,x0=X(L?44:0),x1=X(L?256:212);box((x0+x1)/2,Y(224),x1-x0,.07,0,1.05,iron);box((x0+x1)/2,Y(220),x1-x0,.95,.03,1,iron,BARS,true);}}
    else if(K=='W'){at(66,80,44,206,0,.07);at(176,190,44,206,0,.07);at(60,196,34,46,0,.12);at(60,196,205,217,0,.16);}
    else if(K=='V'){if(c%2==0){at(24,232,4,232,0,.8,col);at(16,240,230,244,0,.92);at(18,238,0,10,0,.9);at(92,164,44,196,.8,.03,trim,GLASS,true);for(const z of[34,178])at(z,z+44,44,196,.8,.03,trim,GLASS,true);}else{at(76,180,34,46,0,.14);at(76,180,206,216,0,.15);}}
    else if(K=='X')at(80,176,180,194,0,.2,c%2?[.1,.055,.035]:trim,c%2?SOLID:GREEN);
    else if(K=='K'){const ar=(c+f%2+f)%2;if(!ar&&f%2==0)at(91,165,78,186,0,.42,[.2,.095,.045]);else at(88,168,ar?198:180,ar?205:187,0,.12);}
    else if(K=='J'){if((c+f%2)%4<2){at(0,256,216,228,0,1,lift(col,.2));at(0,256,150,216,.94,.08,lift(col,.45),SOLID,true);at(0,6,150,216,0,1,lift(col,.3));}else if(hash(rnd+j,q)<.6)at(14,60,182,214,.05,.34,[.62,.61,.57]);}
    else if(K=='T'){at(14,154,186,234,0,.72,lift(col,.35));if((c+f%2)*3%4)at(18,150,40,186,.62,.05,[.45,.46,.46],BARS,true);if(hash(rnd+j,q)<.6)at(180,226,172,204,.05,.34,[.62,.61,.57]);}}});
  // the ground floor
  if(gk){const g=max(1,round(l/4.2)),W=l/g,Y=p=>gy+GF*(1-p/256);for(let j=0;j<g;j++){const c=(round(uo*4)+j)%4,X=p=>(j+p/256)*W,at=(p0,p1,q0,q1,off,D,co,mode,big)=>box((X(p0)+X(p1))/2,Y(q1),X(p1)-X(p0),(q1-q0)/256*GF,off,D,co,mode,big);
    if(gk==2)at(0,11,38,256,0,.12,[.6,.55,.48]);else if(c==1){at(54,202,26,36,0,.85,lift(col,.3));at(58,76,40,250,0,.12);at(180,198,40,250,0,.12);at(66,190,244,262,0,.55,[.42,.4,.38]);}else{at(52,204,195,208,0,.18);at(62,194,36,47,0,.12);at(62,78,47,196,0,.07);at(178,194,47,196,0,.07);}}
   if(gk==2)box(l/2,Y(38),l,.4,0,.11,[.6,.55,.48]);else box(l/2,Y(262),l,.5,0,.07,lift(col,.1,[.4,.37,.35]));if(K!='D')box(l/2,gy+GF-.12,l,.2,0,.2);}}
 function plant(k,t,L){const BIG=[],FINE=[];for(const i of L)dress(t.o.fronts,i,0,BIG,FINE);const nb=BIG.length/14,A=BIG.concat(FINE),n=A.length/14;if(!n)return{k,t,n:0};
  const P=new Float32Array(n*4),D=new Float32Array(n*4),S=new Float32Array(n*3),C=new Uint8Array(n*3);let lo=1e9,hi=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){const j=i*14;for(let e=0;e<4;e++){P[i*4+e]=A[j+e];D[i*4+e]=A[j+4+e];}for(let e=0;e<3;e++){S[i*3+e]=A[j+8+e];C[i*3+e]=min(255,round(A[j+11+e]*170));}x0=min(x0,A[j]);x1=max(x1,A[j]);lo=min(lo,A[j+1]);hi=max(hi,A[j+1]);z0=min(z0,A[j+2]);z1=max(z1,A[j+2]);}
  const g=new THREE.InstancedBufferGeometry();for(const e of['position','normal'])g.setAttribute(e,base.attributes[e]);g.setIndex(base.index);const q=(a,z,nrm)=>new THREE.InstancedBufferAttribute(a,z,nrm);g.setAttribute('aP',q(P,4));g.setAttribute('aD',q(D,4));g.setAttribute('aS',q(S,3));g.setAttribute('aC',q(C,3,true));g.instanceCount=n;
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,(lo+hi)/2,(z0+z1)/2),hypot(x1-x0,hi-lo,z1-z0)/2+8);const o=new THREE.Mesh(g,m);o.customDepthMaterial=dm;o.castShadow=!touch;o.receiveShadow=true;o.matrixAutoUpdate=false;o.position.set(t.ox,0,t.oz);o.updateMatrix();scene.add(o);total+=n;return{k,t,n,nb,o};}
 const cut=c=>{if(c.o){scene.remove(c.o);const g=c.o.geometry;g.deleteAttribute('position');g.deleteAttribute('normal');g.setIndex(null);g.dispose();total-=c.n;}cells.delete(c.k);};
 const sort=t=>{const F=t.o.fronts,M=new Map();for(let k=0;k<F.length;k+=FRONT_N){const x=(F[k]+F[k+2])/2,z=(F[k+1]+F[k+3])/2,q=floor(x/CELL)+','+floor(z/CELL);let c=M.get(q);if(!c)M.set(q,c=Object.assign([],{x:(floor(x/CELL)+.5)*CELL,z:(floor(z/CELL)+.5)*CELL,y:F[k+4]}));c.push(k);}return M;};
 return{m,cells,get total(){return total;},clear(){for(const c of[...cells.values()])cut(c);wait=0;},forget(t){for(const c of[...cells.values()])if(c.t==t)cut(c);t.fr=null;},
  // on: is the player down in the city at all; work: milliseconds that may be spent on new fronts
  update(eye,dt,on,work=2){u.uEye.value.copy(eye);for(const c of cells.values())if(c.o){c.o.visible=on;if(c.o.position.x!=c.t.ox||c.o.position.z!=c.t.oz){c.o.position.set(c.t.ox,0,c.t.oz);c.o.updateMatrix();}}if(!on||(wait-=dt)>0)return;wait=.12;
   const L=[];for(const t of T.values()){if(!t.o?.fronts||!t.solid)continue;const x=eye.x-t.ox,z=eye.z-t.oz;t.fr??=sort(t);if(x<-R||z<-R||x>t.ts_+R||z>t.ts_+R)continue;for(const[q,c]of t.fr){const d=hypot(c.x-x,c.z-z,max(0,abs_(eye.y-c.y)-20));if(d<R+CELL*.5)L.push([d,t.k+'/'+q,t,c]);}}
   const keep=new Set(L.map(l=>l[1]));for(const c of[...cells.values()])if(!keep.has(c.k)||T.get(c.t.k)!=c.t)cut(c);
   L.sort((a,b)=>a[0]-b[0]);const t0=performance.now();for(const[d,k,t,c]of L){const q=cells.get(k);if(q){if(q.o)q.o.geometry.instanceCount=d<R*.62?q.n:q.nb;continue;}if(total>PER||performance.now()-t0>work){wait=0;continue;}cells.set(k,plant(k,t,c));}}};}
const abs_=Math.abs;
