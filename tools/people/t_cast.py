from mkstreet import *
import vw,sys
vw.link(ROOT+'out/people.webp');O=pickle.load(open('street.pkl','rb'));R=refs()
DY=dict(sato=('#2b3140','#2b3140','#e8e8ea','#141210','#222'),ken=('#4a5a3c','#37496b','#d8d4cc','#15120f','#ddd'),mai=('#c9553f','#33456a','#fff','#2a1c14','#eee'),aoi=('#3a3d46','#3a3d46','#f0ece4','#17130f','#222'),rin=('#b8956a','#23252c','#7d2a30','#1a1410','#2a1a14'),taro=('#262c3b','#2a2b30','#eee','#141210','#222'),goro=('#8b96a3','#6a5f4c','#fff','#a8a6a2','#5a3a22'),ume=('#6b3f4c','#2b2b30','#cfc6b4','#8d8a86','#222'),dan=('#7a4b2c','#5d6470','#fff','#6b4527','#8a5a34'),eva=('#c7a14a','#2e3f63','#ece6da','#a5743e','#eee'),sam=('#e6e2d8','#2b2e35','#fff','#0c0a09','#ddd'),jun=('#5d7fa3','#5d7fa3','#fff','#141210','#4a3524'),fire=('#4b3a22','#4b3a22','#fff','#141210','#222'),medic=('#a9bccb','#3b4c63','#fff','#141210','#222'),police=('#1b2338','#141a2a','#fff','#141210','#111'))
sel=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else list(O);mode=sys.argv[2] if len(sys.argv)>2 else 'stand';lod=int(sys.argv[3]) if len(sys.argv)>3 else 0;L=[];n=len(sel)
f_={s['n']:s['f'] for s in CAST};bg={s['n']:s['bag'] for s in CAST}
def pose(k,B,fem,i):
    if mode=='walk':walk(B,.02+i*.13,fem=fem)
    elif mode=='run':run(B,i*.13,fem=fem)
    elif mode=='stand':armpose(B,'carry',fem)
    else:
        (armpose if mode in ARMS else bodypose)(B,mode,fem)
for i,k in enumerate(sel):
    o,J,K=O[k];m=o[lod];B=R['f' if f_[k] else 'm'];pose(k,B,f_[k],i);Lq,mv=reduce(B);h0=rjoints(B.r)[0];G,P=rfk(Lq,(h0+mv)*J[0,1]/h0[1]-J[0],J)
    if bg[k]==1:p=RI['prop'];h=RI['handL'];G[p]=np.eye(3);P[p]=P[h]+G[h]@(J[p]-J[h])
    p,nn=rskin(m,G,P,J)
    if mode in('stand','walk')or mode in ARMS:p[:,1]-=p[m.mt!=7][:,1].min()
    d=[lin([int(c.lstrip('#')[j*(len(c)//3):(j+1)*(len(c)//3)]*(2 if len(c)<5 else 1),16)/255 for j in range(3)]) for c in DY[k]];T=np.array([[1,1,1],*d,[1,1,1],lin([.16,.12,.10]),[1,1,1]]);c=m.c*T[m.mt];ok=(m.mt[m.I]!=8).all(1)
    L.append((Mesh(p=p,n=nn,uv=m.uv,I=m.I[ok],c=c),dict(map='t_people.webp',alpha=1,at=[-(i-(n-1)/2)*.95,0,0],ry=(-.35 if mode!='walk' else -.9))))
vw.put('cast',L);w=n*.95;out=sys.argv[4] if len(sys.argv)>4 else 'cast';fov=2*np.degrees(np.arctan(1.0/9))
vw.shots([('cast',1980,int(1980*2/w),[[0,1.2,-9,0,.92,0,fov]],dict(ext=n*.6+1,sun=[2.5,4.5,-3.5]),ROOT+out+'.png')])
