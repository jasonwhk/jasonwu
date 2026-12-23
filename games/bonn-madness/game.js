import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createNav,pace} from './nav.js';
import {createLimits} from './limits.js';
import {createCams} from './cams.js';
import * as LK from './looks.js';
import {createPeople} from './people.js';
import {createSignals,createTrams} from './transit.js';
import {createGarage,CARS} from './garage.js';
import {createBuses} from './buses.js';
import {createTerrain,createHeights,inflate,slim,CH} from './terrain.js';

let buses=null,big=[],TE=null,H=()=>0,GH=null,own=null,nav=null,limits=null,speedcams=null,paused=false,people=null,film=null,signals=null,trams=null,TN=null;const cars=[];
const $=id=>document.getElementById(id), V3=THREE.Vector3, {PI,sin,cos,hypot,atan2,abs,min,max,exp,floor,round}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a));
let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, pick=a=>a[floor(rnd()*a.length)];
const touch=matchMedia('(pointer:coarse)').matches; if(touch)document.body.classList.add('touch');

// ---------- atmosphere: haze that glows towards the sun
const SUN=new V3(-.955,.105,.2).normalize();
const fogU={uFogSun:{value:new THREE.Color()},uSunDir:{value:SUN}};
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogW=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogW; uniform float fogDensity;\n#endif';
const setFogChunk=(r,g,b)=>`#ifdef USE_FOG
 float fD=length(vFogW); float fF=1.-exp(-fogDensity*fogDensity*fD*fD);
 float fS=pow(max(dot(normalize(vFogW),vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})),0.),4.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+fS*vec3(${r},${g},${b})),fF);
 gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,60.);
#endif`;
THREE.ShaderChunk.fog_fragment=setFogChunk('1.5','.75','.1');

const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.NoToneMapping; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.3,9000); scene.fog=new THREE.FogExp2(0xffffff,.00095);
const sun=new THREE.DirectionalLight(0xffffff,3); sun.castShadow=true; sun.shadow.mapSize.setScalar(touch?1024:2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:10,far:700}); sun.shadow.bias=-.0004; sun.shadow.normalBias=.35; scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x554455,.5); scene.add(hemi);

const skyU={uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uSun:{value:SUN},uGlow:{value:1},uNight:{value:0},uT:{value:0}};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
fragmentShader:`varying vec3 d;uniform vec3 uTop,uMid,uLow,uSun;uniform float uGlow,uNight,uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,uSun),0.);
 vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y));c=mix(c,uTop,smoothstep(.1,.62,y));
 c+=vec3(1.,.42,.1)*pow(s,5.)*.75*uGlow+vec3(1.,.6,.25)*pow(s,60.)*1.6*uGlow+vec3(1.,.75,.45)*smoothstep(.9991,.9996,s)*14.*uGlow;
 vec2 q=v.xz/(y+.09);float cl=smoothstep(.47,.78,fb(q*vec2(.55,1.25)+uT*.004+3.));cl*=smoothstep(.0,.12,y)*(1.-.35*y);
 vec3 lit=mix(vec3(.95,.3,.42),vec3(1.7,.72,.3),pow(s,2.));c=mix(c,mix(lit,vec3(.05,.04,.1),uNight),cl*.72);
 float st=step(.9975,h(floor(v.xz/(abs(v.y)+.3)*230.)))*smoothstep(.08,.4,y);c+=st*uNight*(1.-cl);
 gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),skyMat); sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky);
const skyScene=new THREE.Scene(); skyScene.add(new THREE.Mesh(sky.geometry,skyMat)); const pm=new THREE.PMREMGenerator(renderer); let envRT;

// ---------- canvas textures
function tex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(o.srgb!==false)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const speck=(g,w,h,n,a,b,al)=>{for(let i=0;i<n;i++){const v=floor(lerp(a,b,rnd()));g.fillStyle=`rgba(${v},${v},${v},${al})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}};
const blotch=(g,w,h,n,r0,r1,col)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=lerp(r0,r1,rnd());for(const dx of[-w,0,w])for(const dy of[-h,0,h]){const k=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);k.addColorStop(0,col);k.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.fillStyle=k;g.fillRect(x+dx-r,y+dy-r,2*r,2*r);}}};
const asphalt=tex(512,512,(g,w,h)=>{g.fillStyle='#47454c';g.fillRect(0,0,w,h);speck(g,w,h,16000,30,120,.35);blotch(g,w,h,16,40,120,'rgba(20,18,26,.35)');});
const wet=tex(512,512,(g,w,h)=>{g.fillStyle='rgb(0,165,0)';g.fillRect(0,0,w,h);blotch(g,w,h,26,30,110,'rgba(0,18,0,.95)');},{srgb:false});
const paver=tex(256,256,(g,w,h)=>{g.fillStyle='#8d8480';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=120+rnd()*34;g.fillStyle=`rgb(${v+6},${v},${v-4})`;g.fillRect(x*32+(y%2)*16+1,y*32+1,30,30);}speck(g,w,h,3000,60,180,.2);});
const cobble=tex(256,256,(g,w,h)=>{g.fillStyle='#4c3d3a';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<17;x++){const v=100+rnd()*50;g.fillStyle=`rgb(${v+18},${v},${v-8})`;g.beginPath();g.roundRect(x*16-(y%2)*8+1,y*16+1,14,14,4);g.fill();}});
const grass=tex(512,512,(g,w,h)=>{g.fillStyle='#4c5a33';g.fillRect(0,0,w,h);blotch(g,w,h,40,30,110,'rgba(84,92,46,.5)');blotch(g,w,h,30,20,80,'rgba(44,58,34,.5)');for(let i=0;i<14000;i++){g.fillStyle=`rgba(${60+rnd()*60},${80+rnd()*60},${30+rnd()*30},.35)`;g.fillRect(rnd()*w,rnd()*h,1,3);}});
const FAC=[LK.facade('ornate'),LK.facade('plain'),LK.facade('brick'),LK.facade('modern')],baseShop=LK.shopFront(),baseHome=LK.groundFloor(),railMat=LK.railing(),awnMat=LK.awning(),propMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,side:THREE.DoubleSide});
const roofMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,map:tex(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let y=0;y<16;y++){g.fillStyle='#0004';g.fillRect(0,y*16,256,2);for(let x=0;x<16;x++){g.fillStyle=`rgba(0,0,0,${rnd()*.22})`;g.fillRect(x*16+(y%2)*8,y*16,15,15);}}})});
const SIGNS=['Bäckerei','Kiosk','Eiscafé','Hotel','Kino','Bar','Döner','Apotheke','Blumen','Buchladen','Friseur','Casino','Imbiss','Café','Disco','Pizza','Restaurant','Supermarkt','Mode','Juwelier','Optiker','Fahrräder','Weine','Musik'],NEON=['#ff4f9a','#4fe3ff','#ffc04f','#ff5a4a','#b06cff','#58ffb0'];
let signTex;const makeSigns=()=>signTex=tex(1024,2048,(g,W)=>{g.fillStyle='#120814';g.fillRect(0,0,W,2*W);g.textAlign='center';g.textBaseline='middle';SIGNS.forEach((s,i)=>{const x=(i%2)*512+256,y=floor(i/2)*128+64,c=NEON[i%6];g.font=(i%3?'600 82px "Barlow Condensed",Arial':'italic 700 74px Georgia');g.shadowColor=c;g.shadowBlur=26;g.fillStyle=c;g.fillText(s,x,y+4,440);g.fillText(s,x,y+4,440);g.shadowBlur=0;g.fillStyle='#fff';g.globalAlpha=.55;g.fillText(s,x,y+4,440);g.globalAlpha=1;});});
const signUV=i=>{const u=(i%2)/2,v=1-(floor(i/2)+1)/16;return[u,v,u+.5,v,u+.5,v+1/16,u,v+1/16];};
const signMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.9,1.9)});

// ---------- mesh builder
class Mesh3{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
 quad(a,b,c,d,uv,col=[1,1,1]){const k=this.p.length/3,e1=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],e2=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=hypot(...n);n=l>1e-9?n.map(v=>v/l):[0,1,0];this.p.push(...a,...b,...c,...d);this.n.push(...n,...n,...n,...n);this.u.push(...uv);this.c.push(...col,...col,...col,...col);this.i.push(k,k+1,k+2,k,k+2,k+3);}
 tri(a,b,c,uv,col=[1,1,1]){const k=this.p.length/3;const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=hypot(...n);n=l>1e-9?n.map(q=>q/l):[0,1,0];this.p.push(...a,...b,...c);this.n.push(...n,...n,...n);this.u.push(...uv);this.c.push(...col,...col,...col);this.i.push(k,k+1,k+2);}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g;}
 to(mat,o={}){if(!this.i.length)return null;const m=new THREE.Mesh(this.geo(),mat);Object.assign(m,o);scene.add(m);return m;}}
let tier=0;const TILE=260,tiles=[];const thin=r=>tier<1?r:r>330&&r<950?r*.6:r<=330?r*.7:r,addTile=(m,x,z,r)=>{tiles.push({m,x,z,r:thin(r),ck:own});scene.add(m);};
function tiled(items,geo,mat,place,range,cast=true){const by={};for(const it of items){const k=floor(it.x/TILE)+','+floor(it.z/TILE);(by[k]??=[]).push(it);}const o=new THREE.Object3D(),c=new THREE.Color();
 for(const k in by){const m=new THREE.InstancedMesh(geo,mat,by[k].length);by[k].forEach((it,i)=>{o.rotation.set(0,0,0);o.scale.setScalar(1);place(it,o,c);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(it.col)m.setColorAt(i,c.set(it.col));});m.castShadow=cast;m.receiveShadow=false;m.computeBoundingSphere();const[a,b]=k.split(',').map(Number);addTile(m,(a+.5)*TILE,(b+.5)*TILE,range);}}

// ---------- spatial lookups
const CELL=30,cells=new Map(),key=(x,z)=>floor(x/CELL)*4096+floor(z/CELL);
function unbox(b){for(const[k,L]of cells){const i=L.indexOf(b);if(i>=0){L.splice(i,1);if(!L.length)cells.delete(k);}}}
function addBox(x,z,a,w,d,y){const b={x,z,ck:own,y:y??H(x,z),c:cos(a),s:sin(a),w:w/2,d:d/2},r=hypot(w,d)/2+3;for(let i=floor((x-r)/CELL);i<=floor((x+r)/CELL);i++)for(let j=floor((z-r)/CELL);j<=floor((z+r)/CELL);j++){const k=i*4096+j;own?.keys.add(k);(cells.get(k)??cells.set(k,[]).get(k)).push(b);}return b;}
const wsegs=new Map();function addWall(x1,z1,x2,z2,y,b,t){const dx=x2-x1,dz=z2-z1,l=hypot(dx,dz);if(l<.05)return;const s={x:x1,z:z1,dx:dx/l,dz:dz/l,l,nx:dz/l,nz:-dx/l,y,b,t,ck:own},m=1.3;for(let i=floor((min(x1,x2)-m)/CELL);i<=floor((max(x1,x2)+m)/CELL);i++)for(let j=floor((min(z1,z2)-m)/CELL);j<=floor((max(z1,z2)+m)/CELL);j++){const k=i*4096+j;own?.keys.add(k);(wsegs.get(k)??wsegs.set(k,[]).get(k)).push(s);}}
function wallDist(x,z){let d=99;for(const s of wsegs.get(key(x,z))||[]){if(s.y!=null)continue;const t=clamp((x-s.x)*s.dx+(z-s.z)*s.dz,0,s.l);d=min(d,hypot(x-s.x-s.dx*t,z-s.z-s.dz*t));}return d;}
const segs=new Map();let ROADS=[],BR=null,WB,EB;
function addSeg(r,a,b){const n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/CELL)),s={r,a,b},seen=new Set();for(let t=0;t<=n*2;t++){const x=lerp(a[0],b[0],t/n/2),z=lerp(a[1],b[1],t/n/2);for(const i of[-1,0,1])for(const j of[-1,0,1]){const k=key(x+i*CELL,z+j*CELL);if(!seen.has(k)){seen.add(k);(segs.get(k)??segs.set(k,[]).get(k)).push(s);}}}}
const ceil=Math.ceil;
function nearRoad(x,z){let best=null,bd=1e9;for(const s of segs.get(key(x,z))||[]){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz),0,1),px=s.a[0]+dx*t,pz=s.a[1]+dz*t,d=hypot(x-px,z-pz)-s.r.w/2;if(d<bd){bd=d;best={r:s.r,d,x:px,z:pz,dx,dz};}}return best;}
const bankX=(L,z)=>{const u=clamp((z-L[0][1])/12,0,L.length-1.001),i=u|0;return lerp(L[i][0],L[i+1][0],u-i);};
const waterY=z=>{const u=clamp((z-WB[0][1])/12,0,D.wl.length-1.001),i=u|0;return lerp(D.wl[i],D.wl[i+1],u-i);};
const inRiver=(x,z)=>x>bankX(WB,z)&&x<bankX(EB,z);
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const deckY=t=>{const u=clamp(t/BR.st,0,BR.Y.length-1.001),i=u|0;return lerp(BR.Y[i],BR.Y[i+1],u-i);};
function bridgeAt(x,z){const dx=x-BR.x,dz=z-BR.z,t=dx*BR.ux+dz*BR.uz,s=-dx*BR.uz+dz*BR.ux;return{t,s};}
// raised roads: every deck is a chain of sloping segments, looked up by cell
const dsegs=new Map();let deckHit=null;const BRD={r:{n:'Kennedybrücke'}};
// long tunnels run underneath the ground
const tsegs=new Map();
function tubeAt(x,z,y,m){for(const s of tsegs.get(key(x,z))||[]){const px=x-s.x,pz=z-s.z,t=clamp(px*s.dx+pz*s.dz,0,s.l);if(hypot(px-s.dx*t,pz-s.dz*t)>s.hw)continue;const h=s.y0+(s.y1-s.y0)*t/s.l;if(abs(h-y)<m){deckHit=s;return h;}}return null;}
function groundY(x,z,y){deckHit=null;if(tsegs.size){const h=tubeAt(x,z,y,1.7);if(h!=null)return h;}let best=H(x,z);for(const s of dsegs.get(key(x,z))||[]){const px=x-s.x,pz=z-s.z,t=clamp(px*s.dx+pz*s.dz,0,s.l);if(hypot(px-s.dx*t,pz-s.dz*t)>s.hw)continue;const h=s.y0+(s.y1-s.y0)*t/s.l;if(h-y<1.3&&h>best-.25){best=max(h,best);deckHit=s;}}
 const b=bridgeAt(x,z);if(b.t>0&&b.t<BR.L&&abs(b.s)<BR.w){const h=deckY(b.t);if(h-y<1.3&&h>best-.25){best=max(h,best);deckHit=BRD;}}return best;}
// height of a street between two vertices: bridges carry their own heights, everything else lies on the ground
const roadY=(r,a,b,q,x,z)=>r.k?lerp(a,b,q):r.b?groundY(x,z,99):H(x,z);

// ---------- the city
let D,glb,LM;
function ribbon(M,pts,off0,off1,y,uw,col){let acc=0;const n=pts.length,L=i=>{const a=pts[max(0,i-1)],b=pts[i],c=pts[min(n-1,i+1)];let d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]];if(i==0)d1=d2;if(i==n-1)d2=d1;const l1=hypot(...d1)||1,l2=hypot(...d2)||1;let mx=-d1[1]/l1-d2[1]/l2,mz=d1[0]/l1+d2[0]/l2;const l=hypot(mx,mz)||1;mx/=l;mz/=l;const k=1/max(.5,mx*-d1[1]/l1+mz*d1[0]/l1);return[mx*k,mz*k];};
 for(let i=0;i<n-1;i++){const a=pts[i],b=pts[i+1],na=L(i),nb=L(i+1),len=hypot(b[0]-a[0],b[1]-a[1]),ya=typeof y=='function'?y(acc):y,yb=typeof y=='function'?y(acc+len):y,v0=acc/uw,v1=(acc+len)/uw,w=(off1-off0)/uw;
  M.quad([a[0]+na[0]*off1,ya,a[1]+na[1]*off1],[b[0]+nb[0]*off1,yb,b[1]+nb[1]*off1],[b[0]+nb[0]*off0,yb,b[1]+nb[1]*off0],[a[0]+na[0]*off0,ya,a[1]+na[1]*off0],[w,v0,w,v1,0,v1,0,v0],col);acc+=len;}}
