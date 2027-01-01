// The cabins of the cars, for the driver's view: a steering wheel that turns, needles that move, wipers when it rains, sunshine that
// falls in through the windows. The shapes lie in cars/<body>-in.bin (-s for phones), made by tools/cars/cabin.py to fit the bodies.
import * as THREE from 'three';
import {loadKit,cabinU} from './kit.js?v=63';
const {PI,abs,min,max,cos,exp}=Math,GEARS=[0,11,20,31,44,80];
export function createCabin({small,mat,sun}){
 // drawn first, so that the street behind dashboard and roof costs nothing
 const built={},wait={},d=new THREE.Vector3(),q=new THREE.Matrix4();let cur=null,rev=.2,sweep=0;
 function build(K){const g=new THREE.Group(),M=K.meta,part=(k,to,p)=>{const m=new THREE.Mesh(K[k],mat());m.renderOrder=-20;if(p)m.position.fromArray(p);to.add(m);return m;},V=a=>new THREE.Vector3(...a);
  part('cabin',g);const steer=part('steer',g,M.steer.p),needles=M.dials.map(p=>part('needle',g,p)),wipers=M.wipe.p.map(p=>part('wiper',g,p));g.name='cabin';
  return{g,M,steer,needles,wipers,ax:V(M.steer.a),n:V(M.n),wn:V(M.wipe.n),free(){for(const k in K)K[k].dispose?.();}};}
 return{
  // the cabin of this body, or null while it is still on its way
  get(kind){if(built[kind])return built[kind];wait[kind]??=loadKit(kind+'-in',small).then(K=>{built[kind]=build(K);}).catch(()=>{setTimeout(()=>delete wait[kind],4000);});return null;},
  // sits in the car (long: how much longer than its body this car is) or leaves it, and the graphics memory with it
  put(c,shell,long=1){if(cur==c)return;if(cur){cur.g.removeFromParent();cur.free();}cur=c;if(c){c.g.scale.z=long;shell.add(c.g);const U=cabinU,[w,h,a,b]=c.M.sun[0];U.uCa.value.set(w,h,a,b);U.uCb.value.fromArray(c.M.sun[1]);}},
  get on(){return!!cur;},
  update(dt,S,rain){if(!cur)return;const v=abs(S.vf||0),k=1-exp(-9*dt);
   cur.steer.quaternion.setFromAxisAngle(cur.ax,(S.steer||0)*1.6/(1+v*.03));
   const i=max(0,GEARS.findIndex(q=>v<q)-1),r=min(1,(v-GEARS[i])/(GEARS[i+1]-GEARS[i]));rev+=((v<.4?.11:.24+r*(i?.5:.62))-rev)*k;
   const at=[min(1.02,v*3.6/cur.M.kmh),rev];cur.needles.forEach((m,j)=>m.quaternion.setFromAxisAngle(cur.n,2.25-4.5*at[j]));
   // a sweep that has begun is finished, then the blades lie down again
   if(rain>.06||sweep>0){sweep+=dt/(rain>.7?.95:rain>.3?1.35:2.1);if(sweep>=1)sweep=rain>.06?sweep%1:0;}const a=(1-cos(sweep*2*PI))*.86;for(const m of cur.wipers)m.quaternion.setFromAxisAngle(cur.wn,-a);
   cur.g.updateWorldMatrix(true,false);cabinU.uCi.value.copy(q.copy(cur.g.matrixWorld).invert());cabinU.uCs.value.copy(sun(d)).transformDirection(q);}};}
