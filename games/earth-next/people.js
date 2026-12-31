// Pedestrians: walk along the pavements near the player and jump clear of cars.
import * as THREE from 'three';
const {PI,sin,cos,min,max,abs,floor,hypot,atan2,random}=Math,rr=(a,b)=>a+(b-a)*random(),pick=a=>a[floor(random()*a.length)];
const TOP=['#cfc9be','#22242c','#2f4b6e','#8c2f33','#c08a34','#3f6b52','#6f4a6a','#b86a54','#e4e0d6','#4a4a52','#2a646c','#7d8a96','#5b4636','#1a1c22'],LEG=['#26303f','#1d1c20','#3d4a5e','#6b5b4a','#8a8478','#2f2a2a','#35465f'];
const DARK=['#120e0c','#1b1310','#241812'],FAIR=['#1b1412','#3b2416','#6a4425','#a87f45','#4a2a18'],GREY=['#8c8784','#b4b0ac','#6a6460'];
// who is in the picture book: skin, hair, how often in the world at large, in East Asia, in Africa; light clothes
const BOOK=[{s:['#e2ab8a','#d79c78','#c98a62'],h:FAIR,w:[20,4,3],light:1},{s:['#dfae88','#d3a07a','#c98f68'],h:DARK,w:[8,38,2]},{s:['#6b4330','#54331f','#7d4f36'],h:DARK,w:[9,2,42]},{s:['#dcae93','#c9987a','#b98562'],h:GREY,w:[11,7,3]},{s:['#e6b496','#d9a27f','#c08560'],h:FAIR,w:[20,4,3]},{s:['#e3b590','#d6a47e','#c8936c'],h:DARK,w:[7,38,2],light:1},{s:['#6b4330','#7d4f36','#8d5a3c'],h:DARK,w:[9,2,42]},{s:['#dcae93','#c9987a','#a87452'],h:GREY,w:[11,7,3]}];
// computers have a bigger book (tools/folk): sixteen people with real faces, hair, clothes and shoes. s and h: skin and hair as a shade over their own picture; suit: trousers like the jacket
const PALE=['#ffffff','#f4ece6','#ffe9dc','#e9d8cc'],OLIVE=['#f6e6d4','#ecd8c0','#fff2e4'],DEEP=['#ffffff','#e8dcd4','#ffeedd'],SOBER=['#1b1d24','#2a2d36','#23303f','#3a3a3e','#4a4038'];
const FOLK=[{s:PALE,h:FAIR,w:[16,3,2]},{s:OLIVE,h:DARK,w:[5,30,1],suit:1},{s:DEEP,h:DARK,w:[6,1,30],light:1},{s:PALE,h:GREY,w:[8,2,1]},{s:PALE,h:FAIR,w:[12,2,1],light:1},{s:OLIVE,h:DARK,w:[5,24,1],light:1},{s:DEEP,h:DARK,w:[7,1,30]},{s:PALE,h:GREY,w:[9,3,1]},{s:OLIVE,h:DARK,w:[8,3,8],light:1},{s:PALE,h:FAIR,w:[10,4,2]},{s:OLIVE,h:DARK,w:[6,30,1]},{s:DEEP,h:GREY,w:[4,1,22],suit:1},{s:PALE,h:FAIR,w:[13,3,1]},{s:OLIVE,h:DARK,w:[7,18,2],suit:1},{s:DEEP,h:DARK,w:[4,1,18],light:1},{s:PALE,h:FAIR,w:[5,2,1],work:1}];
let WHO=BOOK;const DENIM=['#2c3d58','#39506e','#22304a','#1e222b','#4b6485','#5a5f68'];
const wear=(q,A)=>{const k=WHO[q];return k.suit?A:pick(WHO==BOOK?LEG:k.work?DENIM:DENIM);},over=q=>pick(WHO[q].suit?SOBER:TOP);
let book=null; // the eight people, made with tools/people (see README)
// big pictures are unpacked beside the game's own work and handed to the graphics card in strips, one per frame, so that nothing stands still
let card=null;const HOW={premultiplyAlpha:'none',colorSpaceConversion:'none'},STRIP=512;
const picture=async(url,small,srgb)=>{const dress=t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=small?2:4;return t;};if(small||!card||!self.createImageBitmap)return dress(await new THREE.TextureLoader().loadAsync(url));
 const b=await createImageBitmap(await(await fetch(url)).blob(),{imageOrientation:'flipY',...HOW}),t=dress(new THREE.Texture(b)),at=new THREE.Vector3();t.flipY=false;t.needsUpdate=true;t.source.dataReady=false;card.initTexture(t);t.generateMipmaps=false;
 for(let y=0;y<b.height;y+=STRIP){const h=Math.min(STRIP,b.height-y),c=await createImageBitmap(b,0,y,b.width,h,HOW),q=new THREE.Texture(c);await new Promise(r=>setTimeout(r,16));at.y=y;if(y+h>=b.height)t.generateMipmaps=true;card.copyTextureToTexture(q,t,null,at);c.close();}
 t.source.dataReady=true;return t;};
