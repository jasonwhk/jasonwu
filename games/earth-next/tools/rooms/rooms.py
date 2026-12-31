# Furniture and goods for the rooms behind shop windows, made in Blender (bpy). Used by rooms.js, which places them by rules in any shop of any city.
# usage: python rooms.py <output folder> [look]     (bpy, numpy, scipy; kit.py from ../cars; figures from ../folk with MH and DEB set)
# Axes: x to the side, y up, z to the front of the piece, metres; it stands on the floor with its back at z = 0. Every part twice: full, and light ("name-").
# A corner carries: colour (or u, v, chance for the kinds below), shade, roughness, chance 2, paint (1 first colour, .5 second colour), kind.
import sys,os,math;HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE+'/../cars',HERE+'/../folk']
import numpy as np,kit as K
from kit import mesh,box,grid,lathe,tube,bar,move,add,pi
KIND=dict(plain=0,pack=2,book=3,bottle=4,drug=5,fruit=6,bread=7,poster=8,screen=9,chalk=10,cloth=11,petal=12,leaf=13,meat=14,lamp=15,mirror=16,floor=17,wall=18,ceil=19,skin=20,glow=21)
k_=lambda n:KIND[n]*10/255
K.MAT.update(A=((1,1,1),.55,0,1,0),B=((1,1,1),.5,0,.5,0),steel=((.55,.56,.57),.32,1,0,0),dark=((.03,.03,.033),.5,0,0,0),black=((.012,.012,.014),.35,0,0,0),white=((.72,.72,.70),.45,0,0,0),wood=((.30,.17,.085),.5,0,0,0),oak=((.46,.31,.18),.5,0,0,0),brass=((.62,.42,.16),.3,1,0,0),pot=((.32,.14,.07),.8,0,0,0),clay=((.55,.52,.47),.8,0,0,0),soil=((.05,.032,.02),.95,0,0,0),zinc=((.42,.44,.46),.45,.8,0,0),
 paper=((.75,.72,.66),.8,0,0,0),leather=((.05,.03,.022),.42,0,0,0),red=((.45,.02,.02),.35,0,0,0),lamp=((1,.9,.74),.4,0,0,k_('lamp')),tube=((1,1,1),.4,0,0,k_('lamp')),glassy=((.55,.6,.6),.08,0,0,0),mirror=((.5,.5,.5),.04,0,0,k_('mirror')))
SIZE={};LITE=False;rng=np.random.default_rng(3);Q={}
def pick(a,b):return b if LITE else a
def bx(x0,x1,y0,y1,z0,z1,b=.006):return box(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0),0 if LITE else b,1)
def raw(g,P,N,T,u,kind,rough=.55,r2=0.,paint=0):
    # corners with their own u, v, chance instead of a colour
    P=np.asarray(P,float);n=len(P);Q.setdefault(g,[]).append((P,np.asarray(N,float),np.asarray(T,int),np.asarray(u,float)**2,np.tile([rough,r2,paint,k_(kind)],(n,1))))
FACE=dict(front=((-1,-1,1),(2,0,0),(0,2,0),(0,0,1)),back=((1,-1,-1),(-2,0,0),(0,2,0),(0,0,-1)),top=((-1,1,1),(2,0,0),(0,0,-2),(0,1,0)),left=((-1,-1,-1),(0,0,2),(0,2,0),(-1,0,0)),right=((1,-1,1),(0,0,-2),(0,2,0),(1,0,0)),bottom=((-1,-1,-1),(2,0,0),(0,0,2),(0,-1,0)))
def pack(g,c,s,kind,r,faces='front top left right',rot=None,rough=.5,r2=0.,paint=0):
    # a box with a picture on its front; u runs 0..1 on the front, the other sides show its edge
    P=[];N=[];T=[];U=[]
    for f in faces.split():
        o,a,b,n=[np.array(q,float) for q in FACE[f]];h=np.array(s)/2;k=len(P)
        for i,j in((0,0),(1,0),(1,1),(0,1)):P.append((o+a*i+b*j)*h);N.append(n);U.append((i,j,r) if f in('front','back') else (.02+.0*i,j if f in('left','right') else .98,r))
        T+=[(k,k+1,k+2),(k,k+2,k+3)]
    P=np.array(P);N=np.array(N)
    if rot is not None:R=np.array(rot);P=P@R.T;N=N@R.T
    raw(g,P+np.array(c),N,T,U,kind,rough,r2,paint)
def solid(g,o,kind,r,rough=.6,r2=0.,paint=0,sharp=60,uv=None):
    # any shape as a thing of one kind: u around, v from foot to head
    P,N,T=K.corners(o,sharp);lo,hi=P.min(0),P.max(0);c=(lo+hi)/2;U=np.c_[np.arctan2(P[:,0]-c[0],P[:,2]-c[2])/(2*pi)+.5,(P[:,1]-lo[1])/max(hi[1]-lo[1],1e-5),np.full(len(P),r)] if uv is None else uv(P);raw(g,P,N,T,U.clip(0,1),kind,rough,r2,paint)
