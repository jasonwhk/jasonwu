// Trees and what grows below them. The shapes come ready-made from trees/ (see tools/grow.js); here each tree of the map gets a kind that
// suits the place, and three steps of detail: the nearest trees leaf spray by leaf spray, then coarser ones, and simple ones in the distance.
// From one step to the next a tree dissolves point by point, so nothing pops up.
import * as THREE from 'three';
import {U as SEASON} from './sky.js?v=41';
const {floor,min,max,hypot,sin,cos,abs}=Math,DIR=new URL('./trees/',import.meta.url).href,fr=x=>x-floor(x),hash=(a,b=0)=>fr(sin(a*127.1+b*311.7)*43758.5453);
export const KINDS=['lime','beech','maple','oak','cypress','birch','fir'];
// the colour that light leaves take, by kind
const TINT=[[.2,.235,.16],[.185,.215,.15],[.2,.21,.14],[.125,.15,.14],[.1,.125,.085],[.23,.25,.15],[.095,.115,.085]];
// which kinds grow where: [kind, share] for parks and woods, and for the streets
function mixOf(lat,st,high){const l=abs(lat);if(st.key=='japan')return[[[2,.42],[3,.28],[1,.12],[6,.18]],[[1,.55],[2,.3],[3,.15]]];if(l<24)return[[[3,.75],[2,.25]],[[3,.8],[2,.2]]];
 if(high>1100)return[[[6,.8],[5,.2]],[[5,.5],[0,.3],[2,.2]]];if(st.palm>.15||l<38&&l>24&&st.palm)return[[[3,.6],[4,.28],[2,.12]],[[3,.6],[2,.25],[4,.15]]];if(l>57)return[[[6,.48],[5,.4],[0,.12]],[[5,.45],[0,.55]]];
 if(high>650)return[[[6,.5],[1,.2],[5,.15],[2,.15]],[[0,.6],[2,.4]]];return[[[0,.26],[1,.32],[2,.2],[5,.1],[6,.12]],[[0,.62],[2,.24],[1,.14]]];}
const pick=(m,r)=>{for(const[k,s]of m)if((r-=s)<0)return k;return m[0][0];};

const HEAD=`attribute vec4 aK;varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;uniform float uT,uBare;uniform vec3 uEye;`;
// season, wind and the place in the atlas
const VERT=`float cell_=floor(aK.z*255.+.5);vCell=cell_>15.5?16.:cell_;
if(vCell<7.5&&uBare>.02)vCell=vCell<3.5?3.:7.;vec2 q_=aK.xy;vA=vCell>15.5?vec2(q_.x*2.,q_.y*11.6):(vec2(mod(vCell,4.),3.-floor(vCell/4.))+mix(vec2(.006),vec2(.994),q_))/4.;
vec3 o_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vDist=distance(o_,uEye);vR=fract(dot(normalize(instanceMatrix[0].xyz),vec3(37.7,0.,91.3)));
vShade=vec3(aK.w,cell_-16.,position.y*16.);`;
const WIND=`{float h_=max(position.y*16.-1.2,0.),a_=uT*(1.1+vR*.5)+vR*40.+dot(position,vec3(7.,3.,9.));transformed.xz+=vec2(sin(a_),cos(a_*.83+1.))*h_*h_*(vCell>15.5?.00000:.000011)+vec2(sin(uT*.6+vR*9.),cos(uT*.5+vR*17.))*h_*h_*.000028;}`;
const FADE=`float ign_=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(uAll<.5&&(ign_<1.-smoothstep(uIn.x,uIn.y,vDist)||ign_>=1.-smoothstep(uOut.x,uOut.y,vDist)))discard;`;

