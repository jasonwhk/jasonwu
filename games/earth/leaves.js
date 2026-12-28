// Leaf by leaf (v49). A tree nearby is made of some six hundred cards, each with the picture of a spray of leaves. Cards that come close to
// the eye dissolve, and in their place stand the leaves of that picture one by one, in the same places: folded along the rib, veined,
// each with a tone of its own, trembling in the wind. The lists of leaves come from the page that took the pictures (tools/trees.html).
import * as THREE from 'three';
const {min,max,hypot,sin,cos,abs,floor}=Math,fr=x=>x-floor(x);
// which spray stands for which picture of the atlas; number = shape: 0 lime, 1 maple, 2 oak, 3 shrub, 5 needles
const FOR={0:['limeA',0],1:['limeB',0],4:['mapleA',1],5:['mapleB',1],8:['oakA',2],12:['firA',5],15:['shrub',3]};
// the cards of a shape: where each one is and how it lies, as a matrix that carries the unit square of the picture onto it; and for the
// graphics card, at every corner, the middle of its card
export function cardsOf(g){const P=g.attributes.position.array,K=g.attributes.aK.array,n=P.length/4,C=new Int16Array(n*4),L=[];
 for(let i=0;i<n;i++)C.set([P[i*4],P[i*4+1],P[i*4+2],0],i*4);
 for(let i=0;i+5<n;){const c=K[i*4+2];let same=c<16;for(let k=1;k<6;k++)same&&=K[(i+k)*4+2]==c;if(!same){i++;continue;}
  const v=k=>[P[(i+k)*4]/32767,P[(i+k)*4+1]/32767,P[(i+k)*4+2]/32767],a=v(0),m=v(1),b=v(2),d=v(3),e=v(5),s=[0,1,2],O=s.map(k=>(a[k]+b[k])/2),R=s.map(k=>b[k]-a[k]),T=s.map(k=>(d[k]+e[k])/2-O[k]),N=s.map(k=>(m[k]-O[k])/.18),M=s.map(k=>O[k]+T[k]/2);
  let ao=0;for(let k=0;k<6;k++){ao+=K[(i+k)*4+3]/1530;C.set(M.map(x=>Math.round(x*32767)),(i+k)*4);C[(i+k)*4+3]=FOR[c]?32767:0;}
  if(FOR[c])L.push({c,m:new THREE.Matrix4().set(R[0],T[0],N[0],O[0],R[1],T[1],N[1],O[1],R[2],T[2],N[2],O[2],0,0,0,1),x:M[0],y:M[1],z:M[2],ao});i+=6;}
 g.setAttribute('aC',new THREE.BufferAttribute(C,4,true));return L;}

function spray(bin,head,name,shape,touch){const get=n=>{const h=head.find(h=>h.name==n);return h?new Int16Array(bin,h.o,h.n*8):[];},P=[],N=[],L=[],I=[];
 const vert=(p,n,a)=>{P.push(p[0]-.5,p[1],p[2]+.18*(1-2*min(.5,abs(p[0]-.5))));N.push(...n);L.push(...a);return P.length/3-1;},A=get('leaf-'+name),B=get('twig-'+name);
 for(let i=0;i<A.length;i+=8){const[x,y,z,a,l,w,ti,ro]=[...A.subarray(i,i+8)].map(v=>v/32767*8),r=fr(sin(i*12.9898+shape*7.1)*43758.5),d=[cos(a),sin(a)],q=[-d[1],d[0]],tilt=ti*1.5,roll=ro*1.35,id=[];
  // the maple reaches behind the end of its stalk
  const u0=shape==1?-.62:0,u1=1,W=shape==1?.92*l:w,rows=touch?1:2,cols=touch?[-1,1]:[-1,0,1];for(let j=0;j<=rows;j++){const t=u0+(u1-u0)*j/rows,Y=t*l;for(const s of cols){const X=s*W,fold=abs(s)*W*(shape==1?.16:.42),up=tilt*Y-.22*t*t*l+fold+X*roll;
    const n=[-d[0]*(tilt-.44*t)-q[0]*(roll+s*.4),-d[1]*(tilt-.44*t)-q[1]*(roll+s*.4),1],k=hypot(...n);id.push(vert([x+d[0]*Y+q[0]*X,y+d[1]*Y+q[1]*X,z*1.6+up],n.map(v=>v/k),[t,s,r,shape]));}}
  const c=cols.length;for(let j=0;j<rows;j++)for(let k=0;k<c-1;k++){const b=id[j*c+k];I.push(b,b+1,b+c+1,b,b+c+1,b+c);}}
 for(let i=0;i<B.length;i+=8){const[x,y,z,X,Y,Z,w,v]=[...B.subarray(i,i+8)].map(q=>q/32767*8),l=hypot(X-x,Y-y)||1,q=[-(Y-y)/l,(X-x)/l],r=fr(sin(i*3.7)*4375.5);
  // twigs are two crossed ribbons; so are the shoots of a fir, whose needles are cut out by the shader
  const need=shape==5;for(const e of touch&&!need?[0]:[0,1]){const o=e?[0,0,1]:[q[0],q[1],0],f=e?[q[0],q[1],0]:[0,0,1],g=need?(e?.62:1):1,id=[];for(const[a,b,c,h,t]of[[x,y,z,w,0],[X,Y,Z,v,1]])for(const s of[-1,1])id.push(vert([a+o[0]*s*h*g,b+o[1]*s*h*g,c+o[2]*s*h*g],f,need?[t*l,s,r,5]:[t,s,r,4]));I.push(id[0],id[1],id[3],id[0],id[3],id[2]);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(N.map(v=>v*127)),3,true));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,4));g.setIndex(I);return g;}

