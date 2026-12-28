# The cabins as the driver sees them, fitted into the bodies of car.py: pillars, roof lining, dashboard with dials, doors, seats, console.
# python cabin.py coupe|hatch|sedan|suv|van|super <out folder> [small] [look]  ->  <kind>-in.bin (light version for phones: <kind>-in-s.bin)
# The steering wheel, one needle and one wiper blade are shapes of their own; meta says where they sit and what they turn around (cabin.js).
import sys,os
from kit import *
from scipy.interpolate import PchipInterpolator as PC
NAME=sys.argv[1];SMALL='small' in sys.argv;reset()
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'car.py')).read();ns=dict(dict=dict);exec(src[src.index('KIND='):src.index('def smin')],ns);q=ns['KIND'][NAME]
W,L,CW=q['W'],q['L'],q['cowl'];zt=PC(*zip(*q['zt']));zb_=PC(*zip(*q['zb']));T=lambda z:float(zt(min(max(z,-L/2),L/2)));B=lambda z:min(float(zb_(min(max(z,-L/2),L/2))),T(z)-.035)
def wid(z):e=abs(z)/(L/2);return W*(1-.10*e**5-.015*e**2)
def wtop(z):return max(.3,wid(z)*.965-q['tum']*max(0,T(z)-B(z)))
def slope(z):return (T(z+.01)-T(z-.01))/.02
def bow(x,z):s=slope(z);return .10*(x/W)**2*(1 if s>.12 else -.6 if s<-.12 else 0)
def side(z,y,d=0):
    b,t,w=B(z),T(z),wid(z);return (w*.965 if y<b else float(np.interp(y,[b,b+.02,max(b+.03,t-.10)],[w*.965,w*.955,wtop(z)+.012])))-d
def roof(z,x,d=0):
    t,w=T(z),wtop(z);y=float(np.interp(abs(x),[0,w*.5,w-.12,w-.03,w+.012],[t+.018,t+.012,t-.006,t-.035,t-.10]));s=slope(z);k=1/math.hypot(1,s);return np.array([x,y-d*k,z+d*k*s+bow(x,z)])
# ---- what differs from car to car. E: the driver's eye; reach: from the eye to the face of the dashboard
CF=dict(
 coupe=dict(E=(-.35,1.065,.28),reach=.70,rim=.180,lining='night',skin='coal',seam='paint',trim='paint',end=1.72,bench=1.0,kmh=280,side=[(.60,.05)],rear=(1.42,2.1),con=.13,dials=2,spokes=3),
 hatch=dict(E=(-.36,1.225,.03),reach=.68,rim=.183,lining='night',skin='cloth',seam='paint',trim='paint',end=1.90,bench=.86,kmh=240,side=[(.16,.045),(1.02,.05)],rear=(1.62,.95),con=.0,dials=2,spokes=3),
 sedan=dict(E=(-.37,1.195,-.05),reach=.70,rim=.190,lining='cream',skin='tan2',seam=None,trim='walnut',end=1.75,bench=.80,kmh=240,side=[(.10,.045),(1.10,.05)],rear=(1.30,1.25),con=.05,dials=2,spokes=4),
 suv=dict(E=(-.38,1.395,-.05),reach=.68,rim=.192,lining='cream',skin='coal',seam='sand',trim='paint',end=2.08,bench=.86,kmh=220,side=[(.10,.05),(1.14,.055)],rear=(1.86,.75),con=.05,dials=2,spokes=4,rugged=1),
 van=dict(E=(-.42,1.70,-.95),reach=.70,rim=.205,lining='grey',skin='cloth',seam=None,trim='grey',end=-.40,bench=None,kmh=180,side=[(-.52,.06)],rear=None,con=None,dials=2,spokes=2,wall=-.44,tilt=.62,drop=.38),
 super=dict(E=(-.34,.965,.17),reach=.66,rim=.172,lining='night',skin='suede',seam='paint',trim='carbon',end=.70,bench=None,kmh=360,side=[(.40,.045)],rear=None,con=.17,dials=2,spokes=3,wall=.64,flat=1))[NAME]
MAT.update(soft=((.030,.030,.032),.70,0,0,.15),mid=((.060,.060,.064),.62,0,0,.15),night=((.045,.045,.050),.95,0,0,.3),cream=((.46,.43,.37),.95,0,0,.3),grey=((.17,.175,.185),.75,0,0,.15),coal=((.028,.027,.028),.46,0,0,.15),cloth=((.060,.064,.075),.95,0,0,.3),tan2=((.24,.125,.060),.48,0,0,.15),suede=((.034,.034,.038),.97,0,0,.3),sand=((.42,.31,.17),.8,0,0,0),
 walnut=((.17,.070,.028),.16,0,0,0),carbon=((.030,.031,.034),.16,.2,0,0),piano=((.010,.010,.012),.10,0,0,0),ink=((.70,.70,.66),.5,0,0,.7),blue=((.08,.36,.62),.4,0,0,.7),route=((.72,.10,.22),.4,0,0,.7),dim=((.10,.12,.16),.4,0,0,.7),floor=((.030,.030,.032),.97,0,0,.3),card=((.42,.27,.14),.9,0,0,0),paper=((.75,.74,.70),.8,0,0,0))
