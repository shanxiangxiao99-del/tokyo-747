from people import *
import vw
D=np.pi/180
CAB=[ # six passengers: body, clothes, habit
 dict(n='suit',h=dict(gender=1,age=48,eth=(.2,.6,.2),weight=.58,muscle=.45,height=.5),clothes=['male_elegantsuit01'],shoes='shoes03',how='rest'),
 dict(n='jacket',h=dict(gender=1,age=30,eth=(.2,.4,.4),weight=.45,muscle=.5,height=.6),clothes=['male_casualsuit05'],shoes='shoes05',how='phone'),
 dict(n='tee',h=dict(gender=1,age=25,eth=(.4,.2,.4),weight=.72,muscle=.55,height=.5),clothes=['male_casualsuit04'],shoes='shoes01',how='lap'),
 dict(n='shirt',h=dict(gender=1,age=60,eth=(.1,.7,.2),weight=.5,muscle=.4,height=.42),clothes=['male_casualsuit03'],shoes='shoes04',how='sleep'),
 dict(n='blouse',h=dict(gender=0,age=32,eth=(.1,.7,.2),weight=.42,muscle=.45,height=.5),clothes=['female_elegantsuit01'],shoes='shoes04',bare=1,how='read'),
 dict(n='girl',h=dict(gender=0,age=23,eth=(.2,.4,.4),weight=.5,muscle=.45,height=.48),clothes=['female_casualsuit01'],shoes='shoes05',how='window'),
]
FC={'rest':[(20,28,15),(24,32,17),(28,34,17),(32,32,17)],'open':[(2,10,6),(3,10,6),(4,11,6),(5,13,7)],'fist':[(60,80,42),(62,84,44),(64,84,44),(66,80,44)],'hold':[(38,48,24),(42,50,26),(46,50,26),(48,48,26)]}
def hands(B,q,k,th=None):B.fingers(q,FC[k],spread=(3,0,-2,-5));thumb_dirs(B,q,th or [(.66,.38,.65),(.86,.25,.45),(.95,.14,.3)])
from crew import thumb_dirs,bmap,BONES
def L12(B,q):r=B.r;return np.linalg.norm(r.H('lowerarm01.'+q)-r.H('upperarm01.'+q)),np.linalg.norm(r.H('wrist.'+q)-r.H('lowerarm01.'+q))
def reach(B,q,w,pole,H,P,it=6):
    """put the wrist at w"""
    a,b=L12(B,q);w=np.asarray(w,float)
    for _ in range(it):B.solve();U,F=ik2(B.pos('upperarm01.'+q),w,a,b,pole);B.arm(q,U,F,nrm(H),nrm(P))
    B.solve()
def sit(V,how,seat=.482,brace=False,floor=.0):
    B=Body(V);r=B.r;lean=dict(rest=(9,5,0),phone=(4,-6,0),lap=(10,6,0),sleep=(12,8,0),read=(7,0,0),window=(9,4,0))[how];hd=dict(rest=(-10,0,0),phone=(-26,4,0),lap=(-8,-9,2),sleep=(-20,14,13),read=(-24,-6,0),window=(-9,58,4))[how]
    if brace:lean=(-8,-42,0);hd=(-26,0,0)
    B.spine(root=lean[0],rx=lean[1],rz=lean[2],head=(hd[0],hd[1],hd[2]))
    lt=np.linalg.norm(r.H('lowerleg01.L')-r.H('upperleg01.L'));ls=np.linalg.norm(r.H('foot.L')-r.H('lowerleg01.L'));an=r.H('foot.L')[1];hy=seat+.098
    B.move=np.array([0,hy,.115])-(r.H('upperleg01.L')+r.H('upperleg01.R'))/2
    for q in 'LR':
        s=SD[q];sp=.13 if how in('rest','lap','phone') else .05
        if how in('read',) :sp=.0
        kn=nrm([s*sp,-.045,-1]);ky=hy+kn[1]*lt;c=np.clip((ky-an-floor)/ls,-1,1);f=np.sqrt(1-c*c)*(1 if how!='sleep' else 1)
        B.leg(q,kn,[0,-c,-f if how!='window' else (f if q=='L' else -f)],(s*.14,-.02,-1))
    B.solve()
    for q in 'LR':
        s=SD[q]
        if brace:
            hands(B,q,'open');reach(B,q,(s*(-.075),1.0+.05*(s>0),-.525),[s*1,-.55,.1],[-s*.8,.12,-.35],[0,-.15,-1])
        elif how=='rest':hands(B,q,'rest');reach(B,q,(s*.262,.655,-.115),[s*.8,-.9,.6],[s*-.12,-.08,-1],[s*-.12,-1,0])
        elif how=='lap':hands(B,q,'rest');reach(B,q,(s*.105,.63+.012*(s>0),-.10),[s*1,-.55,.35],[-s*.62,-.12,-.8],[-s*.35,-.9,.25])
        elif how=='phone':hands(B,q,'hold');reach(B,q,(s*.085,.80,-.235),[s*1,-1,.2],[-s*.25,.42,-.75],[-s*.62,.35,.62])
        elif how=='sleep':
            if s>0:hands(B,q,'rest');reach(B,q,(-.045,.775,-.105),[s*1,-.8,.15],[-1,.12,-.12],[0,-.2,1])
            else:hands(B,q,'rest');reach(B,q,(.075,.83,-.13),[s*1,-.8,.15],[1,.1,.1],[0,-.2,1])
        elif how=='read':hands(B,q,'hold');reach(B,q,(s*.125,.735,-.20),[s*.8,-1,.3],[-s*.1,.35,-.85],[-s*.8,.2,.35])
        elif how=='window':
            if s>0:hands(B,q,'rest');reach(B,q,(.262,.655,-.09),[.8,-.9,.6],[-.1,-.08,-1],[-.12,-1,0])
            else:hands(B,q,'rest');reach(B,q,(-.10,.625,-.12),[-1,-.6,.35],[.35,-.1,-.9],[.3,-.9,.2])
    return B
