import sys;sys.path.insert(0,'/home/user/make')
import bpy,bmesh,numpy as np,math
from mathutils import noise,Vector
from mh import *
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);_mats.clear()
_mats={}
THIN={}
def mk(name,V,F,sub=0,attrs=None,smooth=True):
    """mesh in blender axes (z up, facing -y); drops loose vertices; attrs: per vertex arrays"""
    F=[list(f) for f in F];u=np.unique(np.concatenate([np.array(f) for f in F]));m=np.full(len(V),-1);m[u]=np.arange(len(u));P=V[u][:,[0,2,1]]*[1,-1,1]
    me=bpy.data.meshes.new(name);me.from_pydata(P.tolist(),[],[[int(m[i]) for i in f] for f in F]);
    for k,a in (attrs or {}).items():
        a=np.asarray(a)[u]
        at=me.attributes.new(k,'FLOAT','POINT');at.data.foreach_set('value',a.astype('f4'))
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if sub:mod(ob,'SUBSURF',levels=sub,render_levels=sub);apply(ob)
    return ob
def mod(ob,t,**k):
    m=ob.modifiers.new(t,t)
    for a,b in k.items():setattr(m,a,b)
    return m
def apply(ob):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg);ob.modifiers.clear();old=ob.data;ob.data=me;bpy.data.meshes.remove(old)
def co(ob):
    a=np.empty(len(ob.data.vertices)*3,'f4');ob.data.vertices.foreach_get('co',a);return a.reshape(-1,3).astype(float)
def setco(ob,a):ob.data.vertices.foreach_set('co',a.astype('f4').ravel());ob.data.update()
def nor(ob):
    a=np.empty(len(ob.data.vertices)*3,'f4');ob.data.vertices.foreach_get('normal',a);return a.reshape(-1,3).astype(float)
def attr(ob,k):
    a=np.empty(len(ob.data.vertices),'f4');ob.data.attributes[k].data.foreach_get('value',a);return a.astype(float)
def setattr_(ob,k,v):
    at=ob.data.attributes.get(k) or ob.data.attributes.new(k,'FLOAT','POINT');at.data.foreach_set('value',np.broadcast_to(np.asarray(v,'f4'),(len(ob.data.vertices),)).copy())
def color(ob,C):
    at=ob.data.color_attributes.get('Col') or ob.data.color_attributes.new('Col','FLOAT_COLOR','POINT');C=np.broadcast_to(np.asarray(C,float),(len(ob.data.vertices),3));at.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype('f4').ravel())
