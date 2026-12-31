// What can be seen from here? Two tests, worked out anew for every picture, so that the graphics card is only given what counts:
// is it inside the picture at all, and does a row of houses stand in front of it? For the second one, rays run out from the eye in all
// directions and remember how high the walls rise that they have crossed up to a distance (the horizon). Whatever stays below is hidden.
// The worker sorts each part of a square into 16 small blocks; sight() draws only the stretches of the blocks that are needed.
import * as THREE from 'three';
const {floor,ceil,min,max,abs,hypot,atan2,sin,cos,PI}=Math,RAYS=1024,FAR=[10,16,25,38,55,80,115,160,220],SH=FAR.length,REACH=220,TAU=2*PI;
const DX=new Float32Array(RAYS),DZ=new Float32Array(RAYS);for(let i=0;i<RAYS;i++){DX[i]=cos(i/RAYS*TAU);DZ[i]=sin(i/RAYS*TAU);}
export function createSight({T,W,cam,sun}){
 const F=new THREE.Frustum(),PV=new THREE.Matrix4(),box=new THREE.Box3(),sp=new THREE.Sphere(),e=new THREE.Vector3(),last=new THREE.Vector3(1e9,0,0);let SF=null,wide=0,hide=false,runs=0;
 // two eyes: where the camera is, and where it will be a moment later
 const eyes=[0,1].map(()=>({x:0,y:0,z:0,h:new Float32Array(RAYS*SH)}));
 function horizon(E,x,y,z){E.x=x;E.y=y;E.z=z;const h=E.h.fill(-1e9);
  for(const t of T.values()){if(!t.o?.wall||!t.solid)continue;const X=x-t.ox,Z=z-t.oz;if(X<-REACH||Z<-REACH||X>W.ts+REACH||Z>W.ts+REACH)continue;const s=t.o.wall,[a,L]=t.o.wg,C=t.o.CN,q=v=>min(C-1,max(0,floor(v/32)));
   for(let j=q(Z-REACH);j<=q(Z+REACH);j++)for(let i=q(X-REACH);i<=q(X+REACH);i++)for(let k=a[j*C+i];k<a[j*C+i+1];k++){if(L[k]<t.o.open)continue;const w=L[k]*8,ax=s[w]-X,az=s[w+1]-Z,nx=s[w+4],nz=s[w+5],d=ax*nx+az*nz;
    // only walls that turn their face to the eye are drawn, so only they hide anything
    if(d>-.05)continue;const u=atan2(az,ax)/TAU*RAYS;let v=atan2(s[w+3]-Z,s[w+2]-X)/TAU*RAYS-u;if(v>RAYS/2)v-=RAYS;else if(v<-RAYS/2)v+=RAYS;const lo=ceil(min(u,u+v)),hi=floor(max(u,u+v)),up=s[w+7]-y;
    for(let r=lo;r<=hi;r++){const n=r&RAYS-1,D=d/(DX[n]*nx+DZ[n]*nz);if(!(D>0&&D<=REACH))continue;let f=0;while(FAR[f]<D)f++;const p=f*RAYS+n,g=up/D;if(g>h[p])h[p]=g;}}}
  for(let i=RAYS;i<RAYS*SH;i++)if(h[i-RAYS]>h[i])h[i]=h[i-RAYS];}
 // is a box (without its floor) below the horizon?
 function below(E,x0,z0,x1,y1,z1){const dx=max(x0-E.x,0,E.x-x1),dz=max(z0-E.z,0,E.z-z1),near=hypot(dx,dz);if(near<=FAR[0])return false;let f=SH-1;while(FAR[f]>near)f--;
  const cx=(x0+x1)/2-E.x,cz=(z0+z1)/2-E.z,up=y1-E.y,m=atan2(cz,cx),g=up/(up>0?near:hypot(max(abs(x0-E.x),abs(x1-E.x)),max(abs(z0-E.z),abs(z1-E.z))));let lo=0,hi=0;
  for(let i=0;i<4;i++){const a=atan2((i&1?z1:z0)-E.z,(i&2?x1:x0)-E.x);let d=a-m;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;lo=min(lo,d);hi=max(hi,d);}
  const a=floor((m+lo)/TAU*RAYS),b=ceil((m+hi)/TAU*RAYS),o=f*RAYS,h=E.h;for(let r=a;r<=b;r++)if(h[o+(r&RAYS-1)]<=g)return false;return true;}
 const under=(x0,z0,x1,y1,z1)=>hide&&below(eyes[0],x0,z0,x1,y1,z1)&&below(eyes[1],x0,z0,x1,y1,z1);
 // the stretches of a mesh that belong to the blocks of a mask
 function stretch(L,s,mask){L.length=0;for(let i=0;i<16;i++){if(!(mask>>i&1)||s[i]==s[i+1])continue;const n=L.length;if(n&&L[n-2]+L[n-1]==s[i])L[n-1]+=s[i+1]-s[i];else L.push(s[i],s[i+1]-s[i]);}if(!L.length)L.push(0,0);}
 // the first stretch is drawn by three.js; the others follow while everything is still set up for it
 const more=(r,g,L)=>{const n=L.length/2-1;if(n<1)return;const gl=r.getContext(),big=g.index.big,ty=big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,by=big?4:2,X=n>1&&r.extensions.get('WEBGL_multi_draw');let all=0;
  if(X){for(let k=0;k<n;k++){MO[k]=L[k*2+2]*by;all+=MC[k]=L[k*2+3];}X.multiDrawElementsWEBGL(gl.TRIANGLES,MC,0,ty,MO,0,n);}else for(let k=0;k<n;k++){all+=L[k*2+3];gl.drawElements(gl.TRIANGLES,L[k*2+3],ty,L[k*2+2]*by);}r.info.update(all,gl.TRIANGLES,1);},MO=new Int32Array(16),MC=new Int32Array(16);
 return{
  // a mesh of a square: s are the beginnings of its 16 blocks in the list of corners
  watch(m,cell,s){const g=m.geometry,A=[0,s[16]],B=[0,s[16]],V=m.userData.view={cell,s,A,B,a:65535,b:65535,have:0};for(let i=0;i<16;i++)if(s[i]<s[i+1])V.have|=1<<i;g.index.big=g.index.array.BYTES_PER_ELEMENT==4;
   m.onBeforeRender=(r,q,c)=>{c===cam?g.setDrawRange(A[0],A[1]):g.setDrawRange(0,s[16]);};m.onAfterRender=(r,q,c)=>{if(c===cam)more(r,g,A);};
   m.onBeforeShadow=()=>g.setDrawRange(B[0],B[1]);m.onAfterShadow=r=>more(r,g,B);},
  // before a picture: on, the player is down in the streets and not in a hurry; mirrors, how far around the eye things have to be there for them
  look(on,mirrors){wide=mirrors;cam.updateMatrixWorld();F.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);SF=sun.shadow.getFrustum();
   e.copy(cam.position);const A=eyes[0],B=eyes[1],vx=B.x-A.x,vz=B.z-A.z,vv=vx*vx+vz*vz,k=vv?min(1,max(0,((e.x-A.x)*vx+(e.z-A.z)*vz)/vv)):0,off=hypot(e.x-A.x-vx*k,e.z-A.z-vz*k);let fresh=false;
   if(on&&(!hide||off>.35||abs(e.y-A.y)>.4||++runs>40)){runs=0;fresh=true;const mx=e.x-last.x,mz=e.z-last.z,m=hypot(mx,mz),q=m>.01&&m<4?min(1.6,m*5)/m:0;horizon(A,e.x,e.y,e.z);if(q)horizon(B,e.x+mx*q,e.y,e.z+mz*q);else{B.x=A.x;B.y=A.y;B.z=A.z;B.h.set(A.h);}}
   if(on!=hide)fresh=true;hide=on;last.copy(e);
   for(const t of T.values()){const S=t.o?.sub;if(!S||!t.m)continue;const V=t.view??={hid:new Uint8Array(256),a:new Uint16Array(16),b:new Uint16Array(16),n:-1},re=fresh||V.n!=t.m.length;V.n=t.m.length;
    for(let c=0;c<16;c++){let a=0,b=0;for(let i=0;i<16;i++){const o=c*16+i,q=o*6;if(S[q]>S[q+3])continue;box.min.set(S[q]+t.ox,S[q+1],S[q+2]+t.oz);box.max.set(S[q+3]+t.ox,S[q+4],S[q+5]+t.oz);if(re)V.hid[o]=under(box.min.x,box.min.z,box.max.x,box.max.y,box.max.z)?1:0;if(!V.hid[o]&&F.intersectsBox(box))a|=1<<i;if(SF.intersectsBox(box))b|=1<<i;}V.a[c]=a;V.b[c]=b;}
    for(const m of t.m){const w=m.userData.view;if(!w)continue;const a=V.a[w.cell]&w.have,b=V.b[w.cell]&w.have;if(a!=w.a)stretch(w.A,w.s,w.a=a);if(b!=w.b)stretch(w.B,w.s,w.b=b);m.layers.mask=wide||a||m.castShadow&&b?1:0;}}},
  // one thing of a certain size: is it in the picture, does its shadow fall into it?
  sees(x,y,z,r){if(wide&&hypot(x-e.x,z-e.z)<wide)return true;sp.center.set(x,y,z);sp.radius=r;return F.intersectsSphere(sp)&&!under(x-r,z-r,x+r,y+r,z+r);},
  shades(x,y,z,r){sp.center.set(x,y,z);sp.radius=r;return !SF||SF.intersectsSphere(sp);},
  get eye(){return e;},eyes,below,get hide(){return hide;}};}
