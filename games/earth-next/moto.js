// The motorcycle: a small roadster with a rider, a cockpit for the rider's view and mirrors that show what is behind.
// Nose towards -z, wheels on y=0. All of it is made here, no model has to be loaded.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,abs,min,max,tan,round,exp}=Math,V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const FRONT=V(0,.32,-.8),REAR=V(0,.32,.66),NECK=V(0,1,-.46),R=.32;
// how far a bike lies over at this speed in this bend; it never lies down
export const lean=(v,yaw)=>.86*Math.tanh(v*yaw/17);
const plain=g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!/^(position|normal|uv)$/.test(k))q.deleteAttribute(k);return q;};
const bar=(a,b,r,r2=r,n=8)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r2,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());return g;};
const limb=(a,b,r,n=8)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new THREE.CapsuleGeometry(r,d.length(),4,n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());return g;};
const ball=(x,y,z,a,b,c,n=14)=>new THREE.SphereGeometry(1,n,10).scale(a,b,c).translate(x,y,z);
const box=(x,y,z,a,b,c)=>new THREE.BoxGeometry(a,b,c).translate(x,y,z);
const tube=(P,r,n=16)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>V(...p))),n,r,7);
// a round body with changing width and height: [z, half width, half height, middle]
const loft=(Z,n=18)=>{const p=[],u=[],I=[];Z.forEach(([z,w,h,y],i)=>{for(let j=0;j<=n;j++){const a=j/n*2*PI,c=cos(a),s=sin(a);p.push(Math.sign(c)*abs(c)**.85*w,y+Math.sign(s)*abs(s)**.85*h,z);u.push(j/n,i/Z.length);}});for(let i=0;i<Z.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,a+1,b,a+1,b+1,b);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();return g;};

let MT=null;const mats=()=>MT??=(()=>{const M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o});return{
 rubber:M('#141316',{roughness:.88}),black:M('#1b1a1f',{roughness:.45,metalness:.3}),steel:M('#b9bcc4',{metalness:.9,roughness:.24,envMapIntensity:1.5}),engine:M('#4b4b52',{metalness:.75,roughness:.42}),seat:M('#5a2f1c',{roughness:.62}),
 jacket:M('#25222a',{roughness:.58}),jeans:M('#2a3550',{roughness:.9}),glove:M('#6e3f22',{roughness:.7}),visor:M('#0b0d14',{metalness:.8,roughness:.08,envMapIntensity:2}),
 lamp:M('#fff3dd',{emissive:'#ffe9c2',emissiveIntensity:2.4,roughness:.2}),tail:M('#400',{emissive:'#ff0818',emissiveIntensity:2.2}),mirror:M('#aab4c4',{metalness:1,roughness:.05,envMapIntensity:1.4})};})();

