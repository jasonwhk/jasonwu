// Palms: coconut palms of the tropics, date palms of the desert and the Mediterranean, fan palms of California. Trunks with the marks of old
// leaves, fronds that bend under their own weight, a few dry ones hanging below, all swaying a little.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,min,max,hypot,sqrt}=Math;let sd=91;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R();
export const palmTime={value:0};
// h height, r radius below and above, bend of the trunk, n fronds, L their length, w half width, up angles of the youngest and the oldest, sag, dry how many hang dead
const KIND={
 coco:{h:9.2,r:[.2,.12],bend:1.5,n:21,L:3.9,w:.62,up:[1.25,-.55],sag:1.5,dry:2,bark:0,foot:.16,ball:'#7c6a24'},
 date:{h:7,r:[.3,.25],bend:.25,n:32,L:3.3,w:.42,up:[1.35,-.75],sag:1.05,dry:4,bark:1,foot:.05,ball:'#a8601c'},
 fan:{h:12.5,r:[.24,.15],bend:.5,n:26,L:1.35,w:.95,up:[1.35,-.7],sag:.35,dry:18,bark:2,foot:.14,fan:1}};
const KEY={sunbelt:'fan',arab:'date',midi:'date',south:'date',spain:'date',aegean:'date',turkey:'date',india:'coco'};
function leafPicture(fan){const W=256,H=fan?256:512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.lineCap='butt';const blade=(x0,y0,x1,y1,w,v)=>{const dx=x1-x0,dy=y1-y0,l=hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w;g.fillStyle=`rgb(${v},${v},${v*.86|0})`;g.beginPath();g.moveTo(x0+nx*.5,y0+ny*.5);g.quadraticCurveTo(x0+dx*.45+nx,y0+dy*.45+ny,x1,y1);g.quadraticCurveTo(x0+dx*.45-nx,y0+dy*.45-ny,x0-nx*.5,y0-ny*.5);g.fill();g.strokeStyle='rgba(255,255,235,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};
 if(fan){for(let i=0;i<=34;i++){const a=(i/34-.5)*PI*1.28,l=rr(150,180)*(1-.12*Math.abs(i/17-1));blade(128,H-70,128+sin(a)*l*.72,H-70-cos(a)*l,7,rr(175,250)|0);}g.fillStyle='#b9b48c';g.fillRect(124,H-72,8,72);}
 else{for(let i=0;i<46;i++)for(const s of[-1,1]){const t=i/46,y=H-8-t*(H-46),l=122*min(1,.35+t*3.2)*sqrt(max(.03,1-t*t*.86));blade(128,y,128+s*l*rr(.9,1),y-l*rr(.42,.6)-6,5.2,rr(165,250)|0);}blade(128,40,128,3,4,220);g.fillStyle='#d8d2a0';g.beginPath();g.moveTo(121,H);g.lineTo(135,H);g.lineTo(129,20);g.lineTo(127,20);g.fill();}
 // the colour runs on under the empty places, so that no dark rims show from far away
 const im=g.getImageData(0,0,W,H),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=d[i+1]=200;d[i+2]=170;d[i+3]=0;}const t=new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)),W,H);t.flipY=true;const px=new Uint8Array(W*H*4);for(let y=0;y<H;y++)px.set(d.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);t.image.data=px;t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;c.width=c.height=0;return t;}
