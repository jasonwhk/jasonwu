import sys;sys.path.insert(0,'/home/user/make')
from one import *
import json,struct
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import cKDTree
S=512;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../props');os.makedirs(OUT,exist_ok=True)
PH={ # name: folder, which objects, triangles, move (x,y), turn, scale, roughness
 'lampold':('street_lamp_01',lambda n:1,1100,(0,0),0,1.12,.5),
 'bench':('modular_street_seating',lambda n:n in('legs_single','legs_double','seat','seat_back','back_support_r','back_support_l','crossbar','arm_rest_01','arm_rest_02'),1100,(1.16,0),0,1,.7),
 'table':('outdoor_table_chair_set_01',lambda n:1,1500,(.08,.07),0,1,.7),
 'hydrant':('fire_hydrant',lambda n:n.startswith('fire_hydrant') and 'aged' in n,600,None,0,1.05,.6),
 'boxblue':('utility_box_01',lambda n:1,160,(0,0),0,1.05,.7),
 'boxgreen':('utility_box_02',lambda n:1,200,(0,0),0,1.05,.7),
 'board':('standing_chalkboard_01',lambda n:1,700,(0,0),0,.78,.8),
 'can':('metal_trash_can',lambda n:'rust' not in n,500,None,0,.95,.5),
 'pole':('modular_electricity_poles',lambda n:n.startswith('preset_02'),1300,(4.5,0),0,1.4,.9),
 'polet':('modular_electricity_poles',lambda n:n.startswith('preset_03'),1500,(6.5,0),0,1.4,.9)}
def go(name):
    reset();f,pick,tris,mv,rot,sc,ro=PH[name];bpy.ops.import_scene.gltf(filepath='/home/user/make/ph/%s/m.gltf'%f);bpy.context.view_layer.update();O=[]
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH' and pick(o.name):O.append(o)
    for o in O:m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
    for o in list(bpy.context.scene.objects):
        if o not in O:bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in O:o.select_set(True)
    bpy.context.view_layer.objects.active=O[0];bpy.ops.object.join() if len(O)>1 else 0;hi=bpy.context.view_layer.objects.active;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);P=co(hi)
    lo=(P.min(0)+P.max(0))/2
    if name in('hydrant','can'):
        lab=P[:,0]  # the lid or the spare caps may lie beside it: centre on the body
        lo=np.median(P,axis=0)
    c=np.array([lo[0],lo[1],P[:,2].min()]) if mv is None else np.array([-mv[0],-mv[1],P[:,2].min()]);setco(hi,(P-c)*sc)
    l=hi.copy();l.data=hi.data.copy();bpy.context.collection.objects.link(l);k=sum(len(p.vertices)-2 for p in l.data.polygons);mod(l,'WELD',merge_threshold=.0008);mod(l,'DECIMATE',ratio=min(1,tris/k),use_collapse_triangulate=True);apply(l);l.data.materials.clear()
    for u in list(l.data.uv_layers):l.data.uv_layers.remove(u)
    bpy.ops.object.select_all(action='DESELECT');l.select_set(True);bpy.context.view_layer.objects.active=l;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.006);bpy.ops.object.mode_set(mode='OBJECT')
    l.data.shade_auto_smooth(angle=math.radians(40)) if hasattr(l.data,'shade_auto_smooth') else l.data.polygons.foreach_set('use_smooth',[True]*len(l.data.polygons))
    m=bpy.data.materials.new('t');m.use_nodes=True;l.data.materials.append(m);nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=t;hi.select_set(True);l.select_set(True);bpy.context.view_layer.objects.active=l
    s=bpy.context.scene;s.render.engine='CYCLES';s.world=bpy.data.worlds.new('w');s.world.light_settings.distance=.35
    # glass would come out black
    for mm in hi.data.materials:
        b=mm.node_tree.nodes.get('Principled BSDF')
        if b:
            for i in('Transmission Weight','Metallic'):
                for lk in list(b.inputs[i].links):mm.node_tree.links.remove(lk)
                b.inputs[i].default_value=0
            for lk in list(b.inputs['Alpha'].links):mm.node_tree.links.remove(lk)
            b.inputs['Alpha'].default_value=1
    def bk(kind,smp,cs='Non-Color',**k):
        im=bpy.data.images.new(kind,S,S,float_buffer=True);im.colorspace_settings.name='Non-Color';t.image=im;s.cycles.samples=smp;r=.03 if name!='lampold' else .02;bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=r,max_ray_distance=r*2.4,margin=6,use_clear=True,**k);return np.array(im.pixels[:],'f4').reshape(S,S,4)[...,:3]
    C=bk('DIFFUSE',4,pass_filter={'COLOR'});N=bk('NORMAL',4);A=bk('AO',32)[...,0]
    miss=abs(N).sum(2)<.02
    from scipy.ndimage import distance_transform_edt as dt
    j=dt(miss,return_distances=False,return_indices=True);C,N,A=C[j[0],j[1]],N[j[0],j[1]],A[j[0],j[1]]
    np.savez('out/p_%s.npz'%name,C=C,N=N,A=A,**mesh_(l),ro=ro);print(name,'ok',len(l.data.polygons))
