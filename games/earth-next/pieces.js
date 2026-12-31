// Houses put together from real parts (v50): windows that sit in real openings, mouldings, doors, shutters, railings, shop fronts. The parts
// are made in Blender (tools/pieces/pieces.py) and used again and again in every city; RULES says which part goes where for each kind of front.
// The wall itself opens up near the player: its material (openings()) leaves out the painting and cuts the holes, but only as far as parts
// stand ready all around (uCut), so there is never a hole without its window. Beyond that, and on phones, the paintings and fronts.js remain.
import * as THREE from 'three';
import {snowy} from './sky.js?v=57';
import {relief,close,AGE} from './scans.js?v=57';
import {FRONT_N,KINDS} from './fronts.js?v=57';
import {createRooms,opened} from './rooms.js?v=57';
const {floor,min,max,hypot,round,abs,ceil}=Math,hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-floor(s);};
const GF=3.7,lin=h=>new THREE.Color(h).toArray();
// ---------- openings: for each kind of front the hole in every one of the 16 cells of its painting (4 columns, 4 rows from the top), in 256ths:
// left, right, top, bottom. The painters in looks.js and local.js put their windows into the same places.
const all=(a)=>Array(16).fill(a),each=f=>Array.from({length:16},(_,i)=>f(i%4,floor(i/4),i));
const shutB=i=>i*7%5<3,archK=(c,f)=>(c+f%2+f)%2;
const BRICK=1,LAP=2,TILE=3,RUST=4,PANEL=5;
export const KIND={
 A:{op:all([74,182,56,224]),base:'#ece6dd'},B:{op:each((c,f,i)=>shutB(i)?[84,172,62,198]:[76,180,62,198]),base:'#ece6dd'},C:{op:all([76,180,62,198]),base:'#aa7460',pat:BRICK},
 D:{op:all([12,244,44,186]),base:'#d8d4cf',pat:PANEL},F:{op:all([80,176,44,240]),base:'#ece1cb'},I:{op:all([89,167,66,202]),base:'#ebe4d8'},G:{op:all([82,174,64,202]),base:'#967452',pat:BRICK},
 N:{op:all([82,174,56,202]),base:'#964e3c',pat:BRICK},W:{op:all([80,176,58,198]),base:'#f2f0ea',pat:LAP},X:{op:all([90,166,74,176]),base:'#ebe4d8'},
 V:{op:each(c=>c%2?[88,168,56,198]:null),base:'#f0ede6',pat:LAP},K:{op:each((c,f)=>archK(c,f)?[97,159,72,196]:[101,155,86,178]),base:'#ebe4d8'},
 J:{op:each((c,f)=>(c+f%2)%4<2?[20,236,44,210]:[72,184,78,178]),base:'#dedad3',pat:TILE},T:{op:all([28,150,50,190]),base:'#ebe4d8'},
 // the ground floor of homes: one row of four, the second one is the door
 H:{op:each(c=>c==1?[76,180,58,256]:[78,178,58,194]),base:'#cbbfb3',pat:RUST,rows:1,met:[16.8,3.7]}};
