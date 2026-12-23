"""The people in the streets: twelve passers-by and three kinds of crew, three grades of detail, and how they move -> out/street.json"""
from gait import *
def white(m,g):m.uv=np.full((len(m.p),2),.5);put(m,'white');m.mt=np.full(len(m.p),g,np.uint8);return m
def rbox(c,sz,b,col,W,g=7,R=np.eye(3),n=3):
    """a box with round edges"""
    p=[];I=[]
    for ax in range(3):
        for sg in(-1,1):
            u,v,w=np.eye(3)[(ax+1)%3],np.eye(3)[(ax+2)%3],np.eye(3)[ax]*sg;o=len(p)
            for i in range(n+1):
                for j in range(n+1):p.append(w+u*(i/n*2-1)+v*(j/n*2-1))
            for i in range(n):
                for j in range(n):a=o+i*(n+1)+j;t=[[a,a+n+1,a+n+2],[a,a+n+2,a+1]];I+=t if sg>0 else [x[::-1] for x in t]
    p=np.array(p);h=np.array(sz)/2;s=np.where(np.abs(p)>.99,np.sign(p),p);q=s*h;k=np.clip(q,-(h-b),h-b);d=q-k;l=np.linalg.norm(d,axis=1,keepdims=True);q=k+d/np.maximum(l,1e-9)*b;_,f,inv=np.unique(np.round(q,6),axis=0,return_index=True,return_inverse=True);q=q[f]@R.T+c;return white(solid(q,inv.ravel()[np.array(I)],col,W),g)
def strap(P,r,W,col=(.8,.8,.8),g=7,flat=3.2,up=None):return white(tube(P,r,6,col,W,flat=flat,up=up),g)
def surf(G,V):
    """everything worn so far as one surface, to lay things on"""
    M=[m for k,m in G if k in('clothes','hat')];o=0;I=[]
    for m in M:I.append(m.I+o);o+=len(m.p)
    return np.vstack([m.p for m in M]),np.vstack(I)
def brief(G,V):
    r=Rig(V);h=r.H('finger3-1.L')+[0,-.02,0];W=oneW('wrist.L');c=h+[0,-.20,0];G.append(('bag',rbox(c,(.085,.27,.39),.022,(1,1,1),W)));t=np.linspace(0,np.pi,9);G.append(('bag',strap(np.stack([np.zeros(9)+h[0],h[1]-.07+.075*np.sin(t)**.6,h[2]+.075*np.cos(t)],1),.007,W,(.5,.5,.5),flat=1)))
    G.append(('bag',rbox(c+[-.044,.045,0],(.012,.10,.33),.004,(.72,.72,.72),W,n=1)))
def handbag(G,V):
    r=Rig(V);h=r.H('finger3-1.L')+[0,-.02,0];W=oneW('wrist.L');c=h+[0,-.27,0];G.append(('bag',rbox(c,(.11,.24,.33),.035,(1,1,1),W)));t=np.linspace(0,np.pi,9)
    for x in(-.035,.035):G.append(('bag',strap(np.stack([h[0]+x*np.cos(t/2)*np.abs(np.cos(t)),h[1]-.15+.155*np.sin(t)**.6,h[2]+.09*np.cos(t)],1),.0065,W,(.55,.55,.55),flat=1)))
def paper(G,V):
    r=Rig(V);h=r.H('finger3-1.L')+[0,-.02,0];W=oneW('wrist.L');c=h+[0,-.30,0];G.append(('bag',rbox(c,(.12,.34,.30),.004,(1,1,1),W,n=1)));G.append(('bag',rbox(c+[-.0605,.02,0],(.003,.09,.16),.001,(.35,.35,.35),W,n=1)));t=np.linspace(0,np.pi,7);G.append(('bag',strap(np.stack([h[0]+0*t,h[1]-.135+.14*np.sin(t),h[2]+.06*np.cos(t)],1),.004,W,(.5,.5,.5),flat=1)))
