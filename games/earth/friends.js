// Playing with friends: a room with a short code, everybody in it seen in the same streets, and races together.
// A small relay (../any-city-relay) passes messages on and keeps nothing. What travels: the name one typed, the vehicle and
// where it is in the game. Nothing about the real place of the player.
import * as THREE from 'three';
const $=id=>document.getElementById(id),{PI,sin,cos,abs,min,max,hypot,atan2,floor,round,exp,random}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),wrap=a=>atan2(sin(a),cos(a)),el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;};
const local=/^(localhost|127\.)/.test(location.hostname),RELAY=local?new URLSearchParams(location.search).get('relay')||'':'wss://any-city-relay.wuhkjason.workers.dev';
const ABC='BCDFGHJKLMNPQRSTVWXZ',MOST=8,LAG=260,COL=['#46e6ff','#ffb45e','#8dff7a','#ff7ab8','#c39bff','#fff06a','#ff8a5c','#9ad0ff'];
const ok=(...v)=>v.every(Number.isFinite),word=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n);
export const codeOf=s=>{const c=String(s||'').toUpperCase().replace(/[^A-Z]/g,'');return c.length==5&&[...c].every(q=>ABC.includes(q))?c:'';};
export function createFriends(X){const{S,W,scene,note,chime,show,toU,toW,play,H,groundY,tileAt,nav}=X;
 let ws=null,room='',me=0,skew=0,tries=0,timer=0,sendT=0,infoT=0,sent='',want=null,racing=null,asked=null,askT=0,dead=0;const P=new Map();
 let name=(()=>{try{return word(localStorage.getItem('city-name'),16);}catch{return'';}})();const now=()=>Date.now()+skew;
 const say=o=>{if(ws?.readyState==1)ws.send(JSON.stringify(o));};
 const where=()=>{const[u,v]=toU(S.x,S.z);return[u,v];};
 const info=()=>({i:{n:name||'Somebody',c:X.carId(),k:X.colour(),a:X.jet()?1:0,p:X.playing()?[word(W.name,60),X.lat(where()[1]),X.lon(where()[0]),X.cc()]:null}});
 // ---------- the line to the others
 function connect(code){leave(true);room=code;tries=0;dead=0;dial();}
 function dial(){clearTimeout(timer);if(!room)return;const w=ws=new WebSocket(RELAY.replace(/\/$/,'')+'/room/'+room);let up=false;const late=setTimeout(()=>{if(!up)w.close();},9000);
  w.onmessage=e=>{if(w!=ws)return;let d;try{d=JSON.parse(e.data);}catch{return;}
   if(d.hi){up=true;clearTimeout(late);const back=tries>0&&me;tries=0;me=d.hi;skew=d.now-Date.now();for(const id of[...P.keys()])if(!d.all.includes(id))gone(id);say(info());sent='';if(!back)note('Room '+room,d.all.length?d.all.length==1?'One friend is here':d.all.length+' friends are here':'Send the link and wait for the others',5);flag();return;}
   if(d.full){room='';note('That room is full','Eight can play together',5);w.close();return;}
   if(d.bye){gone(d.bye);return;}if(!d.f||!d.m)return;hear(d.f,d.m);};
  w.onclose=()=>{clearTimeout(late);if(w!=ws)return;ws=null;if(!room)return;if(++tries>9){note('The room has gone quiet','Check the connection, then join again from Play',5);leave(true);return;}timer=setTimeout(dial,min(8000,500*2**tries));flag();};}
 function leave(quiet){const was=room;room='';clearTimeout(timer);const w=ws;ws=null;w?.close();for(const id of[...P.keys()])gone(id,true);want=null;racing=null;ask(null);flag();if(was&&!quiet)note('You left the room','',2.5);}
 function gone(id,quiet){const p=P.get(id);if(!p)return;P.delete(id);strip(p);if(p.tag){scene.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose();}if(!quiet&&p.n)note(p.n+' has left','',2.5);flag();}
 const flag=()=>{$('bPlay').classList.toggle('live',!!room&&!!ws);if(play().open)play().list();};
 function hear(id,m){let p=P.get(id);if(!p){if(P.size>=MOST-1)return;p={id,B:[],col:COL[id%COL.length],off:null};P.set(id,p);say(info());sent='';}
  if(m.s){const[t,u,v,y,h,vf,l,k,st]=m.s;if(!ok(t,u,v,y,h,vf,l,k,st)||u<0||u>1||v<0||v>1)return;const o=performance.now()-t;p.off=p.off==null?o:min(p.off+.3,o);const L=p.B.at(-1);if(L&&t<=L.t)return;p.B.push({t,u,v,y:clamp(y,-500,3e4),h,vf:clamp(vf,-400,4200),l:clamp(l,-1.2,1.2),st:clamp(st,-2,2),k:k|0});if(p.B.length>14)p.B.shift();p.seen=performance.now();
   if(want&&want==room&&!X.playing()&&p.i?.p){want=null;goTo(p);}}
  else if(m.i){const i=m.i,n=word(i.n,16)||'Somebody',first=!p.n;p.i={c:word(i.c,20),k:/^#[0-9a-f]{6}$/i.test(i.k)?i.k:'#7d828c',a:i.a?1:0,p:Array.isArray(i.p)&&ok(i.p[1],i.p[2])&&abs(i.p[1])<85&&abs(i.p[2])<=180?[word(i.p[0],60),i.p[1],i.p[2],/^[a-z]{2}$/.test(i.p[3])?i.p[3]:'']:null};if(n!=p.n){p.n=n;tag(p);}if(first){chime();note(n+' is here','',3);}const k=p.i.c+p.i.k+p.i.a;if(p.key!=k){p.key=k;strip(p);}flag();}
  else if(m.r){const c=course(m.r);if(!c||!ok(m.at)||m.at<now()-1000||m.at>now()+6e4||!p.n)return;const[x,z]=toW(...c.at);if(!X.playing()||hypot(x-S.x,z-S.z)>12000)return;ask({who:p.n,c,at:m.at});}
  else if(m.j){const c=play().aces.read(m.j);if(!c||!ok(m.at)||m.at<now()-1000||m.at>now()+6e4||!p.n||!X.playing())return;ask({who:p.n,c,at:m.at,jet:1});}
  else if(m.g){const[c,q]=m.g;if(ok(q))p.g=[word(c,20),q];}
  else if(m.d){const[c,t,help]=m.d;if(!ok(t)||t<0||t>9e3||!p.n)return;p.done=[word(c,20),t];if(racing==p.done[0]||play().J?.course?.id==p.done[0])note(p.n+': '+X.clock(t),help?'with self-drive':'',3.5);board();}}
 const course=c=>c&&Array.isArray(c.gates)&&c.gates.length>1&&c.gates.length<13&&[c.at,...c.gates].every(q=>Array.isArray(q)&&ok(q[0],q[1])&&q[0]>=0&&q[0]<=1&&q[1]>=0&&q[1]<=1)&&ok(c.h,c.w,c.L)?{id:word(c.id,20),name:word(c.name,60),city:word(W.name,60),at:c.at.slice(0,2),h:c.h,w:clamp(c.w,2,60),gates:c.gates.map(q=>q.slice(0,2)),L:c.L}:null;
 // ---------- how the others look
 function strip(p){p.job=(p.job||0)+1;for(const k of['car','air','foot'])if(p[k]){scene.remove(p[k].g);p[k].paint?.dispose();if(k!='car')p[k].g.traverse?.(o=>o.geometry?.dispose());p[k]=null;}p.kind=-1;}
 async function dress(p,k){const kind=['car','air','foot'][k];if(p[kind]||p.busy)return;p.busy=true;const j=p.job;try{if(k==0){const t=await X.twin(p.i.c,p.i.k);if(P.get(p.id)!=p||p.job!=j)return;p.car=t;}else if(k==1){const paint=X.paint().clone();paint.color.set(p.i.k);p.air={g:X.plane(paint,p.i.a),paint};}else p.foot=X.figure(p.col);p[kind].g.rotation.order='YXZ';p[kind].g.visible=false;scene.add(p[kind].g);}catch{p.wait=performance.now()+5000;}finally{p.busy=false;}}
 function tag(p){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='700 38px "Barlow Condensed",sans-serif';const w=min(236,g.measureText(p.n).width+34);g.fillStyle='#1a0620d8';g.beginPath();g.roundRect(128-w/2,6,w,50,25);g.fill();g.fillStyle=p.col;g.textAlign='center';g.textBaseline='middle';g.fillText(p.n,128,33,220);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(!p.tag){p.tag=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false}));p.tag.renderOrder=20;p.tag.center.set(.5,0);p.tag.visible=false;scene.add(p.tag);}p.tag.material.map?.dispose();p.tag.material.map=t;p.tag.material.needsUpdate=true;}
 // where someone is at this moment: a quarter of a second behind, between two messages
 function at(p,t){const B=p.B;if(!B.length)return null;let i=B.length-1;while(i>0&&B[i].t>t)i--;const a=B[i],b=B[i+1];const[ax,az]=toW(a.u,a.v);if(!b||t<=a.t){const d=clamp((t-a.t)/1000,0,.5);return{...a,x:ax-(a.k==2?0:sin(a.h)*a.vf*d),z:az-(a.k==2?0:cos(a.h)*a.vf*d)};}const f=clamp((t-a.t)/(b.t-a.t),0,1),[bx,bz]=toW(b.u,b.v),m=(q,r)=>q+(r-q)*f;if(hypot(bx-ax,bz-az)>(b.k==1?2500:400))return{...b,x:bx,z:bz};return{x:m(ax,bx),z:m(az,bz),y:m(a.y,b.y),h:a.h+wrap(b.h-a.h)*f,vf:m(a.vf,b.vf),l:m(a.l,b.l),st:m(a.st,b.st),k:b.k};}
 function update(dt,cam,on){if(askT&&(askT-=dt)<=0)ask(null);if(!room)return;const T=performance.now();
  if((sendT-=dt)<0&&X.playing()&&ws?.readyState==1){const k=S.plane?1:S.foot?2:0,mv=abs(S.vf||0)>.05||k==1,[u,v]=where(),s=[u.toFixed(10),v.toFixed(10),(S.y+(W.e0||0)).toFixed(1),wrap(S.h).toFixed(2),(S.vf||0).toFixed(1),(k==1?X.bank():X.lean()).toFixed(2),k,(S.steer||0).toFixed(1)].join();sendT=mv?.125:1;if(s!=sent||(dead-=1)<0){sent=s;dead=3;say({s:[round(T),...s.split(',').map(Number)]});}
   if(racing){const J=play().J;if((J?.kind=='race'||J?.kind=='jet')&&J.phase=='race')say({g:[racing,round(play().progress())]});}}
  if((infoT-=dt)<0){infoT=4;const i=JSON.stringify(info());if(i!=info.last){info.last=i;say(JSON.parse(i));}}
  for(const p of P.values()){const q=p.off==null||!p.i?null:at(p,T-p.off-LAG),far=q?hypot(q.x-S.x,q.z-S.z):1e9;p.q=q;p.far=far;const show_=on&&q&&far<2600&&T-p.seen<15000;
   if(show_&&!(p.wait>T))dress(p,q.k);for(const[i,k]of['car','air','foot'].entries())if(p[k])p[k].g.visible=show_&&q.k==i;if(p.tag){p.tag.visible=on&&!!q&&far<(q.k==1&&S.plane?4e4:6000)&&T-p.seen<15000;}if(!q)continue;
   let y=q.y-(W.e0||0);const solid=tileAt(q.x,q.z)?.HG;if(q.k!=1&&solid){const g=groundY(q.x,q.z,y+.6);if(abs(g-y)<3)y=g;}q.gy=y;const m=p[['car','air','foot'][q.k]];
   if(show_&&m){m.g.position.set(q.x,y,q.z);
    if(q.k==0){p.spin=(p.spin||0)+q.vf*dt/m.C.r;const a=solid?groundY(q.x-sin(q.h)*1.3,q.z-cos(q.h)*1.3,y+.4):y,b=solid?groundY(q.x+sin(q.h)*1.3,q.z+cos(q.h)*1.3,y+.4):y;p.tl=(p.tl||0)+((abs(a-b)<1.4?atan2(a-b,2.6):0)-(p.tl||0))*(1-exp(-10*dt));m.g.rotation.set(p.tl,q.h,m.bike?q.l:0);if(m.bike)m.bike.pose(q.st*.3,p.spin,true);else for(const[i,w]of m.W.entries()){w.rotation.set(-p.spin,0,0);if(i<2)w.rotation.set(-p.spin,q.st*.42,0,'YXZ');}}
    else if(q.k==1){m.g.rotation.set(0,q.h,q.l);const u=m.g.userData;if(u.prop)u.prop.rotation.z+=dt*34;u.pose?.(dt,q.vf>400?1:q.vf>120?.42:.2,q.vf<110);}
    else{m.g.rotation.set(0,q.h,0);p.ph=(p.ph||0)+dt*q.vf*3.9/(1+q.vf*.17);m.pose(p.ph,clamp((q.vf-2.6)/3.4,0,1),min(1,q.vf/1.3));}}
   if(p.tag?.visible){const D=cam.position.distanceTo(p.tag.position.set(q.x,y+(q.k==1?4.6:q.k==2?2:2.05),q.z)),s=clamp(D*(cam.aspect<1?.11:.075),.9,260);p.tag.scale.set(s,s/4,1);}}}
 // friends are solid, a little
 function bump(hit){if(!room||S.foot||S.plane||S.fly||S.deep||play().hold)return;for(const p of P.values()){const q=p.q;if(!q||q.k!=0||!p.car||p.far>5||abs(q.gy-S.y)>1.5)continue;const slim=p.car.C.bike,R=(S.slim?.5:.98)+(slim?.5:.98);for(const a of S.slim?[0]:[-1.2,1.2])for(const b of slim?[0]:[-1.2,1.2]){const ex=S.x-sin(S.h)*a-(q.x-sin(q.h)*b),ez=S.z-cos(S.h)*a-(q.z-cos(q.h)*b),d=hypot(ex,ez);if(d<R&&d>.05)hit(ex/d,ez/d,min(.12,(R-d)*.4),0);}}}
 function mark(g,z){for(const p of P.values()){if(!p.q)continue;const dx=p.q.x-S.x,dz=p.q.z-S.z,d=hypot(dx,dz),k=min(1,150/z/(d||1));g.fillStyle=p.col;g.strokeStyle='#1a0620';g.lineWidth=3/z;g.beginPath();g.arc(dx*k,dz*k,(k<1?7:10)/z,0,7);g.fill();g.stroke();}}
 // ---------- races together
 function ask(a){asked=a;show('dare',!!a);askT=a?max(3,(a.at-now())/1000-2.5):0;if(a){$('dareT').textContent=a.who+' wants to race';$('dareS').textContent=`${a.c.name}, ${(a.c.L/1000).toFixed(a.c.L>1e5?0:1)} km${a.jet?', by jet':''}`;chime();}}
 $('dareGo').onclick=()=>{const a=asked;ask(null);if(!a)return;racing=a.c.id;for(const p of P.values())p.g=p.done=null;a.jet?play().jet(a.c,a.at):play().race(a.c,a.at);};$('dareNo').onclick=()=>ask(null);
 const place=()=>{const J=play().J;if(!racing||J?.course?.id!=racing)return'';const mine=play().progress();let n=0,b=0;for(const p of P.values()){if(p.done?.[0]==racing){n++;b++;}else if(p.g?.[0]==racing){n++;if(p.g[1]>mine)b++;}}return n?`${['1st','2nd','3rd'][b]||b+1+'th'} of ${n+1}, `:'';};
 let last=null;function board(){const B=$('wonF');B.textContent='';if(!last)return;const L=[[name||'You',last[1]],...[...P.values()].filter(p=>p.done?.[0]==last[0]).map(p=>[p.n,p.done[1]])].sort((a,b)=>a[1]-b[1]);if(L.length<2&&!P.size)return;L.forEach(([n,t],i)=>{const r=el('div');r.append(el('span',i+1+'. '+n),el('b',X.clock(t)));B.append(r);});}
 // ---------- getting together
 const link=()=>location.origin+location.pathname+'?room='+room+(local?'&relay='+encodeURIComponent(RELAY):'');
 async function share(){const t={title:'Any City Madness',text:'Drive with me. Room '+room,url:link()};try{if(X.touch&&navigator.share){await navigator.share(t);return;}}catch(e){if(e?.name=='AbortError')return;}try{await navigator.clipboard.writeText(link());note('Link copied','Send it to your friends',3);}catch{note('Room '+room,'They join with this code from Play',6);}}
 // beside a friend: near ones by road, far ones by starting over in their city
 function goTo(p){const q=p.q||p.B.at(-1);let la=p.i?.p?.[1],lo=p.i?.p?.[2];const B=p.B.at(-1);if(B){la=X.lat(B.v);lo=X.lon(B.u);}if(la==null)return;const far=X.playing()?p.far:1e9;if(far<4000&&!S.plane){X.pickCar();nav.go({name:p.n,x:q.x,z:q.z}).then(k=>{if(k)nav.setAuto(false);});return;}if(p.i?.p)X.go(p.i.p[0]||p.n,la,lo,p.i.p[3]);}
 function form(B){const f=el('form',null,'pals'),a=el('input'),make=el('button','Make a room'),c=el('input'),j=el('button','Join');a.placeholder='Your name';a.maxLength=16;a.value=name;a.setAttribute('aria-label','Your name');a.autocomplete='off';c.placeholder='Code';c.maxLength=5;c.setAttribute('aria-label','Room code');c.autocomplete='off';c.autocapitalize='characters';c.spellcheck=false;make.type='button';
  const mine=()=>{name=word(a.value,16);try{localStorage.setItem('city-name',name);}catch{}};a.onchange=mine;make.onclick=()=>{mine();let s='';const r=crypto.getRandomValues(new Uint32Array(5));for(const q of r)s+=ABC[q%ABC.length];connect(s);};f.onsubmit=e=>{e.preventDefault();mine();const k=codeOf(c.value);if(!k){note('That is not a room code','Five letters, such as '+'KRTMB',3.5);return;}play().panel(false);connect(k);};for(const q of[a,c])q.addEventListener('keydown',e=>e.stopPropagation());j.type='submit';f.append(a,make,c,j);B.append(f);}
 function list(B,row){if(!RELAY)return;B.append(el('h3',room?'Room '+room:'With friends'));if(!room){form(B);B.append(el('p','The others see your name, your car and where it is in the game.'));return;}
  row('Send the link','Whoever opens it lands beside you',share,ws?.readyState==1?'':'Connecting');for(const p of P.values())if(p.n){const f=p.far;row(p.n,f<950?round(f/10)*10+' m away':f<15000?(f/1000).toFixed(1)+' km away':p.i?.p?'In '+p.i.p[0]:'Choosing a place',()=>goTo(p));}row('Leave the room','',()=>leave());}
 // someone opened a link to a room
 function arrive(){if(!RELAY)return;const k=codeOf(new URLSearchParams(location.search).get('room'));if(!k)return;const b=$('joinB');b.hidden=false;b.textContent='Join room '+k;b.onclick=()=>{connect(k);want=k;b.textContent='Looking for your friends';setTimeout(()=>{if(want){want=null;b.textContent='Join room '+k;$('msg').textContent=P.size?'Your friend has not started yet. Pick a place, and they can come to you.':'Nobody is there yet. Pick a place, and they can come to you.';}},7000);};}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room&&(!ws||ws.readyState>1)){tries=0;dial();}});
 return{update,bump,mark,list,arrive,place,connect,leave,get room(){return room;},get P(){return P;},get on(){return!!RELAY;},now,get me(){return me;},
  race(c,at){if(at){return;}racing=null;},
  // a race by jet, wherever the friends are: with a journey to the start it begins later
  fly(c){if(racing!=c.id)racing=null;},challenge(c,away){if(!room||!P.size||ws?.readyState!=1)return 0;racing=c.id;let far=away;for(const p of P.values()){p.g=p.done=null;if(!(p.far<9000))far=true;}const at=now()+(far?45000:18000);say({j:play().aces.wire(c),at});return at;},
  // a race that I begin is offered to everybody near enough
  invite(c){if(!room||!P.size||ws?.readyState!=1)return 0;racing=c.id;for(const p of P.values())p.g=p.done=null;const at=now()+14000,{id,name:n,at:a,h,w,gates,L}=c;say({r:{id,name:n,at:a,h,w,gates,L},at});return at;},
  finished(c,t,h){last=[c.id,t];if(racing==c.id)say({d:[c.id,round(t*10)/10,h?1:0]});},board,quit(){last=null;racing=null;}};}
