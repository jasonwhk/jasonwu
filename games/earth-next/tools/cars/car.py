import sys;sys.path.insert(0,'/home/user/make')
from one import *
from scipy.interpolate import PchipInterpolator as PC
KIND=dict(
 coupe=dict(L=4.6,W=.955,zt=[(-2.30,.50),(-2.20,.615),(-1.85,.70),(-1.3,.79),(-.88,.845),(-.66,.88),(.14,1.20),(.45,1.238),(.85,1.205),(1.35,1.07),(1.80,.945),(2.12,.915),(2.24,.905),(2.30,.74)],zb=[(-2.2,.68),(-1,.80),(.5,.845),(1.4,.90),(2.2,.90)],ax=(-1.36,1.33),r=.345,tum=.40,cowl=-.70,rf=.14,rr=.86,rb=1.78,B=9,C=1.10,doors=(-.66,.60,.98),z0=.15,coupe=1),
 hatch=dict(L=4.05,W=.925,zt=[(-2.03,.62),(-1.93,.75),(-1.6,.84),(-1.15,.93),(-.88,.985),(-.12,1.405),(.35,1.475),(1.0,1.445),(1.5,1.345),(1.80,1.08),(1.95,.96),(2.03,.80)],zb=[(-2,.80),(-.9,.90),(1,.965),(2,1.0)],ax=(-1.225,1.285),r=.345,tum=.30,cowl=-.92,rf=-.10,rr=1.42,rb=1.83,B=.16,C=1.12,doors=(-.80,.20,1.02),z0=.20),
 sedan=dict(L=4.7,W=.93,zt=[(-2.35,.60),(-2.24,.73),(-1.9,.82),(-1.35,.905),(-1.02,.955),(-.20,1.365),(.25,1.435),(.72,1.405),(1.05,1.31),(1.62,1.06),(1.95,1.03),(2.25,1.0),(2.35,.82)],zb=[(-2.3,.78),(-1,.885),(1,.945),(2.3,.965)],ax=(-1.55,1.61),r=.345,tum=.34,cowl=-1.06,rf=-.20,rr=.82,rb=1.60,B=.10,C=1.10,doors=(-.92,.14,1.10),z0=.19),
 suv=dict(L=4.55,W=.955,zt=[(-2.27,.74),(-2.17,.90),(-1.85,.985),(-1.3,1.05),(-1.0,1.10),(-.32,1.555),(.2,1.655),(1.2,1.635),(1.66,1.56),(1.96,1.18),(2.18,1.04),(2.27,.86)],zb=[(-2.2,.95),(-1,1.03),(1,1.085),(2.2,1.12)],ax=(-1.475,1.535),r=.365,tum=.26,cowl=-1.04,rf=-.30,rr=1.60,rb=1.98,B=.10,C=1.14,doors=(-.90,.13,1.08),z0=.27,clad=1),
 super=dict(L=4.56,W=.975,zt=[(-2.28,.47),(-2.20,.555),(-1.85,.640),(-1.42,.715),(-1.05,.775),(-.86,.815),(-.10,1.085),(.18,1.135),(.50,1.115),(1.0,1.01),(1.55,.90),(1.95,.858),(2.18,.862),(2.28,.78)],zb=[(-2.2,.58),(-1.2,.70),(-.6,.765),(.4,.82),(1.3,.85),(2.2,.845)],ax=(-1.42,1.32),r=.345,tum=.62,cowl=-.92,rf=-.06,rr=.60,rb=1.62,B=9,C=1.10,doors=(-.80,.42,.98),z0=.125,fine=1,nose=.30,hip=(.045,.030),fen=[(-1.42,.085,.42,.74,.17),(1.36,.050,.55,.76,.20)],
  cuts=[((.665,-2.10,.300),(.36,.50,.17),(0,0,-.20),.045),((0,-2.26,.215),(.74,.30,.055),(0,0,0),.02),((1.045,.80,.560),(.30,.62,.25),(.10,0,-.27),.05),((0,2.30,.665),(1.62,.34,.170),(0,0,0),.035),((0,2.20,.205),(1.24,.70,.26),(-.22,0,0),.05)]),
 open=dict(L=4.16,W=.815,zt=[(-2.08,.62),(-2.0,.725),(-1.7,.80),(-1.2,.862),(-.72,.900),(-.45,.905),(.3,.885),(.75,.885),(1.2,.850),(1.6,.775),(1.95,.655),(2.08,.54)],zb=[(-2.08,.56),(-1.3,.70),(-.6,.765),(.1,.765),(.8,.775),(1.5,.715),(2.08,.55)],ax=(-1.30,1.18),r=.33,tum=.5,cowl=-.70,rf=-.1,rr=9,rb=9,B=9,C=1.1,doors=(-.52,.34,.98),z0=.21,fine=1,open=1,nose=.13,hip=(.012,.010),fen=[(-1.45,.085,.60,.59,.14),(1.12,.060,.55,.61,.16)],
  cuts=[((0,-2.12,.50),(.66,.34,.215),(.0,0,0),.10),((0,.10,.81),(1.24,1.28,1.06),(0,0,0),.10)]),
 van=dict(L=5.3,W=.99,zt=[(-2.65,.70),(-2.53,.95),(-2.2,1.08),(-1.92,1.17),(-1.12,1.98),(-.7,2.22),(0,2.29),(2.4,2.29),(2.6,2.25),(2.65,2.05)],zb=[(-2.6,1.02),(-1.5,1.16),(2.6,1.18)],ax=(-1.72,1.60),r=.345,tum=.09,cowl=-1.95,rf=-1.08,rr=9,rb=9,B=-.62,C=9,doors=(-1.60,-.52,9),z0=.24,van=1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def body(q):
    L,W=q['L'],q['W'];zt=PC(*zip(*q['zt']));zb_=PC(*zip(*q['zb']));zb=lambda y:np.minimum(zb_(np.clip(y,-L/2,L/2)),zt(y)-.035);N=110;S=[]
    ys=np.linspace(-L/2,L/2,N)
    for y in ys:
        e=abs(y)/(L/2);w=W*(1-.10*e**5-.015*e**2);T=float(zt(y));b=float(zb(y));z0=q['z0']+.10*e**8*.8;wt=max(.3,w*.965-q['tum']*max(0,T-b));h=T-b
        hp=q.get('hip',(.022,.0132));w=w+(1.*(hp[0]*math.exp(-((y-q['ax'][1])/.42)**2)+hp[1]*math.exp(-((y-q['ax'][0])/.40)**2)) if q.get('coupe') or q.get('fine') else 0);P=[(0,z0),(w*.6,z0),(w*.90,z0+.01),(w*.955,z0+.06),(w*.99,z0+.20),(w,min(b-.05,.60)),(w*.985,b-.03),(w*.965,b)]
        if h>.12:P+=[(w*.955,b+.02),(wt+(w*.955-wt)*.5,b+h*.5),(wt+.012,T-.10),(wt-.03,T-.035),(wt-.12,T-.006),(wt*.5,T+.012),(0,T+.018)]
        else:P+=[(w*.945,b+h*.3),(w*.90,b+h*.62),(w*.80,b+h*.85),(w*.70,b+h*.95),(w*.55,T+.004),(w*.3,T+.014),(0,T+.018)]
        P=np.array(P);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))+np.arange(1,len(P))*1e-5];t=np.linspace(0,1,56);
        # evenly spaced along the outline, with the corners kept
        s=np.interp(t,np.linspace(0,1,len(P)),d);S.append(np.c_[PC(d,P[:,0])(s),PC(d,P[:,1])(s)])
    S=np.array(S);V=[];F=[];M=S.shape[1];R=2*M-2
    for i,y in enumerate(ys):
        r=np.r_[S[i],S[i][-2:0:-1]*[-1,1]]
        x,z=r[:,0],r[:,1];e0=np.exp(-(y+L/2)/.35);e1=np.exp(-(L/2-y)/.35);yy=y+e0*(q.get('nose',.17)*(abs(x)/W)**2.6+.35*np.clip(z-.52,0,1)**2+.30*np.clip(.40-z,0,1))-e1*(.10*(abs(x)/W)**3+(.10 if q.get('van') else .30 if q.get('coupe') or q.get('fine') else .42)*np.clip(z-.62,0,1)**2+.25*np.clip(.42-z,0,1))
        # screens bow across the car
        yy=yy+np.where((z>zb(y)+.05)&(abs(y)<L/2-.2),(.10*(abs(x)/W)**2)*(1 if y<0 else -.6)*(abs(np.gradient(zt(ys),ys)[i])>.12),0)
        # wings swell over the wheels; an old body tucks in below its waist
        for fy,fh,sy,fx,sx in q.get('fen',()):z=z+fh*math.exp(-((y-fy)/sy)**2)*np.exp(-((abs(x)-fx*W/.975)/sx)**2)*np.clip((z-.45)/.2,0,1)
        if q.get('fine') and not q.get('open'):x=x-np.sign(x)*(.040*np.exp(-((z-.47-.05*(y+.9))/.13)**2)*np.clip((y+1.05)/.5,0,1)*np.clip((.72-y)/.35,0,1)+.05*np.clip((.42-z)/.3,0,1)*np.clip((y-1.8)/.4,0,1))*(abs(x)>.5)
        if q.get('open'):z=z-.028*math.exp(-((y-.02)/.42)**4)*np.clip((z-.6)/.1,0,1);x=x*(1-.10*np.clip((.52-z)/.32,0,1)**1.5-.05*np.clip((z-.62)/.25,0,1)**2)
        V+=list(np.c_[x,yy,z])
    for i in range(N-1):
        for j in range(R):F.append((i*R+j,i*R+(j+1)%R,(i+1)*R+(j+1)%R,(i+1)*R+j))
    V=np.array(V)
    for i,fl in((0,1),(N-1,0)):
        # close the ends with rings that shrink to the middle
        ring=[i*R+j for j in range(R)];c=V[ring].mean(0);prev=ring
        for k in(.8,.55,.3):
            b=len(V);q_=V[ring]*k+c*(1-k);q_[:,1]=np.where(True,V[ring][:,1].min() if i==0 else V[ring][:,1].max(),0)*(1-k)+V[ring][:,1]*k;V=np.r_[V,q_];nw=list(range(b,b+R))
            for j in range(R):F.append((prev[j],prev[(j+1)%R],nw[(j+1)%R],nw[j]) if fl==0 else (nw[j],nw[(j+1)%R],prev[(j+1)%R],prev[j]))
            prev=nw
        F.append(tuple(prev) if fl==0 else tuple(prev[::-1]))
    me=bpy.data.meshes.new('b');me.from_pydata(V.tolist(),[],F);me.validate();o=bpy.data.objects.new('body',me);bpy.context.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    def cyl(x,y,z,r,d):
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=64,location=(x,y,z),rotation=(0,math.pi/2,0));return bpy.context.object
    ad=[]
    def ball(p,s,rot=(0,0,0)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1,location=p,rotation=rot,scale=s);ad.append(bpy.context.object)
    def box(p,s,bv=.02):
        bpy.ops.mesh.primitive_cube_add(size=1,location=p,scale=s);b=bpy.context.object;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);mod(b,'BEVEL',width=bv,segments=3);apply(b);ad.append(b)
    my=q['cowl']+ (.42 if not q.get('van') else .62);mz=float(zb(my))+.10+(.10 if q.get('van') else 0)
    for s in(()if q.get('fine') else(-1,1)):
        ball((s*(W+.075),my,mz),(.105,.065,.075+(.06 if q.get('van') else 0)));box((s*(W-.02),my+.01,mz-.05),(.16,.05,.03),.008)
        if q.get('clad'):box((s*(W-.24),.55,float(zt(.55))-.028),(.035,1.8,.05),.012)
    if q.get('coupe'):box((0,L/2-.10,float(zt(L/2-.12))+.012),(1.30,.13,.022),.010)
    elif not q.get('van') and not q.get('fine') and q['rb']<9 and q['L']<4.6:box((0,q['rr']+.05,float(zt(q['rr']+.0))-.004),(1.16,.24,.03),.012)
    mod(o,'REMESH',mode='VOXEL',voxel_size=.014,use_smooth_shade=True)
    for a in ad:m=o.modifiers.new('u','BOOLEAN');m.operation='UNION';m.object=a;o.modifiers.move(len(o.modifiers)-1,0)
    apply(o)
    for a in ad:bpy.data.objects.remove(a)
    mod(o,'SMOOTH',factor=.5,iterations=5);apply(o)
    cs=[]
    for y in q['ax']:
        for s in(-1,1):c=cyl(s*(W-.02),y,q['r'],q['r']+.055,.62);cs.append(c);m=o.modifiers.new('d','BOOLEAN');m.operation='DIFFERENCE';m.object=c
    for p,sz,rt,bv in q.get('cuts',()):
        for s in((1,-1) if p[0] else (1,)):
            bpy.ops.mesh.primitive_cube_add(size=1,location=(s*p[0],p[1],p[2]),rotation=(rt[0],s*rt[1],s*rt[2]),scale=sz);c=bpy.context.object;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);mod(c,'BEVEL',width=bv,segments=5);apply(c);cs.append(c);m=o.modifiers.new('d','BOOLEAN');m.operation='DIFFERENCE';m.object=c
    apply(o)
    for c in cs:bpy.data.objects.remove(c)
    mod(o,'REMESH',mode='VOXEL',voxel_size=.0075 if q.get('coupe') or q.get('fine') else .011,use_smooth_shade=True);apply(o);mod(o,'SMOOTH',factor=.5,iterations=2);apply(o);o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o,zt,zb
