// The Earth from orbit down to the street. One camera for everything: it hangs at distance d above a point on the ground and
// comes down to the car without a cut. The globe is drawn first, the city that world.js builds is laid over it below the clouds.
import * as THREE from 'three';
const {PI,sin,cos,tan,asin,atan2,atan,sinh,sqrt,hypot,min,max,abs,exp,log,floor,round}=Math,RAD=PI/180,R=6378137,CIRC=2*PI*R;
const clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>atan2(sin(a),cos(a)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},ls=(a,b,d)=>ss(log(a),log(b),log(d));
const V3=THREE.Vector3,N=32,PUFF=[2600,7600],HOLD=9500,WAIT=5300,NEARW=11000,SHOW=4800;
// axes at a point: east, up, south (the same as x, y, z in the city)
const upOf=(la,lo,o=new V3())=>o.set(cos(la)*cos(lo),sin(la),-cos(la)*sin(lo));
const latY=v=>atan(sinh(PI*(1-2*v)));

const SCATTER=`
const float RG=6378.137;
float chap(float X,float h,float c){float q=sqrt(X+h);if(c>=0.)return q/(q*c+1.)*exp(-h);float x0=sqrt(max(0.,1.-c*c))*(X+h);return 2.*sqrt(x0)*exp(min(30.,X-x0))-q/(1.-q*c)*exp(-h);}
const vec3 BR=vec3(.0058,.0135,.0331);const float BM=.0035;
// how much sunlight is left at height h (km), the sun standing at cosine c
vec3 sunT(float h,float c){return exp(-(BR*8.*chap(RG/8.,h/8.,c)+BM*1.2*chap(RG/1.2,h/1.2,c)));}`;

// Apple's graphics chips give broken numbers where others give zero; one such pixel, spread by the glow, blackens the whole picture
const CLEAN=`vec3 clean(vec3 c){uvec3 b=floatBitsToUint(c)&0x7f800000u;return any(equal(b,uvec3(0x7f800000u)))?vec3(0.):clamp(c,0.,60.);}`;

