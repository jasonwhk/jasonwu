# The parts kit for houses, made in Blender (bpy): windows, surrounds, doors, shutters, railings, ledges, shop fronts.
# usage: python pieces.py <output folder> [look]   (needs bpy, numpy, scipy; kit.py from ../cars does the shapes, shade and file)
# Axes: x along the wall, y up, z out of the wall, metres. A part is made at the size in SIZE and stretched in pieces.js so that
# its mouldings keep their thickness: what lies near an edge stays with that edge. Every part comes twice: full, and light ("name-").
import sys,os,math;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../cars'))
import numpy as np,kit as K
from mathutils import Vector
from kit import mesh,box,grid,lathe,tube,bar,move,mod,smooth,add,R,pi,fix
# colour, roughness, metal, paint (1 colour of the wall or trim, .5 second colour), kind (1 glass, .6 lamp, .3 leaves)
K.MAT.update(wall=((1,1,1),.9,0,1,0),trim=((1,1,1),.82,0,1,0),sec=((1,1,1),.42,0,.5,0),wood=((1,1,1),.5,0,1,0),pane=((.03,.032,.038),.04,0,0,1),iron=((.022,.021,.025),.46,.55,0,0),zinc=((.36,.38,.40),.42,.75,0,0),
 brass=((.62,.42,.16),.28,1,0,0),step=((.36,.34,.31),.85,0,0,0),leaf=((.07,.16,.035),.6,0,0,.3),bloom=((.62,.03,.06),.6,0,0,.3),pot=((.30,.12,.06),.8,0,0,0),lamp=((1,.82,.55),.3,0,0,.6),white=((.66,.66,.64),.5,0,0,0),dark=((.03,.03,.033),.6,0,0,0),steel=((.55,.56,.57),.35,.9,0,0))
SIZE={};LITE=False
def sweep(x0,y0,x1,y1,prof,sides='LTRB'):
    # a moulding around a rectangle, mitred: prof = (distance inwards, z); without B it is open at the bottom
    st=[(x0,y0,1,1),(x0,y1,1,-1),(x1,y1,-1,-1),(x1,y0,-1,1)];shut='B' in sides
    return grid([[(x+sx*d,y+(sy*d if shut or y==y1 else 0),z) for d,z in prof] for x,y,sx,sy in st],cu=shut)
def ledge(x0,x1,y,prof,rise=None,n=2):
    # a horizontal moulding whose ends turn back to the wall: prof = (height, z); rise(t) lifts it (pediments, arches)
    f=rise or(lambda t:0);Q=[[(x0-z,y+h+f(0),0) for h,z in prof]]
    for i in range(n):t=i/(n-1);Q.append([(x0-z+(x1-x0+2*z)*t,y+h+f(t),z) for h,z in prof])
    return grid(Q+[[(x1+z,y+h+f(1),0) for h,z in prof]])
def quad(x0,y0,x1,y1,z):return mesh([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],False)
def bx(x0,x1,y0,y1,z0,z1,b=.006):return box(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0),0 if LITE else b,1)
def pick(full,lite):return lite if LITE else full
def reveal(g,W,H,d=-.17):o=sweep(-W/2,0,W/2,H,[(0,0),(0,d)]);p=o.data.polygons[0];p.normal.dot(p.center-Vector((0,H/2,0)))>0 and o.data.flip_normals();add(g,'wall',o,sharp=20)
OUT=[(0,-.17),(0,-.105),(.007,-.097),(.047,-.097),(.053,-.104),(.053,-.15)]
SASH=[(0,-.15),(0,-.092),(.006,-.084),(.04,-.084),(.05,-.094),(.058,-.112),(.058,-.13)]
def sash(g,x0,y0,x1,y1,bars=(),cols=(),m='sec'):
    add(g,m,sweep(x0,y0,x1,y1,pick(SASH,[(0,-.15),(0,-.084),(.052,-.084),(.058,-.13)])),sharp=30);add(g,'pane',quad(x0+.05,y0+.05,x1-.05,y1-.05,-.128))
    for y in bars:add(g,m,bx(x0+.05,x1-.05,y-.013,y+.013,-.13,-.1,.004))
    for x in cols:add(g,m,bx(x-.013,x+.013,y0+.05,y1-.05,-.13,-.1,.004))
