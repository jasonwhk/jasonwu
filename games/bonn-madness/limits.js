// Posted speed limits: the sign beside the speedometer and the signs at the roadside where the limit changes.
import * as THREE from 'three';
const {PI,sin,cos,min,abs,floor,hypot,atan2}=Math,VAL=[0,5,7,10,20,30,40,50,60,70,80,100,120,130],COL=4;
// one sign, drawn in a square of side n: a red ring with the figure, the crossed-out disc for no limit, blue for a play street
function sign(g,v,n){const c=n/2;g.save();g.textAlign='center';g.textBaseline='middle';
 if(v==7){g.fillStyle='#fff';g.beginPath();g.roundRect(n*.03,n*.03,n*.94,n*.94,n*.14);g.fill();g.fillStyle='#1d56a8';g.beginPath();g.roundRect(n*.07,n*.07,n*.86,n*.86,n*.1);g.fill();g.fillStyle='#fff';}
 else{const d=(r,f)=>{g.fillStyle=f;g.beginPath();g.arc(c,c,n*r,0,7);g.fill();};d(.49,'#fff');if(v)d(.475,'#d0121b');d(v?.365:.44,v?'#fff':'#f4f2ee');g.fillStyle='#17131a';
  if(!v){g.strokeStyle='#4a474d';g.lineWidth=n*.035;g.beginPath();for(let i=-2;i<=2;i++){const o=i*n*.062,l=n*.27;g.moveTo(c-l+o,c+l+o);g.lineTo(c+l+o,c-l+o);}g.stroke();g.restore();return;}}
 g.font=`700 ${n*(v>99?.42:.54)}px "Barlow Condensed","Arial Narrow",sans-serif`;g.fillText(v,c,c+n*.03);g.restore();}
export const word=v=>v==0?'No speed limit':v==7?'Walking pace':'Speed limit '+v;

export function createLimits({nav,S,scene,H,roadY,nearRoad,wallDist,inTube}){
 // ---------- beside the speedometer
 const cv=document.getElementById('limit'),n=cv.width=cv.height=176;let shown=null,wait=0,cand=null,lost=0;
 function put(v){if(v===shown)return;shown=v;cv.classList.toggle('off',v==null);if(v==null)return;cv.getContext('2d').clearRect(0,0,n,n);sign(cv.getContext('2d'),v,n);cv.setAttribute('aria-label',word(v));cv.animate?.([{transform:'scale(1.28)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});}
 function update(dt){if((wait-=dt)>0)return;wait=.12;const e=nav.here();if(!e){if((lost+=.12)>1.6)put(null);cand=null;return;}lost=0;const v=e.lim;if(v<0||v===shown){cand=null;return;}   // a road without its own sign keeps the last one
  if(shown==null||cand===v){put(v);cand=null;}else cand=v;}   // crossing a junction must not make it flicker
 // ---------- at the roadside
 const N=nav.nodes,at=new Map(),CH=1040;
 for(const e of nav.edges){if(e.lim<0||e.r.r)continue;const A=N[e.a],inn=A.inn.filter(q=>q.a!=e.b&&q.lim>=0),B=N[e.b],val=q=>q.lim||999;if(!inn.length)continue;
  // a lower limit is posted for everyone turning in, a higher one only for those going straight on
  const h=atan2(B.x-A.x,B.z-A.z),ang=q=>{const d=h-atan2(A.x-N[q.a].x,A.z-N[q.a].z);return abs(atan2(sin(d),cos(d)));},on=inn.reduce((b,q)=>ang(q)<ang(b)?q:b);
  if(!inn.some(q=>val(q)>val(e))&&!(ang(on)<.6&&val(on)<val(e)))continue;const k=floor(A.x/CH)+','+floor(A.z/CH);(at.get(k)??at.set(k,[]).get(k)).push(e);}
 const ac=document.createElement('canvas');ac.width=ac.height=COL*128;{const g=ac.getContext('2d');g.fillStyle='#8b8f93';g.fillRect(0,0,COL*128,COL*128);VAL.forEach((v,i)=>{g.save();g.translate((i%COL)*128,floor(i/COL)*128);sign(g,v,128);g.restore();});}
 const map=new THREE.CanvasTexture(ac);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;const mat=new THREE.MeshLambertMaterial({map,color:0xb8b8b8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.16});
 const GREY=[(3.5)/COL,1-3.5/COL],tpl=v=>{const i=VAL.indexOf(v),face=v==7?new THREE.PlaneGeometry(.72,.72):new THREE.CircleGeometry(.4,22),back=face.clone().rotateY(PI),pole=new THREE.CylinderGeometry(.035,.035,2.75,6).translate(0,1.37,-.05);face.translate(0,2.45,0);back.translate(0,2.45,-.012);
  const P=[],U=[],M=[];for(const[g,f]of[[face,1],[back,0],[pole,0]]){const q=g.index?g.toNonIndexed():g,p=q.attributes.position,u=q.attributes.uv,m=q.attributes.normal;for(let j=0;j<p.count;j++){P.push(p.getX(j),p.getY(j),p.getZ(j));M.push(m.getX(j),m.getY(j),m.getZ(j));f?U.push((i%COL+u.getX(j))/COL,1-(floor(i/COL)+1-u.getY(j))/COL):U.push(...GREY);}}return{P,U,M};},T={};
 // on the right-hand edge, a little after the point where the limit changes, wherever there is room
 function spot(e){const A=N[e.a],B=N[e.b],ux=(B.x-A.x)/e.l,uz=(B.z-A.z)/e.l,w=e.r.w/2;for(const d of[9,5,14,2.5]){if(d>e.l&&d!=2.5)continue;const t=min(1,d/e.l),cx=A.x+(B.x-A.x)*t,cz=A.z+(B.z-A.z)*t,y=roadY(e.r,A.y,B.y,t,cx,cz);
   for(const o of[w+.7,w+.35]){const x=cx-uz*o,z=cz+ux*o,g=H(x,z);if(g-y>1.2||inTube(x,z))break;const up=y-g>1;if(up&&o>w+.5)continue;const n=nearRoad(x,z);if(!up&&(wallDist(x,z)<.35||n&&n.d<.25))continue;return[x,up?y:g,z,atan2(-ux,-uz)];}}return null;}
 function piece(X,Z,add){const P=[],U=[],M=[],seen=[];for(const e of at.get(floor(X/CH)+','+floor(Z/CH))||[]){const s=spot(e);if(!s||seen.some(q=>hypot(q[0]-s[0],q[2]-s[2])<7))continue;seen.push(s);const t=T[e.lim]??=tpl(e.lim),c=cos(s[3]),n=sin(s[3]);
   for(let i=0;i<t.P.length;i+=3){P.push(s[0]+t.P[i]*c+t.P[i+2]*n,s[1]+t.P[i+1],s[2]-t.P[i]*n+t.P[i+2]*c);M.push(t.M[i]*c+t.M[i+2]*n,t.M[i+1],-t.M[i]*n+t.M[i+2]*c);}U.push(...t.U);}
  if(!P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(M,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));const m=new THREE.Mesh(g,mat);scene.add(m);add(m);m.userData.n=seen.length;}
 return{update,piece,spot,at,get shown(){return shown;}};}
