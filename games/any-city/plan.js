// Plans a long drive on the light, small-scale map: only the main roads, a few hundred kilobytes to a few megabytes for a whole country.
const {hypot,min,max,floor,ceil,round,PI,cos,atan,sinh}=Math;
const SP={motorway:110,trunk:78,primary:56,secondary:44,tertiary:34},RK={motorway:7,trunk:6,primary:5,secondary:4,tertiary:3};
const kmAt=v=>40075*cos(atan(sinh(PI*(1-2*v))));                    // width of the world in km at this height of the map
export const nameOf=p=>p['name:en']||p['name:latin']||p.name||'';
class Heap{constructor(){this.q=[];}push(f,i){const Q=this.q;let c=Q.length;Q.push([f,i]);while(c){const p=(c-1)>>1;if(Q[p][0]<=Q[c][0])break;[Q[p],Q[c]]=[Q[c],Q[p]];c=p;}}
 pop(){const Q=this.q,r=Q[0],e=Q.pop();if(Q.length){Q[0]=e;let c=0;for(;;){let m=c;for(const k of[2*c+1,2*c+2])if(k<Q.length&&Q[k][0]<Q[m][0])m=k;if(m==c)break;[Q[m],Q[c]]=[Q[c],Q[m]];c=m;}}return r;}get n(){return this.q.length;}}
async function pool(L,n,f){let i=0;await Promise.all([...Array(n)].map(async()=>{while(i<L.length)await f(L[i++]);}));}
// a town to be surprised by, some way off
export async function pick(a,lo,hi,skip,tile){const z=7,n=2**z,km=kmAt(a[1])/n,r=min(2,ceil(hi/km)),S=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const X=floor(a[0]*n)+i,Y=floor(a[1]*n)+j,d=hypot(max(0,X-a[0]*n,a[0]*n-X-1),max(0,Y-a[1]*n,a[1]*n-Y-1))*km;if(d<hi)S.push([X,Y]);}
 const o=[];await pool(S,4,async([X,Y])=>{let L;try{L=await tile(z,X,Y,['place']);}catch{return;}for(const f of L.place||[]){const p=f.g[0]?.[0],nm=nameOf(f.p);if(!p||!nm||!/^(city|town)$/.test(f.p.class)||p[0]<0||p[0]>=1||p[1]<0||p[1]>=1)continue;const u=(X+p[0])/n,v=(Y+p[1])/n,d=hypot(u-a[0],v-a[1])*kmAt(a[1]);if(d>=lo&&d<=hi&&!skip.includes(nm))o.push({name:nm,u,v,d});}});return o;}
