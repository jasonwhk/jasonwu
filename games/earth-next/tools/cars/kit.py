# Parts of solid material (metal, rubber, leather, paint) for vehicles: built in game axes (x right, y up, z back),
# colour, polish and shade per corner instead of pictures. save() writes what kit.js reads.
import bpy,bmesh,numpy as np,math,json,struct
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
pi=math.pi
# colour, roughness, metal, paint, extra (0.15 leather, 0.3 cloth, 0.45 rubber, 1 white lamp, .8 red lamp)
MAT=dict(paint=((1,1,1),.20,0,1,0),rubber=((.022,.021,.022),.82,0,0,.45),black=((.022,.022,.024),.38,.1,0,0),matt=((.02,.02,.021),.7,0,0,0),steel=((.58,.58,.60),.27,1,0,0),chrome=((.78,.78,.80),.07,1,0,0),alu=((.42,.42,.44),.42,1,0,0),cast=((.16,.16,.17),.5,.8,0,0),dark=((.045,.045,.05),.48,.7,0,0),
 pipe=((.62,.56,.48),.16,1,0,0),gold=((.62,.40,.13),.3,1,0,0),disc=((.36,.355,.35),.25,1,0,0),seat=((.16,.062,.028),.5,0,0,.15),leather=((.034,.030,.031),.44,0,0,.15),tan=((.20,.10,.045),.55,0,0,.15),denim=((.035,.055,.105),.9,0,0,.3),boot=((.045,.026,.017),.42,0,0,.15),sole=((.03,.027,.025),.85,0,0,0),
 visor=((.012,.014,.02),.04,.6,0,0),glass=((.05,.055,.06),.03,.3,0,0),reflector=((.8,.8,.82),.1,1,0,0),white=((.85,.85,.83),.4,0,0,0),lamp=((1,.95,.86),.15,0,0,1),red=((.5,.008,.012),.12,0,0,.8),amber=((.75,.25,.02),.15,0,0,0),orange=((.8,.18,.03),.4,0,0,0),carpet=((.05,.03,.022),.95,0,0,.3),wood=((.16,.06,.02),.18,0,0,0),dial=((.012,.012,.013),.25,0,0,0),whitewall=((.70,.69,.65),.7,0,0,0),plate=((.8,.8,.77),.4,0,0,0))
G={}   # group -> [(object, material, tint function)]
def reset():bpy.ops.wm.read_factory_settings(use_empty=True);G.clear()
def mesh(V,F,smooth=True):
    me=bpy.data.meshes.new('m');me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]);o=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(o);me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons));return o
def co(o):a=np.empty(len(o.data.vertices)*3,'f4');o.data.vertices.foreach_get('co',a);return a.reshape(-1,3).astype(float)
def setco(o,a):o.data.vertices.foreach_set('co',np.asarray(a,'f4').ravel());o.data.update();return o
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items():setattr(m,a,b)
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg);o.modifiers.clear();old=o.data;o.data=me;bpy.data.meshes.remove(old);return o
def smooth(o):o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def move(o,p=(0,0,0),rot=None,s=None):
    P=co(o)
    if s is not None:P=P*np.array(s)
    if rot is not None:P=P@np.array(rot).T
    return setco(o,P+np.array(p))
def R(ax,a):return np.array(Matrix.Rotation(a,3,ax))
def frame(d,up=(0,1,0)):
    # columns: side, up, along d
    d=np.array(d,float);d/=np.linalg.norm(d);u=np.array(up,float)
    if abs(d@u)>.98:u=np.array([0,0,1.])
    s=np.cross(u,d);s/=np.linalg.norm(s);return np.c_[s,np.cross(d,s),d]
def grid(P,cu=False,cv=False,caps=False):
    # P[i][j] points -> quads; cu: closed in i, cv: closed in j
    P=np.asarray(P,float);n,m=P.shape[:2];F=[]
    for i in range(n if cu else n-1):
        for j in range(m if cv else m-1):a,b=(i+1)%n,(j+1)%m;F.append((i*m+j,i*m+b,a*m+b,a*m+j))
    V=P.reshape(-1,3)
    if caps:F+=[tuple(range(m))[::-1],tuple((n-1)*m+j for j in range(m))]
    o=mesh(V,F);fix(o);return o
def fix(o):bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
def spline(P,n):
    from scipy.interpolate import CubicSpline
    P=np.array(P,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];return CubicSpline(t,P)(np.linspace(0,t[-1],n))
def tube(P,r,n=10,k=24,caps=True,straight=False):
    P=np.array(P,float) if straight else spline(P,k);r=np.broadcast_to(np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(np.atleast_1d(r))),np.atleast_1d(r)),len(P));T=np.gradient(P,axis=0);F=frame(T[0]);s=F[:,0];Q=[]
    for i,p in enumerate(P):
        d=T[i]/np.linalg.norm(T[i]);s=s-d*(s@d);s/=np.linalg.norm(s);u=np.cross(d,s);a=np.arange(n)/n*2*pi;Q.append(p+r[i]*(np.outer(np.cos(a),s)+np.outer(np.sin(a),u)))
    return grid(Q,cv=True,caps=caps)
