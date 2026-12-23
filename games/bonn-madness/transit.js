// Traffic signals and trams, on Bonn's mapped junctions and tram lines.
import * as THREE from 'three';
import * as LK from './looks.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,min,max,abs,floor,ceil,round,hypot,atan2,sqrt}=Math;

export function createSignals({T,scene}){
 // one controller per junction: group 0 follows the main street, group 1 crosses it
 const C=T.cl.map((c,i)=>({x:c[0],z:c[1],ax:c[2],two:c[3]>1,g:i%2&&c[3]>1?1:0,ph:0,t:(i*7.3)%11,want:-1,hold:0})),byEdge=new Map(),L=T.st.map(s=>({pos:s[4],g:s[5],c:C[s[6]],x:s[7],z:s[8],y:s[9],h:s[10],w:s[11],o:s[12]}));
 T.st.forEach((s,i)=>byEdge.set(s[0]+','+s[1]+'>'+s[2]+','+s[3],L[i]));
 const GREEN=[13,9.5],AMB=2.4,CLR=1.6; // seconds
 const next=c=>{c.ph=1;c.t=AMB;};
 function update(dt){for(const c of C){c.t-=dt;c.hold=max(0,c.hold-dt);
   if(c.ph==0){if(c.hold>0&&c.want>=0){if(c.g==c.want||!c.two&&c.want==0)c.t=max(c.t,.5);else if(c.t<GREEN[c.g]-3)next(c);}else if(c.t<=0)next(c);}
   else if(c.t<=0){if(c.ph==1){c.ph=2;c.t=c.two?CLR:6.5;}else{c.ph=0;c.g=c.two?(c.hold>0&&c.want>=0?c.want:1-c.g):0;c.t=c.two?GREEN[c.g]:16;}}}}
 // 0 red, 1 amber, 2 green, 3 red and amber
 const state=l=>{const c=l.c;if(c.ph==0)return c.g==l.g?2:0;if(c.ph==1)return c.g==l.g?1:0;return c.t<1&&(c.two?c.g!=l.g:true)?3:0;};
 const force=(c,h)=>{c.want=c.two&&abs(cos(h-c.ax))<=.707?1:0;c.hold=1.2;};
 // ---------- masts
 const P=[],arm=l=>l.w>7.5||l.o&&l.w>6,box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),hood=(x,y)=>new THREE.CylinderGeometry(.13,.13,.2,10,1,true,PI*.5,PI).rotateX(PI/2).translate(x,y,.24);
 const mast=mergeGeometries([new THREE.CylinderGeometry(.055,.07,3.5,8).translate(0,1.75,0),box(.34,.98,.2,0,3,.05),...[3.3,3,2.7].map(y=>hood(0,y))].map(g=>g.toNonIndexed())),boom=mergeGeometries([new THREE.CylinderGeometry(.075,.1,5.6,8).translate(0,2.8,0),box(3.5,.09,.09,-1.75,5.5,0),box(.36,1.02,.2,-3.3,5.1,.05),...[5.42,5.12,4.82].map(y=>hood(-3.3,y))].map(g=>g.toNonIndexed()));
 const mm=new THREE.MeshStandardMaterial({color:0x23262a,roughness:.5,metalness:.4,side:THREE.DoubleSide}),A=L.filter(l=>1),Bm=L.filter(arm),m1=new THREE.InstancedMesh(mast,mm,A.length),m2=new THREE.InstancedMesh(boom,mm,max(1,Bm.length)),o=new THREE.Object3D(),lamps=[];
 // signals stand on the right-hand pavement and face the driver
 const put=(l,m,i)=>{const ux=sin(l.h),uz=cos(l.h),off=(l.o?l.w/2:l.w/2)+.75;o.position.set(l.x-uz*off+ux*1.2,l.y,l.z+ux*off+uz*1.2);o.rotation.set(0,atan2(-ux,-uz),0);o.scale.setScalar(1);o.updateMatrix();m.setMatrixAt(i,o.matrix);return o.matrix.clone();};
 A.forEach((l,i)=>{const M=put(l,m1,i);[3.3,3,2.7].forEach((y,k)=>lamps.push([l,k,M,0,y]));});Bm.forEach((l,i)=>{const M=put(l,m2,i);[5.42,5.12,4.82].forEach((y,k)=>lamps.push([l,k,M,-3.3,y]));});
 const disc=new THREE.CircleGeometry(.115,14),lm=new THREE.InstancedMesh(disc,new THREE.MeshBasicMaterial(),lamps.length),t4=new THREE.Matrix4();lamps.forEach(([l,k,M,x,y],i)=>{lm.setMatrixAt(i,t4.makeTranslation(x,y,.165).premultiply(M));});
 for(const m of[m1,m2,lm]){m.frustumCulled=false;scene.add(m);}m1.castShadow=m2.castShadow=true;
 const ON=[new THREE.Color(7,.35,.2),new THREE.Color(7,3.2,.2),new THREE.Color(.4,6,2.2)],OFF=[new THREE.Color(.1,.012,.01),new THREE.Color(.1,.05,.01),new THREE.Color(.01,.07,.03)];let tick=0;
 function paint(){lamps.forEach(([l,k],i)=>{const s=state(l),on=k==0?s==0||s==3:k==1?s==1||s==3:s==2;lm.setColorAt(i,on?ON[k]:OFF[k]);});lm.instanceColor.needsUpdate=true;}paint();
 // stop lines on the road
 const sl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,.42).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0xe8e2da,roughness:.5,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-9}),L.length);L.forEach((l,i)=>{const ux=sin(l.h),uz=cos(l.h),w=l.o?l.w-.5:l.w/2-.3,off=l.o?0:l.w/4;o.position.set(l.x-uz*off,l.y+.075,l.z+ux*off);o.rotation.set(0,l.h,0);o.scale.set(w,1,1);o.updateMatrix();sl.setMatrixAt(i,o.matrix);});sl.frustumCulled=false;sl.receiveShadow=true;scene.add(sl);
 return{update(dt){update(dt);if((tick-=dt)<0){tick=.15;paint();}},state,force,byEdge,C,L,
  // speed allowed by a signal `d` metres ahead for a car doing `v`
  limit(l,d,v){if(!l)return 99;const s=state(l);if(s==2||d<-.5)return 99;if(s==1&&d<v*v/11+1)return 99;return sqrt(9*max(0,d-.6));}};}