def bakecar(name,S=1024,tris=3000,far=600):
    q=KIND[name];o,zt,zb=body(q);print(name,len(o.data.polygons))
    lo=o.copy();lo.data=o.data.copy();bpy.context.collection.objects.link(lo);lo.name='low';mod(lo,'DECIMATE',ratio=tris/(2*len(lo.data.polygons)));apply(lo);sm_=lo.data.polygons;sm_.foreach_set('use_smooth',[True]*len(sm_))
    bpy.ops.object.select_all(action='DESELECT');lo.select_set(True);bpy.context.view_layer.objects.active=lo
    # half the car is enough: the other side is its mirror image
    bm=bmesh.new();bm.from_mesh(lo.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(1,0,0),clear_inner=True);bmesh.ops.triangulate(bm,faces=bm.faces);bmesh.ops.dissolve_degenerate(bm,dist=.002,edges=bm.edges[:]);bmesh.ops.triangulate(bm,faces=bm.faces);
    if q.get('fine'):
        # the lining of the wheel arches gets a place of its own in the picture, or it shares one with the wing in front of it
        well=[f for f in bm.faces if (lambda c:c.x<q['W']-.17 and any(math.hypot(c.y-y,c.z-q['r'])<q['r']+.075 for y in q['ax']))(f.calc_center_median())];bmesh.ops.split(bm,geom=well)
    bm.to_mesh(lo.data);bm.free()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
    m=bpy.data.materials.new('t');m.use_nodes=True;lo.data.materials.clear();lo.data.materials.append(m);nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=t
    m2=bpy.data.materials.new('h');m2.use_nodes=True;o.data.materials.clear();o.data.materials.append(m2)
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,.0));g=bpy.context.object;bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo;sc=bpy.context.scene;sc.render.engine='CYCLES'
    if not sc.world:sc.world=bpy.data.worlds.new('w')
    sc.world.light_settings.distance=.8
    def go(kind,smp,**k):
        im=bpy.data.images.new(kind,S,S,float_buffer=True);im.colorspace_settings.name='Non-Color';t.image=im;sc.cycles.samples=smp;lo.hide_render=kind=='AO' and False;bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.05,max_ray_distance=.12,margin=8,margin_type='EXTEND',use_clear=True,**k);return np.array(im.pixels[:],'f4').reshape(S,S,4)[...,:3]
    pos=go('POSITION',1);nob=go('NORMAL',2,normal_space='OBJECT');ntan=go('NORMAL',2);ao=go('AO',32)
    me=lo.data;me.calc_loop_triangles();nl=len(me.loops);uv=np.empty(nl*2,'f4');me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);vi=np.empty(nl,'i4');me.loops.foreach_get('vertex_index',vi);tri=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',tri)
    P=co(lo)
    from scipy.spatial import cKDTree
    HP,HN=co(o),nor(o);j=cKDTree(HP).query(P,k=6)[1];N0=nor(lo);w_=np.einsum('ijk,ik->ij',HN[j],N0)>.3;N=(HN[j]*w_[...,None]).sum(1);N=np.where(np.linalg.norm(N,axis=1)[:,None]>.1,N,N0);N[abs(P[:,0])<1e-4,0]=0;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;ys=np.linspace(-3,3,601)
    np.savez('/home/user/make/out/%s.npz'%name,pos=pos,nob=nob,ntan=ntan,ao=ao,P=P,N=N,uv=uv,vi=vi,tri=tri,ys=ys,zt=zt(np.clip(ys,-q['L']/2,q['L']/2)),zb=zb(np.clip(ys,-q['L']/2,q['L']/2)))
def hollow(q,p,grow=.006):
    f=np.full(p.shape[:-1],9.)
    for c,sz,rt,bv in q.get('cuts',()):
        from mathutils import Euler
        Rm=np.array(Euler(rt).to_matrix());l=(np.stack([abs(p[...,0]),p[...,1],p[...,2]],-1)-np.array(c))@Rm;f=np.minimum(f,(abs(l)-np.array(sz)/2).max(-1)-grow)
    return f
if __name__=='__main__':
    reset();bakecar(sys.argv[1],*((2048,10000) if sys.argv[1] in('coupe','super','open') else ()))