function disc(M,x,z,r,y,uw){const n=20;for(let i=0;i<n;i+=2){const p=k=>[x+cos(-k/n*2*PI)*r,y,z+sin(-k/n*2*PI)*r],q=[[x,y,z],p(i),p(i+1),p(i+2)];M.quad(...q,q.flatMap(v=>[v[0]/uw,v[2]/uw]));}}
function poly(pts,y,mat,order,uv=8){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))),g=new THREE.ShapeGeometry(s);g.rotateX(-PI/2);g.translate(0,y,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/uv,p.getZ(i)/uv);const m=new THREE.Mesh(g,mat);m.renderOrder=order;m.receiveShadow=true;scene.add(m);return m;}
const flat=(o)=>new THREE.MeshStandardMaterial({depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,...o});
let waterN;
const V2=THREE.Vector2,shape=rings=>{const s=new THREE.Shape(rings[0].map(p=>new V2(p[0],-p[1])));for(const h of rings.slice(1))s.holes.push(new THREE.Path(h.map(p=>new V2(p[0],-p[1]))));return s;};
function polys(list,y,mat,order,uv){if(!list.length)return null;const g=new THREE.ShapeGeometry(list.map(shape));g.rotateX(-PI/2);g.translate(0,y,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/uv,p.getZ(i)/uv);const m=new THREE.Mesh(g,mat);m.renderOrder=order;m.receiveShadow=true;scene.add(m);return m;}
function buildGround(){
 waterN=tex(256,256,(g,w,h)=>{const im=g.createImageData(w,h),H=(x,y)=>{let s=0;for(const[a,b,k,p]of[[2,3,1,0],[5,-2,.7,1],[-3,7,.5,2],[9,4,.35,4],[-11,8,.25,.5],[13,-15,.18,3]])s+=k*sin(2*PI*(a*x/w+b*y/h)+p);return s;};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,dx=(H(x+1,y)-H(x-1,y))*3.2,dy=(H(x,y+1)-H(x,y-1))*3.2,l=hypot(dx,dy,1);im.data[k]=128-dx/l*127;im.data[k+1]=128-dy/l*127;im.data[k+2]=128+127/l;im.data[k+3]=255;}g.putImageData(im,0,0);},{srgb:false}); 
 const wm=new THREE.MeshStandardMaterial({color:0x5a6c88,metalness:.85,roughness:.2,normalMap:waterN,normalScale:new THREE.Vector2(.045,.045)}),n=WB.length,P=[],I=[],e=[[WB[0][0]-3000,EB[0][0]+3000,WB[0][1]-3500,D.wl[0]],...WB.flatMap((a,i)=>i%2&&i<n-1?[]:[[a[0]-45,EB[i][0]+45,a[1],D.wl[i]]]),[WB[n-1][0]-200,EB[n-1][0]+900,WB[n-1][1]+3500,D.wl[n-1]]];
 // the Rhine falls a good two metres from Godesberg to the city, so the water follows its banks
 e.splice(1,0,[WB[0][0]-3000,EB[0][0]+3000,WB[0][1]-.1,D.wl[0]]);for(const[a,b,z,y]of e)P.push(a,y,z,b,y,z);for(let i=0;i<e.length-1;i++){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3==1?1:0),3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(e.flatMap(([a,b,z])=>[a/53,-z/53,b/53,-z/53]),2));wg.setIndex(I);const w=new THREE.Mesh(wg,wm);w.receiveShadow=true;w.frustumCulled=false;scene.add(w);
 TE=createTerrain({D,HT:GH,scene,renderer,tex:{grass,paver,cobble,asphalt,wet},TILE,touch,Mesh3,NRM});
}
function buildBridge(){
 const deck=new Mesh3(),st=new Mesh3(),N=round(BR.L/4),W=BR.w,on=(a,b)=>b>BR.a-2&&a<BR.b+2,P=(t,s,y)=>[BR.x+BR.ux*t-BR.uz*s,y,BR.z+BR.uz*t+BR.ux*s];
 const depth=t=>1.7+4.6*exp(-(((t-BR.p1)/26)**2))+4.6*exp(-(((t-BR.p2)/26)**2));
 for(let i=0;i<N;i++){const a=i/N*BR.L,b=(i+1)/N*BR.L,ya=deckY(a)+.06,yb=deckY(b)+.06;deck.quad(P(a,W,ya),P(b,W,yb),P(b,-W,yb),P(a,-W,ya),[1,a/18,1,b/18,0,b/18,0,a/18]);if(!on(a,b))continue;
  for(const s of[-W,W]){const q=[P(a,s,ya-depth(a)),P(b,s,yb-depth(b)),P(b,s,yb+.25),P(a,s,ya+.25)];if(s>0)[q[0],q[1],q[2],q[3]]=[q[1],q[0],q[3],q[2]].map(v=>v);st.quad(...q,[0,0,1,0,1,1,0,1],[.5,.58,.66]);}
  st.quad(P(a,-W,ya-depth(a)),P(b,-W,yb-depth(b)),P(b,W,yb-depth(b)),P(a,W,ya-depth(a)),[0,0,1,0,1,1,0,1],[.36,.4,.46]);
  for(const s of[-W+.2,W-.2])for(const[h0,h1]of[[1.05,1.15],[.55,.6]])st.quad(P(a,s,ya+h0),P(b,s,yb+h0),P(b,s,yb+h1),P(a,s,ya+h1),[0,0,1,0,1,1,0,1],[.75,.8,.85]);}
 for(let t=BR.a;t<BR.b;t+=3)for(const s of[-W+.2,W-.2]){const y=deckY(t);st.quad(P(t,s,y),P(t+.08,s,y),P(t+.08,s,y+1.15),P(t,s,y+1.15),[0,0,1,0,1,1,0,1],[.75,.8,.85]);}
 const dt=tex(512,512,(g,w,h)=>{g.drawImage(asphalt.image,0,0);g.fillStyle='#8c8482';const e=w*2.6/(2*W);g.fillRect(0,0,e,h);g.fillRect(w-e,0,e,h);g.fillStyle='#c9c2ba';g.fillRect(e-4,0,4,h);g.fillRect(w-e,0,4,h);g.fillStyle='#efe8de';g.fillStyle='#5b5660';g.fillRect(w/2-w*3.7/(2*W),0,w*7.4/(2*W),h);g.fillStyle='#e8d8d0';for(const m of[-2.65,-1.2,1.2,2.65])g.fillRect(w/2+w*m/(2*W)-1.5,0,3,h);g.fillStyle='#efe8de';for(const m of[-3.75,3.75])g.fillRect(w/2+w*m/(2*W)-2,0,4,h);for(const x of[e+8,w-e-12])g.fillRect(x,0,4,h);});
 deck.to(new THREE.MeshStandardMaterial({map:dt,roughnessMap:wet,envMapIntensity:1.5,metalness:.08}),{receiveShadow:true}); st.to(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35,side:THREE.DoubleSide}),{castShadow:true,receiveShadow:true});
 const stone=new THREE.MeshStandardMaterial({color:0xa89a8c,roughness:.9}),pier=(t,w,l,y0)=>{const y1=deckY(t)-depth(t)+.2,m=new THREE.Mesh(new THREE.BoxGeometry(w,y1-y0,l),stone);m.position.set(...P(t,0,(y0+y1)/2));m.rotation.y=atan2(-BR.uz,BR.ux);m.castShadow=m.receiveShadow=true;scene.add(m);};
 for(const t of[BR.p1,BR.p2])pier(t,7,2*W+1,-8);for(let t=BR.a+24;t<BR.b-14;t+=30){const p=P(t,0,0),y=GH.far(p[0],p[2]);if(y>-4)pier(t,1.4,2*W-8,y-1);}
}
const HB={},HT={};let hq=[];
function readTile(k){
 const T=HB[k],out=[];if(T.n){const A=T.A,X=T.x,Z=T.z;let p=T.p;const f=()=>A[p++]/10,rd=()=>{const x=X+f(),z=Z+f();return[x,f(),z];};for(let q=0;q<T.n;q++){const fl=A[p++],b={m:fl&1,pal:!!(fl&4),flat:!!(fl&8),yb:f(),ym:f(),ye:f(),rings:[],roofs:[],W:[],top:-99};const ns=A[p++];if(ns){b.s=[];for(let i=0;i<ns;i++)b.s.push(A[p++]);}
  for(let r=A[p++];r>0;r--){const R=[];for(let n=A[p++];n>0;n--){const e={x:X+f(),z:Z+f(),lo:A[p++],pr:[]};e.lo=e.lo==-32768?null:e.lo/10;for(let c=A[p++];c>0;c--){const v=[f(),f()];e.pr.push(v);b.top=max(b.top,v[1]);}R.push(e);}b.rings.push(R);}
  for(let r=A[p++];r>0;r--){const R=[];for(let c=A[p++];c>0;c--){const L=[];for(let n=A[p++];n>0;n--)L.push(rd());R.push(L);}b.roofs.push(R);}
  for(let r=A[p++];r>0;r--){const L=[];for(let n=A[p++];n>0;n--)L.push(rd());b.W.push(L);}out.push(b);}}
 // the few pieces from OpenStreetMap that span a street or have no official model
 for(const o of T.o){const yb=o.g,y1=yb+o.h,c=[];for(let i=0;i<o.p.length;i+=2)c.push([o.p[i],o.p[i+1]]);const hs=(o.o||[]).map(q=>{const r=[];for(let i=0;i<q.length;i+=2)r.push([q[i],q[i+1]]);return r;}),b={m:o.m||0,s:o.s,flat:!o.i,yb,ym:o.y?yb+o.y:yb-.5,ye:y1,top:y1,rings:[],roofs:[],W:[],over:o.y?yb+o.y:0};if(o.c=='#eec46e')b.pal=true;
  for(const R of[c,...hs])b.rings.push(R.map((v,i)=>{const q=R[(i+1)%R.length],l=hypot(q[0]-v[0],q[1]-v[1]);return{x:v[0],z:v[1],lo:o.y?yb+o.y:null,pr:[[0,y1],[l,y1]]};}));
  if(o.i){const n=[],y2=y1+o.ih;for(let i=0;i<o.i.length;i+=2)n.push([o.i[i],o.i[i+1]]);for(let i=0;i<c.length;i++){const j=(i+1)%c.length;b.roofs.push([[[c[j][0],y1,c[j][1]],[c[i][0],y1,c[i][1]],[n[i][0],y2,n[i][1]],[n[j][0],y2,n[j][1]]]]);}b.roofs.push([n.map(v=>[v[0],y2,v[1]]),...hs.map(q=>q.map(v=>[v[0],y2,v[1]]))]);}else b.roofs.push([c.map(v=>[v[0],y1,v[1]]),...hs.map(q=>q.map(v=>[v[0],y1,v[1]]))]);
  if(o.y)b.under=[c.map(v=>[v[0],yb+o.y,v[1]]),...hs.map(q=>q.map(v=>[v[0],yb+o.y,v[1]]))];out.push(b);}
 return out;}