def sm(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def nz(P,f,seed=0):
    return np.array([noise.noise(Vector((p[0]*f[0]+seed,p[1]*f[1],p[2]*f[2]))) for p in P])
WK=['armL','lowL','legL','shinL','footL','armR','lowR','legR','shinR','footR','head']
def cutmesh(o,f):
    # drop what lies outside f>0 and pull the ragged edge onto the line
    P=co(o);M=P[:,[0,2,1]]*[1,1,-1];ar=lambda k:attr(o,k)
    v=f(M,ar('arm'),ar('al'));al=ar('al');a=ar('arm');bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();val={x:float(v[x.index]) for x in bm.verts}
    kill=[x for x in bm.faces if all(val[y]<0 for y in x.verts)];bmesh.ops.delete(bm,geom=kill,context='FACES')
    # a moved vertex goes to the point where its longest inward edge crosses the line
    mv={}
    for x in bm.verts:
        if val[x]<0:
            best=None
            for e in x.link_edges:
                q=e.other_vert(x);w=val[q]
                if w>0:
                    t=w/(w-val[x]);
                    if best is None or abs(val[x])/(w-val[x])<best[0]:best=(abs(val[x])/(w-val[x]),q.co.lerp(x.co,t))
            if best:mv[x]=best[1]
    for x,c in mv.items():x.co=c
    bad=[x for x in bm.verts if val[x]<0 and x not in mv];bmesh.ops.delete(bm,geom=bad,context='VERTS')
    bm.to_mesh(o.data);bm.free();o.data.update()
def person(T,spec,seed=0):
    V,G,w,head,J=body(T);n=len(V);A={}
    for s,q in(('l','L'),('r','R')):
        for k in('arm','low','leg','shin','foot'):A[k+q]=w[s][k]
    A['head']=head
    eye=(J['l-eye']+J['r-eye'])/2;hipy=J['l-upper-leg'][1];waist=J['pelvis'][1]+.09
    out=[];B=np.array(G['body']);Ti=np.array(G['helper-tights'])
    solid=mk('solid',V,B);col=solid.modifiers.new('c','COLLISION');solid.collision.thickness_outer=.004;solid.collision.cloth_friction=20
    sleeve=spec.get('sleeve',1.);  # 0 shoulder, 1 elbow, 2 wrist
    def armlen(P):
        r=np.zeros(len(P))
        for s in 'lr':
            S,E,H=J[s+'-shoulder'],J[s+'-elbow'],J[s+'-hand'];a=np.clip(((P-S)@(E-S))/((E-S)@(E-S)),0,None);b=((P-E)@(H-E))/((H-E)@(H-E));q=np.where(b>0,1+b,np.minimum(a,1));r=np.where(np.sign(P[:,0])==np.sign(S[0]),q,r)
        return r
    arm=A['armL']+A['armR'];AL=np.where(arm>.25,armlen(V),0);leg=A['legL']+A['legR']
    neck=J['neck'][1];ank=J['l-ankle'][1];kn=J['l-knee'][1]
    def cloth(name,mask,off,sub,pin,grow,frames=34,cut=None,extra=None,col_=None,stiff=15,bend=.5):
        F=[f for f in Ti if mask[f].all()];o=mk(name,V,F,sub,dict(A,al=AL,arm=arm,leg=leg));
        for _ in range(2):pass
        cutmesh(o,cut);P=co(o);N=nor(o);M=P[:,[0,2,1]]*[1,1,-1];d=off(M,attr(o,'arm'),attr(o,'al'));setco(o,P+N*d[:,None])
        if extra:extra(o)
        vg=o.vertex_groups.new(name='pin');P=co(o);M=P[:,[0,2,1]]*[1,1,-1];p=pin(M,attr(o,'arm'),attr(o,'al'))
        for i,x in enumerate(p):
            if x>0:vg.add([i],float(x),'REPLACE')
        m=o.modifiers.new('cl','CLOTH');s=m.settings;s.quality=5;s.mass=.25;s.tension_stiffness=s.compression_stiffness=stiff;s.shear_stiffness=stiff*.4;s.bending_stiffness=bend;s.vertex_group_mass='pin';s.pin_stiffness=1;s.shrink_min=s.shrink_max=-grow;s.tension_damping=s.compression_damping=15;m.collision_settings.distance_min=.004;m.collision_settings.collision_quality=2;m.point_cache.frame_end=frames
        sc=bpy.context.scene;sc.frame_end=frames
        for f in range(1,frames+1):sc.frame_set(f)
        apply(o);mod(o,'SMOOTH',factor=.5,iterations=2);
        if spec.get('fine',1):mod(o,'SUBSURF',levels=1,render_levels=1)
        apply(o);y=o.copy();y.data=o.data.copy();y.name='thin';y.hide_render=True;bpy.context.collection.objects.link(y);THIN[name]=y;mod(o,'SOLIDIFY',thickness=.004,offset=-1)
        apply(o);sc.frame_set(1);return o
    hem=spec.get('hem',hipy-.06);low=spec.get('low','trousers')
    lcut=lambda M,a,l:np.minimum(M[:,1]-end,waist-M[:,1])
    vn=spec.get('vneck',.02);cy=neck+spec.get('collar',.0)
    hb=hipy+.05
    def tcut(M,a,l):
        t=cy-.012-(vn+.014)*sm(-.03,.07,M[:,2]-J['neck'][2])-spec.get('vee',0)*sm(.055,0,abs(M[:,0]))*(M[:,2]>J['neck'][2])-M[:,1]
        return np.where(a>.4,(sleeve-l)*.25,np.minimum(t,M[:,1]-hb))
    # lower part
    if low!='dress':
        end={'trousers':ank+.0,'shorts':kn+.06}.get(low,ank)-(.006 if low=='trousers' else 0)
        if low=='skirt':pass
        else:
            mask=(V[:,1]<waist+.08)&(V[:,1]>end-.09)&(arm<.3)&(V[:,1]>.03)
            fl=spec.get('flare',.018)
            t=cloth('legs',mask,lambda M,a,l:.007+fl*sm(hipy-.1,ank+.1,M[:,1])*0+fl*sm(hipy,kn,M[:,1]),2,lambda M,a,l:np.where(M[:,1]>waist-.03,1,0)+.0,spec.get('lgrow',.05),cut=lcut,bend=spec.get('lbend',1.5));setattr_(t,'slot',2);out.append(t)
    # top
    top=(V[:,1]<cy+.05)&(AL<sleeve+.4)&((V[:,1]>hb-.07)|(arm>.4))
    lo=spec.get('loose',.014)
    def skirtify(o):
        P=co(o);M=P[:,[0,2,1]]*[1,1,-1];a=attr(o,'arm');l=attr(o,'al')
        for s in 'lr':
            E,H=J[s+'-elbow'],J[s+'-hand'];d=(H-E);L=np.linalg.norm(d);d=d/L;q=(a>.6)&(np.sign(M[:,0])==np.sign(E[0]))&(l>1.);u=((M-E)@d);ax=E+np.outer(u,d);R=M-ax;rr=np.linalg.norm(R,axis=1)+1e-6;want=np.minimum(rr,np.interp(u/L,[0,.45,.8,1.1],[.075,.058,.044,.042]));M=np.where(q[:,None],ax+R*(want/rr)[:,None],M)
        setco(o,M[:,[0,2,1]]*[1,-1,1])
        # pull the hem down and out: a tube that hides the join of the legs
        P=co(o);a=attr(o,'arm');y=P[:,2].copy();k=(a<.4)&(y<hipy+.16)
        q=np.clip((hipy+.16-y)/(.11),0,1)*k;P[:,2]=y-q*max(0,hb-hem)
        c=np.array([0,-np.array(J['pelvis'])[2]+.0]);ang=np.arctan2(P[:,1]-c[1],P[:,0]-c[0]);rx,ry=spec.get('hemr',(.195,.16));R=np.c_[np.cos(ang)*rx,np.sin(ang)*ry]+c;qq=(q**.8)*spec.get('hemk',.9);P[:,0]=P[:,0]*(1-qq)+R[:,0]*qq;P[:,1]=P[:,1]*(1-qq)+R[:,1]*qq;setco(o,P)
        # the hem swings with the thighs
        g=np.clip((hipy+.06-P[:,2])/.42,0,1)*k*.85;h=1/(1+np.exp(-P[:,0]/.035))
        for q_,ww in(('L',h),('R',1-h)):setattr_(o,'leg'+q_,np.where(k,g*ww,0));setattr_(o,'shin'+q_,np.where(k,0,attr(o,'shin'+q_)))
    o=cloth('top',top,lambda M,a,l:lo*(.45+.55*sm(neck,neck-.2,M[:,1]))+spec.get('cuff',.0)*a*sm(.2,1.6,l),2,lambda M,a,l:np.where((M[:,1]>neck-.06)&(a<.5),1,0)+np.where((l>sleeve-.12)&(sleeve>1.5)&(a>.5),.6,0),spec.get('tgrow',.05),cut=tcut,extra=skirtify,bend=spec.get('tbend',.5));setattr_(o,'slot',1);out.append(o)
    if low!='dress':
        for t in(out[0],THIN['legs']):bm=bmesh.new();bm.from_mesh(t.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>hem+.012],context='VERTS');bm.to_mesh(t.data);bm.free()
    # skin: only what shows
    hide=((AL<sleeve-.12)&(V[:,1]<neck-.075-vn-spec.get('vee',0))&(V[:,1]>(hem+.05)))|((V[:,1]<waist)&(V[:,1]>({'trousers':-1,'shorts':kn+.1}.get(low,hem+.05)))&(arm<.5))|(V[:,1]<.06)
    F=[f for f in B if not hide[f].any()]
    lip=np.zeros(n);br=np.zeros(n)
    for t in('upper','lower'):
        i,d=target('mouth/mouth-%slip-volume-incr'%t);l=np.linalg.norm(d,axis=1);lip[i]=np.maximum(lip[i],l/l.max())
    e=mk('skin',V,F,2 if spec.get('fine',1) else 1,dict(A,lip=lip,ear=earmask(V)));P=co(e);M=P[:,[0,2,1]]*[1,1,-1];hd=attr(e,'head')
    C=np.ones((len(P),3))*.62
    ex=abs(M[:,0]-0);fr=M[:,2]>J['head'][2]+.02 if 0 else (M[:,2]>eye[2]-.03)
    # brows: an arc above each eye
    EX=abs(J['l-eye'][0]);bx=(ex-EX)/.026;arc=eye[1]+spec.get('browy',.0195)-.0005+.0044*(1-(bx-.18)**2);b=np.exp(-((M[:,1]-arc)/(.0032*(1.25-.35*bx)))**2)*sm(1.15,.75,abs(bx))*fr*(.75+.25*nz(P,(600,600,150)));C*=1-(b*spec.get('brow',.75))[:,None]
    l=np.clip(attr(e,'lip')*1.6-.3,0,1)*fr;C=C*(1-l[:,None])+C*l[:,None]*np.array(spec.get('lips',(1.0,.62,.6)))
    ck=np.exp(-((ex-.042)**2+(M[:,1]-eye[1]+.04)**2)/.0005)*fr+np.exp(-(ex**2+(M[:,1]-eye[1]+.045)**2)/.0001)*fr;C*=1-ck[:,None]*np.array([0,.1,.1])
    if spec.get('hair')!='none':
        lnv=hairline(M,eye,spec);sc_=sm(-.012,.008,M[:,1]-lnv+.004*nz(P,(300,300,80)))*(1-sm(.0,.006,0*ex))*(attr(e,'ear')<.5)*(hd>.5);C*=(1-.62*sc_)[:,None]
    sock=np.exp(-(((ex-EX)/.019)**2+((M[:,1]-eye[1])/.011)**2))*fr;C*=1-sock[:,None]*np.array([.22,.3,.28])*spec.get('sock',1)
    if spec.get('beard'):
        bd=sm(eye[1]-.055,eye[1]-.075,M[:,1]-.25*0)*sm(neck+.045,neck+.075,M[:,1])*(hd>.5)*(M[:,2]>eye[2]-.095)*(1-l);C*=1-(bd*spec['beard']*(.8+.4*nz(P,(500,500,500))))[:,None]*np.array([.9,.95,1])
    C*=(1+.06*nz(P,(40,40,40)))[:,None];color(e,C);setattr_(e,'slot',0);out.append(e)
    # eyes: the ball with white, iris and pupil
    for s in 'lr':
        y=mk('eye',V,G['helper-%s-eye'%s],2,A);P=co(y);c=P.mean(0);r=np.hypot(P[:,0]-c[0]+(.0006 if s=='l' else -.0006),P[:,2]-c[2]);f=P[:,1]<c[1];C=np.ones((len(P),3))*np.array([.5,.47,.44]);iris=np.array(spec.get('iris',(.10,.055,.03)));C=np.where((f&(r<.0062))[:,None],iris,C);C=np.where((f&(r<.0028))[:,None],.012,C);color(y,C);setattr_(y,'slot',5);out.append(y)
    # shoes
    for s,q in(('l','L'),('r','R')):
        F=[f for f in B if (V[f][:,1]<spec.get('shoetop',.085)).all() and (A['foot'+q][f]>.3).all()];o=mk('shoe',V,F,1);P=co(o);N=nor(o);setco(o,P+N*.007);
        bpy.context.view_layer.objects.active=o;bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.holes_fill(bm,edges=[x for x in bm.edges if x.is_boundary],sides=0);bm.to_mesh(o.data);bm.free()
        mod(o,'REMESH',mode='VOXEL',voxel_size=.0045,use_smooth_shade=True);mod(o,'SMOOTH',factor=.7,iterations=spec.get('shoesm',14));apply(o);P=co(o);lo_=P[:,2].min();P[:,2]=np.where(P[:,2]<lo_+.02,np.maximum(lo_+.002,lo_+.002+(P[:,2]-lo_-.002)*.8),P[:,2]);
        so=P[:,2]<lo_+.021;ctr=P[:,:2].mean(0);P[so,:2]=ctr+(P[so,:2]-ctr)*[1.05,1.03];setco(o,P);C=np.where(so[:,None],spec.get('sole',.75),.55)*np.ones((1,3));C[(abs(P[:,2]-lo_-.021)<.002)]*=.5;color(o,C);setattr_(o,'slot',4)
        for k in WK:setattr_(o,k,1. if k in('leg'+q,'shin'+q,'foot'+q) else 0)
        out.append(o)
    hair(out,V,G,B,A,J,eye,neck,spec,seed)
    for o in out:
        if o.name.startswith(('top','legs')):
            P=co(o);C=np.ones((len(P),3))*.6*(1+.05*nz(P,(25,25,25),3))[:,None]*(1+.05*nz(P,(320,320,320),9))[:,None]
            if spec.get('paint') and o.name.startswith('top'):spec['paint'](P[:,[0,2,1]]*[1,1,-1],C,attr(o,'arm'),attr(o,'al'),dict(neck=neck,hip=hipy,waist=waist,eye=eye))
            if o.name.startswith('legs') and spec.get('jeans'):
                P=P[:,[0,2,1]]*[1,1,-1];C*=(1+.28*np.exp(-((P[:,1]-kn-.14)/.16)**2)*(P[:,2]>0))[:,None]
            if o.name.startswith('top') and spec.get('pack'):
                x=abs(P[:,0]);C[(abs(x-.105)<.022)&(P[:,2]>neck-.36)&(attr(o,'arm')<.5)]=.12
            color(o,C)
    if spec.get('pack'):
        zb=J['neck'][2]-.10;bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-(zb-.10),neck-.27));b=bpy.context.object;b.name='pack';b.scale=(.27,.15,.40);bpy.ops.object.transform_apply(location=True,scale=True);mod(b,'SUBSURF',levels=5,render_levels=5).subdivision_type='CATMULL_CLARK'
        mod(b,'BEVEL');b.modifiers.move(1,0);b.modifiers[0].width=.05;b.modifiers[0].segments=2;b.modifiers[1].levels=4;apply(b);P=co(b);setco(b,P+nor(b)*(nz(P,(14,14,9),4)*.008)[:,None]);P=co(b);C=np.ones((len(P),3))*.5;C[abs(P[:,2]-(neck-.17))<.004]*=.35;C[(abs(P[:,2]-(neck-.30))<.004)&(P[:,1]>-(zb-.10))]*=.35;color(b,C);setattr_(b,'slot',4);b.data.polygons.foreach_set('use_smooth',[True]*len(b.data.polygons))
        for k in WK:setattr_(b,k,0.)
        out.append(b)
        T_=[o for o in out if o.name=='top'][0];P=co(T_);N=nor(T_);x=abs(P[:,0]);y=P[:,2];st_=(abs(x-.105)<.022)&(y>neck-.36)&(attr(T_,'arm')<.5);spec['strap']=st_;setco(T_,P+N*(.006*st_)[:,None])
    bpy.data.objects.remove(solid);return out,J,dict(hip=hipy,knee=kn,ankle=ank,sho=J['l-shoulder'][1],elb=J['l-elbow'][1],shz=J['l-shoulder'][2],elz=J['l-elbow'][2],hipz=J['l-upper-leg'][2],knz=J['l-knee'][2],anz=J['l-ankle'][2],neck=J['neck'][1],nez=J['neck'][2])