def rnd(a=0,b=1):return a+(b-a)*rng.random()
# ---------- shelves
def rack(n,W=1.,H=2.,D=.38,rows=5,m='A',y0=.12,back=True,sides=True,tilt=0):
    SIZE[n]=(W,H);
    if back:add(n,m,bx(-W/2,W/2,0,H,0,.018,0))
    if sides:
        for s in(-1,1):add(n,m,bx(*sorted((s*W/2,s*(W/2-.018))),0,H,0,D,.003))
    Y=[]
    for i in range(rows):
        y=y0+(H-y0-.06)*i/rows;Y.append(y);add(n,m,bx(-W/2+.01,W/2-.01,y-.02,y,.01,D,.003))
        if not LITE:add(n,'white',bx(-W/2+.02,W/2-.02,y-.028,y+.004,D,D+.006,0))
    add(n,m,bx(-W/2,W/2,H-.02,H,0,D,.003));return Y,(H-y0-.06)/rows
def goods(n='goods'):
    # tins, cartons, jars in rows, each kind of goods several times side by side
    Y,h=rack(n)
    for y in Y:
        x=-.47
        while x<.42:
            r=rnd();w=rnd(.055,.15);H=min(h-.05,rnd(.11,.3));k=int(rnd(2,6));tin=rnd()<.35
            if tin:w=rnd(.065,.085);H=rnd(.09,.13)
            for i in range(k):
                if x+w>.47:break
                for q in range(2 if tin and rnd()<.6 else 1):
                    if tin and not LITE:solid(n,lathe([(0,0),(w*.48,0),(w*.48,H),(w*.44,H),(0,H-.004)],(x+w/2,y+q*H,.38-.06-w/2-rnd(0,.02)),(0,1,0),8),'pack',r,.35)
                    else:pack(n,(x+w/2,y+q*H+H/2,.38-.05-w*.4-rnd(0,.015)),(w*.96,H*.99,w*.8),'pack',r,pick('front top left right','front top'))
                x+=w
            x+=.01
def books(n='books'):
    Y,h=rack(n,1.,2.1,.3,6)
    for y in Y:
        x=-.475
        while x<.46:
            w=rnd(.018,.05);H=rnd(.62,.9)*(h-.03);d=rnd(.15,.2)
            if rnd()<.04:x+=rnd(.05,.12);continue
            a=rnd(-.03,.03) if rnd()<.8 else .16;c,s=math.cos(a),math.sin(a);pack(n,(x+w/2,y+H/2,.3-.03-d/2-rnd(0,.02)),(w,H,d),'book',rnd(),pick('front top left right','front top'),[[c,-s,0],[s,c,0],[0,0,1]],.6);x+=w+(.03 if a>.1 else .001)
def flask(r,H,neck=.35):return [(0,0),(r,0),(r,H*(1-neck)*.92),(r*.8,H*(1-neck)),(r*.36,H*(1-neck*.62)),(r*.33,H*.98),(0,H)]
def bottles(n='bottles'):
    Y,h=rack(n,1.,1.8,.26,4,m='A',y0=.05)
    if True:add(n,'tube',bx(-.46,.46,1.72,1.735,.2,.23,0))
    for y in Y:
        x=-.45
        while x<.45:
            r=rnd(.031,.042);H=rnd(.24,.33);k=int(rnd(1,4));c=rnd()
            for i in range(k):
                if x+2*r>.47:break
                solid(n,lathe(flask(r,H,rnd(.25,.42)),(x+r,y,.15+rnd(-.02,.02)),(0,1,0),pick(10,5)),'bottle',c,.12);x+=2*r+.012
def drugs(n='drugs'):
    Y,h=rack(n,1.,2.1,.3,7,m='A')
    for y in Y:
        x=-.47
        while x<.44:
            r=rnd();w=rnd(.05,.12);H=min(h-.04,rnd(.06,.2));k=int(rnd(2,7))
            for i in range(k):
                if x+w>.47:break
                pack(n,(x+w/2,y+H/2,.3-.05-.03),(w*.95,H,.06),'drug',r,pick('front top left right','front top'));x+=w
            x+=.012
def loaf(n,c,L,r,rn,a=0.,flat=.7):
    t=np.linspace(0,pi,pick(7,4));o=lathe([(max(1e-4,math.sin(q)**.6*r),-math.cos(q)*L/2) for q in t],(0,0,0),(1,0,0),pick(9,6));s,k=math.sin(a),math.cos(a);move(o,(0,0,0),[[k,0,s],[0,flat,0],[-s,0,k]]);move(o,c);solid(n,o,'bread',rn,.8,uv=lambda P:np.c_[(P[:,0]-c[0])*2+.5,(P[:,1]-P[:,1].min())/(np.ptp(P[:,1])+1e-5),np.full(len(P),rn)])
