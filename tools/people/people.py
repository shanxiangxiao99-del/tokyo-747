from wardrobe import *
AT=None
def atlas():
    global AT
    if AT is None:
        d=pickle.load(open(ROOT+'atlas.pkl','rb'));AT=d
        for k,(b,p) in list(d['items'].items()):
            i=Item(k,None,b,1);i.pos=p;d['items'][k]=i
    return AT
def tri_poly(F,keep=None):
    n=np.array([len(f)-2 for f in F]);i=np.repeat(np.arange(len(F)),n)
    if keep is not None:i=i[np.repeat(np.asarray(keep,bool),n)]
    return i
def put(m,item,lab=None,box=None):
    it=atlas()['items'][item]
    if lab is None:lab=np.zeros(len(m.p),int)
    m.uv=move(it,m.uv,lab);return m
def lin(c):c=np.asarray(c,float);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def garment(n,V,kind='clothes'):
    c=cloth(kind+'/'+n);m=build(fitw(c,V),c.T,c.F,c.FT,cw(c));q=tri_poly(c.F);l=atlas()['lab'][('h_' if kind=='hair' else '')+n];L=np.zeros(len(m.p),int);L[m.I.ravel()]=np.repeat(l[q],3)
    g=np.zeros(len(m.p),np.uint8)
    if kind=='clothes' and n in atlas()['grp']:
        G=atlas()['grp'][n];N=len(G)
        cu=m.uv[m.I].mean(1);gf=G[np.clip(((1-cu[:,1])*N).astype(int),0,N-1),np.clip((cu[:,0]*N).astype(int),0,N-1)]
        # a face has one dye; corners that border on two take the bigger share
        cnt=np.zeros((len(m.p),8));np.add.at(cnt,(m.I.ravel(),np.repeat(gf,3)),1);g=cnt.argmax(1).astype(np.uint8)
    elif kind=='hair':g[:]=4
    elif n.startswith('shoes'):g[:]=5 if n in('shoes04','shoes05','shoes01') else 0
    put(m,('h_' if kind=='hair' else '')+n,L);m.c=np.ones((len(m.p),3));m.mt=g;return m,c
def body(V,dele,skin,dummy=False):
    b=base();keep=np.array([g=='body' and not all(v in dele for v in f) for g,f in zip(b.G,b.F)]);m=build(V,b.T,b.F,b.FT,b.W,keep);cu=m.uv[m.I].mean(1);hd=(cu[:,0]>.639)&(cu[:,1]>.148)&(cu[:,1]<.82);hL=(cu[:,0]>.566)&(cu[:,0]<.7645)&(cu[:,1]<.2)&~hd;hR=(cu[:,0]>.358)&(cu[:,0]<=.566)&(cu[:,1]<.2)&~hd
    mou=((cu[:,0]>.756)&(cu[:,1]<.14))|((cu[:,0]<.155)&(cu[:,1]>.54)&(cu[:,1]<.64)&False);out=[]
    sc=(.60,.33,.17)
    if not dummy:
        a=rd(ROOT+'as/skins/'+SKINS[skin][0]+'.png');h,w=a.shape[:2];q=a[int(h*.55):int(h*.62),int(w*.30):int(w*.45),:3].reshape(-1,3).mean(0);q2=a[int(h*.48):int(h*.56),int(w*.80):int(w*.83),:3].reshape(-1,3).mean(0);sc=lin((q*.4+q2*.6)[::-1])
    for k,f in (('s_',hd&~mou),('p_',hL),('pR',hR),('b',~hd&~hL&~hR&~mou)):
        if not f.any():continue
        x=cutf(m,f);x.c=np.ones((len(x.p),3));x.mt=np.zeros(len(x.p),np.uint8)
        if k=='pR':x.uv=np.stack([1.124-x.uv[:,0],x.uv[:,1]],1);put(x,'p_'+skin)
        elif k=='b':
            if dummy:put(x,'b_dum')
            else:x.uv=np.full((len(x.p),2),.5);put(x,'white');x.c=np.tile(sc,(len(x.p),1));
        else:put(x,k+skin)
        if not dummy:x.mt[:]=6
        x.part=k;out.append(x)
    return out,sc