export const cut={uCut:{value:0}};
export function openings(m,k){if(k=='S')return opened(m);const K=KIND[k];if(!K)return m;const o=m.onBeforeCompile,B=K.pat==BRICK,U={...cut,uOp:{value:K.op.map(r=>new THREE.Vector4(...(r||[-9,-9,-9,-9])))},uBase:{value:new THREE.Vector3(...lin(K.base))},uMet:{value:new THREE.Vector2(...(K.met||[12.4,12.8]))},tH:{value:close(B?'hi/brick':'hi/plaster')},tHN:{value:relief(B?'hi/brick-n':'hi/plaster-n')}},key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);Object.assign(s.uniforms,U);const had=s.fragmentShader.includes('vec3 aged(');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uOp[16];uniform vec3 uBase;uniform float uCut;uniform vec2 uMet;uniform sampler2D tH,tHN;float pc_=0.;vec2 mP,mS=vec2(0.);vec4 oP;'+(had?'':AGE)+`
float jn(float x,float gap,float w,out float s){float f=max(fwidth(x),1e-4),q=(fract(x/gap+.5)-.5)*gap;s=sign(q)*smoothstep(w*2.,w*.6,abs(q))*smoothstep(0.,w*.5,abs(q))*clamp(w/f,0.,1.);return(1.-smoothstep(w-f*.5,w+f*.5,abs(q)))*clamp(2.*w/f,0.,1.);}`)
  .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 bool strip_=vMapUv.x>63.9;pc_=strip_||vMapUv.x>31.9&&length(vViewPosition)<uCut?1.:0.;vec2 cU=vMapUv*vec2(4.,${K.rows?'.9999':'4.'}),cP=vec2(fract(cU.x),1.-fract(cU.y))*256.;mP=vMapUv*uMet;
 if(pc_>.5&&!strip_){oP=uOp[int(mod(floor(cU.x),4.))+4*(3-int(mod(floor(cU.y),4.)))];if(cP.x>oP.x&&cP.x<oP.y&&cP.y>oP.z&&cP.y<oP.w)discard;}else oP=vec4(-9.);`)
  .replace('#include <color_fragment>',`#include <color_fragment>
 vec2 hX=dFdx(mP)/${B?'2.5':'2.2'},hY=dFdy(mP)/${B?'2.5':'2.2'},hU=mP/${B?'2.5':'2.2'};if(pc_>.5){vec3 c=uBase*vColor.rgb,h=textureGrad(tH,hU,hX,hY).rgb*2.;c*=pow(h,vec3(${B?'2.2':'1.5'}));
  ${K.pat==RUST?`float r_=floor(mP.y/.46+.5),a,b;float j=jn(mP.y,.46,.016,a);float row=floor(mP.y/.46);j=max(j,jn(mP.x+mod(row,2.)*.7,1.4,.014,b)*1.);mS+=vec2(b,a)*.8;c*=(1.-.55*j)*(.92+.16*fract(sin(dot(vec2(floor((mP.x+mod(row,2.)*.7)/1.4+.5),row),vec2(12.98,78.2)))*43758.5));`
   :K.pat==LAP?`float y_=fract(mP.y/.175),w_=fwidth(mP.y/.175),k_=clamp(.35/w_,0.,1.);c*=1.-.6*k_*(1.-smoothstep(.0,.09+w_,1.-y_));mS.y-=.13*k_;`
   :K.pat==TILE?`float a,b;float j=max(jn(mP.y,.06,.003,a),jn(mP.x,.12,.003,b));c*=(1.-.4*j)*(.95+.1*fract(sin(dot(floor(mP/vec2(.12,.06)+.5),vec2(12.98,78.2)))*43758.5));mS+=vec2(b,a)*.35;`
   :K.pat==PANEL?`float a,b;float j=max(jn(mP.y+.525,3.2,.012,a),jn(mP.x,3.1,.012,b));c*=1.-.6*j;mS+=vec2(b,a)*.6;`:''}
  c=aged(c,vec2(mP.x,mP.y)/12.4,.85,vColor.rgb);
  // rain runs down from the ends of the sills
  if(oP.x>0.){float u_=cP.y-oP.w,e_=min(abs(cP.x-oP.x+8.),abs(cP.x-oP.y-8.));if(u_>0.)c*=1.-.34*exp(-u_*.022)*smoothstep(20.,3.,e_)*smoothstep(.25,.7,vN(vec2(cP.x*.35,cP.y*.012+cU.x)));}
  diffuseColor.rgb=c;}`)
  .replace('/*pc*/','bare*=1.-pc_;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(pc_>.5)roughnessFactor=.88;')
  .replace('mapN.xy=mapN.xy*normalScale','mapN.xy=mapN.xy*normalScale*(1.-pc_)').replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps)
  .replace('mapN.xy *= normalScale;','mapN.xy*=normalScale*(1.-pc_);').replace('normal = normalize( tbn * mapN );',`if(pc_>.5){mapN=textureGrad(tHN,hU,hX,hY).xyz*2.-1.;mapN.xy=mapN.xy*${B?'1.1':'1.5'}+mS;}normal = normalize( tbn * mapN );`)
  .replace('#include <lights_physical_fragment>','if(pc_>.5)totalEmissiveRadiance*=0.;\n#include <lights_physical_fragment>');};
 m.customProgramCacheKey=()=>key+'|op'+(K.pat||0)+(K.rows||'')+k;return m;}

// ---------- the parts
const STRIDE=18,got={};
async function load(){const r=await fetch(new URL('pieces/pieces.bin?v=57',import.meta.url));if(!r.ok)throw Error('pieces');const b=await r.arrayBuffer(),l=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),O=l+4,A=(C,[o,k])=>new C(b,O+o,k),S=H.meta.size,G={};
 for(const k in H){if(k=='meta')continue;const q=H[k],[W,h]=S[k.replace('-','')],p=A(Uint16Array,q.p),n=p.length/3,P=new Float32Array(p.length),E=new Float32Array(n*2),g=new THREE.InstancedBufferGeometry();for(let i=0;i<p.length;i++)P[i]=q.lo[i%3]+p[i]/65535*q.d[i%3];
  // how much of a change in size each corner follows: those at an edge all of it
  for(let i=0;i<n;i++){E[i*2]=max(-1,min(1,P[i*3]/(W/2)));E[i*2+1]=h?max(0,min(1,P[i*3+1]/h)):0;}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(A(Int8Array,q.n).slice(),4,true));g.setAttribute('aV',new THREE.BufferAttribute(A(Uint8Array,q.c).slice(),4,true));g.setAttribute('aX',new THREE.BufferAttribute(A(Uint8Array,q.x).slice(),4,true));g.setAttribute('aE',new THREE.BufferAttribute(E,2));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t).slice(),1));g.instanceCount=0;got[k]={g,W,H:h};}return got;}