def bakery(n='bakery'):
    W=1.;SIZE[n]=(W,2.);add(n,'B',bx(-W/2,W/2,0,2.,0,.02,0));
    for s in(-1,1):add(n,'B',bx(*sorted((s*W/2,s*(W/2-.025))),0,2.,0,.42,.004))
    for i,y in enumerate((.75,1.1,1.45,1.8)):
        add(n,'B',move(bx(-W/2+.02,W/2-.02,-.012,.012,0,.4,.004),(0,y,.02),K.R((1,0,0),.18)));add(n,'B',bx(-W/2+.02,W/2-.02,y-.09,y-.03,.4,.415,.003));r=rnd()
        if i%2==0:
            for j in range(5):loaf(n,(-.4+j*.2,y+.03,.2),.3,.075,r+rnd(-.05,.05),pi/2+rnd(-.1,.1))
        else:
            for j in range(4):
                for q in range(2):loaf(n,(-.37+j*.245,y+.035-(q*.03),.12+q*.17),.17,.07,r+rnd(-.05,.05),rnd(0,3))
    add(n,'B',bx(-W/2,W/2,0,.6,.02,.42,.005))
    for x in(-.25,.25):
        add(n,'oak',lathe([(.13,0),(.19,.32),(.17,.32),(.12,.02)],(x,.6,.21),(0,1,0),pick(14,7)))
        for j in range(4):loaf(n,(x+rnd(-.05,.05),.95,.21+rnd(-.05,.05)),.6,.032,.3+rnd(0,.2),0) if False else solid(n,tube([(x+rnd(-.07,.07),.65,.21+rnd(-.07,.07)),(x+rnd(-.12,.12),1.22,.21+rnd(-.1,.05))],[.02,.034,.03,.012],6,pick(6,3)),'bread',.35+rnd(0,.15),.8)
def crates(n='crates',W=1.):
    # boxes of fruit and vegetables on a slope
    SIZE[n]=(W,.95);add(n,'dark',bx(-W/2+.03,W/2-.03,0,.3,.1,.7,.01));TI=K.R((1,0,0),.42)
    for i in range(2):
        for j in range(2):
            c=np.array([-.25+.5*j,.46+.3*(1-i)+.0,.24+.42*i]);r=rnd();o=[bx(-.235,.235,0,.012,-.19,.19,0),bx(-.235,.235,0,.13,.178,.19,.002),bx(-.235,.235,0,.13,-.19,-.178,.002),bx(-.235,-.223,0,.13,-.19,.19,.002),bx(.223,.235,0,.13,-.19,.19,.002)]
            for q in o:add(n,'oak',move(q,c,TI))
            rad=[.036,.045,.03,.05][(i*2+j)%4];k=int(.43/(2*rad));m=int(.34/(2*rad))
            for a in range(k):
                for b in range(m):p=np.array([-.215+rad+a*(.43-2*rad)/max(1,k-1),.1+rnd(0,.03),-.165+rad+b*(.33-2*rad)/max(1,m-1)]);solid(n,K.ball(tuple(c+TI@p),rad,pick(8,5)),'fruit',r,.35,rnd())
            pack(n,c+TI@np.array([0,.17,.186]),(.12,.08,.004),'chalk',rnd(),'front',TI)
def counter(n='counter',W=1.):
    SIZE[n]=(W,1.02);add(n,'A',bx(-W/2,W/2,.08,.98,.02,.55,.0));add(n,'dark',bx(-W/2,W/2,0,.08,.05,.5,0));add(n,'B',bx(-W/2,W/2,.98,1.02,-.02,.6,0))
    if not LITE:
        for i in range(8):add(n,'A',bx(-W/2+.01+i*W/8,-W/2+W/8-.012+i*W/8,.1,.96,.55,.562,.004))
def vitrine(n,what,W=1.2):
    SIZE[n]=(W,1.3);add(n,'A',bx(-W/2,W/2,0,.62,.02,.75,.004));add(n,'steel',bx(-W/2,W/2,.62,.65,.02,.77,.003));add(n,'steel',bx(-W/2,W/2,1.27,1.3,.02,.5,.003));add(n,'tube',bx(-W/2+.03,W/2-.03,1.255,1.27,.42,.46,0));add(n,'white',bx(-W/2,W/2,.65,1.27,.02,.035,0))
    for s in(-1,1):add(n,'steel',tube([(s*(W/2-.01),.65,.76),(s*(W/2-.01),1.0,.72),(s*(W/2-.01),1.28,.49)],.009,5,pick(6,3)))
    add(n,'glassy',bx(-W/2+.02,W/2-.02,.96,.97,.04,.46,0))
    for lv,(y,z0,z1) in enumerate(((.655,.12,.7),(.975,.1,.42))):
        k=4;
        for i in range(k):
            x=-W/2+W/k*(i+.5);r=rnd();add(n,'white',bx(x-W/k*.45,x+W/k*.45,y,y+.012,z0,z1,.003))
            if what=='bread':
                for a in range(3):
                    for b in range(3 if lv==0 else 2):
                        p=(x+(a-1)*.085,y+.045,z0+.09+b*.17)
                        if (i+lv)%3==0:solid(n,lathe([(0,0),(.036,0),(.042,.03),(.038,.05),(.0,.055)],(p[0],y+.012,p[2]),(0,1,0),pick(8,5)),'petal',r,.4,.3)
                        else:loaf(n,p,.12,.036,r,.5)
            else:
                for a in range(2):
                    for b in range(3 if lv==0 else 2):
                        o=box((x+(a-.5)*.13,y+.04,z0+.09+b*.17),(.115,.05,.13),pick(.018,0),1);solid(n,o,'meat',r,.35,rnd())
