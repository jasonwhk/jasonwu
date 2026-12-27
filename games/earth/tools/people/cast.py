import sys,time;sys.path.insert(0,'/home/user/make')
from one import *
from scipy.spatial import cKDTree
def M_(g,a,**r):
    D={}
    for k,v in r.items():D['macrodetails/%s-%s-%s'%(k,g,a)]=v
    D['macrodetails/universal-%s-%s-averagemuscle-averageweight'%(g,a)]=1;D['mouth/mouth-angles-up']=.45;return D
def jacket(P,C,a,l,q):
    x=abs(P[:,0]);f=(P[:,2]>.05)&(a<.4);C[f&(x<.0035)]*=.35;C[f&(abs(x-.014)<.0012)]*=.7
    for s in(-1,1):C[f&(abs(P[:,1]-(q['hip']+.13)+s*0-(x-.10)*.8)<.0025)&(x>.075)&(x<.135)]*=.4
def buttons(P,C,a,l,q):
    f=(P[:,2]>.04)&(a<.4);C[f&(abs(P[:,0]-.012)<.0015)]*=.6
    for y in np.arange(q['hip']+.02,q['neck']-.03,.085):C[f&(np.hypot(P[:,0],P[:,1]-y)<.0065)]=1.
def stripes(P,C,a,l,q):
    y=np.where(a>.5,l*.27,P[:,1]);C[((y/.038)%1<.36)&(P[:,1]>q['hip']-.02)]*=.28
def knit(P,C,a,l,q):
    ang=np.arctan2(P[:,0],P[:,2]);C*=(1-.22*(np.sin(ang*95)>.3)*(a<.5))[:,None];C[(P[:,1]<q['hip']-.0)&(a<.5)]*=.85
def dress(P,C,a,l,q):
    u=np.arctan2(P[:,0],P[:,2])*.16;v=P[:,1];g=.045
    for ox,oy in((0,0),(.5,.5)):
        i=(u/g+ox);j=(v/g+oy);d=np.hypot(i-np.round(i),j-np.round(j));C[(d<.2)&(d>.07)]*=1.6;C[d<=.07]*=.5
E1={'low':'trousers'}
CAST=[
 (M_('male','young',caucasian=1),dict(sleeve=.78,line=.062,thick=(.004,.015),flare=.012,jeans=1,pack=1,hem=.90)),
 (M_('male','young',asian=1),dict(sleeve=1.86,collar=.02,vneck=.0,hair='short',line=.06,thick=(.005,.015),mess=.5,loose=.02,paint=jacket,hem=.87,flare=.008,browy=.021,brow=.85,iris=(.05,.028,.018),tgrow=.07)),
 (M_('male','young',african=1),dict(sleeve=1.86,collar=.0,vneck=.01,hair='short',line=.054,thick=(.003,.006),mess=.05,loose=.018,paint=knit,hem=.90,flare=.010,beard=.45,iris=(.04,.022,.015),tgrow=.06,lips=(.95,.66,.66),sole=1.)),
 (M_('male','old',caucasian=.8,asian=.2),dict(sleeve=1.9,collar=.015,vneck=.0,vee=.06,hair='short',line=.075,thick=(.004,.009),loose=.026,paint=buttons,hem=.60,hemr=(.25,.225),hemk=.9,flare=.014,brow=.35,sock=1.3,tbend=3.,iris=(.10,.13,.17))),
 (M_('female','young',caucasian=1),dict(sleeve=1.8,collar=.03,vneck=.02,hair='long',line=.063,thick=(.006,.016),loose=.014,paint=stripes,hem=.90,hemr=(.185,.15),flare=.004,lgrow=.03,jeans=1,lips=(1.05,.5,.5),iris=(.08,.12,.10),sole=1.)),
 (M_('female','young',asian=1),dict(sleeve=.5,low='dress',collar=.025,vneck=.03,hair='bob',open=52,line=.05,thick=(.006,.016),loose=.010,paint=dress,hem=.52,hemr=(.24,.22),hemk=.85,lips=(1.05,.45,.48),brow=.8,iris=(.05,.028,.018),shoetop=.055,sole=.35)),
 (M_('female','young',african=1),dict(sleeve=1.86,collar=.018,vneck=.0,vee=.05,hair='bun',line=.05,thick=(.004,.007),mess=.08,loose=.02,paint=jacket,hem=.88,hemr=(.195,.165),flare=.004,lgrow=.03,lips=(1.0,.55,.6),iris=(.04,.022,.015))),
 (M_('female','old',caucasian=.7,african=.3),dict(sleeve=1.85,collar=.03,vneck=.01,hair='bob',open=62,line=.066,thick=(.010,.024),loose=.022,paint=knit,hem=.80,hemr=(.215,.19),flare=.012,brow=.35,sock=1.2,lips=(1.0,.6,.62),len=None)),
]
def lowpoly(o,n):
    l=o.copy();l.data=o.data.copy();bpy.context.collection.objects.link(l)
    k=len(l.data.polygons)*2;mod(l,'DECIMATE',ratio=min(1,n/k),use_collapse_triangulate=True);apply(l);return l