const load=small=>book??=Promise.all([fetch(small?'people/people.bin':'people/folk.bin').then(r=>r.arrayBuffer()),...['c','n'].map(k=>picture(small?`people/people-${k}-s.jpg`:`people/folk-${k}.${k=='c'?'webp':'jpg'}`,small,k=='c'))]).then(([b,map,nor])=>{
 const n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),O=n+4;
 const geo=q=>{const g=new THREE.BufferGeometry(),A=(T,[o,l])=>new T(b,O+o,l).slice(),p=A(Uint16Array,q.p),m=p.length/4,P=new Float32Array(m*3);for(let i=0;i<m;i++){P[i*3]=p[i*4]/65535*1.2-.6;P[i*3+1]=p[i*4+1]/65535*2;P[i*3+2]=p[i*4+2]/65535*1.2-.6;}
  const w=A(Uint8Array,q.w),W=new THREE.InterleavedBuffer(w,8);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(Int8Array,q.n),4),3,0,true));g.setAttribute('aW',new THREE.InterleavedBufferAttribute(W,4,0,true));g.setAttribute('aV',new THREE.InterleavedBufferAttribute(W,4,4,true));
  if(q.u)g.setAttribute('uv',new THREE.BufferAttribute(A(Uint16Array,q.u),2,true));if(q.c)g.setAttribute('color',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(Uint8Array,q.c),4),3,0,true));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t),1));return g;};
 return{map,nor,big:!small,who:H.map(h=>({near:geo(h.a),mid:h.m&&geo(h.m),far:geo(h.b),j:h.j}))};});