def coffee(n='coffee'):
    # espresso machine, grinder, stacks of cups
    SIZE[n]=(1.2,.6);add(n,'steel',bx(-.4,.3,.08,.42,.08,.5,.02));add(n,'A',bx(-.42,.32,.36,.5,.05,.42,.02));add(n,'black',bx(-.36,.26,.09,.3,.5,.503,0))
    for x in(-.24,.0,.18):
        add(n,'steel',lathe([(0,0),(.035,0),(.035,.05),(0,.05)],(x,.27,.55),(0,1,0),pick(12,6)));add(n,'black',tube([(x,.28,.57),(x,.27,.68)],.012,6,3))
    for i in range(pick(7,4)):add(n,'white',lathe([(.02,0),(.038,.05),(.034,.05),(.018,.005)],(-.34+i*.1,.5,.22),(0,1,0),pick(10,6)));add(n,'white',lathe([(.02,0),(.038,.05),(.034,.05),(.018,.005)],(-.34+i*.1,.545,.22),(0,1,0),pick(10,6)))
    add(n,'black',bx(.4,.54,0,.28,.15,.4,.01));add(n,'glassy',lathe([(.04,0),(.09,.2),(.085,.2),(0,.02)],(.47,.28,.28),(0,1,0),pick(12,6)));add(n,'dark',bx(-.4,.3,.0,.08,.08,.5,.005))
def till(n='till'):
    SIZE[n]=(.4,.4);add(n,'black',bx(-.17,.17,0,.07,.05,.36,.008),tube([(0,.06,.2),(0,.2,.18)],.014,6,3));M=K.R((1,0,0),-.35);add(n,'black',move(box((0,0,0),(.32,.22,.018),pick(.006,0),1),(0,.28,.18),M));pack(n,(0,.283,.166),(.29,.19,.002),'screen',.2,'back',M)
def table(n='table'):
    SIZE[n]=(.7,.75);add(n,'B',lathe([(0,.715),(.345,.715),(.355,.725),(.355,.74),(.345,.75),(0,.75)],n=pick(24,10),axis=(0,1,0)));add(n,'black',lathe([(0,.715),(.03,.715),(.03,.05),(.2,.025),(.21,0),(0,0)],n=pick(14,6),axis=(0,1,0)))
    for a in(.6,3.6):
        p=(.19*math.cos(a),.75,.19*math.sin(a));add(n,'white',lathe([(.0,.0),(.065,.006),(.062,.01),(.02,.008),(.036,.06),(.032,.06),(0,.02)],p,(0,1,0),pick(12,6)))
    add(n,'brass',lathe([(0,0),(.03,0),(.03,.05),(0,.05)],(0,.75,0),(0,1,0),pick(8,5)))
def chair(n='chair'):
    SIZE[n]=(.44,.82);
    add(n,'B',move(box((0,.445,.0),(.42,.035,.42),pick(.014,0),2),(0,0,0)));L=pick(6,4)
    for s in(-1,1):add(n,'A',tube([(s*.17,.43,.17),(s*.2,0,.21)],.014,L,2,straight=True));add(n,'A',tube([(s*.17,.43,-.17),(s*.2,0,-.22)],.014,L,2,straight=True));add(n,'A',tube([(s*.18,.43,-.18),(s*.18,.65,-.21),(s*.17,.82,-.25)],.013,L,pick(6,3)))
    P=[[(x,y,-.21-.12*(y-.6)-.05*(1-(x/.2)**2)+dz) for y,dz in((.6,0),(.8,0),(.8,.015),(.6,.015))] for x in np.linspace(-.19,.19,pick(7,3))];add(n,'B',grid(P,cv=True,caps=True))
def stool(n='stool'):
    SIZE[n]=(.4,.78);add(n,'B',lathe([(0,.72),(.17,.72),(.185,.74),(.18,.775),(.12,.785),(0,.78)],n=pick(18,8),axis=(0,1,0)));add(n,'steel',lathe([(0,.72),(.022,.72),(.022,.03),(.19,.015),(.2,0),(0,0)],n=pick(12,6),axis=(0,1,0)))
    if not LITE:add(n,'steel',lathe([(.15,.25),(.162,.262),(.15,.274),(.138,.262)],n=16,axis=(0,1,0)))
def pendant(n='pendant'):
    # hangs from the ceiling: its top is at y = 0
    SIZE[n]=(.4,.9);add(n,'black',bar((0,0,0),(0,-.62,0),.006,n=pick(6,3)));add(n,'A',lathe([(.02,-.6),(.05,-.64),(.17,-.78),(.19,-.86),(.18,-.86),(.045,-.66),(0,-.62)],n=pick(22,9),axis=(0,1,0)));add(n,'lamp',K.ball((0,-.78,0),.062,pick(12,6)))
def globe(n='globe'):SIZE[n]=(.4,.9);add(n,'brass',bar((0,0,0),(0,-.55,0),.007,n=pick(6,3)));add(n,'lamp',K.ball((0,-.68,0),.14,pick(18,8)))
def panel(n='panel'):SIZE[n]=(1.2,.05);add(n,'white',bx(-.62,.62,-.045,0,-.17,.17,.0));add(n,'tube',bx(-.59,.59,-.05,-.044,-.14,.14,0))
def spots(n='spots'):
    SIZE[n]=(1.6,.3);add(n,'black',bx(-.8,.8,-.03,0,-.018,.018,0))
    for i in range(4):
        x=-.6+i*.4;M=K.frame((.15*(-1)**i,-1,.5));o=lathe([(0,0),(.035,0),(.045,.13),(.04,.13),(.03,.09)],n=pick(12,6),axis=(0,0,1));add(n,'black',move(o,(x,-.06,0),M));add(n,'lamp',move(lathe([(0,.1),(.034,.1)],n=pick(12,6),axis=(0,0,1)),(x,-.06,0),M))