const OUTLINE=`float lobe(float t,float b,float l){float x=abs(t-b)/.42;return x<1.?l*(pow(1.-x,.75)*(.62+.38*(1.-x))+.3*x):0.;}
float outline(vec4 l){float t=clamp(l.x,0.,1.);if(l.w<.5)return min(1.,sqrt(t*9.))*sqrt(max(0.,1.-pow(t,1.7)))-abs(l.y);
 if(l.w<1.5){float a=atan(l.y*.92,l.x),r=length(vec2(l.x,l.y*.92)),m=max(max(max(.3,lobe(a,0.,1.)),max(lobe(a,.85,.86),lobe(a,-.85,.86))),max(lobe(a,1.75,.5),lobe(a,-1.75,.5)));return m-r;}
 if(l.w<2.5)return sin(3.1416*pow(t,.8))-abs(l.y);return sin(3.1416*pow(t,.72))*(1.-t*.12)-abs(l.y);}`;
export function createLeaves({head,bin,G,touch,near,shared,paint,LOOK,LEAVES,SNOW,BARK,C}){
 const CAP=touch?90:260,REACH=touch?5:9,MAX=CAP,meshes={},all=[],set={};for(const n in G)set[n]=cardsOf(G[n]);
 const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.6,envMapIntensity:.6});m.alphaToCoverage=true;m.alphaTest=.02;
 m.onBeforeCompile=s=>{shared(s);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aL,iL;varying vec4 vL;varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;uniform vec3 uEye;uniform float uT;`)
  .replace('#include <begin_vertex>',`vL=aL;vR=iL.y;vCell=aL.w>3.5&&aL.w<4.5?16.:iL.z;vShade=vec3(mix(.3,1.,iL.x),iL.w,1.);vA=position.xy*3.;vec3 ce_=(modelMatrix*instanceMatrix*vec4(0.,.5,0.,1.)).xyz;vDist=distance(ce_,uEye);
vec3 transformed=position;if(aL.w<3.5){float a_=uT*(3.1+aL.z*2.3)+aL.z*47.+vR*9.,g_=.55+.45*sin(uT*.7+ce_.x*.21+ce_.z*.17);transformed.z+=sin(a_)*g_*aL.x*.022;transformed.xy+=cos(a_*.8)*g_*aL.x*.006;}`)
  .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
{mat3 q_=mat3(instanceMatrix);transformedNormal=normalize((viewMatrix*vec4(normalize(q_[0])*objectNormal.x+normalize(q_[1])*objectNormal.y+normalize(q_[2])*objectNormal.z,0.)).xyz);vUp=(vec4(transformedNormal,0.)*viewMatrix).y;}`);
  s.fragmentShader=paint(s.fragmentShader,'leaf').replace('#include <common>',`#include <common>
varying vec4 vL;varying vec2 vA;varying vec3 vShade;flat varying float vCell;varying float vR,vUp,vDist;${LOOK}
${BARK}${OUTLINE}`).replace('#include <map_fragment>',`bool wood=vCell>15.5;float v_=abs(vL.y),r_=vL.z,rib=1.,al=1.;vec4 lf=vec4(.62,.83,.24,1.);
if(vL.w>4.5){// a shoot of a fir: a brown stem and needles that point forward on both sides
 float u_=vL.x*165.-v_*3.2+r_*7.+(vL.y>0.?.5:0.),n_=floor(u_),h_=fract(sin(n_*12.9+r_*40.)*437.5),k=fract(u_),w=.3*(1.-.75*v_*v_);al=v_<.07?1.:smoothstep(w+.14,w,abs(k-.5-.22*(h_-.5)))*step(v_,.7+.3*h_);float far_=smoothstep(.35,1.1,fwidth(vL.x*165.));al=mix(al,step(v_,.8),far_);lf.rgb=v_<.07?vec3(.2,.13,.08):vec3(.33,.66,.31)*(.6+.45*v_+.3*h_*(1.-far_));}
else if(!wood){float o_=outline(vL),aa=max(fwidth(o_),1e-4);al=clamp(o_/aa+.6,0.,1.);
 // the rib, the veins that leave it, the darker rim; the under side is dull and pale
 float px=fwidth(vL.x),fine=1.-smoothstep(.02,.09,px),sl=vL.w>1.5&&vL.w<2.5?1.4:1.,ve=abs(fract(vL.x*7.-v_*sl)-.5);if(vL.w>.5&&vL.w<1.5){float a=atan(vL.y*.92,vL.x),b=min(min(abs(a),abs(abs(a)-.85)),abs(abs(a)-1.75)),q=length(vL.xy);v_=b*q*1.6;ve=.5;}
 rib=1.+fine*(.38*smoothstep(.07,.015,v_)+.17*smoothstep(.12,.02,ve)*(1.-v_)-.12*smoothstep(.35,.5,ve));rib*=mix(.86,1.06,smoothstep(0.,.25,o_));
 lf.rgb=vec3(.61,.83,.235)*rib*(.72+.5*r_)*vec3(1.+.24*(fract(r_*7.7)-.5),1.,1.-.2*(fract(r_*3.3)-.5));if(vL.w>1.5&&vL.w<2.5)lf.rgb*=.92;
 // a few are spotted or brown at the rim
 if(fract(r_*13.7)>.86)lf.rgb=mix(lf.rgb,vec3(.42,.27,.1),smoothstep(.16,.03,o_)*.8);if(!gl_FrontFacing)lf.rgb=mix(lf.rgb,vec3(dot(lf.rgb,vec3(.33)))*vec3(1.02,1.12,.8),.4)*1.05;}
if(al<.02)discard;vec3 tint=diffuseColor.rgb;
#ifdef USE_COLOR
tint*=vColor;
#endif
if(wood)diffuseColor.rgb=barkTone(vShade.y)*.42*(1.-.3*v_);else{${LEAVES}else if(vCell>14.5)diffuseColor.rgb*=uGrass;}
diffuseColor.a=al;${SNOW}`);};m.customProgramCacheKey=()=>'leaves';
 for(const c in FOR){const[n,shape]=FOR[c],q=new THREE.InstancedMesh(spray(bin,head,n,shape,touch),m,MAX);q.geometry.setAttribute('iL',new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4).setUsage(THREE.DynamicDrawUsage));q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3).fill(1),3).setUsage(THREE.DynamicDrawUsage);
  q.count=0;q.visible=false;q.frustumCulled=false;q.receiveShadow=true;q.matrixAutoUpdate=false;near.add(q);meshes[c]=q;all.push(q);}
 const M=new THREE.Matrix4(),sp=new THREE.Sphere();let L=[],ease=1,n=0;
 return{REACH,set,get shown(){return n;},
  // limit: closer than this every tree has its cards; k 0…1 for how much time there is to look (fast cars, slow computers)
  begin(limit,k){L.length=0;ease+=(k-ease)*.08;this.R=min(REACH*ease,limit);},
  // one tree or bush: its matrix, its cards, its colour
  take(mat,cards,eye,bare,frustum,tint,vR,kind,wind){const R=this.R;if(R<.6)return;const e=mat.elements,k=hypot(e[4],e[5],e[6])/16;for(const c of cards){if(bare&&c.c<7.5)continue;const x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14],d=hypot(x-eye.x,y-eye.y,z-eye.z);if(d>R)continue;sp.center.set(x,y,z);sp.radius=.75*k;if(!frustum.intersectsSphere(sp))continue;L.push({d,c,mat,tint,vR,kind,wind});}},
  end(uT){L.sort((a,b)=>a.d-b.d);if(L.length>CAP){this.R=min(this.R,L[CAP].d);L.length=CAP;}C.uLeaf.value.set(this.R-.01,max(.01,this.R));for(const q of all)q.count=0;n=0;
   for(const{d,c,mat,tint,vR,kind,wind}of L){if(d>=this.R)continue;const q=meshes[c.c];if(q.count>=MAX)continue;const i=q.count++;n++;M.multiplyMatrices(mat,c.m);
    if(wind){// the same sway as the tree itself (WIND in trees.js)
     const h=max(c.y*16-1.2,0),a=uT*(1.1+vR*.5)+vR*40+c.x*7+c.y*3+c.z*9,sx=(sin(a)*.000011+sin(uT*.6+vR*9)*.000028)*h*h,sz=(cos(a*.83+1)*.000011+cos(uT*.5+vR*17)*.000028)*h*h,e=mat.elements;M.elements[12]+=e[0]*sx+e[8]*sz;M.elements[14]+=e[2]*sx+e[10]*sz;}
    M.toArray(q.instanceMatrix.array,i*16);q.instanceColor.array.set(tint,i*3);q.geometry.attributes.iL.array.set([c.ao,vR,c.c,kind],i*4);}
   for(const q of all){q.visible=q.count>0;if(q.count)for(const a of[q.instanceMatrix,q.instanceColor,q.geometry.attributes.iL]){a.clearUpdateRanges();a.addUpdateRange(0,q.count*a.itemSize);a.needsUpdate=true;}}}};}