def eyes(V,dummy):
    if dummy:
        r=Rig(V);L=[]
        for q in 'LR':c=r.H('eye.'+q);t=r.Tl('eye.'+q);rad=.0126;e=lathe(rad*np.sin(np.linspace(.02,1.3,3)),rad*np.cos(np.linspace(.02,1.3,3)),7,c-nrm(t-c)*.0004,nrm(t-c),lin([.80,.61,.36]),oneW('head'));e.uv=np.full((len(e.p),2),.5);put(e,'white');e.mt=np.zeros(len(e.p),np.uint8);L.append(e)
        mo=r.Tl('oris01');t=np.linspace(-1,1,5);e=lathe(.0062*np.sqrt(np.maximum(1-t**2,0))+1e-5,t*.0225,6,mo+np.array([0,.0005,.0074]),[1,0,0],lin([.62,.44,.24]),oneW('head'));e.uv=np.full((len(e.p),2),.5);put(e,'white');e.mt=np.zeros(len(e.p),np.uint8);L.append(e)
        return L
    c=cloth('eyes/low-poly');m=build(fitw(c,V),c.T,c.F,c.FT,cw(c));put(m,'eye');m.c=np.ones((len(m.p),3));m.mt=np.zeros(len(m.p),np.uint8);return [m]
def marks(V,hm):
    """quartered marks as small flat pieces"""
    r=Rig(V);ey=(r.H('eye.L')+r.H('eye.R'))/2;ri=raym(hm.p,hm.I);TM=trimesh.Trimesh(hm.p,hm.I,process=False);L=[]
    for o,d,rad in ((np.array([-.25,ey[1]+.019,ey[2]+.039]),(1,0,0),.0165),(np.array([.25,ey[1]+.019,ey[2]+.039]),(-1,0,0),.0165),(np.array([0,ey[1]+.0365,ey[2]-.2]),(0,-.08,1),.0135)):
        d=nrm(d);l,_,t=ri.intersects_location(np.array([o]),np.array([d]),multiple_hits=False)
        if not len(l):continue
        n=TM.face_normals[t[0]];n=nrm(n-d*.6);u=nrm(np.cross([0,1,0],n));v=np.cross(n,u);c=l[0]+n*.0022;p=np.array([c-u*rad-v*rad,c+u*rad-v*rad,c+u*rad+v*rad,c-u*rad+v*rad]);e=Mesh(p=p,n=np.tile(n,(4,1)),uv=np.array([[0,0],[1,0],[1,1],[0,1.]]),I=np.array([[0,1,2],[0,2,3]]),src=np.arange(4),W=sparse.vstack([oneW('head')]*4).tocsr(),c=np.ones((4,3)),mt=np.zeros(4,np.uint8));put(e,'mark');L.append(e)
    return L
def occl(P,N,rm,n=72,far=.6,seed=3):
    R=np.random.RandomState(seed);o=np.zeros(len(P));w=np.zeros(len(P))
    for i in range(n):
        d=R.randn(3);d/=np.linalg.norm(d);D=np.tile(d,(len(P),1));s=(D*N).sum(1);D=D*np.sign(s)[:,None];c=np.abs(s)
        l,ir,_=rm.intersects_location(P+N*.003+D*.002,D,multiple_hits=False);t=np.full(len(P),9.);t[ir]=np.linalg.norm(l-P[ir],axis=1);o+=c*np.clip(t/far,0,1)**.5;w+=c
    return o/w
