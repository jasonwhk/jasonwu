# The Nachtigall: an air-cooled twin with wire wheels, and its rider. python bike.py <out folder> [look]
import sys
from kit import *
reset()
FRONT=np.array([0,.32,-.8]);REAR=np.array([0,.32,.66]);NECK=np.array([0,1,-.46]);AX=(NECK-FRONT)/np.linalg.norm(NECK-FRONT);R0=.32
on=lambda y,dx=0,off=0:NECK+AX*((y-1)/AX[1])+np.array([dx,0,0])+np.cross([1,0,0],AX)*off     # a point of the steering axis at height y
# ---------------------------------------------------------------- wheels
def wheel(g,w,front):
    n=90;prof=[(.232,-.62),(.246,-.90),(.262,-1.0),(.280,-.97),(.297,-.80),(.309,-.56),(.317,-.28),(.320,0),(.317,.28),(.309,.56),(.297,.80),(.280,.97),(.262,1.0),(.246,.90),(.232,.62)]
    # grooves: slanted cuts, deeper towards the shoulder
    def wave(a,r,h):
        t=h/w
        if r<.290:return 0
        k=(a*n/(2*pi)+abs(t)*2.6*1)%6;return -.0065 if 1.4<k<2.6 and abs(t)>.2 else 0
    ty=lathe([(r,h*w) for r,h in prof],n=n,wave=wave);add(g,'rubber',ty,sharp=30)
    for s in(-1,1):add(g,'rubber',lathe([(.250,s*w*.94),(.252,s*w*1.0),(.255,s*w*1.0),(.257,s*w*.985)],n=60))
    add(g,'black',lathe([(.236,-w*.66),(.240,-w*.72),(.243,-w*.66),(.236,-w*.60),(.224,-w*.45),(.218,-w*.2),(.217,0),(.218,w*.2),(.224,w*.45),(.236,w*.60),(.243,w*.66),(.240,w*.72),(.236,w*.66),(.224,w*.55),(.212,w*.2),(.211,0),(.212,-w*.2),(.224,-w*.55),(.236,-w*.66)],n=72))
    hw=.040 if front else .050
    add(g,'alu',lathe([(.0,-hw-.012),(.017,-hw-.012),(.017,-hw),(.044,-hw),(.046,-hw+.004),(.046,-hw+.010),(.026,-hw+.018),(.023,0),(.026,hw-.018),(.046,hw-.010),(.046,hw-.004),(.044,hw),(.017,hw),(.017,hw+.012),(0,hw+.012)],n=36))
    for i in range(36):
        a=i/36*2*pi;s=1 if i%2 else -1;tw=.42*(1 if i%4<2 else -1);b=a+tw
        p=[s*(hw-.007),.042*math.cos(a),.042*math.sin(a)];q=[s*w*.10,.213*math.cos(b),.213*math.sin(b)];add(g,'steel',bar(p,q,.0021,n=4));add(g,'steel',bar(q,np.array(p)*.10+np.array(q)*.9,.0036,n=5))
    add(g,'steel',bar([.02,.205,0],[.02,.172,.004],.004,n=6))
    if front:
        for s in(-1,1):brake(g,s*.066,.155,.092);add(g,'black',lathe([(.045,-.004),(.094,-.0035),(.094,.0035),(.045,.004)],[s*.060,0,0],n=36))
    else:
        brake(g,.082,.118,.066);add(g,'alu',lathe([(.02,-.006),(.068,-.004),(.068,.004),(.02,.010)],[.074,0,0],n=30))
        # sprocket
        add(g,'steel',lathe([(.055,-.004),(.108,-.0035),(.108,.0035),(.055,.004)],[-.086,0,0],n=88,wave=lambda a,r,h:.007*(1 if int(a*88/(2*pi)+.5)%2 else 0)*(r>.1)));add(g,'dark',lathe([(.02,-.012),(.062,-.006),(.062,.006),(.02,.02)],[-.078,0,0],n=30))