def frame(g,W,H):add(g,'sec',sweep(-W/2,0,W/2,H,pick(OUT,[(0,-.17),(0,-.097),(.05,-.097),(.053,-.15)])),sharp=30)
def window(name,W,H):SIZE[name]=(W,H);reveal(name,W,H);frame(name,W,H);return name
def casement(n='casement',W=1.12,H=1.7,bars=0,top=0):
    # two wings, with a light above them if top says how high
    g=window(n,W,H);t=H-top if top else H
    for s in(-1,1):a,b=sorted((s*.006,s*(W/2-.045)));sash(g,a,.045,b,t-(.03 if top else .045),[.045+(t-.09)*(i+1)/(bars+1) for i in range(bars)])
    add(g,'sec',bx(-.022,.022,.06,t-.05,-.09,-.07))
    if top:add(g,'sec',bx(-W/2+.04,W/2-.04,t-.045,t+.03,-.15,-.068,.012));sash(g,-W/2+.045,t+.025,W/2-.045,H-.045,(),(0,))
    if not LITE:add(g,'brass',box((.03,min(1.0,H*.48),-.062),(.014,.1,.014),.004,1))
    add(g,'zinc',mesh([(-W/2,.0,-.1),(W/2,.0,-.1),(W/2,-.012,.035),(-W/2,-.012,.035),(W/2,-.03,.035),(-W/2,-.03,.035)],[(0,3,2,1),(3,5,4,2)],False))
def slide(n='sash',W=1.15,H=1.75,cols=1):
    g=window(n,W,H);m=H*.5
    for y0,y1,z in((.045,m+.03,0),(m-.03,H-.045,.028)):
        k=len(K.G.get(g,[]));X=W/2-.045;sash(g,-X,y0,X,y1,(),[(-X+2*X*(i+1)/(cols+1)) for i in range(cols)]);[move(o[0],(0,0,z)) for o in K.G[g][k:]]
    add(g,'step',bx(-W/2,W/2,0,.05,-.12,.02))
def plainpane(n='modern',W=2.6,H=1.75):
    g=window(n,W,H);X=W/2-.045
    for a,b in((-X,-X+2*X*.33),(-X+2*X*.33,-X+2*X*.67),(-X+2*X*.67,X)):sash(g,a+.004,.045,b-.004,H-.045)
    add(g,'zinc',mesh([(-W/2,0,-.1),(W/2,0,-.1),(W/2,-.012,.04),(-W/2,-.012,.04),(W/2,-.03,.04),(-W/2,-.03,.04)],[(0,3,2,1),(3,5,4,2)],False))
ARCH=[(.0,-.004),(.0,.03),(-.012,.045),(-.035,.045),(-.04,.035),(-.10,.035),(-.108,.05),(-.12,.062),(-.14,.066),(-.152,.05),(-.152,-.002)]
SILL=[(-.13,0),(-.13,.05),(-.1,.075),(-.075,.1),(-.05,.15),(-.012,.16),(0,.152),(.012,0)]
HOOD=[(0,0),(0,.03),(.02,.045),(.03,.075),(.05,.095),(.062,.15),(.1,.165),(.112,.2),(.13,.205),(.15,0)]
low=lambda P,k=2:P if not LITE else[P[0]]+P[1:-1:k]+[P[-1]]
def console(g,x,y,w=.11,h=.24,d=.13,m='trim'):
    # an S-shaped bracket
    n=pick(11,5);P=[]
    for i in range(n):t=i/(n-1);P.append((y-h*t,d*(1-t)**1.25*(1+.18*math.sin(t*2*pi))+.022))
    o=grid([[(x+s*w/2,a,b) for a,b in P] for s in(-1,1)]);add(g,m,o,sharp=50)
    for s in(-1,1):add(g,m,fix_side(x+s*w/2,P,s),sharp=20)
def fix_side(x,P,s):
    V=[(x,a,b) for a,b in P]+[(x,a,0) for a,b in P];n=len(P);F=[(i,i+1,n+i+1,n+i) for i in range(n-1)];return mesh(V,[f if s<0 else f[::-1] for f in F],False)
