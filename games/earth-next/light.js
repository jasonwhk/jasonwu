// Light as an eye or a camera meets it: soft shade where things stand close together, an exposure that settles by itself,
// and a small mirror cube around the car that takes in the street.
// The shade follows the ambient occlusion of KOMOREBI (https://github.com/Leonxlnx/komorebi), MIT License, Copyright (c) 2026 Leonxlnx;
// the full notice is in LICENSE-komorebi.txt. Here it needs only the depth of the picture, and its grain is even so that a small blur removes it.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad=(uniforms,fragmentShader,defines={})=>new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,defines,vertexShader:VERT,fragmentShader}));

export class Shade{
 constructor(touch){const near={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false};this.on=0;this.div=touch?2.5:2;
  this.rt=new THREE.WebGLRenderTarget(4,4,{...near,type:THREE.HalfFloatType});this.eye=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{...near,type:THREE.HalfFloatType}));this.i=0;this.wait=9;
  const U=this.U={tDepth:{value:null},uNF:{value:new THREE.Vector2(.3,9000)},uK:{value:new THREE.Vector2(1,1)},uRes:{value:new THREE.Vector2(4,4)},uPx:{value:300}};
  this.ao=quad(U,`varying vec2 u;uniform highp sampler2D tDepth;uniform vec2 uNF,uK,uRes;uniform float uPx;
#define HP 1.5707963
float dist(ivec2 p){return uNF.x*uNF.y/(uNF.y-texelFetch(tDepth,p,0).r*(uNF.y-uNF.x));}
// position and depth must belong to the same point of the picture, or flat ground far away shades itself
vec3 at(vec2 q){ivec2 p=ivec2(clamp(q,vec2(0.),uRes-1.));float z=dist(p);return vec3(((vec2(p)+.5)/uRes*2.-1.)*uK*z,-z);}
float in_(vec2 q){return step(0.,min(min(q.x,q.y),min(uRes.x-1.-q.x,uRes.y-1.-q.y)));}
float ac(float x){return acos(clamp(x,-1.,1.));}
float arc(float h,float n){return .25*(-cos(2.*h-n)+cos(n)+2.*h*sin(n));}
void main(){vec2 c=floor(u*uRes);vec3 P=at(c);float z=-P.z;gl_FragColor=vec4(1.,z,0.,1.);if(z>420.)return;
 // at the border of the picture only the inner neighbour counts
 vec3 l=P-at(c-vec2(1,0)),r=at(c+vec2(1,0))-P,d=P-at(c-vec2(0,1)),t=at(c+vec2(0,1))-P;vec3 N=normalize(cross(c.x>.5&&(c.x>uRes.x-1.5||abs(l.z)<abs(r.z))?l:r,c.y>.5&&(c.y>uRes.y-1.5||abs(d.z)<abs(t.z))?d:t));
 float R=1.9+min(z*.05,6.),px=clamp(R*uPx/z,3.,170.);P+=N*.0025*z;vec3 V=normalize(-P);
 vec2 g=mod(gl_FragCoord.xy,4.);float n1=(mod(g.x*2.+g.y*3.,4.)+g.y*4.*.25)/4.,n2=(mod(g.x+g.y*2.,4.)+.5)/4.,vis=0.;n1=fract(n1);
 for(int s=0;s<SL;s++){float a=(float(s)+n1)*3.14159265/float(SL);vec2 o=vec2(cos(a),sin(a));vec3 dv=vec3(o,0.),od=normalize(dv-V*dot(dv,V)),ax=normalize(cross(od,V)),pn=N-ax*dot(N,ax);float pl=length(pn)+1e-5,
   n=sign(dot(od,pn))*ac(dot(pn,V)/pl),la=cos(n+HP),lb=cos(n-HP),c2=la,c1=lb;
  for(int j=0;j<ST;j++){float k=(float(j)+n2)/float(ST);k=k*k+.012;vec2 f=o*max(k*px,float(j)+1.);vec3 A=at(c+f)-P,B=at(c-f)-P;float da=length(A)+1e-4,db=length(B)+1e-4;
   // a lamp post or a wire far in front hides little of the sky
   float ta=length(vec3(A.xy,A.z*(A.z>0.?2.4:1.))),tb=length(vec3(B.xy,B.z*(B.z>0.?2.4:1.)));
   c2=max(c2,mix(la,dot(A,V)/da,clamp(1.3-1.3*ta/R,0.,1.)*in_(c+f)));c1=max(c1,mix(lb,dot(B,V)/db,clamp(1.3-1.3*tb/R,0.,1.)*in_(c-f)));}
  float h2=n+min(ac(c2)-n,HP),h1=n+max(-ac(c1)-n,-HP);vis+=pl*(arc(h1,n)+arc(h2,n));}
 vis=clamp(vis/float(SL),0.,1.);gl_FragColor=vec4(mix(vis,1.,smoothstep(220.,420.,z)),z,0.,1.);}`,{SL:touch?1:2,ST:touch?4:5});
  // how bright the picture is, most of all in the middle, as the logarithm; it settles within about a second
  this.meter=quad({tS:{value:null},tOld:{value:this.eye[0].texture},uRate:{value:1}},`varying vec2 u;uniform sampler2D tS,tOld;uniform float uRate;
void main(){float s=0.,w=0.;for(int y=0;y<14;y++)for(int x=0;x<14;x++){vec2 q=(vec2(x,y)+.5)/14.,d=q-vec2(.5,.46);float k=exp(-dot(d,d)*3.5);vec3 c=texture2D(tS,q).rgb;s+=k*log2(clamp(dot(c,vec3(.21,.72,.07)),.002,4.));w+=k;}
 float l=s/w,p=texture2D(tOld,vec2(.5)).r;gl_FragColor=vec4(uRate>=1.?l:mix(p,l,uRate),0.,0.,1.);}`);}
 setSize(w,h){this.rt.setSize(Math.max(2,Math.round(w/this.div)),Math.max(2,Math.round(h/this.div)));}
 render(r,read,cam,film){const U=this.U;
  if(cam&&this.on>.01){const p=cam.projectionMatrix.elements;U.tDepth.value=read.depthTexture;U.uNF.value.set(cam.near,cam.far);U.uK.value.set(1/p[0],1/p[5]);U.uRes.value.set(read.width,read.height);U.uPx.value=p[5]*.5*read.height;r.setRenderTarget(this.rt);this.ao.render(r);}
  const m=this.meter.material.uniforms,a=this.eye[this.i],b=this.eye[this.i^=1];m.tS.value=read.texture;m.tOld.value=a.texture;m.uRate.value=this.wait>1.5?1:1-Math.exp(-this.wait*1.8);this.wait=0;r.setRenderTarget(b);this.meter.render(r);film.uniforms.tEye.value=b.texture;}
}
// for the pass that lays things over the picture: the shade at full size, never across an edge
export const SHADE=`uniform sampler2D tShade;uniform vec2 uLow2;uniform float uShade,uFd2;
float shadeAt(vec2 u,float z){vec2 p=u*uLow2-.5,b=floor(p);float s=0.,w=0.;for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){vec2 q=b+vec2(x,y);vec4 a=texture2D(tShade,(q+.5)/uLow2);vec2 d=q-p;float g=exp(-dot(d,d)*.22)*exp(-abs(a.g-z)/(.06+z*.02))+1e-5;s+=a.r*g;w+=g;}return s/w;}
// sunlight falls into corners too, and lamps shine by themselves: both keep more of their light. Haze lies in front of the shade.
vec3 shaded(vec3 c,vec2 u,float z){float a=pow(shadeAt(u,z),1.9),x=uFd2*z,l=dot(c,vec3(.21,.72,.07));a=mix(1.,a,uShade*mix(1.,.5,smoothstep(.45,1.3,l))*(1.-smoothstep(1.5,3.,l))*exp(-x*x/(1.+1.1*x)));return c*a/(1.-(1.-a)*.35*clamp(c/(l+.05),0.,1.));}`;