export async function createTrees({scene,touch,T,H,road}){const [head,bin,...pics]=await Promise.all([fetch(DIR+'trees.json?v=41').then(r=>r.json()),fetch(DIR+'trees.bin?v=41').then(r=>r.arrayBuffer()),...['leaves','leaves-n','bark','bark-n'].map(async(n,i)=>{const b=await(await fetch(DIR+n+'.webp?v=41')).blob(),s=touch?[1024,512,256,256][i]:0,o={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...(s?{resizeWidth:s,resizeHeight:s,resizeQuality:'high'}:{})};
  const t=new THREE.Texture(await createImageBitmap(b,o));t.flipY=false;t.colorSpace=i%2?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=i>1?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=touch?2:6;t.needsUpdate=true;t.onUpdate=()=>{t.image.close?.();t.onUpdate=null;};return t;})]);
 const [leaf,leafN,bark,barkN]=pics,G={};
 for(const h of head){let o=h.o;const n=h.v*4,P=new Int16Array(bin,o,n);o+=n*2;const N=new Int8Array(bin,o,n);o+=n;const K=new Uint8Array(bin,o,n);o+=n;const I=new Uint16Array(bin,o,h.i),g=new THREE.BufferGeometry(),kind=KINDS.indexOf(h.name.slice(0,-1));if(kind>=0)for(let i=2;i<n;i+=4)if(K[i]==16)K[i]=16+kind;
  g.setAttribute('position',new THREE.BufferAttribute(P,4,true));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('aK',new THREE.BufferAttribute(K,4,true));g.setIndex(new THREE.BufferAttribute(I,1));let r=0;for(let i=0;i<n;i+=4)r=max(r,hypot(P[i],P[i+1]-13000,P[i+2]));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,13000/32767,0),r/32767*1.02);G[h.name]=g;}
 const R0=touch?0:46,R1=touch?44:150,RU=touch?24:62,CAP=[touch?0:64,touch?70:420],BAND=[new THREE.Vector2(1e8,1e8+1),new THREE.Vector2(1e8,1e8+1),new THREE.Vector2(RU*.8,RU)],zero=new THREE.Vector2(-2,-1),none=new THREE.Vector2(1e9,1e9+1);
 const C={uT:{value:0},uEye:{value:new THREE.Vector3()},uAll:{value:0},tLN:{value:leafN},tBark:{value:bark},tBN:{value:barkN}};
 const material=(In,Out,key)=>{const m=new THREE.MeshStandardMaterial({map:leaf,alphaTest:.36,side:THREE.DoubleSide,roughness:.72,envMapIntensity:.55});m.alphaToCoverage=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,SEASON,C,{uIn:{value:In},uOut:{value:Out}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <uv_vertex>','').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERT+WIND+'vUp=normal.y;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;uniform float uCov,uAut,uBlo,uBare,uAll;uniform vec3 uGrass;uniform vec2 uIn,uOut;uniform sampler2D tLN,tBark,tBN;
vec3 barkTone(float k){return k>4.5&&k<5.5?vec3(1.25,1.2,1.1):k>5.5?vec3(.36,.25,.19):k>1.5&&k<2.5?vec3(.5,.42,.36):k>.5&&k<1.5?vec3(.62,.58,.53):vec3(.44,.36,.3);}`)
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+FADE)
   .replace('#include <map_fragment>',`vec2 gx=dFdx(vA),gy=dFdy(vA);bool wood=vCell>15.5;vec4 lf;
if(wood){lf=textureGrad(tBark,vA,gx,gy);lf.a=1.;vec3 bt=barkTone(vShade.y);if(vShade.y>4.5&&vShade.y<5.5)bt*=mix(1.,.2,smoothstep(.62,.7,fract(sin(floor(vShade.z*7.+sin(vA.x*6.283)*.4)*12.9+vR*50.)*437.5))*step(.35,vA.x*.5));diffuseColor.rgb=lf.rgb*bt*mix(.8,1.2,vR);}
else{lf=textureGrad(map,vA,gx,gy);vec2 px=vec2(textureSize(map,0));float mip=max(0.,.5*log2(max(dot(gx*px,gx*px),dot(gy*px,gy*px))));lf.a=min(1.,lf.a*(1.+mip*.2));
 vec3 tint=diffuseColor.rgb;
 #ifdef USE_COLOR
 tint*=vColor;
 #endif
 float l=dot(lf.rgb,vec3(.3,.6,.1)),r7=fract(vR*7.3);diffuseColor.rgb=lf.rgb*tint;
 if(vCell<7.5){if(uBare>.02)diffuseColor.rgb=l*vec3(.17,.13,.105);else{vec3 au=mix(vec3(.62,.3,.03),vec3(.46,.075,.02),smoothstep(.35,.75,r7));diffuseColor.rgb=mix(diffuseColor.rgb,au*l*(.75+.5*fract(vR*3.1)),uAut);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.95,.5,.6),vec3(.95,.86,.83),step(.86,vR))*l,uBlo*step(.7,vR));}}
 else if(vCell>9.5&&vCell<10.5||vCell>13.5)diffuseColor.rgb*=uGrass;
 else if(vCell>10.5&&vCell<11.5)diffuseColor.rgb=lf.rgb*.42;}
