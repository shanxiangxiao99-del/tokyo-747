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
    SN = 40,
    SX = -17500,
    SC = 900;
  const plan = (i, j) => {
    const key = j * SN + i;
    let P = plans.get(key);
    if (P) return P;
    const g = City.plan(i, j);
    if (!g) return null;
    P = { paths: [], props: [], wires: [], trees: [] };
    plans.set(key, P);
    const { X, Z, r, bw, bd } = g,
      ok = (x, z) => {
        const c = City.cls(x, z);
        return c === 1 || c === 5;
      };
    if (Math.hypot(X + 1500, Z + 1000) > 15500) return P;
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
            z = Z + w[1],
            e = g.edge(w[0], w[1]);
          if (e > 15.5 && ok(x, z)) {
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
          } else cur = null;
        }
      }
      if (!vert && q % 2) return;
      let last = null;
      const lim = vert ? N * bd : M * bw;
      for (let t = -lim + 7; t <= lim; t += 27) {
        const w = vert ? g.warp(q * bw - 2.75, t) : g.warp(t, q * bd - 2.75),
          x = X + w[0],
          z = Z + w[1],
          e = g.edge(w[0], w[1]);
        if (e > 17 && ok(x, z)) {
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
        if (g.edge(w[0], w[1]) < 17 || !ok(x, z)) continue;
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
    for (let q = -M; q <= M; q++) line(!0, q);
    for (let q = -N; q <= N; q++) line(!1, q);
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
          else if (hs(key + i, e[2]) < 0.62)
            P.trees.push([x, z, 5.5 + hs(i, key) * 3.4, 2 + hs(i, key + 4) * 1.1, hs(i * 3.1, key)]);
          else if (hs(i, 7 + key) < 0.22) pr('vend', x + e[0] * -3.1, z + e[1] * -3.1, yaw);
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
  /* ================= geometry of the small things ================= */
  const TK = {},
    DYN = [],
    GONE = new Set(),
    uk = (o) => o.key * 20000 + o.id;
  const pg = () => {
    const mk = (f) => {
        const m = new Wr.Mesh2();
        f(m);
        const g = m.geo().toNonIndexed();
        g.computeVertexNormals();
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
    const nl = q0 > 1 ? 210 : 120;
    for (let i = 0; i < nl; i++) {
      const t = tips[(R() * tips.length) | 0],
        c = V3(t.x + (R() - 0.5) * 0.2, t.y + (R() - 0.5) * 0.16, t.z + (R() - 0.5) * 0.2);
      if (c.y < 0.26) c.y = 0.26 + R() * 0.1;
      const o = P.length / 3,
        s = 0.062 + 0.05 * R(),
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
    float sw=smoothstep(.15,1.,position.y)*iP.w*.012*(1.+iC.z*3.);p.xz+=sw*vec2(sin(uT*1.1+iP.x*.3)+.4*sin(uT*2.7+position.x*9.),cos(uT*.9+iP.z*.3)+.4*sin(uT*3.1+position.z*9.));if(aU.z>2.9&&iC.w>.001&&fract(aU.z*7.3)<iC.w){gl_Position=vec4(2.,2.,2.,1.);return;}
    vP=iP.xyz+rq(p,iQ);vN=rq(n,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        City.shaders.VCOM +
          `varying vec3 vU;varying float vH2;flat varying vec4 vI;
   void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),a;float ao=1.,tr=0.;float px=max(length(fwidth(vU.xy)),1e-3);
    if(vU.z<.5){a=mix(vec3(.13,.1,.075),vec3(.25,.21,.17),vn(vec2(vU.x*14.,vU.y*22.)))*(.7+.5*vn(vec2(vU.x*40.,vU.y*7.)));ao=.45+.55*smoothstep(.5,.1,vH2);}
    else if(vU.z<2.5){a=mix(vec3(.1,.065,.04),vec3(.2,.14,.09),vn(vP.xz*6.+vP.y*5.));if(!gl_FrontFacing)n=-n;}
    else{/* a spray of leaves on every card; edge-on cards would only smear */{vec3 cn=cross(dFdx(vP),dFdy(vP));float gz=abs(dot(normalize(cn+1e-9),V));if(gz<.3+.12*fract(vU.z*5.7))discard;}vec2 q=vU.xy*2.2,c=floor(q);float cov=0.,sh=0.,sd=fract(vU.z)*40.;for(int j=uZ;j<9;j++){vec2 o=vec2(float(j%3)-1.,float(j/3)-1.),k=c+o;vec2 r=h2(k+sd);vec2 d=q-k-r;float an=h1(k+sd+5.)*6.28;d=vec2(cos(an)*d.x-sin(an)*d.y,sin(an)*d.x+cos(an)*d.y);float l=length(d*vec2(1.,2.1))-.5;float e=1.-smoothstep(-px*2.,px*2.,l);if(e>cov){cov=e;sh=h1(k+sd+9.);}}
     cov*=smoothstep(1.02,.86,length(vU.xy));if(cov<mix(.5,.32,smoothstep(.2,.8,px)))discard;float r=vI.y;vec3 g=r<.55?mix(vec3(.05,.085,.022),vec3(.1,.135,.035),sh):r<.8?mix(vec3(.075,.1,.03),vec3(.14,.16,.045),sh):r<.93?mix(vec3(.03,.06,.028),vec3(.06,.095,.04),sh):mix(vec3(.22,.1,.02),vec3(.33,.19,.04),sh);a=g*1.25;ao=mix(.38,1.,smoothstep(.3,.95,vH2))*(.75+.25*sh);n=normalize(n+(vec3(sh,h1(c+sd),fract(sh*7.))-.5)*.9);tr=1.;}
    a*=1.-.9*burnt(vP);float sv=sunVis(vP,vec3(0.,1.,0.));vec3 c=litv(a,vP,n,ao*skyAO(vP,vec3(0.,1.,0.)),sv);c+=tr*a*vec3(1.1,1.2,.45)*uSunC*sv*(.12+.3*pow(max(dot(V,uSun),0.),3.))*.35;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide },
      ),
    );
    tree.frustumCulled = !1;
    G.scene.add(tree);
    tshad = City.treeShade(tree);
  };
  /* ================= people ================= */
  let folk;
  const FMAX = q0 > 1 ? 420 : 200;
  const mkFolk = () => {
    const P = [],
      J = [],
      K = [],
      I = []; /* J: joint kind (0 body 1 arm 2 leg 3 head), side, distal weight, proximal weight. K: material */
    const loft = (rings, n, kind, side, mat) => {
      const o = P.length / 3;
      for (const r of rings)
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * TAU,
            sx = Math.sin(a),
            cz = Math.cos(a);
          P.push(r[0] + sx * r[3], r[1], r[2] + cz * r[4]);
          J.push(kind, side, r[5] || 0, r[6] ?? 1);
          K.push(typeof mat === 'function' ? mat(r) : mat);
        }
      for (let j = 0; j < rings.length - 1; j++)
        for (let i = 0; i < n; i++) {
          const a = o + j * (n + 1) + i;
          I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
        }
      for (const [j, s] of [
        [0, 1],
        [rings.length - 1, -1],
      ]) {
        const c = P.length / 3,
          r = rings[j];
        P.push(r[0], r[1], r[2]);
        J.push(kind, side, r[5] || 0, r[6] ?? 1);
        K.push(typeof mat === 'function' ? mat(r) : mat);
        for (let i = 0; i < n; i++) {
          const a = o + j * (n + 1) + i;
          s > 0 ? I.push(c, a + 1, a) : I.push(c, a, a + 1);
        }
      }
    };
    /* x y z rx rz */
    loft(
      [
        [0, 0.86, 0, 0.145, 0.1],
        [0, 0.94, 0, 0.165, 0.112],
        [0, 1.0, 0, 0.158, 0.108],
      ],
      12,
      0,
      0,
      2,
    );
    loft(
      [
        [0, 0.96, 0, 0.166, 0.114],
        [0, 1.06, 0.004, 0.146, 0.1],
        [0, 1.16, 0.008, 0.15, 0.104],
        [0, 1.28, 0.012, 0.172, 0.112],
        [0, 1.38, 0.006, 0.182, 0.106],
        [0, 1.43, 0, 0.15, 0.088],
        [0, 1.462, -0.004, 0.075, 0.066],
      ],
      12,
      0,
      0,
      1,
    );
    loft(
      [
        [0, 1.44, -0.004, 0.052, 0.054],
        [0, 1.515, 0.008, 0.05, 0.052],
      ],
      8,
      3,
      0,
      0,
    );
    loft(
      [
        [0, 1.5, 0.02, 0.034, 0.04],
        [0, 1.525, 0.022, 0.056, 0.064],
        [0, 1.56, 0.018, 0.068, 0.082],
        [0, 1.6, 0.01, 0.075, 0.09],
        [0, 1.64, 0.004, 0.077, 0.092],
        [0, 1.68, 0, 0.071, 0.085],
        [0, 1.715, -0.004, 0.05, 0.06],
        [0, 1.735, -0.006, 0.016, 0.02],
      ],
      12,
      3,
      0,
      0,
    );
    /* hair: a cap, and a longer back that only some have */ loft(
      [
        [0, 1.585, -0.03, 0.082, 0.075],
        [0, 1.64, -0.012, 0.086, 0.092],
        [0, 1.69, -0.006, 0.08, 0.091],
        [0, 1.73, -0.008, 0.055, 0.063],
        [0, 1.752, -0.008, 0.015, 0.018],
      ],
      12,
      3,
      0,
      4,
    );
    loft(
      [
        [0, 1.42, -0.075, 0.075, 0.028],
        [0, 1.5, -0.068, 0.082, 0.036],
        [0, 1.6, -0.05, 0.084, 0.06],
        [0, 1.68, -0.03, 0.076, 0.06],
      ],
      10,
      3,
      0,
      5,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.198;
      loft(
        [
          [x - s * 0.022, 1.425, 0, 0.05, 0.056, 0, 0.35],
          [x, 1.39, 0, 0.056, 0.06, 0, 1],
          [x + s * 0.012, 1.28, 0, 0.048, 0.052, 0],
          [x + s * 0.018, 1.17, 0, 0.042, 0.046, 0.25],
          [x + s * 0.02, 1.13, 0, 0.041, 0.044, 0.6],
          [x + s * 0.02, 1.08, 0.002, 0.04, 0.042, 1],
          [x + s * 0.02, 0.98, 0.004, 0.034, 0.036, 1],
          [x + s * 0.02, 0.905, 0.006, 0.029, 0.031, 1],
        ],
        8,
        1,
        s,
        1,
      );
      loft(
        [
          [x + s * 0.02, 0.91, 0.006, 0.024, 0.029, 1],
          [x + s * 0.02, 0.87, 0.01, 0.024, 0.04, 1],
          [x + s * 0.018, 0.82, 0.016, 0.021, 0.042, 1],
          [x + s * 0.012, 0.765, 0.022, 0.014, 0.026, 1],
        ],
        7,
        1,
        s,
        0,
      );
      const h = s * 0.088;
      loft(
        [
          [h, 0.93, 0, 0.082, 0.098, 0, 0.3],
          [h, 0.87, 0, 0.084, 0.096, 0, 0.8],
          [h, 0.78, 0.002, 0.078, 0.088, 0],
          [h, 0.62, 0.004, 0.064, 0.074, 0],
          [h, 0.53, 0.004, 0.055, 0.064, 0.3],
          [h, 0.49, 0.004, 0.053, 0.06, 0.6],
          [h, 0.44, -0.002, 0.053, 0.062, 1],
          [h, 0.34, -0.01, 0.052, 0.062, 1],
          [h, 0.2, -0.004, 0.042, 0.05, 1],
          [h, 0.085, 0, 0.04, 0.048, 1],
        ],
        9,
        2,
        s,
        2,
      );
      loft(
        [
          [h, 0.1, -0.004, 0.038, 0.046, 1],
          [h, 0.07, 0.01, 0.044, 0.07, 1],
          [h, 0.035, 0.035, 0.048, 0.115, 1],
          [h, 0, 0.04, 0.047, 0.122, 1],
        ],
        9,
        2,
        s,
        3,
      );
    }
    /* skirt or long coat, shoulder bag, phone */ loft(
      [
        [0, 0.98, 0, 0.17, 0.12],
        [0, 0.84, 0, 0.2, 0.15],
        [0, 0.7, 0, 0.215, 0.165],
        [0, 0.56, 0, 0.225, 0.175],
      ],
      14,
      4,
      0,
      6,
    );
    {
      const b = (x, y, z, w, h, d, k, kind, side, wt) => {
        const o = P.length / 3;
        for (let i = 0; i < 8; i++) {
          P.push(x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2);
          J.push(kind, side, wt, 1);
          K.push(k);
        }
        for (const f of [
          [0, 2, 1, 1, 2, 3],
          [4, 5, 6, 5, 7, 6],
          [0, 1, 4, 1, 5, 4],
          [2, 6, 3, 3, 6, 7],
          [0, 4, 2, 2, 4, 6],
          [1, 3, 5, 3, 7, 5],
        ])
          I.push(...f.map((v) => v + o));
      };
      b(0.24, 0.92, 0.02, 0.1, 0.26, 0.32, 7, 0, 0, 0);
      b(0, 1.2, -0.17, 0.29, 0.42, 0.15, 8, 0, 0, 0);
      b(0.216, 0.78, 0.05, 0.012, 0.13, 0.07, 9, 1, 1, 1);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aJ', new THREE.Float32BufferAttribute(J, 4));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(K, 1));
    g.setIndex(I);
    g.computeVertexNormals();
    for (const k of ['iP', 'iQ', 'iA', 'iB'])
      g.setAttribute(
        k,
        new THREE.InstancedBufferAttribute(new Float32Array(FMAX * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
    g.instanceCount = 0;
    /* iP: feet, seed. iQ: attitude. iA: stride phase, gait 0 stand 1 walk 2 run, arms 0 swing 1 phone 2 shade eyes 3 over head 4 limp, crouch. iB: head turn, head pitch, limpness, dust */
    folk = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 aJ,iP,iQ,iA,iB;attribute float aM;varying vec3 vL;flat varying float vM,vSd,vDu;
   vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
   void rx(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.yz-=c;p.yz=vec2(k*p.y-s*p.z,s*p.y+k*p.z)+c;n.yz=vec2(k*n.y-s*n.z,s*n.y+k*n.z);}
   void rz(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.xy-=c;p.xy=vec2(k*p.x-s*p.y,s*p.x+k*p.y)+c;n.xy=vec2(k*n.x-s*n.y,s*n.x+k*n.y);}
   void ry(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.xz-=c;p.xz=vec2(k*p.x+s*p.z,-s*p.x+k*p.z)+c;n.xz=vec2(k*n.x+s*n.z,-s*n.x+k*n.z);}
   void main(){vec3 p=position,n=normal;vL=p;vM=aM;vSd=iP.w;vDu=iB.w;float sd=iP.w,fem=step(.5,fract(sd*7.31)),kid=step(.94,fract(sd*3.17));float ph=iA.x,g=iA.y,arm=iA.z,cr=iA.w,lm=iB.z,sg=aJ.y,mv=min(g,1.),run=clamp(g-1.,0.,1.);
    p.x*=mix(1.,.92,fem*step(1.05,p.y)*step(p.y,1.45));float side=ph+(sg>0.?0.:3.14159),A=mix(.44,.86,run)*mv;
    if(sd>=2.&&aM>3.5&&aM<4.5){p=(p-vec3(0.,1.6,0.))*vec3(1.17,1.12,1.2)+vec3(0.,1.612,0.);}
    if(aM>4.5&&aM<5.5&&fem*step(.35,fract(sd*17.7))<.5)p=vec3(0.,1.5,-.02);
    if(aM>5.5&&aM<6.5&&(fem<.5||fract(sd*5.3)>.42))p=vec3(0.,.9,0.);if(aM>6.5&&aM<7.5&&fract(sd*23.1)>.34)p=vec3(0.,1.,0.);if(aM>7.5&&aM<8.5&&fract(sd*29.7)>.2)p=vec3(0.,1.2,0.);if(aM>8.5&&(arm<.5||arm>1.5))p=vec3(.21,.8,.02);
    if(aJ.x>1.5&&aJ.x<2.5){float th=A*sin(side),kn=mix(.12,.5,run)*mv+mix(.95,1.55,run)*mv*pow(max(cos(side+.25),0.),1.5);th=mix(th,-1.75,cr);kn=mix(kn,2.25,cr);float r1=fract(sd*13.7+sg*.31),r2=fract(sd*31.1+sg*.17);th=mix(th,-(r1-.35)*1.5,lm);kn=mix(kn,r2*1.5,lm);rx(p,n,vec2(.49,.0),kn*aJ.z);rx(p,n,vec2(.91,0.),-th*aJ.w*-1.);rz(p,n,vec2(sg*.09,.91),lm*(r2-.3)*.5*sg*aJ.w);}
    else if(aJ.x>.5&&aJ.x<1.5){float sh=-A*.85*sin(side),el=mix(.22,1.5,run)*mix(.6,1.,mv),ab=.06;if(arm>.5&&arm<1.5){sh=1.05;el=1.45;ab=-.12;}else if(arm<2.5&&arm>1.5){if(sg>0.){sh=1.5;el=2.2;ab=.35;}}else if(arm<3.5&&arm>2.5){sh=2.5;el=1.9;ab=.25;}float r1=fract(sd*19.3+sg*.23),r2=fract(sd*37.9+sg*.41);sh=mix(sh,r1*2.6-.5,lm);el=mix(el,r2*1.6,lm);ab=mix(ab,.2+r2*1.1,lm);rx(p,n,vec2(1.13,0.),-el*aJ.z);rx(p,n,vec2(1.4,0.),-sh*aJ.w);rz(p,n,vec2(sg*.19,1.4),ab*sg*aJ.w);}
    if(aM>5.5&&aM<6.5)p.z+=A*.24*sin(ph)*smoothstep(.98,.56,position.y)*sign(position.z)*.6;
    if(aJ.x>2.5&&aJ.x<3.5){float f=smoothstep(1.45,1.53,position.y);rx(p,n,vec2(1.5,0.),iB.y*f);ry(p,n,vec2(0.,0.),iB.x*f);}
    float ub=smoothstep(.9,1.05,position.y)*(aJ.x<1.5||aJ.x>2.5?1.:0.);rx(p,n,vec2(.95,0.),(mix(.03,.2,run)*mv+cr*.55+lm*(fract(sd*41.)-.5)*.5)*ub);ry(p,n,vec2(0.),A*.12*sin(ph)*ub);
    p.y+=-cr*.42-.02*mv*(1.+run)*(1.-cos(ph*2.));float h=mix(mix(1.02,.94,fem),.66,kid)*(.96+.08*fract(sd*11.9));p*=h;
    vP=iP.xyz+rq(p,iQ);vN=rq(n,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        City.shaders.VCOM +
          `varying vec3 vL;flat varying float vM,vSd,vDu;
   void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),p=vL,a;float sd=vSd,fem=step(.5,fract(sd*7.31)),f1=fract(sd*53.3),f2=fract(sd*71.9),f3=fract(sd*97.1);if(dot(n,V)>.2)n=-n;vec3 skin=mix(vec3(.5,.31,.2),vec3(.72,.5,.37),fract(sd*61.7)),hair=f3<.72?vec3(.018,.014,.012):f3<.9?vec3(.07,.04,.022):vec3(.33,.32,.31);float ro=0.;
    vec3 top=f1<.18?vec3(.62,.62,.6):f1<.34?vec3(.03,.035,.045):f1<.46?vec3(.06,.09,.17):f1<.55?vec3(.33,.31,.28):f1<.63?vec3(.4,.07,.06):f1<.71?vec3(.14,.2,.15):f1<.79?vec3(.45,.33,.2):f1<.87?vec3(.25,.33,.44):f1<.94?vec3(.55,.42,.42):vec3(.5,.4,.1),bot=f2<.4?vec3(.03,.033,.045):f2<.65?vec3(.07,.1,.17):f2<.8?vec3(.3,.26,.2):f2<.92?vec3(.16,.16,.17):vec3(.42,.4,.37);bool suit=f3>.45&&f3<.72&&fem<.5;if(suit){top=bot*1.05;}
    if(vM<.5){a=skin;if(p.y>1.5){float fz=step(.0,p.z);/* face */float ey=smoothstep(.011,.007,length((vec2(abs(p.x)-.03,p.y-1.625))*vec2(.62,1.25)))*fz;float br=smoothstep(.006,.003,abs(p.y-1.645))*step(abs(abs(p.x)-.031),.017)*fz;float mo=smoothstep(.005,.002,abs(p.y-1.562))*step(abs(p.x),.02)*fz;a=mix(a,vec3(.015),ey);a=mix(a,hair*1.4,br*.8);a=mix(a,vec3(.42,.16,.13),mo*.8);a*=.88+.12*smoothstep(1.54,1.6,p.y);if(fract(sd*83.)<.3&&p.y<1.605&&p.y>1.53&&p.z>.03)a=vec3(.68);}}
    else if(vM<1.5){a=top;if(p.z>.05&&p.y>.97){if(suit){float vv=abs(p.x)-(p.y-1.17)*.22;if(p.y>1.17&&vv<0.)a=vec3(.62);if(p.y>1.12&&abs(p.x)<.014+.01*(1.44-p.y))a=f1<.5?vec3(.25,.03,.04):vec3(.05,.08,.2);}else if(f1>.3&&f1<.6&&abs(p.x)<.012)a*=.5;}if(!suit&&f1>.55&&f1<.7)a*=.7+.45*step(.5,fract(p.y*13.));a*=.88+.16*vn(p.xy*24.+sd*9.);}
    else if(vM<2.5){a=bot;if(fem>.5&&fract(sd*5.3)<=.42&&p.y<.6)a=mix(skin,vec3(.05),step(.5,f1)*.75);a*=.88+.16*vn(p.xy*19.+sd*5.);}
    else if(vM<3.5){a=f2<.55?vec3(.025):f2<.8?vec3(.55):vec3(.2,.1,.05);if(p.y<.018)a=vec3(.3);}else if(vM<5.5){a=hair*(.75+.5*vn(vec2(p.x*90.,p.y*9.)));ro=1.;}else if(vM<6.5)a=mix(bot,top,.35)*(.9+.12*step(.5,fract(atan(p.x,p.z)*5.)));else if(vM<7.5)a=f1<.5?vec3(.1,.055,.03):vec3(.03);else if(vM<8.5)a=f2<.5?vec3(.05,.06,.08):vec3(.3,.08,.06);else a=vec3(.02);
    if(sd>=2.){/* uniforms */vec3 u=sd<3.?vec3(.4,.29,.12):sd<4.?vec3(.36,.46,.56):vec3(.022,.032,.075),hl=sd<3.?vec3(.62,.6,.5):sd<4.?vec3(.66):vec3(.02,.03,.07);if(vM>.5&&vM<2.5){a=u*(.86+.2*vn(p.xy*21.+sd*9.));float st=max(step(abs(p.y-1.12),.022),max(step(abs(p.y-.34),.022),step(abs(p.y-1.34),.016)*step(abs(p.x),.2)));if(sd<4.)a=mix(a,sd<3.?vec3(.72,.72,.4):vec3(.7,.2,.05),st);else if(p.y>.98)a=mix(a,vec3(.5,.55,.08),step(.09,abs(p.x))*step(abs(p.x),.13)+step(abs(p.y-1.1),.02));}else if(vM>3.5&&vM<5.5){a=hl;ro=0.;}else if(vM>2.5&&vM<3.5)a=vec3(.02);}
    a=mix(a,vec3(.34,.32,.29),vDu*.72*(.55+.6*vn(p.xy*7.+sd*3.)));float ao=skyAO(vP,n)*mix(.55,1.,smoothstep(.0,1.,p.y)),sv=sunVis(vP,n);vec3 c=litv(a,vP,n,ao,sv);if(ro>.5)c+=uSunC*sv*.012*pow(max(dot(reflect(V,n),uSun),0.),18.);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide },
      ),
    );
    folk.frustumCulled = !1;
    G.scene.add(folk);
    Str.folk = folk;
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
    let made = 0;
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
          if (made >= 1 && !Str.now) {
            Str.late = 1;
            continue;
          }
          made++;
        }
        const P = plan(a, b);
        if (P) o.push(P);
      }
    return o;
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
      for (const p of P.paths) {
        let hit = 0;
        for (let i = 0; i < p.p.length && !hit; i += 3) if (Math.hypot(p.p[i][0] - x, p.p[i][1] - z) < RP + 60) hit = 1;
        if (hit) PT.push(p);
      }
    }
    /* trees: those of the parks and gardens, and those along the avenues */
    TN.length = 0;
    for (const t of City.trees) {
      if (Math.hypot(t.cx - x, t.cz - z) > 1024 * 0.72 + RT0) continue;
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
      g.iP.setXYZW(nT, t[0], GY, t[1], t[2]);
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
      y: GY,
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
          { x: t[0] + rn() * 1.4, y: GY + 0.3, z: t[1] + rn() * 1.4 },
          { x: ux * s * 0.2 + rn() * 5, y: 2 + Math.random() * 4, z: uz * s * 0.2 + rn() * 5 },
          { s: 0.5 + Math.random() * 1.1, w: 6 },
        );
      for (let i = 0; i < 14; i++)
        Sh.add(
          'leaf',
          { x: t[0] + rn() * t[3] * 1.6, y: GY + t[2] * (0.45 + Math.random() * 0.5), z: t[1] + rn() * t[3] * 1.6 },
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
  const PD = 19,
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
  /* every walker within R of a point */
  const each = (x, z, R, fn) => {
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
    }
  };
  const HURT = [
      ['擦伤', '膝盖擦伤', '手掌划伤', '扭伤脚踝'],
      ['左臂骨折', '小腿骨折', '肋骨骨折', '脑震荡', '肩膀脱臼'],
      ['重伤，需要急救', '多处骨折，需要急救', '内伤，需要急救'],
    ],
    HURTE = [
      ['Scrapes', 'Grazed knee', 'Cut hand', 'Sprained ankle'],
      ['Broken arm', 'Broken leg', 'Broken ribs', 'Concussion', 'Dislocated shoulder'],
      ['Badly hurt, needs help', 'Several fractures, needs help', 'Internal injuries, needs help'],
    ];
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
    each(x, z, RP, (X, Z, dx, dz, v, sd, ph, p, s, d, dd) => {
      if (Str.F.length >= FMAX) return;
      Str.F.push({
        x: X,
        y: GY,
        z: Z,
        yaw: Math.atan2(dx, dz),
        v,
        sd,
        ph: (ph * 4.4) / v,
        st: 0,
        g: 1,
        arm: 0,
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
      });
    });
    void have;
  };
  const down = (f, vx, vy, vz, lv) => {
    if (f.st === 3 || (f.inj >= lv && f.st === 4)) {
      return;
    }
    f.st = 3;
    f.t = 0;
    f.vx = vx;
    f.vy = vy;
    f.vz = vz;
    f.w = (rn() > 0 ? 1 : -1) * (2 + Math.hypot(vx, vz) * 0.35);
    const l = Math.hypot(vx, vz) || 1;
    f.ax = vz / l;
    f.az = -vx / l;
    f.th = f.th || 0.05;
    f.q0 = (f.q0 || new THREE.Quaternion()).setFromAxisAngle(Y, f.yaw);
    f.g = 0;
    f.arm = 4;
    f.inj = Math.max(f.inj, lv);
    f.du = Math.max(f.du, 0.25 + Math.random() * 0.6);
    f.ii = (Math.random() * 9) | 0;
  };
  const stepF = (f, dt) => {
    f.t += dt;
    const o = Str.o,
      dx = f.x - o.x,
      dz = f.z - o.z,
      D = Math.hypot(dx, dz) || 1;
    if (f.st === 0) {
      f.ph += dt * 4.4;
      f.s += f.v * f.d * dt;
      walkOn(f, f.v, dt);
      if (f.t > f.wt) {
        f.st = D < 115 ? 2 : 1;
        f.t = 0;
        f.say = Math.random();
        if (f.st === 1) f.g = 0;
      }
    } else if (f.st === 1) {
      /* stops, turns to it, looks up, some film it, some cover their mouth */ const h = Math.max(
        6,
        (S.wreck ? Wr.B.reduce((a, b) => (b.on ? Math.max(a, b.p.y) : a), GY) : GY) - GY - 1.6,
      );
      face(f, -dx, -dz, dt, 4);
      f.g += (0 - f.g) * Math.min(1, dt * 6);
      f.hp += (-clamp(Math.atan2(h, D), 0, 0.75) - f.hp) * Math.min(1, dt * 3);
      if (f.t > 1.1) f.arm = f.say < 0.3 ? 1 : f.say < 0.5 ? 2 : 0;
      if ((D < 150 && f.t > 1.6 + f.say * 2) || f.t > 9 + f.say * 14) {
        f.st = D < 230 ? 2 : 5;
        f.t = 0;
      }
    } else if (f.st === 2) {
      /* runs along the street, away from it */ f.arm = D < 60 ? 3 : 0;
      f.hp *= 0.9;
      if (f.dirT === undefined || f.t > f.dirT) {
        f.dirT = f.t + 2;
        const a = along(f.p, clamp(f.s + 4, 0, f.p.s.at(-1))),
          b = along(f.p, clamp(f.s - 4, 0, f.p.s.at(-1)));
        f.d = Math.hypot(a[0] - o.x, a[1] - o.z) > Math.hypot(b[0] - o.x, b[1] - o.z) ? 1 : -1;
      }
      const L = f.p.s.at(-1),
        end = f.d > 0 ? f.s > L - 1 : f.s < 1;
      f.g += ((end ? 0 : 2) - f.g) * Math.min(1, dt * 4);
      if (end) {
        f.cr += ((D < 170 ? 1 : 0) - f.cr) * Math.min(1, dt * 3);
        f.arm = D < 170 ? 3 : 0;
        if (f.t > 14) f.cr *= 0.98;
      } else {
        f.ph += dt * 9.4;
        f.s += f.d * (3.6 + f.sd * 1.4) * dt;
        walkOn(f, 4, dt);
      }
      if (D > 330) {
        f.st = 5;
        f.t = 0;
      }
    } else if (f.st === 5) {
      f.arm = 0;
      f.hp *= 0.95;
      f.cr *= 0.95;
      f.g += (1 - f.g) * Math.min(1, dt * 3);
      f.ph += dt * 4.4;
      f.s += f.d * f.v * dt;
      if (f.s < 0 || f.s > f.p.s.at(-1)) {
        f.d = -f.d;
        f.s = clamp(f.s, 0, f.p.s.at(-1));
      }
      walkOn(f, f.v, dt);
    } else if (f.st === 3) {
      /* thrown */ f.vy -= 9.81 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;
      f.th += f.w * dt;
      f.lm = Math.min(1, f.lm + dt * 5);
      const g = Math.max(Sh.floor(f.x, f.z), Bd.pile(f.x, f.z)),
        low = 0.16 * Math.abs(Math.sin(f.th));
      if (City.hit(f.x, f.y + 0.6, f.z)) {
        f.x -= f.vx * dt * 1.5;
        f.z -= f.vz * dt * 1.5;
        f.vx *= -0.15;
        f.vz *= -0.15;
      }
      if (g < 0) {
        if (f.y < -0.9) {
          f.y = -0.9;
          f.vy = 0;
          f.vx *= 0.95;
          f.vz *= 0.95;
          f.th += (1.45 * Math.sign(f.th || 1) - f.th) * dt * 2;
          f.w *= 0.9;
          if (f.t > 5) {
            f.st = 4;
            f.t = 0;
          }
        }
      } else if (f.y < g + low) {
        f.y = g + low;
        if (f.vy < -5 && f.inj < 1) f.inj = 1;
        f.vy = f.vy < -3 ? -f.vy * 0.12 : 0;
        const k = Math.exp(-dt * 5);
        f.vx *= k;
        f.vz *= k;
        /* comes to lie on front or back */ const n =
          Math.round((f.th - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
        f.w *= Math.exp(-dt * 9);
        f.th += (n - f.th) * Math.min(1, dt * 7);
        if (Math.hypot(f.vx, f.vz) < 0.4 && Math.abs(n - f.th) < 0.08) {
          f.st = 4;
          f.t = 0;
        }
      }
      Q2.setFromAxisAngle(mw.set(f.ax, 0, f.az), f.th);
      f.q.copy(Q2).multiply(f.q0);
    } else if (f.st === 8) {
      /* crew: jogs to its place, then works */ const ex = f.tx - f.x,
        ez = f.tz - f.z,
        D = Math.hypot(ex, ez);
      f.lm = 0;
      if (D > 0.5 && f.t < 16) {
        f.rd = 0;
        const v = Math.min(3.1, D * 2);
        face(f, ex, ez, dt, 8);
        f.g += ((D > 3 ? 1.7 : 1) - f.g) * Math.min(1, dt * 4);
        f.ph += dt * 8.5;
        const nx = f.x + (ex / D) * v * dt,
          nz = f.z + (ez / D) * v * dt;
        if (!City.hit(nx, GY + 1, nz)) {
          f.x = nx;
          f.z = nz;
        } else f.t = 99;
        f.arm = 0;
        f.cr *= 0.9;
      } else {
        f.rd = 1;
        face(f, f.lx - f.x, f.lz - f.z, dt, 5);
        f.g += (0 - f.g) * Math.min(1, dt * 6);
        f.arm = f.kd === 2 ? 1 : 0;
        f.cr += ((f.kn ? 1 : 0) - f.cr) * Math.min(1, dt * 3);
      }
      f.y = Math.max(GY, Bd.pile(f.x, f.z));
    } else if (f.st === 4) {
      /* lies there; those with light injuries get up again */ if (f.inj === 0 && f.t > 3 + f.sd * 4) {
        f.th += (Math.round(f.th / (Math.PI * 2)) * Math.PI * 2 - f.th) * Math.min(1, dt * 2.4);
        f.lm *= 1 - dt * 2.2;
        f.cr = f.lm * 0.8;
        f.y = Math.max(GY, Bd.pile(f.x, f.z));
        Q2.setFromAxisAngle(mw.set(f.ax, 0, f.az), f.th);
        f.q.copy(Q2).multiply(f.q0);
        if (f.lm < 0.05) {
          f.st = 1;
          f.t = 2;
          f.lm = 0;
          f.cr = 0;
          f.th = 0;
          f.free = 1;
        }
      } else {
        const g = Math.max(GY, Bd.pile(f.x, f.z));
        if (f.y < g) f.y = g + 0.12;
      }
    }
    if (f.st !== 3 && f.st !== 4) {
      Q1.setFromAxisAngle(Y, f.yaw);
      f.q.copy(Q1);
      if (!f.free) f.y = GY;
    }
    /* the wreck itself ploughs through */ if (Wr.on && f.st !== 4)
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
    let q = 0;
    do q = Math.random();
    while (
      fr1((kd + q) * 7.31) > 0.5 ||
      fr1((kd + q) * 3.17) > 0.93 ||
      fr1((kd + q) * 23.1) < 0.34 ||
      fr1((kd + q) * 29.7) < 0.2
    );
    const f = {
      x,
      y: GY,
      z,
      yaw,
      v: 1.2,
      sd: kd + q,
      ph: 0,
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
  const fr1 = (x) => x - Math.floor(x);
  G.folk = {
    blast(p, r, pw) {
      if (!RP) return;
      if (p.y < GY + r * 1.1) hitProps(p, r * 1.25 + 6, pw * 0.8);
      if (!S.wreck) return;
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
      if (p.y < GY + 6 && m > 300) hitProps(p, r + 1.1, v * 0.5);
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
  let sw = 0;
  Str.step = (dt) => {
    if (!RP) return;
    const c = G.cam.position,
      on = c.y < GY + 420 || S.wreck;
    if (!on) {
      if (folk.geometry.instanceCount || Str.n) {
        folk.geometry.instanceCount = 0;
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
    if (!crashed) FT += dt;
    if (Math.hypot(c.x - cx, c.z - cz) > 26 || Str.late) gather(c.x, c.z);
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
    /* write the crowd */ const g = folk.geometry.attributes;
    let n = 0;
    const ap = S.alive && Jet.root.visible ? S.pos : null;
    const put = (x, y, z, q, sd, ph, gt, arm, cr, hy, hp, lm, du) => {
      if (n >= FMAX) return;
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
      a = g.iA.array;
      a[o] = ph;
      a[o + 1] = gt;
      a[o + 2] = arm;
      a[o + 3] = cr;
      a = g.iB.array;
      a[o] = hy;
      a[o + 1] = hp;
      a[o + 2] = lm;
      a[o + 3] = du;
    };
    if (crashed)
      for (const f of Str.F) {
        if (Math.hypot(f.x - c.x, f.z - c.z) < 460)
          put(f.x, f.y, f.z, f.q, f.sd, f.ph, f.g, f.arm, f.cr, f.ht, f.hp, f.lm, f.du);
      }
    else
      each(c.x, c.z, RP, (X, Z, dx, dz, v, sd, t) => {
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
            const k = Math.abs(a) < 2 ? 1 : 0;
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
        put(
          X,
          GY + 0.02,
          Z,
          Q1,
          sd,
          (t * 4.4) / v,
          1 - ck,
          ck > 0.5 ? 3 : 0,
          ck * 0.7,
          hy * (1 - ck),
          hp * (1 - ck),
          0,
          0,
        );
      });
    folk.geometry.instanceCount = n;
    Str.nf = n;
    if (n)
      for (const k of ['iP', 'iQ', 'iA', 'iB']) {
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
        if (f.inj < 0 || (f.st !== 4 && f.st !== 1)) continue;
        const d = Math.hypot(f.x - c.x, f.y - c.y, f.z - c.z);
        if (d < 95) L.push([d, f]);
      }
      L.sort((a, b) => a[0] - b[0]);
      for (const [, f] of L) {
        if (k >= 7) break;
        P1.set(f.x, f.y + 1.1, f.z).project(G.cam);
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
    crashed = 0;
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
    const g = m.geo().toNonIndexed();
    g.computeVertexNormals();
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