def garment(n,x,y,z,w,L,r,turn,long=False):
    # one piece on a hanger, seen from the side it is thin
    k=pick(7,4);R=K.R((0,1,0),turn);P=[]
    for i in range(k):
        t=i/(k-1);wd=(.12+ .1*min(1,t*5)) if t<.2 else w*(.92+.12*t);th=.028+.018*math.sin(t*9+r*30);row=[]
        for a in np.arange(pick(10,6))/pick(10,6)*2*pi:row.append((math.cos(a)*wd*(1+.05*math.sin(a*5+r*50)*t),-L*t-(.0 if i else 0),math.sin(a)*th*(1+.5*math.sin(a*3+t*4+r*20)*t)))
        P.append(row)
    o=grid(P,cv=True,caps=True);move(o,(x,y-.03,z),R);solid(n,o,'cloth',r,.92,sharp=70)
def rail(n='rail',W=1.2):
    SIZE[n]=(W,1.45);L=pick(8,4);y=1.42
    for s in(-1,1):add(n,'A',tube([(s*W/2*.98,0,.3),(s*W/2*.98,y,.3)],.013,L,2,straight=True));add(n,'A',tube([(s*W/2*.98,.02,.05),(s*W/2*.98,.02,.55)],.013,L,2,straight=True))
    add(n,'A',tube([(-W/2,y,.3),(W/2,y,.3)],.013,L,2,straight=True));x=-W/2+.07;r=rnd()
    while x<W/2-.05:
        if rnd()<.28:r=rnd()
        garment(n,x,y-.03,.3,.21,rnd(.62,.8) if r<.6 else rnd(.9,1.12),r,pi/2+rnd(-.15,.15));x+=rnd(.045,.075)
        if not LITE:add(n,'steel',tube([(x,y+.005,.3),(x,y-.05,.3)],.0025,4,2,straight=True))
def folded(n='folded'):
    SIZE[n]=(1.3,.85);add(n,'B',bx(-.65,.65,.76,.8,-.36,.36,.004));add(n,'B',bx(-.6,.6,.25,.28,-.32,.32,.004))
    for a in(-1,1):
        for b in(-1,1):add(n,'A',bx(*sorted((a*.62,a*.57)),0,.76,*sorted((b*.34,b*.29)),.003))
    for y,m in((.8,4),(.28,3)):
        for i in range(m):
            for j in range(2):
                r=rnd();k=int(rnd(3,7))
                for q in range(k):solid(n,box((-.65+1.3*(i+.5)/m+rnd(-.008,.008),y+.017+q*.032,(j-.5)*.33+rnd(-.008,.008)),(.24,.03,.27),pick(.012,0),1),'cloth',r+(q%2)*.0,.95)
def salon(n='salon'):
    SIZE[n]=(.7,1.05);add(n,'steel',lathe([(0,0),(.28,0),(.28,.02),(.04,.05),(.035,.4),(0,.4)],n=pick(20,8),axis=(0,1,0)));add(n,'leather',move(box((0,.5,.02),(.52,.13,.52),pick(.04,0),2)),move(box((0,.82,-.26),(.48,.55,.1),pick(.04,0),2),(0,0,0)))
    for s in(-1,1):add(n,'steel',tube([(s*.27,.45,-.2),(s*.3,.68,-.18),(s*.3,.7,.2),(s*.27,.48,.22)],.014,pick(6,4),pick(10,4)));add(n,'leather',move(box((s*.3,.715,.0),(.06,.03,.3),pick(.012,0),1)))
    add(n,'steel',bx(-.2,.2,.14,.16,.34,.5,.004))
def mirror(n='mirror'):
    # a place at the hairdresser's: mirror with bulbs, shelf with bottles
    SIZE[n]=(1.1,2.);add(n,'A',bx(-.5,.5,.95,2.,.0,.04,.01));add(n,'mirror',bx(-.36,.36,1.05,1.92,.04,.045,0));add(n,'B',bx(-.52,.52,.82,.86,0,.32,.006));add(n,'B',bx(-.45,.45,.62,.82,.02,.28,.004))
    for s in(-1,1):
        for i in range(6):add(n,'lamp',K.ball((s*.43,1.1+i*.155,.06),.028,pick(8,4)))
    for i in range(7):solid(n,lathe(flask(.022,rnd(.12,.2),.2),(-.44+i*.06+(.42 if i>3 else 0),.86,.1+rnd(0,.08)),(0,1,0),pick(8,5)),'pack',rnd(),.3)
