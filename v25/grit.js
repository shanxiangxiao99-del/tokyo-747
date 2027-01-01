/* Fine debris by the ten thousand: glass, crumbs of concrete, shreds of skin, insulation, splinters.
   Each speck is thrown once; from then on the graphics card works out its whole flight, fall and slide by itself,
   so they cost almost nothing while they fly and may lie about for good. */
const Gt = { n: 0 };
{
  const N = G.level > 1 ? 280000 : G.level ? 60000 : 14000,
    FR = G.level > 1 ? 11000 : G.level ? 3600 : 1000 /* thrown per picture at most */,
    /* glass has a store of its own: it is seen through, so it is drawn last */
    NG = G.level > 1 ? 90000 : G.level ? 26000 : 6000,
    pool = (n) => ({ n, a: [0, 1, 2, 3].map(() => new Float32Array(n * 4)), at: [], g: null, w: 0, top: 0, from: -1, cnt: 0, bud: FR }),
    PS = pool(N),
    PG = pool(NG),
    BS = 4096,
    rn = () => Math.random() - 0.5;
  /* number, terminal speed, size, how far apart the sizes are */
  const K = {
    glass: [0, 15, 0.02, 4.6],
    dice: [0.4, 19, 0.007, 1.2],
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
    /* splinters of a suit of armour: hard, small, white and black, a few red */
    mail: [11, 34, 0.034, 2.6],
  };
  /* the whole flight of a speck, worked out from how it was thrown */
  const HEAD = `attribute vec4 aA,aB,aC,aD;uniform float uGp;
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
`,
    FLY = `
 float sd=aD.w,t=uT-aA.w,tI=aC.z,k=9.81/aC.y,kd=aC.x;
 if(t<0.||(aC.w<0.&&t>tI)){gl_Position=vec4(2.,2.,2.,1.);return;}
 float tt=min(t,tI);vec3 vT=vec3(-1.7,-aC.y,-1.1),p=aA.xyz+vT*tt+(aB.xyz-vT)*(1.-exp(-k*tt))/k;
 /* light things sway on their way down */
 if(aC.y<9.)p.xz+=vec2(sin(t*3.1+sd),cos(t*2.3+sd*1.7))*min(tt,2.)*.45*step(t,tI+9.)*min(1.,(tI-tt)*2.);
 float u=t-tI,ld=0.;
 if(u>0.){float h=aD.z,b=h/4.905;p.xz+=aD.xy*(1.-exp(-6.*u));p.y=aC.w+(u<b?u*(h-4.905*u):0.);ld=smoothstep(0.,.22,u-b*.6);}
 float s=aB.w,D=distance(p,uCam),q=s*uGp/D;
 if(q<.6){if(h1(vec2(sd,9.))>max(q*1.7,.05)){gl_Position=vec4(2.,2.,2.,1.);return;}s*=min(.6/q,5.);}
 `;
  Gt.init = () => {
    Gt.u = { value: 800 };
    const g = (PS.g = new THREE.InstancedBufferGeometry());
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], 3),
    );
    g.setIndex([0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5]);
    /* 24.51: one store on the card, drawn in blocks of 4096. What is thrown together lies together: a block that is out of the picture or too far off is not asked for.
       Before, all of them went through the card in every picture, for good, once a few houses had come down */
    const feed = (P) => {
      const at = P.a.map((a) => new THREE.InstancedInterleavedBuffer(a, 4, 1).setUsage(THREE.DynamicDrawUsage));
      P.at = at;
      P.B = [];
      for (let o = 0; o < P.n; o += BS) {
        const g = new THREE.InstancedBufferGeometry();
        g.index = P.g.index;
        g.setAttribute('position', P.g.attributes.position);
        at.forEach((b, i) => g.setAttribute('a' + 'ABCD'[i], new THREE.InterleavedBufferAttribute(b, 4, o * 4)));
        g.instanceCount = 0;
        P.B.push({ g, o, n: Math.min(BS, P.n - o), b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], q: null, m: null });
      }
      P.cb = -1;
    };
    const hang = (P, m) => {
      m.visible = false;
      const F = new THREE.Frustum(),
        V = new THREE.Matrix4(),
        s = new THREE.Sphere();
      for (const e of P.B) {
        const o = (e.m = new THREE.Mesh(e.g, m.material));
        o.frustumCulled = !1;
        o.matrixAutoUpdate = !1;
        o.renderOrder = m.renderOrder;
        o.visible = !1;
        G.scene.add(o);
      }
      P.see = (c) => {
        F.setFromProjectionMatrix(V.multiplyMatrices(c.projectionMatrix, V.copy(c.matrixWorld).invert()));
        /* blocks that lie one behind the other in the store and are all in the picture go to the card as one: seventy orders less in every picture */
        let run = null;
        for (const e of P.B) {
          const n = clamp(P.top - e.o, 0, e.n);
          let on = n > 0;
          if (on) {
            const b = e.b,
              q = e.q || b,
              x0 = Math.min(b[0], q[0]), y0 = Math.min(b[1], q[1]), z0 = Math.min(b[2], q[2]),
              x1 = Math.max(b[3], q[3]), y1 = Math.max(b[4], q[4]), z1 = Math.max(b[5], q[5]);
            s.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
            s.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 6;
            on = F.intersectsSphere(s) && s.center.distanceTo(c.position) - s.radius < 1300 && !(Fx.shut.on && s.center.distanceTo(Fx.shut.p) - s.radius > Fx.shut.r);
          }
          /* the first one stays, empty: so that the card knows the program from the start */
          e.g.instanceCount = n;
          e.m.visible = (on && !run) || (!e.o && !n);
          if (!on) run = null;
          else if (run) run.instanceCount += n;
          else run = e.g;
        }
      };
    };
    feed(PS);
    const m = (Gt.m = new THREE.Mesh(
      g,
      G.mat(
        `${HEAD}varying vec3 vP,vN,vL,vK;
void main(){${FLY}/* a lump the size of a hand, a hand's breadth from the eye, is a wall: what flies by that close gets small. What lies on the ground stays */if(kd>3.5)s*=mix(smoothstep(.2,2.6,D),1.,ld);vK=vec3(kd,h1(vec2(sd*7.3,2.)),0.);
 vec3 v=position*(.5+.95*h1(vec2(sd*3.1,float(gl_VertexID)))),n;
 bool fl=(kd>1.5&&kd<3.5)||kd>5.5&&kd<6.5;
 if(fl){v.y*=.04;v.y+=(v.x*v.x*(h1(vec2(sd,4.))-.4)+v.z*v.z*(h1(vec2(sd,5.))-.5))*.8;n=vec3(0.,1.,0.);}
 else{if(kd>4.5&&kd<5.5)v*=vec3(2.6,.35,.4);else if(kd>3.5&&kd<4.5)v*=vec3(1.7,.5,.6);
 /* a piece of floor or of armour is a slab: the same six corners, but three on top and three below, so that it has a rim. Pinched to an edge all round it looked like paper */
 else if(kd>7.5&&(kd<9.5||kd>10.5)){vec3 ap=abs(position);float sg=position.x+position.y+position.z,e=float(gl_VertexID),an=(ap.y>.5?2.094:ap.z>.5?4.189:0.)+(sg<0.?2.0944+mix(.12,1.,h1(vec2(sd*2.9,3.))):0.)+(h1(vec2(sd*5.3,e))-.5)*.5,rr=.62+.6*h1(vec2(sd*3.1,e));
  v=vec3(cos(an)*rr*1.12,sg*(kd>10.5?.2:kd<8.5?.62:min(.5,.1/s+.05))*(.82+.36*h1(vec2(sd*1.7,e))),sin(an)*rr);}
 else if(kd>9.5)v*=vec3(3.2,.055,.055);else v.y*=.72;n=normalize(position+1e-3);}
 vec3 ax=normalize(vec3(h1(vec2(sd,1.)),h1(vec2(sd,2.)),h1(vec2(sd,3.)))-.5+1e-3);
 mat3 M=rot(ax,sd*40.+tt*(5.+22.*h1(vec2(sd,6.)))),L=rot(vec3(0.,1.,0.),sd*40.);
 vL=v*s;vK.z=(kd>8.5&&kd<9.5)?sign(v.y):0.;v=mix(M*v,L*v,ld);vN=mix(M*n,L*n,ld);vP=p+v*s;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        `varying vec3 vP,vN,vL,vK;
void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float k=vK.x,r=vK.y;vec3 a,R=reflect(V,n);float sp=0.,pw=30.;
 if(k<1.5)a=mix(vec3(.3,.285,.26),vec3(.6,.57,.52),r);
 else if(k<2.5){a=r<.42?vec3(.74,.75,.75):r<.74?vec3(.46,.48,.5):r<.92?vec3(.25,.29,.13):vec3(.09);sp=r<.42?.12:.55;}
 else if(k<3.5)a=mix(vec3(.62,.56,.4),vec3(.82,.8,.74),r);
 else if(k<4.5)a=mix(vec3(.035),vec3(.16,.15,.14),r*r);
 else if(k<5.5)a=mix(vec3(.25,.16,.08),vec3(.5,.36,.2),r);
 else if(k<6.5)a=mix(vec3(.07,.12,.025),vec3(.2,.24,.06),r);
 else if(k<7.5)a=mix(vec3(.3,.12,.08),vec3(.45,.25,.17),r);
 else if(k<9.5){a=mix(vec3(.3,.29,.27),vec3(.56,.54,.5),fract(r*7.3));a=r>.86?vec3(.62,.58,.5):r<.07?vec3(.36,.2,.14):a;n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,V)>0.)n=-n;
  /* smooth above and below, broken and full of pebbles at the rim */
  float rim=k>8.5?1.-step(.97,abs(vK.z)):1.;vec3 fa=abs(cross(dFdx(vL),dFdy(vL)));vec2 q=(fa.y>max(fa.x,fa.z)?vL.xz:fa.x>fa.z?vL.zy:vL.xy)+vK.z*.31;float g=vn(q*(9.+rim*26.)+vK.y*17.);a*=mix(.8+.3*vn(q*3.+vK.y*40.)+.12*g,.62+.34*g+.3*vn(q*131.)*(1.-smoothstep(.004,.02,length(fwidth(q))))+.16*vn(q*7.),rim);}
 else if(k<10.5)a=vec3(.13,.07,.045);
 else{a=r<.62?vec3(.72,.71,.69):r<.9?vec3(.05,.05,.055):vec3(.4,.03,.03);sp=.5;pw=60.;n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,V)>0.)n=-n;R=reflect(V,n);}
 float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,1.,sv);if(sp>0.)c+=uSunC*sv*pow(max(dot(R,uSun),0.),pw)*sp+skyL(vec3(R.x,max(R.y,.02),R.z))*sp*.35;
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide, u: { uGp: Gt.u } },
      ),
    ));
    m.frustumCulled = !1;
    m.renderOrder = 3;
    hang(PS, m);
    {
      const [P, I] = Gs.verts(),
        q = (PG.g = new THREE.InstancedBufferGeometry());
      q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      q.setIndex(I);
      feed(PG);
      const o = (Gt.mg = new THREE.Mesh(
        q,
        Gs.mat(
          `${HEAD}varying vec3 vP,vN;varying vec4 vK;${Gs.vert}
void main(){${FLY}
 /* a shard smaller than a dot far away: one face of it is enough. And none that lies outside the picture */
 if(D>20.&&q<1.&&(position.y<0.||position.z>=0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);float r=3.*s;
 if(clip.w+r<0.||abs(clip.x)>clip.w+r*(abs(projectionMatrix[0][0])+1.02)||abs(clip.y)>clip.w+r*(abs(projectionMatrix[1][1])+1.02)){gl_Position=vec4(2.,2.,2.,1.);return;}
 float dc=step(.2,kd),s1=sd*97.+3.;vec3 v,n;shard(position,s1,s,dc,v,n);
 vec3 ax=normalize(vec3(h1(vec2(sd,1.)),h1(vec2(sd,2.)),h1(vec2(sd,3.)))-.5+1e-3);
 mat3 M=rot(ax,sd*40.+tt*(4.+16.*h1(vec2(sd,6.)))),L=rot(vec3(0.,1.,0.),sd*40.);
 /* some lean on others where they lie */vec3 tl=vec3(h1(vec2(sd,8.))-.5,0.,h1(vec2(sd,9.))-.5)*.5;
 vN=normalize(mix(M*n,L*n+tl*n.y,ld));vP=p+mix(M*v,L*v,ld);vK=vec4(step(0.,position.z),h1(vec2(sd,7.)),smoothstep(.035,.012,aB.w),dc);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        ),
      ));
      o.frustumCulled = !1;
      o.renderOrder = 8;
      hang(PG, o);
    }
  };
  /* k what it is, p from where, v speed carried along, n how many, sp how hard it is flung, o: r how wide the place is, s size, up lift */
  const LQ = [];
  /* x to the power of 2.4 out of a table, right to the sixth digit: the power itself was a quarter of the time a speck took */
  const PW = new Float64Array(1026),
    far = (x) => {
      const q = x * 1024,
        i = q | 0;
      return PW[i] + (PW[i + 1] - PW[i]) * (q - i);
    };
  for (let i = 0; i < 1026; i++) PW[i] = Math.pow(i / 1024, 2.4);
  /* when it lands. With drag as here everything hangs on two numbers, the height and the speed upwards, both measured in what it falls at in the end: that is worked out once
     for a grid of them, and one step of Newton from there is as near as six from a guess. Before, this was half the time a speck took */
  const NH = 160,
    NV = 112,
    LT = new Float32Array((NH + 1) * (NV + 1)),
    down0 = (h, vy, vt) => {
      const kk = 9.81 / vt;
      let t = Math.max((vy + Math.sqrt(vy * vy + 19.62 * Math.max(h, 0))) / 9.81, h / vt);
      for (let a = 0; a < 40; a++) {
        const E = Math.exp(-kk * t),
          F = h - vt * t + ((vy + vt) * (1 - E)) / kk,
          d = -vt + (vy + vt) * E;
        if (d > -0.02 * vt) t += 0.02 * vt;
        else {
          t = Math.max(0, t - F / d);
          if (Math.abs(F / d) < 1e-4) break;
        }
      }
      return t;
    },
    /* height / 16 per step of its root, speed from -3 to 4 */
    down = (h, vy, vt) => {
      const H = (h * 9.81) / (vt * vt),
        V = vy / vt,
        a = Math.sqrt(H > 0 ? H : 0) * 16,
        b = (V + 3) * 16;
      if (!(H > 0.0005 && a < NH - 1 && b >= 0 && b < NV - 1)) return down0(h, vy, vt);
      const i = a | 0,
        j = b | 0,
        p = a - i,
        q = b - j,
        o = i * (NV + 1) + j,
        T = (LT[o] * (1 - q) + LT[o + 1] * q) * (1 - p) + (LT[o + NV + 1] * (1 - q) + LT[o + NV + 2] * q) * p,
        E = Math.exp(-T),
        d = (1 + V) * E - 1;
      if (d > -0.12) return down0(h, vy, vt);
      return ((T - (H - T + (1 + V) * (1 - E)) / d) * vt) / 9.81;
    };
  for (let i = 0; i <= NH; i++) for (let j = 0; j <= NV; j++) LT[i * (NV + 1) + j] = down0((i / 16) ** 2 / 9.81, j / 16 - 3, 1) * 9.81;
  /* chance and directions out of tables, begun at another place every time: a dozen calls for every speck were a third of its time */
  const NR = 1 << 16,
    RT = new Float32Array(NR + 64),
    ND = 8192,
    DR = new Float32Array(ND * 3);
  for (let i = 0; i < RT.length; i++) RT[i] = Math.random();
  for (let i = 0; i < ND; i++) {
    const c = Math.random() * 2 - 1,
      f = Math.random() * TAU,
      s = Math.sqrt(1 - c * c);
    DR[i * 3] = Math.cos(f) * s;
    DR[i * 3 + 1] = c;
    DR[i * 3 + 2] = Math.sin(f) * s;
  }
  Gt.burst = (k, p, v, n, sp, o = {}) => {
    const q = K[k],
      gl = k === 'glass' || k === 'dice',
      P = gl ? PG : PS;
    if (!P.g || !q) return;
    /* the skin of an aircraft: five times as much as before 24.46, and among the shreds torn sheets as long as an arm, thinner ones the further they fly.
       What comes off houses: nearly twice as much */
    if (!o.late) {
      if (k === 'skin') {
        if (!o.sh && n >= 5) Gt.burst('skin', p, v, n * 0.14, sp * 1.1, { ...o, sh: 1, s: (o.s || 1) * (2.6 + 2.6 * Math.random()) });
        n *= 5;
      } else if (k === 'chunk' || k === 'plate' || k === 'bar' || k === 'stone') n *= 1.8;
    }
    if (!o.late) n = Math.round(n * (G.level > 1 ? 1 : G.level ? 0.55 : 0.2) * clamp(14 / (G.phys + 1), 0.35, 1));
    /* what does not fit into this picture comes in one of the next: nothing is lost, and nothing stumbles */
    if (n > P.bud) {
      const m = Math.max(0, P.bud | 0);
      if (LQ.length < 900) LQ.push([k, { x: p.x, y: p.y, z: p.z }, { x: v.x, y: v.y, z: v.z }, n - m, sp, { ...o, late: 1 }, G.t]);
      n = m;
    }
    if (n < 1) return;
    P.bud -= n;
    const [A, B, C, D] = P.a,
      N = P.n;
    const r = o.r || 2.5,
      vt0 = q[1],
      wet = (o.y ?? 1) && City.cls(p.x + v.x * 0.6, p.z + v.z * 0.6) === 0,
      fl = o.fl ?? (wet ? -0.4 : Vs.on(p.x, p.z) ? Vs.h(p.x, p.z) + 0.03 : GY + 0.03),
      ux = o.n ? o.n.x : 0,
      uy = o.n ? o.n.y : 0,
      uz = o.n ? o.n.z : 0,
      sz = q[2] * (o.s || 1),
      T = G.t;
    if (P.from < 0) P.from = P.w;
    const big = q[0] > 7.5 && fl > 0,
      up = o.up || 0,
      T1 = T + (o.T || 0);
    let R = (Math.random() * NR) | 0;
    for (let i = 0; i < n; i++, R = (R + 13) & (NR - 1)) {
      const j = P.w * 4,
        dr = ((RT[R] * ND) | 0) * 3,
        x = p.x + (RT[R + 1] - 0.5) * r,
        y = Math.max(p.y + (RT[R + 2] - 0.5) * r, fl > 0 ? fl + 0.05 : 0.1),
        z = p.z + (RT[R + 3] - 0.5) * r,
        /* most stay with the rest, a few are flung far */ e = 0.25 + far(RT[R + 4]) * 2.1,
        m = 0.15 + 0.8 * RT[R + 5],
        vx = v.x * m + (DR[dr] + ux * 0.9) * sp * e,
        vy = v.y * m + (DR[dr + 1] + 0.25 + uy * 0.9) * sp * e * 0.8 + up * RT[R + 6],
        vz = v.z * m + (DR[dr + 2] + uz * 0.9) * sp * e,
        vt = vt0 * (0.75 + 0.5 * RT[R + 7]),
        kk = 9.81 / vt,
        h = y - fl;
      let flo = fl,
        t = down(h, vy, vt),
        E = Math.exp(-kk * t);
      if (big) {
        /* big ones come to lie on top of the heap */
        const ph = Math.min(Bd.pile(x - 1.7 * t + ((vx + 1.7) * (1 - E)) / kk, z - 1.1 * t + ((vz + 1.1) * (1 - E)) / kk), y - 0.1);
        if (ph > fl + 0.2) {
          flo = ph + 0.02;
          t = down(y - flo, vy, vt);
          E = Math.exp(-kk * t);
        }
      }
      const vi = Math.abs(-vt + (vy + vt) * E);
      {
        /* the room this block takes: from where it is thrown to where it comes to lie, and the top of the way */
        const c = (P.w / BS) | 0;
        if (c !== P.cb) {
          if (P.cb >= 0) P.B[P.cb].q = null;
          P.cb = c;
          const e = P.B[c];
          e.q = P.top > e.o + 1 ? e.b : null;
          e.b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        }
        const b = P.B[c].b,
          hi = y + (vy > 0 ? (vy * vy) / 19.6 : 0),
          lx = x - 1.7 * t + ((vx + 1.7) * (1 - E)) / kk,
          lz = z - 1.1 * t + ((vz + 1.1) * (1 - E)) / kk;
        if (x < b[0]) b[0] = x;
        if (lx < b[0]) b[0] = lx;
        if (x > b[3]) b[3] = x;
        if (lx > b[3]) b[3] = lx;
        if (z < b[2]) b[2] = z;
        if (lz < b[2]) b[2] = lz;
        if (z > b[5]) b[5] = z;
        if (lz > b[5]) b[5] = lz;
        if (y < b[1]) b[1] = y;
        if (flo < b[1]) b[1] = flo;
        if (hi > b[4]) b[4] = hi;
      }
      A[j] = x;
      A[j + 1] = y;
      A[j + 2] = z;
      A[j + 3] = T1;
      B[j] = vx;
      B[j + 1] = vy;
      B[j + 2] = vz;
      const r3 = RT[R + 8];
      B[j + 3] = sz * (0.45 + r3 * r3 * r3 * q[3]);
      C[j] = q[0];
      C[j + 1] = vt;
      C[j + 2] = t;
      C[j + 3] = flo;
      D[j] = (-1.7 + (vx + 1.7) * E) * 0.09;
      D[j + 1] = (-1.1 + (vz + 1.1) * E) * 0.09;
      D[j + 2] = vi * (vt0 < 9 ? 0 : 0.16 + 0.12 * RT[R + 9]);
      /* its own number: turning, colour and shape hang on it, so it stays a new one each time */
      D[j + 3] = Math.random();
      if (++P.w === N) P.w = 0;
      if (P.top < N) P.top++;
      P.cnt++;
    }
    Gt.n = PS.top + PG.top;
  };
  Gt.see = (cam) => {
    PS.see?.(cam);
    PG.see?.(cam);
  };
  Gt.step = () => {
    if (!PS.g) return;
    if (LQ.length) {
      const L = LQ.splice(0, LQ.length);
      for (const q of L) {
        /* it has travelled on meanwhile; much too late means never */
        const d = G.t - q[6];
        if (d < 0 || d > 0.25) continue;
        /* nothing more fits into this picture: it waits as it is, instead of being copied anew hundreds of times in every picture of a collapse */
        if ((q[0] === 'glass' || q[0] === 'dice' ? PG : PS).bud < 1) {
          LQ.push(q);
          continue;
        }
        const nq = LQ.length;
        Gt.burst(q[0], q[1], q[2], q[3], q[4], q[5]);
        if (LQ.length > nq) LQ[LQ.length - 1][6] = q[6];
      }
    }
    Gs.step();
    Gt.u.value = (Fx.H * G.cam.projectionMatrix.elements[5]) / 2;
    for (const P of [PS, PG]) {
      P.bud = (P === PG ? 1.4 : 1) * FR * 0.5;
      if (P.from < 0) continue;
      const N = P.n,
        n = Math.min(P.cnt, N),
        a = Math.min(n, N - P.from);
      for (const b of P.at) {
        if (n >= N) b.addUpdateRange(0, N * 4);
        else {
          b.addUpdateRange(P.from * 4, a * 4);
          if (n > a) b.addUpdateRange(0, (n - a) * 4);
        }
        b.needsUpdate = !0;
      }
      P.from = -1;
      P.cnt = 0;
    }
  };
  Gt.clear = () => {
    Gt.n = 0;
    LQ.length = 0;
    for (const P of [PS, PG]) {
      P.w = P.top = P.cnt = 0;
      P.from = -1;
      P.cb = -1;
      for (const e of P.B || []) (e.g.instanceCount = 0), e.m && (e.m.visible = !1), (e.q = null), (e.b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
    }
  };
}
