// Grows the trees and plants of the game once, offline: trunk, limbs, twigs and leaf cards, in three steps of detail each.
// The way a crown is built (clouds of foliage first, then limbs that reach for them, thickness from what a branch has to carry) is learned
// from KOMOREBI by Leonxlnx; the code is our own.
export const TAU=Math.PI*2,{sin,cos,sqrt,abs,min,max,floor,hypot,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
export const rng=s=>{s=(s*2654435761>>>0)||1;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};r.r=(a,b)=>a+(b-a)*r();return r;};
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(...a),norm=a=>mul(a,1/(len(a)||1));
const UP=[0,1,0],dir=r=>{const u=r()*2-1,a=r()*TAU,s=sqrt(1-u*u);return[cos(a)*s,u,sin(a)*s];};
// pictures in the atlas, column + 4·row
export const CELL={limeA:0,limeB:1,limeC:2,twigs:3,mapleA:4,mapleB:5,mapleC:6,twigs2:7,oakA:8,oakC:9,grass:10,litter:11,firA:12,firC:13,fern:14,shrub:15,bark:16};
const dome=(p,o)=>t=>t<p?o+(1-o)*sin(t/p*PI/2):sqrt(max(0,1-((t-p)/(1.03-p))**2));
export const SPECIES=[
 {name:'lime',H:10.6,R:3.5,clear:.25,trunk:.2,pads:40,pr:[1,1.6],flat:.5,env:dome(.38,.6),leaf:'lime',fork:.42,cards:620,size:.92},
 {name:'beech',H:12.2,R:3.2,clear:.24,trunk:.22,pads:44,pr:[.85,1.45],flat:.42,env:dome(.32,.62),leaf:'lime',fork:.55,cards:640,size:.88,seed:5},
 {name:'maple',H:8.4,R:3.9,clear:.3,trunk:.15,pads:36,pr:[.9,1.6],flat:.28,env:dome(.55,.55),leaf:'maple',fork:.3,cards:600,size:.86,layer:1.6},
 {name:'oak',H:8.8,R:3.8,clear:.28,trunk:.21,pads:38,pr:[.9,1.5],flat:.45,env:dome(.42,.75),leaf:'oak',fork:.36,cards:620,size:.84},
 {name:'cypress',H:11.5,R:.95,clear:.05,trunk:.13,pads:40,pr:[.45,.75],flat:1.1,env:dome(.22,.7),leaf:'fir',fork:0,cards:460,size:.7,up:1},
 {name:'birch',H:10.8,R:2.3,clear:.3,trunk:.12,pads:38,pr:[.55,1.05],flat:.5,env:dome(.36,.55),leaf:'lime',fork:.62,cards:470,size:.72,droop:.5,seed:9},
 {name:'fir',H:13.5,R:2.7,trunk:.19,leaf:'fir',size:1.2,cone:1}];

