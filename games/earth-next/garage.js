// The garage: which car the player drives, its colour and how it handles.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildMoto} from './moto.js?v=47';
import {loadKit} from './kit.js?v=47';
import {RIM,TRACK} from './cars.js?v=47';
import {wear} from './extras.js?v=47';
import * as PU from './purse.js?v=47';
// top speed m/s, pull, grip; wheels: half track, front and rear axle, radius; plate: x, height, distance behind the middle; eye: height and distance ahead for the driver's view
export const CARS=[
 {id:'loreley',name:'Loreley',kind:'Sports coupé',text:'The one you started with. Quick, low and friendly.',top:62,acc:13.5,grip:9,m:'car',wheel:'wheelb',tx:TRACK.coupe,zf:1.36,zr:1.33,r:0.345,plate:[0,.545,2.325],eye:[1.38,.2],len:4.6,cd:0,ch:0,roll:1,c:'#d8124f'},
 {id:'nachtigall',name:'Nachtigall',kind:'Motorcycle',text:'Leans into the bends and slips between the cars. Tap Camera for the rider’s view with mirrors.',top:72,acc:19,grip:10.5,bike:1,r:.32,plate:[0,.7,.93],eye:[1.42,-.2],len:2.1,cd:-1.5,ch:-.12,roll:1,snd:1.55,c:'#d8124f'},
 {id:'appassionata',name:'Appassionata',kind:'Supercar',text:'Sticks to the road and leaves everyone behind. Best on the A565.',top:78,acc:17.5,grip:11,m:'appassionata',wheel:'wheel_s',tx:.86,zf:1.42,zr:1.32,r:.345,plate:[0,.665,2.2],eye:[1.27,.2],len:4.6,cd:.1,ch:-.05,roll:.6,c:'#f2b705',cab:-.12},
 {id:'sonata',name:'Sonata',kind:'Open classic',text:'Roof down, chrome out. Slides a little and is in no hurry.',top:46,acc:9.5,grip:6.6,m:'sonata',wheel:'wheel_c',tx:.735,zf:1.30,zr:1.18,r:.33,plate:[0,.52,2.13],eye:[1.07,-.32,-.36],len:4.2,cd:-.3,ch:-.05,roll:1.6,c:'#7fc4bd',glass:.3},
 {id:'flitzer',name:'Flitzer',kind:'Hot hatch',text:'Small, light and nippy. Made for narrow old-town streets.',top:55,acc:13,grip:10,m:'flitzer',wheel:'wheelb',tx:TRACK.hatch,zf:1.23,zr:1.28,r:0.345,plate:[0,.62,2.05],eye:[1.56,.1],len:4.1,cd:0,ch:.12,roll:1.1,c:'#2f6fe0',cab:.02},
 {id:'kanzler',name:'Kanzler',kind:'State saloon',text:'From the days when Bonn was the capital. Long, calm and black.',top:60,acc:11,grip:8,m:'kanzler',wheel:'wheelb',tx:TRACK.sedan,zf:1.7,zr:1.76,r:0.345,plate:[0,.62,2.53],eye:[1.6,.1],len:5,cd:.5,ch:.12,roll:1.3,c:'#101116',cab:.02},
 {id:'drachenfels',name:'Drachenfels',kind:'Off-roader',text:'Grass, fields and river banks are roads too.',top:45,acc:11,grip:8,m:'drachenfels',wheel:'wheelb',tx:TRACK.suv,zf:1.55,zr:1.61,r:0.365,plate:[-.52,.62,2.38],eye:[1.62,1.25],len:4.8,cd:.7,ch:.45,roll:1.7,off:1,c:'#5d7350',cab:.12},
 {id:'kasten',name:'Kasten',kind:'Delivery van',text:'Slow, tall and leans in the bends. Someone has to bring the parcels.',top:40,acc:8.5,grip:7,m:'kasten',wheel:'wheelb',tx:TRACK.van,zf:1.72,zr:1.6,r:0.345,plate:[0,.62,2.72],eye:[1.75,1.95],len:5.3,cd:1.5,ch:.95,roll:2.1,c:'#f1ede4',cab:.35,cz:-.75}];
