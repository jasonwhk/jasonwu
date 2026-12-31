// The air between the camera and the world: clouds with real volume, and the numbers for blur by movement.
// The clouds are marched through at a third or a quarter of the picture's size, stop at whatever stands in front of them (the depth of the
// scene) and are then laid over the picture, taking care of edges.
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {Shade,SHADE} from './light.js?v=53';
import {CANYON} from './canyon.js?v=53';
import {WAVES} from './land.js?v=53';
const {min,max,exp,hypot}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH='uniform highp sampler2D tDepth;uniform vec2 uNF;float dist(vec2 u){float z=texture2D(tDepth,u).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}';
export class AirPass extends Pass{
 constructor({touch,noise}){super();this.touch=touch;this.on=0;this.cover=0;this.off=new THREE.Vector3();this.last=null;this.prev=new THREE.Matrix4();this.was=new THREE.Vector3();this.first=true;this.div=touch?4:3;this.shade=new Shade(touch);
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});this.rt2=this.rt.clone();this.tn=null;
  // the noise is made in the background; until then the sky keeps its painted clouds
  noise().then(a=>{const S=Math.round((a.length/2)**(1/3)),t=new THREE.Data3DTexture(a,S,S,S);t.format=THREE.RGFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;this.tn=t;}).catch(e=>console.warn('clouds',e));
  const U=this.U={tDepth:{value:null},uNF:{value:new THREE.Vector2(.3,9000)},tN:{value:null},uIP:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix3()},uC:{value:new THREE.Vector3()},uOff:{value:this.off},uSun:{value:new THREE.Vector3(0,1,0)},uSc:{value:new THREE.Color()},uA0:{value:new THREE.Color()},uA1:{value:new THREE.Color()},uHz:{value:new THREE.Color()},uLay:{value:new THREE.Vector2(700,1700)},uCov:{value:0},uFd:{value:.0005},uFrame:{value:0},uOn:{value:0}};
  this.march=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:U,vertexShader:VERT,defines:{N:touch?26:44,L:touch?2:4,GROW:touch?'.105':'.062'},fragmentShader:`precision highp sampler3D;varying vec2 u;uniform sampler3D tN;uniform mat4 uIP;uniform mat3 uCW;uniform vec3 uC,uOff,uSun,uSc,uA0,uA1,uHz;uniform vec2 uLay;uniform float uCov,uFd,uFrame,uOn;${DEPTH}
float dens(vec3 p,bool fine){float h=(p.y-uLay.x)/(uLay.y-uLay.x);if(h<=0.||h>=1.)return 0.;vec3 q=p+uOff;
 // where clouds stand at all, and how high each one towers
 float w=texture(tN,vec3(q.xz/9500.,.37)).r*.62+texture(tN,vec3(q.zx/3900.,.71)).r*.5;float c=smoothstep(1.02-uCov*.62,1.3-uCov*.62,w+.28);if(c<=0.)return 0.;
 float top=.28+.72*c,sh=smoothstep(0.,.1,h)*(1.-smoothstep(top*.45,top,h));
 float b=texture(tN,vec3(q.x,q.y*1.25,q.z)/1550.).r;float d=b*.75+c*.55-(1.-sh)*.95-.36;if(d<=0.)return 0.;
 if(fine){float e=texture(tN,q/430.).g*.62+texture(tN,q/137.).g*.38;d-=(1.-e)*.34*(1.-clamp(d*1.3,0.,.8));}return clamp(d*3.2,0.,1.);}
float hg(float c,float g){return(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){gl_FragColor=vec4(0.);if(uOn<.004)return;vec4 v=uIP*vec4(u*2.-1.,1.,1.);vec3 r=v.xyz/v.w;float k=length(r)/-r.z;vec3 d=normalize(uCW*r);float far=dist(u)*k;float R=mix(19000.,70000.,smoothstep(.6,.85,uCov))+max(0.,uC.y-uLay.y)*5.;if(far>uNF.y*.97)far=1e5;
 float a=(uLay.x-uC.y)/d.y,b=(uLay.y-uC.y)/d.y,t0=max(0.,min(a,b)),t1=max(a,b);if(abs(d.y)<1e-4){t0=0.;t1=uC.y>uLay.x&&uC.y<uLay.y?R:-1.;}t1=min(min(t1,far),R);if(t1<=t0)return;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.618),mu=dot(d,uSun),ph=mix(hg(mu,.72),hg(mu,-.18),.55)*.42+.1;
 float t=t0,T=1.,D=0.,W=0.;vec3 C=vec3(0.);float gap=(t1-t0)/float(N);
 for(int i=0;i<N;i++){float s=max(gap*.6,max(34.,t*GROW));vec3 p=uC+d*(t+s*j);float n=dens(p,true)*smoothstep(6.,60.,t+s*j);
  if(n>.003){float o=0.,g=46.;for(int l=1;l<=L;l++){o+=dens(p+uSun*g,l<2)*g*(l<L?1.:1.5);g*=2.3;}
   float h=clamp((p.y-uLay.x)/(uLay.y-uLay.x),0.,1.),e=n*.017;vec3 li=uSc*(exp(-o*.02)*ph+exp(-o*.0042)*.115)*(.55+.45*(1.-exp(-n*5.)))+mix(uA0,uA1,smoothstep(0.,.75,h))*(.55+.45*exp(-n*1.5));
   float q=1.-exp(-e*min(s,t1-t));C+=T*q*li;D+=T*q*(t+s*j);W+=T*q;T*=1.-q;if(T<.015)break;}
  t+=s;if(t>=t1)break;}
 if(W<.002)return;D/=W;float A=1.-T;
 // the same haze as over the land, a little later
 float x=uFd*D*.8,f=1.-exp(-x*x/(1.+1.1*x));C=mix(C,uHz*A,f);float e=(1.-smoothstep(R*.66,R*.97,D))*uOn;gl_FragColor=vec4(C*e,A*e);}`}));
  // the grain of the march, smoothed among neighbours of the same distance
  this.soft=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tCloud:{value:this.rt.texture},tDepth:U.tDepth,uNF:U.uNF,uLow:{value:new THREE.Vector2(4,4)}},vertexShader:VERT,fragmentShader:`varying vec2 u;uniform sampler2D tCloud;uniform vec2 uLow;${DEPTH}
void main(){float z=dist(u),w=0.;vec4 s=vec4(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 q=u+vec2(float(i),float(j))*1.0/uLow;float y=dist(q),g=1./(.05+abs(y-z)/max(min(y,z),1.));s+=texture2D(tCloud,q)*g;w+=g;}gl_FragColor=s/w;}`}));
  this.lay=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tDiffuse:{value:null},tCloud:{value:this.rt2.texture},tDepth:U.tDepth,uNF:U.uNF,uLow:{value:new THREE.Vector2(4,4)},uOn:U.uOn,tShade:{value:this.shade.rt.texture},uLow2:{value:new THREE.Vector2(4,4)},uShade:{value:0},uFd2:U.uFd,uK:{value:new THREE.Vector2(1,1)},uCW:U.uCW,uC:U.uC,tW:{value:null},uWo:{value:new THREE.Vector2()},uMir:{value:0},...(touch?{}:{tSky:{value:null},tLand:{value:null},tSun:{value:null},uAt:{value:new THREE.Vector4()},uCan:{value:0},uAmb:{value:new THREE.Vector3(1,1,1)},uSunC:{value:new THREE.Vector3()},uSunD:{value:new THREE.Vector3(0,1,0)},uSunM:{value:new THREE.Matrix4()}})},defines:{SR:touch?14:26},vertexShader:VERT,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse,tCloud;uniform vec2 uLow,uK;uniform float uOn,uMir;uniform mat3 uCW;uniform vec3 uC;${DEPTH}${SHADE}${WAVES}${touch?'':'\n#include <packing>\n#define SUNZ unpackRGBAToDepth\n'+CANYON}
