// The airplane: take off from any street, fly over the city, fly to any place on earth and land again.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id),{PI,sin,cos,atan2,asin,hypot,min,max,abs,exp,floor,round,sqrt,log2}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),RAD=PI/180;
// speeds in m/s; beyond HOP metres a flight goes above the clouds and comes out near its destination
const SLOW=30,CRUISE=62,FAST=135,CEIL=2600,HOP=15000,NEAR=3600;
const km=d=>d<950?max(10,round(d/10)*10)+' m':d<9950?(d/1000).toFixed(1)+' km':round(d/1000).toLocaleString('en')+' km';

// ---------- the machine: a small float plane, nose towards -z, floats at y=0
function build(paint,glow){const g=new THREE.Group(),M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o}),cream=M('#f6ecdc'),dark=M('#23202a'),glass=M('#16202c',{metalness:.7,roughness:.12,envMapIntensity:1.8});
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
 // propeller
 const prop=new THREE.Group();prop.position.set(0,1.95,-3.05);const pb=new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(.17,2.3,.05),new THREE.BoxGeometry(2.3,.17,.05)]),dark),nose=new THREE.Mesh(new THREE.ConeGeometry(.24,.5,14).rotateX(-PI/2),cream),disc=new THREE.Mesh(new THREE.CircleGeometry(1.2,28),new THREE.MeshBasicMaterial({color:'#fff1dc',transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}));prop.add(pb,nose,disc);g.add(prop);
 // lights at the tips, red to the left and green to the right
 for(const[x,c]of[[-5.9,'#ff2a2a'],[5.9,'#2aff6a']]){const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(c).multiplyScalar(1.6),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));l.position.set(x,3.25,-.6);l.scale.setScalar(.7);g.add(l);}
 g.userData={prop,pb,disc};g.rotation.order='YXZ';return g;}