def pack(G,V):
    r=Rig(V);P,I=surf(G,V);W=oneW('spine02');s=r.H('spine02');n=r.H('neck01');k=np.abs(P[:,0])<.10;b=P[k&(np.abs(P[:,1]-s[1])<.12)][:,2].max();y=(s[1]+n[1])/2-.05
    G.append(('bag',rbox([0,y,b+.062],(.28,.40,.15),.055,(1,1,1),W)));G.append(('bag',rbox([0,y-.075,b+.145],(.22,.19,.05),.022,(.8,.8,.8),W,n=2)));rm=raym(P,I)
    for q in'LR':
        x=SD[q]*.105;L=[]
        for a in np.linspace(-.5,3.3,15):
            c=np.array([x*(1+.12*max(0,np.sin(a))),y+.04,(r.H('spine02')[2]+n[2])/2]);d=np.array([0,np.sin(a),np.cos(a)]);l,_,_=rm.intersects_location([c+d*.6],[-d],multiple_hits=False);L.append(l[0]+d*.006 if len(l) else c+d*.12)
        G.append(('bag',strap(blur(np.array(L),1,False),.0045,W,(.6,.6,.6),up=[1,0,0])))
def coat(hem=.47,flare=.045,scarf=0):
    def f(G,V):
        r=Rig(V);g0=V[:13380,1].min();k=(V[:13380,1].max()-g0)/1.62;m=G[0][1];D=np.asarray(m.W.todense());b=base();lg=D[:,[i for n,i in b.bi.items() if n.startswith(('upperleg','lowerleg','foot'))]].sum(1);hy=r.H('upperleg01.L')[1];y0=hy+.035;y1=g0+hem*k;I=m.I
        ce=m.p[I].mean(1);torso=(lg[I].mean(1)<.35)&(ce[:,1]>y0-.03);arm=np.abs(ce[:,0])>.24*k;up=cutf2(m,torso|arm);old=up.mt.copy();up.p=up.p+up.n*np.where(old==1,.009,0)[:,None]
        # below the hips: a loft round both legs
        P=np.vstack([trimesh.sample.sample_surface(trimesh.Trimesh(m.p,I[(lg[I].mean(1)>.15)&(np.abs(ce[:,0])<.26*k)&(ce[:,1]<y0+.1)],process=False),9000,seed=1)[0],m.p[(lg>.2)|(np.abs(m.p[:,1]-y0)<.05)&(np.abs(m.p[:,0])<.24*k)],up.p[(np.abs(up.p[:,1]-y0)<.06)&(np.abs(up.p[:,0])<.23*k)]]);cz=(P[np.abs(P[:,1]-y0)<.05][:,2].max()+P[np.abs(P[:,1]-y0)<.05][:,2].min())/2
        a=np.linspace(0,2*np.pi,29)[:-1];a=np.sort(np.r_[a,-.035%(2*np.pi),.035]);n=len(a);d=np.stack([np.sin(a),-np.cos(a)],1);ys=np.linspace(y0+.012,y1,7);rad=[]
        for i,y in enumerate(ys):
            q=P[np.abs(P[:,1]-y)<.07][:,[0,2]]-[0,cz];h=np.array([(q@v).max() for v in d]);rad.append(h)
        rad=np.array(rad);X=[]
        # support -> outline, then never narrower than above
        for i in range(len(ys)):
            h=np.maximum.reduce(rad[:i+1])+(-.004 if i==0 else .006)+flare*(i/(len(ys)-1));x=np.array([min((h[j]/max(1e-6,d[j]@v) for j in range(n) if d[j]@v>.2)) for v in d]);x=(np.roll(x,1)+2*x+np.roll(x,-1))/4+.002;X.append(x)
        p=np.concatenate([np.stack([d[:,0]*x,np.full(n,y),d[:,1]*x+cz],1) for x,y in zip(X,ys)]);I=[]
        for i in range(len(ys)-1):
            for j in range(n):q,s=i*n+j,i*n+(j+1)%n;I+=[[q,q+n,s+n],[q,s+n,s]]
        I=np.array(I);A,B_,C=p[I[:,0]],p[I[:,1]],p[I[:,2]];e=np.cross(B_-A,C-A);I=I if (e[:,[0,2]]*(A[:,[0,2]]-[0,cz])).sum()>0 else I[:,::-1]
        t=np.repeat(np.linspace(0,1,len(ys)),n);kd=.10+.86*np.clip(t*1.7,0,1);wl=np.clip(.5-p[:,0]/.13,0,1);W=sparse.lil_matrix((len(p),len(b.order)));W[:,b.bi['root']]=(1-kd)[:,None];W[:,b.bi['upperleg01.L']]=(kd*wl)[:,None];W[:,b.bi['upperleg01.R']]=(kd*(1-wl))[:,None]
        jc=weldcolor(up);q_=(jc.mt==1)&(jc.p[:,1]<y0+.16*k);c=np.tile(np.median(jc.c[q_],0),(len(p),1));fr=np.isin(np.arange(len(p))%n,[0]);c[fr]*=.25;sk=white(Mesh(p=p,n=normals(p,I),uv=None,I=I,src=np.arange(len(p)),W=W.tocsr(),c=c),1)
        lo=cutf2(m,(~torso)&(~arm)&(ce[:,1]<y1+.09));lo.mt[:]=2;G[0]=('clothes',up);G.insert(1,('clothes',sk));G.insert(2,('clothes',lo))
        x0=X[0]+.007;yb=ys[0]+.012;B0=[np.stack([d[:,0]*(x0+e),np.full(n,yb+h),d[:,1]*(x0+e)+cz],1) for e,h in((-.006,.021),(.000,.018),(.001,-.018),(-.005,-.021))];pb=np.concatenate(B0);J=[]
        for i in range(3):
            for j in range(n):q,s=i*n+j,i*n+(j+1)%n;J+=[[q,q+n,s+n],[q,s+n,s]]
        J=np.array(J);A,B_,C=pb[J[:,0]],pb[J[:,1]],pb[J[:,2]];e=np.cross(B_-A,C-A);J=J if (e[:,[0,2]]*(A[:,[0,2]]-[0,cz])).sum()>0 else J[:,::-1]
        bw=white(solid(pb,J,(.42,.40,.38),oneW('root')),1);scarf and G.append(('hat',bw))
        if scarf:
            o=r.H('neck01')*.45+r.H('neck02')*.55+[0,-.015,.0];t=np.arange(18)/18*2*np.pi;w=nearW(up,np.array([o]))[0]
            for q,(R,h) in enumerate(((.080,-.012),(.074,.026))):L=np.stack([o[0]+np.sin(t)*R,o[1]+h-.022*np.cos(t)*1.,o[2]-np.cos(t)*R*1.12],1);G.append(('hat',white(tube(L,.026,6,(.9-.1*q,)*3,oneW('neck01'),closed=True,flat=1.),3)))
            q=np.array([[.03,-.045,-.105],[.035,-.12,-.135],[.038,-.22,-.145],[.04,-.30,-.142]])+o;G.append(('hat',strap(q,.011,oneW('spine01'),(.85,)*3,3,4.,[1,0,0])))
    return f
