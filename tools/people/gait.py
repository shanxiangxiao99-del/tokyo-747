"""Movement for the street people: walking, running, standing about and some thirty poses, made on two
reference bodies and written as turns of 26 joints, each measured against its parent."""
from people import *
from scipy.interpolate import CubicSpline,PchipInterpolator
from crew import thumb_dirs
DG=np.pi/180
RB=['hips','spine','chest','neck','head']
for q in 'LR':RB+=[k+q for k in('clav','uarmA','uarm','larm','ltw','hand')]
for q in 'LR':RB+=[k+q for k in('uleg','lleg','foot','toe')]
RB+=['prop'];RI={k:i for i,k in enumerate(RB)};NB=len(RB)
RP={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck','prop':'hips'}
RS={'hips':'root','spine':'spine04','chest':'spine01','neck':'neck02','head':'head','prop':'root'}   # whose turn it takes
RH={'hips':None,'spine':'spine05','chest':'spine02','neck':'neck01','head':'head','prop':None}
for q in 'LR':
    RP.update({'clav'+q:'chest','uarmA'+q:'clav'+q,'uarm'+q:'uarmA'+q,'larm'+q:'uarm'+q,'ltw'+q:'larm'+q,'hand'+q:'ltw'+q,'uleg'+q:'hips','lleg'+q:'uleg'+q,'foot'+q:'lleg'+q,'toe'+q:'foot'+q})
    m={'clav':'clavicle.','uarmA':'upperarm01.','uarm':'upperarm02.','larm':'lowerarm01.','ltw':'lowerarm02.','hand':'wrist.','uleg':'upperleg01.','lleg':'lowerleg01.','foot':'foot.','toe':'toe2-1.'}
    for k,v in m.items():RS[k+q]=v+q;RH[k+q]=v+q
PARI=[RI[RP[k]] if RP[k] else -1 for k in RB]
def rmap():
    """what share of each of the rig's bones goes to which of the few"""
    b=base();M=np.zeros((len(b.order),NB))
    for i,k in enumerate(b.order):
        n=k.split('.')[0];q=k[-1] if '.' in k else '';t={'root':[('hips',1)],'pelvis':[('hips',1)],'spine05':[('hips',.35),('spine',.65)],'spine04':[('spine',1)],'spine03':[('spine',.5),('chest',.5)],'spine02':[('chest',1)],'spine01':[('chest',1)],'breast':[('chest',1)],'neck01':[('chest',.35),('neck',.65)],'neck02':[('neck',1)],'neck03':[('neck',.6),('head',.4)]}.get(n)
        if t is None:
            f=None
            if n=='clavicle':t=[('chest',.35),('clav'+q,.65)]
            elif n=='shoulder01':f='clav'
            elif n=='upperarm01':f='uarmA'
            elif n=='upperarm02':f='uarm'
            elif n=='lowerarm01':f='larm'
            elif n=='lowerarm02':f='ltw'
            elif n=='wrist' or n.startswith(('metacarpal','finger')):f='hand'
            elif n.startswith('upperleg'):f='uleg'
            elif n.startswith('lowerleg'):f='lleg'
            elif n=='foot':f='foot'
            elif n.startswith('toe'):f='toe'
            if t is None:t=[(f+q if f else 'head',1)]
        for a,w in t:M[i,RI[a]]=w
    return M
def rjoints(r):
    H=np.zeros((NB,3))
    for i,k in enumerate(RB):H[i]=r.H(RH[k]) if RH[k] else (r.H('upperleg01.L')+r.H('upperleg01.R'))/2
    return H
def reduce(B):
    """a pose of the full rig as local turns of the few joints, and where the hips are (against the rest pose)"""
    B.solve();b=base();G=[B.Gm[b.bi[RS[k]]] for k in RB];H=rjoints(B.r);h=H[0];ro=B.r.H('root');P=B.P[b.bi['root']]+G[0]@(h-ro);L=np.zeros((NB,4))
    for i in range(NB):p=PARI[i];L[i]=quat(G[i] if p<0 else G[p].T@G[i])
    return L,P-h
def rfk(L,mv,H):
    """few joints: global turns and places"""
    G=np.zeros((NB,3,3));P=np.zeros((NB,3))
    for i in range(NB):
        p=PARI[i];R=unquat(L[i])
        if p<0:G[i]=R;P[i]=H[i]+mv
        else:G[i]=G[p]@R;P[i]=P[p]+G[p]@(H[i]-H[p])
    return G,P
def rskin(m,G,P,H):
    """m.w: weights on the few"""
    R=np.einsum('nb,bij->nij',m.w,G);o=P-np.einsum('bij,bj->bi',G,H);p=np.einsum('nij,nj->ni',R,m.p)+m.w@o;n=np.einsum('nij,nj->ni',R,m.n);return p,n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def w3(m,M):
    """the three strongest of the few joints"""
    D=np.asarray(m.W@M);i=np.argsort(-D,1)[:,:3];w=np.zeros_like(D);np.put_along_axis(w,i,np.take_along_axis(D,i,1),1);m.w=w/w.sum(1,keepdims=True);return m
RX=lambda a:rot([1,0,0],a*DG)
RY=lambda a:rot([0,1,0],a*DG)
RZ=lambda a:rot([0,0,1],a*DG)
class Man(Body):
    """a reference body with feet, hands and a head that can be put somewhere"""
    def __init__(s,V):
        super().__init__(V);r=s.r;s.F={}
        for q in 'LR':
            a=r.H('foot.'+q);k=(V[:13380,0]*SD[q]>0)&(V[:13380,1]<.05);z=V[:13380][k][:,2];s.F[q]=dict(a=a,h=np.array([a[0],0,z.max()-.018]),b=np.array([a[0],0,r.H('toe2-1.'+q)[2]+.004]),l1=np.linalg.norm(r.H('lowerleg01.'+q)-r.H('upperleg01.'+q)),l2=np.linalg.norm(a-r.H('lowerleg01.'+q)))
        s.hh=r.H('upperleg01.L')[1];s.leg_=s.F['L']['l1']+s.F['L']['l2'];s.sp=abs(r.H('upperleg01.L')[0])
    def fresh(s):s.R={};s.move=np.zeros(3);return s
    def hips(s,p,R=np.eye(3)):
        """middle of the hip joints at p"""
        h=(s.r.H('upperleg01.L')+s.r.H('upperleg01.R'))/2;ro=s.r.H('root');s.R['root']=R;s.move=np.asarray(p,float)-(ro+R@(h-ro));s.solve();return s
    def ankle(s,q,z,x=None,pitch=0.,out=0.,y=0.):
        """where the ankle is when the flat foot would stand with its ankle over (x,z) and is turned about heel (+) or ball (-)"""
        f=s.F[q];x=f['a'][0] if x is None else x;R0=RY(-out*SD[q]);pv=f['h'] if pitch>0 else f['b'];R=R0@RX(pitch);A=np.array([x,0,z]);d=R0@(pv-f['a']*[1,0,1]);return A+d+R@(f['a']-pv)+[0,y,0],R
    def foot(s,q,A,R,toe=0.,kn=(.10,0,-1.)):
        f=s.F[q];h=s.pos('upperleg01.'+q);U,F=ik2(h,A,f['l1'],f['l2'],[kn[0]*SD[q],kn[1],kn[2]]);bn=np.cross(np.array([kn[0]*SD[q],kn[1],kn[2]]),[0,1.,0]);bn=nrm(bn);c=np.cross(U,F);N=nrm((bn if bn[0]<0 else -bn)*.12+c)
        s.leg(q,U,F,None,N);s.R['foot.'+q]=R
        for t in range(1,6):s.R[f'toe{t}-1.{q}']=R@RX(toe)
        s.solve();return s
    def chest(s,rx=0,ry=0,rz=0,head=(0,0,0),hg=None):
        """bend the spine; hg: where the head looks in space (turn, nod) whatever the chest does"""
        for i,b in enumerate(['spine05','spine04','spine03','spine02','spine01']):s.rel(b,RY(ry/5)@RX(rx/5)@RZ(rz/5))
        if hg is not None:
            G=s.G('spine01');T=RY(hg[1])@RX(hg[0])@RZ(hg[2] if len(hg)>2 else 0);D=G.T@T
            for b,f in(('neck01',.2),('neck02',.45),('neck03',.7),('head',1.)):s.R[b]=G@slerpR(D,f)
        else:
            for b,f in(('neck01',.2),('neck02',.2),('neck03',.2),('head',.4)):s.rel(b,RY(head[1]*f)@RX(head[0]*f)@RZ(head[2]*f))
        s.solve();return s
    def swingarm(s,q,sh,el,ab=9,tw=0,h=(0,0)):
        """arm hanging: sh forward swing, el bend at the elbow, ab away from the body (degrees, against the chest)"""
        C=s.G('spine01');sd=SD[q];U=C@RZ(ab*sd)@RX(sh)@np.array([0,-1.,0]);T=C@RY(-tw*sd);fw=T@np.array([-.18*sd,0,-1.]);ax=np.cross(U,nrm(fw));ax=nrm(ax);F=rot(ax,el*DG)@U;H=rot(ax,h[0]*DG)@F;P=nrm(np.cross(H,ax)*0+T@np.array([-sd,0,.12+h[1]]));s.arm(q,U,F,H,P);s.solve();return s
    def reach(s,q,w,pole,H,P,it=7,cl=.22):
        a=np.linalg.norm(s.r.H('lowerarm01.'+q)-s.r.H('upperarm01.'+q));b=np.linalg.norm(s.r.H('wrist.'+q)-s.r.H('lowerarm01.'+q));w=np.asarray(w,float)
        for _ in range(it):s.solve();U,F=ik2(s.pos('upperarm01.'+q),w,a,b,pole);s.arm(q,U,F,nrm(H),nrm(P),cl=cl)
        s.solve();return s
def per(x,y,t,k='pchip'):
    """a closed curve through points of one cycle"""
    x=np.asarray(x,float);y=np.asarray(y,float);X=np.r_[x-1,x,x+1];Y=np.r_[y,y,y]
    return (PchipInterpolator if k=='pchip' else CubicSpline)(X,Y)(np.asarray(t)%1)
def walk(B,ph,st=1.38,fem=0,arm=1.,lean=0.,limp=0.):
    """one moment of walking; ph 0: the right heel touches the ground. st: length of a whole cycle for legs of 0.79 m"""
    B.fresh();L=B.leg_;S=st*L/.79;w=2*np.pi;c=np.cos;y=B.hh-(.030-.004*fem)*L/.79-.019*c(2*w*(ph-.045))*L/.79
    yaw=(4.5+2.5*fem)*c(w*ph);tilt=(3.2+2.6*fem)*np.sin(w*(ph-.02));lat=(.019+.004*fem)*c(w*(ph-.27))     # right leg stands first half: lean over to the right
    B.hips([lat,y,-.012],RY(yaw)@RZ(tilt)@RX(-2.5));xw=.052-.022*fem
    for q in 'RL':
        p=(ph+(0 if q=='R' else .5))%1;sd=SD[q];out=5-2*fem;zf=-.318*L/.79+S*p     # flat ankle, against the hips
        if p<.62:
            a=per([0,.045,.085,.36,.42,.50,.56,.62],[19,9,0,0,-6,-23,-42,-60],p) if p>.0 else 19.;A,R=B.ankle(q,zf,sd*xw,a,out);toe=max(0,-a)*.62
        else:
            s=(p-.62)/.38;A0,_=B.ankle(q,-.318*L/.79+S*.62,sd*xw,-60,out);A1,_=B.ankle(q,-.318*L/.79,sd*xw,19,out);h00=2*s**3-3*s*s+1;h10=s**3-2*s*s+s;h01=-2*s**3+3*s*s;h11=s**3-s*s;z=h00*A0[2]+h10*.38*S*.35+h01*A1[2]+h11*.38*S*.55
            yy=np.interp(s,[0,1],[A0[1],A1[1]])+CubicSpline([0,.16,.36,.58,.78,1],[0,.036,.018,-.010,-.006,0])(s)*L/.79;a=PchipInterpolator([0,.14,.34,.55,.75,.9,1],[-60,-56,-30,-7,10,19,19])(s);A=np.array([sd*(xw+.012*np.sin(np.pi*s)),yy,z]);R=RY(-out*sd)@RX(a);toe=max(0,-a)*.62*(1-s)**2
        B.foot(q,A,R,toe,kn=(.07-.05*fem,0,-1))
    B.chest(-4.5-lean,-(yaw+(5.5-1.*fem)*c(w*ph)),-tilt*.9+1.2*c(w*(ph-.27)),hg=(-3-lean*.4,-yaw*.15,0))
    for q in 'RL':
        p=(ph+(0 if q=='R' else .5))%1;sw=-c(w*(p-.03));B.swingarm(q,(-3+(18-2*fem)*sw)*arm,12+(7+3*fem)*(sw+1)*arm,ab=7+1.5*fem,tw=22,h=(6,.1));hand(B,q,'rest')
    return B
FI={'rest':[(30,38,20),(34,42,22),(38,44,22),(42,42,22)],'open':[(2,10,6),(3,10,6),(4,11,6),(5,13,7)],'fist':[(60,80,42),(62,84,44),(64,84,44),(66,80,44)],'hold':[(38,48,24),(42,50,26),(46,50,26),(48,48,26)],'point':[(4,8,4),(62,88,42),(66,86,42),(66,82,42)]}
def hand(B,q,k):pass                       # fingers are part of the figure: they do not move in the street
def run(B,ph,st=2.75,fem=0,arm=1.):
    """one moment of running; ph 0: the right foot touches down"""
    B.fresh();L=B.leg_;k=L/.79;S=st*k;w=2*np.pi;c=np.cos;y=B.hh+(-.030-.042*c(2*w*(ph-.165)))*k;yaw=8*c(w*(ph-.02));tilt=2.6*np.sin(w*(ph+.02));lat=.012*c(w*(ph-.17))
    B.hips([lat,y,0],RY(yaw)@RZ(tilt)@RX(-9));T0=-.255*k;ST=.335
    for q in 'RL':
        p=(ph+(0 if q=='R' else .5))%1;sd=SD[q];xw=.045;out=4
        if p<ST:
            a=PchipInterpolator([0,.05,.16,.22,.28,ST],[9,0,0,-14,-38,-62])(p);A,R=B.ankle(q,T0+S*p,sd*xw,a,out);toe=max(0,-a)*.55
        else:
            s=(p-ST)/(1-ST);A0,_=B.ankle(q,T0+S*ST,sd*xw,-62,out);A1,_=B.ankle(q,T0,sd*xw,9,out);X=[0,.14,.30,.46,.62,.78,.90,1.];Z=np.array([A0[2],.60*k,.36*k,.04*k,-.26*k,-.445*k,-.40*k,A1[2]]);H=np.array([A0[1],.385*k,.475*k,.435*k,.335*k,.225*k,.135*k,A1[1]]);v0=S*(1-ST)
            z=CubicSpline(X,Z,bc_type=((1,v0*.55),(1,v0*.55)))(s);h=CubicSpline(X,H,bc_type=((1,1.6*k),(1,-.55*k)))(s);a=PchipInterpolator([0,.14,.32,.5,.7,.85,1],[-62,-78,-70,-38,-8,10,9])(s);A=np.array([sd*xw*.9,h,z]);R=RY(-out*sd)@RX(a);toe=max(0,-a)*.3*(1-s)
        B.foot(q,A,R,toe,kn=(.05,0,-1))
    B.chest(-7,-(yaw+11*c(w*(ph-.02))),-tilt*.8,hg=(-2,0,0))
    for q in 'RL':
        p=(ph+(0 if q=='R' else .5))%1;sw=-c(w*(p-.02));B.swingarm(q,-12+38*sw*arm,84+14*sw,ab=13+3*fem,tw=26,h=(4,.0))
    return B
def refs():
    out={}
    for g,h,n in((1,.5,'m'),(0,.48,'f')):
        V=world(human(gender=g,age=30,eth=(0,.8,.2),height=h,weight=.46,muscle=.5),.1);V[:,1]-=V[:13380,1].min();out[n]=Man(V)
    return out
# ---------- poses. Everything in the axes of the pipeline: he looks along -z, his left is -x, the ground is y = 0 ----------
def feet(B,xl,zl,xr,zr,ol=9,or_=9,pl=0,pr=0,kl=(.12,0,-1),kr=(.12,0,-1)):
    for q,x,z,o,p,k in(('L',xl,zl,ol,pl,kl),('R',xr,zr,or_,pr,kr)):A,R=B.ankle(q,z,x,p,o);B.foot(q,A,R,max(0,-p)*.6,kn=k)
def hang(B,q,sh=2,el=16,ab=8,tw=24):B.swingarm(q,sh,el,ab=ab,tw=tw,h=(6,.1))
def stand(B,side=1,fem=0,arms=True,head=(-2,0,0),rx=0):
    """weight on one leg. side 1: the right one"""
    k=B.leg_/.79;s=side;B.fresh();B.hips([s*.034*k,B.hh-.006,0],RZ(s*(3.4+1.6*fem))@RY(-s*4));w=.082-.012*fem
    if s>0:feet(B,-(w+.05)*k,-.055*k,(w-.012)*k,.01,14,7,kl=(.32,0,-1))
    else:feet(B,-(w-.012)*k,.01,(w+.05)*k,-.055*k,7,14,kr=(.32,0,-1))
    B.chest(rx,s*3,-s*4.2,hg=(head[0],head[1],head[2]))
    if arms:hang(B,'L',1+2*s,17+3*s,8.5);hang(B,'R',1-2*s,17-3*s,8.5)
    return B
UP=lambda B:B.hh/.851
def armpose(B,k,fem=0,s=1):
    """what the arms do while he stands; the legs of this pose are not used"""
    u=UP(B);E=lambda x,y,z:np.array([x*u,y*u,z*u]);r=B.r
    if k=='read':
        stand(B,s,fem,arms=False,head=(-27,-4,0),rx=-3);hang(B,'L',6,30,9);B.reach('R',E(.115,1.055,-.245),[.75,-1,.25],[-.42,.62,-.55],[-.55,.25,.72])
    elif k=='call':
        stand(B,s,fem,arms=False,head=(-4,3,-5),rx=1);hang(B,'L',3,20,9);e=B.pos('head')+E(.088,.028,-.012);B.reach('R',e+E(.010,-.165,-.085),[.45,-1,-.05],[-.02,.86,.40],[-.93,-.1,-.25])
    elif k=='film':
        stand(B,s,fem,arms=False,head=(4,0,0),rx=2);B.reach('R',E(.095,1.42,-.375),[.75,-1,.1],[-.25,.72,-.45],[-.72,.05,-.35]);B.reach('L',E(-.055,1.395,-.375),[-.75,-1,.1],[.35,.62,-.5],[.72,.2,-.2])
    elif k=='shade':
        stand(B,s,fem,arms=False,head=(6,0,0),rx=3);hang(B,'L',0,15,9);e=B.pos('eye.R');B.reach('R',e+E(.088,.030,-.055),[1,-.25,-.35],[-.88,.22,-.34],[-.12,-.86,-.35])
    elif k=='cover':
        stand(B,s,fem,arms=False,head=(-24,0,0),rx=-14);c=B.pos('head')+[0,.135*u,.02]
        for q in'LR':sd=SD[q];B.reach(q,c+E(sd*.085,.012,-.005),[sd*.9,.15,-.75],[-sd*.72,.12,.6],[-sd*.1,-.95,-.15])
    elif k=='mouth':
        stand(B,s,fem,arms=False,head=(3,0,0),rx=3);m=B.pos('oris01')
        for q in'LR':sd=SD[q];B.reach(q,m+E(sd*.062,-.098,-.045),[sd*.65,-1,-.1],[-sd*.36,.92,.05],[-sd*.25,.12,.95])
    elif k=='point':
        stand(B,s,fem,arms=False,head=(4,0,0),rx=1);hang(B,'L',0,16,9);C=B.G('spine01');B.arm('R',C@nrm([.22,.12,-1]),C@nrm([.12,.17,-1]),C@nrm([.08,.18,-1]),C@nrm([-.55,-.8,-.1]));B.solve()
    elif k=='pocket':
        stand(B,s,fem,arms=False,head=(-4,0,0),rx=-2)
        for q in'LR':sd=SD[q];B.reach(q,E(sd*.215,.90,-.035),[sd*.75,-.2,1.],[-sd*.10,-.90,-.42],[-sd*.92,.1,.2])
    elif k=='talk1':
        stand(B,s,fem,arms=False,head=(-2,0,2));hang(B,'L',4,24,9);B.reach('R',E(.205,1.06,-.30),[.6,-1,.35],[-.12,.28,-.92],[-.55,.80,.2])
    elif k=='talk2':
        stand(B,s,fem,arms=False,head=(-1,0,-2))
        for q in'LR':sd=SD[q];B.reach(q,E(sd*.215,1.02,-.27),[sd*.7,-1,.3],[sd*.22,.20,-.92],[-sd*.45,.85,.1])
    elif k=='umb':
        stand(B,s,fem,arms=False,head=(-3,0,0));hang(B,'L',2,18,9);B.reach('R',E(.135,1.075,-.215),[.75,-1,.35],[-.50,.18,-.80],[-.82,.05,.50])
    elif k=='cross':
        stand(B,s,fem,arms=False,head=(-3,0,0),rx=2);B.reach('R',E(-.075,1.075,-.200),[.8,-1,-.25],[-.90,.22,.02],[.1,.05,1]);B.reach('L',E(.085,1.105,-.165),[-.8,-1,-.25],[.92,.10,-.05],[-.1,.2,1])
    elif k=='wave1':
        stand(B,s,fem,arms=False,head=(4,0,0),rx=4)
        for q in'LR':sd=SD[q];C=B.G('spine01');B.arm(q,C@nrm([sd*.62,.92,-.12]),C@nrm([sd*.42,1,-.18]),C@nrm([sd*.3,1,-.2]),C@nrm([0,-.1,-1]));B.solve()
    elif k=='wave2':
        stand(B,s,fem,arms=False,head=(4,0,0),rx=4)
        for q in'LR':sd=SD[q];C=B.G('spine01');B.arm(q,C@nrm([sd*.34,1.05,-.2]),C@nrm([-sd*.22,1,-.25]),C@nrm([-sd*.3,1,-.2]),C@nrm([0,-.1,-1]));B.solve()
    elif k=='carry':
        stand(B,s,fem,arms=False,head=(-3,0,0),rx=0);hang(B,'R',3,18,9);B.swingarm('L',1,7,ab=13,tw=10,h=(2,.1))
    elif k=='tote':
        # strap over the left shoulder, the hand on it
        stand(B,s,fem,arms=False,head=(-3,0,0));hang(B,'R',3,18,9);sh=B.pos('upperarm01.L');B.reach('L',sh+E(-.035,-.125,-.165),[-.9,-1,.2],[.30,.70,.35],[.35,-.25,.9])
    elif k=='hurtarm':
        # the right hand holds the left arm
        stand(B,s,fem,arms=False,head=(-16,6,4),rx=-8);B.reach('L',E(.015,1.03,-.20),[-.8,-1,.1],[.80,-.05,-.35],[.1,.3,.95]);B.reach('R',E(-.075,1.045,-.255),[.8,-1,-.1],[-.90,.05,.25],[.1,.35,.9])
    elif k=='head':
        # a hand to the head
        stand(B,s,fem,arms=False,head=(-14,0,-7),rx=-7);hang(B,'L',4,20,9);e=B.pos('head');B.reach('R',e+E(.125,.045,-.065),[.9,-.8,-.4],[-.45,.85,.10],[-.82,-.35,-.1])
    B.solve();return B
def bodypose(B,k,fem=0):
    """standing aside: poses of the whole body"""
    u=UP(B);E=lambda x,y,z:np.array([x*u,y*u,z*u]);B.fresh();r=B.r;L1=B.F['L']['l1']
    if k=='crouch':
        B.hips(E(0,.335,.10),RX(-14));feet(B,-.13*u,-.06*u,.11*u,.10*u,14,12,-24,-30,(.45,0,-1),(.4,0,-1));B.chest(-46,4,0,head=(-14,0,0));c=B.pos('head')+B.G('head')@E(0,.125,.02)
        for q in'LR':sd=SD[q];B.reach(q,c+E(sd*.085,.02,.0),[sd*.9,-.2,-.6],[-sd*.7,.15,.65],[-sd*.1,-.95,-.1])
    elif k=='kneel':
        B.hips(E(.02,.455,.10),RX(-10));A,R=B.ankle('L',-.24*u,-.10*u,0,8);B.foot('L',A,R,0,(.15,0,-1));kn=E(.10,.055,.03);h=B.pos('upperleg01.R');U=nrm(kn-h);F=nrm([.04,.055,1.]);B.leg('R',U,F,None,[-1,0,0]);B.R['foot.R']=RX(-68);
        for t in range(1,6):B.R[f'toe{t}-1.R']=RX(-10)
        B.solve();B.move[1]-=B.pos('lowerleg01.R')[1]-.055*u;B.solve();A,R=B.ankle('L',-.24*u,-.10*u,0,8);B.foot('L',A,R,0,(.15,0,-1));B.chest(-34,-4,0,head=(-16,0,0))
        for q in'LR':sd=SD[q];B.reach(q,E(sd*.13+.02,.33,-.47),[sd*.8,-.3,.7],[-sd*.1,-.55,-.8],[-sd*.3,-.8,.45])
    elif k=='hose':
        B.hips(E(0,.80,.02),RY(-22)@RX(-6));feet(B,-.13*u,-.26*u,.14*u,.24*u,4,38,0,0,(.15,0,-1),(.5,0,-1));B.chest(-12,14,0,hg=(-4,0,0));B.reach('L',E(-.06,1.02,-.44),[-.7,-1,.1],[.35,.02,-.8],[.35,.75,.3]);B.reach('R',E(.20,.93,-.07),[.8,-.4,1.],[-.35,.05,-.9],[-.8,-.1,.45])
    elif k=='bench':
        B.hips(E(0,.505,.07),RX(9))
        for q in'LR':sd=SD[q];A,R=B.ankle(q,-.34*u,sd*.125*u,0,10);B.foot(q,A,R,0,(.12,.6,-1))
        B.chest(-7,0,0,head=(-8,0,0))
        for q in'LR':sd=SD[q];B.reach(q,E(sd*.115,.655,-.175),[sd*.9,-.8,.5],[-sd*.30,-.28,-.9],[-sd*.15,-.95,.2])
    elif k=='sit':
        # on the ground, one knee up, the hands round it
        B.hips(E(0,.105,.05),RX(16));B.leg('L',nrm([-.10,.60,-.80]),nrm([-.02,-.86,-.50]),(-.05,-.05,-1));B.leg('R',nrm([.20,.06,-1]),nrm([.12,-.06,-1]),(.30,.62,-.6));B.solve();k_=B.pos('lowerleg01.L');B.chest(-38,-4,0,head=(-16,4,0));B.reach('L',k_+E(-.055,-.055,-.075),[-.8,-1,.4],[.55,-.55,-.45],[.6,.15,.75]);B.reach('R',k_+E(.075,-.075,-.055),[.8,-1,.4],[-.75,-.35,-.4],[-.2,.3,.95])
    elif k=='sit2':
        # both knees up, a hand to the head
        B.hips(E(0,.105,.05),RX(12));B.leg('L',nrm([-.14,.66,-.76]),nrm([.0,-.90,-.40]),(-.08,-.05,-1));B.leg('R',nrm([.16,.58,-.80]),nrm([.02,-.88,-.45]),(.1,-.05,-1));B.solve();B.chest(-40,3,0,head=(-14,0,0));k_=B.pos('lowerleg01.L');B.reach('L',k_+E(.02,.055,.05),[-.8,-.6,.4],[.35,-.25,-.9],[.1,-.95,.1]);h=B.pos('head');B.reach('R',h+B.G('head')@E(.115,.045,-.075),[.6,-1,-.6],[-.45,.80,.25],[-.75,-.2,.35])
    elif k=='four':
        # on hands and knees
        B.hips(E(0,.435,.24),RX(-78))
        for q in'LR':sd=SD[q];h=B.pos('upperleg01.'+q);kn=E(sd*.11,.055,.26);B.leg(q,nrm(kn-h),nrm([sd*.02,.02,1]),None,[-1,0,0]);B.R['foot.'+q]=RX(-82)
        B.solve();B.chest(-8,0,0,head=(18,0,0))
        for q in'LR':sd=SD[q];B.reach(q,E(sd*.17,.065,-.30),[sd*.6,-.3,.8],[-sd*.05,-.12,-1],[0,-1,0])
    elif k[:3]=='lie':
        i=int(k[4]);t=k[3]
        if t=='B':
            # on the back: the head towards +z, face up
            B.hips(E(0,.118,0),RX(90)@RY(0));B.chest(3 if i==1 else -2,0,0,head=((-4,26,0),(-6,-34,4))[i-1])
            if i==1:B.leg('L',nrm([-.24,.05,-1]),nrm([-.16,-.09,-1]),(-.62,.62,-.5));A=E(.17,.075,-.62);h=B.pos('upperleg01.R');U,F=ik2(h,A,B.F['R']['l1'],B.F['R']['l2'],[.55,1,-.1]);B.leg('R',U,F,nrm([.35,-.1,-1]))
            else:B.leg('L',nrm([-.12,.03,-1]),nrm([-.10,-.07,-1]),(-.55,.66,-.5));B.leg('R',nrm([.30,.02,-1]),nrm([.24,-.07,-1]),(.66,.56,-.5))
            B.solve();s=B.pos('upperarm01.L')
            if i==1:B.arm('L',nrm([-1,-.10,.10]),nrm([-.55,-.10,.85]),nrm([-.35,-.12,.9]),(0,1,.05));B.arm('R',nrm([.80,-.10,-.62]),nrm([.45,-.07,-.9]),nrm([.25,-.1,-1]),(-.2,-1,0))
            else:B.arm('L',nrm([-.72,-.10,-.68]),nrm([-.50,-.06,-.85]),nrm([-.45,-.1,-.9]),(.2,-1,0));B.solve();B.reach('R',B.pos('spine04')+E(.06,.135,-.02),[1,-.4,.1],[-.93,.02,-.25],[-.05,-1,-.1])
        elif t=='F':
            # on the front: the head towards -z, face turned aside
            B.hips(E(0,.110,0),RX(-90));B.chest(2,0,0,head=((9,62,0),(9,-60,0))[i-1])
            if i==1:B.leg('L',nrm([-.13,.0,1]),nrm([-.10,-.02,1]),(-.30,-.35,.9));A=E(.30,.06,.42);h=B.pos('upperleg01.R');U,F=ik2(h,A,B.F['R']['l1'],B.F['R']['l2'],[1,-.05,-.55]);B.leg('R',U,F,nrm([.35,-.2,.9]),nrm(np.cross(U,F)))
            else:B.leg('L',nrm([-.26,.0,1]),nrm([-.20,-.02,1]),(-.5,-.35,.8));B.leg('R',nrm([.10,.0,1]),nrm([.13,-.02,1]),(.3,-.35,.9))
            B.solve()
            if i==1:B.arm('R',nrm([.85,-.12,-.55]),nrm([.10,-.10,-1]),nrm([-.25,-.10,-1]),(0,-1,0));B.arm('L',nrm([-.52,-.12,.85]),nrm([-.30,-.06,1]),nrm([-.2,-.08,1]),(0,1,0))
            else:B.arm('L',nrm([-.9,-.12,-.35]),nrm([-.35,-.1,-.95]),nrm([.2,-.1,-1]),(0,-1,0));B.arm('R',nrm([.95,-.12,-.10]),nrm([.55,-.08,-.85]),nrm([.5,-.1,-.9]),(0,-1,0))
        else:
            # curled up on the left side, head towards +z
            B.hips(E(0,.165,0),RY(0)@RZ(0)@rot([0,0,1],0)@(rot([1,0,0],np.pi/2)@rot([0,1,0],np.pi/2)));B.chest(-26,0,0,head=(-18,0,-6));G=B.G('root')
            B.leg('L',nrm(G@[-.02,-.62,-.80]),nrm(G@[.0,-.60,.80]),G@nrm([0,-.75,-.6]),G@[-1,0,0]);B.leg('R',nrm(G@[-.05,-.40,-.92]),nrm(G@[-.14,-.72,.68]),G@nrm([0,-.75,-.6]),G@[-1,0,0]);B.solve();C=B.G('spine01')
            B.arm('L',nrm(C@[.10,-.35,-1]),nrm(C@[.15,.55,-.8]),nrm(C@[.2,.8,-.4]),C@[.9,0,.2]);B.arm('R',nrm(C@[-.30,-.75,-.72]),nrm(C@[-.62,.10,-.75]),nrm(C@[-.6,.3,-.6]),C@nrm([-.6,-.3,.7]))
    elif k[:4]=='limp':
        R=np.random.RandomState(int(k[4])*7+1);i=int(k[4])-1;B.hips([0,B.hh,0]);B.chest([-18,14,-8][i],[14,-22,30][i],[9,-15,20][i],head=[(-26,12,8),(24,-22,12),(-12,32,-18)][i])
        for q in'LR':
            sd=SD[q];U=nrm([sd*(.60+R.rand()*.45),-.70+R.rand()*1.5,-.25+R.rand()*.34]);F=nrm(U*.55+np.array([sd*(.40-R.rand()*.8),.50-R.rand()*.85,-.30-R.rand()*.3]));B.arm(q,U,F,nrm(F+R.randn(3)*.2),nrm(np.cross(F,[sd*.3,.3,1.])))
            t=nrm([sd*(.12+R.rand()*.42),-1,-.42+R.rand()*.5]);sh=nrm(t+np.array([sd*(-.30+R.rand()*.35),.05,.25+R.rand()*.65]));B.leg(q,t,sh,None);B.R['foot.'+q]=B.R['lowerleg01.'+q]@RX(-22)
    B.solve();return B
ARMS=['read','call','film','shade','cover','mouth','point','pocket','talk1','talk2','umb','cross','wave1','wave2','carry','tote','hurtarm','head']
BODY=['standA','standB','crouch','kneel','hose','bench','sit','sit2','four','lieB1','lieB2','lieF1','lieF2','lieS1','limp1','limp2','limp3']