def earmask(V):
    er=np.zeros(len(V))
    for s in 'lr':
        i,d=target('ears/%s-ear-scale-incr'%s);l=np.linalg.norm(d,axis=1);c=V[i[l>.6*l.max()]].mean(0);q=V-c
        er[((q[:,1]/.036)**2+(q[:,2]/.027)**2<1)&(np.sign(V[:,0])==np.sign(c[0]))&(abs(V[:,0])>.055)]=1
    return er
def hairline(M,eye,spec):
    c=np.array([0,eye[1]+.03,eye[2]-.085]);th=np.degrees(np.arctan2(abs(M[:,0]),M[:,2]-c[2]));fr=spec.get('line',.056)
    return np.interp(th,[0,35,58,72,84,100,125,180],[eye[1]+fr,eye[1]+fr-.003,eye[1]+fr-.022,eye[1]+.0,eye[1]-.015,eye[1]-.01,eye[1]-.05,eye[1]-.075])
def edge(o):
    from scipy.spatial import cKDTree
    bm=bmesh.new();bm.from_mesh(o.data);b=np.array([v.is_boundary for v in bm.verts]);bm.free();P=co(o);return cKDTree(P[b]).query(P)[0]
def hair(out,V,G,B,A,J,eye,neck,spec,seed):
    st=spec.get('hair','short')
    if st=='none':return
    er=earmask(V)>0
    top=V[np.unique(B.ravel())][:,1].max();c=np.array([0,eye[1]+.03,eye[2]-.085])
    th=np.degrees(np.arctan2(abs(V[:,0]-c[0]),V[:,2]-c[2]));fr=spec.get('line',.056)
    ln=.0035*nz(V,(110,10,60),7)+np.interp(th,[0,35,58,72,84,100,125,180],[eye[1]+fr,eye[1]+fr-.003,eye[1]+fr-.022,eye[1]+.0,eye[1]-.015,eye[1]-.01,eye[1]-.05,eye[1]-.075])
    m=(V[:,1]>ln-.016)&(A['head']>.5)&~er;F=[f for f in B if m[f].all()];o=mk('hair',V,F,3,dict(A,ln=ln,th=th));P=co(o);N=nor(o);M=P[:,[0,2,1]]*[1,1,-1];L=attr(o,'ln');e=sm(0,spec.get('taper',.03),edge(o)+.004*nz(M,(120,30,30),3));up=sm(eye[1]+.03,top,M[:,1]);t=spec.get('thick',(.008,.022))
    comb=nz(M,(90,14,14),seed)*.5+nz(M,(260,30,30),seed+5)*.35;clump=nz(M,(38,16,12),seed+8);d=(t[0]+(t[1]-t[0])*up)*(1+spec.get('mess',.28)*clump)+comb*.004
    if st=='afro':d=(t[0]+(t[1]-t[0])*up)*(1+.1*clump)+nz(M,(160,160,160),2)*.004
    P=P+N*(d*(.12+.88*e))[:,None];setco(o,P);C=np.ones((len(P),3))*(.55*(1+.5*comb+.2*clump))[:,None];color(o,C);setattr_(o,'slot',3);out.append(o)
    if st=='bun':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=.042,location=(0,-(c[2]-.115),top-.045));b=bpy.context.object;b.name='bun';P=co(b);N=nor(b);setco(b,P+N*(nz(P,(60,200,60),3)*.004+nz(P,(25,25,25),1)*.006)[:,None]);b.data.polygons.foreach_set('use_smooth',[True]*len(b.data.polygons));color(b,(.52*(1+.4*nz(P,(60,220,60),3)))[:,None]*np.ones((1,3)));setattr_(b,'slot',3)
        for k in WK:setattr_(b,k,1. if k=='head' else 0)
        out.append(b)
    if st in('long','bob'):
        # a curtain round the back of the head, down to `len`
        a0=spec.get('open',62);nt,ns=150,60;L=spec.get('len',neck-.12);pts=[];hx=.078;hz=.098;P=[]
        for i in range(ns):
            s=i/(ns-1)
            for j in range(nt):
                a=math.radians(a0+(360-2*a0)*j/(nt-1));y=top+.012-(top+.012-L)*s;h=(y-(eye[1]+.02))/(top+.014-eye[1]-.02);r=math.sqrt(max(0,1-h*h)) if h>0 else 1.
                pull=float(sm(0,.12,eye[1]-.03-y));hb=1-.12*pull*(st=='bob')-.22*pull*(st=='long')*(abs(math.degrees(a)-180)<200)
                k=noise.noise(Vector((a*9+seed,y*5,1)))*.007+noise.noise(Vector((a*32+seed,y*7,4)))*.0045+noise.noise(Vector((a*80,y*9,4)))*.0022
                x=math.sin(a)*((hx+.02)*r*hb+k);z=c[2]-.004+math.cos(a)*((hz+.014)*r*hb+k)
                bk=neck-.02
                if y<bk:z-=.035*float(sm(0,.12,bk-y));
                P.append((x,y+(noise.noise(Vector((a*14,3,seed)))*.02 if s>.97 else 0),z))
        P=np.array(P);F=[(i*nt+j,i*nt+j+1,(i+1)*nt+j+1,(i+1)*nt+j) for i in range(ns-1) for j in range(nt-1)];b=mk('curtain',P,F,0);mod(b,'SOLIDIFY',thickness=.012,offset=1);apply(b);Q=co(b);n1=nz(Q[:,[0,2,1]],(260,20,20),seed+5);color(b,np.ones((len(Q),3))*(.5*(1+.5*n1)*(1-.0*n1))[:,None]);setattr_(b,'slot',3)
        for k in WK:setattr_(b,k,1. if k=='head' else 0)
        out.append(b)
