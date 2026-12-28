// node pace.cjs name lat lon cc [mbit] [workers cores] : how evenly the dive goes, in real time, without drawing. env U = page
(async()=>{const[,,n,la,lo,cc,mb='12',hw='4']=process.argv;const{chromium}=require('/opt/node22/lib/node_modules/playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}});
const c=await b.newContext({viewport:{width:428,height:800},deviceScaleFactor:1,hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});await c.addInitScript(h=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>h});},+hw);
const slow=+process.env.SLOW||0;if(slow)await c.route(/openfreemap|amazonaws/,async r=>{await new Promise(f=>setTimeout(f,slow));r.continue().catch(()=>{});});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(process.env.U);await p.waitForFunction(()=>window.W_&&!document.querySelector('#q').disabled,null,{timeout:90000});await p.evaluate(()=>{window.__stop=1;});
const s=await c.newCDPSession(p);await s.send('Network.enable');const net={offline:false,latency:60,downloadThroughput:mb*125000,uploadThroughput:4e5};await s.send('Network.emulateNetworkConditions',net);
await s.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true}).catch(()=>{});
await p.evaluate(()=>W_.space.set({d:1.4e7}));for(let i=0;i<30;i++)await p.evaluate(async()=>{W_.spaceStep(.05);await new Promise(r=>setTimeout(r,50));});
const r=await p.evaluate(async a=>{window.__go=W_.go(a[0],+a[1],+a[2],a[3]);const t0=performance.now(),L=[];let last=t0;while(performance.now()-t0<70000){await new Promise(r=>setTimeout(r,16));const now=performance.now();W_.spaceStep(Math.min(.05,(now-last)/1000));last=now;const s=W_.space;L.push([now-t0,s.d,s.v,s.built,performance.now()-now,W_.warm?.left]);if(!s.on)break;}
 const at=f=>Math.round(L.find(f)?.[0]??-1);let hover=0,mx=0;for(let i=1;i<L.length;i++){if(L[i][1]<60000&&L[i][1]>1500&&L[i][2]>-.25)hover+=L[i][0]-L[i-1][0];mx=Math.max(mx,L[i][4]);}
 return{city:a[0],to10km:at(l=>l[1]<10500),built:at(l=>l[3]),builtAt:Math.round(L.find(l=>l[3])?.[1]??-1),show:at(l=>l[1]<4800),landed:Math.round(L.at(-1)[0]),hoverMs:Math.round(hover),maxStep:Math.round(mx),trace:L.filter((l,i)=>i%Math.ceil(L.length/24)==0).map(l=>Math.round(l[0]/100)/10+'s '+Math.round(l[1])).join(' | ')};},[n,la,lo,cc]);
console.log(JSON.stringify(r));await b.close();})().catch(e=>{console.log(e.message);process.exit(1)});