def brake(g,x,r1,r0):
    # a ring with slots: holes in three rows
    n=120
    for s in(-1,1):
        Q=[]
        for i in range(n):
            a=i/n*2*pi;Q.append([[x+s*.0025,r*math.cos(a),r*math.sin(a)] for r in np.linspace(r0,r1,8)])
        o=grid(Q,cu=True)
        P=co(o)
        if (o.data.polygons[0].normal.x*s)<0:o.data.flip_normals()
        def tint(P,N,C,X):
            a=np.arctan2(P[:,2],P[:,1]);r=np.hypot(P[:,1],P[:,2]);i=np.round(a/(2*pi)*n).astype(int);j=np.round((r-r0)/(r1-r0)*7).astype(int);h=((i+j)%5==0)&(j>0)&(j<7);C[h]=.006;X[h,1]=0;X[h,0]=.9
        add(g,'disc',o,tint=tint)
    add(g,'steel',lathe([(r1,-.0025),(r1+.0006,0),(r1,.0025)],[x,0,0],n=72));add(g,'steel',lathe([(r0,-.0025),(r0-.0006,0),(r0,.0025)],[x,0,0],n=60))
wheel('front',.056,True);wheel('rear',.070,False)
# ---------------------------------------------------------------- frame and engine
g='frame'
for s in(-1,1):
    add(g,'black',tube([[s*.02,.97,-.425],[s*.075,.90,-.32],[s*.10,.84,-.14],[s*.11,.808,.12],[s*.11,.826,.36],[s*.092,.857,.60],[s*.055,.892,.74]],.0155,n=12,k=30))
    add(g,'black',tube([[s*.02,.90,-.40],[s*.075,.70,-.345],[s*.105,.42,-.29],[s*.115,.245,-.20],[s*.12,.225,.02],[s*.125,.29,.17],[s*.105,.50,.21],[s*.09,.80,.20]],.0155,n=12,k=40))
    add(g,'black',tube([[s*.11,.52,.21],[s*.095,.68,.42],[s*.10,.82,.56]],.011,n=8,k=10))
    # swing arm and shock absorber
    add(g,'black',tube([[s*.075,.36,.165],[s*.125,.35,.24],[s*.130,.33,.5],[s*.130,.32,.68]],[.022,.021,.019,.018],n=12,k=16));add(g,'alu',box([s*.130,.32,.675],[.020,.045,.09],.006));add(g,'steel',bolt([s*.142,.32,.66],[s,0,0],.017,.014))
    a,b=np.array([s*.150,.355,.585]),np.array([s*.140,.79,.455]);d=(b-a)/np.linalg.norm(b-a);L=np.linalg.norm(b-a);add(g,'chrome',bar(a+d*.03,b-d*.05,.007,n=8));add(g,'black',bar(a+d*.02,a+d*.17,.017,n=14));add(g,'alu',lathe([(.0,0),(.031,0),(.031,.014),(.0,.014)],a+d*.06,d,24));add(g,'alu',lathe([(0,-.045),(.031,-.045),(.031,0),(.022,.03),(0,.03)],b-d*.06,d,24));add(g,'gold',bar(a+d*.005,a+d*.10,.021,n=16) if 0 else lathe([(0,0),(.014,0),(.014,.02),(0,.02)],a+d*.17,d,16))
    F=frame(d);n=9*14;h0,h1=.075,L-.105;pts=[]
    for i in range(n+1):t=i/n;an=t*9*2*pi;pts.append(a+d*(h0+(h1-h0)*t)+(math.cos(an)*F[:,0]+math.sin(an)*F[:,1])*.0265)
    add(g,'chrome',tube(pts,.0042,n=6,straight=True))
    for e in(a,b):add(g,'steel',lathe([(.005,-.013),(.014,-.013),(.014,.013),(.005,.013)],e,[1,0,0],14));add(g,'steel',bolt(e+[s*.013,0,0],[s,0,0],.011,.009))
    # rider's pegs and levers
    add(g,'alu',tube([[s*.125,.30,.14],[s*.165,.318,.15],[s*.18,.322,.15]],.011,n=8,k=6));add(g,'rubber',bar([s*.178,.325,.15],[s*.262,.330,.15],.0125,n=10));[add(g,'rubber',lathe([(.0128,-.0025),(.0145,0),(.0128,.0025)],[s*(.19+i*.011),.3258+i*.0006,.15],[1,0,0],10)) for i in range(7)]
    add(g,'steel',tube([[s*.135,.28,.12],[s*.155,.265,.02],[s*.160,.29,-.07]],.0065,n=7,k=8));add(g,'rubber',bar([s*.158,.29,-.07],[s*.205,.292,-.07],.0085,n=8))
