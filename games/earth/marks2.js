// More famous landmarks (v47). Places, footprints and heights are taken from the map; the shapes are our own.
// Same rules as marks.js, which calls f(K) with an empty Shape: x to the right, z to the back, metres, +z is the front.
// far: seen from that much further away; foot is set for all: they stand at the middle height of the ground around them.
const {PI,sin,cos,hypot,sqrt,min,max,abs,floor}=Math,T2=2*PI;
const put=(a,o,x,z)=>({a:a-z/111319.5,o:o+x/(111319.5*cos(a*PI/180))}); // a place x metres east and z metres south of a, o
const rect=(w,d,x=0,z=0)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const poly=(n,r,x=0,z=0,ph=0)=>[...Array(n)].map((_,i)=>[x+cos(ph+i/n*T2)*r,z+sin(ph+i/n*T2)*r]);
const grow=(P,k)=>{const c=P.reduce((s,p)=>[s[0]+p[0]/P.length,s[1]+p[1]/P.length],[0,0]);return P.map(p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]);};
// a rectangle with a bay set back by e in the middle of its long sides, g wide
const notch=(w,d,g,e)=>[[-w/2,-d/2],[-g/2,-d/2],[-g/2,e-d/2],[g/2,e-d/2],[g/2,-d/2],[w/2,-d/2],[w/2,d/2],[g/2,d/2],[g/2,d/2-e],[-g/2,d/2-e],[-g/2,d/2],[-w/2,d/2]];
// walls over an outline, from y0 to y1; Q is the outline at the top. Outlines run like rect()
function prism(K,P,y0,y1,Q=P,cap=true){const n=P.length;let run=0;for(let i=0;i<n;i++){const j=(i+1)%n,a=P[i],b=P[j],c=Q[j],d=Q[i],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const w=n>14&&L<4?0:L,u=w?0:run;K.quad([b[0],y0,b[1]],[a[0],y0,a[1]],[d[0],y1,d[1]],[c[0],y1,c[1]],[[u+L,y0,w,y1],[u,y0,w,y1],[u,y1,w,y1],[u+L,y1,w,y1]]);run+=L;}
 if(cap){const m=Q.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n];K.tri([m[0],y1,m[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]);}}return K;}
// a closed skin f(u,v), u once around, v from the bottom up, with soft shading; len: how far around it is, for windows
function skin(K,f,nu,nv,len=20){const N=(u,v)=>{v=min(.985,max(.015,v));const e=1e-3,a=f(u+e,v),b=f(u-e,v),c=f(u,min(1,v+e)),d=f(u,max(0,v-e)),t=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],w=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],q=[w[1]*t[2]-w[2]*t[1],w[2]*t[0]-w[0]*t[2],w[0]*t[1]-w[1]*t[0]],l=hypot(...q)||1;return q.map(x=>x/l);};
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=[[i+1,j],[i,j],[i,j+1],[i+1,j+1]].map(([a,b])=>[a/nu,b/nv]),P=c.map(q=>f(...q));K.face(P,c.map(q=>N(...q)),c.map((q,k)=>[q[0]*len,P[k][1],0,0]));}return K;}
// a gabled roof with its two end walls; along z, or along x with side
function gable(K,x,z,w,l,y,h,side=false,ink=null){const q=(a,b,t)=>side?[x+b,t,z-a]:[x+a,t,z+b],W=w/2,L=l/2;K.quad(q(-W,L,y),q(0,L,y+h),q(0,-L,y+h),q(-W,-L,y)).quad(q(W,-L,y),q(0,-L,y+h),q(0,L,y+h),q(W,L,y));if(ink)ink();return K.tri(q(-W,L,y),q(W,L,y),q(0,L,y+h)).tri(q(W,-L,y),q(-W,-L,y),q(0,-L,y+h));}
const col=(K,x,z,y,h,r)=>K.lathe(x,z,[[r*1.25,y],[r*1.25,y+h*.03],[r,y+h*.05],[r*.84,y+h*.92],[r*1.25,y+h*.96],[r*1.25,y+h]],9);
const row=(K,n,f)=>{for(let i=0;i<n;i++)f(n>1?i/(n-1)*2-1:0,i);return K;};
const around=(n,f)=>{for(let i=0;i<n;i++)f(cos(i/n*T2),sin(i/n*T2),i/n*T2);};
// a ball
const ball=(K,x,y,z,r,sy=1)=>K.lathe(x,z,[...Array(9)].map((_,i)=>[max(0,sin(i/8*PI)*r),y-cos(i/8*PI)*r*sy]),14);
// one flat round window with spokes, facing z
const rose=(K,x,y,z,r,s=1)=>{for(let i=0;i<20;i++){const a=i/20*T2,b=(i+1)/20*T2;const A=[x,y,z],B=[x+cos(a)*r,y+sin(a)*r,z],C=[x+cos(b)*r,y+sin(b)*r,z];s>0?K.tri(A,B,C):K.tri(A,C,B);}return K;};

// a round limb through the points [x,y,z,r]
const limb=(K,L,n=16)=>{const m=L.length-1,at=v=>{const i=min(m-1,floor(v*m)),t=v*m-i,a=L[max(0,i-1)],b=L[i],c=L[i+1],d=L[min(m,i+2)];return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t));};
 return skin(K,(u,v)=>{const p=at(v),e=.02,a=at(max(0,v-e)),b=at(min(.9999,v+e)),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d)||1,w=d.map(x=>x/l),s=hypot(w[0],w[1])||1,X=[w[1]/s,-w[0]/s,0],Y=[w[1]*X[2]-w[2]*X[1],w[2]*X[0]-w[0]*X[2],w[0]*X[1]-w[1]*X[0]],c=cos(u*T2)*p[3],q=-sin(u*T2)*p[3];return[0,1,2].map(k=>p[k]+X[k]*c+Y[k]*q);},n,m*4,6);};

export const MORE=[
{n:'Empire State Building',...put(40.74844,-73.98566,-.4,1),r:29.1,made:['bays'],hide:[62,28],solid:[[0,0,129,57]],f(K){const w='#cdc3b2';
 K.ink(w).made('bays');prism(K,rect(129,57),0,19);K.made('stone',1.4);prism(K,rect(130,58),17.6,19.2);prism(K,rect(129.6,57.6),5.6,6.6);
 K.made('bays');prism(K,notch(94.2,50.4,28,5),19,75);prism(K,notch(71.3,50.4,28,5),75,90);prism(K,notch(67.9,31,20,1),90,115);prism(K,notch(55.9,41.5,18,6.2),90,255);prism(K,notch(51.9,37.6,20,4.6),255,290);
 K.ink('#ded6c8',.3).made('bays',.9);prism(K,rect(45.4,29.1),290,310);prism(K,rect(43.4,26.9),310,320);prism(K,rect(37.3,20.9),320,331);
 // the mooring mast: four winged piers around a shaft of glass, and the dome of the 102nd floor
 K.ink('#e8eef2',.7).made('pane').lathe(0,0,[[5.4,331],[5.4,367]],16);K.ink('#cfd5d8',.45).made('steel',.6);for(const s of[-1,1])K.box(s*5.4,331,0,3.4,36,5,1.4,4).box(0,331,s*5.4,5,36,3.4,4,1.4);
 for(const s of[-1,1])for(const t of[-1,1])K.box(s*4.1,331,t*4.1,1.1,35,1.1);
 K.lathe(0,0,[[6.3,366],[6.6,368],[6.6,372],[5.9,373],[5.6,376.5],[4.2,379.5],[2.2,381]],20).ink('#ffe9c0',.8).made('pane').lathe(0,0,[[6.68,368.8],[6.68,371.4]],20);K.ink('#b9bfc4',.2).made('steel').lathe(0,0,[[1.9,381],[1.7,396],[1.1,398],[1,418],[.5,420],[.4,443]],8);for(let y=384;y<416;y+=5)K.box(0,y,0,4.2,.5,4.2);
 // the entrance on Fifth Avenue
 K.ink('#ffe2a8',.8).made('pane').box(64.7,0,0,.8,15,8);K.ink('#d9d0c0').made('stone',1.4);for(const z of[-5.6,-1.6,1.6,5.6])K.box(65.2,0,z,1.3,17,1.2);}},

{n:'Flatiron Building',...put(40.74106,-73.9897,0,0),r:0,made:['rows'],hide:[17,17],solid:[[13,-17,6,17],[7,0,14,17],[-1,17,24,18]],f(K){const P=[[-13.2,21.8],[-14.6,18.7],[9.8,-25.2],[11.2,-26.4],[13,-26.8],[15.4,-25.9],[16.6,-23],[10.8,31.8],[9.8,32.7],[8,33.6]],G=k=>grow(P,k),c='#cbb896';
 K.ink('#cfc4ae').made('rows',1.15);prism(K,P,0,15.6);K.ink(c).made('rows');prism(K,G(.985),15.6,70.2);K.ink('#d3c2a2').made('rows',1.2);prism(K,G(.992),70.2,82);
 K.made('stone',1.2);for(const[y,h,k]of[[4.9,.8,1.012],[14.8,1.1,1.02],[27,.5,1],[69.6,.9,1.012],[81.6,1,1.02],[82.6,1.1,1.055],[83.7,1.2,1.085],[84.9,.6,1.1]])prism(K,G(k),y,y+h);prism(K,G(.985),85.5,87.4);
 // brackets below the great cornice, bay windows on both long sides, and the little shop at the tip
 for(let i=1;i<3;i++);const side=(a,b,n,f)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];for(let i=0;i<n;i++){const t=(i+.5)/n;f(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,u);}};
 for(const[a,b,n]of[[P[1],P[2],26],[P[6],P[7],28],[P[9],P[0],12]])side(a,b,n,(x,z,u)=>K.bar([x,81.4,z],[x+u[1]*1.1,83.6,z-u[0]*1.1],.55));
 K.ink('#c4b08c').made('rows',.8);for(const[a,b]of[[P[1],P[2]],[P[6],P[7]]])side(a,b,4,(x,z,u)=>{const q=(s,o)=>[x+u[0]*s+u[1]*o,z+u[1]*s-u[0]*o];if(hypot(x-13,z+26)>9)prism(K,[q(-2.6,-.4),q(-1.7,.85),q(1.7,.85),q(2.6,-.4)],27.5,69.4);});
 K.ink('#2f2a28').made('pane');prism(K,poly(14,3.1,13.2,-27.2),0,4.2);K.ink('#8f7f66').made('stone');prism(K,poly(14,3.5,13.2,-27.2),4.2,4.9);}},

