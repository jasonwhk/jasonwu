// The jet: a twin-engined fighter with the paint of the car, nose towards -z, wheels at y=0; its flames, its vapour and its roar.
import * as THREE from 'three';
import {join,loft,wing,bar} from './hull.js?v=48';
const {PI,sin,cos,min,max,abs,exp}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
export const BOOM=340;

const VS='varying vec2 q;varying vec3 vN,vV;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}';
// the flame: thin at its edge, blue-white at the nozzle, orange behind, with the bright knots that stand in the jet of an afterburner
const flameMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide,uniforms:{uP:{value:0},uT:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 q;varying vec3 vN,vV;uniform float uP,uT;
void main(){float x=clamp(q.y,0.,1.),e=abs(dot(vN,vV))/max(length(vN)*length(vV),1e-4),k=.5+.5*cos(x*31.);k*=k;k*=k*exp(-x*2.6);// no pow: Apple's chips make a broken pixel of pow(0.,4.), and the glow spreads it into a black box
 float a=smoothstep(.12,.9,e)*(1.-smoothstep(.15,1.,x))*(.86+.14*sin(uT*71.+x*23.));
 vec3 c=mix(vec3(.55,.72,1.6),vec3(1.7,.62,.2),smoothstep(0.,.55,x))*a*(.3+.9*k);gl_FragColor=vec4(c*uP,0.);}`});
// the shell of vapour that stands around the jet for a moment on the way through the speed of sound
const coneMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uP:{value:0},uL:{value:new THREE.Color(1,1,1)}},vertexShader:VS,fragmentShader:`varying vec2 q;varying vec3 vN,vV;uniform float uP;uniform vec3 uL;
void main(){float e=1.-abs(dot(vN,vV))/max(length(vN)*length(vV),1e-4);gl_FragColor=vec4(uL,uP*smoothstep(0.,.35,q.y)*(1.-smoothstep(.55,1.,q.y))*(.25+.75*e*e));}`});

export function buildJet(paint,glow){const g=new THREE.Group(),M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o}),add=(m,...G)=>join(g,m,G),both=f=>[-1,1].map(f);
 const dark=M('#1b1c21',{roughness:.6}),grey=M('#8d939b',{metalness:.35,roughness:.42}),steel=M('#6d655d',{metalness:.9,roughness:.36,side:THREE.DoubleSide}),glass=M('#1a1a16',{metalness:.85,roughness:.07,envMapIntensity:1.9}),black=M('#08080a',{roughness:.95});
 // body: a slim nose that widens into the broad back over the two engines
 add(paint,loft([[-7.05,.27,.25,1.74],[-6.4,.4,.37,1.76],[-5.4,.55,.52,1.81],[-4.2,.68,.64,1.86],[-3,.8,.7,1.86,.75],[-1.6,1,.7,1.83,.66],[.2,1.24,.66,1.8,.58],[2.2,1.34,.62,1.78,.55],[4,1.32,.58,1.77,.55],[5.3,1.24,.5,1.77,.6],[6.1,1.12,.36,1.78,.7],[6.5,.9,.1,1.8,.8]],36));
 add(paint,loft([[-2.3,.42,.36,2.2],[-1.2,.42,.38,2.25],[.4,.36,.36,2.2],[2.2,.28,.3,2.12],[4.4,.16,.2,2.08],[6.2,.05,.06,2]],16));
 add(grey,loft([[-8.35,.012,.012,1.71],[-8.2,.05,.05,1.71],[-7.7,.15,.145,1.72],[-7.05,.272,.252,1.74]],24),bar([0,1.71,-8.9],[0,1.71,-8.3],.014));
 // engines and air intakes, their lips raked back
 add(paint,...both(s=>loft([[1.4,.5,.5,1.62],[3,.6,.6,1.64],[5,.62,.61,1.68],[6.25,.57,.57,1.72]],24).translate(s*.74,0,0)));
 const rake=q=>{const p=q.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);if(z<-1)p.setZ(i,z-(p.getY(i)-1.5)*.55*clamp((-1-z)/1.6,0,1));}q.computeVertexNormals();return q;};
 add(paint,...both(s=>rake(loft([[-2.65,.36,.5,1.52,.36],[-2.2,.39,.53,1.52,.38],[-.6,.45,.55,1.55,.45],[1.2,.46,.52,1.6,.6],[2.4,.3,.36,1.64,.8]],28)).translate(s*1.12,0,0)));
 add(black,...both(s=>rake(loft([[-2.655,.335,.475,1.52,.36],[-2.64,.01,.01,1.52,.36]],28)).translate(s*1.12,0,0)));
 add(grey,...both(s=>rake(loft([[-2.7,.352,.492,1.52,.36],[-2.62,.372,.512,1.52,.36],[-2.5,.383,.523,1.52,.36]],28)).translate(s*1.12,0,0)));
 // wings with strakes along the nose, tail planes, two fins that lean outwards
 add(paint,...both(s=>wing(s*.45,s*1.5,6.2,4,-4.5,-.7,1.98,1.9,.022)),...both(s=>wing(s*1.15,s*4.6,4.9,1.95,-.9,2.15,1.88,1.78,.05)),...both(s=>wing(s*1.05,s*2.9,2.35,1.3,4.75,6,1.72,1.66,.045)));
 add(grey,...both(s=>wing(s*4.6,s*5.35,1.95,1.25,2.15,2.95,1.78,1.76,.05)),...both(s=>wing(s*2.9,s*3.3,1.3,1,6,6.35,1.66,1.65,.045)));
 const fin=(a,b,c0,c1,z0,z1,s)=>{const q=wing(a,b,c0,c1,z0,z1,0,0,.05);q.rotateZ(PI/2-s*.36);return q.translate(s*1,2.05,3.1);};
 add(paint,...both(s=>fin(0,2.05,2.75,1.6,0,1.55,s)));add(grey,...both(s=>fin(2.05,2.5,1.6,1.25,1.55,1.95,s)));
 // rails with a tank each at the tips of the wings, flaps and the small things
 add(grey,...both(s=>loft([[1.2,.01,.01,1.76],[1.6,.07,.07,1.76],[4,.075,.075,1.76],[4.3,.05,.05,1.76]],10).translate(s*5.4,0,0)));
 add(dark,...both(s=>bar([s*1.5,1.93,2.95],[s*4.3,1.83,3.45],.012)),...both(s=>bar([s*2.6,1.86,.75],[s*2.6,1.8,3.2],.01)),bar([0,2.62,.4],[0,2.86,.6],.018),...both(s=>bar([s*.5,1.62,-6.1],[s*.72,1.6,-6.3],.014)));
 // canopy: gold-dark glass in a frame
 add(glass,loft([[-5.65,.05,.03,2.24],[-5.2,.27,.2,2.25],[-4.5,.42,.4,2.28],[-3.7,.47,.5,2.33],[-2.9,.46,.47,2.36],[-2.1,.37,.33,2.36],[-1.5,.2,.16,2.36]],24));
 add(dark,loft([[-4.66,.415,.385,2.275],[-4.65,.43,.415,2.28],[-4.55,.44,.425,2.283],[-4.54,.42,.395,2.283]],24),loft([[-2.34,.41,.385,2.36],[-2.33,.42,.4,2.36],[-2.24,.41,.385,2.36],[-2.23,.39,.36,2.36]],24));
 // nozzles: petals of heat-stained steel, a glow within
 const hot=new THREE.MeshBasicMaterial({color:0}),flames=[],fm=flameMat();for(const s of[-1,1]){const P=[[.57,0],[.6,.18],[.585,.55],[.47,1.05],[.44,1.05],[.52,.5],[.5,.05]].map(([r,z])=>new THREE.Vector2(r,z)),n=new THREE.LatheGeometry(P,22).toNonIndexed();n.computeVertexNormals();n.rotateX(PI/2);const q=new THREE.Mesh(n,steel);q.castShadow=true;q.position.set(s*.74,1.72,6.2);g.add(q);const h=new THREE.Mesh(new THREE.CircleGeometry(.5,24),hot);h.position.set(s*.74,1.72,6.4);g.add(h);
  for(const[r,l]of[[.43,7.5],[.25,4.6]]){const c=new THREE.CylinderGeometry(r*.25,r,l,20,12,true);c.translate(0,l/2,0).rotateX(PI/2);const f=new THREE.Mesh(c,fm);f.position.set(s*.74,1.72,7.1);f.renderOrder=6;f.visible=false;g.add(f);flames.push(f);}}
 const heat=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));heat.position.set(0,1.72,7.9);g.add(heat);
 // wheels, folded away in the air
 const gear=new THREE.Group(),W=(x,z,r,w)=>new THREE.CylinderGeometry(r,r,w,18).rotateZ(PI/2).translate(x,r,z);join(gear,grey,[bar([0,.3,-4.7],[0,1.4,-4.45],.055),bar([0,.75,-4.6],[0,1.35,-3.7],.03),...both(s=>bar([s*1.45,.38,2],[s*1.2,1.4,1.75],.075)),...both(s=>bar([s*1.35,.75,1.9],[s*1.05,1.4,2.8],.035))]);join(gear,black,[W(-.1,-4.7,.27,.12),W(.1,-4.7,.27,.12),W(-1.55,2,.38,.24),W(1.55,2,.38,.24)]);join(gear,paint,[new THREE.BoxGeometry(.03,.55,1).translate(-.3,1.02,-4.5),new THREE.BoxGeometry(.03,.55,1).translate(.3,1.02,-4.5),...both(s=>new THREE.BoxGeometry(.03,.6,1.3).translate(s*1.72,.98,2))]);g.add(gear);
 // the number on fins and wing
 {const c=document.createElement('canvas');c.width=512;c.height=192;const q=c.getContext('2d');q.font='700 170px "Barlow Condensed",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#f4efe6';q.fillText('ACM 27',256,104,490);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false});
  for(const s of[-1,1]){const a=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.43),m);a.geometry.rotateY(s*PI/2);a.geometry.translate(s*.075,.95,1.9);a.geometry.rotateZ(-s*.36);a.position.set(s*1,2.05,3.1);g.add(a);}
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.7,.62).rotateX(-PI/2).rotateZ(-.03).translate(-2.75,2.0,1.9),m));}
 const lamps=[];for(const[x,y,z,c,k]of[[-5.45,1.78,2.6,'#ff2a2a',.75],[5.45,1.78,2.6,'#2aff6a',.75],[0,2.9,.7,'#ff5a4a',1.1],[0,1.05,1,'#ffffff',1.2]]){const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(c).multiplyScalar(1.6),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));l.position.set(x,y,z);l.scale.setScalar(k);g.add(l);lamps.push(l);}
 const cm=coneMat(),cone=new THREE.Mesh(new THREE.CylinderGeometry(4.6,1.1,5.5,40,8,true).rotateX(PI/2).translate(0,1.8,2.2),cm);cone.visible=false;cone.renderOrder=6;g.add(cone);
 let time=0,burn=0,vap=0,legs=1;
 g.userData={jet:true,eye:[0,2.62,-4.15],tips:[[-5.45,1.78,4.2],[5.45,1.78,4.2]],belly:.75,flash(){vap=1;},get burn(){return burn;},
  // power 0…1: 0 idle, .4 dry thrust, 1 afterburner; down = wheels out
  pose(dt,power,down,light){time+=dt;burn=lerp(burn,power,1-exp(-(power>burn?5:3.5)*dt));const ab=clamp((burn-.5)*2,0,1),fl=.94+.06*sin(time*53);fm.uniforms.uP.value=ab*1.25;fm.uniforms.uT.value=time%100;for(const f of flames){f.visible=ab>.02;f.scale.set(1,1,(.35+.75*ab)*fl);}hot.color.setRGB(.12+burn*.7+ab*1.1,.02+burn*.16+ab*.75,.01+ab*.75);heat.material.color.setRGB(1,.55,.25).multiplyScalar(ab*.11*fl);heat.scale.setScalar(2.6+1.6*ab);heat.visible=ab>.02;
   legs=clamp(legs+(down?dt:-dt)*.9,0,1);gear.visible=legs>.02;gear.scale.y=.25+.75*legs;gear.position.y=(1-legs)*1.15;const p=time%1.2;lamps[2].visible=p<.09;lamps[3].visible=p>.16&&p<.22;
   vap=max(0,vap-dt*.85);cone.visible=vap>.01;cm.uniforms.uP.value=sin(PI*min(1,vap))*.8;if(light)cm.uniforms.uL.value.copy(light);}};
 g.rotation.order='YXZ';return g;}

// the roar: low thunder, the hiss of the air and the whine of the turbine, out of one stretch of noise
export function createRoar(ac,out,noise){const src=()=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;s.start(0,Math.random()*1.5);return s;},band=(type,f,q)=>{const b=ac.createBiquadFilter(),g=ac.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;src().connect(b).connect(g).connect(out);return{f:b.frequency,g:g.gain};};
 const low=band('lowpass',140,.8),mid=band('bandpass',520,.5),air=band('highpass',2400,.3),osc=ac.createOscillator(),wg=ac.createGain();osc.type='triangle';osc.frequency.value=2100;wg.gain.value=0;osc.connect(wg).connect(out);osc.start();let quiet=true;
 return{set(on,v=0,burn=0,thin=0){if(!on&&quiet)return;quiet=!on;const t=ac.currentTime,k=on?lerp(1,.45,thin):0,s=(p,x)=>p.setTargetAtTime(x,t,.12);s(low.g,k*(.5+burn*1));s(low.f,110+burn*150);s(mid.g,k*(.1+burn*.3));s(mid.f,380+burn*420);s(air.g,k*min(.09,v*.00016));s(wg.gain,k*.012);s(osc.frequency,1500+burn*900+min(v,500)*1.6);},
  boom(){const t=ac.currentTime;for(const d of[0,.11]){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),q=ac.createGain();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(260,t+d);f.frequency.exponentialRampToValueAtTime(45,t+d+1.1);q.gain.setValueAtTime(.0001,t+d);q.gain.exponentialRampToValueAtTime(2.6,t+d+.012);q.gain.exponentialRampToValueAtTime(.001,t+d+1.5);s.connect(f).connect(q).connect(out);s.start(t+d);s.stop(t+d+1.6);}}};}