def washer(n='washer'):
    SIZE[n]=(.7,1.9)
    for q in range(2):
        y=q*.95;add(n,'white',bx(-.34,.34,y+.02,y+.93,0,.68,.012));add(n,'steel',lathe([(.25,0),(.25,.03),(.19,.045),(.18,.01)],(0,y+.42,.68),(0,0,1),pick(28,12)));add(n,'black',lathe([(.185,.02),(.12,.045),(0,.055)],(0,y+.42,.675),(0,0,1),pick(20,10)));add(n,'dark',bx(-.3,.3,y+.78,y+.89,.68,.684,0));pack(n,(.18,y+.835,.686),(.14,.06,.002),'screen',.7,'front')
        if not LITE:add(n,'steel',bar((-.2,y+.835,.68),(-.2,y+.835,.71),.03,n=14))
def desk(n='desk'):
    SIZE[n]=(1.5,1.2);add(n,'B',bx(-.75,.75,.71,.74,-.38,.38,.004))
    for s in(-1,1):add(n,'A',bx(*sorted((s*.73,s*.68)),0,.71,-.35,-.3,0),bx(*sorted((s*.73,s*.68)),0,.71,.3,.35,0),bx(*sorted((s*.73,s*.68)),.66,.71,-.35,.35,0))
    add(n,'black',box((.1,1.02,.1),(.58,.34,.02),pick(.006,0),1),bx(.07,.13,.74,.9,.1,.13,0),bx(-.02,.22,.74,.75,.02,.2,0));pack(n,(.1,1.02,.089),(.55,.31,.002),'screen',rnd(),'back');add(n,'black',bx(-.1,.3,.74,.752,-.22,-.08,.003))
    pack(n,(-.45,.76,0),(.21,.04,.3),'drug',rnd(),'front top left right');add(n,'white',lathe([(.02,0),(.04,.09),(.036,.09),(0,.01)],(.55,.74,-.1),(0,1,0),pick(10,6)))
    # the chair behind it, towards the back of the room is -z: the visitor's side is +z
    add(n,'dark',box((.05,.48,-.72),(.48,.08,.46),pick(.03,0),2),box((.05,.86,-.95),(.46,.6,.06),pick(.025,0),2),bar((.05,.08,-.72),(.05,.46,-.72),.03,n=pick(8,5)))
    for i in range(5):a=i/5*2*pi;add(n,'dark',tube([(.05,.08,-.72),(.05+.28*math.cos(a),.04,-.72+.28*math.sin(a))],.018,4,2,straight=True))
def poster(n='poster',W=.8,H=1.1):SIZE[n]=(W,H);add(n,'black',bx(-W/2,W/2,0,H,0,.025,.004));pack(n,(0,H/2,.027),(W-.06,H-.06,.002),'poster',.5,'front')
def menu(n='menu',W=1.6,H=.8):SIZE[n]=(W,H);add(n,'wood',bx(-W/2,W/2,0,H,0,.03,.006));pack(n,(0,H/2,.032),(W-.08,H-.08,.002),'chalk',.5,'front')
def leaves(n,at,k,R,s,up=.6,kind='leaf',rr=None):
    P=[];N=[];T=[];U=[]
    for i in range(k):
        d=rng.normal(size=3);d[1]=abs(d[1])*up+.15;d/=np.linalg.norm(d);p=np.array(at)+d*R*rnd(.45,1.);S=s*rnd(.6,1.2);M=K.frame(d*.7+rng.normal(size=3)*.4);j=len(P);r=rnd() if rr is None else rr
        for a,b,z in((0,-.5,0),(.34,0,.06),(0,.6,-.08),(-.34,0,.06)):P.append(p+M@(np.array([a,b,z])*S));N.append(d);U.append((a+.5,b*.9+.46,r))
        T+=[(j,j+1,j+2),(j,j+2,j+3)]
    raw(n,P,N,T,np.clip(U,0,1),kind,.6)
def plant(n='plant'):
    SIZE[n]=(.7,1.5);add(n,'clay',lathe([(0,0),(.15,0),(.2,.38),(.17,.38),(.165,.34),(0,.34)],n=pick(18,8),axis=(0,1,0)));add(n,'soil',lathe([(0,.35),(.17,.35)],n=pick(12,6),axis=(0,1,0)))
    for i in range(5):a=i*1.3;q=(.16*math.cos(a),1.0+.1*(i%3),.16*math.sin(a));add(n,'wood',tube([(.03*math.cos(a),.34,.03*math.sin(a)),(.08*math.cos(a),.7,.08*math.sin(a)),q],.009,4,pick(6,3)));leaves(n,q,pick(26,9),.27,pick(.17,.27))
def bucket(n='bucket'):
    SIZE[n]=(.4,.75);add(n,'zinc',lathe([(0,0),(.1,0),(.135,.3),(.145,.3),(.14,.31),(.125,.3),(.09,.02)],n=pick(18,8),axis=(0,1,0)));leaves(n,(0,.38,0),pick(26,10),.2,pick(.16,.25),1.2)
    for i in range(pick(22,12)):
        a=rnd(0,2*pi);q=rnd(0,.17)**1;p=np.array([math.cos(a)*q,.56+rnd(0,.12)-q*.5,math.sin(a)*q]);d=np.array([p[0]*2,.8,p[2]*2+.2]);M=K.frame(d);s=pick(.04,.055);P=[p+M@np.array([0,0,-.01])];N=[M[:,2]];U=[(.5,0,.5)]
        for j in range(pick(10,6)):b=j/pick(10,6)*2*pi;e=s*(1 if j%2 else .72);P.append(p+M@np.array([math.cos(b)*e,math.sin(b)*e,.018]));N.append(M[:,2]);U.append((.5+.5*math.cos(b),1,.5))
        m=len(P)-1;raw(n,P,N,[(0,1+j,1+(j+1)%m) for j in range(m)],np.clip(U,0,1),'petal',.7)
