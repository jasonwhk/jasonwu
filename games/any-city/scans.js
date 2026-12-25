// Scanned surfaces (Poly Haven, CC0): asphalt, paving, grass, roof tiles, brick, plaster. Each starts as a painting or plain grey
// and turns into the scan once the picture is here, so a missing picture costs nothing but the look.
import * as THREE from 'three';
const DIR=new URL('../any-city/scans/',import.meta.url).href,have=new Map();
const shots={n:0,of:0};export{shots};
// phones get all but the asphalt and the bricks at half size, a quarter of the memory
const LITE=matchMedia('(pointer:coarse)').matches,half=im=>{const c=document.createElement('canvas');c.width=im.width/2;c.height=im.height/2;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);return c;};
function fetchInto(t,name){shots.of++;new THREE.ImageLoader().load(DIR+name+'.jpg?v=23',im=>{const c=t.image;t.dispose();t.image=LITE&&!/^(asphalt|brick)$/.test(name)?half(im):im;t.onUpdate=()=>{t.onUpdate=null;if(t.image?.getContext)t.image.width=t.image.height=0;};t.needsUpdate=true;shots.n++;if(c?.getContext)c.width=c.height=0;},undefined,()=>{});return t;}
const grey=(r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,4,4);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
// swap a painted texture for its scan
export const scanned=(name,t)=>fetchInto(t,name);
// relief, and close-up pictures in which mid grey means "leave the wall as it is"; shared by everything that uses them
export const relief=name=>{let t=have.get(name);if(!t)have.set(name,t=fetchInto(grey(128,128,255),name));return t;};
const close=name=>{let t=have.get(name);if(!t)have.set(name,t=fetchInto(grey(128,128,128),name));return t;};
// lay brick or plaster over a painted façade, only where the painter left bare wall (blue in the roughness picture) and not on
// slivers of wall, whose picture is stretched (picture area per square metre far below the usual 1/200)
export function overWall(m,kind){const brick=kind=='brick',o=m.onBeforeCompile,D=close(kind),N=brick&&relief('brick-n');m.userData.det=kind;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);s.uniforms.tD={value:D};if(brick)s.uniforms.tDN={value:N};
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D tD;${brick?'uniform sampler2D tDN;':''}float bare;`)
  .replace('#include <roughnessmap_fragment>',`bare=smoothstep(.4,.9,texture2D(roughnessMap,vRoughnessMapUv).b);{vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);bare*=smoothstep(.0012,.003,abs(ux.x*uy.y-ux.y*uy.x)/max(1e-12,length(cross(dFdx(vViewPosition),dFdy(vViewPosition)))));}diffuseColor.rgb*=mix(vec3(1.),pow(texture2D(tD,vMapUv*${brick?'4.':'6.'}).rgb*2.,vec3(2.2)),bare);
#include <roughnessmap_fragment>`);
 if(brick)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy=mapN.xy*normalScale+(texture2D(tDN,vMapUv*4.).xy*2.-1.)*bare;'));};return m;}
