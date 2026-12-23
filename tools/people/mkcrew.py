from crew import *
EX={'measure/measure-upperarm-length-incr':.34,'measure/measure-lowerarm-length-incr':.3}
SP=(5,1,-3,-10)
def head(V,B,dele,marks=True,tris=4600):
    """vinyl head in the rest pose: shell cut off above a rubber neck, blank eyes, seam and marks"""
    b=base();r=B.r;bi=b.bi;D=np.asarray(b.W.todense());hw=D[:,[i for k,i in bi.items() if BONES[bmap()[i]] in('head','neck')]].sum(1)
    keep=[(g=='body') and all(hw[v]>.5 for v in f) for g,f in zip(b.G,b.F)];m=build(V,b.T,b.F,b.FT,b.W,keep)
    ey=[];ec=cloth('eyes/low-poly');
    for q in 'LR':
        c=r.H('eye.'+q);t=r.Tl('eye.'+q);rad=.0126*SC/.1;c=c-nrm(t-c)*.0004
        ey.append(lathe(rad*np.sin(np.linspace(.02,1.6,7)),rad*np.cos(np.linspace(.02,1.6,7)),14,c,nrm(t-c),SKIN,oneW('head')))
    chin=r.Tl('jaw');o=np.array([0,chin[1]-.012,chin[2]+.03]);bk=np.array([0,chin[1]+.058,r.H('head')[2]+.09]);ax=np.cross(bk-o,[1,0,0]);ax=ax if ax[1]>0 else -ax
    m=clip(m,o,ax);h=hidden(m.p,m.I,(np.vstack([m.p]+[e.p for e in ey]),np.vstack([m.I]+[e.I+len(m.p)+sum(len(x.p) for x in ey[:i]) for i,e in enumerate(ey)])),n=60);mo=r.Tl('oris01');ce=m.p[m.I].mean(1);nr=(np.linalg.norm((ce-mo)*[.7,1,1],axis=1)<.024)&(ce[:,2]<mo[2]+.011);m=cutf(m,~h|nr);l=parts(m);k=np.bincount(l);m=cutf(m,l==k.argmax())
    m=subdiv(m);m=simplify(m,tris,.02);paint(m,SKIN);L=[m,*[paint(e,SKIN) for e in ey]]
    t=np.linspace(-1,1,9);L.append(lathe(.0062*np.sqrt(np.maximum(1-t**2,0))+1e-5,t*.0225,10,mo+np.array([0,.0005,.0074]),[1,0,0],tuple(np.array(SKIN)*.62),oneW('head')))
    # the rim where the shell ends, and the rubber neck below it
    lp=max(loops(m,o+nrm(ax)*.002,ax),key=lambda q:len(q[0]))[0];L.append(ribbon(m,blur(resample(lp,44),2),ax,.006,.0016,RUB))
    n0,n1=r.H('neck01')+np.array([0,-.035,.0]),r.H('head')+np.array([0,.012,-.004]);n=33;t=np.linspace(0,1,n);R=.0555+.0036*np.sin(t*2*np.pi*8);R*=1-.13*np.clip((t-.62)/.3,0,1);p=[];I=[];K=26;W=[];a=np.arange(K)/K*2*np.pi;up=nrm(n1-n0);fw=np.cross([1,0,0],up)
    for i in range(n):
        c=n0+(n1-n0)*t[i];p.append(c+np.outer(np.cos(a),[1,0,0])*R[i]*.98+np.outer(np.sin(a),fw)*R[i]*1.06);w=mixW([('spine01',max(0,1-t[i]*2.6)),('neck01',max(1e-3,1-abs(t[i]*2-1))),('head',max(0,t[i]*2.6-1.6))]);W+=[w]*K
    for i in range(n-1):
        for j in range(K):x,y=i*K+j,i*K+(j+1)%K;I+=[[x,x+K,y+K],[x,y+K,y]]
    nk=solid(np.concatenate(p),I,RUB,oneW('root'));nk.W=sparse.vstack(W).tocsr();
    if (nk.n[:,0]*nk.p[:,0]).mean()<0:nk.I=nk.I[:,::-1];nk.n=-nk.n
    L.append(nk)
    if marks:
        top=m.p[:,1].max();fr=m.p[:,2].min();ec_=(r.H('eye.L')+r.H('eye.R'))/2;y=ec_[1]
        # seam of the skull cap: a shallow dark line round the head above the brows
        so=np.array([0,y+.055,ec_[2]+.06]);sx=nrm([0,1,.10]);lp=max(loops(m,so,sx),key=lambda q:len(q[0]))[0];L.append(ribbon(m,resample(lp,90),sx,.003,.0011,BLK))
        for s in(-1,1):L.append(decal(m,np.array([s*.25,y+.021,ec_[2]+.042]),(-s,0,0),.0155))
        L.append(decal(m,np.array([0,y+.0375,ec_[2]-.2]),(0,-.08,1),.0125))
    return m,L
