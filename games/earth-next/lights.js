// Traffic lights. The map squares do not say where they stand, so they are worked out: where bigger streets of a town cross.
// Junctions of split carriageways are one junction with one programme. Every light only depends on the place and the clock.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {hypot,atan2,min,max,abs,sin,cos,sqrt,floor,PI}=Math;
// one round of the programme in seconds: green for the main street, amber, all red, then the same for the other one
const G0=17,G1=12,AM=3,AR=1.6,ALL=G0+G1+2*(AM+AR),BACK=85,BIG=1.2;
export const GREEN=0,AMBER=1,RED=2,READY=3;
export function createLights({S,scene,nav,H,touch,side,style,wet,wallDist}){
 const N=nav.nodes,R=touch?260:380,MAX=touch?40:84,SET=new Set();let T=0,scan=0,rev=0,drawn=-1,at={x:1e9,z:1e9},key='',me=null,meT=0,glowK=1;
 const grid=()=>/america|newyork|frisco|sunbelt/.test(style().key);
 // ---------- which junctions have lights
 const chance=n=>{const h=sin(floor(n.x/9)*12.9898+floor(n.z/9)*78.233)*43758.5453;return h-floor(h);};
 const arms=n=>{const o=new Map();for(const e of n.out)if(!o.has(e.b))o.set(e.b,[N[e.b],e]);for(const e of n.inn)if(!o.has(e.a))o.set(e.a,[N[e.a],e]);return[...o.values()].filter(([,e])=>e.r.k>1&&!e.r.t);};
 function meets(n){if(n.deg.size<3)return false;const A=arms(n);if(A.length<3)return false;let m=null;for(const a of A){const r=a[1].r;if(r.r||r.b||r.k>6)return false;if(!m||r.k>m[1].r.k)m=a;}
  const dir=([p,e])=>[(p.x-n.x)/e.l,(p.z-n.z)/e.l],[mx,mz]=dir(m);let c=0;for(const a of A){const[x,z]=dir(a);if(abs(x*mx+z*mz)<.8&&!a[1].r.l)c=max(c,a[1].r.k);}const k=m[1].r.k;
  if(!m[1].r.u)return k>3&&c>3;return grid()?k>3&&c>1&&A.length>3||k>2&&c>2:k>3&&c>2||k==3&&c==3&&(A.length>3||chance(n)<.45)||k>3&&c==2&&A.length>3&&chance(n)<.4;}
 function junction(seed){const set=new Set([seed]),todo=[seed];
  while(todo.length){const n=todo.pop(),seen=new Map([[n,0]]),from=new Map(),Q=[n];while(Q.length){const p=Q.shift(),d=seen.get(p);for(const[q,e]of arms(p)){const l=d+e.l;if(l>27||seen.has(q)||hypot(q.x-seed.x,q.z-seed.z)>42)continue;seen.set(q,l);from.set(q,p);Q.push(q);if(!set.has(q)&&meets(q)){todo.push(q);for(let w=q;w&&w!=n;w=from.get(w))set.add(w);}}}}
  for(const n of set)if(n.J)drop(n.J);
  const J={set,x:0,z:0,A:[],E:[],off:0};for(const n of set){J.x+=n.x/set.size;J.z+=n.z/set.size;}
  for(const n of set)for(const e of n.inn){const a=N[e.a];if(set.has(a)||e.r.k<2||e.r.t)continue;const ux=(n.x-a.x)/e.l,uz=(n.z-a.z)/e.l;J.A.push({J,e,n,ux,uz,k:e.r.k,w:e.r.w,o:e.r.o,g:0});}
  const m=J.A.reduce((a,b)=>!a||b.k*20+b.w>a.k*20+a.w?b:a,null);if(m)for(const a of J.A)a.g=abs(a.ux*m.ux+a.uz*m.uz)>.7?0:1;
  for(const n of set){n.J=J;n.Jd=n.deg.size;}
  if(!m||!J.A.some(a=>a.g)||J.A.length<3&&!J.A.every(a=>a.o)){J.A=[];return;}
  J.off=chance(J)*ALL;
  // the way back from the stop line, for cars that come towards it
  for(const a of J.A){const D=a.n.w/2+6.2;let e=a.e,u=-D-2.6,d=0;a.p=null;for(let i=0;i<30;i++){if(!e.sg||e.sg.d<u){e.sg={a,d:u};J.E.push(e);}const p=N[e.a],q=N[e.b];if(!a.p&&d+e.l>=D){const t=(D-d)/e.l;a.p=[q.x+(p.x-q.x)*t,q.z+(p.z-q.z)*t];a.ux=(q.x-p.x)/e.l;a.uz=(q.z-p.z)/e.l;}d+=e.l;u+=e.l;if(d>BACK||p.J?.A.length)break;let b=null,bc=.8;for(const f of p.inn){if(f.a==e.b||f.r.k<2||f.r.t)continue;const f0=N[f.a],c=((q.x-p.x)*(p.x-f0.x)+(q.z-p.z)*(p.z-f0.z))/(e.l*f.l);if(c>bc){bc=c;b=f;}}if(!b)break;e=b;}
   if(!a.p){const p=N[a.e.a];a.p=[p.x,p.z];}
   let far=0;for(const n of set)far=max(far,(n.x-a.n.x)*a.ux+(n.z-a.n.z)*a.uz);a.far=far+a.n.w/2+2.6;}
  SET.add(J);rev++;}
 function drop(J){for(const e of J.E)if(e.sg?.a.J==J)e.sg=null;for(const n of J.set)if(n.J==J)n.J=null;SET.delete(J);rev++;}
 function look(){for(const J of SET)if(hypot(J.x-S.x,J.z-S.z)>R+160)drop(J);for(let i=0;i<N.length;i++){const n=N[i];if(n.deg.size<3||abs(n.x-S.x)>R||abs(n.z-S.z)>R)continue;if(n.J){if(n.Jd==n.deg.size)continue;}else if(n.J0==n.deg.size)continue;const J=n.J;if(J)drop(J);if(meets(n))junction(n);else n.J0=n.deg.size;}}
 // ---------- what they show
 function state(J,g){const t=(T+J.off)%ALL,s=g?(t-G0-AM-AR+ALL)%ALL:t,G=g?G1:G0;return s<G?GREEN:s<G+AM?AMBER:s>ALL-1.1&&!grid()?READY:RED;}
 const since=(J,g)=>{const t=(T+J.off)%ALL;return g?(t-G0-AM-AR+ALL)%ALL:t;};
 // the way to the stop line for whoever has to stop there, else a long way
 function stop(e,rem,v){const s=e.sg;if(!s)return 1e9;const d=rem+s.d;if(d<-2.5)return 1e9;const q=state(s.a.J,s.a.g);if(q==GREEN||q==AMBER&&d<v*v/11)return 1e9;return max(0,d);}
 // the next light on a route
 function ahead(P,i,prog,v){for(i=max(1,i);i<P.length&&P[i-1].d<prog+BACK;i++){const s=P[i-1].e.sg;if(!s||P[i].end)continue;const d=P[i].d-prog+s.d;if(d<-2.5||d>BACK)continue;const q=state(s.a.J,s.a.g);return{d:max(0,d),q,halt:!(q==GREEN||q==AMBER&&d<v*v/11),fresh:q==GREEN&&since(s.a.J,s.a.g)<9};}return null;}
 // does the player wait at a light? then nobody behind should lose patience
 function mine(){me=null;if(S.foot||S.plane)return;const fx=-sin(S.h),fz=-cos(S.h);for(const e of nav.near(S.x,S.z)){const s=e.sg;if(!s)continue;const p=nav.proj(e,S.x,S.z);if(p.d>e.r.w/2+1)continue;const a=N[e.a],b=N[e.b];if(((b.x-a.x)*fx+(b.z-a.z)*fz)/e.l<.6)continue;const d=e.l*(1-p.t)+s.d;if(d<-4||d>60)continue;const q=state(s.a.J,s.a.g);if(!me||d<me.d)me={d,q,wait:q!=GREEN||since(s.a.J,s.a.g)<9};}}
 // ---------- how they look: posts, arms, housings, lenses and a soft glow that carries further than the lens
 const post=new THREE.MeshStandardMaterial({color:0x5d6166,roughness:.6,metalness:.3}),box=new THREE.MeshStandardMaterial({roughness:.55}),lensM=new THREE.MeshBasicMaterial({toneMapped:false});
 const glowM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uK:{value:1}},vertexShader:'varying vec2 q;varying vec3 c;void main(){q=uv*2.-1.;c=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz)*(1.+.012*-p.z);vec3 f=normalize(mat3(modelViewMatrix)*instanceMatrix[2].xyz);c*=smoothstep(.05,.4,dot(f,normalize(-p.xyz)));p.xy+=position.xy*s;p.z+=.25;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 q;varying vec3 c;uniform float uK;void main(){float r=max(0.,1.-length(q));gl_FragColor=vec4(c*uK*r*r*r,1.);}'});
 const visor=y=>new THREE.CylinderGeometry(.135,.135,.17,8,1,true,PI/2,PI).rotateX(PI/2).translate(0,y,.17),bare=g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');return g;};
 const head=mergeGeometries([new THREE.BoxGeometry(.33,1,.18),new THREE.BoxGeometry(.5,1.18,.02).translate(0,0,-.05),visor(.31),visor(0),visor(-.31)].map(bare));box.side=THREE.DoubleSide;
 const inst=(g,m,n,o={})=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.count=0;Object.assign(q,o);scene.add(q);return q;},col=q=>{q.setColorAt(0,new THREE.Color());return q;};
 const posts=inst(new THREE.CylinderGeometry(.065,.085,1,7).translate(0,.5,0),post,MAX,{castShadow:true}),armsM=inst(new THREE.BoxGeometry(1,.09,.09).translate(.5,0,0),post,MAX,{castShadow:true}),heads=col(inst(head,box,MAX*2,{castShadow:true})),lens=col(inst(new THREE.CircleGeometry(.115,12),lensM,MAX*6)),glow=col(inst(new THREE.PlaneGeometry(2,2),glowM,MAX*2,{renderOrder:3}));
 const o=new THREE.Object3D(),C=(r,g,b)=>new THREE.Color().setRGB(r,g,b),OFF=[C(.05,.008,.006),C(.05,.03,.004),C(.004,.035,.02)],ON=[C(5,.35,.16),C(4.6,1.9,.12),C(.25,3.7,1.7)],HALO=[C(1.5,.1,.05),C(1.35,.55,.04),C(.08,1.1,.5)],lit=[[2],[1],[0],[0,1]];
 let L=[];
 function build(){L=[];const us=grid(),jp=/japan|korea|china/.test(style().key),W=[];for(const J of SET)for(const a of J.A)if(a.p){const d=hypot(a.p[0]-S.x,a.p[1]-S.z);if(d<R)W.push([d,a]);}W.sort((a,b)=>a[0]-b[0]);let np=0,na=0,nh=0;const tint=C(...(us?[.55,.36,.03]:[.03,.035,.035]));
  for(const[,a]of W){if(np>=MAX)break;const s=side(),far=us||jp,rx=-a.uz*s,rz=a.ux*s,cx=far?a.n.x+a.ux*a.far:a.p[0],cz=far?a.n.z+a.uz*a.far:a.p[1];let q=1,x=0,z=0,ok=false;for(q of[1,-1]){if(q<0&&!a.o)break;const u=(a.w/2+.85)*q;x=cx+rx*u;z=cz+rz*u;if(wallDist(x,z)>.35&&!wet(x,z)){ok=true;break;}}if(!ok)continue;
   const arm=far||a.w>7.6,y=H(x,z),tall=arm?6:3.35,rot=atan2(-a.ux,-a.uz),reach=arm?.85+(a.o?a.w*.5:a.w/4):0;
   o.scale.set(1,tall,1);o.rotation.set(0,0,0);o.position.set(x,y,z);o.updateMatrix();posts.setMatrixAt(np++,o.matrix);
   if(arm){const vx=-rx*q,vz=-rz*q;o.scale.set(reach,1,1);o.rotation.set(0,atan2(-vz,vx),0);o.position.set(x,y+5.85,z);o.updateMatrix();armsM.setMatrixAt(na++,o.matrix);hang(x+vx*reach,y+(jp?5.75:5.35),z+vz*reach,jp);}
   if(!far||!arm)hang(x,y+2.75,z,false);
   function hang(X,Y,Z,flat){X-=a.ux*.16;Z-=a.uz*.16;const h={a,i:nh,q:-1,rot};o.scale.setScalar(BIG);o.rotation.set(0,rot,flat?-PI/2:0,'YXZ');o.position.set(X,Y,Z);o.updateMatrix();heads.setMatrixAt(nh,o.matrix);heads.setColorAt(nh,tint);const X_=cos(rot),Z_=-sin(rot),f=flat?s:0;
    for(let k=0;k<3;k++){const v=(1-k)*.31*BIG;h[k]=[X-a.ux*.1*BIG+(flat?X_*v*(s<0?1:-1):0),Y+(flat?0:v),Z-a.uz*.1*BIG+(flat?Z_*v*(s<0?1:-1):0)];o.rotation.set(0,rot,0);o.position.set(...h[k]);o.updateMatrix();lens.setMatrixAt(nh*3+k,o.matrix);}nh++;L.push(h);}}
  posts.count=np;armsM.count=na;heads.count=glow.count=nh;lens.count=nh*3;for(const m of[posts,armsM,heads,lens])m.instanceMatrix.needsUpdate=true;heads.instanceColor.needsUpdate=true;}
 function show(){let ch=false;for(const h of L){const q=state(h.a.J,h.a.g);if(q==h.q)continue;h.q=q;ch=true;for(let k=0;k<3;k++)lens.setColorAt(h.i*3+k,(lit[q].includes(k)?ON:OFF)[k]);const k=lit[q][0];o.rotation.set(0,h.rot,0);o.scale.setScalar(.95);o.position.set(...h[k]);o.updateMatrix();glow.setMatrixAt(h.i,o.matrix);glow.setColorAt(h.i,HALO[k]);}if(ch)lens.instanceColor.needsUpdate=glow.instanceColor.needsUpdate=glow.instanceMatrix.needsUpdate=true;}
 return{state,stop,ahead,SET,get T(){return T;},get heads(){return L;},get me(){return me;},get calm(){return!!me?.wait;},
  step(dt){T+=dt;if((meT-=dt)<0){meT=.25;mine();}},
  update(dt,night){glowM.uniforms.uK.value=.3+.4*night;if((scan-=dt)<0){scan=.7;look();const k=style().key+side();if(rev!=drawn||k!=key||hypot(S.x-at.x,S.z-at.z)>30){drawn=rev;key=k;at={x:S.x,z:S.z};build();}}show();},
  reset(){SET.clear();L=[];me=null;rev++;scan=0;for(const m of[posts,armsM,heads,lens,glow])m.count=0;}};}
