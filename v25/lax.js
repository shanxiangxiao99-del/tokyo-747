/* Los Angeles, laid out like the real one but in the south-west of this map: two pairs of parallel runways, between them the horseshoe
   with nine terminals, a midfield concourse in the west, the city at its east end, and an ocean beach where the aircraft climb out.
   a runs east, b south: the plan reads like a map turned by seven degrees. */
{
  const PI2 = Math.PI,
    P2 = PI2 / 2;
  /* bays of the terminals: no two halls side by side look alike */
  const glassy = {
      d: 54,
      H: 18.5,
      roof: 'wing',
      wall: '#d8d6cf',
      frame: '#f2f3f1',
      skin: '#eceeec',
      tint: '#6f96a4',
      seat: '#2f3f52',
      seed: 21,
    },
    concrete = {
      d: 54,
      H: 15.5,
      roof: 'flat',
      wall: '#cbc3b2',
      frame: '#dedbd2',
      skin: '#d6d0c2',
      tint: '#8a8f84',
      seat: '#6d3a24',
      soffit: '#efe9da',
      seed: 22,
    },
    folded = {
      d: 54,
      H: 16.5,
      roof: 'saw',
      wall: '#c9ccca',
      frame: '#e6e8e7',
      skin: '#c7d2d5',
      tint: '#5f8f92',
      seat: '#26525a',
      seed: 23,
    };
  Ax.bay('laxA', glassy);
  Ax.bay('laxB', concrete);
  Ax.bay('laxC', folded);
  Ax.bay('laxPa', { ...glassy, d: 34, H: 13.4, kind: 'pier', roof: 'fan', seed: 24 });
  Ax.bay('laxPb', { ...concrete, d: 34, H: 12.6, kind: 'pier', seed: 25 });
  Ax.bay('laxPc', { ...folded, d: 34, H: 13, kind: 'pier', roof: 'vault', seed: 26 });
  /* the international terminal: a deep hall under waves of white sheet (K.waves), a rounded concourse behind it */
  Ax.bay('laxI', {
    d: 60,
    H: 20,
    roof: 'flat',
    wall: '#dcdad3',
    frame: '#f4f5f3',
    skin: '#eff0ee',
    tint: '#7ba0ac',
    seat: '#38465a',
    soffit: '#e8d8b8',
    seed: 27,
    plant: 0,
    over: 0,
  });
  Ax.bay('laxIp', {
    d: 44,
    H: 15.5,
    kind: 'pier',
    roof: 'vault',
    wall: '#d6d5cf',
    frame: '#f4f5f3',
    skin: '#eff0ee',
    tint: '#7ba0ac',
    seat: '#38465a',
    soffit: '#e8d8b8',
    seed: 28,
    plant: 0,
  });
  Ax.bay('laxM', {
    d: 40,
    H: 15,
    kind: 'pier',
    roof: 'wave',
    wall: '#c4ccd0',
    frame: '#e3e8ea',
    skin: '#dfe6e8',
    tint: '#5d8494',
    seat: '#1f4a63',
    seed: 29,
  });
  /* ---------- the shore: where the land ends and the sand begins, for x as a function of z. The same line is in fx.js (sea) and tokyo.json ---------- */
  const xc = (z) => {
      const u = (z - 17000) / 1000;
      return -21900 - 9 * u * u + 40 * Math.sin(u * 0.9);
    },
    Z0 = 12500,
    Z1 = 22900,
    WB = 104; /* so far from there to the water */
  /* ---------- the ocean beach: a strip of its own, from the walk behind it down into the water ---------- */
  const wide = (z) => WB + 5 * Math.sin(z / 46) + 9 * Math.sin(z / 310),
    /* metres above the sea, d metres out from the edge of the land */
    sandH = (z, d) => {
      const w = wide(z),
        t = d / w;
      if (d < 0) return GY + 0.1;
      if (t > 1) return Math.max(-(d - w) * 0.055, -9);
      const n = Math.sin(z * 0.11 + d * 0.2) * 0.5 + Math.sin(z * 0.047 - d * 0.13) + Math.sin(d * 0.31 + z * 0.021);
      return (GY + 0.1) * (1 - 0.3 * t - 0.7 * Math.pow(t, 2.1)) + n * 0.09 * ss(0, 0.12, t) * ss(1, 0.6, t);
    },
    /* a point of the beach: z along it, d out from the edge of the land */
    shoreAt = (z, d) => {
      const u = (z - 17000) / 1000,
        m = 0.001 * (-18 * u + 36 * Math.cos(u * 0.9)),
        l = Math.hypot(1, m);
      return [xc(z) - d / l, z + (m * d) / l];
    };
  /* somebody at the beach: round limbs, smooth light. st 0 on his feet, 1 sitting, 2 lying on his back; what is white takes the colour of his things */
  const body = (st, skin, hair, v) => {
    const P = [],
      N = [],
      C = [],
      M = [],
      U = [],
      I = [],
      q = V3(),
      e1 = V3(),
      e2 = V3();
    /* a chain of rings: [x, y, z, radius, flattened across x] */
    const tube = (L, c, m = 0, n = 7) => {
      const k = COL(c),
        b = P.length / 3;
      L.forEach((p, i) => {
        const a = L[Math.max(0, i - 1)],
          d = L[Math.min(L.length - 1, i + 1)];
        q.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]).normalize();
        e1.set(0, 0, 1);
        e2.crossVectors(q, e1).normalize();
        e1.crossVectors(e2, q);
        for (let j = 0; j < n; j++) {
          const t = (j * TAU) / n,
            u = Math.cos(t),
            w = Math.sin(t),
            f = p[4] ?? 1;
          P.push(
            p[0] + (e1.x * u + e2.x * w * f) * p[3],
            p[1] + (e1.y * u + e2.y * w * f) * p[3],
            p[2] + (e1.z * u + e2.z * w * f) * p[3],
          );
          N.push(e1.x * u + e2.x * w, e1.y * u + e2.y * w, e1.z * u + e2.z * w);
          C.push(k.r, k.g, k.b);
          M.push(m);
          U.push(0, 0, 0.2, 0.2);
          if (i && j < n) {
            const o = b + (i - 1) * n,
              g = (j + 1) % n;
            I.push(o + j, o + j + n, o + g, o + g, o + j + n, o + g + n);
          }
        }
      });
    };
    const at =
        st === 0
          ? (x, y, z) => [x, y, z]
          : st === 1
            ? (x, y, z) => [x - (y - 0.9) * 0.22, y - 0.78, z]
            : (x, y, z) => [0.9 - y, 0.14 + x, z],
      T = (l, ...r) =>
        tube(
          l.map((p) => [...at(p[0], p[1], p[2]), p[3], p[4]]),
          ...r,
        );
    /* trunk, shorts, shirt or none, neck, head, hair */
    T(
      [
        [0, 0.8, 0, 0.13, 0.8],
        [0, 0.9, 0, 0.172, 0.68],
        [0, 1.0, 0, 0.158, 0.66],
      ],
      '#ffffff',
      50,
      9,
    );
    T(
      [
        [0, 0.98, 0, 0.15, 0.66],
        [0, 1.1, 0, 0.142, 0.66],
        [0, 1.28, 0, 0.178, 0.62],
        [0, 1.4, 0, 0.168, 0.6],
        [0, 1.47, 0, 0.07, 0.9],
      ],
      v === 1 ? '#ffffff' : skin,
      v === 1 ? 50 : 0,
      9,
    );
    T(
      [
        [0, 1.44, 0, 0.052],
        [0.01, 1.54, 0, 0.05],
        [0.015, 1.57, 0, 0.078],
        [0.018, 1.65, 0, 0.092, 1.12],
        [0.015, 1.72, 0, 0.08, 1.12],
        [0.01, 1.765, 0, 0.03],
      ],
      skin,
      0,
      8,
    );
    T(
      [
        [-0.022, 1.6, 0, 0.084],
        [-0.02, 1.69, 0, 0.099, 1.06],
        [-0.005, 1.76, 0, 0.074, 1.1],
        [0, 1.795, 0, 0.012],
      ],
      hair,
      0,
      8,
    );
    for (const z of [-1, 1]) {
      if (st === 1) {
        tube(
          [
            [0.02, 0.12, z * 0.09, 0.088],
            [0.26, 0.42, z * 0.11, 0.066],
          ],
          skin,
        );
        tube(
          [
            [0.25, 0.44, z * 0.11, 0.062],
            [0.4, 0.22, z * 0.11, 0.055],
            [0.47, 0.06, z * 0.11, 0.036],
            [0.6, 0.03, z * 0.12, 0.03],
          ],
          skin,
        );
        tube(
          [
            [-0.12, 0.6, z * 0.2, 0.052],
            [-0.2, 0.32, z * 0.25, 0.04],
            [-0.3, 0.04, z * 0.26, 0.032],
          ],
          skin,
          0,
          6,
        );
      } else {
        T(
          [
            [0, 0.84, z * 0.085, 0.092],
            [0.01, 0.66, z * 0.09, 0.076],
            [0.01, 0.48, z * 0.092, 0.054],
            [-0.012, 0.34, z * 0.095, 0.055],
            [0, 0.09, z * 0.095, 0.034],
            [0.02, 0.03, z * 0.1, 0.034],
          ],
          skin,
        );
        T(
          [
            [-0.03, 0.03, z * 0.1, 0.034],
            [0.15, 0.025, z * 0.11, 0.028],
          ],
          skin,
          0,
          5,
        );
        const w = st ? 0.3 : 0.24;
        T(
          [
            [0, 1.4, z * 0.175, 0.055],
            [0, 1.2, z * (w - 0.02), 0.043],
            [0.02, 1.02, z * w, 0.036],
            [0.07, 0.84, z * w, 0.028],
            [0.09, 0.76, z * w, 0.034],
          ],
          skin,
          0,
          6,
        );
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [
      ['position', P, 3],
      ['normal', N, 3],
      ['color', C, 3],
      ['aM', M, 1],
      ['aU', U, 4],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(I);
    return g;
  };
  const strand = {
    base(K) {
      const D = [
          -27, -20, -14, -8, -4, -1, 1, 4, 10, 18, 28, 40, 52, 64, 76, 86, 94, 101, 108, 116, 126, 140, 160, 190, 230,
          275,
        ],
        zs = [];
      for (let z = Z0; z < Z1; z += Math.abs(z - 17000) < 2600 ? 9 : 26) zs.push(z);
      const n = D.length,
        P = new Float32Array(zs.length * n * 3),
        N = new Float32Array(zs.length * n * 3),
        U = new Float32Array(zs.length * n * 2),
        I = [];
      zs.forEach((z, j) =>
        D.forEach((d, i) => {
          const o = j * n + i,
            p = shoreAt(z, d),
            u = sandH(z, d - 2) - sandH(z, d + 2),
            v = sandH(z - 4, d) - sandH(z + 4, d),
            l = Math.hypot(u / 4, 1, v / 8);
          P.set([p[0], sandH(z, d), p[1]], o * 3);
          N.set([-u / 4 / l, 1 / l, v / 8 / l], o * 3);
          U.set([d, wide(z)], o * 2);
          if (i && j) I.push(o - n - 1, o - n, o - 1, o - n, o, o - 1);
        }),
      );
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeBoundingSphere();
      const V = City.shaders.VCOM,
        m = new THREE.Mesh(
          g,
          G.mat(
            V +
              'varying vec2 vU;void main(){vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
            V +
              `varying vec2 vU;float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
void main(){vec3 n=normalize(vN),V=vP-uCam;float L=length(V);V/=L;float px=max(length(fwidth(vP.xz))*.7,1e-3);gL=log2(px);vec2 p=vP.xz;float d=vU.x,h=vP.y,f1=smoothstep(3.,.5,px),f2=smoothstep(.5,.06,px),f3=smoothstep(.09,.015,px);
 float b=FB(p,.013),m=FB(p,.07),g=VN(p,1.7),k=VN(p,9.),gl=0.,ro=.9;vec3 a;
 if(d<-1.5){/* the walk: grass with palms, the path for bicycles, slabs, a low wall */
  a=mix(vec3(.06,.1,.024),vec3(.13,.17,.05),m)*(.7+.6*g);vec3 pv=vec3(.4,.375,.33)*(.84+.3*m)*(.93+.14*k);pv*=1.-.3*max(bx(fract(p.y/2.)*2.-1.,.02,px),bx(fract(d/2.)*2.-1.,.02,px));
  a=mix(a,pv,smoothstep(-11.3,-11.3+px,d));vec3 as=vec3(.12,.12,.125)*(.85+.3*g);as=mix(as,vec3(.62,.44,.06),bx(d+22.,.07,px)*step(fract(p.y/5.),.5));as=mix(as,vec3(.6),bx(abs(d+22.)-2.1,.06,px));a=mix(a,as,bx(d+22.,2.4,px));a=mix(a,vec3(.5,.48,.44),bx(d+2.,.35,px));
 }else{/* sand: pale and dry above, combed by the tractor, trodden, then darker and darker towards the water */
  a=mix(vec3(.6,.5,.345),vec3(.74,.645,.475),b*.6+m*.4);a*=.93+.14*g*f1;a*=.96+.08*k*f2;
  float tr=smoothstep(.4,.62,FB(p+91.,.021)),hv=h-.15*(m-.5);
  /* rows of the rake, feet, wheels of the lifeguards' truck */
  float rk=sin((d+m*1.6)*5.2)*.5+.5;a*=1.-.07*rk*tr*f2*step(8.,d)*smoothstep(62.,50.,d);
  float fo=smoothstep(.62,.72,VN(p+3.,1.35))*smoothstep(.34,.5,VN(p.yx+17.,.21));a*=1.-.17*fo*f1*smoothstep(1.,4.,d)*smoothstep(1.,1.9,hv);
  float wh=max(bx(d-66.+sin(p.y*.021)*3.,.18,px),bx(d-68.+sin(p.y*.021)*3.,.18,px));a*=1.-.2*wh*f1;
  vec2 e=vec2(.22,0.);float q0=VN(p,1.35)+.35*VN(p,4.1);vec2 q=vec2(VN(p+e.xy,1.35)+.35*VN(p+e.xy,4.1)-q0,VN(p+e.yx,1.35)+.35*VN(p+e.yx,4.1)-q0);n=normalize(n+vec3(-q.x,0.,-q.y)*.85*f2*smoothstep(.7,1.8,hv));n=normalize(n+vec3(0.,0.,.28*cos((d+m*1.6)*5.2))*tr*f2*step(8.,d)*smoothstep(62.,50.,d)*.35);
  /* weed and shells left by the last high water */float wl=exp(-pow((hv-1.5-.35*(FB(vec2(p.y,3.),.03)-.5))*4.5,2.));a=mix(a,vec3(.105,.085,.05),wl*smoothstep(.5,.68,VN(p,.8))*.75);a=mix(a,vec3(.72,.69,.63),wl*step(.93,h1(floor(p*9.)))*f3);
  /* how far this wave runs up, and what it leaves wet */float ph=uT*.46+FB(vec2(p.y,9.),.011)*11.,ru=.3+.3*sin(ph)+.16*(FB(vec2(p.y,uT*.3),.05)-.5)+.05*(g-.5),wet=smoothstep(1.35,.62,hv);
  a=mix(a,a*vec3(.44,.42,.4),wet);float film=smoothstep(ru+.12,ru-.02,h)+.55*smoothstep(.85,.3,h);gl=clamp(max(wet*.45,film),0.,1.);
  float lace=smoothstep(.13,.0,abs(h-ru))*.95+smoothstep(ru,ru-.35,h)*(.2+.5*smoothstep(.42,.62,VN(p*vec2(1.,.55)+vec2(0.,uT*.12),.8)*.7+VN(p,2.9)*.3));lace*=.55+.6*VN(p+vec2(uT*.2,0.),2.3);a=mix(a,vec3(.86,.88,.88),clamp(lace,0.,1.)*step(h,ru+.13)*smoothstep(-.6,.05,h+.25));
  ro=mix(.92,.12,gl);n=normalize(mix(n,vec3(0.,1.,0.),gl*.8));}
 a*=1.-.9*burnt(vP);if(uWet>0.)a*=1.-.35*uWet;float sv=sunVis(vP+vec3(0.,.3,0.),n),ao=skyAO(vP,n);vec3 c=litv(a,vP,n,ao,sv);
 if(gl>0.){vec3 R=reflect(V,n);float F=.03+.97*pow(1.-max(dot(-V,n),0.),5.);c=mix(c,skyL(vec3(R.x,max(R.y,.015),R.z)),F*gl)+uSunC*sv*F*gl*pow(max(dot(R,uSun),0.),220.)*22.;}
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
            { side: THREE.DoubleSide, po: -3 },
          ),
        );
      m.renderOrder = 2;
      K.keep(m);
      m.frustumCulled = !0;
    },
    /* towers of the lifeguards, bins, nets, showers: parts that break */
    *build(K) {
      const { box, bar, spin, grp, part, L } = K;
      let n = 0;
      for (let z = 14300; z < 19900; z += 370) {
        const p = shoreAt(z, 58),
          [a, b] = L(...p),
          y = sandH(z, 58) - GY,
          [c, e] = L(...shoreAt(z, 90)),
          t = Math.atan2(e - b, c - a),
          col = ['#7fb6cf', '#e58f7b', '#e9c46a', '#8fc7a8', '#b49ad0'][n % 5];
        grp('g' + n++);
        /* +a looks out to sea */
        spin(a, b, t, () => {
          for (const u of [-1.5, 1.5])
            for (const v of [-1.5, 1.5]) bar(u * 1.25, v * 1.25, y - 0.8, u, v, y + 2.6, 0.16, '#cbbfa8', 0);
          for (const u of [-1, 1]) bar(u * 1.7, -1.8, y + 0.2, u * 1.7, 1.8, y + 2.3, 0.1, '#cbbfa8');
          box(0.5, 0, 5.4, 4.6, 0.14, '#d9ccb4', y + 2.6);
          box(-0.3, 0, 3, 3.2, 0.95, col, y + 2.74, 1);
          box(-0.3, 0, 2.94, 3.14, 1.05, '#7f98a4', y + 3.69, 3);
          for (const v of [-1.55, 1.55]) for (const u of [-1.75, 1.15]) box(u, v, 0.12, 0.12, 2.1, '#f2f0ea', y + 2.74);
          bar(-2.6, 0, y + 4.72, 2.5, 0, y + 5.15, 4.4, col, 1, 0.12);
          for (const v of [-2.2, 2.2]) bar(-2.1, v, y + 3.7, 3.1, v, y + 3.7, 0.07, '#f2f0ea');
          for (const v of [-2.2, -0.75, 0.75, 2.2]) box(3.1, v, 0.07, 0.07, 1, '#f2f0ea', y + 2.74);
          bar(3.2, 0, y + 2.6, 6.8, 0, y - 0.1, 1.2, '#cbbfa8', 0, 0.12);
          box(-1.4, -1.3, 0.08, 0.08, 4, '#f2f0ea', y + 5);
          box(-0.9, -1.3, 1, 0.03, 0.62, n & 1 ? '#e2b714' : '#c8281e', y + 8.2);
          for (let k = 0; k < 3; k++) box(3.35, 1.4 - k * 0.6, 0.12, 0.42, 2.2, '#e23a26', y + 1.2, 0, 0.1);
        });
      }
      part({ near: 3500 });
      yield;
      /* nets for volleyball, bins, showers beside the walk */
      for (let i = 0; i < 26; i++) {
        const z = 15500 + i * 128 + (i % 3) * 14,
          d = 30 + (i % 2) * 11,
          [a, b] = L(...shoreAt(z, d)),
          [c, e] = L(...shoreAt(z, d + 10)),
          t = Math.atan2(e - b, c - a),
          y = sandH(z, d) - GY;
        grp('v' + i);
        spin(a, b, t, () => {
          for (const u of [-4.6, 4.6]) box(u, 0, 0.12, 0.12, 2.5, '#2f5b87', y - 0.1);
          bar(-4.6, 0, y + 2.4, 4.6, 0, y + 2.4, 0.05, '#f4f4f0', 0, 0.09);
          bar(-4.6, 0, y + 1.5, 4.6, 0, y + 1.5, 0.04, '#f4f4f0', 0, 0.06);
          for (let k = 0; k <= 18; k++) box(-4.5 + k * 0.5, 0, 0.018, 0.018, 0.9, '#e8e8e2', y + 1.5);
          for (let k = 1; k < 4; k++) bar(-4.6, 0, y + 1.5 + k * 0.22, 4.6, 0, y + 1.5 + k * 0.22, 0.018, '#e8e8e2');
        });
        const q = L(...shoreAt(z + 40, 6));
        grp('b0' + i);
        box(q[0], q[1], 0.6, 0.6, 1, '#3c5f7d', 0.1);
        box(q[0], q[1], 0.66, 0.66, 0.1, '#22303a', 1.1);
      }
      part({ near: 1800, fine: 1 });
    },
    /* umbrellas, towels, people, boards */
    fine(K) {
      const R = RNG(1234),
        set = (g, L, near) => {
          const m = new THREE.InstancedMesh(g, K.thingMat(), L.length),
            M = new THREE.Matrix4(),
            E = new THREE.Euler(),
            q = new THREE.Quaternion(),
            v = V3(),
            s = V3();
          L.forEach(([z, d, t, c, k, y, tilt], i) => {
            const p = shoreAt(z, d);
            E.set(tilt || 0, -t, 0);
            m.setMatrixAt(
              i,
              M.compose(v.set(p[0], (y ?? sandH(z, d)) - 0.02, p[1]), q.setFromEuler(E), s.setScalar(k || 1)),
            );
            m.setColorAt(i, COL(c));
          });
          m.frustumCulled = !1;
          K.put(m);
          this.list.push([m, near]);
          return m;
        },
        col = (a) => a[(R() * a.length) | 0],
        CLO = ['#d9402f', '#2f74b5', '#e9b92e', '#f2f2ee', '#1f8f86', '#e8762c', '#c94f8a', '#3a3f8f', '#6fb04a'],
        umb = [],
        tow = [],
        P = [[], [], []],
        box = [];
      this.list = [];
      /* groups: an umbrella, two or three towels, people on and beside them */
      for (let i = 0; i < 460; i++) {
        const z = 17150 + (R() + R() + R() - 1.5) * 2500,
          d = 26 + Math.pow(R(), 0.8) * 58,
          t = R() * TAU,
          c = col(CLO);
        umb.push([z, d, t, c, 0.95 + R() * 0.25, undefined, 0.12 + R() * 0.16]);
        const n = 1 + ((R() * 3) | 0);
        for (let k = 0; k < n; k++) {
          const z1 = z + 1.1 + k * 1.25,
            d1 = d + (R() - 0.5) * 1.2,
            a = P2 + (R() - 0.5) * 0.5;
          tow.push([z1, d1, a - P2, col(CLO), 1]);
          const r = R();
          if (r < 0.45) P[2].push([z1, d1, a - P2, col(CLO), 0.94 + R() * 0.12, sandH(z1, d1) + 0.03]);
          else if (r < 0.8) P[1].push([z1, d1, PI2 + (R() - 0.5), col(CLO), 0.94 + R() * 0.12]);
        }
        if (R() < 0.5) box.push([z - 0.8, d + 0.5, R() * 3, col(['#2f74b5', '#d9402f', '#e8e8e2', '#1f8f86']), 1]);
      }
      /* on their feet: along the water, on the walk, at the nets, up to the knees in it */
      for (let i = 0; i < 420; i++) {
        const z = 17000 + (R() + R() - 1) * 3000,
          r = R(),
          d =
            r < 0.45
              ? wide(z) - 6 + R() * 16
              : r < 0.6
                ? wide(z) + 8 + R() * 14
                : r < 0.8
                  ? -21 + (R() - 0.5) * 12
                  : 12 + R() * 70;
        P[0].push([z, d, r < 0.8 && r > 0.6 ? (R() < 0.5 ? P2 : -P2) : R() * TAU, col(CLO), 0.92 + R() * 0.14]);
      }
      for (let i = 0; i < 26; i++)
        for (let k = 0; k < 4; k++)
          P[0].push([
            15500 + i * 128 + (i % 3) * 14 + (k < 2 ? -1 : 1) * (2 + R() * 4),
            30 + (i % 2) * 11 + (R() - 0.5) * 7,
            k < 2 ? P2 : -P2,
            col(CLO),
            1,
          ]);
      const skin = ['#c08a62', '#8d5b3c', '#d9a983'];
      set(
        K.model(({ face }) => {
          for (let i = 0; i < 8; i++) {
            const a = (i * TAU) / 8,
              b = ((i + 1) * TAU) / 8,
              p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r],
              c = i % 2 ? COL('#ffffff') : COL('#f4efe2');
            face([p(b, 1.35, 1.86), p(a, 1.35, 1.86), [0, 2.32, 0], [0, 2.32, 0]], c, i % 2 ? 50 : 0);
            face([p(a, 1.35, 1.72), p(b, 1.35, 1.72), p(b, 1.35, 1.86), p(a, 1.35, 1.86)].reverse(), c, i % 2 ? 50 : 0);
            face([p(a, 0.03, 0), p(b, 0.03, 0), p(b, 0.03, 2.4), p(a, 0.03, 2.4)].reverse(), COL('#e8e6df'), 0);
          }
        }),
        umb,
        2600,
      );
      set(
        K.model(({ b }) => {
          b(0, 0, 0, 1.85, 0.035, 0.85, '#ffffff', 50);
          b(0.6, 0.02, 0, 0.12, 0.02, 0.85, '#f2f2ee', 0);
          b(-0.6, 0.02, 0, 0.12, 0.02, 0.85, '#f2f2ee', 0);
        }),
        tow,
        1500,
      );
      set(
        K.model(({ b }) => {
          b(0, 0, 0, 0.55, 0.3, 0.34, '#ffffff', 50);
          b(0, 0.3, 0, 0.57, 0.08, 0.36, '#f2f2ee', 0);
        }),
        box,
        700,
      );
      P.forEach((L, i) =>
        [0, 1, 2].forEach((j) => {
          const c = skin[j],
            q = L.filter((_, k) => k % 3 === j);
          set(body(i, c, ['#2a1c14', '#5b3b20', '#c9a35a'][j], j), q, 900);
        }),
      );
      /* on their boards */
      this.surf = Array.from({ length: 22 }, (_, i) => ({ z: 15300 + i * 168 + R() * 90, k: R() * 130, c: col(CLO) }));
      const m = new THREE.InstancedMesh(
        K.model(({ b }) => {
          b(0, 0, 0, 2.3, 0.07, 0.55, '#ffffff', 50, { tx: 0.86, tz: 0.7 });
          for (const x of [-0.3, 0.25]) b(x, 0.07, 0, 0.13, 0.62, 0.14, '#1d2430', 0, { rk: x * 0.4 });
          b(0, 0.66, 0, 0.24, 0.5, 0.34, '#1d2430', 0, { rk: -0.1 });
          for (const z of [-0.4, 0.4]) b(0.05, 0.95, z, 0.1, 0.1, 0.5, '#1d2430', 0);
          b(0.1, 1.17, 0, 0.18, 0.23, 0.16, '#c08a62', 0);
          b(0.08, 1.33, 0, 0.21, 0.09, 0.2, '#3a2a1c', 0);
        }),
        K.thingMat(),
        22,
      );
      this.surf.forEach((s, i) => m.setColorAt(i, COL(s.c)));
      m.frustumCulled = !1;
      this.boards = K.put(m);
      this.list.push([m, 1600]);
    },
    step() {
      if (!this.list || !this.list[0][0].parent) return;
      const c = G.cam.position,
        dz = Math.max(0, Math.abs(c.z - 17000) - 2600),
        d = Math.hypot(Math.abs(c.x - xc(c.z) + 50), c.y, dz);
      for (const [m, near] of this.list) m.visible = d < near;
      if (!this.boards.visible) return;
      const M = (this.M ??= new THREE.Matrix4());
      this.surf.forEach((s, i) => {
        /* riding in with the wave, then paddling out again */
        const u = (G.t * 3.4 + s.k) % 190,
          D = u < 104 ? 112 - u : 8 + (u - 104) * 1.2,
          p = shoreAt(s.z + D * 0.35, wide(s.z) + D);
        M.makeRotationY(u < 104 ? 0.35 : 2.8);
        M.setPosition(p[0], 0.12 + 0.12 * Math.sin(G.t * 1.3 + i), p[1]);
        this.boards.setMatrixAt(i, M);
      });
      this.boards.instanceMatrix.needsUpdate = !0;
    },
  };
  const TERM = [
      /* name, side, where, bays of the hall, kinds of hall and pier, which sides have aircraft */
      ['1', -1, 860, 7, 'laxA', 'laxPa'],
      ['2', -1, 600, 8, 'laxC', 'laxPc'],
      ['3', -1, 330, 8, 'laxB', 'laxPb'],
      ['4', 1, 330, 6, 'laxA', 'laxPa'],
      ['5', 1, 520, 6, 'laxB', 'laxPb'],
      ['6', 1, 710, 6, 'laxC', 'laxPc'],
      ['7', 1, 900, 6, 'laxA', 'laxPa'],
      ['8', 1, 1070, 4, 'laxB', 'laxPb'],
    ],
    HOTEL = [
      [1420, 1, 74, 24, 13, 3],
      [1550, 1, 30, 40, 16, 2],
      [1690, 1, 84, 22, 11, 3],
      [1830, 1, 36, 36, 15, 4],
      [2010, 1, 78, 24, 12, 5],
      [2160, 1, 46, 30, 17, 4],
      [2300, 1, 60, 24, 9, 2],
      [1430, -1, 40, 40, 17, 4],
      [1580, -1, 88, 22, 12, 2],
      [1740, -1, 60, 26, 14, 3],
      [2000, -1, 40, 34, 18, 5],
      [2140, -1, 90, 24, 10, 3],
      [2290, -1, 52, 28, 13, 4],
    ];
  Ax.plan({
    code: 'LAX',
    name: 'Los Angeles',
    word: 'LAX',
    o: [-18000, 17000],
    h: 83,
    hd: 75,
    runways: [
      { n: '24R', m: '6L', a: [610, -910], b: [-2110, -910], W: 46, app: [14, 12], gs: 104, wall: 0 },
      { n: '24L', m: '6R', a: [635, -697], b: [-2500, -697], W: 46, con: 1, app: [14, 12], gs: -104 },
      { n: '25R', m: '7L', a: [2929, 697], b: [-1010, 697], W: 60, con: 1, app: [16, 14], gs: 104 },
      { n: '25L', m: '7R', a: [2372, 941], b: [-1010, 941], W: 60, app: [16, 14], gs: -104, wall: 0 },
    ],
    /* they land on the outer runways and take off from the inner ones, out over the sea */
    use: { arr: [3, 0], dep: [2, 1] },
    occ: { I: 0.72, M: 0.5, K: 0.4 },
    flights: 12,
    glow: [
      [140, 1230, -470, 470],
      [-790, 140, -470, 470],
      [-2340, -1250, -470, -300],
      [-2340, -1250, 300, 470],
    ],
    core: [-900, 1300, -480, 480],
    dark: (a, b) => a > 10 && a < 1200 && Math.abs(b) < 225,
    draw(K) {
      const {
          tw,
          tl,
          ent,
          ret,
          ap,
          stand,
          rd,
          pt,
          lamp,
          mast,
          disc,
          wearOf,
          svc,
          svcLine,
          APRON,
          palm,
          pylon,
          thing,
          sign,
          pool,
        } = K,
        E = -575,
        D = -480,
        Z = -803.5,
        B = 575,
        C = 480,
        H = 819;
      /* ---- the north side ---- */
      /* both ways in and out lead east here: nobody meets anybody nose to nose */
      tw(
        'E',
        [
          [-2482, E],
          [1000, E],
        ],
        { dir: 1 },
      );
      tw(
        'D',
        [
          [-2482, D],
          [555, D],
        ],
        { dir: 1 },
      );
      tw(
        'D',
        [
          [1000, D],
          [555, D],
        ],
        { dir: 1 },
      );
      tw('Z', [
        [592, Z],
        [-2092, Z],
      ]);
      ent('V', 1, 18, -122, 0);
      ent('W', 1, 150, -122, 0);
      ent('E17', 1, 3117, -122, 1);
      ent('Z1', 0, 18, -106.5, 0);
      ent('Z9', 0, 2702, -106.5, 1);
      for (const [n, s, f] of [
        ['Y', 1320, 1],
        ['AA', 1720, 1],
        ['BB', 2140, 1],
        ['Z3', 1000, -1],
      ])
        ret(n, 0, s, f, -106.5);
      for (const [n, s, f] of [
        ['E8', 1480, 1],
        ['E11', 1900, 1],
        ['E13', 2380, 1],
        ['E6', 1500, -1],
      ])
        ret(n, 1, s, f, -122);
      /* across the inner runway */
      for (const [n, a] of [
        ['Q', -760],
        ['R', -1180],
        ['S', -1650],
        ['T', -2090],
      ])
        tw(n, [
          [a, Z],
          [a, E],
        ]);
      /* ---- the south side ---- */
      tw(
        'B',
        [
          [1190, B],
          [2911, B],
        ],
        { dir: 1 },
      );
      tw(
        'B',
        [
          [1190, B],
          [-992, B],
        ],
        { dir: 1 },
      );
      tw(
        'C',
        [
          [-992, C],
          [1190, C],
        ],
        { dir: 1 },
      );
      tw('H', [
        [2354, H],
        [-992, H],
      ]);
      ent('B1', 2, 18, 122, 0);
      ent('B2', 2, 150, 122, 0);
      ent('B17', 2, 3921, 122, 1);
      ent('H1', 3, 18, 122, 0);
      ent('H16', 3, 3364, 122, 1);
      for (const [n, s, f] of [
        ['H3', 1380, 1],
        ['H6', 1800, 1],
        ['H9', 2260, 1],
        ['H4', 1500, -1],
      ])
        ret(n, 3, s, f, 122);
      for (const [n, s, f] of [
        ['B5', 1500, 1],
        ['B8', 2050, 1],
        ['B11', 2700, 1],
        ['B7', 2300, -1],
      ])
        ret(n, 2, s, f, 122);
      for (const [n, a] of [
        ['F', 1700],
        ['G', 1010],
        ['K', 560],
        ['M', 60],
        ['P', -420],
        ['U', -860],
      ])
        tw(n, [
          [a, H],
          [a, B],
        ]);
      /* ---- from one side to the other, west of the horseshoe ---- */
      for (const [n, a] of [
        ['R1', -175],
        ['S1', -312],
        ['Q1', -632],
        ['T1', -724],
        ['U1', -860],
      ])
        tw(n, [
          [a, D],
          [a, C],
        ]);
      for (const a of [930, 555, 120, -175, -632, -860, -1300, -2000])
        tw('E', [
          [a, D],
          [a, E],
        ]);
      for (const a of [1190, 860, 660, 360, 120, -175, -632, -860])
        tw('C', [
          [a, C],
          [a, B],
        ]);
      /* ---- aprons ---- */
      ap(20, 1010, D + 12, -205);
      ap(20, 1200, 205, C - 12);
      ap(-140, 24, D + 12, C - 12);
      ap(-598, -344, D + 12, C - 12);
      ap(-1000, -880, D + 12, C - 12);
      ap(-2330, -1270, D + 12, -352);
      ap(-2330, -1270, 352, C + 40);
      tw('C', [
        [-992, C],
        [-2300, C],
      ]);
      tw('C', [
        [-2300, C],
        [-2300, D],
      ]);
      /* ---- lanes between the piers ---- */
      const LN = { N: [990, 730, 465, 190], S: [1165, 985, 805, 615, 425, 235] };
      LN.N.forEach((a, i) =>
        tl('N' + i, [
          [a, -240],
          [a, D],
        ]),
      );
      LN.S.forEach((a, i) =>
        tl('S' + i, [
          [a, 240],
          [a, C],
        ]),
      );
      /* ---- stands ---- */
      for (const [n, s, a] of TERM) {
        let k = +n * 10;
        for (let i = 0; i < 4; i++)
          for (const f of [-1, 1]) {
            const L = s < 0 ? LN.N : LN.S;
            let q = -1;
            L.forEach((v, j) => {
              if (Math.sign(v - a) === f && (q < 0 || Math.abs(v - a) < Math.abs(L[q] - a))) q = j;
            });
            stand('' + k++, a + f * 29, s * (252 + i * 42), -f, 0, 0, {
              lane: (s < 0 ? 'N' : 'S') + q,
              pier: n,
              gap: 12,
            });
          }
      }
      for (let k = -4; k <= 4; k++) {
        const b = k * 74;
        stand('' + (148 + k * 2), -51, b, 1, 0, 1, { lane: 'R1', pier: 'I', gap: 14 });
        if (Math.abs(k) > 2)
          stand('' + (149 + k * 2), 21, b, -1, 0, 1, { lane: b < 0 ? 'N3' : 'S5', pier: 'I', gap: 14 });
        stand('' + (220 + k * 2), -436, b, -1, 0, 1, { lane: 'S1', pier: 'M', gap: 14 });
        stand('' + (221 + k * 2), -504, b, 1, 0, 1, { lane: 'Q1', pier: 'M', gap: 14 });
      }
      for (let i = 0; i < 12; i++) {
        stand('' + (401 + i), -1320 - i * 82, -374, 0, 1, 1, { lane: 'D', pier: 'K', cargo: 1 });
        if (i) stand('' + (421 + i), -1320 - i * 82, 374, 0, -1, 1, { lane: 'C', pier: 'K', cargo: 1 });
      }
      K.mineAt('150');
      /* ---- the horseshoe: what lies between its arms, the garden round the restaurant, the walk down the middle ---- */
      pt(-6, 1328, -210, 210, [2]);
      pt(166, 1144, -6.5, 6.5, [3]);
      for (const s of [-1, 1]) {
        rd(
          [
            [158, s * 13.5],
            [1150, s * 13.5],
          ],
          0,
          6.2,
          [2, 2],
        );
        pt(545, 740, s * 121, s * 133, [3]);
      }
      pt(536, 748, -134, 134, [2]);
      for (const [a, r, t] of [
        [620, 74, 0],
        [620, 63, 3],
        [620, 50, 2],
        [620, 38, 3],
        [620, 24, 2],
        [752, 34, 3],
        [752, 19, 2],
        [1330, 84, 3],
        [1330, 63, 0],
        [1330, 33, 2],
        [1330, 31, 3],
      ])
        disc(a, 0, r, t);
      /* the avenue out to the city, the road that crosses under the runways, hotels and lots along it */
      for (const s of [-1, 1])
        for (const [a0, a1] of [
          [1375, 1905],
          [1965, 2440],
        ])
          pt(a0 - 9, a1 + 9, s * 21, s * 109, [2]);
      for (const s of [-1, 1])
        for (const a of [1366, 1911, 1956, 2446])
          rd(
            [
              [a, s * 20],
              [a, s * 330],
            ],
            30,
            4.5,
            [0],
          );
      const lots = [
        [1376, 1896, 124, 292],
        [1972, 2440, 124, 292],
        [1376, 1896, -320, -124],
        [1972, 2440, -320, -124],
      ];
      for (const q of lots) K.lot(...q);
      pt(1414, 1514, 44, 100, [3]);
      rd(
        [
          [1354, 0],
          [2700, 0],
        ],
        0,
        19,
        [1, 4, 4],
      );
      rd(
        [
          [1935, -330],
          [1935, 470],
        ],
        0,
        14,
        [1, 3, 2],
      );
      pt(1914, 1956, -19, 19, [0]);
      rd(
        [
          [1358, 34],
          [1260, 60],
          [1170, 152],
          [150, 152],
          [150, -152],
          [1170, -152],
          [1260, -60],
          [1358, -34],
        ],
        [90, 90, 74, 74, 90, 90],
        9.5,
        [2, 5],
      );
      rd(
        [
          [2620, 330],
          [2620, 440],
          [1300, 440],
        ],
        [60],
        6,
        [0],
      );
      /* the road along the shore, another behind the dunes */
      {
        const l = [];
        for (let z = 18300; z > 15700; z -= 260) l.push(K.L(xc(z) + 96, z));
        rd(l, 300, 8, [1, 2, 0.6]);
        for (let i = 0; i < l.length - 1; i++)
          for (const t of [0.2, 0.7]) lamp(mix(l[i][0], l[i + 1][0], t) + 10, mix(l[i][1], l[i + 1][1], t), 10, PI2, 0);
        rd(
          [
            [-2740, 1120],
            [-2740, 200],
            [-2690, -200],
            [-2690, -1100],
          ],
          200,
          8,
          [1, 2, 0.6],
        );
        svc(
          [
            ...l.map(([a, b]) => [a - 3, b]),
            ...l.reverse().map(([a, b]) => [a + 3, b]),
            [l.at(-1)[0] - 3, l.at(-1)[1] + 1],
          ],
          40,
          16,
          ['car', 'car', 'car', 'van'],
          26,
          1,
        );
        K.lot(-3590, -3420, -150, 120);
      }
      /* ---- service roads ---- */
      for (const s of [-1, 1]) {
        rd(
          [
            [40, s * 228],
            [1180, s * 228],
          ],
          0,
          4.2,
          [3],
        );
        rd(
          [
            [-960, s * 436],
            [1000, s * 436],
          ],
          0,
          4.2,
          [3],
        );
        svcLine(50, s * 228, s < 0 ? 1000 : 1170, s * 228, 7.5, APRON, 8);
        svcLine(-940, s * 436, 990, s * 436, 9, [...APRON, 'follow'], 12);
        for (const [, q, a] of TERM)
          if (q === s) for (const u of [-26, 26]) K.seg('ht', a + u, s * 223, a + u, s * 233, 2.2, [0]);
        for (const [, q, a] of TERM)
          if (q === s) for (const u of [-46, 46]) K.seg('ht', a + u, s * 142.5, a + u, s * 161.5, 2.4, [0]);
      }
      for (const a of [-93, -394, -548, -930]) {
        rd(
          [
            [a, -430],
            [a, 430],
          ],
          0,
          4.2,
          [3],
        );
        svcLine(a, -420, a, 420, 8, APRON, 6);
      }
      /* the public: round the horseshoe below, and back down the avenue; one lane inside the other */
      for (const [n, o2, v] of [
        [34, 0, 11.5],
        [28, 3.6, 13],
      ])
        svc(
          [
            [2690, -7 - o2],
            [1364, -7 - o2],
            [1260, -62 + o2],
            [1172, -146 - o2],
            [150 - o2 * 0.4, -146 - o2],
            [150 - o2 * 0.4, 146 + o2],
            [1172, 146 + o2],
            [1260, 62 - o2],
            [1364, 7 + o2],
            [2690, 7 + o2],
            [2690, -6.9 - o2],
          ],
          [60, 80, 60, 60, 60, 60, 80, 60, 5, 5],
          v,
          ['car', 'car', 'car', 'car', 'van', 'bus'],
          n,
          1,
        );
      svc(
        [
          [1941, -325],
          [1941, 465],
          [1929, 465],
          [1929, -325],
          [1941, -324],
        ],
        [5, 5, 5],
        14,
        ['car', 'car', 'van'],
        22,
        1,
      );
      /* ---- light ---- */
      for (const [, s, a] of TERM) {
        for (const f of [-1, 1]) {
          mast(a + f * 14, s * 262, 13, 15, f, 0);
          mast(a + f * 14, s * 345, 13, 15, f, 0);
        }
        mast(a, s * 398, 13, 14, 0, s, 104);
        for (const u of [-70, 0, 70]) pool(a + u, s * 226, 34, 0.5);
      }
      for (let k = -3.5; k <= 3.5; k++) {
        const b = k * 86;
        mast(-34, b, 16, 13, -1, 0, 104);
        if (Math.abs(b) > 200) mast(4, b, 16, 13, 1, 0, 104);
        mast(-453, b, 15, 13, 1, 0, 104);
        mast(-487, b, 15, 13, -1, 0, 104);
      }
      for (let i = 0; i < 13; i++) for (const s of [-1, 1]) mast(-1280 - i * 82, s * 356, 0, 26, 0, s, 100, 0.9);
      for (const b of [-360, -190, -10, 190, 360]) mast(-1004, b, 0, 30, 1, 0, 112, 0.9);
      for (let a = 1380; a < 2700; a += 50) lamp(a, 0);
      for (let a = 160; a < 1160; a += 44) for (const s of [-1, 1]) pool(a, s * 152, 30);
      for (let b = -140; b < 150; b += 44) pool(150, b, 30);
      for (const [a0, a1, b0, b1] of lots)
        for (let a = a0 + 40; a < a1; a += 78) for (const b of [mix(b0, b1, 0.27), mix(b0, b1, 0.75)]) lamp(a, b, 12);
      wearOf([
        [
          [900, E],
          [-2300, E],
        ],
        [
          [900, D],
          [-2300, D],
        ],
        [
          [2800, B],
          [-900, B],
        ],
        [
          [1100, C],
          [-900, C],
        ],
        [
          [2300, H],
          [-900, H],
        ],
      ]);
      /* ---- palms: the avenue, the walk, the garden, the hotels ---- */
      for (let a = 1375; a < 2690; a += 16.6) {
        if (Math.abs(a - 1935) < 26) continue;
        palm(a, -1.6 + ((a * 7) % 3) * 0.4);
        for (const s of [-1, 1]) if (Math.abs(a - 1935) > 60) palm(a + 5, s * 24.5);
      }
      for (let a = 180; a < 1130; a += 19) for (const b of [-3, 3]) if (a < 540 || a > 790) palm(a + b, b);
      for (let i = 0; i < 30; i++)
        if (Math.abs(Math.sin((i * TAU) / 30)) > 0.12)
          palm(620 + Math.cos((i * TAU) / 30) * 57, Math.sin((i * TAU) / 30) * 57);
      for (const s of [-1, 1]) for (let a = 550; a < 740; a += 17) palm(a, s * 128);
      for (let i = 0; i < 26; i++) palm(1330 + Math.cos((i * TAU) / 26) * 27, Math.sin((i * TAU) / 26) * 27);
      for (const [a, s, la, lb] of HOTEL)
        for (let k = 0; k < 9; k += 2) palm(a - la / 2 - 4 + ((la + 8) * k) / 8, s * (66 - lb / 2 - 13));
      for (let i = 0; i < 14; i++) palm(1500 - i * 6.4, 62 + (i % 3) * 5);
      /* along the walk behind the beach */
      for (let z = 14500; z < 19600; z += 19) {
        const p = K.L(...shoreAt(z, -15.5 + (hashI(z | 0, 2) - 0.5) * 2));
        palm(p[0], p[1], 0.8 + 0.35 * hashI(z | 0, 7));
      }
      /* ---- glass columns lit from within: a ring where the avenue meets the horseshoe, a row climbing towards it ---- */
      for (let i = 0; i < 24; i++) {
        const t = ((i + 0.5) * TAU) / 24,
          d = Math.abs(((t / DEG + 180) % 360) - 180);
        if (d > 150 ? 1 : d > 22 && d < 62) continue;
        pylon(1330 - Math.cos(t) * 73, Math.sin(t) * 73, 30, i / 24);
      }
      for (let i = 0; i < 11; i++)
        pylon(2650 - i * 116 - (Math.abs(715 - i * 116) < 30 ? 40 : 0), 1.6, 8 + i * 1.9, i / 11);
      /* ---- signs: numbers of the halls over the road, names of the hotels ---- */
      for (const [n, s, a] of TERM) for (const f of [-1, 1]) sign(n, a + f * 62, s * 150, f, 0, 4.4, 6, 12.2);
      for (const s of [-1, 1]) sign('B', 137, s * 40, 1, 0, 5, 6, 13);
      const NM = [
        'PACIFIC',
        'SKYPORT',
        'GATEWAY',
        'MERIDIAN',
        'HARBOR INN',
        'THE CENTURY',
        'AVIATOR',
        'BAYSIDE',
        'CONCOURSE',
        'RUNWAY 25',
        'HORIZON',
        'CARMEL',
        'TERRACE',
      ];
      HOTEL.forEach(([a, s, la, lb, fl, st], i) => {
        const h = 8.2 + fl * (st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1),
          c = st === 4 ? 8 : 9;
        sign(NM[i], a, s * (66 - lb / 2 - 0.7), 0, -s, 3.6, c, h - 4.6);
        sign(NM[i], a + la / 2 + 0.7, s * 66, 1, 0, 3, c, h - 4.4);
        for (let k = 0; k < 12; k++)
          if (hashI(i, k, 3) < 0.6) thing('car', a - la / 2 + (la * k) / 11, s * (66 - lb / 2 - 19), P2);
      });
      lots.forEach(([a0, , b0, b1], i) =>
        sign(
          ['RENT A CAR', 'LONG STAY', 'ECONOMY', 'CAR RETURN'][i],
          a0 + 40,
          i < 2 ? b0 - 4 : b1 + 4,
          0,
          i < 2 ? -1 : 1,
          2.4,
          6,
          5,
        ),
      );
      for (const s of [-1, 1])
        for (let a = 170; a < 1140; a += 7.4)
          if (hashI(a | 0, s, 4) < 0.6) thing('car', a, s * 158.4, s < 0 ? 0 : PI2, undefined, 6.3);
      for (let i = 0; i < 12; i++) thing(i % 3 ? 'van' : 'tug', -980 + (i % 4) * 8, 340 + ((i / 4) | 0) * 9, 0.2);
    },
    /* the field, the dunes and the strip behind the beach belong to it: the city keeps away */
    land(K, d, m, N) {
      const { W, A } = K,
        r = [],
        put = (a, b) => r.push(...W(a, b));
      for (const [a, b] of [
        [1010, -1130],
        [1010, -350],
        [2720, -350],
        [2720, 330],
        [3230, 480],
        [3230, 1160],
      ])
        put(a, b);
      /* along the shore, from south to north */
      const S = W(-3900, 1160)[1],
        E = W(-3900, -1130)[1];
      for (let z = S; z > E; z -= 60) r.push(xc(z) + 26, z);
      A.rings = [[r]];
      d.airport.push([r]);
      Ax.fill(r, m, N, 3);
      /* nothing is built on the first seventy metres behind the sand, all along the beach */
      const q = [];
      /* the dry sand is land as well: one can come down on it */
      for (let z = Z0; z <= Z1; z += 50) q.push(...shoreAt(z, wide(z) - 5));
      for (let z = Z1; z >= Z0; z -= 100) q.push(xc(z) + 72, z);
      Ax.fill(q, m, N, 3);
      /* the lights of the approach stand among the houses */
      for (const [a, b] of [
        [635, -697],
        [610, -910],
        [2929, 697],
        [2372, 941],
      ])
        for (let s = 60; s < 540; s += 50) if (a + s > 1000) City.keep.push([...W(a + s, b), 40]);
    },
    halls(K) {
      const { add, seed } = K,
        GLASS = () => seed([0.46, 0.63], [0.53, 0.71], 0, [0.35, 1]),
        BLUE = () => seed([0.46, 0.63], [0.02, 0.33], 0, [0.35, 1]),
        GREEN = () => seed([0.46, 0.63], [0.35, 0.51], 0, [0.35, 1]),
        WHITE = () => seed([0.02, 0.3], 0, 0, [0.32, 1]),
        RIB = () => seed([0.45, 0.59], [0.5, 1], 0, [0.32, 1]);
      HOTEL.forEach(([a, s, la, lb, fl, st], i) => {
        const sd =
            st === 4
              ? [GLASS, BLUE, GREEN][i % 3]()
              : st === 5
                ? RIB()
                : seed([0, i % 2 ? 0.28 : 0.6], 0, 0, [0.32, 1]),
          h = fl * (st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1);
        add(a, s * 66, la + 16, lb + 18, 8.2, sd, st === 4 ? 4 : 3, 0);
        add(a, s * 66, la, lb, h, sd, st, 8.2);
        add(a, s * 66, la * 0.5, lb * 0.5, 4, sd, 7, 8.2 + h);
      });
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const sd = seed(
            [
              [0, 0.3],
              [0.42, 0.58],
              [0.1, 0.38],
            ][i],
            0,
            0,
            [0.2, 1],
          );
          for (let k = 0; k < 3; k++) add(-1320 - i * 335 - k * 100, s * 326, 99.5, 58, 13 + (i % 2) * 2, sd, 6);
          add(-1320 - i * 335 - 255, s * 326, 26, 44, 18.5, WHITE(), 3);
        }
      /* fire station, power house, kitchens, offices */
      add(-1150, 420, 26, 70, 8, seed([0.02, 0.27], 0, 0, [0.32, 1]), 3);
      add(-1150, 372, 9, 9, 21, seed([0.02, 0.27], 0, 0, [0.32, 1]), 3);
      add(1290, 250, 60, 40, 11.1, seed([0.42, 0.56], 0, 0, [0.35, 1]), 2);
      add(1290, -250, 70, 54, 9, seed([0, 0.3], 0, 0, [0.2, 1]), 6);
      add(2560, -200, 120, 50, 26, GLASS(), 4);
      add(2560, 200, 90, 46, 19, WHITE(), 3);
    },
    *build(K) {
      const {
        A,
        box,
        bar,
        lt,
        grp,
        part,
        spin,
        bay,
        hangar,
        tank,
        radar,
        waves,
        parking,
        deck,
        arches,
        flower,
        letters,
        goods,
      } = K;
      /* ---- eight terminals: a hall along the road, a pier out to the aircraft ---- */
      for (const [n, s, a, m, h, p] of TERM) {
        for (let i = 0; i < m; i++) bay(h, a + (i - (m - 1) / 2) * 30, s * 192, s > 0 ? 0 : PI2);
        for (let i = 0; i < 6; i++) bay(p, a, s * (234 + i * 30), P2);
        grp('e' + n);
        const H = Ax.BAYS[h].o.H,
          Hp = Ax.BAYS[p].o.H;
        for (const f of [-1, 1]) {
          for (let k = 0; k < 9; k++)
            box(a + f * (m * 15 + 0.2), s * (168 + k * 6), 0.35, 6, H - 5.6, '#8fa3aa', 5.6, 3);
          box(a + f * (m * 15 + 0.2), s * 192, 0.4, 54, 5.6, '#cdc9be', 0, 7);
        }
        for (let k = 0; k < 6; k++) box(a - 14.2 + k * 5.7, s * 399.3, 5.7, 0.35, Hp - 5.6, '#8fa3aa', 5.6, 3);
        box(a, s * 399.3, 34, 0.4, 5.6, '#cdc9be', 0, 7);
        /* canopies over the kerb: white portals with a skin between them, thin blades of light on the front */
        for (const f of [-1, 1]) {
          grp('k' + n + f);
          for (let k = 0; k < 4; k++) {
            const x = a + f * (11 + k * 22);
            if (Math.abs(x - a) > m * 15) continue;
            box(x, s * 164.4, 0.6, 0.6, 9, '#eef0ef', 6.4);
            bar(x, s * 164.6, 15.2, x, s * 146.5, 17.4, 0.45, '#eef0ef', 0, 0.9);
            if (Math.abs(x + f * 22 - a) < m * 15) {
              bar(x + f * 11, s * 164, 15.5, x + f * 11, s * 147.4, 17.5, 21.6, '#dfe8ea', 6, 0.16);
              box(x + f * 11, s * 161.5, 20, 0.3, 0.14, '#fff1d6', 15, 4);
            }
          }
          for (let k = 0; k < 8; k++)
            box(a + f * (6 + k * 12), s * 164.7, 0.22, 0.8, 11.5, k % 3 ? '#cfe0ea' : '#7fb6e8', 6.3, 11);
        }
        for (let k = -2; k <= 2; k++) lt(a + k * 30, s * 156, 14.6, '#ffe9c8', 14, 1.1);
        part({ near: 5000 });
        yield;
      }
      /* ---- the international terminal closes the horseshoe ---- */
      for (let i = 0; i < 8; i++) {
        bay('laxI', 100, (i - 3.5) * 30, P2);
        bay('laxI', 40, (i - 3.5) * 30, -P2);
      }
      for (let i = 0; i < 22; i++) bay('laxIp', -15, (i - 10.5) * 30, P2);
      for (let i = 0; i < 22; i++) bay('laxM', -470, (i - 10.5) * 30, P2);
      yield;
      spin(142, 0, PI2, () => waves('w', [32, 36, 40, 43, 40, 36, 32], 34.5, 150, 24.5));
      grp('ends');
      for (const s of [-1, 1]) {
        for (const [a, d, H, b] of [
          [70, 120, 20, 120.3],
          [-15, 44, 15.5, 330.3],
          [-470, 40, 15, 330.3],
        ]) {
          const n = Math.round(d / 6);
          for (let k = 0; k < n; k++)
            box(a - d / 2 + ((k + 0.5) * d) / n, s * b, d / n, 0.35, H - 5.6, '#8fa3aa', 5.6, 3);
          box(a, s * b, d, 0.4, 5.6, '#cdd0ce', 0, 7);
        }
      }
      part({ near: 9000 });
      yield;
      /* ---- the upper road and its forecourt ---- */
      deck(
        [
          [1354, 36],
          [1260, 62],
          [1166, 154.5],
          [146, 154.5],
          [146, -154.5],
          [1166, -154.5],
          [1260, -62],
          [1354, -36],
        ],
        [90, 90, 62, 62, 90, 90],
      );
      grp('plaza');
      for (let k = -3; k < 4; k++) {
        box(133, k * 33.5, 12, 33.4, 0.5, '#b7b3a8', 5.75, 2);
        box(130, k * 33.5, 1.1, 1.1, 5.7, '#aaa69c', 0, 2);
      }
      part({ near: 7000 });
      yield;
      let n = 0;
      for (const s of [-1, 1])
        for (const [a0, a1] of [
          [176, 336],
          [360, 520],
          [800, 940],
          [964, 1104],
        ]) {
          parking(n++, a0, a1, s * 76);
          part({ near: 7000 });
          yield;
        }
      spin(620, 0, 0, arches);
      part({ near: 12000 });
      yield;
      spin(752, 0, 0, flower);
      part({ near: 12000 });
      yield;
      spin(1482, -48, PI2, () => letters('LAX', { H: 10 }));
      part({ near: 6000 });
      /* ---- hangars and the fuel in the west ---- */
      for (const [i, b, band, wall] of [
        [0, -310, '#16305c', '#9aa6ad'],
        [1, -140, '#7d1428', '#a9a79f'],
        [2, 30, '#1b5a50', '#8fa3ad'],
        [3, 200, '#6a4a16', '#a1a9ac'],
      ]) {
        spin(-1010, b, PI2, () => hangar(i, 160, { band, wall }));
        part({ near: 9000 });
        yield;
      }
      for (let i = 0; i < 12; i++) tank(i, -1330 - ((i / 2) | 0) * 66, -60 + (i % 2) * 70, 21, 15);
      part({ near: 8000 });
      yield;
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          spin(-1420 - i * 335, s * (326 - 29), s < 0 ? PI2 : 0, () => goods(i + (s > 0 ? 3 : 0), -148, 148));
      radar(-1900, 40);
      part({ near: 4000 });
      yield;
      yield* strand.build(K);
      void A;
    },
    base: (K) => strand.base(K),
    fine: (K) => strand.fine(K),
    step: (K, dt) => strand.step(dt),
    /* metres above the sea on the beach, or undefined */
    ground(x, z) {
      const d = xc(z) - x;
      return d > 0 && d < 130 && z > Z0 && z < Z1 ? Math.max(0.2, sandH(z, d)) : undefined;
    },
    sandy: (x, z) => z > Z0 - 150 && z < Z1 + 150 && Math.abs(x - xc(z)) < 30,
    coast: { xc, Z0, Z1, WB },
  });
}