add(g,'black',lathe([(.0,-.085),(.036,-.085),(.036,-.06),(.028,-.05),(.028,.05),(.036,.06),(.036,.085),(0,.085)],on(.955),AX,20));add(g,'black',box([0,.80,.33],[.20,.012,.36],.004));add(g,'black',bar([-.11,.80,.12],[.11,.80,.12],.012));add(g,'black',bar([-.10,.84,.62],[.10,.84,.62],.010))
add(g,'black',tube([[0,.92,-.40],[0,.885,-.2],[0,.83,.05],[0,.80,.3]],.022,n=10,k=12))
# crankcase: two halves with a seam, round covers with bolts
cc=loftn([[-.215,.095,.060,.345,2.6],[-.19,.118,.095,.345,2.8],[-.10,.125,.115,.35,3],[.04,.125,.115,.365,3],[.12,.118,.10,.385,2.8],[.165,.09,.07,.39,2.5]],26,n=40);add(g,'cast',cc);add(g,'cast',box([0,.245,-.03],[.19,.05,.22],.018,3))
for i in range(6):add(g,'cast',box([0,.226,-.115+i*.034],[.17,.022,.006],.002,1))
def cover(x,y,z,r,s,h,holes,m='alu'):
    add(g,m,lathe([(0,h),(r*.55,h),(r*.62,h-.003),(r*.66,h-.010),(r*.82,h-.013),(r*.90,h-.020),(r*.93,h-.034),(r*.93,h-.048),(r*1.02,h-.048),(r*1.03,h-.060),(r*.95,h-.065)],[s*x,y,z],[s,0,0],44))
    for i in range(holes):a=i/holes*2*pi+.3;add(g,'steel',bolt([s*(x+h-.050),y+r*.975*math.cos(a),z+r*.975*math.sin(a)],[s,0,0],.0055,.006))
cover(.105,.345,.035,.098,1,.078,9);cover(.105,.345,-.115,.075,1,.066,7);cover(.105,.345,-.095,.092,-1,.072,8);cover(.105,.395,.115,.062,-1,.052,5)
o=text('NACHTIGALL',.017,.0012);add(g,'black',move(o,[.1845,.345,.035],np.c_[[0,0,-1],[0,1,0],[1,0,0]]))
add(g,'chrome',lathe([(0,.010),(.012,.010),(.016,.007),(.017,0)],[-.176,.345,-.095],[-1,0,0],20));add(g,'steel',lathe([(0,.016),(.013,.016),(.016,.008),(.016,0)],[.150,.437,.02],[.5,1,0],12))
# cylinders lean forward: thin plates around two barrels, then the head
T=-.18;up=np.array([0,math.cos(T),math.sin(T)]);RT=R('X',T);base=np.array([0,.455,-.085])
def plate(h,w,d,t,m='cast',r=.022,z=0):
    # rounded rectangle, bevelled
    a=np.linspace(0,2*pi,32,endpoint=False);x=np.sign(np.cos(a))*abs(np.cos(a))**.42*w/2;q=np.sign(np.sin(a))*abs(np.sin(a))**.42*d/2;Q=[]
    for k,y in((.0,-t/2),(.985,-t/2),(1,-t/4),(1,t/4),(.985,t/2),(0,t/2)):Q.append(np.c_[x*k,np.full(32,y),q*k+z])
    o=grid(Q,cv=True);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();add(g,m,move(o,base+up*h,RT),sharp=30)