diffuseColor.a=lf.a;if(uCov>.01){// it lies in clumps on the upper side of the boughs, the lower ones and the inside stay dark
 float c1=fract(sin(dot(floor(vA*vec2(41.,37.)),vec2(12.98,78.2)))*43758.5),l_=dot(lf.rgb,vec3(.3,.6,.1)),k_=smoothstep(.12,.55,uCov*(vUp*.5+.5)+(c1-.5)*.45+(l_-.3)*.5-(1.-vShade.x)*.55-(wood?.25:0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95)*(.8+.4*min(l_*1.6,.7)),k_*(wood?.75:vCell<7.5?.72:.9));}`).replace('#include <color_fragment>','')
   .replace('#include <normal_fragment_begin>',`vec3 normal=normalize(vNormal);{vec3 P1=dFdx(vViewPosition),P2=dFdy(vViewPosition);float dt_=gx.x*gy.y-gx.y*gy.x;vec3 T_=(P1*gy.y-P2*gx.y)*sign(dt_),B_=(P2*gx.x-P1*gy.x)*sign(dt_);vec3 n_=(wood?textureGrad(tBN,vA,gx,gy):textureGrad(tLN,vA,gx,gy)).xyz*2.-1.;normal=normalize(normal-(T_/max(length(T_),1e-7)*n_.x+B_/max(length(B_),1e-7)*n_.y)*(wood?1.1:.62));}vec3 nonPerturbedNormal=normal;`)
   .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
 // light that comes through the leaves, strongest when one looks towards the sun
 if(!wood){float nl_=dot(normal,directLight.direction),bk_=pow(max(0.,dot(normalize(vViewPosition),-directLight.direction)),4.);reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.15,.55)*RECIPROCAL_PI*(.55*clamp(.25-nl_,0.,1.)+1.1*bk_)*vShade.x;}
#endif`).replace('#include <aomap_fragment>',`float ao_=vShade.x;if(vCell>9.5&&vCell<15.5)ao_=mix(.62,1.,ao_);reflectedLight.indirectDiffuse*=ao_;reflectedLight.directDiffuse*=mix(ao_,1.,.35);reflectedLight.indirectSpecular*=ao_*(wood?.4:.7);reflectedLight.directSpecular*=ao_*(wood?.3:.8);`);};
  m.customProgramCacheKey=()=>'tree'+key;return m;};
 const mats=[material(zero,BAND[0],'a'),material(BAND[0],BAND[1],'a'),material(BAND[1],none,'a'),material(zero,BAND[2],'a')];if(touch)mats[1].userData.x=1;
 // the shadow is that of the simple tree, whatever is drawn
 const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leaf,alphaTest:.4,side:THREE.DoubleSide});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,SEASON,C);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <uv_vertex>','').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERT+WIND);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vA;flat varying float vCell;').replace('#include <map_fragment>','diffuseColor.a=vCell>15.5?1.:textureLod(map,vA,1.).a;');};dm.customProgramCacheKey=()=>'treeD';
 const near=new THREE.Group(),L=[[],[]],UG=[],o=new THREE.Object3D(),M=new THREE.Matrix4(),col=new THREE.Color();near.matrixAutoUpdate=false;scene.add(near);
 const inst=(g,m,n,tinted)=>{const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tinted){q.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);q.instanceColor.setUsage(THREE.DynamicDrawUsage);}q.count=0;q.frustumCulled=false;q.receiveShadow=true;q.matrixAutoUpdate=false;near.add(q);return q;};
 KINDS.forEach((k,i)=>{for(const l of[0,1])L[l].push(CAP[l]?inst(G[k+l],mats[l],CAP[l],true):null);});for(const k of[0,1,2])UG.push(inst(G['under'+k+(touch?1:0)],mats[3],touch?26:110,true));
 const tintOf=(k,r,a,i)=>{const t=TINT[k],b=.95+.42*hash(r,3),w=(hash(r,7)-.5)*.22;a[i]=t[0]*b*(1+w);a[i+1]=t[1]*b;a[i+2]=t[2]*b*(1-w);};
 const cam_=new THREE.Frustum(),PV=new THREE.Matrix4(),sp=new THREE.Sphere();let cand=[],wait=0,shown=[0,0,0];const eyeAt=new THREE.Vector3(1e9,0,0);
 // the ground plants below one tree: where, which, and leaning with the slope; made once
 function below(t,c,i){let u=c.u[i];if(u!==undefined)return u;const x=c.m[i][0],z=c.m[i][2],y=c.m[i][1],X=t.ox+x,Z=t.oz+z,r=c.r[i],out=[],one=(k,dx,dz,s)=>{const a=X+dx,b=Z+dz,h=H(a,b),gx=(H(a+1.2,b)-H(a-1.2,b))/2.4,gz=(H(a,b+1.2)-H(a,b-1.2))/2.4;if(abs(gx)+abs(gz)>1.1||abs(h-y)>2.5)return;const w=r*6.28+k,ca=cos(w)*s*16,sa=sin(w)*s*16;out.push([k,new THREE.Matrix4().set(ca,0,sa,x+dx, ca*gx-sa*gz,s*16,sa*gx+ca*gz,h, -sa,0,ca,z+dz, 0,0,0,1)]);};
  const way=(a,b)=>{const q=road(a,b,y);return q?q.d:9;},d=way(X,Z);if(c.st[i]||d<2.6)one(1,0,0,.9+.3*hash(r,4));else{one(0,0,0,.8+.35*hash(r,4));if(hash(r,9)<.42){const w=hash(r,11)*6.28,D=2.2+1.4*hash(r,13),dx=cos(w)*D,dz=sin(w)*D;if(way(X+dx,Z+dz)>1.9)one(2,dx,dz,.75+.7*hash(r,15));}}return c.u[i]=out;}
 return{mats,near,C,get shown(){return shown;},
  // all trees of a square; palm(i) says which of them are palms and drawn elsewhere
  plant(t,{lat,style,high,far,palm,add}){const A=t.o.trees,n=A.length/4,E=4,cs=t.ts/E,cells=[...Array(E*E)].map(()=>({m:[],k:[],r:[],st:[],u:[]})),park=t.o.parkTrees??n;
   for(let i=0;i<n;i++){if(palm(i))continue;const x=A[i*4],y=A[i*4+1],z=A[i*4+2],s=A[i*4+3],mix=mixOf(lat,style,y+high),st=i>=park,c=cells[min(E-1,floor(z/cs))*E+min(E-1,floor(x/cs))],r=hash(x,z);
    // along a street one kind, in a park small groups of the same
    const g=st?hash(floor((x+t.ox)/170),floor((z+t.oz)/170)+.5):hash(r,1)<.62?hash(floor(x/46)+3,floor(z/46)):hash(r,2);c.m.push([x,y-.06,z,s*(st?.86:1)*(.9+.2*hash(r,5)),i*2.4]);c.k.push(pick(mix[st?1:0],g));c.r.push(r);c.st.push(st);}
   t.wood=[];cells.forEach((c,ci)=>{if(!c.m.length)return;c.x=((ci%E)+.5)*cs;c.z=(floor(ci/E)+.5)*cs;c.half=cs/2;t.wood.push(c);c.M=c.m.map(([x,y,z,s,a])=>{o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(s*16);o.updateMatrix();return o.matrix.clone();});
    for(let k=0;k<KINDS.length;k++){const l=[];c.k.forEach((v,i)=>v==k&&l.push(i));if(!l.length)continue;const q=new THREE.InstancedMesh(G[KINDS[k]+2],mats[2],l.length),a=new Float32Array(l.length*3);l.forEach((i,j)=>{q.setMatrixAt(j,c.M[i]);tintOf(k,c.r[i],a,j*3);});q.instanceColor=new THREE.InstancedBufferAttribute(a,3);q.customDepthMaterial=dm;q.castShadow=true;q.computeBoundingSphere();q.userData.keep=1;q.userData.far=far;add(q);}});},
  // simple: the reflections on the car see only the simple trees
  simple(on){C.uAll.value=on?1:0;near.visible=!on&&this.on;},on:true,
  update(cam,dt,on){C.uT.value=(C.uT.value+dt)%6000;const e=cam.position;C.uEye.value.copy(e);this.on=near.visible=on;if(!on){BAND[0].set(-2,-1);BAND[1].set(-2,-1);return;}
   if((wait-=dt)<0||eyeAt.distanceTo(e)>3){wait=.25;eyeAt.copy(e);cand=[];const R=R1+7;for(const t of T.values()){if(!t.wood||!t.m)continue;const x=e.x-t.ox,z=e.z-t.oz;for(const c of t.wood){if(abs(c.x-x)>c.half+R||abs(c.z-z)>c.half+R)continue;for(let i=0;i<c.m.length;i++){const p=c.m[i],d=hypot(p[0]-x,p[1]-e.y,p[2]-z);if(d<R)cand.push([d,t,c,i]);}}}cand.sort((a,b)=>a[0]-b[0]);
    const lim=(r,cap,b)=>{const far=cand.length>cap?min(r,cand[cap][0]-3):r;b.set(max(0,far*.82),max(.1,far));};if(CAP[0])lim(R0,CAP[0],BAND[0]);else BAND[0].set(-2,-1);lim(R1,CAP[0]+CAP[1],BAND[1]);}
   cam.updateMatrixWorld();cam_.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const l of L)for(const q of l)if(q)q.count=0;for(const q of UG)q.count=0;const b0=BAND[0],b1=BAND[1];
   for(const[,t,c,i]of cand){if(T.get(t.k)!=t)continue;const p=c.m[i],x=p[0]+t.ox,z=p[2]+t.oz,d=hypot(x-e.x,p[1]-e.y,z-e.z);sp.center.set(x,p[1]+5.5*p[3],z);sp.radius=8*p[3];if(!cam_.intersectsSphere(sp))continue;const k=c.k[i];
    for(const l of[0,1]){const q=L[l][k];if(!q||q.count>=CAP[l]||(l?d<b0.x||d>b1.y:d>b0.y))continue;M.copy(c.M[i]);M.elements[12]+=t.ox;M.elements[14]+=t.oz;q.setMatrixAt(q.count,M);tintOf(k,c.r[i],q.instanceColor.array,q.count*3);q.count++;}
    if(d<RU)for(const[u,m]of below(t,c,i)){const q=UG[u];if(q.count>=q.instanceMatrix.count)continue;M.copy(m);M.elements[12]+=t.ox;M.elements[14]+=t.oz;q.setMatrixAt(q.count,M);const g=.85+.3*c.r[i],a=q.instanceColor.array,j=q.count*3;a[j]=.5*g;a[j+1]=.52*g;a[j+2]=.36*g;q.count++;}}
   shown=[0,0,0];for(const[i,l]of[...L,UG].entries())for(const q of l)if(q){q.visible=q.count>0;shown[i]+=q.count;if(q.count){q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;}}}};}
