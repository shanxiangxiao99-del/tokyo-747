"""Turning a human into a crash-test dummy: calm face, rubber joints, marks; ribbons laid on surfaces; writing packs."""
from pose import *
import trimesh,struct
from trimesh.ray.ray_pyembree import RayMeshIntersector
SKIN=(0.60,0.315,0.095);RUB=(0.012,0.013,0.015);YEL=(0.86,0.55,0.03);BLK=(0.010,0.011,0.012);GOLD=(0.62,0.40,0.09)   # linear
def mix_(a,b,t):return a+(b-a)*t
def srgb(h):
    h=h.lstrip('#');c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]);return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))
def fitw(c,V):
    """fit a garment to a body that is already in game axes"""
    s=np.array([abs(V[c.sc[k][0],i]-V[c.sc[k][1],i])/c.sc[k][2] for i,k in enumerate('xyz')]);D=c.D*s;D[:,0]*=-1;D[:,2]*=-1;return (V[c.I]*c.Wt[:,:,None]).sum(1)+D
@functools.lru_cache(None)
def adj():
    b=base();r=[];c=[]
    for i in b.body:
        f=b.F[i];n=len(f)
        for j in range(n):r+=[f[j],f[(j+1)%n]];c+=[f[(j+1)%n],f[j]]
    A=sparse.csr_matrix((np.ones(len(r)),(r,c)),shape=(len(b.V),)*2);A.data[:]=1;d=np.asarray(A.sum(1)).ravel();d[d==0]=1;return sparse.diags(1/d)@A
def smooth(V,w,n=12):
    A=adj();V=V.copy();w=w[:,None]
    for _ in range(n):V=V+(A@V-V)*w*.6;
    return V
def calm(V):
    """closed lids, flat lips: the features of a dummy are only hinted at"""
    V=V.copy();b=base()
    for n,k in (('expression/units/caucasian/eye-left-closure',1),('expression/units/caucasian/eye-right-closure',1),('expression/units/caucasian/mouth-compression',.35)):
        t=target(n);V[t[0]]+=t[1]*k
    r=Rig(V)
    J=lambda k:r.H(k);w=np.zeros(len(V));ew=(J('eye.L')+J('eye.R'))/2;hd=base().W[:,b.bi['head']]
    for c,rad,k in ((r.Tl('eye.L'),.24,1.),(r.Tl('eye.R'),.24,1.),(r.Tl('oris01') if 'oris01' in b.bi else r.Tl('jaw'),.26,.75)):
        d=np.linalg.norm((V-c)*[1,1.25,.8],axis=1);w=np.maximum(w,k*np.clip(1.6-d/rad,0,1))
    w[13380:]=0;return smooth(V,w,26)
def raym(P,I):return RayMeshIntersector(trimesh.Trimesh(P,I,process=False))
def hidden(P,I,occ=None,n=48,far=.25,eps=.0015,seed=1,both=False):
    """faces from which nothing outside can be seen. occ: (P,I) of everything that can hide them"""
    OP,OI=occ if occ else (P,I);rm=raym(OP,OI);R=np.random.RandomState(seed);a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]];N=np.cross(b-a,c-a);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12);C=(a+b+c)/3;vis=np.zeros(len(I),bool)
    for k in range(n):
        q=~vis
        if not q.any():break
        d=R.randn(3);d/=np.linalg.norm(d);D=np.tile(d,(q.sum(),1));s=np.sign((D*N[q]).sum(1));
        if not both:D=D*s[:,None];D=D+N[q]*.15;D/=np.linalg.norm(D,axis=1,keepdims=True)
        w=R.dirichlet([1,1,1],size=q.sum());o=a[q]*w[:,:1]+b[q]*w[:,1:2]+c[q]*w[:,2:]
        o=o+N[q]*eps*(np.sign((D*N[q]).sum(1))[:,None]);h=rm.intersects_any(o,D);i=np.flatnonzero(q);vis[i[~h]]=True
    return ~vis
