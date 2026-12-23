from mkstreet import *
import vw,sys
vw.link(ROOT+'out/people.webp');O=pickle.load(open('street.pkl','rb'));R=refs();L=[];bg={s['n']:s['bag'] for s in CAST}
A=ARMS+['stand','walk','run','crouch','sit','sit2','kneel','hose','four'];n=9
for i,k in enumerate(A):
    c='ken' if i%2 else 'mai';o,J,K=O[c];m=o[0];B=R['m' if c=='ken' else 'f'];f=int(c=='mai')
    if k=='walk':walk(B,.0,fem=f)
    elif k=='run':run(B,.1,fem=f)
    elif k in ARMS:armpose(B,k,f)
    elif k=='stand':stand(B,1,f)
    else:bodypose(B,k,f)
    Lq,mv=reduce(B);h0=rjoints(B.r)[0];G,P=rfk(Lq,(h0+mv)*J[0,1]/h0[1]-J[0],J);h=RI['handL'];p=RI['prop'];G[p]=np.eye(3);P[p]=P[h]+G[h]@(J[p]-J[h])
    p_,nn=rskin(m,G,P,J);ok=(m.mt[m.I]!=7).all(1);r=i//n
    L.append((Mesh(p=p_,n=nn,uv=m.uv,I=m.I[ok],c=m.c),dict(map='t_people.webp',alpha=1,at=[-(i%n-(n-1)/2)*.95,0,r*30],ry=-.5)))
vw.put('arms',L);w=n*.95;fov=2*np.degrees(np.arctan(1.0/9))
vw.shots([('arms',1980,int(1980*2/w)*3,[[0,1.2,-9+30*r,0,.92,30*r,fov] for r in range(3)],dict(ext=6,cols=1,sun=[2.5,4.5,-3.5]),ROOT+'arms.png')])
