// Address search, routing over the street network and turn-by-turn guidance.
import * as THREE from 'three';
const $=id=>document.getElementById(id), {hypot,atan2,min,max,abs,floor,round,PI}=Math;
const wrap=a=>atan2(Math.sin(a),Math.cos(a));
export const norm=s=>s.toLowerCase().replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/str\b\.?/g,'strasse').replace(/[^a-z0-9]+/g,' ').trim();
const key=(x,z)=>floor(x/60)*8192+floor(z/60);

// metres a second on a stretch: the posted limit, and less on narrow country lanes
export const pace=e=>{const v=e.lim,w=e.r.w;return v<0?(e.r.m?28:14):min(v?max(v,9)/3.6:36,e.r.m||w>9?36:w>7.2?25:19);};
export function createNav({D,LM,S,scene,groundY,H,roadY,note,chime,onOpen,onPick,onAuto,TR,cars,signals,onPlace,wallDist}){
 // ---------- street graph
 const N=[],id=new Map(),E=[],cell=new Map();
 const node=p=>{const k=p[0]+','+p[1];if(!id.has(k)){id.set(k,N.length);N.push({x:p[0],z:p[1],y:p[2]??H(p[0],p[1]),out:[],inn:[],deg:new Set()});}return id.get(k);};
 for(const r of D.g)for(let i=0;i<r.p.length-1;i++){const a=node(r.p[i]),b=node(r.p[i+1]);if(a==b)continue;const l=hypot(N[a].x-N[b].x,N[a].z-N[b].z),v0=r.v??-1;
  for(const[p,q]of r.o?[[a,b]]:[[a,b],[b,a]]){const lm=p==a?v0:r.vb??v0,e={a:p,b:q,l,lim:lm,t:l/(pace({lim:lm,r})*.88),r,i:E.length,st:signals.byEdge.get(N[p].x+','+N[p].z+'>'+N[q].x+','+N[q].z)};if(e.st)e.t+=5;E.push(e);N[p].out.push(e);N[q].inn.push(e);}
  N[a].deg.add(b);N[b].deg.add(a);}
 // keep to the part of the network where every place can be reached and left again
 const hub=N.findIndex(n=>n.out.some(e=>e.r.b)),flood=(dir)=>{const seen=new Uint8Array(N.length),q=[hub];seen[hub]=1;while(q.length)for(const e of N[q.pop()][dir]){const t=dir=='out'?e.b:e.a;if(!seen[t]){seen[t]=1;q.push(t);}}return seen;};
 const F=flood('out'),B=flood('inn'),ok=i=>F[i]&&B[i];
 const cellA=new Map();for(const e of E){const good=ok(e.a)&&ok(e.b),A=N[e.a],C=N[e.b],n=max(1,Math.ceil(e.l/40)),seen=new Set();for(let i=0;i<=n;i++){const k=key(A.x+(C.x-A.x)*i/n,A.z+(C.z-A.z)*i/n);if(!seen.has(k)){seen.add(k);for(const M of good?[cell,cellA]:[cellA])(M.get(k)??M.set(k,[]).get(k)).push(e);}}}
 const proj=(e,x,z)=>{const A=N[e.a],C=N[e.b],t=min(1,max(0,((x-A.x)*(C.x-A.x)+(z-A.z)*(C.z-A.z))/(e.l*e.l||1)));return{t,x:A.x+(C.x-A.x)*t,z:A.z+(C.z-A.z)*t,d:hypot(x-A.x-(C.x-A.x)*t,z-A.z-(C.z-A.z)*t)};};
 function snap(x,z,score){for(let R=1;R<14;R++){let best=null,bs=1e9;for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const e of cell.get(key(x+i*60,z+j*60))||[]){const p=proj(e,x,z),s=p.d+score(e,p);if(s<bs){bs=s;best={e,...p};}}if(best&&best.d<R*60)return best;}return null;}

 // ---------- A*
 function route(from,h,y,to){
  const s=snap(from.x,from.z,(e,p)=>{const ey=roadY(e.r,N[e.a].y,N[e.b].y,p.t,p.x,p.z),d=wrap(atan2(N[e.a].x-N[e.b].x,N[e.a].z-N[e.b].z)-h);return abs(ey-y)*15+(abs(d)>PI/2?14:0);});
  const g=snap(to.x,to.z,e=>(to.street&&norm(e.r.n||'')==to.street?-60:0)+(e.r.m||e.r.u?200:0)+(e.r.l?80:0)); if(!s||!g)return null;
  const goal=[g.e,...N[g.e.b].out.filter(e=>e.b==g.e.a&&e.r==g.e.r)].map(e=>({e,t:e==g.e?g.t:1-g.t})),start=[s.e,...N[s.e.b].out.filter(e=>e.b==s.e.a&&e.r==s.e.r)].map(e=>({e,t:e==s.e?s.t:1-s.t,pen:e==s.e?0:9}));
  let bestC=1e18,bestEnd=null;for(const a of start)for(const b of goal)if(a.e==b.e&&b.t>=a.t){const c=(b.t-a.t)*a.e.t+a.pen;if(c<bestC){bestC=c;bestEnd={direct:a.e};}}
  const cost=new Float64Array(N.length).fill(1e18),via=new Array(N.length),first=new Map(),H=[];
  const hq=i=>hypot(N[i].x-g.x,N[i].z-g.z)/32,push=(f,i)=>{let c=H.length;H.push([f,i]);while(c){const p=(c-1)>>1;if(H[p][0]<=H[c][0])break;[H[p],H[c]]=[H[c],H[p]];c=p;}},pop=()=>{const r=H[0],e=H.pop();if(H.length){H[0]=e;let c=0;for(;;){let m=c;for(const k of[2*c+1,2*c+2])if(k<H.length&&H[k][0]<H[m][0])m=k;if(m==c)break;[H[m],H[c]]=[H[c],H[m]];c=m;}}return r;};
  for(const a of start){const c=(1-a.t)*a.e.t+a.pen;if(c<cost[a.e.b]){cost[a.e.b]=c;via[a.e.b]=a.e;first.set(a.e.b,a.e);push(c+hq(a.e.b),a.e.b);}}
  while(H.length){const[f,i]=pop();if(f>=bestC)break;const c=cost[i];if(f>c+hq(i)+1e-6)continue;for(const b of goal)if(b.e.a==i&&c+b.t*b.e.t<bestC){bestC=c+b.t*b.e.t;bestEnd={node:i,e:b.e};}
   const inE=via[i];for(const e of N[i].out){if(!ok(e.b))continue;let t=e.t;if(inE){if(e.b==inE.a)t+=25;else{const A=N[inE.a],M=N[i],C=N[e.b];const q=abs(wrap(atan2(C.x-M.x,C.z-M.z)-atan2(M.x-A.x,M.z-A.z)));if(q>.7)t+=2.5;}}if(c+t<cost[e.b]){cost[e.b]=c+t;via[e.b]=e;first.delete(e.b);push(c+t+hq(e.b),e.b);}}}
  if(!bestEnd)return null;
  let L=[];if(bestEnd.direct)L=[bestEnd.direct];else{L=[bestEnd.e];let i=bestEnd.node,n=0;while(n++<N.length){const e=via[i];L.push(e);if(first.get(i)==e)break;i=e.a;}L.reverse();}
  const P=[{x:s.x,z:s.z,y,e:L[0]}];L.slice(0,-1).forEach((e,k)=>P.push({x:N[e.b].x,z:N[e.b].z,y:N[e.b].y,e:L[k+1],n:e.b,inn:e}));P.push({x:g.x,z:g.z,y:roadY(g.e.r,N[g.e.a].y,N[g.e.b].y,g.t,g.x,g.z),e:L.at(-1),end:1});
  let d=0,t=0;P.forEach((p,i)=>{if(i){const l=hypot(p.x-P[i-1].x,p.z-P[i-1].z);d+=l;t+=l*P[i-1].e.t/P[i-1].e.l;}p.d=d;p.s=t;});
  return{P,L:d,T:t,M:maneuvers(P)};}

 const at=(P,d)=>{let i=1;while(i<P.length-1&&P[i].d<d)i++;const a=P[i-1],b=P[i],q=min(1,max(0,(d-a.d)/(b.d-a.d||1)));const X=a.x+(b.x-a.x)*q,Z=a.z+(b.z-a.z)*q;return{x:X,z:Z,y:roadY(a.e.r,a.y,b.y,q,X,Z),e:a.e,dx:(b.x-a.x)/(b.d-a.d||1),dz:(b.z-a.z)/(b.d-a.d||1)};};
 function maneuvers(P){const M=[];for(let i=1;i<P.length-1;i++){const p=P[i],o=p.inn.r,n=p.e.r,nd=N[p.n];
   if(n.r){if(!o.r){let k=i,x=0;while(k<P.length-1&&P[k].e.r.r){k++;if(k<P.length-1&&N[P[k].n].out.some(e=>!e.r.r))x++;}const nm=k<P.length-1?P[k].e.r.n:'';M.push({d:p.d,k:'round',x:max(1,x),n:nm});i=k-1;}continue;}
   if(o.r||nd.deg.size<3)continue;const a=at(P,p.d-14),b=at(P,p.d+14),q=wrap(atan2(b.x-p.x,b.z-p.z)-atan2(p.x-a.x,p.z-a.z)),g=abs(q),side=q>0?'left':'right'; // x east, z south: positive turn is to the left
   if(o.m&&n.l){M.push({d:p.d,k:g<.12?'right':side,exit:1,n:nextName(P,i)});continue;}
   if(g>2.7)M.push({d:p.d,k:'uturn',n:n.n});else if(g>.55)M.push({d:p.d,k:side,g,n:n.n||nextName(P,i)});
   else if(g>.3&&(n.n||'')!=(o.n||'')&&!n.m)M.push({d:p.d,k:side,soft:1,n:n.n});}
  // two turns within a few metres at a split carriageway are one turn for the driver
  const R=[];for(const m of M){const l=R.at(-1);if(l&&m.d-l.d<16&&l.k==m.k&&!l.x){l.n=m.n||l.n;continue;}R.push(m);}R.push({d:P.at(-1).d,k:'arrive'});return R;}
 const nextName=(P,i)=>{for(let k=i;k<P.length&&P[k].d<P[i].d+600;k++)if(P[k].e.r.n&&!P[k].e.r.l)return P[k].e.r.n;return'';};

 // ---------- things in the world: a guide line on the road and a beam at the destination
 const CY=0x46e6ff,MAXP=60,gp=new Float32Array(MAXP*6),gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));const gi=[];for(let i=0;i<MAXP-1;i++)gi.push(2*i,2*i+2,2*i+1,2*i+1,2*i+2,2*i+3);gg.setIndex(gi);
 const line=new THREE.Mesh(gg,new THREE.MeshBasicMaterial({color:new THREE.Color(CY).multiplyScalar(1.5),transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12,fog:false}));line.frustumCulled=false;line.visible=false;line.renderOrder=2;scene.add(line);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,70,20,1,true).translate(0,35,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(CY)}},vertexShader:'varying float h;void main(){h=position.y/70.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*1.4,pow(1.-h,2.)*.6);}'}));beam.visible=false;scene.add(beam);
 function paint(R,d){let n=0;for(let u=d+3;n<MAXP&&u<=min(R.L,d+175);u+=3,n++){const p=at(R.P,u),r=p.e.r,o=r.o?0:min(r.w/4,2.4),y=p.y+.16,w=.24;for(const[k,q]of[[0,o-w],[1,o+w]]){gp[(n*2+k)*3]=p.x-p.dz*q;gp[(n*2+k)*3+1]=y;gp[(n*2+k)*3+2]=p.z+p.dx*q;}}gg.setDrawRange(0,max(0,(n-1)*6));gg.attributes.position.needsUpdate=true;line.visible=n>1;}

 // ---------- guidance
 let R=null,dest=null,prog=0,best=0,idx=1,off=0,shown='',paintD=-99,again=0;
 const fmt=m=>m>=1000?(m/1000).toFixed(1)+' km':(m>300?round(m/50)*50:max(10,round(m/10)*10))+' m';
 const ARROW={left:'M34 52V30H16M25 19 14 30l11 11',right:'M26 52V30h18M35 19l11 11-11 11',straight:'M30 52V12M18 24 30 11l12 13',uturn:'M40 52V26a10 10 0 0 0-20 0v16M11 33l9 10 9-10',round:'M30 54V42M30 42a12 12 0 1 1 11-8M46 24l-4 11-11-3',arrive:'M30 53S14 37 14 25a16 16 0 0 1 32 0c0 12-16 28-16 28ZM30 25h.01'};
 function say(m){if(m.k=='arrive')return dest.name;if(m.k=='round')return`Roundabout, exit ${m.x}${m.n?': '+m.n:''}`;if(m.k=='uturn')return'Turn round';const s=m.exit?`Take the slip road${m.n?' to '+m.n:''}`:`${m.soft?'Keep':m.g>2?'Sharp':'Turn'} ${m.k}${m.n?(m.soft?' for ':' onto ')+m.n:''}`;return s;}
 function go(to,quiet){const r=route(S,S.h,S.y,to);if(!r){note('No route found','That address can’t be reached by road from here');return false;}R=r;dest=to;prog=best=0;idx=1;off=0;shown='';paintD=-99;again=0;beam.position.set(to.x,H(to.x,to.z)-1,to.z);beam.visible=true;$('nav').classList.remove('off');$('auto').classList.remove('off');document.body.classList.add('navon');if(!quiet)note(to.name,`${fmt(R.L)}, about ${max(1,round(R.T/60))} min`,3);return true;}
 function stop(){R=dest=null;line.visible=beam.visible=false;$('nav').classList.add('off');$('auto').classList.add('off');document.body.classList.remove('navon');}
 function update(dt){if(!R)return;const P=R.P;let bd=1e9,bi=idx,bp=prog;for(let i=max(1,idx-6);i<P.length&&(i<idx+30||P[i-1].d<prog+120);i++){const a=P[i-1],b=P[i],l=b.d-a.d||1e-6,t=min(1,max(0,((S.x-a.x)*(b.x-a.x)+(S.z-a.z)*(b.z-a.z))/(l*l))),d=hypot(S.x-a.x-(b.x-a.x)*t,S.z-a.z-(b.z-a.z)*t)+abs(i-idx)*.02;if(d<bd){bd=d;bi=i;bp=a.d+l*t;}}
  idx=bi;prog=bp;best=max(best,prog);const left=R.L-prog;
  if(left<20&&bd<30||hypot(S.x-dest.x,S.z-dest.z)<16){const n=dest.name,w=hypot(S.x-dest.x,S.z-dest.z);stop();note(n,w>60?`Closest road reached, ${fmt(w)} to go off the road`:'You have arrived',5);chime();return;}
  off=(bd>32||prog<best-55)?off+dt:0;again-=dt;if(off>1.3&&again<=0){const d=dest;if(go(d,true)){again=3;}else stop();return;}
  if(abs(prog-paintD)>1.5){paintD=prog;paint(R,prog);}
  const m=R.M.find(m=>m.d>prog+1)||R.M.at(-1),dist=m.d-prog,s=[m.k,fmt(dist),say(m),fmt(left),max(1,round((R.T-(P[idx-1].s+(P[idx].s-P[idx-1].s)*((prog-P[idx-1].d)/(P[idx].d-P[idx-1].d||1))))/60))],k=s.join('|');
  if(k!=shown){shown=k;const far=dist>900&&m.k!='arrive';$('navA').setAttribute('d',ARROW[far?'straight':m.k]);$('navD').textContent=s[1];$('navT').textContent=far?'Continue'+(P[idx-1].e.r.n?' on '+P[idx-1].e.r.n:' straight on'):s[2];$('navR').textContent=`${s[3]} to go, ${s[4]} min`;}}
 function draw(g,k,z){if(!R)return;g.strokeStyle='#0c2b3a';g.lineCap=g.lineJoin='round';for(const[c,w]of[['#0b3346',7],['#46e6ff',4.2]]){g.strokeStyle=c;g.lineWidth=w/z*1.5;g.beginPath();const p=at(R.P,prog);g.moveTo((p.x-S.x)*k,(p.z-S.z)*k);for(let i=idx;i<R.P.length&&R.P[i].d<prog+1500;i++)g.lineTo((R.P[i].x-S.x)*k,(R.P[i].z-S.z)*k);g.stroke();}}

 // the stretch of road under the car, seen in its direction of travel
 function here(){let b=null,bs=1e9;const fx=-Math.sin(S.h),fz=-Math.cos(S.h),i0=floor(S.x/60),j0=floor(S.z/60),seen=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const e of cellA.get((i0+i)*8192+j0+j)||[]){if(seen.has(e))continue;seen.add(e);const p=proj(e,S.x,S.z);if(p.d>e.r.w/2+2.5)continue;const A=N[e.a],B=N[e.b],dy=abs(roadY(e.r,A.y,B.y,p.t,p.x,p.z)-S.y);if(dy>4)continue;const s=p.d+dy*3+(1-((B.x-A.x)*fx+(B.z-A.z)*fz)/e.l)*6;if(s<bs){bs=s;b=e;}}return b;}

 // ---------- self-driving
 const K={up:0,down:0,left:0,right:0,hand:0},clamp=(v,a,b)=>min(b,max(a,v));let auto=false,park=0,slow=0,back=0,tries=0,wait=0,pass=0,lat=0,tryT=0,bside=1,pdir=-1,wl=0,jamR=null,jamP=0,jamT=0,jamN=0;
 const lane=r=>r.o?(r.w>8?r.w/4:0):min(r.w/4-(r.w<7.4?.28:.1),2.4);
 function setAuto(on,msg){if(on&&!R)return;if(auto!=on&&msg)note(on?'Self-driving':'You’re driving',msg,2.6);auto=on;park=0;slow=back=tries=wait=pass=0;for(const k in K)K[k]=0;$('auto').textContent=on?'Take over':'Self-drive';$('auto').classList.toggle('on',on);onAuto(on);}
 function pilot(dt){ // returns the controls for this frame
  K.up=K.down=K.left=K.right=K.hand=0;const v=S.vf||0;
  if(!R){park+=dt;if(v>.6)K.down=1;else if(v<-.6)K.up=1;if(abs(v)<=.6||park>6){S.vx=S.vz=0;setAuto(false);}return K;}
  const P=R.P,left=R.L-prog,sp=abs(v);
  // no progress for a long time: a jam that will not clear by itself
  if(jamR!==R){jamR=R;jamP=prog;jamT=0;}if(prog>jamP+5){jamP=prog;jamT=0;jamN=0;}else jamT+=dt;
  if(jamT>18){jamT=6;jamN++;for(const c of cars)if(hypot(c.x-S.x,c.z-S.z)<16)c.r=null;if(jamN>1){jamN=0;const p=at(P,min(R.L-1,prog+7)),o=lane(p.e.r);onPlace(p.x-p.dz*o,p.z+p.dx*o,p.y,atan2(-p.dx,-p.dz));return K;}}
  // speed: the limit here, what the bends ahead allow, and stopping at the end
  let tv=pace(at(P,prog).e);const hd=u=>{const p=at(P,u);return atan2(p.dx,p.dz);};
  for(let u=0;u<min(left,18+sp*sp/7);u+=4){const q=at(P,prog+u),b=abs(wrap(hd(min(R.L-.1,prog+u+7))-hd(max(.1,prog+u-5)))),vc=b>.12?max(b>1.5?3.2:4.6,Math.sqrt(4*12/b)):99;tv=min(tv,Math.sqrt(vc*vc+11*max(0,u-3)),Math.sqrt(pace(q.e)**2+7*u));}
  tv=min(tv,Math.sqrt(9*max(0,left-12))+3.5);
  // signals on the way
  let red=false;for(let i=idx;i<P.length&&P[i-1].d<prog+70;i++){const e=P[i-1].e;if(!e.st)continue;const sd=(i==P.length-1?P[i-1].d:P[i].d-e.l)+e.st.pos,dd=sd-prog-2.9;if(sd<prog+1||i==1&&P.length>2&&false)continue;const m=signals.limit(e.st,dd,sp);if(m<tv){tv=m;if(m<3)red=true;}if(m<99)break;}
  if(red){jamT=max(0,jamT-dt);}
  // traffic: cars standing or driving in our path, and cars about to cross it
  const line=u=>{const p=at(P,min(R.L,prog+u)),bend=wrap(hd(min(R.L-.1,prog+u+7))-hd(max(.1,prog+u-7))),o=lane(p.e.r)+lat+wl-(bend<-.35?min(1.7,-bend*1.15):0);return[p.x-p.dz*o,p.z+p.dx*o,p.dx,p.dz];};let block=false,sideC=0;const reach=min(left+6,14+sp*sp/9+sp*.6);
  for(const c of TR){const D0=hypot(c.x-S.x,c.z-S.z);if(D0>reach+30||abs(c.y-S.y)>2.5)continue;const cx=-Math.sin(c.h),cz=-Math.cos(c.h);
   for(let u=3;u<reach;u+=2.5){const[x,z,dx,dz]=line(u);if(hypot(c.x-x,c.z-z)<2.3){sideC=(c.x-x)*-dz+(c.z-z)*dx;const f=max(0,(cx*dx+cz*dz)*c.v),lim=Math.sqrt(11*max(0,u-8.2))+f*.92;if(lim<tv){tv=lim;if(lim<3)block=true;}break;}
    if(wait<3.5&&c.v>1.5){const t=u/max(4,sp);if(t<2.6&&cx*dx+cz*dz>-.75&&hypot(c.x+cx*c.v*t-x,c.z+cz*c.v*t-z)<3){const lim=Math.sqrt(11*max(0,u-9.5))+max(0,cx*dx+cz*dz)*c.v*.8;if(lim<tv){tv=lim;if(lim<3)block=true;}break;}}}}
  wait=block&&sp<2?wait+dt:max(0,wait-dt*.5);if(wait>4.5&&!pass&&!back){pass=6.5;back=1.3;bside=0;wait=0;pdir=sideC>.6?-1:sideC<-.6?1:-1;}
  pass=max(0,pass-dt);const e0=at(P,prog).e.r,want=pass>0?pdir*(pdir>0?2:3.2):0;lat+=clamp(want-lat,-dt*2.4,dt*1.8);if(pass>0)tv=clamp(tv,2,5.5);
  // keep clear of walls beside the lane
  let away=0;for(const u of[2,5,8]){const[x,z,dx,dz]=line(u),y=at(P,min(R.L,prog+u)).y,open=H(x,z)-y<.6,bank=s=>{if(open)for(const o of[.9,1.5,2.1])if(H(x-dz*s*(1.2+o),z+dx*s*(1.2+o))-y>.35+o*.45)return o-.3;return 99;},L=min(wallDist(x+dz*1.2,z-dx*1.2),bank(-1)),Q=min(wallDist(x-dz*1.2,z+dx*1.2),bank(1));if(min(L,Q)<2.1)away+=(Q<L?-1:1)*(2.1-min(L,Q))*.55;}wl+=clamp(clamp(away,-1.6,1.6)-wl,-dt*3,dt*3);
  // steer towards a point further along our lane
  const ld=4.4+sp*.4-min(1.3,abs(wrap(hd(min(R.L-.1,prog+11))-hd(prog+.1)))*1.2),[tx,tz]=line(ld),e=wrap(atan2(-(tx-S.x),-(tz-S.z))-S.h),dist=max(4,hypot(tx-S.x,tz-S.z));
  let st=clamp(Math.atan(2*2.72*Math.sin(clamp(e,-1.5,1.5))/dist)/(.62/(1+sp*.052)),-1,1);if(abs(e)>.75&&sp<5.6)st=clamp(st*1.5,-1.5,1.5);if(abs(e)>1.2){st=e>0?1.5:-1.5;tv=min(tv,3.6);}
  // stuck against something: back off, try again, and as a last resort return to the lane
  if(red)wait=0;slow=sp<.8&&tv>2.5?slow+dt:0;tryT=max(0,tryT-dt);if(!tryT)tries=0;
  if(slow>1.6&&!back){back=1.5;slow=0;tries++;tryT=14;bside=e>0?-1:1;if(tries>2){const p=at(P,min(R.L,prog+3)),[x,z]=line(3);onPlace(x,z,p.y,atan2(-p.dx,-p.dz));tries=back=0;return K;}}
  if(back>0){back=max(0,back-dt);if(v>1)K.down=1;else K.down=1;st=bside;}
  else if(v<tv-.4)K.up=1;else if(v>tv+(tv<4?.3:.7))K.down=1;
  st>0?K.left=st:K.right=-st;return K;}
 $('auto').onclick=e=>{e.currentTarget.blur();setAuto(!auto,auto?'Self-driving is off':'Touch any control to take over');};

 // ---------- search
 let A=null,open=false,items=[];const recent=()=>{try{return JSON.parse(localStorage.getItem('bonn-recent')||'[]');}catch{return[];}};
 const area=(x,z)=>D.places.reduce((b,q)=>{const d=hypot(q[1]-x,q[2]-z);return d<b[0]?[d,q[0]]:b;},[1e9,''])[1];
 const spots=[...LM.map(l=>({name:l.n,sub:l.t,x:l.x,z:l.z,q:norm(l.n)})),...D.places.filter(p=>D.areas.some(a=>p[1]>a[0]&&p[1]<a[2]&&p[2]>a[1]&&p[2]<a[3])).map(p=>({name:p[0],sub:'District',x:p[1],z:p[2],q:norm(p[0])}))];
 const load=()=>A?Promise.resolve():fetch('addresses.json').then(r=>r.json()).then(j=>{A=j.map(([s,pc,n])=>({s,pc,n,q:norm(s)}));});
 function lev(a,b,m){if(abs(a.length-b.length)>m)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!=b[j-1]));p=c;}return p[b.length];}
 function match(q,t){if(!q)return 0;if(t==q)return 100;if(t.startsWith(q))return 90-(t.length-q.length)*.2;if((' '+t).includes(' '+q))return 75;if(q.length>3&&t.includes(q))return 60;if(q.replace(/ /g,'')==t.replace(/ /g,''))return 88;if(q.length>4){const m=q.length>8?2:1,d=min(lev(q,t,m),lev(q,t.slice(0,q.length),m));if(d<=m)return 52-d*6;}return 0;}
 function search(text){const raw=text.replace(/^\s*5\d{4}\s+(bonn\b)?,?/i,' ').replace(/\b5\d{4}\b.*$/,' ').replace(/,?\s*\bbonn\s*$/i,' ').trim(),m=raw.match(/^(.*?\D)\s*(\d+)\s*([a-zA-Z]?)(?![\p{L}\d]).*$/u),st=norm(m?m[1]:raw),nr=m?+m[2]:0,sx=m?m[3].toLowerCase():'',out=[];if(!st)return[];
  for(const a of A){let v=match(st,a.q);if(!v)continue;if(!nr||!a.n[0][0]){const c=a.n[a.n.length>>1];out.push({v,name:a.s,sub:'Street, '+area(c[1],c[2]),x:c[1],z:c[2],street:a.q});continue;}
   let b=null,bs=1e9;for(const c of a.n){const n=parseInt(c[0]),l=c[0].replace(/^\d+/,''),d=abs(n-nr)*10+((n-nr)%2?4:0)+(l==sx?0:1);if(d<bs){bs=d;b=c;}}
   const exact=parseInt(b[0])==nr;out.push({v:v+(exact?6:0),name:`${a.s} ${b[0]}`,sub:(exact?'':`No. ${nr} isn’t mapped, this is the closest. `)+(a.pc?a.pc+' ':'')+area(b[1],b[2]),x:b[1],z:b[2],street:a.q});}
  if(!nr)for(const s of spots){const v=match(norm(raw),s.q);if(v)out.push({...s,v:v+3});}
  return out.sort((a,b)=>b.v-a.v).slice(0,7);}
 function list(){const q=$('q').value.trim(),L=$('hits');L.textContent='';items=!q?[...recent(),...spots.slice(0,LM.length).filter(s=>!recent().some(r=>r.name==s.name))].slice(0,7):A?search(q):[];
  if(q&&!items.length){const p=document.createElement('p');p.textContent=A?'Nothing found. The map runs from Lessenich to Beuel; try a street name with a house number.':'Loading addresses';L.append(p);}
  items.forEach((it,i)=>{const b=document.createElement('button'),s=document.createElement('span');b.type='button';b.textContent=it.name;s.textContent=it.sub;b.append(s);b.onclick=()=>choose(i);L.append(b);});}
 function choose(i){const it=items[i];if(!it)return;close();onPick();if(go(it)){setAuto(true);try{const{name,sub,x,z,street}=it;localStorage.setItem('bonn-recent',JSON.stringify([{name,sub,x,z,street},...recent().filter(r=>r.name!=name)].slice(0,4)));}catch{}}}
 function show(){open=true;onOpen(true);$('find').classList.remove('off');$('stopNav').hidden=!R;$('q').value='';list();$('q').focus();load().then(()=>open&&list()).catch(()=>{$('hits').textContent='The address list could not be loaded.';});}
 function close(){open=false;$('q').blur();$('find').classList.add('off');onOpen(false);}
 $('q').addEventListener('input',list);$('findForm').addEventListener('submit',e=>{e.preventDefault();choose(0);});$('find').addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Escape')close();});$('find').addEventListener('pointerdown',e=>{if(e.target==$('find'))close();});$('findX').onclick=close;$('stopNav').onclick=()=>{stop();close();};$('navX').onclick=e=>{e.currentTarget.blur();stop();};
 return{here,snapTo:(x,z)=>snap(x,z,e=>e.r.m||e.r.u||e.r.l||e.r.b?300:0),ok:e=>ok(e.a)&&ok(e.b),nodes:N,edges:E,pilot,setAuto,get auto(){return auto;},stats:()=>[N.length,N.filter((_,i)=>ok(i)).length],update,draw,show,close,stop,go,route,search,load,get open(){return open;},get active(){return R;},get dest(){return dest;},get prog(){return prog;},ahead:u=>at(R.P,max(0,min(R.L,prog+u))),norm};
}