E=np.array(CF['E']);DZ=E[2]-CF['reach'];S0=CW+(.11 if not q.get('van') else .15);YD=T(S0)-.014;XD=lambda z:side(z,B(z))-.045
g='cabin';lining,skin,trim=CF['lining'],CF['skin'],CF['trim'];seam=CF['seam'];rng=np.random.default_rng(4)
FINE_=.55 if SMALL else 1;N_=lambda n:max(6,int(round(n*FINE_)))
def grain(P,N,C,X):C*=(1+.08*np.sin(P[:,0]*31+P[:,2]*19+P[:,1]*23))[:,None]
def wood(P,N,C,X):C*=(1+.35*np.sin(P[:,1]*260+4*np.sin(P[:,0]*9)+2*np.sin(P[:,0]*31+P[:,2]*17)))[:,None]
def weave(P,N,C,X):k=((np.floor(P[:,0]/.012)+np.floor(P[:,1]/.012+P[:,2]/.012))%2);C*=(.8+.5*k)[:,None]
TR=dict(walnut=wood,carbon=weave).get(trim)
def strip(rows,m,g=g,**a):
    o=grid(rows,**a)
    # an open sheet is seen from one side only: turn it towards the driver
    if not a.get('caps') and sum(p.area*float(np.array(p.normal)@(E-np.array(p.center))) for p in o.data.polygons)<0:o.data.flip_normals()
    return add(g,m,o,sharp=45)
def slab(rows,d,n=None):
    # a sheet with thickness: rows of points, d the offset of its other side
    P=np.array(rows,float);Q=np.concatenate([P,(P+np.array(d))[:,::-1]],1);return grid(Q,cv=True,caps=True)
# ---- corner rails: windscreen pillars that run on as the frame above the doors, down to the tail
z0=S0
while T(z0)-B(z0)<.115:z0+=.01
end=CF['end'];zs=np.linspace(z0,end,400);arc=np.r_[0,np.cumsum(np.hypot(np.diff(zs),np.diff([T(z) for z in zs])))];ZR=np.interp(np.linspace(0,arc[-1],N_(46)),arc,zs)
for s in(-1,1):
    Q=[]
    for z in ZR:
        t,w=T(z),wtop(z);k=min(1,(t-B(z)-.02)/.115);d=.040 if slope(z)>.3 else .034
        a=roof(z,w-.090,.004);b=roof(z,w-.030,.004);c=np.array([side(z,t-.105*k,.004),t-.105*k,z+bow(w,z)]);a2=roof(z,w-.094,d*.62);a3=roof(z,w-.088,d);b2=roof(z,w-.050,d+.006);c3=c+[-d-.004,.012,0];c2=c+[-d*.55,-.006,0]
        Q.append([p*[s,1,1] for p in(a,b,c,c2,c3,b2,a3,a2)])
    strip(Q,lining,cv=True,caps=True)
# ---- roof lining, header, sun visors, lamp
RF,RR=q['rf'],(q['rr'] if q['rr']<9 else end);RR=min(RR,end)
Zr=np.linspace(RF-.01,RR+.02,N_(20));strip([[roof(z,x*(wtop(z)-.075),.030) for x in np.linspace(-1,1,N_(22))] for z in Zr],lining)
for z,k in((RF-.005,1),(RR+.01,-1)):
    if z>0 and not CF['rear']:continue
    strip([[roof(z,x,0)+[0,-h,k*v] for h,v in((.004,-.03),(.030,-.034),(.046,-.012),(.044,.030),(.030,.055),(.010,.05))] for x in np.linspace(-1,1,N_(24))*(wtop(z)-.07)],lining,cv=True,caps=True)
for s in(-1,1):
    zz=RF+.035;Q=[]
    for i in np.linspace(0,1,8):
        x=s*(.06+i*(wtop(zz)-.24));p=roof(zz,x,.045);e=.020*(1-(2*i-1)**6);Q.append([p+[0,0,-.0+.01-e*.4],p+[0,-.012,0],p+[0,-.016,.07],p+[0,-.012,.135+e*.4],p+[0,.002,.14+e*.4]])
    strip(Q,lining,cv=True,caps=True)