def lidded(col,brim,rise,rim=.052,back=.0,g=0,kind='helmet'):
    """helmet or cap"""
    def f(G,V):
        r=Rig(V);e=(r.H('eye.L')+r.H('eye.R'))/2;y=e[1]+rim;q=V[:13380];q=q[q[:,1]>y-.01];c=np.array([0,y,(q[:,2].max()+q[:,2].min())/2]);rx=np.abs(q[:,0]).max();rz=(q[:,2].max()-q[:,2].min())/2;W=oneW('head');t=np.linspace(0,np.pi/2,6);H=(V[:13380,1].max()-y)+rise
        cr=np.cos(t);cr[-1]=.02;D=lathe(cr*1.,np.sin(t)*H,16,c,[0,1,0],col,W);D.p[:,0]=(D.p[:,0]-c[0])*(rx+.016)+c[0];D.p[:,2]=(D.p[:,2]-c[2])*(rz+.018)+c[2];D.n=normals(D.p,D.I);G.append(('hat',white(D,g)))
        a=np.arange(20)/20*2*np.pi;f_=np.clip(-np.cos(a+np.pi),0,1)**1.5;o=[];
        for s,dy in((1.,0.),(1.+0,-.004)):
            for ex in(0,1):w=(brim*f_+back)*ex;o.append(np.stack([np.sin(a)*(rx+.015+w*.5),np.full(20,y+dy-.018*ex*f_),c[2]+np.cos(a)*(rz+.017+w)],1))
        p=np.concatenate(o);I=[]
        for i in range(20):
            j=(i+1)%20
            for u,v in((0,1),(3,2),(1,3)):I+=[[u*20+i,v*20+i,v*20+j],[u*20+i,v*20+j,u*20+j]]
        G.append(('hat',white(solid(p,np.array(I),tuple(np.array(col)*.8),W),g)))
        for i,(k,m) in enumerate(G):
            if k=='hair':h=m.p[m.I][:,:,1].max(1);G[i]=(k,cutf2(m,h<y+.012))
    return f
