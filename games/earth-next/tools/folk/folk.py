# people for computers: folk.bin, folk-c.webp (colour, alpha), folk-n.jpg. See README, "v56"
# MH=.../makehuman/data DEB=.../makehuman/data python folk.py OUT
import numpy as np,sys,json,struct,os,bpy
from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as blur
from mh import figure,base,DEB
import fast_simplification as fs
Image.MAX_IMAGE_PIXELS=None
SKIN,TOP,LEG,HAIR,SHOE,EYE,OWN=range(7)
def M(g,a,h=0,fat=0,mus=0,face=(),**r):
    D={'macrodetails/%s-%s-%s'%(k,g,a):v for k,v in r.items()}
    kg='averageweight' if fat==0 else 'maxweight' if fat>0 else 'minweight';u='macrodetails/universal-%s-%s-averagemuscle-'%(g,a)
    D[u+'averageweight']=1-abs(fat)
    if fat:D[u+kg]=abs(fat)
    if h:D['macrodetails/height/%s-%s-averagemuscle-averageweight-%sheight'%(g,a,'max' if h>0 else 'min')]=abs(h)
    for k,v in dict(face).items():
        for q in((k.replace('*','l'),k.replace('*','r')) if '*' in k else (k,)):D[q]=v
    return D
C=lambda n:'clothes/%s/%s'%(n,n);H=lambda n:'hair/%s/%s'%(n,n)
mc=lambda i:C('male_casualsuit0%d'%i)
smile={'mouth/mouth-angles-up':.25}
# targets; skin; outfit; shoes; hair; eyebrows; eyes
CAST=[
 (M('male','young',caucasian=1,h=.12,face={**smile,'chin/chin-width-incr':.4}),'young_lightskinned_male_diffuse2',mc(5),C('shoes06'),H('short02'),1,'blue'),
 (M('male','young',asian=1,face={'chin/chin-jaw-drop-decr':.3}),'young_lightskinned_male_diffuse3',C('male_elegantsuit01'),C('shoes03'),H('short04'),2,'brown'),
 (M('male','young',african=1,h=.15,face=smile),'young_darkskinned_male_diffuse',mc(6),C('shoes02'),H('afro01').replace('afro01/afro01','afro01/afro01'),3,'brown'),
 (M('male','old',caucasian=1,fat=.35,face={'nose/nose-scale-vert-incr':.4}),'old_lightskinned_male_diffuse',mc(1),C('shoes01'),H('short04'),4,'grey'),
 (M('female','young',caucasian=1,face=smile),'young_lightskinned_female_diffuse2',C('female_casualsuit01'),C('shoes06'),H('long01'),6,'bluegreen'),
 (M('female','young',asian=1,h=-.1,face={'mouth/mouth-angles-up':.35}),'young_lightskinned_female_diffuse3',C('female_elegantsuit01'),C('shoes03'),H('bob01'),7,'brown'),
 (M('female','young',african=1,face=smile),'young_darkskinned_female_diffuse',mc(5),C('shoes02'),H('braid01'),8,'brown'),
 (M('female','old',caucasian=1,fat=.3,h=-.1),'old_lightskinned_female_diffuse',mc(2),C('shoes01'),H('bob02'),9,'lightblue'),
 (M('male','young',caucasian=.6,african=.4,face={'nose/nose-hump-incr':.5,**smile}),'young_lightskinned_male_diffuse2',mc(4),C('shoes02'),H('short03'),5,'brownlight'),
 (M('male','old',caucasian=.8,asian=.2,fat=.6,h=.05),'middleage_lightskinned_male_diffuse2',mc(3),C('shoes01'),H('short02'),1,'green'),
 (M('male','young',asian=1,fat=-.3,h=-.05,face=smile),'young_lightskinned_male_diffuse3',mc(2),C('shoes06'),H('short01'),2,'brown'),
 (M('male','old',african=1,fat=.2),'old_darkskinned_male_diffuse',C('male_elegantsuit01'),C('shoes03'),None,3,'brown'),
 (M('female','young',caucasian=1,h=.12,fat=-.2,face={'nose/nose-scale-horiz-decr':.4}),'young_lightskinned_female_diffuse2',mc(5),C('shoes02'),H('ponytail01'),10,'green'),
 (M('female','young',asian=.7,caucasian=.3),'young_lightskinned_female_diffuse3',C('male_elegantsuit01'),C('shoes03'),H('ponytail01'),11,'brown'),
 (M('female','young',african=1,fat=.25,h=-.05,face=smile),'young_darkskinned_female_diffuse',C('female_casualsuit02'),C('shoes06'),H('afro01'),12,'brown'),
 (M('male','young',caucasian=1,fat=.2,h=-.08),'middleage_lightskinned_male_diffuse2',C('male_worksuit01'),C('shoes01'),H('short02'),5,'deepblue'),
]
def files():
    A={}
    for q in CAST:
        for p in q[2:5]:
            if p:n=p.split('/')[1];d=DEB+'/'+p;d=d.replace('afro01/afro01','afro01/afro');A[n]=(d+'_diffuse.png',d+'_normal.png',d+'_ao.png')
        A[q[1]]=(DEB+'/skins/textures/'+q[1]+'.png',)
        A['brow%d'%q[5]]=(DEB+'/eyebrows/eyebrow%03d/eyebrow%03d.png'%(q[5],q[5]),);A['eye_'+q[6]]=(DEB+'/eyes/materials/%s_eye.png'%q[6],)
    A['lash']=(DEB+'/eyelashes/eyelashes01/eyelashes01.png',);return A