BUD={0:dict(head=1350,hair=640,hand=150,arm=170,clothes=1050,shoes=210,hat=620,bag=230),1:dict(head=130,hair=96,hand=16,arm=34,clothes=230,shoes=36,hat=44,bag=44),2:dict(head=30,hair=26,hand=8,arm=10,clothes=74,shoes=14,hat=16,bag=12)}
def char(S,lods=(0,1),B=None,keep_full=False):
    """S: dict(h=human params, skin, clothes, shoes, hair, dummy). Rest pose, feet on the ground"""
    dm=S.get('dummy');V=human(**S['h']);V=world(calm(V) if dm else V,.1);dl=set();G=[]
    for n in S['clothes']:m,c=garment(n,V);dl|=c.dele;G.append(('clothes',m))
    if S.get('shoes'):
        m,c=garment(S['shoes'],V);d_=c.dele
        if S.get('bare'):
            # no socks: the leg goes down into the shoe
            sy=V[13380:,1].min() if False else m.p[:,1].min();l=parts(m);ce=m.p[m.I].mean(1);ks=np.ones(len(m.I),bool)
            for q in np.unique(l):
                f=l==q
                if m.p[m.I[f]][:,:,1].max()>sy+.135:ks[f]=False
            m=cutf2(m,ks) if ks.any() else m;d_={v for v in d_ if V[v,1]<sy+.075}
        dl|=d_;G.append(('shoes',m))
    if S.get('hair') and not dm:m,c=garment(S['hair'],V,'hair');G.append(('hair',m))
    if S.get('mod'):S['mod'](G,V)
    bs,sc=body(V,dl,'dum' if dm else S['skin'],dm);E_=eyes(V,dm)
    for x in bs:G.append(({'s_':'head','p_':'hand','pR':'hand','b':'arm'}[x.part],x))
    y=min(m.p[:,1].min() for k,m in G if k in('shoes','arm','clothes'))
    allp=np.vstack([m.p for _,m in G]+[e.p for e in E_]);o=0;ai=[]
    for m in [m for _,m in G]+E_:ai.append(m.I+o);o+=len(m.p)
    ai=np.vstack(ai);hairless=[i for i,(k,_) in enumerate(G) if k!='hair'];oc=(np.vstack([G[i][1].p for i in hairless]+[e.p for e in E_]),None);o=0;q=[]
    for m in [G[i][1] for i in hairless]+E_:q.append(m.I+o);o+=len(m.p)
    oc=(oc[0],np.vstack(q));rm=raym(*oc);H=[]
    r=Rig(V);mo=r.Tl('oris01');global FC;FC=(r.H('eye.L')+r.H('eye.R'))/2+np.array([0,-.036,-.012])
    for k,m in G:
        if k!='hair':
            h=hidden(m.p,m.I,oc,n=70)
            if k=='head':ce=m.p[m.I].mean(1);h&=~((np.linalg.norm((ce-mo)*[.7,1,1],axis=1)<.022)&(ce[:,2]<mo[2]+.009))
            if k=='arm' and 'suit' in S['clothes'][0] and False:pass
            m=cutf2(m,~h)
        H.append((k,m))
    ha=[m for k,m in H if k=='hair']
    if ha:
        # the scalp goes a little deeper and takes the colour of the hair that covers it
        rh=raym(np.vstack([m.p for m in ha]),np.vstack([m.I for m in ha]) if len(ha)==1 else None)
        for k,m in H:
            if k=='head':
                N_=m.n;cv=np.zeros(len(m.p));R=np.random.RandomState(1)
                for i in range(9):
                    D=N_+R.randn(*N_.shape)*.22*(i>0);D/=np.linalg.norm(D,axis=1,keepdims=True);l_,ir,_=rh.intersects_location(m.p-N_*.004,D,multiple_hits=False);d=np.full(len(m.p),9.);d[ir]=np.linalg.norm(l_-m.p[ir],axis=1);cv+=(d<.034)
                cv/=9;e_=(r.H('eye.L')+r.H('eye.R'))/2;up=(m.p[:,1]>e_[1]-.055)&~((m.p[:,2]<e_[2]+.045)&(m.p[:,1]<e_[1]+.047)&(np.abs(m.p[:,0])<.07));q=(cv>.5)&up;m.p=m.p-N_*(np.clip(cv*1.6-.5,0,1)*up*.0065)[:,None];m.mt[q]=4;m.c[q]*=.6
    out={}
    for L in lods:
        P=[]
        by={}
        for k,m in H:by.setdefault(k,[]).append(m)
        for k,l in by.items():
            tot=sum(len(m.I) for m in l);b_=BUD[L][k]*(2 if k=='hand' else 1)
            for m in l:
                t=max(8,int(b_*len(m.I)/tot))
                if L:m=weldcolor(m)
                if len(m.I)>t:m=simplify2(m,t,k,L)
                P.append(m)
        n0=sum(len(m.p) for m in P)
        P+=[simplify2(e,30 if not dm else 99,'eye') if len(e.I)>40 else e for e in E_] if L==0 else []
        n1=sum(len(m.p) for m in P)
        if dm:P+=marks(V,max((m for m in P if getattr(m,'part',None)=='s_'),key=lambda m:len(m.I)))
        M=joinc(P);M.ao=occl(M.p,M.n,rm);
        if not dm:M.ao[n0:n1]=np.maximum(M.ao[n0:n1],.80)
        M.c=M.c*np.clip(.42+.58*M.ao/.86,.3,1)[:,None];M.p=M.p-[0,y,0];out[L]=M
    return V-[0,y,0],out,sc