def mesh_(l):
    me=l.data;me.calc_loop_triangles();nl=len(me.loops);uv=np.empty(nl*2,'f4');me.uv_layers.active.data.foreach_get('uv',uv);vi=np.empty(nl,'i4');me.loops.foreach_get('vertex_index',vi);tri=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',tri);n=np.array([c.vector[:] for c in me.corner_normals],'f4');return dict(P=co(l)[vi],NN=n,uv=uv.reshape(-1,2),tri=tri)
# ---------- built here: tubes, plates and turned shapes, coloured from a small palette
SW=['#2b2f31','#8d9498','#1f3a2c','#b9bdbf','#0f0f10','#d8d8d4','#7a1f1f','#1f4d7a','#c9a227','#3b3f42','#fff6e0','#5b5e60','#2f6b3f','#d9d9d9','#a33020','#444']
def sw(i):return((i%8+.5)/8,.5*(1-(i//8+.5)/2)*.5)
class B_:
    def __init__(s):s.P=[];s.N=[];s.U=[];s.E=[]
    def tri(s,p,n,u,e=0):
        for a,b,c in zip(p,n,u):s.P.append(a);s.N.append(b);s.U.append(c);s.E.append(e)
    def quad(s,p,n,u,e=0):
        if not isinstance(n,list):n=[n]*4
        if not isinstance(u,list):u=[u]*4
        for i in((0,1,2),(0,2,3)):s.tri([p[k] for k in i],[n[k] for k in i],[u[k] for k in i],e)
    def tube(s,pts,r,c,k=6,cap=True):
        pts=[np.array(p,float) for p in pts];R=r if hasattr(r,'__len__') else [r]*len(pts);rings=[];up=None
        for i,p in enumerate(pts):
            d=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)];d/=np.linalg.norm(d);a=np.cross(d,[0,0,1]) if abs(d[2])<.9 else np.cross(d,[1,0,0]);a/=np.linalg.norm(a)
            if up is not None:a=up-d*(up@d);a/=np.linalg.norm(a)
            up=a;b=np.cross(d,a);rings.append([(p+R[i]*(math.cos(t)*a+math.sin(t)*b),math.cos(t)*a+math.sin(t)*b) for t in np.linspace(0,2*math.pi,k+1)])
        for A,Q in zip(rings,rings[1:]):
            for j in range(k):s.quad([A[j][0],A[j+1][0],Q[j+1][0],Q[j][0]],[A[j][1],A[j+1][1],Q[j+1][1],Q[j][1]],sw(c))
        if cap:
            d=pts[-1]-pts[-2];d/=np.linalg.norm(d);A=rings[-1]
            for j in range(1,k-1):s.tri([A[0][0],A[j][0],A[j+1][0]],[d]*3,[sw(c)]*3)
    def box(s,c,h,col,e=0):
        c=np.array(c,float);h=np.array(h,float)
        for ax in range(3):
            for sg in(-1,1):
                n=np.zeros(3);n[ax]=sg;a=np.zeros(3);a[(ax+1)%3]=h[(ax+1)%3];b=np.zeros(3);b[(ax+2)%3]=h[(ax+2)%3];o=c+n*h;q=[o-a-b,o+a-b,o+a+b,o-a+b];s.quad(q if sg>0 else q[::-1],n,sw(col),e if (ax==2 and sg<0) else 0)
    def out(s,name,ro):
        P=np.array(s.P);N=np.array(s.N);T=np.arange(len(P)).reshape(-1,3);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);bad=(f*N[T].mean(1)).sum(1)<0;T[bad]=T[bad][:,::-1];np.savez('out/p_%s.npz'%name,P=P,NN=N,uv=np.array(s.U),tri=T.ravel(),ro=ro,E=np.array(s.E,float),pal=1);print(name,'ok',len(T))
