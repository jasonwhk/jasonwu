// Trees and what grows below them. The shapes come ready-made from trees/ (see tools/grow.js); here each tree of the map gets a kind that
// suits the place, and four steps of detail: the nearest trees leaf spray by leaf spray, then coarser ones, simple ones, and pictures of trees in
// the distance: two triangles each, photographed from all sides when the game starts and lit afresh for every frame.
// From one step to the next a tree dissolves point by point, so nothing pops up.
import * as THREE from 'three';
import {U as SEASON} from './sky.js?v=56';
import {createLeaves} from './leaves.js?v=56';
import {createFloor} from './floor.js?v=56';
const {floor,min,max,hypot,sin,cos,abs}=Math,DIR=new URL('./trees/',import.meta.url).href,fr=x=>x-floor(x),hash=(a,b=0)=>fr(sin(a*127.1+b*311.7)*43758.5453);
export const KINDS=['lime','beech','maple','oak','cypress','birch','fir'];
// the colour that light leaves take, by kind
const TINT=[[.2,.235,.16],[.185,.215,.15],[.2,.21,.14],[.125,.15,.14],[.1,.125,.085],[.23,.25,.15],[.095,.115,.085]];
// which kinds grow where: [kind, share] for parks and woods, and for the streets
function mixOf(lat,st,high){const l=abs(lat);if(st.key=='japan')return[[[2,.42],[3,.28],[1,.12],[6,.18]],[[1,.55],[2,.3],[3,.15]]];if(l<24)return[[[3,.75],[2,.25]],[[3,.8],[2,.2]]];
 if(high>1100)return[[[6,.8],[5,.2]],[[5,.5],[0,.3],[2,.2]]];if(st.palm>.15||l<38&&l>24&&st.palm)return[[[3,.6],[4,.28],[2,.12]],[[3,.6],[2,.25],[4,.15]]];if(l>57)return[[[6,.48],[5,.4],[0,.12]],[[5,.45],[0,.55]]];
 if(high>650)return[[[6,.5],[1,.2],[5,.15],[2,.15]],[[0,.6],[2,.4]]];return[[[0,.26],[1,.32],[2,.2],[5,.1],[6,.12]],[[0,.62],[2,.24],[1,.14]]];}
const pick=(m,r)=>{for(const[k,s]of m)if((r-=s)<0)return k;return m[0][0];};

const LOOK=`uniform vec2 uLeaf;uniform float uCov,uAut,uBlo,uBare,uAll;uniform vec3 uGrass;uniform vec2 uIn,uOut;`,LEAVES=`float l=dot(lf.rgb,vec3(.3,.6,.1)),r7=fract(vR*7.3);diffuseColor.rgb=lf.rgb*tint;
 if(vCell<7.5){if(uBare>.02)diffuseColor.rgb=l*vec3(.17,.13,.105);else{vec3 au=mix(vec3(.62,.3,.03),vec3(.46,.075,.02),smoothstep(.35,.75,r7));diffuseColor.rgb=mix(diffuseColor.rgb,au*l*(.75+.5*fract(vR*3.1)),uAut);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.95,.5,.6),vec3(.95,.86,.83),step(.86,vR))*l,uBlo*step(.7,vR));}}`,
 SNOW=`if(uCov>.01){// it lies in clumps on the upper side of the boughs, the lower ones and the inside stay dark
 float c1=fract(sin(dot(floor(vA*vec2(41.,37.)),vec2(12.98,78.2)))*43758.5),l_=dot(lf.rgb,vec3(.3,.6,.1)),k_=smoothstep(.12,.55,uCov*(vUp*.5+.5)+(c1-.5)*.45+(l_-.3)*.5-(1.-vShade.x)*.55-(wood?.25:0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95)*(.8+.4*min(l_*1.6,.7)),k_*(wood?.75:vCell<7.5?.72:.9));}`;