// what stands on the banks, mirrored in the water: from the point of the water along the mirrored view until something is in the way
vec3 banks(vec3 c,vec2 q){float z=dist(q);vec3 P=vec3((q*2.-1.)*uK*z,-z),W=uCW*P,V=normalize(W);float d=length(W);if(V.y>-.0005)return c;
 vec2 p=W.xz+uC.xz;vec3 l=waves(p,d*1.4,dFdx(p)*2.,dFdy(p)*2.);vec3 n=normalize(vec3(l.x*.8,1.,l.z*.8));float F=.02+.98*pow(1.-max(0.,dot(-V,n)),5.);F=min(F,.86)*uMir*exp(-uFd2*uFd2*d*d*.8);if(F<.015)return c;
 vec3 r=reflect(V,n);r.y=max(r.y,.012);r=normalize(r)*uCW;P*=.9995;float j=.35+.65*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=0.,s=max(.6,d*.022);
 for(int i=0;i<SR;i++){float o=t;t+=s*(i==0?j:1.);s*=SR>20?1.24:1.5;vec3 A=P+r*t;if(A.z>-.4)break;vec2 e=A.xy/(-A.z*uK)*.5+.5;if(e.x<0.||e.x>1.||e.y>1.||e.y<0.)break;float y=dist(e);
  if(-A.z>y&&y<uNF.y*.9){float a=o,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;A=P+r*m;e=A.xy/(-A.z*uK)*.5+.5;if(-A.z>dist(e))b=m;else a=m;}A=P+r*b;e=A.xy/(-A.z*uK)*.5+.5;y=dist(e);
   if(-A.z-y>max(2.5,(b-o)*.6+y*.03))continue;vec4 h=texture2D(tDiffuse,e);vec2 g=smoothstep(vec2(0.),vec2(.07),e)*smoothstep(vec2(0.),vec2(.07),1.-e);return mix(c,min(h.rgb,vec3(6.)),F*g.x*smoothstep(0.,.04,1.-e.y)*step(.5,h.a));}}
 return c;}