def surround(n,W=1.12,H=1.7,hood=None):
    g=n;SIZE[n]=(W,H);add(g,'trim',sweep(-W/2,0,W/2,H,low(ARCH),'LTR'),sharp=28);X=W/2+.15
    add(g,'trim',ledge(-X-.0,X+.0,0,low(SILL)),sharp=28)
    if hood:
        for s in(-1,1):console(g,s*(W/2+.075),-.13,.1,.17,.1)
        y=H+.16
        if hood=='flat':add(g,'trim',ledge(-X,X,y+.02,low(HOOD)),sharp=28);add(g,'trim',bx(-.09,.09,H-.02,y+.03,0,.105,.012))
        else:
            r=(lambda t:.34*(1-abs(2*t-1))) if hood=='gable' else (lambda t:.3*math.sin(pi*t)**.8 if 0<t<1 else 0);k=3 if hood=='gable' else pick(13,7)
            add(g,'trim',ledge(-X,X,y+.02,low(HOOD),r,k),sharp=40);add(g,'trim',ledge(-X+.02,X-.02,y-.01,low([(0,0),(0,.05),(.03,.075),(.05,.08),(.06,0)])),sharp=28)
            V=[(-X,y+.03,.03)]+[(-X+2*X*i/(k-1),y+.05+r(i/(k-1)),.03) for i in range(k)]+[(X,y+.03,.03)];add(g,'trim',mesh(V,[tuple(range(len(V)))[::-1]],False))
            if not LITE:
                for i in range(7):a=pi*(i+.5)/7;add(g,'trim',tube([(0,y+.07,.03),(math.cos(a)*.12,y+.08+math.sin(a)*.13,.045)],[.012,.026],6,3,straight=True),sharp=60)
                add(g,'trim',box((0,y+.075,.05),(.09,.05,.05),.02,2))
def plainband(n='band_w',W=1.12,H=1.7):
    # a flat plaster band and a stone sill
    SIZE[n]=(W,H);add(n,'trim',sweep(-W/2,0,W/2,H,[(0,-.002),(0,.02),(-.004,.024),(-.116,.024),(-.12,.02),(-.12,-.002)],'LTR'),sharp=28);add(n,'step',ledge(-W/2-.12,W/2+.12,0,low([(-.09,0),(-.09,.1),(-.08,.115),(-.015,.115),(0,.1),(.008,0)])),sharp=28)
def brickhead(n='brick_w',W=1.2,H=1.75):
    # a flat arch of standing bricks and a sill of stone
    SIZE[n]=(W,H);k=pick(13,7);rng=np.random.default_rng(3)
    for i in range(k):
        t=(i+.5)/k-.5;x=t*(W+.1);a=-t*.55;w=(W+.1)/k*.93;v=.75+.4*rng.random();o=box((0,0,0),(w,.25,.05),0 if LITE else .005,1);move(o,(x+t*.06,H+.125,.0+.006*rng.random()),R('Z',a));add(n,'wall',o,tint=(lambda v:lambda P,N,C,X:C.__imul__(v))(v))
    add(n,'step',ledge(-W/2-.1,W/2+.1,0,low([(-.12,0),(-.12,.07),(-.105,.085),(-.02,.085),(0,.07),(.008,0)])),sharp=28)
def stonehead(n='stone_w',W=1.2,H=2.3):
    SIZE[n]=(W,H);add(n,'trim',sweep(-W/2,0,W/2,H,low([(0,-.004),(0,.02),(-.02,.036),(-.11,.036),(-.13,.05),(-.15,.05),(-.16,-.002)]),'LTR'),sharp=28);add(n,'trim',ledge(-W/2-.17,W/2+.17,H+.15,low(HOOD)),sharp=28)
    for s in(-1,1):console(n,s*(W/2+.1),H+.15,.12,.34,.13)
    o=bx(-.1,.1,H-.03,H+.16,0,.09,.012);add(n,'trim',o)