function houseTile(k){
 const keep=seed;seed=11+[...k].reduce((s,c)=>(s*31+c.charCodeAt(0))%2147483,7);const T=[['#f2d9b0','#e8b9a0','#d9c9bd','#f4ead8','#c9d3cf','#e9c48f','#d8a79a','#c7bfd2'],['#d8d0c6','#c8c4c2','#e2d6c4','#b9b4b8','#cfc0ae','#dcd8d2','#c4b0a4','#d4ccd6']].map(a=>a.map(c=>new THREE.Color(c).toArray())),RC=['#4a4752','#3f3d49','#7a4436','#5c4a4c','#8a4e3a'].map(c=>new THREE.Color(c).toArray()),G=3.7,tc=new THREE.Color();
 const M={};for(const q of['A','B','C','D','S','H','R','N','L','W','P'])M[q]=new Mesh3();
 const box3=(m,Q,t0,t1,y0,y1,o0,o1,cl,bot=true)=>{m.quad(Q(t0,y0,o1),Q(t1,y0,o1),Q(t1,y1,o1),Q(t0,y1,o1),[0,0,.02,0,.02,.02,0,.02],cl);m.quad(Q(t0,y1,o1),Q(t1,y1,o1),Q(t1,y1,o0),Q(t0,y1,o0),[0,0,.02,0,.02,.02,0,.02],cl);if(bot)m.quad(Q(t0,y0,o0),Q(t1,y0,o0),Q(t1,y0,o1),Q(t0,y0,o1),[0,0,.02,0,.02,.02,0,.02],cl.map(v=>v*.6));m.quad(Q(t0,y0,o0),Q(t0,y0,o1),Q(t0,y1,o1),Q(t0,y1,o0),[0,0,.02,0,.02,.02,0,.02],cl);m.quad(Q(t1,y0,o1),Q(t1,y0,o0),Q(t1,y1,o0),Q(t1,y1,o1),[0,0,.02,0,.02,.02,0,.02],cl);};
 // any flat or sloping face, triangulated in its own plane
 const face=(m,L,cl,roof)=>{const r=L[0];let nx=0,ny=0,nz=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);}const l=hypot(nx,ny,nz);if(l<1e-4)return;nx/=l;ny/=l;nz/=l;const hl=hypot(nx,nz),steep=abs(ny)<.35,fl=hl<.12,hx=hl>1e-4?-nz/hl:1,hz=hl>1e-4?nx/hl:0,uv=v=>fl?[v[0]/4,v[2]/4]:roof?[(v[0]*hx+v[2]*hz)/4,v[1]/hl/3]:[.01+((v[0]*hx+v[2]*hz)%1+1)*.005,.02];
  const pr=v=>steep?new V2(v[0]*hx+v[2]*hz,v[1]):new V2(v[0],v[2]),all=L.flat(),put=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];if((u[1]*w[2]-u[2]*w[1])*nx+(u[2]*w[0]-u[0]*w[2])*ny+(u[0]*w[1]-u[1]*w[0])*nz<0)[b,c]=[c,b];m.tri(a,b,c,[...uv(a),...uv(b),...uv(c)],cl);};
  if(L.length==1&&r.length==3)put(...r);else for(const f of THREE.ShapeUtils.triangulateShape(r.map(pr),L.slice(1).map(h=>h.map(pr))))put(all[f[0]],all[f[1]],all[f[2]]);};
 for(const b of readTile(k)){const{yb,ye}=b,H_=ye-yb;
  let col=pick(T[b.m]);col=(b.pal?[.86,.56,.16]:col).map(v=>v*lerp(.84,1.05,rnd()));
  const sk=b.pal?0:b.m?3:H_>9?(rnd()<.62?0:rnd()<.6?1:2):(rnd()<.6?1:2),W=[M.A,M.B,M.C,M.D][sk],trim=sk==3?[.5,.48,.47]:[.86,.82,.76];if(sk==2)col=col.map(v=>lerp(v,.95,.7)*lerp(.8,1.05,rnd()));const uo=floor(rnd()*4)/4,vo=floor(rnd()*4)/4,rc=b.m?RC[floor(rnd()*2)]:pick(RC),shed=H_<3.4;let sn=0;
  for(const R of b.rings)for(let i=0;i<R.length;i++){const a=[R[i].x,R[i].z],e=[R[(i+1)%R.length].x,R[(i+1)%R.length].z],l=hypot(e[0]-a[0],e[1]-a[1]),pr=R[i].pr;if(l<.05)continue;
   const nx=(e[1]-a[1])/l,nz=-(e[0]-a[0])/l,ux=(a[0]-e[0])/l,uz=(a[1]-e[1])/l,Q=(t,y,o=0)=>[e[0]+ux*t+nx*o,y,e[1]+uz*t+nz*o];
   let mn=1e9;for(const v of pr)mn=min(mn,v[1]);const bot=R[i].lo==null?b.ym:max(b.ym,R[i].lo);
   const wl=(ya,yt,t0=0,t1=l)=>{if(yt-ya<.1)return;const w=t1-t0,small=w<1.7||shed||yt-ya<1.9&&ya>yb+3,u=small?.03:max(1,round(w/3.1))/4,v0=small?.01:vo+(ya-yb-G)/12.8,v1=small?.03:vo+(yt-yb-G)/12.8,u0=small?0:uo;W.quad(Q(t0,ya),Q(t1,ya),Q(t1,yt),Q(t0,yt),[u0,v0,u0+u,v0,u0+u,v1,u0,v1],col);};
   // gables and stepped tops above the lowest eave
   for(let q=1;q<pr.length;q++){let[t0,y0]=pr[q-1],[t1,y1]=pr[q];if(t1-t0<.06)continue;y0=max(y0,bot);y1=max(y1,bot);let f=max(mn,bot);const m=min(y0,y1);if(m-f>2.4){wl(f,m,max(0,l-t1),min(l,l-t0));f=m;}if(max(y0,y1)-f>.06)W.quad(Q(max(0,l-t1),f),Q(min(l,l-t0),f),Q(min(l,l-t0),y0),Q(max(0,l-t1),y1),[.003,.01,.03,.01,.03,.03,.003,.03],col);}
   if(mn<=bot)continue;const nr=l>2.2&&H_>5&&R[i].lo==null&&mn>yb+G+1.2?nearRoad((a[0]+e[0])/2+nx*1.5,(a[1]+e[1])/2+nz*1.5):null,street=nr&&nr.d<9;
   if(street){const q_=(t,y,o)=>Q(t,yb+y,o),h=mn-yb,shop=!!b.s,n=max(1,round(l/4.2)),B=shop?M.S:M.H;B.quad(Q(0,yb),Q(l,yb),Q(l,yb+G),Q(0,yb+G),[uo,0,uo+n/4,0,uo+n/4,1,uo,1],col);wl(yb+G,mn);if(b.ym<yb)box3(M.P,Q,0,l,b.ym,yb,0,.03,[.42,.4,.39],false);
     if(h>5.5&&l>3){box3(M.P,q_,0,l,G-.14,G+.12,0,.16,trim);if(sk!=3){box3(M.P,q_,-.1,l+.1,h-.34,h-.02,0,.34,trim);box3(M.P,q_,-.05,l+.05,h-.55,h-.34,0,.17,trim);}if(rnd()<.8)box3(M.P,q_,.12,.23,.2,h-.4,.02,.13,[.34,.36,.35],false);
      const bays=max(1,round(l/3.1)),bw=l/bays;if(bays>1&&h>8&&rnd()<(sk==3?.6:.5)){const from=floor(rnd()*bays),many=rnd()<.35;for(let q=0;q<bays;q++){if(!(q==from||(many&&(q-from)%2==0)))continue;for(let y=G+(sk==0?3.2:0);y<h-2.6;y+=3.2){const t0=q*bw+bw*.12,t1=(q+1)*bw-bw*.12,d=sk==3?1.35:.95;box3(M.P,q_,t0,t1,y-.02,y+.13,0,d,trim);if(sk==3||sk==1){box3(M.P,q_,t0,t1,y+.13,y+1.0,d-.06,d,sk==3?[.62,.64,.66]:col.map(v=>v*.92),false);}else{const w=(t1-t0)/1.6;M.L.quad(q_(t0,y+.1,d-.03),q_(t1,y+.1,d-.03),q_(t1,y+1.05,d-.03),q_(t0,y+1.05,d-.03),[0,0,w,0,w,1,0,1]);for(const s of[t0,t1])M.L.quad(q_(s,y+.1,0),q_(s,y+.1,d-.03),q_(s,y+1.05,d-.03),q_(s,y+1.05,0),[0,0,.55,0,.55,1,0,1]);}}}}}
     if(shop&&l>3.4){if(rnd()<.6){const ac=pick([[.62,.12,.14],[.1,.3,.27],[.75,.55,.22],[.16,.2,.36],[.8,.76,.7],[.55,.2,.3]]),o=1.35;for(let q=0;q<n;q++){const t0=q*l/n+.12,t1=(q+1)*l/n-.12;if(q%4==3)continue;M.W.quad(q_(t0,2.55,o),q_(t1,2.55,o),q_(t1,3.2,.06),q_(t0,3.2,.06),[0,0,2,0,2,1,0,1],ac);M.W.quad(q_(t0,2.32,o),q_(t1,2.32,o),q_(t1,2.55,o),q_(t0,2.55,o),[0,0,2,0,2,.2,0,.2],ac);}}
     const cafe=b.s.some(q=>[2,13,16,5,0].includes(q));if(cafe&&l>5&&nr.r.k=='c'&&nr.d<4.5)for(let t=1.6;t<l-1.4;t+=3.1){if(rnd()<.25)continue;const o=2.9+rnd()*.5,pc=pick([[.78,.2,.22],[.92,.88,.8],[.2,.36,.3],[.85,.62,.3]]),T0=q_(t,0,o),cx=T0[0],cz=T0[2],gy=H(cx,cz),P8=(rad,y,i)=>[cx+cos(i*PI/4)*rad,gy+y,cz-sin(i*PI/4)*rad];for(let i=0;i<8;i++){M.P.tri(P8(1.45,2.15,i),P8(1.45,2.15,i+1),[cx,gy+2.75,cz],[0,0,.01,0,.01,.01],i%2?pc:pc.map(v=>v*.86));M.P.tri(P8(.38,.74,i),P8(.38,.74,i+1),[cx,gy+.76,cz],[0,0,.01,0,.01,.01],[.7,.66,.6]);}const B=(x,z,w,y0,y1,c)=>{y0+=gy;y1+=gy;const q=[[-w,w],[w,w],[w,-w],[-w,-w]];for(let i=0;i<4;i++){const A=q[i],E=q[(i+1)%4];M.P.quad([x+A[0],y0,z+A[1]],[x+E[0],y0,z+E[1]],[x+E[0],y1,z+E[1]],[x+A[0],y1,z+A[1]],[0,0,.01,0,.01,.01,0,.01],c);}M.P.quad([x-w,y1,z+w],[x+w,y1,z+w],[x+w,y1,z-w],[x-w,y1,z-w],[0,0,.01,0,.01,.01,0,.01],c);};B(cx,cz,.03,0,2.7,[.75,.72,.68]);for(let i=0;i<3;i++){const a=i*2.09+rnd(),x=cx+cos(a)*.75,z=cz+sin(a)*.75;B(x,z,.2,.38,.46,[.3,.22,.16]);B(x+cos(a)*.19,z+sin(a)*.19,.05,.0,.9,[.3,.22,.16]);}}
     const si=b.s[sn++%b.s.length];if(si>=0){const q=min(l*.42,2.7),m=l/2;M.N.quad(q_(m-q,3.3,.22),q_(m+q,3.3,.22),q_(m+q,3.3+q*.5,.22),q_(m-q,3.3+q*.5,.22),signUV(si));
       if(rnd()<.4){const t=l-.7;for(const f of[1,-1]){const o0=f>0?3:.3,o1=f>0?.3:3;M.N.quad(q_(t+f*.06,5,o0),q_(t+f*.06,5,o1),q_(t+f*.06,5.7,o1),q_(t+f*.06,5.7,o0),signUV(si));}}}}}
   else wl(bot,mn);}
  const dk=[.2,.19,.21].map(v=>v*lerp(.8,1.5,rnd()));for(const L of b.roofs){const r=L[0];let y0=1e9,y1=-1e9;for(const v of r){y0=min(y0,v[1]);y1=max(y1,v[1]);}face(M.R,L,y1-y0<.12?dk:rc,true);}
  for(const L of b.W)face(W,[L],col,false);if(b.under)face(M.R,b.under.map(r=>r.slice().reverse()),[.3,.27,.28],true);
  // a chimney on the ridge
  if(!b.flat&&H_>4&&rnd()<.7){let A=null,B=null,bl=1.6;for(const L of b.roofs){const r=L[0];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];if(p[1]>b.top-1&&abs(p[1]-q[1])<.15){const l=hypot(p[0]-q[0],p[2]-q[2]);if(l>bl){bl=l;A=p;B=q;}}}}if(A){const t=rnd()<.5?.2:.8,x=lerp(A[0],B[0],t),z=lerp(A[2],B[2],t),dx=(B[0]-A[0])/bl*.36,dz=(B[2]-A[2])/bl*.36,q=[[-dx-dz,-dz+dx],[dx-dz,dz+dx],[dx+dz,dz-dx],[-dx+dz,-dz-dx]],y=A[1]-.9,Y=A[1]+1;for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4];M.R.quad([x+u[0],y,z+u[1]],[x+v[0],y,z+v[1]],[x+v[0],Y,z+v[1]],[x+u[0],Y,z+u[1]],[0,0,.2,0,.2,.5,0,.5],[.36,.2,.17]);}M.R.quad(...q.map(u=>[x+u[0],Y,z+u[1]]),[0,0,.1,0,.1,.1,0,.1],[.1,.09,.09]);}}
 }
 const g=new THREE.Group();for(const[m,mat,sh]of[['A',FAC[0],1],['B',FAC[1],1],['C',FAC[2],1],['D',FAC[3],1],['L',railMat,1],['W',awnMat,1],['P',propMat,1],['S',baseShop,1],['H',baseHome,1],['R',roofMat,1],['N',signMat,0]]){if(!M[m].i.length)continue;const o=new THREE.Mesh(slim(M[m].geo()),mat);o.castShadow=o.receiveShadow=!!sh;g.add(o);}scene.add(g);HT[k]=g;seed=keep;
}
const NRM=(p,i)=>{const n=p.length,a=p[max(1,i)-1],b=p[max(1,i)],c=p[min(n-1,i+1)-1],d=p[min(n-1,i+1)];let ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-c[0],vz=d[1]-c[1];const l=hypot(ux,uz)||1,m=hypot(vx,vz)||1;ux/=l;uz/=l;vx/=m;vz/=m;let nx=-uz-vz,nz=ux+vx;const q=hypot(nx,nz)||1;nx/=q;nz/=q;const k=max(.5,nx*-uz+nz*ux);return[nx/k,nz/k];};
function buildDecks(){
 const top=new Mesh3(),con=new Mesh3(),mark=new Mesh3(),bal=new Mesh3(),CC=[.66,.63,.62],CD=[.5,.48,.49],Y=.07;
 const seg=(p,i,H_,r)=>{const j=i+1,l=hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]),s={x:p[i][0],z:p[i][1],dx:(p[j][0]-p[i][0])/l,dz:(p[j][1]-p[i][1])/l,l,y0:p[i][2],y1:p[j][2],hw:H_,r},m=H_+1;for(let a=floor((min(p[i][0],p[j][0])-m)/CELL);a<=floor((max(p[i][0],p[j][0])+m)/CELL);a++)for(let b=floor((min(p[i][1],p[j][1])-m)/CELL);b<=floor((max(p[i][1],p[j][1])+m)/CELL);b++){const k=a*4096+b;(dsegs.get(k)??dsegs.set(k,[]).get(k)).push(s);}};
 // lids over the tunnels, with the walls that hold them
 for(const r of D.lids){const p=r.p,W=r.w/2,w=r.rw/2+(r.op?1.3:1.5),N=p.map((_,i)=>NRM(p,i)),E=(i,s,y)=>[p[i][0]+N[i][0]*s,y,p[i][1]+N[i][1]*s];for(let i=0;i<p.length-1;i++){const j=i+1,l=hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]);if(l<.01)continue;seg(p,i,W,{n:''});
   con.quad(E(i,W,p[i][2]+.03),E(j,W,p[j][2]+.03),E(j,-W,p[j][2]+.03),E(i,-W,p[i][2]+.03),[W/2,0,W/2,l/4,0,l/4,0,0],[.5,.49,.48]);con.quad(E(i,-W,p[i][2]-.6),E(j,-W,p[j][2]-.6),E(j,W,p[j][2]-.6),E(i,W,p[i][2]-.6),[0,0,l/4,0,l/4,3,0,3],CD);
   for(const s of[-1,1]){if(r.b[s<0?0:1][i]=='0')continue;const a=s>0?i:j,b=s>0?j:i;con.quad(E(a,s*w,p[a][3]-.4),E(b,s*w,p[b][3]-.4),E(b,s*w,p[b][2]-.6),E(a,s*w,p[a][2]-.6),[0,0,l/4,0,l/4,1.2,0,1.2],CC);const A=E(i,s*w,0),B=E(j,s*w,0),y=(p[i][3]+p[j][3])/2;s<0?addWall(B[0],B[2],A[0],A[2],y):addWall(A[0],A[2],B[0],B[2],y);}}
  for(const[i,f]of[[0,1],[p.length-1,-1]]){if(r.op==(f>0?1:2))continue;const y=p[i][2];con.quad(E(i,f*W,y-.6),E(i,-f*W,y-.6),E(i,-f*W,y+.03),E(i,f*W,y+.03),[0,0,W/2,0,W/2,.2,0,.2],CC);con.quad(E(i,f*W,y+.03),E(i,-f*W,y+.03),E(i,-f*W,y+.95),E(i,f*W,y+.95),[0,0,W/2,0,W/2,.2,0,.2],CC);con.quad(E(i,-f*W,y+.03),E(i,f*W,y+.03),E(i,f*W,y+.95),E(i,-f*W,y+.95),[0,0,W/2,0,W/2,.2,0,.2],CC);const A=E(i,W,0),B=E(i,-W,0);f>0?addWall(B[0],B[2],A[0],A[2],y):addWall(A[0],A[2],B[0],B[2],y);}}
 // long tunnels: floor, tiled walls, ceiling and lamps
 {const fl=new Mesh3(),tw=new Mesh3();for(const r of D.tubes){const n=r.p.length,ex=(a,b,d)=>{const l=hypot(a[0]-b[0],a[1]-b[1])||1;return[0,1,2].map(k=>a[k]+(a[k]-b[k])*d/l);},p=[ex(r.p[0],r.p[1],5),...r.p,ex(r.p[n-1],r.p[n-2],5)],cc=[r.c[0],...r.c,r.c[n-1]],lidTop=q=>{let b=9,t=0;for(const l of D.lids)if(l.op)for(const v of l.p){const d=hypot(v[0]-p[q][0],v[1]-p[q][1])+abs(v[3]-p[q][2])*2;if(d<b){b=d;t=v[2];}}return b<9?t-p[q][2]-.08:0;},N=p.map((_,i)=>NRM(p,i)),h=r.w/2,wd=h+1.3,E=(i,s,y)=>[p[i][0]+N[i][0]*s,p[i][2]+y,p[i][1]+N[i][1]*s],R={n:r.n||'Tunnel',tube:1};let acc=0;
  for(let i=0;i<p.length-1;i++){const j=i+1,l=hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]);if(l<.01)continue;const s={x:p[i][0],z:p[i][1],dx:(p[j][0]-p[i][0])/l,dz:(p[j][1]-p[i][1])/l,l,y0:p[i][2]+.03,y1:p[j][2]+.03,hw:wd+.4,r:R},m=wd+2;for(let a=floor((min(p[i][0],p[j][0])-m)/CELL);a<=floor((max(p[i][0],p[j][0])+m)/CELL);a++)for(let b=floor((min(p[i][1],p[j][1])-m)/CELL);b<=floor((max(p[i][1],p[j][1])+m)/CELL);b++){const k=a*4096+b;(tsegs.get(k)??tsegs.set(k,[]).get(k)).push(s);}
   const v0=acc/9,v1=(acc+l)/9,F=(M,a,b,y,c,Y=y)=>M.quad(E(i,b,Y),E(j,b,Y),E(j,a,y),E(i,a,y),[(b-a)/9,v0,(b-a)/9,v1,0,v1,0,v0],c),lit=(acc%9)<4.5;F(fl,-wd,wd,.03,[1.15,1.05,.95]);
   if(i&&j<p.length-1){tw.quad(E(i,wd,cc[i]),E(j,wd,cc[j]),E(j,-wd,cc[j]),E(i,-wd,cc[i]),[0,0,1,0,1,1,0,1],[.13,.12,.12]);for(const s of[-1,1]){
     if(lit){const a=s*h*.62-.16,b=a+.32;tw.quad(E(i,b,cc[i]-.04),E(j,b,cc[j]-.04),E(j,a,cc[j]-.04),E(i,a,cc[i]-.04),[0,0,1,0,1,1,0,1],[3.4,2.7,1.8]);}}
    for(const s of[-1,1])F(tw,s*(h-.25)-.07,s*(h-.25)+.07,.045,[.75,.7,.62]);if((r.o?r.w>6.6:true)&&lit)F(tw,-.07,.07,.045,[.75,.7,.62]);}
   if(i==1||j==p.length-1)for(const q of[i==1?1:i]){const t=lidTop(q);if(t>cc[q]+.05)tw.quad(E(q,-wd,cc[q]),E(q,wd,cc[q]),E(q,wd,t),E(q,-wd,t),[0,0,1,0,1,1,0,1],[.12,.11,.11]);}acc+=l;}}
  for(const p of D.tw){let acc=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;const k=(acc%16)<8?1:.86,hh=min(a[3]??4.9,b[3]??4.9),W=(y0,y1,c)=>(y1=min(y1,hh))>y0&&tw.quad([a[0],a[2]+y0,a[1]],[b[0],b[2]+y0,b[1]],[b[0],b[2]+y1,b[1]],[a[0],a[2]+y1,a[1]],[0,0,1,0,1,1,0,1],c);W(-.2,.25,[.55,.5,.4]);W(.25,1.1,[.13,.15,.17]);W(1.1,3.3,[.5*k,.45*k,.36*k]);W(3.3,3.45,[.6,.25,.08]);W(3.45,4.9,[.2*k,.18*k,.16*k]);addWall(a[0],a[1],b[0],b[1],(a[2]+b[2])/2);acc+=l;}}
  if(fl.i.length){fl.to(new THREE.MeshBasicMaterial({map:asphalt,vertexColors:true,side:THREE.DoubleSide}));const m=tw.to(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));m.castShadow=true;}}
 for(const r of D.decks){const p=r.p,rail=r.k=='r',Hw=r.w/2+(r.ld?.1:r.e),h=r.w/2,N=p.map((_,i)=>NRM(p,i)),E=(i,s,y)=>[p[i][0]+N[i][0]*s,p[i][2]+y,p[i][1]+N[i][1]*s];let acc=0;
  for(let i=0;i<p.length-1;i++){const j=i+1,l=hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]);if(l<.01)continue;const v0=acc/9,v1=(acc+l)/9,T=(M,a,b,y,uw,c)=>M.quad(E(i,b,y),E(j,b,y),E(j,a,y),E(i,a,y),[(b-a)/uw,acc/uw,(b-a)/uw,(acc+l)/uw,0,(acc+l)/uw,0,acc/uw],c),walk=!rail&&!r.ld&&r.e>1.5;
   seg(p,i,Hw,rail?{n:''}:r);
   if(rail){T(bal,-Hw,Hw,Y,3,[.36,.3,.28]);for(const o of[-.73,.73])T(bal,o-.05,o+.05,Y+.04,3,[.95,.85,.8]);}else if(walk){T(top,-h,h,Y,9);for(const s of[-1,1])T(con,s>0?h:-Hw,s>0?Hw:-h,Y+.09,4,[.6,.58,.56]);}else T(top,-Hw,Hw,Y,9);
   if(!r.ld)for(const sd of[-1,1]){const a=sd>0?j:i,b=sd>0?i:j,o=sd*Hw;con.quad(E(a,o,-1.05),E(b,o,-1.05),E(b,o,Y),E(a,o,Y),[0,0,l/4,0,l/4,.4,0,.4],CC);
    if(r.b[sd<0?0:1][i]=='1'&&!rail){const c=o-sd*.28;con.quad(E(a,o,Y),E(b,o,Y),E(b,o,.98),E(a,o,.98),[0,0,l/4,0,l/4,.25,0,.25],CC);con.quad(E(b,c,Y),E(a,c,Y),E(a,c,.98),E(b,c,.98),[0,0,l/4,0,l/4,.25,0,.25],CC);con.quad(E(a,o,.98),E(b,o,.98),E(b,c,.98),E(a,c,.98),[0,0,l/4,0,l/4,.1,0,.1],[.8,.77,.75]);
     const A=E(i,c,0),B=E(j,c,0),hm=(p[i][2]+p[j][2])/2;sd<0?addWall(B[0],B[2],A[0],A[2],hm):addWall(A[0],A[2],B[0],B[2],hm);}}
   if(!r.ld)con.quad(E(i,-Hw,-1.05),E(j,-Hw,-1.05),E(j,Hw,-1.05),E(i,Hw,-1.05),[0,0,l/4,0,l/4,3,0,3],CD);
   if(r.k!='s'&&!rail){for(const o of[-h+.25,h-.37])T(mark,o,o+.12,Y+.02,1);const mid=r.w>13?[-r.w/4,0,r.w/4]:r.o?(r.w>6.6?[0]:[]):(r.w>=6.6?[0]:[]);if(floor(acc/6)%2==0)for(const o of mid)T(mark,o-.07,o+.07,Y+.02,1);}
   acc+=l;}
  // end faces where the structure meets the bank
  if(!r.ld)for(const[i,f]of[[0,1],[p.length-1,-1]])con.quad(E(i,f*Hw,-1.05),E(i,-f*Hw,-1.05),E(i,-f*Hw,Y),E(i,f*Hw,Y),[0,0,Hw/2,0,Hw/2,.4,0,.4],CC);}
 for(const[x,z,h,w,a,y]of D.pillars){const c=cos(a),s=sin(a),bx=(X,Z,y0,y1)=>{const P=(lx,y,lz)=>[x+lx*c+lz*s,y,z-lx*s+lz*c],q=[[-X,Z],[X,Z],[X,-Z],[-X,-Z]];for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];con.quad(P(A[0],y0,A[1]),P(B[0],y0,B[1]),P(B[0],y1,B[1]),P(A[0],y1,A[1]),[0,0,.5,0,.5,1.4,0,1.4],CC);}};bx(.85,.65,y-.6,h-1.6);bx(w*.6,.75,h-1.7,h-1);addBox(x,z,a,1.7,1.3,y);}
 const po={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4};
 top.to(new THREE.MeshStandardMaterial({map:asphalt,roughnessMap:wet,metalness:.08,envMapIntensity:1.5,...po}),{castShadow:true,receiveShadow:true}); con.to(new THREE.MeshStandardMaterial({map:paver,vertexColors:true,roughness:.85,color:new THREE.Color(1.7,1.7,1.7)}),{castShadow:true,receiveShadow:true}); bal.to(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.2,...po}),{receiveShadow:true}); mark.to(new THREE.MeshStandardMaterial({color:0xe8e2da,roughness:.5,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),{receiveShadow:true});
}
// only the streets around the car exist as geometry: build the nearest missing tile, drop far ones
const NEAR=touch?1250:1700;
function stream(all,r=NEAR){pieces();hq=[];for(const k in HB){const[a,b]=k.split(',').map(Number),d=hypot((a+.5)*TILE-S.x,(b+.5)*TILE-S.z);if(HT[k]){if(d>r+420&&!all){scene.remove(HT[k]);HT[k].children.forEach(o=>o.geometry.dispose());delete HT[k];}}else if(d<r)hq.push([d,k]);}hq.sort((a,b)=>b[0]-a[0]);if(all)while(hq.length)houseTile(hq.pop()[1]);TE.stream(S.x,S.z,all);
}
// ---------- the city in pieces: each square kilometre is fetched when the car comes near and let go again behind it
const CK=new Map(),jobs=[],LOADR=touch?1500:2000,DROPR=LOADR+(touch?350:600),ckOf=(x,z)=>floor(x/CH)+','+floor(z/CH),far2=(a,b)=>hypot(max(0,a*CH-S.x,S.x-(a+1)*CH),max(0,b*CH-S.z,S.z-(b+1)*CH));let busy=0,holding=false,G3={},lampC=new Map(),parkC=new Map(),mapRoads=[],known=new Set();
const here=()=>{const k=ckOf(S.x,S.z);return!known.has(k)||!!CK.get(k)?.solid;};
function pieces(){const fl_=flying(),L=[];for(const[a,b]of D.chunks){const k=a+','+b,d=far2(a,b);if(CK.has(k)){if(d>DROPR+(fl_?700:0)&&CK.get(k).done)unload(k);}else if(fl_){const e=hypot(max(0,a*CH-lead.x,lead.x-(a+1)*CH),max(0,b*CH-lead.z,lead.z-(b+1)*CH));if(min(d+300,e)<950)L.push([e,a,b]);}else if(d<LOADR)L.push([d,a,b]);}L.sort((p,q)=>p[0]-q[0]);for(const[,a,b]of L){if(busy>=(fl_?6:3))break;load(a,b);}}
async function load(cx,cz){const k=cx+','+cz,c={cx,cz,keys:new Set(),tiles:[],extra:[]};CK.set(k,c);busy++;try{const r=await fetch(`c/${cx}_${cz}.json`);if(!r.ok)throw Error(r.status);c.d=await r.json();const A=c.d.b?await inflate(c.d.b.s,2):null;c.cn=c.d.cn?await inflate([c.d.cn],2):null;await GH.add(cx,cz,c.d.e);c.d.e=null;
  const T=k=>{if(!HB[k]){HB[k]={o:[]};c.tiles.push(k);}return HB[k];};for(const[a,b,p,n]of c.d.b?.t||[])Object.assign(T(a+','+b),{A,p,n,x:a*TILE,z:b*TILE});for(const b of c.d.o||[])T(floor(b.p[0]/TILE)+','+floor(b.p[1]/TILE)).o.push(b);
  const as=f=>()=>{if(CK.get(k)!=c)return;own=c;const keep=seed;seed=11+((cx*7919+cz*104729)%1e6+1e6)%1e6;try{f(c);}finally{own=null;seed=keep;}};
  jobs.push(as(solid),as(c=>TE.paint(cx,cz,c.d)),as(plant),...(c.cn?[0,1,2,3,4,5,6,7].map(s=>as(c=>canopy(c,s))):[]),as(c=>{lamps(c);}),as(park),as(pieceMap),as(c=>{for(const y of[trams,buses])y?.piece(cx*CH,cz*CH,CH,m=>c.extra.push(m));for(const y of[limits,speedcams])y?.piece(cx*CH,cz*CH,m=>c.extra.push(m));for(const[y,g]of c.d.pn||[])c.extra.push(polys([g],y,G3.pond??=new THREE.MeshStandardMaterial({color:0x44587a,metalness:.85,roughness:.08}),-7.9,9));c.d={pk:null};c.done=true;}));
 }catch(e){CK.delete(k);await new Promise(r=>setTimeout(r,2500));}busy--;}