p=roof(RF+.09,0,.034);add(g,'mid',box(p+[0,-.008,0],[.10,.022,.14],.008));add(g,'ink',box(p+[0,-.020,.025],[.060,.003,.030],.001,1))
# ---- side: belt, door cards, armrests; pillars between the windows
zend=CF.get('wall',end-.12);ZD=np.linspace(S0-.02,zend,N_(26));fl=q['z0']+.13+(.10 if q.get('van') else 0)
def card(z,rows,s):b=B(z);return[[s*(side(z,b)-d),max(fl,b-h),z] for d,h in rows]
end_front=CF['side'][0][0] if CF['side'] else 9
for s in(-1,1):
    strip([card(z,((.006,-.030),(.030,-.034),(.060,-.026),(.074,-.004),(.078,.045),(.068,.085),(.030,.09)),s) for z in ZD],'soft',cv=False)
    strip([card(z,((.069,.080),(.074,.088),(.072,.165),(.066,.175)),s) for z in ZD],skin if trim!='paint' else 'mid',cv=False)
    strip([card(z,((.066,.170),(.070,.20),(.062,.34),(.055,.50),(.050,1.)),s) for z in ZD],'mid' if NAME!='van' else 'grey',cv=False)
    # trim strip and armrest on the front door
    a,b=max(S0+.16,DZ+.10),end_front-.10;Zd=np.linspace(a,b,N_(14));f=lambda z:min(1,(z-a)/.05,(b-z)/.05)
    o=grid([card(z,((.071,.108-.0),(.071+.010*max(.1,f(z)),.110),(.071+.010*max(.1,f(z)),.150),(.071,.152)),s) for z in Zd],cv=True,caps=True);add(g,trim,o,tint=TR,sharp=40)
    aw=.052;o=grid([card(z,[(.066,.205),(.080+aw*k_,.200+.012*(1-k_)),(.088+aw*k_,.212),(.084+aw*k_,.246),(.066,.285)],s) for z in np.linspace(a+.12,b,N_(14)) for k_ in[max(.05,min(1,(z-a-.12)/.14))]],cv=True,caps=True);add(g,skin if skin!='cloth' else 'soft',o,tint=grain,sharp=40)
    z=a+.20;p=np.array(card(z,((.118,.196),),s)[0])
    for i in range(3):add(g,'piano',box(p+[0,.006,i*.035],[.022,.010,.024],.003,1))
    z=a+.07;p=np.array(card(z,((.084,.130),),s)[0]);add(g,'steel',tube([p+[0,0,-.045],p+[-s*.022,.002,-.03],p+[-s*.024,.002,.03],p+[-s*.004,0,.05]],[.007,.006,.006,.004],n=N_(8),k=N_(10)))
    # loudspeaker
    z=min(a+.05,b-.1);p=np.array(card(z,((.060,.43),),s)[0]);p[1]=max(p[1],fl+.13);add(g,'black',lathe([(0,.010),(.070,.008),(.078,.004),(.082,0)],p,[-s,0,0],N_(28)));add(g,'steel',lathe([(.082,0),(.086,.006),(.090,0)],p,[-s,0,0],N_(28)))
    # the triangle at the foot of the windscreen pillar, where the mirror sits
    k0=q['cowl']+(.17 if not q.get('van') else .36);Rw=[]
    for z in np.linspace(S0-.02,k0,6):t=max(B(z)+.012,T(z)-.075);Rw.append([[s*side(z,y,.012),y,z] for y in np.linspace(B(z)+.0,t,5)])
    strip(Rw,'soft')
    # posts
    for z,hw in CF['side']:
        lean_=.42 if NAME in('hatch','sedan','suv') and z>.9 else .35 if NAME=='super' else 0;Q=[]
        for i in np.linspace(0,1,9):
            y0=B(z)-.02;zz=z;
            for _ in range(3):y=y0+i*(T(zz)-.085-y0);zz=z+lean_*(y-y0)
            x=side(zz,y);k=hw*(1.15-.3*i);Q.append([[s*(x-d),y,zz+v*k] for d,v in((.005,-1),(.030,-1),(.044,-.72),(.047,0),(.044,.72),(.030,1),(.005,1))])
        strip(Q,lining,cv=True,caps=True)
        if z==CF['side'][0][0]:
            # seat belt
            y=T(z)-.24;x=side(z,y);add(g,'black',box([s*(x-.055),y,z],[.014,.05,.034],.005));add(g,'mid',slab([[[s*(x-.062),y-.01,z-.022],[s*(x-.062),y-.01,z+.022]],[[s*(side(z,B(z))-.09),B(z)-.1,z+.02],[s*(side(z,B(z))-.09),B(z)-.1,z+.06]],[[s*(side(z,B(z))-.09),fl+.05,z+.04],[s*(side(z,B(z))-.09),fl+.05,z+.08]]],[-s*.002,0,0]))
    # closed corner behind the last side window
    if CF['rear']:
        yr,k=CF['rear'];Rw=[]
        for i in np.linspace(0,1,8):
            r=[]
            for u in np.linspace(0,1,8):
                y=B(yr)-.02;zz=yr
                for _ in range(4):y=B(zz)-.02+i*(T(zz)-.07-B(zz));zz=max(CF['side'][-1][0],yr-k*(y-B(yr)));zz=zz+(end+.02-zz)*u
                r.append([s*side(zz,y,.030),y,zz])
            Rw.append(r)
        strip(Rw,lining)
# ---- floor, tunnel, front wall
add(g,'floor',box([0,fl-.01,(S0+zend)/2],[2*W-.16,.03,zend-S0+.1],.01));xw=W-.10
add(g,'floor',box([0,(fl+YD-.2)/2,S0-.03],[2*xw,YD-.2-fl,.04],0))
for x,w_,h in((-.24,.055,.075),(-.40,.075,.055),(-.52,.075,.055)):add(g,'steel' if NAME in('super','coupe') else 'rubber',box([E[0]+.37+x,fl+.12,S0+.10],[w_,h,.014],.005,1,R('X',-.5)));add(g,'black',bar([E[0]+.37+x,fl+.13,S0+.09],[E[0]+.37+x,fl+.30,S0+.03],.007,n=6))
# ---- dashboard
def dash(z0_,x,grow=0):
    # the section of the dashboard at x, from the foot of the screen to the knees
    c=.030*(abs(x)/W)**2;f=DZ+.05*(abs(x)/W)**2.5;h=YD;return[(S0-.05,h+.004),(S0+.02,h+.004-c),((S0+f)/2-.02,h-c),(f-.045,h-.004-c),(f-.012,h-.018-c),(f+.002,h-.045-c),(f+.004,h-.075-c),(f-.004,h-.135-c),(f-.020,h-.150-c),(f-.012,h-.170-c),(f-.016,h-.27-c),(f-.050,h-.345-c),(f-.16,h-.37-c),(S0-.0,h-.34-c)]
xs=np.linspace(-1,1,N_(40));wd=XD(S0+.1)
strip([[[x*wd,y,z+bow(x*wd,S0)*(1,.9,.55,.15)[min(i,3)]*(i<4)] for i,(z,y) in enumerate(dash(0,x*wd))] for x in xs],'soft',cv=True,caps=True)
# a strip of trim all the way across, vents set into it
def face(x,y,o=0):
    d=dash(0,x);zz=[p[0] for p in d[4:11]][::-1];yy=[p[1] for p in d[4:11]][::-1];return np.array([x,y,float(np.interp(y,yy,zz))+o])
yt=YD-.105
def trimstrip(x0,x1,h=.026):
    Q=[]
    for i in np.linspace(0,1,N_(16)):
        x=x0+(x1-x0)*i;e=min(1,min(i,1-i)*14+.25);Q.append([face(x,yt+v*h*e,o) for v,o in((-1,-.004),(-1,.005),(-.8,.009),(.8,.009),(1,.005),(1,-.004))])
    add(g,trim,grid(Q,cv=True,caps=True),tint=TR,sharp=40)
