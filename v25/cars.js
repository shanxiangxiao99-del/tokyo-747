/* Traffic. Near the camera every car is a modelled vehicle that drives in its lane; further away the road shader paints them.
   Around a crash they become rigid bodies: thrown, rolled, crushed, and shedding doors, wheels, bonnets and glass. */
const Cars = { TT: 0, k: 1, D: [], C: [] };
{
  const q0 = G.level,
    RN = q0 > 1 ? 430 : q0 ? 290 : 0,
    MAXN = q0 > 1 ? 760 : 420,
    MAXD = q0 > 1 ? 390 : 200,
    PD = 21,
    fr = (x) => x - Math.floor(x),
    F = Math.fround,
    rn = () => Math.random() - 0.5;
  /* same hash as the road shader, in single precision, so both agree about which cars exist */
  const h1 = (x, y) => {
    const a = F(fr(F(F(x) * F(0.1031)))),
      b = F(fr(F(F(y) * F(0.1031))));
    const d = F(F(a * F(b + F(33.33))) + F(b * F(a + F(33.33))) + F(a * F(a + F(33.33))));
    return fr(F(F(F(a + d) + F(b + d)) * F(a + d)));
  };
  /* ---------- models: a skin stretched over cross-sections ---------- */
  const T = [
    {
      k: 'sedan',
      f: 0.23,
      L: 4.7,
      W: 1.82,
      wb: 2.78,
      r: 0.33,
      top: [
        [-2.35, 0.6],
        [-2.31, 0.9],
        [-1.95, 1.04],
        [-1.45, 1.09],
        [-0.8, 1.4],
        [-0.25, 1.455],
        [0.3, 1.42],
        [1.02, 1.02],
        [1.7, 0.95],
        [2.12, 0.84],
        [2.31, 0.66],
        [2.35, 0.5],
      ],
      cab: [1.02, 0.3, -0.78, -1.45],
      B: -0.22,
      D: [0.78, -1.06],
    },
    {
      k: 'taxi',
      f: 0.15,
      L: 4.4,
      W: 1.7,
      wb: 2.75,
      r: 0.32,
      top: [
        [-2.2, 0.55],
        [-2.17, 1.05],
        [-2.05, 1.58],
        [-1.6, 1.71],
        [-0.3, 1.75],
        [0.38, 1.67],
        [1.08, 1.13],
        [1.6, 1.03],
        [2.02, 0.88],
        [2.17, 0.65],
        [2.2, 0.5],
      ],
      cab: [1.08, 0.38, -1.7, -2.1],
      B: -0.1,
      D: [0.85, -1.25],
    },
    {
      k: 'kei',
      f: 0.17,
      L: 3.4,
      W: 1.475,
      wb: 2.5,
      r: 0.29,
      top: [
        [-1.7, 0.5],
        [-1.68, 1.1],
        [-1.6, 1.67],
        [-1.25, 1.77],
        [0.2, 1.79],
        [0.62, 1.7],
        [1.12, 1.13],
        [1.42, 1.02],
        [1.63, 0.8],
        [1.7, 0.5],
      ],
      cab: [1.12, 0.62, -1.3, -1.62],
      B: -0.15,
      D: [0.75, -1.1],
    },
    {
      k: 'suv',
      f: 0.15,
      L: 4.6,
      W: 1.86,
      wb: 2.69,
      r: 0.37,
      top: [
        [-2.3, 0.6],
        [-2.25, 1.06],
        [-2, 1.48],
        [-1.5, 1.62],
        [-0.3, 1.68],
        [0.28, 1.62],
        [1, 1.17],
        [1.7, 1.08],
        [2.1, 0.95],
        [2.27, 0.7],
        [2.3, 0.52],
      ],
      cab: [1, 0.28, -1.6, -2.05],
      B: -0.2,
      D: [0.8, -1.15],
    },
    {
      k: 'van',
      f: 0.08,
      L: 4.85,
      W: 1.7,
      wb: 2.57,
      r: 0.33,
      top: [
        [-2.42, 0.5],
        [-2.4, 1.2],
        [-2.34, 1.85],
        [-2, 1.97],
        [1.05, 1.98],
        [1.45, 1.9],
        [2.02, 1.22],
        [2.28, 1.02],
        [2.4, 0.78],
        [2.42, 0.5],
      ],
      cab: [2.02, 1.45, -2.1, -2.36],
      B: 0.55,
      D: [1.45, -0.65],
    },
    {
      k: 'truck',
      f: 0.05,
      L: 6.6,
      W: 2.1,
      wb: 3.6,
      r: 0.4,
      top: [
        [1.55, 0.62],
        [1.58, 1.4],
        [1.64, 2.1],
        [1.8, 2.24],
        [2.6, 2.26],
        [2.85, 2.16],
        [3.12, 1.4],
        [3.24, 1.05],
        [3.3, 0.6],
      ],
      cab: [3.12, 2.85, 1.7, 1.6],
      B: 9,
      D: [2.75, 1.7],
      box: 1,
    },
    {
      k: 'bus',
      f: 0.03,
      L: 10.6,
      W: 2.49,
      wb: 5.2,
      r: 0.48,
      top: [
        [-5.3, 0.5],
        [-5.28, 1.2],
        [-5.2, 2.86],
        [-4.9, 3.03],
        [4.75, 3.05],
        [5.08, 2.93],
        [5.24, 1.25],
        [5.29, 0.9],
        [5.3, 0.5],
      ],
      cab: [5.24, 5.08, -5, -5.22],
      B: 9,
      D: [4.4, 3.2],
      bus: 1,
    },
    {
      k: 'fire',
      f: 0.018,
      L: 7.9,
      W: 2.35,
      wb: 4.3,
      r: 0.46,
      top: [
        [1.7, 0.62],
        [1.72, 1.5],
        [1.76, 2.45],
        [1.95, 2.62],
        [3.2, 2.64],
        [3.55, 2.54],
        [3.82, 1.5],
        [3.9, 1.1],
        [3.95, 0.6],
      ],
      cab: [3.82, 3.55, 1.9, 1.74],
      B: 9,
      D: [3.4, 2],
      box: 2,
      col: '#b3151a',
      zx: 0.2,
    },
    {
      k: 'tank',
      f: 0.022,
      L: 8.8,
      W: 2.4,
      wb: 5.2,
      r: 0.46,
      top: [
        [2.6, 0.62],
        [2.64, 1.5],
        [2.7, 2.4],
        [2.9, 2.56],
        [3.7, 2.58],
        [4, 2.46],
        [4.26, 1.5],
        [4.34, 1.1],
        [4.4, 0.6],
      ],
      cab: [4.26, 4, 2.8, 2.66],
      B: 9,
      D: [3.9, 2.75],
      box: 3,
      col: '#e4e6e4',
      zx: 0.2,
    },
    {
      k: 'trash',
      f: 0.024,
      L: 6.3,
      W: 2.15,
      wb: 3.4,
      r: 0.41,
      top: [
        [1.35, 0.62],
        [1.38, 1.4],
        [1.44, 2.12],
        [1.62, 2.26],
        [2.4, 2.28],
        [2.68, 2.18],
        [2.96, 1.4],
        [3.08, 1.05],
        [3.15, 0.6],
      ],
      cab: [2.96, 2.68, 1.5, 1.4],
      B: 9,
      D: [2.6, 1.5],
      box: 4,
      col: '#5fa8c4',
      zx: 0.2,
    },
    {
      k: 'school',
      f: 0.018,
      L: 8.9,
      W: 2.35,
      wb: 4.4,
      r: 0.46,
      top: [
        [-4.45, 0.5],
        [-4.43, 1.2],
        [-4.36, 2.78],
        [-4.1, 2.94],
        [3.95, 2.95],
        [4.25, 2.84],
        [4.4, 1.25],
        [4.44, 0.9],
        [4.45, 0.5],
      ],
      cab: [4.4, 4.25, -4.15, -4.38],
      B: 9,
      D: [3.6, 2.5],
      bus: 1,
      col: '#e2a010',
      zx: 0.1,
    },
    {
      k: 'ambu',
      f: 0.02,
      L: 5.35,
      W: 1.89,
      wb: 3.1,
      r: 0.34,
      top: [
        [-2.67, 0.5],
        [-2.65, 1.2],
        [-2.6, 2.2],
        [-2.3, 2.36],
        [1.1, 2.36],
        [1.5, 2.12],
        [2.2, 1.3],
        [2.48, 1.08],
        [2.64, 0.8],
        [2.67, 0.5],
      ],
      cab: [2.2, 1.5, -2.35, -2.62],
      B: 0.65,
      D: [1.6, -0.7],
      col: '#f1f2f0',
      van: 1,
    },
    {
      k: 'mixer',
      f: 0.02,
      L: 7.6,
      W: 2.4,
      wb: 4.2,
      r: 0.46,
      top: [
        [1.9, 0.62],
        [1.94, 1.5],
        [2, 2.3],
        [2.2, 2.46],
        [3, 2.48],
        [3.3, 2.36],
        [3.56, 1.5],
        [3.7, 1.1],
        [3.8, 0.6],
      ],
      cab: [3.56, 3.3, 2.1, 1.96],
      B: 9,
      D: [3.2, 2.05],
      box: 5,
      col: '#d8d6cf',
      zx: 0.2,
    },
    {
      k: 'kei2',
      f: 0.05,
      L: 3.4,
      W: 1.475,
      wb: 1.95,
      r: 0.27,
      top: [
        [0.28, 0.5],
        [0.3, 1.1],
        [0.34, 1.68],
        [0.5, 1.77],
        [1.05, 1.78],
        [1.25, 1.7],
        [1.58, 1.05],
        [1.66, 0.8],
        [1.7, 0.5],
      ],
      cab: [1.58, 1.25, 0.4, 0.3],
      B: 9,
      D: [1.2, 0.42],
      box: 6,
      col: '#e6e7e4',
      zx: 0.05,
    },
    {
      k: 'police',
      f: 0.012,
      L: 4.85,
      W: 1.8,
      wb: 2.85,
      r: 0.33,
      top: [
        [-2.42, 0.6],
        [-2.38, 0.9],
        [-2, 1.04],
        [-1.5, 1.09],
        [-0.82, 1.41],
        [-0.25, 1.47],
        [0.32, 1.43],
        [1.05, 1.02],
        [1.75, 0.95],
        [2.18, 0.84],
        [2.38, 0.66],
        [2.42, 0.5],
      ],
      cab: [1.05, 0.32, -0.8, -1.5],
      B: -0.22,
      D: [0.8, -1.08],
      col: '#0c0d0f',
    },
  ];
  const BH = (t) =>
    t.bus
      ? 1.02
      : t.box && t.k !== 'kei2'
        ? 1.32
        : t.k === 'kei2'
          ? 1
          : t.k === 'van' || t.k === 'ambu'
            ? 1.12
            : t.k === 'kei'
              ? 1.06
              : t.k === 'taxi'
                ? 1.05
                : t.k === 'suv'
                  ? 1.08
                  : 0.95;
  const lerpT = (a, z) => {
    if (z <= a[0][0]) return a[0][1];
    for (let i = 1; i < a.length; i++)
      if (z <= a[i][0]) {
        const t = (z - a[i - 1][0]) / (a[i][0] - a[i - 1][0]);
        return mix(a[i - 1][1], a[i][1], t);
      }
    return a.at(-1)[1];
  };
  const smooth = (a, z) => (lerpT(a, z - 0.09) + lerpT(a, z) * 2 + lerpT(a, z + 0.09)) / 4;
  const model = (t) => {
    const p = [],
      k = [],
      I = [],
      n = 52,
      z0 = t.top[0][0],
      z1 = t.top.at(-1)[0],
      hw = t.W / 2,
      [zA, zF, zR, zC] = t.cab,
      bh = BH(t);
    const Z = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        e = 0.5 - 0.5 * Math.cos(u * Math.PI);
      Z.push(mix(z0, z1, mix(u, e, 0.45)));
    }
    const M = 11;
    for (const z of Z) {
      const tp = smooth(t.top, z),
        e0 = Math.min(1, (z - z0) / 0.42),
        e1 = Math.min(1, (z1 - z) / 0.55),
        sq = Math.pow(Math.max(0, 1 - (1 - Math.min(e0, 1)) ** 2), 0.5),
        sf = Math.pow(Math.max(0, 1 - (1 - Math.min(e1, 1)) ** 2), 0.5),
        w = hw * mix(0.8, 1, sq) * mix(0.7, 1, sf),
        by = Math.min(tp - 0.004, bh + (z < 0 ? 0.03 : 0)),
        lo = 0.2 + (1 - sf) * 0.12 + (1 - sq) * 0.1;
      const g = clamp((tp - by) / 0.5, 0, 1),
        wt = w * mix(0.93, t.bus || t.box ? 0.95 : t.k === 'van' || t.k === 'kei' || t.k === 'ambu' ? 0.86 : 0.75, g),
        half = [];
      half.push(
        [w * 0.95, lo],
        [w * 0.985, lo + (by - lo) * 0.25],
        [w, lo + (by - lo) * 0.55],
        [w * 0.99, lo + (by - lo) * 0.82],
        [w * 0.965, by],
      );
      for (const f of [0.3, 0.62, 0.88]) half.push([mix(w * 0.955, wt, f), mix(by, tp - 0.045 * g, f)]);
      half.push([wt * 0.93, tp - 0.02 * g], [wt * 0.6, tp + 0.012], [0, tp + 0.022]);
      for (let i = 0; i < M; i++) {
        p.push(-half[i][0], half[i][1], z);
        k.push(0);
      }
      for (let i = M - 2; i >= 0; i--) {
        p.push(half[i][0], half[i][1], z);
        k.push(0);
      }
    }
    const R = M * 2 - 1;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < R - 1; i++) {
        const o = j * R + i;
        I.push(o, o + R, o + 1, o + 1, o + R, o + R + 1);
      }
    for (const [j, s] of [
      [0, 1],
      [n, -1],
    ]) {
      const o = p.length / 3;
      let cy = 0;
      for (let i = 0; i < R; i++) {
        const a = (j * R + i) * 3;
        p.push(p[a], p[a + 1], p[a + 2]);
        k.push(0);
        cy += p[a + 1];
      }
      p.push(0, cy / R, p[j * R * 3 + 2]);
      k.push(0);
      for (let i = 0; i < R - 1; i++) s > 0 ? I.push(o + R, o + i, o + i + 1) : I.push(o + R, o + i + 1, o + i);
      s > 0 ? I.push(o + R, o + R - 1, o) : I.push(o + R, o, o + R - 1);
    }
    /* cabin, seats, underbody */
    const box = (x, y, z, w, h, d, kd) => {
      const F2 = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      for (const f of F2) {
        const o = p.length / 3,
          a = f[0] ? [0, 1, 0] : [1, 0, 0],
          b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
        for (const [s, q] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          p.push(
            x + ((f[0] + a[0] * s + b[0] * q) * w) / 2,
            y + ((f[1] + a[1] * s + b[1] * q) * h) / 2,
            z + ((f[2] + a[2] * s + b[2] * q) * d) / 2,
          );
          k.push(kd);
        }
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    };
    box(0, 0.27, (z0 + z1) / 2, t.W * 0.9, 0.16, (z1 - z0) * 0.95, 3);
    if (!t.box) {
      box(0, 0.4, (zA + zC) / 2, t.W * 0.86, 0.12, zA - zC, 1);
      box(0, 0.82, zA - 0.32, t.W * 0.82, 0.3, 0.42, 1);
      for (const zz of t.bus
        ? [3.4, 2.4, 1.4, 0.4, -0.6, -1.6, -2.6, -3.6, -4.4]
        : t.k === 'van' || t.k === 'ambu'
          ? [1.05, -0.05, -1.1]
          : [0.12, -0.82])
        for (const x of t.bus ? [-0.85, -0.4, 0.4, 0.85] : [-t.W * 0.23, t.W * 0.23]) {
          box(x, 0.66 + (t.bus ? 0.35 : 0), zz, 0.46, 0.18, 0.48, 2);
          box(x, 0.98 + (t.bus ? 0.35 : 0), zz - 0.26, 0.44, 0.62, 0.13, 2);
        }
      box(t.W * 0.23, 1, zA - 0.62, 0.34, 0.34, 0.04, 1);
    } else {
      const zc = (zA + zC) / 2,
        k2 = t.k === 'kei2' ? 0.72 : 1;
      box(0, 1.2 * k2, zc, t.W * 0.8, 0.1, zA - zC, 1);
      for (const x of [-0.5 * k2, 0.5 * k2]) {
        box(x, 1.35 * k2, zc - 0.1, 0.5 * k2, 0.16, 0.5, 2);
        box(x, 1.72 * k2, zc - 0.36, 0.46 * k2, 0.64 * k2, 0.13, 2);
      }
      const back = zC - 0.08,
        z2 = -t.L / 2,
        ln2 = back - z2,
        mz = (back + z2) / 2;
      box(0, 0.72 * k2, mz, 0.9, 0.2, ln2, 3);
      const cyl = (y, z, r0, r1, l, kd, tilt = 0) => {
        const n = 22,
          o = p.length / 3;
        for (let j = 0; j <= 1; j++)
          for (let i = 0; i <= n; i++) {
            const a = (i / n) * TAU,
              r = j ? r1 : r0,
              x = Math.cos(a) * r,
              yy = Math.sin(a) * r * 0.92,
              zz = (j - 0.5) * l;
            p.push(x, y + yy * Math.cos(tilt) - zz * Math.sin(tilt), z + zz * Math.cos(tilt) + yy * Math.sin(tilt));
            k.push(kd);
          }
        for (let i = 0; i < n; i++) I.push(o + i, o + i + 1, o + n + 1 + i, o + i + 1, o + n + 2 + i, o + n + 1 + i);
        for (const j of [0, 1]) {
          const c = p.length / 3,
            zz = (j - 0.5) * (l + 0.3);
          p.push(0, y - zz * Math.sin(tilt), z + zz * Math.cos(tilt));
          k.push(kd);
          for (let i = 0; i < n; i++) {
            const a = o + j * (n + 1) + i;
            j ? I.push(c, a, a + 1) : I.push(c, a + 1, a);
          }
        }
      };
      if (t.box === 1) box(0, 2.02, mz, 2.14, 2.2, ln2, 5);
      else if (t.box === 2) {
        box(0, 1.72, mz, 2.3, 1.9, ln2, 5);
        for (const s of [-1, 1]) {
          box(s * 0.36, 2.86, mz + 0.4, 0.07, 0.12, ln2 + 1.4, 7);
          for (let i = 0; i < 9; i++) if (s > 0) box(0, 2.86, mz - ln2 / 2 + i * 0.62, 0.72, 0.05, 0.05, 7);
        }
        box(0, 2.86, zc, 1.5, 0.2, 0.26, 6);
        for (const s of [-1, 1]) box(s * 1.18, 1.1, mz, 0.06, 0.5, ln2 * 0.7, 7);
      } else if (t.box === 3) {
        cyl(1.98, mz, 1.16, 1.16, ln2 - 0.3, 8);
        for (const s of [-1, 1]) box(s * 1.1, 1.05, mz, 0.12, 0.3, ln2 - 0.4, 7);
        for (let i = 0; i < 3; i++) cyl(3.06, mz - 1.7 + i * 1.7, 0.24, 0.24, 0.12, 7, 1.57);
        box(0, 3.12, mz, 0.5, 0.04, ln2 - 1, 7);
        box(-0.5, 2.1, z2 + 0.02, 0.07, 1.9, 0.07, 7);
        box(-0.15, 2.1, z2 + 0.02, 0.07, 1.9, 0.07, 7);
        for (let i = 0; i < 5; i++) box(-0.325, 1.35 + i * 0.36, z2 + 0.02, 0.36, 0.05, 0.05, 7);
      } else if (t.box === 4) {
        box(0, 1.95, mz + 0.45, 2.1, 1.9, ln2 - 1, 5);
        box(0, 1.6, z2 + 0.62, 2.12, 1.6, 1.05, 9);
        box(0, 2.7, z2 + 0.75, 2.06, 0.5, 0.8, 9);
        box(0, 1, z2 + 0.16, 2, 0.34, 0.32, 3);
        for (const s of [-1, 1]) cyl(1.9, z2 + 0.7, 0.06, 0.06, 1.5, 7, 0.6);
      } else if (t.box === 5) {
        cyl(2.12, mz + 0.5, 0.62, 1.2, 1.7, 8, 0.2);
        cyl(2.42, mz - 0.95, 1.2, 0.62, 1.5, 8, 0.2);
        box(0, 2.9, z2 + 0.35, 0.9, 0.7, 0.5, 7);
        box(0, 1.7, z2 + 0.12, 0.34, 0.9, 0.3, 7);
        box(0, 1.35, back - 0.25, 2.1, 1.1, 0.4, 7);
      } else {
        box(0, 0.86, mz, 1.42, 0.06, ln2, 9);
        for (const s of [-1, 1]) box(s * 0.7, 1.02, mz, 0.03, 0.3, ln2, 9);
        box(0, 1.02, z2 + 0.02, 1.42, 0.3, 0.03, 9);
        for (let i = 0; i < 5; i++)
          box(-0.42 + (i % 3) * 0.42, 1.12 + ((i / 3) | 0) * 0.36, mz - 0.35 + (i % 2) * 0.6, 0.38, 0.34, 0.4, 10);
      }
    }
    for (const s of [-1, 1]) box(s * (hw + 0.1), bh + 0.07, zA - 0.34, 0.2, 0.13, 0.1, 4);
    if (t.k === 'taxi') box(0, 1.82, 0.05, 0.5, 0.14, 0.16, 6);
    if (t.k === 'ambu') box(0, 2.42, 1.0, 1.4, 0.16, 0.3, 6);
    if (t.k === 'police') box(0, 1.55, -0.15, 1.1, 0.13, 0.26, 6);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  const wheelG = () => {
    const pr = [
        [0.1, -0.115],
        [0.24, -0.115],
        [0.335, -0.1],
        [0.345, -0.06],
        [0.345, 0.06],
        [0.335, 0.1],
        [0.24, 0.115],
        [0.225, 0.09],
        [0.1, 0.1],
        [0, 0.1],
      ].map((a) => new THREE.Vector2(a[0], a[1])),
      g = new THREE.LatheGeometry(pr, 18);
    g.rotateZ(Math.PI / 2);
    const o = new THREE.InstancedBufferGeometry();
    o.setAttribute('position', g.attributes.position);
    o.setAttribute('normal', g.attributes.normal);
    o.setIndex(g.index);
    return o;
  };
  /* ---------- shaders ---------- */
  const vs = () =>
    City.shaders.VCOM +
    `attribute float aK;attribute vec4 iP,iQ,iC,iD,iE;varying vec3 vL,vL0;flat varying vec4 vC,vD,vZ;flat varying float vK;varying float vDm;uniform vec4 uTy;
vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=position,n=normal;float L=uTy.x*.5,W=uTy.y*.5,bh=uTy.w,sd=iD.w*37.;vL0=p;vK=aK;vC=iC;vD=iD;vZ=iE;float dm=0.;
 /* crumple zones fold like a concertina, the roof comes down to the doors, a side is pushed in */
 float f=smoothstep(L-1.75,L,p.z)*iC.y,r=smoothstep(1.75-L,-L,p.z)*iC.z;float w1=vn(vec2(p.x*3.1+sd,p.z*4.7+p.y*2.)),w2=vn(vec2(p.y*4.3+sd,p.x*3.7+p.z*1.9));
 p.y+=f*(1.-f*.4)*(.42*smoothstep(.6,.95,p.y)*sin(clamp((L-p.z)/1.5,0.,1.)*3.1416)+.12*(w1-.5));p.z-=f*(1.05+.5*(w2-.5));p.x*=1.+.12*f*(w1-.3);p.z+=r*(1.+.5*(w1-.5));p.y+=r*.14*(w2-.4);
 float up=max(p.y-bh,0.)/max(uTy.z-bh,.1);p.y-=max(p.y-bh,0.)*iC.x*(.86+.35*(w1-.5));p.y-=iC.x*.16*smoothstep(.55,1.,p.y)*w2;p.x+=sign(p.x)*iC.x*.13*up*(1.-up)*4.;p.z+=iC.x*(w2-.5)*.34*up;
 float s=max(0.,p.x*sign(iC.w)/W)*abs(iC.w);p.x-=sign(iC.w)*s*.62*exp(-p.z*p.z*.45)*(.7+.6*w1);
 dm=clamp(f+r+iC.x*.8+s*exp(-p.z*p.z*.4),0.,1.);p+=n*(w1+w2-1.)*.11*dm;vDm=dm;
 if(aK>4.5&&(aK<5.5||aK>7.5)){p.y-=iC.x*.7*smoothstep(1.,3.,p.y);}
 vL=p;vP=iP.xyz+rq(p,iQ);vN=rq(n,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const fs = () =>
    City.shaders.VCOM +
    `varying vec3 vL,vL0;flat varying vec4 vC,vD,vZ;flat varying float vK;varying float vDm;uniform vec4 uTy,uCb;uniform vec4 uDo;
float ln(float d,float h,float px){return 1.-smoothstep(h,h+px,abs(d));}
float bit(float b){return step(.5,fract(floor(vZ.x/b)*.5)*1.);}
void main(){vec3 n=normalize(vN),V=(vP-uCam);float D=length(V);V/=D;vec3 fN=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(fN,n)<0.)fN=-fN;bool back=!gl_FrontFacing;n=normalize(mix(n,fN,min(1.,vDm*1.6)));if(dot(n,V)>0.)n=-n;
 vec3 p=vL0,a=vD.rgb,em=vec3(0.);float L=uTy.x*.5,W=uTy.y*.5,H=uTy.z,bh=uTy.w,px=max(length(dFdx(p))+length(dFdy(p)),1e-3)*.6,gl=0.,ro=.25,mt=1.,sd=vD.w;float zA=uCb.x,zF=uCb.y,zR=uCb.z,zC=uCb.w,zB=uDo.x,d0=uDo.y,d1=uDo.z,ty=uDo.w;float fine=smoothstep(.12,.02,px);
 float zw=uTy.x>0.?0.:0.;vec2 wh=vec2(abs(p.z-vC.x*0.)-0.,p.y);
 if(vK<.5){bool side=abs(p.x)>W*.7;
  /* wheel arches */float zz=abs(p.z-uAx.x)-uAx.y;if(abs(p.x)>W*.62&&p.y<uAx.z*2.35&&zz*zz+(p.y-uAx.z)*(p.y-uAx.z)<uAx.z*uAx.z*1.32)discard;
  float yb=bh+.05,yt=H-.13;bool cab=p.z<zA&&p.z>zC;float glass=0.;
  if(side&&cab&&p.y>yb&&p.y<yt+.02){float zf=mix(zA,zF,clamp((p.y-bh)/(H-bh),0.,1.))-.1,zr=mix(zC,zR,clamp((p.y-bh)/(H-bh),0.,1.))+.1;glass=step(p.z,zf)*step(zr,p.z);float pl=(ty>5.5&&ty<6.5||ty>9.5&&ty<10.5)?ln(fract(p.z/1.45)*1.45-.72,.05,px):max(ln(p.z-zB,.05,px),ln(p.z-d1,.045,px));glass*=1.-pl;if(ty>3.5&&ty<4.5&&p.z<zB-1.9)glass*=step(.5,sd*0.+.7);a=mix(a,vec3(.02),pl*step(p.z,zf)*step(zr,p.z));}
  if(!side||abs(p.x)<W*.74){if(p.y>bh+.07&&p.z>zF-.02&&p.z<zA&&abs(p.x)<W*.76)glass=1.;if(p.y>bh+.09&&p.z<zR+.03&&p.z>zC-.12&&abs(p.x)<W*.72)glass=1.;}
  /* panel gaps, handles, sills */
  float gap=0.;if(side&&p.y>.3&&p.y<bh+.02){gap=max(ln(p.z-d0,.007,px),max(ln(p.z-zB,.007,px),ln(p.z-d1,.007,px)*step(ty,3.5)))*step(p.y,bh);gap=max(gap,ln(p.y-.36,.006,px)*step(d1,p.z)*step(p.z,d0));float hd=ln(p.y-bh+.13,.018,px)*(ln(p.z-zB-.16,.09,px)+ln(p.z-d1-.16,.09,px)*step(ty,3.5));a=mix(a,a*.45+.08,hd*fine);}
  if(p.y>bh-.25&&!side){gap=max(gap,ln(abs(p.x)-W*.8,.007,px)*step(zA,p.z)*step(p.z,L-.3));gap=max(gap,ln(p.z-zA-.05,.012,px));gap=max(gap,ln(p.z-zC+.1,.007,px)*step(ty,.5));}
  a=mix(a,vec3(.008),gap*fine*.9);if(p.y<.34)a=mix(a,vec3(.03),smoothstep(.36,.32,p.y));
  /* doors, bonnet or bumpers that are gone leave a dark opening */
  float mis=0.;if(side&&p.y>.36&&p.y<yt){float sg=step(0.,p.x);if(p.z<d0&&p.z>zB&&bit(sg>.5?1.:2.)>.5)mis=1.;if(ty<3.5&&p.z<zB&&p.z>d1&&bit(sg>.5?4.:8.)>.5)mis=1.;}if(!side&&p.z>zA+.05&&p.z<L-.3&&p.y>bh-.3&&bit(16.)>.5)mis=1.;if(p.z>L-.28&&p.y<.62&&bit(32.)>.5)mis=1.;if(p.z<.28-L&&p.y<.66&&bit(64.)>.5)mis=1.;if(mis>.5)discard;
  if(glass>.5){if(vZ.y>.02){float cr=vn(p.zy*vec2(7.,9.)+sd*9.)+vn(p.xy*6.+sd*5.)*.5;if(cr<vZ.y*1.7)discard;}a=vec3(.012,.015,.017);gl=1.;ro=.02;mt=0.;float cx=vZ.y>.01?smoothstep(.03,.0,abs(vn(p.zy*8.+sd*4.+p.x*3.)-.5)):0.;a+=cx*.25;}
  else{/* lamps, grille, plates */
   if(p.z>L-.52&&p.y>.56&&p.y<bh-.06&&abs(p.x)>W*.5&&abs(p.x)<W*.97){float b=smoothstep(.0,.03,min(min(p.y-.56,bh-.06-p.y),abs(p.x)-W*.5));vec2 hq=vec2(abs(p.x)-W*.735,p.y-(.56+bh-.06)*.5),hr=vec2(W*.235,(bh-.62)*.5);float hl=max(smoothstep(.8,.62,length(vec2((hq.x-hr.x*.42)/hr.y,hq.y/hr.y))),smoothstep(.7,.52,length(vec2((hq.x+hr.x*.42)/hr.y,hq.y/hr.y))));a=mix(a,mix(vec3(.1,.11,.12),vec3(.72,.75,.78),hl),b);gl=.8;em+=vec3(1.,.94,.82)*b*(uNt*5.+.02)*step(vZ.z,1.5)*(1.-step(.35,vC.y));}
   if(p.z<.42-L&&p.y>.62&&p.y<bh+(ty>.5&&ty<4.5?.35:.02)&&abs(p.x)>W*.66){float b=smoothstep(.0,.03,min(p.y-.62,abs(p.x)-W*.66));a=mix(a,vec3(.32,.012,.01),b);gl=.7;em+=vec3(1.,.03,.01)*b*(uNt*.9*step(vZ.z,2.7)+step(.5,vZ.z)*step(vZ.z,2.5)*1.6)*(1.-step(.4,vC.z));}
   if(p.z>L-.3&&abs(p.x)<W*.48&&p.y>.42&&p.y<bh-.16){a=mix(a,vec3(.015)+.08*step(.5,fract(p.y*22.)),.95*fine+.0);mt=.0;}
   if(abs(p.z)>L-.16&&abs(p.x)<.17&&abs(p.y-.5)<.085){a=vec3(.62,.63,.58);float tx=step(.5,h1(floor(vec2(p.x*44.,p.y*30.))+sd*50.))*step(abs(p.x),.14)*step(abs(p.y-.485),.04);a=mix(a,vec3(.03,.12,.07),tx*fine);mt=0.;}
   /* hazard lights */if(vZ.z>.5&&vZ.z<2.5&&abs(p.z)>L-.46&&p.y>.6&&p.y<.86&&abs(p.x)>W*.82)em+=vec3(1.,.38,.03)*step(.5,fract(uT*1.4+sd))*2.4;
   if(ty>.5&&ty<1.5&&side&&abs(p.y-.72)<.05)a=mix(a,vec3(.5,.42,.12),.0);
   if(ty>5.5&&ty<6.5&&side){a=mix(a,vec3(.06,.28,.17),step(abs(p.y-.78),.18));}
   if(ty>9.5&&ty<10.5){a=mix(a,vec3(.02),max(ln(p.y-1.0,.05,px),ln(p.y-.62,.04,px))*float(side));}
   if(ty>10.5&&ty<11.5){a=mix(a,vec3(.55,.03,.03),step(abs(p.y-1.0),.07)*float(side));}
   if(ty>13.5){a=mix(a,vec3(.7),step(p.y,.86)*float(side));}
  }
  /* scratches down to primer and bare metal */float sc=vDm*1.2+vZ.w*.3;if(sc>.03&&glass<.5){float k=vn(p.zy*vec2(3.,14.)+p.x*5.+sd*7.)*.6+vn(p.zx*vec2(17.,5.)+sd*3.)*.4;float m=smoothstep(1.02-sc*.62,1.06-sc*.6,k+.25*vn(p.xz*31.));a=mix(a,mix(vec3(.3,.31,.32),vec3(.14,.07,.04),step(.6,vn(p.zy*9.))),m);ro=mix(ro,.7,m);mt*=1.-m;}
  if(back){a=vec3(.03);gl=0.;mt=0.;}
 }else if(vK<1.5){a=vec3(.022,.023,.026);mt=0.;ro=.8;}else if(vK<2.5){a=mix(vec3(.05,.052,.06),vec3(.17,.15,.13),step(.6,sd));mt=0.;ro=.9;}else if(vK<3.5){a=vec3(.018);mt=0.;ro=.9;}
 else if(vK<4.5){if(bit(p.x>0.?1.:2.)>.5)discard;}
 else if(vK>5.5&&vK<6.5&&ty>6.5){a=vec3(.4,.02,.015);em+=vec3(1.,.04,.02)*(.25+1.6*step(.5,fract(uT*1.7+sd+step(0.,p.x)*.5)));mt=0.;}
 else if(vK>6.5&&vK<7.5){a=vec3(.42,.43,.44);mt=.5;ro=.4;}
 else if(vK>7.5&&vK<8.5){a=ty<8.5?mix(vec3(.62,.64,.65),vec3(.55,.05,.04),step(abs(p.y-1.98),.16)):mix(vec3(.6,.59,.55),vec3(.1,.28,.5),step(.62,fract(p.z*.42+p.x*.35+atan(p.x,p.y-2.2)*.5)));a*=.94+.06*step(.02,abs(fract(p.z*.62)-.5));mt=.75;ro=.2;}
 else if(vK>8.5&&vK<9.5){a=vD.rgb*.92;if(ty>8.5&&ty<9.5&&p.z<-2.4&&abs(p.x)<1.05)a=mix(a,mix(vec3(.75,.6,.05),vec3(.03),step(.5,fract((p.x+p.y)*2.2))),step(abs(p.y-1.1),.16));mt=.5;ro=.35;}
 else if(vK>9.5){a=mix(vec3(.46,.33,.2),vec3(.3,.42,.5),step(.6,h1(floor(p.xz*2.3)+sd)));mt=0.;ro=.9;}
 else if(vK<5.5&&ty>6.5&&ty<7.5){a=vD.rgb;float sh=step(1.05,p.y)*step(p.y,2.3)*step(1.1,abs(p.x));a=mix(a,vec3(.5,.52,.54)*(.75+.25*step(.3,fract(p.y*9.))),sh*step(.08,fract(p.z*.8)));a=mix(a,vec3(.75),step(abs(p.y-.95),.07));mt=.6;ro=.25;}
 else if(vK<5.5&&ty>8.5&&ty<9.5){a=mix(vD.rgb,vec3(.7),step(abs(p.y-1.35),.1));a*=.9+.1*step(.04,abs(fract(p.z*1.4)-.5)*.71);mt=.5;ro=.35;}
 else if(vK<5.5){a=mix(vec3(.62,.63,.62),vD.rgb*1.1+.1,step(.72,sd));a*=.86+.14*step(.03,abs(fract(p.z*2.6)-.5)*.77);a=mix(a,mix(vec3(.05,.16,.4),vec3(.5,.06,.05),step(.5,fract(sd*7.))),step(abs(p.y-2.05),.22)*step(abs(p.x),2.)*step(.35,sd));mt=.15;ro=.5;}
 else{a=vec3(.6,.55,.3);em+=vec3(1.,.78,.35)*(.12+uNt*1.2);mt=0.;}
 a=mix(a,vec3(.02,.018,.017),vZ.w*.93);mt*=1.-vZ.w;
 float ao=skyAO(vP,n)*mix(.45,1.,smoothstep(.1,.75,vL.y))*(vK>.5&&vK<3.5?.35:1.),sv=sunVis(vP+n*.05,n)*(vK>.5&&vK<3.5?.25:1.);
 vec3 c=litv(a,vP,n,ao,sv);if(mt+gl>.02){vec3 R=reflect(V,n);float nv=max(dot(-V,n),0.),Fr=mix(.045,1.,pow(1.-nv,5.))*max(mt,gl);vec3 e=skyL(vec3(R.x,max(R.y,.015),R.z))*mix(1.,.3,step(R.y,0.))*ao;float s=max(dot(R,uSun),0.);c=mix(c,e,Fr)+uSunC*sv*(pow(s,ro<.1?1800.:420.)*(ro<.1?34.:9.)*(.1+Fr)+pow(s,38.)*.05*mt);}
 gl_FragColor=vec4(aerial(c+em,uCam,vP),1.);}`;
  const wv = () =>
    City.shaders.VCOM +
    `attribute vec4 iP,iQ;varying vec3 vL;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){vec3 p=position*(iP.w/.345);vL=position;vP=iP.xyz+rq(p,iQ);vN=rq(normal,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const wf = () =>
    City.shaders.VCOM +
    `varying vec3 vL;void main(){vec3 n=normalize(vN);float r=length(vL.yz),an=atan(vL.y,vL.z);vec3 a=vec3(.022);if(r<.232){float sp=smoothstep(.1,.16,abs(fract(an/6.2832*5.+.5)-.5)-r*.22+.05);a=mix(vec3(.48,.49,.5),vec3(.03),sp*step(.07,r));}else a*=.8+.5*step(.5,fract(an*14.))*step(.32,r);float ao=skyAO(vP,n)*.75;vec3 c=litv(a,vP,n,ao,sunVis(vP,n));gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
  /* soft contact shadow, stretched away from the sun */
  const sv2 = () =>
    City.shaders.VCOM +
    `attribute vec4 iP,iQ;varying vec2 vU;flat varying vec4 vS;void main(){float c=cos(iQ.x),s=sin(iQ.x);vec2 o=-uSunV.xz*iQ.y*.55/max(uSunV.y,.22);vec2 q=position.xz*(iQ.zw+1.+abs(vec2(c*o.x+s*o.y,-s*o.x+c*o.y))*.5);vS=vec4(iQ.zw,c*o.x+s*o.y,-s*o.x+c*o.y);q+=vS.zw*.5;vU=q;vP=vec3(iP.x+c*q.x-s*q.y,iP.y+.03,iP.z+s*q.x+c*q.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const sf2 = `varying vec3 vP,vN;varying vec2 vU;flat varying vec4 vS;void main(){vec2 d=abs(vU)-vS.xy+.15;float a=1.-smoothstep(-.25,.75,length(max(d,0.))+min(max(d.x,d.y),0.));vec2 e=abs(vU-vS.zw*.5)-vS.xy-abs(vS.zw)*.3;float b=1.-smoothstep(-.3,.35,max(e.x,e.y));float sv=sunVis(vP,vec3(0,1,0));gl_FragColor=vec4(vec3(0.),max(a*.72,b*.45*sv));}`;
  const M = [];
  let wheel,
    shad,
    WN = 0;
  const MW = q0 > 1 ? 2600 : 1200;
  const iat = (g, n, ks) => {
    for (const k of ks)
      g.setAttribute(
        k,
        new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
  };
  Cars.init = () => {
    if (!RN) return;
    Cars.seeds = City.seeds;
    for (let i = 0; i < T.length; i++) {
      const t = T[i],
        g = model(t);
      iat(g, MAXN, ['iP', 'iQ', 'iC', 'iD', 'iE']);
      g.instanceCount = 0;
      const H = Math.max(...t.top.map((a) => a[1])),
        bh = BH(t);
      t.H = t.box ? [0, 3.1, 3.05, 3.1, 2.9, 3.4, 1.78][t.box] : H;
      t.bh = bh;
      const m = new THREE.Mesh(
        g,
        G.mat(vs(), fs().replace('void main(){vec3 n=', 'uniform vec3 uAx;void main(){vec3 n='), {
          side: THREE.DoubleSide,
          u: {
            uTy: { value: V4(t.L, t.W, H, bh) },
            uCb: { value: V4(...t.cab) },
            uDo: { value: V4(t.B, t.D[0], t.D[1], i) },
            uAx: { value: V3(t.zx ?? (t.box ? 0.3 : t.bus ? 0.1 : 0), t.wb / 2, t.r) },
          },
        }),
      );
      m.frustumCulled = !1;
      G.scene.add(m);
      M.push(m);
    }
    {
      const g = wheelG();
      iat(g, MW, ['iP', 'iQ']);
      g.instanceCount = 0;
      wheel = new THREE.Mesh(g, G.mat(wv(), wf(), { side: THREE.DoubleSide }));
      wheel.frustumCulled = !1;
      G.scene.add(wheel);
    }
    {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
      g.setIndex([0, 2, 1, 0, 3, 2]);
      iat(g, MAXN + MAXD + 1300, ['iP', 'iQ']);
      g.instanceCount = 0;
      shad = new THREE.Mesh(
        g,
        G.mat('uniform vec3 uSunV;' + sv2(), sf2, {
          tr: !0,
          dw: !1,
          po: -10,
          side: THREE.DoubleSide,
          u: { uSunV: G.u.uSun },
        }),
      );
      shad.frustumCulled = !1;
      shad.renderOrder = 6;
      G.scene.add(shad);
    }
    /* parts that come off */
    const al = COL('#c8ccd0'),
      dk = COL('#1b1d20'),
      mk = (f) => {
        const m = new Wr.Mesh2();
        f(m);
        const g = m.geo().toNonIndexed();
        g.computeVertexNormals();
        return g;
      },
      mt = new THREE.MeshStandardMaterial({
        vertexColors: !0,
        roughness: 0.35,
        metalness: 0.35,
        side: THREE.DoubleSide,
      });
    mt.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    mt.customProgramCacheKey = () => 'sh2';
    const w = COL('#ffffff'),
      bk = COL('#26282b'),
      n = q0 > 1 ? 1 : 0.5;
    Sh.reg(
      'cdoor',
      mk((m) => {
        for (let i = 0; i < 4; i++) {
          const a = i / 4,
            b = (i + 1) / 4;
          m.quad(
            [-0.5 + a, -0.35, 0.03 * Math.sin(a * 3.1)],
            [-0.5 + b, -0.35, 0.03 * Math.sin(b * 3.1)],
            [-0.5 + b, 0.3, 0.05 * Math.sin(b * 3.1)],
            [-0.5 + a, 0.3, 0.05 * Math.sin(a * 3.1)],
            w,
          );
        }
        m.box(0, -0.02, -0.05, 0.92, 0.6, 0.04, bk);
        m.box(-0.47, 0.5, -0.02, 0.04, 0.44, 0.05, dk);
        m.box(0.47, 0.5, -0.02, 0.04, 0.44, 0.05, dk);
        m.box(0, 0.72, -0.02, 0.98, 0.04, 0.05, dk);
        m.box(0.36, 0.2, 0.06, 0.14, 0.03, 0.03, al);
      }),
      mt,
      (240 * n) | 0,
      { sh: 1, vt: 30, r: 0.12 },
    );
    Sh.reg(
      'chood',
      mk((m) => {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 3; j++) {
            const f = (a, b) => [
              -0.7 + a * 1.4,
              0.06 * Math.sin(a * 3.1) + 0.05 * Math.sin(b * 7 + a * 5),
              -0.45 + b * 0.9,
            ];
            m.quad(f(i / 5, j / 3), f((i + 1) / 5, j / 3), f((i + 1) / 5, (j + 1) / 3), f(i / 5, (j + 1) / 3), w);
          }
      }),
      mt,
      (130 * n) | 0,
      { sh: 1, vt: 20, r: 0.1 },
    );
    Sh.reg(
      'cbump',
      mk((m) => {
        for (let i = 0; i < 7; i++) {
          const f = (u) => {
              const a = (u - 0.5) * 2;
              return [a * 0.85, 0.0, 0.16 * (1 - a * a)];
            },
            a = f(i / 7),
            b = f((i + 1) / 7);
          m.quad([a[0], -0.13, a[2]], [b[0], -0.13, b[2]], [b[0], 0.13, b[2]], [a[0], 0.13, a[2]], w);
          m.quad([a[0], -0.13, a[2]], [b[0], -0.13, b[2]], [b[0], -0.16, b[2] - 0.12], [a[0], -0.16, a[2] - 0.12], bk);
        }
      }),
      mt,
      (200 * n) | 0,
      { sh: 1, vt: 24, r: 0.13 },
    );
    Sh.reg(
      'cwheel',
      (() => {
        const g = new THREE.CylinderGeometry(0.33, 0.33, 0.2, 16).toNonIndexed(),
          c = [];
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const r = Math.hypot(p.getX(i), p.getZ(i)),
            q = Math.abs(p.getY(i)) > 0.09 && r < 0.3 ? al : dk;
          c.push(q.r, q.g, q.b);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
        return g;
      })(),
      mt,
      (260 * n) | 0,
      { sh: 1, vt: 42, r: 0.14 },
    );
    Sh.reg(
      'cengine',
      mk((m) => {
        const g = COL('#4a4d50'),
          h = COL('#6c7074');
        m.box(0, 0, 0, 0.55, 0.42, 0.6, g);
        m.box(0, 0.26, 0, 0.4, 0.12, 0.52, h);
        for (let i = 0; i < 4; i++) m.box(0.3, 0.05, -0.2 + i * 0.13, 0.1, 0.1, 0.08, COL('#5a3a26'));
        m.cyl(0, 0, 0.36, 0.13, 0.08, 10, bk);
        m.box(-0.3, -0.05, 0.1, 0.12, 0.2, 0.2, bk);
      }),
      mt,
      (130 * n) | 0,
      { sh: 1, vt: 60, r: 0.25 },
    );
    Sh.reg(
      'cbit',
      mk((m) => {
        m.box(0, 0, 0, 0.22, 0.05, 0.12, w);
        m.box(0.05, 0.05, 0.02, 0.05, 0.07, 0.1, bk);
      }),
      mt,
      (700 * n) | 0,
      { vt: 32, r: 0.04 },
    );
  };
  /* ---------- lanes ---------- */
  const SN = 58,
    SX = -25600,
    SC = 900;
  /* the lanes round one crossing never change, only which of them are near enough: worked out once for each crossing and kept. Before, every call worked out all lanes of 25 crossings
     anew, with tens of thousands of little lists: at Shift speed that is several times a second, and the largest heap of things thrown away in the whole game */
  let LC = new Map(),
    LCs = null;
  const lanesAt = (i, j) => {
    const S = City.seeds;
    if (LCs !== S) (LCs = S), LC.clear();
    if (i < 0 || j < 0 || i >= SN || j >= SN) return null;
    const key = j * SN + i;
    let L = LC.get(key);
    if (L) return L;
    LC.set(key, (L = []));
    const s = key * 4,
      sx = S[s],
      sz = S[s + 1],
      nb = [];
    for (let a = -2; a < 3; a++)
      for (let b = -2; b < 3; b++) {
        if ((!a && !b) || i + a < 0 || j + b < 0 || i + a >= SN || j + b >= SN) continue;
        const k = ((j + b) * SN + i + a) * 4,
          vx = S[k] - sx,
          vz = S[k + 1] - sz,
          l = Math.hypot(vx, vz);
        nb.push([vx / l, vz / l, l / 2]);
      }
    for (const e of nb) {
      const dx = e[1],
        dz = -e[0];
      for (let li = 0; li < 3; li++) {
        const el = 1.75 + li * 3.5,
          ox = sx + e[0] * (e[2] - el),
          oz = sz + e[1] * (e[2] - el);
        let t0 = -1e9,
          t1 = 1e9;
        for (const f of nb) {
          if (f === e) continue;
          const c = f[2] - el - ((ox - sx) * f[0] + (oz - sz) * f[1]),
            k = dx * f[0] + dz * f[1];
          if (Math.abs(k) < 1e-6) {
            if (c < 0) t1 = -1e9;
            continue;
          }
          const t = c / k;
          if (k > 0) t1 = Math.min(t1, t);
          else t0 = Math.max(t0, t);
        }
        if (t1 - t0 < 8) continue;
        const id = li + S[s + 3] * 97;
        L.push({ ox, oz, dx, dz, a0: ox * dx + oz * dz, t0, t1, id, el, dens: li < 1 ? 0.42 : 0.6, v: 11 * mix(0.85, 1.15, h1(id, 3)) });
      }
    }
    return L;
  };
  const lanesNear = (x, z, R) => {
    const o = [],
      ci = Math.floor((x - SX) / SC),
      cj = Math.floor((z - SX) / SC);
    for (let a = -2; a < 3; a++)
      for (let b = -2; b < 3; b++) {
        const L = lanesAt(ci + a, cj + b);
        if (!L) continue;
        for (const l of L) {
          const { ox, oz, dx, dz } = l,
            q = clamp((x - ox) * dx + (z - oz) * dz, l.t0, l.t1);
          if (Math.hypot(ox + dx * q - x, oz + dz * q - z) > R) continue;
          o.push({ ox, oz, dx, dz, a0: l.a0, t0: l.t0, t1: l.t1, id: l.id, el: l.el, dens: l.dens, v: l.v, y: GY, key: o.length });
        }
      }
    /* elevated expressways */ for (const r of City.ways || []) {
      let i0 = -1;
      for (let i = 0; i <= r.p.length; i++) {
        const inr = i < r.p.length && Math.hypot(r.p[i][0] - x, r.p[i][1] - z) < R + 30;
        if (inr && i0 < 0) i0 = i;
        if (!inr && i0 >= 0) {
          for (const sg of [1, -1])
            for (let li = 0; li < (r.n ?? 2); li++) {
              const id = li + (sg > 0 ? 40 : 11);
              o.push({
                w: r,
                i0,
                i1: i - 1,
                sg,
                e: sg * (0.6 + 3.55 * li + 1.775),
                id,
                dens: 0.55,
                v: 19 * mix(0.85, 1.15, h1(id, 3)),
              });
            }
          i0 = -1;
        }
      }
    }
    return o;
  };
  const PAL = [
      '#dfe1e0',
      '#dfe1e0',
      '#e9e9e6',
      '#0d0e10',
      '#0d0e10',
      '#8f9498',
      '#aab0b4',
      '#4c5156',
      '#7d1416',
      '#16305c',
      '#c9b98f',
      '#2f4a3a',
      '#5a3a26',
    ].map(COL),
    TX = COL('#0e1730');
  const colOf = (k, q) => (k === 1 ? TX : T[k].col ? (T[k].cc ??= COL(T[k].col)) : PAL[((q * 91) | 0) % PAL.length]);
  const kind = (q) => {
    let a = fr(q * 7.31);
    for (let i = 0; i < T.length; i++) {
      a -= T[i].f;
      if (a < 0) return i;
    }
    return 0;
  };
  const wq = new THREE.Quaternion(),
    yq = new THREE.Quaternion(),
    e0 = new THREE.Euler();
  /* every car of a set of lanes that lies within R of a point at traffic time tt */
  const each = (L, x, z, R, tt, fn) => {
    for (const l of L) {
      if (l.w) {
        const r = l.w,
          s0 = r.s[l.i0],
          s1 = r.s[l.i1],
          lo = l.sg > 0 ? -s1 : s0,
          hi = l.sg > 0 ? -s0 : s1;
        for (let c = Math.floor((lo - tt * l.v) / PD) - 1; c <= Math.floor((hi - tt * l.v) / PD) + 1; c++) {
          if (h1(c, l.id) > l.dens * G.u.uOp.value.x) continue;
          const al = c * PD + PD / 2 + (h1(c, l.id + 7) - 0.5) * 9 + tt * l.v;
          if (al < lo || al > hi) continue;
          const s = l.sg > 0 ? -al : al;
          if (r.cut && r.cut.some((q) => s > q[0] - 2 && s < q[1] + 2)) continue;
          let i = l.i0;
          while (i < l.i1 - 1 && r.s[i + 1] < s) i++;
          const f = (s - r.s[i]) / (r.s[i + 1] - r.s[i] || 1),
            a = r.p[i],
            b = r.p[i + 1],
            dx = b[0] - a[0],
            dz = b[1] - a[1],
            q = Math.hypot(dx, dz) || 1,
            ux = dx / q,
            uz = dz / q,
            X = mix(a[0], b[0], f) - uz * l.e,
            Z = mix(a[1], b[1], f) + ux * l.e;
          if (Math.hypot(X - x, Z - z) < R) fn(l, c, X, mix(r.y[i], r.y[i + 1], f), Z, -l.sg * ux, -l.sg * uz);
        }
        continue;
      }
      const tc = (x - l.ox) * l.dx + (z - l.oz) * l.dz,
        lo = Math.max(l.t0, tc - R) + l.a0,
        hi = Math.min(l.t1, tc + R) + l.a0;
      for (let c = Math.floor((lo - tt * l.v) / PD) - 1; c <= Math.floor((hi - tt * l.v) / PD) + 1; c++) {
        if (h1(c, l.id) > l.dens * G.u.uOp.value.x) continue;
        const al = c * PD + PD / 2 + (h1(c, l.id + 7) - 0.5) * 9 + tt * l.v;
        if (al < lo || al > hi) continue;
        const t = al - l.a0,
          X = l.ox + l.dx * t,
          Z = l.oz + l.dz * t;
        if (Math.hypot(X - x, Z - z) < R && !wet(X, Z)) fn(l, c, X, GY, Z, l.dx, l.dz);
      }
    }
  };
  const wet = (x, z) => {
    const c = City.cls(x, z);
    return c !== 1 && c !== 5;
  };
  /* ---------- crash ---------- */
  const CR = () => G.u.uCr.value;
  let nc = 0,
    lastX = 0,
    lastZ = 0;
  /* parked: small types only */ const pk = (q) => {
    const k = kind(q);
    return T[k].L < 5.4 ? k : (q * 13) % 1 < 0.5 ? 0 : 2;
  };
  const inOld = (l, c, X, Z, tt) => {
    for (let i = 0; i < nc - 1; i++) {
      const o = Cars.C[i],
        d = (o.tt - tt) * l.v;
      if (Math.hypot(X + (l.w ? 0 : l.dx * d) - o.x, Z + (l.w ? 0 : l.dz * d) - o.z) < o.R) return !0;
    }
    return !1;
  };
  /* A quarter whose cars have become real ones, left far behind, becomes ordinary traffic again: so there is always room for the next.
     Before 24.55 there were twelve of them, and then no car could be broken any more */
  const letGo = (i) => {
    const o = Cars.C[i];
    let w = 0;
    for (const c of Cars.D) {
      if (c.rg === o) {
        if (c.wk) Bd.past += 27;
      } else Cars.D[w++] = c;
    }
    Cars.D.length = w;
    Cars.C.splice(i, 1);
    const L = CR();
    for (let j = i; j < nc - 1; j++) L[j].copy(L[j + 1]);
    L[--nc].set(0, 0, -1, 0);
  };
  /* here something is about to happen to cars: they must be real. True if there are any */
  Cars.near = (x, z, R = 110) => {
    if (!RN || Math.min(Math.hypot(x - G.cam.position.x, z - G.cam.position.z), Math.hypot(x - S.pos.x, z - S.pos.z)) > 1300) return;
    for (const c of Cars.C) if (Math.hypot(c.x - x, c.z - z) < c.R - 22) return;
    if (Cars.D.length > MAXD * 0.7) {
      let w = 0;
      for (const c of Cars.D) if (c.rg || c.held || Math.hypot(c.x - S.pos.x, c.z - S.pos.z) < 500) Cars.D[w++] = c;
      Cars.D.length = w;
    }
    if (nc > 8 || Cars.D.length > MAXD * 0.75) {
      let b = -1,
        bd = 330;
      for (let i = 0; i < nc; i++) {
        const c = Cars.C[i],
          d = Math.hypot(c.x - S.pos.x, c.z - S.pos.z);
        if (d > bd && !Cars.D.some((q) => q.rg === c && q.held)) (bd = d), (b = i);
      }
      if (b >= 0) letGo(b);
    }
    Cars.region(x, z, R);
  };
  /* the ones on the elevated roads: each becomes a real one only when something meets it. WG: which of them are no longer where the traffic would have them */
  const WG = new Set(),
    wl = { x: 1e9, z: 1e9, L: [] };
  const offRoad = (x, y, z, R, H) => {
    if (y < GY + 2.5 - H || Cars.D.length >= MAXD) return;
    if (Math.hypot(x - wl.x, z - wl.z) > 60) {
      wl.L = lanesNear(x, z, 150).filter((l) => l.w);
      wl.x = x;
      wl.z = z;
    }
    if (!wl.L.length) return;
    each(wl.L, x, z, R, Cars.TT, (l, c, X, Y, Z, dx, dz) => {
      if (Math.abs(Y + 0.8 - y) > H || Cars.D.length >= MAXD) return;
      const key = l.id + '|' + c;
      if (WG.has(key)) return;
      WG.add(key);
      const q = h1(c, l.id + 13),
        k = kind(q),
        t = T[k],
        yaw = Math.atan2(dx, dz);
      Cars.D.push({
        k, q, t, x: X, y: Y + 0.05, z: Z, dx, dz, yaw, qx: 0, qy: Math.sin(yaw / 2), qz: 0, qw: Math.cos(yaw / 2),
        vx: dx * l.v * Cars.k, vy: 0, vz: dz * l.v * Cars.k, wx: 0, wy: 0, wz: 0, sp: l.v * Cars.k, mode: 1, re: 0, ro: 0, cr: [0, 0, 0, 0], fl: 0, gl: 0, hz: 2, bn: 0,
        m: [1450, 1400, 900, 1600, 1900, 4800, 11000, 13000, 16000, 8500, 9500, 2900, 17000, 850, 1700][k],
        hx: t.W / 2, hy: t.H / 2, hl: t.L / 2, sl: 0, wl: 15, id: l.id,
      });
    });
  };
  /* something hard and fast on its way from a to b meets them: v how fast, r how wide */
  Cars.ram = (a, b, v, r = 1) => {
    const V = v.length();
    if (V < 9) return 0;
    if (b.y < City.ground(b.x, b.z) + 7) Cars.near(b.x, b.z);
    offRoad((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, a.distanceTo(b) / 2 + 4.5 + r, 3.2);
    const ex = b.x - a.x,
      ey = b.y - a.y,
      ez = b.z - a.z,
      l2 = ex * ex + ey * ey + ez * ez || 1e-6;
    let n = 0;
    for (const c of Cars.D) {
      if (c.dead || c.held || G.t - (c.rm || -9) < 0.25) continue;
      const cx = c.x,
        cy = c.y + c.hy,
        cz = c.z,
        t = clamp(((cx - a.x) * ex + (cy - a.y) * ey + (cz - a.z) * ez) / l2, 0, 1),
        dx = cx - a.x - ex * t,
        dy = cy - a.y - ey * t,
        dz = cz - a.z - ez * t,
        /* its length lies along dx dz */
        al = clamp(dx * c.dx + dz * c.dz, -c.hl, c.hl),
        px = dx - al * c.dx,
        pz = dz - al * c.dz;
      if (Math.hypot(px, pz) > r + c.hx || Math.abs(dy) > r + c.hy) continue;
      c.rm = G.t;
      n++;
      const m = Math.min(1.5, Math.sqrt(1500 / c.m)),
        k = clamp(V / 90, 0.12, 1.6),
        side = Math.abs(v.x * c.dx + v.z * c.dz) < V * 0.7;
      if (!c.mode) (c.vx = c.dx * c.sp), (c.vz = c.dz * c.sp);
      c.mode = 1;
      c.sl = 0;
      c.vx += v.x * 0.42 * m + rn() * 5 * k;
      c.vz += v.z * 0.42 * m + rn() * 5 * k;
      c.vy += Math.max(0, v.y) * 0.4 + (4 + 11 * k) * m;
      c.wx += rn() * 9 * k;
      c.wz += rn() * 9 * k;
      c.wy += rn() * 8 * k;
      Cars.hurt(c, side ? 3 : v.x * c.dx + v.z * c.dz > 0 ? 2 : 1, 0.35 + 0.6 * k, rn() > 0 ? 1 : -1);
      Cars.hurt(c, 0, 0.3 * k);
      c.gl = 1;
      if (V > 34) Cars.wreck(c, 6 + 11 * k);
      if (V > 60 && Math.random() < 0.55) c.bn = Math.max(c.bn, 0.5 + 0.5 * Math.random());
    }
    return n;
  };
  /* rounds of a gun: a few and it is done for */
  Cars.shot = (p) => {
    Cars.near(p.x, p.z, 90);
    for (const c of Cars.D) {
      if (c.dead || Math.abs(c.y + c.hy - p.y) > 3 || Math.hypot(c.x - p.x, c.z - p.z) > c.hl + 0.9) continue;
      c.sh = (c.sh || 0) + 1;
      Cars.hurt(c, (Math.random() * 4) | 0, 0.14, rn() > 0 ? 1 : -1);
      if (c.sh > 4) Cars.wreck(c, 9), (c.bn = Math.max(c.bn, 0.9));
      return 1;
    }
    return 0;
  };
  Cars.region = (x, z, R) => {
    if (!RN || nc >= 12) return;
    const tt = Cars.TT,
      rg = { x, z, R, tt };
    Cars.C.push(rg);
    CR()[nc++].set(x, z, R, tt);
    lastX = x;
    lastZ = z;
    const L = lanesNear(x, z, R).filter((l) => !l.w);
    each(L, x, z, R, tt, (l, c, X, Y, Z, dx, dz) => {
      if (Cars.D.length >= MAXD || inOld(l, c, X, Z, tt)) return;
      const q = h1(c, l.id + 13),
        k = kind(q),
        t = T[k];
      if (q0 < 2 && Math.random() < 0.3) return;
      const yaw = Math.atan2(dx, dz);
      Cars.D.push({
        rg,
        k,
        q,
        t,
        x: X,
        y: Y,
        z: Z,
        dx,
        dz,
        yaw,
        qx: 0,
        qy: Math.sin(yaw / 2),
        qz: 0,
        qw: Math.cos(yaw / 2),
        vx: dx * l.v,
        vy: 0,
        vz: dz * l.v,
        wx: 0,
        wy: 0,
        wz: 0,
        sp: l.v * Cars.k,
        mode: 0,
        re: 0.25 + Math.random() * 1.3,
        ro: Math.random() * 6,
        cr: [0, 0, 0, 0],
        fl: 0,
        gl: 0,
        hz: 0,
        bn: 0,
        m: [1450, 1400, 900, 1600, 1900, 4800, 11000, 13000, 16000, 8500, 9500, 2900, 17000, 850, 1700][k],
        hx: t.W / 2,
        hy: t.H / 2,
        hl: t.L / 2,
        sl: 0,
        wl: 15,
        id: l.id,
      });
    });
    /* the car parks of the mall: the nearest become real, the others stay where they stand (p.ml: one of them, p.tk: it is real now) */
    const ML =
      typeof Ml !== 'undefined'
        ? Ml.round(x, z, Math.min(R, 120), Math.min(q0 > 1 ? 260 : 150, MAXD - Cars.D.length))
        : [];
    for (const p of [...ML, ...Rf.cars.filter((p) => !p.ml)]) {
      if (Math.hypot(p[0] - x, p[1] - z) > R || Cars.D.length >= MAXD) continue;
      let old = 0;
      if (p.ml) Ml.take(p);
      else
        for (let i = 0; i < nc - 1; i++) {
          const o = Cars.C[i];
          if (Math.hypot(p[0] - o.x, p[1] - o.z) < o.R) old = 1;
        }
      if (old) continue;
      const k = pk(p[3]),
        t = T[k],
        yaw = p[2];
      Cars.D.push({
        rg,
        k,
        q: p[3],
        t,
        x: p[0],
        y: GY,
        z: p[1],
        dx: Math.sin(yaw),
        dz: Math.cos(yaw),
        yaw,
        qx: 0,
        qy: Math.sin(yaw / 2),
        qz: 0,
        qw: Math.cos(yaw / 2),
        vx: 0,
        vy: 0,
        vz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        sp: 0,
        mode: 2,
        re: 0,
        ro: 0,
        cr: [0, 0, 0, 0],
        fl: 0,
        gl: 0,
        hz: 3,
        bn: 0,
        m: [1450, 1400, 900, 1600, 1900, 4800, 11000, 13000, 16000, 8500, 9500, 2900, 17000, 850, 1700][k],
        hx: t.W / 2,
        hy: t.H / 2,
        hl: t.L / 2,
        sl: 0,
        wl: 15,
        id: -1,
      });
    }
  };
  /* the road under them has gone: everything on that span falls with it */
  Cars.drop = (W, q, v, p) => {
    if (!RN || !W.way) return;
    const r = W.way,
      a = q.a,
      b = q.b,
      mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2,
      R = a.distanceTo(b) / 2 + 16,
      ex = b.x - a.x,
      ez = b.z - a.z,
      l0 = Math.hypot(ex, ez) || 1,
      N = [];
    if (Math.hypot(mx - G.cam.position.x, mz - G.cam.position.z) < 2600) {
      const L = lanesNear(mx, mz, R).filter((l) => l.w === r);
      each(L, mx, mz, R, Cars.TT, (l, c, X, Y, Z, dx, dz) => {
        const s = ((X - a.x) * ex + (Z - a.z) * ez) / l0;
        if (s < -3 || s > l0 + 3 || Cars.D.length + N.length >= MAXD) return;
        const u = h1(c, l.id + 13),
          k = kind(u),
          t = T[k],
          yaw = Math.atan2(dx, dz),
          nr = p ? Math.exp(-Math.hypot(X - p.x, Z - p.z) / 12) : 0;
        N.push({
          k,
          q: u,
          t,
          x: X,
          y: Y + 0.05,
          z: Z,
          dx,
          dz,
          yaw,
          qx: 0,
          qy: Math.sin(yaw / 2),
          qz: 0,
          qw: Math.cos(yaw / 2),
          vx: dx * l.v * Cars.k + (v ? v.x * nr * 0.35 : 0),
          vy: nr * 3,
          vz: dz * l.v * Cars.k + (v ? v.z * nr * 0.35 : 0),
          wx: rn() * (0.5 + nr * 5),
          wy: rn() * (0.3 + nr * 3),
          wz: rn() * (0.5 + nr * 5),
          sp: l.v * Cars.k,
          mode: 1,
          re: 0,
          ro: 0,
          cr: [0, 0, 0, 0],
          fl: 0,
          gl: 0,
          hz: 2,
          bn: 0,
          m: [1450, 1400, 900, 1600, 1900, 4800, 11000, 13000, 16000, 8500, 9500, 2900, 17000, 850, 1700][k],
          hx: t.W / 2,
          hy: t.H / 2,
          hl: t.L / 2,
          sl: 0,
          wl: 15,
          id: l.id,
          nr,
        });
      });
    }
    (r.cut ??= []).push([W.s[q.i], W.s[q.j]]);
    for (const c of N) {
      Cars.D.push(c);
      if (c.nr > 0.45) Cars.wreck(c, 10 + c.nr * 10);
    }
  };
  const shed = (c, b, k, lx, ly, lz, sp) => {
    if (c.fl & b) return;
    c.fl |= b;
    const col = colOf(c.k, c.q),
      p = w2(c, lx, ly, lz);
    Sh.add(
      k,
      p,
      { x: c.vx * 0.8 + rn() * sp, y: c.vy * 0.6 + 1 + Math.random() * sp * 0.6, z: c.vz * 0.8 + rn() * sp },
      { s: 1, c: col, w: 9 },
    );
  };
  const w2 = (c, x, y, z) => {
    y -= c.hy;
    const ux = c.qy * z - c.qz * y + c.qw * x,
      uy = c.qz * x - c.qx * z + c.qw * y,
      uz = c.qx * y - c.qy * x + c.qw * z;
    return {
      x: c.x + x + 2 * (c.qy * uz - c.qz * uy),
      y: c.y + c.hy + y + 2 * (c.qz * ux - c.qx * uz),
      z: c.z + z + 2 * (c.qx * uy - c.qy * ux),
    };
  };
  /* damage: kind 0 roof, 1 front, 2 rear, 3 side */
  Cars.hurt = (c, k, a, sg = 1) => {
    if (a < 0.02) return;
    const o = c.cr[k];
    if (k === 3) c.cr[3] = clamp(o + a * sg, -0.95, 0.95);
    else c.cr[k] = Math.min(k ? 0.95 : 0.97, o + a);
    const t = c.t,
      sp = 3 + a * 14,
      tot = c.cr[0] + c.cr[1] + c.cr[2] + Math.abs(c.cr[3]),
      p = { x: c.x, y: c.y + c.hy, z: c.z },
      v = { x: c.vx * 0.6, y: 2, z: c.vz * 0.6 };
    if (tot > 0.12 && c.gl < 1) {
      const g = Math.min(1, c.gl + a * 1.6 + 0.12);
      Sh.bits('glass', p, v, ((g - c.gl) * 26) | 0, 4, { r: 2, s: 0.13 });
      c.gl = g;
    }
    Sh.bits('cbit', p, v, Math.min(9, a * 14) | 0, sp * 0.5, { r: 1.6, c: colOf(c.k, c.q) });
    if (k === 1 && c.cr[1] > 0.22) shed(c, 32, 'cbump', 0, 0.42, t.L / 2, sp);
    if (k === 1 && c.cr[1] > 0.5) shed(c, 16, 'chood', 0, t.bh, t.L / 2 - 0.8, sp);
    if (k === 2 && c.cr[2] > 0.25) shed(c, 64, 'cbump', 0, 0.45, -t.L / 2, sp);
    if (k === 3 && Math.abs(c.cr[3]) > 0.3) shed(c, sg > 0 ? 1 : 2, 'cdoor', (sg * t.W) / 2, 0.8, 0.25, sp);
    if ((k === 3 || k === 0) && tot > 0.8 && t.D[1] < t.B)
      shed(c, sg > 0 ? 4 : 8, 'cdoor', (sg * t.W) / 2, 0.8, -0.6, sp);
    if (tot > 0.7 && c.wl & (1 << (((c.q * 97) | 0) % 4))) {
      const i = ((c.q * 97) | 0) % 4;
      c.wl &= ~(1 << i);
      Sh.add(
        'cwheel',
        w2(c, ((i & 1 ? 1 : -1) * t.W) / 2, t.r, ((i & 2 ? 1 : -1) * t.wb) / 2),
        { x: c.vx + rn() * sp, y: 3 + Math.random() * sp * 0.5, z: c.vz + rn() * sp },
        { s: t.r / 0.33, w: 14 },
      );
    }
    if (a > 0.1 && G.t - (Cars.sn || 0) > 0.07) {
      Cars.sn = G.t;
      Snd.at('crunch', V3(c.x, c.y, c.z), G.cam.position, clamp(a * 1.3, 0.15, 0.9), 0.8 + Math.random() * 0.5);
    }
  };
  /* it comes apart: doors, wheels, panels, seats and the engine leave the shell; a tanker goes up in flames */
  Cars.wreck = (c, sp) => {
    if (c.wk) return;
    c.wk = 1;
    const t = c.t,
      cl = colOf(c.k, c.q),
      p = { x: c.x, y: c.y + c.hy, z: c.z },
      v = { x: c.vx * 0.8, y: 1.5, z: c.vz * 0.8 },
      at = (x, y, z) => w2(c, x, y, z),
      go = (k, q, o) =>
        Sh.add(k, q, { x: v.x + rn() * sp * 1.4, y: 0.8 + Math.random() * sp * 0.34, z: v.z + rn() * sp * 1.4 }, o);
    for (let i = 0; i < 4; i++)
      if (c.wl & (1 << i) && Math.random() < 0.8) {
        c.wl &= ~(1 << i);
        go('cwheel', at(((i & 1 ? 1 : -1) * t.W) / 2, t.r, ((i & 2 ? 1 : -1) * t.wb) / 2), { s: t.r / 0.33, w: 14 });
      }
    for (const sg of [-1, 1]) {
      shed(c, sg > 0 ? 1 : 2, 'cdoor', (sg * t.W) / 2, 0.8, 0.25, sp);
      if (t.D[1] < t.B) shed(c, sg > 0 ? 4 : 8, 'cdoor', (sg * t.W) / 2, 0.8, -0.6, sp);
    }
    shed(c, 16, 'chood', 0, t.bh, t.L / 2 - 0.8, sp);
    shed(c, 32, 'cbump', 0, 0.42, t.L / 2, sp);
    shed(c, 64, 'cbump', 0, 0.45, -t.L / 2, sp);
    go('cengine', at(0, 0.6, t.L / 2 - 0.8), { s: Math.min(1.7, t.r / 0.33), w: 6 });
    for (let i = 0; i < (t.bus ? 8 : 3); i++) go('seat', at(rn() * t.W * 0.6, 0.8, rn() * t.L * 0.5), { s: 1, w: 8 });
    Sh.bits('cbit', p, v, 24, sp, { r: 2, c: cl });
    Sh.bits('cbit', p, v, 12, sp, { r: 2, c: DK });
    Sh.bits('glass', p, v, 30, sp * 0.8, { r: 2, s: 0.14 });
    Sh.bits('cable', p, v, 2, sp * 0.6, { r: 1.4, s: 0.6 });
    for (let i = 0; i < 14; i++)
      Fx.emit({
        p: { x: p.x + rn() * 2, y: p.y, z: p.z + rn() * 2 },
        v: V3(v.x + rn() * sp * 2.4, Math.random() * sp, v.z + rn() * sp * 2.4),
        s: 0.07,
        type: 2,
        life: 0.4 + Math.random() * 0.8,
        a: 1.3,
        c: [1, 0.72, 0.36],
        drag: 0.5,
        bounce: 1,
      });
    c.gl = 1;
    for (const k of [0, 1, 2]) c.cr[k] = Math.max(c.cr[k], 0.35 + Math.random() * 0.5);
    c.cr[3] = clamp(c.cr[3] + rn() * 0.9, -0.95, 0.95);
    if (t.box > 1 && t.box < 6)
      for (let i = 0; i < 9; i++)
        go('duct', at(rn() * 2, 1.8, -t.L * 0.2 + rn() * 3), { s: 0.6 + Math.random() * 0.6, w: 5 });
    if (t.k === 'tank' && !c.ex) {
      c.ex = 1;
      const q = V3(c.x, c.y + 2, c.z);
      Bl.next = Bl.next || [];
      Bl.next.push([q, 0.25 + Math.random() * 0.4]);
    }
  };
  const DK = COL('#2a2d30');
  const kick = (c, vx, vy, vz, spin) => {
    c.mode = 1;
    c.sl = 0;
    c.vx += vx;
    c.vy += vy;
    c.vz += vz;
    c.wx += rn() * spin;
    c.wy += rn() * spin * 0.7;
    c.wz += rn() * spin;
  };
  /* pressure wave: flips light cars, shakes heavy ones */
  Cars.blast = (p, r, pw) => {
    if (p.y - r * 0.6 < City.ground(p.x, p.z) + 7) Cars.near(p.x, p.z);
    offRoad(p.x, p.y, p.z, r * 1.5 + 5, r + 4);
    for (const c of Cars.D) {
      const dx = c.x - p.x,
        dy = c.y + 0.5 - p.y,
        dz = c.z - p.z,
        d = Math.hypot(dx, dy, dz),
        R = r * 2.6 + 14;
      if (d > R) continue;
      const k = (1 - d / R) ** 1.4,
        s = pw * k * Math.sqrt(1500 / c.m) * 0.3;
      if (k > 0.03) c.gl = Math.min(1, Math.max(c.gl, k * 1.5));
      if (s < 1.3) continue;
      const h = Math.hypot(dx, dz) || 1;
      if (!c.mode) {
        c.vx = c.dx * c.sp;
        c.vz = c.dz * c.sp;
      }
      const lx = (dx * c.dz - dz * c.dx) / h;
      /* side-on cars roll over, end-on cars are pushed */ c.mode = 1;
      c.sl = 0;
      c.vx += (dx / h) * s;
      c.vz += (dz / h) * s;
      c.vy += s * 0.2;
      const rl = s * 0.5 * Math.abs(lx);
      c.wx += (dz / h) * rl + rn() * s * 0.1;
      c.wz += (-dx / h) * rl + rn() * s * 0.1;
      c.wy += rn() * s * 0.12;
      Cars.hurt(c, 3, k * 0.75, lx > 0 ? -1 : 1);
      if (k > 0.42) Cars.hurt(c, 0, k * 0.4);
      if (k > 0.6 && Math.random() < k) Cars.wreck(c, 8 + pw * k * 0.3);
      if (k > 0.5 && Math.random() < 0.5) c.bn = Math.max(c.bn, 0.35 + Math.random() * 0.6);
    }
  };
  /* a slab, a wall or a piece of the aircraft lands */
  Cars.thud = (p, v, m, r) => {
    if (m < 120 || v < 4) return;
    for (const c of Cars.D) {
      if (Math.abs(c.x - p.x) > r + 3.5 || Math.abs(c.z - p.z) > r + 3.5) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > r + 1.7 || Math.abs(p.y - c.y) > 4) continue;
      const E = clamp(m * v * v * 2.4e-6, 0.04, 0.9);
      Cars.hurt(c, 0, E * (0.7 + 0.5 * Math.random()), Math.random() < 0.5 ? 1 : -1);
      if (!c.mode) {
        c.vx = c.dx * c.sp * 0.3;
        c.vz = c.dz * c.sp * 0.3;
      }
      c.mode = 1;
      c.sl = 0;
      c.vy = Math.max(c.vy, E * 0.6);
      if (E > 0.55) Cars.wreck(c, 5 + E * 7);
      c.wx += rn() * E * 3;
      c.wz += rn() * E * 3;
    }
  };
  const cq = new THREE.Quaternion(),
    cv = V3(),
    ax = V3(),
    dq = new THREE.Quaternion(),
    im = V3(),
    lq = new THREE.Quaternion(),
    lp = V3();
  const free = (c, dt) => {
    c.vy -= 9.81 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z += c.vz * dt;
    let w = Math.hypot(c.wx, c.wy, c.wz);
    if (w > 9) {
      const k = 9 / w;
      c.wx *= k;
      c.wy *= k;
      c.wz *= k;
      w = 9;
    }
    cq.set(c.qx, c.qy, c.qz, c.qw);
    if (w > 1e-4) cq.premultiply(dq.setFromAxisAngle(ax.set(c.wx / w, c.wy / w, c.wz / w), w * dt)).normalize();
    const hy = c.hy * (1 - c.cr[0] * 0.4),
      R2 = c.hx * c.hx + hy * hy + c.hl * c.hl * 0.6;
    let tc = 0,
      hv = 0,
      hk = -1,
      hs = 1;
    const cy = c.y + c.hy,
      s0 = Sh.floor(c.x, c.z);
    if (s0 < -50) {
      /* into a crack in the ground */
      if (c.y < -58) c.dead = 1;
    } else if (s0 < 0) {
      if (c.y < -2) {
        c.vx *= 0.96;
        c.vz *= 0.96;
        c.vy = Math.max(c.vy, -1.2);
        if (c.y < -5) c.dead = 1;
      }
    } else
      for (let i = 0; i < 8; i++) {
        const lx = (i & 1 ? 1 : -1) * c.hx * 0.94,
          ly = i & 2 ? hy : -c.hy,
          lz = (i & 4 ? 1 : -1) * c.hl * 0.94;
        ax.set(lx, ly, lz).applyQuaternion(cq);
        const g = Math.max(s0, Bd.pile(c.x + ax.x, c.z + ax.z)),
          pen = g - (cy + ax.y);
        if (pen <= 0) continue;
        tc++;
        cv.set(c.wx, c.wy, c.wz).cross(ax);
        cv.x += c.vx;
        cv.y += c.vy;
        cv.z += c.vz;
        c.y += Math.min(0.12, pen * 0.35);
        if (cv.y >= 0) continue;
        if (-cv.y > hv) {
          hv = -cv.y;
          hk = i & 2 ? 0 : Math.abs(ax.y) < c.hy * 0.7 ? 3 : -1;
          hs = i & 1 ? 1 : -1;
          if (!(i & 2) && Math.abs(lz) > 0 && hk < 0 && -cv.y > 7) hk = i & 4 ? 1 : 2;
        }
        const j = (-(1 + (cv.y < -3 ? 0.16 : 0)) * cv.y) / (1 + (ax.lengthSq() / R2) * 2),
          tl = Math.hypot(cv.x, cv.z) || 1,
          f = Math.min(j * 0.62, tl * 0.24);
        im.set((-cv.x / tl) * f, j, (-cv.z / tl) * f);
        c.vx += im.x * 0.55;
        c.vy += im.y * 0.55;
        c.vz += im.z * 0.55;
        ax.cross(im).multiplyScalar(1.5 / R2);
        c.wx += ax.x;
        c.wy += ax.y;
        c.wz += ax.z;
      }
    if (hv > 3.2 && hk >= 0) {
      Cars.hurt(c, hk, clamp((hv - 2.6) * 0.028, 0, 0.4), hs);
      if (G.smk > 0.03)
        for (let i = 0; i < 5; i++)
          Fx.emit({
            p: { x: c.x + rn() * 2, y: c.y + 0.2, z: c.z + rn() * 2 },
            v: V3(c.vx * 0.4 + rn() * 7, 1 + Math.random() * 3, c.vz * 0.4 + rn() * 7),
            s: 0.06,
            type: 2,
            life: 0.3 + Math.random() * 0.5,
            a: 1.1,
            c: [1, 0.7, 0.35],
            drag: 0.5,
            bounce: 1,
          });
    }
    if (tc) {
      const k = 1 - Math.min(0.5, dt * (1.4 + tc * 0.25));
      c.vx *= k;
      c.vz *= k;
      c.wx *= k * k;
      c.wy *= k * k;
      c.wz *= k * k;
      if (c.vx ** 2 + c.vy ** 2 + c.vz ** 2 < 0.5 && w < 0.6) {
        c.sl += dt;
        if (c.sl > 0.5) c.mode = 2;
      } else c.sl = 0;
    }
    const sp = Math.hypot(c.vx, c.vz);
    if (sp > 4) {
      const h = Bd.where(c.x, c.y + 0.8, c.z) || City.hit(c.x, c.y + 0.8, c.z);
      if (h) {
        c.x -= c.vx * dt * 1.6;
        c.z -= c.vz * dt * 1.6;
        c.vx *= -0.18;
        c.vz *= -0.18;
        Cars.hurt(
          c,
          Math.abs(c.vx * c.dz - c.vz * c.dx) > Math.abs(c.vx * c.dx + c.vz * c.dz) ? 3 : 1,
          clamp(sp * 0.022, 0, 0.6),
          Math.random() < 0.5 ? 1 : -1,
        );
      }
    }
    c.qx = cq.x;
    c.qy = cq.y;
    c.qz = cq.z;
    c.qw = cq.w;
  };
  const drive = (c, dt) => {
    if (c.em) {
      Rs.drive(c, dt);
      return;
    }
    c.re -= dt;
    if (c.re < 0) {
      c.sp = Math.max(0, c.sp - dt * (6.5 + c.q * 2.5));
      c.hz = c.sp > 0.3 ? 1 : 2;
    }
    c.x += c.dx * c.sp * dt;
    c.z += c.dz * c.sp * dt;
    c.ro += (c.sp * dt) / c.t.r;
    c.vx = c.dx * c.sp;
    c.vz = c.dz * c.sp;
    if (c.sp > 1) {
      const a = Bd.pile(c.x + c.dx * (c.hl + 0.4), c.z + c.dz * (c.hl + 0.4));
      if (a > GY + 0.45) {
        Cars.hurt(c, 1, clamp(c.sp * 0.045, 0.05, 0.7));
        c.vx *= 0.35;
        c.vz *= 0.35;
        c.vy = c.sp * 0.16;
        c.wx += c.dz * c.sp * 0.09;
        c.wz -= c.dx * c.sp * 0.09;
        c.wy += rn() * 2;
        c.mode = 1;
        return;
      }
      for (const o of Cars.D) {
        if (o === c) continue;
        const dx = o.x - c.x,
          dz = o.z - c.z,
          f = dx * c.dx + dz * c.dz,
          l = Math.abs(-dx * c.dz + dz * c.dx),
          g = c.hl + o.hl;
        if (f > 0 && f < g && l < 1.6) {
          const rv = c.sp - (o.vx * c.dx + o.vz * c.dz);
          if (rv > 1) {
            const a = clamp((rv - 1) * 0.04, 0.02, 0.6);
            Cars.hurt(c, 1, a);
            Cars.hurt(o, 2, a);
            c.sp = Math.max(0, c.sp - rv * 0.75);
            if (!o.mode) o.sp += rv * 0.4;
            else {
              o.vx += c.dx * rv * 0.4;
              o.vz += c.dz * rv * 0.4;
              if (o.mode === 2) o.mode = 1;
            }
            if (rv > 7) {
              c.mode = 1;
              c.wy += rn() * rv * 0.35;
            }
          } else c.sp = Math.min(c.sp, Math.max(0, o.vx * c.dx + o.vz * c.dz));
          break;
        } else if (f > 0 && f < g + 6 && l < 1.6 && c.re < 0.2) c.sp = Math.max(0, c.sp - dt * 5);
      }
    }
  };
  /* the aircraft itself sweeps through the street */
  const swept = (c) => {
    for (const b of Wr.B) {
      if (!b.on || b.rest > 1.4) continue;
      const dx = c.x - b.p.x,
        dy = c.y + 0.8 - b.p.y,
        dz = c.z - b.p.z,
        r = Math.max(b.x[0], b.x[1], b.x[2]) + 3;
      if (Math.abs(dx) > r || Math.abs(dz) > r || Math.abs(dy) > r) continue;
      lp.set(dx, dy, dz).applyQuaternion(lq.copy(b.q).invert());
      if (Math.abs(lp.x) > b.x[0] + 1.2 || Math.abs(lp.y) > b.x[1] + 1 || Math.abs(lp.z) > b.x[2] + 1.6) continue;
      const rv = Math.hypot(b.v.x - c.vx, b.v.y - c.vy, b.v.z - c.vz);
      if (rv < 5 || G.t - (c.ht || -9) < 0.25) continue;
      c.ht = G.t;
      const k = (b.m / (b.m + c.m)) * (0.3 + Math.random() * 0.22);
      if (!c.mode) {
        c.vx = c.dx * c.sp;
        c.vz = c.dz * c.sp;
      }
      c.vx += (b.v.x - c.vx) * k + rn() * rv * 0.08;
      c.vz += (b.v.z - c.vz) * k + rn() * rv * 0.08;
      c.vy += Math.min(3.2, rv * (0.015 + Math.random() * 0.03));
      c.wx += rn() * Math.min(9, rv * 0.12);
      c.wy += rn() * Math.min(9, rv * 0.12);
      c.wz += rn() * Math.min(9, rv * 0.12);
      if (rv > 24) Cars.wreck(c, 6 + rv * 0.16);
      c.mode = 1;
      c.sl = 0;
      const sd = (b.v.x * c.dz - b.v.z * c.dx) / rv;
      Cars.hurt(
        c,
        Math.abs(sd) > 0.6 ? 3 : b.v.x * c.dx + b.v.z * c.dz > 0 ? 2 : 1,
        clamp(rv * 0.012, 0.1, 0.9),
        sd > 0 ? -1 : 1,
      );
      if (lp.y < 0) Cars.hurt(c, 0, clamp(rv * 0.01, 0.1, 0.8));
      if (Math.random() < 0.35) c.bn = Math.max(c.bn, 0.5);
    }
  };
  G.onBlast = (p, r, pw) => {
    Cars.blast(p, r, pw);
    Lv.blast(p, r);
    St.blast(p, r, pw);
    Tw.blast(p, r, pw);
    Br.blast(p, r * 0.8, clamp(pw / 60, 0.2, 1));
    G.folk?.blast(p, r, pw);
  };
  G.onThud = (p, v, m, r) => {
    Cars.thud(p, v, m, r);
    Ax.thud(p, v, m, r);
    G.folk?.thud(p, v, m, r);
  };
  Cars.reset = () => {
    WG.clear();
    Cars.D.length = 0;
    Cars.C.length = 0;
    if (typeof Ml !== 'undefined') Ml.free();
    nc = 0;
    Cars.k = 1;
    if (G.u.uCr) for (const v of CR()) v.set(0, 0, -1, 0);
  };
  const PX = new Float64Array(MAXD + 64),
    PZ = new Float64Array(MAXD + 64),
    PH = new Float64Array(MAXD + 64);
  Cars.step = (dt) => {
    if (!RN) return;
    const crash = S.wreck && S.impact;
    Cars.k = crash ? Math.max(0, Cars.k - dt / 2.6) : Math.min(1, Cars.k + dt * 0.5);
    Cars.TT += dt * Cars.k * (Cars.sl || 1); /* snow, a quake: slower */
    G.u.uTT.value = Cars.TT;
    if (crash && Wr.on && !Cars.off) {
      Wr.focus(lp);
      const g = City.ground(lp.x, lp.z);
      if (g > 0 && lp.y < GY + 260 && (!nc || Math.hypot(lp.x - lastX, lp.z - lastZ) > 120))
        Cars.region(lp.x, lp.z, q0 > 1 ? 230 : 170);
    }
    const n = Math.max(1, Math.ceil(dt / 0.0167)),
      h = dt / n;
    if (Cars.D.length) {
      for (let s = 0; s < n; s++) {
        const wr = Wr.on;
        for (const c of Cars.D) {
          if (c.dead) continue;
          if (wr) swept(c);
          if (c.mode === 0) drive(c, h);
          else if (c.mode === 1) free(c, h);
        }
      }
      /* every flying car against every other: up to 390 times 390. The places stand in lists of numbers, so that the many that are nowhere near cost next to nothing */
      const nD = Cars.D.length;
      for (let i = 0; i < nD; i++) {
        const c = Cars.D[i];
        PX[i] = c.x;
        PZ[i] = c.z;
        PH[i] = c.hl;
      }
      for (let i = 0; i < nD; i++) {
        const a = Cars.D[i];
        if (a.mode !== 1 || a.dead) continue;
        const ah = PH[i];
        for (let j = 0; j < nD; j++) {
          const dx = PX[j] - PX[i],
            dz = PZ[j] - PZ[i],
            r = (ah + PH[j]) * 0.62;
          if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
          const b = Cars.D[j];
          if (b === a || b.dead || (b.mode === 1 && j < i)) continue;
          const dy = b.y - a.y;
          if (Math.abs(dy) > 1.7) continue;
          const d = Math.hypot(dx, dz) || 0.1;
          if (d > r) continue;
          const nx = dx / d,
            nz = dz / d,
            rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          const pu = (r - d) * 0.12;
          a.x -= nx * pu;
          a.z -= nz * pu;
          PX[i] = a.x;
          PZ[i] = a.z;
          if (rv < 1) continue;
          const k = ((2 * rv) / (1 / a.m + 1 / b.m)) * 0.58;
          a.vx -= (nx * k) / a.m;
          a.vz -= (nz * k) / a.m;
          if (!b.mode) {
            b.vx = b.dx * b.sp;
            b.vz = b.dz * b.sp;
          }
          b.vx += (nx * k) / b.m;
          b.vz += (nz * k) / b.m;
          b.mode = 1;
          b.sl = 0;
          b.wy += rn() * rv * 0.25;
          a.wy += rn() * rv * 0.25;
          const q = clamp(rv * 0.022, 0.02, 0.5);
          Cars.hurt(a, Math.random() < 0.5 ? 1 : 3, q);
          Cars.hurt(b, 3, q, rn() > 0 ? 1 : -1);
        }
      }
    }
    draw();
  };
  let LN = null,
    lx = 1e9,
    lz = 1e9;
  const CNT = T.map(() => 0);
  const put = (k, x, y, z, qx, qy, qz, qw, cr, col, sd, fl, gl, hz, bn) => {
    const i = CNT[k];
    if (i >= MAXN) return;
    CNT[k]++;
    const A = M[k].geometry.attributes,
      o = i * 4;
    let a = A.iP.array;
    a[o] = x;
    a[o + 1] = y;
    a[o + 2] = z;
    a = A.iQ.array;
    a[o] = qx;
    a[o + 1] = qy;
    a[o + 2] = qz;
    a[o + 3] = qw;
    a = A.iC.array;
    if (cr) {
      a[o] = cr[0];
      a[o + 1] = cr[1];
      a[o + 2] = cr[2];
      a[o + 3] = cr[3];
    } else a[o] = a[o + 1] = a[o + 2] = a[o + 3] = 0;
    a = A.iD.array;
    a[o] = col.r;
    a[o + 1] = col.g;
    a[o + 2] = col.b;
    a[o + 3] = sd;
    a = A.iE.array;
    a[o] = fl;
    a[o + 1] = gl;
    a[o + 2] = hz;
    a[o + 3] = bn;
  };
  const wheels = (t, x, y, z, ro, wl, hy) => {
    for (let i = 0; i < 4; i++) {
      if (!(wl & (1 << i)) || WN >= MW) continue;
      ax.set(
        (i & 1 ? 1 : -1) * (t.W / 2 - 0.12),
        t.r - hy,
        ((i & 2 ? 1 : -1) * t.wb) / 2 + (t.zx ?? (t.box ? 0.3 : t.bus ? 0.1 : 0)),
      ).applyQuaternion(cq);
      const o = WN++ * 4;
      let a = wheel.geometry.attributes.iP.array;
      a[o] = x + ax.x;
      a[o + 1] = y + hy + ax.y;
      a[o + 2] = z + ax.z;
      a[o + 3] = t.r;
      dq.setFromEuler(e0.set(ro, i & 1 ? 0 : Math.PI, 0, 'YXZ'));
      dq.premultiply(cq);
      a = wheel.geometry.attributes.iQ.array;
      a[o] = dq.x;
      a[o + 1] = dq.y;
      a[o + 2] = dq.z;
      a[o + 3] = dq.w;
    }
  };
  let SHN = 0;
  const shade = (x, y, z, yaw, h, hx, hl) => {
    if (SHN >= MAXN + MAXD + 1300) return;
    const o = SHN++ * 4;
    let a = shad.geometry.attributes.iP.array;
    a[o] = x;
    a[o + 1] = y;
    a[o + 2] = z;
    a = shad.geometry.attributes.iQ.array;
    a[o] = -yaw;
    a[o + 1] = h;
    a[o + 2] = hx;
    a[o + 3] = hl;
  };
  const draw = () => {
    const c = G.cam.position;
    CNT.fill(0);
    WN = 0;
    SHN = 0;
    const on = c.y < GY + 620;
    G.u.uNr.value.set(c.x, c.z, on ? RN : -1, 0);
    if (on) {
      if (!LN || Math.hypot(c.x - lx, c.z - lz) > 60) {
        LN = lanesNear(c.x, c.z, RN + 70);
        lx = c.x;
        lz = c.z;
      }
      const tt = Cars.TT;
      each(LN, c.x, c.z, RN, tt, (l, i, X, Y, Z, dx, dz) => {
        if (l.w && WG.size && WG.has(l.id + '|' + i)) return;
        if (nc && !l.w) {
          for (let j = 0; j < nc; j++) {
            const o = Cars.C[j],
              d = (o.tt - tt) * l.v;
            if (Math.hypot(X + l.dx * d - o.x, Z + l.dz * d - o.z) < o.R) return;
          }
        }
        const q = h1(i, l.id + 13),
          k = kind(q),
          t = T[k],
          yaw = Math.atan2(dx, dz);
        if (l.w) Y += 0.0;
        put(
          k,
          X,
          Y,
          Z,
          0,
          Math.sin(yaw / 2),
          0,
          Math.cos(yaw / 2),
          null,
          colOf(k, q),
          fr(q * 53.7),
          0,
          0,
          Cars.k < 0.98 ? 1 : 0,
          0,
        );
        const d = Math.hypot(X - c.x, Z - c.z, c.y - Y);
        if (d < 125) {
          cq.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
          wheels(t, X, Y, Z, (tt * l.v) / t.r, 15, t.H / 2);
        }
        if (d < 330) shade(X, Y, Z, yaw, t.H, t.W / 2, t.L / 2);
      });
    }
    if (typeof Ml !== 'undefined') Ml.sync();
    if (on)
      for (const p of Rf.cars) {
        let old = p.tk ? 1 : 0;
        for (let j = 0; j < nc && !p.ml; j++) {
          const o = Cars.C[j];
          if (Math.hypot(p[0] - o.x, p[1] - o.z) < o.R) {
            old = 1;
            break;
          }
        }
        if (old) continue;
        const d = Math.hypot(p[0] - c.x, p[1] - c.z, c.y - GY);
        if (d > 420) continue;
        const k = pk(p[3]),
          t = T[k],
          yaw = p[2],
          w = Math.sin(yaw / 2),
          e = Math.cos(yaw / 2);
        put(k, p[0], GY, p[1], 0, w, 0, e, null, colOf(k, p[3]), fr(p[3] * 53.7), 0, 0, p[4] > G.t ? 1 : 3, 0);
        if (d < 110) {
          cq.set(0, w, 0, e);
          wheels(t, p[0], GY, p[1], 0, 15, t.H / 2);
        }
        if (d < 300) shade(p[0], GY, p[1], yaw, t.H, t.W / 2, t.L / 2);
      }
    for (const o of Cars.D) {
      /* full: without this the place of the last car of its kind was written over */
      if (o.dead || CNT[o.k] >= MAXN) continue;
      const sd = fr(o.q * 53.7);
      put(o.k, 0, 0, 0, o.qx, o.qy, o.qz, o.qw, o.cr, colOf(o.k, o.q), sd, o.fl, o.gl, o.hz, o.bn);
      cq.set(o.qx, o.qy, o.qz, o.qw);
      const A = M[o.k].geometry.attributes.iP.array,
        i = (CNT[o.k] - 1) * 4;
      ax.set(0, -o.hy, 0).applyQuaternion(cq);
      A[i] = o.x + ax.x;
      A[i + 1] = o.y + o.hy + ax.y;
      A[i + 2] = o.z + ax.z;
      if (Math.hypot(o.x - c.x, o.z - c.z) < 260) {
        const hy = o.hy;
        wheels(o.t, o.x, o.y, o.z, o.ro, o.wl, hy);
      }
      if (o.y < Math.max(GY, Bd.pile(o.x, o.z)) + 1.2) {
        ax.set(0, 0, 1).applyQuaternion(cq);
        shade(
          o.x,
          Math.max(GY, Bd.pile(o.x, o.z)),
          o.z,
          Math.atan2(ax.x, ax.z),
          o.t.H * (1 - o.cr[0] * 0.4),
          o.t.W / 2,
          o.t.L / 2,
        );
      }
    }
    Cars.more?.(shade);
    for (let i = 0; i < M.length; i++) {
      const g = M[i].geometry;
      g.instanceCount = CNT[i];
      if (CNT[i])
        for (const k of ['iP', 'iQ', 'iC', 'iD', 'iE']) {
          const a = g.attributes[k];
          a._updateRange.offset = 0;
          a._updateRange.count = CNT[i] * 4;
          a.needsUpdate = !0;
        }
    }
    for (const [m, n] of [
      [wheel, WN],
      [shad, SHN],
    ]) {
      m.geometry.instanceCount = n;
      if (n)
        for (const k of ['iP', 'iQ']) {
          const a = m.geometry.attributes[k];
          a._updateRange.offset = 0;
          a._updateRange.count = n * 4;
          a.needsUpdate = !0;
        }
    }
    Cars.n = CNT.reduce((a, b) => a + b, 0);
  };
  Cars.M = M;
  Cars.T = T;
  Cars.h1 = h1;
  Cars.lanesNear = lanesNear;
}