{n:'Chrysler Building',...put(40.75165,-73.97535,1.5,5.3),r:29.1,made:['bays',.8],hide:[31,31],solid:[[0,0,61,60]],f(K){const w='#c4c1ba',n4=(a,e)=>[[-a+e,-a],[a-e,-a],[a-e,-a+e],[a,-a+e],[a,a-e],[a-e,a-e],[a-e,a],[-a+e,a],[-a+e,a-e],[-a,a-e],[-a,-a+e],[-a+e,-a+e]];
 K.ink('#4a4744').made('stone',1.6);prism(K,rect(61.6,60.6),0,5);K.ink(w).made('rows',1.1);prism(K,rect(61,60),5,16);K.made('bays',.8);for(const s of[-1,1])prism(K,rect(61,18.8,0,s*20.6),16,50);prism(K,rect(44,42),16,72);prism(K,rect(47,31),50,82);prism(K,rect(38,34),72,99);
 prism(K,n4(16.4,3.4),99,199);
 // darker brick up the corners, hub caps and winged radiator caps at the 31st floor, eagles at the 61st
 K.ink('#77736d').made('stone');for(const s of[-1,1])for(const t of[-1,1])K.box(s*12.4,99,t*12.4,1.5,100,1.5);prism(K,n4(16.6,3.4),100,101.4);prism(K,n4(16.7,3.4),196,198);
 K.ink('#d5dadd',.1).made('steel',.5);for(const s of[-1,1])for(const t of[-1,1]){const d=.7071;K.bar([s*15,101,t*15],[s*(15+4*d),103,t*(15+4*d)],1.7,.7);K.bar([s*12.6,196.6,t*12.6],[s*18.4,198.2,t*18.4],2.6,.8).bar([s*17.2,197.9,t*17.2],[s*17.9,200.2,t*17.9],1.1,.6);}
 K.ink('#c3cbd0',.12).made('steel',.45);prism(K,rect(23.6,23.6),199,212);K.ink(w).made('bays',.62);for(const t of[0,1])prism(K,t?rect(14,25.7):rect(25.7,14),199,217);
 // the crown: seven pairs of crossing vaults, each narrower and taller than the one before, with triangular windows
 const A=7,V=i=>({w:12.3-i*1.62,d:12.6-i*1.62,t:235+i*7.3,y:205+i*6});
 for(let i=0;i<A;i++){const v=V(i),n=16,at=s=>v.t-(v.t-v.y)*abs(s)**2.3,q=(a,b,y,t)=>t?[b,y,-a]:[a,y,b];for(const t of[0,1]){K.ink('#ccd3d8',.16).made('steel',.45);
   for(let k=0;k<n;k++){const a=k/n*2-1,b=(k+1)/n*2-1,ya=at(a),yb=at(b);for(const s of[-1,1]){const F=[q(a*v.w,s*v.d,v.y-3,t),q(b*v.w,s*v.d,v.y-3,t),q(b*v.w,s*v.d,yb,t),q(a*v.w,s*v.d,ya,t)];s>0?K.quad(...F):K.quad(F[1],F[0],F[3],F[2]);}K.quad(q(a*v.w,v.d,ya,t),q(b*v.w,v.d,yb,t),q(b*v.w,-v.d,yb,t),q(a*v.w,-v.d,ya,t));}
   const m=i>5?1:i>3?3:5;K.ink('#fff0cf',1).made('paint');for(const s of[-1,1])row(K,m,(u)=>{const x=u*.66,r=i<6?1.5-i*.12:1,yb=v.t-(v.t-v.y)*abs(x*1.0)**2.3-(i<6?5.6-i*.25:6),lean=u*.55,X=x*v.w,c=cos(lean),e=sin(lean),R=(p,h)=>q(X+p*c+h*e,s*(v.d+.12),yb+h*c-p*e,t),B=[R(-r*.75,0),R(r*.75,0),R(0,r*2.3)];s>0?K.tri(...B):K.tri(B[1],B[0],B[2]);});}}
 K.ink('#d5dbdf',.25).made('steel',.4).lathe(0,0,[[2.6,268],[2.2,281],[1.3,292],[.6,306],[.15,319]],8);}},

{n:'One World Trade Center',...put(40.71274,-74.01338,16.1,-28.9),r:27.4,made:['glass',1],hide:[35,35],solid:[[0,0,63,63]],f(K){const b=31.2,y0=57,y1=417,B=[[-b,-b],[b,-b],[b,b],[-b,b]],m=31.2,Q=[[0,-m],[m,0],[0,m],[-m,0]];K.ink('#c3d3dc',.1).made('glass',.7);prism(K,B,0,y0,B,false);K.ink('#8fb4cb',.1).made('glass');
 for(let i=0;i<4;i++){const a=B[i],c=B[(i+1)%4],t=Q[i],s=Q[(i+1)%4],H=y1-y0;K.tri([c[0],y0,c[1]],[a[0],y0,a[1]],[t[0],y1,t[1]],[[2*b,y0,0,0],[0,y0,0,0],[b,y1,0,0]]);K.tri([c[0],y0,c[1]],[t[0],y1,t[1]],[s[0],y1,s[1]],[[22,y0,0,0],[0,y1,0,0],[44,y1,0,0]]);}
 K.ink('#dfe7ec',.25).made('steel',.5);for(let i=0;i<4;i++){const a=B[i],t=Q[i],s=Q[(i+3)%4];K.bar([a[0],0,a[1]],[a[0],y0,a[1]],.7).bar([a[0],y0,a[1]],[t[0],y1,t[1]],.7).bar([a[0],y0,a[1]],[s[0],y1,s[1]],.7).bar([t[0],y1,t[1]],[Q[(i+1)%4][0],y1,Q[(i+1)%4][1]],1);}
 K.ink('#66737c').made('concrete');prism(K,Q,416,417);K.ink('#e4eaee',.5).made('steel',.6);for(const y of[420,426,432])K.lathe(0,0,[[19.4,y],[19.4,y+1]],28);around(12,(c,s)=>K.bar([c*19.4,417,s*19.4],[c*19.4,433,s*19.4],.4));
 K.ink('#e9eef1',.6).made('paint').lathe(0,0,[[2.4,417],[2,470],[1.4,500],[.9,530],[.3,541]],10);for(let i=0;i<8;i++){const a=i/8*T2;K.bar([cos(a)*19,420,sin(a)*19],[cos(a)*1.8,484,sin(a)*1.8],.2);}K.ink('#ff5a4a',1).lathe(0,0,[[.9,538],[.9,540]],8);}},