def cutf2(m,k):
    I=m.I[k];u,inv=np.unique(I,return_inverse=True);r=Mesh(p=m.p[u],n=m.n[u],uv=m.uv[u],I=inv.reshape(-1,3),src=m.src[u],W=m.W[u],c=m.c[u],mt=m.mt[u])
    if hasattr(m,'part'):r.part=m.part
    return r
AM=None
def weldcolor(m):
    """for far away: no picture, only colours at the corners; corners that lay on a cut of the picture become one"""
    global AM
    if AM is None:a=cv2.imread(ROOT+'out/people.webp',cv2.IMREAD_UNCHANGED).astype(np.float32)/255;a[...,:3]=lin(a[...,:3]);al=a[...,3:];b_=np.dstack([a[...,:3]*al,al]);b_=cv2.resize(b_,(AW//8,AH//8),interpolation=cv2.INTER_AREA);AM=np.dstack([b_[...,:3]/np.maximum(b_[...,3:],1e-3),b_[...,3:]])
    H,W=AM.shape[:2];u=m.uv[m.I];ar=np.linalg.norm(np.cross(m.p[m.I[:,1]]-m.p[m.I[:,0]],m.p[m.I[:,2]]-m.p[m.I[:,0]]),axis=1);col=np.zeros((len(m.I),3));
    for w in ((.34,.33,.33),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7)):q=u[:,0]*w[0]+u[:,1]*w[1]+u[:,2]*w[2];col+=AM[np.clip(((1-q[:,1])*H).astype(int),0,H-1),np.clip((q[:,0]*W).astype(int),0,W-1),:3][:,::-1]/4
    s,inv=np.unique(m.src,return_inverse=True);n=len(s);first=np.zeros(n,int);first[inv]=np.arange(len(m.p));C=np.zeros((n,3));w=np.zeros(n);G=np.zeros((n,8))
    for i in range(3):np.add.at(C,inv[m.I[:,i]],col*ar[:,None]);np.add.at(w,inv[m.I[:,i]],ar);np.add.at(G,(inv[m.I[:,i]],m.mt[m.I[:,i]]),ar)
    I=inv[m.I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,2]!=I[:,0])];r=Mesh(p=m.p[first],n=m.n[first],uv=np.full((n,2),.5),I=I,src=np.arange(n),W=m.W[first],c=C/np.maximum(w,1e-12)[:,None]*m.c[first],mt=G.argmax(1).astype(np.uint8));put(r,'white')
    if hasattr(m,'part'):r.part=m.part
    return r
FC=None
def facewarp(p):
    """where it matters the shape is made larger, so that more corners are left there"""
    d=np.linalg.norm((p-FC)*[1.05,.85,.75],axis=1);return FC+(p-FC)*(1+1.9*np.exp(-(d/.052)**2))[:,None]
