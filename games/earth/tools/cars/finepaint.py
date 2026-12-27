# colours, dents and lamps of the supercar and the open classic. python finepaint.py super open
import numpy as np,sys
from car import KIND,hollow
from scipy.ndimage import distance_transform_edt as dt
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def mend(d):
    # triangles that the bake looked through get place and direction from the light model itself
    p=d['pos'];S=p.shape[0];T=d['vi'][d['tri']].reshape(-1,3);U=d['uv'][d['tri']].reshape(-1,3,2)*S-.5;V=d['P'][T];N=d['N'][T];n=0
    W_=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);bad=np.zeros(len(T),bool)
    for w in W_:u=np.einsum('k,ikj->ij',w,U).round().astype(int).clip(0,S-1);bad|=np.linalg.norm(p[u[:,1],u[:,0]]-np.einsum('k,ikj->ij',w,V),axis=1)>.035
    for i in np.where(bad)[0]:
        a,b,c=U[i];lo=np.floor(U[i].min(0)-2).astype(int).clip(0,S-1);hi=np.ceil(U[i].max(0)+2).astype(int).clip(0,S-1);X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(D)<1e-9:continue
        l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/D;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/D;w=np.stack([l0,l1,1-l0-l1],-1);m=(w>-.12).all(-1);q=w@V[i];m&=np.linalg.norm(p[Y,X]-q,axis=-1)>.02;v=w@N[i];v/=np.linalg.norm(v,axis=-1)[...,None]+1e-9;p[Y[m],X[m]]=q[m];d['nob'][Y[m],X[m]]=v[m]*.5+.5;d['ao'][Y[m],X[m]]=.85;n+=m.sum()
    print('mended',bad.sum(),'triangles',n,'texels')
