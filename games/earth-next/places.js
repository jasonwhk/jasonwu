// Real places that open another game of this site (v62). To add one, add an entry to PLACES: nothing else has to change.
// The first part is the same as in marks2.js (n name, a and o where it stands, r degrees clockwise from north, hide, solid, f its shape).
// Then: id, cc country, at [lat, lon] a point on the street where one starts (with square: exactly there, looking at the place), s one line for the lists, go the word on the button,
// also: a second thing with a ground height of its own, which then has the door. door [x, z]: where one goes in, in metres from the middle;
// reach: how near one has to be; back: how the way back is called; ask: the line above the games; games: t title, s a line about it,
// u its address, i its picture, big: too heavy to keep a city in memory beside it on a phone.
// No document in here: the worker reads this file too.
const {PI,sin,cos,hypot,min,max}=Math;
const row=(n,f)=>{for(let i=0;i<n;i++)f(n>1?i/(n-1)*2-1:0,i);};
// letters of light, five by seven dots, on a wall that faces z; x is the middle, y the lower edge, p the size of a dot
const ABC={A:'01110100011000111111100011000110001',R:'11110100011000111110101001001010001',C:'01110100011000010000100001000101110',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',K:'10001100101010011000101001001010001',I:'01110001000010000100001000010001110'};
export function word(K,t,x,y,z,p){const w=t.length*6-1;[...t].forEach((l,i)=>{const B=ABC[l];for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(B[j*5+k]=='1')K.box(x+(i*6+k-w/2+.5)*p,y+(6-j)*p,z,p*.86,p*.86,p*.5);});return K;}
// dots after a drawing, such as a little figure from a game
const dots=(K,L,x,y,z,p)=>{L.forEach((r,j)=>[...r].forEach((c,k)=>{if(c!=' ')K.box(x+(k-r.length/2+.5)*p,y+(L.length-1-j)*p,z,p*.9,p*.9,p*.5);}));return K;};

// The 100 m dish of Effelsberg: a white bowl on a steel frame that turns on a ring of rails 64 m across
function dish(K){const W='#b4babb',E=.86,Y=50,lift=7,u=[0,sin(E),cos(E)],v=[0,-cos(E),sin(E)],M=(x,h,z)=>[x,Y+h*u[1]+z*v[1],h*u[2]+z*v[2]],deep=r=>lift+r*r/122;
 K.ink('#8f8f8a').made('concrete').lathe(0,0,[[35,-12],[35,1],[29,1],[29,-12]],44);K.ink('#6a6e70').made('steel',.6).lathe(0,0,[[32.6,1],[32.6,1.5],[31.4,1.5],[31.4,1]],44);
 // the bogies, and the two great triangles that carry the axis
 K.ink(W).made('paint');for(const x of[-1,1])for(const z of[-1,1])K.box(x*22.6,1.4,z*22.6,6,3,6);
 for(const x of[-1,1]){for(const z of[-1,1]){K.bar([x*22.6,4,z*22.6],[x*25,Y,0],2.6,2);K.bar([x*22.6,4,z*22.6],[-x*3,Y-14,0],1.5);K.bar([x*23.2,15,z*17],[x*23.2,15,0],.9).bar([x*23.9,28,z*10.8],[x*23.9,28,-z*10.8],.9).bar([x*23.2,15,z*17],[x*23.9,28,-z*10.8],.7);}K.bar([x*22.6,4,-22.6],[x*22.6,4,22.6],1.8).bar([-22.6,4,x*22.6],[22.6,4,x*22.6],1.8);K.box(x*25,Y-2.5,0,5,5,6);}
 K.bar([-27,Y,0],[27,Y,0],3.2);K.ink('#c9cdcd').box(0,2,0,18,9,14).box(0,11,0,10,5,9);
 K.at(M);
 // the toothed wheel below the axis, with its weights
 K.ink('#a5abac').made('paint');const A=[];for(let i=0;i<=16;i++){const a=(i/16-.5)*PI*1.05;A.push([0,-cos(a)*27,sin(a)*27]);}for(const x of[-1.6,1.6])K.path(A.map(p=>[x,p[1],p[2]]),1.5);for(let i=0;i<=16;i+=4)K.bar([0,0,0],A[i],1);K.ink('#9aa0a2').box(0,-31,0,9,6,11);
 // the bowl: a skin with a back and a front
 const R=[3,10,18,26,34,42,50],back=R.map(r=>[r,deep(r)-.9]),front=R.map(r=>[r,deep(r)]).reverse();K.ink('#a3a9aa').made('paint').lathe(0,0,back,44);K.ink('#c6cac8').lathe(0,0,[[50,deep(50)-.9],[50.5,deep(50)+.3],...front],44);K.ink('#b4babb').lathe(0,0,[[3.4,deep(3)-.2],[3.4,deep(3)+5],[0,deep(3)+5]],20);
 // ribs and hoops behind it
 K.ink('#aab0b1');for(let i=0;i<24;i++){const a=(i+.5)/24*2*PI,q=(r,h)=>[cos(a)*r,h,sin(a)*r];K.path([q(6,-1),q(22,deep(22)-7),q(37,deep(37)-5),q(50,deep(50)-.8)],.6);if(i%2)K.bar(q(22,deep(22)-7),q(34,deep(34)-.8),.45).bar(q(6,-1),q(20,deep(20)-.8),.45);else K.bar(q(25,0),q(37,deep(37)-5),.4);}
 for(const[r,h]of[[22,deep(22)-7],[37,deep(37)-5]]){const L=[];for(let i=0;i<=24;i++){const a=(i+.5)/24*2*PI;L.push([cos(a)*r,h,sin(a)*r]);}K.path(L,.55);}
 for(const x of[-1,1])for(const z of[-1,1])K.bar([x*25,0,0],[x*16,deep(22)-7,z*15],1.5);
 // four legs hold the cabin in the focus
 K.ink(W);const f=lift+31;for(const x of[-1,1])for(const z of[-1,1]){K.bar([x*19,deep(27),z*19],[x*2.4,f,z*2.4],1.1,.8);K.bar([x*13,lift+14,z*13],[x*9,f-7,z*9],.5);}K.lathe(0,0,[[3.4,f-2.5],[3.4,f+3],[2.4,f+4.5],[0,f+4.5]],20).ink('#b9bfc1').lathe(0,0,[[0,f-3.6],[3.2,f-2.5]],20);K.ink('#ff4030',1).box(0,f+4.5,0,.9,.9,.9);
 K.at(null);}
// the low house beside it, with a lit sign: a dish
function control(K){K.ink('#8f877a').made('stone',1.5).box(0,-5,0,9.2,5.1,6.2);K.ink('#e8e6df').made('concrete').box(0,.1,0,9,3.4,6);K.ink('#3b4a55').made('pane').box(1.2,1,3.06,5.2,1.7,.1);K.made('paint').ink('#26313a').box(0,3.5,0,9.8,.35,6.8).box(-2.9,.1,3.06,1.2,2.3,.1);K.ink('#ffcf70',1);dots(K,[' x   x ','  xxx  ','   x   ','   x   '],0,4.2,2.6,.34);}

// An arcade of neon and five cabinets, open to the square
function arcade(K){const D='#2b1240',H='#ff3d81',C='#46e6ff',S='#ffc04a';
 K.ink('#3a2150').made('paint').box(0,-.6,0,16.4,.72,11.4);K.ink('#4b2a66');for(let i=0;i<8;i++)for(let j=0;j<5;j++)if((i+j)%2)K.box(-7+i*2,.12,-4+j*2,2,.02,2);
 K.ink(D).box(0,0,-5.2,16,4.6,.3).box(-7.9,0,0,.3,4.6,10.6).box(7.9,0,0,.3,4.6,10.6).box(0,4.5,0,16.6,.4,11.4);K.ink('#1c0b2b').box(0,4.3,5.5,16.6,2.1,.5);for(const x of[-7.7,7.7])K.box(x,0,5.3,.7,4.4,.7);
 K.ink(H,1);word(K,'ARCADE',0,4.66,5.86,.215);for(const y of[4.38,6.36])K.box(0,y,5.8,16.5,.09,.09);for(const x of[-8.25,8.25])K.box(x,4.38,5.8,.09,2,.09);
 K.ink(C,1);for(const x of[-1,1]){K.box(x*7.3,.2,5.68,.1,4.1,.1);K.box(x*7.7,4.2,0,.08,.08,10);}K.box(0,4.2,-5,15.4,.08,.08);
 // a falling block and a snake on the roof
 K.ink(C,.9);dots(K,[' x ','xxx'],-5.6,6.7,4.9,.72);K.ink('#8fe04e',.9);dots(K,['xxx  xx','x x  x ','x xxxx '],4.9,6.7,4.9,.5);K.ink(H,1).box(7.5,7.9,4.9,.45,.45,.3);
 const cab=(x,z,s,a,b)=>{const c=cos(s),q=sin(s);K.at((u,y,w)=>[x+u*c+w*q,y,z-u*q+w*c]);K.ink(a).box(0,.12,0,1,1,1.05).box(0,1.1,-.22,1,1.15,.62).box(0,2.05,-.1,1,.36,.86);K.ink(b,1).box(0,1.25,.1,.8,.72,.05).box(0,2.12,.34,.86,.22,.05);K.ink('#15101c').box(0,1.1,.24,.96,.08,.5);K.ink('#ff3d3d',.6).box(-.22,1.18,.3,.07,.16,.07);K.ink(S,1).box(.12,1.18,.3,.09,.05,.09).box(.3,1.18,.26,.09,.05,.09);K.at(null);};
 const L=[['#d43a4e','#8fe04e'],['#2f63c9',C],['#d88a2b','#ffe08a'],['#3aa06a','#b6ff9a'],['#7d3fc4','#ff9ad0']];row(5,(u,i)=>cab(u*5.6,-4.3,0,...L[i]));for(const z of[-1.6,1.2]){cab(-7.1,z,PI/2,...L[(z>0)+1]);cab(7.1,z,-PI/2,...L[(z>0)+3]);}
 K.ink('#fff1d0',1);row(3,u=>K.box(u*4.6,4.36,-.4,1.8,.08,.4));}

// The start of a ski run: a hut, a ramp of snow with the gate on top, flags, skis and the first mast of the lift
function slope(K){const T='#7b4f2f',N='#f4f8fc',J='#e0262d',B='#1f5fd0';
 K.ink('#8b8478').made('stone',1.2).box(-7.5,-6,0,9.4,6.5,7.4);K.ink(T).made('paint').box(-7.5,.5,0,8.4,3,6.4);K.ink('#5f3a21');for(let i=0;i<5;i++)K.box(-7.5,.9+i*.6,0,8.56,.1,6.56);
 const g=(w,y,h,t,l)=>{for(const s of[-1,1])K.quad([-7.5+s*w,y,l],[-7.5+s*w,y,-l],[-7.5,y+h,-l],[-7.5,y+h,l]).quad([-7.5+s*w,y,-l],[-7.5+s*w,y,l],[-7.5,y+h,l],[-7.5,y+h,-l]);};K.ink(T);for(const z of[-3.2,3.2])K.tri([-11.7,3.5,z],[-3.3,3.5,z],[-7.5,6.3,z]).tri([-3.3,3.5,z],[-11.7,3.5,z],[-7.5,6.3,z]);K.ink('#4a2f1d');g(5.3,3.05,3.3,0,4.3);K.ink(N);g(5.35,3.3,3.4,0,4.35);
 K.ink('#ffdf9a',.9).made('pane').box(-9.3,1.3,3.24,1.5,1.3,.1).box(-5.4,1.3,3.24,1.5,1.3,.1).made('paint').ink('#3d2616').box(-7.4,.5,3.25,1.2,2.2,.1);
 // the ramp
 K.ink('#6b4a30');for(const x of[1,7.6])for(const z of[-6,-3.4,-.8])K.bar([x,-6,z],[x,3.6-(z+6)*.3,z],.32);K.ink(N);const y=z=>z<-4.6?4:max(.12,4*(1-(z+4.6)/13)**1.7),Z=[-7.4,-4.6,-2.6,-.6,1.6,4,6.4,8.4];for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i];K.quad([.6,y(a),a],[.6,y(b),b],[8,y(b),b],[8,y(a),a]);K.quad([.6,-5,a],[.6,-5,b],[.6,y(b),b],[.6,y(a),a]).quad([8,-5,b],[8,-5,a],[8,y(a),a],[8,y(b),b]);}K.quad([8,-5,-7.4],[.6,-5,-7.4],[.6,4,-7.4],[8,4,-7.4]).quad([.6,-5,8.4],[8,-5,8.4],[8,y(8.4),8.4],[.6,y(8.4),8.4]);
 // the gate
 K.ink(J).box(.9,4,-5,.4,4,.4).box(7.7,4,-5,.4,4,.4).box(4.3,7,-5,7.2,1.5,.45);K.ink('#ffffff',.8);word(K,'START',4.3,7.28,-4.72,.145);K.ink('#ffcf40',.8).box(3.5,4.9,-4.5,1.3,.08,.08);K.ink('#33383f').box(2.9,4,-4.5,.2,1,.2);
 // gates on the run, flags, and skis against the wall
 for(const[x,z,c]of[[2,1.4,J],[6.6,3.6,B],[2.2,6.4,J]]){K.ink(c);for(const d of[0,1])K.bar([x+d,y(z),z],[x+d,y(z)+1.7,z],.07);K.box(x+.5,y(z)+.9,z,1,.6,.04);}
 [[J,-12.6],['#ffffff',-13.9],[J,-15.2]].forEach(([c,x],i)=>{K.ink('#d9dde0').bar([x,-4,4],[x,6.6,4],.1);K.ink(c).box(x+.62,4.9,4,1.2,1.5,.05);});['#ffcf40',J,'#46c8ff','#8fe04e',B].forEach((c,i)=>K.ink(c).bar([-3.05,.2,-2.4+i*.55],[-3.25,2.2,-2.4+i*.55],.12));
 // the lift goes up behind it
 K.ink('#70787e').made('steel',.8).lathe(12.5,-8,[[.45,-6],[.3,9]],10).box(12.5,8.8,-8,4.4,.35,.4);for(const x of[10.5,14.5]){K.lathe(x,-8,[[.1,8.4],[.5,8.5],[.5,8.7],[0,8.8]],12);}}

