// Simpler shapes of the cars for the distance (steps 1 and 2) and for their shadows (step 3): lists of corners of the full shape,
// put at the end of cars.bin. Run after carpack.py: npm i meshoptimizer && node steps.mjs ../../cars/cars.bin
import fs from 'node:fs';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;
const f=process.argv[2],b=fs.readFileSync(f),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),l=new DataView(ab).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,l))),O=4+l;
if(Object.values(H).some(q=>q.s))throw Error('this file has its steps already');
const A=(C,[o,k])=>new C(ab.slice(O+o,O+o+k*C.BYTES_PER_ELEMENT)),add=[];let end=ab.byteLength-O;end+=-end&3;
const WANT={wheel:[240,96,44]},BODY=[1200,600,300];
for(const k in H){let before;const q=H[k],P=A(Float32Array,q.p),N=A(Int8Array,q.n),U=A(Uint16Array,q.u),I=new Uint32Array(A(Uint16Array,q.t)),n=P.length/3,at=new Float32Array(n*5);for(let i=0;i<n;i++)at.set([N[i*4]/127,N[i*4+1]/127,N[i*4+2]/127,U[i*2]/65535,U[i*2+1]/65535],i*5);
 q.s=(WANT[k]||BODY).map((t,j)=>{let r=j<2?S.simplifyWithAttributes(I,P,3,at,5,[.3,.3,.3,1,1],null,t*3,1,[]):S.simplify(I,P,3,t*3,.05,[]);if(j==2&&(r[0].length>t*3.6||r[0].length<t*1.5))r=S.simplifySloppy(I,P,3,null,t*3,1);if(r[0].length<t*1.5)r=[before,0];before=r[0];const L=new Uint16Array(r[0]),o=end;end+=L.byteLength;end+=-end&3;add.push([o,L]);console.log(k,'step',j+1,L.length/3,'of',I.length/3,'error',r[1].toFixed(4));return[o,L.length];});}
let h=JSON.stringify(H);while((4+Buffer.byteLength(h))%4)h+=' ';const hb=Buffer.from(h),out=Buffer.alloc(4+hb.length+end);out.writeUInt32LE(hb.length,0);hb.copy(out,4);b.copy(out,4+hb.length,O);for(const[o,L]of add)Buffer.from(L.buffer).copy(out,4+hb.length+o);fs.writeFileSync(f,out);
