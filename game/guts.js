/* What is inside the 747 between skin and lining, seen when it tears: frames and stringers, insulation, looms, ducts, pipes, cables, floor beams, containers, the tanks in the wings,
   strips of torn skin along every break and wires that hang out of it and swing. Everything is made of four-cornered faces, so that damage.js and frag.js can cut it. */
const Gi = { U: { uGt: { value: 0 } }, L: [] };
{
  const { sub, add, mul, crs, len, nrm, lp } = Hd.v;
  const c = (s, k = 1) => COL(s).multiplyScalar(k),
    PR = [c('#868c78'), c('#7a8170'), c('#92978a')],
    PD = c('#5c6153'),
    AL = c('#a9aeb1'),
    AD = c('#7f868a'),
    BL = [c('#d3cbb2'), c('#c3bca6'), c('#dcd7c6'), c('#b9b6ab')],
    FO = c('#c8cccd'),
    WI = ['#e6e2d4', '#e6e2d4', '#3f74b8', '#26282b', '#c23a26', '#e2b233', '#3f8f57', '#cfc9ba'].map((s) => c(s)),
    HY = ['#3b74b4', '#cfae3a', '#3f8a55', '#a3a8ab'].map((s) => c(s)),
    DU = c('#d9d8d0'),
    OR = c('#c9682a'),
    TI = c('#8f8577'),
    F1 = -0.62,
    F2 = 2.55;
  /* pipe or wire of n sides */
  const tube = (m, P, r, n, col) => {
    let x = null,
      last = null;
    for (let i = 0; i < P.length; i++) {
      const d = nrm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
      x = x ? nrm(sub(x, mul(d, Hd.v.dot(x, d)))) : Hd.v.perp(d);
      const y = crs(d, x),
        row = [];
      for (let k = 0; k < n; k++) {
        const t = (k / n) * TAU;
        row.push(add(add(P[i], x, Math.cos(t) * r), y, Math.sin(t) * r));
      }
      if (last) for (let k = 0; k < n; k++) m.quad(last[k], last[(k + 1) % n], row[(k + 1) % n], row[k], col);
      last = row;
    }
  };
  const flat = (m, P, w, d, col) => {
    /* strip along points, w wide in direction d */
    for (let i = 0; i < P.length - 1; i++)
      m.quad(add(P[i], d, -w / 2), add(P[i], d, w / 2), add(P[i + 1], d, w / 2), add(P[i + 1], d, -w / 2), col);
  };
  /* web with holes in it: only the metal between them. u: along, v: up */
  const web = (m, o, u, v, L, H, n, col, th = 0) => {
    const U = nrm(u),
      V = nrm(v),
      f = (a, b) => add(add(o, U, a), V, b),
      w = L / n;
    for (let i = 0; i < n; i++) {
      const x = i * w,
        r = Math.min(w, H) * 0.33,
        k = 8,
        cx = x + w / 2,
        cy = H / 2;
      const P = (t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r],
        Q = (t) => {
          const a = Math.cos(t),
            b = Math.sin(t),
            s = 1 / Math.max(Math.abs(a) / (w / 2), Math.abs(b) / (H / 2));
          return [cx + a * s, cy + b * s];
        };
      for (let j = 0; j < k; j++) {
        const a = ((j - 0.5) / k) * TAU,
          b = ((j + 0.5) / k) * TAU;
        m.quad(f(...P(a)), f(...P(b)), f(...Q(b)), f(...Q(a)), col);
      }
    }
    void th;
  };
  Object.assign(Gi, { tube, web });
  /* the wells of the gear are built elsewhere: nothing of this may stand in them. s: metres from the nose */
  const well = (s) => (s > 29.6 && s < 37.3) || (s > 3.9 && s < 8.8);
  /* ---------- one barrel of the hull ---------- */
  Gi.inside = (k, m, a, b, sec, Z0) => {
    const R = RNG(k * 53 + 2),
      at = (s, t, r) => {
        const p = sec(clamp(s, 0.05, 70.2), t);
        const y = (Jet.lib.cub(Jet.lib.TM, clamp(s, 0, 70)) + Jet.lib.cub(Jet.lib.TB, clamp(s, 0, 70))) / 2;
        /* less room behind the lining of the upper deck */
        if (s < 24.5 && p[1] > 2.3) r = 1 - (1 - r) * 0.2;
        return [p[0] * r, y + (p[1] - y) * r, s + Z0];
      },
      full = k > 1 && k < 18,
      wd = (s, y, q = 0.955) => {
        let lo = 0,
          hi = Math.PI;
        for (let i = 0; i < 14; i++) {
          const t = (lo + hi) / 2;
          sec(s, t)[1] > y ? (lo = t) : (hi = t);
        }
        return sec(s, (lo + hi) / 2)[0] * q;
      };
    /* hoops between the existing ones: web, inner flange, bent towards the rear */
    const N = 28;
    /* they stand between the windows */
    for (let s = Math.ceil((a - 5.154) / 0.508) * 0.508 + 5.154; s < b; s += 0.508) {
      if (s < 1.5) continue;
      for (let i = 0; i < N; i++) {
        const t = (i / N) * TAU,
          u = ((i + 1) / N) * TAU,
          p = at(s, t, 0.988),
          q = at(s, u, 0.988),
          p2 = at(s, t, 0.958),
          q2 = at(s, u, 0.958),
          c0 = PR[(i + (s | 0)) % 3];
        m.quad(p, q, q2, p2, c0);
        m.quad(p2, q2, [q2[0], q2[1], q2[2] + 0.05], [p2[0], p2[1], p2[2] + 0.05], PD);
      }
    }
    /* stringers: hat sections all round, every second one drawn */
    const ns = full ? 32 : 20;
    for (let i = 0; i < ns; i++) {
      const t = ((i + 0.5) / ns) * TAU,
        d = 0.055 / 3.2;
      if (!full && a < 1) break;
      /* none runs across the windows */
      {
        const y0 = at((a + b) / 2, t, 0.985)[1],
          m = (a + b) / 2;
        if (Math.abs(t - Math.PI / 2) < 1.4 || Math.abs(t - Math.PI * 1.5) < 1.4)
          if ((y0 > 0.12 && y0 < 0.72 && m > 4 && m < 61.5) || (y0 > 3.3 && y0 < 3.95 && m > 7.5 && m < 23.5)) continue;
      }
      const n = 2;
      for (let j = 0; j < n; j++) {
        const s0 = mix(a, b, j / n),
          s1 = mix(a, b, (j + 1) / n);
        m.quad(
          at(s0, t - d, 0.99),
          at(s1, t - d, 0.99),
          at(s1, t - d * 0.55, 0.976),
          at(s0, t - d * 0.55, 0.976),
          PR[i % 3],
        );
        m.quad(
          at(s0, t - d * 0.55, 0.976),
          at(s1, t - d * 0.55, 0.976),
          at(s1, t + d * 0.55, 0.976),
          at(s0, t + d * 0.55, 0.976),
          PR[(i + 1) % 3],
        );
        m.quad(
          at(s0, t + d * 0.55, 0.976),
          at(s1, t + d * 0.55, 0.976),
          at(s1, t + d, 0.99),
          at(s0, t + d, 0.99),
          PR[i % 3],
        );
      }
    }
    /* blankets stuffed between the hoops, a pillow each; not where windows are */
    if (k > 0 && k < 19)
      for (let s = Math.ceil(a / 0.51) * 0.51; s < b - 0.3; s += 0.51)
        for (let i = 0; i < 18; i++) {
          const t = ((i + 0.5) / 18) * TAU,
            y = at(s, t, 1)[1];
          if ((y > 0.0 && y < 0.95 && s > 4.5 && s < 61) || (y > 3.2 && y < 4.05 && s > 8 && s < 23)) continue;
          if (R() < 0.12 || (well(s) && y < -1.5)) continue;
          const h = TAU / 36,
            c0 = BL[(R() * 4) | 0],
            q = (u, v, r) => at(s + 0.05 + u * 0.42, t + (v * 2 - 1) * h * 0.92, r),
            C = q(0.5, 0.5, 0.962 - R() * 0.008);
          const E = [
            q(0, 0, 0.972),
            q(0.5, 0, 0.965),
            q(1, 0, 0.972),
            q(1, 0.5, 0.965),
            q(1, 1, 0.972),
            q(0.5, 1, 0.965),
            q(0, 1, 0.972),
            q(0, 0.5, 0.965),
          ];
          for (let j = 0; j < 4; j++) m.quad(C, E[(j * 2 + 7) % 8], E[j * 2], E[j * 2 + 1], c0);
        }
    if (k < 1 || k > 18) return;
    const run = (t, r, wob = 0) => {
      const P = [],
        n = 5;
      for (let i = 0; i <= n; i++)
        P.push(at(mix(a, b, i / n), t + Math.sin(i * 1.7 + k) * wob, r + Math.cos(i * 2.3 + k) * wob * 0.5));
      return P;
    };
    /* looms: over the ceiling, along the side walls, under the floor. Each a dozen single wires */
    const loom = (t, r, n, R0) => {
      for (let i = 0; i < n; i++) {
        const o = R() * TAU,
          q = Math.sqrt(R()) * R0;
        tube(
          m,
          run(t + (Math.cos(o) * q) / 3.2, r + (Math.sin(o) * q) / 3.4, 0.004),
          0.007 + R() * 0.007,
          3,
          WI[(R() * 8) | 0],
        );
      }
      for (let s = Math.ceil(a / 0.51) * 0.51 + 0.2; s < b; s += 0.51) {
        const p = at(s, t, r);
        m.box(p[0], p[1], p[2], R0 * 2.6, R0 * 2.6, 0.02, c('#f1efe6'));
      }
    };
    /* over the upper deck there is hardly any room behind the ceiling */
    const lowc = a < 23.5;
    loom(0.3, lowc ? 0.966 : 0.93, lowc ? 4 : 7, lowc ? 0.02 : 0.045);
    loom(-0.36, lowc ? 0.966 : 0.935, 5, lowc ? 0.02 : 0.035);
    loom(1.02, 0.965, 4, 0.02);
    loom(-1.02, 0.965, 5, 0.02);
    loom(1.86, 0.93, 7, 0.045);
    loom(-1.9, 0.935, 5, 0.035);
    /* air: a big soft duct in the crown, two smaller ones beside it, risers behind the wall */
    const duct = (P, r, col) => {
      tube(m, P, r, 9, col);
    };
    if (a > 23) {
      const cr = a > 22 && a < 60 ? 0.86 : 0.9;
      if (a > 21) duct(run(0.0, cr), 0.17, DU);
      duct(run(0.17, 0.915), 0.075, FO);
      duct(run(-0.18, 0.915), 0.075, FO);
      for (let s = Math.ceil(a / 1.53) * 1.53 + 0.26; s < b; s += 1.53)
        for (const e of [-1, 1]) {
          const P = [];
          for (let i = 0; i <= 5; i++) P.push(at(s, e * mix(0.55, 1.95, i / 5), 0.966));
          tube(m, P, 0.03, 5, FO);
        }
    }
    /* pipes and steering cables under the floor */
    HY.forEach((h, i) => {
      const y = F1 - 0.33 - i * 0.045,
        P = [];
      for (let j = 0; j <= 3; j++) P.push([1.55 + i * 0.05, y, mix(a, b, j / 3) + Z0]);
      tube(m, P, 0.013, 5, h);
      if (i < 2)
        tube(
          m,
          P.map((p) => [-p[0] - 0.3, p[1], p[2]]),
          0.016,
          5,
          HY[i + 2],
        );
    });
    for (let i = 0; i < 6; i++) {
      const x = -0.4 + i * 0.045 + (i > 2 ? 0.6 : 0);
      tube(
        m,
        [
          [x, F1 - 0.26, a + Z0],
          [x, F1 - 0.265, (a + b) / 2 + Z0],
          [x, F1 - 0.26, b + Z0],
        ],
        0.005,
        3,
        AD,
      );
    }
    for (const s of [mix(a, b, 0.35)])
      for (const x of [-0.36, 0.24]) m.cyl(x + 0.05, F1 - 0.3, s + Z0, 0.05, 0.16, 8, TI, 'x');
    /* floor: beams with holes under the panels, posts down to the hold, rails for the seats */
    if (a > 2.5 && b < 61)
      for (let s = Math.ceil(a / 0.508) * 0.508 + 0.25; s < b; s += 0.508) {
        const w = wd(s, F1 - 0.15);
        web(m, [-w, F1 - 0.29, s + Z0], [1, 0, 0], [0, 1, 0], w * 2, 0.19, 11, PR[(s * 2) & 1]);
        for (const y of [F1 - 0.29, F1 - 0.1])
          m.quad([-w, y, s + Z0 - 0.03], [w, y, s + Z0 - 0.03], [w, y, s + Z0 + 0.03], [-w, y, s + Z0 + 0.03], PD);
        if (!well(s) && s > 9)
          for (const x of [-1.62, 1.62]) {
            m.quad(
              [x - 0.03, F1 - 0.29, s + Z0],
              [x + 0.03, F1 - 0.29, s + Z0],
              [x + 0.03, -2.72, s + Z0],
              [x - 0.03, -2.72, s + Z0],
              AL,
            );
            m.quad(
              [x, F1 - 0.29, s + Z0 - 0.025],
              [x, F1 - 0.29, s + Z0 + 0.025],
              [x, -2.72, s + Z0 + 0.025],
              [x, -2.72, s + Z0 - 0.025],
              AL,
            );
          }
      }
    if (a > 8 && b < 60)
      for (const x of [-2.6, -2.12, -0.84, -0.36, 0.36, 0.84, 2.12, 2.6])
        m.quad(
          [x - 0.014, F1 + 0.008, a + Z0],
          [x - 0.014, F1 + 0.008, b + Z0],
          [x + 0.014, F1 + 0.008, b + Z0],
          [x + 0.014, F1 + 0.008, a + Z0],
          AD,
        );
    /* hold: rollers, lining, containers in pairs, loose bags in the last one */
    const hold = (s) => s > 9.6 && s < 53 && !well(s) && !well(s - 0.7) && !well(s + 0.7);
    for (let s = Math.ceil(a / 0.45) * 0.45; s < b; s += 0.45)
      if (hold(s)) for (const x of [-1.25, -0.4, 0.4, 1.25]) m.box(x, -2.71, s + Z0, 0.18, 0.05, 0.05, AD);
    const uld = (s, sd, col) => {
      const z = s + Z0,
        d = 0.72,
        o = [
          [0.06, -2.66],
          [1.36, -2.66],
          [Math.min(2.3, wd(s, -2.0, 0.9)), -2.02],
          [Math.min(2.36, wd(s, -1.1, 0.9)), -1.06],
          [0.06, -1.06],
        ].map((p) => [p[0] * sd, p[1]]),
        E = c('#6d757a');
      for (let i = 0; i < 5; i++) {
        const A = o[i],
          B = o[(i + 1) % 5];
        m.quad([A[0], A[1], z - d], [B[0], B[1], z - d], [B[0], B[1], z + d], [A[0], A[1], z + d], i === 4 ? AL : col);
        const n = nrm([B[1] - A[1], A[0] - B[0], 0]);
        for (const e of [-d, d])
          flat(
            m,
            [
              [A[0], A[1], z + e],
              [B[0], B[1], z + e],
            ],
            0.07,
            [0, 0, 1],
            E,
          );
        for (let j = 1; j < 4; j++) {
          const p = lp([A[0], A[1], 0], [B[0], B[1], 0], j / 4);
          m.quad(
            add([p[0], p[1], z - d], n, 0.012),
            add([p[0] + 0.0, p[1], z + d], n, 0.012),
            add([p[0], p[1] + 0.03, z + d], n, 0.012),
            add([p[0], p[1] + 0.03, z - d], n, 0.012),
            E,
          );
        }
      }
      for (const e of [-d, d]) {
        const f = e > 0 ? c('#6f7c86') : col;
        m.quad(
          [o[0][0], o[0][1], z + e],
          [o[1][0], o[1][1], z + e],
          [o[2][0], o[2][1], z + e],
          [o[3][0], o[3][1], z + e],
          f,
        );
        m.quad(
          [o[0][0], o[0][1], z + e],
          [o[3][0], o[3][1], z + e],
          [o[4][0], o[4][1], z + e],
          [o[0][0], o[0][1], z + e],
          f,
        );
        /* pressed ribs, a bar across, a label */
        const g = Math.sign(e) * 0.014,
          x1 = Math.abs(o[1][0]);
        for (let i = 1; i < 7; i++)
          m.box(sd * (0.06 + (x1 * i) / 7), -1.86, z + e + g, 0.035, 1.5, 0.022, i % 2 ? AL : col);
        m.box(sd * x1 * 0.52, -1.9, z + e + g * 2.4, x1 * 0.95, 0.06, 0.025, E);
        m.box(sd * x1 * 0.45, -1.42, z + e + g * 2.2, 0.34, 0.2, 0.008, c('#e9e6da'));
        m.box(sd * x1 * 0.45, -1.42, z + e + g * 2.6, 0.26, 0.05, 0.008, c(R() < 0.5 ? '#b3402c' : '#2c5f9e'));
      }
    };
    const UC = ['#c3c8ca', '#b4babd', '#cfd2d2', '#aeb8bf'].map((q) => c(q)),
      BG = ['#24324a', '#5a2230', '#2f2f31', '#7a6a4c', '#3c5a48', '#8a8d90', '#9a3b22', '#b9b2a0'].map((q) => c(q));
    for (let s = Math.ceil(a / 1.56) * 1.56 + 0.05; s < b; s += 1.56) {
      if (!hold(s) || s - 0.72 < a - 0.4 || s + 0.72 > b + 0.4) continue;
      if (s > 48.5) {
        for (let i = 0; i < 16; i++)
          m.box(
            (R() - 0.5) * 2.9,
            -2.5 + R() * 0.8,
            s + Z0 + (R() - 0.5) * 1.3,
            0.3 + R() * 0.35,
            0.22 + R() * 0.2,
            0.45 + R() * 0.25,
            BG[(R() * 8) | 0],
          );
        continue;
      }
      uld(s, 1, UC[(R() * 4) | 0]);
      uld(s, -1, UC[(R() * 4) | 0]);
    }
    /* bottles of oxygen, water tank, boxes of the electronics bay */
    if (a < 12 && b > 9)
      for (let i = 0; i < 6; i++)
        m.box(
          -1.0 + (i % 3) * 0.62,
          -1.25 - ((i / 3) | 0) * 0.62,
          9.2 + Z0,
          0.5,
          0.5,
          0.45,
          [AD, c('#2f3438'), c('#4b5357')][i % 3],
        );
    if (a < 50.2 && b > 50.2) for (const x of [-0.5, 0.5]) m.cyl(x, -1.5, 50.9 + Z0, 0.34, 1.1, 12, c('#d6d8d6'), 'z');
    if (a < 14 && b > 12.5)
      for (let i = 0; i < 4; i++) m.cyl(2.05, -1.2 - i * 0.24, 13.2 + Z0, 0.1, 0.8, 9, i % 2 ? c('#3f8f57') : OR, 'z');
  };
  /* ---------- a stretch of wing: tank with ribs and baffles, stringers, pumps, pipes, looms along the spars ---------- */
  Gi.wing = (m, x0, x1, at, k) => {
    const R = RNG((x0 * 13) | 0),
      GR = c('#a9b07c'),
      P = (x, u, t) => {
        const a = at(x, u, 0),
          b = at(x, u, 1);
        return [a[0], mix(a[1], b[1], t), a[2]];
      };
    /* ribs: webs with holes, between the spars */
    const n = Math.max(2, Math.round((x1 - x0) / 0.75));
    for (let i = 0; i < n; i++) {
      const x = mix(x0 + 0.25, x1 - 0.2, (i + 0.5) / n);
      const U = [0.14, 0.26, 0.38, 0.5, 0.62];
      for (let j = 0; j < 4; j++) {
        const A = P(x, U[j], 0.03),
          B = P(x, U[j + 1], 0.03),
          C = P(x, U[j + 1], 0.97),
          D = P(x, U[j], 0.97),
          cc = mul(add(add(add(A, B), C), D), 0.25),
          Q = [];
        for (let q = 0; q < 8; q++) {
          const t = (q / 8) * TAU;
          Q.push(add(add(cc, sub(B, A), Math.cos(t) * 0.24), sub(D, A), Math.sin(t) * 0.26));
        }
        const M = (p, q) => lp(p, q, 0.5),
          O = [M(B, C), C, M(C, D), D, M(D, A), A, M(A, B), B];
        for (let q = 0; q < 8; q++) m.quad(Q[q], Q[(q + 1) % 8], O[(q + 1) % 8], O[q], PR[(i + j) % 3]);
      }
      for (const [u, v] of [
        [0.02, 0.13],
        [0.64, 0.74],
      ])
        m.quad(P(x, u, 0.05), P(x, v, 0.05), P(x, v, 0.95), P(x, u, 0.95), PD);
    }
    /* stringers under both skins */
    for (let j = 0; j < 9; j++) {
      const u = 0.17 + j * 0.053;
      for (const t of [0.975, 0.025]) {
        const s = t > 0.5 ? -1 : 1,
          a = P(x0 + 0.05, u, t),
          b = P(x1 - 0.05, u, t);
        m.quad(a, b, add(b, [0, s * 0.075, 0]), add(a, [0, s * 0.075, 0]), PR[j % 3]);
        m.quad(
          add(a, [0, s * 0.075, 0]),
          add(b, [0, s * 0.075, 0]),
          add(b, [0, s * 0.075, 0.05]),
          add(a, [0, s * 0.075, 0.05]),
          PD,
        );
      }
    }
    /* walls that keep the fuel from surging */
    for (const u of [0.3, 0.46]) {
      const N2 = 4;
      for (let i = 0; i < N2; i++) {
        const a = mix(x0 + 0.2, x1 - 0.2, i / N2),
          b = mix(x0 + 0.2, x1 - 0.2, (i + 0.8) / N2);
        m.quad(P(a, u, 0.03), P(b, u, 0.03), P(b, u, 0.62), P(a, u, 0.62), GR);
      }
    }
    const run = (u, t, w = 0) => {
      const Q = [];
      for (let i = 0; i <= 5; i++)
        Q.push(add(P(mix(x0, x1, i / 5), u, t), [0, Math.sin(i * 2.1) * w, Math.cos(i * 1.7) * w]));
      return Q;
    };
    tube(m, run(0.2, 0.3), 0.045, 7, AL);
    tube(m, run(0.55, 0.24), 0.055, 7, AL);
    tube(m, run(0.36, 0.16), 0.03, 6, TI);
    /* hot air to the leading edge */
    tube(m, run(0.055, 0.5), 0.065, 8, FO);
    HY.forEach((h, i) => tube(m, run(0.655 + i * 0.008, 0.35 + i * 0.12), 0.013, 5, h));
    for (let i = 0; i < 9; i++)
      tube(m, run(0.105 + R() * 0.012, 0.45 + R() * 0.12, 0.008), 0.007 + R() * 0.006, 3, WI[(R() * 8) | 0]);
    for (let i = 0; i < 6; i++)
      tube(m, run(0.645 + R() * 0.008, 0.2 + R() * 0.08, 0.008), 0.007 + R() * 0.005, 3, WI[(R() * 8) | 0]);
    /* pumps and gauges */
    for (let i = 0; i < 2; i++) {
      const p = P(mix(x0, x1, 0.3 + i * 0.4), 0.24, 0.1);
      m.cyl(p[0], p[1] + 0.08, p[2], 0.09, 0.2, 9, AD, 'y');
      m.cyl(p[0], p[1] + 0.2, p[2], 0.05, 0.1, 8, OR, 'y');
    }
    for (let i = 0; i < 3; i++) {
      const x = mix(x0, x1, 0.2 + i * 0.3);
      tube(m, [P(x, 0.42, 0.06), P(x, 0.42, 0.94)], 0.018, 5, c('#d5d2c2'));
    }
    void k;
  };
  /* ---------- the break itself: skin peeled back in strips between the stringers, frames bent out, stringers sticking out ---------- */
  Gi.tatters = (k, dir, m, line, N, sec, Z0, cut) => {
    const R = RNG(k * 29 + (dir > 0 ? 5 : 1)),
      WH = c('#dfe1e1'),
      GY2 = c('#aeb4b8'),
      yc = (Jet.lib.cub(Jet.lib.TM, cut) + Jet.lib.cub(Jet.lib.TB, cut)) / 2;
    let i = 0;
    while (i < N) {
      const w = 1 + ((R() * 2.6) | 0),
        t0 = (i / N) * TAU,
        t1 = ((i + w) / N) * TAU,
        s = cut + (line[Math.min(N, i)] + line[Math.min(N, i + w)]) / 2;
      i += w;
      if (R() < 0.24) continue;
      const p = sec(s, t0),
        q = sec(s, t1),
        L = (0.12 + R() * R() * 1.25) * (0.7 + w * 0.2),
        /* outwards or inwards, tighter towards the tip */ cu = (R() < 0.62 ? 1 : -1) * (0.5 + R() * 2.1),
        n = 5,
        tw = (R() - 0.5) * 0.9,
        no = nrm([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - yc, 0]);
      let z = 0,
        o = 0,
        A = [p[0] * 0.998, p[1] * 0.998, s + Z0],
        B = [q[0] * 0.998, q[1] * 0.998, s + Z0];
      const out = (p[1] + q[1]) / 2 < -1.8 ? GY2 : WH;
      for (let j = 1; j <= n; j++) {
        const f = j / n,
          an = cu * f * f;
        z += (L / n) * Math.cos(an);
        o += (L / n) * Math.sin(an);
        const nar = 1 - 0.55 * f * R() - 0.12 * f,
          mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s + Z0 + dir * z],
          e = [((q[0] - p[0]) / 2) * nar, ((q[1] - p[1]) / 2) * nar, tw * f * f * 0.3],
          C = add(add(mid, e, -1), no, o),
          D = add(add(mid, e, 1), no, o + tw * f * f * 0.25);
        m.quad(A, B, D, C, out);
        m.quad(add(A, no, -0.006), add(C, no, -0.006), add(D, no, -0.006), add(B, no, -0.006), PR[j % 3]);
        /* bare metal along the torn rims */
        m.quad(A, C, add(C, e, 0.12), add(A, e, 0.12), AL);
        A = C;
        B = D;
      }
    }
    for (let j = 0; j < 40; j++) {
      /* stringers, each bent its own way */
      const t = ((j + R() * 0.5) / 40) * TAU,
        p = sec(cut, t),
        L = 0.15 + R() * R() * 1.5,
        a = [p[0] * 0.98, yc + (p[1] - yc) * 0.98, cut + Z0 - dir * 0.2],
        b = add(a, [(R() - 0.5) * 0.1, (R() - 0.5) * 0.1, dir * (0.2 + L * 0.5)]),
        e = add(b, [(R() - 0.5) * 0.5 * L, (R() - 0.6) * 0.5 * L, dir * L * 0.5]),
        d = nrm([-(p[1] - yc), p[0], 0]);
      flat(m, [a, b, e], 0.05, d, PR[j % 3]);
      flat(m, [a, b, e], 0.045, nrm([p[0], p[1] - yc, 0]), PD);
    }
    /* last frame, pulled out of its circle */
    const Q = [];
    for (let j = 0; j <= 40; j++) {
      const t = (j / 40) * TAU,
        p = sec(cut, t),
        w = 0.05 * Math.sin(j * 0.9 + k) + (hashI(j, k, 3) < 0.2 ? 0.12 : 0);
      Q.push([
        [p[0] * (0.985 - w * 0.3), yc + (p[1] - yc) * (0.985 - w * 0.3), cut + Z0 + dir * (w * 1.4 - 0.05)],
        [p[0] * (0.94 - w * 0.3), yc + (p[1] - yc) * (0.94 - w * 0.3), cut + Z0 + dir * (w * 2.2 - 0.03)],
      ]);
    }
    for (let j = 0; j < 40; j++)
      if (hashI(j, k, 9) > 0.12) m.quad(Q[j][0], Q[j + 1][0], Q[j + 1][1], Q[j][1], PR[j % 3]);
    /* broken floor panels and their beams */
    for (const y of [F1, F2, -2.75])
      for (let j = 0; j < 7; j++) {
        if (y === F2 && cut > 31) continue;
        const x = (j - 3) * 0.72 + (R() - 0.5) * 0.2,
          L = (0.2 + R() * 1.1) * dir,
          dy = -R() * 0.35 * Math.abs(L);
        m.quad(
          [x - 0.33, y, cut + Z0 - dir * 0.2],
          [x + 0.33, y, cut + Z0 - dir * 0.2],
          [x + 0.3 * R(), y + dy, cut + Z0 + L],
          [x - 0.33, y + dy * 0.7, cut + Z0 + L * (0.5 + R() * 0.4)],
          c('#59606a'),
        );
        m.quad(
          [x - 0.33, y - 0.03, cut + Z0 - dir * 0.2],
          [x - 0.33, y + dy * 0.7 - 0.03, cut + Z0 + L * 0.7],
          [x + 0.2 * R(), y + dy - 0.03, cut + Z0 + L * 0.96],
          [x + 0.33, y - 0.03, cut + Z0 - dir * 0.2],
          c('#c0a266'),
        );
      }
  };
  /* ---------- wires, hoses and rags that hang out of a break and swing. The bend is worked out by the vertex: along the way it left the hull at first, then the way the weight pulls ---------- */
  const mats = [];
  const mat = () => {
    const U = { uSw: { value: V4(0, -1, 0, 0) } },
      m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.6,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });
    m.onBeforeCompile = (s) => {
      s.uniforms.uSw = U.uSw;
      s.uniforms.uGt = Gi.U.uGt;
      s.vertexShader =
        'attribute vec4 aSw;attribute float aSp;uniform vec4 uSw;uniform float uGt;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
{float s=aSw.w,l=.3,k=l*(1.-exp(-s/l));vec3 G=normalize(uSw.xyz+vec3(sin(uGt*2.3+aSp*9.),.4*sin(uGt*3.1+aSp*5.),cos(uGt*1.9+aSp*13.))*(.05+uSw.w)+vec3(sin(uGt*11.+aSp*31.-s*3.),0.,cos(uGt*13.+aSp*17.-s*3.))*uSw.w*.5);transformed+=aSw.xyz*k+G*(s-k);}`,
        );
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    m.customProgramCacheKey = () => 'gu';
    mats.push(m);
    return [m, U.uSw];
  };
  /* A: [place, direction, length, radius, colour, kind]: kind 0 wire, 1 rag of insulation, 2 hose */
  const hang = (A, R) => {
    const p = [],
      n = [],
      cc = [],
      w = [],
      sp = [],
      I = [];
    for (const [o, d, L, r, col, kind] of A) {
      const k = kind === 1 ? 2 : 3,
        N = kind === 1 ? 5 : 9,
        x = Hd.v.perp(d),
        y = crs(d, x),
        ph = R(),
        b = p.length / 3;
      for (let i = 0; i <= N; i++) {
        const s = (L * i) / N,
          rr = kind === 1 ? r * (0.7 + 0.5 * Math.sin(i * 1.9 + ph * 9)) : r;
        for (let j = 0; j < k; j++) {
          const t = (j / k) * TAU,
            v = add(mul(x, Math.cos(t)), y, Math.sin(t)),
            q = add(o, v, rr);
          p.push(...q);
          n.push(...(kind === 1 ? y : v));
          const f = i === N && kind === 0 ? 1.6 : kind === 1 ? 0.8 + 0.3 * R() : 1;
          cc.push(col.r * f, col.g * f, col.b * f);
          w.push(...d, s);
          sp.push(ph);
        }
      }
      for (let i = 0; i < N; i++)
        for (let j = 0; j < (k === 2 ? 1 : k); j++) {
          const e = b + i * k + j,
            f = b + i * k + ((j + 1) % k);
          I.push(e, f, f + k, e, f + k, e + k);
        }
    }
    const g = new THREE.BufferGeometry(),
      f = (q, a, s) => g.setAttribute(q, new THREE.Float32BufferAttribute(a, s));
    f('position', p, 3);
    f('normal', n, 3);
    f('color', cc, 3);
    f('aSw', w, 4);
    f('aSp', sp, 1);
    g.setIndex(I);
    return g;
  };
  Gi.hangMesh = (A, seed) => {
    const [m, u] = mat(),
      o = new THREE.Mesh(hang(A, RNG(seed)), m);
    o.frustumCulled = false;
    o.castShadow = false;
    o.receiveShadow = true;
    o.userData.fz = 1;
    o.userData.sw = u;
    o.visible = false;
    return o;
  };
  /* what hangs from the end of a barrel */
  Gi.hull = (k, dir, sec, Z0, cut) => {
    const R = RNG(k * 17 + (dir > 0 ? 40 : 9)),
      A = [],
      yc = (Jet.lib.cub(Jet.lib.TM, cut) + Jet.lib.cub(Jet.lib.TB, cut)) / 2,
      at = (t, r) => {
        const p = sec(cut, t);
        return [p[0] * r, yc + (p[1] - yc) * r, cut + Z0 - dir * 0.15];
      },
      D = () => nrm([(R() - 0.5) * 0.7, (R() - 0.5) * 0.6, dir]);
    for (const t of [0.3, -0.36, 1.02, -1.02, 1.86, -1.9, 2.6])
      for (let i = 0; i < 15; i++)
        A.push([
          at(t + (R() - 0.5) * 0.06, 0.92 + R() * 0.03),
          D(),
          0.4 + R() * R() * 3,
          0.007 + R() * 0.011,
          WI[(R() * 8) | 0],
          0,
        ]);
    for (let i = 0; i < 26; i++)
      A.push([at(R() * TAU, 0.95), D(), 0.25 + R() * 1.1, 0.09 + R() * 0.2, BL[(R() * 4) | 0], 1]);
    for (let i = 0; i < 6; i++)
      A.push([[(R() - 0.5) * 3.6, F1 - 0.3, cut + Z0 - dir * 0.2], D(), 0.4 + R() * 1.6, 0.02, HY[i % 4], 2]);
    for (let i = 0; i < 5; i++)
      A.push([[(i - 2) * 0.9, 1.9, cut + Z0 - dir * 0.2], D(), 0.4 + R() * 0.8, 0.012, c('#e6e4dd'), 0]);
    return Gi.hangMesh(A, k + 77);
  };
  /* at the root of a lost wing, right hand side; the same for a stub further out */
  Gi.stump = (x, sg, len2) => {
    const { lin } = Jet.lib,
      R = RNG(x * 10 + sg + 5),
      A = [],
      at = (u, t) => {
        const z = lin(x, 1) + u * lin(x, 2);
        return [sg * (x - 0.1), mix(Gr.wsk(x, z, 0), Gr.wsk(x, z, 1), t), z];
      },
      D = () => nrm([sg, (R() - 0.5) * 0.5, (R() - 0.3) * 0.7]);
    for (const [u, n] of [
      [0.1, 16],
      [0.63, 12],
      [0.3, 6],
    ])
      for (let i = 0; i < n; i++)
        A.push([
          at(u + R() * 0.03, 0.3 + R() * 0.4),
          D(),
          (0.4 + R() * R() * 2.6) * len2,
          0.007 + R() * 0.009,
          WI[(R() * 8) | 0],
          0,
        ]);
    for (let i = 0; i < 8; i++)
      A.push([at(0.64 + i * 0.006, 0.2 + i * 0.08), D(), (0.3 + R() * 1.1) * len2, 0.016, HY[i % 4], 2]);
    for (let i = 0; i < 4; i++) A.push([at(0.2 + i * 0.12, 0.3), D(), (0.3 + R() * 0.7) * len2, 0.035, AL, 2]);
    return Gi.hangMesh(A, x * 7);
  };
  /* ---------- swinging ---------- */
  const g0 = V3(),
    g1 = V3(),
    qi = new THREE.Quaternion();
  /* o: mesh, q: how it lies, v: its speed, a: its push. The wind drags the wires back, the weight pulls them down */
  const swing = (o, q, v, a, dt) => {
    const S2 = (o.userData.st ??= { g: V3(0, -1, 0), v: V3() });
    g0.set(0, -9.81, 0);
    if (a) g0.addScaledVector(a, -9.81);
    const s = v.length();
    g0.addScaledVector(v, -Math.min(s * 0.012, 1.4));
    const l = g0.length();
    g0.divideScalar(l || 1);
    qi.copy(q).invert();
    g0.applyQuaternion(qi);
    /* a pendulum about the way it would hang at rest */
    const w = 5.2;
    for (let t = Math.min(dt, 0.05); t > 1e-4; t -= 0.017) {
      const h = Math.min(t, 0.017);
      S2.v.addScaledVector(g1.copy(g0).sub(S2.g), w * w * h).multiplyScalar(1 - 1.5 * h);
      S2.g.addScaledVector(S2.v, h);
    }
    if (!(S2.g.lengthSq() > 1e-4)) S2.g.set(0, -1, 0);
    S2.g.clampLength(0.3, 2);
    o.userData.sw.value.set(S2.g.x, S2.g.y, S2.g.z, Math.min(0.5, s * 0.004));
  };
  Gi.step = (dt) => {
    Gi.U.uGt.value += dt;
    if (Wr.on)
      for (const b of Wr.B) {
        if (!b.on || !b.hang) continue;
        for (let e = 0; e < 2; e++) {
          const h = b.hang[e];
          if (!h || !h.visible) continue;
          swing(h, b.q, b.v, b.a, dt);
        }
      }
    else
      for (const k in Jet.stumps || {}) {
        const s = Jet.stumps[k];
        if (s.visible && s.userData.hang) swing(s.userData.hang, S.q, S.vel, null, dt);
      }
  };
  void len;
}
