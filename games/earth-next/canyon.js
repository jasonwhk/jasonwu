// How much sky a place in the city sees, and how much light the sunny ground throws back at the houses (v50, computers only).
// From above, two small height maps are drawn around the player: the land and the houses. From them a map is worked out that says for
// every spot how open the sky is close to the ground, at eight and at twenty metres, and how much of the ground nearby lies in the sun.
// The pass that lays things over the picture (clouds.js) then darkens or brightens only that share of the light that comes from the sky.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const EMPTY=new THREE.BufferGeometry(),N=256,SPAN=360,STEP=24,VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createCanyon({renderer,T,sun,weather}){
 const near={type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter},rtH=[0,1].map(()=>new THREE.WebGLRenderTarget(N,N,near)),soft={type:THREE.HalfFloatType,depthBuffer:false},A=new THREE.WebGLRenderTarget(N,N,soft),B=new THREE.WebGLRenderTarget(N,N,soft);
 const cam=new THREE.OrthographicCamera(-SPAN/2,SPAN/2,SPAN/2,-SPAN/2,1,6000);cam.up.set(0,0,-1);const sc=new THREE.Scene(),mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uY:{value:0}},vertexShader:'varying float y;uniform float uY;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y-uY;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,1.,0.,1.);}'});
 const pool=[];const proxy=i=>pool[i]??=(()=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.matrixAutoUpdate=false;m.frustumCulled=true;m.onBeforeRender=()=>{const w=m.userData.src.userData.view;if(w)m.geometry.setDrawRange(0,w.s[16]);};sc.add(m);return m;})();
 const U={tG:{value:rtH[0].texture},tB:{value:rtH[1].texture},uS:{value:new THREE.Vector3()}},vis=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:U,vertexShader:VERT,fragmentShader:`varying vec2 u;uniform sampler2D tG,tB;uniform vec3 uS;
float g(vec2 p){return texture2D(tG,p).r;}float b(vec2 p){vec4 h=texture2D(tB,p);return h.g>.5?h.r:-1e3;}
void main(){float o=g(u),h=b(u);vec3 y=o+vec3(1.5,8.,20.),V=vec3(0.);float inside=step(o+3.,h);
 for(int a=0;a<12;a++){float w=(float(a)+.5)/12.*6.28318;vec2 d=vec2(cos(w),sin(w));vec3 t=vec3(0.);float s=1.8;for(int i=0;i<11;i++){float q=b(u+d*s/${SPAN}.);t=max(t,(q-y)/s);s*=1.42;}
  // the part of the sky above the horizon, weighted as a level surface sees it
  V+=1./(1.+t*t);}V/=12.;
 float lit=1.;if(uS.y>.03){vec2 d=normalize(vec2(uS.x,-uS.z)+1e-5);float k=uS.y/max(.02,length(uS.xz)),s=1.8;for(int i=0;i<30;i++){if(b(u+d*s/${SPAN}.)>o+.5+k*s)lit=0.;s=s*1.09+.8;}}else lit=0.;
 float w=1.-inside;gl_FragColor=vec4(V*w,0.)+vec4(0.,0.,0.,0.);gl_FragColor.a=inside>.5?-1.:lit;}`})),
 blur=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tA:{value:A.texture}},vertexShader:VERT,fragmentShader:`varying vec2 u;uniform sampler2D tA;
void main(){vec3 V=vec3(0.);float w=0.,L=0.,k=0.;for(int y=-4;y<5;y++)for(int x=-4;x<5;x++){vec4 a=texture2D(tA,u+vec2(x,y)/${N}.);float d=float(x*x+y*y),o=step(-.5,a.a),g=exp(-d*.45)*o+1e-5*o,l=exp(-d*.06)*o;V+=a.rgb*g;w+=g;L+=max(a.a,0.)*l;k+=l;}
 gl_FragColor=w>0.?vec4(V/w,L/max(k,1e-4)):vec4(1.,1.,1.,0.);}`}));
 const self={tex:B.texture,ground:rtH[0].texture,at:new THREE.Vector4(0,0,0,1/SPAN),on:0,runs:0};let last=null,count=-1,sunK=0,age=0;
 self.update=(dt,eye,on)=>{self.on+=((on&&last?1:0)-self.on)*Math.min(1,dt*3);if(!on){if(self.on<.01)last=null;return;}age+=dt;let n=0;for(const t of T.values())if(t.m)n+=t.m.length;const L=weather.LD,k=Math.round(Math.atan2(L.x,L.z)*20)*100+Math.round(L.y*24),x=Math.round(eye.x/STEP)*STEP,z=Math.round(eye.z/STEP)*STEP;
  if(last&&last[0]==x&&last[1]==z&&(n==count&&k==sunK||age<1.2))return;if(!n)return;last=[x,z];count=n;sunK=k;age=0;self.runs++;
  let y=0,q=0;const G=[],H=[];for(const t of T.values()){if(!t.m)continue;t.m.forEach((m,i)=>{if(i==0)G.push(m);else if(!m.isInstancedMesh&&m.geometry?.attributes?.position&&m.castShadow&&m.geometry.boundingSphere)H.push(m);});}
  y=Math.round(eye.y/50)*50;mat.uniforms.uY.value=y;cam.position.set(x,eye.y+2500,z);cam.lookAt(x,eye.y,z);cam.updateMatrixWorld();const was=renderer.getRenderTarget(),au=renderer.autoClear,cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);renderer.setClearColor(0,0);renderer.autoClear=true;const sm=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
  for(const[i,Q]of[[0,G],[1,H]]){Q.forEach((m,j)=>{const p=proxy(j);p.visible=true;p.geometry=m.geometry;p.userData.src=m;p.matrix.copy(m.matrixWorld);p.matrixWorld.copy(m.matrixWorld);p.matrixWorldNeedsUpdate=false;});for(let j=Q.length;j<pool.length;j++)pool[j].visible=false;renderer.setRenderTarget(rtH[i]);renderer.render(sc,cam);}
  U.uS.value.copy(L);renderer.setRenderTarget(A);vis.render(renderer);renderer.setRenderTarget(B);blur.render(renderer);renderer.setRenderTarget(was);renderer.autoClear=au;renderer.setClearColor(cc,ca);renderer.shadowMap.autoUpdate=sm;self.at.set(x,y,z,1/SPAN);for(const p of pool)p.geometry=EMPTY;};
 // translate the three shaders now, on the start page, and not at the first landing
 {const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),p=proxy(0),t=renderer.getRenderTarget();p.geometry=g;p.userData.src=p;p.frustumCulled=false;renderer.setRenderTarget(rtH[0]);renderer.render(sc,cam);p.frustumCulled=true;renderer.setRenderTarget(A);vis.render(renderer);renderer.setRenderTarget(B);blur.render(renderer);renderer.setRenderTarget(t);p.geometry=EMPTY;g.dispose();}
 return self;}

