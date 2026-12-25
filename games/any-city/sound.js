// The sound of the city around the player: traffic, passing cars, people, birds, a dog now and then.
// Five short recordings (all CC0, see README) are looped and placed; birds and crickets are made here.
const {sin,cos,min,max,abs,hypot,exp,random,PI}=Math,clamp=(v,a,b)=>min(b,max(a,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function createSound({ac,out,url,touch}){
 const bus=ac.createGain(),damp=ac.createBiquadFilter();bus.gain.value=0;damp.type='lowpass';damp.frequency.value=16000;bus.connect(damp).connect(out);
 const B={},now=()=>ac.currentTime;let L=null,failed=false,acc=0,bird=2,dog=25,far=9,trees=0,shops=0,scan=0,said={};
 const node=(type,f,q)=>{const n=ac.createBiquadFilter();n.type=type;n.frequency.value=f;if(q)n.Q.value=q;return n;},gain=v=>{const g=ac.createGain();g.gain.value=v;return g;},pan=()=>ac.createStereoPanner?ac.createStereoPanner():null;
 // a quarter of a second at both ends of a loop repeats the other end: the loop never touches the padding of the file
 const loop=(b,at=0)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.2;s.loopEnd=b.duration-.3;return[s,()=>s.start(0,.2+at*(b.duration-.5))];};
 // the length between those marks has to be the length of the loop itself, or it would click
 const LEN={road:15,wet:9.7,night:12,crowd:9.5};
 const voice=(name,at,...chain)=>{const[s,go]=loop(B[name],at);s.loopEnd=s.loopStart+LEN[name];const g=gain(0);let n=s;for(const c of chain)if(c){n.connect(c);n=c;}n.connect(g).connect(bus);go();return{s,g,f:chain[0],p:chain[1]};};
 async function load(){const N=['road','wet','night','crowd','pass','bark'];await Promise.all(N.map(async n=>{const r=await fetch(url+n+'.mp3');if(!r.ok)throw Error(n+' '+r.status);const a=await r.arrayBuffer();B[n]=await new Promise((ok,no)=>ac.decodeAudioData(a,ok,no));}));
  L={road:voice('road',0,node('lowpass',700)),night:voice('night',.3,node('lowpass',2200)),wet:voice('wet',.1,node('lowpass',2600)),crowd:voice('crowd',.2,node('lowpass',2400),pan()),cars:[]};
  for(let i=0;i<(touch?3:5);i++)L.cars.push({...voice('road',i*.19,node('lowpass',1200),pan()),w:voice('wet',i*.17,node('highpass',900),pan()),t:null,a:0});}
 load().catch(e=>{failed=true;console.warn('sound',e.message||e);});
 const to=(p,v,t=.25)=>p.setTargetAtTime(v,now(),t);
 function once(b,g,p,f,rate=1){const s=ac.createBufferSource(),l=node('lowpass',f),q=gain(g),a=pan();s.buffer=b;s.playbackRate.value=rate;s.connect(l).connect(q);(a?(a.pan.value=clamp(p,-1,1),q.connect(a)):q).connect(bus);s.start();}
 // birdsong: a few quick whistles, each a glide; every bird has its own tune
 function sing(g,p){const t0=now()+.02,k=random(),n=k<.4?2+(random()*3|0):k<.75?5+(random()*5|0):1,f0=2300+random()*2300,a=pan(),q=gain(1);(a?(a.pan.value=p,q.connect(a)):q).connect(bus);let t=t0;for(let i=0;i<n;i++){const o=ac.createOscillator(),e=gain(0),d=k<.4?.13+random()*.1:k<.75?.045+random()*.03:.3,f=f0*(k<.4?[1,.78,1.12,.9,1][i%5]:1+random()*.12);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(k<.4?.86:k<.75?1.35:1.18),t+d);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+d*.25);e.gain.exponentialRampToValueAtTime(g*.01,t+d);o.connect(e).connect(q);o.start(t);o.stop(t+d+.02);t+=d+(k<.4?.05+random()*.09:.03);}}
 function cricket(g,p){const a=pan(),q=gain(1);(a?(a.pan.value=p,q.connect(a)):q).connect(bus);const f=4100+random()*500;for(let j=0;j<3;j++)for(let i=0;i<3;i++){const t=now()+.03+j*.42+i*.045,o=ac.createOscillator(),e=gain(0);o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.012);e.gain.linearRampToValueAtTime(0,t+.036);o.connect(e).connect(q);o.start(t);o.stop(t+.05);}}
 // I: S the player, h where they look, TR cars, P people, T squares of the map, night 0..1, rain 0..1, month, on, speed
 function update(dt,I){if(!L)return;const S=I.S;
  const fly=S.plane?exp(-max(0,I.alt)/90):1,inside=!S.foot&&!S.plane;to(bus.gain,I.on?fly*(S.deep?.0:1)*(inside?.75:S.plane?.6:1.8):0,I.on?.5:.15);to(damp.frequency,inside?1500:16000,.3);
  if(!I.on||fly<.02)return;if((acc+=dt)<.07)return;const st=acc;acc=0;const rx=cos(I.h),rz=-sin(I.h),night=I.night,rain=I.rain;
  // twice a second: how green and how busy it is here
  if((scan-=st)<0){scan=.5;let n=0,m=0;for(const t of I.T.values()){if(!t.solid||!t.o)continue;const A=t.o.trees,x=S.x-t.ox,z=S.z-t.oz;for(let i=0;i<A.length;i+=4)if(abs(A[i]-x)<45&&abs(A[i+2]-z)<45)n++;for(const q of t.o.shops||[])if(abs(q[0]-x)<50&&abs(q[2]-z)<50)m++;}trees=n;shops=m;}
  // cars: the loudest few have a voice each, the rest make the hum of the streets
  const near=[];let hum=0;for(const t of I.TR){if(!t.e)continue;const dx=t.x-S.x,dz=t.z-S.z,d=hypot(dx,dz);if(d>300)continue;const v=t.v||0;hum+=(.3+v/14)/(1+d/60);if(d<75&&abs(t.y-S.y)<14)near.push([(.10+v/13)/(1+(d/7)**1.35),t,dx,dz,d,v]);}
  near.sort((a,b)=>b[0]-a[0]);near.length=min(near.length,L.cars.length);const have=new Set(near.map(n=>n[1]));for(const c of L.cars)if(c.t&&!have.has(c.t)){c.t=null;to(c.g.gain,0,.12);to(c.w.g.gain,0,.12);c.q=.3;}
  for(const[a,t,dx,dz,d,v]of near){let c=L.cars.find(c=>c.t==t);if(!c){c=L.cars.find(c=>!c.t&&(c.q=(c.q||0)-st)<=0);if(!c)continue;c.t=t;c.d=d;}const p=clamp((dx*rx+dz*rz)/(d+4),-1,1),dop=clamp(1-(d-c.d)/st/340,.9,1.1);c.d=d;to(c.g.gain,min(.75,a*1.25)*(1-.4*rain),.09);to(c.f.frequency,350+v*75+2600/(1+d/14),.1);if(c.p)to(c.p.pan,p,.08);to(c.s.playbackRate,(.62+v*.028)*dop,.1);to(c.w.g.gain,min(.5,a*1.1)*I.wet,.09);if(c.w.p)to(c.w.p.pan,p,.08);}
  const busy=min(1,hum/6),late=1-.45*night;to(L.road.g.gain,(.045+.15*busy)*late,.8);to(L.road.f.frequency,600+900*busy,.8);to(L.night.g.gain,.10+.12*night,1.5);to(L.wet.g.gain,I.wet*(.02+.07*busy),1);
  // people: a murmur where several are close, more of it among shops
  let c=0,px=0;for(const p of I.P){if(p.off||p.x>9e4||p.job?.hide)continue;const dx=p.x-S.x,dz=p.z-S.z,d=hypot(dx,dz);if(d<45){const w=1/(1+(d/9)**1.5);c+=w;px+=w*(dx*rx+dz*rz)/(d+5);}}
  const folk=smooth(.5,5,c)*.26+min(1,shops/14)*smooth(.15,2,c)*.13;to(L.crowd.g.gain,folk*(1-.55*rain),.7);if(L.crowd.p)to(L.crowd.p.pan,c?clamp(px/c,-.7,.7):0,.6);
  // birds by day where there are trees, crickets on summer nights
  if((bird-=st)<0){const green=min(1,trees/25),season=I.month>=3&&I.month<8?1:I.month>=11.3||I.month<2?.35:.6;if(night<.4&&rain<.25&&green>.03&&!inside){bird=.5+random()*(2+7*(1-green*season));sing((.02+.05*random())*(.4+.6*green),random()*1.6-.8);said.bird=(said.bird||0)+1;}else if(night>.7&&rain<.1&&green>.1&&I.month>=6&&I.month<9.7){bird=.9+random()*1.6;cricket(.012+.012*random(),random()*1.6-.8);said.cricket=(said.cricket||0)+1;}else bird=2;}
  if((dog-=st)<0){dog=45+random()*90;if(S.foot&&rain<.4){const p=random()*1.6-.8,n=1+(random()*3|0);for(let i=0;i<n;i++)setTimeout(()=>ac.state=='running'&&once(B.bark,.07+.05*random(),p,900+random()*700,.92+random()*.1),i*430);said.bark=(said.bark||0)+1;}}
  // somewhere behind the houses a car goes by
  if((far-=st)<0){far=9+random()*16;if(!inside&&near.length<2){once(B.pass,.12*late,random()*1.8-.9,500+random()*500,.85+random()*.25);said.far=(said.far||0)+1;}}
  said.now={cars:near.length,busy,folk,trees,shops};}
 return{update,get ready(){return!!L;},get failed(){return failed;},said,bus};}
