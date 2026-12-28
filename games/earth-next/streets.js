// Life on the streets: moving cars, parked cars and the pavements people walk on, for any network of streets.
import * as THREE from 'three';
import {pace} from './nav.js?v=49';
import {RIM,TRACK} from './cars.js?v=49';
const {hypot,atan2,min,max,abs,floor,ceil,sqrt,exp,sin,cos,PI,random}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),pick=a=>a[floor(random()*a.length)];
const PAINTS=['#e8e4de','#15161b','#7d828c','#23426f','#b9bcc2','#f0f0f0','#7a1f2c','#2a5548','#c9c2b4','#33363d','#9aa0a8','#a8352c','#1d2f4a'],LEN={hatch:4.05,sedan:4.7,suv:4.55,van:5.3},BRAKE=60,AX={hatch:[-1.225,1.285],sedan:[-1.55,1.61],suv:[-1.475,1.535],van:[-1.72,1.6]};
export function createStreets({sight,S,scene,LK,fleet,H,surf,nav,wallDist,road,hit,ready,touch,side,wet,lights,share}){
 const N=nav.nodes,TR=[],C3=new THREE.Color(),cm=fleet.drive,pm=fleet.park,kinds=['hatch','sedan','suv','van','hatch','sedan'],COUNT=touch?44:76,R=touch?300:400,PARK=touch?140:300,DARK=touch?70:140;let people=null,T=0;
 for(let i=0;i<COUNT;i++)TR.push({kind:kinds[i%6],i,x:1e5,z:0,y:0,h:0,v:0,e:null,roll:0,px:0,pz:0});
 const inst=(g,mat,n,s)=>{const m=LK.carMesh(g,mat,n,new Float32Array(n*3),s);m.frustumCulled=false;m.matrixAutoUpdate=false;scene.add(m);return m;};
 for(const t of TR){C3.set(t.kind=='van'&&random()<.7?'#ece8e2':pick(PAINTS));t.P=C3.toArray();}
 // a few meshes for all cars of the street, moving or parked: for every picture they are filled with the cars that can be seen, the nearest
 // in full (step 0), further ones in simpler shapes (1, 2); the shadows are cast by a very simple shape (3) that is not drawn itself
 const pool=(g,m,n,s)=>{const q=inst(g,m,n,s);q.count=0;q.visible=false;q.n=n;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.geometry.attributes.aPaint.setUsage(THREE.DynamicDrawUsage);return q;},
  ROOM=touch?[16,30,60]:[40,90,200],STEP=touch?[15,42]:[30,80],go={},still={},cast={},wm=[0,1,2].map(s=>pool(fleet.moving.wheel,cm,COUNT*4,s));
 for(const k in LEN){const n=TR.filter(t=>t.kind==k).length;go[k]=[0,1,2].map(s=>pool(fleet.moving[k],cm,n,s));still[k]=[0,1,2].map(s=>pool(fleet.parked[k],pm,ROOM[s],s));const c=cast[k]=pool(fleet.parked[k],pm,touch?70:160,3),g=c.geometry,d={...g.drawRange};c.castShadow=true;c.onBeforeRender=()=>g.setDrawRange(0,0);c.onBeforeShadow=()=>g.setDrawRange(d.start,d.count);}
 const pools=[...wm,...[go,still].flatMap(o=>Object.values(o).flat()),...Object.values(cast)],give=(q,M,P)=>{if(q.count>=q.n)return false;q.setMatrixAt(q.count,M);if(P)q.geometry.attributes.aPaint.setXYZ(q.count,P[0],P[1],P[2]);q.count++;return true;};
 // soft dark under every car, so that it stands on the road
 const dark=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),I=g.createImageData(64,128);
  for(let y=0;y<128;y++)for(let x=0;x<64;x++){const u=max(0,abs(x-31.5)/32*1.45-.72),v=max(0,abs(y-63.5)/64*2.9-2.2),d=1-min(1,hypot(u,v)/.7);I.data[(y*64+x)*4+3]=255*d*d*(3-2*d);}g.putImageData(I,0,0);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0,transparent:true,opacity:.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});})(),slab=new THREE.PlaneGeometry(2.9,1.26).rotateX(-PI/2).translate(0,.06,0);
 const under=n=>{const m=new THREE.InstancedMesh(slab,dark,n);m.frustumCulled=false;m.renderOrder=1;return m;},um=under(COUNT+(touch?70:220)),ownDark=new THREE.Mesh(slab,dark);ownDark.renderOrder=1;scene.add(um);
 // under the player's motorcycle: a slim, faint shade that is darkest where the two wheels touch the ground (at z -.8 and .66)
 const bikeDark=(()=>{const c=document.createElement('canvas');c.width=64;c.height=160;const g=c.getContext('2d'),I=g.createImageData(64,160),W=1.1,L=2.75,bump=(x,z,a,b)=>{const d=max(0,1-(x/a)**2-(z/b)**2);return d*d;};
  for(let y=0;y<160;y++)for(let x=0;x<64;x++){const u=((x+.5)/64-.5)*W,v=((y+.5)/160-.5)*L;I.data[(y*64+x)*4+3]=255*min(1,.5*bump(u,v,.5,1.3)+.5*(bump(u,v+.73,.13,.34)+bump(u,v-.73,.13,.34)));}g.putImageData(I,0,0);
  const m=dark.clone();m.map=new THREE.CanvasTexture(c);const q=new THREE.Mesh(new THREE.PlaneGeometry(W,L).rotateX(-PI/2).translate(0,.06,-.07),m);q.renderOrder=1;q.visible=false;return q;})();
 // ---------- which way next: mostly the bigger street, never back the same way unless it is the only one
 const wt=e=>e.r.k==0?.03:e.r.k==2?.5:e.r.l?.6:1;
 function next(e){const O=N[e.b].out.filter(q=>q.b!=e.a&&!q.r.t);if(!O.length)return N[e.b].out.find(q=>!q.r.t)||null;const A=N[e.a],M=N[e.b],wq=q=>{const C=N[q.b];return wt(q)*(((C.x-M.x)*(M.x-A.x)+(C.z-M.z)*(M.z-A.z))/(e.l*q.l)<-.5?.02:1);};let s=0;for(const q of O)s+=wq(q);s*=random();for(const q of O)if((s-=wq(q))<=0)return q;return O[0];}
 const lane=(r,i)=>side()*(r.o?(r.w>8?(i%2?1:-1)*r.w/4:0):min(r.w/4,2.6)),speed=e=>min(31,pace(e)*(.86+.14*random()));
 const stopAt=n=>n.w/2+3.2,free=t=>{if(t.lock&&t.lock.lock==t)t.lock.lock=null;t.lock=null;};
 function place(t){free(t);for(let k=0;k<14;k++){const a=random()*2*PI,d=t.on?lerp(120,R-20,random()):lerp(30,R-20,sqrt(random())),x=S.x+cos(a)*d,z=S.z+sin(a)*d;if(!ready(x,z))continue;const L=nav.near(x,z);if(!L.length)continue;const e=pick(L);if(random()>wt(e)*(e.r.k<3&&share()>.9?.55:1)||e.l<4)continue;const A=N[e.a],B=N[e.b],u=random()*e.l,ux=(B.x-A.x)/e.l,uz=(B.z-A.z)/e.l,o=lane(e.r,t.i),X=A.x+ux*u-uz*o,Z=A.z+uz*u+ux*o,D=hypot(X-S.x,Z-S.z);if(D<(t.on?120:28)||t.on&&D<230&&(S.x-X)*sin(S.h)+(S.z-Z)*cos(S.h)>D*.45||!ready(X,Z)||TR.some(q=>q!=t&&q.e&&hypot(q.x-X,q.z-Z)<11))continue;
   Object.assign(t,{e,nx:next(e),t:u,v:speed(e)*.6,pc:speed(e),x:X,z:Z,h:atan2(-ux,-uz),y:surf(e.r,X,Z),px:0,pz:0,tilt:0,wj:0,pass:0,lo:0,on:true});return;}t.e=null;t.x=1e5;}
 function traffic(dt,PK=[]){T+=dt;lights.step(dt);const most=COUNT*share();const sv=hypot(S.vx,S.vz);let budget=4;
  for(const t of TR){if(t.i>=most&&(!t.e||hypot(t.x-S.x,t.z-S.z)>140)){if(t.e){free(t);t.e=null;}t.x=1e5;t.on=true;continue;}if(!t.e||hypot(t.x-S.x,t.z-S.z)>R+40||!ready(t.x,t.z)){if(budget-->0||!t.on)place(t);if(!t.e)continue;}
   let e=t.e;const A=N[e.a],B=N[e.b],ux=(B.x-A.x)/e.l,uz=(B.z-A.z)/e.l,rem=e.l-t.t;let lim=t.pc;
   if(t.nx){const p=min(31,pace(t.nx)*.93);if(p<lim)lim=min(lim,sqrt(p*p+7*rem));const C=N[t.nx.b],D=N[t.nx.a],c=((C.x-D.x)*ux+(C.z-D.z)*uz)/t.nx.l,q=c>.96?99:c>.8?9:4.4;lim=min(lim,sqrt(q*q+7*max(0,rem-3)));}
   const sd=lights.stop(e,rem,t.v);t.hold=sd<BRAKE;if(t.hold){lim=min(lim,sd<.25?0:sqrt(6.5*sd));if(t.lock==B)free(t);}
   // one direction at a time over a junction
   if(t.lock&&t.lock!=B&&hypot(t.x-t.lock.x,t.z-t.lock.z)>stopAt(t.lock)+1)free(t);
   if(B.deg.size>2&&!t.hold){const st=stopAt(B);if(rem<st+4+t.v*t.v/8&&t.lock!=B){const o=B.lock;if(!o||!o.e||o.lock!=B||T-B.at>7||abs(cos(o.h-t.h))>.8){free(t);if(!o||!o.e||o.lock!=B||T-B.at>7){B.lock=t;B.at=T;}t.lock=B;t.wj=0;}else if(t.wj<7){if(rem>st-3)lim=min(lim,sqrt(8*max(0,rem-st)));if(t.v<1)t.wj+=dt;}}}
   const near=(x,z,r,y,w=2)=>{if(abs(y-t.y)>2.5)return false;const dx=x-t.x,dz=z-t.z,f=dx*ux+dz*uz;return f>0&&f<r&&abs(-dx*uz+dz*ux)<w;};
   t.pass=max(0,(t.pass||0)-dt);t.lo=lerp(t.lo||0,t.pass?2.9:0,1-exp(-2.2*dt));if(t.pass)lim=min(lim,5);else if(!S.fly&&near(S.x,S.z,6+t.v*1.1,S.y)){lim=0;if(lights.calm)t.hold=true;else if(!S.foot&&sv<.5&&t.v<.5&&(t.wt=(t.wt||0)+dt)>2.5){t.wt=0;t.pass=5;}}else if(!S.fly&&sv>2&&near(S.x+S.vx*1.2,S.z+S.vz*1.2,7+t.v,S.y)&&hypot(S.x-t.x,S.z-t.z)>5)lim=min(lim,1);if(!t.pass)for(const q of PK)if(near(q.x,q.z,7+t.v*1.2,q.y)){lim=0;if(t.v<.5&&(t.wt=(t.wt||0)+dt)>2){t.wt=0;t.pass=6;}break;}
   if(people&&t.v>.2&&(t.wp||0)<4){for(const p of people)if(abs(p.x-t.x)<14&&abs(p.z-t.z)<14&&near(p.x,p.z,5+t.v*.7,t.y,1.5)){lim=0;break;}}t.wp=t.v<.5?(t.wp||0)+dt:max(0,(t.wp||0)-dt*2);
   for(const q of TR)if(q!=t&&q.e&&abs(q.x-t.x)<34&&abs(q.z-t.z)<34&&cos(q.h-t.h)>.3&&near(q.x,q.z,6+t.v*.7,q.y)&&!(t.i<q.i&&(t.x-q.x)*-sin(q.h)+(t.z-q.z)*-cos(q.h)>0)){lim=min(lim,q.v*.7);if(q.hold)t.hold=true;break;}
   // a knot that does not undo itself: start again elsewhere, out of sight
   t.st=t.v<.6?t.hold?t.st||0:(t.st||0)+dt:0;if(t.st>25&&hypot(t.x-S.x,t.z-S.z)>90){place(t);continue;}
   t.v+=clamp(lim-t.v,-14*dt,4*dt);t.t+=t.v*dt;t.roll+=t.v*dt;while(t.t>=e.l){if(!t.nx){t.e=null;break;}t.t-=e.l;e=t.e=t.nx;t.pc=speed(e);t.nx=next(e);}if(!t.e){place(t);continue;}
   const P=N[e.a],Q=N[e.b],vx=(Q.x-P.x)/e.l,vz=(Q.z-P.z)/e.l,o=lane(e.r,t.i)-side()*t.lo,k=1-exp(-5*dt),f=exp(-1.2*dt);t.px*=f;t.pz*=f;t.x=lerp(t.x,P.x+vx*t.t-vz*o+t.px,k);t.z=lerp(t.z,P.z+vz*t.t+vx*o+t.pz,k);t.h+=wrap(atan2(-vx,-vz)-t.h)*(1-exp(-4*dt));
   const fy=surf(e.r,t.x-sin(t.h)*1.3,t.z-cos(t.h)*1.3),by=surf(e.r,t.x+sin(t.h)*1.3,t.z+cos(t.h)*1.3);t.y=(fy+by)/2;t.tilt=lerp(t.tilt||0,clamp(atan2(fy-by,2.6),-.35,.35),1-exp(-9*dt));
   if(!S.foot&&!S.fly&&abs(S.x-t.x)<5&&abs(S.z-t.z)<5&&abs(S.y-t.y)<1.5)for(const p of[-1.2,1.2])for(const q of[-1.2,1.2]){const ex=S.x-sin(S.h)*p-(t.x-sin(t.h)*q),ez=S.z-cos(S.h)*p-(t.z-cos(t.h)*q),d=hypot(ex,ez);if(d<(S.slim?1.45:1.95)&&d>.01){const im=max(0,-(S.vx*ex+S.vz*ez)/d);hit(ex/d,ez/d,((S.slim?1.45:1.95)-d)*.7,.15);t.px-=ex/d*im*.3;t.pz-=ez/d*im*.3;t.v*=.4;}}}}
 const o=new THREE.Object3D(),w4=new THREE.Matrix4(),m4=new THREE.Matrix4(),flip=new THREE.Matrix4().makeRotationY(PI),w1=new THREE.Vector3();o.rotation.order='YXZ';
 let near=[],nT=0;const at=new THREE.Vector3(1e9,0,0);
 // dt: time since the last picture
 function draw(dt=.016){const e=sight.eye;for(const q of pools)q.count=0;um.count=0;if(!S.deep){
  // which parked cars are close: looked up now and then
  if((nT-=dt)<0||at.distanceTo(e)>5){nT=.3;at.copy(e);near=[];const n=ceil(PARK/16),bx=floor(e.x/16),bz=floor(e.z/16);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const c of BX.get((bx+a)*1e6+bz+b)||[])if(c.M){c.D=hypot(c.x-e.x,c.y-e.y,c.z-e.z);if(c.D<PARK)near.push(c);}near.sort((a,b)=>a.D-b.D);}
  const step=D=>D<STEP[0]?0:D<STEP[1]?1:2,slab_=(M,k)=>{if(um.count<um.instanceMatrix.count)um.setMatrixAt(um.count++,m4.copy(M).scale(w1.set(1,1,LEN[k])));};
  for(const t of TR){if(!t.e)continue;o.position.set(t.x,t.y,t.z);o.rotation.set(t.tilt||0,t.h,0);o.updateMatrix();const M=o.matrix;if(sight.shades(t.x,t.y+.8,t.z,2.9))give(cast[t.kind],M);if(!sight.sees(t.x,t.y+.8,t.z,2.9))continue;
   const s=step(hypot(t.x-e.x,t.y-e.y,t.z-e.z));give(go[t.kind][s],M,t.P);slab_(M,t.kind);for(let j=0;j<4;j++){const R=RIM[t.kind],q=R/.345;w4.makeRotationX(-t.roll/R);if(j%2)w4.multiply(flip);w4.scale(w1.set(1,q,q)).setPosition(j%2?TRACK[t.kind]:-TRACK[t.kind],R,AX[t.kind][j>>1]);give(wm[s],m4.multiplyMatrices(M,w4));}}
  for(const c of near){if(c.gone)continue;if(sight.shades(c.x,c.y+.8,c.z,2.9))give(cast[c.k],c.M);if(!sight.sees(c.x,c.y+.8,c.z,2.9))continue;const s=step(hypot(c.x-e.x,c.y-e.y,c.z-e.z)),G=still[c.k];if(!give(G[s],c.M,c.P)&&s<2)give(G[2],c.M,c.P);if(c.D<DARK)slab_(c.M,c.k);}}
  um.visible=um.count>0;um.instanceMatrix.needsUpdate=true;for(const q of pools){q.visible=q.count>0;if(!q.count)continue;for(const a of[q.instanceMatrix,q.geometry.attributes.aPaint]){a.clearUpdateRanges();a.addUpdateRange(0,q.count*a.itemSize);a.needsUpdate=true;}}}
 // ---------- parked cars, worked out square by square
 const BX=new Map(),bk=(x,z)=>floor(x/16)*1e6+floor(z/16);
 const seat=(L,TS)=>{const h=new Set();for(let i=0;i<L.length;i+=4)h.add(floor(L[i]/3)*1e4+floor(L[i+2]/3));return(x,z)=>{for(const a of[-1,0,1])for(const b of[-1,0,1])if(h.has((floor(x/3)+a)*1e4+floor(z/3)+b))return true;return false;};};
 function park(t){const E=nav.squares.get(t.k)?.runs||[],spot=[],tree=seat(t.o.trees),jobs=[],P=touch?.36:.5;
  for(let i=0;i<E.length;i+=12)jobs.push(()=>{for(const r of E.slice(i,i+12)){if(!r.pk)continue;let d=0;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],l=hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,m0=r.j[i-1]?r.j[i-1]/2+7:2.6,m1=r.j[i]?r.j[i]/2+7:2.6;for(let u=m0;u<=l-m1;u+=5.9){if(random()>P)continue;const k=pick(kinds),q=r.pk*(r.w/2+.75),x=a[0]+ux*u-uz*q,z=a[1]+uz*u+ux*q,h=atan2(-ux,-uz)+(r.o||random()<.9?0:PI)+(side()*r.pk<0&&!r.o?PI:0)+(random()-.5)*.05;
     if(wallDist(x,z)<1.3||tree(x-t.ox,z-t.oz)||wet(x,z))continue;const n=road(x,z);if(!n||n.d<-.35)continue;const f=H(x-sin(h)*1.3,z-cos(h)*1.3),g=H(x+sin(h)*1.3,z+cos(h)*1.3);if(abs(H(x+uz*q*.7,z-ux*q*.7)-(f+g)/2)>.5)continue;const c={x,z,h,k,y:(f+g)/2+.05,s:Math.sin(h),c:Math.cos(h),l:LEN[k]/2,tl:atan2(f-g,2.6)};spot.push(c);const K=bk(x,z);(BX.get(K)??BX.set(K,[]).get(K)).push(c);}}}});
  jobs.push(()=>{t.spots=spot;for(const c of spot){C3.set(c.k=='van'&&random()<.6?'#ece8e2':pick(PAINTS));c.P=C3.toArray();c.col='#'+C3.getHexString();o.position.set(c.x,c.y,c.z);o.rotation.set(c.tl,c.h,0);o.updateMatrix();c.M=o.matrix.clone();}nT=0;});return jobs;}
 function unpark(t){for(const c of t.spots||[]){const K=bk(c.x,c.z),L=BX.get(K);if(L){const i=L.indexOf(c);if(i>=0)L.splice(i,1);if(!L.length)BX.delete(K);}}}
 // the player's car against parked ones: circles along the car against boxes
 function bump(o,r){const fx=-sin(S.h),fz=-cos(S.h);for(const q of o){const x=S.x+fx*q,z=S.z+fz*q;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const c of BX.get(bk(x+a*16,z+b*16))||[]){const dx=x-c.x,dz=z-c.z;if(abs(dx)>4||abs(dz)>4||abs(S.y-c.y)>1.6)continue;if(S.ease>0&&c.k&&abs((S.x-c.x)*c.c-(S.z-c.z)*c.s)<2.1){S.ease=max(S.ease,.3);continue;}const u=dx*c.c-dz*c.s,v=dx*c.s+dz*c.c,hw=c.hw||.88,cu=clamp(u,-hw,hw),cv=clamp(v,-c.l,c.l),eu=u-cu,ev=v-cv,d=hypot(eu,ev);if(d>=r)continue;let nu,nv,p;if(d>1e-4){nu=eu/d;nv=ev/d;p=r-d;}else{const s=u<0?-1:1;nu=s;nv=0;p=hw-abs(u)+r;}hit(nu*c.c+nv*c.s,-nu*c.s+nv*c.c,p,.15);}}}
 // cars that the player leaves standing count as parked
 const lift=c=>{const K=c.bk,L=BX.get(K??bk(c.x,c.z)),i=L?L.indexOf(c):-1;if(i>=0)L.splice(i,1);};
 const put=c=>{c.s=sin(c.h);c.c=cos(c.h);c.l=(c.len||4.6)/2;const K=c.bk=bk(c.x,c.z);(BX.get(K)??BX.set(K,[]).get(K)).push(c);};
 const boxes=(x,z,r)=>{const o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const c of BX.get(bk(x+a*16,z+b*16))||[])if(abs(c.x-x)<r+3&&abs(c.z-z)<r+3){c.len=c.l*2;o.push(c);}return o;};
 const lose=t=>{free(t);t.e=null;t.x=1e5;},colour=t=>'#'+C3.setRGB(...t.P).getHexString();
 return{ownDark,bikeDark,put,lift,boxes,lose,colour,LEN,TR,traffic,draw,park,unpark,bump,set people(p){people=p;},reset(){lights.reset();BX.clear();near=[];nT=0;for(const t of TR){free(t);t.e=null;t.on=false;t.x=1e5;}},get parked(){let n=0;for(const L of BX.values())n+=L.length;return n;}};}