// cars to be bought with coins from the city's jobs: the body of another one (like), tuned, painted (livery) and dressed up (wear)
const tuned=(like,o)=>({...CARS.find(c=>c.id==like),like,...o});
CARS.push(
 tuned('kanzler',{id:'droschke',name:'Droschke',kind:'Taxi',price:400,wear:'taxi',livery:'taxi',text:'A taxi of your own. Passengers tip half as much again.',top:62,acc:12.5,grip:8.8,c:'#e8dcb8',tip:1.5}),
 tuned('flitzer',{id:'kugelblitz',name:'Kugelblitz',kind:'Rally car',price:750,wear:'rally',livery:'rally',text:'A Flitzer that went to rallies and came back with a wing. Fast on grass and gravel too.',top:66,acc:16.5,grip:11,off:1,roll:.9,c:'#1d4fd0'}),
 tuned('kasten',{id:'eisbaer',name:'Eisbär',kind:'Ice cream van',price:900,wear:'ice',livery:'ice',text:'Three scoops on the roof and a melody when it sets off. Quicker than it looks.',top:52,acc:12.5,grip:8,roll:1.9,c:'#fff3e0',tune:1}),
 tuned('kanzler',{id:'streife',name:'Streife',kind:'Police car',price:1200,wear:'bar',livery:'police',text:'Blue light and siren. Thieves give up sooner when they see it in the mirror.',top:68,acc:15,grip:10,roll:1,c:'#f1ede4',arrest:1.35}),
 tuned('drachenfels',{id:'fennek',name:'Fennek',kind:'Desert raider',price:1500,wear:'rack',livery:'rack',text:'Packed for a month in the dunes. Leaves the road without slowing down.',top:58,acc:15,grip:9.6,roll:1.4,c:'#c9a86a'}),
 tuned('loreley',{id:'rhapsodie',name:'Rhapsodie',kind:'Track coupé',price:2200,wear:'gt',livery:'gt',text:'The Loreley after a year in the gym. Brakes late, turns early.',top:74,acc:17.8,grip:12.2,roll:.7,c:'#14407a'}),
 tuned('appassionata',{id:'prestissimo',name:'Prestissimo',kind:'Hypercar',price:3500,wear:'presto',livery:'presto',text:'As fast as possible, as the name says. Nothing on wheels here beats it.',top:90,acc:21,grip:13,roll:.5,c:'#e0a21a'}));
