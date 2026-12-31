// Scanned surfaces (Poly Haven, CC0): asphalt, paving, grass, roof tiles, brick, plaster. Each starts as a painting or plain grey
// and turns into the scan once the picture is here, so a missing picture costs nothing but the look.
import * as THREE from 'three';
const DIR=new URL('../any-city/scans/',import.meta.url).href,have=new Map();
// computers get finer pictures of what one stands next to; phones keep the small ones
const HI=matchMedia('(pointer:coarse)').matches?[]:['asphalt','paving','paving-n','cobble','cobble-n','roof','roof-n'],shots={n:0,of:0};export{shots};
function fetchInto(t,name){shots.of++;new THREE.ImageLoader().load(DIR+(HI.includes(name)?'hi/':'')+name+'.jpg?v=55',im=>{const c=t.image;t.dispose();t.image=im;t.needsUpdate=true;shots.n++;if(c?.getContext)c.width=c.height=0;},undefined,()=>{});return t;}
const grey=(r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,4,4);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
// swap a painted texture for its scan
export const scanned=(name,t)=>fetchInto(t,name);
// relief, and close-up pictures in which mid grey means "leave the wall as it is"; shared by everything that uses them
export const relief=name=>{let t=have.get(name);if(!t)have.set(name,t=fetchInto(grey(128,128,255),name));return t;};
export const close=name=>{let t=have.get(name);if(!t)have.set(name,t=fetchInto(grey(128,128,128),name));return t;};
// what the years do to a wall: large faded patches, dark streaks where the rain runs down, a little green low down; every house has aged differently
export const AGE=`float vN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.55);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
vec3 aged(vec3 c,vec2 uv,float k,vec3 cl){if(k<.02)return c;float id=fract(dot(floor(cl*170.+.5)/170.,vec3(13.7,37.1,71.3)))*50.,old=.35+.65*fract(id*7.7);vec2 m=uv*12.6+id;float big=vN(m*.33)*.6+vN(m*1.1)*.4,run=smoothstep(.5,.95,vN(vec2(m.x*2.7,m.y*.13)))*smoothstep(.2,.7,vN(vec2(m.x*9.,m.y*.4)));
 c*=1.+(big-.5)*.42*old*k;c=mix(c,c*vec3(.56,.55,.52),run*.75*old*k);return mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.04,1.,.93),.22*old*k*big);}`;
// lay brick or plaster over a painted façade, only where the painter left bare wall (blue in the roughness picture) and not on
// slivers of wall, whose picture is stretched (picture area per square metre far below the usual 1/200)
export function overWall(m,kind){const brick=kind=='brick',o=m.onBeforeCompile,D=close(kind),N=brick&&relief('brick-n');m.userData.det=kind;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);s.uniforms.tD={value:D};if(brick)s.uniforms.tDN={value:N};
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D tD;${brick?'uniform sampler2D tDN;':''}float bare;${AGE}`)
  .replace('#include <roughnessmap_fragment>',`bare=smoothstep(.4,.9,texture2D(roughnessMap,vRoughnessMapUv).b);{vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);bare*=smoothstep(.0012,.003,abs(ux.x*uy.y-ux.y*uy.x)/max(1e-12,length(cross(dFdx(vViewPosition),dFdy(vViewPosition)))));}/*pc*/diffuseColor.rgb*=mix(vec3(1.),pow(texture2D(tD,vMapUv*${brick?'4.':'6.'}).rgb*2.,vec3(2.2)),bare);diffuseColor.rgb=aged(diffuseColor.rgb,vMapUv,bare,vColor.rgb);
#include <roughnessmap_fragment>`);
 if(brick)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy=mapN.xy*normalScale+(texture2D(tDN,vMapUv*4.).xy*2.-1.)*bare;'));};return m;}