function solid(c){for(const k of c.tiles)for(const b of readTile(k))for(const R of b.rings)R.forEach((e,i)=>{if(e.lo!=null&&e.lo>b.yb+2.5)return;const q=R[(i+1)%R.length];addWall(e.x,e.z,q.x,q.z,null,b.yb,b.top);});c.solid=true;}
function unload(k){const c=CK.get(k);CK.delete(k);for(const M of[wsegs,cells])for(const q of c.keys){const L=M.get(q);if(!L)continue;const n=L.filter(s=>s.ck!=c);n.length?M.set(q,n):M.delete(q);}
 for(const q of c.tiles){if(HT[q]){scene.remove(HT[q]);HT[q].children.forEach(o=>o.geometry.dispose());delete HT[q];}delete HB[q];}
 for(let i=tiles.length-1;i>=0;i--)if(tiles[i].ck==c){const m=tiles[i].m;scene.remove(m);if(m.userData.solo)m.geometry.dispose();m.dispose?.();tiles.splice(i,1);}
 for(const m of c.extra){if(!m)continue;scene.remove(m);m.isInstancedMesh?m.dispose():m.userData.keep||m.geometry?.dispose();}TE.forget(c.cx,c.cz);GH.drop(c.cx,c.cz);}
async function firstPieces(){const near=D.chunks.filter(([a,b])=>far2(a,b)<(touch?500:700));while(!near.every(([a,b])=>CK.get(a+','+b)?.done)){pieces();while(jobs.length)jobs.shift()();await new Promise(r=>setTimeout(r,20));}}
function buildPieces(){
 for(const[a,b]of D.chunks)known.add(a+','+b);for(const r of[...ROADS,...D.decks,...D.tubes]){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of r.p){a=min(a,p[0]);b=min(b,p[1]);c=max(c,p[0]);d=max(d,p[1]);}mapRoads.push([[a,b,c,d],r]);}
 const put=(M,q)=>{const k=ckOf(q.x,q.z);(M.get(k)??M.set(k,[]).get(k)).push(q);};
 G3.crown=LK.leafCrown();G3.crownF=LK.leafCrown(false,30,1.55);G3.leaf=LK.leafMaterial();G3.bark=new THREE.MeshStandardMaterial({color:0x4a3830,roughness:1});
 G3.trunk=mergeGeometries([new THREE.CylinderGeometry(.13,.26,4.6,8).translate(0,2.3,0),...[[.7,.5],[-.8,.4],[.1,-.8]].map(([x,z])=>new THREE.CylinderGeometry(.05,.11,2.4,6).translate(0,1.2,0).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),new V3(x,1.5,z).normalize()))).translate(0,4,0))]);
 // where lamps and parked cars could stand; whether they fit is decided when the piece arrives
 for(const r of ROADS){if(r.k=='s'||(r.k=='c'&&r.w<5))continue;let acc=0,nx=12,s=1;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;while(nx<acc+l){const t=nx-acc,o=s*(r.w/2+(r.k=='b'?2.4:r.k=='c'?-.4:.8)),x=a[0]+ux*t-uz*o,z=a[1]+uz*t+ux*o;nx+=r.k=='b'?22:29;s=-s;put(lampC,{x,z,k:r.k,y:r.k=='b'?deckY(acc+t):null,a:atan2(uz*s,-ux*s)});}acc+=l;}}
 for(const r of D.decks){if(r.k=='s'||r.k=='r'||r.ld)continue;let acc=0,nx=16,s=1;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;while(nx<acc+l){const t=nx-acc,o=s*(r.w/2+r.e-.14);if(r.b[s<0?0:1][i]=='1')put(lampC,{x:a[0]+ux*t-uz*o,z:a[1]+uz*t+ux*o,y:lerp(a[2],b[2],t/l),a:atan2(uz*s,-ux*s)});nx+=r.o?34:28;if(!r.o)s=-s;}acc+=l;}}
 G3.pole=mergeGeometries([new THREE.CylinderGeometry(.06,.1,7,6).translate(0,3.5,0),new THREE.BoxGeometry(.07,.07,1.9).translate(0,6.95,.9)]);G3.head=new THREE.BoxGeometry(.3,.1,.8).translate(0,6.88,1.75);G3.pool=new THREE.PlaneGeometry(13,13).rotateX(-PI/2).translate(0,.1,2.2);G3.steel=new THREE.MeshStandardMaterial({color:0x2c2a33,roughness:.5,metalness:.6});
 const JG=new Map();for(const[x,z,q]of D.jn){const k=key(x,z);(JG.get(k)??JG.set(k,[]).get(k)).push([x,z,q]);}const nearJ=(x,z)=>{for(const i of[-1,0,1])for(const j of[-1,0,1])for(const q of JG.get(key(x+i*CELL,z+j*CELL))||[])if(hypot(x-q[0],z-q[1])<q[2]+8)return true;return false;},len=G3.len={hatch:4.05,sedan:4.7,suv:4.55,van:5.3};
 // nobody parks in a sharp bend
 const bendy=(p,s)=>{const at=u=>{for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(u<=l||i==p.length-1)return atan2(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);u-=l;}return 0;};return abs(wrap(at(max(0,s-10))-at(s+10)))>.32;};
 markTight(ROADS);
 for(const r of ROADS){if(r.k!='a'||r.w>9||r.w<5.4||r.tight)continue;for(const sd of r.o?[1]:[1,-1]){let acc=0,nx=9+rnd()*9,run=rnd()<.6;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;while(nx<acc+l){const t=nx-acc,o=sd*(r.w/2+.62),x=a[0]+ux*t-uz*o,z=a[1]+uz*t+ux*o;if(rnd()<.12)run=!run;const k=pick(['hatch','hatch','sedan','suv','suv','sedan','van']);nx+=len[k]+rnd()*1.3+.9;if(!run||rnd()<.18||t<2.4||t>l-2.4&&l>5||nearJ(x,z)||bendy(r.p,acc+t))continue;put(parkC,{x,z,k,h:atan2(-ux,-uz)+(sd<0?PI:0)+(rnd()-.5)*.05});}acc+=l;}}}
 G3.car=LK.carMaterial(true);for(const k in len)G3[k]=LK.bakeCar(glb.getObjectByName(k+'_p'));
}
const TREEC=[['#7d9c3c','#90ac46','#688c3c'],['#ffb3cf','#ffa3c6','#ffcfe0'],['#aab545','#c4b545','#96a842'],['#5f7d30','#6c8a36','#547a34'],['#8a9438','#75893a','#a08c34']];
// deep woods are one canopy with measured heights; single trees stand along the roads
const hsh=(i,j)=>{const s=sin(i*127.1+j*311.7)*43758.5453;return s-floor(s);};
function canopy(c,part){const A=c.cn;if(!A)return;const M=new Mesh3(),W=106,at=(i,j)=>A[(j+1)*W+i+1]/5,cv=new Map(),X0=c.cx*CH,Z0=c.cz*CH,gi=c.cx*104,gj=c.cz*104,cor=(i,j)=>{const k=j*200+i;let v=cv.get(k);if(!v){let s=0,n=0;for(const[a,b]of[[0,0],[-1,0],[0,-1],[-1,-1]]){const h=at(i+a,j+b);if(h>0){s+=h;n++;}}const r=hsh(gi+i,gj+j),r2=hsh(gj+j,gi+i),x=X0+i*10+(r-.5)*5,z=Z0+j*10+(r2-.5)*5,g=H(x,z);cv.set(k,v=[x,g+s/max(1,n)*(n<4?.62:.74)+(r-.5)*2.4,z,g]);}return v;},P=[[.1,.15,.035],[.125,.165,.035],[.17,.17,.04],[.08,.125,.035],[.2,.15,.035]];
 for(let j=part*13;j<part*13+13;j++)for(let i=0;i<104;i++){const h=at(i,j);if(!h)continue;const r=hsh(gi+i*3,gj+j*7),a=cor(i,j),b=cor(i+1,j),d=cor(i+1,j+1),e=cor(i,j+1),x=X0+i*10+5+(r-.5)*4,z=Z0+j*10+5+(hsh(gj+j,gi-i)-.5)*4,m=[x,H(x,z)+h*.97+r*1.6,z],q=P[floor(r*5)],k=.8+.5*hsh(i-gi,j+gj),C=q.map(v=>v*k),uv=(...p)=>p.flatMap(v=>[v[0]/9,v[2]/9]);
  const R=[e,d,b,a].map(p=>[lerp(m[0],p[0],.62),lerp(m[1],p[1],.34),lerp(m[2],p[2],.62)]),nm=(v,w)=>{const X=v[0]-m[0],Y=w,Z=v[2]-m[2],l=hypot(X,Y,Z);return[X/l,Y/l,Z/l];},K=[e,d,b,a],put=(t,ns)=>{const k=M.n.length;M.tri(...t,uv(...t),C);ns.flat().forEach((v,q)=>M.n[k+q]=v);};
  for(let q=0;q<4;q++){const p=K[q].slice(0,3),s=K[(q+1)%4].slice(0,3),u=R[q],w=R[(q+1)%4],np=nm(p,1.5),ns=nm(s,1.5),nu=nm(u,5),nw=nm(w,5);put([u,w,m],[nu,nw,[0,1,0]]);put([p,s,w],[np,ns,nw]);put([p,w,u],[np,nw,nu]);}
  for(const[ni,nj,p,s]of[[i,j-1,b,a],[i,j+1,e,d],[i-1,j,a,e],[i+1,j,d,b]])if(!at(ni,nj)){const D=C.map(v=>v*.42),y=(v,t)=>[v[0],t?v[1]:v[3]-.4,v[2]],l=1.4;M.quad(y(p,0),y(s,0),y(s,1),y(p,1),[0,0,l,0,l,(s[1]-s[3])/7,0,(p[1]-p[3])/7],D);}}
 if(!M.i.length)return;const o=new THREE.Mesh(slim(M.geo()),G3.wood??=woodMat());o.receiveShadow=true;scene.add(o);c.extra.push(o);}
// near the camera the canopy gives way to single trees: one for each of its cells, always in the same place
const WR=touch?95:125,wT={value:WR},woodT=(gi,gj)=>{const cx=floor(gi/104),cz=floor(gj/104),A=CK.get(cx+','+cz)?.cn;if(!A)return null;const h=A[(gj-cz*104+1)*106+gi-cx*104+1]/5;if(!h)return null;const a=hsh(gi+.31,gj+.77),b=hsh(gj+.13,gi+.59);return{x:gi*10+5+(a-.5)*6.5,z:gj*10+5+(b-.5)*6.5,h,a,b};};
let wM=null,wX=1e9,wZ=1e9;
function woods(){const X=cam.position.x,Z=cam.position.z;if(hypot(X-wX,Z-wZ)<7||!G3.crownF)return;wX=X;wZ=Z;const N=ceil(WR/10)**2*4;
 if(!wM){const mk=(g,m)=>{const o=new THREE.InstancedMesh(g,m,N);o.frustumCulled=false;o.castShadow=true;scene.add(o);return o;};wM=[mk(G3.crownF,G3.leaf),mk(G3.trunk,G3.bark)];wM[0].setColorAt(0,new THREE.Color(1,1,1));}
 const o=new THREE.Object3D(),c=new THREE.Color();let n=0;const i0=floor((X-WR)/10),i1=floor((X+WR)/10),j0=floor((Z-WR)/10),j1=floor((Z+WR)/10);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const t=woodT(i,j);if(!t||n>=N||hypot(t.x-X,t.z-Z)>WR+4)continue;const s=clamp(t.h/9.2,.7,3);o.position.set(t.x,H(t.x,t.z)-.15,t.z);o.rotation.y=t.a*6.28;o.scale.set(s*.92,s,s*.92);o.updateMatrix();wM[0].setMatrixAt(n,o.matrix);const L=TREEC[t.b<.72?3:4];wM[0].setColorAt(n,c.set(L[floor(t.a*L.length)]));o.scale.set(s*.6,s,s*.6);o.updateMatrix();wM[1].setMatrixAt(n++,o.matrix);}
 for(const m of wM){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;}wM[0].instanceColor.needsUpdate=true;}
const woodMat=()=>{const m=new THREE.MeshStandardMaterial({map:G3.leafT??=leafTex(),vertexColors:true,roughness:.95,envMapIntensity:.6,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.wR=wT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWd;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWd=(modelMatrix*vec4(position,1.)).xz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWd;uniform float wR;').replace('#include <map_fragment>','{float d=distance(vWd,cameraPosition.xz)-wR+26.;if(d<22.&&d/22.<fract(sin(dot(floor(vWd*3.),vec2(12.9,78.2)))*43758.5))discard;}\n#include <map_fragment>');};return m;};
const leafTex=()=>tex(256,256,(g,w,h)=>{g.fillStyle='#7a7a7a';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const x=Math.random()*w,y=Math.random()*h,r=1.5+Math.random()*4,v=95+Math.random()*120|0;g.fillStyle=`rgba(${v},${v},${v},.8)`;for(const dx of[-w,0,w])for(const dy of[-h,0,h]){g.beginPath();g.ellipse(x+dx,y+dy,r,r*.55,x,0,7);g.fill();}}});
function plant(c){const items=(c.d.t||[]).filter(t=>!onTrack(t[0],t[1],2)&&!inTube(t[0],t[1])).map(t=>({x:t[0],z:t[1],s:t[3]*(t[2]==1?.72:1.1),f:t[2]>2,a:rnd()*6,col:pick(TREEC[t[2]])})),place=(t,o)=>{o.position.set(t.x,H(t.x,t.z)-.1,t.z);o.rotation.y=t.a;o.scale.setScalar(t.s);};if(!items.length)return;
 const A=items.filter(i=>!i.f),F=items.filter(i=>i.f),nc=i=>({...i,col:null});tiled(A,G3.crown,G3.leaf,place,touch?620:900);tiled(A.map(nc),G3.trunk,G3.bark,place,500);tiled(F,G3.crownF,G3.leaf,place,touch?260:420);tiled(F.map(nc),G3.trunk,G3.bark,(t,o)=>{place(t,o);o.scale.x*=.55;o.scale.z*=.55;},touch?150:220);items.forEach(t=>addBox(t.x,t.z,0,.6,.6));}
const inTube=(x,z)=>tsegs.size>0&&tubeAt(x,z,H(x,z)-2.4,3.8)!=null;
function lamps(c){const L=(lampC.get(c.cx+','+c.cz)||[]).filter(q=>{if(q.y!=null)return true;const n=nearRoad(q.x,q.z);return!((q.k!='c'&&n&&n.d<.35)||wallDist(q.x,q.z)<.5||onTrack(q.x,q.z,1.7)||inTube(q.x,q.z));}),pl=(t,o)=>{o.position.set(t.x,t.y??H(t.x,t.z),t.z);o.rotation.y=t.a;};if(!L.length)return;tiled(L,G3.pole,G3.steel,pl,420);tiled(L,G3.head,lampMat,pl,1100,false);tiled(L,G3.pool,poolMat,pl,420,false);}
function park(c){const L={},o=new THREE.Object3D(),C3=new THREE.Color();for(const q of parkC.get(c.cx+','+c.cz)||[]){const{x,z,k,h}=q;if(q.gone||abs(H(x+cos(h)*1.3,z-sin(h)*1.3)-H(x-cos(h)*1.3,z+sin(h)*1.3))>.55||abs(H(x-sin(h)*4,z-cos(h)*4)-H(x+sin(h)*4,z+cos(h)*4))>.68||wallDist(x,z)<1.25||inTube(x+1.9,z)||inTube(x-1.9,z)||inTube(x,z+1.9)||inTube(x,z-1.9))continue;const n=nearRoad(x,z);if(n&&n.d<.45||onTrack(x,z,2.6)||(cells.get(key(x,z))||[]).some(q=>hypot(q.x-x,q.z-z)<max(q.w,q.d)+2.7))continue;const t=floor(x/TILE)+','+floor(z/TILE);((L[k]??={})[t]??=[]).push(q);q.box=addBox(x,z,h,1.8,G3.len[k]);q.box.pk=1;(c.cars??=[]).push(q);}
 for(const k in L)for(const q in L[k]){const B=L[k][q],A=new Float32Array(B.length*3);B.forEach((c,i)=>{C3.set(k=='van'&&rnd()<.6?'#ece8e2':pick(PAINTS));A.set([C3.r,C3.g,C3.b],i*3);c.col='#'+C3.getHexString();});const m=LK.carMesh(G3[k],G3.car,B.length,A);m.userData.solo=true;B.forEach((c,i)=>{c.m=m;c.i=i;const fy=H(c.x-sin(c.h)*1.3,c.z-cos(c.h)*1.3),by=H(c.x+sin(c.h)*1.3,c.z+cos(c.h)*1.3);o.position.set(c.x,(fy+by)/2+.05,c.z);o.rotation.set(atan2(fy-by,2.6),c.h,0,'YXZ');o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.computeBoundingSphere();const[a,b]=q.split(',').map(Number);addTile(m,(a+.5)*TILE,(b+.5)*TILE,touch?170:330);}}

const glow=tex(128,128,g=>{const k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.35,'rgba(255,255,255,.4)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128);});
const lampMat=new THREE.MeshBasicMaterial(),poolMat=new THREE.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
const tcell=new Map();function onTrack(x,z,m){if(!tcell.size)for(const l of TN.lines)for(let i=1;i<l.p.length;i++){const a=l.p[i-1],b=l.p[i],n=ceil(hypot(b[0]-a[0],b[1]-a[1])/2);for(let j=0;j<=n;j++){const X=lerp(a[0],b[0],j/n),Z=lerp(a[1],b[1],j/n),k=key(X,Z);(tcell.get(k)??tcell.set(k,[]).get(k)).push([X,Z]);}}for(const i of[-1,0,1])for(const j of[-1,0,1])for(const p of tcell.get(key(x+i*CELL,z+j*CELL))||[])if(hypot(p[0]-x,p[1]-z)<m)return true;return false;}
function buildLandmarks(){
 for(const l of D.extra){const m=glb.getObjectByName(l.m).clone();m.position.set(l.x,l.y,l.z);m.rotation.set(0,l.r,0);m.scale.setScalar(l.s);m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(m);addBox(l.x,l.z,l.r,l.w-2,l.d-2,l.y);}
 for(const l of LM){if(!l.m){l.range=max(l.w/2+30,38);continue;}const m=glb.getObjectByName(l.m).clone();m.position.set(l.x,l.y,l.z);m.rotation.set(0,l.r,0);m.scale.setScalar(l.s);m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});scene.add(m);addBox(l.x,l.z,l.r,l.w-2,l.d-2,l.y);l.range=max(l.w,l.d)/2+(l.m=='posttower'?1450:34);if(l.m!='posttower'){let m=1e9;for(const r of ROADS)for(let i=0;i<r.p.length-1;i++)for(let t=0;t<=1;t+=.02)m=min(m,hypot(lerp(r.p[i][0],r.p[i+1][0],t)-l.x,lerp(r.p[i][1],r.p[i+1][1],t)-l.z));l.range=max(l.range,m+14);}}
 for(const[x,z,y]of D.towers){const m=glb.getObjectByName('tower').clone();m.position.set(x,y,z);m.rotation.y=-.9;m.scale.setScalar(1.22);m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});scene.add(m);}
 // a low wooded horizon
 const h=new Mesh3(),ring=(R,f,col)=>{const n=160;for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,p=(t,y)=>[cos(t)*R,y,sin(t)*R];h.quad(p(b,-30),p(a,-30),p(a,f(a)),p(b,f(b)),[0,0,1,0,1,1,0,1],col);}};
 ring(4300,a=>48+22*sin(a*7)+14*sin(a*17+1),[.2,.2,.24]); hills=h.to(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));hills.frustumCulled=false;
}