export async function plan(a,b,tile,wide=0,tight=0,wild=0){const K=kmAt((a[1]+b[1])/2),D=hypot(a[0]-b[0],a[1]-b[1])*K,z=D>900?6:D>320?7:D>120?8:D>45?9:10,n=2**z,A=[a[0]*n,a[1]*n],B=[b[0]*n,b[1]*n],d=hypot(A[0]-B[0],A[1]-B[1]),want=new Map(),R=(z>8?.75:.62)+wide*.9,m=ceil(d*4)+1;
 for(let i=0;i<=m;i++){const x=A[0]+(B[0]-A[0])*i/m,y=A[1]+(B[1]-A[1])*i/m;for(let X=floor(x-R);X<=floor(x+R);X++)for(let Y=floor(y-R);Y<=floor(y+R);Y++)if(X>=0&&Y>=0&&X<n&&Y<n)want.set(X+','+Y,[X,Y]);}
 const Q=4096,id=new Map(),px=[],py=[],adj=[],ends=[],place=[],km=K/n/Q;let kb=0;const node=(x,y)=>{const k=x*4194304+y;let i=id.get(k);if(i==null){id.set(k,i=px.length);px.push(x);py.push(y);adj.push([]);}return i;},link=(i,j,sp,rk)=>{const l=hypot(px[i]-px[j],py[i]-py[j])*km;adj[i].push(j,l,l/sp,rk);adj[j].push(i,l,l/sp,rk);};
 await pool([...want.values()],6,async([X,Y])=>{let L;try{L=await tile(z,X,Y,['transportation','place']);}catch(e){if(!wild)throw e;L={};}kb+=L.kb||0;
  for(const f of L.place||[]){const p=f.g[0]?.[0],nm=nameOf(f.p);if(p&&nm&&/^(city|town)$/.test(f.p.class)&&p[0]>=0&&p[0]<1&&p[1]>=0&&p[1]<1)place.push({name:nm,u:(X+p[0])/n,v:(Y+p[1])/n,c:f.p.class=='city'?1:0,r:f.p.rank??20});}
  for(const f of L.transportation||[]){const sp=SP[f.p.class];if(f.t!=2||!sp||f.p.ramp&&z>8&&0)continue;for(const g of f.g){let q=-1;for(const p of g){const i=node(round((X+min(1,max(0,p[0])))*Q),round((Y+min(1,max(0,p[1])))*Q));if(q>=0&&q!=i)link(q,i,sp,RK[f.p.class]);else if(q<0)ends.push(i);q=i;}if(q>=0)ends.push(q);}}});
 if(px.length<2&&!wild)return null;
 // simplified lines do not quite touch each other: join every loose end to what lies beside it
 const C=16,seg=new Map(),put=(k,v)=>{const q=seg.get(k);q?q.push(v):seg.set(k,[v]);};for(let i=0;i<px.length;i++)for(let k=0;k<adj[i].length;k+=4){const j=adj[i][k];if(j<i)continue;const s=max(1,ceil(hypot(px[i]-px[j],py[i]-py[j])/C));let l='';for(let q=0;q<=s;q++){const c=floor((px[i]+(px[j]-px[i])*q/s)/C)*4194304+floor((py[i]+(py[j]-py[i])*q/s)/C);if(c!=l)put(l=c,[i,j]);}}
 const tol=z<8?7:5;for(const e of new Set(ends)){const near=new Map();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const[i,j]of seg.get((floor(px[e]/C)+a)*4194304+floor(py[e]/C)+b)||[]){if(i==e||j==e)continue;const dx=px[j]-px[i],dy=py[j]-py[i],t=min(1,max(0,((px[e]-px[i])*dx+(py[e]-py[i])*dy)/(dx*dx+dy*dy||1))),w=hypot(px[e]-px[i]-dx*t,py[e]-py[i]-dy*t);if(w<=tol){const c=t<.5?i:j,o=near.get(c);if(o==null||w<o)near.set(c,w);}}for(const c of near.keys())link(e,c,60,4);}
 // from every main road near the start to every main road near the end
 const hook=([x,y],t)=>{if(!px.length)return[];x*=Q;y*=Q;let b=1e9;for(let i=0;i<px.length;i++)b=min(b,hypot(px[i]-x,py[i]-y));const o=[],lim=b+(t?max(2,.7/km):max(4,9/km*.35));for(let i=0;i<px.length;i++){const w=hypot(px[i]-x,py[i]-y);if(w<lim)o.push([i,w*km]);}return b*km>60?[]:o;},HS=hook(A,tight).map(([i,w])=>[i,w*1.25/32,0]),HE=new Map(hook(B).map(([i,w])=>[i,[w*1.25/32,0]]));if(!wild&&(!HS.length||!HE.size))return null;
 // cross-country: a coarse net of open ground and water, so slow that it is only used where the roads leave a gap
 if(wild){const G=32,g=Q/G,OFF=10,roads=px.length,cell=new Set(want.keys()),net=(i,j)=>cell.has(floor(i/G)+','+floor(j/G))?node(i*g,j*g):-1;
  for(const[X,Y]of want.values())for(let a=0;a<G;a++)for(let b=0;b<G;b++){const i=X*G+a,j=Y*G+b,o=net(i,j);for(const[p,q]of[[1,0],[0,1],[1,1],[1,-1]]){const e=net(i+p,j+q);if(e>=0)link(o,e,OFF,-1);}}
  for(let i=0;i<roads;i++){const e=net(round(px[i]/g),round(py[i]/g));if(e>=0&&e!=i)link(i,e,OFF,-1);}
  const by=([x,y],f)=>{for(const a of[0,1])for(const b of[0,1]){const e=net(floor(x*G)+a,floor(y*G)+b);if(e>=0)f(e,hypot(px[e]-x*Q,py[e]-y*Q)*km/OFF);}};by(A,(e,c)=>HS.push([e,c,-1]));by(B,(e,c)=>{if(!(HE.get(e)?.[0]<c))HE.set(e,[c,-1]);});}
 const cost=new Float64Array(px.length).fill(1e18),via=new Int32Array(px.length).fill(-1),vk=new Int8Array(px.length),H=new Heap(),h=i=>hypot(px[i]-B[0]*Q,py[i]-B[1]*Q)*km/112;for(const[i,c,k]of HS){if(c<cost[i]){cost[i]=c;vk[i]=k;H.push(c+h(i),i);}}
 let end=-1,best=1e18;while(H.n){const[f,i]=H.pop();if(f>=best)break;const c=cost[i];if(f>c+h(i)+1e-9)continue;const e=HE.get(i);if(e!=null&&c+e[0]<best){best=c+e[0];end=i;}for(let k=0,L=adj[i];k<L.length;k+=4){const j=L[k],t=c+L[k+2];if(t<cost[j]){cost[j]=t;via[j]=i;vk[j]=L[k+3];H.push(t+h(j),j);}}}
 if(end<0)return null;const I=[];for(let i=end;i>=0;i=via[i])I.push(i);I.reverse();let P=[[a[0],a[1],0]];for(const i of I)P.push([px[i]/Q/n,py[i]/Q/n,P.length==1&&vk[i]>0?0:vk[i]]);P.push([b[0],b[1],HE.get(end)[1]]);
 // off the road it goes dead straight
 if(wild){const S=[P[0]];for(let i=1;i<P.length;i++){if(P[i][2]>=0){S.push(P[i]);continue;}while(P[i+1]?.[2]<0)i++;const[x0,y0]=S.at(-1),[x1,y1]=P[i],m=max(1,ceil(hypot(x1-x0,y1-y0)*kmAt((y0+y1)/2)/5));for(let k=1;k<=m;k++)S.push([x0+(x1-x0)*k/m,y0+(y1-y0)*k/m,-1]);}P=S;}
 const o=new Float64Array(P.length*4);let s=0;P.forEach((p,i)=>{if(i)s+=hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])*kmAt(p[1]);o.set([p[0],p[1],p[2],s],i*4);});
 // the towns along the way, in the order in which they come
 const T=new Map();for(const q of place){let b=1e9,at=0;for(let i=1;i<P.length;i++){const[ax,ay]=P[i-1],dx=P[i][0]-ax,dy=P[i][1]-ay,t=min(1,max(0,((q.u-ax)*dx+(q.v-ay)*dy)/(dx*dx+dy*dy||1))),w=hypot(q.u-ax-dx*t,q.v-ay-dy*t)*kmAt(q.v);if(w<b){b=w;at=o[(i-1)*4+3]+(o[i*4+3]-o[(i-1)*4+3])*t;}}if(b<(q.c?16:7)&&!(T.get(q.name)?.off<b))T.set(q.name,{...q,off:b,km:at});}
 return{pts:o,km:s,h:best,z,tiles:want.size,kb,nodes:px.length,places:[...T.values()].sort((a,b)=>a.km-b.km)};}
