/* The mall: department stores joined by two-level arcades under glass, food court, cinema, carousel, fountains, escalators, and the car
   parks round it. Three landmarks of break.js (west, middle, east), so it can be flown into, and bursts into thousands of pieces.
   Ml.S: where it stands. The city leaves its site free by City.bare. All names of shops are invented. */
const Ml = { S: [-3615, 3459, 0], U: 402, V: 288, cars: [] };
{
  const [SX, SZ, SA] = Ml.S,
    cA = Math.cos(SA),
    sA = Math.sin(SA),
    W = (u, v) => [SX + cA * u - sA * v, SZ + sA * u + cA * v],
    L = (x, z) => [cA * (x - SX) + sA * (z - SZ), -sA * (x - SX) + cA * (z - SZ)],
    H2 = (a, b, c = 0) => hashI(a, b, c),
    HP = Math.PI / 2;
  /* two ways in from the avenues, in the middle of the front and at the back */
  const WAYS = [
    [-9, 9, -560, -288],
    [150, 162, 288, 520],
  ];
  /* also sent to other cores as text (green.js): it may use nothing from outside but what it is given */
  City.bareOf = ([SX, SZ, SA], U, V, WAYS) => {
    const cA = Math.cos(SA),
      sA = Math.sin(SA);
    return (x, z, m = 0) => {
      const u = cA * (x - SX) + sA * (z - SZ),
        v = -sA * (x - SX) + cA * (z - SZ);
      if (Math.abs(u) < U + m && Math.abs(v) < V + m) return !0;
      for (const w of WAYS) if (u > w[0] - m && u < w[1] + m && v > w[2] && v < w[3]) return !0;
      return !1;
    };
  };
  City.site = [Ml.S, Ml.U, Ml.V, WAYS];
  City.bare = City.bareOf(...City.site);
  for (const [k, u, v, r] of [
    ['mallw', -170, 0, 0],
    ['mallc', 0, 0, 0],
    ['malle', 170, 0, 0],
  ])
    void u, v, r, (Vs.P0[k] = [SX, SZ, SA, 4, 0]);
  /* ================= the plan (x to the right, z backwards, metres) ================= */
  const F1 = 0.14,
    F2 = 6.3,
    RF = 12.3 /* flat roofs over the shops */,
    AW = 12 /* half the width of the arcade */,
    GW = 6.4 /* half the width of the opening in the upper floor */,
    SD = 34 /* back wall of the shops */,
    XW = 150,
    CW = 14 /* half the width of the cross arcade */,
    ZF = -64 /* main entrance */;
  /* footprints: x0, x1, z0, z1 */
  const FP = (Ml.FP = [
    [-216, -XW, -46, 46],
    [XW, 216, -46, 46],
    [-XW, XW, -SD, SD],
    [-CW - 3, CW + 3, ZF, -SD],
    [-48, 48, SD, 92],
    [-140, -60, SD, 90],
    [60, 140, SD, 80],
    [48, 108, -92, -SD],
  ]);
  const away = (u, v) => {
    let d = 1e9;
    for (const [a, b, c, e] of FP) d = Math.min(d, Math.hypot(Math.max(a - u, 0, u - b), Math.max(c - v, 0, v - e)));
    return d;
  };
  /* ================= lettering: words become flat shapes, so that they burst with the board they stand on ================= */
  const WC = new Map();
  let cx = null;
  const glyphs = (s, wt = 800) => {
    const key = wt + s;
    let r = WC.get(key);
    if (r) return r;
    r = { w: s.length * 0.62, q: [] };
    WC.set(key, r);
    if (typeof document === 'undefined') {
      r.q.push([0.05, 0.1, r.w - 0.05, 0.05, r.w - 0.05, 0.9]);
      return r;
    }
    const Z = 46,
      F = `${wt} ${Z}px "Noto Sans JP","Noto Sans CJK JP","Yu Gothic",Meiryo,"Microsoft YaHei",Arial,sans-serif`;
    cx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: !0 });
    cx.font = F;
    const w = Math.ceil(cx.measureText(s).width) + 8,
      h = Z + 14;
    cx.canvas.width = w;
    cx.canvas.height = h;
    cx.font = F;
    cx.fillStyle = '#fff';
    cx.textBaseline = 'alphabetic';
    cx.fillText(s, 4, Z);
    const d = cx.getImageData(0, 0, w, h).data,
      A = (x, y) => (x < 0 || x >= w ? 0 : d[(y * w + x) * 4 + 3] / 255);
    r.w = (w - 8) / Z;
    /* where each line of pixels goes in and out, to a tenth of a pixel */
    const row = (y) => {
      const o = [];
      let a = 0;
      for (let x = 0; x <= w; x++) {
        const b = A(x, y);
        if (a >= 0.5 !== b >= 0.5) o.push(x - 0.5 + (0.5 - a) / (b - a || 1));
        a = b;
      }
      return o;
    };
    let on = [];
    const X = (v) => (v - 4) / Z,
      Y = (v) => (Z - v) / Z,
      out = (t) => r.q.push([X(t.a), X(t.b), X(t.c), X(t.d), Y(t.y0), Y(t.y1)]);
    for (let y = 0; y < h; y++) {
      const o = row(y),
        nx = [];
      for (let i = 0; i + 1 < o.length; i += 2) {
        const a = o[i],
          b = o[i + 1];
        /* goes on from the line above as long as its sides stay straight */
        const k = on.findIndex((t) => t && Math.min(t.d, b) - Math.max(t.c, a) > 0 && Math.abs(t.c + t.sa - a) < 0.55 && Math.abs(t.d + t.sb - b) < 0.55 && (t.n < 2 || Math.abs(t.a + ((a - t.a) * t.n) / (t.n + 1) - t.c) + Math.abs(t.b + ((b - t.b) * t.n) / (t.n + 1) - t.d) < 0.32));
        if (k >= 0) {
          const t = on[k];
          on[k] = null;
          t.sa = a - t.c;
          t.sb = b - t.d;
          t.c = a;
          t.d = b;
          t.y1 = y + 1;
          t.n++;
          nx.push(t);
        } else nx.push({ a, b, c: a, d: b, y0: y, y1: y + 1, sa: 0, sb: 0, n: 1 });
      }
      for (const t of on) t && out(t);
      on = nx;
    }
    for (const t of on) out(t);
    return r;
  };
  /* o: middle of the word, u: along it, v: up, h: height of a capital in metres */
  const word = (m, s, o, u, v, h, col, max = 1e9, wt) => {
    const g = glyphs(s, wt),
      k0 = Math.min(1, max / (g.w * h)),
      p = (x, y) => [0, 1, 2].map((i) => o[i] + u[i] * (x - g.w / 2) * h * k0 + v[i] * (y - 0.37) * h);
    for (const [a, b, c, d, y0, y1] of g.q) {
      if (y0 === undefined) continue;
      m.quad(p(c, y1), p(d, y1), p(b, y0), p(a, y0), col);
    }
    return m;
  };
  const UP = [0, 1, 0];
  /* ================= building with pieces ================= */
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const cat = (a, b) => {
    const q = new a.constructor(a.length + b.length);
    q.set(a);
    q.set(b, a.length);
    return q;
  };
  let OUT = null,
    PP = null,
    FAR = null;
  const Mesh = Lm.Mesh;
  /* f draws the piece, d what only stands on it */
  const P = (kind, name, f, fix = !1, d) => {
    const m = new Mesh(kind, fix);
    m.as(Br.KD?.[kind]?.[0] ?? 0);
    f(m);
    if (!m.n) return;
    const r = Object.assign(m.end(), { name });
    if (d) {
      const e = new Mesh(kind);
      e.as(Br.KD?.[kind]?.[0] ?? 0);
      d(e);
      if (e.n) {
        const q = e.end();
        r.deco = r.p.length / 3;
        for (const k of ['p', 'n', 'c', 'k']) if (r[k] && q[k]) r[k] = cat(r[k], q[k]);
      }
    }
    r.fix = fix;
    OUT.push(r);
    return r;
  };
  const who = (x, y, z, a, k, l = 0) => PP.push([x, y, z, a, k, l]);
  /* things: boxes in a frame of their own, x, y, z, width, height, depth, colour, material */
  const thing = (kind, name, x, y, z, a, L) =>
    P(kind, name, (m) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      for (const [px, py, pz, w, h, d, col, k] of L) {
        m.as(k ?? Br.KD?.[kind]?.[0] ?? 0);
        m.box([x + c * px - s * pz, y + py, z + s * px + c * pz], [(c * w) / 2, 0, (s * w) / 2], [0, h / 2, 0], [(-s * d) / 2, 0, (c * d) / 2], col);
      }
    });
  const K_GL = 7,
    K_LP = 16,
    K_SG = 20 /* a face with light of its own */;
  const GLC = [0.16, 0.24, 0.26],
    FRM = [0.12, 0.12, 0.13],
    WHT = [0.74, 0.73, 0.7],
    STN = [0.62, 0.58, 0.51],
    CNC = [0.5, 0.49, 0.47],
    STE = [0.62, 0.64, 0.66];
  /* ---------- names ---------- */
  const SHOP = [
    ['KOMOREBI COFFEE', [0.07, 0.13, 0.09], [0.92, 0.86, 0.7]],
    ['つばめ靴店', [0.75, 0.72, 0.66], [0.08, 0.08, 0.1]],
    ['NORTH PIER', [0.04, 0.09, 0.2], [0.95, 0.95, 0.92]],
    ['ハナビ書店', [0.5, 0.06, 0.05], [0.98, 0.95, 0.88]],
    ['LUMEN OPTICS', [0.9, 0.9, 0.9], [0.05, 0.25, 0.5]],
    ['さくら薬局', [0.85, 0.42, 0.5], [1, 1, 1]],
    ['TIDEPOOL TOYS', [0.05, 0.4, 0.5], [1, 0.85, 0.2]],
    ['アオゾラ', [0.12, 0.4, 0.78], [1, 1, 1]],
    ['KUMO SPORT', [0.03, 0.03, 0.035], [0.95, 0.35, 0.05]],
    ['OTTER & OAK', [0.32, 0.2, 0.11], [0.95, 0.9, 0.78]],
    ['ほしぞら雑貨', [0.08, 0.06, 0.2], [1, 0.85, 0.4]],
    ['VELVET FOXGLOVE', [0.25, 0.03, 0.12], [0.95, 0.8, 0.72]],
    ['みなと時計', [0.02, 0.07, 0.07], [0.85, 0.7, 0.35]],
    ['CRUMB & CRUST', [0.72, 0.45, 0.16], [1, 0.97, 0.9]],
    ['ひまわり生花', [0.1, 0.28, 0.08], [1, 0.82, 0.12]],
    ['BLUE HERON HOME', [0.6, 0.68, 0.7], [0.05, 0.12, 0.2]],
    ['やまびこ楽器', [0.2, 0.02, 0.02], [0.95, 0.85, 0.6]],
    ['PIXEL GARDEN', [0.05, 0.02, 0.12], [0.3, 1, 0.75]],
    ['はるかぜ', [0.55, 0.72, 0.45], [1, 1, 1]],
    ['INKWELL PAPER', [0.85, 0.83, 0.78], [0.1, 0.1, 0.12]],
    ['たんぽぽ子供服', [1, 0.76, 0.1], [0.35, 0.16, 0.02]],
    ['RIVERSTONE', [0.3, 0.31, 0.32], [0.95, 0.95, 0.95]],
    ['金魚カメラ', [0.85, 0.18, 0.04], [1, 1, 1]],
    ['MAPLE LANTERN', [0.42, 0.1, 0.04], [1, 0.8, 0.45]],
    ['ふくろう眼鏡', [0.13, 0.1, 0.07], [0.92, 0.88, 0.75]],
    ['SALT & CEDAR', [0.8, 0.86, 0.84], [0.08, 0.22, 0.2]],
  ];
  const FOOD = [
    ['うどん 三日月', [0.08, 0.1, 0.25], [1, 0.95, 0.8]],
    ['TACO LAGOON', [0.95, 0.5, 0.05], [1, 1, 0.9]],
    ['カレー番長', [0.6, 0.28, 0.02], [1, 0.9, 0.3]],
    ['NOODLE HARBOR', [0.62, 0.03, 0.03], [1, 0.95, 0.85]],
    ['たこ焼き まる', [0.8, 0.1, 0.05], [1, 1, 1]],
    ['BIG ATLAS BURGER', [0.04, 0.2, 0.1], [1, 0.8, 0.2]],
    ['PIZZA CANAL', [0.1, 0.35, 0.15], [1, 1, 1]],
    ['GREEN BOWL', [0.5, 0.68, 0.22], [0.05, 0.15, 0.03]],
  ];
  /* ---------- what stands in the shops ---------- */
  const TINT = (i, j) => {
    const h = H2(i, j, 31);
    return h < 0.2 ? [0.6, 0.12, 0.1] : h < 0.36 ? [0.12, 0.2, 0.42] : h < 0.5 ? [0.75, 0.72, 0.66] : h < 0.64 ? [0.1, 0.1, 0.11] : h < 0.76 ? [0.7, 0.5, 0.14] : h < 0.88 ? [0.16, 0.34, 0.22] : [0.7, 0.4, 0.46];
  };
  const rack = (x, y, z, a, q) => {
    const L = [
      [0, 1.45, 0, 2.2, 0.05, 0.05, STE],
      [-1.08, 0.72, 0, 0.05, 1.45, 0.05, STE],
      [1.08, 0.72, 0, 0.05, 1.45, 0.05, STE],
      [-1.08, 0.03, 0, 0.06, 0.06, 0.6, STE],
      [1.08, 0.03, 0, 0.06, 0.06, 0.6, STE],
    ];
    for (let i = 0; i < 9; i++) L.push([-0.92 + i * 0.23, 1.0 - 0.08 * H2(q, i, 2), 0, 0.09, 0.8 + 0.16 * H2(q, i, 3), 0.44, TINT(q, i >> 1), 13]);
    return thing('metal', 'rack', x, y, z, a, L);
  };
  const shelf = (x, y, z, a, q, w = 2.4) => {
    const c = q % 3 ? [0.66, 0.64, 0.6] : [0.34, 0.22, 0.13],
      L = [
        [0, 1.05, -0.24, w, 2.1, 0.04, c],
        [-w / 2, 1.05, 0, 0.05, 2.1, 0.5, c],
        [w / 2, 1.05, 0, 0.05, 2.1, 0.5, c],
      ];
    for (let j = 0; j < 4; j++) {
      L.push([0, 0.28 + j * 0.5, 0, w, 0.04, 0.48, c]);
      for (let i = 0; i < 5; i++) if (H2(q, i, j + 40) < 0.86) L.push([-w / 2 + ((i + 0.5) * w) / 5, 0.3 + j * 0.5 + 0.15, 0.02, (w / 5) * 0.8, 0.2 + 0.16 * H2(q, i, j), 0.32, TINT(q + i, j)]);
    }
    return thing('wood', 'shelf', x, y, z, a, L);
  };
  const counter = (x, y, z, a, q) => {
    who(x + Math.sin(a) * 0.9, y, z - Math.cos(a) * 0.9, a + HP, 1);
    return thing('wood', 'counter', x, y, z, a, [
      [0, 0.5, 0, 2.6, 1, 0.7, q % 2 ? [0.4, 0.27, 0.16] : [0.72, 0.71, 0.68]],
      [0, 1.03, 0, 2.7, 0.06, 0.8, [0.14, 0.14, 0.15]],
      [-0.7, 1.25, 0, 0.4, 0.36, 0.05, [0.03, 0.03, 0.035]],
      [0.6, 1.14, 0, 0.5, 0.2, 0.3, TINT(q, 4)],
    ]);
  };
  /* the same figure for the windows of the department stores, drawn into the wall that carries it */
  const figure = (m, x, y, z, q) => {
    const c = q % 3 ? [0.8, 0.77, 0.72] : [0.2, 0.2, 0.21],
      t = TINT(q, 7),
      w = H2(q, 5, 5) < 0.45;
    m.as(13);
    if (w) m.lathe(x, z, [[0.3, y + 0.42], [0.15, y + 0.98]], 7, t);
    for (const s of [-1, 1]) m.as(w ? 15 : 13).tube([[x + 0.09 * s, y, z], [x + 0.1 * s, y + 0.5, z - 0.03 * s], [x + 0.09 * s, y + 0.95, z]], (u) => 0.045 + 0.035 * u, 5, w ? c : TINT(q, 9), !1);
    m.as(13).lathe(x, z, [[0.16, y + 0.9], [0.14, y + 1.1], [0.2, y + 1.38], [0.06, y + 1.5]], 7, t);
    m.as(15).lathe(x, z, [[0.045, y + 1.48], [0.1, y + 1.62], [0.07, y + 1.78], [0.01, y + 1.82]], 6, c);
    for (const s of [-1, 1]) m.as(13).tube([[x + 0.19 * s, y + 1.4, z], [x + 0.27 * s, y + 1.14, z], [x + (0.16 + 0.14 * H2(q, s, 3)) * s, y + 0.9, z]], 0.04, 4, t, !1);
  };
  const model = (x, y, z, a, q) =>
    P('plaster', 'mannequin', (m) => {
      const c = q % 2 ? [0.8, 0.78, 0.74] : [0.2, 0.2, 0.21],
        t = TINT(q, 7);
      m.lathe(x, z, [[0.3, y], [0.3, y + 0.04], [0.02, y + 0.05]], 8, STE);
      for (const s of [-1, 1]) m.tube([[x + 0.1 * s, y + 0.06, z], [x + 0.11 * s, y + 0.5, z + 0.02], [x + 0.1 * s, y + 0.92, z]], (u) => 0.05 + 0.03 * u, 6, TINT(q, 9));
      m.as(13).lathe(x, z, [[0.17, y + 0.88], [0.15, y + 1.1], [0.21, y + 1.38], [0.06, y + 1.5]], 8, t);
      m.as(15).lathe(x, z, [[0.045, y + 1.48], [0.09, y + 1.58], [0.105, y + 1.68], [0.06, y + 1.8], [0.01, y + 1.82]], 8, c);
      for (const s of [-1, 1]) m.tube([[x + 0.2 * s, y + 1.4, z], [x + 0.27 * s, y + 1.12, z], [x + (0.2 + 0.1 * H2(q, s, 3)) * s, y + 0.86, z - 0.1]], 0.036, 5, c);
      void a;
    });
  const bench = (x, y, z, a) => {
    who(x, y, z, a, 0);
    if (H2(x | 0, z | 0, 5) < 0.6) who(x + Math.sin(a) * 0.8, y, z + Math.cos(a) * 0.8, a + (H2(x | 0, z | 0, 6) < 0.5 ? Math.PI : 0), 0);
    return thing('wood', 'bench', x, y, z, a, [
      [0, 0.44, 0, 0.62, 0.08, 2.6, [0.45, 0.29, 0.15]],
      [0, 0.2, 1, 0.5, 0.4, 0.1, FRM],
      [0, 0.2, -1, 0.5, 0.4, 0.1, FRM],
    ]);
  };
  const plant = (x, y, z, h = 2.6) =>
    P('stone', 'planter', (m) => {
      m.lathe(x, z, [[0.42, y], [0.56, y + 0.62], [0.5, y + 0.62], [0.48, y + 0.55], [0.01, y + 0.55]], 10, [0.7, 0.68, 0.64]);
      m.as(2).tube([[x, y + 0.5, z], [x + 0.05, y + h * 0.7, z]], 0.05, 5, [0.2, 0.13, 0.08]);
      m.as(13);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          e = 0.55 + 0.5 * H2(i, x | 0, 7),
          t = [x, y + h * (0.45 + 0.05 * i), z],
          p = [x + Math.cos(a) * e, t[1] + 0.35, z + Math.sin(a) * e],
          q = [x + Math.cos(a) * e * 1.7, t[1] + 0.05, z + Math.sin(a) * e * 1.7],
          s = [-Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16],
          g = [0.05 + 0.04 * H2(i, 3), 0.15 + 0.07 * H2(i, 4), 0.04];
        for (const f of [1, -1]) {
          const A = [p[0] + s[0], p[1], p[2] + s[2]],
            B = [p[0] - s[0], p[1], p[2] - s[2]];
          f > 0 ? m.tri(t, A, B, g).tri(A, q, B, g) : m.tri(t, B, A, g).tri(A, B, q, g);
        }
      }
    });
  const table = (x, y, z, a, q) => {
    const c = q % 2 ? [0.78, 0.76, 0.7] : [0.5, 0.33, 0.18],
      ch = [
        [0.75, 0.32, 0.06],
        [0.08, 0.32, 0.36],
        [0.1, 0.1, 0.11],
      ][q % 3],
      L = [
        [0, 0.74, 0, 1.1, 0.05, 1.1, c],
        [0, 0.37, 0, 0.1, 0.72, 0.1, STE],
        [0, 0.03, 0, 0.6, 0.05, 0.6, STE],
      ];
    for (let i = 0; i < 4; i++) {
      const b = i * HP,
        u = Math.cos(b),
        v = Math.sin(b);
      L.push([u * 0.95, 0.44, v * 0.95, 0.42, 0.05, 0.42, ch], [u * 1.14, 0.72, v * 1.14, Math.abs(u) > 0.5 ? 0.05 : 0.42, 0.42, Math.abs(u) > 0.5 ? 0.42 : 0.05, ch], [u * 0.95, 0.22, v * 0.95, 0.05, 0.42, 0.05, STE]);
      if (H2(q, i, 12) < 0.55) {
        const ca = Math.cos(a),
          sa = Math.sin(a);
        who(x + ca * u * 0.97 - sa * v * 0.97, y, z + sa * u * 0.97 + ca * v * 0.97, a + b + Math.PI, 5);
        L.push([u * 0.3, 0.79, v * 0.3, 0.3, 0.03, 0.3, [0.6, 0.12, 0.08]], [u * 0.3, 0.83, v * 0.3, 0.16, 0.06, 0.16, [0.85, 0.82, 0.72]]);
      }
    }
    return thing('wood', 'tables', x, y, z, a, L);
  };
  /* ---------- plates, walls, panes ---------- */
  /* a floor: plate with its finish on top; mat: number of what one walks on */
  const slab = (x0, x1, z0, z1, y, t, col, name = 'floor', mat = 19, fix = !1, d) =>
    P(
      'concrete',
      name,
      (m) => {
        const a = [x0, y, z0],
          b = [x1, y, z0],
          c = [x1, y, z1],
          e = [x0, y, z1],
          D = (p) => [p[0], y - t, p[2]];
        m.as(mat).quad(e, c, b, a, col);
        m.as(15).quad(D(a), D(b), D(c), D(e), [0.66, 0.65, 0.62]);
        m.as(19);
        for (const [p, q] of [
          [a, b],
          [b, c],
          [c, e],
          [e, a],
        ])
          m.quad(p, q, D(q), D(p), CNC);
      },
      fix,
      d,
    );
  /* a roof: the same plate, but of irregular fields, so that it opens in jagged plates and not in squares */
  const roof = (x0, x1, z0, z1, y, t, col, name, N, st) => {
    const S = [],
      sd = Math.round(x0 * 7 + z0 * 13);
    for (let i = 0; i < N; i++) S.push([mix(x0, x1, 0.08 + 0.84 * ((i * 0.618 + H2(sd, 1, 51)) % 1)), mix(z0, z1, (i + 0.15 + 0.7 * H2(sd, i, 52)) / N)]);
    for (let i = 0; i < N; i++) {
      let L = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ];
      for (let j = 0; j < N && L.length; j++) {
        if (j === i) continue;
        const nx = S[j][0] - S[i][0],
          nz = S[j][1] - S[i][1],
          d = (nx * (S[i][0] + S[j][0]) + nz * (S[i][1] + S[j][1])) / 2,
          o = [];
        for (let k = 0; k < L.length; k++) {
          const a = L[k],
            b = L[(k + 1) % L.length],
            u = nx * a[0] + nz * a[1] - d,
            v = nx * b[0] + nz * b[1] - d;
          if (u <= 0) o.push(a);
          if (u < 0 !== v < 0 && u !== 0 && v !== 0) o.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)]);
        }
        L = o;
      }
      if (L.length < 3) continue;
      const inn = (x, z) => L.every((a, k) => (L[(k + 1) % L.length][0] - a[0]) * (z - a[1]) - (L[(k + 1) % L.length][1] - a[1]) * (x - a[0]) > 0.02);
      P(
        'concrete',
        name,
        (m) => {
          const T = L.map((a) => [a[0], y, a[1]]),
            B = L.map((a) => [a[0], y - t, a[1]]);
          m.as(0).poly([...T].reverse(), col, UP);
          m.as(15).poly(B, [0.66, 0.65, 0.62], [0, -1, 0]);
          m.as(19);
          for (let k = 0; k < T.length; k++) {
            const j = (k + 1) % T.length;
            m.quad(T[k], T[j], B[j], B[k], CNC);
          }
        },
        !1,
        (m) => {
          m.as(K_LP);
          for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) if (inn(x, z)) m.bx(x, y - t - 0.03, z, 1.2, 0.05, 0.28, [1, 0.94, 0.82]);
        },
      );
    }
  };
  /* upright plate from a to b on the ground plan, y0 to y1, t thick */
  const wall = (kind, name, ax, az, bx, bz, y0, y1, t, col, o = {}) => {
    const l = Math.hypot(bx - ax, bz - az),
      u = [(bx - ax) / l, 0, (bz - az) / l],
      n = [-u[2], 0, u[0]];
    return P(
      kind,
      name,
      (m) => {
        if (o.k !== undefined) m.as(o.k);
        m.box([(ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2], mul(u, l / 2), [0, (y1 - y0) / 2, 0], mul(n, t / 2), col);
      },
      o.fix,
      o.d && ((m) => o.d(m, [(ax + bx) / 2, 0, (az + bz) / 2], u, n, l)),
    );
  };
  const col = (x, z, y0, y1, r = 0.36, c = WHT) =>
    P('concrete', 'column', (m) => m.as(15).lathe(x, z, [[r * 1.5, y0], [r * 1.5, y0 + 0.25], [r, y0 + 0.45], [r, y1 - 0.5], [r * 1.35, y1]], 10, c), y0 < 1);
  /* what the flat roofs carry */
  const plantRoom = (x, y, z, a, q) =>
    thing('metal', 'air handler', x, y, z, a, [
      [0, 0.95, 0, 4.4, 1.5, 2.2, [0.6, 0.61, 0.6]],
      [0, 0.1, 0, 4.6, 0.2, 2.4, [0.3, 0.3, 0.31]],
      [-1.1, 1.78, 0, 1.5, 0.18, 1.5, [0.1, 0.1, 0.11]],
      [1.1, 1.78, 0, 1.5, 0.18, 1.5, [0.1, 0.1, 0.11]],
      [2.9, 0.8, 0, 1.4, 0.7, 0.7, [0.55, 0.56, 0.56]],
      ...(q % 2 ? [[0, 0.8, 1.9, 0.6, 0.6, 1.8, [0.55, 0.56, 0.56]]] : []),
    ]);
  /* light fittings under a ceiling at y */
  const lamps = (m, x0, x1, z0, z1, y, st = 3.6) => {
    m.as(K_LP);
    for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) m.bx(x, y - 0.03, z, 1.2, 0.05, 0.28, [1, 0.94, 0.82]);
  };
  /* ================= one shop: x0..x1 along the arcade, its front at zf, its back at zb, on floor y with the ceiling at yc ================= */
  const unit = (x0, x1, zf, zb, y, yc, q, face) => {
    const s = Math.sign(zb - zf),
      [nm, bg, ink] = SHOP[q % SHOP.length],
      w = x1 - x0,
      xm = (x0 + x1) / 2,
      dr = q % 3 === 0 ? 0 : q % 3 === 1 ? -w * 0.22 : w * 0.22,
      hs = y + 3.35,
      R = [x0, xm + dr - 1.3, xm + dr + 1.3, x1],
      n = [0, 0, -s],
      u = s > 0 ? [-1, 0, 0] : [1, 0, 0];
    /* front: frame, panes, an open door, the name on its board, lit */
    for (const i of [0, 2]) {
      const a = R[i],
        b = R[i + 1];
      if (b - a < 0.7) continue;
      P('glass', 'shop window', (m) => {
        m.as(K_GL).bx((a + b) / 2, (y + 0.3 + hs) / 2, zf, b - a - 0.12, hs - y - 0.36, 0.03, GLC);
        m.as(3).bx((a + b) / 2, y + 0.15, zf, b - a, 0.3, 0.16, FRM);
        for (const x of [a + 0.04, b - 0.04]) m.bx(x, (y + hs) / 2, zf, 0.08, hs - y, 0.12, FRM);
      });
    }
    P(
      'metal',
      'shop sign',
      (m) => {
        m.as(22).bx(xm, (hs + yc) / 2, zf, w, yc - hs, 0.34, bg);
        m.as(3).bx(xm, hs - 0.02, zf - s * 0.03, w, 0.08, 0.44, mul(ink, 0.6));
      },
      !1,
      (m) => {
        m.as(K_SG);
        word(m, nm, [xm, (hs + yc) / 2, zf - s * 0.19], u, UP, Math.min(1.05, (yc - hs) * 0.52), ink, w * 0.84);
      },
    );
    void n;
    /* a small board that hangs across the walk */
    if (q % 4 === 1)
      thing('metal', 'hanging sign', x0 + 0.9, y + 2.95, zf - s * 0.75, 0, [
        [0, 0, 0, 0.1, 0.62, 0.95, bg, 22],
        [0, 0.42, 0.3, 0.04, 0.24, 0.04, FRM],
        [0, 0.42, -0.3, 0.04, 0.24, 0.04, FRM],
      ]);
    /* wall to the neighbour */
    wall('plaster', 'partition', x1, zf + s * 0.2, x1, (zf + zb) / 2, y, yc, 0.2, [0.72, 0.7, 0.66]);
    wall('plaster', 'partition', x1, (zf + zb) / 2, x1, zb - s * 0.25, y, yc, 0.2, [0.72, 0.7, 0.66]);
    /* the goods */
    const zd = (t) => zf + s * t,
      kind = q % 5,
      a0 = s > 0 ? 0 : Math.PI;
    counter(xm + (q % 2 ? 2.4 : -2.4), y, zd(13.5), a0, q);
    for (let i = 0; i < 3; i++) shelf(x0 + 1.7 + (i * (w - 3.4)) / 2, y, zd(19.6), a0 + Math.PI, q * 3 + i);
    for (const e of [-1, 1]) shelf(e < 0 ? x0 + 0.5 : x1 - 0.5, y, zd(8 + 2.6 * (q % 2)), e < 0 ? -HP : HP, q * 7 + e, 3);
    if (kind < 3) for (let i = 0; i < 4; i++) rack(xm + (i % 2 ? 2 : -2), y, zd(4.4 + 3.4 * (i >> 1)), a0 + (i % 2 ? 0.1 : -0.05), q * 5 + i);
    else for (let i = 0; i < 3; i++) thing('wood', 'display', xm + (i - 1) * 2.7, y, zd(5.6 + (i % 2) * 2), 0, [
          [0, 0.42, 0, 1.5, 0.84, 1.1, i % 2 ? [0.7, 0.68, 0.63] : mul(bg, 0.9)],
          ...[0, 1, 2, 3].map((k) => [-0.5 + 0.33 * k, 0.84 + 0.1 + 0.08 * H2(q, k, i), 0.15 * (k % 2 ? 1 : -1), 0.24, 0.2 + 0.16 * H2(q, k, i), 0.24, TINT(q + k, i)]),
        ]);
    for (const [k, x] of [R[1] - 1, R[2] + 1.1].entries()) if (x > x0 + 0.6 && x < x1 - 0.6) model(x, y + 0.02, zd(1.1), a0, q + k);
    who(xm - 1, y, zd(6.4), a0 + H2(q, 1, 1) * 6, 1);
    if (q % 2) who(xm + 0.4, y, zd(10), H2(q, 2, 1) * 6, 2, 3);
    if (face) face();
  };
  /* ================= a length of the arcade: x0..x1, both rows of shops ================= */
  const NB = 10; /* metres per shop */
  const arc = (t) => {
    /* the vault: half width AW, from the roofs up */
    const a = Math.PI * t;
    return [-Math.cos(a) * (AW + 0.3), RF + 0.35 + Math.sin(a) * 5.4];
  };
  const NA = 6;
  const vault = (x0, x1, q) => {
    /* one steel arch and the six rows of panes to the next */
    for (const [i0, i1] of [
      [0, 3],
      [3, 6],
    ])
      P('steel', 'arch', (m) => {
        const L = [];
        for (let i = i0; i <= i1; i++) {
          const [z, y] = arc(i / NA);
          L.push([x0, y, z]);
        }
        for (let i = 0; i < 3; i++) m.as(3).bar(L[i], L[i + 1], 0.16, 0.34, [0.78, 0.78, 0.76], [1, 0, 0]);
        for (let i = 0; i < 3; i++) m.bar([x0, L[i][1], L[i][2]], [x1, L[i][1], L[i][2]], 0.09, 0.14, [0.78, 0.78, 0.76]);
      });
    for (let i = 0; i < NA; i++) {
      const [z0, y0] = arc(i / NA),
        [z1, y1] = arc((i + 1) / NA);
      P('glass', 'roof pane', (m) => {
        m.as(K_GL);
        const h = 0.05,
          a = [x0 + 0.05, y0 + h, z0],
          b = [x1 - 0.05, y0 + h, z0],
          c = [x1 - 0.05, y1 + h, z1],
          d = [x0 + 0.05, y1 + h, z1];
        m.quad(a, b, c, d, GLC).quad(d, c, b, a, GLC);
        m.as(3);
        const xm = (x0 + x1) / 2;
        m.bar([xm, y0 + 0.03, z0], [xm, y1 + 0.03, z1], 0.05, 0.08, STE, [1, 0, 0]);
      });
    }
    void q;
  };
  const rail = (x0, z0, x1, z1, y) =>
    P('glass', 'balustrade', (m) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        u = [(x1 - x0) / l, 0, (z1 - z0) / l],
        n = [-u[2], 0, u[0]],
        c = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
      m.as(K_GL).box([c[0], y + 0.56, c[2]], mul(u, l / 2 - 0.04), [0, 0.5, 0], mul(n, 0.012), GLC);
      m.as(3).box([c[0], y + 1.1, c[2]], mul(u, l / 2), [0, 0.035, 0], mul(n, 0.04), [0.7, 0.71, 0.72]);
      m.box([c[0], y + 0.03, c[2]], mul(u, l / 2), [0, 0.05, 0], mul(n, 0.05), [0.5, 0.51, 0.52]);
    });
  const tile = (i, j) => (i + j) % 2 ? [0.74, 0.69, 0.6] : [0.67, 0.61, 0.52];
  /* x runs of the arcade that have no shops on one side: [x0, x1, side, floor] */
  const OPEN = [
    [-CW, CW, -1, 0],
    [-CW, CW, -1, 1],
    [-10, 10, 1, 0],
    [-10, 10, 1, 1],
    [90, 110, 1, 0],
    [-110, -90, 1, 0],
    [70, 80, -1, 0],
  ];
  const isOpen = (x, s, f) => OPEN.some((o) => o[2] === s && o[3] === f && x > o[0] && x < o[1]);
  const spine = (X0, X1) => {
    for (let x = X0; x < X1 - 0.1; x += NB) {
      const x1 = x + NB,
        xm = x + NB / 2,
        i = Math.round((x + 200) / NB),
        cross = Math.abs(xm) < CW + 1;
      /* ground floor, laid in light and dark */
      for (const [a, b, j] of [
        [-AW, -4, 0],
        [-4, 4, 1],
        [4, AW, 2],
      ])
        slab(x, x1, a, b, F1, 0.5, tile(i, j), 'arcade floor', 23, !0, (m) => {
          m.as(23);
          for (let k = 0; k < 2; k++) m.bx(x + 2.5 + k * 5, F1 + 0.006, (a + b) / 2, 0.5, 0.012, (b - a) * 0.86, [0.3, 0.24, 0.19]);
        });
      for (const s of [-1, 1]) {
        /* the upper walk along the shops */
        if (!(cross && s < 0)) {
          slab(x, x1, s > 0 ? GW : -AW, s > 0 ? AW : -GW, F2, 0.55, mul(tile(i, 1), 1.05), 'upper walk', 23, !1, (m) => {
            lamps(m, x, x1, s > 0 ? GW + 1 : -AW, s > 0 ? AW : -GW - 1, F2 - 0.55, 3.3);
            m.as(22).bx(xm, F2 - 0.27, s * (GW - 0.02), NB, 0.62, 0.06, [0.85, 0.83, 0.78]);
          });
          if (!BR.some((b) => x1 > b + 0.1 && x < b + 4.9)) rail(x + 0.05, s * (GW + 0.12), x1 - 0.05, s * (GW + 0.12), F2);
          else for (const b of BR) {
              if (b > x + 0.4 && b < x1) rail(x + 0.05, s * (GW + 0.12), b, s * (GW + 0.12), F2);
              if (b + 5 > x && b + 5 < x1 - 0.4) rail(b + 5, s * (GW + 0.12), x1 - 0.05, s * (GW + 0.12), F2);
            }
        }
        if (i % 1 === 0) {
          col(x, s * AW, F1, F2 - 0.55);
          col(x, s * AW, F2, RF);
          if (!cross) col(x, s * (GW + 0.5), F1, F2 - 0.55, 0.26);
        }
        for (const f of [0, 1]) {
          const y = f ? F2 : F1,
            yc = f ? RF - 0.4 : F2 - 0.5,
            q = i * 4 + (s > 0 ? 2 : 0) + f;
          if (!isOpen(xm, s, f)) unit(x, x1, s * AW, s * SD, y, yc, q);
          else for (const e of [0.3, 0.7]) who(xm, y, s * mix(AW, SD, e), H2(q, 9) * 6, 2, 9);
          /* its floor (the upper one is the ceiling below) */
          for (const [a, b] of [
            [AW, 23],
            [23, SD],
          ])
            slab(x, x1, s > 0 ? a : -b, s > 0 ? b : -a, y, f ? 0.5 : 0.5, isOpen(xm, s, f) ? tile(i, a > 20 ? 1 : 0) : q % 3 ? [0.5, 0.36, 0.22] : [0.6, 0.59, 0.56], f ? 'shop floor' : 'ground floor', isOpen(xm, s, f) ? 23 : q % 3 ? 2 : 13, !f, f ? (m) => lamps(m, x, x1, s > 0 ? a : -b, s > 0 ? b : -a, F2 - 0.5) : null);
          /* outer wall, where nothing is built on */
          const blocked = FP.some((r, k) => k !== 2 && xm > r[0] && xm < r[1] && (s > 0 ? r[2] > 20 : r[3] < -20));
          if (!blocked) back(x, x1, s, y - (f ? 0.5 : 0.1), f ? RF + 1.1 : F2 - 0.5, q, f);
        }
        /* the flat roof over the shops */
        for (const [a, b] of [
          [AW, 23],
          [23, SD],
        ])
          roof(x, x1, s > 0 ? a : -b, s > 0 ? b : -a, RF, 0.42, [0.44, 0.44, 0.42], 'roof', 4, 3.6);
        if (i % 2 === (s > 0 ? 1 : 0)) plantRoom(xm, RF, s * 27, H2(i, s, 8) < 0.5 ? 0 : HP, i);
        /* kerb that carries the vault */
        if (!cross) wall('concrete', 'kerb', x, s * (AW + 0.3), x1, s * (AW + 0.3), RF, RF + 0.5, 0.5, [0.7, 0.69, 0.66]);
      }
      if (!cross) for (const e of [0, 5]) vault(x + e, x + e + 5, i);
      /* along the middle: benches, plants, stands, banners */
      if (!cross && !ESC.some((e) => xm > e - 4 && xm < e + 22)) {
        const k = i % 4;
        if (k === 0) {
          bench(xm - 2, F1, 1.4, HP);
          bench(xm - 2, F1, -1.4, HP);
          plant(xm + 1.4, F1, 0);
        } else if (k === 1) stall(xm, F1, 0, i);
        else if (k === 2) {
          plant(xm - 3, F1, 2.6);
          plant(xm + 3, F1, -2.6);
          thing('metal', 'directory', xm, F1, 0, 0.5, [
            [0, 1.05, 0, 1.1, 1.9, 0.14, [0.08, 0.09, 0.1]],
            [0, 1.25, 0.08, 0.94, 1.2, 0.02, [0.2, 0.42, 0.5], K_SG],
            [0, 1.25, -0.08, 0.94, 1.2, 0.02, [0.2, 0.42, 0.5], K_SG],
          ]);
          who(xm + 0.4, F1, 1.2, -HP, 1);
        }
        P('cloth', 'banner', (m) => {
          const c = TINT(i, 77);
          m.bx(xm, 11.1, 0, 0.05, 3.2, 1.7, c);
          for (const s of [-1, 1]) m.as(11).bar([xm, 12.7, s * 0.8], [xm, 16.6, s * 0.8], 0.02, 0.02, FRM, [1, 0, 0]);
          m.as(K_SG);
          word(m, i % 2 ? 'SALE' : '清風谷', [xm + 0.035, 11, 0], [0, 0, -1], UP, 0.6, [1, 0.96, 0.85], 1.5);
          word(m, i % 2 ? 'SALE' : '清風谷', [xm - 0.035, 11, 0], [0, 0, 1], UP, 0.6, [1, 0.96, 0.85], 1.5);
        });
      }
      /* shoppers */
      for (let k = 0; k < 5; k++) {
        const h = H2(i, k, 21),
          z = (H2(i, k, 22) - 0.5) * 18;
        if (h < 0.75) who(xm + (H2(i, k, 23) - 0.5) * 8, F1, z, (H2(i, k, 24) < 0.5 ? 0 : Math.PI) + (H2(i, k, 25) - 0.5) * 0.5, 2, 7);
      }
      for (const s of [-1, 1]) if (!(cross && s < 0)) {
          who(xm + 2, F2, s * 9.6, H2(i, s, 26) < 0.5 ? 0 : Math.PI, 2, 7);
          if (H2(i, s, 27) < 0.4) who(xm - 2, F2, s * 7.1, -s * HP, 1);
        }
    }
  };
  /* outer wall of the shop rows: every twenty metres another house, as if a street had grown together: its own colour, height and cornice,
     windows with awnings, a glazed front, ledger stone and slats, plants in troughs along the foot, names large on top */
  const HS = [
    { c: [0.62, 0.35, 0.23], k: 15, up: 0.3, trim: [0.86, 0.8, 0.68] } /* terracotta, arches */,
    { c: [0.72, 0.62, 0.46], k: 24, up: 1.7, trim: [0.3, 0.28, 0.27] } /* sandstone, glass over two floors */,
    { c: [0.82, 0.78, 0.68], k: 15, up: 0, trim: [0.55, 0.5, 0.42] } /* cream, trellis and awnings */,
    { c: [0.38, 0.33, 0.29], k: 24, up: 2.3, trim: [0.45, 0.28, 0.15] } /* ledger stone and wood */,
    { c: [0.42, 0.49, 0.47], k: 15, up: 0.8, trim: [0.85, 0.84, 0.8] } /* grey green, ribs, large pictures */,
  ];
  const back = (x, x1, s, y0, y1, q, f) => {
    const i = Math.round((x + 200) / NB),
      g = (i >> 1) + (s > 0 ? 2 : 0),
      st = g % 5,
      A = HS[st],
      c = mul(A.c, 0.94 + 0.12 * H2(g, 3)),
      z = s * SD,
      out = (d) => z + s * d,
      top = f ? y1 + A.up : y1,
      ru = s > 0 ? [1, 0, 0] : [-1, 0, 0],
      h = top - y0,
      ym = (y0 + top) / 2,
      end = i & 1;
    for (const e of [0, 1]) {
      const a = mix(x, x1, e / 2),
        b = mix(x, x1, (e + 1) / 2),
        xm = (a + b) / 2,
        w = b - a;
      wall('stone', 'facade', a, z, b, z, y0, top, 0.42, c, {
        k: A.k,
        d: (m) => {
          /* the corner of each house stands out, the wall ends in a cornice, its foot is stone */
          if ((end && e) || (!end && !e)) m.as(A.k).bx(e ? b - 0.55 : a + 0.55, ym, out(0.42), 1.1, h, 0.5, mul(c, 1.12));
          if (f) {
            m.as(15).bx(xm, top - 0.18, out(0.46), w, 0.36, 0.6, A.trim).bx(xm, top - 0.5, out(0.36), w, 0.26, 0.34, mul(A.trim, 0.86));
            m.as(3).bx(xm, top + 0.05, out(0.1), w, 0.1, 0.9, [0.4, 0.4, 0.4]);
          } else {
            m.as(0).bx(xm, y0 + 0.5, out(0.28), w, 1, 0.2, [0.33, 0.3, 0.27]);
            m.as(15).bx(xm, y1 - 0.05, out(0.3), w, 0.34, 0.22, A.trim);
          }
          if (st === 0) {
            /* a blind arch, tiles in it below, a window above */
            const cy = f ? top - 2.7 : 3.5,
              R = 1.75,
              n = 9;
            for (let k = 0; k < n; k++) {
              const t = (Math.PI * k) / n,
                r = (Math.PI * (k + 1)) / n,
                p = (u, R2) => [xm + Math.cos(u) * R2, cy + Math.sin(u) * R2 * 0.8, out(0.3)];
              m.as(15).bar(p(t, R + 0.16), p(r, R + 0.16), 0.32, 0.26, A.trim, [0, 0, 1]);
              m.as(f ? K_GL : 1);
              const L = [[xm, cy, out(0.23)], [...p(t, R).slice(0, 2), out(0.23)], [...p(r, R).slice(0, 2), out(0.23)]];
              s > 0 ? m.tri(L[0], L[1], L[2], f ? [0.05, 0.07, 0.08] : [0.12, 0.24, 0.27], [0, 0, 1]) : m.tri(L[0], L[2], L[1], f ? [0.05, 0.07, 0.08] : [0.12, 0.24, 0.27], [0, 0, -1]);
            }
            const lo = f ? y0 + 0.9 : 1.1;
            m.as(f ? K_GL : K_GL).bx(xm, (lo + cy) / 2, out(0.23), 2 * R, cy - lo, 0.04, [0.05, 0.07, 0.08]);
            m.as(3);
            for (const u of [-R, 0, R]) m.bx(xm + u, (lo + cy) / 2, out(0.28), 0.09, cy - lo, 0.1, FRM);
            m.bx(xm, cy, out(0.28), 2 * R, 0.09, 0.1, FRM).bx(xm, lo, out(0.36), 2 * R + 0.5, 0.14, 0.34, A.trim);
          } else if (st === 1) {
            const lo = f ? y0 : 0.5,
              hi = f ? top - 1.9 : y1;
            m.as(K_GL).bx(xm, (lo + hi) / 2, out(0.27), w - 0.5, hi - lo, 0.05, [0.05, 0.08, 0.09]);
            m.as(3);
            for (let k = 0; k <= 3; k++) m.bx(mix(a + 0.3, b - 0.3, k / 3), (lo + hi) / 2, out(0.36), 0.1, hi - lo, 0.18, WHT);
            for (const y of f ? [y0 + 1.9, hi] : [3.3, y1 - 0.4]) m.bx(xm, y, out(0.36), w - 0.5, 0.12, 0.16, WHT);
            if (!f) {
              m.bx(xm, 3.55, out(1.3), w, 0.2, 2, [0.24, 0.24, 0.25]);
              m.as(K_LP).bx(xm, 3.43, out(1.3), 0.5, 0.04, 0.5, [1, 0.9, 0.7]);
            }
          } else if (st === 2) {
            m.as(15);
            if (f) for (let k = 1; k < 5; k++) m.bx(xm, mix(y0, top - 0.8, k / 5), out(0.225), w, 0.05, 0.03, mul(c, 0.62));
            if (f && e) {
              /* leaves on wires */
              m.as(3);
              for (let k = 0; k < 5; k++) m.bx(a + 0.7 + k * 0.85, ym - 0.4, out(0.38), 0.03, h - 1.6, 0.03, STE);
              m.as(13);
              for (let k = 0; k < 120; k++) {
                const lx = a + 0.55 + (k % 5) * 0.85 + (H2(k, i, 11) - 0.5) * 0.75,
                  ly = y0 + 0.2 + (h - 1.8) * (0.55 + 0.45 * H2(k % 5, i, 15)) * H2(k, i, 12) ** 1.2,
                  r = 0.16 + 0.17 * H2(k, i, 13),
                  G1 = [0.07 + 0.05 * H2(k, 3), 0.17 + 0.09 * H2(k, 4), 0.045],
                  L = [[lx - r, ly, out(0.36)], [lx, ly - r * 0.8, out(0.56)], [lx + r, ly + 0.1, out(0.4)], [lx, ly + r, out(0.5)]];
                s > 0 ? m.quad(L[0], L[1], L[2], L[3], G1) : m.quad(L[3], L[2], L[1], L[0], G1);
              }
            }
            if (!f) {
              m.as(K_GL).bx(xm, 2.3, out(0.24), 3.6, 2.5, 0.05, [0.05, 0.07, 0.08]);
              m.as(3);
              for (const u of [-1.8, -0.6, 0.6, 1.8]) m.bx(xm + u, 2.3, out(0.3), 0.08, 2.5, 0.1, FRM);
              const t = TINT(g, 3),
                n = 8;
              m.as(13);
              for (let k = 0; k < n; k++) {
                const p = xm - 2 + (4 * k) / n,
                  r = p + 4 / n,
                  t2 = k % 2 ? t : [0.86, 0.83, 0.76],
                  L = [[p, 4.35, out(0.25)], [r, 4.35, out(0.25)], [r, 3.6, out(1.6)], [p, 3.6, out(1.6)]],
                  E = [L[3], L[2], [r, 3.3, out(1.62)], [p, 3.3, out(1.62)]];
                m.quad(...L, t2).quad(L[3], L[2], L[1], L[0], mul(t2, 0.6)).quad(...E, t2).quad(E[3], E[2], E[1], E[0], mul(t2, 0.6));
              }
            }
          } else if (st === 3) {
            m.as(2);
            for (let k = 0; k < 13; k++) if (f || k < 3 || k > 9) m.bx(a + 0.9 + ((w - 1.8) * k) / 12, f ? ym - 0.3 : 2.9, out(0.34), 0.13, f ? h - 1.6 : 3.4, 0.2, mul(A.trim, 0.8 + 0.4 * H2(k, i, 7)));
            if (!f) {
              m.as(K_GL).bx(xm, 2.5, out(0.24), 2.3, 2.6, 0.05, [0.05, 0.07, 0.08]);
              m.as(17).bx(xm, 4.4, out(0.4), w - 1, 0.5, 0.3, [1, 0.82, 0.5]);
            }
          } else {
            m.as(3);
            for (let k = 0; k < 9; k++) m.bx(a + 0.3 + ((w - 0.5) * k) / 8, ym, out(0.3), 0.08, h - 0.7, 0.16, mul(c, 1.25));
            if (!f) {
              /* a picture in a frame */
              const t = TINT(g + e, 5);
              m.as(3).bx(xm, 2.7, out(0.45), 3.5, 3, 0.12, FRM);
              m.as(22).bx(xm, 2.7, out(0.53), 3.3, 2.8, 0.04, t);
              m.bx(xm - 0.6, 2.2, out(0.56), 1.3, 1.5, 0.03, mul(TINT(g + e, 6), 1.2)).bx(xm + 0.85, 3.2, out(0.56), 1.1, 0.5, 0.03, [0.9, 0.88, 0.82]).bx(xm + 0.85, 2.6, out(0.56), 1.1, 0.12, 0.03, [0.9, 0.88, 0.82]);
            }
          }
        },
      });
      /* green along the foot */
      if (!f && (st !== 1 || !e) && H2(i, e, 57) < 0.8)
        P(
          'stone',
          'trough',
          (m) => {
            m.as(15).bx(xm, 0.3, out(1.25), w * 0.72, 0.6, 0.85, [0.6, 0.57, 0.52]);
            m.as(12).bx(xm, 0.6, out(1.25), w * 0.68, 0.06, 0.7, [0.09, 0.06, 0.04]);
            m.as(13);
            for (let k = 0; k < 34; k++) {
              const px = xm + (H2(k, i, 14 + e) - 0.5) * w * 0.66,
                pz = out(1.25 + (H2(k, i, 16 + e) - 0.5) * 0.6),
                r = 0.28 + 0.2 * H2(k, i, 18),
                t = H2(k, i, 19) * 6.28,
                hh = 0.6 + 0.35 + 0.45 * H2(k, i, 20),
                C = [px + Math.cos(t) * r, hh, pz + Math.sin(t) * r],
                D = [px - Math.cos(t) * r, hh - 0.06, pz - Math.sin(t) * r],
                fl = H2(k, i, 21) < 0.16,
                G1 = fl ? [0.62, 0.12, 0.25] : [0.06 + 0.05 * H2(k, 7), 0.16 + 0.1 * H2(k, 8), 0.04];
              m.tri([px, 0.55, pz], C, D, G1).tri([px, 0.55, pz], D, C, G1).tri([px, hh + 0.28, pz], D, C, G1).tri([px, hh + 0.28, pz], C, D, G1);
            }
          },
          !0,
        );
    }
    /* the name, large, over every second house */
    if (f && end === 0 && g % 2 === 0) {
      const [nm, bg, ink] = SHOP[(g * 5 + 3) % SHOP.length],
        X = x1,
        y = top - 1.75;
      P(
        'metal',
        'shop sign',
        (m) => {
          m.as(22).bx(X, y, out(0.72), 9.4, 1.7, 0.24, bg);
          m.as(3).bx(X, y + 0.88, out(0.72), 9.6, 0.1, 0.34, mul(ink, 0.7)).bx(X, y - 0.88, out(0.72), 9.6, 0.1, 0.34, mul(ink, 0.7));
          for (const u of [-3.6, 3.6]) m.bx(X + u, y, out(0.42), 0.16, 1.2, 0.5, FRM);
        },
        !1,
        (m) => {
          m.as(K_SG);
          word(m, nm, [X, y, out(0.86)], ru, UP, 1.15, ink, 8.6);
        },
      );
    }
  };
  /* escalators start here (x) and rise to a bridge that crosses the opening at x + 15 */
  const ESC = [-122, -62, 47, 107],
    BR = ESC.map((x) => x + 16);
  const esc = (x0) => {
    const y0 = F1,
      y1 = F2,
      dx = 13;
    for (const z of [-1.15, 1.15]) {
      const xa = x0 + 1.6;
      for (const h of [0, 1])
        P('metal', 'escalator', (m) => {
          const A = [mix(xa, xa + dx, h / 2), mix(y0, y1, h / 2), z],
            B = [mix(xa, xa + dx, (h + 1) / 2), mix(y0, y1, (h + 1) / 2), z];
          m.as(3).bar([A[0], A[1] - 0.42, z], [B[0], B[1] - 0.42, z], 1.5, 0.72, [0.6, 0.61, 0.62], [0, 1, 0]);
          const n = 13;
          m.as(14);
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n;
            m.bx(mix(A[0], B[0], t), mix(A[1], B[1], t) + 0.02, z, dx / 2 / n + 0.03, 0.2, 1.0, i % 2 ? [0.2, 0.2, 0.21] : [0.28, 0.28, 0.29]);
          }
          for (const s of [-1, 1]) {
            m.as(K_GL).bar([A[0], A[1] + 0.48, z + s * 0.62], [B[0], B[1] + 0.48, z + s * 0.62], 0.02, 0.82, GLC, [0, 1, 0]);
            m.as(10).bar([A[0], A[1] + 0.94, z + s * 0.62], [B[0], B[1] + 0.94, z + s * 0.62], 0.1, 0.07, [0.03, 0.03, 0.03], [0, 1, 0]);
          }
        });
    }
    /* foot plate, and the bridge at the top */
    thing('metal', 'escalator foot', x0 + 0.7, F1, 0, 0, [[0, 0.03, 0, 1.9, 0.06, 4, [0.42, 0.43, 0.44]]]);
    const b = x0 + 16;
    for (const [a, c] of [
      [-GW, 0],
      [0, GW],
    ])
      slab(b - 1.6, b + 5, a, c, F2, 0.6, [0.6, 0.55, 0.48], 'bridge', 23, !1, (m) => m.as(22).bx(b + 5, F2 - 0.3, (a + c) / 2, 0.08, 0.66, c - a, [0.85, 0.83, 0.78]));
    rail(b + 4.9, -GW, b + 4.9, GW, F2);
    for (const s of [-1, 1]) rail(b - 1.5, s * GW, b - 1.5, s * 2.1, F2);
    rail(b - 1.5, -0.35, b - 1.5, 0.35, F2);
    who(b + 2, F2, 0, 1, 1);
    who(b + 2.6, F2, 3, 4, 4);
    who(b + 3.3, F2, 3.6, 2.4, 4);
  };
  /* a stand in the middle of the walk */
  const stall = (x, y, z, q) => {
    const c = TINT(q, 50),
      L = [
        [0, 0.5, 1.1, 2.8, 1, 0.5, [0.45, 0.3, 0.17]],
        [0, 0.5, -1.1, 2.8, 1, 0.5, [0.45, 0.3, 0.17]],
        [1.3, 0.5, 0, 0.4, 1, 1.8, [0.45, 0.3, 0.17]],
        [0, 2.75, 0, 3.4, 0.14, 3.2, c, 13],
        [0, 2.55, 1.6, 3.4, 0.36, 0.05, mul(c, 0.8), 13],
        [0, 2.55, -1.6, 3.4, 0.36, 0.05, mul(c, 0.8), 13],
      ];
    for (const a of [-1.5, 1.5]) for (const b of [-1.4, 1.4]) L.push([a, 1.4, b, 0.07, 2.8, 0.07, FRM]);
    for (let i = 0; i < 7; i++) L.push([-1.1 + i * 0.36, 1.1, i % 2 ? 1.1 : -1.1, 0.26, 0.22, 0.3, TINT(q, i)]);
    thing('wood', 'stand', x, y, z, 0, L);
    who(x, y, z, 0, 1);
    who(x - 0.6, y, z + 2, -HP, 1);
  };
  const fountain = (x, z) => {
    P('stone', 'basin', (m) => m.lathe(x, z, [[4.3, F1 - 0.05], [4.3, F1 + 0.62], [3.8, F1 + 0.62], [3.75, F1 + 0.3], [0.02, F1 + 0.28]], 28, [0.55, 0.52, 0.47]), !0);
    P('opal', 'water', (m) => m.as(K_GL).lathe(x, z, [[3.74, F1 + 0.44], [0.01, F1 + 0.46]], 24, [0.1, 0.3, 0.34]));
    P('stone', 'bowl', (m) => m.lathe(x, z, [[0.5, F1 + 0.3], [0.32, F1 + 0.9], [0.3, F1 + 1.5], [1.5, F1 + 2.0], [1.55, F1 + 2.12], [1.3, F1 + 2.08], [0.02, F1 + 1.95]], 18, [0.6, 0.57, 0.52]));
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * TAU,
        c = i === 8;
      /* many thin threads of water, none like the next */
      P('opal', 'jet', (m) => {
        for (let e = 0; e < 4; e++) {
          const L = [],
            b = a + (e - 1.5) * (c ? 0 : TAU / 32) + (H2(i, e, 1) - 0.5) * 0.06,
            up = 0.86 + 0.26 * H2(i, e, 2),
            lean = 0.12 + 0.2 * H2(i, e, 4);
          for (let k = 0; k <= 12; k++) {
            const t = k / 12,
              r = c ? lean * (1 - (2 * t - 1) ** 2 * (t < 0.5 ? 1 : -1)) * t * 1.4 + 0.02 : 3.2 - 2.4 * t,
              h = c ? 2 + 11 * up * t * (1.02 - t) : 0.45 + 6.6 * up * t * (1 - t) + 1.4 * t,
              w = c ? e * 1.571 + 0.4 : b;
            L.push([x + Math.cos(w) * r, F1 + h, z + Math.sin(w) * r]);
          }
          m.as(17).tube(L, (t) => (c ? 0.012 + 0.03 * t : 0.034 - 0.018 * t), 4, [0.86, 0.93, 0.96]);
        }
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      bench(x + Math.cos(a) * 6, F1, z + Math.sin(a) * 6, a);
    }
  };
  /* ================= the carousel under the dome ================= */
  const carousel = (x, z) => {
    const y = F1,
      G1 = [0.83, 0.62, 0.22],
      RD = [0.62, 0.07, 0.07],
      CR = [0.9, 0.85, 0.72];
    P('wood', 'carousel deck', (m) => m.lathe(x, z, [[5.7, y], [5.7, y + 0.32], [0.02, y + 0.34]], 32, [0.42, 0.24, 0.12]), !0);
    P('wood', 'carousel drum', (m) => {
      m.lathe(x, z, [[1.2, y + 0.33], [1.2, y + 3.6], [1.5, y + 3.9]], 16, (i, j) => (j % 2 ? RD : CR));
      m.as(K_LP);
      for (let i = 0; i < 16; i++) m.bx(x + Math.cos((i / 16) * TAU) * 1.24, y + 2, z + Math.sin((i / 16) * TAU) * 1.24, 0.09, 0.09, 0.09, [1, 0.8, 0.45]);
    });
    for (let k = 0; k < 8; k++)
      P('cloth', 'carousel roof', (m) => {
        const q = (a, r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
        for (let j = 0; j < 2; j++) {
          const a = ((k * 2 + j) / 16) * TAU,
            b = ((k * 2 + j + 1) / 16) * TAU,
            c = j ? RD : CR;
          m.as(13).quad(q(a, 6, 4), q(a, 0.02, 6), q(b, 0.02, 6), q(b, 6, 4), c).quad(q(b, 6, 3.95), q(b, 0.02, 5.9), q(a, 0.02, 5.9), q(a, 6, 3.95), mul(c, 0.6));
          m.as(6).quad(q(b, 6.02, 3.45), q(b, 6.02, 4.1), q(a, 6.02, 4.1), q(a, 6.02, 3.45), G1).quad(q(a, 5.98, 3.45), q(a, 5.98, 4.1), q(b, 5.98, 4.1), q(b, 5.98, 3.45), G1);
          m.as(K_LP);
          const p = q((a + b) / 2, 6.08, 3.8);
          m.bx(p[0], p[1], p[2], 0.14, 0.14, 0.14, [1, 0.82, 0.5]);
        }
      });
    /* the horses: body, neck, head, legs in a gallop, saddle, mane, on a brass pole */
    for (let i = 0; i < 18; i++) {
      const ring = i % 2,
        a = (i / 18) * TAU,
        r = ring ? 4.7 : 2.9,
        h = y + 1.25 + 0.42 * Math.sin(i * 2.1),
        px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r,
        f = [-Math.sin(a), 0, Math.cos(a)],
        s = [Math.cos(a), 0, Math.sin(a)],
        at = (u, v, w) => [px + f[0] * u + s[0] * w, h + v, pz + f[2] * u + s[2] * w],
        c = [
          [0.88, 0.85, 0.78],
          [0.16, 0.1, 0.07],
          [0.5, 0.3, 0.14],
          [0.6, 0.62, 0.64],
        ][i % 4],
        t = TINT(i, 90);
      P('wood', 'horse', (m) => {
        m.as(22).tube([at(-0.72, 0.06, 0), at(-0.55, 0.1, 0), at(0, 0, 0), at(0.5, 0.08, 0), at(0.68, 0.16, 0)], (u) => 0.12 + 0.17 * Math.sin(Math.PI * clamp(u * 0.9 + 0.06, 0, 1)), 9, c);
        m.tube([at(0.5, 0.14, 0), at(0.78, 0.5, 0), at(0.86, 0.72, 0)], (u) => 0.17 - 0.07 * u, 7, c);
        m.tube([at(0.8, 0.76, 0), at(1.02, 0.64, 0), at(1.16, 0.5, 0)], (u) => 0.105 - 0.04 * u, 7, c);
        for (const w of [-0.1, 0.1]) {
          m.tube([at(0.45, -0.08, w), at(0.74, -0.24, w), at(0.66, -0.5, w)], (u) => 0.075 - 0.035 * u, 5, c);
          m.tube([at(-0.52, -0.06, w), at(-0.82, -0.28, w), at(-1.0, -0.52, w)], (u) => 0.085 - 0.045 * u, 5, c);
          m.tube([at(0.8, 0.8, w * 0.6), at(0.8, 0.94, w * 0.7)], (u) => 0.03 - 0.025 * u, 4, c);
        }
        m.as(13).tube([at(-0.7, 0.14, 0), at(-0.95, 0.08, 0), at(-1.02, -0.3, 0)], (u) => 0.05 + 0.03 * Math.sin(u * 3), 5, mul(c, 0.5));
        m.tube([at(0.44, 0.4, 0), at(0.66, 0.72, 0), at(0.78, 0.9, 0)], 0.045, 5, mul(c, 0.5));
        m.as(22).box(at(0, 0.27, 0), mul(f, 0.26), [0, 0.05, 0], mul(s, 0.24), t);
        m.as(6).bar(at(0.02, -(h - y - 0.33), 0), at(0.02, y + 4.2 - h, 0), 0.05, 0.05, G1, [1, 0, 0]);
      });
      if (i % 3 !== 1) who(px, h - 0.24, pz, Math.atan2(f[2], f[0]), 0);
    }
  };
  /* ================= a department store ================= */
  const store = (x0, x1, z0, z1, nf, name, jp, c, o = {}) => {
    const w = x1 - x0,
      d = z1 - z0,
      nx = Math.round(w / 13),
      nz = Math.round(d / 13),
      fh = 6.1,
      Y = (f) => (f ? F1 + f * fh + 0.06 : F1),
      top = Y(nf),
      X = (i) => mix(x0, x1, i / nx),
      Z = (i) => mix(z0, z1, i / nz);
    for (let f = 0; f <= nf; f++)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          /* an open well with escalators in the middle */
          const well = f > 0 && f < nf && i === nx >> 1 && j === nz >> 1;
          if (well) {
            rail(X(i), Z(j) + 0.1, X(i + 1), Z(j) + 0.1, Y(f));
            rail(X(i), Z(j + 1) - 0.1, X(i + 1), Z(j + 1) - 0.1, Y(f));
            continue;
          }
          if (f === nf && i === nx >> 1 && j === nz >> 1) {
            /* a lantern of glass over the well */
            P('glass', 'skylight', (m) => {
              const a = [X(i), top, Z(j)],
                b = [X(i + 1), top, Z(j)],
                e = [X(i + 1), top, Z(j + 1)],
                g = [X(i), top, Z(j + 1)],
                t = [(a[0] + b[0]) / 2, top + 4.5, (a[2] + g[2]) / 2];
              m.as(K_GL).tri(t, b, a, GLC).tri(t, e, b, GLC).tri(t, g, e, GLC).tri(t, a, g, GLC);
              m.tri(a, b, t, GLC).tri(b, e, t, GLC).tri(e, g, t, GLC).tri(g, a, t, GLC);
              m.as(3);
              for (const p of [a, b, e, g]) m.bar(p, t, 0.14, 0.2, WHT, [0, 1, 0]);
            });
            continue;
          }
          const k = H2(i + f * 7, j, x0 | 0);
          if (f === nf) roof(X(i), X(i + 1), Z(j), Z(j + 1), top, 0.5, [0.46, 0.46, 0.44], 'roof', 5, 4.2);
          else slab(X(i), X(i + 1), Z(j), Z(j + 1), Y(f), f === nf ? 0.5 : 0.45, f === nf ? [0.46, 0.46, 0.44] : f === 0 ? [0.7, 0.67, 0.61] : k < 0.5 ? [0.45, 0.32, 0.2] : [0.32, 0.33, 0.36], f === nf ? 'roof' : 'store floor', f === nf ? 0 : f === 0 ? 23 : k < 0.5 ? 2 : 13, f === 0, f ? (m) => lamps(m, X(i), X(i + 1), Z(j), Z(j + 1), Y(f) - (f === nf ? 0.5 : 0.45), 4.2) : null);
          if (f === nf) {
            if (k < 0.32) plantRoom((X(i) + X(i + 1)) / 2, top, (Z(j) + Z(j + 1)) / 2, k < 0.16 ? 0 : HP, i);
            continue;
          }
          if (i && j) col(X(i), Z(j), Y(f), Y(f + 1) - (f + 1 === nf ? 0.5 : 0.45), 0.42, [0.76, 0.75, 0.72]);
          /* departments: cosmetics below, clothes and beds above */
          const xm = (X(i) + X(i + 1)) / 2,
            zm = (Z(j) + Z(j + 1)) / 2,
            y = Y(f);
          if (f === 0 && k < 0.45)
            thing('wood', 'cosmetics', xm, y, zm, 0, [
              [0, 0.5, 2, 4.4, 1, 0.6, [0.8, 0.78, 0.74]],
              [0, 0.5, -2, 4.4, 1, 0.6, [0.8, 0.78, 0.74]],
              [2.2, 0.5, 0, 0.6, 1, 4, [0.8, 0.78, 0.74]],
              [-2.2, 0.5, 0, 0.6, 1, 4, [0.8, 0.78, 0.74]],
              [0, 1.4, 0, 1.3, 2.8, 1.3, mul(c, 0.8)],
              [0, 2.2, 0.67, 1.1, 0.9, 0.03, [1, 0.8, 0.62], K_SG],
              [0, 2.2, -0.67, 1.1, 0.9, 0.03, [1, 0.8, 0.62], K_SG],
              ...[...Array(10)].map((_, q) => [-1.9 + q * 0.42, 1.12, q % 2 ? 2 : -2, 0.12, 0.2, 0.12, TINT(q, i + j)]),
            ]);
          else if (f === nf - 1 && k > 0.62)
            for (const e of [-1, 1])
              thing('wood', 'bed', xm + e * 2.6, y, zm, 0, [
                [0, 0.3, 0, 1.7, 0.35, 2.1, [0.4, 0.26, 0.15]],
                [0, 0.58, 0.05, 1.65, 0.24, 2, [0.85, 0.84, 0.8], 13],
                [0, 0.72, 0.5, 1.68, 0.1, 1.1, TINT(i, j + e), 13],
                [0, 0.8, -1.05, 1.75, 0.9, 0.09, [0.4, 0.26, 0.15]],
              ]);
          else {
            rack(xm - 2.4, y, zm - 2, 0.2, i * 9 + j + f * 50);
            rack(xm + 2.2, y, zm - 1.6, -0.1, i * 9 + j + f * 50 + 3);
            shelf(xm, y, zm + 2.6, 0, i * 5 + j + f, 3);
            if (k < 0.7) model(xm + 0.2, y, zm + 0.3, 0, i + j);
          }
          if (H2(i, j, f + 60) < 0.8) who(xm + 0.6, y, zm - 3.6, H2(i, j, f + 61) * 6, H2(i, j, f + 62) < 0.6 ? 2 : 1, 4);
          if (H2(i, j, f + 63) < 0.4) who(xm - 3.6, y, zm + 1, H2(i, j, f + 64) * 6, 4);
        }
    /* escalator in the well */
    for (let f = 0; f < nf - 1; f++) {
      const i = nx >> 1,
        j = nz >> 1,
        a = X(i) + 0.6,
        b = X(i + 1) - 0.6,
        zz = Z(j) + 2.4 + (f % 2) * 4;
      P('metal', 'escalator', (m) => {
        const A = [f % 2 ? b : a, Y(f), zz],
          B = [f % 2 ? a : b, Y(f + 1), zz];
        m.as(3).bar([A[0], A[1] - 0.35, zz], [B[0], B[1] - 0.35, zz], 1.7, 0.7, STE, [0, 1, 0]);
        for (const s of [-1, 1]) m.as(K_GL).bar([A[0], A[1] + 0.5, zz + s * 0.8], [B[0], B[1] + 0.5, zz + s * 0.8], 0.02, 0.9, GLC, [0, 1, 0]);
        for (let q = 0; q < 24; q++) m.as(14).bx(mix(A[0], B[0], (q + 0.5) / 24), mix(A[1], B[1], (q + 0.5) / 24) + 0.03, zz, 0.5, 0.16, 1.4, q % 2 ? [0.2, 0.2, 0.21] : [0.3, 0.3, 0.31]);
      });
    }
    /* the outside: stone in large courses, a base of show windows, a cornice; letters on it */
    const side = (ax, az, bx, bz, sk) => {
      const l = Math.hypot(bx - ax, bz - az),
        n = Math.round(l / 8.5);
      for (let i = 0; i < n; i++) {
        const p = (t) => [mix(ax, bx, t / n), mix(az, bz, t / n)],
          [a, b] = [p(i), p(i + 1)],
          m0 = (i + 0.5) / n;
        for (let f = 0; f < nf; f++) {
          /* the way in from the arcade */
          if (sk && f < 2 && Math.abs(mix(sk[0] ? az : ax, sk[0] ? bz : bx, m0) - sk[1]) < 12.5) continue;
          const y0 = f ? Y(f) - 0.45 : 0,
            y1 = f === nf - 1 ? top + 1.3 : Y(f + 1) - 0.45,
            door = !sk && i === n >> 1,
            win = f === 0 && !sk && !door;
          wall('stone', 'store wall', a[0], a[1], b[0], b[1], y0, y1, 0.5, c, {
            k: 24,
            d: (m, q, u, v) => {
              const at = (s, y, e) => [q[0] + u[0] * s + v[0] * e, y, q[2] + u[2] * s + v[2] * e],
                L8 = l / n;
              m.as(24);
              /* v points inwards on all four sides: outwards is minus */
              for (const s of [-L8 / 2 + 0.4]) m.box(at(s, (y0 + y1) / 2, -0.32), mul(u, 0.4), [0, (y1 - y0) / 2, 0], mul(v, 0.16), mul(c, 1.1));
              m.box(at(0, y1 - 0.2, -0.36), mul(u, L8 / 2), [0, 0.2, 0], mul(v, 0.22), mul(c, 1.16));
              if (door) {
                /* the way in from the car park: two floors of glass in a deep frame, a canopy, the letters over it */
                const h1 = f < 2 ? y1 : y0;
                if (f < 2) {
                  m.as(K_GL).box(at(0.1, (y0 + h1) / 2, -0.36), mul(u, L8 / 2 - 0.9), [0, (h1 - y0) / 2 - 0.15, 0], mul(v, 0.04), [0.05, 0.08, 0.09]);
                  m.as(3);
                  for (let k = 0; k <= 4; k++) m.box(at(mix(-L8 / 2 + 1, L8 / 2 - 0.8, k / 4), (y0 + h1) / 2, -0.46), mul(u, 0.06), [0, (h1 - y0) / 2, 0], mul(v, 0.12), WHT);
                  for (const y of f ? [y0 + 2, y0 + 4] : [2.7, 5]) m.box(at(0.1, y, -0.44), mul(u, L8 / 2 - 0.9), [0, 0.06, 0], mul(v, 0.1), WHT);
                  if (!f) {
                    m.box(at(0.1, 3.4, -1.9), mul(u, L8 / 2 + 0.2), [0, 0.16, 0], mul(v, 1.6), [0.2, 0.2, 0.21]);
                    m.as(K_LP);
                    for (let k = 0; k < 4; k++) m.box(at(-2.7 + k * 1.9, 3.22, -1.9), mul(u, 0.18), [0, 0.02, 0], mul(v, 0.18), [1, 0.9, 0.7]);
                  }
                }
                m.as(24);
                for (const s of [-1, 1]) m.box(at((s * (L8 - 0.9)) / 2, (y0 + y1) / 2, -0.62), mul(u, 0.55), [0, (y1 - y0) / 2, 0], mul(v, 0.45), mul(c, 1.2));
                return;
              }
              if (f && i % 2 === 0) {
                /* tall narrow windows, their frames set in */
                for (const s of [-1.5, 0.3, 2.1]) {
                  m.as(3).box(at(s, (y0 + y1) / 2 - 0.2, -0.27), mul(u, 0.42), [0, 1.95, 0], mul(v, 0.03), FRM);
                  m.as(K_GL).box(at(s, (y0 + y1) / 2 - 0.2, -0.31), mul(u, 0.34), [0, 1.85, 0], mul(v, 0.02), [0.05, 0.07, 0.08]);
                }
              }
              m.as(24);
              for (let k = 1; k < 4; k++) if (!(f && i % 2 === 0)) m.box(at(0.2, mix(y0, y1, k / 4), -0.255), mul(u, L8 / 2 - 0.5), [0, 0.03, 0], mul(v, 0.01), mul(c, 0.55));
              if (win) {
                m.as(3).box(at(0.35, 2.1, -0.29), mul(u, L8 / 2 - 1.1), [0, 1.75, 0], mul(v, 0.05), FRM);
                m.as(17).box(at(0.35, 2.1, -0.33), mul(u, L8 / 2 - 1.3), [0, 1.55, 0], mul(v, 0.03), [0.17, 0.14, 0.1]);
                for (let k = 0; k < 3; k++) {
                  const w = at(-1.9 + k * 2 + 0.5 * H2(i, k, 41), 0, -0.52);
                  figure(m, w[0], 0.62, w[2], i * 5 + k * 3 + ((x0 | 0) & 7));
                }
                m.as(22);
                m.box(at(0.35, 0.5, -0.5), mul(u, L8 / 2 - 1.2), [0, 0.12, 0], mul(v, 0.26), [0.5, 0.46, 0.4]);
                m.as(13).box(at(0.35, 4.25, -0.95), mul(u, L8 / 2 - 0.7), [0, 0.05, 0], mul(v, 0.65), mul(o.aw || [0.35, 0.05, 0.06], 1));
              }
            },
          });
        }
      }
    };
    side(x0, z0, x1, z0, o.s === 'n' ? null : o.s0);
    side(x1, z0, x1, z1, o.e);
    side(x1, z1, x0, z1, o.n);
    side(x0, z1, x0, z0, o.w);
    /* the name in tall letters on its own frame, front and back, and the other script on the short sides */
    const sign = (s, px, pz, u, mx) =>
      P(
        'steel',
        'store sign',
        (m) => {
          const g = glyphs(s),
            hh = 3.4,
            ww = Math.min(mx, g.w * hh);
          for (const y of [top + 1.9, top + 4.3]) m.as(3).box([px, y, pz], mul(u, ww / 2 + 0.3), [0, 0.09, 0], [u[2] * 0.12, 0, -u[0] * 0.12], FRM);
          for (let k = 0; k <= 4; k++) {
            const t = (k / 4 - 0.5) * ww;
            m.box([px + u[0] * t, top + 2.2, pz + u[2] * t], [0.1, 0, 0], [0, 2.2, 0], [0, 0, 0.1], FRM);
          }
        },
        !1,
        (m) => {
          const v = [-u[2], 0, u[0]];
          m.as(K_SG);
          /* v: outwards */
          word(m, s, [px + v[0] * 0.3, top + 3.1, pz + v[2] * 0.3], u, UP, 3.4, [1, 0.93, 0.8], mx);
          m.as(22);
          word(m, s, [px + v[0] * 0.12, top + 3.1, pz + v[2] * 0.12], u, UP, 3.4, mul(c, 0.4), mx);
          for (const e of [0.2]) word(m, s, [px - v[0] * e, top + 3.1, pz - v[2] * e], mul(u, -1), UP, 3.4, FRM, mx);
        },
      );
    const xm = (x0 + x1) / 2,
      zm = (z0 + z1) / 2;
    if (o.sg?.includes('f')) sign(name, xm, z0 - 0.2, [-1, 0, 0], w * 0.8);
    if (o.sg?.includes('b')) sign(jp, xm, z1 + 0.2, [1, 0, 0], w * 0.8);
    if (o.sg?.includes('l')) sign(jp, x0 - 0.2, zm, [0, 0, 1], d * 0.7);
    if (o.sg?.includes('r')) sign(name, x1 + 0.2, zm, [0, 0, -1], d * 0.7);
  };
  /* ================= the parts ================= */
  const SAND = [0.68, 0.58, 0.44],
    ROSE = [0.6, 0.45, 0.38],
    PALE = [0.74, 0.72, 0.67],
    SLATE = [0.36, 0.4, 0.44];
  const cinema = () => {
    const [x0, x1, z0, z1] = FP[5],
      H = 15.5;
    /* lobby towards the arcade, four halls behind */
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const a = mix(x0, x1, i / 6),
          b = mix(x0, x1, (i + 1) / 6),
          c = mix(z0, z1, j / 4),
          d = mix(z0, z1, (j + 1) / 4);
        slab(a, b, c, d, F1, 0.5, j ? [0.1, 0.05, 0.06] : [0.32, 0.05, 0.08], 'cinema floor', 13, !0);
        roof(a, b, c, d, H, 0.5, [0.4, 0.4, 0.39], 'cinema roof', 5, j ? 99 : 4.4);
        if ((i + j) % 3 === 0) plantRoom((a + b) / 2, H, (c + d) / 2, 0, i);
      }
    const zl = mix(z0, z1, 1 / 4);
    for (let i = 0; i < 4; i++) {
      const a = mix(x0, x1, i / 4),
        b = mix(x0, x1, (i + 1) / 4);
      for (const [p, q] of [
        [a, a + 8],
        [a + 8, b - 3],
      ])
        for (const [y0, y1] of [
          [F1, 7.5],
          [7.5, H - 0.5],
        ])
          wall('plaster', 'hall wall', p, zl, q, zl, y0, y1, 0.3, [0.16, 0.06, 0.08], {
            d: (m, o) => {
              if (p === a && y0 < 1) {
                m.as(K_SG).bx(o[0], 4.4, zl - 0.2, 5, 1.7, 0.06, [0.85, 0.5 + 0.1 * i, 0.12]);
                word(m.as(22), 'HALL ' + (i + 1), [o[0], 4.4, zl - 0.26], [-1, 0, 0], UP, 1.1, [0.1, 0.03, 0.03], 4.6);
              }
            },
          });
      if (i) for (let j = 0; j < 4; j++) for (const [y0, y1] of [[F1, 7.5], [7.5, H - 0.5]]) wall('plaster', 'hall wall', a, mix(zl, z1, j / 4), a, mix(zl, z1, (j + 1) / 4), y0, y1, 0.3, [0.1, 0.08, 0.11]);
      /* the screen, and rows of red seats that climb away from it */
      const xm = (a + b) / 2;
      P('cloth', 'screen', (m) => m.as(17).bx(xm, 7.4, z1 - 1.2, b - a - 3, 7, 0.08, [0.86, 0.88, 0.9]));
      for (let r = 0; r < 11; r++) {
        const zz = z1 - 9 - r * 2.55,
          y = F1 + r * 0.52;
        P('wood', 'seats', (m) => {
          m.as(13).bx(xm, y / 2 + 0.06, zz + 0.3, b - a - 2, y + 0.02, 2.5, [0.09, 0.07, 0.1]);
          for (let k = 0; k < 14; k++) {
            const x = a + 2.2 + (k * (b - a - 4.4)) / 13;
            m.bx(x, y + 0.45, zz, 0.6, 0.16, 0.56, [0.42, 0.03, 0.05]).bx(x, y + 0.85, zz - 0.3, 0.6, 0.86, 0.14, [0.36, 0.03, 0.05]);
          }
        });
        for (let k = 0; k < 4; k++) if (H2(i * 20 + r, k, 71) < 0.5) who(a + 2.2 + (((k * 4 + (r % 3)) % 14) * (b - a - 4.4)) / 13, y + 0.02, zz + 0.05, HP, 0);
      }
    }
    /* the popcorn */
    const xm = (x0 + x1) / 2;
    thing('wood', 'popcorn bar', xm, F1, z0 + 11, 0, [
      [0, 0.55, 0, 16, 1.1, 0.9, [0.55, 0.06, 0.05]],
      [0, 1.13, 0, 16.3, 0.07, 1.1, [0.8, 0.62, 0.25]],
      [0, 4.3, 1, 16, 1.5, 0.3, [0.95, 0.75, 0.25], K_SG],
      [-5, 1.8, 0.1, 1.6, 1.3, 0.8, [1, 0.8, 0.35], K_SG],
      [5, 1.8, 0.1, 1.6, 1.3, 0.8, [1, 0.8, 0.35], K_SG],
    ]);
    for (let i = 0; i < 7; i++) who(xm - 6 + i * 2, F1, z0 + 9 - (i % 3), HP, 1);
    /* outside: dark boxes, bands of light, the name large at the back and to the west */
    const OUTC = [0.2, 0.16, 0.22];
    const run = (ax, az, bx, bz, n, open) => {
      for (let i = 0; i < n; i++)
        for (const [y0, y1] of [
          [0, 5.4],
          [5.4, 10.6],
          [10.6, H + 1.2],
        ]) {
          if (open && y0 < 5) continue;
          wall('concrete', 'cinema wall', mix(ax, bx, i / n), mix(az, bz, i / n), mix(ax, bx, (i + 1) / n), mix(az, bz, (i + 1) / n), y0, y1, 0.45, mul(OUTC, 0.85 + 0.3 * H2(i, y0 | 0, 3)), {
            d: (m, o, u, v, l) => {
              if (y0 > 10) m.as(18).box([o[0] - v[0] * 0.3, y1 - 0.5, o[2] - v[2] * 0.3], mul(u, l / 2), [0, 0.12, 0], mul(v, 0.08), [0.9, 0.4, 0.8]);
              if (y0 < 1) m.as(18).box([o[0] - v[0] * 0.3, 4.9, o[2] - v[2] * 0.3], mul(u, l / 2), [0, 0.07, 0], mul(v, 0.06), [0.5, 0.6, 0.9]);
            },
          });
        }
    };
    run(x1, z0, x1, z1, 6);
    run(x1, z1, x0, z1, 8);
    run(x0, z1, x0, z0, 6);
    for (const [s, p, u] of [
      ['清風シネマ', [xm, 11.6, z1 + 0.6], [1, 0, 0]],
      ['SEIFU CINEMAS', [xm, 8, z1 + 0.6], [1, 0, 0]],
      ['CINEMA', [x0 - 0.6, 10.5, (z0 + z1) / 2], [0, 0, 1]],
    ])
      P(
        'steel',
        'cinema sign',
        (m) => m.as(3).box([p[0], p[1], p[2]], mul(u, 12), [0, 0.08, 0], [Math.abs(u[2]) * 0.35 + 0.02, 0, Math.abs(u[0]) * 0.35 + 0.02], FRM),
        !1,
        (m) => {
          m.as(K_SG);
          const v = [-u[2], 0, u[0]];
          word(m, s, [p[0] + v[0] * 0.4, p[1], p[2] + v[2] * 0.4], u, UP, 2.9, s[0] === 'S' ? [1, 0.7, 0.2] : [1, 0.24, 0.42], 34);
        },
      );
    /* posters by the way in */
    for (let i = 0; i < 6; i++)
      thing('metal', 'poster', x0 + 9 + i * 12.4, F1, z0 + 14.6, 0, [
        [0, 2, 0, 1.7, 2.5, 0.12, FRM],
        [0, 2, -0.08, 1.5, 2.3, 0.02, TINT(i, 81), K_SG],
        [0, 1.4, -0.1, 0.9, 0.7, 0.02, mul(TINT(i, 82), 1.3), K_SG],
      ]);
  };
  const food = () => {
    const [x0, x1, z0, z1] = FP[6],
      nx = 8,
      nz = 4,
      X = (i) => mix(x0, x1, i / nx),
      Z = (j) => mix(z0, z1, j / nz),
      yr = 9.6;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        slab(X(i), X(i + 1), Z(j), Z(j + 1), F1, 0.5, (i + j) % 2 ? [0.62, 0.55, 0.43] : [0.5, 0.42, 0.32], 'food court floor', 23, !0);
        /* saw-tooth roof: glass towards the north, sheet towards the south */
        const a = Z(j),
          b = Z(j + 1),
          p = [X(i), yr, a],
          q = [X(i + 1), yr, a],
          r = [X(i + 1), yr + 3.8, b - 3.4],
          s = [X(i), yr + 3.8, b - 3.4],
          t = [X(i + 1), yr, b],
          u = [X(i), yr, b];
        P('steel', 'saw roof', (m) => {
          m.as(3).quad(s, r, q, p, [0.8, 0.79, 0.76]).quad([p[0], p[1] - 0.2, p[2]], [q[0], q[1] - 0.2, q[2]], [r[0], r[1] - 0.2, r[2]], [s[0], s[1] - 0.2, s[2]], [0.72, 0.6, 0.42]);
          for (const [g, h] of [
            [p, s],
            [q, r],
          ])
            m.bar(g, h, 0.2, 0.4, [0.75, 0.3, 0.12], [1, 0, 0]);
        });
        P('glass', 'saw glass', (m) => {
          m.as(K_GL).quad(u, t, r, s, GLC).quad(s, r, t, u, GLC);
          m.as(3);
          for (let k = 0; k < 4; k++) m.bar([mix(u[0], t[0], k / 4), yr, b], [mix(s[0], r[0], k / 4), yr + 3.8, b - 3.4], 0.06, 0.1, WHT, [1, 0, 0]);
          m.bar(u, t, 0.24, 0.4, [0.75, 0.3, 0.12], [0, 1, 0]);
        });
        if (j < nz - 1 && i % 2 && i < nx) P('steel', 'mast', (m) => {
            m.as(3).tube([[X(i), F1, b], [X(i), 6.5, b]], 0.2, 10, [0.75, 0.3, 0.12]);
            for (const [du, dv] of [
              [5, 0],
              [-5, 0],
              [0, 4],
              [0, -4],
            ])
              m.bar([X(i), 6.4, b], [X(i) + du, yr - 0.1, b + dv], 0.14, 0.14, [0.75, 0.3, 0.12]);
          }, !0);
        /* tables */
        if (j < nz - 1)
          for (let k = 0; k < 4; k++) table(X(i) + 2.6 + (k % 2) * 4.8 + (H2(i, j, k) - 0.5), F1, Z(j) + 3 + (k >> 1) * 5.2, H2(i, j, k + 4) * 1.4, i * 7 + j * 3 + k);
        if (H2(i, j, 91) < 0.5) plant(X(i) + 5, F1, Z(j) + 5.6, 2.9);
        who(X(i) + 5, F1, Z(j) + 10, H2(i, j, 92) * 6, 2, 5);
      }
    /* the stands along the back wall */
    for (let i = 0; i < 8; i++) {
      const [nm, bg, ink] = FOOD[i],
        a = X(i),
        b = X(i + 1),
        xm = (a + b) / 2,
        z = z1 - 5;
      thing('wood', 'food counter', xm, F1, z, 0, [
        [0, 0.52, 0, 9, 1.04, 0.8, mul(bg, 0.8), 22],
        [0, 1.07, 0, 9.2, 0.06, 1, [0.7, 0.7, 0.68]],
        [-2.6, 1.32, 0.1, 3, 0.44, 0.6, GLC, K_GL],
        [2.6, 1.25, 0, 0.5, 0.36, 0.1, FRM],
      ]);
      P(
        'metal',
        'food sign',
        (m) => {
          m.as(22).bx(xm, 5.2, z + 0.5, 9.7, 1.7, 0.4, bg);
          m.as(K_SG);
          for (let k = 0; k < 4; k++) m.bx(xm - 3.4 + k * 2.27, 3.6, z + 0.7, 2.05, 1.1, 0.08, k % 2 ? [0.75, 0.55, 0.3] : [0.7, 0.68, 0.62]);
          m.as(22);
          for (let k = 0; k < 12; k++) m.bx(xm - 3.9 + (k % 4) * 2.27 + 0.4, 3.9 - ((k / 4) | 0) * 0.3, z + 0.64, 1.1, 0.07, 0.02, [0.12, 0.08, 0.06]);
        },
        !1,
        (m) => {
          m.as(K_SG);
          word(m, nm, [xm, 5.2, z + 0.28], [-1, 0, 0], UP, 1.1, ink, 8.8);
        },
      );
      thing('metal', 'kitchen', xm, F1, z1 - 1.4, 0, [
        [-2.4, 0.46, 0, 3.6, 0.92, 0.9, STE],
        [2, 1, 0, 3, 2, 0.9, STE],
        [-2.4, 2.5, 0, 3.6, 0.7, 1, [0.5, 0.51, 0.52]],
        [-3, 1, 0, 0.5, 0.18, 0.5, FRM],
        [-1.8, 1.05, 0, 0.6, 0.28, 0.5, FRM],
      ]);
      wall('plaster', 'partition', b, z - 0.4, b, z1 - 0.3, F1, yr, 0.2, [0.7, 0.68, 0.63]);
      who(xm - 1, F1, z + 1.3, -HP, 1);
      who(xm + 2, F1, z + 1.6, -HP, 1);
      for (let k = 0; k < 3; k++) if (H2(i, k, 95) < 0.8) who(xm - 1 + k * 1, F1, z - 1.3 - k * 0.75, HP, 1);
    }
    const run = (ax, az, bx, bz, n, g) => {
      for (let i = 0; i < n; i++) {
        const a = [mix(ax, bx, i / n), mix(az, bz, i / n)],
          b = [mix(ax, bx, (i + 1) / n), mix(az, bz, (i + 1) / n)];
        if (!g) wall('stone', 'facade', a[0], a[1], b[0], b[1], 0, yr + 1, 0.4, [0.72, 0.6, 0.44], {
            k: 15,
            d: (m, o, u, v, l) => {
              /* the back of the kitchens: a stone foot, piers, a door, grilles that let the steam out, a painted band */
              const B2 = (t, y, w, h, e, th, c) => m.box([o[0] + u[0] * t - v[0] * e, y, o[2] + u[2] * t - v[2] * e], mul(u, w / 2), [0, h / 2, 0], mul(v, th / 2), c);
              const [, bg] = FOOD[i % FOOD.length];
              m.as(0);
              B2(0, 0.55, l, 1.1, 0.28, 0.2, [0.33, 0.3, 0.27]);
              m.as(15);
              B2(-l / 2 + 0.4, (yr + 1) / 2, 0.8, yr + 1, 0.32, 0.3, [0.8, 0.69, 0.52]);
              B2(0, yr + 0.8, l, 0.4, 0.36, 0.4, [0.86, 0.8, 0.68]);
              m.as(22);
              B2(0.4, 7.2, l - 1, 2, 0.23, 0.05, bg);
              m.as(3);
              B2(i % 2 ? 2 : -1.6, 1.3, 1.3, 2.4, 0.3, 0.1, [0.32, 0.34, 0.35]);
              for (let k = 0; k < 9; k++) B2(i % 2 ? -1.5 : 2, 3.3 + k * 0.17, 2.2, 0.09, 0.28, 0.14, [0.55, 0.56, 0.56]);
              m.as(K_LP);
              B2(i % 2 ? 2 : -1.6, 2.85, 0.5, 0.16, 0.36, 0.2, [1, 0.85, 0.6]);
            },
          });
        else {
          wall('glass', 'glass wall', a[0], a[1], b[0], b[1], 0.4, yr - 0.2, 0.05, GLC, {
            k: K_GL,
            d: (m, o, u, v, l) => {
              m.as(3);
              for (const t of [-0.5, 0]) m.box([o[0] + u[0] * t * l, yr / 2, o[2] + u[2] * t * l], mul(u, 0.05), [0, yr / 2, 0], mul(v, 0.12), WHT);
              for (const y of [0.3, 3.4, 6.6, yr - 0.15]) m.box([o[0], y, o[2]], mul(u, l / 2), [0, 0.06, 0], mul(v, 0.1), WHT);
            },
          });
        }
      }
    };
    run(x1, z0, x1, z1, 7, 1);
    run(x1, z1, x0, z1, 8, 0);
    run(x0, z1, x0, z0, 7, 1);
  };
  const crossing = () => {
    /* the arm to the main entrance: one tall hall under glass */
    const nz = 5,
      Z = (j) => mix(ZF, -AW, j / nz),
      yv = 14.5,
      arcZ = (t) => [-Math.cos(Math.PI * t) * (CW + 0.2), yv + Math.sin(Math.PI * t) * 6.2];
    for (let j = 0; j < nz; j++) {
      for (const [a, b, k] of [
        [-CW, -5, 0],
        [-5, 5, 1],
        [5, CW, 2],
      ])
        /* from the line of the shops on their floor goes on */
        if (Z(j) < -SD) slab(a, b, Z(j), Math.min(Z(j + 1), -SD), F1, 0.5, tile(j, k), 'entrance floor', 23, !0, k === 1 ? (m) => m.as(1).bx(0, F1 + 0.006, (Z(j) + Math.min(Z(j + 1), -SD)) / 2, 3, 0.012, j === 2 ? 7 : 8, [0.42, 0.12, 0.1]) : null);
      for (const s of [-1, 1]) {
        const x = s * (CW + 0.1);
        col(s * CW, Z(j), F1, yv, 0.5, [0.8, 0.77, 0.7]);
        if (Z(j + 1) < -SD + 2)
          for (const [y0, y1] of [
            [0, 5],
            [5, 10],
            [10, yv + 0.8],
          ])
            wall('stone', 'entrance wall', x + s * 2.6, s > 0 ? Z(j) : Z(j + 1), x + s * 2.6, s > 0 ? Z(j + 1) : Z(j), y0, y1, 0.5, mul(SAND, 1.05), {
              k: 24,
              d: (m, o) => {
                /* tall lights between piers, a dark foot, a cornice */
                const X = o[0] + s * 0.25,
                  zz = Z(j + 1) - Z(j);
                m.as(24).bx(X + s * 0.12, (y0 + y1) / 2, Z(j) + 0.6, 0.3, y1 - y0, 1.2, mul(SAND, 1.18));
                for (const e of [0.34, 0.6, 0.86]) {
                  if (y0 > 9) continue;
                  const zc = Z(j) + zz * e,
                    lo = y0 ? y0 : 1.3;
                  m.as(K_GL).bx(X + s * 0.03, (lo + y1) / 2, zc, 0.05, y1 - lo, 1.5, [0.05, 0.07, 0.08]);
                  m.as(3);
                  for (const w of [-0.75, 0, 0.75]) m.bx(X + s * 0.07, (lo + y1) / 2, zc + w, 0.1, y1 - lo, 0.09, FRM);
                  m.bx(X + s * 0.07, y1 - 0.06, zc, 0.1, 0.12, 1.5, FRM);
                }
                if (!y0) m.as(0).bx(X + s * 0.1, 0.5, (Z(j) + Z(j + 1)) / 2, 0.2, 1, zz, [0.33, 0.3, 0.27]);
                if (y0 > 9) m.as(15).bx(X + s * 0.2, y1 - 0.2, (Z(j) + Z(j + 1)) / 2, 0.5, 0.4, zz, [0.84, 0.8, 0.7]).bx(X + s * 0.1, y0 + 0.2, (Z(j) + Z(j + 1)) / 2, 0.24, 0.3, zz, [0.84, 0.8, 0.7]);
              },
            });
        else for (const [y0, y1] of [[RF, yv + 0.4]]) wall('stone', 'entrance wall', x, Z(j), x, Z(j + 1), y0, y1, 0.4, SAND, { k: 24 });
        slab(s > 0 ? CW : -CW - 3, s > 0 ? CW + 3 : -CW, Z(j), Z(j + 1), yv, 0.4, [0.5, 0.49, 0.46], 'cornice', 0);
        who(s * 9, F1, Z(j) + 4, HP * (j % 2 ? 1 : -1), 2, 8);
        who(s * 4, F1, Z(j) + 7, HP * (j % 2 ? -1 : 1), 2, 9);
      }
      for (const e of [0, 1]) {
        const za = mix(Z(j), Z(j + 1), e / 2),
          zb = mix(Z(j), Z(j + 1), (e + 1) / 2);
        for (const [i0, i1] of [
          [0, 4],
          [4, 8],
        ])
          P('steel', 'arch', (m) => {
            for (let i = i0; i < i1; i++) {
              const [xa, ya] = arcZ(i / 8),
                [xb, yb] = arcZ((i + 1) / 8);
              m.as(3).bar([xa, ya, za], [xb, yb, za], 0.2, 0.42, WHT, [0, 0, 1]);
              m.bar([xa, ya, za], [xa, ya, zb], 0.09, 0.14, WHT);
            }
          });
        for (let i = 0; i < 8; i++) {
          const [xa, ya] = arcZ(i / 8),
            [xb, yb] = arcZ((i + 1) / 8);
          P('glass', 'roof pane', (m) => {
            const a = [xa, ya + 0.05, za + 0.05],
              b = [xa, ya + 0.05, zb - 0.05],
              c = [xb, yb + 0.05, zb - 0.05],
              d = [xb, yb + 0.05, za + 0.05];
            m.as(K_GL).quad(a, b, c, d, GLC).quad(d, c, b, a, GLC);
          });
        }
      }
    }
    /* the glass front with its doors, and the name of the house over it */
    for (let i = 0; i < 7; i++) {
      const a = mix(-CW, CW, i / 7),
        b = mix(-CW, CW, (i + 1) / 7),
        xm = (a + b) / 2;
      for (const [y0, y1] of [
        [i % 2 ? 3.2 : 0.1, 5.4],
        [5.4, 10],
        [10, yv + 0.4],
      ])
        P('glass', 'glass front', (m) => {
          m.as(K_GL).bx(xm, (y0 + y1) / 2, ZF, b - a - 0.1, y1 - y0 - 0.08, 0.05, GLC);
          m.as(3).bx(a, (y0 + y1) / 2, ZF, 0.14, y1 - y0, 0.3, WHT).bx(xm, y0, ZF, b - a, 0.12, 0.24, WHT);
        });
      P('glass', 'fan light', (m) => {
        const t = (x) => yv + 0.4 + 6 * Math.sqrt(Math.max(0, 1 - (x / (CW + 0.2)) ** 2)),
          p = [a, yv + 0.4, ZF],
          q = [b, yv + 0.4, ZF],
          r = [b, t(b), ZF],
          s = [a, t(a), ZF];
        m.as(K_GL).quad(p, q, r, s, GLC).quad(s, r, q, p, GLC);
        m.as(3).bar(s, r, 0.2, 0.3, WHT, [0, 0, 1]);
      });
    }
    for (const s of [-1, 1])
      for (const [y0, y1] of [
        [0, 6],
        [6, 12],
        [12, 19],
      ])
        P('stone', 'pylon', (m) => {
          m.as(24).bx(s * (CW + 2.2), (y0 + y1) / 2, ZF - 0.6, 4.6, y1 - y0, 3, mul(SAND, 1.12));
          if (y1 > 18) m.bx(s * (CW + 2.2), 19.3, ZF - 0.6, 5.4, 0.7, 3.8, [0.84, 0.8, 0.7]);
          m.as(K_LP).bx(s * (CW + 2.2), (y0 + y1) / 2, ZF - 2.15, 0.25, (y1 - y0) * 0.7, 0.12, [1, 0.82, 0.55]);
        }, y0 === 0);
    P(
      'steel',
      'portal',
      (m) => {
        m.as(22).bx(0, 11.4, ZF - 2.4, 2 * CW + 1, 4, 0.5, [0.05, 0.16, 0.14]);
        m.as(3).bx(0, 9.3, ZF - 1.4, 2 * CW + 1, 0.25, 3, WHT).bx(0, 13.5, ZF - 2.4, 2 * CW + 1.4, 0.25, 0.9, [0.8, 0.62, 0.28]);
      },
      !1,
      (m) => {
        m.as(K_SG);
        word(m, 'SEIFU VALLEY', [0, 12.15, ZF - 2.68], [-1, 0, 0], UP, 2.1, [1, 0.94, 0.8], 24);
        word(m, '清 風 谷', [0, 10.35, ZF - 2.68], [-1, 0, 0], UP, 1.15, [1, 0.8, 0.42], 12);
      },
    );
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) who(s * (2 + i * 2.4), 0.06, ZF - 6 - i * 3, HP + (i % 2) * Math.PI, 2, 9);
    /* the dome over the crossing: a drum of windows and sixteen ribs */
    const R = 16.4,
      N = 16,
      yd = RF + 0.3,
      q = (k, r, y) => [r * Math.cos((k / N) * TAU), y, r * 0.9 * Math.sin((k / N) * TAU)];
    const T = [
      [R, yd],
      [R, yd + 2.6],
      [R * 0.82, yd + 6.2],
      [R * 0.5, yd + 9],
      [2, yd + 10.6],
    ];
    for (let k = 0; k < N; k++) {
      P('steel', 'dome rib', (m) => {
        m.as(3);
        for (let i = 0; i < 4; i++) {
          m.bar(q(k, ...T[i]), q(k, ...T[i + 1]), 0.22, 0.4, WHT);
          m.bar(q(k, ...T[i + 1]), q(k + 1, ...T[i + 1]), 0.12, 0.18, WHT);
        }
      });
      for (let i = 0; i < 4; i++)
        P('glass', 'dome pane', (m) => {
          const a = q(k, ...T[i]),
            b = q(k + 1, ...T[i]),
            c = q(k + 1, ...T[i + 1]),
            d = q(k, ...T[i + 1]);
          m.as(K_GL).quad(a, d, c, b, GLC).quad(b, c, d, a, GLC);
        });
    }
    P('copper', 'lantern', (m) => m.as(6).lathe(0, 0, [[2.2, yd + 10.5], [2.2, yd + 10.9], [1.4, yd + 11], [1.4, yd + 12.8], [1.8, yd + 12.9], [0.3, yd + 14.2], [0.08, yd + 17], [0.01, yd + 17.1]], 14, [0.75, 0.58, 0.25]));
    /* a flat roof fills the corners round the round */
    for (const sx of [-1, 1])
      P('concrete', 'roof', (m) => {
        for (const sz of [-1, 1])
          for (let k = 0; k < N / 4; k++) {
            const a = q(sx > 0 ? (sz > 0 ? k : N - k) : sz > 0 ? N / 2 - k : N / 2 + k, R, yd),
              b = q(sx > 0 ? (sz > 0 ? k + 1 : N - k - 1) : sz > 0 ? N / 2 - k - 1 : N / 2 + k + 1, R, yd),
              c = [sx * 20.1, yd, sz * 12.4];
            const f = [a, b, c],
              up = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) < 0;
            const L = up ? f : [a, c, b];
            m.as(0).tri(...L, [0.45, 0.45, 0.43], UP);
            m.as(15).tri(...[...L].reverse().map((p) => [p[0], p[1] - 0.3, p[2]]), [0.66, 0.65, 0.62], [0, -1, 0]);
          }
        m.as(19).bx(sx * 18.3, yd - 0.15, 0, 3.6, 0.3, 4, CNC);
      });
    carousel(0, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      who(Math.cos(a) * 8.2, F1, Math.sin(a) * 8.2, a + Math.PI, 1);
    }
  };
  /* ================= seen from far away ================= */
  const far = (k) => {
    const m = new Mesh('stone'),
      B = (r, h, c, y = 0) => m.bx((r[0] + r[1]) / 2, y + h / 2, (r[2] + r[3]) / 2, r[1] - r[0], h, r[3] - r[2], c, [0.45, 0.45, 0.43]);
    const X = k === 'w' ? [-XW, -50] : k === 'c' ? [-50, 50] : [50, XW];
    for (const s of [-1, 1]) B([X[0], X[1], s > 0 ? AW : -SD, s > 0 ? SD : -AW], RF + 0.9, [0.76, 0.69, 0.58]);
    const ar = (x0, x1) => {
      for (let i = 0; i < 6; i++) {
        const [z0, y0] = arc(i / 6),
          [z1, y1] = arc((i + 1) / 6);
        m.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], [0.24, 0.3, 0.32]);
      }
    };
    if (k !== 'c') ar(...X);
    else {
      ar(-50, -20);
      ar(20, 50);
      m.lathe(0, 0, [[16.4, RF], [16.4, RF + 2.9], [13.4, RF + 6.5], [8.2, RF + 9.3], [1.6, RF + 11], [0.2, RF + 17]], 12, [0.27, 0.33, 0.35]);
      B([-CW - 3, CW + 3, ZF, -SD], 14.9, SAND);
      for (const s of [-1, 1]) B([s * 16.2 - 2.4, s * 16.2 + 2.4, ZF - 2, ZF + 1], 19.6, SAND);
      B([-CW, CW, ZF - 2.7, ZF - 2.2], 4, [0.06, 0.16, 0.14], 9.4);
      B(FP[4], 19.8, PALE);
    }
    if (k === 'w') {
      B(FP[0], 19.8, SAND);
      B(FP[5], 16.7, [0.2, 0.16, 0.22]);
    }
    if (k === 'e') {
      B(FP[1], 19.8, ROSE);
      B(FP[6], 10.6, [0.7, 0.62, 0.5]);
      for (let j = 0; j < 4; j++) {
        const [x0, x1] = FP[6],
          a = mix(FP[6][2], FP[6][3], j / 4),
          b = mix(FP[6][2], FP[6][3], (j + 1) / 4);
        m.quad([x0, 13.4, b - 3.4], [x1, 13.4, b - 3.4], [x1, 9.7, a], [x0, 9.7, a], [0.78, 0.77, 0.74]).quad([x0, 9.7, b], [x1, 9.7, b], [x1, 13.4, b - 3.4], [x0, 13.4, b - 3.4], [0.24, 0.3, 0.32]);
      }
      B(FP[7], 13.7, SLATE);
    }
    return m.end();
  };
  /* lamps for the night: under the glass, along the fronts, over the letters */
  const EM = { w: [], c: [], e: [] };
  for (let x = -145; x < 150; x += 10) {
    const k = x < -50 ? 'w' : x < 50 ? 'c' : 'e';
    if (Math.abs(x) > 18) EM[k].push([x, 13.6, 0, 1, 0.82, 0.55, 1.5]);
    for (const s of [-1, 1]) if (!FP.some((r, q) => q !== 2 && x > r[0] && x < r[1] && (s > 0 ? r[2] > 20 : r[3] < -20))) EM[k].push([x, 5, s * 35.4, 1, 0.78, 0.5, 1.1]);
  }
  for (const s of [-1, 1]) {
    EM.c.push([s * 16.2, 20.4, ZF - 0.6, 1, 0.85, 0.6, 2.2], [s * 7, 8.6, ZF - 2, 1, 0.82, 0.55, 1.6]);
    for (let i = 0; i < 5; i++) {
      EM[s < 0 ? 'w' : 'e'].push([s * 217.5, 4.6, -36 + i * 18, 1, 0.8, 0.52, 1.4], [s * (156 + i * 13), 4.6, -47.5, 1, 0.8, 0.52, 1.4], [s * (156 + i * 13), 4.6, 47.5, 1, 0.8, 0.52, 1.4]);
    }
  }
  for (let i = 0; i < 8; i++) EM.c.push([12 * Math.cos(i * 0.785), 21, 11 * Math.sin(i * 0.785), 1, 0.86, 0.62, 1.4]);
  for (let i = 0; i < 7; i++) EM.w.push([-134 + i * 11.4, 15.4, 90.8, 0.9, 0.3, 0.8, 1.7, 11, i / 7]);
  for (let i = 0; i < 6; i++) EM.e.push([66 + i * 13.6, 12.8, 60, 1, 0.72, 0.42, 1.5]);
  const make = (k) => {
    OUT = [];
    PP = [];
    if (k === 'w') {
      spine(-XW, -50);
      for (const x of ESC) if (x < -50) esc(x);
      fountain(-84, 0);
      store(...FP[0], 3, 'HAYASE', '早瀬百貨店', SAND, { e: [1, 0], sg: 'fbl', aw: [0.32, 0.05, 0.06] });
      cinema();
    } else if (k === 'c') {
      spine(-50, 50);
      for (const x of ESC) if (x > -50 && x < 50) esc(x);
      crossing();
      store(...FP[4], 3, 'KUSUNOKI', '楠屋', PALE, { s0: [0, 0], sg: 'b', aw: [0.05, 0.18, 0.12] });
    } else {
      spine(50, XW);
      for (const x of ESC) if (x > 50) esc(x);
      fountain(84, 0);
      store(...FP[1], 3, 'TSUKIMI', '月見百貨店', ROSE, { w: [1, 0], sg: 'fbr', aw: [0.1, 0.12, 0.26] });
      store(...FP[7], 2, 'ORANGE CRANE', '橙鶴', SLATE, { n: [0, 75], sg: 'f', aw: [0.75, 0.32, 0.04] });
      food();
    }
    Lm.K['mall' + k].people = PP;
    const r = OUT;
    OUT = PP = null;
    return r;
  };
  for (const k of ['w', 'c', 'e'])
    Lm.K['mall' + k] = {
      w: 160,
      d: 190,
      h: 24,
      base: 'ground',
      flood: !1,
      emit: EM[k],
      build: () => ({ pieces: make(k), far: far(k), trees: [] }),
    };
  /* ================= the ground: slabs round the house, a ring road, car parks with their bays ================= */
  const BM = 17.2 /* two rows of bays and the lane between them */,
    BW = 2.65,
    IS = 53 /* a green island every so many metres */,
    V0 = -Ml.V + 9;
  const gvs = City.shaders.VCOM + `varying vec2 vUv2;void main(){vP=position;vN=vec3(0.,1.,0.);vUv2=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const gfs =
    City.shaders.VCOM +
    Surfaces.glsl +
    `varying vec2 vUv2;uniform sampler2D tGd;uniform vec4 uFp[8];