// ---------- cars
let car,carBody,wheels=[],head,paint,garage=null,CAR=CARS[0];
function carLook(o){o.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;if(m.material.name=='paint')m.material=paint;if(m.material.name=='carglass'){m.material.envMapIntensity=1.6;}if(m.material.name=='tail'){m.material.color.set('#400');m.material.emissive.set('#ff0818');m.material.emissiveIntensity=2.2;}});return o;}
function buildCar(){
 paint=new THREE.MeshPhysicalMaterial({color:0xd8124f,metalness:.45,roughness:.32,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5});
 car=new THREE.Group();carBody=new THREE.Group();car.add(carBody);scene.add(car);
 const plate=tex(256,64,g=>{g.fillStyle='#f4f2ec';g.fillRect(0,0,256,64);g.fillStyle='#2347a8';g.fillRect(0,0,26,64);g.fillStyle='#111';g.font='700 50px "Barlow Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('BN · LB 1770',142,35,218);});
 const p=new THREE.Mesh(new THREE.PlaneGeometry(.54,.135),new THREE.MeshStandardMaterial({map:plate,roughness:.4}));
 garage=createGarage({glb,car,body:carBody,paint,look:carLook,plate:p,S,onChange:c=>{CAR=c;},onOpen:o=>{paused=o;camSnap=true;for(const k in key_)key_[k]=0;}});wheels=garage.wheels;
 head=new THREE.SpotLight(0xffe6c4,120,75,.5,.7,1.4);head.position.set(0,.8,-2);head.target.position.set(0,-.2,-26);car.add(head,head.target);
 const u=new THREE.Mesh(new THREE.PlaneGeometry(2.6,5.4).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:glow,color:0,transparent:true,opacity:.75,depthWrite:false}));u.position.y=.09;car.add(u);
}
const S={x:0,z:0,y:0,vy:0,h:0,vx:0,vz:0,steer:0,yaw:0,pitch:0,roll:0,sunk:0,shake:0,rev:0,slip:0}, key_={up:0,down:0,left:0,right:0,hand:0};
let safe={x:0,z:0,y:0,h:0,d:0},safeT=0;
function spawn(){const t=BR.e-60,s=-5;S.x=BR.x+BR.ux*t-BR.uz*s;S.z=BR.z+BR.uz*t+BR.ux*s;S.y=deckY(t);S.h=atan2(BR.ux,BR.uz);S.vx=S.vz=S.vy=0;safe={x:S.x,z:S.z,y:S.y,h:S.h,d:1};}
function rescue(){if(S.ride)return;if(S.foot){beside(S.own);camSnap=true;return;}const n=nearRoad(safe.x,safe.z);S.x=safe.x;S.z=safe.z;S.y=safe.y;S.h=safe.h;S.vx=S.vz=S.vy=0;S.sunk=0;if(n&&!safe.d){S.x=n.x;S.z=n.z;S.y=H(n.x,n.z);S.h=atan2(-n.dx,-n.dz);}camSnap=true;}
function hit(nx,nz,dep,e=.25){S.x+=nx*dep;S.z+=nz*dep;const v=S.vx*nx+S.vz*nz;if(v<0){S.vx-=nx*v*(1+e);S.vz-=nz*v*(1+e);const fr=1-min(.35,-v*.025);S.vx*=fr;S.vz*=fr;if(-v>3){S.hits=(S.hits||0)+1;S.dbg?.(nx,nz,v);S.shake=min(1,-v/22);thud(min(1,-v/18));for(let i=0;i<8;i++)puff(S.x-nx*1.3,S.y+.5,S.z-nz*1.3,'spark');}const f=[-sin(S.h),-cos(S.h)],side=f[0]*nz-f[1]*nx;S.yaw+=clamp(side*v*.05,-1.2,1.2);}}
let ctl=key_;
// inside the map, a few metres from its edge; the areas touch each other
const inWorld=(x,z)=>[[3,0],[-3,0],[0,3],[0,-3]].every(d=>D.areas.some(a=>x+d[0]>a[0]-1&&x+d[0]<a[2]+1&&z+d[1]>a[1]-1&&z+d[1]<a[3]+1));
function step(dt){
 S.ease=max(0,(S.ease||0)-dt);
 if(S.sunk){S.sunk+=dt;S.y-=dt*1.6;S.vx*=.96;S.vz*=.96;S.x+=S.vx*dt;S.z+=S.vz*dt;if(S.sunk>1.9)rescue();return;}
 const fx=-sin(S.h),fz=-cos(S.h),rx=cos(S.h),rz=-sin(S.h);let vf=S.vx*fx+S.vz*fz,vl=S.vx*rx+S.vz*rz;
 const onB=!!S.deck,nr=nearRoad(S.x,S.z),grassy=!onB&&(!nr||nr.d>3),air=S.y>groundY(S.x,S.z,S.y)+.15,thr=ctl.up,brk=ctl.down;
 const tgt=(ctl.left-ctl.right);S.steer+=clamp(tgt-S.steer,-dt*(tgt?4.2:7),dt*(tgt?4.2:7));
 if(!air){let a=0;if(thr)a+=vf<-.5?22:CAR.acc*(1-min(1,(max(0,vf)/(grassy?(CAR.off?CAR.top*.9:30):CAR.top))**1.6));if(brk)a-=vf>.6?24:(vf>-11?8:0);if(!thr&&!brk)a-=clamp(vf,-1,1)*2.2;a-=vf*(grassy?(CAR.off?.06:.32):.012);if(ctl.hand)a-=clamp(vf,-1,1)*7;
  vf+=a*dt;const grip=ctl.hand?1.5:(abs(vl)>5?3.6*CAR.grip/9:(grassy?(CAR.off?7.5:5):CAR.grip));const was=vl;vl*=exp(-grip*dt);if(ctl.hand)vf+=abs(was-vl)*.35*Math.sign(vf);
  const ms=.62/(1+abs(vf)*.052),want=vf/2.72*Math.tan(S.steer*ms)*(ctl.hand?1.55:1);S.yaw=lerp(S.yaw,want,1-exp(-(ctl.hand?5:11)*dt));S.pitch=lerp(S.pitch,clamp(a*.0028,-.05,.045),1-exp(-7*dt));}
 S.h+=S.yaw*dt;S.roll=lerp(S.roll,clamp(S.yaw*vf*.0042*CAR.roll,-.075*CAR.roll,.075*CAR.roll),1-exp(-7*dt));S.vf=vf;S.slip=air?0:max(0,abs(vl)-2.6)+(ctl.hand&&abs(vf)>5?2:0)+(brk&&vf>9?1:0);
 S.vx=fx*vf+rx*vl;S.vz=fz*vf+rz*vl;S.x+=S.vx*dt;S.z+=S.vz*dt;S.acc=thr;S.spin=(S.spin||0)+vf*dt/CAR.r;
 // bridge parapets and ramp walls
 const b=bridgeAt(S.x,S.z);if(b.t>BR.a-1&&b.t<BR.b+1){const h=deckY(b.t),px=-BR.uz,pz=BR.ux,lim=BR.w-1.15;if(S.y>h-1.3&&S.y<h+4&&abs(b.s)>lim&&abs(b.s)<BR.w+1)hit(-px*Math.sign(b.s),-pz*Math.sign(b.s),abs(b.s)-lim);}
 const ho=CAR.len/2-.95;for(const o of[-ho,0,ho]){const r=1.02;for(const s of wsegs.get(key(S.x+fx*o,S.z+fz*o))||[]){if(s.y==null?S.y>s.t||S.y<s.b-3:abs(S.y-s.y)>1.4)continue;const px=S.x+fx*o-s.x,pz=S.z+fz*o-s.z,t=px*s.dx+pz*s.dz,q=clamp(t,0,s.l),ex=px-s.dx*q,ez=pz-s.dz*q,d=hypot(ex,ez);if(d>=1.6)continue;const sd=px*s.nx+pz*s.nz;if(q!=t||sd>0){if(d<r&&d>1e-4)hit(ex/d,ez/d,r-d);}else if(sd>-1.6)hit(s.nx,s.nz,r-sd);}
  const cx=S.x+fx*o,cz=S.z+fz*o;if(ckOf&&CK.size)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const t=woodT(floor(cx/10)+a,floor(cz/10)+b);if(!t)continue;const X=S.x+fx*o-t.x,Z=S.z+fz*o-t.z,d=hypot(X,Z),R=r+.32;if(d<R&&d>.01&&abs(S.y-H(t.x,t.z))<4)hit(X/d,Z/d,R-d);}
  for(const q of cells.get(key(cx,cz))||[]){if(abs(S.y-q.y)>3.4)continue;if(q.pk&&S.ease>0){if(hypot(S.x-q.x,S.z-q.z)<q.d+CAR.len/2+.4&&abs((S.x-q.x)*q.c-(S.z-q.z)*q.s)<2.1)S.ease=max(S.ease,.3);continue;}const dx=S.x+fx*o-q.x,dz=S.z+fz*o-q.z,lx=dx*q.c-dz*q.s,lz=dx*q.s+dz*q.c,ox=max(abs(lx)-q.w,0),oz=max(abs(lz)-q.d,0);if(ox*ox+oz*oz>=r*r)continue;let nx,nz,dep;const d=hypot(ox,oz);if(d>.001){nx=ox/d*Math.sign(lx);nz=oz/d*Math.sign(lz);dep=r-d;}else if(q.w-abs(lx)<q.d-abs(lz)){nx=Math.sign(lx)||1;nz=0;dep=q.w-abs(lx)+r;}else{nx=0;nz=Math.sign(lz)||1;dep=q.d-abs(lz)+r;}hit(nx*q.c+nz*q.s,-nx*q.s+nz*q.c,dep);}}
 trams.collide(hit);buses.collide(hit);
 // too steep to climb: retaining walls, cuttings, embankments
 for(const[ax,az]of[[fx,fz],[-fx,-fz],[rx,rz],[-rx,-rz]]){const q=ax==fx||ax==-fx?1.9:1.1,g=groundY(S.x+ax*q,S.z+az*q,S.y+.2);if(g-S.y>q*.62+.25&&S.vx*ax+S.vz*az>-.5)hit(-ax,-az,.04);}
 if(!inWorld(S.x,S.z)){let bd=1e9,bx=0,bz=0;for(const a of D.areas){const x=clamp(S.x,a[0]+3,a[2]-3),z=clamp(S.z,a[1]+3,a[3]-3),d=hypot(x-S.x,z-S.z);if(d<bd){bd=d;bx=x;bz=z;}}if(bd>.01)hit((bx-S.x)/bd,(bz-S.z)/bd,bd);note('Edge of the map','Turn round: Bonn is back that way');}
 const g=groundY(S.x,S.z,S.y+.2);if(S.y>g+.02){S.vy-=22*dt;S.y+=S.vy*dt;if(S.y<=g){if(S.vy<-5){S.shake=.5;thud(.5);}S.y=g;S.vy=0;}else if(g>waterY(S.z)+.6&&S.y-g<.35&&S.vy>-3){S.y=g;S.vy=0;}}else{S.y=g;S.vy=0;}
 if(S.y<waterY(S.z)+1){S.sunk=.01;splash();for(let i=0;i<40;i++)puff(S.x,waterY(S.z)+.6,S.z,'splash');note('In the Rhine','Fishing you out');}
 safeT+=dt;if(safeT>1&&nr&&(nr.d<-1.4||onB)&&!inRiver(S.x,S.z)|| (safeT>1&&onB)){safeT=0;safe={x:S.x,z:S.z,y:S.y,h:S.h,d:S.deck?1:0};}
 groundY(S.x,S.z,S.y+.2);S.deck=S.y>waterY(S.z)+1?deckHit:null;S.nr=S.deck?{r:S.deck.r}:nr;
}

// ---------- on foot: get out anywhere, walk about, take your own car again or any other that stands still
const PK=[],OB=[],left=[],stick={x:0,y:0};let footP=.16,footT=0,runK=0,runB=false,near=null,doorT=0,stepP=0,told=false;
const boxDist=(c,x=S.x,z=S.z)=>{const dx=x-c.x,dz=z-c.z,f=abs(dx*sin(c.h)+dz*cos(c.h))-(c.len||4.6)/2,s=abs(dx*cos(c.h)-dz*sin(c.h))-.92;return hypot(max(0,f),max(0,s));};
// is there room for a person here, on about the same level?
function roomy(x,z,y){if(wallDist(x,z)<.42||!inWorld(x,z))return false;const g=groundY(x,z,y-.4);if(abs(g-y)>.9||g<waterY(z)+.7&&inRiver(x,z))return false;for(const q of cells.get(key(x,z))||[]){if(abs(y-q.y)>3.4)continue;const dx=x-q.x,dz=z-q.z;if(abs(dx*q.c-dz*q.s)<q.w+.4&&abs(dx*q.s+dz*q.c)<q.d+.4)return false;}const b=bridgeAt(x,z);return!(b.t>BR.a-1&&b.t<BR.b+1&&abs(b.s)>BR.w-.5&&abs(b.s)<BR.w+1);}
function beside(c){const rx=cos(c.h),rz=-sin(c.h),L=(c.len||4.6)/2+.7,spots=[[-1.5,.2],[1.5,.2],[-1.5,1.5],[1.5,1.5],[0,-L],[0,L],[-2.4,0],[2.4,0]];let p=spots[0];for(const q of spots){const x=c.x+rx*q[0]+sin(c.h)*q[1],z=c.z+rz*q[0]+cos(c.h)*q[1];if(roomy(x,z,c.y)){p=q;break;}}S.x=c.x+rx*p[0]+sin(c.h)*p[1];S.z=c.z+rz*p[0]+cos(c.h)*p[1];S.y=groundY(S.x,S.z,c.y-.4);S.vx=S.vz=S.vy=0;}
const boxIn=c=>{c.box=addBox(c.x,c.z,c.h,1.84,c.len,c.y);};
function getOut(){if(S.foot||S.ride||S.sunk||nav.auto||hypot(S.vx,S.vz)>3)return;own=null;const c=S.own={x:S.x,z:S.z,y:S.y,h:S.h,v:0,len:CAR.len,id:CAR.id,col:garage.col,parked:1};S.foot=true;Object.assign(S,{vx:0,vz:0,vf:0,yaw:0,pitch:0,roll:0,slip:0,steer:0});beside(c);boxIn(c);ctl=key_;for(const k in key_)key_[k]=0;footP=.16;footT=1;camH=S.h;setFast(1);document.body.classList.add('foot');thud(.5);doorT=0;if(!told){told=true;note('On foot',touch?'Stick to walk, drag to look round':'WASD to walk, Shift to run, F to get in',4.5);}}
// leave the present car standing where it is and take another one
function leaveCar(){const c=S.own,m=car.clone(true),bad=[];m.traverse(o=>{if(o.isLight)bad.push(o,o.target);});for(const o of bad)o?.removeFromParent();c.paint=paint.clone();m.traverse(o=>{if(o.isMesh&&o.material==paint)o.material=c.paint;});m.visible=true;scene.add(m);c.m=m;left.push(c);if(left.length>4)drop(left[0]);}
function drop(c){const i=left.indexOf(c);if(i>=0)left.splice(i,1);unbox(c.box);scene.remove(c.m);c.paint.dispose();}
function getIn(q){const o=S.own;if(!S.foot||S.ride)return;let c=o;if(q.own)unbox(o.box);else{leaveCar();c=q.c;if(q.left){drop(c);garage.dress(c.id,c.col);garage.use(c.id);}else if(q.park){c.gone=1;unbox(c.box);c.m.setMatrixAt(c.i,new THREE.Matrix4().makeScale(0,0,0));c.m.instanceMatrix.needsUpdate=true;garage.dress(c.k,c.col);garage.use(c.k);S.ease=3;}else{const im=trM.find(m=>m.k==c.kind).im,a=im.geometry.getAttribute('aPaint'),k=c.slot;garage.dress(c.kind,'#'+new THREE.Color(a.getX(k),a.getY(k),a.getZ(k)).getHexString());c={x:c.x,z:c.z,y:c.y,h:c.h};const t=q.c;t.r=null;t.x=1e5;garage.use(t.kind);people.alight(c.x-cos(c.h)*1.7,c.z+sin(c.h)*1.7,.15);}}
 S.foot=false;S.own=null;Object.assign(S,{x:c.x,z:c.z,h:c.h,vx:0,vz:0,vy:0,vf:0,yaw:0,sunk:0});S.y=groundY(S.x,S.z,(c.y??H(c.x,c.z))+.3);safe={x:S.x,z:S.z,y:S.y,h:S.h,d:1};stick.x=stick.y=0;orbit=wrap(camH-S.h);orbitT=.4;camH=S.h;document.body.classList.remove('foot');for(const k in key_)key_[k]=0;thud(.6);doorT=0;}