const HEAD='attribute vec4 aP,aD,aX;attribute vec4 aS;attribute vec3 aA,aB;attribute vec2 aE;';
const SHAPE='vec3 dA=vec3(aD.x,0.,aD.y),dN=vec3(-aD.y,0.,aD.x),pL=vec3(position.x+aE.x*aS.x*.5,position.y+aE.y*aS.y,position.z*aS.z);';
const PLACE='vec3 transformed=aP.xyz+dA*pL.x+vec3(0.,pL.y,0.)+dN*(pL.z+aD.z);';
// what is behind a window: a room with walls, a lamp, furniture in outline, curtains or blinds. vL is the place on the window, vE the line of sight
const ROOM=`
float rh(float n){return fract(sin(n*91.7+1.3)*43758.55);}
vec3 inside(vec3 p,vec3 e,vec2 sz,float s,out float cloth,out float near_){vec3 d=normalize(e);d.z=min(d.z,-.02);float r1=rh(s),r2=rh(s+2.),r3=rh(s+5.),r4=rh(s+8.);
 vec2 X=vec2(-sz.x*.5-.4-1.3*r1,sz.x*.5+.4+1.3*r2);float y0=-min(.8,sz.y*.45),y1=sz.y+.3,D=-3.2-1.6*r3;
 float tx=((d.x>0.?X.y:X.x)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?y1:y0)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=(D-p.z)/d.z,t=min(min(tx,ty),tz);vec3 q=p+d*t;
 vec3 wall=mix(mix(vec3(.62,.56,.47),vec3(.42,.48,.46),step(.5,r1)),mix(vec3(.58,.36,.28),vec3(.66,.64,.6),step(.4,r4)),step(.55,r2)),c;
 if(t==ty)c=d.y>0.?vec3(.72,.7,.66):vec3(.24,.14,.075)*(.8+.35*step(.5,fract(q.x*3.5)));
 else{c=wall;vec2 w=t==tz?vec2(q.x,q.y-y0):vec2(q.z,q.y-y0);float i=floor(w.x/1.1),f=fract(w.x/1.1)*1.1,g=rh(i+s*3.);
  if(g<.35&&w.y>1.25&&w.y<1.95&&f>.2&&f<.85)c=mix(vec3(.08),mix(vec3(.5,.4,.25),vec3(.2,.3,.4),rh(i+s)),step(.24,f)*step(f,.81)*step(1.29,w.y)*step(w.y,1.91));
  else if(g>.62&&w.y<2.05){float b=floor(w.y/.34),h=fract(w.y/.34),x=floor(f*22.);c=vec3(.16,.09,.05);if(h>.1&&h<.55+.35*rh(x+b*7.+i))c=.55*mix(vec3(.5,.2,.12),vec3(.2,.3,.36),rh(x*3.+b+i))+.12;}
  else if(w.y<.85&&g>.35)c=mix(vec3(.2,.13,.09),vec3(.3,.3,.33),rh(i))*(.7+.3*step(.1,w.y));if(w.y<.09)c=vec3(.6);}
 near_=exp(q.z*.42);c*=.45+.55*smoothstep(0.,.5,min(min(q.x-X.x,X.y-q.x),q.z-D));
 // the lamp under the ceiling
 vec3 L=vec3((X.x+X.y)*.5,y1-.55,D*.5);float k=max(0.,dot(L-p,d));float bulb=k<t?smoothstep(.2,.17,length((L-p-d*k)*vec3(1.,1.3,1.))):0.;c*=.35+1.1/(.6+dot(q-L,q-L)*.55);cloth=0.;
 // curtains on both sides, a blind, or nothing
 float tc=(-.3-p.z)/d.z;vec3 v=p+d*tc;float px_=length(fwidth(v)),fold=.72+.28*sin(v.x*46.+3.*sin(v.x*9.+s))*smoothstep(.05,.015,px_);
 if(r4<.62){float w=sz.x*(.12+.24*r3),e_=sz.x*.5-abs(v.x);float o=smoothstep(w+.02,w-.02,e_+.03*sin(v.y*2.+s));vec3 cc=mix(vec3(.72,.69,.62),mix(vec3(.45,.16,.12),vec3(.2,.28,.3),step(.5,r1)),step(.72,r2))*fold;c=mix(c,cc,o*.94);cloth=o;if(r1<.45){float n=.55*(1.-o);c=mix(c,vec3(.78,.77,.73)*(.8+.2*sin(v.x*70.)*smoothstep(.03,.01,px_)),n);cloth=max(cloth,n);}}
 else if(r4<.8){float o=step(sz.y*(.25+.6*r3),v.y),sl=smoothstep(.2,.45,abs(fract(v.y/.05)-.5));c=mix(c,vec3(.68,.67,.63)*(.6+.4*sl),o*.95);cloth=o;}
 c+=bulb*vec3(5.,3.8,2.2)*(1.-cloth*.8);return c;}`;
