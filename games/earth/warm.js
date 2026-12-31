// Getting the city ready for the graphics card before it is seen. A material that is drawn for the first time has to be
// translated for the card, and its shapes and pictures have to be handed over; for a whole city at once that takes long
// enough to stop the picture. So while the dive goes on, a few things at a time are translated in the background and drawn
// once into a tiny picture that nobody sees. Until then they stay out of the real one.
import * as THREE from 'three';
const BIT=31;
export function createWarm({renderer,scene,cam,comp,touch,also}){
 let known=new WeakSet(),queue=[],held=new Set(),drawn=0;const eye=new THREE.PerspectiveCamera(),rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,samples:touch?2:4,depthTexture:new THREE.DepthTexture(16,16,THREE.UnsignedIntType)});
 const target=comp.renderTarget1,draws=o=>o.isMesh||o.isPoints||o.isLine||o.isSprite,mats=o=>Array.isArray(o.material)?o.material:[o.material];
 // just these objects, in the light of the whole scene
 const some=L=>({traverse(f){L.forEach(f);},traverseVisible(){}});
 const compile=L=>{const t=renderer.getRenderTarget();renderer.setRenderTarget(target);renderer.compile(some(L),cam,scene);renderer.setRenderTarget(t);};
 const ready=o=>mats(o).every(m=>{const p=renderer.properties.get(m).currentProgram;return!p||p.isReady();});
 const seen=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 function draw(L){const was=L.map(o=>[o,o.layers.mask,o.frustumCulled]),lit=[];scene.traverseVisible(o=>{if(o.isLight&&!o.layers.isEnabled(BIT)){o.layers.enable(BIT);lit.push(o);}});
  for(const o of L){o.layers.enable(BIT);o.frustumCulled=false;}eye.copy(cam,false);eye.layers.set(BIT);eye.updateMatrixWorld(true);
  const t=renderer.getRenderTarget(),a=renderer.autoClear;renderer.autoClear=true;renderer.setRenderTarget(rt);renderer.render(scene,eye);
  // the graphics card prepares every material once more for a picture of another make, here that of the street mirrored in the car
  const m2=also?.();if(m2){const s=renderer.shadowMap.autoUpdate,U=m2.U,k=U.uStreet.value;U.tStreet.value=null;U.uStreet.value=0;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(m2.rt,5);renderer.render(scene,eye);renderer.shadowMap.autoUpdate=s;U.tStreet.value=m2.rt.texture;U.uStreet.value=k;}renderer.setRenderTarget(t);renderer.autoClear=a;
  for(const[o,m,f]of was){o.layers.mask=m;o.frustumCulled=f;}for(const o of lit)o.layers.disable(BIT);drawn+=L.length;}
 return{
  // begin again: everything is looked at once more (what is translated already costs next to nothing)
  again(){known=new WeakSet();queue=[];held.clear();},
  // a few milliseconds of work; hide = keep what is not ready out of the picture
  step(ms,hide){const t0=performance.now();scene.traverse(o=>{if(!draws(o)||!o.material||known.has(o))return;known.add(o);queue.push({o,c:false,t:t0});if(hide)held.add(o);});
   while(queue.length&&performance.now()-t0<ms){const L=queue.filter(q=>!q.c).slice(0,6);if(!L.length)break;compile(L.map(q=>q.o));for(const q of L)q.c=true;}
   while(queue.length&&performance.now()-t0<ms){const L=[];queue=queue.filter(q=>{if(L.length>=5||!q.c)return true;if(!q.o.parent)return held.delete(q.o),false;if(!ready(q.o)&&t0-q.t<6000)return true;L.push(q.o);return false;});if(!L.length)break;const S=L.filter(seen);if(S.length)draw(S);for(const o of L)held.delete(o);}
   return queue.length;},
  // called right before the real picture is drawn
  hide(){const L=[];for(const o of held){L.push([o,o.layers.mask]);o.layers.mask=0;}return()=>{for(const[o,m]of L)o.layers.mask=m;};},
  end(){held.clear();queue=[];},
  get left(){return queue.length;},get drawn(){return drawn;}};}
