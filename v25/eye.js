/* Seen from the captain's seat: the windows crack and burst, everything loose takes off, panels tear out, the light goes.
   All of it lives in the flight deck's own frame (origin: his eyes, x right, y up, z back). */
{
  const X = 0.53,
    rn = () => Math.random() - 0.5,
    t0 = V3(),
    t1 = V3(),
    t2 = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    ax = V3(),
    PRE = (m) => {
      m.transparent = !0;
      m.depthWrite = !1;
      m.side = THREE.DoubleSide;
      m.blending = THREE.CustomBlending;
      m.blendEquation = THREE.AddEquation;
      m.blendSrc = THREE.OneFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
      m.blendSrcAlpha = THREE.OneFactor;
      m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
      m.userData.dk = 1;
      return m;
    };
  /* shared by glass and flying bits */
  const E = {
    uEy: { value: V3() },
    uSd: { value: V3(0, 1, 0) },
    uSc: { value: V3() },
    uAc: { value: V3() },
    uTb: { value: 0 },
    uGl: { value: V3(0, -9.81, 0) },
  };
  Dk.E = E;
  const H = `float h1(float n){return fract(sin(n*12.9898)*43758.5453);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  /* ---------- the panes ---------- */
  const PF = `varying vec2 vQ;varying vec3 vP;uniform vec3 uEy,uSd,uSc,uAc,uNn;uniform vec4 uCk[3];uniform vec4 uSt;${H}
/* spokes and arcs running out from where it was struck; R: how far they have got */
float web(vec2 p,vec4 k,float px){vec2 d=p-k.xy;float R=k.z,r=length(d);if(R<=.001||r>R)return 0.;float sd=k.w,a=atan(d.y,d.x)/6.2832+.5,s=0.,wob=(n2(d*4.+sd)-.5)*.016+(n2(d*23.+sd*3.)-.5)*.007;
 for(int j=0;j<3;j++){float N=j==0?14.:j==1?37.:83.,u=(a+wob*(j==0?1.:.7)/(.3+r*2.))*N+float(j)*.37+sd,i=floor(u),f=fract(u)-.5,L=R*(j==0?.5+.9*h1(i+sd):j==1?.1+.55*h1(i*1.7+sd+9.):.04+.2*h1(i*2.3+sd+4.)),w=.0005+.001*h1(i+sd*2.)*max(0.,1.-r/L);s=max(s,smoothstep(w+px*1.3,w*.4,abs(f)/N*6.2832*r)*step(r,L)*step(j==0?0.:j==1?.03:.012,r)*(.45+.55*h1(i*3.+sd)));}
 float q=pow(r,.6)*17.+(n2(vec2(a*37.,sd))-.5)*1.1,j=floor(q),g=abs(fract(q)-.5),sec=floor((a+wob)*37.+sd),on=step(h1(j*7.3+sec*1.9+sd),.62*(1.-r/R)+.1);
 s=max(s,smoothstep(.0009+px*1.3,.0002,g/(10.2*pow(max(r,.02),-.4)))*on*.75*step(r,R*.86));
 return max(s,smoothstep(.034,0.,r+(n2(d*80.)-.5)*.05)*.95);}
float cells(vec2 p,float px){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+7.7)),r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return smoothstep(.07+px,.0,sqrt(b)-sqrt(a));}
void main(){vec3 v=normalize(vP-uEy);float px=max(length(fwidth(vQ))*.5,1e-5);
 /* fingerprints and fine scratches show against the sun */
 float fs=pow(max(dot(v,uSd),0.),14.),sm=n2(vQ*9.)*n2(vQ*37.+3.);float sc=smoothstep(.965,1.,n2(vec2(vQ.x*240.+vQ.y*31.,vQ.y*9.)))+.6*smoothstep(.97,1.,n2(vec2(vQ.y*260.-vQ.x*50.,vQ.x*7.+5.)));
 vec3 c=uSc*fs*(.006+.022*sm+.05*sc);float al=0.;
 float w=0.;for(int i=0;i<3;i++)w=max(w,web(vQ,uCk[i],px));
 float cz=uSt.y>0.?cells(vQ*26.,px*26.)*smoothstep(1.-uSt.y,1.-uSt.y+.25,n2(vQ*2.6+uSt.z)):0.;w=max(w,cz*.75);
 if(w>.003){float gl=.35+.65*h2(floor(vQ*90.));vec3 k=uAc*(.5+.35*gl)+uSc*(.05+.32*pow(gl,6.)+.5*fs);c=c*(1.-w)+k*w*.8;al=w*.82;}
 /* milky where it has gone to powder, and dust in the air */
 float mk=clamp(uSt.y*.5*n2(vQ*5.+2.),0.,.5);c+=uAc*.7*mk*(1.-al);al+=mk*(1.-al);
 float du=1.-exp(-uSt.w);c=c*(1.-du)+(uAc*.34+uSc*(.06+.3*fs))*vec3(1.,.93,.83)*du*(.75+.5*n2(vQ*2.+uSt.z));al=al+(1.-al)*du;
 if(uSt.x>.5){c=(uAc*.34+uSc*.08)*vec3(1.,.93,.83)*du;al=du;}
 gl_FragColor=vec4(c,al);}`;
  const SV = `attribute vec3 aC,aN;attribute vec4 aR;uniform vec4 uSh;uniform vec3 uGl,uHp;varying vec3 vP,vN;varying float vE,vR;attribute float aE;
