// Night rides: ready-made motorcycle tours past the landmarks of a city, after dark. One tap dives there, puts the player
// on the bike and sets off by itself. Every sight is a place on the way: the bike slows down, a card says what it is, on it goes.
const $=id=>document.getElementById(id),{hypot,abs,round,max,floor,atan2}=Math;
const el=(t,s)=>{const e=document.createElement(t);e.textContent=s;return e;};
// c city, cc country, from [name, lat, lon], stops [name, lat, lon, a line about it, height in metres, lat and lon of the sight unless marks.js knows it].
// The points are streets from which the sight can be seen, in the direction in which one comes along
export const RIDES=[
 {c:'Paris',cc:'fr',from:['Montmartre',48.8836,2.3440],stops:[
  ['Louvre Pyramid',48.85974,2.33496,'Glass and steel, opened in 1989',21],
  ['Arc de Triomphe',48.87287,2.29790,'Twelve avenues meet here',50],
  ['Eiffel Tower',48.86052,2.29088,'Built for the World’s Fair of 1889',330]]},
 {c:'Tokyo',cc:'jp',from:['Shibuya',35.6595,139.7005],stops:[
  ['Tokyo Tower',35.65960,139.74202,'333 metres, a little taller than the Eiffel Tower',333],
  ['Ginza',35.67279,139.76295,'Neon, department stores and a clock from 1932',30,35.67140,139.76500],
  ['Tokyo Skytree',35.70881,139.80746,'634 metres, the tallest tower in Japan',634]]},
 {c:'London',cc:'gb',from:['Trafalgar Square',51.5077,-.1280],stops:[
  ['London Eye',51.50535,-.12296,'135 metres high, turning since 2000',135],
  ['Big Ben',51.50281,-.12377,'Strictly speaking, that is only the bell',96],
  ['The Shard',51.50470,-.09153,'310 metres, the tallest building in the country',310],
  ['Tower Bridge',51.50467,-.07593,'The road still opens for tall ships',65]]},
 {c:'New York',cc:'us',from:['Times Square',40.7580,-73.9855],stops:[
  ['Empire State Building',40.75230,-73.98175,'The tallest building in the world for almost forty years',381,40.74844,-73.98566],
  ['Flatiron Building',40.74305,-73.98849,'Built in 1902, two metres wide at its tip',87,40.74106,-73.98970],
  ['Brooklyn Bridge',40.70760,-73.99930,'In 1884, 21 elephants crossed it to prove that it holds',84]]},
 {c:'San Francisco',cc:'us',from:['Union Square',37.7880,-122.4075],stops:[
  ['Coit Tower',37.80244,-122.40851,'On top of Telegraph Hill since 1933',64],
  ['Transamerica Pyramid',37.79660,-122.40485,'260 metres and 48 floors',260],
  ['Golden Gate Bridge',37.80943,-122.47607,'The colour is called International Orange',227]]},
 {c:'Berlin',cc:'de',from:['Breitscheidplatz',52.5050,13.3360],stops:[
  ['Victory Column',52.51172,13.35089,'285 steps lead up to the golden Victoria',67],
  ['Brandenburg Gate',52.51598,13.37398,'Twelve columns, finished in 1791',26],
  ['Fernsehturm',52.51874,13.40237,'368 metres, the tallest structure in Germany',368]]},
];
const BIKE='nachtigall',title=r=>r.c+' by night',names=r=>r.stops.map(s=>s[0]);
export const about=r=>`From ${r.from[0]}: ${names(r).join(', ')}`;

