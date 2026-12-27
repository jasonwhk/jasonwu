import numpy as np,sys
from car import KIND
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def paint(name):
    q=KIND[name];d=dict(np.load('out/%s.npz'%name))
    from scipy.ndimage import distance_transform_edt as dt
    miss=(abs(d['nob']).sum(2)<.02)|(abs(d['pos']).sum(2)<.01);print(name,'missed',miss.mean().round(3));j=dt(miss,return_distances=False,return_indices=True)
    for k in('pos','nob','ao'):d[k]=d[k][j[0],j[1]]
    p=d['pos'];x,y,z=abs(p[...,0]),p[...,1],p[...,2];n=d['nob']*2-1;nx,ny,nz=abs(n[...,0]),n[...,1],n[...,2];ao=d['ao'][...,0]
    e=np.sqrt((np.gradient(p,axis=0)**2).sum(2)).clip(1e-4,.02)*.8  # size of a texel
    A=lambda f:np.clip(.5-f/(2*e),0,1)          # filled where f<0
    line=lambda f,w=.004:np.clip((w+e-abs(f))/(2*e),0,1)*np.minimum(1,w/e*1.0+.35)
    box=lambda u,v,a,b,r:np.hypot(np.maximum(abs(u)-a+r,0),np.maximum(abs(v)-b+r,0))+np.minimum(np.maximum(abs(u)-a+r,abs(v)-b+r),0)-r
    zt=np.interp(y,d['ys'],d['zt']);zb=np.interp(y,d['ys'],d['zb']);L,W=q['L'],q['W'];van=q.get('van');H=d['zt'].max()
    C=np.ones(x.shape+(3,));M=np.ones(x.shape);R=np.full(x.shape,.30);E=np.zeros(x.shape);h=np.zeros(x.shape)
    def lay(a,c,r,m=0.,em=0.):
        a=a[...,None] if a.ndim==2 else a;nonlocal_[0]=nonlocal_[0]*(1-a)+np.asarray(c,float)*a;b=a[...,0]
        for k,v in((1,m),(2,r),(3,em)):nonlocal_[k]=nonlocal_[k]*(1-b)+v*b
    nonlocal_=[C,M,R,E]
    side=ss(.50,.62,nx);inn=np.zeros(x.shape,bool)|((nz<-.45)&(z<.45))
    for ax in q['ax']:inn|=(np.hypot(y-ax,z-q['r'])<q['r']+.050)&(x<W-.03)
    inn|=(x<W-.45)&(abs(y)<L/2-.45)&(z<.62)
    top=1-ss(.40,.55,nx)
    # ---- gaps between panels
    gap=np.zeros(x.shape);sill=q['z0']+.12
    a1,a2,a3=q['doors'];low=(z>sill)&(z<zt-.05)
    slope=lambda y0,k=.0:(y-y0-k*np.maximum(z-zb,0))
    def g(f,mask,w=.0045):gap[:]=np.maximum(gap,line(f,w)*mask)
    axr=q['ax'][1];arch=np.hypot(y-axr,z-q['r'])-(q['r']+.10)
    if van:
        g(y-a1,side*low*(z<zb+.3));g(y-a2,side*low);g(y-a2-1.12,side*low);g(z-sill,side*(y>a1)*(y<a2+1.12))
        g(x-0,(ny>.6)*(z>.45)*(z<2.12),.006);g(z-.45,(ny>.6)*(x<.78));g(x-.78,(ny>.6)*(z>.45)*(z<2.12));g(z-2.12,(ny>.6)*(x<.78));g(z-1.32,side*(y>a2)*1.*(abs(y-a2-.56)<.56)*0+side*(y>a2+.1)*(y<a2+2.6),.007)
    else:
        g(slope(a1,.0),side*low*(z<zb+.02));g(slope(a2),side*low);rear=np.where(z>zb-.12,y-a3-.10-.5*(z-zb),np.maximum(y-a3-.02,-arch))
        if name!='coupe':g(rear,side*low*(y>a2+.2))
        g(z-sill,side*(y>a1)*(y<(a3 if name!='coupe' else a2)))
        bt=1.20 if name=='sedan' else 0
        # bonnet
        g(x-W*.80+.05*(y-q['cowl']),top*(y<q['cowl']+.02)*(y>-L/2+.16)*(z>.6));g(y+L/2-.17-.10*(x/W)**2,top*(x<W*.8)*(z>.6))
        if name=='coupe':g(z-.60,(ny>.5)*(x<W*.60));g(x-W*.60,(ny>.5)*(z>.60)*(z<.80))
        elif name=='sedan':g(x-W*.72,top*(y>q['rb']+.02));g(z-.62,(ny>.5)*(x<W*.72));g(x-W*.72,(ny>.5)*(z>.62)*(z<1.1))
        else:g(z-(.58 if name=='hatch' else .66),(ny>.5)*(x<W*.74));g(x-W*.74-.0*(z),(ny>.35)*(z>.58)*(z<zb+.04)*(nx<.7))
        # bumpers
        if name!='coupe':g(z-.66-.0*x,side*(y>q['ax'][1]+q['r']+.06)*(y<L/2-.02),.004);g(z-.60,side*(y<q['ax'][0]-q['r']-.06),.004)
    lay(gap*.92,(.012,.012,.013),.8);h-=gap*.004
    # ---- crease along the doors and the wheel arch lip
    zc=zb-.145;h+=.006*np.exp(-((z-zc)/.02)**2)*side*(z<zc+.05)*(~inn);zc2=.44+.03*y;h-=.007*np.exp(-((z-zc2)/.03)**2)*side*(y>q['ax'][0]+.5)*(y<axr-.5)
    # ---- windows
    glass=(.012,.014,.017);trim=(.018,.018,.02)
    def pane(f,inside,rubber=.012):
        a=A(f-rubber)*inside;lay(a,trim,.45);h[:]=h-a*.002;b=A(f)*inside;
        # what one sees through it: a dim cabin with the backs of the seats
        dim=.030+.05*ss(.35,-.05,(z-zb)/np.maximum(zt-zb,.1))*0
        k=np.zeros(x.shape)
        for c in((q['doors'][0]+.95,.115),(q['doors'][0]+1.85,.12)):
            if van and c[0]>-.4:continue
            k=np.maximum(k,A(box(y-c[0]-.25*(z-zb),z-zb-.06,.055,.17,.05)))
            k=np.maximum(k,A(box(y-c[0]-.02-.2*(z-zb),z-zb+.02,.085,.13,.05)))
        k=k*side*.6;up=ss(0,.35,z-zb);cc=np.stack([.020+.022*up+.030*k,.022+.024*up+.029*k,.026+.028*up+.028*k],2)
        lay(b,cc,.045);h[:]=h-b*.003
    rf=zt-(.095 if not van else .55);z0w=zb+.030
    # side glass: under the roof edge, cut by the pillars
    sid=ss(.45,.60,nx)*(ny<.75)
    if van:
        f=np.maximum.reduce([z0w+.02-z,z-np.minimum(zt-.13,1.86),y-a2+.05,a1+.02-y]);pane(f,sid)
        rwin=np.maximum.reduce([1.28-z,z-1.86,x-.66,.07-x]);pane(rwin,(ny>.6)*1.)
    else:
        yf=q['cowl']+.16;yr={'hatch':1.62,'sedan':1.30,'suv':1.86,'coupe':1.42}[name]
        base=np.maximum.reduce([z0w-z,z-rf,yf-y]);f1=np.maximum(base,y-q['B']+.035);f2=np.maximum.reduce([base,q['B']+.035-y,y-a3-.02-.42*(z-zb)]);f3=np.maximum.reduce([base,a3+.055+.42*(z-zb)-y,y-yr+{'hatch':.95,'sedan':1.25,'suv':.75,'coupe':2.1}[name]*(z-zb)])
        b=np.maximum(base,y-yr+.6*(z-zb));lay(A(b-.02)*sid*(y>q['B']-.05)*(y<q['B']+.05),(.01,.01,.011),.12)
        if name=='coupe':f1=np.maximum(base,y-a2+.03);f3=np.maximum.reduce([base,a2+.03-y,y-yr+2.1*(z-zb)])
        for f in((f1,f3) if name=='coupe' else (f1,f2,f3)):pane(f,sid)
        bl=line(z-z0w+.012,.007)*sid*(y>yf-.05)*(y<yr);lay(bl,(.55,.56,.58) if name!='hatch' else trim,.2)
    ce=q['cowl'];wt=np.maximum(.3,W*.965-q['tum']*np.maximum(0,zt-zb))
    scr=np.maximum.reduce([x-wt+.085,ce+.13-y if not van else ce+.16-y,y-q['rf']-.02]);u=np.where(scr<0,1.,0);pane(scr,(1-ss(.5,.68,nx))*(z>zb+.02))
    fr=np.maximum(scr,-(scr+.045));lay(A(fr)*(1-ss(.5,.68,nx))*(z>zb+.02),(.006,.006,.007),.06)
    # wipers and the dark well in front of the screen
    well=box(x,y-ce-.075,wt.clip(.3,W*.80)-.03,.05,.02);lay(A(well)*top,(.02,.02,.021),.8);h-=A(well)*top*.006
    wi=np.minimum(abs(y-ce-.16-.10*(x-.1)),9)*1.;lay(line(wi,.008)*(x>.05)*(x<.62)*top,(.01,.01,.01),.6);h+=line(wi,.008)*(x>.05)*(x<.62)*top*.008
    if not van:
        rw=np.maximum.reduce([x-wt+.10,q['rr']+.05-y,y-q['rb']+(.09 if name in('sedan','coupe') else .02)]) if name in('sedan','coupe') else np.maximum.reduce([x-wt+.09,zb+.075-z,z-zt+.02-9*(0),q['rr']+.10-y]);
        if name not in('sedan','coupe'):
            zr=float(np.interp(q['rr']+.12,d['ys'],d['zt']));rw=np.maximum.reduce([x-(wt-.02).clip(0,W)+.07,zb+.10-z,z-zr+.03])
        inside=(ny>.12)*(1-ss(.5,.68,nx))*(z>zb+.01);pane(rw,inside)
        hl=np.abs(((z*28)%1)-.5)<.03;lay(A(rw)*inside*hl*.35,(.12,.07,.05),.2)
        if name not in('sedan','coupe'):lay(line(z-zb-.13-.18*np.maximum(.3-x,-.1),.008)*inside*(x<.34)*A(rw),(.008,)*3,.5)
    # ---- lights
    front=(ny<-.2);back=(ny>.2);yf0=y+L/2;yb0=L/2-y;T=lambda yy:float(np.interp(yy,d['ys'],d['zt']))
    if van:hz,hh,hx0=.88,.115,.56
    else:hz,hh,hx0={'hatch':(.715,.062,.50),'sedan':(.690,.052,.50),'suv':(.855,.055,.52),'coupe':(.615,.036,.46)}[name]
    # a wedge that runs back into the wing
    wr=yf0+0;cz=hz+.10*np.clip(yf0-.1,0,.5)+(.0 if van else .015)*(x>0);hl=np.maximum.reduce([abs(z-cz)-hh*np.clip((x-hx0+.16)/.26,.25,1),hx0-x,yf0-(.50 if not van else .42)-.6*(z-cz)])
    zone=(y<-L/2+.75)
    lay(A(hl-.008)*zone,(.012,)*3,.3);k=A(hl)*zone;lay(k,(.10,.105,.115),.05);h-=k*.003
    for c in(hx0+.13,hx0+.26):
        r_=np.hypot(x-c,z-cz);pr=hh*.62;lay(A(r_-pr)*k,(.42,.43,.45),.12);lay(A(r_-pr*.72)*k,(.035,.04,.05),.03);lay(A(r_-pr*.5)*k,(.75,.78,.85),.05,0,.5)
    drl=line(z-cz+hh*.72*np.clip((x-hx0+.16)/.26,.25,1),.007);lay(drl*k,(1,1,1),.1,0,.5)
    # grille
    gz,gh,gw=(hz-.03,.075,.44) if not van else (.90,.10,.48)
    if name=='suv':gz,gh,gw=.80,.115,.47
    if name=='coupe':gz,gh,gw=.335,.085,.52
    gr=box(x,z-gz,gw,gh,.03);k=A(gr)*front*zone;lay(k,(.012,.012,.013),.5);sl=.5+.5*np.cos((z-gz)*2*np.pi/.030);lay(k*ss(.55,.9,sl)*.9,(.07,.072,.076),.25);h+=k*sl*.004-k*.006;lay(line(gr,.006)*front*zone,(.6,.61,.63),.12)
    em=np.hypot(x,z-gz-(.245 if name=='coupe' else 0))-(.052 if name!='coupe' else .036);lay(A(em)*front*zone,(.62,.63,.65),.1);h+=A(em)*front*.004;lay(A(abs(np.hypot(x,z-gz)-.036)-.006)*front*zone*(name!='coupe')+A(np.maximum(abs(x),abs(z-gz)-.030)-.005)*front*zone*0,(.03,)*3,.3)
    # lower intake, fog lamps, lip
    lz=.335 if not van else .42
    if name=='suv':lz=.44
    if name=='coupe':lz=.205
    k=A(box(x,z-lz,.60,.055,.03))*front*zone;lay(k,(.010,)*3,.7);sl=.5+.5*np.cos((x)*2*np.pi/.045)*np.cos((z-lz)*2*np.pi/.03);lay(k*ss(.6,.95,sl)*.7,(.035,)*3,.5);h-=k*.006
    k=A(box(x-.74,z-lz-.02-(.10 if name=='coupe' else 0),.065,.045+(.03 if name=='coupe' else 0),.02))*front*zone;lay(k,(.014,)*3,.5);lay(A(np.hypot(x-.735,z-lz-.02)-.03)*front*zone,(.35,.36,.38),.08)
    # rear lamps
    if van:tl=box(x-.905,z-1.02,.07,.24,.02);tz=1.02
    else:
        tz={'hatch':.86,'sedan':.835,'suv':.96,'coupe':.795}[name];th={'hatch':.095,'sedan':.062,'suv':.085,'coupe':.042}[name];tl=np.maximum.reduce([abs(z-tz-.04*np.clip(x-.6,0,.3))-th*np.clip((x-.42)/.2,.35,1),.46-x,yb0-.36-.4*(z-tz)])
    zone2=(y>L/2-.62);k=A(tl)*zone2*((ny>-.2)+0.);lay(A(tl-.007)*zone2*(ny>-.2),(.012,)*3,.3);lay(k,(.30,.006,.008),.07,0,.35);h-=k*.003
    dz=(z-tz)/(.24 if van else th);lay(k*A(abs(dz)*.07-.022)*(x>.5),(.55,.012,.012),.08,0,1.);lay(k*A((abs(dz-.62))*.07-.012)*(x>.62),(.42,.40,.38),.08);lay(k*A((abs(dz+.62))*.07-.012)*(x>.62),(.60,.22,.03),.08)
    if name in('sedan','suv','coupe'):lay(line(z-tz-.005,.012 if name!='coupe' else .017)*back*zone2*(x<.47),(.35,.008,.01),.08,0,.6)
    # plates
    for fz,zz,s in((front*zone,lz+.115 if not van else .60,name!='coupe'),(back*zone2,{'hatch':.70,'sedan':.72,'suv':.80,'van':.62,'coupe':.545}[name] if not van else .36+.0,1)):
        if van and s and fz is not front*zone:pass
        s=s*(name!='coupe');k=A(box(x,z-zz,.262,.058,.008))*fz*s;lay(A(box(x,z-zz,.275,.071,.01))*fz*(s if name!='coupe' else (fz is not None and zz==.545)),(.02,)*3,.5);lay(k,(.80,.80,.77),.35);
        for i in range(4):
            cx=.045+i*.052;lay(k*A(np.maximum(abs(x-cx)-.016,abs(z-zz)-.034))*(1-A(np.maximum(abs(x-cx)-.007,abs(z-zz-.0)-.018+.01*(i%2))))*(z<zz+.05),(.03,)*3,.5)
        h+=k*.003
    k=A(np.hypot(x,z-(tz+.045 if name not in('sedan','coupe') else tz+.07))-.043)*back*zone2
    if not van:lay(k,(.62,.63,.65),.1);h+=k*.004
    # black plastic below, exhaust, diffuser
    cl=q['z0']+(.115 if not q.get('clad') else .17);lay(A(z-cl)*(~inn),(.020,.020,.021),.75)
    if q.get('clad') or van:
        for ax in q['ax']:lay(A(np.hypot(y-ax,z-q['r'])-(q['r']+.115))*side,(.020,.020,.021),.75)
    k=A(box(x,z-(q['z0']+.12),.62,.075,.03))*back*zone2;lay(k,(.018,)*3,.75);lay(A(np.hypot((x-.55),(z-q['z0']-.10)*1.4)-.045)*back*zone2,(.5,.5,.52),.18);lay(A(np.hypot((x-.55),(z-q['z0']-.10)*1.4)-.034)*back*zone2,(.004,)*3,.9)
    lay(A(box(x-.72,z-.45 if not van else z-.34,.07,.014,.01))*back*zone2,(.45,.01,.01),.12)
    # handles, filler cap, side repeater
    for yy in((a2-.15,a2-.15) if name=='coupe' else (a1+.98-.17,a3-.13) if not van else (a2-.12,a2+.14)):
        yy=min(yy,a2-.13) if yy<a2 or van and yy<a2 else yy;zz=zb-.095;f=box(y-yy,z-zz,.105,.016,.014);h-=A(box(y-yy,z-zz,.075,.030,.028))*side*.004;h+=A(f)*side*.010;lay(line(f,.004)*side*.6,(.03,)*3,.5)
    if not van:f=box(y-axr-.12,z-zb+.11,.075,.075,.02);lay(line(f,.0035)*side*(nx>.8)*.8,(.02,)*3,.6);h-=line(f,.004)*side*.003
    # mirrors: glass on the back, black foot
    mir=(x>W+.012);lay(mir*(ny>.55)*(z>zb+.0),(.30,.33,.37),.03);lay(mir*A(z-(zb+.055 if not van else zb+.12))*1.,(.02,)*3,.6)
    # rails and spoiler
    if q.get('clad'):lay(((z>zt+.004)&(x>W-.34)&(x<W-.14)&(y>-.45)&(y<1.55))*1.,(.05,.05,.055),.35)
    # wheel wells and the floor
    lay(np.where(inn,1.,0),(.006,)*3,.95)
    C,M,R,E=nonlocal_
    # ---- grooves into the normal map: tangents come from the picture of the positions
    du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0);lu=np.sqrt((du**2).sum(2)).clip(3e-4,.02);lv=np.sqrt((dv**2).sum(2)).clip(3e-4,.02);hu=np.clip(np.gradient(h,axis=1)/lu,-.7,.7);hv=np.clip(np.gradient(h,axis=0)/lv,-.7,.7)
    seam=((lu>=.02)|(lv>=.02));hu[seam]=0;hv[seam]=0
    t=np.zeros(p.shape);t[...,2]=1;nrm=np.stack([t[...,0]-hu,t[...,1]-hv,np.maximum(t[...,2],.2)],2);nrm/=np.linalg.norm(nrm,axis=2)[...,None]
    return C.clip(0,1),M,R,E,nrm*.5+.5,ao
