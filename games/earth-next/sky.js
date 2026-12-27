// Time of day, seasons and weather: where the sun stands, what the sky, the trees and the ground look like, and what falls from above.
// world.js asks once per frame and puts the result on its lights and materials. Without a choice by the player all of it is real:
// the sun is computed for the place and the moment, the weather comes from Open-Meteo.
import * as THREE from 'three';
const {PI,sin,cos,tan,asin,atan2,min,max,abs,exp,hypot,floor,round,random}=Math,RAD=PI/180;
const clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const CHOICES={
 time:[['real','Live'],['dawn','Dawn'],['day','Day'],['dusk','Sunset'],['night','Night'],['fast','Fast day']],
 season:[['real','Live'],['spring','Spring'],['summer','Summer'],['autumn','Autumn'],['winter','Winter']],
 weather:[['real','Live'],['clear','Clear'],['cloudy','Cloudy'],['rain','Rain'],['storm','Storm'],['snow','Snow'],['fog','Fog']]};
// cl clouds, ra rain, sn snowfall, fo fog, th thunder, wi wind
const WX={clear:{cl:0},cloudy:{cl:.88},rain:{cl:.95,ra:.65,fo:.1,wi:.4},storm:{cl:1,ra:1,fo:.16,th:1,wi:1},snow:{cl:.92,sn:.75,fo:.22,wi:.3},fog:{cl:.6,fo:1}};
const ZERO={cl:0,ra:0,sn:0,fo:0,th:0,wi:.15};
// WMO weather codes: words, rain, snow, fog, thunder
const WMO={0:['clear'],1:['mostly clear'],2:['partly cloudy'],3:['overcast'],45:['fog',0,0,.8],48:['freezing fog',0,0,.8],51:['light drizzle',.16],53:['drizzle',.26],55:['heavy drizzle',.38],56:['freezing drizzle',.2],57:['freezing drizzle',.35],61:['light rain',.4],63:['rain',.65],65:['heavy rain',1],66:['freezing rain',.35],67:['freezing rain',.7],71:['light snow',0,.35],73:['snow',0,.65],75:['heavy snow',0,1],77:['snow grains',0,.3],80:['light showers',.4],81:['showers',.65],82:['heavy showers',1],85:['snow showers',0,.45],86:['heavy snow showers',0,.95],95:['thunderstorm',.75,0,0,1],96:['thunderstorm with hail',.9,0,0,1],99:['thunderstorm with hail',1,0,0,1]};
// fixed times: height of the sun in degrees and its compass direction
const FIXED={dawn:[8,100],day:[31,222],dusk:[6.03,258.2],night:[-19,300]};
const HOURS={dawn:7.8,day:13,dusk:17.6,night:23};
const MONTH={spring:4.5,summer:7.5,autumn:10.75,winter:1.6};

// the sun for a place (degrees) and a moment (ms): height and direction in degrees
export function sunAt(la,lo,t){const n=t/864e5-10957.5,L=280.46+.9856474*n,g=(357.528+.9856003*n)*RAD,l=(L+1.915*sin(g)+.02*sin(2*g))*RAD,e=23.439*RAD,d=asin(sin(e)*sin(l)),ra=atan2(cos(e)*sin(l),cos(l)),H=((280.46061837+360.98564736629*n+lo)%360)*RAD-ra,f=la*RAD,s=sin(f)*sin(d)+cos(f)*cos(d)*cos(H);
 return[asin(clamp(s,-1,1))/RAD,(atan2(-sin(H)*cos(d),sin(d)*cos(f)-cos(d)*sin(f)*cos(H))/RAD+360)%360];}