function skeleton(sp,r){const N=[],push=(p,parent,x={})=>{N.push({p,parent,r:0,...x});return N.length-1;},pads=[];
 // the stem, which may part into leaders
 const walk=(at,d,top,step=.45)=>{let p=N[at].p,w=[0,0,0];const pts=[];while(p[1]<top){w=mad(mul(w,.8),dir(r),.3);d=norm(mad(mad(d,w,sp.up?.02:.1),UP,.09));p=mad(p,d,step);at=push(p,at,{trunk:1});pts.push(at);}return{at,d,pts};};
 const base=push([0,-.4,0],-1,{trunk:1}),foot=push([0,.05,0],base,{trunk:1}),tops=[];
 if(sp.fork){const low=walk(foot,norm([r.r(-.05,.05),1,r.r(-.05,.05)]),sp.H*sp.fork),n=r()<.45?3:2,a0=r()*TAU;for(let k=0;k<n;k++){const a=a0+k/n*TAU+r.r(-.3,.3),l=r.r(.25,.5);tops.push(N[walk(low.at,norm(add(low.d,[cos(a)*l,0,sin(a)*l])),sp.H*.86*(k?r.r(.8,.96):1)).at].p);}}
 else tops.push(N[walk(foot,UP,sp.H*.93).at].p);
 const y0=sp.H*sp.clear,y1=sp.H,axis=y=>{let x=0,z=0,w=1e-9;for(const n of N)if(n.trunk){const k=Math.exp(-((n.p[1]-y)**2));x+=n.p[0]*k;z+=n.p[2]*k;w+=k;}return[x/w,z/w];};
 for(const p of tops)pads.push({c:mad(p,UP,.1),R:sp.pr[0]*1.1});const lop=r()*TAU,B=[...Array(6)].map((_,k)=>({a:lop+k*2.4,t:r.r(.1,.9),k:(k%2?-.28:.26)*r.r(.6,1.2)*(sp.up?.4:1)}));
 while(pads.length<sp.pads){let best,bs=-1e9;for(let k=0;k<16;k++){const t=clamp((pads.length+r())/sp.pads),a=r()*TAU;let e=1+.14*cos(a-lop);for(const b of B){const da=Math.atan2(sin(a-b.a),cos(a-b.a));e+=b.k*Math.exp(-da*da/.5-(t-b.t)**2/.04);}e=max(.4,e)*sp.env(t)*sp.R;
   const R=r.r(...sp.pr)*lerp(1,.72,t),inn=r()<.16?sqrt(r())*.55:1-.25*r()**2,y=lerp(y0+R*.3,y1-R*sp.flat,t),q=max(0,e*inn-R*.5),[ax,az]=axis(y),c=[ax+cos(a)*q,y,az+sin(a)*q];let d=1e9;for(const p of pads)d=min(d,hypot(p.c[0]-c[0],(p.c[1]-c[1])*(sp.layer||1.3),p.c[2]-c[2])-(p.R+R)*.5);if(d>bs){bs=d;best={c,R};}}pads.push(best);}
 // nearest clouds first, each limb leaves the older branch that is best placed
 const tr=N.filter(n=>n.trunk);pads.forEach(p=>{p.d=min(...tr.map(n=>len(sub(n.p,p.c))));});pads.sort((a,b)=>a.d-b.d);
 for(const pad of pads){let from=1,b=1e9;N.forEach((n,i)=>{if(n.p[1]<y0*.75||n.twig)return;const d=sub(pad.c,n.p),l=len(d),h=hypot(d[0],d[2]),want=norm([d[0],h*(sp.up?2.4:.75),d[2]]),c=l*(1+1.5*(1-dot(d,want)/(l||1)));if(c<b){b=c;from=i;}});
  const A=N[from].p,L=len(sub(pad.c,A)),n=max(1,Math.ceil(L/.5)),bend=mul(dir(r),L*.07),rise=sp.up?.05:-.12;let at=from;for(let i=1;i<=n;i++){const t=i/n,p=add(mad(add(mul(A,1-t),mul(pad.c,t)),bend,sin(PI*t)),[0,rise*L*sin(PI*t),0]);at=push(p,at);}
  // a few twigs that hold the leaves up
  const m=max(3,floor(pad.R*4));for(let k=0;k<m;k++){const a=k/m*TAU+r(),q=pad.R*r.r(.45,.8);const mid=push(mad(pad.c,[cos(a),r.r(-.1,.4)*sp.flat,sin(a)],q*.5),at,{twig:1});push(mad(pad.c,[cos(a+.2),r.r(-.2,.6)*sp.flat,sin(a+.2)],q),mid,{twig:1});}}
 return{N,pads};}

function thickness(sp,N){const run=e=>{const a=new Float64Array(N.length);for(let i=N.length-1;i>=0;i--){const n=N[i];n.r=(a[i]>0?a[i]**(1/e):.007)+(n.trunk?.004:.0012);if(n.parent>=0)a[n.parent]+=n.r**e;}return N[1].r;};let lo=1.1,hi=6;for(let k=0;k<24;k++){const m=(lo+hi)/2;run(m)>sp.trunk?lo=m:hi=m;}run(hi);}

// how much sky reaches a point: the leaf area on the way out, along a dozen directions
function lightOf(cards){const C=.45,G=new Map(),key=(x,y,z)=>(x+99)*40000+(y+99)*200+z+99;for(const c of cards){const m=mad(c.p,c.t,c.s*.5),k=key(...m.map(v=>floor(v/C)));G.set(k,(G.get(k)||0)+c.s*c.s*.42);}const D=[...Array(14)].map((_,i)=>{const y=(i+.5)/14*1.05-.05,a=i*2.4,s=sqrt(max(0,1-y*y));return[cos(a)*s,y,sin(a)*s];});
 return p=>{let s=0;for(const d of D){let q=0;for(let t=.5;t<4.5;t+=C)q+=G.get(key(...mad(p,d,t).map(v=>floor(v/C))))||0;s+=Math.exp(-q*.62);}return s/D.length;};}

class Mesh{constructor(){this.v=[];this.i=[];}
 vert(p,n,u,v,cell,ao){this.v.push([p,n,u,v,cell,ao]);return this.v.length-1;}
 get tris(){return this.i.length/3;}}