def hand(V,B,q,tris=2600,rings=True,cut=.012):
    """one vinyl hand in the rest pose with rubber at the knuckles and the wrist"""
    b=base();r=B.r;D=np.asarray(b.W.todense());hb=[i for k,i in b.bi.items() if k.endswith('.'+q) and (k.startswith('wrist') or k.startswith('finger') or k.startswith('metacarpal') or k.startswith('lowerarm'))];hw=D[:,hb].sum(1)
    keep=[(g=='body') and all(hw[v]>.5 for v in f) for g,f in zip(b.G,b.F)];m=build(V,b.T,b.F,b.FT,b.W,keep);w=r.H('wrist.'+q);H=B.A[q]['H'];F=B.A[q]['F'];ax=nrm(H+F);m=clip(m,w+ax*cut,ax);m=subdiv(m);m=simplify(m,tris,.02);paint(m,SKIN);L=[m]
    lp=max(loops(m,w+ax*(cut+.0025),ax),key=lambda z:len(z[0]))[0];L.append(ribbon(m,blur(resample(lp,30),1),ax,.007,.0012,RUB))
    # the rubber wrist
    c=lp.mean(0);rr=np.linalg.norm(lp-c,axis=1).mean()*.93;t=np.linspace(-.062,cut+.004,15);R=rr*(.94+.05*np.sin(np.arange(15)*np.pi/1.5));W=mixW([('lowerarm02.'+q,1)]);x=lathe(R,t,22,w,ax,RUB,W,1.12,.86,up=B.A[q]['P']);k=len(x.p);h=((x.p-w)@ax);x.W=sparse.vstack([mixW([('lowerarm02.'+q,float(np.clip(.5-z/.03,0,1))+1e-4),('wrist.'+q,float(np.clip(.5+z/.03,0,1))+1e-4)]) for z in h]).tocsr();L.append(x)
    if rings:
        for i in range(1,6):
            for j in ((3,) if i==1 else (2,3)):
                k=f'finger{i}-{j}.{q}';o=r.H(k);u=nrm(nrm(r.Tl(k)-o)+nrm(o-r.H(f'finger{i}-{j-1}.{q}')));g=ring(m,o,u,.0052 if j==2 else .0044,.0013,RUB,22,near=o)
                if g is not None:L.append(g)
    return m,L
def headset(m,r):
    x=m.p[:,0].max();e=m.p[m.p[:,0]>x*.93].mean(0);y,z=e[1]+.004,e[2]+.004;W=oneW('head');L=[];xr=x-.004;top=m.p[np.abs(m.p[:,2]-z-.012)<.02][:,1].max()+.007;h=top-y;G=(.10,.105,.11)
    a=np.linspace(np.pi*.02,np.pi*.98,34);P=np.stack([np.cos(a)*(xr+.009),y+np.sin(a)**.72*h,np.full(34,z+.012)+.004*np.sin(a)],1);L.append(tube(P,.0052,8,BLK,W,flat=1,up=[0,0,1]))
    P2=P.copy();P2[:,1]-=.004;L.append(tube(P2[8:-8],.0085,8,(.03,.032,.035),W,flat=.5,up=[0,1,0]))
    for s in(-1,1):
        o=np.array([s*(xr-.006),y,z]);L.append(lathe([.0,.024,.031,.034,.034,.031,.029,.020,.0],[-.001,-.001,.002,.006,.016,.021,.027,.0295,.030],26,o,[s,0,0],(.028,.06,.045),W,1,1.12));L.append(lathe([.034,.0375,.0375,.034],[-.003,.0,.008,.011],26,o,[s,0,0],BLK,W,1,1.12))
    P=np.array([[-(xr+.012),y-.012,z-.012],[-(xr+.008),y-.045,z-.05],[-.055,y-.082,z-.092],[-.024,y-.093,z-.112]]);t=np.linspace(0,1,20)
    from scipy.interpolate import CubicSpline
    P=CubicSpline(np.linspace(0,1,4),P)(t);L.append(tube(P,.0022,6,BLK,W));L.append(lathe([0,.006,.0075,.006,0],[-.011,-.009,0,.009,.011],10,P[-1],P[-1]-P[-2],BLK,W));return L