// ---------- the colours of the day, by the height of the sun; evening first, then what is different in the morning
const C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k).toArray();
const key=(el,o)=>({el,...o});
const K=[
 key(-13,{top:C('#070a22',.6),mid:C('#1a1646',.65),low:C('#5a2c6a',.5),glow:.05,night:1,fog:C('#2a1840',.5),fd:.0013,sun:C('#8fa4ff'),si:.45,hem:C('#7a74d8'),gnd:C('#3a2440'),hi:.7,ex:1.75,k:1,env:1.7,cb:C('#0d0b1a'),cs:C('#0d0b1a')}),
 key(-4,{top:C('#1b2360',.6),mid:C('#7d4488',.62),low:C('#ff8660',.72),glow:.5,night:.55,fog:C('#7a4668',.5),fd:.001,sun:C('#ffa08a'),si:.12,hem:C('#b487cc'),gnd:C('#4a3258'),hi:.85,ex:1.42,k:.7,env:1.4,cb:C('#4a2a55'),cs:C('#ff7a5c',.8)}),
 key(6,{top:C('#3d4aa6',.62),mid:C('#ff6d93',.8),low:C('#ffa55c',1.15),glow:1,night:0,fog:C('#e08088',.62),fd:.0006,sun:C('#ff9a55'),si:5.2,hem:C('#ff9fb8'),gnd:C('#5a4a78'),hi:.75,ex:1.08,k:0,env:1.05,cb:[.95,.3,.42],cs:[1.7,.72,.3]}),
 key(17,{top:C('#3f6cc4',.62),mid:C('#c5bfe0',.8),low:C('#ffe3b8',1.02),glow:.6,night:0,fog:C('#d8cabb',.62),fd:.0005,sun:C('#ffd9ae'),si:6,hem:C('#dcd2d6'),gnd:C('#7a6f64'),hi:1.05,ex:1,k:-.3,env:.95,cb:[.86,.7,.76],cs:[1.5,1.2,.95]}),
 key(38,{top:C('#2f6fd0',.62),mid:C('#a9c4dc',.9),low:C('#e6ebea'),glow:.35,night:0,fog:C('#b9d2e6',.62),fd:.00045,sun:C('#fff0d8'),si:6.1,hem:C('#cfd6df'),gnd:C('#7c7466'),hi:1.05,ex:.95,k:-.55,env:.92,cb:[.8,.86,.95],cs:[1.35,1.33,1.3]})];
const DAWN={top:C('#5a6fc4',.6),mid:C('#f3b7c0',.8),low:C('#ffd9a0'),glow:.8,fog:C('#e6bfae',.62),fd:.00055,sun:C('#ffc890'),si:4.8,hem:C('#ffd3cf'),gnd:C('#6a6458'),hi:.85,ex:1.02,cb:[.98,.62,.62],cs:[1.7,1.05,.6]};
const mixO=(a,b,t,o={})=>{for(const k in b){const x=a[k],y=b[k];o[k]=Array.isArray(y)?y.map((v,i)=>lerp(x[i],v,t)):lerp(x,y,t);}return o;};
const lum=c=>.21*c[0]+.72*c[1]+.07*c[2],grey=(c,g,t)=>{c[0]=lerp(c[0],g*.95,t);c[1]=lerp(c[1],g,t);c[2]=lerp(c[2],g*1.07,t);},mul=(c,k)=>{c[0]*=k;c[1]*=k;c[2]*=k;};
export function palette(el,am,p){let i=0;while(i<K.length-2&&el>K[i+1].el)i++;const a=K[i],b=K[i+1],t=clamp((el-a.el)/(b.el-a.el),0,1),o=mixO(a,b,t);
 const w=am*ss(-6,5,el)*(1-ss(14,34,el));if(w>0)mixO(o,DAWN,w,o);
 // a lid of clouds takes the colour out and spreads the light
 const c=ss(.3,1,p.cl),dark=(1-.34*p.ra)*(1-.28*p.th)*(1-.1*p.sn),g=max(lum(o.mid)*.92*dark,.032*o.night);grey(o.low,g*1.12,c*.88);grey(o.mid,g,c*.93);grey(o.top,g*.8,c*.95);grey(o.fog,lerp(lum(o.fog),g*.8,.5)*dark,c*.85);grey(o.cb,g*.72,c);grey(o.cs,g*1.05,c*.92);grey(o.hem,lum(o.hem),c*.8);if(o.night){const n=c*o.night;for(const q of[o.low,o.mid,o.top,o.fog]){q[0]*=1+.22*n;q[2]*=1+.35*n;}}
 o.sunny=ss(5,16,el);o.lit=1-.95*c;o.si*=o.lit;o.glow*=1-c;o.hi*=1+c*(.42*dark+.45*o.night);o.env*=1+c*(.1+.2*o.night);o.ex*=1+.1*c;o.k=max(o.k,lerp(o.k,.12+.5*(p.ra+p.th+p.sn+p.fo)/2,c));
 const f=p.fo**1.4;o.fd=lerp(o.fd+.0006*c,.0155,f);if(f>.01){const h=lerp(lum(o.fog),lum(o.low)*.8,.6);grey(o.fog,h,f*.8);mixO(o.low,o.fog,f,o.low);mixO(o.mid,o.fog,f*.95,o.mid);mixO(o.top,o.fog,f*.75,o.top);o.si*=1-.75*f;o.lit*=1-.8*f;o.glow*=1-.8*f;}
 return o;}