{n:'Statue of Liberty',...put(40.68925,-74.0445,-2.6,-.2),r:-33.4,made:['stone',1.5],far:1500,hide:[49,49],solid:[[0,0,66,66]],f(K){const S=[];for(let i=0;i<22;i++){const a=(i+.5)/22*T2,r=i%2?35:48;S.push([cos(a)*r,sin(a)*r]);}
 K.ink('#a8977f').made('stone',1.6);prism(K,S,-12,6.5);prism(K,grow(S,1.012),6.5,7.4);K.ink('#c6b79f').made('stone',1.5).lathe(0,0,[[21,7.4],[13.4,17]],4,true).lathe(0,0,[[13.1,17],[12.4,19],[10,19.4],[9.7,26],[10.4,26.2],[10.4,27.4],[9.4,27.5],[8.3,41],[9.3,41.6],[9.3,43],[8.3,43.1],[7.8,46],[7.2,47]],4,true);
 K.ink('#3a3833').made('pane');for(const s of[-1,1]){for(let i=-1;i<2;i++)K.box(i*3.6,30,s*8.9,2,8,1).box(s*8.9,30,i*3.6,1,8,2);}K.ink('#c6b79f').made('stone',1.5);for(const s of[-1,1])for(const t of[-1.8,1.8,5.4,-5.4])K.lathe(t,s*9.5,[[.6,29.5],[.5,38.6]],8).lathe(s*9.5,t,[[.6,29.5],[.5,38.6]],8);
 const G='#79ab98';K.ink(G,.22).made('paint');
 // the robe: long folds that gather at the waist, and the cloak across it from her left shoulder
 const Y=47,H=27.5,R=[[5.1,0],[4.8,.1],[4.4,.3],[4.15,.5],[4,.62],[3.95,.74],[3.7,.86],[3,.94],[1.5,1]],rad=v=>{for(let i=1;i<R.length;i++)if(v<=R[i][1]){const t=(v-R[i-1][1])/(R[i][1]-R[i-1][1]);return R[i-1][0]+(R[i][0]-R[i-1][0])*t;}return 1.5;};
 skin(K,(u,v)=>{const a=u*T2,lean=v*.5,r=rad(min(1,max(0,v))),k=1-min(1,v*1.05)**3,f=.34*k*sin(a*11+sin(a*3)*1.3+v*2.5)+.2*k*sin(a*17+v*4),d=v*1.4-.5-.32*cos(a+.7),cl=.42*max(0,1-abs(d)*5)*(v<.95?1:0)+.2*(d>0&&v<.9?1:0);return[cos(a)*(r+f+cl),Y+v*H,sin(a)*(r*.82+f+cl)+lean];},84,40,30);
 // head, hair and crown with its seven rays
 const g=()=>K.ink(G,.22).made('paint'),bump=(x,y,a,b)=>Math.exp(-((x/a)**2)-((y/b)**2));K.lathe(0,.55,[[2.3,73.6],[1.45,74.6],[1.25,76.8]],14);
 skin(K,(u,v)=>{const a=u*T2,y=(v-.5)*2,s=sqrt(max(0,1-y*y)),x=cos(a)*s*1.62*(y<0?1-.16*y*y:1),f=sin(a),z=f*s*1.95;let o=0;if(f>0)o=.55*bump(x,y+.02,.26,.2)+.16*bump(x,y-.2,.2,.3)-.26*(bump(x-.62,y-.17,.34,.13)+bump(x+.62,y-.17,.34,.13))+.17*bump(x,y+.4,.42,.07)+.15*bump(x,y+.52,.36,.06)+.22*bump(x,y+.78,.5,.16);return[x,78.2+y*2.55,.85+z+o];},40,36,8);
 skin(K,(u,v)=>{const a=u*T2,y=(v-.5)*2,s=sqrt(max(0,1-y*y)),f=sin(a),k=1+.05*sin(a*14+y*3),h=f>.25?max(0,1-(f-.25)*1.6):1;return[cos(a)*s*2.1*k,78.7+y*2.1,.35+f*s*(f>0?1.5*h:2.15)*k];},48,20,8);limb(K,[[0,78,-1.6,1],[0,76.6,-1.9,.85],[0,74.6,-1.5,.6]],10);
 K.lathe(0,.5,[[2.3,79.7],[2.55,80.1],[2.7,81.2],[2.35,81.3],[2.2,80.6]],28);K.ink('#ffe6a6',1).made('paint');row(K,11,u=>K.box(sin(u*1.25)*2.66,80.4,.5+cos(u*1.25)*2.66,.3,.5,.12));g();row(K,7,u=>{const a=u*1.5,c=cos(a),s=sin(a);K.bar([s*2.2,80.9+c*.7,.5],[s*5.4,81.9+c*3.9,.1],.5,.1);});
 // the right arm with the torch, its sleeve fallen back to the shoulder
 limb(K,[[-1.6,70.6,.3,2],[-3.1,72.6,.4,1.75],[-4.1,75.6,.6,1.45],[-4.5,77.2,.7,1.35]]);limb(K,[[-4.2,76.2,.6,.95],[-4.8,79.6,.9,.85],[-5.1,82.8,1,.62],[-5.2,85,1,.5]]);ball(K,-5.2,85.6,1,.72,1.15);K.lathe(-5.2,1,[[.3,83.6],[.42,87],[1,87.8],[1.75,88.3],[1.75,89.2],[1.5,89.2],[.8,89.3]],14).ink('#e8b23c',1).made('gold').lathe(-5.2,1,[[.7,89.3],[1.1,90.2],[1,91],[.55,92.1],[0,93.2]],14);
 // the left arm with the tablet
 g();limb(K,[[1.6,71,.3,2],[3.4,69.8,.6,1.75],[4.3,67.2,1.2,1.5],[4.1,65.9,2.4,1.2],[3.4,65.8,3.6,.75]]);ball(K,3,65.9,4,.7);K.at((x,y,z)=>{const c=cos(.5),s=sin(.5),b=(y-65)*.16;return[4.3+x*c+z*s-b*.4,y,4-x*s+z*c-b];}).box(0,65,0,4,7,.75).at(null);
 K.box(0,46.9,.4,11.4,.9,10);}},

{n:'Burj Khalifa',...put(25.1972,55.27437,-21.4,-1.5),r:0,made:['glass',1],hide:[70,70],solid:[[0,0,44,44],...[[-23.5],[95.6],[216.4]].map(([a])=>[cos(a*PI/180)*36,sin(a*PI/180)*36,24,24])],f(K){
 // three wings around a core, each stepping back in turn as the tower rises
 const W=[[-23.5,[[59,35],[50,105],[41,200],[32,315],[23.5,460],[17,560]]],[95.6,[[58,35],[49,130],[40,235],[31,360],[22,520],[16,580]]],[216.4,[[60,70],[50,70],[45.5,160],[36,270],[27,405],[18,545]]]],wing=(a,r,w)=>{const c=cos(a),s=sin(a),P=[[0,-w],[r-w,-w],[r-w*.45,-w*.82],[r-w*.1,-w*.42],[r,0],[r-w*.1,w*.42],[r-w*.45,w*.82],[r-w,w],[0,w]];return P.map(([x,z])=>[x*c-z*s,x*s+z*c]);};
 for(const[a,L]of W){let y=0;const t=a*PI/180;L.forEach(([r,h],i)=>{if(h<=y)return;const w=8.2-i*.35;K.ink('#a9bcc8',.12).made('glass',.95);prism(K,wing(t,r,w),y,h);K.ink('#dfe6ea',.3).made('steel',.5);prism(K,wing(t,r+.3,w+.3),h-2.2,h+1.2);K.bar([cos(t)*(r+.3),y,sin(t)*(r+.3)],[cos(t)*(r+.3),h+7,sin(t)*(r+.3)],.7,.35);y=h;});}
 K.ink('#a9bcc8',.12).made('glass',.95);prism(K,poly(12,13.5),0,585);prism(K,poly(12,10.5),585,645);prism(K,poly(12,8),645,700);K.ink('#d5dde2',.35).made('steel',.6);for(const[r,y]of[[13.9,583],[10.9,643],[8.4,698]])prism(K,poly(12,r),y,y+3);
 for(const y of[72,152,288,414,508]){K.ink('#69757d').made('steel',.4);prism(K,poly(12,13.8),y,y+5);}
 K.ink('#dce3e7',.6).made('steel',.6).lathe(0,0,[[5.4,700],[5,735],[3.4,737],[3,770],[1.7,772],[1.2,805],[.3,829.8]],12);K.ink('#ff5a4a',1).made('paint').lathe(0,0,[[.7,826],[.7,828]],6);
 K.ink('#c9bca6').made('stone',1.6);for(const[a]of W)prism(K,wing(a*PI/180,64,14),0,8);}},

{n:'Petronas Towers',...put(3.15785,101.71165,15.75,-7.75),r:-40.7,made:['bands'],hide:[86,56],solid:[[-53.6,0,50,50],[53.6,0,50,50],[-48.5,-43,20,20],[48.5,-43,20,20]],f(K){const c='#c3ccd1',star=(R,x)=>{const P=[];for(let i=0;i<8;i++)for(const[a,k]of[[0,1],[13,.83],[17,.885],[22.5,.91],[28,.885],[32,.83]]){const t=(i*45+6.5+a)*PI/180;P.push([x+cos(t)*R*k,sin(t)*R*k]);}return P;};
 for(const s of[-1,1]){const x=s*53.6;let y=0;for(const[R,h]of[[29,240],[27.2,295],[24,325],[19.2,355],[12.7,370]]){K.ink(c,.16).made('bands');prism(K,star(R,x),y,h);K.ink('#e3e9ec',.45).made('steel',.6);prism(K,star(R*1.02,x),h-3,h-.6);y=h;}
  K.ink(c,.4).made('steel',.6).lathe(x,0,[[7.8,370],[7.6,380],[5.9,380.5],[5.6,390],[3.8,391],[3.2,401],[1.7,412]],20).lathe(x,0,[[1.2,412],[.9,430],[.3,451.9]],8);for(let i=0;i<7;i++)K.lathe(x,0,[[2.5-i*.2,417+i*3],[2.5-i*.2,417.8+i*3]],12);ball(K,x,440,0,1.6);
  K.ink(c,.16).made('bands');prism(K,poly(20,11,s*48.5,-43),0,178);prism(K,rect(18,20,s*50,-28),0,170);K.ink('#e3e9ec',.45).made('steel',.6).lathe(s*48.5,-43,[[11.3,176],[11.3,178],[8,180],[8,185],[0,187]],20);}
 K.ink('#dfe6ea',.5).made('steel',.5).box(0,169,2.5,62,1,6).box(0,173.4,2.5,62,.8,6).box(0,178,2.5,62,1,6);K.ink('#8fa6b4',.6).made('pane').box(0,170,2.5,60,8,5);K.ink('#dfe6ea',.4).made('steel',.5);for(const s of[-1,1])for(const z of[1,4])K.bar([0,169,z],[s*25,127,z],1.5);ball(K,0,168,2.5,1.8);}},

