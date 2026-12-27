// The older bodies, seen from the driver's seat only: keep what the game still uses, round corners to a quarter of a millimetre and
// directions to a byte. npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions && node seats.mjs <in: car.json|garage.json> <out.glb> <names…>
import fs from 'node:fs';import {NodeIO,Accessor} from '@gltf-transform/core';import {KHRONOS_EXTENSIONS,KHRMeshQuantization} from '@gltf-transform/extensions';import {prune,weld,dedup} from '@gltf-transform/functions';
const [,,src,out,...keep]=process.argv,io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS),j=JSON.parse(fs.readFileSync(src)),d=await io.readBinary(new Uint8Array(Buffer.from([].concat(j).join(''),'base64')));
for(const n of d.getRoot().listNodes())if(!keep.includes(n.getName())){for(const c of n.listChildren())n.removeChild(c);n.dispose();}
d.createExtension(KHRMeshQuantization).setRequired(true);await d.transform(prune(),dedup());
const seen=new Set();for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL');if(P&&!seen.has(P)){seen.add(P);P.setArray(P.getArray().map(v=>Math.round(v*4096)/4096));}if(N&&!seen.has(N)){seen.add(N);N.setArray(Int8Array.from(N.getArray(),v=>Math.round(Math.max(-1,Math.min(1,v))*127))).setNormalized(true);}
 const I=p.getIndices();if(I&&!seen.has(I)){seen.add(I);if(P.getCount()<65536)I.setArray(new Uint16Array(I.getArray()));}}
for(const n of d.getRoot().listNodes())console.log(n.getName(),n.getTranslation(),n.getScale());
fs.writeFileSync(out,await io.writeBinary(d));