const BARK=`vec3 barkTone(float k){return k>4.5&&k<5.5?vec3(1.25,1.2,1.1):k>5.5?vec3(.36,.25,.19):k>1.5&&k<2.5?vec3(.5,.42,.36):k>.5&&k<1.5?vec3(.62,.58,.53):vec3(.44,.36,.3);}`;
// cards that give way to single leaves (leaves.js); plants of the floor (floor.js): colours without a picture, and room for whoever walks there
const CUTV=`\n#ifdef CUT\nvCut=aC.w>.5&&!(cell_<7.5&&uBare>.02)?distance((modelMatrix*instanceMatrix*vec4(aC.xyz,1.)).xyz,uEye):1e6;\n#endif\n`,CUTF=`
#ifdef CUT
if(uAll<.5&&vCut<uLeaf.y&&ign_<1.-smoothstep(uLeaf.x,uLeaf.y,vCut))discard;
#endif
#ifdef FLOOR
if(ign_>smoothstep(.2,.5,length(vViewPosition)))discard;
#endif`;
const PLAIN=`float al_=1.;if(vCell<24.5)lf=vec4(mix(vec3(.07,.13,.02),mix(vec3(.19,.33,.06),vec3(.29,.35,.09),fract(vR*5.3)),vShade.x*.9),1.);else if(vCell<25.5)lf=vec4(.12,.2,.05,1.);
else if(vCell<26.5){vec2 q=vA*2.-1.;float d=length(q),a=atan(q.y,q.x);al_=smoothstep(.02,-.05,d-.8-.2*abs(cos(a*6.5)));lf.rgb=d<.3?vec3(.85,.55,.03):vec3(.88,.88,.86)*(.75+.25*d);}
else if(vCell<27.5){vec2 q=vA*2.-1.,g=fract(q*3.6)-.5;al_=smoothstep(.02,-.05,length(q)-1.)*max(smoothstep(.34,.24,length(g)),0.);lf.rgb=vec3(.74,.76,.66);}
else lf=vec4(.36,.27,.13,1.);lf.a=al_;diffuseColor.rgb=lf.rgb*(vCell<25.5?uGrass:vec3(1.))*tint*2.;`;
const HEAD=`attribute vec4 aK;
#ifdef CUT
attribute vec4 aC;varying float vCut;
#endif
uniform vec4 uMe;varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;uniform float uT,uBare;uniform vec3 uEye;`;
// season, wind and the place in the atlas
const VERT=`float cell_=floor(aK.z*255.+.5);vCell=cell_>23.5?cell_:cell_>15.5?16.:cell_;
if(vCell<7.5&&uBare>.02)vCell=vCell<3.5?3.:7.;vec2 q_=aK.xy;vA=vCell>23.5?q_:vCell>15.5?vec2(q_.x*2.,q_.y*11.6):(vec2(mod(vCell,4.),3.-floor(vCell/4.))+mix(vec2(.006),vec2(.994),q_))/4.;
vec3 o_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vDist=distance(o_,uEye);vR=fract(dot(normalize(instanceMatrix[0].xyz),vec3(37.7,0.,91.3)));
vShade=vec3(aK.w,cell_>23.5?0.:cell_-16.,position.y*16.);`+CUTV;
const WIND=`{float h_=max(position.y*16.-1.2,0.),a_=uT*(1.1+vR*.5)+vR*40.+dot(position,vec3(7.,3.,9.));transformed.xz+=vec2(sin(a_),cos(a_*.83+1.))*h_*h_*(vCell>15.5?.00000:.000011)+vec2(sin(uT*.6+vR*9.),cos(uT*.5+vR*17.))*h_*h_*.000028;}
#ifdef FLOOR
{vec3 w_=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;float y_=position.y*16.;if(vCell<15.5||vCell>16.5){float a_=uT*1.9+w_.x*.9+w_.z*.7,g_=.4+.6*sin(uT*.5+w_.x*.13-w_.z*.11);transformed.xz+=vec2(sin(a_),cos(a_*1.3))*g_*y_*.0022;}
// what the player drives over or walks through is pressed down
float m_=smoothstep(uMe.w*.55,uMe.w,distance(w_.xz,uMe.xz));if(abs(w_.y-uMe.y)<2.&&vCell!=16.)transformed.y*=mix(.18,1.,m_);}
#endif
`;
const FADE=`float ign_=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(uAll<.5&&(ign_<1.-smoothstep(uIn.x,uIn.y,vDist)||ign_>=1.-smoothstep(uOut.x,uOut.y,vDist)))discard;`+CUTF;