def cutf(m,keep):
    I=m.I[keep];u,inv=np.unique(I,return_inverse=True);r=Mesh(p=m.p[u],n=m.n[u],uv=m.uv[u],I=inv.reshape(-1,3),src=m.src[u],W=m.W[u])
    if hasattr(m,'c'):r.c=m.c[u]
    return r
def subdiv(m,sel=None,k=.5):
    """one step of loop-like refinement (all faces, or those selected) with smoothing toward the curved surface (PN style)"""
    I=m.I;E={};p=[*m.p];n=[*m.n];uv=[*m.uv];src=[*m.src];c=[*m.c] if hasattr(m,'c') else None;rows=[];W=m.W.tocsr();mx=int(m.src.max())+1;sk={}
    if sel is None:sel=np.ones(len(I),bool)
    es=set()
    for f in I[sel]:
        for a,b in ((f[0],f[1]),(f[1],f[2]),(f[2],f[0])):es.add((min(a,b),max(a,b)))
    # edges shared through the texture cut have to be split alike
    gl={}
    for a,b in es:gl[(min(m.src[a],m.src[b]),max(m.src[a],m.src[b]))]=1
    A=[];B=[]
    def mid(a,b):
        k0=(min(a,b),max(a,b))
        if k0 in E:return E[k0]
        a,b=k0;d=m.p[b]-m.p[a];q=(m.p[a]+m.p[b])/2+((m.n[a]@d)*m.n[a]*1.-(m.n[b]@d)*m.n[b]*1.)*0.125*(k*2);E[k0]=len(p);p.append(q);v=m.n[a]+m.n[b];n.append(v/max(np.linalg.norm(v),1e-9));uv.append((m.uv[a]+m.uv[b])/2)
        g=(min(m.src[a],m.src[b]),max(m.src[a],m.src[b]))
        if g not in sk:sk[g]=mx+len(sk)
        src.append(sk[g]);A.append(a);B.append(b)
        if c is not None:c.append((m.c[a]+m.c[b])/2)
        return E[k0]
    out=[]
    for f in I:
        q=[(min(m.src[f[i]],m.src[f[(i+1)%3]]),max(m.src[f[i]],m.src[f[(i+1)%3]])) in gl for i in range(3)];nq=sum(q)
        if nq==0:out.append(f);continue
        if nq==3:
            a,b,d=mid(f[0],f[1]),mid(f[1],f[2]),mid(f[2],f[0]);out+=[[f[0],a,d],[a,f[1],b],[d,b,f[2]],[a,b,d]]
        elif nq==1:
            i=q.index(True);x,y,z=f[i],f[(i+1)%3],f[(i+2)%3];a=mid(x,y);out+=[[x,a,z],[a,y,z]]
        else:
            i=q.index(False);x,y,z=f[i],f[(i+1)%3],f[(i+2)%3];a,b=mid(y,z),mid(z,x);out+=[[x,y,a],[x,a,b],[b,a,z]]
    W=sparse.vstack([W,(W[A]+W[B])*.5]).tocsr() if A else W
    r=Mesh(p=np.array(p),n=np.array(n),uv=np.array(uv),I=np.array(out),src=np.array(src),W=W)
    if c is not None:r.c=np.array(c)
    return r