def shutter(n='shutter',W=.5,H=1.7):
    SIZE[n]=(W,H);z0,z1=.012,.052;c=[(0,z0),(0,z1-.005),(.005,z1),(.055,z1),(.058,z1-.012)]
    for a,b in((0,H*.36),(H*.36,H)):add(n,'wood',sweep(-W/2,a,W/2,b,low(c)),sharp=30)
    for a,b in((0,H*.36),(H*.36,H)):
        k=max(3,int((b-a-.12)/pick(.052,.13)))
        for i in range(k):
            y=a+.06+(b-a-.12)*(i+.5)/k;h=(b-a-.12)/k*.72;add(n,'wood',mesh([(-W/2+.05,y-h/2,z1-.006),(W/2-.05,y-h/2,z1-.006),(W/2-.05,y+h/2,z0+.006),(-W/2+.05,y+h/2,z0+.006),(-W/2+.05,y-h/2-.008,z1-.012),(W/2-.05,y-h/2-.008,z1-.012)],[(0,1,2,3),(4,5,1,0)],False))
    add(n,'wood',quad(-W/2+.05,.05,W/2-.05,H-.05,z0),tint=lambda P,N,C,X:C.__imul__(.3))
    if not LITE:
        for y in(.2,H-.2):add(n,'iron',box((-W/2+.09,y,.056),(.2,.028,.006),0))
def door(n='door',W=1.7,H=2.86,T=2.28):
    SIZE[n]=(W,H);reveal(n,W,H,-.3);z=-.12;mv=lambda k:[move(o[0],(0,0,z)) for o in K.G[n][k:]]
    k=len(K.G[n]);add(n,'sec',sweep(-W/2,0,W/2,H,[(0,-.17),(0,-.08),(.01,-.07),(.07,-.07),(.08,-.085),(.08,-.15)]),sharp=30);add(n,'sec',bx(-W/2+.07,W/2-.07,T,T+.1,-.15,-.05,.014));sash(n,-W/2+.08,T+.09,W/2-.08,H-.075,(),(-.26,.26))
    for s in(-1,1):
        a,b=sorted((s*.004,s*(W/2-.08)));add(n,'sec',quad(a,.05,b,T,-.115))
        for y0,y1 in((.06,.52),(.60,1.22),(1.30,T-.06)):add(n,'sec',sweep(a+.07,y0+.04,b-.07,y1,low([(-.012,-.115),(-.004,-.096),(.012,-.092),(.022,-.1),(.034,-.118),(.075,-.118),(.095,-.102),(.1,-.101)])),sharp=30);add(n,'sec',quad(a+.165,y0+.135,b-.165,y1-.095,-.1015))
    add(n,'sec',bx(-.03,.03,.05,T,-.12,-.082,.01));add(n,'zinc',bx(-W/2+.09,W/2-.09,.06,.2,-.114,-.108,0))
    if not LITE:add(n,'brass',tube([(.08,1.04,-.11),(.08,1.04,-.05),(.2,1.04,-.05)],.011,8,8));add(n,'brass',box((.08,1.04,-.11),(.045,.24,.008),.003,1));add(n,'brass',box((-.3,1.1,-.112),(.24,.05,.008),.003,1))
    mv(k);add(n,'step',bx(-W/2,W/2,-.02,.05,-.3,.06,.01));add(n,'step',bx(-W/2-.15,W/2+.15,-.17,-.01,-.02,.36,.014))
def doorway(n='doorway',W=1.7,H=2.86):
    SIZE[n]=(W,H);add(n,'trim',sweep(-W/2,-.02,W/2,H,[(d*1.45,z*1.35) for d,z in low(ARCH)],'LTR'),sharp=28);add(n,'trim',ledge(-W/2-.24,W/2+.24,H+.24,[(h*1.15,z*1.35) for h,z in low(HOOD)]),sharp=28)
    for s in(-1,1):console(n,s*(W/2+.12),H+.25,.15,.42,.18)
    add(n,'trim',bx(-.12,.12,H-.04,H+.25,0,.13,.016))