float bxl(float d,float h,float p){return clamp((h+p*.5-abs(d))/p,0.,1.)*min(1.,2.*h/p);}
float away(vec2 q){float d=1e9;for(int i=uZ;i<8;i++){vec4 r=uFp[i];vec2 e=max(vec2(r.x-q.x,r.z-q.y),q-vec2(r.y,r.w));d=min(d,length(max(e,0.))+min(max(e.x,e.y),0.));}return d;}
void main(){vec2 p=vP.xz,q=vUv2;DUG(p)float px=max(length(fwidth(p))*.7,1e-3);gL=log2(px);vec3 em=vec3(0.),a;float b=away(q),E=min(${Ml.U}.-abs(q.x),${Ml.V}.-abs(q.y)),tar=1.;
 bool wayA=abs(q.x)<9.&&q.y<-70.,wayB=q.x>150.&&q.x<162.&&q.y>96.;float n1=FB(p,.31),n2=VN(p,2.1),mid=FB(p,.035);
 vec3 as=vec3(.165,.163,.162)*(.78+.45*FB(p,.09))*(.9+.2*n2);vec3 gr=mix(vec3(.052,.088,.024),vec3(.105,.142,.045),mid)*(.62+.5*n1+.26*n2);
 vec3 sl=mix(vec3(.46,.43,.38),vec3(.38,.36,.33),step(.5,fract(q.x/9.)));{vec2 t=q/vec2(1.2,1.2);float fd=smoothstep(.6,.1,px);sl*=(.86+.26*n1)*(1.+fd*((h1(floor(t))-.5)*.14-.28*max(bxl(abs(fract(t.x)-.5)*1.2-.6,.012,px),bxl(abs(fract(t.y)-.5)*1.2-.6,.012,px))));}
#ifdef UNDER
 /* what comes to light where the floor is torn up: blinding concrete, broken, and the fill below it */
 {float c1=FB(p,.22),c2=VN(p,.9);a=mix(vec3(.3,.285,.26)*(.75+.4*n1),vec3(.25,.2,.145)*(.7+.6*n2),smoothstep(.42,.6,c1*.8+c2*.25));a*=1.-.45*smoothstep(.02,.0,abs(FB(p+4.,.4)-.5));}
 float mk=0.,road=0.;
#else
 if(b<-.6)discard;if(b<.05){vec2 e=vec2(.7,0.);if(max(away(q+e),away(q-e))<0.||max(away(q+e.yx),away(q-e.yx))<0.)discard;}a=as;float mk=0.;

 float road=0.;
 if(wayA||wayB||b<16.&&b>7.3){road=1.;}
 if(E<0.&&!(wayA||wayB))discard;
#endif
#ifndef UNDER
 if(b<7.3&&!(wayA&&q.y<-92.)){a=sl;tar=0.;/* a carpet of darker stone before the main doors */if(abs(q.x)<26.&&q.y<-60.){float r=length(q-vec2(0.,-74.));a=mix(a,mix(vec3(.3,.2,.16),vec3(.5,.46,.4),step(.5,fract(r/2.4))),smoothstep(12.,11.8,r)*.8);}a*=1.-.35*smoothstep(1.2,.1,b);a=mix(a,vec3(.6,.59,.56),bxl(b-7.15,.14,px));}
 else if(wayA){float x=q.x;if(abs(x)<2.6){a=gr;tar=0.;a=mix(a,vec3(.55,.54,.5),bxl(abs(x)-2.5,.12,px));}else{mk=bxl(abs(x)-8.7,.07,px)+bxl(abs(x)-5.7,.06,px)*step(.55,fract(q.y/9.));}}
 else if(wayB){mk=bxl(q.x-156.,.06,px)+bxl(abs(q.x-156.)-5.7,.07,px);}
 else if(road>.5){mk=bxl(b-11.6,.06,px)*step(.5,fract((q.x+q.y)/8.));/* yellow line along the kerb, zebra stripes at the doors */a=mix(a,vec3(.5,.36,.05),bxl(b-7.75,.07,px)*.9);if(abs(q.x)<8.&&q.y<0.)mk=max(mk,step(.5,fract(q.x/1.1)));}
 else if(E<5.){a=mix(gr,sl,smoothstep(2.4,2.4+px,E)*step(E,4.7));a=mix(a,vec3(.58,.57,.54),bxl(E-4.85,.15,px));tar=0.;}
 else{ /* bays */
  float v=q.y-(${V0.toFixed(1)}),m=floor(v/${BM}),w=v-m*${BM},r=min(w,${BM}-w),u=mod(q.x+${Ml.U}.,${IS}.);float bay=step(r,5.2);
  if(bay>.5&&u<3.4){a=gr;tar=0.;a=mix(a,vec3(.56,.55,.52),max(bxl(u-.1,.12,px),max(bxl(u-3.3,.12,px),bxl(r-5.08,.12,px))));}
  else if(bay>.5){float s=mod(u-3.4,${BW});mk=bxl(min(s,${BW}-s),.055,px)+bxl(r,.055,px);/* oil where engines stand, the walk between blind walls and bays */a*=1.-.4*smoothstep(.62,.82,FB(p+31.,.6))*smoothstep(1.6,.4,abs(s-1.32))*smoothstep(1.,3.,r);
   /* blue bays near the doors */if(b<34.&&abs(q.x)<46.&&q.y<-90.){a=mix(a,vec3(.05,.14,.34),.75*step(.1,s)*step(s,2.55));vec2 c=vec2(s-1.32,r-2.4);mk=max(mk,bxl(length(c-vec2(0.,.1))-.55,.07,px)*step(-.3,c.y+c.x)+bxl(c.x+.1,.06,px)*step(abs(c.y-.5),.5));}}
  else{float t=mod(q.x+4.*m,34.)-17.,k=mod(m,2.)<.5?1.:-1.,y=w-${(BM / 2).toFixed(1)};t*=k;/* arrows */mk=max(bxl(y-1.5*k,.09,px)*step(abs(t),1.6),step(abs(y-1.5*k),clamp((3.-t)*.45,0.,.55))*step(1.6,t)*step(t,3.));}
  a*=1.-.12*smoothstep(.02,.0,abs(FB(p+9.,.12)-.5));
 }
#endif
 a=mix(a,vec3(.56),clamp(mk,0.,1.)*(.62+.3*n2));
 /* the lamps stand on every second line of islands */
 {vec2 l=vec2(mod(q.x+${Ml.U}.-1.7+${IS / 2},${IS}.)-${IS / 2},mod(q.y-(${V0.toFixed(1)})+${BM},${2 * BM})-${BM});if(b>16.){float g=dot(l,l);em+=a*vec3(1.,.86,.66)*uNt*uNt*(1.35*exp(-g/90.)+.4*exp(-g/420.)+.03);}em+=a*vec3(1.,.8,.55)*uNt*uNt*(.75*exp(-max(b,0.)/9.));}
 float ao=skyAO(vP,vec3(0.,1.,0.)),ro=.9;vec3 up=vec3(0.,1.,0.),bump=up;
#ifdef TK_SURFACE
 if(px<1.4){vec4 s=tar>.5?surfaceMap(tAsphalt,p,5.,px):a.g>1.12*a.r?surfaceMap(tTurf,p,7.,px):surfaceMap(tConcrete,p,6.,px);a*=1.+(s.r-1.)*.45;bump=normalize(vec3(s.g*.24,1.,-s.b*.24));ro=s.a;}
#endif
 {float k=burnt(vP);a=mix(a,vec3(.03,.028,.026)*(.7+.6*fb(p*1.7)),k*.88);}
 if(uWx.x>0.){SNK=1.-.35*tar-.45*road;a=mix(a,vec3(.42,.43,.44)*(.6+.5*n2),tar*uWx.x*.3);}
 if(uWet>0.){vec3 V=normalize(vP-uCam);float pu=smoothstep(.52,.6,FB(p,.11)+(VN(p,.7)-.5)*.08);a*=mix(1.,mix(.6,.38,pu),uWet);em+=skyL(vec3(V.x,-V.y,V.z))*(.02+.98*pow(1.-max(-V.y,0.),4.))*mix(.42,.95,pu)*uWet*ao;}
#ifdef TK_SURFACE
 vec3 c=paveLight(a,vP,bump,normalize(uCam-vP),ao,ro,tar*(1.-smoothstep(.5,1.4,px)));
#else
 vec3 c=lit(a,vP,up,ao);
#endif
 gl_FragColor=vec4(aerial(c+em,uCam,vP),1.);}`;
  /* ---------- where the cars stand: the same bays as in the shader ---------- */
  const park = () => {
    const C = Ml.cars;
    for (let m = 0; V0 + (m + 1) * BM < Ml.V - 4; m++)
      for (const r of [0, 1])
        for (let u = -Ml.U; u < Ml.U; u += IS)
          for (let i = 0; i < Math.floor((IS - 3.4) / BW); i++) {
            const x = u + 3.4 + (i + 0.5) * BW,
              z = V0 + m * BM + (r ? BM - 2.65 : 2.65);
            if (Math.abs(x) > Ml.U - 7 || Math.abs(z) > Ml.V - 7 || away(x, z) < 19.5 || (Math.abs(x) < 11.5 && z < -70) || (x > 147 && x < 165 && z > 96)) continue;
            const d = away(x, z),
              h = H2(i + m * 40, (u | 0) + r * 7, 33);
            if (h > mix(0.93, 0.42, ss(20, 230, d))) continue;
            const [X, Z] = W(x + (H2(i, m, r + 3) - 0.5) * 0.3, z + (H2(i, m, r + 5) - 0.5) * 0.5);
            C.push([X, Z, (r ? 0 : Math.PI) + (H2(i, m, u | 0) < 0.3 ? Math.PI : 0) - SA + (H2(i, m, 8) - 0.5) * 0.06, H2(i * 3 + r, m * 5 + (u | 0), 9), -1]);
            C.at(-1).ml = C.length;
          }
  };
  /* near the camera the traffic code draws them, knows how they are crushed and thrown; from afar one light model */
  const NR = 125,
    NC = 640,
    uMl = { value: V4(0, 0, -1, 0) },
    next = V4(0, 0, -1, 0);
  /* the traffic draws its new list now */
  Ml.sync = () => uMl.value.copy(next);
  Ml.near = (x, z, out) => {
    next.set(x, z, -1, 0);
    const [u, v] = L(x, z);
    if (Math.abs(u) > Ml.U + NR || Math.abs(v) > Ml.V + NR) return;
    const Q = [];
    for (const c of Ml.cars) {
      const d = (c[0] - x) ** 2 + (c[1] - z) ** 2;
      if (d < NR * NR) Q.push([d, c]);
    }
    Q.sort((a, b) => a[0] - b[0]);
    next.z = Q.length > NC ? Math.sqrt(Q[NC][0]) : NR;
    for (let i = 0; i < Math.min(NC, Q.length); i++) out.push(Q[i][1]);
  };
  /* a crash or a quake close by: some of them become cars that can be crushed and thrown (cars.js) and are no longer drawn here */
  let parkA = null;
  Ml.round = (x, z, R, n) => {
    const [u, v] = L(x, z);
    if (Math.abs(u) > Ml.U + R || Math.abs(v) > Ml.V + R || n < 1) return [];
    const Q = [];
    for (const c of Ml.cars) {
      const d = (c[0] - x) ** 2 + (c[1] - z) ** 2;
      if (!c.tk && d < R * R) Q.push([d, c]);
    }
    return Q.sort((a, b) => a[0] - b[0])
      .slice(0, n)
      .map((q) => q[1]);
  };
  Ml.take = (c) => {
    c.tk = 1;
    if (!parkA) return;
    parkA.array[(c.ml - 1) * 4 + 3] = -1;
    parkA.needsUpdate = !0;
  };
  Ml.free = () => {
    let k = 0;
    for (const c of Ml.cars)
      if (c.tk) {
        c.tk = 0;
        if (parkA) parkA.array[(c.ml - 1) * 4 + 3] = c[3];
        k = 1;
      }
    if (k && parkA) parkA.needsUpdate = !0;
  };
  const farCars = () => {
    const Q = [],
      N = [],
      C = [],
      q = (a, b, c, d, k) => {
        const n = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
        for (const p of [a, b, c, a, c, d]) {
          Q.push(...p);
          N.push(n.x, n.y, n.z);
          C.push(k, k, k);
        }
      },
      /* a ring of sections along the car: [z, half width below, height below, half width above, height above, material above] */
      S = [
        [-2.2, 0.8, 0.35, 0.74, 0.86],
        [-1.75, 0.89, 0.3, 0.8, 1.0],
        [-0.95, 0.9, 0.28, 0.62, 1.42],
        [0.25, 0.9, 0.28, 0.63, 1.43],
        [1.05, 0.9, 0.28, 0.8, 0.98],
        [2.0, 0.84, 0.3, 0.72, 0.76],
        [2.25, 0.76, 0.36, 0.66, 0.6],
      ];
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        gl = i === 1 || i === 3 ? 0 : 1;
      q([-a[3], a[4], a[0]], [-b[3], b[4], b[0]], [b[3], b[4], b[0]], [a[3], a[4], a[0]], gl);
      for (const s of [-1, 1]) {
        const w = (e) => [s * Math.max(e[1], 0.88) * 0.98, 0.95, e[0]],
          A = [s * a[1], a[2], a[0]],
          B = [s * b[1], b[2], b[0]],
          h = i > 0 && i < 4;
        const U = h ? w(a) : [s * a[3], a[4], a[0]],
          X = h ? w(b) : [s * b[3], b[4], b[0]];
        s > 0 ? q(A, U, X, B, 1) : q(B, X, U, A, 1);
        if (h) {
          const c = [s * a[3], a[4], a[0]],
            d = [s * b[3], b[4], b[0]];
          s > 0 ? q(U, c, d, X, i === 2 ? 0 : 0) : q(X, d, c, U, 0);
        }
      }
    }
    const e = S[0],
      f = S.at(-1);
    q([e[1], e[2], e[0]], [-e[1], e[2], e[0]], [-e[3], e[4], e[0]], [e[3], e[4], e[0]], 1);
    q([-f[1], f[2], f[0]], [f[1], f[2], f[0]], [f[3], f[4], f[0]], [-f[3], f[4], f[0]], 1);
    for (const z of [-1.4, 1.4]) for (const s of [-1, 1]) {
        const x = s * 0.9;
        const w = [[x, 0, z - 0.33], [x, 0.62, z - 0.33], [x, 0.62, z + 0.33], [x, 0, z + 0.33]];
        s > 0 ? q(w[0], w[1], w[2], w[3], 2) : q(w[3], w[2], w[1], w[0], 2);
      }
    /* its shadow: under it, and as far as the sun throws it */
    for (const k of [3, 4]) q([-0.86, 0, -2.2], [-0.86, 0, 2.2], [0.86, 0, 2.2], [0.86, 0, -2.2], k);
    const g = new THREE.InstancedBufferGeometry(),
      n = Ml.cars.length,
      A = new Float32Array(n * 4),
      B = new Float32Array(n * 3),
      P0 = ['#dfe1e0', '#dfe1e0', '#e9e9e6', '#0d0e10', '#0d0e10', '#8f9498', '#aab0b4', '#4c5156', '#7d1416', '#16305c', '#c9b98f', '#2f4a3a', '#5a3a26'].map(COL);
    Ml.cars.forEach((c, i) => {
      A.set(c.slice(0, 4), i * 4);
      const k = P0[((c[3] * 91) | 0) % P0.length];
      B.set([k.r, k.g, k.b], i * 3);
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('iA', (parkA = new THREE.InstancedBufferAttribute(A, 4)));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 3));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(V3(SX, GY, SZ), Math.hypot(Ml.U, Ml.V));
    const m = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 iA;attribute vec3 iB,color;uniform vec4 uMl;uniform vec3 uSun;varying vec3 vC;flat varying float vG;void main(){float c=cos(iA.z),s=sin(iA.z);vec3 p=position,n=normal;p.y*=.94+.3*step(.8,fract(iA.w*7.7));p.z*=.88+.2*fract(iA.w*3.3);vP=vec3(iA.x+c*p.x+s*p.z,4.+p.y,iA.y-s*p.x+c*p.z);vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vC=color.x>1.5?vec3(.02):iB;vG=color.x<.5?1.:0.;if(color.x>2.5){vG=2.;vC=vec3(.15);vP.y=4.12;if(color.x>3.5)vP.xz-=uSun.xz*min(1./max(uSun.y,.12),4.)*1.1;}gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
 float d=distance(iA.xy,uCam.xz);if(uMl.z>0.&&distance(iA.xy,uMl.xy)<uMl.z&&length(vec2(d,uCam.y-4.))<418.||d>5200.)gl_Position=vec4(2.,2.,2.,1.);if(iA.w<0.)gl_Position=vec4(2.,2.,2.,1.);}`,
        City.shaders.VCOM +
          `varying vec3 vC;flat varying float vG;void main(){if(vG>1.5){gl_FragColor=vec4(aerial(litv(vC*.75,vP,vec3(0.,1.,0.),.55,0.),uCam,vP),1.);return;}vec3 n=normalize(vN),V=normalize(vP-uCam),a=mix(vC,vec3(.02,.025,.03),vG);float sv=sunVis(vP,n);a*=1.-.9*burnt(vP);vec3 c=litv(a,vP,n,mix(.6,1.,smoothstep(4.,4.8,vP.y)),sv),R=reflect(V,n);float F=(.05+.6*pow(1.-max(dot(-V,n),0.),4.))*(1.+vG);c+=skyL(vec3(R.x,max(R.y,.02),R.z))*F*.6+uSunC*sv*pow(max(dot(R,uSun),0.),90.)*.9;c+=a*vec3(1.,.84,.62)*uNt*uNt*.28;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { po: -5, u: { uMl } },
      ),
    );
    City.group.add(m);
  };
  /* ---------- hooks into the way the landmarks are set up ---------- */
  const g0 = Vs.gardens;
  Vs.gardens = (out) => {
    g0(out);
    /* trees on the islands and along the edge */
    let i = 0;
    const tree = (u, v, h, r, c) => {
      const [x, z] = W(u, v);
      out.push([x, z, h * (0.85 + 0.3 * H2(i, 1, 4)), r, (c ? 2 : 0) + H2(i++, 2, 4)]);
    };
    for (let m = 0; m <= (Ml.V * 2) / BM; m++)
      for (let u = -Ml.U + 1.7; u < Ml.U; u += IS) {
        const v = V0 + m * BM + 2.4;
        if (m % 2 && away(u, v) > 22 && Math.abs(v) < Ml.V - 8 && !(Math.abs(u) < 15 && v < -70) && !(u > 145 && u < 167)) for (const e of [0, BM - 4.8]) if (Math.abs(v + e) < Ml.V - 8 && away(u, v + e) > 20) tree(u, v + e, 6.5, 2.5, H2(m, u | 0, 6) < 0.3);
      }
    for (const s of [-1, 1]) {
      for (let u = -Ml.U + 6; u < Ml.U; u += 13) if (!(Math.abs(u) < 14 && s < 0) && !(u > 143 && u < 169 && s > 0)) tree(u, s * (Ml.V - 1.6), 8, 3.1, 0);
      for (let v = -Ml.V + 12; v < Ml.V - 8; v += 13) tree(s * (Ml.U - 1.6), v, 8, 3.1, 0);
    }
  };
  const s0 = Vs.steel;
  Vs.steel = () => {
    s0();
    Ml.steel();
  };
  Ml.steel = () => {
    /* tall lamps over the bays: one mast, two heads */
    const o = new City.Solid();
    let k = 0;
    for (let m = 0; m <= (Ml.V * 2) / BM; m += 2)
      for (let u = -Ml.U + 1.7; u < Ml.U; u += IS) {
        const v = V0 + m * BM;
        if (away(u, v) < 17 || Math.abs(v) > Ml.V - 6 || (Math.abs(u) < 14 && v < -70) || (u > 145 && u < 167 && v > 90)) continue;
        const [x, z] = W(u, v);
        o.grp('mk' + k++);
        o.box(x, GY + 0.5, z, 0.7, 1, 0.7, SA, '#b9b4a8');
        o.beam(V3(x, GY + 1, z), V3(x, GY + 10.6, z), 0.17, '#4a4f53');
        for (const s of [-1, 1]) {
          const [a, b] = W(u, v + s * 1.5);
          o.beam(V3(x, GY + 10.4, z), V3(a, GY + 10.7, b), 0.1, '#4a4f53');
          o.box(a, GY + 10.7, b, 0.46, 0.14, 0.9, SA, '#d8d6cf');
        }
        Pl.LT(x, GY + 10.5, z, '#ffe2b4', 6, 1.7, 9);
      }
    /* the tall sign at the way in */
    const [x, z] = W(-15, -Ml.V + 8);
    o.grp('mks');
    for (const s of [-2.6, 2.6]) o.box(x + s * cA, GY + 8, z + s * sA, 0.6, 16, 0.6, SA, '#e8e4da');
    o.box(x, GY + 13.5, z, 7.4, 4.6, 0.8, SA, '#0f2f2a');
    o.box(x, GY + 9.6, z, 7.4, 2.2, 0.7, SA, '#9a2230');
    o.box(x, GY + 7.2, z, 7.4, 1.8, 0.7, SA, '#d9a441');
    St.reg(o.build('#ffdcb0', 0, 0.08), () => ({ kind: 'steel', towers: [{}] }));
  };
  /* ================= what flies out: the goods ================= */
  const rn = () => Math.random() - 0.5,
    PAL = ['#c8322c', '#1d3f7a', '#efeae0', '#17181b', '#d9a227', '#2f6b48', '#d98aa0', '#5b3d86', '#3c8fb5', '#e8e4da', '#8a4b2a', '#7f8b93', '#e06a2b', '#f3f1ec'],
    W3 = [1, 1, 1],
    DK = [0.1, 0.1, 0.11],
    /* every thing: how many at most, fall speed, how thick, how it comes to rest, its shape */
    GOODS = {
      /* a shirt, thrown on the wind */
      m_tee: [700, 7, 0.05, { flat: 1 }, (m) => {
          const P2 = (u, v) => [u, 0.05 * Math.sin(u * 9 + v * 5) + 0.05 * Math.cos(v * 11 - u * 4) + 0.03, v],
            Q2 = (u, v) => ((p) => [p[0], p[1] - 0.035, p[2]])(P2(u, v)),
            S = [
              [-0.12, 0.12, -0.36, -0.28],
              [-0.27, 0.27, -0.28, -0.05],
              [-0.26, 0.26, -0.05, 0.18],
              [-0.28, 0.28, 0.18, 0.4],
              [-0.52, -0.27, -0.24, -0.04],
              [0.27, 0.52, -0.24, -0.04],
            ];
          for (const [a, b, c, d] of S)
            for (let i = 0; i < 3; i++) {
              const u = mix(a, b, i / 3),
                v = mix(a, b, (i + 1) / 3),
                k = 0.8 + 0.2 * ((i + S.length) % 2);
              m.quad(P2(u, c), P2(u, d), P2(v, d), P2(v, c), mul(W3, k)).quad(Q2(v, c), Q2(v, d), Q2(u, d), Q2(u, c), mul(W3, k * 0.75));
            }
        }],
      /* trousers, a scarf: long cloth */
      m_leg: [380, 8, 0.05, { flat: 1 }, (m) => {
          for (const s of [-1, 1]) m.tube([[0.09 * s, 0.05, -0.45], [0.11 * s, 0.09, -0.15], [0.17 * s, 0.04, 0.2], [0.13 * s, 0.08, 0.55]], (u) => 0.1 - 0.035 * u, 5, mul(W3, s > 0 ? 1 : 0.86));
        }],
      m_shoe: [520, 26, 0.05, { base: 1 }, (m) => {
          const S = [[-0.14, 0.032, 0.085], [-0.1, 0.04, 0.1], [-0.03, 0.036, 0.088], [0.04, 0.042, 0.062], [0.1, 0.046, 0.048], [0.145, 0.03, 0.036]];
          for (let i = 0; i < S.length - 1; i++) {
            const [a, w, h] = S[i],
              [b, v, g] = S[i + 1];
            for (const s of [-1, 1]) {
              const A = [s * w, 0.022, a], B = [s * v, 0.022, b], C = [s * v * 0.6, g, b], D = [s * w * 0.6, h, a], E = [s * w * 1.12, 0, a], F = [s * v * 1.12, 0, b];
              s > 0 ? m.quad(A, D, C, B, mul(W3, 0.8)).quad(E, A, B, F, W3) : m.quad(B, C, D, A, mul(W3, 0.8)).quad(F, B, A, E, W3);
            }
            m.quad([-w * 0.6, h, a], [-v * 0.6, g, b], [v * 0.6, g, b], [w * 0.6, h, a], mul(W3, i < 2 ? 0.12 : 0.9));
          }
        }],
      /* a paper bag with its handles */
      m_bag: [420, 9, 0.02, { base: 1 }, (m) => {
          const q = (y, k) => [[-0.17 * k, y, -0.07 * k], [0.17 * k, y, -0.07 * k], [0.17 * k, y, 0.07 * k], [-0.17 * k, y, 0.07 * k]],
            A = q(0, 1), B = q(0.38, 1.12);
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            m.quad(A[j], A[i], B[i], B[j], mul(W3, i % 2 ? 0.8 : 1));
          }
          m.quad(A[0], A[1], A[2], A[3], mul(W3, 0.7));
          m.bx(0, 0.2, 0.077, 0.16, 0.1, 0.006, DK);
          for (const s of [-1, 1]) m.tube([[-0.08, 0.37, 0.075 * s], [-0.06, 0.5, 0.08 * s], [0.06, 0.5, 0.08 * s], [0.08, 0.37, 0.075 * s]], 0.007, 3, DK, !1);
        }],
      /* a carton burst open, its flaps out */
      m_box: [420, 16, 0.02, { base: 1 }, (m) => {
          const K2 = [0.75, 0.62, 0.45], w = 0.17, d = 0.12, h = 0.12,
            A = [[-w, 0, -d], [w, 0, -d], [w * 1.05, 0, d], [-w, 0, d * 1.05]];
          for (let i = 0; i < 4; i++) {
            const a = A[i], b = A[(i + 1) % 4], u = (p, y, k) => [p[0] * k, y, p[2] * k], o = 1.55 + 0.2 * (i % 3), y2 = h + [0.05, -0.06, 0.09, -0.02][i];
            m.quad(b, a, u(a, h, 1.02), u(b, h, 1.02), W3).quad(a, b, u(b, h, 1), u(a, h, 1), K2).quad(u(b, h, 1.02), u(a, h, 1.02), u(a, y2, o), u(b, y2, o), mul(W3, 0.85));
          }
          m.quad(A[3], A[2], A[1], A[0], K2);
        }],
      m_bot: [420, 30, 0.04, { base: 1 }, (m) => m.lathe(0, 0, [[0.034, 0], [0.036, 0.13], [0.03, 0.17], [0.013, 0.2], [0.013, 0.235]], 8, (i) => (i === 1 ? [0.95, 0.95, 0.95] : i > 2 ? DK : mul(W3, 0.9)))],
      m_hang: [260, 14, 0.02, { flat: 1 }, (m) => {
          m.tube([[-0.22, 0, 0.1], [0, 0, -0.03], [0.22, 0, 0.1], [-0.22, 0, 0.1]], 0.008, 4, W3);
          m.tube([[0, 0, -0.03], [0, 0, -0.09], [0.03, 0, -0.13], [0, 0, -0.16]], 0.005, 3, [0.6, 0.6, 0.62]);
        }],
      /* a tile of the hung ceiling, broken */
      m_tile: [620, 11, 0.02, { flat: 1 }, (m) => {
          const L = [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.06], [0.19, 0.02], [0.13, 0.17], [0.02, 0.12], [-0.04, 0.29], [-0.3, 0.3]],
            T = L.map((a) => [a[0], 0.018, a[1]]), B = L.map((a) => [a[0], 0, a[1]]);
          m.poly([...T].reverse(), W3, UP).poly(B, [0.78, 0.76, 0.7], [0, -1, 0]);
          for (let k = 0; k < 8; k++) m.quad(T[k], T[(k + 1) % 8], B[(k + 1) % 8], B[k], [0.7, 0.68, 0.62]);
        }],
      /* a shell chair on four legs */
      m_chr: [340, 24, 0.02, { base: 1 }, (m) => {
          const G2 = [[0.2, 0.46], [0.02, 0.43], [-0.15, 0.45], [-0.21, 0.56], [-0.24, 0.8]];
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
              const p = (i, j) => [(j / 1.5 - 1) * 0.22, G2[i][1] + 0.045 * (j / 1.5 - 1) ** 2, G2[i][0]],
                a = p(i, j), b = p(i, j + 1), c = p(i + 1, j + 1), d = p(i + 1, j);
              m.quad(a, b, c, d, W3).quad(d, c, b, a, mul(W3, 0.7));
            }
          for (const a of [-1, 1]) for (const b of [-1, 1]) m.tube([[a * 0.15, 0.44, b * 0.13], [a * 0.21, 0, b * 0.2]], 0.012, 4, [0.55, 0.56, 0.58], !1);
        }],
      m_tray: [260, 14, 0.02, { flat: 1 }, (m) => {
          m.bx(0, 0.008, 0, 0.42, 0.012, 0.3, W3);
          for (const s of [-1, 1]) m.bx(0.205 * s, 0.02, 0, 0.012, 0.024, 0.3, W3).bx(0, 0.02, 0.145 * s, 0.42, 0.024, 0.012, W3);
          m.lathe(0.1, 0.05, [[0.03, 0.015], [0.042, 0.12], [0.044, 0.125]], 8, [0.92, 0.9, 0.86]);
          m.lathe(-0.08, -0.02, [[0.05, 0.015], [0.09, 0.05]], 9, [0.9, 0.88, 0.8]);
        }],
      /* a strip light with its tubes */
      m_lum: [240, 24, 0.03, { flat: 1 }, (m) => {
          m.bx(0, 0.05, 0, 0.2, 0.05, 1.2, [0.8, 0.8, 0.78]);
          for (const s of [-1, 1]) m.tube([[0.05 * s, 0.015, -0.57], [0.05 * s, 0.015, 0.57]], 0.014, 5, [1.0, 0.98, 0.9]);
          m.tube([[0, 0.07, 0.4], [0.06, 0.12, 0.6], [0.02, 0.08, 0.85]], 0.007, 3, DK, !1);
        }],
      /* half a mannequin */
      m_man: [160, 32, 0.16, {}, (m) => {
          m.lathe(0, 0, [[0.13, -0.32], [0.11, -0.12], [0.18, 0.16], [0.06, 0.28], [0.045, 0.32], [0.1, 0.44], [0.08, 0.58], [0.01, 0.62]], 9, W3);
          m.tube([[0.17, 0.2, 0], [0.32, 0.02, 0.08], [0.5, 0.06, 0.2]], (u) => 0.045 - 0.02 * u, 5, W3);
          m.tube([[-0.17, 0.2, 0], [-0.24, 0.02, 0]], 0.045, 5, W3);
        }],
    };
  let PC = null;
  const goods = () => {
    PC = PAL.map(COL);
    for (const k in GOODS) {
      const [n, vt, r, o, f] = GOODS[k],
        m = new Mesh('cloth');
      f(m);
      const e = m.end(),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(e.p, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(e.n, 3));
      g.setAttribute('color', new THREE.BufferAttribute(e.c, 3));
      Sh.reg(k, g, Of.mt, Math.ceil(n * (G.level > 1 ? 1.4 : G.level ? 1 : 0.3)), { vt, r, ...o });
    }
  };
  /* what each piece of the house gives off when it goes: [thing, how many, chance of each] */
  const LOOT = {
    rack: [['m_tee', 5], ['m_leg', 3], ['m_hang', 2]],
    shelf: [['m_shoe', 3], ['m_box', 3], ['m_tee', 2], ['m_bag', 1], ['m_bot', 1]],
    counter: [['m_bag', 4], ['m_box', 1], ['paper', 6]],
    display: [['m_shoe', 3], ['m_box', 2], ['m_bag', 2]],
    stand: [['m_bag', 5], ['m_bot', 6], ['m_tee', 5]],
    cosmetics: [['m_bot', 9], ['m_bag', 3], ['m_box', 3]],
    bed: [['cush', 3], ['m_tee', 3]],
    tables: [['m_chr', 4], ['m_tray', 2], ['paper', 3]],
    'food counter': [['m_tray', 6], ['m_bot', 4], ['paper', 6]],
    kitchen: [['m_tray', 3], ['m_bot', 5]],
    mannequin: [['m_man', 1], ['m_tee', 1]],
    seats: [['m_chr', 8]],
    'popcorn bar': [['m_box', 8], ['m_bag', 8]],
    roof: [['m_tile', 7], ['m_lum', 1]],
    'cinema roof': [['m_tile', 7], ['m_lum', 1]],
    'upper walk': [['m_tile', 8], ['m_lum', 2], ['m_bag', 1]],
    'shop floor': [['m_tile', 9], ['m_lum', 2]],
    'store floor': [['m_tile', 10], ['m_lum', 3]],
    'store wall': [['m_man', 1], ['m_tee', 2]],
    'shop window': [['m_man', 0.4], ['paper', 1]],
    directory: [['paper', 9]],
  };
  /* called by burst.js for a piece that goes to chunks. Every piece gives its things once */
  const DONE = new Map();
  Ml.spill = (o, i, X, Y, Z, a, b, c, d, ux, uy, uz, sp) => {
    const K = o.K,
      LT = LOOT[K.nm[i]];
    if (!LT || !PC) return;
    let f = DONE.get(o);
    if (!f) DONE.set(o, (f = new Uint8Array(K.n)));
    if (f[i]) return;
    f[i] = 1;
    const lim = Sh.live > Bd.shm * 0.8 ? 0.25 : 1,
      q = i * 3,
      /* the piece's middle, turned with it */
      cx2 = K.c[q],
      cy = K.c[q + 1],
      cz = K.c[q + 2],
      tx = 2 * (b * cz - c * cy),
      ty = 2 * (c * cx2 - a * cz),
      tz = 2 * (a * cy - b * cx2),
      x = X + cx2 + d * tx + b * tz - c * ty,
      y = Y + cy + d * ty + c * tx - a * tz,
      z = Z + cz + d * tz + a * ty - b * tx,
      up = 2 + Math.min(16, sp * 0.13),
      side = 2 + Math.min(15, sp * 0.16);
    for (const [k, n0] of LT) {
      const n = Math.floor(n0 * lim + Math.random());
      for (let e = 0; e < n; e++) {
        const t = 0.06 + 0.5 * Math.random() ** 1.7,
          px = x + rn() * K.h[q] * 1.7,
          py = y + rn() * K.h[q + 1] * 1.7,
          pz = z + rn() * K.h[q + 2] * 1.7;
        /* born on whatever is under it -- mall floor, rubble heap, street --
           not under it: loot from a buried or upper piece used to spawn below
           the heap/floor and pop up through it when the shards step landed it.
           The upper floor only counts for a piece that is itself up there and
           a spawn just under that floor inside the footprint, so ground loot
           is never lifted upstairs. Outside, floor and heap are both GY and
           this is the old GY + 0.3 clamp unchanged. */
        let sup = GY;
        const fl = Sh.floor(px, pz);
        if (fl > sup) sup = fl;
        const pl = Bd.pile(px, pz);
        if (pl > sup) sup = pl;
        if (y > GY + F2 - 1 && py > GY + F2 - 2.5 && py < GY + F2 + 0.3) {
          const [u, v] = L(px, pz);
          for (const r of FP)
            if (u > r[0] && u < r[1] && v > r[2] && v < r[3]) {
              if (GY + F2 > sup) sup = GY + F2;
              break;
            }
        }
        Sh.add(
          k,
          { x: px, y: Math.max(py, sup + 0.3), z: pz },
          { x: ux * sp * t + rn() * side * 2, y: uy * sp * t + (Math.random() * 1.1 - 0.12) * up, z: uz * sp * t + rn() * side * 2 },
          { s: 0.9 + 0.35 * Math.random(), w: 10, c: k === 'm_tile' || k === 'm_lum' ? undefined : k === 'm_man' ? PC[Math.random() < 0.7 ? 2 : 3] : PC[(Math.random() * PC.length) | 0] },
        );
      }
    }
  };
  /* an aircraft goes in: its wings and engines cut their own ways beside the hull, the glass bursts outwards ahead of the noise, and the
     roofs over its way are thrown up in pieces */
  const WV = [],
    hitP = V3();
  let wt = -1;
  Ml.burst = (o, p, v) => {
    const sp = v.length(),
      hl = Math.hypot(v.x, v.z);
    if (sp < 40) return;
    hitP.copy(p);
    const dx = hl > 1 ? v.x / hl : 0,
      dz = hl > 1 ? v.z / hl : 0;
    for (const e of [-1, 1])
      for (const [w, r, M] of [
        [10.5, 3.1, 7e4],
        [20, 2.5, 3e4],
      ])
        Br.bore(o, V3(p.x - dz * e * w - dx * w * 0.6, p.y - 0.6, p.z + dx * e * w - dz * w * 0.6), v, r, M);
    WV.length = 0;
    wt = 0;
    const far = 60 + sp * 0.45;
    for (const q of Br.L) {
      if (q.K.o.burst !== Ml.burst || q.air || Math.hypot(q.cx - p.x, q.cz - p.z) > q.cr + far) continue;
      const K = q.K,
        c = Math.cos(SA),
        s = Math.sin(SA);
      for (let i = 0; i < K.n; i++) {
        if (q.st[i]) continue;
        const x = q.x + c * K.c[i * 3] - s * K.c[i * 3 + 2],
          y = q.y + K.c[i * 3 + 1],
          z = q.z + s * K.c[i * 3] + c * K.c[i * 3 + 2],
          /* how far beside its way, and how far along */
          al = (x - p.x) * dx + (z - p.z) * dz,
          at = clamp(al, 0, 34),
          d = Math.hypot(x - p.x - dx * at, z - p.z - dz * at),
          nm = K.nm[i],
          t = at / sp + d / 190 + Math.random() * 0.09;
        let k = 0;
        if (K.kd[i] === 7) k = Math.random() < clamp(1.25 - d / far, 0, 1) ? 1 : 0;
        else if (y > GY + 7 && (nm === 'roof' || nm === 'cinema roof' || nm === 'saw roof' || nm === 'arch' || nm === 'air handler' || nm === 'banner' || nm === 'kerb' || nm === 'dome rib' || nm === 'shop sign'))
          k = Math.random() < clamp(1.7 - d / 17, 0, 1) ? (Math.random() < 0.62 && nm !== 'air handler' ? 2 : 3) : 0;
        else if (d < 24 && y > p.y - 15 && (LOOT[nm] || nm === 'partition' || nm === 'facade') && !K.fix[i]) k = Math.random() < clamp(1.35 - d / 17, 0, 1) * (LOOT[nm] ? 0.9 : 0.55) ? (Math.random() < 0.75 ? 2 : 3) : 0;
        if (k) WV.push([t, q, i, k, x, y, z, d, dx, dz, sp]);
      }
    }
    WV.sort((a, b) => b[0] - a[0]);
  };
  const wave = (dt) => {
    if (!WV.length || !(dt > 0)) return;
    wt += dt;
    for (let n = 0; n < (G.level > 1 ? 70 : 44) && WV.length && WV.at(-1)[0] < wt; n++) {
      const [, q, i, k, , , , d, dx, dz, sp] = WV.pop(),
        K = q.K,
        /* away from the way it took, and up */
        near = clamp(1.2 - d / 40, 0.12, 1);
      const x = K.c[i * 3],
        z = K.c[i * 3 + 2],
        X = q.x + Math.cos(SA) * x - Math.sin(SA) * z - hitP.x,
        Z = q.z + Math.sin(SA) * x + Math.cos(SA) * z - hitP.z,
        l = Math.hypot(X, Z) || 1;
      let ux = (X / l) * 0.6 + dx * 0.4 * near,
        uz = (Z / l) * 0.6 + dz * 0.4 * near;
      const uy = k === 1 ? 0.55 : 0.8,
        w = 1 / Math.hypot(ux, uy, uz);
      ux *= w;
      uz *= w;
      if (k === 1) Br.shatter(q, i, ux, uy * w, uz, 7 + sp * 0.33 * near, G.level > 1 ? 46 : 26, 0.75, 0.55);
      else if (k === 2) Br.shatter(q, i, ux, uy * w, uz, 9 + sp * 0.42 * near, G.level > 1 ? 80 : 52, 0.7, 0.85);
      else {
        const e = 5 + sp * 0.15 * near * (0.6 + 0.8 * Math.random());
        Br.fling(q, i, ux * e, uy * w * e * 1.2, uz * e, 3);
      }
    }
  };
  /* once the city stands */
  Ml.place = () => {
    park();
    goods();
    const s1 = Br.step,
      r1 = Br.reset;
    Br.step = (dt) => {
      wave(dt);
      s1(dt);
    };
    Br.reset = () => {
      r1();
      WV.length = 0;
      DONE.clear();
    };
    /* its floors lie a hand above the street */
    const f0 = Sh.floor;
    Sh.floor = (x, z) => {
      const g = f0(x, z);
      if (g !== GY || Math.abs(x - SX) > 330 || Math.abs(z - SZ) > 200) return g;
      const [u, v] = L(x, z);
      for (const r of FP) if (u > r[0] && u < r[1] && v > r[2] && v < r[3]) return GY + F1;
      return g;
    };
    const P = [],
      U = [],
      I = [],
      quad = (u0, u1, v0, v1, y) => {
        const o = P.length / 3;
        for (const [u, v] of [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ]) {
          const [x, z] = W(u, v);
          P.push(x, GY + y, z);
          U.push(u, v);
        }
        I.push(o, o + 2, o + 1, o, o + 3, o + 2);
      };
    quad(-Ml.U, Ml.U, -Ml.V, Ml.V, 0.07);
    /* the ways out end where the avenue begins */
    const pl = City.plan(24, 32);
    for (const [a, b, c, d] of WAYS) {
      const s = d < 0 ? -1 : 1,
        v0 = s * Ml.V;
      let v = v0;
      if (pl)
        for (; Math.abs(v) < 640; v += s * 2) {
          const [x, z] = W((a + b) / 2, v);
          if (pl.edge(x - pl.X, z - pl.Z) < 12.2) break;
        }
      quad(a, b, Math.min(v0, v), Math.max(v0, v), 0.075);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    const m = new THREE.Mesh(g, G.mat(gvs, gfs, { side: THREE.DoubleSide, po: -3, still: 1, u: { uFp: { value: FP.map((r) => V4(...r)) } } }));
    m.frustumCulled = !1;
    m.renderOrder = 2;
    City.group.add(m);
    Ml.ground = m;
    /* and what lies under its floors */
    P.length = U.length = I.length = 0;
    for (const r of FP) quad(...r, 0.045);
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g2.setIndex(I);
    const m2 = new THREE.Mesh(g2, G.mat(gvs, gfs, { side: THREE.DoubleSide, still: 1, d: { UNDER: 1 }, u: { uFp: m.material.uniforms.uFp } }));
    m2.renderOrder = 2;
    City.group.add(m2);
    farCars();
    /* palms along the way in and before the doors */
    const L2 = [];
    for (let v = -Ml.V + 8; v < -92; v += 12.5) {
      L2.push([0, v]);
      for (const s of [-1, 1]) L2.push([s * 12.2, v + 6]);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L2.push([s * (20 + i * 8), -68 - (i % 2) * 2], [s * 222, -30 + i * 20]);
    Ax.palms?.(L2.map(([u, v]) => W(u, v)));
  };
}
