// Materials and set dressing: façades with relief, shop interiors, leaf-card trees, baked car paint, the final film pass.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {overWall} from './scans.js?v=29';
const {PI,sin,cos,min,max,floor,hypot,sqrt}=Math;
let sd=4711;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R(),pick=a=>a[floor(R()*a.length)];
const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function asTex(c,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
// a painting is not needed any more once the graphics card has it; phones are short of memory
export const spent=t=>{t.onUpdate=()=>{const c=t.image;t.onUpdate=null;if(c?.getContext)c.width=c.height=0;};return t;};
export const scrap=t=>{if(!t)return;t.dispose();const c=t.image;if(c?.getContext)c.width=c.height=0;};
function normalFrom(c,k,wrapY=true){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data,o=canvas(w,h),g=o.getContext('2d'),d=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,dx=(H(x+1,y)-H(x-1,y))*k/255,dy=(H(x,y+1)-H(x,y-1))*k/255,l=hypot(dx,dy,1);d.data[i]=127.5-dx/l*127.5;d.data[i+1]=127.5+dy/l*127.5;d.data[i+2]=127.5+127.5/l;d.data[i+3]=255;}g.putImageData(d,0,0);c.width=c.height=0;return spent(asTex(o,false));}
const speck=(g,w,h,n,a,b,al)=>{for(let i=0;i<n;i++){const v=floor(rr(a,b));g.fillStyle=`rgba(${v},${v},${v},${al})`;g.fillRect(R()*w,R()*h,1+R()*2,1+R()*2);}};
const stain=(g,w,h,n)=>{for(let i=0;i<n;i++){const x=R()*w,y=R()*h,l=rr(30,160),k=g.createLinearGradient(0,y,0,y+l);k.addColorStop(0,'rgba(60,48,44,.13)');k.addColorStop(1,'rgba(60,48,44,0)');g.fillStyle=k;g.fillRect(x,y,rr(3,22),l);}};

// a painter that draws colour, height, light and roughness at once
function Painter(w,h){const C=canvas(w,h),H=canvas(w,h),E=canvas(w,h),Q=canvas(w,h),c=C.getContext('2d'),t=H.getContext('2d'),e=E.getContext('2d'),q=Q.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,w,h);q.fillStyle='rgb(0,222,255)';q.fillRect(0,0,w,h);t.fillStyle='rgb(120,120,120)';t.fillRect(0,0,w,h);
 // blue in the roughness picture marks bare wall; whatever is put on the wall takes it away
 const trim=f=>{q.globalCompositeOperation='multiply';q.fillStyle='#ff0';f();q.globalCompositeOperation='source-over';};
 const P={c,t,e,q,C,H,E,Q,w,h,box(x,y,W,L,col,ht){if(col){c.fillStyle=col;c.fillRect(x,y,W,L);if(col[0]=='#'||col[3]=='(')trim(()=>q.fillRect(x,y,W,L));}if(ht!=null){t.fillStyle=`rgb(${ht},${ht},${ht})`;t.fillRect(x,y,W,L);}},
  path(f,col,ht){for(const[g,s]of[[c,col],[t,`rgb(${ht},${ht},${ht})`]]){g.fillStyle=s;g.beginPath();f(g);g.fill();}trim(()=>{q.beginPath();f(q);q.fill();});},
  shade(x,y,W,L,a=.35){const k=c.createLinearGradient(0,y,0,y+L);k.addColorStop(0,`rgba(20,12,22,${a})`);k.addColorStop(1,'rgba(20,12,22,0)');c.fillStyle=k;c.fillRect(x,y,W,L);},
  glass(x,y,W,L,lit,curtain,bars){const k=c.createLinearGradient(x,y,x+W*.4,y+L);k.addColorStop(0,'#66606f');k.addColorStop(.35,'#2b2936');k.addColorStop(1,'#17161f');c.fillStyle=k;c.fillRect(x,y,W,L);t.fillStyle='rgb(40,40,40)';t.fillRect(x,y,W,L);q.fillStyle='rgb(0,14,0)';q.fillRect(x,y,W,L);
   if(curtain){for(const g of[c]){g.fillStyle='rgba(226,216,206,.5)';g.fillRect(x,y,W*.2,L);g.fillRect(x+W*.8,y,W*.2,L);g.fillStyle='rgba(120,108,110,.4)';for(let i=1;i<4;i++){g.fillRect(x+W*.05*i,y,1.5,L);g.fillRect(x+W-W*.05*i,y,1.5,L);}}}
   if(lit){const a=e.createRadialGradient(x+W*rr(.3,.7),y+L*.16,2,x+W*.5,y+L*.4,L*.95);a.addColorStop(0,'#fff3d6');a.addColorStop(.2,lit);a.addColorStop(1,'#4a2512');e.fillStyle=a;e.fillRect(x,y,W,L);e.fillStyle='rgba(30,12,10,.62)';if(R()<.5)e.fillRect(x+W*rr(.05,.5),y+L*rr(.55,.72),W*rr(.2,.4),L*.5);if(R()<.4){const px=x+W*rr(.25,.7);e.beginPath();e.ellipse(px,y+L*.52,W*.055,L*.055,0,0,7);e.fill();e.beginPath();e.ellipse(px,y+L*.86,W*.12,L*.28,0,0,7);e.fill();}if(curtain){e.fillStyle='rgba(255,196,140,.55)';e.fillRect(x,y,W*.2,L);e.fillRect(x+W*.8,y,W*.2,L);}}
   P.shade(x,y,W,14,.6);bars(x,y,W,L);},
  bar(x,y,W,L,col='#f7f1e8'){P.box(x,y,W,L,col,92);e.fillStyle='#000';e.fillRect(x,y,W,L);q.fillStyle='rgb(0,150,0)';q.fillRect(x,y,W,L);}};return P;}
