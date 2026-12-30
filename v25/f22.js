/* The F-22, built from its published measurements: 18.92 m long, 13.56 m wide, wings swept 42 degrees, tails canted 28.
   Every edge runs along one of a few directions; that is what makes the shape. Axes as in the 747: nose at -z, right wing +x, up +y.
   s is metres from the nose. One rig moves everything that moves, so a whole aircraft is two draws: the body and the glass. */
const Rp = {};
{
  const S0 = 10.6,
    { v: Vv } = Hd,
    { sub, add, mul, crs, nrm, len } = Vv,
    A42 = Math.tan(42 * DEG);
  /* a smooth curve through a table that never overshoots */
  const tb = (T) => {
    const n = T.length,
      d = [],
      m = [];
    for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    return (x) => {
      if (x <= T[0][0]) return T[0][1];
      if (x >= T[n - 1][0]) return T[n - 1][1];
      let i = 0;
      while (x > T[i + 1][0]) i++;
      const h = T[i + 1][0] - T[i][0],
        t = (x - T[i][0]) / h,
        t2 = t * t,
        t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * T[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  };
  const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const uni = (...L) => [...new Set(L.flat(2).map((v) => +v.toFixed(4)))].sort((a, b) => a - b);

  /* ================= the shape ================= */
  const SF = 7.2 /* here the front body ends and nose, intakes and belly become one */,
    SE = 15.95 /* hinge of the nozzles */;
  /* front body: half width, height of its edge, top, keel */
  const fx = tb([[0, 0], [0.12, 0.075], [0.5, 0.235], [1, 0.4], [2, 0.65], [3, 0.83], [4, 0.95], [5, 1.02], [6, 1.05], [7.2, 1.06]]),
    fy = tb([[0, 0], [1, 0.0], [2, 0.015], [3, 0.04], [4, 0.065], [5, 0.09], [5.6, 0.105], [6.2, 0.15], [7.2, 0.28]]),
    fk = tb([[0, 0], [0.12, -0.06], [0.5, -0.185], [1, -0.32], [2, -0.51], [3, -0.65], [4, -0.76], [5, -0.85], [6, -0.915], [7.2, -0.95]]),
    ft = tb([[0, 0], [0.12, 0.075], [0.5, 0.235], [1, 0.38], [2, 0.6], [2.95, 0.745], [3.6, 0.74], [4.4, 0.735], [5.2, 0.76], [6, 0.785], [7.2, 0.8], [8.5, 0.79], [10, 0.76], [12, 0.68], [14, 0.57], [16, 0.44]]);
  /* the canopy and the spine behind it: half width and crown */
  const wc = tb([[2.95, 0.015], [3.05, 0.13], [3.3, 0.27], [3.8, 0.42], [4.4, 0.51], [5, 0.55], [5.6, 0.555], [6.2, 0.535], [6.55, 0.52], [7.2, 0.5], [16, 0.48]]),
    cr = tb([[2.95, 0.75], [3.05, 0.81], [3.3, 0.93], [3.8, 1.14], [4.4, 1.31], [5, 1.38], [5.6, 1.375], [6.2, 1.31], [6.55, 1.265], [7.2, 1.18], [8, 1.09], [9, 0.99], [10, 0.9], [11, 0.82], [12.5, 0.72], [14, 0.6], [16, 0.455]]);
  const C0 = 2.95,
    C1 = 6.55;
  const herm = (t, a, b, m0, m1) => {
    const t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m1;
  };
  /* upper side of the front body, t from the sill of the canopy (or the middle) out to the edge */
  const upF = (s, t) => {
    const a = s < C0 ? 0 : wc(s),
      b = fx(s),
      w = b - a,
      k = ss(2.2, 3.6, s),
      m0 = mix(0, -0.85, k),
      m1 = mix(-1.05, -1.35, k);
    const y0 = ft(s),
      y1 = fy(s),
      g = clamp((y0 - y1) / Math.max(w, 1e-4), 0, 4);
    let y = herm(t, y0, y1, Math.max(m0, -g * 1.6) * w, Math.max(m1, -g * 2.4) * w);
    /* towards the seam it takes on the shape of the middle body */
    const bl = ss(6.3, SF, s);
    if (bl > 0) y = mix(y, midY(SF, a + w * t), bl);
    return [a + w * t, y, s];
  };
  /* lower side of the front body, t from the edge down to the keel */
  const loF = (s, t) => {
    const a = (t * Math.PI) / 2,
      n = mix(1.55, 3.1, ss(1.5, 6.6, s)),
      sl = mix(0, 0.34, ss(2.5, 6.2, s)),
      c = Math.cos(a) ** (2 / n),
      d = Math.sin(a) ** (2 / n);
    return [fx(s) * c * (1 - sl * d), fy(s) + (fk(s) - fy(s)) * d, s];
  };
  /* middle body, upper side: five heights across */
  const MU = [0.8, 1.06, 1.45].map((x, i) =>
      tb([
        [[7.2, 0.62], [8.5, 0.66], [10, 0.69], [12, 0.645], [14, 0.565], [16, 0.44]],
        [[7.2, 0.28], [8, 0.4], [8.8, 0.5], [10, 0.58], [12, 0.575], [14, 0.53], [16, 0.425]],
        [[7.2, 0.17], [8, 0.21], [8.8, 0.27], [10, 0.37], [12, 0.43], [14, 0.42], [16, 0.37]],
      ][i]),
    ),
    ex = tb([[5.5, 1.86], [7.2, 1.875], [8.3, 1.9], [12, 1.95], [16, 1.97]]),
    ey = tb([[5.5, 0.1], [7.2, 0.115], [8.3, 0.12], [10, 0.16], [12, 0.19], [14, 0.18], [16, 0.14]]);
  const midC = new Map(),
    midY = (s, x) => {
      const k = Math.round(s * 1e4);
      let f = midC.get(k);
      if (!f) {
        const Y = [ft(s), MU[0](s), MU[1](s), MU[2](s), ey(s)];
        midC.set(k, (f = tb([wc(s), 0.8, 1.06, 1.45, ex(s)].map((v, i) => [v, Y[i]]))));
      }
      return f(x);
    };
  const upM = (s, t) => {
    const a = wc(s),
      x = a + (ex(s) - a) * t;
    return [x, midY(s, x), s];
  };
  /* crown over the sill: glass in front, metal behind */
  const arch = (s, t) => {
    const a = t * Math.PI * 0.5,
      w = s < C0 ? 0 : wc(s),
      y0 = ft(s),
      h = Math.max(0, cr(s) - y0);
    return [w * Math.sin(a) ** 0.92, y0 + h * Math.cos(a) ** 0.86, s];
  };
  /* belly and sides behind the intakes */
  const kx = tb([[5.5, 1.43], [7.2, 1.45], [9, 1.47], [12, 1.42], [14, 1.36], [16, 1.27]]),
    ky = tb([[5.5, -0.93], [7.2, -0.95], [9, -0.97], [11.5, -0.965], [13, -0.88], [14.5, -0.73], [16, -0.52]]);
  const loM = (s, t) => {
    /* 0..1 down the side, 1..2 round the corner, 2..3 in to the middle */
    const e = [ex(s), ey(s)],
      k = [kx(s), ky(s)],
      l = Math.hypot(e[0] - k[0], e[1] - k[1]),
      r = 0.16,
      a = [k[0] + ((e[0] - k[0]) * r) / l, k[1] + ((e[1] - k[1]) * r) / l],
      b = [k[0] - r, k[1]];
    if (t <= 1) {
      const q = 0.035 * Math.sin(Math.PI * t);
      return [mix(e[0], a[0], t) + q, mix(e[1], a[1], t), s];
    }
    if (t <= 2) {
      const u = t - 1,
        v = 1 - u;
      return [v * v * a[0] + 2 * u * v * k[0] + u * u * b[0], v * v * a[1] + 2 * u * v * k[1] + u * u * b[1], s];
    }
    return [mix(b[0], 0, t - 2), k[1], s];
  };
  /* wings and tails: leading edge, trailing edge, thickness */
  const af = (c) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
  const WG = {
    x0: 1.55,
    x1: 6.78,
    le: (x) => 6.6 + x * A42,
    te: (x) => 16.44 - x * Math.tan(17 * DEG),
    th: (x) => mix(0.057, 0.043, x / 6.78),
    at: (x, s, n) => [x, 0.012 - 0.03 * ss(2, 6.78, x) + n, s],
  };
  const ST = {
    x0: 1.98,
    x1: 4.42,
    le: (x) => 14.35 + (x - 1.95) * A42,
    te: (x) => (x < 2.5 ? 18.4 + (x - 2) * 1.04 : 18.92 - (x - 2.5) * A42),
    th: () => 0.042,
    at: (x, s, n) => [x, -0.02 + n, s],
  };
  const FC = 28 * DEG,
    FN = {
      x0: -0.25,
      x1: 3.05,
      le: (h) => 11.9 + h * Math.tan(22.9 * DEG),
      te: (h) => 15.85 - h * 0.39,
      th: () => 0.045,
      at: (h, s, n) => [1.52 + h * Math.sin(FC) + n * Math.cos(FC), 0.36 + h * Math.cos(FC) - n * Math.sin(FC), s],
    };
  Object.assign(Rp, { midY, fx, fy, ft, ex, ey, wc, cr, loM, upM, loF, upF, WG, ST, FN, S0 });

  /* what opens: number, from and to along the body, across what, how deep the teeth are */
  const DR = {
    main: { id: 1, s: [7.75, 11.95], q: [0.03, 1.07] },
    side: { id: 2, s: [7.95, 11.25], q: [-0.74, -0.14] },
    nose: { id: 3, s: [3.75, 6.05], q: [0, 0.35] },
    leg: { id: 4, s: [12.05, 13.75], q: [-0.72, 0.0] },
  };

  /* ================= the paint: one picture seen from above, from below, from the side, and a tail ================= */
  const TW = G.level ? 4096 : 2048,
    TH = TW / 2,
    KS = TW / 19,
    RO = { top: [0, 740], bot: [744, 740], side: [1488, 300], fin: [1792, 252] };
  const K2 = TH / 2048;
  const uvTop = (p) => [p[2] / 19, (RO.top[0] + (Math.abs(p[0]) / 6.9) * RO.top[1]) / 2048],
    uvBot = (p) => [p[2] / 19, (RO.bot[0] + (Math.abs(p[0]) / 6.9) * RO.bot[1]) / 2048],
    uvSide = (p) => [p[2] / 19, (RO.side[0] + clamp((1.6 - p[1]) / 2.8, 0, 1) * RO.side[1]) / 2048],
    uvFin = (h, s) => [(s - 11) / 19, (RO.fin[0] + 4 + clamp((3.05 - h) / 3.3, 0, 1) * (RO.fin[1] - 8)) / 2048];
  const paint = () => {
    const mk = () => {
        const c = document.createElement('canvas');
        c.width = TW;
        c.height = TH;
        return [c, c.getContext('2d', { willReadFrequently: true })];
      },
      [c1, g] = mk(),
      [c2, b] = mk(),
      R = RNG(2291),
      X = (s) => s * KS,
      Yt = (x) => (RO.top[0] + (x / 6.9) * RO.top[1]) * K2,
      Yb = (x) => (RO.bot[0] + (x / 6.9) * RO.bot[1]) * K2,
      Ys = (y) => (RO.side[0] + ((1.6 - y) / 2.8) * RO.side[1]) * K2,
      Yf = (h) => (RO.fin[0] + 4 + ((3.05 - h) / 3.3) * (RO.fin[1] - 8)) * K2,
      Xf = (s) => (s - 11) * KS;
    /* two greys, mid and dark, with metal in both. The dark one lies in broad fields that fade into the other over a hand's length */
    const LG = '#949da1',
      DK = '#656f75';
    g.fillStyle = LG;
    g.fillRect(0, 0, TW, TH);
    const blob = (P, f, soft = 0.62) => {
      g.save();
      g.filter = `blur(${soft * KS * 0.3}px)`;
      g.fillStyle = DK;
      g.beginPath();
      P.forEach(([s, y], i) => (i ? g.lineTo(X(s), f(y)) : g.moveTo(X(s), f(y))));
      g.closePath();
      g.fill();
      g.restore();
    };
    const clip = (k, fn) => {
      g.save();
      g.beginPath();
      g.rect(0, RO[k][0] * K2, TW, RO[k][1] * K2);
      g.clip();
      fn();
      g.restore();
    };
    clip('top', () => {
      blob([[1.7, -0.3], [2.6, 0.9], [4.2, 1.05], [5.4, 0.5], [6.9, 0.6], [7.4, -0.3]], Yt);
      blob([[8.1, 0.7], [9.4, 1.7], [11.6, 2.6], [12.9, 4.5], [14.9, 4.9], [15.6, 3.2], [14.1, 2.2], [13.3, 0.9], [11.2, 0.2]], Yt);
      blob([[14.6, -0.3], [14.4, 0.8], [15.8, 1.5], [16.9, 2.4], [18.3, 3.1], [19, 2.4], [19, -0.3]], Yt);
      blob([[11.6, 5.7], [13.4, 6.9], [14.6, 6.9], [13.4, 5.6]], Yt);
    });
    clip('bot', () => {
      blob([[2.2, -0.2], [3.5, 0.8], [5.1, 0.6], [5.9, -0.2]], Yb);
      blob([[7.6, 0.9], [9.2, 1.9], [10.9, 1.7], [12.6, 3.4], [14.4, 3.7], [14.8, 1.9], [12.2, 0.8]], Yb);
      blob([[15.2, 0.4], [16.4, 2.3], [18.4, 3.2], [18.9, 1.2]], Yb);
    });
    clip('side', () => {
      blob([[1.7, 1.6], [2.6, 0.1], [5, 0.2], [6.9, 0.5], [8.4, 1.6]], Ys);
      blob([[7.4, -1.3], [8.3, 0.2], [11.2, 0.3], [12.4, -1.3]], Ys);
    });
    clip('fin', () => {
      g.save();
      g.filter = `blur(${KS * 0.1}px)`;
      g.fillStyle = DK;
      g.beginPath();
      [[11.4, -0.3], [12.6, 0.9], [14.2, 1.3], [14.6, 2.4], [16, 2.6], [16.2, -0.3]].forEach(([s, h], i) => (i ? g.lineTo(Xf(s), Yf(h)) : g.moveTo(Xf(s), Yf(h))));
      g.fill();
      g.restore();
    });
    /* use: streaks along the wind, patches touched up, hands and boots */
    for (let i = 0; i < 2600; i++) {
      const x = R() * TW,
        y = R() * TH,
        w = (0.1 + R() * 1.1) * KS,
        h = (0.4 + R() * 2.2) * K2 * 2;
      g.fillStyle = R() < 0.55 ? `rgba(34,37,40,${0.015 + R() * 0.045})` : `rgba(176,184,190,${0.012 + R() * 0.03})`;
      g.fillRect(x, y, w, h);
    }
    for (let i = 0; i < 90; i++) {
      const x = R() * TW,
        y = R() * TH,
        q = (0.08 + R() * 0.25) * KS;
      g.fillStyle = R() < 0.5 ? `rgba(84,92,98,${0.08 + R() * 0.16})` : `rgba(140,148,154,${0.06 + R() * 0.12})`;
      g.fillRect(x, y, q, q * (0.3 + R() * 0.5));
    }
    b.fillStyle = '#808080';
    b.fillRect(0, 0, TW, TH);
    /* a joint: dark in the paint, a groove in the surface; w in millimetres */
    const ln = (P, w = 7, a = 0.62, tape = 0) => {
      const go = (q) => {
        q.beginPath();
        P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
        q.stroke();
      };
      g.lineJoin = b.lineJoin = 'miter';
      if (tape) {
        /* the filler over a joint is a little lighter than the paint */
        g.strokeStyle = `rgba(158,167,172,${Math.min(0.42, tape * 0.95)})`;
        g.lineWidth = Math.max(2, (w / 1000) * KS * 5);
        go(g);
      }
      g.strokeStyle = `rgba(28,31,34,${a})`;
      g.lineWidth = Math.max(1.05, (w / 1000) * KS);
      go(g);
      b.strokeStyle = `rgba(0,0,0,${a})`;
      b.lineWidth = Math.max(1.3, (w / 1000) * KS);
      go(b);
    };
    /* line across the body with teeth */
    const saw = (s, q0, q1, f, n, am, o = {}) => {
      /* small teeth, many of them: large ones look like a drawing */
      n = Math.max(n, Math.round(n * 1.9));
      am *= 0.62;
      const P = [];
      for (let i = 0; i <= n * 2; i++) P.push([X(s + (i % 2 ? am : 0)), f(mix(q0, q1, i / (n * 2)))]);
      ln(P, o.w, o.a, o.t);
    };
    const rect = (s0, s1, q0, q1, f, n = 1, am = 0.08, o = {}) => {
      /* every plate was sprayed on another day: a trace lighter or darker than its neighbours */
      g.fillStyle = R() < 0.5 ? `rgba(46,52,57,${0.05 + R() * 0.12})` : `rgba(164,173,179,${0.05 + R() * 0.12})`;
      g.fillRect(X(s0), Math.min(f(q0), f(q1)), X(s1) - X(s0), Math.abs(f(q1) - f(q0)));
      saw(s0, q0, q1, f, n, -am, o);
      saw(s1, q0, q1, f, n, am, o);
      ln([[X(s0), f(q0)], [X(s1), f(q0)]], o.w, o.a, o.t);
      ln([[X(s0), f(q1)], [X(s1), f(q1)]], o.w, o.a, o.t);
    };
    const dots = (P, st = 0.045, a = 0.3) => {
      for (let i = 0; i < P.length - 1; i++) {
        const [x0, y0] = P[i],
          [x1, y1] = P[i + 1],
          n = Math.max(1, Math.round(Math.hypot((x1 - x0) / KS, ((y1 - y0) / (K2 * 740)) * 6.9) / st));
        for (let k = 0; k < n; k++) {
          const x = mix(x0, x1, k / n),
            y = mix(y0, y1, k / n);
          g.fillStyle = `rgba(36,40,43,${a})`;
          g.fillRect(x - 1, y - 0.6, 2, 1.2);
          b.fillStyle = 'rgba(200,200,200,.8)';
          b.fillRect(x - 1, y - 0.6, 2, 1.2);
        }
      }
    };
    /* the plates of the skin, each a little different; and what the wind has rubbed bare or the rain has washed down */
    for (const [k, f, x1] of [['top', Yt, 6.7], ['bot', Yb, 6.7]])
      clip(k, () => {
        const S = [2.7, 4.1, 5.6, 6.8, 7.6, 8.6, 9.5, 10.4, 11.3, 12.3, 13.2, 14.1, 14.9, 15.9, 17.2],
          Q = [0, 0.5, 1.05, 1.6, 2.1, 2.75, 3.6, 4.55, 5.5, x1];
        for (let i = 0; i < S.length - 1; i++)
          for (let j = 0; j < Q.length - 1; j++) {
            const a = 0.02 + R() * 0.085;
            g.fillStyle = R() < 0.5 ? `rgba(44,50,55,${a})` : `rgba(168,177,183,${a})`;
            g.fillRect(X(S[i]), f(Q[j]), X(S[i + 1]) - X(S[i]), f(Q[j + 1]) - f(Q[j]));
          }
        for (let i = 0; i < 260; i++) {
          const s0 = 3 + R() * 14,
            x = R() * 6,
            l = 0.15 + R() * 0.9,
            q = g.createLinearGradient(X(s0), 0, X(s0 + l), 0),
            a = 0.05 + R() * 0.13;
          q.addColorStop(0, `rgba(30,32,34,${a})`);
          q.addColorStop(1, 'rgba(30,32,34,0)');
          g.fillStyle = q;
          g.fillRect(X(s0), f(x), l * KS, (0.8 + R() * 2) * K2);
        }
      });
    /* ---- edges: a band of another stuff runs along every rim ---- */
    const band = (P, w, col) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineJoin = 'miter';
      g.beginPath();
      P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    for (const [f, k] of [[Yt, 'top'], [Yb, 'bot']]) {
      clip(k, () => {
        const W = [[X(WG.le(1.9)), f(1.9)], [X(WG.le(6.78)), f(6.78)]],
          T = [[X(WG.te(2.1)), f(2.1)], [X(WG.te(6.78)), f(6.78)]],
          Q = [[X(ST.le(2)), f(2)], [X(ST.le(4.42)), f(4.42)], [X(ST.te(4.42)), f(4.42)], [X(ST.te(2.5)), f(2.5)], [X(ST.te(2)), f(2)]];
        band(W, 0.3 * KS, 'rgba(84,93,99,.72)');
        band(T, 0.2 * KS, 'rgba(84,93,99,.66)');
        band(Q, 0.22 * KS, 'rgba(84,93,99,.72)');
        const E = [];
        for (let s = 0; s <= 6.4; s += 0.2) E.push([X(s), f(fx(s))]);
        band(E, 0.12 * KS, 'rgba(84,93,99,.66)');
        ln([[X(WG.le(1.9) + 0.2), f(1.9)], [X(WG.le(6.78) + 0.17), f(6.78)]], 5, 0.4);
        ln([[X(ST.le(2) + 0.17), f(2)], [X(ST.le(4.42) + 0.14), f(4.42)]], 5, 0.4);
        /* wing: spars and ribs only just show; panels of the fuel cells */
        for (const c of [0.42, 0.58]) {
          const P = [];
          for (const x of [2.1, 6.1]) P.push([X(mix(WG.le(x), WG.te(x), c)), f(x)]);
          ln(P, 4, 0.3);
          dots(P, 0.05, 0.22);
        }
        for (const x of [2.75, 3.6, 4.55, 5.5]) {
          const a = WG.le(x) + 0.7,
            e = WG.te(x) - 1.2;
          if (e > a) saw2(x, a, e, f);
        }
        rect(9.7, 10.6, 2.3, 2.62, f, 1, 0.1, { w: 5, a: 0.45 });
        rect(11.5, 12.3, 3.0, 3.35, f, 1, 0.1, { w: 5, a: 0.45 });
        rect(12.2, 12.9, 4.0, 4.3, f, 1, 0.1, { w: 5, a: 0.45 });
        rect(15.6, 16.3, 2.3, 2.7, f, 1, 0.1, { w: 5, a: 0.4 });
      });
    }
    function saw2(x, a, e, f) {
      const n = 3,
        P = [];
      for (let i = 0; i <= n; i++) {
        const s = mix(a, e, i / n);
        P.push([X(s), f(x + (i % 2 ? 0.05 : 0))]);
      }
      ln(P, 4, 0.28);
      dots(P, 0.05, 0.2);
    }
    clip('top', () => {
      /* radome */
      saw(1.92, 0, 0.75, Yt, 3, 0.12, { w: 9, a: 0.6, t: 0.35 });
      saw(2.72, 0, 0.85, Yt, 2, 0.1, { w: 6, a: 0.5 });
      rect(6.75, 7.5, 0, 0.42, Yt, 2, 0.12, { w: 7, a: 0.55, t: 0.25 });
      saw(7.55, 0, 1.9, Yt, 5, 0.16, { w: 7, a: 0.5, t: 0.25 });
      saw(9.45, 0, 1.9, Yt, 5, 0.16, { w: 7, a: 0.5, t: 0.2 });
      saw(11.3, 0, 1.95, Yt, 5, 0.16, { w: 7, a: 0.5, t: 0.2 });
      saw(13.2, 0, 1.4, Yt, 4, 0.16, { w: 7, a: 0.5, t: 0.2 });
      saw(14.9, 0, 1.4, Yt, 4, 0.16, { w: 7, a: 0.5, t: 0.2 });
      ln([[X(7.7), Yt(0.5)], [X(9.4), Yt(0.55)], [X(11.4), Yt(0.55)], [X(15.9), Yt(0.2)]], 6, 0.45);
      ln([[X(9.5), Yt(1.35)], [X(15.9), Yt(1.3)]], 6, 0.45);
      /* mouth for refuelling in flight, behind the canopy */
      rect(8.15, 8.95, 0, 0.17, Yt, 1, 0.13, { w: 9, a: 0.75, t: 0.4 });
      rect(10.05, 10.9, 0.7, 1.15, Yt, 1, 0.12, { w: 6, a: 0.5 });
      rect(12.0, 12.8, 0.62, 1.05, Yt, 1, 0.12, { w: 6, a: 0.5 });
      rect(8.0, 8.75, 1.15, 1.6, Yt, 1, 0.12, { w: 6, a: 0.5 });
      /* door of the gun, right shoulder: both halves of the picture are the same, so it is a shut panel on the left as well */
      rect(8.45, 9.35, 1.62, 1.83, Yt, 1, 0.14, { w: 8, a: 0.65 });
      /* the air that is taken off in front of the intakes leaves here through a grid */
      g.fillStyle = 'rgba(28,30,33,.85)';
      for (let i = 0; i < 9; i++) g.fillRect(X(6.55 + i * 0.055), Yt(1.25), 0.028 * KS, Yt(1.55) - Yt(1.25));
      for (let i = 0; i < 9; i++) g.fillRect(X(7.75 + i * 0.05), Yt(0.72), 0.024 * KS, Yt(0.98) - Yt(0.72));
      /* where one may walk */
      g.strokeStyle = 'rgba(40,44,48,.5)';
      g.lineWidth = 2 * K2;
      g.setLineDash([0.12 * KS, 0.07 * KS]);
      g.beginPath();
      g.moveTo(X(7.7), Yt(1.75));
      g.lineTo(X(12.2), Yt(2.0));
      g.stroke();
      g.setLineDash([]);
      /* soot before the nozzles */
      const q = g.createLinearGradient(X(14.6), 0, X(16.6), 0);
      q.addColorStop(0, 'rgba(34,32,30,0)');
      q.addColorStop(1, 'rgba(34,32,30,.42)');
      g.fillStyle = q;
      g.fillRect(X(14.6), Yt(0), X(17) - X(14.6), Yt(1.3) - Yt(0));
    });
    clip('bot', () => {
      saw(1.92, 0, 0.75, Yb, 3, 0.12, { w: 9, a: 0.6, t: 0.35 });
      saw(2.9, 0, 0.8, Yb, 3, 0.1, { w: 6, a: 0.5 });
      rect(6.35, 7.2, 0.1, 0.5, Yb, 2, 0.1, { w: 6, a: 0.5 });
      saw(7.35, 0, 1.45, Yb, 4, 0.16, { w: 7, a: 0.5, t: 0.2 });
      saw(12.35, 0, 1.4, Yb, 4, 0.16, { w: 7, a: 0.5, t: 0.2 });
      saw(14.2, 0, 1.4, Yb, 4, 0.16, { w: 7, a: 0.5, t: 0.2 });
      ln([[X(12.4), Yb(0.28)], [X(15.9), Yb(0.2)]], 6, 0.45);
      rect(12.7, 14.0, 0.45, 1.05, Yb, 2, 0.12, { w: 7, a: 0.55, t: 0.2 });
      rect(14.4, 15.5, 0.4, 1.05, Yb, 2, 0.12, { w: 7, a: 0.55, t: 0.2 });
      rect(4.2, 5.4, 0.45, 0.68, Yb, 1, 0.1, { w: 5, a: 0.4 });
      /* oil finds its way out down here */
      for (let i = 0; i < 40; i++) {
        const s = 9 + R() * 6,
          x = R() * 1.3,
          l = 0.3 + R() * 1.6,
          q = g.createLinearGradient(X(s), 0, X(s + l), 0);
        q.addColorStop(0, `rgba(38,30,22,${0.1 + R() * 0.2})`);
        q.addColorStop(1, 'rgba(38,30,22,0)');
        g.fillStyle = q;
        g.fillRect(X(s), Yb(x), l * KS, (1 + R() * 3) * K2 * 1.5);
      }
      const q = g.createLinearGradient(X(14.8), 0, X(16.6), 0);
      q.addColorStop(0, 'rgba(34,32,30,0)');
      q.addColorStop(1, 'rgba(34,32,30,.45)');
      g.fillStyle = q;
      g.fillRect(X(14.8), Yb(0), X(17) - X(14.8), Yb(1.3) - Yb(0));
    });
    clip('side', () => {
      saw(1.92, -0.6, 0.6, Ys, 4, 0.12, { w: 9, a: 0.6, t: 0.35 });
      saw(2.72, -0.6, 0.6, Ys, 3, 0.1, { w: 6, a: 0.5 });
      rect(4.6, 5.3, 0.2, 0.62, Ys, 1, 0.1, { w: 6, a: 0.5 });
      rect(3.3, 4.2, 0.12, 0.5, Ys, 1, 0.1, { w: 6, a: 0.5 });
      saw(7.35, -0.95, 0.2, Ys, 3, 0.14, { w: 7, a: 0.5, t: 0.2 });
      saw(14.2, -0.95, 0.2, Ys, 3, 0.14, { w: 7, a: 0.5, t: 0.2 });
      rect(14.4, 15.3, -0.55, -0.1, Ys, 1, 0.1, { w: 6, a: 0.5 });
      ln([[X(7.4), Ys(-0.06)], [X(15.9), Ys(-0.04)]], 5, 0.4);
    });
    clip('fin', () => {
      const L = [], T = [];
      for (const h of [-0.2, 3.05]) {
        L.push([Xf(FN.le(h)), Yf(h)]);
        T.push([Xf(FN.te(h)), Yf(h)]);
      }
      band(L, 0.26 * KS, 'rgba(84,93,99,.72)');
      band(T, 0.2 * KS, 'rgba(84,93,99,.66)');
      band([[Xf(FN.le(3.05)), Yf(3.03)], [Xf(FN.te(3.05)), Yf(3.03)]], 0.1 * KS, 'rgba(84,93,99,.72)');
      for (const h of [0.75, 1.5, 2.25]) {
        const P = [[Xf(mix(FN.le(h), FN.te(h), 0.1)), Yf(h)], [Xf(mix(FN.le(h), FN.te(h), 0.64)), Yf(h + 0.06)]];
        ln(P, 5, 0.35);
        dots(P, 0.05, 0.25);
      }
      const P = [0, 2.95].map((h) => [Xf(mix(FN.le(h), FN.te(h), 0.32)), Yf(h)]);
      ln(P, 5, 0.35);
      /* own signs, no real unit: two letters and a number */
      g.fillStyle = 'rgba(52,58,63,.95)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
    });
    const a = g.getImageData(0, 0, TW, TH),
      h = b.getImageData(0, 0, TW, TH).data,
      d = a.data;
    for (let i = 3; i < d.length; i += 4) d[i] = h[i - 3];
    const t = new THREE.DataTexture(new Uint8Array(d.buffer), TW, TH, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 16;
    t.needsUpdate = true;
    return t;
  };

  /* words and signs: own ones */
  const SG = [
    ['CAUTION', '#8a2a20', 34], ['NO STEP', '#2b3034', 34], ['DANGER\nJET INTAKE', '#8a2a20', 30], ['RESCUE \u25b8', '#8a2a20', 34],
    ['ASAHI', '#4c555b', 62], ['01', '#4c555b', 74], ['02', '#4c555b', 74], ['HOT EXHAUST\nKEEP AWAY', '#8a2a20', 28],
    ['FUEL JP-8', '#2b3034', 30], ['GROUND\nHERE', '#2b3034', 28], ['\u2606', '#4c555b', 100], ['WALK WAY', '#2b3034', 30],
  ];
  const signs = () => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 384;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    SG.forEach(([t, k, z], i) => {
      const x = (i % 4) * 256 + 128,
        y = ((i / 4) | 0) * 128 + 64,
        L = t.split('\n');
      g.fillStyle = k;
      g.font = `700 ${z}px "Helvetica Neue",Arial,sans-serif`;
      L.forEach((s, j) => g.fillText(s, x, y + (j - (L.length - 1) / 2) * z * 1.05));
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };

  /* ================= material: the one of all metal parts, with this paint added to it ================= */
  const U = (Rp.U = { tRp: { value: null }, tSg: { value: null }, uRn: { value: 0 }, uRb: { value: 0 } });
  const CUT = `
float rpZ(float q,float n,float a){return a*abs(fract(q*n)*2.-1.);}
/* inside the opening of door d? p in the axes of the aircraft at rest */
bool rpIn(float d,vec3 p){float s=p.z+${S0.toFixed(1)},x=abs(p.x),q,a,b,z;
 if(d<1.5){if(p.y>-.5||x<.03||x>1.07)return false;if(s>12.4)return x>.5&&x<.92&&s>12.58+.05*abs(fract((x-.5)*4.762)*2.-1.)&&s<13.26-.05*abs(fract((x-.5)*4.762)*2.-1.);z=rpZ(x-.03,1.923,.2);return s>7.75-z+.1&&s<11.95+z-.1;}
 if(d<2.5){if(x<1.3||p.y<-.74||p.y>-.14)return false;z=rpZ(p.y+.74,1.667,.18);return s>7.95-z+.1&&s<11.25+z-.1;}
 if(d<3.5){if(p.y>0.||x>.35)return false;z=rpZ(x,2.857,.16);return s>3.75-z+.1&&s<6.05+z-.1;}
 if(x<1.2||p.y<-.6||p.y>0.)return false;z=rpZ(p.y+.6,3.333,.16);return s>12.05-z+.1&&s<13.75+z-.1;}
`;
  const material = () => {
    const m = Hd.mat(22),
      o = m.onBeforeCompile;
    if (m.userData.rp) return m;
    m.userData.rp = 1;
    m.onBeforeCompile = (s, r) => {
      o(s, r);
      Object.assign(s.uniforms, U);
      s.fragmentShader =
        'uniform sampler2D tRp,tSg;uniform float uRn,uRb;vec3 rpE=vec3(0.);float rpF=0.;' +
        CUT +
        s.fragmentShader
          .replace(
            'else if(k>5.5){/* outside paint',
            `else if(k>12.5){/* words */vec4 t=texture2D(tSg,vHk.xy);if(t.a<.3)discard;diffuseColor.rgb=t.rgb;hdR=.1;}
 else if(k>11.5){/* screens */vec2 q=vHk.xy;float sc=floor(k*10.+.5)-120.;vec2 g=abs(fract(q*vec2(6.,5.))-.5),e=fwidth(q)*8.+.01;float r=length(q-.5),l=0.;vec3 c=vec3(.1,.9,.35);
  if(sc<1.5){float hz=(q.y-.5)+(q.x-.5)*.18;c=hz>0.?vec3(.05,.22,.5):vec3(.26,.15,.05);l=.55;l+=smoothstep(e.y,0.,abs(hz))*2.;l+=step(abs(q.x-.5),.12)*smoothstep(e.y,0.,abs(abs(hz)-.16))*1.5;}
  else if(sc<2.5){l=smoothstep(e.x,0.,abs(r-.36))+smoothstep(e.x,0.,abs(r-.22))*.6+step(q.y,.72)*step(abs(q.x-.5),.012)*step(.4,q.y);float an=atan(q.x-.5,q.y-.5);l+=.35*smoothstep(.5,.0,mod(an+uT*1.1,6.2832))*step(r,.36);l+=.05;}
  else{l=step(.62,hdh(vec3(floor(q*vec2(22.,14.)),sc)))*step(.2,fract(q.y*14.))*step(abs(q.x-.5),.44)*step(abs(q.y-.5),.42)*.8+.03;c=mix(c,vec3(.2,.7,1.),step(.6,q.y));}
  diffuseColor.rgb=vec3(.004);rpE=c*l;hdR=-.2;}
 else if(k>10.5){/* strips that glow faintly green for the man beside you */diffuseColor.rgb=vec3(.2,.215,.15);rpF=1.;}
 else if(k>9.5){/* what the fire has touched: heat colours in bands */float t=vHk.y;vec3 a=mix(vec3(.2,.18,.165),vec3(.15,.155,.19),smoothstep(.1,.45,t+n1*.25));a=mix(a,vec3(.2,.16,.125),smoothstep(.5,.85,t+n2*.2));diffuseColor.rgb=a*(.75+.4*n2)*(1.-.35*hdD);hdR=.12*n1;/* lit from within while the burner is on */rpE=vec3(1.,.26,.06)*uRb*pow(smoothstep(.8,.0,t),2.2)*smoothstep(.55,.3,abs(abs(vHp.x)-.725))*step(vHp.y,.36)*step(-.44,vHp.y)*1.5;}
 else if(k>6.5){float d=floor((k-7.)*10.+.5);
  if(d>8.5){if(rpIn(1.,vHp)||rpIn(2.,vHp)||rpIn(3.,vHp)||rpIn(4.,vHp))discard;}
  else if(d>.5){float e=d>4.5?d-4.:d;if(!rpIn(e,vHp))discard;}
  if(d<4.5||d>8.5){vec4 t=texture2D(tRp,vHk.xy);diffuseColor.rgb=t.rgb*(.97+.035*n1+.05*(n2-.5));
   hdH=(t.a-.502)*.0045*smoothstep(.03,.004,fw);
   /* thin plates over ribs are never quite flat: what is mirrored in them wavers */
   hdH+=(sin(vHp.z*7.3+sin(vHp.x*3.1)*1.7)*sin(vHp.x*8.9+vHp.y*6.+vHp.z*1.3)*.00042+(n1-.5)*.0005)*smoothstep(.05,.006,fw);
   /* flakes of metal in the paint: bright and dark when one looks along it */
   float fl=mix(.5,hdh(floor(vHp*420.)),smoothstep(.0035,.0012,fw));float gz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
   diffuseColor.rgb*=1.+.42*pow(gz,2.6)+(fl-.5)*.2;hdR=(n2-.5)*.09+(fl-.5)*.12+.12*(.5-t.a)+(.36-dot(t.rgb,vec3(.33)))*.12;hdD*=.22;
   if(d>.5&&d<4.5){/* the joint round a shut door */vec3 p=vHp,q=vec3(sign(p.x)*.006,-.006,0.);if(!(rpIn(d,p+vec3(0.,0.,.01))&&rpIn(d,p-vec3(0.,0.,.01))&&rpIn(d,p+q)&&rpIn(d,p-q)))diffuseColor.rgb*=mix(.2,1.,smoothstep(.01,.05,fw));}}
 }
 else if(k>5.5){/* outside paint`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rpE*.6/max(uRe,.05)+rpF*vec3(.32,.62,.12)*uRn;',
          );
      s.fragmentShader = 'uniform float uT,uRe;' + s.fragmentShader;
      s.uniforms.uT = G.u.uT;
      s.uniforms.uRe = (Rp.uRe ??= { value: 1 });
    };
    m.customProgramCacheKey = () => 'f22a';
    m.envMapIntensity = 1.05;
    return m;
  };
  Object.assign(Hd.C, {
    /* the paint multiplies the picture: grey one half */
    rp: [1, 1, 1, 0.41, 0.52],
    rpIn: [0.62, 0.64, 0.62, 0.5, 0.05],
    rpBay: [0.72, 0.73, 0.71, 0.45, 0],
    rpDuct: [0.42, 0.43, 0.43, 0.42, 0.05],
    rpDark: [0.012, 0.012, 0.013, 0.8, 0],
    rpHot: [0.3, 0.26, 0.22, 0.42, 0.85],
    rpEdge: [0.17, 0.19, 0.205, 0.5, 0.3],
    sage: [0.12, 0.14, 0.1, 0.85, 0],
    dyY: [0.76, 0.5, 0.04, 0.42, 0],
    mis: [0.62, 0.64, 0.65, 0.42, 0.05],
    misD: [0.3, 0.31, 0.32, 0.5, 0.1],
  });

  /* ================= builder ================= */
  const loc = (p) => [p[0], p[1], p[2] - S0];
  /* sheet through f(u,v), normals from its neighbours; s=-1 turns it over */
  const patch = (h, f, Ul, Vl, o = {}) => {
    const P = Ul.map((u) => Vl.map((v) => f(u, v))),
      n = Ul.length,
      m = Vl.length,
      sg = o.s || 1,
      k0 = h.k,
      id = [];
    h.k = o.k ?? 7;
    for (let i = 0; i < n; i++) {
      id.push([]);
      for (let j = 0; j < m; j++) {
        const a = P[Math.max(0, i - 1)][j],
          b = P[Math.min(n - 1, i + 1)][j],
          c = P[i][Math.max(0, j - 1)],
          d = P[i][Math.min(m - 1, j + 1)];
        let N = crs(sub(b, a), sub(d, c));
        if (len(N) < 1e-9) {
          /* a point where rows meet: ask one step further in */
          const i2 = clamp(i, 1, n - 2),
            j2 = clamp(j, 1, m - 2);
          N = crs(sub(P[i2 + 1]?.[j2] || P[i2][j2], P[i2 - 1]?.[j2] || P[i2][j2]), sub(P[i2][j2 + 1] || P[i2][j2], P[i2][j2 - 1] || P[i2][j2]));
          if (len(N) < 1e-9) N = [0, 1, 0];
        }
        N = mul(nrm(N), sg);
        const uv = o.uv ? o.uv(P[i][j], Ul[i], Vl[j]) : [0, 0];
        id[i].push(h.v(loc(P[i][j]), N, uv[0], uv[1]));
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = id[i][j],
          b = id[i + 1][j],
          c = id[i + 1][j + 1],
          d = id[i][j + 1];
        if (sg > 0) {
          h.t(a, b, c);
          h.t(a, c, d);
        } else {
          h.t(a, c, b);
          h.t(a, d, c);
        }
      }
    h.k = k0;
  };
  /* a slice of wing between the lines a(x) and b(x) (share of the chord), closed all round */
  const slab = (h, W, xs, a, b, nc, o = {}) => {
    const cr0 = (x, c) => {
        const l = W.le(x),
          t = W.te(x);
        return [mix(l, t, c), af(clamp(c, 0, 1)) * W.th(x) * (t - l)];
      },
      cs = Array.from({ length: nc + 1 }, (_, i) => {
        const t = i / nc;
        return o.le ? t * t : t;
      }),
      side = (sg) => (x, t) => {
        const c = mix(a(x), b(x), t),
          [s, y] = cr0(x, c);
        return W.at(x, s, sg * (y + 0.0012));
      };
    const uvU = o.uvU || uvTop,
      uvL = o.uvL || uvBot;
    patch(h, side(1), xs, cs, { s: o.f ? 1 : -1, uv: uvU, k: o.k });
    patch(h, side(-1), xs, cs, { s: o.f ? -1 : 1, uv: uvL, k: o.k });
    h.mat('rpEdge');
    /* ribs at both ends, spars where it is cut */
    for (const e of [0, 1]) {
      const x = xs[e ? xs.length - 1 : 0];
      patch(h, (c, q) => { const cc = mix(a(x), b(x), c), [s, y] = cr0(x, cc); return W.at(x, s, y * q); }, cs, [-1, 1], { s: (e ? 1 : -1) * (o.f ? -1 : 1), k: 0 });
    }
    for (const [e, q] of [[0, a], [1, b]]) {
      const c0 = q(xs[0]);
      if (c0 < 0.001 || c0 > 0.999) continue;
      const rd = o.round?.[e] || 0;
      patch(h, (x, t) => { const [s, y] = cr0(x, q(x)); return W.at(x, s + (e ? 1 : -1) * rd * y * Math.cos((t * Math.PI) / 2) , y * Math.sin((t * Math.PI) / 2)); }, xs, lin(-1, 1, rd ? 8 : 1), { s: (e ? 1 : -1) * (o.f ? -1 : 1), k: 0 });
    }
    h.mat('rp');
  };
  Rp.fn = { patch, slab, loc, lin, uni, tb, uvTop, uvBot, uvSide, uvFin, arch, C0, C1, SF, SE, DR, FC };
  Rp.sheet = paint;
  Rp.signs = signs;
  Rp.mat = () => {
    U.tRp.value ??= paint();
    U.tSg.value ??= signs();
    return material();
  };
}