// pic is the picture behind the bike; without it (other players' bikes) the mirrors show the sky
export function buildMoto(paint,pic=null,dash=null){const Q=mats(),g=new THREE.Group(),add=(to,m,...G)=>{const q=new THREE.Mesh(mergeGeometries(G.map(plain)),m);q.castShadow=true;to.add(q);return q;};
 const wheel=()=>{const w=new THREE.Group();add(w,Q.rubber,new THREE.TorusGeometry(R-.058,.06,10,30).rotateY(PI/2));const S=[];for(let i=0;i<7;i++){const a=i/7*2*PI;for(const s of[-1,1])S.push(bar([s*.035,0,0],[s*.012,sin(a)*(R-.09),cos(a)*(R-.09)],.013,.009,5));}
  add(w,Q.black,new THREE.TorusGeometry(R-.1,.022,8,28).rotateY(PI/2),new THREE.CylinderGeometry(.05,.05,.15,12).rotateZ(PI/2),...S);add(w,Q.steel,...[-1,1].map(s=>new THREE.TorusGeometry(.125,.022,4,26).scale(1,1,.16).rotateY(PI/2).translate(s*.072,0,0)));return w;};
 // ---------- what does not turn with the bars
 const rear=wheel();rear.position.copy(REAR);g.add(rear);
 add(g,paint,loft([[-.45,.03,.03,.96],[-.42,.1,.07,.96],[-.3,.155,.115,.97],[-.12,.165,.12,.97],[.04,.125,.095,.935],[.14,.07,.05,.9]]),loft([[.44,.1,.045,.875],[.6,.105,.06,.9],[.74,.075,.05,.935],[.82,.03,.025,.955]],14));
 add(g,Q.seat,loft([[.08,.06,.03,.9],[.14,.115,.05,.885],[.28,.135,.05,.87],[.42,.13,.055,.875],[.52,.1,.05,.91],[.56,.05,.02,.925]],16));
 add(g,Q.engine,box(0,.42,-.03,.26,.24,.4),ball(.14,.4,.05,.05,.11,.13),ball(-.14,.4,.05,.05,.11,.13),...[...Array(7)].map((_,i)=>new THREE.BoxGeometry(.3,.013,.21).rotateX(-.35).translate(0,.57+i*.032,-.14-i*.011)),new THREE.CylinderGeometry(.085,.085,.24,12).rotateX(-.35).translate(0,.66,-.17));
 add(g,Q.black,bar([0,.98,-.42],[.1,.5,-.24],.022),bar([0,.98,-.42],[-.1,.5,-.24],.022),bar([.1,.84,.1],[.12,.36,.16],.022),bar([-.1,.84,.1],[-.12,.36,.16],.022),bar([.08,.9,-.3],[.1,.84,.56],.018),bar([-.08,.9,-.3],[-.1,.84,.56],.018),bar([.11,.38,.16],[.09,.32,.66],.027),bar([-.11,.38,.16],[-.09,.32,.66],.027),box(0,.62,-.34,.2,.24,.035),bar([.12,.36,.14],[.25,.33,.16],.016),bar([-.12,.36,.14],[-.25,.33,.16],.016),loft([[.5,.07,.012,.74],[.78,.075,.012,.71],[1,.06,.01,.6]],10));
 add(g,Q.steel,tube([[.06,.6,-.26],[.1,.42,-.36],[.11,.2,-.2],[.13,.19,.1],[.17,.25,.36]],.024),tube([[-.06,.6,-.26],[0,.4,-.38],[.05,.2,-.24],[.1,.18,.05],[.17,.25,.34]],.024),bar([.17,.24,.32],[.2,.4,.86],.045,.055,14),bar([-.05,.52,.3],[-.05,.8,.2],.03));
 add(g,Q.black,bar([.2,.4,.86],[.2002,.4012,.8644],.04,.04,14));
 add(g,Q.tail,box(0,.945,.835,.11,.035,.02));
 // the stand it leans on when nobody sits on it
 const stand=add(g,Q.steel,bar([-.12,.34,.08],[-.27,-.02,.14],.012));
 // ---------- fork, bars, lamp, clocks and mirrors turn around the neck
 const steer=new THREE.Group(),tilt=Math.atan2(FRONT.z-NECK.z,FRONT.y-NECK.y);steer.position.copy(NECK);const ax=FRONT.clone().sub(NECK).normalize().negate();g.add(steer);
 const L=(x,y,z)=>[x-NECK.x,y-NECK.y,z-NECK.z],fr=wheel();fr.position.copy(FRONT).sub(NECK);steer.add(fr);const top=NECK.clone().addScaledVector(ax,.07);
 add(steer,Q.steel,...[-.1,.1].flatMap(x=>[bar(L(x,FRONT.y,FRONT.z),L(x,top.y,top.z),.021)]));add(steer,Q.black,...[-.1,.1].map(x=>bar(L(x,FRONT.y,FRONT.z),L(x,.66,-.63),.032)),bar(L(-.13,top.y,top.z),L(.13,top.y,top.z),.026),bar(L(-.12,.86,-.53),L(.12,.86,-.53),.024),...[-1,1].map(s=>tube([L(s*.03,top.y+.02,top.z),L(s*.14,1.1,-.45),L(s*.24,1.11,-.4),L(s*.38,1.08,-.33)],.012)));
 add(steer,paint,(()=>{const q=new THREE.CylinderGeometry(R+.045,R+.045,.13,20,1,true,-PI*.42,PI*.74).rotateZ(PI/2);q.translate(...L(0,FRONT.y,FRONT.z));return q;})()).material=paint;
 add(steer,Q.black,new THREE.SphereGeometry(.105,18,10,0,2*PI,0,PI/2).rotateX(PI/2).translate(...L(0,.93,-.62)));add(steer,Q.lamp,new THREE.CircleGeometry(.092,20).rotateY(PI).translate(...L(0,.93,-.632)));add(steer,Q.steel,new THREE.TorusGeometry(.1,.012,8,24).translate(...L(0,.93,-.625)));
 add(steer,Q.rubber,...[-1,1].map(s=>bar(L(s*.27,1.105,-.385),L(s*.4,1.073,-.32),.02,.02,10)));
 const gloves=add(steer,Q.glove,...[-1,1].flatMap(s=>[ball(...L(s*.34,1.098,-.352),.058,.036,.046),...[0,1,2,3].map(i=>limb(L(s*(.305+i*.022),1.115-i*.006,-.385+i*.01),L(s*(.305+i*.022),1.07-i*.006,-.405+i*.01),.0125,6)),limb(L(s*.295,1.09,-.36),L(s*.27,1.075,-.375),.014,6)]));
 // forearms for the rider's own view
 const arms=add(steer,Q.jacket,...[-1,1].map(s=>limb(L(s*.35,1.1,-.31),L(s*.42,.98,-.02),.05,10)));arms.visible=false;
 const clocks=new THREE.Group();clocks.position.set(...L(0,1.135,-.55));clocks.rotation.x=-.75;steer.add(clocks);add(clocks,Q.black,new THREE.BoxGeometry(.215,.125,.022).translate(0,0,-.013));const face=new THREE.Mesh(new THREE.PlaneGeometry(.2,.11),dash?new THREE.MeshBasicMaterial({map:dash,toneMapped:false}):Q.visor);clocks.add(face);
 const mirrors=[-1,1].map(s=>{const m=new THREE.Group();m.position.set(...L(s*.36,1.27,-.42));steer.add(m);const e=(w,h)=>{const q=new THREE.Shape(),r=h*.48;q.moveTo(-w+r,-h);q.lineTo(w-r,-h);q.quadraticCurveTo(w,-h,w,-h+r);q.lineTo(w,h-r);q.quadraticCurveTo(w,h,w-r,h);q.lineTo(-w+r,h);q.quadraticCurveTo(-w,h,-w,h-r);q.lineTo(-w,-h+r);q.quadraticCurveTo(-w,-h,-w+r,-h);return q;};
  const back=new THREE.ExtrudeGeometry(e(.092,.058),{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.012,bevelSegments:2}).translate(0,0,-.034);add(m,Q.black,back,bar([-s*.02,-.05,-.03],[-s*.06,-.17,.04],.008,.008,6));
  const glass=new THREE.ShapeGeometry(e(.086,.052),6),P=glass.attributes.position,U=glass.attributes.uv;
  // the picture is taken looking back; a mirror swaps left and right, and each one shows its own side
  for(let i=0;i<P.count;i++){const a=(P.getX(i)/.086+1)/2,b=(P.getY(i)/.052+1)/2;U.setXY(i,1-(s<0?a*.5:.5+a*.5),b);}
  const q=new THREE.Mesh(glass,Q.mirror);m.add(q);return{m,q,s};});
 // ---------- the rider
 const rider=new THREE.Group();g.add(rider);
 add(rider,Q.jacket,loft([[-.3,.05,.03,0],[-.26,.15,.09,0],[-.1,.2,.115,0],[.08,.185,.12,0],[.26,.15,.11,0],[.33,.11,.08,0]],14).rotateX(PI/2-.42).translate(0,1.15,.17),...[-1,1].flatMap(s=>[ball(s*.2,1.38,.045,.075,.07,.075),limb([s*.215,1.37,.04],[s*.38,1.17,-.06],.052),limb([s*.38,1.17,-.06],[s*.345,1.1,-.29],.043)]),bar([0,1.4,.03],[0,1.5,-.02],.06));
 add(rider,Q.jeans,ball(0,.95,.29,.165,.11,.15),...[-1,1].flatMap(s=>[limb([s*.1,.93,.25],[s*.21,.8,-.13],.078),limb([s*.21,.79,-.13],[s*.185,.42,.1],.057)]));
 add(rider,Q.rubber,...[-1,1].map(s=>ball(s*.185,.345,.08,.048,.05,.135)));
 const helmet=add(rider,paint,ball(0,1.605,-.045,.128,.14,.152,20),ball(0,1.535,-.12,.085,.06,.085,14));add(rider,Q.visor,new THREE.SphereGeometry(1,18,8,PI*1.14,PI*.72,PI*.36,PI*.24).scale(.134,.146,.158).translate(0,1.605,-.047));
 const q=new THREE.Quaternion(),lay=new THREE.Quaternion();
 return{g,steer,rider,arms,gloves,mirrors,clocks,stand,
  pose(st,spin,on){steer.quaternion.setFromAxisAngle(ax,st);rear.rotation.x=fr.rotation.x=-spin;rider.visible=gloves.visible=on;stand.visible=!on;}};}

