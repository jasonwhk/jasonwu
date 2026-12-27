// Address search, routing over the street network and turn-by-turn guidance.
import * as THREE from 'three';
const $=id=>document.getElementById(id), {hypot,atan2,min,max,abs,floor,round,PI,random}=Math;
const wrap=a=>atan2(Math.sin(a),Math.cos(a));
export const norm=s=>s.toLowerCase().replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/str\b\.?/g,'strasse').replace(/[^a-z0-9]+/g,' ').trim();
const key=(x,z)=>floor(x/60)*8192+floor(z/60);
// metres a second on a stretch of street, from its kind, since the map has no limits
export const pace=e=>{const r=e.r,k=r.k;if(r.wild)return 20;return(r.l?14:r.u?[5,7,8.3,13,13.4,13.9,20,29][k]:[6,8,12,18,21,23,27,34][k])*(r.w<6.2?.92:1);};
// beyond this a destination is a new start instead of a drive, in metres
export const FAR=15000;
export function createNav({W,S,scene,H,surf,wallDist,net,note,chime,air,onArrive,onQuit,onFly,onSelf,onForget,flight,onAuto,onPlace,onPick,onFar,onOpen,onMap,onMystery,onClassics,onRides,trip,TR,cars,side,find,far,lights,onGuide,onRoute}){
 // ---------- the network grows square by square
 const N=[],E=[],cell=new Map(),bd=new Map(),G=new Map(),pave=new Map();
 function add(k,g,ox,oz){if(G.has(k))return;const m=[],n=g.n.length/3,own={i0:N.length,n:0,runs:[]};for(let i=0;i<n;i++){const x=g.n[i*3]+ox,z=g.n[i*3+1]+oz;let id=-1;if(g.n[i*3+2]){let b=2.6;for(const a of[-1,0,1])for(const c of[-1,0,1])for(const j of bd.get((floor(x/4)+a)*1e6+floor(z/4)+c)||[])if(N[j].sq!=k){const d=hypot(N[j].x-x,N[j].z-z);if(d<b){b=d;id=j;}}}
   if(id<0){id=N.length;N.push({x,z,sq:k,out:[],inn:[],deg:new Set(),w:0,b:g.n[i*3+2],i:id});if(g.n[i*3+2]){const q=floor(x/4)*1e6+floor(z/4);(bd.get(q)??bd.set(q,[]).get(q)).push(id);}}else N[id].sq2=k;m.push(id);}
  for(let i=0;i<g.e.length;i+=3){const a=m[g.e[i]],b=m[g.e[i+1]],r=g.r[g.e[i+2]];if(a==b)continue;const l=hypot(N[a].x-N[b].x,N[a].z-N[b].z)||.01;for(const[p,q]of r.o?[[a,b]]:[[a,b],[b,a]]){const e={a:p,b:q,l,r,i:E.length};e.t=l/(pace(e)*.86)*(r.k?1:2.5);E.push(e);N[p].out.push(e);N[q].inn.push(e);if(!r.t){const A=N[p],C=N[q],s=max(1,Math.ceil(l/40)),seen=new Set();for(let i=0;i<=s;i++){const k=key(A.x+(C.x-A.x)*i/s,A.z+(C.z-A.z)*i/s);if(!seen.has(k)){seen.add(k);(cell.get(k)??cell.set(k,[]).get(k)).push(e);}}}}N[a].deg.add(b);N[b].deg.add(a);N[a].w=max(N[a].w,r.w);N[b].w=max(N[b].w,r.w);if(r.t)continue;
   const L=own.runs.at(-1);if(L&&L.last==b&&L.r==r&&L.first==-1)continue;if(L&&L.last==a&&L.r==r){L.p.push([N[b].x,N[b].z]);L.n.push(b);L.last=b;}else own.runs.push({r,p:[[N[a].x,N[a].z],[N[b].x,N[b].z]],n:[a,b],last:b,w:r.w,o:r.o});}
  // the pavements of these streets, and pedestrian streets
  for(const L of own.runs){L.k=L.r.b||L.r.k<1||L.r.k>5||L.r.r?'x':'a';L.u=L.r.u;L.j=L.n.map(i=>N[i].deg.size>2?N[i].w:0);L.pk=L.k=='a'&&L.u&&L.r.k>1&&L.r.k<5&&L.w>6?(L.o&&random()<.5?-1:1)*side():0;}for(const[w,q]of g.p||[]){const p=[];for(let i=0;i<q.length;i+=2)p.push([q[i]+ox,q[i+1]+oz]);own.runs.push({p,w,k:'c',u:1,o:0,pk:0,j:[]});}
  for(const L of own.runs)if(L.k!='x')for(let i=1;i<L.p.length;i++){const a=L.p[i-1],b=L.p[i],s=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/40)),seen=new Set();for(let k=0;k<=s;k++){const q=key(a[0]+(b[0]-a[0])*k/s,a[1]+(b[1]-a[1])*k/s);if(!seen.has(q)){seen.add(q);(pave.get(q)??pave.set(q,[]).get(q)).push([L,a,b]);}}}
  own.n=N.length-own.i0;G.set(k,own);}
 // the nearest pavement
 function walkway(x,z){let o=null,bd=1e9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[r,a,b]of pave.get(key(x+i*60,z+j*60))||[]){const dx=b[0]-a[0],dz=b[1]-a[1],t=min(1,max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),X=a[0]+dx*t,Z=a[1]+dz*t,d=hypot(x-X,z-Z)-r.w/2;if(d<bd){bd=d;o={r,x:X,z:Z,d};}}return o&&(o.r.u||random()<.2)?o:null;}
 function clear(){N.length=E.length=0;cell.clear();bd.clear();G.clear();pave.clear();stop();}
 const near=(x,z)=>cell.get(key(x,z))||[];
 const proj=(e,x,z)=>{const A=N[e.a],C=N[e.b],t=min(1,max(0,((x-A.x)*(C.x-A.x)+(z-A.z)*(C.z-A.z))/(e.l*e.l||1)));return{t,x:A.x+(C.x-A.x)*t,z:A.z+(C.z-A.z)*t,d:hypot(x-A.x-(C.x-A.x)*t,z-A.z-(C.z-A.z)*t)};};
 // the best few streets near a point, best first
 function snaps(x,z,score,n){const o=new Map();for(let R=1;R<22;R++){for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const e of cell.get(key(x+i*60,z+j*60))||[]){if(o.has(e))continue;const p=proj(e,x,z);o.set(e,{e,...p,s:p.d+score(e,p)});}if(o.size>=n&&R*60>200)break;}return[...o.values()].sort((a,b)=>a.s-b.s).slice(0,n);}
 const roadY=(r,a,b,q,x,z)=>surf(r,x,z);

 // open country: a straight line that is no street
 const WR={k:3,w:8,o:1,n:'',wild:1},over=()=>({a:0,b:0,l:1,t:1/17,r:WR,i:-1});
 function cross(...Q){const P=[];let L=0;Q.forEach((q,i)=>{if(i){const l=hypot(q.x-P.at(-1).x,q.z-P.at(-1).z);if(l<.5&&i<Q.length-1)return;L+=l||.1;}P.push({x:q.x,z:q.z,y:0,d:L,s:L/17,e:over(),n:0,inn:over()});});P.at(-1).end=1;return{wild:1,P,L,T:L/17,M:maneuvers(P)};}

 // ---------- A*, fetching squares of the network as the search reaches them
 async function route(from,h,to,live,o){
  if(o)await Promise.all(o.line.map(([x,z])=>net(x,z).catch(()=>{})));await Promise.all([net(from.x,from.z),net(to.x,to.z)]);if(!o){const D=hypot(to.x-from.x,to.z-from.z),n=Math.ceil(D/W.ts*1.3);for(let i=1;i<n;i++)net(from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n).catch(()=>{});}
  if(!live())return null;const s=o?.edge?{e:o.edge,...proj(o.edge,from.x,from.z)}:snaps(from.x,from.z,(e,p)=>abs(wrap(atan2(N[e.a].x-N[e.b].x,N[e.a].z-N[e.b].z)-h))>PI/2?14:0,1)[0],gs=o?.dir?snaps(to.x,to.z,e=>{const l=e.l||1,q=((N[e.b].x-N[e.a].x)*o.dir[0]+(N[e.b].z-N[e.a].z)*o.dir[1])/l;return(q<.2||e.r.l||e.r.k<o.k-2?3e3:0)+max(0,o.k-e.r.k)*220+(e.r.k?0:500);},14).filter(g=>g.s<2400&&g.d<1300):snaps(to.x,to.z,e=>(e.r.m?200:0)+(e.r.l?80:0)+(e.r.k?0:45)+(to.street&&norm(e.r.n||'')==to.street?-60:0),10);if(!o?.dir)for(const g of snaps(to.x,to.z,e=>e.r.k<2||e.r.k>5||e.r.l?1e4:0,6))if(g.s<1e4&&!gs.some(q=>q.e==g.e)){g.s+=60;gs.push(g);}if(!s||!gs.length)return null;
  const D0=hypot(to.x-from.x,to.z-from.z)*1.25+2600,inside=o?(x,z)=>{if(hypot(x-from.x,z-from.z)<o.wide*1.4||hypot(x-to.x,z-to.z)<o.wide*1.2)return true;for(let i=1;i<o.line.length;i++){const[ax,az]=o.line[i-1],dx=o.line[i][0]-ax,dz=o.line[i][1]-az,t=min(1,max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));if(hypot(x-ax-dx*t,z-az-dz*t)<o.wide)return true;}return false;}:(x,z)=>hypot(x-from.x,z-from.z)+hypot(x-to.x,z-to.z)<D0,goals=gs.map(g=>({e:g.e,t:g.t,x:g.x,z:g.z,pen:o?.dir?(g.s-g.d)*1.6+g.d*.25:max(0,g.s-gs[0].s)*.9})),start=[s.e,...N[s.e.b].out.filter(e=>e.b==s.e.a&&e.r==s.e.r)].map(e=>({e,t:e==s.e?s.t:1-s.t,pen:e==s.e?0:9})),byA=new Map();for(const g of goals)(byA.get(g.e.a)??byA.set(g.e.a,[]).get(g.e.a)).push(g);
  let bestC=1e18,end=null;for(const a of start)for(const b of goals)if(a.e==b.e&&b.t>=a.t){const c=(b.t-a.t)*a.e.t+a.pen+b.pen;if(c<bestC){bestC=c;end={direct:a.e,g:b};}}
  const cost=new Map(),via=new Map(),first=new Map(),Q=[],gx=goals[0].x,gz=goals[0].z,hq=i=>hypot(N[i].x-gx,N[i].z-gz)/(o?30:19),push=(f,i)=>{let c=Q.length;Q.push([f,i]);while(c){const p=(c-1)>>1;if(Q[p][0]<=Q[c][0])break;[Q[p],Q[c]]=[Q[c],Q[p]];c=p;}},pop=()=>{const r=Q[0],e=Q.pop();if(Q.length){Q[0]=e;let c=0;for(;;){let m=c;for(const k of[2*c+1,2*c+2])if(k<Q.length&&Q[k][0]<Q[m][0])m=k;if(m==c)break;[Q[m],Q[c]]=[Q[c],Q[m]];c=m;}}return r;};
  for(const a of start){const c=(1-a.t)*a.e.t+a.pen;if(c<(cost.get(a.e.b)??1e18)){cost.set(a.e.b,c);via.set(a.e.b,a.e);first.set(a.e.b,a.e);push(c+hq(a.e.b),a.e.b);}}let n=0,far_=0;
  while(Q.length){if(++n%3000==0){await new Promise(r=>setTimeout(r));if(!live())return null;if(n>400000)break;}const[f,i]=pop();if(f>=bestC)break;const c=cost.get(i);if(f>c+hq(i)+1e-6)continue;for(const b of byA.get(i)||[])if(c+b.t*b.e.t+b.pen<bestC){bestC=c+b.t*b.e.t+b.pen;end={node:i,e:b.e,g:b};}
   const sqOf=(x,z)=>net(x,z,true);if(N[i].b&&!N[i].sq2&&inside(N[i].x,N[i].z)){const A=N[i],eps=6;for(const[dx,dz]of[[eps,0],[-eps,0],[0,eps],[0,-eps]])if(far(A.x+dx,A.z+dz,A.sq)&&(sqOf(A.x+dx,A.z+dz)||far_++<(o?150:90)))await net(A.x+dx,A.z+dz).catch(()=>{});if(!live())return null;}
   const inE=via.get(i);for(const e of N[i].out){let t=e.t;if(e.b==inE.a)t+=25;else{const A=N[inE.a],M=N[i],C=N[e.b],q=abs(wrap(atan2(C.x-M.x,C.z-M.z)-atan2(M.x-A.x,M.z-A.z)));if(q>.7)t+=2.5;if(q>2)t+=e.r.k>5||inE.r.k>5||e.r.l||inE.r.l?150:q>2.5?18:4;}if(c+t<(cost.get(e.b)??1e18)){cost.set(e.b,c+t);via.set(e.b,e);first.delete(e.b);push(c+t+hq(e.b),e.b);}}}
  if(!end)return null;const g=end.g;let L=[];if(end.direct)L=[end.direct];else{L=[end.e];let i=end.node,n=0;while(n++<N.length){const e=via.get(i);L.push(e);if(first.get(i)==e)break;i=e.a;}L.reverse();}
  const P=[{x:s.x,z:s.z,y:0,e:L[0]}];L.slice(0,-1).forEach((e,k)=>P.push({x:N[e.b].x,z:N[e.b].z,y:0,e:L[k+1],n:e.b,inn:e}));P.push({x:g.x,z:g.z,y:0,e:L.at(-1),end:1});
  let d=0,t=0;P.forEach((p,i)=>{if(i){const l=hypot(p.x-P[i-1].x,p.z-P[i-1].z);d+=l;t+=l*P[i-1].e.t/P[i-1].e.l;}p.d=d;p.s=t;});return{P,L:d,T:t,M:maneuvers(P)};}

 const at=(P,d)=>{let i=1;while(i<P.length-1&&P[i].d<d)i++;const a=P[i-1],b=P[i],q=min(1,max(0,(d-a.d)/(b.d-a.d||1)));const X=a.x+(b.x-a.x)*q,Z=a.z+(b.z-a.z)*q;return{x:X,z:Z,y:roadY(a.e.r,a.y,b.y,q,X,Z),e:a.e,dx:(b.x-a.x)/(b.d-a.d||1),dz:(b.z-a.z)/(b.d-a.d||1)};};
 function maneuvers(P){const M=[];for(let i=1;i<P.length-1;i++){const p=P[i],o=p.inn.r,n=p.e.r,nd=N[p.n];
   if(o.wild||n.wild){if(!o.wild!=!n.wild)M.push({d:p.d,k:'straight',t:n.wild?'Leave the road':'Back on the road'});continue;}
   if(n.r){if(!o.r){let k=i,x=0;while(k<P.length-1&&P[k].e.r.r){k++;if(k<P.length-1&&N[P[k].n]?.out.some(e=>!e.r.r))x++;}const nm=k<P.length-1?P[k].e.r.n:'';M.push({d:p.d,k:'round',x:max(1,x),n:nm});i=k-1;}continue;}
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
 function paint(R,d){let n=0,tn=tube(d,180),stop_=tn?tn.a-1:1e9;for(let u=d+3;n<MAXP&&u<=min(R.L,d+175,stop_);u+=3,n++){const p=at(R.P,u),r=p.e.r,o=side()*(r.o?0:min(r.w/4,2.4)),y=p.y+.2,w=.24;for(const[k,q]of[[0,o-w],[1,o+w]]){gp[(n*2+k)*3]=p.x-p.dz*q;gp[(n*2+k)*3+1]=y;gp[(n*2+k)*3+2]=p.z+p.dx*q;}}gg.setDrawRange(0,max(0,(n-1)*6));gg.attributes.position.needsUpdate=true;line.visible=n>1;}

 // ---------- guidance
 let R=null,dest=null,prog=0,best=0,idx=1,off=0,shown='',paintD=-99,again=0;
 const fmt=m=>m>=1000?(m/1000).toFixed(1)+' km':(m>300?round(m/50)*50:max(10,round(m/10)*10))+' m';
 const ARROW={left:'M34 52V30H16M25 19 14 30l11 11',right:'M26 52V30h18M35 19l11 11-11 11',straight:'M30 52V12M18 24 30 11l12 13',uturn:'M40 52V26a10 10 0 0 0-20 0v16M11 33l9 10 9-10',round:'M30 54V42M30 42a12 12 0 1 1 11-8M46 24l-4 11-11-3',arrive:'M30 53S14 37 14 25a16 16 0 0 1 32 0c0 12-16 28-16 28ZM30 25h.01'};
 function say(m){if(m.t)return m.t;if(m.k=='straight')return'Straight on';if(m.k=='arrive')return dest.name;if(m.k=='round')return`Roundabout, exit ${m.x}${m.n?': '+m.n:''}`;if(m.k=='uturn')return'Turn round';const s=m.exit?`Take the slip road${m.n?' to '+m.n:''}`:`${m.soft?'Keep':m.g>2?'Sharp':'Turn'} ${m.k}${m.n?(m.soft?' for ':' onto ')+m.n:''}`;return s;}
 let job=0;async function go(to,quiet){if(quiet&&trip()?.on){trip().replan();return false;}{const d=hypot(to.x-S.x,to.z-S.z);if(d>FAR){note('Too far to drive',to.name+' is '+round(d/1000)+' km away. Use City to start there.',6);return false;}}const my=++job;if(!quiet)note('Finding the way',to.name,20);const r=await route(S,S.h,to,()=>my==job);if(my!=job)return false;if(!r){if(quiet)stop();note('No route found','That place can’t be reached by road from here');return false;}R=r;dest=to;prog=best=0;idx=1;off=0;shown='';paintD=-99;again=0;beam.position.set(to.x,S.y-3,to.z);beam.visible=true;$('nav').classList.remove('off');$('auto').classList.remove('off');$('fast').classList.remove('off');document.body.classList.add('navon');if(!quiet)note(to.name,`${fmt(R.L)}, about ${max(1,round(R.T/60))} min`,3);if(!quiet)onRoute?.(to.name,R.L);return true;}
 // a long drive is laid out leg by leg: begin with one, then add the next to its end
 function begin(r,to){job++;R=r;dest=to;prog=best=0;idx=1;off=0;shown='';paintD=-99;again=0;beam.visible=false;$('nav').classList.remove('off');$('auto').classList.remove('off');$('fast').classList.remove('off');document.body.classList.add('navon');}
 function extend(r){if(!R)return;const old=R.P,cut=max(0,idx-8),z=old.at(-1),f=r.P[0],seam=[];let d0=R.L,t0=R.T;
  // where road and open country meet, the joint stays, with a straight piece across any gap
  if(r.wild||z.e.r.wild){const g=hypot(f.x-z.x,f.z-z.z),e=g>3?over():f.e;seam.push({...z,end:0,n:0,inn:old.at(-2).e,e});if(g>3){d0+=g;t0+=g/17;seam.push({...f,n:0,inn:e,d:d0,s:t0});}}for(const p of r.P){p.d+=d0;p.s+=t0;}R.P=old.slice(cut,-1).concat(seam,r.P.slice(1));idx=max(1,idx-cut);R.L=r.L+d0;R.T=r.T+t0;R.M=maneuvers(R.P);}
 // shorten the way to end d metres ahead, when what lies behind that leads nowhere
 function trim(d){if(!R||R.L-prog<d+300)return false;const u=prog+d,p=at(R.P,u);let i=R.P.findIndex(q=>q.d>=u);if(i<1)return false;const a=R.P[i-1];R.P.length=i;R.P.push({x:p.x,z:p.z,y:0,e:a.e,end:1,d:u,s:a.s+(u-a.d)*a.e.t/a.e.l});R.L=u;R.T=R.P.at(-1).s;R.M=maneuvers(R.P);idx=min(idx,R.P.length-1);return true;}
 // the next tunnel on the way, as far as it is known
 function tube(d=prog,ahead=400){if(!R)return null;const P=R.P;for(let i=max(1,idx-1);i<P.length&&P[i-1].d<d+ahead;i++)if(P[i-1].e.r.t&&P[i].d>d){let a=i-1,b=i;while(a>0&&P[a-1].e.r.t)a--;while(b<P.length-1&&P[b].e.r.t)b++;return{a:P[a].d,b:P[b].d,open:b==P.length-1};}return null;}
 function goal(to){dest=to;beam.position.set(to.x,S.y-3,to.z);beam.visible=true;}
 const tail=()=>{const e=R.P.at(-1),q=e.e.r.wild?null:e.e;return{x:e.x,z:e.z,edge:q};};
 function stop(){job++;R=dest=null;line.visible=beam.visible=false;$('nav').classList.add('off');$('auto').classList.add('off');$('fast').classList.add('off');document.body.classList.remove('navon');}
 let hop=0;function update(dt){if(!R)return;const P=R.P;let bd=1e9,bi=idx,bp=prog;if(hop){bd=0;bp=min(R.L,prog+hop);while(bi<P.length-1&&P[bi].d<bp)bi++;hop=0;}else for(let i=max(1,idx-6);i<P.length&&(i<idx+30||P[i-1].d<prog+120);i++){const a=P[i-1],b=P[i],l=b.d-a.d||1e-6,t=min(1,max(0,((S.x-a.x)*(b.x-a.x)+(S.z-a.z)*(b.z-a.z))/(l*l))),d=hypot(S.x-a.x-(b.x-a.x)*t,S.z-a.z-(b.z-a.z)*t)+abs(i-idx)*.02;if(d<bd){bd=d;bi=i;bp=a.d+l*t;}}
  idx=bi;prog=bp;best=max(best,prog);const left=R.L-prog;
  const tr=trip(),more=tr?.on&&!tr.last;if(left<700&&!more)beam.position.y=H(dest.x,dest.z)-1;if(!more&&(left<20&&bd<30||hypot(S.x-dest.x,S.z-dest.z)<16)){const to=dest,n=dest.name,w=hypot(S.x-dest.x,S.z-dest.z);stop();if(onArrive?.(to))return;onRoute?.(n,0,w>60);if(tr?.arrive(to)){chime();return;}note(n,w>60?`Closest road reached, ${fmt(w)} to go off the road`:'You have arrived',5);chime();return;}
  off=(bd>(P[idx-1].e.r.wild?130:32)||prog<best-55)?off+dt:0;again-=dt;if(off>1.3&&again<=0){again=4;off=0;go(dest,true);return;}
  if(abs(prog-paintD)>1.5){paintD=prog;paint(R,prog);}
  let m=R.M.find(m=>m.d>prog+1)||R.M.at(-1);if(more&&m.k=='arrive')m={k:'straight',d:m.d+2000,far:1};if(!m.far)onGuide?.(R,m,m.d-prog,R.M[R.M.indexOf(m)+1],dest.name);const dist=m.d-prog,s=[m.k,fmt(dist),say(m),fmt(left),max(1,round((R.T-(P[idx-1].s+(P[idx].s-P[idx-1].s)*((prog-P[idx-1].d)/(P[idx].d-P[idx-1].d||1))))/60))],k=s.join('|')+(tr?.on?tr.line():'');
  if(k!=shown){shown=k;const far=dist>900&&m.k!='arrive';$('navA').setAttribute('d',ARROW[far?'straight':m.k]);$('navD').textContent=s[1];$('navT').textContent=far?P[idx-1].e.r.wild?S.wet?'Straight across the water':'Straight across country':'Continue'+(P[idx-1].e.r.n?' on '+P[idx-1].e.r.n:' straight on'):s[2];$('navR').textContent=tr?.on?tr.line():`${s[3]} to go, ${s[4]} min`;}}
 function draw(g,k,z){if(!R)return;g.strokeStyle='#0c2b3a';g.lineCap=g.lineJoin='round';for(const[c,w]of[['#0b3346',7],['#46e6ff',4.2]]){g.strokeStyle=c;g.lineWidth=w/z*1.5;g.beginPath();const p=at(R.P,prog);g.moveTo((p.x-S.x)*k,(p.z-S.z)*k);for(let i=idx;i<R.P.length&&(i==idx||R.P[i].d<prog+1500);i++)g.lineTo((R.P[i].x-S.x)*k,(R.P[i].z-S.z)*k);g.stroke();}}

 // ---------- self-driving
 const K={up:0,down:0,left:0,right:0,hand:0},clamp=(v,a,b)=>min(b,max(a,v));let auto=false,park=0,slow=0,back=0,tries=0,wait=0,pass=0,lat=0,tryT=0,bside=1,pdir=-1,wl=0,jamR=null,jamP=0,jamT=0,jamN=0,dodge=0,dodT=0;
 const lane=r=>side()*(r.o?(r.w>8?r.w/4:0):min(r.w/4-(r.w<7.4?.28:.1),2.4));
 function setAuto(on,msg){if(on&&!R)return;if(auto!=on&&msg)note(on?'Self-driving':'You’re driving',msg,2.6);auto=on;park=0;slow=back=tries=wait=pass=0;for(const k in K)K[k]=0;$('auto').textContent=on?'Take over':'Self-drive';$('auto').classList.toggle('on',on);onAuto(on);}
 // open ground on the way, past anything built
 const gap=u=>{for(let k=u;k<u+160&&k<R.L-1;k+=4){const p=at(R.P,k);if(wallDist(p.x,p.z)>2.6)return k;}return min(R.L-1,u);};
 function pilot(dt){ // returns the controls for this frame
  K.up=K.down=K.left=K.right=K.hand=0;const v=S.vf||0;
  if(!R){park+=dt;if(v>.6)K.down=1;else if(v<-.6)K.up=1;if(abs(v)<=.6||park>6){S.vx=S.vz=0;setAuto(false);}return K;}
  const P=R.P,left=R.L-prog,sp=abs(v);
  // a traffic light ahead: waiting there is no jam
  const li=lights()?.ahead(P,idx,prog,sp),red=!!li&&(li.halt||li.fresh);
  // no progress for a long time: a jam that will not clear by itself
  if(jamR!==R){jamR=R;jamP=prog;jamT=0;}if(prog>jamP+5){jamP=prog;jamT=0;jamN=0;}else if(!red)jamT+=dt;
  if(jamT>18){jamT=6;jamN++;for(const c of cars)if(hypot(c.x-S.x,c.z-S.z)<16)c.e=null;if(jamN>1){jamN=0;const p=at(P,at(P,prog).e.r.wild?gap(prog+7):min(R.L-1,prog+7)),o=lane(p.e.r);onPlace(p.x-p.dz*o,p.z+p.dx*o,p.y,atan2(-p.dx,-p.dz));return K;}}
  // speed: the limit here, what the bends ahead allow, and stopping at the end
  let tv=pace(at(P,prog).e);const hd=u=>{const p=at(P,u);return atan2(p.dx,p.dz);};
  for(let u=0;u<min(left,18+sp*sp/7);u+=4){const q=at(P,prog+u),b=abs(wrap(hd(min(R.L-.1,prog+u+7))-hd(max(.1,prog+u-5)))),vc=b>.12?max(b>1.5?3.2:4.6,Math.sqrt(4*12/b)):99;tv=min(tv,Math.sqrt(vc*vc+11*max(0,u-3)),Math.sqrt(pace(q.e)**2+7*u));}
  tv=min(tv,Math.sqrt(9*max(0,left-12))+3.5);
  if(li?.halt)tv=min(tv,Math.sqrt(8*max(0,li.d-.3)));
  // traffic: cars standing or driving in our path, and cars about to cross it
  const line=u=>{const p=at(P,min(R.L,prog+u)),bend=wrap(hd(min(R.L-.1,prog+u+7))-hd(max(.1,prog+u-7))),o=lane(p.e.r)+lat+wl-(bend*side()<-.35?side()*min(1.7,-bend*side()*1.15):0);return[p.x-p.dz*o,p.z+p.dx*o,p.dx,p.dz];};let block=false,sideC=0;const reach=min(left+6,14+sp*sp/9+sp*.6);
  for(const c of TR){const D0=hypot(c.x-S.x,c.z-S.z);if(D0>reach+30||abs(c.y-S.y)>2.5)continue;const cx=-Math.sin(c.h),cz=-Math.cos(c.h);
   for(let u=3;u<reach;u+=2.5){const[x,z,dx,dz]=line(u);if(hypot(c.x-x,c.z-z)<2.3){sideC=(c.x-x)*-dz+(c.z-z)*dx;const f=max(0,(cx*dx+cz*dz)*c.v),lim=Math.sqrt(11*max(0,u-8.2))+f*.92;if(lim<tv){tv=lim;if(lim<3)block=true;}break;}
    if(wait<3.5&&c.v>1.5){const t=u/max(4,sp);if(t<2.6&&cx*dx+cz*dz>-.75&&hypot(c.x+cx*c.v*t-x,c.z+cz*c.v*t-z)<3){const lim=Math.sqrt(11*max(0,u-9.5))+max(0,cx*dx+cz*dz)*c.v*.8;if(lim<tv){tv=lim;if(lim<3)block=true;}break;}}}}
  wait=block&&sp<2?wait+dt:max(0,wait-dt*.5);if(wait>4.5&&!pass&&!back){pass=6.5;back=1.3;bside=0;wait=0;pdir=sideC>.6?-1:sideC<-.6?1:-1;}
  pass=max(0,pass-dt);const e0=at(P,prog).e.r,wild=e0.wild;
  // cross-country: look along a fan of parallel lines and take one with nothing built on it
  if(wild){if((dodT-=dt)<0){dodT=.2;let e=idx;while(e<P.length-1&&P[e].e.r.wild)e++;const room=(P[e].d-prog)*.45;let bs=-1e9,b=0;for(let o=-72;o<=72;o+=6){if(abs(o)>room&&o)continue;let c=96;for(let u=4;u<96;u+=5){const p=at(P,min(R.L,prog+u));if(wallDist(p.x-p.dz*o,p.z+p.dx*o)<2.4){c=u;break;}}const s=c-abs(o)*.3-abs(o-dodge)*.15;if(s>bs){bs=s;b=o;}}dodge=b;}}else dodge=0;
  const want=pass>0&&!wild?pdir*(pdir>0?2:3.2):dodge,q0=wild||abs(lat)>4?max(3,sp*.5):0;lat+=clamp(want-lat,-dt*max(q0,2.4),dt*max(q0,1.8));if(pass>0)tv=clamp(tv,2,5.5);
  // keep clear of walls beside the lane
  let away=0;for(const u of[2,5,8]){const[x,z,dx,dz]=line(u),y=at(P,min(R.L,prog+u)).y,open=H(x,z)-y<1.6,bank=s=>{if(open)for(const o of[.9,1.5,2.1])if(H(x-dz*s*(1.2+o),z+dx*s*(1.2+o))-y>.35+o*.45)return o-.3;return 99;},L=min(wallDist(x+dz*1.2,z-dx*1.2),bank(-1)),Q=min(wallDist(x-dz*1.2,z+dx*1.2),bank(1));if(min(L,Q)<2.1)away+=(Q<L?-1:1)*(2.1-min(L,Q))*.55;}wl+=clamp(clamp(away,-1.6,1.6)-wl,-dt*3,dt*3);
  // steer towards a point further along our lane
  const ld=4.4+sp*.4-min(1.3,abs(wrap(hd(min(R.L-.1,prog+11))-hd(prog+.1)))*1.2),[tx,tz]=line(ld),e=wrap(atan2(-(tx-S.x),-(tz-S.z))-S.h),dist=max(4,hypot(tx-S.x,tz-S.z));
  let st=clamp(Math.atan(2*2.72*Math.sin(clamp(e,-1.5,1.5))/dist)/(.62/(1+sp*.052)),-1,1);if(abs(e)>.75&&sp<5.6)st=clamp(st*1.5,-1.5,1.5);if(abs(e)>1.2){st=e>0?1.5:-1.5;tv=min(tv,3.6);}
  // stuck against something: back off, try again, and as a last resort return to the lane
  if(red)wait=0;slow=sp<.8&&tv>2.5?slow+dt:0;tryT=max(0,tryT-dt);if(!tryT)tries=0;
  if(slow>1.6&&!back){back=1.5;slow=0;tries++;tryT=14;bside=e>0?-1:1;if(tries>2){let p=at(P,min(R.L,prog+3)),[x,z]=line(3);if(e0.wild){p=at(P,gap(prog+4));x=p.x;z=p.z;lat=dodge=0;}onPlace(x,z,p.y,atan2(-p.dx,-p.dz));tries=back=0;return K;}}
  if(back>0){back=max(0,back-dt);if(v>1)K.down=1;else K.down=1;st=bside;}
  else if(v<tv-.4)K.up=1;else if(v>tv+(tv<4?.3:.7))K.down=1;
  st>0?K.left=st:K.right=-st;return K;}
 $('auto').onclick=e=>{e.currentTarget.blur();if(air())return onSelf();setAuto(!auto,auto?'Self-driving is off':'Touch any control to take over');};

 // ---------- search
 let open=false,items=[],asked='';const recent=()=>{try{return JSON.parse(localStorage.getItem('city-recent')||'[]').filter(r=>r.w==W.name);}catch{return[];}};
 function list(msg){const L=$('hits');L.textContent='';if(msg){const p=document.createElement('p');p.textContent=msg;L.append(p);}items.forEach((it,i)=>{const b=document.createElement('button'),s=document.createElement('span');b.type='button';b.textContent=it.name;s.textContent=it.sub;b.append(s);b.onclick=()=>choose(i);L.append(b);});}
 async function look(){const q=$('dq').value.trim();if(!q)return;if(q==asked&&items.length)return choose(0);asked=q;items=[];list('Looking for '+q);let r;try{r=await find(q);}catch{return list('The place search is not answering. Try again in a moment.');}if(!open||asked!=q)return;items=r;list(r.length?'':'Nothing found near here. Try a street with a house number, or a sight.');}
 async function choose(i){const it=items[i];if(!it)return;if(it.more){items=it.more();asked='';return list('Pick one and the car sets off by itself.');}if(it.run){close();return it.run();}if(air()){close();return onFly(it);}if(it.lat!=null&&hypot(it.x-S.x,it.z-S.z)>FAR){const km=round(hypot(it.x-S.x,it.z-S.z)/1000);items=[{name:'Take a road trip there',sub:'Real roads all the way, with surprises. Stop and carry on whenever you like.',run:()=>onFar(it,true)},{name:'Fly there',sub:'By airplane, over land and sea, with checkpoints on the way.',run:()=>onFly(it)},{name:'Start there now',sub:'Skip the journey',run:()=>onFar(it,false)}];asked='';return list(it.name+' is '+km+' km away.');}return take(it);}
 async function take(it){close();if(air())return onFly(it);if(trip()?.live)trip().leave();onPick();if(await go(it)){setAuto(true);try{const o=JSON.parse(localStorage.getItem('city-recent')||'[]'),{name,sub,x,z,lat,lon,cc}=it;localStorage.setItem('city-recent',JSON.stringify([{name,sub,x,z,lat,lon,cc,w:W.name,k:W.key},...o.filter(r=>r.name!=name)].slice(0,12)));}catch{}}}

 function show(){open=true;onOpen(true);$('find').classList.remove('off');$('stopNav').hidden=!R&&!air();$('dq').value='';asked='';items=recent().filter(r=>r.k==W.key).slice(0,6);const t=trip();if(t?.paused)items.unshift({name:'Carry on with the road trip',sub:t.line(),run:()=>{onPick();t.back();}});{const f=flight();if(f)items.unshift(f);}if(!t?.live)items.push({name:'Surprise me',sub:'A road trip to a town you only find out about when you get there',run:onMystery});items.push({name:'Off-road classics',sub:'Across the sea, a canyon, the Alps and more',more:onClassics},{name:'Night rides',sub:'By motorcycle past the landmarks of Paris, Tokyo, London and more',more:onRides});list(items.some(i=>i.x!=null)?'':'Type a street or a sight in '+W.name+', or any place on earth. Or drop a pin on the map.');$('dq').focus();}
 function close(){open=false;$('dq').blur();$('find').classList.add('off');onOpen(false);}
 $('findForm').addEventListener('submit',e=>{e.preventDefault();look();});$('find').addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Escape')close();});$('find').addEventListener('pointerdown',e=>{if(e.target==$('find'))close();});$('findX').onclick=close;$('pinB').onclick=()=>{$('dq').blur();onMap();};$('stopNav').onclick=()=>{if(air()){onForget();close();return;}trip()?.leave();stop();close();};$('navX').onclick=e=>{e.currentTarget.blur();if(onQuit?.())return;if(air())return onForget();trip()?.leave();stop();};
 const put=q=>{if(q.dir){onPlace(q.x,q.z,surf(WR,q.x,q.z),atan2(-q.dir[0],-q.dir[1]));return;}const A=N[q.e.a],B=N[q.e.b],l=q.e.l||1,dx=(B.x-A.x)/l,dz=(B.z-A.z)/l,o=side()*(q.e.r.o?0:min(q.e.r.w/4,2.4));onPlace(q.x-dz*o,q.z+dx*o,surf(q.e.r,q.x,q.z),atan2(-dx,-dz));};
 return{tube,cross,get R(){return R;},pace:()=>pace(at(R.P,prog).e),trim,net,place:put,advance(d){hop=d;},begin,take,extend,goal,tail,proj,near,walkway,pilot,setAuto,add,clear,has:k=>G.has(k),nodes:N,edges:E,squares:G,snaps,get auto(){return auto;},update,draw,show,close,stop,go,route,get open(){return open;},get active(){return R;},get dest(){return dest;},get prog(){return prog;},ahead:u=>at(R.P,max(0,min(R.L,prog+u))),norm};
}