def bar(a,b,r,r2=None,n=12):return tube([a,b],[r,r if r2 is None else r2],n,straight=True)
def lathe(prof,at=(0,0,0),axis=(1,0,0),n=32,arc=None,phase=0,wave=None):
    # profile (radius, along the axis)
    F=frame(axis);Q=[]
    for i in range(n):
        a=phase+(i/n*2*pi if arc is None else arc*i/(n-1));e=np.cos(a)*F[:,0]+np.sin(a)*F[:,1];Q.append([np.array(at)+e*(r if wave is None else r+wave(a,r,h))+F[:,2]*h for r,h in prof])
    o=grid(Q,cu=arc is None);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
def box(p,s,bev=.004,seg=2,rot=None):
    x,y,z=np.array(s)/2;V=[(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)];o=mesh(V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
    if bev:mod(o,'BEVEL',width=bev,segments=seg)
    smooth(o);return move(o,p,rot)
def ball(p,s,n=24,rot=None):
    s=np.broadcast_to(s,3);return move(lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,n//2+1)],n=n),p,rot,s)
def bolt(p,d,r=.006,h=.005):return lathe([(0,h),(r*.55,h),(r*.6,h*.4),(r*.62,h),(r*.9,h),(r,h*.8),(r,0)],p,d,6)
def loft(S,n=32,p=2.3):
    # S: [z, half width, half height, middle height, (power), (x)]
    Q=[]
    for s in S:
        z,w,h,y=s[:4];e=2/(s[4] if len(s)>4 else p);a=np.arange(n)/n*2*pi;c,q=np.cos(a),np.sin(a);Q.append(np.c_[np.sign(c)*abs(c)**e*w+(s[5] if len(s)>5 else 0),y+np.sign(q)*abs(q)**e*h,np.full(n,z)])
    return grid(Q,cv=True,caps=True)
def loftn(S,k=30,**a):
    from scipy.interpolate import PchipInterpolator as PC
    S=np.array(S,float);t=np.linspace(0,1,len(S));q=np.linspace(0,1,k);return loft(PC(t,S)(q),**a)
def mirror(o):
    q=mesh(co(o)*[-1,1,1],[tuple(p.vertices)[::-1] for p in o.data.polygons]);return q
def add(g,m,*o,tint=None,both=False,tris=None,sharp=38):
    for x in o:
        if tris and len(x.data.polygons):
            n=sum(len(p.vertices)-2 for p in x.data.polygons)
            if n>tris:mod(x,'DECIMATE',ratio=tris/n);smooth(x)
        G.setdefault(g,[]).append((x,m,tint,sharp))
        if both:G[g].append((mirror(x),m,tint,sharp))
    return o[0]
def text(s,size,depth=.001,font=None):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.extrude=depth;c.align_x='CENTER';c.align_y='CENTER';c.resolution_u=3
    if font:c.font=bpy.data.fonts.load(font)
    o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg);bpy.data.objects.remove(o);q=bpy.data.objects.new('t',me);bpy.context.collection.objects.link(q);return q
def lay(o,f):
    # wrap a flat thing (x, y) onto a surface: f(x,y) -> point, normal
    P=co(o);return setco(o,[np.array(f(x,y)[0])+np.array(f(x,y)[1])*z for x,y,z in P])
def corners(o,sharp):
    me=o.data;me.set_sharp_from_angle(angle=math.radians(sharp));me.calc_loop_triangles();n=len(me.loops);N=np.empty(n*3,'f4');me.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3);vi=np.empty(n,'i4');me.loops.foreach_get('vertex_index',vi);t=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',t);P=co(o);
    key=np.c_[vi,np.round(N*60).astype(int)];_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);T=inv.ravel()[t].reshape(-1,3);return P[vi[ix]],N[ix],T
def thin(keep,least=160):
    for L in G.values():
        for i,(o,m,t,s) in enumerate(L):
            n=sum(len(p.vertices)-2 for p in o.data.polygons)
            if n>least and m!='disc':mod(o,'DECIMATE',ratio=max(keep,least/n));smooth(o)
def collect():
    out={}
    for g,L in G.items():
        PP,NN,TT,CC,XX=[],[],[],[],[];k=0
        for o,m,tint,sharp in L:
            P,N,T=corners(o,sharp);a=P[T];ok=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-9;T=T[ok];c,r,me,pa,ex=MAT[m];C=np.tile(np.array(c,float),(len(P),1));X=np.tile(np.array([r,me,pa,ex],float),(len(P),1))
            if tint:tint(P,N,C,X)
            PP.append(P);NN.append(N);CC.append(C);XX.append(X);TT.append(T+k);k+=len(P)
        out[g]=[np.concatenate(q) for q in(PP,NN,TT,CC,XX)]
    return out
