# MakeHuman base mesh (CC0) -> posed body in metres, y up, facing +z
import numpy as np,json,re,os
D='/home/user/makehumancommunity/makehuman/makehuman/data/'
_c={}
def base():
    if 'b' in _c:return _c['b']
    V=[];G={};F=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
        elif l[:2]=='g ':g=l.split()[1]
        elif l[:2]=='f ':G.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    W=json.load(open(D+'rigs/default_weights.mhw'))['weights'];t=np.zeros(len(V))
    for b in W:
        for i,x in W[b]:t[i]+=x
    W={b:[(i,x/t[i]) for i,x in L if t[i]>0] for b,L in W.items()};_c['b']=(np.array(V),G,W);return _c['b']
def target(n):
    if n not in _c:
        L=[l.split() for l in open(D+'targets/'+n+'.target') if l[0] not in '#\n'];_c[n]=(np.array([int(l[0]) for l in L],int),np.array([[float(x) for x in l[1:4]] for l in L],float).reshape(-1,3))
    return _c[n]
def rotm(ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def body(T):
    V,G,W=base();V=V.copy()
    for n,k in T.items():
        i,d=target(n);V[i]+=d*k
    J=lambda n:V[np.unique(np.concatenate([np.array(f) for f in G['joint-'+n]]))].mean(0)
    w=lambda *names:sum((lambda a:a)(_w(W,n,len(V))) for n in names)
    foot=min(V[np.unique(np.array(G['body']).ravel())][:,1]);V[:,1]-=foot
    bones=list(W);out={}
    for s,q in(('l','.L'),('r','.R')):
        arm=sum(_w(W,b,len(V)) for b in bones if b.endswith(q) and re.match('upperarm|lowerarm|wrist|finger|metacarpal',b));low=sum(_w(W,b,len(V)) for b in bones if b.endswith(q) and re.match('lowerarm|wrist|finger|metacarpal',b))
        S=J(s+'-shoulder');E=J(s+'-elbow');H=J(s+'-hand');sg=np.sign(S[0])
        def turn(c,A,B,want,w):
            d=(B-A)/np.linalg.norm(B-A);want=np.array(want)/np.linalg.norm(want);ax=np.cross(d,want);a=np.arcsin(min(1,np.linalg.norm(ax)));a=a if d@want>0 else np.pi-a
            R=rotm(ax,a);P=(V-A)@R.T+A;V[:]=V+(P-V)*np.clip(w,0,1)[:,None]
        turn(0,S,E,[sg*.17,-1,-.03],arm)
        E=J(s+'-elbow');H=J(s+'-hand');turn(0,E,H,[sg*.07,-1,.16],low)
        leg=sum(_w(W,b,len(V)) for b in bones if b.endswith(q) and re.match('upperleg|lowerleg|foot|toe',b));K=J(s+'-upper-leg') if 'joint-'+s+'-upper-leg' in G else J(s+'-hip') if 'joint-'+s+'-hip' in G else None
        A=J(s+'-ankle')
        turn(0,K,A,[sg*.012,-1,-.02],leg)
        out[s]=dict(arm=np.clip(arm,0,1),low=np.clip(low,0,1),leg=np.clip(leg,0,1),shin=np.clip(sum(_w(W,b,len(V)) for b in bones if b.endswith(q) and re.match('lowerleg|foot|toe',b)),0,1),foot=np.clip(sum(_w(W,b,len(V)) for b in bones if b.endswith(q) and re.match('foot|toe',b)),0,1))
    head=np.clip(sum(_w(W,b,len(V)) for b in bones if re.match('head|neck02|neck03|jaw|eye|or|temp|lev|ris|spec|tongue|orbi',b)),0,1)
    V[:,1]-=V[np.unique(np.array(G['body']).ravel())][:,1].min();V*=.1
    J2={n:J(n) for n in [g[6:] for g in G if g.startswith('joint-')]}
    return V,G,out,head,J2
def _w(W,b,n):
    a=np.zeros(n)
    for i,x in W[b]:a[i]=x
    return a