// what stands and drives about in the streets
const ST=(id,name,top,acc,grip,zf,zr,plate,eye,len,cd,ch,roll)=>({id,name,kind:'Borrowed',text:'An ordinary car from the street.',top,acc,grip,m:id+'_t',street:1,wheel:'wheelb',tx:TRACK[id],zf,zr,r:RIM[id],plate,eye,len,cd,ch,roll,c:'#7d828c'});
export const STREET=[ST('hatch','Hatchback',47,9.5,8.4,1.225,1.285,[0,.6,2.06],[1.34,.1],4.05,0,.1,1.2),ST('sedan','Saloon',54,10.5,8.6,1.55,1.61,[0,.62,2.39],[1.3,.1],4.7,.2,.05,1.2),ST('suv','SUV',50,10,7.8,1.475,1.535,[0,.7,2.31],[1.52,.1],4.55,.3,.25,1.6),ST('van','Van',40,8.2,7,1.72,1.6,[0,.62,2.72],[1.75,1.95],5.3,1.5,.95,2.1)];
// the bodies that people see from outside; the older models stay for the view from the driver's seat
const SHAPE={loreley:'coupe',flitzer:'hatch_t',kanzler:'sedan_t',drachenfels:'suv_t',kasten:'van_t'},LONG={kanzler:1.095,drachenfels:1.05};
// these have pictures and parts of their own (fetched when first driven)
const FINE={appassionata:'super',sonata:'open'},OPEN={sonata:1},base=C=>C.like||C.id,style=(C,k)=>C.livery?k+':'+C.livery:k;   // OPEN: the new cabin serves the driver's view too
let pane=null;const glass=()=>pane??=new THREE.MeshStandardMaterial({color:'#0c1114',roughness:.03,metalness:.2,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.8});
export const COLOURS=[['Raspberry','#d8124f'],['Sun yellow','#f2b705'],['Orange','#ef6a1f'],['Green','#1f7a4d'],['Olive','#5d7350'],['Mint','#7fc4bd'],['Blue','#2f6fe0'],['Violet','#6b3fa8'],['White','#f1ede4'],['Silver','#a9afb8'],['Black','#101116']];
export function createGarage({solo,fleet,small,glb,car,body,paint,look,plate,S,moto,onOpen,onChange,onBuy}){
 const $=id=>document.getElementById(id),mem=(()=>{try{return JSON.parse(localStorage.getItem('bonn-car')||'{}');}catch{return{};}})();mem.c??={};
 let lib=null,cur=CARS[0],open=false,busy=0;const wheels=[],shell=new THREE.Group();body.add(shell);body.add(plate);
 const load=()=>lib??=new GLTFLoader().loadAsync('cars/seats.glb?v=47').then(g=>{g.scene.children.forEach(o=>o.position.set(0,0,0));return g.scene;}).catch(e=>{lib=null;throw e;});
 const tint=c=>{paint.color.set(c);const l={h:0,s:0,l:0};paint.color.getHSL(l);paint.metalness=l.l>.7||l.l<.03?.15:.42;};
 let outer=null,inner=null,seen=false,bikeKit=null;
 // everything a car needs before it can be shown
 const parts=async C=>{const f=FINE[base(C)],[src]=await Promise.all([C.m=='car'||C.street||C.bike||OPEN[base(C)]?glb:load(),C.bike?loadKit('moto',small).then(k=>bikeKit=k):f?fleet.fetchCar(f):0]);return src;};
 // a wheel: from the car's own parts, or one of the older models
 const roll=(C,src,p,x)=>{const f=FINE[base(C)];if(f){const w=new THREE.Mesh(fleet.sets[f].K.wheel,solo(p,'kit'));if(x>0)w.rotation.y=Math.PI;w.castShadow=true;return w;}const w=(C.wheel=='wheelb'?glb:src).getObjectByName(C.wheel).clone();w.scale.setScalar(C.r/.345);if(C.wheel=='wheelb'){w.material=solo(p);if(x>0)w.rotation.y=Math.PI;}w.traverse(q=>q.castShadow=true);return w;};
// the body as seen from outside, with what the car wears on top
const dressUp=(C,p,own)=>{const o=bare(C,p);if(!C.wear)return o;const g=new THREE.Group();g.add(o,wear(C.wear,o,p,own));return g;};
const bare=(C,p)=>{const f=FINE[base(C)];if(f){const s=fleet.sets[f],o=new THREE.Group();for(const[a,m]of[[s.G[f],solo(p,style(C,f))],[s.K.parts,solo(p,'kit')]]){const q=new THREE.Mesh(a,m);q.castShadow=true;o.add(q);}if(s.K.glass)o.add(new THREE.Mesh(s.K.glass,glass()));return o;}const q=glb.getObjectByName(SHAPE[base(C)]).clone();q.material=solo(p,style(C,base(C)=='loreley'?'coupe':'street'));q.scale.z=LONG[base(C)]||1;return q;};
 function put(C,src,wsrc){shell.clear();outer=inner=null;for(const w of wheels)car.remove(w.g);wheels.length=0;plate.scale.setScalar(C.bike?.42:1);fleet.rest(base(C)=='loreley'?'coupe':FINE[base(C)]);sign=null;if(C.bike){plate.visible=true;shell.add(moto(bikeKit).g);paint.side=THREE.FrontSide;paint.needsUpdate=true;plate.position.set(...C.plate);cur=C;tint(mem.c[C.id]||C.c);onChange(C);return;}const id=base(C),o=OPEN[id]?new THREE.Group():look(src.getObjectByName(C.m).clone());plate.visible=!C.street&&(FINE[id]||!SHAPE[id]||id=='loreley');if(OPEN[id])shell.add(dressUp(C,paint));const home=OPEN[id]?shell:SHAPE[id]||FINE[id]?new THREE.Group():shell;if(home!=shell){outer=dressUp(C,paint,true);inner=home;inner.visible=false;shell.add(outer,inner);}if(C.street)o.material=solo(paint);home.add(o);o.traverse(m=>{if(!C.street&&m.isMesh&&m.material.name=='carglass'){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=C.glass||(C.m=='car'?.62:.74);m.material.depthWrite=false;m.material.side=C.glass?THREE.DoubleSide:THREE.FrontSide;}});
  if(C.m=='car')home.add(glb.getObjectByName('interior').clone());else if(C.cab!=null){const q=src.getObjectByName('cabin').clone();q.position.set(0,C.cab,C.cz||0);home.add(q);}
  paint.side=C.cab!=null?THREE.DoubleSide:THREE.FrontSide;paint.needsUpdate=true;plate.position.set(...C.plate);
  for(const[x,z]of[[-C.tx,-C.zf],[C.tx,-C.zf],[-C.tx,C.zr],[C.tx,C.zr]]){const g=new THREE.Group(),w=roll(C,wsrc,paint,x);w.position.set(0,0,0);g.add(w);g.position.set(x,C.r,z);car.add(g);wheels.push({g,w,front:z<0});}
  seen=null;cur=C;tint(mem.c[C.id]||C.c);badge();onChange(C);}
 // a taxi sign or a blue light, lent for the time of a job
 let lent=null,sign=null;function badge(){if(sign){sign.removeFromParent();sign.traverse(q=>q.geometry?.dispose());sign=null;}const o=outer||(cur.street?shell.children[0]:null);if(!lent||!o||cur.wear&&!/rally|gt|presto/.test(cur.wear))return;sign=wear(lent,cur.wear?o.children[0]:o,paint,true);o.add(sign);}
 async function use(id){const C=CARS.find(c=>c.id==id)||STREET.find(c=>c.id==id)||CARS[0],n=++busy;try{const src=await parts(C);if(n==busy){put(C,src,src);return true;}}catch{if(n==busy&&open)$('carText').textContent='This car could not be loaded. Check the connection and try again.';}return false;}
 // the same vehicle once more, in its own colour: for the other players
 async function twin(id,col){const C=CARS.find(c=>c.id==id)||STREET.find(c=>c.id==id)||CARS[0],pt=paint.clone(),g=new THREE.Group(),W=[];pt.color.set(col||C.c);const src=await parts(C);if(C.bike){const b=buildMoto(bikeKit,solo(pt,'kit'));g.add(b.g);return{C,g,paint:pt,bike:b,W};}const o=SHAPE[base(C)]||FINE[base(C)]?dressUp(C,pt):src.getObjectByName(C.m).clone();o.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;if(m.material.name=='paint')m.material=pt;});if(C.street)o.material=solo(pt);g.add(o);for(const[x,z]of[[-C.tx,-C.zf],[C.tx,-C.zf],[-C.tx,C.zr],[C.tx,C.zr]]){const w=roll(C,src,pt,x);w.position.set(x,C.r,z);g.add(w);W.push(w);}return{C,g,paint:pt,W};}
 const save=()=>{try{localStorage.setItem('bonn-car',JSON.stringify({id:PU.owns(cur)?cur.id:kept.id,c:mem.c}));}catch{}};
 const max=k=>Math.max(...CARS.map(c=>c[k]));
 function panel(C){const own=PU.owns(C),short=C.price-PU.coins();$('carOk').textContent=own?'Take this one':short>0?`${PU.say(C.price)}, you have ${PU.coins().toLocaleString('en-US')}`:'Buy for '+PU.say(C.price);$('carOk').disabled=!own&&short>0;$('garage').classList.toggle('locked',!own);$('carHow').textContent=own?'':short>0?'Earn coins with the city jobs under Play':'You have '+PU.say(PU.coins());$('carName').textContent=C.name;$('carKind').textContent=C.kind;$('carText').textContent=C.text;for(const[k,id]of[['top','stTop'],['acc','stAcc'],['grip','stGrip']])$(id).style.width=Math.round(C[k]/max(k)*100)+'%';$('carDots').replaceChildren(...CARS.map(q=>{const i=document.createElement('i');i.className=(q==C?'on':'')+(PU.owns(q)?'':' shut');return i;}));const col=mem.c[C.id]||C.c;for(const b of $('carCols').children)b.setAttribute('aria-pressed',b.dataset.c==col);}
 async function flip(d){const C=CARS[(CARS.indexOf(want)+d+CARS.length)%CARS.length];want=C;panel(C);if(C.m!='car'&&!C.bike&&!ready)$('carText').textContent='Rolling it out…';if(await use(C.id)){ready=ready||C.m!='car'&&!C.bike;if(want==C)panel(C);}}
 let want=cur,ready=false,kept=CARS[0];
 for(const[n,c]of COLOURS){const b=document.createElement('button');b.type='button';b.dataset.c=c;b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{mem.c[cur.id]=c;tint(c);panel(cur);};$('carCols').append(b);}
 $('carPrev').onclick=()=>flip(-1);$('carNext').onclick=()=>flip(1);$('carOk').onclick=()=>{if(PU.owns(want))return close();if(cur==want&&PU.buy(want)){panel(want);onBuy?.(want);}};
 let sx=null;$('garage').addEventListener('pointerdown',e=>{sx=e.clientX;});$('garage').addEventListener('pointerup',e=>{if(sx!=null&&!e.target.closest('button')&&Math.abs(e.clientX-sx)>45)flip(e.clientX<sx?1:-1);sx=null;});
 addEventListener('keydown',e=>{if(!open)return;if(e.code=='ArrowLeft')flip(-1);else if(e.code=='ArrowRight')flip(1);else if(e.code=='Enter')$('carOk').click();else if(e.code=='Escape')close();else return;e.preventDefault();e.stopImmediatePropagation();},true);
 function show(){open=true;want=cur;if(PU.owns(cur)&&!cur.street)kept=cur;panel(cur);$('garage').classList.remove('off');document.body.classList.add('garage');onOpen(true);load().then(()=>ready=true).catch(()=>{});}
 function close(){if(PU.owns(want))kept=want;else{want=kept;use(kept.id);}open=false;save();$('garage').classList.add('off');document.body.classList.remove('garage');onOpen(false);}
 put(CARS[0],glb,glb);{const C=CARS.find(c=>c.id==mem.id);if(C&&C!=CARS[0]&&PU.owns(C)){kept=C;use(C.id);}}
 return{lend(k){lent=k;badge();},seat(in_){if(!outer||seen===in_)return;seen=in_;outer.visible=!in_;inner.visible=in_;},show,close,use,twin,wheels,dress(id,c){mem.c[id]=c;},get col(){return mem.c[cur.id]||cur.c;},get open(){return open;},get car(){return cur;}};}