const LIT=['#ffc477','#ffd9a0','#ffb060','#ffcf8f','#ff9f7a','#bfe0ff'];
// Window panes sit a hand's breadth behind the wall: what lies behind the glass moves with the eye, and the edge of the wall shows.
// Glass is known by its low roughness, bars by a middling one.
function setBack(m){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec2 pU=vMapUv,pX=dFdx(vMapUv),pY=dFdy(vMapUv);float edge=0.;
 if(texture2D(roughnessMap,pU).g<.3){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),n=normalize(cross(a,b)),r1=cross(b,n),r2=cross(n,a),E=normalize(-vViewPosition);float dt=dot(a,r1);
  vec2 off=vec2(dot(r1*pX.x+r2*pY.x,E),dot(r1*pX.y+r2*pY.y,E))/dt*.2/max(.3,abs(dot(E,n)));if(textureGrad(roughnessMap,pU+off,pX,pY).g>.75)edge=1.;else pU+=off;}
 diffuseColor*=mix(textureGrad(map,pU,pX,pY),vec4(.42,.4,.38,1.),edge);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=textureGrad(emissiveMap,pU,pX,pY).rgb*(1.-edge);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,edge);');};}
function finish(P,k,o,det,flat){const m=new THREE.MeshStandardMaterial({map:spent(asTex(P.C)),emissiveMap:spent(asTex(P.E)),emissive:0xffffff,roughnessMap:spent(asTex(P.Q,false)),roughness:1,normalMap:normalFrom(P.H,k),normalScale:new THREE.Vector2(1,1),vertexColors:true,...o});if(!flat)setBack(m);return det?overWall(m,det):m;}