def wheel():
    # a lathe with the spokes painted and dented on: tyre, rim, five double spokes, brake disc
    ring=[(.0,.052),(.045,.058),(.10,.050),(.17,.046),(.205,.060),(.224,.088),(.233,.094),(.262,.107),(.300,.110),(.326,.098),(.340,.072),(.345,.03),(.345,-.05),(.335,-.09),(.30,-.105),(.22,-.10),(.20,-.02)]
    n=22;V=[];U=[];F=[]
    for i,(r,x) in enumerate(ring):
        for k in range(n+1):
            a=2*np.pi*k/n;V.append((x,r*np.cos(a),r*np.sin(a)));rr=min(r,.345) if i<11 else .345-.0
            if i<11:U.append((.5+rr/.345*.485*np.cos(a),.5+rr/.345*.485*np.sin(a)))
            else:U.append((.5+.478*np.cos(a),.5+.478*np.sin(a)))
    V=np.array(V);U=np.array(U)
    for i in range(len(ring)-1):
        for k in range(n):
            a,b=i*(n+1)+k,(i+1)*(n+1)+k;F+=[(a,b,b+1)]+([(a,b+1,a+1)] if i else [])
    F=np.array(F);nn=np.zeros_like(V);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);[np.add.at(nn,F[:,e],f) for e in range(3)]
    for i in range(len(ring)):a,b=i*(n+1),i*(n+1)+n;m=nn[a]+nn[b];nn[a]=nn[b]=m
    nn[:n+1]=nn[:n+1].sum(0);nn/=np.linalg.norm(nn,axis=1)[:,None]
    if (nn[:n+1,0]).mean()<0:F=F[:,::-1];nn=-nn
    S=512;g=(np.arange(S)+.5)/S-.5;u,v=np.meshgrid(g,g);r=np.hypot(u,v)/.485*.345;th=np.arctan2(v,u);e=.0010;A=lambda f:np.clip(.5-f/(2*e),0,1)
    C=np.full((S,S,3),.022);R=np.full((S,S),.85);h=np.zeros((S,S));ao=np.ones((S,S))
    def lay(a,c,ro):
        nonlocal C,R;C=C*(1-a[...,None])+np.asarray(c)*a[...,None];R=R*(1-a)+ro*a
    lay(A(abs(r-.337)-.004)*(np.sin(th*70)>0),(.012,)*3,.9);h+=.0012*np.sin((r-.24)*900)*((r>.25)&(r<.262));h+=.0012*((r>.285)&(r<.305)&(np.sin(th*2)>.55)&(np.sin(th*38)>0))
    rim=A(r-.226);lay(rim,(.40,.41,.43),.28);lay(A(abs(r-.226)-.0025),(.08,)*3,.4)
    p=2*np.pi/5;t=(th+p/2)%p-p/2;d=abs(r*np.sin(t));sp=np.minimum(abs(d-.020-.10*(r-.05).clip(0))-.0135,9);hole=np.maximum.reduce([sp*-1,r-.203,.060-r]);k=A(hole);lay(k,(.012,.012,.013),.8)
    disc=k*A(np.maximum(r-.150,.075-r));lay(disc,(.16,.155,.15),.35);h-=k*.012;lay(k*A(np.maximum(abs((th+.6)%(2*np.pi)-np.pi)-.35,np.maximum(r-.165,.10-r))),(.10,.10,.105),.5)
    lay(A(r-.030),(.10,.10,.105),.35);lay(A(abs(r-.030)-.0015),(.5,)*3,.3)
    q=(th%p)-p/2
    for i in range(5):a=i*p;lay(A(np.hypot(r*np.cos(th)-.047*np.cos(a),r*np.sin(th)-.047*np.sin(a))-.0065),(.06,)*3,.4)
    ao=np.clip(1-.5*np.exp(-((r-.226)/.012)**2)-.35*k-.25*np.exp(-((r-.06)/.01)**2),0,1);dirt=.5+.5*np.sin(th*3+np.sin(th*7));lay((A(r-.22)*.14*dirt),(.12,.09,.07),.8)
    pu=2*.345/.97/S;hu=np.clip(np.gradient(h,axis=1)/pu,-1,1);hv=np.clip(np.gradient(h,axis=0)/pu,-1,1);N=np.stack([-hu,-hv,np.ones_like(h)],2);N/=np.linalg.norm(N,axis=2)[...,None]
    np.savez('out/wheel.npz',P=V,N=nn,uv=U,vi=np.arange(len(V)),tri=F.ravel());np.savez('out/wheel_t.npz',C=C,M=np.zeros((S,S)),R=R,E=np.zeros((S,S)),N=N*.5+.5,ao=ao);print('wheel',len(F))
if __name__=='__main__':
    wheel()
    from PIL import Image
    for k in sys.argv[1:]:
        C,M,R,E,N,ao=paint(k);np.savez('out/%s_t.npz'%k,C=C,M=M,R=R,E=E,N=N,ao=ao);print(k,C.shape)