trimstrip(.17,wd-.20);trimstrip(-wd+.17,E[0]-.17) if wd-.17>-E[0]+.18 else 0
def vent(x,y,r=.040,round_=True,w_=.06):
    p=face(x,y,.004)
    if round_:
        add(g,'piano',lathe([(0,.002),(r*.9,.002)],p,[0,0,1],N_(28)));add(g,'steel' if trim!='paint' else 'paint',lathe([(r*.90,0),(r*.92,.012),(r,.014),(r*1.08,.010),(r*1.1,-.004)],p,[0,0,1],N_(32)))
        for i in(-2,-1,0,1,2):h=math.sqrt(max(0,.8-(i*.36)**2))*r;add(g,'black',box(p+[0,i*r*.36,.007],[2*h,.004,.012],0,1,R('X',.4)))
        add(g,'steel',lathe([(0,.014),(.006,.013),(.008,.004)],p,[0,0,1],12))
    else:
        add(g,'piano',box(p,[w_*2,.056,.006],.002,1));add(g,'black',loop_([p+[a,b,.004] for a,b in rrect(w_,.028,.010)],.004))
        for i in(-2,-1,0,1,2):add(g,'mid',box(p+[0,i*.0105,.006],[w_*1.9,.0035,.012],0,1,R('X',.4)))
        add(g,'steel',box(p+[w_*.3,0,.013],[.010,.018,.006],.002,1))
def rrect(w,h,r,n=4):
    a=[]
    for k,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for i in range(n+1):u=(k+i/n)*pi/2;a.append((sx*(w-r)+r*math.cos(u),sy*(h-r)+r*math.sin(u)))
    return a
def loop_(pts,r,n=6):
    P=np.array(pts,float);t=np.roll(P,-1,0)-np.roll(P,1,0);t/=np.linalg.norm(t,axis=1)[:,None];Q=[];s=frame(t[0])[:,0]
    for p,d in zip(P,t):s=s-d*(s@d);s/=np.linalg.norm(s);u=np.cross(d,s);a=np.arange(n)/n*2*pi;Q.append(p+r*(np.outer(np.cos(a),s)+np.outer(np.sin(a),u)))
    return grid(Q,cu=True,cv=True)
RD=NAME in('coupe','hatch','super')
vent(wd-.095,yt,.040,RD,.055);vent(-wd+.085,yt,.036,RD,.045)
for x in(.045,.125) if RD else(.085,):vent(x,yt,.034,RD,.075)
# glove box
for a,b in(((.20,YD-.185),(wd-.12,YD-.185)),((.20,YD-.30),(wd-.12,YD-.30)),((.20,YD-.185),(.20,YD-.30)),((wd-.12,YD-.185),(wd-.12,YD-.30))):
    P_=[face(a[0]+(b[0]-a[0])*i,max(a[1]+(b[1]-a[1])*i,YD-.262),.001) for i in(0,.5,1)];add(g,'piano',tube(P_,.0022,n=4,k=4))
add(g,'steel',box(face(.2+(wd-.32)/2,YD-.20,.004),[.07,.010,.008],.003,1))
# ---- screen in the middle with a map: streets, the way, an arrow
sc=face(.085,YD-.005,.0)+[0,.045,.012];sw,sh=(.125,.070) if NAME!='super' else(.075,.050)
if NAME=='van':sw,sh=.085,.052
Rs=frame(np.array([-.18,.16,1.]));at=lambda x,y,z=0:sc+Rs@np.array([x,y,z])
def flat(m,x,y,w,h,z,rot=0):o=box([0,0,0],[w,h,.0010],0,1,R('Z',rot));move(o,[x,y,z]);add(g,m,move(o,sc,Rs))
add(g,'piano',move(box([0,0,-.007],[2*sw,2*sh,.016],.006,2),sc,Rs))
for i in range(3 if SMALL else 7):
    u=(-.85+1.7*i/(2 if SMALL else 6))*sw;flat('dim',u,0,.003,1.72*sh,.0016)
for v in(-.6,-.1,.45):flat('dim',0,v*sh,1.84*sw,.003,.0016)
flat('route',-.02,-.32*sh,.007,1.1*sh,.0026);flat('route',.0,.23*sh,.047,.007,.0026);flat('route',.0225,.52*sh,.007,.6*sh,.0026);o=mesh([(-.009,-.008,0),(0,-.003,0),(.009,-.008,0),(0,.014,0)],[(0,1,3),(1,2,3)],False);move(o,[-.02,-.35*sh,.0040]);add(g,'ink',move(o,sc,Rs))
flat('blue',.70*sw,-.72*sh,.36*sw,.16*sh,.0030)
# knobs for the heating
for i,x in enumerate((.02,.085,.150)):
    p=face(x,YD-.215,.0);add(g,'black',lathe([(0,.024),(.017,.023),(.020,.018),(.021,0)],p,[0,0,1],N_(24)));add(g,'steel',lathe([(.021,.004),(.025,.005),(.026,0)],p,[0,0,1],N_(24)));add(g,'ink',box(p+[0,.012,.0245],[.0022,.009,.001],0))
    if i<2:
        for k in range(2):add(g,'piano',box(face(x+.0325,YD-.200-.028*k,.004),[.020,.018,.008],.002,1))
