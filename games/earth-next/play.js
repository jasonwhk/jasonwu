// Things to do: deliveries against the clock, races round the block and landings by hand. world.js calls sim() with every
// step of the driving (so that 2× and 4× count as game time) and update() once per picture.
import * as THREE from 'three';
import {createAces} from './aces.js?v=63';
import {createJobs} from './missions.js?v=63';
import * as PU from './purse.js?v=63';
const $=id=>document.getElementById(id),{PI,sin,cos,abs,min,max,hypot,atan2,floor,round,random,ceil}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),wrap=a=>atan2(sin(a),cos(a)),pick=a=>a[floor(random()*a.length)];
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
export const clock=t=>{t=max(0,t);const m=floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);};const mmss=t=>{t=max(0,ceil(t));return floor(t/60)+':'+String(t%60).padStart(2,'0');};
// what has to be brought, and how much it minds a knock
const GOODS=[['a birthday cake',6],['a cello',5],['two dozen eggs',7],['a wedding dress',2],['a pizza, still hot',2],['a goldfish',5],['the forgotten house keys',1],['forty tulips',3],['a love letter',1],['a wobbly vase',7],['a box of kittens',5],['a grandfather clock',5],['fresh bread',2],['the wrong shoes, back again',1],['a chandelier',7],['a sleeping parrot',4]];
const PARCELS=5,SPEED=[8,9,10,11,12],LANDINGS=3,PACE=[15,11.5,8.5],MEDAL=['Gold','Silver','Bronze'],HOT='#ff3d81',CY='#46e6ff',SUN='#ffb45e';