plate(.09,.225,.135,.21,'dark')
for i in range(9):plate(.012+i*.0175,.272+.004*(i>1),.180,.0055)
plate(.182,.278,.186,.022,'cast');
for i in range(4):plate(.204+i*.0155,.268-.010*i,.176-.004*i,.0055)
plate(.225,.225,.14,.07,'dark');plate(.268,.236,.160,.018,'cast')
vc=loftn([[-.122,.010,.004,0,2.5],[-.118,.060,.022,0,2.8],[-.09,.068,.030,0,3],[.09,.068,.030,0,3],[.118,.060,.022,0,2.8],[.122,.010,.004,0,2.5]],22,n=28);add(g,'alu',move(vc,base+up*.292,RT@R('Y',pi/2)))
for s in(-1,1):
    for q in(-1,1):add(g,'steel',bolt(base+RT@np.array([s*.085,.318,q*.034]),up,.008,.008))
    add(g,'black',tube([base+RT@np.array([s*.07,.285,-.085]),base+RT@np.array([s*.075,.29,-.115]),[s*.07,.80,-.23],[s*.03,.86,-.2]],[.010,.010,.004,.004],n=8,k=14));add(g,'steel',lathe([(.0,-.012),(.026,-.012),(.026,.012),(0,.012)],base+RT@np.array([s*.122,.292,0]),[1,0,0],24))
    # header: a fat curve from the head down, under the engine to the silencer
    f=base+RT@np.array([s*.065,.222,-.085]);add(g,'steel',lathe([(.021,-.006),(.033,-.006),(.033,.010),(.021,.010)],f,[0,-.05,-1],20))
    end=[.128,.225,.10] if s>0 else [.06,.215,.03]
    pts=[f,f+[s*.005,-.002,-.05],f+[s*.010,-.055,-.10],[s*.082,.45,-.335],[s*.085,.28,-.315],[s*.085 if s>0 else -.05,.205,-.235],[.110 if s>0 else .02,.200,-.08],end]
    def heat(P,N,C,X):
        k=np.exp(-((P[:,1]-.60)/.05)**2)*.8;q=np.exp(-((P[:,1]-.52)/.04)**2)*.5;C[:]=C*(1-k[:,None])+np.array([.46,.26,.12])*k[:,None];C[:]=C*(1-q[:,None])+np.array([.24,.24,.42])*q[:,None]
    add(g,'pipe',tube(pts,.0205,n=16,k=44),tint=heat)
    # carburettors with bell and filter
    c=base+RT@np.array([s*.062,.215,.085]);add(g,'rubber',bar(c,c+[0,.012,.045],.024,n=16));add(g,'alu',bar(c+[0,.012,.045],c+[0,.024,.115],.029,n=18));add(g,'alu',lathe([(0,-.045),(.020,-.045),(.026,-.04),(.026,.028),(.030,.03),(.030,.040),(.012,.046),(0,.046)],c+[0,.005,.08],[0,1,0],18));add(g,'dark',lathe([(.029,0),(.036,.004),(.040,.012),(.040,.06),(.034,.066),(0,.066)],c+[0,.024,.115],[0,.17,1],20,wave=lambda a,r,h:.0022*(1 if int(round(a*10/pi))%2 else -1)*(r>.035)))
add(g,'pipe',tube([[.02,.20,-.08],[.07,.205,.01],[.11,.215,.08],[.140,.235,.16],[.168,.275,.26],[.178,.30,.33]],.0235,n=16,k=26))
# silencer: long, with a brushed end and the bore
a=np.array([.180,.304,.325]);d=np.array([.06,.20,1]);d/=np.linalg.norm(d);add(g,'steel',lathe([(.024,-.01),(.027,0),(.046,.055),(.050,.075),(.0505,.40),(.049,.415),(.046,.425),(.040,.428),(.030,.426),(.027,.422),(.0265,.40),(.0265,.36)],a,d,32));add(g,'matt',lathe([(.0265,.361),(0,.361)],a,d,20));[add(g,'chrome',lathe([(.0505,-.006),(.053,-.004),(.053,.004),(.0505,.006)],a+d*h,d,32)) for h in(.088,.385)]
add(g,'black',tube([a+d*.30+[-.03,.045,0],[.15,.52,.60],[.115,.66,.52]],.007,n=7,k=6))
o=text('NACHTIGALL',.020,.0008);F=np.c_[-d,np.cross([1,0,0],-d)*1,[1,0,0]];u=np.cross(d,[1,0,0]);u=u if u[1]>0 else -u;add(g,'black',move(o,a+d*.235+np.array([.0508,0,0]),np.c_[-d,u,np.cross(-d,u)]))
# chain: a row of links round both sprockets
c0,r0,c1,r1=np.array([.32,.66]),.112,np.array([.375,.135]),.036;L=[]
for t in np.linspace(0,1,44):L.append((c0[0]+r0*math.cos(t*pi*1.03-.0),c0[1]+r0*math.sin(t*pi*1.03)))
lo=[(c0[0]-r0,c0[1]),(c1[0]-r1,c1[1])];hi=[(c1[0]+r1,c1[1]),(c0[0]+r0,c0[1])]
path=L+[tuple(np.array(lo[0])*(1-t)+np.array(lo[1])*t-np.array([.012*math.sin(t*pi),0])) for t in np.linspace(0,1,50)[1:]]+[tuple(np.array(hi[0])*(1-t)+np.array(hi[1])*t) for t in np.linspace(0,1,50)]
path=np.array(path);s_=np.r_[0,np.cumsum(np.hypot(*np.diff(path,axis=0).T))];n=int(s_[-1]/.0159);n-=n%2
for i in range(n):
    q=[np.interp(t*s_[-1],s_,path[:,k]) for t in((i+.5)/n,(i+.52)/n) for k in(0,1)];an=math.atan2(q[2]-q[0],q[3]-q[1]);w=.0125 if i%2 else .0095
    if 0:continue
    add(g,'dark' if i%2 else 'steel',box([-.086,q[0],q[1]],[w,.0105,.0175],0,rot=R('X',-an)),sharp=20)