def render(path,obs,cams,size=(500,900)):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=size
    TI={0:(.78,.56,.44),1:(.25,.35,.5),2:(.12,.16,.25),3:(.09,.05,.03),4:(.2,.2,.2),5:(1,1,1)}
    for o in obs:
        s=int(round(attr(o,'slot')[0]));k='s%d'%s
        if k not in _mats:
            m=bpy.data.materials.new(k);m.use_nodes=True;nt=m.node_tree;bs=nt.nodes['Principled BSDF'];va=nt.nodes.new('ShaderNodeVertexColor');va.layer_name='Col';mx=nt.nodes.new('ShaderNodeVectorMath');mx.operation='MULTIPLY';mx.inputs[1].default_value=[x*1.6 for x in TI[s]];nt.links.new(va.outputs[0],mx.inputs[0]);nt.links.new(mx.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.25 if s==5 else .6 if s in(0,3) else .85;_mats[k]=m
        o.data.materials.clear();o.data.materials.append(_mats[k])
    if not sc.camera:
        sc.world=bpy.data.worlds.new('w');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.5,.6,.75,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.7
        l=bpy.data.lights.new('s','SUN');l.energy=3.5;l.angle=.05;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.9,.1,.6);sc.collection.objects.link(lo)
        cd=bpy.data.cameras.new('c');sc.camera=bpy.data.objects.new('c',cd);sc.collection.objects.link(sc.camera)
    for i,(p,t,f) in enumerate(cams):
        sc.camera.location=p;sc.camera.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();sc.camera.data.lens=f;sc.render.filepath=path%i;sc.render.image_settings.file_format='JPEG';bpy.ops.render.render(write_still=True)
CAMS=[((1.6,-3.2,1.3),(0,0,.9),52),((.35,-.75,1.68),(0,0,1.62),62),((-1.6,3.2,1.3),(0,0,.9),52)]
if __name__=='__main__':
    import time;t=time.time();reset()
    T={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1}
    o,J,K=person(T,dict(sleeve=.75,hair='short'));print(K,[(x.name,len(x.data.polygons)) for x in o],time.time()-t)
    render('/tmp/base/p%d.jpg',o,CAMS);print(time.time()-t)