// the car comes to the nearest street
function bring(){const c=S.own,n=nav.snapTo(S.x,S.z);if(!n)return;const N=nav.nodes,a=N[n.e.a],b=N[n.e.b],ux=(b.x-a.x)/n.e.l,uz=(b.z-a.z)/n.e.l,o=n.e.r.w/2-1.05;unbox(c.box);c.x=n.x-uz*o;c.z=n.z+ux*o;c.y=roadY(n.e.r,a.y,b.y,n.t,n.x,n.z);c.h=atan2(-ux,-uz);c.tilt=null;for(const t of TR)if(hypot(t.x-c.x,t.z-c.z)<6)t.r=null;if(boxDist(c)<.5)beside(c);boxIn(c);thud(.4);note('Here is your car','');}
// a car left on the rails is towed to the kerb after a while
function tow(c){for(let r=2;r<16;r+=1)for(let k=0;k<12;k++){const x=c.x+cos(k*PI/6)*r,z=c.z+sin(k*PI/6)*r,n=nearRoad(x,z);if(onTrack(x,z,2.4)||wallDist(x,z)<1.4||n&&n.d<.3||abs(groundY(x,z,c.y)-c.y)>.7||(cells.get(key(x,z))||[]).some(q=>hypot(q.x-x,q.z-z)<max(q.w,q.d)+2.6))continue;unbox(c.box);c.x=x;c.z=z;c.y=groundY(x,z,c.y+.3);c.tilt=null;boxIn(c);if(c.m)c.m.position.set(c.x,c.y,c.z);note('Towed','Your car was in the way of the tram');return;}}
function findCar(){let b=null,bd=1.5;const t=(c,q,m=1.5)=>{if(abs((c.y??S.y)-S.y)>2)return;const d=boxDist(c);if(d<min(bd,m)){bd=d;b=q;}};t(S.own,{own:1},1.9);if(b)return b;for(const c of left)t(c,{c,left:1});for(const k of CK.values())for(const c of k.cars||[])if(!c.gone&&c.m&&abs(c.x-S.x)<5&&abs(c.z-S.z)<5){c.len=G3.len[c.k];t(c,{c,park:1});}for(const c of TR)if(c.r&&c.v<2&&abs(c.x-S.x)<5&&abs(c.z-S.z)<5)t(c,{c},1.3);return b;}
function doorway(dt){if((doorT-=dt)>0)return;doorT=.15;let s='';if(S.foot&&!S.ride){near=findCar();s=near?near.own?'Get in':near.left?'Get in':'Take this car':boxDist(S.own)>45?'Bring my car':'';}else if(!S.ride&&!S.sunk&&!nav.auto&&hypot(S.vx,S.vz)<2.2)s='Get out';if(s)$('door').textContent=s;show('door',!!s);}
function useDoor(){if(!playing||S.ride)return;if(!S.foot)getOut();else{near=findCar();if(near)getIn(near);else if(boxDist(S.own)>45)bring();}doorT=0;}
function walk(dt){footT-=dt;let x=stick.x+(key_.right-key_.left),z=stick.y+(key_.up-key_.down),m=hypot(x,z);if(m>1){x/=m;z/=m;m=1;}const run=runK||runB,want=m<.08?0:run?6.6:m<.62?1.7:3.4,wx=-sin(camH)*z+cos(camH)*x,wz=-cos(camH)*z-sin(camH)*x,k=1-exp(-9*dt);
 if(want){const h=atan2(-wx,-wz);S.h+=wrap(h-S.h)*(1-exp(-11*dt));if(footT<0&&camMode!=2){const d=wrap(S.h-camH);if(abs(d)<2.2)camH+=d*(1-exp(-(run?1.3:.8)*dt));}if(camMode==2&&footT<0)camH-=x*.9*dt*m;}
 const q=m>.08?want/m:0;S.vx=lerp(S.vx,wx*q,k);S.vz=lerp(S.vz,wz*q,k);let n=max(1,ceil(hypot(S.vx,S.vz)*dt/.12));const ox=S.x,oz=S.z;while(n-->0)stride(S.vx*dt/max(1,ceil(hypot(S.vx,S.vz)*dt/.12)),S.vz*dt/max(1,ceil(hypot(S.vx,S.vz)*dt/.12)));
 const g=groundY(S.x,S.z,S.y-.4);if(S.y>g+.06){S.vy-=20*dt;S.y=max(g,S.y+S.vy*dt);if(S.y==g)S.vy=0;}else{S.y=lerp(S.y,g,1-exp(-22*dt));S.vy=0;}
 S.vf=hypot(S.x-ox,S.z-oz)/max(dt,.001);groundY(S.x,S.z,S.y-.2);S.deck=S.y>waterY(S.z)+1?deckHit:null;S.nr=S.deck?{r:S.deck.r}:nearRoad(S.x,S.z);}
function stride(dx,dz){const okay=(x,z)=>{if(!inWorld(x,z))return false;const g=groundY(x,z,S.y-.4),l=hypot(dx,dz)||1,h=groundY(x+dx/l*.3,z+dz/l*.3,S.y-.4);return h-S.y<.62&&g-S.y<.62&&!(g<waterY(z)+.6&&inRiver(x,z));};
 if(okay(S.x+dx,S.z+dz)){S.x+=dx;S.z+=dz;}else if(okay(S.x+dx,S.z))S.x+=dx;else if(okay(S.x,S.z+dz))S.z+=dz;else{S.vx=S.vz=0;}
 const r=.36,push=(nx,nz,d)=>{S.x+=nx*d;S.z+=nz*d;};
 for(const s of wsegs.get(key(S.x,S.z))||[]){if(s.y==null?S.y>s.t||S.y<s.b-3:abs(S.y-s.y)>1.4)continue;const px=S.x-s.x,pz=S.z-s.z,t=px*s.dx+pz*s.dz,q=clamp(t,0,s.l),ex=px-s.dx*q,ez=pz-s.dz*q,d=hypot(ex,ez);if(d>=1)continue;const sd=px*s.nx+pz*s.nz;if(q!=t||sd>0){if(d<r&&d>1e-4)push(ex/d,ez/d,r-d);}else if(sd>-1)push(s.nx,s.nz,r-sd);}
 const solid=(x,z,c,s,w,d)=>{const X=S.x-x,Z=S.z-z,lx=X*c-Z*s,lz=X*s+Z*c,ax=w+r-abs(lx),az=d+r-abs(lz);if(ax<=0||az<=0)return false;if(ax<az){const q=Math.sign(lx)||1;push(q*c,-q*s,ax);}else{const q=Math.sign(lz)||1;push(q*s,q*c,az);}return true;};
 for(const q of cells.get(key(S.x,S.z))||[])if(abs(S.y-q.y)<3.4)solid(q.x,q.z,q.c,q.s,q.w,q.d);
 for(const c of TR)if(c.r&&abs(c.x-S.x)<6&&abs(c.z-S.z)<6&&abs(c.y-S.y)<2)if(solid(c.x,c.z,cos(c.h),sin(c.h),.92,G3.len[c.kind]/2)&&c.v>3){S.shake=.5;thud(.5);c.v*=.3;}
 for(const c of big)if(abs(c.x-S.x)<4&&abs(c.z-S.z)<4&&abs(c.y-S.y)<2.4){const X=S.x-c.x,Z=S.z-c.z,d=hypot(X,Z);if(d<1.75&&d>.01)push(X/d,Z/d,1.75-d);}
 for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const t=woodT(floor(S.x/10)+a,floor(S.z/10)+b);if(!t)continue;const X=S.x-t.x,Z=S.z-t.z,d=hypot(X,Z);if(d<.6&&d>.01)push(X/d,Z/d,.6-d);}
 const b=bridgeAt(S.x,S.z);if(b.t>BR.a-1&&b.t<BR.b+1){const h=deckY(b.t),lim=BR.w-.5;if(S.y>h-1.3&&S.y<h+4&&abs(b.s)>lim&&abs(b.s)<BR.w+1)push(BR.uz*Math.sign(b.s),-BR.ux*Math.sign(b.s),abs(b.s)-lim);}}
const fM=new THREE.Matrix4(),fQ=new THREE.Quaternion(),fU=new V3(0,1,0);
function figure(dt){const W=people.me;W.m.visible=!!S.foot&&playing&&S.ride!='in'&&camMode!=2;if(!S.foot)return;const v=S.ride?0:S.vf||0,p0=stepP;stepP+=dt*v*3.9/(1+v*.17);if(v>.6&&floor(stepP/PI)!=floor(p0/PI))burst(v>5?900:620,v>5?.16:.09,.06);if(!W.m.visible)return;W.pose(stepP,clamp((v-2.6)/3.4,0,1),min(1,v/1.3));fQ.setFromAxisAngle(fU,S.h);W.m.setMatrixAt(0,fM.compose(ct.set(S.x,S.y+.03,S.z),fQ,cp.set(1.04,1.04,1.04)));W.m.instanceMatrix.needsUpdate=true;}

// ---------- traffic on a street graph
const PAINTS=['#e8e4de','#15161b','#7d828c','#23426f','#b9bcc2','#f0f0f0','#7a1f2c','#2a5548','#c9c2b4','#33363d','#9aa0a8','#a8352c','#1d2f4a'];
const TR=[],G=[];let trM=[];
// hairpins and the old road up the Drachenfels stay free of traffic and parked cars
function markTight(L){let n=0;for(const r of L){if(r.k=='b'||r.o||r.w>7)continue;const p=r.p,h=[];let d=0;for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(l>.1)h.push([d+l/2,atan2(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])]);d+=l;}let t=r.n=='Drachenfelsstraße';for(let i=0;i<h.length&&!t;i++){let s=0;for(let j=i+1;j<h.length&&h[j][0]-h[i][0]<32;j++){s+=wrap(h[j][1]-h[j-1][1]);if(abs(s)>2.3){t=true;break;}}}if(t){r.tight=1;n++;}}return n;}
function buildTraffic(){
 const id=new Map(),node=p=>{const k=p[0]+','+p[1];if(!id.has(k)){id.set(k,G.length);G.push({x:p[0],z:p[1],y:p[2]??H(p[0],p[1]),e:[]});}return id.get(k);};
 markTight(D.g);
 for(const r of D.g)for(let i=0;i<r.p.length-1;i++){const a=node(r.p[i]),b=node(r.p[i+1]);if(a==b)continue;const ka=r.p[i][0]+','+r.p[i][1],kb=r.p[i+1][0]+','+r.p[i+1][1];G[a].e.push({to:b,r,lim:r.v??-1,st:signals.byEdge.get(ka+'>'+kb)});if(!r.o)G[b].e.push({to:a,r,lim:r.vb??r.v??-1,st:signals.byEdge.get(kb+'>'+ka)});}
 const N=touch?26:44,cols=['#e8e4de','#1c1d24','#8a8f9a','#2c4f8c','#d8a02c','#f0f0f0','#7a1f2c','#2f6b5a','#c9c2b4','#ff7a3c'];
 for(let i=0;i<N;i++)TR.push({x:0,z:0,y:0,h:0,v:0,a:0,b:0,t:0,r:null,far:true});
 const cm=LK.carMaterial(),kinds=['hatch','sedan','suv','van','hatch','sedan'],C3=new THREE.Color();TR.forEach((t,i)=>{t.kind=kinds[i%6];t.wz={hatch:[-1.225,1.285],sedan:[-1.55,1.61],suv:[-1.475,1.535],van:[-1.72,1.6]}[t.kind];});
 for(const k of['hatch','sedan','suv','van']){const L=TR.filter(t=>t.kind==k),A=new Float32Array(L.length*3);L.forEach((t,i)=>{t.slot=i;C3.set(k=='van'&&rnd()<.7?'#ece8e2':pick(PAINTS));A.set([C3.r,C3.g,C3.b],i*3);});const im=LK.carMesh(LK.bakeCar(glb.getObjectByName(k+'_t')),cm,L.length,A);im.frustumCulled=false;scene.add(im);trM.push({im,k});}
 const wi=LK.carMesh(LK.bakeCar(glb.getObjectByName('wheelb')),cm,N*4,new Float32Array(N*12));wi.frustumCulled=false;scene.add(wi);trM.push({im:wi,k:'wheel'});
}
const nextEdge=(a,b)=>{const E=G[b].e.filter(e=>!e.r.tight),o=E.filter(e=>e.to!=a);return o.length?o[floor(Math.random()*o.length)]:E[0];};
const laneO=(r,i)=>r.o?(r.w>8?(i%2?1:-1)*r.w/4:0):min(r.w/4,2.6);
function place(t){for(let k=0;k<60;k++){const a=floor(Math.random()*G.length),A=G[a];if(!A.e.length)continue;const d=hypot(A.x-S.x,A.z-S.z);if(d<(t.init?130:60)||d>430)continue;const e=A.e[floor(Math.random()*A.e.length)];if(e.r.tight)continue;const B=G[e.to],l=hypot(B.x-A.x,B.z-A.z)||.1,u=Math.random()*l;Object.assign(t,{pc:min(31,pace(e)*(.88+.12*Math.random())),st:e.st,a,b:e.to,r:e.r,nx:nextEdge(a,e.to),t:u,l,v:7,x:lerp(A.x,B.x,u/l),z:lerp(A.z,B.z,u/l),y:roadY(e.r,A.y,B.y,u/l,lerp(A.x,B.x,u/l),lerp(A.z,B.z,u/l)),init:true,px:0,pz:0,roll:0});t.h=atan2(A.x-B.x,A.z-B.z);const ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,o=laneO(t.r,TR.indexOf(t));t.x-=uz*o;t.z+=ux*o;return;}t.x=1e5;t.r=null;}
const tm=new THREE.Object3D(),wm=new THREE.Matrix4(),m4=new THREE.Matrix4();
function traffic(dt){
 for(let i=0;i<TR.length;i++){const t=TR[i];if(!t.r||hypot(t.x-S.x,t.z-S.z)>470){place(t);continue;}
  const A=G[t.a],B=G[t.b],ux=(B.x-A.x)/t.l,uz=(B.z-A.z)/t.l;let lim=t.pc;const rem=t.l-t.t;if(t.nx){const p=min(31,pace(t.nx)*.93);if(p<lim)lim=min(lim,Math.sqrt(p*p+7*rem));}if(rem<16&&t.nx){const C=G[t.nx.to],q=hypot(C.x-B.x,C.z-B.z)||1;if(((C.x-B.x)*ux+(C.z-B.z)*uz)/q<.85)lim=min(lim,4.5);}
  if(t.st)lim=min(lim,signals.limit(t.st,t.st.pos-t.t-2.6,t.v));if(t.nx?.st)lim=min(lim,signals.limit(t.nx.st,rem+t.nx.st.pos-2.6,t.v));if(t.nx&&!t.nx.st&&rem+0<30){const e2=G[t.nx.to].e;if(e2.length<3)for(const e of e2)if(e.st&&e.to!=t.b)lim=min(lim,signals.limit(e.st,rem+hypot(G[t.nx.to].x-B.x,G[t.nx.to].z-B.z)+e.st.pos-2.6,t.v));}
  const ahead=(x,z,r,y)=>{if(abs(y-t.y)>2.5)return false;const dx=x-t.x,dz=z-t.z,f=dx*ux+dz*uz,s=abs(-dx*uz+dz*ux);return f>0&&f<r&&s<2;};if(!S.ride&&ahead(S.x,S.z,6+t.v*1.1,S.y))lim=0;t.pass=max(0,(t.pass||0)-dt);if(!t.pass)for(const p of PK)if(ahead(p.x,p.z,8+t.v*1.2,p.y)){lim=0;if(t.v<.5&&(t.wt=(t.wt||0)+dt)>2){t.wt=0;t.pass=6;}break;}if(t.pass)lim=min(lim,5);t.lo=lerp(t.lo||0,t.pass?2.9:0,1-exp(-2.2*dt));for(const c of big){if(abs(c.x-t.x)>26||abs(c.z-t.z)>26)continue;const dx=c.x-t.x,dz=c.z-t.z,f=dx*ux+dz*uz,s=abs(-dx*uz+dz*ux);if(abs(c.y-t.y)<2.5&&f>0&&f<5.5+t.v*1.2&&s<2.3){lim=min(lim,f<5.5?0:max(0,-(sin(c.h)*ux+cos(c.h)*uz)*c.v));}else if(c.v>2&&f>-2&&f<5+t.v*1.3){const X=dx-sin(c.h)*c.v*1.3,Z=dz-cos(c.h)*c.v*1.3,F=X*ux+Z*uz,q=abs(-X*uz+Z*ux);if(F>1&&F<7+t.v&&q<2)lim=min(lim,1);}}for(let j=0;j<TR.length;j++)if(j!=i&&ahead(TR[j].x,TR[j].z,6+t.v*.7,TR[j].y)&&cos(TR[j].h-t.h)>.3){lim=min(lim,TR[j].v*.7);break;}
  t.v+=clamp(lim-t.v,-14*dt,4*dt);t.t+=t.v*dt;t.roll+=t.v*dt;let dead=false;while(t.t>=t.l){const e=t.nx;if(!e){dead=true;break;}t.t-=t.l;t.a=t.b;t.b=e.to;t.r=e.r;t.pc=min(31,pace(e)*(.88+.12*Math.random()));t.st=e.st;t.l=hypot(G[t.b].x-G[t.a].x,G[t.b].z-G[t.a].z)||.1;t.nx=nextEdge(t.a,t.b);}if(dead){place(t);continue;}
  const A2=G[t.a],B2=G[t.b],vx=(B2.x-A2.x)/t.l,vz=(B2.z-A2.z)/t.l,o=laneO(t.r,i)-t.lo,tx=A2.x+vx*t.t-vz*o,tz=A2.z+vz*t.t+vx*o,k=1-exp(-5*dt);t.px*=exp(-1.2*dt);t.pz*=exp(-1.2*dt);t.x=lerp(t.x,tx+t.px,k);t.z=lerp(t.z,tz+t.pz,k);t.h+=wrap(atan2(-vx,-vz)-t.h)*(1-exp(-4*dt));{const q=clamp(t.t/t.l,0,1),fy=roadY(t.r,A2.y,B2.y,min(1,q+1.3/t.l),t.x-sin(t.h)*1.3,t.z-cos(t.h)*1.3),by=roadY(t.r,A2.y,B2.y,max(0,q-1.3/t.l),t.x+sin(t.h)*1.3,t.z+cos(t.h)*1.3);t.y=(fy+by)/2;t.tilt=lerp(t.tilt||0,clamp(atan2(fy-by,2.6),-.3,.3),1-exp(-9*dt));}
  const dx=S.x-t.x,dz=S.z-t.z,d=hypot(dx,dz);if(!S.ride&&!S.foot&&fast!=99&&d<4.6&&abs(S.y-t.y)<1.5){for(const p of[-1.2,1.2])for(const q of[-1.2,1.2]){const ex=S.x-sin(S.h)*p-(t.x-sin(t.h)*q),ez=S.z-cos(S.h)*p-(t.z-cos(t.h)*q),e=hypot(ex,ez);if(e<1.95&&e>.01){const im=max(0,-(S.vx*ex+S.vz*ez)/e);hit(ex/e,ez/e,(1.95-e)*.7,.15);t.px-=ex/e*im*.3;t.pz-=ez/e*im*.3;t.v*=.4;}}}}
 TR.forEach((t,i)=>{tm.position.set(t.x,t.y,t.z);tm.rotation.set(t.tilt||0,t.h,0,'YXZ');tm.scale.set(1,1,1);tm.updateMatrix();for(const{im,k}of trM){if(k==t.kind)im.setMatrixAt(t.slot,tm.matrix);else if(k=='wheel')[[-.84,t.wz[0]],[.84,t.wz[0]],[-.84,t.wz[1]],[.84,t.wz[1]]].forEach((w,j)=>{wm.makeRotationX(-(t.roll||0)/.345).setPosition(w[0],.345,w[1]);im.setMatrixAt(i*4+j,m4.multiplyMatrices(tm.matrix,wm));});}});trM.forEach(o=>o.im.instanceMatrix.needsUpdate=true);
}

// ---------- smoke, sparks, skid marks
const PN=160,pt=[...Array(PN)].map(()=>({life:0,p:new V3,v:new V3,s:1,k:''}));let pi=0;
const pMat=new THREE.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,opacity:.2}),pI=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),pMat,PN);pI.frustumCulled=false;scene.add(pI);const pc=new THREE.Color();for(let i=0;i<PN;i++)pI.setColorAt(i,pc.set('#fff'));
function puff(x,y,z,k){const q=pt[pi++%PN];q.p.set(x+(Math.random()-.5)*.5,y,z+(Math.random()-.5)*.5);q.k=k;q.life=q.max=k=='spark'?.45:1.1;const s=k=='spark'?7:k=='splash'?6:1;q.v.set((Math.random()-.5)*s,Math.random()*s*(k=='splash'?1.7:.8)+.4,(Math.random()-.5)*s);}
function particles(dt){pt.forEach((q,i)=>{if(q.life>0){q.life-=dt;q.p.addScaledVector(q.v,dt);if(q.k!='smoke')q.v.y-=11*dt;const a=1-q.life/q.max;tm.position.copy(q.p);tm.quaternion.copy(cam.quaternion);tm.scale.setScalar(q.life<=0?0:q.k=='spark'?.14:q.k=='splash'?1.2+a:(.7+a*3)*(1-a*a));pI.setColorAt(i,q.k=='spark'?pc.setRGB(5,2.4,.7):q.k=='splash'?pc.set('#d8c8d8'):pc.set('#c79aa2'));}else tm.scale.setScalar(0);tm.updateMatrix();pI.setMatrixAt(i,tm.matrix);});pI.instanceMatrix.needsUpdate=true;pI.instanceColor.needsUpdate=true;}
const SK=500,skid=new THREE.InstancedMesh(new THREE.PlaneGeometry(.24,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x0c0a10,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),SK);skid.frustumCulled=false;skid.count=0;let sk=0,lastSk=null;scene.add(skid);
function skids(){if(S.slip<1.2||S.sunk){lastSk=null;return;}const w=[-.86,.86].map(o=>{const x=S.x+cos(S.h)*o+sin(S.h)*1.36,z=S.z-sin(S.h)*o+cos(S.h)*1.36;return[x,z,groundY(x,z,S.y+.3)];});if(lastSk)w.forEach((p,i)=>{const q=lastSk[i],l=hypot(p[0]-q[0],p[1]-q[1]);if(l<.05||l>5)return;tm.position.set((p[0]+q[0])/2,(p[2]+q[2])/2+.09,(p[1]+q[1])/2);tm.rotation.set(-atan2(p[2]-q[2],l),atan2(p[0]-q[0],p[1]-q[1]),0,'YXZ');tm.scale.set(1,1,l*1.05);tm.updateMatrix();skid.setMatrixAt(sk++%SK,tm.matrix);skid.count=min(SK,sk);skid.instanceMatrix.needsUpdate=true;});lastSk=w;if(Math.random()<.55)for(const p of w)puff(p[0],S.y+.25,p[1],'smoke');}

