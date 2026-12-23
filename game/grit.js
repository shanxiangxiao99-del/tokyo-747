/* Fine debris by the ten thousand: glass, crumbs of concrete, shreds of skin, insulation, splinters.
   Each speck is thrown once; from then on the graphics card works out its whole flight, fall and slide by itself,
   so they cost almost nothing while they fly and may lie about for good. */
const Gt = { n: 0 };
{
  const N = G.level > 1 ? 170000 : G.level ? 28000 : 7000,
    FR = G.level > 1 ? 15000 : G.level ? 2600 : 700 /* thrown per picture at most */,
    A = new Float32Array(N * 4),
    B = new Float32Array(N * 4),
    C = new Float32Array(N * 4),
    D = new Float32Array(N * 4),
    rn = () => Math.random() - 0.5;
  let g,
    at = [],
    w = 0,
    top = 0,
    bud = FR,
    from = -1,
    cnt = 0;
  /* number, terminal speed, size, how far apart the sizes are */
  const K = {
    glass: [0, 17, 0.05, 2.2],
    stone: [1, 31, 0.055, 3],
    skin: [2, 15, 0.075, 2.6],
    fluff: [3, 3.6, 0.07, 2],
    dark: [4, 25, 0.05, 2],
    wood: [5, 17, 0.08, 2.4],
    leaf: [6, 3.2, 0.06, 1.4],
    brick: [7, 30, 0.06, 2.6],
    /* what a building leaves: lumps, broken pieces of floor, reinforcing bars */
    chunk: [8, 42, 0.14, 4.6],
    plate: [9, 30, 0.24, 4.2],
    bar: [10, 26, 0.3, 2.4],
  };
  Gt.init = () => {
    g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], 3),
    );
    g.setIndex([0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5]);
    at = [A, B, C, D].map((a, i) => {
      const b = new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('a' + 'ABCD'[i], b);
      return b;
    });
    g.instanceCount = 0;
    const m = (Gt.m = new THREE.Mesh(
      g,
      G.mat(
        `attribute vec4 aA,aB,aC,aD;uniform float uGp;varying vec3 vP,vN;varying vec2 vK;
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
void main(){
 float sd=aD.w,t=uT-aA.w,tI=aC.z,k=9.81/aC.y,kd=aC.x;vK=vec2(kd,h1(vec2(sd*7.3,2.)));
 if(t<0.||(aC.w<0.&&t>tI)){gl_Position=vec4(2.,2.,2.,1.);return;}
 float tt=min(t,tI);vec3 vT=vec3(-1.7,-aC.y,-1.1),p=aA.xyz+vT*tt+(aB.xyz-vT)*(1.-exp(-k*tt))/k;
 /* light things sway on their way down */
 if(aC.y<9.)p.xz+=vec2(sin(t*3.1+sd),cos(t*2.3+sd*1.7))*min(tt,2.)*.45*step(t,tI+9.)*min(1.,(tI-tt)*2.);
 float u=t-tI,ld=0.;
 if(u>0.){float h=aD.z,b=h/4.905;p.xz+=aD.xy*(1.-exp(-6.*u));p.y=aC.w+(u<b?u*(h-4.905*u):0.);ld=smoothstep(0.,.22,u-b*.6);}
 float s=aB.w,D=distance(p,uCam),q=s*uGp/D;
 if(q<.6){if(h1(vec2(sd,9.))>max(q*1.7,.05)){gl_Position=vec4(2.,2.,2.,1.);return;}s*=min(.6/q,5.);}
 vec3 v=position*(.5+.95*h1(vec2(sd*3.1,float(gl_VertexID)))),n;
 bool fl=kd<.5||(kd>1.5&&kd<3.5)||kd>5.5&&kd<6.5;
 if(fl){v.y*=kd<.5?.05:.04;if(kd>1.)v.y+=(v.x*v.x*(h1(vec2(sd,4.))-.4)+v.z*v.z*(h1(vec2(sd,5.))-.5))*.8;n=vec3(0.,1.,0.);}
 else{if(kd>4.5&&kd<5.5)v*=vec3(2.6,.35,.4);else if(kd>3.5&&kd<4.5)v*=vec3(1.7,.5,.6);else if(kd>8.5&&kd<9.5)v*=vec3(1.15,.2,1.);else if(kd>9.5)v*=vec3(3.2,.055,.055);else v.y*=.72;n=normalize((kd>8.5&&kd<9.5?position*vec3(1.,4.,1.):position)+1e-3);}
 vec3 ax=normalize(vec3(h1(vec2(sd,1.)),h1(vec2(sd,2.)),h1(vec2(sd,3.)))-.5+1e-3);
 mat3 M=rot(ax,sd*40.+tt*(5.+22.*h1(vec2(sd,6.)))),L=rot(vec3(0.,1.,0.),sd*40.);
 v=mix(M*v,L*v,ld);vN=mix(M*n,L*n,ld);vP=p+v*s;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        `varying vec3 vP,vN;varying vec2 vK;
void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float k=vK.x,r=vK.y;vec3 a,R=reflect(V,n);float sp=0.,pw=30.;
 if(k<.5){float F=.05+.95*pow(1.-max(dot(-V,n),0.),5.);float sv=sunVis(vP,vec3(0.));vec3 c=skyL(vec3(R.x,max(R.y,.02),R.z))*(F+.22)+litv(vec3(.2,.29,.28),vP,n,1.,sv)*.5;
  c+=uSunC*sv*pow(max(dot(R,uSun),0.),70.)*3.2;gl_FragColor=vec4(aerial(c,uCam,vP),1.);return;}
 if(k<1.5)a=mix(vec3(.3,.285,.26),vec3(.6,.57,.52),r);
 else if(k<2.5){a=r<.42?vec3(.74,.75,.75):r<.74?vec3(.46,.48,.5):r<.92?vec3(.25,.29,.13):vec3(.09);sp=r<.42?.12:.55;}
 else if(k<3.5)a=mix(vec3(.62,.56,.4),vec3(.82,.8,.74),r);
 else if(k<4.5)a=mix(vec3(.035),vec3(.16,.15,.14),r*r);
 else if(k<5.5)a=mix(vec3(.25,.16,.08),vec3(.5,.36,.2),r);
 else if(k<6.5)a=mix(vec3(.07,.12,.025),vec3(.2,.24,.06),r);
 else if(k<7.5)a=mix(vec3(.3,.12,.08),vec3(.45,.25,.17),r);
 else if(k<9.5){a=mix(vec3(.3,.29,.27),vec3(.56,.54,.5),fract(r*7.3));a=r>.86?vec3(.62,.58,.5):r<.07?vec3(.36,.2,.14):a;a*=.72+.5*vn(vP.xz*5.+vP.y*7.);n=normalize(mix(n,normalize(cross(dFdx(vP),dFdy(vP))),.8));if(dot(n,V)>0.)n=-n;}
 else a=vec3(.13,.07,.045);
 float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,1.,sv);if(sp>0.)c+=uSunC*sv*pow(max(dot(R,uSun),0.),pw)*sp+skyL(vec3(R.x,max(R.y,.02),R.z))*sp*.35;
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide, u: { uGp: (Gt.u = { value: 800 }) } },
      ),
    ));
    m.frustumCulled = !1;
    m.renderOrder = 3;
    G.scene.add(m);
  };
  /* k what it is, p from where, v speed carried along, n how many, sp how hard it is flung, o: r how wide the place is, s size, up lift */
  Gt.burst = (k, p, v, n, sp, o = {}) => {
    const q = K[k];
    if (!g || !q) return;
    n = Math.round(n * (G.level > 1 ? 1 : G.level ? 0.55 : 0.2));
    if (n > bud) n = Math.max(bud, Math.min(n, 12));
    if (n < 1) return;
    bud -= n;
    const r = o.r || 2.5,
      vt0 = q[1],
      wet = (o.y ?? 1) && City.cls(p.x + v.x * 0.6, p.z + v.z * 0.6) === 0,
      fl = o.fl ?? (wet ? -0.4 : GY + 0.03),
      ux = o.n ? o.n.x : 0,
      uy = o.n ? o.n.y : 0,
      uz = o.n ? o.n.z : 0,
      T = G.t;
    if (from < 0) from = w;
    for (let i = 0; i < n; i++) {
      const j = w * 4,
        x = p.x + rn() * r,
        y = Math.max(p.y + rn() * r, fl > 0 ? fl + 0.05 : 0.1),
        z = p.z + rn() * r,
        /* most stay with the rest, a few are flung far */ e = 0.25 + Math.pow(Math.random(), 2.4) * 2.1,
        c = Math.random() * 2 - 1,
        f = Math.random() * TAU,
        s0 = Math.sqrt(1 - c * c),
        m = 0.15 + 0.8 * Math.random(),
        vx = v.x * m + (Math.cos(f) * s0 + ux * 0.9) * sp * e,
        vy = v.y * m + (c + 0.25 + uy * 0.9) * sp * e * 0.8 + (o.up || 0) * Math.random(),
        vz = v.z * m + (Math.sin(f) * s0 + uz * 0.9) * sp * e,
        vt = vt0 * (0.75 + 0.5 * Math.random()),
        kk = 9.81 / vt,
        h = y - fl;
      let flo = fl;
      let t = Math.max((vy + Math.sqrt(vy * vy + 19.6 * Math.max(h, 0))) / 9.81, h / vt);
      for (let a = 0; a < 6; a++) {
        const E = Math.exp(-kk * t),
          F = h - vt * t + ((vy + vt) * (1 - E)) / kk,
          d = -vt + (vy + vt) * E;
        if (d > -0.2) t += 0.3;
        else t = Math.max(0, t - F / d);
      }
      let E = Math.exp(-kk * t);
      if (q[0] > 7.5 && fl > 0) {
        /* big ones come to lie on top of the heap */
        const lx = x - 1.7 * t + ((vx + 1.7) * (1 - E)) / kk,
          lz = z - 1.1 * t + ((vz + 1.1) * (1 - E)) / kk,
          ph = Math.min(Bd.pile(lx, lz), y - 0.1);
        if (ph > fl + 0.2) {
          flo = ph + 0.02;
          const h2 = y - flo;
          for (let a = 0; a < 6; a++) {
            const e2 = Math.exp(-kk * t),
              F = h2 - vt * t + ((vy + vt) * (1 - e2)) / kk,
              d = -vt + (vy + vt) * e2;
            if (d > -0.2) t += 0.3;
            else t = Math.max(0, t - F / d);
          }
          E = Math.exp(-kk * t);
        }
      }
      const vi = Math.abs(-vt + (vy + vt) * E);
      A[j] = x;
      A[j + 1] = y;
      A[j + 2] = z;
      A[j + 3] = T;
      B[j] = vx;
      B[j + 1] = vy;
      B[j + 2] = vz;
      B[j + 3] = q[2] * (o.s || 1) * (0.45 + Math.pow(Math.random(), 3) * q[3]);
      C[j] = q[0];
      C[j + 1] = vt;
      C[j + 2] = t;
      C[j + 3] = flo;
      D[j] = (-1.7 + (vx + 1.7) * E) * 0.09;
      D[j + 1] = (-1.1 + (vz + 1.1) * E) * 0.09;
      D[j + 2] = vi * (vt0 < 9 ? 0 : 0.16 + 0.12 * Math.random());
      D[j + 3] = Math.random();
      w = (w + 1) % N;
      if (top < N) top++;
      cnt++;
    }
    Gt.n = top;
  };
  Gt.step = () => {
    bud = FR;
    if (!g) return;
    Gt.u.value = (Fx.H * G.cam.projectionMatrix.elements[5]) / 2;
    if (from < 0) return;
    g.instanceCount = top;
    const n = Math.min(cnt, N),
      a = Math.min(n, N - from);
    for (const b of at) {
      if (n >= N) b.addUpdateRange(0, N * 4);
      else {
        b.addUpdateRange(from * 4, a * 4);
        if (n > a) b.addUpdateRange(0, (n - a) * 4);
      }
      b.needsUpdate = !0;
    }
    from = -1;
    cnt = 0;
  };
  Gt.clear = () => {
    w = top = cnt = Gt.n = 0;
    from = -1;
    if (g) g.instanceCount = 0;
  };
}