def railing(n='railing',W=1.,H=.98):
    # one metre of wrought iron; stands at z = 0 and faces out
    SIZE[n]=(W,H);add(n,'iron',box((0,H-.015,0),(W,.03,.052),0 if LITE else .008,2));add(n,'iron',box((0,H-.12,0),(W,.012,.022),0));add(n,'iron',box((0,.07,0),(W,.014,.026),0));k=8
    for i in range(k):
        x=-W/2+W*(i+.5)/k;add(n,'iron',bar((x,.07,0),(x,H-.12,0),.0075,n=pick(6,3)),sharp=60)
        if not LITE:
            add(n,'iron',K.ball((x,.52,0),(.016,.022,.016),6))
            if i%2:
                P=[(x-W/k/2+math.cos(a)*r*1.1,.27+math.sin(a)*r,0) for a,r in((4.6,.055),(3.4,.055),(2.2,.052),(1.0,.05),(-.2,.042),(-1.4,.03),(-2.4,.018))];add(n,'iron',tube(P,.005,5,14),sharp=60);add(n,'iron',move(tube(P,.005,5,14),(0,.99,0),None,(1,-1,1)) if 0 else tube([(a,1.04-b,c) for a,b,c in P],.005,5,14),sharp=60)
        add(n,'iron',lathe([(.0,.0)]+[(.018,.0),(.018,.006),(0,.006)],(x,H-.066,0),(0,0,1),pick(8,4)))if not LITE else None
def slab(n='slab',W=1.,D=1.):
    SIZE[n]=(W,D);P=[(-.17,0),(-.17,D-.07),(-.14,D-.05),(-.11,D-.045),(-.09,D-.015),(-.03,D),(0,D),(.004,D-.02),(.004,0)];add(n,'trim',grid([[(x,h,z) for h,z in P] for x in(-W/2,W/2)],caps=True),sharp=28)
def strip(n,P,W=1.,m='trim',dent=0):
    # a moulding that runs along the wall, one metre of it
    SIZE[n]=(W,0);add(n,m,grid([[(x,h,z) for h,z in low(P)] for x in(-W/2,W/2)]),sharp=28)
    for i in range(dent):x=-W/2+W*(i+.5)/dent;add(n,m,bx(x-W/dent*.3,x+W/dent*.3,-.115,-.03,0,.1,.006))
def modillion(n='modillion'):SIZE[n]=(.16,.3);console(n,0,0,.16,.3,.24);add(n,'trim',bx(-.1,.1,-.012,.03,0,.29,.008))
def bracket(n='bracket'):SIZE[n]=(.2,.5);console(n,0,0,.2,.5,.62);add(n,'trim',bx(-.12,.12,-.02,.03,0,.7,.012))
def quoin(n='quoin',W=.52,H=.4):SIZE[n]=(W,H);o=bx(-W/2,W/2,.008,H-.008,-.02,.035,.014);add(n,'trim',o)
def pipe(n='pipe',H=3.2):
    SIZE[n]=(.12,H);add(n,'zinc',move(lathe([(.045,0),(.045,H*.5-.03),(.052,H*.5-.025),(.052,H*.5+.025),(.045,H*.5+.03),(.045,H)],(0,0,0),(0,1,0),pick(12,6)),(0,0,.09)),sharp=50)
    if not LITE:add(n,'zinc',box((0,H*.25,.06),(.13,.03,.12),.004,1))
def planter(n='planter',W=1.):
    # a box of geraniums
    SIZE[n]=(W,.2);rng=np.random.default_rng(5);add(n,'pot',bx(-W/2,W/2,0,.17,.03,.2,.01));V=[];F=[];B=[];E=[]
    for i in range(pick(120,34)):
        s=pick(.05,.09)*(.7+.6*rng.random());p=np.array([(rng.random()-.5)*W,.15+rng.random()**1.5*.24,.115+(rng.random()-.4)*.24]);d=np.array([p[0]*.2+rng.normal()*.5,.5+rng.random(),.7+rng.normal()*.5]);M=K.frame(d);k=len(V);V+=[tuple(p+M@np.array([math.cos(a)*s,math.sin(a)*s,.25*s*math.cos(2*a)])) for a in np.arange(6)/6*2*pi];F.append(tuple(range(k,k+6)))
    add(n,'leaf',mesh(V,F,False),tint=lambda P,N,C,X:C.__imul__((.6+.9*np.clip((P[:,1]-.12)/.25,0,1))[:,None]))
    for i in range(pick(26,9)):
        p=((rng.random()-.5)*W*.95,.3+rng.random()*.15,.12+(rng.random()-.3)*.24)
        for j in range(pick(5,2)):
            q=np.array(p)+rng.normal(size=3)*.022;s=pick(.024,.045);M=K.frame(rng.normal(size=3)+[0,.8,1.]);k=len(B);B+=[tuple(q+M@np.array([math.cos(a)*s,math.sin(a)*s,0])) for a in np.arange(5)/5*2*pi];E.append(tuple(range(k,k+5)))
    add(n,'bloom',mesh(B,E,False))
