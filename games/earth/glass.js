// Curtain walls: the glass fronts of office towers. Everything is worked out in the shader: panes that each lean a tiny bit differently,
// the sky and a made-up skyline mirrored in them, blinds, and rooms behind the glass that light up at night.
import * as THREE from 'three';
export function tower(){const m=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,roughness:.08,metalness:.9,vertexColors:true,envMapIntensity:1.25});m.userData.det='glass';
 m.defines={...m.defines,USE_UV:''};
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
float g1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
float ln(float x,float w){float f=max(fwidth(x),1e-4),d=.5-abs(fract(x)-.5);return mix(1.-smoothstep(w-f*.5,w+f*.5,d),w*2.,smoothstep(.35,.9,f));}
float bar_,span_,look_,sd_;vec2 cell_;vec3 lean_;`)
 // a bay of the wall is 3.1 m wide and holds two panes; a floor is 3.2 m high
 .replace('#include <color_fragment>',`vec2 bU=vUv*vec2(8.,4.);vec3 vQ_=floor(vColor.rgb*170.+.5)/170.;sd_=fract(dot(vQ_,vec3(31.7,57.3,91.1)));float wide_=step(.5,sd_);bU.x*=mix(1.,.5,wide_);cell_=floor(bU);vec2 cF=fract(bU);float px=max(fwidth(bU.x),fwidth(bU.y)),far_=smoothstep(.45,1.3,px);
 bar_=max(ln(bU.x,mix(.035,.025,wide_)),ln(bU.y,.012));float sH=mix(.24,.34,step(.6,fract(sd_*7.)));span_=mix(1.-smoothstep(sH-px,sH+px,cF.y),sH,far_);
 float r1=g1(cell_+sd_),r2=g1(cell_.yx+sd_*3.);lean_=vec3(r1-.5,r2-.5,0.)*(1.-far_);float blind=step(.62,r2)*step(1.-.75*r1*r2,cF.y)*(1.-far_);
 vec3 tint=mix(vec3(1.),vColor,.75);diffuseColor.rgb=mix(tint*.62,tint*.34+vec3(.02),span_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.29,.27),blind*.6*(1.-span_));
 vec3 metal=mix(vec3(.055,.055,.06),vec3(.5,.51,.52),step(.45,fract(sd_*13.)));diffuseColor.rgb=mix(diffuseColor.rgb,metal,bar_);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness,.22,span_),.45,bar_);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness,.35,bar_);')
 .replace('#include <normal_fragment_maps>',`vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),siV=normalize(cross(upV,normal));vec3 flat_=normal;normal=normalize(normal+(siV*lean_.x+upV*lean_.y)*.022*(1.-bar_)
  +(siV*sin(bU.x*2.9+cell_.y)+upV*sin(bU.y*3.7+cell_.x*1.7))*.006);`)
 .replace('#include <emissivemap_fragment>',`float fl_=g1(vec2(cell_.y,sd_*9.)),on_=step(mix(.72,.3,step(.55,fl_)),g1(vec2(floor(cell_.x/3.),cell_.y)+sd_));float up_=smoothstep(.15,1.,cF.y);
 vec3 lamp=mix(vec3(1.,.82,.58),vec3(.86,.95,1.),step(.4,g1(vec2(cell_.y,sd_))));float desk=1.-.55*step(cF.y,sH+.16+.12*step(.5,fract(sin(floor(bU.x*3.)*12.9)*437.)));
 look_=clamp(dot(normalize(vViewPosition),normal),0.,1.);totalEmissiveRadiance*=lamp*on_*(1.-bar_)*(1.-span_)*desk*(.12+.45*up_*up_)*(.25+.75*look_)*.55;`)
 // the houses across the street, as the glass mirrors them
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {vec3 rW=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float az=atan(rW.z,rW.x)*9.+cell_.x*.004,i0=floor(az),el=rW.y/max(.05,length(rW.xz));float hS=.16+.5*g1(vec2(i0,sd_));hS=max(hS,.1+.75*g1(vec2(floor(az*.43+.3),sd_+2.))*step(.45,g1(vec2(floor(az*.43+.3),4.))));
 float in_=1.-smoothstep(hS-.012,hS+.012,el),wf=max(fwidth(az)*3.,fwidth(el)*14.),win=mix(smoothstep(.3,.45,fract(az*3.))*smoothstep(.35,.5,fract(el*14.)),.5,smoothstep(.2,.6,wf));vec3 wall=mix(vec3(.3,.27,.24),vec3(.12,.14,.17),g1(vec2(i0,7.)))*(1.-.45*win);
 reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,reflectedLight.indirectSpecular*wall*1.3,in_*(1.-bar_)*.7);}`);};return m;}