// ---------- camera
let camMode=0,camSnap=true,orbit=0,orbitT=0,playing=false,camH=0,shT=0;const cp=new V3,ct=new V3,cl=new V3;
function camera(dt,T){
 if(garage.open){const P=innerWidth<innerHeight,a=2.5+S.h+T*.32,d=(P?7.9:8.4)+CAR.cd*1.1,x=S.x+sin(a)*d,z=S.z+cos(a)*d;cam.fov=P?64:42;cam.position.set(x,max(S.y+1.5+CAR.ch*.5,H(x,z)+.5),z);const wd=P?0:-1.75;cam.lookAt(S.x-cos(a)*wd,S.y+(P?-1.35:.55)+CAR.ch*.4,S.z+sin(a)*wd);cam.updateProjectionMatrix();return;}
 if(!playing){const a=sin(T*.09)*.35+2.35+S.h;cam.fov=innerWidth<innerHeight?62:44;ct.set(S.x,S.y+1.1,S.z);cam.position.set(S.x+sin(a)*8.2,S.y+1.35,S.z+cos(a)*8.2);const wd=innerWidth<innerHeight?0:2.3;cam.lookAt(ct.x-cos(a)*wd,ct.y+(wd?.25:-.9),ct.z+sin(a)*wd);cam.updateProjectionMatrix();return;}
 if(S.ride=='wait'){const b=buses.ride.bus,h=S.h,X=b.x-S.x,Z=b.z-S.z,D=hypot(X,Z)||1,k=min(1,D/40);cp.set(S.x-cos(h)*1-sin(h)*4.6,S.y+1.95,S.z+sin(h)*1-cos(h)*4.6);ct.set(S.x+X/D*min(D,30),lerp(S.y+1.6,b.y+1.6,k),S.z+Z/D*min(D,30));const q=camSnap?1:1-exp(-3*dt);cam.position.lerp(cp,camSnap?1:1-exp(-6*dt));cl.lerp(ct,q);cam.lookAt(cl);cam.fov=innerWidth<innerHeight?74:56;cam.updateProjectionMatrix();camSnap=false;camH=S.h;return;}
 const v=hypot(S.vx,S.vz),sp=min(1,v/55),rev=S.vf<-3?PI:0;orbitT-=dt;if(orbitT<0)orbit*=exp(-3*dt);
 if(S.ride&&camMode==2){cam.position.set(S.x-sin(S.h)*5.7+cos(S.h)*.35,S.y+2.15,S.z-cos(S.h)*5.7-sin(S.h)*.35);cam.lookAt(S.x-sin(S.h+orbit)*40,S.y+.9,S.z-cos(S.h+orbit)*40);}
 else if(flying()){const v=flyV,b=nav.ahead(-(16+v*.13)),f=nav.ahead(24+v*.3),k=1-exp(-4.5*dt);cp.set(b.x,max(S.y+6+v*.06,H(b.x,b.z)+5+v*.03),b.z);ct.set(f.x,min(f.y,S.y+30)+1,f.z);fo.lerp(cp.sub(S),k);fl.lerp(ct.sub(S),k);cam.position.copy(fo).add(S);{const g=H(cam.position.x,cam.position.z)+3;if(cam.position.y<g)cam.position.y=g;}cl.copy(fl).add(S);cam.lookAt(cl);camH=S.h;}
 else if(S.foot&&!S.ride&&camMode==2){cam.position.set(S.x,S.y+1.66,S.z);cam.lookAt(S.x-sin(camH)*cos(footP-.16)*10,S.y+1.66-sin(footP-.16)*10,S.z-cos(camH)*cos(footP-.16)*10);}
 else if(camMode==2&&!S.foot){{const[ey,ef,ex]=CAR.eye;cam.position.set(S.x-sin(S.h)*ef+cos(S.h)*(ex||0),S.y+ey,S.z-cos(S.h)*ef-sin(S.h)*(ex||0));}cam.lookAt(S.x-sin(S.h)*20,S.y+1.1+S.pitch*20,S.z-cos(S.h)*20);}
 else{const ft=S.foot&&!S.ride,R=camMode?5.6:3.5,mv=v>4&&!S.sunk?atan2(-S.vx,-S.vz):S.h,th=v>4&&!rev?S.h+wrap(mv-S.h)*.45:S.h;if(!ft)camH+=wrap(th-camH)*(camSnap?1:1-exp(-5.5*dt));const a=ft?camH:camH+orbit,D_=ft?R*cos(footP):S.ride?(camMode?22:13):(camMode?8.6:5.7)+CAR.cd+sp*1.3,HC=ft?1.45+R*sin(footP):S.ride?(camMode?8.5:4):(camMode?3.1:1.85)+CAR.ch;
  cp.set(S.x+sin(a)*D_,max(S.y,S.sunk?waterY(S.z)+.6:-9)+HC,S.z+cos(a)*D_);if(ft)ct.set(S.x-sin(a)*.4,S.y+1.45,S.z-cos(a)*.4);else ct.set(S.x-sin(a)*2.5,S.y+1.15,S.z-cos(a)*2.5);
  {let k=1;const X=cp.x-S.x,Z=cp.z-S.z,test=new Set();for(let q=0;q<=1;q+=.25)for(const s of wsegs.get(key(S.x+X*q,S.z+Z*q))||[])s.y==null&&S.y<s.t&&S.y>s.b-3&&test.add(s);for(const s of test){const den=X*s.nx+Z*s.nz;if(den>-1e-6)continue;const t=((s.x-S.x)*s.nx+(s.z-S.z)*s.nz)/den;if(t<=0||t>=k)continue;const q=(S.x+X*t-s.x)*s.dx+(S.z+Z*t-s.z)*s.dz;if(q>-.3&&q<s.l+.3)k=t;}if(k<1){k=max(.28,k-.07);cp.x=S.x+X*k;cp.z=S.z+Z*k;cp.y+=(1-k)*1.1;}}
  const tb=tsegs.size?tubeAt(cp.x,cp.z,cp.y-2,4.5):null;if(tb!=null&&S.y-tb<2.5||S.deck?.r.tube){const f=tb??S.y;cp.y=clamp(cp.y,f+.8,f+2.9);}else if(!S.sunk)cp.y=max(cp.y,min(S.y+7,groundY(cp.x,cp.z,cp.y-1.5)+(ft?.3:.75)));
  if(ft)for(const q of cells.get(key(cp.x,cp.z))||[]){const X=cp.x-q.x,Z=cp.z-q.z;if((q.pk||q==S.own.box||left.some(c=>c.box==q))&&abs(X*q.c-Z*q.s)<q.w+.5&&abs(X*q.s+Z*q.c)<q.d+.5)cp.y=max(cp.y,q.y+(q.d>2.5?2.7:2.15));}
  const k=camSnap?1:1-exp(-16*dt);cam.position.lerp(cp,k);cl.lerp(ct,camSnap?1:1-exp(-20*dt));cam.lookAt(cl);}
 camSnap=false;woods();S.shake*=exp(-5*dt);shT+=dt*40;const j=S.shake*.14+sp*sp*.008;cam.position.x+=sin(shT*1.3)*j;cam.position.y+=sin(shT*1.7)*j;cam.fov=lerp(cam.fov,(innerWidth<innerHeight?72:58)+sp*17,1-exp(-4*dt));cam.updateProjectionMatrix();
}

// ---------- sunset / night
let night=false;
function setTime(n){night=n;const c=(u,h,k=1)=>u.value.set(h).multiplyScalar(k);
 if(!n){c(skyU.uTop,'#3d4aa6',.62);c(skyU.uMid,'#ff6d93',.8);c(skyU.uLow,'#ffa55c',1.15);skyU.uGlow.value=1;skyU.uNight.value=0;scene.fog.color.set('#e08088').multiplyScalar(.62);scene.fog.density=.0008;sun.color.set('#ff9a55');sun.intensity=5.2;hemi.color.set('#ff9fb8');hemi.groundColor.set('#5a4a78');hemi.intensity=.75;renderer.toneMappingExposure=1.08;}
 else{c(skyU.uTop,'#070a22',.6);c(skyU.uMid,'#1a1646',.65);c(skyU.uLow,'#5a2c6a',.5);skyU.uGlow.value=.05;skyU.uNight.value=1;scene.fog.color.set('#2a1840').multiplyScalar(.5);scene.fog.density=.0013;sun.color.set('#8fa4ff');sun.intensity=.45;hemi.color.set('#7a74d8');hemi.groundColor.set('#3a2440');hemi.intensity=.7;renderer.toneMappingExposure=1.75;}
 const k=n?1:0;FAC.forEach(m=>m.emissiveIntensity=lerp(.75,1.9,k));LK.carLights.value=lerp(.7,1.6,k);if(film){film.uniforms.uNight.value=k;}baseShop.emissiveIntensity=lerp(1.15,1.9,k);baseHome.emissiveIntensity=lerp(.6,1.4,k);lampMat.color.setRGB(4.2,2.7,1.4).multiplyScalar(lerp(.8,1.7,k));poolMat.color.setRGB(1,.62,.3).multiplyScalar(lerp(.1,.5,k));head&&(head.intensity=lerp(50,420,k));glb&&glb.traverse(o=>{if(o.isMesh&&o.material.name=='win')o.material.emissiveIntensity=lerp(.5,2,k);});
 envRT?.dispose();envRT=pm.fromScene(skyScene,.01);scene.environment=envRT.texture;scene.environmentIntensity=n?1.7:1.05;$('bNight').textContent=n?'Sunset':'Night';}

// ---------- HUD
const show=(id,on)=>$(id).classList.toggle('off',!on);let noteT=0,found=new Set();
function note(a,b,t=3.5){$('card').children[0].textContent=a;$('card').children[1].textContent=b;show('card',true);noteT=t;}
const MS=touch?.35:.42;
function pieceMap(c){const cv=document.createElement('canvas'),n=cv.width=cv.height=Math.ceil(CH*MS)+1,g=cv.getContext('2d'),X=c.cx*CH,Z=c.cz*CH,q=p=>[(p[0]-X)*MS,(p[1]-Z)*MS],pl=(L,s)=>{g.fillStyle=s;g.beginPath();L.forEach((p,i)=>g[i?'lineTo':'moveTo'](...q(p)));g.fill();};
 g.fillStyle='#4a2f55';g.fillRect(0,0,n,n);pl([...WB,...EB.slice().reverse()],'#3f7fb4');for(const p of c.d.pk||[])pl(p[0],'#5f8a5a');g.fillStyle='#6d4a78';for(const k of c.tiles)for(const b of readTile(k)){g.beginPath();b.rings[0].forEach((e,i)=>g[i?'lineTo':'moveTo'](...q([e.x,e.z])));g.fill();}
 g.lineCap=g.lineJoin='round';const R=mapRoads.filter(([b])=>b[0]<X+CH+20&&b[2]>X-20&&b[1]<Z+CH+20&&b[3]>Z-20).map(v=>v[1]);for(const[s,e]of[['#2a1532',5],['',0]])for(const r of R){if(r.k=='r')continue;g.strokeStyle=s||(r.k=='c'?'#e0b58c':'#fff1e4');if(r.k=='s'){if(e)continue;g.strokeStyle='#a58aa6';}g.lineWidth=(r.k=='s'?2.6:max(4.4,r.w*.8))*MS+e*.8*MS;g.beginPath();r.p.forEach((p,i)=>g[i?'lineTo':'moveTo'](...q(p)));g.stroke();}c.map=cv;}
function drawMap(){const g=$('map').getContext('2d'),R=188,z=.75/MS;g.save();g.clearRect(0,0,376,376);g.beginPath();g.arc(R,R,R,0,7);g.clip();g.fillStyle='#4a2f55';g.fillRect(0,0,376,376);g.translate(R,R+50);g.rotate(camMode==2?S.h:camH);g.scale(z,z);for(const c of CK.values())if(c.map&&abs(c.cx*CH+CH/2-S.x)<CH/2+420&&abs(c.cz*CH+CH/2-S.z)<CH/2+420)g.drawImage(c.map,(c.cx*CH-S.x)*MS,(c.cz*CH-S.z)*MS);nav.draw(g,MS,z);
 g.restore();const a=camMode==2?S.h:camH;for(const l of LM){let dx=(l.x-S.x)*MS*z,dz=(l.z-S.z)*MS*z,x=dx*cos(a)-dz*sin(a),y=dx*sin(a)+dz*cos(a)+50;const d=hypot(x,y),f=min(1,170/d);if(d>170&&hypot(dx,dz)>520)continue;x*=f;y*=f;g.fillStyle=found.has(l.n)?'#ffb45e':'#ff3d81';g.strokeStyle='#1a0620';g.lineWidth=4;g.beginPath();g.arc(R+x,R+y,9,0,7);g.stroke();g.fill();}
 if(nav.dest){const l=nav.dest,dx=(l.x-S.x)*MS*z,dz=(l.z-S.z)*MS*z;let x=dx*cos(a)-dz*sin(a),y=dx*sin(a)+dz*cos(a)+50;const f=min(1,166/hypot(x,y));x*=f;y*=f;g.fillStyle='#46e6ff';g.strokeStyle='#08222e';g.lineWidth=5;g.beginPath();g.arc(R+x,R+y,13,0,7);g.stroke();g.fill();g.fillStyle='#08222e';g.beginPath();g.arc(R+x,R+y,5,0,7);g.fill();}
 g.save();g.translate(R,R+50);g.rotate(a-S.h);g.fillStyle='#fff';g.strokeStyle='#1a0620';g.lineWidth=4;g.beginPath();g.moveTo(0,-17);g.lineTo(12,13);g.lineTo(0,6);g.lineTo(-12,13);g.closePath();g.stroke();g.fill();g.restore();}
let lastStreet='';
function hud(dt){doorway(dt);limits.update(dt);speedcams.update(dt);if((stopT-=dt)<0){stopT=.4;const near=!S.ride&&!nav.auto&&hypot(S.vx,S.vz)<9?buses.nearest(S.x,S.z):[1e9];show('takeBus',near[0]<32);atStop=near[0]<32?near[1]:null;}$('speed').firstChild.textContent=round((flying()?flyV:hypot(S.vx,S.vz))*3.6);const nm=S.nr&&(S.nr.d==null||S.nr.d<6)?S.nr.r.n:S.nr?S.name_||'':'',area=D.places.reduce((b,q)=>{const d=hypot(q[1]-S.x,q[2]-S.z);return d<b[0]?[d,q[0]]:b;},[1e9,''])[1],n=nm+'|'+area;S.name_=nm;if(n!=lastStreet){lastStreet=n;$('street').innerHTML='<small></small>';$('street').prepend(nm||area);$('street').lastChild.textContent=nm?area:'';}
 if(noteT>0&&(noteT-=dt)<=0)show('card',false);
 for(const l of LM)if(!found.has(l.n)&&hypot(l.x-S.x,l.z-S.z)<l.range){found.add(l.n);note(l.n,l.t,5);chime();count();save();}}
const count=()=>$('count').textContent=`${found.size} of ${LM.length} sights found`;
const save=()=>{try{localStorage.setItem('bonn-found',JSON.stringify([...found]));}catch{}};

// ---------- sound, all synthesised
let ac,eng,skG,muted=false,master;
function audio(){if(ac)return;try{ac=new AudioContext();}catch{return;}master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=ac.createGain();g.gain.value=.12;f.connect(g).connect(master);const os=[1,.5,1.505].map((m,i)=>{const o=ac.createOscillator();o.type=i==1?'square':'sawtooth';const q=ac.createGain();q.gain.value=[.5,.35,.18][i];o.connect(q).connect(f);o.start();return[o,m];});eng={f,g,os};
 const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=()=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s;};const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1150;bp.Q.value=3;skG=ac.createGain();skG.gain.value=0;n().connect(bp).connect(skG).connect(master);const wl=ac.createBiquadFilter();wl.type='lowpass';wl.frequency.value=700;eng.wind=ac.createGain();eng.wind.gain.value=0;n().connect(wl).connect(eng.wind).connect(master);eng.nb=nb;}
function burst(freq,g,t){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),q=ac.createGain();s.buffer=eng.nb;f.type='lowpass';f.frequency.value=freq;q.gain.setValueAtTime(g,ac.currentTime);q.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t);s.connect(f).connect(q).connect(master);s.start();s.stop(ac.currentTime+t);}
const thud=v=>burst(420,v*1.3,.28),splash=()=>burst(1600,.9,1.3);
function tramBell(d){if(!ac||d>90)return;for(let i=0;i<2;i++)for(const f of[1180,1770,2950]){const o=ac.createOscillator(),q=ac.createGain(),t=ac.currentTime+i*.17;o.type='sine';o.frequency.value=f;q.gain.setValueAtTime(.12*max(.1,1-d/90)/(f/1180),t);q.gain.exponentialRampToValueAtTime(.0006,t+.5);o.connect(q).connect(master);o.start(t);o.stop(t+.55);}}
function chime(){if(!ac)return;[659,880,1319].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.11;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g).connect(master);o.start(t);o.stop(t+.8);});}
function sound(){if(!ac||!eng)return;if(S.foot){const t=ac.currentTime;for(const g of[eng.g,skG,eng.wind])g.gain.setTargetAtTime(0,t,.15);return;}const v=abs(S.vf||0),gr=[0,11,20,31,44,80],i=gr.findIndex(q=>v<q)-1,lo=gr[max(0,i)],r=clamp((v-lo)/(gr[max(0,i)+1]-lo),0,1),rpm=.22+(i>0?.25:0)+r*(i>0?.5:.7)+(ctl.up?.05:0);S.rev=lerp(S.rev,rpm,.12);const t=ac.currentTime;for(const[o,m]of eng.os)o.frequency.setTargetAtTime(42+S.rev*150*m*1.2,t,.03);eng.f.frequency.setTargetAtTime(260+S.rev*900+(ctl.up?700:0),t,.05);eng.g.gain.setTargetAtTime(.1+(ctl.up?.1:0),t,.06);skG.gain.setTargetAtTime(min(.32,S.slip*.06),t,.05);eng.wind.gain.setTargetAtTime(min(.35,v*v*.00012),t,.1);}