# ---- steering wheel. Everything around it is worked out from the eye: through its upper half one looks at the dials
tilt=CF.get('tilt',.36);ax_=np.array([0,math.sin(tilt),math.cos(tilt)]);C0=E+[0,-CF.get('drop',.335),-CF['reach']+.215+(.02 if NAME=='van' else 0)];r_=CF['rim'];F=np.c_[[1,0,0],np.cross(ax_,[1,0,0]),ax_]
rim=lambda a,r=r_,z=0:F@np.array([math.cos(a)*r,(max(math.sin(a),-.80) if CF.get('flat') else math.sin(a))*r,z])
n=44 if SMALL else 64;add('steer','walnut' if trim=='walnut' and 0 else 'coal' if NAME!='super' else 'suede',grid([[rim(a,r_+.0145*math.cos(b),.0165*math.sin(b)) for b in np.arange(10 if not SMALL else 7)/(10 if not SMALL else 7)*2*pi] for a in np.arange(n)/n*2*pi],cu=True,cv=True))
if seam=='paint' or NAME=='super':add('steer','paint',grid([[rim(a,r_+.0152*math.cos(b),.0172*math.sin(b)) for b in np.arange(8)/8*2*pi] for a in np.linspace(pi/2-.05,pi/2+.05,4)],cv=True))
sp={2:(-.12,pi+.12),3:(.10,pi-.10,-pi/2),4:(.16,pi-.16,-pi/2-.5,-pi/2+.5)}[CF['spokes']]
for a in sp:
    wide=.034 if CF['spokes']==2 else .024;Q=[]
    for r in(.035,.075,.12,r_-.004):
        e=np.array([math.cos(a),math.sin(a)]);t=np.array([-e[1],e[0]]);w=wide*(1.35-.6*(r-.035)/(r_-.04));rr=min(r,.80*r_ if CF.get('flat') and e[1]<-.9 else 9);z=-.024*(1-r/r_);Q.append([F@np.array([*(e*rr+t*w*v),z+h]) for v,h in((-1,.002),(-.8,.009),(.8,.009),(1,.002),(.8,-.010),(-.8,-.010))])
    add('steer','steel' if NAME in('coupe','super') else 'mid',grid(Q,cv=True,caps=True),sharp=35)
    if abs(math.sin(a))<.3:
        for i,j in((-.3,.0),(.35,.0)):add('steer','piano',move(box([0,0,0],[.018,.018,.006],.004,1),F@np.array([math.cos(a)*(.088+i*.05),math.sin(a)*(.088+i*.05),.000]),F))
o=loft([[-.030,.050,.036,0,2.6],[-.012,.060,.046,0,2.8],[.006,.056,.043,0,2.8],[.016,.040,.030,0,2.4],[.019,.012,.010,0,2]],n=N_(28));add('steer','soft',move(o,[0,0,0],F));o=lathe([(0,.0215),(.013,.021),(.016,.017)],n=N_(20),axis=(0,0,1));add('steer','steel',move(o,[0,0,0],F))
add(g,'black',bar(C0-ax_*.025,C0-ax_*.20,.034,.040,n=N_(16)))
for s in(-1,1):add(g,'black',tube([C0-ax_*.07+F[:,0]*s*.03,C0-ax_*.065+F[:,0]*s*.10+F[:,1]*.012,C0-ax_*.055+F[:,0]*s*.155+F[:,1]*.022],[.007,.006,.008],n=N_(8),k=8))
if NAME in('super','coupe'):
    for s in(-1,1):add(g,'cast',move(loft([[-.003,.016,.050,.025,2.6],[.003,.016,.050,.025,2.6]],n=16),C0-ax_*.040+F[:,0]*s*.105,F))
# ---- dials
aim=C0+F[:,1]*(.090 if NAME!='van' else .115);d=aim-E;PD=E+d*((DZ+.012-E[2])/d[2]);nd=E-PD;nd/=np.linalg.norm(nd);nd=nd*.55+np.array([0,0,1])*.45;nd/=np.linalg.norm(nd);FD=np.c_[[1,0,0],np.cross(nd,[1,0,0]),nd];Rr=.052;dp=[PD+FD@np.array([s*.066,0,0]) for s in(-1,1)]
put=lambda o,p:move(o,p,FD)
o=loft([[-.006,.150,.074,0,3.2],[-.002,.150,.074,0,3.2]],n=N_(40));add(g,'piano',put(o,PD))
def dial(p,nums,r,red=None):
    for i,(t,big) in enumerate(nums):
        a=-2.25+4.5*i/(len(nums)-1);u=np.array([math.sin(a),math.cos(a),0]);l=.16 if big else .09;add(g,'route' if red and i>=red else 'ink',put(box(u*r*(.96-l/2),[.0020 if big else .0011,r*l,.0006],0,1,R('Z',-a)),p))
        if t:add(g,'ink',put(move(text(t,r*.215,.0),u*r*.655+[0,0,.0006]),p),sharp=10)
    add(g,'steel',put(lathe([(r,.0),(r*1.02,.006),(r*1.07,.006),(r*1.09,-.001)],n=N_(44),axis=(0,0,1)),p));add(g,'black',put(lathe([(0,.0085),(.0065,.0075),(.0075,.001)],n=16,axis=(0,0,1)),p))
