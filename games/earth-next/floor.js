// What grows on the ground around the player (v49): grass in blades, ferns, bushes, young trees, fallen branches. The worker says for every two
// metres whether there is lawn, wood or open land (o.mask); the rest is decided here from the place alone, so that everything stands
// where it stood when one comes back. The shapes come from floor_() in tools/grow.js, in two steps of detail; at the end of their reach they sink into the ground.
import * as THREE from 'three';
import {U as SEASON} from './sky.js?v=58';
const {floor,min,max,hypot,sin,cos,abs}=Math,fr=x=>x-floor(x),hash=(a,b=0)=>fr(sin(a*127.1+b*311.7)*43758.5453),ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const noise=(x,z,s)=>{x/=s;z/=s;const i=floor(x),j=floor(z),u=ss(0,1,x-i),v=ss(0,1,z-j),q=(a,b)=>hash(i+a+s,j+b);return(q(0,0)*(1-u)+q(1,0)*u)*(1-v)+(q(0,1)*(1-u)+q(1,1)*u)*v;};
const KINDS=[3,4,5,6,7,8,9,10,11,12,13],LAWN=3,GRASS=4,FERN=5,BUSH=6,TREE=7,MAPLE=8,STICK=9,LOG=10,DAISY=11,HERB=12,DRY=13;
export function createFloor({G,touch,near,inst,T,H,road,C,bare,line,material}){
 // how far each kind is seen, as a share of all; how many of it at once in the two steps
 const CELL=2,FAR=touch?21:44,NEAR=touch?8:13,REACH={3:.55,11:.45,13:.55,9:.7,12:.9},A=new THREE.Vector2(NEAR*.88,NEAR),zero=new THREE.Vector2(-2,-1),none=new THREE.Vector2(1e9,1e9+1),mats=[material(zero,A,0),material(A,none,1)];
 const q={};for(const k of KINDS)q[k]=[0,1].map(l=>inst(G[`floor${k}_${l}`],mats[l],l?touch?130:640:touch?40:120,true));
 const M=new THREE.Matrix4(),sp=new THREE.Sphere(),at=new THREE.Vector3(1e9,0,0);let list=[],open=true,n=0;
 // one square metre by its place in the square of the map: what stands there
 function grow(t,i,j){const out=[],o=t.o,R=o.R,k=R/t.ts,h=(s)=>hash(i*1.37+t.X*.31+s*7.7,j*2.11+t.Y*.17+s),x=(i+.15+.7*h(1))*CELL,z=(j+.15+.7*h(2))*CELL,cls=(a,b)=>o.mask[min(R-1,max(0,floor(b*k)))*R+min(R-1,max(0,floor(a*k)))],c=cls(x,z);if(c<2||bare()&&c!=2)return out;
  const X=t.ox+x,Z=t.oz+z,y=H(X,Z),gx=(H(X+1,Z)-H(X-1,Z))/2,gz=(H(X,Z+1)-H(X,Z-1))/2,steep=hypot(gx,gz);if(steep>.95||y>line())return out;
  const way=road(X,Z,y),d=way?way.d-(way.r<6?2.3:0):9;/* beside streets lies a pavement */if(d<1.25)return out;const wide=d>2.2&&cls(x-1.6,z)>1&&cls(x+1.6,z)>1&&cls(x,z-1.6)>1&&cls(x,z+1.6)>1,U=x+t.X*97.3,V=z+t.Y*61.7;
  const put=(kind,s,sy=s)=>{const w=h(kind+3)*6.283,a=cos(w)*s*16,b=sin(w)*s*16,g=.86+.28*h(kind+9),lean=kind==TREE||kind==MAPLE||kind==BUSH?0:1;out.push({k:kind,x,y,z,s,r:fr(cos(w)*37.7-sin(w)*91.3),g,m:new THREE.Matrix4().set(a,0,b,x,(a*gx-b*gz)*lean,sy*16,(b*gx+a*gz)*lean,y-(lean?0:steep*.25),-b,0,a,z,0,0,0,1)});};
  const n1=noise(U,V,9),n2=noise(U,V,23),r=h(20);
  if(c==3){// a wood: ferns and brambles in patches, dry leaves and thin grass between them
   if(!wide){put(r<.5?GRASS:DRY,.8+.3*h(4));return out;}
   if(n1>.58&&r<.85)put(FERN,.7+.65*h(4));else if(n2>.6&&r<.6||r>.96)put(BUSH,.7+.8*h(4));else if(r<.55)put(GRASS,.6+.5*h(4));else put(DRY,.9+.3*h(4));
   if(n1>.4&&n1<.56&&h(21)<.5)put(GRASS,.6+.5*h(5));if(h(22)<.085)put(h(23)<.6?TREE:MAPLE,.55+.7*h(6));if(h(24)<.07)put(STICK,.8+.5*h(7));if(h(25)<.007&&steep<.3)put(LOG,.8+.4*h(8));}
  else if(c==4){// open land: long grass, flowers in patches, now and then a bush
   put(r<.72?GRASS:LAWN,.75+.5*h(4));if(!wide)return out;if(n1>.6&&h(21)<.7)put(HERB,.75+.5*h(5));if(n2>.66&&h(22)<.35)put(DAISY,1.2);if(h(23)<.012)put(BUSH,.9+.7*h(6));if(h(24)<.003)put(TREE,.7+.5*h(7));}
  else{// lawn
   put(LAWN,.85+.35*h(4),.75+.6*h(5));if(n1>.62&&h(21)<.75)put(DAISY,1);if(wide&&n2>.8&&n1>.45&&h(22)<.45)put(BUSH,.9+.5*h(6));}
  return out;}
 // the cells around the eye; new ones are thought up a few at a time
 function gather(e,budget){list=[];open=false;const R=FAR+CELL;for(const t of T.values()){if(!t.wood||!t.m||!t.o?.mask)continue;const x=e.x-t.ox,z=e.z-t.oz;if(x<-R||z<-R||x>t.ts+R||z>t.ts+R)continue;t.fl??=new Map();if(t.fl.size>9000)t.fl.clear();const lim=floor(t.ts/CELL)-1,q=v=>min(lim,max(0,floor(v/CELL)));
   for(let j=q(z-R);j<=q(z+R);j++)for(let i=q(x-R);i<=q(x+R);i++){if(hypot((i+.5)*CELL-x,(j+.5)*CELL-z)>R)continue;const key=j*4096+i;let L=t.fl.get(key);if(!L){if(budget--<=0&&hypot((i+.5)*CELL-x,(j+.5)*CELL-z)>12){open=true;continue;}t.fl.set(key,L=grow(t,i,j));}for(const p of L)list.push([t,p]);}}
  at.copy(e);}
 return{get shown(){return n;},get list(){return list;},
  update(e,frustum,quick,leaves,cut){n=0;for(const k in q)for(const m of q[k])m.count=0;const ground=H(e.x,e.z);if(e.y-ground>30){at.x=1e9;return done();}if(open||at.distanceTo(e)>1)gather(e,touch?120:400);
   const cov=SEASON.uCov.value,flowers=1-max(SEASON.uAut.value,SEASON.uBare.value,cov),reach=FAR*(quick?.6+.4*quick:.6);
   for(const[t,p]of list){if(T.get(t.k)!=t)continue;const x=p.x+t.ox,z=p.z+t.oz,d=hypot(x-e.x,p.y-e.y,z-e.z),R=reach*(REACH[p.k]??1);if(d>R)continue;let s=1-ss(R*.72,R,d);if(p.k==DAISY||p.k==HERB){s*=flowers;}if(p.k==LAWN||p.k==DRY||p.k==GRASS)s*=1-ss(.25,.8,cov)*(p.k==GRASS?.45:1);if(s<.04)continue;
    sp.center.set(x,p.y+(p.k==TREE||p.k==MAPLE?1.3:.4)*p.s,z);sp.radius=(p.k==LOG||p.k==TREE?2.1:1.7)*p.s;if(!frustum.intersectsSphere(sp))continue;
    M.copy(p.m);const E=M.elements;E[12]+=t.ox;E[14]+=t.oz;E[5]*=s;if(p.k==BUSH||p.k==TREE||p.k==MAPLE)for(const i of[0,2,8,10])E[i]*=s;
    // colour: leaves of young trees and bushes as on the big ones, the rest is worked out from the picture
    const g=p.g,c=p.k==TREE?[.23*g,.265*g,.17*g]:p.k==MAPLE?[.23*g,.24*g,.16*g]:p.k==BUSH?[.25*g,.3*g,.17*g]:p.k==FERN?[.37*g,.37*g,.2*g]:p.k==LAWN?[.42*g,.44*g,.3*g]:[.5*g,.53*g,.36*g];
    for(const l of[0,1]){if(l?d<A.x:d>A.y)continue;const m=q[p.k][l];if(m.count>=m.instanceMatrix.count)continue;m.setMatrixAt(m.count,M);m.instanceColor.array.set(c,m.count*3);m.count++;n++;}
    if((p.k==BUSH||p.k==TREE||p.k==MAPLE)&&d<leaves.R+2.5*p.s&&hypot(x-C.uMe.value.x,z-C.uMe.value.z)>C.uMe.value.w)leaves.take(M.clone(),leaves.set[`floor${p.k}_0`],e,cut,frustum,c,p.r,0,0);}
   done();}};
 function done(){for(const k in q)for(const m of q[k]){m.visible=m.count>0;if(m.count)for(const a of[m.instanceMatrix,m.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;}}}}