add(g,'black',tube([[-.092,.452,.70],[-.092,.452,.55],[-.092,.44,.40],[-.092,.425,.26]],.013,n=8,k=10))
# side panels, battery, oil cooler, horn
for s in(-1,1):
    o=loftn([[.10,.004,.05,.64,2.4],[.13,.012,.085,.645,2.6],[.22,.016,.092,.665,2.8],[.31,.012,.075,.70,2.6],[.36,.004,.035,.73,2.4]],16,n=24);add(g,'paint',move(o,[s*.122,0,0]));t=text('900',.05,.001);add(g,'chrome',move(t,[s*.1375,.665,.225],np.c_[[0,-.12*s*0,-s],[0,1,0],[s,0,0]]))
add(g,'matt',box([0,.655,.26],[.19,.20,.20],.02));add(g,'dark',box([0,.735,-.385],[.22,.060,.028],.006));[add(g,'alu',box([0,.711+i*.0082,-.401],[.196,.0022,.012],0)) for i in range(7)]
for s in(-1,1):add(g,'steel',lathe([(0,-.008),(.012,-.008),(.012,.01),(0,.01)],[s*.112,.735,-.385],[s,0,0],12));add(g,'black',tube([[s*.112,.735,-.385],[s*.125,.70,-.36],[s*.10,.52,-.27]],.007,n=7,k=8))
add(g,'steel',lathe([(0,.012),(.018,.012),(.030,.006),(.035,0),(.036,-.016),(.02,-.03),(0,-.03)],[-.075,.64,-.375],[0,0,-1],24))
# the stand it leans on
add('stand','steel',tube([[-.12,.30,.10],[-.20,.12,.14],[-.262,.012,.155]],.0095,n=9,k=8));add('stand','steel',box([-.272,.008,.158],[.055,.010,.036],.003))
# ---------------------------------------------------------------- tank, seat, tail
def tank():
    Z=[[-.475,.030,.030,.965,2.0],[-.455,.075,.062,.965,2.1],[-.40,.122,.090,.967,2.25],[-.31,.152,.108,.965,2.4],[-.20,.158,.112,.960,2.5],[-.10,.140,.108,.945,2.5],[0,.112,.094,.922,2.4],[.08,.092,.074,.895,2.3],[.125,.078,.048,.872,2.1],[.14,.045,.022,.862,2.0]]
    o=loftn(Z,56,n=64);P=co(o)
    # flat belly over the frame, hollows for the knees, a soft crease along the shoulder
    P[:,1]=np.where(P[:,1]<.872,.872+(P[:,1]-.872)*.25,P[:,1]);k=np.exp(-((P[:,2]+.02)/.105)**2)*np.exp(-((P[:,1]-.915)/.055)**2);P[:,0]*=1-.20*k;P[:,1]+=.010*np.exp(-(P[:,0]/.045)**2)*(P[:,1]>.96)*np.exp(-((P[:,2]+.25)/.2)**2);return setco(o,P)
def ttint(P,N,C,X):
    # a dark band with thin gold lines, from the badge back to the seat
    y=P[:,1]-(.955-.10*(P[:,2]+.3));s=(abs(P[:,0])>.05)
o=tank();TB=BVHTree.FromPolygons(co(o).tolist(),[list(p.vertices) for p in o.data.polygons]);add(g,'paint',o)
def hug(z,y,s,h=.0012):
    c=TB.ray_cast(Vector((s*.6,y,z)),Vector((-s,0,0)));return np.array(c[0])+np.array(c[1])*h*(1 if c[1].x*s>0 else -1),np.array(c[1])*(1 if c[1].x*s>0 else -1)
