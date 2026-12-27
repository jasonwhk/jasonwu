# The rider: every garment is a soft solid worked out from distances to the limbs, then turned into a skin
from skimage.measure import marching_cubes
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def grid3(lo,hi,s):
    ax=[np.arange(l,h+s,s,dtype='f4') for l,h in zip(lo,hi)];return np.stack(np.meshgrid(*ax,indexing='ij'),-1),np.array(lo),s
def cone(P,a,b,ra,rb,sq=None):
    # tapered limb; sq: (axis, factor) flattens it
    a,b=np.array(a,'f4'),np.array(b,'f4');d=b-a;q=P-a;t=np.clip(q@d/(d@d),0,1);e=q-t[...,None]*d
    if sq is not None:v=np.array(sq[0],'f4');v/=np.linalg.norm(v);e=e+np.outer((e@v).ravel()*(1/sq[1]-1),v).reshape(e.shape)
    return np.linalg.norm(e,axis=-1)-(ra+(rb-ra)*t),t
def ell(P,c,r):q=(P-np.array(c,'f4'))/np.array(r,'f4');l=np.linalg.norm(q,axis=-1);return (l-1)*min(r)
def noise3(P,f,seed):
    # cheap smooth noise: a few waves in random directions
    rng=np.random.default_rng(seed);s=0
    for i in range(7):d=rng.normal(size=3);d/=np.linalg.norm(d);s=s+np.sin((P@(d*np.array(f)).astype('f4'))*6.283*(1+.35*rng.random())+rng.random()*6.283)
    return s/7
def skin(F,lo,s,tris,close=0):
    V,T,_,_=marching_cubes(F,0,spacing=(s,)*3);V=V+lo;o=mesh(V,T[:,::-1]);mod(o,'SMOOTH',factor=.5,iterations=2);fix(o);n=len(o.data.polygons);mod(o,'DECIMATE',ratio=min(1,tris/n));return smooth(o)
def wrinkle(P,t,at,axis,w,amp,n,seed):
    # folds across a limb, strongest at the joint
    d=np.array(axis,'f4');d/=np.linalg.norm(d);u=(P-np.array(at,'f4'))@d;v=np.sin(u*n*.8+7*noise3(P,(4,4,4),seed));return 2.1*amp*np.exp(-(u/w)**2)*(np.sign(v)*abs(v)**1.5-.25)*(.65+.8*noise3(P,(6,6,6),seed+50))