def cooler(n='cooler'):
    SIZE[n]=(.82,.56);add(n,'white',bx(-.41,.41,0,.56,.06,.36,.015));add(n,'dark',lathe([(0,0),(.2,0),(.21,.006)],(-.1,.28,.361),(0,0,1),pick(24,10)));add(n,'steel',bx(-.36,-.3,-.05,0,0,.34,0),bx(.3,.36,-.05,0,0,.34,0))
    if not LITE:
        for r in(.05,.1,.15,.2):add(n,'white',lathe([(r,.0),(r+.006,.008),(r+.012,.0)],(-.1,.28,.366),(0,0,1),20))
        for i in range(6):add(n,'dark',box((.28,.12+i*.06,.361),(.14,.02,.004),0))
def beam(n='beam',W=1.,H=.17):SIZE[n]=(W,H);add(n,'wood',bx(-W/2,W/2,-H/2,H/2,-.02,.03,.012))
def board(n='board',W=1.,H=1.):SIZE[n]=(W,H);add(n,'trim',bx(-W/2,W/2,0,H,-.03,.03,.012))
def lantern(n='lantern'):
    SIZE[n]=(.2,.5);add(n,'iron',tube([(0,0,0),(0,.1,.1),(0,.12,.24),(0,.04,.28)],.011,6,pick(10,4)));add(n,'iron',lathe([(0,.13),(.03,.1),(.1,.04),(.115,0),(.1,-.005)],(0,-.0,.28),(0,1,0),6));add(n,'lamp',lathe([(.085,-.005),(.05,-.22),(0,-.22)],(0,0,.28),(0,1,0),6));add(n,'iron',lathe([(.055,-.215),(.05,-.24),(0,-.26)],(0,0,.28),(0,1,0),6))
    if not LITE:
        for i in range(6):a=i/6*2*pi;add(n,'iron',bar((math.cos(a)*.09,-.005,.28+math.sin(a)*.09),(math.cos(a)*.054,-.22,.28+math.sin(a)*.054),.005,n=4))
def bells(n='bells'):
    SIZE[n]=(.18,.34);add(n,'steel',bx(-.09,.09,0,.34,0,.018,.004))
    if not LITE:
        for i in range(6):add(n,'white',box((-.02,.05+i*.036,.019),(.1,.022,.004),0));add(n,'dark',K.ball((.062,.05+i*.036,.02),.008,6))
        for i in range(4):add(n,'dark',box((0,.272+i*.014,.019),(.1,.005,.003),0))
def shop(n,kind,W=4.2,H=3.7):
    # the front of a shop around the panes that shops.js paints: same places, in 256ths of a bay
    SIZE[n]=(W,H);X=lambda p:-W/2+p/256*W;Y=lambda p:H*(1-p/256);c=low([(-.02,0),(-.02,.055),(-.012,.065),(0,.06),(.012,.035),(.016,-.0)])
    pane=lambda a,b,w,l:add(n,'wood',sweep(X(a),Y(b+l),X(a+w),Y(b),c),sharp=30);fill=lambda a,b,q,r,z=.045:add(n,'wood',bx(X(a),X(b),Y(r),Y(q),0,z,.008))
    if kind==1:P=[(20,58,76,158),(100,58,76,158)]
    elif kind==3:P=[(20,84,156,132)]+[(20+k*53,58,50,20) for k in range(3)]
    else:P=[(20,58,156,158)]
    for p in P:pane(*p)
    if kind==1:fill(96,100,58,216)
    if kind==3:fill(20,176,78,84);fill(70,73,58,78);fill(123,126,58,78)
    fill(10,20,50,256);fill(176,188,50,256);fill(248,256,50,256);fill(188,248,50,62,.03);fill(20,176,216,256,.05);add(n,'wood',sweep(X(24),Y(250),X(172),Y(224),low([(0,.05),(.0,.072),(.012,.078),(.024,.07),(.034,.052)])),sharp=30)
    pane(190,64,54,130);fill(20,176,50,59,.046)
    fill(188,248,196,256,.03);add(n,'wood',sweep(X(193),Y(252),X(243),Y(202),low([(0,.03),(0,.05),(.012,.056),(.026,.034)])),sharp=30)
    add(n,'brass',tube([(X(196),Y(190),.05),(X(196),Y(188),.11),(X(196),Y(150),.11),(X(196),Y(148),.05)],.014,pick(8,4),pick(12,4)))
    # pilaster, board and cornice
    add(n,'trim',bx(-W/2-.12,-W/2+.13,0,Y(34),0,.1,.01),bx(-W/2-.16,-W/2+.17,0,.32,0,.135,.012));add(n,'trim',ledge(-W/2-.12,-W/2+.13,Y(42),low([(0,.1),(.02,.125),(.06,.13),(.08,.15),(.12,.15),(.13,.1)])),sharp=28)
    add(n,'wood',bx(-W/2,W/2,Y(50),Y(14),0,.07,0));add(n,'trim',grid([[(x,Y(14)+h,z) for h,z in low([(-.04,.07),(-.03,.1),(0,.12),(.02,.2),(.05,.22),(.07,.27),(.1,.28),(.12,0)])] for x in(-W/2,W/2)]),sharp=28)