export{Painter,finish,speck,stain,LIT,asTex,canvas,R as chance,rr,pick};
export function facade(kind){const S=1024,B=256,P=Painter(S,S),{c}=P;
 c.fillStyle=kind=='brick'?'#aa7460':kind=='modern'?'#d8d4cf':'#ece6dd';c.fillRect(0,0,S,S);
 if(kind!='brick')speck(c,S,S,14000,120,255,.13);
 if(kind=='modern')for(let y=0;y<S;y+=B)for(let x=0;x<S;x+=128){P.box(x,y,2,B,'rgba(40,36,40,.35)',70);P.box(x,y+214,128,2,'rgba(40,36,40,.35)',70);}
 stain(c,S,S,60);
 for(let i=0;i<16;i++){const x=(i%4)*B,y=floor(i/4)*B,fl=floor(i/4),lit=R()<.38?pick(LIT):null,cur=R()<.6;
  if(kind=='ornate'){
   P.box(x,y+238,B,9,'#fbf5ec',205);P.box(x,y+247,B,5,'#e2d8cc',165);P.shade(x,y,B,16,.3);
   P.box(x+54,y+40,148,196,'#fbf5ec',172);P.box(x+60,y+46,136,184,'#efe6da',150);P.shade(x+54,y+236,148,10,.3);
   if((fl+i)%2){P.path(g=>{g.moveTo(x+44,y+42);g.lineTo(x+128,y+8);g.lineTo(x+212,y+42);},'#fbf5ec',215);P.path(g=>{g.moveTo(x+68,y+37);g.lineTo(x+128,y+15);g.lineTo(x+188,y+37);},'#dccfc0',160);}else{P.path(g=>{g.ellipse(x+128,y+42,84,32,0,PI,2*PI);},'#fbf5ec',215);P.path(g=>{g.ellipse(x+128,y+42,60,20,0,PI,2*PI);},'#dccfc0',160);P.box(x+119,y+10,18,34,'#fff',235);}
   P.box(x+44,y+38,168,8,'#fffaf2',230);P.box(x+46,y+226,164,10,'#fffaf2',240);P.shade(x+50,y+236,156,14,.45);for(const q of[60,184])P.box(x+q,y+234,12,16,'#f3ebdf',210);
   P.glass(x+74,y+56,108,168,lit,cur,(a,b,W,L)=>{P.bar(a,b,5,L);P.bar(a+W-5,b,5,L);P.bar(a,b,W,5);P.bar(a,b+L-6,W,6);P.bar(a+W/2-4,b,8,L);P.bar(a,b+L*.3,W,7);});
   if(i%4==0||i%4==3)for(let q=0;q<8;q++)P.box(i%4?x+B-(q%2?26:36):x,y+q*32+2,q%2?26:36,28,'rgba(255,250,240,.55)',170);}
  else if(kind=='plain'||kind=='brick'){const s=kind=='plain'&&(i*7%5)<3,W=s?88:104,a=x+128-W/2,b=y+62,L=136;
   if(kind=='brick'){for(let q=0;q<11;q++)P.box(a-10+q*11.4,b-22,10,20,`rgb(${rr(150,190)|0},${rr(92,116)|0},${rr(76,94)|0})`,160);}else P.box(a-9,b-9,W+18,L+18,'#fbf6ee',146);
   P.glass(a,b,W,L,lit,cur,(p,q,w,l)=>{P.bar(p,q,6,l);P.bar(p+w-6,q,6,l);P.bar(p,q,w,6);P.bar(p,q+l-7,w,7);P.bar(p+w/2-4,q,8,l);});
   P.box(a-13,b+L+3,W+26,9,'#efe8dd',225);P.shade(a-10,b+L+12,W+20,14,.4);
   if(s)for(const q of[a-44,a+W+12]){P.box(q,b-4,32,L+8,['#5e7a66','#6b5a50','#4f6374','#7a4a42'][fl],180);for(let k=0;k<17;k++)P.box(q+4,b+3+k*8,24,3,'rgba(0,0,0,.28)',140);P.shade(q,b+L+4,34,8,.3);}
   else if(kind=='plain')P.box(a-9,b-20,W+18,12,'#d9d1c6',190);}
  else{const a=x+12,b=y+44,W=232,L=142;P.box(a-6,b-6,W+12,L+12,'#4a474d',84);P.glass(a,b,W,L,lit,i%3==0,(p,q,w,l)=>{for(const k of[0,.32,.66,1])P.bar(p+k*w-(k==1?6:k?3:0),q,6,l,'#3d3b42');P.bar(p,q,w,6,'#3d3b42');P.bar(p,q+l-6,w,6,'#3d3b42');P.bar(p+w*.66,q+l*.68,w*.34,5,'#3d3b42');});
   if(i%5<2){P.c.fillStyle='rgba(214,206,196,.92)';P.c.fillRect(a+6,b+6,W*.31-6,L*rr(.3,.8));}P.box(x,y+196,B,12,'#c4beb8',188);P.shade(x,y+208,B,12,.35);}}
 return finish(P,kind=='brick'?1.6:2.6,{emissiveIntensity:.8},kind=='brick'?'brick':'plaster');}