def simplify2(m,t,k,L=0):
    """the texture counts more on faces, the outline on clothes"""
    import meshoptimizer as mo
    e=.02;pt=getattr(m,'part',None);g=m.mt.astype(np.float32)[:,None]
    for e in (.012,.03,.07,.15,.4,1.):
        r=simplify(m,t,e,Q=facewarp(m.p) if getattr(m,'part',None)=='s_' and not L else None,nw=(.12 if L else .35) if k=='head' else .5,uw=.6 if k=='head' else 1.2,attr=np.hstack([g,m.c.astype(np.float32)**.5]) if L else g,aw=(([.8,.5,.5,.5] if k=='clothes' else [.3,.12,.12,.12]) if L else [.6]) if k in('clothes','head') else ([0.]*(4 if L else 1)))
        if len(r.I)<=t*1.12:break
    if len(r.I)>t*1.35:
        d=np.zeros(m.I.size,np.uint32);n=mo.simplify_sloppy(d,m.I.astype(np.uint32).ravel(),np.ascontiguousarray(m.p.astype(np.float32)),target_index_count=t*3,target_error=1.);I=d[:n].reshape(-1,3).astype(int)
        if len(I)>6:u,inv=np.unique(I,return_inverse=True);r=Mesh(p=m.p[u],n=m.n[u],uv=m.uv[u],I=inv.reshape(-1,3),src=m.src[u],W=m.W[u],c=m.c[u],mt=m.mt[u])
    if pt:r.part=pt
    return r
def joinc(P):
    r=join(P);r.mt=np.concatenate([m.mt for m in P]);r.c=np.concatenate([m.c for m in P]);return r
SPEC={
 'sato':dict(h=dict(gender=1,age=42,eth=(0,1,0),weight=.55,muscle=.45,height=.5),skin='am2',clothes=['male_elegantsuit01'],shoes='shoes03',hair='short04'),
 'ken':dict(h=dict(gender=1,age=24,eth=(0,.9,.1),weight=.42,muscle=.5,height=.56),skin='am1',clothes=['male_casualsuit05'],shoes='shoes05',hair='short02'),
 'yuki':dict(h=dict(gender=0,age=27,eth=(0,1,0),weight=.4,muscle=.45,height=.48),skin='af1',clothes=['female_elegantsuit01'],shoes='shoes04',hair='long01',bare=1),
 'mai':dict(h=dict(gender=0,age=22,eth=(0,.9,.1),weight=.42,muscle=.45,height=.46),skin='af1',clothes=['female_casualsuit01'],shoes='shoes05',hair='ponytail01'),
}
if __name__=='__main__':
    import vw;vw.link(ROOT+'out/people.webp');L=[];x=-2.2
    from PIL import Image
    TINT={0:(1,1,1),1:(.35,.42,.55),2:(.25,.33,.5),3:(.9,.9,.95),4:(.05,.045,.04),5:(.8,.8,.8)}
    for n,S in SPEC.items():
        for dm in (0,1):
            T=dict(S);T['dummy']=dm;V,o,sc=char(T)
            for l in (0,1):
                m=o[l];m.c=m.c*np.array([TINT[int(g)] for g in m.mt]);print(n,dm,l,len(m.I),len(m.p));L.append((m,dict(map='t_people.webp',alpha=1,at=[x+l*4.6-1.2 if False else x,0,l*1.6]) ))
            x+=.62
    vw.put('ppl',L);vw.shots([('ppl',1980,1300,[[0,1.05,-7.2,0,.92,0,17]],dict(ext=5,sun=[2.5,4.5,-3.5]),ROOT+'ppl.png'),('ppl',1980,1200,[[-1.9,1.62,-1.15,-1.9,1.5,0,30],[-.7,1.62,-1.15,-.7,1.5,0,30],[.6,1.5,-1.15,.6,1.42,0,30],[1.85,1.5,-1.15,1.85,1.42,0,30]],dict(cols=2,ext=5,sun=[2.5,4.5,-3.5]),ROOT+'ppl2.png')])