export function createPalm(style,touch){const K=KIND[KEY[style]||'coco'],top=[K.bend,K.h,0],seg=touch?4:6;sd=91;
 const at=y=>{const t=y/K.h;return K.bend*t*t*(1.6-.6*t);};
 // trunk
 const T=[],P=[],N=[],U=[],I=[],n=touch?6:9,m=touch?6:12;for(let j=0;j<=m;j++){const y=K.h*j/m,t=j/m,r=(K.r[0]+(K.r[1]-K.r[0])*t+K.foot*Math.exp(-y*1.6))*(K.bark==1&&j==m?1.25:1);for(let i=0;i<=n;i++){const a=i/n*2*PI;P.push(at(y)+cos(a)*r,y,sin(a)*r);N.push(cos(a),0,sin(a));U.push(i/n,y);}}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1);}const trunk=new THREE.BufferGeometry();trunk.setAttribute('position',new THREE.Float32BufferAttribute(P,3));trunk.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));trunk.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));trunk.setIndex(I);
 // fronds, from the upright young ones in the middle to the old ones that hang
 const F=(az,up,L,w,sag,col)=>{const p=[],q=[],u=[],c=[],ix=[];let x=.1,y=0,a=up;const d=L/seg,roll=rr(-.35,.35);for(let j=0;j<=seg;j++){const t=j/seg,W_=K.fan?w:w,nx=-sin(a),ny=cos(a),fold=K.fan?-.18:.38*(1-.5*t);for(const s of[-1,0,1]){const o=s*W_*cos(fold),dr=-Math.abs(s)*W_*sin(fold)+s*W_*roll*t,X=x+nx*dr,Y=y+ny*dr;p.push(top[0]+cos(az)*X-sin(az)*o,top[1]+Y,sin(az)*X+cos(az)*o);
    // light as if the crown were one round thing
    const k=[cos(az)*(nx+.5*t),ny+.35,sin(az)*(nx+.5*t)],l=hypot(...k);q.push(k[0]/l-sin(az)*s*.3,k[1]/l,k[2]/l+cos(az)*s*.3);u.push(.5+s*.5,t);const v=(.5+.5*t)*(s?.92:1.05);c.push(col[0]*v,col[1]*v,col[2]*v);}
   if(j<seg){a-=sag/seg*(.5+t);x+=cos(a)*d;y+=sin(a)*d;const b=j*3;for(const s of[0,1])ix.push(b+s,b+s+1,b+s+3,b+s+1,b+s+4,b+s+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g;};
 const C=[],cnt=touch?Math.ceil(K.n*.72):K.n;for(let i=0;i<cnt;i++){const t=i/(cnt-1),up=K.up[0]+(K.up[1]-K.up[0])*Math.pow(t,.8)+rr(-.12,.12);const g=F(i*2.39996+rr(-.2,.2),up,K.L*rr(.88,1.08)*(t<.12?.75:1)*(K.fan?1:1),K.w,K.sag*rr(.8,1.2)*(.6+.6*t),t<.2?[1.15,1.12,.8]:[1,1,1]);if(K.fan){/* a stalk's length away from the trunk */const k=up,dx=cos(k)*.95,dy=sin(k)*.95,a=i*2.39996;g.translate(cos(a)*dx,dy,sin(a)*dx);}C.push(g);}
 for(let i=0;i<(touch?K.dry>>1:K.dry);i++){const a=i*2.39996+1,g=F(a,rr(-1.45,-1.2),K.L*rr(.65,.95),K.w*.7,.2,[1.5,.86,.5]);if(K.fan)g.translate(0,-rr(0,1.9),0);C.push(g);}
 const crown=mergeGeometries(C),leaf=new THREE.MeshStandardMaterial({map:leafPicture(K.fan),vertexColors:true,side:THREE.DoubleSide,roughness:.55,alphaTest:.32,envMapIntensity:.6});leaf.alphaToCoverage=true;
 leaf.onBeforeCompile=s=>{s.uniforms.uT=palmTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`vec3 transformed=position;{float e=length(position.xz-vec2(${K.bend.toFixed(2)},0.)),ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.3;transformed+=vec3(sin(uT*1.1+ph),.7*sin(uT*2.3+ph+position.x*1.7+position.z*2.1),cos(uT*.9+ph))*e*e*.012;}`);
  // both sides are lit like the outside of the crown, and some sun comes through
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.75,.8,.2)*.1*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.5));\n#include <opaque_fragment>');};
 leaf.customProgramCacheKey=()=>'palm'+K.bend;
 const bark=new THREE.MeshStandardMaterial({color:K.bark==1?0x7a6248:K.bark==2?0x8d7a66:0x94877a,roughness:1});bark.defines={USE_UV:''};
 bark.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',K.bark==1?`{vec2 q=vUv*vec2(9.,6.);q.x+=.5*floor(q.y);vec2 f=fract(q);float d=abs(f.x-.5)*1.1+f.y*.55;diffuseColor.rgb*=.55+.75*smoothstep(.75,.2,d)*(.75+.5*fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5));}`
  :`{float y=vUv.y*${K.bark==2?'9.':'6.5'}+.25*sin(vUv.x*12.6)+.2*sin(vUv.y*3.1),f=fract(y);diffuseColor.rgb*=(.8+.35*fract(sin(floor(y)*91.7)*4375.5))*(1.-.42*smoothstep(.2,.02,f))*(.9+.2*fract(sin(floor(vUv.x*26.)*12.9)*437.5));}`);};bark.customProgramCacheKey=()=>'pbark'+K.bark;
 // coconuts or bunches of dates, part of the trunk's drawing
 if(K.ball&&!touch){const B=[trunk];for(let i=0;i<7;i++){const a=i*.9,g=new THREE.SphereGeometry(K.bark==1?.16:.14,6,5);g.translate(top[0]+cos(a)*.3,top[1]-.15-.1*(i%3)-(K.bark==1?.25:0),sin(a)*.3);B.push(g);}return{trunk:mergeGeometries(B),crown,leaf,bark};}
 return{trunk,crown,leaf,bark};}
