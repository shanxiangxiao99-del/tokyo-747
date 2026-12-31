/* Fire, smoke and dust as a real 3D gas simulation on the GPU: heat rises, fuel burns and expands,
   the flow curls round buildings. Grids are stored as slices in flat textures so every step is one draw. */
const Fl = { on: !1, src: [], acc: 0, t: 0 };
{
  const q = G.level,
    N = q > 1 ? 128 : q ? 96 : 56,
    M = q > 1 ? 128 : q ? 96 : 56,
    TX = q > 1 ? 16 : q ? 12 : 8,
    TY = M / TX,
    CELL = q > 1 ? 2.1 : q ? 2.8 : 4.8,
    HZ = 1 / 60,
    /* turns of the pressure solve. 26, 20 and 14 plain Jacobi turns before; with Chebyshev's weights 12 leave less than half the error of those 26 (tried in numbers over sixty steps
       with houses in the way, at the card's half precision), 10 and 8 are better than the 20 and 14 were */
    JAC = q > 1 ? 12 : q ? 10 : 8,
    RHO = q > 1 ? 0.98 : 0.97;
  const LN = N / 2,
    LM = M / 2,
    LX = q > 1 ? 8 : q ? 8 : 7,
    LY = LM / LX;
  Fl.L = N * CELL;
  Fl.H = M * CELL;
  const com = `
uniform vec4 uO;uniform float uDt;uniform vec3 uWind;
const int N=${N},M=${M},TX=${TX};const float FN=${N}.,FM=${M}.,FX=${TX}.;const vec2 SZ=vec2(${N * TX}.,${N * TY}.);
ivec3 cellAt(){ivec2 f=ivec2(gl_FragCoord.xy),t=f/N;return ivec3(f.x-t.x*N,t.x+t.y*TX,f.y-t.y*N);}
ivec2 at3(ivec3 c){return ivec2((c.y%TX)*N+c.x,(c.y/TX)*N+c.z);}
vec4 F3(sampler2D t,ivec3 c){return texelFetch(t,at3(clamp(c,ivec3(0),ivec3(N-1,M-1,N-1))),0);}
vec2 tu(vec2 p,float s){return(vec2(mod(s,FX),floor(s/FX))*FN+clamp(p,.5,FN-.5))/SZ;}
/* trilinear read; p in cells */
vec4 S3(sampler2D t,vec3 p){float y=clamp(p.y-.5,0.,FM-1.001),s=floor(y);return mix(textureLod(t,tu(p.xz,s),0.),textureLod(t,tu(p.xz,s+1.),0.),y-s);}
bool outb(vec3 p){return any(lessThan(p,vec3(.02)))||p.x>FN-.02||p.z>FN-.02||p.y>FM-.02;}
`;
  let R,
    U,
    ps = {},
    V,
    V2,
    P0,
    P1,
    P2,
    D,
    S0,
    S1,
    S2,
    O,
    C,
    L0,
    L1,
    made = 0;
  const SRC = 8,
    sA = Array.from({ length: SRC }, () => V4(0, 0, 0, 0)),
    sB = Array.from({ length: SRC }, () => V4()),
    sC = Array.from({ length: SRC }, () => V4());
  const make = () => {
    made = 1;
    const w = N * TX,
      h = N * TY,
      o = { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: !1 };
    const near = { ...o, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat };
    [V, V2, S0, S1, S2, C] = Array.from({ length: 6 }, () => Fx.rt(w, h, o));
    /* pressure, and beside it whether a house stands in the cell: one look instead of two */
    [P0, P1, P2] = Array.from({ length: 3 }, () => Fx.rt(w, h, { ...near, format: THREE.RGFormat }));
    D = Fx.rt(w, h, near);
    O = Fx.rt(w, h, near);
    [L0, L1] = [0, 1].map(() => Fx.rt(LN * LX, LN * LY, o));
    Fl.rt = [V, S0, L0];
  };
  const mk = () => {
    U = {
      uO: { value: V4(0, 0, 0, CELL) },
      uDt: { value: HZ },
      uWind: { value: V3(-3, 0, -2) },
      uSn: { value: 0 },
      uSa: { value: sA },
      uSb: { value: sB },
      uSc: { value: sC },
      tV: { value: null },
      tS: { value: null },
      tT: { value: null },
      tP: { value: null },
      tQ: { value: null },
      uW: { value: 1 },
      tO: { value: null },
      tC: { value: null },
      tL: { value: null },
      uShift: { value: V3() },
      uRs: { value: 0 },
      uSk: { value: V3(0.5, 1, 0.42) },
    };
    const p = (k, fs, o = {}) => {
      ps[k] = Fx.pass(com + fs, U, { g: !0, ...o });
      return ps[k];
    };
    const SR = `uniform int uSn;uniform vec4 uSa[8],uSb[8],uSc[8];uniform float uRs;
   float sw(vec3 w,int i){vec3 d=w-uSa[i].xyz;float r=uSa[i].w,l=length(d*vec3(1.,1.15,1.));if(l>r*1.5)return 0.;float n=T3(w*.021+vec3(uRs*.13,float(i)*.31,uRs*.07)).r*.6+T3(w*.07+uRs*.3).g*.4;return smoothstep(r*1.25,r*.35,l+(n-.55)*r*1.5);}`;
    p(
      'obs',
      'void main(){ivec3 c=cellAt();if(c.y>=M){gl_FragColor=vec4(0.);return;}vec3 w=uO.xyz+(vec3(c)+.5)*uO.w;float h=textureLod(tHm,huv(w.xz),0.).r;gl_FragColor=vec4(w.y<max(h,0.)?1.:0.,0.,0.,1.);}',
    );
    p(
      'curl',
      `uniform sampler2D tV;void main(){ivec3 c=cellAt();if(c.y>=M)discard;vec3 x0=F3(tV,c-ivec3(1,0,0)).xyz,x1=F3(tV,c+ivec3(1,0,0)).xyz,y0=F3(tV,c-ivec3(0,1,0)).xyz,y1=F3(tV,c+ivec3(0,1,0)).xyz,z0=F3(tV,c-ivec3(0,0,1)).xyz,z1=F3(tV,c+ivec3(0,0,1)).xyz;vec3 w=.5*vec3((y1.z-y0.z)-(z1.y-z0.y),(z1.x-z0.x)-(x1.z-x0.z),(x1.y-x0.y)-(y1.x-y0.x));gl_FragColor=vec4(w,length(w));}`,
    );
    /* carry momentum along, add lift, swirl and whatever is being thrown in */
    p(
      'vel',
      SR +
        `uniform sampler2D tV,tS,tC,tO;void main(){ivec3 c=cellAt();if(c.y>=M)discard;vec3 p=vec3(c)+.5;if(F3(tO,c).r>.5){gl_FragColor=vec4(0.);return;}
   vec3 v0=F3(tV,c).xyz,q=p-v0*uDt/uO.w*.5;q=p-S3(tV,q).xyz*uDt/uO.w;vec3 v=outb(q)?mix(v0,uWind,.2)*.96:S3(tV,q).xyz;vec4 s=F3(tS,c);vec3 w=uO.xyz+p*uO.w;
   v.y+=uDt*(34.*min(s.r,1.5)-5.2*s.b/(1.+s.b*.6)*(1.-min(s.r*2.,1.)));
   /* where nothing turns there is nothing to add, and where nothing burns and no soot hangs the noise is not needed */
   vec3 cu=F3(tC,c).xyz;if(dot(cu,cu)>0.){float g0=F3(tC,c-ivec3(1,0,0)).w,g1=F3(tC,c+ivec3(1,0,0)).w,h0=F3(tC,c-ivec3(0,1,0)).w,h1a=F3(tC,c+ivec3(0,1,0)).w,k0=F3(tC,c-ivec3(0,0,1)).w,k1=F3(tC,c+ivec3(0,0,1)).w;vec3 g=vec3(g1-g0,h1a-h0,k1-k0);g/=length(g)+.02;v+=cross(g,cu)*uDt*(5.+7.*min(s.r,1.));}
   float nk=min(s.r*1.4+s.g*.25,1.2);if(nk>0.){vec3 n=T3(w*.013+vec3(0.,-uT*.05,uT*.02)).rgb-vec3(.5,.55,.5),n2=T3(w*.041+vec3(uT*.07,-uT*.12,0.)).gbr-vec3(.55,.5,.5);v+=(n*26.+n2*22.)*uDt*nk;}
   v+=(uWind-v)*uDt*(.06+.25*smoothstep(FN*.5-9.,FN*.5,max(abs(p.x-FN*.5),abs(p.z-FN*.5))));v*=1.-uDt*.12;
   for(int i=uZ;i<uSn;i++){float k=sw(w,i);if(k>0.){vec3 d=normalize(w-uSa[i].xyz+1e-3);v=mix(v,uSb[i].xyz+d*uSb[i].w,min(1.,k*uDt*22.));}}
   float l=length(v);if(l>150.)v*=150./l;gl_FragColor=vec4(v,0.);}`,
    );
    p(
      'div',
      `uniform sampler2D tV,tS,tO;void main(){ivec3 c=cellAt();if(c.y>=M)discard;if(F3(tO,c).r>.5){gl_FragColor=vec4(0.);return;}
   #define VV(o,a) (F3(tO,c+o).r>.5?0.:F3(tV,c+o).a)
   float d=.5*(VV(ivec3(1,0,0),x)-VV(ivec3(-1,0,0),x)+(c.y==M-1?F3(tV,c).y:VV(ivec3(0,1,0),y))-(c.y==0?0.:VV(ivec3(0,-1,0),y))+VV(ivec3(0,0,1),z)-VV(ivec3(0,0,-1),z));
   vec4 s=F3(tS,c);/* burning gas expands */d-=min(s.a,1.6)*smoothstep(.12,.3,s.r)*uO.w*2.3;gl_FragColor=vec4(d,0.,0.,1.);}`,
    );
    /* the first turn reads what is a house and writes it beside the pressure; the others have both in one look. Neighbours: the next texel, or the next slice */
    p(
      'jac0',
      `uniform sampler2D tP,tT,tO;float g(ivec3 c,ivec3 o,float m){ivec3 k=c+o;if(k.x<0||k.z<0||k.x>=N||k.z>=N||k.y>=M)return 0.;if(k.y<0||F3(tO,k).r>.5)return m;return F3(tP,k).r;}
   void main(){ivec3 c=cellAt();float m=F3(tP,c).r;gl_FragColor=vec4((g(c,ivec3(1,0,0),m)+g(c,ivec3(-1,0,0),m)+g(c,ivec3(0,1,0),m)+g(c,ivec3(0,-1,0),m)+g(c,ivec3(0,0,1),m)+g(c,ivec3(0,0,-1),m)-F3(tT,c).r)/6.,F3(tO,c).r,0.,1.);}`,
    );
    const near6 = `ivec2 f=ivec2(gl_FragCoord.xy),t=f/N;ivec3 c=ivec3(f.x-t.x*N,t.x+t.y*TX,f.y-t.y*N);
   vec2 e=texelFetch(tP,f,0).rg;`,
      six = `vec2 xp=c.x==N-1?vec2(0.):texelFetch(tP,f+ivec2(1,0),0).rg,xm=c.x==0?vec2(0.):texelFetch(tP,f-ivec2(1,0),0).rg,zp=c.z==N-1?vec2(0.):texelFetch(tP,f+ivec2(0,1),0).rg,zm=c.z==0?vec2(0.):texelFetch(tP,f-ivec2(0,1),0).rg,
    yp=c.y==M-1?vec2(0.):texelFetch(tP,t.x==TX-1?f+ivec2(-N*(TX-1),N):f+ivec2(N,0),0).rg,ym=c.y==0?vec2(0.,1.):texelFetch(tP,t.x==0?f+ivec2(N*(TX-1),-N):f-ivec2(N,0),0).rg;
   #define PP(q) (q.g>.5?e.r:q.r)
`;
    p(
      'jac',
      `uniform sampler2D tP,tQ,tT;uniform float uW;void main(){${near6}
   if(e.g>.5){gl_FragColor=vec4(e,0.,1.);return;}${six}   float o=texelFetch(tQ,f,0).r;gl_FragColor=vec4(uW*((PP(xp)+PP(xm)+PP(yp)+PP(ym)+PP(zp)+PP(zm)-texelFetch(tT,f,0).r)/6.-o)+o,0.,0.,1.);}`,
    );
    p(
      'prj',
      `uniform sampler2D tV,tP;void main(){${near6}
   if(e.g>.5){gl_FragColor=vec4(0.);return;}${six}   vec3 v=texelFetch(tV,f,0).xyz-.5*vec3(PP(xp)-PP(xm),PP(yp)-PP(ym),PP(zp)-PP(zm));
   if(xp.g>.5)v.x=min(v.x,0.);if(xm.g>.5)v.x=max(v.x,0.);if(zp.g>.5)v.z=min(v.z,0.);if(zm.g>.5)v.z=max(v.z,0.);if(ym.g>.5)v.y=max(v.y,0.);if(yp.g>.5)v.y=min(v.y,0.);gl_FragColor=vec4(v,0.);}`,
    );
    /* heat, soot, dust and fuel are moved with an error-correcting scheme so detail survives */
    p(
      'ad1',
      'uniform sampler2D tV,tS;void main(){ivec3 c=cellAt();if(c.y>=M)discard;vec3 p=vec3(c)+.5,q=p-S3(tV,p-F3(tV,c).xyz*uDt/uO.w*.5).xyz*uDt/uO.w;gl_FragColor=outb(q)?vec4(0.):S3(tS,q);}',
    );
    p(
      'ad2',
      'uniform sampler2D tV,tS;void main(){ivec3 c=cellAt();if(c.y>=M)discard;vec3 p=vec3(c)+.5,q=p+S3(tV,p+F3(tV,c).xyz*uDt/uO.w*.5).xyz*uDt/uO.w;gl_FragColor=outb(q)?F3(tS,c):S3(tS,q);}',
    );
    p(
      'ad3',
      SR +
        `uniform vec3 uSk;uniform sampler2D tV,tS,tT,tC,tO;void main(){ivec3 c=cellAt();if(c.y>=M)discard;if(F3(tO,c).r>.5){gl_FragColor=vec4(0.);return;}vec3 p=vec3(c)+.5;vec4 s=F3(tT,c),s0=F3(tS,c),s2=F3(tC,c);/* nothing here and nothing that came from here: the air stays clean */if(any(greaterThan(s+s0+s2,vec4(0.)))){vec3 q=p-S3(tV,p-F3(tV,c).xyz*uDt/uO.w*.5).xyz*uDt/uO.w;
   if(!outb(q)){vec4 k=s+.5*(s0-s2);ivec3 b=ivec3(floor(q-.5));vec4 lo=vec4(1e9),hi=vec4(-1e9);for(int i=uZ;i<8;i++){vec4 e=F3(tS,b+ivec3(i&1,(i>>1)&1,i>>2));lo=min(lo,e);hi=max(hi,e);}s=clamp(k,lo,hi);}}
   vec3 w=uO.xyz+p*uO.w;for(int i=uZ;i<uSn;i++){float k=sw(w,i);if(k>0.)s+=uSc[i]*k*uDt;}
   float b=s.a*smoothstep(.08,.24,s.r)*min(1.,uDt*2.7);s.a-=b;s.r+=b*2.3;s.g+=b*uSk.x;
   float e=smoothstep(.0,.9,s.r);s.r-=uDt*uSk.y*(.06+s.r*.2+s.r*s.r*s.r*s.r*.42)*(1.-.4*smoothstep(.4,2.,s.g));s.g*=1.-uDt*(.16+(uSk.y-1.)*.5);s.b*=1.-uDt*(.14+(uSk.y-1.)*.45);s.a*=1.-uDt*(.12+(uSk.y-1.)*.6);s.r=min(s.r,2.4);void(e);
   float bd=min(min(p.x,FN-p.x),min(p.z,FN-p.z));bd=min(bd,FM-p.y);s*=mix(.9,1.,smoothstep(0.,7.,bd));gl_FragColor=max(s,0.);}`.replace(
          'void(e);',
          '',
        ),
    );
    p(
      'mov',
      'uniform sampler2D tS;uniform vec3 uShift;void main(){ivec3 c=cellAt()+ivec3(uShift);if(c.y-int(uShift.y)>=M||any(lessThan(c,ivec3(0)))||c.x>=N||c.z>=N||c.y>=M){gl_FragColor=vec4(0.);return;}gl_FragColor=F3(tS,c);}',
    );
    /* light reaching each point: sun and sky through the smoke, and the glow of the fire spreading inside it */
    const lg = `const int LN=${LN},LM=${LM},LX=${LX};const vec2 LS=vec2(${LN * LX}.,${LN * LY}.);
   vec2 lt(vec2 p,float s){return(vec2(mod(s,float(LX)),floor(s/float(LX)))*float(LN)+clamp(p,.5,float(LN)-.5))/LS;}
   vec4 L3(sampler2D t,vec3 p){float y=clamp(p.y-.5,0.,float(LM)-1.001),s=floor(y);return mix(textureLod(t,lt(p.xz,s),0.),textureLod(t,lt(p.xz,s+1.),0.),y-s);}`;
    Fl.lg = lg;
    p(
      'lit',
      lg +
        `uniform sampler2D tS,tL,tO;void main(){ivec2 f=ivec2(gl_FragCoord.xy),t=f/LN;int sl=t.x+t.y*LX;if(sl>=LM)discard;vec3 lp=vec3(f.x-t.x*LN,sl,f.y-t.y*LN)+.5,p=lp*2.;
   float a=0.,u=0.,l=1.6;vec3 q=p;for(int i=uZ;i<13;i++){q+=uSun*l;if(outb(q))break;vec4 s=S3(tS,q);a+=(s.g*1.25+s.b*.8)*l;l*=1.2;}q=p;l=2.2;for(int i=uZ;i<7;i++){q+=vec3(.13,1.,.09)*l;if(outb(q))break;vec4 s=S3(tS,q);u+=(s.g*1.25+s.b*.8)*l;l*=1.35;}
   vec4 s=S3(tS,p);float e=pow(clamp(s.r-.18,0.,1.5),2.)*1.7;float g=(L3(tL,lp+vec3(1.3,0,0)).b+L3(tL,lp-vec3(1.3,0,0)).b+L3(tL,lp+vec3(0,1.3,0)).b+L3(tL,lp-vec3(0,1.3,0)).b+L3(tL,lp+vec3(0,0,1.3)).b+L3(tL,lp-vec3(0,0,1.3)).b)/6.;
   gl_FragColor=vec4(exp(-a*.34),exp(-u*.22),max(g*.945,0.)*(1.-.02*s.g)+e*.13,1.);}`,
    );
    /* what the camera sees */
    const m = Fx.pass(
      `uniform vec3 uEyC;uniform mat4 uIVP;uniform sampler2D tZ,tV,tS,tL;uniform float uFire,uFr,uSub;uniform vec3 uSk;` +
        com +
        lg +
        `
  vec3 wpos(vec2 u,float z){vec4 c=uIVP*vec4(u*2.-1.,z*2.-1.,1.);return c.xyz/c.w+uEyC;}
  vec3 heat(float t){vec3 a=mix(vec3(.7,.03,.002),vec3(1.,.17,.015),smoothstep(.12,.5,t));a=mix(a,vec3(1.,.38,.06),smoothstep(.45,1.,t));a=mix(a,vec3(1.,.6,.2),smoothstep(.95,1.5,t));return mix(a,vec3(1.,.8,.48),smoothstep(1.5,2.3,t));}
  void main(){float z=textureLod(tZ,vUv,0.).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=.9999999)D=1e9;vec3 B=vec3(FN,FM,FN)*uO.w,a=(uO.xyz-ro)/rd,b=(uO.xyz+B-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,min(mx.y,mx.z)),D);if(t1<=t0)discard;
   float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715)))),len=t1-t0,dt=max(len/float(VS),uO.w*.42),t=t0+dt*j;vec3 C=vec3(0.);float T=1.;float mu=max(dot(rd,uSun),0.),ph=.55+1.5*pow(mu,6.);float f0=fract(uT/1.1),f1=fract(uT/1.1+.5),w0=1.-abs(f0*2.-1.);
   for(int i=uZ;i<VS;i++){if(t>t1)break;vec3 p=ro+rd*t,c=(p-uO.xyz)/uO.w;vec4 s=S3(tS,c);if(s.r+s.g+s.b<.012){t+=dt*1.5;continue;}
    vec3 v=S3(tV,c).xyz;c-=v*uSub/uO.w;s=S3(tS,c);
    /* fine structure below the grid size rides on the flow in two overlapping phases */
    /* never carried further than a few metres: a fast blast would draw the pattern out into fur */
    vec3 vv=v*min(1.,11./max(length(v),.01));vec3 q0=p-vv*(f0-.5)*1.1,q1=p-vv*(f1-.5)*1.1;vec4 a0=T3(q0*.034),b0=T3(q0*.093+.3),a1=T3(q1*.034+.37),b1=T3(q1*.093+.61);
    /* folds within folds: the large ones bend the small ones */float n0=a0.r*.4+b0.g*.34+T3(q0*.23+.7+b0.rgb*.22).r*.26,n1=a1.r*.4+b1.g*.34+T3(q1*.23+.1+b1.rgb*.22).r*.26,n=mix(n1,n0,w0);
    float fi=T3(p*.71-vv*(f0-.5)*.3).g*w0+T3(p*.71+.41-vv*(f1-.5)*.3).g*(1.-w0);n+=(fi-.5)*.3*smoothstep(260.,40.,t);
    float er=(1.-n)*1.75-.42;float so=max(s.g-er*.42*smoothstep(1.6,.1,s.g),0.)*(.55+n),du=max(s.b-er*.3*smoothstep(1.3,.1,s.b),0.)*(.6+.8*n),h=max(s.r+(n-.52)*1.35*smoothstep(.05,.45,s.r),0.);
    float fo=smoothstep(.2,.7,h)*uSk.z,ds=so*.95+du*.5+fo;if(ds>.004){vec4 L=L3(tL,c*.5);float k=1.-exp(-ds*dt*.26);
     vec3 al=(vec3(.055,.05,.047)*so*1.15+vec3(.44,.405,.35)*du*.62)/max(so*1.15+du*.62,1e-3);
     float nf=smoothstep(5.,38.,t);vec3 li=al*(uSunC*L.r*ph*.42+uAmb*.6*L.g+uSide*.22*(.3+.7*L.g))+(al*vec3(1.,.36,.08)*1.5+vec3(1.,.25,.04)*.03)*L.b*uFire*(.2+.8*nf);
     /* never white all over: the hottest is a deep yellow, with dark folds between */float he=h/(1.+max(h-.6,0.)*1.25);float cr=smoothstep(.3,.78,n);vec3 em=heat(he*(.62+.5*cr))*pow(max(he-.1,0.),1.7)*uFire*.52*(1.-.38*uNt)*(.13+1.5*cr*cr)*(.42/uSk.z*.62+.38);
     /* with the camera in the middle of it: the glow of the first metres would paint whatever is near one flat orange, while the smoke puffs behind cover the same glow everywhere else */
     C+=T*k*(li+em*nf);T*=1.-k*(1.-.25*smoothstep(.5,1.4,h));if(T<.012)break;}
    t+=dt;}
   vec3 pm=ro+rd*(t0+min(len,60.));gl_FragColor=vec4(min(C,vec3(6e3)),T);}`,
      { ...U, uEyC: Fx.U.uEyC, uIVP: Fx.U.uIVP, tZ: Fx.U.tZ, uFire: Fx.U.uFire, uFr: Fx.U.uFr, uSub: { value: 0 } },
      { g: !0, d: { VS: q > 1 ? 150 : q ? 110 : 70 } },
    );
    Fx.over(m);
    ps.see = m;
  };
  Fl.init = (r) => {
    R = r;
    mk();
  };
  const go = (k, t, s) => {
    for (const n in s) U[n].value = s[n].texture;
    Fx.run(ps[k], t);
  };
  const clr = (t) => {
    R.setRenderTarget(t);
    R.setClearColor(0, 0);
    R.clear();
  };
  /* place the volume so the action has room to rise and to run on in the direction of flight */
  Fl.begin = (p, dir) => {
    if (!ps.see) return;
    const sm = G.smk;
    /* with little smoke chosen: a flash that is gone in a second or two, thin enough to see the crash through it, and almost no soot */
    U.uSk.value.set(mix(0.022, 0.5, sm), mix(3.3, 1, sm), mix(0.13, 0.42, sm));
    ps.see.uniforms.uSk = U.uSk;
    if (!made) make();
    const L = Fl.L;
    const c = p.clone().addScaledVector(dir || V3(), Math.min(70, L * 0.24));
    Fl.o = V3(
      Math.round((c.x - L / 2) / CELL) * CELL,
      Math.max(0, Math.round((p.y - Fl.H * 0.42) / CELL) * CELL),
      Math.round((c.z - L / 2) / CELL) * CELL,
    );
    U.uO.value.set(Fl.o.x, Fl.o.y, Fl.o.z, CELL);
    const o = R.getRenderTarget();
    for (const t of [V, V2, S0, S1, S2, C, P0, P1, P2, D, L0, L1]) clr(t);
    R.setRenderTarget(o);
    Fl.on = !0;
    Fl.t = 0;
    Fl.acc = 0;
    Fl.idle = 0;
    Fl.src.length = 0;
    Fl.ob = 0;
    Fl.last = 0;
  };
  Fl.stop = () => {
    Fl.on = !1;
    Fl.src.length = 0;
    Fx.U.uFl0.value.w = 0;
  };
  Fl.has = (p) =>
    Fl.on &&
    p.x > Fl.o.x + 4 &&
    p.z > Fl.o.z + 4 &&
    p.x < Fl.o.x + Fl.L - 4 &&
    p.z < Fl.o.z + Fl.L - 4 &&
    p.y > Fl.o.y - 6 &&
    p.y < Fl.o.y + Fl.H - 4;
  /* o: p centre, r radius, v velocity, x outward speed, T heat, s soot, d dust, f fuel (per second), l seconds; fn may move it */
  Fl.add = (o) => {
    if (!Fl.on) return !1;
    Fl.src.push({ t: 0, ...o });
    return !0;
  };
  Fl.tick = (dt) => {
    if (!Fl.on) return;
    Fl.acc += dt;
    Fl.t += dt;
    for (const s of Fl.src) {
      s.t += dt;
      s.fn?.(s, dt);
    }
    Fl.src = Fl.src.filter((s) => s.t < s.l);
  };
  const step = (h) => {
    let n = 0;
    const L = Fl.src.map((s) => [s.r * s.r * s.r * (s.f + s.T + s.d * 0.3 + 0.1), s]).sort((a, b) => b[0] - a[0]);
    for (const [, s] of L) {
      if (n >= SRC) break;
      const k = s.l > 1.5 ? Math.min(1, ((s.l - s.t) / s.l) * 2.5) : 1;
      sA[n].set(s.p.x, s.p.y, s.p.z, s.r);
      sB[n].set(s.v?.x || 0, s.v?.y || 0, s.v?.z || 0, s.x || 0);
      sC[n].set(s.T * k, s.s * k, s.d * k, s.f * k);
      n++;
    }
    U.uSn.value = n;
    U.uRs.value = G.t;
    U.uDt.value = h;
    if (Fl.ob <= 0) {
      Fl.ob = 0.25;
      go('obs', O, {});
    }
    Fl.ob -= h;
    go('curl', C, { tV: V });
    go('vel', V2, { tV: V, tS: S0, tC: C, tO: O });
    go('div', D, { tV: V2, tS: S0, tO: O });
    /* P1 is the turn before, P0 the last one */
    {
      go('jac0', P1, { tP: P0, tT: D, tO: O });
      const t = P0;
      P0 = P1;
      P1 = t;
    }
    for (let i = 1, w = 2 / (2 - RHO * RHO); i < JAC; i++, w = 1 / (1 - (RHO * RHO * w) / 4)) {
      U.uW.value = w;
      go('jac', P2, { tP: P0, tQ: P1, tT: D });
      const t = P1;
      P1 = P0;
      P0 = P2;
      P2 = t;
    }
    go('prj', V, { tV: V2, tP: P0 });
    go('ad1', S1, { tV: V, tS: S0 });
    go('ad2', S2, { tV: V, tS: S1 });
    go('ad3', V2, { tV: V, tS: S0, tT: S1, tC: S2, tO: O });
    const t = S0;
    S0 = V2;
    V2 = t;
    go('lit', L1, { tS: S0, tL: L0 });
    const l = L0;
    L0 = L1;
    L1 = l;
  };
  Fl.shift = (dx, dy, dz) => {
    U.uShift.value.set(dx, dy, dz);
    go('mov', V2, { tS: V });
    let t = V;
    V = V2;
    V2 = t;
    go('mov', S1, { tS: S0 });
    t = S0;
    S0 = S1;
    S1 = t;
    clr(P0);
    clr(P1);
    clr(L0);
    Fl.o.x += dx * CELL;
    Fl.o.y += dy * CELL;
    Fl.o.z += dz * CELL;
    U.uO.value.set(Fl.o.x, Fl.o.y, Fl.o.z, CELL);
    Fl.ob = 0;
  };
  Fl.flush = () => {
    if (!Fl.on) return;
    const o = R.getRenderTarget();
    while (Fl.acc >= HZ) {
      step(HZ);
      Fl.acc -= HZ;
    }
    R.setRenderTarget(o);
  };
  /* called once per drawn frame, inside the pipeline */
  Fl.draw = (C0) => {
    if (!Fl.on) return;
    const o = R.getRenderTarget();
    /* a slow picture used to be cut into two or three steps of thirty-five full passes each, which made the next one slower still. Now one longer step
       (never more than a thirtieth of a second at once), and two only when it is really late */
    let n = 0;
    while (Fl.acc >= HZ && n++ < 2) {
      const h = Fl.acc >= HZ * 1.6 ? Math.min(Fl.acc, HZ * 2.1) : HZ;
      step(h);
      Fl.acc -= h;
    }
    if (Fl.acc > HZ) Fl.acc = 0;
    if (Fl.want !== undefined) {
      const k = Math.round((Fl.want - Fl.o.y) / CELL);
      if (Math.abs(k) >= 10 && Fl.o.y + k * CELL >= 0) {
        Fl.shift(0, clamp(k, -10, 10), 0);
      }
    }
    ps.see.uniforms.uSub.value = Fl.acc;
    U.tS.value = S0.texture;
    U.tV.value = V.texture;
    U.tL.value = L0.texture;
    Fx.run(ps.see, C0);
    Fx.U.uFl0.value.set(Fl.o.x, Fl.o.y, Fl.o.z, 1);
    Fx.U.uFl1.value.set(Fl.o.x + Fl.L, Fl.o.y + Fl.H, Fl.o.z + Fl.L, 0.5);
    R.setRenderTarget(o);
  };
  Fl.dbg = () => ({ S0, V, L0, U, ps });
  Fx.fluid = Fl;
}