def loops(m,o,ax):
    """where a plane cuts a mesh: closed or open lines of (point, source vertex pair, weight)"""
    ax=nrm(ax);d=(m.p-o)@ax;I=m.I;s=d[I]>0;cr=np.flatnonzero(s.any(1)&~s.all(1));seg=[];key={};P=[];Q=[]
    def pt(a,b):
        ka,kb=m.src[a],m.src[b];k=(ka,kb) if ka<kb else (kb,ka)
        if k not in key:
            t=d[a]/(d[a]-d[b]);key[k]=len(P);P.append(m.p[a]*(1-t)+m.p[b]*t);Q.append((a,b,t))
        return key[k]
    nb={}
    for f in I[cr]:
        e=[pt(f[i],f[(i+1)%3]) for i in range(3) if (d[f[i]]>0)!=(d[f[(i+1)%3]]>0)]
        if len(e)==2 and e[0]!=e[1]:nb.setdefault(e[0],[]).append(e[1]);nb.setdefault(e[1],[]).append(e[0])
    P=np.array(P);seen=set();out=[]
    for st in sorted(nb,key=lambda k:len(nb[k])):
        if st in seen:continue
        L=[st];seen.add(st)
        while True:
            n=[x for x in nb[L[-1]] if x not in seen]
            if not n:break
            L.append(n[0]);seen.add(n[0])
        if len(L)>5:out.append((P[L],[Q[i] for i in L],L[0] in nb[L[-1]]))
    return out
def resample(P,n,closed=True):
    Q=np.vstack([P,P[:1]]) if closed else P;s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))];t=np.linspace(0,s[-1],n+1)[:-1] if closed else np.linspace(0,s[-1],n)
    return np.stack([np.interp(t,s,Q[:,i]) for i in range(3)],1)
def blur(P,k=2,closed=True):
    for _ in range(k):
        if closed:P=(np.roll(P,1,0)+2*P+np.roll(P,-1,0))/4
        else:P=np.vstack([P[:1],(P[:-2]+2*P[1:-1]+P[2:])/4,P[-1:]])
    return P
def nearW(m,P):
    from scipy.spatial import cKDTree
    return m.W[cKDTree(m.p).query(P)[1]]
def ribbon(m,P,ax,w,e,col,prof=None,closed=True,cen=None,out=None):
    """a band of width w lying on the line P, standing e off the surface. ax: across the band"""
    n=len(P);T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);ax=np.broadcast_to(np.asarray(ax,float),P.shape);ax=ax-T*(ax*T).sum(1,keepdims=True);ax=ax/np.linalg.norm(ax,axis=1,keepdims=True)
    N=np.cross(T,ax)
    if out is None:
        c=P.mean(0) if cen is None else cen;f=((P-c)*N).sum(1).mean()
    else:f=(out*N).sum(1).mean()
    if f<0:N=-N
    pr=prof or [(-.5,-1.2),(-.46,.75),(-.3,1.),(.3,1.),(.46,.75),(.5,-1.2)];k=len(pr);p=[];nn=[];I=[]
    for j,(a,b) in enumerate(pr):
        p.append(P+ax*a*w+N*b*e);v=ax*(np.sign(a)*max(0,abs(a)-.36)*5)+N*(1 if b>0 else .1);nn.append(v/np.linalg.norm(v,axis=1,keepdims=True))
    p=np.concatenate(p);nn=np.concatenate(nn);m_=n if closed else n-1
    for j in range(k-1):
        for i in range(m_):
            a,b=j*n+i,j*n+(i+1)%n;c,d=a+n,b+n;I+=[[a,b,d],[a,d,c]]
    I=np.array(I);a,b,c=p[I[:,0]],p[I[:,1]],p[I[:,2]]
    if ((np.cross(b-a,c-a)*nn[I[:,0]]).sum(1)).mean()<0:I=I[:,::-1]
    return Mesh(p=p,n=nn,uv=np.zeros((len(p),2)),I=I,src=np.arange(len(p)),W=nearW(m,p),c=np.tile(col,(len(p),1)))
def ring(m,o,ax,w,e,col,n=20,near=None,bl=0,**k):
    L=loops(m,o,ax);
    if not L:return None
    c=near if near is not None else o
    P=min(L,key=lambda q:np.linalg.norm(q[0].mean(0)-c)+(0 if q[2] else .02))[0];return ribbon(m,blur(resample(P,n),bl),ax,w,e,col,**k)