// ---------- what the materials share
export const U={uCov:{value:0},uWet:{value:0},uAut:{value:0},uBlo:{value:0},uBare:{value:0},uGrass:{value:new THREE.Vector3(1,1,1)}};
const GRASS=[[1,.98,.86,.74],[4.5,.9,1.12,.76],[7.5,1,1,1],[10.5,1.1,.94,.72],[13,.98,.86,.74]];
// leaves: they turn and fall, blossom in spring, carry snow; a fifth of the trees stays green. map is the leaf picture, twig the bare one
export function leafSeasons(m,map,twig){const tL={value:map},o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);Object.assign(s.uniforms,U,{tLeaf:tL});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vR,vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=.5;vUp=normal.y;\n#ifdef USE_INSTANCING\nvR=fract(instanceMatrix[3].x*.7137+instanceMatrix[3].z*.3719);\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vR,vUp;uniform float uCov,uAut,uBlo,uBare;uniform sampler2D tLeaf;')
  .replace('#include <map_fragment>','bool eg=vR<.2;vec4 lf=eg&&uBare>.5?texture2D(tLeaf,vMapUv):texture2D(map,vMapUv);diffuseColor*=lf;')
  .replace('#include <color_fragment>',`#include <color_fragment>
  {float l=dot(diffuseColor.rgb,vec3(.3,.6,.1))*4.4;if(!eg){vec3 au=mix(vec3(.86,.46,.05),vec3(.66,.13,.035),smoothstep(.35,.75,fract(vR*7.3)));diffuseColor.rgb=mix(diffuseColor.rgb,au*l,uAut);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.56,.68),vec3(1.,.93,.9),step(.86,vR))*l*1.5,uBlo*step(.7,vR));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.15,.12)*(.5+l),uBare);}else diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.72,.7),uBare);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.97),uCov*smoothstep(-.1,.75,vUp)*(eg?.62:.5));}`);};
 m.customProgramCacheKey=()=>'leaf';let was=-1;return b=>{if(b==was)return;was=b;m.map=b?twig:map;m.alphaTest=b?.2:.42;};}
export function twigs(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.lineCap='round';
 const arm=(x,y,a,l,w)=>{const n=3;for(let i=0;i<n;i++){const X=x+cos(a)*l/n,Y=y+sin(a)*l/n,v=150+r()*90|0;g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=w*(1-i*.2);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;a+=(r()-.5)*.5;if(w>1.6)arm(x,y,a+(r()<.5?-1:1)*(.45+r()*.5),l*.62,w*.62);}};
 for(let i=0;i<9;i++)arm(128+(r()-.5)*26,128+(r()-.5)*26,i*.7+r()*.4,100,5.2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
// snow on whatever looks up
export function snowy(m,key){const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);s.uniforms.uCov=U.uCov;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal.y;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vUp;uniform float uCov;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.97),uCov*.94*smoothstep(.12,.5,vUp));');};m.customProgramCacheKey=()=>key;return m;}

