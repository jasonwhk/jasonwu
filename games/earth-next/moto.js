// The motorcycle: a small roadster with a rider, a cockpit for the rider's view and mirrors that show what is behind.
// Nose towards -z, wheels on y=0. The parts lie in cars/moto.bin (moto-s.bin for phones), made by tools/cars/bike.py.
import * as THREE from 'three';
const {PI,sin,cos,abs,min,max,tan,round,exp}=Math,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const FRONT=V(0,.32,-.8),REAR=V(0,.32,.66),NECK=V(0,1,-.46);
// how far a bike lies over at this speed in this bend; it never lies down
export const lean=(v,yaw)=>.86*Math.tanh(v*yaw/17);
// pic is the picture behind the bike; without it (other players' bikes) the mirrors show the sky
let still=null;const mats=()=>still??={black:new THREE.MeshStandardMaterial({color:'#16151a',roughness:.4,metalness:.3}),dial:new THREE.MeshStandardMaterial({color:'#0b0d14',metalness:.8,roughness:.08}),mirror:new THREE.MeshStandardMaterial({color:'#aab4c4',metalness:1,roughness:.05,envMapIntensity:1.4})};
export function buildMoto(K,mat,pic=null,dash=null){const Q=mats(),g=new THREE.Group(),part=(k,to)=>{const m=new THREE.Mesh(K[k],mat);m.name=k;m.castShadow=true;to.add(m);return m;};
 part('frame',g);const stand=part('stand',g),rear=part('rear',g);rear.position.copy(REAR);
 // ---------- fork, bars, lamp, clocks and mirrors turn around the neck
 const steer=new THREE.Group(),ax=FRONT.clone().sub(NECK).normalize().negate(),L=(x,y,z)=>[x-NECK.x,y-NECK.y,z-NECK.z];steer.position.copy(NECK);g.add(steer);part('steer',steer);
 const fr=part('front',steer);fr.position.copy(FRONT).sub(NECK);const gloves=part('gloves',steer),arms=part('arms',steer);arms.visible=false;
 const clocks=new THREE.Group();clocks.position.set(...L(0,1.135,-.55));clocks.rotation.x=-.75;steer.add(clocks);const face=new THREE.Mesh(new THREE.PlaneGeometry(.2,.11).translate(0,0,.004),dash?new THREE.MeshBasicMaterial({map:dash,toneMapped:false}):Q.dial);clocks.add(face);
 const mirrors=[-1,1].map(s=>{const m=new THREE.Group();m.position.set(...L(s*.36,1.27,-.42));steer.add(m);const e=(w,h)=>{const q=new THREE.Shape(),r=h*.48;q.moveTo(-w+r,-h);q.lineTo(w-r,-h);q.quadraticCurveTo(w,-h,w,-h+r);q.lineTo(w,h-r);q.quadraticCurveTo(w,h,w-r,h);q.lineTo(-w+r,h);q.quadraticCurveTo(-w,h,-w,h-r);q.lineTo(-w,-h+r);q.quadraticCurveTo(-w,-h,-w+r,-h);return q;};
  for(const G of[new THREE.ExtrudeGeometry(e(.092,.058),{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.012,bevelSegments:3}).translate(0,0,-.034),new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,-.02,-.035),V(-s*.03,-.07,-.03),V(-s*.055,-.17,.045)]),12,.0065,8)]){const q=new THREE.Mesh(G,Q.black);q.castShadow=true;m.add(q);}
  const glass=new THREE.ShapeGeometry(e(.086,.052),6),P=glass.attributes.position,U=glass.attributes.uv;
  // the picture is taken looking back; a mirror swaps left and right, and each one shows its own side
  for(let i=0;i<P.count;i++){const a=(P.getX(i)/.086+1)/2,b=(P.getY(i)/.052+1)/2;U.setXY(i,1-(s<0?a*.5:.5+a*.5),b);}
  const q=new THREE.Mesh(glass,Q.mirror);m.add(q);return{m,q,s};});
 const rider=new THREE.Group();g.add(rider);part('rider',rider);
 return{g,steer,rider,arms,gloves,mirrors,clocks,stand,
  pose(st,spin,on){steer.quaternion.setFromAxisAngle(ax,st);rear.rotation.x=fr.rotation.x=-spin;rider.visible=gloves.visible=on;stand.visible=!on;}};}

// the player's own bike, with a picture of the road behind and a little screen between the bars
export function createMoto({kit,mat,renderer,scene,touch,hide}){
 const rt=new THREE.WebGLRenderTarget(touch?288:480,touch?96:160,{type:THREE.HalfFloatType,samples:touch?0:2}),eye=new THREE.PerspectiveCamera(25,3,.6,touch?170:320),seen=new THREE.MeshBasicMaterial({map:rt.texture,fog:false,color:new THREE.Color(.92,.95,1)});
 const c=document.createElement('canvas');c.width=256;c.height=140;const x=c.getContext('2d'),dash=new THREE.CanvasTexture(c);dash.colorSpace=THREE.SRGBColorSpace;dash.generateMipmaps=false;dash.minFilter=THREE.LinearFilter;
 const B=buildMoto(kit,mat,rt.texture,dash),sky=B.mirrors[0].q.material;let own=false,n=0,dt_=0,shown='',L=0;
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