def slot(a,x,y,c):
    """what an island of the outfit's picture is, by where it lies (x right, y down, 0..1) and its colour"""
    if a.startswith(('young','middle','old')):return SKIN
    if a.startswith('eye_'):return EYE
    if a.startswith(('brow','lash')) or a in HAIRS:return HAIR
    if a.startswith('shoes'):return SHOE
    leg=lambda b:LEG if b else TOP
    if a=='male_casualsuit01':return leg(.35<x<.71)
    if a in('male_casualsuit02','male_casualsuit04'):return leg(y>.41 and x<.72)
    if a=='male_casualsuit03':return leg(y<.36 and .15<x<.75)
    if a=='male_casualsuit05':return LEG if y>.55 and x<.6 else OWN if c[0]>c[1]*1.35 else TOP
    if a=='male_casualsuit06':return leg(y>.43 and x<.8)
    if a=='female_casualsuit01':return leg(y>.43 and x<.74)
    if a=='female_casualsuit02':return OWN if c[0]>c[2] and x>.7 and y<.5 else leg(y>.4 and x<.74)
    if a=='female_elegantsuit01':return leg(x<.7 and y<.55)
    if a=='male_worksuit01':return TOP if min(c)>.8 else LEG if c[2]>c[0]*1.15 else OWN
    if a=='male_elegantsuit01':return OWN if (x>.32 and x<.5 and y<.47) or (y<.13 and x<.35) or (x>.72 and .46<y<.75) or (x>.88 and y<.46) else leg(y>.46 and x<.72)
    raise Exception(a)
HAIRS={'afro01','bob01','bob02','long01','ponytail01','braid01','short01','short02','short03','short04'}
DENS=dict(skin=.36,head=.62,hair=.40,shoe=.42,eye=.16,brow=.42,lash=.45,suit=.52)
def islands(F):
    """F: faces of uv indices -> label per uv index"""
    n=F.max()+1;p=np.arange(n)
    def f(i):
        while p[i]!=i:p[i]=p[p[i]];i=p[i]
        return i
    for q in F:
        a=f(q[0])
        for k in q[1:]:p[f(k)]=a
    return np.array([f(i) for i in range(n)])
def tri(F):return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def normals(P,F):
    T=tri(F[:,:,0]);n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
def thin(P,F,U,want):
    """fewer triangles, picture coordinates kept; returns corners P, uv and triangles"""
    me=bpy.data.meshes.new('a');T=tri(F);T=T[(T[:,0,0]!=T[:,1,0])&(T[:,1,0]!=T[:,2,0])&(T[:,0,0]!=T[:,2,0])];me.from_pydata(P.tolist(),[],T[:,:,0].tolist());uv=me.uv_layers.new(name='u');uv.data.foreach_set('uv',U[T[:,:,1]].astype('f4').ravel());o=bpy.data.objects.new('a',me);bpy.context.collection.objects.link(o)
    if len(T)>want:
        m=o.modifiers.new('d','DECIMATE');m.ratio=want/len(T);m.use_collapse_triangulate=True
        me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.calc_loop_triangles();v=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',v);l=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',l);u=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',u);t=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',t)
    bpy.data.objects.remove(o);return v.reshape(-1,3),l,u.reshape(-1,2),t.reshape(-1,3)