export function createPieces({scene,T,glow,sight,light,sun}){const inn=createRooms({scene,T,sight,light});const R=150,FULL=46,CELL=24,PER=26000,cells=new Map(),pools=new Map();let total=0,wait=0,ready=false,first=true,seen='',room=0;
 const m=new THREE.MeshStandardMaterial({roughness:.8,envMapIntensity:1});m.name='pieces';const u={...cut,uIn:{value:new THREE.Color()},uGlow:glow,tH:{value:close('hi/plaster')}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD+'attribute vec4 aV;varying vec4 vV,vK;varying vec3 vL,vE;flat varying vec3 vA,vB,vZ;')
   .replace('#include <beginnormal_vertex>',SHAPE+'vec3 objectNormal=dA*normal.x+vec3(0.,normal.y,0.)+dN*normal.z;')
   .replace('#include <begin_vertex>',PLACE+'vV=aV;vK=aX;vL=vec3(pL.xy,pL.z);vA=aA;vB=aB;vZ=vec3(aS.w,aP.w,aD.w);{vec3 w_=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;vE=vec3(dot(w_,dA),w_.y,dot(w_,dN));}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vV,vK;varying vec3 vL,vE;flat varying vec3 vA,vB,vZ;uniform float uCut,uGlow;uniform vec3 uIn;uniform sampler2D tH;float glass_=0.,cloth_,near_;vec3 in_=vec3(0.);'+ROOM)
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length(vViewPosition)>uCut)discard;')
   .replace('#include <color_fragment>',`vec3 own=vV.rgb*vV.rgb;float t_=vK.z;vec3 g_=texture2D(tH,abs(normalize(cross(dFdx(vL),dFdy(vL))).x)>.6?vL.zy*.6:vL.xy*.6+vZ.y).rgb*2.;
  diffuseColor.rgb=own*(t_>.75?vA*mix(vec3(1.),g_,.85):t_>.25?vB*mix(vec3(1.),g_,.25):vec3(1.));glass_=step(.9,vK.w);
  if(glass_>.5){in_=inside(vL,vE,vec2(vZ.x,vZ.z),vZ.y*57.,cloth_,near_);diffuseColor.rgb=vec3(.012);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vK.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vK.y;')
   // old panes are never quite even
   .replace('#include <normal_fragment_maps>','if(glass_>.5){vec3 up_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),si_=cross(up_,normal);normal=normalize(normal+(si_*sin(vL.x*5.+vZ.y*40.+vL.y*2.)+up_*sin(vL.y*4.3+vZ.y*70.))*.006+si_*(fract(vZ.y*13.)-.5)*.02);}')
   .replace('#include <emissivemap_fragment>',`if(glass_>.5){float on_=step(fract(vZ.y*7.31),.44);vec3 warm=mix(vec3(1.,.62,.3),vec3(1.,.8,.55),fract(vZ.y*3.7));totalEmissiveRadiance+=in_*(uIn*mix(near_,1.6,cloth_)+warm*on_*uGlow*mix(1.,.75,cloth_));}else if(vK.w>.5)totalEmissiveRadiance+=own*uGlow*3.;`)
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nif(glass_>.5)material.specularColor=vec3(.085);')
   .replace('#include <aomap_fragment>',`float ao_=vV.a;reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=glass_>.5?1.:ao_;reflectedLight.directDiffuse*=mix(.6,1.,ao_);
  // the houses across the street, mirrored in the panes
  if(glass_>.5){vec3 rW=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float az=atan(rW.z,rW.x)*7.+vZ.y,el=rW.y/max(.05,length(rW.xz)),i0=floor(az),hS=.38+.4*rh(i0*3.1)-.012*cameraPosition.y*0.;float o=1.-smoothstep(hS-.02,hS+.02,el);vec2 w_=abs(fract(vec2(az*4.,el*7.))-.5);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,reflectedLight.indirectSpecular*mix(vec3(.5,.43,.36),vec3(.34,.33,.33),rh(i0))*(1.-.45*mix(smoothstep(.3,.24,max(w_.x,w_.y)),.35,smoothstep(.1,.4,max(fwidth(el)*7.,fwidth(az)*4.)))),o*.85);}`);};
 m.customProgramCacheKey=()=>'pieces';snowy(m,'piecesS');
 const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <begin_vertex>',SHAPE+PLACE);};dm.customProgramCacheKey=()=>'piecesD';
 load().then(()=>{early();ready=true;}).catch(e=>console.warn('pieces',e));

 // ---------- the rules: all parts of one front
 function dress(F,k,out,ox,oz){const a=F.subarray(k,k+FRONT_N),[ax,az,ex,ez,y0,ys,top,kn,uo,vo,n,gk,gy,rnd]=a,FL=a[17],l=hypot(ax-ex,az-ez),dx=(ax-ex)/l,dz=(az-ez)/l,k_=KINDS[kn],Q=KIND[k_],w=l/n,col=[a[14],a[15],a[16]];
  const mul=(a,b)=>a.map((v,i)=>v*(b[i]??b)),lift=(c,k,t=[.66,.62,.55])=>c.map((v,i)=>v+(t[i]-v)*k),wall=mul(col,lin(Q.base)),own=/[CGN]/.test(k_),trim=own?[.55,.5,.42]:lift(wall,.55),r=i=>hash(rnd*7.3,i),pick=(L,i)=>L[floor(r(i)*L.length)];
  const white=pick([[.72,.71,.67],[.66,.63,.55],[.72,.71,.67],[.12,.07,.045],[.1,.13,.11]],1),shutC=pick([[.05,.12,.075],[.1,.045,.03],[.04,.075,.12],[.15,.045,.035],[.2,.24,.22],[.42,.4,.35]],2),doorC=pick([[.03,.075,.05],[.12,.035,.02],[.14,.075,.035],[.025,.045,.085],[.05,.05,.055],[.2,.13,.07]],3),stone=[.42,.39,.34];
  // a part with its foot at x along the wall and y above the sea; W and H are the size it should have
  const put=(p,x,y,W,H,{off=0,D=1,c=trim,s=white,sd=0,turn=0,room=0}={})=>{const g=got[p];if(!g)return;W??=g.W;H??=g.H;let L=out[p];L??=out[p]=[];const X=turn?turn*-dz:dx,Z=turn?turn*dx:dz;L.push(ex+ox*0+dx*x,y,ez+dz*x,hash(rnd*97+x*1.7,y),X,Z,off,H,W-g.W,g.H?H-g.H:0,D,W,c[0],c[1],c[2],s[0],s[1],s[2]);};
  const floors=max(0,round((top-y0)/FL)),r2=r(4),r3=r(5);
  // a railing in pieces of about a metre
  const rail=(x0,x1,y,off,o)=>{const c=max(1,round((x1-x0)/1.05)),W=(x1-x0)/c;for(let i=0;i<c;i++)put(o?.part||'railing',x0+W*(i+.5),y,W,.98,{off,...o});};
  const side=(x,y,d,o)=>{const g=got.railing,L=out.railing??=[],c=max(1,round(d/1.05)),W=d/c;for(let i=0;i<c;i++){const z=W*(i+.5);L.push(ex+dx*x-dz*z,y,ez+dz*x+dx*z,.5,-dz,dx,0,.98,W-g.W,0,1,W,1,1,1,1,1,1);}};
  const balcony=(x0,x1,y,D,style,c=trim)=>{const W=x1-x0;put('slab',(x0+x1)/2,y,W,null,{D,c});for(let i=0,k=max(2,round(W/1.7));i<k;i++)put('bracket',x0+.2+(W-.4)*i/(k-1),y-.17,.16,D>1.2?.6:.42,{D:min(1.3,D),c});
   if(style){rail(x0+.02,x1-.02,y,D-.06);side(x0+.05,y,D-.07);side(x1-.05,y,D-.07);}else{put('board',(x0+x1)/2,y,W,.92,{off:D-.05,c:lift(c,.2)});put('string',(x0+x1)/2,y+1.0,W,null,{off:D-.05,D:.6,c});for(const s of[x0+.03,x1-.03])for(let z=0,k=ceil(D/.5);z<k;z++){const L=out.board??=[],q=(D-.07)/k;L.push(ex+dx*s-dz*q*(z+.5),y,ez+dz*s+dx*q*(z+.5),.5,-dz,dx,0,.92,q-1,.92-1,1,q,...lift(c,.2),1,1,1);}}
   if(hash(rnd*31+x0,y)<.55)for(let i=0,k=max(1,floor(W/1.3));i<k;i++)put('planter',x0+W*(i+.5)/k,y+.72,1,null,{off:D-.06});};
  const mid=/[ABCD]/.test(k_)&&l>7&&floors>1&&r2<(k_=='D'?.4:.5),pair=r3<.45,cN=floor(r(6)*max(1,n-(pair?1:0)));
  const head=['stucco_g','stucco','stucco_a'][floor(r(7)*3)],flower=r(8)<.35;
  for(let q=0;q<floors;q++){const yb=y0+q*FL,f=3-(((round(vo*4)+q)%4)+4)%4,Y=p=>yb+FL*(1-p/256);
   // what runs along the whole front
   if(k_=='A'){if(q)put('string',l/2,yb+.02,l,null,{c:trim});}else if(k_=='F'){if(q)put('string',l/2,yb,l,null,{D:.8,c:trim});}else if(k_=='D')put('string',l/2,Y(212),l,null,{D:1.6,c:lift(wall,.25)});else if(k_=='B'&&q==0&&r3<.6)put('string',l/2,yb,l,null,{D:.7,c:trim});else if(own&&q&&r2<.5)put('string',l/2,yb-.05,l,null,{D:.6,c:trim});
   if(k_=='X')for(const p of[8,248])put('beam',l/2,Y(p),l,.2,{c:[.075,.04,.024]});
   const long=k_=='F'&&(f==1||f==3)&&l>2.6;if(long)balcony(.08,l-.08,Y(243),.8,1);
   if(/[AF]/.test(k_)&&l>5&&hash(rnd,9)<.6)for(const x of[.26,l-.26])for(let i=0,c=round(FL/.4);i<c;i++)put('quoin',x,yb+FL*i/c,i%2?.5:.36,FL/c,{c:trim});
   for(let j=0;j<n;j++){const c=(round(uo*4)+j)%4,i=f*4+c,O=Q.op[i],X=p=>(j+p/256)*w;
    if(O){var x=(X(O[0])+X(O[1]))/2,W=X(O[1])-X(O[0]),y=Y(O[3]),H=Y(O[2])-y;}
    const win=(p,s=white)=>put(p,x,y,W,H,{c:wall,s}),sur=(p,o)=>put(p,x,y,W,H,o),leaf=(p,ww=.46)=>{const d=W*ww;for(const s of[-1,1])put('shutter',x+s*(W/2+d/2+.03),y-.02,d,H+.04,{c:shutC,off:.0});};
    const bal=mid&&q>0&&(pair?j==cN||j==cN+1:j==cN);
    if(bal&&(!pair||j==cN)){const D=k_=='D'?1.35:1.05;balcony(X(pair?26:-4),X(pair?486:260),yb+.12,D,r3*7%1<.62?1:0,k_=='A'?trim:lift(wall,.35));}
    if(k_=='A'){win('tall');sur(q==floors-1&&floors>2||q==0&&floors>3?'stucco':(f+c)%2?head:'stucco');}
    else if(k_=='B'){win(W>1.4*w/3.1?'casement':'casement');const s=shutB(i);sur(r2>.3||s?'band_w':'mould');if(s&&!bal)leaf();if(flower&&!bal&&(i*5+q)%3)put('planter',x,y+.02,W*1.02,null,{off:-.02});}
    else if(k_=='C'){win('casement');sur('brick_w',{c:wall});}
    else if(k_=='F'){win('french');sur(q<2?'stone_w':'mould');if(!long)rail(x-W/2-.04,x+W/2+.04,y-.05,.13);}
    else if(k_=='I'){const o=((c+f%2)*5+f)%4;win('casement');sur('band_w');if(o==1)for(const s of[-1,1])put('shutter',x+s*W/4,y,W/2-.01,H,{c:shutC,off:-.07});else leaf();if(o==2)balcony(X(36),X(220),Y(219),.75,1);if(o==3)put('planter',x,y,W,null,{});}
    else if(k_=='G'){win('sash6',[.74,.73,.7]);sur('brick_w',{c:wall});}
    else if(k_=='N'){win('sash',r2<.5?[.05,.06,.055]:[.6,.58,.52]);sur('brick_w',{c:wall});if((c==1||c==2)&&q>=0&&r3<.7){const L=c==1,x0=X(L?44:0),x1=X(L?256:212);put('slab',(x0+x1)/2,Y(219),x1-x0,null,{D:1.05,c:[.02,.02,.022]});rail(x0,x1,Y(219),1.02);side(L?x0:x1,Y(219),1.02);}}
    else if(k_=='W'){win('sash',[.75,.74,.71]);sur('band_w',{c:[.74,.73,.7]});if(r3<.4)leaf(0,.36);}
    else if(k_=='X'){win('bars');sur('band_w',{c:[.075,.04,.024]});for(const p of[8,248])put('board',X(p),yb,.17,FL,{c:[.075,.04,.024]});for(const p of[76,180])put('board',X(p),yb,.13,FL,{c:[.075,.04,.024]});for(const p of[62,190])put('beam',X(p==62?128:128),Y(p),w*.42,.13,{c:[.075,.04,.024]});for(const p of[42,216])put('beam',X(p),Y(122),w*.26,.13,{c:[.075,.04,.024]});if(flower)put('planter',x,y-.02,W,null,{});}
    else if(k_=='D'){win('modern',r2<.5?[.08,.085,.09]:[.5,.52,.54]);}
    else if(k_=='V'){if(O){win('sash',[.75,.74,.71]);sur('stucco_g',{c:[.72,.7,.66]});}else{const o=.8,W1=(p,q,a,b,D=0)=>put('board',(X(p)+X(q))/2,Y(b),X(q)-X(p),Y(a)-Y(b),{off:o-.03+D,c:lift(wall,.3)});W1(24,232,0,46);W1(24,232,192,256);for(const[p,q]of[[24,36],[76,92],[164,180],[220,232]])W1(p,q,46,192);
      for(const[p,q]of[[36,76],[92,164],[180,220]])put('sash',(X(p)+X(q))/2,Y(192),X(q)-X(p),Y(46)-Y(192),{off:o,c:wall,s:[.75,.74,.71]});for(const p of[26,230]){const L=out.board??=[];L.push(ex+dx*X(p)-dz*o/2,yb,ez+dz*X(p)+dx*o/2,.5,-dz,dx,0,FL,o-1,FL-1,1,o,...lift(wall,.2),1,1,1);}put('string',X(128),Y(6),X(238)-X(18),null,{off:o,c:trim});put('string',X(128),Y(196),X(238)-X(18),null,{off:o,D:.8,c:trim});}}
    else if(k_=='K'){const ar=archK(c,f);win('bars',[.15,.08,.045]);sur(ar?'stucco_a':'band_w',{c:lift(wall,.3)});if(!ar&&f%2==0){const c_=[.13,.065,.035];for(const s of[-1,0,1])put('shutter',x+s*W*.42,y-.12,W*.42,H+.24,{off:.36,c:c_});put('board',x,y-.2,W*1.32,.1,{off:.2,D:7,c:c_});put('board',x,y+H+.12,W*1.32,.08,{off:.2,D:7,c:c_});}if(hash(rnd+j,q)<.16)put('cooler',X(222),Y(210),null,null,{});}
    else if(k_=='J'){const m_=[.5,.52,.53];if((c+f%2)%4<2){win('modern',m_);put('slab',X(128),Y(216),w,null,{D:1,c:lift(wall,.2)});if(r2<.5)put('board',X(128),Y(216),w,.95,{off:.95,c:lift(wall,.35)});else rail(X(0),X(256),Y(216),.95);}else{win('casement',m_);if(hash(rnd+j,q)<.6)put('cooler',X(37),Y(214),null,null,{});}}
    else if(k_=='T'){win('modern',[.42,.44,.45]);put('slab',X(84),Y(234),X(154)-X(14),null,{D:.72,c:lift(wall,.35)});if((c+f%2)*3%4)rail(X(14),X(154),Y(234),.68);else put('board',X(84),Y(234),X(154)-X(14),.9,{off:.68,c:lift(wall,.4)});if(hash(rnd+j,q)<.65)put('cooler',X(203),Y(204),null,null,{});}}}
  // under the eaves
  if(k_=='A'||k_=='F'&&r2<.5||own&&r3<.5){put('dentil',l/2,top-.04,l,null,{c:trim});if(k_=='A'&&r(11)<.6)for(let i=0,c=max(2,round(l/.9));i<c;i++)put('modillion',l*(i+.5)/c,top-.22,null,null,{c:trim});}else if(!/[KJTDVW]/.test(k_))put('string',l/2,top-.02,l,null,{D:1.1,c:trim});
  if(!/[KVF]/.test(k_)&&l>4&&r(12)<.62){const h=top-(gk?gy:y0-.3),c=max(1,round(h/3.2));for(let i=0;i<c;i++)put('pipe',l-.13,(gk?gy:y0-.3)+h*i/c,null,h/c,{D:/[AF]/.test(k_)?2.2:1.15});}
  // the ground floor
  if(gk){const g=max(1,round(l/4.2)),W=l/g,Y=p=>gy+GF*(1-p/256),c0=pick([[.025,.08,.055],[.13,.03,.02],[.03,.05,.1],[.045,.045,.05],[.3,.28,.24],[.09,.05,.03]],13);
   for(let j=0;j<g;j++){const c=(round(uo*4)+j)%4,x0=j*W,X=p=>(j+p/256)*W;
    if(gk==2)put('shop'+c,x0+W/2,gy,W,GF,{c:c0});
    else{const O=KIND.H.op[c],x=(X(O[0])+X(O[1]))/2,w=X(O[1])-X(O[0]),y=Y(O[3]),H=Y(O[2])-y,wl=mul(col,lin(KIND.H.base));if(c==1){put('door',x,y,w,H,{c:wl,s:doorC});put('doorway',x,y,w,H);put('bells',x+w/2+.36,y+1.25);if(r(14)<.5)for(const s of[-1,1])put('lantern',x+s*(w/2+.42),y+2.15);}
     else{put('casement',x,y,w,H,{c:wl});put(k_=='A'||k_=='F'?'stucco':'mould',x,y,w,H);if(r(15)<.3)rail(x-w/2,x+w/2,y+.06,.05);}}}
   put('string',l/2,gy+GF,l,null,{D:gk==2?.9:1.25,c:trim});if(gk==1)put('foot',l/2,gy,l,null,{c:stone});}
  else put('foot',l/2,y0-.5,l,null,{c:stone});}

 // ---------- which fronts are ready, and what is drawn
 function plant(k,t,c){const out={};for(const i of c)dress(t.o.fronts,i,out,0,0);let n=0,lo=1e9,hi=-1e9;for(const p in out){const A=out[p]=new Float32Array(out[p]);n+=A.length/STRIDE;for(let i=1;i<A.length;i+=STRIDE){lo=min(lo,A[i]);hi=max(hi,A[i]);}}total+=n;return{k,t,n,out,x:c.x,z:c.z,y:(lo+hi)/2,r:hypot(CELL*.72+6,(hi-lo)/2+3),lod:1};}
 const cutOut=c=>{total-=c.n;cells.delete(c.k);seen='';};
 const sort=t=>{const F=t.o.fronts,M=new Map();for(let k=0;k<F.length;k+=FRONT_N){const x=(F[k]+F[k+2])/2,z=(F[k+1]+F[k+3])/2,q=floor(x/CELL)+','+floor(z/CELL);let c=M.get(q);if(!c)M.set(q,c=Object.assign([],{x:(floor(x/CELL)+.5)*CELL,z:(floor(z/CELL)+.5)*CELL,y:F[k+4],e:0}));c.push(k);c.e=max(c.e,hypot(F[k]-F[k+2],F[k+1]-F[k+3])/2);}return M;};
 // one part without any size stays in the scene, so that warm.js can have the material and its shadow translated during the dive
 function early(){const g=new THREE.InstancedBufferGeometry(),q=got[Object.keys(got)[0]].g;for(const k in q.attributes)if(!/^a[PDSAB]$/.test(k))g.setAttribute(k,q.attributes[k]);g.setIndex(q.index);for(const[k,z]of[['aP',4],['aD',4],['aS',4],['aA',3],['aB',3]])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(z),z));g.instanceCount=1;const o=new THREE.Mesh(g,m);o.customDepthMaterial=dm;o.frustumCulled=false;o.receiveShadow=o.castShadow=true;o.name='early';scene.add(o);}
 function pool(p){let q=pools.get(p);if(q)return q;const g=got[p].g,o=new THREE.Mesh(g,m);o.customDepthMaterial=dm;o.frustumCulled=false;o.receiveShadow=true;o.castShadow=true;o.matrixAutoUpdate=false;o.name=p;scene.add(o);pools.set(p,q={o,g,cap:0,n:0});return q;}
 function need(q,n){if(n<=q.cap)return;q.cap=ceil(n*1.4+16);q.b?.dispose?.();const b=q.b=new THREE.InstancedInterleavedBuffer(new Float32Array(q.cap*STRIDE),STRIDE);b.setUsage(THREE.DynamicDrawUsage);const A=(k,z,o)=>q.g.setAttribute(k,new THREE.InterleavedBufferAttribute(b,z,o));A('aP',4,0);A('aD',4,4);A('aS',4,8);A('aA',3,12);A('aB',3,15);}
 let sums={};
 function fill(ex,ez){const by={};for(const c of cells.values())if(c.see)for(const p in c.out){const k=c.lod?p+'-':p;(by[k]??=[]).push(c);}
  let n=0;for(const k in got){const L=by[k];if(!L){const q=pools.get(k);if(q){q.g.instanceCount=0;q.o.visible=false;}continue;}const p=k.replace('-',''),q=pool(k);let c=0;for(const e of L)c+=e.out[p].length;need(q,c/STRIDE);const A=q.b.array;let i=0;
   for(const e of L){const S=e.out[p];A.set(S,i);const X=e.t.ox-ex,Z=e.t.oz-ez;for(let j=i;j<i+S.length;j+=STRIDE){A[j]+=X;A[j+2]+=Z;}i+=S.length;}
   q.b.clearUpdateRanges();q.b.addUpdateRange(0,i);q.b.needsUpdate=true;q.g.instanceCount=i/STRIDE;q.o.visible=true;q.o.position.set(ex,0,ez);q.o.updateMatrix();q.o.updateMatrixWorld(true);n+=i/STRIDE;}
  sums.n=n;}
 const hideAll=()=>{for(const q of pools.values())q.o.visible=false;seen='';};
 const self={rooms:inn,m,cells,pools,get total(){return total;},sums,get ready(){return ready;},reach:R,per:PER,full:FULL,clear(){inn.clear();for(const c of[...cells.values()])cutOut(c);wait=0;first=true;cut.uCut.value=0;hideAll();},forget(t){inn.forget(t);for(const c of[...cells.values()])if(c.t==t)cutOut(c);t.pr=null;},
  update(eye,dt,on,work=2.5){inn.update(eye,dt,on,work,sun?.());if(!ready)return;if(!on){cut.uCut.value=0;hideAll();return;}const lit=light();u.uIn.value.copy(lit);
   if((wait-=dt)<=0){wait=.1;const L=[],R=self.reach;for(const t of T.values()){if(!t.o?.fronts||!t.solid)continue;const x=eye.x-t.ox,z=eye.z-t.oz;if(x<-R||z<-R||x>t.ts_+R||z>t.ts_+R)continue;t.pr??=sort(t);for(const[q,c]of t.pr){const d=max(0,hypot(c.x-x,c.z-z)-CELL*.71-c.e);if(d<R)L.push([d,t.k+'/'+q,t,c]);}}
    const keep=new Set(L.map(l=>l[1]));for(const c of[...cells.values()])if(!keep.has(c.k)||T.get(c.t.k)!=c.t)cutOut(c);
    L.sort((a,b)=>a[0]-b[0]);const t0=performance.now(),ms=cut.uCut.value<45?max(work,5):work;let edge=R;for(const[d,k,t,c]of L){if(cells.has(k))continue;if(total>self.per||performance.now()-t0>ms){edge=d;if(total<=self.per)wait=0;break;}cells.set(k,plant(k,t,c));seen='';}
    room=edge;}
   // the openings: back at once where something is missing, outwards step by step
   const v=cut.uCut;v.value=room<v.value?room:first?room:min(room,v.value+dt*70);first=first&&room<20;
   let s='';for(const c of cells.values()){const x=c.x+c.t.ox,z=c.z+c.t.oz,d=hypot(x-eye.x,z-eye.z,max(0,abs(eye.y-c.y)-c.r*.6)),a=sight.sees(x,c.y,z,c.r),b=a||d<105&&sight.shades(x,c.y,z,c.r);c.see=b;const f=self.full;c.lod=d>(c.lod?f:f+5)?1:0;if(b)s+=c.k+c.lod+';';}
   if(s!=seen){seen=s;fill(floor(eye.x/64)*64,floor(eye.z/64)*64);}}};
 return self;}