void main(){vec4 c=texture2D(tDiffuse,u);if(c.a<.5){if(uMir>.01)c.rgb=banks(c.rgb,u);}else if(uShade>.01){float z=dist(u);if(z<420.)c.rgb=shaded(c.rgb,u,z);${touch?'':`if(uCan>.01&&z<300.){vec2 t=1./vec2(textureSize(tDepth,0));vec3 P=vec3((u*2.-1.)*uK*z,-z);
#define AT(o) vec3(((u+o)*2.-1.)*uK*dist(u+o),-dist(u+o))
vec3 l=P-AT(vec2(-t.x,0.)),r=AT(vec2(t.x,0.))-P,a=P-AT(vec2(0.,-t.y)),b=AT(vec2(0.,t.y))-P;vec3 n=normalize(uCW*cross(abs(l.z)<abs(r.z)?l:r,abs(a.z)<abs(b.z)?a:b));c.rgb=street(c.rgb,uCW*P+uC,n,z);}`}}if(uOn>.004){float z=dist(u);vec2 p=u*uLow,i=floor(p);vec4 s=vec4(0.);float w=0.;for(int k=0;k<9;k++){vec2 q=i+vec2(float(k%3)-.5,float(k/3)-.5),d=abs(q-p);float g=max(0.,1.5-d.x)*max(0.,1.5-d.y);q/=uLow;float y=dist(q);g*=1./(.02+abs(y-z)/max(min(y,z),1.));s+=texture2D(tCloud,q)*g;w+=g;}s/=max(w,1e-5);c.rgb=c.rgb*(1.-s.a)+s.rgb;}uvec3 nf=floatBitsToUint(c.rgb)&0x7f800000u;/* a broken pixel stops here, before the glow can spread it */if(any(equal(nf,uvec3(0x7f800000u))))c.rgb=vec3(0.);gl_FragColor=vec4(min(c.rgb,vec3(6e4)),1.);}`}));}
 setSize(w,h){const a=max(2,Math.round(w/this.div)),b=max(2,Math.round(h/this.div));this.rt.setSize(a,b);this.rt2.setSize(a,b);this.soft.material.uniforms.uLow.value.set(a,b);this.lay.material.uniforms.uLow.value.set(a,b);this.shade.setSize(w,h);this.lay.material.uniforms.uLow2.value.set(this.shade.rt.width,this.shade.rt.height);}
 // everything that the shaders need for this picture; cover 0…1, ground = height of the land below, on = should there be clouds
 update(dt,{cam,S,sun,LD,sky,fog,cover,wind,ground,on,film,keep,still,shade,thin=0}){const U=this.U;this.shade.on=this.lay.material.uniforms.uShade.value=shade;this.shade.wait+=dt;this.cam=cam;if(this.last){const x=S.x-this.last.x,z=S.z-this.last.z;if(hypot(x,z)>1500){this.off.x-=x;this.off.z-=z;this.first=true;}}(this.last??=new THREE.Vector3()).copy(S);
  this.off.x+=dt*(4+wind*16);this.off.z+=dt*(2+wind*7);const want=on&&this.tn&&cover>.01?1:0;this.on=clamp(this.on+(want?dt:-dt)*.7,0,1);if(!this.tn)this.on=0;U.uOn.value=this.on;U.tN.value=this.tn;U.uCov.value=cover;
  if(this.g0==null||Math.abs(ground-this.g0)>900)this.g0=ground;this.g0+=(ground-this.g0)*(1-exp(-.05*dt));const b=this.g0+lerp(640,1150,clamp((cover-.55)*2.2,0,1));U.uLay.value.set(b,b+lerp(900,1250,cover));
  U.uSun.value.copy(LD);U.uSc.value.copy(sun.color).multiplyScalar(sun.intensity*1.05);const m=sky.uMid.value,t=sky.uTop.value,l=sky.uLow.value;U.uA1.value.copy(m).lerp(t,.45).multiplyScalar(.62);U.uA0.value.copy(m).lerp(l,.35).multiplyScalar(lerp(.36,.74,clamp((cover-.5)*2.2,0,1)));U.uHz.value.copy(fog.color).lerp(l,.55*clamp((cover-.4)*2,.3,1));U.uFd.value=fog.density*lerp(1,.22,thin);
  // blur by movement: where was this point of the picture one frame ago?
  cam.updateMatrixWorld();const P=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),f=film.uniforms,jump=this.was.distanceTo(cam.position)>max(12,hypot(S.vx||0,S.vz||0,S.vy||0)*dt*2.5+4);
  f.uM.value.multiplyMatrices(this.first||jump?P:this.prev,P.clone().invert());f.uBlur.value=still||this.first||jump||dt<.002?0:clamp(.0145/dt,.2,1.6);f.uKeep.value=keep;this.prev.copy(P);this.was.copy(cam.position);this.first=false;}
 render(r,write,read){const U=this.U,c=this.cam;U.tDepth.value=read.depthTexture;this.depth=read.depthTexture;if(this.film){this.film.uniforms.tDepth.value=read.depthTexture;this.film.uniforms.uNF.value.set(c?.near??.3,c?.far??9000);}
  if(this.film)this.shade.render(r,read,c,this.film);if(c)U.uNF.value.set(c.near,c.far);
  const l=this.lay.material.uniforms;l.uMir.value=c&&l.tW.value?1:0;if(c){const p=c.projectionMatrix.elements;l.uK.value.set(1/p[0],1/p[5]);U.uCW.value.setFromMatrix4(c.matrixWorld);U.uC.value.copy(c.position);}
  if(c&&this.on>.004){U.uIP.value.copy(c.projectionMatrixInverse);r.setRenderTarget(this.rt);this.march.render(r);r.setRenderTarget(this.rt2);this.soft.render(r);}
  if(this.canyon){const q=this.canyon,s=this.sun;l.uCan.value=c?q.on*(q.soft??1):0;l.tSky.value=q.tex;l.tLand.value=q.ground;l.uAt.value.copy(q.at);l.tSun.value=s.shadow.map?.texture??null;l.uSunM.value.copy(s.shadow.matrix);}
  this.lay.material.uniforms.tDiffuse.value=read.texture;r.setRenderTarget(write);this.lay.render(r);}
}