J=lambda s:dict(sh=(s*.185,1.385,.055),el=(s*.385,1.165,-.055),wr=(s*.352,1.112,-.272),hip=(s*.085,.925,.255),kn=(s*.212,.805,-.165),an=(s*.190,.415,.100))
def body():
    # ---- jacket
    P,lo,s=grid3((-.48,.86,-.33),(.001,1.52,.46),.0065);F=None;q=J(-1)
    tor=[((0,.965,.275),(.150,.115)),((0,1.09,.225),(.150,.112)),((0,1.24,.135),(.172,.122)),((0,1.36,.065),(.165,.105)),((0,1.425,.03),(.095,.075))]
    f=9
    for(a,ra),(b,rb)in zip(tor,tor[1:]):
        d,_=cone(P,a,b,ra[1],rb[1],((1,0,0),(ra[0]/ra[1]+rb[0]/rb[1])/2));f=smin(f,d,.05) if F is not None else d;F=f
    f=smin(f,ell(P,(-.09,1.31,.150),(.095,.11,.06)),.05)     # shoulder blades
    f=smin(f,cone(P,(-.10,1.40,.05),q['sh'],.068,.072)[0],.05)
    up,t1=cone(P,q['sh'],q['el'],.074,.057);fo,t2=cone(P,q['el'],q['wr'],.057,.039);arm=smin(up,fo,.025)
    arm=arm+wrinkle(P,t1,q['el'],np.subtract(q['el'],q['sh']),.075,.0045,75,3)+wrinkle(P,t2,q['el'],np.subtract(q['wr'],q['el']),.09,.004,70,4)+wrinkle(P,t2,q['wr'],np.subtract(q['wr'],q['el']),.045,.0028,150,5)+wrinkle(P,t1,q['sh'],np.subtract(q['el'],q['sh']),.06,.0035,60,8)
    f=smin(f,arm,.028)
    lean_=np.array([0,.80,-.60]);h=P@lean_.astype('f4')-np.array([0,.965,.275])@lean_
    v=np.sin(h*80+6*noise3(P,(3.5,3,3.5),7));f=f+.0075*v*np.exp(-((h-.105)/.085)**2)+.004*noise3(P,(8,6,8),2)
    # folds that run from the armpit down the back and the flank
    w_=(P[...,0]+.17)*.75+(h-.30)*.66;f=f+.0062*np.sin(w_*88+4*noise3(P,(4,4,4),9))*np.exp(-((P[...,0]+.12)/.07)**2-((h-.25)/.10)**2)
    f=f-.006*(abs(h-.012)<.022)
    # seams: a yoke across the shoulders, quilted ribs over it
    x=abs(P[...,0]);back=P[...,2]-(.275-.62*(P[...,1]-.965))>0;f=f+.0035*np.exp(-((h-.335)/.004)**2)*back+.003*np.exp(-((x-.105)/.0035)**2)*back*(h<.335)*(h>.06)
    # hem and cuff: cut flat
    f=np.maximum(f,-(h+.015));d=np.subtract(q['wr'],q['el']);d=d/np.linalg.norm(d);f=np.maximum(f,(P-np.array(q['wr'],'f4'))@d.astype('f4')-.012);
    # collar
    c=np.array([0,1.468,.012]);n=np.array([0,.90,-.43]);n/=np.linalg.norm(n);u=(P-c.astype('f4'))@n.astype('f4');r=np.linalg.norm((P-c.astype('f4')-u[...,None]*n.astype('f4'))*np.array([1,1,1.0],'f4'),axis=-1);col=np.maximum(abs(r-.070-.10*u)-.0055,abs(u-.004)-.034);f=smin(f,col,.012)
    sym(F=f,lo=lo,s=s,m='leather',tris=9000,tint=jt)
    # ---- jeans
    P,lo,s=grid3((-.36,.36,-.29),(.001,1.03,.46),.0065)
    f=cone(P,(0,.995,.27),(0,.94,.285),.108,.112,((1,0,0),1.40))[0];f=smin(f,ell(P,(-.075,.935,.330),(.088,.085,.095)),.04)
    th,t1=cone(P,(-.078,.93,.25),q['kn'],.092,.066);sh,t2=cone(P,q['kn'],q['an'],.064,.050);sh=smin(sh,ell(P,np.array([-.205,.66,-.045]),(.055,.13,.062)),.03)
    leg=smin(th,sh,.022)+wrinkle(P,t1,q['kn'],np.subtract(q['kn'],q['hip']),.085,.0045,68,11)+wrinkle(P,t2,q['kn'],np.subtract(q['an'],q['kn']),.10,.0045,60,12)+wrinkle(P,t2,q['an'],np.subtract(q['an'],q['kn']),.085,.0060,85,13)+wrinkle(P,t1,(-.09,.925,.20),(.2,-.3,-1),.07,.005,62,14)
    f=smin(f,leg,.03)+.0028*noise3(P,(8,8,8),5);f=np.maximum(f,.40-P[...,1]);sym(f,lo,s,'denim',6500,dt)
    # ---- boots, soles
    P,lo,s=grid3((-.27,.315,-.17),(-.11,.53,.21),.0045);a=np.array(q['an'])
    f=smin(cone(P,(-.190,.52,.085),(-.190,.41,.095),.052,.047)[0],cone(P,(-.190,.385,.105),(-.192,.372,.0),.043,.040,((1,0,0),1.0))[0],.03);f=smin(f,cone(P,(-.192,.368,.0),(-.194,.362,-.085),.040,.034,((1,0,0),1.22))[0],.03);f=f+wrinkle(P,0,(-.19,.39,-.02),(0,0,1),.03,.0022,170,3)-.0025*np.exp(-((P[...,1]-.475)/.006)**2)*(1)
    f=np.maximum(f,.347-P[...,1]);f=np.maximum(f,P[...,1]-.50);sym(f,lo,s,'boot',2400,None,seam=False)
    so=np.maximum(np.minimum(cone(P,(-.190,.344,.105),(-.194,.344,-.080),.047,.049,((1,0,0),.95))[0],9),abs(P[...,1]-.342)-.0085);so=np.minimum(so,np.maximum(cone(P,(-.190,.334,.115),(-.190,.334,.075),.045,.045)[0],abs(P[...,1]-.333)-.013));sym(so,lo,s,'sole',900,None,seam=False)
def sym(F,lo,s,m,tris,tint,seam=True):
    # half is worked out, the other half is its mirror image
    if seam:F=np.concatenate([F,F[-2::-1]],0) if abs(lo[0]+(F.shape[0]-1)*s)<s else F
    if seam:
        w=(F.shape[0]-1)*s;o=skin(F,np.array([-w/2,lo[1],lo[2]]),s,tris);P=co(o);add('rider',m,o,tint=tint,sharp=80)
    else:add('rider',m,skin(F,lo,s,tris),tint=tint,both=True,sharp=80)