export function groundFloor(){const W=1024,H=256,P=Painter(W,H),{c}=P;c.fillStyle='#cbbfb3';c.fillRect(0,0,W,H);speck(c,W,H,5000,110,240,.16);
 for(let y=0;y<H-30;y+=32)for(let x=-64;x<W;x+=96){P.box(x+(y/32%2)*48,y+1,93,29,(v=>`rgba(${212*v|0},${200*v|0},${186*v|0},.55)`)(rr(.86,1.08)),rr(140,162));}
 P.box(0,226,W,30,'#8f857e',176);P.shade(0,226,W,5,.5);
 for(let i=0;i<4;i++){const x=i*256,lit=i==3?'#ffb868':i==0&&R()<.6?'#ffd39a':null;
  if(i==1){P.box(x+58,38,140,218,'#f4ecdf',188);P.path(g=>{g.ellipse(x+128,46,74,26,0,PI,2*PI);},'#f4ecdf',208);P.glass(x+76,58,104,34,'#ffce8c',false,(a,b,w,l)=>{P.bar(a+w/2-3,b,6,l);});P.box(x+76,96,104,160,'#4b2b25',96);for(const q of[84,134])for(const z of[106,176]){P.box(x+q,z,38,z==106?60:66,'#5e3830',118);P.box(x+q+6,z+6,26,z==106?48:54,'#472720',90);}P.box(x+127,96,2,160,'#22120f',60);P.box(x+120,176,5,18,'#d9b060',150);P.shade(x+76,96,104,20,.6);P.box(x+206,120,20,30,'#c9c2b8',160);for(let k=0;k<4;k++)P.box(x+209,124+k*6,14,4,'#8d8680',120);P.e.fillStyle='#ffdca0';P.e.fillRect(x+212,100,8,10);}
  else{P.box(x+62,44,132,158,'#f4ecdf',186);P.box(x+54,196,148,11,'#fbf4ea',232);P.shade(x+58,207,140,12,.4);P.box(x+118,34,20,30,'#fff8ee',220);P.glass(x+78,58,100,136,lit,true,(a,b,w,l)=>{P.bar(a,b,5,l);P.bar(a+w-5,b,5,l);P.bar(a+w/2-4,b,8,l);P.bar(a,b+l*.3,w,6);P.bar(a,b,w,5);P.bar(a,b+l-6,w,6);});P.box(x+94,232,68,18,'#26232a',70);for(let k=0;k<6;k++)P.box(x+98+k*11,232,3,18,'#6d6870',110);}}
 return finish(P,2.4,{emissiveIntensity:.7});}