def bendw(m):
    b=base();D=np.asarray(m.W.todense());g=lambda f:D[:,[i for k,i in b.bi.items() if f(k)]].sum(1)
    leg=g(lambda k:k.startswith(('upperleg','lowerleg','foot','toe','pelvis')) or k=='root');s5=g(lambda k:k=='spine05');s4=g(lambda k:k=='spine04');h=[];mp=bmap();hd=D[:,[i for i in range(D.shape[1]) if BONES[mp[i]] in('head',)]].sum(1);n1,n2,n3=[g(lambda k,q=q:k==q) for q in('neck01','neck02','neck03')]
    return np.clip(1-leg-s5*.75-s4*.4,0,1),np.clip(hd+n3*.75+n2*.5+n1*.25,0,1)
def posed(m,B):
    p=B.skin(m.p,m.W);R=(m.W@B.Gm.reshape(len(B.Gm),9)).reshape(-1,3,3);n=np.einsum('nij,nj->ni',R,m.n);return p,n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def prop(how,B):
    """what they hold"""
    L=[];W=oneW('wrist.R')
    def bx(c,sz,R,col):
        h=np.array(sz)/2;p=[];n=[];I=[]
        for ax in range(3):
            for sg in(-1,1):
                u=np.eye(3)[(ax+1)%3];v=np.eye(3)[(ax+2)%3];w=np.eye(3)[ax]*sg;b=len(p)
                for a,bb in((-1,-1),(1,-1),(1,1),(-1,1)):p.append((w+u*a+v*bb)*h);n.append(w)
                I+=[[b,b+1,b+2],[b,b+2,b+3]] if sg>0 else [[b,b+2,b+1],[b,b+3,b+2]]
        p=np.array(p)@R.T+c;n=np.array(n)@R.T;m=Mesh(p=p,n=n,uv=np.full((24,2),.5),I=np.array(I),src=np.arange(24),W=sparse.vstack([W]*24).tocsr(),c=np.tile(lin(col),(24,1)),mt=np.zeros(24,np.uint8));put(m,'white');L.append(m)
    if how=='phone':
        c=(B.pos('finger3-2.L')+B.pos('finger3-2.R'))/2+np.array([0,.03,.012]);bx(c,(.145,.072,.008),rot([1,0,0],-.75),(.03,.03,.035));bx(c+rot([1,0,0],-.75)@np.array([0,0,.0044]),(.134,.063,.001),rot([1,0,0],-.75),(.42,.58,.75))
    if how=='read':
        c=(B.pos('finger3-2.L')+B.pos('finger3-2.R'))/2+np.array([0,.055,.01])
        for s in(-1,1):R=rot([1,0,0],-.85)@rot([0,1,0],-s*.22);bx(c+R@np.array([s*.072,0,-.006]),(.142,.20,.004),R,(.80,.78,.72) if s<0 else (.72,.30,.24))
    return L
