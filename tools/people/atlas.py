"""All colour maps of the people in one picture. Every garment keeps its own charts; they are only moved, turned and scaled."""
from dum import *
import cv2,pickle
from rectpack import newPacker
AW,AH=4096,2048
def rd(p):
    a=cv2.imread(p,cv2.IMREAD_UNCHANGED);a=a if a.ndim==3 else cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
    if a.shape[2]==3:a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    return a.astype(np.float32)/255
def lum(a):return a[...,0]*.11+a[...,1]*.59+a[...,2]*.3
def charts(F,FT,T,gap=.012):
    """groups of faces whose pieces of the picture touch or overlap: label per face, boxes"""
    par=np.arange(len(T))
    def f(x):
        while par[x]!=x:par[x]=par[par[x]];x=par[x]
        return x
    for t in FT:
        for q in t[1:]:
            a,c=f(t[0]),f(q)
            if a!=c:par[a]=c
    l=np.array([f(t[0]) for t in FT]);ids=np.unique(l);B=[]
    for i in ids:u=T[[t for q in np.flatnonzero(l==i) for t in FT[q]]];B.append([*u.min(0),*u.max(0)])
    B=np.array(B);g=np.arange(len(ids))
    ch=True
    while ch:
        ch=False
        for i in range(len(B)):
            for j in range(i+1,len(B)):
                if g[i]==i and g[j]==j:
                    a,b=B[i],B[j];iw=min(a[2],b[2])-max(a[0],b[0]);ih=min(a[3],b[3])-max(a[1],b[1])
                    if iw>0 and ih>0 and iw*ih>.35*min((a[2]-a[0])*(a[3]-a[1]),(b[2]-b[0])*(b[3]-b[1])):B[i]=[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])];g[j]=i;ch=True
        for i in range(len(g)):
            while g[g[i]]!=g[i]:g[i]=g[g[i]]
    m={x:g[k] for k,x in enumerate(ids)};return np.array([m[x] for x in l]),{k:B[k] for k in set(g)}
class Item:
    """one picture and the pieces of it that are used"""
    def __init__(s,name,img,boxes,k):s.name=name;s.img=img;s.boxes=boxes;s.k=k;s.pos={}
def fill(a,m,n=6):
    """spread colour outward from the used pixels"""
    a=a.copy();m=m.copy()
    for _ in range(n):
        k=cv2.blur(m.astype(np.float32),(3,3));c=cv2.blur(a*m[...,None],(3,3));q=(~m)&(k>0);a[q]=c[q]/k[q][:,None];m=m|q
    return a
def pack(items,pad=3):
    P=newPacker(rotation=True);R={}
    for it in items:
        h,w=it.img.shape[:2]
        for b,(x0,y0,x1,y1) in it.boxes.items():
            W=max(4,int(np.ceil((x1-x0)*w*it.k)));H=max(4,int(np.ceil((y1-y0)*h*it.k)));R[(it.name,b)]=(W,H);P.add_rect(W+2*pad,H+2*pad,(it.name,b))
    P.add_bin(AW,AH);P.pack();ok=len(P.rect_list())==len(R);
    print('packed',len(P.rect_list()),'of',len(R),'use',round(sum((a+2*pad)*(b+2*pad) for a,b in R.values())/AW/AH,3))
    if not ok:return None
    out=np.zeros((AH,AW,4),np.float32);I={i.name:i for i in items}
    for _,x,y,w,h,r in P.rect_list():
        it=I[r[0]];W,H=R[r];tr=(w!=W+2*pad);b=it.boxes[r[1]];ih,iw=it.img.shape[:2]
        # y runs up in the maps
        m=pad/it.k;X0,X1=b[0]*iw-m,b[2]*iw+m;Y0,Y1=(1-b[3])*ih-m,(1-b[1])*ih+m;src=cv2.copyMakeBorder(it.img,int(m)+4,int(m)+4,int(m)+4,int(m)+4,cv2.BORDER_REPLICATE);o=int(m)+4
        s=src[int(round(Y0+o)):int(round(Y1+o)),int(round(X0+o)):int(round(X1+o))];t=cv2.resize(s,(W+2*pad,H+2*pad),interpolation=cv2.INTER_AREA if it.k<1 else cv2.INTER_LINEAR)
        if tr:t=np.rot90(t)
        y_=AH-y-h;out[y_:y_+h,x:x+w]=t;it.pos[r[1]]=(x+pad,y+pad,W,H,tr)
    return out
def move(it,uv,lab):
    """old picture coordinates -> new ones. lab: chart of every corner"""
    o=np.zeros_like(uv)
    for b,(x,y,W,H,tr) in it.pos.items():
        q=lab==b
        if not q.any():continue
        x0,y0,x1,y1=it.boxes[b];u=(uv[q,0]-x0)/(x1-x0);v=(uv[q,1]-y0)/(y1-y0)
        if tr:o[q]=np.stack([x+(1-v)*H,y+u*W],1)  # turned a quarter to the left
        else:o[q]=np.stack([x+u*W,y+v*H],1)
    return o/[AW,AH]
