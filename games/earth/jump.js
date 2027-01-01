// The way in: from a platform in orbit, in a space suit, down to the car. space.js draws the Earth from wherever this file says the eye is;
// below 180 m the game's own picture takes over (world.js), still with the numbers from here. Positions are metres east, up and south
// of the place that was asked for, the same axes as in the city, so nothing jumps when the city appears.
import * as THREE from 'three';
import {GLOW,buildSuit,buildPlatform,buildCanopy,buildAir,buildBeacon,orbitScene,POSE,mix,strike,stroll} from './suit.js?v=62';
const {PI,sin,cos,min,max,abs,exp,log,hypot,atan2,round,sqrt}=Math,clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const TOP=4.2e5,HAND=180;const WAIT=5300,PULL=430,BACK=2100;
export function createJump(X){const{scene,cam,S,key_,stick,touch,renderer,show,note,calm}=X,$=id=>document.getElementById(id),V3=THREE.Vector3;
 const fs=new THREE.Scene(),fc=new THREE.PerspectiveCamera(58,1,.1,4e4),sun=new THREE.DirectionalLight(0xffffff,3.4),hemi=new THREE.HemisphereLight(0x8fb4ff,0x44659c,.55),eye=new V3(),q=new THREE.Quaternion(),sl=new V3(0,1,0);
 fs.add(sun,sun.target,hemi);if(!touch){sun.castShadow=true;sun.shadow.mapSize.setScalar(2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:80});sun.shadow.normalBias=.02;}
 // p: the feet; yaw: where one faces; w: how fast one sinks; open: how far the parachute is
 let on=false,suited=false,ph='',t=0,T=0,p=new V3(),v=new V3(),yaw=0,turn=0,bank=0,w=0,open=-1,fell=-1,hand=0,tgt=null,face=0,suit=null,plat=null,can=null,air=null,bea=null,rig=null,env=null,name='',pose=POSE.stand,D=24,PT=.1,LF=0,SD=0,YO=0,O=[0,0],OT=0,enter=0,d0=null,q0=new THREE.Quaternion(),plasma=0,shake=0,gnd=0,inMain=false,h=TOP,stepP=0,run=false,runT=0,ended=null,auto_=null,breath=null,pat=new V3(0,0,0),landT=9,roofT=-9,flown=0,steer=false,aim=0,hr=1e9,py=0,lift=0,base=0;
 const u=new V3(),l=new V3(),m4=new THREE.Matrix4(),UP=new V3(0,1,0),keys={up:0,down:0,left:0,right:0};
 const input=()=>({x:clamp((keys.right-keys.left)+stick.x,-1,1),y:clamp((keys.up-keys.down)+stick.y,-1,1)});
 const KM={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
 addEventListener('keydown',e=>{if(!on||e.ctrlKey||e.metaKey||ph=='come'&&e.code!='Escape')return;if(KM[e.code]){keys[KM[e.code]]=1;e.preventDefault();}else if(!e.repeat&&(e.code=='Space'||e.code=='Enter')){e.preventDefault();act();}else if(e.code=='Escape'&&!e.repeat)skip();},true);
 addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=0;});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});
 {let id=null,x=0,y=0;X.view.addEventListener('pointerdown',e=>{if(on){id=e.pointerId;x=e.clientX;y=e.clientY;}});addEventListener('pointermove',e=>{if(e.pointerId!=id||!on)return;O[0]-=(e.clientX-x)*.006;O[1]=clamp(O[1]+(e.clientY-y)*.004,-.9,.9);OT=1.6;x=e.clientX;y=e.clientY;});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId==id)id=null;});}
 $('jumpGo').onclick=e=>{e.currentTarget.blur();act();};$('jumpSkip').onclick=e=>{e.currentTarget.blur();skip();};
 let lab='',hint='',hT=0;const label=(a,b)=>{if(a!=lab){lab=a;$('jumpGo').textContent=a||'';$('jumpGo').classList.toggle('off',!a);}if(b!=hint){hint=b;$('jumpS').textContent=b;}};
 function act(){if(ph=='stand'){ph='leap';t=0;X.audio();X.burst(300,.25,.3);}else if(ph=='fall'&&h<1900&&gnd!=null&&X.city())pull();}
 function pull(){ph='chute';t=0;open=0;can?.g.removeFromParent();can?.dispose();fell=-1;can=buildCanopy();rig.add(can.g);can.g.position.y=.5;if(inMain)X.compile(rig);X.burst(900,.9,.5);X.burst(160,.8,.9);shake=calm?0:.5;}
 // the suit, the platform and the light, made when somebody is about to jump
 function prepare(n){drop();name=n;suit=buildSuit();rig=new THREE.Group();rig.rotation.order='YXZ';rig.add(suit.g);plat=buildPlatform(n,touch);air=buildAir(touch);fs.add(rig,plat.g,air.g);const o=orbitScene();o.sun.set(-.5,.78,.36).normalize();const pm=new THREE.PMREMGenerator(renderer);env=pm.fromScene(o.s,.01);pm.dispose();o.dispose();fs.environment=env.texture;
  on=true;suited=true;ph='wait';t=T=0;p.set(0,TOP,BACK+.42);pat.set(0,TOP,BACK);v.set(0,0,0);yaw=turn=bank=w=0;open=fell=-1;tgt=null;D=26;PT=.12;YO=PI-.75;LF=SD=0;O=[0,0];enter=0;d0=null;plasma=shake=0;gnd=null;hr=1e9;steer=false;inMain=false;h=TOP;pose=POSE.stand;run=false;hand=flown=0;lab=hint='-';label('','');document.body.classList.add('jump');$('jumpH').textContent='';}
 // the eye is near enough: off is where it is, seen from the place on the ground
 function begin(off,quat){if(ph!='wait')return;ph='come';t=0;d0=off.clone();q0.copy(quat);enter=1;}
 // the city stands: the car waits at the kerb, and this is where to come down
 function city(at,f){tgt=at;face=f;bea=buildBeacon();bea.g.position.set(S.own.x,S.own.y,S.own.z);bea.set(0,3000,0);scene.add(bea.g);}
 function floorAt(x,z){return X.ready(x,z)?X.ground(x,z):tgt?.y??0;}
 // the ground or the roof right below
 const below=()=>max(floorAt(p.x,p.z),tgt&&X.roof(p.x,p.z,max(p.y,py)+.4)?.y||-1e9);
 // on the way through the houses' heights: a roof carries one for a few steps, a wall turns one away
 function houses(){let roof=null;const d=X.wallDist(p.x,p.z),onto=T-roofT<1.6||d==0;X.walls(p.x,p.z,(s,i,x,z)=>{if(p.y>s[i+7]+.6||p.y<s[i+6]-3)return;const ax=s[i],az=s[i+1],dx=s[i+2]-ax,dz=s[i+3]-az,L=hypot(dx,dz)||1,k=clamp(((x-ax)*dx+(z-az)*dz)/L,0,L),ex=x-ax-dx/L*k,ez=z-az-dz/L*k,e=hypot(ex,ez),sd=(x-ax)*s[i+4]+(z-az)*s[i+5];if(e>2.2)return;if(sd<0&&p.y>s[i+7]-(steer?9:3)){roof=max(roof??-1e9,s[i+7]+.6);return;}if(onto){roof=max(roof??-1e9,min(s[i+7]+.6,p.y+.25));return;}if(sd<0){if(e<1.5){p.x+=s[i+4]*(1.2-sd);p.z+=s[i+5]*(1.2-sd);}}else if(e<1.1&&e>1e-3){p.x+=ex/e*(1.1-e);p.z+=ez/e*(1.1-e);}});
  if(roof==null&&d==0)X.walls(p.x,p.z,(s,i)=>{if(p.y<s[i+7]+.6&&p.y>s[i+7]-4)roof=max(roof??-1e9,s[i+7]+.6);});return roof;}
 function move(dt,opn){const I=input(),any=abs(I.x)+abs(I.y)>.12;hand=any?1:max(0,hand-dt/2.5);if(any)flown+=dt;const m=min(1,hand*1.6),TX=tgt||{x:0,y:0,z:0},dx=TX.x-p.x,dz=TX.z-p.z,far=hypot(dx,dz),ch=ph=='chute';
  const g=h<700&&tgt?floorAt(p.x,p.z):TX.y;gnd=g;h=p.y-g;if(ch&&any){steer=true;aim=6;}else aim-=dt;hr=h<700&&tgt?p.y-below():h;
  // sinking: with the speed of a comet up there, like a body with a parachute at the end
  let want=ch?(8.5+.05*max(0,hr))*(1+.75*max(0,I.y))*(1-.35*max(0,-I.y)):(58+.17*h)*(1+.5*max(0,I.y))*(1-.3*max(0,-I.y));
  if(!ch&&!opn)want=min(want,max(0,(h-WAIT)*.55));
  if(ph=='fall'&&t<6){const fr=9.8*t;want=lerp(min(fr,want),want,ss(1.5,6,t)**2);w=want;}else w+=(want-w)*(1-exp(-(ch?2.6:3)*dt));
  if(ch&&hr<7)w=min(w,lerp(2.2,8,ss(0,7,hr)));
  const left=ch?log((8.5+.05*max(0,h))/8.5)/.05+.6:log((58+.17*max(h,PULL))/(58+.17*PULL))/.17;
  // without a hand on it the way leads to the car by itself
  const top=ch?lerp(13,23,ss(40,110,h)):lerp(75,140,ss(1500,2.5e4,h)),go=ch?far:max(0,far-110),k=go>.01?min(top,go/max(.8,left*(ch?.66:.75)))/far:0,to=ch&&far<9?wrap(face-yaw):wrap(atan2(-dx,-dz)-yaw);
  const sp=ch?10.5+5*max(0,I.y)-6.5*max(0,-I.y):30+34*max(0,I.y)-30*max(0,-I.y);let tr=lerp(far>(ch?4:60)||ch?clamp(to*1.1,-.75,.75):0,-I.x*(ch?.95:1.1),m);turn+=(tr-turn)*(1-exp(-3.2*dt));yaw+=turn*dt;
  const ax=lerp(dx*k,-sin(yaw)*sp,m),az=lerp(dz*k,-cos(yaw)*sp,m);// let go above a roof after steering there: straight down onto it
  const sit=ch&&!any&&aim>0&&hr<32&&h-hr>3;if(sit){aim=max(aim,1);const r=exp(-2.6*dt);v.x*=r;v.z*=r;turn*=r;}else if(ph=='fall'&&t<2.5){/* the leap goes on */}else{const r=1-exp(-(ch?1.9:1.4)*dt);v.x+=(ax-v.x)*r;v.z+=(az-v.z)*r;}
  p.x+=v.x*dt;p.z+=v.z*dt;p.y-=w*dt;
  // not further away than the city is built
  if(h<2e4){const R=touch?330:520,e=hypot(p.x-TX.x,p.z-TX.z),lim=max(R,min(e,R+h*.25));if(e>lim){p.x=TX.x+(p.x-TX.x)/e*lim;p.z=TX.z+(p.z-TX.z)/e*lim;}}
  bank+=(clamp(-turn*(ch?.5:.75),-.6,.6)-bank)*(1-exp(-4*dt));h=p.y-g;return I;}
 function arrive(top){ph='land';landT=0;const y=top??floorAt(p.x,p.z);p.y=y;S.chute=false;const s=min(3.2,hypot(v.x,v.z));Object.assign(S,{x:p.x,z:p.z,y,vx:-sin(yaw)*s,vz:-cos(yaw)*s,vy:0,vf:s,h:yaw});X.burst(420,.9,.25);fell=.001;const c=can.g;c.removeFromParent();c.position.set(p.x,y,p.z);c.rotation.set(0,yaw,0,'YXZ');scene.add(c);document.body.classList.remove('jump');on=false;X.down(hypot(p.x-tgt.x,p.z-tgt.z),flown>2,top!=null);}
 // off a roof again: over the edge at a run, or straight up with the jets of the suit, high enough to glide to the car
 function leap(up){if(on||!suited||!tgt)return;const a=tgt,d=hypot(a.x-S.x,a.z-S.z),c=X.heading();on=true;ph='lift';t=0;run=false;steer=false;aim=0;flown=hand=bank=turn=0;open=-1;p.set(S.x,S.y,S.z);py=base=p.y;yaw=S.h;lift=up?clamp(d*.55,16,80):1.2;v.set(up?0:-sin(yaw)*6.5,0,up?0:-cos(yaw)*6.5);w=up?-5:-4;D=3.6;PT=.28;YO=wrap(c-yaw);LF=SD=0;O=[0,0];S.chute=true;lab=hint='-';for(const k in keys)keys[k]=0;document.body.classList.add('jump');pose=POSE.crouch;place_();look(0);X.burst(up?700:300,up?.9:.4,up?1.2:.3);}
 function rise(dt){const top=base+lift,left=top-p.y;if(lift>2){w+=(-min(24,max(2,left*1.5))-w)*(1-exp(-4*dt));const dx=tgt.x-p.x,dz=tgt.z-p.z,f=hypot(dx,dz)||1,k=1-exp(-1.2*dt);if(t>.5){yaw+=wrap(atan2(-dx,-dz)-yaw)*(1-exp(-2*dt));v.x+=(dx/f*9-v.x)*k;v.z+=(dz/f*9-v.z)*k;}X.jet(p.x+sin(yaw)*.35,p.y+.7,p.z+cos(yaw)*.35,1);plasma=0;}else w+=9.8*dt;
  p.x+=v.x*dt;p.z+=v.z*dt;p.y-=w*dt;gnd=floorAt(p.x,p.z);h=p.y-gnd;hr=p.y-below();if(lift>2?left<1.5||t>7:w>1.5)pull();}
 function act3(dt){// what the body does
  let a=POSE.stand,x={};const I=input(),f=calm?.3:1;
  if(ph=='leap')a=POSE.crouch;else if(ph=='fall'){if(t<.9)a=POSE.leap;else{a=I.y>.3?mix(POSE.free,POSE.dive,I.y):I.y<-.3?POSE.slow:POSE.free;const k=ss(3e4,500,h)*.5+plasma;x={r:sin(T*2.3)*.05*f,p:sin(T*1.7)*.045*f,a:[sin(T*13)*.05*k*f+turn*.25,sin(T*12.1+1)*.05*k*f-turn*.25],l:[sin(T*11)*.05*k*f,sin(T*12.7+2)*.05*k*f],k:[sin(T*9)*.07*k*f,sin(T*10+1)*.07*k*f]};}}
  else if(ph=='lift')a=t<.18?POSE.crouch:lift>2?POSE.hang:POSE.leap;else if(ph=='chute'){a=t<1.1?POSE.snap:hr<9?POSE.flare:POSE.hang;const s=sin(T*1.5)*.06;x={l:[s+max(0,-v.y),-s],e:[max(0,-I.x)*.9+max(0,turn)*.5,max(0,I.x)*.9+max(0,-turn)*.5],a:[-max(0,turn)*.5,-max(0,-turn)*.5]};}
  const r=ph=='leap'?9:ph=='fall'&&t<1?7:ph=='chute'&&t<1.1?7:3;pose=mix(pose,a,1-exp(-r*dt));strike(suit,pose,x);}
 // where the eye is
 function look(dt){const k=r=>1-exp(-r*dt);OT-=dt;if(OT<0){O[0]*=exp(-2.5*dt);O[1]*=exp(-2.5*dt);}const up=innerWidth<innerHeight;
  let d,pt,lf,sd,yo=0,rate=1.5;if(ph=='wait'||ph=='come'&&t<1.9){d=up?30:22;pt=.16;lf=0;sd=0;yo=PI-.75;rate=3;}
  else if(ph=='come'||ph=='stand'){d=up?7.2:5.4;pt=.26;lf=.55;sd=up?.25:.95;rate=1.35;}
  // beside the plank, so that it is the jumper who falls past the eye and not the gate
  else if(ph=='leap'||ph=='fall'&&t<1.5){d=up?7.6:6;pt=ph=='leap'?.3:.62;lf=.4;sd=.9;yo=.95;rate=3.4;}
  else if(ph=='fall'){d=up?8.4:6.6;pt=lerp(.62,.98,ss(6e4,7e3,h));pt=lerp(pt,1.22,ss(7500,5200,h));pt=lerp(pt,.8,ss(3000,900,h));lf=.5;sd=0;rate=1.2;}
  else{d=up?15:12.5;pt=lerp(.34,.5,ss(40,300,h));lf=2.6*ss(4,30,h)+.5;sd=0;rate=1.5;if(hr<14){d=up?8:7;pt=.2;}}
  D=D+(d-D)*k(rate);PT+=(pt-PT)*k(rate);LF+=(lf-LF)*k(rate);SD+=(sd-SD)*k(rate);YO+=(yo-YO)*k(rate*.92);
  const a=yaw+YO+O[0],b=clamp(PT+O[1],-1.2,1.45);u.set(-sin(a)*cos(b),-sin(b),-cos(a)*cos(b));l.copy(p);l.y+=1.15+LF;l.x+=cos(a)*SD;l.z-=sin(a)*SD;eye.copy(l).addScaledVector(u,-D);
  shake*=exp(-2.2*dt);const j=(shake+plasma*.05*!calm+(ph=='fall'&&!calm?ss(9000,1500,h)*.012:0));eye.x+=sin(T*47)*j;eye.y+=sin(T*53+1)*j;if(ph=='chute'||ph=='lift'){const g=max(floorAt(eye.x,eye.z),tgt&&X.roof(eye.x,eye.z,p.y+6)?.y||-1e9)+1;if(h<700&&eye.y<g)eye.y=g;}
  m4.lookAt(eye,l.addScaledVector(u,4),UP);q.setFromRotationMatrix(m4);
  // from where the globe was looked at up to the platform: far away fast, close by slowly
  if(d0&&enter>0){enter=max(0,enter-dt/2.6);const e=1-enter,f=enter>0?exp(-12.5*(1-(1-e)**1.7))-exp(-12.5):0;eye.addScaledVector(d0.clone().sub(eye),f);q.slerp(q0,1-ss(.05,.8,e));}}
 function words(){const c=X.city();if(ph=='come'&&t<3.4||ph=='wait')label('','');else if(ph=='stand')label('Jump',touch?'Your car is waiting down there':'Space to jump. Your car is waiting down there');
  else if(ph=='leap')label('','');else if(ph=='fall'){const r=h<1900&&c;label(r?'Open parachute':'',h<WAIT+500&&!c?'The streets are still being built':h>1.3e5||t<4?'':h>4.5e4?'Here comes the atmosphere':r?'It opens by itself at '+round(PULL/10)*10+' m':touch?'Stick to steer, up to dive':'Arrow keys to steer, up to dive');}else if(ph=='chute')label('',t<1?'':'Steer to the light or onto a roof');else if(ph=='lift')label('','');
  if((hT-=1)<0){hT=4;const y=max(0,ph=='chute'&&h<HAND?hr:h);$('jumpH').textContent=ph=='come'||ph=='wait'?'':y>9950?round(y/1000)+' km':(y>300?round(y/10)*10:round(y)).toLocaleString('en-US')+' m';}}
 function place_(){rig.position.copy(p);rig.rotation.set(0,yaw,0);if(ph=='chute'){rig.rotation.x=clamp(-(hypot(v.x,v.z)-9)*.012,-.12,.12)+(t<1.6?sin(t*5)*.22*(1-t/1.6):0);rig.rotation.z=bank;}else if(ph=='fall'&&t>1)rig.rotation.z=bank;}
 // one step of everything; opn: the city is ready to be seen
 function step(dt,opn){T+=dt;t+=dt;if(ph=='come'&&t>3.9){ph='stand';t=0;}
  if(ph=='leap'&&t>.5){ph='fall';t=0;v.set(0,0,-3.3);X.burst(500,.3,.2);}
  if(ph=='lift')rise(dt);
  if(ph=='fall'||ph=='chute'){move(dt,opn);if(ph=='fall'&&t<1.1)p.y+=dt*3*(1-t/1.1);if(ph=='fall'&&(h<PULL||hr<230)&&tgt)pull();if(ph=='chute'){open=min(1,open+dt/1.15);const I=input();can.shape(open<1?1-(1-open)**2*cos(open*5):1,T,0,max(0,-I.x)+max(0,turn)*.6,max(0,I.x)+max(0,-turn)*.6);}}
  plasma=ph=='fall'?ss(1.35e5,9.5e4,p.y)*ss(3.4e4,5.6e4,p.y):0;act3(dt);place_();look(dt);words();
  if(plat&&p.y<TOP-6e4){fs.remove(plat.g);plat.dispose();plat=null;}plat?.blink(T);}
 // the picture of suit and platform, laid over the globe; the eye is its origin so that every digit counts
 const off3=new V3();function frame(o){fc.quaternion.copy(q);fc.position.set(0,0,0);fc.fov=cam.fov;fc.aspect=cam.aspect;const pd=plat?off3.copy(pat).sub(eye).length():0;fc.near=max(.1,min(pd-45,rig.position.distanceTo(eye)-14));fc.far=max(400,pd+80);fc.updateProjectionMatrix();rig.position.copy(p).sub(eye);if(plat)plat.g.position.copy(pat).sub(eye);air.g.position.copy(rig.position);air.g.position.y+=1;air.set(T,plasma*(.62+.1*sin(T*31)),ph=='fall'?ss(1,4,t)*(.25+.75*ss(4e4,8e3,h)):0);
  const k=ss(3e4,7e3,h);sl.copy(o.sun);sun.target.position.copy(rig.position);sun.position.copy(sl).multiplyScalar(40).add(sun.target.position);const b=X.light();GLOW.value=.1*b.night*k;sun.color.set(0xfff4e8).lerp(b.sun.color,k);sun.intensity=lerp(3.5,b.sun.intensity,k);hemi.color.set(0x8fb4ff).lerp(b.hemi.color,k);hemi.groundColor.set(0x44659c).lerp(b.hemi.groundColor,k);hemi.intensity=lerp(.55,b.hemi.intensity,k);const e=h<9000&&scene.environment;fs.environment=e?scene.environment:env.texture;fs.environmentIntensity=e?scene.environmentIntensity:1;beacon();}
 function beacon(){if(!bea||!S.own)return;const c=inMain?cam.position:eye,d=bea.g.position.distanceTo(c);bea.g.position.set(S.own.x,S.own.y,S.own.z);bea.set(T,d,on?ss(0,2,T)*.9*ss(3200,1900,d):ss(3,16,d)*.8);}
 // from here on the city's own picture
 function over(){inMain=true;fs.remove(rig);scene.add(rig);rig.position.copy(p);fs.remove(air.g);scene.add(air.g);X.compile(rig);S.chute=true;tone();put();}
 // white cloth in the bright sun of the city would only be a glare
 const tone=()=>suit?.tone(lerp(.56,1,X.light().night));
 const put=()=>Object.assign(S,{x:p.x,y:p.y,z:p.z,h:yaw,vx:v.x,vz:v.z,vf:hypot(v.x,v.z),vy:0,nr:null});
 function sim(dt){py=p.y;step(dt,true);if(ph=='lift'){place_();put();beacon();return;}
  // somebody who steers means it: a roof is a place to land. Too steep a one is slid down
  const R=steer&&p.y-gnd>3?X.roof(p.x,p.z,py+.4):null;if(R&&p.y<=R.y+.05){if(R.ny>.6){p.y=R.y;arrive(R.y);return;}const q=hypot(R.nx,R.nz)||1;p.y=R.y+.05;p.x+=R.nx/q*6*dt;p.z+=R.nz/q*6*dt;}
  const roof=houses();let roofed=false;if(!steer&&roof!=null&&p.y<=roof+.05){p.y=roof;w=0;roofed=true;roofT=T;const d=tgt?atan2(-(tgt.x-p.x),-(tgt.z-p.z)):yaw;if(!hand)yaw+=wrap(d-yaw)*min(1,dt*3);v.x=lerp(v.x,-sin(yaw)*9,.1);v.z=lerp(v.z,-cos(yaw)*9,.1);}place_();
  const g=floorAt(p.x,p.z);h=p.y-g;if(h<=.05&&!roofed){if(X.wet(p.x,p.z)||X.wallDist(p.x,p.z)<.42){X.soaked(X.wet(p.x,p.z));p.set(S.x,S.y,S.z);yaw=S.h;}arrive();return;}
  put();beacon();const c=air.g;c.position.copy(p);c.position.y+=1;air.set(T,0,ss(300,60,h)*0);}
 function camera(c){GLOW.value=.1*X.light().night;c.position.copy(eye);c.quaternion.copy(q);}
 // on the ground, still in the suit
 function figure(dt,see){T+=dt;landT+=dt;const s=S.vf||0;stepP+=dt*s*3.7/(1+s*.17);if(landT<.7)strike(suit,mix(POSE.crouch,POSE.stand,ss(.05,.7,landT)));else stroll(suit,stepP,clamp((s-2.6)/3.4,0,1),min(1,s/1.3),T);rig.visible=see;tone();rig.position.set(S.x,S.y+.02,S.z);rig.rotation.set(0,S.h,0);beacon();
  if(fell>=0&&can){fell+=dt;const k=ss(0,2.1,fell);can.g.position.x+=sin(yaw)*dt*2.2*(1-k);can.g.position.z+=cos(yaw)*dt*2.2*(1-k);{const c=can.g.position,g=max(floorAt(c.x,c.z),X.roof(c.x,c.z,S.y+.6)?.y??-1e9);c.y+=(g-c.y)*(1-exp(-6*dt));}can.shape(1,T,k);if(fell>7){const f=ss(7,9,fell);can.g.scale.setScalar(1-f*.98);if(fell>9){scene.remove(can.g);can.dispose();can=null;fell=-1;}}}}
 // running to the car by itself
 function dash(){if(!run||!S.own)return null;runT+=.016;const a=S.own,dx=a.x-S.x,dz=a.z-S.z,d=hypot(dx,dz);if(runT>12)return{go:true};return{x:dx/d,z:dz/d};}
 function drop(){if(!suited&&!on)return;on=false;suited=false;S.chute=false;ph='';run=false;document.body.classList.remove('jump');for(const k in keys)keys[k]=0;for(const[o,g]of[[suit,rig],[plat,plat?.g],[air,air?.g],[can,can?.g],[bea,bea?.g]]){g?.removeFromParent();o?.dispose();}suit=plat=air=can=bea=rig=tgt=null;env?.dispose();env=null;fs.environment=null;sun.shadow.map?.dispose();sun.shadow.map=null;inMain=false;hush();}
 function skip(){if(on&&ph!='wait')X.skip();}
 // breath in the helmet, the roar outside
 function hush(){if(breath){breath.g.gain.setTargetAtTime(0,X.ac().currentTime,.1);const b=breath;setTimeout(()=>{try{b.s.stop();}catch{}},600);breath=null;}}
 function sound(ac,out,nb){if(!ac||!nb)return 0;if(on&&!breath){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type='bandpass';f.Q.value=1.1;g.gain.value=0;s.connect(f).connect(g).connect(out);s.start();breath={f:f.frequency,g,s};}
  if(breath){const c=(T*(ph=='fall'?.42:.27))%1,i=c<.38?sin(c/.38*PI):c>.5&&c<.95?-sin((c-.5)/.45*PI):0;breath.f.setTargetAtTime(i>0?1500:800,ac.currentTime,.05);breath.g.gain.setTargetAtTime(on&&ph!='wait'?abs(i)*(ph=='chute'?.05:.1):0,ac.currentTime,.06);}
  return ph=='fall'?max(plasma*.5,ss(6e4,3000,h)*.34)*ss(.5,3,t):ph=='chute'?lerp(.3,.07,ss(0,1.5,t)):0;}
 return{leap,prepare,begin,city,step,frame,over,sim,camera,figure,dash,drop,sound,skip,act,scene:fs,cam:fc,eye,q,p,get on(){return on;},get ph(){return ph;},get suited(){return suited;},get h(){return h;},get yaw(){return yaw;},get near(){return(h<HAND||hr<150)&&ph=='chute'&&open>.6;},get w(){return w;},get target(){return tgt;},set run(x){run=x;runT=0;},get run(){return run;},look:()=>l};}
