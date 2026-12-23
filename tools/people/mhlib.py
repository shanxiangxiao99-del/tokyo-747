"""MakeHuman (CC0) in numpy: shape targets, clothes, skeleton, posing, simplification."""
import numpy as np, json, os, functools
from scipy import sparse
ROOT='/home/claude/tk/mh/'
def loadobj(p):
    V=[];T=[];F=[];FT=[];Gp=[];g='';mt=''
    for l in open(p,encoding='utf8',errors='ignore'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):T.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1] if len(l.split())>1 else ''
        elif l.startswith('f '):
            a=[];b=[]
            for q in l.split()[1:]:
                s=q.split('/');a.append(int(s[0])-1);b.append(int(s[1])-1 if len(s)>1 and s[1] else 0)
            F.append(a);FT.append(b);Gp.append(g)
    return np.array(V,np.float64),np.array(T if T else [[0,0]],np.float64),F,FT,Gp
class Base: pass
@functools.lru_cache(None)
def base():
    b=Base();b.V,b.T,b.F,b.FT,b.G=loadobj(ROOT+'src/base.obj')
    b.body=[i for i,g in enumerate(b.G) if g=='body']
    s=json.load(open(ROOT+'src/default.mhskel'));b.bones=s['bones'];b.joints=s['joints']
    b.order=[];done=set()
    def add(k):
        if k in done:return
        p=b.bones[k]['parent']
        if p:add(p)
        done.add(k);b.order.append(k)
    for k in b.bones:add(k)
    b.bi={k:i for i,k in enumerate(b.order)}
    b.par=[b.bi[b.bones[k]['parent']] if b.bones[k]['parent'] else -1 for k in b.order]
    w=json.load(open(ROOT+'src/default_weights.mhw'))['weights']
    r=[];c=[];d=[]
    for k,l in w.items():
        for i,x in l:r.append(i);c.append(b.bi[k]);d.append(x)
    W=sparse.csr_matrix((d,(r,c)),shape=(len(b.V),len(b.order)))
    s=np.asarray(W.sum(1)).ravel();s0=s==0;s[s0]=1
    W=sparse.diags(1/s)@W;W=W.tolil()
    for i in np.flatnonzero(s0):W[i,b.bi['root']]=1
    b.W=W.tocsr();return b
@functools.lru_cache(None)
def target(n):
    p=ROOT+'src/makehuman/data/targets/'+n+'.target'
    if not os.path.exists(p):return None
    I=[];D=[]
    for l in open(p):
        if l[0] in '#\n':continue
        s=l.split()
        if len(s)>=4:I.append(int(s[0]));D.append([float(x) for x in s[1:4]])
    return np.array(I,int),np.array(D,float).reshape(-1,3)
def tri(v,a,b,c):
    """value 0..1 -> weights of (low, middle, high)"""
    return {a:max(0,1-2*v),b:1-abs(2*v-1),c:max(0,2*v-1)}
def human(gender=1.,age=25,muscle=.5,weight=.5,height=.5,prop=.5,eth=(.33,.33,.34),cup=.5,firm=.5,extra=None):
    """gender 1 male. eth = african, asian, caucasian"""
    b=base();V=b.V.copy()
    A={}
    if age<25:
        a=(age-12)/13.;A={'child':1-a,'young':a} if age>=12 else {'child':1}
    else:a=(age-25)/65.;A={'young':1-a,'old':a}
    GEN={'male':gender,'female':1-gender}
    M=tri(muscle,'minmuscle','averagemuscle','maxmuscle');W=tri(weight,'minweight','averageweight','maxweight')
    H=tri(height,'minheight','averageheight','maxheight');P=tri(prop,'uncommonproportions','averageproportions','idealproportions')
    def ap(n,k):
        if k<1e-4:return
        t=target(n)
        if t is None:return
        V[t[0]]+=t[1]*k
    for g,kg in GEN.items():
        for a,ka in A.items():
            if kg*ka==0:continue
            for e,ke in zip(('african','asian','caucasian'),eth):ap(f'macrodetails/{e}-{g}-{a}',kg*ka*ke)
            for m,km in M.items():
                for w,kw in W.items():
                    k=kg*ka*km*kw
                    if k<1e-4:continue
                    ap(f'macrodetails/universal-{g}-{a}-{m}-{w}',k)
                    for h,kh in H.items():ap(f'macrodetails/height/{g}-{a}-{m}-{w}-{h}',k*kh)
                    for p,kp in P.items():ap(f'macrodetails/proportions/{g}-{a}-{m}-{w}-{p}',k*kp)
                    if g=='female':
                        for c,kc in tri(cup,'mincup','averagecup','maxcup').items():
                            for f,kf in tri(firm,'minfirmness','averagefirmness','maxfirmness').items():ap(f'breast/female-{a}-{m}-{w}-{c}-{f}',k*kc*kf)
    for n,k in (extra or {}).items():
        t=target(n)
        if t is None:print('no target',n);continue
        V[t[0]]+=t[1]*k
    return V