const uT={value:0};
// bend a body: hips, knees, ankles, shoulders, elbows, a turn of the chest and of the head
const HEAD=`attribute vec4 aW,aV,aPh;attribute vec3 iA,iB,iC,iD;uniform float uT,uJ[12];varying float vR;
void bend(inout vec3 p,inout vec3 n,vec2 o,float a,float w){if(w<.004)return;float c=cos(a),q=sin(a);vec2 d=p.yz-o;p.yz=mix(p.yz,vec2(d.x*c-d.y*q,d.x*q+d.y*c)+o,w);n.yz=mix(n.yz,vec2(n.y*c-n.z*q,n.y*q+n.z*c),w);}
void turn(inout vec3 p,inout vec3 n,float z,float a){float c=cos(a),q=sin(a);p.z-=z;p.xz=vec2(p.x*c+p.z*q,p.z*c-p.x*q);p.z+=z;n.xz=vec2(n.x*c+n.z*q,n.z*c-n.x*q);}
void pose(inout vec3 p,inout vec3 n){float ph=aPh.x,run=aPh.y,mv=aPh.z,sd=p.x>0.?1.:-1.,s=sin(ph),amp=(.40+.38*run)*mv,seed=iA.x*31.+iC.y*57.+iB.z*17.;
 float f=ph*1.+(sd>0.?0.:3.14159),sf=sin(f),cf=cos(f),idle=(1.-mv)*sin(uT*.9+seed)*.02;
 bend(p,n,vec2(uJ[2],-uJ[8]),(.30*sf+.10*max(0.,-sf)*-2.)*mv*(1.-.4*run),aV.y);
 bend(p,n,vec2(uJ[1],-uJ[7]),-(.10+(.80+.70*run)*pow(max(0.,cf*.92-sf*.38),1.4)+.12*max(0.,sf))*mv,aV.x);
 vec3 a=p,b=p,na=n,nb=n;bend(a,na,vec2(uJ[0],-uJ[6]),sin(ph)*amp+.05*mv,1.);bend(b,nb,vec2(uJ[0],-uJ[6]),-sin(ph)*amp+.05*mv,1.);vec3 p0=p,n0=n;p+=(a-p0)*aW.z+(b-p0)*aW.w;n+=(na-n0)*aW.z+(nb-n0)*aW.w;
 bend(p,n,vec2(uJ[4],-uJ[10]),.10+idle+(.16+.10*-sf+1.15*run)*mv,aW.y);
 bend(p,n,vec2(uJ[3],-uJ[9]),-sf*amp*(.72+.2*run)-.03+run*aPh.w*1.6,aW.x);
 float up=smoothstep(uJ[0]-.05,uJ[3],p.y)*(1.-aW.z-aW.w);turn(p,n,0.,-s*(.13+.12*run)*mv*up+(1.-mv)*sin(uT*.23+seed)*.06*up);
 turn(p,n,-uJ[11],(sin(uT*.37+seed*3.)*.45*(1.-.55*mv)+s*.10*mv)*aV.z*(1.-run));
 p.z-=max(0.,p.y-uJ[0])*(run*.2+.03*mv);p.x+=(1.-mv)*sin(uT*.31+seed)*.012*p.y;
 p.y+=(abs(cos(ph))*(.026+.05*run)-.030-.02*run)*mv;}
`;
// computers: skin with blood in it where the light fades, a soft edge of light on cloth, long lights in the hair
const FINE=`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{float nv=saturate(dot(normal,geometryViewDir));if(vR<.51&&vR>.47){vec3 k=reflectedLight.directDiffuse/(diffuseColor.rgb*max(directionalLights[0].color,vec3(.001))*.3183+1e-4);k=clamp(k,0.,1.);vec3 q=vec3(pow(k.r+1e-4,.72),k.g,pow(k.b+1e-4,1.08));reflectedLight.directDiffuse*=q/(k+1e-3);reflectedLight.indirectDiffuse*=vec3(1.06,1.,.97);}
else if(vR>.85)reflectedLight.indirectDiffuse*=1.+.5*pow(1.-nv,3.);}
#endif
`;
const hook=(m,j,far,depth,big)=>{const J={value:j};m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uJ=J;s.vertexShader=HEAD+(depth||far?'':'varying vec3 vTi;\n')+s.vertexShader
  .replace('#include <beginnormal_vertex>','vec3 P0=position,N0=normal;pose(P0,N0);vec3 objectNormal=normalize(N0);')
  .replace('#include <begin_vertex>',depth?'vec3 transformed=position,N1=vec3(0.,1.,0.);pose(transformed,N1);vR=1.;':'vec3 transformed=P0;');
 if(depth)return;
 s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`float sl=aV.w*255./40.;${big?'vec3 ti=sl<.5?iD*.86:sl<1.5?iA*1.667:sl<2.5?iB*1.667:sl<3.5?iC*1.667:sl<4.5?vec3(.55+.45*fract(iB.y*77.)):vec3(1.);vR=sl<.5?.49:sl<2.5?.92:sl<3.5?.6:sl<4.5?.58:sl<5.5?.1:.8;':`vec3 ti=sl<.5?iD*.86:sl<1.5?iA:sl<2.5?iB:sl<3.5?iC:sl<4.5?(fract(iB.y*77.)<.35?vec3(.62,.6,.57):vec3(.055,.05,.05)):vec3(1.);vR=sl<.5?.52:sl<2.5?.9:sl<3.5?.5:sl<4.5?.55:.12;ti*=1.667;`}${far?'vColor=pow(color,vec3(2.2))*ti;':'vTi=ti;'}`);
 s.fragmentShader='varying float vR;'+(far?'':'varying vec3 vTi;')+'\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vR;');if(!far)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vTi;');if(big&&!far)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',FINE);};m.customProgramCacheKey=()=>'folk'+(big?'b':'')+(depth?'d':far?'f':'n');return m;};