export function createRides(X){const{S,nav,toW,note,chime,show}=X;
 // J: the ride. phase: dive (on the way there), lay (looking for the way), ride, last (at the last sight), done (over, but still night and still on the bike)
 let J=null,job=0,was=null;const live=()=>!!J&&J.phase!='done',look=()=>document.body.classList.toggle('nightride',live());
 const say=t=>X.say(t);
 // the way to stop i, from where the one before ended
 async function lay(i,from,my){const s=J.r.stops[i],[x,z]=toW(X.mx(s[2]),X.my(s[1]));let r=null;try{r=await nav.route(from,from.h,{x,z},()=>my==job);}catch(e){console.warn('ride',e);}
  if(my!=job||!r)return null;const P=r.P,b=P.at(-1);let k=P.length-2;while(k>0&&hypot(P[k].x-b.x,P[k].z-b.z)<3)k--;return{i,r,to:{name:s[0],x:b.x,z:b.z},end:{x:b.x,z:b.z,h:atan2(P[k].x-b.x,P[k].z-b.z)}};}
 function set(q){J.i=q.i;J.to=q.to;J.at=J.next=null;J.lost=0;nav.begin(q.r,q.to);if(J.auto&&!nav.auto)nav.setAuto(true);if(J.max&&nav.auto)X.setFast(99);prepare(q);}
 async function prepare(q){const my=job;for(let i=q.i+1;i<J.r.stops.length;i++){const n=await lay(i,q.end,my);if(my!=job||!live())return;if(!n)continue;J.next=n;if(J.wait){J.wait=false;set(n);}return;}J.none=true;if(J.wait)finish();}
 async function start(r){const my=++job;J={r,phase:'dive',i:0,m:0,t:0,seen:0,look:0,at:null,seenAt:null,auto:true,max:false,wait:false,none:false,lost:0};
  was??={car:X.carId(),cam:X.cam()};X.night(true);X.orbit();X.met(names(r));
  const ok=await X.go(r.c,r.from[1],r.from[2],r.cc);if(my!=job)return;if(!ok){release();return;}
  await X.use(BIKE);if(my!=job)return;X.cam(2);J.phase='lay';
  let q=null;for(let i=0;i<r.stops.length&&!q;i++){q=await lay(i,{x:S.x,z:S.z,h:S.h},my);if(my!=job)return;}
  if(!q){release();note('No way through','The streets of '+r.c+' could not be loaded',5);return;}
  nav.place({e:q.r.P[0].e,x:q.r.P[0].x,z:q.r.P[0].z});J.phase='ride';J.hello=true;set(q);}
 // the rider turns the head: towards the sight that comes near, and back to it for a moment after it
 const sight=i=>{const s=J.r.stops[i],m=s[5]?{a:s[5],o:s[6]}:X.mark(s[0]);if(!m)return null;const[x,z]=toW(X.mx(m.o),X.my(m.a));return{x,z,h:s[4]};};
 function glance(){if(!J||J.phase!='ride'&&J.phase!='last'||S.foot||S.plane||S.deep)return null;let g=null;if(J.phase=='last'||J.look>0)g=J.seenAt;else if(nav.auto&&nav.active&&nav.active.L-nav.prog<240)g=J.at??=sight(J.i);if(!g||J.phase=='ride'&&!nav.auto)return null;const dx=g.x-S.x,dz=g.z-S.z,d=hypot(dx,dz),a=atan2(-dx,-dz)-S.h,yaw=atan2(Math.sin(a),Math.cos(a));return d<25||abs(yaw)>2?null:{yaw,pitch:Math.min(.8,Math.atan(g.h*.5/d))};}
 // nav has come to the end of its line
 function arrive(){if(!live()||J.phase!='ride')return false;const s=J.r.stops[J.i];J.seen++;J.seenAt=sight(J.i);J.look=4.5;chime();note(s[0],s[3],6);say(s[0]+'. '+s[3]);if(J.next)set(J.next);else if(J.none||J.i==J.r.stops.length-1)finish();else J.wait=true;return true;}
 function finish(){J.phase='last';J.end=5;}
 function sheet(){const r=J.r,n=RIDES[(RIDES.indexOf(r)+1)%RIDES.length],m=max(1,round(J.t/60)),B=$('wonL');J.phase='done';$('wonT').textContent=title(r);$('wonR').textContent='';$('wonR').setAttribute('aria-label','');$('wonS').textContent=J.seen==r.stops.length?'You have seen them all.':'';B.textContent='';for(const[a,b]of[['Ridden',(J.m/1000).toFixed(1)+' km'],['Time',m+(m==1?' minute':' minutes')],['Sights',J.seen+' of '+r.stops.length]]){const d=document.createElement('div');d.append(el('span',a),el('b',b));B.append(d);}
  $('wonF').textContent='';$('wonOk').textContent='Drive on';$('wonGo').textContent='On to '+n.c;$('wonGo').onclick=()=>{show('won',false);X.pause(false);start(n);};X.pause(true);show('won',true);}
 // the sheet belongs to the challenges too, and there the button says something else
 $('won').addEventListener('click',()=>{if($('won').classList.contains('off'))$('wonGo').textContent='Again';});
 // stopped halfway: the night and the bike stay until the player goes somewhere else
 function quit(){if(!live())return false;job++;J.phase='done';nav.setAuto(false);nav.stop();note('Ride over','The night is yours',3);return true;}
 // another place, or up to orbit: the own car and the real time of day come back
 function release(){job++;J=null;look();X.night(false);if(was){if(X.carId()==BIKE&&was.car!=BIKE)X.use(was.car);X.cam(was.cam);was=null;}}
 function away(){if(J&&J.phase!='dive')release();}
 function update(dt){look();if(!live())return;if(J.phase=='dive')return;
  if(J.phase=='lay'){note(title(J.r),'Finding the way',1);return;}
  if(J.phase=='last'){if((J.end-=dt)<0)sheet();return;}
  // something else has taken over: a challenge, a trip, the plane, another destination
  if(S.plane||X.busy()||nav.active&&nav.dest!==J.to){job++;J.phase='done';return;}
  if(J.hello){J.hello=false;note(title(J.r),`${J.r.stops.length} sights. Touch any control to ride yourself`,6);say(title(J.r));}
  J.t+=dt;J.look-=dt;if(J.x!=null){const d=hypot(S.x-J.x,S.z-J.z);if(d<200)J.m+=d;}J.x=S.x;J.z=S.z;
  if(nav.active){J.lost=0;if(nav.active.L-nav.prog>90){J.auto=nav.auto;J.max=nav.auto&&X.fast()==99;}}
  else if(!J.wait&&(J.lost+=dt)>2.5){J.lost=-6;const my=job;lay(J.i,{x:S.x,z:S.z,h:S.h},my).then(q=>{if(my!=job||J.phase!='ride'||nav.active)return;if(q)set(q);else if(J.next)set(J.next);else quit();});}}
 return{start,glance,arrive,quit,away,update,title,get on(){return!!J;},get live(){return live();},get J(){return J;}};}