export function createPlane(X){const{W,S,T,scene,touch,key_,stick,nav,streets,H,wetAt,level,walls,surf,long,toW,toU,lat,lon,mx,my,note,chime,show,thud,go,fogBase}=X;
 let on=false,phase='',t=0,v=0,bank=0,pitch=0,dest=null,auto=false,ground=false,L=null,spin=0,bumpT=0,moving=false,fast=0,slow=0,told=false,hudT=0,shown='',warn=0,circ=0,cloud=0,calm=0;
 let g=null;const blob=new THREE.Mesh(new THREE.PlaneGeometry(13,10).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:X.glow,color:0,transparent:true,depthWrite:false}));blob.renderOrder=3;blob.visible=false;scene.add(blob);
 const fx=()=>-sin(S.h),fz=()=>-cos(S.h);
 // ---------- the land further out: map squares of about six kilometres, painted flat, under and beyond the real streets
 const C=new Map();let cbusy=0,cgen=0;const N=32;
 const cell=(x,z)=>[floor((W.X+(x+W.fx)/W.ts)/4),floor((W.Y+(z+W.fy)/W.ts)/4)];
 const org=c=>[(c.x*4-W.X)*W.ts-W.fx,(c.y*4-W.Y)*W.ts-W.fy];
 function carpetH(x,z){const[a,b]=cell(x,z),c=C.get(a+','+b);if(!c?.h)return null;const[ox,oz]=org(c),u=clamp((x-ox)/W.ts/4*N,0,N-.001),w=clamp((z-oz)/W.ts/4*N,0,N-.001),i=floor(u),j=floor(w),k=j*(N+1)+i,p=u-i,q=w-j;return lerp(lerp(c.h[k],c.h[k+1],p),lerp(c.h[k+N+1],c.h[k+N+2],p),q);}
 function carpet(){const ax=S.x+S.vx*14,az=S.z+S.vz*14,[a,b]=cell(ax,az),side=W.ts*4;for(const c of C.values()){const[ox,oz]=org(c),d=hypot(ox+side/2-S.x,oz+side/2-S.z);if(d>side*2.4){C.delete(c.k);free(c);}}
  let best=null,bd=1e9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=a+i,y=b+j,k=x+','+y;if(y<0||y>4095)continue;const o=C.get(k);if(o&&!(o.st=='err'&&performance.now()>o.again))continue;const[ox,oz]=org({x,y}),d=hypot(ox+side/2-ax,oz+side/2-az);if(d<bd){bd=d;best={k,x,y,n:o?.n||0};}}
  if(best&&cbusy<2){const c=best,my_=cgen;C.set(c.k,c);cbusy++;long({carpet:[((c.x%4096)+4096)%4096,c.y,touch?512:1024,X.soil()]}).then(r=>{cbusy--;if(my_!=cgen||C.get(c.k)!=c){r?.img.close();return;}if(!r){c.st='err';c.n++;c.again=performance.now()+2000*c.n;return;}lay(c,r);});}
  // where the real squares stand, the painted land makes room
  for(const c of C.values())if(c.m)for(let j=0;j<4;j++)for(let i=0;i<4;i++){const q=T.get(c.x*4+i+','+(c.y*4+j));c.mask[j*4+i]=q?.solid?1:0;}}
 function lay(c,r){c.h=r.h;c.low=r.h.reduce((a,b)=>min(a,b),1e9);const s=W.ts*4,P=new Float32Array((N+1)**2*3),U=new Float32Array((N+1)**2*2),I=[];for(let j=0,k=0;j<=N;j++)for(let i=0;i<=N;i++,k++){P.set([i/N*s,r.h[k]-2,j/N*s],k*3);U.set([i/N,j/N],k*2);if(i<N&&j<N)I.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('uv',new THREE.BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();const x=new THREE.Texture(r.img);x.flipY=false;x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;x.onUpdate=()=>{r.img.close();x.onUpdate=null;};x.needsUpdate=true;
  c.mask=new Float32Array(16);const m=new THREE.MeshStandardMaterial({map:x,roughness:1});m.onBeforeCompile=s=>{s.uniforms.uM={value:c.mask};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uM[16];').replace('#include <map_fragment>','ivec2 kM=ivec2(clamp(vMapUv*4.,0.,3.99));if(uM[kM.y*4+kM.x]>.5)discard;\n#include <map_fragment>');};m.customProgramCacheKey=()=>'carpet';
  c.m=new THREE.Mesh(q,m);const[ox,oz]=org(c);c.m.position.set(ox,0,oz);c.m.renderOrder=-9.2;c.m.matrixAutoUpdate=false;c.m.updateMatrix();c.x_=x;scene.add(c.m);c.st='ok';}
 function free(c){if(!c.m)return;scene.remove(c.m);c.m.geometry.dispose();c.m.material.dispose();c.x_.dispose();c.m=null;}
 function strip(){cgen++;for(const c of C.values())free(c);C.clear();}
 const low=()=>{let y=1e9;for(const c of C.values())if(c.low<y)y=c.low;return y;};
 // the ground or the water under a point
 function gy(x,z){const q=X.tileAt(x,z);if(q?.HG&&q.o){const h=H(x,z);return wetAt(x,z)?level(q,h):h;}return carpetH(x,z)??(ground?S.y:min(S.y,X.last??0));}

 // ---------- up and away
 const legs=o=>{document.body.classList.toggle('fly',o);for(const i of['stick','fastB','slowB'])show(i,o);if(!o){fast=slow=0;for(const i of['fastB','slowB'])$(i).classList.remove('on');stick.x=stick.y=0;}};
 function begin(){if(!g){g=build(X.paint(),X.glow);scene.add(g);}on=S.plane=S.fly=true;S.nr=null;S.wet=false;g.visible=blob.visible=true;X.car().visible=false;legs(true);bank=pitch=0;ground=false;L=null;X.snap();$('door').textContent='Land';show('door',true);$('street').firstChild.textContent='In the air';X.street('');}
 function launch(){if(on||moving||S.deep||S.foot||S.sunk)return false;const trip=X.trip(),was=trip.on;if(trip.live)trip.leave();nav.setAuto(false);nav.stop();X.setFast(1);begin();phase='up';t=0;v=max(9,abs(S.vf||0)*.8);auto=false;dest=null;thud(.5);if(!told||was){told=true;note('Up you go',was?'Your road trip waits. Carry on with it from Go to.':touch?'Stick: up climbs, down dives, sideways turns':'Up climbs, down dives, left and right turn. Shift is faster, Space slower',5);}return true;}
 // back to being a car, on the street where the plane has come down
 function end(){if(!on)return;on=S.plane=S.fly=false;phase='';auto=false;dest=null;legs(false);if(g)g.visible=false;blob.visible=false;X.car().visible=true;strip();X.fog(null);panel(false);$('auto').classList.remove('on');S.shake=0;S.vy=S.roll=S.pitch=S.yaw=S.steer=S.slip=0;X.snap();}
 function settle(q,sp=0){const e=q.e,A=nav.nodes[e.a],B=nav.nodes[e.b],l=e.l||1,ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,o=X.side()*(e.r.o?0:min(e.r.w/4,2.4)),x=q.x-uz*o,z=q.z+ux*o;end();X.onStreet(x,z,surf(e.r,x,z),atan2(-ux,-uz),sp);}
 const spot=(x,z)=>nav.snaps(x,z,e=>e.r.t?1e5:e.r.b?500:e.r.k<2||e.r.k>5||e.r.l?120:0,3).find(q=>!q.e.r.t);
 function land(){if(!on||phase=='down'||moving)return;const near=dest&&hypot(dest.x-S.x,dest.z-S.z)<1500,q=(near&&spot(dest.x,dest.z))||(ground?spot(S.x,S.z):spot(S.x+fx()*250,S.z+fz()*250)||spot(S.x,S.z));
  if(!q||q.d>1400){note('No street down there','Fly closer to land, or set it down on the water',4);return;}
  // glide in along the street, over the roofs first
  const A=nav.nodes[q.e.a],B=nav.nodes[q.e.b],l=q.e.l||1;let ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,flip=false;if(!q.e.r.o&&ux*(q.x-S.x)+uz*(q.z-S.z)<0){ux=-ux;uz=-uz;flip=true;}const o=X.side()*(q.e.r.o?0:min(q.e.r.w/4,2.4)),x=q.x-uz*o,z=q.z+ux*o,y=surf(q.e.r,x,z),d=hypot(x-S.x,z-S.z),up=max(0,S.y-y),c=min(130,40+d*.3);
  const T_=clamp(max(d/50,up/45),3.4,15),k=clamp(v*T_/4.8,25,900);L={q,flip,ux,uz,p:[[S.x,S.y,S.z],[S.x+fx()*k,S.y+min(20,up*.1),S.z+fz()*k],[x-ux*c,y+min(max(40,up*.35),110),z-uz*c],[x,y,z]],T:T_,arrive:near?dest:null};phase='down';t=0;ground=false;if(near)panel(false);for(const c of streets.TR)if(hypot(c.x-x,c.z-z)<14)streets.lose(c);}
 function glide(dt){t+=dt;const k=min(1,t/L.T),u=1-(1-k)**1.6,m=1-u,[a,b,c,d]=L.p,f=i=>m*m*m*a[i]+3*m*m*u*b[i]+3*m*u*u*c[i]+u*u*u*d[i],ox=S.x,oy=S.y,oz=S.z;S.x=f(0);S.y=max(f(1),min(oy,(X.tileAt(S.x,S.z)?.HG?H(S.x,S.z):-1e9)+.1));S.z=f(2);const dx=S.x-ox,dz=S.z-oz,l=hypot(dx,dz);if(l>1e-4&&dt){const h=atan2(-dx,-dz),r=wrap(h-S.h);bank=lerp(bank,clamp(r/dt*.7,-.7,.7)*(1-u*u*u),1-exp(-5*dt));S.h+=r*(1-exp(-9*dt));v=l/dt;pitch=lerp(pitch,u>.93?.1:clamp(atan2(S.y-oy,l),-.6,.3)*.7,1-exp(-6*dt));S.vx=dx/dt;S.vz=dz/dt;}S.vf=v;pose(dt);
  if(k>=1){const q=L.q,at=L.arrive;let e2=q.e;if(L.flip){const r=nav.nodes[e2.b].out.find(e=>e.b==e2.a&&e.r==e2.r);if(r)e2=r;}thud(.8);settle({...q,e:e2},min(12,v*.6));S.shake=.5;chime();note(at?at.name:'Down safe',at?'You have landed':S.nr?.n||'',4);}}
 const nope=(a,b)=>{if(warn<=0){warn=4;note(a,b,2.5);}};

 // ---------- flying
 function step(dt){if(moving)return;warn-=dt;bumpT-=dt;if(phase=='down'){glide(dt);return;}t+=dt;
  let l=clamp(key_.left-key_.right-stick.x,-1,1),u=clamp(key_.up-key_.down+stick.y,-1,1),want=CRUISE,G=gy(S.x,S.z);const f=fast||X.shift(),s=slow||key_.hand;
  if(auto&&dest&&phase!='up'){if(abs(l)>.35||abs(u)>.35){auto=false;label();note('You’re flying',dest.name+' is still marked',2.6);}else{[l,u,want]=pilot(G);}}else if(phase!='up')want=f?FAST:s?SLOW:CRUISE;
  if(phase=='up'){// straight up between the houses first, then forwards
   const k=min(1,t/4.2);v=lerp(v,8+54*k*k,1-exp(-3*dt));pitch=lerp(pitch,.42*(1-k*k*k)+.05,1-exp(-5*dt));bank=lerp(bank,l*.4*k,1-exp(-3*dt));S.vy=lerp(S.vy||0,30*sin(PI*min(1,k*.9+.1)),1-exp(-4*dt));S.y+=S.vy*dt;S.h+=bank*.5*dt;if(k>=1)phase='fly';move(dt,cos(pitch)*v);X.fog(S.y-G);pose(dt);return;}
  if(ground){// on the water or in a field
   want=f||u>.2||auto?48:s||u<-.2?0:v>16?0:0;v+=clamp(want-v,-(s||u<-.2?16:7)*dt,15*dt);bank=lerp(bank,0,1-exp(-6*dt));pitch=lerp(pitch,0,1-exp(-6*dt));S.h+=l*min(1,v/8)*.8*dt;move(dt,v);G=gy(S.x,S.z);if(G-S.y>2.2){bounce(null,G);}else S.y=G;if(v>27&&(u>.2||auto||f)){ground=false;pitch=.22;S.y+=.4;}pose(dt);return;}
  v+=clamp(want-v,-26*dt,24*dt);bank=lerp(bank,l*1.02,1-exp(-3.4*dt));let climb=u*(u>0?.52:.6);const top=S.y-G;if(top>CEIL-300)climb=min(climb,(CEIL-top)/300*.5);pitch=lerp(pitch,climb,1-exp(-2.8*dt));
  S.h+=sin(bank)*.95*min(1.25,72/max(v,40))*dt;S.vy=sin(pitch)*v;S.y+=S.vy*dt;move(dt,cos(pitch)*v);
  G=gy(S.x,S.z);X.last=G;if(S.y<=G+.05){const n=gy(S.x+fx()*8,S.z+fz()*8);if(S.vy<-17||n-G>4)bounce(null,G);else{ground=true;S.y=G;S.vy=0;thud(.7);if(wetAt(S.x,S.z))X.splash();if(!calm){calm=1;note(wetAt(S.x,S.z)?'Splashdown':'Touchdown',touch?'Stick up takes off again':'Up takes off again',3.5);}}}
  X.fog(S.y-G);pose(dt);if(dest)towards(dt);}
 function move(dt,sp){const hit=phase=='fly'&&!auto,n=max(1,Math.ceil(sp*dt/1.6));for(let i=0;i<n;i++){S.x+=fx()*sp*dt/n;S.z+=fz()*sp*dt/n;if(hit&&crash())break;}S.vx=fx()*sp;S.vz=fz()*sp;S.vf=sp;S.spin=0;}
 // houses: bounce off the walls, hop over the roofs
 function crash(){let r=null;for(const o of[2.4,-1.5]){let bd=1e9,b=null;walls(S.x+fx()*o,S.z+fz()*o,(s,i,px,pz)=>{if(S.y>s[i+7]+.2||S.y+2.6<s[i+6])return;const dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],l=hypot(dx,dz)||1,q=((px-s[i])*dx+(pz-s[i+1])*dz)/l,c=clamp(q,0,l),d=hypot(px-s[i]-dx/l*c,pz-s[i+1]-dz/l*c);if(d<bd){bd=d;b=[s[i+4],s[i+5],(px-s[i])*s[i+4]+(pz-s[i+1])*s[i+5],c==q,s[i+7]];}});if(b&&(b[2]>=0?bd<2.2:b[3]&&bd<18)){r=[...b,bd];break;}}
  if(!r)return false;const[nx,nz,sd,,roof]=r;if(roof-S.y<5||sd<-3){S.y=roof+.6;pitch=max(pitch,.18);knock(.35);return false;}const vn=fx()*nx+fz()*nz;S.x+=nx*(2.4-sd);S.z+=nz*(2.4-sd);if(vn<0){const a=fx()-1.7*vn*nx,b=fz()-1.7*vn*nz;S.h=atan2(-a,-b);v=max(SLOW,v*(1+vn*.5));}pitch=max(pitch,.35);knock(1);nope('Bump','Mind the houses');return true;}
 const knock=k=>{if(bumpT<=0){bumpT=.5;thud(k);S.shake=max(S.shake,k);}};
 function bounce(n,G){S.y=G+1.2;pitch=.4;v=max(SLOW,v*.65);ground=false;knock(1);}
 function pose(dt){place_();spin+=dt*(ground&&v<2?9:34);const{prop,pb}=g.userData;prop.rotation.z=spin;pb.visible=true;}
 function place_(){g.position.set(S.x,S.y+(ground&&wetAt(S.x,S.z)?sin(X.time()*1.9)*.07-.25:0),S.z);g.rotation.set(pitch,S.h,bank);}
 // ---------- flying by itself
 function pilot(G){const dx=dest.x-S.x,dz=dest.z-S.z,d=hypot(dx,dz);let e=wrap(atan2(-dx,-dz)-S.h),hi=G;for(const q of[300,700,1200]){hi=max(hi,gy(S.x+fx()*q,S.z+fz()*q));}const far_=d>HOP,alt=hi+(far_?700:clamp(d*.16,190,460));if(d<650&&!far_){circ=1;}if(circ&&d<1100)e=wrap(atan2(-dx,-dz)-S.h-1.45*clamp(1-(d-420)/600,0,1));return[clamp(e*1.7,-1,1),clamp((alt-S.y)/70,-.8,1),far_?FAST:d<1500?46:d>5000?FAST:CRUISE];}
 function set(it){let[x,z]=it.lat!=null?toW(mx(it.lon),my(it.lat)):[it.x,it.z];const[u,w]=toU(x,z);return{...it,x,z,lat:it.lat??lat(w),lon:it.lon??lon(u)};}
 function flyTo(it){if(moving)return;if(S.foot)X.pickCar();const d=set(it);if(!on&&!launch()){note('Not from here','Drive out into the open first',4);return;}if(phase=='down')phase='fly';dest=d;auto=true;circ=0;cloud=0;label();note('To '+d.name,far()>HOP?km(far())+' as the bird flies':'The plane flies by itself. Move the stick to take over.',4.5);}
 // the shortest way over the globe
 const here=()=>{const[u,w]=toU(S.x,S.z);return[lat(w)*RAD,lon(u)*RAD];};
 function arc(a,b){const[p,q]=a,[r,s]=b,d=2*asin(sqrt(min(1,sin((r-p)/2)**2+cos(p)*cos(r)*sin((s-q)/2)**2)));return{d:d*6371e3,at(f){if(d<1e-9)return[p,q];const A=sin((1-f)*d)/sin(d),B=sin(f*d)/sin(d),x=A*cos(p)*cos(q)+B*cos(r)*cos(s),y=A*cos(p)*sin(q)+B*cos(r)*sin(s),z=A*sin(p)+B*sin(r);return[atan2(z,hypot(x,y)),atan2(y,x)];}};}
 const far=()=>arc(here(),[dest.lat*RAD,dest.lon*RAD]).d;
 const course=(a,b)=>atan2(-sin(b[1]-a[1])*cos(b[0]),-(cos(a[0])*sin(b[0])-sin(a[0])*cos(b[0])*cos(b[1]-a[1])));
 function label(){$('auto').textContent=auto?'Take over':'Self-fly';$('auto').classList.toggle('on',auto);}
 function panel(o){show('nav',o);show('auto',o);document.body.classList.toggle('navon',o);shown='';if(!o)$('navA').style.transform='';}
 function towards(dt){const A=arc(here(),[dest.lat*RAD,dest.lon*RAD]),d=A.d,big=d>HOP;if(!big){const[x,z]=toW(mx(dest.lon),my(dest.lat));dest.x=x;dest.z=z;}else{const h=course(here(),A.at(.02));dest.x=S.x-sin(h)*d;dest.z=S.z-cos(h)*d;}
  if((hudT-=dt)<0){hudT=.15;if(!shown)panel(true);$('navA').setAttribute('d','M30 52V12M18 24 30 11l12 13');$('navA').style.transformOrigin='30px 30px';$('navA').style.transform=`rotate(${-wrap(atan2(-(dest.x-S.x),-(dest.z-S.z))-S.h)/RAD}deg)`;const s=[km(d),dest.name,big?auto?'Climbing above the clouds':'Self-fly takes you there':auto?'The plane flies by itself':d<1500?'Press Land to go down here':'You are flying'].join('|');if(s!=shown){shown=s;const[a,b,c]=s.split('|');$('navD').textContent=a;$('navT').textContent=b;$('navR').textContent=c;}}
  if(big&&auto){cloud+=dt;if(cloud>5&&S.y-gy(S.x,S.z)>240||cloud>16)hop();}
  else if(!big&&auto&&d<1000){const q=spot(dest.x,dest.z);if(q&&q.d<1400&&X.tileAt(dest.x,dest.z)?.solid)land();else if(X.tileAt(dest.x,dest.z)?.done){nope(dest.name,'There is no street to land on. Take over and set it down on the water.');warn=20;}}}
 // ---------- above the clouds: the world is taken down here and set up again near the destination
 async function hop(){if(moving)return;const it=dest,a=here(),b=[it.lat*RAD,it.lon*RAD],A=arc(a,b),p=A.at(1-NEAR/A.d),h=course(p,b);moving=true;if(X.space()){// up over the globe and down again, without a cut
   show('post',false);const ok=await go(it.name,p[0]/RAD,p[1]/RAD,it.cc||'',{h,air:430,at:[it.lat,it.lon],sky:1});moving=false;if(!ok)return;up(h);dest=set(it);dest.cc=it.cc;auto=true;circ=cloud=0;label();panel(true);return;}
  const t0=performance.now();card(it.name,`${km(A.d)} through the air`);const done=picture(A,()=>clamp((performance.now()-t0)/5200,0,1));
  const ok=await go(it.name,p[0]/RAD,p[1]/RAD,it.cc||'',{h,air:430,at:[it.lat,it.lon]});await new Promise(r=>setTimeout(r,max(0,5400-performance.now()+t0)));done();show('post',false);moving=false;if(!ok){lost();return;}
  up(h);dest=set(it);dest.cc=it.cc;auto=true;circ=cloud=0;label();panel(true);note(it.name,'Coming down through the clouds',4);}
 function up(h){begin();phase='fly';t=0;v=CRUISE;S.h=h;S.vy=0;S.vx=fx()*v;S.vz=fz()*v;X.fog(400);place_();}
 function lost(){on||begin();end();X.title();}
 // far from where the city was set up, numbers get coarse and memory fills: set up again right here
 async function anew(){if(moving||phase!='fly')return;const[la,lo]=here(),h=S.h,it=dest,a=auto,alt=max(120,S.y-gy(S.x,S.z));moving=true;card('Through a cloud','Looking for what lies below');$('post').children[1].style.display='none';const ok=await go('Below the clouds',la/RAD,lo/RAD,'',{h,air:alt});show('post',false);moving=false;if(!ok)return lost();up(h);if(it){dest=set(it);auto=a;label();panel(true);}}
 function card(a,b){const p=$('post');p.children[0].textContent=a;p.children[1].style.display='';p.children[2].textContent=b;show('post',true);}
 // the flight on a small map of the world, drawn while the city is being built
 function picture(A,f){const cv=$('post').children[1],w=cv.clientWidth||320,h=cv.clientHeight||300,q=min(2,devicePixelRatio),P=[];cv.width=w*q;cv.height=h*q;const c=cv.getContext('2d');let last=null;for(let i=0;i<=64;i++){const[a,o]=A.at(i/64);let u=mx(o/RAD);const v_=my(clamp(a/RAD,-84,84));if(last!=null){while(u-last>.5)u--;while(u-last<-.5)u++;}last=u;P.push([u,v_]);}
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=min(...xs),x1=max(...xs),y0=min(...ys),y1=max(...ys),k=min((w-70)/(x1-x0||1e-9),(h-70)/(y1-y0||1e-9),256*2**11),ox=w/2-(x0+x1)/2*k,oy=h/2-(y0+y1)/2*k,z=clamp(floor(log2(k/300)),0,10),n=2**z,s=k/n,sea=[],line=[];let live=true;
  for(let x=floor(-ox/s);x<(w-ox)/s;x++)for(let y=max(0,floor(-oy/s));y<min(n,(h-oy)/s);y++)long({atlas:[z,((x%n)+n)%n,y]}).then(r=>{if(!live||!r)return;const path=({p,n:m},shut)=>{const q=new Path2D();let i=0;for(const l of m){for(let j=0;j<l;j++,i+=2)j?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);if(shut)q.closePath();}return q;};sea.push([x,y,path(r.water,true),path(r.land)]);});
  const pt=([u,v_])=>[ox+u*k,oy+v_*k],dot=([x,y],r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
  const draw=()=>{if(!live)return;requestAnimationFrame(draw);c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,w,h);c.save();c.beginPath();c.roundRect(0,0,w,h,22);c.clip();c.fillStyle='#74416f';c.fillRect(0,0,w,h);for(const[x,y,a,b]of sea){c.save();c.beginPath();c.rect(ox+x*s-.3,oy+y*s-.3,s+.6,s+.6);c.clip();c.translate(ox+x*s,oy+y*s);c.scale(s,s);c.fillStyle='#2b1747';c.fill(a);c.strokeStyle='#ffd9a060';c.lineWidth=1/s;c.stroke(b);c.restore();}
   c.lineCap='round';c.setLineDash([2,8]);c.strokeStyle='#fff6ee';c.lineWidth=2.6;c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo'](...pt(p)));c.stroke();c.setLineDash([]);const e=f(),i=min(63,floor(e*64)),g_=e*64-i,m=[lerp(P[i][0],P[i+1][0],g_),lerp(P[i][1],P[i+1][1],g_)],M=pt(m);c.strokeStyle='#ffb45e';c.lineWidth=3.6;c.beginPath();for(let j=0;j<=i;j++)c[j?'lineTo':'moveTo'](...pt(P[j]));c.lineTo(...M);c.stroke();dot(pt(P[0]),5,'#ffb45e');dot(pt(P[64]),7,'#ff3d81');
   c.translate(...M);c.rotate(atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0])+PI/2);icon(c,1.25);c.restore();};draw();return()=>{live=false;sea.length=0;};}
 // seen from above, nose up
 const icon=(c,k)=>{c.save();c.scale(k,k);c.beginPath();c.moveTo(0,-15);c.quadraticCurveTo(3,-13,3,-7);c.lineTo(17,-5);c.lineTo(17,0);c.lineTo(3,1);c.lineTo(1.8,10);c.lineTo(7,12);c.lineTo(7,15);c.lineTo(-7,15);c.lineTo(-7,12);c.lineTo(-1.8,10);c.lineTo(-3,1);c.lineTo(-17,0);c.lineTo(-17,-5);c.lineTo(-3,-7);c.quadraticCurveTo(-3,-13,0,-15);c.closePath();c.strokeStyle='#1a0620';c.lineWidth=4;c.lineJoin='round';c.stroke();c.fillStyle='#fff';c.fill();c.restore();};
 // the destination on the round map: at the rim while it is further away
 function mark(c,z){if(!dest)return;const dx=dest.x-S.x,dz=dest.z-S.z,d=hypot(dx,dz)||1,k=min(1,130/z/d);c.strokeStyle='#46e6ff';c.lineWidth=4/z;c.setLineDash([8/z,10/z]);c.beginPath();c.moveTo(0,0);c.lineTo(dx*k,dz*k);c.stroke();c.setLineDash([]);c.fillStyle='#46e6ff';c.beginPath();c.arc(dx*k,dz*k,9/z,0,7);c.fill();}
 // ---------- every frame, after the step
 const cp=new THREE.Vector3(),ct=new THREE.Vector3(),cl=new THREE.Vector3(),off=new THREE.Vector3();let roll=0,ca=0;
 function camera(cam,dt,mode,snap,orbit){const k=snap?1:1-exp(-4.2*dt);ca+=wrap(S.h-ca)*k;const a=ca+orbit;g.userData.disc.visible=mode!=2;if(mode==2){g.updateMatrixWorld();cp.set(0,2.95,-1.55).applyMatrix4(g.matrixWorld);ct.set(-sin(orbit)*40,2.2,-1.55-cos(orbit)*40).applyMatrix4(g.matrixWorld);cam.position.copy(cp);cam.up.set(0,1,0).applyQuaternion(g.quaternion);cam.lookAt(ct);cam.up.set(0,1,0);return;}
  const D=(mode?24:15.5)*(cam.aspect<1?1.18:1),cz=mode?8:5.2;cp.set(sin(a)*D,cz-sin(pitch)*D*.55,cos(a)*D);off.y=lerp(off.y,cp.y,k);off.x=cp.x;off.z=cp.z;cam.position.set(S.x+off.x,S.y+off.y,S.z+off.z);const G=gy(cam.position.x,cam.position.z)+2;if(cam.position.y<G)cam.position.y=G;ct.set(-sin(a)*14,1.6+sin(pitch)*9,-cos(a)*14);cl.set(ct.x,lerp(cl.y,ct.y,k),ct.z);roll=lerp(roll,bank*.28*cos(orbit),k);cam.up.set(0,1,0);cam.lookAt(S.x+cl.x,S.y+cl.y,S.z+cl.z);cam.rotateZ(roll);}
 function draw(){if(!on)return;const G=gy(S.x,S.z),h=S.y-G;blob.position.set(S.x,G+.25,S.z);blob.rotation.y=S.h;blob.material.opacity=.6*clamp(1-h/160,0,1);blob.visible=h<160;blob.scale.setScalar(1+h/90);g.visible=true;}
 function tick(){if(!on||moving)return;carpet();if(hypot(S.x,S.z)>60000||nav.nodes.length>(touch?45000:90000)&&hypot(S.x,S.z)>7000)anew();}
 for(const[id,f]of[['fastB',o=>fast=o],['slowB',o=>slow=o]]){const b=$(id),s=o=>{f(o);b.classList.toggle('on',!!o);};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}s(1);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>s(0));b.addEventListener('contextmenu',e=>e.preventDefault());}
 return{get on(){return on;},get moving(){return moving;},get alt(){return S.y-gy(S.x,S.z);},get ground(){return ground;},get auto(){return auto;},get dest(){return dest;},get phase(){return phase;},get C(){return C;},get v(){return v;},launch,land,end,step,flyTo,camera,draw,tick,mark,icon,gy,low,hop,anew,build,
  self(){if(!dest)return;auto=!auto;circ=0;label();note(auto?'Self-flying':'You’re flying',auto?'Move the stick to take over':dest.name+' is still marked',2.6);},
  forget(){dest=null;auto=false;panel(false);},
  // on the ground right away, for whatever needs a car now
  drop(){if(!on)return;const q=spot(S.x,S.z);if(q)settle(q);else{end();S.y=S.g=X.groundY(S.x,S.z,S.y);}}};}