{n:'Notre-Dame',...put(48.85297,2.34994,-6.8,-5.9),r:114.6,made:['gothic',.95],hide:[43,66],solid:[[0,2,40,112],[0,-8.4,50,15]],f(K){const w='#cbbd9f',lead=()=>K.ink('#6a7476').made('lead'),wall=()=>K.ink(w).made('gothic',.95);
 wall().box(0,0,-3,41,11,100).box(0,11,-3,30,11,96).box(0,22,-3,13.6,11,92).box(0,0,-8.4,48.5,33,14);K.lathe(0,-50,[[20.5,0],[20.5,11]],20).lathe(0,-50,[[14,11],[14,22]],20).lathe(0,-49,[[6.8,22],[6.8,33]],20);
 lead();gable(K,0,-3,15,92,33,11.5);gable(K,0,-8.4,15,48,33,11.5,true);K.lathe(0,-49,[[7.4,33],[0,44.5]],20);for(const s of[-1,1])K.quad([s*15,22.2,45],[s*15,22.2,-50],[s*6.8,24.5,-50],[s*6.8,24.5,45]).quad([s*20.5,11.2,45],[s*20.5,11.2,-50],[s*15,13.5,-50],[s*15,13.5,45]);
 // buttresses and their flying arches, also around the choir
 K.ink(w).made('stone');for(let z=-46;z<44;z+=6.6)if(abs(z+8.4)>9)for(const s of[-1,1])K.box(s*21.5,0,z,3,21,1.4).lathe(s*21.5,z,[[1,21],[0,26]],4,true).bar([s*21,19,z],[s*13,25.6,z],1).bar([s*13,25.6,z],[s*7,29.5,z],1);
 for(let i=0;i<7;i++){const a=PI+(i+.5)/7*PI,c=cos(a),s=sin(a);K.box(c*22,0,-50+s*22,1.8,20,1.8).lathe(c*22,-50+s*22,[[1,20],[0,25]],4,true).bar([c*21.5,18,-50+s*21.5],[c*7,29,-50+s*7],1);}
 // the west front: three storeys, two towers
 wall().box(0,0,53,41,46,15.5);for(const s of[-1,1]){K.box(s*13.6,46,53,13.4,23,13.4);K.ink('#0d0c0f').made('paint');for(const o of[-2.7,2.7])for(const f of[-1,1])K.box(s*13.6+o,48.5,53+f*6.75,2.3,15,.2).box(s*13.6+f*6.75,48.5,53+o,.2,15,2.3);wall();K.made('stone');for(const a of[-1,1])for(const b of[-1,1])K.box(s*13.6+a*6.7,0,53+b*7.4,2,68,2);K.box(s*13.6,67.6,53,15.4,1.4,15.4);lead().box(s*13.6,69,53,11,1.6,11,2,2);wall();}
 K.ink('#d3c6a9').made('stone').box(0,18.4,60.9,42,4.6,.9).box(0,34.5,60.9,42,.9,1.2).box(0,45.2,60.8,42,1.2,1.4);for(let x=-19;x<20;x+=1.36)K.box(x,19.2,61.5,.55,3.2,.5);for(let x=-20;x<21;x+=2)K.box(x,36,61.3,.35,9,.35);
 const door=(x,a,h)=>{K.ink('#b9ab8d').made('stone').arch(x,0,60.9,a+3,h+3.5,1.2,a,h-a*.5);K.ink('#241c18').made('pane').box(x,0,60.6,a,h,.3);K.ink('#b9ab8d').made('stone').box(x,h*.55,60.9,a,h*.32,.3);};door(0,6,11.5);door(-13.6,5,10);door(13.6,5,10);
 K.ink('#1d2136',.5).made('pane');rose(K,0,28.8,60.95,4.9);for(const s of[-1,1]){const x=s*24.4;for(let i=0;i<20;i++){const a=i/20*T2,b=(i+1)/20*T2,A=[x,24,-8.4],B=[x,24+sin(a)*6.2,-8.4-s*cos(a)*6.2],C=[x,24+sin(b)*6.2,-8.4-s*cos(b)*6.2];K.tri(A,B,C);}}
 K.ink('#d3c6a9').made('stone');around(16,(c,s)=>K.bar([0,28.8,61.05],[c*4.8,28.8+s*4.8,61.05],.22));for(let i=0;i<24;i++){const a=i/24*T2,b=(i+1)/24*T2;for(const r of[2.2,4.9])K.bar([cos(a)*r,28.8+sin(a)*r,61.05],[cos(b)*r,28.8+sin(b)*r,61.05],r>3?.5:.25);}
 for(const x of[-13.6,13.6]){K.ink('#0d0c0f').made('paint');for(const o of[-1.6,1.6])K.box(x+o,25,60.85,2.2,7,.2);}
 // the spire, back since 2024
 lead().lathe(0,-8.4,[[3.6,42],[3,50],[3.3,50.5],[2.6,60],[2.8,60.4],[1.5,72],[0,95.5]],8);around(8,(c,s)=>K.lathe(c*3.2,-8.4+s*3.2,[[.4,50],[.35,57],[0,61]],4));K.ink('#d8ab45',.3).made('gold').lathe(0,-8.4,[[.35,95],[.2,97]],6);}},

{n:'St Paul’s Cathedral',...put(51.5138,-.0984,6.2,1.5),r:83.9,made:['stone',1.1],hide:[40,90],solid:[[0,5,38,150],[0,0,74,18]],f(K){const w='#d6cfbf',lead=()=>K.ink('#7e8b90').made('lead'),st=()=>K.ink(w).made('stone',1.1),win=()=>K.ink('#1b1c22').made('pane');
 st().box(0,0,-3,37,29,132).box(0,0,0,74.4,29,16).box(0,0,0,48,33,48).box(0,0,70,54,29,16).lathe(0,-66,[[8,0],[8,29]],20);K.box(0,28,-3,38.4,1.4,133).box(0,28,0,75.4,1.4,17.4).box(0,28,70,55,1.4,17);win();for(const s of[-1,1])for(let z=-62;z<62;z+=7.4)if(abs(z)>12)K.box(s*18.6,5,z,.3,6.5,2.6).box(s*18.6,17,z,.3,7,2.6);
 st();for(const s of[-1,1])for(let z=-65.7;z<62;z+=7.4)if(abs(z)>10)K.box(s*18.8,1,z,.8,27,1.7);
 lead();gable(K,0,-3,15,124,29.4,5);gable(K,0,0,15,74,29.4,5,true);
 // porches at both ends of the transept, and the two-storeyed west front
 st();for(const s of[-1,1]){K.lathe(s*37,0,[[7.2,0],[7.2,1.5]],20);for(let i=-2;i<3;i++){const a=i*.62;col(K,s*(37+cos(a)*6),sin(a)*6,1.5,13,.7);}K.lathe(s*37,0,[[7,14.5],[7,16.5],[0,18]],20);}
 K.box(0,0,81,30,1.6,9);for(const x of[-12.4,-10,-5.8,-3.4,3.4,5.8,10,12.4])col(K,x,82.5,1.6,12.4,.75);K.box(0,14,81.4,29,2,6);for(const x of[-8,-5.8,-3,3,5.8,8])col(K,x,82.5,16,10.4,.68);K.box(0,26.4,81.4,21,1.8,6);gable(K,0,81.4,22,6,28.2,5.6);
 for(const s of[-1,1]){const x=s*20.3;st().box(x,0,77.4,13.6,41,13.6).box(x,28,77.4,14.8,1.2,14.8).box(x,40.4,77.4,14.8,1.2,14.8);around(8,(c,q)=>col(K,x+c*4.6,77.4+q*4.6,41.6,9.6,.6));K.lathe(x,77.4,[[3.6,41.6],[3.6,51]],16).lathe(x,77.4,[[5.4,51],[5.4,52.2],[3.4,52.4],[3.2,57],[3.6,57.2]],16);lead().lathe(x,77.4,[[3.4,57.2],[3,60],[1.5,62.4],[.8,65],[0,66.6]],14).ink('#d8ab45',.3).made('gold').lathe(x,77.4,[[.6,66],[.8,67],[0,68]],8);win().box(x,31,77.4+6.85,4,6.5,.2).box(x+s*6.85,31,77.4,.2,6.5,4);}
 // the drum with its ring of columns, the dome, the lantern
 st().lathe(0,0,[[20.6,33],[20.6,41.5],[21,41.6],[21,42.8]],28).lathe(0,0,[[16,42.8],[16,54]],28);win();around(32,(c,s,a)=>{if(floor(a/T2*32+.5)%4)K.bar([c*16.05,45,s*16.05],[c*16.05,51.5,s*16.05],1.5);});st();around(32,(c,s)=>col(K,c*19.2,s*19.2,42.8,11,.72));
 K.lathe(0,0,[[20.4,53.8],[20.6,56],[16.6,56.1],[16.4,62.6],[17,62.8],[17,64]],28);win();around(16,(c,s)=>K.bar([c*16.5,57.6,s*16.5],[c*16.5,61,s*16.5],1.3));lead();const D=[];for(let i=0;i<=10;i++){const t=i/10*1.36;D.push([16*cos(t),64+20.2*sin(t)]);}K.lathe(0,0,D,28);around(32,(c,s)=>{for(let i=1;i<10;i++)K.bar([c*D[i-1][0],D[i-1][1],s*D[i-1][0]],[c*D[i][0],D[i][1],s*D[i][0]],.36);});
 st().lathe(0,0,[[4.2,83.6],[4.2,85],[2.8,85],[2.8,94.4],[3.6,94.6],[3.6,95.6],[2.2,96],[2,99]],16);around(8,(c,s)=>K.lathe(c*3.5,s*3.5,[[.35,85],[.3,94.5]],6));lead().dome(0,99,0,2.2,3.4,14);K.ink('#e2b040',.6).made('gold');ball(K,0,104,0,1.3);K.box(0,105,0,.5,6,.5).box(0,107.9,0,3,.5,.5);}},