if __name__=='__main__':
    b=base();V0=human(gender=1,age=34,eth=(.25,.35,.4),muscle=.6,weight=.5,extra=EX);V=world(calm(V0),SC);B=seated(V);r=B.r;GR={}
    suit=cloth('clothes/male_elegantsuit01');shoe=cloth('clothes/shoes03')
    # ---------- bind pose: arms on the wheel, fingers half closed ----------
    ANG={}
    for q in 'LR':
        s=SD[q];g=np.array([s*.1685,-.54,-.55]);sh=B.pos('upperarm01.'+q);L1=np.linalg.norm(r.H('lowerarm01.'+q)-r.H('upperarm01.'+q));L2=np.linalg.norm(r.H('wrist.'+q)-r.H('lowerarm01.'+q));H=nrm([s*-.12,.0,-.99]);P=nrm([s*-.99,0,.12]);w=g+[s*.05,0,.1]
        B.fingers(q,[(0,0,0)]*4,spread=SP)
        for it in range(26):
            U,F=ik2(sh,w,L1,L2,[s*.75,-1,.15]);B.arm(q,U,F,H,P);cen,ang=grip_solve(B,q,.0165);w=w+(g-cen)*.6;B.solve();sh=B.pos('upperarm01.'+q)
        U,F=ik2(sh,w,L1,L2,[s*.75,-1,.15]);B.arm(q,U,F,H,P);B.solve();cen,ang=grip_solve(B,q,.0165);cl,al=grip_solve(B,q,.026)
        a=B.A[q];Rh=B.G('wrist.'+q);ANG[q]=(ang,al);GR[q]=dict(gp=cen,P=Rh@a['P'],T=Rh@a['T'],wr=B.pos('wrist.'+q));print(q,'err',np.linalg.norm(cen-g),np.round(ang))
    def fing(B,q,kind):
        ang,al=ANG[q]
        if kind=='grip':B.fingers(q,ang,spread=SP);thumb_dirs(B,q,[(.62,.70,.36),(.72,.66,.22),(.93,-.2,.3)])
        elif kind=='lever':B.fingers(q,al,spread=SP);thumb_dirs(B,q,[(.6,.6,.5),(.75,.55,.35),(.95,.1,.3)])
        elif kind=='rest':B.fingers(q,[(22,30,16),(26,34,18),(30,36,18),(34,34,18)],spread=(3,0,-2,-5));thumb_dirs(B,q,[(.66,.38,.65),(.86,.25,.45),(.95,.14,.3)])
        elif kind=='open':B.fingers(q,[(-6,10,6),(-4,10,6),(-3,11,6),(-4,13,7)],spread=(-7,-2,4,9));thumb_dirs(B,q,[(.5,.25,.83),(.62,.16,.76),(.72,.12,.68)])
        elif kind=='point':B.fingers(q,[(4,8,4),(62,88,42),(66,86,42),(66,82,42)],spread=(3,0,-2,-5));thumb_dirs(B,q,[(.62,.70,.36),(.72,.66,.22),(.93,-.1,.3)])
    PS=['grip','lever','rest','open','point'];FQ={};b0={}
    for q in 'LR':
        fing(B,q,'rest');b0[q]={k:B.G(f'{k}.{q}') for k in FINGER}
        FQ[q]={}
        for p in PS:fing(B,q,p);FQ[q][p]=[[round(float(x),5) for x in quat(B.G(f'{k}.{q}')@b0[q][k].T)] for k in FINGER]
        fing(B,q,'rest')
    B.solve()
    # ---------- meshes in the rest pose ----------
    hm,HL=head(V,B,set());HL+=headset(hm,r);hd=[]
    for q in 'LR':hd+=hand(V,B,q)[1]
    sm=build(fitw(suit,V),suit.T,suit.F,suit.FT,cw(suit));so=build(fitw(shoe,V),shoe.T,shoe.F,shoe.FT,cw(shoe));
    # keep what can be seen in the final pose
    pm=build(sm.p,np.zeros((len(sm.p),2)),sm.I.tolist(),sm.I.tolist(),sm.W);tp=B.skin(sm.p,sm.W);h=hidden(tp,sm.I,n=90,far=9)&hidden(sm.p,sm.I,n=90,far=9);print('suit',len(sm.I),'hidden',h.sum());bands={4:[],3:[]}
    for q in 'LR':
        w=r.H('wrist.'+q);F=B.A[q]['F'];arm=cutf(sm,(np.asarray(sm.W.todense())[:,[b.bi['lowerarm01.'+q],b.bi['lowerarm02.'+q],b.bi['wrist.'+q]]].sum(1)>.6)[sm.I].all(1));e=((arm.p-w)@F).max()
        dk=[]
        for n in (4,3):
            for i in range(n):
                o=w+F*(e-.034-i*.0165);l=[z for z in loops(arm,o,F) if len(z[0])>12];l=max(l,key=lambda z:np.linalg.norm(z[0]-z[0].mean(0),axis=1).mean())[0];bands[n].append(ribbon(arm,resample(l,48),F,.0088,.0024,GOLD,prof=[(-.5,-1.2),(-.42,1.),(.42,1.),(.5,-1.2)]))
    sm=cutf(sm,~h);sm=simplify(sm,8600,.012)
    tx=cv2.imread(suit.dir+'male_elegantsuit01_diffuse.png').astype(np.float32);v=tx.max(2);k=np.clip((84-v)/20,0,1)[...,None];nv=tx.mean(2,keepdims=True)/44*np.array([[[54,33,25.]]]);tx=tx*(1-k)+nv*k;cv2.imwrite(ROOT+'tx/crew.jpg',cv2.resize(np.clip(tx,0,255).astype(np.uint8),(1024,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,84])
    so=cutf(so,~hidden(so.p,so.I,n=60));so=paint(simplify(so,1500,.03),(.012,.012,.014))
    # harness: two shoulder straps and a lap belt laid on the jacket, in the bind pose
    P=Mesh(p=B.skin(sm.p,sm.W),n=sm.n,uv=sm.uv,I=sm.I,src=sm.src,W=sm.W);ST=[];GY_=(.085,.09,.095);RI=raym(P.p,P.I);TM=trimesh.Trimesh(P.p,P.I,process=False)
    bu=None
    def hit(o,d):
        l,_,t=RI.intersects_location(np.array([o]),np.array([d]),multiple_hits=False);return (l[0],TM.face_normals[t[0]]) if len(l) else (None,None)
    hipy=B.pos('upperleg01.L')[1];by=hipy+.115;bu,bn=hit(np.array([0,by,-1.]),np.array([0,0,1.]));bu=bu+bn*.012
    def strap(L_,wd,col,bl=3):
        Q=[];N=[]
        for o,d in L_:
            l,n=hit(np.array(o,float),nrm(d))
            if l is None:continue
            Q.append(l);N.append(n)
        Q=np.array(Q);N=np.array(N);
        Q=resample(Q,34,False);N=np.stack([np.interp(np.linspace(0,1,34),np.linspace(0,1,len(N)),N[:,i]) for i in range(3)],1);Q=blur(Q,bl,False);N=blur(N,bl*2,False)
        N/=np.linalg.norm(N,axis=1,keepdims=True);Q=Q+N*.006;T=np.gradient(Q,axis=0);ax=np.cross(T,N);return ribbon(P,Q,ax,wd,.0022,col,closed=False,out=N)
    for s in(-1,1):
        L_=[]
        for t in np.linspace(0,1,16):x=s*mix_(.018,.082,t);y=by+.02+t*(B.pos('neck01')[1]-by-.10);L_.append(((x,y,-1.),(0,0,1)))
        yc=B.pos('neck01')[1]-.09;c=np.array([s*.088,yc,B.pos('neck01')[2]+.0])
        for a in np.linspace(.35,2.55,16):d=np.array([0,np.sin(a),-np.cos(a)]);L_.append((c+d*.5+[s*.004*a,0,0],-d))
        for t in np.linspace(0,1,8):L_.append(((s*(.095-.02*t),yc-.03-t*.22,1.),(0,0,-1)))
        ST.append(strap(L_,.044,GY_))
    o=np.array([0,by-.004,bu[2]]);hp=B.pos('upperleg01.L');q1=np.array([.19,by-.085,hp[2]+.055]);ax=nrm(np.cross(q1-o,[1,0,0]));ax=ax if ax[1]>0 else -ax
    lp=max(loops(P,o,ax),key=lambda z:np.ptp(z[0][:,0]))[0];cc=lp.mean(0);an=np.arctan2(lp[:,0],-(lp[:,2]-cc[2]));k_=np.argsort(an);lp=lp[k_];an=an[k_]
    for s in(-1,1):
        z=(an*s>.07)&(an*s<2.1);Q=lp[z];Q=Q if s>0 else Q[::-1];Q=blur(resample(Q,40,False),5,False);T=np.gradient(Q,axis=0);N=np.cross(T,ax);N/=np.linalg.norm(N,axis=1,keepdims=True)
        if ((Q-cc)*N).sum()<0:N=-N
        ST.append(ribbon(P,Q+N*.006,ax,.046,.0022,GY_,closed=False,out=N))
    ST.append(lathe([0,.030,.033,.033,.030],[.012,.012,.009,.0,-.006],28,bu,bn,(.16,.165,.17),oneW('spine04')));ST.append(lathe([0,.017,.018,.018],[.017,.017,.0155,.011],22,bu,bn,srgb('#a81d18'),oneW('spine04')))
    for m in ST:m.W=nearW(P,m.p) if len(m.p)>150 else m.W
    # wings and name plate, in the bind pose
    for x,y,wd,ht,c in ((-.092,B.pos('upperarm01.L')[1]-.135,.056,.011,GOLD),(.092,B.pos('upperarm01.L')[1]-.135,.058,.014,(.02,.022,.026))):
        o=[(np.array([x+a*wd/2,y+bb*ht/2,-1.]),np.array([0,0,1.])) for a,bb in((-1,-1),(0,-1),(1,-1),(1,1),(0,1),(-1,1))];Q=[];N=[]
        for a,d in o:l,n=hit(a,d);Q.append(l+n*.0035);N.append(n)
        f=Mesh(p=np.array(Q),n=np.array(N),uv=np.zeros((6,2)),I=np.array([[0,1,4],[0,4,5],[1,2,3],[1,3,4]]),src=np.arange(6),W=nearW(P,np.array(Q)),c=np.tile(c,(6,1)));a_,b_,c_=f.p[f.I[0]]
        if np.cross(b_-a_,c_-a_)@f.n[0]<0:f.I=f.I[:,::-1]
        ST.append(f)
        if c is GOLD:ST.append(lathe([0,.0085,.0095,.0095],[.003,.003,.002,-.001],16,np.mean(Q,0),np.mean(N,0),GOLD,nearW(P,np.mean(Q,0)[None])))
    J=lambda L_:posem(B,join(L_))
    HB=J(HL);BB=join([J(hd+[so]),join(ST)]);B4=J(bands[4]);B3=J(bands[3]);n0=sm.n;sm.p=B.skin(sm.p,sm.W);renorm(sm)
    # ---------- write ----------
    pk=Pack();mp=bmap();sk=(mp,len(BONES));pk.mesh('suit',sm,sk,uv=True,col=False);pk.mesh('body',BB,sk);pk.mesh('head',HB,sk);pk.mesh('bars4',B4,sk);pk.mesh('bars3',B3,sk)
    R5=lambda v:[round(float(x),5) for x in v]
    pk.h['bones']=[[k,BONES.index(PAR[k]) if PAR[k]!=-1 else -1,R5(B.pos(SRC[k])),R5(B.pos(SRC[k],True))] for k in BONES];pk.h['arm']={}
    for q in 'LR':
        g=GR[q];s=SD[q];x=-g['P']*s;y=g['T'];y=nrm(y-x*(x@y));z=np.cross(x,y);pk.h['arm'][q]=dict(gp=R5(g['gp']),gq=R5(quat(np.stack([x,y,z],1))),N=R5(nrm(np.cross(B.pos('lowerarm01.'+q)-B.pos('upperarm01.'+q),B.pos('wrist.'+q)-B.pos('lowerarm01.'+q)))),f=FQ[q])
    pk.h['lap']={}
    for q in 'LR':
        l,_=hit(np.array([SD[q]*.135,.2,-.19]),np.array([0,-1.,0]));pk.h['lap'][q]=R5(l)
    pk.h['eye']=R5((B.pos('eye.L')+B.pos('eye.R'))/2);bk=sm.p;pk.h['back']=[R5([y,bk[(abs(bk[:,1]-y)<.03)&(abs(bk[:,0])<.12)][:,2].max(),0])[:2] for y in(-.3,-.4,-.5,-.6,-.7,-.8)];pk.h['bottom']=round(float(bk[(bk[:,2]>-.05)][:,1].min()),4)
    pk.save(ROOT+'out/crew.bin');print({k:(v['nv'],v['ni']//3) for k,v in pk.h['m'].items()});print(pk.h['back'],pk.h['bottom'])
    import pickle;pickle.dump(dict(sm=sm,BB=BB,HB=HB,B4=B4,B3=B3),open(ROOT+'crew.pkl','wb'))
