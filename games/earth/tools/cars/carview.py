import sys;sys.path.insert(0,'/home/user/make')
from one import *
import tempfile
reset();K=sys.argv[1].split(',');sc=bpy.context.scene
import os;W=os.path.exists('out/wheel.npz')
def im(a,n,cs):
    S=a.shape[0];i=bpy.data.images.new(n,S,S,float_buffer=True);i.colorspace_settings.name=cs;b=np.ones((S,S,4),'f4');b[...,:3]=a if a.ndim==3 else a[...,None];i.pixels.foreach_set(b.ravel());i.pack();return i
def mesh(name,d,t,paint):
    n=len(d['tri'])//3;me=bpy.data.meshes.new(name);vi=d['vi'][d['tri']];me.from_pydata(d['P'].tolist(),[],vi.reshape(-1,3).tolist());uvl=me.uv_layers.new();uvl.data.foreach_set('uv',d['uv'][d['tri']].astype('f4').ravel());me.polygons.foreach_set('use_smooth',[True]*n)
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    col=t['C']*(1-t['M'][...,None])+np.array(paint)*t['M'][...,None];col=col*(.35+.65*t['ao'][...,None])
    def nd(a,n,cs):x=nt.nodes.new('ShaderNodeTexImage');x.image=im(a,name+n,cs);return x
    nt.links.new(nd(col,'c','Non-Color').outputs[0],b.inputs['Base Color']);nt.links.new(nd(t['R'],'r','Non-Color').outputs[0],b.inputs['Roughness']);nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(nd(t['N'],'n','Non-Color').outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],b.inputs['Normal']);me.materials.append(m);me.normals_split_custom_set_from_vertices(d['N'].tolist());return me
from car import KIND
P_=dict(coupe=(.60,.012,.06),hatch=(.45,.03,.03),sedan=(.03,.07,.16),suv=(.55,.56,.57),van=(.8,.79,.76))
wm=None
if W:wm=mesh('wheel',np.load('out/wheel.npz'),np.load('out/wheel_t.npz'),(0,0,0))
for i,k in enumerate(K):
    me=mesh(k,np.load('out/%s.npz'%k),np.load('out/%s_t.npz'%k),P_[k])
    for s in(0,1):
        o=bpy.data.objects.new(k,me);bpy.context.collection.objects.link(o);o.location=(i*3.0,0,0)
        if s:o.scale=(-1,1,1)
    if wm:
        for y in KIND[k]['ax']:
            for s in(1,-1):o=bpy.data.objects.new('w',wm);bpy.context.collection.objects.link(o);r=KIND[k]['r']/.345;o.location=(i*3.0+s*.83,y,KIND[k]['r']);o.scale=(s*1,r,r)
bpy.ops.mesh.primitive_plane_add(size=60);g=bpy.context.object;m=bpy.data.materials.new('g');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.12,.12,.12,1);g.data.materials.append(m)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=1600,620
sc.world=bpy.data.worlds.new('w');sc.world.use_nodes=True;nt=sc.world.node_tree;sk=nt.nodes.new('ShaderNodeTexSky');sk.sky_type='HOSEK_WILKIE';sk.sun_direction=(-.5,-.6,.6);nt.links.new(sk.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=1.6
l=bpy.data.lights.new('s','SUN');l.energy=3;l.angle=.02;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.8,-.2,-.6);sc.collection.objects.link(lo)
cd=bpy.data.cameras.new('c');sc.camera=bpy.data.objects.new('c',cd);sc.collection.objects.link(sc.camera);cx=(len(K)-1)*1.5
sc.render.image_settings.file_format='JPEG'
for i,(p,t,f) in enumerate([((cx-3.2,-11.5,2.0),(cx,0,.9),36),((cx-5.6,10.5,2.6),(cx,0,.9),36)]):
    sc.camera.location=p;sc.camera.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();cd.lens=f;sc.render.filepath='/tmp/base/cv%d.jpg'%i;bpy.ops.render.render(write_still=True)