def ring(c,r,w,k,axis=0):
    return[(c[0],c[1]+r*math.cos(t),c[2]+r*math.sin(t)) for t in np.linspace(0,2*math.pi,k+1)]
def own():
    b=B_();b.tube([(0,0,0),(0,0,.9),(0,0,1.0),(0,0,7.2)],[.095,.095,.075,.05],11,8);b.tube([(0,0,7.2),(0,-.15,7.5),(0,-.6,7.7),(0,-1.2,7.76)],[.05,.045,.04,.04],11,6);b.box((0,-1.55,7.77),(.15,.40,.045),9,1);b.box((0,-1.55,7.83),(.10,.25,.03),9);b.box((.0,-.093,.7),(.04,.008,.13),0);b.out('lamp',.55)
    b=B_()
    k=14;Z=[(.0,.17),(.06,.20),(.62,.215),(.66,.225),(.70,.225),(.72,.20)]
    b.tube([(0,0,z+.12) for z,_ in Z],[r for _,r in Z],2,k);b.tube([(0,0,.84),(0,0,.93),(0,0,1.0)],[.10,.10,.10],4,8);b.tube([(0,0,.98),(0,0,1.0),(0,0,1.05),(0,0,1.07)],[.23,.24,.20,.05],2,k);b.tube([(0,0,0),(0,0,.14)],.04,11,6);
    for a in range(4):t=a*math.pi/2+.4;b.tube([(.2*math.cos(t),.2*math.sin(t),.80),(.2*math.cos(t),.2*math.sin(t),1.0)],.012,2,4)
    b.out('bin',.5)
    b=B_();b.tube([(0,0,0),(0,0,.05),(0,0,.06),(0,0,.80),(0,0,.82),(0,0,.86),(0,0,.90),(0,0,.95),(0,0,.98)],[.085,.085,.055,.05,.065,.065,.045,.05,.02],0,10);b.tube([(0,0,.70),(0,0,.76)],.054,5,10,False);b.out('bollard',.5)
    b=B_();b.tube([(-.38,0,0),(-.38,0,.70),(-.33,0,.79),(-.25,0,.82),(.25,0,.82),(.33,0,.79),(.38,0,.70),(.38,0,0)],.024,3,7);b.out('rack',.35)
    # a bicycle: front to -y
    for nm,col in(('bike',14),('bike2',7)):
        b=B_();R=.335;fr,re=(0,-.52,R+.005),(0,.53,R+.005);bb=(0,.10,.28);se=(0,.27,.74);hd=(0,-.36,.80);hl=(0,-.40,.64)
        for w in(fr,re):
            b.tube(ring(w,R-.018,0,22),.019,4,5,False);b.tube(ring(w,R-.042,0,22),.008,3,4,False);b.tube([(-.05,w[1],w[2]),(.05,w[1],w[2])],.022,1,6)
            for i in range(14):t=i*2*math.pi/14;s_=.028*(1 if i%2 else -1);b.tube([(s_,w[1],w[2]),(0,w[1]+(R-.04)*math.cos(t),w[2]+(R-.04)*math.sin(t))],.0018,3,3,False)
        L=[(bb,hl,.018),(bb,se,.016),(se,hd,.016),(hl,(0,-.345,.86),.019)]
        for a,c,r in L:b.tube([a,c],r,col,6)
        for s in(-1,1):b.tube([(s*.02,bb[1],bb[2]),(s*.055,re[1],re[2])],.009,col,5);b.tube([(s*.015,se[1],se[2]-.03),(s*.055,re[1],re[2])],.008,col,5);b.tube([(s*.045,hl[1],hl[2]),(s*.05,hl[1]-.05,hl[2]-.12),(s*.05,fr[1],fr[2])],.011,col,5);b.tube([(s*.02,-.375,1.0),(s*.17,-.40,1.03),(s*.27,-.30,1.02),(s*.30,-.20,1.0)],.011,1,5);b.tube([(s*.285,-.255,1.01),(s*.302,-.185,.998)],.017,4,6)
        b.tube([se,(0,.30,.90)],.012,1,5);b.box((0,.32,.925),(.075,.12,.028),4);b.tube([(0,-.345,.86),(0,-.37,1.0)],.013,1,5);b.tube([(.03,bb[1]+.09*math.cos(t),bb[2]+.09*math.sin(t)) for t in np.linspace(0,2*math.pi,15)],.006,1,4,False)
        for s in(-1,1):b.tube([(s*.05,bb[1],bb[2]),(s*.06,bb[1]-s*.10,bb[2]-s*.13)],.008,1,4);b.box((s*.10,bb[1]-s*.10,bb[2]-s*.13),(.045,.035,.010),4)
        # mudguards and a carrier
        for w in(fr,re):b.tube([(0,w[1]+(R+.018)*math.cos(t),w[2]+(R+.018)*math.sin(t)) for t in np.linspace(.35 if w is re else .7,2.5 if w is re else 2.75,10)],.014,4 if nm=='bike' else 1,4,False)
        for s in(-1,1):b.tube([(s*.05,.33,.72),(s*.05,.80,.72)],.006,4,4);b.tube([(s*.05,.74,.72),(s*.055,re[1],re[2])],.005,4,4)
        for y in(.42,.55,.68,.79):b.tube([(-.05,y,.722),(.05,y,.722)],.005,4,4)
        b.box((0,-.425,.86),(.03,.025,.03),4);b.box((0,.83,.66),(.03,.012,.02),14);b.out(nm,.4)
    # signs: a post with a plate; pictures lie in the upper half of the palette cell
    for i in range(6):
        b=B_();b.tube([(0,0,0),(0,0,2.75)],.03,1,8);w,h=((.30,.30),(.30,.30),(.30,.30),(.30,.38),(.30,.38),(.30,.30))[i];z=2.42;u0,v0=(i%4)/4,1-(i//4+1)/4;u1,v1=u0+.25,v0+.25;q=[(-w,-.034,z-h),(w,-.034,z-h),(w,-.034,z+h),(-w,-.034,z+h)]
        if i in(0,1,5):
            pts=[(-w*math.cos(t),-.036,z+h*math.sin(t)) for t in np.linspace(0,2*math.pi,25)];uv=[((u0+u1)/2+.125*.97*-math.cos(t),(v0+v1)/2+.125*.97*math.sin(t)) for t in np.linspace(0,2*math.pi,25)];c=((u0+u1)/2,(v0+v1)/2)
            for j in range(24):b.tri([(0,-.036,z),pts[j],pts[j+1]],[(0,-1,0)]*3,[c,uv[j],uv[j+1]]);b.tri([(0,-.032,z),(pts[j][0],-.032,pts[j][2]),(pts[j+1][0],-.032,pts[j+1][2])],[(0,1,0)]*3,[sw(1)]*3)
        else:
            b.quad(q,(0,-1,0),[(u0+.004,v0+.004),(u1-.004,v0+.004),(u1-.004,v1-.004),(u0+.004,v1-.004)]);b.quad([(x,-.030,z_) for x,_,z_ in q],(0,1,0),sw(1))
        b.out('sign%d'%i,.4)
def palette():
    K=4;im=Image.new('RGB',(S*K,S*K),'#888');d=ImageDraw.Draw(im);c=S*K//4;import glob
    fp=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in f and 'Sans' in f and 'Oblique' not in f and 'Italic' not in f];F=lambda s:ImageFont.truetype(fp[0],s) if fp else ImageFont.load_default(s)
    def T(x,y,t,s,col):d.text((x,y),t,font=F(s),fill=col,anchor='mm')
    m=c//2
    # 30, no stopping, parking, speed limit 25, no parking, no entry
    d.ellipse((4,4,c-4,c-4),fill='#c3131b');d.ellipse((c*.13,c*.13,c*.87,c*.87),fill='#f2f2ee');T(m,m,'30',int(c*.46),'#111')
    o=c;d.ellipse((o+4,4,o+c-4,c-4),fill='#c3131b');d.ellipse((o+c*.1,c*.1,o+c*.9,c*.9),fill='#1c4f9c');d.line((o+c*.2,c*.2,o+c*.8,c*.8),fill='#c3131b',width=int(c*.09));d.line((o+c*.8,c*.2,o+c*.2,c*.8),fill='#c3131b',width=int(c*.09))
    o=2*c;d.rectangle((o,0,o+c,c),fill='#f2f2ee');d.rounded_rectangle((o+c*.03,c*.03,o+c*.97,c*.97),c*.08,fill='#1c4f9c');T(o+m,m,'P',int(c*.74),'#fff')
    o=3*c;d.rectangle((o,0,o+c,c),fill='#f2f2ee');d.rectangle((o+c*.04,c*.04,o+c*.96,c*.96),outline='#111',width=int(c*.02));T(o+m,c*.20,'SPEED',int(c*.18),'#111');T(o+m,c*.38,'LIMIT',int(c*.18),'#111');T(o+m,c*.71,'25',int(c*.46),'#111')
    y=c;d.rectangle((0,y,c,y+c),fill='#f2f2ee');T(m,y+c*.2,'NO',int(c*.2),'#c3131b');T(m,y+c*.42,'PARKING',int(c*.17),'#c3131b');T(m,y+c*.64,'ANY TIME',int(c*.15),'#c3131b');d.line((c*.2,y+c*.85,c*.8,y+c*.85),fill='#c3131b',width=int(c*.04))
    o=c;d.ellipse((o+4,y+4,o+c-4,y+c-4),fill='#c3131b');d.rectangle((o+c*.18,y+c*.42,o+c*.82,y+c*.58),fill='#f2f2ee')
    # the palette fills the lowest quarter; the rest stays grey
    for i,h in enumerate(SW):
        x=(i%8)*S*K//8;yy=int(S*K*(1-.25))+(i//8)*S*K//8;d.rectangle((x,yy,x+S*K//8,yy+S*K//8),fill=h)
    return im.resize((S,S),Image.LANCZOS)