const tileVS=`attribute vec2 aB;attribute vec2 aT;varying vec2 vB,vT;varying vec3 vN,vP;varying vec3 vS;uniform vec3 uS;uniform vec3 uO;${SCATTER}
void main(){vB=aB;vT=aT;vN=normalize(position+uO);vP=(modelViewMatrix*vec4(position,1.)).xyz;float c=dot(vN,uS);vS=sunT(.3,max(c,-.12));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const tileFS=`varying vec2 vB,vT;varying vec3 vN,vP,vS;uniform sampler2D tLand,tAux,tO,tOx,tA,tAx;uniform vec3 uS,uA,uV;uniform float uFo,uFa,uLite,uZ,uLow;uniform vec3 uTint,uHaze;uniform float uCov;
${CLEAN}
vec3 lin(vec3 c){return c*c*(c*.31+.69);}
void main(){vec3 n=normalize(vN);vec3 land=texture2D(tLand,vB).rgb;land=pow(max(land,vec3(1e-6)),vec3(.9))*1.04;vec3 aux=texture2D(tAux,vB).rgb;
 vec3 c=mix(land,vec3(.05,.13,.27),aux.g);float w=aux.g,sh=1.,gl=0.;
 if(uFa>0.){vec2 q=vT*uA.z+uA.xy;vec4 a=texture2D(tA,q),x=texture2D(tAx,q);c=mix(c,mix(land,a.rgb,a.a),uFa);sh=mix(sh,x.g*2.,uFa);gl=x.r*uFa;w=mix(w,x.b,uFa);}
 if(uFo>0.){vec4 a=texture2D(tO,vT),x=texture2D(tOx,vT);c=mix(c,mix(land,a.rgb,a.a),uFo);sh=mix(sh,x.g*2.,uFo);gl=mix(gl,x.r,uFo);w=mix(w,x.b,uFo);}
 c=mix(c,vec3(.86,.89,.94),uCov*uLow*(1.-w)*.75);c=lin(c);float d=dot(n,uS);float day=smoothstep(-.02,.5,d)*.35+.72*smoothstep(-.1,.12,d);
 vec3 light=pow(max(vS,vec3(1e-6)),vec3(.6))*vec3(1.,.97,.93)*1.7*day*mix(1.,sh,.85)+vec3(.09,.13,.24)*(1.+.5*smoothstep(-.2,.2,d))*mix(1.,sh,.5);
 vec3 o=c*light;
 // the sun on the water
 vec3 v=normalize(uV-vP*0.);vec3 h=normalize(uS+v);float sp=pow(max(dot(n,h),0.),260.)*.3+pow(max(dot(n,h),0.),26.)*.045;o+=w*sp*vS*2.2*smoothstep(-.02,.15,d);
 // cities and roads light up in the evening
 float night=1.-smoothstep(-.12,.16,d);float lights=max(aux.r*aux.r*1.6*uLite,gl*gl*1.25);o+=vec3(1.,.6,.24)*lights*night*1.5*(1.-w*.7);
 o=mix(o,mix(c*uTint*mix(1.,sh,.6),uHaze,.2),uLow);gl_FragColor=vec4(clean(o),1.);}`;

const airVS=`varying vec3 vD;uniform vec3 uRx,uRy,uRz;uniform vec2 uOff;void main(){vD=uRx*(position.x+uOff.x)+uRy*(position.y+uOff.y)-uRz;gl_Position=vec4(position.xy,1.,1.);}`;
const airFS=`varying vec3 vD;uniform vec3 uC,uS,uHole;uniform float uFly,uLow,uH,uPix,uT,uHoleR,uCl,uSky;uniform sampler2D tAux;${SCATTER}
${CLEAN}
float hs(ivec3 p){uvec3 q=uvec3(p)*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;return float(n)*2.3283064e-10;}
float ns(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(hs(i),hs(i+ivec3(1,0,0)),f.x),mix(hs(i+ivec3(0,1,0)),hs(i+ivec3(1,1,0)),f.x),f.y),mix(mix(hs(i+ivec3(0,0,1)),hs(i+ivec3(1,0,1)),f.x),mix(hs(i+ivec3(0,1,1)),hs(i+ivec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 d=normalize(vD);float b=dot(uC,d),disc=b*b-uH*(2.*RG+uH);bool hit=disc>0.&&b<0.;float tg=hit?uH*(2.*RG+uH)/(-b+sqrt(disc)):1e9;
 const float TOP=90.;float ct=(uH-TOP)*(2.*RG+uH+TOP),dt_=b*b-ct;vec3 S=vec3(0.),T=vec3(1.);float mu=dot(d,uS);
 // clouds: a thin shell six kilometres up
 float ca=0.;vec3 cc=vec3(0.);{const float CH=6.;float c=(uH-CH)*(2.*RG+uH+CH),q=b*b-c;if(q>0.&&uCl>0.){float t=uH>CH?(b<0.?c/(-b+sqrt(q)):-1.):(hit?-1.:-b+sqrt(q));if(t>0.){vec3 p=uC+d*t,n=normalize(p);vec2 uv=vec2(atan(-n.z,n.x)*.15915494+.5,.5+asin(clamp(n.y,-1.,1.))*.31830989);uv.x+=uT*.00002;
   float f=textureLod(tAux,uv,0.).b,px=t*uPix,a=.5,s=0.,cell=260.;vec3 m=p+uT*.004;for(int i=0;i<7;i++){float k=clamp(cell/(px*5.)-.4,0.,1.);if(k<=0.)break;s+=a*k*(ns(m/cell)-.5);a*=.72;cell*=.37;}
   float D=smoothstep(.12,.95,f+s*1.15*(.35+.65*smoothstep(0.,.45,f)));if(uHoleR>0.)D*=smoothstep(uHoleR*.25,uHoleR,length(p-uHole));ca=D*.93*uCl*smoothstep(.0,1.,abs(uH-CH)*2.);
   float e=dot(n,uS);vec3 st=sunT(CH,max(e,-.15));cc=st*(smoothstep(-.12,.45,e)*2.1+.25*smoothstep(-.12,.05,e))*(.8+.35*s)+vec3(.05,.07,.13)*smoothstep(-.25,.2,e)+vec3(.0015,.002,.004);}}}
 if(dt_>0.&&(uH<TOP||b<0.)){float r=sqrt(dt_),t0=uH>TOP?max(0.,-b-r):0.,t1=min(tg,-b+r),L=t1-t0;const int M=12;vec3 od=vec3(0.);float pr=.0597*(1.+mu*mu),g=.76,pm=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);float prev=0.;
  for(int i=0;i<M;i++){float u=(float(i)+1.)/float(M);u=hit&&uH<TOP?u:hit?1.-(1.-u)*(1.-u):uH<TOP?u*u:u;float ds=(u-prev)*L,tm=t0+(u+prev)*.5*L;prev=u;vec3 p=uC+d*tm;float l=length(p),h=max(0.,l-RG),c=dot(p,uS)/l;float dr=exp(-h/8.)*ds,dm=exp(-h/1.2)*ds;vec3 e=BR*dr+BM*1.1*dm;vec3 tt=exp(-(od+e*.5))*sunT(h,c);S+=tt*(BR*dr*pr+BM*dm*pm);od+=e;}
  T=exp(-od);S*=hit?mix(5.5,11.5,max(smoothstep(200.,3000.,uH),uFly*(1.-exp(-tg/110.))))*(1.-uLow):11.5;T=mix(T,vec3(1.),hit?uLow:0.);}
 vec3 add=S;float al=1.-dot(T,vec3(.333));
 if(!hit){float sd=smoothstep(.99985,.99993,mu)*40.+pow(max(mu,0.),900.)*1.2+pow(max(mu,0.),60.)*.05;add+=T*sd*vec3(1.,.93,.82)*(1.-ca);
  vec3 g=d*190.;ivec3 i=ivec3(floor(g));float h=hs(i);vec3 f=fract(g)-.5;float st=step(.985,h)*smoothstep(.22,.0,length(f-(vec3(hs(i+7),hs(i+13),hs(i+29))-.5)*.5));add+=T*st*(.25+2.*pow(fract(h*917.),6.))*mix(vec3(.75,.85,1.),vec3(1.,.86,.7),fract(h*331.))*max(0.,1.-dot(S,vec3(4.)))*(1.-ca);}
 add+=T*cc*ca;al=1.-(1.-al)*(1.-ca);gl_FragColor=vec4(clean(add),clamp(al,0.,1.))*uSky;}`;

export function createSpace(X){const{touch,scene,cam,S}=X,$=id=>document.getElementById(id);
 const ps=new THREE.Scene(),pc=new THREE.PerspectiveCamera(58,1,1,1e8),K=new Map(),used=[];ps.matrixWorldAutoUpdate=true;
 let on=false,mode='free',la=.6,lo=.1,ld=log(3e7),v=0,hd=0,gh=0,th=PI/2,goal=null,end=null,url=null,live=0,frameN=0,spin=touch?.02:.02,vx=0,vy=0,tt=0,ready=false,built=false,from=null,holding=false,outs=[],after=null,texs=null,lastPick=null,left=0,maxZ=13,blendT=0,flying=false,J=null,bl=null;
 const sunv=new V3(1,0,0),sunL=new V3(),q=new V3(),q2=new V3(),fr=new THREE.Frustum(),m4=new THREE.Matrix4(),P=new V3(),tE=new V3(),up=new V3(),east=new V3(),south=new V3(),M=new THREE.Matrix4(),QM=new THREE.Quaternion(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
 const none=(a)=>{const t=new THREE.DataTexture(new Uint8Array(a),1,1);t.needsUpdate=true;return t;},nil=none([0,0,0,0]),nilA=none([0,90,0,255]);
 const U={tLand:{value:nilA},tAux:{value:nil},uS:{value:sunv},uV:{value:new V3()},uLow:{value:0},uCov:X.cov,uTint:{value:new THREE.Color()},uHaze:{value:new THREE.Color()}};
 const air={uC:{value:new V3()},uS:{value:sunv},uH:{value:1e4},uPix:{value:.001},uT:{value:0},uHole:{value:new V3()},uHoleR:{value:0},uCl:{value:1},uSky:{value:1},uFly:{value:0},tAux:U.tAux,uLow:U.uLow,uOff:{value:new THREE.Vector2()},uRx:{value:new V3()},uRy:{value:new V3()},uRz:{value:new V3()}};
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({vertexShader:airVS,fragmentShader:airFS,uniforms:air,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,premultipliedAlpha:true}));quad.frustumCulled=false;quad.renderOrder=5;ps.add(quad);
 // ---------- a few real clouds to fall through
 const puffs=[];{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){const a=r()*2*PI,e=sqrt(r())*70,x=128+cos(a)*e*1.25,y=128+sin(a)*e*.75,w=22+r()*34,k=g.createRadialGradient(x,y,0,x,y,w);k.addColorStop(0,'rgba(255,255,255,.17)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,256,256);}
  const t=new THREE.CanvasTexture(c);for(let i=0;i<(touch?16:26);i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,opacity:0,rotation:r()*6}));const a=i*2.4,h=lerp(PUFF[0],PUFF[1],r()),e=(.1+.32*r())*h;m.userData={x:cos(a)*e,z:sin(a)*e,h};m.scale.setScalar(h*(.35+r()*.45));m.renderOrder=7;m.visible=false;ps.add(m);puffs.push(m);}}
 // evening mist over the edge of what is built
 const mist=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-PI/2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false,uniforms:{uC:U.uHaze,uR:{value:.1},uO:{value:.2},uA:{value:0},uK:{value:0},tN:{value:puffs[0].material.map}},vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform vec3 uC;uniform float uR,uO,uA,uK;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  // thick around what is built and torn further out, so that the land is seen coming closer through the gaps
  void main(){float d=length(v),q=n(v*26.+3.)*.6+n(v*61.)*.4,big=n(v*11.+7.)*.55+n(v*23.+1.)*.3+n(v*53.)*.15;float r=d+(q-.5)*uR*.55,out_=smoothstep(uO*.35,uO,d+(big-.5)*uO*.5);
   float a=smoothstep(uR*.72,uR*1.12+.002,r)*(1.-smoothstep(.26,.62,d+(q-.5)*.2))*mix(.97,smoothstep(.38,.66,big)*.85,out_);
   // a closed layer of cloud to fall through, opening in rags: behind it the globe is swapped for the city
   a=mix(a,1.-smoothstep(.72,1.,d),smoothstep(0.,1.,clamp(uK*1.7-big*.7,0.,1.)));
   vec3 c=mix(uC,vec3(.78,.52,.55)*max(uC.r,.1)*1.9,.55)*(.62+.62*smoothstep(.25,.75,big*.7+q*.3));gl_FragColor=vec4(c,a*uA);}`}));mist.renderOrder=30;mist.frustumCulled=false;mist.visible=false;scene.add(mist);let mr=300;
 async function base(){if(texs)return texs;return texs=Promise.all(['earth-land.jpg','earth-aux.jpg'].map(async(f,i)=>{const b=await(await fetch(f+X.v)).blob(),o={imageOrientation:'flipY',colorSpaceConversion:'none'};if(touch&&!i)Object.assign(o,{resizeWidth:2048,resizeHeight:1024,resizeQuality:'high'});const m=await createImageBitmap(b,o),t=new THREE.Texture(m);t.flipY=false;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;t.onUpdate=()=>{m.close();t.onUpdate=null;};t.needsUpdate=true;return t;})).then(([a,b])=>{U.tLand.value=a;U.tAux.value=b;ready=true;return[a,b];}).catch(e=>{texs=null;throw e;});}
 // ---------- squares of the globe
 const node=(z,x,y)=>{const k=z+'/'+x+'/'+y;let n=K.get(k);if(!n){const u=(x+.5)/2**z,w=(y+.5)/2**z,a=latY(w),o=(u*2-1)*PI;n={k,z,x,y,c:upOf(a,o).multiplyScalar(R),w:CIRC*cos(z<3?0:a)/2**z,st:'',f:0,n:0,t:0};n.r=n.w*.74+(z<4?R*.12:6000);K.set(k,n);}n.s=frameN;return n;};
 function geom(n){const M1=N+3,g=n.m?.geometry||new THREE.BufferGeometry(),nz=2**n.z,old=n.m&&g.getAttribute('position'),Pn=old?old.array:new Float32Array(M1*M1*3),B=n.m?null:new Float32Array(M1*M1*2),T=n.m?null:new Float32Array(M1*M1*2);let s=n;while(s&&!s.H)s=s.z>2?K.get(s.z-1+'/'+(s.x>>1)+'/'+(s.y>>1)):null;n.hs=s?.z;const f=s?2**(n.z-s.z):1,hx=s?(n.x-s.x*f):0,hy=s?(n.y-s.y*f):0;
  const height=(a,b)=>{if(!s)return 0;const p=(a+hx)/f*N,r=(b+hy)/f*N,i=min(N-1,floor(p)),j=min(N-1,floor(r)),u=p-i,w=r-j,k=j*(N+1)+i,H=s.H;return lerp(lerp(H[k],H[k+1],u),lerp(H[k+N+1],H[k+N+2],u),w);},skirt=n.w*.02+(n.z>9?60:300);
  const A=[];for(let i=0;i<M1;i++){const a=clamp(i-1,0,N)/N,o=((n.x+a)/nz*2-1)*PI;A.push([a,cos(o),sin(o),(n.x+a)/nz]);}
  for(let j=0,k=0;j<M1;j++){const b=clamp(j-1,0,N)/N;let L=latY((n.y+b)/nz);const pole=j==0&&n.y==0?1:j==M1-1&&n.y==nz-1?-1:0;if(pole)L=pole*PI/2;const cl=cos(L),sl=sin(L);for(let i=0;i<M1;i++,k++){const[a,co,so,u]=A[i],edge=!pole&&(i==0||j==0||i==M1-1||j==M1-1),h=R+height(a,b)-(edge?skirt:0);Pn[k*3]=cl*co*h-n.c.x;Pn[k*3+1]=sl*h-n.c.y;Pn[k*3+2]=-cl*so*h-n.c.z;if(B){B[k*2]=u;B[k*2+1]=.5+L/PI;T[k*2]=a;T[k*2+1]=b;}}}
  if(old)old.needsUpdate=true;else g.setAttribute('position',new THREE.BufferAttribute(Pn,3));if(B){g.setAttribute('aB',new THREE.BufferAttribute(B,2));g.setAttribute('aT',new THREE.BufferAttribute(T,2));g.setIndex(index);g.boundingSphere=new THREE.Sphere(new V3(),1e9);}return g;}
 const index=(()=>{const M1=N+3,I=[];for(let j=0;j<M1-1;j++)for(let i=0;i<M1-1;i++){const k=j*M1+i;I.push(k,k+M1,k+1,k+1,k+M1,k+M1+1);}return new THREE.BufferAttribute(new Uint16Array(I),1);})();
 function mesh(n){const m=new THREE.Mesh(geom(n),new THREE.ShaderMaterial({vertexShader:tileVS,fragmentShader:tileFS,uniforms:{...U,uO:{value:n.c},tO:{value:nil},tOx:{value:nil},tA:{value:nil},tAx:{value:nil},uA:{value:new V3(0,0,1)},uFo:{value:0},uFa:{value:0},uLite:{value:1},uZ:{value:n.z}}}));m.frustumCulled=false;m.matrixAutoUpdate=true;n.m=m;ps.add(m);}
 function free(n){if(n.m){ps.remove(n.m);n.m.geometry.index=null;n.m.geometry.dispose();n.m.material.dispose();n.m=null;}n.a?.dispose();n.b?.dispose();n.a=n.b=n.H=null;K.delete(n.k);}
 function fetchTile(n){n.st='load';live++;X.work({earth:[n.z,n.x,n.y],url}).then(r=>{live--;if(K.get(n.k)!=n)return;if(!r){n.st='err';n.again=performance.now()+1500*++n.n;return;}
   const T=(d,s,mip)=>{const t=new THREE.DataTexture(d,s,s);t.magFilter=THREE.LinearFilter;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.generateMipmaps=mip;t.anisotropy=mip?4:1;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};t.needsUpdate=true;return t;};
   n.a=T(r.c,r.R,!touch);n.b=T(r.x,256,false);n.H=r.h;n.places=r.places;n.st='ok';n.f=0;if(n.m)geom(n);});}
 const bare=u=>{u.uFa.value=0;u.tA.value=u.tAx.value=nil;};
 let want=[],H_=0;const shift=new THREE.Vector2();
 function walk(n,foc,lim){q.copy(n.c).sub(P);const D=q.length();if(q2.copy(n.c).normalize().dot(P)<R-0&&n.z>2){// behind the horizon?
   const pr=P.length(),cosA=clamp(q2.dot(P)/pr,-1,1),ang=Math.acos(cosA)-n.r/R,ho=Math.acos(clamp(R/pr,-1,1))+.06;if(ang>ho)return;}else if(n.z==2){const pr=P.length(),ang=Math.acos(clamp(q2.dot(P)/pr,-1,1))-.95;if(ang>Math.acos(clamp(R/pr,-1,1)))return;}
  sph.center.copy(q);sph.radius=n.r;if(!fr.intersectsSphere(sph))return;const px=n.w/max(D-n.r*.8,H_*.9,30)*foc;
  if(n.z<maxZ&&px>lim){for(let i=0;i<4;i++)walk(node(n.z+1,n.x*2+(i&1),n.y*2+(i>>1)),foc,lim);return;}n.px=px;n.t=frameN;used.push(n);}
 const sph=new THREE.Sphere();
 function globe(dt){frameN++;used.length=0;m4.multiplyMatrices(pc.projectionMatrix,pc.matrixWorldInverse);fr.setFromProjectionMatrix(m4);const h=X.pixels(),foc=h/2/tan(pc.fov*RAD/2);for(let i=0;i<16;i++)walk(node(2,i&3,i>>2),foc,touch?flying&&!on?1500:900:760);
  for(const n of K.values())if(n.m)n.m.visible=false;want.length=0;for(const n of used){if(!n.m)mesh(n);const u=n.m.material.uniforms;n.m.visible=true;n.m.position.copy(n.c).sub(P);if(n.st=='ok'){n.f=min(1,n.f+dt*2.6);u.tO.value=n.a;u.tOx.value=n.b;u.uFo.value=n.f;}else want.push(n);u.uLite.value=ss(9,5,n.z);
   if(n.f<1){let p=n,a=null;while(p.z>2){p=K.get(p.z-1+'/'+(p.x>>1)+'/'+(p.y>>1));if(!p)break;if(p.st=='ok'){a=p;p.t=frameN;break;}if(p.z%2==0&&!p.st)want.push(p);}if(a){const f=2**(n.z-a.z);u.tA.value=a.a;u.tAx.value=a.b;u.uA.value.set((n.x-a.x*f)/f,(n.y-a.y*f)/f,1/f);u.uFa.value=1;if(n.m&&n.st!='ok'&&n.hs!=a.z)geom(n);}else bare(u);}else bare(u);}
  if(goal&&url){const u=(goal.lo/PI+1)/2,w=(1-Math.asinh(tan(goal.la))/PI)/2;for(const z of[5,7,9,11,12,13]){const s=2**z,x=u*s,y=w*s,a=x%1>.5?1:-1,b=y%1>.5?1:-1;if(CIRC*cos(goal.la)/s>exp(ld)*1.7)continue;for(const[i,j]of z<11?[[0,0],[a,0],[0,b]]:z<13?[[0,0],[a,0],[0,b],[a,b]]:[[0,0],[a,0],[0,b],[a,b],[-a,0],[0,-b]]){const n=node(z,(floor(x)+i+s)%s,clamp(floor(y)+j,0,s-1));n.t=frameN;if(n.st!='ok'){n.pre=1;want.push(n);}}}
   // on the way down only what lies around the destination is worth loading
   upOf(goal.la,goal.lo,tE).multiplyScalar(R);want=want.filter(n=>n.pre||n.z<6||tE.distanceTo(n.c)<n.w*(mode=='jump'?touch?2.2:3.4:1.6));}
  if(url&&ready){want.sort((a,b)=>(a.z-(a.pre?3:0))-(b.z-(b.pre?3:0))||((b.px||0)-(a.px||0)));const now=performance.now();for(const n of want){if(live>=(goal?8:touch?5:8))break;if(!n.st||n.st=='err'&&now>n.again)fetchTile(n);}}
  // let go of what has not been looked at the longest; the pictures are what weighs
  const low=on&&built&&exp(ld)<NEARW,cap=touch?low?0:goal?10:flying&&!on?6:20:low?24:90;let pics=0;const L=[];for(const n of K.values()){if(n.st=='load'||n.t>=frameN-1)continue;if(n.a)L.push(n);else if(n.s<frameN-60||n.m&&n.t<frameN-60)free(n);}pics=L.length;if(pics>cap){L.sort((a,b)=>a.t-b.t);for(const n of L){if(pics--<=cap)break;free(n);}}}
 // ---------- names on the globe
 const nc=$('names'),ng=nc.getContext('2d');let labels=[],nameT=0;
 // boxes of the words on the page, which names keep clear of
 let howY=0,title=[0,0],words=[];
 const rg=document.createRange(),box=(e,m)=>{let b=e.getBoundingClientRect();if(b.height&&/^(H1|P)$/.test(e.tagName)){rg.selectNodeContents(e);b=rg.getBoundingClientRect();}return b.height?[b.left-m,b.top-m,b.right+m,b.bottom+m]:null;};

 function names(){const w=innerWidth,h=innerHeight,s=min(2,devicePixelRatio);if(nc.width!=round(w*s)||nc.height!=round(h*s)){nc.width=round(w*s);nc.height=round(h*s);}ng.setTransform(s,0,0,s,0,0);ng.clearRect(0,0,w,h);labels=[];if(mode!='free')return;{const a=box($('how'),0),t=box(document.querySelector('#title h1'),0);if(a)howY=a[1];if(t)title=[t[2],t[3]];words=[...document.querySelectorAll('#title>:is(h1,p,form),#spots>*,#wilds>*,#cont,#last,#pick')].map(e=>box(e,5)).filter(Boolean);}const d=exp(ld),zz=Math.log2(CIRC*cos(la)/(2*d*tan(pc.fov*RAD/2)/h*512)),all=[],seen=new Set(),nodes=new Set();
  for(const n of used){let p=n;while(p&&p.st!='ok')p=p.z>2?K.get(p.z-1+'/'+(p.x>>1)+'/'+(p.y>>1)):null;if(p)nodes.add(p);}const ho=R/P.length()+.03;
  for(const n of nodes)for(const p of n.places){if(p.c=='country'&&(zz>6.5||p.r>zz+.4)||p.c=='city'&&(zz<3.2||p.r>zz*1.5+1)||p.c=='town'&&zz<8||p.c=='village'&&zz<11||p.c=='suburb')continue;const id=p.n+p.c;if(seen.has(id))continue;const a=latY(p.v),o=(p.u*2-1)*PI;upOf(a,o,q);if(q.dot(q2.copy(P).normalize())<ho)continue;q.multiplyScalar(R+gh).sub(P).project(pc);const x=(q.x+1)/2*w,y=(1-q.y)/2*h;if(q.z>1||x<10||x>w-10||y<20||y>h-20)continue;seen.add(id);all.push({n:p.n,c:p.c,la:a,lo:o,x,y,o:(p.c=='country'?0:p.c=='city'?100:200)+p.r});}
  all.sort((a,b)=>a.o-b.o);const B=[];ng.textAlign='center';ng.textBaseline='middle';ng.lineJoin='round';for(const p of all){const C=p.c=='country',t=C?p.n.toUpperCase():p.n;ng.font=`${C?600:700} ${C?14:16}px "Barlow Condensed",sans-serif`;const tw=ng.measureText(t).width/2+6,y=C?p.y:p.y-14,b=[p.x-tw,y-11,p.x+tw,y+11];if([...B,...words].some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))continue;B.push(b);ng.strokeStyle='#0a0418a8';ng.lineWidth=3.5;ng.strokeText(t,p.x,y);ng.fillStyle=C?'#ffd9a0d8':'#fff6ee';ng.fillText(t,p.x,y);if(!C){ng.beginPath();ng.arc(p.x,p.y,2.8,0,7);ng.stroke();ng.fill();}labels.push({...p,b});}
  if(lastPick){upOf(lastPick.la,lastPick.lo,q);if(q.dot(q2.copy(P).normalize())>ho-.02){q.multiplyScalar(R+gh).sub(P).project(pc);const x=(q.x+1)/2*w,y=(1-q.y)/2*h;ng.fillStyle='#ff3d81';ng.strokeStyle='#fff6ee';ng.lineWidth=2.4;ng.beginPath();ng.moveTo(x,y);ng.bezierCurveTo(x-5,y-13,x-15,y-19,x-15,y-30);ng.arc(x,y-30,15,PI,0);ng.bezierCurveTo(x+15,y-19,x+5,y-13,x,y);ng.fill();ng.stroke();ng.fillStyle='#fff6ee';ng.beginPath();ng.arc(x,y-30,5.4,0,7);ng.fill();}}}
 // where a finger points at
 function at(x,y){q.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(pc).normalize();const b=P.dot(q),c=P.lengthSq()-R*R,D=b*b-c;if(D<0)return null;q.multiplyScalar(-b-sqrt(D)).add(P).normalize();return{la:asin(q.y),lo:atan2(-q.z,q.x)};}
 // ---------- the camera
 // on an upright screen the whole Earth fills the room between the title and the words below it
 const room=()=>{const h=innerHeight,a=title[1]||h*.13,b=howY||h*.6;return{r:min(innerWidth*.47,(b-a)*.49),y:(a+b)/2};};
 const orbitD=()=>innerWidth<innerHeight?R/sin(Math.atan(room().r*2/innerHeight*tan(cam.fov*RAD/2)))-R:1.25e7;
 const tilt=d=>lerp(90,lerp(62,56,ls(3000,150,d)),ls(1.6e6,9000,d))*RAD;
 // up here the sun stands over the shoulder of whoever looks, so that the land in view is always in daylight, with a little evening at the rim
 const viewSun=()=>sunL.set(-.5,.78,.36).normalize().applyQuaternion(QM);
 const cur=new V3(),off=new V3(),bk=new V3(),fw=new V3(),uu=new V3(),rt=new V3(),bas=new THREE.Matrix4(),goff=new V3();
 function step(dt){tt+=dt;const d=exp(ld);
  // somebody is falling: the eye is where jump.js says, above the place that was asked for
  if(mode=='jump'){J.step(dt,built&&X.set());ld=log(max(2,J.eye.y));v=0;if(built)gh=lerp(gh,X.here().e0,1-exp(-1.5*dt));return;}
  if(mode=='free'){lo=wrap(lo+(spin+vx)*dt*(spin&&!vx?1:1));la=clamp(la+vy*dt,-1.35,1.35);const k=exp(-3.2*dt);vx*=k;vy*=k;if(from!=null){ld+=((from=='far'?log(orbitD()):from)-ld)*(1-exp(-6*dt));}v=0;hd*=exp(-2*dt);}
  else{// where to: the way over the globe, and how high one has to be for it
   if(goal){if(built){const g=X.here();if(!J){goal.la=g.la;goal.lo=g.lo;}goal.gh=g.gh;}
    const A=upOf(la,lo,q),B=upOf(goal.la,goal.lo,q2),an=Math.acos(clamp(A.dot(B),-1,1)),need=an*R*(an>.02?1.05:2.2),open_=built&&X.set()&&!J,low=J?J.top:open_?end.d:WAIT,to=max(low,need>40?min(1.6e7,need):0),wantV=clamp(log(to/d)*1.5,-goal.fast,goal.fast);
    v+=clamp(wantV-v,-3.4*dt,3.4*dt);// until the city is there the fall slows down, but it does not stop: slowly on through the clouds
    if(J?.on&&mode=='dive'&&an<.0006&&abs(log(d/J.top))<.04){goal.la=la=J.la;goal.lo=lo=J.lo;place();mode='jump';J.begin(off,qa);step(0);return;}
   if(mode=='dive'&&!open_&&d<9e4)v=max(v,-min(max(.22,log(d/HOLD)*1.15),max(0,log(d/WAIT))*1.1));
    if(an>1e-9){const st=min(an,max(an*(1-exp(-1.7*dt)),0)*1,max(d/R*1.15*dt,1e-9)),f=st/an,sn=sin(an);if(sn>1e-5)cur.copy(A).multiplyScalar(sin((1-f)*an)/sn).addScaledVector(B,sin(f*an)/sn).normalize();else cur.copy(A).lerp(B,f).normalize();la=asin(clamp(cur.y,-1,1));lo=atan2(-cur.z,cur.x);if(an<2e-7){la=goal.la;lo=goal.lo;}}
    gh=lerp(gh,goal.gh??gh,1-exp(-2.5*dt));if(built&&d<4000){la=goal.la;lo=goal.lo;gh=goal.gh;}hd+=wrap((built?end.h:goal.h||0)-hd)*(1-exp(-(d<3e4?1.8:0)*dt))+(built?0:wrap(0-hd)*(1-exp(-1.2*dt)));}
   else{v+=clamp(clamp(log(orbitD()/d)*1.3,0,2.3)-v,-3*dt,3*dt);if(d>3e4)hd+=wrap(0-hd)*(1-exp(-1.4*dt));if(d>orbitD()*.97){mode='free';from='far';spin=.012;X.state('free');}}
   ld+=v*dt;if(outs.length&&exp(ld)>NEARW*1.15){for(const f of outs)f();outs=[];}}
 }
 // the game's own camera, as distance, angle and heading from the car
 function measure(){goff.copy(cam.position).sub(X.focus(cur));const d=max(2,goff.length());return{d,t:asin(clamp(goff.y/d,-1,1)),h:atan2(goff.x,goff.z)};}
 function place(){const d=exp(ld);let t=tilt(d);const near=end?ls(end.d*26,end.d,d):0;if(end)t=lerp(t,end.t,near);th=t;const h=end?hd+wrap(end.h-hd)*near:hd;
  upOf(la,lo,up);east.set(-sin(lo),0,-cos(lo));south.crossVectors(east,up);M.makeBasis(east,up,south);QM.setFromRotationMatrix(M);
  bk.set(sin(h),0,cos(h));off.copy(bk).multiplyScalar(cos(t)*d);off.y+=sin(t)*d;fw.copy(off).multiplyScalar(-1/d);uu.copy(bk).multiplyScalar(-sin(t));uu.y+=cos(t);rt.crossVectors(fw,uu);bas.makeBasis(rt,uu,q.copy(fw).negate());qa.setFromRotationMatrix(bas);
  if(end&&near>0){qa.slerp(end.q,ss(0,1,near));}
  if(mode=='jump'){off.copy(J.eye);qa.copy(J.q);}else if(bl){const k=ss(0,1,bl.t+=.016/1.3);off.lerpVectors(bl.o,off,k);qa.slerp(bl.q,1-k);if(k>=1)bl=null;}
  P.copy(up).multiplyScalar(R+gh).add(q.copy(off).applyQuaternion(QM));pc.position.set(0,0,0);pc.quaternion.copy(QM).multiply(qa);pc.fov=cam.fov;pc.aspect=cam.aspect;H_=P.length()-R;const a=max(2,H_-gh);pc.near=max(.5,a*.08);pc.far=sqrt(2*R*max(a,10)+a*a)*1.15+3e5;pc.updateProjectionMatrix();
  // the globe makes room for the words beside it
  {const k=mode=='free'?ls(2e6,9e6,d):0,wide=innerWidth>innerHeight*1.15;shift.x=lerp(shift.x,wide?-.36*k:0,.06);shift.y=lerp(shift.y,wide?0:(room().y*2/innerHeight-1)*k,.06);if(abs(shift.x)+abs(shift.y)>1e-4){pc.projectionMatrix.elements[8]=shift.x;pc.projectionMatrix.elements[9]=shift.y;pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();air.uOff.value.copy(shift);}else air.uOff.value.set(0,0);}pc.updateMatrixWorld(true);
  // the sun moves from over the shoulder to where the game has it
  viewSun();const w=mode=='jump'||J?ls(2.4e5,2.4e4,d):goal||mode=='rise'?ls(9e6,2.5e5,d):ls(4e5,3e4,d);q.copy(X.sun()).applyQuaternion(QM);if(w>0){const c=clamp(sunL.dot(q),-1,1),o=Math.acos(c);if(o>1e-4&&o<PI-.01)sunL.multiplyScalar(sin((1-w)*o)/sin(o)).addScaledVector(q,sin(w*o)/sin(o));else if(w>.5)sunL.copy(q);}sunv.copy(sunL).normalize();
  U.uV.value.copy(P).normalize();air.uC.value.copy(P).multiplyScalar(.001);air.uH.value=max(.002,H_*.001);air.uT.value=tt;air.uPix.value=2*tan(pc.fov*RAD/2)/X.pixels();const ty=tan(pc.fov*RAD/2);m4.makeRotationFromQuaternion(pc.quaternion).extractBasis(air.uRx.value,air.uRy.value,air.uRz.value);air.uRx.value.multiplyScalar(ty*pc.aspect);air.uRy.value.multiplyScalar(ty);
  const g=goal||{la,lo};upOf(g.la,g.lo,air.uHole.value).multiplyScalar(R*.001+6);air.uCl.value+=((mode=='free'?.5:1)-air.uCl.value)*.05;air.uHoleR.value=mode=='free'?exp(ld)<6e5?exp(ld)*.0016:0:lerp(60,300,ls(3e4,3e6,d));
  // clouds one falls through
  const po=clamp(min((d-900)/1500,(9e4-d)/5e4),0,1)*(mode=='free'?0:1);upOf(g.la,g.lo,tE);const so=ss(-.1,.35,tE.dot(sunv));for(const m of puffs){m.visible=po>0;if(!m.visible)continue;const u=m.userData;q.set(u.x,u.h+gh,u.z).applyQuaternion(QM).addScaledVector(up,R).sub(P);m.position.copy(q);const D=q.length();m.material.opacity=po*.85*ss(250,1500,D);m.material.color.setRGB(lerp(.1,1.25,so),lerp(.1,.92,so),lerp(.17,.86,so));}
  $('names').style.opacity=mode=='free'?1:0;}
 // the city's camera at the same spot
 function pose(){const d=exp(ld);if(!built||d>NEARW)return false;if(mode=='jump'){cam.position.copy(off);cam.quaternion.copy(qa);return true;}X.focus(cur);cam.position.copy(cur).add(off);cam.quaternion.copy(qa);if(end){const k=ls(end.d*3,end.d*1.02,d);cam.position.lerp(end.p,k);}return true;}
 // ---------- every frame while up here; returns how much of the city's own sky is there
 function frame(dt){if(mode=='jump'){end=null;cam.fov=lerp(cam.fov,innerWidth<innerHeight?72:58,1-exp(-4*dt));cam.updateProjectionMatrix();}else if(built){end=measure();end.p=(place.p||=new V3()).copy(cam.position);end.q=(place.q||=new THREE.Quaternion()).copy(cam.quaternion);}else{end=null;cam.fov=lerp(cam.fov,innerWidth<innerHeight?72:58,1-exp(-4*dt));cam.updateProjectionMatrix();}
  step(dt);place();const d=exp(ld),sk=built?ls(2600,260,d):0;let city=pose();{const L=X.look();U.uTint.value.copy(L.tint);U.uHaze.value.copy(L.haze);U.uLow.value=goal||built?1-ls(8000,45000,d):0;const m=mist.material.uniforms,B=9000,seen=city&&d<SHOW;mist.visible=built&&d<NEARW;if(mist.visible){const e=X.reach();mr=lerp(mr,e*1.12,1-exp(-3*dt));mist.scale.set(B,1,B);m.uO.value=mr/B*3+.05;m.uR.value=mr/B*(1-ls(SHOW*.5,SHOW,d));m.uK.value=mode=='jump'?ls(2000,3900,d)*(1-ls(SHOW*1.15,8500,d)):0;m.uA.value=ls(180,900,d)*(1-ls(SHOW*1.15,NEARW,d));
    if(seen){if(mist.parent!=scene)scene.add(mist);mist.position.set(S.x,S.y+20,S.z);mist.quaternion.identity();}else{if(mist.parent!=ps)ps.add(mist);mist.position.set(0,20,0).sub(off).applyQuaternion(QM);mist.quaternion.copy(QM);}}city=seen;}air.uSky.value=1;ps.visible=sk<1;if(sk<1)globe(dt);if((nameT-=dt)<0||mode!='free'){nameT=.05;names();}
  if(mode=='rise'&&built&&d>NEARW){built=false;end=null;X.leave();}
  if(mode=='jump'){J.frame({sun:q2.copy(sunv).applyQuaternion(qb.copy(QM).invert())});if(built&&J.near){done();return{city:true,sky:1,d};}}
  if(mode=='dive'&&built&&d<end.d*1.03){done();return{city:true,sky:1,d};}
  return{city,sky:sk,d};}
 function done(){on=false;J=bl=null;mist.visible=false;mode='';goal=null;v=0;lastPick=null;setTimeout(()=>{if(!on&&!flying)drop();},1500);const f=after;after=null;X.landed();f?.();}
 function drop(){for(const n of[...K.values()])free(n);if(texs){U.tLand.value=nilA;U.tAux.value=nil;const t=texs;texs=null;ready=false;t.then(L=>L.forEach(x=>x.dispose())).catch(()=>{});}}
 async function begin(){base().catch(e=>console.warn('globe',e));url=await X.url();}
 // ---------- fingers
 const T=new Map();let moved=0,pinch=0,tap=0;const el=X.view;
 el.addEventListener('pointerdown',e=>{if(!on||mode!='free')return;T.set(e.pointerId,[e.clientX,e.clientY]);if(T.size==1){moved=0;tap=performance.now();}pinch=0;vx=vy=0;spin=0;try{el.setPointerCapture(e.pointerId);}catch{}});
 const per=()=>min(2.4/innerHeight,2*exp(ld)*tan(pc.fov*RAD/2)/innerHeight/R);let lt=0;
 el.addEventListener('pointermove',e=>{const o=T.get(e.pointerId);if(!o||!on||mode!='free')return;const dx=e.clientX-o[0],dy=e.clientY-o[1],n=T.size,k=per()/n,t=performance.now(),dt=clamp((t-lt)/1000,.004,.1);lt=t;moved+=abs(dx)+abs(dy);if(moved>8||n>1){const a=-dx*k/max(.25,cos(la)),b=dy*k;lo=wrap(lo+a);la=clamp(la+b,-1.35,1.35);if(n==1){vx=lerp(vx,a/dt,.4);vy=lerp(vy,b/dt,.4);}}o[0]=e.clientX;o[1]=e.clientY;
  if(n==2){const[a,b]=[...T.values()],g=hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/g);pinch=g;}});
 const zoom=f=>{ld=clamp(ld+log(f),log(12000),log(orbitD()*1.6));from=ld;spin=0;};
 for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>{if(!T.delete(e.pointerId))return;pinch=0;if(performance.now()-lt>70)vx=vy=0;if(n=='pointerup'&&!T.size&&moved<8&&performance.now()-tap<600&&on&&mode=='free')touchAt(e.clientX,e.clientY);});
 el.addEventListener('wheel',e=>{if(on&&mode=='free'){e.preventDefault();zoom(exp(clamp(e.deltaY,-120,120)*.0022));from=ld;}},{passive:false});
 function touchAt(x,y){const l=labels.filter(l=>l.c!='country').find(l=>x>l.b[0]-8&&x<l.b[2]+8&&y>l.b[1]-6&&y<l.b[3]+18),p=l||at(x,y);if(!p){pick(null);return;}pick({la:p.la,lo:p.lo,name:l?.n||'',d:exp(ld)});}
 function pick(p){lastPick=p;X.picked(p);}
 // ---------- the Earth below a jet: seen by the game's own camera, k = 0 near the ground to 1 high up, cl = how cloudy it is
 function under(dt,k,cl){if(on)return;if(!flying){flying=true;goal=null;T.clear();begin();}const g=X.here(),y=cam.position.y+g.e0;la=g.la;lo=g.lo;upOf(la,lo,up);east.set(-sin(lo),0,-cos(lo));south.crossVectors(east,up);M.makeBasis(east,up,south);QM.setFromRotationMatrix(M);
  P.copy(up).multiplyScalar(R+y).add(q.set(cam.position.x-S.x,0,cam.position.z-S.z).applyQuaternion(QM));pc.position.set(0,0,0);pc.quaternion.copy(QM).multiply(cam.quaternion);pc.fov=cam.fov;pc.aspect=cam.aspect;H_=P.length()-R;pc.near=max(2,(y-height_())*.15);pc.far=sqrt(2*R*max(H_,10)+H_*H_)*1.15+3e5;pc.updateProjectionMatrix();pc.updateMatrixWorld(true);
  sunv.copy(X.sun()).applyQuaternion(QM).normalize();const L=X.look();U.uTint.value.copy(L.tint);U.uHaze.value.copy(L.haze);U.uLow.value=max((1-k)*.3,.45*(1-ss(.08,.4,X.sun().y)));U.uV.value.copy(P).normalize();
  air.uC.value.copy(P).multiplyScalar(.001);air.uH.value=max(.002,H_*.001);air.uT.value=tt+=dt;air.uPix.value=2*tan(pc.fov*RAD/2)/X.pixels();const ty=tan(pc.fov*RAD/2);m4.makeRotationFromQuaternion(pc.quaternion).extractBasis(air.uRx.value,air.uRy.value,air.uRz.value);air.uRx.value.multiplyScalar(ty*pc.aspect);air.uRy.value.multiplyScalar(ty);air.uOff.value.set(0,0);
  // the shell of far clouds begins where the ones with volume end
  upOf(la,lo,air.uHole.value).multiplyScalar(R*.001+6);air.uHoleR.value=70;air.uCl.value=cl;air.uSky.value=air.uFly.value=1;for(const m of puffs)m.visible=false;mist.visible=false;ps.visible=true;globe(dt);}
 const height_=()=>H_g??0;let H_g=null;
 // the height of the land (m above the sea) at a point of the map, 0…1, as finely as it is known
 function height(u,w,e0=0){if(!flying&&!on)return null;for(let z=13;z>3;z--){const s=2**z,x=u*s,y=w*s,n=K.get(z+'/'+floor(x)+'/'+floor(y));if(!n?.H)continue;const a=(x-n.x)*N,b=(y-n.y)*N,i=min(N-1,floor(a)),j=min(N-1,floor(b)),k=j*(N+1)+i,p=a-i,r=b-j,H=n.H;return H_g=lerp(lerp(H[k],H[k+1],p),lerp(H[k+N+1],H[k+N+2],p),r),H_g-e0;}return null;}
 function low(){if(!flying)return;flying=false;air.uFly.value=0;H_g=null;if(!on)drop();}
 return{under,height,low,get flying(){return flying;},get has(){return ready&&used.length>0&&used.filter(n=>n.f>.3||n.m?.material.uniforms.uFa.value>0).length>used.length*.85;},get on(){return on;},get mode(){return mode;},get jumper(){return J;},get built(){return built;},get d(){return exp(ld);},get v(){return v;},get live(){return live;},get K(){return K;},get used(){return used;},ps,pc,frame,pick,zoom,touchAt,sunv,
  set(o){if('la'in o){la=o.la;lo=o.lo;}if(o.d){ld=log(o.d);from=ld;}spin=0;vx=vy=0;},look:()=>({la,lo,d:exp(ld),th,hd,gh}),
  // the opening: in orbit, over the visitor's part of the world
  open(){on=true;mode='free';built=false;end=goal=null;la=.62;lo=clamp(-new Date().getTimezoneOffset()/4*RAD,-PI,PI);ld=log(orbitD()*1.5);from='far';spin=.03;X.state('free');return begin();},
  // away from the street, up into orbit
  rise(){if(on)return;on=true;mode='rise';built=true;goal=null;const g=X.here();la=g.la;lo=g.lo;gh=g.gh;const e=measure();hd=e.h;ld=log(e.d*1.03);v=.2;from=null;X.state('rise');begin();},
  // to a place anywhere; the city is built on the way (world.js says so with ready())
  async dive(p,then){J=p.jump||null;bl=null;if(J){J.la=p.la;J.lo=p.lo;}if(!on){on=true;built=true;const g=X.here();la=g.la;lo=g.lo;gh=g.gh;const e=measure();hd=e.h;ld=log(e.d*1.03);v=.2;begin();}after=then||null;pick(null);T.clear();const was=built;goal={la:p.la,lo:p.lo,h:p.h||0,gh:p.gh,fast:1.9};mode='dive';from=null;X.state('dive');
   if(was){const g=goal;goal={la,lo,h:hd,fast:2.6};goal=null;mode='rise2';await new Promise(ok=>outs.push(ok));built=false;end=null;if(mode!='rise2')return;goal=g;mode='dive';}},
  // enough of the falling: down to the car the short way
  skip(){if(!on||!J)return;if(mode=='jump'){bl={o:off.clone(),q:qa.clone(),t:0};mode='dive';hd=J.yaw;v=-.3;}J=null;},
  ready(){if(on){built=true;}},
  // nothing to land on: back up
  back(){if(!on)return;J=bl=null;built=false;end=null;goal=null;mode='rise';after=null;X.state('rise');},drop};}