LP=['stand','limp1','limp2','limp3','ground','lie']
def other(V,k):
    """standing about, thrown through the air, sitting on the ground, lying"""
    B=Body(V);r=B.r;R=np.random.RandomState(['stand','limp1','limp2','limp3','ground','lie'].index(k)*7+1)
    if k=='stand':
        B.spine(root=0,rx=-1,head=(2,0,0))
        for q in 'LR':s=SD[q];B.leg(q,(s*.07,-1,-.01),(s*.01,-1,.03),(s*.2,-.33,-1));B.arm(q,(s*.2,-1,.08),(s*.05,-1,-.22),(s*-.05,-1,-.16),(s*-1,0,.15));hands(B,q,'rest')
        B.solve();return B
    if k.startswith('limp'):
        B.spine(root=0,rx=[-14,12,-6][int(k[-1])-1],rz=[8,-14,18][int(k[-1])-1],ry=[10,-18,25][int(k[-1])-1],head=[(-24,10,8),(22,-20,12),(-10,30,-18)][int(k[-1])-1])
        for q in 'LR':
            s=SD[q];u=nrm([s*(.55+R.rand()*.45),-.75+R.rand()*1.7,-.22+R.rand()*.34]);f=nrm(u*.55+np.array([s*(.45-R.rand()*.9),.55-R.rand()*.9,-.16-R.rand()*.12]));B.arm(q,u,f,nrm(f+R.randn(3)*.2),nrm(np.cross(f,[s*.3,.3,1.])));hands(B,q,'rest' if R.rand()<.5 else 'open')
            t=nrm([s*(.12+R.rand()*.42),-1,-.22+R.rand()*.2]);sh=nrm(t+np.array([s*(-.35+R.rand()*.4),-.1,.12+R.rand()*.32]));B.leg(q,t,sh,nrm(sh+np.array([s*.3,-.1,-.5])))
        B.solve();return B
    if k=='ground':
        B.spine(root=-6,rx=-26,head=(-18,10,4));hy=.105;B.move=np.array([0,hy,.1])-(r.H('upperleg01.L')+r.H('upperleg01.R'))/2
        B.leg('L',(-.18,.52,-.85),(-.02,-.78,-.6),(-.1,-.1,-1));B.leg('R',(.25,.03,-1),(.10,-.06,-1),(.35,.75,-.5));B.solve();hands(B,'L','rest');reach(B,'L',B.pos('lowerleg01.L')+[-.0,.055,.05],[-1,-.4,.2],[.2,-.25,-.95],[0,-1,.2]);hands(B,'R','rest');reach(B,'R',B.pos('eye.R')+[.07,.03,-.06],[1,-.5,-.5],[-.5,.75,.2],[-.3,.1,1]);return B
    B.spine(root=-90,rx=6,rz=0,head=(8,40,0));B.move=np.array([0,.12,0])-(r.H('upperleg01.L')+r.H('upperleg01.R'))/2
    B.leg('L',(-.16,.03,1),(-.05,-.02,1),(-.3,-.6,.75));B.leg('R',(.42,.0,.9),(.05,-.02,1),(.5,-.5,.7));B.arm('L',(-.75,-.02,-.6),(.1,-.03,-1),(.2,-.06,-1),(0,-1,0));B.arm('R',(.55,-.05,.75),(.5,-.05,.85),(.4,-.1,.9),(0,-1,0));hands(B,'L','rest');hands(B,'R','rest');B.solve();return B
