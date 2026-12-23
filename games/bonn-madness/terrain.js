// The real ground: a 5 m height grid with 1.25 m detail along ramps and cuttings, drawn in tiles, with the streets laid onto it.
import * as THREE from 'three';
const {PI,sin,cos,min,max,abs,floor,ceil,hypot,round}=Math,lerp=(a,b,t)=>a+(b-a)*t;
// keep only the graphics card's copy of a tile
export const slim=g=>{g.computeBoundingSphere();const f=function(){this.array=null;};for(const k in g.attributes)g.attributes[k].onUpload(f);g.index?.onUpload(f);return g;};
export async function inflate(parts,size){ // base64 pieces of a zlib stream whose bytes are stored plane by plane
 const s=atob(parts.join('')),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 const r=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),n=r.length/size,o=new Uint8Array(r.length);for(let k=0;k<size;k++)for(let i=0;i<n;i++)o[i*size+k]=r[k*n+i];return size==2?new Int16Array(o.buffer):new Int32Array(o.buffer);}
// the ground in 1040 m pieces; far away, or before a piece has arrived, a 65 m grid stands in
export const CH=1040;const N1=CH/5+1;
const tri=(A,B,c,d,a,b)=>a+b<=1?A+(B-A)*a+(c-A)*b:d+(c-d)*(1-a)+(B-d)*(1-b);
export function createHeights(F){const M=new Map(),far=(x,z)=>{let u=min(F.nx-1.001,max(0,(x-F.x0)/F.st)),v=min(F.nz-1.001,max(0,(z-F.z0)/F.st));const i=u|0,j=v|0,k=j*F.nx+i;return tri(F.h[k],F.h[k+1],F.h[k+F.nx],F.h[k+F.nx+1],u-i,v-j)/10;};let lk=null,lc=null;
 const ck=(cx,cz)=>cx*1024+cz,get=(x,z)=>{const k=ck(floor(x/CH),floor(z/CH));if(k!==lk||!lc){lk=k;lc=M.get(k);}return lc;};
 const H=(x,z)=>{const c=get(x,z);if(!c)return far(x,z);let u=(x-c.x0)/5,v=(z-c.z0)/5;const i=min(N1-2,u|0),j=min(N1-2,v|0),k=j*N1+i,r=c.ref[k],C=c.C;u-=i;v-=j;if(r<0)return tri(C[k],C[k+1],C[k+N1],C[k+N1+1],u,v);u*=4;v*=4;const a=min(3,u|0),b=min(3,v|0),q=r*25+b*5+a,R=c.R;return tri(R[q],R[q+1],R[q+5],R[q+6],u-a,v-b);};
 async function add(cx,cz,e){const[dl,ri,rv]=await Promise.all([inflate(e.h,2),e.n?inflate([e.ri],4):[],e.n?inflate(e.rv,2):[]]),C=new Float32Array(N1*N1);let col=0;for(let j=0;j<N1;j++){let v=col=j?col+dl[j*N1]:dl[0];C[j*N1]=v*.02;for(let i=1;i<N1;i++){v+=dl[j*N1+i];C[j*N1+i]=v*.02;}}
  const n=e.n,R=new Float32Array(n*25),ref=new Int32Array(N1*N1).fill(-1);let id=0,p0=0;for(let k=0;k<n;k++){id+=ri[k];ref[floor(id/(N1-1))*N1+id%(N1-1)]=k;let v=p0+=rv[k];R[k*25]=v*.02;for(let q=1;q<25;q++){v+=rv[q*n+k];R[k*25+q]=v*.02;}}
  M.set(ck(cx,cz),{x0:cx*CH,z0:cz*CH,C,R,ref,hole:e.x?new Set(e.x):null});lk=null;}
 return{H,far,add,drop(cx,cz){M.delete(ck(cx,cz));lk=null;},at:get,F};}