vec3 rot(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
/* uSh: time since it burst, how fast what comes in is moving, seed, spread */
void main(){float t=max(uSh.x-length(aC-uHp)*.0016*uSh.y*0.-aR.w*.006,0.),k=.12+.78*aR.x*aR.x;vec3 a=normalize(aR.xyz-.5+1e-3),o=normalize(aC-uHp+vec3(0.,0.,.12)+(aR.yzx-.5)*.25);
 vec3 v=vec3(0.,0.,1.)*uSh.y*k+o*uSh.w*(.3+aR.y*1.6);float dr=1.1;vec3 c=aC+v*(1.-exp(-dr*t))/dr+.5*uGl*t*t;c.y=max(c.y,-1.32+aR.z*.02);c.z=min(c.z,1.27);
 float g=t*(5.+26.*aR.y);vec3 p=c+rot(position,a,g);vP=p;vN=rot(aN,a,g);vE=aE;vR=aR.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    SF = `varying vec3 vP,vN;varying float vE,vR;uniform vec3 uEy,uSd,uSc,uAc;
void main(){vec3 v=normalize(vP-uEy),n=normalize(vN);if(dot(n,v)>0.)n=-n;float f=.05+.95*pow(1.-abs(dot(n,v)),4.);vec3 r=reflect(v,n);float s=pow(max(dot(r,uSd),0.),60.);float e=smoothstep(.55,1.,vE);
 vec3 c=mix(uAc*vec3(.62,.75,.7),uAc*1.15,.5+.5*r.y)*(f*.8+.05)+uSc*s*1.6+uAc*vec3(.5,.78,.68)*e*.55+uSc*e*.05;float a=clamp(.07+f*.5+e*.6,0.,.93);gl_FragColor=vec4(c,a);}`;
  /* one pane: polygon in its own metres, cut along spokes and rings into splinters */
  const splinters = (q, c, R) => {
    const P = [],
      clip = (a, b, poly) => {
        /* keep what lies left of a->b */ const o = [];
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i],
            r = poly[(i + 1) % poly.length],
            dp = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
            dr = (b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0]);
          if (dp >= 0) o.push(p);
          if (dp >= 0 !== dr >= 0) {
            const t = dp / (dp - dr);
            o.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]);
          }
        }
        return o;
      },
      rr = [0, 0.018, 0.04, 0.066, 0.096, 0.13, 0.168, 0.21, 0.256, 0.306, 0.36, 0.418, 0.48, 0.546, 0.616, 0.69, 0.768, 0.85, 0.94, 1.04],
      node = (j, i, N) => {
        const h = hashI(j, i, 3),
          k = hashI(j, i, 4),
          a = ((i + (h - 0.5) * 0.7) / N) * TAU,
          r = rr[j] * (1 + (k - 0.5) * 0.22);
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      };
    for (let j = 0; j < rr.length - 1; j++) {
      const N = [7, 10, 14, 18, 22, 27, 31, 35, 39, 43, 47, 51, 55, 59, 63, 67, 71, 75, 79][j];
      for (let i = 0; i < N; i++) {
        /* rings do not share the same number of spokes; sample the outer ring at the same angles */
        const a = node(j, i, N),
          b = node(j, (i + 1) % N, N),
          e = node(j + 1, i, N),
          f = node(j + 1, (i + 1) % N, N);
        const T = j && R() < 0.6 ? (R() < 0.5 ? [[a, e, f], [a, f, b]] : [[a, e, b], [b, e, f]]) : [[a, e, f, b]];
        for (let p of T) {
          let s = 0;
          for (let k = 0; k < p.length; k++) {
            const u = p[k],
              v = p[(k + 1) % p.length];
            s += u[0] * v[1] - u[1] * v[0];
          }
          if (s < 0) p = p.slice().reverse();
          for (let k = 0; k < 4 && p.length > 2; k++) p = clip(q[k], q[(k + 1) % 4], p);
          if (p.length > 2) P.push(p);
        }
      }
    }
    return P;
  };
  Dk.panes = [];
  Dk.glass = (R) => {
    const rg = RNG(11);
    Pit.pn.forEach((P, i) => {
      const p = P.map((a) => V3(...a)),
        ux = p[1].clone().sub(p[0]).normalize(),
        n = ux.clone().cross(p[3].clone().sub(p[0])).normalize(),
        uy = n.clone().cross(ux),
        q = p.map((a) => {
          const d = a.clone().sub(p[0]);
          return [d.dot(ux), d.dot(uy)];
        }),
        u = {
          ...E,
          uNn: { value: n },
          uCk: { value: [V4(0, 0, 0, 1), V4(0, 0, 0, 2), V4(0, 0, 0, 3)] },
          uSt: { value: V4(0, 0, i * 3.1, 0) },
        },
        m = PRE(
          new THREE.ShaderMaterial({
            uniforms: u,
            vertexShader: `attribute vec2 aQ;varying vec2 vQ;varying vec3 vP;void main(){vQ=aQ;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: PF,
          }),
        ),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((a) => a.clone().addScaledVector(n, 0.012).toArray()), 3));
      g.setAttribute('aQ', new THREE.Float32BufferAttribute(q.flat(), 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const o = new THREE.Mesh(g, m);
      o.renderOrder = 5;
      R.add(o);
      /* splinters */
      const cx = q.reduce((a, b) => a + b[0], 0) / 4,
        cy = q.reduce((a, b) => a + b[1], 0) / 4,
        S = splinters(q, [cx + (rg() - 0.5) * 0.3, cy + (rg() - 0.5) * 0.12], rg),
        ps = [],
        aC = [],
        aN = [],
        aR = [],
        aE = [],
        I = [],
        w3 = (a, z) => p[0].clone().addScaledVector(ux, a[0]).addScaledVector(uy, a[1]).addScaledVector(n, z);
      for (const s of S) {
        const c = [0, 0];
        for (const a of s) {
          c[0] += a[0] / s.length;
          c[1] += a[1] / s.length;
        }
        const C = w3(c, 0.012),
          r = [rg(), rg(), rg(), rg()],
          b = ps.length / 3,
          put = (a, e) => {
            const k = w3(a, 0.012).sub(C);
            ps.push(k.x, k.y, k.z);
            aC.push(C.x, C.y, C.z);
            aN.push(n.x, n.y, n.z);
            aR.push(...r);
            aE.push(e);
          };
        put(c, 0);
        for (const a of s) put(a, 1);
        for (let k = 0; k < s.length; k++) I.push(b, b + 1 + k, b + 1 + ((k + 1) % s.length));
      }
      const sg = new THREE.BufferGeometry(),
        f = (k, a, z) => sg.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
      f('position', ps, 3);
      f('aC', aC, 3);
      f('aN', aN, 3);
      f('aR', aR, 4);
      f('aE', aE, 1);
      sg.setIndex(I);
      const su = { ...E, uSh: { value: V4(0, 60, 0, 6) }, uHp: { value: w3([cx, cy], -0.1) } },
        sm = PRE(new THREE.ShaderMaterial({ uniforms: su, vertexShader: SV, fragmentShader: SF })),
        so = new THREE.Mesh(sg, sm);
      so.renderOrder = 6;
      so.visible = !1;
      so.frustumCulled = !1;
      R.add(so);
      Dk.panes.push({ i, m: o, u, q, c: [cx, cy], C: w3([cx, cy], 0.012), n, so, su, gone: 0, cz: 0, T: [0, 0, 0], K: 0, w3, ar: Math.abs(q[2][0] - q[0][0]) * Math.abs(q[2][1] - q[0][1]) });
    });
  };
  /* crack a pane: at (fraction of it), how far the cracks may run */
  Dk.crack = (i, a, b, r) => {
    const P = Dk.panes[i];
    if (!P || P.gone) return;
    const k = P.K++ % 3,
      q = P.q,
      x = mix(mix(q[0][0], q[1][0], a), mix(q[3][0], q[2][0], a), b),
      y = mix(mix(q[0][1], q[1][1], a), mix(q[3][1], q[2][1], a), b);
    P.u.uCk.value[k].set(x, y, 0.02, 1 + Math.random() * 40);
    P.T[k] = r;
    Dk.hurt = 1;
  };
  Dk.burst = (i, v, sp = 6) => {
    const P = Dk.panes[i];
    if (!P || P.gone) return;
    P.gone = 1;
    P.t = 0;
    P.u.uSt.value.x = 1;
    P.so.visible = !0;
    P.su.uSh.value.set(0, v, 0, sp);
    P.su.uHp.value.copy(P.C).addScaledVector(P.n, -0.1);
    Dk.hurt = 1;
  };
  /* ---------- flying bits: concrete, plastic, paper scraps, water, sparks. Their flight is computed on the graphics card ---------- */
  const NB = 1800;
  let bI = 0,
    bG,
    bA,
    bLo = 1e9,
    bHi = -1;
  Dk.bits = (R) => {
    const b = new THREE.BufferGeometry(),
      p = [
        [-0.5, -0.4, -0.3],
        [0.5, -0.5, -0.2],
        [0.35, 0.45, -0.35],
        [-0.42, 0.5, -0.25],
        [-0.4, -0.35, 0.3],
        [0.42, -0.4, 0.35],
        [0.45, 0.38, 0.25],
        [-0.36, 0.42, 0.32],
      ],
      f = [
        [0, 2, 1, 0, 3, 2],
        [4, 5, 6, 4, 6, 7],
        [0, 1, 5, 0, 5, 4],
        [2, 3, 7, 2, 7, 6],
        [1, 2, 6, 1, 6, 5],
        [3, 0, 4, 3, 4, 7],
      ].flat(),
      v = [],
      n = [];
    for (let i = 0; i < f.length; i += 3) {
      const a = V3(...p[f[i]]),
        c = V3(...p[f[i + 1]]),
        d = V3(...p[f[i + 2]]),
        m = c.clone().sub(a).cross(d.clone().sub(a)).normalize();
      for (const q of [a, c, d]) {
        v.push(q.x, q.y, q.z);
        n.push(m.x, m.y, m.z);
      }
    }
    bG = new THREE.InstancedBufferGeometry();
    bG.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    bG.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    bG.instanceCount = NB;
    bA = {};
    for (const k of ['iP', 'iV', 'iR', 'iC']) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      bG.setAttribute(k, a);
      bA[k] = a;
    }
    bA.iP.array.fill(-1e6);
    const m = new THREE.ShaderMaterial({
      uniforms: E,
      vertexShader: `attribute vec4 iP,iV,iR,iC;uniform float uTb;uniform vec3 uGl;varying vec3 vN,vC,vP;varying float vG;
vec3 rot(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
/* iP: where, when. iV: speed, life. iR: size xyz (z<0: glows), seed. iC: colour, drag */
void main(){float t=uTb-iP.w;if(t<0.||t>iV.w){gl_Position=vec4(2.,2.,2.,1.);return;}float d=max(iC.w,.05);vec3 c=iP.xyz+iV.xyz*(1.-exp(-d*t))/d+.5*uGl*t*t*(iR.z<0.?.7:1.);c.y=max(c.y,-1.32);c.z=min(c.z,1.27);
 vec3 a=normalize(vec3(fract(iR.w*7.1),fract(iR.w*13.7),fract(iR.w*3.3))-.5+1e-3);float g=fract(iR.w*17.3)*6.28+t*(4.+30.*fract(iR.w*5.3));vec3 z=vec3(iR.xy,abs(iR.z)),p;vG=iR.z<0.?1.-t/iV.w:0.;
 if(iR.z<0.){/* a spark is drawn out along its way */vec3 v=iV.xyz*exp(-d*t)+uGl*t;float l=length(v);vec3 e=v/max(l,1e-3),s=normalize(cross(e,vec3(.3,.9,.2)));p=c+e*position.x*(iR.x+l*.012)+s*position.y*iR.y+cross(e,s)*position.z*iR.y;vN=vec3(0.,1.,0.);}
 else{p=c+rot(position*z,a,g);vN=rot(normal,a,g);}
 vC=iC.rgb;vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vN,vC,vP;varying float vG;uniform vec3 uSd,uSc,uAc;void main(){vec3 n=normalize(vN);vec3 c=vC*(uAc*(.22+.2*n.y+.18*max(-n.z,0.))+uSc*.16*max(dot(n,uSd),0.));if(vG>0.)c=vC*vG*vG;gl_FragColor=vec4(c,1.);}`,
    });
    m.userData.dk = 1;
    const o = new THREE.Mesh(bG, m);
    o.frustumCulled = !1;
    R.add(o);
    Dk.bm = o;
  };
  const KC = {
    con: [[0.42, 0.41, 0.39], [0.55, 0.53, 0.5], [0.3, 0.3, 0.3]],
    dirt: [[0.2, 0.15, 0.1], [0.28, 0.22, 0.15], [0.13, 0.11, 0.09]],
    dark: [[0.05, 0.05, 0.055], [0.12, 0.11, 0.1], [0.3, 0.25, 0.19]],
    pap: [[0.85, 0.85, 0.82], [0.75, 0.77, 0.8], [0.9, 0.86, 0.75]],
    wat: [[0.55, 0.68, 0.72], [0.75, 0.85, 0.88], [0.4, 0.55, 0.6]],
  };
  /* k: what, p: where, v: mean speed, n: how many, r: scatter in place, s: scatter in speed */
  Dk.spray = (k, p, v, n, r = 0.3, s = 8, z = 0.02) => {
    const A = bA,
      e = 1 / G.expo;
    for (let i = 0; i < n; i++) {
      const j = bI;
      bI = (bI + 1) % NB;
      const u = Math.random(),
        sz = z * (0.14 + 1.9 * Math.pow(u, 5)),
        gl = k === 'spark',
        c = gl ? [e * 7, e * (2.4 + 2 * u), e * 0.7] : KC[k][(Math.random() * 3) | 0];
      A.iP.setXYZW(j, p.x + rn() * r * 2, p.y + rn() * r * 1.2, p.z + rn() * r * 0.4, E.uTb.value + (gl ? 0 : Math.random() * 0.004));
      A.iV.setXYZW(j, v.x + rn() * s, v.y + rn() * s, v.z * (0.35 + 0.9 * Math.random()) + rn() * s * 0.5, gl ? 0.25 + Math.random() * 0.7 : 6);
      if (gl) A.iR.setXYZW(j, 0.01, 0.0022, -1, Math.random());
      else if (k === 'pap') A.iR.setXYZW(j, sz * 3, sz * 2.4, 0.0008, Math.random());
      else A.iR.setXYZW(j, sz, sz * (0.5 + Math.random() * 0.6), sz * (0.35 + Math.random() * 0.6), Math.random());
      A.iC.setXYZW(j, c[0], c[1], c[2], gl ? 1.2 : k === 'pap' ? 3.5 : 0.7);
      bLo = Math.min(bLo, j);
      bHi = Math.max(bHi, j);
    }
  };
  /* ---------- loose things ---------- */
  const B = [
    /* solid blocks they land on: x0,x1,y0,y1,z0,z1 */
    [X - 1.35, X + 1.35, -0.9, -0.252, -1.7, -0.845],
    [X - 1.6, X - 0.99, -1.4, -0.573, -0.9, 1.05],
    [X + 0.99, X + 1.6, -1.4, -0.573, -0.9, 1.05],
    [X - 0.27, X + 0.27, -1.4, -0.825, -0.95, 0.15],
    [X + 0.27, X + 0.8, -1.4, -0.9, -0.1, 0.45],
    [X - 0.8, X - 0.27, -1.4, -0.9, -0.1, 0.45],
    [X * 2 - 0.2, X * 2 + 0.2, -0.95, -0.2, 0.02, 0.5],
    [X - 1.4, X + 1.4, -1.4, -0.3, -1.6, -0.97],
  ];
  Dk.free = [];
  const loose = (o, r, m = 1, thr = 0) => {
    const L = {
      o,
      r,
      m,
      thr,
      p0: o.position.clone(),
      q0: o.quaternion.clone(),
      v: V3(),
      w: V3(),
      on: 0,
      z: 0,
    };
    Dk.free.push(L);
    return L;
  };
  Dk.loose = loose;
  Dk.things = (R) => {
    const M = Dk.M,
      Gb = Dk.Gb,
      at = Dk.at,
      rb = Dk.rb,
      put = (b, mt, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const o = b.mesh(mt, R);
        o.position.set(x, y, z);
        o.rotation.set(rx, ry, rz);
        return o;
      };
    const cup = (x, z, col) => {
      const b = new Gb();
      b.add(new THREE.CylinderGeometry(0.036, 0.028, 0.1, 26, 1), col, at(0, 0.05, 0));
      b.add(new THREE.CylinderGeometry(0.0375, 0.0385, 0.012, 26), '#1a1a1a', at(0, 0.104, 0));
      b.add(new THREE.CylinderGeometry(0.0365, 0.0325, 0.05, 26, 1, !0), '#6e4a2b', at(0, 0.052, 0, 0, 0, 0, 1.03));
      return put(b, M.sk, x, -0.545, z);
    };
    loose(cup(X - 1.12, -0.28, '#f0ede6'), 0.045, 0.2);
    loose(cup(X + 1.12, -0.28, '#f0ede6'), 0.045, 0.2);
    /* a clipboard with the flight plan */
    {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 360;
      const g = c.getContext('2d');
      g.fillStyle = '#f4f2ea';
      g.fillRect(0, 0, 256, 360);
      g.fillStyle = '#23272b';
      g.font = '700 15px Arial';
      g.fillText('SAKURA 747   JA747S', 18, 30);
      g.font = '10px monospace';
      for (let i = 0; i < 24; i++) g.fillText(['RJTT 34R', 'WPT ' + (100 + i * 7), 'FL ' + (30 + (i % 9)), 'FUEL ' + (61.4 - i * 1.3).toFixed(1), '-'.repeat(8 + (i % 7))][i % 5] + '   ' + (1000 + i * 37), 18, 54 + i * 12.4);
      g.strokeStyle = '#2a5fc4';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(150, 96);
      g.bezierCurveTo(190, 86, 200, 120, 236, 104);
      g.stroke();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const pm = Dk.dress(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })),
        G1 = new THREE.PlaneGeometry(0.205, 0.288, 6, 8),
        b = new Gb();
      b.add(rb(0.23, 0.005, 0.32, 0.002, 3), '#7a5a38');
      b.add(rb(0.1, 0.014, 0.03, 0.005, 3), '#b9bdc0', at(0, 0.008, -0.145));
      const o = put(b, M.pl, X - 1.22, -0.563, 0.77, 0, 0.2);
      const p = new THREE.Mesh(G1, pm);
      p.rotation.x = -Math.PI / 2;
      p.position.set(0, 0.0045, 0.004);
      o.add(p);
      loose(o, 0.05, 0.6);
      /* single sheets that come out of it */
      for (let i = 0; i < 16; i++) {
        const g2 = G1.clone(),
          P = g2.attributes.position;
        for (let k = 0; k < P.count; k++)
          P.setZ(k, Math.sin(P.getX(k) * (12 + i) + i) * 0.012 + Math.cos(P.getY(k) * (9 + (i % 5)) + i * 2) * 0.014);
        g2.computeVertexNormals();
        const s = new THREE.Mesh(g2, pm);
        s.position.set(i < 9 ? X - 1.22 + rn() * 0.06 : X + 1.2 + rn() * 0.1, -0.555 + i * 0.0015, 0.68 + rn() * 0.08);
        s.rotation.x = -Math.PI / 2;
        s.visible = !1;
        R.add(s);
        const l = loose(s, 0.012, 0.01);
        l.pap = 1;
      }
    }
    /* pen, phone, glasses, torch, bottle, book */
    for (const [x, z, c] of [[-1.1, 0.5, '#1c3f8c'], [-1.08, 0.53, '#b3201c'], [1.12, 0.45, '#1b1c1e']]) {
      const b = new Gb();
      b.add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 10), c, at(0, 0, 0, Math.PI / 2));
      b.add(new THREE.ConeGeometry(0.0045, 0.014, 10), '#c9ccce', at(0, 0, -0.072, -Math.PI / 2));
      loose(put(b, M.sk, X + x, -0.5615, z, 0, rn() * 2), 0.007, 0.05);
    }
    {
      const b = new Gb();
      b.add(rb(0.074, 0.008, 0.152, 0.0035, 5), '#101215');
      b.add(new THREE.PlaneGeometry(0.068, 0.142), '#05070a', at(0, 0.0043, 0, -Math.PI / 2));
      loose(put(b, M.sk, X + 1.28, -0.562, -0.32, 0, -0.4), 0.012, 0.2);
    }
    {
      const b = new Gb();
      for (const s of [-1, 1]) {
        b.add(new THREE.SphereGeometry(0.027, 18, 10, 0, TAU, 0, 0.9), '#0a0d10', at(s * 0.034, 0, 0, Math.PI / 2, 0, 0, 1, 0.45, 0.86));
        b.add(rb(0.004, 0.006, 0.13, 0.0018, 1), '#a88a45', at(s * 0.066, 0, 0.07, 0, s * 0.06));
      }
      b.add(rb(0.02, 0.004, 0.004, 0.0015, 1), '#a88a45', at(0, 0.006, -0.008));
      loose(put(b, M.sk, X - 0.42, -0.236, -0.93, 0, 0.3), 0.012, 0.03);
    }
    {
      const b = new Gb();
      b.add(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 18), '#1d1f22', at(0, 0, 0, Math.PI / 2));
      b.add(new THREE.CylinderGeometry(0.026, 0.019, 0.045, 18), '#1d1f22', at(0, 0, -0.095, -Math.PI / 2));
      b.add(new THREE.CircleGeometry(0.023, 18), '#e8e6d2', at(0, 0, -0.118, 0, Math.PI));
      loose(put(b, M.sk, X + 1.3, -0.547, 0.6, 0, 1.2), 0.022, 0.4);
    }
    {
      const b = new Gb();
      b.add(Dk.loft([[0, 0.028, 0.028], [0.004, 0.033, 0.033], [0.13, 0.033, 0.033], [0.16, 0.026, 0.026], [0.178, 0.013, 0.013], [0.2, 0.013, 0.013]], 20), '#7fa9b5');
      b.add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.016, 16), '#2763b8', at(0, 0.2, 0));
      b.add(new THREE.CylinderGeometry(0.0335, 0.0335, 0.05, 20, 1, !0), '#d6e3ea', at(0, 0.085, 0));
      loose(put(b, M.sk, X + 1.26, -0.566, -0.46), 0.034, 0.5);
    }
    for (const [x, z, c, a] of [[1.24, 0.78, '#23406e', 0.2], [-1.37, 0.485, '#7b2420', -0.06]]) {
      const b = new Gb();
      b.add(rb(0.2, 0.034, 0.27, 0.004, 1), '#e8e4d8', at(0.004, 0, 0));
      b.add(rb(0.208, 0.004, 0.28, 0.001, 1), c, at(0, 0.018, 0));
      b.add(rb(0.208, 0.004, 0.28, 0.001, 1), c, at(0, -0.018, 0));
      b.add(rb(0.004, 0.04, 0.28, 0.001, 1), c, at(-0.103, 0, 0));
      loose(put(b, M.pl, X + x, -0.545, z, 0, a), 0.05, 1.2);
    }
    /* the captain's cap */
    {
      const b = new Gb(),
        NV = '#141b2b';
      b.add(Dk.loft([[0, 0.093, 0.108], [0.034, 0.094, 0.11], [0.036, 0.1, 0.116], [0.06, 0.135, 0.15, 0, -0.012], [0.072, 0.137, 0.152, 0, -0.012], [0.078, 0.12, 0.134, 0, -0.012], [0.08, 0.001, 0.001, 0, -0.01]], 34), NV);
      b.add(Dk.loft([[0.004, 0.0945, 0.1095], [0.03, 0.0955, 0.1115]], 34), '#0c0e12');
      b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.004, 32, 1, !1, Math.PI / 2, Math.PI), '#08090a', at(0, 0.032, -0.062, -0.28, 0, 0, 0.94, 1, 1.04));
      b.add(new THREE.TorusGeometry(0.1, 0.0035, 6, 30, 2.2), '#d2a53c', at(0, 0.012, -0.006, Math.PI / 2, 0, -2.67, 1, 1.14, 1));
      b.add(new THREE.SphereGeometry(0.016, 12, 8), '#d2a53c', at(0, 0.047, -0.138, 0, 0, 0, 1.5, 0.9, 0.4));
      loose(put(b, M.cl, X + 1.28, -0.565, -0.13, 0, 1.35), 0.07, 0.3);
    }
    /* parts that are screwed down until something pulls harder than the screws */
    for (const g of Pit.scrG || []) {
      const l = loose(g, 0.12, 4, 30 + Math.random() * 26);
      l.part = 1;
      l.sc = 1;
    }
    for (const g of Pit.off || []) {
      const l = loose(g, 0.12, 6, 22 + Math.random() * 30);
      l.part = 1;
    }
  };
  /* f: what an accelerometer in the flight deck reads (m/s2, its own frame); big: things may leave their place for good */
  Dk.move = (dt, f) => {
    if (!(dt > 0)) return;
    const fm = f.length();
    Dk.fp = Math.max(fm, (Dk.fp || 0) * Math.exp(-dt * 14));
    for (const L of Dk.free) {
      if (!L.on) {
        if (L.part) {
          if (Dk.fp < L.thr * 9.81) continue;
        } else {
          const t = Math.hypot(f.x, f.z);
          if (L.pap ? !(Dk.on && fm > 40) && !(f.y < -3) : !(f.y < 0.6 || t > 0.62 * Math.max(0, f.y) + 1.2)) continue;
        }
        L.on = 1;
        L.o.visible = !0;
        L.v.set(rn() * 0.3, Math.random() * 0.4, rn() * 0.3);
        if (L.part) L.v.set(rn() * 3, rn() * 2, 1 + Math.random() * 4);
        L.w.set(rn() * 5, rn() * 5, rn() * 5);
        L.z = 0;
        if (L.part) Dk.spray('spark', L.o.position, t0.set(0, 1, 2), 26, 0.08, 5);
        Dk.moved = 1;
      }
      if (L.z > 1.2 && Math.abs(fm - 9.81) < 3) continue;
      const n = Math.min(8, Math.max(1, Math.ceil(dt / 0.006))),
        h = dt / n,
        p = L.o.position,
        lim = 34;
      for (let k = 0; k < n; k++) {
        L.v.addScaledVector(f, -h * (L.part ? 0.8 : 1));
        const s = L.v.length();
        if (s > lim) L.v.multiplyScalar(lim / s);
        if (L.pap) L.v.multiplyScalar(1 - Math.min(0.5, h * 3.4));
        p.addScaledVector(L.v, h);
        let hit = 0;
        const bn = (a, d, x) => {
          /* push out along one axis, bounce, rub */
          p.setComponent(a, x);
          const v = L.v.getComponent(a);
          if (v * d < 0) {
            L.v.setComponent(a, -v * (L.pap ? 0.05 : 0.28));
            for (let q = 0; q < 3; q++) if (q !== a) L.v.setComponent(q, L.v.getComponent(q) * 0.72);
            if (Math.abs(v) > 1.4) L.w.set(rn() * v * 5, rn() * v * 5, rn() * v * 5);
            else L.w.multiplyScalar(0.5);
          }
          hit = 1;
        };
        const r = L.r;
        if (p.y < -1.335 + r) bn(1, 1, -1.335 + r);
        if (p.y > 0.66 - r) bn(1, -1, 0.66 - r);
        const w = p.y > -0.2 ? 1.36 : 1.47;
        if (p.x < X - w + r) bn(0, 1, X - w + r);
        if (p.x > X + w - r) bn(0, -1, X + w - r);
        if (p.z > 1.27 - r) bn(2, -1, 1.27 - r);
        const zf = -1.4 + Math.abs(p.x - X) * 0.3 + Math.max(0, p.y + 0.2) * 0.62;
        if (p.z < zf + r) {
          const P = Dk.panes[p.x < X ? 3 : 0];
          if (P && P.gone && p.y > -0.2) {
            if (p.z < zf - 1.5) {
              L.o.visible = !1;
              L.z = 9;
            }
          } else {
            const v = -L.v.z;
            bn(2, 1, zf + r);
            if (v > 7 && L.m > 0.3 && Math.random() < 0.4) Dk.crack(p.x < X ? 3 : 0, Math.random(), Math.random(), 0.2 + v * 0.02);
          }
        }
        for (const b of B) {
          if (p.x < b[0] - r || p.x > b[1] + r || p.y < b[2] - r || p.y > b[3] + r || p.z < b[4] - r || p.z > b[5] + r) continue;
          const D = [p.x - b[0] + r, b[1] + r - p.x, p.y - b[2] + r, b[3] + r - p.y, p.z - b[4] + r, b[5] + r - p.z];
          let m = 0;
          for (let q = 1; q < 6; q++) if (D[q] < D[m]) m = q;
          const a = m >> 1,
            s1 = m & 1 ? 1 : -1;
          bn(a, s1, m & 1 ? b[a * 2 + 1] + r : b[a * 2] - r);
        }
        const wl = L.w.length();
        if (wl > 0.02) L.o.quaternion.premultiply(q0.setFromAxisAngle(ax.copy(L.w).divideScalar(wl), Math.min(wl, 40) * h)).normalize();
        if (hit) L.w.multiplyScalar(1 - Math.min(0.9, h * 6));
        if (hit && L.v.lengthSq() < 0.02) L.z += h;
        else L.z = 0;
      }
    }
  };
  /* ---------- the head: held by straps, thrown about by the blows ---------- */
  Dk.hd = { p: V3(), v: V3(), r: V3(), w: V3() };
  const head = (dt, f) => {
    const h = Dk.hd,
      n = Math.min(8, Math.max(1, Math.ceil(dt / 0.005))),
      d = dt / n,
      gx = clamp(f.x, -700, 700),
      gy = clamp(f.y - 9.81, -500, 500),
      gz = clamp(f.z, -900, 900);
    for (let i = 0; i < n; i++) {
      h.v.x += (-gx * 0.5 - h.p.x * 190 - h.v.x * 13) * d;
      h.v.y += (-gy * 0.35 - h.p.y * 260 - h.v.y * 15) * d;
      h.v.z += (-gz * 0.5 - h.p.z * 170 - h.v.z * 12) * d;
      h.p.addScaledVector(h.v, d);
      for (const [k, a, b] of [
        ['x', -0.17, 0.17],
        ['y', -0.2, 0.13],
        ['z', -0.34, 0.1],
      ])
        if (h.p[k] < a || h.p[k] > b) {
          h.p[k] = clamp(h.p[k], a, b);
          h.v[k] *= -0.25;
        }
      /* nod, turn, tilt */
      h.w.x += (clamp(gz * 0.42 - gy * 0.2, -260, 260) * -1 - h.r.x * 230 - h.w.x * 14) * d;
      h.w.z += (clamp(gx * 0.4, -200, 200) - h.r.z * 230 - h.w.z * 14) * d;
      h.w.y += (clamp(gx * 0.22, -90, 90) - h.r.y * 210 - h.w.y * 13) * d;
      h.r.addScaledVector(h.w, d);
      h.r.x = clamp(h.r.x, -0.75, 0.5);
      h.r.y = clamp(h.r.y, -0.5, 0.5);
      h.r.z = clamp(h.r.z, -0.5, 0.5);
    }
  };
  /* ---------- the crash itself ---------- */
  Dk.pw = 1;
  Dk.reset = () => {
    Dk.on = 0;
    Dk.t = 0;
    Dk.hurt = 0;
    Dk.pw = 1;
    Dk.gf = 0;
    Dk.fp = 0;
    Dk.dead = 0;
    Dk.zf = -9;
    Dk.sp = 0;
    Dk.du = 0;
    Dk.tti = 99;
    Dk.alarm = 0;
    Dk.dark = 0;
    Dk.U.uCr.value.set(-9, 0, 3 + Math.random() * 20, 0);
    Dk.U.uDu.value.w = 0;
    for (const P of Dk.panes) {
      P.gone = 0;
      P.K = 0;
      P.cz = 0;
      P.so.visible = !1;
      P.T.fill(0);
      for (const c of P.u.uCk.value) c.z = 0;
      P.u.uSt.value.set(0, 0, P.i * 3.1, 0);
    }
    for (const L of Dk.free) {
      L.on = 0;
      L.z = 0;
      L.o.position.copy(L.p0);
      L.o.quaternion.copy(L.q0);
      L.o.visible = !L.pap;
    }
    const h = Dk.hd;
    h.p.set(0, 0, 0);
    h.v.set(0, 0, 0);
    h.r.set(0, 0, 0);
    h.w.set(0, 0, 0);
    if (Dk.C)
      for (const C of Dk.C) {
        C.br = C.b = 0;
        C.sw.set(0, 0, 0);
        C.sv.set(0, 0, 0);
        for (const A of C.a) A.off = 0;
      }
    if (bA) {
      for (let i = 0; i < NB; i++) bA.iP.array[i * 4 + 3] = -1e6;
      bLo = 0;
      bHi = NB - 1;
    }
  };
  /* contact: the wreck has just begun. why: bld, gnd, sea, air */
  Dk.begin = (why, v) => {
    Dk.on = 1;
    Dk.t = 0;
    Dk.why = why;
    Dk.v0 = v;
    Dk.hurt = 1;
    if (why !== 'air') {
      Dk.crack(0, 0.35 + rn() * 0.3, 0.3, 0.55);
      Dk.crack(3, 0.65 + rn() * 0.3, 0.35, 0.6);
    }
  };
  const pf = V3();
  /* b: the barrel he sits in. Returns 1 when there is nobody left to see anything */
  Dk.step = (dt) => {
    E.uTb.value += dt;
    /* what the floor under him does */
    const f = (Dk.f ||= V3(0, 9.81, 0));
    if (Dk.on) {
      const F = Wr.fus,
        b = F[2];
      Dk.t += dt;
      q0.copy(b.q).invert();
      t0.copy(b.a).multiplyScalar(9.81);
      t0.y += 9.81;
      f.copy(t0.applyQuaternion(q0));
      const g = b.a.length();
      Dk.gf += (g - Dk.gf) * (1 - Math.exp(-dt * 18));
      t1.copy(b.v).applyQuaternion(q0);
      const sp = b.v.length(),
        fw = Math.max(0, -t1.z);
      /* how far the wall has come in */
      let zf = -9;
      if (F[1].on && !F[1].shat) {
        if (F[1].cr > 0) zf = F[1].z0 + F[1].L * F[1].cr + 26.9;
      } else if (!Wr.air) zf = Math.max(zf, -1.05);
      if (F[2].cr > 0) zf = Math.max(zf, F[2].z0 + F[2].L * F[2].cr + 26.9);
      Dk.zf = Math.max(Dk.zf, zf);
      const near = clamp((Dk.zf + 2.6) / 1.6, 0, 1),
        rough = clamp(g / 26, 0, 1);
      const C = Dk.U.uCr.value;
      C.w = Dk.zf > -1.75 || rough > 0.5 || C.w ? 1 : 0;
      C.x = Dk.zf;
      C.y = Math.max(C.y, near * 0.7, Math.min(1, Dk.gf / 45));
      /* panes: cracks run at the speed the blow goes through the frame, then they burst */
      const wet = b.wet || Dk.why === 'sea';
      Dk.panes.forEach((P) => {
        const u = P.u.uSt.value,
          fr = P.i === 0 || P.i === 3;
        for (let k = 0; k < 3; k++) {
          const c = P.u.uCk.value[k];
          if (c.z > 0 && c.z < P.T[k]) c.z = Math.min(P.T[k], c.z + dt * 26);
        }
        if (P.gone) {
          P.t += dt;
          P.su.uSh.value.x = P.t;
          return;
        }
        P.cz = Math.max(P.cz, clamp((Dk.gf - (fr ? 9 : 16)) / 26, 0, 1) * 0.9, fr ? near * 0.9 : near * 0.5);
        u.y += (P.cz - u.y) * Math.min(1, dt * 40);
        if (g > 8 && Math.random() < dt * (fr ? 22 : 9) && P.K < 7) Dk.crack(P.i, 0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8, 0.25 + Math.random() * 0.9);
        const go = fr ? Dk.zf > -1.62 || Dk.gf > 26 || (Dk.why === 'bld' && Dk.t > 0.036 + P.i * 0.0016) || (wet && Dk.t > 0.03) : Dk.gf > 33 || Dk.zf > -0.95 || (Dk.why === 'bld' && Dk.t > 0.075 + P.i * 0.009);
        if (go && !Wr.air) {
          Dk.burst(P.i, fr ? fw * 0.55 + 4 : 3 + sp * 0.06, fr ? 5 + fw * 0.05 : 4);
          const k = wet ? 'wat' : Dk.why === 'bld' ? 'con' : 'dirt';
          pf.copy(P.C);
          t2.set(0, 0, fr ? fw * 0.75 : 2).addScaledVector(P.n, 4);
          Dk.spray(k, pf, t2, fr ? 330 : 60, 0.42, 9, wet ? 0.05 : 0.045);
          if (Dk.why === 'bld') {
            Dk.spray('pap', pf, t2, fr ? 46 : 10, 0.4, 7, 0.034);
            Dk.spray('dark', pf, t2, fr ? 60 : 10, 0.4, 8, 0.05);
          }
          Snd.play('glass', fr ? 0.8 : 0.4, 0.9 + Math.random() * 0.3);
        }
      });
      /* while it goes on hitting things, more comes in */
      if (rough > 0.12 && fw > 6 && !Wr.air) {
        Dk.sp += dt * rough * (260 + fw * 9);
        const n = Math.min(60, Dk.sp | 0);
        Dk.sp -= n;
        for (const i of [0, 3])
          if (n && Dk.panes[i].gone) {
            t2.set(rn() * 3, 1, fw * 0.6);
            Dk.spray(wet ? 'wat' : Dk.why === 'bld' ? (Math.random() < 0.6 ? 'con' : 'pap') : 'dirt', Dk.panes[i].C, t2, n >> 1, 0.42, 9, 0.04);
          }
      }
      /* sparks from torn wiring; screens and lamps die one after another */
      if (Dk.pw > 0.02 && Math.random() < dt * (3 + rough * 60)) {
        pf.set(X + rn() * 2.1, -0.3 - Math.random() * 0.5, -0.92);
        if (Math.random() < 0.35) pf.set(X + rn() * 0.8, 0.52, -0.5 + Math.random() * 0.6);
        Dk.spray('spark', pf, t2.set(0, 0.6, 2.4), 14 + ((Math.random() * 26) | 0), 0.04, 6);
        Dk.fls = 1;
      }
      if (rough > 0.3) Dk.pd = Math.max(Dk.pd || 0, rough);
      Dk.pw = Math.max(0, Dk.pw - dt * (rough * 2.2 + (Dk.pd || 0) * 0.35 + (near > 0.6 ? 6 : 0)));
      const du = Wr.air ? 0 : clamp(rough * 1.2 + near * 0.6, 0, 1.1);
      Dk.du = Math.max(Dk.du * Math.exp(-dt * 0.12), Math.min(du, Dk.du + dt * 7));
      if (wet) Dk.du *= 1 - Math.min(1, dt * 3);
      /* gone: crushed, torn to pieces, or more than a body can take */
      const kill = b.shat || !b.on || b.pul || Dk.zf > -0.42 || (F[2].cr > 0.2 && F[2].cr > 0);
      if (kill) Dk.dead = Math.max(Dk.dead, 1);
      else if (Dk.gf > 44) {
        Dk.lg = (Dk.lg || 0) + dt;
        if (Dk.lg > 0.03) Dk.dead = 1;
      } else if (b.wet && sp < 25 && Dk.t > 5) Dk.dead = 1;
    } else {
      /* in flight: from the change of speed */
      if (dt > 0) {
        t0.copy(S.vel).sub(Dk.lv || S.vel).divideScalar(dt);
        if (t0.lengthSq() > 9e4) t0.set(0, 0, 0);
        t0.y += 9.81;
        t0.applyQuaternion(q0.copy(S.q).invert());
        f.lerp(t0, 1 - Math.exp(-dt * 14));
        (Dk.lv ||= V3()).copy(S.vel);
      }
      for (const P of Dk.panes)
        for (let k = 0; k < 3; k++) {
          const c = P.u.uCk.value[k];
          if (c.z > 0 && c.z < P.T[k]) c.z = Math.min(P.T[k], c.z + dt * 3);
        }
    }
    head(dt, f);
    Dk.move(dt, f);
    /* bits fall the way loose things do, on average */
    E.uGl.value.lerp(t0.copy(f).multiplyScalar(-1).clampLength(0, 30), Math.min(1, dt * 3));
    if (bHi >= bLo) {
      for (const k in bA) {
        const a = bA[k];
        a.clearUpdateRanges();
        a.addUpdateRange(bLo * 4, (bHi - bLo + 1) * 4);
        a.needsUpdate = !0;
      }
      bLo = 1e9;
      bHi = -1;
    }
    return Dk.dead;
  };
  /* before drawing: where the sun is seen from inside, how dark it has become */
  Dk.look = (dt) => {
    const u = G.u;
    q0.copy(Pit.root.quaternion).invert();
    E.uSd.value.copy(u.uSun.value).applyQuaternion(q0);
    E.uEy.value.copy(Pit.cam.position).applyQuaternion(q0);
    const c = G.cam.position,
      in_ = Dk.on && (City.hit(c.x, c.y, c.z) || (Bd.L.length && Bd.where(c.x, c.y, c.z)) || c.y < 0);
    Dk.dark += ((in_ ? 1 : 0) - Dk.dark) * Math.min(1, dt * 26);
    const k = 1 - 0.8 * Dk.dark;
    E.uSc.value.copy(u.uSunC.value).multiplyScalar(k * (1 - Math.min(0.7, Dk.du * 0.5)));
    E.uAc.value.copy(u.uAmb.value).multiplyScalar(k);
    Dk.k = k;
    const D = Dk.U.uDu.value;
    D.w = Dk.du * 0.5;
    D.x = E.uAc.value.x * 0.2 + E.uSc.value.x * 0.03;
    D.y = E.uAc.value.y * 0.185 + E.uSc.value.y * 0.028;
    D.z = E.uAc.value.z * 0.165 + E.uSc.value.z * 0.025;
    for (const P of Dk.panes) P.u.uSt.value.w = Dk.du * 0.62;
    /* power: flickers before it dies */
    const fl = Dk.on ? (Dk.pw > 0.97 ? 1 : Dk.pw <= 0 ? 0 : Math.random() < 0.25 + Dk.pw * 0.75 ? 0.3 + 0.7 * Dk.pw : 0.05) : 1;
    Dk.lum = fl;
    if (Dk.fls > 0) Dk.fls = Math.max(0, Dk.fls - dt * 16);
  };
}
