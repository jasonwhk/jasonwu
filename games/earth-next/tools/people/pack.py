# out/*.npz -> people.bin, people-c.jpg, people-n.jpg (and half size)
import numpy as np,json,struct,sys
from PIL import Image
import fast_simplification as fs
S=768;X=4;OUT=sys.argv[1];n=8
C=np.zeros((S*2,S*X,3));NM=np.full((S*2,S*X,3),.5);H=[];buf=b''
def put(a):
    global buf
    while len(buf)%4:buf+=b'\0'
    o=len(buf);buf+=a.tobytes();return[o,int(a.size)]
for i in range(n):
    d=dict(np.load('out/%d.npz'%i));miss=d['c'].sum(2)<.004
    from scipy.ndimage import distance_transform_edt as dt
    j=dt(miss,return_distances=False,return_indices=True)
    for k in('c','n','ao'):d[k]=d[k][j[0],j[1]]
    c=np.clip(d['c'],0,1)*(.4+.6*np.clip(d['ao'],0,1)**1.1);c=np.clip(c,0,1)**(1/2.2);r,q=divmod(i,X);C[r*S:r*S+S,q*S:q*S+S]=c;m=d['n'];m=np.where((abs(m).sum(2)<.02)[:,:,None],[.5,.5,1],m);NM[r*S:r*S+S,q*S:q*S+S]=m
    vi,uv,tri=d['vi'],d['uv'],d['tri'];key=np.c_[vi,np.round(uv*4096).astype(int)];_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P=d['P'][vi[ix]];N=d['N'][vi[ix]];W=d['W'][vi[ix]];SL=d['SL'][vi[ix]];U=uv[ix];T=inv[tri].reshape(-1,3)
    # blender axes (z up, facing -y) -> game (y up, facing -z)
    G=np.c_[P[:,0]*-1,P[:,2],P[:,1]];GN=np.c_[N[:,0]*-1,N[:,2],N[:,1]]
    # mirrored left and right: turn the winding if needed
    a,b,cc=G[T[:,0]],G[T[:,1]],G[T[:,2]];f=np.cross(b-a,cc-a);s=(f*GN[T[:,0]]).sum(1).mean();G[:,0]*=1
    if s<0:print('winding',i)
    # one weight per kind of joint, the side in the sign
    L=lambda k:W[:,k]  # order armL lowL legL shinL footL armR ...
    side=G[:,0]>0
    leg=np.stack([W[:,2],W[:,7]],1);w=np.stack([np.maximum(W[:,0],W[:,5]),np.maximum(W[:,1],W[:,6]),W[:,2],W[:,7],W[:,3]+W[:,8],W[:,4]+W[:,9],W[:,10]],1)
    # far version: positions welded, colours taken from the near one
    def far(tn):
        # weld by position
        kp=np.round(G/1e-4).astype(int);_,a1,b1=np.unique(np.c_[kp,SL.astype(int)],axis=0,return_index=True,return_inverse=True);b1=b1.ravel();PP=G[a1].astype('f4');TT=b1[T].astype('i4');TT=TT[(TT[:,0]!=TT[:,1])&(TT[:,1]!=TT[:,2])&(TT[:,0]!=TT[:,2])];p,t=fs.simplify(PP,TT,target_count=tn,agg=5)
        from scipy.spatial import cKDTree
        k=cKDTree(G);j=k.query(p)[1];nn=np.zeros_like(p);fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);[np.add.at(nn,t[:,e],fn) for e in range(3)];nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
        # flat colour of each vertex
        uu=U[j];img=C[r*S:r*S+S,q*S:q*S+S];xs=np.clip((uu[:,0]*S).astype(int),4,S-5);ys=np.clip(((1-uu[:,1])*S).astype(int),4,S-5);col=np.stack([img[y-3:y+4,x-3:x+4].reshape(-1,3).mean(0) for x,y in zip(xs,ys)])
        return p,nn,t,w[j],SL[j],col
    fp,fn_,ft,fw,fs_,fc=far(620)
    q8=lambda a:np.clip(np.round(a*255),0,255).astype('u1');n8=lambda a:np.clip(np.round(a*127),-127,127).astype('i1')
    def pack(p,nn,t,w,sl):
        return dict(p=put(np.round((np.c_[p,np.zeros(len(p))]+[.6,0,.6,0])/[1.2,2,1.2,1]*65535).clip(0,65535).astype('<u2')),n=put(np.c_[n8(nn),np.zeros(len(p),'i1')]),w=put(np.c_[q8(w),(sl*40).astype('u1')]),t=put(t.astype('<u2')))
    A=pack(G,GN,T,w,SL);A['u']=put(np.round((np.c_[(U[:,0]+q)/X,(U[:,1]+(1-r))/2])*65535).clip(0,65535).astype('<u2'));B=pack(fp,fn_,ft,fw,fs_);B['c']=put(np.c_[q8(fc),np.zeros(len(fc),'u1')])
    H.append(dict(a=A,b=B,j=[round(float(x),4) for x in d['K']]));print(i,len(G),len(T),len(fp),len(ft))
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(OUT+'/people.bin','wb').write(struct.pack('<I',len(h))+h+buf)
for a,nm in((C,'c'),(NM,'n')):
    im=Image.fromarray((a*255+.5).clip(0,255).astype('u1'));im.save(OUT+'/people-%s.jpg'%nm,quality=86 if nm=='c' else 88,subsampling=0 if nm=='n' else 2);im.resize((S*X//2,S),Image.LANCZOS).save(OUT+'/people-%s-s.jpg'%nm,quality=84,subsampling=0 if nm=='n' else 2)