def shade(out,where={},rays=40,far=.55,ground=True,skip=(),obst=()):
    # how much sky each corner sees, with all groups in place; where: group -> offset
    rng=np.random.default_rng(1);V=[];F=[];k=0
    for g,(P,N,T,C,X) in out.items():
        if g in skip:continue
        V.append(P+np.array(where.get(g,(0,0,0))));F.append(T+k);k+=len(P)
    V=np.concatenate(V);F=np.concatenate(F);B=BVHTree.FromPolygons(V.tolist(),F.tolist(),epsilon=0)
    for g,q in out.items():
        if g in obst:continue
        P=q[0]+np.array(where.get(g,(0,0,0)));N=q[1];key=np.round(np.c_[P*400,N*4]).astype(int);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);A=np.zeros(len(ix))
        d=rng.normal(size=(rays,3));d/=np.linalg.norm(d,axis=1)[:,None]
        for i,j in enumerate(ix):
            n=N[j];p=Vector(P[j]+n*.003);D=d+n*1.001;D/=np.linalg.norm(D,axis=1)[:,None];s=0
            for v in D:
                h=B.ray_cast(p,Vector(v),far)[3]
                w=1. if h is None else min(1.,(h/far))**.8*.6
                if ground and v[1]<0:w*=.55
                s+=w
            A[i]=s/rays
        q.append(np.clip(A[inv.ravel()]*1.12,0,1))
    return out
def save(path,out,meta={}):
    H={'meta':meta};buf=b''
    def put(a):
        nonlocal buf
        buf+=b'\0'*(-len(buf)%4);o=len(buf);buf+=a.tobytes();return[o,int(a.size)]
    for g,(P,N,T,C,X,A) in out.items():
        lo,hi=P.min(0),P.max(0);assert len(P)<65536,(g,len(P))
        H[g]=dict(lo=lo.round(5).tolist(),d=(hi-lo).round(5).tolist(),p=put(np.round((P-lo)/np.maximum(hi-lo,1e-6)*65535).astype('<u2')),n=put(np.c_[np.clip(np.round(N*127),-127,127),np.zeros(len(N))].astype('i1')),c=put(np.round(np.c_[np.sqrt(C.clip(0,1)),A]*255).astype('u1')),x=put(np.round(X.clip(0,1)*255).astype('u1')),t=put(T.astype('<u2')));print(g,'verts',len(P),'tris',len(T))
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(path,'wb').write(struct.pack('<I',len(h))+h+buf);print(path,len(buf)//1024,'KB',sum(len(q[2]) for q in out.values()),'tris')
def look(out,path,cams,paint=(.55,.012,.05),where={},size=(900,640),smp=24):
    sc=bpy.context.scene
    for o in list(bpy.data.objects):o.hide_render=True
    m=bpy.data.materials.new('k');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    a=nt.nodes.new('ShaderNodeAttribute');a.attribute_name='C';nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
    x=nt.nodes.new('ShaderNodeAttribute');x.attribute_name='X';s=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(x.outputs['Color'],s.inputs[0]);nt.links.new(s.outputs[0],b.inputs['Roughness']);nt.links.new(s.outputs[1],b.inputs['Metallic'])
    for g,q in out.items():
        P,N,T,C,X=q[:5];A=q[5] if len(q)>5 else np.ones(len(P));me=bpy.data.meshes.new(g);me.from_pydata((P+np.array(where.get(g,(0,0,0)))).tolist(),[],T.tolist());me.polygons.foreach_set('use_smooth',[True]*len(T));pa=X[:,2:3];c=(C*(1-pa)+C*np.array(paint)*pa)*(.45+.55*A[:,None])
        for nm,v in(('C',c),('X',np.c_[X[:,0],X[:,1],X[:,3]])):t=me.color_attributes.new(nm,'FLOAT_COLOR','POINT');t.data.foreach_set('color',np.c_[v,np.ones(len(v))].astype('f4').ravel())
        me.materials.append(m);me.normals_split_custom_set_from_vertices(N.tolist());o=bpy.data.objects.new(g,me);sc.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=60,rotation=(-pi/2,0,0));f=bpy.context.object;fm=bpy.data.materials.new('f');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.155,.15,1);f.data.materials.append(fm)
    w=sc.world=bpy.data.worlds.new('w');w.use_nodes=True;nt=w.node_tree;tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs['Y'],rp.inputs[0]);e=rp.color_ramp.elements;e[0].color=(.12,.11,.10,1);e[1].color=(.35,.55,.95,1);k=e.new(.02);k.color=(.14,.12,.11,1);k=e.new(.12);k.color=(.95,.93,.9,1);nt.links.new(rp.outputs[0],nt.nodes['Background'].inputs[0])
    l=bpy.data.lights.new('s','SUN');l.energy=3.4;l.angle=.03;lo=bpy.data.objects.new('s',l);lo.rotation_euler=Vector((.55,-1,.45)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(lo)
    cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);sc.collection.objects.link(cam);sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=smp;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=size;sc.render.image_settings.file_format='JPEG';sc.view_settings.view_transform='AgX'
    for i,(p,t,fl) in enumerate(cams):
        z=(Vector(p)-Vector(t)).normalized();xx=Vector((0,1,0)).cross(z).normalized();cam.matrix_world=Matrix((xx,z.cross(xx),z)).transposed().to_4x4();cam.location=p;cd.lens=fl;sc.render.filepath=path%i;bpy.ops.render.render(write_still=True)
