/* The crash-test dummies once they are out of their seats. Each is a set of hard limbs held by steel joints: thrown about it flails,
   a hard blow or a violent throw parts the joints and every limb goes its own way. Vinyl, steel balls and target marks: nothing else in there. */
const Du = { L: [], n: 0 };
{
  const MAX = G.level > 1 ? 340 : G.level ? 170 : 40,
    NP = 22,
    rn = () => Math.random() - 0.5,
    /* corners: 0 1 shoulders, 2 3 hips, 4 5 neck and crown, then for each limb its two ends */
    /* limb: kind, from, to */
    PARTS = [
      ['torso', 0, 0],
      ['head', 4, 5],
      ['uarm', 6, 7],
      ['farm', 8, 9],
      ['uarm', 10, 11],
      ['farm', 12, 13],
      ['thigh', 14, 15],
      ['shin', 16, 17],
      ['thigh', 18, 19],
      ['shin', 20, 21],
    ],
    /* standing, metres, origin between the hips */
    REST = [
      [-0.19, 0.47, 0], [0.19, 0.47, 0], [-0.1, 0, 0], [0.1, 0, 0],
      [0, 0.54, 0], [0, 0.84, 0],
      [-0.23, 0.45, 0], [-0.23, 0.16, 0], [-0.23, 0.15, 0], [-0.23, -0.27, 0],
      [0.23, 0.45, 0], [0.23, 0.16, 0], [0.23, 0.15, 0], [0.23, -0.27, 0],
      [-0.1, -0.05, 0], [-0.1, -0.47, 0], [-0.1, -0.48, 0], [-0.1, -0.95, 0],
      [0.1, -0.05, 0], [0.1, -0.47, 0], [0.1, -0.48, 0], [0.1, -0.95, 0],
    ],
    /* as they sat: arms forward, knees bent */
    SIT = [
      [-0.19, 0.47, 0.05], [0.19, 0.47, 0.05], [-0.1, 0, 0], [0.1, 0, 0],
      [0, 0.54, 0.04], [0, 0.84, 0.02],
      [-0.23, 0.45, 0.05], [-0.25, 0.18, -0.03], [-0.25, 0.17, -0.04], [-0.16, 0.12, -0.44],
      [0.23, 0.45, 0.05], [0.25, 0.18, -0.03], [0.25, 0.17, -0.04], [0.16, 0.12, -0.44],
      [-0.1, 0.02, -0.03], [-0.12, 0.05, -0.45], [-0.12, 0.04, -0.46], [-0.12, -0.42, -0.5],
      [0.1, 0.02, -0.03], [0.12, 0.05, -0.45], [0.12, 0.04, -0.46], [0.12, -0.42, -0.5],
    ],
    len = (a, b) => Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1], REST[a][2] - REST[b][2]),
    ROD = [];
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) ROD.push([a, b, len(a, b)]);
  for (const p of PARTS) if (p[1]) ROD.push([p[1], p[2], len(p[1], p[2])]);
  /* joints: limb end, what it hangs on (one corner, or the middle of two), how far apart they sit, how strong, which limbs */
  const JT = [
    [4, 0, 1, 0.085, 0.75, 1],
    [6, 0, 0, 0.05, 1, 2],
    [10, 1, 1, 0.05, 1, 4],
    [8, 7, 7, 0.012, 0.8, 3],
    [12, 11, 11, 0.012, 0.8, 5],
    [14, 2, 2, 0.06, 1.3, 6],
    [18, 3, 3, 0.06, 1.3, 8],
    [16, 15, 15, 0.012, 0.95, 7],
    [20, 19, 19, 0.012, 0.95, 9],
  ];
  /* the same two tables as plain numbers for the step: corners times three, lengths */
  const RI = new Int32Array(ROD.length * 2),
    RL = new Float64Array(ROD.length),
    JI = new Int32Array(JT.length * 3),
    JL = new Float64Array(JT.length * 2);
  ROD.forEach(([a, b, l], i) => {
    RI[i * 2] = a * 3;
    RI[i * 2 + 1] = b * 3;
    RL[i] = l;
  });
  JT.forEach(([a, b, c, l, st], i) => {
    JI[i * 3] = a * 3;
    JI[i * 3 + 1] = b * 3;
    JI[i * 3 + 2] = c * 3;
    JL[i * 2] = l;
    JL[i * 2 + 1] = 0.3 * st + l;
  });
  /* ---------- what a limb looks like: turned vinyl on a steel bone, y runs from its upper end (0) to its lower (1 = its length) ---------- */
  const C = {
      v: COL('#e2a02c'),
      v2: COL('#c98a22'),
      s: COL('#aeb4b8'),
      d: COL('#24282c'),
      w: COL('#f1efe8'),
      y: COL('#f3d233'),
      c: COL('#ffffff'),
    },
    turn = (P, seg, cols, sx = 1, sz = 1, g = null) => {
      g ??= { p: [], n: [], c: [], i: [] };
      for (let j = 0; j < P.length - 1; j++) {
        const o = g.p.length / 3,
          [r0, y0] = P[j],
          [r1, y1] = P[j + 1],
          l = Math.hypot(r1 - r0, y1 - y0) || 1,
          ny = (r0 - r1) / l,
          nr = (y1 - y0) / l,
          k = cols[j % cols.length];
        for (let s = 0; s <= seg; s++) {
          const a = (s / seg) * TAU,
            c = Math.cos(a),
            q = Math.sin(a);
          g.p.push(c * r0 * sx, y0, q * r0 * sz, c * r1 * sx, y1, q * r1 * sz);
          for (let z = 0; z < 2; z++) {
            g.n.push((c * nr) / sx, ny, (q * nr) / sz);
            g.c.push(k.r, k.g, k.b);
          }
          if (s < seg) {
            const e = o + s * 2;
            g.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2);
          }
        }
      }
      return g;
    },
    ball = (g, x, y, z, r, k, n = 8) => {
      if (S < 7) return g;
      const P = [];
      for (let i = 0; i <= 5; i++) {
        const a = (i / 5) * Math.PI;
        P.push([Math.sin(a) * r, y - Math.cos(a) * r]);
      }
      const o = g.p.length / 3;
      turn(P, n, [k], 1, 1, g);
      for (let i = o; i < g.p.length / 3; i++) {
        g.p[i * 3] += x;
        g.p[i * 3 + 2] += z;
      }
      return g;
    },
    /* the round target: four quarters, yellow and black */
    mark = (g, x, y, z, r, ax, sg) => {
      if (S < 5) return;
      for (let q = 0; q < 4; q++)
        for (let s = 0; s < 3; s++) {
          const o = g.p.length / 3,
            a = ((q + s / 3) / 4) * TAU,
            b = ((q + (s + 1) / 3) / 4) * TAU,
            k = q & 1 ? C.d : C.y;
          for (const [u, v] of [
            [0, 0],
            [Math.cos(a) * r, Math.sin(a) * r],
            [Math.cos(b) * r, Math.sin(b) * r],
          ]) {
            g.p.push(ax ? x : x + u, y + v, ax ? z + u : z);
            g.n.push(ax ? sg : 0, 0, ax ? 0 : sg);
            g.c.push(k.r, k.g, k.b);
          }
          g.i.push(o, o + 1, o + 2);
        }
    },
    fin = (g) => {
      const o = new THREE.BufferGeometry();
      o.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
      const n = new Float32Array(g.n);
      for (let i = 0; i < n.length; i += 3) {
        const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        n[i] /= l;
        n[i + 1] /= l;
        n[i + 2] /= l;
      }
      o.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      o.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
      o.setIndex(g.i);
      return o;
    };
  let S = G.level > 1 ? 14 : 9;
  const GEO = {
      /* origin between the hips, y up to the shoulders */
      torso: () => {
        const g = turn(
          [[0, -0.1], [0.1, -0.09], [0.145, -0.03], [0.15, 0.04]],
          S,
          [C.d, C.v2, C.v2],
          1.12,
          0.78,
        );
        turn([[0.12, 0.04], [0.105, 0.07], [0.12, 0.09], [0.105, 0.12], [0.12, 0.15]], S, [C.d, C.d], 1.1, 0.8, g);
        turn([[0.14, 0.14], [0.158, 0.22], [0.172, 0.34], [0.176, 0.42], [0.15, 0.49], [0.08, 0.53], [0, 0.535]], S, [C.c], 1.1, 0.72, g);
        turn([[0.045, 0.52], [0.04, 0.56], [0.045, 0.58]], 10, [C.d, C.s], 1, 1, g);
        for (const x of [-0.19, 0.19]) ball(g, x, 0.46, 0, 0.055, C.s);
        for (const x of [-0.1, 0.1]) ball(g, x, -0.04, 0, 0.062, C.s);
        mark(g, 0, 0.36, -0.131, 0.05, 0, -1);
        mark(g, 0, 0.36, 0.131, 0.05, 0, 1);
        return fin(g);
      },
      head: () => {
        const P = [[0.05, 0], [0.066, 0.05], [0.086, 0.1], [0.098, 0.16], [0.1, 0.21], [0.088, 0.26], [0.055, 0.3], [0, 0.312]],
          g = turn(P, S, [C.d, C.v, C.v, C.v, C.v, C.v, C.v], 0.84, 1.06);
        /* the plain face plate of a test head: brow, nose */
        ball(g, 0, 0.135, -0.1, 0.02, C.v2);
        ball(g, 0, -0.012, 0, 0.036, C.s);
        for (const s of [-1, 1]) mark(g, s * 0.0855, 0.17, 0.01, 0.04, 1, s);
        turn([[0.103, 0.232], [0.102, 0.246]], S, [C.d], 0.84, 1.06, g);
        return fin(g);
      },
      uarm: () => {
        const g = turn([[0.03, 0.0], [0.054, 0.03], [0.056, 0.12], [0.046, 0.24], [0.034, 0.275]], S, [C.c]);
        ball(g, 0, 0, 0, 0.044, C.s);
        ball(g, 0, 0.29, 0, 0.032, C.s);
        return fin(g);
      },
      farm: () => {
        const g = turn([[0.036, 0.015], [0.044, 0.06], [0.036, 0.18], [0.027, 0.25]], S, [C.v]);
        ball(g, 0, 0, 0, 0.036, C.d);
        /* hand: palm and mitten */
        turn([[0.02, 0.25], [0.036, 0.275], [0.042, 0.33], [0.036, 0.39], [0.016, 0.425], [0, 0.43]], 10, [C.d, C.v2, C.v2, C.v2, C.v2], 1.05, 0.42, g);
        ball(g, 0.036, 0.315, -0.008, 0.017, C.v2, 6);
        return fin(g);
      },
      thigh: () => {
        const g = turn([[0.045, 0.0], [0.082, 0.04], [0.086, 0.14], [0.066, 0.34], [0.05, 0.4]], S, [C.c]);
        ball(g, 0, 0, 0, 0.056, C.s);
        ball(g, 0, 0.42, 0, 0.045, C.s);
        mark(g, 0, 0.36, -0.068, 0.03, 0, -1);
        return fin(g);
      },
      shin: () => {
        const g = turn([[0.048, 0.02], [0.057, 0.1], [0.048, 0.24], [0.033, 0.39], [0.032, 0.42]], S, [C.v]);
        ball(g, 0, 0, 0, 0.047, C.d);
        /* shoe */
        const f = turn([[0, -0.105], [0.032, -0.1], [0.046, -0.02], [0.042, 0.1], [0, 0.15]], 10, [C.d], 1, 0.75);
        const o = g.p.length / 3;
        for (let i = 0; i < f.p.length; i += 3) {
          g.p.push(f.p[i], 0.445 + f.p[i + 2] * 0.9, -f.p[i + 1] * 1.05 - 0.0);
          g.n.push(f.n[i], f.n[i + 2], -f.n[i + 1]);
          g.c.push(f.c[i], f.c[i + 1], f.c[i + 2]);
        }
        for (const i of f.i) g.i.push(o + i);
        return fin(g);
      },
    };
  Du.GEO = GEO;
  Du.C = C;
  /* the same limbs for others, s sides round */
  Du.geo = (k, s) => {
    const o = S;
    S = s;
    const g = GEO[k]();
    S = o;
    return g;
  };
  Du.make = () => {
    if (Du.M) return;
    const mt = Jet.lib.patch(new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.42, metalness: 0.06, side: THREE.DoubleSide }));
    Du.M = {};
    const cnt = {};
    for (const [k] of PARTS) cnt[k] = (cnt[k] || 0) + 1;
    for (const k in GEO) {
      const o = new THREE.InstancedMesh(GEO[k](), mt, MAX * cnt[k]);
      o.count = 0;
      o.frustumCulled = !1;
      o.castShadow = o.receiveShadow = !0;
      o.setColorAt(0, new THREE.Color(1, 1, 1));
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.visible = !1;
      G.scene.add(o);
      Du.M[k] = o;
    }
  };
  const v0 = V3(),
    v3 = V3(),
    v1 = V3(),
    v2 = V3(),
    WHITE = new THREE.Color(1, 1, 1);
  let w = 0,
    id = 0;
  /* p, q: where he sat and how the seat was turned. v: speed. o: k how hard he is flung, br share of joints that part at once, w spin */
  Du.add = (p, q, v, o = {}) => {
    if (!Du.M) return null;
    let d;
    if (Du.L.length < MAX) Du.L.push((d = { P: new Float32Array(NP * 3), O: new Float32Array(NP * 3), J: new Uint8Array(JT.length), U: new Float32Array(PARTS.length * 3) }));
    else {
      for (let k = 0; k < MAX; k++) if (!(d = Du.L[(w = (w + 1) % MAX)]).own) break;
    }
    d.own = 0;
    d.id = id++;
    d.t = 0;
    d.z = 0;
    d.q = 0;
    d.wet = 0;
    d.J.fill(1);
    d.c1 = o.c1 || COL(Cab.TOP[(Math.random() * 12) | 0]);
    d.c2 = o.c2 || COL(Cab.BOT[(Math.random() * 8) | 0]);
    d.top = -99;
    const h = 1 / 120,
      k = o.k ?? 4,
      s = o.w ?? 5,
      wx = rn() * s,
      wy = rn() * s,
      wz = rn() * s,
      kx = rn() * k,
      ky = rn() * k + k * 0.2,
      kz = rn() * k;
    for (let i = 0; i < NP; i++) {
      v0.set(...(o.up ? REST : SIT)[i]);
      if (q) v0.applyQuaternion(q);
      d.P[i * 3] = p.x + v0.x;
      d.P[i * 3 + 1] = p.y + v0.y;
      d.P[i * 3 + 2] = p.z + v0.z;
      d.O[i * 3] = d.P[i * 3] - (v.x + kx + wy * v0.z - wz * v0.y + rn() * k * 0.25) * h;
      d.O[i * 3 + 1] = d.P[i * 3 + 1] - (v.y + ky + wz * v0.x - wx * v0.z + rn() * k * 0.25) * h;
      d.O[i * 3 + 2] = d.P[i * 3 + 2] - (v.z + kz + wx * v0.y - wy * v0.x + rn() * k * 0.25) * h;
    }
    v1.set(0, 0, 1);
    if (q) v1.applyQuaternion(q);
    for (let i = 0; i < PARTS.length; i++) d.U.set([v1.x, v1.y, v1.z], i * 3);
    if (o.br) for (let j = 0; j < JT.length; j++) if (Math.random() < o.br) off(d, j, 3 + k * 0.5);
    d.h = h;
    return d;
  };
  /* one who sits in a room that has been opened: he stays as he is until something throws him out (Du.toss) */
  Du.seat = (p, q) => {
    let n = 0;
    for (const d of Du.L) if (d.own) n++;
    if (!Du.M || n > MAX * 0.45) return null;
    const d = Du.add(p, q, v3.set(0, 0, 0), { k: 0, w: 0 });
    for (let i = 0; i < NP * 3; i++) d.O[i] = d.P[i];
    d.z = 9;
    d.own = 1;
    return d;
  };
  Du.toss = (d, x, y, z, k = 4, br = 0) => {
    if (!d || !d.own) return;
    d.own = d.z = d.t = d.bt = 0;
    const h = d.h || 1 / 120,
      wx = rn() * k,
      wy = rn() * k,
      wz = rn() * k;
    for (let i = 0; i < NP; i++) {
      const j = i * 3,
        a = d.P[j] - d.P[0],
        b = d.P[j + 1] - d.P[1],
        c = d.P[j + 2] - d.P[2];
      d.O[j] = d.P[j] - (x + wy * c - wz * b) * h;
      d.O[j + 1] = d.P[j + 1] - (y + wz * a - wx * c) * h;
      d.O[j + 2] = d.P[j + 2] - (z + wx * b - wy * a) * h;
    }
    if (br) for (let j = 0; j < JT.length; j++) if (Math.random() < br) off(d, j, 3 + k * 0.5);
  };
  /* a blow that runs out from p: those within R fly, v at the middle; br: share of joints that give there */
  Du.push = (p, R, v, br = 0) => {
    for (const d of Du.L) {
      if (d.own) continue;
      const x = d.P[0] - p.x,
        y = d.P[1] - p.y,
        z = d.P[2] - p.z,
        l2 = x * x + y * y + z * z;
      if (l2 > R * R) continue;
      const l = Math.sqrt(l2) || 1,
        k = 1.1 - l / R,
        h = d.h || 1 / 120,
        s = (v * k * h) / l;
      for (let i = 0; i < NP; i++) {
        const q = 0.75 + 0.5 * Math.random();
        d.O[i * 3] -= x * s * q;
        d.O[i * 3 + 1] -= (y * s + v * k * 0.3 * h) * q;
        d.O[i * 3 + 2] -= z * s * q;
      }
      d.z = 0;
      if (br && d.t > 0.15) for (let j = 0; j < JT.length; j++) if (Math.random() < br * k * 0.7) off(d, j, 3 + v * 0.08);
    }
  };
  /* drawn to p and round it */
  Du.pull = (p, R, a, dt) => {
    for (const d of Du.L) {
      if (d.own) continue;
      const x = p.x - d.P[0],
        y = p.y - d.P[1],
        z = p.z - d.P[2],
        l = Math.sqrt(x * x + y * y + z * z) || 1;
      if (l > R) continue;
      const h = d.h || 1 / 120,
        s = (a * (1.25 - l / R) * dt * h) / l;
      for (let i = 0; i < NP; i++) {
        d.O[i * 3] -= (x - z * 0.4) * s;
        d.O[i * 3 + 1] -= y * s + 9 * dt * h;
        d.O[i * 3 + 2] -= (z + x * 0.4) * s;
      }
      d.z = 0;
    }
  };
  /* a joint gives: the limb is thrown clear with a shower of small parts */
  const off = (d, j, k) => {
    if (!d.J[j]) return;
    d.J[j] = 0;
    const a = JT[j][0],
      h = d.h || 1 / 120,
      { P, O } = d,
      x = rn() * k * h,
      y = (rn() + 0.25) * k * h,
      z = rn() * k * h;
    for (const [i, f] of [
      [a, 1],
      [a + 1, 1.9],
    ]) {
      O[i * 3] -= x * f;
      O[i * 3 + 1] -= y * f;
      O[i * 3 + 2] -= z * f;
    }
    if (d.t > 0.02) {
      v2.set((P[a * 3] - O[a * 3]) / h, (P[a * 3 + 1] - O[a * 3 + 1]) / h, (P[a * 3 + 2] - O[a * 3 + 2]) / h);
      Gt.burst('dark', v0.set(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), v2.multiplyScalar(0.7), 12, 3.4, { r: 0.15, s: 0.35 });
      Gt.burst('bar', v0, v2, 3, 3, { r: 0.12, s: 0.16 });
    }
  };
  let fr = 0;
  Du.step = (dt) => {
    if (!Du.L.length || !(dt > 0)) return;
    fr++;
    const cp = G.cam.position,
      n1 = Math.max(1, Math.min(G.phys > 9 ? 2 : 4, Math.ceil(dt / 0.0085))),
      n2 = Math.max(1, Math.min(G.phys > 9 ? 1 : 3, Math.ceil(dt / 0.0175)));
    let live = 0;
    for (let di = 0; di < Du.L.length; di++) {
      const d = Du.L[di];
      if (d.z > 0.8) continue;
      live++;
      const { P, O, J } = d,
        /* a small figure far away does not need its joints worked out to the millimetre */
        far = (P[0] - cp.x) ** 2 + (P[1] - cp.y) ** 2 + (P[2] - cp.z) ** 2 > 6400,
        IT = far ? 2 : 4,
        n = far ? n2 : n1,
        h = dt / n;
      if (d.h && Math.abs(d.h - h) > 1e-7) {
        /* the step has changed (slow motion): keep the speeds */
        const k = h / d.h;
        for (let i = 0; i < NP * 3; i++) O[i] = P[i] - (P[i] - O[i]) * k;
      }
      d.h = h;
      d.t += dt;
      /* a building in the way: looked for with the whole body, a few times a second */
      let gx = 0;
      if ((fr + di) % 2 === 0 && P[1] > GY + 1.2) {
        const q = City.hit(P[0], P[1], P[2]) || (Bd.L.length && Bd.where(P[0], P[1], P[2])) || (Vs.nb && Br.at(P[0], P[1], P[2]));
        if (q) {
          const top = q.b ? q.b[4] : -99;
          if (top - P[1] < 2.2 && top > 0) d.top = top;
          else gx = 1;
        } else if (d.top > 0 && P[1] < d.top - 3) d.top = -99;
      }
      /* a piece of the aircraft on its way through */
      if (Wr.on && (fr + di) % 3 === 0)
        for (const b of Wr.B) {
          if (!b.on || b.rest > 0.5) continue;
          const R = Math.max(b.x[0], b.x[1], b.x[2]) + 0.5,
            x = P[0] - b.p.x,
            y = P[1] - b.p.y,
            z = P[2] - b.p.z;
          if (Math.abs(x) > R || Math.abs(y) > R || Math.abs(z) > R) continue;
          const wx = b.v.x - (P[0] - O[0]) / h,
            wy = b.v.y - (P[1] - O[1]) / h,
            wz = b.v.z - (P[2] - O[2]) / h,
            sp = Math.hypot(wx, wy, wz);
          if (sp < 11) continue;
          const l = Math.hypot(x, y, z) || 1;
          for (let i = 0; i < NP; i++) {
            const k = 0.35 + 0.5 * Math.random();
            O[i * 3] -= (wx * k + (x / l) * 3) * h;
            O[i * 3 + 1] -= (wy * k + 2) * h;
            O[i * 3 + 2] -= (wz * k + (z / l) * 3) * h;
          }
          blow(d, sp, -1);
          break;
        }
      if (gx) {
        let sp = 0;
        for (let i = 0; i < NP; i++) {
          const x = (P[i * 3] - O[i * 3]) / h,
            y = (P[i * 3 + 1] - O[i * 3 + 1]) / h,
            z = (P[i * 3 + 2] - O[i * 3 + 2]) / h;
          sp = Math.max(sp, Math.hypot(x, y, z));
          P[i * 3] -= x * h * 3;
          P[i * 3 + 2] -= z * h * 3;
          O[i * 3] = P[i * 3] + (x * 0.12 + rn() * 2) * h;
          O[i * 3 + 1] = P[i * 3 + 1] - y * 0.5 * h;
          O[i * 3 + 2] = P[i * 3 + 2] + (z * 0.12 + rn() * 2) * h;
        }
        if (sp > 9) blow(d, sp, -1);
      }
      let mv = 0;
      for (let s = 0; s < n; s++) {
        const vx = (P[0] - O[0]) / h,
          vy = (P[1] - O[1]) / h,
          vz = (P[2] - O[2]) / h,
          V = Math.hypot(vx, vy, vz),
          air = 1 - Math.min(0.1, (9.81 / (52 * 52)) * V * h);
        for (let i = 0, j = 0; i < NP; i++, j += 3) {
          const x = P[j],
            y = P[j + 1],
            z = P[j + 2];
          P[j] += (x - O[j]) * air;
          P[j + 1] += (y - O[j + 1]) * air - 9.81 * h * h;
          P[j + 2] += (z - O[j + 2]) * air;
          O[j] = x;
          O[j + 1] = y;
          O[j + 2] = z;
        }
        for (let it = 0; it < IT; it++) {
          for (let e = 0; e < RL.length; e++) {
            const i = RI[e * 2],
              j = RI[e * 2 + 1],
              L = RL[e],
              x = P[j] - P[i],
              y = P[j + 1] - P[i + 1],
              z = P[j + 2] - P[i + 2],
              l = Math.sqrt(x * x + y * y + z * z) || 1e-6,
              k = (0.5 * (l - L)) / l;
            P[i] += x * k;
            P[i + 1] += y * k;
            P[i + 2] += z * k;
            P[j] -= x * k;
            P[j + 1] -= y * k;
            P[j + 2] -= z * k;
          }
          for (let e = 0; e < JT.length; e++) {
            if (!J[e]) continue;
            const i = JI[e * 3],
              j = JI[e * 3 + 1],
              m = JI[e * 3 + 2],
              L = JL[e * 2],
              x = (P[j] + P[m]) / 2 - P[i],
              y = (P[j + 1] + P[m + 1]) / 2 - P[i + 1],
              z = (P[j + 2] + P[m + 2]) / 2 - P[i + 2],
              l = Math.sqrt(x * x + y * y + z * z) || 1e-6;
            if (l > JL[e * 2 + 1]) {
              off(d, e, 4);
              continue;
            }
            if (l < L) continue;
            const k = (0.5 * (l - L)) / l;
            P[i] += x * k;
            P[i + 1] += y * k;
            P[i + 2] += z * k;
            const u = j === m ? 1 : 0.5;
            P[j] -= x * k * u;
            P[j + 1] -= y * k * u;
            P[j + 2] -= z * k * u;
            if (j !== m) {
              P[m] -= x * k * u;
              P[m + 1] -= y * k * u;
              P[m + 2] -= z * k * u;
            }
          }
        }
        /* ground, heap, roof, water */
        if (P[1] < GY + 24 || d.top > 0) {
          let g0 = null,
            gx0 = 1e9,
            gz0 = 1e9;
          for (let i = 0, j = 0; i < NP; i++, j += 3) {
            if (g0 === null || Math.abs(P[j] - gx0) + Math.abs(P[j + 2] - gz0) > 1.6) {
              gx0 = P[j];
              gz0 = P[j + 2];
              g0 = d.top > 0 && P[j + 1] > d.top - 1.5 ? d.top : Sh.floor(gx0, gz0);
              if (g0 > 0 && !(d.top > 0) && Sh.pile) g0 = Math.max(g0, Sh.pile(gx0, gz0));
            }
            if (g0 < 0) {
              if (P[j + 1] < 0) {
                /* he floats, barely */
                O[j] += (P[j] - O[j]) * 0.05;
                O[j + 1] += (P[j + 1] - O[j + 1]) * 0.09;
                O[j + 2] += (P[j + 2] - O[j + 2]) * 0.05;
                P[j + 1] += 10.5 * h * h * Math.min(1, -P[j + 1] * 4);
                d.wet = 1;
              }
              continue;
            }
            const r = i < 4 ? 0.11 : i < 6 ? 0.08 : 0.05,
              pen = g0 + r - P[j + 1];
            if (pen <= 0) continue;
            const down = (O[j + 1] - P[j + 1]) / h,
              side = Math.hypot(P[j] - O[j], P[j + 2] - O[j + 2]) / h;
            P[j + 1] += pen;
            if (down > 7 || side > 26) blow(d, down + side * 0.35, i);
            O[j + 1] = P[j + 1] + Math.min(down, 30) * 0.16 * h;
            O[j] += (P[j] - O[j]) * 0.28;
            O[j + 2] += (P[j + 2] - O[j + 2]) * 0.28;
          }
        }
      }
      for (let i = 0; i < NP * 3; i += 3) mv = Math.max(mv, Math.abs(P[i] - O[i]) + Math.abs(P[i + 1] - O[i + 1]) + Math.abs(P[i + 2] - O[i + 2]));
      if (mv / h < 0.5) d.z += dt;
      else d.z = Math.max(0, d.z - dt * 2);
      if (d.t > 45 && mv / h < 2) d.z = 9;
    }
    Du.live = live;
  };
  /* struck: the joints nearest the blow part first */
  const blow = (d, sp, i) => {
    if (d.bt && d.t >= d.bt && d.t - d.bt < 0.05) return;
    d.bt = d.t;
    const pr = clamp((sp - 6.5) / 40, 0, 0.9);
    for (let e = 0; e < JT.length; e++) {
      const near = i < 0 || JT[e][0] === i || JT[e][0] + 1 === i ? 1 : 0.35;
      if (d.J[e] && Math.random() < (pr * near) / JT[e][4]) off(d, e, 3 + sp * 0.12);
    }
    if (sp > 14 && G.t - (Du.sT || 0) > 0.06) {
      Du.sT = G.t;
      Snd.at?.('crunch', v0.set(d.P[0], d.P[1], d.P[2]), G.cam.position, 0.12, 1.7 + Math.random() * 0.5);
    }
  };
  /* PARTS as plain lists: which mesh, from, to, whose paint (1 shirt, 2 trousers) */
  const KIND = PARTS.map((p) => p[0]),
    PA = PARTS.map((p) => p[1] * 3),
    PB = PARTS.map((p) => p[2] * 3),
    PC = KIND.map((k) => (k === 'torso' || k === 'uarm' ? 1 : k === 'thigh' ? 2 : 0));
  Du.draw = () => {
    if (!Du.M) return;
    const N = {};
    for (const k in Du.M) N[k] = 0;
    const cp = G.cam.position;
    for (let i = 0; i < KIND.length; i++) {
      const M = Du.M[KIND[i]];
      if (!M.instanceColor && Du.L.length) M.setColorAt(0, WHITE);
    }
    for (const d of Du.L) {
      const { P, U } = d;
      if ((P[0] - cp.x) ** 2 + (P[1] - cp.y) ** 2 + (P[2] - cp.z) ** 2 > 640000) continue;
      for (let i = 0; i < KIND.length; i++) {
        const k = KIND[i],
          M = Du.M[k],
          u = i * 3;
        let ox, oy, oz, xx, xy, xz, yx, yy, yz, zx, zy, zz, q;
        if (!i) {
          ox = (P[6] + P[9]) / 2;
          oy = (P[7] + P[10]) / 2;
          oz = (P[8] + P[11]) / 2;
          yx = (P[0] + P[3]) / 2 - ox;
          yy = (P[1] + P[4]) / 2 - oy;
          yz = (P[2] + P[5]) / 2 - oz;
          q = 1 / (Math.sqrt(yx * yx + yy * yy + yz * yz) || 1);
          yx *= q;
          yy *= q;
          yz *= q;
          xx = P[3] - P[0];
          xy = P[4] - P[1];
          xz = P[5] - P[2];
          zx = xy * yz - xz * yy;
          zy = xz * yx - xx * yz;
          zz = xx * yy - xy * yx;
          q = 1 / (Math.sqrt(zx * zx + zy * zy + zz * zz) || 1);
          zx *= q;
          zy *= q;
          zz *= q;
          U[0] = zx;
          U[1] = zy;
          U[2] = zz;
        } else {
          const a = PA[i],
            b = PB[i];
          ox = P[a];
          oy = P[a + 1];
          oz = P[a + 2];
          yx = P[b] - ox;
          yy = P[b + 1] - oy;
          yz = P[b + 2] - oz;
          q = 1 / (Math.sqrt(yx * yx + yy * yy + yz * yz) || 1);
          yx *= q;
          yy *= q;
          yz *= q;
          /* its own turn is carried along from picture to picture */
          zx = U[u];
          zy = U[u + 1];
          zz = U[u + 2];
          q = -(zx * yx + zy * yy + zz * yz);
          zx += yx * q;
          zy += yy * q;
          zz += yz * q;
          if (zx * zx + zy * zy + zz * zz < 1e-4) {
            q = -(yy * yx + yz * yy + yx * yz);
            zx = yy + yx * q;
            zy = yz + yy * q;
            zz = yx + yz * q;
          }
          q = 1 / (Math.sqrt(zx * zx + zy * zy + zz * zz) || 1);
          zx *= q;
          zy *= q;
          zz *= q;
          U[u] = zx;
          U[u + 1] = zy;
          U[u + 2] = zz;
        }
        xx = yy * zz - yz * zy;
        xy = yz * zx - yx * zz;
        xz = yx * zy - yy * zx;
        const n = N[k]++,
          A = M.instanceMatrix.array,
          C = M.instanceColor.array,
          o = n * 16,
          c = PC[i] === 1 ? d.c1 : PC[i] ? d.c2 : WHITE;
        A[o] = xx;
        A[o + 1] = xy;
        A[o + 2] = xz;
        A[o + 3] = 0;
        A[o + 4] = yx;
        A[o + 5] = yy;
        A[o + 6] = yz;
        A[o + 7] = 0;
        A[o + 8] = zx;
        A[o + 9] = zy;
        A[o + 10] = zz;
        A[o + 11] = 0;
        A[o + 12] = ox;
        A[o + 13] = oy;
        A[o + 14] = oz;
        A[o + 15] = 1;
        C[n * 3] = c.r;
        C[n * 3 + 1] = c.g;
        C[n * 3 + 2] = c.b;
      }
    }
    for (const k in Du.M) {
      const M = Du.M[k];
      M.count = N[k];
      M.visible = N[k] > 0;
      if (N[k]) {
        /* only as many as there are, not the whole list */
        M.instanceMatrix._updateRange.count = N[k] * 16;
        M.instanceColor._updateRange.count = N[k] * 3;
        M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = !0;
      }
    }
  };
  Du.reset = () => {
    Du.L.length = 0;
    w = 0;
    if (Du.M) for (const k in Du.M) Du.M[k].visible = !1;
  };
}
