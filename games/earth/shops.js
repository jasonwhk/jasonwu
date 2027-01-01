// Shop windows: thirteen kinds of shops, each with a room, goods and a front of its own. The rooms are not modelled: the shader
// follows the line of sight through the glass and works out what it meets, so they move properly as one drives past.
import {Painter,finish} from './looks.js?v=61';
// the order counts: worker.js sends the number of the kind in the red of the wall's colour, and a chance in the green
export const SHOPS=['grocery','bakery','cafe','bar','clothes','books','pharmacy','hair','office','flowers','phones','butcher','laundry'];
const ROOM=`
float h1(float n){return fract(sin(n*91.7)*43758.55);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
vec3 hue(float r){return clamp(abs(fract(r+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec3 pal(float r){return r<.2?vec3(.55,.12,.1):r<.36?vec3(.12,.3,.26):r<.5?vec3(.75,.5,.16):r<.64?vec3(.13,.2,.38):r<.8?vec3(.8,.72,.58):vec3(.3,.16,.1);}
float box2(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;float w=.012;return smoothstep(w,-w,max(d.x,d.y));}
float disc(vec2 p,vec2 c,float r){return smoothstep(r,r-.02,length((p-c)*vec2(1.,.88)));}
// shelves of things: n how many across and up, tall how much of the space they fill
vec3 shelf(vec2 p,float id,vec2 n,float tall,float mode){vec2 g=p*n,c=floor(g),f=fract(g);float a=h2(c+id*7.);float it=step(.07,f.x)*step(f.x,.93)*step(.1,f.y)*step(f.y,tall*(.55+.45*h2(c+3.)))*step(.1,a);
 vec3 k=mode<.5?pal(h2(vec2(floor(c.x/3.),c.y)+id)):mode<1.5?mix(vec3(.9),hue(h2(vec2(floor(c.x/4.),c.y)+id)),.55):mode<2.5?mix(vec3(.93,.95,.95),hue(.3+.3*a),.35*step(.5,a)):mix(vec3(.62,.34,.12),vec3(.85,.6,.3),a);
 k*=.6+.6*a;vec3 wood=mode>1.5&&mode<2.5||mode>.5&&mode<1.5?vec3(.62,.63,.62):vec3(.17,.1,.065);return mix(wood*(1.2-.7*f.y),k,it)*(.5+.6*(1.-f.y))+step(f.y,.09)*wood*.8;}
// clothes on a rail
vec3 rail_(vec2 p,float id,vec3 wall){vec3 c=wall;for(float j=0.;j<2.;j++){float y=.3+j*.36,x=p.x*15.,i=floor(x),f=fract(x),r=h2(vec2(i,id+j)),l=.2+.08*r;float in_=step(.12,f)*step(f,.9)*step(p.y,y)*step(y-l,p.y);vec3 k=mix(pal(h2(vec2(floor(i/3.),id+j*3.))),vec3(.75,.72,.68),step(.7,r));c=mix(c,k*(.45+.7*f),in_);c=mix(c,vec3(.08),step(abs(p.y-y-.012),.007));}return c;}
vec3 back(vec2 p,int k,float id){
 if(k==0)return shelf(p,id,vec2(20.,5.),.86,1.);
 if(k==1)return p.y>.34?shelf(p,id,vec2(8.,5.5),.6,3.):mix(vec3(.5,.36,.22),vec3(.62,.46,.3),step(.5,fract(p.x*9.)));
 if(k==2){vec3 c=mix(vec3(.3,.17,.1),vec3(.62,.52,.42),step(.42,p.y));c=mix(c,vec3(.035,.045,.04),box2(p,vec2(.5,.66),vec2(.24,.11)));c+=vec3(.5)*step(.82,h2(floor(p*vec2(70.,60.))))*box2(p,vec2(.5,.66),vec2(.2,.08))*step(.4,fract(p.y*15.));return mix(c,shelf(p,id,vec2(17.,9.),.8,0.),step(p.x,.2)+step(.8,p.x));}
 if(k==3){vec3 c=shelf(p,id,vec2(26.,5.),.8,0.)*vec3(.9,.6,.4);return p.y<.3?vec3(.09,.05,.04):c+vec3(.5,.12,.25)*smoothstep(.05,0.,abs(fract(p.y*5.)-.05));}
 if(k==4)return rail_(p,id,vec3(.72,.7,.67));
 if(k==5)return shelf(p,id,vec2(26.,7.),.9,0.);
 if(k==6)return mix(shelf(p,id,vec2(22.,8.),.75,2.),vec3(.05,.42,.2),max(box2(p,vec2(.5,.72),vec2(.035,.12)),box2(p,vec2(.5,.72),vec2(.1,.04))));
 if(k==7){float x=fract(p.x*3.);vec2 q=vec2(x,p.y);vec3 c=vec3(.68,.62,.58);c=mix(c,vec3(.4,.46,.5)+.25*p.y,box2(q,vec2(.5,.52),vec2(.3,.22)));float b=abs(abs(x-.5)-.36);return c+vec3(2.2,1.8,1.3)*smoothstep(.04,.01,length(vec2(b,(fract(p.y*9.)-.5)*.11)))*step(abs(p.y-.52),.24);}
 if(k==8){vec3 c=vec3(.6,.63,.66);c=mix(c,mix(vec3(.05,.16,.36),vec3(.55,.08,.08),step(.5,h1(id))),box2(p,vec2(.5,.62),vec2(.26,.1)));return mix(c,vec3(.95),box2(p,vec2(.5,.62),vec2(.17,.025)));}
 if(k==9)return shelf(p,id,vec2(9.,4.),.7,1.)*vec3(.6,.9,.55);
 if(k==10){vec2 g=fract(p*vec2(4.,3.));vec3 s=mix(hue(h2(floor(p*vec2(4.,3.))+id))*.9,vec3(.2,.5,1.),.4);return mix(vec3(.8,.82,.84),s*(1.2+.8*g.y),box2(g,vec2(.5),vec2(.4,.32))*step(.33,p.y));}
 if(k==11){vec3 t=vec3(.82,.85,.84)*(.75+.25*step(.08,fract(p.x*14.))*step(.1,fract(p.y*12.)));float x=fract(p.x*7.);return mix(t,mix(vec3(.45,.1,.08),vec3(.75,.42,.32),h2(vec2(floor(p.x*7.),id))),step(abs(x-.5),.26)*step(.48-.14*h1(floor(p.x*7.)),p.y)*step(p.y,.74));}
 vec2 g=vec2(fract(p.x*4.),p.y*2.1);g.y=g.y<2.?fract(g.y):9.;vec3 c=mix(vec3(.75,.8,.84),vec3(.88),box2(g,vec2(.5),vec2(.44,.45)));c=mix(c,vec3(.35),disc(g,vec2(.5,.45),.33));return mix(c,vec3(.03,.06,.1)+.2*pal(h2(floor(p*vec2(4.,2.1)))),disc(g,vec2(.5,.45),.26));}
// things and people that stand free in the room: colour and how much of it is there
vec4 mid_(vec2 p,int k,float id){vec4 o=vec4(0.);float n=floor(p.x*4.),r=h2(vec2(n,id+.7)),x=(fract(p.x*4.)-.5)*(1.1+r*.5);
 float top=.43+.12*r,man=step(abs(x),.2-.09*smoothstep(top-.07,top,p.y)-.05*step(p.y,.2))*step(p.y,top)*step(.45,r)*(1.-step(abs(x),.012)*step(p.y,.2));man=max(man,step(length(vec2(x,(p.y-top-.035)*3.)),.105)*step(.45,r));vec3 mc=p.y>top?mix(vec3(.45,.27,.18),vec3(.12,.07,.05),step(top+.045,p.y)):p.y<.22?vec3(.05,.055,.08):.65*pal(fract(r*7.1));mc*=1.-1.6*abs(x);
 if(k==2){float t=fract(p.x*2.5+.2)-.5;float tab=max(step(abs(t),.36)*step(abs(p.y-.21),.014),step(abs(t),.03)*step(p.y,.21));tab=max(tab,step(abs(abs(t)-.42),.035)*step(p.y,.27));o=vec4(mc,man);return mix(o,vec4(.16,.09,.055,1.),tab);}
 if(k==3){float s=step(p.y,.3);o=vec4(mc*.8,man);vec3 w=mix(vec3(.13,.065,.04),vec3(.3,.15,.08),step(.27,p.y));return mix(o,vec4(w,1.),s*step(.12,p.x));}
 if(k==1||k==11){float s=step(p.y,.36)*step(.1,p.x);vec3 c=p.y>.2?mix(vec3(.35,.4,.42),k==1?mix(vec3(.6,.3,.1),vec3(.9,.65,.35),h2(floor(p*vec2(24.,18.)))):mix(vec3(.5,.1,.08),vec3(.8,.4,.35),h2(floor(p*vec2(18.,18.)))),step(.25,fract(p.y*18.*.5)))*1.3:vec3(.72,.68,.62);o=vec4(mc,man);return mix(o,vec4(c,1.),s);}
 if(k==7){float t=fract(p.x*3.)-.5;float ch=max(step(abs(t),.2)*step(abs(p.y-.26),.1),step(abs(t),.04)*step(p.y,.2));return mix(vec4(mc,man),vec4(.05,.05,.06,1.),ch);}
 if(k==8||k==10){float t=step(abs(p.y-.27),.02)*step(.08,p.x)*step(p.x,.92);vec3 c=k==10?vec3(.85,.72,.55):vec3(.5,.42,.35);float q=box2(vec2(fract(p.x*6.),p.y),vec2(.5,.325),vec2(.26,.04))*step(.1,p.x)*step(p.x,.9);o=vec4(mc,man);o=mix(o,vec4(vec3(.25,.5,.9)*(k==10?1.8:.8),1.),q);return mix(o,vec4(c,1.),t);}
 return vec4(mc,man);}
// what stands right behind the glass
vec4 near_(vec2 p,int k,float id){
 if(k==0){float s=step(p.y,.27);vec2 g=p*vec2(5.,11.),f=fract(p*vec2(30.,33.))-.5;vec3 fr=mix(vec3(.75,.12,.05),mix(vec3(.85,.5,.05),vec3(.25,.5,.08),step(.6,h2(vec2(floor(g.x),id)))),step(.3,h2(vec2(floor(g.x),id))));fr*=(.55+.6*smoothstep(.5,.1,length(f)));return vec4(mix(vec3(.3,.18,.09),fr,step(.45,fract(g.y))),s*step(.04,fract(g.x)));}
 if(k==4){float n=floor(p.x*3.),r=h2(vec2(n,id)),x=abs(fract(p.x*3.)-.5);if(r<.25)return vec4(0.);float hip=.1+.035*cos((p.y-.42)*18.),dress=step(.5,r);float b=step(x,mix(p.y<.32?.09:hip,p.y<.42?.1+(.42-p.y)*.35:hip,dress))*step(p.y,.63)*step(mix(.04,.17,dress),p.y);b=max(b,step(x,.05)*step(p.y,.2)*step(.03,p.y));float hd=step(length(vec2(x,(p.y-.67)*2.4)),.075);vec3 c=p.y<.38&&dress<.5?pal(fract(r*7.3)):pal(fract(r*13.7));c*=.65+.6*(1.-x*4.);return vec4(mix(c,vec3(.8,.74,.68),max(hd,step(p.y,.17)*dress)),max(max(b,hd),step(x,.02)*step(.6,p.y)*step(p.y,.7)));}
 if(k==9){float h=.2+.22*h2(vec2(floor(p.x*7.),id));vec2 g=p*vec2(26.,23.)+vec2(0.,floor(p.x*7.)*.4),c=floor(g);float r=h2(c+id);vec3 l=mix(vec3(.05,.16,.04),vec3(.14,.3,.07),r),b=mix(hue(h2(vec2(floor(p.x*7.),id+2.))),vec3(1.),.25);float d=smoothstep(.45,.3,length(fract(g)-.5));vec3 k_=mix(l,b,d*step(.45,r)*step(h-.15,p.y));return vec4(p.y<.13?vec3(.35,.36,.37):k_,step(p.y,h+.03*r)*step(.06,fract(p.x*7.)));}
 if(k==5){float s=step(p.y,.2);vec2 g=p*vec2(9.,9.);return vec4(mix(vec3(.2,.12,.08),pal(h2(floor(g)+id))*1.3,box2(fract(g),vec2(.5,.45),vec2(.36,.4))),s);}
 if(k==1){vec2 g=vec2(fract(p.x*5.),p.y);float c=disc(g*vec2(.25,1.),vec2(.125,.155),.06);return vec4(mix(vec3(.55,.42,.3),vec3(.8,.5,.22)*(.7+.5*step(.5,fract(p.x*40.+p.y*30.))),c*step(.11,p.y)),step(p.y,.11)+c);}
 if(k==6||k==8){float c=box2(p,vec2(.3,.42),vec2(.13,.2))*step(.4,h1(id*3.));vec3 a=mix(vec3(.9),mix(vec3(.1,.45,.3),vec3(.1,.25,.55),step(7.5,float(k))),step(.45,p.y));return vec4(a,c);}
 return vec4(0.);}
vec3 room(vec2 uv,vec3 rd,int k,float sd){float id=floor(uv.x*4.)*.37+sd*17.;vec3 p=vec3(fract(uv.x*4.),uv.y,0.);rd+=1e-4;float tx=((rd.x>0.?1.:0.)-p.x)/rd.x,ty=((rd.y>0.?.92:.04)-p.y)/rd.y,tz=1./rd.z,t=min(min(tx,ty),tz);vec3 q=p+rd*t,c,
 warm=k==0?vec3(.92,1.,.98):k==6||k==8||k==10||k==12?vec3(.88,.97,1.05):k==3?vec3(.85,.42,.36):k==4?vec3(1.05,.98,.9):k==11?vec3(1.05,.95,.92):vec3(1.,.8,.56);bool cold=k==0||k==6||k==8||k==10||k==11||k==12;
 vec3 wall=k==2||k==3||k==5?vec3(.4,.27,.2):vec3(.74,.71,.67);
 if(t==tz)c=q.y<.8?back(vec2(q.x,q.y/.8),k,id):wall;else if(t==tx){if(q.y<.7&&k!=2&&k!=7&&k!=8)c=back(vec2(q.z*1.1,q.y/.7),k,id+4.)*.8;else{c=wall*(.7+.4*q.y);if(k==2)c=mix(vec3(.17,.09,.055)*(.8+.4*step(.12,fract(q.z*9.))),c,step(.36,q.y));vec2 g=vec2(fract(q.z*3.),q.y);float r=h2(vec2(floor(q.z*3.),id));
  c=mix(c,vec3(.06),box2(g,vec2(.5,.58),vec2(.3,.12)));c=mix(c,mix(vec3(.75,.7,.6),mix(vec3(.3,.26,.2),hue(r)*.45,.45),smoothstep(.46,.68,q.y+.05*sin(q.z*30.+r*9.))),box2(g,vec2(.5,.58),vec2(.26,.1)));}}
 else if(rd.y>0.){float l=cold?smoothstep(.2,.12,abs(fract(q.z*3.)-.5))*smoothstep(.42,.3,abs(q.x-.5)):smoothstep(.13,.05,length(vec2(fract(q.x*3.)-.5,(fract(q.z*3.)-.5))));c=wall*.75+l*(k==3?1.2:3.2);}
 else c=cold||k==4?vec3(.5,.48,.46)*(.85+.3*step(.5,fract(floor(q.x*5.)*.5+floor(q.z*6.)*.5)*2.)):vec3(.34,.23,.15)*(.8+.4*step(.5,fract(q.z*7.)));
 float ta=.42/rd.z,tb=.1/rd.z;if(ta<t){vec4 m=mid_((p+rd*ta).xy,k,id);c=mix(c,m.rgb,m.a);}if(tb<t){vec4 m=near_((p+rd*tb).xy,k,id);c=mix(c,m.rgb*1.15,m.a);}
 vec2 lp=vec2(abs(fract((p+rd*(.45/rd.z)).x*3.)-.5),(p+rd*(.45/rd.z)).y-.74);float pend=!cold&&k!=4&&.45/rd.z<t?smoothstep(.09,.03,length(lp*vec2(.55,1.1))):0.;return c*warm*(k==3?.75:1.35-.55*q.z)+pend*vec3(3.2,2.1,1.1);}
vec3 front_(int k,float s){return k==0?vec3(.03,.16,.06):k==1?mix(vec3(.3,.16,.07),vec3(.55,.42,.27),s):k==2?mix(vec3(.02,.08,.06),vec3(.16,.02,.025),step(.5,s)):k==3?vec3(.025,.02,.03):k==4?mix(vec3(.62,.6,.57),vec3(.03),step(.45,s)):k==5?mix(vec3(.02,.05,.14),vec3(.12,.02,.03),step(.5,s)):k==6?vec3(.7,.74,.72):k==7?mix(vec3(.45,.1,.2),vec3(.05,.05,.06),step(.4,s)):k==8?vec3(.3,.32,.35):k==9?vec3(.1,.2,.08):k==10?vec3(.75):k==11?mix(vec3(.4,.02,.02),vec3(.6),step(.6,s)):vec3(.05,.2,.42);}
int kind_;float seed_;float frame_;`;
export function shopFront(){const W=1024,H=256,P=Painter(W,H),{c}=P;c.fillStyle='#d6ccc2';c.fillRect(0,0,W,H);
 // the painted frame is white with shadows; blue in the light picture says "take the colour of the shop here"
 const own=(x,y,w,l)=>{P.e.fillStyle='#00f';P.e.fillRect(x,y,w,l);};
 for(let i=0;i<4;i++){const x=i*256,f='#e9e9ea',g='#cfcfd2';own(x+10,12,246,244);P.box(x,30,256,226,f,150);P.box(x,12,256,26,f,190);P.box(x,34,256,4,g,205);P.shade(x,38,256,10,.6);P.box(x,30,10,226,'#cdc3b8',186);
  const pane=(a,b,w,l)=>{P.box(a-3,b-3,w+6,l+6,'#4d4c50',70);P.c.fillStyle='#0b0a10';P.c.fillRect(a,b,w,l);P.t.fillStyle='rgb(60,60,60)';P.t.fillRect(a,b,w,l);P.e.fillStyle='#fff';P.e.fillRect(a,b,w,l);P.q.fillStyle='rgb(0,12,0)';P.q.fillRect(a,b,w,l);};
  if(i==1){pane(x+20,58,76,158);pane(x+100,58,76,158);}else if(i==3){pane(x+20,84,156,132);for(let k=0;k<3;k++)pane(x+20+k*53,58,50,20);}else pane(x+20,58,156,158);
  pane(x+190,64,54,i==2?130:180);P.box(x+20,222,160,26,f,176);P.box(x+26,226,148,18,g,160);P.box(x+184,60,4,196,'#6a696e',110);P.box(x+194,150,5,34,'#d8c08a',170);P.e.fillStyle='#000';P.e.fillRect(x+194,150,5,34);}
 const m=finish(P,2,{emissiveIntensity:1.3},null,true);
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+ROOM).replace('#include <color_fragment>',`kind_=int(vColor.r*16.);seed_=floor(vColor.g*170.+.5)/170.;{vec3 e_=texture2D(emissiveMap,vEmissiveMapUv).rgb;frame_=smoothstep(.4,.7,e_.b-e_.r);diffuseColor.rgb*=mix(vec3(1.),front_(kind_,seed_)*1.15,frame_);}`)
  .replace('#include <emissivemap_fragment>',`vec4 emC=texture2D(emissiveMap,vEmissiveMapUv);if(emC.r>.5&&emC.g>.5){vec3 P0=-vViewPosition,a1=dFdx(P0),a2=dFdy(P0);vec2 b1=dFdx(vMapUv),b2=dFdy(vMapUv);vec3 Nn=normalize(cross(a1,a2)),Tn=normalize(a1*b2.y-a2*b1.y),Bn=normalize(a2*b1.x-a1*b2.x);float hs=sign(b1.x*b2.y-b1.y*b2.x);Tn*=hs;Bn*=hs;vec3 rv=normalize(P0);vec3 rd=vec3(dot(rv,Tn)/4.2,dot(rv,Bn)/3.7,max(.02,-dot(rv,Nn))/4.6);totalEmissiveRadiance*=room(vMapUv,rd,kind_,seed_);}else totalEmissiveRadiance*=0.;`);};return m;}