for s in(-1,1):
    # two pin stripes that follow the tank, and the name
    for dy,r in((0,.0022),(-.012,.0011)):
        pts=[hug(z,.985+dy-.11*(z+.36)**1*(1 if z>-.36 else .2)-.30*max(0,z+.10)**2*2,s,.0004)[0] for z in np.linspace(-.43,.085,40)];add(g,'gold',tube(pts,r,n=5,straight=True))
    t=text('Nachtigall',.050,.0010,'/usr/share/fonts/truetype/dejavu/DejaVuSerif-BoldItalic.ttf' if 0 else None)
    def f(x,y,s=s):return hug(-.235-s*x,.942+y-.11*(-s*x)*1,s,.0006)
    add(g,'gold',lay(t,f))
def top(z):c=TB.ray_cast(Vector((0,1.5,z)),Vector((0,-1,0)));return np.array(c[0]),np.array(c[1])
p,n=top(-.27);n=n*np.sign(n[1]);add(g,'chrome',lathe([(.040,-.006),(.040,.003),(.037,.006),(.033,.0065),(.031,.010),(.026,.0125),(.008,.013),(0,.013)],p,n,36));add(g,'black',box(p+n*.0145,[.006,.002,.022],0));[add(g,'steel',bolt(p+n*.005+frame(n)@[.0355*math.cos(a),.0355*math.sin(a),0],n,.0025,.002)) for a in np.arange(6)*pi/3]
def seat():
    Z=[[.085,.050,.022,.888,2.3],[.11,.082,.036,.888,2.5],[.18,.112,.044,.880,2.7],[.28,.132,.046,.873,2.8],[.38,.128,.047,.876,2.8],[.46,.114,.050,.888,2.7],[.54,.100,.048,.905,2.6],[.575,.080,.032,.914,2.4],[.585,.03,.012,.916,2.2]]
    o=loftn(Z,120,n=56);P=co(o);r=(np.abs(P[:,0])<.105)&(P[:,2]>.15)&(P[:,2]<.545);w=np.abs(np.sin((P[:,2]-.15)/.0282*pi))**.45;e=np.clip((.105-abs(P[:,0]))/.02,0,1);P[:,1]+=np.where(r&(P[:,1]>.885),(.009*w-.004)*e,0);P[:,1]=np.maximum(P[:,1],.845);return setco(o,P)
def st(P,N,C,X):
    w=np.abs(np.sin((P[:,2]-.15)/.0282*pi));k=(P[:,1]>.89)&(abs(P[:,0])<.1)&(P[:,2]>.15)&(P[:,2]<.545);C[k]*=(.55+.5*np.minimum(1,w*2))[k][:,None];C*=(1+.10*np.sin(P[:,0]*37+P[:,2]*23))[:,None]
add(g,'seat',seat(),tint=st,tris=5000)
for s in(-1,1):add(g,'tan',tube([[s*.05,.872,.088],[s*.110,.857,.17],[s*.131,.851,.28],[s*.127,.853,.38],[s*.112,.863,.47],[s*.098,.880,.55]],.0032,n=6,k=30))
tl=loftn([[.50,.075,.012,.868,2.2],[.54,.104,.030,.885,2.4],[.62,.106,.044,.906,2.5],[.70,.092,.040,.924,2.4],[.77,.066,.028,.938,2.3],[.812,.045,.017,.944,2.2],[.82,.02,.008,.945,2]],30,n=40);add(g,'paint',tl)
add(g,'black',loft([[.805,.046,.017,.942,2.4],[.824,.044,.015,.942,2.4]],n=24));add(g,'red',loft([[.822,.038,.010,.942,2.6],[.829,.034,.008,.942,2.6]],n=24))
# rear mudguard, number plate holder, indicators
def guard(g,c,r,w,a0,a1,m,th=.004,k=40):
    Q=[]
    for i in range(k):
        a=a0+(a1-a0)*i/(k-1);e=min(1,min(i,k-1-i)/3+.55);d=np.array([0,math.cos(a),math.sin(a)])
        sec=[(-1,-.016),(-.97,-.004),(-.80,.007),(-.5,.0125),(0,.0145),(.5,.0125),(.80,.007),(.97,-.004),(1,-.016)];Q.append([c+d*(r+h)+[x*w*e,0,0] for x,h in sec]+[c+d*(r+h-th)+[x*(w-.003)*e,0,0] for x,h in sec[::-1]])
    add(g,m,grid(Q,cv=True,caps=True),sharp=50)