// The street around the car, one side of the cube after the other
export class Mirror{
 constructor(size=192){this.rt=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.cube=new THREE.CubeCamera(.4,260,this.rt);this.cube.coordinateSystem=THREE.WebGLCoordinateSystem;this.cube.updateCoordinateSystem();this.cube.position.set(0,-1e6,0);
  this.f=0;this.n=0;this.U={tStreet:{value:this.rt.texture},uStreet:{value:0}};}
 // forget the old place at once; the sky alone is mirrored until the new one is complete
 clear(){this.n=0;this.U.uStreet.value=0;}
 update(r,scene,pos,hide,dt){
  // lamps must stay: with one lamp fewer, every material of the city would be translated once more
  hide=hide.flatMap(o=>o?.isGroup?o.children.filter(k=>!k.isLight):[o]);const c=this.cube;if(c.position.distanceTo(pos)>40)this.clear();const auto=r.shadowMap.autoUpdate,was=hide.map(o=>o&&o.visible);hide.forEach(o=>{if(o)o.visible=false;});r.shadowMap.autoUpdate=false;
  // other cars with the same glass (a friend's, one left standing) must not mirror the picture that is just being painted
  const t=this.U.tStreet,v=this.U.uStreet.value;t.value=null;this.U.uStreet.value=0;c.position.copy(pos);c.updateMatrixWorld(true);r.setRenderTarget(this.rt,this.f);r.clear();r.render(scene,c.children[this.f]);r.setRenderTarget(null);t.value=this.rt.texture;this.U.uStreet.value=v;
  r.shadowMap.autoUpdate=auto;hide.forEach((o,i)=>{if(o)o.visible=was[i];});this.f=(this.f+1)%6;this.n++;const u=this.U.uStreet;u.value=this.n<6?0:Math.min(1,u.value+dt*2.5);}
 // a material that mirrors the street instead of the bare sky
 patch(m){if(m.userData.street)return;m.userData.street=1;const old=m.onBeforeCompile,U=this.U;m.onBeforeCompile=function(s,r){old?.call(this,s,r);Object.assign(s.uniforms,U);
  s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',`#include <envmap_physical_pars_fragment>
uniform samplerCube tStreet;uniform float uStreet;
vec3 streetLight(const in vec3 v,const in vec3 n,const in float ro){vec3 a=getIBLRadiance(v,n,ro);if(uStreet<.01)return a;vec3 d=inverseTransformDirection(normalize(mix(reflect(-v,n),n,ro*ro)),viewMatrix);return mix(a,min(textureLod(tStreet,d,ro*7.).rgb,24.)*1.15,uStreet);}`)
   .replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replaceAll('getIBLRadiance(','streetLight('));};m.needsUpdate=true;}
}