K=CF['kmh'];st=20;dial(dp[0],[(str(v) if v%40==0 else '',v%20==0) for v in range(0,K+1,10)] if K<300 else [(str(v) if v%60==0 else '',v%20==0) for v in range(0,K+1,10)],Rr)
top_=8 if NAME!='super' else 9;dial(dp[1],[(str(i//2) if i%2==0 else '',i%2==0) for i in range(2*top_+1)],Rr,red=2*top_-3)
add(g,'ink',put(move(text('km/h',.0075,.0),[0,-Rr*.52,.0006]),dp[0]));add(g,'ink',put(move(text('x1000',.0065,.0),[0,-Rr*.52,.0006]),dp[1]))
add('needle','orange' if trim!='walnut' else 'ink',put(tube([[0,-.010,.004],[0,.040,.004]],[.0020,.0007],n=5,straight=True),[0,0,0]))
MAT['orange']=((.85,.16,.03),.4,0,0,.7)
# hood over them
Q=[]
for a in np.linspace(-.28,pi+.28,N_(30)):
    c,s=math.cos(a),math.sin(a);e=lambda w,h,z:PD+FD@np.array([np.sign(c)*abs(c)**.72*w,np.sign(s)*abs(s)**.72*h-.006,z]);Q.append([e(.156,.076,-.02),e(.158,.079,.045),e(.163,.085,.058),e(.170,.092,.054),e(.176,.098,.02),e(.185,.10,-.12),e(.150,.070,-.12)])
strip(Q,'soft',cv=True,caps=True)
# ---- mirror, on the glass
zm=RF-.02
while T(zm)-.105-.02>max(E[1]+.045,YD+.20) and zm>S0+.10:zm-=.01
if NAME=='van':zm=None
if zm:
    p=roof(zm,0,.0);c=p+[0,-.085,.075];nm=(E-c)/np.linalg.norm(E-c)+np.array([0,0,1.]);Fm=frame(nm);w_,h_=.115,.030;o=loft([[-.018,w_*.8,h_*.7,0,3],[-.010,w_,h_,0,3.4],[.004,w_*1.03,h_*1.08,0,3.6],[.006,w_*.99,h_*1.0,0,3.6]],n=N_(36));add(g,'black',move(o,c,Fm));o=loft([[.0062,w_*.97,h_*.95,0,3.6],[.0068,w_*.965,h_*.945,0,3.6]],n=N_(36));add(g,'reflector',move(o,c,Fm));add(g,'black',tube([p+[0,-.006,.004],p+[0,-.03,.03],c-Fm[:,2]*.01],[.016,.009,.008],n=N_(10),k=8))
# ---- seats
def seat(cx,zc,yh,w=.225,back=.62,head=True,m=skin,ly=.33):
    # yh: top of the cushion; zc: where the back begins
    k=w/.225;n=N_(40)
    o=loftn([[-.50,.17*k,.035,-.055,3],[-.46,.215*k,.060,-.052,3.4],[-.30,.232*k,.070,-.050,3.6],[-.06,.222*k,.065,-.070,3.4],[.02,.19*k,.050,-.085,3]],N_(40),n=n);P_=co(o);up=P_[:,1]>-.03;ed=np.clip((abs(P_[:,0])-.155*k)/.04,0,1);P_[:,1]+=up*(ed*.022*np.clip((.232*k-abs(P_[:,0]))/.02,0,1)-(1-ed)*(.008-.008*np.abs(np.cos((P_[:,2]+.02)/.075*pi))**.5));add(g,m,move(setco(o,P_),[cx,yh,zc]),tint=grain,tris=380 if SMALL else 1300)
    o=loftn([[0,.19*k,.045,0,3],[.05,.225*k,.062,0,3.4],[.25,.236*k,.066,0,3.6],[.43,.215*k,.056,0,3.2],[.55,.165*k,.044,0,2.8],[.60,.10*k,.022,0,2.4]],N_(44),n=n);P_=co(o);P_[:,2]*=back/.60;fr=P_[:,1]>.015;ed=np.clip((abs(P_[:,0])-.15*k)/.04,0,1);P_[:,1]+=fr*(ed*.030*np.clip((.236*k-abs(P_[:,0]))/.02,0,1)*np.clip((back*.8-P_[:,2])/.1,0,1)-(1-ed)*(.008-.008*np.abs(np.cos(P_[:,2]/.075*pi))**.5))
    th=ly;Q=np.c_[P_[:,0]+cx,yh-.03+P_[:,2]*math.cos(th)+P_[:,1]*math.sin(th),zc+P_[:,2]*math.sin(th)-P_[:,1]*math.cos(th)];setco(o,Q);fix(o);add(g,m,o,tint=grain,tris=420 if SMALL else 1500)
    on=lambda x,u,v:np.array([cx+x,yh-.03+u*math.cos(th)+v*math.sin(th),zc+u*math.sin(th)-v*math.cos(th)])
    if seam:
        for s in(-1,1):add(g,seam,tube([on(s*.150*k,u,.0630 if .1<u<back*.7 else .056) for u in np.linspace(.09,back*.80,8)],.0032,n=5,k=N_(16)))
    if head:
        o=loftn([[0,.10,.030,0,3],[.02,.125,.045,0,3.2],[.10,.130,.048,0,3.2],[.155,.115,.040,0,3],[.175,.07,.020,0,2.6]],N_(16),n=N_(28));P_=co(o);u=back+.035+P_[:,2];th2=th-.12;setco(o,np.c_[P_[:,0]+cx,yh-.03+u*math.cos(th)+P_[:,1]*math.sin(th2),zc+u*math.sin(th)-P_[:,1]*math.cos(th2)-.015]);fix(o);add(g,m,o,tint=grain,tris=200 if SMALL else 420)
        for s in(-1,1):add(g,'cast',bar(on(s*.05,back-.05,0),on(s*.05,back+.06,0),.006,n=6))
yh=max(fl+.13,E[1]-.70);zc=E[2]+.13
low=.60 if NAME in('coupe','super') else .60;sx=abs(E[0])
if NAME=='van':
    seat(-sx,zc,yh);seat(sx-.0,zc,yh,.235)
    # parcels on the passenger's seat, papers on the dashboard, a cup
    o=box([sx,yh+.16,zc-.20],[.36,.24,.30],.004,1,R('Y',.12));add(g,'card',o);add(g,'sand',box([sx,yh+.2815,zc-.20],[.05,.002,.302],0,1,R('Y',.12)));add(g,'card',box([sx+.03,yh+.34,zc-.18],[.22,.12,.20],.004,1,R('Y',-.25)));add(g,'paper',box([sx-.05,yh+.2835,zc-.28],[.10,.001,.07],0,1,R('Y',.12)))
    p=np.array([.40,YD+.008,DZ-.03]);add(g,'card',box(p,[.22,.006,.16],.002,1,R('Y',.15)));add(g,'paper',box(p+[0,.004,0],[.20,.002,.145],0,1,R('Y',.17)));add(g,'steel',box(p+[-.01,.008,-.07],[.07,.010,.02],.002,1,R('Y',.15)))
    for i in range(4 if SMALL else 7):add(g,'dim',box(p+[.0,.0056,-.045+.015*i],[.15-.03*(i%3),.0006,.003],0,1,R('Y',.17)))
    p=np.array([.17,YD+.0,DZ-.06]);add(g,'paper',lathe([(.026,0),(.036,.095),(.034,.095),(.033,.085),(0,.085)],p,[0,1,0],N_(24)));add(g,'mid',lathe([(.037,.094),(.038,.100),(.034,.106),(0,.106)],p,[0,1,0],N_(24)))
else:
    seat(-sx,zc,yh,back=low);seat(sx,zc,yh,back=low)
if CF['bench']:
    z=CF['bench'];y=max(fl+.16,min(yh+.05,T(z+.25)-.80));bk_=min(.60,(T(z+.30)-.10-y)/math.cos(.4))
    for s in(-1,1):seat(s*.36,z+.12,y,w=.30 if NAME!='coupe' else .24,back=max(.40,bk_-.10),head=NAME!='coupe' and bk_>.5,ly=.40)
    zz=z+.12+.35
    add(g,'floor',box([0,fl-.01,(zend+zz)/2],[2*W-.2,.03,zz-zend+.1],.0,1));add(g,'floor',box([0,(fl+B(zz))/2,zz-.02],[2*XD(zz)+.04,B(zz)-fl-.02,.03],.0,1))
    # the lid behind the window, seen at too low an angle for the body to show it
    if NAME in('coupe','sedan'):strip([[roof(z_,x*(wtop(z_)-.09),.002) for x in np.linspace(-1,1,8)] for z_ in np.linspace(q['rb']-.08,L/2-.12,6)],'paint')
    # shelf below the rear window
    strip([[[x*(XD(zz+.02)-.0),B(z_)-.01,z_] for x in np.linspace(-1,1,8)] for z_ in np.linspace(zz-.06,end+.05,5)],lining if lining=='night' else 'mid')
if CF.get('wall') is not None:
    zz=CF['wall'];x1=side(zz,B(zz))-.03;yt_=T(zz)-.02;m='grey' if NAME=='van' else 'suede'
    if NAME=='van':
        a,b,c,d=.42,1.52,1.92,0   # a window into the load space
        for p,s in(([0,(fl+b)/2,zz],[2*x1,b-fl,.03]),([0,(c+yt_)/2,zz],[2*x1-.2,yt_-c,.03]),([(x1+a)/2,(b+c)/2,zz],[x1-a,c-b,.03]),([-(x1+a)/2,(b+c)/2,zz],[x1-a,c-b,.03])):add(g,m,box(p,s,.0,1))
        add(g,'black',loop_([[x,(b+c)/2+y,zz-.017] for x,y in rrect(a,.20,.05)],.012));add(g,'piano',box([0,(b+c)/2,zz+.03],[2*a+.04,c-b+.04,.004],0,1))
    else:
        y1=B(zz)+.045;add(g,m,box([0,(fl+y1)/2,zz],[2*x1,y1-fl,.04],.01));wt_=wtop(zz)
        for s in(-1,1):strip([[[s*(wt_*.62),y,zz],[s*side(zz,y,.02),y,zz],[s*side(zz,y,.02),y,zz+.04]] for y in np.linspace(y1-.02,T(zz)-.05,6)],m)
        # the engine under its louvred lid
        add(g,'matt',box([0,y1-.06,1.36],[2*x1-.1,.02,1.44],0,1))
        for i in range(6):
            z_=zz+.10+i*.15;strip([[roof(z_+v,x*(wtop(z_)-.06),.012+v*.25) for x in np.linspace(-1,1,8)] for v in(0,.055,.11)],'matt')
        for s in(-1,1):strip([[[s*(wtop(z_)-.05),y1-.06,z_],[s*(wtop(z_)-.05),T(z_)-.01,z_]] for z_ in np.linspace(zz,1.7,8)],'matt')
# ---- console
if CF['con'] is not None:
    h=CF['con'];y0=yh-.06+h;zf,zr_=DZ-.0,E[2]+.32;Q=[]
    for i in np.linspace(0,1,N_(14)):
        z=zf+(zr_-zf)*i;y=y0+(.10*(1-i/.25)**2 if i<.25 else 0)+(.075 if i>.72 else 0)*min(1,max(0,(i-.72)/.08));w=.095;Q.append([[-w,fl,z],[-w,y-.02,z],[-w+.016,y,z],[w-.016,y,z],[w,y-.02,z],[w,fl,z]])
    strip(Q,'soft',cv=True,caps=True);zg=zf+.30
    o=slab([[[x,y0+.0005,z] for x in np.linspace(-.070,.070,6)] for z in np.linspace(zf+.18,zf+.50,8)],[0,.004,0]);fix(o);add(g,trim if trim!='paint' else 'piano',o,tint=TR)
    b_=np.array([0,y0+.005,zg]);add(g,'coal',lathe([(.040,0),(.034,.012),(.026,.030),(.014,.048),(.008,.055)],b_,[0,1,.12],N_(16)))
    add(g,'steel',bar(b_+[0,.045,.005],b_+[0,.105,.012],.0055,n=8));add(g,'paint' if NAME=='coupe' else 'walnut' if trim=='walnut' else 'steel' if NAME=='super' else 'coal',ball(b_+[0,.120,.014],[.023,.026,.023],N_(18)));add(g,'steel',lathe([(.040,0),(.044,.004),(.047,0)],b_,[0,1,0],N_(24)))
    for s in(-1,1):p=np.array([s*.033,y0+.004,zg+.13]);add(g,'piano',lathe([(.028,.0025),(0,.0025)],p,[0,1,0],N_(20)));add(g,'steel',lathe([(.028,.002),(.031,.006),(.034,0)],p,[0,1,0],N_(24)))
    if NAME!='super':add(g,'black',tube([[.062,y0+.01,zg+.24],[.062,y0+.035,zg+.16],[.062,y0+.055,zg+.06]],[.012,.010,.013],n=N_(10),k=8))
if CF.get('rugged'):
    # grab handle, compass on the dashboard
    add(g,'coal',tube([face(.36,YD-.045,.0),face(.38,YD-.040,.045),face(.62,YD-.040,.045),face(.64,YD-.045,.0)],.014,n=N_(12),k=N_(18)));p=np.array([.085,YD+.03,S0+.12]);add(g,'black',ball(p,[.038,.036,.038],N_(18)));add(g,'glass',ball(p+[0,.006,.012],[.031,.029,.031],N_(16)))
if trim=='walnut':
    p=face(wd*.62,yt,.010);add(g,'steel',lathe([(.024,0),(.026,.006),(.029,0)],p,[0,0,1],N_(28)));add(g,'paper',lathe([(0,.002),(.024,.002)],p,[0,0,1],N_(28)));add(g,'black',box(p+[0,.007,.004],[.0016,.015,.001],0));add(g,'black',box(p+[.005,-.002,.004],[.012,.0016,.001],0,1,R('Z',-.3)))
# ---- wipers: the blade lies along x at rest; it turns around the direction in which the screen looks
zw=S0-.005;s=slope(S0+.18);nw=np.array([0,1,-s]);nw/=np.linalg.norm(nw);u=np.array([1,0,0]);lw=.52 if NAME not in('van',) else .62
v=np.cross(nw,u);add('wiper','black',tube([nw*.010,u*lw*.25+nw*.014,u*lw*.62+nw*.009],[.007,.005,.003],n=6,k=8));add('wiper','rubber',tube([u*lw*.18-v*.0+nw*.006,u*lw*.6+nw*.006,u*lw*1.02+nw*.006],[.004,.005,.004],n=5,k=6));add('wiper','black',lathe([(0,.022),(.012,.020),(.014,0)],[0,0,0],nw,12))
piv=[(roof(zw+.012,x,-.012)).round(4).tolist() for x in((-.56*W/.93,.02) if NAME!='van' else(-.66,.0))]
if __name__=='__main__':
    keep=.45 if SMALL else .75
    for k_,G_ in G.items():
        if k_!='cabin':continue
        for i,(o,m,t,s) in enumerate(G_):
            n=sum(len(p.vertices)-2 for p in o.data.polygons)
            if n>1600 or SMALL and n>420:mod(o,'DECIMATE',ratio=max(keep,350/n));smooth(o)
    if 'count' in sys.argv:
        c={}
        for G_ in G.values():
            for o,m,t,s in G_:k=(m,len(o.data.vertices)//200*200);c[k]=c.get(k,0)+sum(len(p.vertices)-2 for p in o.data.polygons)
        print(sorted(c.items(),key=lambda a:-a[1])[:22])
    out=collect();import kit;W0={'steer':C0,'needle':dp[0],'wiper':(0,9,0)};kit.shade(out,W0,24 if 'look' in sys.argv else 64,far=1.1,ground=True)
    v=lambda a:[round(float(x),5) for x in a]
    # sun: how the light comes in (half width, roof, front and back edge of the roof; belt, first and last window, post)
    fr0=CW+.15;last=CF['rear'][0] if CF['rear'] else CF['side'][-1][0]
    meta=dict(eye=v(E),steer=dict(p=v(C0),a=v(ax_)),dials=[v(p) for p in dp],n=v(nd),kmh=K,rpm=top_,wipe=dict(p=piv,n=v(nw)),sun=[v([side(E[2],E[1]),T(E[2]),RF,min(RR,end) if CF['rear'] else 99]),v([B(E[2])+.03,fr0,last,CF['side'][0][0]])])
    save(sys.argv[2]+'/%s-in%s.bin'%(NAME,'-s' if SMALL else ''),out,meta);print(json.dumps(meta))
    if 'look' in sys.argv:
        from numpy import array as A_
        import importlib.util
        b=open('../../cars/%s.bin'%('cars' if NAME in('hatch','sedan','suv','van') else NAME),'rb').read();l=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+l])[NAME];o_=4+l;gg=lambda t,q_:np.frombuffer(b,t,q_[1],o_+q_[0]);P=gg('<f4',H['p']).reshape(-1,3).astype(float);T_=gg('<u2',H['t']).reshape(-1,3);N=gg('i1',H['n']).reshape(-1,4)[:,:3]/127.
        cen=P[T_].mean(1);nn=np.cross(P[T_[:,1]]-P[T_[:,0]],P[T_[:,2]]-P[T_[:,0]]);vis=(nn*(E-cen)).sum(1)>0;out['body']=[P,N,T_[vis].astype(int),np.ones((len(P),3)),np.tile([.3,0,1,0],(len(P),1)),np.ones(len(P))]
        kit.look(out,'/tmp/o/cab-'+NAME+'-%d.jpg',[(tuple(E),tuple(E+[0,-.02,-1]),21),(tuple(E),tuple(E+[.9,-.15,-.5]),21),(tuple(E+[.0,0,0]),tuple(E+[.7,-.1,1]),21)],where=W0,size=(900,560),smp=20)
