/* The worst day. A warhead comes down over the city: a minute of warning in which nobody can do anything, a light that takes your eyes, a fire
   that rises and turns into the cloud, and a wave that runs out over the streets, slow enough to watch it come.
   The cloud and the wall of dust are volumes, marched in the shader: nothing here is a picture on a card.
   Houses: city.js leans and breaks them in the vertex shader when the wave has passed (uNk, uNk2); City.sunk counts the same, so one can fly
   through where they stood. Near the camera they fall for real (Wd.fell). */
const Nk = { on: 0, ex: 1, t: 0, F: 0 };
{
  const K = Wd.K,
    U = G.u,
    LV = G.level,
    rn = () => Math.random() - 0.5,
    any = (...a) => a[(Math.random() * a.length) | 0],
    v0 = V3(),
    v1 = V3(),
    say = (L, o = {}) => Atc.talk?.(Array.isArray(L) ? L : [L], { pri: 9, wait: 14, ...o }),
    tell = (k, z, e) => Nw.tell?.('nk' + k, z, e, 1),
    Q = { value: V4(0, 0, 0, 0) } /* x, z, seconds since the light, 1 */,
    Sz = { value: V4(400, 40, 120, 90) } /* height of the cap, its ring, how thick, the stem */,
    Gx = { value: V4(0, 0, 0, 0) } /* how far it has rolled, how far the stem has risen, the skirt, how thick all of it still is */,
    Hx = { value: V4(0, 0, 0, 0) } /* heat of the ball, heat in the folds, wave: strength, radius */;
  /* ================= the houses, counted as the card counts them ================= */
  const fr = (v) => v - Math.floor(v),
    ss1 = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
  const sunk = (x, z, sd, y) => {
    const N = U.uNk.value;
    if (N.w < 0.5) return y;
    const P = U.uNk2.value,
      D = Math.hypot(x - N.x, z - N.y),
      t = (N.z - D) / P.z;
    if (t <= 0 || D >= P.y) return y;
    const q = fr(sd * 97.31);
    if (q >= 1 - ss1(P.x, P.y, D)) return y;
    let e = clamp(t / (1.3 + 2.6 * fr(q * 7.7)), 0, 1);
    e *= e;
    const k = fr(q * 13.3);
    return GY + (y - GY) * mix(1, 0.035 + 0.17 * k * k, e);
  };
  /* ================= the cloud ================= */
  const mkCloud = (u, d = {}) => {
    const m = Fx.pass(
      Fx.REC +
        `uniform vec4 uNq,uNs,uNg,uNh,uVk,uVl;/* uVk: height of its foot, how the foot spreads, how thin it is, how near the haze lets it be */
float hill(float r){return 5290.*exp(-pow(max(r,520.)/10300.,.93)*1.32)-5290.*exp(-pow(520./10300.,.93)*1.32);}
vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
/* its shape without the folds: how far outside of everything (metres), for long steps through clear air */
float bare(vec3 q){float r=length(q.xz),h=q.y,Hc=uNs.x,R=uNs.y,rr=uNs.z,rs=uNs.w;float a=length(vec2(r-R*.78,(h-Hc)*1.1))-rr*1.62,b=length(vec2(r*.86,(h-Hc-rr*.12)*1.2))-(R+rr*1.25),u=clamp(h/Hc,0.,1.);
 float c=max(r-rs*(1.+uVk.y*exp(-u*9.)+smoothstep(.5,1.,u))*1.85,h-Hc),Rb=uNg.z,hb=Rb*.11+40.,d=max(r-Rb*1.35,h-hb*2.);return min(min(min(a,b),c),
#ifdef VK
 max(max(r-Rb*1.3,h-hill(r)-1500.),hill(r)-200.-h)
#else
 d
#endif
 );}
/* k: 0 all folds, 1 only the great ones. heat: how close to the burning inside */
float den(vec3 q,float lod,out float heat,out float dust){float r=length(q.xz),h=q.y;heat=0.;dust=0.;
#ifndef VK
 if(h<-2.)return 0.;
#endif
 float Hc=uNs.x,R=uNs.y,rr=uNs.z,rs=uNs.w;vec2 dr=q.xz/max(r,1.);
 /* the cap rolls: up in the middle, out over the top, down at the rim. The folds roll with it */
 vec2 c=vec2(r-R*.78,h-Hc),c2=rot(c,uNg.x);vec3 s=vec3(dr.x*(R*.78+c2.x),c2.y,dr.y*(R*.78+c2.x));float S=rr;
 vec4 n=T3(s/(S*3.4)+.31),m=T3(s/(S*1.35)+.17);float k=n.b*.55+m.g*.45;if(lod<.5){vec4 o=T3(s/(S*.52)),w=T3(s/(S*.21));k=n.b*.46+m.g*.3+o.g*.16+w.g*.08;}
 float dt=1.-length(c*vec2(1.,1.1))/rr,dm=1.-length(vec2(r*.86,(h-Hc-rr*.12)*1.2))/(R*.9+rr*.75),cap=max(dt,dm*1.1)+(k-.48)*2.1;float f=smoothstep(.0,.22,cap);
 heat=clamp(max(dt,dm)*1.2+(.5-k)*2.2,0.,1.)*f;
#ifdef VK
 heat=0.;
#endif
 /* the stem: what the ground gives, drawn up */
 float u=clamp(h/Hc,0.,1.),w=rs*(1.+uVk.y*exp(-u*9.)+smoothstep(.5,1.,u));if(r<w*1.8&&h<Hc){vec3 s2=vec3(q.x,h-uNg.y,q.z);s2.xz=rot(s2.xz,h/900.);vec4 a=T3(s2/(rs*5.5)),b=T3(s2/(rs*2.1));float k2=a.b*.5+b.g*.5;if(lod<.5)k2=a.b*.45+b.g*.35+T3(s2/(rs*.8)).g*.2;float g=1.-r/w+(k2-.48)*1.9,e=smoothstep(.0,.3,g)*.85;if(e>f){f=e;
#ifdef VK
  heat=clamp((1.-r/w)*1.2+(.5-k2)*2.4,0.,1.)*e*exp(-u*7.);
#else
  heat=clamp((1.-r/w)+(.5-k2)*1.6,0.,1.)*e*(.35+.65*u);
#endif
  }dust=max(dust,e*(1.-u*.75));}
#ifdef VK
 /* what is too heavy to rise runs down the slopes, glowing below */{float Rb=uNg.z,g0=h-hill(r);if(r<Rb*1.3&&g0<1500.&&g0>-160.&&r>300.){float an=atan(dr.y,dr.x),lane=T3(vec3(dr.x*.9+.3,dr.y*.9,.37)).g,Rl=Rb*(.45+1.1*lane);vec3 s3=vec3(q.x,g0*1.4-uNg.y*.05,q.z)-vec3(dr.x,0.,dr.y)*uNg.z*.7;vec4 a=T3(s3/3300.),b=T3(s3/1250.);float k3=a.b*.5+b.g*.5;if(lod<.5)k3=a.b*.42+b.g*.36+T3(s3/480.).g*.22;
  float hh=190.+620.*smoothstep(.2,1.,r/Rl),g=1.-max(g0,0.)/hh+(k3-.5)*2.1;g*=smoothstep(1.12,.92,r/Rl);float e=smoothstep(.05,.5,g)*.9;if(e>f){f=e;heat=.55*e*smoothstep(170.,0.,g0)*smoothstep(.52,.7,k3);}dust=max(dust,e);}}
#else
 /* the skirt that runs out over the city from its foot */
 float Rb=uNg.z,hb=Rb*.11+40.;if(r<Rb*1.35&&h<hb*2.){vec3 s3=vec3(dr.x*(r-uNg.z*.8),h*1.3-uNg.y*.12,dr.y*(r-uNg.z*.8));vec4 a=T3(s3/(hb*5.)),b=T3(s3/(hb*1.9));float k3=a.b*.5+b.g*.5;if(lod<.5)k3=a.b*.42+b.g*.36+T3(s3/(hb*.7)).g*.22;
  float g=1.-max(r/Rb,0.)*.55-h/(hb*(.55+.75*smoothstep(.45,1.,r/Rb)))*.8+(k3-.5)*1.9;g*=smoothstep(1.33,1.02,r/Rb);float e=smoothstep(.05,.5,g)*.5;f=max(f,e);dust=max(dust,e*1.6);}
#endif
 return f*uNg.w;}
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=FAR)D=1e9;if(rd.y<0.&&uVk.x<9.)D=min(D,-(ro.y-2.)/rd.y);
 vec3 o=ro-vec3(uNq.x,uVk.x,uNq.y);float RB=max(uNs.y+uNs.z*1.75,uNg.z*1.35),HB=uNs.x+uNs.z*1.9,LB=0.;
#ifdef VK
 LB=hill(uNg.z*1.3)-200.;
#endif
 float A=dot(rd.xz,rd.xz),B=dot(o.xz,rd.xz),C2=dot(o.xz,o.xz)-RB*RB,q=B*B-A*C2;if(q<=0.)discard;q=sqrt(q);float t0=max((-B-q)/A,0.),t1=min((-B+q)/A,D);
 if(abs(rd.y)>1e-4){float a=(LB-o.y)/rd.y,b=(HB-o.y)/rd.y;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}if(t1<=t0)discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.,t=t0,tm=0.,wm=0.;float st=max(uNs.z*.085,14.);t+=st*j;
 float mu=dot(rd,uSun),ph=.55+.45*mu*mu+.9*pow(max(mu,0.),12.);
 for(int i=uZ;i<NS;i++){if(t>t1||T<.02)break;vec3 p=o+rd*t;float g=bare(p);if(g>0.){t+=max(g*.8,st);continue;}
  float he,du,e=den(p,0.,he,du);if(e>.01){float a=1.-exp(-e*st*mix(.026,.011,smoothstep(120.,900.,uNs.z))*uVk.z);
   /* how much cloud lies between here and the sun, and above */float h1a,d1,sh=0.;float L=uNs.z*.3;sh+=den(p+uSun*L,1.,h1a,d1)*L;sh+=den(p+uSun*L*2.4,1.,h1a,d1)*L*1.7;sh+=den(p+uSun*L*5.2,1.,h1a,d1)*L*3.2;float sv=exp(-sh*.0062*uVk.z)+.1*exp(-sh*.0012*uVk.z);
   float ab=den(p+vec3(0.,L*1.1,0.),1.,h1a,d1),sk=.3+.7*exp(-ab*2.3),lo=smoothstep(-.2,1.,p.y/uNs.x);
   vec3 al=mix(mix(vec3(.2,.13,.095),vec3(.5,.44,.39),smoothstep(6.,75.,uNq.z)),vec3(.27,.2,.15),clamp(du,0.,1.));
   vec3 S=al*(uSunC*ph*sv*.34+(uAmb*(.55+.45*lo)+uSide*.6)*sk*.36+uNt*uNt*vec3(.01,.007,.005));
   /* the fire: first all of it, then only what glows through the folds, from white to dull red */
   float H=uNh.x*mix(.3,1.25,he)+uNh.y*pow(smoothstep(.12,1.,he),1.7);vec3 E=(H>0.?vec3(1.,.09+.27*smoothstep(.1,2.4,H)+.5*smoothstep(3.,15.,H),.012+.07*smoothstep(1.,4.,H)+.72*smoothstep(4.,17.,H)):vec3(0.))*H*H;S+=E*uNh.w;if(uVl.w>0.){vec3 lq=p-uVl.xyz;S+=vec3(.62,.6,1.)*uVl.w*exp(-dot(lq,lq)/(1500.*1500.));}
   C+=T*a*S;T*=1.-a;tm+=t*a;wm+=a;}
  t+=st*(e>.01?1.:1.6);}
 if(T>.997)discard;float tt=wm>0.?tm/wm:t1;vec3 at=airT(ro,ro+rd*min(tt,1e5)*uVk.w);vec3 hz=skyL(normalize(vec3(rd.x,max(rd.y,.003),rd.z)));C=C*mix(at,vec3(1.),.25*min(uNh.x,1.))+hz*(1.-at)*(1.-T);gl_FragColor=vec4(min(C,vec3(6e4)),T);}`,
      { ...Fx.U, uVk: { value: V4(4, 1.9, 1, 1) }, uVl: { value: V4(0, 0, 0, 0) }, ...u },
      { g: !0, d: { NS: LV > 1 ? 84 : LV ? 58 : 30, ...d } },
    );
    Fx.over(m);
    return m;
  };
  /* ================= the wave: a wall of dust that stands on the ground, and the thin skin of mist above it ================= */
  const Fq = { value: 0 };
  const mkWall = (u) => {
    const m = Fx.pass(
      Fx.REC +
        `uniform vec4 uNq,uNh;uniform float uExI,uF,uSc;uniform vec3 uA0,uA1;uniform vec4 uTg;
float wall(vec3 q,float F,out float e){q/=uSc;F/=uSc;float r=length(q.xz),h=q.y,x=F-r;e=0.;if(x<-8.||h<0.)return 0.;vec2 d=q.xz/max(r,1.);float ar=uTg.y>0.?atan(d.y*uTg.z-d.x*uTg.w,d.x*uTg.z+d.y*uTg.w)*uTg.y:atan(d.y,d.x)*F/6.28318;/* it rolls over itself as it runs */
 vec3 s=vec3(ar,h,x*1.1);vec4 a=T3(s/vec3(430.,300.,330.)+vec3(0.,-uNq.z*.05,uNq.z*.02)),b=T3(s/vec3(150.,120.,130.)+vec3(0.,-uNq.z*.13,uNq.z*.05)),c=T3(s/vec3(47.,42.,45.)+vec3(0.,-uNq.z*.3,0.));float k=a.b*.45+b.g*.35+c.g*.2;
 float H=(70.+230.*smoothstep(0.,130.,x)*exp(-x/420.))*(.55+.95*a.b),f=smoothstep(-8.,14.,x+(k-.5)*70.)*exp(-max(x-90.,0.)/260.);e=smoothstep(40.,0.,x);return smoothstep(.2,.55,(1.-h/H)*.9*f+(k-.52)*1.7)*f;}
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;bool sky=z>=FAR;if(sky)D=1e9;if(rd.y<0.)D=min(D,-(ro.y-2.)/rd.y);
 vec3 o=ro-vec3(uNq.x,4.,uNq.y);float F=uF,A=dot(rd.xz,rd.xz),B=dot(o.xz,rd.xz),RR=dot(o.xz,o.xz);if(F<150.)discard;vec3 C=vec3(0.);float T=1.;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));
 /* mist in the thin air behind the front: a bubble, seen where one looks along its skin */
 {float b=dot(o,rd),c=dot(o,o)-F*F,q=b*b-c;if(q>0.&&uNh.z>.02){q=sqrt(q);for(int i=uZ;i<2;i++){float t=i==0?-b-q:-b+q;if(t<20.||t>D)continue;vec3 p=o+rd*t,n=p/F;if(p.y<10.)continue;float g=abs(dot(n,rd)),k=T3(p/vec3(1900.,700.,1900.)).b*.6+T3(p/520.).g*.4,a=clamp(.028/(g+.045)-.03,0.,1.)*uNh.z*smoothstep(.25,.6,k)*smoothstep(2600.,300.,p.y);C+=T*a*(uSunC*.2+uAmb*.4+uSide*.25)*airT(ro,ro+rd*t);T*=1.-a;}}}
 /* the wall: only the ring in which it stands is marched, once on this side and once beyond */
 float HW=420.*uSc,Ro=F+10.*uSc,Ri=max(F-640.*uSc,0.);float ty0=0.,ty1=D;if(abs(rd.y)>1e-4){float a=-o.y/rd.y,b=(HW-o.y)/rd.y;ty0=max(min(a,b),0.);ty1=min(max(a,b),D);}else if(o.y>HW)ty1=-1.;
 float qo=B*B-A*(RR-Ro*Ro),qi=B*B-A*(RR-Ri*Ri);if(qo>0.&&ty1>ty0){qo=sqrt(qo);float a0=(-B-qo)/A,a1=(-B+qo)/A,b0=1e9,b1=1e9;if(qi>0.){qi=sqrt(qi);b0=(-B-qi)/A;b1=(-B+qi)/A;}
  for(int s=uZ;s<3;s++){
   if(s==1){/* the city behind the front burns: low smoke that leans with the wind, fires in it */float R2=min(F-250.,uNh.y),qf=B*B-A*(RR-R2*R2);if(uNh.x<=0.||R2<200.||qf<=0.)continue;qf=sqrt(qf);float f0=max((-B-qf)/A,0.),f1=min((-B+qf)/A,D),HF=620.*uSc;if(abs(rd.y)>1e-4){float a=-o.y/rd.y,b=(HF-o.y)/rd.y;f0=max(f0,min(a,b));f1=min(f1,max(a,b));}else if(o.y>HF)continue;if(f1<=f0)continue;
    float n=float(WS),dt=(f1-f0)/n,t=f0+dt*j;for(int i=uZ;i<WS;i++){if(t>f1||T<.03)break;vec3 p=o+rd*t;float r=length(p.xz),ed=smoothstep(R2,R2*.72,r+uTg.x*900.*(T3(p/1300.).b-.4));p/=uSc;vec2 w=p.xz-vec2(.5,.23)*p.y;vec4 a=T3(vec3(w.x/900.,p.y/1700.-uNq.z*.008,w.y/900.)),b=T3(vec3(w.x/260.,p.y/420.-uNq.z*.035,w.y/260.));float hh=p.y/620.,k=a.b*.6+b.g*.4,d=smoothstep(.5+.16*hh,.78,k)*ed*(1.-hh)*smoothstep(0.,1.,uNh.x*uExI);
     float fb0=smoothstep(.6-uTg.x,.78-uTg.x*.7,T3(vec3(p.x/170.,uNq.z*.05,p.z/170.)).g*.55+a.b*.45)*exp(-p.y/38.)*ed*(1.+uTg.x*9.*smoothstep(R2*.5,R2*.86,r));
     float A2=1.-exp(-d*dt*(.0034+.012*uTg.x));vec3 S=vec3(.16,.13,.11)*(uSunC*.16+uAmb*.5+uSide*.4)*(.4+.6*hh)+vec3(1.,.26,.05)*uNh.x*.16*exp(-p.y/160.)*smoothstep(.45,.75,a.b);vec3 at=airT(ro,ro+rd*t),hz=skyL(normalize(vec3(rd.x,max(rd.y,.003),rd.z)));C+=T*(A2*(S*at+hz*(1.-at))+vec3(1.,.3,.055)*fb0*uNh.x*min(dt,60.)*.02*at);T*=1.-A2;t+=dt;}continue;}
   if(uNh.w<=.01)continue;float t0=s==0?a0:max(b1,a0),t1=s==0?min(b0,a1):a1;if(s==2&&qi<=0.)break;t0=max(t0,ty0);t1=min(t1,ty1);if(t1<=t0||uTg.y>0.&&t0>3e4)continue;float n=float(WS),dt=min((t1-t0)/n,70.*uSc),t=t0+dt*j;
   for(int i=uZ;i<WS;i++){if(t>t1||T<.02)break;vec3 p=o+rd*t;float e,d=wall(p,F,e);if(d>.01){float a=1.-exp(-d*dt*.03/uSc*uNh.w),e2,sh=wall(p+uSun*42.*uSc,F,e2)*42.+wall(p+uSun*105.*uSc,F,e2)*75.;float py=p.y/uSc,lt=.18+.82*smoothstep(-30.,230.,py),sv=exp(-sh*.026)+.06;vec3 S=mix(uA0,uA1,smoothstep(0.,250.,py))*(dot(uSunC,vec3(.3,.5,.2))*vec3(1.,.93,.84)*.15*sv+(uAmb*.42+uSide*.4)*lt+uNbc*uNb.w/(F*F+uNb.w)*.03);vec3 at=airT(ro,ro+rd*t),hz=skyL(normalize(vec3(rd.x,max(rd.y,.003),rd.z)));C+=T*a*(S*at+hz*(1.-at));T*=1.-a;}t+=dt;}}}
 if(T>.997)discard;gl_FragColor=vec4(min(C,vec3(6e3)),T);}`,
      { ...Fx.U, uF: { value: 0 }, uSc: { value: 1 }, uTg: { value: V4(0, 0, 1, 0) }, uA0: { value: V3(0.15, 0.125, 0.105) }, uA1: { value: V3(0.31, 0.285, 0.26) }, uNh: { value: V4() }, uExI: { value: 1 }, ...u },
      { g: !0, d: { WS: LV > 1 ? 22 : LV ? 16 : 9 } },
    );
    Fx.over(m);
    return m;
  };
  /* ================= the light that is too much ================= */
  let veil = null;
  const white = (a, c) => {
    if (!veil) {
      veil = document.createElement('div');
      veil.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0';
      document.body.append(veil);
    }
    veil.style.opacity = a < 0.004 ? 0 : a;
    veil.style.display = a < 0.004 ? 'none' : '';
    if (c) veil.style.background = c;
  };
  /* the sound of it: nothing for a long time, then the ground itself */
  const thunder = (I) => {
    const n = Wd.audio();
    if (!n) return;
    const { ac, mas } = n,
      t = ac.currentTime + 0.02,
      L = 16,
      buf = ac.createBuffer(1, ac.sampleRate * L, ac.sampleRate),
      d = buf.getChannelData(0);
    let a = 0,
      b = 0;
    for (let i = 0; i < d.length; i++) {
      const s = i / ac.sampleRate,
        w = rn() * 2;
      a += (w - a) * 0.012;
      b += (w - b) * 0.09;
      const e = Math.exp(-s * 0.3) * (0.6 + 0.4 * Math.sin(s * 5.3 + 2 * Math.sin(s * 1.7))),
        k = Math.exp(-s * 5);
      d[i] = Math.tanh((a * 11 * e + b * 2.6 * k + w * 0.5 * Math.exp(-s * 26)) * 1.5);
    }
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = buf;
    g.gain.value = 0.95 * I;
    s.connect(g).connect(mas);
    s.start(t);
  };
  /* ================= one after another ================= */
  let W = null,
    cl = null,
    wl = null,
    hiT = 0,
    lift = 0;
  const T0 = 34 /* seconds of warning */;
  const spot = () => {
    /* over the middle of the city if that is neither too near nor too far, else ahead */
    const x = -1750,
      z = -2700,
      d = Math.hypot(S.pos.x - x, S.pos.z - z),
      l = Math.hypot(S.vel.x, S.vel.z) || 1,
      vx = S.vel.x / l,
      vz = S.vel.z / l;
    if (d > 6500 && d < 12500) return [x, z];
    let b = [S.pos.x + vx * 9500, S.pos.z + vz * 9500],
      m = -1;
    for (let k = 0; k < 40; k++) {
      const a = Math.atan2(vz, vx) + rn() * 1.5,
        r = 8300 + Math.random() * 2600,
        X = S.pos.x + Math.cos(a) * r,
        Z = S.pos.z + Math.sin(a) * r;
      let q = 0;
      for (let i = 0; i < 9; i++) if (City.cls(X + rn() * 2600, Z + rn() * 2600) === 1) q++;
      q -= Math.hypot(X - x, Z - z) / 5200;
      if (q > m && Math.abs(X) < 17000 && Math.abs(Z) < 15000) (m = q), (b = [X, Z]);
    }
    return b;
  };
  const lit = (t) => {
    /* two peaks: the ball is hidden by its own shock for a moment */
    const a = Math.exp(-Math.max(0, t - 0.06) * 26) * ss(0, 0.05, t),
      b = ss(0.12, 0.75, t) * Math.exp(-Math.max(0, t - 0.9) * 0.42);
    return a * 1.2 + b;
  };
  const front = (t) => 620 * (1 - Math.exp(-t / 0.7)) + 335 * t;
  K.nuke = {
    n: ['核弹', 'The bomb'],
    l: 230,
    go(w) {
      W = w;
      Object.assign(Nk, { on: 1, t: -T0, F: 0, hit: 0, slow: 0, done: 0, bake: 0, x: 0, z: 0 });
      w.s = 1.5;
      w.k = 0;
      Wd.TG.wi = 0;
    },
    step(dt, w) {
      const t = (Nk.t += dt),
        cam = G.cam.position;
      /* ---------- before ---------- */
      if (t < 0) {
        if ((w.s -= dt) < 0) {
          w.s = 9;
          Wd.wail(0.1, 8.5);
        }
        Cars.sl = Math.min(Cars.sl, mix(1, 0.05, ss(-T0 + 4, -T0 + 14, t)));
        const at = [
          [-T0 + 0.5, () => tell(1, '[[全市防空警报]]：雷达发现一枚来历不明的导弹，正飞向东京湾', '[[Air raid warning for the whole city]]: radar has found a missile of unknown origin heading for Tokyo Bay')],
          [-T0 + 2, () => say(['kN1', 'kN2'], { wait: 20 })],
          [-T0 + 13, () => say(['kN3', 'kN4', 'kN5'], { wait: 16 })],
          [-T0 + 12, () => tell(2, '请立即进入地下室或地铁站，[[不要看窗外]]，这不是演习', 'Go to a basement or a subway station now. [[Do not look out of the window]]. This is not a drill')],
          [-9.5, () => say(['kN6'], { wait: 6 })],
          [-4.6, () => say(['kN7'], { wait: 4 })],
        ];
        while (w.k < at.length && t >= at[w.k][0]) at[w.k++][1]();
        /* the place is chosen late, so that it lies before you */
        if (!Nk.x && t > -7) {
          [Nk.x, Nk.z] = spot();
          Q.value.set(Nk.x, Nk.z, -1, 0);
          w.T = Rx.trail?.(1, { life: 26, w: 2.6, gr: 3.2, a: 1.2, step: 60, swirl: 1.2, thin: 0.4, in: 0.02 });
        }
        if (t > -3.4 && Nk.x) {
          /* it comes in from very high, brighter than anything else in the sky */
          const k = clamp((t + 3.4) / 3.4, 0, 1);
          v0.set(Nk.x + (1 - k) * 5200, 420 + (1 - k) * 15000, Nk.z - (1 - k) * 3800);
          if (w.T) Rx.lay(w.T, v0, 1, v1.set(0, -900, 0));
          Fx.emit({ p: v0.clone(), s: 60, type: 4, life: 0.07, a: 2.4, c: [1, 0.86, 0.7], drag: 0 });
        }
        return;
      }
      /* ---------- the light ---------- */
      if (!Nk.done) {
        Nk.done = 1;
        U.uNk.value.set(Nk.x, Nk.z, 0, 1);
        City.sunk = sunk;
        Bl.shake = Math.max(Bl.shake || 0, 0.2);
        Wd.TG.pw = 0.92;
        w.k = 0;
        for (const s of Ic.L || []) if (s && !s.dead && Math.hypot(s.p.x - Nk.x, s.p.z - Nk.z) < 1700) s.dead = 1;
        if (S.alive && Math.hypot(S.pos.x - Nk.x, S.pos.z - Nk.z) < 1500) S.wreckNow(S.pos.clone(), v0.set(S.pos.x - Nk.x, 200, S.pos.z - Nk.z).normalize().clone(), 200, 'air');
      }
      const E = lit(t),
        d = Math.hypot(cam.x - Nk.x, cam.z - Nk.z, cam.y - 500),
        fc = clamp(v0.set(Nk.x - cam.x, 500 - cam.y, Nk.z - cam.z).normalize().dot(G.cam.getWorldDirection(v1)) * 0.5 + 0.5, 0, 1),
        nr = clamp(9000 / d, 0.35, 1.6);
      white(Math.min(1, (t < 0.09 ? 1 : Math.min(1, E * 1.7) * Math.exp(-Math.max(0, t - 0.5) * 1.05)) * (0.4 + 0.6 * fc) * nr), t < 0.7 ? '#fff' : t < 1.6 ? '#fff6e0' : '#ffdcae');
      /* eyes that have seen it see little for a while */
      Nk.ex = mix(0.2, 1, ss(0.4, 9, t)) * (1 + 0.1 * Math.sin(t * 9) * Math.exp(-t));
      U.uNb.value.set(Nk.x, 420 + 60 * t, Nk.z, (900 + 40 * t) ** 2);
      const li = (E * 420 + 9 * Math.exp(-t / 11)) / Math.max(0.05, G.expo);
      U.uNbc.value.set(li, li * mix(0.93, 0.52, ss(0.5, 5, t)), li * mix(0.86, 0.2, ss(0.4, 4, t)));
      /* ---------- the cloud ---------- */
      const T = 95 * (1 - Math.exp(-t / 95)) /* it rises for minutes, slower and slower */,
        rr = 90 + 330 * (1 - Math.exp(-t / 0.5)) + 88 * Math.pow(T, 0.58),
        R = 40 + 78 * Math.pow(T, 0.75),
        Hc = 520 + 118 * Math.pow(T, 0.86);
      Q.value.set(Nk.x, Nk.z, t, 1);
      Sz.value.set(Hc, R, rr, 110 + 40 * Math.pow(T, 0.6));
      Gx.value.set(-(1.1 * Math.pow(t, 0.62)), 74 * Math.pow(t, 0.9), 760 * (1 - Math.exp(-t / 1.8)) + 30 * T, ss(0, 0.12, t) * (1 - 0.75 * ss(170, 228, t)));
      const e0 = 1 / Math.max(0.05, G.expo);
      Hx.value.set(17 * Math.exp(-t * 1.25) + 1.5 * Math.exp(-t / 3.4), 5.2 * Math.exp(-t / 24) * ss(0.2, 2.2, t), 0, e0 * 0.9);
      /* ---------- the wave ---------- */
      /* it is as fast as sound; only while it runs over the streets below you time holds its breath */
      const F0 = Nk.F,
        gap = Math.hypot(cam.x - Nk.x, cam.z - Nk.z) - F0,
        near = ss(1500, 700, gap) * ss(-900, -300, gap) * ss(1500, 500, cam.y),
        sp = t < 1.5 ? (front(t) - front(Math.max(0, t - dt))) / Math.max(dt, 1e-4) : mix(335, 118, near);
      Nk.F = F0 + sp * dt;
      Nk.V = sp;
      Fq.value = U.uNk.value.z = Nk.F;
      Fx.keep = Math.abs(gap) < 800 || t < 1.5 ? 0.6 : 0.9;
      const str = ss(10500, 7000, Nk.F);
      wl.uniforms.uExI.value = 1.4 * G.expo;
      wl.uniforms.uNh.value.set((ss(3, 26, t) * (1 - 0.6 * ss(150, 228, t))) / Math.max(0.05, G.expo), U.uNk2.value.y * 0.86, 0.75 * ss(300, 900, Nk.F) * ss(6200, 3000, Nk.F), str);
      if ((Nk.bake -= dt) < 0) {
        Nk.bake = 0.5;
        if (Nk.F < 6400) City.fresh();
      }
      for (const q of [2600, 5600])
        if (F0 < q + 400 && Nk.F >= q + 400) {
          const r = Math.min(q, U.uNk2.value.y) + 60;
          Fx.rebake?.(Nk.x - r, Nk.z - r, Nk.x + r, Nk.z + r);
        }
      sweep(dt, F0, Nk.F, cam);
      story(t, d, w);
      /* the lid closes: the sun goes out behind what was a city */
      if (t > 26 && !w.sky) {
        w.sky = 1;
        Wd.fade(Wd.SKY.aft[Wd.cold() ? 1 : 0], 28);
      }
      Wd.TG.de = Math.max(0, 1.1 * Math.exp(-Math.max(0, t - 2) / 40) * ss(0, 1, Nk.hit));
      Wd.TG.ro = 0.5 * Wd.TG.de;
      Cars.sl = 0.05;
    },
    end() {
      Nk.stop();
    },
  };
  /* what the wave does where somebody can see it */
  const sweep = (dt, F0, F1, cam) => {
    const dx = cam.x - Nk.x,
      dz = cam.z - Nk.z,
      D = Math.hypot(dx, dz) || 1,
      ux = dx / D,
      uz = dz / D,
      I = clamp(1.3 - F1 / 9000, 0.12, 1.1),
      W2 = W;
    /* streets near by get cars with weight just before it comes */
    if (F1 > D - 900 && F1 < D + 500 && cam.y < 620 && (W2.c = (W2.c || 0) - dt) < 0) {
      W2.c = 0.5;
      const r = F1 - D + 110;
      Wd.carsHere(cam.x + ux * clamp(r, -420, 420), cam.z + uz * clamp(r, -420, 420), 210);
    }
    for (const c of Cars.D) {
      if (c.dead || c.nk === W2) continue;
      const r = Math.hypot(c.x - Nk.x, c.z - Nk.z);
      if (r > F1 || r < F0 - 60) continue;
      c.nk = W2;
      const a = (c.x - Nk.x) / r,
        b = (c.z - Nk.z) / r,
        m = Math.sqrt(1500 / (c.m || 1500)),
        k = I * m * (0.7 + 0.6 * Math.random());
      if (c.mode !== 1) {
        c.mode = 1;
        c.vx = (c.dx || 0) * (c.sp || 0);
        c.vz = (c.dz || 0) * (c.sp || 0);
      }
      c.sl = 0;
      c.vx += a * 34 * k + rn() * 6;
      c.vz += b * 34 * k + rn() * 6;
      c.vy += (6 + 9 * Math.random()) * k;
      c.wx += (b * 5 + rn() * 4) * k;
      c.wz += (-a * 5 + rn() * 4) * k;
      c.wy += rn() * 6 * k;
      Cars.hurt?.(c, 3, 0.3 + 0.5 * Math.random(), rn() > 0 ? 1 : -1);
    }
    /* houses close to the eye come down for real, row by row; every pane goes */
    if (F1 > D - 1000 && F1 < D + 700 && cam.y < 1500 && (W2.h = (W2.h || 0) - dt) < 0) {
      W2.h = 0.16;
      const o = F1 + 12,
        s = rn() * 760,
        x = Nk.x + ux * o - uz * s,
        z = Nk.z + uz * o + ux * s;
      const L = Wd.houses(x, z, 120, 9, 420);
      if (L.length) {
        const c = L.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z))[0],
          dd = Math.hypot(c.x - Nk.x, c.z - Nk.z) || 1,
          a = (c.x - Nk.x) / dd,
          b = (c.z - Nk.z) / dd;
        if (Math.random() < 0.25 + 0.7 * I) Wd.fell(c, a, b, clamp(0.35 + 0.6 * I, 0.3, 1), 12);
        for (const q of L.slice(0, 5)) {
          const p = v0.set(q.x - a * q.w * 0.5, GY + 3 + Math.random() * q.h * 0.8, q.z - b * q.d * 0.5);
          Gt.burst?.('glass', p, { x: a * 30, y: 3, z: b * 30 }, 80, 9, { r: 8 });
          Gt.burst?.('chunk', p, { x: a * 26, y: 6, z: b * 26 }, 24, 8, { r: 7 });
        }
      }
      G.folk?.blast?.(v0.set(x, GY + 1, z), 26, 30);
      /* trees go over as it passes */
      if (cam.y < 260 && Math.abs(F1 - D) < 170)
        for (let k = 0; k < 7; k++) {
          const q = rn() * 300;
          G.folk?.thud?.(V3(Nk.x + ux * F1 - uz * q, GY + 4, Nk.z + uz * F1 + ux * q), 44, 900, 5);
        }
      for (const q of St.S) {
        if (q.kind === 'pier' || q.y0 > GY + 6 || Math.random() < 0.6) continue;
        const r = Math.hypot(q.x - Nk.x, q.z - Nk.z);
        if (r > F1 || r < F0 - 90 || Math.hypot(q.x - cam.x, q.z - cam.z) > 1600) continue;
        St.hit(q, V3(q.x - ux * q.rx * 0.6, GY + (q.h - GY) * (0.1 + 0.4 * Math.random()), q.z - uz * q.rz * 0.6), 6, V3(ux * 44, 4, uz * 44), 0.6);
        break;
      }
    }
    /* the landmarks it reaches first: two of them, no more, or the machine would stand still */
    if ((W2.lm || 0) < 2)
      for (const o of Br.L) {
        if (o.air || o.hit || !o.K?.fixed || o.nk === W2) continue;
        const r = Math.hypot(o.cx - Nk.x, o.cz - Nk.z);
        if (r > F1 || r > 3300 || r < F0 - 200) continue;
        o.nk = W2;
        W2.lm = (W2.lm || 0) + 1;
        const a = (o.cx - Nk.x) / r,
          b = (o.cz - Nk.z) / r;
        for (let k = 0; k < 3; k++) Br.hit(o, V3(o.cx - a * o.cr * 0.25, o.cy * (0.35 + 0.3 * k), o.cz - b * o.cr * 0.25), 11, V3(a * 70, 0, b * 70), 0.8);
        break;
      }
    for (const q of St.S)
      if (q.nk !== W2 && q.h > 90 && q.kind === 'steel') {
        const r = Math.hypot(q.x - Nk.x, q.z - Nk.z);
        if (r > F1 || r > U.uNk2.value.y || r < F0 - 300) continue;
        q.nk = W2;
        if ((W2.st = (W2.st || 0) + 1) > 2) break;
        const a = (q.x - Nk.x) / r,
          b = (q.z - Nk.z) / r;
        for (const k of [0.12, 0.3, 0.55]) St.hit(q, V3(q.x - a * 14 * (1 - k), GY + (q.h - GY) * k, q.z - b * 14 * (1 - k)), 26 - 20 * k, V3(a * 60, 0, b * 60), 0.8);
        break;
      }
    /* and you */
    const P = S.pos,
      dp = Math.hypot(P.x - Nk.x, P.z - Nk.z, P.y - 400);
    if (!Nk.hit && F1 >= dp) {
      Nk.hit = 1e-3;
      const J = clamp(1.35 - dp / 9500, 0.25, 1.2);
      Nk.J = J;
      thunder(clamp(0.5 + J * 0.5, 0.4, 1));
      Bl.shake = Math.max(Bl.shake || 0, 2 * J);
      Bl.flash = Math.max(Bl.flash || 0, 0.05);
      if (S.alive) {
        const a = (P.x - Nk.x) / dp,
          b = (P.z - Nk.z) / dp;
        S.vel.x += a * 34 * J;
        S.vel.z += b * 34 * J;
        S.vel.y += 11 * J;
        S.w.x += (0.7 + rn() * 0.4) * J;
        S.w.z += (rn() > 0 ? 1 : -1) * (1.1 + 0.5 * Math.random()) * J;
        S.w.y += rn() * 0.7 * J;
        S.shake = Math.max(S.shake, 1.6 * J);
        hiT = 5;
        lift = J;
        /* close to it something always gives */
        if (J > 0.72) {
          const L = ['e1', 'e4', 'stL', 'stR', 'woL', 'woR'].filter((q) => Jet.parts[q]?.userData.on),
            q = L[(Math.random() * L.length) | 0];
          if (q && J > 0.85) S.lose(q, P.clone().addScaledVector(S.R, q === 'e1' || q.at(-1) === 'L' ? -18 : 18), V3(a, 0.2, b), S.vel.clone());
        }
        say(['kO6', 'kO7'], { pri: 9, delay: 0.6, wait: 8 });
      }
    }
    if (Nk.hit) Nk.hit = Math.min(1, Nk.hit + dt);
  };
  /* the air behind the front: rough for half a minute, then it is drawn back towards the fire */
  {
    const s0 = S.step;
    S.step = (h) => {
      s0(h);
      if (!Nk.on || !Nk.hit || !S.alive || S.gnd || Rd.on) return;
      const a = Nk.age = (Nk.age || 0) + h,
        k = (lift || 0.5) * Math.exp(-a / 9),
        T = G.t;
      S.w.z += Math.sin(T * 5.7 + 2 * Math.sin(T * 2.1)) * 2.6 * k * h;
      S.w.x += Math.sin(T * 7.9 + 1) * 1.1 * k * h;
      S.vel.y += Math.sin(T * 3.3) * 16 * k * h;
      S.shake = Math.max(S.shake, 0.9 * k);
      const d = Math.hypot(S.pos.x - Nk.x, S.pos.z - Nk.z);
      if (a > 6 && a < 40 && d < 7000) {
        S.vel.x -= ((S.pos.x - Nk.x) / d) * 2.2 * h;
        S.vel.z -= ((S.pos.z - Nk.z) / d) * 2.2 * h;
      }
    };
  }
  const story = (t, d, w) => {
    const L = [
      [1.6, () => S.alive && say(['kO1', 'kO2'], { wait: 7 })],
      [5, () => tell(3, '[[东京上空发生核爆炸]]，冲击波正以每秒三百多米向外扩散', '[[Nuclear explosion over Tokyo]], the blast wave is spreading at more than three hundred metres a second')],
      [8.5, () => S.alive && !Nk.hit && say(['kO3', 'kO4', 'kO5'], { wait: 9 })],
      [30, () => tell(4, '市中心三公里内的建筑[[几乎全部倒塌]]，通讯大面积中断', 'Within three kilometres of the centre [[almost every building is down]]. Most communications are lost')],
      [36, () => S.alive && say(['kO8', 'kO9', 'kO10'], { pri: 7, wait: 20 })],
      [58, () => S.alive && say(['kO13', 'kO14', 'kO15'], { pri: 6, wait: 20 })],
      [64, () => tell(5, '仍能看到这条新闻的人：[[留在室内，关好门窗，打开收音机]]', 'To everybody who still sees this: [[stay inside, close the windows, keep the radio on]]')],
      [84, () => S.alive && say(['kO16'], { pri: 7, wait: 20 })],
      [100, () => S.alive && say(['kO11', 'kO12'], { pri: 5, wait: 20 })],
      [122, () => tell(6, '曙光空军基地跑道完好，[[为所有还在空中的飞机亮着灯]]', 'The runway of Dawn Base is intact. [[Its lights are on for every aircraft still in the air]]')],
    ];
    while (w.k < L.length && t >= L[w.k][0]) L[w.k++][1]();
  };
  /* everything as it was */
  Nk.stop = () => {
    if (!Nk.on && !U.uNk.value.w) return;
    const was = U.uNk.value.w;
    Nk.on = 0;
    Fx.keep = 0;
    Nk.ex = 1;
    Nk.hit = Nk.age = Nk.F = 0;
    U.uNk.value.set(0, 0, 0, 0);
    U.uNb.value.w = 0;
    U.uNbc.value.set(0, 0, 0);
    City.sunk = null;
    City.fresh?.();
    if (was) Fx.rebake?.(Nk.x - 6000, Nk.z - 6000, Nk.x + 6000, Nk.z + 6000);
    Q.value.w = 0;
    white(0);
    Cars.sl = 1;
  };
  const r0 = Wd.reset;
  Wd.reset = () => {
    Nk.stop();
    r0();
  };
  Object.assign(Nk, { mkCloud, mkWall, thunder, sunk, say, tell });
  /* ================= in the picture ================= */
  Nk.init = () => {
    cl = mkCloud({ uNq: Q, uNs: Sz, uNg: Gx, uNh: Hx });
    wl = mkWall({ uNq: Q, uF: Fq });
    Nk.cl = cl;
    Nk.wl = wl;
    const old = Fx.wild;
    Fx.wild = (C) => {
      old?.(C);
      if (!Q.value.w) return;
      /* what is nearer comes last */
      const c = G.cam.position,
        out = Math.hypot(c.x - Nk.x, c.z - Nk.z) > Nk.F;
      if (out) Fx.run(cl, C);
      if (Nk.F > 150) Fx.run(wl, C);
      if (!out) Fx.run(cl, C);
      if (!Fl.on) {
        const r = Sz.value.y + Sz.value.z * 1.7;
        Fx.U.uFl0.value.set(Nk.x - r, 4, Nk.z - r, 1);
        Fx.U.uFl1.value.set(Nk.x + r, Sz.value.x + Sz.value.z * 1.8, Nk.z + r, 0.6);
      }
    };
    const lid = (o) => ({ el: 48, az: 205, haze: 9, lid: 1, ...o });
    Wd.SKY.aft = [
      lid({ k: 'nuke', day: 1, fog: 66, expo: 0.62, nt: 0.55, cov: 0.93, tint: [0.44, 0.32, 0.24], glow: [1.25, 0.72, 0.4] }),
      lid({ k: 'nukeN', fog: 54, expo: 2.7, nt: 1, cov: 0.93, day: 1, tint: [0.06, 0.036, 0.026], glow: [0.24, 0.1, 0.045] }),
    ].map((p) => (Wd.PS.push(p), Wd.PS.length - 1));
    Wd.IC.nuke = 'M12 21v-7M8 21h8M6 12a4 4 0 0 1-.500-7.900A6.500 6.500 0 0 1 18 5a3.600 3.600 0 0 1-.500 7.100c-2 .8-9.500.8-11.500-.100M9.500 14.500c1.600.6 3.400.6 5 0';
  };
  const i0 = Wd.init;
  Wd.init = () => {
    i0();
    Nk.init();
  };
}
