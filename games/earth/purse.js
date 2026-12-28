// The purse: coins earned in the city, and the cars bought with them. It stays on this device.
const KEY='city-purse',ears=new Set();
const read=()=>{try{const q=JSON.parse(localStorage.getItem(KEY)||'{}');return{coins:Math.max(0,Math.floor(+q.coins)||0),own:Array.isArray(q.own)?q.own.filter(s=>typeof s=='string').slice(0,50):[]};}catch{return{coins:0,own:[]};}};
let P=read();
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(P));}catch{}for(const f of ears)f(P.coins);};
// another tab of the game may have been paid meanwhile
addEventListener('storage',e=>{if(e.key==KEY){P=read();for(const f of ears)f(P.coins);}});
export const coins=()=>P.coins,owns=C=>!C.price||P.own.includes(C.id);
export function earn(n){n=Math.max(0,Math.round(n)||0);if(n){P=read();P.coins+=n;keep();}return n;}
export function buy(C){P=read();if(owns(C))return true;if(P.coins<C.price)return false;P.coins-=C.price;P.own.push(C.id);keep();return true;}
export const listen=f=>ears.add(f);
export const say=n=>n.toLocaleString('en-US')+(n==1?' coin':' coins');
