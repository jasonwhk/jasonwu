// Jobs in any city, paid in coins: a taxi shift, courier orders, thieves to catch and getaways from the police.
// play.js holds the clock's frame, the panel and the result card (host) and calls sim() with every step of the driving.
import * as THREE from 'three';
import {pace} from './nav.js?v=50';
import {CARS} from './garage.js?v=50';
import * as PU from './purse.js?v=50';
const $=id=>document.getElementById(id),{PI,sin,cos,abs,min,max,hypot,atan2,floor,round,random,ceil,exp,sqrt}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),wrap=a=>atan2(sin(a),cos(a)),lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[floor(random()*a.length)];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const HOT='#ff3d81',BLUE='#4d8dff',SUN='#ffb45e',GRIP=9.5;
// who gets in, what they say, and what they tip for: speed, a gentle hand, or a bit of both
const GUESTS=[['Late for the opera','quick'],['Has a train to catch','quick'],['Left the oven on','quick'],['Two minutes to the wedding, as a groom','quick'],['Carries a wobbly cake','calm'],['Has a sleeping baby along','calm'],['Just had a big lunch','calm'],['Holds a full bowl of soup','calm'],['On the way home','fair'],['Going to see grandma','fair'],['New in town','fair'],['Off to a first date','fair']],
 WISH={quick:'Quickly, please',calm:'Gently, please',fair:'No hurry, no bumps'};
// what couriers carry, and how much a knock costs, in per cent of the pay
const ORDERS=[['A cello',18],['Six oysters on ice',8],['A box of light bulbs',22],['The hot lunch',7],['A tray of champagne glasses',25],['A signed contract',4],['Spare parts for a lift',4],['An aquarium, with fish',20],['Forty balloons',6],['A bust of Beethoven',15],['The band’s only microphone',12],['Flowers, with an apology',9],['A very old wine',18],['A crate of tomatoes',10]];
const THIEVES=[['Hasty Hattie','hatch','#2f9e6a'],['Slippery Sven','van','#f1ede4'],['Turbo Tilda','sedan','#2f6fe0'],['Backstreet Bruno','suv','#2b2f36'],['Madame Vroom','flitzer','#f2b705'],['Gustav Gone','sedan','#1f7a4d'],['The Quiet Quentin','kanzler','#101116'],['Zoe Zigzag','loreley','#6b3fa8'],['Dusty Dora','drachenfels','#c9a86a'],['Count Clutch','rhapsodie','#101116'],['Prima Velocita','appassionata','#d8124f'],['The Last Lap','prestissimo','#101116']];
const LOOT=['the mayor’s chain','a crate of gummy bears','the opera’s only triangle','grandma’s secret recipe','a golden tuba','the museum’s smallest painting','all the left shoes from a shop window','the key to the city','a prize-winning cheese','the conductor’s baton','a very rare stamp','the last pretzel'];

