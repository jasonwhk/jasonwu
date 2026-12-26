// The relay for playing Any City Madness together: a Cloudflare Worker with one Durable Object per room.
// It passes each message on to the others in the room and stores nothing.
const MOST=8,SIZE=2048,HOMES=[/^https:\/\/(www\.)?jasonwu\.de$/,/^https:\/\/jasonwhk\.github\.io$/,/^http:\/\/localhost(:\d+)?$/];
export default{async fetch(req,env){const m=new URL(req.url).pathname.match(/^\/room\/([BCDFGHJKLMNPQRSTVWXZ]{5})$/);
 if(!m)return new Response('Any City Madness relay. Nothing to see here.\n');
 if(req.headers.get('Upgrade')!='websocket')return new Response('WebSocket expected\n',{status:426});
 if(!HOMES.some(h=>h.test(req.headers.get('Origin')||'')))return new Response('Not from here\n',{status:403});
 return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);}};
export class Room{
 constructor(ctx){this.ctx=ctx;this.rate=new Map();}
 all(){return this.ctx.getWebSockets().filter(w=>w.readyState==1);}
 async fetch(){const{0:theirs,1:mine}=new WebSocketPair(),L=this.all();
  if(L.length>=MOST){mine.accept();mine.send('{"full":1}');mine.close(1008,'full');return new Response(null,{status:101,webSocket:theirs});}
  const used=new Set(L.map(w=>w.deserializeAttachment()));let id=1;while(used.has(id))id++;
  this.ctx.acceptWebSocket(mine);mine.serializeAttachment(id);mine.send(JSON.stringify({hi:id,now:Date.now(),all:[...used]}));return new Response(null,{status:101,webSocket:theirs});}
 webSocketMessage(ws,text){const id=ws.deserializeAttachment(),t=Date.now();if(typeof text!='string'||text.length>SIZE||text[0]!='{')return ws.close(1009,'no');
  // thirty messages a second are plenty
  let r=this.rate.get(id);if(!r||t-r.t>1000)this.rate.set(id,r={t,n:0});if(++r.n>30)return;
  let m;try{m=JSON.parse(text);}catch{return ws.close(1007,'no');}const out=JSON.stringify({f:id,m});for(const w of this.all())if(w!=ws)try{w.send(out);}catch{}}
 webSocketClose(ws,code){try{ws.close(code==1005||code==1006?1000:code);}catch{}this.bye(ws);}
 webSocketError(ws){this.bye(ws);}
 bye(ws){const id=ws.deserializeAttachment();this.rate.delete(id);for(const w of this.all())if(w!=ws)try{w.send(JSON.stringify({bye:id}));}catch{}}}