// ---------- rain and snow: a box of drops that travels with the camera
function falling(touch){const N=touch?3200:6000,B=new THREE.Vector3(25,17,25),g=new THREE.InstancedBufferGeometry(),a=new Float32Array(N*4);for(let i=0;i<a.length;i++)a[i]=random();
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=0;
 const u={uB:{value:B},uOff:{value:new THREE.Vector3()},uAx:{value:new THREE.Vector3(0,-1,0)},uLen:{value:.4},uSn:{value:0},uT:{value:0},uPx:{value:.001},uCol:{value:new THREE.Color()},uA:{value:.3}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,uniforms:u,
  vertexShader:`attribute vec4 aS;varying vec2 vC;varying float vA;uniform vec3 uB,uOff,uAx;uniform float uLen,uSn,uT,uPx;
void main(){vC=position.xy;vec3 q=mod(aS.xyz*uB+uOff,uB)-.5*uB;if(uSn>.5){q.x+=sin(uT*(.7+aS.w)+aS.w*40.)*.35;q.z+=cos(uT*(.6+aS.w*.8)+aS.w*70.)*.35;}
 vec3 v=mat3(viewMatrix)*q;float d=max(.01,-v.z);vec3 a=mat3(viewMatrix)*uAx,s=cross(a,v);s=s/max(length(s),.001);vec3 p;
 if(uSn>.5){float r=max(.014+.02*aS.w,d*uPx*1.1);p=v+vec3(position.xy*r,0.)+a*position.y*uLen*.5;}else p=v+a*position.y*uLen*(.6+.8*aS.w)*.5+s*position.x*max(.0045,d*uPx*.75);
 vA=smoothstep(.7,2.4,d)*(1.-smoothstep(8.,12.4,length(q)));gl_Position=projectionMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 vC;varying float vA;uniform vec3 uCol;uniform float uA,uSn;void main(){float f=uSn>.5?1.-smoothstep(.35,1.,length(vC)):(1.-abs(vC.x))*(1.-vC.y*vC.y);gl_FragColor=vec4(uCol,clamp(f*vA*uA,0.,1.));}`}));
 m.frustumCulled=false;m.renderOrder=6;m.visible=false;m.name='falling';
 const last=new THREE.Vector3(),cv=new THREE.Vector3(),off=new THREE.Vector3(),vel=new THREE.Vector3(),t=new THREE.Vector3();let first=true;
 return{m,step(dt,cam,p,o,on,h){const n=max(p.ra,p.sn);if(!on||n<.02){m.visible=false;first=true;return;}m.visible=true;const sn=p.sn>p.ra?1:0;g.instanceCount=floor(N*clamp(n,0,1));
   t.copy(cam.position).sub(last);last.copy(cam.position);if(first||t.length()>60*max(dt,.016)*4)t.set(0,0,0);first=false;t.divideScalar(max(dt,.004));cv.lerp(t,1-exp(-9*dt));
   const w=1+p.wi*(sn?3.4:5.5);vel.set(w*.8,sn?-1.5:-10.5,w*.45);off.addScaledVector(vel,dt);u.uOff.value.set(...['x','y','z'].map(k=>((off[k]-cam.position[k])%B[k]+B[k])%B[k]));for(const k of['x','y','z'])off[k]%=B[k];
   t.copy(vel).sub(cv);const s=t.length();u.uAx.value.copy(t).divideScalar(max(s,.01));u.uLen.value=sn?clamp(s*.012-.03,0,.5):clamp(s*.034,.3,1.5);u.uSn.value=sn;u.uT.value=(u.uT.value+dt)%600;u.uPx.value=2*tan(cam.fov*RAD/2)/max(h,200);
   const l=lum(o.hem)*o.hi*(sn?1.25:.85)+(sn?.12:.1);u.uCol.value.setRGB(l*.95,l,l*1.06);u.uA.value=sn?.95:.34/(1+max(0,s-40)*.012);}};}