// one card, folded along its middle and hanging a little at its end
function card(M,c,mid,ao,rows=1,bent=.6){const R=norm(cross(c.t,c.n)),cols=[-.5,0,.5],id=[];for(let j=0;j<=rows;j++)for(const x of cols){const y=j/rows,p=mad(mad(mad(c.p,R,x*c.s*(c.w||1)),c.t,y*c.s),c.n,c.s*((abs(x)>.1?-.13:.05)-(c.dr??.12)*y*y));const out=norm(sub(p,mid(p)));id.push(M.vert(p,norm(add(mul(c.n,1-bent),mul(out,bent))),x+.5,y,c.cell,ao(p)));}
 for(let j=0;j<rows;j++)for(let k=0;k<2;k++){const a=j*3+k;M.i.push(id[a],id[a+1],id[a+4],id[a],id[a+4],id[a+3]);}}
function tube(M,pts,rad,sides,ao,flare){let v=0;const rows=[];pts.forEach((p,i)=>{const d=norm(sub(pts[min(i+1,pts.length-1)],pts[max(0,i-1)])),a=norm(cross(abs(d[1])>.9?[1,0,0]:UP,d)),b=cross(d,a),row=[];if(i)v+=len(sub(p,pts[i-1]));
  for(let k=0;k<=sides;k++){const t=k/sides*TAU,n=add(mul(a,cos(t)),mul(b,sin(t))),q=flare&&p[1]<.8?1+.75*Math.exp(-max(0,p[1])*4.5)*(.75+.35*cos(t*5+1)):1;row.push(M.vert(mad(p,n,rad[i]*q),n,k/sides,v,CELL.bark,ao(p)));}rows.push(row);});
 for(let i=1;i<rows.length;i++)for(let k=0;k<sides;k++){const[a,b]=[rows[i-1],rows[i]];M.i.push(a[k],b[k+1],a[k+1],a[k],b[k],b[k+1]);}}
function wood(M,N,minR,sides,step,ao){const kids=N.map(()=>[]);N.forEach((n,i)=>{if(n.parent>=0)kids[n.parent].push(i);});const st=[[0,-1]];while(st.length){let[i,from]=st.pop();const ids=from>=0?[from]:[];while(i>=0){ids.push(i);const k=kids[i].sort((a,b)=>N[b].r-N[a].r);for(const j of k.slice(1))st.push([j,i]);i=k[0]??-1;}
  let I=ids.filter((q,k)=>N[q].r>=minR||k==0);if(I.length<2)continue;I=I.filter((q,k)=>k<3&&from<0||k==I.length-1||k%step==0||k==0);if(I.length<2)continue;const r0=N[ids[from>=0?1:0]].r,rad=I.map((q,k)=>from>=0&&k==0?r0*1.1:N[q].r);if(I.length==ids.length&&N[I.at(-1)].twig)rad[rad.length-1]*=.4;tube(M,I.map(q=>N[q].p),rad,r0>.07?sides[0]:r0>.025?sides[1]:3,ao,from<0);}}

const CARDS={lime:[['limeA','limeB'],'limeC'],maple:[['mapleA','mapleB'],'mapleC'],oak:[['oakA'],'oakC'],fir:[['firA'],'firC']};
// fewer and bigger cards that cover the same crown
function thin(cards,n,r,gain,cell){const mid=c=>mad(c.p,c.t,c.s*.5),P=cards.map(mid);let lo=.1,hi=4,S=[];for(let k=0;k<12;k++){const R=(lo+hi)/2;S=[];for(let i=0;i<P.length;i++)if(!S.some(j=>len(sub(P[i],P[j]))<R))S.push(i);S.length>n?lo=R:hi=R;}
 const area=cards.reduce((s,c)=>s+c.s*c.s,0),s=sqrt(area*gain/S.length);return S.map(i=>{const c=cards[i],q=s*r.r(.85,1.15);return{...c,s:q,cell:CELL[cell],p:mad(P[i],c.t,-q*.5)};});}

