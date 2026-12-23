from atlas import *
def paintuv(n,F,FT,T,v=None):
    m=np.zeros((n,n),np.uint8)
    for t in FT:cv2.fillPoly(m,[np.round(np.stack([T[t][:,0]*n,(1-T[t][:,1])*n],1)).astype(np.int32)],255)
    return m>0
def norm(g,m,mean,con=1.):
    a=g[m];mu,sd=np.median(a),a.std()+1e-6;return np.clip(mean+(g-mu)*(mean/max(mu,.08))*con,.03,1)
def inpaint(a,m,r=5):
    s=.5;b=cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);k=cv2.dilate(cv2.resize(m.astype(np.uint8),(b.shape[1],b.shape[0]),interpolation=cv2.INTER_NEAREST),np.ones((9,9),np.uint8));o=b.copy()
    for c in range(3):o[...,c]=cv2.inpaint((np.clip(b[...,c],0,1)*255).astype(np.uint8),k,r,cv2.INPAINT_TELEA)/255.
    o=cv2.resize(o,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR);k=cv2.GaussianBlur(cv2.resize(k,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_NEAREST).astype(np.float32),(0,0),2)[...,None];return a*(1-k)+o*k
# groups: 0 as it is, 1 top, 2 trousers/skirt, 3 shirt under a jacket
def cloth_img(n):
    """neutral cloth to be dyed per person, without logos; and what each pixel belongs to"""
    c=cloth('clothes/'+n);d=c.dir+n;a=rd(d+'_diffuse.png')[...,:3];N=1024;a=cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA);use=paintuv(N,c.F,c.FT,c.T);ao=rd(d+'_ao.png')[...,:3] if os.path.exists(d+'_ao.png') else None
    ao=lum(cv2.resize(ao,(N,N),interpolation=cv2.INTER_AREA)) if ao is not None else np.ones((N,N),np.float32)
    B,G_,R=a[...,0],a[...,1],a[...,2];mx,mn=a.max(2),a.min(2);sat=(mx-mn)/np.maximum(mx,.02);g=lum(a);grp=np.zeros((N,N),np.uint8);out=a.copy()
    # which part of the picture is worn on the legs
    b=base();W=cw(c);lg=[i for k,i in b.bi.items() if k.startswith(('upperleg','lowerleg','pelvis','foot'))];wl=np.asarray(W[:,lg].sum(1)).ravel();F3=[(f,t) for f,t in zip(c.F,c.FT)];leg=np.zeros((N,N),np.uint8);par=list(range(len(c.T)))
    def fd(x):
        while par[x]!=x:par[x]=par[par[x]];x=par[x]
        return x
    for t in c.FT:
        for q in t[1:]:
            a_,b_=fd(t[0]),fd(q)
            if a_!=b_:par[a_]=b_
    low=[fd(t[0]) for t in c.FT];score={}
    for f,l in zip(c.F,low):score.setdefault(l,[]).append(wl[f].mean())
    isleg={l:np.mean(v)>.5 for l,v in score.items()};cm={}
    for l in isleg:
        k_=np.zeros((N,N),np.uint8)
        for (f,t),q in zip(F3,low):
            if q==l:cv2.fillPoly(k_,[np.round(np.stack([c.T[t][:,0]*N,(1-c.T[t][:,1])*N],1)).astype(np.int32)],1)
        cm[l]=(k_>0,a[k_>0].mean(0) if (k_>0).any() else np.zeros(3))
        if n=='male_casualsuit05' and cm[l][1][0]<cm[l][1][2]*1.12:isleg[l]=False
    for (f,t),l in zip(F3,low):
        if isleg[l]:cv2.fillPoly(leg,[np.round(np.stack([c.T[t][:,0]*N,(1-c.T[t][:,1])*N],1)).astype(np.int32)],1)
    leg=cv2.dilate(leg,np.ones((5,5),np.uint8))>0
    if n in('male_casualsuit04','male_casualsuit02','female_casualsuit01','female_casualsuit02','female_sportsuit01'):
        top=~leg;odd=top&~((B>R*1.55)&(B>G_*1.1));odd=cv2.morphologyEx(odd.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0;p=inpaint(a,odd&cv2.dilate(use.astype(np.uint8),np.ones((9,9)))>0);g2=norm(lum(p),top&use,.74,.9);out[top]=g2[top][:,None];grp[top]=1
        out[leg]=norm(g,leg&use,.62,1.05)[leg][:,None];grp[leg]=2
    elif n=='male_casualsuit01':
        sh=use&(R>B*1.12);top=~leg&~sh;out[top]=norm(g,top&use,.74,1.15)[top][:,None];grp[top]=1;out[leg]=norm(g,leg&use,.55,1.)[leg][:,None];grp[leg]=2
    elif n in('male_casualsuit03','female_elegantsuit01','male_casualsuit05'):
        st=(R>G_*1.25)&(sat>.25);st=cv2.blur((st|((mx<.16)&(sat>.2))).astype(np.float32),(31,31))>.09;st&=~leg
        ol=~st&~leg
        w=np.clip(.86-.5*cv2.GaussianBlur(np.clip((R-.18)*2.2,0,1),(0,0),.6),0,1);k=3 if n=='male_casualsuit05' else 1;out[st]=w[st][:,None];grp[st]=k
        if n=='male_casualsuit05':out[ol]=norm(g,ol&use,.7,1.2)[ol][:,None];grp[ol]=1
        elif n=='female_elegantsuit01':leg=leg|ol;out[leg]=norm(g,leg&use,.66,1.3)[leg][:,None];grp[leg]=2
        if n!='female_elegantsuit01':out[leg]=norm(g,leg&use,.62,1.05)[leg][:,None];grp[leg]=2
    elif n=='male_elegantsuit01':
        fa=np.ones((N,N),bool)
        for l,(k_,mc) in cm.items():
            if mc.mean()>.42:fa&=~(cv2.dilate(k_.astype(np.uint8),np.ones((5,5)))>0)
        fa&=~((np.arange(N)[:,None]>470)&(np.arange(N)[:,None]<735)&(np.arange(N)[None]>742));out[fa]=np.clip(g[fa]/.165*.62,.12,1)[:,None];grp[fa]=1
    elif n=='male_worksuit01':
        bl=(B>R*1.15)&(g>.2);out[bl]=norm(g,bl&use,.7,1.1)[bl][:,None];grp[bl]=1
    if n!='male_elegantsuit01':out=out*np.clip(ao,.5,1)[...,None]**.8
    out=fill(np.dstack([out,np.ones((N,N))]).astype(np.float32),use,9);return out,grp,c
def brows(skin,n,col,k=1.):
    """eyebrows painted into the skin where the strip of hair is pinned"""
    c=cloth('eyebrows/'+n);b=base();a=rd(c.dir+n+'.png') if os.path.exists(c.dir+n+'.png') else None
    if a is None:return skin
    uvb={}
    for i in b.body:
        for v,t in zip(b.F[i],b.FT[i]):uvb.setdefault(v,b.T[t])
    U=np.array([sum(w*uvb.get(i,np.zeros(2)) for i,w in zip(I,W)) for I,W in zip(c.I,c.Wt)]);H,Wd=skin.shape[:2];h,w=a.shape[:2];S=skin.copy()
    for f,t in zip(c.F,c.FT):
        s=np.float32([[c.T[q][0]*w,(1-c.T[q][1])*h] for q in t[:4]]);d=np.float32([[U[q][0]*Wd,(1-U[q][1])*H] for q in f[:4]]);x0,y0=np.floor(d.min(0)).astype(int)-1;x1,y1=np.ceil(d.max(0)).astype(int)+2
        if x1-x0>200 or y1-y0>200 or x0<0:continue
        M=cv2.getPerspectiveTransform(s,d-np.float32([x0,y0]));p=cv2.warpPerspective(a,M,(x1-x0,y1-y0),flags=cv2.INTER_AREA);m=np.zeros((y1-y0,x1-x0),np.uint8);cv2.fillConvexPoly(m,np.round(d-np.float32([x0,y0])).astype(np.int32),1);al=(p[...,3]*m*k)[...,None];S[y0:y1,x0:x1,:3]=S[y0:y1,x0:x1,:3]*(1-al)+np.array(col)*al
    return S
SKINS={'am1':('young_asian_male/young_lightskinned_male_diffuse3','eyebrow001'),'am2':('middleage_asian_male/middleage_lightskinned_male_diffuse2','eyebrow006'),'am3':('old_asian_male/old_lightskinned_male_diffuse2','eyebrow010'),'af1':('young_asian_female/young_lightskinned_female_diffuse3','eyebrow002'),'af2':('middleage_asian_female/middleage_lightskinned_female_diffuse2','eyebrow009'),'af3':('old_asian_female/old_lightskinned_female_diffuse2','eyebrow011'),'cm1':('young_caucasian_male2/young_lightskinned_male_diffuse2','eyebrow012'),'cf1':('young_caucasian_female/young_lightskinned_female_diffuse','eyebrow003'),'bm1':('young_african_male/young_darkskinned_male_diffuse','eyebrow004')}
CL=['male_elegantsuit01','male_casualsuit01','male_casualsuit05','male_casualsuit04','male_casualsuit02','male_casualsuit03','male_worksuit01','female_elegantsuit01','female_casualsuit01']
HAIR=['short01','short02','short04','bob01','bob02','long01','ponytail01']
SHOE=['shoes01','shoes03','shoes04','shoes05']
HEADBOX=(.640,.148,.995,.819);HANDBOX=(.569,.010,.764,.197)
BODYBOX=(.008,.137,.753,.975)
def rast(V,N=1024):
    """what lies under every pixel of the skin map: place in space, main bone"""
    b=base();P=np.zeros((N,N,3),np.float32);K=np.full((N,N),-1,np.int16);mp=np.asarray(b.W.argmax(1)).ravel()
    for i in b.body:
        f,t=b.F[i],b.FT[i];q=np.stack([b.T[t][:,0]*N,(1-b.T[t][:,1])*N],1)
        for j in range(1,len(f)-1):
            A=q[[0,j,j+1]];x0,y0=np.maximum(np.floor(A.min(0)-1),0).astype(int);x1,y1=np.minimum(np.ceil(A.max(0)+1),N-1).astype(int)
            X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(A[1,1]-A[2,1])*(A[0,0]-A[2,0])+(A[2,0]-A[1,0])*(A[0,1]-A[2,1])
            if abs(d)<1e-9:continue
            a=((A[1,1]-A[2,1])*(X-A[2,0])+(A[2,0]-A[1,0])*(Y-A[2,1]))/d;c=((A[2,1]-A[0,1])*(X-A[2,0])+(A[0,0]-A[2,0])*(Y-A[2,1]))/d;e=1-a-c;m=(a>=-.08)&(c>=-.08)&(e>=-.08)
            if not m.any():continue
            v=V[[f[0],f[j],f[j+1]]];P[y0:y1+1,x0:x1+1][m]=(a[...,None]*v[0]+c[...,None]*v[1]+e[...,None]*v[2])[m];K[y0:y1+1,x0:x1+1][m]=mp[f[0]]
    return P,K
def dummyskin(N=1536):
    """vinyl, rubber joints and seams painted where they lie on the body"""
    V=world(calm(human(gender=1,age=34,eth=(.25,.35,.4),muscle=.55)),.1);r=Rig(V);B=Body(V);P,K=rast(V,N);bn=base().order;name=np.array([bn[k] if k>=0 else '' for k in range(len(bn))]);sk=np.array([.36,.61,.80],np.float32)  # b g r, srgb
    a=np.tile(sk,(N,N,1));rub=np.array([.075,.07,.065],np.float32);R=np.zeros((N,N),np.float32)
    def band(o,u,w,sel,soft=.0006):
        d=np.abs((P-o)@nrm(u));k=np.clip((w-d)/soft+.5,0,1)*sel;np.maximum(R,k,out=R)
    nm=np.where(K>=0,name[np.maximum(K,0)],'')
    for q in 'LR':
        for i in range(1,6):
            for j in((3,) if i==1 else (1,2,3)):
                k=f'finger{i}-{j}.{q}';o=r.H(k);u=nrm(r.Tl(k)-o);band(o,u,.0030 if j>1 else .0022,(np.linalg.norm(P-o,axis=2)<.022)&np.char.startswith(nm,'finger')|((np.linalg.norm(P-o,axis=2)<.014)&(j==1)))
        w=r.H('wrist.'+q);band(w,B.A[q]['F'],.017,np.linalg.norm(P-w,axis=2)<.06);e=r.H('lowerarm01.'+q);band(e,nrm(B.A[q]['U']+B.A[q]['F']),.032,np.linalg.norm(P-e,axis=2)<.085)
        k=r.H('lowerleg01.'+q);band(k,[0,1,0],.042,np.linalg.norm(P-k,axis=2)<.12);f=r.H('foot.'+q);band(f,[0,1,0],.022,np.linalg.norm(P-f,axis=2)<.1)
    n0=r.H('neck01');chin=r.Tl('jaw');o=np.array([0,chin[1]-.011,chin[2]+.028]);bk=np.array([0,chin[1]+.054,r.H('head')[2]+.083]);ax=np.cross(bk-o,[1,0,0]);ax=nrm(ax if ax[1]>0 else -ax);h=(P-o)@ax;ne=(K>=0)&(h<0)&(P[...,1]>n0[1]-.07);R[ne]=1
    rid=.5+.5*np.sin(h/.0095*2*np.pi);ey=(r.H('eye.L')+r.H('eye.R'))/2;hd=(K>=0)&(P[...,1]>chin[1]);so=np.array([0,ey[1]+.051,ey[2]+.055]);sx=nrm([0,1,.10]);d=np.abs((P-so)@sx);seam=np.clip((.0015-d)/.0005+.5,0,1)*hd
    a=a*(1-R[...,None])+rub*(1+.9*rid*ne)[...,None]*R[...,None];a=a*(1-seam[...,None])+rub*seam[...,None];return np.dstack([a,np.ones((N,N),np.float32)]).astype(np.float32)
def mark(N=128):
    y,x=np.mgrid[0:N,0:N];x=(x+.5)/N*2-1;y=(y+.5)/N*2-1;r=np.hypot(x,y);a=np.zeros((N,N,4),np.float32);k=(x*y>0);a[k]=[.05,.05,.05,1];a[~k]=[.10,.76,.94,1];a[r>.86]=[.05,.05,.05,1];a[...,3]=np.clip((.97-r)*N/2,0,1);return a
def tiles():
    """small pictures for the cabin: seat screen, magazines, safety card, signs"""
    from PIL import Image,ImageDraw,ImageFont
    f=lambda z,b=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),z);T={}
    im=Image.new('RGB',(320,200),'#0d2436');d=ImageDraw.Draw(im)
    d.polygon([(0,120),(40,96),(74,104),(96,80),(130,86),(150,60),(176,72),(190,110),(160,150),(110,170),(40,200),(0,200)],fill='#27543f');d.polygon([(240,40),(275,30),(320,52),(320,150),(280,140),(262,100)],fill='#2b5a43')
    for i in range(18):a=i/17;d.ellipse([60+a*200-2,130-90*np.sin(a*3.14)*.7-a*30-2,60+a*200+2,130-90*np.sin(a*3.14)*.7-a*30+2],fill='#e9f1f4' if a<.35 else '#7d94a3')
    d.polygon([(128,72),(150,64),(131,60),(126,50),(122,61),(112,66),(123,70),(124,80)],fill='#ffffff');d.rectangle([0,0,320,26],fill='#a51f3f');d.text((8,4),'SAKURA AIR',font=f(15),fill='#fff');d.text((214,6),'TYO  -  LAX',font=f(12),fill='#ffd9e2');d.rectangle([0,168,320,200],fill='#081824');d.text((8,174),'10 660 m    912 km/h    7 h 42',font=f(13,0),fill='#cfe0ea');T['ife']=im
    im=Image.new('RGB',(150,200),'#c93a50');d=ImageDraw.Draw(im);d.rectangle([0,60,150,200],fill='#e9c9b0');d.polygon([(0,200),(0,130),(50,84),(92,132),(120,108),(150,140),(150,200)],fill='#6d86a8');d.polygon([(38,95),(50,84),(62,98),(54,104),(46,100)],fill='#fff');d.text((8,8),'SAKURA',font=f(28),fill='#fff');d.text((10,40),'winter',font=f(13,0),fill='#fff');T['mag']=im
    im=Image.new('RGB',(150,200),'#f2f3f1');d=ImageDraw.Draw(im);d.rectangle([0,0,150,30],fill='#1f5fa8');d.text((8,6),'SAFETY 747',font=f(16),fill='#fff')
    for i in range(3):
        for j in range(2):
            x,y=10+j*68,40+i*52;d.rectangle([x,y,x+62,y+46],outline='#8a949b');d.ellipse([x+22,y+6,x+34,y+18],fill='#e0a35c');d.rectangle([x+18,y+19,x+38,y+36],fill=['#d23c3c','#2f7f4f','#e0b52c'][i]);d.line([x+38,y+22,x+52,y+(12 if j else 34)],fill='#e0a35c',width=4)
    T['card']=im
    im=Image.new('RGB',(160,64),'#0f7a3d');d=ImageDraw.Draw(im);d.text((16,8),'EXIT',font=f(40),fill='#f4fff6');T['exit']=im
    im=Image.new('RGB',(128,64),'#15191c');d=ImageDraw.Draw(im);d.ellipse([12,12,52,52],outline='#ff9d2e',width=4);d.line([18,46,46,18],fill='#ff9d2e',width=4);d.rectangle([20,30,44,35],fill='#ff9d2e');d.ellipse([84,10,98,24],fill='#ff9d2e');d.rectangle([80,26,102,50],fill='#ff9d2e');d.line([76,42,106,42],fill='#15191c',width=5);T['sign']=im
    return {k:np.dstack([np.asarray(v)[...,::-1].astype(np.float32)/255,np.ones((v.size[1],v.size[0]),np.float32)]) for k,v in T.items()}
