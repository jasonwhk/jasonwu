// Doors to the other games (v62): finds out when the player stands at one of the PLACES, shows what can be played there,
// plays it over the sleeping city and puts the player back on the same spot. What the places are is in places.js.
import * as THREE from 'three';
import {PLACES} from './places.js?v=62';
import {stage} from './stage.js?v=62';
const $=id=>document.getElementById(id),{hypot,round,cos,sin,PI}=Math,KEY='city-back';
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;};
const keep=v=>{try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY);}catch{}};
// where a player who left for a game comes back to, if this page had to go in the meantime
export function wasAt(){let b=null;try{b=JSON.parse(sessionStorage.getItem(KEY));}catch{}keep();return b&&isFinite(b.la)&&isFinite(b.lo)&&isFinite(b.h)&&Date.now()-b.t<216e5?b:null;}

export function createDoors(X){const{S,LM,MARKS,scene,show,note,touch}=X;let near=null,going=null,wait=0,leave=null,open=null,T=0;const marks=new Map(PLACES.map(p=>[p,MARKS.find(m=>m.n==(p.also||p).n)]));
 // a pillar of light and a ring on the ground where one goes in
 const U={c:{value:new THREE.Color('#ff3d81')},t:{value:0},k:{value:1}},glow=new THREE.Group(),vs='varying float h;varying vec2 q;void main(){h=position.y/9.;q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',mat=f=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:vs,fragmentShader:'varying float h;varying vec2 q;uniform vec3 c;uniform float t,k;void main(){'+f+'}'});
 const pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,9,24,1,true).translate(0,4.5,0),mat('float u=clamp(1.-h,0.,1.);gl_FragColor=vec4(c*1.3,k*u*u*(.5+.12*sin(h*26.-t*3.)));')),ring=new THREE.Mesh(new THREE.RingGeometry(.9,1.9,40).rotateX(-PI/2).translate(0,.12,0),mat('float r=length(q);gl_FragColor=vec4(c*1.5,.75*smoothstep(.9,1.4,r)*smoothstep(1.9,1.6,r));'));glow.add(pillar,ring);glow.visible=false;scene.add(glow);
 const spot=p=>{const q=LM.get(marks.get(p));if(!q?.fix)return null;const r=marks.get(p).r,[x,z]=p.door,c=cos(r),s=sin(r);return{x:q.m.position.x+x*c-z*s,z:q.m.position.z+x*s+z*c};};
 const place=p=>{const[x,z]=X.toW(X.mx(p.at[1]),X.my(p.at[0]));return{x,z,d:hypot(x-S.x,z-S.z)};};
 const free=()=>X.playing()&&!S.plane&&!S.deep&&!S.chute&&!X.auto()&&!X.busy()&&!X.up()&&hypot(S.vx,S.vz)<7;
 function update(dt){U.t.value=T+=dt;if((wait-=dt)>0)return;wait=.2;let b=null,best=null;for(const p of PLACES){const s=spot(p);if(!s)continue;const d=hypot(s.x-S.x,s.z-S.z);if(!b||d<b.d)b={p,...s,d};}
  if(going&&!X.bound()){if(b?.p==going&&b.d<400&&b.d>b.p.reach)note(going.n,'The pink light shows the way in',6);going=null;}
  glow.visible=!!b&&b.d<700&&!S.deep;if(glow.visible)glow.position.set(b.x,X.groundY(b.x,b.z,S.y+(Math.abs(X.H(b.x,b.z)-S.y)<9?1:99)),b.z);
  U.k.value=b?Math.min(1,Math.max(.15,(b.d-3)/22)):1;
  if(b&&b.d<b.p.reach&&Math.abs(X.H(b.x,b.z)-S.y)<5&&free())best=b.p;if(best!=near){near=best;if(near)$('enter').textContent=near.go+(touch?'':'  (E)');show('enter',!!near);}}
 const hush=()=>{near=null;show('enter',false);};
 // ---------- what can be played here
 function enter(){if(!near||leave||!free())return;const p=near;hush();if(p.games.length==1)return play(p,0);open=p;X.closeOthers();X.pause(true);$('insideN').textContent=p.n;$('insideS').textContent=p.games.length>2?'Pick a machine':'Pick one';
  $('insideL').replaceChildren(...p.games.map((g,i)=>{const b=el('button'),im=el('img');b.type='button';im.src=g.i||'/games/app/icons/'+g.u.split('/')[2]+'.webp';im.alt='';b.append(im,el('b',g.t),el('span',g.s));b.onclick=()=>play(p,i);return b;}));show('inside',true);$('insideL').firstChild.focus({preventScroll:true});}
 function shut(){if(!open)return;open=null;show('inside',false);X.pause(false);wait=0;}
 // ---------- playing, and coming back
 function here(p,i){const c=S.foot&&S.own&&hypot(S.own.x-S.x,S.own.z-S.z)<80?S.own:S,[la,lo]=X.geo(c.x,c.z);return{id:p.id,g:i,la,lo,h:c.h,n:X.name(),cc:X.cc(),t:Date.now()};}
 function play(p,i){if(leave)return;const g=p.games[i];if(open){open=null;show('inside',false);}keep(here(p,i));X.pause(true);X.quiet(true);
  if(touch&&g.big){location.href='inside.html?p='+p.id+'&g='+i;return;}
  const box=el('div');box.id='stage';document.body.append(box);const end=stage(box,g,p.back,()=>leave?.());document.activeElement?.blur?.();
  try{history.pushState({door:1},'');}catch{}
  leave=()=>{leave=null;end();box.remove();keep();if(history.state?.door)history.back();X.quiet(false);X.pause(false);hush();wait=1;note('Back at '+p.back,g.t+' is right here whenever you like',3);};}
 addEventListener('popstate',()=>leave?.());
 // a page that the phone kept whole while the game ran needs no second start
 addEventListener('pageshow',e=>{if(e.persisted&&!leave){keep();X.quiet(false);X.pause(false);hush();wait=1;}});
 $('enter').onclick=e=>{e.currentTarget.blur();enter();};$('insideX').onclick=shut;$('inside').onclick=e=>{if(e.target==$('inside'))shut();};
 addEventListener('keydown',e=>{if(leave)return;if(open){if(e.key=='Escape'){e.stopImmediatePropagation();shut();}else if(!/^(Tab|Enter| )$/.test(e.key))e.stopImmediatePropagation();return;}if(e.code=='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&near&&!/INPUT/.test(document.activeElement?.tagName)){e.preventDefault();enter();}},true);
 // ---------- finding them
 const far=d=>d<950?round(d/10)*10+' m':d<2e4?(d/1000).toFixed(1)+' km':round(d/1000)+' km';
 const go=p=>{const q=place(p);going=null;q.d<9000?X.drive({name:p.n,x:q.x,z:q.z}).then(ok=>{if(ok)going=p;}):X.fly(p);};
 return{update,enter,go,fly:X.fly,PLACES,marks,get near(){return near;},get on(){return!!leave;},get open(){return open;},back:()=>leave?.(),
  list(row,head){head('Where other games begin');for(const p of PLACES){const d=place(p).d;row(p.n,p.s,()=>go(p),far(d));}},
  mark(g,z){for(const p of PLACES){const s=spot(p);if(!s)continue;let x=s.x-S.x,y=s.z-S.z;const d=hypot(x,y),m=168/z;if(d>1200)continue;if(d>m){x*=m/d;y*=m/d;}g.fillStyle='#ff3d81';g.strokeStyle='#fff6ee';g.lineWidth=3/z;g.beginPath();g.arc(x,y,9/z,0,7);g.fill();g.stroke();}}};}