def fedora(G,V):
    r=Rig(V);e=(r.H('eye.L')+r.H('eye.R'))/2;y=e[1]+.058;q=V[:13380];q=q[q[:,1]>y-.01];c=np.array([0,y,(q[:,2].max()+q[:,2].min())/2]);rx=np.abs(q[:,0]).max()+.014;rz=(q[:,2].max()-q[:,2].min())/2+.016;W=oneW('head')
    def L(R,H,col):m=lathe(R,H,18,c,[0,1,0],col,W);m.p[:,0]*=rx;m.p[:,2]=(m.p[:,2]-c[2])*rz+c[2];m.n=normals(m.p,m.I);return white(m,7)
    G.append(('hat',L([1.52,1.0],[-.012,.0],(.8,)*3)));G.append(('hat',L([1.,.98,.90,.74,.40,.02],[0,.035,.070,.082,.070,.066],(.95,)*3)));G.append(('hat',L([1.015,1.01],[.004,.032],(.12,)*3)))
    for i,(k,m) in enumerate(G):
        if k=='hair':h=m.p[m.I][:,:,1].max(1);G[i]=(k,cutf2(m,h<y+.012))
def bands(H,col,w=.045,limbs=True,vest=None):
    """reflecting stripes round body, arms and legs"""
    def f(G,V):
        r=Rig(V);m=G[0][1];L=[]
        for h in H:o=r.H('spine03')*(1-h)+r.H('spine01')*h;o=o*[0,1,1];g=ring(m,o,[0,1,0],w,.014,col,26,near=o,bl=1);L.append(g)
        if limbs:
            for q in'LR':
                for a,b_,t in(('lowerarm01.','wrist.',.55),('lowerleg01.','foot.',.5)):A,B=r.H(a+q),r.H(b_+q);o=A+(B-A)*t;L.append(ring(m,o,nrm(B-A),w,.012,col,14,near=o,bl=1))
        for g in L:
            if g is not None:G.append(('hat',white(g,0)))
    return f
def seq(*F):
    def f(G,V):
        for x in F:x(G,V)
    return f
