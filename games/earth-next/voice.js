// Spoken directions, with the voices that the phone or the computer already has. Nothing is sent or downloaded by the game.
const {min,max,round}=Math,clamp=(v,a,b)=>min(b,max(a,v)),ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth'];
// street names are read by a voice of the country, where names are written in Latin letters
const LANG={};for(const[l,c]of Object.entries({de:'de at li lu',fr:'fr mc',it:'it sm va',es:'es mx ar co pe cl ve ec bo py uy gt hn sv ni cr pa cu do pr',pt:'pt br',nl:'nl',sv:'se',nb:'no',da:'dk',fi:'fi',pl:'pl',cs:'cz',sk:'sk',hu:'hu',ro:'ro md',hr:'hr',tr:'tr',id:'id',vi:'vn'}))for(const k of c.split(' '))LANG[k]=l;
const far=m=>m>=950?(m<1950?(round(m/500)==2?'1 kilometre':'1.5 kilometres'):round(m/1000)+' kilometres'):(m>300?round(m/50)*50:max(20,round(m/10)*10))+' metres';
// words for a turn: [text, name of the street]
export function phrase(m,dest){if(m.t)return[m.t];if(m.k=='arrive')return['you will arrive at',dest];if(m.k=='round')return[`at the roundabout, take the ${ORD[m.x]||m.x+'th'} exit`+(m.n?' onto':''),m.n];if(m.k=='uturn')return['make a U-turn'];if(m.k=='straight')return['go straight on'];
 return m.exit?['take the slip road'+(m.n?' to':''),m.n]:[`${m.soft?'keep':m.g>2?'turn sharp':'turn'} ${m.k}`+(m.n?m.soft?' for':' onto':''),m.n];}
export function createVoice({place,duck}){
 const syn=window.speechSynthesis,U=window.SpeechSynthesisUtterance,ok=!!(syn&&U),log=[];let on=true,live=0,R0=null,saidFar='',saidNear='',keep=[],timer=0,ready=false,run=0;
 // a phone lets a page speak only after it has spoken in answer to a tap
 const prime=()=>{if(ready||!ok)return;ready=true;try{const u=new U(' ');u.volume=0;syn.speak(u);}catch{}};if(ok)for(const n of['click','touchend','keydown'])addEventListener(n,prime,{capture:true,passive:true});
 function pick(lang){const L=syn.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase().startsWith(lang.toLowerCase()));const score=v=>(/premium|enhanced|natural|siri/i.test(v.name)?4:0)+(v.localService?2:0)+(v.default?1:0)-(/eloquence|espeak|bells|bubbles|whisper|zarvox|trinoids|albert|bad news|good news|jester|organ|cellos|boing|superstar|wobble|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy/i.test(v.name)?6:0);return L.sort((a,b)=>score(b)-score(a))[0]||null;}
 const done=n=>{if(n!=run)return;clearTimeout(timer);live=0;keep=[];duck(false);};
 function say(text,name,now){text=text[0].toUpperCase()+text.slice(1);log.push((name?text+' '+name:text));if(log.length>40)log.shift();if(!ok||!on)return;if(live){if(!now)return;syn.cancel();}
  const n=++run,p=place(),en=pick(p.left?'en-GB':'en-US')||pick('en'),l=LANG[p.cc],own=name&&l&&/^[\u0000-\u024f\u1e00-\u1eff\u2010-\u201f]+$/.test(name)?pick(l):null,A=own?[[text,en,'en'],[name,own,l]]:[[name?text+' '+name:text,en,'en']];
  keep=A.map(([t,v,g],i)=>{const u=new U(t);if(v){u.voice=v;u.lang=v.lang;}else u.lang=g;u.rate=1.04;u.onerror=()=>done(n);if(i==A.length-1)u.onend=()=>done(n);return u;});live=1;duck(true);clearTimeout(timer);timer=setTimeout(()=>done(n),2500+110*(text+(name||'')).length);
  setTimeout(()=>{if(n==run)for(const u of keep)syn.speak(u);},live&&now?70:0);}
 const hush=()=>{run++;clearTimeout(timer);live=0;keep=[];if(ok)syn.cancel();duck(false);};
 return{ok,log,say,hush,get on(){return on;},set on(v){on=v;if(!v)hush();},
  // once per frame along a route: R the route, m the next turn, d metres to it, then the turn after it, v metres a second on the screen
  guide(R,m,d,then,dest,v){if(R!==R0){R0=R;saidFar=saidNear='';}const k=m.k+round(m.d),near=clamp(v*4.6,38,260),early=clamp(v*18,220,1000);if(k==saidNear)return;
   if(d<near){saidNear=saidFar=k;if(m.k=='arrive')return;const[a,b]=phrase(m,dest),q=then&&then.k!='arrive'&&then.d-m.d<max(70,v*5)?phrase(then,dest)[0].replace(/ (onto|for|to)$/,''):'';if(q)say(`${a.replace(/ (onto|for|to)$/,'')}, then ${q}`,'',true);else say(a,b,true);}
   else if(k!=saidFar&&d<early&&d>near+v*5){saidFar=k;const[a,b]=phrase(m,dest);say(`in ${far(d)}, ${a}`,b);}},
  begin(name,m){say(`${far(m)} to`,name,true);},arrive(name,off){say(off?'This is the closest road to':'You have arrived at',name,true);}};}