// ---------- input
const KM={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||nav?.open||garage?.open)return;if(!playing){if(e.code=='Enter'&&nav&&!$('ask').disabled&&document.activeElement!=$('go')){e.preventDefault();nav.show();}return;}if(e.key=='Shift')runK=1;if(KM[e.code]){key_[KM[e.code]]=1;e.preventDefault();}else if(!e.repeat){if(e.code=='KeyB'){if(S.ride)buses.wantOff();else if(!$('takeBus').classList.contains('off'))$('takeBus').click();}if(e.code=='KeyF')useDoor();if(e.code=='KeyC')$('bCam').click();if(e.code=='KeyV'&&!S.ride&&!S.foot)garage.show();if(e.code=='KeyR')rescue();if(e.code=='KeyP'&&nav.active&&!S.foot)$('auto').click();if((nav.auto||S.ride)&&/^Digit[124]$/.test(e.code))setFast(+e.code[5]);if(e.code=='KeyG'){e.preventDefault();$('bGo').click();}if(e.code=='KeyN')$('bNight').click();if(e.code=='KeyM')$('bSound').click();}});
addEventListener('keyup',e=>{if(e.key=='Shift')runK=0;if(KM[e.code])key_[KM[e.code]]=0;});addEventListener('blur',()=>{runK=0;for(const k in key_)key_[k]=0;});
document.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k,set=v=>{key_[k]=v;b.classList.toggle('on',!!v);};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}set(1);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>set(0));b.addEventListener('contextmenu',e=>e.preventDefault());});
let drag=null;$('view').addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};});addEventListener('pointermove',e=>{if(drag&&e.pointerId==drag.id&&playing){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(S.foot&&!S.ride){camH-=dx*.0062;footP=clamp(footP+dy*.0045,-.35,1.1);footT=1.8;}else{orbit-=dx*.007;orbitT=1.6;}drag.x=e.clientX;drag.y=e.clientY;}});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag?.id==e.pointerId)drag=null;});
$('bCam').onclick=e=>{camMode=(camMode+1)%3;camSnap=true;buses.hide(camMode==2);e.currentTarget.blur();};$('bReset').onclick=e=>{rescue();e.currentTarget.blur();};$('bNight').onclick=e=>{setTime(!night);e.currentTarget.blur();};
$('bSound').onclick=e=>{muted=!muted;if(master)master.gain.value=muted?0:.5;e.currentTarget.textContent=muted?'Muted':'Sound';e.currentTarget.blur();};
function start(){playing=true;audio();ac?.resume();camSnap=true;camH=S.h;show('title',false);for(const i of['count','map','street','speed','bar','padL','padR'])show(i,true);$('go').blur();if(!touch)note('Kennedybrücke','Arrow keys or WASD to drive, Space to drift',6);}
$('go').onclick=start;$('ask').onclick=()=>nav.show();$('bCar').onclick=$('pickCar').onclick=e=>{e.currentTarget.blur();garage.show();};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():playing&&ac.resume();});

{const el=$('stick'),kn=el.firstElementChild;let id=null;const mv=e=>{const r=el.getBoundingClientRect(),R=r.width*.36;let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const d=hypot(x,y),k=d>R?R/d:1;x*=k;y*=k;stick.x=x/R;stick.y=-y/R;kn.style.transform=`translate(${x}px,${y}px)`;},end=()=>{id=null;stick.x=stick.y=0;kn.style.transform='';};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id);}catch{}mv(e);});el.addEventListener('pointermove',e=>{if(e.pointerId==id)mv(e);});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,end);el.addEventListener('contextmenu',e=>e.preventDefault());
 $('run').onclick=e=>{runB=!runB;e.currentTarget.classList.toggle('on',runB);e.currentTarget.setAttribute('aria-pressed',runB);e.currentTarget.blur();};$('door').onclick=e=>{e.currentTarget.blur();useDoor();};}

// ---------- the bus: choose a line at a stop, ride, get off
let stopT=0,atStop=null;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
function busUI(){
 const openStop=t=>{const L=$('deps');L.textContent='';$('depN').textContent=t.n;const D=buses.departures(t);if(!D.length)L.append(el('p','','No bus leaves from here within the map.'));for(const d of D){const b=el('button'),i=el('div');b.type='button';b.append(el('b','ln',d.l.n));i.append(document.createTextNode(d.l.to),el('span','','via '+[...new Set(d.via)].slice(0,3).join(', ')));b.append(i);b.onclick=()=>{closeStop();if(!playing)start();nav.stop();nav.setAuto(false);buses.board(d);};L.append(b);}$('board').classList.remove('off');paused=true;for(const k in key_)key_[k]=0;},closeStop=()=>{$('board').classList.add('off');paused=false;};
 $('takeBus').onclick=e=>{e.currentTarget.blur();if(atStop)openStop(atStop);};$('byBus').onclick=()=>{nav.close();openStop(buses.nearest(S.x,S.z)[1]);};$('boardX').onclick=closeStop;$('board').addEventListener('pointerdown',e=>{if(e.target==$('board'))closeStop();});$('getOff').onclick=e=>{e.currentTarget.blur();buses.wantOff();};
 const panel=r=>{const b=r.bus,s=b.at||r.l.s[b.si],w=r.phase=='wait';$('rideL').textContent=r.l.n;$('rideT').textContent=r.l.to;$('rideS').textContent=w?'Waiting at '+r.s[1]:b.at?b.at[1]:s?'Next: '+s[1]:'Last stop';$('getOff').textContent=w?'Cancel':r.off?'Stopping':'Get off';$('getOff').classList.toggle('on',r.off);};
 buses.on({on(r){camSnap=true;show('ride',true);show('fast',true);show('takeBus',false);document.body.classList.add('riding','navon');buses.hide(camMode==2);panel(r);},change:panel,off(x,z,y,h,n){show('ride',false);show('fast',false);setFast(1);document.body.classList.remove('riding','navon');Object.assign(S,{x,z,y,h,vx:0,vz:0,vy:0,vf:0,yaw:0,sunk:0});safe={x,z,y,h,d:1};camSnap=true;stopT=3;if(S.foot)camH=h;if(n)note(n,S.foot?'':'Your car is waiting here');}});}

// ---------- frame
let comp,bloom,dpr=min(devicePixelRatio,touch?1.25:1.6);
const sv3=new V3();function filmFrame(){const u=film.uniforms;sv3.copy(SUN).multiplyScalar(500).add(cam.position).project(cam);const f=new V3();cam.getWorldDirection(f);const vis=clamp((f.dot(SUN)-.1)*2,0,1);u.uSun.value.set(sv3.x*.5+.5,sv3.y*.5+.5,night?0:vis);u.uExp.value=renderer.toneMappingExposure;u.uT.value=T%7;u.uAsp.value=cam.aspect;u.uSpeed.value=playing?clamp((hypot(S.vx,S.vz)-22)/38,0,1):0;}
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();comp.setPixelRatio(dpr);comp.setSize(w,h);}
let hills,streamN=false,last=0,T=0,tileT=0,mapT=0,ft=16,ftN=0,acc=0;
function cull(){for(const t of tiles)t.m.visible=hypot(t.x-cam.position.x,t.z-cam.position.z)<t.r+TILE*.7;}
let fast=1;// "Max" lets go of the driving physics: the car glides along its route as fast as the city ahead can be loaded
let flyV=0;const lead={x:0,z:0},flying=()=>fast==99&&playing&&!S.ride&&nav?.auto&&!!nav.active,fo=new V3(),fl=new V3();
function fly(dt){
 if(key_.up||key_.down||key_.left||key_.right||key_.hand){nav.setAuto(false,'Self-driving is off');return;}
 const L=nav.active.L,left=L-nav.prog;let ready=0;for(let u=0;u<=2000;u+=125){if(u>left){ready=2000;break;}const p=nav.ahead(u),k=ckOf(p.x,p.z);if(known.has(k)&&!CK.get(k)?.done)break;ready=u;}
 {const p=nav.ahead(min(left,600));lead.x=p.x;lead.z=p.z;}
 const t=min(clamp(L/9,140,touch?800:1100),12+ready*.6,Math.sqrt(420*max(0,left-60))+15);flyV+=clamp(t-flyV,-700*dt,260*dt);
 const p=nav.ahead(flyV*dt),v=min(flyV,55);S.x=p.x;S.z=p.z;S.y=p.y+.02;S.h+=wrap(atan2(-p.dx,-p.dz)-S.h)*(1-exp(-13*dt));S.vx=-sin(S.h)*v;S.vz=-cos(S.h)*v;S.vf=v;S.vy=S.yaw=S.steer=S.roll=S.pitch=S.slip=0;S.spin=(S.spin||0)+v*dt*3;
 groundY(S.x,S.z,S.y+.2);S.deck=deckHit;S.nr=deckHit?{r:deckHit.r}:nearRoad(S.x,S.z);safe={x:S.x,z:S.z,y:S.y,h:S.h,d:1};
 if(left<65)setFast(1);
}
function setFast(x){if(fast==99&&x!=99&&flyV){const v=min(flyV,13);S.h=nav?.active?atan2(-nav.ahead(1).dx,-nav.ahead(1).dz):S.h;S.vx=-sin(S.h)*v;S.vz=-cos(S.h)*v;}if(x==99){flyV=hypot(S.vx,S.vz);fo.copy(cam.position).sub(S);fl.set(-sin(S.h)*12,1.2,-cos(S.h)*12);}else flyV=0;fast=x;document.querySelectorAll('#fast button').forEach(b=>{const on=+b.dataset.x==x;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}
document.querySelectorAll('#fast button').forEach(b=>b.onclick=()=>{b.blur();setFast(fast==+b.dataset.x?1:+b.dataset.x);});
// one slice of game time; fast self-driving runs several per picture, so the car drives exactly as it does at normal speed
function sim(dt,i){if(playing&&!S.ride&&!i&&S.foot)walk(dt);else if(playing&&!S.ride&&!i){if(nav.auto){if(key_.up||key_.down||key_.left||key_.right||key_.hand)nav.setAuto(false,'Self-driving is off');else ctl=nav.pilot(dt);}if(!nav.auto)ctl=key_;acc+=dt;let n=0;while(acc>1/120&&n++<12){step(1/120);acc-=1/120;}}
 signals.update(dt);PK.length=0;if(S.foot)PK.push(S.own);PK.push(...left);OB.length=0;OB.push(...TR,...PK);trams.update(dt);buses.update(dt);big.length=0;big.push(...trams.pts,...buses.pts);cars.length=0;cars.push(...OB,...big);traffic(dt);if(playing&&!S.ride)nav.update(dt);else if(S.ride){groundY(S.x,S.z,S.y+.5);S.deck=deckHit;S.nr=deckHit?{r:deckHit.r}:nearRoad(S.x,S.z);}}
function update(dt){T+=dt;const real=dt;const wait=playing&&!here();if(wait!=holding){holding=wait;show('hold',wait);}if(!paused&&!wait){let n=0;if(flying()){fly(real);sim(real,1);n=1;}else do{sim(real);n++;}while(n<min(fast,4));people.update(min(.1,real*n));dt=real*n;buses.draw();}const K=S.foot?S.own:S;car.visible=!S.ride||S.foot;figure(real);
 car.position.set(K.x,K.y,K.z);const n=groundY(K.x-sin(K.h)*1.3,K.z-cos(K.h)*1.3,K.y+.3),m=groundY(K.x+sin(K.h)*1.3,K.z+cos(K.h)*1.3,K.y+.3),sl=abs(n-m)<1?atan2(n-m,2.6):0;car.rotation.set(S.foot?K.tilt??=sl:sl-(S.sunk?min(.5,S.sunk*.4):0),K.h,0,'YXZ');carBody.rotation.set(S.pitch,0,S.roll);for(const w of wheels){w.g.rotation.y=w.front?S.steer*.42:0;w.w.rotation.x=-(S.spin||0);}
 if(playing&&!S.ride&&!S.foot&&!flying()){skids();}camera(dt,T);particles(dt);sky.position.copy(cam.position);skyU.uT.value=T;waterN.offset.set(T*.012,T*.021);
 const sx=round(S.x/4)*4,sz=round(S.z/4)*4;sun.target.position.set(sx-sin(camH)*45*playing,round(S.y/4)*4,sz-cos(camH)*45*playing);sun.position.copy(sun.target.position).add(new V3(SUN.x,.34,SUN.z).normalize().multiplyScalar(330));
 if((tileT-=real)<0){tileT=flying()?.15:.5;cull();stream();}if(flying()){const t=performance.now(),B=touch?7:9;do{if(jobs.length)jobs.shift()();else if(TE.left)TE.work();else if(hq.length){const k=hq.pop()[1];if(!HT[k])houseTile(k);}else break;}while(performance.now()-t<B);}else if(jobs.length)jobs.shift()();else if(hq.length&&((streamN=!streamN)||fast>1)){const k=hq.pop()[1];if(!HT[k])houseTile(k);}else if(TE.left)TE.work();hills.position.set(cam.position.x,0,cam.position.z);if(playing){hud(real);sound();if((mapT-=real)<0){mapT=1/30;drawMap();}}}
function frame(t){requestAnimationFrame(frame);if(window.__stop)return;const raw=t-last;last=t;const dt=clamp(raw/1000,.001,.05);update(dt);filmFrame();comp.render();
 if(raw<200&&fast!=99){ft=lerp(ft,raw,.05);if(++ftN>90){ftN=0;const d=dpr;if(ft>24&&dpr>.75)dpr*=.85;else if(ft>27&&tier<3)lower();else if(ft<14&&dpr<min(devicePixelRatio,1.6)&&ftN2++<3)dpr*=1.1;if(d!=dpr)size();}}}
let ftN2=0;
// slower devices: give up the costliest things one at a time
function lower(){tier++;if(tier==1){for(const t of tiles){if(t.r>330&&t.r<950)t.r*=.6;else if(t.r<=330)t.r*=.7;}sun.shadow.mapSize.setScalar(1024);sun.shadow.map?.dispose();sun.shadow.map=null;}else if(tier==2)bloom.enabled=false;else{sun.castShadow=false;people.P.forEach((p,i)=>{if(i%2)p.off=1;});}}
async function boot(){
 const[j,tn,bs,g]=await Promise.all([fetch('city.json').then(r=>r.json()),fetch('transit.json').then(r=>r.json()),fetch('buses.json').then(r=>r.json()),fetch('models.json').then(r=>r.json()).then(p=>{const s=atob(p.join('')),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new GLTFLoader().parseAsync(b.buffer,'');}),...['400 40px Shrikhand','600 40px "Barlow Condensed"','700 40px "Barlow Condensed"'].map(f=>document.fonts.load(f).catch(()=>0))]);D=j;GH=createHeights(D.far);H=GH.H;glb=g.scene;TN=tn;signals=createSignals({T:TN,scene});makeSigns();signMat.map=signTex;LM=D.landmarks;ROADS=D.roads;WB=D.wb;EB=D.eb;
 glb.children.forEach(o=>o.position.set(0,0,0));
 for(const r of ROADS)if(r.k=='b'){const[a,b]=r.p,L=hypot(b[0]-a[0],b[1]-a[1]);BR={x:a[0],z:a[1],ux:(b[0]-a[0])/L,uz:(b[1]-a[1])/L,L,w:D.br.w,Y:D.br.y,st:D.br.st,a:D.br.a,b:D.br.b};}else for(let i=0;i<r.p.length-1;i++)addSeg(r,r.p[i],r.p[i+1]);
 const{w0,e0}=D.br;BR.e=e0+45;BR.p1=lerp(w0,e0,.25);BR.p2=lerp(w0,e0,.75);
 for(const f of[buildGround,buildBridge,buildDecks,buildLandmarks,buildCar,buildTraffic,buildPieces]){f();await new Promise(r=>setTimeout(r));}
 spawn();trams=createTrams({D,T:TN,S,scene,glb,groundY,H,TR:OB,signals,nearRoad,wallDist,sound:tramBell,touch,tow});people=createPeople({H,scene,S,nearRoad,wallDist:(x,z)=>inTube(x,z)?0:wallDist(x,z),TR,count:touch?78:150});buses=createBuses({B:bs,S,scene,H,TR:OB,trams,signals,people,nearRoad,wallDist,touch});trams.see(buses.pts);busUI();await firstPieces();stream(true,650);nav=createNav({D,LM,S,scene,groundY,H,roadY,note,chime,TR:cars,cars:TR,signals,wallDist,onPick:()=>{if(!playing)start();if(S.ride)buses.leave();if(S.foot){if(boxDist(S.own)>30)bring();getIn({own:1});}},onAuto:on=>{if(S.ride)return;show('fast',on);if(!on)setFast(1);},onPlace:(x,z,y,h)=>{Object.assign(S,{x,z,y,h,vx:0,vz:0,vy:0,yaw:0,sunk:0});camSnap=true;},onOpen:o=>{paused=o;for(const k in key_)key_[k]=0;if(ac)o?ac.suspend():ac.resume();}});limits=createLimits({nav,S,scene,H,roadY,nearRoad,wallDist,inTube});speedcams=createCams({D,nav,S,scene,H,roadY,nearRoad,wallDist,renderer,hemi,burst,flying});for(const c of CK.values())if(c.done)for(const y of[limits,speedcams])y.piece(c.cx*CH,c.cz*CH,m=>c.extra.push(m));$('bGo').onclick=e=>{e.currentTarget.blur();nav.show();};try{found=new Set(JSON.parse(localStorage.getItem('bonn-found')||'[]').filter(n=>LM.some(l=>l.n==n)));}catch{}setTime(false);count();
 const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:touch?2:4});comp=new EffectComposer(renderer,rt);comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.34,.65,1.05);comp.addPass(bloom);film=new ShaderPass(LK.filmShader);comp.addPass(film);setTime(false);size();addEventListener('resize',size);
 const hot=window.claude?.hot,put=d=>{if(d&&d.x!=null){Object.assign(S,d);camSnap=true;}};hot?.snapshot?.(()=>({x:S.x,z:S.z,y:S.y,h:S.h}));if(hot?.ready)hot.ready(put);else put(hot?.data);
 window.G_={useDoor:()=>useDoor(),getOut:()=>getOut(),getIn:q=>getIn(q),near:()=>near,boxDist:c=>boxDist(c),bring:()=>bring(),left:()=>left,PK:()=>PK,foot:o=>{if('x'in o)stick.x=o.x;if('y'in o)stick.y=o.y;if('run'in o)runK=o.run;if('h'in o)camH=o.h;},get garage(){return garage},get CAR(){return CAR},get buses(){return buses},get TE(){return TE},H:(x,z)=>H(x,z),scene,dsegs,get trams(){return trams},get signals(){return signals},lower:()=>lower(),wsegs,cells,key,get nav(){return nav},get limits(){return limits},get speedcams(){return speedcams},get D(){return D},groundY,fill:()=>stream(true),CK,GH,settle:async()=>{for(let i=0;i<200;i++){stream();if(!busy&&!jobs.length&&D.chunks.every(([a,b])=>CK.has(a+','+b)||far2(a,b)>LOADR))break;while(jobs.length)jobs.shift()();await new Promise(r=>setTimeout(r,15));}stream(true);},HT,S,key_,update,render:()=>{filmFrame();comp.render();},people,LM,ROADS,setTime,start,cam,renderer,BR,TR,snap:()=>{camSnap=true;},cull,nearRoad,set mode(v){camMode=v;}};
 $('ask').disabled=false;$('ask').textContent='Street and number, or a place';$('go').hidden=$('pickCar').hidden=false;nav.load().catch(()=>{});requestAnimationFrame(t=>{last=t;frame(t);});}
boot().catch(e=>{console.error(e);$('ask').textContent='Could not load. Reload to try again';});