H=lambda g,age,w=.45,h=.5,mu=.48,eth=(0,.92,.08):dict(gender=g,age=age,eth=eth,weight=w,muscle=mu,height=h)
# n name, f woman, sc overall size, prop how the bag hangs: 0 none 1 in the hand 2 on the body
CAST=[
 dict(n='sato',f=0,sc=1.04,h=H(1,43,.56),skin='am2',clothes=['male_elegantsuit01'],shoes='shoes03',hair='short04',mod=brief,bag=1),
 dict(n='ken',f=0,sc=1.05,h=H(1,24,.42,.56),skin='am1',clothes=['male_casualsuit05'],shoes='shoes05',hair='short02',mod=pack,bag=2),
 dict(n='mai',f=1,sc=1.06,h=H(0,22,.42,.48),skin='af1',clothes=['female_casualsuit01'],shoes='shoes05',hair='ponytail01',mod=handbag,bag=1),
 dict(n='aoi',f=1,sc=1.06,h=H(0,34,.42,.5),skin='af1',clothes=['male_elegantsuit01'],shoes='shoes04',hair='bob02',mod=handbag,bag=1),
 dict(n='rin',f=1,sc=1.06,h=H(0,28,.40,.5),skin='af2',clothes=['male_elegantsuit01'],shoes='shoes04',hair='long01',mod=seq(coat(.46,.05,1),handbag),bag=1),
 dict(n='taro',f=0,sc=1.05,h=H(1,36,.5,.54),skin='am1',clothes=['male_elegantsuit01'],shoes='shoes03',hair='short01',mod=seq(coat(.50,.035),brief),bag=1),
 dict(n='goro',f=0,sc=1.02,h=H(1,69,.52,.44),skin='am3',clothes=['male_casualsuit03'],shoes='shoes01',hair='short04',mod=fedora,bag=0),
 dict(n='ume',f=1,sc=1.03,h=H(0,66,.55,.44),skin='af3',clothes=['male_elegantsuit01'],shoes='shoes04',hair='ponytail01',mod=seq(coat(.42,.05,1),paper),bag=1),
 dict(n='dan',f=0,sc=1.08,h=H(1,31,.5,.6,.55,(0,.05,.95)),skin='cm1',clothes=['male_casualsuit02'],shoes='shoes01',hair='short01',mod=pack,bag=2),
 dict(n='eva',f=1,sc=1.07,h=H(0,27,.42,.56,.5,(0,.05,.95)),skin='cf1',clothes=['male_casualsuit05'],shoes='shoes05',hair='long01',mod=paper,bag=1),
 dict(n='sam',f=0,sc=1.08,h=H(1,28,.45,.58,.58,(.95,.0,.05)),skin='bm1',clothes=['male_casualsuit04'],shoes='shoes05',hair='short04',bag=0),
 dict(n='jun',f=0,sc=1.04,h=H(1,39,.62,.5,.6),skin='am2',clothes=['male_worksuit01'],shoes='shoes01',hair='short02',mod=lidded((.86,.86,.84),.03,.030,back=.008),bag=0),
 dict(n='fire',f=0,sc=1.07,h=H(1,33,.55,.56,.62),skin='am1',clothes=['male_casualsuit02'],shoes='shoes03',hair='short02',mod=seq(bands((-.0,.62),(.80,.82,.35),.05),lidded((.55,.57,.60),.045,.035,.045,.03)),bag=0),
 dict(n='medic',f=0,sc=1.05,h=H(1,35,.48,.54,.5),skin='am2',clothes=['male_casualsuit02'],shoes='shoes03',hair='short04',mod=seq(bands((.05,),(.55,.05,.03),.03,False),lidded((.9,.9,.9),.03,.032,.05,.008)),bag=0),
 dict(n='police',f=0,sc=1.06,h=H(1,37,.5,.56,.55),skin='am1',clothes=['male_casualsuit02'],shoes='shoes03',hair='short01',mod=seq(bands((.0,.68),(.72,.80,.10),.055,False),lidded((.012,.018,.05),.055,.042,.050)),bag=0),
]
def figure(S,lods=(0,1,2)):
    V,o,_=char(S,lods);B=Body(V);B.fingers('L',FI['rest'],spread=(3,0,-2,-5));B.fingers('R',FI['rest'],spread=(3,0,-2,-5))
    for q in'LR':thumb_dirs(B,q,[(.66,.38,.65),(.86,.25,.45),(.95,.14,.3)])
    B.solve();J=rjoints(B.r);h=B.r.H('finger3-1.L')+[0,-.02,0];J[RI['prop']]=h;M=rmap()
    for l in o:
        m=o[l];m.p=B.skin(m.p,m.W);renorm(m) if l==0 else None;w3(m,M)
        if S.get('bag')==1:g=m.mt==7;m.w[g]=0;m.w[g,RI['prop']]=1
        if l==0:
            r=B.r;W=oneW('wrist.R');a=B.A['R'];c=r.H('finger3-1.R')+a['P']*.022+a['H']*.012;R=np.stack([a['T'],a['P'],a['H']],1);R=R if np.linalg.det(R)>0 else R*[1,-1,1];x=rbox(c,(.072,.009,.146),.003,(.02,.02,.025),W,8,R,1);x.w=np.zeros((len(x.p),NB));x.w[:,RI['handR']]=1
            y=Mesh(p=np.vstack([m.p,x.p]),n=np.vstack([m.n,x.n]),uv=np.vstack([m.uv,x.uv]),I=np.vstack([m.I,x.I+len(m.p)]),src=np.arange(len(m.p)+len(x.p)),W=sparse.vstack([m.W,x.W]).tocsr(),c=np.vstack([m.c,x.c]),mt=np.r_[m.mt,x.mt]);y.w=np.vstack([m.w,x.w]);o[l]=y
    # points that touch the ground: heel and ball of both feet, under the sole
    K=[]
    for q in'LR':
        m=o[0];k=(m.p[:,1]<.05)&(m.p[:,0]*SD[q]>0)&(m.mt!=7);z=m.p[k][:,2];x=J[RI['foot'+q]][0];K+=[[x,0,z.max()-.02],[x,0,J[RI['toe'+q]][2]-.02]]
    return o,J,np.array(K)
