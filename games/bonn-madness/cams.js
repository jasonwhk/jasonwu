// Speed cameras: Bonn's fixed ones where they really stand, and radar trailers that move to other streets every day.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id),{PI,sin,cos,min,max,abs,floor,round,hypot,atan2}=Math,CH=1040;
// the German fines for cars: [up to km/h over, euro, points, months without a licence], in town and out of town
const TOWN=[[10,30,0,0],[15,50,0,0],[20,70,0,0],[25,115,1,0],[30,180,1,0],[40,260,2,1],[50,400,2,1],[60,560,2,2],[70,700,2,3],[1e9,800,2,3]],
 LAND=[[10,20,0,0],[15,40,0,0],[20,60,0,0],[25,100,1,0],[30,150,1,0],[40,200,1,0],[50,320,2,1],[60,480,2,1],[70,600,2,2],[1e9,700,2,3]];
// three km/h, or three per cent, are taken off in the driver's favour
export const over=(v,l)=>floor(v-max(3,v*.03)-l),fine=(o,l)=>(l<=70?TOWN:LAND).find(f=>o<=f[0]);

export function createCams({D,nav,S,scene,H,roadY,nearRoad,wallDist,renderer,hemi,burst,flying}){
 const L=(D.cams||[]).map(c=>({x:c[0],z:c[1],y:c[2],ux:c[3],uz:c[4],dx:c[5],dz:c[6],w:c[7],lim:c[8],n:c[9],deep:c[10],t:0}));
 {let s=floor(Date.now()/864e5)*7919+13;const rnd=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296;},N=nav.nodes,E=nav.edges.filter(e=>e.l>26&&e.lim>=30&&e.lim<=100&&!e.r.k&&!e.r.u&&!e.r.r&&!e.r.l&&!e.r.b&&(e.r.w>9||e.r.m)&&nav.ok(e)),near=e=>hypot(N[e.a].x-200,N[e.a].z-300);
  for(const[m,A]of[[8,E.filter(e=>near(e)<1700)],[9,E.filter(e=>near(e)<5200)],[9,E]])for(let i=0,k=0;i<m&&k<400&&A.length;k++){const e=A[floor(rnd()*A.length)],a=N[e.a],b=N[e.b],ux=(b.x-a.x)/e.l,uz=(b.z-a.z)/e.l,q=e.l*(.45+rnd()*.3),t=q/e.l,x=a.x+ux*q,z=a.z+uz*q;
   if(L.some(c=>hypot(c.x-x,c.z-z)<380))continue;const o=e.r.w/2+1.35;L.push({x,z,e,q:t,ux,uz,dx:x-uz*o,dz:z+ux*o,w:e.r.w,lim:e.lim,n:e.r.n||'',mob:1,t:0});i++;}}
 // ---------- models: a grey box on a mast, and a low armoured trailer
 const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),q=new THREE.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g;},bx=(w,h,d,x,y,z,c)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c),eye=(r,x,y,z,c)=>paint(new THREE.CylinderGeometry(r,r,.06,16).rotateX(PI/2).translate(x,y,z),c);
 const fixed=mergeGeometries([paint(new THREE.CylinderGeometry(.09,.11,2.1,8).translate(0,1.05,0),'#6f756f'),bx(.62,.95,.55,0,2.5,0,'#7f877c'),bx(.7,.06,.64,0,3,0,'#5d645b'),bx(.5,.34,.03,0,2.68,.28,'#0c0e10'),eye(.12,0,2.68,.3,'#2c3f52'),bx(.4,.24,.03,0,2.28,.28,'#d9d4c4')]),
  trailer=mergeGeometries([bx(1.15,1.05,2.3,0,.85,0,'#4a5055'),bx(1.05,.18,2.1,0,1.46,-.05,'#5a6167'),bx(.9,.4,.03,0,1.08,1.16,'#0c0e10'),eye(.12,-.2,1.08,1.19,'#2c3f52'),bx(.3,.22,.03,.24,1.08,1.18,'#d9d4c4'),bx(1.17,.1,2.32,0,.62,0,'#d8c23a'),...[-.6,.6].map(x=>paint(new THREE.CylinderGeometry(.27,.27,.16,14).rotateZ(PI/2).translate(x,.27,-.2),'#15161a'))]);
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.25});
 function piece(X,Z,add){for(const c of L){if(c.dx<X||c.dx>=X+CH||c.dz<Z||c.dz>=Z+CH)continue;
   if(c.e){const N=nav.nodes;c.y=roadY(c.e.r,N[c.e.a].y,N[c.e.b].y,c.q,c.x,c.z);}const g=H(c.dx,c.dz);
   if(c.mob){const n=nearRoad(c.dx,c.dz);c.off=wallDist(c.dx,c.dz)<1.5||n&&n.d<.75||abs(g-c.y)>.8;if(c.off)continue;}
   c.dy=!c.deep&&abs(g-c.y)<1.6?g:c.y;c.up=true;const m=new THREE.Mesh(c.mob?trailer:fixed,mat);m.position.set(c.dx,c.dy,c.dz);m.rotation.y=atan2(-c.ux,-c.uz)+(c.deep?0:.12);m.castShadow=true;m.userData.keep=1;scene.add(m);add(m);}}
 // ---------- the picture: what the camera sees, in grey
 const W=320,HH=240,rt=new THREE.WebGLRenderTarget(W,HH,{samples:0}),pc=new THREE.PerspectiveCamera(27,W/HH,.3,900),px=new Uint8Array(W*HH*4),cv=$('shot'),g2=cv.getContext('2d');cv.width=W;cv.height=HH;
 function photo(c,v){pc.position.set(c.dx+c.uz*.3,c.dy+(c.mob?1.15:2.6),c.dz-c.ux*.3);pc.lookAt(S.x,S.y+.75,S.z);pc.fov=min(50,max(16,2*Math.atan(1.95/max(4,hypot(c.dx-S.x,c.dz-S.z)))*180/PI));pc.updateProjectionMatrix();
  const h=hemi.intensity,au=renderer.shadowMap.autoUpdate;hemi.intensity=h+1.6;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,pc);renderer.readRenderTargetPixels(rt,0,0,W,HH,px);renderer.setRenderTarget(null);hemi.intensity=h;renderer.shadowMap.autoUpdate=au;
  let m=0,n=0;const lum=i=>px[i]*.3+px[i+1]*.55+px[i+2]*.15;for(let y=60;y<190;y+=3)for(let x=70;x<250;x+=3){m+=lum((y*W+x)*4);n++;}const k=min(6,max(.6,74/(m/n+1))),I=g2.createImageData(W,HH);
  for(let y=0;y<HH;y++)for(let x=0;x<W;x++){const a=((HH-1-y)*W+x)*4,b=(y*W+x)*4,q=1-hypot(x/W-.5,y/HH-.5)*.7;let l=(min(1,lum(a)*k/255))**.46*q;l=l*l*(3-2*l)*.55+l*.45;I.data[b]=I.data[b+1]=I.data[b+2]=l*245+(Math.random()-.5)*20;I.data[b+3]=255;}g2.putImageData(I,0,0);
  const d=new Date(),z=t=>String(t).padStart(2,'0');g2.fillStyle='#000c';g2.fillRect(0,0,W,27);g2.fillStyle='#fff';g2.font='600 18px "Barlow Condensed","Arial Narrow",sans-serif';g2.textBaseline='middle';g2.textAlign='left';g2.fillText(`${z(d.getDate())}.${z(d.getMonth()+1)}.${d.getFullYear()}  ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`,9,14);g2.textAlign='right';g2.fillText(`${v} km/h`,W-9,14);}
 // ---------- caught
 let sum={n:0,e:0,p:0};try{const q=JSON.parse(localStorage.getItem('bonn-fines'));if(q&&q.n>=0&&q.e>=0&&q.p>=0)sum=q;}catch{}
 let hide=0,px_=S.x,pz_=S.z;const near={L:[],t:0};
 function flash(c,v){const o=over(v,c.lim),f=fine(o,c.lim);c.t=8;photo(c,round(v));sum={n:sum.n+1,e:sum.e+f[1],p:sum.p+f[2]};try{localStorage.setItem('bonn-fines',JSON.stringify(sum));}catch{}
  const zap=$('zap');zap.getAnimations?.().forEach(a=>a.cancel());zap.animate?.([{opacity:matchMedia('(prefers-reduced-motion:reduce)').matches?.25:.85},{opacity:0}],{duration:420,easing:'ease-out'});burst(5200,.5,.09);
  $('tkA').textContent=`${round(v)} in a ${c.lim} zone`;$('tkB').textContent=`€${f[1]}`+(f[2]?`, ${f[2]} point${f[2]>1?'s':''}`:'')+(f[3]?`, ${f[3]}-month ban`:'');$('tkC').textContent=sum.n>1?`${sum.n} flashes so far, €${sum.e.toLocaleString('en')}`:'Your first flash';$('ticket').classList.remove('off');hide=6.5;}
 function update(dt){if(hide>0&&(hide-=dt)<=0)$('ticket').classList.add('off');for(const c of L)if(c.t>0)c.t-=dt;const ax=px_,az=pz_,mx=S.x-ax,mz=S.z-az,m=hypot(mx,mz);px_=S.x;pz_=S.z;if((near.t-=dt)<0){near.t=.5;near.L=L.filter(c=>c.up&&abs(c.x-S.x)<260&&abs(c.z-S.z)<260);}
  if(S.ride||S.foot||flying()||m>30||m<.01)return;const v=hypot(S.vx,S.vz)*3.6;for(const c of near.L){if(c.t>0||over(v,c.lim)<1)continue;
   // the line across the road eleven metres in front of the camera
   const gx=c.x-c.ux*11,gz=c.z-c.uz*11,a=(ax-gx)*c.ux+(az-gz)*c.uz,b=(S.x-gx)*c.ux+(S.z-gz)*c.uz;if(a>=0||b<0||abs(S.y-c.y)>3)continue;if(S.vx*c.ux+S.vz*c.uz<v/3.6*.6)continue;if(abs((S.x-gx)*-c.uz+(S.z-gz)*c.ux)>c.w/2+2)continue;flash(c,v);break;}}
 return{update,piece,L,photo,get sum(){return sum;}};}
