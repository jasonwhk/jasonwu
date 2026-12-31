// What stands on the pavements: lamps, benches, bins, café tables, bicycles, hydrants, power boxes, signs, poles and their wires.
// The map does not say where they are; they are set out along the streets in the manner of the place.
import * as THREE from 'three';
import {snowy} from './sky.js?v=52';
const {PI,sin,cos,min,max,abs,floor,hypot,atan2,random}=Math,pick=a=>a[floor(random()*a.length)];
const MOST={lamp:130,lampold:80,bench:40,table:46,hydrant:24,boxblue:22,boxgreen:22,board:24,can:30,bin:44,pole:44,polet:18,bollard:120,rack:50,bike:70,bike2:70,sign0:16,sign1:24,sign2:24,sign3:16,sign4:20,sign5:14};
const FAR={lamp:1,lampold:1,pole:1,polet:1};
// how a place furnishes its streets: chance per nine metres of kerb
const WAY=(cc,key)=>/^(us|ca)$/.test(cc)?{us:1,hydrant:.07,can:.07,sign3:.03,sign4:.05,bench:.03,box:.02,bikes:.03,poles:.5}
 :/japan|korea|china/.test(key)?{poles:.8,bikes:.12,box:.05,sign1:.03,can:.0,bench:.02}
 :/^(nl|dk|be)$/.test(cc)?{bikes:.34,bin:.06,bench:.05,box:.03,sign1:.03,sign2:.04,sign0:.02,bollard:.1}
 :/german|france|lowland|britain|south|spain|aegean|nordic|alp|central|east|balt|port/.test(key)?{bikes:.13,bin:.07,bench:.05,box:.04,sign1:.04,sign2:.04,sign0:.03,bollard:.07}
 :{bin:.05,bench:.03,box:.03,sign1:.03,poles:.3,can:.04};
