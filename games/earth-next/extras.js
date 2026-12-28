// What some cars wear on top of their body: roof signs, beacons, wings, a rack, an ice cream. Made here from simple shapes and
// set on the roof wherever that is, so the same part fits every car. Also the stripes that cars.js paints on (LIVERY).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,max,min,abs}=Math;
const std=(color,roughness=.5,metalness=0,o={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:1.2,...o});
let M=null;const mats=()=>M??={black:std(0x15171b,.55),steel:std(0xb9bec4,.28,.9),lamp:std(0xfff4dc,.2,0,{emissive:0xffe9c0,emissiveIntensity:.9}),wood:std(0x9a6a3c,.8),olive:std(0x5c6040,.7),sand:std(0xb59b6c,.85),waffle:std(0xd99a4a,.8),pink:std(0xff8fb0,.45),mint:std(0xa8e6c4,.45),cream:std(0xfff1d6,.45),cherry:std(0xc01530,.2),
 awning:std(0xffffff,.8,0,{map:pic(128,32,g=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff6ee':'#e2305f';g.fillRect(i*16,0,16,32);}}),side:THREE.DoubleSide}),
 taxi:std(0xffffff,.4,0,{map:sign('TAXI','#ffd21f','#17130c'),emissiveMap:sign('TAXI','#ffd21f','#17130c'),emissive:0xffffff,emissiveIntensity:.3}),
 // two lamps that take turns: one pair for those on duty, one for the player's own car, which can be switched off
 duty:[beacon(),beacon()],own:[beacon(),beacon()]};
function pic(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const sign=(s,bg,fg)=>pic(256,80,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='700 70px "Barlow Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(s,w/2,h/2+5);});
let halo=null;const beacon=()=>({m:std(0x0a1c60,.15,0,{emissive:0x1040ff,emissiveIntensity:0}),s:new THREE.SpriteMaterial({map:halo??=pic(64,64,g=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'#fff');k.addColorStop(.25,'#ffffff70');k.addColorStop(1,'#fff0');g.fillStyle=k;g.fillRect(0,0,64,64);}),color:0x2050ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})});
// one step of the flashing. on: the player's beacon is lit too; red: one side is red, as in America
export function flash(t,on,red){if(!M)return;const k=t*2.1%1;for(const[set,lit]of[[M.duty,true],[M.own,on]])for(const i of[0,1]){const u=(k+i*.5)%1,v=lit&&u<.42&&u%.14<.09?1:0,b=set[i],c=red&&i?0xff1020:0x1445ff;b.m.emissive.setHex(c);b.m.color.setHex(red&&i?0x5a0a10:0x0a1c60);b.m.emissiveIntensity=v*7;b.s.color.setHex(c);b.s.opacity=v*.85;}}
const box=(w,h,d,x=0,y=0,z=0,rx=0)=>new THREE.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),tube=(r,l,x,y,z,ax='x')=>{const g=new THREE.CylinderGeometry(r,r,l,10);if(ax=='x')g.rotateZ(PI/2);if(ax=='z')g.rotateX(PI/2);return g.translate(x,y,z);};
// where the body is highest around one point, and how far it reaches
function shape(o){const V=[];o.updateMatrixWorld(true);const inv=o.matrixWorld.clone().invert(),m=new THREE.Matrix4(),v=new THREE.Vector3();o.traverse(q=>{const p=q.isMesh&&q.geometry.attributes.position;if(!p)return;m.multiplyMatrices(inv,q.matrixWorld);const step=max(1,p.count/6000|0);for(let i=0;i<p.count;i+=step){v.fromBufferAttribute(p,i).applyMatrix4(m);V.push(v.x,v.y,v.z);}});
 let a=1e9,b=-1e9,t=0;for(let i=0;i<V.length;i+=3){a=min(a,V[i+2]);b=max(b,V[i+2]);t=max(t,V[i+1]);}let lo=1e9,hi=-1e9;for(let i=0;i<V.length;i+=3)if(V[i+1]>t-.06){lo=min(lo,V[i+2]);hi=max(hi,V[i+2]);}
 return{front:a,back:b,top:t,mid:(lo+hi)/2,roof(x,z){for(const r of[.3,.6,1.2]){const y=this.at(x,z,r);if(y>t*.8)return y;}return t;},at(x,z,r=.3){let y=-1;for(let i=0;i<V.length;i+=3)if(abs(V[i]-x)<r&&abs(V[i+2]-z)<r)y=max(y,V[i+1]);return y<0?t:y;}};}
// kind: what to wear; o: the dressed body; paint: the paint of this car; own: the player's own beacon
export function wear(kind,o,paint,own){const A=mats(),B=shape(o),g=new THREE.Group(),L=new Map(),put=(m,...q)=>{for(const k of q)(L.get(m)??L.set(m,[]).get(m)).push(k.index?k.toNonIndexed():k);},z=B.mid;let y=B.roof(0,z);
 const wing=(w,up,c,m=paint,ends=.16)=>{const Z=B.back-c*.55-.04,b=B.at(0,Z,.35),Y=b+up;put(m,box(w,.028,c,0,Y,Z,-.12));put(A.black,box(w*.96,.012,.05,0,Y+.045+c*.05,Z+c*.45));for(const s of[-1,1]){put(A.black,box(.02,ends,c*1.15,s*w/2,Y,Z));put(A.black,box(.025,up+.06,c*.45,s*w*.3,Y-up/2-.03,Z));}},
  lamps=(n,w,Y,Z,r)=>{for(let i=0;i<n;i++){const x=n>1?-w/2+w*i/(n-1):0;put(A.black,tube(r*1.12,.09,x,Y,Z,'z'));put(A.lamp,tube(r,.02,x,Y,Z-.05,'z'));}};
 if(kind=='taxi'){const b=box(.66,.17,.2);{const p=b.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setZ(i,p.getZ(i)*.45);b.computeVertexNormals();}put(A.taxi,b.translate(0,y+.115,z));put(A.black,box(.7,.04,.24,0,y+.012,z));}
 else if(kind=='bar'){put(A.black,box(1.16,.05,.27,0,y+.035,z),box(.2,.1,.23,0,y+.09,z));const S=own?A.own:A.duty;for(const i of[0,1]){const x=(i?1:-1)*.34;put(S[i].m,box(.46,.105,.24,x,y+.105,z));const s=new THREE.Sprite(S[i].s);s.position.set(x,y+.13,z);s.scale.setScalar(1.5);g.add(s);}put(A.lamp,box(.12,.05,.01,0,y+.1,z-.118));}
 else if(kind=='rally'){wing(1.32,.24,.3);const Z=B.front+.17;lamps(4,.96,B.at(0,Z+.12,.2)+.13,Z+.1,.095);put(A.black,box(1.12,.03,.05,0,B.at(0,Z+.12,.2)+.03,Z+.14));put(paint,box(.42,.09,.4,0,y+.035,z-.3,.1));put(A.black,box(.34,.05,.02,0,y+.045,z-.505));for(const s of[-1,1])put(A.cherry,box(.2,.24,.012,s*.8,.24,B.back-.62));}
 else if(kind=='ice'){const q=[],Y=y+.02;put(A.steel,tube(.34,.05,0,Y+.03,z,'y'));put(A.waffle,new THREE.ConeGeometry(.33,.95,18,4).rotateX(PI).translate(0,Y+.5,z));for(const[m,x,h,d]of[[A.pink,-.17,1.08,.02],[A.mint,.18,1.08,-.02],[A.cream,0,1.36,0]])put(m,new THREE.SphereGeometry(.26,18,12).translate(x,Y+h,z+d));put(A.cherry,new THREE.SphereGeometry(.075,12,8).translate(0,Y+1.66,z));
  const a=new THREE.PlaneGeometry(1.7,.55).rotateX(-PI/2+.42).rotateY(PI/2).translate(1.2,1.72,.35);put(A.awning,a);put(A.black,box(.02,.55,1.4,.985,1.3,.35));put(A.steel,box(.2,.03,1.45,1.06,1,.35));}
 else if(kind=='rack'){y-=.05;for(const s of[-1,1])for(const u of[-.8,0,.8])put(A.black,box(.04,.2,.04,s*.58,y+.05,z+u));for(const s of[-1,1])put(A.black,tube(.022,1.75,s*.58,y+.11,z,'z'),tube(.022,1.75,s*.58,y+.24,z,'z'));for(let i=0;i<6;i++)put(A.black,tube(.018,1.16,0,y+.1,z-.85+i*.34));put(A.black,tube(.02,1.16,0,y+.24,z-.87),tube(.02,1.16,0,y+.24,z+.87));put(A.wood,box(.56,.3,.62,-.24,y+.28,z+.42));put(A.olive,box(.16,.36,.4,.24,y+.3,z+.5),box(.16,.36,.4,.44,y+.3,z+.5));put(A.sand,tube(.14,.95,0,y+.25,z-.12));put(A.black,new THREE.TorusGeometry(.26,.1,10,24).rotateX(PI/2).translate(.12,y+.24,z-.5).scale(1,1,1));lamps(4,.94,y+.34,z-.95,.085);}
 else if(kind=='gt'){wing(1.5,.2,.32);put(A.black,box(1.3,.03,.3,0,.2,B.front+.27));}
 else if(kind=='presto'){wing(1.72,.34,.38,A.black,.26);put(A.black,box(1.3,.03,.3,0,.16,B.front+.3));}
 for(const[m,q]of L){for(const k of q)for(const n in k.attributes)if(!/^(position|normal|uv)$/.test(n))k.deleteAttribute(n);const e=new THREE.Mesh(mergeGeometries(q),m);e.castShadow=m!=A.awning;g.add(e);}return g;}
// stripes on the paint, by the place on the body: x to the side, y up, z backwards; pt comes in as the paint and goes out as what is seen
export const LIVERY={
 taxi:'if(abs(q.x)>.55&&q.y>.66&&q.y<.80&&q.z>-1.4){vec2 k=floor(vec2(q.z,q.y)/.07);pt=mod(k.x+k.y,2.)<.5?vec3(.012):vec3(.85,.6,.02);}',
 police:'if(abs(q.x)>.55&&q.y>.56&&q.y<.86)pt=vec3(.006,.045,.32);if(abs(q.x)>.55&&q.y>.875&&q.y<.91)pt=vec3(.45,.75,.02);if(q.y>.7&&q.z<-1.&&abs(q.x)<.62)pt=vec3(.006,.045,.32);',
 rally:'float s=abs(q.x);if(q.y>.62&&s>.10&&s<.34)pt=vec3(.85);if(s>.6&&q.y+q.z*.22>.42&&q.y+q.z*.22<.66)pt=vec3(.85);if(s>.6&&q.y+q.z*.22>.36&&q.y+q.z*.22<.40)pt=vec3(.7,.03,.02);',
 ice:'if(q.y<1.02)pt=vec3(.86,.2,.34);if(abs(q.y-1.05)<.03)pt=vec3(.3,.05,.03);',
 gt:'float s=abs(q.x);if(s>.09&&s<.33&&q.y>.5)pt=vec3(.86);if(s>.6&&q.y>.3&&q.y<.4)pt=vec3(.86);',
 presto:'if(q.y<.47)pt=vec3(.01);if(abs(q.x)<.2&&q.y>.55)pt=vec3(.01);',
 rack:'if(q.y<.72)pt=vec3(.05,.042,.03);if(abs(q.y-.76)<.025&&abs(q.x)>.5)pt=vec3(.7,.13,.01);'};