export const PLACES=[
{id:'effelsberg',n:'Effelsberg Radio Telescope',a:50.52483,o:6.88361,r:20,hide:[54,54],solid:[[0,0,48,48]],foot:1,made:['paint'],f:dish,cc:'de',at:[50.52440,6.88185],short:'Effelsberg',
 s:'The 100 m dish near Bonn. Listen for pulsars and bursts.',go:'Go into the control room',door:[0,6],reach:9,
 also:{n:'Effelsberg control room',a:50.52468,o:6.88277,r:-28,hide:[7,6],solid:[[0,0,9,6]],foot:1,mute:1,made:['concrete'],f:control},back:'the telescope',
 games:[{t:'Lost in the Noise',s:'Find pulsars and radio bursts with Pip the raccoon',u:'/games/lost-in-the-noise/',i:'/games/app/icons/lost-in-the-noise.webp'},{t:'Pulsar simulator',s:'Tilt the magnet and watch where the pulse comes from',u:'/simulators/pulsar/',i:'/simulators/pulsar/magnetosphere.webp'}]},
{id:'arcade',n:'Bonn Arcade',a:50.73408,o:7.09955,r:90,hide:[11,8],solid:[[0,-5.2,16,.4],[-7.9,0,.4,10.6],[7.9,0,.4,10.6],[0,-4.3,12.6,1.2]],foot:1,made:['paint'],f:arcade,cc:'de',at:[50.73410,7.09888],square:1,short:'Bonn arcade',
 s:'Neon on Münsterplatz, with five machines.',ask:'Pick a machine',go:'Walk in',door:[0,3.4],reach:8,back:'Münsterplatz',
 games:[{t:'Snake',s:'The classic, in a sunny garden',u:'/games/snake/'},{t:'Tetris',s:'From sunrise into space',u:'/games/tetris/'},{t:'Multiball',s:'Pinball with uranium',u:'/games/multiball/'},{t:'Sokoban',s:'Push the crates home',u:'/games/Sokoban/'},{t:'Gravity duel',s:'Rockets that bend around planets',u:'/games/gravity-duel/'}]},
{id:'kitz',n:'Kitzbühel Ski Start',a:47.44165,o:12.38552,r:-60,hide:[17,13],solid:[[-7.5,0,8.4,6.4],[4.3,-1,7.4,12.5]],foot:1,made:['paint'],f:slope,cc:'at',at:[47.44160,12.38600],short:'Alpine ski slope',
 s:'Below the Hahnenkamm. Three ways down, two of them steep.',ask:'Pick a run',go:'Put on skis',door:[-2,12],reach:9,back:'Kitzbühel',
 games:[{t:'Val d’Aube',s:'Steep and fast: 409 m down through the village',u:'/games/powder-rush-test/',i:'doors/val-daube.webp',big:1},{t:'Col Bleu',s:'Steeper still: a slalom by night, with five jumps',u:'/games/powder-rush-test/?run=night',i:'doors/col-bleu.webp',big:1},{t:'Powder Rush',s:'The gentler one, with three courses',u:'/games/powder-rush/',big:1}]},
];
