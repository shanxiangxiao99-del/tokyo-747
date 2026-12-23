from mhlib import *
SD={'L':-1,'R':1}
def world(V,k=.1):
    """to the game: metres, y up, looking along -z; left is -x"""
    return np.stack([-V[:,0],V[:,1],-V[:,2]],1)*k
class Body(Pose):
    def __init__(s,V):
        super().__init__(Rig(V));s.V=V;r=s.r;s.A={}
        for q in 'LR':
            a={};a['U']=nrm(r.H('lowerarm01.'+q)-r.H('upperarm01.'+q));a['F']=nrm(r.H('wrist.'+q)-r.H('lowerarm01.'+q));a['N']=nrm(np.cross(a['U'],a['F']))
            f2,f5,f3=r.H('finger2-1.'+q),r.H('finger5-1.'+q),r.H('finger3-1.'+q);w=r.H('wrist.'+q);a['H']=nrm((f3+r.H('finger4-1.'+q))/2-w);ac=nrm(f2-f5)  # towards the thumb side
            a['P']=nrm(np.cross(a['H'],ac))*(-SD[q]);a['T']=nrm(ac-a['H']*(ac@a['H']))  # P: out of the palm
            a['u']=nrm(r.H('lowerleg01.'+q)-r.H('upperleg01.'+q));a['f']=nrm(r.H('foot.'+q)-r.H('lowerleg01.'+q));a['n']=np.array([-1.,0,0]);a['o']=nrm((r.H('toe2-1.'+q)-r.H('foot.'+q))*[1,1,1])
            s.A[q]=a
    def arm(s,q,U,F,H=None,P=None,N=None,cl=.22,tw=.6):
        """directions of upper arm, forearm, hand (H) and palm (P, looking out of the palm)"""
        a=s.A[q];U=nrm(U);F=nrm(F);c=np.cross(U,F);N=nrm(c) if N is None and np.linalg.norm(c)>.12 else nrm(N if N is not None else c+1e-6)
        ch=s.G('spine01');sw=swing(ch@a['U'],U);s.R['clavicle.'+q]=slerpR(sw,cl)@ch;s.R['shoulder01.'+q]=slerpR(sw,cl*1.6)@ch
        Ru=frame(U,N)@frame(a['U'],a['N']).T;Rs=swing(s.R['shoulder01.'+q]@a['U'],U)@s.R['shoulder01.'+q]
        s.R['upperarm01.'+q]=slerpR(Ru@Rs.T,.45)@Rs;s.R['upperarm02.'+q]=Ru
        Rf=frame(F,N)@frame(a['F'],a['N']).T;s.R['lowerarm01.'+q]=Rf
        if H is None:s.R['lowerarm02.'+q]=Rf;return s
        Rh=frame(H,P)@frame(a['H'],a['P']).T;Rw=Rh@Rf.T
        # twist of the hand about the forearm, shared out along it
        q4=quat(Rw);tw_=quat_twist(q4,F);s.R['lowerarm02.'+q]=slerpR(unquat(tw_),tw)@Rf;s.R['wrist.'+q]=Rh;return s
    def leg(s,q,U,F,o=None,N=None):
        a=s.A[q];U=nrm(U);F=nrm(F);c=np.cross(U,F);N=nrm(N) if N is not None else (nrm(c) if np.linalg.norm(c)>.2 else np.array([-1.,0,0]))
        pr=s.G('pelvis.'+q);Ru=frame(U,N)@frame(a['u'],a['n']).T;s.R['upperleg01.'+q]=slerpR(Ru@pr.T,.8)@pr if False else Ru;s.R['upperleg02.'+q]=Ru
        Rl=frame(F,N)@frame(a['f'],a['n']).T;s.R['lowerleg01.'+q]=Rl
        if o is not None:
            Rf=frame(o,np.cross(o,[0,1,0]) if abs(nrm(o)[1])<.95 else N)
            s.R['foot.'+q]=frame(o,N)@frame(a['o'],a['n']).T
        return s
    def spine(s,rx=0,ry=0,rz=0,root=0,head=(0,0,0)):
        """bend in degrees shared over the spine. rx>0 leans back"""
        d=np.pi/180;s.R['root']=rot([1,0,0],root*d);k=['spine05','spine04','spine03','spine02','spine01']
        for b in k:s.rel(b,rot([0,1,0],ry*d/5)@rot([1,0,0],rx*d/5)@rot([0,0,1],rz*d/5))
        for b,f in (('neck01',.2),('neck02',.2),('neck03',.2),('head',.4)):s.rel(b,rot([0,1,0],head[1]*d*f)@rot([1,0,0],head[0]*d*f)@rot([0,0,1],head[2]*d*f))
        return s
    def fingers(s,q,C,thumb=None,spread=(0,0,0,0)):
        """C: [(knuckle, middle, tip) degrees] for four fingers; bends toward the palm"""
        a=s.A[q];d=np.pi/180;ax=a['T'];sg=1 if np.dot(np.cross(ax,a['H']),a['P'])>0 else -1
        for i,c in enumerate(C):
            r=s.r;f=f'finger{i+2}-';u=nrm(r.H(f+'2.'+q)-r.H(f+'1.'+q));v=nrm(ax-u*(ax@u))
            for j in range(3):
                L=rot(v*sg,c[j]*d)
                if j==0:L=L@rot(a['P'],spread[i]*d*SD[q])
                s.rel(f+f'{j+1}.'+q,L)
        if thumb:
            for j,(x,y,z) in enumerate(thumb):s.rel(f'finger1-{j+1}.'+q,rot(a['H'],x*d*SD[q])@rot(a['T']*sg,y*d)@rot(a['P'],z*d*SD[q]))
        return s
def quat(R):
    t=np.trace(R)
    if t>0:w=np.sqrt(1+t)/2;return np.array([w,(R[2,1]-R[1,2])/4/w,(R[0,2]-R[2,0])/4/w,(R[1,0]-R[0,1])/4/w])
    i=int(np.argmax(np.diag(R)));j,k=(i+1)%3,(i+2)%3;q=np.zeros(4);x=np.sqrt(max(1e-12,1+R[i,i]-R[j,j]-R[k,k]))/2;q[1+i]=x;q[0]=(R[k,j]-R[j,k])/4/x;q[1+j]=(R[j,i]+R[i,j])/4/x;q[1+k]=(R[k,i]+R[i,k])/4/x;return q/np.linalg.norm(q)
def unquat(q):
    w,x,y,z=q/np.linalg.norm(q);return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def quat_twist(q,ax):
    ax=nrm(ax);p=q[1:]@ax;t=np.r_[q[0],ax*p];n=np.linalg.norm(t)
    if n<1e-6:return np.array([1.,0,0,0])
    t=t/n;return t if t[0]>=0 else -t
def ik2(s,w,L1,L2,pole):
    d=w-s;l=np.linalg.norm(d);d=d/l;k=max(1,l/(L1+L2)*1.002);a,b=L1*k,L2*k;c=np.clip((a*a+l*l-b*b)/(2*a*l),-1,1);p=np.asarray(pole,float);p=nrm(p-d*(p@d));e=s+d*a*c+p*a*np.sqrt(1-c*c);return nrm(e-s),nrm(w-e)
