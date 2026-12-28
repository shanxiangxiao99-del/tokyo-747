/* The cabin: lining with real window openings, bins, lamps, seats and the dummies in them.
   Seats and dummies are drawn as instances; each takes the place, folding and flattening of its barrel from a small table, so they are crushed with it. */
const Cab = { on: 0, br: 0, seen: 0, S: null };
{
  const F1 = -0.62,
    F2 = 2.2,
    DOORS = [8.6, 17.8, 28.4, 41.8, 57.2],
    PIT = 0.508,
    NB = 32;
  let H = null,
    TX = null;
  Cab.load = () =>
    (Cab.ld ??= Promise.all([
      Hm.load('cabin'),
      G.again(() =>
        new THREE.ImageBitmapLoader()
          .setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
          .loadAsync('people.webp'),
      ),
    ]).then(([h, b]) => {
      H = h;
      const t = (TX = new THREE.Texture(b));
      t.flipY = !1;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.generateMipmaps = !0;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.needsUpdate = !0;
      Hm.map = t;
    }));
  Cab.load();
  /* ---------- the lining. Windows stand where the paint has them ---------- */
  const near = (s) => DOORS.some((d) => Math.abs(d - s) < 0.95);
  const WN = [];
  for (let s = 4.9; s < 61; s += PIT) if (!near(s)) WN.push([s, 0.42, 0]);
  for (let s = 8.4; s < 22.6; s += PIT) if (Math.abs(s - 14.8) > 0.9) WN.push([s, 3.12, 1]);
  /* normals shared where the surface goes on, kept apart at real edges */
  const crease = (g, c = 0.6) => {
    const P = g.attributes.position,
      N = g.attributes.normal,
      M = new Map();
    for (let i = 0; i < P.count; i++) {
      const k = Math.round(P.getX(i) * 500) + '_' + Math.round(P.getY(i) * 500) + '_' + Math.round(P.getZ(i) * 500);
      const l = M.get(k);
      l ? l.push(i) : M.set(k, [i]);
    }
    const o = new Float32Array(P.count * 3);
    for (const l of M.values())
      for (const i of l) {
        let x = 0,
          y = 0,
          z = 0;
        for (const j of l) {
          const d = N.getX(i) * N.getX(j) + N.getY(i) * N.getY(j) + N.getZ(i) * N.getZ(j);
          if (d > c) {
            x += N.getX(j);
            y += N.getY(j);
            z += N.getZ(j);
          }
        }
        const q = Math.hypot(x, y, z) || 1;
        o[i * 3] = x / q;
        o[i * 3 + 1] = y / q;
        o[i * 3 + 2] = z / q;
      }
    N.array.set(o);
    return g;
  };
  Cab.crease = crease;
  const cl = (c) => COL(c),
    LN = cl('#d9d6ce'),
    L2 = cl('#c3bfb5'),
    DA = cl('#8d8a84'),
    RV = cl('#e6e4dd'),
    BN = cl('#dedbd3'),
    B2 = cl('#b9b5ab'),
    GP = cl('#3b3a38'),
    CP = cl('#3a4757'),
    CQ = cl('#465568'),
    ST = cl('#a9adb0'),
    SD = cl('#7d8387'),
    LT = cl('#fff3dc').multiplyScalar(2.6),
    LC = cl('#dfeaff').multiplyScalar(1.7),
    AM = cl('#ffa040').multiplyScalar(1.6),
    GN = cl('#9dff9a').multiplyScalar(0.9);
  /* k: barrel, m: Mesh2 to add to, a..b: stations, sec: the hull's section, Z0 */
  Cab.inside = (k, m, a, b, sec, Z0) => {
    const X = (s, y, q = 0.945) => {
      let lo = 0,
        hi = Math.PI;
      s = clamp(s, 0, 70);
      for (let i = 0; i < 16; i++) {
        const t = (lo + hi) / 2;
        sec(s, t)[1] > y ? (lo = t) : (hi = t);
      }
      return sec(s, (lo + hi) / 2)[0] * q;
    };
    const R = RNG(k * 97 + 11),
      quad = (A, B, C, D, c, sd) => (sd > 0 ? m.quad(A, B, C, D, c) : m.quad(D, C, B, A, c));
    /* one storey: floor y, window line, how high the wall goes */
    const storey = (fl, wy, y1, s0, s1, up) => {
      s0 = Math.max(s0, a - 0.06);
      s1 = Math.min(s1, b + 0.06);
      if (s1 - s0 < 0.2) return;
      /* cells one window wide, cut where the barrel ends */
      const C = [];
      let s = s0;
      const st = WN.filter((w) => w[2] === up && w[0] > s0 - 0.3 && w[0] < s1 + 0.3).map((w) => w[0]);
      const ed = [s0];
      for (const w of st) for (const e of [w - PIT / 2, w + PIT / 2]) if (e > s0 + 0.01 && e < s1 - 0.01) ed.push(e);
      ed.push(s1);
      ed.sort((p, q) => p - q);
      for (let i = 0; i + 1 < ed.length; i++)
        if (ed[i + 1] - ed[i] > 0.02) {
          const c = (ed[i] + ed[i + 1]) / 2,
            w = st.find((q) => Math.abs(q - c) < 0.2);
          C.push([ed[i], ed[i + 1], w !== undefined && ed[i + 1] - ed[i] > PIT * 0.8 ? w : null]);
        }
      void s;
      for (const sd of [-1, 1]) {
        /* upstairs the hull closes in overhead: the lining keeps clear of the frames */
        const P = (q, y, d = 0) => [sd * (X(q, up ? y + Math.max(0, y - 2.75) * 0.17 : y) - d), y, q + Z0];
        const wall = (p, q, y0, yy, n, c) => {
          for (let i = 0; i < n; i++) {
            const u = mix(y0, yy, i / n),
              v = mix(y0, yy, (i + 1) / n);
            quad(P(p, u), P(p, v), P(q, v), P(q, u), c, sd);
          }
        };
        for (const [p, q, w] of C) {
          wall(p, q, fl, fl + 0.12, 1, DA);
          wall(p, q, fl + 0.12, wy - 0.3, 2, L2);
          quad(P(p, wy - 0.3, 0), P(p, wy - 0.285, 0.012), P(q, wy - 0.285, 0.012), P(q, wy - 0.3, 0), LN, sd);
          wall(p, q, wy + 0.3, y1, up ? 3 : 2, LN);
          if (w === null) {
            wall(p, q, wy - 0.285, wy + 0.3, 3, LN);
            continue;
          }
          /* ring round the opening, the funnel through the wall, the blind */
          const n = 16,
            O = [],
            I = [],
            Q = [],
            hs = (q - p) / 2,
            cs = (p + q) / 2;
          for (let i = 0; i < n; i++) {
            const t = (i / n) * TAU,
              c = Math.cos(t),
              e = Math.sin(t),
              r = 1 / Math.max(Math.abs(c), Math.abs(e)),
              f = (h, v) => {
                const g = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(e), 3.2), -1 / 3.2);
                return [w + c * h * g, wy + e * v * g];
              };
            const o = [cs + c * r * hs, wy + (e > 0 ? 0.3 : 0.285) * clamp(e * r, -1, 1)],
              g1 = f(0.182, 0.262),
              g2 = f(0.128, 0.188);
            O.push(P(o[0], o[1]));
            I.push(P(g1[0], g1[1], -0.012));
            Q.push([sd * X(g2[0], g2[1], 0.9985), g2[1], g2[0] + Z0]);
          }
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            quad(O[i], O[j], I[j], I[i], LN, -sd);
            quad(I[i], I[j], Q[j], Q[i], RV, -sd);
          }
          const h = R(),
            dn = h < 0.8 ? 0.025 : h < 0.93 ? 0.09 : 0.2;
          const yb = wy + 0.2,
            y2 = yb - dn,
            D = (z, y) => [sd * X(w + z, y, 0.968), y, w + z + Z0];
          quad(D(-0.15, y2), D(-0.15, yb), D(0.15, yb), D(0.15, y2), RV, sd);
          quad(D(-0.05, y2 - 0.012), D(-0.05, y2 + 0.012), D(0.05, y2 + 0.012), D(0.05, y2 - 0.012), B2, sd);
        }
      }
    };
    storey(F1, 0.42, 2.0, 8, 59.5, 0);
    storey(F2, 3.12, 4.18, 7.4, 23.4, 1);
    /* walls where a cabin ends: the flight deck door, a curtain at the stairs, the galley wall right aft */
    const bulk = (s, y0, y1, dir, col, door) => {
      if (s < a || s >= b) return;
      const n = 10,
        z = s + Z0,
        f = (y) => X(s, y) + 0.05;
      for (let i = 0; i < n; i++) {
        const u = mix(y0, y1, i / n),
          v = mix(y0, y1, (i + 1) / n);
        dir > 0 ? m.quad([-f(u), u, z], [f(u), u, z], [f(v), v, z], [-f(v), v, z], col) : m.quad([f(u), u, z], [-f(u), u, z], [-f(v), v, z], [f(v), v, z], col);
      }
      for (const [x, y, w, h, t, c] of door) m.box(x, y0 + y, z + dir * t, w, h, 0.03, c);
    };
    const WD = cl('#8a6a4b');
    bulk(7.25, F2, 4.18, 1, L2, [
      [0, 0.98, 0.78, 1.96, 0.02, LN],
      [0, 0.98, 0.7, 1.88, 0.035, L2],
      [0.26, 0.98, 0.05, 0.14, 0.07, SD],
      [0, 1.55, 0.05, 0.05, 0.055, GP],
      [0.52, 1.25, 0.13, 0.2, 0.03, GP],
    ]);
    bulk(23.1, F2, 4.18, -1, L2, [
      [0, 0.98, 0.9, 1.94, 0.02, cl('#5b2233')],
      ...[-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36].map((x, i) => [x, 0.98, 0.05, 1.92, 0.035, cl(i % 2 ? '#6b2a3d' : '#4c1b2a')]),
      [0, 2.0, 0.5, 0.09, 0.04, GN],
    ]);
    bulk(8.05, F1, 2.02, 1, L2, [
      [-1.24, 0.98, 0.8, 1.92, 0.02, cl('#5b2233')],
      [1.24, 0.98, 0.8, 1.92, 0.02, cl('#5b2233')],
      [0, 1.3, 1.2, 0.68, 0.02, GP],
      [0, 0.45, 1.3, 0.8, 0.03, WD],
    ]);
    bulk(58.55, F1, 2.02, -1, L2, [
      [-1.24, 0.98, 0.72, 1.9, 0.02, LN],
      [1.24, 0.98, 0.72, 1.9, 0.02, LN],
      ...[-0.5, 0, 0.5].flatMap((x) => [
        [x, 0.54, 0.44, 1.0, 0.02, ST],
        [x, 0.94, 0.3, 0.05, 0.05, SD],
        [x, 1.5, 0.44, 0.5, 0.02, ST],
      ]),
      [-1.24, 2.05, 0.4, 0.09, 0.04, GN],
      [1.24, 2.05, 0.4, 0.09, 0.04, GN],
    ]);
    /* carpet with a border, lights along the aisles */
    const carpet = (fl, s0, s1, ai) => {
      s0 = Math.max(s0, a - 0.06);
      s1 = Math.min(s1, b + 0.06);
      if (s1 - s0 < 0.2) return;
      const w = Math.min(X(s0, fl + 0.05), X(s1, fl + 0.05)) - 0.02,
        y = fl + 0.006;
      m.quad([-w, y, s0 + Z0], [-w, y, s1 + Z0], [w, y, s1 + Z0], [w, y, s0 + Z0], CP);
      for (const x of ai) {
        m.quad([x - 0.24, y + 0.003, s0 + Z0], [x - 0.24, y + 0.003, s1 + Z0], [x + 0.24, y + 0.003, s1 + Z0], [x + 0.24, y + 0.003, s0 + Z0], CQ);
        for (const e of [-0.255, 0.255])
          for (let s = Math.ceil(s0 / 0.42) * 0.42; s < s1; s += 0.42) {
            const z = s + Z0;
            m.quad([x + e - 0.012, y + 0.006, z], [x + e - 0.012, y + 0.006, z + 0.24], [x + e + 0.012, y + 0.006, z + 0.24], [x + e + 0.012, y + 0.006, z], GN);
          }
      }
    };
    carpet(F1, 7, 59.5, [-1.24, 1.24]);
    carpet(F2, 7.2, 23.4, [0]);
    /* bins: a curved door every metre, a rail with lamps, air and call lights below them */
    const loft = (pr, z0, z1, c, sx = 1, x0 = 0) => {
      for (let i = 0; i + 1 < pr.length; i++) {
        const A = pr[i],
          B = pr[i + 1],
          p = [x0 + sx * A[0], A[1], z0],
          q = [x0 + sx * B[0], B[1], z0],
          r = [x0 + sx * B[0], B[1], z1],
          t = [x0 + sx * A[0], A[1], z1];
        sx > 0 ? m.quad(p, q, r, t, A[2] || c) : m.quad(t, r, q, p, A[2] || c);
      }
      const f = (z, d) => {
        const o = pr.map(([x, y]) => [x0 + sx * x, y, z]);
        for (let i = 1; i + 1 < o.length; i++) (d ? m.quad(o[0], o[i], o[i + 1], o[i + 1], c) : m.quad(o[0], o[i + 1], o[i], o[i], c));
      };
      f(z0, sx > 0);
      f(z1, sx < 0);
    };
    const rows = (s0, s1, st, f) => {
      s0 = Math.max(s0, a - 0.06);
      s1 = Math.min(s1, b + 0.06);
      if (s1 - s0 < 0.06) return;
      /* cut where the barrel ends; g0, g1: there is a joint between two doors here, not a cut */
      const e = [s0];
      for (let s = Math.ceil(s0 / st - 1e-6) * st; s < s1; s += st) if (s > s0 + 0.05 && s < s1 - 0.05) e.push(s);
      e.push(s1);
      for (let i = 0; i + 1 < e.length; i++) f(e[i] + Z0, e[i + 1] + Z0, i > 0 ? 0.011 : 0, i + 2 < e.length ? 0.011 : 0);
    };
    const psu = (x, y, z0, z1, n) => {
      const L = z1 - z0;
      for (let i = 0; i < n; i++) {
        const z = z0 + (L * (i + 0.5)) / n;
        m.box(x, y, z, 0.3, 0.02, 0.2, L2);
        for (const e of [-0.1, 0, 0.1]) {
          m.cyl(x + e, y - 0.013, z - 0.035, 0.019, 0.012, 7, ST, 'y');
          m.cyl(x + e, y - 0.017, z - 0.035, 0.012, 0.01, 6, R() < 0.35 ? LT : GP, 'y');
          m.cyl(x + e, y - 0.013, z + 0.045, 0.016, 0.014, 7, GP, 'y');
        }
        m.quad([x - 0.11, y - 0.0125, z + 0.092], [x + 0.11, y - 0.0125, z + 0.092], [x + 0.11, y - 0.0125, z + 0.072], [x - 0.11, y - 0.0125, z + 0.072], AM);
      }
    };
    const c0 = Math.max(a, 9.2),
      c1 = Math.min(b, 58.4);
    if (c1 > c0) {
      const w = Math.min(X(c0, 1.3), X(c1, 1.3), 3.06),
        d = w - 3.06;
      rows(9.2, 58.4, 1.02, (z0, z1, g0, g1) => {
        const mid = (z0 + z1) / 2 - Z0,
          dr = DOORS.some((q) => Math.abs(q - mid) < 0.8);
        if (dr) {
          /* by the doors the ceiling is one piece, with lamps let into it */
          const wt = Math.min(X(z0 - Z0, 1.98), X(z1 - Z0, 1.98)) - 0.03;
          m.quad([-wt, 1.985, z1], [-wt, 1.985, z0], [wt, 1.985, z0], [wt, 1.985, z1], LN);
          for (const x of [-1.9, -1.24, 1.24, 1.9]) m.cyl(x, 1.978, (z0 + z1) / 2, 0.055, 0.012, 9, LT, 'y');
          return;
        }
        m.box(-(2.72 + d), 1.6, z0, 0.8, 0.52, 0.02, GP);
        m.box(2.72 + d, 1.6, z0, 0.8, 0.52, 0.02, GP);
        m.box(0, 1.64, z0, 1.56, 0.42, 0.02, GP);
        if (!dr)
          for (const sd of [-1, 1]) {
            const x0 = sd * d,
              pr = [
                [3.0, 1.215],
                [2.62, 1.2],
                [2.34, 1.235],
                [2.17, 1.33],
                [2.1, 1.47],
                [2.115, 1.62],
                [2.2, 1.77],
                [2.36, 1.89],
                [2.62, 1.96],
                [3.0, 1.96],
              ];
            loft(pr, z0 + g0, z1 - g1, BN, sd, x0);
            if (z1 - z0 < 0.55) continue;
            m.box(x0 + sd * 2.32, 1.222, (z0 + z1) / 2, 0.07, 0.016, 0.16, B2);
            m.box(x0 + sd * 2.32, 1.214, (z0 + z1) / 2, 0.045, 0.012, 0.1, GP);
            psu(x0 + sd * 2.72, 1.185, z0, z1, 1);
          }
        if (!dr)
          for (const sd of [-1, 1]) {
            const pr = [
              [0.0, 1.36],
              [0.62, 1.34],
              [0.86, 1.37],
              [0.98, 1.46],
              [1.0, 1.58],
              [0.95, 1.72],
              [0.82, 1.84],
              [0.6, 1.93],
              [0.0, 1.95],
            ];
            loft(pr, z0 + g0, z1 - g1, BN, sd);
            if (z1 - z0 < 0.55) continue;
            m.box(sd * 0.84, 1.362, (z0 + z1) / 2, 0.06, 0.014, 0.16, B2);
            psu(sd * 0.36, 1.335, z0, z1, 1);
          }
        /* ceiling panels over the aisles, light washing out of the gaps beside them */
        for (const sd of [-1, 1]) {
          const x = (p) => sd * p,
            c = [
              [0.72, 1.955],
              [1.1, 2.02],
              [1.5, 2.045],
              [1.95, 2.02],
              [2.4, 1.965],
            ];
          for (let i = 0; i < 4; i++) {
            const A = c[i],
              B = c[i + 1];
            sd > 0
              ? m.quad([x(A[0]), A[1], z0 + 0.004], [x(B[0]), B[1], z0 + 0.004], [x(B[0]), B[1], z1 - 0.004], [x(A[0]), A[1], z1 - 0.004], LN)
              : m.quad([x(A[0]), A[1], z1 - 0.004], [x(B[0]), B[1], z1 - 0.004], [x(B[0]), B[1], z0 + 0.004], [x(A[0]), A[1], z0 + 0.004], LN);
          }
          m.box(x(1.06), 1.965, (z0 + z1) / 2, 0.05, 0.02, z1 - z0, LC);
          m.box(x(2.05), 1.955, (z0 + z1) / 2, 0.05, 0.02, z1 - z0, LC);
        }
      });
      /* the row over the doors and the galleys, wardrobes and lavatories in the middle */
      for (const q of DOORS)
        if (q > 10 && q >= a && q < b) {
          const z = q + Z0;
          for (const sd of [-1, 1]) {
            m.box(sd * 0.55, 0.68, z, 1.06, 2.58, 1.1, sd > 0 ? L2 : cl('#b7a58c'));
            /* carts and their latches, a door with a handle */
            if (sd > 0)
              for (const e of [-1, 1]) {
                for (let i = 0; i < 3; i++) {
                  m.box(0.22 + i * 0.33, F1 + 0.53, z + e * 0.556, 0.3, 1.02, 0.02, ST);
                  m.box(0.22 + i * 0.33, F1 + 0.94, z + e * 0.572, 0.2, 0.05, 0.02, SD);
                  m.box(0.22 + i * 0.33, F1 + 0.3, z + e * 0.57, 0.24, 0.3, 0.01, cl('#8e2436'));
                  m.box(0.22 + i * 0.33, 0.9, z + e * 0.556, 0.3, 0.42, 0.02, ST);
                  m.box(0.22 + i * 0.33, 0.9, z + e * 0.572, 0.05, 0.12, 0.02, cl('#a5272f'));
                  m.box(0.22 + i * 0.33, 1.42, z + e * 0.556, 0.3, 0.4, 0.02, SD);
                }
                m.box(0.55, F1 + 1.12, z + e * 0.56, 1.02, 0.05, 0.08, SD);
              }
            else
              for (const e of [-1, 1]) {
                m.box(-0.55, 0.42, z + e * 0.556, 0.68, 1.95, 0.02, cl('#c7b79f'));
                m.box(-0.3, 0.42, z + e * 0.572, 0.05, 0.16, 0.03, ST);
                m.box(-0.55, 1.5, z + e * 0.57, 0.2, 0.05, 0.02, GN);
              }
            /* the door in the hull: a lined slab with its big handle and slide pack */
            const w2 = X(q, 0.1) - 0.05;
            m.box(sd * (w2 - 0.02), 0.22, z, 0.1, 1.66, 1.02, LN);
            m.box(sd * (w2 - 0.12), F1 + 0.42, z, 0.18, 0.55, 0.92, L2);
            m.box(sd * (w2 - 0.1), 0.6, z + 0.12, 0.05, 0.07, 0.46, cl('#b43331'));
            m.box(sd * (w2 - 0.085), 1.36, z, 0.05, 0.14, 0.42, GN);
          }
        }
    }
    /* upstairs: one aisle, small bins, a lower ceiling */
    rows(7.8, 22.4, 1.02, (z0, z1, g0, g1) => {
      const s = (z0 + z1) / 2 - Z0;
      const w = Math.min(X(z0 - Z0, 3.78), X(z1 - Z0, 3.78)),
        t = Math.min(X(z0 - Z0, 4.), X(z1 - Z0, 4.));
      if (Math.abs(s - 14.8) < 0.7) {
        m.quad([-t, 4.18, z1], [-t, 4.18, z0], [t, 4.18, z0], [t, 4.18, z1], LN);
        for (const x of [-0.6, 0.6]) m.cyl(x, 4.174, (z0 + z1) / 2, 0.055, 0.012, 9, LT, 'y');
        return;
      }
      for (const sd of [-1, 1]) {
        const pr = [
          [w, 3.72],
          [w - 0.4, 3.7],
          [w - 0.55, 3.76],
          [w - 0.6, 3.88],
          [w - 0.56, 4.02],
          [w - 0.42, 4.14],
          [t, 4.18],
        ];
        loft(pr, z0 + g0, z1 - g1, BN, sd);
        if (z1 - z0 > 0.55) psu(sd * (w - 0.22), 3.685, z0, z1, 1);
        m.box(sd * (w - 0.62), 4.18, (z0 + z1) / 2, 0.05, 0.02, z1 - z0, LC);
      }
      m.quad([-(t - 0.2), 4.21, z1], [-(t - 0.2), 4.21, z0], [t - 0.2, 4.21, z0], [t - 0.2, 4.21, z1], LN);
    });
  };
  /* ---------- a seat: 0 near, 1 far. Floor point at the origin, facing -z ---------- */
  const rb = (w, h, d, r, k = 3) => {
    const g = new THREE.BoxGeometry(2, 2, 2, k, k, k),
      P = g.attributes.position,
      N = g.attributes.normal,
      th = 1 / k,
      E = [w / 2 - r, h / 2 - r, d / 2 - r],
      c = [0, 0, 0],
      e = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
      c[0] = P.getX(i);
      c[1] = P.getY(i);
      c[2] = P.getZ(i);
      let l = 0;
      for (let j = 0; j < 3; j++) {
        const q = Math.abs(c[j]);
        e[j] = q > th + 1e-4 ? ((q - th) / (1 - th)) * Math.sign(c[j]) : 0;
        l += e[j] * e[j];
      }
      l = Math.sqrt(l) || 1;
      for (let j = 0; j < 3; j++) {
        e[j] /= l;
        c[j] = clamp(c[j] / th, -1, 1) * E[j] + e[j] * r;
      }
      P.setXYZ(i, ...c);
      N.setXYZ(i, ...e);
    }
    return g;
  };
  const tile = (n) => {
    const [x, y, w, h, t] = H.tile[n] || H.tile['t_' + n],
      [W, V] = H.tsz;
    return (u, v) => (t ? [(x + (1 - v) * h) / W, (y + u * w) / V] : [(x + u * w) / W, (y + v * h) / V]);
  };
  const seatGeo = (lod) => {
    const p = [],
      n = [],
      u = [],
      c = [],
      dg = [],
      I = [],
      v = V3(),
      m4 = new THREE.Matrix4(),
      nm = new THREE.Matrix3(),
      wh = tile('white')(0.5, 0.5);
    const add = (g, col, x, y, z, rx = 0, ry = 0, rz = 0, dye = 0, tl = null) => {
      m4.compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(1, 1, 1));
      nm.getNormalMatrix(m4);
      const o = p.length / 3,
        P = g.attributes.position,
        N = g.attributes.normal,
        U = g.attributes.uv,
        k = col.isColor ? col : COL(col),
        T = tl && tile(tl);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m4);
        p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        n.push(v.x, v.y, v.z);
        const q = T ? T(U.getX(i), U.getY(i)) : wh;
        u.push(q[0], q[1]);
        c.push(k.r, k.g, k.b);
        dg.push(dye);
      }
      for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i));
    };
    const FB = '#d8dade',
      PL = '#b9b6ae',
      DK = '#26282b',
      ti = 0.17;
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    if (lod === 1) {
      add(B(0.46, 0.13, 0.5), FB, 0, 0.43, -0.01, 0, 0, 0, 1);
      add(B(0.45, 0.66, 0.1), FB, 0, 0.82, 0.27, ti, 0, 0, 1);
      add(B(0.43, 0.7, 0.03), PL, 0, 0.83, 0.337, ti);
      add(B(0.3, 0.18, 0.08), FB, 0, 1.17, 0.325, ti, 0, 0, 1);
      add(B(0.24, 0.15, 0.09), '#dcd9d0', 0, 1.185, 0.322, ti);
      add(B(0.26, 0.17, 0.005), DK, 0, 1.03, 0.4, ti);
      add(B(0.36, 0.16, 0.012), '#3b3f45', 0, 0.565, 0.322, ti);
      for (const e of [-0.24, 0.24]) add(B(0.045, 0.05, 0.36), DK, e, 0.625, 0.03);
      add(B(0.36, 0.34, 0.05), '#5b5f63', 0, 0.2, 0.08);
    } else {
      /* 0: looked at from the next seat; 2: in the wreckage */
      const K = lod ? 3 : 5;
      add(rb(0.455, 0.135, 0.5, 0.05, K), FB, 0, 0.432, -0.01, -0.05, 0, 0, 1);
      if (!lod) add(rb(0.455, 0.05, 0.06, 0.024), FB, 0, 0.465, -0.235, 0, 0, 0, 2);
      add(rb(0.35, 0.56, 0.1, 0.045, K), FB, 0, 0.765, 0.262, ti, 0, 0, 1);
      for (const e of [-1, 1]) add(lod ? B(0.075, 0.56, 0.125) : rb(0.075, 0.56, 0.125, 0.035), FB, e * 0.19, 0.77, 0.258, ti, e * -0.22, 0, 2);
      add(lod ? B(0.44, 0.74, 0.04) : rb(0.44, 0.74, 0.045, 0.02), PL, 0, 0.83, 0.327, ti);
      /* headrest with folding wings and its cloth */
      add(rb(0.27, 0.185, 0.075, 0.032, K), FB, 0, 1.165, 0.323, ti, 0, 0, 1);
      if (!lod) for (const e of [-1, 1]) add(rb(0.07, 0.165, 0.055, 0.022), FB, e * 0.158, 1.163, 0.302, ti, e * -0.6, 0, 1);
      add(B(0.23, 0.15, 0.012), '#dcd9d0', 0, 1.187, 0.283, ti);
      add(B(0.23, 0.01, 0.07), '#dcd9d0', 0, 1.2585, 0.325, ti);
      /* on the back: screen, table, pocket with something to read */
      const back = (y, d) => [y, 0.327 + (y - 0.83) * Math.tan(ti) + d / Math.cos(ti)];
      let q = back(1.035, 0.026);
      add(lod ? B(0.29, 0.185, 0.02) : rb(0.29, 0.185, 0.02, 0.008), DK, 0, q[0], q[1], ti);
      q = back(1.035, 0.0375);
      add(new THREE.PlaneGeometry(0.255, 0.155), COL('#ffffff').multiplyScalar(lod ? 0.35 : 2.6), 0, q[0], q[1], ti, 0, 0, 0, 'ife');
      q = back(0.8, 0.03);
      add(lod ? B(0.4, 0.24, 0.02) : rb(0.4, 0.24, 0.02, 0.008), '#c7c4bc', 0, q[0], q[1], ti);
      q = back(0.925, 0.045);
      add(B(0.05, 0.022, 0.016), DK, 0, q[0], q[1], ti);
      q = back(0.6, 0.043);
      add(new THREE.PlaneGeometry(0.15, 0.2), '#ffffff', -0.07, q[0] + 0.02, q[1] - 0.006, ti, 0, 0.05, 0, 'mag');
      add(new THREE.PlaneGeometry(0.14, 0.19), '#ffffff', 0.075, q[0] + 0.012, q[1] - 0.004, ti, 0, -0.04, 0, 'card');
      q = back(0.565, 0.05);
      add(B(0.38, 0.17, 0.02), '#3b3f45', 0, q[0], q[1], ti);
      /* arms, legs, belt */
      for (const e of [-0.24, 0.24]) {
        add(lod ? B(0.05, 0.045, 0.37) : rb(0.05, 0.045, 0.37, 0.018), DK, e, 0.628, 0.02);
        add(B(0.026, 0.19, 0.3), PL, e, 0.515, 0.07);
      }
      for (const e of [-0.15, 0.15]) {
        add(B(0.03, 0.36, 0.035), '#8d9194', e, 0.2, -0.14, -0.25);
        add(B(0.03, 0.36, 0.035), '#8d9194', e, 0.2, 0.16, 0.25);
        add(B(0.045, 0.03, 0.52), '#6d7174', e, 0.02, 0.0);
      }
      add(B(0.38, 0.04, 0.4), '#4b4f54', 0, 0.345, 0.02);
      for (const e of [-1, 1]) {
        add(B(0.05, 0.008, 0.2), '#3e434a', e * 0.2, 0.6, 0.06, -0.55, 0, 0);
        add(B(0.19, 0.008, 0.05), '#3e434a', e * 0.105, 0.668, -0.03, 0.5, 0, e * -0.24);
      }
      add(B(0.07, 0.022, 0.055), '#c3c8cb', 0, 0.695, -0.035, 0.5);
    }
    const g = new THREE.BufferGeometry(),
      f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
    f('position', p, 3);
    f('normal', n, 3);
    f('uv', u, 2);
    f('color', c, 3);
    f('dg', dg, 1);
    g.setIndex(I);
    return g;
  };
  Cab.seatGeo = seatGeo;
  /* three seats in a row, dyed, about their middle: what flies out of a burst barrel */
  Cab.row = () => {
    const g = seatGeo(2),
      n = g.attributes.position.count,
      o = new THREE.BufferGeometry(),
      D = [COL('#ffffff'), COL('#2b3a56'), COL('#7c2a3a')],
      J = [];
    for (const k of ['position', 'normal', 'uv', 'color']) {
      const s = g.attributes[k].itemSize,
        q = g.attributes[k].array,
        z = new Float32Array(q.length * 3);
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < n; i++)
          for (let j = 0; j < s; j++) {
            let v = q[i * s + j];
            if (k === 'position') v += j === 0 ? (r - 1) * 0.48 : j === 1 ? -0.4 : 0;
            if (k === 'color') v *= [D[g.attributes.dg.getX(i)].r, D[g.attributes.dg.getX(i)].g, D[g.attributes.dg.getX(i)].b][j];
            z[(r * n + i) * s + j] = v;
          }
      o.setAttribute(k, new THREE.BufferAttribute(z, s));
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < g.index.count; i++) J.push(r * n + g.index.getX(i));
    o.setIndex(J);
    return o;
  };
  /* a dummy with everything the shader wants: dye group, the bracing pose, how much each corner swings */
  const manGeo = (k) => {
    const g = Hm.geo(H, k),
      d = H.m[k],
      n = d.nv,
      A = (T, o, c) => new T(H.b, H.o + o, c);
    g.setAttribute('dg', new THREE.BufferAttribute(new Float32Array(A(Uint8Array, d.g, n)), 1));
    if (d.p2 !== undefined) {
      const q = A(Uint16Array, d.p2, n * 3),
        o8 = A(Int8Array, d.n2, n * 2),
        p = new Float32Array(n * 3),
        m = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) p[i] = H.lo2[i % 3] + (q[i] / 65535) * H.sz2[i % 3];
      for (let i = 0; i < n; i++) {
        let x = o8[i * 2] / 127,
          y = o8[i * 2 + 1] / 127;
        const z = 1 - Math.abs(x) - Math.abs(y);
        if (z < 0) {
          const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
          y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1);
          x = a;
        }
        const l = Math.hypot(x, y, z) || 1;
        m.set([x / l, y / l, z / l], i * 3);
      }
      g.setAttribute('p2', new THREE.BufferAttribute(p, 3));
      g.setAttribute('n2', new THREE.BufferAttribute(m, 3));
      g.setAttribute('bw', new THREE.BufferAttribute(A(Uint8Array, d.b, n * 2), 2, !0));
    }
    return g;
  };
  Cab.manGeo = manGeo;
  /* what they wear; each takes a colour by his number */
  const TOP = ['#5a6478', '#8d9a86', '#b84f42', '#a9bdd6', '#e8e2d6', '#d8b94a', '#2f4a63', '#6a3b52', '#4f6b58', '#c9c9cc', '#33363c', '#a87f5a'],
    BOT = ['#53698c', '#3d4a63', '#8a7f6c', '#2b2d33', '#6e7480', '#4a5a78', '#a09278', '#3b3f3a'],
    SHO = ['#e4e4e2', '#7a5238', '#2a2a2c', '#b9bcc2'];
  Cab.TOP = TOP;
  Cab.BOT = BOT;
  const U = (Cab.U = {
    tBr: { value: null },
    uBr: { value: 0 },
    uPv: { value: V4(1.2, 0.1, 0.6, 0.14) },
    uTop: { value: TOP.map((c) => COL(c)) },
    uBot: { value: BOT.map((c) => COL(c)) },
    uSho: { value: SHO.map((c) => COL(c)) },
  });
  /* the barrel's own folding, but with its numbers read from the table */
  const head = (VS, man) =>
    `attribute vec4 iS,iT;attribute float dg;uniform highp sampler2D tBr;uniform float uBr;uniform vec4 uPv;uniform vec3 uTop[12],uBot[8],uSho[4];varying vec3 vDy;varying float vBn;
${man ? 'attribute vec3 p2,n2;attribute vec2 bw;' : ''}
` +
    VS.replace('uniform vec4 uC0,uC1,uK0,uK1;', 'vec4 uC0,uC1,uK0,uK1;') +
    `
vec4 brl(int c){return texelFetch(tBr,ivec2(c,int(iS.w+.5)),0);}
vec3 bend(vec3 p,vec3 dm,vec2 w,float sd,bool nr){float a=dm.x*(.72+.5*sd)*w.x,b=dm.x*.6*w.y;vec2 o=nr?vec2(0.):uPv.xy;vec2 q=p.yz-o;float c=cos(b),s=sin(b);p.yz=o+vec2(c*q.x+s*q.y,c*q.y-s*q.x);o=nr?vec2(0.):uPv.zw;q=p.yz-o;c=cos(a);s=sin(a);p.yz=o+vec2(c*q.x+s*q.y,c*q.y-s*q.x);if(!nr)p.x+=dm.y*((p.y-uPv.z)*w.x+(p.y-uPv.x)*min(w.y,0.));return p;}
`;
  /* rows: 0 main cabin, 1 front, 2 upstairs */
  const UC = {
    uTop: { value: [...Array(12)].map((_, i) => COL(['#2b3a56', '#4a4d55', '#5b463b'][i % 3])) },
    uBot: { value: [...Array(8)].map((_, i) => COL(['#7c2a3a', '#33363d', '#3f3029'][i % 3])) },
  };
  /* what falls out of the ceiling: a yellow cup on two hoses. Folded away it is nothing but a point behind its flap */
  const UM = { uBr: { value: 0 }, uPv: { value: V4(1.83, -0.06, 0.6, 0.14) } };
  const maskGeo = () => {
    const q = [],
      n = [],
      c = [],
      I = [],
      v = V3(),
      add = (g, col, x, y, z, rx = 0, rz = 0) => {
        g.rotateX(rx);
        g.rotateZ(rz);
        const o = q.length / 3,
          k = COL(col),
          P = g.attributes.position,
          N = g.attributes.normal;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i);
          q.push(v.x + x, v.y + y, v.z + z);
          n.push(N.getX(i), N.getY(i), N.getZ(i));
          c.push(k.r, k.g, k.b);
        }
        for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i));
      };
    add(new THREE.CylinderGeometry(0.036, 0.05, 0.075, 12, 1, !0), '#e9b51c', 0, 1.13, -0.06, 0.5);
    add(new THREE.CylinderGeometry(0.004, 0.036, 0.012, 12), '#c8960f', 0, 1.17, -0.04, 0.5);
    add(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 12, 1, !0), '#f3efe2', 0, 1.098, -0.078, 0.5);
    add(new THREE.BoxGeometry(0.07, 0.15, 0.022), '#d8dcdc', 0.012, 1.05, 0.0, 0.12, 0.1);
    for (const e of [-0.011, 0.011]) add(new THREE.CylinderGeometry(0.0032, 0.0032, 0.68, 5, 1, !0), '#cfd6d8', e, 1.5, -0.052, 0.02, e * 1.4);
    add(new THREE.BoxGeometry(0.1, 0.004, 0.1), '#b9b5ab', 0.09, 1.82, -0.06, 0, -1.1);
    const g = new THREE.BufferGeometry(),
      m = q.length / 3,
      p = new Float32Array(m * 3),
      w = new Float32Array(m * 2),
      f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), s));
    for (let i = 0; i < m; i++) {
      p.set([0, 1.84, -0.06], i * 3);
      w[i * 2 + 1] = q[i * 3 + 1] > 1.8 && c[i * 3] < 0.6 ? 0 : -1.5;
    }
    const wh = tile('white')(0.5, 0.5),
      u = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) u.set(wh, i * 2);
    f('position', p, 3);
    f('normal', n, 3);
    f('uv', u, 2);
    f('color', c, 3);
    f('dg', new Float32Array(m), 1);
    f('p2', q, 3);
    f('n2', n, 3);
    f('bw', w, 2);
    g.setIndex(I);
    return g;
  };
  const inst = (m, man, ex = null) => {
    const old = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      old?.call(m, s, r);
      Object.assign(s.uniforms, U, { uCut: Wr.U.uCut, uLit: Dm.U.uLit }, ex || (man ? {} : UC));
      const nn = !m.isMeshDepthMaterial;
      s.vertexShader =
        head(Wr.VS, man) +
        s.vertexShader
          .replace(
            nn ? '#include <beginnormal_vertex>' : '#include <uv_nothing>',
            `vec4 bD=brl(5);float br=uBr*step(iT.y,1.5);
vec3 objectNormal=${man ? 'normalize(mix(normal,n2,br))' : 'normal'};
${man ? 'objectNormal=bend(objectNormal,bD.xyz*(1.-.7*br),bw,iT.x,true);' : ''}
{vec4 a=brl(0),b=brl(1),c=brl(2);objectNormal=vec3(dot(a.xyz,objectNormal),dot(b.xyz,objectNormal),dot(c.xyz,objectNormal));}`,
          )
          .replace(
            '#include <begin_vertex>',
            `${nn ? '' : 'vec4 bD=brl(5);float br=uBr*step(iT.y,1.5);'}
vec3 transformed=${man ? 'mix(position,p2,br)' : 'position'};
${man ? 'transformed=bend(transformed,bD.xyz*(1.-.7*br),bw,iT.x,false);' : ''}
transformed+=iS.xyz;uC0=brl(3);uC1=brl(4);uK0=vec4(0.);uK1=vec4(0.);wreck(transformed);
{vec4 a=brl(0),b=brl(1),c=brl(2),q=vec4(transformed,1.);transformed=vec3(dot(a,q),dot(b,q),dot(c,q));}
vBn=bD.w;{int i=int(iT.z+.5);vDy=dg<.5?vec3(1.):dg<1.5?uTop[i%12]:dg<2.5?uBot[(i/12)%8]:dg<3.5?vec3(.86,.88,.92):uSho[i%4];}`,
          );
      s.fragmentShader =
        'uniform float uLit;uniform vec4 uCut;varying vec3 vRt,vDy;varying float vFold,vBn;\n' +
        s.fragmentShader
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit*.8;')
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\nif(uCut.w>.5&&vRt.x*uCut.x>uCut.y)discard;diffuseColor.rgb*=vDy;diffuseColor.rgb*=1.-.9*clamp(vBn,0.,1.);',
          )
          .replace(
            '#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\n' + (nn ? '' : 'if(uCut.w>.5&&vRt.x*uCut.x>uCut.y)discard;'),
          );
    };
    const k = m.customProgramCacheKey?.() || '';
    m.customProgramCacheKey = () => k + 'cab' + (man ? 1 : 0) + (ex ? 'm' : '');
    return m;
  };
  const MAX = 520;
  const make1 = (g, mt, dm, n) => {
    const q = new THREE.InstancedBufferGeometry();
    q.index = g.index;
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage),
      b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    q.setAttribute('iS', a);
    q.setAttribute('iT', b);
    q.instanceCount = 0;
    const o = new THREE.Mesh(q, mt);
    o.customDepthMaterial = dm;
    o.frustumCulled = !1;
    o.castShadow = o.receiveShadow = !0;
    Cab.g.add(o);
    return { o, q, a, b, n: 0, max: n };
  };
  Cab.make = () => {
    Cab.g = new THREE.Group();
    Cab.g.visible = !1;
    G.scene.add(Cab.g);
    const t = (U.tBr.value = new THREE.DataTexture(new Float32Array(8 * NB * 4), 8, NB, THREE.RGBAFormat, THREE.FloatType));
    t.needsUpdate = !0;
    const std = (o) => Jet.lib.patch(new THREE.MeshStandardMaterial({ map: TX, vertexColors: !0, side: THREE.DoubleSide, ...o })),
      wrap = (m, k) => {
        const f = m.customProgramCacheKey;
        void f;
        m.customProgramCacheKey = () => 'jc' + k;
        return m;
      };
    const mm = inst(wrap(std({ roughness: 0.72, alphaTest: 0.5 }), 1), !0),
      ms = inst(wrap(std({ roughness: 0.82 }), 2), !1),
      dep = (man) =>
        inst(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), man);
    const dm = dep(!0),
      ds = dep(!1);
    const mk = inst(wrap(std({ roughness: 0.5 }), 3), !0, UM);
    Cab.M = { mm, ms, mk };
    const B = Wr.seats;
    B.forEach((s, i) => {
      s.i = i;
      s.v = Math.floor(hashI(i, 3, 11) * 6) % 6;
      /* nobody has the magazine under his nose at the same row twice in a row; window people sit by the window */
      if (s.v === 5 && Math.abs(s.x) < 2.6 && s.y < 1) s.v = 2;
      s.c = Math.floor(hashI(i, 5, 17) * 96);
      s.sd ??= hashI(s.k, i, 7);
      s.out = 0;
    });
    const cnt = (v) => Math.min(MAX, B.filter((s) => s.v === v).length + 2);
    Cab.L = [];
    for (let v = 0; v < 6; v++)
      Cab.L.push([make1(manGeo('s' + v + '0'), mm, dm, cnt(v)), make1(manGeo('s' + v + '1'), mm, dm, cnt(v))]);
    Cab.C = [make1(seatGeo(0), ms, ds, B.length), make1(seatGeo(1), ms, ds, B.length)];
    Cab.K = make1(maskGeo(), mk, null, 220);
    Cab.K.o.castShadow = !1;
  };
  /* thrown out of the hull: the seats stay, the ones in them do not */
  Cab.take = (p, r, n) => {
    const o = [];
    for (const s of Wr.seats) {
      if (s.out || o.length >= n) continue;
      const f = Wr.fus[s.k];
      wp(s, f, v1);
      if (v1.distanceToSquared(p) < r * r && Math.random() < 0.6) {
        s.out = 1;
        o.push({ s, p: v1.clone(), q: f.q.clone() });
      }
    }
    return o;
  };
  /* a stretch of cabin floor is torn away: its seats go with it */
  Cab.rip = (p, r, n) => {
    const o = [];
    for (const s of Wr.seats) {
      if (s.gone || o.length >= n) continue;
      wp(s, Wr.fus[s.k], v1);
      if (v1.distanceToSquared(p) < r * r) {
        s.gone = 1;
        o.push({ s, p: v1.clone(), out: s.out });
        s.out = 1;
      }
    }
    return o;
  };
  Cab.reset = () => {
    for (const s of Wr.seats) s.out = s.gone = 0;
    for (const f of Wr.fus) {
      f.th?.fill(0);
      f.u.uDm.value.set(0, 0, 0, 0);
    }
    Cab.br = 0;
    Cab.drop = 0;
    UM.uBr.value = 0;
  };
  /* belted bodies swing with what the frame does */
  const lz = V3(),
    q1 = new THREE.Quaternion();
  Cab.step = (dt) => {
    if (!(dt > 0)) return;
    /* a hard blow opens the flaps over the seats; they can also be let go by hand (Cab.drop = 1) */
    if (Cab.drop) UM.uBr.value = Math.min(1, UM.uBr.value + dt * 2.6);
    else if (!Wr.sled) for (const f of Wr.fus) if (f.on && f.a && f.a.lengthSq() > 4900) Cab.drop = 1;
    if (Wr.sled) return;
    for (const f of Wr.fus) {
      if (!f.on || !f.th) continue;
      lz.copy(f.a || lz.set(0, 0, 0)).applyQuaternion(q1.copy(f.q).invert());
      const h = f.th;
      let n = Math.ceil(dt / 0.004);
      const d = dt / n;
      while (n--) {
        h[1] += (clamp(lz.z, -60, 120) * 7 + Math.max(0, lz.y) * 2.2 - h[0] * 160 - h[1] * 11) * d;
        h[0] += h[1] * d;
        if (h[0] > 1.42) {
          h[0] = 1.42;
          h[1] *= -0.2;
        }
        if (h[0] < -0.2) {
          h[0] = -0.2;
          h[1] *= -0.2;
        }
        h[3] += (clamp(-lz.x, -60, 60) * 4 - h[2] * 160 - h[3] * 11) * d;
        h[2] = clamp(h[2] + h[3] * d, -0.7, 0.7);
      }
      f.u.uDm.value.set(h[0], h[2], 0, 0);
    }
  };
  const v1 = V3(),
    v2 = V3(),
    dir = V3();
  const wp = (s, f, o) => o.set(s.x, s.y + 0.9, s.z).applyQuaternion(f.g.quaternion).add(f.g.position);
  /* seen: only when the hull is cut open, broken, or the eye is inside it. near: metres within which everything is drawn in full */
  Cab.draw = (cam) => {
    if (!Cab.g) return;
    if (Fj.on) return void (Cab.g.visible = false);
    const cut = Wr.U.uCut.value.w > 0.5;
    let on = Wr.on && Wr.group.visible && (cut || Cab.seen || Wr.broken > 0 || Dm.hole);
    const F = Wr.fus,
      fl = S.alive && !Wr.on && !Ct.on;
    if (fl && (Wk.on || (Dm.hole && !Dm.pit))) {
      /* still flying: the barrels are where the aircraft is */
      on = !0;
      for (const f of F) {
        f.g.quaternion.copy(S.q);
        f.g.position.copy(S.pos);
        f.p.copy(f.c).applyQuaternion(S.q).add(S.pos);
        /* what the last crash folded is smooth again */
        const u = f.u;
        if (u.uC0.value.z || u.uK0.value.x || u.uK1.value.x || u.uC1.value.w) {
          u.uC0.value.z = 0;
          u.uC1.value.set(0, -1, 99, 0);
          u.uC2.value.x = u.uC2.value.y = u.uC2.value.w = 0;
          u.uK0.value.set(0, 0, 0, 0);
          u.uK1.value.set(0, 0, 0, 0);
        }
      }
    }
    if (Wr.on && !on) {
      /* the eye inside a barrel */
      for (const f of F)
        if (f.on) {
          v1.copy(cam.position).sub(f.g.position).applyQuaternion(q0.copy(f.g.quaternion).invert());
          if (v1.z > f.z0 && v1.z < f.z0 + f.L && Math.abs(v1.x) < 3.3 && v1.y > -4 && v1.y < 5) {
            on = !0;
            break;
          }
        }
    }
    if (on) {
      let n = 1e9;
      for (const f of F) if (f.on || fl) n = Math.min(n, f.p.distanceToSquared(cam.position));
      if (n > 420 * 420) on = !1;
    }
    Cab.g.visible = on;
    if (!on) return;
    const T = U.tBr.value,
      D = T.image.data;
    F.forEach((f, k) => {
      const e = f.g.matrixWorld.compose(f.g.position, f.g.quaternion, f.g.scale).elements,
        o = k * 32,
        c0 = f.u.uC0.value,
        c1 = f.u.uC1.value,
        d = f.u.uDm.value;
      D.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], o);
      D.set([c0.x, c0.y, c0.z, c0.w, c1.x, c1.y, c1.z, c1.w, d.x, d.y, 0, f.u.uC2.value.y], o + 12);
    });
    T.needsUpdate = !0;
    U.uBr.value = Cab.br;
    cam.getWorldDirection(dir);
    const all = [...Cab.L.flat(), ...Cab.C, Cab.K];
    for (const l of all) l.n = 0;
    const put = (l, s, k) => {
      if (l.n >= l.max) return;
      const o = l.n++ * 4;
      l.a.array[o] = s.x;
      l.a.array[o + 1] = s.y;
      l.a.array[o + 2] = s.z;
      l.a.array[o + 3] = s.k;
      l.b.array[o] = s.sd;
      l.b.array[o + 1] = s.lk ? 2 : 1;
      l.b.array[o + 2] = k;
    };
    const px = 1 / Math.tan((cam.fov * DEG) / 2);
    for (const s of Wr.seats) {
      const f = F[s.k];
      if (s.gone) continue;
      if (!fl && (!f.on || !f.g.visible || (cut && s.x < -0.4))) continue;
      wp(s, f, v2);
      v2.sub(cam.position);
      const d = v2.length(),
        z = v2.dot(dir);
      if (z < -1.2 || d * Math.cos(Math.atan2(cam.aspect || 1.8, px) + 0.12) > z + 1.6) continue;
      const near = d < 4.8 * Math.max(1, px * 0.7) ? 0 : 1;
      if (d > 260) continue;
      {
        const r = s.y > 1 ? 2 : s.z < -14 ? 1 : 0;
        put(Cab.C[near], s, r + 12 * r);
      }
      if (!s.out) put(Cab.L[s.v][near], s, s.c);
      if (UM.uBr.value > 0 && d < 14) put(Cab.K, s, 0);
    }
    for (const l of all) {
      l.q.instanceCount = l.n;
      l.o.visible = l.n > 0;
      if (!l.n) continue;
      for (const a of [l.a, l.b]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, l.n * 4);
        a.needsUpdate = !0;
      }
    }
    Cab.cnt = all.reduce((a, l) => a + (l.n * l.q.index.count) / 3, 0);
  };
  const q0 = new THREE.Quaternion();
}