export function createJobs(X,host){const{W,S,scene,nav,note,chime,thud,touch,mmss}=X,N=nav.nodes;let page='',offers=[];
 const fwd=()=>[-sin(S.h),-cos(S.h)],speed=()=>hypot(S.vx,S.vz),far=(a,b=S)=>hypot(a.x-b.x,a.z-b.z);
 // ---------- things to see: a ring on the road where to stop, a pointer above a car, an arrow at the rim of the screen
 const mat=(c,o,k=1.4)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16});
 const ring=new THREE.Group(),rim=new THREE.Mesh(new THREE.RingGeometry(3.3,3.9,40).rotateX(-PI/2),mat(SUN,.8)),wall=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,1.5,40,1,true).translate(0,.75,0),mat(SUN,.16));rim.renderOrder=wall.renderOrder=3;ring.add(rim,wall);ring.visible=false;scene.add(ring);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.42,.8,4).rotateX(PI),new THREE.MeshBasicMaterial({color:new THREE.Color(HOT).multiplyScalar(1.5),fog:false}));tip.visible=false;scene.add(tip);
 const arrow=$('lead'),v3=new THREE.Vector3();
 function point(x,y,z){const cam=X.cam;v3.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);const back=v3.z>0,d=-v3.z,t=Math.tan(cam.fov*PI/360);let a=v3.x/(t*cam.aspect),b=v3.y/t;if(!back){a/=d;b/=d;if(abs(a)<.95&&abs(b)<.92){arrow.style.display='none';return;}}const w=innerWidth,h=innerHeight,q=atan2(-b*h,a*w),R=min(w,h)*.3;arrow.style.display='block';arrow.style.transform=`translate(${(w/2+cos(q)*R).toFixed(1)}px,${(h*.46+sin(q)*R).toFixed(1)}px) rotate(${q.toFixed(3)}rad)`;}
 const mark=p=>{ring.visible=!!p;if(p)ring.position.set(p.x,X.groundY(p.x,p.z,X.H(p.x,p.z)+1)+.12,p.z);};

 // ---------- passengers: a few figures that wait at the kerb, wave, get in and walk off
 const folk=[],M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),P3=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1);let turn=0;
 function guest(){const i=turn++%(touch?3:5),f=folk[i]??=(()=>{const q={...X.people.guest(i),ph:0};scene.add(q.m);return q;})();return Object.assign(f,{x:0,z:0,h:0,way:null,on:true});}
 function pose(f,dt){f.m.visible=f.on;if(!f.on)return;let run=0,mv=0,wave=0;if(f.way){const dx=f.way.x-f.x,dz=f.way.z-f.z,d=hypot(dx,dz),v=f.way.v||2.4;f.way.t-=dt;if(d<.25||f.way.t<0){if(f.way.hide)f.on=false;f.way=null;}else{const s=min(d,v*dt);f.x+=dx/d*s;f.z+=dz/d*s;f.h=atan2(-dx,-dz);f.ph+=v*dt*2.9;mv=1;run=clamp((v-2)/3,0,.6);}}else if(f.wave){run=.55;wave=2.75+.35*sin((f.ph+=dt*9));f.h+=wrap(atan2(f.x-S.x,f.z-S.z)-f.h)*(1-exp(-3*dt));}
  f.pose(f.wave&&!f.way?0:f.ph,run,mv,wave);Q4.setFromAxisAngle(UP,f.h);f.m.setMatrixAt(0,M4.compose(P3.set(f.x,X.H(f.x,f.z)+.04,f.z),Q4,ONE));f.m.instanceMatrix.needsUpdate=true;}
 // beside the street, where a way ends
 function kerb(r){const e=X.endOf(r),s=X.side();for(const q of[s,-s])for(const o of[1.1,.6,.1]){const u=(e.w/2+o)*q,x=e.x+cos(e.h)*u,z=e.z-sin(e.h)*u;if(X.wallDist(x,z)>.5&&!X.wetAt(x,z))return{x,z};}return{x:e.x,z:e.z};}
 const door=()=>{const s=X.side(),c=X.car();return{x:S.x+cos(S.h)*s*(c.bike?.7:1.25),z:S.z-sin(S.h)*s*(c.bike?.7:1.25)};};

 // ---------- the help of self-drive: at normal speed half the pay, faster than that nothing
 const SHARE=[1,.5,0];let warned=false;
 function aid(J){const a=X.getFast()!=1?2:nav.auto?1:0;if(a>(J.aid||0)){J.aid=a;if(!warned){warned=true;note(a>1?'Speeding up time':'Self-drive',a>1?'earns nothing on a job':'earns half on a job',3);}}}
 // the line on the street got lost, or was closed: find it again
 function hold(J,dt){if(!J.to||nav.active){J.lost=0;return;}J.lost=(J.lost||0)+dt;if(J.lost>2.5){J.lost=-4;nav.go(J.to,true);}}
 const way=(to,my,from=S,h=S.h)=>nav.route(from,h,to,()=>host.mine(my));
 const lead=(J,r,to)=>{J.to=to;J.lost=0;J.r=r;nav.begin(r,to);nav.goal(to);const e=X.endOf(r);J.stop={x:e.x,z:e.z};};
 // a place to go, between a and b metres away as the crow flies
 async function somewhere(my,R,seen,shops=.6,longest=2.4){for(const[a,b]of R){const[L,E]=X.addresses(a,b);for(let i=0;i<4;i++){const P=random()<shops&&L.length?L:E.length?E:L;if(!P.length)break;const q=pick(P);if(seen?.has(q.name)&&i<3)continue;const r=await way(q,my);if(!host.mine(my))return null;if(r&&r.L>a*.7&&r.L<b*longest){seen?.add(q.name);return{q:{...q},r};}}}return null;}
 const pay=(J,n)=>{n=PU.earn(n);J.coins=(J.coins||0)+n;return n;};
 const lots=(k,n)=>{const o=get('city-jobs',{});if(n)put('city-jobs',{...o,[k]:(o[k]||0)+n});return(o[k]||0)+(n||0);};

 // ---------- taxi: passengers one after the other, for as long as the clock lets you
 async function taxi(){if(!host.ready())return;const my=host.next();note('Taxi shift','Waiting for a call',9);const seen=new Set(),f=await somewhere(my,[[90,330],[60,420],[90,700],[60,1300]],seen,0,1.5);if(!host.mine(my))return;if(!f){note('Nobody needs a taxi here','Try a street with a few more houses',4);return;}
  host.begin({kind:'taxi',job:1,n:0,coins:0,tips:0,left:f.r.L/8+38,seen,my,h0:0});X.lend('taxi');call(f,'Taxi shift');}
 function call(f,t){const J=host.J,k=kerb(f.r),g=guest();Object.assign(g,{x:k.x,z:k.z,wave:true});J.who=pick(GUESTS.filter(q=>q!=J.who));J.g=g;J.phase='fetch';lead(J,f.r,f.q);mark(J.stop);note(t||'Next call',`Somebody is waving in ${f.q.name}`,3.5);}
 async function board(J){J.phase='in';nav.stop();J.to=null;mark(null);J.g.wave=false;{const d=door();J.g.way={...d,v:clamp(far(J.g,d)/1.7,2.2,6.5),t:4.5,hide:true};}const my=J.my,k=J.n,f=await somewhere(my,[[320+k*40,900+k*130],[260,1500],[150,2200]],J.seen,.6,1.8);if(!host.mine(my)||host.J!=J)return;if(!f){end(J,'No more calls');return;}J.next=f;}
 function off(J){const f=J.next;J.next=null;J.phase='ride';J.t=0;J.aid=0;J.h0=S.hits||0;J.jolt=0;J.par=f.r.L/11.5+7;J.left=min(210,J.left+f.r.L/min(11,6.6+J.n*.4)+6);lead(J,f.r,f.q);mark(J.stop);thud(.4);note(f.q.name,J.who[0]+'. '+WISH[J.who[1]]+'.',4.5);X.say?.('To '+f.q.name+', please');}
 async function drop(J){J.phase='out';nav.stop();J.to=null;mark(null);const g=J.g,d=door(),k=kerb(J.r),hits=(S.hits||0)-J.h0,kind=J.who[1],quick=clamp(1.75-J.t/J.par,0,1),calm=clamp(1-hits*.4-J.jolt*.12,0,1),like=kind=='quick'?quick*(hits>3?.6:1):kind=='calm'?calm:(quick+calm)/2;
  Object.assign(g,{x:d.x,z:d.z,on:true,way:{x:k.x+(k.x-d.x)*.8,z:k.z+(k.z-d.z)*.8,v:clamp(far(k,d)/4,1.5,3),t:6,hide:true}});thud(.4);const fare=round((10+J.r.L/22)*SHARE[J.aid]),tip_=J.aid||J.last?0:round(fare*.6*like*(X.car().tip||1));pay(J,fare+tip_);J.tips+=tip_;J.n++;chime();note(`${fare+tip_} coins`,J.aid?'Self-drive helped with this one':J.last?'No tip, it got late':tip_?`${tip_} of them a tip${like>.8?', '+pick(['with a smile','with a wink','with five stars']):''}`:'No tip. '+(kind=='calm'||hits>1?'That was bumpy.':'That took a while.'),3);
  if(J.last){J.phase='done';J.left=2.5;return;}const f=await somewhere(J.my,[[90,360],[60,450],[90,800],[60,1400]],J.seen,0,1.5);if(!host.mine(J.my)||host.J!=J)return;if(!f){end(J,'No more calls');return;}J.left=min(210,J.left+f.r.L/9+4);call(f);}
 function end(J,t='Shift over'){const n=J.coins,b=n?X.best('taxi',n):null;host.over(t,b===true?'Your best shift in '+W.name+'.':J.n?'':'Nobody got where they were going this time.',J.n>=8?3:J.n>=5?2:J.n>=2?1:0,[['Passengers',String(J.n)],['Tips',String(J.tips)],['Earned',PU.say(n)],...(X.best('taxi')!=null?[['Best shift here',PU.say(X.best('taxi'))]]:[])],taxi);}

 // ---------- courier: three orders to choose from, each with a deadline
 function board_(){offers=[];const shops=X.addresses(60,650),from=shops[0].length>2?shops[0]:shops[1].concat(shops[0]),used=new Set();for(const[a,b,t]of[[300,800,'Nearby'],[800,1500,'Across town'],[1500,2800,'The long one']]){let best=null;for(let i=0;i<60&&from.length;i++){const p=pick(from),[L,E]=X.addresses(a*.6,b*1.2),P=random()<.6&&L.length?L:E;if(!P.length)break;const q=pick(P),d=far(p,q);if(d<a||d>b||used.has(p.name)||used.has(q.name)||p.name==q.name)continue;best={p,q,d};break;}if(!best)continue;used.add(best.p.name);used.add(best.q.name);const o=pick(ORDERS.filter(o=>!offers.some(f=>f.o==o)));offers.push({...best,t,o,pay:round(15+best.d*1.35/19*(1+o[1]/60))});}return offers;}
 const km_=d=>d<950?round(d/50)*50+' m':(d/1000).toFixed(1)+' km';
 async function order(o){if(!o||!host.ready())return;const my=host.next();note(o.o[0],'Fetch it from '+o.p.name,9);const r=await way(o.p,my);if(!host.mine(my))return;if(!r){note('No road leads there','Pick another order',3.5);return;}host.begin({kind:'courier',job:1,o,my,phase:'fetch',coins:0});lead(host.J,r,{...o.p});mark(host.J.stop);note(o.o[0],'Fetch it from '+o.p.name,4);}
 async function pack(J){J.phase='in';nav.stop();J.to=null;mark(null);thud(.4);const r=await way(J.o.q,J.my);if(!host.mine(J.my)||host.J!=J)return;if(!r){note('No road leads there','Sorry, order cancelled',4);host.quit(true);return;}J.phase='ride';J.left=J.all=r.L/8.5+18;J.h0=S.hits||0;J.aid=0;lead(J,r,{...J.o.q});mark(J.stop);chime();note(J.o.q.name,`${mmss(J.left)} to get there`+(J.o.o[1]>14?'. Mind the bumps.':''),4);}
 function hand(J){const hits=(S.hits||0)-J.h0,late=J.left<0,early=clamp(J.left/J.all*2.2,0,1),o=J.o,base=late?o.pay*.5:o.pay*(1+.3*early),dmg=min(.9,hits*o.o[1]/100),n=pay(J,round(base*(1-dmg)*SHARE[J.aid])),k=['Nearby','Across town','The long one'].indexOf(o.t);lots('courier',1);
  host.over(late?'Late, but there':'Delivered',J.aid?'Self-drive helped, so the pay is '+(J.aid>1?'nothing':'half')+'.':hits?`${o.o[0]} had ${hits} knock${hits>1?'s':''} on the way.`:late?'Half pay after the deadline.':'In one piece, and on time.',J.aid?0:late?1:dmg>.25?1:early>.35&&dmg<.1?3:2,[['Promised',PU.say(o.pay)],['Time left',late?'none':mmss(J.left)],['Earned',PU.say(n)]],()=>{board_();const f=offers.find(q=>q.t==o.t)||offers[min(k,offers.length-1)];if(f)order(f);else note('No orders here','Drive on to a few more shops',4);});}

 // ---------- other drivers with a will of their own
 const pool={};async function wheels(id,col,i){const k=id+i,a=pool[k]??=await X.twin(id,col);a.paint.color.set(col);a.g.rotation.order='YXZ';if(!a.slab){const s=X.slab();a.slab=new THREE.Mesh(s.geometry,s.material);a.slab.renderOrder=1;a.slab.scale.z=a.C.len;a.g.add(a.slab);}a.g.visible=false;scene.add(a.g);return a;}
 const driver=(b,o)=>({b,x:0,z:0,y:0,h:0,v:0,u:0,P:null,kx:0,kz:0,lat:0,roll:0,tilt:0,slow:0,...o});
 let crew=[];
 // put somebody on the street nearest to a point, pointing towards or away from the player
 function land(a,x,z,away){const s=nav.snaps(x,z,(e,p)=>{const A=N[e.a],B=N[e.b],q=((B.x-A.x)*(p.x-S.x)+(B.z-A.z)*(p.z-S.z))*(away?1:-1);return(e.r.t||e.r.k<1||e.r.r||e.r.b?400:0)+(q<0?60:0)+(e.l<6?20:0);},1)[0];if(!s||s.s>300||!X.ready(s.x,s.z))return false;const A=N[s.e.a],B=N[s.e.b],h=atan2(A.x-B.x,A.z-B.z),o=lane(s.e.r);Object.assign(a,{x:s.x+cos(h)*o,z:s.z-sin(h)*o,h,v:away?9:12,u:0,kx:0,kz:0,lat:0,slow:0,y:X.groundY(s.x,s.z,X.H(s.x,s.z)+1),e:s.e,P:[{x:s.x,z:s.z,d:0,e:s.e},{x:B.x,z:B.z,d:hypot(B.x-s.x,B.z-s.z),e:s.e}],node:s.e.b});return true;}
 const lane=r=>X.side()*(r.o?0:min(r.w/4,2.4));
 const along=(P,d)=>{let i=1;while(i<P.length-1&&P[i].d<d)i++;const a=P[i-1],b=P[i],l=b.d-a.d||1,q=clamp((d-a.d)/l,0,1);return{x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,e:a.e};};
 // which street next for somebody on the run: away from the player, no dead ends, nothing that is not built yet
 function flee(a){while(a.P.at(-1).d-a.u<130){const e=a.e,A=N[e.a],B=N[e.b],O=B.out.filter(q=>q.b!=e.a&&!q.r.t&&q.l>.5),d=far(B)||1,ax=(B.x-S.x)/d,az=(B.z-S.z)/d;let b=null,bs=-1e9;for(const q of O){const C=N[q.b],ux=(C.x-B.x)/q.l,uz=(C.z-B.z)/q.l,w=q.l+B.w,open=C.out.some(o=>o.b!=q.a&&!o.r.t),s=(ux*ax+uz*az)*(d<140?1.5:-.6)+((B.x-A.x)*ux+(B.z-A.z)*uz)/e.l*.5+(open?0:-6)+(q.r.k<2?-2.5:min(q.r.k,4)*.15)+(q.r.l?-.4:0)+(X.ready(B.x+ux*max(w,40),B.z+uz*max(w,40))?0:-5)-(a.been?.get(q.b)||0)*.8+random()*1.1;if(s>bs){bs=s;b=q;}}
   b??=B.out.find(q=>!q.r.t);if(!b)return;a.been??=new Map();a.been.set(b.b,(a.been.get(b.b)||0)+1);const C=N[b.b],l=a.P.at(-1);l.e=b;a.P.push({x:C.x,z:C.z,d:l.d+(b.l||.1),e:b});a.e=b;}
  while(a.P.length>4&&a.P[2].d<a.u-30)a.P.shift();}
 // where to steer and how fast, along the way a.P
 function follow(a,k){const P=a.P;let bd=1e9,bu=a.u;for(let i=1;i<P.length&&P[i-1].d<a.u+45;i++){const p=P[i-1],q=P[i],l=q.d-p.d||1e-6;if(q.d<a.u-20)continue;const t=clamp(((a.x-p.x)*(q.x-p.x)+(a.z-p.z)*(q.z-p.z))/(l*l),0,1),d=hypot(a.x-p.x-(q.x-p.x)*t,a.z-p.z-(q.z-p.z)*t);if(d<bd-.01){bd=d;bu=p.d+l*t;}}a.u=bu;a.off=bd;
  const L=P.at(-1).d,hd=u=>{const p=along(P,clamp(u,.1,L-.1));return atan2(p.dx,p.dz);},here=along(P,bu);let vt=pace(here.e)*k+1.5;for(let u=0;u<16+a.v*1.7;u+=5){const b=abs(wrap(hd(bu+u+8)-hd(bu+u-5)));if(b>.14)vt=min(vt,sqrt(max(24,GRIP*13/b)+15*max(0,u-3)));}
  // round whoever is in the way
  let want=0;const fx=-sin(a.h),fz=-cos(a.h);for(const t of X.streets.TR){if(!t.e)continue;const dx=t.x-a.x,dz=t.z-a.z;if(abs(dx)>45||abs(dz)>45)continue;const f=dx*fx+dz*fz,l=-dx*fz+dz*fx;if(f>0&&f<8+a.v*1.1&&abs(l)<2.3)want=-X.side()*(here.e.r.w>7?3.4:2.4);}a.lat+=clamp(want-a.lat,-a.dt*5,a.dt*5);
  const p=along(P,min(L,bu+5+a.v*.42)),o=lane(p.e.r)*.8+a.lat;return[p.x-p.dz*o,p.z+p.dx*o,vt];}
 // one step of driving towards a point
 function drive(a,dt,tx,tz,vt,acc=9){const e=wrap(atan2(-(tx-a.x),-(tz-a.z))-a.h);if(abs(e)>.5)vt=min(vt,max(4.5,14-abs(e)*7));const w=min(abs(a.v)/4.6+.25,GRIP*1.35/max(4,a.v));a.h+=clamp(e*5,-w,w)*dt;a.v+=clamp(vt-a.v,-15*dt,acc*dt);const f=exp(-3.5*dt);a.kx*=f;a.kz*=f;a.x+=(-sin(a.h)*a.v+a.kx)*dt;a.z+=(-cos(a.h)*a.v+a.kz)*dt;a.roll+=a.v*dt/.345;a.steer=clamp(e*2,-.45,.45);
  const push=(nx,nz,d)=>{a.x+=nx*d;a.z+=nz*d;const n=-(-sin(a.h)*nx-cos(a.h)*nz);if(n>0)a.v*=max(0,1-n*dt*9);};
  for(const o of[-1.25,1.25]){const x=a.x-sin(a.h)*o,z=a.z-cos(a.h)*o;X.walls(x,z,(s,i,px,pz)=>{if(a.y>s[i+7]||a.y<s[i+6]-3)return;const ax=px-s[i],az=pz-s[i+1],dx=s[i+2]-s[i],dz=s[i+3]-s[i+1],l=hypot(dx,dz)||1,t=(ax*dx+az*dz)/l,q=clamp(t,0,l),ex=ax-dx/l*q,ez=az-dz/l*q,d=hypot(ex,ez);if(d>=1.5)return;const sd=ax*s[i+4]+az*s[i+5];if(q!=t||sd>0){if(d<1.05&&d>1e-4)push(ex/d,ez/d,1.05-d);}else if(sd>-1.5)push(s[i+4],s[i+5],1.05-sd);});
   for(const c of X.streets.boxes(x,z,2)){if(abs(c.y-a.y)>1.8)continue;const dx=x-c.x,dz=z-c.z,u=dx*c.c-dz*c.s,v=dx*c.s+dz*c.c,eu=u-clamp(u,-.88,.88),ev=v-clamp(v,-c.l,c.l),d=hypot(eu,ev);if(d<.95&&d>1e-3){const nu=eu/d,nv=ev/d;push(nu*c.c+nv*c.s,-nu*c.s+nv*c.c,.95-d);}}}
  for(const t of X.streets.TR)if(t.e&&abs(t.x-a.x)<5&&abs(t.z-a.z)<5)for(const p of[-1.2,1.2])for(const q of[-1.2,1.2]){const ex=a.x-sin(a.h)*p-(t.x-sin(t.h)*q),ez=a.z-cos(a.h)*p-(t.z-cos(t.h)*q),d=hypot(ex,ez);if(d<1.9&&d>.01){t.px-=ex/d*(1.9-d)*2;t.pz-=ez/d*(1.9-d)*2;t.v*=.7;a.v*=1-.8*dt;}}
  const g=X.groundY(a.x,a.z,a.y+.4);a.y=abs(g-a.y)>3?g:lerp(a.y,g,1-exp(-16*dt));const n=X.groundY(a.x-sin(a.h)*1.3,a.z-cos(a.h)*1.3,a.y+.4),m=X.groundY(a.x+sin(a.h)*1.3,a.z+cos(a.h)*1.3,a.y+.4);a.tilt=lerp(a.tilt,abs(n-m)<1.4?atan2(n-m,2.6):0,1-exp(-9*dt));
  a.slow=a.v<1.2&&vt>3?a.slow+dt:0;}
 // against the player's car: both feel it. Returns how hard it was
 function touch_(a){if(S.foot||S.fly||S.plane||S.deep||abs(S.y-a.y)>1.8||far(a)>6)return 0;let most=0;const R=S.slim?1.45:1.95;for(const p of S.slim?[0]:[-1.2,1.2])for(const q of[-1.2,1.2]){const ex=S.x-sin(S.h)*p-(a.x-sin(a.h)*q),ez=S.z-cos(S.h)*p-(a.z-cos(a.h)*q),d=hypot(ex,ez);if(d>=R||d<.01)continue;const nx=ex/d,nz=ez/d,ax=-sin(a.h)*a.v+a.kx,az=-cos(a.h)*a.v+a.kz,im=max(0,-((S.vx-ax)*nx+(S.vz-az)*nz)),o=(R-d)*.5;S.x+=nx*o;S.z+=nz*o;a.x-=nx*o;a.z-=nz*o;S.vx+=nx*im*.5;S.vz+=nz*im*.5;const f=-sin(a.h)*nx-cos(a.h)*nz;a.v-=f*im*.5;a.kx-=(nx+sin(a.h)*f)*im*.5;a.kz-=(nz+cos(a.h)*f)*im*.5;most=max(most,im);}
  if(most>2.5){S.shake=min(1,most/16);thud(min(1,most/14));X.puffs()?.burst('spark',touch?10:20,(S.x+a.x)/2,S.y+.6,(S.z+a.z)/2,5,S.vx*.3,1.5,S.vz*.3);}return most;}
 // a car that the camera would look out of is left out of the picture
 function dress(a){const g=a.b.g,cx=X.cam.position.x-a.x,cz=X.cam.position.z-a.z;g.visible=!S.deep&&!(abs(cx*cos(a.h)-cz*sin(a.h))<1.35&&abs(cx*sin(a.h)+cz*cos(a.h))<3.2&&X.cam.position.y-a.y<2.3);g.position.set(a.x,a.y,a.z);g.rotation.set(a.tilt,a.h,0);for(const w of a.b.W){w.rotation.order='YXZ';const l=w.position.x>0;w.rotation.set((l?1:-1)*a.roll,(l?PI:0)+(w.position.z<0?a.steer||0:0),0);}}

 // ---------- catch the thief
 const caught=()=>lots('thief');
 async function thief(){if(!host.ready())return;const my=host.next(),n=caught(),T=THIEVES[n%THIEVES.length],col=T[2];note('Calling all cars',T[0]+' was seen near here',9);let b;try{b=await wheels(T[1],col,'t');}catch{b=null;}if(!host.mine(my))return;const a=b&&driver(b,{}),[fx,fz]=fwd();if(!a||!(land(a,S.x+fx*105,S.z+fz*105,true)||land(a,S.x-fx*70,S.z-fz*70,true))){if(b)b.g.visible=false;note('The trail is cold here','Try a town with more streets',4);return;}
  crew=[a];const loot=pick(LOOT);host.begin({kind:'thief',job:1,my,a,T,loot,n,hard:1+min(n,14)*.03,left:120,bar:0,phase:'run',lose:0,coins:0,siren:!X.car().bike});X.lend('bar');note(T[0],`has ${loot}. Stay close or bump ${X.car().bike?'it':'the car'} until it stops.`,5);X.say?.('Stop that '+(a.b.C.street?a.b.C.name:'car'));}
 function runThief(dt,J){const a=J.a,d=far(a);a.dt=dt;if(J.phase=='run'){flee(a);const k=(d<22?1.7:d<60?1.45:d<120?1.15:d<220?.8:.6)*J.hard*(1-J.bar*.2)*(a.ouch>.2?1.25:1),[x,z,v]=follow(a,k);drive(a,dt,x,z,v,9.5);if(a.slow>2.2||a.off>25){land(a,a.x,a.z,true);a.slow=0;}
   if((a.ouch=(a.ouch||0)-dt)<0){const im=touch_(a);if(im>2.5){a.ouch=1.4;J.bar+=min(.12,.04+im*.006);J.rams=(J.rams||0)+1;}}else touch_(a);
   J.bar=clamp(J.bar+(d<15?dt/15*(X.car().arrest||1):d>45?-dt/30:0),0,1);if(J.bar>.45&&random()<dt*9)X.puffs()?.burst('dust',1,a.x+sin(a.h)*-1.7,a.y+.9,a.z+cos(a.h)*-1.7,.6);
   J.left-=dt;J.lose=d>420?J.lose+dt:0;aid(J);
   if(J.bar>=1){J.phase='won';J.t=2.4;J.siren=false;chime();note('Got '+J.T[0].replace(/^The /,'the '),'Hands on the wheel, please',3);lots('thief',1);J.won=pay(J,(50+9*min(J.n,12)+J.left*.35)*SHARE[J.aid||0]);}
   else if(J.left<=0||J.lose>7){J.phase='lost';J.t=.6;}}
  else{drive(a,dt,a.x-sin(a.h)*9,a.z-cos(a.h)*9,J.phase=='won'?0:12);touch_(a);if((J.t-=dt)<0){const won=J.phase=='won',L=[['Loot',J.loot.replace(/^the |^a |^an /,'').replace(/^./,c=>c.toUpperCase())]];if(won)L.push(['Time',mmss(120-J.left)],['Bumps',String(J.rams||0)],['Earned',PU.say(J.won)]);L.push(['Caught so far',String(caught())]);host.over(won?'Caught':'Got away',won?`${J.T[0]} hands back ${J.loot}. ${J.n+1>=THIEVES.length?'':'The next one is quicker.'}`:`${J.T[0]} is over the hills with ${J.loot}.`,won?J.left>75?3:J.left>40?2:1:0,L,thief);}}}

 // ---------- getaway: the police behind you, a hideout ahead
 const COP='streife';
 async function getaway(){if(!host.ready())return;const my=host.next(),n=lots('getaway');note('Getaway','Looking for a hideout',9);const f=await somewhere(my,[[900,1900],[600,2600],[350,1500]],null,.7,1.7);if(!host.mine(my))return;if(!f){note('No hideout around here','Try a bigger town',4);return;}
  const C=[];try{for(let i=0;i<min(touch?3:4,2+floor(n/3));i++)C.push(driver(await wheels(COP,'#f1ede4',i),{i,ask:.2+i*.4}));}catch{}if(!host.mine(my)){for(const c of C)c.b.g.visible=false;return;}const[fx,fz]=fwd();crew=C.filter((c,i)=>land(c,S.x-fx*(95+i*35),S.z-fz*(95+i*35),false)||again_(c));if(!crew.length){note('No police in sight','What a quiet place. Try another street.',4);return;}
  const loot=pick(LOOT);host.begin({kind:'getaway',job:1,my,n,loot,hard:1+min(n,14)*.022,phase:'ride',bar:0,t:0,h0:S.hits||0,coins:0,L:f.r.L});lead(host.J,f.r,f.q);mark(host.J.stop);note('You have '+loot,'Shake them off and reach '+f.q.name,5);X.say?.('Go, go, go!');}
 // back into the hunt from a side street, out of sight
 function again_(c){const[fx,fz]=fwd();for(let i=0;i<9;i++){const w=random()*2*PI,d=95+random()*75,x=S.x+cos(w)*d,z=S.z+sin(w)*d;if((cos(w)*fx+sin(w)*fz)>.35&&d<150||!X.ready(x,z))continue;if(land(c,x,z,false)&&far(c)>70)return true;}return false;}
 const clear_=(a,b)=>{const d=far(a,b),n=ceil(d/3);for(let i=1;i<n;i++)if(X.wallDist(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n))<1)return false;return true;};
 function hunt(c,dt,J){const d=far(c),sv=speed();c.dt=dt;if((c.ask-=dt)<0&&!c.busy){c.ask=1.1+c.i*.13;c.see=d<45&&clear_(c,S);if(!c.see){c.busy=true;nav.route(c,c.h,{x:S.x,z:S.z},()=>host.J==J).then(r=>{if(r&&host.J==J){c.P=r.P;c.u=0;}}).catch(()=>{}).finally(()=>c.busy=false);}}
  if(c.see&&d<60){const s=(c.i%2?1:-1)*(sv<6?1.8+c.i*.5:2.7),l=clamp(d/22,sv<6?0:.35,.8),x=S.x+S.vx*l+cos(S.h)*s,z=S.z+S.vz*l-sin(S.h)*s;drive(c,dt,x,z,d<6.5&&sv<4?max(0,sv):min(36,sv+3.5*J.hard+max(0,d-9)*.45),12*J.hard);}
  else{const[x,z,v]=follow(c,(d>120?1.9:1.55)*J.hard);drive(c,dt,x,z,min(36,v),12);}
  if(c.slow>2.5&&d>14||c.off>30&&!c.see||d>330){c.slow=0;if(d>330&&(c.gone=(c.gone||0)+dt)<2.5)return;c.gone=0;c.see=false;if(!again_(c)&&c.off>30)land(c,c.x,c.z,false);}
  for(const q of crew)if(q!=c){const ex=c.x-q.x,ez=c.z-q.z,e=hypot(ex,ez);if(e<3.4&&e>.01){c.x+=ex/e*(3.4-e)*.3;c.z+=ez/e*(3.4-e)*.3;}}touch_(c);}
 function runGetaway(dt,J){if(J.phase=='ride'){J.t+=dt;aid(J);hold(J,dt);if(!S.deep){for(const c of crew)hunt(c,dt,J);const near=crew.some(c=>far(c)<8&&abs(c.y-S.y)<3);J.bar=clamp(J.bar+(near&&speed()<4&&!S.fly?dt/3.4:-dt/3),0,1);}if(J.bar>=1){J.phase='lost';J.t1=1.6;nav.setAuto(false);nav.stop();mark(null);note('Busted','You had '+J.loot,3);}}
  else{for(const c of crew){c.dt=dt;drive(c,dt,S.x,S.z,far(c)<8?0:7);touch_(c);}if((J.t1-=dt)<0){const won=J.phase=='won',hits=(S.hits||0)-J.h0;host.over(won?'Away':'Busted',won?`Nobody will ever know what happened to ${J.loot}.`:`The police bring back ${J.loot}.`,won?hits<2?3:hits<6?2:1:0,[['Way',km_(J.L)],['Time',mmss(J.t)],['Police cars',String(crew.length)],['Earned',PU.say(J.coins)]],getaway);}}}

 // ---------- running
 function arrive(J,to){if(to&&to!=J.to){if(J.to){J.lost=0;return false;}return false;}if(J.kind=='getaway'&&J.phase=='ride'){J.phase='won';J.t1=2;J.to=null;mark(null);chime();lots('getaway',1);const hits=(S.hits||0)-J.h0;pay(J,(40+J.L/25+8*min(J.n,12)+(hits<2?20:0))*SHARE[J.aid||0]);note('Lost them','The garage door closes behind you',3);return true;}if(J.kind=='taxi'||J.kind=='courier'){J.there=true;if(speed()>4)note(J.phase=='fetch'?J.kind=='taxi'?'Stop for your passenger':'Stop to load':'Stop here','',1.8);return true;}return false;}
 // has the player stopped at the ring? Whoever shoots past it is led back
 function stopped(J,dt){if(!J.there){hold(J,dt);return false;}const d=far(J.stop);if(d>48){J.there=false;J.lost=2;return false;}if(d<(J.phase=='fetch'?31:34)&&speed()<2.2&&!S.fly&&!S.sunk){J.there=false;return true;}return false;}
 function sim(dt,J){if(S.plane){note('Job over','It needs wheels',3);host.quit(true);return;}
  if(J.kind=='thief')runThief(dt,J);else if(J.kind=='getaway')runGetaway(dt,J);
  else if(J.kind=='taxi'){if(J.phase!='in'&&J.phase!='out')J.left-=dt;if(J.phase=='done'&&J.left<=0)return end(J);if(J.phase=='ride'){J.t+=dt;aid(J);if((S.slip||0)>3.5)J.jolt+=dt;if(stopped(J,dt)){drop(J);return;}}else if(J.phase=='fetch'){if(stopped(J,dt)){board(J);return;}}else if(J.phase=='in'&&J.next&&!J.g.on)off(J);if(J.left<=0){if(J.phase=='ride'&&J.left>-100){if(!J.last){J.last=true;note('Last ride','Your shift ends when this passenger gets out',3);}}else end(J);}}
  else{if(J.phase=='ride'){J.left-=dt;aid(J);if(stopped(J,dt))hand(J);}else if(J.phase=='fetch'&&stopped(J,dt))pack(J);}}
 let T=0;function update(dt,J){T+=dt;for(const f of folk)if(f)pose(f,dt);ring.scale.setScalar(1+.06*sin(T*4));
  for(const a of crew)dress(a);let p=0,hurry=false;
  if(J.kind=='taxi'){host.text(J.last?'Last':mmss(J.left),J.phase=='ride'||J.phase=='in'&&J.next?`${WISH[J.who[1]].replace(', please','')}, ${J.coins} coins`:`Fare ${J.n+1}, ${J.coins} coins`);hurry=J.left<12;}
  else if(J.kind=='courier'){const late=J.left<0;host.text(J.phase=='ride'?late?'Late':mmss(J.left):'To load',J.phase=='ride'?`${J.o.o[0]}, ${J.o.pay} coins`:J.o.o[0]);hurry=J.phase=='ride'&&J.left<12;}
  else if(J.kind=='thief'){const a=J.a,d=far(a);p=J.bar;host.text(mmss(J.left),`${J.T[0]}, ${d<1e3?round(d/5)*5:'999'} m`);hurry=J.left<15;tip.visible=J.phase=='run'&&d<260&&!S.deep;tip.position.set(a.x,a.y+2.9+.18*sin(T*5)+min(2.5,d*.012),a.z);tip.scale.setScalar(1+d*.018);tip.rotation.y=T*2;if(J.phase=='run')point(a.x,a.y+1.5,a.z);else arrow.style.display='none';}
  else{p=J.bar;const n=crew.filter(c=>far(c)<90).length;host.text(mmss(J.t),n?`${n} police car${n>1?'s':''} on your tail`:'Out of their sight');hurry=J.bar>.2;}
  $('job').classList.toggle('hurry',hurry);$('job').style.setProperty('--p',p.toFixed(2));wail(J,dt);}
 function clear(){page='';mark(null);tip.visible=false;arrow.style.display='none';for(const a of crew){a.b.g.visible=false;scene.remove(a.b.g);}crew=[];for(const f of folk)if(f){f.on=f.wave=false;f.m.visible=false;}X.lend(null);$('job').classList.remove('hurry');$('job').style.setProperty('--p',0);if(horn)horn.g.gain.setTargetAtTime(0,horn.ac.currentTime,.1);}
 // on the round map: thieves pink, police blue, at the rim when they are further away
 function mapped(g,z,J){for(const a of crew){let x=a.x-S.x,y=a.z-S.z;const d=hypot(x,y),R=140/z;if(d>R){x*=R/d;y*=R/d;}g.beginPath();g.arc(x,y,(J.kind=='thief'?9:8)/z,0,7);g.fillStyle=J.kind=='thief'?HOT:floor(T*4+a.i)%2?BLUE:'#dfeaff';g.fill();g.lineWidth=3/z;g.strokeStyle='#1a0620';g.stroke();}}

 // ---------- the siren: two tones in Europe, a wail in America; and the tune of the ice cream van
 let horn=null;function wail(J,dt){const A=X.audio();if(!A)return;if(!horn||horn.ac!=A.ac){const{ac,out}=A,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=1500;g.gain.value=0;o.connect(f).connect(g).connect(out);o.start();horn={ac,o,g};}
  let v=0;if(dt>0&&!S.deep){if(J.siren)v=.045;if(J.kind=='getaway'&&J.phase!='won')for(const c of crew)v=max(v,.13/(1+(far(c)/22)**1.4));}const t=horn.ac.currentTime,us=/^(us|ca|mx|au|br|in|jp|cn|kr)$/.test(X.cc());horn.o.frequency.setTargetAtTime(us?620+430*(.5-.5*cos(t*1.5)):t%1.3<.65?440:585,t,us?.03:.008);horn.g.gain.setTargetAtTime(v,t,.08);}
 function melody(){const A=X.audio();if(!A)return;const{ac,out}=A;let t=ac.currentTime+.1;for(const[n,d]of[[0,1],[4,1],[7,1],[12,2],[9,1],[7,2],[5,1],[4,1],[2,1],[4,1],[0,3]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=784*2**(n/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.17*d+.35);o.connect(g).connect(out);o.start(t);o.stop(t+.17*d+.4);t+=.17*d;}}

 // ---------- in the panel
 const tell=()=>{$('purse').textContent=PU.say(PU.coins());};PU.listen(tell);tell();
 function home(){page='';tell();}
 function list(B,row,head,only){const again=()=>{B.textContent='';list(B,row,head,true);$('play').scrollTop=0;};
  if(page=='courier'){head('Courier orders');for(const o of offers)row(`${o.o[0]} to ${o.q.name}`,`${o.t}, ${km_(o.d*1.35)}, from ${o.p.name}.${o.o[1]>14?' Fragile.':''}`,()=>order(o),PU.say(o.pay).replace(' coins',''));if(!offers.length){const p=document.createElement('p');p.textContent='No orders on these streets. Drive on to a few more houses.';B.append(p);}row('Other orders','See what else there is',()=>{board_();again();},'',true);row('Back','All things to do',()=>{page='';X.relist();},'',true);return true;}
  if(only)return false;head('City jobs, paid in coins');const b=X.best('taxi'),n=caught();
  row('Taxi shift','Pick people up, bring them where they want to go. Good driving gets tips.',taxi,b?'Best '+b:'');row('Courier orders','Choose from three. The further and the more fragile, the better the pay.',()=>{page='courier';board_();again();},'',true);
  row('Catch the thief',`${THIEVES[n%THIEVES.length][0]} is on the loose. Blue light on, stay close, bump if you must.`,thief,n?n+' caught':'');row('Getaway','Now they are after you. Reach the hideout before they box you in.',getaway);
  const next=CARS.filter(c=>!PU.owns(c)).sort((a,b)=>a.price-b.price)[0];if(next)row('Spend your coins',PU.coins()>=next.price?`You can buy the ${next.name}, ${next.kind.toLowerCase()}, now.`:`Next: the ${next.name}, ${next.kind.toLowerCase()}, for ${PU.say(next.price)}.`,()=>{X.pickCar();X.garage();});return false;}
 return{sim,update,arrive,clear,home,list,mark:mapped,melody,taxi,order,board:board_,thief,getaway,get crew(){return crew;},get offers(){return offers;},folk,purse:PU};}