export function tree(sp,k){const r=rng(100+k*17+(sp.seed||0)),M=[new Mesh(),new Mesh(),new Mesh()];
 if(sp.cone)return cone(sp,r,M);const{N,pads}=skeleton(sp,r);thickness(sp,N);let cards=[];const area=pads.reduce((s,p)=>s+p.R*p.R,0),[near,far]=CARDS[sp.leaf];
 for(const pad of pads){const[ox,oz]=[pad.c[0],pad.c[2]],q=norm([ox,.0001,oz]);const n=Math.round(sp.cards*pad.R*pad.R/area);for(let i=0;i<n;i++){const u=1-1.55*((i+.5)/n),a=i*2.39996+r()*.6,s=sqrt(max(0,1-u*u)),d=[cos(a)*s,u,sin(a)*s],p=[pad.c[0]+d[0]*pad.R*.8,pad.c[1]+d[1]*pad.R*sp.flat,pad.c[2]+d[2]*pad.R*.8];
   const n_=norm(add(add(mul(UP,sp.up?.1:.75),mul(d,.75)),add(mul(q,.45),mul(dir(r),.5))));let t=add(add(mul(d,.8),[0,sp.up?1.3:-(sp.droop??.28),0]),mul(dir(r),.7));t=norm(mad(t,n_,-dot(t,n_)));const z=sp.size*r.r(.75,1.25);cards.push({p:mad(p,t,-z*.45),t,n:n_,s:z,cell:CELL[near[floor(r()*near.length)]],dr:.08+.12*r()});}}
 finish(sp,M,cards,N,r,far);return M;}
function finish(sp,M,cards,N,r,far){let L=lightOf(cards);const all=cards;
 // leaves deep inside get no light and are not seen
 const dep=all.map(c=>L(mad(c.p,c.t,c.s*.5))),cut=[...dep].sort((a,b)=>a-b)[floor(all.length*.1)];cards=all.filter((c,i)=>dep[i]>=cut);const lo=min(...dep),hi=[...dep].sort((a,b)=>a-b)[floor(dep.length*.93)],ao=p=>clamp(.2+.8*clamp((L(p)-lo)/(hi-lo))**.85),aw=p=>clamp(.32+.68*(L(p)-lo)/(hi-lo));
 let top=0,bot=99;for(const c of cards){top=max(top,c.p[1]+c.s);bot=min(bot,c.p[1]);}const mid=p=>sp.cone||sp.up?[0,p[1]-.35,0]:[p[0]*.25,lerp(bot,top,.36),p[2]*.25];
 const B=thin(cards,sp.cone?120:150,r,1.25,far),C=thin(cards,sp.cone?34:40,r,sp.up?1.15:1.0,far);
 for(const c of cards)card(M[0],c,mid,ao,1);for(const c of B)card(M[1],c,mid,ao,1);for(const c of C)card(M[2],c,mid,ao,1,.75);
 if(N){wood(M[0],N,.011,[9,5],1,aw);wood(M[1],N,.03,[6,4],2,aw);wood(M[2],N,.075,[4,3],4,aw);}}
// firs: whorls of branches, each one a drooping bough of needles
function cone(sp,r,M){const cards=[],H=sp.H,N=[{p:[0,-.4,0],parent:-1,trunk:1,r:sp.trunk}];for(let i=1;i<=18;i++)N.push({p:[sin(i*.4)*.05,H*.96*i/18-.1,cos(i*.5)*.05],parent:i-1,trunk:1,r:lerp(sp.trunk,.014,i/18)});
 for(let y=H*.1,w=0;y<H*.95;y+=lerp(.74,.36,y/H),w++){const t=(y-H*.1)/(H*.9),R=sp.R*(1-t)**.8*r.r(.85,1.1)+.12,n=t>.85?4:t>.5?6:7;for(let k=0;k<n;k++){const a=(k+(w%2)*.5)/n*TAU+r.r(-.2,.2),l=R*r.r(.82,1.12),el=lerp(-.3,.7,t**1.4)+r.r(-.08,.08),o=[cos(a),0,sin(a)],d=norm([o[0],el,o[2]]),base=N.length;
   const p1=mad([0,y,0],d,l*.55),p2=add(mad([0,y,0],d,l),[0,-.12*l*(1-t),0]);let at=1;N.forEach((q,i)=>{if(q.trunk&&q.p[1]<y)at=i;});N.push({p:p1,parent:at,r:.012+.012*l},{p:p2,parent:base,r:.006});
   const m=max(1,Math.round(l/.55));for(let j=0;j<m;j++){const s=(j+.55)/m*.95,p=add(mad([0,y,0],d,l*s),[0,-.12*l*s*s*(1-t),0]);for(const g of j==m-1?[0]:[-1,1]){const yaw=g*r.r(.6,1),c=cos(yaw),q=sin(yaw),tt=norm([o[0]*c-o[2]*q,d[1]*.7-.22,o[2]*c+o[0]*q]),n0=norm(add(add(UP,mul(o,.5)),mul(dir(r),.25))),nn=norm(mad(n0,tt,-dot(n0,tt))),z=sp.size*lerp(1.05,.6,t)*r.r(.8,1.15);cards.push({p:mad(p,tt,-.12*z),t:tt,n:nn,s:z,w:.85,cell:CELL.firA,dr:.18});}}}}
 for(let k=0;k<3;k++){const a=k*2.1,o=[cos(a),0,sin(a)];cards.push({p:[0,H*.9,0],t:norm(mad(UP,o,.12)),n:o,s:1.1,w:.6,cell:CELL.firA,dr:0});}
 finish(sp,M,cards,N,r,'firC');return M;}