guard(g,REAR,.345,.078,-.35,1.02,'black')
add(g,'black',tube([[0,.80,.70],[0,.755,.84],[0,.70,.905]],[.014,.012,.010],n=8,k=8));add(g,'black',box([0,.70,.918],[.245,.075,.006],.003))
for s in(-1,1):
    add(g,'black',tube([[s*.03,.775,.80],[s*.09,.775,.805]],.006,n=7,straight=True));add(g,'amber',ball([s*.108,.775,.812],[.024,.014,.016],14));add(g,'black',ball([s*.106,.775,.806],[.025,.0155,.015],14))
# ---------------------------------------------------------------- fork, lamp, bars: turn round the neck
g='steer';OFF=.0
def ts(o):return move(o,-NECK)
def A(m,*o,**k):
    for x in o:ts(x)
    add(g,m,*o,**k)
for s in(-1,1):
    f=lambda y:on(y,s*.098)
    A('chrome',bar(f(.60),f(1.075),.0205,n=18));A('alu',bar(f(.345),f(.60),.0285,n=20));A('alu',lathe([(.0285,-.02),(.031,-.014),(.031,.012),(.0275,.02),(.02,.022)],f(.60),AX,20));A('rubber',lathe([(.022,-.012)]+[(.024+.006*(i%2),i*.009) for i in range(12)]+[(.022,.11)],f(.625),AX,20))
    A('alu',box(FRONT+[s*.098,.012,.012],[.05,.085,.055],.012,3,R('X',-.46)));A('steel',bolt(FRONT+[s*.122,0,0],[s,0,0],.015,.010));A('black',lathe([(0,.0),(.0205,0),(.0205,.006),(.012,.010),(0,.010)],f(1.075),AX,18))
    # caliper
    c=FRONT+np.array([s*.082,.095,.098]);A('gold',box(c,[.050,.088,.050],.012,3,R('X',.55)));A('black',tube([c+[s*.02,.03,.0],c+[s*.02,.14,.02],[s*.10,.72,-.60],[s*.06,.98,-.50]],.0038,n=6,k=18));A('steel',*[bolt(c+[s*.026,h,-h*.3],[s,0,0],.0055,.005) for h in(-.022,.022)])
    # bar ends, grips, levers
    A('black',tube([on(1.095,0)+[s*.02,.005,.0],on(1.095,0)+[s*.085,.012,-.002],[s*.16,1.128,-.435],[s*.26,1.118,-.395],[s*.40,1.078,-.318]],.0112,n=12,k=26))
    d=np.array([s*.14,-.040,.077]);d/=np.linalg.norm(d);q=np.array([s*.262,1.117,-.394]);A('rubber',lathe([(.0115,0),(.0225,0),(.0225,.006),(.0165,.009)]+[(.0168+.0012*(i%2),.012+i*.0052) for i in range(22)]+[(.0195,.128),(.0195,.133),(.0115,.133)],q,d,16),sharp=60);A('alu',lathe([(0,.0),(.0165,0),(.0175,.006),(.0175,.016),(.012,.022),(0,.022)],q+d*.134,d,18))
    A('black',box(q-d*.030,[.034,.034,.030],.007,2,frame(d)));A('orange' if s>0 else 'black',box(q-d*.030+[0,.012,.016],[.010,.008,.010],.002,1))
    A('alu',tube([q-d*.032+[0,.002,-.026],q-d*.005+[0,-.002,-.056],q+d*.06+[0,-.006,-.064],q+d*.128+[0,-.012,-.060]],[.0075,.007,.006,.007],n=9,k=16));A('black',box(q-d*.036+[0,.0,-.016],[.028,.026,.034],.006,2,frame(d)))
    if s>0:A('black',lathe([(0,-.020),(.019,-.020),(.019,.016),(.021,.017),(.021,.024),(0,.024)],q-d*.050+[0,.034,-.020],[0,1,0],20))
    A('black',tube([q-d*.03+[0,0,-.03],q-d*.09+[0,-.01,-.075],[s*.07,1.02,-.56],[s*.03,.90,-.47]],.0042,n=6,k=18))
    # indicators
    A('black',tube([f(.90),f(.90)+[s*.055,0,-.01]],.006,n=7,straight=True));A('amber',ball(f(.90)+np.array([s*.075,0,-.018]),[.024,.015,.016],14));A('black',ball(f(.90)+np.array([s*.073,0,-.011]),[.025,.0165,.015],14))