def main(OUT):
    bpy.ops.wm.read_factory_settings(use_empty=True);A=files();S=4096
    people=[]
    for T,sk,su,sh,ha,br,ey in CAST:
        L=[(su,su.split('/')[1])]+([(sh,sh.split('/')[1])] if sh else [])+([(ha,ha.split('/')[1])] if ha else [])+[('eyes/low-poly/low-poly','eye_'+ey),('eyelashes/eyelashes01/eyelashes01','lash'),('eyebrows/eyebrow%03d/eyebrow%03d'%(br,br),'brow%d'%br)]
        out,J=figure(T,[p for p,_ in L]);out[0]['a']=sk
        for o,(p,a) in zip(out[1:],L):o['a']=a
        # skin next to cloth steps back a little, so that nothing shows through
        b=out[0];cl=np.concatenate([o['P'] for o in out[1:] if o['a'] not in HAIRS and o['a'][:4] not in('eye_','brow') and o['a']!='lash']);n=normals(b['P'],b['F']);u=np.unique(b['F'][:,:,0]);d=cKDTree(cl).query(b['P'][u])[0];b['P'][u]-=n[u]*(.006*np.clip(1-d/.03,0,1)*(b['P'][u,1]>.12))[:,None]
        # the leg of a shoe or its sock, where it is hidden in a trouser leg, gets narrower for the same reason
        wear=[o for o in out[1:] if o['a'] not in HAIRS and o['a'][:4] not in('eye_','brow','shoe') and o['a']!='lash'];T=cKDTree(np.concatenate([o['P'][np.unique(o['F'][:,:,0])] for o in wear]))
        for o in out[1:]:
            if o['a'][:4]!='shoe':continue
            P=o['P']
            for sd in(-1,1):
                d,j=T.query(P);own=P[:,0]*sd>0;hem=T.data[(T.data[:,0]*sd>0)][:,1].min();up=own&(P[:,1]>hem+.012)&(P[:,1]>.06)&(d<.035)
                if hem>.25 or not up.any():continue
                top=own&(P[:,1]>P[own,1].max()-.03);c=P[top][:,[0,2]].mean(0);v=c-P[up][:,[0,2]];r=np.linalg.norm(v,axis=1,keepdims=True)+1e-6;P[np.ix_(up,[0,2])]+=v/r*np.minimum(.018,r*.45)*np.clip((P[up,1:2]-hem-.012)/.02,0,1)
        people.append((out,J))
    # 1. every picture cut into its islands, those in use laid out on one sheet
    src={};R=[]
    for a in A:
        Fs=[o['F'] for out,_ in people for o in out if o['a']==a];F=np.concatenate(Fs)[:,:,1];U=next(o['U'] for out,_ in people for o in out if o['a']==a).copy();U[:,0]%=1.00001
        lab=islands(F);im=Image.open(A[a][0]).convert('RGBA');w,h=im.size;src[a]=(im,U,lab,{})
        small=im.convert('RGB').resize((256,256));sm=np.asarray(small)/255.
        for q in np.unique(lab[F[:,0]]):
            f=F[lab[F[:,0]]==q];u=U[np.unique(f)];lo,hi=u.min(0),u.max(0);c=(lo+hi)/2;uu=U[f].mean(1);mc_=np.median(sm[np.clip(((1-uu[:,1])*256).astype(int),0,255),np.clip((uu[:,0]*256).astype(int),0,255)],0);s=slot(a,c[0],1-c[1],mc_)
            k='head' if s==SKIN and c[0]>.6 and hi[1]-lo[1]>.3 else 'skin' if s==SKIN else 'hair' if a in HAIRS else 'eye' if s==EYE else 'brow' if a[:4]=='brow' else 'lash' if a=='lash' else 'shoe' if a[:4]=='shoe' else 'suit'
            R.append(dict(front=c[0]<(.36 if a!='male_casualsuit03' else .42),a=a,q=q,f=f,lo=lo,hi=hi,s=s,d=DENS[k],w=(hi[0]-lo[0])*w*DENS[k],h=(hi[1]-lo[1])*h*DENS[k]))
    # islands that lie on one another share their place; so do the same jeans in several outfits
    MAS={};KEEP=[];JE={'male_casualsuit0%d'%i for i in(2,3,4,5,6)}|{'female_casualsuit01'}
    for r in sorted(R,key=lambda r:-(r['w']*r['h'])*(1.5 if r['a']=='male_casualsuit02' else 1)):
        for m in KEEP:
            if m['a']==r['a'] and m['s']==r['s'] and (r['lo']>=m['lo']-.004).all() and (r['hi']<=m['hi']+.004).all() and r['w']*r['h']>.3*m['w']*m['h']:m['f']=np.concatenate([m['f'],r['f']]);m['ids'].append(r['q']);r['m']=m;break
            if r['a'] in JE and m['a'] in JE and r['a']!=m['a'] and r['s']==LEG==m['s'] and r['w']*r['h']>5e3 and abs(r['w']/r['h']/(m['w']/m['h'])-1)<.03 and r['front']==m['front']:r['m']=m;break
        else:r['ids']=[r['q']];KEEP.append(r)
    ALL=R;R=KEEP
    for r in ALL:
        if r['a'] in JE and r['s']==LEG and r['w']*r['h']>5e3:print(r['a'],r['front'],round(r['w']/r['h'],3),'own' if 'm' not in r else 'as '+r['m']['a'])
    def lay(z):
        # shelves, tall ones first
        x=y=row=0
        for r in sorted(R,key=lambda r:-r['h']):
            w,h=int(r['w']*z)+15,int(r['h']*z)+15
            if x+w>S:x=0;y+=row;row=0
            if x==0:row=h
            r['at']=(x+7,y+7);x+=w
        return y+row
    z=1.6
    while lay(z)>S:z*=.985
    print('islands',len(R),'scale',z)
    cs=np.zeros((S,S,4),'f4');cs[:,:,:3]=.5;ns=np.zeros((S,S,3),'f4');ns[:]=[.5,.5,1];rng=np.random.default_rng(1);lin=lambda c:np.clip(c,0,1)**2.2
    for a in A:
        im=src[a][0];W,Hh=im.size;nm=Image.open(A[a][1]).convert('RGB').resize((W,Hh)) if len(A[a])>1 and os.path.exists(A[a][1]) else None;ao=Image.open(A[a][2]).convert('L').resize((W,Hh)) if len(A[a])>2 and os.path.exists(A[a][2]) else None
        for r in [r for r in R if r['a']==a]:
            k=r['d']*z;w,h=int(r['w']*z)+1,int(r['h']*z)+1;x0,y0=r['lo'][0]*W,(1-r['hi'][1])*Hh;p=7;box=(x0-p/k,y0-p/k,x0+(w+p)/k,y0+(h+p)/k);X,Y=r['at'];n2=(w+2*p,h+2*p)
            def crop(i,fill=0):
                b=[int(np.floor(box[0])),int(np.floor(box[1])),int(np.ceil(box[2])),int(np.ceil(box[3]))];c=i.crop(b);return c.resize(n2,Image.LANCZOS,box=(box[0]-b[0],box[1]-b[1],box[2]-b[0],box[3]-b[1]))
            c=np.asarray(crop(im)).astype('f4')/255;m=Image.new('L',n2);d=ImageDraw.Draw(m);uvp=np.stack([(src[a][1][r['f']][:,:,0]*W-box[0])*k,((1-src[a][1][r['f']][:,:,1])*Hh-box[1])*k],2)
            for q in uvp:d.polygon([tuple(v) for v in q],fill=255,outline=255)
            m=np.asarray(m)>0;al=c[:,:,3].copy();s=r['s'];rgb=lin(c[:,:,:3]);hairy=a in HAIRS or a[:4]=='brow' or a=='lash'
            ok=m&(al>.35) if hairy else m
            if a in('male_casualsuit02','male_casualsuit04','female_casualsuit01','female_casualsuit02') and s==TOP:
                g=c[:,:,:3];bad=(g[:,:,0]>g[:,:,2]*.75)&m;bad=blur(bad.astype('f4'),1.2)>.12;ok=ok&~bad
            if a=='male_casualsuit06' and s==TOP:
                g=c[:,:,:3];bad=(g.max(2)-g.min(2)>.05)|(g.max(2)<.55);bad=blur(bad.astype('f4'),2)>.08;ok=ok&~bad
            if a=='shoes06':
                # no maker's mark
                g=c[:,:,:3];yy,xx=np.mgrid[:n2[1],:n2[0]];u=(xx/k+box[0])/W;v=(yy/k+box[1])/Hh;ok=ok&~((abs(u-.48)<.055)&(abs(v-.815)<.035))
            if ok.any():
                j=edt(~ok,return_distances=False,return_indices=True);rgb=rgb[j[0],j[1]]
            if ao is not None:
                o=np.asarray(crop(ao)).astype('f4')/255;o=o/np.percentile(o[m],90);rgb=rgb*(.45+.55*np.clip(o,0,1.1))[:,:,None]
            Lm=rgb@np.array([.3,.59,.11],'f4')
            if s in(TOP,LEG,HAIR) :
                mean=max(np.median(Lm[ok]) if ok.any() else .2,.004);v=Lm/mean;t={TOP:.9,LEG:.9,HAIR:.55}[s]
                if a in('male_elegantsuit01','male_worksuit01'):t=.75
                v=np.clip(v,0,2.6)**t;hue=rgb/np.maximum(Lm,1e-4)[:,:,None];hue=np.clip(hue,.5,1.6);kc=0. if s!=LEG else .12;rgb=.6*v[:,:,None]*(1-kc+kc*hue)
                rgb=np.where(rgb>.8,.8+.2*np.tanh((rgb-.8)/.35),rgb)
                if a[:4]=='brow' or a=='lash':rgb[:]=.42
            cs[Y-p:Y+h+p,X-p:X+w+p,:3]=np.clip(rgb,0,1)**(1/2.2);cs[Y-p:Y+h+p,X-p:X+w+p,3]=(np.clip(al*(2. if a[:4]=='brow' else 1.25),0,1)) if hairy else 1
            if nm is not None:
                n=np.asarray(crop(nm)).astype('f4')/255
                j=edt(~m,return_distances=False,return_indices=True);n=n[j[0],j[1]]
            else:
                # fine relief out of the picture itself
                g=Lm/np.maximum(blur(Lm,6),.01);g=blur(g,.6)*{SKIN:.9,HAIR:.55,SHOE:1.8}.get(s,0. if s==EYE else .8);n=np.stack([.5+(np.roll(g,1,1)-np.roll(g,-1,1))*.5,.5+(np.roll(g,-1,0)-np.roll(g,1,0))*.5,np.full(g.shape,.96)],2)
            ns[Y-p:Y+h+p,X-p:X+w+p]=np.clip(n,0,1)
    im=Image.fromarray((cs*255+.5).clip(0,255).astype('u1'));im.save(OUT+'/folk-c.webp',quality=84,method=4,exact=True,alpha_quality=80);im.convert('RGB').resize((1024,1024)).save('/tmp/s/atlas.jpg')
    Image.fromarray((ns*255+.5).clip(0,255).astype('u1')).resize((S//2,S//2),Image.LANCZOS).save(OUT+'/folk-n.jpg',quality=86,subsampling=0)
    RI={(r['a'],r['q']):r for r in ALL};cl=cs[:,:,:3]
    # 2. the figures
    buf=bytearray();HD=[]
    def put(a):
        while len(buf)%4:buf.append(0)
        o=len(buf);buf.extend(a.tobytes());return[o,int(a.size)]
    q8=lambda a:np.clip(np.round(a*255),0,255).astype('u1');n8=lambda a:np.clip(np.round(a*127),-127,127).astype('i1')
    def pack(P,N,T,W,s):return dict(p=put(np.round((np.c_[P,np.zeros(len(P))]+[.6,0,.6,0])/[1.2,2,1.2,1]*65535).clip(0,65535).astype('<u2')),n=put(np.c_[n8(N),np.zeros(len(P),'i1')]),w=put(np.c_[q8(W),(s*40).astype('u1')]),t=put(T.astype('<u2')))
    for who,(out,J) in enumerate(people):
        hc=(J['l-eye']+J['r-eye'])/2+[0,.03,.075]
        def level(want):
            Q=[]
            for o in out:
                a=o['a'];_,U,lab,_=src[a];P=o['P'];F=o['F']
                if not len(F) or want.get(kind(a),1)==0:continue
                nu=np.zeros((len(U),2),'f4');sl=np.zeros(len(U))
                for q in np.unique(lab[F[:,0,1]]):
                    r=RI[(a,q)];i=np.where(lab==q)[0];W_,H_=src[a][0].size;m=r.get('m',r)
                    if m['a']==a:k=r['d']*z;nu[i,0]=(m['at'][0]+(U[i,0]-m['lo'][0])*W_*k)/S;nu[i,1]=1-(m['at'][1]+(m['hi'][1]-U[i,1])*H_*k)/S
                    else:f=(U[i]-r['lo'])/(r['hi']-r['lo']);nu[i,0]=(m['at'][0]+f[:,0]*m['w']*z)/S;nu[i,1]=1-(m['at'][1]+(1-f[:,1])*m['h']*z)/S
                    sl[i]=r['s']
                n=tri(F).shape[0];v,l,u,t=thin(P,F,nu,want.get(kind(a),1)*n if want.get(kind(a),1)<=1 else want[kind(a)])
                N=normals(P,F);used=np.unique(F[:,:,0]);tr=cKDTree(P[used]);dd,jj=tr.query(v,k=3);w=1/(dd+1e-5);w/=w.sum(1)[:,None];jj=used[jj];Nv=(N[jj]*w[:,:,None]).sum(1);Wv=(o['W'][jj]*w[:,:,None]).sum(1)
                fu=np.unique(F[:,:,1]);sv=sl[fu][cKDTree(nu[fu]).query(u)[1]]
                if a in HAIRS or a=='lash' or a[:4]=='brow':
                    e=(v-hc)/[.085,.12,.10];e/=np.linalg.norm(e,axis=1)[:,None]+1e-6;Nv=np.where((Nv*e).sum(1)[:,None]<0,-Nv,Nv);kk=.55 if a in HAIRS else 1.;Nv=Nv*(1-kk)+e*kk
                Nv/=np.linalg.norm(Nv,axis=1)[:,None]+1e-9
                key=np.c_[l,np.round(u*16384).astype(int)];_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
                Q.append((v[l[ix]],Nv[l[ix]],inv[t],Wv[l[ix]],sv[ix],u[ix]))
            o0=0;T=[]
            for q in Q:T.append(q[2]+o0);o0+=len(q[0])
            cat=lambda i:np.concatenate([q[i] for q in Q]);return cat(0),cat(1),np.concatenate(T),cat(3),cat(4),cat(5)
        kind=lambda a:'skin' if src[a] and a.startswith(('young','middle','old')) else 'hair' if a in HAIRS else 'eye' if a[:4]=='eye_' else 'fine' if a=='lash' or a[:4]=='brow' else 'shoe' if a[:4]=='shoe' else 'suit'
        near=level(dict(skin=11000,suit=8000,shoe=1300,hair=3800,fine=1,eye=1));mid=level(dict(skin=1100,suit=1300,shoe=260,hair=900,fine=0,eye=40))
        far_=level(dict(skin=1100,suit=1300,shoe=200,hair=1200,fine=0,eye=0))
        E={}
        for k,(P,N,T,W,s,u) in dict(a=near,m=mid).items():E[k]=pack(P,N,T,W,s);E[k]['u']=put(np.round(u*65535).clip(0,65535).astype('<u2'))
        # far: welded, few triangles, colour per corner
        P,N,T,W,s,u=far_;xs=np.clip((u[:,0]*S).astype(int),6,S-7);ys=np.clip(((1-u[:,1])*S).astype(int),6,S-7);col=np.stack([(lambda q:(q[:,:3]*q[:,3:]).sum(0)/max(q[:,3].sum(),1e-3))(cs[y-6:y+7:2,x-6:x+7:2].reshape(-1,4)) for x,y in zip(xs,ys)])
        kp=np.round(P/1e-4).astype(int);_,a1,b1=np.unique(np.c_[kp,s.astype(int)],axis=0,return_index=True,return_inverse=True);b1=b1.ravel();PP=P[a1].astype('f4');TT=b1[T].astype('i4');TT=TT[(TT[:,0]!=TT[:,1])&(TT[:,1]!=TT[:,2])&(TT[:,0]!=TT[:,2])];p,t=fs.simplify(PP,TT,target_count=760,agg=4);j=cKDTree(P).query(p)[1]
        B=pack(p,N[j],t,W[j],s[j]);B['c']=put(np.c_[q8(col[j]),np.zeros(len(p),'u1')]);E['b']=B
        g=lambda n:J['l-'+n];K=[g('upper-leg'),g('knee'),g('ankle'),g('shoulder'),g('elbow'),J['neck']];E['j']=[round(float(k[1]),4) for k in K]+[round(float(-k[2]),4) for k in K];E['e']=[round(float(x),3) for x in hc];HD.append(E)
        print(who,'near',near[2].shape[0],len(near[0]),'mid',mid[2].shape[0],'far',len(t),'height',round(float(near[0][:,1].max()),2))
    h=json.dumps(HD,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(OUT+'/folk.bin','wb').write(struct.pack('<I',len(h))+h+bytes(buf))
if __name__=='__main__':main(sys.argv[1])