def solid(p,I,col,W,sm=True):
    p=np.asarray(p,float);I=np.asarray(I)
    n=normals(p,I);return Mesh(p=p,n=n,uv=np.zeros((len(p),2)),I=I,src=np.arange(len(p)),W=sparse.vstack([W]*len(p)).tocsr(),c=np.tile(col,(len(p),1)))
def oneW(k):
    b=base();return sparse.csr_matrix(([1.],([0],[b.bi[k]])),shape=(1,len(b.order)))
def lathe(R,H,n,o,ax,col,W,sx=1,sz=1,up=None):
    """rings of radius R at height H about an axis"""
    ax=nrm(ax);u=nrm(np.cross(ax,up if up is not None else ([0,0,1] if abs(ax[2])<.9 else [1,0,0])));v=np.cross(ax,u);t=np.arange(n)/n*2*np.pi;p=[];I=[]
    for r,h in zip(R,H):p.append(o+ax*h+(u*np.cos(t)[:,None]*sx+v*np.sin(t)[:,None]*sz)*r)
    p=np.concatenate(p)
    for j in range(len(R)-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n;I+=[[a,b,b+n],[a,b+n,a+n]]
    I=np.array(I);a,b,c=p[I[:,0]],p[I[:,1]],p[I[:,2]];ce=o+ax*np.mean(H)
    if ((np.cross(b-a,c-a)*((a+b+c)/3-ce)).sum(1)).mean()<0:I=I[:,::-1]
    return solid(p,I,col,W)
def tube(P,r,k,col,W,closed=False,flat=1,up=None):
    P=np.asarray(P,float);n=len(P);T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.zeros_like(P);v=np.asarray(up if up is not None else ([0,1,0] if abs(T[0][1])<.8 else [1,0,0]),float)
    for i in range(n):v=v-T[i]*(v@T[i]);v/=np.linalg.norm(v);u[i]=v
    w=np.cross(T,u);t=np.arange(k)/k*2*np.pi;r=np.broadcast_to(r,(n,));p=(P[:,None]+(u[:,None]*np.cos(t)[None,:,None]*flat+w[:,None]*np.sin(t)[None,:,None])*r[:,None,None]).reshape(-1,3);I=[]
    for i in range(n if closed else n-1):
        for j in range(k):
            a,b=i*k+j,i*k+(j+1)%k;c,d=((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k;I+=[[a,d,b],[a,c,d]]
    if not closed:
        for e,s in ((0,1),(n-1,-1)):
            for j in range(1,k-1):I.append([e*k,e*k+(j if s<0 else j+1),e*k+(j+1 if s<0 else j)][::-1])
    I=np.array(I);a,b,c=p[I[:,0]],p[I[:,1]],p[I[:,2]];i0=(I[:,0]//k)
    if ((np.cross(b-a,c-a)*((a+b+c)/3-P[i0])).sum(1)).mean()<0:I=I[:,::-1]
    m=solid(p,I,col,W);return m
def decal(m,o,d,rad,up=(0,1,0),e=.0006,far=.4):
    """the quartered mark, laid on the surface: seen from o in direction d"""
    rm=trimesh.Trimesh(m.p,m.I,process=False);ri=RayMeshIntersector(rm);d=nrm(d);u=nrm(np.cross(d,up));v=np.cross(u,d);p=[];c=[];I=[]
    def drop(q):
        l,_,t=ri.intersects_location(np.array([o+q[0]*u+q[1]*v]),np.array([d]),multiple_hits=False)
        if not len(l):return None,None
        nn=rm.face_normals[t[0]];return l[0]-d*e,nn
    for k in range(4):
        b0=len(p);n=6;R=[0,.5,1.]
        for i in range(n+1):
            a=(k+i/n)*np.pi/2
            for r in R:p.append((np.cos(a)*r*rad,np.sin(a)*r*rad));c.append(YEL if k%2 else BLK)
        for i in range(n):
            for j in range(2):
                a,b=b0+i*3+j,b0+(i+1)*3+j;I+=[[a,b,b+1],[a,b+1,a+1]]
    b0=len(p);n=28
    for i in range(n):
        for r in (1.,1.13):a=i/n*2*np.pi;p.append((np.cos(a)*r*rad,np.sin(a)*r*rad));c.append(BLK)
    for i in range(n):
        a,b=b0+i*2,b0+((i+1)%n)*2;I+=[[a,b,b+1],[a,b+1,a+1]]
    D=[drop(q) for q in p];ok=[x[0] is not None for x in D]
    if not all(ok):
        z=np.mean([x[0] for x in D if x[0] is not None],0)
        D=[x if x[0] is not None else (z,-d) for x in D]
    P=np.array([x[0] for x in D]);N=np.array([x[1] for x in D]);N=N+(-d)*.5;N/=np.linalg.norm(N,axis=1,keepdims=True);I=np.array(I);a,b,cc=P[I[:,0]],P[I[:,1]],P[I[:,2]]
    f=(np.cross(b-a,cc-a)@d)>0;I[f]=I[f][:,::-1]
    return Mesh(p=P,n=N,uv=np.zeros((len(P),2)),I=I,src=np.arange(len(P)),W=nearW(m,P),c=np.array(c,float))
# ---------- packs: one file, a JSON head and quantised arrays ----------
def oct8(n):
    n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-9);x,y=n[:,0].copy(),n[:,1].copy();q=n[:,2]<0;x[q],y[q]=(1-np.abs(n[q,1]))*np.where(n[q,0]>=0,1,-1),(1-np.abs(n[q,0]))*np.where(n[q,1]>=0,1,-1);return np.round(np.stack([x,y],1)*127).astype(np.int8)
def weights4(W,mp,nb):
    """merge the rig's bones into nb and keep four"""
    M=sparse.csr_matrix((np.ones(len(mp)),(np.arange(len(mp)),mp)),shape=(len(mp),nb));D=np.asarray((W@M).todense());i=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,i,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);q=np.floor(w*255+.5).astype(int);q[:,0]+=255-q.sum(1);i[q==0]=0;return i.astype(np.uint8),np.clip(q,0,255).astype(np.uint8)
def order(m):
    """indices and corners in an order the card likes and gzip too"""
    import meshoptimizer as mo
    I=m.I.astype(np.uint32).ravel();d=np.zeros_like(I);mo.optimize_vertex_cache(d,I,vertex_count=len(m.p));u,f=np.unique(d,return_index=True);o=d[np.sort(f)];inv=np.zeros(len(m.p),int);inv[o]=np.arange(len(o))
    r=Mesh(p=m.p[o],n=m.n[o],uv=m.uv[o],I=inv[d].reshape(-1,3),src=m.src[o],W=m.W[o])
    for k in('c','j','mt','a'):
        if hasattr(m,k):setattr(r,k,getattr(m,k)[o])
    return r
class Pack:
    def __init__(s):s.h={'m':{}};s.b=bytearray()
    def arr(s,a):
        while len(s.b)%4:s.b.append(0)
        o=len(s.b);s.b.extend(np.ascontiguousarray(a).tobytes());return o
    def mesh(s,name,m,skin=None,uv=False,col=True,extra=None):
        m=order(m);lo=m.p.min(0);sz=np.maximum(m.p.max(0)-lo,1e-6);q=np.round((m.p-lo)/sz*65535).astype(np.uint16);assert len(m.p)<65536
        d=dict(nv=len(m.p),ni=int(m.I.size),lo=[round(float(x),6) for x in lo],sz=[round(float(x),6) for x in sz],p=s.arr(q),n=s.arr(oct8(m.n)))
        if uv:d['uv']=s.arr(np.round(np.clip(np.stack([m.uv[:,0],m.uv[:,1]],1),0,1)*65535).astype(np.uint16))
        if col and hasattr(m,'c'):d['c']=s.arr(np.round(np.sqrt(np.clip(m.c,0,1))*255).astype(np.uint8))
        if skin:i,w=weights4(m.W,*skin);d['si']=s.arr(i);d['sw']=s.arr(w)
        for k,(a,t) in (extra or {}).items():d[k]=s.arr(a(m) if callable(a) else a)
        d['i']=s.arr(m.I.astype(np.uint16));s.h['m'][name]=d;return m
    def save(s,p):
        """the pack itself, and the same as text (some web hosts hand out no .bin): that one goes into game/"""
        import base64
        j=json.dumps(s.h,separators=(',',':')).encode();j+=b' '*((4-(len(j)+8)%4)%4);B=b'HMPK'+struct.pack('<I',len(j))+j+bytes(s.b);open(p,'wb').write(B);q=os.path.splitext(p)[0]+'.json';json.dump({'d':base64.b64encode(B).decode()},open(q,'w'),separators=(',',':'));print(p,len(B),q,os.path.getsize(q))
def clip(m,o,ax):
    """keep what lies on the side ax points to; the edge is cut exactly along the plane"""
    ax=nrm(ax);d=(m.p-o)@ax;p=[*m.p];n=[*m.n];uv=[*m.uv];src=[*m.src];c=[*m.c] if hasattr(m,'c') else None;A=[];B=[];T=[];K={};mx=int(m.src.max())+1;S={};I=[]
    def cutp(a,b):
        k=(min(a,b),max(a,b))
        if k in K:return K[k]
        a,b=k;t=d[a]/(d[a]-d[b]);K[k]=len(p);p.append(m.p[a]*(1-t)+m.p[b]*t);v=m.n[a]*(1-t)+m.n[b]*t;n.append(v/np.linalg.norm(v));uv.append(m.uv[a]*(1-t)+m.uv[b]*t);g=(min(m.src[a],m.src[b]),max(m.src[a],m.src[b]));S.setdefault(g,mx+len(S));src.append(S[g]);A.append(a);B.append(b);T.append(t)
        if c is not None:c.append(m.c[a]*(1-t)+m.c[b]*t)
        return K[k]
    for f in m.I:
        s=[d[i]>=0 for i in f];k=sum(s)
        if k==3:I.append(f)
        elif k==1:
            i=s.index(True);x,y,z=f[i],f[(i+1)%3],f[(i+2)%3];I.append([x,cutp(x,y),cutp(x,z)])
        elif k==2:
            i=s.index(False);x,y,z=f[i],f[(i+1)%3],f[(i+2)%3];a,b=cutp(x,y),cutp(x,z);I+=[[a,y,z],[a,z,b]]
    W=m.W.tocsr();A,B,T=np.array(A,int),np.array(B,int),np.array(T)
    if len(A):W=sparse.vstack([W,sparse.diags(1-T)@W[A]+sparse.diags(T)@W[B]]).tocsr()
    r=Mesh(p=np.array(p),n=np.array(n),uv=np.array(uv),I=np.array(I),src=np.array(src),W=W)
    if c is not None:r.c=np.array(c)
    return cutf(r,np.ones(len(r.I),bool))
def posem(B,m):
    R=(m.W@B.Gm.reshape(len(B.Gm),9)).reshape(-1,3,3);m.p=B.skin(m.p,m.W);n=np.einsum('nij,nj->ni',R,m.n);m.n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);return m
def paint(m,c):m.c=np.tile(np.asarray(c,float),(len(m.p),1));return m
def mixW(L):
    """weights from a list of (bone, share)"""
    s=sum(k for _,k in L);return sum(oneW(b)*(k/s) for b,k in L)
def parts(m):
    """connected pieces: label per face"""
    from scipy.sparse.csgraph import connected_components
    a=m.src[m.I];n=int(m.src.max())+1;g=sparse.csr_matrix((np.ones(len(a)*2),(np.r_[a[:,0],a[:,1]],np.r_[a[:,1],a[:,2]])),shape=(n,n));return connected_components(g,directed=False)[1][a[:,0]]
