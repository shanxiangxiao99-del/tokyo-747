/* Fire, vapour, trails, missiles, decoys and the gun of the fighters. Nothing here is a picture of fire: flames, blasts and vapour are small volumes
   that light is followed through, trails are bands of real width that thin out and drift. All of it is switched off and costs nothing while there is none. */
const Rx = { M: [], FL: [], BL: [], T: [], n: 0 };
{
  const rn = () => Math.random() - 0.5,
    LV = G.level,
    a = V3(),
    b = V3(),
    c = V3(),
    d = V3(),
    qa = new THREE.Quaternion(),
    Z = V3(0, 0, 1);
  const blend = (m) => {
    m.depthTest = false;
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    return m;
  };
  const CUBE = [-1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1],
    CI = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3];
  const boxes = (N, names) => {
    const g = new THREE.InstancedBufferGeometry(),
      A = {};
    g.setAttribute('position', new THREE.Float32BufferAttribute(CUBE, 3));
    g.setIndex(CI);
    for (const k of names) {
      const t = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
      t.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, t);
      A[k] = t;
    }
    g.instanceCount = 0;
    return { g, A, N, n: 0 };
  };
  const push = (B, ...v) => {
    if (B.n >= B.N) return;
    let i = 0;
    for (const k in B.A) B.A[k].array.set(v[i++], B.n * 4);
    B.n++;
  };
  const flush = (B) => {
    B.g.instanceCount = B.n;
    if (B.n)
      for (const k in B.A) {
        B.A[k]._updateRange.count = B.n * 4;
        B.A[k].needsUpdate = true;
      }
    B.n = 0;
  };
  const HEAD = `varying vec3 vW;varying vec4 vS;uniform sampler2D tZ,tC;uniform vec2 uNF;uniform float uFire,uHid;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float seen(out vec2 u){u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
float grain(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(uT*60.)*5.588,vec2(.06711056,.00583715))));}
`;
  /* ================= small volumes: 0 flat flame of a burner, 1 round flame of a rocket, 2 mist over a wing, 3 cone at the speed of sound, 4 a burning decoy ================= */
  const VO = boxes(40, ['aP', 'aQ', 'aS', 'aH']);
  let VM, XM, TM, X;
  const mkVol = () => {
    VM = blend(
      G.mat(
        `attribute vec4 aP,aQ,aS,aH;flat varying vec4 vA,vB,vD,vH;varying vec3 vW;varying vec4 vS;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vA=aP;vB=aQ;vD=aS;vH=aH;vec3 p=vec3(position.xy*aH.xy,mix(-aH.w,aH.z,position.z*.5+.5));vW=aP.xyz+rq(p,aQ);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);vS=gl_Position;}`,
        `flat varying vec4 vA,vB,vD,vH;${HEAD}
void main(){vec2 u;float l=seen(u);vec3 d=vW-uCam;float D=length(d);d/=D;vec4 iq=vec4(-vB.xyz,vB.w);vec3 ro=rq(uCam-vA.xyz,iq),rd=rq(d,iq);
 vec3 a=(vec3(-vH.xy,-vH.w)-ro)/rd,b=(vH.xyz-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,l*D/vS.w));if(t1<=t0)discard;
 float k=vD.x,F=vD.y,sd=vD.z,al=0.,h=mix(1.,textureLod(tC,u,0.).a,uHid*hidB(vW));vec3 c=vec3(0.);
 if(k>3.5){/* burning metal: a point too bright to look at, a red glow round it. Its light along the line of sight is known exactly */
  vec3 q=-ro;float m=clamp(dot(q,rd),t0,t1);float e=length(ro+rd*m),r=vD.w;float fl=.8+.2*sin(uT*61.+sd*40.)*sin(uT*37.+sd*9.);
  float co=exp(-e*e/(r*r*.09))*42.,ha=r*r/(e*e*16.+r*r*.4)*smoothstep(vH.x,vH.x*.2,e);c=(vec3(1.,.74,.56)*co+vec3(1.,.13,.05)*ha*(.75+.8*uNt))*F*fl;gl_FragColor=vec4(c*uFire*h,0.);return;}
 float dt=(t1-t0)/float(VS),j=grain();vec3 sc=uSunC*.42+uAmb*.55+uSide*.25+uBolt.z*vec3(.6,.7,1.)*.3;
 for(int i=uZ;i<VS;i++){vec3 p=ro+rd*(t0+(float(i)+j)*dt);
  if(k<.5){/* flat jet: 1.05 m wide, a hand's breadths high; bright knots where the shocks cross. By day it is a breath of violet that turns to pale orange, by night a torch */
   float s=p.z/vH.z;if(s<0.){/* what glows inside the nozzle */float e=smoothstep(.5,.2,abs(p.x))*smoothstep(.36,.1,abs(p.y));c+=mix(vec3(1.,.36,.12),vec3(1.,.74,.5),e)*e*F*dt*1.7*smoothstep(-vH.w,-.2,p.z);continue;}
   float wx=.5*(1.-.34*s),wy=mix(.15,.19,F)+.1*s;vec4 n=T3(vec3(p.x*.3+sd,p.y*.3,p.z*.055-uT*2.6+sd));p.xy+=(vec2(n.r,n.g)-.5)*(.02+.3*s*s);
   vec2 q=abs(vec2(p.x/wx,p.y/wy));float e=1.-pow(q.x*q.x*q.x*q.x+q.y*q.y*q.y*q.y,.25);if(e<=0.)continue;
   float w=.78+.1*F,ph=p.z/w+.42,kn=1.-abs(fract(ph)-.5)*2.,dm=smoothstep(.25,.95,kn-(1.-e)*1.1)*exp(-floor(ph)*.3);
   float bd=smoothstep(0.,.5,e)*pow(max(1.-s,0.),1.6)*(.5+.9*(n.b-.2));
   vec3 col=mix(vec3(.2,.22,1.),vec3(1.,.36,.14),smoothstep(.02,.3,s+(1.-e)*.1));
   c+=(col*bd*(.12+1.1*exp(-s*6.))+mix(vec3(.6,.55,1.),vec3(1.,.66,.4),smoothstep(0.,.35,s))*dm*1.9)*F*dt*1.5;al+=(1.-al)*bd*F*dt*.03;}
  else if(k<1.5){/* rocket: a white needle in a sheath that boils */
   float r=vD.w,s=p.z/vH.z;if(s<0.)continue;vec4 n=T3(vec3(p.xy/r*.09+sd,p.z/r*.03-uT*5.));p.xy+=(vec2(n.r,n.b)-.5)*r*(.4+4.*s);
   float R=r*(1.+2.2*sqrt(s)),e=1.-length(p.xy)/R;if(e<=0.)continue;float g=smoothstep(0.,.5,e)*(1.-smoothstep(.3,1.,s));float co=smoothstep(.55,1.,e)*exp(-s*5.);
   c+=(mix(vec3(1.,.5,.16),vec3(1.,.24,.06),s)*g*(.6+n.g)*2.4+vec3(1.,.9,.76)*co*30.)*F*dt/r*.42;al+=(1.-al)*g*.1*F;}
  else if(k<2.5){/* the air over a wing that pulls hard: pressure drops, water comes out of it for an instant. x along the span, z back */
   float s=p.z/vH.z,x=abs(p.x)/vH.x,hh=vH.y*(.18+.5*s)*(1.-.45*x);float n=T3(vec3(p.x*.045+sd,p.y*.09,p.z*.03-uT*1.9)).r*.55+T3(vec3(p.x*.17-sd,p.y*.3,p.z*.1-uT*4.7)).g*.45;
   float e=smoothstep(-.12*vH.y,.02*vH.y,p.y)*smoothstep(hh,hh*.25,p.y)*smoothstep(0.,.16,s-x*.62)*smoothstep(1.,.45,s)*smoothstep(1.,.8,x);
   float q=e*smoothstep(.42-.16*F,.68,n)*F*dt*3.4;c+=(1.-al)*sc*q;al+=(1.-al)*q;}
  else{/* thin skirt where the flow breaks the speed of sound */
   float s=p.z/vH.z,R=(vH.x-(.35+.9*s)*.62)*mix(.2,1.,pow(clamp(s,0.,1.),.62)),r=length(p.xy*vec2(1.,vH.x/vH.y));float n=T3(vec3(atan(p.y,p.x)*.4,s*.7-uT*1.4,sd)).r*.6+T3(vec3(p.xy*.11,p.z*.12-uT*3.)).g*.4;
   float e=smoothstep(.62,.05,abs(r-R)/(.35+.9*s))*smoothstep(0.,.12,s)*smoothstep(1.,.9,s);
   float q=e*smoothstep(.36,.7,n)*F*dt*.75;c+=(1.-al)*sc*q;al+=(1.-al)*q;}
 }
 if(k<1.5)c*=uFire*.55*mix(1.,.62,uNt);gl_FragColor=vec4(c*h,al*h);}`,
        { tr: true, dw: false, side: THREE.BackSide, d: { VS: LV > 1 ? 22 : LV ? 16 : 10 }, u: { tZ: Fx.U.tZ, tC: Fx.U.tC, uHid: Fx.uHid, uNF: Fx.U.uNF, uFire: Fx.U.uFire } },
      ),
    );
    const m = new THREE.Mesh(VO.g, VM);
    m.frustumCulled = false;
    m.renderOrder = -2;
    Fx.fScene.add(m);
    (Fx.extra ??= []).push(VM);
  };
  /* ================= the blast of a warhead: a ball that folds, cools, turns to thin smoke ================= */
  const XO = boxes(4, ['aP', 'aS']);
  const mkBlast = () => {
    XM = blend(
      G.mat(
        `attribute vec4 aP,aS;flat varying vec4 vA,vD;varying vec3 vW;varying vec4 vS;void main(){vA=aP;vD=aS;vW=aP.xyz+position*aP.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);vS=gl_Position;}`,
        `flat varying vec4 vA,vD;${HEAD}
void main(){vec2 u;float l=seen(u);vec3 d=vW-uCam;float D=length(d);d/=D;vec3 ro=uCam-vA.xyz;float R=vA.w,t=vD.x,sz=vD.y,sd=vD.z;
 float bq=dot(ro,d),cq=dot(ro,ro)-R*R,dq=bq*bq-cq;if(dq<=0.)discard;dq=sqrt(dq);float t0=max(-bq-dq,0.),t1=min(-bq+dq,l*D/vS.w);if(t1<=t0)discard;
 float dt=(t1-t0)/float(XS),j=grain(),T=1.;vec3 c=vec3(0.);float age=t/sz*9.,heat=exp(-age*3.4),smk=smoothstep(.06,.55,age);vec3 sun=uSunC*.4,am=uAmb*.42+uSide*.25;
 for(int i=uZ;i<XS;i++){vec3 p=ro+d*(t0+(float(i)+j)*dt);vec3 q=p/R;float r=length(q);
  /* folds: broad ones that roll outwards, torn by finer ones */
  vec3 w=q*(1.35-.35*r)+vec3(sd*3.1,sd*5.3-age*.045,sd);vec4 n=T3(w*.23+.05*q*age),m=T3(w*.61-vec3(0.,age*.05,0.));vec4 f=T3(w*1.7+vec3(sd));
  float bl=n.b*.62+m.g*.42+f.g*.17,s=.86-r+(bl-.6)*mix(1.25,1.75,smk)-smoothstep(.7,1.,r)*.7;
  float de=smoothstep(.0,.16,s);if(de<=0.)continue;
  /* hot where it is deep and fresh, and in the cracks */
  float cr=smoothstep(.62,.38,m.b+f.r*.25-.1),h=clamp(heat*(.62+s*2.3)+cr*heat*1.25-mix(.02,.3,smoothstep(0.,.25,age)),0.,2.2);
  vec3 em=mix(vec3(.55,.04,.004),vec3(1.,.2,.022),smoothstep(.06,.42,h));em=mix(em,vec3(1.,.46,.12),smoothstep(.4,.95,h));em=mix(em,vec3(1.,.82,.56),smoothstep(.95,1.7,h));em*=h*h*(1.6+4.*heat);
  float sg=de*mix(3.6,.95*exp(-max(age-.8,0.)*.7),smk)*dt/R*3.2;float a=1.-exp(-sg);
  /* light from above falls into the smoke a little way */
  float sh=smoothstep(-.3,.55,dot(q,uSun)*.6+s*-.5+.2);vec3 al=mix(vec3(.05,.045,.042),vec3(.16,.15,.145),smk)*(sun*sh*1.7+am);
  c+=T*a*(em*uFire*.62*smoothstep(.0,.05,h)+al);T*=1.-a;if(T<.015)break;}
 float hh=mix(1.,textureLod(tC,u,0.).a,uHid*hidB(vW));gl_FragColor=vec4(c*hh,(1.-T)*hh);}`,
        { tr: true, dw: false, side: THREE.BackSide, d: { XS: LV > 1 ? 44 : LV ? 32 : 18 }, u: { tZ: Fx.U.tZ, tC: Fx.U.tC, uHid: Fx.uHid, uNF: Fx.U.uNF, uFire: Fx.U.uFire } },
      ),
    );
    const m = new THREE.Mesh(XO.g, XM);
    m.frustumCulled = false;
    m.renderOrder = -3;
    Fx.fScene.add(m);
    Fx.extra.push(XM);
  };
  /* ================= trails ================= */
  const NL = 8,
    LL = LV > 1 ? 170 : 110,
    NS = 40,
    LS = 44,
    TN = NL * LL + NS * LS;
  const mkTrail = () => {
    const g = new THREE.BufferGeometry(),
      mk = (n) => {
        const t = new THREE.BufferAttribute(new Float32Array(TN * 2 * n), n);
        t.setUsage(THREE.DynamicDrawUsage);
        return t;
      };
    X = { g, p: mk(4), d: mk(4), w: mk(4) };
    g.setAttribute('position', X.p);
    g.setAttribute('aD', X.d);
    g.setAttribute('aW', X.w);
    const I = [];
    for (let k = 0, o = 0; k < NL + NS; k++) {
      const n = k < NL ? LL : LS;
      for (let i = 0; i < n - 1; i++) {
        const v = (o + i) * 2;
        I.push(v, v + 1, v + 3, v, v + 3, v + 2);
      }
      Rx.T.push({ o, n, P: [], on: 0, long: k < NL });
      o += n;
    }
    g.setIndex(I);
    TM = blend(
      G.mat(
        `attribute vec4 aD,aW;varying vec4 vC;varying vec3 vW;varying vec4 vS;flat varying float vK;
void main(){vec3 p=position.xyz,e=p-uCam;float D=length(e);vec3 s=cross(aD.xyz,e/max(D,.1));float sl=length(s);s=sl>.001?s/sl:vec3(0.);float sd=aD.w,w=max(aW.x,D*.00055);vC=vec4(sd,aW.y*aW.x/w,aW.z,w);vK=aW.w;
 /* seen end-on the band would turn into a line: there it is thicker instead */
 p+=s*sd*w*1.25;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vS=gl_Position;/* one corner alone must never be thrown away: the band would be drawn right across the picture to where it was thrown. Without density it is not seen anyway */}`,
        `varying vec4 vC;flat varying float vK;${HEAD}
void main(){vec2 u;float l=seen(u),x=vC.x*1.25;if(vS.w>l+vC.w)discard;float ch=1.-x*x;bool va=vK>.5&&vK<1.5;if(ch<=0.&&va)discard;
 /* folds measured in metres along it and across it, so that nothing is drawn out as it widens */
 vec3 q=vec3(vC.z,x*vC.w*1.6,vC.w*.7+uT*.25);float n=T3(q*.034+.37).b*.5+T3(q*.081).r*.5,f=T3(q*.2+.11).g;
 float a;if(va&&vK>1.3){/* the vapour behind Zero: torn into wisps, thin places and gaps in it, the rim eaten away */float w1=T3(vec3(vC.z*.045,x*vC.w*.35,uT*.12)).b,w2=T3(vec3(vC.z*.16,x*vC.w*.9,3.+uT*.3)).r;float g=smoothstep(.22,.62,w1*.62+w2*.38);a=vC.y*pow(max(ch,0.),1.3)*(.12+.88*g)*(.6+1.5*w2);}else if(va)a=vC.y*ch*ch*(.5+.9*n);else{/* smoke: the rim is torn, the middle is thick */float r=abs(x)+(n-.5)*.95+(f-.5)*.45;a=vC.y*smoothstep(1.,.25,r);}
 a*=clamp((l-vS.w)/max(vC.w*.6,.05)+.5,0.,1.)*(vK>1.3&&vK<1.5?smoothstep(1.5,10.,vS.w):smoothstep(5.,75.,vS.w));if(a<.002)discard;a=1.-exp(-a);
 vec3 V=normalize(vW-uCam);float fw=pow(max(dot(V,uSun),0.),6.);vec3 c=(uSunC*(.3+.55*fw+.12*(f-.4))+uAmb*.45+uSide*.28+uBolt.z*vec3(.6,.7,1.)*.3)*(vK>2.5?.34:vK>1.5?.06:.82);
 float h=mix(1.,textureLod(tC,u,0.).a,uHid*hidB(vW));gl_FragColor=vec4(aerial(c,uCam,vW)*a*h,a*h);}`,
        { tr: true, dw: false, side: THREE.DoubleSide, u: { tZ: Fx.U.tZ, tC: Fx.U.tC, uHid: Fx.uHid, uNF: Fx.U.uNF, uFire: Fx.U.uFire } },
      ),
    );
    const m = new THREE.Mesh(g, TM);
    m.frustumCulled = false;
    m.renderOrder = 2;
    m.visible = false;
    Rx.tm = m;
    Fx.pScene.add(m);
    Fx.extra.push(TM);
  };
  /* o: life of a point, width at birth and how it grows, how thick, kind 0 smoke 1 vapour, metres between points */
  Rx.trail = (long, o) => {
    const T = Rx.T.find((t) => !t.on && t.long === !!long);
    if (!T) return null;
    T.on = 1;
    T.P.length = 0;
    T.o2 = o;
    T.live = 1;
    T.arc = Math.random() * 90;
    /* a trail that has faded is given to the next one who needs it. Who had it before may still be writing: he must not write into another's, or the band is drawn to and fro between the two */
    const g = (T.gen = (T.gen || 0) + 1);
    return {
      T,
      g,
      get live() {
        return T.gen === g ? T.live : 0;
      },
      set live(v) {
        if (T.gen === g) T.live = v;
      },
    };
  };
  /* where the end is now; dens 0 leaves a gap */
  Rx.lay = (H, p, dens = 1, v = null) => {
    const T = H?.T;
    if (!T || !T.on || T.gen !== H.g) return;
    const o = T.o2,
      L = T.P,
      h = L[0];
    if (h) {
      h.x = p.x;
      h.y = p.y;
      h.z = p.z;
    }
    const q = L[1];
    const st = q ? Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) : 1e9;
    if (st >= o.step || !h) {
      T.arc += h ? o.step : 0;
      const e = o.swirl || 0;
      L.unshift({ x: p.x, y: p.y, z: p.z, vx: (v?.x || 0) * 0.02 + rn() * e, vy: (v?.y || 0) * 0.02 + rn() * e, vz: (v?.z || 0) * 0.02 + rn() * e, t: 0, d: dens, a: T.arc });
      if (L.length > T.n) L.length = T.n;
    } else h.d = dens;
  };
  const trails = (dt0) => {
    /* while time stands still the bands behind Zero still spread and fade: they are his */
    const own = Hr.on && Hr.stop > 0 ? dt0 / Hr.WK : dt0;
    let any = 0;
    const W = V3(-3 + (Fx.wx || 0), 0, -2 + (Fx.wz || 0));
    for (const T of Rx.T) {
      if (!T.on) continue;
      const o = T.o2,
        L = T.P,
        n = T.n,
        dt = o.own ? own : dt0;
      any = 1;
      for (const p of L) {
        p.t += dt;
        p.x += (W.x + p.vx) * dt;
        p.y += (p.vy + (o.rise || 0)) * dt;
        p.z += (W.z + p.vz) * dt;
      }
      while (L.length && L.at(-1).t > o.life) L.pop();
      const P = X.p.array,
        D = X.d.array,
        Q = X.w.array;
      for (let i = 0; i < n; i++) {
        const v = (T.o + i) * 8,
          p = L[Math.min(i, L.length - 1)];
        if (!p || i >= L.length) {
          Q[v] = Q[v + 1] = Q[v + 4] = Q[v + 5] = 0;
          P[v] = P[v + 4] = p ? p.x : 0;
          P[v + 1] = P[v + 5] = p ? p.y : -9999;
          P[v + 2] = P[v + 6] = p ? p.z : 0;
          continue;
        }
        const s = L[Math.max(0, i - 1)],
          e = L[Math.min(L.length - 1, i + 1)],
          f = p.t / o.life,
          w = o.w + o.gr * Math.sqrt(p.t),
          den = i === L.length - 1 ? 0 : (Math.min(1, (L.length - 1 - i) / 4) * p.d * o.a * (1 - ss(0.35, 1, f)) * (o.w / w) ** (o.thin ?? 0.55) * (o.in ? ss(0, o.in, p.t) : 1));
        let x = s.x - e.x,
          y = s.y - e.y,
          z = s.z - e.z;
        const l = Math.hypot(x, y, z) || 1;
        x /= l;
        y /= l;
        z /= l;
        for (let k = 0; k < 2; k++) {
          const j = v + k * 4;
          P[j] = p.x;
          P[j + 1] = p.y;
          P[j + 2] = p.z;
          D[j] = x;
          D[j + 1] = y;
          D[j + 2] = z;
          D[j + 3] = k ? 1 : -1;
          Q[j] = w;
          Q[j + 1] = den;
          Q[j + 2] = p.a;
          Q[j + 3] = o.k || 0;
        }
      }
      if (!T.live && !L.length) T.on = 0;
    }
    Rx.tm.visible = !!any;
    if (any) X.p.needsUpdate = X.d.needsUpdate = X.w.needsUpdate = true;
  };

  /* ================= start ================= */
  Rx.init = () => {
    mkVol();
    mkBlast();
    mkTrail();
    Rx.mats = { VM, XM, TM };
    /* missiles in the air are drawn by a few bodies of their own */
    Rx.pool = [0, 0, 0, 1, 1].map((k) => {
      const m = Rp.shot(k);
      m.visible = false;
      m.userData.k = k;
      G.scene.add(m);
      return m;
    });
  };
  const quatZ = (v) => qa.setFromUnitVectors(Z, v);
  /* flames of this picture. n,q: nozzle in the world, way of the flame; f 0..1 */
  Rx.burner = (p, dir, up, f, sd) => {
    if (f < 0.02) return;
    /* z along the jet, y across its flat side */
    c.copy(dir).normalize();
    d.crossVectors(up, c).normalize();
    b.crossVectors(c, d);
    M4a.makeBasis(d, b, c);
    qa.setFromRotationMatrix(M4a);
    push(VO, [p.x, p.y, p.z, 1], [qa.x, qa.y, qa.z, qa.w], [0, f, sd, 0], [0.62, 0.5, 2.2 + 4.6 * f, 1.3]);
  };
  const M4a = new THREE.Matrix4();
  Rx.plume = (p, dir, r, L, f, sd) => {
    quatZ(c.copy(dir).normalize());
    push(VO, [p.x, p.y, p.z, 1], [qa.x, qa.y, qa.z, qa.w], [1, f, sd, r], [r * 5, r * 5, L, 0.02]);
  };
  Rx.mist = (p, q, w, h, l, f, sd, kind = 2) => {
    if (f < 0.02) return;
    push(VO, [p.x, p.y, p.z, 1], [q.x, q.y, q.z, q.w], [kind, f, sd, 0], [w, h, l, 0.1]);
  };

  /* ================= blasts ================= */
  Rx.blast = (p, v, sz = 9, o = {}) => {
    Str.strike(p, sz * 1.6, 0.9);
    Du.push(p, sz * 1.8, 26, 0.6);
    if (!Ic.pb) Ic.note({ k: 'blast', p: p.clone(), v: v ? v.clone() : V3(), sz });
    Rx.BL.length >= 4 && Rx.BL.shift();
    Rx.BL.push({ p: p.clone(), v: v ? v.clone().multiplyScalar(0.3) : V3(), t: 0, sz, sd: Math.random() });
    const cam = G.cam.position,
      l = p.distanceTo(cam),
      e = Fx.emit;
    e({ p, s: sz * 1.7, type: 4, life: 0.045, a: 1.6, c: [1, 0.93, 0.82], drag: 0 });
    /* the case flies apart into thousands of rods; the hot ones are seen */
    const n = Math.min(LV > 1 ? 110 : 60, sz * 12) * (l > 2500 ? 0.4 : 1);
    for (let i = 0; i < n; i++) {
      a.set(rn(), rn(), rn()).normalize();
      const q = 40 + 210 * Math.random() ** 1.7;
      e({ p, v: a.clone().multiplyScalar(q).addScaledVector(v || a, v ? 0.45 : 0), s: 0.03 + Math.random() * 0.05, type: 2, life: 0.35 + Math.random() * 1.5, a: 1.7, c: [1, 0.55 + Math.random() * 0.3, 0.2 + Math.random() * 0.2], drag: 0.9, streak: 0.02 });
    }
    /* a few lumps burn on while they fall */
    for (let i = 0; i < 5; i++) {
      const T = Rx.trail(0, { life: 2.6, w: 0.12, gr: 0.42, a: 0.8, step: 3, swirl: 1.2, thin: 1 });
      if (!T) break;
      a.set(rn(), rn() * 0.8 + 0.25, rn()).normalize();
      Rx.FL.push({ p: p.clone(), v: a.clone().multiplyScalar(26 + Math.random() * 60).addScaledVector(v || a, v ? 0.4 : 0), t: 0, l: 1.6 + Math.random() * 1.6, T, r: 0.16 + Math.random() * 0.12, sd: Math.random(), bit: 1 });
    }
    /* the bend in the air is seen only of the great ones, and hardly: what convinces is what flies */
    if (sz > 12) Bl.sw = { p: p.clone(), t: 0, s: 21 };
    Bl.shake = Math.max(Bl.shake || 0, clamp((sz * 7) / (l + 60), 0, 1.6));
    Bl.flash = Math.max(Bl.flash || 0, clamp((sz * 1.1) / (l + 90), 0, 0.1));
    Snd.at('impact', p, cam, 1.2, 1.5);
    Snd.at('boom', p, cam, 1.3, 1.15);
    Snd.at('boom', p, cam, 0.8, 0.62);
    if (l > 500) {
      const s = p.clone();
      Snd.at('boom', s.addScaledVector(a.set(0, 1, 0), 500), cam, 0.4, 0.5);
    }
    void o;
  };

  /* ================= a warhead in a wall =================
     what one sees of it in a film from a drone: a flash, then for a third of a second fire, and at once a fan of dust and broken concrete out of the hole, against the way it came;
     a moment later the windows of the other side burst out, too, and dust shoots from the floors above and below. Slabs, bars, desks sail out in long arcs with dust behind them.
     Then it only trickles, and black smoke climbs from the hole. n: out of the wall, k: 1 a missile, 2 a bomb */
  const AF = [];
  const fan = (p, d, k, sp, wide, n, a0 = 1.15, dark = 0) => {
    for (let i = 0; i < n; i++) {
      const q = sp * (0.35 + Math.random() * 0.9);
      Ash.puff(p.x + rn() * 3 * k, p.y + rn() * 3 * k, p.z + rn() * 3 * k, d.x * q + rn() * wide, d.y * q + rn() * wide * 0.8 + 1.5, d.z * q + rn() * wide, (2.4 + Math.random() * 3) * k, (8 + Math.random() * 7) * Math.sqrt(k), 6 + Math.random() * 7, a0 * 1.35, 1.9 + Math.random() * 0.8, dark ? 0.9 : 0.12, 1);
    }
  };
  const junk = (p, d, k, sp, m) => {
    const v = b.copy(d).multiplyScalar(sp).clone();
    v.y += sp * 0.22;
    for (const [n, c, s] of [['chunk', 520, 1], ['plate', 210, 0.9], ['bar', 130, 1.05], ['stone', 1500, 1.25], ['glass', 700, 1.2], ['dark', 180, 0.9]]) Gt.burst(n, p, v, c * k * m, 21 * s * Math.sqrt(k), { r: 3.2 * k });
    for (const [n, c] of [['bar', 8], ['duct', 4], ['seat', 6], ['cable', 5], ['floorp', 6]]) Sh.bits?.(n, p, v, Math.round(c * k * m), 13, { r: 2.6 * k });
  };
  Rx.strike = (p, v, k = 1) => {
    const vn = v.lengthSq() > 1 ? v.clone().normalize() : V3(0, -1, 0),
      wall = !!Rx.solid?.(p.x + vn.x * 5, p.y + vn.y * 5 + 1, p.z + vn.z * 5),
      low = p.y < City.ground(p.x, p.z) + 4,
      out = low && !wall ? V3(-vn.x * 0.25, 1, -vn.z * 0.25).normalize() : vn.clone().negate().add(V3(0, 0.18, 0)).normalize();
    Po.bang(p.clone().addScaledVector(out, 3 * k), out.clone().multiplyScalar(12), 3.4 * k, 1);
    fan(p, out, k, 46, 20, Math.round(30 * Math.sqrt(k)));
    /* the fire itself stands in front of the wall, not in it; for a third of a second it is as big as the hole */
    if (wall) {
      Rx.BL.length >= 4 && Rx.BL.shift();
      Rx.BL.push({ p: p.clone().addScaledVector(out, 5 * k), v: out.clone().multiplyScalar(9), t: 0, sz: 17 * Math.sqrt(k), sd: Math.random() });
    }
    junk(p, out, k, 27, 1);
    /* lumps as big as a man, each with its own thread of dust */
    for (let i = 0; i < 5 + 3 * k; i++) {
      const T = Rx.trail(0, { life: 2.6, w: 0.22, gr: 0.75, a: 0.5, step: 2.2, swirl: 0.8, thin: 0.9, k: 3 });
      if (!T) break;
      a.set(rn(), rn() * 0.9 + 0.25, rn()).multiplyScalar(1.1).add(out).normalize();
      Rx.FL.push({ p: p.clone(), v: a.clone().multiplyScalar(20 + Math.random() * 34), t: 0, l: 2 + Math.random() * 1.6, T, r: 0.02, sd: Math.random(), bit: 1 });
    }
    if (AF.length > 7) AF.shift();
    AF.push({ p: p.clone(), d: vn, out, k, t: 0, wall, low, n: 0, s: 0, q: 0 });
    Bl.light?.(p, Math.round(4 * k), 7 * k, 22);
    Snd.at('crunch', p, G.cam.position, 1.3, 0.7);
    Snd.at('rubble', p, G.cam.position, 1.1, 0.9);
  };
  const after = (dt) => {
    for (let i = AF.length - 1; i >= 0; i--) {
      const o = AF[i],
        t0 = o.t;
      o.t += dt;
      if (o.wall && t0 < 0.09 && o.t >= 0.09) {
        /* the other side: as far as the house goes, forty metres at most */
        let l = 6;
        for (; l < 40; l += 3) if (!Rx.solid(o.p.x + o.d.x * l, o.p.y + o.d.y * l, o.p.z + o.d.z * l)) break;
        if (l < 40) {
          const q = o.p.clone().addScaledVector(o.d, l);
          fan(q, o.d, o.k * 0.9, 38, 16, 13);
          junk(q, o.d, o.k, 22, 0.55);
        }
      }
      /* floors above and below breathe out one after the other */
      while (o.wall && o.n < 9 && o.t > 0.05 + o.n * 0.045) {
        const e = o.n % 2 ? 1 : -1,
          y = o.p.y + e * (3.4 + ((o.n / 2) | 0) * 3.5) * Math.sqrt(o.k),
          sx = -o.d.z,
          sz = o.d.x,
          w = rn() * 22;
        o.n++;
        if (y < GY + 3) continue;
        const q = a.set(o.p.x + sx * w, y, o.p.z + sz * w).clone();
        fan(q, o.out, 0.55 * o.k, 24, 7, 3, 0.95);
        Gt.burst('glass', q, b.copy(o.out).multiplyScalar(15), 260, 8, { r: 2 });
      }
      /* it goes on crumbling out of the hole, and it smokes */
      if (o.t < 3.6 && !o.low && (o.q -= dt) < 0) {
        o.q = 0.1 + Math.random() * 0.16;
        const f = 1 - o.t / 4;
        a.set(o.p.x + rn() * 7 * o.k, o.p.y + rn() * 5, o.p.z + rn() * 7 * o.k);
        b.copy(o.out).multiplyScalar(3 + Math.random() * 4);
        for (const [n, c] of [['chunk', 26], ['plate', 12], ['stone', 70]]) Gt.burst(n, a, b, c * f * o.k, 3.5, { r: 2.4 });
        Ash.puff(a.x, a.y, a.z, b.x, -2, b.z, 2, 4.5, 3.5, 0.8 * f, 1.4, 0);
      }
      if ((o.s -= dt) < 0) {
        o.s = 0.13 + o.t * 0.012;
        const f = 1 - o.t / 16;
        Fx.emit({ p: V3(o.p.x + o.out.x * 2 + rn() * 3 * o.k, o.p.y + rn() * 2, o.p.z + o.out.z * 2 + rn() * 3 * o.k), v: V3(o.out.x * 3 + rn() * 2, 4 + Math.random() * 3, o.out.z * 3 + rn() * 2), s: 1.5 * o.k, gs: 3.4 * Math.sqrt(o.k), type: 0, life: 5 + Math.random() * 3, a: 0.42 * f, c: [0.07, 0.066, 0.062], drag: 0.7, buoy: 2.6 });
      }
      if (o.t > 15) AF.splice(i, 1);
    }
  };
  Rx.AF = AF;
  /* ================= decoys ================= */
  /* one pair after the other, thrown down and to the sides */
  Rx.flares = (get, n = 12, o = {}) => {
    Rx.Q.push({ get, n, t: 0, i: 0, gap: o.gap || 0.13, sp: o.sp || 34, far: o.far || 1.9, y: o.y ?? -0.9, z: o.z ?? 1.5, own: o.own || null, each: o.each || null, end: o.end || null });
  };
  Rx.Q = [];
  Rx.hot = (own) => Rx.FL.some((f) => !f.bit && f.own === own && f.t > 0.25 && f.t < f.l * 0.8);
  const throwers = (dt) => {
    for (let i = Rx.Q.length - 1; i >= 0; i--) {
      const q = Rx.Q[i];
      q.t -= dt;
      while (q.t <= 0 && q.i < q.n) {
        q.t += q.gap;
        const s = q.get();
        if (!s) {
          q.i = q.n;
          break;
        }
        for (const k of [1, -1]) {
          a.set(k * q.far, q.y, q.z + (q.i % 6) * 0.09).applyQuaternion(s.q).add(s.p);
          b.set(k * (0.72 + rn() * 0.2), -0.75 + rn() * 0.2, 0.15 + rn() * 0.2).normalize().applyQuaternion(s.q).multiplyScalar(q.sp * (0.85 + Math.random() * 0.3)).add(s.v);
          Rx.FL.push({ p: a.clone(), v: b.clone(), t: 0, l: 3.6 + Math.random() * 1.2, T: Rx.trail(0, { life: 3.4, w: 0.16, gr: 0.62, a: 0.75, step: 3.2, swirl: 0.7, rise: 0.5, thin: 0.85, in: 0.07 }), r: 0.62, sd: Math.random(), own: q.own });
        }
        q.i++;
        q.each?.(q.i);
        Snd.at('thud', a, G.cam.position, 0.55, 2.2);
        Snd.puffAt?.(a, 0.5);
      }
      if (q.i >= q.n) {
        Rx.Q.splice(i, 1);
        q.end?.();
      }
    }
  };
  const flares = (dt) => {
    for (let i = Rx.FL.length - 1; i >= 0; i--) {
      const f = Rx.FL[i];
      f.t += dt;
      /* light and full of drag: it stays behind at once, then sinks */
      const v = f.v.length(),
        k = Math.min(0.9, (f.bit ? 0.0035 : 0.0075) * v * dt);
      f.v.multiplyScalar(1 - k);
      f.v.y -= 9.81 * dt * (f.bit ? 1 : 0.75);
      f.p.addScaledVector(f.v, dt);
      const g = f.t < f.l ? 1 : 0;
      if (g) {
        const F = (f.bit ? 0.8 : 1) * ss(0, 0.05, f.t) * (1 - ss(f.l * 0.72, f.l, f.t));
        push(VO, [f.p.x, f.p.y, f.p.z, 1], [0, 0, 0, 1], [4, F, f.sd, f.r], [f.r * 5, f.r * 5, f.r * 5, f.r * 5]);
        if (!f.bit && Math.random() < dt * 26)
          Fx.emit({ p: f.p, v: a.set(rn() * 9, rn() * 9, rn() * 9).addScaledVector(f.v, 0.7).clone(), s: 0.03, type: 2, life: 0.4 + Math.random() * 0.5, a: 1.4, c: [1, 0.55, 0.3], drag: 1, streak: 0.02 });
        Rx.lay(f.T, f.p, F, f.v);
      }
      if (f.p.y < GY + 0.5 || !g) {
        if (f.T) f.T.live = 0;
        Rx.FL.splice(i, 1);
      }
    }
  };

  /* ================= missiles =================
     o: {k: 0 medium 1 short, p, v, q, tgt: {p, v} live, own: who fired it, hit(p, v, what)} */
  Rx.fire = (o) => {
    const m = Rx.pool.find((x) => !x.visible && x.userData.k === o.k) || Rx.pool.find((x) => !x.visible);
    if (!m) return null;
    const s = { m, k: o.k, p: o.p.clone(), v: o.v.clone(), q: o.q.clone(), w: V3(0.12 + rn() * 0.08, rn() * 0.05, 0), t: 0, lit: 0, fall: o.k ? 0.02 : 0.36 + Math.random() * 0.08, tgt: o.tgt, hit: o.hit, own: o.own, aim: null, T: null, far: 1e9, sd: Math.random(), burn: o.burn ?? (o.k ? 3.2 : 6.5) };
    m.visible = true;
    m.userData.steer(0, 0, 0);
    Rx.M.push(s);
    return s;
  };
  const F0 = V3(),
    los = V3(),
    om = V3();
  const missiles = (dt) => {
    for (let i = Rx.M.length - 1; i >= 0; i--) {
      const s = Rx.M[i];
      s.t += dt;
      /* before his Infinity it gets slower and slower, and hangs there; when that ends it is thrown back and goes off */
      if (Fj.hero && (s.hg || (Hr.inf > 0 && s.tgt === Ic.me && s.p.distanceToSquared(S.pos) < 900))) {
        const o = (s.hg ??= s.p.clone().sub(S.pos));
        if (!s.hu) (s.hu = 1), s.T && (s.T.live = 0), Hr.touch(s.p);
        if (Hr.inf > 0) {
          const l = o.length();
          o.setLength(l + (4.6 + (i % 4) * 0.9 - l) * (1 - Math.exp(-dt * 7)));
          s.p.copy(S.pos).add(o);
          s.v.set(0, 0, 0);
          s.t -= dt;
          s.m.position.copy(s.p);
        } else {
          s.p.addScaledVector(o.normalize(), 26);
          done(s, i, 'self');
        }
        continue;
      }
      F0.set(0, 0, -1).applyQuaternion(s.q);
      const sp = s.v.length();
      if (s.t < s.fall) {
        /* let go: it drops, its nose a little heavy, and rocks */
        s.v.y -= 9.81 * dt;
        qa.setFromEuler(E0.set(-s.w.x * dt, s.w.y * dt, Math.sin(s.t * 21) * 0.35 * dt));
        s.q.multiply(qa);
      } else {
        const L = s.t - s.fall;
        if (!s.lit) {
          s.lit = 1;
          s.T = Rx.trail(1, { life: 9, w: 0.32, gr: 0.72, a: 1.5, step: 7.5, swirl: 0.9, thin: 0.62, in: 0.02 });
          Fx.emit({ p: s.p, s: 5, type: 4, life: 0.09, a: 1.3, c: [1, 0.86, 0.62], drag: 0 });
          Rx.light = { p: s.p.clone(), t: 0.22 };
          Snd.at('boom', s.p, G.cam.position, 0.5, 1.9);
          Rx.hiss?.(s.p);
        }
        const on = L < s.burn;
        /* what it steers for: the aircraft, or something hotter. It is no magic: it sees only what lies before its nose, and when its motor is out every turn costs speed that nothing gives back.
           Fired from far away it arrives tired, falls behind, and gives up */
        if (s.tgt && !s.aim && !s.lost && L > 1.2) {
          los.copy(s.tgt.p).sub(s.p);
          const R = los.length(),
            vc = a.copy(s.v).sub(s.tgt.v).dot(los) / (R || 1);
          if (los.dot(s.v) < R * sp * 0.34 || (!on && (vc < 25 || sp < 210))) (s.lost = L), (s.tgt = { ...s.tgt, p: s.tgt.p.clone(), v: V3(), upd: null });
        }
        if (s.lost && L > s.lost + 2.4) {
          done(s, i, 'self');
          continue;
        }
        const T = s.lost ? null : s.aim || s.tgt;
        if (T && L > 0.25) {
          los.copy(T.p).sub(s.p);
          const R = los.length();
          a.copy(T.v).sub(s.v);
          /* proportional navigation: turn as fast as the line of sight turns, four times over */
          om.crossVectors(los, a).divideScalar(R * R);
          const vc = -a.dot(los) / R;
          b.crossVectors(om, los).multiplyScalar(-1);
          c.copy(om).cross(F0.copy(s.v).normalize()).multiplyScalar(4 * Math.max(vc, sp * 0.6));
          /* at first it is turned towards the target at all */
          d.copy(los).divideScalar(R).sub(F0).multiplyScalar(sp * 2.4 * ss(0.25, 0.8, L));
          c.add(d);
          c.y += 9.81;
          /* fins need air: slow, it can hardly turn */
          const G0 = 340 * clamp((sp / 560) ** 2, 0.12, 1.15);
          c.clampLength(0, G0 * ss(0.2, 0.7, L));
          c.addScaledVector(F0, -c.dot(F0));
          s.gs = c.length();
          s.v.addScaledVector(c, dt);
          /* its fins do that */
          a.copy(c).applyQuaternion(qa.copy(s.q).conjugate());
          s.fp = mix(s.fp || 0, clamp(a.y / 420, -0.4, 0.4), Math.min(1, dt * 14));
          s.fy = mix(s.fy || 0, clamp(a.x / 420, -0.4, 0.4), Math.min(1, dt * 14));
          const near = R < 5.5 || (R > s.far && s.far < 22);
          /* what it was aimed at is struck where it was aimed at, not a frame's flight behind it */
          if (near && s.tgt.snap && !s.aim) s.p.copy(T.p).addScaledVector(F0, -0.8);
          s.far = R;
          if (near || (s.aim && R < 9)) {
            const w = s.aim ? 'flare' : 'target';
            done(s, i, w);
            continue;
          }
        } else s.v.y -= 9.81 * dt * 0.3;
        if (s.aim && s.aim.t > s.aim.l) s.aim = null;
        /* turning hard brakes it */
        const D = 0.00016 * sp * sp + (s.gs || 0) * 0.17;
        F0.copy(s.v).normalize();
        s.v.addScaledVector(F0, ((on ? (L < 1.6 ? 290 : 205) : 0) - D) * dt);
        /* the body points a little inside the turn */
        qa.setFromUnitVectors(d.set(0, 0, -1), F0);
        s.q.slerp(qa, Math.min(1, dt * 9));
        s.p.addScaledVector(s.v, dt);
        F0.set(0, 0, 1).applyQuaternion(s.q);
        a.copy(s.p).addScaledVector(F0, s.k ? 1.5 : 1.82);
        if (on) {
          Rx.plume(a, F0, s.k ? 0.055 : 0.075, 2.6 + Math.random() * 0.5, L < 0.12 ? 2.2 : 1, s.sd);
          Rx.lay(s.T, a, ss(0, 0.1, L), null);
        } else if (s.T) s.T.live = 0;
        /* between two pictures it covers many metres: walls are not flown through */
        let wall = 0;
        if (Rx.solid && s.p.y < 720) {
          const n = Math.ceil((s.v.length() * dt) / 5);
          for (let k = n - 1; k >= 0 && !wall; k--) {
            a.copy(s.p).addScaledVector(s.v, (-dt * k) / n);
            if (Rx.solid(a.x, a.y, a.z)) {
              s.p.copy(a);
              wall = 1;
            }
          }
        }
        if (wall || s.t > 24) {
          done(s, i, s.t > 24 ? 'self' : 'ground');
          continue;
        }
        s.m.userData.steer((s.fp || 0) + Math.sin(s.t * 47) * 0.012, (s.fy || 0) + Math.sin(s.t * 39) * 0.012, Math.sin(s.t * 5) * 0.04);
        s.m.position.copy(s.p);
        s.m.quaternion.copy(s.q);
        continue;
      }
      s.p.addScaledVector(s.v, dt);
      s.m.position.copy(s.p);
      s.m.quaternion.copy(s.q);
    }
  };
  const E0 = new THREE.Euler();
  Bd.top0G = (x, z) => (typeof City !== 'undefined' && City.top ? Math.max(GY, City.top(x, z)) : GY);
  const done = (s, i, w) => {
    s.m.visible = false;
    if (s.T) s.T.live = 0;
    Rx.M.splice(i, 1);
    Rx.blast(s.p, s.v, w === 'ground' ? 8 : 9);
    if (w === 'ground') Rx.strike(s.p, s.v, 1);
    if (w === 'ground' && !s.tgt?.T) {
      Bl.mark(s.p, 7);
      Bd.blast(s.p, 9, 22, s.v.clone().normalize());
    }
    s.hit?.(s.p, s.v, w);
    Fj.near?.(s.p, s.v, w, s);
    if (Fj.on && s.own !== 'me' && (w === 'flare' || s.lost)) Fj.lost(w);
  };
  /* decoys draw the ones that look at heat, and confuse the others */
  Rx.lure = (own, ch = 1) => {
    for (const s of Rx.M) {
      if (s.aim || !s.lit || s.tgt?.own !== own) continue;
      const f = Rx.FL.filter((q) => !q.bit && q.own === own && q.t > 0.12 && q.t < 1.4 && q.p.distanceTo(s.p) < 2600);
      if (f.length && Math.random() < ch) {
        s.aim = f[(Math.random() * f.length) | 0];
        s.far = 1e9;
      }
    }
  };

  /* ================= gun: a hundred rounds a second, one in five is seen ================= */
  Rx.S = [];
  Rx.gun = (g, on, p, dir, v, dt, o = {}) => {
    g.sp = clamp((g.sp || 0) + (on ? dt / 0.28 : -dt / 0.5), 0, 1);
    if (on && g.sp > 0.6) {
      g.q = (g.q || 0) + dt * 100 * g.sp;
      if (Math.random() < 0.8) Rx.plume(p, dir, 0.1 + Math.random() * 0.05, 0.9 + Math.random() * 0.8, 0.55 + Math.random() * 0.5, Math.random());
      while (g.q >= 1) {
        g.q--;
        g.n = (g.n || 0) + 1;
        a.copy(dir).addScaledVector(b.set(rn(), rn(), rn()), 0.0055).normalize();
        Rx.S.push({ p: p.clone().addScaledVector(v, Math.random() * dt), v: a.clone().multiplyScalar(1030).add(v), t: 0, tr: g.n % 5 === 0, hit: o.hit, tgt: o.tgt });
        if (Rx.S.length > 420) Rx.S.shift();
      }
      if (Math.random() < dt * 30) Fx.emit({ p, v: a.copy(v).multiplyScalar(0.8).clone(), s: 0.25, gs: 1.4, type: 0, life: 0.6, a: 0.16, c: [0.78, 0.78, 0.77], drag: 1.4 });
    }
    return g.sp > 0.6 && on;
  };
  const shots = (dt) => {
    for (let i = Rx.S.length - 1; i >= 0; i--) {
      const s = Rx.S[i];
      s.t += dt;
      s.v.multiplyScalar(1 - 0.42 * dt);
      s.v.y -= 9.81 * dt;
      a.copy(s.p);
      s.p.addScaledVector(s.v, dt);
      if (s.tr && s.t > 0.02) Fx.emit({ p: s.p, v: s.v, s: 0.055, type: 2, life: 0.034, a: 2.4, c: [1, 0.36, 0.16], drag: 0, streak: 0.017 });
      if (s.hit && s.hit(a, s.p, s)) {
        Rx.S.splice(i, 1);
        continue;
      }
      if (s.t > 4 || s.p.y < GY) {
        if (s.p.y < GY + 1 && Math.random() < 0.3) {
          const w = City.cls && City.cls(s.p.x, s.p.z) <= 0;
          Fx.emit({ p: s.p.setY(GY), v: V3(rn() * 2, w ? 13 : 5, rn() * 2), s: 0.3, gs: w ? 1.2 : 2.6, type: 0, life: w ? 0.9 : 1.2, a: 0.5, c: w ? [0.85, 0.9, 0.93] : [0.42, 0.38, 0.32], drag: 1.2, buoy: w ? -9 : 0 });
        }
        Rx.S.splice(i, 1);
      }
    }
  };

  /* ================= every picture ================= */
  Rx.step = (dt) => {
    VO.n = XO.n = 0;
    Rx.ran = 1;
    if (AF.length && dt > 0) after(dt);
    if (Rx.FL.length) flares(dt);
    if (Rx.M.length) missiles(dt);
    if (dt > 0) {
      if (Rx.Q.length) throwers(dt);
      if (Rx.S.length) shots(dt);
      if (Rx.light && (Rx.light.t -= dt) <= 0) Rx.light = null;
      for (let i = Rx.BL.length - 1; i >= 0; i--) {
        const q = Rx.BL[i];
        q.t += dt;
        q.p.addScaledVector(q.v, dt);
        q.v.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
        q.v.y += 1.6 * dt;
        if (q.t > q.sz * 0.52) Rx.BL.splice(i, 1);
      }
    }
    /* flames of missiles in a replay */
    if (Rx.also) {
      for (const q of Rx.also) Rx.plume(q[0], q[1], q[2], 2.8, 1, q[3]);
      Rx.also = null;
    }
    trails(dt);
    for (const q of Rx.BL) {
      const T = q.t / q.sz;
      push(XO, [q.p.x, q.p.y, q.p.z, q.sz * (0.3 + 1.0 * (1 - Math.exp(-T * 26)) + 0.75 * T * 1.6)], [q.t, q.sz, q.sd, 0]);
    }
  };
  /* what was gathered goes to the card; called once a picture, after everything has moved */
  Rx.draw = () => {
    Rx.ran = 0;
    Fx.vN = VO.n + XO.n;
    flush(VO);
    flush(XO);
  };
  Rx.clear = () => {
    for (const s of Rx.M) s.m.visible = false;
    for (const T of Rx.T) {
      T.on = 0;
      T.P.length = 0;
      for (let i = 0; X && i < T.n; i++) X.w.array[(T.o + i) * 8 + 1] = X.w.array[(T.o + i) * 8 + 5] = 0;
    }
    if (X) X.w.needsUpdate = true;
    Rx.M.length = Rx.FL.length = Rx.BL.length = Rx.S.length = Rx.Q.length = 0;
    Rx.light = null;
  };
}
