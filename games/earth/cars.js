// The cars of the street: four bodies and a wheel on one set of pictures (made with tools/cars, see README).
// cars-c: colours, cars-n: dents (red, green) and shade (blue), cars-x: where the paint goes, roughness, lamps.
import * as THREE from 'three';
import {snowy} from './sky.js?v=59';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kitMaterial,loadKit,lacquer} from './kit.js?v=59';
import {carLights} from './looks.js?v=59';
import {LIVERY} from './extras.js?v=59';
const PI=Math.PI;
export const RIM={hatch:.345,sedan:.345,suv:.365,van:.345,coupe:.345},TRACK={coupe:.87,hatch:.83,sedan:.83,suv:.85,van:.88};
// look: 0 many cars that drive, 1 many that are parked, 2 one car in the paint of the garage
// livery: stripes on the paint (extras.js)
function material(T,look,paint,livery){const stripe=LIVERY[livery];const m=new THREE.MeshStandardMaterial({map:T.c,normalMap:T.n,envMapIntensity:1.35});m.name='street';
 m.onBeforeCompile=s=>{s.uniforms.uX={value:T.x};s.uniforms.uL=look==1?{value:.05}:carLights;if(look==2)s.uniforms.uP={value:paint.color};
  if(look<2)s.vertexShader='attribute vec3 aPaint;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=aPaint;');
  if(stripe)s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
  s.fragmentShader=(look==2?'uniform vec3 uP;\n'+(stripe?'varying vec3 vQ;\nvec3 coat(){vec3 pt=uP,q=vQ;'+stripe+'return pt;}\n#define vP coat()\n':'#define vP uP\n'):'varying vec3 vP;\n')+'uniform sampler2D uX;uniform float uL;\n'+s.fragmentShader
   .replace('#include <map_fragment>','vec4 X=texture2D(uX,vMapUv),K=texture2D(map,vMapUv);vec3 Nn=texture2D(normalMap,vNormalMapUv).xyz;vec3 lampC=K.rgb;diffuseColor.rgb=(max(K.rgb-X.r,0.)+min(vP,vec3(.66))*X.r)*mix(.28,1.,Nn.z);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.04,X.g*.95);')
   .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]+;/,'vec3 mapN=vec3(Nn.xy*2.-1.,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'))
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=lampC*X.b*uL*(lampC.r>lampC.b*3.?5.:2.4);')
   .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(.15,1.,Nn.z);'+lacquer('X.r','Nn.z'));};
 m.customProgramCacheKey=()=>'street'+(look==2?'1'+(stripe?livery:''):'n')+(m.userData.mirror?'m':'');
 // whoever stands long is snowed in; the wind of driving leaves little; the player's car collects it while it stands (snow.js)
 return snowy(m,null,{k:['.42','1.','uOwn'][look],from:['.62','.3','.5'][look],to:['.95','.72','.9'][look]});}
async function set(name,small){
 const pic=(k,srgb)=>new Promise((ok,no)=>new THREE.TextureLoader().load(`cars/${name}-${k}${small?'-s':''}.jpg`,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=small?2:8;ok(t);},0,no));
 const[b,c,n,x]=await Promise.all([fetch(`cars/${name}.bin?v=59`).then(r=>{if(!r.ok)throw Error('cars');return r.arrayBuffer();}),pic('c',1),pic('n'),pic('x')]);
 const l=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),O=l+4,A=(C,[o,k])=>new C(b,O+o,k).slice(),G={};
 for(const k in H){const q=H[k],g=G[k]=new THREE.BufferGeometry(),N=A(Int8Array,q.n),M=new Int8Array(N.length/4*3);for(let i=0,j=0;i<N.length;i+=4){M[j++]=N[i];M[j++]=N[i+1];M[j++]=N[i+2];}
  g.setAttribute('position',new THREE.BufferAttribute(A(Float32Array,q.p),3));g.setAttribute('normal',new THREE.BufferAttribute(M,3,true));g.setAttribute('uv',new THREE.BufferAttribute(A(Uint16Array,q.u),2,true));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t),1));}
 for(const k in H)if(H[k].s)G[k].userData.L=H[k].s.map(s=>A(Uint16Array,s));
 return{G,H,T:{c,n,x}};}
// the same shape with its simpler steps: one list of corners, of which a mesh draws one stretch
function stepped(g,L){const all=[Array.from(g.index.array),...L],I=new(g.attributes.position.count>65535?Uint32Array:Uint16Array)(all.reduce((s,l)=>s+l.length,0)),q=new THREE.BufferGeometry();let o=0;q.userData.steps=all.map(l=>{I.set(l,o);o+=l.length;return[o-l.length,l.length];});q.setIndex(new THREE.BufferAttribute(I,1));for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);return q;}
export async function loadCars(small){
 const[{G,H,T},own]=await Promise.all([set('cars',small),set('coupe',small)]);
 // a parked car carries its wheels in the same mesh
 const parked={},moving={};for(const k in G){moving[k]=stepped(G[k],G[k].userData.L);if(k=='wheel')continue;const W=[];for(const z of H[k].ax)for(const s of[-1,1]){const w=G.wheel.clone();if(s>0)w.rotateY(PI);w.rotateX(z*3);w.scale(1,RIM[k]/.345,RIM[k]/.345);w.translate(s*TRACK[k],RIM[k],z);W.push(w);}const n=G[k].attributes.position.count,nw=G.wheel.attributes.position.count;
  parked[k]=stepped(mergeGeometries([G[k],...W]),[0,1,2].map(s=>[...G[k].userData.L[s],...W.flatMap((w,i)=>Array.from(G.wheel.userData.L[s],v=>v+n+i*nw))]));}
 const drive=material(T,0),park=material(T,1);
 // for the garage: the same cars as single objects, dressed in the player's paint
 const single=(name,g)=>{const m=new THREE.Mesh(g,park);m.name=name;m.castShadow=true;return m;};
 const singles=[...Object.keys(G).filter(k=>k!='wheel').map(k=>single(k+'_t',G[k])),single('wheelb',G.wheel),single('coupe',own.G.coupe)],dressed=new WeakMap(),solo=(paint,k='street')=>{let d=dressed.get(paint);if(!d)dressed.set(paint,d={});const[b,l]=k.split(':');return d[k]??=b=='kit'||b=='cabin'?kitMaterial(paint,b=='cabin'):material(sets[b].T,2,paint,l);};
 // the finer cars have pictures of their own, fetched when somebody first drives one
 const sets={street:{T},coupe:own},wait={},fetchCar=k=>wait[k]??=Promise.all([set(k,small),loadKit(k+'-kit',small)]).then(([s,K])=>sets[k]={G:s.G,T:s.T,K}).catch(e=>{delete wait[k];throw e;});
 return{moving,parked,drive,park,singles,solo,fetchCar,sets,
  // pictures that the player's car does not wear leave the graphics memory; they come back by themselves when needed
  rest(k){for(const n in sets)if(n!='street'&&n!=k)for(const t of Object.values(sets[n].T))t.dispose();},
  swap:(m,a,b)=>{const d=dressed.get(a);for(const k in d)if(d[k]==m)return solo(b,k);return m;}};}
