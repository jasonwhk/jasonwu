// Another game of this site inside this one: a frame that fills the page, with one button that leads back (v62).
// Used by doors.js over the sleeping city, and by inside.html alone, where a phone has no memory for both.
const LISTS=/^\/(games|tools|simulators|lab)?\/?(index\.html)?$/; // pages that only list things: going there means going back
export function stage(box,game,place,back){
 const bar=document.createElement('div'),b=document.createElement('button'),t=document.createElement('span'),f=document.createElement('iframe');bar.className='stageBar';b.type='button';b.textContent='‹ Back to '+place;b.onclick=()=>back();t.textContent=game.t;bar.append(b,t);
 f.title=game.t;f.allow='autoplay; fullscreen; gamepad; accelerometer; gyroscope; screen-wake-lock';f.src=game.u;box.replaceChildren(bar,f);
 f.onload=()=>{let w,d;try{w=f.contentWindow;d=w.document;if(w.location.pathname!='blank'&&LISTS.test(w.location.pathname)&&w.location.protocol!='about:')return back();}catch{return;}
  d.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented)return;if(a.origin==location.origin&&LISTS.test(a.pathname)){if(a.hash&&a.pathname==w.location.pathname)return;e.preventDefault();back();}else if(a.origin!=location.origin){a.target='_blank';a.rel='noopener';}},true);f.focus();w.focus();};
 return()=>{f.onload=null;f.src='about:blank';box.replaceChildren();};}