{n:'St Peter’s Basilica',...put(41.90217,12.45394,-6,1.6),r:-90,made:['stone',1.6],hide:[66,98],solid:[[0,20,66,130],[0,-41,124,60],[0,86,114,18]],f(K){const w='#d8ccb2',st=()=>K.ink(w).made('stone',1.6),lead=()=>K.ink('#8d999c').made('lead'),win=()=>K.ink('#201f24').made('pane');
 st().box(0,0,20,66,45,116).box(0,0,-41,84,45,72).box(0,45,24,28,2,108).lathe(-42,-41,[[23,0],[23,45]],28).lathe(42,-41,[[23,0],[23,45]],28).lathe(0,-77,[[23,0],[23,45]],28);K.made('stone');for(const s of[-1,1]){for(let z=-68;z<76;z+=9)if(z>-4)K.box(s*33.3,2,z,1.4,36,2.6);}K.ink('#8b7f68').made('stone').box(0,44.6,20,67.6,1.4,117).box(0,44.6,-41,85.6,1.4,73.6);
 K.ink('#8a7a66').made('tile',1);gable(K,0,24,28,108,47,7);gable(K,0,-41,28,110,45,7,true);gable(K,0,-77,28,30,45,7);
 // the front: eight giant half columns, the balcony of the blessings, the attic with thirteen figures
 st().box(0,0,86,114,45.4,18);win();for(const x of[-50,-34,-23,-11.6,0,11.6,23,34,50])K.box(x,3,95.05,abs(x)>40?9:4.6,abs(x)>40?17:13,.2).box(x,22.5,95.05,3.4,6.4,.2).box(x,36.6,95.05,2.8,3,.2);st().made('marble',1.4);for(const x of[-41,-28.6,-17.4,-6,6,17.4,28.6,41])K.lathe(x,95.2,[[1.75,0],[1.75,1.4],[1.45,1.6],[1.25,27],[1.8,29]],12);K.box(0,29,95,115,4.6,2.4).box(0,33.6,95.2,116.4,.9,3.2).box(0,44.6,86,115.6,1.4,19.6);gable(K,0,95.6,28,2.6,34.4,6.6);K.box(0,21,95.4,9,1,2);
 row(K,13,u=>{const x=u*54,y=46;K.lathe(x,94,[[.95,y],[.8,y+3],[1,y+4.4],[.4,y+4.9],[.5,y+5.4],[0,y+6]],8);});for(const s of[-1,1])K.box(s*50,46,94,7,6,2).lathe(s*50,94,[[3.2,52],[0,54]],8,false,.3);
 K.ink('#c6b594').made('stone').box(0,0,100,60,2.4,12).box(0,0,110,68,1.2,10);
 // Michelangelo's dome with paired columns and ribs, and two small ones
 const D=(x,z,R,y0,h,H,ribs)=>{st().lathe(x,z,[[R*1.1,45],[R*1.1,y0]],28).lathe(x,z,[[R*.93,y0],[R*.93,y0+h]],28);win();around(ribs,(c,s)=>K.bar([x+c*R*.935,y0+h*.24,z+s*R*.935],[x+c*R*.935,y0+h*.76,z+s*R*.935],R*.12));st();around(ribs,(c,s,a)=>{const t=a+PI/ribs;for(const d of[-.032,.032])K.lathe(x+cos(t+d)*R*1.05,z+sin(t+d)*R*1.05,[[R*.03,y0],[R*.026,y0+h]],8);K.bar([x+cos(t)*R*1.04,y0+h,z+sin(t)*R*1.04],[x+cos(t)*R*1.04,y0+h*1.12,z+sin(t)*R*1.04],R*.1);});K.lathe(x,z,[[R*1.08,y0+h],[R*1.1,y0+h*1.1],[R*.99,y0+h*1.12],[R*.98,y0+h*1.42]],28);
  const L=[],y1=y0+h*1.42;for(let i=0;i<=12;i++){const t=i/12*1.38;L.push([R*.98*cos(t),y1+H*sin(t)]);}lead().lathe(x,z,L,28);K.ink('#a9b1b0').made('lead');around(ribs,(c,s,a)=>{const t=a+PI/ribs;for(let i=1;i<13;i++)K.bar([x+cos(t)*L[i-1][0],L[i-1][1],z+sin(t)*L[i-1][0]],[x+cos(t)*L[i][0],L[i][1],z+sin(t)*L[i][0]],R*.06*(1.2-i/20));});
  const yl=L.at(-1)[1],k=R/24;st().lathe(x,z,[[5*k,yl-1],[5*k,yl+k],[3.4*k,yl+k],[3.4*k,yl+9*k],[4.4*k,yl+9.4*k],[3*k,yl+10.5*k]],16);around(8,(c,s)=>K.lathe(x+c*4.3*k,z+s*4.3*k,[[.45*k,yl+k],[.4*k,yl+9.2*k]],6));lead().lathe(x,z,[[2.8*k,yl+10.5*k],[1.2*k,yl+14*k],[.5*k,yl+17*k]],14);K.ink('#dcae44',.5).made('gold');ball(K,x,yl+18*k,z,1.25*k);K.box(x,yl+19*k,z,.4*k,3.6*k,.4*k).box(x,yl+20.6*k,z,2*k,.4*k,.4*k);};
 D(0,-41,24.4,56,17,34.5,16);for(const s of[-1,1])D(s*36,-3,8.6,49,6,11.5,8);}},

{n:'Florence Cathedral',...put(43.77314,11.256,40,1.7),r:91.8,made:['marble',1.3],hide:[38,90],solid:[[0,22,42,100],[0,-36.4,54,54],[32.5,63.5,15,15]],f(K){const w='#eee6d6',g='#4f6a5a',rd='#a5583a',st=()=>K.ink(w).made('marble',1.3),oc=(R,x,z)=>poly(8,R/cos(PI/8),x,z,PI/8),win=()=>K.ink('#1c1c22').made('pane');
 st().box(0,0,23,43,22,96).box(0,22,23,21.6,16,96);K.ink(rd).made('tile',.8);gable(K,0,23,24,96,38,6.5);for(const s of[-1,1])K.quad([s*22.4,22.2,71],[s*22.4,22.2,-25],[s*10.8,27,-25],[s*10.8,27,71]);
 K.ink(g).made('marble',1.3);for(const y of[3,10.5,20.6])K.box(0,y,23,43.5,.7,96.5);for(const y of[29,36.6])K.box(0,y,23,22.1,.6,96.4);for(const s of[-1,1])for(let z=-22;z<72;z+=4.7)K.box(s*21.6,0,z,.3,21,.45);win();for(const s of[-1,1])for(const z of[-13,8,29,50]){K.box(s*21.65,6,z,.25,11,1.7);K.bar([s*10.7,32.6,z],[s*10.95,32.6,z],4);}
 // the front of 1887: three doors, a great round window, stripes
 st().box(0,0,71.5,43,25,2.4).box(0,25,71.5,22,16,2.4);gable(K,0,71.5,22,2.4,41,5);for(const x of[-21.4,-10.8,10.8,21.4])K.box(x,0,73,2.4,abs(x)>15?27:44,2.4).lathe(x,73,[[1.2,abs(x)>15?27:44],[0,abs(x)>15?31:49]],4,true);K.ink(g).made('marble',1.3);for(const y of[3,14.6,24.6])K.box(0,y,72.8,42,.6,.5);for(let x=-19.4;x<20;x+=2.16)K.box(x,0,72.7,.3,24,.2);K.ink('#c08a80').made('marble',1.3);for(let x=-18.3;x<19;x+=4.32)K.box(x,15.6,72.75,1,8,.25);
 for(const[x,a,h]of[[0,4.8,10],[-16,3.8,8],[16,3.8,8]]){K.ink(w).made('marble',1.3).arch(x,0,73.4,a+2.6,h+2.4,1.4,a,h-a/2);gable(K,x,73.4,a+3,1.4,h+2.4,4);win().box(x,0,72.9,a,h,.3);}win();rose(K,0,32,72.85,3.4);for(const x of[-16,16])rose(K,x,19,73.05,2);
 // three tribunes with half domes around the crossing, then the drum and Brunelleschi's dome
 for(const[x,z]of[[-28,-36.4],[28,-36.4],[0,-64.4]]){st();prism(K,oc(17.5,x,z),0,24);K.ink(g).made('marble',1.3);for(const y of[10,23])prism(K,oc(17.8,x,z),y,y+.8);st();prism(K,oc(12,x,z),24,32);K.ink(rd).made('tile',.8);const L=[];for(let i=0;i<=6;i++){const t=i/6*PI/2;L.push([12.3*cos(t),32+10*sin(t)]);}for(let i=1;i<7;i++)prism(K,oc(L[i-1][0],x,z),L[i-1][1],L[i][1],oc(max(.05,L[i][0]),x,z),false);}
 st();prism(K,oc(26.6,0,-36.4),0,40);prism(K,oc(25.6,0,-36.4),40,56);K.ink(g).made('marble',1.3);for(const y of[24,39.4,47,54.6])prism(K,oc(y<40?26.9:25.9,0,-36.4),y,y+.9);win();for(let i=0;i<8;i++){const a=i/8*T2,c=cos(a),s=sin(a);K.bar([c*25.4,48,-36.4+s*25.4],[c*25.75,48,-36.4+s*25.75],5);}
 const L=[],H=34;for(let i=0;i<=12;i++){const t=i/12,y=t*H;L.push([sqrt(max(0,42.6**2-(y*1.0)**2))-42.6+25.8-.9*t,56+y]);}const k=(25.8-4.4)/(L[0][0]-L[12][0]);for(const l of L)l[0]=25.8-(25.8-l[0])*k;for(let i=1;i<13;i++){K.ink(rd).made('tile',.8);prism(K,oc(L[i-1][0],0,-36.4),L[i-1][1],L[i][1],oc(L[i][0],0,-36.4),false);K.ink(w).made('marble',2);for(let j=0;j<8;j++){const a=PI/8+j/8*T2,e=1/cos(PI/8),q=l=>[cos(a)*l[0]*e,l[1],-36.4+sin(a)*l[0]*e];K.bar(q(L[i-1]),q(L[i]),1.5);}}
 st();prism(K,oc(5.6,0,-36.4),89.6,91.4);prism(K,oc(3.2,0,-36.4),91.4,103);for(let j=0;j<8;j++){const a=PI/8+j/8*T2;K.bar([cos(a)*5.6,91.4,-36.4+sin(a)*5.6],[cos(a)*4,101,-36.4+sin(a)*4],.8);}win();for(let i=0;i<8;i++){const a=i/8*T2;K.bar([cos(a)*3.25,93,-36.4+sin(a)*3.25],[cos(a)*3.25,100,-36.4+sin(a)*3.25],1);}st();prism(K,oc(4.2,0,-36.4),103,104.2);prism(K,oc(3.2,0,-36.4),104.2,111,oc(.4,0,-36.4));K.ink('#e0b040',.5).made('gold');ball(K,0,112.2,-36.4,1.2);K.box(0,113.2,-36.4,.25,3,.25).box(0,114.8,-36.4,1.5,.25,.25);
 // Giotto's bell tower
 const X=32.5,Z=63.5;st().box(X,0,Z,13.4,82,13.4);for(const a of[-1,1])for(const b of[-1,1])K.lathe(X+a*6.6,Z+b*6.6,[[1.7,0],[1.7,83]],8);K.box(X,81.6,Z,17.4,1.4,17.4).box(X,83,Z,16.6,1.7,16.6);K.ink(g).made('marble',1.3);for(const y of[7,14.6,22.6,34.6,47,49])K.box(X,y,Z,14.4,.6,14.4);K.ink('#c08a80');for(const y of[8.6,24.4,36.4,51])for(const s of[-1,1])for(const t of[-5,5])K.box(X+t,y,Z+s*6.8,1,9,.2).box(X+s*6.8,y,Z+t,.2,9,1);win();for(const s of[-1,1]){for(const y of[25,37])for(const o of[-2.5,2.5])K.box(X+o,y,Z+s*6.8,1.9,8,.2).box(X+s*6.8,y,Z+o,.2,8,1.9);K.box(X,54,Z+s*6.8,5.4,20,.2).box(X+s*6.8,54,Z,.2,20,5.4);}st();for(const s of[-1,1])for(const o of[-.9,.9])K.box(X+o,54,Z+s*6.95,.3,20,.2).box(X+s*6.95,54,Z+o,.2,20,.3);}},

