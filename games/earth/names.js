// The names of shops, cafés and bars over their windows, as the map has them. One picture holds the names of the nearest
// ones and is filled again as the player moves on, so it takes the same memory in a village and in Tokyo.
import * as THREE from 'three';
const {min,max,hypot,floor,ceil}=Math;
// board, letters
const INK=[['#1d3b34','#f3e6c4'],['#5b1f2c','#f6e3cf'],['#f1ead9','#26313f'],['#1c2433','#f2c879'],['#20201f','#f5f2ea'],['#a53a2a','#fff3e2'],['#e9c46a','#2b2118'],['#24506b','#f4f1e6'],['#efe6da','#8c2b2b'],['#3b2b22','#f0d9b0']];
export function createNames({scene,renderer,touch,H}){
 const SW=touch?256:512,SH=touch?32:48,NC=4,NR=touch?32:40,N=NC*NR,AW=SW*NC,AH=touch?1024:2048,R=touch?95:140;
 const atlas=new THREE.FramebufferTexture(AW,AH);Object.assign(atlas,{colorSpace:THREE.SRGBColorSpace,flipY:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4,needsUpdate:true});
 const cv=document.createElement('canvas');cv.width=SW;cv.height=SH;const g=cv.getContext('2d',{willReadFrequently:true}),one=new THREE.CanvasTexture(cv);one.colorSpace=THREE.SRGBColorSpace;one.generateMipmaps=false;one.minFilter=THREE.LinearFilter;
 // a flat box: the letters on its front, the plain colour of the board on the other sides
 const geo=new THREE.BoxGeometry(1,1,1);{const u=geo.attributes.uv,n=geo.attributes.normal;for(let i=0;i<u.count;i++)if(n.getZ(i)<.5)u.setXY(i,.004,.5);}
 const uv=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);geo.setAttribute('aR',uv);
 const mat=new THREE.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.1,roughness:.7});
 mat.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aR;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vEmissiveMapUv=aR.xy+uv*aR.zw;');};
 const mesh=new THREE.InstancedMesh(geo,mat,N);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 const slot=[...Array(N)].map((_,i)=>({i,q:null,w:0})),at=new Map(),M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(),pos=new THREE.Vector2(),HGT=.5;let wait=0,todo=[];
 function paint(s,q){const[bg,ink]=INK[q[7]%INK.length],pad=SH*.42;g.fillStyle=bg;g.fillRect(0,0,SW,SH);let px=SH*.66;const font=()=>`700 ${px}px "Barlow Condensed","Hiragino Sans","PingFang SC","Noto Sans CJK JP","Noto Sans",Arial,sans-serif`;g.font=font();let t=q[6],w=g.measureText(t).width;const most=min(SW,q[5]/HGT*SH)-pad*2;
  if(w>most){px=max(SH*.42,px*most/w);g.font=font();w=g.measureText(t).width;while(w>most&&t.length>3){t=t.slice(0,-2).trimEnd();w=g.measureText(t+'…').width;}if(t!=q[6])t+='…';}
  const W=min(SW,ceil(w+pad*2));g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.fillText(t,W/2,SH*.53);g.globalAlpha=.35;g.fillRect(0,0,W,1.5);g.fillRect(0,SH-1.5,W,1.5);g.globalAlpha=1;
  one.needsUpdate=true;const c=s.i%NC,r=floor(s.i/NC);renderer.copyTextureToTexture(one,atlas,null,pos.set(c*SW,r*SH));uv.setXYZW(s.i,(c*SW+1)/AW,(r*SH+1)/AH,(W-2)/AW,(SH-2)/AH);uv.needsUpdate=true;s.w=W/SH*HGT;s.t=t;}
 function lay(){for(const s of slot){const q=s.q;if(!q||!s.w||!s.T.o){M.makeScale(0,0,0);}else{X.set(q[4],0,-q[3]).multiplyScalar(s.w);Z.set(q[3],0,q[4]).multiplyScalar(.09);M.makeBasis(X,Y.set(0,HGT,0),Z).setPosition(s.T.ox+q[0]+q[3]*.17,q[1],s.T.oz+q[2]+q[4]*.17);}mesh.setMatrixAt(s.i,M);}mesh.count=N;mesh.instanceMatrix.needsUpdate=true;}
 function update(dt,S,T,on,glow){mesh.visible=on;if(!on)return;mat.emissiveIntensity=glow;
  if((wait-=dt)<0){wait=.4;const L=[];for(const t of T.values()){if(!t.solid||!t.o?.shops)continue;const x=S.x-t.ox,z=S.z-t.oz;for(const q of t.o.shops){const d=hypot(q[0]-x,q[2]-z);if(d<R)L.push([d,q,t]);}}
   L.sort((a,b)=>a[0]-b[0]);L.length=min(L.length,N);const keep=new Set(L.map(l=>l[1]));for(const s of slot)if(s.q&&!keep.has(s.q)){at.delete(s.q);s.q=null;s.w=0;}todo=L.filter(l=>!at.has(l[1]));lay();}
  let n=0;while(todo.length&&n<3){const[,q,t]=todo.shift();if(at.has(q)||!t.o)continue;const s=slot.find(s=>!s.q);if(!s)break;s.q=q;s.T=t;at.set(q,s);paint(s,q);n++;}if(n)lay();}
 return{update,mesh,slot,reset(){for(const s of slot){s.q=s.T=null;s.w=0;}at.clear();todo=[];wait=0;lay();}};}