def build():
    casement();casement('tall',1.31,2.1,0,.62);casement('french',1.15,2.4,2,0);slide();slide('sash6',1.15,1.75,2);plainpane();casement('bars',.95,1.35,2)
    surround('stucco',1.31,2.1,'flat');surround('stucco_g',1.31,2.1,'gable');surround('stucco_a',1.31,2.1,'arch');surround('mould',1.12,1.7);plainband();brickhead();stonehead()
    shutter();door();doorway();railing();slab();modillion();bracket();quoin();pipe();planter();cooler();beam();board();lantern();bells()
    strip('string',[(-.2,0),(-.2,.03),(-.15,.045),(-.13,.075),(-.05,.085),(-.03,.115),(0,.12),(.02,.0)]);strip('dentil',[(-.2,0),(-.2,.03),(-.14,.04),(-.12,.03),(-.03,.03),(-.02,.11),(.0,.13),(.0,.0)],dent=6);strip('foot',[(-.02,0),(-.02,.06),(.5,.06),(.53,.05),(.56,.0)],m='step')
    for k in range(4):shop('shop%d'%k,k)
def obst(n):
    # the wall behind a part, with the hole that its window needs
    W,H=SIZE[n];hole=n in WIN;return sweep(-3-W/2,-3,3+W/2,H+3,[(0,0),(3-(0 if hole else -W),0)]) if hole else quad(-W/2-3,-3,W/2+3,H+3,-.0005)
WIN='casement tall french sash sash6 modern bars door'.split()
if __name__=="__main__" or 1:out={};K.reset()
for LITE in(False,True):
    K.G.clear();build();P=K.collect()
    for g,q in P.items():
        w=obst(g);A,N,T=K.corners(w,30);one={g:q,'wall':[A,N,T,np.ones((len(A),3)),np.zeros((len(A),4))]};K.shade(one,rays=20 if LITE else 40,far=.8,obst=('wall',));q=one[g];q[5]=.15+.85*q[5] if g!='planter' else .5+.5*q[5];out[g+('-' if LITE else '')]=q
if __name__=='__main__':
    K.save(sys.argv[1]+'/pieces.bin',out,{'size':SIZE})
    if 'look' in sys.argv:
        L=['tall','stucco','casement','band_w','shutter','door','doorway','railing','shop1','planter','modillion','dentil','sash','brick_w','stone_w','lantern','cooler','bells','bracket','modern'];O={};W={};x=0;y=0
        for g in L:
            w=max(SIZE[g][0],.6)+.8;x+=w/2
            if x>13:x=w/2;y+=4.6
            O[g]=out[g];W[g]=(x-6.5,y+.4,0);x+=w/2
        K.look(O,sys.argv[1]+'/look%d.jpg',[((-2,5,17),(0,4.2,0),42),((-8.5,2.6,4.5),(-5,1.4,0),42),((1.5,2.6,5),(3.5,1.4,0),42)],paint=(.7,.62,.5),where=W,size=(1200,760),smp=16)