{n:'Parthenon',...put(37.97153,23.72665,-2.9,3.1),r:77.1,made:['marble',1.7],hide:[20,38],solid:[[0,0,31,70]],f(K){const w='#ddcba6',st=()=>K.ink(w).made('marble',1.7);st();for(let i=0;i<3;i++)K.box(0,i*.55,0,33.8-i*1.4,.55,72.5-i*1.4);const y=1.65,c=(x,z,h=10.43)=>h>9?K.lathe(x,z,[[.95,y],[.88,y+4],[.74,y+9.4],[1,y+9.9]],14).box(x,y+9.9,z,2.05,.53,2.05):K.lathe(x,z,[[.95,y],[.9,y+h]],14);
 const X=i=>-14.4+i*4.114,Z=i=>-33.7+i*4.2125;for(let i=0;i<8;i++)for(const s of[-1,1])c(X(i),s*33.7);for(let i=1;i<16;i++)for(const s of[-1,1])c(s*14.4,Z(i),s<0&&i>8&&i<11?6:10.43);for(let i=0;i<6;i++)for(const s of[-1,1])c(-10.6+i*4.24,s*28.6);
 // what is left of the beams, the frieze of triglyphs and the gables
 const e=y+10.43;for(const s of[-1,1]){K.box(0,e,s*33.7,30.8,1.35,1.9).box(0,e+1.35,s*33.7,30.8,1.35,1.8).box(0,e+2.7,s*33.7,32,.6,2.6);for(let i=0;i<15;i++)K.box(-14.4+i*2.057,e+1.4,s*34.66,.85,1.2,.2);for(const[a,b]of s<0?[[-33,33]]:[[-33,10],[21,33]])K.box(s*14.4,e,(a+b)/2,1.8,2.7,b-a).box(s*14.4,e+2.7,(a+b)/2,2.5,.55,b-a);}
 const p=(z,A)=>{for(let i=1;i<A.length;i++){const[a,h]=A[i-1],[b,k]=A[i],Y=e+3.3;K.quad([a,Y,z+.6],[b,Y,z+.6],[b,Y+k,z+.6],[a,Y+h,z+.6]).quad([b,Y,z-.6],[a,Y,z-.6],[a,Y+h,z-.6],[b,Y+k,z-.6]).quad([a,Y+h,z+.6],[b,Y+k,z+.6],[b,Y+k,z-.6],[a,Y+h,z-.6]);}};p(33.7,[[-15.6,.2],[-4,2.9],[0,3.5],[4,2.9],[6,1.2],[9,1.6],[15.6,.2]]);p(-33.7,[[-15.6,.2],[-9,1.8],[-7.5,.4],[7,.3],[8.5,1.8],[15.6,.2]]);
 for(const s of[-1,1])K.box(s*9.6,y,16,1.2,s<0?8:5.4,18).box(s*9.6,y,-16,1.2,s<0?4:3,16);K.box(0,y,24.6,20,8.6,1.4).ink('#3a3226').made('pane').box(0,y,24.6,4.6,7,1.5);}},

{n:'Reichstag',...put(52.51862,13.37618,-5.3,2.7),r:90,made:['stone',1.7],hide:[70,54],solid:[[0,0,137,98]],f(K){const w='#b9aa8c',st=()=>K.ink(w).made('stone',1.7),win=()=>K.ink('#1f2127',.0).made('pane');st().box(0,0,0,136,5,96);K.made('stone',1.7).box(0,5,0,132,19,92).box(0,23,0,135,1.3,95).box(0,24.3,0,132,1.8,92);K.ink('#8d8c86').made('concrete').box(0,26.1,0,126,.3,86);
 win();for(const s of[-1,1]){for(let x=-60;x<61;x+=7.5)if(!(s>0&&abs(x)<18)&&abs(abs(x)-57)>6)K.box(x,7,s*46.1,3.2,7,.3).box(x,16,s*46.1,3,5,.3);for(let z=-37.5;z<38;z+=7.5)if(abs(abs(z)-37)>4)K.box(s*66.1,7,z,.3,7,3.2).box(s*66.1,16,z,.3,5,3);}
 st();for(const s of[-1,1]){for(let x=-56.3;x<57;x+=7.5)if(!(s>0&&abs(x)<20))K.lathe(x,s*46.4,[[.75,5],[.62,21],[.9,23]],10);for(let z=-26;z<27;z+=7.5)K.lathe(s*66.4,z,[[.75,5],[.62,21],[.9,23]],10);}
 for(const s of[-1,1])for(const t of[-1,1]){const x=s*57,z=t*36.4;st().box(x,0,z,16,27,16).box(x,27,z,14.5,13.4,14.5).box(x,39.6,z,16,1.4,16);for(const a of[-1,1])for(const b of[-1,1])K.lathe(x+a*6.6,z+b*6.6,[[1,41],[.7,43],[1,44.6],[0,46]],8);win();for(const f of[-1,1])K.box(x,29.4,z+f*7.3,4.4,7.6,.2).box(x+f*7.3,29.4,z,.2,7.6,4.4);K.ink('#c9c4b8').made('steel',.6).bar([x,41,z],[x,55,z],.4,.2);K.ink('#1c1c1e').made('paint').box(x+1.7,53,z,3.3,.7,.1).ink('#c2261f').box(x+1.7,52.3,z,3.3,.7,.1).ink('#e6b422').box(x+1.7,51.6,z,3.3,.7,.1);}
 // the porch with DEM DEUTSCHEN VOLKE above six columns
 st().box(0,0,48,40,5,12).box(0,0,57,36,3.6,8).box(0,0,63,38,1.8,8).box(0,5,46,38,20,4);for(let i=0;i<6;i++)col(K,-14.5+i*5.8,52,5,17,1.05);K.box(0,22,49.6,36,3.6,8);K.ink('#3d352c').made('paint').box(0,23.2,53.65,24,1.2,.12);st();gable(K,0,49.6,37,8.6,25.6,6.4);win();for(let i=0;i<5;i++)K.box(-11.6+i*5.8,6,48.05,3,9,.2);
 // the glass dome with its two ramps and the cone of mirrors
 const D=[];for(let i=0;i<=11;i++){const t=i/11*1.42;D.push([19.6*cos(t),26.4+21.6*sin(t)]);}K.ink('#c4d6de',.5).made('steel',.4);for(const[r,y]of D)K.lathe(0,0,[[r,y],[r+.12,y+.28]],28);around(24,(c,s)=>{for(let i=1;i<D.length;i++)K.bar([c*D[i-1][0],D[i-1][1],s*D[i-1][0]],[c*D[i][0],D[i][1],s*D[i][0]],.42);});for(const ph of[0,PI]){const L=[];for(let i=0;i<=60;i++){const t=i/60,a=ph+t*T2*1.5,y=27.4+t*15,r=19.6*sqrt(max(0,1-((y-26.4)/21.8)**2))-1.6;L.push([cos(a)*r,y,sin(a)*r]);}K.ink('#e3e0d6',.6).made('paint').path(L,.8);}
 K.ink('#dfe9ee',.9).made('glass',.7).lathe(0,0,[[1.4,26.4],[2,34],[7.6,45.6]],16);}},