// ---------- the pictures: for every kind AZ views around and three heights of the eye (level, 31 and 62 degrees). Two atlases, both weighted with
// how much of a pixel is covered: A holds the root of the colour, B the normal (right, up), the shade inside the crown and whether it is wood.
const VIEW=`const float AZ=AZ_,ROWS=3.,KN=7.;uniform float uRad[7],uMid[7];
vec4 seen(vec3 F,float a){float c=cos(a),s=sin(a);return vec4(atan(F.x*s+F.z*c,F.x*c-F.z*s)/6.2831853*AZ,clamp(asin(clamp(F.y,-1.,1.))/.541,0.,ROWS-1.),0.,0.);}`;
// where a tree and its card take turns, both lie nearly flat in depth, or the soft shade (light.js) would find holes between their points
const FLAT=(c,s,k)=>`#include <project_vertex>
{float zc_=-(viewMatrix*vec4(${c}+vec3(0.,6.35*${s},0.),1.)).z,k_=${k},z_=mix(gl_Position.w,zc_+(gl_Position.w-zc_)*.06,k_);if(k_>0.&&z_>1.)gl_Position.z=(projectionMatrix[3].z/z_-projectionMatrix[2].z)*gl_Position.w;}`;
const CARD=`attribute vec4 iP;attribute vec2 iQ;varying vec2 vB;flat varying vec3 vV;`;
// one corner of a card that looks at the eye (or at the sun, for the shadow)
const TURN=(F,gone)=>`float ta_=iQ.x,ts_=iP.w;vec3 o_=(modelMatrix*vec4(iP.xyz,1.)).xyz,tc_=o_+vec3(0.,uMid[int(iQ.y+.5)]*ts_,0.);float td_=distance(o_,uEye);
if(uAll<.5&&(${gone}))ts_=0.;ts_*=1.-smoothstep(uFar*.88,uFar*1.12,td_);vec3 F_=${F},R_=normalize(vec3(F_.z,1e-5,-F_.x)),U_=cross(F_,R_);R_=cross(U_,F_);
vec2 q_=position.xy;vB=q_*.5+.5;vV=vec3(seen(F_,ta_).xy,iQ.y);vec3 transformed=(R_*q_.x+U_*q_.y)*uRad[int(iQ.y+.5)]*ts_+tc_-vec3(modelMatrix[3]);`;
// where in the atlas: between two views the points of the picture go over from one to the other
const FIND=`vec2 card(vec2 uv,vec3 v,vec2 n){float a=floor(v.x)+step(n.x,smoothstep(.3,.7,fract(v.x))),e=floor(v.y)+step(n.y,smoothstep(.3,.7,fract(v.y)));
return(vec2(mod(a+AZ*2.,AZ),floor(v.z+.5)*ROWS+min(e,ROWS-1.))+clamp(uv,.004,.996))/vec2(AZ,KN*ROWS);}`;
function photos({renderer,G,C,touch,leaf,leafN,bark}){const AZ=touch?6:8,PX=touch?96:128,K=KINDS.length,big=4,shape=k=>G[k+(k=='fir'?0:1)],mid=[],rad=[];
 for(const k of KINDS){const P=shape(k).attributes.position.array;let lo=1e9,hi=-1e9,r=0;for(let i=1;i<P.length;i+=4){lo=min(lo,P[i]);hi=max(hi,P[i]);}for(let i=0;i<P.length;i+=4)r=max(r,hypot(P[i],P[i+1]-(lo+hi)/2,P[i+2]));mid.push((lo+hi)/2/32767*16);rad.push(r/32767*16*1.02);}
 const rt=[0,1].map(()=>{const r=new THREE.WebGLRenderTarget(AZ*PX,K*3*PX,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});r.texture.anisotropy=touch?1:4;return r;});
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,40),scene=new THREE.Scene(),side=new THREE.Scene(),flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1),mode={value:0},from={value:null},old=new THREE.Color();
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...SEASON,map:{value:leaf},tBark:{value:bark},mode},vertexShader:`attribute vec4 aK;varying vec2 vA;varying vec3 vShade,vN;flat varying float vCell;uniform float uBare;
void main(){float cell_=floor(aK.z*255.+.5);vCell=cell_>15.5?16.:cell_;if(vCell<7.5&&uBare>.02)vCell=vCell<3.5?3.:7.;vec2 q_=aK.xy;vA=vCell>15.5?vec2(q_.x*2.,q_.y*11.6):(vec2(mod(vCell,4.),3.-floor(vCell/4.))+mix(vec2(.006),vec2(.994),q_))/4.;
vShade=vec3(aK.w,cell_-16.,position.y*16.);vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vA;varying vec3 vShade,vN;flat varying float vCell;uniform sampler2D map,tBark;uniform int mode;const float vR=.5;BARK
void main(){bool wood=vCell>15.5;vec2 gx=dFdx(vA),gy=dFdy(vA);vec4 lf=wood?textureGrad(tBark,vA,gx,gy):textureGrad(map,vA,gx,gy);
if(wood){lf.rgb*=barkTone(vShade.y);if(vShade.y>4.5&&vShade.y<5.5)lf.rgb*=mix(1.,.2,smoothstep(.62,.7,fract(sin(floor(vShade.z*7.+sin(vA.x*6.283)*.4)*12.9+vR*50.)*437.5))*step(.35,vA.x*.5));}
else{vec2 px=vec2(textureSize(map,0));float mip=max(0.,.5*log2(max(dot(gx*px,gx*px),dot(gy*px,gy*px))));if(lf.a*(1.+mip*.2)<.36)discard;}
gl_FragColor=mode==0?vec4(sqrt(clamp(lf.rgb,0.,1.)),1.):vec4(normalize(vN).xy*.5+.5,vShade.x,wood?1.:0.);}`.replace('BARK',BARK)}),mesh=new THREE.Mesh(G.lime0,m);
 mesh.frustumCulled=false;scene.add(mesh);const copy=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{from},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D from;void main(){gl_FragColor=textureLod(from,v,${Math.log2(big).toFixed(1)});}`}));copy.frustumCulled=false;side.add(copy);
 for(const x of[m,copy.material])x.blending=THREE.NoBlending;
 return{rt,rad,mid,AZ,bare:null,
  // needed once at the start, and again when the leaves fall or come back
  take(){const bare=SEASON.uBare.value>.02;if(bare===this.bare)return;this.bare=bare;const was=renderer.getRenderTarget(),auto=renderer.autoClear,a=renderer.getClearAlpha();renderer.getClearColor(old);renderer.setClearColor(0,0);renderer.autoClear=false;
   const tmp=new THREE.WebGLRenderTarget(AZ*PX*big,3*PX*big,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
   KINDS.forEach((k,i)=>{mesh.geometry=shape(k);const r=rad[i]/16,y=mid[i]/16;cam.left=cam.bottom=-r;cam.right=cam.top=r;cam.near=.01;cam.far=4*r;cam.updateProjectionMatrix();
    for(const n of[0,1]){mode.value=n;tmp.scissorTest=false;tmp.viewport.set(0,0,tmp.width,tmp.height);renderer.setRenderTarget(tmp);renderer.clear();
     for(let e=0;e<3;e++)for(let j=0;j<AZ;j++){const u=j/AZ*Math.PI*2,h=e*.541;cam.position.set(cos(u)*cos(h)*2*r,y+sin(h)*2*r,sin(u)*cos(h)*2*r);cam.lookAt(0,y,0);tmp.viewport.set(j*PX*big,e*PX*big,PX*big,PX*big);renderer.setRenderTarget(tmp);renderer.render(scene,cam);}
     // three.js makes the smaller sizes when it leaves the target
     from.value=tmp.texture;rt[n].viewport.set(0,i*3*PX,AZ*PX,3*PX);renderer.setRenderTarget(rt[n]);renderer.render(side,flat);}});
   tmp.dispose();for(const q of rt)q.viewport.set(0,0,q.width,q.height);renderer.setRenderTarget(was);renderer.setClearColor(old,a);renderer.autoClear=auto;}};}

export async function createTrees({scene,renderer,sun,touch,T,H,road,bare,line,me}){const [head,bin,...pics]=await Promise.all([fetch(DIR+'trees.json?v=56').then(r=>r.json()),fetch(DIR+'trees.bin?v=56').then(r=>r.arrayBuffer()),...['leaves','leaves-n','bark','bark-n'].map(async(n,i)=>{const b=await(await fetch(DIR+n+'.webp?v=56')).blob(),s=touch?[1024,512,256,256][i]:0,o={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...(s?{resizeWidth:s,resizeHeight:s,resizeQuality:'high'}:{})};
  const t=new THREE.Texture(await createImageBitmap(b,o));t.flipY=false;t.colorSpace=i%2?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=i>1?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=touch?2:6;t.needsUpdate=true;t.onUpdate=()=>{t.image.close?.();t.onUpdate=null;};return t;})]);
 const [leaf,leafN,bark,barkN]=pics,G={};
 for(const h of head){if(!h.v)continue;let o=h.o;const n=h.v*4,P=new Int16Array(bin,o,n);o+=n*2;const N=new Int8Array(bin,o,n);o+=n;const K=new Uint8Array(bin,o,n);o+=n;const I=new Uint16Array(bin,o,h.i),g=new THREE.BufferGeometry(),kind=KINDS.indexOf(h.name.slice(0,-1));if(kind>=0)for(let i=2;i<n;i+=4)if(K[i]==16)K[i]=16+kind;
  g.setAttribute('position',new THREE.BufferAttribute(P,4,true));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('aK',new THREE.BufferAttribute(K,4,true));g.setIndex(new THREE.BufferAttribute(I,1));let r=0;for(let i=0;i<n;i+=4)r=max(r,hypot(P[i],P[i+1]-13000,P[i+2]));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,13000/32767,0),r/32767*1.02);G[h.name]=g;}
 const R0=touch?12:46,R1=touch?44:150,RU=touch?24:62,R2=touch?95:170,FAR=touch?520:900,CAP=[touch?4:64,touch?70:420,touch?260:900],SHADE=touch?260:700,BAND=[new THREE.Vector2(1e8,1e8+1),new THREE.Vector2(1e8,1e8+1),new THREE.Vector2(RU*.8,RU),new THREE.Vector2(1e8,1e8+1)],zero=new THREE.Vector2(-2,-1),none=new THREE.Vector2(1e9,1e9+1);
 const C={uT:{value:0},uEye:{value:new THREE.Vector3()},uAll:{value:0},tLN:{value:leafN},tBark:{value:bark},tBN:{value:barkN},uFar:{value:FAR},uSplit:{value:-1},uLeaf:{value:new THREE.Vector2(-1,-.5)},uMe:{value:new THREE.Vector4(0,-1e4,0,1)}};const album=photos({renderer,G,C,touch,leaf,leafN,bark});Object.assign(C,{uRad:{value:album.rad},uMid:{value:album.mid},tCA:{value:album.rt[0].texture},tCB:{value:album.rt[1].texture}});album.take();
 const shared=(s,In,Out)=>Object.assign(s.uniforms,SEASON,C,{uIn:{value:In},uOut:{value:Out}}),paint=(f,leaf)=>f
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+(leaf?`float ign_=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(ign_>=1.-smoothstep(uLeaf.x,uLeaf.y,vDist)||ign_>smoothstep(.18,.4,length(vViewPosition)))discard;`:FADE)).replace('#include <color_fragment>','')
   .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
 // light that comes through the leaves, strongest when one looks towards the sun
 if(!wood){float nl_=dot(normal,directLight.direction),bk_=pow(max(0.,dot(normalize(vViewPosition),-directLight.direction)),4.);reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.15,.55)*RECIPROCAL_PI*(.55*clamp(.25-nl_,0.,1.)+1.1*bk_)*vShade.x;}
#endif`).replace('#include <aomap_fragment>',`float ao_=vShade.x;if(vCell>9.5&&vCell<15.5||vCell>23.5)ao_=mix(.62,1.,ao_);reflectedLight.indirectDiffuse*=ao_;reflectedLight.directDiffuse*=mix(ao_,1.,.35);reflectedLight.indirectSpecular*=ao_*(wood?.4:.7);reflectedLight.directSpecular*=ao_*(wood?.3:.8);`);
 const material=(In,Out,key,defs)=>{const m=new THREE.MeshStandardMaterial({map:leaf,alphaTest:.36,side:THREE.DoubleSide,roughness:.72,envMapIntensity:.55});m.alphaToCoverage=true;if(defs)m.defines={...m.defines,...defs};m.onBeforeCompile=s=>{shared(s,In,Out);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <uv_vertex>','').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERT+WIND+'vUp=normal.y;');if(Out===BAND[3])s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uOut;').replace('#include <project_vertex>',FLAT('o_','length(instanceMatrix[1].xyz)*.0625','smoothstep(uOut.x*.86,uOut.x,vDist)'));
   s.fragmentShader=paint(s.fragmentShader).replace('#include <common>',`#include <common>
varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;
#ifdef CUT
varying float vCut;
#endif
${LOOK}uniform sampler2D tLN,tBark,tBN;
${BARK}`)
   .replace('#include <map_fragment>',`vec2 gx=dFdx(vA),gy=dFdy(vA);bool wood=vCell>15.5&&vCell<23.5;vec4 lf;
if(vCell>23.5){vec3 tint=diffuseColor.rgb;
 #ifdef USE_COLOR
 tint*=vColor;
 #endif
 #ifdef FLOOR
 ${PLAIN}
 #endif
}else if(wood){lf=textureGrad(tBark,vA,gx,gy);lf.a=1.;vec3 bt=barkTone(vShade.y);if(vShade.y>4.5&&vShade.y<5.5)bt*=mix(1.,.2,smoothstep(.62,.7,fract(sin(floor(vShade.z*7.+sin(vA.x*6.283)*.4)*12.9+vR*50.)*437.5))*step(.35,vA.x*.5));diffuseColor.rgb=lf.rgb*bt*mix(.8,1.2,vR);}
else{lf=textureGrad(map,vA,gx,gy);vec2 px=vec2(textureSize(map,0));float mip=max(0.,.5*log2(max(dot(gx*px,gx*px),dot(gy*px,gy*px))));lf.a=min(1.,lf.a*(1.+mip*.2));if(lf.a<.36)discard;
 vec3 tint=diffuseColor.rgb;
 #ifdef USE_COLOR
 tint*=vColor;
 #endif
 ${LEAVES}
 else if(vCell>9.5&&vCell<10.5||vCell>13.5)diffuseColor.rgb*=uGrass;
 else if(vCell>10.5&&vCell<11.5)diffuseColor.rgb=lf.rgb*.42;}
diffuseColor.a=lf.a;
#ifndef PRE
${SNOW}
#endif
`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
#ifdef PRE
gl_FragColor=vec4(0.,0.,0.,diffuseColor.a);return;
#endif`)
   .replace('#include <normal_fragment_begin>',`vec3 normal=normalize(vNormal);if(vCell<23.5){vec3 P1=dFdx(vViewPosition),P2=dFdy(vViewPosition);float dt_=gx.x*gy.y-gx.y*gy.x;vec3 T_=(P1*gy.y-P2*gx.y)*sign(dt_),B_=(P2*gx.x-P1*gy.x)*sign(dt_);vec3 n_=(wood?textureGrad(tBN,vA,gx,gy):textureGrad(tLN,vA,gx,gy)).xyz*2.-1.;normal=normalize(normal-(T_/max(length(T_),1e-7)*n_.x+B_/max(length(B_),1e-7)*n_.y)*(wood?1.1:.62));}vec3 nonPerturbedNormal=normal;`);};
  m.customProgramCacheKey=()=>'tree'+key;return m;};
 // the pictures in the distance: the same light as on the trees themselves, with what the atlas remembers
 const SEE=VIEW.replace('AZ_',album.AZ+'.');const card=new THREE.MeshStandardMaterial({map:album.rt[0].texture,alphaTest:.6,roughness:.72,envMapIntensity:.55});card.alphaToCoverage=true;card.onBeforeCompile=s=>{shared(s,BAND[3],none);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 iC;varying vec3 vT;varying float vR,vDist;varying vec3 vRt,vUt,vFt;uniform vec3 uEye;uniform float uAll,uFar;uniform vec2 uIn;'+CARD+SEE).replace('#include <uv_vertex>','')
   .replace('#include <beginnormal_vertex>',TURN('normalize(cameraPosition-tc_)','td_<uIn.x')+'vec3 objectNormal=F_;').replace('#include <begin_vertex>','vT=iC;vDist=td_;vR=fract(cos(ta_)*37.7-sin(ta_)*91.3);vRt=R_;vUt=U_;vFt=F_;').replace('#include <project_vertex>',FLAT('o_','ts_','1.'));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT,vRt,vUt,vFt;varying vec2 vB;flat varying vec3 vV;varying float vR,vDist;uniform sampler2D tCB;'+SEE+FIND+LOOK+'vec2 vA;vec3 vShade;float vCell,vUp;');
  s.fragmentShader=paint(s.fragmentShader).replace('#include <map_fragment>',`vec2 at_=card(vB,vV,vec2(fract(ign_*7.13+.37),fract(ign_*3.71+.11))),gx=dFdx(vB)/vec2(AZ,KN*ROWS),gy=dFdy(vB)/vec2(AZ,KN*ROWS);
vec4 lf=textureGrad(map,at_,gx,gy),cb=textureGrad(tCB,at_,gx,gy);if(lf.a<.02)discard;cb/=lf.a;lf.rgb/=lf.a;lf.rgb*=lf.rgb;float wd_=clamp(cb.a,0.,1.);bool wood=wd_>.5;vec2 px=vec2(textureSize(map,0));float mip=max(0.,.5*log2(max(dot(gx*px,gx*px),dot(gy*px,gy*px))));lf.a=min(1.,lf.a*(1.+mip*.1));
vec3 n_=vec3(cb.xy*2.-1.,0.);n_.z=sqrt(max(.02,1.-dot(n_.xy,n_.xy)));n_=normalize(vRt*n_.x+vUt*n_.y+vFt*n_.z);vUp=n_.y;vA=vB*3.;vShade=vec3(.86*clamp(cb.z,0.,1.),0.,0.);vCell=vV.z<2.5||abs(vV.z-5.)<.5?2.:9.;
vec3 bk_c=lf.rgb*mix(.8,1.2,vR),tint=diffuseColor.rgb*vT;LEAVES diffuseColor.rgb=mix(diffuseColor.rgb,bk_c,wd_);SNOW`.replace('LEAVES',LEAVES).replace('SNOW',SNOW))
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(n_,0.)).xyz);vec3 nonPerturbedNormal=normal;');};card.customProgramCacheKey=()=>'card';
 const mats=[material(zero,BAND[0],'n',{CUT:1}),material(BAND[0],BAND[1],'a'),material(BAND[1],BAND[3],'b'),material(zero,BAND[2],'a')];
 // the shadow is that of the simple tree, whatever is drawn
 const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leaf,alphaTest:.4,side:THREE.DoubleSide});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,SEASON,C);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <uv_vertex>','').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERT+WIND);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vA;flat varying float vCell;').replace('#include <map_fragment>','diffuseColor.a=vCell>15.5?1.:textureLod(map,vA,1.).a;');};dm.customProgramCacheKey=()=>'treeD';
 const cardD=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:album.rt[0].texture,alphaTest:.4,side:THREE.DoubleSide});cardD.onBeforeCompile=s=>{Object.assign(s.uniforms,C);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uEye;uniform float uAll,uFar,uSplit;'+CARD+SEE).replace('#include <uv_vertex>','').replace('#include <begin_vertex>',TURN('vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)','td_<uSplit'));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vB;flat varying vec3 vV;'+SEE+FIND).replace('#include <map_fragment>','diffuseColor.a=textureLod(map,card(vB,vV,vec2(.5)),0.).a;');};cardD.customProgramCacheKey=()=>'cardD';
 const near=new THREE.Group(),L=[[],[],[]],SH=[],UG=[],o=new THREE.Object3D(),M=new THREE.Matrix4(),col=new THREE.Color();near.matrixAutoUpdate=false;scene.add(near);
 const inst=(g,m,n,tinted)=>{const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tinted){q.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);q.instanceColor.setUsage(THREE.DynamicDrawUsage);}q.count=0;q.frustumCulled=false;q.receiveShadow=true;q.matrixAutoUpdate=false;near.add(q);return q;};
 // the nearest crowns are many layers deep: first only their depth is drawn, so that light is worked out for the foremost leaf alone
 const early=[[zero,BAND[0],'n',{CUT:1,PRE:1}],[BAND[0],BAND[1],'a',{PRE:1}]].map((a,l)=>{if(l&&!touch)return null;const m=material(a[0],a[1],a[2]+'P',a[3]);m.colorWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=.5;m.polygonOffsetUnits=2;return m;}),first=[];
 KINDS.forEach((k,i)=>{for(const l of[0,1,2])L[l].push(CAP[l]?inst(G[k+l],mats[l],CAP[l],true):null);
  for(const l of[0,1])if(early[l]&&L[l][i]){const a=L[l][i],p=new THREE.InstancedMesh(a.geometry,early[l],1);p.instanceMatrix=a.instanceMatrix;p.renderOrder=-9.5;p.frustumCulled=false;p.matrixAutoUpdate=false;p.visible=false;near.add(p);first.push([p,a]);}
  // only there for the shadow: in the picture itself it counts nothing
  const q=inst(G[k+2],mats[2],SHADE);let n=0;q.castShadow=true;q.customDepthMaterial=dm;q.onBeforeRender=()=>{n=q.count;q.count=0;};q.onAfterRender=()=>{q.count=n;};SH.push(q);});for(const k of[0,1,2])UG.push(inst(G['under'+k+(touch?1:0)],mats[3],touch?26:110,true));
 const ground=createFloor({G,touch,near,inst,T,H,road,C,bare,line,material:(In,Out,n)=>material(In,Out,'f'+n,n?{FLOOR:1}:{FLOOR:1,CUT:1})}),leaves=createLeaves({head,bin,touch,near,C,paint,LOOK,LEAVES,SNOW,BARK,shared:s=>shared(s,zero,none),G:Object.fromEntries([...KINDS.map(k=>k+'0'),...Object.keys(G).filter(n=>/^floor.*_0$/.test(n))].map(n=>[n,G[n]]))}),turn=new THREE.Vector3(),tone=[0,0,0];
 const tintOf=(k,r,a,i)=>{const t=TINT[k],b=.95+.42*hash(r,3),w=(hash(r,7)-.5)*.22;a[i]=t[0]*b*(1+w);a[i+1]=t[1]*b;a[i+2]=t[2]*b*(1-w);};
 const cam_=new THREE.Frustum(),PV=new THREE.Matrix4(),sp=new THREE.Sphere();let cand=[],wait=0,shown=[0,0,0,0];const sunF=new THREE.Frustum(),eyeAt=new THREE.Vector3(1e9,0,0);
 // the ground plants below one tree: where, which, and leaning with the slope; made once
 function below(t,c,i){let u=c.u[i];if(u!==undefined)return u;const x=c.m[i][0],z=c.m[i][2],y=c.m[i][1],X=t.ox+x,Z=t.oz+z,r=c.r[i],out=[],one=(k,dx,dz,s)=>{const a=X+dx,b=Z+dz,h=H(a,b),gx=(H(a+1.2,b)-H(a-1.2,b))/2.4,gz=(H(a,b+1.2)-H(a,b-1.2))/2.4;if(abs(gx)+abs(gz)>1.1||abs(h-y)>2.5)return;const w=r*6.28+k,ca=cos(w)*s*16,sa=sin(w)*s*16;out.push([k,new THREE.Matrix4().set(ca,0,sa,x+dx, ca*gx-sa*gz,s*16,sa*gx+ca*gz,h, -sa,0,ca,z+dz, 0,0,0,1)]);};
  const way=(a,b)=>{const q=road(a,b,y);return q?q.d:9;},d=way(X,Z);if(c.st[i])one(1,0,0,.9+.3*hash(r,4));return c.u[i]=out;}
 return{mats,near,C,album,ground,leaves,get shown(){return shown;},
  // all trees of a square; palm(i) says which of them are palms and drawn elsewhere
  plant(t,{lat,style,high,palm,add}){const A=t.o.trees,n=A.length/4,E=4,cs=t.ts/E,cells=[...Array(E*E)].map(()=>({m:[],k:[],r:[],st:[],u:[]})),park=t.o.parkTrees??n;
   for(let i=0;i<n;i++){if(palm(i))continue;const x=A[i*4],y=A[i*4+1],z=A[i*4+2],s=A[i*4+3],mix=mixOf(lat,style,y+high),st=i>=park,c=cells[min(E-1,floor(z/cs))*E+min(E-1,floor(x/cs))],r=hash(x,z);
    // along a street one kind, in a park small groups of the same
    const g=st?hash(floor((x+t.ox)/170),floor((z+t.oz)/170)+.5):hash(r,1)<.62?hash(floor(x/46)+3,floor(z/46)):hash(r,2);c.m.push([x,y-.06,z,s*(st?.86:1)*(.9+.2*hash(r,5)),i*2.4]);c.k.push(pick(mix[st?1:0],g));c.r.push(r);c.st.push(st);}
   t.wood=[];cells.forEach((c,ci)=>{if(!c.m.length)return;c.x=((ci%E)+.5)*cs;c.z=(floor(ci/E)+.5)*cs;c.half=cs/2;t.wood.push(c);c.M=[];});
   // one card for each tree, all of a square in one go
   const N=cells.reduce((a,c)=>a+c.m.length,0);if(!N)return;const P=new Float32Array(N*4),Q=new Float32Array(N*2),K=new Float32Array(N*3);let j=0,lo=1e9,hi=-1e9;
   for(const c of cells)c.m.forEach(([x,y,z,s,a],i)=>{P.set([x,y,z,s],j*4);Q.set([a%(2*Math.PI),c.k[i]],j*2);tintOf(c.k[i],c.r[i],K,j*3);lo=min(lo,y);hi=max(hi,y+14*s);j++;});
   const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('iQ',new THREE.InstancedBufferAttribute(Q,2));g.setAttribute('iC',new THREE.InstancedBufferAttribute(K,3));g.instanceCount=N;
   g.boundingSphere=new THREE.Sphere(new THREE.Vector3(t.ts/2,(lo+hi)/2,t.ts/2),hypot(t.ts*.72,(hi-lo)/2+4));const q=new THREE.Mesh(g,card);q.customDepthMaterial=cardD;q.castShadow=true;q.userData.cards=N;add(q);q.receiveShadow=false;},
  // simple: the reflections on the car see only the cards
  simple(on){C.uAll.value=on?1:0;near.visible=!on&&this.on;},on:true,
  update(cam,dt,on){C.uT.value=(C.uT.value+dt)%6000;const e=cam.position;C.uEye.value.copy(e);album.take();this.on=near.visible=on;if(!on){C.uLeaf.value.set(-1,-.5);for(const i of[0,1,3])BAND[i].set(-2,-1);C.uSplit.value=-1;return;}
   if((wait-=dt)<0||eyeAt.distanceTo(e)>3){wait=.25;eyeAt.copy(e);cand=[];const R=R2+7;for(const t of T.values()){if(!t.wood||!t.m)continue;const x=e.x-t.ox,z=e.z-t.oz;for(const c of t.wood){if(abs(c.x-x)>c.half+R||abs(c.z-z)>c.half+R)continue;for(let i=0;i<c.m.length;i++){const p=c.m[i],d=hypot(p[0]-x,p[1]-e.y,p[2]-z);if(d<R)cand.push([d,t,c,i]);}}}cand.sort((a,b)=>a[0]-b[0]);
    const lim=(r,cap,b)=>{const far=cand.length>cap?min(r,cand[cap][0]-3):r;b.set(max(0,far*.82),max(.1,far));};if(CAP[0])lim(R0,CAP[0],BAND[0]);else BAND[0].set(-2,-1);lim(R1,CAP[0]+CAP[1],BAND[1]);lim(R2,CAP[1]+CAP[2],BAND[3]);C.uSplit.value=BAND[3].y;}
   cam.updateMatrixWorld();cam_.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const l of L)for(const q of l)if(q)q.count=0;for(const q of UG)q.count=0;for(const q of SH)q.count=0;sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);sunF.copy(sun.shadow.getFrustum());
   const B=[BAND[0],BAND[1],BAND[3]],quick=me?.()??1,cut=SEASON.uBare.value>.02;leaves.begin(max(0,BAND[0].x),quick);const mat=(t,c,i)=>{let m=c.M[i];if(!m){const[x,y,z,s,a]=c.m[i];o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(s*16);o.updateMatrix();m=c.M[i]=o.matrix.clone();}M.copy(m);M.elements[12]+=t.ox;M.elements[14]+=t.oz;return M;};
   for(const[,t,c,i]of cand){if(T.get(t.k)!=t)continue;const p=c.m[i],x=p[0]+t.ox,z=p[2]+t.oz,d=hypot(x-e.x,p[1]-e.y,z-e.z);sp.center.set(x,p[1]+5.5*p[3],z);sp.radius=8*p[3];const k=c.k[i];if(d<B[2].y&&SH[k].count<SHADE&&sunF.intersectsSphere(sp)){const q=SH[k];q.setMatrixAt(q.count++,mat(t,c,i));}if(!cam_.intersectsSphere(sp))continue;
    for(const l of[0,1,2]){const q=L[l][k];if(!q||q.count>=CAP[l]||l&&d<B[l-1].x||d>B[l].y)continue;q.setMatrixAt(q.count,mat(t,c,i));tintOf(k,c.r[i],q.instanceColor.array,q.count*3);q.count++;}
    if(d<leaves.R+9*p[3]){const m=mat(t,c,i);turn.set(m.elements[0],m.elements[1],m.elements[2]).normalize();const a=[0,0,0];tintOf(k,c.r[i],a,0);leaves.take(m.clone(),leaves.set[KINDS[k]+'0'],e,cut,cam_,a,fr(turn.x*37.7+turn.z*91.3),k,1);}
    if(d<RU)for(const[u,m]of below(t,c,i)){const q=UG[u];if(q.count>=q.instanceMatrix.count)continue;M.copy(m);M.elements[12]+=t.ox;M.elements[14]+=t.oz;q.setMatrixAt(q.count,M);const g=.85+.3*c.r[i],a=q.instanceColor.array,j=q.count*3;a[j]=.5*g;a[j+1]=.52*g;a[j+2]=.36*g;q.count++;}}
   ground.update(e,cam_,quick,leaves,cut);leaves.end(C.uT.value);
   shown=[0,0,0,0];for(const[i,l]of[...L,UG,SH].entries())for(const q of l)if(q){q.visible=q.count>0;if(i<4)shown[i]+=q.count;if(q.count)for(const a of[q.instanceMatrix,q.instanceColor])if(a){a.clearUpdateRanges();a.addUpdateRange(0,q.count*a.itemSize);a.needsUpdate=true;}}for(const[p,a]of first){p.count=a.count;p.visible=a.visible;}}};}