def gadgets(n='gadgets'):
    SIZE[n]=(1.6,.9);add(n,'B',bx(-.8,.8,.84,.9,-.4,.4,.006))
    for a in(-1,1):add(n,'B',bx(*sorted((a*.76,a*.68)),0,.84,-.34,.34,.004))
    for i in range(6):
        for j in range(2):
            x=-.66+i*.264;z=(j-.5)*.42;M=K.R((1,0,0),(-.9 if j else .9)+(pi if False else 0));big=i%3==2;w,h=(.17,.24) if big else (.075,.155);M=K.R((1,0,0),-.75);s=1 if j else -1;S=np.diag([s,1,s]);R_=S@M;p=np.array([x,.9+h*.36+.02,z]);add(n,'black',move(box((0,0,0),(w,h,.009),pick(.003,0),1),p,R_));pack(n,p+R_@np.array([0,0,.006]),(w*.92,h*.93,.001),'screen',rnd(),'front',R_);add(n,'steel',bar((x,.9,z),(x,.93,z),.018,n=pick(8,4)))
def screens(n='screens'):
    SIZE[n]=(2.,1.2);add(n,'black',bx(-1.,1.,0,1.15,0,.05,.006));pack(n,(0,.575,.052),(1.95,1.1,.002),'screen',.95,'front')
def hams(n='hams',W=1.2):
    SIZE[n]=(W,1.);add(n,'steel',tube([(-W/2,.95,.2),(W/2,.95,.2)],.012,pick(8,4),2,straight=True))
    for i in range(7):
        x=-W/2+.1+i*(W-.2)/6;add(n,'steel',tube([(x,.96,.2),(x,.86,.2)],.004,4,2,straight=True));r=rnd()
        if i%3==1:solid(n,lathe([(0,0),(.07,.02),(.1,.16),(.085,.32),(.035,.5),(.02,.56),(0,.57)],(x,.3,.2),(0,1,0),pick(12,6)),'meat',r,.5,.8)
        else:
            for q in(-.03,.03):solid(n,tube([(x+q,.85,.2),(x+q*1.3,.6,.2),(x+q,.38,.2)],[.012,.026,.026,.012],pick(7,4),pick(8,4)),'meat',r,.45,.3)
def tiles(n='tiles',W=1.,H=1.):SIZE[n]=(W,H);pack(n,(0,H/2,.004),(W,H,.004),'wall',.9,'front')
def shell(n='shell'):
    # the room itself, 1 x 1 x 1, seen from inside: floor, ceiling, back, sides, and the inside of the front below and beside the panes
    SIZE[n]=(1.,1.);F=[('floor',[(0,0,0),(1,0,0),(1,0,-1),(0,0,-1)],(0,1,0)),('ceil',[(0,1,-1),(1,1,-1),(1,1,0),(0,1,0)],(0,-1,0)),('wall',[(0,0,-1),(1,0,-1),(1,1,-1),(0,1,-1)],(0,0,1)),('wall',[(0,0,0),(0,0,-1),(0,1,-1),(0,1,0)],(1,0,0)),('wall',[(1,0,-1),(1,0,0),(1,1,0),(1,1,-1)],(-1,0,0))]
    for i,(k,P,N) in enumerate(F):raw(n,P,[N]*4,[(0,1,2),(0,2,3)],[(0,0,.2*i)]*4,k,.7,0,1 if k!='floor' else .5)