{n:'Willis Tower',...put(41.87887,-87.6359,-.1,-1.5),r:-1.1,made:['bays',1],hide:[36,36],solid:[[0,0,70,70]],f(K){const w=23.2,g=[[-1,-1,205],[0,-1,355],[1,-1,265],[-1,0,442],[0,0,442],[1,0,355],[-1,1,260],[0,1,355],[1,1,200]];for(const[x,z,h]of g){K.ink('#4b4a4b',.05).made('bays',1);prism(K,rect(w,w,x*w,z*w),0,h);K.ink('#1d1d20').made('steel',.5);for(const y of[118,196,254,348,434])if(y<h)prism(K,rect(w+.35,w+.35,x*w,z*w),y,min(h,y+7.5));}
 K.ink('#b9c4ca',.2).made('glass',.8);prism(K,rect(71.5,71.5),0,9);K.ink('#efefec',.5).made('paint');for(const[x,h]of[[-19,527],[-5,520]]){K.lathe(x,0,[[2.6,442],[2.4,470],[1.3,472],[1,498],[.4,h]],10).ink('#d2372c',.6).lathe(x,0,[[2.5,452],[2.5,458]],10).lathe(x,0,[[1.35,480],[1.3,486]],10).ink('#efefec',.5);}}},

{n:'United States Capitol',...put(38.88981,-77.00902,-4.3,.5),r:90,made:['marble',1.3],hide:[125,104],solid:[[0,2,134,76],[90.5,0,47,80],[-90.5,0,47,80],[0,0,210,30]],f(K){const w='#ece8de',st=()=>K.ink(w).made('marble',1.3),win=()=>K.ink('#22242b').made('pane'),bl=(x,z,a,d,h)=>{st().box(x,0,z,a,h,d).box(x,h-.3,z,a+1.4,1.1,d+1.4).box(x,5.6,z,a+.8,.7,d+.8);win();for(const s of[-1,1]){const n=max(1,floor(a/5)),m=max(1,floor(d/5));for(let i=0;i<n;i++)for(const y of[1.6,8.4,14.8])K.box(x-a/2+(i+.5)*a/n,y,z+s*(d/2+.05),1.7,y<2?2.6:4,.2);for(let i=0;i<m;i++)for(const y of[1.6,8.4,14.8])K.box(x+s*(a/2+.05),y,z-d/2+(i+.5)*d/m,.2,y<2?2.6:4,1.7);}st();};
 bl(0,2,134,42,21.4);bl(0,8,52,72,21.6);bl(0,-26,36,20,21.6);for(const s of[-1,1]){bl(s*79,0,24,22,18);bl(s*90.5,0,46.6,76,22.6);}
 // porches with their columns towards both sides
 const po=(x,z,s,a,n,g)=>{st().box(x,0,z+s*3.4,a,6.2,7);row(K,n,u=>col(K,x+u*(a/2-1.2),z+s*5.8,6.2,11.4,.62));K.box(x,17.6,z+s*3.4,a+.6,2.8,7.4);if(g)gable(K,x,z+s*3.4,a+1,7.6,20.4,5.2);K.box(x,0,z+s*9,a*.8,3.8,5).box(x,0,z+s*13,a*.8,1.8,5);};po(0,-36,-1,36,8,1);for(const s of[-1,1]){po(s*90.5,-38,-1,30,8,1);po(s*90.5,38,1,40,10,0);po(s*46,-19,-1,24,8,0);}po(0,44,1,34,8,0);
 st();for(const s of[-1,1])K.lathe(s*38.5,0,[[10.6,21],[10.6,24.4]],24).dome(s*38.5,24.4,0,9.6,4.6,24);
 // the dome of cast iron: a skirt, columns all around, windows, ribs, the lantern and Freedom on top
 K.made('paint').lathe(0,0,[[20.8,21],[20.8,28],[19.4,28.4],[18.6,36.4],[19,37],[19,38.4]],28).lathe(0,0,[[14.2,38.4],[14.2,49]],28);around(36,(c,s)=>col(K,c*17.4,s*17.4,38.4,9.6,.52));win();around(36,(c,s)=>K.bar([c*14.25,40,s*14.25],[c*14.25,46,s*14.25],1.1));st().made('paint').lathe(0,0,[[18.4,48],[18.6,50.4],[14.6,50.6],[14.4,57],[15,57.4],[15,58.6]],28);win();around(24,(c,s)=>K.bar([c*14.5,51.8,s*14.5],[c*14.5,56,s*14.5],1.3));
 st().made('paint');const D=[];for(let i=0;i<=10;i++){const t=i/10*1.27;D.push([14*cos(t),58.6+13.4*sin(t)]);}K.lathe(0,0,D,28);around(24,(c,s)=>{for(let i=1;i<11;i++)K.bar([c*D[i-1][0],D[i-1][1],s*D[i-1][0]],[c*D[i][0],D[i][1],s*D[i][0]],.55);});K.lathe(0,0,[[4.6,71],[4.6,72.4],[2.6,72.4],[2.6,78],[3.4,78.4],[1.6,80.6],[1.2,82]],16);around(12,(c,s)=>K.lathe(c*3.6,s*3.6,[[.28,72.4],[.25,78]],6));K.ink('#ffe9b8',1).lathe(0,0,[[2.7,73.4],[2.7,77]],12);K.ink('#4c5a50').made('paint').lathe(0,0,[[1,82],[.95,84.6],[.65,86],[.4,86.6],[.45,87.4],[0,88]],8);}},

{n:'Bank of China Tower',...put(22.2793,114.1615,7.1,3.5),r:16.2,made:['glass',1],hide:[29,29],solid:[[0,0,53,53]],f(K){const b=26.3,C=[[-b,-b],[b,-b],[b,b],[-b,b]],E=[110,210,310,160],up=38;// north, east, south, west: four triangular shafts of different height
 K.ink('#9aa6ab').made('stone',1.8);prism(K,rect(53.4,53.4),0,14);
 for(let i=0;i<4;i++){const a=C[i],c=C[(i+1)%4],h=E[i]-up,t=E[i],P=E[(i+3)%4],N=E[(i+1)%4];K.ink('#86a9bf',.12).made('glass',.9).quad([c[0],14,c[1]],[a[0],14,a[1]],[a[0],h,a[1]],[c[0],h,c[1]],[[2*b,14,0,0],[0,14,0,0],[0,h,0,0],[2*b,h,0,0]]);const d=b*sqrt(2);
  // the walls towards the middle, seen where the neighbour is lower
  for(const[p,s]of[[a,1],[c,-1]]){const A=[p[0],0,p[1]],F=[[p[0],14,p[1]],[0,14,0],[0,t,0],[p[0],h,p[1]]],U=[[0,14,0,0],[d,14,0,0],[d,t,0,0],[0,h,0,0]];s<0?K.quad(F[0],F[1],F[2],F[3],U):K.quad(F[1],F[0],F[3],F[2],[U[1],U[0],U[3],U[2]]);}
  K.ink('#a9c6d6',.3).made('glass',.7).tri([c[0],h,c[1]],[a[0],h,a[1]],[0,t,0],[[2*b,0,0,0],[0,0,0,0],[b,45,0,0]]);
  // white braces: the edges, and a cross over every thirteen floors
  K.ink('#eef2f4',.75).made('paint');const o=1.006,q=(p,y)=>[p[0]*o,y,p[1]*o],m=52.4;K.bar(q(a,h),q(c,h),1.2).bar(q(a,h),[0,t,0],1.2).bar(q(c,h),[0,t,0],1.2);for(const p of[a,c])K.bar(q(p,14),q(p,h),1.3);for(let y=14;y<h-1;y+=m){const e=min(h,y+m),k=(e-y)/m,mix=(p,r)=>[p[0]+(r[0]-p[0])*k,p[1]+(r[1]-p[1])*k];K.bar(q(a,y),q(mix(a,c),e),1.1).bar(q(c,y),q(mix(c,a),e),1.1);if(e<h-1)K.bar(q(a,e),q(c,e),.8);}
  for(const[p,l]of[[a,P],[c,N]])for(let y=max(14,l-up);y<h-1;y+=m){const e=min(h,y+m),k=(e-y)/m;K.bar(q(p,y),[p[0]*(1-k),e,p[1]*(1-k)],1).bar([0,y,0],[p[0]*k,e,p[1]*k],1);}}
 K.bar([0,110,0],[0,310,0],1.2);for(const x of[-5,5])K.lathe(x,6,[[.9,296],[.7,330],[.25,367]],8);}},

{n:'Shanghai Tower',...put(31.23554,121.50103,22.8,-3),r:0,made:['glass',1.2],hide:[42,42],solid:[[0,0,64,64]],f(K){const Hs=[[0,46,144],[45,45.2,146],[135,41.7,156],[225,37.6,160],[315,33.2,163],[382,31.4,172],[427,30.3,183],[472,28.4,194],[517,27.1,211],[552,25.6,229],[588,24.2,250],[640,23,268]],L=(y,k)=>{for(let i=1;i<Hs.length;i++)if(y<=Hs[i][0]){let t=(y-Hs[i-1][0])/(Hs[i][0]-Hs[i-1][0]);return Hs[i-1][k]+(Hs[i][k]-Hs[i-1][k])*t;}return Hs.at(-1)[k];};
 // a rounded triangle that shrinks and turns by a third of a circle on its way up, with a notch running along
 const at=(a,y,k=1)=>{const n=L(y,2)*PI/180,d=((a-n+PI)%T2+T2)%T2-PI,r=L(y,1)*k*(1+.105*cos(3*(a-n-.17)))-3.4*Math.exp(-((d/.085)**2))*k;return[cos(a)*r,y,sin(a)*r];},top=a=>604+27*cos(a-5.2);
 K.ink('#b3c8d4',.14).made('glass',1.2);skin(K,(u,v)=>{const a=u*T2;return at(a,v*top(a));},72,64,230);K.ink('#dfe7ec',.4).made('steel',.6);for(let i=0;i<72;i++){const a=i/72*T2,b=(i+1)/72*T2;K.bar(at(a,top(a)),at(b,top(b)),1);}
 K.ink('#e6edf1',.3);for(const y of[38,100,170,236,300,362,420,474,526,574])for(let i=0;i<48;i++)K.bar(at(i/48*T2,y,1.004),at((i+1)/48*T2,y,1.004),.9);for(const s of[-.1,.1]){const Q=[];for(let i=0;i<=40;i++){const y=i/40*598;Q.push(at(L(y,2)*PI/180+s,y,1.004));}K.path(Q,.8);}K.ink('#6d7a83').made('concrete');prism(K,poly(20,17),560,588);}},

