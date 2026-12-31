# MakeHuman (assets CC0): base body + targets + fitted clothes/hair/eyes -> standing figure in metres, y up, facing -z
# MH = data folder of the repository, DEB = data folder of the 1.1.1 package (clothes, hair, skins)
import numpy as np,json,os,re
MH=os.environ['MH'];DEB=os.environ['DEB'];_c={}
def base():
    if 'b' in _c:return _c['b']
    V=[];U=[];G={};g=None
    for l in open(MH+'/3dobjs/base.obj'):
        k=l[:2]
        if k=='v ':V.append([float(x) for x in l.split()[1:4]])
        elif k=='vt':U.append([float(x) for x in l.split()[1:3]])
        elif k=='g ':g=l.split()[1]
        elif k=='f ':G.setdefault(g,[]).append([[int(y)-1 for y in x.split('/')[:2]] for x in l.split()[1:]])
    W=json.load(open(MH+'/rigs/default_weights.mhw'))['weights'];t=np.zeros(len(V));n=len(V)
    for b in W:
        for i,x in W[b]:t[i]+=x
    D={}
    for b,L in W.items():
        a=np.zeros(n)
        for i,x in L:
            if t[i]>0:a[i]=x/t[i]
        D[b]=a
    _c['b']=(np.array(V),np.array(U),{k:np.array(v) for k,v in G.items()},D);return _c['b']
def target(n):
    if n not in _c:
        L=[l.split() for l in open(MH+'/targets/'+n+'.target') if l.strip() and l[0]!='#'];_c[n]=(np.array([int(l[0]) for l in L],int),np.array([[float(x) for x in l[1:4]] for l in L],float).reshape(-1,3))
    return _c[n]
def cloth(path):
    p=DEB+'/'+path
    if p in _c:return _c[p]
    d=np.load(p+'.npz');I=[];B=[];O=[];S={};dele=[];mode=0
    for l in open(p+'.mhclo',errors='ignore'):
        q=l.split()
        if not q or q[0][0]=='#':continue
        if q[0] in('x_scale','y_scale','z_scale'):S[q[0][0]]=(int(q[1]),int(q[2]),float(q[3]));continue
        if q[0]=='verts':mode=1;continue
        if q[0]=='delete_verts':mode=2;continue
        if mode==1:
            if q[0][0].isalpha():continue
            if len(q)==1 and q[0].isdigit():I.append([int(q[0])]*3);B.append([1,0,0]);O.append([0,0,0])
            elif len(q)>=6:I.append([int(x) for x in q[:3]]);B.append([float(x) for x in q[3:6]]);O.append([float(x) for x in q[6:9]] if len(q)>=9 else [0,0,0])
        elif mode==2:
            s=' '.join(q).replace(' - ','-')
            for r in s.split():
                if not re.match(r'^\d+(-\d+)?$',r):mode=0;break
                a=[int(x) for x in r.split('-')];dele+=range(a[0],a[-1]+1)
    n=len(d['coord']);assert len(I)==n,(path,len(I),n)
    _c[p]=dict(I=np.array(I),B=np.array(B),O=np.array(O),S=S,dele=np.array(dele,int),F=np.stack([d['fvert'],d['fuvs']],2).astype(int),U=d['texco']);return _c[p]
def rot(ax,a):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def figure(T,parts):
    """T: targets and strengths; parts: paths of clothes, hair, eyes. Returns body and parts, each with vertices, faces (v,uv), uv, weights; and the joints"""
    V,U,G,W=base();V=V.copy()
    for n,k in T.items():
        i,d=target(n);V[i]+=d*k
    n0=len(V);L=[]
    dele=np.zeros(n0,bool)
    for p in parts:
        c=cloth(p);s=np.array([abs(V[c['S'][a][0]][i]-V[c['S'][a][1]][i])/c['S'][a][2] if a in c['S'] else 1 for i,a in enumerate('xyz')])
        L.append((V[c['I']]*c['B'][:,:,None]).sum(1)+c['O']*s);dele[c['dele']]=True
    bn=list(W);WB=np.stack([W[b] for b in bn],1);A=[WB]
    for p in parts:
        c=cloth(p);B=np.clip(c['B'],0,None);B=B/np.maximum(B.sum(1),1e-6)[:,None];A.append((WB[c['I']]*B[:,:,None]).sum(1))
    P=np.concatenate([V]+L);A=np.concatenate(A);A/=np.maximum(A.sum(1),1e-6)[:,None]
    w=lambda rx:np.clip(A[:,[i for i,b in enumerate(bn) if re.match(rx,b)]].sum(1),0,1)
    J=lambda n:P[np.unique(G['joint-'+n][:,:,0])].mean(0)
    def spin(R,o,k):P[:]=P+((P-o)@R.T+o-P)*k[:,None]
    def aim(a,b,want,k):
        d=(b-a)/np.linalg.norm(b-a);want=np.array(want,float);want/=np.linalg.norm(want);ax=np.cross(d,want);spin(rot(ax,np.arctan2(np.linalg.norm(ax),d@want)),a,k)
    M={}
    for s,q in(('l','L'),('r','R')):
        q='.*\\.'+q+'$';arm=w('(upperarm|lowerarm|wrist|finger|metacarpal)'+q);low=w('(lowerarm|wrist|finger|metacarpal)'+q);sg=np.sign(J(s+'-shoulder')[0])
        aim(J(s+'-shoulder'),J(s+'-elbow'),[sg*.15,-1,-.04],arm);aim(J(s+'-elbow'),J(s+'-hand'),[sg*.05,-1,.18],low)
        pn=np.array([-sg,0,.12])
        for f in range(1,6):
            for j in range(1,4):
                if f==1 and j==1:continue
                a=J('%s-finger-%d-%d'%(s,f,j));b=J('%s-finger-%d-%d'%(s,f,j+1));k=w('finger%d-[%s]'%(f,''.join(str(x) for x in range(j,4)))+q);spin(rot(np.cross(b-a,pn),np.radians([0,5+f*2,14+f*2,9][j] if f>1 else 7)),a,k)
        leg=w('(upperleg|lowerleg|foot|toe)'+q);aim(J(s+'-upper-leg'),J(s+'-ankle'),[sg*.012,-1,-.02],leg)
        M[s]=dict(arm=arm,low=low,leg=leg,shin=w('(lowerleg|foot|toe)'+q),foot=w('(foot|toe)'+q))
    head=w('(head|neck02|neck03|jaw|eye|or|lev|ris|spec|tongue|oculi)')
    joints={g[6:]:J(g[6:]) for g in G if g.startswith('joint-')}
    # game axes: x to its right hand side seen from behind, y up, facing -z; metres; ground 0
    use=np.unique(np.concatenate([G['body'][:,:,0].ravel(),np.arange(n0,len(P))]));y0=P[use,1].min();C=lambda p:(np.asarray(p)-[0,y0,0])*[-.1,.1,-.1]
    P=C(P);joints={k:C(v) for k,v in joints.items()}
    WW=np.stack([np.maximum(M['l']['arm'],M['r']['arm']),np.maximum(M['l']['low'],M['r']['low']),M['r']['leg'],M['l']['leg'],M['l']['shin']+M['r']['shin'],M['l']['foot']+M['r']['foot'],head],1)
    F=G['body'];F=F[~dele[F[:,:,0]].all(1)];out=[dict(P=P[:n0],F=F,U=U,W=WW[:n0])];o=n0
    for p in parts:c=cloth(p);n=len(c['I']);out.append(dict(P=P[o:o+n],F=c['F'],U=c['U'],W=WW[o:o+n]));o+=n
    return out,joints
