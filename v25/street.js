/* Life at street level: people, real trees, poles and wires, lamps, vending machines, bicycles.
   Everything is worked out from the street plan around the camera. After a crash the people react and the rest breaks. */
const Str = { F: [], n: 0, off: 0 };
{
  const q0 = G.level,
    RP = q0 > 1 ? 240 : q0 ? 150 : 0,
    RO = q0 > 1 ? 300 : q0 ? 190 : 0,
    RT0 = q0 > 1 ? 300 : q0 ? 170 : 0,
    rn = () => Math.random() - 0.5,
    fr = (x) => x - Math.floor(x),
    hs = (a, b = 0) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
  /* ================= the plan of one district, worked out once ================= */
  const plans = new Map(),
    SN = 58,
    SX = -25600,
    SC = 900;
  /* a district takes 10 to 70 ms, and one flew into a new one with every few hundred metres: it is worked out in slices now (JP), a row of streets at a time */
  const planG = function* (i, j) {
    const key = j * SN + i,
      g = City.plan(i, j);
    if (!g) return null;
    const P = { paths: [], props: [], wires: [], trees: [] };
    const { X, Z, r, bw, bd } = g,
      ok = (x, z) => {
        const c = City.cls(x, z);
        return (c === 1 || c === 5) && !City.bare?.(x, z, 3);
      };
    if (Math.hypot(X + 1500, Z + 1000) > 15500) return P;
    yield;
    const M = Math.ceil(620 / bw),
      N = Math.ceil(620 / bd),
      pr = (k, x, z, a, s = 1) => P.props.push({ k, x, z, a, s, id: P.props.length, key });
    /* side streets: people along both edges, poles with wires along one */
    const line = (vert, q) => {
      for (const sd of [-1, 1]) {
        let cur = null;
        const lim = vert ? N * bd : M * bw,
          st = 13;
        for (let t = -lim; t <= lim; t += st) {
          const o = sd * 2.05,
            w = vert ? g.warp(q * bw + o, t) : g.warp(t, q * bd + o),
            x = X + w[0],
            z = Z + w[1];
          if (g.edgeGreater(w[0], w[1], 15.5) && ok(x, z)) {
            if (!cur) {
              cur = {
                p: [],
                s: [0],
                id: (hs(key * 3.1 + q * 7.7, vert ? 1 : 2) * 997 + (sd > 0 ? 50 : 0)) | 0,
                d: 0.5,
              };
              P.paths.push(cur);
            } else {
              const a = cur.p.at(-1);
              cur.s.push(cur.s.at(-1) + Math.hypot(x - a[0], z - a[1]));
            }
            cur.p.push([x, z]);
            if (!cur.o && cur.p.length > 1) {
              const a = cur.p.at(-2),
                w2 = vert ? g.warp(q * bw + o + sd, t) : g.warp(t, q * bd + o + sd);
              cur.o = -(z - a[1]) * (X + w2[0] - x) + (x - a[0]) * (Z + w2[1] - z) > 0 ? 1 : -1;
            }
          } else cur = null;
        }
      }
      if (!vert && q % 2) return;
      let last = null;
      const lim = vert ? N * bd : M * bw;
      for (let t = -lim + 7; t <= lim; t += 27) {
        const w = vert ? g.warp(q * bw - 2.75, t) : g.warp(t, q * bd - 2.75),
          x = X + w[0],
          z = Z + w[1];
        if (g.edgeGreater(w[0], w[1], 17) && ok(x, z)) {
          const p = { x, z };
          pr('pole', x, z, g.A + w[2] + (vert ? 0 : Math.PI / 2));
          const c = P.props.at(-1);
          if (last) P.wires.push([last, c]);
          last = c;
          void p;
        } else last = null;
      }
      /* things that stand in front of the houses */ for (let t = -lim; t <= lim; t += 6.5) {
        const h = hs(key * 1.7 + t * 0.37, q * 3.3 + (vert ? 0 : 9));
        if (h > 0.34) continue;
        const sd = (h * 50) % 1 < 0.5 ? -1 : 1,
          o = sd * (3.35 + hs(t, q) * 0.35),
          w = vert ? g.warp(q * bw + o, t) : g.warp(t, q * bd + o),
          x = X + w[0],
          z = Z + w[1];
        if (g.edgeLess(w[0], w[1], 17) || !ok(x, z)) continue;
        const fi = g.A + w[2],
          ux = vert ? -sd * Math.cos(fi) : sd * Math.sin(fi),
          uz = vert ? -sd * Math.sin(fi) : -sd * Math.cos(fi),
          a = Math.PI / 2 - Math.atan2(ux, uz),
          k = h < 0.045 ? 'vend' : h < 0.15 ? 'bike' : h < 0.25 ? 'pots' : h < 0.29 ? 'bags' : 'cone2';
        pr(k, x, z, k === 'bike' ? a + Math.PI / 2 + (hs(t, 3) - 0.5) * 0.5 : a);
        if (k === 'bike' && h < 0.12)
          for (let i = 1; i < 2 + h * 30; i++)
            pr(k, x + Math.cos(a) * i * 0.62, z + Math.sin(a) * i * 0.62, a + Math.PI / 2 + (hs(t + i, 3) - 0.5) * 0.4);
      }
    };
    for (let q = -M; q <= M; q++) line(!0, q), yield;
    for (let q = -N; q <= N; q++) line(!1, q), yield;
    /* avenues along the edge of the district: pavement, lamps, trees, signals */
    for (const e of g.nb) {
      const dx = e[1],
        dz = -e[0],
        lane = (el, m) => {
          const ox = X + e[0] * (e[2] - el),
            oz = Z + e[1] * (e[2] - el);
          let t0 = -1e9,
            t1 = 1e9;
          for (const f of g.nb) {
            if (f === e) continue;
            const c = f[2] - el - ((ox - X) * f[0] + (oz - Z) * f[1]),
              k = dx * f[0] + dz * f[1];
            if (Math.abs(k) < 1e-6) {
              if (c < 0) t1 = -1e9;
              continue;
            }
            const t = c / k;
            k > 0 ? (t1 = Math.min(t1, t)) : (t0 = Math.max(t0, t));
          }
          return t1 - t0 < m ? null : { ox, oz, t0, t1 };
        };
      const L = lane(12.9, 14);
      if (!L) continue;
      for (const el of [12.3, 13.6]) {
        const l = lane(el, 14);
        if (!l) continue;
        let cur = null;
        for (let t = l.t0 + 1; t <= l.t1; t += 14) {
          const x = l.ox + dx * t,
            z = l.oz + dz * t;
          if (ok(x, z)) {
            if (!cur) {
              cur = { p: [], s: [0], id: (hs(key * 5.3 + e[0] * 77, el) * 997) | 0, d: 0.78 };
              P.paths.push(cur);
            } else cur.s.push(cur.s.at(-1) + 14);
            cur.p.push([x, z]);
            if (el > 13) cur.o = -dz * -e[0] + dx * -e[1] > 0 ? 1 : -1;
          } else cur = null;
        }
      }
      const yaw = Math.PI / 2 - Math.atan2(e[0], e[1]);
      const c = lane(11.5, 20);
      if (c) {
        let i = 0;
        for (let t = c.t0 + 9; t < c.t1 - 6; t += 8, i++) {
          const x = c.ox + dx * t,
            z = c.oz + dz * t;
          if (!ok(x, z)) continue;
          if (i % 4 === 0) pr('lamp', x, z, yaw);
          /* the trees between them come from green.js */
          else if (hs(key + i, e[2]) > 0.85 && hs(i, 7 + key) < 0.4) pr('vend', x + e[0] * -3.1, z + e[1] * -3.1, yaw);
        }
        for (const t of [c.t0 + 3, c.t1 - 3]) {
          const x = c.ox + dx * t,
            z = c.oz + dz * t;
          if (ok(x, z)) pr('sig', x, z, yaw);
        }
      }
    }
    return P;
  };
  let JP = null;
  const planned = (key, P) => {
    if (P) plans.set(key, P);
    return P;
  };
  const plan = (i, j) => {
    const key = j * SN + i,
      P = plans.get(key);
    if (P) return P;
    const g = JP && JP.key === key ? JP.g : planG(i, j);
    if (JP && JP.key === key) JP = null;
    let q;
    while (!(q = g.next()).done);
    return planned(key, q.value);
  };
  /* ================= geometry of the small things ================= */
  const TK = {},
    DYN = [],
    GONE = new Set(),
    uk = (o) => o.key * 20000 + o.id;
  const pg = () => {
    const mk = (f) => {
        const m = new Wr.Mesh2();
        f(m);
        const g = m.flatGeo();
        return g;
      },
      C = COL,
      gy = C('#8d8f8e'),
      dk = C('#2c2f33'),
      lt = C('#c9ccce'),
      wd = C('#5b4636'),
      gn = C('#2f5c33');
    const K = {
      pole: [
        mk((m) => {
          m.cyl(0, 4.4, 0, 0.17, 8.8, 9, C('#8b8a85'), 'y', 0.12);
          m.box(0, 8.1, 0, 1.7, 0.1, 0.1, gy);
          m.box(0, 7.45, 0, 1.5, 0.1, 0.1, gy);
          for (const x of [-0.75, -0.35, 0.35, 0.75]) m.box(x, 8.24, 0, 0.07, 0.18, 0.07, C('#d8d6cc'));
          m.cyl(0.42, 6.6, 0, 0.24, 0.75, 9, C('#9da3a2'), 'y');
          m.box(0.2, 6.95, 0, 0.42, 0.06, 0.08, gy);
          m.box(0, 2.6, 0.16, 0.3, 0.85, 0.03, C('#2c5ea8'));
          m.box(0, 1.2, 0.17, 0.24, 0.7, 0.02, C('#d9c43a'));
          for (let i = 0; i < 7; i++) m.box(i % 2 ? 0.2 : -0.2, 2.8 + i * 0.55, 0, 0.18, 0.02, 0.03, dk);
        }),
        q0 > 1 ? 620 : 260,
      ],
      lamp: [
        mk((m) => {
          m.cyl(0, 3.9, 0, 0.1, 7.8, 8, C('#5f676c'), 'y', 0.06);
          m.box(0, 7.75, 0.75, 0.06, 0.06, 1.6, C('#5f676c'));
          m.box(0, 7.72, 1.6, 0.24, 0.1, 0.7, C('#d7dadb'));
          m.box(0, 0.35, 0, 0.26, 0.7, 0.26, C('#4d5559'));
          m.box(0.3, 4.9, 0, 0.5, 1.1, 0.03, C('#b4432f'));
        }),
        q0 > 1 ? 260 : 120,
      ],
      sig: [
        mk((m) => {
          m.cyl(0, 3, 0, 0.1, 6, 8, C('#7d8488'), 'y');
          m.box(0, 5.6, 1.5, 0.07, 0.07, 3, C('#7d8488'));
          m.box(0, 5.6, 2.6, 1.25, 0.42, 0.22, C('#3a4044'));
          for (let i = 0; i < 3; i++)
            m.cyl(-0.38 + i * 0.38, 5.6, 2.73, 0.14, 0.04, 10, C(['#1f7a55', '#8a7a1f', '#7a1f1c'][i]));
          m.box(0, 2.6, 0.16, 0.34, 0.62, 0.2, C('#3a4044'));
        }),
        q0 > 1 ? 120 : 60,
      ],
    };
    for (const k in K) {
      const m = new THREE.InstancedMesh(K[k][0], SM, K[k][1]);
      m.count = 0;
      m.frustumCulled = !1;
      m.castShadow = !1;
      m.receiveShadow = !0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      G.scene.add(m);
      TK[k] = { m, n: K[k][1], h: k === 'pole' ? 8.8 : 7.8 };
    }
    const small = {
      vend: [
        mk((m) => {
          m.box(0, 0.93, 0, 1.05, 1.83, 0.72, C('#c9ced2'));
          m.box(0, 1.25, 0.365, 0.92, 0.86, 0.02, C('#10151a'));
          for (let r = 0; r < 3; r++)
            for (let i = 0; i < 7; i++)
              m.box(
                -0.38 + i * 0.127,
                1.03 + r * 0.27,
                0.385,
                0.075,
                0.19,
                0.03,
                C(['#c23b2e', '#2f6fb4', '#e0b53a', '#3c8f58', '#d9d9d4', '#6b3f8f', '#e07a2f'][(i * 3 + r * 2) % 7]),
              );
          m.box(0, 0.5, 0.37, 0.7, 0.2, 0.03, dk);
          m.box(0.36, 0.86, 0.37, 0.14, 0.12, 0.03, C('#e8e4d8'));
        }),
        160,
        0.52,
        45,
      ],
      bike: [
        mk((m) => {
          for (const z of [-0.52, 0.52])
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * TAU,
                b = ((i + 1) / 12) * TAU,
                f = (t, r, x) => [x, 0.33 + Math.sin(t) * r, z + Math.cos(t) * r];
              m.quad(f(a, 0.33, 0.02), f(b, 0.33, 0.02), f(b, 0.29, 0.02), f(a, 0.29, 0.02), dk);
              m.quad(f(a, 0.33, -0.02), f(b, 0.33, -0.02), f(b, 0.33, 0.02), f(a, 0.33, 0.02), dk);
            }
          const fc = C('#8f9aa3');
          m.box(0, 0.55, 0.02, 0.04, 0.05, 0.75, fc);
          m.box(0, 0.72, 0.42, 0.035, 0.5, 0.035, fc);
          m.box(0, 0.62, -0.22, 0.035, 0.62, 0.035, fc);
          m.box(0, 0.97, 0.4, 0.5, 0.035, 0.035, dk);
          m.box(0, 0.93, -0.24, 0.15, 0.06, 0.26, dk);
          m.box(0, 0.78, 0.62, 0.32, 0.22, 0.26, C('#5a5f63'));
          m.box(0, 0.7, -0.55, 0.13, 0.02, 0.36, dk);
        }),
        420,
        0.16,
        22,
      ],
      pots: [
        mk((m) => {
          for (const [x, z, s] of [
            [-0.4, 0, 1],
            [0, 0.1, 0.8],
            [0.42, -0.05, 1.15],
          ]) {
            m.cyl(x, 0.16 * s, z, 0.13 * s, 0.32 * s, 8, C('#a3603d'), 'y', 0.17 * s);
            m.cyl(x, 0.5 * s, z, 0.22 * s, 0.42 * s, 7, gn, 'y', 0.08 * s);
            m.cyl(x, 0.38 * s, z, 0.1 * s, 0.2 * s, 7, C('#43703a'), 'y', 0.25 * s);
          }
        }),
        300,
        0.2,
        12,
      ],
      bags: [
        mk((m) => {
          for (const [x, z, s] of [
            [-0.3, 0, 1],
            [0.15, 0.12, 0.85],
            [0.5, -0.05, 1.1],
          ]) {
            m.cyl(x, 0.2 * s, z, 0.24 * s, 0.4 * s, 7, C('#d9dcd8'), 'y', 0.1 * s);
          }
          m.box(-0.05, 0.12, 0.42, 0.6, 0.22, 0.4, C('#a5804f'));
        }),
        160,
        0.2,
        10,
      ],
      cone2: [
        mk((m) => {
          m.box(0, 0.03, 0, 0.36, 0.06, 0.36, C('#c8481f'));
          m.cyl(0, 0.36, 0, 0.14, 0.64, 9, C('#d8531f'), 'y', 0.03);
          m.cyl(0, 0.42, 0, 0.105, 0.13, 9, C('#ece8df'), 'y', 0.08);
        }),
        160,
        0.18,
        16,
      ],
    };
    for (const k in small) {
      const [g, n, r, vt] = small[k],
        N = q0 > 1 ? n : (n * 0.45) | 0,
        m = new THREE.InstancedMesh(g, SM, N);
      m.count = 0;
      m.frustumCulled = !1;
      m.receiveShadow = !0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      G.scene.add(m);
      TK[k] = { m, n: N };
      Sh.reg('p_' + k, g, SM, Math.max(24, (N * 0.3) | 0), { sh: 1, vt, r, base: k === 'vend' ? 1 : 0 });
    }
  };
  let SM;
  /* ================= wires ================= */
  let wires;
  const WMAX = q0 > 1 ? 560 : 240;
  const mkWires = () => {
    const g = new THREE.InstancedBufferGeometry(),
      P = [],
      I = [],
      n = 8;
    for (let w = 0; w < 5; w++)
      for (let i = 0; i <= n; i++) {
        const o = P.length / 3;
        P.push(i / n, -1, w, i / n, 1, w);
        if (i) I.push(o - 2, o - 1, o, o, o - 1, o + 1);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.setAttribute('wA', new THREE.InstancedBufferAttribute(new Float32Array(WMAX * 4), 4));
    g.setAttribute('wB', new THREE.InstancedBufferAttribute(new Float32Array(WMAX * 4), 4));
    g.instanceCount = 0;
    wires = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 wA,wB;varying float vA;void main(){float t=position.x,w=position.z;vec3 a=wA.xyz,b=wB.xyz;vec2 d=normalize(b.xz-a.xz+1e-4),s=vec2(-d.y,d.x);float o=w<.5?-.75:w<1.5?-.35:w<2.5?.35:w<3.5?.75:.1,y=w>3.5?-1.5:0.;vec3 p=mix(a,b,t);p.xz+=s*o;p.y+=y-(.5+.25*w*.4)*4.*t*(1.-t)+.05*sin(uT*1.3+a.x+w)*t*(1.-t)*4.;vec3 V=normalize(p-uCam),T=normalize(b-a),S=normalize(cross(T,V));float D=length(p-uCam),h=w>3.5?.022:.011,k=max(h,D*.00042);vA=h/k;p+=S*position.y*k;vP=p;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        City.shaders.VCOM +
          `varying float vA;void main(){gl_FragColor=vec4(aerial(vec3(.012)*(uAmb+uSunC*.12),uCam,vP),vA*.9);}`,
        { tr: !0, dw: !1, side: THREE.DoubleSide },
      ),
    );
    wires.frustumCulled = !1;
    wires.renderOrder = 7;
    G.scene.add(wires);
  };
  /* ================= trees ================= */
  let tree, tshad;
  const TMAX = q0 > 1 ? 460 : 200,
    TD = 60;
  let nT = 0;
  const TR = [];
  const mkTree = () => {
    const P = [],
      N = [],
      U = [],
      I = [],
      R = RNG(41);
    const tube = (a, b, r0, r1, k = 6) => {
      const d = V3().subVectors(b, a),
        l = d.length();
      d.divideScalar(l);
      const x = Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0).cross(d).normalize(),
        z = V3().crossVectors(x, d).normalize();
      x.crossVectors(d, z);
      const o = P.length / 3;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i <= k; i++) {
          const t = (i / k) * TAU,
            n = V3().addScaledVector(x, Math.cos(t)).addScaledVector(z, Math.sin(t)),
            c = j ? b : a;
          P.push(c.x + n.x * (j ? r1 : r0), c.y + n.y * (j ? r1 : r0), c.z + n.z * (j ? r1 : r0));
          N.push(n.x, n.y, n.z);
          U.push(i / k, j * l, 0);
        }
      for (let i = 0; i < k; i++) I.push(o + i, o + i + 1, o + k + 1 + i, o + i + 1, o + k + 2 + i, o + k + 1 + i);
    };
    /* unit tree: 1 high, crown radius about .42; the ball of roots and earth hangs below ground */
    const tips = [];
    tube(V3(0, -0.02, 0), V3(0.008, 0.16, 0.006), 0.034, 0.024, 8);
    tube(V3(0.008, 0.16, 0.006), V3(-0.006, 0.34, 0.012), 0.024, 0.019, 7);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + R() * 0.5,
        y = 0.24 + 0.028 * i,
        l = 0.2 + 0.16 * R(),
        b = V3(-0.004, y, 0.01),
        e = V3(Math.cos(a) * l, y + 0.12 + 0.3 * R(), Math.sin(a) * l);
      const m = b.clone().lerp(e, 0.5);
      m.y -= 0.02;
      tube(b, m, 0.013, 0.009, 5);
      tube(m, e, 0.009, 0.004, 4);
      tips.push(e, m.clone().lerp(e, 0.5));
      for (let q = 0; q < 2; q++) {
        const f = e.clone().add(V3((R() - 0.5) * 0.2, 0.05 + R() * 0.12, (R() - 0.5) * 0.2));
        tube(e, f, 0.004, 0.002, 3);
        tips.push(f);
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + R() * 0.3,
        l = 0.09 + 0.1 * R();
      tube(
        V3(Math.cos(a) * 0.02, -0.012, Math.sin(a) * 0.02),
        V3(Math.cos(a) * l, -0.03 - 0.07 * R(), Math.sin(a) * l),
        0.011,
        0.002,
        4,
      );
    }
    {
      const o = P.length / 3,
        k = 12;
      P.push(0, -0.012, 0);
      N.push(0, 1, 0);
      U.push(0.5, 0, 2);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i <= k; i++) {
          const t = (i / k) * TAU,
            r = [0.13, 0.115, 0.04][j] * (0.85 + 0.3 * hashI(i % k, j, 3)),
            y = [-0.012, -0.05, -0.085][j];
          P.push(Math.cos(t) * r, y, Math.sin(t) * r);
          const n = V3(Math.cos(t), -0.4 * j, Math.sin(t)).normalize();
          N.push(n.x, n.y, n.z);
          U.push(i / k, j, 2);
        }
      for (let i = 0; i < k; i++) I.push(o, o + 2 + i, o + 1 + i);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < k; i++) {
          const p = o + 1 + j * (k + 1) + i;
          I.push(p, p + 1, p + k + 1, p + 1, p + k + 2, p + k + 1);
        }
    }
    const nl = q0 > 1 ? 460 : 270;
    for (let i = 0; i < nl; i++) {
      const t = tips[(R() * tips.length) | 0],
        c = V3(t.x + (R() - 0.5) * 0.23, t.y + (R() - 0.5) * 0.19, t.z + (R() - 0.5) * 0.23);
      if (c.y < 0.26) c.y = 0.26 + R() * 0.1;
      const o = P.length / 3,
        s = 0.045 + 0.042 * R(),
        ax = V3(R() - 0.5, R() - 0.2, R() - 0.5).normalize(),
        u = V3(R() - 0.5, R() - 0.5, R() - 0.5)
          .cross(ax)
          .normalize(),
        v = V3().crossVectors(ax, u),
        out = c
          .clone()
          .sub(V3(0, 0.45, 0))
          .normalize();
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        P.push(c.x + (u.x * a + v.x * b) * s, c.y + (u.y * a + v.y * b) * s, c.z + (u.z * a + v.z * b) * s);
        N.push(out.x, out.y, out.z);
        U.push(a, b, 3 + R() * 0.9);
      }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3));
    g.setIndex(I);
    for (const k of ['iP', 'iQ', 'iC'])
      g.setAttribute(
        k,
        new THREE.InstancedBufferAttribute(new Float32Array(TMAX * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
    g.instanceCount = 0;
    tree = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec3 aU;attribute vec4 iP,iQ,iC;varying vec3 vU;varying float vH2;flat varying vec4 vI;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
   void main(){vec3 p=position*vec3(iC.x*1.9,iP.w,iC.x*1.9),n=normal;if(aU.z<.5){p.xz=position.xz*iP.w;}vU=aU;vI=iC;vH2=position.y;float a=iC.y*6.28,c=cos(a),s=sin(a);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);
    float sw=smoothstep(.15,1.,position.y)*iP.w*.019*(1.+iC.z*3.)*(.65+.55*sin(uT*.37+iP.x*.017+iP.z*.011));/* gusts wander over the town; every spray of leaves trembles by itself */if(aU.z>2.5){float fz=aU.z*61.;p+=iP.w*.0042*(1.+.8*sin(uT*.37+iP.x*.017+iP.z*.011))*vec3(sin(uT*4.1+fz)*aU.x,sin(uT*5.3+fz*1.7),cos(uT*3.7+fz*1.3)*aU.y);}p.xz+=sw*vec2(sin(uT*1.1+iP.x*.3)+.4*sin(uT*2.7+position.x*9.),cos(uT*.9+iP.z*.3)+.4*sin(uT*3.1+position.z*9.));if(uWv.z>0.){float h=max(p.y,0.),gu=.62+.3*sin(uT*1.9+iP.x*.021+iP.z*.013)+.16*sin(uT*7.3+iP.x);vec2 bd=uWv.xy*uWv.z*h*h/(iP.w+4.)*.62*gu+vec2(sin(uT*13.+position.x*17.+position.y*5.),cos(uT*11.+position.z*15.))*uWv.z*sw*9.;p.xz+=bd;p.y-=length(bd)*.28;}if(aU.z>2.9&&iC.w>.001&&fract(aU.z*7.3)<iC.w){gl_Position=vec4(2.,2.,2.,1.);return;}
    vP=iP.xyz+rq(p,iQ);vN=rq(n,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        City.shaders.VCOM +
          Surfaces.mat +
          `varying vec3 vU;varying float vH2;flat varying vec4 vI;
   void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),a;float ao=1.,tr=0.;float px=max(length(fwidth(vU.xy)),1e-3);
    if(vU.z<.5){a=mix(vec3(.13,.1,.075),vec3(.25,.21,.17),vn(vec2(vU.x*14.,vU.y*22.)))*(.7+.5*vn(vec2(vU.x*40.,vU.y*7.)));
#ifdef TK_MAT
     {vec3 kc,kn=scan(4.,vec2(vU.x*1.2+vI.y*3.,-vP.y),1.2,length(fwidth(vP)),kc);a=vec3(.17,.14,.112)*(.8+.4*vI.y)*kc;vec3 Tn=normalize(vec3(-n.z,0.,n.x)+1e-5);n=normalize(n+(Tn*kn.x+vec3(0.,1.,0.)*kn.y)*1.3);}
#endif
     ao=.45+.55*smoothstep(.5,.1,vH2);}
    else if(vU.z<2.5){a=mix(vec3(.1,.065,.04),vec3(.2,.14,.09),vn(vP.xz*6.+vP.y*5.));if(!gl_FrontFacing)n=-n;}
    else{/* a spray of leaves on every card; edge-on cards would only smear */{vec3 cn=cross(dFdx(vP),dFdy(vP));float gz=abs(dot(normalize(cn+1e-9),V));if(gz<.3+.12*fract(vU.z*5.7))discard;}vec2 q=vU.xy*2.2,c=floor(q);float cov=0.,sh=0.,sd=fract(vU.z)*40.;for(int j=uZ;j<9;j++){vec2 o=vec2(float(j%3)-1.,float(j/3)-1.),k=c+o;vec2 r=h2(k+sd);vec2 d=q-k-r;float an=h1(k+sd+5.)*6.28;d=vec2(cos(an)*d.x-sin(an)*d.y,sin(an)*d.x+cos(an)*d.y);float l=length(d*vec2(1.,2.1))-.5;float e=1.-smoothstep(-px*2.,px*2.,l);if(e>cov){cov=e;sh=h1(k+sd+9.);}}
     cov*=smoothstep(1.02,.86,length(vU.xy));if(cov<mix(.5,.32,smoothstep(.2,.8,px)))discard;float r=vI.y;vec3 g=r>1.5?mix(vec3(.5,.25,.32),vec3(.74,.53,.58),sh):r<.55?mix(vec3(.05,.085,.022),vec3(.1,.135,.035),sh):r<.8?mix(vec3(.075,.1,.03),vec3(.14,.16,.045),sh):r<.93?mix(vec3(.03,.06,.028),vec3(.06,.095,.04),sh):mix(vec3(.22,.1,.02),vec3(.33,.19,.04),sh);a=g*1.25;ao=mix(.38,1.,smoothstep(.3,.95,vH2))*(.75+.25*sh);n=normalize(n+(vec3(sh,h1(c+sd),fract(sh*7.))-.5)*.9);tr=1.;}
    a*=1.-.9*burnt(vP);float sv=sunVis(vP,vec3(0.,1.,0.));vec3 c=litv(a,vP,n,ao*skyAO(vP,vec3(0.,1.,0.)),sv);c+=tr*a*vec3(1.1,1.2,.45)*uSunC*sv*(.12+.3*pow(max(dot(V,uSun),0.),3.))*.35;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide },
      ),
    );
    tree.frustumCulled = !1;
    G.scene.add(tree);
    tshad = City.treeShade(tree);
  };
  /* ================= people: folk.js draws them; this table is also read by the umbrellas and the soft shadows ================= */
  let folk;
  const FMAX = q0 > 1 ? 420 : 200;
  const mkFolk = () => {
    const g = new THREE.InstancedBufferGeometry();
    /* iP: feet, seed. iQ: attitude. iB: head turn, head pitch, 0 stands .. 1 lies (over .25: no umbrella), dust */
    for (const k of ['iP', 'iQ', 'iB'])
      g.setAttribute(
        k,
        new THREE.InstancedBufferAttribute(new Float32Array(FMAX * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
    g.instanceCount = 0;
    folk = { geometry: g };
    Str.folk = folk;
    Fk.init(FMAX);
  };
  Str.init = () => {
    if (!RP) return;
    SM = new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide });
    SM.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    SM.customProgramCacheKey = () => 'sh2';
    pg();
    mkWires();
    mkTree();
    mkFolk();
  };
  /* ================= what stands near the camera ================= */
  let NP = [],
    PT = [],
    TN = [],
    cx = 1e9,
    cz = 1e9,
    bz = [];
  const M4 = new THREE.Matrix4(),
    Q1 = new THREE.Quaternion(),
    Y = V3(0, 1, 0),
    S1 = V3(1, 1, 1),
    P1 = V3();
  const nearPlans = (x, z, R) => {
    const o = [],
      i0 = Math.floor((x - SX) / SC),
      j0 = Math.floor((z - SX) / SC);
    for (let j = -1; j < 2; j++)
      for (let i = -1; i < 2; i++) {
        const a = i0 + i,
          b = j0 + j;
        if (a < 0 || b < 0 || a >= SN || b >= SN) continue;
        const k = b * SN + a,
          sx = City.seeds[k * 4],
          sz = City.seeds[k * 4 + 1];
        if (Math.hypot(sx - x, sz - z) > R + 760) continue;
        if (!plans.has(k)) {
          if (!Str.now) {
            if (!City.plan(a, b)) continue;
            JP ??= { key: k, g: planG(a, b) };
            Str.late = 1;
            continue;
          }
        }
        const P = plan(a, b);
        if (P) o.push(P);
      }
    return o;
  };
  /* District paths are built once. The visibility sample stride stays
     exactly as before; reject a path only when its sampled bounds are far away. */
  const pathBounds = new WeakMap();
  const pathNear = (p, x, z, R) => {
    let b = pathBounds.get(p);
    if (!b) {
      b = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.p.length; i += 3) {
        const q = p.p[i];
        b[0] = Math.min(b[0], q[0]);
        b[1] = Math.min(b[1], q[1]);
        b[2] = Math.max(b[2], q[0]);
        b[3] = Math.max(b[3], q[1]);
      }
      pathBounds.set(p, b);
    }
    const far = R + 1e-7;
    if (b[0] - x > far || b[1] - z > far || x - b[2] > far || z - b[3] > far) return false;
    for (let i = 0; i < p.p.length; i += 3)
      if (Math.hypot(p.p[i][0] - x, p.p[i][1] - z) < R) return true;
    return false;
  };
  const gather = (x, z) => {
    cx = x;
    cz = z;
    Str.late = 0;
    const L = nearPlans(x, z, RO);
    NP.length = 0;
    PT.length = 0;
    const R2 = RO * RO;
    bz = [];
    for (const P of L) {
      for (const o of P.props) {
        const dx = o.x - x,
          dz = o.z - z;
        if (dx * dx + dz * dz < R2 && !GONE.has(uk(o))) NP.push(o);
      }
      for (const w of P.wires)
        if ((w[0].x - x) ** 2 + (w[0].z - z) ** 2 < R2 && !GONE.has(uk(w[0])) && !GONE.has(uk(w[1]))) bz.push(w);
      for (const p of P.paths) if (pathNear(p, x, z, RP + 60)) PT.push(p);
    }
    /* trees: those of the parks and gardens, and those along the avenues */
    TN.length = 0;
    const treeRange = 1024 * 0.72 + RT0,
      treeWide = treeRange + 1e-7;
    for (const t of City.trees) {
      const dx = t.cx - x, dz = t.cz - z;
      /* A distant chunk cannot contain any of the original circle's
         candidates; retain the exact hypot test for the boundary. */
      if (Math.abs(dx) > treeWide || Math.abs(dz) > treeWide || Math.hypot(dx, dz) > treeRange) continue;
      const A = t.m.geometry.attributes.iA.array,
        S = t.m.geometry.attributes.iS.array;
      for (let i = 0; i < t.n; i++) {
        const o = i * 4;
        if (A[o + 2] <= 0) continue;
        const d = (A[o] - x) ** 2 + (A[o + 1] - z) ** 2;
        if (d < RT0 * RT0) TN.push([A[o], A[o + 1], A[o + 2] * 1.16, A[o + 3], S[i], d, t, i]);
      }
    }
    for (const P of L)
      P.trees.forEach((t, i) => {
        if (t[5]) return;
        const d = (t[0] - x) ** 2 + (t[1] - z) ** 2;
        if (d < RT0 * RT0) TN.push([t[0], t[1], t[2], t[3], t[4], d, P, i]);
      });
    TN.sort((a, b) => a[5] - b[5]);
    let R = RT0;
    if (TN.length > TMAX - TD) {
      R = Math.sqrt(TN[TMAX - TD][5]);
      TN.length = TMAX - TD;
    }
    G.u.uTr.value.set(x, z, TN.length ? R - 0.01 : -1, 0);
    place();
  };
  const place = () => {
    const c = {};
    for (const k in TK) c[k] = 0;
    for (const o of NP) {
      const K = TK[o.k];
      if (!K || c[o.k] >= K.n - 30 || GONE.has(uk(o))) continue;
      Q1.setFromAxisAngle(Y, -o.a + Math.PI / 2);
      M4.compose(P1.set(o.x, GY + 0.02, o.z), Q1, S1);
      K.m.setMatrixAt(c[o.k]++, M4);
    }
    for (const k in TK) {
      TK[k].c = c[k];
      TK[k].dirty = 1;
    }
    let w = 0;
    const A = wires.geometry.attributes.wA,
      B = wires.geometry.attributes.wB;
    for (const [a, b] of bz) {
      if (w >= WMAX || GONE.has(uk(a)) || GONE.has(uk(b))) continue;
      A.setXYZW(w, a.x, GY + 8.3, a.z, 0);
      B.setXYZW(w, b.x, GY + 8.3, b.z, 0);
      w++;
    }
    wires.geometry.instanceCount = w;
    A.needsUpdate = B.needsUpdate = !0;
    nT = 0;
    const g = tree.geometry.attributes;
    for (const t of TN) {
      if (t[6].cut?.has(t[7])) continue;
      g.iP.setXYZW(nT, t[0], City.ground(t[0], t[1]) || GY, t[1], t[2]);
      g.iQ.setXYZW(nT, 0, 0, 0, 1);
      g.iC.setXYZW(nT, t[3], t[4], 0, 0);
      nT++;
    }
    Str.td = 1;
  };
  /* ================= breaking: poles, lamps and trees topple about their foot ================= */
  const TOP = []; /* {k,x,y,z,h,ax,az,th,w,vx,vy,vz,...} */
  const topple = (k, x, z, h, dx, dz, sp, o) => {
    if (TOP.length > 90) TOP.shift();
    const l = Math.hypot(dx, dz) || 1;
    TOP.push({
      k,
      x,
      y: City.ground(x, z) || GY,
      z,
      h,
      dx: dx / l,
      dz: dz / l,
      th: 0.03,
      w: clamp((sp / h) * 1.3, 0.25, 5),
      vx: 0,
      vy: 0,
      vz: 0,
      up: 0,
      t: 0,
      yaw: 0,
      ...o,
    });
  };
  const cutTree = (t) => {
    const s = t[6];
    Str.ct ??= [];
    if (s.m) {
      (s.cut ??= new Set()).add(t[7]);
      const a = s.m.geometry.attributes.iA;
      a.array[t[7] * 4 + 2] *= -1;
      a.needsUpdate = !0;
      Str.ct.push([a, t[7] * 4 + 2]);
    } else {
      (s.cut ??= new Set()).add(t[7]);
      s.trees[t[7]][5] = 1;
    }
  };
  const mw = V3();
  const hitProps = (p, r, sp, dir) => {
    let q = 0;
    for (const o of NP) {
      const dx = o.x - p.x,
        dz = o.z - p.z;
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
      const d = Math.hypot(dx, dz);
      if (d > r || GONE.has(uk(o))) continue;
      const k = 1 - d / r,
        s = sp * (0.35 + 0.65 * k),
        ux = dir ? dir.x * 0.7 + (dx / (d || 1)) * 0.4 : dx / (d || 1),
        uz = dir ? dir.z * 0.7 + (dz / (d || 1)) * 0.4 : dz / (d || 1);
      GONE.add(uk(o));
      q = 1;
      if (o.k === 'pole' || o.k === 'lamp' || o.k === 'sig') {
        topple(o.k, o.x, o.z, TK[o.k].h, ux + rn() * 0.4, uz + rn() * 0.4, s * 0.5, {
          yaw: -o.a + Math.PI / 2,
          vx: k > 0.6 ? ux * s * 0.3 : 0,
          vz: k > 0.6 ? uz * s * 0.3 : 0,
          vy: k > 0.6 ? s * 0.08 : 0,
          up: k > 0.6 ? 1 : 0,
        });
        if (Math.random() < 0.6)
          for (let i = 0; i < 10; i++)
            Fx.emit({
              p: { x: o.x, y: GY + 7.5, z: o.z },
              v: V3(rn() * 9, rn() * 6 + 2, rn() * 9),
              s: 0.05,
              type: 2,
              life: 0.4 + Math.random() * 0.7,
              a: 1.3,
              c: [0.7, 0.85, 1],
              drag: 0.5,
            });
      } else
        Sh.add(
          'p_' + o.k,
          { x: o.x, y: GY + 0.6, z: o.z },
          {
            x: ux * s * (0.4 + Math.random() * 0.5) + rn() * 3,
            y: 1 + Math.random() * s * 0.22,
            z: uz * s * (0.4 + Math.random() * 0.5) + rn() * 3,
          },
          { s: 1, w: 5 },
        );
    }
    for (const t of TN) {
      const dx = t[0] - p.x,
        dz = t[1] - p.z;
      if (Math.abs(dx) > r || Math.abs(dz) > r || t[6].cut?.has(t[7])) continue;
      const d = Math.hypot(dx, dz);
      if (d > r) continue;
      const k = 1 - d / r;
      if (k < 0.16 && !dir) continue;
      const s = sp * (0.35 + 0.65 * k),
        ux = dir ? dir.x * 0.75 + (dx / (d || 1)) * 0.35 : dx / (d || 1),
        uz = dir ? dir.z * 0.75 + (dz / (d || 1)) * 0.35 : dz / (d || 1);
      cutTree(t);
      q = 1;
      const up = k > 0.42 || dir ? 1 : 0;
      topple('tree', t[0], t[1], t[2], ux + rn() * 0.3, uz + rn() * 0.3, s * 0.42, {
        r: t[3],
        sd: t[4],
        up,
        lf: clamp(k * 0.75, 0.1, 0.7),
        vx: up ? ux * s * (0.22 + 0.2 * Math.random()) : 0,
        vz: up ? uz * s * (0.22 + 0.2 * Math.random()) : 0,
        vy: up ? 1 + s * 0.1 : 0,
        tree: t,
      });
      /* earth and leaves */ for (let i = 0; i < (up ? 7 : 2); i++)
        Sh.add(
          'soil',
          { x: t[0] + rn() * 1.4, y: (City.ground(t[0], t[1]) || GY) + 0.3, z: t[1] + rn() * 1.4 },
          { x: ux * s * 0.2 + rn() * 5, y: 2 + Math.random() * 4, z: uz * s * 0.2 + rn() * 5 },
          { s: 0.5 + Math.random() * 1.1, w: 6 },
        );
      for (let i = 0; i < 14; i++)
        Sh.add(
          'leaf',
          { x: t[0] + rn() * t[3] * 1.6, y: (City.ground(t[0], t[1]) || GY) + t[2] * (0.45 + Math.random() * 0.5), z: t[1] + rn() * t[3] * 1.6 },
          { x: ux * s * 0.4 + rn() * 5, y: rn() * 4 + 2, z: uz * s * 0.4 + rn() * 5 },
          { s: 0.7 + Math.random() * 0.7, w: 12, c: LC[t[4] < 0.93 ? (Math.random() * 3) | 0 : 3] },
        );
    }
    if (q) {
      Str.pl = 1;
    }
    return q;
  };
  const LC = ['#4b6a1f', '#5f7d2a', '#3b5a24', '#b5721c'].map(COL);
  const stepTop = (dt) => {
    for (const o of TOP) {
      if (o.done) continue;
      o.t += dt;
      const lim = Math.PI / 2 - 0.02;
      if (o.up) {
        /* torn out by the roots: flies, turns, lands on its side */ o.vy -= 9.81 * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.z += o.vz * dt;
        o.th += o.w * dt;
        const g = Math.max(Sh.floor(o.x, o.z), Bd.pile(o.x, o.z)) + (o.k === 'tree' ? 0.35 : 0.12);
        if (g < 0 && o.y < -1) {
          o.vy = Math.max(o.vy, -0.8);
          o.vx *= 0.97;
          o.vz *= 0.97;
          if (o.y < -4) o.done = 1;
        } else if (o.y < g) {
          o.y = g;
          if (o.vy < -3) Snd.at('thud', V3(o.x, o.y, o.z), G.cam.position, 0.25, 0.9);
          o.vy = o.vy < -2 ? -o.vy * 0.18 : 0;
          const k = Math.exp(-dt * 3.2);
          o.vx *= k;
          o.vz *= k;
          /* the crown pulls it over */ const a = o.th % (Math.PI * 2);
          if (a < lim) {
            o.w += (9.81 / o.h) * Math.sin(Math.max(a, 0.05)) * 1.3 * dt * 2;
          } else {
            o.w *= Math.exp(-dt * 7);
            o.th += (lim - a) * Math.min(1, dt * 4);
          }
          if (a >= lim - 0.1 && Math.hypot(o.vx, o.vz) < 0.3 && Math.abs(o.w) < 0.2) o.rest = (o.rest || 0) + dt;
          if (o.rest > 1) o.done = 1;
        }
        const h = City.hit(o.x, o.y + 0.5, o.z);
        if (h) {
          o.x -= o.vx * dt * 1.5;
          o.z -= o.vz * dt * 1.5;
          o.vx *= -0.2;
          o.vz *= -0.2;
        }
      } else {
        o.w += (9.81 / o.h) * 1.5 * Math.sin(o.th) * dt;
        o.th += o.w * dt;
        const tx = o.x + o.dx * Math.sin(o.th) * o.h * 0.92,
          ty = o.y + Math.cos(o.th) * o.h * 0.92,
          tz = o.z + o.dz * Math.sin(o.th) * o.h * 0.92;
        if (o.th > 0.25 && City.hit(tx, ty, tz)) {
          o.w *= -0.12;
          o.th -= 0.02;
          if (Math.abs(o.w) < 0.25) o.done = 1;
        }
        if (o.th > lim) {
          o.th = lim;
          Snd.at(
            o.k === 'tree' ? 'crunch' : 'thud',
            V3(tx, GY + 1, tz),
            G.cam.position,
            0.35,
            0.8 + Math.random() * 0.3,
          );
          if (o.k === 'tree')
            for (let i = 0; i < 16; i++)
              Sh.add(
                'leaf',
                {
                  x: o.x + o.dx * o.h * (0.4 + Math.random() * 0.6) + rn() * 2,
                  y: GY + 1,
                  z: o.z + o.dz * o.h * (0.4 + Math.random() * 0.6) + rn() * 2,
                },
                { x: rn() * 8, y: 1 + Math.random() * 4, z: rn() * 8 },
                { s: 0.8, w: 12, c: LC[(Math.random() * 3) | 0] },
              );
          o.w *= -0.16;
          if (Math.abs(o.w) < 0.2) o.done = 1;
        }
      }
    }
  };
  const drawTop = () => {
    const n = {};
    for (const k in TK) n[k] = TK[k].c || 0;
    let t = nT;
    const g = tree.geometry.attributes;
    for (const o of TOP) {
      mw.set(o.dz, 0, -o.dx);
      Q1.setFromAxisAngle(mw, o.th);
      if (o.k === 'tree') {
        if (t >= TMAX) continue;
        g.iP.setXYZW(t, o.x, o.y, o.z, o.h);
        g.iQ.setXYZW(t, Q1.x, Q1.y, Q1.z, Q1.w);
        g.iC.setXYZW(t, o.r, o.sd, o.done ? 0 : 1, o.lf);
        t++;
      } else {
        const K = TK[o.k];
        if (n[o.k] >= K.n) continue;
        const q = Q2.setFromAxisAngle(Y, o.yaw);
        Q1.multiply(q);
        M4.compose(P1.set(o.x, o.y, o.z), Q1, S1);
        K.m.setMatrixAt(n[o.k]++, M4);
        K.dirty = 1;
      }
    }
    tshad.geometry.instanceCount = tree.geometry.instanceCount = t;
    if (Str.td || TOP.length)
      for (const k of ['iP', 'iQ', 'iC']) {
        g[k]._updateRange.count = Math.max(1, t) * 4;
        g[k].needsUpdate = !0;
      }
    Str.td = 0;
    for (const k in TK) {
      const K = TK[k];
      K.m.count = n[k];
      if (K.dirty) {
        K.m.instanceMatrix._updateRange.count = Math.max(1, n[k]) * 16;
        K.m.instanceMatrix.needsUpdate = !0;
        K.dirty = 0;
      }
    }
  };
  const Q2 = new THREE.Quaternion();
  /* ================= people: a stream along every pavement until something happens ================= */
  let FT = 0,
    crashed = 0,
    NF = 0;
  const SG = 21,
    PD = 19,
    LB = [];
  const along = (p, s) => {
    let a = 0,
      b = p.s.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      p.s[m] <= s ? (a = m) : (b = m);
    }
    const f = (s - p.s[a]) / (p.s[b] - p.s[a] || 1),
      A = p.p[a],
      B = p.p[b];
    return [mix(A[0], B[0], f), mix(A[1], B[1], f), B[0] - A[0], B[1] - A[1]];
  };
  /* people on the grass: some stroll along a path of their own, others stand together under the trees */
  const GC = new Map(),
    GS = 27;
  const lawn = (i, j) => {
    const k = i * 8192 + j;
    let o = GC.get(k);
    if (o !== undefined) return o;
    const h = hs(i * 1.7, j * 2.3),
      x = (i + 0.2 + 0.6 * hs(i, j + 3)) * GS,
      z = (j + 0.2 + 0.6 * hs(j, i + 9)) * GS,
      ok = (X, Z) => (City.cls(X, Z) === 2 && !Vs.clear(X, Z, -12)) || Bc.on(X, Z);
    o = null;
    if (h < 0.5 && (ok(x, z) || (h < 0.42 && Tw.inside(x, z, -5)?.k === 'park'))) {
      const a = hs(i + 5, j) * TAU,
        l = 9 + 12 * hs(j, i),
        c = Math.cos(a) * l,
        e = Math.sin(a) * l,
        w = h < 0.24 && ok(x - c, z - e) && ok(x + c, z + e);
      o = {
        id: k,
        w,
        h,
        d: 1,
        p: [
          [x - c, z - e],
          [x + c, z + e],
        ],
        s: [0, 2 * l],
      };
    }
    if (GC.size > 6000) GC.clear();
    GC.set(k, o);
    return o;
  };
  const green = (x, z, R, fn) => {
    const lim = mix(0.5, 0.17, G.u.uNt.value);
    for (let i = Math.floor((x - R) / GS); i <= (x + R) / GS; i++)
      for (let j = Math.floor((z - R) / GS); j <= (z + R) / GS; j++) {
        const o = lawn(i, j);
        if (!o || o.h > lim) continue;
        const L = o.s[1],
          m = along(o, L / 2);
        if (Math.hypot(m[0] - x, m[1] - z) > R) continue;
        if (o.w) {
          /* up and down, one or two side by side */
          const v = 0.8 + 0.4 * hs(o.id, 2),
            t = FT * v + 40 * hs(o.id, 4),
            f = t % (2 * L),
            d = f < L ? 1 : -1,
            q = along(o, d > 0 ? f : 2 * L - f),
            l = Math.hypot(q[2], q[3]) || 1,
            n = hs(o.id, 6) < 0.45 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const X = q[0] - (q[3] / l) * k * 0.75,
              Z = q[1] + (q[2] / l) * k * 0.75;
            fn(X, Z, (q[2] / l) * d, (q[3] / l) * d, v, hs(o.id, 13 + k), t + k * 0.4, o, d > 0 ? f : 2 * L - f, d, Math.hypot(X - x, Z - z));
          }
        } else {
          const n = 1 + Math.floor(hs(o.id, 8) * 4),
            a0 = hs(o.id, 9) * TAU;
          for (let k = 0; k < n; k++) {
            const a = a0 + (k / n) * TAU,
              r = n > 1 ? 0.55 + n * 0.12 : 0,
              X = m[0] + Math.cos(a) * r,
              Z = m[1] + Math.sin(a) * r,
              u = hs(o.id, 20 + k);
            fn(X, Z, -Math.cos(a), -Math.sin(a), 1.2, hs(o.id, 30 + k), 0, o, L / 2, k & 1 ? -1 : 1, Math.hypot(X - x, Z - z), n > 1 ? (u < 0.6 ? 'talk' : u < 0.8 ? 'cross' : 'pocket') : u < 0.5 ? 'read' : u < 0.7 ? 'call' : 'still');
          }
        }
      }
  };
  /* every walker within R of a point */
  /* who has been struck is not in the street any more (by his number) */
  const OUT = new Set();
  const each = (x, z, R, fn0) => {
    const fn = OUT.size ? (...a) => void (OUT.has(a[5]) || fn0(...a)) : fn0;
    green(x, z, R, fn);
    for (const p of PT) {
      const L = p.s.at(-1);
      if (L < 16) continue;
      for (const d of [1, -1]) {
        const id = p.id + (d > 0 ? 0 : 331),
          v0 = 1.05 + 0.45 * hs(id, 1),
          n0 = Math.floor((-FT * v0) / PD) - 1,
          n1 = Math.floor((L - FT * v0) / PD) + 1;
        for (let c = n0; c <= n1; c++) {
          if (hs(c, id) > p.d) continue;
          const t = c * PD + hs(c, id + 7) * 13 + FT * v0;
          if (t < 0 || t > L) continue;
          const s = d > 0 ? t : L - t,
            q = along(p, s),
            dd = Math.hypot(q[0] - x, q[1] - z);
          if (dd > R) continue;
          const l = Math.hypot(q[2], q[3]) || 1;
          fn(
            q[0] - (q[3] / l) * 0.35 * d,
            q[1] + (q[2] / l) * 0.35 * d,
            (q[2] / l) * d,
            (q[3] / l) * d,
            v0,
            hs(c, id + 13),
            t,
            p,
            s,
            d,
            dd,
          );
        }
      }
      /* and some who stand about at the edge: with a telephone, waiting, two or three talking */
      if (p.o)
        for (let c = 0; c * SG < L - 8; c++) {
          const h = hs(c * 3.7, p.id + 91);
          if (h > 0.36) continue;
          const s = 4 + c * SG + hs(c, p.id + 5) * (SG - 6),
            q = along(p, Math.min(s, L)),
            dd = Math.hypot(q[0] - x, q[1] - z);
          if (dd > R) continue;
          const l = Math.hypot(q[2], q[3]) || 1,
            ux = q[2] / l,
            uz = q[3] / l,
            nx = -uz * p.o,
            nz = ux * p.o,
            k = h < 0.17 ? 2 + (h < 0.05) : 1;
          for (let i = 0; i < k; i++) {
            const sd = hs(c * 1.3 + i * 17.7, p.id + 23),
              a = hs(c + i * 9.1, p.id + 41),
              ou = 0.62 + (i === 2 ? 0.62 : 0.12 * a),
              al = k === 1 ? 0 : i === 2 ? 0 : (i ? 1 : -1) * (0.42 + 0.06 * a);
            /* talkers look at the middle, others at the road or along the street */
            let fx = -nx + ux * (a - 0.5) * 2.4,
              fz = -nz + uz * (a - 0.5) * 2.4;
            if (k > 1) {
              fx = -ux * al * 2 + nx * ((k === 3 ? 0.25 : 0.05) - (i === 2 ? 0.62 : 0)) * 2;
              fz = -uz * al * 2 + nz * ((k === 3 ? 0.25 : 0.05) - (i === 2 ? 0.62 : 0)) * 2;
            }
            const f = Math.hypot(fx, fz) || 1;
            fn(
              q[0] + nx * ou + ux * al,
              q[1] + nz * ou + uz * al,
              fx / f,
              fz / f,
              1.2,
              sd,
              0,
              p,
              s,
              i & 1 ? -1 : 1,
              dd,
              k > 1 ? (a < 0.62 ? 'talk' : a < 0.8 ? 'cross' : 'pocket') : a < 0.36 ? 'read' : a < 0.5 ? 'call' : a < 0.75 ? 'pocket' : a < 0.85 ? 'cross' : 'still',
            );
          }
        }
    }
  };
  /* those a little further off are knocked over, get up, or sit and wait for somebody to help them up */
  const HURT = [
      ['没事', '吓了一跳', '一身灰', '马上站起来'],
      ['坐着缓一缓', '等人来扶', '有点晕', '等救护员'],
    ],
    HURTE = [
      ['Unhurt', 'Startled', 'Covered in dust', 'Getting up'],
      ['Catching breath', 'Waiting for a hand', 'A bit dizzy', 'Waiting for the medics'],
    ];
  const YA = V3(0, 1, 0),
    qy = new THREE.Quaternion(),
    sv = V3(),
    sp3 = V3();
  /* struck: from here on he is a dummy with weight. k: how hard, 0..1.5: so many joints give */
  const fling = (x, y, z, yaw, sd, v, k) => {
    OUT.add(sd);
    const [c1, c2] = Fk.wear(sd);
    sp3.set(x, y + 0.93, z);
    const d = Du.add(sp3, qy.setFromAxisAngle(YA, yaw + Math.PI), v, { up: 1, c1, c2, k: 2 + 5 * k, w: 5 + 6 * k, br: clamp((k - 0.2) * 0.8, 0, 0.85) });
    if (d && k > 0.3 && Math.hypot(x - G.cam.position.x, z - G.cam.position.z) < 160) {
      sp3.y += 0.25;
      Gt.burst('dark', sp3, sv.copy(v).multiplyScalar(0.5), 16, 6, { r: 0.35, s: 0.4 });
      Gt.burst('bar', sp3, sv, 5, 5, { r: 0.3, s: 0.2 });
      Fx.emit({ p: sp3.clone(), v: sv.clone(), s: 0.9, gs: 2.6, type: 0, life: 0.9, a: 0.3, c: [0.62, 0.55, 0.42], drag: 2 });
    }
  };
  /* a blow in the street, from whoever deals it: gathered here, worked out once a picture. v: which way it takes them, else away from p */
  const BLOW = [];
  Str.strike = (p, R, k = 1, v = null) => {
    if (!RP || S.wreck || p.y > GY + R + 2) return;
    const c = G.cam.position;
    if (Math.hypot(p.x - c.x, p.z - c.z) > RP + R) return;
    if (BLOW.length < 24) BLOW.push([p.x, p.y, p.z, R, k, v && v.clone()]);
  };
  const blows = () => {
    const c = G.cam.position;
    let n = 0,
      far = 0;
    const one = (x, z, dx, dz, sd) => {
      for (const b of BLOW) {
        const ex = x - b[0],
          ey = GY + 0.9 - b[1],
          ez = z - b[2],
          l = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (l > b[3]) continue;
        if (n++ > 26) return (far = 1);
        const q = b[4] * (1.15 - l / b[3]),
          s = b[5] ? 0 : (4 + 24 * q) / (l || 1);
        mw.set(ex * s + rn() * 4, 3 + 9 * q * Math.random() + Math.max(0, ey * s * 0.4), ez * s + rn() * 4);
        if (b[5]) mw.addScaledVector(b[5], 0.7 + 0.6 * Math.random()).add(sv.set(ex, 0, ez).multiplyScalar((9 * b[4]) / (l || 1)));
        fling(x, GY + 0.02, z, Math.atan2(dx, dz), sd, mw.clone(), q);
        return 1;
      }
      return 0;
    };
    if (crashed) {
      for (const f of Str.F) if (f.st !== 6 && one(f.x, f.z, Math.sin(f.yaw), Math.cos(f.yaw), f.sd)) f.st = 6;
    } else each(c.x, c.z, RP, (x, z, dx, dz, v, sd) => void one(x, z, dx, dz, sd));
    void far;
    /* the others run */
    let m = null;
    for (const b of BLOW) if (b[4] > 0.45 && (!m || b[4] > m[4])) m = b;
    BLOW.length = 0;
    if (m) fear(m[0], m[2]);
  };
  const fear = (x, z) => {
    const c = G.cam.position;
    if (!crashed) {
      crashed = Str.fr = 1;
      Str.o = V3(x, GY, z);
      Str.fo = c.clone();
      collect(c.x, c.z);
      for (const f of Str.F) f.wt *= 0.45;
    } else if (Str.fr && Math.hypot(x - Str.o.x, z - Str.o.z) > 40) {
      Str.o.set(x, GY, z);
      for (const f of Str.F) if (f.st === 1 && Math.hypot(f.x - x, f.z - z) < 115) (f.st = 2), (f.t = 0);
    }
  };
  /* he is somewhere else by now: there they go about their business */
  const ease = () => {
    if (!Str.fr) return;
    const c = G.cam.position;
    if (!S.wreck && Math.hypot(c.x - Str.fo.x, c.z - Str.fo.z) < 130) return;
    Str.fr = crashed = 0;
    Str.F.length = 0;
  };
  const wake = () => {
    if (crashed) return;
    crashed = 1;
    const i = S.impact?.pt || S.pos;
    Str.o = V3(i.x, GY, i.z);
    collect(i.x, i.z);
  };
  const collect = (x, z) => {
    /* the crowd near the crash becomes individuals */ const have = Str.F.length;
    if (Math.hypot(x - cx, z - cz) > 70) {
      Str.now = 1;
      gather(x, z);
      Str.now = 0;
    }
    const L = [];
    each(x, z, RP, (...a) => L.push(a));
    L.sort((a, b) => a[10] - b[10]);
    L.length = Math.min(L.length, Math.max(0, FMAX - have));
    for (const [X, Z, dx, dz, v, sd, ph, p, s, d, dd, sl] of L)
      Str.F.push({
        x: X,
        y: GY,
        z: Z,
        yaw: Math.atan2(dx, dz),
        v,
        sd,
        ph: ph / Fk.stride(sd, 1),
        st: 0,
        g: sl ? 0 : 1,
        sl,
        arm: sl || Str.way(sd),
        aw: 1,
        cr: 0,
        lm: 0,
        ht: 0,
        hp: 0,
        du: 0,
        p,
        s,
        d,
        t: 0,
        wt: dd / 340 + 0.25 + Math.random() * 1.1,
        q: new THREE.Quaternion(),
        vx: 0,
        vy: 0,
        vz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        inj: -1,
        fy: undefined,
        lp: undefined,
        ii: undefined,
        lq: undefined,
        lk: undefined,
        free: undefined,
        say: undefined,
        dirT: undefined,
      });
  };
  const down = (f, vx, vy, vz, lv) => {
    /* right in the way of the wreck or of a blast */
    if (lv > 1) {
      if (f.st !== 6 && !OUT.has(f.sd)) {
        const s = Math.hypot(vx, vy, vz);
        fling(f.x, f.y, f.z, f.yaw, f.sd, sv.set(vx * 1.5, vy + 2, vz * 1.5).clone(), clamp(s / 26, 0.3, 1.3));
      }
      f.st = 6;
      return;
    }
    if (f.st === 6 || f.st === 3 || (f.inj >= lv && f.st === 4)) return;
    const l = Math.hypot(vx, vz) || 1,
      v = Math.min(l, 4.5),
      /* pushed from behind he falls on his hands, from the front on his back */
      bk = Math.sin(f.yaw) * vx + Math.cos(f.yaw) * vz < 0;
    f.st = 3;
    f.t = 0;
    f.vx = (vx / l) * v;
    f.vz = (vz / l) * v;
    f.fy = Math.atan2(bk ? -vx : vx, bk ? -vz : vz);
    if (!f.lm) f.lp = (bk ? 'lieB' : 'lieF') + (Math.random() < 0.5 ? 1 : 2);
    f.g = 0;
    f.cr = 0;
    f.arm = 0;
    f.inj = Math.max(f.inj, lv);
    f.du = Math.max(f.du, 0.25 + Math.random() * 0.6);
    f.ii = (Math.random() * 9) | 0;
  };
  /* the highest piece of the wreck, looked up once a picture and not once for everybody who stares at it */
  let tyT = -1,
    tyV = GY;
  const topY = () => {
    if (tyT !== G.t) {
      tyT = G.t;
      tyV = GY;
      for (const b of Wr.B) if (b.on && b.p.y > tyV) tyV = b.p.y;
    }
    return tyV;
  };
  const stepF = (f, dt) => {
    f.t += dt;
    const o = Str.o,
      dx = f.x - o.x,
      dz = f.z - o.z,
      D = Math.hypot(dx, dz) || 1;
    if (f.st === 6) return;
    const x0 = f.x,
      z0 = f.z;
    if (f.st === 0) {
      if (!f.sl) {
        f.s += f.v * f.d * dt;
        walkOn(f, f.v, dt);
      }
      if (f.t > f.wt) {
        f.st = D < 115 ? 2 : 1;
        f.t = 0;
        f.say = Math.random();
        if (f.st === 1) f.g = 0;
      }
    } else if (f.st === 1) {
      /* stops, turns to it, looks up, some film it, some cover their mouth */ const h = Math.max(
        6,
        (S.wreck ? topY() : GY) - GY - 1.6,
      );
      face(f, -dx, -dz, dt, 4);
      f.g += (0 - f.g) * Math.min(1, dt * 6);
      f.hp += (-clamp(Math.atan2(h, D), 0, 0.75) - f.hp) * Math.min(1, dt * 3);
      if (f.t > 0.7) gest(f, f.say < 0.3 ? 'film' : f.say < 0.48 ? 'shade' : f.say < 0.6 ? 'mouth' : f.say < 0.7 ? 'point' : f.say < 0.76 ? 'head' : 0, dt);
      else gest(f, 0, dt);
      if ((D < 150 && f.t > 1.6 + f.say * 2) || f.t > 9 + f.say * 14) {
        f.st = D < 230 ? 2 : 5;
        f.t = 0;
      }
    } else if (f.st === 2) {
      /* runs along the street, away from it */ gest(f, D < 60 ? 'cover' : 0, dt);
      f.hp *= Math.exp(-dt * 6);
      f.ht *= Math.exp(-dt * 6);
      if (f.dirT === undefined || f.t > f.dirT) {
        f.dirT = f.t + 2;
        const a = along(f.p, clamp(f.s + 4, 0, f.p.s.at(-1))),
          b = along(f.p, clamp(f.s - 4, 0, f.p.s.at(-1)));
        f.d = Math.hypot(a[0] - o.x, a[1] - o.z) > Math.hypot(b[0] - o.x, b[1] - o.z) ? 1 : -1;
      }
      const L = f.p.s.at(-1),
        end = f.d > 0 ? f.s > L - 1 : f.s < 1;
      if (f.free) face(f, dx, dz, dt, 5);
      f.g += ((end ? 0 : 2) - f.g) * Math.min(1, dt * 4);
      if (end) {
        f.cr += ((D < 170 ? 1 : 0) - f.cr) * Math.min(1, dt * 3);
        gest(f, D < 170 ? 'cover' : 0, dt);
        if (f.t > 14) f.cr *= Math.exp(-dt);
      } else {
        f.s += f.d * (3.6 + f.sd * 1.4) * dt;
        walkOn(f, 4, dt);
      }
      if (D > 330) {
        f.st = 5;
        f.t = 0;
      }
    } else if (f.st === 5) {
      gest(f, 0, dt);
      f.hp *= Math.exp(-dt * 3);
      f.cr *= Math.exp(-dt * 3);
      f.g += (1 - f.g) * Math.min(1, dt * 3);
      f.s += f.d * f.v * dt;
      if (f.s < 0 || f.s > f.p.s.at(-1)) {
        f.d = -f.d;
        f.s = clamp(f.s, 0, f.p.s.at(-1));
      }
      walkOn(f, f.v, dt);
    } else if (f.st === 3) {
      /* goes down: knees first, slides a little, lies there */ const k = Math.exp(-dt * 2.6);
      f.vx *= k;
      f.vz *= k;
      const nx = f.x + f.vx * dt,
        nz = f.z + f.vz * dt;
      if (!City.hit(nx, f.y + 0.6, nz)) {
        f.x = nx;
        f.z = nz;
      } else f.vx = f.vz = 0;
      face(f, Math.sin(f.fy), Math.cos(f.fy), dt, 6);
      f.lm = Math.min(1, f.lm + dt * 1.75);
      f.hp *= k;
      f.ht *= k;
      const g = Math.max(Sh.floor(f.x, f.z), Bd.pile(f.x, f.z));
      if (g < 0) f.st = 6; /* over the edge of the quay: not shown */
      else f.y = Math.max(GY, g);
      if (f.lm >= 1 && f.t > 1) {
        f.st = 4;
        f.t = 0;
      }
    } else if (f.st === 8) {
      /* crew: jogs to its place, then works */ const ex = f.tx - f.x,
        ez = f.tz - f.z,
        D = Math.hypot(ex, ez);
      f.lm = 0;
      if (D > 0.5 && f.t < 16) {
        f.rd = 0;
        const v = Math.min(3.3, D * 2);
        face(f, ex, ez, dt, 8);
        f.g += ((D > 3 ? 1.7 : 1) - f.g) * Math.min(1, dt * 4);
        const nx = f.x + (ex / D) * v * dt,
          nz = f.z + (ez / D) * v * dt;
        if (!City.hit(nx, GY + 1, nz)) {
          f.x = nx;
          f.z = nz;
        } else f.t = 99;
        gest(f, 0, dt);
        f.lm *= Math.exp(-dt * 6);
        if (f.lm < 0.02) f.lm = 0;
      } else {
        f.rd = 1;
        face(f, f.lx - f.x, f.lz - f.z, dt, 5);
        f.g += (0 - f.g) * Math.min(1, dt * 6);
        /* the medic kneels by him, the firemen hold the hose, the policeman waves people on */
        f.lp = f.kn ? 'kneel' : 'hose';
        if (f.kn || f.kd === 2) f.lm += (1 - f.lm) * Math.min(1, dt * 3);
        else gest(f, f.kd === 4 && fr(f.sd * 9.1) < 0.6 ? 'wave' : f.kd === 4 ? 'point' : 0, dt);
      }
      f.y = Math.max(GY, Bd.pile(f.x, f.z));
    } else if (f.st === 4) {
      /* the lightly shaken get up again, the others sit up and wait for a hand */
      f.y = Math.max(GY, Bd.pile(f.x, f.z));
      if (f.lp[0] === 'l') {
        f.lm = 1;
        if (f.t > 1.2 + f.sd * 3) {
          f.lq = f.lp;
          f.lp = f.inj === 0 ? 'four' : 'sit';
          f.lk = 0;
        }
      } else if (f.lk < 1) f.lk = Math.min(1, f.lk + dt * 1.1);
      else if (f.inj === 0 || f.up) {
        f.lm = Math.max(0, f.lm - dt * 0.75);
        if (f.lm <= 0) {
          f.st = 1;
          f.t = 2;
          f.cr = 0;
          f.free = 1;
          f.lp = f.lq = 0;
        }
      } else if (f.md) {
        /* a medic is with him: after a while he can stand */
        f.mt = (f.mt || 0) + dt;
        if (f.mt > 24 + f.sd * 14) f.up = 1;
      }
    }
    /* steps as long as the way he made */
    const sl = Math.hypot(f.x - x0, f.z - z0);
    if (sl < 1) f.ph += sl / Fk.stride(f.sd, f.g);
    f.q.setFromAxisAngle(Y, f.yaw);
    if (f.st !== 3 && f.st !== 4 && !f.free) f.y = GY;
    /* the wreck itself ploughs through */ if (Wr.on && f.st !== 6)
      for (const b of Wr.B) {
        if (!b.on || b.rest > 1) continue;
        const r = Math.max(b.x[0], b.x[1], b.x[2]) + 2,
          ex = f.x - b.p.x,
          ey = f.y + 0.9 - b.p.y,
          ez = f.z - b.p.z;
        if (Math.abs(ex) > r || Math.abs(ez) > r || Math.abs(ey) > r) continue;
        mw.set(ex, ey, ez).applyQuaternion(Q2.copy(b.q).invert());
        if (Math.abs(mw.x) > b.x[0] + 0.7 || Math.abs(mw.y) > b.x[1] + 0.9 || Math.abs(mw.z) > b.x[2] + 1.2) continue;
        const v = b.v.length();
        if (v < 3) continue;
        down(f, b.v.x * 0.35 + rn() * 4, 2 + Math.min(3, v * 0.05), b.v.z * 0.35 + rn() * 4, 2);
        break;
      }
  };
  /* one gesture fades before the next begins */
  const gest = (f, k, dt) => {
    if (f.arm !== k) {
      f.aw = (f.aw || 0) - dt * 3.5;
      if (f.aw <= 0 || !f.arm) {
        f.arm = k;
        f.aw = 0;
      }
    } else f.aw = k ? Math.min(1, (f.aw || 0) + dt * 2.8) : 0;
  };
  /* on the way: some read their telephone, some talk into it */
  Str.way = (sd) => {
    const r = (sd * 43.7) % 1;
    return sd >= 2 ? 0 : r < 0.09 ? 'read' : r < 0.15 ? 'call' : 0;
  };
  const face = (f, dx, dz, dt, k) => {
    let a = Math.atan2(dx, dz) - f.yaw;
    a = ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    f.yaw += a * Math.min(1, dt * k);
  };
  const walkOn = (f, v, dt) => {
    if (f.free) {
      f.x += Math.sin(f.yaw) * v * dt;
      f.z += Math.cos(f.yaw) * v * dt;
      if (City.hit(f.x + Math.sin(f.yaw) * 0.6, GY + 1, f.z + Math.cos(f.yaw) * 0.6) || Sh.floor(f.x, f.z) < 0) {
        f.yaw += dt * 5;
      }
      return;
    }
    f.s = clamp(f.s, 0, f.p.s.at(-1));
    const q = along(f.p, f.s),
      l = Math.hypot(q[2], q[3]) || 1,
      dx = (q[2] / l) * f.d,
      dz = (q[3] / l) * f.d;
    const tx = q[0] - dz * 0.35,
      tz = q[1] + dx * 0.35;
    f.x += (tx - f.x) * Math.min(1, dt * 6);
    f.z += (tz - f.z) * Math.min(1, dt * 6);
    face(f, dx, dz, dt, 7);
    const pl = Bd.pile(f.x, f.z);
    if (pl > GY + 1.2) {
      f.s -= f.d * v * dt * 1.6;
      f.d = -f.d;
    }
  };
  /* kd 2 fire, 3 ambulance, 4 police: the seed also tells the shader which uniform */
  Str.crew = (x, z, yaw, kd, tx, tz, lx, lz, kn) => {
    if (!RP) return null;
    wake();
    const q = Math.random();
    const f = {
      x,
      y: GY,
      z,
      yaw,
      v: 1.2,
      sd: kd + q,
      ph: 0,
      aw: 0,
      st: 8,
      g: 1,
      arm: 0,
      cr: 0,
      lm: 0,
      ht: 0,
      hp: 0,
      du: 0,
      t: 0,
      wt: 0,
      q: new THREE.Quaternion(),
      vx: 0,
      vy: 0,
      vz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      inj: -1,
      free: 1,
      kd,
      tx,
      tz,
      lx,
      lz,
      kn,
      rd: 0,
      d: 1,
      s: 0,
    };
    if (Str.F.length >= FMAX - 4) Str.F.splice(Str.F.findIndex((o) => o.st === 5 || o.st === 2) >>> 0, 1);
    Str.F.push(f);
    return f;
  };
  G.folk = {
    blast(p, r, pw) {
      if (!RP) return;
      if (p.y < GY + r * 1.1) hitProps(p, r * 1.25 + 6, pw * 0.8);
      if (!S.wreck) return Str.strike(p, r * 1.5 + 2, clamp(pw / 24, 0.3, 1.4));
      wake();
      for (const f of Str.F) {
        const dx = f.x - p.x,
          dy = f.y + 1 - p.y,
          dz = f.z - p.z,
          d = Math.hypot(dx, dy, dz),
          R = r * 2.4 + 10;
        if (d > R) continue;
        const k = (1 - d / R) ** 1.3,
          s = pw * k * 0.42,
          h = Math.hypot(dx, dz) || 1;
        if (s < 1.6) continue;
        down(f, (dx / h) * s + rn(), 1 + s * 0.16, (dz / h) * s + rn(), s > 13 ? 2 : s > 5.5 ? 1 : 0);
      }
    },
    thud(p, v, m, r) {
      if (!RP || v < 4 || m < 60) return;
      if (p.y < (City.ground(p.x, p.z) || GY) + 6 && m > 300) hitProps(p, r + 1.1, v * 0.5);
      for (const f of Str.F) {
        if (Math.abs(f.x - p.x) > r + 1.4 || Math.abs(f.z - p.z) > r + 1.4 || Math.abs(p.y - f.y) > 3) continue;
        const d = Math.hypot(f.x - p.x, f.z - p.z);
        if (d > r + 0.7) continue;
        const h = d || 1;
        down(
          f,
          ((f.x - p.x) / h) * (2 + v * 0.12),
          1.2,
          ((f.z - p.z) / h) * (2 + v * 0.12),
          m > 1500 ? 2 : m > 350 ? 1 : 0,
        );
      }
    },
  };
  /* ================= every frame ================= */
  let sw = 0,
    rr = 1e9;
  const HS = new Uint16Array(128);
  Str.step = (dt) => {
    if (!RP) return;
    const c = G.cam.position,
      on = c.y < GY + 420 || S.wreck;
    if (!on) {
      if (folk.geometry.instanceCount || Str.n) {
        folk.geometry.instanceCount = 0;
        Fk.begin();
        Fk.end();
        Str.nf = 0;
        Str.n = 0;
        tshad.geometry.instanceCount = tree.geometry.instanceCount = 0;
        wires.geometry.instanceCount = 0;
        for (const k in TK) TK[k].m.count = 0;
        G.u.uTr.value.z = -1;
        cx = 1e9;
      }
      return;
    }
    Str.n = 1;
    ease();
    if (BLOW.length) blows();
    if (!crashed) FT += dt;
    /* how fast the eye moves: whoever rushes past at 300 m/s does not miss the bicycles, and need not have them laid out anew in every picture */
    if (dt > 0) {
      const v = Math.min(900, Math.hypot(c.x - (Str.lx ?? c.x), c.z - (Str.lz ?? c.z)) / dt);
      Str.v = (Str.v || 0) + (v - (Str.v || 0)) * Math.min(1, dt * 6);
      Str.lx = c.x;
      Str.lz = c.z;
    }
    let got = 0;
    if (JP) {
      const t = performance.now();
      while (JP && performance.now() - t < 1) {
        const q = JP.g.next();
        if (q.done) {
          planned(JP.key, q.value);
          JP = null;
          got = 1;
        }
      }
    }
    if (Math.hypot(c.x - cx, c.z - cz) > (Str.v > 60 ? clamp(Str.v * 0.3, 26, 110) : 26) || (Str.late && (got || !JP))) gather(c.x, c.z);
    if (Str.pl) {
      Str.pl = 0;
      place();
    }
    if (S.wreck && Wr.on) {
      wake();
      Wr.focus(mw);
      if (Math.hypot(mw.x - Str.o.x, mw.z - Str.o.z) > 150 && Str.F.length < FMAX - 60 && mw.y < GY + 120) {
        Str.o.set(mw.x, GY, mw.z);
        collect(mw.x, mw.z);
      }
      sw -= dt;
      if (sw < 0) {
        sw = 0.05;
        for (const b of Wr.B)
          if (b.on && b.rest < 1 && b.p.y < GY + 16 && b.v.lengthSq() > 30) {
            const l = b.v.length();
            hitProps(b.p, Math.max(b.x[0], b.x[2]) * 0.7 + 1.6, l * 0.8, mw.copy(b.v).divideScalar(l).clone());
          }
      }
    }
    if (crashed) for (const f of Str.F) stepF(f, dt);
    stepTop(dt);
    drawTop();
    /* under the heaviest load the walkers are written every other picture: at their pace nobody sees it */
    if (G.phys > 9 && Str.nf && (Str.od = !Str.od)) return void (Str.tm = (Str.tm || 0) + dt);
    /* write the crowd */ const g = folk.geometry.attributes,
      tm = (Str.tm = (Str.tm || 0) + dt),
      e = G.cam.matrixWorld.elements,
      zf = Math.tan((G.cam.fov * Math.PI) / 360) / 0.466, /* a long lens brings them nearer */
      wet = Str.umb?.();
    let n = 0,
      cnt = 0;
    HS.fill(0);
    const ap = S.alive && Jet.root.visible ? S.pos : null;
    Fk.begin();
    const put = (x, y, z, q, sd, ph, gt, arm, aw, cr, hy, hp, lm, lp, du) => {
      const dx = x - c.x,
        dy = y + 0.9 - c.y,
        dz = z - c.z,
        d = Math.hypot(dx, dy, dz);
      /* behind the camera, or too small to be seen */
      if (d > 14 && dx * e[8] + dy * e[9] + dz * e[10] > 0) return;
      if (d * zf > 420) return;
      /* more people than places: the nearest are drawn */
      cnt++;
      HS[Math.min(127, (d / 4) | 0)]++;
      if (n >= FMAX || d > rr) return;
      let um = wet && fr(sd * 37.7) <= 0.86 && lm < 0.1 && cr < 0.3 && gt < 1.4 && (!arm || arm === 'pocket' || arm === 'cross' || arm === 'still');
      if (um) {
        arm = 'umb';
        aw = 1;
      }
      const o = n++ * 4;
      let a = g.iP.array;
      a[o] = x;
      a[o + 1] = y;
      a[o + 2] = z;
      a[o + 3] = sd;
      a = g.iQ.array;
      a[o] = q.x;
      a[o + 1] = q.y;
      a[o + 2] = q.z;
      a[o + 3] = q.w;
      a = g.iB.array;
      a[o] = hy;
      a[o + 1] = hp;
      a[o + 2] = um ? 0 : Math.max(0.3, lm);
      a[o + 3] = du;
      Fk.put(x, y, z, q, sd, ph, gt, arm, aw, cr, hy, hp, lm, lp, du, d * zf, tm);
    };
    const crowd = () => {
     if (crashed)
      for (const f of Str.F) {
        if (f.st !== 6 && Math.hypot(f.x - c.x, f.z - c.z) < 460)
          put(f.x, f.y, f.z, f.q, f.sd, f.ph, f.g, f.arm, f.aw, f.cr, f.ht, f.hp, f.lm, f, f.du);
      }
    else
      each(c.x, c.z, RP, (X, Z, dx, dz, v, sd, t, p, s, d, dd, sl) => {
        const yaw = Math.atan2(dx, dz);
        let hy = 0,
          hp = 0;
        if (ap) {
          const ex = ap.x - X,
            ez = ap.z - Z,
            ey = ap.y - GY - 1.6,
            D = Math.hypot(ex, ez);
          if (D < 520 && ey < 430) {
            let a = Math.atan2(ex, ez) - yaw;
            a = ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            /* fades in with the distance and towards his back, so that no head jumps */
            const k = clamp((520 - D) / 60, 0, 1) * clamp((2.3 - Math.abs(a)) / 0.5, 0, 1);
            hy = clamp(a, -1.15, 1.15) * k;
            hp = -clamp(Math.atan2(ey, D), 0, 0.85) * k;
          }
        }
        /* right overhead: they duck */ let ck = 0;
        if (ap && S.V > 60 && ap.y < GY + 115) {
          const D2 = (ap.x - X) ** 2 + (ap.z - Z) ** 2;
          if (D2 < 32000) ck = clamp(1.5 - Math.sqrt(D2) / 120, 0, 1) * ((sd * 7) % 1 < 0.7 ? 1 : 0.3);
        }
        Q1.setFromAxisAngle(Y, yaw);
        const a0 = sl || Str.way(sd),
          up = Math.max(Math.abs(hy), -hp) > 0.25; /* a jumbo between the houses: the telephone can wait */
        put(
          X,
          GY + 0.02,
          Z,
          Q1,
          sd,
          t / Fk.stride(sd, 1),
          sl ? 0 : 1 - ck,
          ck > 0.05 ? 'cover' : up && a0 !== 'pocket' ? 0 : a0,
          ck > 0.05 ? Math.min(1, ck * 1.6) : 1,
          ck * 0.7,
          hy * (1 - ck),
          hp * (1 - ck),
          0,
          0,
          0,
        );
      });
    };
    crowd();
    const full = n >= FMAX;
    if (cnt > FMAX) {
      let k = 0,
        q = 0;
      while (k < 127 && q + HS[k] <= FMAX) q += HS[k++];
      rr = k * 4;
    } else rr = 1e9;
    if (full) {
      /* the camera has jumped: once more with the right distance */
      n = cnt = 0;
      Fk.begin();
      crowd();
    }
    Fk.end();
    folk.geometry.instanceCount = n;
    Str.nf = n;
    if (n)
      for (const k of ['iP', 'iQ', 'iB']) {
        g[k]._updateRange.count = n * 4;
        g[k].needsUpdate = !0;
      }
    labels(c);
  };
  /* the soft shadows under people, trees and poles are drawn by the traffic code */
  Cars.more = (sh) => {
    if (!RP || !Str.n) return;
    const c = G.cam.position,
      A = folk.geometry.attributes.iP.array,
      B = folk.geometry.attributes.iB.array;
    for (let i = 0; i < Str.nf; i++) {
      const o = i * 4;
      if (Math.hypot(A[o] - c.x, A[o + 2] - c.z) < 170)
        sh(
          A[o],
          Math.max(GY, A[o + 1] - 0.1),
          A[o + 2],
          0,
          B[o + 2] > 0.5 ? 0.3 : 1.6,
          0.2 + B[o + 2] * 0.35,
          0.16 + B[o + 2] * 0.35,
        );
    }
  };
  /* short notes about who was hurt, only for those close to the camera */
  const labels = (c) => {
    const box = document.getElementById('hurt');
    if (!box) return;
    const show = crashed && S.wreck && !Str.nl;
    while (LB.length < 7) {
      const d = document.createElement('div');
      box.append(d);
      LB.push(d);
    }
    let k = 0;
    if (show) {
      const zh = document.documentElement.lang[0] === 'z',
        L = [];
      for (const f of Str.F) {
        if (f.inj < 0 || f.inj > 1 || (f.st !== 4 && f.st !== 1)) continue;
        const d = Math.hypot(f.x - c.x, f.y - c.y, f.z - c.z);
        if (d < 95) L.push([d, f]);
      }
      L.sort((a, b) => a[0] - b[0]);
      for (const [, f] of L) {
        if (k >= 7) break;
        P1.set(f.x, f.y + (f.st === 4 && f.lp && f.lp[0] === 'l' ? 0.7 : f.st === 4 ? 1.25 : 2), f.z).project(G.cam);
        if (P1.z > 1 || Math.abs(P1.x) > 0.95 || Math.abs(P1.y) > 0.9) continue;
        const d = LB[k++],
          T = (zh ? HURT : HURTE)[f.inj],
          s = T[f.ii % T.length];
        if (d.textContent !== s) d.textContent = s;
        d.className = 'h' + f.inj;
        d.style.transform = `translate(${((P1.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-P1.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
        d.hidden = !1;
      }
    }
    for (; k < LB.length; k++) LB[k].hidden = !0;
  };
  Str.near = () => TN;
  Str.count = () => Str.F.filter((f) => f.inj >= 0).length;
  Str.reset = () => {
    Str.F.length = 0;
    TOP.length = 0;
    crashed = Str.fr = 0;
    OUT.clear();
    BLOW.length = 0;
    GONE.clear();
    for (const t of City.trees) t.cut = null;
    for (const [a, i] of Str.ct || []) {
      a.array[i] = Math.abs(a.array[i]);
      a.needsUpdate = !0;
    }
    Str.ct = [];
    for (const P of plans.values()) {
      if (P.cut) {
        P.cut = null;
        for (const t of P.trees) t.length = 5;
      }
    }
    cx = 1e9;
    for (const d of LB) d.hidden = !0;
  };
  Str.regs = () => {
    if (!RP) return;
    const m = new Wr.Mesh2(),
      g0 = (() => {
        const g = new THREE.IcosahedronGeometry(0.22, 0),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.7);
        g.computeVertexNormals();
        const c = [];
        for (let i = 0; i < p.count; i++) {
          const k = 0.8 + 0.4 * hashI(i, 3);
          c.push(0.13 * k, 0.085 * k, 0.05 * k);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
        return g;
      })();
    Sh.reg('soil', g0, SM, 220, { sh: 1, vt: 30, r: 0.12 });
    m.quad([-0.16, 0, -0.07], [0.16, 0, -0.07], [0.16, 0.02, 0.07], [-0.16, 0.02, 0.07], COL('#ffffff'));
    const g = m.flatGeo();
    Sh.reg('leaf', g, SM, q0 > 1 ? 900 : 350, { vt: 5, r: 0.03, flut: 1 });
  };
  Str.dbg = {
    plan,
    TN,
    NP,
    PT,
    TOP,
    each,
    gather: (x, z) => {
      Str.now = 1;
      gather(x, z);
      Str.now = 0;
    },
  };
}