{n:'Temple of Heaven',...put(39.88222,116.40659,2.8,-3.4),r:-1,made:['marble',1.2],hide:[48,48],solid:[[0,0,62,62]],f(K){const m='#eeebe2',bl='#2b4f8f',rd='#8e2f22',go=()=>K.ink('#d9a93a',.35).made('gold');
 for(const[r,y]of[[45,0],[39.5,2],[34,4]]){K.ink(m).made('marble',1.2).lathe(0,0,[[r,y-(y?0:9)],[r,y+1.7],[r+.4,y+1.75],[r+.4,y+2],[r-6,y+2]],28);const n=floor(r*1.1);around(n,(c,s)=>K.box(c*r,y+2,s*r,.35,1.25,.35));for(let i=0;i<44;i++){const a=i/44*T2,b=(i+1)/44*T2;K.bar([cos(a)*r,y+2.8,sin(a)*r],[cos(b)*r,y+2.8,sin(b)*r],.28);}}K.lathe(0,0,[[29,5.9],[0,6]],28);
 for(const s of[-1,1])for(let i=0;i<9;i++)K.box(0,0,s*(33+i*1.7),11,6-i*.66,1.7).box(s*(33+i*1.7),0,0,1.7,6-i*.66,9);
 // the hall: red columns and lattice, three round roofs of blue tiles, a golden ball
 K.ink(rd).made('paint').lathe(0,0,[[12,6],[12,13.4]],28);K.ink('#3a1c16').made('pane');around(12,(c,s)=>{});K.ink('#b8402c',.15).made('paint');around(24,(c,s)=>K.lathe(c*13.6,s*13.6,[[.55,6],[.5,13.6]],8));go();around(48,(c,s,a)=>K.bar([c*12.05,7,s*12.05],[c*12.05,11.6,s*12.05],.18));
 const roof=(r,y,h,r2)=>{K.ink('#2f6a55',.12).made('paint').lathe(0,0,[[r*.74,y-2],[r*.86,y-.5]],28);K.ink('#c08a30',.2).lathe(0,0,[[r*.86,y-.5],[r*.99,y-.15]],28);const L=[];for(let i=0;i<=7;i++){const t=i/7;L.push([r+(r2-r)*t,y+h*(t*.55+.45*t*t)]);}K.ink(bl).made('tile',.7).lathe(0,0,[[r,y-.3],...L],28);K.ink('#3e68ad').made('tile',.5);around(72,(c,s)=>{for(let i=1;i<8;i+=1)if(i<5||r2>1||c*c<2)K.bar([c*L[i-1][0],L[i-1][1]+.06,s*L[i-1][0]],[c*L[i][0],L[i][1]+.06,s*L[i][0]],.2);});go().lathe(0,0,[[r+.05,y-.35],[r+.05,y-.1]],28);};
 roof(16.4,15.4,4.4,10.6);K.ink(rd).made('paint').lathe(0,0,[[10.4,19],[10.4,21.4]],28);roof(13.2,22.4,4,8);K.ink(rd).made('paint').lathe(0,0,[[7.8,25.8],[7.8,28]],28);roof(10.4,29,6.4,.8);go().lathe(0,0,[[1,35.2],[1.3,35.6],[.7,36],[1.25,36.9],[.9,37.8],[.2,38.4],[0,38.6]],14);
 K.ink('#1f3f8a',.3).made('paint').box(0,19.4,10.8,1.7,2.3,.4);}},

{n:'Post Tower',...put(50.71553,7.13016,-8.6,3.4),r:0,made:['glass',.9],hide:[48,34],solid:[[-14,10,26,26],[-22,16,26,22],[6,-6,30,24],[20,-10,20,14]],f(K){const P=[[31.7,-11.3],[24.1,-7],[20,.4],[17,6.4],[12.8,11.8],[7.9,16.3],[3.7,19.3],[-2.7,22.7],[-8.8,24.6],[-15.2,26.1],[-24.3,26.8],[-31.8,25.7],[-40.5,22.7],[-48.5,18.1],[-43,13.4],[-39,9.8],[-35.6,2.6],[-31.8,-3],[-24.6,-9.5],[-19.3,-13.2],[-12.9,-16.3],[-6.1,-18.5],[1.8,-19.7],[8.6,-19.7],[15.1,-18.9],[22.6,-16.6]].map(([x,z])=>[x+8.6,z-3.4]);
 // two shells of glass, a little apart, with the bridges of the lifts between them
 const a=P[0],b=P[13],l=hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],sd=p=>(p[0]-a[0])*u[1]-(p[1]-a[1])*u[0],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],half=(s,g)=>{const O=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],x=sd(p)*s-g,y=sd(q)*s-g;if(x>=0)O.push(p);if(x>0!=y>0){const t=x/(x-y);O.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return O;};
 for(const[s,h]of[[1,162.5],[-1,157]]){const O=half(s,3.4);K.ink('#a3bfcd',.2).made('glass',.9);prism(K,O,0,h);K.ink('#e8eef1',.5).made('steel',.5);for(const y of[35.5,71,106.5,142])prism(K,grow(O,1.008),y,y+.9,undefined,false);prism(K,grow(O,1.01),h-.8,h+.4);}
 const q=(t,o)=>[m[0]+u[0]*t-u[1]*o,m[1]+u[1]*t+u[0]*o],B=[q(-30,-3.6),q(30,-3.6),q(30,3.6),q(-30,3.6)];K.ink('#6f8c9c',.6).made('glass',.7);prism(K,B,0,150);K.ink('#ffcf2e',.9).made('paint');for(let y=36;y<150;y+=35.5)prism(K,B.map((p,i)=>[p[0]*1.001,p[1]*1.001]),y,y+.5);
 K.ink('#ffcc00',1);const t=q(-31,0),e=q(31,0);for(const p of[t,e])K.box(p[0],148,p[1],3.4,3.4,3.4);}},

{n:'Pantheon',...put(41.89861,12.47687,-4,-7),r:175.8,made:['stone',1.3],hide:[31,44],solid:[[0,-13.2,56,56],[0,14,37,12],[0,28,34,17]],f(K){const Z=-13.2;K.ink('#a88467').made('stone',.8).lathe(0,Z,[[28.8,0],[28.8,10],[29.3,10.2],[29.3,11],[28.7,11.2],[28.7,20.4],[29.3,20.6],[29.3,21.4],[28.6,21.6],[28.6,29],[29.2,29.2],[29.2,30.2],[27.6,30.3]],28);
 // the dome: seven rings like steps, then smooth lead up to the open eye
 K.ink('#a7a59b').made('lead');const L=[[27.6,30.3]];for(let i=0;i<6;i++){const r=26.2-i*1.35,y=31.2+i*.82;L.push([r,y-.5],[r,y+.3]);}for(let i=0;i<=7;i++){const t=i/7;L.push([18.6-(18.6-4.4)*t,36+7.4*sin(t*PI/2)]);}K.lathe(0,Z,L,28).lathe(0,Z,[[4.4,43.4],[4.4,42]],20).ink('#0f0f12').made('pane').lathe(0,Z,[[4.3,42.6],[0,42.6]],20);
 K.ink('#b08d70').made('stone',.8).box(0,0,14,36.4,29,12.4).box(0,20.6,14,37.4,.9,13.4);gable(K,0,18.8,34,2.6,22,6.6);K.box(0,28.6,14,37.4,1,13.4);
 // the porch: sixteen columns of grey and red granite, M. AGRIPPA above them
 K.ink('#c0b29a').made('marble',1.2).box(0,0,28,36,1.2,18);K.ink('#8b857e').made('marble',1);row(K,8,(u,i)=>col(K,u*15,35.4,1.2,13,.78));K.ink('#a0705f');for(const x of[-15,-6.4,6.4,15])for(const z of[30.4,24.6])col(K,x,z,1.2,13,.78);
 K.ink('#c6b698').made('stone',1.3).box(0,14.2,28,33.6,3.2,16.6).box(0,17.4,28,35,.6,18);K.ink('#7c6a55').made('tile',.8);gable(K,0,28,35.4,18,18,6.4,false,()=>K.ink('#b9a888').made('stone',1.3));K.ink('#4a3f33').made('paint').box(0,15.4,36.4,23,1,.12);K.ink('#3c332a').made('pane').box(0,1.2,20.3,7,11.8,.4);}},
].map(m=>({...m,foot:1,f(K){m.f(K); // a plinth below, for places where the ground falls away
 K.at(null).ink('#8f877a').made('stone',1.5);for(const[x,z,w,d]of m.solid)K.box(x,-15,z,w*.98,15,d*.98);}}));
