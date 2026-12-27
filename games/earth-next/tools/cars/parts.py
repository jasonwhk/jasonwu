# Wheels, lamps, chrome and cabin of the supercar and the open classic. python parts.py super|open <out folder> [small] [quick] [look]
import sys
from kit import *
NAME=sys.argv[1];reset()
d=np.load('out/%s.npz'%NAME);t=np.load('out/%s_t.npz'%NAME)
P=d['P'][:,[0,2,1]];T=d['tri'].reshape(-1,3);T=d['vi'][T]
BP=np.r_[P*[-1,1,1],P];BT=np.r_[T,T[:,::-1]+len(P)];BV=BVHTree.FromPolygons(BP.tolist(),BT.tolist())
def hit(p,v):
    c=BV.ray_cast(Vector(p),Vector(v).normalized());assert c[0] is not None,(p,v);n=np.array(c[1]);return np.array(c[0]),n if n@np.array(v)<0 else -n
fr=lambda x,y,b=0:hit((x,y,-4),(0,0,1))[0]+[0,0,-b]
bk=lambda x,y,b=0:hit((x,y,4),(0,0,-1))[0]+[0,0,b]
dn=lambda x,z,b=0:hit((x,3,z),(0,-1,0))[0]+[0,b,0]
g='parts'
def rounded(cx,cy,w,h,r,n=8):
    a=[];
    for k,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for i in range(n+1):q=(k+i/n)*pi/2;a.append((cx+sx*(w-r)+r*math.cos(q),cy+sy*(h-r)+r*math.sin(q)))
    return a
def loop(pts,r,n=8):
    # a closed tube through 3d points
    P=np.array(pts,float);T=np.roll(P,-1,0)-np.roll(P,1,0);T/=np.linalg.norm(T,axis=1)[:,None];Q=[];s=frame(T[0])[:,0]
    for p,t in zip(P,T):s=s-t*(s@t);s/=np.linalg.norm(s);u=np.cross(t,s);a=np.arange(n)/n*2*pi;Q.append(p+r*(np.outer(np.cos(a),s)+np.outer(np.sin(a),u)))
    return grid(Q,cu=True,cv=True)
