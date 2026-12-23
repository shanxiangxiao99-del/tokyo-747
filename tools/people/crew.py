from dum import *;import vw,cv2
from t_outfits import small
SC=.108
def grip_solve(B,q,rg,tf=(.0082,.0086,.0083,.0074),rt=None):
    """curl every finger round a bar of radius rg lying across the palm; returns the centre of the bar (posed, hand frame axes) and the angles"""
    r=B.r;s=SD[q];a=B.A[q];Rh=B.G('wrist.'+q);H,P,T=Rh@a['H'],Rh@a['P'],Rh@a['T'];B.solve()
    k=[B.pos(f'finger{i}-1.'+q) for i in (2,3,4,5)];mc=np.mean(k,0);cen=mc+P*(rg+.0125)+H*(.004)
    ang=[]
    for i in range(4):
        f=f'finger{i+2}-';j=[r.H(f+'1.'+q),r.H(f+'2.'+q),r.H(f+'3.'+q),r.Tl(f+'3.'+q)];l=[np.linalg.norm(j[n+1]-j[n]) for n in range(3)]
        # in the plane across the bar: x along H, y along P
        p=np.array([(k[i]-cen)@H,(k[i]-cen)@P]);th=0.;res=[];u0=[Rh@(j[n+1]-j[n]) for n in range(3)];b0=[np.arctan2(u@P,u@H) for u in u0];R=rg+tf[i]
        for n in range(3):
            best=None
            for t in np.linspace(th-.1 if n else -.25,th+2.0,220):
                e=p+l[n]*np.array([np.cos(t),np.sin(t)]);d=e-p;x=np.clip(-(p@d)/(d@d),0,1);dm=np.linalg.norm(p+d*x)
                if dm>=R*(1 if n<2 else .97):best=t;eb=e
                elif best is not None:break
            if best is None:best=th+.6;eb=p+l[n]*np.array([np.cos(best),np.sin(best)])
            res.append(best);p=eb;th=best
        A=[res[0]-b0[0],(res[1]-b0[1])-(res[0]-b0[0]),(res[2]-b0[2])-(res[1]-b0[1])];ang.append(tuple(np.degrees(A)))
    return cen,ang
def thumb_dirs(B,q,D):
    """thumb phalanges aimed in the hand's own axes (along the hand, out of the palm, to the thumb side)"""
    a=B.A[q];r=B.r;Rh=B.G('wrist.'+q)
    for n,d in enumerate(D):
        k=f'finger1-{n+1}.'+q;u=nrm(r.Tl(k)-r.H(k)) if n==2 else nrm(r.H(f'finger1-{n+2}.'+q)-r.H(k));t=nrm(a['H']*d[0]+a['P']*d[1]+a['T']*d[2]);B.R[k]=Rh@swing(u,t)
FINGER=[f'finger{i}-{j}' for i in range(1,6) for j in(1,2,3)]
def seated(V,arms=True):
    B=Body(V);B.spine(root=6,rx=1,head=(-7,0,0))
    for q in 'LR':s=SD[q];B.leg(q,(s*.06,.10,-1),(s*-.02,-.86,-.5),(s*.07,.32,-1))
    B.solve();e=(B.pos('eye.L')+B.pos('eye.R'))/2;B.move=-e+np.array([0,0,.012]);B.solve();return B
BONES=['hips','spine','chest','neck','head'];
for q in 'LR':BONES+=[k+q for k in ['clav','uarm','larm','ltw','hand']+[f'f{i}{j}' for i in range(1,6) for j in(1,2,3)]+['uleg','lleg','foot']]
def bmap():
    b=base();M=np.zeros(len(b.order),int)
    for i,k in enumerate(b.order):
        n=k.split('.')[0];q=k[-1] if '.' in k else ''
        t={'root':'hips','pelvis':'hips','spine05':'hips','spine04':'hips','spine03':'spine','spine02':'spine','spine01':'chest','breast':'chest','neck01':'neck','neck02':'neck','neck03':'neck'}.get(n)
        if t is None:
            if n in('clavicle','shoulder01'):t='clav'+q
            elif n.startswith('upperarm'):t='uarm'+q
            elif n=='lowerarm01':t='larm'+q
            elif n=='lowerarm02':t='ltw'+q
            elif n=='wrist' or n.startswith('metacarpal'):t='hand'+q
            elif n.startswith('finger'):t='f'+n[6]+n[8]+q
            elif n.startswith('upperleg'):t='uleg'+q
            elif n.startswith('lowerleg'):t='lleg'+q
            elif n=='foot' or n.startswith('toe'):t='foot'+q
            else:t='head'
        M[i]=BONES.index(t)
    return M
SRC={'hips':'root','spine':'spine03','chest':'spine01','neck':'neck01','head':'head'}
for q in 'LR':
    SRC.update({'clav'+q:'clavicle.'+q,'uarm'+q:'upperarm01.'+q,'larm'+q:'lowerarm01.'+q,'ltw'+q:'lowerarm02.'+q,'hand'+q:'wrist.'+q,'uleg'+q:'upperleg01.'+q,'lleg'+q:'lowerleg01.'+q,'foot'+q:'foot.'+q})
    for i in range(1,6):
        for j in(1,2,3):SRC[f'f{i}{j}{q}']=f'finger{i}-{j}.{q}'
PAR={'hips':-1,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for q in 'LR':
    PAR.update({'clav'+q:'chest','uarm'+q:'clav'+q,'larm'+q:'uarm'+q,'ltw'+q:'larm'+q,'hand'+q:'ltw'+q,'uleg'+q:'hips','lleg'+q:'uleg'+q,'foot'+q:'lleg'+q})
    for i in range(1,6):
        for j in(1,2,3):PAR[f'f{i}{j}{q}']=f'f{i}{j-1}{q}' if j>1 else 'hand'+q
# ---------- the vinyl body: skin that can be seen, joints, marks ----------
def vinyl(B,V,dele,neck=True,hands=True,sub=True):
    b=base();keep=[(g=='body') and not all(v in dele for v in f) for g,f in zip(b.G,b.F)];m=build(V,b.T,b.F,b.FT,b.W,keep);D=np.asarray(m.W.todense());bi=b.bi
    nk=D[:,[bi['neck01'],bi['neck02'],bi['neck03']]].sum(1);return m,nk