export function shopFront(){const W=1024,H=256,P=Painter(W,H),{c}=P;c.fillStyle='#d6ccc2';c.fillRect(0,0,W,H);const F=['#2c2a30','#5b2230','#24433f','#3a2c22'];
 for(let i=0;i<4;i++){const x=i*256,f=F[i];P.box(x,30,256,226,f,150);P.box(x,12,256,26,f,190);P.shade(x,38,256,10,.6);P.box(x,30,10,226,'#cdc3b8',186);const pane=(a,b,w,l)=>{P.box(a-3,b-3,w+6,l+6,'#0d0c10',70);P.c.fillStyle='#0b0a10';P.c.fillRect(a,b,w,l);P.t.fillStyle='rgb(60,60,60)';P.t.fillRect(a,b,w,l);P.e.fillStyle='#fff';P.e.fillRect(a,b,w,l);P.q.fillStyle='rgb(0,12,0)';P.q.fillRect(a,b,w,l);};
  if(i%2){pane(x+20,58,76,158);pane(x+100,58,76,158);}else pane(x+20,58,156,158);pane(x+190,64,54,180);P.box(x+20,222,160,26,f,176);P.box(x+184,60,4,196,'#111',110);P.box(x+194,150,5,34,'#d8c08a',170);P.e.fillStyle='#000';P.e.fillRect(x+194,150,5,34);}
 const m=finish(P,2,{emissiveIntensity:1.3,vertexColors:false},null,true);
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 float h1(float n){return fract(sin(n*91.7)*43758.55);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
 vec3 pal(float r){return r<.2?vec3(.55,.12,.1):r<.36?vec3(.12,.3,.26):r<.5?vec3(.75,.5,.16):r<.64?vec3(.13,.2,.38):r<.8?vec3(.8,.72,.58):vec3(.3,.16,.1);}
 vec3 goods(vec2 p,float id){float kind=h1(id+.5);vec2 n=kind<.5?vec2(26.,7.):vec2(13.,4.);vec2 g=p*n,c=floor(g),f=fract(g);float a=h2(c+id*7.);float it=step(.08,f.x)*step(f.x,.92)*step(.1,f.y)*step(f.y,.35+.5*h2(c+3.))*step(.12,a);vec3 k=pal(h2(vec2(floor(c.x/3.),c.y)+id))*(.6+.6*a);float under=smoothstep(.0,.9,1.-f.y);return mix(vec3(.13,.075,.05)*(1.4-.8*f.y),k,it)*(.45+.75*under)+step(f.y,.1)*vec3(.22,.14,.09);}
 vec3 room(vec2 uv,vec3 rd){float id=floor(uv.x*4.);float k=h1(id+2.);vec3 p=vec3(fract(uv.x*4.),uv.y,0.);rd+=1e-4;float tx=((rd.x>0.?1.:0.)-p.x)/rd.x,ty=((rd.y>0.?.92:.04)-p.y)/rd.y,tz=1./rd.z,t=min(min(tx,ty),tz);vec3 q=p+rd*t,warm=mix(vec3(1.,.78,.5),mix(vec3(.75,.9,1.),vec3(1.,.55,.7),step(.8,k)),step(.6,k)),c;
  if(t==tz)c=q.y<.78?goods(q.xy,id):vec3(.75,.66,.56);else if(t==tx)c=q.y<.7?goods(q.zy*vec2(1.3,1.),id+4.)*.8:vec3(.62,.55,.48);else if(rd.y>0.){float l=smoothstep(.2,.12,abs(fract(q.z*3.)-.5))*smoothstep(.42,.3,abs(q.x-.5));c=vec3(.5)+l*3.2;}else c=vec3(.34,.23,.15)*(.8+.4*step(.5,fract(q.z*7.)));
  float ta=.36/rd.z;vec3 a=p+rd*ta;if(ta<t){float n=floor(a.x*4.),r=h2(vec2(n,id+.7)),x=(fract(a.x*4.)-.5)*(1.1+r*.5);float b=smoothstep(.05,.0,abs(x)-(.16+.13*step(a.y,.36))*step(a.y,.42+.12*r))*step(.35,r);b=max(b,step(length(vec2(x*1.25,(a.y-.5-.12*r)*1.05)),.075)*step(.35,r));c=mix(c,vec3(.12,.08,.1)+.25*goods(a.xy*.5,id+r),b);}
  vec2 lp=vec2(abs(fract((p+rd*(.45/rd.z)).x*3.)-.5),(p+rd*(.45/rd.z)).y-.74);float pend=.45/rd.z<t?smoothstep(.09,.03,length(lp*vec2(.55,1.1)))*step(.4,k):0.;return c*warm*(1.35-.55*q.z)+pend*vec3(3.2,2.1,1.1);}`).replace('#include <emissivemap_fragment>',`vec4 emC=texture2D(emissiveMap,vEmissiveMapUv);if(emC.r>.5&&emC.g>.5){vec3 P0=-vViewPosition,a1=dFdx(P0),a2=dFdy(P0);vec2 b1=dFdx(vMapUv),b2=dFdy(vMapUv);vec3 Nn=normalize(cross(a1,a2)),Tn=normalize(a1*b2.y-a2*b1.y),Bn=normalize(a2*b1.x-a1*b2.x);float hs=sign(b1.x*b2.y-b1.y*b2.x);Tn*=hs;Bn*=hs;vec3 rv=normalize(P0);vec3 rd=vec3(dot(rv,Tn)/4.2,dot(rv,Bn)/3.7,max(.02,-dot(rv,Nn))/4.6);totalEmissiveRadiance*=room(vMapUv,rd);}else totalEmissiveRadiance*=emC.rgb;`);};
 return m;}

// ---------- trees made of leaf cards
export function leafCrown(blossom,n=74,big=1){const g=[],up=new THREE.Vector3(),q=new THREE.Quaternion(),m=new THREE.Matrix4(),lobes=[[0,6.7,0,2.3],[1.6,5.7,.5,1.7],[-1.5,5.8,.9,1.7],[.1,5.5,-1.6,1.7],[.3,8.2,-.2,1.5]];
 for(let i=0;i<n;i++){const L=lobes[i%5],th=R()*2*PI,u=rr(-.75,1),r=L[3]*rr(.55,1),s=sqrt(1-u*u),d=new THREE.Vector3(cos(th)*s,u,sin(th)*s),p=new THREE.Vector3(L[0]+d.x*r,L[1]+d.y*r*.85,L[2]+d.z*r),z=rr(1.7,2.7)*big,k=new THREE.PlaneGeometry(z,z);
  q.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().add(new THREE.Vector3(rr(-.8,.8),rr(-.4,.8),rr(-.8,.8))).normalize());m.makeRotationFromQuaternion(q);k.applyMatrix4(m);k.translate(p.x,p.y,p.z);const o=new THREE.Vector3(p.x,p.y-5.6,p.z).normalize().lerp(new THREE.Vector3(0,1,0),.25).normalize(),N=k.attributes.normal,c=[];const ao=min(1.15,max(.36,.34+.8*(p.y-3.9)/5+.22*(hypot(p.x,p.z)/3)))*rr(.85,1.12);for(let j=0;j<4;j++){N.setXYZ(j,o.x,o.y,o.z);c.push(ao,ao,ao);}k.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.push(k);}
 return mergeGeometries(g);}
export function leafMaterial(){const c=canvas(256),g=c.getContext('2d');g.clearRect(0,0,256,256);for(let i=0;i<250;i++){const a=R()*2*PI,r=Math.pow(R(),.6)*108,x=128+cos(a)*r,y=128+sin(a)*r,v=rr(120,255)|0,s=rr(7,13);g.save();g.translate(x,y);g.rotate(R()*7);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(0,-s);g.quadraticCurveTo(s*.62,-s*.1,0,s);g.quadraticCurveTo(-s*.62,-s*.1,0,-s);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.beginPath();g.moveTo(0,-s);g.lineTo(0,s);g.stroke();g.restore();}
 const t=asTex(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.42,vertexColors:true,side:THREE.DoubleSide,roughness:.75,envMapIntensity:.7});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(1.,.55,.3)*.1;\n#include <opaque_fragment>');};return m;}

// ---------- cars: one draw call each, with paint colour per car
export function bakeCar(o){const g=[];o.traverse(m=>{if(!m.isMesh)return;const k=m.geometry.clone(),mt=m.material,n=k.attributes.position.count,pa=mt.name.startsWith('paint'),em=mt.name=='head'?3:mt.name=='tail'?1.8:0,c=pa?new THREE.Color(1,1,1):em?(mt.name=='tail'?new THREE.Color(1,.02,.03):new THREE.Color(1,.9,.72)):mt.color,A=new Float32Array(n*3),B=new Float32Array(n*4);for(let i=0;i<n;i++){A.set([c.r,c.g,c.b],i*3);B.set([mt.roughness,mt.metalness,em,pa?1:0],i*4);}for(const a in k.attributes)if(a!='position'&&a!='normal')k.deleteAttribute(a);k.setAttribute('color',new THREE.BufferAttribute(A,3));k.setAttribute('aM',new THREE.BufferAttribute(B,4));g.push(k);});return mergeGeometries(g);}
export const carLights={value:1};
export function carMaterial(off){const lamp=off?{value:.0}:carLights;const m=new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:1.5});m.onBeforeCompile=s=>{s.uniforms.uL=lamp;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aM;attribute vec3 aPaint;varying vec4 vM;').replace('#include <color_vertex>','vColor=mix(color,aPaint,aM.w);vM=aM;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vM;uniform float uL;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor*vM.z*uL;diffuseColor.rgb*=mix(1.,.45,step(.5,vM.z));');};return m;}
// every group of cars shares the one model and has only its paint to itself
export const carFree=g=>{g.setIndex(null);for(const k of Object.keys(g.attributes))if(k!='aPaint')g.deleteAttribute(k);g.dispose();};
export function carMesh(geo,mat,n,paint){if(!geo.boundingSphere)geo.computeBoundingSphere();const g=new THREE.BufferGeometry();g.setIndex(geo.index);for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);g.boundingSphere=geo.boundingSphere.clone();g.setAttribute('aPaint',new THREE.InstancedBufferAttribute(paint,3));const m=new THREE.InstancedMesh(g,mat,n);m.castShadow=true;m.receiveShadow=false;return m;}

// ---------- small textures
export function railing(){const c=canvas(256,128),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,9);g.fillRect(0,112,256,8);for(let i=0;i<16;i++)g.fillRect(i*16+5,0,5,128);for(let i=0;i<8;i++){g.lineWidth=4;g.strokeStyle='#fff';g.beginPath();g.arc(i*32+16,60,11,0,7);g.stroke();}const t=asTex(c);return new THREE.MeshStandardMaterial({map:t,alphaTest:.4,color:0x1c1b20,roughness:.4,metalness:.7,side:THREE.DoubleSide});}
// striped cloth: white stripes stay white, the others take the colour of the awning
export function awning(){const c=canvas(64,8),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,8);g.fillStyle='#fff';g.fillRect(0,0,32,8);const m=new THREE.MeshStandardMaterial({map:asTex(c,false),vertexColors:true,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.6});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','float sW=texture2D(map,vMapUv).r;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vColor.rgb,vec3(.86,.83,.77),sW);');};m.userData.det='awn';return m;}

// ---------- the film pass: sun rays, tone mapping, grade, vignette and grain
export const filmShader={uniforms:{tDiffuse:{value:null},uSun:{value:new THREE.Vector3(.5,.5,0)},uExp:{value:1},uT:{value:0},uNight:{value:0},uAsp:{value:1},uSpeed:{value:0},uDay:{value:0},tDepth:{value:null},uNF:{value:new THREE.Vector2(.3,9000)},uM:{value:new THREE.Matrix4()},uBlur:{value:0},uKeep:{value:4},tEye:{value:null},uEye:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform vec3 uSun;uniform float uExp,uT,uNight,uAsp,uSpeed,uDay,uBlur,uKeep,uEye;uniform sampler2D tEye;uniform highp sampler2D tDepth;uniform vec2 uNF;uniform highp mat4 uM;
 float far(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
 vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+uT)*43758.5);}
 void main(){vec2 d=u-.5;float r2=dot(d*vec2(uAsp,1.),d*vec2(uAsp,1.));float ab=(.0011+uSpeed*.0016)*r2*4.;
  vec3 c=vec3(texture2D(tDiffuse,u+d*ab).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*ab).b);
  // blur by movement: every point is smeared along the way it has come since the last frame; the car or plane itself stays sharp
  if(uBlur>.01){highp float z=texture2D(tDepth,u).r;if(far(z)>uKeep){highp vec4 q=uM*vec4(u*2.-1.,z*2.-1.,1.);vec2 v=(u-(q.xy/q.w*.5+.5))*uBlur;float l=length(v*vec2(uAsp,1.));v*=min(1.,.05/max(l,1e-5));if(l>.0012){vec3 b=c;float w=1.,j=h(u*631.)-.5;for(int i=1;i<8;i++){vec2 p=u-v*((float(i)+j)/7.5-.5);float k=step(uKeep,far(texture2D(tDepth,p).r));b+=min(texture2D(tDiffuse,p).rgb,20.)*k;w+=k;}c=b/w;}}}
  if(uSun.z>.01){vec2 s=(uSun.xy-u)/22.*.85;vec2 p=u+s*h(u*913.);float w=1.;vec3 a=vec3(0.);for(int i=0;i<22;i++){p+=s;vec3 q=min(texture2D(tDiffuse,p).rgb,6.);a+=max(q-.85,0.)*w;w*=.94;}float fall=exp(-1.7*length((uSun.xy-u)*vec2(uAsp,1.)));c+=a/22.*vec3(1.,.62,.4)*.8*uSun.z*fall;}
  // the exposure settles like that of a camera, and what is very bright bends gently instead of burning out
  c*=uExp;if(uEye>.01){float e=texture2D(tEye,vec2(.5)).r;c*=exp2(clamp((mix(-2.6,-6.5,uNight)-e)*.45,-.55,.22)*uEye);float y=dot(c,vec3(.21,.72,.07)),t=.62;if(y>t)c*=mix(1.,(t+(y-t)/(1.+(y-t)*.75))/y,uEye);}c=aces(c/.6);
  float l=dot(c,vec3(.21,.72,.07));vec3 cool=mix(mix(vec3(.90,1.0,1.10),vec3(.86,.96,1.16),uNight),vec3(1.02,1.,.96),uDay),warm=vec3(1.05,1.,.94);c*=mix(cool,warm,smoothstep(.05,.62,l));c=mix(vec3(l),c,mix(1.13,.84,uDay));c=mix(c,c*c*(3.-2.*c),mix(.18,.36,uDay));
  c*=1.-smoothstep(.22,1.05,r2)*.55;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(u*vec2(1931.,1077.))-.5)*.022;gl_FragColor=vec4(c,1.);}`};