def pack():
    names=list(PH);cells={};A=2048;X=4;C=np.zeros((A,A,3));N=np.full((A,A,3),.5);N[...,2]=1;H={};buf=b''
    def put(a):
        nonlocal buf
        while len(buf)%4:buf+=b'\0'
        o=len(buf);buf+=a.tobytes();return[o,int(a.size)]
    pal=np.asarray(palette()).astype(float)/255;C[A-S:,A-S:]=pal;Image.fromarray((pal*255).astype('u1')).save('/tmp/base/pal.png')
    for i,n in enumerate(names+['lamp','bin','bollard','rack','bike','bike2']+['sign%d'%k for k in range(6)]):
        d=np.load('out/p_%s.npz'%n);own_='pal' in d
        if own_:ox=oy=A-S
        else:
            oy,ox=divmod(i,X);ox*=S;oy*=S;g=np.clip(d['C'],0,1)**(1/2.2);C[oy:oy+S,ox:ox+S]=g[::-1];q=d['N'].copy();q[...,2]=np.clip(d['A'],0,1);N[oy:oy+S,ox:ox+S]=q[::-1]
        P,NN,U,T=d['P'],d['NN'],d['uv'],d['tri'];E=d['E'] if 'E' in d else np.zeros(len(P))
        if n=='lampold':r=np.hypot(P[:,0],P[:,1]);z=P[:,2]/1.12;E=((z>3.12)&(z<3.52)).astype(float)
        key=np.c_[np.round(P*2e4),np.round(NN*60),np.round(U*8192),E].astype('i8');_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P,NN,U,E=P[ix],NN[ix],U[ix],E[ix];T=inv[T]
        g3=lambda v:np.c_[-v[:,0],v[:,2],v[:,1]];n8=np.clip(np.round(g3(NN)*127),-127,127).astype('i1')
        H[n]=dict(p=put(g3(P).astype('<f4')),n=put(np.c_[n8,np.clip(E*127,0,127).astype('i1')]),u=put(np.round(np.c_[(ox+U[:,0]*S)/A,1-(oy+(1-U[:,1])*S)/A]*65535).clip(0,65535).astype('<u2')),t=put(T.astype('<u2')),r=float(d['ro']));print(n,len(P),len(T)//3,g3(P).min(0).round(2),g3(P).max(0).round(2))
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(OUT+'/props.bin','wb').write(struct.pack('<I',len(h))+h+buf)
    for a,nm in((C,'c'),(N,'n')):im=Image.fromarray((a*255+.5).clip(0,255).astype('u1'));im.save(OUT+'/props-%s.jpg'%nm,quality=87,subsampling=0);im.resize((A//2,A//2),Image.LANCZOS).save(OUT+'/props-%s-s.jpg'%nm,quality=86,subsampling=0)
if __name__=='__main__':
    a=sys.argv[1]
    if a=='own':own()
    elif a=='pack':pack()
    else:go(a)