def paint(name):
    q=KIND[name];d=dict(np.load('out/%s.npz'%name));miss=(abs(d['nob']).sum(2)<.02)|(abs(d['pos']).sum(2)<.01);j=dt(miss,return_distances=False,return_indices=True);print(name,'missed',miss.mean().round(3))
    for k in('pos','nob','ao'):d[k]=d[k][j[0],j[1]]
    mend(d);p=d['pos'];x,y,z=abs(p[...,0]),p[...,1],p[...,2];n=d['nob']*2-1;nx,ny,nz=abs(n[...,0]),n[...,1],n[...,2];ao=d['ao'][...,0]
    e=np.sqrt((np.gradient(p,axis=0)**2).sum(2)).clip(1e-4,.02)*.8
    A=lambda f:np.clip(.5-f/(2*e),0,1);line=lambda f,w=.004:np.clip((w+e-abs(f))/(2*e),0,1)*np.minimum(1,w/e+.35)
    box=lambda u,v,a,b,r:np.hypot(np.maximum(abs(u)-a+r,0),np.maximum(abs(v)-b+r,0))+np.minimum(np.maximum(abs(u)-a+r,abs(v)-b+r),0)-r
    zt=np.interp(y,d['ys'],d['zt']);zb=np.interp(y,d['ys'],d['zb']);L,W=q['L'],q['W'];h=np.zeros(x.shape);S=[np.ones(x.shape+(3,)),np.ones(x.shape),np.full(x.shape,.24),np.zeros(x.shape)]
    def lay(a,c,r,m=0.,em=0.):
        S[0]=S[0]*(1-a[...,None])+np.asarray(c,float)*a[...,None]
        for k,v in((1,m),(2,r),(3,em)):S[k]=S[k]*(1-a)+v*a
    side=ss(.45,.60,nx);top=1-ss(.50,.66,nx);rear=(ny>.3)*(y>L/2-.7);front=(ny<-.12)*(y<-L/2+.8);hol=hollow(q,p);inn=(nz<-.45)&(z<.42)
    for ax in q['ax']:inn|=(np.hypot(y-ax,z-q['r'])<q['r']+.051)&((x<W-.17)|(nx<.45))
    inn|=(x<W-.45)&(abs(y)<L/2-.5)&(z<.5)
    gap=np.zeros(x.shape)
    def g(f,mask=1.,w=.0040):gap[:]=np.maximum(gap,line(f,w)*mask)
    glass=lambda up:np.stack([.016+.020*up,.018+.022*up,.022+.026*up],2)
    if name=='super':
        out=hol>.004;a1,a2,_=q['doors'];sill=.27
        # ---- shut lines
        dr=np.maximum.reduce([a1+.10*(z-.5)-y,y-a2-.42*np.maximum(z-.70,0)+.0*z,sill-z]);g(dr,side*(z<zb+.03)*out)
        g(z-.245,side*(y>q['ax'][0]+.42)*(y<q['ax'][1]-.42),.003)
        g(x-.60-.13*(y+1.5),top*(y>-2.06)*(y<q['cowl']+.04)*(z>.5));g(y+2.06-.10*(x/W)**2,top*(x<.55)*(z>.45))
        g(x-.70+.05*(y-1.2),top*(y>.62)*(y<2.02)*(z>.7));g(y-2.02,top*(x<.665)*(z>.7));g(y-q['ax'][1]-q['r']-.10-.0*z,side*(z>.40)*(z<.78),.0035);g(y-q['ax'][0]+q['r']+.10,side*(z>.33)*(z<.66),.0035)
        lay(gap*.92,(.010,)*3,.8);h-=gap*.004
        # ---- glass: screen, side window, the small pane behind it, the louvred engine lid
        z0=zb+.028;wt=np.maximum(.3,W*.965-q['tum']*np.maximum(0,zt-zb));up=ss(0,.3,z-zb)
        def pane(f,mask,rub=.012):
            a=A(f-rub)*mask;lay(a,(.014,)*3,.42);h[:]=h-a*.002;b=A(f)*mask;k=np.zeros(x.shape)
            for c in(.02,):k=np.maximum(k,A(box(y-c-.30*(z-zb),z-zb-.05,.060,.17,.05)))
            cc=glass(up)+.022*(k*side)[...,None];lay(b,cc,.04);h[:]=h-b*.003
        cl=q['cowl'];roof=zt-.075
        f1=np.maximum.reduce([z0-z,z-roof,cl+.20-y,y-.36-.35*(z-zb)]);f3=np.maximum.reduce([z0+.012-z,z-roof+.012,.415+.35*(z-zb)-y,y-.98+1.35*(z-zb)])
        for f in(f1,f3):pane(f,ss(.35,.50,nx)*(ny<.8)*(z>zb))
        scr=np.maximum.reduce([x-wt+.075,cl+.115-y+.10*(x/W)**2,y+.085]);pane(scr,(1-ss(.42,.60,nx))*(z>zb+.01))
        well=box(x,y-cl-.045,.60,.050,.02);lay(A(well)*top,(.016,)*3,.8);h-=A(well)*top*.006
        for x0,dr_ in((.06,.09),):w_=y-cl-.15-dr_*(x-.1);k=line(w_,.007)*(x>x0)*(x<.58)*top;lay(k,(.008,)*3,.6);h+=k*.008
        # engine lid: a dark pane with six slats across
        lid=np.maximum.reduce([x-.50+.10*(y-.7),.66-y,y-1.60]);k=A(lid-.012)*top*(z>zb);lay(k,(.012,)*3,.4);k=A(lid)*top*(z>zb);lay(k,(.012,.012,.013),.10);h-=k*.004
        u=((y-.68)/.155)%1.;sl=k*(y>.68)*(y<1.59)*A((abs(u-.35)-.22)*.155);lay(sl,(1,1,1),.26,1.);h+=sl*.016*(1-u);lay(k*A((abs(u-.66)-.05)*.155),(.002,)*3,.9)
        k=A(box(x,y-1.84,.42,.055,.02))*top*(z>.7);lay(k,(.012,)*3,.5);m_=.5+.5*np.cos(y*2*np.pi/.022);lay(k*ss(.5,.9,m_),(.05,)*3,.35);h+=k*m_*.004-k*.004
        g2=A(np.hypot(x,y-2.10)-.030)*top*(z>.7);lay(g2,(.62,.50,.20),.16);h+=g2*.003;g2=A(np.hypot(x,y+2.12)-.026)*(z>.42)*(y<-1.9)*(nz>.2);lay(g2,(.62,.50,.20),.16);h+=g2*.003
        # bonnet: two outlets
        k=A(np.maximum(abs(y+1.32-.16*x)-.030,abs(x-.34)-.13))*top*(z>.55);lay(k,(.010,)*3,.7);h-=k*.010;h+=.006*np.exp(-((x-.44+.10*(y+1.2))/.012)**2)*top*(y<cl)*(y>-2.0)
        # ---- lamps
        yf=y+L/2;cz=.555+.21*np.clip(yf-.10,0,.7);hl=np.maximum.reduce([abs(z-cz)-.034*np.clip((x-.40)/.16,.12,1)*(1+0*x),.47-x,yf-.62+.9*(x-.60).clip(0)*0])
        k0=(y<-1.55)*(nz>-.2)*(z>.45)*(hol>.01);lay(A(hl-.008)*k0,(.010,)*3,.3);k=A(hl)*k0;lay(k,(.050,.053,.060),.05);h-=k*.003
        for c,r in((.60,.024),(.69,.024),(.78,.022)):
            rr=np.hypot(x-c,(z-cz)*1.15);lay(A(rr-r)*k,(.35,.36,.38),.12);lay(A(rr-r*.70)*k,(.02,.025,.03),.03);lay(A(rr-r*.5)*k,(.80,.84,.92),.05,0,.6)
        lay(line(z-cz+.026,.0060)*k,(1,1,1),.1,0,1.);lay(line(x-.485-.6*(z-cz),.006)*k,(1,1,1),.1,0,1.)
        # nose, sills and tail in carbon
        lay(A(z-.165-.02*x)*(~inn)*(y<-1.7),(.016,.016,.018),.3);lay(A(z-.225)*side*(abs(y+.05)<.96)*(~inn),(.016,.016,.018),.3)
        lay(A(np.maximum(.40-z+.12*(x>9),z-.56))*(ny>.4)*(y>L/2-.35)*0.,(.02,)*3,.4);lay(A(z-.345-.10*ss(.62,.80,x))*(y>L/2-.42)*(ny>-.1)*(~inn),(.016,.016,.018),.32)
        # what lies in the hollows
        lay(np.clip(.5-hol/.004,0,1),(.010,.010,.011),.7)
        fm=(p[...,2]<.42)&(y<-1.8)&(hol<0);ms=np.maximum(np.cos((x+z)*2*np.pi/.022),np.cos((x-z)*2*np.pi/.022));lay(fm*ss(.55,.9,ms)*.8,(.035,)*3,.45)
        rm=(y>2.0)&(z>.55)&(z<.78)&(hol<.004);lay(rm*ss(.55,.9,ms)*.9,(.05,.05,.052),.4)
        lay(A(np.hypot(x-.0,z-.60+9)),(0,0,0),.5)
        # a fuel flap and a thin line in the colour of brass along the sill
        f=np.hypot(y-1.12,(z-.79)*1.25)-.058;lay(line(f,.0032)*side*(z>.70),(.01,)*3,.6);h-=line(f,.004)*side*.003
        f=box(y-.22,z-zb+.085,.075,.013,.012);lay(A(f)*side,(.012,)*3,.5);h-=A(f)*side*.006
    else:
        cock=hol<.010;out=~cock;a1,a2,_=q['doors']
        S[2][:]=.20
        g(y-a1-.03*np.cos((z-.5)*5),side*(z>.29)*out*(z>.0));g(y-a2-.05*np.clip(.55-z,0,1)*2,side*(z>.29)*out);g(z-.29,side*(y>a1)*(y<a2))
        # bonnet with a rounded nose, boot lid
        bw=.47-.06*ss(-.9,-1.9,y);f=np.maximum(x-bw,-y-1.80-.16*(x/.47)**2*-1);g(np.maximum(x-bw,-(y+1.82)+.22*(x/.45)**2*1.),top*(y<-.76)*(z>.6)*(y>-2.0));g(y+.755-.10*(x/.5)**2,top*(x<bw)*(z>.6))
        f=np.maximum(np.maximum(x-.50+.10*(y-1.0),.90-y),y-1.88+.10*(x/.45)**2);g(f,(nz>.05)*(y>.8)*(z>.5)*out)
        g(y-q['ax'][0]+q['r']+.0,0*side)
        lay(gap*.9,(.010,)*3,.8);h-=gap*.004
        # beads of chrome: along the flank, down the middle of the bonnet, round the cockpit
        zz=.615-.035*(y/1.5)**2;k=line(z-zz,.0085)*side*(abs(y)<1.82)*(~inn);lay(k,(.62,.63,.65),.10);h+=k*.006;h+=.006*np.exp(-((z-zz)/.02)**2)*side
        k=line(x,.0070)*top*(y<-.80)*(y>-1.93)*(z>.55);lay(k,(.62,.63,.65),.10);h+=k*.006
        rim=line(hol-.016,.011)*(z>.70);lay(rim,(.62,.63,.65),.10);h+=rim*.005
        lay(cock*1.,(.055,.024,.014),.6);lay(cock*(nz>.6)*(z<.55)*1.,(.030,.018,.014),.95)
        # louvres in the bonnet and a vent behind the front wheel
        u=((y+1.42)/.052)%1.;k=A(np.maximum(abs(x-.27)-.055,abs(y+1.24)-.18))*top*(z>.6);s=k*A((abs(u-.5)-.17)*.052);lay(s,(.010,)*3,.7);h+=k*(u-.5)*.010
        k=A(box(y+.79,z-.47,.045,.095,.03))*side;lay(k,(.012,)*3,.7);h-=k*.010;u=((z-.375)/.032)%1.;s=k*A((abs(u-.5)-.2)*.032);lay(s,(.62,.63,.65),.12);h+=s*.012;lay(line(box(y+.79,z-.47,.050,.100,.034),.005)*side,(.62,.63,.65),.1)
        # handles, fuel cap, badges
        f=box(y-a2+.12,z-.70,.055,.010,.009);h-=A(box(y-a2+.12,z-.70,.045,.022,.02))*side*.004;lay(A(f)*side,(.62,.63,.65),.1);h+=A(f)*side*.012
        k=A(np.hypot(x-.30,y-1.02)-.040)*top*(z>.7)*(p[...,0]>0 if 0 else 1);k=k*0;lay(k,(.62,.63,.65),.1)
        k=A(np.hypot(x,y+1.965)-.030)*(z>.55)*(y<-1.8);lay(k,(.62,.50,.20),.15);h+=k*.004;k=A(np.hypot(x-.055,z-.675)-.0)*0;
        # front opening dark inside, red lamps have their own parts
        lay(np.clip(.5-hol/.004,0,1)*(y<-1.7),(.008,.008,.009),.8);lay(A(z-.255)*(~inn)*side,(.02,)*3,.6)
    lay(np.where(inn,1.,0),(.006,)*3,.95)
    C,M,R,E=S;du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0);lu=np.sqrt((du**2).sum(2)).clip(3e-4,.02);lv=np.sqrt((dv**2).sum(2)).clip(3e-4,.02);hu=np.clip(np.gradient(h,axis=1)/lu,-.7,.7);hv=np.clip(np.gradient(h,axis=0)/lv,-.7,.7);seam=(lu>=.02)|(lv>=.02);hu[seam]=0;hv[seam]=0
    nrm=np.stack([-hu,-hv,np.ones(x.shape)],2);nrm/=np.linalg.norm(nrm,axis=2)[...,None];return dict(C=C.clip(0,1),M=M,R=R,E=E,N=nrm*.5+.5,ao=ao)
if __name__=='__main__':
    for k in sys.argv[1:]:np.savez('out/%s_t.npz'%k,**paint(k))