def bake():
    pk=Pack();SH=[];out={}
    for i,S in enumerate(CAB):
        T=dict(S);T['dummy']=1;V,o,_=char(T);B=sit(V,S['how']);Br=sit(V,S['how'],brace=True);P=prop(S['how'],B)
        for l in (0,1):
            m=o[l];tw,hw=bendw(m);p0,n0=posed(m,B);p1,n1=posed(m,Br)
            if l==0 and P:
                q=joinc(P);Z=len(m.p);m=joinc([m,*P]);k=len(q.p);p0=np.vstack([p0,q.p]);n0=np.vstack([n0,q.n]);R=Br.G('wrist.R');p1=np.vstack([p1,np.tile(Br.pos('wrist.R'),(k,1))+(q.p-B.pos('wrist.R'))*.0]);n1=np.vstack([n1,q.n]);tw=np.r_[tw,np.ones(k)];hw=np.r_[hw,np.zeros(k)]
            r_=Mesh(p=p0,n=n0,uv=m.uv,I=m.I,src=np.arange(len(p0)),W=m.W,c=m.c,mt=m.mt);r_.a=np.hstack([p1,n1,tw[:,None],hw[:,None]]);out[(i,l)]=r_;SH.append((i,l,r_))
            lo=np.array([-.45,-.05,-1.0]);sz=np.array([.9,1.65,1.6])
            assert (p1>=lo-1e-6).all() and (p1<=lo+sz+1e-6).all(),(p1.min(0),p1.max(0))
            pk.mesh(f's{i}{l}',r_,uv=True,extra=dict(g=(lambda m:m.mt.astype(np.uint8),0),p2=(lambda m:np.round((m.a[:,:3]-lo)/sz*65535).astype(np.uint16),0),n2=(lambda m:oct8(m.a[:,3:6]),0),b=(lambda m:np.round(np.stack([m.a[:,6],m.a[:,7]],1)*255).astype(np.uint8),0)))
        # loose ones: three thrown bodies and one that stands, from different people
        k=LP[i];BB=other(V,k);m=o[0];p,n=posed(m,BB);m2=Mesh(p=p,n=n,uv=m.uv,I=m.I,src=np.arange(len(p)),W=m.W,c=m.c,mt=m.mt);out[k]=m2;pk.mesh(k,m2,uv=True,extra=dict(g=(lambda m:m.mt.astype(np.uint8),0)))
        m=o[1];p,n=posed(m,BB);m2=Mesh(p=p,n=n,uv=m.uv,I=m.I,src=np.arange(len(p)),W=m.W,c=m.c,mt=m.mt);pk.mesh(k+'_',m2,uv=True,extra=dict(g=(lambda m:m.mt.astype(np.uint8),0)))
    pk.h['lo2']=[float(x) for x in (-.45,-.05,-1.0)];pk.h['sz2']=[.9,1.65,1.6];pk.h['tile']={k:[int(x) if not isinstance(x,(bool,np.bool_)) else int(x) for x in i.pos[0]] for k,i in atlas()['items'].items() if k.startswith('t_') or k in('white','mark')};pk.h['tsz']=[AW,AH];pk.save(ROOT+'out/cabin.bin');print({k:(v['nv'],v['ni']//3) for k,v in pk.h['m'].items()});pickle.dump(out,open(ROOT+'cabin.pkl','wb'));return out
if __name__=='__main__':
    out=bake();vw.link(ROOT+'out/people.webp');TINT=[{1:(.30,.33,.40)},{1:(.30,.33,.24),2:(.22,.30,.48),3:(.8,.82,.9)},{1:(.62,.20,.16),2:(.25,.33,.5)},{1:(.62,.72,.85),2:(.30,.28,.24)},{1:(.9,.86,.80),2:(.12,.12,.14)},{1:(.88,.74,.25),2:(.33,.42,.6)}];L=[]
    def tint(m,i):
        t=TINT[i];q=np.array([t.get(int(g),(1,1,1) if g!=5 else (.7,.7,.7)) for g in m.mt]);return Mesh(p=m.p,n=m.n,uv=m.uv,I=m.I,c=m.c*q)
    for i in range(6):
        L.append((tint(out[(i,0)],i),dict(map='t_people.webp',alpha=1,at=[(i-2.5)*.75,0,0])));m=out[(i,0)];L.append((Mesh(p=m.a[:,:3],n=m.a[:,3:6],uv=m.uv,I=m.I,c=tint(m,i).c),dict(map='t_people.webp',alpha=1,at=[(i-2.5)*.75,0,2.0])));L.append((tint(out[(i,1)],i),dict(map='t_people.webp',alpha=1,at=[(i-2.5)*.75,0,4.0])));L.append((tint(out[LP[i]],i),dict(map='t_people.webp',alpha=1,at=[(i-2.5)*1.2,1.1 if LP[i][:4]=='limp' else 0,7.0])))
    vw.put('cab',L);o=dict(ext=6,sun=[2.5,5.5,-4.5]);vw.shots([('cab',1980,1500,[[0,1.35,-3.4,0,.75,0,36],[0,1.35,-1.4,0,.75,2,36],[0,1.6,2.0,0,.75,4.0,56],[0,1.8,1.9,0,.8,7.0,62]],dict(cols=1,**o),ROOT+'cab.png'),('cab',1980,1000,[[-1.2,1.35,-1.7,-1.5,1.05,0,30],[.3,1.35,-1.7,0,1.05,0,30],[1.6,1.35,-1.7,1.5,1.05,0,30],[3.4,1.0,-.1,0,.75,0,30],[3.4,1.0,2,0,.75,2,30],[-1.2,1.0,.5,-1.2,.85,2,40]],dict(cols=3,**o),ROOT+'cab2.png')])
