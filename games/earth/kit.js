// Vehicles made of real parts instead of pictures: every corner carries its colour, shade, polish, metal and paint (made with tools/cars/kit.py).
import * as THREE from 'three';
import {carLights} from './looks.js?v=41';
// red, green, blue and shade in aC; roughness, metal, paint and kind in aX. Kind: .15 leather, .3 cloth, .45 rubber, .8 red lamp, 1 white lamp
export function kitMaterial(paint){const m=new THREE.MeshStandardMaterial({envMapIntensity:1.35});m.name='kit';
 m.onBeforeCompile=s=>{s.uniforms.uL=carLights;s.uniforms.uP={value:paint.color};
  s.vertexShader='attribute vec4 aC,aX;varying vec4 vC,vX;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vX=aX;vO=position;');
  s.fragmentShader=`uniform vec3 uP;uniform float uL;varying vec4 vC,vX;varying vec3 vO;
float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader
   .replace('#include <map_fragment>',`float kd=vX.w,grain=0.,near_=1.-smoothstep(.0011,.0032,length(fwidth(vO)));if(kd>.08&&kd<.6&&near_>0.){grain=kd<.22?kn(vO*330.)*.7+kn(vO*130.)*.5:kd<.38?kn(vO*vec3(900.,420.,900.)):kn(vO*240.);grain=(grain-.5)*near_;}
diffuseColor.rgb=mix(vC.rgb*vC.rgb*(1.+grain*(kd>.22&&kd<.38?.9:.25)),min(uP,vec3(.7)),vX.z)*mix(.25,1.,vC.a);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vX.x+grain*.12,.04,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vX.y;')
   // the grain of leather and cloth, seen from close by
   .replace('#include <normal_fragment_maps>','{vec3 gx=dFdx(vViewPosition),gy=dFdy(vViewPosition),r1=cross(gy,normal),r2=cross(normal,gx);float D=dot(gx,r1),b=grain*(kd<.22?.0011:.0007);vec3 g=sign(D)*(dFdx(b)*r1+dFdy(b)*r2);if(near_>0.&&kd>.08&&kd<.6&&abs(D)>1e-12)normal=normalize(abs(D)*normal+clamp(g,-abs(D)*.6,abs(D)*.6));}')
   .replace('#include <emissivemap_fragment>','if(kd>.6)totalEmissiveRadiance+=vC.rgb*vC.rgb*uL*(kd<.9?5.:2.6);')
   .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(.12,1.,vC.a);');};
 m.customProgramCacheKey=()=>'kit'+(m.userData.mirror?'m':'');return m;}
// the shapes of one vehicle, by name
const got={};export const loadKit=(name,small)=>got[name]??=fetch(`cars/${name}${small?'-s':''}.bin`).then(r=>{if(!r.ok)throw Error('kit');return r.arrayBuffer();}).then(b=>{
 const l=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),O=l+4,A=(C,[o,k])=>new C(b,O+o,k),G={};
 for(const k in H){if(k=='meta')continue;const q=H[k],g=G[k]=new THREE.BufferGeometry(),p=A(Uint16Array,q.p),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=q.lo[i%3]+p[i]/65535*q.d[i%3];
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(A(Int8Array,q.n).slice(),4,true));g.setAttribute('aC',new THREE.BufferAttribute(A(Uint8Array,q.c).slice(),4,true));g.setAttribute('aX',new THREE.BufferAttribute(A(Uint8Array,q.x).slice(),4,true));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t).slice(),1));g.computeBoundingSphere();}
 return G;}).catch(e=>{delete got[name];throw e;});