def make():
    items=[];G={};lab={}
    for n in CL:
        im,gr,c=cloth_img(n);l,B=charts(c.F,c.FT,c.T);items.append(Item(n,im,B,.66));G[n]=gr;lab[n]=l;cv2.imwrite(ROOT+f'tx/n_{n}.png',(np.clip(im[...,:3],0,1)*255).astype(np.uint8))
    for n in SHOE:
        c=cloth('clothes/'+n);a=rd(c.dir+n+'_diffuse.png');a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);use=paintuv(512,c.F,c.FT,c.T);a=fill(a,use,8);l,B=charts(c.F,c.FT,c.T);items.append(Item(n,a,B,.36));lab[n]=l
    for n in HAIR:
        c=cloth('hair/'+n);a=rd(c.dir+n+'_diffuse.png');a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA);al=a[...,3:];pm=np.dstack([a[...,:3]*al,al]);k=pm.copy()
        for s in(3,9,27,81):
            b_=cv2.blur(pm,(s,s));q=k[...,3]<.02;k[q]=b_[q]
        col=k[...,:3]/np.maximum(k[...,3:],1e-3);g=lum(col);use=a[...,3]>.5;g=np.clip(g/max(1e-3,np.percentile(g[use],80))*.8,.02,1.6);g=np.clip(.55*g+.45*np.clip(g,0,1)**.5*.8,0,1);a=np.dstack([g,g,g,a[...,3]]);l,B=charts(c.F,c.FT,c.T);items.append(Item('h_'+n,a.astype(np.float32),B,.44));lab['h_'+n]=l
    for n,(p,bw) in SKINS.items():
        a=rd(ROOT+'as/skins/'+p+'.png');a=brows(a,bw,(.05,.04,.04) if n[-1]!='3' else (.5,.5,.52),.92);a[...,3]=1;items.append(Item('s_'+n,a,{0:np.array(HEADBOX)},.47));a2=a;items.append(Item('p_'+n,a2,{0:np.array(HANDBOX)},.34))
    a=dummyskin();items+=[Item('s_dum',a,{0:np.array(HEADBOX)},.62),Item('p_dum',a,{0:np.array(HANDBOX)},.62),Item('b_dum',a,{0:np.array(BODYBOX)},.24),Item('mark',mark(),{0:np.array([0,0,1.,1.])},.5)];cv2.imwrite(ROOT+'tx/dum.png',(np.clip(a[...,:3],0,1)*255).astype(np.uint8))
    items+=[Item('t_'+k,v,{0:np.array([0,0,1.,1.])},.6) for k,v in tiles().items()]
    e=rd(ROOT+'as/eyes/materials/brown_eye.png');items.append(Item('eye',cv2.resize(e,(256,256),interpolation=cv2.INTER_AREA),{0:np.array([0,0,1.,1.])},.36));items.append(Item('white',np.ones((16,16,4),np.float32),{0:np.array([0,0,1.,1.])},1.))
    for it in items:
        a=it.img
    s=1.0
    while True:
        for it in items:it.k0=getattr(it,'k0',it.k);it.k=it.k0*s if it.name!='white' else 1.
        o=pack(items)
        if o is not None:break
        s*=.97
    print('scale',s);cv2.imwrite(ROOT+'out/people.webp',(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]);cv2.imwrite(ROOT+'atlas_prev.png',cv2.resize((np.clip(o[...,:3]*(o[...,3:]*.8+.2),0,1)*255).astype(np.uint8),(2000,1000),interpolation=cv2.INTER_AREA));print(os.path.getsize(ROOT+'out/people.webp'))
    pickle.dump(dict(items={i.name:(i.boxes,i.pos) for i in items},grp=G,lab=lab),open(ROOT+'atlas.pkl','wb'))
if __name__=='__main__':make()