export function createSky({touch,scene}){
 const pick={time:'real',season:'real',weather:'real'};try{const s=JSON.parse(localStorage.getItem('city-sky')||'{}');for(const k in pick)if(CHOICES[k].some(c=>c[0]==s[k]))pick[k]=s[k];}catch{}
 const P={el:6,az:258.2*RAD,am:0,...ZERO,cov:0,wet:0,mo:7},SUN=new THREE.Vector3(),MOON=new THREE.Vector3(-.35,.62,.7).normalize(),LD=new THREE.Vector3(),drops=falling(touch);scene.add(drops.m);
 let la=50,lo=7,live=null,liveAt=null,asking=0,ask_=0,failed=false,trip=null,snap=true,o=null,seen=null,quick=0,flash=0,bolt=6,boom=-1,onLive=null,hold=null;const when=()=>hold||pick.time; // hold: a night ride keeps the night until the player picks a time
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const south=()=>la<0,now=()=>Date.now();
 // the calendar as a number from 1 to 13, moved by half a year south of the equator, so that 7 is always summer
 function month(){if(pick.season!='real')return MONTH[pick.season];const d=new Date(now()),m=1+d.getUTCMonth()+(d.getUTCDate()-1)/30.5;return south()?(m+5)%12+1:m;}
 function moment(){let t=now()+quick*180e3;if(pick.season!='real'){const m=(MONTH[pick.season]-1+(south()?6:0))%12,y=new Date(t).getUTCFullYear();t=Date.UTC(y,floor(m),1+floor(m%1*30))+t%864e5;}return t;}
 function goal(){const T={...ZERO};let el,az;const h=when(),f=h in FIXED?h:h=='real'&&trip;if(f){[el,az]=FIXED[f];if(f=='day'&&south())az=335;T.am=f=='dawn'?1:0;}else{[el,az]=sunAt(la,lo,moment());T.am=az<180?1:0;}T.el=el;T.az=az*RAD;
  const L=live;if(pick.weather!='real')Object.assign(T,WX[pick.weather]);else if(L){T.cl=L.cl;T.wi=L.wi;T.th=L.th;T.fo=L.fo;let f=L.ra+L.sn,s=L.sn>0;if(pick.season=='winter')s=f>0;else if(pick.season=='summer')s=false;T.ra=s?0:f;T.sn=s?f:0;if(f)T.fo=max(T.fo,s?.2:.06+.08*f);}
  T.mo=month();T.wet=T.ra>0?clamp(.45+T.ra,0,1):0;T.cov=pick.season=='winter'?(T.ra?.3:.85):pick.season=='real'&&L&&pick.weather!='snow'?clamp(L.snow/.07,0,1):0;if(T.sn)T.cov=max(T.cov,pick.weather=='snow'?1:.3+.4*T.sn);return T;}
 function shares(){const m=P.mo,s=pick.season!='real'?1:ss(18,36,abs(la)),bump=(c,w)=>exp(-((((m-c+18)%12-6)/w)**2));U.uAut.value=s*ss(9.55,10.5,m)*(1-ss(11.95,12.2,m));U.uBlo.value=s*bump(4.45,.75);U.uBare.value=s>.5&&(m>11.85||m<3.75)?1:0;U.uCov.value=P.cov;U.uWet.value=P.wet;
  let i=0;while(i<3&&m>GRASS[i+1][0])i++;const a=GRASS[i],b=GRASS[i+1],t=clamp((m-a[0])/(b[0]-a[0]),0,1);U.uGrass.value.set(...[1,2,3].map(k=>lerp(1,lerp(a[k],b[k],t),s)));}
 function place(){const e=P.el*RAD;SUN.set(sin(P.az)*cos(e),sin(e),-cos(P.az)*cos(e));if(P.el>-3.5)LD.set(SUN.x,max(.34,SUN.y),SUN.z).normalize();else LD.copy(MOON);}
 async function ask(){const k=[la,lo],n=++ask_;asking=now();try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(2)}&longitude=${lo.toFixed(2)}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,snow_depth&timezone=auto`);if(!r.ok)throw 0;const a=await r.json(),c=a.current;if(n!=ask_)return;const w=WMO[c.weather_code]||WMO[0];
   live={cl:clamp((c.cloud_cover||0)/100,0,1)**1.25,ra:w[1]||0,sn:w[2]||0,fo:w[3]||0,th:w[4]||0,wi:clamp((c.wind_speed_10m||0)/60,.05,1),snow:c.snow_depth||0,temp:c.temperature_2m,word:w[0],off:a.utc_offset_seconds||0};if(live.ra||live.sn)live.cl=max(live.cl,.7);liveAt=k;failed=false;}catch{if(n==ask_){failed=true;live=null;liveAt=null;}}onLive?.();}
 const far=()=>!liveAt||abs(la-liveAt[0])>.25||abs(wrap((lo-liveAt[1])*RAD))/RAD*cos(la*RAD)>.25;
 const self={P,SUN,LD,MOON,pick,U,get o(){return o;},get flash(){return flash;},get live(){return live;},get trip(){return trip;},set onLive(f){onLive=f;},drops:drops.m,
  at(a,b){la=a;lo=wrap(b*RAD)/RAD;if(pick.weather!='real'&&pick.season!='real')return;const t=now()-asking;if(far()?t>(failed?6e4:8e3):t>9e5)ask();},
  // a new place, out of sight: nothing has to change slowly
  arrive(a,b){la=a;lo=wrap(b*RAD)/RAD;if(far()){live=null;ask();}snap=true;},
  settle(){snap=true;},mood(m){trip=m;},get hold(){return hold;},set hold(v){hold=v;},choose(k,v){pick[k]=v;if(k=='time')hold=null;if(k=='time')quick=0;try{localStorage.setItem('city-sky',JSON.stringify(pick));}catch{}if(v=='real')self.at(la,lo);},
  words(){const L=live,l=[],off=L?L.off:round(lo/15)*3600;if(hold)l.push('Night, for the ride');else if(pick.time=='real'&&!trip||pick.time=='fast'){const d=new Date(now()+quick*180e3+off*1000);l.push(String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0'));}else if(pick.time=='real')l.push('The day passes with the kilometres');if(pick.weather=='real')l.push(L?`${L.word}, ${round(L.temp)} °C`:failed?'the weather service is not answering':'asking for the weather');return l.join(', ');},
  // the hour at the place, 0 to 24, and the day of the week: for the traffic
  clock(){const h=when(),f=h in FIXED?h:h=='real'&&trip;if(f&&f in HOURS)return[HOURS[f],3];const d=new Date(now()+quick*180e3+(live?live.off:round(lo/15)*3600)*1000);return[d.getUTCHours()+d.getUTCMinutes()/60,d.getUTCDay()];},
  // returns true when the light has changed
  step(dt,still){if(pick.time=='fast')quick+=dt;const T=goal(),k=snap?1:1-exp(-1.1*dt),q=snap?1:1-exp(-.55*dt);
   const de=T.el-P.el;P.el+=snap?de:pick.time=='fast'?de:clamp(de*k,-14*dt,14*dt);P.az+=wrap(T.az-P.az)*(pick.time=='fast'?1:k);P.am=lerp(P.am,T.am,pick.time=='fast'?1-exp(-dt):k);for(const n of['cl','fo','wi'])P[n]=lerp(P[n],T[n],q);for(const n of['ra','sn'])P[n]=lerp(P[n],T[n],k);P.th=T.th;
   P.wet=lerp(P.wet,T.wet,snap?1:1-exp(-(T.wet>P.wet?.35:.12)*dt));P.cov=lerp(P.cov,T.cov,snap?1:1-exp(-.3*dt));P.mo=T.mo;snap=false;
   if(P.th&&!still){if((bolt-=dt)<0){bolt=5+random()*11;flash=calm?.25:1;boom=.5+random()*2.4;}}if(flash>0)flash=flash<.02?0:flash*exp(-5*dt);let thunder=false;if(boom>0&&(boom-=dt)<=0)thunder=true;
   place();shares();const v=[P.el*.4,P.az*8,P.am*20,P.cl*20,P.ra*20,P.sn*20,P.fo*20,P.th*20],ch=!seen||v.some((x,i)=>abs(x-seen[i])>.04);if(ch){seen=v;o=palette(P.el,P.am,P);}return{changed:ch,thunder};},
  fall(dt,cam,on,h){drops.step(dt,cam,P,o,on,h);}};
 return self;}