def disc_(g,x,r1,r0,n=100):
    for s in(-1,1):
        o=grid([[[x+s*.012,r*math.cos(a),r*math.sin(a)] for r in np.linspace(r0,r1,8)] for a in np.arange(n)/n*2*pi],cu=True)
        if o.data.polygons[0].normal.x*s<0:o.data.flip_normals()
        def tint(P,N,C,X):
            a=np.arctan2(P[:,2],P[:,1]);r=np.hypot(P[:,1],P[:,2]);i=np.round(a/(2*pi)*n).astype(int);j=np.round((r-r0)/(r1-r0)*7).astype(int);h=((i+j)%5==0)&(j>0)&(j<7);C[h]=.01;X[h,1]=0;X[h,0]=.9
        add(g,'disc',o,tint=tint)
    add(g,'cast',lathe([(r1,-.012),(r1,.012)],[x,0,0],n=n//2))
if NAME=='super':
    w=.118
    prof=[(.268,-.82),(.276,-.97),(.290,-1.0),(.312,-.98),(.330,-.90),(.340,-.74),(.3445,-.45),(.345,0),(.3445,.45),(.340,.74),(.330,.90),(.312,.98),(.290,1.0),(.276,.97),(.268,.82)]
    def wave(a,r,h):
        if r<.325:return 0
        t=h/w;k=(a*84/(2*pi)+t*3.2)%4
        return -.006 if min(abs(abs(t)-.18),abs(abs(t)-.55))<.05 or(1.2<k<2.1 and abs(t)>.55) else 0
    pr=[]
    for (r0_,h0),(r1_,h1) in zip(prof,prof[1:]):
        k=5 if r0_>.338 and r1_>.338 else 1
        pr+=[(r0_+(r1_-r0_)*i/k,h0+(h1-h0)*i/k) for i in range(k)]
    pr.append(prof[-1]);add('wheel','rubber',lathe([(r,h*w) for r,h in pr],n=84,wave=wave),sharp=30)
    o=text('NACHTIGALL  1770',.020,.0006)
    # rim: barrel, lip, five split spokes that sweep in to the hub
    add('wheel','dark',lathe([(.272,-.108),(.264,-.100),(.255,-.070),(.248,-.02),(.246,.06),(.262,.100),(.270,.106)],n=64));add('wheel','steel',lathe([(.270,-.104),(.2735,-.112),(.271,-.116),(.262,-.114),(.257,-.104),(.262,-.098)],n=80))
    for i in range(5):
        a=i/5*2*pi
        for s in(-1,1):
            Q=[]
            for t_ in np.linspace(0,1,12):
                r=.040+.222*t_;an=a+s*(.05+.235*t_**1.5)*1.0;x=-.060-.046*t_**1.6+.012*math.sin(t_*pi);wd=.0155-.0035*t_+.012*(1-t_)**6+.006*t_**8;th=.017-.004*t_
                e=np.array([0,math.cos(an),math.sin(an)]);u=np.array([0,-math.sin(an),math.cos(an)]);c=e*r
                Q.append([c+u*k*wd+[x+h*th,0,0] for k,h in((-1,.55),(-.95,-.15),(-.62,-.5),(0,-.40),(.62,-.5),(.95,-.15),(1,.55),(.7,1),(-.7,1))])
            add('wheel','steel',grid(Q,cv=True,caps=True),sharp=32)
    add('wheel','steel',lathe([(0,-.074),(.020,-.074),(.026,-.070),(.030,-.060),(.056,-.052),(.060,-.040),(.058,-.02),(.05,0),(0,0)],n=30));add('wheel','red' if 0 else 'gold',lathe([(0,-.090),(.014,-.090),(.0225,-.086),(.024,-.070)],n=6))
    disc_('wheel',.004,.198,.112);add('wheel','black',lathe([(0,-.012),(.10,-.012),(.115,-.004),(.115,.006)],[.004,0,0],n=36))
    for s in(-1,1):
        for z,an in((-1.42,.25),(1.32,pi+.0-.25)):
            # brake calliper, standing still behind the spokes
            Q=[]
            for a in np.linspace(-.42,.42,12):
                e=min(1,.72+abs(abs(a)-.42)*3);c=np.array([0,math.sin(an+a),math.cos(an+a)]);Q.append([np.array([s*(.88+h),.345,z])+c*(.168+v*e*.040) for h,v in((-.034,-1),(.028,-1),(.036,-.6),(.036,.6),(.028,1),(-.034,1))])
            add(g,'gold',grid(Q,cv=True,caps=True),sharp=40)
    # splitter below the nose
    X_=np.linspace(-.90,.90,41);fz=lambda x:-(2.285-.30*(abs(x)/.975)**2.6)
    add(g,'black',grid([[[x,y,fz(x)+z] for y,z in((.128,-.045),(.140,-.050),(.146,-.040),(.148,.22),(.126,.22))] for x in X_],cv=True,caps=True),sharp=50)
    for s in(-1,1):
        add(g,'matt',grid([[[s*(.835+.10*k),y,z] for k,y in((0,.118),(1,.122),(1.25,.130),(1.05,.137),(0,.142))] for z in np.linspace(-.92,.88,24)],cv=True,caps=True),sharp=50)
        # blades in the front openings and a canard
        add(g,'black',box([s*.665,.300,-1.975],[.33,.010,.13],.003,1));add(g,'black',box([s*.60,.30,-2.02],[.010,.13,.10],.003,1))
        # mirrors: a pod on a thin arm
        b=np.array([s*.80,.835,-.52]);c=np.array([s*1.005,.925,-.50]);add(g,'black',tube([b,b+[s*.07,.045,.0],c+[-s*.05,-.012,.01]],[.016,.011,.013],n=10,k=10))
        o=loftn([[-.085,.02,.012,.0,2.2],[-.07,.055,.032,.0,2.4],[-.02,.085,.050,0,2.6],[.035,.092,.055,0,2.8],[.048,.090,.053,0,2.8]],18,n=32);add(g,'paint',move(o,c));o=loft([[.0485,.084,.048,0,2.8],[.0495,.083,.047,0,2.8]],n=32);add(g,'reflector',move(o,c))
        # tail lamps: a loop of light in the dark band, with a second line inside
        pt=lambda x,y,b=0:[s*x,y,bk(s*x*.0+s*min(x,.78),.665)[2]+b]
        zz=lambda x:2.215-.10*(x/.975)**3
        add(g,'red',loop([[s*x,y,zz(x)] for x,y in rounded(.60,.668,.165,.050,.030)],.0085));add(g,'red',tube([[s*x,.668,zz(x)] for x in np.linspace(.47,.73,8)],.0045,n=6));add(g,'matt',box([s*.60,.668,2.165],[.34,.12,.03],.01))
    add(g,'red',tube([[x,.742,2.232-.10*(abs(x)/.975)**3] for x in np.linspace(-.42,.42,16)],.0035,n=6))
    # exhaust: two pipes in the middle, in a dark plate; the fins of the diffuser
    yb=.468;zc_=bk(0,yb)[2];add(g,'black',grid([[[x,y,zc_+b] for x,y in rounded(0,yb,w_,h_,.05)] for w_,h_,b in((.215,.068,-.06),(.215,.068,.006),(.205,.058,.010),(.200,.054,.002),(.02,.01,.002))],cv=True,caps=True),sharp=30)
    for s in(-1,1):
        p=bk(s*.115,yb);add(g,'steel',lathe([(.040,-.10),(.0445,-.06),(.0465,.045),(.0445,.052),(.0410,.050),(.0395,.03),(.0385,-.06)],p,[0,.03,1],32));add(g,'matt',lathe([(.040,-.02),(0,-.02)],p,[0,.03,1],24));add(g,'black',lathe([(.047,.004),(.056,.003),(.058,-.01)],p,[0,.03,1],32))
    for x in(-.44,-.22,0,.22,.44):
        add(g,'black',grid([[[x-.005,y0,z],[x+.005,y0,z],[x+.005,y1,z],[x-.005,y1,z]] for z,y0,y1 in((1.86,.13,.17),(2.05,.135,.27),(2.20,.155,.325),(2.285,.20,.335))],cv=True,caps=True),sharp=30)
    add(g,'red',box([0,.235,2.255],[.10,.022,.02],.004))
    # antenna fin of the roof, badge letters on the tail
    o=text('APPASSIONATA',.036,.0015);P_=co(o)
    add(g,'chrome',setco(o,[bk(x,.795+y,.001+z_)[:] for x,y,z_ in P_]))
else:
    # ---- wire wheel with a white band
    w=.074;prof=[(.232,-.80),(.240,-.93),(.246,-.975),(.249,-.985),(.284,-1.03),(.288,-1.02),(.300,-.96),(.314,-.84),(.324,-.66),(.329,-.36),(.330,0),(.329,.36),(.324,.66),(.314,.84),(.300,.96),(.284,1.03),(.246,.975),(.232,.80)]
    def wave(a,r,h):
        t=abs(h/w)
        return -.005 if r>.315 and (abs(t-.36)<.05 or abs(t)<.05) else (-.004*(int(a*72/(2*pi)*2+.5)%2) if r>.31 and .6<t<.9 else 0)
    ty=lathe([(r,h*w) for r,h in prof],n=72,wave=wave)
    def white(P,N,C,X):r=np.hypot(P[:,1],P[:,2]);k=(r>.2475)&(r<.2855)&(P[:,0]<0);C[k]=(.70,.69,.65);X[k]=(.7,0,0,0)
    add('wheel','rubber',ty,sharp=30);add('wheel','whitewall',lathe([(.2490,-.0733),(.2510,-.0742),(.2820,-.0772),(.2850,-.0762)],n=72))
    add('wheel','chrome',lathe([(.238,-.066),(.243,-.071),(.241,-.075),(.234,-.073),(.226,-.060),(.216,-.040),(.212,0),(.216,.040),(.230,.066)],n=72))
    add('wheel','chrome',lathe([(0,-.058),(.022,-.058),(.030,-.050),(.034,-.030),(.036,.02),(.05,.03),(.05,.045),(0,.045)],n=30))
    for i in range(48):
        a=i/48*2*pi;k=i%4;x0,x1=((-.045,-.020),(-.045,-.046),(.026,.012),(.026,-.030))[k];b=a+(.42 if (i//4)%2 else -.42)*(1 if k%2 else -1);add('wheel','chrome',bar([x0,.036*math.cos(a),.036*math.sin(a)],[x1,.214*math.cos(b),.214*math.sin(b)],.0022,n=4))
    add('wheel','chrome',lathe([(0,-.086),(.012,-.085),(.019,-.078),(.022,-.062),(.024,-.056)],n=24))
    for s in(-1,1):add('wheel','chrome',tube([[-.074,s*.010,0],[-.080,s*.034,.004],[-.076,s*.054,.010]],[.0095,.008,.005],n=8,k=6))
    add('wheel','cast',lathe([(.05,.03),(.150,.035),(.158,.05),(.158,.085),(0,.085)],n=36))
    # ---- lamps
    for s in(-1,1):
        c=fr(s*.575,.665);c=np.array([s*.575,.665,c[2]+.030]);ax_=np.array([s*.05,.03,-1])
        add(g,'paint',lathe([(.104,-.10),(.107,-.02),(.103,.012)],c,ax_,40));add(g,'chrome',lathe([(.094,.004),(.104,.010),(.107,.022),(.103,.032),(.094,.034),(.089,.028)],c,ax_,44));add(g,'reflector',lathe([(.090,.028),(.075,.008),(.045,-.010),(0,-.018)],c,ax_,36));add(g,'lamp',lathe([(.030,.0),(.026,.014),(.012,.021),(0,.022)],c,ax_,20))
        def ribs(P,N,C,X):pass
        c=fr(s*.60,.505);add(g,'chrome',lathe([(.026,.0),(.034,.006),(.034,.014),(.028,.017)],c+[0,0,.006],[s*.15,0,-1],24));add(g,'amber',lathe([(.029,.012),(.024,.026),(.012,.033),(0,.035)],c+[0,0,.006],[s*.15,0,-1],24))
        for y,m,r in((.665,'red',.040),(.572,'red',.030)):
            c=bk(s*.60,y);ax2=[s*.18,.12,1];add(g,'chrome',lathe([(r,-.03),(r+.010,.004),(r+.010,.014),(r+.002,.020),(r-.003,.017)],c,ax2,32));add(g,m,lathe([(r,.014),(r*.9,.030),(r*.5,.040),(0,.043)],c,ax2,28))
        # exhausts, overriders
        add(g,'chrome',lathe([(.019,-.25),(.021,.03),(.019,.034),(.017,.03),(.017,-.02)],[s*.42,.235,2.06],[0,-.05,1],20));add(g,'matt',lathe([(.018,.0),(0,.0)],[s*.42,.235,2.06],[0,-.05,1],14))
    # mouth: a chrome oval with upright bars
    m0=[(x,y) for x,y in rounded(0,.500,.322,.100,.094,10)];add(g,'chrome',loop([fr(x*1.0,y,.0)*[1,1,0]+[0,0,min(fr(x*1.13,.5+(y-.5)*1.25)[2],-1.8)-.002] for x,y in m0],.0125,n=10))
    for i in range(-10,11):
        x=i*.029;h=.092 if abs(x)<.23 else .092*math.sqrt(max(0,1-((abs(x)-.23)/.092)**2))
        if h>.02:z=fr(x,.62)[2]+.022;add(g,'chrome',box([x,.5,z+.006],[.0075,2*h,.026],.002,1))
    # bumpers bow round the corners, with two horns each
    for f,y,zs in((fr,.395,-1),(bk,.385,1)):
        # follow the skin of the body at a hand's breadth, seen from a point inside the car
        def ring(a,o):
            v=np.array([math.sin(a),0,zs*math.cos(a)]);c=np.array([0,y,zs*1.45]);return np.linalg.norm(hit(c+v*3,-v)[0]-c),v,c
        an=np.linspace(-1.42,1.42,61);rd=np.array([ring(a,0)[0] for a in an]);rd=(rd+rd[::-1])/2
        for _ in range(6):rd[1:-1]=(rd[:-2]+2*rd[1:-1]+rd[2:])/4
        sec=[(-.045,.004),(-.036,.018),(-.012,.026),(.012,.026),(.036,.018),(.045,.004),(.036,-.002),(-.036,-.002)]
        Q=[]
        for a,r_ in zip(an,rd):_,v,c=ring(a,0);e=min(1,.35+(1.42-abs(a))/.12);Q.append([c+v*(r_+.040*min(1,.4+(1.42-abs(a))/.25)+o)+[0,h*e,0] for h,o in sec])
        add(g,'chrome',grid(Q,cv=True,caps=True),sharp=45);zf=lambda x:float(np.interp(x,[q_[2][0] for q_ in Q],[q_[2][2] for q_ in Q]))-zs*.026
        for s in(-1,1):
            q=np.array([s*.29,y,zf(.29)]);o=loftn([[-.085,.008,.010,.0,2.2],[-.07,.020,.028,.004,2.2],[0,.024,.036,.008,2.3],[.055,.019,.028,.004,2.2],[.075,.007,.010,0,2.2]],18,n=18);P_=co(o);setco(o,np.c_[P_[:,0],P_[:,2],zs*P_[:,1]]+q+[0,.012,zs*.018]);fix(o);add(g,'chrome',o);add(g,'steel',bar(q,q-[0,0,zs*.14],.014,n=8))
    # ---- windscreen: a bowed pane in a chrome frame
    base=lambda x:np.array([x,0,-.600+.24*(abs(x)/.66)**2.4]);tp=lambda x:np.array([x*.90,1.185-.030*(abs(x)/.66)**2,-.415+.20*(abs(x)/.66)**2.4])
    xs=np.linspace(-.655,.655,33);lo=[]
    for x in xs:b=base(x);b[1]=dn(x,b[2])[1]+.008;lo.append(b)
    hi=[tp(x) for x in xs];add(g,'chrome',tube(hi,.0095,n=10,straight=True));add(g,'chrome',tube(lo,.010,n=10,straight=True));[add(g,'chrome',tube([lo[i],(lo[i]*.5+hi[i]*.5)+[0,0,-.006],hi[i]],.0105,n=10,k=8)) for i in(0,-1)]
    gl=grid([[a*(1-t_)+b*t_ for t_ in np.linspace(0,1,5)] for a,b in zip(lo,hi)]);add('glass','glass',gl)
    add(g,'chrome',bar([0,.0,0]+lo[16],hi[16]+[0,-.02,.012],.0035,n=6));add(g,'chrome',box(hi[16]+[0,-.055,.045],[.17,.045,.016],.006,2));add(g,'reflector',box(hi[16]+[0,-.055,.054],[.158,.034,.002],0))
    for s in(-1,1):
        q=dn(s*.18,-.70,.004);add(g,'black',tube([q,q+[s*.10,.035,.03],np.array(lo[16+int(s*9)])*.6+np.array(hi[16+int(s*9)])*.4+[0,.0,-.014]],.0035,n=6,k=8))
        # quarter lights and door mirrors
        q=hit((s*2,.79,-.36),(-s,0,0))[0];q=np.array([s*.70,dn(s*.70,-.36)[1],-.36]);c=q+[s*.055,.115,.0];add(g,'chrome',tube([q,q+[s*.02,.06,-.005],c+[-s*.008,-.025,-.012]],[.009,.006,.006],n=8,k=8));o=lathe([(0,-.036),(.024,-.032),(.040,-.018),(.046,0),(.044,.004)],c,[0,0,1],28);add(g,'chrome',o);add(g,'reflector',lathe([(.0435,.002),(0,.002)],c,[0,0,1],28))
    # ---- cabin
    def leather(P,N,C,X):C*=(1+.10*np.sin(P[:,0]*31+P[:,2]*19+P[:,1]*23))[:,None]
    MAT['hide']=((.30,.085,.035),.48,0,0,.15)
    for sx in(-1,1):
        cx=sx*.33
        o=loftn([[.02,.18,.030,.385,3],[.05,.225,.060,.390,3.4],[.16,.235,.070,.392,3.6],[.40,.225,.062,.370,3.4],[.50,.20,.050,.355,3]],70,n=48);P_=co(o);k=(P_[:,1]>.41)&(abs(P_[:,0])<.165)&(P_[:,2]>.10);P_[:,1]+=k*(.010*np.abs(np.cos(P_[:,0]/.047*pi/1.0))**.5-.010);P_[:,1]+=.018*np.clip((abs(P_[:,0])-.165)/.03,0,1)*(P_[:,1]>.41)*np.clip((.225-abs(P_[:,0]))/.02,0,1);add(g,'hide',move(setco(o,P_),[cx,0,0]),tint=leather,tris=2600)
        o=loftn([[0,.20,.045,0,3],[.05,.232,.062,0,3.4],[.22,.236,.064,0,3.6],[.36,.215,.058,0,3.2],[.44,.17,.045,0,2.8],[.475,.10,.020,0,2.4]],70,n=48);P_=co(o);k=(P_[:,1]>.02)&(abs(P_[:,0])<.160)&(P_[:,2]>.06)&(P_[:,2]<.40);P_[:,1]+=k*(.010*np.abs(np.cos(P_[:,0]/.0457*pi))**.5-.010);P_[:,1]+=.016*np.clip((abs(P_[:,0])-.16)/.03,0,1)*(P_[:,1]>.02)*np.clip((.226-abs(P_[:,0]))/.02,0,1)
        # local y looks forward (-z), local z runs up the leaning back
        th=.30;P_[:,2]*=1.2;Q=np.c_[P_[:,0]+cx,.395+P_[:,2]*math.cos(th)+P_[:,1]*math.sin(th)*1,.475+P_[:,2]*math.sin(th)-P_[:,1]*math.cos(th)];setco(o,Q);fix(o);add(g,'hide',o,tint=leather,tris=2600)
        # door cards with a pocket, a pull and a winder
        add(g,'hide',box([sx*.612,.60,-.06],[.022,.34,.80],.010),tint=leather);add(g,'chrome',tube([[sx*.598,.66,-.20],[sx*.575,.665,-.16],[sx*.575,.665,-.02],[sx*.598,.66,.02]],.007,n=8,k=12));add(g,'chrome',bar([sx*.60,.56,-.30],[sx*.578,.56,-.30],.011));add(g,'chrome',bar([sx*.580,.56,-.30],[sx*.578,.52,-.26],.005))
        add(g,'hide',tube([[sx*.628,dn(sx*.69,z)[1]+.003,z] for z in np.linspace(-.44,.60,14)],.020,n=10,k=30),tint=leather)
    add(g,'carpet',box([0,.300,.05],[1.20,.03,1.14],.01));add(g,'carpet',loftn([[-.50,.13,.13,.36,2.6],[-.2,.10,.11,.35,2.6],[.3,.085,.10,.35,2.6],[.62,.09,.11,.36,2.6]],16,n=24))
    add(g,'hide',box([0,.62,.70],[1.18,.46,.03],.01),tint=leather)
    # dashboard in the colour of the car, round clocks with needles
    dsh=lambda y:-.455+.06*(.80-y);add(g,'paint',grid([[[x,.835,-.52-.02],[x,.845,-.49],[x,.835,-.462],[x,.80,-.452],[x,.66,-.462],[x,.625,-.478],[x,.625,-.54]] for x in np.linspace(-.61,.61,9)],cv=True,caps=True),sharp=30);add(g,'hide',tube([[x,.845,-.492] for x in np.linspace(-.61,.61,20)],.024,n=12),tint=leather)
    def clock(x,y,r,k,ang):
        c=np.array([x,y,-.452]);n_=[0,0,1];add(g,'dial',lathe([(r,.003),(0,.003)],c,n_,32));add(g,'chrome',lathe([(r-.001,.002),(r+.002,.009),(r+.006,.008),(r+.007,0)],c,n_,36))
        for i in range(k):a=-2.2+4.4*i/(k-1);u=np.array([math.sin(a),math.cos(a),0]);add(g,'white',box(c+u*r*.84+[0,0,.0038],[.0022,r*.16,.0008],0,1,R('Z',-a)))
        u=np.array([math.sin(ang),math.cos(ang),0]);add(g,'orange',bar(c+[0,0,.005]-u*r*.15,c+[0,0,.005]+u*r*.72,.0018,.0007,n=5));add(g,'chrome',lathe([(0,.008),(.005,.007),(.006,.003)],c,n_,12))
    clock(-.435,.735,.050,13,-2.2);clock(-.295,.735,.050,11,-1.7);[clock(x,.745,.028,7,a) for x,a in((-.10,.3),(0,-.6),(.10,.9))]
    add(g,'black',box([.36,.735,-.456],[.26,.075,.012],.006));add(g,'chrome',box([.36,.735,-.448],[.05,.010,.006],.002,1));o=text('Sonata',.050,.002);add(g,'chrome',move(o,[.36,.790,-.449]));[add(g,'chrome',lathe([(0,.022),(.008,.021),(.010,.016),(.006,.004),(.006,0)],[x,.672,-.455],[0,0,1],14)) for x in(-.13,-.08,-.03,.03,.08,.13)]
    # steering wheel: wooden rim, three spokes
    c=np.array([-.365,.725,-.225]);ax_=np.array([0,.42,.91]);ax_/=np.linalg.norm(ax_);F=frame(ax_);rim=lambda a,r:c+F[:,0]*math.cos(a)*r+F[:,1]*math.sin(a)*r
    add(g,'wood',loop([rim(a,.185) for a in np.arange(56)/56*2*pi],.0125,n=12))
    for a in(-pi/2,pi/6-.0,pi-pi/6):add(g,'chrome',grid([[rim(a,r)+F[:,1]*0+np.array(v) for v in(np.array(rim(a+pi/2,1)-c)*w_*.5,ax_*.003,np.array(rim(a+pi/2,1)-c)*-w_*.5,-ax_*.003)]-ax_*(.022*(1-r/.18)) for r,w_ in((.03,.040),(.10,.028),(.178,.020))],cv=True,caps=True),sharp=30)
    add(g,'black',lathe([(0,.004),(.020,.003),(.032,-.004),(.036,-.018),(.024,-.03)],c,ax_,28));add(g,'gold',lathe([(0,.0065),(.010,.006),(.012,.003)],c,ax_,20));add(g,'steel',bar(c-ax_*.02,c-ax_*.30,.017));add(g,'chrome',tube([c-ax_*.09+F[:,0]*.02,c-ax_*.08+F[:,0]*.13],.004,n=6,k=4))
    add(g,'chrome',tube([[0,.45,-.13],[0,.52,-.12],[0,.585,-.10]],.006,n=8,k=6));add(g,'wood',ball([0,.600,-.095],.021,18));add(g,'black',lathe([(.05,0),(.035,.02),(.014,.045)],[0,.452,-.13],[0,1,0],16))
    # the folded roof behind the seats, held by straps
    MAT['canvas']=((.12,.085,.055),.9,0,0,.3);rr=np.linspace(-.60,.60,40)
    for y,z,r in((.835,.735,.052),(.868,.800,.044),(.832,.845,.040)):add(g,'canvas',grid([[[x,y+r*(1-.25*(abs(x)/.6)**4)*math.sin(a)*(1+.07*math.sin(x*41+a*3+z*90)),z-.10*(abs(x)/.62)**3+r*1.15*math.cos(a)] for a in np.arange(14)/14*2*pi] for x in rr],cv=True,caps=True),sharp=70)
    for s in(-1,1):add(g,'hide',tube([[s*.32,.80,.665],[s*.32,.875,.70],[s*.32,.918,.79],[s*.32,.875,.885],[s*.32,.83,.90]],.009,n=6,k=14))
    # fuel cap, boot handle, name
    q,n_=hit((.33,3,1.05),(0,-1,0));add(g,'chrome',lathe([(0,.022),(.030,.021),(.037,.016),(.038,.004),(.046,.002),(.047,-.004)],q,n_,30));add(g,'chrome',box(q+n_*.026,[.06,.008,.012],.003,1))
    z_=1.90;q,n_=hit((0,3,z_),(0,-1,0));add(g,'chrome',tube([q+[-.055,-.002,0],q+n_*.022+[-.04,0,0],q+n_*.022+[.04,0,0],q+[.055,-.002,0]],.006,n=8,k=12))
if __name__=='__main__':
    thin(.30 if 'small' in sys.argv else .7);out=collect();qk='quick' in sys.argv;W={'wheel':(0,0,0)}
    # the body throws shade on the parts
    p2={k:v for k,v in out.items() if k=='parts'};p2['body']=[BP,np.zeros_like(BP)+[0,1,0],BT,np.ones((len(BP),3)),np.ones((len(BP),4))]
    import kit;rays=8 if qk else 40;tmp={'parts':out['parts'],'body':p2['body']}
    kit.shade(tmp,{},rays,ground=True,obst=('body',));kit.shade({'wheel':out['wheel']},{},rays,ground=False)
    if 'glass' in out:out['glass'].append(np.ones(len(out['glass'][0])))
    save(sys.argv[2]+'/%s-kit%s.bin'%(NAME,'-s' if 'small' in sys.argv else ''),out)