def jt(P,N,C,X):
    # worn edges, the zip and the seams a little lighter or darker
    n=noise3(P,(7,7,7),21);C*=(1+.35*n)[:,None];X[:,0]=np.clip(X[:,0]+.10*n,.2,.8);front=(P[:,2]-(.275-.62*(P[:,1]-.965))<-.05)&(abs(P[:,0])<.006)&(P[:,1]<1.44);C[front]=(.45,.44,.42);X[front,1]=1;X[front,0]=.3
def dt(P,N,C,X):
    n=noise3(P,(6,6,6),31);k=np.exp(-((P[:,1]-.83)/.07)**2)*(P[:,2]<-.02)*.9+np.exp(-((P[:,1]-.86)/.05)**2)*(P[:,2]<.15)*(P[:,2]>-.12)*.5;C*=(1+.30*n+.9*k)[:,None];s=abs(abs(P[:,0])-.0)<.004;C[s&(P[:,2]>.3)]*=.55
body()
g='rider'
# belt line of the jacket: zip pulls, a stripe on the arms in the colour of the bike
# ---- helmet with a chin bar, visor, vents and a strip of rubber
def helmet():
    P,lo,s=grid3((-.17,1.40,-.24),(.17,1.78,.16),.0058);c=np.array([0,1.612,-.040],'f4');q=P-c;f=ell(P,c,(.126,.138,.152));f=smin(f,ell(P,c+[0,-.055,.020],(.116,.095,.122)),.05);f=smin(f,ell(P,c+[0,-.078,-.075],(.088,.060,.092)),.045)
    f=smin(f,ell(P,c+[0,.030,.090],(.085,.075,.080)),.05);f=np.maximum(f,-(q[...,1]+.128-.12*q[...,2]*.5))
    # opening for the eyes
    y=q[...,1]+.006;op=np.maximum(np.maximum(abs(y-.004)-.044+.35*np.maximum(0,q[...,2]+.02),q[...,2]-.030),-(-q[...,2]+0)-.0);edge=np.hypot(np.maximum(abs(y-.004)-.034,0),np.maximum(q[...,2]+.005,0))-.012;hole=np.maximum(edge,-(f+.012));g_=np.maximum(f,-hole)
    # vents in the chin, a groove above the visor
    ch=np.maximum(np.maximum(abs(q[...,1]+.082)-.009,abs(q[...,0])-.034),q[...,2]+.10);g_=np.maximum(g_,-np.maximum(ch,-(f+.010)));up=np.maximum(np.maximum(abs(q[...,1]-.098-.0*q[...,2])-.006,abs(abs(q[...,0])-.040)-.016),q[...,2]+.02);g_=np.maximum(g_,-np.maximum(up,-(f+.007)))
    o=skin(g_,lo,s,5200)
    def tint(P,N,C,X):
        q=P-c;d=(abs(q[:,0])>.0)&(np.abs(q[:,1]+.006-.004)<.047)&(q[:,2]<.012)&(np.linalg.norm(q/np.array([.126,.138,.152]),axis=1)<.985);C[d]=.012;X[d]=(.6,0,0,0);v=(abs(q[:,1]+.082)<.011)&(abs(q[:,0])<.037)&(q[:,2]<-.10)&(np.linalg.norm(q,axis=1)<9)&(N[:,2]>-.8);C[v]=.012;X[v]=(.7,0,0,0)
        lo_=q[:,1]<-.121+.06*q[:,2];C[lo_]=.012;X[lo_]=(.75,0,0,0)
    add('rider','paint',o,tint=tint,sharp=48)
    B=BVHTree.FromPolygons(co(o).tolist(),[list(p.vertices) for p in o.data.polygons]);cc_=c+[0,0,.02]
    def strip(xs,m,h):
        Q=[]
        for a in np.linspace(.62,3.35,46):
            r=[]
            for x in xs:t=B.ray_cast(Vector((x,cc_[1]+.5*math.sin(a),cc_[2]-.5*math.cos(a))),Vector((0,-math.sin(a),math.cos(a))));r.append(np.array(t[0])+np.array([0,math.sin(a),-math.cos(a)])*h)
            Q.append(r)
        Q=np.array(Q);Q[1:-1]=(Q[:-2]+Q[1:-1]*2+Q[2:])/4;o=grid(Q);
        if sum(p.normal.y for p in o.data.polygons)<0:o.data.flip_normals()
        add('rider',m,o)
    strip(np.linspace(-.022,.022,5),'white',.0016);strip([.026,.031],'gold',.0016);strip([-.031,-.026],'gold',.0016)
    # visor: a strip of the same egg, a touch inside
    Q=[]
    for y in np.linspace(-.049,.046,8):
        r=math.sqrt(max(0,1-(y/.140)**2));Q.append([c+[.1275*r*math.sin(a),y,-.1535*r*math.cos(a)] for a in np.linspace(-1.50,1.50,34)])
    o=grid(Q);P=co(o);
    if o.data.polygons[len(o.data.polygons)//2].normal.z>0:o.data.flip_normals()
    add('rider','visor',o)
    for s in(-1,1):add('rider','black',lathe([(0,.010),(.017,.009),(.021,.004),(.021,-.004)],c+[s*.1235,.0,.020],[s,.0,.0],20))
helmet()
add(g,'matt',bar([0,1.42,.03],[0,1.53,-.02],.058,n=18))
# ---- gloves on the grips: fingers round the bar, thumb below, a cuff over the sleeve
def glove():
    P,lo,s=grid3((.235,1.02,-.44),(.43,1.20,-.22),.0036);a=np.array([.262,1.117,-.394]);d=np.array([.14,-.040,.077]);d/=np.linalg.norm(d);n=np.array([0,.89,.45]);n-=d*(n@d);n/=np.linalg.norm(n);w=np.cross(d,n);w*=-1 if w[2]>0 else 1  # w points forward
    at=lambda u,ang,r:a+d*u+(n*math.cos(ang)+w*math.sin(ang))*r;f=None
    for i,u in enumerate((.036,.058,.080,.101)):
        r=.0125-.0008*(i==3);R_=.029;p=[at(u,-.35,.034),at(u,.75,R_+.003),at(u,1.9,R_),at(u,2.9,R_-.002)];g1=None
        for x,y in zip(p,p[1:]):c=cone(P,x,y,r,r*.94)[0];g1=c if g1 is None else smin(g1,c,.004)
        f=g1 if f is None else smin(f,g1,.0035)
    pal=cone(P,at(.050,-.45,.040),at(.092,-.45,.040),.021,.020,(n,.80))[0];wr=np.array([.352,1.112,-.272]);pal=smin(pal,cone(P,at(.070,-.7,.044),wr+[0,.004,.0],.026,.029,(n,.78))[0],.02);f=smin(f,pal,.010)
    f=smin(f,smin(cone(P,at(.050,-.9,.040),at(.022,-1.9,.034),.0155,.0135)[0],cone(P,at(.022,-1.9,.034),at(.018,-3.0,.030),.0135,.012)[0],.004),.008)
    cu=cone(P,wr+[-.002,.002,-.028],wr+[.002,.004,.022],.0375,.0440)[0];f=smin(f,cu,.008);f=np.minimum(f,9)
    # hard knuckles
    k=ell(P,at(.068,.12,.044),(.038,.013,.017));f=smin(f,k,.004);b=(P-wr.astype('f4')-0)@np.array([.1,.0,.99],'f4');f=np.maximum(f,b-.030)
    o=skin(f,lo,s,2600)
    def tint(P,N,C,X):C*=(1+.3*noise3(P,(12,12,12),4))[:,None];k=(np.linalg.norm((P-at(.068,.16,.046))/[.036,.016,.018],axis=1)<1.05);C[k]=.02;X[k,0]=.3
    ts(o);add('gloves','boot',o,both=True,tint=lambda P,N,C,X:tint(P*[1,1,1]*np.where(P[:,:1]<0,-1,1)**np.array([1,0,0])+NECK,N,C,X),sharp=80)
glove()
# ---- the forearms that the rider sees
def arms():
    P,lo,s=grid3((.27,.86,-.34),(.56,1.20,.16),.006);w=(.352,1.112,-.272);e=(.425,.985,.02);f,t=cone(P,w,e,.041,.060);f=smin(f,cone(P,e,(.40,1.03,.14),.060,.07)[0],.03);f=f+wrinkle(P,0,w,np.subtract(e,w),.05,.003,150,5)+wrinkle(P,0,(.39,1.05,-.12),np.subtract(e,w),.10,.0035,75,6)+.002*noise3(P,(10,10,10),3);d=np.subtract(w,e);d=d/np.linalg.norm(d);f=np.maximum(f,(P-np.array(w,'f4'))@d.astype('f4')-.012);f=np.maximum(f,P[...,2]-.12)
    o=skin(f,lo,s,2200);ts(o);add('arms','leather',o,both=True,sharp=80,tint=lambda P,N,C,X:C.__imul__((1+.3*noise3(P,(8,8,8),4))[:,None]))
arms()