// for the shader of the laying pass: c is the picture, P the point in the world, n the way the surface faces
export const CANYON=`uniform sampler2D tSky,tLand;uniform highp sampler2D tSun;uniform vec4 uAt;uniform float uCan;uniform vec3 uAmb,uSunC,uSunD;uniform highp mat4 uSunM;
vec3 street(vec3 c,vec3 P,vec3 n,float d){vec2 q=(P.xz+n.xz*1.6-uAt.xz)*uAt.w;q=vec2(q.x,-q.y)+.5;vec2 e=smoothstep(vec2(.5),vec2(.42),abs(q-.5));float k=uCan*e.x*e.y;if(k<.01)return c;
 vec4 s=texture2D(tSky,q);float h=P.y-uAt.y-texture2D(tLand,q).r;float V=h<8.?mix(s.r,s.g,clamp((h-1.5)/6.5,0.,1.)):mix(mix(s.g,s.b,clamp((h-8.)/12.,0.,1.)),1.,clamp((h-20.)/16.,0.,1.));
 // is it in the sun? the same map that throws the shadows says so
 float nl=max(0.,dot(n,uSunD));highp vec4 m=uSunM*vec4(P+n*.2,1.);m.xyz/=m.w;float li=1.;if(all(greaterThan(m.xyz,vec3(0.)))&&all(lessThan(m.xyz,vec3(1.)))){vec2 z=vec2(textureSize(tSun,0)),q0=m.xy*z-.5,f=fract(q0);li=0.;for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 o=vec2(i,j),w=max(vec2(0.),1.-abs(o-f)*.5);li+=w.x*w.y*step(m.z-.0012,SUNZ(texture2D(tSun,(floor(q0)+o+.5)/z)));}li*=.25;}
 vec3 S=uSunC*nl*li,back=uSunC*uSunD.y*s.a*vec3(.30,.27,.23)*(.5-.42*n.y)*exp(-max(h,0.)*.11);
 vec3 r=(uAmb*mix(.38,1.,V)+back*1.35+S)/(uAmb+S+1e-4);return c*mix(vec3(1.),clamp(r,.1,2.2),k);}`;
