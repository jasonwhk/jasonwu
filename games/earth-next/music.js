// The car radio: a few stations with free music (all CC0, see README), streamed so that nothing long lies in memory.
export const STATIONS=[['off','Off'],['lofi','Lo-fi',['easy','chance']],['night','Synth',['neon','circuit']],['cafe','Café jazz',['afternoon','bossa']]];
export function createRadio({url,station}){
 let el=null,gain=null,damp=null,ac=null,st='off',k=0,want=false,duck=1,asked=false;
 const list=()=>STATIONS.find(s=>s[0]==st)?.[2];
 // phones only let sound begin with a tap: when the start is refused, the next tap anywhere tries again
 function start(){if(!el||!want||!list())return;const p=el.play();p?.then(()=>{asked=false;if(!want||!list())el.pause();}).catch(()=>{asked=true;});}
 for(const n of['click','touchend','keydown'])addEventListener(n,()=>{if(asked)start();},{capture:true,passive:true});
 function tune(){const L=list();if(!L){el?.pause();return;}if(!el)return;k%=L.length;el.src=url+L[k]+'.mp3';if(want)start();}
 const self={get station(){return st;},get playing(){return!!el&&!el.paused;},get element(){return el;},
  // the sound goes through the game's own volume, since phones ignore the volume of a player
  connect(a,out){if(el)return;ac=a;el=new Audio();el.preload='none';el.onended=()=>{k++;tune();};let bad=0;el.onerror=()=>{if(list()&&bad++<4){k++;setTimeout(tune,3000);}};el.onplaying=()=>{bad=0;};damp=ac.createBiquadFilter();damp.type='lowpass';damp.frequency.value=16000;gain=ac.createGain();gain.gain.value=0;ac.createMediaElementSource(el).connect(damp).connect(gain).connect(out);tune();},
  set(s){st=STATIONS.some(q=>q[0]==s)?s:'off';k=0;tune();},
  // near: 1 in the car, less with the distance to it; quiet while somebody speaks
  update(on,near,inside){if(!el)return;on=on&&near>.03;if(on!=want){want=on;if(on)start();else el.pause();}const t=ac.currentTime;gain.gain.setTargetAtTime(want?.62*near*duck:0,t,.18);damp.frequency.setTargetAtTime(inside?16000:900,t,.2);},
  duck(on){duck=on?.3:1;},hold(){want=false;el?.pause();}};
 self.set(station);return self;}