ry=lambda v:np.asarray(v)*[-1,1,-1]                      # the game's people look along +z
def clips():
    """turns as numbers -32767..32767 (w x y z), hips as height and place against the hips' own height"""
    R=refs();C=[];N=[];A=[];FL=[]
    for f,B in(('m',R['m']),('f',R['f'])):
        fem=int(f=='f');Q=[];h0=rjoints(B.r)[0]
        def add(name,feetk):
            L,mv=reduce(B);P=(h0+mv)/h0[1];L=L*np.where(L[:,:1]<0,-1,1);Q.append((L*[1,-1,1,-1],P*[-1,1,-1]))
            if f=='m':N.append(name)
        for i in range(32):walk(B,i/32,fem=fem);add('walk',1)
        for i in range(24):run(B,i/24,fem=fem);add('run',1)
        for k in ARMS:armpose(B,k,fem);add(k,1)
        for k in BODY:
            if k[:5]=='stand':stand(B,1 if k=='standA' else -1,fem)
            else:bodypose(B,k,fem)
            add(k,0)
        # neighbours in a cycle must not take the long way round
        for a,n in((0,32),(32,24)):
            for i in range(1,n):s=np.sign((Q[a+i][0]*Q[a+i-1][0]).sum(1));s[s==0]=1;Q[a+i]=(Q[a+i][0]*s[:,None],Q[a+i][1])
        C.append(Q)
    q=np.array([[x[0] for x in Q] for Q in C]);p=np.array([[x[1] for x in Q] for Q in C]);return N,q,p
def export(out):
    pk=Pack();pk.h['bones']=RB;pk.h['par']=PARI;ch=[]
    for S in CAST:
        o,J,K=out[S['n']];g=S['n'];ch.append(dict(n=g,f=S['f'],sc=S['sc'],bag=S.get('bag',0),J=[[round(float(x),5) for x in ry(v)] for v in J],K=[[round(float(x),4) for x in ry(v)] for v in K]))
        for l,m in o.items():
            m2=Mesh(p=ry(m.p),n=ry(m.n),uv=m.uv,I=m.I,src=np.arange(len(m.p)),W=m.W,c=m.c,mt=m.mt,a=m.w)
            def iw(m):
                i=np.argsort(-m.a,1)[:,:3];w=np.take_along_axis(m.a,i,1);w=w/w.sum(1,keepdims=True);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);i[q==0]=0;return i.astype(np.uint8),q.astype(np.uint8)
            pk.mesh(f'{g}{l}',m2,uv=(l==0),extra=dict(g=(lambda m:m.mt.astype(np.uint8),0),j=(lambda m:iw(m)[0],0),w=(lambda m:iw(m)[1],0)))
    N,q,p=clips();pk.h['clip']=N;pk.h['nq']=list(q.shape);pk.h['q']=pk.arr(np.round(q*32767).astype(np.int16));pk.h['hp']=pk.arr(p.astype(np.float32));pk.h['ch']=ch;it=atlas()['items']['white'];uv=move(it,np.array([[.5,.5]]),np.zeros(1,int))[0];pk.h['white']=[float(uv[0]),float(uv[1])];pk.save(ROOT+'out/street.bin')
if __name__=='__main__':
    out={}
    for S in CAST:o,J,K=figure(S);out[S['n']]=(o,J,K);print(S['n'],{l:(len(m.p),len(m.I)) for l,m in o.items()},flush=True)
    pickle.dump(out,open(ROOT+'street.pkl','wb'));export(out)