class Cloth:pass
@functools.lru_cache(None)
def cloth(d,n=None):
    n=n or os.path.basename(d);p=ROOT+'as/'+d+'/'+n+'.mhclo';c=Cloth();c.name=n;c.dir=ROOT+'as/'+d+'/'
    sc={};I=[];W=[];D=[];dl=set();mode='';z=50
    for l in open(p,encoding='utf8',errors='ignore'):
        s=l.split()
        if not s or s[0][0]=='#':continue
        if s[0] in('x_scale','y_scale','z_scale'):sc[s[0][0]]=(int(s[1]),int(s[2]),float(s[3]))
        elif s[0]=='obj_file':c.obj=c.dir+s[1]
        elif s[0]=='z_depth':z=int(s[1])
        elif s[0]=='verts':mode='v'
        elif s[0]=='delete_verts':mode='d'
        elif s[0]=='material':c.mat=s[1]
        elif mode=='v' and s[0].lstrip('-').isdigit():
            if len(s)==1:i=int(s[0]);I.append([i,i,i]);W.append([1,0,0]);D.append([0,0,0])
            else:I.append([int(x) for x in s[:3]]);W.append([float(x) for x in s[3:6]]);D.append([float(x) for x in s[6:9]] if len(s)>=9 else [0,0,0])
        elif mode=='d':
            t=l.replace('-',' - ').split();k=0
            while k<len(t):
                if k+2<len(t) and t[k+1]=='-':dl.update(range(int(t[k]),int(t[k+2])+1));k+=3
                else:dl.add(int(t[k]));k+=1
    c.sc=sc;c.I=np.array(I);c.Wt=np.array(W);c.D=np.array(D);c.dele=dl;c.z=z
    c.V0,c.T,c.F,c.FT,_=loadobj(c.obj);assert len(c.V0)==len(c.I),(n,len(c.V0),len(c.I));return c
def fit(c,V):
    s=np.array([abs(V[c.sc[k][0],i]-V[c.sc[k][1],i])/c.sc[k][2] if k in c.sc else 1. for i,k in enumerate('xyz')])
    return (V[c.I]*c.Wt[:,:,None]).sum(1)+c.D*s
def cw(c):
    """bone weights of a garment from what it is pinned to"""
    b=base();n=len(c.I);r=np.repeat(np.arange(n),3);w=np.clip(c.Wt.astype(float),0,None);w/=np.maximum(w.sum(1,keepdims=True),1e-6)
    return sparse.csr_matrix((w.ravel(),(r,c.I.ravel())),shape=(n,len(b.V)))@b.W
# ---------- skeleton ----------
class Rig:
    def __init__(s,V):
        b=base();J={k:V[v].mean(0) for k,v in b.joints.items()}
        s.h=np.array([J[b.bones[k]['head']] for k in b.order]);s.t=np.array([J[b.bones[k]['tail']] for k in b.order]);s.b=b
    def H(s,k):return s.h[s.b.bi[k]]
    def Tl(s,k):return s.t[s.b.bi[k]]
def rot(ax,a):
    ax=np.asarray(ax,float);ax=ax/np.linalg.norm(ax);x,y,z=ax;c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def nrm(v):v=np.asarray(v,float);return v/np.linalg.norm(v)
def swing(a,b):
    """least rotation that takes direction a to b"""
    a=nrm(a);b=nrm(b);c=np.cross(a,b);s=np.linalg.norm(c);d=a@b
    if s<1e-8:
        if d>0:return np.eye(3)
        q=np.cross(a,[1,0,0]);q=q if np.linalg.norm(q)>.1 else np.cross(a,[0,1,0]);return rot(q,np.pi)
    return rot(c/s,np.arctan2(s,d))
def frame(u,n):
    u=nrm(u);n=np.asarray(n,float);n=nrm(n-u*(n@u));return np.stack([u,n,np.cross(u,n)],1)
def slerpR(R,k):
    """a fraction of a rotation"""
    a=np.arccos(np.clip((np.trace(R)-1)/2,-1,1))
    if a<1e-6:return np.eye(3)
    ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])
    if np.linalg.norm(ax)<1e-6:return np.eye(3)
    return rot(ax,a*k)
