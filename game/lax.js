/* The airport, modelled on Los Angeles: two very long runways, the terminals between them, taxiways, aprons, roads, and all
   that stands and moves there. It has axes of its own: a metres along 34, b metres to the right of it; a = 0 is abeam the
   beginning of 34L, b = 0 half way between the two long runways. */
const Ax = { stand: [], hold: {}, exits: [], taxi: {}, names: {}, word: 'LAX' };
{
  const R34R = Pl.RW[0],
    R34L = Pl.RW[1],
    ux = R34R.ux,
    uz = R34R.uz,
    rx = -uz,
    rz = ux,
    HB = ((R34R.a[0] - R34L.a[0]) * rx + (R34R.a[1] - R34L.a[1]) * rz) / 2,
    OX = R34L.a[0] + rx * HB,
    OZ = R34L.a[1] + rz * HB,
    ANG = Math.atan2(uz, ux);
  const W = (Ax.W = (a, b) => [OX + ux * a + rx * b, OZ + uz * a + rz * b]),
    LC = (Ax.L = (x, z) => [(x - OX) * ux + (z - OZ) * uz, (x - OX) * rx + (z - OZ) * rz]);
  Ax.ang = ANG;
  /* ================= land: the runways grew by a kilometre, so the islands had to ================= */
  const ISL = [
    [3100, 540, 3100, 1036, 3860, 1036, 3965, 940, 3965, 700, 3830, 540],
    [3200, -1130, 4330, -1130, 4560, -1040, 4560, -610, 3350, -610],
  ];
  const inRing = (r, x, z) => {
    let c = !1;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    return c;
  };
  /* called while the city loads, before anything is built on the map: d the outlines, m the land classes, N its width */
  Ax.land = (d, m, N) => {
    const world = (r) => {
        const o = [];
        for (let i = 0; i < r.length; i += 2) o.push(...W(r[i], r[i + 1]));
        return o;
      },
      fill = (r) => {
        let x0 = 1e9,
          x1 = -1e9,
          z0 = 1e9,
          z1 = -1e9;
        for (let i = 0; i < r.length; i += 2) {
          x0 = Math.min(x0, r[i]);
          x1 = Math.max(x1, r[i]);
          z0 = Math.min(z0, r[i + 1]);
          z1 = Math.max(z1, r[i + 1]);
        }
        const k = HS / N,
          f = (v) => clamp(Math.floor((v - HX) / k), 0, N - 1);
        for (let j = f(z0); j <= f(z1); j++)
          for (let i = f(x0); i <= f(x1); i++)
            if (inRing(r, HX + (i + 0.5) * k, HX + (j + 0.5) * k)) m[j * N + i] = 3;
      };
    /* the island off the far end of 34L belongs to the field now: nothing tall may stand there */
    const [kx, kz] = W(4300, -760),
      kei = d.land.find((g) => inRing(g[0], kx, kz));
    if (kei) {
      fill(kei[0]);
      d.airport.push(kei);
    }
    for (const r of ISL) {
      const w = world(r);
      fill(w);
      d.land.push([w]);
      d.airport.push([w]);
    }
    /* a clear lane for the approach lights where 16L comes in over the next island */
    for (let a = 4240; a < 4560; a += 50) City.keep.push([...W(a, HB), 46]);
  };
  /* ================= the drawing: everything paved or painted, twelve numbers each, sorted into cells for the shader ================= */
  const Q = [],
    K = { tx: 0, ap: 1, ln: 2, rd: 3, hd: 4, tt: 5, st: 6, pk: 7, ht: 8, lp: 9, pt: 10, sh: 11 },
    P2 = Math.PI / 2;
  const seg = (k, a0, b0, a1, b1, hw, c = [], s0 = 0) => {
    const l = Math.hypot(a1 - a0, b1 - b0) || 1;
    Q.push([a0, b0, (a1 - a0) / l, (b1 - b0) / l, l, hw, K[k], s0, c[0] || 0, c[1] || 0, c[2] || 0, c[3] || 0]);
    return Q.length - 1;
  };
  /* sg 1: turns right. am: direction from the centre to the middle of the arc */
  const arc = (k, ca, cb, R, am, L, sg, hw, c = []) => {
    Q.push([ca, cb, Math.cos(am), Math.sin(am), L, hw, K[k] + 50, sg * R, c[0] || 0, c[1] || 0, c[2] || 0, c[3] || 0]);
    return Q.length - 1;
  };
  /* a line through corner points, its corners rounded: straight pieces and arcs. R: one radius or one for each corner */
  const lane = (Ax.lane = (p, R = 50) => {
    const o = [];
    let q = p[0];
    for (let i = 1; i < p.length; i++) {
      let e = p[i],
        nx = null;
      if (i < p.length - 1) {
        const r = Array.isArray(R) ? R[i - 1] : R,
          l0 = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]),
          l1 = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]),
          d0 = [(p[i][0] - p[i - 1][0]) / l0, (p[i][1] - p[i - 1][1]) / l0],
          d1 = [(p[i + 1][0] - p[i][0]) / l1, (p[i + 1][1] - p[i][1]) / l1],
          cr = d0[0] * d1[1] - d0[1] * d1[0],
          an = Math.atan2(cr, d0[0] * d1[0] + d0[1] * d1[1]);
        if (Math.abs(an) > 0.01) {
          const t = Math.min(r * Math.tan(Math.abs(an) / 2), l0 * 0.98, l1 * 0.98),
            rr = t / Math.tan(Math.abs(an) / 2),
            sg = Math.sign(an);
          e = [p[i][0] - d0[0] * t, p[i][1] - d0[1] * t];
          const ca = e[0] - d0[1] * rr * sg,
            cb = e[1] + d0[0] * rr * sg,
            a0 = Math.atan2(e[1] - cb, e[0] - ca);
          nx = { arc: 1, ca, cb, R: rr, am: a0 + an / 2, a0, L: Math.abs(an) * rr, sg };
          const n1 = [p[i][0] + d1[0] * t, p[i][1] + d1[1] * t];
          nx.e = n1;
        }
      }
      const L = Math.hypot(e[0] - q[0], e[1] - q[1]);
      if (L > 0.05) o.push({ a0: q[0], b0: q[1], a1: e[0], b1: e[1], L });
      if (nx) o.push(nx);
      q = nx ? nx.e : e;
    }
    return o;
  });
  const draw = (k, L, hw, c) => {
    for (const g of L)
      if (g.arc) arc(k, g.ca, g.cb, g.R, g.am, g.L, g.sg, hw, c);
      else seg(k, g.a0, g.b0, g.a1, g.b1, hw, c);
  };
  /* the same line as points every few metres: x, z, heading, distance so far */
  const walk = (Ax.walk = (p, R = 50, step = 5) => {
    const o = [];
    let s = 0;
    const put = (a, b) => {
      const n = o.length;
      if (n) {
        const d = Math.hypot(a - o[n - 1][0], b - o[n - 1][1]);
        if (d < 0.05) return;
        s += d;
      }
      o.push([a, b, s]);
    };
    for (const g of lane(p, R)) {
      const n = Math.max(1, Math.ceil(g.L / (g.arc ? step : step * 4)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        if (g.arc) {
          const q = g.a0 + (g.sg * g.L * t) / g.R;
          put(g.ca + Math.cos(q) * g.R, g.cb + Math.sin(q) * g.R);
        } else put(mix(g.a0, g.a1, t), mix(g.b0, g.b1, t));
      }
    }
    const X = new Float32Array(o.length * 3);
    o.forEach((q, i) => {
      const w = W(q[0], q[1]);
      X[i * 3] = w[0];
      X[i * 3 + 1] = w[1];
      X[i * 3 + 2] = q[2];
    });
    return { X, n: o.length, L: s, ab: o };
  });
  /* ================= plan ================= */
  const HW = 15,
    TE = 669,
    TD = 574, /* parallels beside 34R */
    TB = -669,
    TC = -574, /* beside 34L */
    TA = -1029, /* the far side of 34L: cargo */
    A0 = LC(...R34R.a)[0],
    A1 = A0 + R34R.L,
    L1 = R34L.L,
    XR = Pl.RW[2],
    X0 = LC(...XR.a),
    X1 = LC(...XR.b),
    xl = Math.hypot(X1[0] - X0[0], X1[1] - X0[1]),
    xa = (X1[0] - X0[0]) / xl,
    xb = (X1[1] - X0[1]) / xl,
    YR = Pl.RW[3],
    Y0 = LC(...YR.a),
    Y1 = LC(...YR.b),
    yl = Math.hypot(Y1[0] - Y0[0], Y1[1] - Y0[1]),
    ya = (Y1[0] - Y0[0]) / yl,
    yb = (Y1[1] - Y0[1]) / yl;
  /* piers: name, side, where; the alleys between them have a taxilane down the middle */
  const PIER = (Ax.PIER = [
      ['1', 1, 560],
      ['2', 1, 840],
      ['3', 1, 1120],
      ['7', -1, 470],
      ['6', -1, 730],
      ['5', -1, 990],
      ['4', -1, 1250],
    ]),
    ALLEY = [
      [1, 400],
      [1, 700],
      [1, 980],
      [1, 1290],
      [1, 1420],
      [-1, 330],
      [-1, 600],
      [-1, 860],
      [-1, 1120],
      [-1, 1420],
    ],
    BI = [1590, 1640, 430], /* the international concourse: a from, a to, half length */
    MS = [1964, 2006, 430]; /* the midfield concourse */
  Ax.BI = BI;
  Ax.MS = MS;
  const ways = (Ax.ways = {});
  const tw = (n, p, R, c) => {
    draw('tx', lane(p, R), HW, c);
    (ways[n] ??= []).push({ p, R });
  };
  /* quarter circles where two taxiways cross: q lists the corners as signs of a and b */
  const J = (a, b, q, R = 50, c) => {
    for (const [s, t] of q) draw('tx', lane([[a + s * (R + 1), b], [a, b], [a, b + t * (R + 1)]], R), 13.5, c);
  };
  const PP = [1, 1],
    PM = [1, -1],
    MP = [-1, 1],
    MM = [-1, -1],
    X4 = [PP, PM, MP, MM];
  /* a holding point: the stopping line across a taxiway, the enhanced centre line that announces it, the red runway name and the
     letter of the taxiway beside it. (a, b) the line, (da, db) the way to the runway */
  const HOLDS = (Ax.holds = []);
  const text = [], /* [string, big] -> rectangle in the atlas, filled in below */
    txt = (s, a, b, da, db, h, col, big = 0, wk = 1) => {
      text.push({ s, a, b, da, db, h, col, big, wk });
    };
  const hold = (n, a, b, da, db, rw, r) => {
    seg('hd', a - da * 48, b - db * 48, a + da * 4, b + db * 4, HW);
    /* right of the line: the letter; left: the runway, white on red */
    txt(rw, a - da * 6.2 + db * 7.9, b - db * 6.2 - da * 7.9, da, db, 2.9, 3);
    txt(n, a - da * 6.5 - db * 7.6, b - db * 6.5 + da * 7.6, da, db, 3.7, 4);
    HOLDS.push({ n, a, b, da, db, rw, r });
  };
  const N34 = '34R-16L',
    N4L = '34L-16R',
    N04 = '4-22',
    N05 = '5-23';
  /* taxiways that run with the runways */
  const D1 = 3300;
  tw('E', [[A0 + 18, TE], [A1 - 18, TE]]);
  tw('D', [[A0 + 18, TD], [D1, TD]]);
  tw('B', [[18, TB], [L1 - 18, TB]]);
  tw('C', [[18, TC], [3230, TC], [3400, TB], [3560, TB]], 150);
  tw('A', [[18, TA], [2782, TA]]);
  /* ends of the runways: two ways in at each, so that they can queue side by side */
  const ent = (n, a, b, t, r, rw, far) => {
    /* n name, a where, b runway, t the taxiways it joins (nearest first), far: 1 at the end with small a */
    const s = Math.sign(b - t[0]),
      f = far ? 1 : -1;
    tw(n, [[a, b], [a, t.at(-1)]]);
    draw('tx', lane([[a, b - s * 71], [a, b], [a + f * 71, b]], 70), 13.5, [1]);
    if (t[0] !== TA) for (const q of t) J(a, q, q === t.at(-1) ? [[f, s]] : [[f, s], [f, -s]]);
    else J(a, t[0], [[f, s]]);
    hold(n, a, b - s * 95, 0, s, rw, r);
  };
  ent('E1', A0 + 18, HB, [TE, TD], 0, N34, 1);
  ent('E2', A0 + 150, HB, [TE, TD], 0, N34, 1);
  ent('E9', A1 - 150, HB, [TE], 0, N34, 0);
  ent('E10', A1 - 18, HB, [TE], 0, N34, 0);
  ent('B1', 18, -HB, [TB, TC], 1, N4L, 1);
  ent('B2', 150, -HB, [TB, TC], 1, N4L, 1);
  ent('B9', L1 - 150, -HB, [TB], 1, N4L, 0);
  ent('B10', L1 - 18, -HB, [TB], 1, N4L, 0);
  ent('A1', 18, -HB, [TA], 1, N4L, 1);
  ent('A2', 150, -HB, [TA], 1, N4L, 1);
  /* the corners where the outer parallels begin */
  /* exits at speed: they leave the runway at thirty degrees */
  const T30 = 180 / Math.tan(30 * DEG),
    ret = (n, a, f, b, t, r, rw) => {
      const s = Math.sign(b - t),
        p = [[a - f * 161, b], [a, b], [a + f * T30, t], [a + f * (T30 + 81), t]],
        R = [600, 300];
      draw('tx', lane(p, R), HW, [1]);
      (ways[n] ??= []).push({ p, R });
      const h = a + (f * 95) / Math.tan(30 * DEG),
        c = Math.cos(30 * DEG);
      hold(n, h, b - s * 95, -f * c, s * 0.5, rw, r);
      Ax.exits.push({ n, r, f, a, b, p, R });
    };
  ret('E3', 1000, 1, HB, TE, 0, N34);
  ret('E4', 1500, -1, HB, TE, 0, N34);
  ret('E5', 1600, 1, HB, TE, 0, N34);
  ret('E6', 2100, -1, HB, TE, 0, N34);
  ret('E7', 2200, 1, HB, TE, 0, N34);
  ret('E8', 2700, -1, HB, TE, 0, N34);
  ret('B3', 1450, 1, -HB, TB, 1, N4L);
  ret('B4', 1400, -1, -HB, TB, 1, N4L);
  ret('B5', 2050, 1, -HB, TB, 1, N4L);
  ret('B6', 2000, -1, -HB, TB, 1, N4L);
  ret('B7', 2600, -1, -HB, TB, 1, N4L);
  ret('B8', 3150, 1, -HB, TB, 1, N4L);
  ret('A3', 1650, -1, -HB, TA, 1, N4L);
  ret('A4', 1750, 1, -HB, TA, 1, N4L);
  /* across the field, and between the pairs of parallels */
  for (const [n, a] of [
    ['R', 1762],
    ['P', 1842],
    ['S', 2130],
    ['T', 2225],
  ]) {
    tw(n, [[a, TB], [a, TE]]);
    const l = n === 'R' || n === 'S' ? [MP, MM] : [PP, PM];
    J(a, TD, l.concat([[-l[0][0], 1]]), 45);
    J(a, TC, l.concat([[-l[0][0], -1]]), 45);
    J(a, TE, [[l[0][0], -1], [-l[0][0], -1]], 45);
    J(a, TB, [[l[0][0], 1], [-l[0][0], 1]], 45);
  }
  for (const [a, s] of [
    [400, 1],
    [1290, 1],
    [2640, 1],
    [330, -1],
    [1120, -1],
    [2640, -1],
  ]) {
    const p = s > 0 ? TD : TC,
      q = s > 0 ? TE : TB;
    tw(a > 2000 ? 'U' : s > 0 ? 'E' : 'B', [[a, p], [a, q]]);
    J(a, p, [[1, s], [-1, s]], 45);
    J(a, q, [[1, -s], [-1, -s]], 45);
  }
  /* the crosswind runways */
  const T22 = [X1[0] - xa * 18, X1[1] - xb * 18],
    T04 = [X0[0] + xa * 18, X0[1] + xb * 18],
    F0 = [T04[0] - xb * 150, T04[1] + xa * 150],
    G0 = [T22[0] + xb * -150, T22[1] + xa * 150],
    T05 = [Y0[0] + ya * 18, Y0[1] + yb * 18],
    H0 = [T05[0] + yb * 180, T05[1] - ya * 180];
  tw('G', [T22, G0, [G0[0], TD]], 55);
  J(G0[0], TD, [MM], 50);
  hold('G', T22[0] - xb * 95, T22[1] + xa * 95, xb, -xa, N04, 2);
  tw('F', [[2560, TA], [2617, TA], F0, T04], [60, 50]);
  hold('F', T04[0] - xb * 95, T04[1] + xa * 95, xb, -xa, N04, 2);
  hold('A5', 2782 - 95 / xb, TA, 1, 0, N04, 2);
  for (const [b, n] of [
    [TB, 'B'],
    [TC, 'C'],
  ]) {
    const a = X0[0] + ((b - X0[1]) / xb) * xa;
    for (const f of [-1, 1]) hold(n, a + (f * 95) / xb, b, -f, 0, N04, 2);
  }
  const HP = [[A0 + 18, TD], [-800, TD], [-1080, 350], [H0[0] + (ya / yb) * (350 - H0[1]), 350], H0, T05],
    HR = [90, 90, 70, 60];
  tw('H', HP, HR);
  hold('H', T05[0] + yb * 95, T05[1] - ya * 95, -yb, ya, N05, 3);
  /* aprons */
  const ap = (a0, a1, b0, b1, c) => seg('ap', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, Math.abs(b1 - b0) / 2, c);
  ap(300, BI[0] + 4, 208, TD - 12);
  ap(170, BI[0] + 4, TC + 12, -208);
  ap(BI[0] - 4, 2100, TC + 12, TD - 12);
  ap(2255, 2420, -520, 40); /* hangars */
  ap(2416, 2545, -508, -142);
  ap(240, 1960, TA - 140, TA - 14); /* cargo */
  ap(2030, 2170, TA - 74, TA - 12, [1]); /* fire station */
  /* yellow lines into the alleys, bent into the parallel taxiway both ways */
  const ln = (p, R, c) => draw('ln', lane(p, R), 0.15, c);
  for (const [s, a] of ALLEY) {
    const t = s > 0 ? TD : TC;
    for (const f of [-1, 1]) ln([[a + f * 56, t], [a, t], [a, s * 252]], 55);
  }
  /* ---------- stands: a, b where the nose wheel stops, (da, db) the way the nose points ---------- */
  const STD = (Ax.stands = []);
  const stand = (n, a, b, da, db, w, from, o = {}) => {
    const L = w ? 65 : 34,
      hw = w ? 36 : 21,
      i = STD.length;
    seg('st', a - da * (L + 6), b - db * (L + 6), a + da * 7, b + db * 7, hw, [w, i * 0.37, L]);
    if (from) ln(from.p, from.R);
    txt(n, a - da * (L - 4) - db * 4.2, b - db * (L - 4) + da * 4.2, da, db, w ? 3 : 2.4, 4);
    const [x, z] = W(a, b);
    STD.push({ n, a, b, da, db, w, L, hw, x, z, h: (Math.atan2(ux * da + rx * db, -(uz * da + rz * db)) / DEG + 360) % 360, used: 0, ...o });
  };
  for (const [n, s, a] of PIER) {
    let k = +n * 10;
    for (let i = 0; i < 4; i++)
      for (const f of [-1, 1]) {
        const b = s * (251 + i * 43),
          al = ALLEY.filter((q) => q[0] === s).reduce((p, q) => (Math.sign(q[1] - a) === f && Math.abs(q[1] - a) < Math.abs(p - a) ? q[1] : p), a + f * 999),
          nose = a + f * 29;
        stand('' + k++, nose, b, -f, 0, 0, { p: [[al, b + s * 40], [al, b], [nose, b]], R: 34 }, { pier: n, al });
      }
    /* round the head of the pier */
    for (const g of [-72, -24, 24, 72]) {
      const c = Math.cos(g * DEG),
        q = Math.sin(g * DEG),
        r = 53,
        t = s > 0 ? TD : TC,
        P = [a + q * r, s * (430 + c * r)],
        far = Math.abs(g) > 50 ? 62 : (Math.abs(t) - Math.abs(P[1])) / c;
      const e = [P[0] + q * far, P[1] + s * c * far];
      stand(n + 'ABCD'[(g + 72) / 48], P[0], P[1], -q, -s * c, 0, {
        p: Math.abs(g) > 50 ? [P, e, [e[0], t]] : [P, e, [e[0] + Math.sign(q) * 60, t]],
        R: 34,
      }, { pier: n, head: 1 });
    }
  }
  for (let k = -5; k <= 5; k++) {
    const b = k * 74;
    stand('B' + (30 + (k + 5) * 2), BI[1] + 15, b, -1, 0, 1, { p: [[1762, b + 60], [1762, b], [BI[1] + 15, b]], R: 45 }, { pier: 'B' });
    stand('M' + (10 + (k + 5) * 2), MS[0] - 15, b, 1, 0, 1, { p: [[1842, b + 60], [1842, b], [MS[0] - 15, b]], R: 45 }, { pier: 'M' });
    stand('M' + (11 + (k + 5) * 2), MS[1] + 15, b, -1, 0, 1, { p: [[2130, b + 60], [2130, b], [MS[1] + 15, b]], R: 40 }, { pier: 'M' });
    if (Math.abs(k) > 3)
      stand('B' + (31 + (k + 5) * 2), BI[0] - 15, b, 1, 0, 1, { p: [[1420, b - Math.sign(b) * 60], [1420, b], [BI[0] - 15, b]], R: 45 }, { pier: 'B' });
  }
  for (let i = 0; i < 20; i++)
    stand('' + (300 + i), 300 + i * 82, TA - 118, 0, -1, 1, { p: [[300 + i * 82 + 60, TA], [300 + i * 82, TA], [300 + i * 82, TA - 118]], R: 50 }, { pier: 'K' });
  /* the player's: a wide stand of the international concourse, kept free */
  const MY = STD.find((s) => s.n === 'B46');
  MY.mine = 1;
  {
    /* the nose wheel is 25.2 m ahead of the aircraft's origin */
    const [x, z] = W(MY.a - MY.da * 25.2, MY.b - MY.db * 25.2);
    Ax.stand.push({ n: MY.n, x, z, h: MY.h, a: MY.a, b: MY.b });
  }
  /* ================= roads and lots ================= */
  const rd = (p, R, hw, c) => draw('rd', lane(p, R), hw, c),
    pt = (a0, a1, b0, b1, c, s0 = 0) => seg('pt', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, Math.abs(b1 - b0) / 2, c, s0);
  const ROAD = (Ax.ROAD = {
    /* the horseshoe in front of the terminals, one way */
    loop: [[232, 34], [330, 60], [420, 152], [1440, 152], [1440, -152], [420, -152], [330, -60], [232, -34]],
    loopR: [90, 90, 74, 74, 90, 90],
    /* the avenue from the city: along the river, round the end of 34L, then up the middle */
    ave: [[-1160, 0], [236, 0]],
    in: [[2290, -2880], [2100, -2530], [1640, -2270], [1080, -1915], [240, -1525], [-100, -1470], [-420, -1330], [-420, -14]],
    /* behind the cargo sheds */
    cargo: [[-20, -1492], [260, -1330], [1960, -1330], [2100, -1240], [2260, -1240]],
  });
  /* the ground between the arms of the horseshoe, and under the front of the terminals */
  pt(262, 1596, -210, 210, [2]);
  /* the middle of it: a planted walk between two lanes, and the garden round the restaurant */
  pt(446, 1424, -6.5, 6.5, [3]);
  for (const s of [-1, 1]) rd([[440, s * 13.5], [1432, s * 13.5]], 0, 6.2, [2, 2]);
  pt(836, 1086, -134, 134, [2]);
  for (const s of [-1, 1]) for (const [a0, a1] of [[842, 1080]]) pt(a0, a1, s * 121, s * 133, [3]);
  const disc = (a, b, r, t) => seg('pt', a, b, a + 1, b, r, [t, 1]);
  disc(912, 0, 74, 0);
  disc(912, 0, 63, 3);
  disc(912, 0, 50, 2);
  disc(912, 0, 38, 3);
  disc(912, 0, 24, 2);
  disc(1048, 0, 30, 3);
  disc(1048, 0, 19, 2);
  disc(262, 0, 84, 3);
  disc(262, 0, 63, 0);
  disc(262, 0, 33, 2);
  disc(262, 0, 31, 3);
  rd(ROAD.in, [90, 90, 90, 90, 90, 90, 60], 10, [1, 2, 2]);
  rd(ROAD.cargo, [80, 80, 60, 60], 4.5, [0]);
  /* lots along the avenue: hire cars, long stays */
  const LOTS = (Ax.LOTS = [
    [-1000, -470, 118, 292],
    [-370, 60, 118, 292],
    [-1000, -470, -330, -118],
    [-370, 20, -330, -118],
  ]);
  for (const [a0, a1, b0, b1] of LOTS) {
    pt(a0 - 9, a1 + 9, b0 - 9, b1 + 9, [3]);
    seg('pk', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, (b1 - b0) / 2, [a0 * 0.01]);
  }
  /* forecourts of the hotels */
  for (const s of [-1, 1]) for (const [a0, a1] of [[-1000, -470], [-370, 60]]) pt(a0 - 9, a1 + 9, s * 21, s * 109, [2]);
  for (const s of [-1, 1]) for (const a of [-1006, -464, -376, 66]) rd([[a, s * 20], [a, s * 300]], 30, 4.5, [0]);
  /* trees and lawns between the lots and the horseshoe */
  pt(76, 178, 44, 100, [3]);
  rd(ROAD.ave, 0, 19, [1, 4, 4]);
  pt(-439, -401, -19, 19, [0]);
  rd(ROAD.loop, ROAD.loopR, 9.5, [2, 5]);
  /* staff roads on the aprons, painted only */
  for (const s of [-1, 1]) {
    rd([[s > 0 ? 330 : 200, s * 228], [1578, s * 228]], 0, 4.2, [3]);
    rd([[s > 0 ? 330 : 200, s * 536], [2090, s * 536]], 0, 4.2, [3]);
    /* where people walk across them, and across the arms of the horseshoe */
    for (const [, q, a] of PIER) if (q === s) for (const u of [-26, 26]) seg('ht', a + u, s * 223, a + u, s * 233, 2.2, [0]);
    for (const [, q, a] of PIER) if (q === s) for (const u of [-46, 46]) seg('ht', a + u, s * 142.5, a + u, s * 161.5, 2.4, [0]);
  }
  for (const a of [1727, 2093]) rd([[a, -532], [a, 532]], 0, 4.2, [3]);
  rd([[300, TA - 40], [1950, TA - 40]], 0, 4.2, [3]);
  /* patches where slabs were renewed */
  {
    const R = RNG(77);
    for (let i = 0; i < 90; i++) {
      const s = [TE, TD, TB, TC, TA][(R() * 5) | 0],
        a = mix(60, 2400, R()),
        n = 1 + ((R() * 3) | 0),
        a0 = Math.round(a / 7.5) * 7.5,
        b0 = s + (((R() * 4) | 0) - 2) * 7.5;
      pt(a0, a0 + 7.5 * n, b0, b0 + 7.5, [R() < 0.6 ? 1 : 0]);
    }
    /* grates of the drains in the grass between runway and taxiway */
    for (let a = -500; a < 4200; a += 95)
      for (const [b, q0, q1] of [
        [HB - 88, A0, A1],
        [HB + 74, A0, A1],
        [-HB + 88, 0, L1],
        [-HB - 88, 0, 2600],
        [(TE + TD) / 2, A0, D1],
        [(TB + TC) / 2, 0, 3200],
      ])
        if (a > q0 + 40 && a < q1 - 40) pt(a - 1.6, a + 1.6, b - 1.6, b + 1.6, [4]);
  }
  /* ================= floodlights: where the masts stand and where their light falls ================= */
  /* a, b, foot, height, and the way the lamps look */
  const FLOOD = (Ax.FLOOD = []);
  {
    const put = (a, b, y, h, da, db, r = 96, k = 1) => {
      FLOOD.push([a, b, y, h, da, db]);
      const l = Math.hypot(da, db) || 1;
      seg('lp', a + (da / l) * 26, b + (db / l) * 26, a + (da / l) * 26 + 1, b + (db / l) * 26, r, [0.42 * k, 0.385 * k, 0.325 * k]);
    };
    for (const [, s, a] of PIER) {
      for (const f of [-1, 1]) {
        put(a + f * 12, s * 262, 14, 15, f, 0);
        put(a + f * 12, s * 345, 14, 15, f, 0);
        put(a + f * 30, s * 452, 15, 14, f, s, 104);
      }
      put(a + 62, s * 218, 0, 28, 0.3, s, 88);
      put(a - 62, s * 218, 0, 28, -0.3, s, 88);
    }
    for (let k = -4.5; k <= 4.5; k++) {
      const b = k * 86;
      put(BI[1] + 2, b, 18, 13, 1, 0, 104);
      if (Math.abs(b) > 260) put(BI[0] - 2, b, 18, 13, -1, 0, 104);
      put(MS[0] + 4, b, 18, 13, -1, 0, 104);
      put(MS[1] - 4, b, 18, 13, 1, 0, 104);
    }
    for (let i = 0; i < 17; i++) put(340 + i * 96, TA - 138, 0, 26, 0, 1, 100, 0.9);
    for (const b of [-500, -318, -120, 110]) put(2404, b, 0, 30, -1, 0, 112, 0.9);
    /* the avenue, the horseshoe and the lots */
    const st = (a, b, r = 34, k = 0.55) => seg('lp', a, b, a + 1, b, r, [0.78 * k, 0.58 * k, 0.37 * k]);
    for (let a = -1120; a < 230; a += 50) st(a, 0, 36);
    for (let a = 430; a < 1440; a += 44) for (const s of [-1, 1]) st(a, s * 152, 30);
    for (let b = -140; b < 150; b += 44) st(1440, b, 30);
    for (const [a0, a1, b0, b1] of LOTS) for (let a = a0 + 40; a < a1; a += 78) for (const b of [mix(b0, b1, 0.27), mix(b0, b1, 0.75)]) st(a, b, 52, 0.5);
    /* the light of the glass halls on the pavement in front of them */
    for (const s of [-1, 1]) for (const [, q, a] of PIER) if (q === s) for (const u of [-70, 0, 70]) st(a + u, s * 226, 34, 0.5);
    for (let a = 860; a < 1080; a += 56) st(a, 40, 44, 0.42), st(a, -40, 44, 0.42);
  }
  /* ================= the ground ================= */
  let ATL = null;
  /* words painted on the pavement: one row of cells for each height, red channel only. The numbers of the runways are drawn after the pattern of the real ones */
  const DG = {
    0: 'M5 1.3Q8.7 1.3 8.7 6V24Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V6Q1.3 1.3 5 1.3Z',
    1: 'M1.8 7.6L5.8 2V30',
    2: 'M1.3 9.5V6Q1.3 1.3 5 1.3Q8.7 1.3 8.7 6V10.5Q8.7 13.5 1.9 28.7H10',
    3: 'M1.3 8.5V6Q1.3 1.3 5 1.3Q8.7 1.3 8.7 6V10Q8.7 14.4 3.6 14.4Q8.7 14.4 8.7 19V24Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V21.5',
    4: 'M7 30V2.4L1.6 20.2H10',
    5: 'M9.4 1.3H1.6V13.4Q3 11.6 5.2 11.6Q8.7 11.6 8.7 16.5V23.5Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V22',
    6: 'M8.6 8V6Q8.6 1.3 5 1.3Q1.3 1.3 1.3 6V24Q1.3 28.7 5 28.7Q8.7 28.7 8.7 24V18Q8.7 13.4 5 13.4Q1.3 13.4 1.3 18',
    L: 'M1.3 0V28.7H9.8',
    R: 'M1.3 30V1.3H5Q8.7 1.3 8.7 5.5V10.5Q8.7 14.7 5 14.7H1.3M5 14.7L8.8 30',
  };
  const atlas = () => {
    const c = document.createElement('canvas'),
      n = (c.width = c.height = 2048),
      g = c.getContext('2d', { willReadFrequently: !0 }),
      at = {};
    g.fillStyle = '#000';
    g.fillRect(0, 0, n, n);
    g.strokeStyle = g.fillStyle = '#fff';
    let x = 6,
      y = 6;
    Object.keys(DG).forEach((k) => {
      g.save();
      g.translate(x, y);
      g.scale(12, 12);
      g.lineWidth = 2.6;
      g.stroke(new Path2D(DG[k]));
      g.restore();
      at['#' + k] = [x / n, y / n, (x + 120) / n, (y + 360) / n, 120 / 360];
      x += 140;
    });
    x = 6;
    y = 380;
    g.font = '700 60px Arial, sans-serif';
    g.textBaseline = 'alphabetic';
    for (const t of new Set([...text.map((q) => (q.big ? 0 : q.s)), ...SIGNW])) {
      if (!t) continue;
      const w = Math.ceil(g.measureText(t).width) + 14;
      if (x + w > n - 6) {
        x = 6;
        y += 62;
      }
      g.fillText(t, x + 7, y + 51);
      at[t] = [x / n, y / n, (x + w) / n, (y + 58) / n, w / 58];
      x += w + 6;
    }
    ATL = at;
    const d = g.getImageData(0, 0, n, n).data,
      r = new Uint8Array(n * n);
    for (let i = 0; i < r.length; i++) r[i] = d[i * 4];
    const t = new THREE.DataTexture(r, n, n, THREE.RedFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = !0;
    t.anisotropy = 16;
    t.needsUpdate = !0;
    return t;
  };
  Ax.word_ = (s) => ATL[s];
  /* words for the lit signs beside the taxiways join the same sheet */
  const SIGNW = new Set();
  /* cells of 32 m, each with its own short list; a primitive is entered wherever its reach touches */
  const CL = 32,
    CA = -2380,
    CB = -3060,
    NA = 234,
    NB = 178;
  let CELL = [];
  const table = () => {
    const at = (Ax.tAt = atlas());
    for (const t of text) {
      const r = ATL[t.big ? '#' + t.s : t.s],
        h = t.h / 2,
        w = h * r[4] * t.wk;
      /* v runs down the sheet, the word upward from its foot */
      Q.push([t.a, t.b, t.da, t.db, w, h, K.tt, t.col, r[0], r[3], r[2], r[1]]);
    }
    const cell = Array.from({ length: NA * NB }, () => []),
      half = CL * 0.7072;
    Q.forEach((q, i) => {
      const [a, b, da, db, L, hw, kk] = q,
        ar = kk > 49,
        k = ar ? kk - 50 : kk,
        rc =
          k === K.tx ? hw + 15 : k === K.ap ? hw + 15 : k === K.lp ? hw : k === K.sh ? 96 : k === K.tt ? Math.hypot(L, hw) : k === K.rd ? hw + 2.5 : hw + 0.8;
      const P = [];
      if (ar) {
        const R = Math.abs(q[7]),
          n = Math.max(1, Math.ceil(L / 24)),
          m = Math.atan2(db, da);
        for (let j = 0; j <= n; j++) {
          const t = m + ((j / n - 0.5) * L) / R;
          P.push([a + Math.cos(t) * R, b + Math.sin(t) * R]);
        }
      } else if (k === K.lp || k === K.sh || k === K.tt || (k === K.pt && q[9])) P.push([a, b], [a, b]);
      else P.push([a, b], [a + da * L, b + db * L]);
      const seen = new Set(),
        ends = k === K.tx || k === K.ap ? 15 : 1;
      for (let j = 0; j < P.length - 1; j++) {
        const [p, r] = [P[j], P[j + 1]],
          l = Math.hypot(r[0] - p[0], r[1] - p[1]),
          ex = l > 0.01 ? [(r[0] - p[0]) / l, (r[1] - p[1]) / l] : [1, 0],
          i0 = Math.floor((Math.min(p[0], r[0]) - rc - CA) / CL),
          i1 = Math.floor((Math.max(p[0], r[0]) + rc - CA) / CL),
          j0 = Math.floor((Math.min(p[1], r[1]) - rc - CB) / CL),
          j1 = Math.floor((Math.max(p[1], r[1]) + rc - CB) / CL);
        for (let v = Math.max(0, j0); v <= Math.min(NB - 1, j1); v++)
          for (let u = Math.max(0, i0); u <= Math.min(NA - 1, i1); u++) {
            const key = v * NA + u;
            if (seen.has(key)) continue;
            const x = CA + (u + 0.5) * CL - p[0],
              z = CB + (v + 0.5) * CL - p[1],
              s = x * ex[0] + z * ex[1],
              t = -x * ex[1] + z * ex[0],
              round = k === K.lp || k === K.sh || k === K.tt || (k === K.pt && q[9] > 0);
            const h = CL * 0.5 * (Math.abs(ex[0]) + Math.abs(ex[1]));
            if (round ? Math.hypot(x, z) > rc + half : s < -ends - h || s > l + ends + h || Math.abs(t) > rc + h) continue;
            seen.add(key);
            cell[key].push(i);
          }
      }
    });
    CELL = cell;
    const n = cell.reduce((s, c) => s + c.length, 0),
      TW = 1536,
      TH = Math.ceil((n * 3) / TW),
      D = new Float32Array(TW * TH * 4),
      C = new Float32Array(NA * NB * 2);
    let o = 0,
      mx = 0;
    Ax.slot = Q.map(() => []);
    cell.forEach((c, k) => {
      C[k * 2] = o;
      C[k * 2 + 1] = c.length;
      mx = Math.max(mx, c.length);
      for (const i of c) {
        D.set(Q[i], o * 12);
        if (Q[i][6] === K.sh) Ax.slot[i].push(o);
        o++;
      }
    });
    const tx = (d, w, h, f) => {
      const t = new THREE.DataTexture(d, w, h, f, THREE.FloatType);
      t.needsUpdate = !0;
      return t;
    };
    Ax.stat = { prims: Q.length, entries: n, most: mx };
    return { tAt: { value: at }, tAx: { value: tx(D, TW, TH, THREE.RGBAFormat) }, tAc: { value: tx(C, NA, NB, THREE.RGFormat) } };
  };
  const gfs = () =>
    City.shaders.VCOM +
    Surfaces.glsl +
    `uniform sampler2D tGd,tAt;uniform highp sampler2D tAx,tAc;uniform vec4 uAo,uR[4],uRd[4],uJ[16];uniform float uPix;
vec2 Jx,Jy;
/* width of a pixel measured along n */
float fw(vec2 n){return max(length(vec2(dot(Jx,n),dot(Jy,n))),1e-3);}
float sq(float x){return x*x;}
float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
float pul(float x,float w,float a){a=max(a,1e-4);float l=x-.5*a,h=x+.5*a;return clamp((floor(h)*w+min(fract(h),w)-floor(l)*w-min(fract(l),w))/a,0.,1.);}
/* l metres on out of every p */
float ds(float s,float p,float l,float w){return pul(s/p,l/p,w/p);}
float N2(vec2 u,vec2 a,vec2 b){return textureGrad(tN2,u*.0078125,a*.0078125,b*.0078125).r;}
/* an airliner from above, sixty metres long, nose at +33: distance to its outline */
float jet(vec2 p){p.y=abs(p.y);float f=length(vec2(max(abs(p.x)-27.6,0.),p.y))-2.8;
 vec2 w=vec2(p.x-1.+p.y*.5,p.y);float g=max(abs(w.x)-mix(6.2,1.2,clamp(p.y/31.,0.,1.)),p.y-31.);
 vec2 h=vec2(p.x+26.+p.y*.42,p.y);g=min(g,max(abs(h.x)-mix(2.8,1.,clamp(p.y/10.5,0.,1.)),p.y-10.5));
 g=min(g,max(abs(p.x-1.6)-3.,abs(p.y-9.6)-1.6));return min(f,g);}
#ifdef TK_SURFACE
vec4 sm(sampler2D t,vec2 u,vec2 a,vec2 b,float span,float px){float f=1.-smoothstep(.2,1.8,px);if(f<=0.)return vec4(1.,0.,0.,.85);vec4 m=textureGrad(t,u/span,a/span,b/span);return vec4(1.+(m.r*(255./128.)-1.)*f,(m.gb-vec2(128./255.))*2.*f,mix(.85,m.a,f));}
#endif
void main(){
 vec2 p=vP.xz;float dst=0.;if(uGd.w>.5){vec2 gq=(p-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.){vec4 gk=textureLod(tGd,gq,0.);if(max(gk.r,gk.g)>GDT)discard;dst=gk.b;}}
 vec3 V=vP-uCam,up=vec3(0.,1.,0.),em=vec3(0.);float D=length(V);V/=D;
 /* the pixel on the ground is an ellipse: long away from the eye, narrow across */
 vec2 vd=normalize(V.xz+1e-5);float fp=D*uPix,gr=max(-V.y,.012);vec2 Wx=vec2(-vd.y,vd.x)*fp,Wy=vd*fp/gr;float px=fp/sqrt(gr);gL=log2(px);
 vec2 ax=uAo.zw,ay=vec2(-ax.y,ax.x),o=p-uAo.xy,q=vec2(dot(o,ax),dot(o,ay));Jx=vec2(dot(Wx,ax),dot(Wx,ay));Jy=vec2(dot(Wy,ax),dot(Wy,ay));
 float wa=fw(vec2(1.,0.)),wb=fw(vec2(0.,1.)),near=1.-smoothstep(.05,.5,px);
 float dU=1e3,wU=px,asf=0.,cl=0.,cr=0.,cb=0.,wl=0.,rl=0.,rk=0.,dk=1.,wear=0.,occ=1.,shd=1.,grass=0.;vec2 sc=q,sw=vec2(wa,wb);vec3 ro=vec3(0.),nl=vec3(0.);vec4 tx=vec4(0.);float txr=0.;
 float mid=FB(p,.03),big=FB(p,.004),n1=FB(p,.31),n2=VN(p,2.1);
 vec2 so=vec2(dot(uSun.xz,ax),dot(uSun.xz,ay))/max(uSun.y,.17);
 vec2 ce=(q-vec2(${CA}.,${CB}.))/${CL}.;int c0=0,cn=0;if(ce.x>0.&&ce.y>0.&&ce.x<${NA}.&&ce.y<${NB}.){vec2 cd=texelFetch(tAc,ivec2(ce),0).rg;c0=int(cd.x);cn=int(cd.y);}
 for(int k=uZ;k<cn;k++){
  int i=(c0+k)*3;ivec2 u=ivec2(i%1536,i/1536);vec4 A=texelFetch(tAx,u,0),B=texelFetch(tAx,u+ivec2(1,0),0),C=texelFetch(tAx,u+ivec2(2,0),0);
  float kd=B.z,s,t;vec2 r=q-A.xy,e=A.zw;bool cv=kd>49.;
  if(cv){kd-=50.;float l=length(r),g=sign(B.w),R=abs(B.w);vec2 h=r/max(l,.01);s=g*R*atan(e.x*h.y-e.y*h.x,dot(e,h))+B.x*.5;t=(R-l)*g;e=vec2(-h.y,h.x)*g;}
  else{s=dot(r,e);t=dot(r,vec2(-e.y,e.x));}
  float ws=fw(e),wt=fw(vec2(-e.y,e.x)),ex=max(-s,s-B.x),ey=abs(t)-B.y,sd=ex>0.&&ey>0.?length(vec2(ex,ey)):max(ex,ey),w=ex>ey?ws:wt,in1=clamp(.5-sd/w,0.,1.),on=clamp(.5-ex/ws,0.,1.);
  if(kd<.5){/* taxiway */
   if(sd<dU){dU=sd;wU=w;asf=C.y;if(cv){sc=q;sw=vec2(wa,wb);}else{sc=vec2(s,t);sw=vec2(ws,wt);}}
   if(C.w<.5&&ey<0.){float y=bx(t,.15,wt)*on;cl=max(cl,y);if(C.x>.5)cr=max(cr,y);cb=max(cb,bx(t,.34,wt)*on);}
   wear=max(wear,on*(exp(-t*t/5.)*.7+exp(-sq((abs(t)-5.4)/1.6))));
  }else if(kd<1.5){if(sd<dU){dU=sd;wU=w;sc=q;sw=vec2(wa,wb);asf=C.x;}}
  else if(kd<2.5){float y=bx(t,B.y,wt)*on*(C.y>0.?ds(s,C.y,C.z,ws):1.);if(C.x<.5){cl=max(cl,y);cb=max(cb,bx(t,B.y+.19,wt)*on);}else if(C.x<1.5)wl=max(wl,y);else rl=max(rl,y);}
  else if(kd<3.5){/* road. x: 0 staff road, 1 avenue, 2 one way, 3 only painted on the apron, 4 along the fence; y: lanes a side, z: half the median */
   float at=abs(t),h=B.y;
   if(C.x>2.5&&C.x<3.5){wl=max(wl,on*(bx(at-h+.35,.1,wt)*ds(s,1.2,.6,ws)+bx(at-h+.12,.1,wt)*ds(s+.6,1.2,.6,ws)+bx(t,.07,wt)*ds(s,7.,3.,ws)));}
   else if(sd<1.5){vec3 c=vec3(.074,.075,.078)*(.8+.42*n1);float m=0.,y=0.;
    c*=1.-.16*exp(-sq((abs(fract((at-C.z)/3.55)-.5)-.25)*9.))*step(C.x,2.5);
    if(C.x<.5){m=bx(at-h+.3,.07,wt);y=bx(t,.08,wt)*ds(s,9.,4.5,ws);}
    else if(C.x<1.5){for(int j=uZ;j<4;j++)if(float(j)+1.<C.y)m=max(m,bx(at-C.z-.5-3.5*float(j+1),.075,wt)*ds(s,12.,3.6,ws));m=max(m,bx(at-h+.45,.075,wt));y=bx(at-C.z-.3,.075,wt);}
    else if(C.x<2.5){for(int j=uZ;j<5;j++)if(float(j)<C.y)m=max(m,bx(t+h-.5-3.6*float(j),.075,wt)*(j==0?1.:ds(s,12.,3.6,ws)));}
    c=mix(c,vec3(.6),m*.85);c=mix(c,vec3(.56,.4,.05),y*.85);
    if(C.x>.5&&C.x<1.5){float md=clamp(.5-(at-C.z)/wt,0.,1.);c=mix(c,mix(vec3(.42,.41,.385),mix(vec3(.06,.1,.028),vec3(.12,.165,.045),n1)*(.7+.6*n2),clamp((C.z-.35-at)/wt+.5,0.,1.)),md);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;
    /* kerb */if(C.x<2.5){float kb=bx(sd-.2,.2,w)*on*(C.x<.5?0.:1.);ro=mix(ro,vec3(.46,.45,.425),kb);rk+=(1.-rk)*kb;}}}
  else if(kd<4.5){/* holding point: two solid lines, two broken ones, and the dashes beside the centre line that announce them */
   float x=s-48.,si=clamp(.5-ey/wt,0.,1.);float y=bx(x,.15,ws)+bx(x-.6,.15,ws)+(bx(x-1.2,.15,ws)+bx(x-1.8,.15,ws))*ds(t,1.8,.9,wt);cl=max(cl,min(y,1.)*si);cb=max(cb,bx(x-.9,1.25,ws)*si);
   float z=bx(abs(t)-.42,.075,wt)*ds(s,3.65,2.74,ws)*step(1.,s)*step(s,46.5);cl=max(cl,z);cb=max(cb,bx(t,.66,wt)*step(1.,s)*step(s,46.5));}
  else if(kd<5.5){if(abs(t)<B.x+.7&&abs(s)<B.y+.5){vec2 pe=vec2(-e.y,e.x),k2=vec2((C.z-C.x)/(2.*B.x),(C.w-C.y)/(2.*B.y)),uv=vec2(mix(C.x,C.z,t/B.x*.5+.5),mix(C.y,C.w,s/B.y*.5+.5)),gx=vec2(dot(Jx,pe),dot(Jx,e))*k2,gy=vec2(dot(Jy,pe),dot(Jy,e))*k2;
    float g=abs(t)<B.x&&abs(s)<B.y?textureGrad(tAt,uv,gx,gy).r:0.,tf=max(length(gx),length(gy))*2048.;g=mix(smoothstep(.34,.66,g),g,clamp(tf,0.,1.));
    float m=mod(B.w,10.),bg=m>2.5?bx(t,B.x+.5,wt)*bx(s,B.y+.3,ws):0.;vec3 bc=m>3.5?vec3(.018):vec3(.4,.022,.02),fc=m<.5||(m>2.5&&m<3.5)?vec3(.68):vec3(.68,.47,.045);
    vec4 c=m>2.5?vec4(mix(bc,fc,g),max(bg,g)):vec4(fc,g);tx=vec4(mix(tx.rgb,c.rgb,c.a),tx.a+(1.-tx.a)*c.a);if(B.w>9.5)txr=1.;}}
  else if(kd<6.5){/* stand. x 1: wide body, z: length of the aircraft */
   float x=s-B.x+7.,L=C.z,at=abs(t),h=B.y;float y=bx(t,.15,wt)*clamp(.5-x/ws,0.,1.)*on;for(int j=uZ;j<4;j++)y=max(y,bx(x+2.3*float(j),.11,ws)*bx(t,1.25,wt));cl=max(cl,y);cb=max(cb,bx(t,.34,wt)*step(x,.3)*on);
   float in2=step(-L-3.,x)*step(x,5.6);rl=max(rl,bx(at-h+1.,.1,wt)*in2);rl=max(rl,bx(x-5.5,.1,ws)*step(at,h-1.));
   wl=max(wl,max(bx(at-h*.52,.07,wt),bx(at-h+2.4,.07,wt))*step(-15.,x)*step(x,4.));wl=max(wl,(bx(x+15.,.07,ws)+bx(x-4.,.07,ws)+bx(x+5.5,.07,ws))*step(h*.52,at)*step(at,h-2.4));
   rl=max(rl,ds(x+t,2.6,.22,max(ws,wt))*step(-h*.46,t)*step(t,-3.4)*step(-9.,x)*step(x,4.8)*.9);
   vec2 g=vec2(x+L*.43,at-L*.155);float ho=length(g);dk*=1.-.55*smoothstep(.75,.6,ho)*near;
   dk*=1.-.5*clamp(exp(-dot(g,g)/30.)*smoothstep(.42,.75,n1)+exp(-(x+L*.08)*(x+L*.08)/8.-t*t/3.)*.5*smoothstep(.35,.7,n2)+exp(-sq(x+L*.46)/26.-t*t/40.)*smoothstep(.45,.75,n1),0.,1.);
   wear=max(wear,exp(-t*t/3.)*.5*step(x,0.));}
  else if(kd<7.5){/* car park */if(sd<w){float v=t+B.y,f=fract(v/17.)*17.,row=f<5.2?0.:f>11.8?1.:2.,ii=floor(s/2.7),fs=(fract(s/2.7)-.5)*2.7;vec3 c=vec3(.095,.096,.1)*(.76+.5*n1);
    float m=row<1.5?bx(abs(fs)-1.35,.055,ws):0.;c=mix(c,vec3(.55),m*.85);c*=1.-.4*smoothstep(.6,.8,FB(p+31.,.6))*step(row,1.5);
    float id=ii+floor(v/17.)*61.+row*17.,h=h1(vec2(id,C.x*97.));if(row<1.5&&h<.78&&px>.14){float cv2=bx(fs,.9,ws)*bx(row<.5?f-2.7:f-14.3,2.2,wt),k3=h1(vec2(id,3.7));vec3 cc=k3<.34?vec3(.6):k3<.58?vec3(.035):k3<.78?vec3(.26):k3<.88?vec3(.3,.03,.03):vec3(.05,.1,.27);cc=mix(cc,vec3(.03),bx(row<.5?f-2.5:f-14.1,1.2,wt)*bx(fs,.72,ws)*.6);c=mix(c,cc,cv2);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;}}
  else if(kd<8.5){float m=C.x<.5?ds(t,1.2,.6,wt):ds(s+t,3.,.35,max(ws,wt));m*=in1;if(C.x<1.5)wl=max(wl,m);else rl=max(rl,m);}
  else if(kd<9.5){float d2=dot(r,r)/(B.y*B.y);if(d2<1.){d2=1.-d2;nl+=C.xyz*d2*d2*d2;}}
  else if(kd<10.5){if(C.y>.5)in1=clamp(.5-(length(r)-B.y)/px,0.,1.);if(in1>0.){vec3 c;
    if(C.x<.5)c=vec3(.078,.079,.082)*(.8+.42*n1);else if(C.x<1.5)c=vec3(.36,.352,.33)*(.86+.3*n1);
    else if(C.x<2.5){vec2 g=s*vec2(1.,0.)+t*vec2(0.,1.);c=vec3(.25,.243,.228)*(.8+.4*n1);c*=1.-.3*max(bx(fract(g.x/3.)*3.-1.5,.02,ws),bx(fract(g.y/3.)*3.-1.5,.02,wt));}
    else if(C.x<3.5){c=mix(vec3(.05,.088,.022),vec3(.105,.155,.042),n1)*(.62+.8*n2);}
    else{float g=max(bx(abs(s-1.6)-1.45,.16,ws),bx(abs(t)-1.45,.16,wt));c=mix(vec3(.03)+.1*pul(t/.12,.45,wt/.12),vec3(.38,.37,.35),g);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;}}
  else{/* shadow of a parked aircraft: soft underneath, sharp towards the light */
   vec2 j=vec2(s,t)/C.x,sl=vec2(dot(so,e),dot(so,vec2(-e.y,e.x)))/C.x;occ*=1.-.62*exp(-max(jet(j),0.)/2.4);
   float d=min(jet(j+sl*4.*C.x),min(length(vec2(max(abs(j.x+sl.x*7.*C.x-1.)-28.,0.),j.y+sl.y*7.*C.x))-2.6,max(abs(j.x+26.+sl.x*11.*C.x)-3.6,abs(j.y+sl.y*11.*C.x)-max(.5,abs(sl.y)*4.*C.x))))*C.x;shd=min(shd,clamp(.5+d/max(w,.25),0.,1.));}
 }
 for(int i=uZ;i<16;i++){vec4 g=uJ[i];if(g.w==0.)continue;vec2 r=q-g.xy;if(dot(r,r)>9000.)continue;vec2 e=vec2(cos(g.z),sin(g.z));float k=abs(g.w);vec2 j=vec2(dot(r,e),dot(r,vec2(-e.y,e.x)))/k,sl=vec2(dot(so,e),dot(so,vec2(-e.y,e.x)));if(g.w>0.)occ*=1.-.62*exp(-max(jet(j),0.)/2.4);float d=min(jet(j+sl*4.),length(vec2(max(abs(j.x+sl.x*7.-1.)-28.,0.),j.y+sl.y*7.))-2.6)*k;shd=min(shd,clamp(.5+d/max(px,.25),0.,1.));}
 /* ---- runways: 34L over its cross runway ---- */
 float ra=0.,dR=1e3,gloss=0.;vec3 rc=vec3(0.);
 for(int i=uZ;i<4;i++){int j=3-i;vec2 u=uR[j].zw,k=p-uR[j].xy,n=vec2(-u.y,u.x);float s=dot(k,u),t=dot(k,n),L=uRd[j].x,H=uRd[j].y,as=abs(s),at=abs(t);dR=min(dR,max(at-H-10.5,as-L-92.));if(as>L+100.||at>H+14.)continue;
  vec2 Sx=vec2(dot(Wx,u),dot(Wx,n)),Sy=vec2(dot(Wy,u),dot(Wy,n));float ws=max(length(vec2(Sx.x,Sy.x)),1e-3),wt=max(length(vec2(Sx.y,Sy.y)),1e-3),fr=L-as,co=uRd[j].z;
  float full=clamp(.5-(at-H)/wt,0.,1.),in1=clamp(.5-(at-H-10.5)/wt,0.,1.)*clamp(.5-(as-L-92.)/ws,0.,1.),body=full*clamp(.5+fr/ws,0.,1.);
  /* shoulder and overrun */vec3 r=vec3(.07,.069,.067)*(.8+.4*n1);
  vec2 g=vec2(s,t)/7.5,id=floor(g);float h=h1(id+uRd[j].w),fd=smoothstep(5.,1.5,px);
  vec3 rs=mix(vec3(.088,.088,.09)*(.84+.3*mid)*(1.+.1*fd*(h1(vec2(floor(t/6.),floor(s/180.)))-.5)),vec3(.262,.255,.238)*(.86+.26*mid)*(1.+fd*(.2*(h-.5)-.22*step(.965,h)+.16*step(h,.03))),co);
  float jn=max(bx((fract(g.x)-.5)*7.5,.011,ws)*co,bx((fract(g.y)-.5)*7.5,.011,wt));jn=max(bx(abs(fract(g.x+.5)-.5)*7.5,.02,ws)*co,bx(abs(fract(g.y+.5)-.5)*7.5,.02,wt));rs*=1.-.45*jn;
  rs*=1.-.12*pul(s/.038,.3,ws/.038)*smoothstep(.03,.008,ws);
  /* rubber: a broad black smear where they touch, single streaks, and a worn path all along */
  float e2=s<0.?1.:.55,z=(fr-470.)/330.,q1=N2(vec2(s*.05,t*5.),vec2(Sx.x*.05,Sx.y*5.),vec2(Sy.x*.05,Sy.y*5.)),q2=N2(vec2(s*.011+3.7,t*2.1),vec2(Sx.x*.011,Sx.y*2.1),vec2(Sy.x*.011,Sy.y*2.1)),q3=N2(vec2(s*.021+9.,t*11.),vec2(Sx.x*.021,Sx.y*11.),vec2(Sy.x*.021,Sy.y*11.));
  float la=exp(-sq((at-5.4)/3.5)),rb=exp(-z*z)*la*e2*(.45+.95*q1)+.55*exp(-sq((fr-620.)/520.))*exp(-sq((at-5.)/6.))*e2*smoothstep(.55,.86,q2);
  rb+=.6*smoothstep(.72,.9,q3)*exp(-sq((fr-560.)/420.))*exp(-at*at/90.)*near;rb+=.13*exp(-sq((at-5.4)/2.2))+.1*exp(-t*t/3.);rb*=.8+.4*q2;
  /* now and then it is washed off */rb*=1.-.3*step(.5,h1(vec2(floor(fr/70.),j)))*step(200.,fr)*step(fr,700.)*co;
  rs=mix(rs,vec3(.02,.02,.021),clamp(rb,0.,.86)*body);
  float m=0.,b=0.;
#define MK(d1,h_,d2,k2) {m=max(m,bx(d1,h_,ws)*bx(d2,k2,wt));b=max(b,bx(d1,h_+.22,ws)*bx(d2,k2+.22,wt));}
  if(fr>-1.){
   MK(0.,1e4,at-H+.75,.45)
   if(at<1.2){float d=ds(fr-120.,50.,30.,ws)*step(118.,fr);m=max(m,bx(t,.45,wt)*d);b=max(b,bx(t,.67,wt)*d);}
   if(fr>4.&&fr<54.&&at<29.8){float f=(fract((at-1.75)/3.5)-.25)*3.5;if(at>1.6)MK(fr-29.,22.8,f,.875)}
   if(fr>120.&&fr<1100.){MK(fr-430.,30.,at-13.5,4.5)
    for(int k=uZ;k<7;k++){if(k==2)continue;float o1=150.*float(k+1)+11.,nb=k<2?3.:k<5?2.:1.;if(abs(fr-o1)<13.)for(int v=uZ;v<3;v++)if(float(v)<nb)MK(fr-o1,11.4,at-11.9-3.3*float(v),.9)}}}
  float wr=(.6+.4*smoothstep(.25,.6,FB(p,.5)))*(1.-.6*clamp(rb,0.,1.));
  rs=mix(rs,vec3(.03),b*co*.8*(1.-m));rs=mix(rs,vec3(.66,.655,.63),m*wr);
  r=mix(r,rs,full*step(-.5,fr));
  /* the overrun may not be used: yellow arrowheads */if(fr<0.){r=mix(vec3(.066,.066,.067)*(.82+.36*n1),r,1.-full);r=mix(r,vec3(.56,.4,.04),full*bx((abs(fract((-fr-at)/30.)-.5)-.5)*30.,.45,length(vec2(ws,wt)))*step(-90.,fr)*(.6+.4*n1)*.9);r=mix(r,vec3(.6),full*bx(fr+.8,.6,ws));}
  if(fr>-1.&&fr<112.&&at<H-1.4)cr=0.;rc=mix(rc,r,in1);ra+=(1.-ra)*in1;gloss=max(gloss,rb*body);}
 /* ---- put together, from the grass up ---- */
 float e=min(dU-12.,dR);vec3 a;float pav=clamp(.5-e/max(wU,px*.7),0.,1.);
#ifdef TK_SURFACE
 vec2 mp=vec2(p.x,-p.y),ga=vec2(Wx.x,-Wx.y),gb=vec2(Wy.x,-Wy.y);vec4 tar=sm(tAsphalt,mp,ga,gb,6.,px),slab=sm(tConcrete,mp,ga,gb,7.5,px),mi=vec4(1.,0.,0.,.85);
#endif
 if(pav<1.){/* grass: tufts, straw where it is dry, the bands of the mower, bare earth along the edge */
  float dry=FB(p+vec2(310.,90.),.0075)*.7+FB(p,.05)*.3,g3=VN(p.yx+13.,6.3),g4=VN(p+vec2(5.,71.),17.),tf=n1*.42+n2*.26+g3*.2+g4*.12;
  a=mix(vec3(.084,.108,.036),vec3(.158,.17,.064),mid);a=mix(a,vec3(.285,.238,.132),smoothstep(.43,.66,dry+(n1-.5)*.2)*.75);
  a*=1.+.07*(pul(q.y/13.,.5,wb/13.)-.5)*(1.-smoothstep(.5,2.2,px));a*=.93+.14*big;
  a=mix(a,mix(vec3(.05,.07,.02),vec3(.23,.215,.105),smoothstep(.25,.78,tf)),.3*near);a*=mix(1.,.55+.9*tf,.35+.65*near);
  float de=e+(n1-.5)*2.4+(n2-.5)*.9;a=mix(a,mix(vec3(.17,.135,.092),vec3(.29,.24,.17),n2)*(.75+.5*g3),smoothstep(1.7,.2,de)*.9);
  a=mix(a,vec3(.2,.165,.115)*(.7+.6*n1),smoothstep(.69,.76,FB(p+77.,.021)+(n1-.5)*.1)*.8);
#ifdef TK_SURFACE
  a*=.35+.65*sm(tTurf,mp,ga,gb,8.,px).r;a*=.45+.55*sm(tTurf,mp*mat2(.8,.6,-.6,.8),ga,gb,2.7,px*1.4).r;
#endif
  grass=tf;}
 {/* asphalt shoulder, with sealed cracks */vec3 c=vec3(.073,.073,.075)*(.78+.45*n1);c*=1.-.5*smoothstep(.009,.003,abs(FB(p+9.,.075)+(n2-.5)*.05-.5))*(1.-smoothstep(.1,.5,px));
#ifdef TK_SURFACE
  c*=.45+.55*tar.r;mi=mix(mi,tar,pav);
#endif
  a=mix(a,c,pav);}
 float hard=clamp(.5-dU/wU,0.,1.);
 if(hard>0.){vec2 g=sc/7.5,id=floor(g);float h=h1(id+3.),fd=smoothstep(5.,1.5,px);vec3 c=vec3(.318,.309,.288)*(.84+.32*mid)*(1.+fd*(.17*(h-.5)+.2*step(.972,h)-.2*step(h,.028)));
  float jn=max(bx(abs(fract(g.x+.5)-.5)*7.5,.02,sw.x),bx(abs(fract(g.y+.5)-.5)*7.5,.02,sw.y));c*=1.-.5*jn;c*=1.-.35*smoothstep(.007,.002,abs(FB(p+31.,.11)+(n2-.5)*.06-.5))*step(.82,h)*(1.-smoothstep(.08,.3,px));
  c*=1.-.2*smoothstep(.56,.8,FB(p+800.,.06));vec3 as=vec3(.084,.084,.087)*(.8+.4*n1);
#ifdef TK_SURFACE
  c*=.45+.55*slab.r;as*=.45+.55*tar.r;mi=mix(mi,mix(slab,tar,asf),hard);
#endif
  c=mix(c,as,asf);c*=dk*(1.-.17*clamp(wear,0.,1.)*(.6+.8*N2(q*vec2(.4,1.7),Jx*vec2(.4,1.7),Jy*vec2(.4,1.7))));a=mix(a,c,hard);
  cl=max(cl,max(bx(dU+.5,.08,wU),bx(dU+.95,.08,wU)));cb=max(cb,bx(dU+.72,.42,wU));}
#ifdef TK_SURFACE
 ro*=.5+.5*tar.r;mi=mix(mi,tar,rk);
#endif
 a=mix(a,ro,rk);cl*=1.-rk*step(dR,1e6);cb*=1.-rk;
#ifdef TK_SURFACE
 rc*=mix(1.,.42+.58*mix(tar.r,slab.r,step(.17,rc.g)),1.-clamp(gloss,0.,.7));mi=mix(mi,mix(tar,slab,step(.17,rc.g)),ra);
#endif
 a=mix(a,rc,ra);cl=max(cl*(1.-ra),cr);cb=max(cb*(1.-ra),0.);
 float wr=.62+.38*smoothstep(.22,.6,FB(p+40.,.45)),con=smoothstep(.16,.22,a.g);
 a=mix(a,vec3(.022),cb*(1.-clamp(cl,0.,1.))*.75*con);a=mix(a,vec3(.62,.43,.035),clamp(cl,0.,1.)*wr);a=mix(a,vec3(.64,.635,.61),clamp(wl,0.,1.)*wr*(1.-ra));a=mix(a,vec3(.46,.035,.03),clamp(rl,0.,1.)*wr*(1.-ra));
 a=mix(a,tx.rgb,tx.a*max(1.-ra,txr)*(.72+.28*wr));
 float paved=max(max(pav,hard),max(rk,ra));
 /* earth thrown out of craters, soot */
 if(dst>0.){float m3=VN(p,3.3);a=mix(a,mix(vec3(.09,.066,.045),vec3(.24,.19,.135),m3),smoothstep(.95,.35,n1+.55-dst)*.85);}
 float bk=burnt(vP);a=mix(a,vec3(.03,.028,.026)*(.7+.6*fb(p*1.7)),bk*.88);
 float ao=skyAO(vP,up)*occ,rough=.85;vec3 bump=up;
#ifdef TK_SURFACE
 vec2 sl=mi.gb*mix(.31,.095,uWet)*paved;bump=normalize(vec3(sl.x,1.,-sl.y));rough=mi.a;
#endif
 if(paved<1.&&near>0.){float g=VN(p+vec2(.06,0.),6.3)-VN(p-vec2(.06,0.),6.3),h=VN(p+vec2(0.,.06),6.3)-VN(p-vec2(0.,.06),6.3);bump=normalize(bump+vec3(-g,0.,-h)*.9*(1.-paved)*near);}
 if(uWet>0.){float pv=paved*(1.-.5*rk*0.),pu=smoothstep(.48,.62,FB(p,.05)+(VN(p,.6)-.5)*.1+.13*(.8-rough))*pv;a*=mix(1.,mix(.69,.39,max(pu,pv*.35)),uWet);bump=normalize(mix(bump,up,pu*.8));vec3 R=reflect(V,bump);em+=skyL(vec3(R.x,max(.01,R.y),R.z))*(.023+.977*pow(1.-clamp(dot(-V,bump),0.,1.),5.))*mix(.09,1.,max(pu,pv*.46))*uWet*occ;}
 float vis=sunVis(vP,up)*shd;vec3 c=litv(a,vP,bump,ao,vis);
 /* the sun on dry stone: a broad sheen, brighter on rubber and paint */
 if(paved>0.&&vis>0.){vec3 h=uSun-V;float nh=max(dot(bump,h)*inversesqrt(max(dot(h,h),1e-5)),0.),gl=1.-clamp(rough*(1.-.66*uWet)-.2*gloss,0.,1.),po=12.+gl*gl*190.,ri=1.-clamp(dot(bump,-V),0.,1.);c+=uSunC*vis*paved*(1.-bk)*(.015+.055*ri*ri)*(.3+.7*gl)*max(dot(bump,uSun),0.)*pow(min(nh,1.),po)*(po+2.)/(8.*PI);}
 em+=a*nl*uNt*uNt*occ*(1.-.6*bk);
 gl_FragColor=vec4(aerial(c+em,uCam,vP),1.);
}`;
  /* ================= the shore: stone slopes under a low wall, a road and a fence behind it ================= */
  const shore = () => {
    const D = City.data,
      wet = (x, z) => City.cls(x, z) === 0,
      own = (x, z) => City.cls(x, z) === 3,
      P = [],
      N = [],
      U = [],
      I = [],
      runs = [];
    for (const g of D.land)
      for (const f of g) {
        let run = null;
        const n = f.length / 2;
        let s = 0;
        for (let i = 0; i < n; i++) {
          const x0 = f[i * 2],
            z0 = f[i * 2 + 1],
            j = (i + 1) % n,
            dx = f[j * 2] - x0,
            dz = f[j * 2 + 1] - z0,
            l = Math.hypot(dx, dz);
          if (l < 0.3 || Math.abs(x0 - OX) > 6000 || Math.abs(z0 - OZ) > 6000) {
            run = null;
            continue;
          }
          const m = Math.max(1, Math.round(l / 5)),
            nx = dz / l,
            nz = -dx / l;
          for (let k = 0; k < m; k++) {
            const x = x0 + (dx * k) / m,
              z = z0 + (dz * k) / m;
            let sg = 0;
            for (const q of [1, -1]) if (wet(x + nx * 14 * q, z + nz * 14 * q) && own(x - nx * 14 * q, z - nz * 14 * q)) sg = q;
            if (!sg) {
              run = null;
              continue;
            }
            if (!run || run.sg !== sg) runs.push((run = { sg, p: [] }));
            run.p.push([x, z, nx * sg, nz * sg, s]);
            s += l / m;
          }
        }
      }
    /* out, up: the wall, its top, and the slope of blocks */
    const S = [
      [-0.9, GY],
      [-0.9, GY + 1.1],
      [-0.3, GY + 1.1],
      [-0.3, GY + 0.1],
      [1.6, GY - 0.5],
      [3.6, GY - 1.6],
      [5.6, GY - 2.7],
      [7.6, GY - 3.8],
      [9.8, GY - 5.2],
    ];
    for (const r of runs) {
      if (r.p.length < 2) continue;
      const base = P.length / 3,
        n = r.p.length;
      r.p.forEach((q, i) => {
        const a = r.p[Math.max(0, i - 1)],
          b = r.p[Math.min(n - 1, i + 1)];
        let nx = a[2] + q[2] + b[2],
          nz = a[3] + q[3] + b[3];
        const l = Math.hypot(nx, nz) || 1;
        nx /= l;
        nz /= l;
        q[2] = nx;
        q[3] = nz;
        S.forEach((o, k) => {
          const j = k > 3 ? 1 : 0;
          P.push(
            q[0] + nx * (o[0] + j * (hashI(q[4], k, 3) - 0.5)),
            o[1] + j * (hashI(q[4], k, 1) - 0.5) * 0.7,
            q[1] + nz * (o[0] + j * (hashI(q[4], k, 7) - 0.5)),
          );
          const f = k < 2 ? -1 : k > 3 ? 0.48 : 0.2;
          N.push(nx * f, k < 2 ? 0.3 : 0.87, nz * f);
          U.push(q[4] * r.sg, o[0] + (k > 3 ? 2 : 0));
        });
        if (i)
          for (let k = 0; k < S.length - 1; k++) {
            const o = base + (i - 1) * S.length + k;
            I.push(o, o + S.length, o + 1, o + 1, o + S.length, o + S.length + 1);
          }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    const V = City.shaders.VCOM,
      m = new THREE.Mesh(
        g,
        G.mat(
          V + `varying vec2 vU;void main(){vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          V +
            `varying vec2 vU;
/* blocks: nearest and second nearest corner of a scattered grid */
vec4 vor(vec2 p){vec2 i=floor(p),f=fract(p),b=vec2(0.);float a=9.,c=9.;for(int q=uZ;q<9;q++){vec2 g=vec2(float(q%3)-1.,float(q/3)-1.),o=h2(i+g+.5);float d=length((g+o-f)*vec2(1.,1.1));if(d<a){c=a;a=d;b=i+g;}else if(d<c)c=d;}return vec4(c-a,a,b);}
void main(){vec3 n=normalize(vN);float px=max(length(fwidth(vU))*.7,1e-3);gL=log2(px);vec3 a;float ao=skyAO(vP,vec3(0.,1.,0.));
 if(vU.y<.15){a=vec3(.36,.35,.325)*(.76+.42*FB(vP.xz+vP.y,.3));a*=1.-.5*smoothstep(1.2*px+.02,.01,abs(fract(vU.x/6.)-.5)*6.)*step(px,.4);a*=.85+.15*VN(vec2(vU.x,vP.y*3.),1.3);}
 else{vec2 p=vec2(vU.x,vU.y*1.15);vec4 v=vor(p*.78),w=vor(p*1.9+7.);float r=h1(v.zw),e=smoothstep(.03,.26,v.x),fd=smoothstep(1.6,.3,px);
  a=mix(vec3(.21,.2,.185),vec3(.4,.385,.35),r)*(.72+.5*FB(p,1.1));a*=mix(1.,(.22+.78*e)*(.8+.2*smoothstep(.0,.2,w.x)),fd);
  vec3 k=vec3(r-.5,.35,h1(v.zw+9.)-.5);n=normalize(n+k*1.25*fd);ao*=mix(.8,.4+.6*e,fd);
  float y=vP.y+(FB(p,.6)-.5)*.6;a=mix(a,mix(vec3(.05,.052,.04),vec3(.075,.09,.035),r),smoothstep(1.5,.7,y)*.85);a=mix(a,vec3(.42,.41,.38),smoothstep(.4,.0,abs(y-1.75))*.18);}
 a*=1.-.4*uWet;a*=1.-.9*burnt(vP);gl_FragColor=vec4(aerial(lit(a,vP,n,ao),uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.runs = runs;
    return runs;
  };
  /* the numbers of the runways, one character at a time */
  const numbers = () => {
    for (const r of Pl.RW)
      for (const [t, p, s] of [
        [r.n, r.a, 1],
        [r.m, r.b, -1],
      ]) {
        const o = LC(...p),
          da = (r.ux * ux + r.uz * uz) * s,
          db = (r.ux * rx + r.uz * rz) * s,
          put = (c, f, v) => txt(c, o[0] + da * f - db * v, o[1] + db * f + da * v, da, db, 18.3, 10, 1),
          f = t.length > 2 ? 98 : 73;
        put(t[0], f, -5.4);
        put(t[1], f, 5.4);
        if (t[2]) put(t[2], 73, 0);
      }
  };
  const field = () => {
    const P = [],
      I = [];
    for (const rg of City.data.airport) {
      const V = rg.map((r) => City.unp(r).map((p) => new THREE.Vector2(...p))),
        b = P.length / 3;
      if (THREE.ShapeUtils.isClockWise(V[0])) V[0].reverse();
      const tr = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1));
      for (const r of V) for (const v of r) P.push(v.x, GY + 0.06, v.y);
      for (const f of tr) I.push(b + f[0], b + f[2], b + f[1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    Ax.uJ = Array.from({ length: 16 }, () => V4());
    const m = new THREE.Mesh(
      g,
      G.mat(City.shaders.gvs, gfs(), {
        po: -2,
        side: THREE.DoubleSide,
        u: {
          ...table(),
          uAo: { value: V4(OX, OZ, ux, uz) },
          uR: { value: Pl.RW.map((r) => V4(r.cx, r.cz, r.ux, r.uz)) },
          uRd: { value: Pl.RW.map((r, i) => V4(r.L / 2, r.W / 2, i ? 0 : 1, i * 7 + 1)) },
          uJ: { value: Ax.uJ },
          uPix: City.pix,
        },
      }),
    );
    m.frustumCulled = !1;
    m.renderOrder = 1;
    City.group.add(m);
    Ax.gm = m;
  };
  /* blades of grass that stand up from the ground near the camera: the card places the clumps itself, on a grid that goes along, wherever nothing is paved */
  const tufts = () => {
    const n = 76,
      P = [],
      A = [],
      R = RNG(8),
      m = 20;
    for (let i = 0; i < m; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 1.15,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        t = R() * TAU,
        h = 0.5 + R() * 0.5,
        l = 0.1 + R() * 0.24,
        w = 0.6 + R() * 0.8;
      /* foot left, foot right, tip: the card makes them wider the farther they are, so that they never flicker */
      P.push(x, 0, z, x, 0, z, x + Math.sin(t) * l, h, z - Math.cos(t) * l);
      A.push(-Math.cos(t) * w, -Math.sin(t) * w, Math.cos(t) * w, Math.sin(t) * w, 0, 0);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 2));
    g.instanceCount = n * n;
    const V = City.shaders.VCOM,
      o2 = new THREE.Mesh(
        g,
        G.mat(
          V +
            `attribute vec2 aS;uniform float uPix;uniform sampler2D tN2,tGd;uniform highp sampler2D tAx,tAc;uniform vec4 uAo,uR[4],uRd[4],uGd;uniform int uZ;varying vec3 vC;
void main(){int id=gl_InstanceID;vec2 c=floor(uCam.xz/1.5)+vec2(float(id%${n}),float(id/${n}))-${n / 2}.,j=h2(c+.37);vec2 p=(c+j)*1.5;float d=distance(p,uCam.xz),k=1.-smoothstep(36.,55.,d);
 vec2 o=p-uAo.xy,q=vec2(dot(o,uAo.zw),dot(o,vec2(-uAo.w,uAo.z)));float e=99.;
 for(int i=uZ;i<4;i++){vec2 r=p-uR[i].xy;float s=abs(dot(r,uR[i].zw)),t=abs(dot(r,vec2(-uR[i].w,uR[i].z)));e=min(e,max(t-uRd[i].y-10.5,s-uRd[i].x-92.));}
 vec2 ce=(q-vec2(${CA}.,${CB}.))/${CL}.;if(k>0.&&ce.x>0.&&ce.y>0.&&ce.x<${NA}.&&ce.y<${NB}.){vec2 cd=texelFetch(tAc,ivec2(ce),0).rg;int c0=int(cd.x),cn=int(cd.y);
  for(int w=uZ;w<cn;w++){int i=(c0+w)*3;ivec2 u=ivec2(i%1536,i/1536);vec4 A=texelFetch(tAx,u,0),B=texelFetch(tAx,u+ivec2(1,0),0),C=texelFetch(tAx,u+ivec2(2,0),0);float kd=B.z,s,t;vec2 r=q-A.xy;
   if(kd>49.){kd-=50.;float l=length(r),R=abs(B.w);vec2 h=r/max(l,.01);s=abs(R*atan(A.z*h.y-A.w*h.x,dot(A.zw,h)))-B.x*.5;t=abs(l-R)-B.y;}else{s=dot(r,A.zw);s=max(-s,s-B.x);t=abs(dot(r,vec2(-A.w,A.z)))-B.y;}
   float sd=s>0.&&t>0.?length(vec2(s,t)):max(s,t);if(kd<1.5)e=min(e,sd-12.);else if(kd>2.5&&kd<3.5||kd>6.5&&kd<7.5||kd>9.5&&kd<10.5&&abs(C.x-3.)>.5){if(kd>9.&&C.y>.5)sd=length(r)-B.y;e=min(e,sd);}}}else e=-1.;
 k*=smoothstep(.1,1.4,e+j.x*.6);if(uGd.w>.5){vec2 gq=(p-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.&&max(textureLod(tGd,gq,0.).r,textureLod(tGd,gq,0.).g)>.004)k=0.;}
 if(k<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
 float mid=textureLod(tN2,p*.03*.015625,0.).b,dry=textureLod(tN2,(p+vec2(310.,90.))*.0075*.015625,0.).b*.7+textureLod(tN2,p*.05*.015625,0.).b*.3,n1=textureLod(tN2,p*.31*.015625,0.).b;
 float an=j.y*6.283,ca=cos(an),sa=sin(an),h=(.1+.2*n1+.12*j.x)*k*(.7+.6*smoothstep(.35,.7,mid));vec2 f=position.xz+aS*max(.011,distance(vec3(p.x,4.,p.y),uCam)*uPix*.62);vec3 l=vec3(ca*f.x-sa*f.y,position.y*h,sa*f.x+ca*f.y);
 l.x+=position.y*position.y*.05*sin(uT*2.3+p.x*.35+p.y*.2);
 vec3 a=mix(vec3(.084,.108,.036),vec3(.158,.17,.064),mid);a=mix(a,vec3(.285,.238,.132),smoothstep(.43,.66,dry+(n1-.5)*.2)*.75);vC=a*(.55+.95*position.y)*(.85+.4*j.y);
 vP=vec3(p.x+l.x,4.06+l.y,p.y+l.z);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          V + `varying vec3 vC;void main(){vec3 n=vec3(0.,1.,0.);float bk=burnt(vP);gl_FragColor=vec4(aerial(lit(vC*(1.-.9*bk)*(1.-.35*uWet),vP,n,.9),uCam,vP),1.);}`,
          { side: THREE.DoubleSide, u: { uPix: City.pix, tAx: Ax.gm.material.uniforms.tAx, tAc: Ax.gm.material.uniforms.tAc, uAo: Ax.gm.material.uniforms.uAo, uR: Ax.gm.material.uniforms.uR, uRd: Ax.gm.material.uniforms.uRd } },
        ),
      );
    o2.frustumCulled = !1;
    City.group.add(o2);
    Ax.tuft = o2;
  };
  /* ================= palms, pylons of light, signs, the fence ================= */
  const PALM = (Ax.PALM = []);
  const palms = () => {
    /* a tall thin trunk with a round head of fans, dead ones hanging under it */
    const P = [],
      N = [],
      C = [],
      S = [],
      tri = (a, b, c, k, w = 0) => {
        const u = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          v = V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
          n = u.cross(v).normalize();
        for (const [i, q] of [a, b, c].entries()) {
          P.push(...q);
          N.push(n.x, n.y, n.z);
          const e = k[i] || k[0];
          C.push(...e);
          S.push(w);
        }
      },
      R = RNG(12),
      bark = COL('#8a7a66').toArray(),
      bark2 = COL('#a39380').toArray();
    const seg2 = 4,
      cx = (t) => 0.55 * t * t;
    for (let j = 0; j < seg2; j++)
      for (let i = 0; i < 6; i++) {
        const t0 = j / seg2,
          t1 = (j + 1) / seg2,
          r0 = mix(0.36, 0.2, Math.pow(t0, 0.5)),
          r1 = mix(0.36, 0.2, Math.pow(t1, 0.5)),
          a0 = (i * TAU) / 6,
          a1 = ((i + 1) * TAU) / 6,
          p = (t, r, a) => [cx(t) + Math.cos(a) * r, t * 18, Math.sin(a) * r],
          k = j % 2 ? bark : bark2;
        tri(p(t0, r0, a0), p(t1, r1, a0), p(t1, r1, a1), [k], 0);
        tri(p(t0, r0, a0), p(t1, r1, a1), p(t0, r0, a1), [k], 0);
      }
    for (let i = 0; i < 40; i++) {
      const dead = i >= 28,
        az = i * 2.39996 + R() * 0.4,
        el = dead ? -1.15 - R() * 0.25 : mix(-0.62, 1.35, Math.pow((i + 0.5) / 28, 0.8)),
        l = dead ? 1.5 : 1.25 + R() * 0.3,
        f = dead ? 0.8 : 1.35,
        d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)],
        s = [-Math.sin(az), 0, Math.cos(az)],
        o0 = [cx(1), 18 + (dead ? -0.2 : 0.1), 0],
        at = (t, w, dr) => [o0[0] + d[0] * t + s[0] * w, o0[1] + d[1] * t - dr, o0[2] + d[2] * t + s[2] * w],
        b = at(l * 0.55, 0, 0),
        c0 = dead ? COL('#7d6a4a').toArray() : COL(['#4c6b2a', '#587a30', '#41602a'][i % 3]).toArray(),
        c1 = dead ? COL('#a28d63').toArray() : COL(['#7f9c45', '#8aa650', '#6d8c3c'][i % 3]).toArray();
      tri(at(0, 0.035, 0), at(0, -0.035, 0), b, [c0], 1);
      for (let q = 0; q < 6; q++) {
        const e = (u) => at(l * 0.55 + Math.cos(u) * f, Math.sin(u) * f, 0.12 + 0.35 * Math.abs(Math.sin(u)) + (q % 2) * 0.05),
          u0 = -1.5 + q * 0.5;
        tri(b, e(u0), e(u0 + 0.46), [c0, c1, c1], 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(S, 1));
    /* where they stand */
    const add = (a, b) => PALM.push([a, b]);
    for (let a = -1130; a < 225; a += 16.6) {
      if (Math.abs(a + 420) < 26) continue;
      add(a, -1.6 + ((a * 7) % 3) * 0.4);
      for (const s of [-1, 1]) if (Math.abs(a + 420) > 60 && a > -1110) add(a + 5, s * 24.5);
    }
    for (let a = 462; a < 1410; a += 19) for (const b of [-3, 3]) if (a < 830 || a > 1090) add(a + b, b);
    for (let i = 0; i < 30; i++) {
      const t = (i * TAU) / 30;
      if (Math.abs(Math.sin(t)) > 0.12) add(912 + Math.cos(t) * 57, Math.sin(t) * 57);
    }
    for (const s of [-1, 1]) for (let a = 846; a < 1080; a += 17) add(a, s * 128);
    for (let i = 0; i < 26; i++) add(262 + Math.cos((i * TAU) / 26) * 27, Math.sin((i * TAU) / 26) * 27);
    for (const h of HOTEL) for (let k = 0; k < 9; k++) if (h.i % 2 || k % 2) add(h.a - h.la / 2 - 4 + ((h.la + 8) * k) / 8, h.s * (h.b * h.s - h.lb / 2 - 13));
    for (let i = 0; i < 14; i++) add(120 + i * 6.4, 62 + (i % 3) * 5);
    const n = PALM.length,
      V = City.shaders.VCOM;
    Ax.palm = new THREE.InstancedMesh(
      g,
      G.mat(
        V +
          `attribute float aW;varying vec3 vC;varying float vH;void main(){vC=color*instanceColor;vec3 q=position;float s=length(instanceMatrix[1].xyz);vec3 o=instanceMatrix[3].xyz;vH=q.y/18.;
 /* the head sways with the wind, its fans tremble */float t=uT*1.1+o.x*.03+o.z*.02;float k=vH*vH;q.x+=k*(.22*sin(t)+.1*sin(t*2.7+1.));q.z+=k*.16*sin(t*.83+2.);q.y+=aW*.05*sin(uT*5.+position.x*4.+o.x);
 vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
        V +
          `varying vec3 vC;varying float vH;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=vC;if(vH<.96)a*=.75+.45*vn(vec2(vP.y*2.6,vP.x+vP.z));a*=1.-.9*burnt(vP);float sv=sunVis(vP,vec3(0.));
 vec3 c=litv(a,vP,n,mix(1.,.55,smoothstep(.95,.8,vH)*smoothstep(.0,.1,vH)*0.),sv);c+=a*uSunC*sv*max(dot(-n,uSun),0.)*.16*step(.96,vH);c+=a*vec3(1.,.8,.5)*uNt*uNt*(.06+.4*exp(-max(vP.y-4.,0.)/7.));gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide, vc: !0 },
      ),
      n,
    );
    const M = new THREE.Matrix4(),
      E = new THREE.Euler(),
      q = new THREE.Quaternion(),
      v = V3(),
      s = V3(),
      col = new THREE.Color();
    PALM.forEach(([a, b], i) => {
      const p = W(a, b),
        h = 0.62 + 0.55 * hashI(i, 5),
        w = 0.95 + 0.25 * hashI(i, 6);
      E.set((hashI(i, 1) - 0.5) * 0.05, hashI(i, 2) * TAU, (hashI(i, 3) - 0.5) * 0.05);
      Ax.palm.setMatrixAt(i, M.compose(v.set(p[0], GY, p[1]), q.setFromEuler(E), s.set(w, h, w)));
      Ax.palm.setColorAt(i, col.setScalar(0.82 + 0.34 * hashI(i, 4)));
    });
    Ax.palm.frustumCulled = !1;
    City.group.add(Ax.palm);
  };
  /* glass columns lit from within: a ring where the avenue meets the horseshoe, a row climbing towards it */
  const pylons = (LT) => {
    const L = [];
    for (let i = 0; i < 24; i++) {
      const t = ((i + 0.5) * TAU) / 24,
        d = Math.abs(((t / DEG + 180) % 360) - 180);
      /* gaps where the avenue comes in and the two arms leave */
      if (d > 150 || (d > 22 && d < 62)) continue;
      L.push([262 + Math.cos(t) * 73, Math.sin(t) * 73, 30, i / 24]);
    }
    for (let i = 0; i < 11; i++) L.push([-1060 + i * 116 + (Math.abs(-1060 + i * 116 + 420) < 30 ? 40 : 0), 1.6, 8 + i * 1.9, i / 11]);
    const g = new THREE.CylinderGeometry(1, 1, 1, 20, 1, !1);
    g.translate(0, 0.5, 0);
    const V = City.shaders.VCOM,
      m = new THREE.InstancedMesh(
        g,
        G.mat(
          V +
            `varying vec3 vO;flat varying vec4 vI;void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*(normal/vec3(3.2,900.,3.2)));vO=vec3(uv.x,position.y*length(instanceMatrix[1].xyz),normal.y);vI=vec4(instanceColor.x,length(instanceMatrix[1].xyz),instanceMatrix[3].xz);gl_Position=projectionMatrix*viewMatrix*p;}`,
          V +
            `varying vec3 vO;flat varying vec4 vI;
/* the whole avenue changes colour together, slowly, each column a little later than the last */
vec3 hue(float t){vec3 k=.5+.5*cos(6.28318*(t+vec3(0.,.33,.67)));return mix(k,vec3(1.),.12);}
void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);float px=max(length(fwidth(vP))*.5,1e-3),y=vO.y;vec3 L=hue(uT*.021+vI.x*.55+y*.004);float ring=1.-smoothstep(.05,.05+px,abs(fract(y/2.5)-.5)*2.5);float rib=1.-smoothstep(.035,.035+px*.3,abs(fract(vO.x*10.)-.5)*.6);
 vec3 a=mix(vec3(.46,.53,.54),vec3(.36,.37,.38),max(ring,rib)*smoothstep(1.2,.2,px));float f=max(dot(n,-V),0.);float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,.9,sv);vec3 R=reflect(V,n);c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z)),.12+.6*pow(1.-f,4.));
 c+=L*(uNt*uNt*(.55+1.1*f)*(1.-.6*max(ring,rib))*(.75+.5*exp(-y/7.))+.03*f);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        ),
        L.length,
      );
    const M = new THREE.Matrix4(),
      c = new THREE.Color();
    Ax.PYL = [];
    L.forEach(([a, b, h, k], i) => {
      const p = W(a, b);
      M.makeScale(1.55, h, 1.55).setPosition(p[0], GY, p[1]);
      m.setMatrixAt(i, M);
      m.setColorAt(i, c.setRGB(k, 0, 0));
      Ax.PYL.push([p[0], p[1], h]);
    });
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.pyl = m;
    void LT;
  };
  /* lit signs beside the taxiways: words from the sheet of painted letters, one mesh.
     col: 3 white on red, 4 yellow on black, 5 black on yellow, 6 white on blue, 7 white on dark, 8 and 9 single letters on a wall, light and dark by day */
  const SIGN = [],
    WORDS = [];
  const sign = (s, a, b, da, db, h, col, y = 0.5) => {
    SIGNW.add(s);
    SIGN.push({ s, a, b, da, db, h, col, y });
  };
  const signPlan = () => {
    /* at the holding points: the runway on red, the taxiway on black, both sides */
    for (const h of HOLDS)
      for (const v of [-1, 1]) {
        const e = HW + 14,
          x = h.a - h.da * 1.5 - h.db * v * e,
          z = h.b - h.db * 1.5 + h.da * v * e;
        sign(h.rw, x, z, -h.da, -h.db, 1.15, 3);
        const w = 3.4;
        sign(h.n, x - h.db * v * w, z + h.da * v * w, -h.da, -h.db, 1.15, 4);
      }
    /* along the parallels: which way to where */
    for (const [b, n, m, s] of [
      [TE, 'E', 'D', 1],
      [TB, 'B', 'C', -1],
    ])
      for (const a of [250, 640, 1180, 1690, 2060, 2420]) {
        sign('\u2190 ' + (s > 0 ? m : 'B' + (a > 1200 ? 5 : 3)), a, b - (HW + 13), -1, 0, 1.1, 5);
        sign(n, a, b - (HW + 13) + 3.6, -1, 0, 1.1, 4);
        sign((s > 0 ? 'E' + (a > 1200 ? 6 : 4) : m) + ' \u2192', a, b + (HW + 13), 1, 0, 1.1, 5);
      }
    /* exits, seen from the runway */
    for (const x of Ax.exits) {
      const v = Math.sign(x.p[2][1] - x.b);
      sign(x.n + (v * x.f > 0 ? ' \u2197' : ' \u2196'), x.a - x.f * 190, x.b + v * 43, -x.f, 0, 1.5, 5);
    }
    /* distance to go, in thousands of feet */
    for (const [r, sd] of [[R34R, 46], [R34L, 46]])
      for (let k = 1; k < 14; k++) {
        const p = LC(r.b[0] - r.ux * k * 304.8 - r.uz * sd, r.b[1] - r.uz * k * 304.8 + r.ux * sd);
        sign('' + k, p[0], p[1], -1, 0, 1.3, 7);
      }
    /* the halls' numbers over the road, words on hotels, hangars and lots */
    for (const [n, s, a] of PIER) for (const f of [-1, 1]) sign(n, a + f * 92, s * 150, -s, 0, 4.4, 6, 12.2);
    sign('B', 1452, 40, -1, 0, 5, 6, 13);
    sign('B', 1452, -40, -1, 0, 5, 6, 13);
    const NM = ['PACIFIC', 'SKYPORT', 'GATEWAY', 'MERIDIAN', 'HARBOR INN', 'THE CENTURY', 'AVIATOR', 'BAYSIDE', 'CONCOURSE', 'RUNWAY 34', 'HORIZON', 'CARMEL', 'TERRACE'];
    for (const h of HOTEL) {
      const c = h.st === 4 ? 8 : 9;
      sign(NM[h.i % NM.length], h.a, h.b - h.s * (h.lb / 2 + 0.7), 0, -h.s, 3.6, c, h.h - 4.6);
      sign(NM[h.i % NM.length], h.a - h.la / 2 - 0.7, h.b, -1, 0, 3, c, h.h - 4.4);
    }
    HANG.forEach(([b], i) => sign(['PACIFIC JET', 'TRANSBAY'][i], 2418.2, b, -1, 0, 4.2, 8, 29.2));
    LOTS.forEach(([a0, , b0, b1], i) => sign(['RENT A CAR', 'LONG STAY', 'ECONOMY', 'CAR RETURN'][i], a0 + 40, Math.abs(b0) < Math.abs(b1) ? b0 - Math.sign(b0) * 4 : b1 - Math.sign(b1) * 4, 0, -Math.sign(b0), 2.4, 6, 5));
  };
  const signs = (tAt) => {
    const P = [],
      N = [],
      U = [],
      A = [],
      I = [];
    for (const s of SIGN) {
      const v0 = P.length / 3,
        r = ATL[s.s],
        h = s.h / 2,
        w = h * r[4],
        fr2 = s.col >= 8,
        pad = fr2 ? 0 : 0.14 * s.h,
        c = W(s.a, s.b),
        /* the face looks along (da, db); seen from there its right hand is */
        n = [ux * s.da + rx * s.db, uz * s.da + rz * s.db],
        t = [n[1], -n[0]],
        quad = (d, u0, v0, u1, v1, hw, hh2, k, back) => {
          const o2 = P.length / 3,
            g = back ? -1 : 1;
          for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            P.push(c[0] + t[0] * hw * i * g + n[0] * d, GY + s.y + pad + h + j * hh2, c[1] + t[1] * hw * i * g + n[1] * d);
            N.push(n[0] * g, 0, n[1] * g);
            U.push(i < 0 ? u0 : u1, j < 0 ? v1 : v0);
            A.push(k, fr2 ? 0 : 1);
          }
          I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
        };
      quad(0.09, r[0], r[1], r[2], r[3], w, h, s.col);
      if (fr2) {
        /* letters on a wall: they go with it */
        WORDS.push({ v: v0, x: c[0] - n[0] * 3, z: c[1] - n[1] * 3, y: GY + s.y, k: P.slice(v0 * 3, v0 * 3 + 12), gone: 0 });
        continue;
      }
      /* frame, back and legs: a dark box */
      const k = 20,
        hw = w + pad,
        hy = h + pad;
      quad(0.07, 0, 0, 0, 0, hw, hy, k + s.col);
      quad(-0.12, 0, 0, 0, 0, hw, hy, 40, 1);
      for (const e of [-1, 1]) {
        const o2 = P.length / 3,
          x = e * hw;
        for (const [d, y] of [[0.07, -hy], [-0.12, -hy], [-0.12, hy], [0.07, hy]]) {
          P.push(c[0] + t[0] * x + n[0] * d, GY + s.y + pad + h + y, c[1] + t[1] * x + n[1] * d);
          N.push(t[0] * e, 0, t[1] * e);
          U.push(0, 0);
          A.push(40, 1);
        }
        I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
        const o3 = P.length / 3,
          lx = e * hw * 0.7;
        for (const [q, y] of [[-0.07, 0], [0.07, 0], [0.07, s.y + 0.1], [-0.07, s.y + 0.1]]) {
          P.push(c[0] + t[0] * (lx + q), GY + y, c[1] + t[1] * (lx + q));
          N.push(n[0], 0, n[1]);
          U.push(0, 0);
          A.push(41, 1);
        }
        I.push(o3, o3 + 1, o3 + 2, o3, o3 + 2, o3 + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 2));
    g.setIndex(I);
    const V = City.shaders.VCOM,
      m = new THREE.Mesh(
        g,
        G.mat(
          V + `attribute vec2 aK;varying vec2 vU;flat varying vec2 vK;void main(){vP=position;vN=normal;vU=uv;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          V +
            `varying vec2 vU;flat varying vec2 vK;uniform sampler2D tAt;void main(){float k=floor(vK.x+.5);vec3 n=normalize(vN),a=vec3(.03),e=vec3(0.);vec2 gx=dFdx(vU),gy=dFdy(vU);float g=textureGrad(tAt,vU,gx,gy).r,tf=max(length(gx),length(gy))*2048.;g=mix(smoothstep(.34,.66,g),g,clamp(tf,0.,1.));
 float c=k>39.?0.:mod(k,20.);bool face=k<20.;if(c==0.){a=k>40.5?vec3(.75,.32,.04):vec3(.12);}
 else{vec3 bg=c==3.?vec3(.62,.03,.025):c==5.?vec3(.82,.56,.03):c==6.?vec3(.02,.09,.3):vec3(.018),fg=c==4.?vec3(.95,.66,.06):c==5.?vec3(.01):vec3(.92);
  if(c>7.5){if(!face||g<.4)discard;a=c<8.5?vec3(.86):vec3(.035,.05,.1);e=vec3(1.,.95,.86)*uNt*uNt*1.1;}else{a=face?mix(bg,fg,g):bg;e=a*uNt*uNt*(c==5.?.62:.8);a*=.8;}}
 if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(aerial(lit(a,vP,n,.9)+e*(1.-burnt(vP)),uCam,vP),1.);}`,
          { side: THREE.DoubleSide, u: { tAt } },
        ),
      );
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.signM = m;
    Ax.stat.signs = SIGN.length;
  };
  /* chain link on posts, with the wire on top; where the field meets the town and along the shore. A road for the patrol inside it */
  const fence = () => {
    const P = [],
      U = [],
      I = [],
      own = (x, z) => City.cls(x, z) === 3;
    const line = (q, off) => {
      /* q: points with the way out; drop those that hardly bend */
      const o2 = [];
      for (let i = 0; i < q.length; i += i + 6 < q.length ? 6 : Math.max(1, q.length - 1 - i)) {
        o2.push([q[i][0] - q[i][2] * off, q[i][1] - q[i][3] * off]);
        if (i === q.length - 1) break;
      }
      return o2;
    };
    const strip = (l) => {
      let s = 0;
      for (let i = 0; i < l.length - 1; i++) {
        const [a, b] = [l[i], l[i + 1]],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]),
          o2 = P.length / 3;
        P.push(a[0], GY, a[1], b[0], GY, b[1], b[0], GY + 2.9, b[1], a[0], GY + 2.9, a[1]);
        U.push(s, 0, s + d, 0, s + d, 2.9, s, 2.9);
        I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
        s += d;
      }
    };
    const road = (l) => {
      for (let i = 0; i < l.length - 1; i++) {
        const a = LC(...l[i]),
          b = LC(...l[i + 1]);
        seg('rd', a[0], a[1], b[0], b[1], 3.4, [4]);
      }
    };
    for (const r of Ax.runs) {
      if (r.p.length < 24) continue;
      strip(line(r.p, 5));
      road(line(r.p, 13));
    }
    /* the side towards the town */
    for (const rg of City.data.airport)
      for (const f of rg) {
        let run = [];
        const n = f.length / 2,
          end = () => {
            if (run.length > 12) {
              strip(line(run, 6));
              road(line(run, 14));
            }
            run = [];
          };
        for (let i = 0; i < n; i++) {
          const x0 = f[i * 2],
            z0 = f[i * 2 + 1],
            j = (i + 1) % n,
            dx = f[j * 2] - x0,
            dz = f[j * 2 + 1] - z0,
            l = Math.hypot(dx, dz) || 1,
            m = Math.max(1, Math.round(l / 6));
          for (let k = 0; k < m; k++) {
            const x = x0 + (dx * k) / m,
              z = z0 + (dz * k) / m;
            let ok = 0;
            for (const s of [1, -1]) {
              const c = City.cls(x + (dz / l) * 16 * s, z - (dx / l) * 16 * s);
              if (c !== 3 && c > 0 && own(x - (dz / l) * 16 * s, z + (dx / l) * 16 * s)) ok = s;
            }
            if (ok) run.push([x, z, (dz / l) * ok, (-dx / l) * ok]);
            else end();
          }
        }
        end();
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    const V = City.shaders.VCOM,
      m = new THREE.Mesh(
        g,
        G.mat(
          V + `varying vec2 vU;void main(){vP=position;vN=vec3(0.,1.,0.);vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          V +
            `varying vec2 vU;float ln(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}void main(){float D=length(vP-uCam);if(D>1500.)discard;vec2 w=max(fwidth(vU),vec2(1e-3));float y=vU.y,p=ln(fract(vU.x/3.)*3.-1.5,.035,w.x)*step(y,2.6);p=max(p,ln(y-2.35,.03,w.y));
 vec2 g=vec2(vU.x+y,vU.x-y)/.075;float q=max(w.x,w.y)/.075;float mesh=y<2.35?mix(max(step(.86,fract(g.x)),step(.86,fract(g.y))),.26,smoothstep(.25,.8,q)):0.;for(int k=uZ;k<3;k++)mesh=max(mesh,ln(y-2.5-.15*float(k),.012,w.y));float a=max(p,mesh*.85);
 vec2 j=gl_FragCoord.xy;if(a<.06+.8*fract(52.98*fract(dot(floor(j),vec2(.0671,.00584)))))discard;gl_FragColor=vec4(aerial(lit(vec3(.36,.37,.37),vP,vec3(0.,1.,0.),1.),uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.fence = m;
  };
  /* ================= which stands are taken ================= */
  const take = () => {
    const R = RNG(2024),
      want = { B: 0.72, M: 0.5, K: 0.35 };
    const my = STD.find((s) => s.mine);
    homes();
    for (const s of STD) {
      if (s.mine || s.home) continue;
      const near = s.pier === 'B' && Math.abs(s.b - my.b) < 80 && Math.abs(s.a - my.a) < 5;
      s.used = near || R() < (want[s.pier] ?? 0.3) ? 1 : 0;
      s.liv = (R() * 12) | 0;
    }
    Ax.nused = STD.filter((s) => s.used).length;
  };
  /* ================= houses of the facade shader: they break like the city's ================= */
  /* the hash that picks a facade's colours, done in single precision like the card does; small seeds keep it exact */
  const fr = Math.fround,
    hh = (x, y) => {
      const a = fr(fr(x * fr(0.1031)) % 1),
        b = fr(fr(y * fr(0.1031)) % 1),
        d = fr(fr(a * fr(b + 33.33)) + fr(b * fr(a + 33.33)) + fr(a * fr(a + 33.33)));
      return fr(fr(fr(a + d) + fr(b + d)) * fr(a + d)) % 1;
    },
    took = new Set();
  /* a seed not used yet whose colours fall in the wanted ranges: r1 wall and roof, r2 glass, r3, r4 details */
  const seed = (...R) => {
    for (let i = 3; i < 620; i++) {
      if (took.has(i)) continue;
      const s = fr(i * 1.1e-4),
        v = fr(s * 977);
      if (R.every((q, k) => !q || ((h) => h >= q[0] && h < q[1])(hh(v, k + 1)))) {
        took.add(i);
        return s;
      }
    }
    return 0.02;
  };
  /* la along a, lb along b; y above the ground. rot turns it by quarters, so that the long side is the one with doors */
  const add = (a, b, la, lb, h, sd, st, y = 0, rot = 0) => {
    const p = W(a, b);
    rot ? City.add(p[0], p[1], lb, la, h, ANG + P2, sd, st, GY + y) : City.add(p[0], p[1], la, lb, h, ANG, sd, st, GY + y);
  };
  /* eight sides, inner radius r */
  const oct = (a, b, r, h, sd, st, y) => {
    const p = W(a, b);
    for (let k = 0; k < 4; k++) City.add(p[0], p[1], r * 2, r * 0.828, h + k * 0.05, ANG + (k * Math.PI) / 4, sd, st, GY + y);
  };
  const HOTEL = (Ax.HOTEL = []),
    SHED = (Ax.SHED = []);
  Ax.before = () => {
    const R = RNG(4127),
      GLASS = () => seed([0.46, 0.63], [0.53, 0.71], 0, [0.35, 1]),
      BLUE = () => seed([0.46, 0.63], [0.02, 0.33], 0, [0.35, 1]),
      GREEN = () => seed([0.46, 0.63], [0.35, 0.51], 0, [0.35, 1]),
      WHITE = () => seed([0.02, 0.3], 0, 0, [0.32, 1]),
      RIB = () => seed([0.45, 0.59], [0.5, 1], 0, [0.32, 1]),
      plant = (a, b, la, lb, y, sd, n) => {
        for (let i = 0; i < n; i++)
          add(a + (R() - 0.5) * la * 0.8, b + (R() - 0.5) * lb * 0.55, 5 + R() * 9, 4 + R() * 5, 2 + R() * 2.4, sd, 7, y);
      };
    /* ---- halls along the horseshoe, piers and heads: [name, facade of the hall, of the pier, storeys] ---- */
    const F = {
      1: [GLASS(), 4, WHITE(), 3, 3],
      2: [RIB(), 5, GLASS(), 4, 3],
      3: [BLUE(), 4, GLASS(), 4, 4],
      4: [WHITE(), 3, GREEN(), 4, 3],
      5: [GREEN(), 4, WHITE(), 3, 4],
      6: [RIB(), 5, BLUE(), 4, 3],
      7: [GLASS(), 4, RIB(), 5, 3],
    };
    for (const [n, s, a] of PIER) {
      const [s1, t1, s2, t2, fl] = F[n],
        H = fl * 4.1,
        len = 222;
      for (const f of [-1, 1]) {
        const x = a + (f * len) / 4;
        add(x, s * 192, len / 2, 40, 5.6, s1, 6);
        add(x, s * 191, len / 2, 46, H, s1, t1, 5.6);
        add(x, s * 188, len / 2 + 0.6, 54, 1.1, s1, 7, 5.6 + H);
        plant(x, s * 194, len / 2, 40, 6.7 + H, s1, 4);
      }
      add(a, s * 176, 26, 14, 5, s1, 4, 6.7 + H);
      for (const k of [0, 1]) {
        const b = s * (214 + 45 + k * 90);
        add(a, b, 30, 90, 5, s2, 6, 0, 1);
        add(a, b, 35, 90, 8.2, s2, t2, 5, 1);
        add(a, b, 38, 90.5, 0.8, s2, 7, 13.2, 1);
        add(a, b, 7, 74, 2, s1, 4, 14, 1);
        plant(a + (k ? 11 : -11), b, 8, 80, 14, s2, 3);
      }
      oct(a, s * 430, 37, 5, s2, 6, 0);
      oct(a, s * 430, 41, 9.2, s2, t2, 5);
      oct(a, s * 430, 44, 0.9, s2, 7, 14.2);
      oct(a, s * 430, 15, 4.2, s1, 4, 15.1);
    }
    /* ---- the international terminal closes the horseshoe: a high hall, and a long concourse behind it ---- */
    const b1 = GLASS(),
      b2 = BLUE();
    for (const k of [-1, 0, 1]) {
      add(1532, k * 78, 114, 78, 5.6, b1, 6);
      add(1532, k * 78, 114, 78, 16.4, b1, 4, 5.6);
    }
    for (let k = 0; k < 6; k++) {
      const b = -430 + 143.33 * (k + 0.5);
      add((BI[0] + BI[1]) / 2, b, 46, 143.33, 5.6, b2, 6, 0, 1);
      add((BI[0] + BI[1]) / 2, b, 50, 143.33, 12.3, b1, 4, 5.6, 1);
      const m = -430 + 143.33 * (k + 0.5);
      add((MS[0] + MS[1]) / 2, m, 38, 143.33, 5.6, b2, 6, 0, 1);
      add((MS[0] + MS[1]) / 2, m, 42, 143.33, 12.3, b2, 4, 5.6, 1);
      add((MS[0] + MS[1]) / 2, m, 47, 143.6, 1, b2, 7, 17.9, 1);
      add((MS[0] + MS[1]) / 2, m, 14, 128, 3.4, b1, 4, 18.9, 1);
    }
    /* ---- hotels along the avenue, some with a lower wing ---- */
    [
      [-935, 1, 74, 24, 13, 3],
      [-800, 1, 30, 40, 16, 2],
      [-655, 1, 84, 22, 11, 3],
      [-530, 1, 36, 36, 15, 4],
      [-300, 1, 78, 24, 12, 5],
      [-150, 1, 46, 30, 17, 4],
      [-10, 1, 60, 24, 9, 2],
      [-920, -1, 40, 40, 17, 4],
      [-770, -1, 88, 22, 12, 2],
      [-600, -1, 60, 26, 14, 3],
      [-310, -1, 40, 34, 18, 5],
      [-170, -1, 90, 24, 10, 3],
      [-20, -1, 52, 28, 13, 4],
    ].forEach(([a, s, la, lb, fl, st], i) => {
      const sd = st === 4 ? [GLASS, BLUE, GREEN][i % 3]() : st === 5 ? RIB() : seed([0, i % 2 ? 0.28 : 0.6], 0, 0, [0.32, 1]),
        fh = st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1,
        h = fl * fh;
      add(a, s * 66, la + 16, lb + 18, 8.2, sd, st === 4 ? 4 : 3, 0);
      add(a, s * 66, la, lb, h, sd, st, 8.2);
      add(a, s * 66, la * 0.5, lb * 0.5, 4, sd, 7, 8.2 + h);
      HOTEL.push({ a, b: s * 66, la, lb, h: 8.2 + h, s, i, st });
    });
    /* ---- cargo: long sheds with doors on both sides, an office at the end ---- */
    for (let i = 0; i < 5; i++) {
      const a = 300 + i * 335,
        sd = seed([[0, 0.3], [0.42, 0.58], [0.1, 0.38], [0.65, 1], [0.44, 0.6]][i], 0, 0, [0.2, 1]);
      for (let k = 0; k < 3; k++) add(a + 4 + k * 100, TA - 164, 99.5, 58, 13 + (i % 2) * 2, sd, 6);
      add(a + 262, TA - 170, 24, 40, 18.5, WHITE(), 3);
      SHED.push([a - 46, a + 254, TA - 135, TA - 193, 13 + (i % 2) * 2]);
    }
    /* ---- the fire station: bays with a tower for the hoses ---- */
    {
      const sd = seed([0.02, 0.27], 0, 0, [0.32, 1]);
      add(2100, TA - 96, 112, 30, 3.8 * 2, sd, 3, 0.1);
      add(2036, TA - 98, 16, 24, 11.4, sd, 3);
      add(2160, TA - 98, 7, 7, 19, sd, 3);
    }
    /* ---- power plant, offices and stores on the way to the hangars, a hall for the hire cars ---- */
    add(300, 236, 60, 34, 11.1, seed([0.42, 0.56], 0, 0, [0.35, 1]), 2);
    add(250, -300, 54, 60, 9, seed([0, 0.3], 0, 0, [0.2, 1]), 6);
    add(-735, 330, 120, 30, 11.4, WHITE(), 3);
    add(-160, -362, 140, 34, 8.2, GREEN(), 4);
    for (let i = 0; i < 4; i++) add(2470 + (i % 2) * 70, 60 + i * 60, 48, 30, 9 + (i % 3) * 4, seed([0, 0.6], 0, 0, [0.3, 1]), i % 2 ? 6 : 2);
    add(2350, 470, 60, 26, 11.4, WHITE(), 3);
  };
  /* ================= everything of steel, sheet and concrete: boxes with a surface each. They break with struct.js ================= */
  /* surfaces: 0 paint, 1 ribbed sheet, 2 concrete, 3 glass with frames, 4 lamp, 5 rubber and grille, 6 roof skin, 7 wall with a row of windows,
     8 screen, 9 roller door, 10 black and yellow, 11 lit letter, 12 car park */
  const smat = (model) => {
    const vs = model
      ? City.shaders.VCOM +
        `attribute float aM;attribute vec4 aU;varying vec3 vC;varying vec4 vU;flat varying float vM;
void main(){vM=aM>49.?aM-50.:aM;vC=aM>49.?color*instanceColor:color;vU=aU;vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`
      : City.shaders.VCOM +
        `attribute float aM;varying vec3 vC,vL,vH;flat varying float vM;flat varying vec3 vF;
void main(){vC=instanceColor;vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz,c=instanceMatrix[2].xyz;vec3 s=vec3(length(a),length(b),length(c));vH=s*.5;vL=position*s;vM=aM;vF=normal;
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(a/max(dot(a,a),1e-6)*normal.x+b/max(dot(b,b),1e-6)*normal.y+c/max(dot(c,c),1e-6)*normal.z);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fs =
        City.shaders.VCOM +
        (model ? 'varying vec4 vU;varying vec3 vC;flat varying float vM;\n#define MODEL\n' : 'varying vec3 vC,vL,vH;flat varying float vM;flat varying vec3 vF;') +
        `uniform float uPix;uniform vec4 uAo;
float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
float pul(float x,float w,float a){a=max(a,1e-4);float l=x-.5*a,h=x+.5*a;return clamp((floor(h)*w+min(fract(h),w)-floor(l)*w-min(fract(l),w))/a,0.,1.);}
void main(){vec3 n=normalize(vN),a=vC,V=vP-uCam,em=vec3(0.);float D=length(V);V/=D;if(!gl_FrontFacing)n=-n;float px=max(D*uPix/max(abs(dot(V,n)),.18),1e-3),m=floor(vM+.5),gl=.03;gL=log2(px);
 /* u along the face, v up it */
#ifdef MODEL
 vec2 q=vU.xy,h=vU.zw,e=h-abs(q);
#else
 vec3 f=abs(vF);vec2 q=f.y>.5?vL.xz:f.x>.5?vL.zy:vL.xy,h=f.y>.5?vH.xz:f.x>.5?vH.zy:vH.xy,e=h-abs(q);
#endif
 float side=1.-step(.5,abs(n.y)),n1=FB(vP.xz*.9+vP.y*.7,.6),w=0.;
 float ao=skyAO(vP,n);ao*=mix(1.,.55+.45*smoothstep(0.,1.6,vP.y-4.),side);
 if(m<.5){a*=1.-.22*bx(fract(q.x/2.4)*2.4-1.2,.014,px)*step(2.5,h.x);a*=.93+.12*n1;gl=.06;}
 else if(m<1.5){/* ribs: light on one flank, shade on the other */float ph=q.x/.32*6.2832,k=smoothstep(.55,.1,px/.32);n=normalize(n+(normalize(vec3(-n.z,.001,n.x))*(1.-abs(n.y))+vec3(1.,0.,0.)*step(.7,abs(n.y)))*clamp(cos(ph)*1.8,-1.,1.)*.42*k);a*=.93+.1*clamp(sin(ph)*2.,-1.,1.)*k;a*=.86+.26*n1;a*=1.-.25*bx(fract(q.y/3.)*3.-1.5,.02,px);}
 else if(m<2.5){a*=.74+.44*n1;a*=1.-.2*max(bx(fract(q.x/3.6)*3.6-1.8,.015,px)*step(2.,h.x),bx(fract(q.y/2.4)*2.4-1.2,.015,px)*step(1.3,h.y));a*=1.-.28*side*smoothstep(.5,.85,VN(vec2(q.x*1.3+vP.z*.0,q.y*.09),1.))*smoothstep(-.4,1.,q.y/h.y);}
 else if(m<3.5||m>6.5&&m<7.5){float s=1.5,t=m<3.5?h.y*2./max(1.,floor(h.y*2./2.2+.5)):h.y*2.;float fr=max(bx(fract(q.x/s+.5)*s-s*.5,.045,px),m<3.5?bx(fract((q.y+h.y)/t+.5)*t-t*.5,.05,px):0.);
  if(m>6.5){a*=.84+.24*pul(q.x/.4,.5,px/.4);w=side*bx(q.y-.25*h.y,.32*h.y,px)*pul(q.x/s-.2,.6,px/s)*step(.7,h.x);}else w=(1.-fr)*step(.02,min(e.x,e.y)+.02);
  float id=h1(floor(vec2(q.x/s+.5,q.y/t))+floor(vP.xz*.02));vec3 R=reflect(V,normalize(n+(vec3(id,h1(vec2(id,2.)),h1(vec2(id,5.)))-.5)*.012));float F=.09+.91*pow(1.-max(dot(-V,n),0.),5.);
  vec3 g=mix(vec3(.02,.024,.026)*(uSide+uAmb),skyL(vec3(R.x,max(R.y,.01),R.z)),F*(R.y<0.?.35:1.))+vec3(1.,.86,.66)*uNt*uNt*(.1+.14*id)*(m>6.5?1.:.8);em+=g*w;}
 else if(m<4.5){em+=a*(uNt*uNt*7.+.05)*step(.0,1.);a*=.8;}
 else if(m<5.5){a*=.7+.4*n1;a*=.75+.35*pul(q.y/.12,.6,px/.12);}
 else if(m<6.5){a*=.82+.3*n1;a*=1.-.16*max(bx(fract(q.x/2.)*2.-1.,.02,px),bx(fract(q.y/9.)*9.-4.5,.03,px));gl=.05;}
 else if(m<8.5){vec2 g=(q/h)*.5+.5,c=floor(g*vec2(9.,6.));float t=step(.34,h1(c+floor(vP.xz)));vec3 k=h1(floor(vP.xz*2.)+c.yy)<.6?vec3(.1,.75,.4):vec3(.9,.6,.15);em+=(vec3(.012,.03,.045)+k*.12*t*step(.2,fract(g.y*6.))*step(.12,fract(g.x*9.)))*(.25+uNt*1.1);a=vec3(.02);}
 else if(m<9.5){a*=.72+.4*pul(q.y/.28,.6,px/.28);a*=.9+.18*n1;}
 else if(m<10.5){a=mix(vec3(.55,.4,.03),vec3(.03),pul((q.x+q.y)/1.2,.5,px*1.5/1.2));}
 else if(m<11.5){em+=a*(uNt*uNt*.75+.0);a*=.95+.08*n1;gl=.05;}
 else{/* deck of a car park: bays, arrows' lanes, tyre marks */a*=.66+.4*n1;if(n.y>.5){float v=q.y+h.y,f=min(v,2.*h.y-v);float r=v<5.6?v:abs(v-22.2)<5.6?abs(v-22.2):abs(v-46.)<4.6?abs(v-46.):9.;a=mix(a,vec3(.62),bx(fract(q.x/2.75)*2.75-1.37,.05,px)*step(r,5.6)*.8);a*=1.-.25*step(5.6,r)*smoothstep(.4,.8,FB(vP.xz*vec2(1.),.2));a*=1.-.25*smoothstep(.6,.85,FB(vP.xz+7.,.7));}}
 float bk=burnt(vP);a*=1.-.94*bk;if(uWet>0.)a*=1.-.35*uWet*max(n.y,0.);float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,mix(1.,ao,.7),sv);
 if(w<.5&&m!=2.){vec3 R=reflect(V,n);float F=gl*(.3+3.*pow(1.-max(dot(-V,n),0.),5.));c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z)),clamp(F,0.,.5));c+=uSunC*sv*gl*1.6*pow(max(dot(R,uSun),0.),60.);}
 c=mix(c,vec3(0.),w)+em*(1.-.95*bk);
 /* the floodlights of the aprons fall on everything that stands there */
 if(uNt>.2&&m!=4.){vec2 o=vP.xz-uAo.xy,z=vec2(dot(o,uAo.zw),dot(o,vec2(-uAo.w,uAo.z)));float r=smoothstep(620.,480.,abs(z.y))*smoothstep(120.,300.,z.x)*smoothstep(2600.,2300.,z.x);r=max(r,smoothstep(120.,60.,abs(z.y+1110.))*smoothstep(200.,300.,z.x)*smoothstep(2250.,2100.,z.x)*.8);c+=a*vec3(1.,.9,.74)*uNt*uNt*r*(.07+.11*max(n.y,0.)+.08*side)*exp(-max(vP.y-22.,0.)/9.)*(1.-w);}
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
    return G.mat(vs, fs, { vc: !!model, side: model ? THREE.DoubleSide : THREE.FrontSide, u: { uPix: City.pix, uAo: { value: V4(OX, OZ, ux, uz) } } });
  };
  let o, MT;
  const box = (a, b, la, lb, h, c, y = 0, m = 0, r = 0) => {
      const p = W(a, b);
      o.box(p[0], GY + y + h / 2, p[1], la, h, lb, ANG + r, c);
      MT.push(m);
    },
    bar = (a0, b0, y0, a1, b1, y1, t, c, m = 0, t2) => {
      const p = W(a0, b0),
        q = W(a1, b1);
      o.beam(V3(p[0], GY + y0, p[1]), V3(q[0], GY + y1, q[1]), t, c, t2);
      MT.push(m);
    },
    /* only its height counts, for shade and reflections; its parts are hit one by one */
    soft = (a, b, la, lb, h, y = 0, r = 0) => {
      const p = W(a, b);
      City.soft(p[0], p[1], la, lb, h, ANG + r, GY + y);
    };
  const WHT = '#dfe3e3',
    CON = '#a8a39a',
    STL = '#8d9599',
    DRK = '#2a2f33';
  /* ---------- a boarding bridge: from the wall w metres ahead of the nose wheel to the door; k 0 the front door, 1 the second */
  const bridge = (s, w, k) => {
    const fa = s.da,
      fb = s.db,
      la = s.db,
      lb = -s.da,
      P = (x, y) => [s.a + fa * x + la * y, s.b + fb * x + lb * y],
      an = Math.atan2(fb, fa),
      yr = s.w ? 22 + k * 7 : 13.5,
      f0 = 5.1,
      f1 = s.w ? 5 : 3.5,
      R = P(w - 3.4, yr),
      dx = s.w ? -12.2 * k - 0.4 : 0,
      E = s.used ? P(dx, s.w ? 5.6 : 4.4) : P(3.6, s.w ? 13 + k * 4 : 8.5),
      l = Math.hypot(E[0] - R[0], E[1] - R[1]),
      ua = (E[0] - R[0]) / l,
      ub = (E[1] - R[1]) / l,
      at = (t) => [R[0] + ua * t, R[1] + ub * t],
      yy = (t) => mix(f0, f1, t / l),
      T1 = Math.atan2(ub, ua);
    const X = P(w - 0.6, yr);
    box(X[0], X[1], 5.4, 3, 3.1, '#d5dadb', f0 - 0.2, 7, an);
    for (const r of [0, 0.785]) box(R[0], R[1], 3.7, 3.7, 3.5, '#c4cacc', f0 - 0.35, r ? 0 : 1, T1 + r);
    box(R[0], R[1], 1.1, 1.1, f0 - 0.3, STL, 0, 0, T1);
    const m = l * 0.56,
      c = (t0, t1, wd, ht, q, y) => {
        const A = at(t0),
          B = at(t1);
        bar(A[0], A[1], yy(t0) + y, B[0], B[1], yy(t1) + y, wd, q, 7, ht);
      };
    c(1.6, m + 1, 2.7, 2.75, '#dde2e3', 1.45);
    c(m, l - 1.2, 3.1, 3.1, '#d3d9da', 1.5);
    /* cab with its bellows */
    const Ca = at(l - 0.4),
      Cb = E;
    box(Ca[0], Ca[1], 3.9, 3.9, 3.5, '#c9cfd1', f1 - 0.2, 0, an);
    const by = P(dx, s.w ? 3.5 : 2.5);
    if (s.used) box((Cb[0] + by[0]) / 2 - la * 0.2, (Cb[1] + by[1]) / 2 - lb * 0.2, 3.5, 2, 3, DRK, f1, 5, an);
    /* the lift under the outer tunnel: two posts, an axle, twin wheels */
    const g = at(l - 5.4);
    for (const v of [-1, 1]) {
      box(g[0] - ub * v * 1.75, g[1] + ua * v * 1.75, 0.34, 0.34, yy(l - 5.4) + 0.4, '#c9a227', 0.5, 0, T1);
      box(g[0] - ub * v * 1.1, g[1] + ua * v * 1.1, 1.1, 0.5, 1.1, '#17191b', 0, 5, T1);
    }
    box(g[0], g[1], 0.6, 3.9, 0.5, STL, 0.7, 0, T1);
    /* stairs down to the apron, and the air unit slung below */
    const t = at(l - 2.6),
      b = at(l - 9);
    bar(t[0] - ub * 2.3, t[1] + ua * 2.3, yy(l - 2.6), b[0] - ub * 2.3, b[1] + ua * 2.3, 0.2, 1, STL, 5, 0.22);
    const u = at(m * 0.6);
    box(u[0], u[1], 2.6, 1.7, 1.2, '#b9c0c3', yy(m * 0.6) - 1.4, 5, T1);
  };
  /* ================= the upper level of the horseshoe: departures ================= */
  const deck = (LT) => {
    const D = 154.5,
      half = 13.5,
      w = walk([[236, 36], [330, 62], [424, D], [1444, D], [1444, -D], [424, -D], [330, -62], [236, -36]], [90, 90, 62, 62, 90, 90], 5),
      p = [],
      s = [],
      y = [],
      q = w.ab,
      L = w.L,
      /* an even slope, eased at the top */
      ease = (t) => (t < 0 ? 0 : t < 0.75 ? t / 0.875 : t < 1 ? 1 - ((1 - t) * (1 - t)) / 0.4375 : 1),
      up = (v) => GY + 0.1 + 6.2 * ease(Math.min(v, L - v) / 165);
    for (let i = 0; i < q.length; i++) {
      const n = i ? Math.max(1, Math.ceil((q[i][2] - q[i - 1][2]) / 12)) : 1;
      for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
        const t = i ? k / n : 0,
          A = q[Math.max(0, i - 1)],
          B = q[i],
          v = mix(A[2], B[2], t);
        p.push(W(mix(A[0], B[0], t), mix(A[1], B[1], t)));
        s.push(v);
        y.push(up(v));
      }
    }
    let i = 0;
    const g = City.ribbon(p, half, () => y[i++], 1.25),
      m = new THREE.Mesh(
        g,
        G.mat(
          City.shaders.VCOM + `attribute vec4 aR;varying vec4 vRd;varying float vS2;attribute float aS;void main(){vP=position;vN=normal;vRd=aR;vS2=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
          '#define WAY\n' +
            City.shaders.VCOM +
            Surfaces.glsl +
            City.shaders.GCAR +
            `varying vec4 vRd;varying float vS2;
float sq(float x){return x*x;}
void main(){vec3 n=normalize(vN),a=vec3(.4,.392,.37),em=vec3(0.);float s=vS2,t=vRd.x,W=vRd.y,px=max(length(fwidth(vP.xz))*.7,1e-3);gL=log2(px);
 /* driven one way round, the halls always on the right: v from the inner parapet, five lanes, then the pavement */
 if(n.y>.6){a=vec3(.07,.071,.074)*(.75+.5*FB(vP.xz,.3));float v=W+t,mk=0.;for(int k=uZ;k<5;k++)mk=max(mk,bx(v-1.-3.6*float(k),.075,px)*(k==0?1.:bx(fract(s/12.)*12.-2.,2.,px)));a=mix(a,vec3(.66),mk*.9);
  float side=clamp((v-19.2)/px+.5,0.,1.);vec3 pv=vec3(.37,.36,.335)*(.82+.32*FB(vP.xz,.7));pv*=1.-.25*max(bx(fract(s/1.5)*1.5-.75,.02,px),bx(fract(v/1.5)*1.5-.75,.02,px));pv=mix(pv,vec3(.52,.4,.04),bx(v-19.55,.3,px)*.8);a=mix(a,pv,side);
  vec2 dir=normalize(vRd.zw);if(px<9.&&v>1.&&v<19.){float li=floor((v-1.)/3.6);lane(s,fract((v-1.)/3.6)*3.6-1.8,li+7.,li>3.5?.8:.34,li>3.5?.0:7.,px,dir,a,em);}
  em+=a*vec3(1.,.84,.62)*uNt*uNt*(.16+.5*exp(-sq(fract(s/24.)*24.-12.)/50.)*smoothstep(6.,22.,v));
 }else{a*=.8+.35*FB(vec2(s,vP.y*2.),.4);a*=1.-.3*bx(fract(s/12.)*12.-6.,.03,px);if(n.y<-.6)em+=vec3(1.,.86,.62)*uNt*uNt*(.05+1.4*bx(abs(t)-6.,.14,px)*bx(fract(s/6.)*6.-3.,1.1,px));}
 a*=1.-.94*burnt(vP);if(uWet>0.)a*=1.-.4*uWet*max(n.y,0.);
 gl_FragColor=vec4(aerial(lit(a,vP,n,mix(1.,skyAO(vP,n),.6))+em,uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
    m.frustumCulled = !1;
    City.group.add(m);
    const cut = [0];
    for (let k = 1; k < p.length - 1; k++) if (s[k] - s[cut.at(-1)] > 34) cut.push(k);
    cut.push(p.length - 1);
    Ax.way = St.way(m, p, s, y, half, cut, {});
    /* columns under it: a frame at every joint, which carries the spans on both sides, and one in between */
    const frame = (k, g) => {
      const c = LC(...p[k]),
        d = LC(...p[Math.max(0, k - 1)]),
        e = LC(...p[Math.min(p.length - 1, k + 1)]),
        l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1,
        ua = (e[0] - d[0]) / l,
        ub = (e[1] - d[1]) / l,
        h = y[k] - GY - 1.2;
      if (h < 2.2) return;
      o.grp(g + k);
      for (const t of [-11.6, 11.6]) box(c[0] - ub * t, c[1] + ua * t, 1.3, 1.3, h, '#aaa69c', 0, 2, Math.atan2(ub, ua));
      box(c[0], c[1], 1.5, 25.5, 0.9, '#a5a198', h - 0.6, 2, Math.atan2(ub, ua));
    };
    cut.forEach((k, i) => {
      if (!i || i === cut.length - 1) return;
      frame(k, 'q');
      if (i < cut.length - 2) frame((k + cut[i + 1]) >> 1, 'Q');
    });
    /* the forecourt between the road and the international hall */
    o.grp('plaza');
    for (let k = -3; k < 4; k++) box(1466, k * 33.5, 18, 33.4, 0.5, '#b7b3a8', 5.75, 2);
    for (let k = -3; k <= 3; k++) box(1470, k * 33.5, 1.1, 1.1, 5.7, '#aaa69c', 0, 2);
    /* canopies over the kerb: white portals with a skin between them, thin blades of light on the front */
    for (const [n, sd, a] of PIER) {
      for (const f of [-1, 1]) {
        o.grp('k' + n + f);
        for (let k = 0; k < 5; k++) {
          const x = a + f * (12 + k * 22);
          box(x, sd * 167.2, 0.6, 0.6, 9, '#eef0ef', 6.4);
          bar(x, sd * 167.4, 15.2, x, sd * 146.5, 17.4, 0.45, '#eef0ef', 0, 0.9);
          if (k < 4) {
            bar(x + f * 11, sd * 166.6, 15.5, x + f * 11, sd * 147.4, 17.5, 21.6, '#dfe8ea', 6, 0.16);
            box(x + f * 11, sd * 164, 20, 0.3, 0.14, '#fff1d6', 15, 4);
          }
        }
        for (let k = 0; k < 9; k++) box(a + f * (6 + k * 12), sd * 167.3, 0.22, 0.8, 11.5, k % 3 ? '#cfe0ea' : '#7fb6e8', 6.3, 11);
      }
    }
    void LT;
  };
  /* ================= hangars, tanks, aerials, masts, fences ================= */
  const HANG = (Ax.HANG = [
    [-425, 160],
    [-225, 160],
  ]);
  const misc = (LT) => {
    const lt = (a, b, y, c, i, z, k = 0, ph = 0) => {
      const p = W(a, b);
      LT(p[0], GY + y, p[1], c, i, z, k, ph);
    };
    /* ---- two hangars: frames with sheets on them, hollow, the doors half open ---- */
    HANG.forEach(([b, wd], h) => {
      const a0 = 2420,
        dp = 118,
        ht = 31,
        n = 10,
        m = 9,
        roof = (u) => ht + 8.5 * (1 - u * u);
      o.grp('h' + h);
      for (let i = 0; i < n; i++) {
        const x = a0 + (dp * (i + 0.5)) / n;
        for (const s of [-1, 1])
          for (const y of [0, 1]) box(x, b + (s * wd) / 2, dp / n, 0.45, ht / 2, y ? '#d3d8d9' : ['#9aa6ad', '#8fa3ad'][h], (y * ht) / 2, 1);
      }
      for (let j = 0; j < m; j++) {
        const v0 = b - wd / 2 + (wd * j) / m,
          v1 = v0 + wd / m,
          v = (v0 + v1) / 2,
          r0 = roof((j / m) * 2 - 1),
          r1 = roof(((j + 1) / m) * 2 - 1),
          lo2 = Math.min(r0, r1);
        for (const y of [0, 1]) box(a0 + dp, v, 0.45, wd / m, y ? (r0 + r1) / 2 - ht / 2 : ht / 2, y ? '#d3d8d9' : '#9aa6ad', (y * ht) / 2, 1);
        /* doors in leaves of eighteen metres, three of them pushed aside */
        const open = h ? j > 2 && j < 6 : j > 3 && j < 7,
          d = open ? (j < 5 ? (h ? 2 : 3) : h ? 6 : 7) : j;
        box(a0 - 0.8 - (open ? 0.9 + (j % 2) : 0) * 0.9, b - wd / 2 + (wd * (d + 0.5)) / m, 0.5, wd / m, ht - 4, j % 2 ? '#dde1e1' : '#d2d8d9', 0, 9);
        /* the front above them, cut to the curve */
        box(a0, v, 1.2, wd / m, lo2 - ht + 4, '#eceeed', ht - 4, 0);
        bar(a0, v0, r0 - 0.9, a0, v1, r1 - 0.9, 1.2, '#eceeed', 0, 2.4);
        for (let i = 0; i < 8; i++) bar(a0 + (dp * (i + 0.5)) / 8, v0, r0, a0 + (dp * (i + 0.5)) / 8, v1, r1, dp / 8, j % 3 === 1 && i % 2 ? '#a9c0c9' : '#c5cbcd', j % 3 === 1 && i % 2 ? 3 : 6, 0.4);
        for (let i = 0; i <= 4; i++) bar(a0 + 2 + ((dp - 4) * i) / 4, v0, r0 - 1.1, a0 + 2 + ((dp - 4) * i) / 4, v1, r1 - 1.1, 0.9, '#7b8589', 0, 1.7);
      }
      for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) box(a0 + 2 + ((dp - 4) * i) / 4, b + s * (wd / 2 - 1), 1, 1, ht - 0.6, '#7b8589', 0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) box(a0 + 2 + ((dp - 4) * (i + 1)) / 4, b - 55 + j * 36, 2, 2, 0.3, '#fff2dc', roof((-55 + j * 36) / (wd / 2)) - 2.2, 4);
      for (let i = 0; i < 14; i++) box(a0 + 14 + ((i * 37) % 95), b + (i % 2 ? 1 : -1) * (60 + (i % 5) * 3), 3 + (i % 3) * 2, 2.4, 1.6 + (i % 4) * 0.5, ['#c9a227', '#3f6d9a', '#c9cdce', '#9a4636'][i % 4], 0);
      box(a0 - 1.4, b, 0.3, 62, 6, ['#16305c', '#7d1428'][h], ht - 2.8, 0);
      soft(a0 + dp / 2, b, dp, wd, ht + 5);
    });
    /* ---- fuel farm: tanks in walled yards, pipes between them ---- */
    for (let i = 0; i < 8; i++) {
      const a = 1130 + ((i / 2) | 0) * 62,
        b = -1650 - (i % 2) * 66,
        r = 21,
        ht = 15,
        n = 24;
      o.grp('t' + i);
      for (let k = 0; k < n; k++) {
        const t = (k * TAU) / n,
          l = 2 * r * Math.tan(Math.PI / n) * 1.03;
        for (const y of [0, 1]) box(a + Math.cos(t) * r, b + Math.sin(t) * r, 0.35, l, ht / 2, y ? '#eef0ef' : '#e6e9e8', (y * ht) / 2, 0, t);
        if (k < 9) bar(a + Math.cos(t) * (r + 0.7), b + Math.sin(t) * (r + 0.7), k * 1.7, a + Math.cos(t + TAU / n) * (r + 0.7), b + Math.sin(t + TAU / n) * (r + 0.7), (k + 1) * 1.7, 0.8, '#8b9296', 5, 0.15);
      }
      for (let k = 0; k < 6; k++) box(a, b, r * 2.02, r * 0.54, 0.4 + k * 0.03, '#e9ecea', ht + 0.02 * k, 0, (k * Math.PI) / 6);
      for (const [u, v, x, z] of [
        [0, 1, 62, 0.4],
        [0, -1, 62, 0.4],
        [1, 0, 0.4, 66],
        [-1, 0, 0.4, 66],
      ])
        box(a + u * 31, b + v * 33, x, z, 1.7, '#a9a59b', 0, 2);
      soft(a, b, r * 1.8, r * 1.8, ht);
    }
    o.grp('pipe');
    for (let i = 0; i < 4; i++) box(1224, -1683 + i * 0.7 - 1, 250, 0.4, 0.4, '#b9bec0', 0.8 + (i % 2) * 0.1);
    /* ---- aerials of the instrument landing system: a row of arrow shapes behind each end, a mast beside the touchdown point ---- */
    const loc = (r, s, k) => {
      const at = (d, v) => LC(r.a[0] + r.ux * d - r.uz * v, r.a[1] + r.uz * d + r.ux * v);
      o.grp('i' + k);
      for (let i = -9; i <= 9; i++) {
        const p = at(s, i * 2.3),
          q = at(s - Math.sign(s) * 1.5, i * 2.3);
        box(p[0], p[1], 0.12, 0.12, 2.6, '#e2571e', 0);
        bar(p[0], p[1], 2.6, q[0], q[1], 2.6, 0.1, '#e8e4dc');
        box(p[0], p[1], 0.9, 1.5, 0.08, '#e2571e', 2.6);
      }
      const h = at(s, 32);
      box(h[0], h[1], 5, 3.4, 2.8, '#e8e4dc', 0, 1);
    };
    [
      [R34R, R34R.L + 168, 0],
      [R34R, -150, 1],
      [R34L, R34L.L + 170, 2],
      [R34L, -190, 3],
      [YR, YR.L + 110, 4],
      [XR, XR.L + 200, 5],
    ].forEach((q) => loc(...q));
    const slope = (r, end, sd, k) => {
      const d = end ? r.L - 330 : 330,
        p = LC(r.a[0] + r.ux * d - r.uz * sd, r.a[1] + r.uz * d + r.ux * sd);
      o.grp('s' + k);
      for (let i = 0; i < 6; i++) box(p[0], p[1], 0.55, 0.55, 2.9, i % 2 ? '#efece4' : '#d8431c', i * 2.9);
      for (const y of [4.6, 9.2, 13.8]) box(p[0] + (end ? 0.5 : -0.5), p[1], 0.4, 3, 0.5, '#efece4', y);
      box(p[0] + 4, p[1] + 3, 4, 3, 2.8, '#e8e4dc', 0, 1);
      lt(p[0], p[1], 17.8, '#ff2a14', 3, 1.3, 1);
    };
    slope(R34R, 0, 128, 0);
    slope(R34R, 1, 128, 1);
    slope(R34L, 0, -128, 2);
    slope(R34L, 1, -128, 3);
    /* ---- the radar on its lattice; the aerial itself turns (turn) ---- */
    {
      const [a, b] = (Ax.radar = [2330, -1420]);
      o.grp('radar');
      for (let i = 0; i < 4; i++)
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const y0 = i * 5.5,
            k0 = mix(3.4, 2.2, i / 4),
            k1 = mix(3.4, 2.2, (i + 1) / 4);
          bar(a + u * k0, b + v * k0, y0, a + u * k1, b + v * k1, y0 + 5.5, 0.34, '#d8431c');
          bar(a + u * k0, b + v * k0, y0, a - v * k1, b + u * k1, y0 + 5.5, 0.16, '#efece4');
          bar(a + u * k1, b + v * k1, y0 + 5.5, a - v * k1, b + u * k1, y0 + 5.5, 0.18, '#efece4');
        }
      box(a, b, 6, 6, 0.5, '#cfd4d5', 22);
      box(a, b, 1.6, 1.6, 2, '#cfd4d5', 22.5);
      box(a + 9, b, 9, 6, 4, '#e2dfd6', 0, 1);
      lt(a, b, 27.5, '#ff2a14', 4, 1.6, 1);
    }
    /* ---- floodlight masts ---- */
    FLOOD.forEach(([a, b, y, h, da, db], i) => {
      o.grp('f' + i);
      const t = Math.atan2(db, da),
        l = Math.hypot(da, db),
        ca = da / l,
        cb = db / l;
      box(a, b, y ? 0.35 : 0.55, y ? 0.35 : 0.55, h, '#9aa1a4', y, 0, t);
      box(a + ca * 0.3, b + cb * 0.3, 0.3, 4.6, 0.3, '#7d8589', y + h, 0, t);
      for (const v of [-1.7, -0.6, 0.6, 1.7]) box(a + ca * 0.6 - cb * v, b + cb * 0.6 + ca * v, 0.5, 0.9, 0.6, '#fff4e2', y + h - 0.5, 4, t);
      lt(a + ca * 0.9, b + cb * 0.9, y + h - 0.2, '#fff1da', 42, 1.7);
    });
    /* ---- lamps along the avenue, the lots and the horseshoe ---- */
    let n = 0;
    const lamp = (a, b, h, t, two) => {
      o.grp('l' + n++);
      box(a, b, 0.2, 0.2, h, '#868d90', 0);
      for (const s of two ? [-1, 1] : [1]) {
        const x = Math.cos(t) * s,
          z = Math.sin(t) * s;
        bar(a, b, h, a + x * 2.4, b + z * 2.4, h + 0.5, 0.12, '#868d90');
        box(a + x * 2.7, b + z * 2.7, 1, 0.4, 0.14, '#ffe2b4', h + 0.42, 4, t);
        lt(a + x * 2.7, b + z * 2.7, h + 0.3, '#ffd9a4', 11, 1.1);
      }
    };
    for (let a = -1120; a < 230; a += 50) lamp(a, 0, 11, P2, 1);
    for (const [a0, a1, b0, b1] of LOTS) for (let a = a0 + 40; a < a1; a += 78) for (const b of [mix(b0, b1, 0.27), mix(b0, b1, 0.75)]) lamp(a, b, 12, P2, 1);
    /* ---- fences against the blast of engines: leaning slats behind the ends of the runways ---- */
    const wall = (r, d, wd, k) => {
      const at = (e, v) => LC(r.a[0] + r.ux * e - r.uz * v, r.a[1] + r.uz * e + r.ux * v);
      o.grp('b' + k);
      const m = Math.round(wd / 4);
      for (let i = 0; i < m; i++) {
        const v = -wd / 2 + (i + 0.5) * 4,
          p = at(d, v),
          q = at(d + Math.sign(d) * 1.9, v);
        bar(q[0], q[1], 0, p[0], p[1], 0.1, 0.12, STL);
        for (let j = 0; j < 4; j++) {
          const e = at(d + Math.sign(d) * (0.35 * j), v),
            f = at(d + Math.sign(d) * (0.35 * j + 0.75), v);
          bar(e[0], e[1], 0.35 + j * 0.85, f[0], f[1], 1 + j * 0.85, 3.96, j % 2 ? '#e4e6e4' : '#d5532a', 0, 0.08);
        }
      }
    };
    wall(R34L, -118, 76, 0);
    wall(R34R, -118, 76, 1);
    /* ---- frames of the approach lights: on posts on land, on piles in the water ---- */
    for (const r of Pl.RW)
      for (const e of [0, 1]) {
        const c = e ? [r.b, 1] : [r.a, -1],
          N = Ax.appr(r, e);
        for (let i = 4; i <= N; i++) {
          const d = i * 30 * c[1],
            x = c[0][0] + r.ux * d,
            z = c[0][1] + r.uz * d,
            wet = City.cls(x, z) === 0,
            p = LC(x, z),
            t = Math.atan2((r.ux * rx + r.uz * rz), (r.ux * ux + r.uz * uz)),
            w = i === 10 ? 32 : 4.6;
          o.grp('a' + r.n + e + i);
          for (const v of i === 10 ? [-12, 0, 12] : [0]) box(p[0] - Math.sin(t) * v, p[1] + Math.cos(t) * v, wet ? 0.8 : 0.16, wet ? 0.8 : 0.16, wet ? 9 : 1.1, wet ? '#8f8c86' : '#d9762c', wet ? -8 : 0, wet ? 2 : 0, t);
          if (wet) box(p[0] - Math.cos(t) * 15, p[1] - Math.sin(t) * 15, 30, 1.4, 0.25, '#9a978f', 0.7, 2, t);
          box(p[0], p[1], 0.14, w, 0.14, '#d9762c', 1.1, 0, t);
        }
      }
    /* ---- wind socks ---- */
    Ax.sock = [];
    for (const r of Pl.RW)
      for (const e of [0, 1]) {
        const d = e ? r.L - 330 : 330,
          v = e ? 78 : -78,
          p = LC(r.a[0] + r.ux * d - r.uz * v, r.a[1] + r.uz * d + r.ux * v);
        o.grp('n' + r.n + e);
        box(p[0], p[1], 0.18, 0.18, 6.4, '#e8e8e4', 0);
        for (let i = 0; i < 5; i++) bar(p[0] + i * 0.72, p[1] + i * 0.55, 6.1 - i * 0.13, p[0] + (i + 1) * 0.72, p[1] + (i + 1) * 0.55, 5.97 - i * 0.13, 1 - i * 0.13, i % 2 ? '#f4f1ea' : '#e4501e', 0, 1 - i * 0.13);
      }
    /* ---- doors, tower and mast of the fire station ---- */
    o.grp('fire');
    for (let i = 0; i < 8; i++) {
      box(2100 - 49 + i * 14, TA - 80.8, 10.5, 0.35, 5.6, i === 3 ? '#33302e' : '#b3241c', 0.1, i === 3 ? 5 : 9);
      box(2100 - 42 + i * 14, TA - 80.6, 1.6, 0.6, 7.6, '#e2dfd6', 0.1, 2);
    }
    box(2100, TA - 80.4, 112, 0.5, 1.2, '#b3241c', 6.4);
    box(2160, TA - 98, 0.3, 0.3, 9, STL, 19);
    /* ---- goods in front of the sheds: containers on dollies, trailers at the doors behind ---- */
    const R = RNG(55);
    SHED.forEach(([a0, a1, , b1], i) => {
      for (let k = 0; k < 16; k++) {
        const a = a0 + 8 + ((a1 - a0 - 16) * k) / 15;
        if (R() < 0.3) continue;
        o.grp('c' + i + '_' + k);
        const c = ['#dfe1e0', '#c9cdce', '#b5432e', '#2f5d8c', '#d9b13a'][(R() * 5) | 0];
        box(a, b1 - 8, 2.5, 13, 2.8, c, 1.2, 1);
        box(a, b1 - 6, 2.2, 9, 0.9, '#22262a', 0.2, 5);
        if (R() < 0.6) {
          box(a, b1 - 16.8, 2.4, 2.6, 2.7, ['#e8e8e6', '#2b4f7c', '#a3261e'][(R() * 3) | 0], 0.6);
          box(a, b1 - 18.2, 2.1, 0.2, 1.1, '#161c20', 2, 3);
        }
      }
      for (let k = 0; k < 26; k++) {
        o.grp('d' + i + '_' + k);
        const a = mix(a0 + 6, a1 - 6, R()),
          b = b1 + 64 + R() * 5;
        box(a, b, 3.1, 2.3, 1.6, ['#c7cdd0', '#aeb7bb', '#d8dbd9', '#8fa0a8'][(R() * 4) | 0], 0.55, 1);
        box(a, b, 3.3, 2.5, 0.3, '#3a4045', 0.25, 5);
      }
    });
    Ax.slots = n;
  };
  /* how many bars of approach lights a runway end has; those over the next island stop at its shore */
  Ax.appr = (r, e) => (r === R34R ? (e ? 16 : 22) : r === R34L ? (e ? 16 : 22) : r === YR ? 14 : 14);
  const ROOFM = [];
  const steel = (LT) => {
    o = new City.Solid();
    MT = [];
    const R = RNG(909),
      grp = (k) => o.grp(k),
      lt = (a, b, y, c, i, z, k = 0, ph = 0) => {
        const p = W(a, b);
        LT(p[0], GY + y, p[1], c, i, z, k, ph);
      };
    /* ---- boarding bridges ---- */
    for (const s of STD) {
      if (s.pier === 'K') continue;
      grp('j' + s.n);
      const w = s.pier === 'B' || s.pier === 'M' ? 14 : s.head ? 12 : 12;
      bridge(s, w, 0);
      if (s.w) {
        grp('J' + s.n);
        bridge(s, w, 1);
      }
      /* the display that guides the captain in */
      grp('y' + s.n);
      box(s.a + s.da * (w - 0.5), s.b + s.db * (w - 0.5), 0.3, 1.5, 1.9, DRK, 6.4, 8, Math.atan2(s.db, s.da));
    }
    /* ---- roofs of the international terminal: long waves of white sheet, higher towards the road ---- */
    for (let k = 0; k < 7; k++) {
      const b = (k - 3) * 34.5,
        n = 14,
        H = [30, 34, 38, 41, 38, 34, 30][k];
      grp('w' + k);
      const wave = (t) => 23.5 + (H - 23.5) * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.18 + 0.02) * Math.PI * 0.86), 1.25);
      let q = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = mix(1452, 1604, t),
          y = wave(t);
        if (q) {
          bar(q[0], b, q[1], a, b, y, 33, i % 2 ? '#e9ecec' : '#e2e6e7', 6, 0.7);
          for (const v of [-15.6, 15.6]) bar(q[0], b + v, q[1] - 0.9, a, b + v, y - 0.9, 0.7, '#c4cacc', 0, 1.3);
        }
        q = [a, y];
      }
      for (const a of [1468, 1592]) for (const v of [-15.6, 15.6]) box(a, b + v, 0.9, 0.9, wave((a - 1452) / 152) - 0.4, '#cfd4d5', 0, 0);
    }
    /* the concourse behind it: ribs and a rounded skin */
    for (let k = 0; k < 24; k++) {
      const b = -430 + 860 * ((k + 0.5) / 24),
        n = 8;
      grp('v' + k);
      const arch = (t) => 18.4 + 6.4 * Math.pow(Math.sin(Math.PI * (0.06 + 0.86 * t)), 0.8);
      let q = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = mix(BI[0] - 6, BI[1] + 7, t),
          y = arch(t);
        if (q) {
          bar(q[0], b, q[1], a, b, y, 35.2, k % 4 === 1 ? '#c9d2d6' : '#e6e9ea', 6, 0.55);
          bar(q[0], b, q[1] - 0.6, a, b, y - 0.6, 0.6, '#c4cacc', 0, 0.9);
        }
        q = [a, y];
      }
      for (const v of [BI[0] - 2, BI[1] + 2]) box(v, b, 0.7, 0.7, arch((v - BI[0] + 6) / (BI[1] - BI[0] + 13)) - 0.2, '#cfd4d5', 0, 0);
    }
    /* ---- car parks inside the horseshoe: open decks, parapets, ramps' towers ---- */
    const PARK = (Ax.PARK = [
      [456, 612],
      [636, 792],
      [1112, 1252],
      [1276, 1412],
    ]);
    PARK.forEach(([a0, a1], i) => {
      for (const s of [-1, 1]) {
        const la = a1 - a0,
          n = 4,
          c = ['#b9b2a3', '#aeb0ad', '#c2b8a6', '#a9aaa6'][(i + (s > 0 ? 1 : 0)) % 4],
          cb = s * 76,
          lb = 100;
        grp('p' + i + s);
        for (let l = 1; l <= 5; l++) {
          const y = l * 3.3;
          for (let u = 0; u < n; u++) for (const v of [-0.25, 0.25]) box(a0 + (la * (u + 0.5)) / n, cb + v * lb, la / n, lb / 2, 0.45, c, y - 0.45, l === 5 ? 12 : 2);
          for (const v of [-1, 1]) {
            for (let u = 0; u < n; u++) box(a0 + (la * (u + 0.5)) / n, cb + (v * lb) / 2, la / n, 0.3, 1.45, c, y - 0.45, 2);
            for (let u = 0; u < 3; u++) box(v < 0 ? a0 : a1, cb + (u - 1) * (lb / 3), 0.3, lb / 3, 1.45, c, y - 0.45, 2);
          }
        }
        for (let u = 0; u <= 12; u++) for (const v of [-0.49, -0.17, 0.17, 0.49]) box(a0 + 0.6 + ((la - 1.2) * u) / 12, cb + v * lb, 0.8, 0.8, 16.4, c, 0, 2);
        for (const [u, v] of [
          [0.02, -0.52],
          [0.98, 0.52],
        ]) {
          box(a0 + la * u, cb + v * lb, 7, 6, 21, '#d8d4c9', 0, 2);
          box(a0 + la * u, cb + v * lb + Math.sign(v) * 3.05, 4, 0.2, 18, '#7f98a4', 1.5, 3);
        }
        for (let u = 0; u < 5; u++) {
          const a = a0 + la * (0.1 + 0.2 * u);
          box(a, cb, 0.3, 0.3, 7, STL, 16.5);
          box(a, cb, 0.5, 2.4, 0.2, '#fff0d8', 23.4, 4);
          lt(a, cb, 23.3, '#ffe6c0', 9, 1.2);
        }
        soft(a0 + la / 2, cb, la, lb, 17.6);
      }
    });
    /* ---- the upper road's columns, canopies and fins stand in deck() ---- */
    /* ---- the restaurant on crossed arches ---- */
    {
      const ca = 912,
        cb = 0,
        n = 22;
      grp('arch');
      for (let k = 0; k < 3; k++) {
        const t = (k * Math.PI) / 3 + 0.26,
          S = 50,
          H = 41 - k * 1.7;
        let q = null;
        for (let i = 0; i <= n; i++) {
          const x = (i / n) * 2 - 1,
            y = H * (1 - Math.pow(Math.abs(x), 2.35)),
            r = S * x,
            P = [ca + Math.cos(t) * r, cb + Math.sin(t) * r, y];
          if (q) bar(q[0], q[1], q[2], P[0], P[1], P[2], mix(2.1, 3.4, Math.abs(x)), '#eef0ee', 0, mix(1.7, 2.6, Math.abs(x)));
          q = P;
        }
      }
      box(ca, cb, 7, 7, 17, '#e2e2dc', 0, 2);
      box(ca, cb, 7, 7, 17, '#e2e2dc', 0, 2, P2 / 2);
      const ring = (r, y, h, c, m, w, k = 24) => {
        for (let i = 0; i < k; i++) {
          const t = (i * TAU) / k,
            l = 2 * r * Math.tan(Math.PI / k) * 1.02;
          box(ca + Math.cos(t) * (r - w / 2), cb + Math.sin(t) * (r - w / 2), w, l, h, c, y, m, t);
        }
      };
      ring(8, 13.5, 1.2, '#d6d8d4', 0, 6);
      ring(14, 14.7, 1.2, '#dfe1dd', 0, 9);
      ring(18.5, 15.9, 0.9, '#eceeea', 0, 14);
      ring(18, 16.8, 3.6, '#9fb7c2', 3, 0.3);
      ring(19.2, 20.4, 1.1, '#eceeea', 0, 14);
      ring(12, 21.5, 1.2, '#dfe1dd', 6, 12);
      /* a pierced screen wall round the garden */
      for (let i = 0; i < 48; i++) {
        const t = (i * TAU) / 48;
        if (i % 12 < 2) continue;
        box(ca + Math.cos(t) * 40, cb + Math.sin(t) * 40, 0.5, 4.6, 3.4, '#ddd8cc', 0, 7, t);
      }
      soft(ca, cb, 38, 38, 22.5, 0);
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3 + 0.26;
        lt(ca + Math.cos(t) * 44, cb + Math.sin(t) * 44, 1, ['#7a5cff', '#3f8cff', '#ff5cc8'][i % 3], 26, 1.6);
      }
      lt(ca, cb, 42.5, '#ff2a14', 4, 1.7, 1);
    }
    /* ---- the control tower: a slim shaft between four white blades that open like a flower under the cab ---- */
    {
      const ta = 1048,
        tb = 0,
        /* half width of the blades at height t 0..1 */ bl = (t) => mix(9.5, 5.6, Math.sin(Math.min(1, t * 1.25) * P2)) + 6.6 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2);
      grp('tower');
      for (let i = 0; i < 9; i++)
        for (const r of [0, P2 / 2]) box(ta, tb, 8.4 - r * 0.3, 8.4 - r * 0.3, 8.35, i % 2 ? '#cfccc2' : '#d6d3c9', i * 8.35, 2, r);
      for (let k = 0; k < 4; k++) {
        const t = k * P2 + P2 / 2,
          c = Math.cos(t),
          s = Math.sin(t);
        let q = null;
        for (let i = 0; i <= 14; i++) {
          const v = i / 14,
            r = bl(v),
            P = [ta + c * r, tb + s * r, v * 77];
          if (q) bar(q[0], q[1], q[2], P[0], P[1], P[2], 0.9, '#eff1f0', 0, 3.2);
          q = P;
          if (i % 2 === 0 && i && i < 13) bar(ta + c * 3.8, tb + s * 3.8, v * 77, P[0], P[1], v * 77, 0.5, '#d9dcdb', 0, 0.8);
        }
        /* glass strips of the lifts between the blades */
        const u = k * P2;
        for (let i = 0; i < 6; i++) box(ta + Math.cos(u) * 4.3, tb + Math.sin(u) * 4.3, 0.4, 3.4, 12, '#6f8a98', 1 + i * 12.2, 3, u);
      }
      const ring = (r, y, h, c, m, w, tilt = 0) => {
        for (let i = 0; i < 12; i++) {
          const t = (i * TAU) / 12,
            l = 2 * (r + Math.max(0, tilt)) * Math.tan(Math.PI / 12) * 1.01,
            cs = Math.cos(t),
            sn = Math.sin(t);
          if (tilt) bar(ta + cs * r, tb + sn * r, y, ta + cs * (r + tilt), tb + sn * (r + tilt), y + h, l, c, m, w);
          else box(ta + cs * (r - w / 2), tb + sn * (r - w / 2), w, l, h, c, y, m, t);
        }
      };
      /* rooms under the cab, the gallery, the cab itself: floor at 82 m */
      ring(7.4, 72.5, 0.7, '#e6e8e6', 0, 6);
      ring(7.2, 73.2, 3.4, '#7f98a4', 3, 0.3);
      ring(8.8, 76.6, 0.8, '#e6e8e6', 0, 8);
      ring(8.4, 77.4, 3.5, '#7f98a4', 3, 0.3);
      ring(11.4, 80.9, 0.6, '#eceeec', 0, 11);
      for (let i = 0; i < 24; i++) {
        const t = (i * TAU) / 24;
        box(ta + Math.cos(t) * 11.1, tb + Math.sin(t) * 11.1, 0.08, 0.08, 1.1, '#d8dcdc', 81.5);
        bar(ta + Math.cos(t) * 11.1, tb + Math.sin(t) * 11.1, 82.6, ta + Math.cos(t + TAU / 24) * 11.1, tb + Math.sin(t + TAU / 24) * 11.1, 82.6, 0.09, '#d8dcdc');
      }
      ring(8.1, 81.5, 1.25, '#dfe2e1', 0, 0.35);
      /* the frames between the leaning panes, the roof, what stands on it */
      for (let i = 0; i < 12; i++) {
        const t = ((i + 0.5) * TAU) / 12,
          c = Math.cos(t),
          s = Math.sin(t);
        bar(ta + c * 8.3, tb + s * 8.3, 82.7, ta + c * 9.5, tb + s * 9.5, 86.6, 0.16, '#30373b', 0, 0.22);
      }
      ring(10.4, 86.6, 0.5, '#eceeec', 0, 10.4);
      ring(9.6, 87.1, 0.7, '#dfe2e1', 0, 9.6);
      ring(5, 87.8, 1.6, '#cfd3d2', 1, 5);
      box(ta, tb, 0.35, 0.35, 11, '#d8dcdc', 89.4);
      box(ta + 3, tb - 2, 0.15, 0.15, 6, '#d8dcdc', 87.8);
      box(ta - 3, tb + 2.4, 0.15, 0.15, 5, '#d8dcdc', 87.8);
      for (let i = 0; i < 3; i++) box(ta, tb, 2.8 - i * 0.7, 2.8 - i * 0.7, 0.9, '#f2f4f3', 89.4 + i * 0.85, 0, i * 0.5);
      /* desks with screens all round, chairs, a stair head in the middle */
      for (let i = 0; i < 12; i++) {
        if (i % 6 === 5) continue;
        const t = (i * TAU) / 12,
          c = Math.cos(t),
          s = Math.sin(t);
        box(ta + c * 7, tb + s * 7, 1.1, 3.2, 0.82, '#4a5157', 81.5, 0, t);
        for (const v of [-0.85, 0.05, 0.95]) bar(ta + c * 7.25 - s * v, tb + s * 7.25 + c * v, 82.34, ta + c * 7.42 - s * v, tb + s * 7.42 + c * v, 82.86, 0.8, '#0c1013', 8, 0.05);
        if (i % 2 === 0) {
          box(ta + c * 5.7, tb + s * 5.7, 0.55, 0.55, 0.12, '#1c2023', 82, 0, t);
          bar(ta + c * 5.45, tb + s * 5.45, 82.1, ta + c * 5.36, tb + s * 5.36, 82.75, 0.5, '#1c2023', 0, 0.08);
          box(ta + c * 5.7, tb + s * 5.7, 0.09, 0.09, 0.5, '#6b7276', 81.5);
        }
      }
      box(ta, tb, 2.6, 2.6, 1.15, '#8f979a', 81.5, 0);
      box(ta, tb, 13.5, 13.5, 0.06, '#3a4046', 81.5, 5);
      soft(ta, tb, 17, 17, 87, 0);
      soft(ta, tb, 24, 24, 88, 70);
      const [x, z] = W(ta + 3.6, tb + 3.2);
      Ax.tower = { x, y: GY + 83.35, z, a: ta, b: tb };
      lt(ta, tb, 101, '#ff2a14', 6, 2, 1);
      for (let i = 0; i < 4; i++) lt(ta + Math.cos(i * P2) * 10.6, tb + Math.sin(i * P2) * 10.6, 80.6, '#fff0d8', 7, 1);
    }
    /* ---- letters ten metres high beside the avenue ---- */
    {
      const la = 150,
        H = 10,
        T = 2,
        D = 2.4,
        c = '#f4f5f3',
        /* strokes in a unit box: from across, up to across, up */
        ST5 = {
          L: [[0, 0, 0, 1], [0, 0, 1, 0]],
          A: [[0, 0, 0.42, 1], [1, 0, 0.58, 1], [0.2, 0.34, 0.8, 0.34]],
          X: [[0, 0, 1, 1], [1, 0, 0, 1]],
          H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
          N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
          D: [[0, 0, 0, 1], [0, 0, 0.6, 0], [0, 1, 0.6, 1], [0.6, 0, 1, 0.3], [1, 0.3, 1, 0.7], [1, 0.7, 0.6, 1]],
          O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]],
          T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
          Y: [[0, 1, 0.5, 0.45], [1, 1, 0.5, 0.45], [0.5, 0, 0.5, 0.45]],
        },
        n = Ax.word.length;
      grp('word');
      box(la, 36 + (n - 1) * 5, 5, n * 10 + 4, 1, '#b7b2a6', 0, 2);
      [...Ax.word].forEach((k, i) => {
        const at = (x) => 33 + i * 10 + x * 6,
          up = (y) => 1 + T / 2 + y * (H - T);
        for (const [x0, y0, x1, y1] of ST5[k] || []) {
          if (x0 === x1) box(la, at(x0), D, T, (y1 - y0) * (H - T) + T, c, up(y0) - T / 2, 11);
          else if (y0 === y1) box(la, (at(x0) + at(x1)) / 2, D - 0.02, 6 * Math.abs(x1 - x0) + T, T, c, up(y0) - T / 2, 11);
          else {
            const l = Math.hypot((x1 - x0) * 6, (y1 - y0) * (H - T)),
              e = T / 2 / l;
            bar(la, at(x0 - (x1 - x0) * e), up(y0 - (y1 - y0) * e), la, at(x1 + (x1 - x0) * e), up(y1 + (y1 - y0) * e), D + 0.02, c, 11, T);
          }
        }
      });
      for (let i = 0; i < 6; i++) lt(la - 5, 33 + i * 5, 0.6, '#fff4e0', 10, 0.8);
    }
    deck(LT);
    misc(LT);
    grp(null);
    /* one draw for all of it */
    const m = o.build('#000', 0, 0),
      geo = m.geometry;
    geo.setAttribute('aM', new THREE.InstancedBufferAttribute(Float32Array.from(MT), 1));
    m.material.dispose?.();
    MATS.splice(MATS.indexOf(m.material), 1);
    m.material = smat();
    Ax.sm = m;
    const G2 = (Ax.G2 = St.reg(m, (g) => (g[0] === 'q' ? { kind: 'pier', W: Ax.way } : { kind: g[0] === 'h' ? 'shed' : g[0] === 'c' ? 'box' : 'steel' })));
    /* masts on roofs fall when the roof goes */
    FLOOD.forEach(([a, b, y], i) => {
      if (y) ROOFM.push({ s: G2.get('f' + i), p: V3(W(a, b)[0], GY + y, W(a, b)[1]), gone: 0 });
    });
    Ax.stat.boxes = MT.length;
  };
  /* panes of the cab: clear, with a little sky in them */
  const panes = () => {
    const P = [],
      N = [],
      I = [],
      r0 = 8.25,
      r1 = 9.45,
      { a, b } = Ax.tower;
    for (let i = 0; i < 12; i++) {
      const o2 = P.length / 3,
        t0 = ((i - 0.5) * TAU) / 12,
        t1 = ((i + 0.5) * TAU) / 12,
        tm = (i * TAU) / 12;
      for (const [t, r, y] of [
        [t0, r0, 82.75],
        [t1, r0, 82.75],
        [t1, r1, 86.6],
        [t0, r1, 86.6],
      ]) {
        const p = W(a + (Math.cos(t) * r) / Math.cos(Math.PI / 12), b + (Math.sin(t) * r) / Math.cos(Math.PI / 12));
        P.push(p[0], GY + y, p[1]);
        const n = [ux * Math.cos(tm) + rx * Math.sin(tm), uz * Math.cos(tm) + rz * Math.sin(tm)];
        N.push(n[0] * 0.955, -0.296, n[1] * 0.955);
      }
      I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setIndex(I);
    const V = City.shaders.VCOM,
      m = new THREE.Mesh(
        g,
        G.mat(
          V + 'void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
          V +
            'void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 R=reflect(V,n);float F=.05+.95*pow(1.-max(dot(-V,n),0.),5.);vec3 c=skyL(vec3(R.x,max(R.y,.01),R.z))*F+uSunC*pow(max(dot(R,uSun),0.),900.)*(dot(vN,uCam-vP)>0.?2.:0.);gl_FragColor=vec4(aerial(c,uCam,vP)*1.,.16+.6*F);}',
          { tr: !0, dw: !1, side: THREE.DoubleSide },
        ),
      );
    m.renderOrder = 6;
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.pane = m;
  };
  /* ================= everything on wheels: small models of boxes that taper and lean, one mesh for each kind ================= */
  /* x ahead, y up, z to the right; wheels stand on y = 0 */
  const model = (f, far) => {
    const P = [],
      N = [],
      C = [],
      M = [],
      U = [],
      I = [],
      face = (v, c, m) => {
        const o2 = P.length / 3,
          a = V3(...v[1]).sub(V3(...v[0])),
          b = V3(...v[3]).sub(V3(...v[0])),
          n = a.clone().cross(b).normalize(),
          /* u level, v up the face */ u = Math.abs(n.y) > 0.75 ? V3(1, 0, 0) : V3(-n.z, 0, n.x).normalize(),
          w = n.clone().cross(u).normalize(),
          mid = v.reduce((s, p) => s.add(V3(...p)), V3()).multiplyScalar(1 / v.length),
          q = v.map((p) => [V3(...p).sub(mid).dot(u), V3(...p).sub(mid).dot(w)]),
          hu = Math.max(...q.map((p) => Math.abs(p[0]))),
          hv = Math.max(...q.map((p) => Math.abs(p[1])));
        if (w.y < 0) for (const p of q) p[1] = -p[1];
        v.forEach((p, i) => {
          P.push(...p);
          N.push(n.x, n.y, n.z);
          C.push(c.r, c.g, c.b);
          M.push(m);
          U.push(q[i][0], q[i][1], hu, hv);
        });
        for (let i = 2; i < v.length; i++) I.push(o2, o2 + i - 1, o2 + i);
      };
    /* tx, tz: size of the top against the foot; rk: how far the top leans back */
    const b = (x, y, z, l, h, w, c, m = 0, { tx = 1, tz = 1, rk = 0, side = m, ends = m } = {}) => {
      if (far && l * h < 0.5 && w * h < 0.5 && l * w < 0.9) return;
      c = COL(c);
      const v = (i, j, k) => [x + ((i * l) / 2) * (j ? tx : 1) - (j ? rk : 0), y + j * h, z + ((k * w) / 2) * (j ? tz : 1)];
      face([v(-1, 0, 1), v(1, 0, 1), v(1, 1, 1), v(-1, 1, 1)], c, side);
      face([v(1, 0, -1), v(-1, 0, -1), v(-1, 1, -1), v(1, 1, -1)], c, side);
      face([v(1, 0, 1), v(1, 0, -1), v(1, 1, -1), v(1, 1, 1)], c, ends);
      face([v(-1, 0, -1), v(-1, 0, 1), v(-1, 1, 1), v(-1, 1, -1)], c, ends);
      face([v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], c, m);
    };
    /* a drum lying across, or along when way is x */
    const d = (x, y, z, r, w, c, m = 5, n = 12, way = 'z') => {
      if (far) n = Math.min(n, 8);
      c = COL(c);
      const p = (i, s) => {
        const t = (i * TAU) / n;
        return way === 'z' ? [x + Math.cos(t) * r, y + Math.sin(t) * r, z + (s * w) / 2] : [x + (s * w) / 2, y + Math.sin(t) * r, z + Math.cos(t) * r];
      };
      const A = [],
        B = [];
      for (let i = 0; i < n; i++) {
        face(way === 'z' ? [p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1)] : [p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)], c, m);
        A.push(p(i, 1));
        B.unshift(p(i, -1));
      }
      face(A, c, m);
      face(B, c, m);
    };
    const wh = (x, z, r = 0.45, w = 0.32) => {
      if (far) return;
      d(x, r, z, r, w, '#15171a', 5, r < 0.35 ? 8 : 11);
      if (r > 0.31) d(x, r, z + Math.sign(z) * (w / 2 + 0.005), r * 0.55, 0.03, '#8d9498', 0, 6);
    };
    /* a driver's cab: panes all round between body and roof */
    const cab = (x, y, l, h, w, c, m = 50) => {
      b(x, y, 0, l, h * 0.46, w, c, m);
      b(x, y + h * 0.46, 0, l * 0.97, h * 0.42, w * 0.96, '#1a2228', 3, { tx: 0.84, tz: 0.9, rk: -l * 0.02 });
      b(x, y + h * 0.88, 0, l * 0.84, h * 0.12, w * 0.88, c, m);
    };
    f({ b, d, wh, cab, face });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 1));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4));
    g.setIndex(I);
    return g;
  };
  const W1 = '#ffffff',
    KIND = {
      /* tractor that pushes aircraft: long, low, a cab at the front */
      tug: [9, 3.6, 1.7, ({ b, wh, cab }) => {
        b(0, 0.45, 0, 8.6, 0.85, 3.3, W1, 50, { tx: 0.96, tz: 0.95 });
        b(-1.4, 1.3, 0, 4.6, 0.35, 3, '#c7ccce', 0);
        cab(3, 1.1, 1.9, 1.35, 2.7, W1);
        for (const x of [-2.9, 2.6]) for (const z of [-1.35, 1.35]) wh(x, z, 0.62, 0.5);
        b(-4.4, 0.35, 0, 0.5, 0.6, 2.2, '#2a2f33', 5);
        b(3, 2.46, 0, 0.3, 0.16, 0.9, '#ff9a1e', 4);
        for (const z of [-1.4, 1.4]) b(4.31, 0.75, z, 0.04, 0.2, 0.4, '#fff4da', 4);
        for (const z of [-1.67, 1.67]) b(0, 0.6, z, 7.8, 0.22, 0.02, '#d9a52a', 10);
      }],
      /* baggage tractor with three carts */
      bags: [15, 1.7, 1.9, ({ b, wh }) => {
        b(5.6, 0.4, 0, 3, 0.7, 1.5, W1, 50, { tx: 0.96 });
        b(5.1, 1.1, 0, 1.2, 0.85, 1.35, '#1a2228', 3, { tx: 0.8 });
        b(5.1, 1.95, 0, 1.3, 0.08, 1.45, W1, 50);
        for (const x of [4.7, 6.6]) for (const z of [-0.65, 0.65]) wh(x, z, 0.36, 0.26);
        b(5.1, 2.03, 0, 0.2, 0.14, 0.2, '#ff9a1e', 4);
        for (let k = 0; k < 3; k++) {
          const x = 2.2 - k * 3.7;
          b(x, 0.45, 0, 3, 0.16, 1.55, '#5c666c', 0);
          for (const u of [-1.4, 1.4]) for (const z of [-0.72, 0.72]) b(x + u, 0.6, z, 0.06, 1.25, 0.06, '#8d9498', 0);
          b(x, 1.85, 0, 3.1, 0.08, 1.65, '#c9d0d3', 0);
          for (const u of [-1.05, 1.05]) for (const z of [-0.6, 0.6]) wh(x + u, z, 0.24, 0.16);
          const cs = ['#29343d', '#5a2a2a', '#2b4a63', '#6d6552', '#1c1f22', '#7a5a34'];
          for (let i = 0; i < 7; i++) b(x - 1.05 + (i % 4) * 0.7, 0.61 + (i > 3 ? 0.5 : 0), (i % 2 ? 0.3 : -0.32) * (i > 3 ? 0.6 : 1), 0.62, 0.48, 0.66, cs[(i * 5 + k * 2) % 6], 0);
          b(x + 1.85, 0.5, 0, 0.8, 0.06, 0.08, '#2a2f33', 0);
        }
      }],
      /* belt loader reaching up to the hold */
      belt: [8, 2.2, 3.4, ({ b, wh, face, cab }) => {
        b(-0.4, 0.45, 0, 6.4, 0.5, 1.9, W1, 50, { tx: 0.97 });
        cab(-2.4, 0.9, 1.4, 1.35, 0.9, W1);
        for (const x of [-2.6, 1.9]) for (const z of [-0.85, 0.85]) wh(x, z, 0.42, 0.3);
        const c = COL('#1c1f22'),
          e = COL('#d9a52a'),
          p = (x, z, dy = 0) => [x, 0.95 + (x + 4) * 0.27 + dy, z];
        face([p(-4, 1.05), p(4.4, 1.05), p(4.4, 0.35), p(-4, 0.35)], c, 5);
        face([p(-4, 0.35), p(4.4, 0.35), p(4.4, -0.0), p(-4, 0)], c, 5);
        for (const z of [1.08, 0]) face([p(-4, z, -0.25), p(4.4, z, -0.25), p(4.4, z, 0.12), p(-4, z, 0.12)], e, 0);
        face([p(4.4, 1.05, -0.25), p(4.4, 0, -0.25), p(4.4, 0, 0.1), p(4.4, 1.05, 0.1)], c, 5);
        for (const x of [-1, 1.6]) b(x, 0.9, 0.5, 0.18, 0.75 + (x + 1) * 0.3, 0.6, '#8d9498', 0);
      }],
      /* tanker */
      fuel: [11.5, 2.6, 3.4, ({ b, d, wh, cab }) => {
        cab(4.7, 0.75, 2, 2.2, 2.45, W1);
        b(-0.6, 0.65, 0, 9.6, 0.35, 1.1, '#2a2f33', 0);
        d(-1.2, 2.05, 0, 1.18, 7.6, '#e6e9ea', 0, 16, 'x');
        b(-1.2, 1.6, 0, 7.2, 0.42, 2.41, W1, 50);
        b(-1.2, 3.16, 0, 6.6, 0.12, 0.7, '#9aa1a4', 5);
        for (const x of [4.6, -2.6, -3.9]) for (const z of [-1.05, 1.05]) wh(x, z, 0.5, 0.36);
        b(1.2, 0.8, 1.1, 1.6, 0.8, 0.3, '#c0392b', 0);
        b(4.4, 2.95, 0, 0.3, 0.16, 1, '#ff9a1e', 4);
      }],
      /* catering: the body lifted up to the door on crossed legs */
      cater: [8.6, 2.5, 5.4, ({ b, wh, cab, face }) => {
        cab(3.3, 0.7, 1.9, 2, 2.3, W1);
        b(-0.4, 0.62, 0, 7.4, 0.3, 1.2, '#2a2f33', 0);
        b(-0.9, 2.85, 0, 6, 2.35, 2.45, '#eceeed', 1);
        b(-0.9, 3.2, 0, 5.4, 1, 2.47, W1, 50);
        b(2.6, 2.85, 0, 1, 0.1, 2.2, '#8d9498', 5);
        const c = COL('#70797d');
        for (const z of [-0.8, 0.8]) for (const s of [-1, 1]) face([[-3 * s - 0.9, 0.95, z], [-3 * s - 0.65, 0.95, z], [3 * s - 0.65, 2.85, z], [3 * s - 0.9, 2.85, z]], c, 0);
        for (const x of [3.2, -2.6]) for (const z of [-1, 1]) wh(x, z, 0.48, 0.36);
      }],
      /* loader for containers: two platforms, one up at the hold */
      load: [9.4, 3.9, 3.3, ({ b, wh, face }) => {
        b(0, 0.4, 0, 8.8, 0.4, 3.2, W1, 50);
        b(-1.6, 0.8, 0, 5.4, 0.25, 3, '#5c666c', 5);
        b(3, 2.7, 0, 3, 0.3, 3.5, W1, 50);
        const c = COL('#8d9498');
        for (const z of [-1.4, 1.4]) for (const s of [-1, 1]) face([[3 - 1.3 * s, 0.8, z], [3.2 - 1.3 * s, 0.8, z], [3.2 + 1.3 * s, 2.7, z], [3 + 1.3 * s, 2.7, z]], c, 0);
        b(4.2, 3, -1.55, 0.7, 1.3, 0.5, '#1a2228', 3);
        for (const z of [-1.7, 1.7]) for (let i = 0; i < 4; i++) b(1.7 + i * 0.85, 3, z, 0.05, 1, 0.05, '#d9a52a', 0);
        b(-1.9, 1.05, 0, 3, 1.62, 2.3, '#cfd5d7', 1);
        for (const x of [-3.4, 3.2]) for (const z of [-1.4, 1.4]) wh(x, z, 0.4, 0.4);
      }],
      /* ground power, air starter: a box on wheels */
      gpu: [3.8, 1.8, 1.8, ({ b, wh }) => {
        b(0, 0.5, 0, 3.2, 1.25, 1.6, W1, 50, { tx: 0.97 });
        b(0.2, 0.75, 0, 1.6, 0.7, 1.63, '#2a2f33', 5);
        for (const x of [-1, 1]) for (const z of [-0.72, 0.72]) wh(x, z, 0.3, 0.2);
        b(2, 0.5, 0, 1, 0.07, 0.1, '#2a2f33', 0);
      }],
      /* container on a dolly */
      dolly: [3.9, 2.4, 2.1, ({ b, wh }) => {
        b(0, 0.4, 0, 3.4, 0.16, 2.4, '#5c666c', 0);
        b(0, 0.56, 0, 3.05, 1.55, 2.25, W1, 51);
        for (const x of [-1.2, 1.2]) for (const z of [-0.95, 0.95]) wh(x, z, 0.24, 0.18);
        b(2, 0.45, 0, 0.7, 0.06, 0.08, '#2a2f33', 0);
      }],
      /* apron bus */
      bus: [13.4, 3, 3.1, ({ b, wh }) => {
        b(0, 0.32, 0, 13.2, 0.85, 2.95, W1, 50, { tx: 0.99 });
        b(0, 1.17, 0, 13.05, 1.35, 2.9, '#1a2228', 3, { tx: 0.985, tz: 0.97 });
        b(0, 2.52, 0, 12.85, 0.45, 2.82, W1, 50, { tx: 0.985, tz: 0.94 });
        b(-1, 2.95, 0, 5, 0.22, 1.8, '#dfe3e3', 5);
        for (const x of [-4, 4.2]) for (const z of [-1.3, 1.3]) wh(x, z, 0.5, 0.36);
        for (const z of [-1.1, 1.1]) b(6.6, 0.6, z, 0.04, 0.2, 0.42, '#fff4da', 4);
      }],
      /* follow-me car */
      follow: [5.2, 2, 2.2, ({ b, wh }) => {
        b(0, 0.45, 0, 5, 0.55, 1.9, '#e6b11e', 10, { tx: 0.98 });
        b(0.4, 1, 0, 2.2, 0.6, 1.8, '#1a2228', 3, { tx: 0.72, tz: 0.86 });
        b(0.4, 1.6, 0, 1.5, 0.07, 1.5, '#e6b11e', 0);
        b(-1.5, 1, 0, 1.8, 0.3, 1.8, '#e6b11e', 0);
        b(-1.3, 1.65, 0, 0.12, 0.55, 1.7, '#ffcf3a', 4);
        b(0.4, 1.67, 0, 0.3, 0.15, 1.1, '#ff9a1e', 4);
        for (const x of [-1.5, 1.6]) for (const z of [-0.85, 0.85]) wh(x, z, 0.38, 0.26);
      }],
      /* van of the ground services */
      van: [5.4, 2, 2.3, ({ b, wh }) => {
        b(-0.3, 0.42, 0, 4.7, 0.75, 1.95, W1, 50);
        b(-0.75, 1.17, 0, 3.8, 1.05, 1.9, W1, 50, { tx: 0.95, tz: 0.9, rk: 0.05 });
        b(1.55, 1.17, 0, 1.1, 0.75, 1.85, '#1a2228', 3, { tx: 0.45, tz: 0.88, rk: 0.35 });
        b(2.25, 0.42, 0, 0.8, 0.62, 1.9, W1, 50, { tx: 0.8, rk: 0.1 });
        b(-0.4, 1.4, 0, 2.2, 0.5, 1.93, '#1a2228', 3, { tz: 0.95 });
        b(0.6, 2.22, 0, 0.25, 0.15, 0.8, '#ff9a1e', 4);
        for (const x of [-1.6, 1.7]) for (const z of [-0.88, 0.88]) wh(x, z, 0.36, 0.24);
        for (const z of [-0.75, 0.75]) b(2.66, 0.65, z, 0.03, 0.16, 0.34, '#fff4da', 4);
      }],
      /* passenger car, for the lots, the car parks and the roads */
      car: [4.6, 1.82, 1.46, ({ b, wh }) => {
        b(0, 0.32, 0, 4.5, 0.5, 1.78, W1, 50, { tx: 0.97, tz: 0.97 });
        b(-0.15, 0.82, 0, 2.7, 0.56, 1.68, '#1a2228', 3, { tx: 0.62, tz: 0.82, rk: 0.12 });
        b(-0.27, 1.38, 0, 1.68, 0.05, 1.38, W1, 50);
        for (const x of [-1.38, 1.4]) for (const z of [-0.78, 0.78]) wh(x, z, 0.33, 0.22);
        for (const z of [-0.62, 0.62]) {
          b(2.24, 0.56, z, 0.04, 0.13, 0.34, '#fff4da', 4);
          b(-2.24, 0.6, z, 0.04, 0.12, 0.32, '#d01a10', 4);
        }
      }],
      /* engine of the airfield's fire brigade */
      fire: [11.6, 3, 3.7, ({ b, wh, cab }) => {
        cab(4.2, 0.95, 2.6, 2.35, 2.95, '#c8d420', 0);
        b(-1.4, 0.95, 0, 8, 2.3, 2.95, '#c8d420', 0, { tx: 0.98, tz: 0.96 });
        b(-1.4, 1.5, 0, 7.4, 0.35, 2.98, '#e9ecec', 0);
        b(3.2, 3.32, 0, 1.6, 0.3, 0.5, '#2a2f33', 0);
        b(4.1, 3.3, 0, 0.35, 0.2, 2.2, '#2a6cff', 4);
        for (const x of [3.9, 0.4, -2.2, -4]) for (const z of [-1.25, 1.25]) wh(x, z, 0.66, 0.46);
      }],
      cone: [0.5, 0.5, 0.75, ({ b }) => {
        b(0, 0, 0, 0.42, 0.05, 0.42, '#1c1f22', 0);
        b(0, 0.05, 0, 0.3, 0.68, 0.3, '#ef5a1c', 0, { tx: 0.16, tz: 0.16 });
      }],
    };
  const LIVERY = ['#e8eaea', '#f0c02a', '#e8eaea', '#d8dcdc', '#e2622a', '#e8eaea', '#2f6fa8'],
    PAINT = ['#d9dcdc', '#1b1d20', '#8a9094', '#c4c9cb', '#7d1c1c', '#1e3a63', '#e9e9e4', '#33383c', '#5c6166', '#9a2a1f', '#26463a', '#b9b2a2'];
  /* ================= the other aircraft ================= */
  /* Kinds: 0 wide body, 1 single aisle, 2 freighter. Everything that stands or rolls here asks this one function for its shape, so better models
     are swapped in by returning theirs: g the geometry (nose towards -z, wheels at -up), m its material (none: the painted one below), s scale,
     nose: metres from the origin ahead to the nose wheel, up: height of the origin over the ground, len, span. */
  let jgeo = null;
  Ax.jet = (i) => {
    if (!jgeo) {
      /* the airliner of live.js in one piece: aP tells body 0, fin 1, wheels 2 */
      const L = Lv.shape(),
        P = [],
        N = [],
        C = [],
        A = [];
      L.forEach((g, k) => {
        P.push(...g.attributes.position.array);
        N.push(...g.attributes.normal.array);
        C.push(...g.attributes.color.array);
        for (let j = 0; j < g.attributes.position.count; j++) A.push(k);
      });
      jgeo = new THREE.BufferGeometry();
      jgeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      jgeo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      jgeo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      jgeo.setAttribute('aP', new THREE.Float32BufferAttribute(A, 1));
    }
    const s = i === 1 ? 0.62 : 1;
    return { g: jgeo, m: null, s, nose: 22 * s, up: 4.6 * s, len: 60 * s, span: 62 * s };
  };
  /* invented airlines: name, main colour, second colour, scheme (0 tail only, 1 belly, 2 whole rear, 3 stripes, 4 all over) */
  const LINE = (Ax.LINE = [
    ['PACIFICA', '#12407c', '#38b6d8', 2],
    ['NORDWIND', '#0f2747', '#d8dee2', 0],
    ['SOLARA', '#e2571e', '#f4b63a', 1],
    ['KITE', '#c3122f', '#ffffff', 4],
    ['AZUR AIR', '#1c86c9', '#0d2f5e', 3],
    ['MERIDIAN', '#1f5b43', '#c9a54a', 0],
    ['TRANSBAY', '#7d1428', '#c9ccd0', 3],
    ['LUMEN', '#f2c12e', '#2b2f36', 2],
    ['CORAL', '#ef6a5b', '#1f8f96', 1],
    ['ORIENT STAR', '#8f1430', '#d9b45a', 0],
    ['ALTA', '#3a2a78', '#9a86e0', 2],
    ['BAY CARGO', '#b5321f', '#22262a', 3],
  ]);
  const jetMat = () => {
    const V = City.shaders.VCOM;
    return G.mat(
      V +
        `attribute float aP;attribute vec4 aL,aT;varying vec3 vO,vC,vA;flat varying vec4 vLv,vTx;flat varying vec2 vQ;varying float vPt;
void main(){vec3 q=position;if(aL.w>9.5){/* broken in three: the tail sags, the nose turns away, the wheels are gone */float t=q.z>7.?.16:q.z<-10.?-.1:0.,z0=q.z>7.?7.:-10.;q.y-=(q.z-z0)*sin(t)*step(.01,abs(t));q.x+=q.z>7.?(q.z-7.)*.12:q.z<-10.?(q.z+10.)*-.16:0.;q.z+=q.z>7.?1.4:q.z<-10.?-1.2:0.;}vO=position;vC=color;vA=instanceColor;vLv=aL;vTx=aT;vPt=aP;float s=length(instanceMatrix[0].xyz);vQ=vec2(s,instanceMatrix[3].x*.13+instanceMatrix[3].z*.07);vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
      V +
        `varying vec3 vO,vC,vA;flat varying vec4 vLv,vTx;flat varying vec2 vQ;varying float vPt;uniform sampler2D tAt;uniform float uPix;uniform vec4 uAo;
float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
void main(){vec3 n=normalize(vN),V=vP-uCam,a=vC,em=vec3(0.);float D=length(V);V/=D;if(dot(n,V)>0.)n=-n;float s=vQ.x,px=max(D*uPix/max(abs(dot(V,n)),.2),1e-3)/s;vec3 o=vO,W=vec3(.79,.8,.8);float st=vLv.w,gl=.055,hurt=0.;
 if(st>9.5){st-=10.;hurt=1.;if(vPt>1.5)discard;float rg=(vn(o.xy*1.7+3.)-.5)*1.6+(vn(o.xy*5.)-.5)*.5;if(abs(o.z-7.+rg)<.35||abs(o.z+10.+rg)<.35)discard;}
 bool body=vPt<.5&&abs(o.x)<3.05&&!(o.y<-1.3&&abs(o.x)>2.2),fin=vPt>.5&&vPt<1.5;vec3 m=vA,k=vLv.rgb;
 if(body){float gr=o.y<-1.35?1.:0.;a=mix(W,vec3(.52,.54,.55),smoothstep(-1.25,-1.45,o.y));
  /* the paint schemes */
  float e=max(px,.02);
  if(st<.5){a=mix(a,m,bx(o.y+.35,.16,e)*step(-26.,o.z));}
  else if(st<1.5){float c=-1.05+.55*sin((o.z+8.)*.09)+3.4*smoothstep(10.,27.,o.z);a=mix(a,m,clamp((c-o.y)/e+.5,0.,1.));a=mix(a,k,bx(o.y-c-.22,.16,e));}
  else if(st<2.5){float c=o.z-9.-(o.y)*1.7;a=mix(a,m,clamp(c/e+.5,0.,1.));a=mix(a,k,bx(c+1.1,.55,e));}
  else if(st<3.5){a=mix(a,m,bx(o.y+.05,.2,e)*step(-27.5,o.z));a=mix(a,k,bx(o.y+.5,.12,e)*step(-27.5,o.z));}
  else{a=m;a=mix(a,k,clamp((o.z-17.-o.y)/e+.5,0.,1.));}
  a=mix(a,a*.82,smoothstep(-1.2,-1.5,o.y)*step(3.5,st));
  float zz=o.z*s,yy=(o.y-.68)*s;bool ca=vTx.w<0.;
  /* windows at their true size, doors, the flight deck */
  float w=0.;if(!ca&&o.z>-23.&&o.z<20.5&&abs(yy)<.4){w=bx(fract(zz/.533)*.533-.2665,.115,px*s)*bx(yy,.17,px*s);}
  float dr=0.;for(int i=uZ;i<4;i++){float z=i==0?-24.4:i==1?-9.:i==2?9.:20.;vec2 d=abs(vec2(o.z-z,o.y-.5))-vec2(.55,1.02);float q=max(d.x,d.y);if(q<.1)w*=step(.05,q);dr=max(dr,bx(q,.03,px));}
  if(o.z<-26.4&&o.y>.55&&o.y<1.62){float q=bx(o.y-1.08+(o.z+28.)*.1,.3,px)*smoothstep(-28.9,-28.6,o.z)*(1.-bx(fract(o.z/.85)*.85-.42,.05,px)*step(.6,abs(o.x)));w=max(w,q);}
  a*=1.-.45*dr;
  /* the name above the windows, read from the left on both sides */
  vec4 T=vec4(vTx.xyz,abs(vTx.w));float hT=.95,L=hT*vLv.w*0.+hT*(T.z-T.x)/(T.w-T.y);float x=(o.x<0.?o.z+21.5:-(o.z+21.5)+L)/L,y=(2.18-o.y)/hT;if(abs(o.x)>.9&&x>0.&&x<1.&&y>0.&&y<1.){vec2 uv=mix(T.xy,T.zw,vec2(x,y));float lod=log2(max(px/hT*(T.w-T.y)*2048.,1.));float g=textureLod(tAt,uv,lod).r;a=mix(a,st>3.5?vec3(.86):m,smoothstep(.35,.65,g));}
  float on=step(.32,h1(vec2(floor(zz/.533),vQ.y)));vec3 R=reflect(V,n);vec3 wc=vec3(.018,.022,.027)+skyL(vec3(R.x,max(R.y,.01),R.z))*.12;a=mix(a,vec3(.02),w);em+=w*(wc+vec3(1.,.86,.66)*uNt*uNt*.42*on);gl=mix(gl,0.,w);
 }else if(fin){a=st<3.5?m:mix(m,k,.0);float d=length(vec2(o.z-26.4,(o.y-7.4)*1.))-1.5;if(st<.5){a=mix(a,k,clamp(-d/px+.5,0.,1.));}else if(st<1.5)a=mix(a,k,clamp((o.y-5.5-1.2*sin(o.z*.9))/px+.5,0.,1.)*clamp((7.2+1.2*sin(o.z*.9)-o.y)/px+.5,0.,1.));else if(st<2.5)a=mix(a,k,bx(fract((o.z-o.y*.9)/3.2)*3.2-1.6,.35,px));else if(st<3.5){a=mix(a,k,bx(o.y-6.2,.5,px));a=mix(a,k,bx(o.y-7.8,.25,px));}else a=mix(a,k,clamp(-d/px+.5,0.,1.));}
 else if(vPt<.5){/* wings, engines, tailplane */if(o.y<-1.&&abs(o.x)>7.&&abs(o.x)<12.&&o.z<2.){float f=clamp((o.z+3.6)/px+.5,0.,1.);if(vC.r>.2)a=mix(vec3(.55,.57,.58),st>.5&&st<4.5?m:W,f);gl=.09;}
  else{a*=1.-.2*bx(abs(o.x)-14.,.02,px)-.16*bx(fract(abs(o.x)/4.)*4.-2.,.015,px)*step(3.,abs(o.x));}}
 float bk=max(burnt(vP),hurt*smoothstep(.35,.7,vn(o.zy*.35+vQ.y)*.6+vn(o.zx*.9)*.4)*.9);a*=1.-.9*bk;float ao=skyAO(vP,n)*mix(1.,.6+.4*smoothstep(4.3,8.,vP.y),step(n.y,.1)),sv=sunVis(vP,vec3(0.));vec3 c=litv(a,vP,n,ao,sv);
 vec3 R=reflect(V,n);float F=gl*(1.+9.*pow(1.-max(dot(-V,n),0.),4.));vec3 rf=R.y>0.?skyL(vec3(R.x,max(R.y,.01),R.z)):vec3(.2)/PI*(uAmb+uSunC*max(uSun.y,0.)*.7);c=mix(c,rf,clamp(F,0.,.6)*(vPt>1.5?.2:1.));c+=uSunC*sv*(pow(max(dot(R,uSun),0.),220.)*1.1+pow(max(dot(R,uSun),0.),24.)*.03)*step(vPt,1.5)*(1.-bk);
 if(uNt>.2){vec2 q=vP.xz-uAo.xy,z=vec2(dot(q,uAo.zw),dot(q,vec2(-uAo.w,uAo.z)));float r=max(smoothstep(620.,480.,abs(z.y))*smoothstep(120.,300.,z.x)*smoothstep(2600.,2300.,z.x),smoothstep(150.,80.,abs(z.y+1110.))*smoothstep(200.,300.,z.x)*smoothstep(2250.,2100.,z.x)*.8);c+=a*vec3(1.,.9,.74)*uNt*uNt*(r*(.08+.15*max(n.y,0.)+.07*(1.-abs(n.y)))+.006)*step(vP.y,60.);}
 gl_FragColor=vec4(aerial(c+em*(1.-bk),uCam,vP),1.);}`,
      { side: THREE.DoubleSide, vc: !0, u: { tAt: { value: Ax.tAt }, uPix: City.pix, uAo: { value: V4(OX, OZ, ux, uz) } } },
    );
  };
  /* one mesh for all of a shape: the parked ones first, then those that move */
  const NMOVE = 12,
    JM = [],
    jM = new THREE.Matrix4(),
    jQ = new THREE.Quaternion(),
    jE = new THREE.Euler(0, 0, 0, 'YXZ'),
    jP = V3(),
    jS = V3(),
    jC = new THREE.Color();
  const jetMesh = (n) => {
    const J = Ax.jet(0),
      g = J.g.clone(),
      m = new THREE.InstancedMesh(g, J.m || jetMat(), n);
    g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    m.frustumCulled = !1;
    m.setColorAt(0, jC.set('#fff'));
    City.group.add(m);
    return m;
  };
  const dress = (m, i, l, cargo) => {
    const q = LINE[l],
      r = ATL[q[0]],
      c = COL(q[2]);
    m.setColorAt(i, COL(q[1]));
    m.geometry.attributes.aL.setXYZW(i, c.r, c.g, c.b, q[3]);
    m.geometry.attributes.aT.setXYZW(i, r[0], r[1], r[2], r[3] * (cargo ? -1 : 1));
  };
  /* sets instance i: x, y, z of the origin, heading (radians, 0 north), pitch, bank, scale */
  const pose = (m, i, x, y, z, h, pi, ro, s) => {
    jQ.setFromEuler(jE.set(pi, -h, -ro));
    m.setMatrixAt(i, jM.compose(jP.set(x, y, z), jQ, jS.set(s, s, s)));
  };
  Ax.planes = []; /* all aircraft that can be hit: the parked, then the moving */
  let PK = [];
  const parkPlan = () => {
    const L = (PK = STD.filter((s) => s.used));
    /* two inside the hangars, one on their apron */
    const ex = [
      { a: 2462, b: -430, da: 1, db: 0, w: 1, liv: 1 },
      { a: 2300, b: -60, da: 0, db: -1, w: 1, liv: 6 },
      { a: 2290, b: -478, da: 0, db: 1, w: 0, liv: 9 },
    ];
    for (const q of ex) L.push({ ...q, used: 1, L: 65, hw: 36, n: 'H' });
    Ax.nPark = L.length;
    for (const l of LINE) SIGNW.add(l[0]);
    for (const s of L) {
      const J = Ax.jet(s.pier === 'K' ? 2 : s.w ? 0 : 1),
        x = s.a - s.da * J.nose,
        b = s.b - s.db * J.nose;
      s.slot = seg('sh', x, b, x + s.da, b + s.db, 48, [J.s]);
    }
  };
  const parked = () => {
    const m = (Ax.jm = jetMesh(PK.length + NMOVE));
    PK.forEach((s, i) => {
      const cargo = s.pier === 'K',
        J = Ax.jet(cargo ? 2 : s.w ? 0 : 1),
        x = s.a - s.da * J.nose,
        b = s.b - s.db * J.nose,
        p = W(x, b),
        h = Math.atan2(ux * s.da + rx * s.db, -(uz * s.da + rz * s.db));
      pose(m, i, p[0], GY + J.up, p[1], h, 0, 0, J.s);
      dress(m, i, cargo ? [11, 1, 5, 11][i % 4] : s.liv % 11, cargo);
      s.jet = i;
      Ax.planes.push({ i, x: p[0], z: p[1], y: GY + J.up, h, s: J.s, on: 1, slot: s.slot, st: s });
    });
    m.count = PK.length;
  };
  /* ================= work on the stands: vehicles that wait, people ================= */
  const FLEET = (Ax.FLEET = {}), /* kind -> { m mesh, n used, list of { x, z, h, y, ... } } */
    want = {}; /* kind -> [[a, b, heading in the field's axes, colour, height]] */
  const place = (k, a, b, t, c, y = 0) => (want[k] ??= []).push([a, b, t, c, y]);
  const CREW = (Ax.CREW = []); /* a, b, way, what they do: 0 stand, 1 work, 2 wave the wands, 3 walk */
  const equip = () => {
    const R = RNG(61),
      lv = () => LIVERY[(R() * LIVERY.length) | 0],
      pick = (c) => c[(R() * c.length) | 0];
    for (const s of STD) {
      const t = Math.atan2(s.db, s.da),
        /* x ahead of the nose wheel, y to the left of the aircraft */
        P = (x, y) => [s.a + s.da * x + s.db * y, s.b + s.db * x - s.da * y],
        put = (k, x, y, r, c = lv(), h = 0) => {
          const p = P(x, y);
          place(k, p[0], p[1], t + r, c, h);
        },
        man = (x, y, r, w) => {
          const p = P(x, y);
          CREW.push([p[0], p[1], t + r, w, hashI(p[0] * 7, p[1] * 7)]);
        };
      if (s.mine) {
        /* what the captain sees: a man with wands ahead, the tractor at the nose, a power unit */
        put('tug', 10.4, 0, Math.PI, '#e8eaea');
        want.tug.mine = want.tug.length - 1;
        put('gpu', 3, 6.5, 0.3, '#f0c02a');
        man(9.5, -5, Math.PI, 0);
        CREW.mine = CREW.length - 1;
        man(-3, 11, 2.2, 1);
        put('van', 2, -22, 1.5);
        for (const v of [-34, 34]) put('cone', -38, v, 0);
        continue;
      }
      if (s.home) continue;
      if (!s.used) {
        /* an empty stand still has its things in the boxes beside it */
        const e = s.hw * 0.76;
        if (R() < 0.7) put('belt', -6, e * pick([-1, 1]), 0.1);
        if (R() < 0.8) for (let i = 0, n = 2 + ((R() * 4) | 0); i < n; i++) put('dolly', 2 - i * 4.1, s.w ? e : -e, 0, pick(['#c9d0d3', '#e2e5e5', '#9fb0b8']));
        if (R() < 0.5) put('gpu', 1, -e, 0.2);
        if (R() < 0.35) put('van', -11, -e, 0);
        continue;
      }
      const W0 = s.w,
        q = W0 ? 1 : 0.62;
      /* right side: caterer, loaders, baggage; under the wing the tanker; left: power, a van */
      if (R() < 0.72) put('cater', W0 ? -1.6 : 0.6, -(3 * q + 4.9), Math.PI * 0.5, '#e8eaea');
      if (W0) {
        if (R() < 0.85) put('load', -13.5, -8.4, -P2, lv());
        if (R() < 0.75) put('load', -39, -8.2, -P2, lv());
        for (let i = 0, n = 3 + ((R() * 3) | 0); i < n; i++) put('dolly', -11.5 - (i % 2) * 1, -15.5 - i * 4.1, P2, pick(['#c9d0d3', '#e2e5e5', '#9fb0b8']));
        if (R() < 0.7) put('dolly', -39, -15.8, P2, '#d9dcdc');
      } else {
        put('belt', -6.6, -6.4, -P2, lv());
        if (R() < 0.8) put('belt', -24, -6.2, -P2, lv());
      }
      if (R() < 0.8) put('bags', W0 ? -44 : -22.5, W0 ? -19 : -13.5, W0 ? P2 : 0.12, lv());
      if (R() < 0.55) put('fuel', -23 * q + 1, -16 * q - (W0 ? 0 : 2), Math.PI, lv());
      if (R() < 0.7) put('gpu', 3.4, 4.2, 0.2 + R() * 0.4, lv());
      if (R() < 0.55) put('tug', W0 ? 9.6 : 7.4, 0, Math.PI, '#e8eaea');
      if (R() < 0.5) put('van', -4, 13 * q + 5, 0.4 * R(), '#e8eaea');
      for (const v of [-1, 1]) {
        put('cone', -22 * q - 15 * q, v * 32.5 * q, 0);
        if (W0) put('cone', -18, v * 9.6, 0);
      }
      man(W0 ? -10 : -8, -(W0 ? 11.4 : 9.6), R() * 6, 1);
      man(W0 ? -14 : -5, -(W0 ? 12 : 10.2), R() * 6, 1);
      if (R() < 0.6) man(4.4, 2.6, 2.6, 0);
      if (R() < 0.5) man(-23 * q + 5, -(13 * q + 1.4), 1.4, 1);
      if (R() < 0.4) man(-30 * q, -13, 0.4, 3);
    }
    /* cars: in the lots near the avenue as real ones, on top of the car parks, at the kerb upstairs */
    const col = () => PAINT[(R() * PAINT.length) | 0];
    for (const [a0, a1] of Ax.PARK)
      for (const s of [-1, 1])
        for (let r = 0; r < 6; r++)
          for (let a = a0 + 6; a < a1 - 5; a += 2.75) {
            if (R() < 0.3 || Math.abs(((a - a0) / (a1 - a0)) * 5 - Math.round(((a - a0) / (a1 - a0)) * 5 - 0.5) - 0.5) < 0.02) continue;
            const b = s * 76 + [-46.4, -30.6, -25, 25, 30.6, 46.4][r];
            place('car', a, b, P2 * (r % 2 ? 1 : -1), col(), 16.5);
          }
    for (const s of [-1, 1]) for (let a = 450; a < 1400; a += 7.4) if (R() < 0.6) place('car', a, s * 158.4, s > 0 ? 0 : Math.PI, col(), 6.3);
    for (const h of HOTEL) for (let k = 0; k < 12; k++) if (R() < 0.6) place('car', h.a - h.la / 2 + (h.la * k) / 11, h.s * (Math.abs(h.b) - h.lb / 2 - 19), P2, col());
    /* the fire station: one engine half out of its bay, two in front */
    place('fire', 2093, TA - 74, P2, '#fff');
    place('fire', 2064, TA - 68, P2 + 0.05, '#fff');
    place('fire', 2121, TA - 67, P2 - 0.04, '#fff');
    for (let i = 0; i < 9; i++) place(i % 3 ? 'van' : 'tug', 2265 + (i % 5) * 7, 60 - i * 9, 0.2 * R(), lv());
  };
  const machines = () => {
    for (const k of Object.keys(KIND)) {
      const g = model(KIND[k][3]),
        L = want[k] || [],
        extra = Ax.roll?.[k] || 0,
        n = L.length + extra;
      if (!n) continue;
      const m = new THREE.InstancedMesh(g, (Ax.vm ??= smat(1)), n),
        f = (FLEET[k] = { m, near: g, far: model(KIND[k][3], 1), k, n: L.length, len: KIND[k][0], w: KIND[k][1], h: KIND[k][2], L: [] });
      L.forEach(([a, b, t, c, y], i) => {
        const p = W(a, b),
          h = t + ANG; /* turn of local x in the world, from x towards z */
        f.L.push({ x: p[0], z: p[1], y: GY + y, t: h, i, k, on: 1 });
        m.setMatrixAt(i, jM.makeRotationY(-h).setPosition(p[0], GY + y, p[1]));
        m.setColorAt(i, COL(c || '#fff'));
      });
      if (!L.length) m.setColorAt(0, COL('#fff'));
      m.count = L.length;
      m.frustumCulled = !1;
      City.group.add(m);
    }
  };
  /* people of the ground crew: vests, ear defenders, some with wands. Small figures whose arms the card moves */
  const crew = () => {
    const g = model(({ b, d }) => {
      const vest = '#ff6a14',
        nav = '#222a3a',
        skin = '#b98a68';
      for (const z of [-1, 1]) {
        b(0, 0.02, z * 0.1, 0.27, 0.09, 0.1, '#191b1e', 0);
        b(-0.02, 0.09, z * 0.1, 0.15, 0.44, 0.15, nav, 0, { tx: 1.1, tz: 1.1 });
        b(-0.02, 0.52, z * 0.095, 0.17, 0.42, 0.17, nav, 0, { tx: 1.12, tz: 1.05 });
      }
      b(0, 0.92, 0, 0.21, 0.3, 0.33, vest, 0, { tx: 1.08, tz: 1.12 });
      b(0, 1.22, 0, 0.23, 0.26, 0.38, vest, 0, { tx: 0.86, tz: 1.02 });
      b(0, 1.06, 0, 0.245, 0.055, 0.375, '#f2f4e2', 4);
      b(0, 1.3, 0, 0.245, 0.05, 0.4, '#f2f4e2', 4);
      d(0.01, 1.57, 0, 0.055, 0.12, skin, 0, 8);
      b(0.01, 1.55, 0, 0.17, 0.2, 0.15, skin, 0, { tx: 0.9, tz: 0.95 });
      b(-0.005, 1.69, 0, 0.22, 0.1, 0.185, '#e8e9e6', 0, { tx: 0.7, tz: 0.7 });
      b(0, 1.6, 0, 0.09, 0.1, 0.215, '#c22318', 0);
      /* arms: |z| over 0.2 marks them for the shader */
      for (const z of [-1, 1]) {
        b(0, 0.78, z * 0.265, 0.1, 0.68, 0.1, vest, 0, { tx: 1.15 });
        b(0, 0.7, z * 0.265, 0.09, 0.09, 0.08, skin, 0);
        b(0.02, 0.36, z * 0.265, 0.045, 0.36, 0.045, '#ff4a16', 8 - 4);
      }
    });
    const n = CREW.length,
      V = City.shaders.VCOM,
      m = new THREE.InstancedMesh(
        g,
        G.mat(
          V +
            `attribute float aM;varying vec3 vC;flat varying float vM;uniform float uNear;
void main(){vC=color;vM=aM;vec3 q=position,n=normal;float w=instanceColor.x*4.,r=instanceColor.y*6.283,arm=step(.2,abs(q.z)),z=sign(q.z);
 /* 0 stands, 1 bends to his work, 2 waves the wands, 3 walks */
 float up=w>1.5&&w<2.5?2.25+.55*sin(uT*3.1+r):w>.5&&w<1.5?.75+.35*sin(uT*1.7+r*3.+z):w>2.5?.45*sin(uT*5.2+r)*z:.06*sin(uT*.9+r);
 float out_=w>1.5&&w<2.5?.35+.3*sin(uT*3.1+r):.07;vec2 cs=vec2(cos(up),sin(up));
 if(arm>.5){if(q.y<.72&&w<1.5||q.y<.72&&w>2.5){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 s=vec3(0.,1.44,z*.265);q-=s;q=vec3(q.x*cs.x-q.y*cs.y,q.x*cs.y+q.y*cs.x,q.z);float o=out_*z;q=vec3(q.x,q.y*cos(o)-0.*q.z,q.z-q.y*sin(o));q+=s;}
 else if(q.y<.94&&w>2.5){float a=.5*sin(uT*5.2+r)*sign(q.z);float h=.94-q.y;q.x+=h*sin(a);}
 if(w>.5&&w<1.5){float a=.22+.18*sin(uT*.8+r*2.);float h=max(q.y-.95,0.);q.x+=h*sin(a);q.y-=h*(1.-cos(a));}
 if(vM>3.5&&vM<4.5&&arm>.5&&w<1.5)gl_Position=vec4(2.);
 vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;float D=distance(p.xyz,uCam);if(D>900.||D<uNear)gl_Position=vec4(2.,2.,2.,1.);}`,
          V +
            `varying vec3 vC;flat varying float vM;uniform vec4 uAo;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=vC;float sv=sunVis(vP,vec3(0.));vec3 c=litv(a,vP,n,.8,sv);c+=a*vec3(1.,.9,.74)*uNt*uNt*(.09+.1*max(n.y,0.));if(vM>3.5)c+=vC*uNt*uNt*(vC.g<.5?3.:.25);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
          { side: THREE.DoubleSide, vc: !0, u: { uAo: { value: V4(OX, OZ, ux, uz) }, uNear: { value: 0 } } },
        ),
        n,
      );
    const c = new THREE.Color();
    CREW.forEach(([a, b, t, w, r], i) => {
      const p = W(a, b);
      m.setMatrixAt(i, jM.makeRotationY(-(t + ANG)).setPosition(p[0], GY, p[1]));
      m.setColorAt(i, c.setRGB(w / 4, r, 0));
    });
    m.frustumCulled = !1;
    City.group.add(m);
    Ax.crewM = m;
  };
  /* the aerial of the radar: a curved lattice on a turning head, with the bar of the second radar on top */
  const dish = () => {
    const g = model(({ b, face }) => {
        const c = COL('#e2571e'),
          w = COL('#d9dddd');
        b(0, 0, 0, 1.2, 1.1, 1.2, '#cfd4d5', 0);
        for (let i = -6; i < 6; i++) {
          const f = (z) => 1.1 - z * z * 0.05;
          for (let j = 0; j < 4; j++) {
            const y0 = 1 + j * 0.85,
              y1 = y0 + 0.7,
              q = (y) => (y - 2.7) * (y - 2.7) * -0.06;
            face([[f(i) + q(y0), y0, i], [f(i + 0.9) + q(y0), y0, i + 0.9], [f(i + 0.9) + q(y1), y1, i + 0.9], [f(i) + q(y1), y1, i]], j % 2 ? w : c, 5);
          }
        }
        b(0.9, 4.6, 0, 0.35, 0.5, 9, '#e6e9ea', 0);
        b(3, 1.2, 0, 2.6, 0.16, 0.2, '#cfd4d5', 0);
        b(4.2, 1, 0, 0.5, 0.7, 1, '#cfd4d5', 0);
      }),
      m = (Ax.dish = new THREE.InstancedMesh(g, Ax.vm, 1));
    m.setColorAt(0, COL('#fff'));
    m.userData.p = W(...Ax.radar);
    m.frustumCulled = !1;
    City.group.add(m);
  };
  /* near the camera they are the real people of folk.js: its fire crew, their coats dyed orange or yellow */
  let dyed = 0,
    wav = -1;
  const crewNear = () => {
    const F = Fk.CH?.[12];
    if (!Fk.on || !F) return;
    if (!dyed) {
      dyed = 1;
      const L = F.L.slice();
      L[0] = ['#f0560e', '#f0560e', '#c8d61e'].map((c) => COL(c));
      L[1] = ['#1d2433', '#2a2e36'].map((c) => COL(c));
      Fk.CH[15] = { ...F, L };
      Fk.M[15] = Fk.M[12];
      const who = Fk.who;
      Fk.who = (sd) => (sd >= 6 ? 15 : who(sd));
      Ax.crewM.material.uniforms.uNear.value = 120;
    }
    const cam = G.cam.position;
    let n = 0;
    for (const c of CREW) {
      const r = c.run && c.q,
        p = (c.p ??= W(c[0], c[1])),
        x = r ? r.x : p[0],
        z = r ? r.z : p[1],
        dx = x - cam.x,
        dy = GY - cam.y,
        dz = z - cam.z,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 120 || n > 40) continue;
      n++;
      const t = c[2] + ANG,
        ux2 = r ? r.ux : Math.cos(t),
        uz2 = r ? r.uz : Math.sin(t),
        w = c === CREW[CREW.mine] && wav > 0 ? 2 : c[3],
        sd = 6 + c[4],
        on2 = r && c.run < 11;
      jQ.setFromAxisAngle(jUp, Math.atan2(ux2, uz2));
      Fk.put(x, GY, z, jQ, sd, on2 ? c.run * 1.5 : 0, on2 ? 2 : 0, w === 2 ? 'wave' : w === 1 ? 'talk' : 0, w === 2 ? 1 : w === 1 ? 0.7 : 0, w === 1 && c[4] > 0.6 ? 0.35 : 0, 0, w === 1 ? -0.2 : 0, 0, null, 0, d, G.t);
    }
  };
  const jUp = V3(0, 1, 0);
  const folkIn = () => {
    const end = Fk.end;
    Fk.end = () => {
      crewNear();
      end();
    };
  };
  /* ================= aircraft that come and go ================= */
  /* Each has a stand of its own. Its life is a circle of legs, every leg a line on the ground with a highest speed for each of its points:
     in (approach, landing, taxi to the stand), gate, push (tail first), out (taxi, holding point, take-off), away. */
  const TR = (Ax.T = []),
    own = [null, null], /* who has the runway */
    alley = new Map(), /* taxilane -> who is in it */
    PUSH = 26, /* nose wheel to main wheels, times the scale */
    TD0 = 400; /* they touch down this far behind the threshold */
  const HOME = [];
  /* called before the parked ones are chosen */
  const homes = () => {
    const R = RNG(77),
      get = (f, n) => {
        const l = STD.filter((s) => !s.mine && !s.home && f(s));
        for (let i = 0; i < n && l.length; i++) {
          const s = l.splice((R() * l.length) | 0, 1)[0];
          s.home = 1;
          HOME.push(s);
        }
      };
    for (const sd of [1, -1]) {
      const g = (s) => Math.sign(s.b) === sd;
      get((s) => s.pier === 'M' && s.da < 0 && g(s) && Math.abs(s.b) > 140, 1);
      get((s) => s.pier === 'M' && s.da > 0 && g(s) && Math.abs(s.b) > 140, 1);
      get((s) => s.pier === 'B' && s.da < 0 && g(s) && Math.abs(s.b) > 230 && Math.abs(Math.abs(s.b) - 296) > 4, 1);
      get((s) => !s.w && !s.head && g(s) && Math.abs(s.b) > 330 && s.da > 0, 1);
      get((s) => !s.w && !s.head && g(s) && Math.abs(s.b) > 330 && s.da < 0, 1);
    }
  };
  /* highest speed at every point: gentle in bends, and early enough down for what comes next */
  const pace = (P, o) => {
    const n = P.n,
      X = P.X,
      v = (P.v = new Float32Array(n)),
      ab = P.ab;
    for (let i = 0; i < n; i++) {
      let c = 13.5;
      if (i && i < n - 1) {
        const a = ab[i - 1],
          b = ab[i],
          d = ab[i + 1],
          t0 = Math.atan2(b[1] - a[1], b[0] - a[0]);
        let dt = Math.atan2(d[1] - b[1], d[0] - b[0]) - t0;
        dt -= Math.round(dt / TAU) * TAU;
        const l = (d[2] - a[2]) / 2;
        if (Math.abs(dt) > 0.004) c = Math.min(c, Math.max(3.6, Math.sqrt((0.75 * l) / Math.abs(dt))));
        if (o.fast && X[i * 3 + 2] < o.fast) c = Math.sqrt((1.1 * l) / Math.max(1e-3, Math.abs(dt)));
      }
      if (o.fast && X[i * 3 + 2] < o.fast) c = Math.min(c, 74);
      v[i] = c;
    }
    if (o.stop) v[n - 1] = 0.25;
    for (let i = n - 2; i >= 0; i--) {
      const l = X[i * 3 + 5] - X[i * 3 + 2],
        a = o.fast && X[i * 3 + 2] < o.fast ? 1.9 : 0.42;
      v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * a * l));
    }
    return P;
  };
  const sAt = (P, f) => {
    for (const q of P.ab) if (f(q[0], q[1])) return q[2];
    return P.L;
  };
  const legs = (s) => {
    const sd = Math.sign(s.b),
      r = sd > 0 ? 0 : 1,
      bR = sd * HB,
      t1 = sd > 0 ? TE : TB,
      t2 = sd > 0 ? TD : TC,
      a0 = r ? 0 : A0,
      x = r ? 1450 : 1600,
      way = s.pier === 'B' ? 1762 : s.pier === 'M' ? (s.da > 0 ? 1842 : 2130) : s.al,
      k = Ax.jet(s.w ? 0 : 1).s,
      nose = [s.a, s.b],
      tail = [way, s.b - sd * 78];
    const pin = [[a0 - 15500, bR], [x, bR], [x + T30, t1], [2130, t1]],
      Ri = [600, 300, 45];
    if (way === 2130) pin.push([2130, s.b], nose), Ri.push(40);
    else pin.push([2130, t2], [way, t2], [way, s.b], nose), Ri.push(45, 45, s.w ? 45 : 34);
    const IN = pace(walk(pin, Ri), { fast: 15500 - a0 + x + 420, stop: 1 }),
      PU = walk([nose, [way, s.b], tail], s.w ? 45 : 34, 4),
      e = a0 + 18,
      OUT = pace(walk([tail, [way, t2], [e, t2], [e, bR], [a0 + 22000, bR]], [48, 50, 66]), {});
    IN.lock = way === 2130 ? sAt(IN, (a, b) => a > 2100 && Math.abs(b) < Math.abs(t2) + 70) : sAt(IN, (a, b) => Math.abs(b - t2) < 3 && a < way + 116);
    IN.off = sAt(IN, (a, b) => a > a0 + 200 && Math.abs(b - bR) > 62);
    OUT.free = sAt(OUT, (a, b) => Math.abs(b - t2) < 3 && a < way - 70);
    OUT.hold = sAt(OUT, (a, b) => a < e + 5 && Math.abs(b) > HB - 97);
    OUT.line = sAt(OUT, (a, b) => Math.abs(b - bR) < 0.5);
    return { s, r, k, IN, PU, OUT, key: way * sd, w: s.w };
  };
  const tmpA = [0, 0],
    tmpB = [0, 0];
  /* point of a line at distance s; the pointer in o moves along with it */
  const on = (P, s, o, key, out) => {
    let i = o[key] | 0;
    const X = P.X,
      n = P.n;
    if (i > n - 2) i = 0;
    while (i > 0 && X[i * 3 + 2] > s) i--;
    while (i < n - 2 && X[i * 3 + 5] < s) i++;
    o[key] = i;
    const j = i * 3,
      t = (s - X[j + 2]) / (X[j + 5] - X[j + 2]);
    out[0] = X[j] + (X[j + 3] - X[j]) * t;
    out[1] = X[j + 1] + (X[j + 4] - X[j + 1]) * t;
    return i;
  };
  /* does the player need runway r: he stands on it, or is lined up with it */
  const mine = (r) => {
    /* the crash laboratory stands on the first runway */
    if (typeof Ct !== 'undefined' && Ct.on) return r === 0;
    if (!S.alive) return !1;
    const R = Pl.RW[r],
      dx = S.pos.x - R.cx,
      dz = S.pos.z - R.cz,
      s = dx * R.ux + dz * R.uz,
      t = Math.abs(-dx * R.uz + dz * R.ux),
      h = S.pos.y - GY;
    if (h < 60 && t < 110 && Math.abs(s) < R.L / 2 + 250) return !0;
    if (h > 1100) return !1;
    const f = S.F.x * R.ux + S.F.z * R.uz,
      al = -Math.sign(f) * s - R.L / 2;
    return Math.abs(f) > 0.93 && al > -R.L && al < 13000 && t < 190 + Math.max(0, al) * 0.07 && h < Math.max(0, al) * 0.11 + 320;
  };
  Ax.mine = mine;
  /* is another aircraft on runway r, or about to land on it */
  Ax.busy = (r) => {
    if (own[r]) return !0;
    for (const p of TR) if (p.r === r && p.st === 'in' && p.s > 15500 - 3600 && p.s < p.g.IN.off) return !0;
    return !1;
  };
  const go = (p, st, s = 0) => {
    p.st = st;
    p.s = s;
    p.i0 = p.i1 = 0;
    p.on = st !== 'away';
    p.t = 0;
  };
  const paintNew = (p) => {
    p.liv = (Math.random() * 11) | 0;
    dress(Ax.jm, p.j, p.liv, 0);
    Ax.jm.instanceColor.needsUpdate = Ax.jm.geometry.attributes.aL.needsUpdate = Ax.jm.geometry.attributes.aT.needsUpdate = !0;
  };
  const traffic = () => {
    HOME.forEach((s, i) => {
      const g = legs(s);
      TR.push({ i, j: Ax.nPark + i, g, r: g.r, k: g.k, up: Ax.jet(s.w ? 0 : 1).up, x: 0, y: 0, z: 0, a: 0, pi: 0, v: 0, vx: 0, vz: 0, w: 0, on: !0, i0: 0, i1: 0, ga: 0, hit: 0 });
    });
    Lv.P = TR;
  };
  /* everybody somewhere in his circle: some wait at the holding points, some roll, some are on their way in */
  const spread = () => {
    own[0] = own[1] = null;
    alley.clear();
    const PH = [
      ['out', (g) => g.OUT.hold - 6],
      ['in', () => 15500 - 5200],
      ['out', (g) => g.OUT.hold - 130],
      ['in', (g) => g.IN.off + 700],
      ['gate', () => 0],
    ];
    TR.forEach((p, i) => {
      const [st, f] = PH[(i + (p.r ? 1 : 0)) % 5];
      p.ga = p.hit = 0;
      paintNew(p);
      go(p, st, f(p.g));
      p.v = st === 'in' ? (p.s < 15500 ? 72 : 9) : 0;
      if (st === 'gate') p.t = 40 + i * 9;
      if (st === 'in' && p.s > p.g.IN.lock) alley.set(p.g.key, p);
    });
  };
  const seenBy = (x, y, z, r) => {
    const c = G.cam.position,
      dx = x - c.x,
      dy = y - c.y,
      dz = z - c.z,
      d = Math.hypot(dx, dy, dz);
    return d < r && dx * jD.x + dy * jD.y + dz * jD.z > d * 0.35;
  };
  const jD = V3();
  const stepT = (p, dt) => {
    const g = p.g,
      k = p.k,
      len = PUSH * k;
    p.t += dt;
    if (p.hit) return;
    if (p.st === 'away') {
      if (p.t > p.w8) {
        /* back into the pattern when nobody else is close ahead on the same line */
        for (const q of TR) if (q !== p && q.r === p.r && q.st === 'in' && q.s < 9500) return;
        const R = Pl.RW[p.r],
          far = 15500 - 5000;
        if (seenBy(R.a[0] - R.ux * far, GY + far * 0.0524, R.a[1] - R.uz * far, 7000)) return;
        paintNew(p);
        go(p, 'in', 5000);
        p.v = 74;
        p.ga = 0;
      }
      return;
    }
    if (p.st === 'gate') {
      p.v = 0;
      if (p.t > 20 + ((p.i * 37) % 30) && !alley.has(g.key)) {
        alley.set(g.key, p);
        go(p, 'push');
      }
      return;
    }
    if (p.st === 'push') {
      const L = g.PU.L - len;
      p.v += clamp((p.s > L - 6 ? 0.4 : 1.5) - p.v, -0.5 * dt, 0.25 * dt);
      p.s += p.v * dt;
      if (p.s >= L) {
        p.s = L;
        p.v = 0;
        if (p.t > L / 1.4 + 22) go(p, 'out', len);
        else p.done = 1;
      }
      return;
    }
    const P = p.st === 'in' ? g.IN : g.OUT;
    let v = 99,
      acc = 0.55,
      dec = 1;
    if (p.st === 'in') {
      const d = 15500 - p.s; /* metres to the threshold */
      if (p.ga) {
        v = 88;
        acc = 1.5;
        p.gy = (p.gy || 0) + dt * 9;
      } else {
        /* the player wants this runway, or something stands on it: go round */
        if (d > 900 && d < 5000 && (mine(p.r) || (own[p.r] && own[p.r] !== p && d < 1500))) {
          p.ga = 1;
          p.gy = Math.max(0, d + TD0) * 0.0524;
          p.gs = p.s;
          if (own[p.r] === p) own[p.r] = null;
        }
        if (d < 3600 && d > 0 && !own[p.r]) own[p.r] = p;
        v = d > -TD0 ? 72 : P.v[p.i0];
        dec = d > -TD0 ? 1 : 2.3;
        if (p.s > P.off && own[p.r] === p) own[p.r] = null;
        /* the taxilane to the stand is let to one at a time */
        if (p.s < P.lock && p.s > P.lock - 160) {
          const o2 = alley.get(g.key);
          if (o2 && o2 !== p) v = Math.min(v, Math.max(0, (P.lock - p.s - 14) * 0.12));
        } else if (p.s >= P.lock) alley.set(g.key, p);
      }
    } else {
      if (p.s < P.hold) {
        v = P.v[p.i0];
        /* at the holding point: wait for the runway */
        const d = P.hold - p.s;
        if (d < 220) {
          let ok = !own[p.r] && !mine(p.r);
          if (ok) for (const q of TR) if (q !== p && q.r === p.r && q.st === 'in' && !q.ga && q.s > 15500 - 6200 && q.s < q.g.IN.off) ok = !1;
          if (ok && d < 12) {
            own[p.r] = p;
            p.t = 0;
          }
          if (own[p.r] !== p) v = Math.min(v, Math.max(0, d - 3) * 0.14);
        }
      } else if (p.s < P.line + 30) {
        v = Math.min(7, P.v[p.i0]);
        p.t = 0;
      } else {
        /* a moment on the line, then full power */
        v = p.t < 5 ? 0 : 128;
        acc = p.v < 12 ? 1.1 : 2.3;
        dec = 1.5;
        if (own[p.r] === p && p.s > P.line + 2900) own[p.r] = null;
      }
      if (p.s > P.free && alley.get(g.key) === p) alley.delete(g.key);
    }
    /* on the ground: keep clear of whoever is ahead */
    const roll = p.st === 'out' && p.s > P.line + 30;
    if (!roll && !p.ga && (p.st === 'out' || p.s > P.off - 260)) {
      const c = Math.sin(p.a),
        s = -Math.cos(p.a);
      const look = (x, z, a2, first, half) => {
        const dx = x - p.x,
          dz = z - p.z,
          f = dx * c + dz * s,
          l = Math.abs(-dx * s + dz * c);
        if (f < 5 || f > 190 || l > 24 + half * 0.4 + f * 0.05) return;
        /* both see each other: the elder goes first */
        if (!first && -dx * Math.sin(a2) + dz * Math.cos(a2) > 5 && Math.abs(dx * Math.cos(a2) + dz * Math.sin(a2)) < 40) return;
        v = Math.min(v, Math.max(0, f - 52 * k - half - 14) * 0.16);
      };
      for (const q of TR) if (q !== p && q.on && q.y < GY + 12) look(q.x, q.z, q.a, q.i < p.i, 32 * q.k);
      if (S.alive && S.pos.y < GY + 14) look(S.pos.x, S.pos.z, 0, !0, 40);
    }
    p.v += clamp(v - p.v, -dec * 1.6 * dt, acc * dt);
    if (p.v < 0) p.v = 0;
    p.s += p.v * dt;
    if (p.st === 'in') {
      if (p.ga ? p.s > p.gs + 16000 : 0) {
        p.w8 = 8 + Math.random() * 16;
        go(p, 'away');
      } else if (p.s >= P.L - 0.3) {
        go(p, 'gate');
        alley.delete(g.key);
      }
    } else if (p.s > P.line + 11500) {
      p.w8 = 5 + Math.random() * 14;
      go(p, 'away');
    }
  };
  /* where it is: the nose wheel and the main wheels both run on the line */
  const set = (p, dt) => {
    const g = p.g,
      len = PUSH * p.k,
      x0 = p.x,
      z0 = p.z,
      y0 = p.y;
    let P, a, b;
    if (p.st === 'gate' || p.st === 'push') {
      P = g.PU;
      a = p.st === 'gate' ? 0 : p.s;
      b = a + len;
    } else {
      P = p.st === 'in' ? g.IN : g.OUT;
      a = p.s;
      b = a - len;
    }
    if (p.ga) {
      const R = Pl.RW[p.r],
        s = p.s - 15500;
      p.x = R.a[0] + R.ux * s;
      p.z = R.a[1] + R.uz * s;
      p.a = Math.atan2(R.ux, -R.uz);
      p.y = GY + p.up + p.gy;
      p.pi = 0.16;
    } else {
      on(P, a, p, 'i0', tmpA);
      on(P, Math.max(0, b), p, 'i1', tmpB);
      let dx = tmpA[0] - tmpB[0],
        dz = tmpA[1] - tmpB[1];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      p.a = Math.atan2(dx, -dz);
      const back = 22 * p.k;
      p.x = tmpA[0] - dx * back;
      p.z = tmpA[1] - dz * back;
      let y = 0;
      p.pi = 0;
      if (p.st === 'in' && p.s < 15500 + TD0 + 500) {
        const d = 15500 + TD0 - p.s;
        y = d > 0 ? d * 0.0524 * ss(-60, 420, d) + 0.6 * ss(0, 60, d) : 0;
        p.pi = d > 0 ? mix(0.045, 0.085, ss(500, 60, d)) : 0.08 * ss(-420, -40, d);
      } else if (p.st === 'out' && p.s > P.line) {
        const d = p.s - P.line - 1750,
          e = Math.max(0, d - 130);
        p.pi = 0.21 * ss(-40, 260, d) * (1 - 0.4 * ss(3000, 9000, d));
        y = e * 0.13 * ss(0, 700, e) + 0.3 * ss(0, 40, e) + p.pi * 1.2;
      }
      p.y = GY + p.up + y;
    }
    p.air = p.y > GY + 40;
    if (dt > 1e-4) {
      p.vx = (p.x - x0) / dt;
      p.vz = (p.z - z0) / dt;
      p.vy = (p.y - y0) / dt;
    }
  };
  const RED = [1, 0.05, 0.03],
    GRN = [0.05, 1, 0.25],
    WHI = [1, 0.95, 0.85];
  /* lamps of one aircraft: x to the right, y up, z towards the tail, in its own metres */
  const LQ = { c: 0, s: 0, cp: 0, sp: 0, p: null, f: null };
  const lamp1 = (x, y, z, col, i, r, kind = 0, ph = 0) => {
    const { c, s, cp, sp, p, f } = LQ,
      e = -z * cp - y * sp,
      u = -z * sp + y * cp;
    f(p.x + (c * x + s * e) * p.k, p.y + u * p.k, p.z + (s * x - c * e) * p.k, col, i, r, kind, ph);
  };
  const lampOn = (p, f) => {
    LQ.c = Math.cos(p.a);
    LQ.s = Math.sin(p.a);
    LQ.cp = Math.cos(p.pi);
    LQ.sp = Math.sin(p.pi);
    LQ.p = p;
    LQ.f = f;
    lamp1(-31, 3.4, 14, RED, 8, 0.5);
    lamp1(31, 3.4, 14, GRN, 8, 0.5);
    if (p.st !== 'gate') lamp1(0, -3.2, 0, RED, 45, 1, 2, p.i * 0.137);
    if (p.air || (p.st === 'out' && p.s > p.g.OUT.hold) || (p.st === 'in' && p.s < p.g.IN.off)) {
      lamp1(-31, 3.4, 15, WHI, 60, 0.9, 2, p.i * 0.21);
      lamp1(31, 3.4, 15, WHI, 60, 0.9, 2, p.i * 0.21);
      lamp1(-4, -1, -8, WHI, 60, 1.3);
      lamp1(4, -1, -8, WHI, 60, 1.3);
    } else if (p.st !== 'gate' && p.st !== 'push') lamp1(0, -3, -21, WHI, 26, 0.8);
  };
  /* ================= vehicles under way ================= */
  const WAYS = [];
  /* kind, how many; places on their ways are fixed, a whole way stops while an aircraft crosses it */
  const wayPlan = () => {
    Ax.roll = { tug: 4 };
    const add = (p, R, v, list, y) => {
      const w = walk(p, R, 6);
      w.i = WAYS.length;
      w.v = v;
      w.go = 1;
      w.y = y;
      w.cars = list;
      WAYS.push(w);
      for (const c of list) (Ax.roll ??= {})[c.k] = (Ax.roll[c.k] || 0) + 1;
      return w;
    };
    const R = RNG(303),
      mixd = (kinds, n) => Array.from({ length: n }, (_, i) => ({ k: kinds[(R() * kinds.length) | 0], q: (i + 0.15 + 0.6 * R()) / n, c: LIVERY[(R() * LIVERY.length) | 0], o: 0, p: 0 })),
      loop = (a0, a1, b) => [[a0, b - 2], [a1, b - 2], [a1, b + 2], [a0, b + 2], [a0, b - 1.9]],
      cross = (a, b0, b1) => [[a - 2, b0], [a - 2, b1], [a + 2, b1], [a + 2, b0], [a - 1.9, b0]],
      AP = ['bags', 'bags', 'van', 'bus', 'dolly', 'tug', 'belt', 'fuel', 'cater'];
    for (const s of [-1, 1]) {
      add(loop(s > 0 ? 350 : 215, 1560, s * 228), 1.9, 7.5, mixd(AP, 9));
      add(loop(s > 0 ? 340 : 210, 2085, s * 536), 1.9, 9, mixd([...AP, 'follow'], 11));
    }
    add(cross(1727, -528, 528), 1.9, 8, mixd(AP, 7));
    add(cross(2093, -528, 528), 1.9, 8, mixd(AP, 6));
    add(loop(310, 1940, TA - 40), 1.9, 8, mixd(['dolly', 'dolly', 'tug', 'load', 'van', 'bags'], 8));
    /* the public: round the horseshoe below, and back down the avenue; one lane inside the other */
    const town = (n, o2, v) => {
      const l = Array.from({ length: n }, (_, i) => ({ k: R() < 0.8 ? 'car' : R() < 0.6 ? 'van' : 'bus', q: (i + 0.8 * R()) / n, c: PAINT[(R() * PAINT.length) | 0], o: 0, p: 0 }));
      add([[-1140, 7 + o2], [226, 7 + o2], [330, 62 - o2], [418, 146 + o2], [1440 + o2 * 0.4, 146 + o2], [1440 + o2 * 0.4, -146 - o2], [418, -146 - o2], [330, -62 + o2], [226, -7 - o2], [-1140, -7 - o2], [-1140, 6.9 + o2]], [60, 80, 60, 60, 60, 60, 80, 60, 5, 5], v, l);
    };
    town(34, 0, 11.5);
    town(28, 3.6, 13);
    add([[-420, -26], [-420, -1330], [-100, -1470], [240, -1525], [1080, -1915], [1640, -2270], [2090, -2520], [2093, -2527], [1643, -2277], [1083, -1922], [243, -1532], [-97, -1477], [-427, -1334], [-427, -26], [-421, -26]], [90, 90, 90, 90, 90, 3, 3, 90, 90, 90, 90, 90, 3, 3], 15, Array.from({ length: 30 }, (_, i) => ({ k: R() < 0.75 ? 'car' : 'van', q: (i + 0.7 * R()) / 30, c: PAINT[(R() * PAINT.length) | 0], o: 0, p: 0 })));
  };
  /* gives every one of them a place in the mesh of its kind */
  const wayFit = () => {
    const n = {};
    for (const w of WAYS)
      for (const c of w.cars) {
        const f = FLEET[c.k],
          i = f.n + (n[c.k] = (n[c.k] || 0) + 1) - 1;
        c.i = i;
        c.f = f;
        f.m.setColorAt(i, COL(c.c));
        f.m.count = i + 1;
        f.roll = 1;
      }
    /* the last places of the tractors are for those that push */
    const f = FLEET.tug;
    f.push = f.n + (n.tug || 0);
    f.mine = want.tug.mine;
    for (let i = 0; i < 4; i++) f.m.setColorAt(f.push + i, COL('#e8eaea'));
    f.m.count = f.push + 4;
  };
  const drive = (dt, cam) => {
    for (const w of WAYS) {
      let near = 1e9;
      for (const c of w.cars) {
        const s = (c.q * w.L + (w.t = w.t || 0)) % w.L;
        on(w, s, c, 'p', tmpA);
        on(w, Math.min(w.L, s + 2.6), c, 'p2', tmpB);
        const dx = tmpB[0] - tmpA[0],
          dz = tmpB[1] - tmpA[1],
          l = Math.hypot(dx, dz) || 1;
        c.x = tmpA[0];
        c.z = tmpA[1];
        c.ux = dx / l;
        c.uz = dz / l;
        near = Math.min(near, Math.abs(c.x - cam.x) + Math.abs(c.z - cam.z));
        if (c.gone) continue;
        const e = c.f.m.instanceMatrix.array,
          o2 = c.i * 16;
        e[o2] = c.ux;
        e[o2 + 1] = 0;
        e[o2 + 2] = c.uz;
        e[o2 + 3] = 0;
        e[o2 + 4] = 0;
        e[o2 + 5] = 1;
        e[o2 + 6] = 0;
        e[o2 + 7] = 0;
        e[o2 + 8] = -c.uz;
        e[o2 + 9] = 0;
        e[o2 + 10] = c.ux;
        e[o2 + 11] = 0;
        e[o2 + 12] = c.x;
        e[o2 + 13] = GY;
        e[o2 + 14] = c.z;
        e[o2 + 15] = 1;
      }
      /* give way to aircraft */
      let stop = 0;
      for (const c of w.cars) {
        for (const p of TR)
          if (p.on && p.y < GY + 9) {
            const dx = p.x - c.x,
              dz = p.z - c.z,
              f = dx * c.ux + dz * c.uz;
            if (f > -8 && dx * dx + dz * dz < 68 ** 2 && p.st !== 'gate') stop = 1;
          }
        if (S.alive && S.pos.y < GY + 9 && S.V > 0.5) {
          const dx = S.pos.x - c.x,
            dz = S.pos.z - c.z;
          if (dx * c.ux + dz * c.uz > -8 && dx * dx + dz * dz < 72 ** 2) stop = 1;
        }
      }
      w.go += clamp((stop ? 0 : 1) - w.go, -dt * 0.7, dt * 0.35);
      w.t = (w.t + w.v * w.go * dt) % w.L;
    }
    for (const k in FLEET) if (FLEET[k].roll) FLEET[k].m.instanceMatrix.needsUpdate = !0;
  };
  /* ================= what happens to them when something hits them ================= */
  const FLY = []; /* thrown vehicles */
  const e1 = new THREE.Euler();
  const toss = (f, i, x, y, z, vx, vy, vz) => {
    if (FLY.length > 160) return;
    FLY.push({ f, i, x, y, z, vx, vy, vz, a: Math.random() * TAU, b: 0, c: 0, wa: (Math.random() - 0.5) * 5, wb: (Math.random() - 0.5) * 7, wc: (Math.random() - 0.5) * 6, t: 0, h: f.h * 0.35 });
  };
  const tumble = (dt) => {
    for (let k = FLY.length; k--;) {
      const q = FLY[k];
      q.t += dt;
      q.vy -= 9.81 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.a += q.wa * dt;
      q.b += q.wb * dt;
      q.c += q.wc * dt;
      const g = GY + q.h;
      if (q.y < g) {
        q.y = g;
        if (q.vy < -2.5) {
          Sh.bits?.('cbit', V3(q.x, q.y, q.z), V3(q.vx * 0.3, 3, q.vz * 0.3), 5, 6, { r: 1.5 });
          q.vy *= -0.28;
        } else q.vy = 0;
        const d = Math.exp(-dt * 2.4);
        q.vx *= d;
        q.vz *= d;
        q.wa *= d;
        q.wb *= Math.exp(-dt * 4);
        q.wc *= Math.exp(-dt * 4);
      }
      q.f.m.setMatrixAt(q.i, jM.compose(jP.set(q.x, q.y - q.h * Math.cos(q.b) * Math.cos(q.c), q.z), jQ.setFromEuler(e1.set(q.c, q.a, q.b, 'YXZ')), jS.set(1, 1, 1)));
      q.f.m.instanceMatrix.needsUpdate = !0;
      if (q.t > 9 || (q.t > 2 && Math.abs(q.vx) + Math.abs(q.vz) + Math.abs(q.wa) < 0.4 && q.y <= g + 0.01)) FLY.splice(k, 1);
    }
  };
  /* vehicles within r of p fly off with v; pw how hard */
  const sweep = (x, z, r, vx, vz, pw, away) => {
    for (const k in FLEET) {
      const f = FLEET[k];
      for (const c of f.L) {
        if (!c.on) continue;
        const dx = c.x - x,
          dz = c.z - z,
          d2 = dx * dx + dz * dz,
          R2 = r + f.len * 0.4;
        if (d2 > R2 * R2 || c.y > GY + 3) continue;
        c.on = 0;
        const d = Math.sqrt(d2) || 1,
          q = pw * (0.5 + 0.7 * Math.random());
        toss(f, c.i, c.x, c.y + f.h * 0.4, c.z, (away ? (dx / d) * q : vx * 0.55 + (dx / d) * q * 0.4) + (Math.random() - 0.5) * 3, 2 + q * 0.28, (away ? (dz / d) * q : vz * 0.55 + (dz / d) * q * 0.4) + (Math.random() - 0.5) * 3);
        if (k !== 'cone') hitN++;
      }
    }
    for (const w of WAYS)
      for (const c of w.cars) {
        if (c.gone || c.x === undefined) continue;
        const dx = c.x - x,
          dz = c.z - z,
          d = Math.hypot(dx, dz) || 1;
        if (d > r + c.f.len * 0.4) continue;
        c.gone = 1;
        hitN++;
        const q = pw * (0.5 + 0.7 * Math.random());
        toss(c.f, c.i, c.x, GY + 1, c.z, (away ? 0 : vx * 0.55) + (dx / d) * q * 0.7, 2 + q * 0.28, (away ? 0 : vz * 0.55) + (dz / d) * q * 0.7);
      }
  };
  let hitN = 0;
  /* people run from what comes at them, out of its way */
  const RUN = [];
  const flee = (x, z, r) => {
    CREW.forEach((c, i) => {
      if (c.run) return;
      const p = (c.p ??= W(c[0], c[1])),
        dx = p[0] - x,
        dz = p[1] - z,
        d = Math.hypot(dx, dz) || 1;
      if (d > r) return;
      c.run = 0.01;
      RUN.push((c.q = { c, i, x: p[0], z: p[1], ux: dx / d, uz: dz / d, v: 4 + Math.random() * 1.6 }));
      Ax.crewM.setColorAt(i, jC.setRGB(0.75, c[4], 0));
      Ax.crewM.instanceColor.needsUpdate = !0;
    });
  };
  const running = (dt) => {
    for (let k = RUN.length; k--;) {
      const q = RUN[k];
      q.c.run += dt;
      q.x += q.ux * q.v * dt;
      q.z += q.uz * q.v * dt;
      Ax.crewM.setMatrixAt(q.i, jM.makeRotationY(-Math.atan2(q.uz, q.ux)).setPosition(q.x, GY, q.z));
      Ax.crewM.instanceMatrix.needsUpdate = !0;
      if (q.c.run > 11) {
        Ax.crewM.setColorAt(q.i, jC.setRGB(0, q.c[4], 0));
        Ax.crewM.instanceColor.needsUpdate = !0;
        RUN.splice(k, 1);
      }
    }
  };
  /* an aircraft on the ground is destroyed: it breaks in three, drops on its belly and burns; its shadow goes with its shape */
  const broken = (q, on2) => {
    const a = Ax.jm.geometry.attributes.aL;
    a.setW(q.i ?? q.j, (a.getW(q.i ?? q.j) % 10) + (on2 ? 10 : 0));
    a.needsUpdate = !0;
  };
  const wreckJet = (q, v, big) => {
    if (q.on === 0 || q.hit) return;
    const mv = q.g !== undefined,
      i = mv ? q.j : q.i,
      h = mv ? q.a : q.h,
      p = V3(q.x, GY + 3, q.z);
    if (mv) {
      q.hit = 1;
      if (own[q.r] === q) own[q.r] = null;
      alley.forEach((o2, k) => o2 === q && alley.delete(k));
    } else q.on = 0;
    broken(mv ? { j: i } : { i }, 1);
    pose(Ax.jm, i, q.x + v.x * 0.06, Math.min(q.y, GY + 4.6 * (q.s || q.k)) - 1.7 * (q.s || q.k), q.z + v.z * 0.06, h + (Math.random() - 0.5) * 0.25, 0.02, (Math.random() - 0.5) * 0.22, q.s || q.k);
    Ax.jm.instanceMatrix.needsUpdate = !0;
    Bl.boom?.(p, big ? 50 : 34, { v: v.clone().multiplyScalar(0.2) });
    for (const k of ['wallp0', 'wallp1', 'row3', 'floorp', 'cowlp']) Sh.bits?.(k, p, v.clone().multiplyScalar(0.35).setY(6), 12, 24, { r: 10 });
    sweep(q.x, q.z, 24, 0, 0, 13, 1);
    flee(q.x, q.z, 90);
  };
  const v5 = V3(),
    qi2 = new THREE.Quaternion();
  /* the player's aircraft against all of them; it is near the ground */
  const crash = () => {
    if (!S.alive || S.wreck || S.pos.y > GY + 45) return;
    qi2.copy(S.q).invert();
    const v = S.vel,
      sp = S.V,
      fast = Math.hypot(v.x, v.z);
    /* palms and pylons reach higher than the wheels */
    if (S.pos.y >= GY + 8 && S.pos.y < GY + 26 && fast > 20) for (const [f, l, r] of HITS) fell(S.pos.x + S.F.x * f - S.F.z * l, S.pos.z + S.F.z * f + S.F.x * l, r + 1, v.x, v.z);
    /* what the wheels, the engines and the hull run over */
    if (S.pos.y < GY + 8 && fast > 1.5) {
      const c = S.F.x,
        s = S.F.z,
        h = Math.hypot(c, s) || 1;
      hitN = 0;
      for (const [f, l, r] of HITS) sweep(S.pos.x + (c / h) * f - (s / h) * l, S.pos.z + (s / h) * f + (c / h) * l, r, v.x, v.z, Math.min(26, fast * 0.5));
      if (S.pos.y < GY + 20) for (const [f, l, r] of HITS) fell(S.pos.x + (c / h) * f - (s / h) * l, S.pos.z + (s / h) * f + (c / h) * l, r + 1.5, v.x, v.z);
      if (hitN) {
        S.shake = Math.min(1, 0.3 + hitN * 0.2);
        S.vel.multiplyScalar(1 - Math.min(0.2, 0.03 * hitN));
        Snd.at?.('crunch', S.pos, G.cam.position, 1.1, 1.1);
        if (fast > 26 && Math.random() < 0.5 * hitN) S.lose?.(Math.random() < 0.5 ? 'e2' : 'e3', v5.copy(S.pos).setY(GY + 2).clone(), V3(0, 1, 0), v.clone());
      }
      if (fast > 5) flee(S.pos.x + (c / h) * 30, S.pos.z + (s / h) * 30, 46);
    }
    const test = (q, k, h, y) => {
      const dx = q.x - S.pos.x,
        dz = q.z - S.pos.z;
      if (dx * dx + dz * dz > 5200) return !1;
      /* a few points of the other hull and wings, seen from the player's */
      const c = Math.sin(h),
        s = -Math.cos(h);
      for (const [f, l, u] of JPTS) {
        v5.set(q.x + (c * f - s * l) * k - S.pos.x, y + u * k - S.pos.y, q.z + (s * f + c * l) * k - S.pos.z).applyQuaternion(qi2);
        const x = Math.abs(v5.x),
          hull = x < 3.6 + 2.2 * k && Math.abs(v5.z) < 35 && Math.abs(v5.y) < 6.5,
          wing = x < 33 && Math.abs(v5.z - ((x - 3) * 0.62 - 3)) < 6 && Math.abs(v5.y - 0.4) < 3.6;
        if (!hull && !wing) continue;
        const at = V3(q.x + (c * f - s * l) * k, Math.max(GY + 2, y + u * k), q.z + (s * f + c * l) * k),
          rel = Math.hypot(v.x - (q.vx || 0), v.z - (q.vz || 0), v.y);
        if (rel < 1.2) return !1;
        if (rel > 24) {
          wreckJet(q, v, 1);
          if (hull) S.wreckNow?.(at, V3(-v.x, 0, -v.z).normalize(), sp, 'bld');
          else S.lose?.(v5.x < 0 ? 'wiL' : 'wiR', at, V3(0, 1, 0), v.clone());
        } else {
          /* a bump at walking pace: a wing tip and a lot of paperwork */
          if (wing && !hull && x > 18) S.lose?.(v5.x < 0 ? 'woL' : 'woR', at, V3(0, 1, 0), v.clone());
          S.vel.multiplyScalar(-0.12);
          S.shake = 1;
          Snd.at?.('crunch', at, G.cam.position, 1.2, 0.9);
          if (q.g) q.v = 0;
        }
        return !0;
      }
      return !1;
    };
    for (const q of Ax.planes) if (q.on && test(q, q.s, q.h, q.y)) return;
    for (const q of TR) if (q.on && !q.hit && test(q, q.k, q.a, q.y)) return;
  };
  const HITS = [
      [26, 0, 3.4],
      [4, 0, 5],
      [-10, 0, 5],
      [6, 11.9, 2.6],
      [6, -11.9, 2.6],
      [-1, 21, 2.4],
      [-1, -21, 2.4],
    ],
    JPTS = [
      [28, 0, 0],
      [18, 0, 0],
      [8, 0, 0],
      [-4, 0, 0],
      [-16, 0, 0],
      [-26, 0, 1],
      [-26, 0, 8],
      [-2, 9.6, -1.5],
      [-2, -9.6, -1.5],
      [-6, 16, 0],
      [-6, -16, 0],
      [-12, 28, 1.4],
      [-12, -28, 1.4],
      [-29, 9, 2],
      [-29, -9, 2],
    ];
  /* something went off, or a heavy piece came down */
  Ax.blast = (p, r, pw = 1) => {
    if (p.y > GY + 40 || r < 4) return;
    const [a, b] = LC(p.x, p.z);
    if (a < -2600 || a > 5200 || b < -3200 || b > 2700) return;
    sweep(p.x, p.z, r * 0.8, 0, 0, clamp(r * 0.7, 6, 24), 1);
    fell(p.x, p.z, r * 0.6, 0, 0);
    flee(p.x, p.z, r * 2 + 50);
    for (const q of Ax.planes) if (q.on && Math.hypot(q.x - p.x, q.z - p.z) < r * 0.85 + 9) LATE.push([q, 0.12 + Math.random() * 0.5]);
    for (const q of TR) if (q.on && !q.hit && q.y < GY + 30 && Math.hypot(q.x - p.x, q.z - p.z) < r * 0.85 + 9) LATE.push([q, 0.12 + Math.random() * 0.5]);
    void pw;
  };
  Ax.thud = (p, v, m, r) => {
    if (p.y > GY + 14 || m < 2500 || !(v.x * v.x + v.z * v.z + v.y * v.y > 260)) return;
    sweep(p.x, p.z, r + 1, v.x, v.z, 9);
    fell(p.x, p.z, r + 1, v.x, v.z);
    for (const l of [Ax.planes, TR])
      for (const q of l) {
        if (!q.on || q.hit || q.y > GY + 12) continue;
        /* within the outline of the hull or a wing */
        const k = q.s || q.k,
          h = q.g ? q.a : q.h,
          dx = p.x - q.x,
          dz = p.z - q.z,
          f = Math.abs(dx * Math.sin(h) - dz * Math.cos(h)),
          t = Math.abs(dx * Math.cos(h) + dz * Math.sin(h));
        if (f < 30 * k + r && t < 31 * k + r && (t < 3.2 * k + r || f < 9 * k + r)) wreckJet(q, v, m > 2e4);
      }
  };
  /* cars on the upper road and on top of the car parks: each knows the slab it stands on */
  const UP = [];
  const upper = () => {
    const f = FLEET.car;
    for (const c of f.L) {
      if (c.y < GY + 3) continue;
      const [a, b] = LC(c.x, c.z);
      if (c.y > GY + 12) {
        const i = Ax.PARK.findIndex((q) => a > q[0] - 1 && a < q[1] + 1);
        UP.push({ c, s: Ax.G2.get('p' + i + (b > 0 ? 1 : -1)), m: null });
      } else {
        let q = null,
          m = 1e9;
        for (const w of Ax.way.sp) {
          const d = Math.hypot((w.a.x + w.b.x) / 2 - c.x, (w.a.z + w.b.z) / 2 - c.z);
          if (d < m) {
            m = d;
            q = w;
          }
        }
        UP.push({ c, q });
      }
    }
  };
  const slabOf = (u) => {
    for (const m of u.s.mem) {
      if (m.H[1] > 0.4 || m.c.y < GY + 15) continue;
      const dx = u.c.x - m.c.x,
        dz = u.c.z - m.c.z;
      if (Math.abs(dx * m.E[0].x + dz * m.E[0].z) <= m.H[0] + 0.2 && Math.abs(dx * m.E[2].x + dz * m.E[2].z) <= m.H[2] + 0.2) return m;
    }
    return { st: 0 };
  };
  /* palms and pylons */
  const FELL = [];
  const fell = (x, z, r, vx, vz) => {
    PALM.forEach((q, i) => {
      if (q.dn) return;
      const p = (q.p ??= W(q[0], q[1])),
        dx = p[0] - x,
        dz = p[1] - z;
      if (dx * dx + dz * dz > r * r) return;
      q.dn = 1;
      q.m = new THREE.Matrix4();
      Ax.palm.getMatrixAt(i, q.m);
      const l = Math.hypot(vx, vz);
      FELL.push({ q, i, t: 0, a: l > 1 ? Math.atan2(vz, vx) : Math.atan2(dz, dx), v: 0.5 + l * 0.02, k: 0 });
      Sh.bits?.('soil', V3(p[0], GY + 0.5, p[1]), V3(vx * 0.2, 4, vz * 0.2), 6, 5, { r: 1 });
    });
    Ax.PYL.forEach((q, i) => {
      if (q.dn || Math.hypot(q[0] - x, q[1] - z) > r + 1.5) return;
      q.dn = 1;
      q.m = new THREE.Matrix4();
      Ax.pyl.getMatrixAt(i, q.m);
      jM.copy(q.m).elements[5] *= 0.07;
      Ax.pyl.setMatrixAt(i, jM);
      Ax.pyl.instanceMatrix.needsUpdate = !0;
      for (let k = 0; k < 4; k++) Sh.bits?.('glass', V3(q[0], GY + 3 + (k * q[2]) / 4, q[1]), V3(vx * 0.4, 2, vz * 0.4), 14, 12, { r: 2 });
      Snd.at?.('crunch', V3(q[0], GY + 8, q[1]), G.cam.position, 1, 1.2);
      hitN++;
    });
  };
  const felling = (dt) => {
    for (let k = FELL.length; k--;) {
      const f = FELL[k];
      f.v += dt * 1.4;
      f.k = Math.min(1.5, f.k + f.v * dt);
      jV.set(-Math.sin(f.a), 0, Math.cos(f.a));
      jM.makeRotationAxis(jV, -f.k);
      const e = f.q.m.elements;
      jN.copy(f.q.m).setPosition(0, 0, 0).premultiply(jM).setPosition(e[12], e[13], e[14]);
      Ax.palm.setMatrixAt(f.i, jN);
      Ax.palm.instanceMatrix.needsUpdate = !0;
      if (f.k >= 1.5) FELL.splice(k, 1);
    }
  };
  const jV = V3(),
    jN = new THREE.Matrix4();
  /* what stood on a roof or hung on a wall that is no longer there */
  let chk = 0;
  const fallen = (dt) => {
    if ((chk -= dt) > 0) return;
    chk = 0.35;
    if (St.used)
      for (const u of UP) {
        if (!u.c.on) continue;
        if (u.q ? u.q.st : u.s && u.s.mem && (u.m ??= slabOf(u)).st) {
          u.c.on = 0;
          toss(FLEET.car, u.c.i, u.c.x, u.c.y + 0.5, u.c.z, (Math.random() - 0.5) * 2, -0.5, (Math.random() - 0.5) * 2);
        }
      }
    /* the panes of the cab and the turning aerial go with what carries them */
    if (St.used) {
      if (Ax.pane.visible && lost('tower', 80)) {
        Ax.pane.visible = !1;
        const t = Ax.tower;
        Sh.bits?.('glass', v5.set(t.x, t.y, t.z), V00, 40, 12, { r: 8 });
      }
      if (Ax.dish.visible && lost('radar', 21)) Ax.dish.visible = !1;
    }
    if (!Bd.L.length) return;
    for (const r of ROOFM)
      if (!r.gone && City.top(r.p.x, r.p.z) < r.p.y - 1.4) {
        r.gone = 1;
        if (r.s) St.hit(r.s, r.p, 1.4, v5.set(0, -2, 0));
      }
    for (const w of WORDS)
      if (!w.gone && City.top(w.x, w.z) < w.y) {
        w.gone = 1;
        words(w, 0);
      }
  };
  /* has structure g lost a member higher than h metres */
  const lost = (g, h) => {
    const L = Ax.G2.get(g).mem;
    if (L) for (const m of L) if (m.st && m.c.y > GY + h) return !0;
    return !1;
  };
  const words = (w, on2) => {
    const a = Ax.signM.geometry.attributes.position;
    for (let i = 0; i < 12; i++) a.array[w.v * 3 + i] = on2 || i % 3 !== 1 ? w.k[i] : -99;
    a.needsUpdate = !0;
  };
  /* tractors that push: one for each aircraft on its way out of a stand, backing off when it is done */
  const TUGS = [null, null, null, null];
  const tugs = (dt) => {
    const f = FLEET.tug;
    if (!f) return;
    for (const p of TR) if (p.st === 'push' && p.on && !p.hit && !TUGS.some((t) => t && t.p === p)) {
      const i = TUGS.indexOf(null);
      if (i >= 0) TUGS[i] = { p, d: 0 };
    }
    for (let i = 0; i < TUGS.length; i++) {
      const t = TUGS[i],
        j = f.push + i;
      if (!t) {
        f.m.setMatrixAt(j, JZ);
        continue;
      }
      const p = t.p,
        c = Math.sin(p.a),
        s = -Math.cos(p.a);
      if (p.st === 'push' && !p.hit) {
        const e = 22 * p.k + 5;
        t.x = p.x + c * e;
        t.z = p.z + s * e;
        t.c = c;
        t.s = s;
      } else {
        /* unhooked: away to the side of the way it came */
        t.d += dt * Math.min(5, 0.5 + t.d * 0.6);
        if (t.d > 70 || p.hit) {
          TUGS[i] = null;
          continue;
        }
      }
      const q = t.d * 0.02,
        x = t.x + t.c * t.d * 0.25 - t.s * t.d * 0.95 * t0(p),
        z = t.z + t.s * t.d * 0.25 + t.c * t.d * 0.95 * t0(p);
      f.m.setMatrixAt(j, jM.makeRotationY(-(Math.atan2(t.s, t.c) + Math.PI + Math.min(1.3, q * 3) * t0(p) * -1)).setPosition(x, GY, z));
    }
    f.m.instanceMatrix.needsUpdate = !0;
  };
  const t0 = (p) => (p.g.s.b > 0 ? 1 : -1);
  /* the player's own tractor, for the main program: where its middle is, and where it looks, in degrees */
  Ax.tug = (x, z, h) => {
    const f = FLEET.tug,
      c = f?.L[f.mine];
    if (!c || !c.on) return !1;
    c.x = x;
    c.z = z;
    c.t = (h - 90) * DEG;
    f.m.setMatrixAt(c.i, jM.makeRotationY(-c.t).setPosition(x, GY, z));
    f.m.instanceMatrix.needsUpdate = !0;
    return !0;
  };
  /* the man at the player's gate lifts his wands when the aircraft comes in */

  const marshal = () => {
    const c = CREW[CREW.mine],
      st = Ax.stand[0];
    if (!c || c.run) return;
    const w = S.alive && S.pos.y < GY + 9 && S.V > 0.3 && S.V < 16 && Math.hypot(S.pos.x - st.x, S.pos.z - st.z) < 170 ? 2 : 0;
    if (w === wav) return;
    wav = w;
    Ax.crewM.setColorAt(CREW.mine, jC.setRGB(w / 4, c[4], 0));
    Ax.crewM.instanceColor.needsUpdate = !0;
  };
  const LATE = [],
    V00 = V3();
  /* ================= lights that move are lent by live.js: add(x, y, z, colour, strength, size, kind, phase) ================= */
  /* live: the player flies (no replay, no laboratory) */
  Ax.fly = (dt, add2, live = !0) => {
    if (!Ax.jm) return;
    if (Ax.dish) {
      const p = Ax.dish.userData.p;
      Ax.dish.setMatrixAt(0, jM.makeRotationY(-G.t * 1.26).setPosition(p[0], GY + 24.4, p[1]));
      Ax.dish.instanceMatrix.needsUpdate = !0;
    }
    const c = G.cam.position,
      d = distA(c.x, c.z);
    G.cam.getWorldDirection(jD);
    if (dt > 0) {
      for (const p of TR) {
        /* far away nobody sees them; keep them going in coarser steps */
        stepT(p, dt);
        if (p.on && !p.hit) set(p, dt);
      }
      for (let i = LATE.length; i--;) if ((LATE[i][1] -= dt) < 0) wreckJet(LATE.splice(i, 1)[0][0], V00, 0);
      if (live) crash();
      /* pieces of the player's aircraft tear through what stands about */
      if (S.wreck && d < 3000)
        for (const b of Wr.B)
          if (b.on && !b.rest && b.p.y < GY + 9 && b.v.x * b.v.x + b.v.z * b.v.z > 120) Ax.thud(b.p, b.v, b.hull ? 3e4 : 4e3, b.hull ? 3.2 : 1.4);
      fallen(dt);
      tugs(dt);
      marshal();
      if (FLY.length) tumble(dt);
      if (RUN.length) running(dt);
      if (FELL.length) felling(dt);
    }
    const n = Ax.nPark;
    const u = G.u.uSun.value,
      sx = u.x / Math.max(u.y, 0.17),
      sz = u.z / Math.max(u.y, 0.17);
    TR.forEach((p, i) => {
      const J = Ax.uJ[i];
      p.w = p.on && !p.hit ? 0 : 1;
      if (!p.on) {
        Ax.jm.setMatrixAt(p.j, JZ);
        J.w = 0;
        return;
      }
      if (!p.hit) pose(Ax.jm, p.j, p.x, p.y, p.z, p.a, p.pi, 0, p.k);
      const h = p.y - GY - p.up;
      if (h < 90) {
        const x = p.x - sx * h - OX,
          z = p.z - sz * h - OZ,
          c = Math.sin(p.a),
          s = -Math.cos(p.a);
        J.set(x * ux + z * uz, x * rx + z * rz, Math.atan2(c * rx + s * rz, c * ux + s * uz), h > 6 ? -p.k : p.k);
      } else J.w = 0;
      if (!p.hit) lampOn(p, add2);
    });
    Ax.jm.count = n + TR.length;
    Ax.jm.instanceMatrix.needsUpdate = !0;
    if (d < 5000 || dt === 0) drive(dt, c);
    level(d);
  };
  const JZ = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -999, 0);
  /* metres from the terminals; vehicles have a plain far shape, small things are only drawn from near */
  const distA = (x, z) => {
    x -= OX;
    z -= OZ;
    const a = x * ux + z * uz,
      b = x * rx + z * rz;
    return Math.hypot(Math.max(0, -1000 - a, a - 2200), Math.max(0, Math.abs(b) - 560));
  };
  let lv0 = -1;
  const level = (d) => {
    Ax.tuft.visible = d < 9000 && G.cam.position.y < GY + 42 && G.level > 0;
    const h = Math.max(d, (G.cam.position.y - GY) * 0.9),
      l = h < 650 ? 0 : h < 2600 ? 1 : h < 9000 ? 2 : 3;
    if (l === lv0) return;
    lv0 = l;
    for (const k in FLEET) {
      const f = FLEET[k];
      f.m.geometry = l ? f.far : f.near;
      f.m.visible = l < 2 || (l < 3 && f.len > 4 && k !== 'dolly');
    }
    Ax.crewM.visible = l < 2;
    Ax.fence.visible = l < 3;
    Ax.palm.visible = l < 3;
    Ax.signM.visible = l < 3;
  };
  Ax.reset = () => {
    if (!Ax.jm) return;
    LATE.length = FLY.length = 0;
    for (const q of Ax.planes) {
      if (!q.on) {
        q.on = 1;
        broken(q, 0);
        pose(Ax.jm, q.i, q.x, q.y, q.z, q.h, 0, 0, q.s);
      }
    }
    for (const k in FLEET)
      for (const c of FLEET[k].L)
        if (!c.on) {
          c.on = 1;
          FLEET[k].m.setMatrixAt(c.i, jM.makeRotationY(-c.t).setPosition(c.x, c.y, c.z));
          FLEET[k].m.instanceMatrix.needsUpdate = !0;
        }
    for (const w of WAYS) for (const c of w.cars) c.gone = 0;
    for (const r of ROOFM) r.gone = 0;
    for (const u of UP) u.m = null;
    Ax.pane.visible = Ax.dish.visible = !0;
    FELL.length = 0;
    for (const [l, m] of [[PALM, Ax.palm], [Ax.PYL, Ax.pyl]])
      l.forEach((q, i) => {
        if (!q.dn) return;
        q.dn = 0;
        m.setMatrixAt(i, q.m);
        m.instanceMatrix.needsUpdate = !0;
      });
    for (const w of WORDS)
      if (w.gone) {
        w.gone = 0;
        words(w, 1);
      }
    TUGS.fill(null);
    CREW.forEach((c, i) => {
      if (!c.run) return;
      c.run = 0;
      const p = W(c[0], c[1]);
      Ax.crewM.setMatrixAt(i, jM.makeRotationY(-(c[2] + ANG)).setPosition(p[0], GY, p[1]));
      Ax.crewM.setColorAt(i, jC.setRGB(c[3] / 4, c[4], 0));
      Ax.crewM.instanceMatrix.needsUpdate = Ax.crewM.instanceColor.needsUpdate = !0;
    });
    RUN.length = 0;
    for (const p of TR) broken(p, 0);
    spread();
    for (const p of TR) if (p.on) set(p, 0);
  };
  /* ================= lights of the field ================= */
  /* Kinds of places.js: 0 steady, 1 blink, 2 strobe, 3 glide path, 4 rabbit; with a direction (an angle in the world, ph):
     5 this colour seen from there, red from behind; 6 and warm white from behind; 7 and white from behind; 8 seen from there only */
  const paved = (a, b) => {
    /* metres outside of all taxiways and aprons, negative on them */
    const u = Math.floor((a - CA) / CL),
      v = Math.floor((b - CB) / CL);
    let m = 99;
    if (u < 0 || v < 0 || u >= NA || v >= NB) return m;
    for (const i of CELL[v * NA + u]) {
      const [x, z, da, db, L, hw, kk, sr] = Q[i],
        ar = kk > 49,
        k = ar ? kk - 50 : kk;
      if (k !== K.tx && k !== K.ap) continue;
      const p = a - x,
        q = b - z;
      let s, t;
      if (ar) {
        const l = Math.hypot(p, q),
          R = Math.abs(sr);
        s = R * Math.atan2(da * q - db * p, da * p + db * q);
        s = Math.abs(s) - L / 2;
        t = Math.abs(l - R) - hw;
      } else {
        s = p * da + q * db;
        s = Math.max(-s, s - L);
        t = Math.abs(-p * db + q * da) - hw;
      }
      m = Math.min(m, s > 0 && t > 0 ? Math.hypot(s, t) : Math.max(s, t));
    }
    return m;
  };
  const lights = (LT) => {
    const warm = '#fff0cf',
      onRw = (x, z, e) => {
        for (const r of Pl.RW) {
          const dx = x - r.cx,
            dz = z - r.cz;
          if (Math.abs(dx * r.ux + dz * r.uz) < r.L / 2 + 4 && Math.abs(-dx * r.uz + dz * r.ux) < r.W / 2 + e) return !0;
        }
        return !1;
      };
    let n = 0;
    Pl.RW.forEach((r, j) => {
      const L = r.L,
        long = j < 2,
        fw2 = Math.atan2(r.uz, r.ux),
        bk = Math.atan2(-r.uz, -r.ux),
        lo = (s, t, c, i, z, k = 0, ph = 0, y = 0.4) => {
          LT(r.a[0] + r.ux * s - r.uz * t, GY + y, r.a[1] + r.uz * s + r.ux * t, c, i, z, k, ph);
          n++;
        };
      /* edges: the last 600 m are yellow for whoever runs towards them */
      for (let s = 0; s <= L; s += 60)
        for (const t of [-31.5, 31.5])
          if (s > L - 600) lo(s, t, '#ffbe3c', 3.4, 0.42, 6, bk);
          else if (s < 600) lo(s, t, '#ffbe3c', 3.4, 0.42, 6, fw2);
          else lo(s, t, warm, 3.4, 0.42);
      /* centre line: white, red and white, red */
      for (let s = 15, i = 0; s < L; s += long ? 15 : 30, i++) {
        const f = L - s,
          red = (d) => d < 300 || (d < 900 && i % 2);
        if (f < 900) lo(s, 0.6, red(f) ? '#ff3020' : '#ffffff', 1.8, 0.3, 7, bk, 0.12);
        else if (s < 900) lo(s, 0.6, red(s) ? '#ff3020' : '#ffffff', 1.8, 0.3, 7, fw2, 0.12);
        else lo(s, 0.6, '#ffffff', 1.8, 0.3, 0, 0, 0.12);
      }
      for (const e of [0, 1]) {
        const out = e ? fw2 : bk, /* the way to an aircraft on its approach */
          S2 = (v) => (e ? L + v : -v);
        for (let t = -30; t <= 30; t += 3) lo(S2(2.5), t, '#30ff80', 3.4, 0.42, 5, out);
        for (const q of [-1, 1]) for (let i = 0; i < 5; i++) lo(S2(2.5), q * (33.5 + i * 3), '#30ff80', 3.4, 0.42, 8, out);
        /* touchdown zone */
        if (long) for (let i = 1; i <= 30; i++) for (const t of [-11.6, -10.1, -8.6, 8.6, 10.1, 11.6]) lo(S2(-i * 30), t, '#ffffff', 2, 0.3, 8, out, 0.12);
        const N = Ax.appr(r, e);
        for (let k = 1; k <= N; k++) {
          const s = S2(k * 30),
            y = k < 4 ? 0.25 : 1.35;
          for (const t of [-1.8, -0.9, 0, 0.9, 1.8]) lo(s, t, '#ffffff', 4, 0.5, 8, out, y);
          if (k === 10) for (let t = 4.5; t <= 15; t += 1.5) for (const q of [-1, 1]) lo(s, t * q, '#ffffff', 4, 0.5, 8, out, y);
          if (k >= 10) lo(s, 0, '#ffffff', 30, 0.75, 4, k / N, y + 0.3);
          if (k < 10 && long) for (const q of [-1, 1]) for (const t of [8.2, 9.7, 11.2]) lo(s, t * q, '#ff3a28', 3, 0.45, 8, out, y);
          if (k < 10) for (const q of [-1, 1]) if (k === 5) for (const t of [5, 6.2, 12.6]) lo(s, t * q, '#ffffff', 3.4, 0.45, 8, out, y);
        }
        for (let k = 0; k < 4; k++) lo(e ? L - 410 : 410, (e ? 1 : -1) * (46 + k * 9), '#ffffff', 18, 0.8, 3, [2.5, 2.83, 3.17, 3.5][3 - k], 0.9);
      }
    });
    /* taxiways: green along the middle, closer in bends; blue at the edges */
    const at = (a, b, y, c, i, z, k = 0, ph = 0) => {
      const p = W(a, b);
      LT(p[0], GY + y, p[1], c, i, z, k, ph);
      n++;
    };
    for (const q of Q) {
      const kk = q[6],
        ar = kk > 49,
        k = ar ? kk - 50 : kk;
      if (k !== K.tx) continue;
      const L = q[4],
        R = Math.abs(q[7]),
        m0 = Math.atan2(q[3], q[2]),
        pos = (s, t) => {
          if (ar) {
            const g = m0 + (s - L / 2) / R;
            return [q[0] + Math.cos(g) * (R + t), q[1] + Math.sin(g) * (R + t)];
          }
          return [q[0] + q[2] * s - q[3] * t, q[1] + q[3] * s + q[2] * t];
        },
        st = ar && R < 400 ? 12 : 30,
        lead = q[8] > 0;
      let i = 0;
      for (let s = st / 2; s < L; s += st, i++) {
        const p = pos(s, 0.5),
          w = W(...p);
        if (onRw(w[0], w[1], 2) && !lead) continue;
        at(p[0], p[1], 0.12, lead && i % 2 ? '#ffd23c' : '#28e878', 1.7, 0.27);
      }
      const e = ar ? (R < 400 ? 14 : 30) : 58;
      for (let s = e / 2; s < L; s += e)
        for (const t of [-(q[5] + 1.3), q[5] + 1.3]) {
          const p = pos(s, t),
            w = W(...p);
          if (paved(p[0], p[1]) > 0.7 && !onRw(w[0], w[1], 9)) at(p[0], p[1], 0.4, '#3a62ff', 2.2, 0.32);
        }
    }
    for (const q of Q) {
      if (q[6] !== K.ap) continue;
      for (const [a0, b0, a1, b1] of [
        [q[0], q[1] - q[5] - 1.3, q[0] + q[4], q[1] - q[5] - 1.3],
        [q[0], q[1] + q[5] + 1.3, q[0] + q[4], q[1] + q[5] + 1.3],
        [q[0] - 1.3, q[1] - q[5], q[0] - 1.3, q[1] + q[5]],
        [q[0] + q[4] + 1.3, q[1] - q[5], q[0] + q[4] + 1.3, q[1] + q[5]],
      ]) {
        const l = Math.hypot(a1 - a0, b1 - b0);
        for (let s = 20; s < l; s += 58) {
          const a = mix(a0, a1, s / l),
            b = mix(b0, b1, s / l);
          if (paved(a, b) > 0.7 && !(Math.abs(b) < 215 && a > 200 && a < 1600)) at(a, b, 0.4, '#3a62ff', 2.2, 0.32);
        }
      }
    }
    /* holding points: a red bar in the pavement, yellow lamps winking on both sides */
    for (const h of HOLDS) {
      for (let t = -13.5; t <= 13.5; t += 3) at(h.a - h.da - h.db * t, h.b - h.db + h.da * t, 0.12, '#ff2a18', 2.2, 0.3);
      for (const v of [-1, 1])
        for (const u of [0, 0.5]) at(h.a - h.db * v * (HW + 9 + u * 1.2), h.b + h.da * v * (HW + 9 + u * 1.2), 0.9, '#ffc02a', 9, 0.6, 1, u);
    }
    Ax.stat.lights = n;
  };
  /* ================= for the main program: ways between the player's gate and the runways ================= */
  /* A way is { X: x, z, metres so far of every point, v: highest speed there, n, L, via: names of the taxiways in order }. Ax.at(way, s) gives
     x, z and the heading in degrees at s metres.
     Ax.taxi.push[runway]: tail first out of the stand, for the nose wheel's line (the main wheels are ahead on it, 28.3 m);
     Ax.taxi.out[runway]: from there to the holding point; Ax.taxi.in[exit]: from the runway's centre line to the stand. */
  const plot = () => {
    const st = Ax.stand[0],
      R = 1762,
      way = (p, r, via, o = {}) => Object.assign(pace(walk(p, r), o), { via, pts: p }),
      head = (da, db) => (Math.atan2(ux * da + rx * db, -(uz * da + rz * db)) / DEG + 360) % 360,
      stop = [st.a, st.b];
    const T = Ax.taxi;
    T.push = {};
    T.out = {};
    T.in = {};
    for (const [n, sd, t, e, nm, rn] of [
      ['34R', 1, TD, A0 + 18, ['R', 'D', 'E1'], 0],
      ['34L', -1, TC, 18, ['R', 'C', 'B1'], 1],
    ]) {
      const q = [R, st.b - sd * 84];
      T.push[n] = walk([stop, [R, st.b], q], 45, 4);
      T.push[n].h = head(0, sd);
      T.out[n] = way([q, [R, t], [e, t], [e, sd * (HB - 96.5)]], [48, 50], nm, { stop: 1 });
      const [x, z] = W(e, sd * (HB - 96.5));
      Ax.hold[n] = { n: nm[2], x, z, h: head(0, sd), r: rn, line: W(e, sd * HB) };
    }
    /* from the exits */
    const last = [[R, st.b], stop],
      N = (a) => [[a, TE], [a, TD], [R, TD]],
      Z = (a) => [[a, TB], [a, TC], [R, TC]];
    const IN = {
      E3: [[[R, TE]], ['E', 'R']],
      E5: [N(2130), ['E', 'S', 'D', 'R']],
      E7: [N(2640), ['E', 'U', 'D', 'R']],
      E8: [[[R, TE]], ['E', 'R']],
      E6: [N(1290), ['E', 'D', 'R']],
      E4: [N(400), ['E', 'D', 'R']],
      B3: [Z(2130), ['B', 'S', 'C', 'R']],
      B5: [Z(2640), ['B', 'U', 'C', 'R']],
      B7: [[[R, TB]], ['B', 'R']],
      B6: [Z(1120), ['B', 'C', 'R']],
      B4: [Z(330), ['B', 'C', 'R']],
    };
    for (const x of Ax.exits) {
      const q = IN[x.n],
        p0 = W(x.p[0][0], x.p[0][1]);
      Object.assign(x, { x: p0[0], z: p0[1], s: Math.abs(x.p[0][0] - (x.f > 0 ? (x.r ? 0 : A0) : x.r ? L1 : A1)), rw: x.r ? (x.f > 0 ? '34L' : '16R') : x.f > 0 ? '34R' : '16L', v: 25 });
      if (!q) continue;
      const pts = [x.p[0], x.p[1], x.p[2], ...q[0], ...last],
        r = [600, 300, ...q[0].map(() => 45), 45];
      T.in[x.n] = way(pts, r, [x.n, ...q[1]], { fast: 480, stop: 1 });
      x.way = T.in[x.n];
    }
    Ax.exits.sort((a, b) => a.r - b.r || a.f - b.f || a.s - b.s);
    Ax.names = Object.fromEntries(Object.entries(ways).map(([k, l]) => [k, l.map((q) => walk(q.p, q.R))]));
    Ax.gate = st.n;
  };
  const aO = { p: 0 };
  Ax.at = (w, s, o2 = {}) => {
    s = clamp(s, 0, w.L);
    on(w, s, aO, 'p', tmpA);
    on(w, Math.max(0, s - 2), aO, 'p', tmpB);
    if (s < 2) on(w, 2, aO, 'p', tmpB);
    const f = s < 2 ? -1 : 1;
    o2.x = tmpA[0];
    o2.z = tmpA[1];
    o2.h = (Math.atan2((tmpA[0] - tmpB[0]) * f, -(tmpA[1] - tmpB[1]) * f) / DEG + 360) % 360;
    o2.v = w.v ? w.v[Math.min(w.n - 1, aO.p + 1)] : 1.5;
    return o2;
  };
  /* ================= everything, once the city stands: LT adds a point of light ================= */
  Pl.stands = [];
  Ax.build = (LT) => {
    const t = [performance.now()],
      tick = (k) => {
        t.push(performance.now());
        (Ax.ms ??= {})[k] = Math.round(t.at(-1) - t.at(-2));
      };
    numbers();
    take();
    parkPlan();
    for (const h of HOME) h.used = 0;
    shore();
    fence();
    signPlan();
    tick('shore');
    /* sharper at the low angles one sees a runway from */
    for (const k of ['tAsphalt', 'tConcrete', 'tTurf']) if (G.u[k]?.value) G.u[k].value.anisotropy = 8;
    field();
    tufts();
    tick('field');
    steel(LT);
    tick('steel');
    panes();
    palms();
    pylons(LT);
    signs({ value: Ax.tAt });
    tick('green');
    parked();
    tick('jets');
    equip();
    wayPlan();
    machines();
    wayFit();
    upper();
    crew();
    dish();
    if (typeof Fk !== 'undefined') folkIn();
    traffic();
    plot();
    Ax.reset();
    tick('apron');
    lights(LT);
    tick('lights');
  };
}
