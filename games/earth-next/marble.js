// What the landmarks are made of. The shapes in marks.js are plain; here their walls get courses of stone, pointed windows with
// tracery, panes and mullions, seams, streaks and soot, all worked out from the place on the wall, without a single picture.
import * as THREE from 'three';
import {AGE} from './scans.js?v=59';
const LIB=`float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
// a line of width w at distance d, never thinner than the picture can show, only fainter
float ln(float d,float w,float f){return smoothstep(w+f,w*.4,d)*min(1.,w*1.6/f);}
// courses of stone: height, distance to the joint, a number for each block
vec3 course(vec2 p,vec2 b,float f){float r=floor(p.y/b.y);vec2 q=vec2(p.x+(mod(r,2.)*.5+hs(vec2(r,3.))*.16)*b.x,p.y),i=floor(q/b);vec2 e=(.5-abs(fract(q/b)-.5))*b;float j=ln(min(e.x,e.y),.016,f);return vec3(j,hs(i),smoothstep(0.,.05,min(e.x,e.y)));}
// how far inside a pointed arch: x from the middle, y from the sill, half width a, height of the spring s
float lancet(vec2 p,float a,float s){float d=a-abs(p.x);if(p.y>s){float R=a*2.3;d=R-length(vec2(abs(p.x)+R-a,p.y-s));}return min(d,p.y);}`;
export function markMaterial(glowU){const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.75,metalness:.05});
 m.onBeforeCompile=s=>{s.uniforms.uG=glowU;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aE;attribute vec4 aU;attribute vec2 aK;varying float vE;varying vec4 vU;flat varying vec2 vK;varying vec3 vO,vEye,vLN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvE=aE;vU=aU;vK=aK;vO=position;vLN=normal;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vE;varying vec4 vU;flat varying vec2 vK;varying vec3 vO,vEye,vLN;uniform float uG;float mR,mM,mH,mL;${AGE}
${LIB}
vec3 dress(vec3 c){float k=floor(vK.x+.5),z=vK.y;vec2 p=vU.xy;float f=max(1e-3,max(length(dFdx(p)),length(dFdy(p))));mR=.8;mM=0.;mH=0.;mL=0.;vec2 e=vec2(vU.z>0.?min(p.x,vU.z-p.x):9.,vU.w>0.?vU.w-p.y:9.);
 float up=abs(normalize(vLN).y),n1=vN(p*.21+7.),n2=vN(p*1.7),n3=vN(p*9.)*exp(-f*14.);
 // rain runs down below every ledge, soot gathers where it never comes
 float run=smoothstep(.45,.95,vN(vec2(p.x*1.9,p.y*.07+3.)))*smoothstep(.15,.8,vN(vec2(p.x*6.,p.y*.3)))*(1.-up),under=exp(-max(0.,e.y)*.55)*(vU.w>0.?1.:0.);
 if(k<4.){bool ma=k>2.5;vec3 b=course(p,z*(ma?vec2(1.25,.8):vec2(1.15,.52)),f);float fd=exp(-f*3.);c*=ma?.80:.86;
  c*=1.+(b.y-.5)*(ma?.09:.24)*fd+(n1-.5)*.26+(n2-.5)*.14+(n3-.5)*.12;c=mix(c,c*vec3(.93,.9,.82),smoothstep(.55,.9,b.y)*fd*.7);
  c=mix(c,c*(ma?.62:.40),b.x);mH=b.z*.012*fd+n3*.006+n2*.012;c=mix(c,c*vec3(.50,.49,.47),clamp(run*.7+under*.42*n1*1.7,0.,.8)*(ma?.5:1.));mR=ma?.42+.25*n2:.88;
  if(ma){float v=abs(vN(p*.9+vN(p*2.3)*2.2)-.5);c*=1.-.16*smoothstep(.07,0.,v);}
  // pointed windows between buttresses, two lights and a round one above, set deep into the wall
  if(k>1.5&&k<2.5&&vU.z>2.6&&vU.w>6.&&up<.3){float N=max(1.,floor(vU.z/(4.6*z))),w=vU.z/N,M=max(1.,floor(vU.w/(w*3.1))),h=vU.w/M;vec2 i=floor(vec2(p.x/w,p.y/h));vec3 t=normalize(cross(vec3(0,1,0),normalize(vLN))),v=normalize(vEye);float vn=max(.22,abs(dot(v,normalize(vLN))));
   vec2 q=vec2((p.x/w-i.x-.5)*w,p.y-i.y*h),sh=vec2(dot(v,t),v.y)/vn*.38*z*sign(dot(v,normalize(vLN)));float a=w*.29,sp=h*.60,sill=h*.12;float d=lancet(q-vec2(0.,sill),a,sp-sill);
   float rim=smoothstep(-.34*z-f,-.30*z,d);c=mix(c,c*1.1,rim*(1.-step(0.,d)));mH+=rim*.10*z*(1.-smoothstep(-.05,.02,d));
   // thin blind arches on the pier between two windows
   float pier=abs(abs(q.x)-w*.42);float bl=ln(pier,.07*z,f);c*=1.-.35*bl*step(sill,q.y)*step(q.y,h*.86);mH-=bl*.05;float sc=ln(abs(q.y-h*.94),.14*z,f);c*=1.+.10*sc;c*=1.-.45*ln(abs(q.y-h*.94+.24*z),.09*z,f);mH+=sc*.09;
   if(d>0.){vec2 g=q-vec2(0.,sill)-sh;float dg=lancet(g,a,sp-sill),tr=a*.5;float bar=min(abs(g.x),9.);
    // the bars of the tracery
    float l1=lancet(vec2(abs(g.x)-a*.5,g.y),a*.5,(sp-sill)*.86),cir=abs(length(g-vec2(0.,(sp-sill)*.86+a*1.18))-a*.42);float T=max(ln(abs(l1),.09*z,f),ln(cir,.085*z,f));T=max(T,ln(abs(dg),.13*z,f));if(l1<0.&&length(g-vec2(0.,(sp-sill)*.86+a*1.18))>a*.42)T=max(T,.82);
    float jamb=step(dg,0.);vec2 pn=fract(g/vec2(.34,.5)/z);vec3 gl=vec3(.018,.022,.03)*(1.+1.4*hs(floor(g/vec2(.34,.5)/z)))*(1.-.4*ln(min(pn.x,pn.y)*.34*z,.02*z,f));
    float shade=mix(.40,.62,clamp(q.y/h,0.,1.));vec3 st=c*shade;c=mix(mix(gl,st*1.15,T),st*.72,jamb);mR=mix(.16,.85,max(T,jamb));mH-=.2*z*(1.-T*.6);mL=(1.-max(T,jamb))*step(.62,hs(i+floor(vO.xz/40.)))*(.18+.32*hs(floor(g/vec2(.34,.5)/z)+3.));}
  }}
 else if(k<4.5){float j=max(ln((.5-abs(fract(p.y/3.2)-.5))*3.2,.025,f),ln((.5-abs(fract(p.x/4.1)-.5))*4.1,.018,f)*.7);c*=.86*(1.+(n1-.5)*.24+(n2-.5)*.12+(n3-.5)*.10+(hs(vec2(floor(p.y/3.2),1.))-.5)*.07);c=mix(c,c*vec3(.55,.54,.52),clamp(run*.6+under*.25*n1,0.,.7));c*=1.-.45*j;mH=-j*.01+n3*.004;mR=.86;}
 else if(k<5.5){c*=.82*(1.+(n1-.5)*.22+(n2-.5)*.10);float ru=smoothstep(.62,.9,vN(p*.8+20.)*.6+vN(p*4.)*.4+run*.3);c=mix(c,vec3(.13,.055,.025),ru*.45);
  // rivets along the seams of the plates
  vec2 r=fract(p/.24)-.5;float se=ln((.5-abs(fract(p.y/2.4)-.5))*2.4,.02,f);float ri=smoothstep(.22,.12,length(r))*exp(-f*26.)*smoothstep(.35,.2,(.5-abs(fract(p.y/2.4)-.5))*2.4);c*=1.-.4*se;mH=ri*.012+n2*.004;mR=.52+.3*ru;mM=.12;}
 else if(k<6.5){float w=1.5*z,h=3.6*min(z,1.15);vec2 i=floor(p/vec2(w,h)),g=(.5-abs(p/vec2(w,h)-i-.5))*vec2(w,h);float r=hs(i),mu=max(ln(g.x,.05*z,f),ln(g.y,.11*z,f)),far=smoothstep(.5,2.5,f/z);
  vec3 b=c*mix(.30,.55,mix(r,.5,far));c=mix(b,vec3(.34,.36,.38),mu*.75);mR=mix(mix(.06,.14,r),.4,mu);mM=mix(.72,.6,mu);mH=0.;mL=(1.-mu)*step(.60,hs(i*vec2(.5,1.)+4.)*.6+hs(vec2(floor(i.x*.25),i.y))*.5)*(.12+.5*hs(i+9.));}
 else if(k<7.5){float w=2.6*z;vec2 g=(.5-abs(fract(p/w)-.5))*w;float j=ln(min(g.x,g.y),.018,f);c*=(1.+(n1-.5)*.10+(hs(floor(p/w))-.5)*.08*exp(-f*2.))*(1.-.45*j);mM=.92;mR=.20+.16*n2;mH=-j*.006;}
 else if(k<8.5){c=mix(c,vec3(.75,.47,.13),.5)*(1.+(n2-.5)*.2);mM=.95;mR=.26+.16*n3;}
 else if(k<9.5){float g=(.5-abs(fract(p.x/.7)-.5))*.7,j=ln(g,.03,f),y=ln((.5-abs(fract(p.y/2.1)-.5))*2.1,.015,f);c*=(1.+(n1-.5)*.35+(n2-.5)*.16);c=mix(c,vec3(.30,.36,.33),.18*n1+run*.25);c*=1.-.3*y;mH=j*.03;mR=.48+.2*n2;mM=.35;}
 else if(k<10.5){vec2 q=vec2(.62,.95),g=(.5-abs(fract(p/q)-.5))*q;float j=ln(min(g.x,g.y),.03,f);float r=hs(floor(p/q));c=mix(vec3(.014,.018,.026)*(1.+2.*r),vec3(.05),j);mR=mix(.07+.08*r,.6,j);mM=.0;mL=(1.-j)*(.1+.3*r);}
 else if(k<11.5){vec2 q=vec2(p.x+p.y,p.y-p.x)*.7071/(.5*z),g=(.5-abs(fract(q)-.5))*.5*z;float r=hs(floor(q)),j=ln(min(g.x,g.y),.012,f);c*=.80*(1.+(r-.5)*.12*exp(-f*5.)+(n1-.5)*.10);c=mix(c,c*vec3(.80,.74,.62),step(.93,r)*.4*exp(-f*5.));c*=1.-.35*j;mR=.22+.25*r;mH=-j*.004;}
 else if(k>12.5){ // rows of windows in a wall: 13 between piers that run all the way up, 14 one by one, 15 in bands around the house
  bool pier=k<13.5,band=k>14.5;float fl=band?4.:3.8,w=(pier?4.7:band?1.6:2.75)*z,N=vU.z>0.?max(1.,floor(vU.z/w+.5)):1.;if(vU.z>0.)w=vU.z/N;vec2 i=floor(vec2(p.x/w,p.y/fl)),q=vec2(p.x-(i.x+.5)*w,p.y-i.y*fl);
  float a=pier?w*.33:band?w:w*.27,y0=pier?1.05:.95,y1=pier?3.35:3.2,far=smoothstep(.5,2.2,f);bool flat_=up>.5;
  float in_x=band?1.:smoothstep(-f*.6-.01,f*.6+.01,a-abs(q.x)),in_y=smoothstep(-f*.6-.01,f*.6+.01,min(q.y-y0,y1-q.y)),ok=flat_||vU.w>0.&&e.y<.9?0.:1.;
  in_y=mix(in_y,(y1-y0)/fl,far);if(!band&&vU.z>0.)in_x*=1.;float strip=in_x*ok,win=strip*in_y;
  vec3 b=course(p,vec2(1.3,.62),f);float fd=exp(-f*3.);vec3 wall=c*.86*(1.+(b.y-.5)*.10*fd+(n1-.5)*.16+(n2-.5)*.10+(n3-.5)*.08);wall=mix(wall,wall*.72,b.x*(band?0.:.8));wall=mix(wall,wall*vec3(.55,.54,.52),clamp(run*.45+under*.25*n1,0.,.7)*(band?.3:1.));
  if(band)wall=c*.8*(1.+(hs(i)-.5)*.06)*(1.-.35*ln((.5-abs(p.x/w-floor(p.x/w)-.5))*w,.02,f));
  // panels below the windows, darker than the piers
  if(pier)wall=mix(wall,mix(c*vec3(.40,.39,.38),vec3(.12,.125,.13),.35)*(1.+(n2-.5)*.2),strip);else if(!band)wall*=1.+.10*ln(abs(q.y-y0+.12),.14,f)-.25*ln(abs(q.y-y0+.24),.06,f);
  float r=hs(i+3.),mid=pier?ln(abs(abs(q.x)-w*.0),.16,f):band?ln((.5-abs(p.x/w-floor(p.x/w)-.5))*w,.05,f):ln(abs(q.x),.05,f),rail=ln(abs(q.y-(y0+y1)*.5),.05,f);
  vec3 gl=mix(vec3(.05,.06,.075),vec3(.13,.15,.17),mix(r,.5,far));gl*=1.-.55*smoothstep(y1-.5,y1-.05,q.y)*(1.-far);float fr=max(mid,rail*(band?0.:.8))*(1.-far*.6);gl=mix(gl,band?c*.5:vec3(.30,.29,.27),fr);
  c=mix(wall,gl,win);if(flat_)c*=.62;mR=mix(band?.32:.86,mix(.10,.5,fr),win);mM=mix(band?.75:0.,.45*(1.-fr),win);mH=(1.-win)*.10*(1.-far)-(pier?strip*.05:0.)+n3*.003;
  mL=win*(1.-fr)*mix(step(.58,hs(i+9.)*.6+hs(vec2(floor(i.x*.34),i.y))*.4)*(.16+.55*r),.13,far);if(mL<.004)mL=0.;}
 else{c*=.86*(1.+(n1-.5)*.14+(n2-.5)*.06);c=mix(c,c*vec3(.62,.60,.56),run*.45);mR=.42;mH=n3*.002;}
 return c;}`)
  .replace('#include <color_fragment>','diffuseColor.rgb*=dress(vColor);')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mM;')
  .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(mH)*r1+dFdy(mH)*r2);if(abs(dt)>1e-9)normal=normalize(abs(dt)*normal-gr*clamp(1.6-length(vViewPosition)*.006,.35,1.));}`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=(mL>0.?vec3(0.):vColor*vE*uG*(vK.x>5.5&&vK.x<6.5?.3:1.))+vec3(1.,.62,.27)*mL*smoothstep(.2,.8,uG)*.85;\n // floodlights from the ground after dark, weaker higher up; glass has its own lights\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.54)*smoothstep(.35,1.4,uG)*(vK.x>5.5&&vK.x<6.5||vK.x>9.5&&vK.x<10.5?.12:vK.x>12.5?.2:.5)*mix(1.,.55,clamp(vO.y/160.,0.,1.))*(1.-.55*abs(normalize(vLN).y));');};return m;}

// ordinary walls of stone: quays, parapets, chimneys and churches, whose larger walls ask for windows by picture places from 40 up
export function masonry(m){const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vS,vSn;varying vec3 vSe;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=(modelMatrix*vec4(position,1.)).xyz;vSn=normal;vSe=cameraPosition-vS;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vS,vSn,vSe;float mR,mH,mV;${AGE}\n${LIB}`)
 .replace('#include <map_fragment>',`vec3 sN=normalize(vSn);mV=1.-smoothstep(.35,.6,abs(sN.y));mR=.9;mH=0.;vec4 pic=texture2D(map,vMapUv);vec3 sc=vec3(.0);if(mV>.01){vec3 t=normalize(vec3(sN.z,0.,-sN.x)+1e-5);bool win=vMapUv.x>39.;vec2 p=win?vec2(dot(vS,t),vS.y):vMapUv*4.;float f=max(1e-3,max(length(dFdx(p)),length(dFdy(p)))),fd=exp(-f*3.);vec3 b=course(p,vec2(.95,.42),f);
  float n1=vN(p*.23+5.),n2=vN(p*1.9),n3=vN(p*9.)*exp(-f*14.),run=smoothstep(.45,.95,vN(vec2(p.x*1.9,p.y*.08)))*smoothstep(.15,.8,vN(vec2(p.x*6.,p.y*.3)));
  sc=vec3(.60)*(1.+(b.y-.5)*.26*fd+(n1-.5)*.30+(n2-.5)*.16+(n3-.5)*.14);sc=mix(sc,sc*.42,b.x);sc=mix(sc,sc*vec3(.52,.51,.48),run*.6);mH=b.z*.010*fd+n3*.006+n2*.010;
  if(win){vec2 i=floor(vMapUv),q=fract(vMapUv);vec2 m1=vec2(abs(dFdx(p.x))+abs(dFdy(p.x)),abs(dFdx(p.y))+abs(dFdy(p.y)))/max(vec2(1e-7),vec2(abs(dFdx(vMapUv.x))+abs(dFdy(vMapUv.x)),abs(dFdx(vMapUv.y))+abs(dFdy(vMapUv.y))));m1=clamp(m1,vec2(2.,4.),vec2(8.,30.));vec2 g=vec2((q.x-.5)*m1.x,q.y*m1.y);float a=min(1.05,m1.x*.24),sill=m1.y*.26,sp=m1.y*.62;float d=lancet(g-vec2(0.,sill),a,sp-sill);
   float rim=smoothstep(-.26-f,-.22,d);sc=mix(sc,sc*1.18,rim);mH+=rim*.05;float co=ln(abs(g.y-m1.y+.25),.16,f);sc*=1.+.16*co;sc*=1.-.4*ln(abs(g.y-m1.y+.50),.07,f);
   if(d>0.){vec3 v=normalize(vSe);float vn=dot(v,sN);g-=vec2(dot(v,t),v.y)/max(.22,abs(vn))*.32;float dg=lancet(g-vec2(0.,sill),a,sp-sill),T=max(ln(abs(g.x),.05,f),ln(abs(dg),.08,f));vec2 pn=fract(g/vec2(.3,.42));float le=ln(min(pn.x,pn.y)*.3,.015,f);vec3 gl=vec3(.03,.036,.05)*(1.+1.5*hs(floor(g/vec2(.3,.42))))*(1.-.5*le);bool jam=dg<0.;sc=jam?sc*.5:mix(gl,sc*.55,T);mR=jam?.9:mix(.2,.9,T);mH-=.12;}}
  sc*=1.05;}diffuseColor.rgb*=mix(pic.rgb,sc,mV);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,mR,mV);')
 .replace('#include <normal_fragment_maps>',`if(mV<.99){vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,mV));}{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(mH)*r1+dFdy(mH)*r2);if(abs(dt)>1e-9)normal=normalize(abs(dt)*normal-gr*mV*clamp(1.5-length(vViewPosition)*.008,.3,1.));}`);};return m;}