for y,h in((1.045,.030),(.845,.040)):A('alu' if y>1 else 'black',move(loftn([[-.140,.012,h/2*.8,0,2.6],[-.120,.036,h/2,0,3],[-.06,.034,h/2,0,3],[0,.044,h/2,0,3],[.06,.034,h/2,0,3],[.120,.036,h/2,0,3],[.140,.012,h/2*.8,0,2.6]],26,n=24),on(y),np.c_[np.cross([1,0,0],AX)*-1,AX,[1,0,0]] if 0 else np.c_[np.cross(AX,[1,0,0]),AX,[-1,0,0]]))
A('steel',lathe([(0,0),(.020,0),(.020,.012),(.010,.016),(0,.016)],on(1.058),AX,6))
for s in(-1,1):A('alu',box(on(1.085,s*.045),[.030,.050,.034],.007,2,R('X',-.46)))
# headlamp
L=np.array([0,.935,-.635]);A('black',lathe([(0,.120),(.030,.117),(.062,.100),(.086,.070),(.098,.030),(.1015,0),(.1015,-.012)],L,[0,0,1],48));A('chrome',lathe([(.098,0),(.1055,-.002),(.1075,-.010),(.1055,-.020),(.099,-.024),(.0945,-.020)],L,[0,0,1],48))
A('reflector',lathe([(.0945,-.018),(.080,.002),(.055,.020),(.028,.030),(0,.032)],L,[0,0,1],48));A('lamp',lathe([(.090,-.016),(.092,-.021),(.0865,-.022),(.0845,-.017)],L,[0,0,1],48))
for y in(-.030,.030):A('lamp',ball(L+[0,y,-.006],[.026,.021,.012],18));A('chrome',lathe([(.029,0),(.033,-.004),(.033,-.012),(.029,-.016)],L+[0,y,.002],[0,0,1],24))
A('chrome',box(L+[0,0,.0],[.165,.006,.016],.002,1))
for s in(-1,1):A('black',tube([L+[s*.100,0,.03],on(.935,s*.112)],.010,n=8,straight=True))
# front mudguard on its stays
n0=len(G[g]);guard(g,FRONT,.343,.066,-.60,.98,'paint')
for q in G[g][n0:]:ts(q[0])
for s in(-1,1):A('black',tube([FRONT+[s*.064,.32,.09],FRONT+[s*.082,.24,.10],on(.60,s*.082)],.0055,n=6,k=8))
# clocks: housing with a rim, the screen comes from the game
A('black',lathe([(0,-.040),(.045,-.036),(.060,-.018),(.064,0),(.064,.006)],on(1.120,0)+[0,.012,-.075],[0,.73,.68],6) if 0 else box([0,1.135-.012*.73,-.55-.012*.68],[.232,.142,.030],.012,3,R('X',-.75)))
exec(open('rider.py').read())
# ---------------------------------------------------------------- shade and out
W=dict(front=FRONT,rear=REAR,steer=NECK,gloves=NECK,arms=NECK)
if __name__=='__main__':
    thin(float(next((a[5:] for a in sys.argv if a[:5]=='keep='),.62)));out=collect();quick='quick' in sys.argv
    full=out
    vis={k:v for k,v in full.items() if k!='arms'}
    import collections;cnt=collections.Counter();[cnt.update({(g,m,len(o.data.vertices)):sum(len(p.vertices)-2 for p in o.data.polygons)}) for g,L in G.items() for o,m,_,_ in L];print(cnt.most_common(30))
    shade(vis,W,8 if quick else 40,skip=())
    if 'arms' in full:shade({'arms':full['arms'],'gloves_':full['gloves'][:5]},{'arms':NECK,'gloves_':NECK},8 if quick else 40,ground=False)
    save(sys.argv[1]+'/moto%s.bin'%('-s' if 'small' in sys.argv else ''),full)
    if 'look' in sys.argv:look({k:v for k,v in vis.items() if k!='stand'},'/tmp/t/bike%d.jpg',[((-2.9,1.35,-2.5),(0,.85,-.05),60),((2.6,1.5,2.4),(0,.85,0),60)],where=W,size=(1000,900),smp=20)