// the player's own bike, with a picture of the road behind and a little screen between the bars
export function createMoto({paint,renderer,scene,touch,hide}){
 const rt=new THREE.WebGLRenderTarget(touch?288:480,touch?96:160,{type:THREE.HalfFloatType,samples:touch?0:2}),eye=new THREE.PerspectiveCamera(25,3,.6,touch?170:320),seen=new THREE.MeshBasicMaterial({map:rt.texture,fog:false,color:new THREE.Color(.92,.95,1)});
 const c=document.createElement('canvas');c.width=256;c.height=140;const x=c.getContext('2d'),dash=new THREE.CanvasTexture(c);dash.colorSpace=THREE.SRGBColorSpace;dash.generateMipmaps=false;dash.minFilter=THREE.LinearFilter;
 const B=buildMoto(paint,rt.texture,dash),sky=B.mirrors[0].q.material;let own=false,n=0,dt_=0,shown='',L=0;
 function screen(v,night){const k=round(v*3.6),s=k+'|'+(night>.5);if(s==shown)return;shown=s;x.fillStyle='#0a0d14';x.fillRect(0,0,256,140);x.fillStyle='#fff6ee';x.textAlign='center';x.font='700 92px "Barlow Condensed",sans-serif';x.fillText(k,128,86);x.font='600 24px "Barlow Condensed",sans-serif';x.fillStyle='#ffb45e';x.fillText('km/h',128,112);const N=22,f=min(1,k/250);for(let i=0;i<N;i++){x.fillStyle=i/N<f?(i>17?'#ff3d81':'#46e6ff'):'#26303c';x.fillRect(10+i*10.8,122,8,10);}dash.needsUpdate=true;}
 return{...B,L:()=>L,
  // from the rider's eyes: body and helmet away, mirrors on
  view(on){if(on==own)return;own=on;B.rider.children.forEach(m=>{m.visible=!on;});B.arms.visible=on;for(const m of B.mirrors)m.q.material=on?seen:sky;n=0;},
  update(dt,S,on,night){L+=((on?lean(S.vf||0,S.yaw||0):.13)-L)*(1-exp(-(on?6.5:5)*dt));B.pose((S.steer||0)*.42/(1+abs(S.vf||0)*.06),S.spin||0,on);if(own)screen(abs(S.vf||0),night);return L;},
  // where the eyes are. In an upright picture they sit further back and the mirrors closer together, so that both stay in view
  eyes(cam,S,calm){const a=cam.aspect,tall=a<.9,ez=tall?.62:.2,ey=tall?1.46:1.42,sh=Math.sin(S.h),ch=cos(S.h),l=L,px=-sin(l)*ey,py=cos(l)*ey;cam.position.set(S.x+ch*px+sh*ez,S.y+py,S.z-sh*px+ch*ez);const D=ez+.42,w=D*tan(cam.fov*PI/360)*a;for(const m of B.mirrors)m.m.position.x=m.s*max(.2,min(.4,w-.105));return calm?0:l*.55;},
  // one picture in two is enough for a mirror
  look(S){if(!own||n++%2)return;const sh=sin(S.h),ch=cos(S.h);eye.position.set(S.x+sh*.5,S.y+1.35,S.z+ch*.5);eye.up.set(0,1,0);eye.lookAt(S.x+sh*20,S.y+.75+(S.tilt||0)*-20,S.z+ch*20);eye.updateMatrixWorld();const H=hide(),was=H.map(o=>o.visible),au=renderer.shadowMap.autoUpdate;H.forEach(o=>{o.visible=false;});renderer.shadowMap.autoUpdate=false;const t=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,eye);renderer.setRenderTarget(t);renderer.shadowMap.autoUpdate=au;H.forEach((o,i)=>{o.visible=was[i];});},
  get own(){return own;}};}