class Pose:
    """global rotations per bone; anything not set follows its parent"""
    def __init__(s,rig):s.r=rig;s.R={};s.move=np.zeros(3)
    def set(s,k,R):s.R[k]=R;return s
    def G(s,k):
        b=s.r.b
        while k:
            if k in s.R:return s.R[k]
            k=b.bones[k]['parent']
        return np.eye(3)
    def rel(s,k,L):
        """turn bone k by L (axes as in the rest pose) on top of its parent"""
        p=s.r.b.bones[k]['parent'];s.R[k]=(s.G(p) if p else np.eye(3))@L;return s
    def solve(s):
        b=s.r.b;n=len(b.order);G=np.zeros((n,3,3));P=np.zeros((n,3))
        for i,k in enumerate(b.order):
            p=b.par[i];G[i]=s.R[k] if k in s.R else (G[p] if p>=0 else np.eye(3))
            P[i]=(P[p]+G[p]@(s.r.h[i]-s.r.h[p])) if p>=0 else s.r.h[i]+s.move
        s.Gm=G;s.P=P;return s
    def pos(s,k,tail=False):
        i=s.r.b.bi[k];return s.P[i]+s.Gm[i]@((s.r.t[i]-s.r.h[i]) if tail else np.zeros(3))
    def skin(s,V,W):
        """linear blend"""
        W=W.tocsr();R=(W@s.Gm.reshape(len(s.Gm),9)).reshape(-1,3,3);o=s.P-np.einsum('nij,nj->ni',s.Gm,s.r.h);return np.einsum('nij,nj->ni',R,V)+W@o
# ---------- meshes ----------
class Mesh:
    """triangles with split corners: p, n, uv, W (bone weights), src vertex, c colour, tex"""
    def __init__(s,**k):s.__dict__.update(k)
def normals(P,I):
    n=np.zeros_like(P);a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]];f=np.cross(b-a,c-a)
    for i in range(3):np.add.at(n,I[:,i],f)
    l=np.linalg.norm(n,axis=1,keepdims=True);return n/np.maximum(l,1e-12)
def build(V,T,F,FT,W,keep=None):
    """polygons -> triangles, corners split where the texture is cut; normals stay smooth across the cut"""
    key={};src=[];uv=[];I=[]
    for q,(f,t) in enumerate(zip(F,FT)):
        if keep is not None and not keep[q]:continue
        ix=[]
        for v,u in zip(f,t):
            k=(v,u)
            if k not in key:key[k]=len(src);src.append(v);uv.append(T[u])
            ix.append(key[k])
        for j in range(1,len(ix)-1):I.append([ix[0],ix[j],ix[j+1]])
    src=np.array(src);I=np.array(I);n=normals(V,src[I])
    return Mesh(p=V[src],n=n[src],uv=np.array(uv),I=I,src=src,W=W[src])
def renorm(m):
    """fresh normals after posing, smooth over texture cuts"""
    _,inv=np.unique(np.round(m.src).astype(int),return_inverse=True);k=inv.max()+1;P=np.zeros((k,3));P[inv]=m.p;m.n=normals(P,inv[m.I])[inv];return m
def simplify(m,tris,err=.05,attr=None,aw=None,lock=None,Q=None,nw=.5,uw=1.2):
    import meshoptimizer as mo,ctypes as ct
    from meshoptimizer import simplifier as ms
    f=ms.lib.meshopt_simplifyWithAttributes;f.restype=ct.c_size_t;pu=ct.POINTER(ct.c_uint);pf=ct.POINTER(ct.c_float);z=ct.c_size_t;f.argtypes=[pu,pu,z,pf,z,z,pf,z,pf,z,ct.POINTER(ct.c_ubyte),z,ct.c_float,ct.c_uint,pf]
    I=m.I.astype(np.uint32).ravel();P=(m.p if Q is None else Q).astype(np.float32);P=P-P.mean(0);A=[m.n];w=[nw]*3
    A.append(m.uv);w+=[uw]*2
    if attr is not None:A.append(attr);w+=list(aw)
    A=np.concatenate(A,1).astype(np.float32);d=np.zeros(len(I),np.uint32);e=np.zeros(1,np.float32)
    P=np.ascontiguousarray(P);A=np.ascontiguousarray(A)
    n=mo.simplify_with_attributes(d,I,P,A,np.array(w,np.float32),vertex_lock=lock,target_index_count=int(tris*3),target_error=err,options=0,result_error=e)
    I=d[:n].reshape(-1,3).astype(int);u,inv=np.unique(I,return_inverse=True)
    r=Mesh(p=m.p[u],n=m.n[u],uv=m.uv[u],I=inv.reshape(-1,3),src=m.src[u],W=m.W[u])
    for k in ('c','j','mt'):
        if hasattr(m,k):setattr(r,k,getattr(m,k)[u])
    r.err=float(e[0]);return r
def join(L):
    o=0;p=[];n=[];uv=[];I=[];src=[];W=[];ex={k:[] for k in('c','j','mt')}
    so=0
    for m in L:
        p.append(m.p);n.append(m.n);uv.append(m.uv);I.append(m.I+o);src.append(m.src+so);W.append(m.W);o+=len(m.p);so+=int(m.src.max())+1
        for k in ex:
            if hasattr(m,k):ex[k].append(getattr(m,k))
    r=Mesh(p=np.concatenate(p),n=np.concatenate(n),uv=np.concatenate(uv),I=np.concatenate(I),src=np.concatenate(src),W=sparse.vstack(W).tocsr())
    for k,v in ex.items():
        if len(v)==len(L):setattr(r,k,np.concatenate(v))
    return r
