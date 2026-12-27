# out/<kind>.npz + _t.npz -> cars.bin, cars-c.jpg, cars-n.jpg, cars-x.jpg (and half size)
import numpy as np,json,struct,sys,os
from PIL import Image
from car import KIND
OUT=sys.argv[1];CP=sys.argv[2] if len(sys.argv)>2 else '';os.makedirs(OUT,exist_ok=True);S=1024 if not CP else 2048;H_=S*2+512 if not CP else S;Wd=S*2 if not CP else S
C=np.zeros((H_,Wd,3));N=np.full((H_,Wd,3),.5);X=np.zeros((H_,Wd,3));H={};buf=b''
def put(a):
    global buf
    while len(buf)%4:buf+=b'\0'
    o=len(buf);buf+=a.tobytes();return[o,int(a.size)]
cells=dict(hatch=(0,0,S),sedan=(S,0,S),suv=(0,S,S),van=(S,S,S),wheel=(0,2*S,512))
if CP:cells={CP:(0,0,S)}
for k,(ox,oy,s) in cells.items():
    d,t=np.load('out/%s.npz'%k),np.load('out/%s_t.npz'%k);f=lambda a:a[::-1]
    C[oy:oy+s,ox:ox+s]=f(np.clip(t['C'],0,1)**(1/2.2));n=t['N'].copy();n[...,2]=np.clip(t['ao'],0,1);N[oy:oy+s,ox:ox+s]=f(n);X[oy:oy+s,ox:ox+s]=f(np.stack([t['M'],t['R'],t['E']],2))
    key=np.c_[d['vi'],np.round(d['uv']*8192).astype(int)];_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P=d['P'][d['vi'][ix]];Nn=d['N'][d['vi'][ix]];U=d['uv'][ix];T=inv[d['tri']].reshape(-1,3)
    g=lambda v,m=1:np.c_[-v[:,0]*m,v[:,2],v[:,1]]
    if k=='wheel':PP,NN,UU,TT=g(P),g(Nn),U,T   # the outside looks to -x
    else:PP=np.r_[g(P),g(P,-1)];NN=np.r_[g(Nn),g(Nn,-1)];UU=np.r_[U,U];TT=np.r_[T,T[:,::-1]+len(P)]
    a,b,c=PP[TT[:,0]],PP[TT[:,1]],PP[TT[:,2]]
    f_=(np.cross(b-a,c-a)*NN[TT[:,0]]).sum(1);print(k,'tris',len(TT),'verts',len(PP),'outward',(f_>0).mean().round(3))
    n8=lambda a:np.clip(np.round(a*127),-127,127).astype('i1')
    H[k]=dict(p=put(PP.astype('<f4')),n=put(np.c_[n8(NN),np.zeros(len(NN),'i1')]),u=put(np.round(np.c_[(ox+UU[:,0]*s)/Wd,1-(oy+(1-UU[:,1])*s)/H_]*65535).clip(0,65535).astype('<u2')),t=put(TT.astype('<u2')))
    if k!='wheel':H[k].update(ax=KIND[k]['ax'],r=KIND[k]['r'])
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(OUT+('/'+CP if CP else '/cars')+'.bin','wb').write(struct.pack('<I',len(h))+h+buf)
for a,nm in((C,'c'),(N,'n'),(X,'x')):
    im=Image.fromarray((a*255+.5).clip(0,255).astype('u1'));im.save(OUT+('/'+CP if CP else '/cars')+'-%s.jpg'%nm,quality=88,subsampling=0);im.resize((Wd//2,H_//2),Image.LANCZOS).save(OUT+('/'+CP if CP else '/cars')+'-%s-s.jpg'%nm,quality=86,subsampling=0)