export function createTrams({D,T,S,scene,glb,groundY,H,TR,signals,nearRoad,wallDist,sound,touch,tow}){
 const LEN=[9.4,7.6,9.4],GAP=.55,TOTAL=LEN[0]+LEN[1]+LEN[2]+2*GAP,lines=T.lines.map(l=>{const c=[0];for(let i=1;i<l.p.length;i++)c.push(c[i-1]+hypot(l.p[i][0]-l.p[i-1][0],l.p[i][1]-l.p[i-1][1]));return{...l,c,L:c.at(-1)};});
 const at=(l,d)=>{const c=l.c;let a=0,b=c.length-1;while(b-a>1){const m=(a+b)>>1;c[m]<=d?a=m:b=m;}const p=l.p[a],q=l.p[b],k=c[b]-c[a]||1,t=(d-c[a])/k;return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,(q[0]-p[0])/k,(q[1]-p[1])/k,p[2]+(q[2]-p[2])*t];};
 // signals along each line, with the direction the tram takes through the junction
 for(const l of lines){l.sg=[];for(const c of signals.C){let bd=1e9,b=0;for(let d=0;d<l.L;d+=6){const[x,z]=at(l,d),e=hypot(x-c.x,z-c.z);if(e<bd){bd=e;b=d;}}if(bd<24){const q=at(l,b);l.sg.push([b,c,atan2(q[2],q[3])]);}}}
 let extra=[];const A=[];for(const l of lines){const n=max(1,round(l.L/(touch?1900:1500)));for(let i=0;i<n;i++){const d=(i+.5)*l.L/n;A.push({l,d,v:8,wait:0,si:l.s.findIndex(s=>s[0]>d+4),who:l.who[i%l.who.length],stuck:0,bell:0,body:[],pts:[],near:false});}}for(const t of A)if(t.si<0)t.si=99;
 const cm=LK.carMaterial(),W=n=>new Float32Array(n*3).fill(1),cab=LK.carMesh(LK.bakeCar(glb.getObjectByName('tramcab')),cm,A.length*2,W(A.length*2)),mid=LK.carMesh(LK.bakeCar(glb.getObjectByName('trammid')),cm,A.length,W(A.length));for(const m of[cab,mid]){m.frustumCulled=false;scene.add(m);}
 // destination signs
 const sign=(a,b)=>{const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#08080a';g.fillRect(0,0,512,96);g.fillStyle='#ffb52e';g.textBaseline='middle';g.font='700 70px "Barlow Condensed",Arial';g.fillText(a,18,52);g.font='600 50px "Barlow Condensed",Arial';g.fillText(b,112,52,386);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.7,1.7,1.7)});},sm={},sg=new THREE.PlaneGeometry(1.55,.29).rotateX(-.24).rotateY(PI).translate(0,2.88,-LEN[0]/2+.62);
 for(const t of A){const k=t.who.join();t.sign=new THREE.Mesh(sg,sm[k]??=sign(...t.who));t.sign.visible=false;scene.add(t.sign);}
 const hide=new THREE.Matrix4().makeScale(0,0,0),o=new THREE.Object3D(),pts=[];
 function place(t,i){t.body.length=0;t.pts.length=0;let f=t.d;const near=hypot(at(t.l,min(t.l.L,max(0,t.d)))[0]-S.x,at(t.l,min(t.l.L,max(0,t.d)))[1]-S.z)<1500;t.near=near;t.sign.visible=false;
  for(let k=0;k<3;k++){const a=f-1.6,b=f-LEN[k]+1.6,m=k==1?mid:cab,j=k==1?i:i*2+(k?1:0);if(!near||a>t.l.L||b<0){m.setMatrixAt(j,hide);}else{const p=at(t.l,a),q=at(t.l,b),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,y0=p[4],y1=q[4],h=atan2(-(p[0]-q[0]),-(p[1]-q[1]));o.position.set(x,(y0+y1)/2+.05,z);o.rotation.set(atan2(y0-y1,LEN[k]-3.2),h,0,'YXZ');if(k==2)o.rotateY(PI);o.scale.setScalar(1);o.updateMatrix();m.setMatrixAt(j,o.matrix);if(k==0){t.sign.visible=true;t.sign.position.copy(o.position);t.sign.quaternion.copy(o.quaternion);}
    const y=(y0+y1)/2;t.body.push({x,z,y,h,hl:LEN[k]/2,v:t.v});for(let u=-LEN[k]/2+.6;u<LEN[k]/2;u+=2.3)t.pts.push({x:x-sin(h)*u,z:z-cos(h)*u,y,h,v:t.v,tram:t});}f-=LEN[k]+GAP;}}
 const BA=D.roads.find(r=>r.k=='b').p,bl=hypot(BA[1][0]-BA[0][0],BA[1][1]-BA[0][1]),bu=[(BA[1][0]-BA[0][0])/bl,(BA[1][1]-BA[0][1])/bl],onBridge=(x,z)=>{const dx=x-BA[0][0],dz=z-BA[0][1],t=dx*bu[0]+dz*bu[1];return t>0&&t<bl&&abs(-dx*bu[1]+dz*bu[0])<12;};
 function drive(t,dt){const l=t.l;if(t.wait>0){t.wait-=dt;t.v=0;return;}
  let lim=14.5;const p0=at(l,min(l.L,max(0,t.d)));
  // slower in curves
  for(let u=0;u<44;u+=7){const a=at(l,min(l.L-.1,max(0,t.d+u))),b=at(l,min(l.L-.1,max(0,t.d+u+7))),c=abs(atan2(a[2]*b[3]-a[3]*b[2],a[2]*b[2]+a[3]*b[3]));if(c>.09)lim=min(lim,sqrt(max(4.2,7*.95/c*1.1)**2+2.2*u));}
  const s=l.s[t.si];if(s){const r=s[0]+9-t.d;if(r<-6)t.si++;else{lim=min(lim,sqrt(2.1*max(0,r))+.25);if(r<.7&&t.v<.7){t.wait=7;t.si++;t.v=0;return;}}}
  if(t.near||t.busy){for(const[d,c,h]of l.sg)if(d-t.d>-(TOTAL-6)&&d-t.d<65)signals.force(c,h);
   let blocked=null;const reach=8+t.v*t.v/2.4;for(let u=.5;u<reach&&!blocked;u+=2){const[x,z,,,y]=at(l,min(l.L,max(0,t.d+u)));if(!S.ride&&abs(S.y-y)<3&&hypot(S.x-x,S.z-z)<5&&[-1.7,0,1.7].some(q=>hypot(S.x-sin(S.h)*q-x,S.z-cos(S.h)*q-z)<2.05)){blocked=[u,S,true];break;}for(const c of TR){if(abs(c.x-x)<2.2&&abs(c.z-z)<2.2&&abs(c.y-y)<3&&hypot(c.x-x,c.z-z)<2.05){blocked=[u,c];break;}}if(!blocked&&t.stuck<12)for(const c of extra)if(abs(c.x-x)<2.4&&abs(c.z-z)<2.4&&abs(c.y-y)<3&&hypot(c.x-x,c.z-z)<2.3){blocked=[u,c];break;}if(!blocked&&t.stuck<12)for(const c of pts){if(c.tram!=t&&abs(c.x-x)<2.3&&abs(c.z-z)<2.3&&cos(c.h-atan2(-p0[2],-p0[3]))>-.4){blocked=[u,c];break;}}}
   if(blocked){const[u,c,me]=blocked;lim=min(lim,sqrt(2.6*max(0,u-3.4)));if(me&&u<24&&(t.bell-=dt)<0){t.bell=1.4;sound(hypot(S.x-p0[0],S.z-p0[1]));}if(t.v<.4){t.stuck+=dt;if(t.stuck>7&&!me&&!c.tram&&!c.bus){c.parked?tow?.(c):c.r=null;t.stuck=0;}}}else t.stuck=max(0,t.stuck-dt);}
  t.v+=max(-3*dt,min(1.15*dt,lim-t.v));t.v=max(0,t.v);t.d+=t.v*dt;if(t.d>l.L+TOTAL+4){t.d=-2;t.v=9;t.si=0;t.who=l.who[floor(Math.random()*l.who.length)];const k=t.who.join();t.sign.material=sm[k]??=sign(...t.who);}}
 function update(dt){for(const t of A)drive(t,dt);pts.length=0;A.forEach((t,i)=>{place(t,i);if(t.near)for(const p of t.pts)pts.push(p);});cab.instanceMatrix.needsUpdate=mid.instanceMatrix.needsUpdate=true;}
 // ---------- wires, masts, stops
 const w=[],poles=[],seen=new Set();for(const l of lines){let prev=null;for(let d=0;d<=l.L;d+=9){const[x,z,,,y_]=at(l,d),y=y_+5.32,k=round(x/3)+','+round(z/3);if(prev&&!seen.has(k))w.push(...prev,x,y,z);seen.add(k);prev=[x,y,z];}
  for(let d=20;d<l.L;d+=34){const[x,z,ux,uz,y]=at(l,d);if(onBridge(x,z)||y>H(x,z)+1)continue;const px=x-uz*2.35,pz=z+ux*2.35,n=nearRoad(px,pz);if(n&&n.d<.3||poles.some(q=>hypot(q[0]-px,q[1]-pz)<14))continue;poles.push([px,pz,atan2(uz,-ux),y]);}}
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(w,3));scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x1a1720,transparent:true,opacity:.75})));
 const pg=mergeGeometries([new THREE.CylinderGeometry(.07,.11,6.4,7).translate(0,3.2,0),new THREE.CylinderGeometry(.025,.025,2.5,5).rotateX(PI/2).translate(0,5.55,1.2),new THREE.CylinderGeometry(.018,.018,2.6,5).rotateX(PI/2+.25).translate(0,5.95,1.2)]),pmat=new THREE.MeshStandardMaterial({color:0x4b4f52,roughness:.6,metalness:.5});
 const sh=[],hs=[];for(const l of lines)for(const[d,n]of l.s){const[x,z,ux,uz,y]=at(l,d);if(onBridge(x,z)||y>H(x,z)+1)continue;const put=(off,along)=>[x-uz*off+ux*along,z+ux*off+uz*along];let q=put(3.3,-6),r=nearRoad(...q);if(!hs.some(h=>hypot(h[0]-x,h[1]-z)<3))hs.push([...put(2.1,8),atan2(-ux,-uz),x,z,n]);if(r&&r.d<1.6||sh.some(h=>hypot(h[0]-q[0],h[1]-q[1])<9))continue;sh.push([...q,atan2(uz,-ux)]);}
 const B=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),frame=mergeGeometries([B(4.6,.1,1.6,0,2.5,0),...[-2.2,2.2].flatMap(x=>[B(.07,2.5,.07,x,1.25,-.7),B(.07,2.5,.07,x,1.25,.7)]),B(3.2,.07,.42,0,.5,-.45),B(4.4,.05,.05,0,.25,-.72)]),glass=mergeGeometries([B(4.4,2,.03,0,1.3,-.72),B(.03,2,1.3,-2.2,1.3,0)]),
  ps=q=>{o.position.set(q[0],H(q[0],q[1])+.03,q[1]);o.rotation.set(0,q[2],0);},M=(c,o)=>new THREE.MeshStandardMaterial({color:c,...o});
 const hc=document.createElement('canvas');hc.width=hc.height=128;{const g=hc.getContext('2d');g.fillStyle='#1d7a3c';g.beginPath();g.arc(64,64,63,0,7);g.fill();g.fillStyle='#ffd21f';g.beginPath();g.arc(64,64,54,0,7);g.fill();g.fillStyle='#1d7a3c';g.font='700 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('H',64,69);}const ht=new THREE.CanvasTexture(hc);ht.colorSpace=THREE.SRGBColorSpace;
 const sets=[[pg,pmat,poles,p=>{o.position.set(p[0],p[3],p[1]);o.rotation.set(0,p[2],0);},1,.7],[frame,M(0x33373b,{roughness:.45,metalness:.6}),sh,ps,1,2],[glass,M(0xaec4cc,{transparent:true,opacity:.28,roughness:.05,metalness:.3}),sh,ps,0,2],[new THREE.CylinderGeometry(.03,.03,2.7,6).translate(0,1.35,0),M(0x6b6f73),hs,ps,0,0],[new THREE.CircleGeometry(.3,24).translate(0,2.7,.04),new THREE.MeshStandardMaterial({map:ht,alphaTest:.5,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:ht,emissiveIntensity:.25}),hs,ps,0,0]];
 function piece(X,Z,n,add){for(const[g,m,L,f,cast,gap]of sets){const Q=L.filter(q=>q[0]>=X&&q[0]<X+n&&q[1]>=Z&&q[1]<Z+n&&!(gap&&wallDist(q[0],q[1])<gap));if(!Q.length)continue;const k=new THREE.InstancedMesh(g,m,Q.length);Q.forEach((q,i)=>{f(q);o.scale.setScalar(1);o.updateMatrix();k.setMatrixAt(i,o.matrix);});k.castShadow=!!cast;k.computeBoundingSphere();scene.add(k);add(k);}}
 // ---------- the player's car against a moving tram
 function collide(hit){for(const t of A){if(!t.near)continue;for(const b of t.body){const dx=S.x-b.x,dz=S.z-b.z;if(abs(dx)>9||abs(dz)>9||abs(S.y-b.y)>2.4)continue;const fx=-sin(b.h),fz=-cos(b.h),rx=cos(b.h),rz=-sin(b.h);for(const q of[-1.35,0,1.35]){const cx=S.x-sin(S.h)*q-b.x,cz=S.z-cos(S.h)*q-b.z,f=cx*fx+cz*fz,r=cx*rx+cz*rz,of=max(0,abs(f)-b.hl),or=max(0,abs(r)-1.2),R=1;if(of*of+or*or>=R*R)continue;let nx,nz,dep;if(of==0||or>of){const s=r>=0?1:-1;nx=rx*s;nz=rz*s;dep=R+1.2-abs(r);}else{const s=f>=0?1:-1;nx=fx*s;nz=fz*s;dep=R+b.hl-abs(f);}const vx=fx*t.v,vz=fz*t.v;S.vx-=vx;S.vz-=vz;hit(nx,nz,dep,.1);S.vx+=vx;S.vz+=vz;if(of>0&&t.v>2)t.v*=.96;}}}}
 update(.01);return{update,pts,A,lines,collide,at,stops:hs,piece,see(L){extra=L;}};}