// what grows below: 0 grass, ferns and a shrub in parks, 1 the small bed of a street tree, 2 a park shrub as high as a person
export function under(k,lod){const r=rng(900+k),M=new Mesh(),mid=p=>[p[0],p[1]-1.4,p[2]],q=(cell,x,z,a,el,s,w,ao=.8,dr=.2,y=-.03)=>{const o=[cos(a),0,sin(a)],t=norm([o[0]*cos(el),sin(el),o[2]*cos(el)]),n=norm([-o[0]*sin(el),cos(el),-o[2]*sin(el)]);card(M,{p:[x,y,z],t,n,s,w,cell:CELL[cell],dr},mid,p=>clamp(ao*(.45+.75*clamp(p[1]/.45))),1,.55);},f=lod?.5:1;
 const ring=(n,a,b,fn)=>{for(let i=0;i<n*f;i++){const t=r()*TAU,d=lerp(a,b,sqrt(r()));fn(cos(t)*d,sin(t)*d,r()*TAU,i);}};
 if(k==0){ring(34,.3,2.6,(x,z,a)=>{for(const e of[0,1.6])q('grass',x,z,a+e,1.35,r.r(.16,.36),1.35,.95,.05);});ring(4,.5,1.7,(x,z)=>{const n=lod?4:6;for(let i=0;i<n;i++)q('fern',x,z,i/n*TAU+r(),r.r(.55,.95),r.r(.45,.7),.55,.85,.5);});ring(12,.3,2.5,(x,z,a)=>q('litter',x,z,a,.02,r.r(.5,.8),1,1,.02,.035));}
 if(k==1){ring(16,.15,.72,(x,z,a,i)=>{if(i%2)for(const e of[0,1.6])q('grass',x,z,a+e,1.3,r.r(.2,.32),1.2,.8,.05);else for(let j=0;j<3;j++)q('shrub',x,z,a+j*2.1,.9,r.r(.25,.36),1,.8);});ring(4,.2,.9,(x,z,a)=>q('litter',x,z,a,.02,.5,1,1,.02,.035));}
 if(k==2){ring(lod?26:52,0,.95,(x,z,a,i)=>{const h=(i%7)/7,d=hypot(x,z);q('shrub',x*(1-.3*h),z*(1-.3*h),Math.atan2(z,x)+r.r(-.6,.6),r.r(.3,1.1),r.r(.5,.75),1,.65+.5*h,.15,h*(1.15-.55*d));});ring(8,.7,1.5,(x,z,a)=>q('grass',x,z,a,1.3,r.r(.25,.4),1.2,.8,.05));}
 return M;}

// position ×1/16 m as 16 bit, normal, then u v cell shade as bytes; wood keeps metres along the branch in v, 8 m to the full byte range
export function pack(M){const n=M.v.length,P=new Int16Array(n*4),N=new Int8Array(n*4),K=new Uint8Array(n*4),I=new Uint16Array(M.i);M.v.forEach(([p,m,u,v,c,ao],i)=>{const l=norm(m);for(let e=0;e<3;e++){P[i*4+e]=Math.round(clamp(p[e]/16,-1,1)*32767);N[i*4+e]=Math.round(l[e]*127);}K.set([Math.round(clamp(u)*255),Math.round(clamp(c==16?v/14:v)*255),c,Math.round(clamp(ao)*255)],i*4);});return{P,N,K,I};}
export function bundle(){const L=[],head=[];let off=0;const put=(name,M)=>{const q=pack(M),h={name,v:q.P.length/4,i:q.I.length,o:off};for(const a of[q.P,q.N,q.K,q.I]){const b=new Uint8Array(a.buffer);L.push(b);off+=b.length;if(off%4){const z=4-off%4;L.push(new Uint8Array(z));off+=z;}}head.push(h);};
 SPECIES.forEach((s,k)=>tree(s,k).forEach((M,l)=>put(s.name+l,M)));for(const k of[0,1,2])for(const l of[0,1])put('under'+k+l,under(k,l));const o=new Uint8Array(off);let p=0;for(const b of L){o.set(b,p);p+=b.length;}return{head,bin:o};}
