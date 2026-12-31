// Vehicles made of real parts instead of pictures: every corner carries its colour, shade, polish, metal and paint (made with tools/cars/kit.py).
import * as THREE from 'three';
import {carLights} from './looks.js?v=51';
// where the sun gets into a closed cabin: from the point p towards the sun, does one leave through a window or through roof and doors?
// uCa: half width, roof, front and back edge of the roof; uCb: height of the belt, foot of the windscreen, end of the last window, door post
const LAPTOP=!matchMedia('(pointer:coarse)').matches;
export const lacquer=(mask,shade)=>LAPTOP?`
#ifdef ENVMAP_TYPE_CUBE_UV
 // lacquer: a deep colour, and the houses along the street mirrored in it as a dark band below the sky
 if(${mask}>.5){vec3 rW=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float az=atan(rW.z,rW.x)*5.,i0=floor(az),f0=fract(az),el=rW.y/max(.08,length(rW.xz)),h0=.30+.34*fract(sin(i0*91.7)*437.5),h1=.30+.34*fract(sin((i0+1.)*91.7)*437.5),hS=mix(h0,h1,smoothstep(.9,1.,f0)),w=max(fwidth(el),.02);
  float hid=smoothstep(hS+w,hS-w,el),wn=.5+.5*smoothstep(.2,.35,abs(fract(el*9.)-.5));vec3 wall=mix(vec3(.30,.27,.24),vec3(.16,.16,.17),fract(i0*.618))*wn;wall=mix(wall,vec3(.16,.155,.15),smoothstep(.02,-.1,el));
  vec3 seen=mix(vec3(1.),wall,hid),vd=normalize(vViewPosition);reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(3.));float fr=.05+.95*pow(1.-clamp(dot(vd,normal),0.,1.),5.);reflectedLight.indirectSpecular*=seen;reflectedLight.indirectSpecular+=getIBLRadiance(vd,normal,.05)*seen*fr*${shade};reflectedLight.directDiffuse*=.5;reflectedLight.indirectDiffuse*=.5;}
#endif`:'';
export const cabinU={uCi:{value:new THREE.Matrix4()},uCs:{value:new THREE.Vector3(0,1,0)},uCa:{value:new THREE.Vector4(1,1,0,1)},uCb:{value:new THREE.Vector4()}};
const SUNNY=`uniform vec3 uCs;uniform vec4 uCa,uCb;varying vec3 vIn;
float sunny(vec3 p){vec3 d=uCs;float tr=d.y>.001?(uCa.y-p.y)/d.y:1e4,ts=abs(d.x)>.001?(sign(d.x)*uCa.x-p.x)/d.x:1e4,tf=d.z<-.001?(uCb.y-p.z)/d.z:1e4;if(tr<0.)tr=1e4;if(ts<0.)ts=1e4;if(tf<0.)tf=1e4;
 if(tf<min(ts,tr))return smoothstep(-.012,.012,p.y+d.y*tf-uCb.x);
 if(ts<tr){vec3 s=p+d*ts;return smoothstep(-.012,.012,s.y-uCb.x)*smoothstep(.012,-.012,s.z-uCb.z)*smoothstep(.035,.055,abs(s.z-uCb.w));}
 float z=p.z+d.z*tr;return max(smoothstep(.02,-.02,z-uCa.z),smoothstep(-.02,.02,z-uCa.w));}
`;
// red, green, blue and shade in aC; roughness, metal, paint and kind in aX. Kind: .15 leather, .3 cloth, .45 rubber, .7 lit dial, .8 red lamp, 1 white lamp
export function kitMaterial(paint,cabin){const m=new THREE.MeshStandardMaterial({envMapIntensity:1.35});m.name='kit';
 m.onBeforeCompile=s=>{s.uniforms.uL=carLights;s.uniforms.uP={value:paint.color};
  s.vertexShader='attribute vec4 aC,aX;varying vec4 vC,vX;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vX=aX;vO=position;');
  if(cabin){Object.assign(s.uniforms,cabinU);s.vertexShader='uniform mat4 uCi;varying vec3 vIn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIn=(uCi*modelMatrix*vec4(position,1.)).xyz;');}
  s.fragmentShader=(cabin?SUNNY:'')+`uniform vec3 uP;uniform float uL;varying vec4 vC,vX;varying vec3 vO;
float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader
   .replace('#include <map_fragment>',`float kd=vX.w,grain=0.,near_=1.-smoothstep(.0011,.0032,length(fwidth(vO)));if(kd>.08&&kd<.6&&near_>0.){grain=kd<.22?kn(vO*330.)*.7+kn(vO*130.)*.5:kd<.38?kn(vO*vec3(900.,420.,900.)):kn(vO*240.);grain=(grain-.5)*near_${cabin?'*(kd<.22?.7:.3)':''};}
diffuseColor.rgb=mix(vC.rgb*vC.rgb*(1.+grain*(kd>.22&&kd<.38?.9:.25)),min(uP,vec3(.7)),vX.z)*mix(.25,1.,vC.a);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vX.x+grain*.12,.04,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vX.y;')
   // the grain of leather and cloth, seen from close by
   .replace('#include <normal_fragment_maps>','{vec3 gx=dFdx(vViewPosition),gy=dFdy(vViewPosition),r1=cross(gy,normal),r2=cross(normal,gx);float D=dot(gx,r1),b=grain*(kd<.22?.0011:.0007);vec3 g=sign(D)*(dFdx(b)*r1+dFdy(b)*r2);if(near_>0.&&kd>.08&&kd<.6&&abs(D)>1e-12)normal=normalize(abs(D)*normal+clamp(g,-abs(D)*.6,abs(D)*.6));}')
   .replace('#include <emissivemap_fragment>','if(kd>.6)totalEmissiveRadiance+=vC.rgb*vC.rgb*uL*(kd<.75?max(.16,(uL-.72)*1.1)/uL:kd<.9?5.:2.6);')
   .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(.12,1.,vC.a);'+(cabin?'':lacquer('vX.z','vC.a')));
  // after dark the dials give the cabin a little light
  if(cabin)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n{float su=sunny(vIn);reflectedLight.directDiffuse*=su;reflectedLight.directSpecular*=su;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.55)*max(0.,uL-.72)*.12;}');};
 m.customProgramCacheKey=()=>'kit'+(LAPTOP?'l':'')+(cabin?'c':'')+(m.userData.mirror?'m':'');return m;}
// the shapes of one vehicle, by name
const got={};export const loadKit=(name,small)=>got[name]??=fetch(`cars/${name}${small?'-s':''}.bin`).then(r=>{if(!r.ok)throw Error('kit');return r.arrayBuffer();}).then(b=>{
 const l=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),O=l+4,A=(C,[o,k])=>new C(b,O+o,k),G={meta:H.meta};
 for(const k in H){if(k=='meta')continue;const q=H[k],g=G[k]=new THREE.BufferGeometry(),p=A(Uint16Array,q.p),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=q.lo[i%3]+p[i]/65535*q.d[i%3];
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(A(Int8Array,q.n).slice(),4,true));g.setAttribute('aC',new THREE.BufferAttribute(A(Uint8Array,q.c).slice(),4,true));g.setAttribute('aX',new THREE.BufferAttribute(A(Uint8Array,q.x).slice(),4,true));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t).slice(),1));g.computeBoundingSphere();}
 return G;}).catch(e=>{delete got[name];throw e;});