export function createTerrain({D,HT,scene,renderer,tex:X,TILE,touch,Mesh3,NRM}){
 const{H,F}=HT,N=TILE/5,[W0,Z0,W1,Z1]=D.world;
 // ---------- what lies on the ground, painted from above piece by piece into one repeating texture: red park, green paving, blue cobbles, white asphalt, red+green field, red+blue ballast
 const S=touch?.4:.5,PX=CH*S,SL=touch?5:6,SP=SL*CH,mod=(a,b)=>((a%b)+b)%b,box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of p){a=min(a,q[0]);b=min(b,q[1]);c=max(c,q[0]);d=max(d,q[1]);}return[a,b,c,d];},rb=D.roads.map(r=>[box(r.p),r]),lb=D.rail.map(r=>[box(r[1]),r]);
 const gt=new THREE.WebGLRenderTarget(PX*SL,PX*SL,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:4}),cv=document.createElement('canvas');cv.width=cv.height=PX;const g=cv.getContext('2d',{alpha:false}),ct=new THREE.CanvasTexture(cv);ct.flipY=false;ct.generateMipmaps=false;ct.minFilter=ct.magFilter=THREE.NearestFilter;
 const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(0,1,1,0,-1,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(.5,.5,0),new THREE.ShaderMaterial({uniforms:{t:{value:ct}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}',depthTest:false,depthWrite:false}));qs.add(qm);
 function paint(cx,cz,c){const X0=cx*CH,Y0=cz*CH,q=p=>[(p[0]-X0)*S,(p[1]-Y0)*S],fill=(L,s)=>{if(!L)return;g.fillStyle=s;for(const rs of L){g.beginPath();for(const r of rs){r.forEach((p,i)=>g[i?'lineTo':'moveTo'](...q(p)));g.closePath();}g.fill('evenodd');}},line=(p,w,s)=>{g.strokeStyle=s;g.lineWidth=w*S;g.beginPath();p.forEach((v,i)=>g[i?'lineTo':'moveTo'](...q(v)));g.stroke();},hit=b=>b[0]<X0+CH+20&&b[2]>X0-20&&b[1]<Y0+CH+20&&b[3]>Y0-20;
  g.fillStyle='#000';g.fillRect(0,0,PX,PX);g.lineJoin='round';fill(c.fd,'#ff0');fill(c.pk,'#f00');fill(c.pv,'#0f0');fill(c.pl,'#00f');const R=rb.filter(v=>hit(v[0])).map(v=>v[1]);
  for(const r of R)if(r.k=='a')line(r.p,r.w+4.4,'#0f0');for(const[b,[m,p]]of lb)if(m&&hit(b))line(p,7.5,'#f0f');for(const r of R)line(r.p,r.k=='b'?25:r.w,r.k=='c'?'#00f':'#fff');
  ct.needsUpdate=true;const o=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.autoClear=false;const a=mod(cx,SL)*PX,b=mod(cz,SL)*PX;gt.viewport.set(a,b,PX,PX);gt.scissor.set(a,b,PX,PX);gt.scissorTest=true;renderer.setRenderTarget(gt);renderer.render(qs,qc);renderer.setRenderTarget(o);renderer.autoClear=ac;}
 const mat=new THREE.MeshStandardMaterial({roughness:1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{tG:{value:gt.texture},tA:{value:X.grass},tP:{value:X.paver},tC:{value:X.cobble},tR:{value:X.asphalt}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec2 vP;uniform sampler2D tG,tA,tP,tC,tR;`).replace('#include <map_fragment>',`vec3 w=texture2D(tG,vP/${SP.toFixed(1)}).rgb,i=1.-w;vec3 gr=texture2D(tA,vP/19.).rgb*.55+texture2D(tA,vP/5.3).rgb*.45,as=texture2D(tR,vP/9.).rgb;float dry=texture2D(tA,vP/170.).g*3.;
   vec3 c=i.r*i.g*i.b*gr*mix(vec3(1.5,1.75,1.25),vec3(2.1,1.95,1.7),clamp(dry-.1,0.,1.))+w.r*i.g*i.b*gr*vec3(1.7,2.3,1.2)+w.r*w.g*i.b*gr*vec3(3.1,2.3,1.15)+i.r*w.g*i.b*texture2D(tP,vP/4.).rgb+i.r*i.g*w.b*texture2D(tC,vP/5.).rgb+w.r*w.g*w.b*as+w.r*i.g*w.b*as*vec3(1.7,1.5,1.35)+i.r*w.g*w.b*as*1.4;
   float sl=clamp((.82-normalize(vNormal*mat3(viewMatrix)).y)*4.,0.,1.);c=mix(c,texture2D(tP,vP/3.).rgb*.75,sl);diffuseColor.rgb*=c;`);};
 // ---------- one tile of ground at three levels of detail
 const LOW=.1,farMat=new THREE.MeshStandardMaterial({color:0x5a5f3c,roughness:1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}),nh=(x,z,d,f)=>{const X=(f(x-d,z)-f(x+d,z))/(2*d),Z=(f(x,z-d)-f(x,z+d))/(2*d),l=hypot(X,1,Z);return[X/l,1/l,Z/l];};
 function ground(tx,tz,lod){const P=[],Q=[],I=[],ox=tx*TILE,oz=tz*TILE,c=lod<3?HT.at(ox+1,oz+1):null,st=lod<3?[5,10,20][lod]:65,n=TILE/st,f=c?H:HT.far,low=c?LOW:.8,C=c?.C,R=c?.R,i0=c?(ox-c.x0)/5:0,j0=c?(oz-c.z0)/5:0,sk=st/5;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=ox+i*st,z=oz+j*st;P.push(x,(c?C[(j0+j*sk)*N1+i0+i*sk]:f(x,z))-low,z);Q.push(...nh(x,z,c?5:65,f));}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i,r=lod?-1:c.ref[(j0+j)*N1+i0+i];if(!lod&&c.hole?.has((j0+j)*N1+i0+i))continue;if(r<0){I.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);continue;}
   const b0=P.length/3,X=ox+i*5,Z=oz+j*5,d=1.25,h=(a,b)=>R[r*25+b*5+a];for(let b=0;b<5;b++)for(let a=0;a<5;a++){P.push(X+a*d,h(a,b)-LOW,Z+b*d);const gx=(h(max(0,a-1),b)-h(min(4,a+1),b))/(d*(min(4,a+1)-max(0,a-1))),gz=(h(a,max(0,b-1))-h(a,min(4,b+1)))/(d*(min(4,b+1)-max(0,b-1))),l=hypot(gx,1,gz);Q.push(gx/l,1/l,gz/l);}
   for(let b=0;b<4;b++)for(let a=0;a<4;a++){const k=b0+b*5+a;I.push(k,k+5,k+1,k+1,k+5,k+6);}}
  // skirts hide the seams between levels of detail
  const E=[];for(let i=0;i<=n;i++)E.push([i,i<n?i+1:-1,0],[n*(n+1)+i,i<n?n*(n+1)+i+1:-1,1],[i*(n+1),i<n?(i+1)*(n+1):-1,1],[i*(n+1)+n,i<n?(i+1)*(n+1)+n:-1,0]);for(const[a,b,f]of E){if(b<0)continue;const k=P.length/3,d=lod>2?12:lod?3:1.2;for(const v of[a,b])P.push(P[v*3],P[v*3+1]-d,P[v*3+2]),Q.push(Q[v*3],Q[v*3+1],Q[v*3+2]);f?I.push(a,k,b,b,k,k+1):I.push(a,b,k,b,k+1,k);}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));G.setIndex(I);const m=new THREE.Mesh(slim(G),lod<3?mat:farMat);m.renderOrder=-9;m.receiveShadow=lod<2;return m;}
 // ---------- streets on the ground
 const dm=new THREE.MeshStandardMaterial({map:X.asphalt,roughnessMap:X.wet,roughness:1,metalness:.08,envMapIntensity:1.5,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 dm.onBeforeCompile=s=>{Object.assign(s.uniforms,{tP:{value:X.paver},tC:{value:X.cobble}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aT;varying float vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vT;uniform sampler2D tP,tC;').replace('#include <map_fragment>','vec4 kA=texture2D(map,vMapUv),kP=texture2D(tP,vMapUv),kC=texture2D(tC,vMapUv);diffuseColor*=vT<.5?kA:vT<1.5?kP:vT<2.5?kC:vec4(1.);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=vT<.5?roughnessFactor:vT<1.5?min(1.,roughnessFactor*1.2):vT<2.5?roughnessFactor*.6:.6;');};
 const by=new Map(),put=(k,v)=>(by.get(k)??by.set(k,{s:[],j:[],b:[],r:[],l:[]}).get(k)),tk=(x,z)=>floor(x/TILE)+','+floor(z/TILE);
 const dense=(p,d)=>{const o=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/d));for(let k=1;k<=n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]);}return o;};
 const JG=new Map(),jk=(x,z)=>floor(x/30)*4096+floor(z/30);for(const q of D.jn){const k=jk(q[0],q[1]);(JG.get(k)??JG.set(k,[]).get(k)).push(q);put(tk(q[0],q[1])).j.push(q);}
 const atJ=(x,z,m)=>{for(const i of[-1,0,1])for(const j of[-1,0,1])for(const q of JG.get(jk(x+i*30,z+j*30))||[])if(hypot(x-q[0],z-q[1])<q[2]+m)return true;return false;};
 for(const r of D.roads){if(r.k=='b')continue;const p=dense(r.p,4.5),nn=p.map((_,i)=>NRM(p,i));let acc=0;const cum=[0];for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);put(tk((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2)).s.push([r,p[i-1],p[i],nn[i-1],nn[i],acc,l]);acc+=l;cum.push(acc);}
  if(r.k=='c'||r.k=='s')continue;const h=r.w/2;let ci=1;const at=(t,o)=>{while(ci<p.length-1&&cum[ci]<t)ci++;while(ci>1&&cum[ci-1]>t)ci--;const a=p[ci-1],b=p[ci],l=cum[ci]-cum[ci-1]||1,q=(t-cum[ci-1])/l,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;return[lerp(a[0],b[0],q)-uz*o,lerp(a[1],b[1],q)+ux*o];},bar=(t,e,o,w)=>{const a=at(t,o+w),b=at(t+e,o+w),c=at(t+e,o),d=at(t,o);put(tk(d[0],d[1])).b.push([a,b,c,d]);};
  const lanes=r.o?(r.w>6.6?[0]:[]):(r.w>=6.6?(r.w>13?[-r.w/4,0,r.w/4]:[0]):[]);
  for(let t=4;t<acc-6;t+=8){const m=at(t+2,0);if(atJ(m[0],m[1],4.5))continue;for(const o of lanes)bar(t,3.6,o-.07,.14);if(r.w>9)for(const o of[-h+.3,h-.42]){bar(t,4,o,.12);bar(t+4,4,o,.12);}}
  if(r.k!='m'&&r.w>=6.5&&acc>45)for(const[P,t]of[[r.p[0],0],[r.p.at(-1),1]]){if(!atJ(P[0],P[1],.5))continue;const e=max(h,3.4)+3.2;for(let o=-h+.5;o<h-.6;o+=1.1)bar(t?acc-e-2.6:e,2.6,o,.55);}}
 for(const[m,l]of D.rail){const p=dense(l,5),nn=p.map((_,i)=>NRM(p,i));for(let i=1;i<p.length;i++)put(tk((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2)).l.push([m,p[i-1],p[i],nn[i-1],nn[i]]);}
 const WH=[1,1,1];
 function decals(k){const o=by.get(k);if(!o)return[];const M=[0,1,2].map(()=>[new Mesh3(),[]]);
  // a street stops at the edge of a cutting instead of hanging over it
  const lim=(s,p,n,e)=>{const c=s.lim??=[];if(c[e])return c[e];const y=H(p[0],p[1]),w=(s[0].w||3)/2+2.4,f=g=>{let o=0;for(let k=.5;;k+=.5){const v=min(k,w);if(abs(H(p[0]+n[0]*v*g,p[1]+n[1]*v*g)-y)>.32+v*.13)return o*g;o=v;if(v==w)return w*g+g;}};return c[e]=[f(-1),f(1)];};
  const rib=(L,t,s,o0,o1,y,uw,col=WH)=>{const[,a,b,na,nb,acc,l]=s;if(abs(H(a[0],a[1])-H(b[0],b[1]))>1.7)return;const la=lim(s,a,na,0),lb=lim(s,b,nb,1),P=(p,n,o)=>{const q=n==na?la:lb;o=min(q[1],max(q[0],o));const x=p[0]+n[0]*o,z=p[1]+n[1]*o;return[x,H(x,z)+y,z];},v0=(acc||0)/uw,v1=((acc||0)+(l||5))/uw,w=(o1-o0)/uw;M[L][0].quad(P(a,na,o1),P(b,nb,o1),P(b,nb,o0),P(a,na,o0),[w,v0,w,v1,0,v1,0,v0],col);M[L][1].push(t,t,t,t);};
  const disc=(L,t,x,z,r,y,uw)=>{const n=20;for(let i=0;i<n;i+=2){const yc=H(x,z),p=k=>{const u=cos(-k/n*2*PI),v=sin(-k/n*2*PI);let q=r;while(q>.6&&abs(H(x+u*q,z+v*q)-yc)>.35+q*.13)q-=.6;const X=x+u*q,Z=z+v*q;return[X,H(X,Z)+y,Z];},q=[[x,H(x,z)+y,z],p(i),p(i+1),p(i+2)];M[L][0].quad(...q,q.flatMap(v=>[v[0]/uw,v[2]/uw]));M[L][1].push(t,t,t,t);}};
  const h=r=>r.w/2;for(const s of o.s)if(s[0].k=='s')rib(0,0,s,-h(s[0]),h(s[0]),.05,9);for(const s of o.s)if(s[0].k=='a')rib(0,1,s,-h(s[0])-2.2,h(s[0])+2.2,.03,4);for(const q of o.j)if(q[3]!='c')disc(0,1,q[0],q[1],q[2]+2.2,.03,4);for(const s of o.s)if(s[0].k=='a'||s[0].k=='m')rib(0,3,s,-h(s[0])-.18,h(s[0])+.18,.045,4,[.72,.7,.68]);
  for(const s of o.s)if(s[0].k=='c')rib(1,2,s,-h(s[0]),h(s[0]),.05,5);for(const q of o.j)if(q[3]=='c')disc(1,2,q[0],q[1],q[2],.05,5);for(const s of o.s)if(s[0].k=='a'||s[0].k=='m')rib(1,0,s,-h(s[0]),h(s[0]),.055,9);
  for(const b of o.b){const e=b.map(p=>H(p[0],p[1]));if(max(...e)-min(...e)>.75)continue;M[2][0].quad(...b.map(p=>[p[0],H(p[0],p[1])+.065,p[1]]),[0,0,0,1,1,1,1,0],[.8,.75,.7]);M[2][1].push(3,3,3,3);}for(const q of o.j)if(q[3]!='c')disc(2,0,q[0],q[1],q[2],.06,9);
  for(const s of o.l){if(s[0])rib(2,3,s,-1.6,1.6,.06,3,[.1,.08,.075]);rib(2,3,s,-.78,-.68,.09,3,[.6,.55,.5]);rib(2,3,s,.68,.78,.09,3,[.6,.55,.5]);}
  const out=[];M.forEach(([m,t],i)=>{if(!m.i.length)return;const g=m.geo();g.setAttribute('aT',new THREE.Float32BufferAttribute(t,1));const q=new THREE.Mesh(slim(g),dm);q.renderOrder=-7+i;q.receiveShadow=true;out.push(q);});return out;}
 // ---------- streaming
 const live=new Map();let queue=[];const R0=touch?230:320,R1=touch?700:950,R2=2700,txs=[floor(W0/TILE),floor(W1/TILE)],tzs=[floor(Z0/TILE),floor(Z1/TILE)];
 const drop=k=>{const o=live.get(k);if(!o)return;for(const m of o.m){scene.remove(m);m.geometry.dispose();}live.delete(k);};
 function build(k,lod){const[a,b]=k.split(',').map(Number),m=[ground(a,b,lod)].filter(Boolean);if(!lod)m.push(...decals(k));drop(k);for(const q of m)scene.add(q);live.set(k,{lod,m});}
 function stream(x,z,all){queue=[];const ca=floor(x/TILE),cb=floor(z/TILE),q=ceil((R2+300)/TILE)+1;for(const k of live.keys()){const[a,b]=k.split(',').map(Number);if(abs(a-ca)>q||abs(b-cb)>q)drop(k);}for(let a=max(txs[0],ca-q);a<min(txs[1],ca+q);a++)for(let b=max(tzs[0],cb-q);b<min(tzs[1],cb+q);b++){const d=hypot(max(0,a*TILE-x,x-(a+1)*TILE),max(0,b*TILE-z,z-(b+1)*TILE)),k=a+','+b,o=live.get(k),e=o?50:0,l=d>R2?4:!HT.at((a+.5)*TILE,(b+.5)*TILE)?3:d<R0+(o?.lod==0?e:0)?0:d<R1+(o?.lod==1?e:0)?1:2;if(l==4){if(o&&d>R2+300)drop(k);}else if(!o||o.lod!=l)queue.push([d+(o?60:0),k,l]);}queue.sort((p,q)=>q[0]-p[0]);if(all)while(queue.length)work();}
 function work(){const q=queue.pop();if(q){const[a,b]=q[1].split(',').map(Number);if(q[2]==3||HT.at((a+.5)*TILE,(b+.5)*TILE))build(q[1],q[2]);}return!!q;}
 // ---------- the country around the map
 {const P=[],Q=[],I=[],n=F.nx,m=F.nz,h=(i,j)=>F.h[min(m-1,max(0,j))*n+min(n-1,max(0,i))]/10,far=14000;for(let j=-1;j<=m;j++)for(let i=-1;i<=n;i++){const x=i<0?-far:i==n?far:F.x0+i*F.st,z=j<0?-far:j==m?far:F.z0+j*F.st,ins=x>W0&&x<W1&&z>Z0&&z<Z1;P.push(x,h(i,j)-(ins?2.5:.6),z);const a=(h(i-1,j)-h(i+1,j))/130,b=(h(i,j-1)-h(i,j+1))/130,l=hypot(a,1,b);Q.push(a/l,1/l,b/l);}
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const k=j*(n+2)+i,X=P[k*3],Z=P[k*3+2],X1=P[(k+1)*3],ZZ=P[(k+n+2)*3+2];if(X>=W0&&X1<=W1&&Z>=Z0&&ZZ<=Z1)continue;I.push(k,k+n+2,k+1,k+1,k+n+2,k+n+3);}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));G.setIndex(I);const o=new THREE.Mesh(G,new THREE.MeshStandardMaterial({color:0x4d5a35,roughness:1}));o.renderOrder=-9.5;scene.add(o);}
 return{H,stream,work,live,paint,forget(cx,cz){for(const k of[...live.keys()]){const[a,b]=k.split(',').map(Number);if(floor(a/4)==cx&&floor(b/4)==cz)drop(k);}},get left(){return queue.length;}};
}