export function createProps({S,scene,nav,H,wallDist,wet,road,style,cc,small}){
 const TL=new Map(),M={},R1=small?150:300,R2=small?55:115,at={x:1e9,z:0};let ready=false,dirty=true,gone=false;
 const night={value:0};
 // ---------- models
 const pic=(k,srgb)=>new Promise((ok,no)=>new THREE.TextureLoader().load(`props/props-${k}${small?'-s':''}.jpg`,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=small?2:6;ok(t);},0,no));
 const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'#777');r.addColorStop(.7,'#1c1c1c');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
 const poolM=new THREE.MeshBasicMaterial({map:soft,color:0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),poolM,small?60:200);
 const haloM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uN:night},vertexShader:'varying vec2 q;varying float f;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);f=smoothstep(320.,120.,-p.z);p.xy+=position.xy*(1.+.006*-p.z);p.z+=.3;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 q;varying float f;uniform float uN;void main(){float r=max(0.,1.-length(q));gl_FragColor=vec4(vec3(1.,.72,.42)*(r*r*r*1.5+pow(r,9.)*4.)*uN*f,1.);}'}),halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5,1.5),haloM,small?60:200);
 for(const m of[pool,halo]){m.frustumCulled=false;m.count=0;m.renderOrder=3;scene.add(m);}
 Promise.all([fetch('props/props.bin').then(r=>{if(!r.ok)throw Error('props');return r.arrayBuffer();}),pic('c',1),pic('n')]).then(([b,map,nor])=>{
  const l=new DataView(b).getUint32(0,true),HD=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),O=l+4,A=(C,[o,k])=>new C(b,O+o,k).slice();
  for(const k in HD){const q=HD[k],g=new THREE.BufferGeometry(),N=new THREE.InterleavedBuffer(A(Int8Array,q.n),4),n=min(MOST[k]||20,small?30:999);
   g.setAttribute('position',new THREE.BufferAttribute(A(Float32Array,q.p),3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(N,3,0,true));g.setAttribute('aE',new THREE.InterleavedBufferAttribute(N,1,3,true));g.setAttribute('uv',new THREE.BufferAttribute(A(Uint16Array,q.u),2,true));g.setIndex(new THREE.BufferAttribute(A(Uint16Array,q.t),1));
   const m=new THREE.MeshStandardMaterial({map,normalMap:nor,roughness:q.r});m.onBeforeCompile=s=>{s.uniforms.uN=night;s.vertexShader='attribute float aE;varying float vE;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=aE;');s.fragmentShader='varying float vE;uniform float uN;\n'+s.fragmentShader
     .replace('#include <map_fragment>','vec3 Nn=texture2D(normalMap,vNormalMapUv).xyz;diffuseColor*=texture2D(map,vMapUv);diffuseColor.rgb*=mix(.35,1.,Nn.z);')
     .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]+;/,'vec3 mapN=vec3(Nn.xy*2.-1.,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'))
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.,.74,.44)*step(.5,vE)*(uN*6.+.03);');};m.customProgramCacheKey=()=>'props';snowy(m,'propsS',{from:'.35',to:'.8'});
   const I=M[k]=new THREE.InstancedMesh(g,m,n);I.count=0;I.frustumCulled=false;I.castShadow=!small||!!FAR[k];I.receiveShadow=!small;scene.add(I);}
  ready=dirty=true;}).catch(e=>console.warn('props',e));
 // ---------- where: one square of the map at a time
 function tile(t){const runs=nav.squares.get(t.k)?.runs||[],L=[],W=[],key=style()?.key||'',w=WAY(cc(),key),tr=new Set(),T_=t.o.trees;for(let i=0;i<T_.length;i+=4)tr.add(floor(T_[i]/2)*1e5+floor(T_[i+2]/2));
  const treed=(x,z)=>{x=floor((x-t.ox)/2);z=floor((z-t.oz)/2);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(tr.has((x+a)*1e5+z+b))return true;return false;};
  const used=new Set(),busy=(x,z)=>{x=floor(x/1.6);z=floor(z/1.6);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(used.has((x+a)*1e6+z+b))return true;return false;},take=(x,z)=>used.add(floor(x/1.6)*1e6+floor(z/1.6));
  const ok=(x,z,g=.5,lane=.3)=>{if(busy(x,z)||treed(x,z)||wet(x,z)||wallDist(x,z)<g)return false;const n=road(x,z);return!n||n.d>lane;};
  const put=(n,x,z,dx,dz,s=1)=>{take(x,z);const y=H(x,z);L.push({n,x,y:y-.02,z,h:atan2(-dx,-dz),s});return L.at(-1);};
  const jobs=[];
  for(let q=0;q<runs.length;q+=10)jobs.push(()=>{for(const r of runs.slice(q,q+10)){if(!r.u||r.k=='x'||r.p.length<2)continue;let d=random()*9+4,n=0,last=null;const old=r.k=='c',poles=!old&&w.poles&&r.w<10&&random()<w.poles,both=r.w>13;let total=0;
   for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,j0=(r.j?.[i-1]||0)/2+(r.j?.[i-1]?5:0),j1=(r.j?.[i]||0)/2+(r.j?.[i]?5:0);
    for(;d<l;d+=9){n++;if(d<j0||d>l-j1)continue;const cx=a[0]+ux*d,cz=a[1]+uz*d;
     // point on one side: s, how far out from the middle; and the direction back to the road
     const P=(s,o)=>[cx-uz*o*s,cz+ux*o*s,uz*s,-ux*s],edge=s=>old?max(1.2,r.w/2-.7):r.w/2+.5+(r.pk==s?1.75:0);
     if(old){const s=n%2?1:-1;let[x,z,dx,dz]=P(s,edge(s));if(n%3==0&&ok(x,z,.4,-9))put('lampold',x,z,ux,uz);
       else{const c=random();for(const e of[r.w/2+.4,r.w/2-.8]){[x,z,dx,dz]=P(s,e);const g=wallDist(x,z);if(g<.9||g>5)continue;
         if(c<.26){for(let k=0;k<3;k++){const X=x+ux*k*2.3,Z=z+uz*k*2.3;if(ok(X,Z,1,-9))put('table',X,Z,ux+random()*.2,uz);}break;}if(!ok(x,z,.7,-9))break;
         if(c<.36)put('bench',x,z,dx,dz);else if(c<.44)put('board',x,z,ux,uz);else if(c<.52)put(w.us?'can':'bin',x,z,dx,dz);else if(c<.66)bikes(x,z,ux,uz,dx,dz);break;}}continue;}
     if(poles){if(n%4==1){const s=1,[x,z]=P(s,edge(s));if(ok(x,z,.35)){const p=put(random()<.25?'polet':'pole',x,z,ux,uz);if(last&&hypot(last.x-x,last.z-z)<60)W.push([last,p]);last=p;}else last=null;continue;}}
     if(n%3==0&&(r.r.k>1||!w.us)){for(const s of both?[1,-1]:[n%2?1:-1]){const[x,z,dx,dz]=P(s,edge(s));if(ok(x,z,.35))put('lamp',x,z,dx,dz,r.w<8?.8:1);}continue;}
     let c=random();const s=random()<.5?1:-1,[x,z,dx,dz]=P(s,edge(s));for(const k in w){if(k=='us'||k=='poles')continue;if((c-=w[k])>0)continue;if(!ok(x,z,.45))break;
      if(k=='bikes')bikes(x,z,ux,uz,dx,dz);else if(k=='box'){const o=P(s,edge(s)+1.7);if(wallDist(o[0],o[1])>.3&&ok(o[0],o[1],.3))put(random()<.6?'boxblue':'boxgreen',o[0],o[1],o[2],o[3]);}else if(k=='bollard'){for(let e=-2;e<3;e++){const X=x+ux*e*1.7,Z=z+uz*e*1.7;if(ok(X,Z,.4))put('bollard',X,Z,dx,dz);}}
      else if(k.startsWith('sign'))put(k,x,z,...(s*side_()>0?[-ux,-uz]:[ux,uz]));else put(k,x,z,k=='bench'?-dx:dx,k=='bench'?-dz:dz);break;}}
    d-=l;}}
   function bikes(x,z,ux,uz,dx,dz){for(let k=0;k<3;k++){const X=x+ux*k*.95,Z=z+uz*k*.95,g=wallDist(X,Z);if(g<.9||wet(X,Z))continue;if(k&&treed(X,Z))continue;take(X,Z);const y=H(X,Z)-.01;L.push({n:'rack',x:X,y,z:Z,h:atan2(-ux,-uz),s:1});if(random()<.75)L.push({n:random()<.5?'bike':'bike2',x:X+ux*.17,y,z:Z+uz*.17,h:atan2(-dx,-dz)+(random()-.5)*.16+(random()<.3?PI:0),s:.96+random()*.08,tl:.06});}}});
  jobs.push(()=>{const e={L,W:null};if(W.length){const V=[];for(const[a,b]of W){const A=[a,b].map(p=>[p.x,p.y+(8.05*p.s),p.z]),l=hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;for(const[o,h]of[[-.75,0],[-.35,0],[.75,0],[-.4,-1.55],[.4,-1.55]]){let p=null;for(let i=0;i<=9;i++){const k=i/9,q=[A[0][0]+(A[1][0]-A[0][0])*k+nx*o,A[0][1]+(A[1][1]-A[0][1])*k+h-l*.05*k*(1-k)*4*.35,A[0][2]+(A[1][2]-A[0][2])*k+nz*o];if(p)V.push(...p,...q);p=q;}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V.map((v,i)=>i%3==0?v-t.ox:i%3==2?v-t.oz:v)),3));e.W=g;}
   if(gone||!t.o)return;TL.set(t.k,e);dirty=true;if(e.W){wire??=new THREE.LineBasicMaterial({color:0x15161a});const m=new THREE.LineSegments(e.W,wire);m.position.set(t.ox,0,t.oz);m.userData.solo2=1;e.m=m;scene.add(m);}});
  return jobs;}
 let wire=null,side_=()=>1;
 const drop=t=>{const e=TL.get(t.k);if(!e)return;if(e.m){scene.remove(e.m);e.W.dispose();}TL.delete(t.k);dirty=true;};
 // ---------- draw what is near
 const o=new THREE.Object3D();o.rotation.order='YXZ';
 function update(nk){night.value=max(0,min(1,nk*1.25-.15));poolM.color.setRGB(.62*night.value,.42*night.value,.22*night.value);pool.visible=halo.visible=night.value>.02;
  if(!ready||!dirty&&hypot(S.x-at.x,S.z-at.z)<14)return;dirty=false;at.x=S.x;at.z=S.z;const C={};for(const e of TL.values())for(const p of e.L){const d=hypot(p.x-S.x,p.z-S.z);if(d<(FAR[p.n]?R1:R2))(C[p.n]??=[]).push([d,p]);}
  let np=0;for(const k in M){const I=M[k],Q=C[k]||[],n=min(Q.length,I.instanceMatrix.count);if(Q.length>n)Q.sort((a,b)=>a[0]-b[0]);I.count=n;I.visible=n>0;for(let i=0;i<n;i++){const p=Q[i][1];o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.h,p.tl||0);o.scale.setScalar(p.s);o.updateMatrix();I.setMatrixAt(i,o.matrix);
    if((k=='lamp'||k=='lampold')&&np<pool.instanceMatrix.count){const a=k=='lamp'?1.55*p.s:0,X=p.x-sin(p.h)*a,Z=p.z-cos(p.h)*a,y=k=='lamp'?7.7*p.s:3.75;o.rotation.set(0,0,0);o.position.set(X,y+p.y,Z);o.scale.setScalar(1);o.updateMatrix();halo.setMatrixAt(np,o.matrix);o.position.set(X,p.y+.14,Z);o.scale.setScalar(k=='lamp'?17:11);o.updateMatrix();pool.setMatrixAt(np++,o.matrix);}}
   I.instanceMatrix.needsUpdate=true;}pool.count=halo.count=np;pool.instanceMatrix.needsUpdate=halo.instanceMatrix.needsUpdate=true;}
 // the ground under everything has moved: shift what is kept
 return{tile,drop,update,TL,set side(f){side_=f;},reset(){for(const e of TL.values())if(e.m){scene.remove(e.m);e.W.dispose();}TL.clear();dirty=true;}};}