const mats=(B,q)=>{const W=B.who[q],b=B.big,D={depthPacking:THREE.RGBADepthPacking};return W.M??={near:hook(new THREE.MeshStandardMaterial({map:B.map,normalMap:B.nor,side:THREE.DoubleSide,...b?{alphaTest:.45,alphaToCoverage:true}:{}}),W.j,false,false,b),far:hook(new THREE.MeshStandardMaterial({vertexColors:true}),W.j,true,false,b),dep:hook(new THREE.MeshDepthMaterial(D),W.j,false,true),cut:b&&hook(new THREE.MeshDepthMaterial({...D,map:B.map,alphaTest:.5}),W.j,false,true,true)};};
// one set of figures that all look alike in shape; colours and pose come per figure
function herd(B,q,far,n,mid){const W=B.who[q],g=(far?W.far:mid?W.mid:W.near).clone(),M=mats(B,q),m=new THREE.InstancedMesh(g,far?M.far:M.near,n);m.customDepthMaterial=!far&&M.cut||M.dep;m.castShadow=true;m.frustumCulled=false;m.count=0;const at=(k,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;};return{m,ph:at('aPh',4),A:at('iA',3),B:at('iB',3),C:at('iC',3),D:at('iD',3)};}
export function createPeople({H,scene,S,nearRoad,wallDist,TR,count,sound,small,where,renderer}){card=renderer;
 if(!small)WHO=FOLK;const NEAR=small?11:9,MID=30,CAP=small?5:6;let H0=null;load(small).then(B=>{H0=B.who.map((_,q)=>[herd(B,q,false,CAP),herd(B,q,true,count),...B.big?[herd(B,q,false,14,true)]:[]]);for(const h of H0)for(const k of h){k.m.visible=false;scene.add(k.m);}}).catch(e=>console.warn('people',e));
 let share=1;const P=[],c=new THREE.Color(),col=h=>{c.set(h);return[c.r,c.g,c.b];};
 // who walks here: by the part of the world, and nobody in a summer dress in the cold
 const cast=p=>{const w=where?.()||{},a=w.lon>95&&w.lon<146&&w.lat>-10&&w.lat<54?1:w.lat<16&&w.lat>-35&&w.lon>-18&&w.lon<52?2:0;let t=0;const L=WHO.map(k=>t+=k.light&&w.cold?0:k.w[a]),x=random()*t;p.q=L.findIndex(v=>v>x);const k=WHO[p.q];p.A=col(over(p.q));p.B=k.suit?p.A:col(wear(p.q));p.C=col(pick(k.h));p.D=col(pick(k.s));p.s=(p.q<4?1:1)*rr(.96,1.05);};
 for(let i=0;i<count;i++){const p={i,x:1e5,z:0,h:0,ph:random()*6,v:0,r:null,dodge:0,jx:0,jz:0,y:0,chk:random()};cast(p);P.push(p);}
 const put=(p,D,run,mv,up)=>{const h=H0?.[p.q];if(!h)return;let k=h[D<NEAR?0:D<MID&&h[2]?2:1];if(k.m.count>=k.m.instanceMatrix.count&&h[2])k=h[2];if(k.m.count>=k.m.instanceMatrix.count)k=h[1];const i=k.m.count++;k.m.setMatrixAt(i,M);k.ph.setXYZW(i,p.ph,run,mv,up);k.A.setXYZ(i,...p.A);k.B.setXYZ(i,...p.B);k.C.setXYZ(i,...p.C);k.D.setXYZ(i,...p.D);};
 const cum=r=>{if(!r.cum){r.cum=[0];for(let i=1;i<r.p.length;i++)r.cum.push(r.cum[i-1]+hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1]));}return r.cum;};
 const at=(r,t,o)=>{const C=cum(r);let i=1;while(i<C.length-1&&C[i]<t)i++;const a=r.p[i-1],b=r.p[i],l=C[i]-C[i-1]||1,q=min(1,max(0,(t-C[i-1])/l)),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;return[a[0]+(b[0]-a[0])*q-uz*o,a[1]+(b[1]-a[1])*q+ux*o,ux,uz];};
 // join the pavement of the nearest street
 function attach(p){const n=nearRoad(p.x,p.z);if(!n||(n.r.k!='a'&&n.r.k!='c'))return false;const r=n.r,C=cum(r);let t=0,bd=1e9,s=1;for(let i=1;i<r.p.length;i++){const A=r.p[i-1],B=r.p[i],l=C[i]-C[i-1]||1,q=min(1,max(0,((n.x-A[0])*(B[0]-A[0])+(n.z-A[1])*(B[1]-A[1]))/(l*l))),e=hypot(A[0]+(B[0]-A[0])*q-n.x,A[1]+(B[1]-A[1])*q-n.z);if(e<bd){bd=e;t=C[i-1]+q*l;s=-(p.x-n.x)*(B[1]-A[1])+(p.z-n.z)*(B[0]-A[0])>0?1:-1;}}Object.assign(p,{r,t,o:r.k=='c'?0:s*(r.w/2+rr(1,1.9)+(r.pk==s?1.5:0)),dir:random()<.5?-1:1,w:rr(1.05,1.5),dodge:0,idle:0,job:null});return true;}
 const idle=()=>{let b=null,bd=60;for(const p of P){if(p.off||p.job||p.dodge)continue;const d=p.x>9e4?999:hypot(p.x-S.x,p.z-S.z);if(d>bd){bd=d;b=p;}}return b;};
 function spawn(p,first){cast(p);for(let k=0;k<8;k++){const a=random()*2*PI,d=first?rr(12,150):rr(70,165),x=S.x+cos(a)*d,z=S.z+sin(a)*d,n=nearRoad(x,z);if(!n||n.d>60||(n.r.k!='a'&&n.r.k!='c')||n.r.w>15)continue;const r=n.r,C=cum(r);if(C.at(-1)<12)continue;let t=0,bd=1e9;for(let i=1;i<r.p.length;i++){const A=r.p[i-1],B=r.p[i],l=C[i]-C[i-1]||1,q=min(1,max(0,((n.x-A[0])*(B[0]-A[0])+(n.z-A[1])*(B[1]-A[1]))/(l*l))),e=hypot(A[0]+(B[0]-A[0])*q-n.x,A[1]+(B[1]-A[1])*q-n.z);if(e<bd){bd=e;t=C[i-1]+q*l;}}
   const s=random()<.5?-1:1,o=r.k=='c'?rr(-r.w*.42,r.w*.42):s*(r.w/2+rr(1,1.9)+(r.pk==s?1.5:0)),[px,pz]=at(r,t,o);const[cx,cz]=at(r,t,0),[lx,lz]=at(r,t,-r.w/2-4.5),[qx,qz]=at(r,t,r.w/2+4.5),y0=H(cx,cz);if(abs(H(px,pz)-y0)>.9||min(H(lx,lz),H(qx,qz))-y0>1.8||wallDist(px,pz)<.4||hypot(px-S.x,pz-S.z)<9)continue;Object.assign(p,{x:px,z:pz,r,t,o,dir:random()<.5?-1:1,w:rr(1.05,1.65)*(random()<.06?0:1),dodge:0,jx:0,jz:0,y:0,idle:0});p.h=null;return;}p.x=1e5;}
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),Z=new THREE.Vector3();let first=true,yell=0;
 const clear=(p,D)=>{if(S.foot&&!S.ride&&D<.62&&D>.01){const k=(.62-D)/D;p.x+=(p.x-S.x)*k;p.z+=(p.z-S.z)*k;}const K=S.foot?S.own:S.ride?null:S;if(!K)return;const dx=p.x-K.x,dz=p.z-K.z,cf=-dx*sin(K.h)-dz*cos(K.h),cl=dx*cos(K.h)-dz*sin(K.h);if(abs(cf)<2.6&&abs(cl)<1.25&&abs(K.y-H(p.x,p.z))<1.5){const s=cl>=0?1:-1,o=(1.27-abs(cl))*s;p.x+=cos(K.h)*o;p.z-=sin(K.h)*o;}};
 // the player on foot, and friends: the same figure, one of a kind
 const one=(top,see,q=0)=>{const m=new THREE.InstancedMesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial(),1),ph=[0,0,0,0];let a=null;m.castShadow=true;m.frustumCulled=false;m.visible=see;m.setMatrixAt(0,new THREE.Matrix4());load(small).then(B=>{const k=herd(B,q,false,1),W=WHO[q];m.geometry=k.m.geometry;m.material=k.m.material;m.customDepthMaterial=k.m.customDepthMaterial;a=k.ph;a.setXYZW(0,...ph);for(const[b,h]of[[k.A,top],[k.B,q?wear(q,top):small?'#26303f':'#2c3d58'],[k.C,q?pick(W.h):small?'#2a1a12':'#3b2416'],[k.D,q||!small?pick(W.s):'#d79c78']])b.setXYZ(0,...col(h));}).catch(()=>0);return{m,g:m,pose(x,y,z,w=0){ph[0]=x;ph[1]=y;ph[2]=z;ph[3]=w;if(a){a.setXYZW(0,x,y,z,w);a.needsUpdate=true;}}};},me=one('#a8324a',false);scene.add(me.m);
 function update(dt){uT.value+=dt;if(H0)for(const h of H0)for(const k of h)k.m.count=0;yell-=dt;const sv=hypot(S.vx,S.vz),fx=sv>.5?S.vx/sv:-sin(S.h),fz=sv>.5?S.vz/sv:-cos(S.h);let budget=first?999:3;
  for(const p of P){if(p.off)continue;const D=hypot(p.x-S.x,p.z-S.z);if(p.job){const J=p.job,ex=J.x-p.x,ez=J.z-p.z,e=hypot(ex,ez);let mv=0;J.t-=dt;if(D>210){p.job=null;p.x=1e5;}else if(J.hide){if(J.t<0){J.hide=false;if(!attach(p))p.job=null,p.x=1e5;}}else if(J.t<0&&e>.12){const v=min(e,1.6*dt);p.x+=ex/e*v;p.z+=ez/e*v;p.h=atan2(-ex,-ez);p.ph+=dt*6;mv=1;}else if(J.t<0){if(J.go){p.job=null;p.x=1e5;}else p.h=J.face;}clear(p,D);if(p.x<9e4&&!p.job?.hide){Q.setFromAxisAngle(U,p.h);M.compose(V.set(p.x,H(p.x,p.z)+.04,p.z),Q,Z.setScalar(p.s));put(p,D,0,mv,0);}continue;}
   if(D>185){if(p.i/count>=share)p.x=1e5;else if(budget-->0)spawn(p,first);if(p.x>9e4)continue;}
   // a car coming this way? jump to the nearer side
   if(!S.ride&&!S.foot&&!p.dodge&&abs(S.y-H(p.x,p.z))<1.5&&D<6+sv*1.1&&sv>2){const dx=p.x-S.x,dz=p.z-S.z,f=dx*fx+dz*fz,l=-dx*fz+dz*fx;if(f>-2.6&&abs(l)<2.1){const s=l>=0?1:-1;p.jx=-fz*s;p.jz=fx*s;p.dodge=1.25;if(yell<=0&&D<16){yell=1.2;sound?.();}}}
   let run=0,mv=p.w>0?1:0;
   if(p.dodge){p.dodge=max(0,p.dodge-dt);const v=p.dodge>.75?5.6:1.4;let nx=p.x+p.jx*v*dt,nz=p.z+p.jz*v*dt;if(wallDist(nx,nz)>.35){p.x=nx;p.z=nz;}p.y=p.dodge>.8?max(0,sin((1.25-p.dodge)/.45*PI))*.35:0;p.h=atan2(-p.jx,-p.jz);run=p.dodge>.5?1:.3;mv=1;p.ph+=dt*13;p.scare=1;}
   else{if((p.chk-=dt)<0){p.chk=.6+random()*.5;if(wallDist(p.x,p.z)<.38)p.dir*=-1;}
    p.t+=p.dir*p.w*dt;const L=cum(p.r).at(-1);if(p.t<1||p.t>L-1){p.t=min(L-1,max(1,p.t));p.dir*=-1;if(p.r.k!='c'){const s=p.o>0?-1:1;p.o=s*(p.r.w/2+rr(1,1.9)+(p.r.pk==s?1.5:0));}}
    const[tx,tz,ux,uz]=at(p.r,p.t,p.o),e=hypot(tx-p.x,tz-p.z),k=min(1,dt*(e>1.5?1.2/e*1.6:3));const ox=p.x,oz=p.z;p.x+=(tx-p.x)*k;p.z+=(tz-p.z)*k;const vx=p.x-ox,vz=p.z-oz,v=hypot(vx,vz)/max(dt,1e-3);const want=v>.25?atan2(-vx,-vz):atan2(-ux*p.dir,-uz*p.dir);if(p.h==null)p.h=want;p.h+=atan2(sin(want-p.h),cos(want-p.h))*min(1,dt*5);p.ph+=dt*max(p.w,v)*3.9;run=max(0,min(1,(v-2)/2));p.y=0;}
   // never inside the car: push clear
   clear(p,D);
   Q.setFromAxisAngle(U,p.h);M.compose(V.set(p.x,H(p.x,p.z)+p.y+.04,p.z),Q,Z.setScalar(p.s));put(p,D,run,mv,p.dodge>.6?1:0);}
  first=false;if(H0)for(const h of H0)for(const k of h){k.m.visible=k.m.count>0;if(k.m.visible)for(const a of[k.m.instanceMatrix,k.ph,k.A,k.B,k.C,k.D]){a.clearUpdateRanges();a.addUpdateRange(0,k.m.count*a.itemSize);a.needsUpdate=true;}}}
 return{update,P,me,figure:c=>one(c,true),guest(i){const w=where?.()||{},L=WHO.map((_,q)=>q).slice(1).filter(q=>!(WHO[q].light&&w.cold));const q=L[i*2%L.length];return one(WHO[q].suit?SOBER[i%5]:TOP[(i*5+3)%TOP.length],false,q);},set share(v){share=v;},get share(){return share;},wait(x,z,face,stop){const p=idle();if(!p)return null;Object.assign(p,{x,z,h:face,y:0,job:{x,z,face,stop,t:0}});return p;},go(p,x,z,t){p.job={x,z,t,go:true};},alight(x,z,t){const p=idle();if(p)Object.assign(p,{x,z,h:0,y:0,job:{x,z,t,hide:true}});},reset(){first=true;for(const p of P)p.x=1e5;}};}
