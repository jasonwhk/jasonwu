// How busy the streets are at which hour: two rush hours on working days, one long afternoon at the weekend, next to nothing at night.
const WEEK=[[0,.17],[3,.08],[5,.2],[6.3,.62],[7.3,1],[8.7,1],[10,.62],[12.5,.68],[15,.7],[16.3,1],[18.4,1],[20,.55],[22,.34],[24,.17]],END=[[0,.3],[3,.12],[7,.15],[10,.5],[13,.72],[17,.72],[20,.5],[24,.3]],
 WALK=[[0,.14],[4,.05],[6,.2],[8,.85],[10,.65],[12.5,1],[14.5,.75],[17.5,1],[20,.7],[22,.42],[24,.14]],STROLL=[[0,.25],[4,.05],[8,.2],[11,.8],[15,1],[18,.9],[22,.55],[24,.25]];
const read=(L,h)=>{let i=1;while(i<L.length-1&&L[i][0]<h)i++;const[a,p]=L[i-1],[b,q]=L[i];return p+(q-p)*Math.min(1,Math.max(0,(h-a)/(b-a)));};
// h: hour of the day at the place, day: 0 is Sunday
export function busy(h,day){const free=day==0||day==6,cars=read(free?END:WEEK,h);return{cars,people:read(free?STROLL:WALK,h),rush:!free&&cars>.93,word:!free&&cars>.93?'rush hour':cars<.22?'quiet streets':''};}