export function createPlay(X){const{W,S,T,scene,nav,H,wallDist,wetAt,level,tileAt,toU,toW,note,chime,thud,show,touch}=X;
 let J=null,job=0,open=false,lastText='',friends=null;const idle={up:0,down:0,left:0,right:0,hand:1};
 const cityKey=()=>(W.name||'').slice(0,60),best=(k,v,less)=>{const b=get('city-best',{}),q=(b[cityKey()]??={}),o=q[k];if(v==null)return o;if(o==null||(less?v<o:v>o)){q[k]=v;put('city-best',b);return true;}return false;};
 // ---------- gates over the street
 const glowM=(c,k=1.5)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),fog:false}),flag=(()=>{const c=document.createElement('canvas');c.width=256;c.height=32;const g=c.getContext('2d');for(let y=0;y<2;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%2?'#14121a':'#fff6ee';g.fillRect(x*16,y*16,16,16);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
 const post=new THREE.CylinderGeometry(.09,.12,4.6,10).translate(0,2.3,0),span=new THREE.BoxGeometry(1,.75,.09),M={now:glowM(HOT),next:glowM(SUN,.7),end:new THREE.MeshBasicMaterial({map:flag,fog:false})};
 const arch=()=>{const g=new THREE.Group(),l=new THREE.Mesh(post,M.now),r=new THREE.Mesh(post,M.now),b=new THREE.Mesh(span,M.now);b.position.y=4.6;g.add(l,r,b);g.visible=false;g.l=l;g.r=r;g.b=b;scene.add(g);return g;},gates=[arch(),arch()];
 function gate(g,q,m,end){g.visible=!!q;if(!q)return;const w=q.w/2+.9;g.position.set(q.x,X.groundY(q.x,q.z,S.y+(abs(H(q.x,q.z)-S.y)<9?1:99)),q.z);g.rotation.y=q.h;g.l.position.x=-w;g.r.position.x=w;g.l.material=g.r.material=m;g.b.scale.x=w*2;g.b.material=end?M.end:m;}
 // ---------- the target for landings
 const ring=(()=>{const g=new THREE.Group(),R=[[0,8,HOT],[8,20,'#fff6ee'],[20,32,SUN],[32,45,CY]];for(const[a,b,c]of R){const m=new THREE.Mesh(new THREE.RingGeometry(a,b-.8,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.15),transparent:true,opacity:.62,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16}));m.renderOrder=3;g.add(m);}const b=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,130,14,1,true).translate(0,65,0),new THREE.MeshBasicMaterial({color:new THREE.Color(HOT).multiplyScalar(1.4),transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide,fog:false}));g.add(b);g.visible=false;scene.add(g);return g;})();
 // ---------- the ghost: your own best run
 let ghost=null;async function wantGhost(){if(ghost)return;const t=await X.twin(X.carId(),'#46e6ff').catch(()=>null);if(!t||ghost)return;const m=new THREE.MeshBasicMaterial({color:new THREE.Color(CY).multiplyScalar(.5),transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending});t.g.traverse(o=>{if(o.isMesh){o.material=m;o.castShadow=false;}});t.g.visible=false;ghost=t.g;scene.add(ghost);}
 function haunt(t){if(!ghost)return;const G=J?.course?.ghost;if(!G||J.phase!='race'){ghost.visible=false;return;}const k=t*4,i=floor(k),n=G.length/3;if(i>=n-1){ghost.visible=false;return;}const f=k-i,a=i*3,b=a+3,x=J.o.x+(G[a]+(G[b]-G[a])*f)/10,z=J.o.z+(G[a+1]+(G[b+1]-G[a+1])*f)/10,h=G[a+2]/100;ghost.visible=hypot(x-S.x,z-S.z)>4;ghost.position.set(x,X.groundY(x,z,tileAt(x,z)?.HG?H(x,z)+1:S.y),z);ghost.rotation.y=h+wrap(G[b+2]/100-h)*f;}

 // ---------- races for the jet have a file of their own
 const aces=createAces({...X,clock},{ready:()=>ready(true),next:()=>++job,mine:my=>my==job,begin:q=>begin(q),quit:q=>quit(q),over:(...a)=>over(...a),text:(a,b)=>text(a,b),get J(){return J;}});
 // ---------- the jobs of the city: taxi, courier, thieves and getaways
 const jobs=createJobs({...X,clock,mmss,best,addresses:(...a)=>addresses(...a),endOf:r=>endOf(r)},{ready:()=>ready(),next:()=>++job,mine:my=>my==job,begin:q=>begin(q),quit:q=>quit(q),over:(...a)=>over(...a),text:(a,b)=>text(a,b),get J(){return J;}});
 // ---------- beginning and ending
 function ready(plane){if(!X.playing())return false;const t=X.trip();if(t.live)t.leave(true);if(!plane){if(X.air.on)X.air.drop();else X.pickCar();}nav.setAuto(false);nav.stop();X.setFast(1);return true;}
 function clear(){job++;if(J?.kind=='jet')aces.clear();if(J?.job)jobs.clear();J=null;for(const g of gates)g.visible=false;ring.visible=false;if(ghost){scene.remove(ghost);ghost=null;}show('job',false);document.body.classList.remove('playon');lastText='';}
 function quit(quiet){if(!J)return;const was=J;clear();if(was.kind=='land'){if(X.air.on)X.air.forget();}else if(was.kind!='jet'){nav.setAuto(false);nav.stop();}friends?.quit();if(!quiet)note('Stopped','Play has more whenever you like',2.5);}
 function over(t,s,stars,lines,again){const k=J?.kind,q=J,got=!q||q.job||q.helped?0:PU.earn(k=='parcel'?q.coins:(stars||0)*20);if(q?.job||got)lines=[...lines,...(got&&k!='parcel'?[['Earned',PU.say(got)]]:[]),['In your purse',PU.say(PU.coins())]];clear();if(k!='land'&&k!='jet'){nav.setAuto(false);nav.stop();}$('wonOk').textContent=X.air.on?'Fly on':'Drive on';chime();const B=$('wonL');$('wonT').textContent=t;$('wonS').textContent=s;$('wonR').textContent=stars==null?'':'★'.repeat(stars)+'☆'.repeat(3-stars);$('wonR').setAttribute('aria-label',stars==null?'':stars+' of 3 stars');B.textContent='';for(const[a,b]of lines){const r=el('div');r.append(el('span',a),el('b',b));B.append(r);}$('wonF').textContent='';$('wonGo').onclick=()=>{shut();again();};X.pause(true);show('won',true);}
 const shut=()=>{show('won',false);X.pause(false);};$('wonX').onclick=$('wonOk').onclick=shut;
 const text=(a,b)=>{const k=a+'|'+b;if(k==lastText)return;lastText=k;$('jobA').textContent=a;$('jobB').textContent=b;};
 const begin=q=>{J=q;show('job',true);document.body.classList.add('playon');return q;};

 // ---------- deliveries
 function addresses(a,b){const L=[];for(const t of T.values()){if(!t.o)continue;for(const q of t.o.shops||[]){const x=q[0]+t.ox,z=q[2]+t.oz,d=hypot(x-S.x,z-S.z);if(d>a&&d<b)L.push({name:q[6].slice(0,40),x,z});}}
  const E=[];for(let i=0;i<240&&nav.edges.length;i++){const e=pick(nav.edges),r=e.r;if(!r.n||r.t||r.b||r.k<2||r.k>5||r.l||e.l<8)continue;const A=nav.nodes[e.a],B=nav.nodes[e.b],x=(A.x+B.x)/2,z=(A.z+B.z)/2,d=hypot(x-S.x,z-S.z);if(d>a&&d<b)E.push({name:r.n,x,z});}return[L,E];}
 async function address(my,seen){for(const[a,b]of[[260,750],[260,750],[180,1100],[120,2200]]){const[L,E]=addresses(a,b);for(let i=0;i<5;i++){const P=random()<.65&&L.length?L:E.length?E:L;if(!P.length)break;const q=pick(P);if(seen.has(q.name)&&i<4)continue;const r=await nav.route(S,S.h,q,()=>my==job);if(my!=job)return null;if(r&&r.L>150&&r.L<min(b*2.6,b<800?1500:4e3))return{q,r};}}return null;}
 async function delivery(){if(!ready())return;const my=++job;note('Parcel run','Loading up',9);const f=await address(my,new Set());if(my!=job)return;if(!f){note('Nobody ordered anything here','Try a street with a few more houses',4);return;}begin({kind:'parcel',n:0,coins:0,left:f.r.L/SPEED[0]+14,seen:new Set(),hits:S.hits||0,knocks:0,helped:false});load(f);}
 function load(f){J.good=pick(GOODS);J.seen.add(f.q.name);J.to=f.q;J.t0=J.left;J.h0=S.hits||0;J.phase='go';nav.begin(f.r,f.q);nav.goal(f.q);if(!nav.auto)nav.setAuto(false);const g=J.good[0];note(J.n?'Next: '+f.q.name:f.q.name,'Bring '+g,4);}
 async function deliver(){const hits=(S.hits||0)-J.h0,quick=clamp(J.left/max(20,J.t0),0,1),coins=max(2,round(8+12*quick)-hits*J.good[1]),my=job;J.coins+=coins;J.knocks+=hits;J.n++;J.phase='next';chime();if(J.n>=PARCELS)return done();note('Delivered: '+J.good[0],`${coins} coins${hits?`, it had ${hits} knock${hits>1?'s':''}`:quick>.55?', and early too':''}`,3);
  const f=await address(my,J.seen);if(my!=job||!J)return;if(!f)return done();J.left=min(J.left,25)+f.r.L/SPEED[J.n]+7;load(f);}
 function done(late){const q=J,n=q.n,full=PARCELS*20,stars=n<PARCELS?n>=3?1:0:q.coins>=full*.68?3:q.coins>=full*.48?2:1,r=q.helped?null:best('parcel',q.coins);over(late?'Out of time':'All delivered',q.helped?'Self-drive helped, so this one does not go on the board.':r===true&&q.coins?'Your best round in '+W.name+'.':'',stars,[['Parcels',n+' of '+PARCELS],['Coins',String(q.coins)],['Knocks',String(q.knocks)],...(best('parcel')!=null?[['Best here',best('parcel')+' coins']]:[])],delivery);}

 // ---------- races
 const spot=(x,z,h)=>nav.snaps(x,z,(e,p)=>{const A=nav.nodes[e.a],B=nav.nodes[e.b],k=e.r;return(k.k<1||k.k>5||k.t||k.b||k.l||k.r?400:0)+(h!=null&&abs(wrap(atan2(A.x-B.x,A.z-B.z)-h))>PI/2?25:0);},1)[0];
 const endOf=r=>{const P=r.P,a=P.at(-2),b=P.at(-1);let i=P.length-2;while(i>0&&hypot(P[i].x-b.x,P[i].z-b.z)<3)i--;return{x:b.x,z:b.z,h:atan2(P[i].x-b.x,P[i].z-b.z),w:b.e.r.w};};
 // a round through real streets: points on a circle, joined by the way a driver would take
 async function lay(my){const s=spot(S.x,S.z,S.h);if(!s||s.d>300)return null;const A=nav.nodes[s.e.a],B=nav.nodes[s.e.b],o={x:s.x,z:s.z,h:atan2(A.x-B.x,A.z-B.z),w:s.e.r.w};
  for(const[Rr,side]of[[210,1],[210,-1],[150,1],[150,-1],[320,1],[320,-1]]){const cx=o.x-cos(o.h)*Rr*side*-1,cz=o.z+sin(o.h)*Rr*side*-1,a0=atan2(o.z-cz,o.x-cx),L=[];let at=o,sum=0;
   for(let i=1;i<=7;i++){const a=a0+side*i/7*2*PI,to=i==7?{x:o.x,z:o.z}:{x:cx+cos(a)*Rr,z:cz+sin(a)*Rr};if(i<7){const q=spot(to.x,to.z);if(!q||q.d>110)continue;to.x=q.x;to.z=q.z;if(hypot(q.x-at.x,q.z-at.z)<90)continue;}const r=await nav.route(at,at.h,to,()=>my==job);if(my!=job)return null;if(!r||r.L>1100||r.L<60)continue;const e=endOf(r);L.push({r,...e});sum+=r.L;at=e;}
   if(L.length>=4&&sum>800&&sum<3600)return{o,legs:L,L:sum};}return null;}
 const geo=p=>{const[u,v]=toU(p.x,p.z);return[u,v];},near=s=>{const[x,z]=toW(...s);return{x,z};};
 const save=c=>{const A=get('city-courses',[]).filter(q=>q.id!=c.id);put('city-courses',[c,...A].slice(0,10));};
 async function legsOf(c,my){const o={...near(c.at),h:c.h,w:c.w},L=[];let at=o;for(const g of c.gates){const r=await nav.route(at,at.h,near(g),()=>my==job);if(my!=job||!r)return null;const e=endOf(r);L.push({r,...e});at=e;}return{o,legs:L};}
 // c: a course that was driven before, or one that a friend has laid out; at: when it starts, in ms, if friends race together
 async function race(c,at){if(!ready())return;const my=++job;note(c?c.name:'Time attack',c?'Back to the start':'Marking out a round',9);let R;if(c){const p=near(c.at);await nav.net(p.x,p.z).catch(()=>{});if(my!=job)return;R=await legsOf(c,my);}else R=await lay(my);if(my!=job)return;
  if(!R){note(c?'That round has gone missing':'No round fits here','Drive on to a few more streets and try again',4);return;}
  const fresh=!at;if(!c){c={id:Date.now().toString(36)+floor(random()*1e4).toString(36),name:'Round '+(S.nr?.n||W.name),city:cityKey(),at:geo(R.o),h:R.o.h,w:R.o.w,gates:R.legs.map(geo),L:round(R.L)};}
  if(fresh)at=friends?.invite(c)||0;const lane=X.side()*min(R.o.w/4,2.4);X.onPlace(R.o.x+cos(R.o.h)*lane,R.o.z-sin(R.o.h)*lane,H(R.o.x,R.o.z)+.1,R.o.h);
  begin({kind:'race',course:c,o:R.o,legs:R.legs,i:0,t:0,phase:'set',wait:at?null:3.6,at:at||0,rec:[],helped:false,beep:9});if(c.ghost)wantGhost();leg();friends?.race(c,at);const b=c.best;note(c.name,b?`${(c.L/1000).toFixed(1)} km, your best is ${clock(b)}`:`${(c.L/1000).toFixed(1)} km, ${R.legs.length} gates`,3.4);}
 function leg(){const q=J.legs[J.i],n=J.legs[J.i+1];nav.begin(q.r,{name:J.i==J.legs.length-1?'Finish':'Gate '+(J.i+1),x:q.x,z:q.z});gate(gates[0],q,M.now,J.i==J.legs.length-1);gate(gates[1],n,M.next,J.i+1==J.legs.length-1);}
 const medal=(c,t)=>{const v=c.L/t,i=PACE.findIndex(p=>v>=p);return i<0?3:i;};
 function finish(){const c=J.course,t=J.t,m=medal(c,t),old=c.best,q=J;let s='';if(q.helped)s='Self-drive helped, so this time does not count.';else if(!old||t<old){c.best=round(t*10)/10;c.ghost=q.rec;c.car=X.carId();s=old?clock(old-t)+' faster than before.':'The time to beat from now on.';}else s=clock(t-old)+' behind your best.';save(c);friends?.finished(c,t,q.helped);
  over(m<3?MEDAL[m]+' round':'Round the block',s,3-m,[['Time',clock(t)],...(c.best?[['Best',clock(c.best)]]:[]),...MEDAL.slice(0,min(3,m||1)).map((n,i)=>[n,clock(c.L/PACE[i])]).slice(-1)],()=>race(c));friends?.board();}

 // ---------- landings
 function field(){const Q=[...T.values()].filter(t=>t.solid&&t.o);let b=null;for(let i=0;i<1400&&Q.length;i++){const t=pick(Q),x=t.ox+W.ts*(.04+random()*.92),z=t.oz+W.ts*(.04+random()*.92),d=hypot(x-S.x,z-S.z);if(d<260||d>1900||wallDist(x,z)<9)continue;const wet=wetAt(x,z),y=wet?level(t,H(x,z)):H(x,z);let ok=true,open_=0;
   for(const R of[14,30,48]){let good=true;for(let a=0;a<8;a++){const p=x+cos(a*PI/4)*R,q=z+sin(a*PI/4)*R;if(!tileAt(p,q)?.o||wallDist(p,q)<8||(wetAt(p,q)?1:0)!=(wet?1:0)||!wet&&abs(H(p,q)-y)>1+R*.05){good=false;break;}}if(!good){if(R==14)ok=false;break;}open_=R;}if(!ok||open_<30)continue;
   let tr=0;if(!wet){const A=t.o.trees;for(let k=0;k<A.length;k+=4)if(hypot(A[k]+t.ox-x,A[k+2]+t.oz-z)<26)tr++;}const G=t.o.seg;let br=false;for(let k=0;k<G.length&&!br;k+=11)if(G[k+8]){const dx=G[k+2]-G[k],dz=G[k+3]-G[k+1],u=clamp(((x-t.ox-G[k])*dx+(z-t.oz-G[k+1])*dz)/(dx*dx+dz*dz||1),0,1);br=hypot(G[k]+dx*u+t.ox-x,G[k+1]+dz*u+t.oz-z)<75;}if(br)continue;const s=open_*2-tr*6+(wet?16:0)-abs(d-800)/40;if(!b||s>b.s)b={s,x,z,y,wet};}return b&&b.s>20?b:null;}
 function landing(){if(!X.playing())return;const f=field();if(!f){note('No open ground here','Go where there is a river, a park or a field',4.5);return;}if(!X.air.on&&!ready(true))return;if(X.trip().live)X.trip().leave(true);if(S.foot)X.pickCar();const it={name:'The target',hand:1,x:f.x,z:f.z};job++;X.air.flyTo(it);if(!X.air.on)return;if(X.air.auto)X.air.self();begin({kind:'land',f,n:0,pts:[],vy:0,bank:0,was:X.air.ground,phase:'fly'});let y=f.y;for(let a=0;a<12;a++)for(const R of[16,32,44])if(!f.wet)y=max(y,min(f.y+1.6,H(f.x+cos(a*PI/6)*R,f.z+sin(a*PI/6)*R)));ring.position.set(f.x,y+.35,f.z);ring.visible=true;note(f.wet?'Land on the water':'Land in the field',touch?'Stick down to sink, Slower to brake. No Land button.':'Down to sink, Space to slow down. By hand, without F.',6);}
 function judge(){const d=hypot(S.x-J.f.x,S.z-J.f.z),sink=max(0,-J.vy),a=round(60*clamp(1-(d-3)/87,0,1)),hit_=d<90,soft=hit_?round(25*clamp(1-(sink-3)/12,0,1)):0,flat=hit_?round(15*clamp(1-abs(J.bank)/.5,0,1)):0,p=a+soft+flat;J.n++;J.pts.push(p);J.was=true;J.phase='down';
  if(J.n>=LANDINGS){const s=J.pts.reduce((a,b)=>a+b,0),r=best('land',s),L=J.pts.map((v,i)=>['Landing '+(i+1),v+' points']);over(s+' points',r===true&&s?'Your best three in '+W.name+'.':'',s>=225?3:s>=150?2:s>=70?1:0,[...L,['Best here',best('land')+' points']],landing);return;}
  chime();note(p+' points',hit_?`${round(d)} m from the middle, ${sink<5?'like a feather':sink<9?'a firm one':'ouch'}. Up again, ${LANDINGS-J.n} to go.`:`${round(d)} m off the target. Up again, ${LANDINGS-J.n} to go.`,5);}

 // ---------- running
 // nav has reached the end of its line
 function arrive(to){if(!J)return false;if(J.job)return jobs.arrive(J,to);if(J.kind=='parcel'&&J.phase=='go'){deliver();return true;}if(J.kind=='race'){if(++J.i<J.legs.length){leg();chime();return true;}finish();return true;}return false;}
 function sim(dt){if(!J)return;if(J.kind=='jet'){aces.sim(dt,J);return;}if(J.job){jobs.sim(dt,J);return;}if(J.kind=='land'){const A=X.air;if(!A.on){const n=J.n;if(n)J.n=LANDINGS;quit(!0);note('Challenge over','Land by hand on the target, then take off again',4);return;}if(A.ground&&!J.was)judge();else{J.was=A.ground;if(!A.ground){J.vy=S.vy||0;J.bank=A.bank;}}return;}
  if(nav.auto||X.getFast()!=1)J.helped=true;if(J.kind=='parcel'){if(J.phase=='go')J.left-=dt;if(J.left<=0&&J.phase=='go')return done(true);}else if(J.phase=='race'){J.t+=dt;if(J.rec.length/3<=J.t*4&&J.rec.length<7200)J.rec.push(round((S.x-J.o.x)*10),round((S.z-J.o.z)*10),round(wrap(S.h)*100));}
  // the line was lost, or closed with its ×
  if(J.phase=='go'||J.phase=='race'){if(!nav.active){J.lost=(J.lost||0)+dt;if(J.lost>2.5){J.lost=-3;const q=J.kind=='race'?J.legs[J.i]:J.to;nav.go({name:J.kind=='race'?'Gate '+(J.i+1):q.name,x:q.x,z:q.z},true);}}else J.lost=0;}}
 function update(dt){if(!J){return;}if(J.kind=='jet'){aces.update(dt,J);return;}if(J.job){jobs.update(dt,J);return;}
  if(J.kind=='race'&&J.phase=='set'){const w=J.at?(J.at-X.now())/1000:(J.wait-=dt),n=ceil(w);if(n<=3&&n<J.beep&&n>0){J.beep=n;X.beep(520);note(String(n),'',1.2);}if(w<=0){J.phase='race';X.beep(1040);note('Go','',1.1);}}
  if(J.kind=='race'){text(J.phase=='set'&&J.at?mmss((J.at-X.now())/1000):clock(J.t),`${friends?.place()||''}Gate ${min(J.i+1,J.legs.length)} of ${J.legs.length}${J.course.best?', best '+clock(J.course.best):''}`);haunt(J.t);}
  else if(J.kind=='parcel'){text(mmss(J.left),`Parcel ${min(J.n+1,PARCELS)} of ${PARCELS}, ${J.coins} coins`);$('job').classList.toggle('hurry',J.left<12);}
  else{const d=hypot(S.x-J.f.x,S.z-J.f.z);text(`Landing ${min(J.n+1,LANDINGS)} of ${LANDINGS}`,d<950?round(d/10)*10+' m to the target':(d/1000).toFixed(1)+' km to the target');}}

 // ---------- the panel
 function panel(on=!open){open=on;aces.home();jobs.home();show('play',on);$('bPlay').setAttribute('aria-expanded',on);if(on){X.closeOthers?.();list();}}
 function list(){const B=$('playL');B.textContent='';const row=(t,s,f,k,stay)=>{const b=el('button');b.type='button';b.append(el('b',t),el('span',s));if(k)b.append(el('i',k));b.onclick=()=>{if(!stay)panel(false);f();};B.append(b);return b;},head=t=>B.append(el('h3',t));$('play').scrollTop=0;if(aces.list(B,row,head,true)||jobs.list(B,row,head,true))return;
  if(J)row('Stop this one','Back to driving about',()=>quit()).classList.add('stop');
  if(X.air.on)aces.list(B,row,head);jobs.list(B,row,head);head('Challenges');
  const p=best('parcel'),l=best('land');row('Parcel run','Five deliveries against the clock. Knocks cost coins.',delivery,p?'Best '+p:'');row('Time attack','A round through the streets here, gate by gate.',()=>race());
  row('Land it','Three landings by hand on a target. Closer, softer, straighter.',landing,l?'Best '+l:'');
  if(!X.air.on)aces.list(B,row,head);
  const C=get('city-courses',[]).filter(c=>c.city==cityKey()&&c.best).slice(0,3);if(C.length){B.append(el('h3','Beat your own time'));for(const c of C)row(c.name,(c.L/1000).toFixed(1)+' km, against your ghost',()=>race(c),clock(c.best));}
  X.doors()?.list(row,head);friends?.list(B,row);}
 $('bPlay').onclick=e=>{e.currentTarget.blur();panel();};$('playX').onclick=()=>panel(false);$('jobX').onclick=e=>{e.currentTarget.blur();quit();};
 return{sim,update,arrive,quit,panel,race,delivery,landing,near,aces,jet:(c,at)=>aces.fly(c,at),mark:(g,z)=>{if(J?.kind=='jet')aces.mark(g,z);else if(J?.job)jobs.mark(g,z,J);},progress:()=>J?.kind=='jet'?aces.progress(J):J?J.i*1e4-min(9e3,nav.R?nav.R.L-nav.prog:0):0,get hold(){return(J?.kind=='race'||J?.kind=='jet')&&J.phase=='set';},idle,get on(){return!!J;},jobs,get siren(){return!!J?.siren;},get J(){return J;},get open(){return open;},set friends(f){friends=f;aces.friends=f;},list};}