# ---------- figures: from the makers of the people in the street
def folks():
    import folk as F
    from mh import figure
    A=F.files();from_=lambda i:F.CAST[i];out={}
    from PIL import Image
    def fig(name,i,sit,dummy=False,arms=0.):
        T,sk,su,sh,ha,br,ey=F.CAST[i];L=[(su,su.split('/')[1])]+[(sh,sh.split('/')[1])]+([(ha,ha.split('/')[1])] if ha and not dummy else []);ps,J=figure(T,[p for p,_ in L]);ps[0]['a']=sk
        for o,(p,a) in zip(ps[1:],L):o['a']=a
        for o in ps:
            P,W=o['P'],o['W'];sd=P[:,0]>0
            def bend(o_,a,w):c,s=math.cos(a),math.sin(a);y=P[:,1]-o_[1];z=P[:,2]-o_[2];Y=y*c-z*s;Z=y*s+z*c;P[:,1]+=(Y-y)*w;P[:,2]+=(Z-z)*w
            if sit:
                for q in'lr':m=(sd==(J[q+'-knee'][0]>0));bend(J[q+'-knee'],-1.45,W[:,4]*m);bend(J[q+'-upper-leg'],1.45,(W[:,2]+W[:,3]).clip(0,1)*m)
            if arms:
                for q in'lr':m=(sd==(J[q+'-elbow'][0]>0));bend(J[q+'-elbow'],arms*(1 if q=='l' else .8),W[:,1]*m);bend(J[q+'-shoulder'],.35,W[:,0]*m)
        y0=min(o['P'][:,1].min() for o in ps)
        for LT in(0,1):
            for o in ps:
                a=o['a'];kind='skin' if o is ps[0] else 'hair' if a in F.HAIRS else 'shoe' if a[:4]=='shoe' else 'suit';want=dict(skin=(900,240),hair=(420,110),shoe=(140,60),suit=(900,300))[kind][LT];P=o['P']-[0,y0,0]
                v,l,u,t=F.thin(P,o['F'],o['U'],want);n0=F.normals(P,o['F']);from scipy.spatial import cKDTree as KD;used=np.unique(o['F'][:,:,0]);j=used[KD(P[used]).query(v)[1]];N=n0[j][l];P1=v[l]
                im=np.asarray(Image.open(A[a][0]).convert('RGB').resize((512,512),Image.BOX))/255.;c=im[np.clip(((1-u[:,1])*512).astype(int),0,511),np.clip((u[:,0]*512).astype(int),0,511)]**2.2
                lab=F.islands(o['F'][:,:,1]);sl=np.zeros(len(u));ut=o['U'];tr=KD(ut[np.unique(o['F'][:,:,1])]);fu=np.unique(o['F'][:,:,1]);q=fu[tr.query(u)[1]]
                for g in np.unique(lab[fu]):
                    i_=np.where(lab==g)[0];i_=np.intersect1d(i_,fu);b=(ut[i_].min(0)+ut[i_].max(0))/2;ff=o['F'][lab[o['F'][:,0,1]]==g][:,:,1];uc=ut[ff].mean(1);mm=np.median(im[np.clip(((1-uc[:,1])*512).astype(int),0,511),np.clip((uc[:,0]*512).astype(int),0,511)],0);sl[np.isin(q,i_)]=F.slot(a,b[0],1-b[1],mm)
                lum=c@[.3,.59,.11];X=np.zeros((len(u),4));X[:,0]=.8;C=c.copy()
                if dummy:
                    if kind=='skin':C[:]=.62;X[:,0]=.35
                for S_,pa in((F.TOP,1.),(F.LEG,.5)):
                    m=sl==S_
                    if m.any():C[m]=(np.clip(lum[m]/np.median(lum[m]),.45,1.25)*.62)[:,None];X[m,2]=pa
                if kind=='hair':C=(np.clip(lum/np.median(lum),.4,1.8)*.045)[:,None]*np.array([1.2,1,.8]) if i not in(3,7,9) else (np.clip(lum/np.median(lum),.4,1.6)*.3)[:,None]*np.ones(3)
                # they look towards -z when made; here the front is +z
                P2=P1*[-1,1,-1];N2=N*[-1,1,-1]
                if dummy:P2=P2+[0,.03,0]
                out.setdefault(name+('-' if LT else ''),[]).append((P2,N2,t,C.clip(0,1),X))
        SIZE[name]=(.6,1.7)
    fig('keeper',9,False,arms=1.2);fig('clerk',13,False,arms=1.1);fig('guest1',12,True,arms=1.1);fig('guest2',10,True,arms=1.2);fig('guest3',7,True,arms=1.0);fig('shopper',4,False,arms=.7);fig('dummy1',4,False,True);fig('dummy2',0,False,True);fig('dummy3',5,False,True)
    return out
def build():
    goods();books();bottles();drugs();bakery();crates();counter();vitrine('cakes','bread');vitrine('meats','meat');coffee();till();table();chair();stool();pendant();globe();panel();spots();rail();folded();salon();mirror();washer();desk();poster();menu();plant();bucket();gadgets();screens();hams();shell()
if __name__=='__main__':
    out={};K.reset();FG=folks() if 'nofolk' not in sys.argv else {}
    K.reset()
    for LITE in(False,True):
        K.G.clear();Q.clear();rng=np.random.default_rng(3);build();P=K.collect()
        for g in list(Q)+list(P):
            if g+('-' if LITE else '') in out:continue
            L=([tuple(P[g])] if g in P else [])+Q.get(g,[]);k=0;R=[[],[],[],[],[]]
            for a,b,t,c,x in L:R[0].append(a);R[1].append(b);R[2].append(np.asarray(t)+k);R[3].append(c);R[4].append(x);k+=len(a)
            out[g+('-' if LITE else '')]=[np.concatenate(q) for q in R]
    for g,L in FG.items():
        k=0;R=[[],[],[],[],[]]
        for a,b,t,c,x in L:R[0].append(a);R[1].append(b);R[2].append(np.asarray(t)+k);R[3].append(c);R[4].append(x);k+=len(a)
        out[g]=[np.concatenate(q) for q in R]
    hang={'pendant','globe','panel','spots','poster','menu','hams','screens'}
    for g in out:
        if g.replace('-','')=='shell':out[g].append(np.ones(len(out[g][0])));continue
        K.shade({g:out[g]},rays=10 if g[-1]=='-' else 18,far=.45,ground=g.replace('-','') not in hang);out[g][5]=.2+.8*out[g][5]
    K.save(sys.argv[1]+'/rooms.bin',out,{'size':SIZE})
