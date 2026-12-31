/* Buildings that really break. Untouched parts are drawn as irregular blocks that fit together exactly; wherever something hits,
   those blocks open into the real thing: floor slabs, wall panels with windows, columns, partitions and a furnished office. */
const Bd = { L: [], busy: 0, fires: [] };
{
  const MAXP = G.level > 1 ? 56000 : G.level ? 15000 : 6000,
    LIM = G.level > 1 ? 440 : G.level ? 260 : 110,
    ACT0 = G.level > 1 ? 5600 : G.level ? 3400 : 1500,
    rn = () => Math.random() - 0.5,
    { VCOM, bfs } = City.shaders;
  const X = new Float32Array(MAXP * 3),
    V = new Float32Array(MAXP * 3),
    Q = new Float32Array(MAXP * 4),
    W = new Float32Array(MAXP * 3),
    H = new Float32Array(MAXP * 3),
    ST = new Uint8Array(MAXP),
    TY = new Uint8Array(MAXP),
    HR = new Uint8Array(MAXP),
    AGE = new Float32Array(MAXP),
    RT = new Float32Array(MAXP),
    OWN = new Array(MAXP).fill(null),
    MS = new Float32Array(MAXP),
    /* where the piece was at its last meet() check, and its AGE then:
       meet only runs every 2nd/3rd frame, so the segment that may have
       crossed a roof starts at the last check, not the last step.
       LCA -1 = none; AGE resets when a slot is reused or freed again,
       which makes a stale stamp read as AGE < LCA and get ignored. */
    LC = new Float32Array(MAXP * 3),
    LCA = new Float32Array(MAXP).fill(-1);
  Bd.X = X;
  Bd.V = V;
  Bd.ST = ST;
  Bd.H = H;
  /* ST: 0 free slot, 1 standing, 2 flying, 3 at rest, 4 riding on a falling block.
   TY: 0 whole cell, 1 broken lump, 2 floor slab, 3 roof slab, 4 wall panel, 5 column, 6 partition */
  const act = [];
  /* A landing can request more than one split before the next picture.
     Keep a FIFO of live slots: a slot is removed before it is recycled. */
  const crkNext = new Int32Array(MAXP),
    crkPrev = new Int32Array(MAXP),
    crkQueued = new Uint8Array(MAXP);
  let crkFirst = -1,
    crkLast = -1;
  const queueCrack = (n) => {
    if (crkQueued[n]) return;
    crkQueued[n] = 1;
    crkPrev[n] = crkLast;
    crkNext[n] = -1;
    if (crkLast >= 0) crkNext[crkLast] = n;
    else crkFirst = n;
    crkLast = n;
  };
  const unqueueCrack = (n) => {
    if (!crkQueued[n]) return;
    const a = crkPrev[n], b = crkNext[n];
    if (a >= 0) crkNext[a] = b;
    else crkFirst = b;
    if (b >= 0) crkPrev[b] = a;
    else crkLast = a;
    crkQueued[n] = 0;
  };
  /* which sixty-four pieces something was written about since the lists were last sent: 1 what they are (iA to iD), 2 where they are (iP, iQ), 4 when their windows went (iT).
     Whoever writes says so with Bd.mk[n >> 6] |= bit. Should somebody forget, a sixteenth of all is gone through in every picture as well (send) */
  const MK = (Bd.mk = new Uint8Array((MAXP >> 6) + 1).fill(7));
  let head = 0,
    used = 0,
    /* are there pieces of low houses, of blocks */
    low = 0,
    tall = 0;
  const FH = (st) =>
    st < 0.5 ? 2.9 : st < 1.5 ? 3 : st < 2.5 ? 3.7 : st < 3.5 ? 3.8 : st < 5.5 ? 4.1 : st < 6.5 ? 6 : 4;
  /* flat grids that cover the disaster area: height of the rubble, and which buildings stand where */
  const PC2 = 3.2,
    /* pile/heap cell index: multiply by 0.3125 (=5/16, exact) instead of
       dividing by 3.2 twice per Bd.pile call (once per flying piece per
       substep, four more in slope()). floor(t*0.3125+0.5) differs from
       floor(t/3.2+0.5) only within 4.6e-13 m of a cell boundary, and
       pile() and heap() share the new partition, so reads still land in
       the cell writes went to (test-bdstep-hoist.js). The mound shader
       still divides by 3.2; its cell edge can differ by that same
       sub-picometre band, invisible. */
    PC2I = 0.3125,
    SLP = -0.5 / 3.2 /* slope() factor, was divided out on every call */,
    PN = 800,
    PG = new Float32Array(PN * PN).fill(GY),
    HC = 24,
    IH = 1 / 24 /* listAt/enter cell index: multiply, not divide. Same
      partition both sides; floor(t*IH) differs from floor(t/HC) only
      within 4e-12 m below a boundary (one cell up), and monotonicity
      keeps enter() coverage exact (test-listat-reciprocal.js) */,
    HN = 2048 /* the whole map, in tiles of 32 x 32 squares that are made when something breaks there. Before 24.54 only ten kilometres to the east and south of the
      first broken house: further away, and more than 1.3 km to the west or north of it, a house that was hit became a shell nothing could touch */,
    HG = new Array(4096);
  let gx0 = 0,
    gz0 = 0,
    gOn = !1;
  const grid0 = (x, z) => {
    if (gOn) return;
    gOn = !0;
    gx0 = x - (PN * PC2) / 2;
    gz0 = z - (PN * PC2) / 2;
  };
  Bd.pile = (x, z) => {
    const i = Math.floor((x - gx0) * PC2I + 0.5),
      k = Math.floor((z - gz0) * PC2I + 0.5);
    const g = i < 0 || k < 0 || i >= PN || k >= PN ? GY : PG[k * PN + i];
    return Gd.on && g < GY + 0.02 ? GY - Gd.at(x, z) : g;
  };
  Sh.pile = Bd.pile;
  /* the window of 2560 m in which rubble is counted follows him, in whole tiles; what lies outside is kept and is there again when he comes back */
  const kept = new Map();
  let wx = 0,
    wz = 0;
  Bd.follow = (x, z) => {
    if (!gOn) return;
    const T = 32,
      M = PN / T,
      s = T * PC2,
      dx = Math.round((x - gx0) / s - M / 2),
      dz = Math.round((z - gz0) / s - M / 2);
    if (Math.max(Math.abs(dx), Math.abs(dz)) < 6) return;
    for (let b = 0; b < M; b++)
      for (let a = 0; a < M; a++) {
        const key = (wz + b) * 4096 + wx + a;
        let any = 0;
        for (let j = 0; j < T && !any; j++) for (let i = 0, o = (b * T + j) * PN + a * T; i < T; i++) if (PG[o + i] !== GY) { any = 1; break; }
        if (!any) { kept.delete(key); continue; }
        const d = kept.get(key) || new Float32Array(T * T);
        for (let j = 0; j < T; j++) d.set(PG.subarray((b * T + j) * PN + a * T, (b * T + j) * PN + a * T + T), j * T);
        kept.set(key, d);
      }
    wx += dx;
    wz += dz;
    gx0 += dx * s;
    gz0 += dz * s;
    PG.fill(GY);
    const on = [];
    for (let b = 0; b < M; b++)
      for (let a = 0; a < M; a++) {
        const d = kept.get((wz + b) * 4096 + wx + a);
        if (!d) continue;
        for (let j = 0; j < T; j++) PG.set(d.subarray(j * T, j * T + T), (b * T + j) * PN + a * T);
        on.push(b * M + a);
      }
    pd.x0 = pd.z0 = 1e9;
    pd.x1 = pd.z1 = -1;
    Md.moved(on);
  };
  /* the part of the heap that has grown since it was last drawn */
  const pd = { x0: 1e9, x1: -1, z0: 1e9, z1: -1 };
  const heap = (x, z, r, v, lim) => {
    const i = Math.floor((x - gx0) * PC2I + 0.5),
      k = Math.floor((z - gz0) * PC2I + 0.5);
    if (i < r || k < r || i >= PN - r || k >= PN - r) return;
    pd.x0 = Math.min(pd.x0, i - r);
    pd.x1 = Math.max(pd.x1, i + r);
    pd.z0 = Math.min(pd.z0, k - r);
    pd.z1 = Math.max(pd.z1, k + r);
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        const w = r > 1 ? 0.0733 * (1.15 - 0.18 * (Math.abs(a) + Math.abs(b))) : 1 / 9;
        if (w > 0) {
          const q = (k + b) * PN + i + a;
          PG[q] = Math.min(PG[q] + (w * v) / (PC2 * PC2), GY + lim);
        }
      }
  };
  /* ---------- drawing ---------- */
  const vs =
    VCOM +
    `
attribute vec4 iA,iB,iC,iD,iP,iQ;attribute float iT;flat varying float vTm;varying vec4 vL;varying vec2 vR;flat varying vec3 vS;flat varying float vF;varying vec3 vH;varying vec3 vB;flat varying vec3 vE;flat varying vec4 vJ;flat varying float vCut;flat varying float vTy;flat varying float vDs;
vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
#ifdef HOUSE
/* how high the roof stands over a point of the plan */
float rise(vec2 p){float q=iB.z*977.,r3=h1(vec2(q,3.)),r5=h1(vec2(q,5.));if(r3>=.74)return 0.;bool al=iA.z>=iA.w;float mn=min(iA.z,iA.w),mx=max(iA.z,iA.w),k=1.-abs(al?p.y/iA.w:p.x/iA.z)*2.;if(r5<.45)k=min(k,(.5-abs(al?p.x/iA.z:p.y/iA.w))*mx/mn*2.);return mn*(.2+.13*r5)*clamp(k,0.,1.);}
#endif
void main(){float c=cos(iB.y),s=sin(iB.y),ty=floor(iD.w+.001);vec3 z=iD.xyz,h0=iC.xyz+z*position,hj=h0;float sd=floor(iB.z*977.);bool slab=ty>1.5&&ty<3.5,wal=ty>3.5&&ty<4.5,thin=ty>4.5;bool fx=z.x<z.z;
 /* shared corners get the same offset, so neighbours fit until they are pulled apart */
 vec3 k=floor((slab?vec3(h0.x,7.,h0.z):wal?(fx?vec3(3.,h0.y,h0.z):vec3(h0.x,h0.y,3.)):h0)*8.+.5);vec3 r=vec3(h1(k.xy+k.z*7.3+sd),h1(k.yz+k.x*5.1+sd+9.),h1(k.zx+k.y*3.7+sd+21.))-.5;
 float ex=step(iA.z*.5-.02,abs(h0.x)),ez=step(iA.w*.5-.02,abs(h0.z)),ey=max(step(h0.y,.02),step(iB.x-.02,h0.y));
 if(ty<1.5){float q=ty<.5?.2:1.;hj+=r*vec3(z.x*.62*(1.-ex)*q,min(z.y,iC.w)*.5*(1.-ey)*(ty<.5?0.:1.),z.z*.62*(1.-ez)*q);}
 else if(slab)hj+=r*vec3(z.x*.6*(1.-ex),0.,z.z*.6*(1.-ez));
 else if(wal)hj+=r*(fx?vec3(0.,z.y*.34*(1.-ey),z.z*.5*(1.-ez)):vec3(z.x*.5*(1.-ex),z.y*.34*(1.-ey),0.));
#ifdef HOUSE
 bool rf=ty>2.5&&ty<3.5;/* the roof is a skin on rafters, not a block; the gable wall runs up under it */
 if(rf||h0.y>iB.x-.02||wal&&position.y>.5&&h0.y>iB.x-.26)hj.y+=rise(hj.xz)-(wal?.05:0.);
#endif
 /* once it is torn loose a slab is no card any more: every corner is broken off somewhere, one of them far in */
 if(ty>.5){float dz=smoothstep(.0002,.006,1.-abs(iQ.w));if(dz>0.){vec3 cs=step(.5,position);float ci=cs.x+cs.y*2.+cs.z*4.,q0=iC.x*3.1+iC.z*7.7+iC.y*1.3+ty;
  float pf=slab||ty<1.5?cs.x+cs.z*2.:fx?cs.y+cs.z*2.:cs.x+cs.y*2.;/* both faces of the slab share the break */
  vec2 e=vec2(h1(vec2(q0,pf+1.)),h1(vec2(q0+5.,pf+3.)));float bg=step(abs(pf-floor(h1(vec2(q0,9.))*4.)),.5);e=e*e*.42+bg*vec2(.18,.34)*e.yx*1.6;vec3 cc=iC.xyz+z*.5,w=slab||ty<1.5?vec3(e.x,0.,e.y):fx?vec3(0.,e.x,e.y):vec3(e.x,e.y,0.);hj=mix(hj,cc,w*dz);}}
 vec3 n=normal,ctr=iC.xyz+z*.5;
#ifdef HOUSE
 if(rf)ctr.y+=rise(ctr.xz);
#endif
 vec3 l=hj-ctr;vB=position;
 bool ext=n.x>.5?h0.x>iA.z*.5-.02:n.x<-.5?h0.x<-iA.z*.5+.02:n.z>.5?h0.z>iA.w*.5-.02:n.z<-.5?h0.z<-iA.w*.5+.02:n.y>.5?h0.y>iB.x-.02:false;if(ty>1.5&&ty<2.5||thin)ext=false;if(ty>2.5&&ty<3.5&&n.y<.5)ext=false;
 vTm=iT;vTy=ty;vDs=ty>.5?smoothstep(.0003,.004,1.-abs(iQ.w)):0.;vF=n.x>.5?2.:n.x<-.5?3.:n.z>.5?0.:n.z<-.5?1.:4.;
 /* 0 outside, 1 painted rooms, 2 inside of a wall panel, 3 raw edge, 4 floor, 5 ceiling, 6 plaster */
 vCut=ext?0.:ty<1.5?1.:slab?(n.y>.5?4.:n.y<-.5?5.:3.):wal?((fx?abs(n.x):abs(n.z))>.5?2.:3.):6.;
 if(wal){vF=fx?(iC.x+z.x*.5>0.?2.:3.):(iC.z+z.z*.5>0.?0.:1.);}
 vS=vec3(iB.z,iB.w,iB.y);vR=hj.xz;vH=hj;
 vL=(wal?fx:abs(n.x)>.5)?vec4(hj.z,hj.y,iA.w,iB.x):(wal||abs(n.z)>.5)?vec4(hj.x,hj.y,iA.z,iB.x):vec4(hj.xz,iA.zw);
#ifdef HOUSE
 if(n.y>.5&&(rf||ty<1.5)&&h0.y>iB.x-.02){vec2 m=ctr.xz,e=vec2(.35,0.);n=normalize(vec3(rise(m-e)-rise(m+e),.7,rise(m-e.yx)-rise(m+e.yx)));}
#endif
 vec3 wl=vec3(c*l.x-s*l.z,l.y,s*l.x+c*l.z),wn=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);vP=iP.xyz+rq(wl,iQ);vN=rq(wn,iQ);
 vec4 qi=vec4(-iQ.xyz,iQ.w);vec3 e=rq(uCam-iP.xyz,qi);vE=ctr+vec3(c*e.x+s*e.z,e.y,-s*e.x+c*e.z);vJ=vec4(iP.w,ty>.5&&ty<1.5?1.:0.,fract(iD.w+.001),iC.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);/* a loose slab right before the eye: he was thrown into a falling house and saw nothing but concrete */vec3 en=abs(vE-ctr)-z*.5;if(z.x<=0.||iP.y>seeY(iP.xz,6.,60.)||(1.-abs(iQ.w)>.0003&&length(max(en,0.))<2.2))gl_Position=vec4(2.,2.,2.,1.);}`;
  /* cut faces look into the rooms: slab edges with bars, plaster walls, furniture, ceiling lights */
  const PC = `
 soot=max(soot,vJ.z*smoothstep(.2,.75,fb(vP.xz*.35+vP.y*.3)+vJ.z*.35));
 vec3 bz=min(vB,1.-vB);
 if(vCut>2.5){ /* bare structure */
  if(dot(n,V)>0.)n=-n;ao=max(ao,.6);float n1=fb(vH.xz*1.3+vH.y*.7),n2=vn(vec2(vH.x+vH.z,vH.y)*5.);vec3 co=mix(vec3(.3,.29,.27),vec3(.47,.45,.42),n1)*(.8+.35*n2);float px=max(length(dpx)+length(dpy),1e-3);
  if(vCut<3.5){a=co;vec2 rb=vec2(fract((vH.x+vH.z)*3.3)-.5,fract(vH.y*6.6)-.5);a=mix(a,vec3(.2,.09,.045),smoothstep(.16,.1,length(rb))*smoothstep(.12,.03,px)*step(.35,n2)*.9);}
  else if(vCut<4.5){vec2 rc=floor((vH.xz+260.)/vec2(10.5));float rh=h1(rc+floor(vH.y/vJ.w)*3.1);a=rh<.4?vec3(.25,.275,.32):rh<.7?vec3(.4,.32,.24):vec3(.42,.42,.4);a*=.8+.4*vn(vH.xz*4.);vec2 g=abs(fract(vH.xz/.5)-.5);a*=1.-.22*smoothstep(.46,.49,max(g.x,g.y))*smoothstep(.08,.02,px);float e=min(min(vB.x,1.-vB.x),min(vB.z,1.-vB.z));a=mix(co,a,smoothstep(.0,.05,e-.05*n2));}
  else if(vCut<5.5){ /* underneath: ribbed steel deck with ducts and pipes, tiles only where they still hang */
   float rk=h1(floor((vH.xz+260.)/10.5)+floor(vH.y/vJ.w)*1.7),rb=fract(vH.x*3.4);a=rk<.55?vec3(.3,.315,.33)*(.55+.6*smoothstep(.1,.3,rb)*smoothstep(.9,.7,rb)):co*.8;a=mix(a,vec3(.24,.13,.08),smoothstep(.55,.75,n1)*.5);
   float pp=abs(fract(vH.z/2.7+.2)-.5)*2.7;a=mix(a,rk<.3?vec3(.45,.1,.06):rk<.7?vec3(.38,.4,.42):vec3(.12,.2,.3),smoothstep(.09,.05,pp));
   vec2 g=abs(fract(vH.xz/1.2)-.5);a=mix(a,vec3(.43,.42,.39)*(.75+.35*n2),step(mix(.35,.86,vDs),h1(floor(vH.xz/1.2)+floor(vH.y)))*smoothstep(.49,.47,max(g.x,g.y)));a*=.85;}

#ifdef HOUSE
  if(vCut<3.5){/* a broken edge: board, wool, plaster */a=mix(vec3(.4,.31,.21),vec3(.5,.47,.41),smoothstep(.25,.75,n1))*(.8+.28*n2);}
  else if(vCut<4.5){float hr=h1(floor((vH.xz+260.)/vec2(3.3))+floor(vH.y/2.9)*3.1);vec2 q=vH.xz;if(hr<.3){vec2 t=vec2(fract(q.x/.91)-.5,fract(q.y/1.82)-.5);a=vec3(.42,.43,.22)*(.85+.2*vn(q*vec2(160.,4.)))*(1.-.7*smoothstep(.44,.47,abs(t.x))*smoothstep(.06,.02,px));}else{float bd=floor(q.x/.11);a=mix(vec3(.36,.22,.12),vec3(.5,.34,.2),h1(vec2(bd,floor(q.y/1.2+h1(vec2(bd,4.))*3.))))*(.85+.25*vn(q*vec2(40.,3.)));a*=1.-.5*smoothstep(.45,.49,abs(fract(q.x/.11)-.5))*smoothstep(.05,.015,px);}}
  else if(vCut<5.5){a=vec3(.5,.36,.22)*(.8+.3*n2);a*=1.-.5*step(.36,abs(fract(vH.x/.455)-.5));}
  else if(vTy<5.5)a=vec3(.46,.32,.19)*(.8+.3*vn(vH.xy*vec2(30.,3.)));
  else a=mix(vec3(.62,.6,.54),vec3(.56,.58,.52),step(.5,h1(floor(vH.xz/3.3))))*(.88+.16*n1);
#else
  else{float pk=h1(floor((vH.xz+260.)/5.2)+floor(vH.y/vJ.w)*2.3+3.);a=pk<.3?vec3(.52,.5,.45):pk<.45?vec3(.4,.43,.44):pk<.58?vec3(.44,.37,.27):pk<.7?vec3(.29,.36,.33):pk<.8?vec3(.24,.3,.38):pk<.9?vec3(.36,.2,.14):vec3(.45,.45,.43);a*=.84+.22*n1;
   if(vDs>.01){ /* torn: board off the studs, block work, wool */float t=fb(vH.xy*.9+vH.z*1.3+pk*9.),al=vH.x+vH.z;vec3 un=pk<.5?mix(vec3(.13,.12,.11),vec3(.4,.42,.44),smoothstep(.36,.42,abs(fract(al/.6)-.5))):mix(vec3(.33,.32,.3),vec3(.2,.19,.18),max(step(.46,abs(fract(vH.y/.2)-.5)),step(.47,abs(fract(al/.4+floor(vH.y/.2)*.5)-.5))));if(pk>.2&&pk<.5)un=mix(un,vec3(.42,.32,.1),step(abs(fract(al/.6)-.5),.34)*.8);a=mix(a,un,smoothstep(.5,.56,t)*vDs);}if(vTy>5.5){float al=vH.x+vH.z,y=mod(vH.y,vJ.w);a=mix(a,vec3(.27,.19,.12),step(abs(fract(al/5.5)-.3),.085)*step(y,2.3));a=mix(a,vec3(.2),step(y,.12));}else a=mix(a,co,smoothstep(.5,.62,n2)*.7*vDs);a*=.94+.1*vn(vec2(vH.x+vH.z,vH.y)*vec2(9.,31.));}
#endif
  a*=1.-.3*vDs*smoothstep(.3,.7,fb(vH.xz*.6+vH.y*.5));
 }else if(vCut>.5&&vCut<1.5){
  n=normalize(cross(dpx,dpy));if(dot(n,V)>0.)n=-n;ao=mix(ao,1.,.3);
  float fh=vJ.w;vec3 S=vec3(5.2,fh,5.2),p=vH+vec3(260.,0.,260.),c=floor(p/S),q=p-c*S;vec3 d=normalize(vH-vE);
  float n1=fb(vH.xz*1.3+vH.y*.7),n2=vn(vec2(vH.x+vH.z,vH.y)*5.);vec3 co=mix(vec3(.3,.29,.27),vec3(.47,.45,.42),n1)*(.8+.35*n2);
  float px=max(length(dpx)+length(dpy),1e-3),wall=min(min(q.x,S.x-q.x),min(q.z,S.z-q.z));bool slab=q.y<.3||q.y>fh-.04;bool wl=wall<.09;
  if(vJ.y>.5||slab){a=co;/* reinforcing bars */vec2 rb=vec2(fract((vH.x+vH.z)*3.3)-.5,fract(vH.y*(slab?6.6:3.3))-.5);a=mix(a,vec3(.2,.09,.045),smoothstep(.16,.1,length(rb))*smoothstep(.12,.03,px)*step(.35,n2)*.9);a*=slab?1.:.85+.3*vn(vH.xz*3.+vH.y);}
  else if(wl)a=mix(vec3(.62,.6,.55),vec3(.5,.42,.36),step(.6,h1(c.xz+c.y)))*(.8+.3*n1);
  else{vec3 lo=vec3(.09,.3,.09),hi=vec3(S.x-.09,fh-.04,S.z-.09);vec3 t3=(mix(lo,hi,step(0.,d))-q)/(d+vec3(1e-5));float t=min(t3.x,min(t3.y,t3.z));vec3 hp=q+d*t;float rh=h1(c.xz+c.y*3.1),rk=h1(c.xz*1.7+c.y+5.);vec3 nl;
   if(t==t3.y){nl=vec3(0.,-sign(d.y),0.);if(d.y<0.){a=rh<.4?vec3(.2,.21,.24):rh<.7?vec3(.32,.25,.18):vec3(.38,.37,.34);a*=.8+.4*vn(hp.xz*4.);float ds=step(.45,h1(floor(hp.xz/1.3)+c.xz))*step(.12,fract(hp.x/1.3))*step(.12,fract(hp.z/1.3));a=mix(a,mix(vec3(.42,.33,.22),vec3(.16,.17,.19),rk),ds*.85);}else{a=vec3(.5,.5,.48);float lt=step(abs(fract(hp.x/2.6)-.5),.12)*step(abs(hp.z-S.z*.5),1.1);a=mix(a,vec3(.75),lt);em+=vec3(1.,.93,.8)*lt*uNt*.3*step(.45,rk)*(1.-vJ.z);}}
   else{nl=t==t3.x?vec3(-sign(d.x),0.,0.):vec3(0.,0.,-sign(d.z));float al=t==t3.x?hp.z:hp.x;a=mix(vec3(.56,.54,.5),mix(vec3(.45,.5,.52),vec3(.52,.43,.32),rk),step(.5,rh));float dr=step(abs(al-1.5),.48)*step(hp.y,2.4);a=mix(a,vec3(.24,.17,.11),dr*step(.4,rk));float sh=step(2.6,al)*step(al,4.6)*step(hp.y,2.)*step(.35,rh);float hb=h1(floor(vec2(al*13.,hp.y*3.)));vec3 bc=hb<.28?vec3(.27,.08,.06):hb<.48?vec3(.06,.1,.19):hb<.7?vec3(.4,.35,.26):hb<.85?vec3(.09,.16,.1):vec3(.05);bc*=step(.12,fract(hp.y*3.))*step(fract(hp.y*3.),.72+.26*h1(floor(vec2(al*13.,hp.y*3.))+5.));a=mix(a,bc+vec3(.05,.035,.02),sh);}
   float cs=cos(vS.z),sn=sin(vS.z);aom=(.16+.84*exp(-t*.42));sv*=smoothstep(3.2,.2,t);a*=.6+.4*exp(-t*.2);nl=vec3(cs*nl.x-sn*nl.z,nl.y,sn*nl.x+cs*nl.z);n=normalize(mix(n,nl,.55));}
  a*=1.05;
 }else{
  if(vJ.y>.5||vJ.x>.3&&vJ.x<1.5){float e=min(vF>3.5?min(bz.x,bz.z):vF>1.5?min(bz.y,bz.z):min(bz.x,bz.y),.5),j=fb(vH.xy*1.9+vH.z*1.7);if(e<.055*j*2.){n=normalize(mix(n,normalize(vec3(vn(vP.xz*4.),vn(vP.xy*4.),vn(vP.zy*4.))-.5),.35));}}
`;
  /* wall panels: shattered panes are real openings, and the inside shows plaster and daylight */
  const INW = `
#ifdef PIECE
  if(vTy>3.5&&vTy<4.5){if(vJ.x>1.5){float w2=st>3.5&&st<5.5?step(abs(fract(q.x)-.5),.47)*step(abs(fract(q.y)-.52),.41)*inb:w;if(w2>.5)discard;}else if(w>.5&&pg.x>.5)discard;
   if(vCut>1.5&&vCut<2.5){a=mix(vec3(.4,.39,.36),vec3(.27,.2,.12),smoothstep(.45,.6,fb(vec2(u*.7,v*.7)+sd))*.7)*(.8+.3*fb(vec2(u,v)*3.));aom=.6;em*=0.;gc=mix(skyL(normalize(vec3(V.x,abs(V.y)+.05,V.z)))*.7,vec3(.04),.25);}}
#endif
`;
  Bd.init = () => {
    let fs = bfs
      .replace('#include_piece', PC)
      .replace(
        'varying vec3 vH;varying vec3 vQ;flat varying vec4 vJ;flat varying float vCut;',
        'varying vec3 vH;varying vec3 vB;flat varying vec3 vE;flat varying vec4 vJ;flat varying float vCut;flat varying float vTy;flat varying float vDs;flat varying float vTm;',
      )
      .replace('  /* neon districts */', INW + '  /* neon districts */')
      .replace('sv,max(dot(R,uSun),0.));gc*=1.-soot;}', 'sv,max(dot(R,uSun),0.));gc*=1.-soot;}\n' + INW);
    const b = new THREE.BoxGeometry(1, 1, 1),
      p = b.attributes.position;
    for (let i = 0; i < p.array.length; i++) p.array[i] += 0.5;
    Bd.at = {};
    for (const k of ['iA', 'iB', 'iC', 'iD', 'iP', 'iQ'])
      Bd.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    Bd.tm = new THREE.InstancedBufferAttribute(new Float32Array(MAXP).fill(-1e4), 1).setUsage(THREE.DynamicDrawUsage);
    const mk = (house) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', b.attributes.position);
      g.setAttribute('normal', b.attributes.normal);
      g.setIndex(b.index);
      for (const k in Bd.at) g.setAttribute(k, Bd.at[k]);
      g.setAttribute('iT', Bd.tm);
      g.instanceCount = 0;
      const m = new THREE.Mesh(
        g,
        G.mat(vs.replace('if(z.x<=0.||', house ? 'if(z.x<=0.||iB.w>.5||' : 'if(z.x<=0.||iB.w<.5||'), fs, {
          d: { PIECE: 1, ...(house ? { HOUSE: 1 } : G.level ? { TRACE: G.level > 1 ? 12 : 8 } : {}) },
          u: { uNeon: City.NEONu },
        }),
      );
      m.frustumCulled = !1;
      G.scene.add(m);
      return m;
    };
    Bd.m = [mk(!1), mk(!0)];
    /* what is still standing goes back into the height map, so shadows and reflections follow */
    const n = 4096;
    Bd.hA = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    Bd.hB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    Bd.hY = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    const src = City.hScene.children.find((o) => o.geometry.attributes?.aK),
      hg = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'normal', 'aK']) hg.setAttribute(k, src.geometry.attributes[k]);
    hg.setIndex(src.geometry.index);
    hg.setAttribute('iA', Bd.hA);
    hg.setAttribute('iB', Bd.hB);
    hg.setAttribute('iY', Bd.hY);
    hg.instanceCount = 0;
    const hm = new THREE.Mesh(hg, src.material);
    hm.frustumCulled = !1;
    City.hScene.add(hm);
    Bd.hg = hg;
  };
  /* ---------- slots ---------- */
  const put = (k, i, a, b, c, d) => {
    const A = Bd.at[k].array,
      o = i * 4;
    A[o] = a;
    A[o + 1] = b;
    A[o + 2] = c;
    A[o + 3] = d;
    MK[i >> 6] |= 3;
  };
  /* its windows give now */
  const crack = (n, t = G.t) => {
    Bd.tm.array[n] = t;
    MK[n >> 6] |= 4;
    Bd.tF = 1;
  };
  const FR = new Int32Array(MAXP),
    RQ = new Int32Array(MAXP * 4);
  let fn = 0,
    ra = 0,
    rb2 = 0;
  const refill = () => {
    fn = 0;
    for (let i = MAXP - 1; i >= 0; i--) FR[fn++] = i;
    ra = rb2 = 0;
  };
  refill();
  const slot = () => {
    while (fn > 0) {
      const i = FR[--fn];
      if (ST[i] === 0) return i;
    }
    while (ra !== rb2) {
      const i = RQ[ra];
      ra = (ra + 1) % RQ.length;
      if (ST[i] === 3 && !crkQueued[i]) return i;
    }
    /* how often there was no room for another piece: only counted, for the tests */
    Bd.nr = (Bd.nr || 0) + 1;
    return -1;
  };
  const roomLeft = () => MAXP * 0.86 - Bd.busy - Bd.stand;
  Bd.stand = 0;
  /* a box given in the building's own metres: corner u,y,v and size; q/ctr place it when it is already moving */
  /* the same roof as in the shader */
  const fr1 = (x) => x - Math.floor(x),
    h1j = (x, y) => {
      let a = fr1(x * 0.1031),
        b = fr1(y * 0.1031),
        c = a;
      const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
      a += d;
      b += d;
      c += d;
      return fr1((a + b) * c);
    };
  const rise = (B, u, v) => {
    if (B.rh === undefined) {
      const q = B.sd * 977,
        r5 = h1j(q, 5);
      B.rh = h1j(q, 3) < 0.74 ? Math.min(B.w, B.d) * (0.2 + 0.13 * r5) : 0;
      B.hip = r5 < 0.45;
    }
    if (!B.rh) return 0;
    const al = B.w >= B.d;
    let k = 1 - Math.abs(al ? v / B.d : u / B.w) * 2;
    if (B.hip)
      k = Math.min(k, ((0.5 - Math.abs(al ? u / B.w : v / B.d)) * Math.max(B.w, B.d) * 2) / Math.min(B.w, B.d));
    return B.rh * clamp(k, 0, 1);
  };
  const piece = (B, ty, u, y, v, su, sy, sv, rho, st, c) => {
    const cu = u + su / 2,
      cv = v + sv / 2,
      x = B.x + B.c * cu - B.s * cv,
      z = B.z + B.s * cu + B.c * cv,
      yy = B.y0 + y + sy / 2 + (ty === 3 && B.hou ? rise(B, cu, cv) : 0);
    /* a piece born at a non-finite place can never be simulated or drawn,
       and lab checks count it forever: refuse it before it takes a slot.
       Finite inputs take exactly the old path with exactly the old values. */
    if (!isFinite(x + yy + z)) return -1;
    const n = slot();
    if (n < 0) return -1;
    used = Math.max(used, n + 1);
    MK[n >> 6] = 7;
    if (B.st < 0.5) low = 1;
    else tall = 1;
    const T = Bd.at,
      a = T.iA.array,
      b = T.iB.array,
      f = T.iC.array,
      g = T.iD.array,
      h = T.iP.array,
      e = T.iQ.array,
      q = n * 4;
    a[q] = B.x;
    a[q + 1] = B.z;
    a[q + 2] = B.w;
    a[q + 3] = B.d;
    b[q] = B.h;
    b[q + 1] = B.a;
    b[q + 2] = B.sd;
    b[q + 3] = B.st;
    f[q] = u;
    f[q + 1] = y;
    f[q + 2] = v;
    f[q + 3] = B.fh;
    g[q] = su;
    g[q + 1] = sy;
    g[q + 2] = sv;
    g[q + 3] = ty + 0.001 + Math.min(0.9, B.burn * 0.5);
    const o = n * 3;
    h[q] = x;
    h[q + 1] = yy;
    h[q + 2] = z;
    h[q + 3] = ty === 0 ? 0 : B.brk;
    crack(n);
    e[q] = e[q + 1] = e[q + 2] = 0;
    e[q + 3] = 1;
    X[o] = x;
    X[o + 1] = yy;
    X[o + 2] = z;
    H[o] = su / 2;
    H[o + 1] = sy / 2;
    H[o + 2] = sv / 2;
    Q[n * 4] = Q[n * 4 + 1] = Q[n * 4 + 2] = 0;
    Q[n * 4 + 3] = 1;
    V[o] = V[o + 1] = V[o + 2] = W[o] = W[o + 1] = W[o + 2] = 0;
    ST[n] = st;
    TY[n] = ty;
    AGE[n] = RT[n] = HR[n] = 0;
    /* a new piece knows nothing of the one that had this place before (found by Astra: it could be taken for one that had just come through a roof) */
    LCA[n] = -1;
    MS[n] = su * sy * sv * rho;
    OWN[n] = [B, c];
    if (st === 1) Bd.stand++;
    Bd.fresh = 1;
    return n;
  };
  const kill = (n) => {
    unqueueCrack(n);
    if (ST[n] === 1) Bd.stand--;
    if (ST[n] !== 0 && fn < MAXP) FR[fn++] = n;
    ST[n] = 0;
    Bd.at.iD.array[n * 4] = 0;
    MK[n >> 6] |= 1;
    Bd.fresh = 1;
  };
  Bd.hid = [];
  Bd.lmp = [];
  /* the lamps sorted by place, so that a falling house asks a handful of them and not all of the city */
  let LG = null;
  const lampsBy = (B, P) => {
    if (!LG || LG.P !== P) {
      LG = { P, m: new Map() };
      for (let i = 60; i < P.length; i += 3) {
        if (P[i + 1] < GY + 9 && P[i + 1] > -9000) continue;
        const k = Math.floor(P[i] / 160) * 8192 + Math.floor(P[i + 2] / 160),
          l = LG.m.get(k);
        l ? l.push(i) : LG.m.set(k, [i]);
      }
    }
    LO.length = 0;
    const a = Math.floor(B.x / 160),
      b = Math.floor(B.z / 160);
    for (let x = -1; x < 2; x++)
      for (let z = -1; z < 2; z++) {
        const l = LG.m.get((a + x) * 8192 + b + z);
        if (l) for (const i of l) LO.push(i);
      }
    return LO;
  };
  const LO = [];
  Bd.lamps = (B) => {
    const P = Pl.lpos;
    if (!P) return;
    let q = 0;
    for (const i of lampsBy(B, P)) {
      if (P[i + 1] < 60) continue;
      const dx = P[i] - B.x,
        dz = P[i + 2] - B.z;
      if (Math.abs(dx) > 60 || Math.abs(dz) > 60 || Math.abs(P[i + 1] - B.y0 - B.h) > 6) continue;
      if (Math.abs(B.c * dx + B.s * dz) < B.w / 2 + 1 && Math.abs(-B.s * dx + B.c * dz) < B.d / 2 + 1) {
        Bd.lmp.push(i, P[i + 1]);
        P[i + 1] = -9999;
        q = 1;
      }
    }
    if (q) Pl.points.geometry.attributes.position.needsUpdate = !0;
  };
  /* everything above y in this house loses its power: no red lamp stays behind in the air */
  Bd.dark = (B, y) => {
    const P = Pl.lpos;
    if (!P) return;
    let q = 0;
    for (const i of lampsBy(B, P)) {
      if (P[i + 1] < y - 1 || P[i + 1] < GY + 9) continue;
      const dx = P[i] - B.x,
        dz = P[i + 2] - B.z;
      if (Math.abs(dx) > 70 || Math.abs(dz) > 70) continue;
      if (Math.abs(B.c * dx + B.s * dz) < B.w / 2 + 2.5 && Math.abs(-B.s * dx + B.c * dz) < B.d / 2 + 2.5) {
        Bd.lmp.push(i, P[i + 1]);
        P[i + 1] = -9999;
        q = 1;
      }
    }
    if (q) Pl.points.geometry.attributes.position.needsUpdate = !0;
  };
  const hide = (r, k) => {
    Rf.drop(r, k, Bd.hp);
    Bd.hid.push([r, k, r.A[k * 4 + 2], r.A[k * 4 + 3]]);
    r.A[k * 4 + 2] = 0;
    r.A[k * 4 + 3] = 0;
    City.mark(r, k);
  };
  /* ---------- taking a building over ---------- */
  /* how much of the underside of an upper part has something below it */
  const sv0 = { u: 0, v: 0 };
  const supN = (T) => {
    let k = 0,
      a = 0,
      b = 0;
    for (let c = 0; c < T.nx * T.nz; c++) {
      mid(T, c, t0);
      const y = T.y0 - 1.3;
      if (Bd.where(t0.x, y, t0.z) || City.hit(t0.x, y, t0.z)) {
        k++;
        a += ((c % T.nx) + 0.5) / T.nx - 0.5;
        b += (((c / T.nx) | 0) + 0.5) / T.nz - 0.5;
      }
    }
    sv0.u = k ? a / k : 0;
    sv0.v = k ? b / k : 0;
    return k;
  };
  Bd.smash = (b, at, grp) => {
    if (at) Bd.hp = at; /* b: a hit from City.near: [x,z,w,d,top,ang,y0,set,index] */
    const r = b[7],
      k = b[8];
    if (!r || r === City.px) return null;
    const o = k * 4,
      y0 = r.Y[k];
    if (r.A[o + 2] < 0.1) return r.bd?.get(k) || null;
    const B = {
      r,
      k,
      x: r.A[o],
      z: r.A[o + 1],
      w: r.A[o + 2],
      d: r.A[o + 3],
      h: r.B[o],
      a: r.B[o + 1],
      sd: r.B[o + 2],
      st: r.B[o + 3],
      y0,
      c: Math.cos(r.B[o + 1]),
      s: Math.sin(r.B[o + 1]),
      rr: Math.hypot(r.A[o + 2], r.A[o + 3]) / 2 + 1e-4,
      falls: [],
      chk: 0,
      burn: 0,
      brk: 0.25,
      el: new Map(),
      /* every name it will ever carry, from birth and in the same order. Names that came later, each time in another order, gave 130 broken houses 68
         different layouts in memory: the browser then looks every name up instead of knowing where it is, and throws away its fast code for a
         function each time a new layout turns up, in the middle of the crash */
      sy: undefined, F: undefined, ln: undefined, on: undefined, s0: undefined, wt: undefined, wr: undefined, wl: undefined, hitV: undefined,
      fell: undefined, hs: undefined, fp: undefined, nosup: undefined, rs: undefined, rh: undefined, hj: undefined, hjT: undefined, hip: undefined,
    };
    /* how this one takes it: 0 goes over, 1 comes straight down, 2 tough, 3 holds on for a while */ {
      const T0 = grp?.[0],
        q = Math.random();
      B.tp = T0 ? T0.tp : Bd.ftp !== undefined ? Bd.ftp : q < 0.4 ? 0 : q < 0.68 ? 1 : q < 0.82 ? 2 : 3;
    }
    if (B.st > 7.5 && B.st < 8.5 && y0 < GY + 0.6) return null;
    const fh = (B.fh = B.st < 6.5 ? FH(B.st) : B.h),
      hou = (B.hou = B.st < 0.5),
      cs = hou ? 3.2 : B.st > 5.5 ? 7 : clamp(Math.sqrt(B.w * B.d) / 6.5, 4.6, 7.5);
    let nx = Math.max(2, Math.round(B.w / cs)),
      nz = Math.max(2, Math.round(B.d / cs));
    if (hou) {
      if (B.w >= B.d) nz = Math.max(2, nz & ~1);
      else nx = Math.max(2, nx & ~1);
    }
    if (B.st > 6.5) {
      nx = Math.min(nx, 3);
      nz = B.st > 8.5 ? 1 : Math.min(nz, 3);
    }
    const nf = Math.max(1, Math.round(B.h / fh)),
      hy = (at?.y ?? y0) - y0,
      ys = [0],
      cap =
        nx * nz * nf > (Bd.fine ? 5200 : 1400)
          ? 4
          : nx * nz * nf > (Bd.fine ? 2600 : 600)
            ? 2
            : grp?.length > 8
              ? nf < 4
                ? nf
                : 2
              : 1;
    let f = 0;
    while (f < nf) {
      const s =
        Math.abs(f * fh - hy) < fh * 3 || (nf < 6 && !(grp?.length > 8 && Math.abs(B.h / 2 - hy) > 26)) ? 1 : cap;
      f = Math.min(nf, f + s);
      ys.push(f === nf ? B.h : f * fh);
    }
    const ny = ys.length - 1;
    B.nx = nx;
    B.ny = ny;
    B.nz = nz;
    B.ys = ys;
    B.nf = nf;
    B.cs = new Uint8Array(nx * ny * nz);
    B.id = new Int32Array(nx * ny * nz).fill(-1);
    B.left = 0;
    B.grp = grp || [];
    B.grp.push(B);
    hide(r, k);
    const su = B.w / nx,
      sv = B.d / nz;
    B.su = su;
    B.sv = sv;
    const rb = Math.hypot(B.w, B.d) / 2 + 0.1,
      ov = B.grp.filter((T) => T !== B && T.y0 < y0 + B.h && T.y0 + T.h > y0 && Math.hypot(T.x - B.x, T.z - B.z) < rb + Math.hypot(T.w, T.d) / 2);
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          const c = (j * nz + l) * nx + i;
          if (ov.length) {
            mid(B, c, t0);
            let q = 0;
            for (const T of ov) {
              const dx = t0.x - T.x,
                dz = t0.z - T.z;
              if (
                t0.y > T.y0 &&
                t0.y < T.y0 + T.h &&
                Math.abs(T.c * dx + T.s * dz) < T.w / 2 - 0.6 &&
                Math.abs(-T.s * dx + T.c * dz) < T.d / 2 - 0.6
              ) {
                q = 1;
                break;
              }
            }
            if (q) continue;
          }
          const n = piece(
            B,
            0,
            -B.w / 2 + i * su,
            ys[j],
            -B.d / 2 + l * sv,
            su,
            ys[j + 1] - ys[j],
            sv,
            hou ? 60 : 95,
            1,
            c,
          );
          if (n < 0) continue;
          B.id[c] = n;
          B.cs[c] = 1;
          B.left++;
        }
    B.n0 = B.left;
    Bd.L.push(B);
    (r.bd ??= new Map()).set(k, B);
    enter(B);
    if (B.h + y0 > 80) Bd.lamps(B);
    City.forget(B.x, B.z, Math.hypot(B.w, B.d) / 2 + 20);
    /* everything that belongs to the same tower comes along: upper tiers, wings, plant rooms, signs */
    const R = Math.hypot(B.w, B.d) / 2,
      R5 = R + 50;
    for (const g of near9(B.x, B.z, R5))
      for (let q = 0, A = g.A, n = g.n; q < n; q++) {
        const p = q * 4,
          dx = A[p] - B.x;
        if (dx > R5 || dx < -R5) continue;
        const dz = A[p + 1] - B.z;
        if (dz > R5 || dz < -R5) continue;
        let w = A[p + 2],
          d = A[p + 3],
          T0;
        if (w < 0.1) {
          const T = (T0 = g.bd?.get(q));
          if (!T || T === B || T.on) continue;
          w = T.w;
          d = T.d;
        }
        const u = Math.abs(B.c * dx + B.s * dz),
          v = Math.abs(-B.s * dx + B.c * dz),
          kin = Math.abs(g.B[p + 2] - B.sd) < 1e-6,
          m9 = kin ? Math.max(w, d) / 2 - 1 : 0,
          up = g.Y[q] > GY + 1 && u < B.w / 2 + 1 + m9 && v < B.d / 2 + 1 + m9 && Math.abs(g.Y[q] - (y0 + B.h)) < 1.6,
          same =
            g.Y[q] < GY + 1 &&
            B.y0 < GY + 1 &&
            (Math.abs(g.B[p + 2] - B.sd) < 1e-5 || (u < B.w * 0.3 && v < B.d * 0.3)) &&
            u < B.w / 2 + Math.max(w, d) * 0.72 &&
            v < B.d / 2 + Math.max(w, d) * 0.72 &&
            !hou;
        if (!up && !same) continue;
        const T = T0 || Bd.smash([0, 0, 0, 0, 0, 0, 0, g, q], at, B.grp);
        if (T && up && !T.on) {
          T.on = B;
          T.s0 = supN(T);
        }
      }
    Bd.dirty = 1;
    return B;
  };
  /* the ground a block of buildings covers: they never move */
  const span = (g) => {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (let q = 0; q < g.n; q++) {
      const x = g.A[q * 4],
        z = g.A[q * 4 + 1];
      if (x < a) a = x;
      if (x > b) b = x;
      if (z < c) c = z;
      if (z > d) d = z;
    }
    return [a, b, c, d];
  };
  const near9 = (x, z, r) => {
    const a = Math.floor((x - HX) / 1024),
      b = Math.floor((z - HX) / 1024),
      o = [];
    for (let q = -1; q < 2; q++)
      for (let p = -1; p < 2; p++) {
        const g = City.grid[(b + q) * (HS / 1024) + a + p];
        if (g && a + p >= 0 && a + p < HS / 1024)
          for (const e of g) {
            const s = (e.sp ??= span(e));
            if (x + r >= s[0] && x - r <= s[1] && z + r >= s[2] && z - r <= s[3]) o.push(e);
          }
      }
    return o;
  };
  /* A house he has left far behind no longer needs its rooms. One hardly scratched is whole again, of a ruin the rubble and the pieces on the ground stay.
     So there is always room for the next one: before 24.54 nothing broke any more after LIM houses */
  const far = [];
  Bd.past = 0;
  const calm = (B) => !B.chk && !(B.F && (B.F.up || B.F.fly || B.F.tp?.L.some((s) => !s.g.sl || s.g.L.some((t) => !B.grp.includes(t.F.B))))) && B.falls.every((f) => f.done);
  const leave = (g) => {
    let a = 0,
      l = 0;
    for (const B of g) (a += B.n0), (l += B.left);
    const whole = l > a * 0.9;
    for (const B of g) {
      const n = B.cs.length;
      if (!whole) Bd.past += B.w * B.d * B.h * (1 - B.left / Math.max(1, B.n0));
      for (let c = 0; c < n; c++) {
        const s = B.cs[c];
        if (!s) continue;
        if (B.id[c] >= 0 && ST[B.id[c]] === 1) kill(B.id[c]);
        const E = B.el.get(c);
        if (E) {
          for (const n of E.e) if (ST[n] === 1) kill(n);
          for (const d of E.men || []) Du.toss(d, 0, 0, 0);
          for (let q = 0; q < E.it.length; q += 2)
            if (E.it[q + 1].own === B && E.it[q + 1].z0 === 3) {
              E.it[q + 1].s = 0;
              Sh.k[E.it[q]].d = !0;
            }
        }
      }
      B.el.clear();
      B.cs.fill(0);
      B.id.fill(-1);
      B.left = 0;
      B.on = undefined;
      enter(B, 1);
      Bd.wk.delete(B);
      Fw.drop(B);
      const i = Bd.L.indexOf(B);
      if (i >= 0) {
        Bd.L[i] = Bd.L[Bd.L.length - 1];
        Bd.L.pop();
      }
      if (whole) {
        const { r, k } = B,
          h = Bd.hid.findIndex((e) => e[0] === r && e[1] === k);
        if (h >= 0) {
          r.A[k * 4 + 2] = Bd.hid[h][2];
          r.A[k * 4 + 3] = Bd.hid[h][3];
          Bd.hid.splice(h, 1);
          r.bd?.delete(k);
          City.mark(r, k);
          City.forget(B.x, B.z, Math.hypot(B.w, B.d) / 2 + 20);
        }
      }
      far.push(B);
    }
    Bd.dirty = 1;
  };
  const thin = () => {
    const n = Bd.L.length,
      c = G.cam.position,
      tight = n > LIM * 0.8 || roomLeft() < 6000,
      R = tight ? 450 : n > LIM * 0.5 ? 900 : 1700;
    let best = null,
      bd = R;
    /* a part of them in every picture is enough */
    for (let q = 0, m = Math.min(n, 90); q < m; q++) {
      const B = Bd.L[(Bd.tq = ((Bd.tq || 0) + 1) % n)],
        d = Math.hypot(B.x - c.x, B.z - c.z);
      if (d > bd && B.grp.every(calm)) (bd = d), (best = B.grp);
      /* nothing is left of it: it need not even be far away */
      else if (tight && !best && !B.left && d > 60 && B.grp.every((T) => !T.left && calm(T))) best = B.grp;
    }
    if (best) leave([...best]);
  };
  const layer = (B, y) => {
    const ys = B.ys;
    if (y < 0 || y >= B.h) return -1;
    let a = 0,
      b = B.ny;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      ys[m] <= y ? (a = m) : (b = m);
    }
    return a;
  };
  const at = (B, x, y, z) => {
    if (y < B.y0 || y >= B.y0 + B.h) return -1;
    const dx = x - B.x,
      dz = z - B.z;
    if (dx > B.rr || dx < -B.rr || dz > B.rr || dz < -B.rr) return -1;
    const u = B.c * dx + B.s * dz,
      v = -B.s * dx + B.c * dz;
    if (Math.abs(u) >= B.w / 2 || Math.abs(v) >= B.d / 2) return -1;
    const j = layer(B, y - B.y0);
    return j < 0
      ? -1
      : (j * B.nz + Math.min(B.nz - 1, ((v / B.d + 0.5) * B.nz) | 0)) * B.nx +
          Math.min(B.nx - 1, ((u / B.w + 0.5) * B.nx) | 0);
  };
  const hc = { B: null, c: -1 };
  const listAt = (x, z) => {
    const a = Math.floor((x - HX) * IH),
      b = Math.floor((z - HX) * IH);
    if (a < 0 || b < 0 || a >= HN || b >= HN) return undefined;
    const t = HG[((b >> 5) << 6) | (a >> 5)];
    return t && t[((b & 31) << 5) | (a & 31)];
  };
  const enter = (B, out) => {
    grid0(B.x, B.z);
    const r = Math.hypot(B.w, B.d) / 2 + 1,
      a0 = Math.floor((B.x - r - HX) * IH),
      a1 = Math.floor((B.x + r - HX) * IH),
      b0 = Math.floor((B.z - r - HX) * IH),
      b1 = Math.floor((B.z + r - HX) * IH);
    for (let a = a0; a <= a1; a++)
      for (let b = b0; b <= b1; b++) {
        if (a < 0 || b < 0 || a >= HN || b >= HN) continue;
        const t = (HG[((b >> 5) << 6) | (a >> 5)] ??= new Array(1024)),
          k = ((b & 31) << 5) | (a & 31);
        if (out) {
          const L = t[k],
            i = L ? L.indexOf(B) : -1;
          if (i >= 0) L.splice(i, 1);
        } else (t[k] ??= []).push(B);
      }
  };
  Bd.where = (x, y, z) => {
    const l = listAt(x, z);
    if (l)
      for (const B of l) {
        if (!B.left) continue;
        /* same rejects at() opens with, inlined so far/above/below
           candidates in the cell skip the call; order and the first
           hit are unchanged (sorting by distance would change which
           overlapping building wins, so it is not done) */
        if (y < B.y0 || y >= B.y0 + B.h) continue;
        const dx = x - B.x,
          dz = z - B.z;
        if (dx > B.rr || dx < -B.rr || dz > B.rr || dz < -B.rr) continue;
        const c = at(B, x, y, z);
        if (c >= 0 && B.cs[c] && !B.F?.mv[c]) {
          hc.B = B;
          hc.c = c;
          return hc;
        }
      }
    return null;
  };
  Bd.cell = (x, y, z) => {
    const w = Bd.where(x, y, z);
    return w && w.B.cs[w.c] === 1 ? w.B.id[w.c] : -1;
  };
  Bd.top = (x, z) => {
    let h = 0;
    const l = listAt(x, z);
    if (l)
      for (const B of l) {
        if (!B.left) continue;
        const dx = x - B.x,
          dz = z - B.z;
        if (dx > B.rr || dx < -B.rr || dz > B.rr || dz < -B.rr) continue;
        const u = B.c * dx + B.s * dz,
          v = -B.s * dx + B.c * dz;
        if (Math.abs(u) >= B.w / 2 || Math.abs(v) >= B.d / 2) continue;
        const i = Math.min(B.nx - 1, ((u / B.w + 0.5) * B.nx) | 0),
          l = Math.min(B.nz - 1, ((v / B.d + 0.5) * B.nz) | 0);
        for (let j = B.ny - 1; j >= 0; j--)
          if (B.cs[(j * B.nz + l) * B.nx + i] && !B.F?.mv[(j * B.nz + l) * B.nx + i]) {
            h = Math.max(h, B.y0 + B.ys[j + 1]);
            break;
          }
      }
    return h;
  };
  /* height of one structure under a point, or the nearest column of it */
  Bd.top0 = (B, x, z) => {
    if (!B.left) return 0;
    const dx = x - B.x,
      dz = z - B.z,
      i = clamp((((B.c * dx + B.s * dz) / B.w + 0.5) * B.nx) | 0, 0, B.nx - 1),
      l = clamp((((-B.s * dx + B.c * dz) / B.d + 0.5) * B.nz) | 0, 0, B.nz - 1);
    let h = 0;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const p = i + a,
          q = l + b;
        if (p < 0 || q < 0 || p >= B.nx || q >= B.nz) continue;
        for (let j = B.ny - 1; j >= 0; j--)
          if (B.cs[(j * B.nz + q) * B.nx + p] && B.cs[(j * B.nz + q) * B.nx + p] !== 3) {
            h = Math.max(h, B.y0 + B.ys[j + 1]);
            break;
          }
      }
    return h;
  };
  /* ---------- a cell opens into its parts ---------- */
  const fine = (B) => !B.hou || (roomLeft() > 1200 && Bd.near(B.x, B.y0, B.z) < 460);
  const parts = (B, c, lite, fn) => {
    if (B.hou) return hparts(B, c, lite, fn);
    const N = B.nx * B.nz,
      j = (c / N) | 0,
      l = ((c % N) / B.nx) | 0,
      i = c % B.nx,
      { su, sv, fh } = B,
      u0 = -B.w / 2 + i * su,
      v0 = -B.d / 2 + l * sv,
      y0 = B.ys[j],
      y1 = B.ys[j + 1],
      k = Math.max(1, Math.round((y1 - y0) / fh)),
      off = B.st < 5.5,
      T = 0.24;
    for (let f = 0; f < k; f++) {
      const y = y0 + (f * (y1 - y0)) / k,
        H1 = (y1 - y0) / k,
        q = lite ? 1 : 2;
      if ((y > 0.1 || B.y0 > GY + 1) && B.st < 6.6)
        for (let a = 0; a < q; a++)
          for (let b = 0; b < q; b++) fn(2, u0 + (a * su) / q, y, v0 + (b * sv) / q, su / q, 0.3, sv / q, 620);
      if (j === B.ny - 1 && f === k - 1)
        for (let a = 0; a < q; a++)
          for (let b = 0; b < q; b++) fn(3, u0 + (a * su) / q, y1 - 0.34, v0 + (b * sv) / q, su / q, 0.34, sv / q, 560);
      for (const [on, x, al] of [
        [i === 0, -B.w / 2, 1],
        [i === B.nx - 1, B.w / 2 - T, 1],
        [l === 0, -B.d / 2, 0],
        [l === B.nz - 1, B.d / 2 - T, 0],
      ])
        if (on)
          for (let a = 0; a < q; a++)
            al
              ? fn(4, x, y, v0 + (a * sv) / q, T, H1, sv / q, 420)
              : fn(4, u0 + (a * su) / q, y, x, su / q, H1, T, 420);
      if (off && !lite) {
        fn(5, u0 + (i === 0 ? 0.7 : -0.35), y + 0.3, v0 + (l === 0 ? 0.7 : -0.35), 0.7, H1 - 0.3, 0.7, 900);
        const h = hashI(c, f, (B.sd * 997) | 0);
        if (h < 0.42 && i > 0)
          for (let a = 0; a < 2; a++) fn(6, u0 - 0.06, y + 0.3, v0 + (a * sv) / 2, 0.12, H1 - 0.3, sv / 2, 220);
        else if (h > 0.7 && l > 0)
          for (let a = 0; a < 2; a++) fn(6, u0 + (a * su) / 2, y + 0.3, v0 - 0.06, su / 2, H1 - 0.3, 0.12, 220);
      }
    }
    return { i, l, j, k, y0, H1: (y1 - y0) / k, u0, v0 };
  };
  /* a wooden house: thin floors, light walls with posts, a roof of its own */
  const hparts = (B, c, lite, fn) => {
    const N = B.nx * B.nz,
      j = (c / N) | 0,
      l = ((c % N) / B.nx) | 0,
      i = c % B.nx,
      { su, sv } = B,
      u0 = -B.w / 2 + i * su,
      v0 = -B.d / 2 + l * sv,
      y0 = B.ys[j],
      y1 = B.ys[j + 1],
      H1 = y1 - y0,
      T = 0.15,
      q = lite ? 1 : 2,
      top = j === B.ny - 1,
      Hw = top ? H1 - 0.2 : H1;
    for (let a = 0; a < q; a++) fn(2, u0 + (a * su) / q, y0, v0, su / q, 0.14, sv, 240);
    if (top)
      for (let a = 0; a < q; a++)
        for (let b = 0; b < q; b++) fn(3, u0 + (a * su) / q, y1 - 0.2, v0 + (b * sv) / q, su / q, 0.2, sv / q, 260);
    for (const [on, x, al] of [
      [i === 0, -B.w / 2, 1],
      [i === B.nx - 1, B.w / 2 - T, 1],
      [l === 0, -B.d / 2, 0],
      [l === B.nz - 1, B.d / 2 - T, 0],
    ])
      if (on)
        for (let a = 0; a < q; a++)
          for (let b = 0; b < q; b++)
            al
              ? fn(4, x, y0 + (b * Hw) / q, v0 + (a * sv) / q, T, Hw / q, sv / q, 170)
              : fn(4, u0 + (a * su) / q, y0 + (b * Hw) / q, x, su / q, Hw / q, T, 170);
    if (!lite) {
      fn(5, u0 + (i ? -0.06 : T), y0 + 0.14, v0 + (l ? -0.06 : T), 0.12, Hw - 0.14, 0.12, 600);
      const h = hashI(c, j, (B.sd * 997) | 0);
      if (h < 0.55 && i > 0)
        fn(6, u0 - 0.05, y0 + 0.14, v0 + (h < 0.3 ? 0 : sv * 0.34), 0.1, Hw - 0.14, sv * 0.66, 170);
      if (h > 0.35 && l > 0)
        fn(6, u0 + (h > 0.6 ? 0 : su * 0.34), y0 + 0.14, v0 - 0.05, su * 0.66, Hw - 0.14, 0.1, 170);
    }
    return { i, l, j, k: 1, y0, H1, u0, v0 };
  };
  /* standing cell: swap the block for real structure and furnish it */
  Bd.open = (B, c) => {
    if (B.cs[c] === 2) return !0;
    if (B.cs[c] !== 1 || B.st > 6.5 || !fine(B) || roomLeft() < 400) return !1;
    const n = B.id[c];
    kill(n);
    B.id[c] = -1;
    B.cs[c] = 2;
    const E = { e: [], it: [] };
    const g = parts(B, c, !1, (ty, u, y, v, a, b, d, rho) => {
      const m = piece(B, ty, u, y, v, a, b, d, rho, 1, c);
      if (m >= 0) E.e.push(m);
    });
    E.n0 = E.e.length;
    B.el.set(c, E);
    if (B.st < 6.5)
      for (let f = 0; f < g.k; f++) {
        const y = B.y0 + g.y0 + f * g.H1 + (B.hou ? 0.14 : 0.3);
        for (const [k, u, h, v, t, co] of Of.room(B, g.i, g.l, Math.round(g.y0 / B.fh) + f, B.su, B.sv, g.H1)) {
          const cu = g.u0 + u,
            cv = g.v0 + v,
            K = Sh.k[k];
          if (!K) continue;
          const it = Sh.add(
            k,
            { x: B.x + B.c * cu - B.s * cv, y: y + h, z: B.z + B.s * cu + B.c * cv },
            { x: 0, y: 0, z: 0 },
            { s: 1, park: B, turn: -B.a - t, c: co },
          );
          if (it) E.it.push(k, it);
          /* who works here sits at his place, a crash-test dummy */
          if (it && SEAT[k] && Math.random() < 0.62) {
            const d = Du.seat(t2.set(it.x, y + h + 0.56, it.z), q0.setFromAxisAngle(UP3, -B.a - t));
            if (d) (E.men ??= []).push(d);
          }
        }
      }
    Bd.dirty = 1;
    return !0;
  };
  const SEAT = { chair: 1, stool: 1, dchair: 1 },
    UP3 = V3(0, 1, 0);
  const spill = (E, B, vx, vy, vz, sp) => {
    if (E.men) {
      /* how badly it goes for them follows from the blow itself: what an airliner tears out of its seat does not stay in one piece */
      const hard = clamp((Math.max(sp * 1.25, Math.hypot(vx, vy, vz) * 0.5) - 5) / 30, 0, 0.9);
      for (const d of E.men)
        Du.toss(
          d,
          vx * (0.5 + Math.random() * 0.5) + rn() * sp,
          vy * 0.6 + Math.random() * sp * 0.6,
          vz * (0.5 + Math.random() * 0.5) + rn() * sp,
          3 + sp * 0.2,
          hard * (0.45 + 0.55 * Math.random()),
        );
      E.men = null;
    }
    const full = clamp(((Sh.live + Sh.nw) / (G.level > 1 ? 9000 : 6000) - 0.6) * 1.6, 0, 0.7);
    for (let i = 0; i < E.it.length; i += 2) {
      const b = E.it[i + 1];
      if (b.own !== B || b.z0 !== 3) continue;
      /* thousands in the air already: some of the furniture goes to splinters at once, those fly on the graphics card and cost the picture nothing */
      if (full > 0 && Math.random() < full) {
        Gt.burst(i % 4 ? 'wood' : 'dark', b, { x: vx * 0.7, y: Math.abs(vy) * 0.5 + 2, z: vz * 0.7 }, 5, 3 + sp * 0.4, { r: 0.9 });
        b.s = 0;
        b.z0 = 2;
        b.el = 0;
        Sh.k[E.it[i]].d = !0;
        continue;
      }
      Sh.nw++;
      b.pt = 0;
      b.z0 = 0;
      b.t = 0;
      b.vx = vx * (0.5 + Math.random() * 0.6) + rn() * sp;
      b.vy = vy * 0.6 + Math.random() * sp * 0.7;
      b.vz = vz * (0.5 + Math.random() * 0.6) + rn() * sp;
      b.wa = rn() * sp;
      b.wb = rn() * sp;
      b.wc = rn() * sp;
      Sh.k[E.it[i]].d = !0;
    }
    E.it.length = 0;
  };
  /* rooms made real for a camera to stand in: everything within R of p on its floor, clear glass, and nothing between p and q */
  const TALL = new Set([
      'cooler',
      'shelf',
      'server',
      'fridge',
      'vend',
      'cabinet',
      'divider',
      'plant',
      'gond',
      'freez',
      'rack',
      'wardr',
      'flamp',
    ]),
    off = (b, p, q) => {
      const x = q.x - p.x,
        z = q.z - p.z,
        t = clamp(((b.x - p.x) * x + (b.z - p.z) * z) / (x * x + z * z || 1), 0, 1);
      return Math.hypot(b.x - p.x - x * t, b.z - p.z - z * t);
    };
  Bd.stage = (b, p, R, q) => {
    const B = Bd.L.find((e) => e.r === b.r && e.k === b.k) || Bd.smash([0, 0, 0, 0, 0, 0, 0, b.r, b.k], p);
    if (!B || B.st > 5.6) return null;
    const A = Bd.at.iP.array,
      m = V3();
    let n = 0;
    for (const T of B.grp)
      if (T.st < 5.6 && T.left && Math.hypot(T.x - p.x, T.z - p.z) < R + Math.hypot(T.w, T.d) / 2)
        n += stage1(T, p, R, q, A, m);
    if (q)
      for (const k in Sh.k)
        for (const b2 of Sh.k[k].L)
          if (
            b2.z0 === 3 &&
            Math.abs(b2.y - p.y) < 4 &&
            (Math.hypot(b2.x - p.x, b2.z - p.z) < 1.5 || (TALL.has(k) && off(b2, p, q) < 1.3))
          ) {
            b2.s = 0;
            b2.z0 = 2;
            Sh.k[k].d = !0;
          }
    Bd.fresh = 1;
    Bd.fin = 1;
    return n ? B : null;
  };
  const stage1 = (B, p, R, q, A, m) => {
    const N = B.nx * B.nz;
    let n = 0;
    for (let c = 0; c < N * B.ny; c++) {
      if (!B.cs[c]) continue;
      mid(B, c, m);
      if (Math.abs(m.y - p.y) > B.fh * 0.95 || Math.hypot(m.x - p.x, m.z - p.z) > R + B.su * 0.5) continue;
      if (B.cs[c] === 1 && !Bd.open(B, c)) continue;
      const E = B.el.get(c);
      if (!E) continue;
      n++;
      for (let i = E.e.length - 1; i >= 0; i--) {
        const k = E.e[i],
          o = k * 3;
        if (TY[k] === 4 && ST[k] === 1) {
          A[k * 4 + 3] = 2;
          MK[k >> 6] |= 2;
          continue;
        }
        if (q && (TY[k] === 6 || TY[k] === 5)) {
          const t = clamp(
              ((X[o] - p.x) * (q.x - p.x) + (X[o + 2] - p.z) * (q.z - p.z)) /
                ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 || 1),
              0,
              1,
            ),
            d = Math.hypot(X[o] - mix(p.x, q.x, t), X[o + 2] - mix(p.z, q.z, t));
          if (d < Math.max(H[o], H[o + 2]) + 1.7) {
            kill(k);
            E.e.splice(i, 1);
          }
        }
      }
    }
    return n;
  };
  /* what the aircraft runs into when a building has already been opened up */
  Bd.hitAt = (x, y, z) => {
    const w = Bd.where(x, y, z);
    if (!w) return null;
    const B = w.B,
      dx = x - B.x,
      dz = z - B.z;
    return {
      b: [B.x, B.z, B.w, B.d, B.y0 + B.h, B.a, B.y0],
      u: B.c * dx + B.s * dz,
      v: -B.s * dx + B.c * dz,
      c: B.c,
      s: B.s,
    };
  };
  /* ---------- letting go ---------- */
  const loosen = (n, vx, vy, vz, spin) => {
    if (ST[n] === 1) Bd.stand--;
    ST[n] = 2;
    act.push(n);
    AGE[n] = RT[n] = 0;
    const o = n * 3,
      /* every flying piece enters through here (Bd.free, shed, fall.js):
         a non-finite velocity from a contact upstream would put the piece
         at a non-finite place on its first step and it would stay counted
         there. Finite inputs are stored exactly as before. */
      k = (isFinite(spin) ? spin : 0) / Math.max(0.8, Math.max(H[o], H[o + 2]) * 0.6);
    V[o] = isFinite(vx) ? vx : 0;
    V[o + 1] = isFinite(vy) ? vy : 0;
    V[o + 2] = isFinite(vz) ? vz : 0;
    W[o] = rn() * 4 * k;
    W[o + 1] = rn() * 3 * k;
    W[o + 2] = rn() * 4 * k;
    MK[n >> 6] |= 2;
    if (TY[n] === 4 && Bd.at.iP.array[n * 4 + 3] < 0.8) {
      Bd.at.iP.array[n * 4 + 3] = 0.8;
      crack(n);
    }
    Bd.dirty = 1;
  };
  const RTC = ['#3a4046', '#2f4a6a', '#7a3a26', '#4a4a48', '#58616a', '#8a4a30'].map(COL),
    PLC = ['#c9a877', '#e2ddd0', '#b98f5e', '#d8d2c4', '#a88a5e'].map(COL);
  const chips = (n, q) => {
    const o = n * 3,
      p = { x: X[o], y: X[o + 1], z: X[o + 2] },
      v = { x: V[o], y: V[o + 1], z: V[o + 2] },
      r = Math.max(H[o], H[o + 2]) * 1.6;
    if (OWN[n]?.[0]?.hou) {
      const B = OWN[n][0],
        ty = TY[n];
      if (ty === 3 || ty === 0)
        Sh.bits('rtile', p, v, ((ty ? 9 : 14) * q) | 0, 6, { r: r * 1.3, c: RTC[((B.sd * 977) | 0) % RTC.length] });
      if (ty !== 3) {
        Sh.bits('stud', p, v, Math.random() < 0.6 * q ? 1 : 0, 5, { r });
        Sh.bits('plank', p, v, (2 * q) | 0, 5, { r, c: PLC[(Math.random() * PLC.length) | 0] });
      }
      if (ty === 4) Sh.bits('glass', p, v, (3 * q) | 0, 5, { r, s: 0.22 });
      if (ty !== 0) return;
    }
    if (TY[n] === 4) Sh.bits('glass', p, v, (5 * q) | 0, 5, { r, s: 0.26 });
    if (TY[n] !== 6) Sh.rubble(p, v, (3 * q) | 0, 4, 0.6, { r });
    if (TY[n] === 2 && Math.random() < 0.3 * q) Sh.bits('bar', p, v, 1, 4, { r });
    if (TY[n] === 6) Sh.bits('liner', p, v, (2 * q) | 0, 4, { r, s: 0.8 });
  };
  /* one part, or a whole cell, comes loose */
  Bd.free = (n, vx, vy, vz, spin = 1, o = {}) => {
    if (ST[n] !== 1 && ST[n] !== 4) return;
    const ow = OWN[n];
    Ash.cell(X[n * 3], X[n * 3 + 1], X[n * 3 + 2], vx, vz);
    if (ST[n] === 1 && ow && ow[1] >= 0) {
      const [B, c] = ow;
      B.chk = 1;
      if (TY[n] === 0) {
        B.cs[c] = 0;
        B.id[c] = -1;
        B.left--;
        if (!o.whole) {
          loosen(n, vx, vy, vz, spin);
          /* right beside a warhead concrete does not come off in plates: it is crumbs and dust before it moves */
          if (o.pw && Math.random() < o.pw) return powder(n, (o.sp ?? 3) + 4);
          Bd.burst(n, o.sp ?? 3, o.lite ?? !0);
          return;
        }
      } else {
        const E = B.el.get(c);
        if (E) {
          const i = E.e.indexOf(n);
          if (i >= 0) E.e.splice(i, 1);
          if (E.it.length && Math.random() < 0.5) spill(E, B, vx * 0.5, 2, vz * 0.5, 5);
        }
      }
    }
    loosen(n, vx, vy, vz, spin);
    if (o.pw && TY[n] !== 4 && Math.random() < o.pw) return powder(n, 6);
    chips(n, o.quiet ? 0.4 : 1);
  };
  /* a loose block turns into the slabs, panels and furniture it stood for */
  const c0 = V3(),
    q2 = new THREE.Quaternion();
  Bd.near = (x, y, z) => {
    const c = G.cam.position,
      f = Bd.foc;
    return Math.min(Math.hypot(x - c.x, y - c.y, z - c.z), f ? Math.hypot(x - f.x, z - f.z) * 0.8 : 1e9);
  };
  const powder = (n, sp) => {
    const o = n * 3,
      p = { x: X[o], y: X[o + 1], z: X[o + 2] },
      v = { x: V[o], y: V[o + 1], z: V[o + 2] },
      r = H[o] * 2,
      q = clamp((H[o] * H[o + 1] * H[o + 2]) / 18, 0.4, 3);
    Gt.burst('chunk', p, v, 70 * q, sp + 2, { r });
    Gt.burst('plate', p, v, 40 * q, sp + 2, { r });
    Gt.burst('bar', p, v, 5 * q, sp + 1, { r });
    heap(p.x, p.z, 1, H[o] * H[o + 1] * H[o + 2] * 0.9, 15);
    kill(n);
  };
  Bd.burst = (n, sp = 3, lite = !0) => {
    if (ST[n] !== 2 || TY[n] !== 0) return;
    const ow = OWN[n];
    if (!ow) return;
    const B = ow[0],
      c = ow[1],
      o = n * 3,
      far = Bd.near(X[o], X[o + 1], X[o + 2]),
      ld = act.length / Bd.act;
    if (ld > 1 || (ld > 0.7 && far > 420) || far > 900) {
      powder(n, sp);
      return;
    }
    if (ld > 0.6 || far > 200) lite = !0;
    if (c < 0 || !fine(B) || B.st > 6.5 || roomLeft() < 300) {
      Bd.split(n, sp);
      return;
    }
    q2.set(Q[n * 4], Q[n * 4 + 1], Q[n * 4 + 2], Q[n * 4 + 3]);
    const cx = X[o],
      cy = X[o + 1],
      cz = X[o + 2],
      vx = V[o],
      vy = V[o + 1],
      vz = V[o + 2],
      C = Bd.at.iC.array,
      mu = C[n * 4] + H[o],
      my = C[n * 4 + 1] + H[o + 1],
      mv = C[n * 4 + 2] + H[o + 2],
      rx = W[o],
      ry = W[o + 1],
      rz = W[o + 2];
    const place = (u, y, v) => {
      const a = u - mu,
        b = v - mv;
      return c0.set(B.c * a - B.s * b, y - my, B.s * a + B.c * b).applyQuaternion(q2);
    };
    const g = parts(B, c, lite, (ty, u, y, v, a, b, d, rho) => {
      const m = piece(B, ty, u, y, v, a, b, d, rho, 2, -1);
      if (m < 0 || m === n) return;
      const p = place(u + a / 2, y + b / 2 + (ty === 3 && B.hou ? rise(B, u + a / 2, v + d / 2) : 0), v + d / 2),
        i = m * 3,
        l = p.length() || 1,
        e = sp * (0.4 + Math.random() * 0.9);
      X[i] = cx + p.x;
      X[i + 1] = cy + p.y;
      X[i + 2] = cz + p.z;
      Q[m * 4] = q2.x;
      Q[m * 4 + 1] = q2.y;
      Q[m * 4 + 2] = q2.z;
      Q[m * 4 + 3] = q2.w;
      V[i] = vx + ry * p.z - rz * p.y + (p.x / l) * e;
      V[i + 1] = vy + rz * p.x - rx * p.z + (p.y / l) * e * 0.6;
      V[i + 2] = vz + rx * p.y - ry * p.x + (p.z / l) * e;
      const w = 2.6 / Math.max(1, Math.max(a, d) * 0.4);
      W[i] = rx + rn() * w;
      W[i + 1] = ry + rn() * w;
      W[i + 2] = rz + rn() * w;
      if (ty === 4) Bd.at.iP.array[m * 4 + 3] = 0.85;
      act.push(m);
      if (Math.random() < 0.5) chips(m, 0.6);
    });
    if (B.st < 6.5 && far < 240 && Sh.live < Bd.shm) {
      const R = Of.room(B, g.i, g.l, Math.round(g.y0 / B.fh), B.su, B.sv, g.H1),
        dr = lite ? (far < 90 ? 0.5 : 0.78) : 0.2;
      for (const [k, u, h, v, t, co] of R) {
        if (SEAT[k] && far < 200 && (Du.live || 0) < Bd.men && Math.random() < (lite ? (S.wreck ? 0.4 : 0.22) : 0.6)) {
          const p = place(g.u0 + u, g.y0 + 0.9 + h, g.v0 + v);
          Du.add(
            t2.set(cx + p.x, cy + p.y, cz + p.z),
            q0.setFromAxisAngle(UP3, -B.a - t),
            V3(vx + rn() * sp, vy + Math.random() * sp * 0.6, vz + rn() * sp),
            { k: 3 + sp * 0.2, w: 6, br: clamp((Math.max(sp * 1.25, Math.hypot(vx, vy, vz) * 0.5) - 5) / 30, 0, 0.9) * (0.45 + 0.55 * Math.random()) },
          );
        }
        if (Math.random() < dr || !Sh.k[k]) continue;
        const p = place(g.u0 + u, g.y0 + 0.3 + h, g.v0 + v);
        Sh.add(
          k,
          { x: cx + p.x, y: cy + p.y, z: cz + p.z },
          { x: vx + rn() * sp * 2, y: vy + Math.random() * sp, z: vz + rn() * sp * 2 },
          { s: 1, w: 5, turn: 0, c: co },
        );
      }
      Of.papers({ x: cx, y: cy, z: cz }, { x: vx, y: vy, z: vz }, lite ? 5 : 12, sp * 2 + 3);
    }
    kill(n);
    const i = act.indexOf(n);
    if (i >= 0) {
      act[i] = act[act.length - 1];
      act.pop();
    }
  };
  /* anything still too big breaks across the middle */
  const again = [],
    v9 = V3();
  Bd.split = (n, burst = 3) => {
    if (ST[n] !== 2 || act.length > Bd.act * 0.92) return;
    const a = n * 3,
      o = n * 4,
      A = Bd.at,
      C = A.iC.array,
      D = A.iD.array;
    q2.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]);
    const B = OWN[n]?.[0],
      ca = B ? B.c : 1,
      sa = B ? B.s : 0,
      cx = H[a] > 0.85 ? 2 : 1,
      cy = H[a + 1] > 0.85 ? 2 : 1,
      cz = H[a + 2] > 0.85 ? 2 : 1,
      count = cx * cy * cz;
    if (count < 2) return;
    const hx = H[a] / cx, hy = H[a + 1] / cy, hz = H[a + 2] / cz;
    let made = 0;
    parts: for (let x = 0; x < cx; x++)
      for (let y = 0; y < cy; y++)
        for (let z = 0; z < cz; z++) {
          const m = slot();
          if (m < 0 || m === n) {
            /* no room for all of its parts: then these are what is left of it. Before, the whole piece stayed there as well */
            if (made) break parts;
            return;
          }
          made++;
          const lx = (cx > 1 ? x * 2 - 1 : 0) * hx,
            ly = (cy > 1 ? y * 2 - 1 : 0) * hy,
            lz = (cz > 1 ? z * 2 - 1 : 0) * hz,
            v = v9.set(ca * lx - sa * lz, ly, sa * lx + ca * lz).applyQuaternion(q2);
          const aa = A.iA.array, ab = A.iB.array;
          put('iA', m, aa[o], aa[o + 1], aa[o + 2], aa[o + 3]);
          put('iB', m, ab[o], ab[o + 1], ab[o + 2], ab[o + 3]);
          put('iC', m, C[o] + x * hx * 2, C[o + 1] + y * hy * 2, C[o + 2] + z * hz * 2, C[o + 3]);
          const ty = TY[n] === 0 ? 1 : TY[n];
          put('iD', m, hx * 2, hy * 2, hz * 2, ty + 0.001 + (D[o + 3] % 1));
          put('iP', m, 0, 0, 0, A.iP.array[o + 3]);
          crack(m, Bd.tm.array[n]);
          const i = m * 3;
          H[i] = hx;
          H[i + 1] = hy;
          H[i + 2] = hz;
          X[i] = X[a] + v.x;
          X[i + 1] = X[a + 1] + v.y;
          X[i + 2] = X[a + 2] + v.z;
          for (let q = 0; q < 4; q++) Q[m * 4 + q] = Q[o + q];
          const l = v.length() || 1,
            e = burst * (0.3 + Math.random());
          V[i] = V[a] + (v.x / l) * e + rn() * burst * 0.5;
          V[i + 1] = V[a + 1] + (v.y / l) * e + rn() * burst * 0.4;
          V[i + 2] = V[a + 2] + (v.z / l) * e + rn() * burst * 0.5;
          const w = 4 / Math.max(0.7, hx);
          W[i] = W[a] + rn() * w;
          W[i + 1] = W[a + 1] + rn() * w;
          W[i + 2] = W[a + 2] + rn() * w;
          MS[m] = MS[n] / count;
          ST[m] = 2;
          TY[m] = ty;
          AGE[m] = RT[m] = HR[m] = 0;
          LCA[m] = -1;
          OWN[m] = B ? [B, -1] : null;
          act.push(m);
          used = Math.max(used, m + 1);
        }
    kill(n);
    const i = act.indexOf(n);
    if (i >= 0) {
      act[i] = act[act.length - 1];
      act.pop();
    }
    Bd.fresh = 1;
  };
  /* ---------- helpers on cells ---------- */
  const t0 = V3(),
    t1 = V3(),
    t2 = V3(),
    ax = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion();
  const mid = (B, c, o) => {
    const N = B.nx * B.nz,
      j = (c / N) | 0,
      l = ((c % N) / B.nx) | 0,
      i = c % B.nx,
      u = -B.w / 2 + (i + 0.5) * B.su,
      v = -B.d / 2 + (l + 0.5) * B.sv;
    return o.set(B.x + B.c * u - B.s * v, B.y0 + (B.ys[j] + B.ys[j + 1]) / 2, B.z + B.s * u + B.c * v);
  };
  const mCell = (B, c) => {
    const j = (c / (B.nx * B.nz)) | 0;
    return B.su * B.sv * (B.ys[j + 1] - B.ys[j]) * (B.hou ? 60 : 95);
  };
  /* the parts of an opened cell that lie within r of a point are carried off. Returns the mass that had to be moved */
  const knock = (B, c, p, r, d, sp, f0 = 0.3, f1 = 0.45) => {
    const E = B.el.get(c);
    if (!E) return 0;
    let m = 0;
    const r2 = r * r;
    for (let i = E.e.length - 1; i >= 0; i--) {
      const n = E.e[i],
        o = n * 3;
      if (ST[n] !== 1) continue;
      const dx = X[o] - p.x,
        dy = X[o + 1] - p.y,
        dz = X[o + 2] - p.z,
        y = Math.max(0, Math.abs(dy) - H[o + 1]);
      /* coarse reject before the rotation: vertical gap alone over r, or
         axis gap over r + Hx + Hz (the rotated rectangle's axis projection
         is at most Hx + Hz), cannot be within r. 1e-9 keeps float
         boundary cases on the exact path below. */
      if (y > r + 1e-9) continue;
      const ex = r + H[o] + H[o + 2] + 1e-9;
      if (dx > ex || dx < -ex || dz > ex || dz < -ex) continue;
      const u = Math.max(0, Math.abs(B.c * dx + B.s * dz) - H[o]),
        v = Math.max(0, Math.abs(-B.s * dx + B.c * dz) - H[o + 2]);
      if (u * u + v * v + y * y > r2) continue;
      m += MS[n];
      const f = f0 + Math.random() * f1,
        l = Math.hypot(dx, dy, dz) || 1,
        e = sp * 0.17;
      Bd.free(
        n,
        d.x * f + (dx / l) * e + rn() * sp * 0.1,
        d.y * f + (dy / l) * e + Math.random() * sp * 0.06,
        d.z * f + (dz / l) * e + rn() * sp * 0.1,
        1.3,
      );
    }
    if (m && E.it.length) spill(E, B, d.x * 0.55, d.y * 0.4 + 2, d.z * 0.55, Math.min(22, 3 + sp * 0.13));
    if (m && B.st < 5.6 && Math.random() < 0.8) Of.papers(p, d, 3 + ((Math.random() * 5) | 0), 6 + sp * 0.12);
    return m;
  };
  /* rooms next to a hole have to be real as well */
  const opq = [];
  const around = (B, c) => {
    const N = B.nx * B.nz,
      i = c % B.nx,
      l = ((c % N) / B.nx) | 0,
      j = (c / N) | 0;
    if (i > 0) opq.push(B, c - 1);
    if (i < B.nx - 1) opq.push(B, c + 1);
    if (l > 0) opq.push(B, c - B.nx);
    if (l < B.nz - 1) opq.push(B, c + B.nx);
    if (j > 0) opq.push(B, c - N);
    if (j < B.ny - 1) opq.push(B, c + N);
  };
  /* what is left of a cell drops */
  const grind = (B, c, gone) => {
    const s = B.cs[c],
      N = B.nx * B.nz,
      l = ((c % N) / B.nx) | 0,
      i = c % B.nx;
    if (s === 3) return;
    mid(B, c, t1);
    const v = (mCell(B, c) / 95) * 0.17;
    if (s === 1) kill(B.id[c]);
    else {
      const E = B.el.get(c);
      if (E) {
        for (const n of E.e) if (ST[n] === 1) kill(n);
        for (let q = 0; q < E.it.length; q += 2)
          if (E.it[q + 1].own === B && E.it[q + 1].z0 === 3) {
            E.it[q + 1].s = 0;
            Sh.k[E.it[q]].d = !0;
          }
        B.el.delete(c);
      }
    }
    B.cs[c] = 0;
    B.id[c] = -1;
    B.left--;
    B.chk = 1;
    Bd.dirty = 1;
    wake(B);
    if (!gone) heap(t1.x, t1.z, 1, v, 15);
    void i;
    void l;
  };
  /* everything within R of p is simply no more: no rubble, no dust. What stood on it comes down by itself. Gives back how many rooms that were */
  Bd.erase = (p, R) => {
    let n = 0;
    for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]])
      for (const b of [...City.near(p.x + i * R * 0.8, p.z + j * R * 0.8)]) {
        if (!b[7] || b[7] === City.px || b[6] > p.y + R || b[4] < p.y - R || Bd.L.length >= LIM) continue;
        const c = Math.cos(b[5]),
          s = Math.sin(b[5]),
          dx = p.x - b[0],
          dz = p.z - b[1];
        if (Math.hypot(Math.max(0, Math.abs(c * dx + s * dz) - b[2] / 2), Math.max(0, Math.abs(-s * dx + c * dz) - b[3] / 2)) < R) Bd.smash(b, p);
      }
    const L = new Set();
    for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const B of listAt(p.x + i * R * 0.8, p.z + j * R * 0.8) || []) L.add(B);
    for (const B of L) {
      let k = 0;
      reach(B, p, R + 2, (c, d) => {
        if (d < R + 1.5 && B.cs[c] !== 3) grind(B, c, 1), k++;
      });
      n += k;
      if (k && B.F) B.F.dirty = 1;
    }
    for (const q of act) {
      const o = q * 3;
      if (ST[q] === 2 && (X[o] - p.x) ** 2 + (X[o + 1] - p.y) ** 2 + (X[o + 2] - p.z) ** 2 < R * R) kill(q);
    }
    return n;
  };
  /* the pieces in the air are thrown outwards, all at once */
  Bd.shove = (p, R, v) => {
    for (const n of act) {
      if (ST[n] !== 2) continue;
      const o = n * 3,
        dx = X[o] - p.x,
        dy = X[o + 1] - p.y + 3,
        dz = X[o + 2] - p.z,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      if (d > R) continue;
      const k = (v * (1.1 - d / R)) / d;
      V[o] += dx * k;
      V[o + 1] += dy * k + 4;
      V[o + 2] += dz * k;
    }
  };
  const shed = (B, c, vx = 0, vy = -0.5, vz = 0, sp = 1.5) => {
    const s = B.cs[c];
    if (!s || s === 3) return;
    if (act.length > Bd.act) {
      const N = B.nx * B.nz,
        i = c % B.nx,
        l = ((c % N) / B.nx) | 0,
        edge = i === 0 || l === 0 || i === B.nx - 1 || l === B.nz - 1;
      if (Math.random() < (edge ? 0.35 : 0.92) * Math.min(1, (act.length / Bd.act - 1) * 3 + 0.4)) {
        grind(B, c);
        return;
      }
    }
    if (s === 1) {
      const n = B.id[c];
      Bd.free(n, vx + rn() * sp, vy, vz + rn() * sp, 0.5, { sp: sp * 0.8 + 1, lite: !0 });
      return;
    }
    const E = B.el.get(c);
    B.cs[c] = 0;
    B.left--;
    B.chk = 1;
    B.el.delete(c);
    if (!E) return;
    for (const n of E.e)
      if (ST[n] === 1) {
        const o = OWN[n];
        if (o) o[1] = -1;
        loosen(n, vx + rn() * sp, vy + rn() * sp * 0.4, vz + rn() * sp, 0.7);
      }
    spill(E, B, vx, vy, vz, sp);
    wake(B);
  };
  /* loose pieces lying on its floors start to fall again */
  Bd.wk = new Set();
  const wake = (B) => {
    B.wr = Math.hypot(B.w, B.d) / 2 + 1;
    Bd.wk.add(B);
    B.wt = 5;
    if (!B.rs) return;
    for (const n of B.rs)
      /* its number may belong to another piece by now, lying somewhere else */
      if (ST[n] === 3 && Math.abs(X[n * 3] - B.x) < B.wr + 3 && Math.abs(X[n * 3 + 2] - B.z) < B.wr + 3) {
        ST[n] = 2;
        AGE[n] = 8;
        RT[n] = 0;
        act.push(n);
      }
    B.rs.clear();
  };
  /* ---------- pressure wave: walls first, then partitions, floors last, always away from the seat of the explosion ---------- */
  /* everything loose is drawn to one point and goes round it before it gets there. a: how hard, in m/s2 */
  let scan = 0;
  Bd.pull = (p, R, a, dt, wakeUp) => {
    const e = Math.exp(-dt * 1.4);
    let got = 0;
    for (const n of act) {
      if (ST[n] !== 2) continue;
      const o = n * 3,
        dx = p.x - X[o],
        dy = p.y - X[o + 1],
        dz = p.z - X[o + 2],
        d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      if (d > R) continue;
      const k = (a * (0.25 + 0.75 * (1 - d / R)) * dt) / d,
        s = d < 9 ? 0.9 : 0.45;
      V[o] = V[o] * e + dx * k - dz * k * s;
      V[o + 1] = V[o + 1] * e + dy * k + 9.81 * dt;
      V[o + 2] = V[o + 2] * e + dz * k + dx * k * s;
      got++;
    }
    /* what lies about gets up, a few at a time */
    let left = wakeUp || 0;
    /* not through the whole list in one picture: it goes on next time where it stopped */
    const R8 = R * R * 0.8,
      n1 = Math.min(MAXP, 8192);
    let n = scan >= MAXP ? 0 : scan;
    for (let i = 0; i < n1 && left > 0; i++, n = n + 1 < MAXP ? n + 1 : 0) {
      if (ST[n] !== 3) continue;
      const o = n * 3,
        dx = p.x - X[o],
        dy = p.y - X[o + 1],
        dz = p.z - X[o + 2];
      if (dx * dx + dy * dy + dz * dz > R8) continue;
      ST[n] = 2;
      AGE[n] = 6;
      RT[n] = 0;
      V[o] = dx * 0.1;
      V[o + 1] = 5 + Math.random() * 5;
      V[o + 2] = dz * 0.1;
      act.push(n);
      left--;
    }
    scan = n;
    return got;
  };
  /* no weight any more within R of p: what is loose floats up slowly and turns, what lies about gets up. dn > 0: all of it is thrown down again */
  Bd.lift = (p, R, dt, wakeUp, dn = 0) => {
    const e = Math.exp(-dt * 1.1);
    for (const n of act) {
      if (ST[n] !== 2) continue;
      const o = n * 3,
        dx = p.x - X[o],
        dz = p.z - X[o + 2];
      if (dx * dx + dz * dz > R * R || X[o + 1] > p.y + R) continue;
      if (dn) {
        V[o + 1] = -dn * (0.7 + 0.5 * Math.random());
        continue;
      }
      V[o] = V[o] * e - dz * 0.05 * dt;
      V[o + 1] = V[o + 1] * e + (9.81 + 6 * Math.sin(n * 1.7) + 5) * dt;
      V[o + 2] = V[o + 2] * e + dx * 0.05 * dt;
    }
    let left = wakeUp || 0;
    /* not through the whole list in one picture: it goes on next time where it stopped */
    const R8 = R * R,
      n1 = Math.min(MAXP, 8192);
    let n = scan >= MAXP ? 0 : scan;
    for (let i = 0; i < n1 && left > 0; i++, n = n + 1 < MAXP ? n + 1 : 0) {
      if (ST[n] !== 3) continue;
      const o = n * 3,
        dx = p.x - X[o],
        dz = p.z - X[o + 2];
      if (dx * dx + dz * dz > R8) continue;
      ST[n] = 2;
      AGE[n] = 6;
      RT[n] = 0;
      V[o + 1] = 2 + Math.random() * 5;
      act.push(n);
      left--;
    }
    scan = n;
  };
  Bd.waves = [];
  Bd.blast = (p, r, pw, dir) => {
    for (const b of City.near(p.x, p.z)) {
      /* also the upper parts of a tower built in steps: before, only the lowest part felt a blast from outside */
      if (b[7] && b[7] !== City.px && (b[6] < 0 || p.y > b[6] - r * 0.4) && Bd.L.length < LIM) {
        const c = Math.cos(b[5]),
          s = Math.sin(b[5]),
          dx = p.x - b[0],
          dz = p.z - b[1],
          u = Math.max(0, Math.abs(c * dx + s * dz) - b[2] / 2),
          v = Math.max(0, Math.abs(-s * dx + c * dz) - b[3] / 2);
        if (Math.hypot(u, v) < r * 0.5 && p.y < b[4] + r * 0.4) Bd.smash(b, p);
      }
    }
    Bd.waves.push({ p: V3(p.x, p.y, p.z), r, pw, dir: dir ? dir.clone() : null, f: 0, gl: 0 });
    G.onBlast?.(p, r, pw);
  };
  const hurt = (B, c, p, sp, k, dir) => {
    const ex = dir ? dir.x * sp * 0.4 : 0,
      ey = dir ? dir.y * sp * 0.25 : 0,
      ez = dir ? dir.z * sp * 0.4 : 0;
    if (B.cs[c] === 1) {
      if (k > 0.7 || B.st > 6.5 || !Bd.open(B, c)) {
        if (k < 0.3) return;
        mid(B, c, t1).sub(p);
        const l = t1.length() || 1;
        Bd.free(B.id[c], (t1.x / l) * sp + ex, (t1.y / l) * sp * 0.5 + 3 + ey, (t1.z / l) * sp + ez, 1.2, {
          sp: sp * 0.35,
          lite: k < 0.8,
          pw: ss(0.35, 0.8, k) * 0.8,
        });
        return;
      }
    }
    const E = B.el.get(c);
    if (!E) return;
    for (let i = E.e.length - 1; i >= 0; i--) {
      const n = E.e[i],
        ty = TY[n],
        o = n * 3;
      if (k < (ty === 4 ? 0.06 : ty === 6 ? 0.1 : ty === 3 ? 0.4 : ty === 2 ? 0.5 : 0.66) + Math.random() * 0.12)
        continue;
      const dx = X[o] - p.x,
        dy = X[o + 1] - p.y,
        dz = X[o + 2] - p.z,
        l = Math.hypot(dx, dy, dz) || 1,
        s = sp * (ty === 4 ? 1.2 : ty === 6 ? 1 : 0.7) * (0.7 + Math.random() * 0.6);
      Bd.free(n, (dx / l) * s + ex, (dy / l) * s * 0.45 + sp * 0.09 + ey, (dz / l) * s + ez, 1.5, { pw: ss(0.3, 0.75, k) * 0.75 });
    }
    if (E.it.length && k > 0.12) {
      mid(B, c, t1).sub(p);
      const l = t1.length() || 1,
        s = sp * 0.75;
      spill(E, B, (t1.x / l) * s + ex, (t1.y / l) * s * 0.4 + sp * 0.14, (t1.z / l) * s + ez, sp * 0.35);
    }
    if (B.st < 5.6 && Math.random() < 0.7) Of.papers(mid(B, c, t1), V3(ex, 4, ez), 6, sp * 0.5);
  };
  const reach = (B, p, R, fn) => {
    const rr = Math.hypot(B.w, B.d) / 2;
    if (!B.left || Math.hypot(B.x - p.x, B.z - p.z) > R + rr || p.y - R > B.y0 + B.h || p.y + R < B.y0) return;
    const dx = p.x - B.x,
      dz = p.z - B.z,
      u = B.c * dx + B.s * dz,
      v = -B.s * dx + B.c * dz,
      I = (a, w, n) => clamp(Math.floor((a / w + 0.5) * n), 0, n - 1),
      i0 = I(u - R, B.w, B.nx),
      i1 = I(u + R, B.w, B.nx),
      l0 = I(v - R, B.d, B.nz),
      l1 = I(v + R, B.d, B.nz);
    let j0 = layer(B, clamp(p.y - R - B.y0, 0, B.h - 0.01)),
      j1 = layer(B, clamp(p.y + R - B.y0, 0, B.h - 0.01));
    for (let j = j0; j <= j1; j++)
      for (let l = l0; l <= l1; l++)
        for (let i = i0; i <= i1; i++) {
          const c = (j * B.nz + l) * B.nx + i;
          if (B.cs[c]) fn(c, mid(B, c, t0).distanceTo(p), i, j, l);
        }
  };
  /* what a wave has reached and what is still to be done to it. A great blast took six hundred rooms in one picture, with everything in them (twenty thousand things, 50 to 70 ms):
     the front runs on as before, but the rooms go one after the other, as many as fit into a few milliseconds, so none is lost and the picture does not stop */
  const HW = [];
  let hw = 0;
  const hurtAll = () => {
    if (hw >= HW.length) return;
    const t = performance.now(),
      room = Fw.sync ? 1e9 : HW.length - hw > 3000 ? 6 : HW.length - hw > 900 ? 4 : 2.5;
    let n = 0;
    while (hw < HW.length) {
      const q = HW[hw++],
        B = q[0];
      if (B.left && B.cs[q[1]]) hurt(B, q[1], q[2], q[3], q[4], q[5]);
      if ((++n & 3) === 0 && performance.now() - t > room) break;
    }
    if (hw >= HW.length) HW.length = hw = 0;
    else if (hw > 4000) HW.splice(0, hw), (hw = 0);
  };
  const waveStep = (w, dt) => {
    const f0 = w.f;
    w.f += dt * 105;
    const R = Math.min(w.f, w.r);
    if (f0 < w.r)
      for (const B of w.B ||
        (w.B = Bd.L.filter(
          (B) => B.left && Math.hypot(B.x - w.p.x, B.z - w.p.z) < w.r * 2.1 + Math.hypot(B.w, B.d) / 2,
        )))
        reach(B, w.p, R, (c, d) => {
          if (d > R || (d <= f0 && f0 > 0)) return;
          const k = 1 - d / w.r;
          HW.push([B, c, w.p, w.pw * (0.3 + 0.7 * k), k + (hashI(c, 3, (B.sd * 997) | 0) - 0.5) * 0.3, w.dir]);
          B.burn = Math.max(B.burn, 0.5);
        });
    if (w.f >= w.r && !w.gl) {
      w.gl = 1;
      /* further out only the windows go */ let q = 0;
      const P = Bd.at.iP.array;
      for (const B of w.B)
        reach(B, w.p, w.r * 2.1, (c, d, i, j, l) => {
          if (B.cs[c] !== 1 || d < w.r * 0.8) return;
          const n = B.id[c],
            k = clamp(1.35 - d / (w.r * 2.1), 0, 1);
          if (P[n * 4 + 3] < k) {
            P[n * 4 + 3] = k * (0.55 + 0.45 * Math.random());
            MK[n >> 6] |= 2;
            crack(n, G.t + Math.max(0, d - w.r) * 0.0072);
            Bd.fresh = 1;
            if ((i === 0 || l === 0 || i === B.nx - 1 || l === B.nz - 1) && q++ < 46) {
              const x = X[n * 3] - w.p.x,
                z = X[n * 3 + 2] - w.p.z,
                h = Math.hypot(x, z) || 1;
              Sh.bits(
                'glass',
                { x: X[n * 3] + (x / h) * H[n * 3], y: X[n * 3 + 1], z: X[n * 3 + 2] + (z / h) * H[n * 3 + 2] },
                { x: (x / h) * 9, y: 1, z: (z / h) * 9 },
                7,
                4,
                { r: 4, s: 0.3 },
              );
            }
          }
        });
    }
  };
  /* ---------- wreckage ploughing through ---------- */
  const dv = V3();
  let glT = 0;
  Bd.lean = new Set();
  const leanStep = (dt) => {
    for (const B of Bd.lean) {
      const l = B.ln;
      if ((l.t -= dt) > 0) continue;
      l.done = 1;
      Bd.lean.delete(B);
      if (!B.left) continue;
      const y = l.y / l.m,
        v = Math.hypot(l.x, l.z) / l.m || 1,
        dx = l.x / l.m / v,
        dz = l.z / l.m / v,
        /* how much of the storey was hit, and what is above it: a slim tower goes over, a broad block only sags forward */
        up = B.y0 + B.h - y,
        slim = clamp(up / Math.max(8, Math.abs(B.c * dx + B.s * dz) * B.w + Math.abs(-B.s * dx + B.c * dz) * B.d), 0.2, 2.2),
        hit = clamp(l.n / Math.max(5, B.nx * B.nz * 0.35), 0, 1);
      if (hit < 0.12) continue;
      const push = clamp((v / 200) * 4.6 * (0.55 + 0.45 * hit), 0, 7);
      /* slim enough and cut deep enough: it goes over as one */
      if (Fw.can(B)) {
        const F = Fw.touch(B);
        if (F) Fw.noteHit(F, dx, dz, clamp((v / 200) * (0.035 + 0.1 * hit), 0.02, 0.13));
      }
      /* only where a good part of the storey is gone does the rest follow at once. Less than that is a hole, and the loads decide */
      const deep = hit < 0.3 ? 0 : clamp(0.1 + 0.6 * (hit - 0.2) * Math.min(1.25, 0.5 + slim * 0.5), 0.1, 0.66);
      if (Fw.can(B) && deep) Fw.fell(B, y, dx, dz, deep, push);
      if (deep < 0.2) continue;
      /* whatever else belongs to the same tower and stands higher goes the same way */
      for (const T of Bd.L) {
        if (T === B || T.ln || !T.left || T.y0 < y - 4 || T.y0 < GY + 6) continue;
        if (Math.hypot(T.x - B.x, T.z - B.z) > Math.max(B.w, B.d) * 0.6 + 4) continue;
        T.ln = { done: 1 };
        if (Fw.can(T)) Fw.fell(T, T.y0 + 1, dx, dz, 0.3, push * 1.15);
      }
    }
  };
  /* those in the rooms beside the hole: knocked off their chairs by what comes through the wall, some of them badly */
  const near1 = (B, p, v, sp) => {
    const R = 5 + sp * 0.03;
    for (const E of B.el.values()) {
      if (!E.men) continue;
      for (let i = E.men.length - 1; i >= 0; i--) {
        const d = E.men[i],
          l = Math.hypot(d.P[0] - p.x, d.P[1] - p.y, d.P[2] - p.z);
        if (l > R || Math.random() < 0.3) continue;
        const k = 1 - l / R;
        Du.toss(d, v.x * 0.32 * k + rn() * 7, 2 + Math.random() * 5 * k, v.z * 0.32 * k + rn() * 7, 5 + 9 * k, clamp(0.12 + 0.75 * k * (sp / 90), 0, 0.85));
        E.men.splice(i, 1);
      }
      if (!E.men.length) E.men = null;
    }
  };
  Bd.strike = (p, b, R) => {
    /* called for every contact point of the airframe */
    let w = Bd.where(p.x, p.y, p.z);
    if (!w) {
      const h = City.hit(p.x, p.y, p.z);
      if (!h) return !1;
      if (!h.b[7] || h.b[7] === City.px) {
        /* a solid that does not break */ const q = h.b,
          du = q[2] / 2 - Math.abs(h.u),
          dw = q[3] / 2 - Math.abs(h.v),
          dy = q[4] - p.y;
        if (dy < Math.min(du, dw)) {
          R.n.set(0, 1, 0);
          R.pen = dy;
        } else if (du < dw) {
          const g = Math.sign(h.u);
          R.n.set(h.c * g, 0, h.s * g);
          R.pen = du;
        } else {
          const g = Math.sign(h.v);
          R.n.set(-h.s * g, 0, h.c * g);
          R.pen = dw;
        }
        return !0;
      }
      Bd.fine = 1;
      Bd.smash(h.b, p);
      Bd.fine = 0;
      w = Bd.where(p.x, p.y, p.z);
      if (!w) return !1;
    }
    const B = w.B,
      c = w.c;
    dv.copy(b.w).cross(R.r.copy(p).sub(b.p)).add(b.v);
    const sp = dv.length();
    if (sp > 5) {
      let got = 0;
      b.inb = Wr.t;
      if (B.cs[c] === 1 && ((B.hou && hc.big) || B.st > 6.5 || !Bd.open(B, c))) {
        const n = B.id[c],
          f = 0.35 + Math.random() * 0.35;
        got = MS[n] * (B.hou ? 0.22 : 1);
        Bd.free(
          n,
          dv.x * f + rn() * sp * 0.18,
          dv.y * f + Math.random() * sp * 0.12,
          dv.z * f + rn() * sp * 0.18,
          1.5,
          { sp: sp * 0.15, lite: !1 },
        );
      } else got = knock(B, c, p, b.hull ? 2.5 : b.wing ? 1.5 : 2, dv, sp);
      if (!got) return !1;
      around(B, c);
      if (sp > 20) near1(B, p, dv, sp);
      B.chk = 1;
      Fw.push(B, p, dv, got);
      /* a heavy, fast blow: the part above the hole is shoved the way the aircraft flew and goes over on that side (lean) */
      if (sp > 55 && !B.hou && B.y0 + B.h - p.y > 7) {
        const l = (B.ln ??= { t: 0.32, x: 0, z: 0, y: 0, m: 0, n: 0 });
        if (!l.done) {
          l.x += dv.x * got;
          l.z += dv.z * got;
          l.y += p.y * got;
          l.m += got;
          l.n++;
          Bd.lean.add(B);
        }
      }
      B.hitV = Math.max(B.hitV || 0, sp);
      /* the momentum of what is carried along comes out of the whole aircraft behind this point: a jumbo at speed goes in one side and out of the other */
      const M = Wr.asm(b),
        lo = clamp((22 - sp) / 16, 0, 1),
        tall = clamp((B.y0 - GY + B.h - 22) / 50, 0.09, 1),
        all = Math.min(0.04, (0.23 * tall * got) / M),
        own = mix(Math.min(0.05, (0.08 * tall * got) / b.m), Math.min(0.3, (0.35 * got) / (got + b.m)), lo);
      for (const q of Wr.B) if (q.on && q.as === b.as) q.v.addScaledVector(dv, -all);
      b.v.addScaledVector(dv, -own);
      const k = 0.0035 * Math.min(1, got / 4000);
      b.w.x += rn() * sp * k;
      b.w.y += rn() * sp * k;
      b.w.z += rn() * sp * k;
      if (b.hull && !b.pul) {
        const t = R.r.set(0, 0, 1).applyQuaternion(b.q).dot(dv) / sp,
          g = Math.min(0.16, (sp * sp * got * 4.6e-10) / Math.max(0.4, b.L * 0.25));
        if (Math.abs(t) > 0.5) b.cr = (t < 0 ? 1 : -1) * Math.min(0.99, Math.abs(b.cr) + g);
        b.tear = Math.min(0.5, b.tear + g * 0.7);
        for (const j of Wr.J)
          if (j.on && j.cut && (j.a === b || j.b === b))
            j.d += g * (j.wk ?? (j.wk = Math.random() < 0.4 ? 0.55 : 0.12));
        R.n.copy(dv).negate().normalize();
        Wr.ev('crush', p.clone(), dv.clone().multiplyScalar(0.6), b, g * b.L * 1.7, R.n);
        if (Math.abs(b.cr) > 0.95) {
          R.pulp = !0;
          R.v.copy(dv);
        }
      } else {
        b.tear = Math.min(0.6, b.tear + sp * got * 3.4e-7);
        if (b.wing) b.u.uC2.value.w = Math.min(1, b.u.uC2.value.w + 0.12);
        if (Math.random() < 0.35) Sh.skin(p, dv.clone().multiplyScalar(0.5), 2, 9, 1);
        if (b.fuel0 > 0 && b.leak === 0) {
          b.leak = 1e-3;
          b.lp = p.clone();
        }
      }
      if (G.t - glT > 0.05) {
        glT = G.t;
        Snd.at('crunch', p, G.cam.position, 0.7, 0.5 + Math.random() * 0.5);
        Bl.shake = Math.max(Bl.shake || 0, 0.45);
      }
      return !1;
    }
    /* slow: it comes to rest on a floor or against the block */
    if (B.cs[c] === 2) {
      const fy = flr(B, c, p.y);
      if (p.y < fy) {
        R.n.set(0, 1, 0);
        R.pen = Math.min(0.6, fy - p.y);
        return !0;
      }
      return !1;
    }
    const n = B.id[c],
      dx = p.x - X[n * 3],
      dz = p.z - X[n * 3 + 2],
      cu = B.c * dx + B.s * dz,
      cv = -B.s * dx + B.c * dz,
      cy = p.y - X[n * 3 + 1],
      eu = H[n * 3] - Math.abs(cu),
      ev = H[n * 3 + 2] - Math.abs(cv),
      ey = H[n * 3 + 1] - Math.abs(cy);
    if (ey < Math.min(eu, ev)) {
      R.n.set(0, Math.sign(cy) || 1, 0);
      R.pen = ey;
    } else if (eu < ev) {
      const g = Math.sign(cu) || 1;
      R.n.set(B.c * g, 0, B.s * g);
      R.pen = eu;
    } else {
      const g = Math.sign(cv) || 1;
      R.n.set(-B.s * g, 0, B.c * g);
      R.pen = ev;
    }
    R.pen = Math.min(R.pen, 1);
    return !0;
  };
  /* top of the floor slab a point in an opened cell stands on */
  const flr = (B, c, y) => {
    const j = (c / (B.nx * B.nz)) | 0,
      E = B.el.get(c);
    if (!E || (j === 0 && B.y0 < GY + 1)) return j === 0 ? B.y0 : -99;
    const h = y + 0.35 - B.y0 - B.ys[j],
      k = Math.max(0, Math.floor(h / B.fh));
    return B.y0 + B.ys[j] + k * B.fh + 0.3;
  };
  /* in an opened cell: is the slab whose upper side is at y still there under x, z? m: how far beyond its edge still counts */
  const bed = (B, c, x, y, z, m) => {
    if (c < B.nx * B.nz && B.y0 < GY + 1 && y < B.y0 + 0.5) return !0;
    const E = B.el.get(c);
    if (!E) return !1;
    const L = E.e;
    for (let i = 0; i < L.length; i++) {
      const n = L[i],
        o = n * 3;
      if (ST[n] !== 1 || (TY[n] !== 2 && TY[n] !== 3) || Math.abs(X[o + 1] + H[o + 1] - y) > 0.5) continue;
      const dx = x - X[o],
        dz = z - X[o + 2];
      if (Math.abs(B.c * dx + B.s * dz) < H[o] + m && Math.abs(B.c * dz - B.s * dx) < H[o + 2] + m) return !0;
    }
    return !1;
  };
  /* top of the standing piece that actually supports a point at
     height y, or -99: an opened cell (cs=2) is mostly air, so
     Bd.where answering for its volume held shards up after the
     floor slab under them was smashed -- the cell stays cs=2
     until shed/grind. Whole cells answer their cell top; opened
     cells answer only a standing piece (slab/roof/column/
     partition/wall) whose top is near y and whose footprint
     holds the point. */
  Bd.supportTop = (x, y, z) => {
    const w = Bd.where(x, y - 0.2, z);
    if (!w) return -99;
    const { B, c } = w;
    if (B.cs[c] !== 2) return B.y0 + B.ys[((c / (B.nx * B.nz)) | 0) + 1];
    const E = B.el.get(c);
    if (!E) return -99;
    const dx = x - B.x,
      dz = z - B.z,
      u = B.c * dx + B.s * dz,
      v = -B.s * dx + B.c * dz;
    let best = -99;
    for (const n of E.e) {
      if (ST[n] !== 1 || TY[n] < 2) continue;
      const o = n * 3,
        top = X[o + 1] + H[o + 1];
      if (top > y + 0.6 || top < y - 1.25 || top <= best) continue;
      const pdx = X[o] - B.x,
        pdz = X[o + 2] - B.z;
      if (Math.abs(u - (B.c * pdx + B.s * pdz)) <= H[o] + 0.2 && Math.abs(v - (-B.s * pdx + B.c * pdz)) <= H[o + 2] + 0.2)
        best = top;
    }
    /* a settled piece (ST=3) lying in the opened cell is support
       too: it left E.e when it loosened, so shards resting on a
       fallen slab were woken, fell back to the same storey floor
       Bd.floor answers by arithmetic, rested, and were woken again
       -- a jitter loop. B.rs lists settled pieces inside this
       building; only scanned when no standing piece already
       supports the point. Footprint in the piece's own frame
       (inverse quaternion, then inverse building yaw, as split()
       composes them); top is the tilted top plane at the point. */
    if (best < y - 1.25 && B.rs)
      for (const n of B.rs) {
        if (ST[n] !== 3 || TY[n] < 2) continue;
        const o = n * 3,
          dx = x - X[o],
          dy = y - X[o + 1],
          dz = z - X[o + 2],
          rr = H[o] + H[o + 1] + H[o + 2] + 1.3;
        if (dx > rr || dx < -rr || dy > rr || dy < -rr || dz > rr || dz < -rr) continue;
        const qo = n * 4,
          qx = -Q[qo],
          qy = -Q[qo + 1],
          qz = -Q[qo + 2],
          qw = Q[qo + 3],
          tx = 2 * (qy * dz - qz * dy),
          ty = 2 * (qz * dx - qx * dz),
          tz = 2 * (qx * dy - qy * dx),
          ux = dx + qw * tx + (qy * tz - qz * ty),
          uy = dy + qw * ty + (qz * tx - qx * tz),
          uz = dz + qw * tz + (qx * ty - qy * tx),
          lx = B.c * ux + B.s * uz,
          lz = -B.s * ux + B.c * uz;
        if (Math.abs(lx) > H[o] + 0.2 || Math.abs(lz) > H[o + 2] + 0.2) continue;
        const top = y - (uy - H[o + 1]);
        if (top <= y + 0.6 && top >= y - 1.25 && top > best) best = top;
      }
    return best;
  };
  Bd.floor = (x, y, z) => {
    const w = Bd.where(x, y, z);
    if (!w) return -99;
    const { B, c } = w;
    if (B.cs[c] !== 2) return B.y0 + B.ys[((c / (B.nx * B.nz)) | 0) + 1];
    const f = flr(B, c, y);
    return f > -9 && bed(B, c, x, f, z, 0.1) ? f : -99;
  };
  /* does something of a broken building carry what lies at x, z on the height y? */
  Bd.holds = (x, y, z, m = 0.4) => {
    const w = Bd.where(x, y - 0.2, z);
    return !!w && (w.B.cs[w.c] !== 2 || bed(w.B, w.c, x, y, z, m));
  };
  /* a single flying object hits a building at p. e: how much it can break, r: how far around */
  Bd.poke = (p, v, sp, r = 1.3, big = 0) => {
    let w = Bd.where(p.x, p.y, p.z);
    if (!w) {
      const h = City.hit(p.x, p.y, p.z);
      if (!h || !h.b[7] || h.b[7] === City.px || Bd.L.length >= LIM) return 0;
      Bd.smash(h.b, p);
      w = Bd.where(p.x, p.y, p.z);
      if (!w) return 0;
    }
    const { B, c } = w;
    B.chk = 1;
    if (B.cs[c] === 1) {
      if (B.st > 6.5 || big || !Bd.open(B, c)) {
        const n = B.id[c],
          m = MS[n];
        Bd.free(n, v.x * 0.35, v.y * 0.3, v.z * 0.35, 1, { sp: sp * 0.15, lite: !0 });
        return m;
      }
    }
    return knock(B, c, p, r, v, sp, 0.2, 0.35);
  };
  /* ---------- does it still stand? ---------- */
  const sup = [];
  const alive = (B, c) => {
    const s = B.cs[c];
    if (s !== 2) return s;
    const E = B.el.get(c);
    return E && E.e.length > E.n0 * 0.44 ? 1 : 0;
  };
  const check = (B) => {
    B.chk = 0;
    if (Fw.can(B)) {
      if (!B.left) return;
      for (let c = 0; c < B.cs.length; c++) if (B.cs[c] === 2 && !alive(B, c)) shed(B, c);
      let k = B.left;
      for (const E of B.el.values()) k += E.e.length * 1e-4;
      if (k !== B.wl) {
        B.wl = k;
        if (B.left < B.n0 || B.F) Fw.touch(B);
      }
      return;
    }
    if (B.nosup) {
      B.nosup = 0;
      fall(B, 0, sv0.u * 2, sv0.v * 2);
      return;
    }
    const { nx, ny, nz, cs } = B,
      N = nx * nz;
    if (!B.left) return;
    let below = null;
    const loose = [];
    const base = B.on ? B.on.left > 0 && Bd.top0(B.on, B.x, B.z) >= B.y0 - 2.5 : !0,
      mc = mCell(B, 0) / (B.ys[1] - B.ys[0]);
    for (let j = 0; j < ny; j++) {
      const s = sup[j] || (sup[j] = new Uint8Array(4096));
      s.fill(0, 0, N);
      for (let i = 0; i < N; i++) {
        const c = j * N + i;
        if (!cs[c]) continue;
        if (!alive(B, c)) {
          shed(B, c);
          continue;
        }
        if (j === 0 ? base : below[i]) s[i] = 9;
      }
      for (let t = 0; t < 2; t++)
        for (let l = 0; l < nz; l++)
          for (let i = 0; i < nx; i++) {
            const q = l * nx + i;
            if (!cs[j * N + q] || s[q]) continue;
            const a = i > 0 ? s[q - 1] : 0,
              b = i < nx - 1 ? s[q + 1] : 0,
              c = l > 0 ? s[q - nx] : 0,
              d = l < nz - 1 ? s[q + nx] : 0,
              m = Math.max(a, b, c, d);
            if (m > 7 - t) s[q] = m - 1;
          }
      let ok = 0;
      const l0 = loose.length;
      for (let i = 0; i < N; i++)
        if (cs[j * N + i]) {
          if (s[i]) ok++;
          else loose.push(j * N + i);
        }
      /* too little left to carry what is above */
      if (j < ny - 1 && ok < N) {
        let up = 0;
        for (let k = j + 1; k < ny; k++) {
          let a = 0;
          for (let i = 0; i < N; i++) if (cs[k * N + i]) a++;
          up += a * mc * (B.ys[k + 1] - B.ys[k]);
        }
        let cu = 0,
          cv = 0,
          k = 0;
        for (let i = 0; i < N; i++)
          if (s[i] && cs[j * N + i]) {
            cu += ((i % nx) + 0.5) / nx - 0.5;
            cv += (((i / nx) | 0) + 0.5) / nz - 0.5;
            k++;
          }
        if (k) {
          cu /= k;
          cv /= k;
        }
        const need = (0.32 + 0.34 * Math.min(1, up / (N * mc * B.fh * 14))) * (B.tp === 2 ? 0.62 : 1);
        if (ok / N < need && up > 0 && !B.falls.some((f) => !f.done)) {
          const tie = ties(B, B.y0 + B.ys[j + 1]);
          if (tie && tie.r > (B.tp === 2 ? 0.3 : 0.45)) {
            /* its neighbours still hold it */ loose.length = l0;
            s.fill(9, 0, N);
            below = s;
            continue;
          }
          fall(B, j + 1, cu * 2, cv * 2, tie);
          return;
        }
      }
      below = s;
    }
    if (loose.length >= 4) group(B, loose, null);
    else for (const c of loose) shed(B, c);
  };
  /* nothing stays in the sky. From what stands on the ground, or on a part of the tower that still stands, one can walk from room to room; what one cannot reach that way has no reason to be up there.
     Seen twice, it comes down: a few rooms in pieces, more of them as the top of a tower */
  const reach1 = new Uint8Array(24000),
    way = [];
  const stray = (B) => {
    const F = B.F;
    if (!B.left || B.hou || (F && F.up && (F.fall || F.sp > 0.05 || F.tp)) || B.falls.some((f) => !f.done)) return void (B.sy = 0);
    const { nx, ny, nz, cs } = B,
      N = nx * nz,
      T = N * ny;
    if (T > reach1.length) return;
    reach1.fill(0, 0, T);
    way.length = 0;
    if (!B.on || (B.on.left > 0 && Bd.top0(B.on, B.x, B.z) >= B.y0 - 2.5)) for (let i = 0; i < N; i++) if (cs[i]) (reach1[i] = 1), way.push(i);
    let k = way.length;
    const go = (c) => {
      if (cs[c] && !reach1[c]) (reach1[c] = 1), way.push(c), k++;
    };
    while (way.length) {
      const c = way.pop(),
        i = c % N,
        u = i % nx;
      if (u) go(c - 1);
      if (u < nx - 1) go(c + 1);
      if (i >= nx) go(c - nx);
      if (i < N - nx) go(c + nx);
      if (c >= N) go(c - N);
      if (c < T - N) go(c + N);
    }
    if (k >= B.left) return void (B.sy = 0);
    if ((B.sy = (B.sy || 0) + 1) < 2) return;
    const lost = B.left - k;
    let lo = -1,
      n = 0;
    for (let c = 0; c < T && lo < 0; c++) if (cs[c] && !reach1[c]) lo = c;
    if (lo < 0) return;
    if (lost > 60 && B.sy < 5 && Fw.can(B)) return void Fw.fell(B, B.y0 + B.ys[(lo / N) | 0] + 0.5, rn(), rn(), 0.66, 1.5);
    for (let c = lo; c < T && n < 45; c++)
      if (cs[c] && !reach1[c]) {
        shed(B, c);
        n++;
      }
  };
  Bd.stray = stray;
  /* a set of cells moves as one rigid piece from now on */
  const group = (B, cells, ln, sib) => {
    const L = [],
      rid = [],
      was = new Set();
    let m = 0,
      x = 0,
      y = 0,
      z = 0,
      lo = 1e9;
    const take = (n) => {
      const q = MS[n];
      L.push(n);
      m += q;
      x += X[n * 3] * q;
      y += X[n * 3 + 1] * q;
      z += X[n * 3 + 2] * q;
      lo = Math.min(lo, X[n * 3 + 1] - H[n * 3 + 1]);
    };
    const grab = (T, c) => {
      if (T.cs[c] === 1) take(T.id[c]);
      else if (T.cs[c] === 2) {
        const E = T.el.get(c);
        for (const n of E.e) if (ST[n] === 1) take(n);
        for (let i = 0; i < E.it.length; i += 2) {
          const b = E.it[i + 1];
          if (b.own !== T || b.z0 !== 3) continue;
          b.z0 = 5;
          b.own = rid;
          rid.push(E.it[i], b);
        }
        E.it.length = 0;
        T.el.delete(c);
      }
      was.add(T);
      T.cs[c] = 0;
      T.id[c] = -1;
      T.left--;
    };
    for (const c of cells) if (B.cs[c]) grab(B, c);
    if (sib)
      for (const [T, cs] of sib) {
        for (const c of cs) if (T.cs[c]) grab(T, c);
        T.fell = 1;
        wake(T);
      }
    if (ln) {
      const up2 = [B, ...(sib || []).map((q) => q[0])];
      while (up2.length) {
        const P = up2.pop();
        for (const T of B.grp?.length > 1 ? B.grp : Bd.L)
          if (T.on === P && T !== B) {
            up2.push(T);
            if (T.left) for (let c = 0; c < T.cs.length; c++) if (T.cs[c]) grab(T, c);
          }
      }
    }
    for (const T of was) Sh.ride(T, lo, rid);
    wake(B);
    if (!L.length) {
      Sh.drop(rid, t0.set(0, -0.5, 0));
      return;
    }
    const F = {
      rid,
      B,
      L,
      m,
      c: V3(x / m, y / m, z / m),
      v: V3(0, -0.1, 0),
      q: new THREE.Quaternion(),
      w: V3(),
      rel: new Float32Array(L.length * 3),
      t: 0,
      h: lo,
      ht: Math.max(8, (y / m - lo) * 2),
      k: 0,
    };
    F.p = F.c.clone();
    L.forEach((n, i) => {
      F.rel[i * 3] = X[n * 3] - F.c.x;
      F.rel[i * 3 + 1] = X[n * 3 + 1] - F.c.y;
      F.rel[i * 3 + 2] = X[n * 3 + 2] - F.c.z;
      if (ST[n] === 1) Bd.stand--;
      ST[n] = 4;
      const o = OWN[n];
      if (o) o[1] = -1;
    });
    /* it leans away from whatever it was still hanging on to */ if (ln) {
      F.lean = ln[0];
      F.arm = ln[1];
      F.slow = 1;
      /* it groans before it goes */ const big = clamp(L.length / 220, 0.25, 1),
        tp = B.tp;
      F.hold = B.hou ? 0 : (tp === 3 ? 7 + Math.random() * 14 : 1.1 + Math.random() * 2.6) * big;
      F.sag = 0.25 + 0.9 * big * Math.random();
      F.tlt = (0.012 + 0.04 * Math.random()) * (tp === 1 ? 0.35 : 1);
      F.fy = lo;
      F.R = Math.hypot(B.w, B.d) / 2;
      F.arm *= tp === 1 ? 0.22 : 1.15;
      F.cut = 0.36 + 0.3 * Math.random();
    } else {
      const d = V3(F.c.x - B.x, 0, F.c.z - B.z),
        l = d.length();
      if (l < 0.6) d.set(rn(), 0, rn());
      F.lean = d.normalize();
      F.arm = clamp(l / (Math.min(B.w, B.d) * 0.5), 0.14, 0.8);
    }
    if (!(F.hold > 0)) Sh.drop(rid, F.v);
    B.falls.push(F);
    B.fell = 1;
    Bd.dirty = 1;
    Snd.at(ln ? 'rubble' : 'tear', F.p, G.cam.position, ln ? 1.3 : 0.9, ln ? 0.8 + Math.random() * 0.3 : 0.6);
    return F;
  };
  /* the part above a failed storey sags first, then leans towards the side that gave way and comes down */
  /* a tower built of several shafts stands or falls as one: weigh what still carries at this height across all of them */
  const ties = (B, y) => {
    if (B.hou || B.grp.length < 2) return null;
    let A0 = 0,
      A1 = 0;
    const cs = V3(),
      cc = V3(),
      sib = [];
    const lay1 = (T) => {
      const M = T.nx * T.nz,
        k = layer(T, y - 1 - T.y0),
        ar = T.su * T.sv;
      if (k < 0) return;
      for (let q = 0; q < M; q++) {
        mid(T, k * M + q, t0);
        A0 += ar;
        cc.addScaledVector(t0, ar);
        if (T.cs[k * M + q] && alive(T, k * M + q)) {
          A1 += ar;
          cs.addScaledVector(t0, ar);
        }
      }
    };
    for (const T of B.grp) {
      if (T === B || !T.left || T.hou || T.y0 + T.h < y + 3 || T.y0 > y - 1 || T.falls.some((f) => !f.done)) continue;
      const dx = T.x - B.x,
        dz = T.z - B.z,
        r = Math.max(T.w, T.d) / 2 + 1.6;
      if (Math.abs(B.c * dx + B.s * dz) > B.w / 2 + r || Math.abs(-B.s * dx + B.c * dz) > B.d / 2 + r) continue;
      lay1(T);
      const M = T.nx * T.nz,
        q = [];
      for (let c = 0; c < T.ny * M; c++) if (T.cs[c] && T.y0 + T.ys[(c / M) | 0] >= y - 2) q.push(c);
      if (q.length) sib.push([T, q]);
    }
    if (!sib.length) return null;
    lay1(B);
    if (A0 <= 0) return null;
    const ld = cc.divideScalar(A0);
    if (A1 > 0) ld.sub(cs.divideScalar(A1)).setY(0);
    else ld.set(0, 0, 0);
    return { r: A1 / A0, sib, ld, l: ld.length() };
  };
  const fall = (B, j0, cu, cv, tie) => {
    const N = B.nx * B.nz,
      L = [];
    for (let c = j0 * N; c < B.ny * N; c++) if (B.cs[c]) L.push(c);
    if (L.length < 3 && !tie) {
      for (const c of L) shed(B, c);
      return;
    }
    let lu = -cu,
      lv = -cv;
    const a = Math.hypot(lu, lv);
    if (a < 0.08) {
      const r = Math.random() * TAU;
      lu = Math.cos(r) * 0.15;
      lv = Math.sin(r) * 0.15;
    }
    let ld = V3(B.c * lu - B.s * lv, 0, B.s * lu + B.c * lv),
      arm = clamp(a, 0.1, 0.7);
    if (tie) {
      arm = clamp((tie.l / Math.max(B.w, B.d)) * 2.4, 0.12, 0.75);
      if (tie.l > 0.4) ld = tie.ld;
    }
    group(B, L, [ld.normalize(), arm], tie?.sib);
  };
  const outw = (B, x, z, e, o) => {
    const dx = x - B.x,
      dz = z - B.z,
      l = Math.hypot(dx, dz) || 1;
    return o.set(
      (dx / l) * e * (0.4 + Math.random()) + rn() * 3,
      Math.random() * 2,
      (dz / l) * e * (0.4 + Math.random()) + rn() * 3,
    );
  };
  /* one storey is crushed by the mass above; when a third of it has gone the rest cannot hold */
  const crush = (B, c, vy, vx, vz) => {
    const N = B.nx * B.nz,
      j = (c / N) | 0,
      e = Math.min(4, Math.max(0, -vy * 0.35)), /* crushed storey goes down, not out */
      go = (k) => {
        mid(B, k, t1);
        outw(B, t1.x, t1.z, e * (0.5 + Math.hypot(t1.x - B.x, t1.z - B.z) / Math.hypot(B.w, B.d)), t1);
        shed(B, k, t1.x + vx * 0.4, Math.max(-16, Math.min(vy, 0) * 0.8), t1.z + vz * 0.4, 2 + e * 0.2);
      };
    const h = B.hj || (B.hj = new Uint16Array(B.ny)),
      ht = B.hjT || (B.hjT = new Float64Array(B.ny));
    /* per-storey crush count; only cells actually present count. It is forgotten after 6 s of peace: after one second a storey that was ground
       down slowly never reached a third and a few of its rooms were left hanging in the air */
    if (G.t - ht[j] > 6) h[j] = 0;
    ht[j] = G.t;
    if (B.cs[c] === 1 || B.cs[c] === 2) h[j]++;
    go(c);
    if (h[j] > N * 0.3) {
      h[j] = 0;
      for (let k = j * N; k < (j + 1) * N; k++) if (B.cs[k]) go(k);
    }
    B.fell = 1;
  };
  const pin = (F) => {
    for (let i = 0; i < F.L.length; i++) {
      const n = F.L[i];
      if (ST[n] !== 4) continue;
      const o = n * 3,
        q = n * 4;
      t0.set(F.rel[i * 3], F.rel[i * 3 + 1], F.rel[i * 3 + 2])
        .applyQuaternion(F.q)
        .add(F.p);
      MK[n >> 6] |= 2;
      X[o] = t0.x;
      X[o + 1] = t0.y;
      X[o + 2] = t0.z;
      Q[q] = F.q.x;
      Q[q + 1] = F.q.y;
      Q[q + 2] = F.q.z;
      Q[q + 3] = F.q.w;
    }
  };
  /* the upper part breaks in two on the way down, as tall things do when they turn */
  const snapF = (F) => {
    const ys = [];
    for (let i = 0; i < F.L.length; i++) if (ST[F.L[i]] === 4) ys.push(F.rel[i * 3 + 1]);
    if (ys.length < 50) return;
    ys.sort((a, b) => a - b);
    const yc = ys[(ys.length * F.cut) | 0],
      A = [],
      C = [],
      ra = [],
      rc = [];
    let ma = 0,
      mc2 = 0;
    const ca = V3(),
      cb = V3();
    for (let i = 0; i < F.L.length; i++) {
      const n = F.L[i];
      if (ST[n] !== 4) continue;
      const y = F.rel[i * 3 + 1],
        m = MS[n],
        up = y > yc;
      (up ? C : A).push(n);
      (up ? rc : ra).push(F.rel[i * 3], y, F.rel[i * 3 + 2]);
      t0.set(F.rel[i * 3], y, F.rel[i * 3 + 2]);
      if (up) {
        mc2 += m;
        cb.addScaledVector(t0, m);
      } else {
        ma += m;
        ca.addScaledVector(t0, m);
      }
    }
    if (A.length < 20 || C.length < 20) return;
    ca.divideScalar(ma);
    cb.divideScalar(mc2);
    const mk = (L, r, c, m, k) => {
      for (let i = 0; i < L.length; i++) {
        r[i * 3] -= c.x;
        r[i * 3 + 1] -= c.y;
        r[i * 3 + 2] -= c.z;
      }
      const o = c.clone().applyQuaternion(F.q);
      return {
        ...F,
        L,
        rel: new Float32Array(r),
        m,
        c: F.c.clone().add(c),
        p: F.p.clone().add(o),
        v: F.v.clone().add(t1.copy(F.w).cross(o)),
        q: F.q.clone(),
        w: F.w.clone().multiplyScalar(k),
        lean: F.lean.clone(),
        ht: Math.max(8, F.ht * (L === C ? 1 - F.cut : F.cut)),
        spl: 1,
        slow: 0,
        hold: 0,
        sn: 0,
      };
    };
    const up = mk(C, rc, cb, mc2, 0.5),
      dn = mk(A, ra, ca, ma, 1.12);
    up.arm *= 0.55;
    F.done = !0;
    F.L = [];
    F.B.falls.push(dn, up);
    const p = t0.copy(cb).setY(yc).applyQuaternion(F.q).add(F.p).clone();
    Sh.rubble(p, F.v, 60, 12, 1.4, { r: F.R * 0.8 });
    Sh.bits('bar', p, F.v, 16, 9, { r: F.R * 0.7 });
    Sh.bits('glass', p, F.v, 40, 10, { r: F.R * 0.8, s: 0.4 });
    Snd.at('tear', p, G.cam.position, 1.2, 0.45);
    Snd.at('rubble', p, G.cam.position, 1, 0.7);
  };
  /* before it lets go: slow sag, popping windows, columns failing one by one */
  const groan = (F, dt) => {
    const B = F.B,
      k = F.t / F.hold,
      e = k * k * (0.35 + 0.65 * k);
    F.p.copy(F.c);
    F.p.y -= F.sag * e;
    ax.set(F.lean.z, 0, -F.lean.x).normalize();
    F.q.setFromAxisAngle(ax, F.tlt * e + Math.sin(F.t * 5.3) * 0.0006 * k);
    /* turn about the foot, not the middle */ t0.set(0, F.c.y - F.fy, 0);
    F.p.sub(t1.copy(t0).applyQuaternion(F.q).sub(t0).multiplyScalar(-1));
    F.gn = (F.gn || 0) - dt;
    if (F.gn < 0) {
      F.gn = (0.34 - 0.26 * k) * (0.5 + Math.random());
      const lng = Math.random() < B.w / (B.w + B.d),
        sg = Math.random() < 0.5 ? -1 : 1,
        u = lng ? rn() * B.w : sg * (B.w * 0.5 + 0.3),
        w = lng ? sg * (B.d * 0.5 + 0.3) : rn() * B.d,
        nu = lng ? 0 : sg,
        nw = lng ? sg : 0,
        x = B.x + B.c * u - B.s * w,
        z = B.z + B.s * u + B.c * w,
        p = { x, y: F.fy + Math.random() * Math.min(F.ht, B.h) * 0.7, z },
        v = { x: (B.c * nu - B.s * nw) * 5, y: -1, z: (B.s * nu + B.c * nw) * 5 };
      Sh.bits('glass', p, v, (4 + 10 * k) | 0, 3 + 4 * k, { r: 3, s: 0.34 });
      Sh.rubble(p, v, (2 + 6 * k) | 0, 3, 0.5, { r: 3 });
      if (Math.random() < 0.5)
        Fx.emit({
          p: V3(x, p.y, z),
          v: V3(v.x * 0.8, -1, v.z * 0.8),
          s: 2.4,
          gs: 4,
          type: 0,
          life: 3,
          a: 0.4,
          c: [0.5, 0.475, 0.43],
          drag: 1.2,
        });
      if (Math.random() < 0.35 + 0.5 * k) {
        const n = F.L[(Math.random() * F.L.length) | 0];
        if (ST[n] === 4 && X[n * 3 + 1] < F.fy + 9) {
          const P = Bd.at.iP.array;
          if (P[n * 4 + 3] < 0.5) crack(n);
          P[n * 4 + 3] = Math.max(P[n * 4 + 3], 0.5 + 0.5 * Math.random());
          MK[n >> 6] |= 2;
          Bd.fresh = 1;
        }
      }
      if (Math.random() < 0.4)
        Snd.at(
          Math.random() < 0.5 ? 'tear' : 'crunch',
          V3(x, p.y, z),
          G.cam.position,
          0.3 + 0.5 * k,
          0.34 + Math.random() * 0.3,
        );
    }
  };
  const fallStep = (F, dt) => {
    const B = F.B;
    /* it rides on a body of fall.js */
    if (F.rd) return;
    F.t += dt;
    if (F.hold > 0) {
      if (F.t < F.hold) {
        groan(F, dt);
        pin(F);
        return;
      }
      F.t = 0.02;
      F.hold = 0;
      Sh.drop(F.rid, F.v);
      F.w.set(F.lean.z, 0, -F.lean.x).normalize().multiplyScalar(0.02);
      Snd.at('rubble', F.p, G.cam.position, 1.3, 0.6);
      Snd.at('tear', F.p, G.cam.position, 1.1, 0.5);
    }
    const tilt = 1 - t0.set(0, 1, 0).applyQuaternion(F.q).y,
      lo2 = tilt > 0.06,
      ease = F.slow ? Math.min(1, 0.03 + F.t * F.t * 0.55) : 1; /* pivot giving way, for turning only */
    if (!F.spl && !B.hou && F.L.length > 90 && tilt > 0.012 + 0.06 * F.cut && F.t > 0.6) {
      snapF(F);
      if (F.done) return;
    }
    /* slow release: what it still hangs on carries it at first, so the weight begins at almost nothing (as before) and is all there after
       about 6 degrees of turning or 1.3 seconds (idea by Muse; begun at a third of its weight it dropped 2.6 m in the first second before it turned at all) */
    const free = F.slow && !lo2 ? Math.max(ease, ss(0.012, 0.105, Math.acos(clamp(1 - tilt, -1, 1)))) : 1;
    F.v.y -= 9.81 * dt * (F.slow ? free * (lo2 ? 1 : 0.72 + 0.28 * free) : lo2 ? 1 : 0.72);
    ax.set(F.lean.z, 0, -F.lean.x).normalize();
    if (!lo2 || tilt < 0.6)
      F.w.addScaledVector(
        ax,
        ((dt * F.arm * 9.81) / Math.max(F.ht * 0.62, 9)) * (lo2 ? 1.1 : 0.75) * Math.max(ease, 0.12),
      );
    if (lo2) F.v.addScaledVector(F.lean, dt * 2.2 * F.arm);
    F.p.addScaledVector(F.v, dt);
    const wl = F.w.length();
    if (wl > 1e-5) F.q.premultiply(q0.setFromAxisAngle(ax.copy(F.w).divideScalar(wl), wl * dt)).normalize();
    let hit = 0,
      al = 0;
    const f8 = (F.t * 60) | 0;
    for (let i = 0; i < F.L.length; i++) {
      const n = F.L[i];
      if (ST[n] !== 4) continue;
      al++;
      const o = n * 3,
        q = n * 4,
        ty = TY[n];
      t0.set(F.rel[i * 3], F.rel[i * 3 + 1], F.rel[i * 3 + 2])
        .applyQuaternion(F.q)
        .add(F.p);
      MK[n >> 6] |= 2;
      X[o] = t0.x;
      X[o + 1] = t0.y;
      X[o + 2] = t0.z;
      Q[q] = F.q.x;
      Q[q + 1] = F.q.y;
      Q[q + 2] = F.q.z;
      Q[q + 3] = F.q.w;
      const lo = t0.y - H[o + 1] * 0.9,
        g = Math.max(Sh.floor(t0.x, t0.z), Bd.pile(t0.x, t0.z));
      let lose = lo < g;
      if (!lose && (ty === 0 || ty === 2 || ty === 3) && (i + f8) % 2 === 0) {
        const w = Bd.where(t0.x, lo, t0.z);
        if (w) {
          const T = w.B;
          crush(T, w.c, F.v.y, F.v.x, F.v.z);
          hit++;
          const k = Math.min(0.12, (mCell(T, w.c) / (F.m + 1)) * 0.6);
          F.v.multiplyScalar(1 - k);
          F.w.multiplyScalar(1 - k * 0.6);
          lose = Math.random() < 0.3;
        } else if ((i + f8) % 6 === 0) {
          const h = City.hit(t0.x, lo, t0.z);
          if (h && h.b[7] && h.b[7] !== City.px) {
            lose = !0;
            if (Bd.L.length < LIM) {
              const T = Bd.smash(h.b, t0);
              if (T) T.chk = 1;
            } else F.v.multiplyScalar(0.97);
          }
        }
      }
      if (lose) {
        hit++;
        t1.set(F.rel[i * 3], F.rel[i * 3 + 1], F.rel[i * 3 + 2]).applyQuaternion(F.q);
        t0.copy(F.w).cross(t1).add(F.v);
        const r = Math.hypot(t1.x, t1.z) || 1,
          e = Math.min(20, 2 - F.v.y * 0.42);
        Bd.free(
          n,
          t0.x * 0.45 + (t1.x / r) * e * (0.3 + Math.random()) + rn() * 3,
          t0.y * 0.25 + Math.random() * 2,
          t0.z * 0.45 + (t1.z / r) * e * (0.3 + Math.random()) + rn() * 3,
          0.8,
          { sp: 2 + e * 0.25, lite: !0, quiet: 1 },
        );
        const k = 0.35 / Math.max(8, F.L.length * 0.3);
        F.v.multiplyScalar(1 - k);
        F.w.multiplyScalar(1 - k);
      }
    }
    /* cladding and glass come off all over while it moves */ F.rn = (F.rn || 0) - dt;
    if (F.rn < 0 && al > 20) {
      const v = Math.min(1, F.v.length() / 16 + F.w.length() * 0.8);
      F.rn = 0.05 + 0.12 * (1 - v);
      for (let q = 0; q < 3; q++) {
        const n = F.L[(Math.random() * F.L.length) | 0];
        if (ST[n] !== 4) continue;
        const o = n * 3;
        t1.set(X[o] - F.p.x, 0, X[o + 2] - F.p.z);
        const l = t1.length();
        if (l < F.R * 0.42) continue;
        const p = { x: X[o] + (t1.x / l) * 2, y: X[o + 1], z: X[o + 2] + (t1.z / l) * 2 },
          w = { x: F.v.x * 0.7 + (t1.x / l) * 4, y: F.v.y * 0.5, z: F.v.z * 0.7 + (t1.z / l) * 4 };
        Sh.bits('glass', p, w, (2 + 7 * v) | 0, 4, { r: 3, s: 0.4 });
        Sh.rubble(p, w, (1 + 4 * v) | 0, 4, 0.7, { r: 3 });
        if (v > 0.25 && Math.random() < 0.5)
          Fx.emit({
            p: V3(p.x, p.y, p.z),
            v: V3(w.x * 0.5, w.y * 0.6, w.z * 0.5),
            s: 3,
            gs: 5,
            type: 0,
            life: 3.5 + Math.random() * 2,
            a: 0.38,
            c: [0.5, 0.475, 0.43],
            drag: 1,
          });
        if (v > 0.4 && TY[n] === 0 && Math.random() < 0.1) Bd.free(n, w.x, w.y, w.z, 1, { sp: 3, lite: !0 });
      }
    }
    if (hit) {
      Bd.dust(F.p.x + rn() * B.w * 0.5, Math.max(GY + 2, F.p.y - F.ht * 0.5), F.p.z + rn() * B.d * 0.5, hit, -F.v.y);
      const d = F.p.distanceTo(G.cam.position);
      Bl.shake = Math.max(Bl.shake || 0, clamp((F.m * 3e-8 * Math.min(hit, 12)) / (1 + d * 0.006), 0, 0.8));
      if (G.t - (F.sn || 0) > 0.22) {
        F.sn = G.t;
        Snd.at('thud', F.p, G.cam.position, clamp(0.35 + hit * 0.05, 0.3, 1), 0.45 + Math.random() * 0.25);
      }
    }
    if (al < 3 || (F.t > 28 && !F.hold)) {
      for (const n of F.L)
        if (ST[n] === 4) Bd.free(n, F.v.x * 0.3, F.v.y * 0.3, F.v.z * 0.3, 0.5, { lite: !0, quiet: 1 });
      F.done = !0;
    }
  };
  Bd.dust = (x, y, z, n, s) => {
    if (!Fl.has(V3(x, Math.max(y, GY + 3), z))) {
      if (y < GY + 9) Ash.roll(x, z, 7, Math.min(5, 1 + n * 0.5), 6 + s * 0.5);
      else
        for (let i = 0; i < Math.min(4, 1 + n * 0.4); i++)
          Ash.puff(
            x + rn() * 12,
            y + rn() * 6,
            z + rn() * 12,
            rn() * s,
            rn() * 3,
            rn() * s,
            3 + Math.random() * 3,
            5,
            3 + Math.random() * 2.5,
            0.26,
            1,
          );
    }
    Bd.onDust?.(x, y, z, n, s);
  };
  /* ---------- rubble: a building is nine tenths air, so the heap is about a tenth of its height ---------- */

  /* pieces lying high up, looked at again and again: whatever loses its hold falls */
  const hung = new Set();
  let hq = null;
  const hang = () => {
    if (!hung.size) return;
    hq ??= hung.values();
    for (let i = Math.ceil(hung.size / 28); i > 0; i--) {
      const q = hq.next();
      if (q.done) {
        hq = null;
        return;
      }
      const n = q.value,
        o = n * 3;
      if (ST[n] !== 3) {
        hung.delete(n);
        continue;
      }
      const h = Math.min(H[o], H[o + 1], H[o + 2]),
        y = X[o + 1] - h - 0.5;
      /* on the street: from there it falls no further, nobody needs to ask again */
      if (y < GY + 1) {
        hung.delete(n);
        continue;
      }
      if (Bd.pile(X[o], X[o + 2]) > y - 1 || Bd.holds(X[o], X[o + 1] - h * 0.95, X[o + 2], Math.min(H[o], H[o + 2]) * 0.7 + 0.4) || City.hit(X[o], y, X[o + 2]))
        continue;
      hung.delete(n);
      if (HR[n] < 9) HR[n]++;
      ST[n] = 2;
      AGE[n] = RT[n] = 0;
      act.push(n);
    }
  };
  const settle = (n) => {
    /* Rest now, without entering the recycling pool or adding to the
       rubble height twice. The queued fracture still owns this slot. */
    if (crkQueued[n]) {
      ST[n] = 3;
      return;
    }
    /* no room survives such a fall as a room: an empty box on the heap looks like cardboard. What lies there is what it was made of */
    if (TY[n] === 0 && H[n * 3] * H[n * 3 + 1] * H[n * 3 + 2] > 0.5) return powder(n, 2.5);
    ST[n] = 3;
    MK[n >> 6] |= 2;
    RQ[rb2] = n;
    rb2 = (rb2 + 1) % RQ.length;
    const o = n * 3,
      F = Bd.where(X[o], X[o + 1], X[o + 2]);
    if (F && F.B.y0 + F.B.ys[1] < X[o + 1]) {
      (F.B.rs ??= new Set()).add(n);
      hung.add(n);
      return;
    }
    const pl = Bd.pile(X[o], X[o + 2]),
      lo = X[o + 1] - pl;
    if (lo > 6 || (HR[n] < 2 && lo - Math.min(H[o], H[o + 1], H[o + 2]) > 1.5)) {
      hung.add(n);
      return;
    }
    /* a piece that tunnelled under the ground or the heap must not freeze
       down there: lift it to rest on the heap, the same height flyS uses.
       Water is left alone (floor -3 while the heap grid still says land
       level): it sinks and is killed there. A deep crater has both below
       zero, so it still clamps to the crater floor. */
    const fl = Sh.floor(X[o], X[o + 2]);
    if (fl >= 0 || pl < 0) {
      const g = Math.max(fl, pl) + Math.min(H[o], H[o + 1], H[o + 2]) * 0.95;
      if (X[o + 1] < g) X[o + 1] = g;
    }
    heap(X[o], X[o + 2], 2, H[o] * H[o + 1] * H[o + 2] * 8 * (TY[n] < 2 ? 0.17 : 0.62), 15);
  };
  const gx = V3();
  const slope = (x, z) =>
    gx
      .set(Bd.pile(x + PC2, z) - Bd.pile(x - PC2, z), 0, Bd.pile(x, z + PC2) - Bd.pile(x, z - PC2))
      .multiplyScalar(SLP);
  /* ---------- flying pieces ---------- */
  const cn = V3(),
    rr = V3(),
    im = V3(),
    cv = V3(),
    qq = new THREE.Quaternion(),
    vv = V3(),
    pp = V3(),
    up = V3();
  /* meets a building that is still standing. h: half thickness downwards. Returns true if it rests on a floor.
     px,py,pz: where the piece was before this step's move (real previous
     position, far pieces step 2-4x). Only used when the old shallow window
     missed: a fast piece can tunnel metres past a low roof in one step, and
     top<1.6/2.4 then never catches it. The segment must cross the roof
     plane inside the footprint, so entering through a wall below the roof
     is never teleported up. */
  const meet = (n, sp, h, px, py, pz) => {
    const i = n * 3;
    /* a heavy piece punches through a roof on its downward speed, not its
       total speed: the old test used sp, so a 3 t slab sliding sideways
       across a roof at 20 m/s with vy=-1 fell through it instead of
       resting and sliding. Downward-fast heavy pieces keep the
       poke-through below (and Bd.poke opens the roof cell). */
    const heavyDown = MS[n] > 2500 && V[i + 1] < -16;
    const cross = (roofY) => {
      if (px === undefined || V[i + 1] > 0 || AGE[n] < 0.1) return null;
      const y0 = py - h,
        y1 = X[i + 1] - h;
      if (y0 < roofY || y1 >= roofY) return null;
      const t = (y0 - roofY) / (y0 - y1);
      return [px + (X[i] - px) * t, pz + (X[i + 2] - pz) * t];
    };
    /* the piece may have crossed a roof and left the footprint sideways
       before this check: the current point then finds no building and
       cross() never runs. Sample the last-check segment (only when it
       moved sideways at least 3 m, at most 25 samples) for the roof
       height over each sample point: City.top answers above the roof
       too, where a hit test at the sample height would miss until the
       piece is already inside, which is why sampling hit tests only
       caught 81% in simulation and top sampling catches 97% with
       fewer queries (each top query scans more than a hit test,
       though). Samples are spaced by sideways travel (1.5 m, at most
       25 of them): at 3 m spacing a roof narrower than about 6 m can
       fall wholly between two samples, and no bisection on a top
       change can find a roof neither end sample saw. A long sideways
       jump (over 18 m: a long check gap at speed) samples every
       0.75 m instead, at most 50 -- in simulation that only costs
       queries on those long scans (open-air worst 49 against 24),
       while narrow-roof catches at a 0.3 s gap rise from 75% to
       86% at 3 m wide; typical gaps under 18 m are untouched.
       cross() still
       judges: the start must be above that
       roof and the crossing inside its footprint, verified at the
       crossing point, so a side entry below the roof is refused.
       Heavy fast pieces keep their poke-through behaviour. */
    const scan = () => {
      if (px === undefined || V[i + 1] > 0 || AGE[n] < 0.1 || heavyDown) return !1;
      const dx = X[i] - px,
        dz = X[i + 2] - pz;
      if (dx * dx + dz * dz < 9) return !1;
      const side = Math.hypot(dx, dz),
        steps = side > 18 ? Math.min(50, Math.ceil(side / 0.75)) : Math.min(25, Math.max(2, Math.ceil(side / 1.5)));
      /* cross(roofY) and everything judged from it (Bd.top, Bd.where,
         City.hit at the crossing) depend only on the roof height, not
         on which sample saw it, so a height tried once never needs a
         second verdict -- the old code only deduped against the
         previous sample, and a 20 m roof seen again past a 30 m one
         re-ran all three queries for the identical crossing. Heights
         outside (y1, y0] cannot cross at all (cross() would return
         null), so they are not recorded either. indexOf, not
         includes: a NaN height must not match itself. */
      const tried = [],
        y0 = py - h,
        y1 = X[i + 1] - h;
      for (let k = 1; k < steps; k++) {
        const t = k / steps,
          roofY = City.top(px + dx * t, pz + dz * t);
        if (roofY <= GY || roofY <= y1 || roofY > y0 || tried.indexOf(roofY) >= 0) continue;
        tried.push(roofY);
        const cr = cross(roofY);
        if (!cr) continue;
        /* a smashed building keeps its city box at full height: if a Bd
           column stands at the crossing, only its remaining top cell
           may catch, never the invisible full roof. That remaining top
           is lower, so it gets its own crossing try. */
        const bdTop = Bd.top(cr[0], cr[1]);
        let at = cr,
          ry = roofY,
          w2 = Bd.where(cr[0], roofY - 0.01, cr[1]);
        if (bdTop > 0 && !(w2 && w2.B.cs[w2.c] !== 2)) {
          if (bdTop >= roofY) continue;
          at = cross(bdTop);
          if (!at) continue;
          ry = bdTop;
          w2 = Bd.where(at[0], ry - 0.01, at[1]);
          if (!(w2 && w2.B.cs[w2.c] !== 2)) continue;
        } else if (!w2 && !City.hit(cr[0], roofY - 0.01, cr[1])) continue;
        X[i] = at[0];
        X[i + 1] = ry + h;
        X[i + 2] = at[1];
        V[i + 1] = 0;
        V[i] *= 0.6;
        V[i + 2] *= 0.6;
        return !0;
      }
      return !1;
    };
    let w = Bd.where(X[i], X[i + 1] - h, X[i + 2]);
    if (!w) {
      const q = X[i + 1] > GY + 330 ? null : City.hit(X[i], X[i + 1] - h, X[i + 2]);
      if (!q) return scan();
      const top = q.b[4] - X[i + 1] + h;
      if (top < 2.4 && V[i + 1] <= 0 && !heavyDown) {
        X[i + 1] += top;
        V[i + 1] = 0;
        V[i] *= 0.6;
        V[i + 2] *= 0.6;
        return !0;
      }
      if (
        sp > 12 &&
        MS[n] * sp > (q.b[4] > 70 ? 52000 : 15000) &&
        Bd.stand < MAXP * 0.36 &&
        q.b[7] &&
        q.b[7] !== City.px &&
        Bd.L.length < LIM
      ) {
        if (Bd.poke(pp.set(X[i], X[i + 1], X[i + 2]), vv.set(V[i], V[i + 1], V[i + 2]), sp, 1.2)) {
          V[i] *= 0.6;
          V[i + 1] *= 0.7;
          V[i + 2] *= 0.6;
          return !1;
        }
      }
      const cr = top >= 2.4 && !heavyDown && cross(q.b[4]);
      if (cr && City.hit(cr[0], q.b[4] - 0.01, cr[1])?.b === q.b) {
        X[i] = cr[0];
        X[i + 1] = q.b[4] + h;
        X[i + 2] = cr[1];
        V[i + 1] = 0;
        V[i] *= 0.6;
        V[i + 2] *= 0.6;
        return !0;
      }
      if (scan()) return !0;
      X[i] -= V[i] * 0.03;
      X[i + 2] -= V[i + 2] * 0.03;
      V[i] *= -0.2;
      V[i + 2] *= -0.2;
      return !1;
    }
    const { B, c } = w,
      s = B.cs[c];
    if (s === 2) {
      const fy = flr(B, c, X[i + 1] - h);
      if (X[i + 1] - h < fy && V[i + 1] <= 0 && bed(B, c, X[i], fy, X[i + 2], Math.min(H[i], H[i + 2]) * 0.5)) {
        if (V[i + 1] < -10 && MS[n] > 800) {
          Bd.poke(pp.set(X[i], fy - 0.2, X[i + 2]), vv.set(V[i], V[i + 1], V[i + 2]), sp, 1);
          V[i + 1] *= 0.55;
          return !1;
        }
        X[i + 1] = Math.min(fy + h, X[i + 1] + 0.6);
        V[i + 1] = V[i + 1] < -2 ? -V[i + 1] * 0.15 : 0;
        V[i] *= 0.7;
        V[i + 2] *= 0.7;
        return !0;
      }
      if (sp > 7 && AGE[n] > 0.1 && Math.random() < 0.3) {
        if (knock(B, c, pp.set(X[i], X[i + 1], X[i + 2]), 0.7, vv.set(V[i], V[i + 1], V[i + 2]), sp * 0.6, 0.15, 0.3)) {
          B.chk = 1;
          V[i] *= 0.75;
          V[i + 2] *= 0.75;
        }
      }
      return !1;
    }
    if (AGE[n] < 0.1) return !1;
    const top = B.y0 + B.ys[((c / (B.nx * B.nz)) | 0) + 1] - X[i + 1] + h;
    if (sp > 13 && MS[n] > 500) {
      Bd.poke(pp.set(X[i], X[i + 1] - h, X[i + 2]), vv.set(V[i], V[i + 1], V[i + 2]), sp, 1.4, MS[n] > 6000);
      V[i] *= 0.55;
      V[i + 1] *= 0.65;
      V[i + 2] *= 0.55;
      return !1;
    }
    if (top < 1.6 && V[i + 1] <= 0) {
      X[i + 1] += top;
      V[i + 1] = 0;
      V[i] *= 0.6;
      V[i + 2] *= 0.6;
      return !0;
    }
    const roofY = B.y0 + B.h,
      cr = top >= 1.6 && cross(roofY);
    if (cr && Bd.where(cr[0], roofY - 0.01, cr[1])?.B === B) {
      X[i] = cr[0];
      X[i + 1] = roofY + h;
      X[i + 2] = cr[1];
      V[i + 1] = 0;
      V[i] *= 0.6;
      V[i + 2] *= 0.6;
      return !0;
    }
    if (scan()) return !0;
    X[i] -= V[i] * 0.03;
    X[i + 2] -= V[i + 2] * 0.03;
    V[i] *= -0.22;
    V[i + 2] *= -0.22;
    return !1;
  };
  /* meet with the segment since the last check: a piece that crossed a
     roof on a frame meet did not run is still caught, because cross()
     sees the whole last-check -> now segment. The stamp and the length
     cap keep a reused slot or a teleported piece from borrowing an old
     start point; side entry is still refused by cross() itself (the
     start must be above the roof and the crossing inside the footprint).
     The check point is stored after meet, so a caught piece restarts
     from the roof it now rests on. */
  const meetCheck = (n, sp, h, px, py, pz) => {
    const i = n * 3,
      gap = AGE[n] - LCA[n];
    let sx = px,
      sy = py,
      sz = pz;
    if (LCA[n] >= 0 && gap >= 0 && gap <= 0.5) {
      const dx = X[i] - LC[i],
        dy = X[i + 1] - LC[i + 1],
        dz = X[i + 2] - LC[i + 2];
      if (dx * dx + dy * dy + dz * dz <= 1600) {
        sx = LC[i];
        sy = LC[i + 1];
        sz = LC[i + 2];
      }
    }
    const hit = meet(n, sp, h, sx, sy, sz);
    LC[i] = X[i];
    LC[i + 1] = X[i + 1];
    LC[i + 2] = X[i + 2];
    LCA[n] = AGE[n];
    return hit;
  };
  /* slabs and panels end up lying flat, a little tilted by what is under them */
  const lay = (n, k, g0) => {
    const o = n * 4,
      i = n * 3,
      a = H[i] < H[i + 1] && H[i] < H[i + 2] ? 0 : H[i + 2] < H[i + 1] ? 2 : 1;
    const B = OWN[n]?.[0],
      c = B ? B.c : 1,
      s = B ? B.s : 0;
    up.set(a === 0 ? c : a === 2 ? -s : 0, a === 1 ? 1 : 0, a === 0 ? s : a === 2 ? c : 0).applyQuaternion(qq);
    const g = g0 || slope(X[i], X[i + 2]);
    rr.set(-g.x * 0.6 + (hashI(n, 1) - 0.5) * 0.35, 1, -g.z * 0.6 + (hashI(n, 2) - 0.5) * 0.35).normalize();
    if (up.dot(rr) < 0) up.negate();
    q1.setFromUnitVectors(up, rr);
    qq.premultiply(q0.identity().slerp(q1, k)).normalize();
    void o;
  };
  /* how often a flying piece asks what is in its way: what lay between two questions is looked through afterwards (scan) */
  /* what is worked out only every fourth time would meet its turn far too seldom, and what is remembered is only good for half a second: whoever has not asked for a third of a
     second asks now, or it falls through a roof (found by Astra, 27.16) */
  /* how long a piece has glided since it was last worked out */
  const GL = new Float32Array(MAXP);
  let mtS = 3,
    mtL = 2;
  const flyS = (n, dt, tk) => {
    const i = n * 3,
      o = n * 4;
    AGE[n] += dt;
    V[i + 1] -= 9.81 * dt;
    const sp = Math.sqrt(V[i] * V[i] + V[i + 1] * V[i + 1] + V[i + 2] * V[i + 2]),
      dr = 1 - Math.min(0.2, sp * dt * (TY[n] === 4 || TY[n] === 6 ? 0.007 : 0.0035));
    V[i] *= dr;
    V[i + 1] *= dr;
    V[i + 2] *= dr;
    const px = X[i],
      py = X[i + 1],
      pz = X[i + 2];
    X[i] += V[i] * dt;
    X[i + 1] += V[i + 1] * dt;
    X[i + 2] += V[i + 2] * dt;
    const wl = Math.sqrt(W[i] * W[i] + W[i + 1] * W[i + 1] + W[i + 2] * W[i + 2]);
    qq.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]);
    if (wl > 1e-3) {
      const a = W[i] * dt * 0.5,
        b = W[i + 1] * dt * 0.5,
        c = W[i + 2] * dt * 0.5,
        x = qq.x,
        y = qq.y,
        z = qq.z,
        w = qq.w;
      qq.set(
        x + a * w + b * z - c * y,
        y + b * w + c * x - a * z,
        z + c * w + a * y - b * x,
        w - a * x - b * y - c * z,
      ).normalize();
    }
    /* how far the piece reaches downwards as it is turned now: the support
       radius of the box, owning building's yaw first as in fly()/lay().
       The old radius was the smallest half extent, so a long slab landing
       tilted rested with its low corner up to a metre under the street.
       Same 0.95 shrink as before, so a piece already lying flat rests at
       exactly the old height; a tilted one rests on its corner and lay()
       tips it flat from there. */
    const B = OWN[n]?.[0],
      ca = B ? B.c : 1,
      sa = B ? B.s : 0,
      r10 = 2 * (qq.x * qq.y + qq.z * qq.w),
      r11 = 1 - 2 * (qq.x * qq.x + qq.z * qq.z),
      r12 = 2 * (qq.y * qq.z - qq.x * qq.w),
      r =
        0.95 *
        (Math.abs(ca * r10 + sa * r12) * H[i] + Math.abs(r11) * H[i + 1] + Math.abs(-sa * r10 + ca * r12) * H[i + 2]);
    let g = Sh.floor(X[i], X[i + 2]);
    if (g < 0) {
      if (X[i + 1] < -2) {
        V[i + 1] = -1.5;
        V[i] *= 0.95;
        V[i + 2] *= 0.95;
        if (X[i + 1] < -7) kill(n);
      }
      return;
    }
    g = Math.max(g, Bd.pile(X[i], X[i + 2])) + r;
    let on = 0,
      sl = null;
    if (X[i + 1] < g) {
      X[i + 1] = g;
      if (V[i + 1] < -9 && Math.random() < 0.2) land(n, -V[i + 1]);
      V[i + 1] = V[i + 1] < -2 ? -V[i + 1] * 0.18 : 0;
      const s = (sl = slope(X[i], X[i + 2]));
      V[i] = V[i] * 0.72 + s.x * 0.7;
      V[i + 2] = V[i + 2] * 0.72 + s.z * 0.7;
      on = 1;
    } else if (((n + fc) % mtS === 0 || AGE[n] - (LCA[n] > 0 ? LCA[n] : 0) > 0.34) && X[i + 1] > g + 0.4) on = meetCheck(n, sp, r, px, py, pz) ? 1 : 0;
    if (on) {
      W[i] *= 0.55;
      W[i + 1] *= 0.55;
      W[i + 2] *= 0.55;
      lay(n, 0.22, sl);
      if (sp < 2.2) RT[n] += dt * 2;
    }
    Q[o] = qq.x;
    Q[o + 1] = qq.y;
    Q[o + 2] = qq.z;
    Q[o + 3] = qq.w;
    if (RT[n] > 0.28 || AGE[n] > 14) settle(n);
  };
  const fly = (n, dt, tk) => {
    const i = n * 3;
    if (Math.max(H[i], H[i + 2], H[i + 1]) < 1.35) return flyS(n, dt, tk);
    const o = n * 4;
    AGE[n] += dt;
    V[i + 1] -= 9.81 * dt;
    const sp = Math.sqrt(V[i] * V[i] + V[i + 1] * V[i + 1] + V[i + 2] * V[i + 2]),
      dr = 1 - Math.min(0.2, sp * dt * 0.0022);
    V[i] *= dr;
    V[i + 1] *= dr;
    V[i + 2] *= dr;
    const px = X[i],
      py = X[i + 1],
      pz = X[i + 2];
    X[i] += V[i] * dt;
    X[i + 1] += V[i + 1] * dt;
    X[i + 2] += V[i + 2] * dt;
    qq.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]);
    let wl = Math.sqrt(W[i] * W[i] + W[i + 1] * W[i + 1] + W[i + 2] * W[i + 2]);
    if (wl > 7) {
      const k = 7 / wl;
      W[i] *= k;
      W[i + 1] *= k;
      W[i + 2] *= k;
      wl = 7;
    }
    if (wl > 1e-4)
      qq.premultiply(q1.setFromAxisAngle(ax.set(W[i] / wl, W[i + 1] / wl, W[i + 2] / wl), wl * dt)).normalize();
    const hx = H[i],
      hy = H[i + 1],
      hz = H[i + 2],
      R2 = hx * hx + hy * hy + hz * hz;
    let g = Sh.floor(X[i], X[i + 2]);
    const wet = g < 0;
    g = wet ? g : Math.max(g, Bd.pile(X[i], X[i + 2]));
    let tc = 0,
      hv = 0;
    if (X[i + 1] - Math.sqrt(R2) < g) {
      const B = OWN[n]?.[0],
        ca = B ? B.c : 1,
        sa = B ? B.s : 0;
      for (let k = 0; k < 8; k++) {
        const lx = (k & 1 ? hx : -hx) * 0.9,
          lz = (k & 4 ? hz : -hz) * 0.9;
        cn.set(ca * lx - sa * lz, (k & 2 ? hy : -hy) * 0.9, sa * lx + ca * lz).applyQuaternion(qq);
        const pen = g - (X[i + 1] + cn.y);
        if (pen <= 0) continue;
        if (wet) {
          V[i] *= 0.97;
          V[i + 2] *= 0.97;
          V[i + 1] = Math.max(V[i + 1] * 0.9, -3);
          if (X[i + 1] < -9) {
            kill(n);
            return;
          }
          continue;
        }
        tc++;
        cv.set(W[i], W[i + 1], W[i + 2]).cross(cn);
        cv.x += V[i];
        cv.y += V[i + 1];
        cv.z += V[i + 2];
        X[i + 1] += pen * 0.3;
        if (cv.y >= 0) continue;
        hv = Math.max(hv, -cv.y);
        const j = (-(1 + (cv.y < -8 ? 0.1 : 0)) * cv.y) / (1 + (cn.lengthSq() / R2) * 2.2),
          tl = Math.hypot(cv.x, cv.z) || 1,
          fr = Math.min(j * 0.6, tl * 0.3);
        im.set((-cv.x / tl) * fr, j, (-cv.z / tl) * fr);
        V[i] += im.x;
        V[i + 1] += im.y;
        V[i + 2] += im.z;
        rr.copy(cn)
          .cross(im)
          .multiplyScalar(2.2 / R2);
        W[i] += rr.x;
        W[i + 1] += rr.y;
        W[i + 2] += rr.z;
      }
      if (tc) {
        if (hv > 9 && !wet) land(n, hv);
        if (!wet && g > GY + 0.4) {
          const s = slope(X[i], X[i + 2]);
          V[i] += s.x * dt * 20;
          V[i + 2] += s.z * dt * 20;
        }
        const k = Math.max(0, 1 - dt * (1.2 + tc));
        V[i] *= k;
        V[i + 2] *= k;
        W[i] *= k * k;
        W[i + 1] *= k * k;
        W[i + 2] *= k * k;
      }
    } else if (sp > 1 && ((n + fc) % mtL === 0 || AGE[n] - (LCA[n] > 0 ? LCA[n] : 0) > 0.34)) {
      if (meetCheck(n, sp, Math.min(hx, hy, hz), px, py, pz)) {
        tc = 1;
        W[i] *= 0.6;
        W[i + 1] *= 0.6;
        W[i + 2] *= 0.6;
        lay(n, 0.16);
      }
    }
    Q[o] = qq.x;
    Q[o + 1] = qq.y;
    Q[o + 2] = qq.z;
    Q[o + 3] = qq.w;
    const s2 = V[i] ** 2 + V[i + 1] ** 2 + V[i + 2] ** 2;
    if (tc && s2 < 1.4 && wl < 0.9) RT[n] += dt;
    else if (!tc && RT[n] < 0.3) RT[n] = 0;
    if (RT[n] > 0.35 || AGE[n] > 16) settle(n);
  };
  let lT = 0;
  const land = (n, v) => {
    const i = n * 3,
      p = { x: X[i], y: X[i + 1] - H[i + 1], z: X[i + 2] };
    Sh.rubble(p, { x: V[i] * 0.4, y: 3, z: V[i + 2] * 0.4 }, 3, 4 + v * 0.2, 0.8, {
      r: Math.max(H[i], H[i + 2]) * 1.6,
    });
    if (TY[n] === 2 || TY[n] === 3) Sh.bits('bar', p, { x: V[i] * 0.3, y: 3, z: V[i + 2] * 0.3 }, 1, 4, { r: 2 });
    Fx.emit({
      p: V3(p.x, p.y + 1, p.z),
      v: V3(V[i] * 0.3 + rn() * 7, 2 + Math.random() * 3, V[i + 2] * 0.3 + rn() * 7),
      s: H[i] * 1.5,
      gs: 6,
      type: 0,
      life: 2.5 + Math.random() * 2,
      a: 0.16,
      c: [0.47, 0.45, 0.41],
      drag: 1.2,
    });
    if (v > 9) queueCrack(n);
    if (G.t - lT > 0.09) {
      lT = G.t;
      Snd.at('thud', V3(p.x, p.y, p.z), G.cam.position, clamp(v / 26, 0.2, 1), 0.6 + Math.random() * 0.6);
    }
    Bl.shake = Math.max(Bl.shake || 0, 0.12);
    G.onThud?.(p, v, MS[n], Math.max(H[i], H[i + 2]));
  };
  /* ---------- every frame ---------- */
  const NOW = ['iA', 'iB', 'iC', 'iD'];
  /* what has changed goes to the card, and nothing else. All six lists whole were five megabytes in every picture of a collapse, copied twice on the way; no clock in here showed it.
     A copy of what the card has is kept and compared, two numbers at a time, sixty-four pieces in one go: whoever writes into the lists need not say so. Nothing else may send them */
  const HAS = new Map();
  const send = (a, n, bit) => {
    let h = HAS.get(a);
    if (!h) HAS.set(a, (h = { now: new Float64Array(a.array.buffer, a.array.byteOffset, a.array.length >> 1), was: new Float64Array(a.array.length >> 1) })), h.was.set(h.now), (h.all = 1);
    const { now, was } = h,
      z = a.itemSize,
      C = 32 * z,
      e = Math.min(now.length, Math.ceil((n * z) / 2));
    if (h.all) {
      /* the first time: everything */
      h.all = 0;
      was.set(now);
      a.clearUpdateRanges();
      a.needsUpdate = !0;
      return;
    }
    let from = -1,
      to = 0,
      any = 0;
    for (let c = 0, b = 0; c < e; c += C, b++) {
      if (!(MK[b] & bit)) continue;
      const q = Math.min(c + C, e);
      let i = c;
      while (i < q && now[i] === was[i]) i++;
      if (i === q) continue;
      for (; i < q; i++) was[i] = now[i];
      if (from >= 0 && c - to <= C * 10) to = q;
      else {
        if (from >= 0) a.addUpdateRange(from * 2, (to - from) * 2);
        from = c;
        to = q;
      }
      any = 1;
    }
    if (!any) return;
    a.addUpdateRange(from * 2, (to - from) * 2);
    /* nobody has fetched them for a while (nothing of this kind is in the picture) */
    /* then the whole list, and said so: an empty list of ranges means everything too, but the next change before it is fetched made it mean that change alone (found by Astra) */
    if (a.updateRanges.length > 1500) a.clearUpdateRanges(), a.addUpdateRange(0, a.array.length);
    a.needsUpdate = !0;
  };
  /* where things are and how they are turned: the sixty-fours with something in the air have all changed, nobody needs to compare them */
  const sendAll = (a, n, bit) => {
    const C = 64 * a.itemSize,
      e = Math.min(a.array.length, n * a.itemSize);
    let from = -1,
      to = 0;
    for (let c = 0, b = 0; c < e; c += C, b++) {
      if (!(MK[b] & bit)) continue;
      if (from >= 0 && c - to <= C * 10) to = Math.min(c + C, e);
      else {
        if (from >= 0) a.addUpdateRange(from, to - from);
        from = c;
        to = Math.min(c + C, e);
      }
    }
    if (from < 0) return;
    a.addUpdateRange(from, to - from);
    if (a.updateRanges.length > 1500) a.clearUpdateRanges(), a.addUpdateRange(0, a.array.length);
    a.needsUpdate = !0;
  };
  const sent = (bit) => {
    for (let c = 0; c << 6 < used; c++) MK[c] &= ~bit;
  };
  let fc = 0;
  Bd.act = ACT0;
  Bd.shm = G.level > 1 ? 9500 : 5000;
  Bd.men = G.level > 1 ? 150 : G.level ? 70 : 14;
  /* pieces that no longer matter stop being simulated when there are too many */
  const trim = () => {
    let k = act.length - Bd.act;
    if (k <= 0) return;
    const c = G.cam.position;
    for (let t = 0; t < 900 && k > 0 && act.length; t++) {
      const j = (Math.random() * act.length) | 0,
        n = act[j];
      if (ST[n] !== 2) continue;
      const i = n * 3,
        m = Math.max(H[i], H[i + 1], H[i + 2]),
        d = Math.min(
          Math.hypot(X[i] - c.x, X[i + 2] - c.z),
          Bd.foc ? Math.hypot(X[i] - Bd.foc.x, X[i + 2] - Bd.foc.z) * 0.7 : 1e9,
        ),
        lo = X[i + 1] - Math.max(GY, Bd.pile(X[i], X[i + 2]));
      if ((lo < m * 1.3 && AGE[n] > 0.6) || (AGE[n] > 7 && lo < 4)) {
        settle(n);
        k--;
      } else if ((m < 1.1 && d > 150) || (k > 1500 && m < 2.2 && d > 110)) {
        kill(n);
        k--;
      } else continue;
      act[j] = act[act.length - 1];
      act.pop();
      Bd.fin = 1;
    }
  };
  Bd.step = (dt) => {
    if (Bd.lean.size && dt > 0) leanStep(dt);
    if (!Bd.L.length) {
      Bd.waves.length = 0;
      return;
    }
    /* aim for a steady frame: fewer moving pieces when it runs slowly */ const fdt = G.rdt || 0.016;
    /* how many pieces move at once no longer follows the frame rate: nothing is taken away because the computer is slow */
    Bd.act = ACT0;
    if (Fj.on && dt > 0) {
      Bd.follow(S.pos.x, S.pos.z);
      if (Bd.L.length > 60) thin();
    }
    Bd.shm = Math.min(9500, Bd.act * 1.6);
    fc++;
    if (Bd.foc && S.wreck && fc % 10 === 0) Bd.foc.lerp(Wr.focus(t1), 0.1);
    const cp = G.cam.position,
      /* a slow picture is not cut into more steps than a fast one: that made the next one slower still */
      n = Math.max(1, Math.ceil(dt / (G.phys > 9 ? 0.051 : 0.034))),
      h = dt / n,
      /* fly/flyS meet-check phase: G.t only moves in main.js, never
         during Bd.step, so (G.t*60)|0 is one value for every piece */
      tk = (G.t * 60) | 0,
      near2 = G.phys > 16 ? 500 : G.phys > 9 ? 900 : G.phys > 6 ? 2500 : 28000,
      far2 = (mtS = G.phys > 9 ? 7 : G.phys > 6 ? 5 : 3, mtL = G.phys > 9 ? 5 : G.phys > 6 ? 3 : 2, G.phys) > 9 ? 12000 : G.phys > 6 ? 32000 : 160000;
    Fw.step(dt);
    const T0 = performance.now(),
      room = Fw.sync ? 1e9 : 3.5,
      many = act.length > 1500;
    let late = 0,
      ask = 0;
    for (let s = 0; s < n; s++) {
      for (const w of Bd.waves) waveStep(w, h);
      /* in-place compaction, same order and predicate as the old
         filter: a fresh array per substep was pure GC fodder */
      if (Bd.waves.length) {
        let wn = 0;
        for (let wi = 0; wi < Bd.waves.length; wi++) {
          const w = Bd.waves[wi];
          if (w.f < w.r || !w.gl) Bd.waves[wn++] = w;
        }
        Bd.waves.length = wn;
      }
      for (const B of Bd.L) for (const F of B.falls) if (!F.done && !F.fw) fallStep(F, h);
      for (let i = act.length - 1; i >= 0; i--) {
        const k = act[i];
        if (k === undefined) continue;
        if (ST[k] === 2) {
          MK[k >> 6] |= 2;
          const o = k * 3,
            dx = X[o] - cp.x,
            dz = X[o + 2] - cp.z,
            d2 = dx * dx + dz * dz,
            fo = Bd.foc;
          if (AGE[k] === 0) GL[k] = 0;
          if (AGE[k] > 0.15 && d2 > near2 && (G.phys > 7 || !fo || (X[o] - fo.x) ** 2 + (X[o + 2] - fo.z) ** 2 > 40000)) {
            /* far away: worked out every second or fourth time; in between it glides on, so nothing is seen to step */
            /* and a long picture is one step for them, not two: working twice as much because the last picture was slow made the next one slower still (24.49) */
            if (s) continue;
            /* with thousands in the air: beyond 50 m every fourth picture, beyond 300 m every eighth. In 80 ms a piece falls 3 cm off its straight way, in 160 ms 12: less than a point there */
            const m = many ? (d2 > 90000 ? 8 : d2 > 2500 ? 4 : 2) : d2 > far2 && (dt < 0.026 || (G.phys > 9 && d2 > (G.phys > 16 ? 22000 : 48000))) ? 4 : 2,
              w = GL[k];
            /* and when all of it is too much for one picture, the rest glides too, a tenth of a second at the most */
            if ((late || (k + fc) & (m - 1)) && w + dt < (m > 4 ? 0.2 : 0.12)) {
              X[o] += V[o] * dt;
              X[o + 1] += V[o + 1] * dt;
              X[o + 2] += V[o + 2] * dt;
              GL[k] = w + dt;
              continue;
            }
            X[o] -= V[o] * w;
            X[o + 1] -= V[o + 1] * w;
            X[o + 2] -= V[o + 2] * w;
            GL[k] = 0;
            fly(k, w + dt, tk);
            if ((++ask & 63) === 0 && performance.now() - T0 > room) late = 1;
          } else {
            const w = GL[k];
            if (w > 0) {
              X[o] -= V[o] * w;
              X[o + 1] -= V[o + 1] * w;
              X[o + 2] -= V[o + 2] * w;
              GL[k] = 0;
            }
            fly(k, w + h, tk);
          }
        }
        if (ST[k] !== 2 && act[i] === k) {
          act[i] = act[act.length - 1];
          act.pop();
          Bd.fin = 1;
        }
      }
    }
    hurtAll();
    /* A single budget per picture, NOT per physics substep. Oldest
       landings first, so a shower of new landings cannot starve them. */
    if (dt > 0 && crkFirst >= 0) {
      const end = performance.now() + (G.phys > 9 ? 0.6 : 1.2);
      for (let jobs = 0; crkFirst >= 0 && jobs < 16 && (!jobs || performance.now() < end); jobs++) {
        const c = crkFirst;
        unqueueCrack(c);
        const rested = ST[c] === 3;
        if (rested) ST[c] = 2;
        if (ST[c] !== 2) continue;
        TY[c] === 0 ? Bd.burst(c, 3, !0) : Bd.split(c, 2.6);
        if (rested && ST[c] === 2) settle(c);
      }
    }
    trim();
    Md.step(dt);
    hang();
    Bd.busy = act.length;
    const To = performance.now();
    for (let i = 0; i < (fdt > 0.024 ? 5 : 12) && opq.length && performance.now() - To < (G.phys > 9 ? 1 : 2); i++) {
      const c = opq.pop(),
        B = opq.pop();
      Bd.open(B, c);
    }
    Bd.ct = (Bd.ct || 0) - dt;
    if (Bd.ct <= 0) {
      Bd.ct = 0.07;
      Bd.cq = (Bd.cq || 0) + 1;
      for (let i = 0, n = Math.min(4, Bd.L.length); i < n; i++) stray(Bd.L[(Bd.sq = ((Bd.sq || 0) + 1) % Bd.L.length)]);
      for (let i = 0; i < Bd.L.length; i++) {
        const B = Bd.L[i];
        if (
          B.on &&
          !B.F &&
          B.left &&
          B.s0 &&
          !B.falls.length &&
          i % 4 === (Bd.cq & 3) &&
          B.grp.some((q) => q !== B && (q.fell || q.left < q.n0 * 0.85)) &&
          supN(B) < B.s0 * 0.62
        ) {
          B.nosup = 1;
          check(B);
          continue;
        }
        if (B.chk || (B.on && B.left && (!B.on.left || (B.on.fell && Bd.top0(B.on, B.x, B.z) < B.y0 - 2.5)))) check(B);
      }
    }
    for (let c = fc & 15; c < MK.length; c += 16) MK[c] = 7;
    if (Bd.fresh) {
      Bd.fresh = 0;
      for (const k of NOW) send(Bd.at[k], used, 1);
      sent(1);
      for (const m of Bd.m) m.geometry.instanceCount = used;
      /* the pieces of blocks and of low houses are drawn apart, each time through the whole list: not at all where there are none of the kind */
      Bd.m[0].visible = !!tall;
      Bd.m[1].visible = !!low;
      Bd.fin = 1;
    }
    if (Bd.tF) {
      Bd.tF = 0;
      send(Bd.tm, used, 4);
      sent(4);
    }
    let up2 = act.length || Bd.fin;
    /* the falls scan only matters when nothing else already forces the
       instance upload, and one unfinished fall settles it: the old scan
       walked every fall of every building every frame regardless */
    if (!up2)
      for (const B of Bd.L) {
        for (const F of B.falls)
          if (!F.done) {
            up2 = 1;
            break;
          }
        if (up2) break;
      }
    Bd.fin = 0;
    if (up2 || Bd.dirty) {
      const P = Bd.at.iP.array,
        R = Bd.at.iQ.array;
      for (let c = 0; c << 6 < used; c++) {
        if (!(MK[c] & 2)) continue;
        for (let i = c << 6, e = Math.min(used, i + 64); i < e; i++) {
          if (ST[i] < 2) continue;
          const a = i * 4,
            b = i * 3;
          P[a] = X[b];
          P[a + 1] = X[b + 1];
          P[a + 2] = X[b + 2];
          R[a] = Q[a];
          R[a + 1] = Q[a + 1];
          R[a + 2] = Q[a + 2];
          R[a + 3] = Q[a + 3];
        }
      }
      sendAll(Bd.at.iP, used, 2);
      sendAll(Bd.at.iQ, used, 2);
      sent(2);
    }
    Bd.ht = (Bd.ht || 0) - dt;
    if (Bd.dirty && Bd.ht <= 0) {
      Bd.ht = 0.7;
      Bd.dirty = 0;
      /* its small copies are only for the light under the open sky: made once, when nothing falls any more */
      Fx.hm.texture.generateMipmaps = !1;
      Bd.mt = 2.5;
      Bd.heights();
    } else if (Bd.mt > 0 && (Bd.mt -= dt) <= 0) {
      Fx.hm.texture.generateMipmaps = !0;
      const p = S.pos;
      Fx.rebake?.(p.x, p.z, p.x + 1, p.z + 1);
    }
  };
  /* standing columns back into the height map */
  Bd.heights = () => {
    let k = 0;
    const A = Bd.hA.array,
      B2 = Bd.hB.array,
      Y = Bd.hY.array;
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const B of Bd.L) {
      /* only where something has changed the map is drawn again */
      let hs = 7;
      const grow = () => {
        if (B.hs === hs) return;
        B.hs = hs;
        const r = Math.hypot(B.w, B.d) / 2 + 30;
        x0 = Math.min(x0, B.x - r);
        x1 = Math.max(x1, B.x + r);
        z0 = Math.min(z0, B.z - r);
        z1 = Math.max(z1, B.z + r);
      };
      if (!B.left) {
        grow();
        continue;
      }
      const { cs, nx, ny, nz } = B,
        mv = B.F?.mv,
        N = nx * nz;
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          let t = 0;
          for (let j = ny - 1, c = (j * nz + l) * nx + i; j >= 0; j--, c -= N)
            if (cs[c] && !(mv && mv[c])) {
              t = B.ys[j + 1];
              break;
            }
          hs = (hs * 31 + ((t * 10) | 0)) | 0;
          if (!t || k >= 4090) continue;
          const u = -B.w / 2 + (i + 0.5) * B.su,
            v = -B.d / 2 + (l + 0.5) * B.sv;
          /* no lists made for it: two for every column of every house that was hit */
          const o = k * 4;
          A[o] = B.x + B.c * u - B.s * v;
          A[o + 1] = B.z + B.s * u + B.c * v;
          A[o + 2] = B.su + 0.3;
          A[o + 3] = B.sv + 0.3;
          B2[o] = t;
          B2[o + 1] = B.a;
          B2[o + 2] = 0.5;
          B2[o + 3] = 8;
          Y[k] = B.y0;
          k++;
        }
      grow();
    }
    Bd.hg.instanceCount = k;
    Bd.hA.needsUpdate = Bd.hB.needsUpdate = Bd.hY.needsUpdate = !0;
    if (x1 > x0) Fx.rebake?.(x0, z0, x1, z1);
    else if (far.length) {
      /* those that are gone from the list: far away, so one at a time, when nothing nearer is to be done */
      const B = far.pop(),
        r = Math.hypot(B.w, B.d) / 2 + 30;
      Fx.rebake?.(B.x - r, B.z - r, B.x + r, B.z + r);
      if (far.length) Bd.dirty = 1;
    }
  };
  Bd.room = roomLeft;
  Bd.I = {
    PG,
    PN,
    pd,
    where0: (o) => o.set(gx0, gz0, PC2),
    grid0,
    piece,
    X,
    V,
    Q,
    W,
    H,
    ST,
    TY,
    MS,
    OWN,
    act,
    kill,
    loosen,
    spill,
    mid,
    mCell,
    layer,
    wake,
    heap,
    crush,
    shed,
    around,
    group,
    pin,
    LIM,
  };
  Bd.reset = () => {
    /* the next game looks for loose pieces from the beginning again (Astra) */
    scan = 0;
    Bd.nr = 0;
    Bd.lean.clear();
    Bd.foc = null;
    Fw.reset();
    hung.clear();
    hq = null;
    Bd.wk.clear();
    Bd.waves.length = 0;
    opq.length = 0;
    HW.length = hw = 0;
    crkFirst = crkLast = -1;
    crkQueued.fill(0);
    if (!Bd.L.length && !Bd.hid.length) return;
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const B of Bd.L) {
      x0 = Math.min(x0, B.x - 90);
      x1 = Math.max(x1, B.x + 90);
      z0 = Math.min(z0, B.z - 90);
      z1 = Math.max(z1, B.z + 90);
    }
    for (const [r, k, w, d] of Bd.hid) {
      r.A[k * 4 + 2] = w;
      r.A[k * 4 + 3] = d;
      City.mark(r, k);
      City.forget(r.A[k * 4], r.A[k * 4 + 1], 90);
    }
    Bd.hid.length = 0;
    if (Bd.lmp.length) {
      for (let i = 0; i < Bd.lmp.length; i += 2) Pl.lpos[Bd.lmp[i] + 1] = Bd.lmp[i + 1];
      Bd.lmp.length = 0;
      Pl.points.geometry.attributes.position.needsUpdate = !0;
    }
    for (const B of Bd.L) B.r.bd = null;
    Bd.L.length = 0;
    act.length = 0;
    PG.fill(GY);
    pd.x0 = pd.z0 = 1e9;
    pd.x1 = pd.z1 = -1;
    Md.reset();
    HG.fill(undefined);
    kept.clear();
    wx = wz = 0;
    Bd.past = 0;
    far.length = 0;
    gOn = !1;
    ST.fill(0);
    refill();
    OWN.fill(null);
    Bd.at.iD.array.fill(0);
    MK.fill(7);
    used = 0;
    head = 0;
    Bd.stand = 0;
    Bd.busy = 0;
    low = tall = 0;
    for (const m of Bd.m) {
      m.geometry.instanceCount = 0;
      m.visible = !0;
    }
    Bd.hg.instanceCount = 0;
    if (x1 > x0) Fx.rebake?.(x0, z0, x1, z1);
  };
}