def bake(i,out,J,K,S=768):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.use_denoising=False
    for o in out:
        m=bpy.data.materials.new('b');m.use_nodes=True;nt=m.node_tree;va=nt.nodes.new('ShaderNodeVertexColor');va.layer_name='Col';nt.links.new(va.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']);o.data.materials.clear();o.data.materials.append(m)
    N={'top':1100,'legs':640,'skin':2300,'eye':50,'shoe':130,'hair':520,'curtain':420,'pack':160,'bun':120};L=[];src=[]
    for o in out:
        b=o.name.split('.')[0];l=lowpoly(THIN.get(b,o),N[b]);l.hide_render=False;
        for a in [x.name for x in l.data.attributes if x.name in WK+['al','arm','leg','slot','ln','th','lip','ear']]:l.data.attributes.remove(l.data.attributes[a])
        l.data.materials.clear();L.append(l)
        W=np.stack([attr(o,k) for k in WK],1);tr=cKDTree(co(o));d,j=tr.query(co(l),k=4);sl=attr(o,'slot')[0];src.append((W[j].mean(1),sl))
    cnt=[len(l.data.vertices) for l in L];W=np.concatenate([s[0] for s in src]);SL=np.concatenate([np.full(c,s[1]) for c,s in zip(cnt,src)])
    o0=0
    for l,c in zip(L,cnt):setattr_(l,'idx',np.arange(o0,o0+c));o0+=c
    bpy.ops.object.select_all(action='DESELECT')
    for l in L:l.select_set(True)
    bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();lo=bpy.context.object;P=co(lo);ix=np.round(attr(lo,'idx')).astype(int);assert len(P)==len(W) and len(np.unique(ix))==len(ix);W=W[ix];SL=SL[ix]
    hc=np.array([0,-J['l-eye'][2]+.08,J['l-eye'][1]-.02]);h=((SL==0)|(SL==5))&(P[:,2]>J['neck'][1]+.03);Q=P.copy();Q[h]=hc+(Q[h]-hc)*2.6;h2=(SL==3);Q[h2]=hc+(Q[h2]-hc)*1.2;setco(lo,Q)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.004,area_weight=.3);bpy.ops.object.mode_set(mode='OBJECT');setco(lo,P)
    lo.data.polygons.foreach_set('use_smooth',[True]*len(lo.data.polygons))
    m=bpy.data.materials.new('t');m.use_nodes=True;lo.data.materials.clear();lo.data.materials.append(m);nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=t
    for o in out:o.select_set(True)
    lo.select_set(True);bpy.context.view_layer.objects.active=lo
    if not sc.world:sc.world=bpy.data.worlds.new('w')
    sc.world.light_settings.distance=.25
    def go(kind,smp,**k):
        im=bpy.data.images.new(kind,S,S,float_buffer=True);t.image=im;sc.cycles.samples=smp;bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.016,margin=6,use_clear=True,**k);a=np.array(im.pixels[:],'f4').reshape(S,S,4)[::-1,:,:3];return a
    c=go('DIFFUSE',1,pass_filter={'COLOR'});n=go('NORMAL',4);ao=go('AO',24)
    me=lo.data;me.calc_loop_triangles();nl=len(me.loops);uv=np.empty(nl*2,'f4');me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);vi=np.empty(nl,'i4');me.loops.foreach_get('vertex_index',vi);tri=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',tri);nn=nor(lo)
    np.savez('/home/user/make/out/%d.npz'%i,c=c,n=n,ao=ao,P=P,N=nn,uv=uv,vi=vi,tri=tri,W=W,SL=SL,K=np.array([K[k] for k in ['hip','knee','ankle','sho','elb','neck','hipz','knz','anz','shz','elz','nez']]))
if __name__=='__main__':
    os.makedirs('/home/user/make/out',exist_ok=True)
    i=int(sys.argv[1]);T,sp=CAST[i];t=time.time();reset()
    if 'len' in sp and sp['len'] is None:del sp['len']
    o,J,K=person(T,sp,i*7)
    if 'nobake' not in sys.argv:bake(i,o,J,K)
    for x in list(bpy.context.scene.objects):
        if x not in o and x.type=='MESH':x.hide_render=True
    bpy.context.view_layer.update();e=J['l-eye'];render('/tmp/base/c%d_%%d.jpg'%i,o,[((1.5,-3.2,1.2),(0,0,.86),50),((.35,-.8,e[1]+.03),(0,-.05,e[1]-.04),60)],(360,640));print(i,'ok',time.time()-t)
