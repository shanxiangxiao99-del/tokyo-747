/* Sights of the new map: the great orange suspension bridge across the harbour mouth, and the snow-capped volcano in the west.
   The bridge is made of the same members as every other steel structure, so it tears, sags and falls like one. */
const Vs = {};
{
  /* ---------- the bridge: 1540 m from shore to shore, 1040 m between the towers, room for a jumbo underneath ---------- */
  Vs.A = [600, 4420];
  Vs.B = [2350, 4250];
  /* where the famous ones stand: x, z, turn, height of their foot, circle kept clear */
  Vs.P0 = {
    castle: [-1500, -6100, Math.PI, 4, 92],
    liberty: [2950, 5750, Math.PI + 0.25, 4, 92],
    tiananmen: [-6830, -5000, 0.4, 4, 104],
    opera: [1530, 2738, Math.PI, 4, 118],
    clock: [1478, -5190, 0.32, 4, 40],
    torii: [0, 0, 0, -0.9, 0],
    arch: [8560, 2560, 0, 4, 66],
    /* one for every large part of the map */
    pearl: [10150, -260, 0.3, 4, 84],
    twist: [-6400, 4300, 0.5, 4, 72],
    opener: [9250, -7650, 1, 4, 72],
    needle: [-4200, -9000, 0.4, 4, 84],
    bamboo: [-14600, -1800, 0.5, 4, 66],
    bullet: [2700, -6300, 0.3, 4, 62],
    sail: [9720, 1640, 0, 4, 56],
    orb: [1970, 3830, 0, 4, 96],
    cntower: [17500, -4650, 3.1, 4, 64],
    towerbridge: [1540, -4825, 0, 0, 0],
    eiffel: [7440, 2560, Math.PI / 4, 4, 118],
    twins: [-130, -2790, 0.5, 4, 130],
    wheel: [3420, 2150, 0.6, 4, 44],
    ring: [1800, 690, 0.5, 4, 122],
    sky: [1000, -1050, 0.9, 4, 140],
    loop: [-1050, 230, 0.35, 4, 66],
    /* more of the world (wonder.js) */
    pyramid: [8904, -4656, 0, 4, 176],
    arena: [-12336, -6936, 0.5, 4, 104],
    pisa: [-8016, -336, 0, 4, 20],
    heaven: [-7056, 1824, 0, 4, 52],
    taj: [11952, -4896, 0.15, 4, 74],
    parthenon: [5304, -5856, 0.35, 4, 46],
  };
  /* how much larger than the model. Kevin wants them gigantic: the gate as high as a tower of sixty floors, the statue taller than any house in town. S0: how large they were before 26.5 */
  const S0 = { castle: 2.1, liberty: 3.4, tiananmen: 2.4, clock: 2.4, arch: 2.4, pearl: 1.8, cntower: 1.55, bamboo: 1.3, twist: 1.35, opener: 1.35, bullet: 1.4, sail: 1.4, orb: 1.35, needle: 1.1, opera: 1.35, ring: 1.4, sky: 1.25, loop: 1.35 };
  Vs.SC = { castle: 5, liberty: 6, tiananmen: 6, opera: 2.6, clock: 4, arch: 4.6, pearl: 2.3, cntower: 2, bamboo: 1.8, twist: 1.6, opener: 1.7, bullet: 2.2, sail: 2.4, orb: 1.8, needle: 1.4, ring: 2.4, sky: 2.1, loop: 2.4, pyramid: 2.6, arena: 3.4, pisa: 6.5, heaven: 5.5, taj: 4.2, parthenon: 7.5 };
  /* the three iron towers, the glass pair and the wheel: the same for them */
  Vs.UP = { tower: 2, tree: 1.6, eiffel: 1.8, twins: 1.2, wheel: 2.2 };
  for (const k in Vs.SC) {
    Vs.P0[k][4] = Math.round(Vs.P0[k][4] * (1 + (Vs.SC[k] - 1) * 0.85));
    Vs.P0[k][5] = Vs.SC[k];
  }
  Vs.P0.eiffel[4] = 270;
  Vs.P0.twins[4] = 156;
  Vs.P0.wheel[4] = 96;
  for (const k in Vs.SC) Vs.UP[k] = Vs.SC[k] / (S0[k] || Vs.SC[k]);
  /* two round glass towers at the water's edge, joined by a bridge in the sky */
  Vs.TK = 1.55;
  Vs.TH = 1.32;
  Vs.before = () => {
    const [X, Z, A] = Vs.P0.twins,
      c = Math.cos(A),
      s = Math.sin(A),
      K = Vs.TK,
      H = Vs.TH;
    for (const e of [-1, 1]) {
      const x = X + c * 40 * K * e,
        z = Z + s * 40 * K * e,
        k = 4,
        t = Math.PI / 2 / k,
        poly = (r, h, y, st, sd = 0.631) => {
          for (let i = 0; i < k; i++) City.add(x, z, 2 * r * Math.sin(t), 2 * r * Math.cos(t), h, A + (i * Math.PI) / k, sd, st, GY + y);
        };
      let y = 0;
      for (const [r, h] of [
        [26, 196.8],
        [24.6, 61.5],
        [22, 45.1],
        [18.6, 32.8],
        [15, 24.6],
        [11, 16.4],
        [7, 12.3],
      ]) {
        poly(r * K, h * H, y, 4);
        y += h * H;
      }
      City.add(x, z, 6, 6, 11, A, 0.4, 7, GY + y);
      City.add(x, z, 3, 3, 28, A, 0.4, 7, GY + y + 11);
      City.add(x, z, 1.3, 1.3, 24, A, 0.4, 7, GY + y + 39);
      /* the round annex behind */
      const ax = x + (-s * 34 + c * 6 * e) * K,
        az = z + (c * 34 + s * 6 * e) * K;
      for (let i = 0; i < 3; i++) City.add(ax, az, 24 * K * Math.sin(Math.PI / 6), 24 * K * Math.cos(Math.PI / 6), 176.3 * H, A + (i * Math.PI) / 3, 0.631, 4);
    }
    City.add(X, Z, 34 * K, 8.5, 8.2, A, 0.21, 4, GY + 168.1 * H);
    /* halls at their foot */
    City.add(X, Z, 150 * K, 62 * K, 20.5, A, 0.58, 4);
    City.add(X + s * 47 * K, Z - c * 47 * K, 110 * K, 28 * K, 12.3, A, 0.58, 3);
  };
  /* plain road bridges on piers: from a to b, highest in the middle */
  const link = (a, b, top, e0, e1, half) => {
    const S = City.Solid,
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz),
      n = Math.round(L / 16),
      an = Math.atan2(dz, dx),
      p = [],
      sd = [],
      y = [],
      yd = (t) => mix(e0, e1, t / L) + (top - mix(e0, e1, t / L)) * Math.sin(Math.PI * clamp(t / L, 0, 1)) ** 1.3;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * L;
      p.push([a[0] + (dx * t) / L, a[1] + (dz * t) / L]);
      sd.push(t);
      y.push(yd(t));
    }
    const way = { p, s: sd, y };
    City.ways.push(way);
    const rm = City.roadMesh(City.ribbon(p, half, (x, z) => yd(((x - a[0]) * dx + (z - a[1]) * dz) / L), 1.6)),
      cut = [0],
      pl = new S(),
      ref = {};
    for (let i = 3; i < n - 1; i += 3) {
      cut.push(i);
      if (y[i] < 8.2) continue;
      pl.grp(0);
      const [X, Z] = p[i];
      for (const q of half > 8 ? [-0.55, 0.55] : [0]) pl.box(X - Math.sin(an) * q * half, y[i] / 2 - 2, Z + Math.cos(an) * q * half, 2.8, y[i] + 1.6, 3.2, an, '#a7a196');
      pl.box(X, y[i] - 2.3, Z, 3, 2, half * 1.9, an, '#b3ada1');
    }
    cut.push(n);
    ref.W = St.way(rm, p, sd, y, half, cut, { road: 1, way });
    St.reg(pl.build(), () => ({ kind: 'pier', W: ref.W }));
    for (let i = 1; i < n; i += 2) for (const q of [-1, 1]) Pl.LT(p[i][0] - Math.sin(an) * q * half * 0.95, y[i] + 8.5, p[i][1] + Math.cos(an) * q * half * 0.95, '#ffc98a', 4, 1.2, 9);
  };
  Vs.roads = () => {
    link([Vs.LK[0][0], Vs.LK[1][0]], [Vs.LK[0][1], Vs.LK[1][1]], 27, 4.5, 4.5, 11.5);
    /* ramps up to the bascule bridge */
    const [x, , z] = [Vs.P0.towerbridge[0], 0, Vs.P0.towerbridge[1]];
    for (const e of [-1, 1]) {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const u = 122 + ((i + 0.5) / n) * 118,
          y = mix(9, 4.1, (i + 0.5) / n);
        City.proxy(x + e * u, z, 118 / n, 17, y - 1, 0, 0);
      }
      link([x + e * 121, z], [x + e * 244, z], 6.7, 9, 4.3, 8.4);
    }
  };
  /* what is made of steel: struts under the sky bridge, a big wheel by the bay */
  Vs.steel = () => {
    const S = City.Solid,
      LT = Pl.LT,
      o = new S().grp('twb'),
      [X, Z, A] = Vs.P0.twins,
      f = (u, y, v = 0) => V3(X + Math.cos(A) * u - Math.sin(A) * v, GY + y, Z + Math.sin(A) * u + Math.cos(A) * v);
    for (const v of [-2.4, 2.4])
      for (const e of [-1, 1]) {
        o.beam(f(e * 15.4 * Vs.TK, 131 * Vs.TH, v * 0.4), f(e * 1.2, 168 * Vs.TH, v), 1.1, '#b9bec2');
        LT(...f(e * 40 * Vs.TK, 389.5 * Vs.TH + 63, 0).toArray(), '#ff2a14', 6, 2, 1, 0.3 + e * 0.1);
      }
    /* the iron tower of Paris, two thirds bigger than life: four curved legs that meet above the second platform */
    {
      o.grp('eif');
      const [ex, ez, ea] = Vs.P0.eiffel,
        K = 1.68 * Vs.UP.eiffel,
        /* outer edge of a leg and its width at a height */
        ro = (y) => (y < 57 ? mix(62.5, 35.5, Math.pow(y / 57, 0.86)) : y < 115 ? mix(35.5, 20.2, Math.pow((y - 57) / 58, 0.9)) : mix(20.2, 5, Math.pow((y - 115) / 161, 0.62))),
        lw = (y) => (y < 57 ? mix(25, 17.5, y / 57) : y < 115 ? mix(17.5, 13, (y - 57) / 58) : mix(13, 0, 1)),
        at = (u, y, v) => V3(ex + (Math.cos(ea) * u - Math.sin(ea) * v) * K, GY + y * K, ez + (Math.sin(ea) * u + Math.cos(ea) * v) * K),
        B1 = '#6b4c34',
        B2 = '#7a583d',
        B3 = '#5e432e',
        ys = [];
      for (let y = 0; y < 57; y += 5.71) ys.push(y);
      for (let y = 57; y < 115; y += 5.81) ys.push(y);
      ys.push(115);
      const leg = (sx, sz, y, i) => {
        /* corners of the leg, going round */
        const r = ro(y),
          q = r - lw(y),
          a = [
            [r, r],
            [q, r],
            [q, q],
            [r, q],
          ][i & 3];
        return at(sx * a[0], y, sz * a[1]);
      };
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          for (let k = 0; k < ys.length - 1; k++) {
            const a = ys[k],
              b = ys[k + 1],
              t = mix(1.5, 0.9, a / 115) * K;
            for (let i = 0; i < 4; i++) {
              o.beam(leg(sx, sz, a, i), leg(sx, sz, b, i), t, B1);
              o.beam(leg(sx, sz, b, i), leg(sx, sz, b, i + 1), t * 0.5, B2);
              o.beam(leg(sx, sz, a, i), leg(sx, sz, b, i + 1), t * 0.36, B2);
              o.beam(leg(sx, sz, a, i + 1), leg(sx, sz, b, i), t * 0.36, B2);
            }
          }
          const f = at(sx * 50, -1, sz * 50);
          o.grp(null);
          o.box(f.x, GY + 1.2, f.z, 34 * K, 6, 34 * K, ea, '#b3a994');
          o.grp('eif');
        }
      /* the arches between the feet */
      for (let s = 0; s < 4; s++) {
        const c = Math.round(Math.cos((s * Math.PI) / 2)),
          d = Math.round(Math.sin((s * Math.PI) / 2)),
          p = (u, y, r) => at(c * u - d * r, y, d * u + c * r),
          n = 16;
        for (const [R, y0] of [
          [37, 11],
          [40.4, 11],
        ])
          for (let i = 0; i < n; i++) {
            const g = (k) => {
              const a = Math.PI * (k / n),
                y = y0 + Math.sin(a) * (R + 1.5);
              return p(-Math.cos(a) * R, y, ro(Math.min(y, 56)) - 1.2);
            };
            o.beam(g(i), g(i + 1), 0.95 * K, B2);
          }
        for (let i = 1; i < n; i++) {
          const a = Math.PI * (i / n),
            f = (R) => p(-Math.cos(a) * R, 11 + Math.sin(a) * (R + 1.5), ro(Math.min(11 + Math.sin(a) * R, 56)) - 1.2);
          o.beam(f(37), f(40.4), 0.45 * K, B2);
          if (i > 2 && i < n - 2) o.beam(f(40.4), p(-Math.cos(a) * 40.4, 55, ro(55) - 1.2), 0.3 * K, B2);
        }
        /* rims of the platforms, with their galleries */
        for (const [y, r, h] of [
          [57, 38.5, 5.4],
          [115, 22.5, 4.4],
        ]) {
          for (let i = 0; i < 6; i++) {
            const u0 = -r + (i * r) / 3,
              q = p(u0 + r / 6, y, r - 1);
            o.box(q.x, q.y + 0.6 * K, q.z, (r / 3) * K + 0.05, h * K, 2.2 * K, ea + (s * Math.PI) / 2, i & 1 ? B1 : B3);
          }
          for (let i = 0; i <= 12; i++) o.beam(p(-r + (i * r) / 6, y + h / 2, r), p(-r + (i * r) / 6, y + h / 2 + 2.6, r), 0.22 * K, B2);
          o.beam(p(-r, y + h / 2 + 2.6, r), p(r, y + h / 2 + 2.6, r), 0.35 * K, B2);
        }
      }
      for (const [y, r] of [
        [56, 37],
        [114.5, 21.4],
      ])
        for (let i = 0; i < 9; i++) {
          if (i === 4 && y < 60) continue;
          const q = at(((i % 3) - 1) * r * 0.66, y, (((i / 3) | 0) - 1) * r * 0.66);
          o.box(q.x, q.y, q.z, r * 0.66 * K, 1.1 * K, r * 0.66 * K, ea, B3);
        }
      /* the single shaft */
      const c1 = (i, y) => {
        const r = ro(y);
        return at([1, -1, -1, 1][i & 3] * r, y, [1, 1, -1, -1][i & 3] * r);
      };
      let y = 115;
      while (y < 274) {
        const b = Math.min(276, y + Math.max(4.2, ro(y) * 0.5)),
          t = mix(1.5, 0.7, (y - 115) / 160) * K;
        for (let i = 0; i < 4; i++) {
          o.beam(c1(i, y), c1(i, b), t, B1);
          o.beam(c1(i, b), c1(i + 1, b), t * 0.5, B2);
          const m0 = c1(i, y).lerp(c1(i + 1, y), 0.5),
            m1 = c1(i, b).lerp(c1(i + 1, b), 0.5);
          if (y < 205) {
            o.beam(c1(i, y), m1, t * 0.38, B2);
            o.beam(m0, c1(i, b), t * 0.38, B2);
            o.beam(c1(i + 1, y), m1, t * 0.38, B2);
            o.beam(m0, c1(i + 1, b), t * 0.38, B2);
            o.beam(m0, m1, t * 0.45, B2);
          } else {
            o.beam(c1(i, y), c1(i + 1, b), t * 0.4, B2);
            o.beam(c1(i + 1, y), c1(i, b), t * 0.4, B2);
          }
        }
        y = b;
      }
      const bx = (Y, w, h, c) => o.box(ex, GY + Y * K, ez, w * K, h * K, w * K, ea, c);
      bx(277, 15.5, 2.4, B3);
      bx(280.4, 12, 4.4, B1);
      bx(284, 13.4, 1.4, B3);
      bx(287.5, 7, 6, B2);
      bx(292.5, 5, 4.2, B1);
      for (let q = 295; q < 330; q += 6) bx(q + 3, mix(2.2, 0.7, (q - 295) / 35), 6, B3);
      /* lamps: gold all over, thousands of flashes once it is dark */
      for (let i = 0; i < 190; i++) {
        const v = hashI(i, 3, 9),
          Y = 276 * v ** 1.5,
          a = hashI(i, 5, 9),
          r = ro(Y),
          s = (i & 3) * (Math.PI / 2),
          w = Y < 115 ? (hashI(i, 8, 9) < 0.5 ? -1 : 1) * (r - a * lw(Y)) : (a * 2 - 1) * r,
          q = at(Math.cos(s) * w - Math.sin(s) * r, Y, Math.sin(s) * w + Math.cos(s) * r);
        LT(q.x, q.y, q.z, i % 3 ? '#fff4e0' : '#ffbe6a', i % 3 ? 46 : 9, i % 3 ? 1.1 : 1.6, i % 3 ? 10 : 9, hashI(i, 6, 9));
      }
      for (const a of [0, 1]) LT(ex, GY + 331 * K, ez, a ? '#ff2a14' : '#eaf2ff', a ? 6 : 90, a ? 2 : 4, 1, a * 0.5);
      for (const [Y, w, h] of [
        [0, 60, 57],
        [57, 42, 58],
        [115, 20, 85],
        [200, 9, 76],
        [276, 4, 54],
      ])
        City.soft(ex, ez, w * 1.7 * K, w * 1.7 * K, h * K, ea, GY + Y * K);
    }
    /* the wheel: two rims, spokes, thirty-six cabins, legs on both sides */
    o.grp('whl');
    const [wx, wz, wa] = Vs.P0.wheel,
      Q = Vs.UP.wheel,
      R = 58,
      H = 66,
      n = 48,
      w = (a, r, v) => V3(wx + (Math.cos(wa) * Math.cos(a) * r - Math.sin(wa) * v) * Q, GY + (H + Math.sin(a) * r) * Q, wz + (Math.sin(wa) * Math.cos(a) * r + Math.cos(wa) * v) * Q),
      W = '#e9ecee';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        m = (a + b) / 2,
        cl = ['#d2382f', '#e98a1f', '#f0c92c', '#3fa650', '#2a7fc4', '#7b4fb0'][i % 6];
      for (const v of [-2.6, 2.6]) {
        o.beam(w(a, R, v), w(b, R, v), 0.55 * Q, W);
        o.beam(w(a, R - 5, v), w(b, R - 5, v), 0.42 * Q, W);
        o.beam(w(a, R, v), w(b, R - 5, v), 0.22 * Q, W);
        o.beam(w(a, 2.6, v * 1.6), w(a, R - 5, v), (i % 3 ? 0.17 : 0.4) * Q, W);
      }
      o.beam(w(a, R, -2.6), w(a, R, 2.6), 0.32 * Q, W);
      const p = w(a, R + 2.4, 0);
      o.box(p.x, p.y, p.z, 2.3 * Q, 2.5 * Q, 2.3 * Q, wa, cl);
      o.box(p.x, p.y + 0.2 * Q, p.z, 2.4 * Q, 1.2 * Q, 2.4 * Q, wa, '#26343c');
      o.beam(w(a, R, 0), w(a, R + 1.3, 0), 0.2 * Q, W);
      const q = w(m, R - 2.4, 0);
      LT(q.x, q.y, q.z, cl, 7, 1.5, 9);
      const u = w(a, R * 0.5, 0);
      if (i % 2) LT(u.x, u.y, u.z, '#cfe6ff', 3, 1.1, 9);
    }
    o.beam(w(0, 0, -9), w(0, 0, 9), 3.4 * Q, '#c4c9cc');
    for (const v of [-1, 1])
      for (const e of [-1, 1]) {
        const g = w(0, 0, v * 8.4),
          b = V3(wx + (Math.cos(wa) * e * 25 - Math.sin(wa) * v * 15) * Q, GY - 0.5, wz + (Math.sin(wa) * e * 25 + Math.cos(wa) * v * 15) * Q);
        o.beam(b, g, 2.1 * Q, W);
      }
    St.reg(o.build('#ffdcb0', 0, 0.09), (g) => (g === 'whl' || g === 'eif' ? { towers: [{}] } : {}));
    Bc.steel(LT);
    Vs.roads();
  };
  Vs.clear = (x, z, m = 0) => {
    if (Math.abs(z - 2560) < 52 && x > 7440 && x < 8560) return !0;
    for (const k in Vs.P0) {
      const q = Vs.P0[k];
      if (q[4] && (x - q[0]) ** 2 + (z - q[1]) ** 2 < (q[4] + m) ** 2) return !0;
    }
    return !1;
  };
  /* the road from the old shore to the new district: x from, to; z from, to */
  Vs.LK = [
    [5560, 7420],
    [560, 2080],
  ];
  /* a hub of towers and one of tall houses in the new district (x, z, radius, height) */
  Vs.HB = [
    [7480, 1520, 380, 150],
    [10350, -560, 460, 230],
    [-6400, 4250, 480, 250],
    [9250, -7700, 480, 240],
    /* towns on the new outskirts */
    [-13200, 9800, 620, 190],
    [-9200, -15600, 640, 210],
    [12600, -15200, 620, 200],
    [3200, -19200, 560, 170],
    [-14600, -1800, 560, 180],
    [-19400, 6200, 600, 160],
    [18600, -11000, 520, 150],
    [8900, 1700, 420, 190],
    /* downtown at the foot of the needle tower */
    [16650, -5350, 700, 250],
    /* and at the foot of the highest one */
    [-4200, -9000, 640, 230],
    [9050, 3350, 380, 150],
  ];
  City.MEGA.push(...Vs.HB);
  City.HUBS.push(...Vs.HB);
  const RING = [6780, 1180, 7050, 960, 8300, 900, 9250, 1050, 9820, 1420, 9960, 1720, ...Bc.L, 7900, 4130, 7120, 3820, 6760, 3150, 6700, 2100];
  /* new ground in the bay: a district of its own, with a long lawn between the iron tower and the arch */
  Vs.land = (d, m, N) => {
    const k = HS / N,
      inR = (x, z) => {
        let c = !1;
        for (let i = 0, j = RING.length - 2; i < RING.length; j = i, i += 2)
          if (RING[i + 1] > z !== RING[j + 1] > z && x < ((RING[j] - RING[i]) * (z - RING[i + 1])) / (RING[j + 1] - RING[i + 1]) + RING[i]) c = !c;
        return c;
      };
    for (let j = Math.floor((880 - HX) / k); j < (4150 - HX) / k; j++)
      for (let i = Math.floor((6680 - HX) / k); i < (9880 - HX) / k; i++) {
        const x = HX + (i + 0.5) * k,
          z = HX + (j + 0.5) * k;
        if (!inR(x, z)) continue;
        /* the lawn, a round park behind the arch, a green shore in the west */
        const g = (Math.abs(z - 2560) < 74 && x > 7390 && x < 8500) || Math.hypot(x - 9180, z - 2560) < 210 || (x < 6900 && z > 1900 && z < 3300);
        m[j * N + i] = g ? 2 : 1;
      }
    d.land.push([RING]);
  };
  Vs.keep = () => {
    for (const k in Vs.P0) if (Vs.P0[k][4]) City.keep.push([Vs.P0[k][0], Vs.P0[k][1], Vs.P0[k][4]]);
    /* the concert hall looks out over the water */
    City.keep.push([1590, 2880, 125], [1610, 2990, 90]);
    for (const e of [-1, 1]) for (let u = 122; u < 260; u += 24) City.keep.push([Vs.P0.towerbridge[0] + e * u, Vs.P0.towerbridge[1], 26]);
    for (let u = 0; u < 1; u += 0.03) City.keep.push([mix(...Vs.LK[0], u), mix(...Vs.LK[1], u), 26]);
    const [ax, az] = Vs.A,
      dx = Vs.B[0] - ax,
      dz = Vs.B[1] - az,
      l = Math.hypot(dx, dz);
    for (let t = -760; t < 2380; t += 26) if (t < 120 || t > 1490) City.keep.push([ax + (dx / l) * t, az + (dz / l) * t, t > -90 && t < 120 ? 46 : t > 1490 && t < 1650 ? 46 : 24]);
  };
  Vs.gate = () => {
    const S = City.Solid,
      LT = Pl.LT,
      A = V3(Vs.A[0], 0, Vs.A[1]),
      d = V3(Vs.B[0], 0, Vs.B[1]).sub(A).normalize(),
      s = V3(-d.z, 0, d.x),
      an = Math.atan2(d.z, d.x),
      T = [290, 1330],
      E = [40, 1580],
      mid = 810,
      HW = 13.6,
      TOP = 190,
      red = '#b23a26',
      red2 = '#a33322',
      red3 = '#c24a33',
      con = '#b6afa2',
      con2 = '#a19a8d',
      P = (t, y, q = 0) => A.clone().addScaledVector(d, t).addScaledVector(s, q).setY(y),
      /* deck: a flat arch over the water, then six in a hundred down to the streets */
      yd = (t) => (t < E[0] ? Math.max(7.2, 59 - (E[0] - t) * 0.062) : t > E[1] ? Math.max(7.2, 59 - (t - E[1]) * 0.062) : 59 + 11 * (1 - ((t - mid) / 770) ** 2)),
      cy = (t) => {
        const a = Math.abs(t - mid);
        if (a <= 520) return yd(mid) + 5 + (TOP - yd(mid) - 5) * (a / 520) ** 2;
        const u = (a - 520) / 250;
        return mix(TOP, 60, u) - 26 * u * (1 - u);
      };
    const o = new S().grp('gate');
    const bx = (t, y, q, l, h, w, c) => {
      const p = P(t, y, q);
      o.box(p.x, y, p.z, l, h, w, an, c);
    };
    for (const t of T) {
      /* stepped legs, slimmer above every cross beam */
      const tier = [
        [8, 34, 11.4, 9.2],
        [34, 59, 11, 8.8],
        [59, 82, 10.2, 8],
        [82, 98, 10.2, 8],
        [98, 114, 9.2, 7.3],
        [114, 129, 9.2, 7.3],
        [129, 144, 8.2, 6.6],
        [144, 159, 8.2, 6.6],
        [159, 173, 7.3, 6],
        [173, 188, 7.3, 6],
      ];
      for (const sd of [-1, 1]) {
        const q = sd * (HW + 2.2);
        for (const [y0, y1, l, w] of tier) {
          const y = (y0 + y1) / 2,
            h = y1 - y0;
          bx(t, y, q, l, h, w * 0.62, red);
          bx(t, y, q, l * 0.8, h, w * 0.82, red2);
          bx(t, y, q, l * 0.56, h, w, red);
          /* flutes catch the light */
          for (const e of [-0.21, 0.21]) bx(t + l * e, y, q, 0.7, h, w + 0.5, red3);
        }
        bx(t, 189.2, q, 6.2, 2.4, 5, red2);
        bx(t, 191.2, q, 4.4, 1.8, 3.6, red);
        const p = P(t, 193.6, q);
        LT(p.x, p.y, p.z, '#ff2a14', 5, 2, 1, sd * 0.2 + 0.3);
      }
      /* cross beams: a box, a brow and upright ribs, brackets in the corners */
      for (const [y, h, w] of [
        [90, 11.5, 6.4],
        [121, 10.5, 5.8],
        [151, 9.5, 5.2],
        [180.5, 9, 4.8],
      ]) {
        bx(t, y, 0, w * 0.62, h, HW * 2 - 2.6, red2);
        bx(t, y + h / 2 - 0.8, 0, w * 0.9, 1.6, HW * 2 - 2.6, red);
        bx(t, y - h / 2 + 0.6, 0, w * 0.82, 1.2, HW * 2 - 2.6, red);
        for (let i = -5; i <= 5; i++) bx(t, y - 0.2, i * 2.05, w * 0.78, h - 2.6, 0.75, red3);
        for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) bx(t, y - h / 2 - 1 - k * 2, sd * (HW - 2.8 + k * 0.85), w * 0.66, 2, 3.4 - k * 1.1, red);
      }
      /* below the road: crossed braces */
      for (const [a, b] of [
        [9, 32],
        [32, 55],
      ])
        for (const e of [-3.2, 3.2]) {
          o.beam(P(t + e, a, -HW), P(t + e, b, HW), 1.9, red2);
          o.beam(P(t + e, a, HW), P(t + e, b, -HW), 1.9, red2);
          o.beam(P(t + e, b, -HW), P(t + e, b, HW), 1.7, red);
        }
      o.grp(null);
      const p = P(t, 0);
      o.box(p.x, 1, p.z, 26, 15, 50, an, con);
      o.box(p.x, 3.2, p.z, 21, 13, 45, an, con2);
      o.box(p.x, -2, p.z, 34, 8, 60, an, con2);
      /* the ring that keeps ships off */
      for (let k = 0; k < 20; k++) {
        const a0 = (k / 20) * TAU,
          a1 = ((k + 1) / 20) * TAU,
          f = (a) => P(t + Math.cos(a) * 30, 0, Math.sin(a) * 46),
          u = f(a0),
          v = f(a1);
        o.box((u.x + v.x) / 2, 0.4, (u.z + v.z) / 2, u.distanceTo(v) + 1.2, 9, 4.4, Math.atan2(v.z - u.z, v.x - u.x), k & 1 ? con : con2);
      }
      o.grp('gate');
      City.proxy(p.x, p.z, 36, 64, 6, an, 0);
    }
    /* anchorages with their pylons */
    o.grp(null);
    for (const [t, g] of [
      [E[0], -1],
      [E[1], 1],
    ]) {
      const p = P(t + g * 16, 0);
      o.box(p.x, 24, p.z, 58, 58, 36, an, con);
      o.box(p.x, 14, p.z, 64, 38, 42, an, con2);
      City.proxy(p.x, p.z, 64, 42, 50, an, 0);
      for (const q of [-1, 1]) {
        const w = P(t - g * 8, 0, q * (HW + 5.4));
        o.box(w.x, 33, w.z, 13, 74, 10.5, an, con);
        o.box(w.x, 73, w.z, 11, 9, 8.6, an, con2);
        o.box(w.x, 80, w.z, 8.4, 7, 6.4, an, con);
        for (const e of [-3.6, 0, 3.6]) {
          const v = P(t - g * 8 + e, 0, q * (HW + 5.4));
          o.box(v.x, 44, v.z, 1.5, 50, 11.3, an, con2);
        }
      }
    }
    o.grp('gate');
    /* stiffening truss, floor beams, wind bracing */
    const st = 15.4,
      n = Math.round((E[1] - E[0]) / st);
    for (let i = 0; i < n; i++) {
      const t = E[0] + i * st,
        u = t + st;
      for (const q of [-HW, HW]) {
        o.beam(P(t, yd(t) - 0.9, q), P(u, yd(u) - 0.9, q), 1.15, red);
        o.beam(P(t, yd(t) - 8.3, q), P(u, yd(u) - 8.3, q), 1.05, red2);
        o.beam(P(t, yd(t) - 8.3, q), P(t, yd(t) - 0.9, q), 0.62, red2);
        i & 1 ? o.beam(P(t, yd(t) - 0.9, q), P(u, yd(u) - 8.3, q), 0.66, red) : o.beam(P(t, yd(t) - 8.3, q), P(u, yd(u) - 0.9, q), 0.66, red);
      }
      o.beam(P(t, yd(t) - 2.2, -HW), P(t, yd(t) - 2.2, HW), 0.9, red2, 1.7);
      o.beam(P(t, yd(t) - 8.3, -HW), P(t, yd(t) - 8.3, HW), 0.6, red2);
      i & 1 ? o.beam(P(t, yd(t) - 8.3, -HW), P(u, yd(u) - 8.3, HW), 0.5, red2) : o.beam(P(t, yd(t) - 8.3, HW), P(u, yd(u) - 8.3, -HW), 0.5, red2);
      /* rail and lamp posts */
      for (const q of [-12.6, 12.6]) o.beam(P(t, yd(t) + 1.25, q), P(u, yd(u) + 1.25, q), 0.16, red3, 0.9);
      if (i % 3 === 1)
        for (const q of [-1, 1]) {
          const y = yd(t);
          o.beam(P(t, y, q * 12.3), P(t, y + 9, q * 12.3), 0.3, red2);
          o.beam(P(t, y + 9, q * 12.3), P(t, y + 9.3, q * 9.8), 0.24, red2);
          const p = P(t, y + 9, q * 9.7);
          LT(p.x, p.y, p.z, '#ffb566', 4.4, 1.3, 9);
        }
    }
    /* main cables and hangers */
    for (let i = 0; i < n * 2; i++) {
      const t = E[0] + (i * st) / 2,
        u = t + st / 2;
      for (const q of [-HW, HW]) o.beam(P(t, cy(t), q), P(u, cy(u), q), 1.25, red);
    }
    for (let i = 1; i < n; i++) {
      const t = E[0] + i * st;
      if (T.some((k) => Math.abs(k - t) < 9)) continue;
      for (const q of [-HW, HW]) {
        for (const e of [-0.45, 0.45]) o.beam(P(t + e, cy(t), q), P(t + e, yd(t) - 0.4, q), 0.17, red2);
        if (i % 3 === 0) {
          const p = P(t, cy(t) + 1, q);
          LT(p.x, p.y, p.z, '#ffd2a0', 0.8, 0.6, 9);
        }
      }
    }
    /* the road over it, down to the streets on both shores */
    const p = [],
      sd = [],
      y = [];
    for (let t = -740; t <= 2360; t += st) {
      const v = P(t, 0);
      p.push([v.x, v.z]);
      sd.push(t + 740);
      y.push(yd(t));
    }
    const way = { p, s: sd, y };
    City.ways.push(way);
    const yf = (x, z) => yd((x - A.x) * d.x + (z - A.z) * d.z),
      rm = City.roadMesh(City.ribbon(p, 12.4, yf, 1.7)),
      cut = [0],
      pl = new S(),
      ref = {};
    for (let i = 3; i < p.length - 2; i++) {
      const t = sd[i] - 740,
        hang = t > E[0] - 40 && t < E[1] + 40;
      if (hang ? i % 2 : i % 3) continue;
      cut.push(i);
      if (hang || y[i] < 8.6) continue;
      pl.grp(0);
      for (const q of [-7.4, 7.4]) {
        const v = P(t, 0, q);
        pl.box(v.x, y[i] / 2 - 1.4, v.z, 3, y[i] + 0.4, 3.6, an, con2);
      }
      const v = P(t, 0);
      pl.box(v.x, y[i] - 2.4, v.z, 3.2, 2.2, 24, an, con);
    }
    cut.push(p.length - 1);
    ref.W = St.way(rm, p, sd, y, 12.4, cut, { road: 1, way, gate: 1 });
    St.reg(pl.build(), () => ({ kind: 'pier', W: ref.W }));
    const u = (c) => (c.x - A.x) * d.x + (c.z - A.z) * d.z,
      sq = (c) => Math.abs((c.x - A.x) * s.x + (c.z - A.z) * s.z);
    St.reg(o.build('#ffd9bd', 0, 0.045), {
      towers: T.map((t) => ({ f: (c) => Math.abs(u(c) - t) < 9 })),
      prog: {
        u,
        d: d.clone(),
        ch: st * 2,
        v: 26,
        reg: [
          [E[0], T[0]],
          [T[0], T[1]],
          [T[1], E[1]],
        ],
        fixed: (c) => T.some((t) => Math.abs(u(c) - t) < 9),
        ways: (W) => W.gate,
        at: (c) => sq(c) < 30,
      },
    });
    /* the legs count as height, the deck does not: rays along the water have to pass under it */
    for (const t of T) for (const q of [-1, 1]) City.soft(P(t, 0, q * (HW + 2.2)).x, P(t, 0, q * (HW + 2.2)).z, 11, 9, TOP, an, -2);
    Vs.P = P;
    Vs.yd = yd;
  };
  /* ---------- the volcano: nearer and higher than the real one, so that it rules the skyline the way it does in pictures ---------- */
  Vs.F = [-57200, 17400];
  Vs.fuji = () => {
    const { VCOM } = City.shaders,
      [X, Z] = Vs.F,
      H = 5350,
      R0 = 27000,
      na = G.level > 1 ? 420 : 240,
      nr = G.level > 1 ? 130 : 80,
      P = [],
      Q = [],
      I = [];
    const n1 = (x, k) => {
      const i = Math.floor(x),
        u = ss(0, 1, x - i);
      return mix(hashI(i, k, 3), hashI(i + 1, k, 3), u);
    };
    for (let j = 0; j <= nr; j++) {
      const v = j / nr,
        r = 60 + (R0 - 60) * Math.pow(v, 1.9);
      for (let i = 0; i <= na; i++) {
        const a = ((i % na) / na) * TAU,
          /* profile: steep under the rim, running out long and flat */
          q = r / 10300,
          b = H * Math.exp(-Math.pow(q, 0.93) * 1.32),
          rim = 520 + 90 * Math.sin(a * 2 + 1) + 40 * Math.sin(a * 5);
        let h = b;
        if (r < rim) h = H * Math.exp(-Math.pow(rim / 10300, 0.93) * 1.32) - 260 * (1 - r / rim) + 34 * Math.sin(a * 3) + 26 * Math.sin(a * 7 + 2);
        else h += (34 * Math.sin(a * 3) + 26 * Math.sin(a * 7 + 2)) * ss(2200, 600, r);
        /* gullies: they start below the rim, join and widen on the way down */
        const w = (c, k, l) => {
          const x = (a / TAU) * c,
            m = c;
          const i0 = Math.floor(x),
            u = x - i0,
            p0 = hashI(((i0 % m) + m) % m, k, 7),
            p1 = hashI((((i0 + 1) % m) + m) % m, k, 7);
          return (1 - Math.abs(u * 2 - 1)) * mix(p0, p1, ss(0, 1, u)) * l;
        };
        const g = w(64, 1, 150) * ss(500, 2600, r) + w(150, 2, 80) * ss(600, 1800, r) + w(26, 3, 330) * ss(1800, 7000, r);
        h -= g * ss(23000, 9000, r);
        /* the old side crater on the south-east flank */
        const cx = Math.cos(a) * r - 2350,
          cz = Math.sin(a) * r - 1750,
          c = Math.hypot(cx, cz);
        h += 150 * Math.exp(-(((c - 780) / 260) ** 2)) - 420 * Math.exp(-((c / 620) ** 2));
        h += (n1(r / 900 + a * 9, 5) - 0.5) * 260 * ss(9000, 17000, r);
        h = Math.max(h - 330 * ss(8000, 24000, r), -60);
        const x = X + Math.cos(a) * r,
          z = Z + Math.sin(a) * r;
        P.push(x, h - ((x * x + z * z) / 12742e3) * 0.86, z);
        Q.push(h, r, g);
      }
    }
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < na; i++) {
        const o = j * (na + 1) + i;
        I.push(o, o + 1, o + na + 1, o + 1, o + na + 2, o + na + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      G.mat(
        VCOM + `attribute vec3 aQ;varying vec3 vQ;uniform vec4 uVo;void main(){vP=position;vN=normal;vQ=aQ;/* the top is blown away */vP.y-=uVo.z*(520.+260.*sin(aQ.z*.03+position.x*.004))*smoothstep(1700.,350.,aQ.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        VCOM +
          `varying vec3 vQ;uniform vec2 uCt;uniform vec4 uVo;void main(){vec3 n=normalize(vN);vec2 d=vP.xz-uCt;float r=vQ.y,h=vQ.x,a=atan(d.y,d.x);
 vec2 e=d/max(r,1.);float s1=vn(vec2(e.x*23.+e.y*9.,e.y*23.-e.x*7.)+r*.00025),s2=vn(vec2(e.x*61.-e.y*21.,e.y*63.+e.x*17.)+r*.0005),s3=fb(d*.0021);
 float line=3050.+(s1-.5)*1500.+(s2-.5)*900.-vQ.z*3.2+(s3-.5)*500.;float sn=smoothstep(line-90.,line+210.,h);
 /* bare ribs show through the snow */sn*=1.-.75*smoothstep(.62,.8,s2)*smoothstep(4700.,3300.,h);
 vec3 rock=mix(vec3(.085,.062,.055),vec3(.16,.115,.1),s2)*(.75+.5*s3),wood=mix(vec3(.022,.04,.02),vec3(.05,.07,.032),s3);vec3 a0=mix(wood,rock,smoothstep(1500.,2500.,h+(s1-.5)*900.));a0=mix(a0,vec3(.84,.87,.92),sn);
 float nl=max(dot(n,uSun),0.);vec3 c=a0/PI*(uSunC*nl+uAmb*(.75+.5*n.y)+uSide*.6+bounce()*.15);c+=a0*sn*uAmb*.05;
 if(uVo.y>0.){/* rivers of fire find the gullies; the snow round them is gone */float l1=vn(vec2(e.x*7.+3.,e.y*7.)+r*.00016),l2=vn(vec2(e.x*31.,e.y*31.+7.)+r*.0006),L=smoothstep(.56,.66,l1+.16*(l2-.5)+smoothstep(1900.,500.,r)*.3)*smoothstep(uVo.x,uVo.x*.72,r+900.*(l2-.5)),hot=.35+.65*vn(vec2(r*.006-uT*.5,a*70.));c=mix(c,c*.18,smoothstep(.44,.6,l1+smoothstep(2600.,700.,r)*.4)*smoothstep(uVo.x*1.3,uVo.x*.8,r));c+=vec3(1.,.19,.022)*L*hot*uVo.y+vec3(1.,.3,.05)*uVo.y*.9*smoothstep(900.,300.,r);}
 /* seen as through clear winter air, only its foot drowns in the haze over the plain */gl_FragColor=vec4(aerial(c,uCam,mix(uCam,vP,mix(1.15,.46,smoothstep(-40.,1500.,h)))),1.);}`,
        { side: THREE.DoubleSide, u: { uCt: { value: new THREE.Vector2(X, Z) }, uVo: { value: (Vs.vo = new THREE.Vector4(0, 0, 0, 0)) } } },
      ),
    );
    m.frustumCulled = !1;
    City.group.add(m);
  };
  /* ---------- a green mountain island in the bay: cliffs in the east, a village on a beach in the west ---------- */
  const I = (Vs.I = { x: 11000, z: 7300, R: 3024, n: 0, H: null }),
    /* and real mountains with a lake where the western plain ends */
    J = (Vs.J = { x: -19800, z: -7600, R: 4100, n: 0, H: null });
  let NT = null;
  const nz = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y);
      let u = x - i,
        v = y - j;
      u *= u * (3 - 2 * u);
      v *= v * (3 - 2 * v);
      const a = (j & 255) << 8,
        b = ((j + 1) & 255) << 8,
        k = i & 255,
        l = (i + 1) & 255;
      return (NT[a | k] + (NT[a | l] - NT[a | k]) * u) * (1 - v) + (NT[b | k] + (NT[b | l] - NT[b | k]) * u) * v;
    },
    fbm = (x, y, o) => {
      let s = 0,
        a = 0.5,
        t = 0;
      for (let i = 0; i < o; i++) {
        s += a * nz(x, y);
        t += a;
        a *= 0.5;
        x = x * 2.03 + 17.1;
        y = y * 2.03 + 9.7;
      }
      return s / t;
    },
    rdg = (x, y, o) => {
      let s = 0,
        a = 0.5,
        t = 0,
        p = 1;
      for (let i = 0; i < o; i++) {
        let v = 1 - Math.abs(nz(x, y) * 2 - 1);
        v *= v;
        s += a * v * p;
        p = clamp(v * 1.7, 0, 1);
        t += a;
        a *= 0.5;
        x = x * 2.07 + 5.3;
        y = y * 2.07 + 11.9;
      }
      return s / t;
    };
  const Q = { m: 0, w: 0, sh: 0, cf: 0 };
  /* metres above the sea; Q.m: way to the shore, Q.sh: the level ground of the village */
  const raw = (x, z) => {
    const dx = x - I.x,
      dz = z - I.z,
      X = dx + (fbm(dx / 1100 + 3, dz / 1100 + 60, 3) - 0.5) * 640,
      Z = dz + (fbm(dx / 1100 + 40, dz / 1100 + 7, 3) - 0.5) * 640,
      d = Math.hypot(X, Z),
      a = Math.atan2(Z, X),
      w = Math.abs(((((a - 3.04 + Math.PI) % TAU) + TAU) % TAU) - Math.PI),
      R = 2010 + 250 * Math.sin(2 * a + 0.8) + 170 * Math.sin(3 * a + 2.2) + 90 * Math.sin(5 * a + 0.7) - 640 * Math.exp(-((w / 0.36) ** 2)),
      m = R - d + (fbm(dx / 210, dz / 210, 3) - 0.5) * 90 * ss(0.3, 0.6, w),
      cf = ss(0.05, 0.75, Math.cos(a + 0.3));
    Q.m = m;
    Q.w = w;
    Q.cf = cf;
    Q.sh = 0;
    if (m < 0) return Math.max(-26, m * mix(0.035, 0.32, cf) + Math.min(0, m + 160) * 0.12);
    const low = Math.min(4.3, m * 0.05),
      c = cf * (34 + 62 * fbm(dx / 330, dz / 330, 3)) * ss(0, 32, m),
      env = ss(mix(190, 10, cf), mix(1500, 1150, cf), m),
      r = rdg(dx / 1700 + 1.7, dz / 1700 + 5.2, 6),
      px = dx - 260,
      pz = dz + 240;
    let h = low + c + env * (46 + 430 * r * ss(80, 1500, m) + 60 * fbm(dx / 260, dz / 260, 4)) + env * 210 * Math.exp(-(px * px + pz * pz) / 5.2e5);
    const sh = ss(0.5, 0.4, w) * ss(70, 90, m) * ss(420, 330, m);
    Q.sh = sh;
    return mix(h, 4, sh);
  };
  const raw2 = (x, z) => {
    const dx = x - J.x,
      dz = z - J.z,
      wx = (fbm(dx / 1500 + 11, dz / 1500 + 3, 3) - 0.5) * 1500,
      wz = (fbm(dx / 1500 + 71, dz / 1500 + 23, 3) - 0.5) * 1500,
      d = Math.hypot(dx + wx, (dz + wz) * 0.86),
      env = ss(3150, 1500, d),
      foot = ss(3250, 2500, d);
    Q.m = 999;
    Q.w = 9;
    Q.sh = 0;
    Q.cf = 0;
    if (foot <= 0) return 4;
    const r = rdg((dx + wx * 0.3) / 2300 + 7.7, (dz + wz * 0.3) / 2300 + 1.2, 6),
      px = dx + 700,
      pz = dz - 500;
    let h = 4 + foot * (26 + 40 * fbm(dx / 420, dz / 420, 4)) + env * (60 + 400 * r + 40 * fbm(dx / 230, dz / 230, 4)) + env * 150 * Math.exp(-(px * px + pz * pz) / 1.1e6);
    /* the lake between the ridges */
    const q = Math.hypot(dx - 1250, (dz + 820) * 1.35) + (fbm(dx / 380, dz / 380 + 9, 3) - 0.5) * 420;
    h = mix(h, 4 + (h - 4) * 0.1, ss(1150, 640, q));
    return mix(h, -14, ss(640, 420, q));
  };
  const inF = (F, x, z) => x > F.x - F.R && x < F.x + F.R && z > F.z - F.R && z < F.z + F.R,
    inI = (x, z) => inF(I, x, z),
    fld = (x, z) => (inI(x, z) ? I : J);
  /* the very triangles that are drawn */
  Vs.h = (x, z) => {
    const I = fld(x, z);
    if (!I.H) return GY;
    const c = (I.n - 1) / (2 * I.R),
      u = (x - I.x + I.R) * c,
      v = (z - I.z + I.R) * c,
      i = Math.min(I.n - 2, Math.max(0, Math.floor(u))),
      j = Math.min(I.n - 2, Math.max(0, Math.floor(v))),
      f = u - i,
      g = v - j,
      o = j * I.n + i,
      H = I.H;
    return f + g < 1 ? H[o] + (H[o + 1] - H[o]) * f + (H[o + I.n] - H[o]) * g : H[o + I.n + 1] + (H[o + I.n] - H[o + I.n + 1]) * (1 - f) + (H[o + 1] - H[o + I.n + 1]) * (1 - g);
  };
  Vs.on = (x, z) => (!!I.H && inI(x, z)) || (!!J.H && inF(J, x, z));
  const up1 = V3(0, 1, 0);
  Vs.nrm = (x, z, o = V3()) => (Vs.on(x, z) ? o.set(Vs.h(x - 5, z) - Vs.h(x + 5, z), 10, Vs.h(x, z - 5) - Vs.h(x, z + 5)).normalize() : o.copy(up1));
  /* called while the land is laid out: heights, land mask, village */
  Vs.isle = (mask, MN) => {
    const r = RNG(4711);
    NT = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) NT[i] = r();
    const n = (I.n = J.n = G.level > 1 ? 433 : 289),
      T = new Uint16Array(n * n * 8),
      hf = THREE.DataUtils.toHalfFloat;
    for (const F of [I, J]) {
      const c = (2 * F.R) / (n - 1),
        H = (F.H = new Float32Array(n * n)),
        fn = F === I ? raw : raw2;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = F.x - F.R + i * c,
            z = F.z - F.R + j * c,
            h = fn(x, z),
            o = j * n + i;
          H[o] = Math.abs(h - 4) < 0.02 ? 4 : h;
          const dx = x - F.x,
            dz = z - F.z,
            f = Q.m < 95 || Q.sh > 0.02 || h < 6 ? 0 : ss(0.4, 0.56, fbm(dx / 330 + 9, dz / 330, 4) + 0.12 * ss(420, 60, h)) * ss(430, 300, h + 80 * nz(dx / 90, dz / 90)),
            p = (j * 2 * n + i + (F === I ? 0 : n)) * 4;
          T[p] = hf(h);
          T[p + 1] = hf(f);
          /* 2: no village and no sand above the water's edge */
          T[p + 2] = hf(F === I ? Q.sh : 2);
          /* cliffs, or in the village the way to the shore, which its lanes follow */
          T[p + 3] = hf(Q.m <= 0 ? 0 : Q.w < 0.6 && Q.m < 480 ? -Q.m : Q.cf);
        }
      /* texel centres: the first sample sits half a texel inside */
      (F === I ? G.u.uIs : G.u.uIs2).value.set(F.x - F.R - c / 2, F.z - F.R - c / 2, 2 * F.R + c, 1);
    }
    const t = new THREE.DataTexture(T, 2 * n, n, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = !0;
    G.u.tIs.value = t;
    const k = HS / MN;
    for (const F of [I, J])
      for (let j = Math.floor((F.z - F.R - HX) / k); j < (F.z + F.R - HX) / k; j++)
        for (let i = Math.floor((F.x - F.R - HX) / k); i < (F.x + F.R - HX) / k; i++) {
          if (i < 0 || j < 0 || i >= MN || j >= MN) continue;
          const x = HX + (i + 0.5) * k,
            z = HX + (j + 0.5) * k,
            h = Vs.h(x, z);
          if (F === J) {
            if (h < 0.3) mask[j * MN + i] = 0;
            else if (h > 4.06 || h < 3.94) mask[j * MN + i] = 6;
            continue;
          }
          if (h < 0.3) continue;
          raw(x, z);
          mask[j * MN + i] = Q.sh > 0.985 ? 1 : 6;
        }
    /* nothing of the ordinary city there */
    City.keep.push([I.x, I.z, I.R + 60]);
    /* the village: white houses along the bay, a few of them inns */
    const R = RNG(77),
      L = [];
    for (let q = 0; q < 9000 && L.length < 230; q++) {
      const x = I.x - 2600 + R() * 2300,
        z = I.z - 1200 + R() * 2600;
      raw(x, z);
      if (Q.sh < 0.99 || Q.m < 104 || Math.abs(((Q.m - 104) % 62) - 31) < 9) continue;
      const m0 = Q.m,
        gx = (raw(x + 6, z), Q.m) - m0,
        gz = (raw(x, z + 6), Q.m) - m0,
        a = Math.atan2(gz, gx) + Math.PI / 2,
        inn = R() < 0.12,
        w = inn ? 17 + R() * 8 : 9 + R() * 5,
        d = inn ? 12 : 7.5 + R() * 3,
        r2 = Math.hypot(w, d) / 2;
      if (L.some((e) => Math.hypot(e[0] - x, e[1] - z) < (e[2] + r2) * 0.93)) continue;
      let ok = 1;
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const ca = Math.cos(a),
          sa = Math.sin(a);
        raw(x + (ca * u * w - sa * v * d) * 0.6, z + (sa * u * w + ca * v * d) * 0.6);
        if (Q.sh < 0.99) ok = 0;
      }
      if (!ok) continue;
      L.push([x, z, r2]);
      City.add(x, z, w, d, inn ? 11 + R() * 5 : 5.6 + R() * 2.4, a, R(), inn ? 1 : 0);
    }
    Vs.vil = L;
    /* the red gate stands in the shallows south of the harbour, open to the sea */
    for (let r = 2900; r > 300; r -= 4) {
      const x = I.x + Math.cos(2.66) * r,
        z = I.z + Math.sin(2.66) * r;
      raw(x, z);
      if (Q.m > -46) {
        Vs.P0.torii.splice(0, 3, x, z, 2.66 + Math.PI / 2);
        break;
      }
    }
    Vs.isles(mask, MN);
  };
  /* forest and cherry groves, handed over with the garden trees of the city */
  Vs.grove = (out) => {
    for (const F of [I, J]) grove(F, out);
  };
  const grove = (I, out) => {
    if (!I.H) return;
    const R = RNG(23),
      st = (G.level > 1 ? 13 : G.level ? 18 : 30) * (I === J ? 1.45 : 1),
      T = G.u.tIs.value.image.data,
      hd = THREE.DataUtils.fromHalfFloat;
    for (let z = I.z - I.R + 20; z < I.z + I.R - 20; z += st)
      for (let x = I.x - I.R + 20; x < I.x + I.R - 20; x += st) {
        const X = x + (R() - 0.5) * st * 1.5,
          Z = z + (R() - 0.5) * st * 1.5,
          p = R(),
          q = R();
        const i = Math.round(((X - I.x + I.R) / (2 * I.R)) * (I.n - 1)),
          j = Math.round(((Z - I.z + I.R) / (2 * I.R)) * (I.n - 1)),
          o = j * I.n + i,
          p4 = (j * 2 * I.n + i + (I === J ? I.n : 0)) * 4,
          h = I.H[o];
        if (!(h > 2.4) || h === 4) continue;
        const f = hd(T[p4 + 1]),
          sh = I === J ? 0 : hd(T[p4 + 2]);
        if (sh > 0.5) {
          if (p < 0.12 && !Vs.vil.some((e) => Math.hypot(e[0] - X, e[1] - Z) < e[2] + 2)) out.push([X, Z, 6 + q * 3, 3 + q * 1.6, (q < 0.6 ? 2 : 0) + R()]);
          continue;
        }
        if (p > f * 0.9 + 0.015) continue;
        const n = Vs.nrm(X, Z, V3());
        if (n.y < 0.74) continue;
        const sa = nz(X / 210, Z / 210) > 0.62 && h < 230;
        out.push([X, Z, sa ? 7 + q * 3 : 8 + q * 8, sa ? 4 + q * 2 : 4 + q * 3.4, (sa ? 2 : 0) + R() * (sa ? 1 : 0.94)]);
      }
  };
  const relief = (I) => {
    const { VCOM } = City.shaders,
      n = I.n,
      c = (2 * I.R) / (n - 1),
      P = new Float32Array(n * n * 3),
      N = new Float32Array(n * n * 3),
      X = [];
    const at = (i, j) => I.H[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const o = (j * n + i) * 3;
        P[o] = I.x - I.R + i * c;
        P[o + 1] = at(i, j);
        P[o + 2] = I.z - I.R + j * c;
        const u = at(i - 1, j) - at(i + 1, j),
          v = at(i, j - 1) - at(i, j + 1),
          l = Math.hypot(u, 2 * c, v);
        N[o] = u / l;
        N[o + 1] = (2 * c) / l;
        N[o + 2] = v / l;
        if (I === J && at(i, j) === 4 && at(i + 1, j) === 4 && at(i, j + 1) === 4 && at(i + 1, j + 1) === 4) continue;
        if (i < n - 1 && j < n - 1 && Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) > -4) {
          const a = j * n + i;
          X.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setIndex(X);
    g.boundingSphere = new THREE.Sphere(V3(I.x, 200, I.z), I.R * 1.45);
    const m = new THREE.Mesh(
      g,
      G.mat(
        VCOM + `void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        VCOM +
          `void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);float D=length(vP-uCam),px=max(D*.0011,1e-3);gL=log2(px);vec4 q=isl4(vP.xz);
 float b=FB(vP.xz,.014),m=FB(vP.xz+71.,.09),f=VN(vP.xz,1.1),h=vP.y,fd=smoothstep(1.4,.2,px),sl=1.-n.y;
 vec2 e=vec2(.35,0.);float n0=VN(vP.xz,.55)+.4*VN(vP.xz,2.3);vec2 gr=vec2(VN(vP.xz+e.xy,.55)+.4*VN(vP.xz+e.xy,2.3)-n0,VN(vP.xz+e.yx,.55)+.4*VN(vP.xz+e.yx,2.3)-n0);
 /* layered rock where it is steep */float st=vn(vec2(vP.y*.23+b*9.,dot(vP.xz,vec2(.011,.017))))*.6+vn(vec2(vP.y*1.1+m*5.,vP.x*.05+vP.z*.04))*.4;
 vec3 rock=mix(vec3(.105,.09,.08),vec3(.31,.265,.215),st)*(.72+.5*f);rock=mix(rock,vec3(.09,.105,.045),smoothstep(.55,.75,m)*.55*smoothstep(.55,.3,sl));
 vec3 gs=mix(vec3(.07,.115,.026),vec3(.165,.195,.055),smoothstep(.3,.72,b*.6+m*.4));gs=mix(gs,vec3(.24,.215,.095),smoothstep(230.,470.,h+(m-.5)*160.)*.75);gs*=.78+.4*f;
 vec3 wd=mix(vec3(.028,.052,.016),vec3(.06,.085,.026),m)*(.7+.6*f);vec3 a=mix(gs,wd,clamp(q.g*1.2,0.,1.));
 float ro=smoothstep(.2,.36,sl+(m-.5)*.16);a=mix(a,rock,ro);
 /* the beach: dry sand, a dark wet band, shells and weed along the tide line */float sd=smoothstep(4.6,3.1,h+(m-.5)*1.6)*smoothstep(.2,.1,sl)*(1.-min(q.b,1.)*step(mix(3.9,1.6,step(1.5,q.b)),h));vec3 sa=mix(vec3(.5,.42,.29),vec3(.66,.57,.41),b)*(.86+.22*f);float wet=smoothstep(1.25,.45,h+(m-.5)*.7);sa=mix(sa,sa*vec3(.42,.4,.38),wet);sa=mix(sa,vec3(.14,.12,.08),smoothstep(.62,.75,VN(vP.xz,.9))*smoothstep(.35,.0,abs(h-1.55+(m-.5)))*.7);a=mix(a,sa,sd);
 /* the village: gardens, light gravel yards, lanes along the bay */float mm=max(-q.a,0.),ln=abs(mod(mm-104.,62.)-31.);vec3 pv=mix(vec3(.3,.275,.225),vec3(.4,.375,.32),b)*(.88+.2*f);pv=mix(mix(vec3(.07,.115,.028),vec3(.145,.185,.052),smoothstep(.3,.7,m))*(.8+.35*f),pv,smoothstep(.54,.6,FB(vP.xz+13.,.045)));pv=mix(pv,vec3(.21,.205,.195)*(.85+.25*f),smoothstep(3.3,3.1,ln)*step(100.,mm));pv=mix(pv,vec3(.4,.39,.36),(smoothstep(3.7,3.6,ln)-smoothstep(3.35,3.25,ln))*step(100.,mm)*fd);float vb=q.b>1.5?0.:q.b;a=mix(a,pv,vb*(1.-sd));
 n=normalize(n+vec3(-gr.x,0.,-gr.y)*mix(1.1,2.6,ro)*fd*(1.-sd*.75)*(1.-vb*.8));
 a*=1.-.92*burnt(vP);vec3 o=vP+vec3(0.,2.2,0.)+n*1.5;float sv=sunVis(o,n),ao=skyAO(vP+vec3(0.,3.,0.),n)*mix(1.,.72,clamp(q.g*1.3-ro,0.,1.)*fd);
 vec3 c=litv(a,vP,n,ao,sv);vec3 R=reflect(V,n);c+=wet*sd*(skyL(vec3(R.x,max(R.y,.02),R.z))*.5+uSunC*sv*pow(max(dot(R,uSun),0.),70.))*(.03+.5*pow(1.-max(dot(-V,n),0.),4.));
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        {},
      ),
    );
    City.group.add(m);
    /* its height goes into the map that shadows and reflections are traced through */
    const hm = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: 'varying float y;void main(){y=position.y;vec2 u=(position.xz+25076.)/49152.;gl_Position=vec4(u*2.-1.,1.-2.*(position.y+20.)/1500.,1.);}',
        fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(max(y,0.),0.,0.,1.);}',
        side: THREE.DoubleSide,
      }),
    );
    hm.frustumCulled = !1;
    City.hScene.add(hm);
  };
  Vs.island = () => {
    if (!I.H) return;
    relief(I);
    relief(J);
    const S = City.Solid,
      LT = Pl.LT;
    /* ---- lighthouse on the southern headland ---- */
    const spot = (a, w) => {
      for (let r = 2900; r > 300; r -= 6) {
        const x = I.x + Math.cos(a) * r,
          z = I.z + Math.sin(a) * r;
        raw(x, z);
        if (Q.m > w) return [x, z, Vs.h(x, z)];
      }
    };
    const o = new S().grp('lh'),
      [lx, lz, ly] = spot(2.36, 62),
      ring = (y, h, r, cl, k = 4) => {
        const t = Math.PI / 2 / k;
        for (let i = 0; i < k; i++) o.box(lx, y + h / 2, lz, 2 * r * Math.cos(t), h, 2 * r * Math.sin(t), (i * Math.PI) / k, cl);
      };
    o.grp(null);
    ring(ly - 6, 7.4, 9, '#8d8579', 4);
    o.grp('lh');
    for (let i = 0; i < 9; i++) ring(ly + 1.4 + i * 3.4, 3.42, 4.1 - i * 0.19, i % 3 === 1 ? '#b3281f' : '#eceae2');
    ring(ly + 32, 0.5, 3.9, '#d8d4c8');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = ((i + 1) / 12) * TAU,
        f = (q, y) => V3(lx + Math.cos(q) * 3.7, y, lz + Math.sin(q) * 3.7);
      o.beam(f(a, ly + 32.4), f(a, ly + 33.6), 0.07, '#3a3f42');
      o.beam(f(a, ly + 33.6), f(b, ly + 33.6), 0.08, '#3a3f42');
    }
    ring(ly + 32.5, 3, 1.9, '#26343a', 4);
    ring(ly + 35.5, 0.6, 2.5, '#b3281f', 4);
    ring(ly + 36.1, 1, 1.6, '#b3281f', 4);
    o.beam(V3(lx, ly + 37, lz), V3(lx, ly + 39.4, lz), 0.12, '#3a3f42');
    LT(lx, ly + 34, lz, '#fff3d2', 60, 5, 1, 0.1);
    o.box(lx + 14, ly + 1.4, lz + 4, 9, 4.6, 6, 0.4, '#eceae2');
    o.box(lx + 14, ly + 4.2, lz + 4, 10, 1.2, 7, 0.4, '#9a3d2b');
    Vs.light = [lx, ly, lz];
    /* ---- the harbour: two moles and jetties with boats' berths ---- */
    o.grp(null);
    const a0 = 3.04,
      sh = spot(a0, 2),
      ux = -Math.cos(a0),
      uz = -Math.sin(a0);
    for (const s of [-1, 1]) {
      const bx = sh[0] - uz * s * 150,
        bz = sh[1] + ux * s * 150;
      const f = (t) => [bx - ux * (10 + 226 * t) + uz * s * 74 * t * t, bz - uz * (10 + 226 * t) - ux * s * 74 * t * t];
      for (let k = 0; k < 14; k++) {
        const p = f(k / 14),
          q = f((k + 1) / 14),
          l = Math.hypot(q[0] - p[0], q[1] - p[1]) + 1.4;
        o.box((p[0] + q[0]) / 2, 0.2, (p[1] + q[1]) / 2, l, 5, 8.4 + (k & 1) * 0.3, Math.atan2(q[1] - p[1], q[0] - p[0]), k & 1 ? '#97907f' : '#a39c8c');
      }
      const e = f(0.985);
      o.box(e[0], 4.4, e[1], 2.2, 4.6, 2.2, 0, s > 0 ? '#1f7a45' : '#b3281f');
      LT(e[0], 7.4, e[1], s > 0 ? '#2bff7a' : '#ff3018', 6, 1.6, 1, s * 0.3);
    }
    for (const k of [-70, -25, 22, 68]) {
      o.grp('jet' + k);
      const jx = sh[0] - uz * k,
        jz = sh[1] + ux * k;
      for (let i = 0; i < 9; i++) {
        const q = -8 + i * 8;
        o.box(jx - ux * q, 1.7, jz - uz * q, 8.05, 0.32, 3.2, Math.atan2(uz, ux), '#8a7355');
        for (const e of [-1.3, 1.3]) o.beam(V3(jx - ux * q - uz * e, -3, jz - uz * q + ux * e), V3(jx - ux * q - uz * e, 2.5, jz - uz * q + ux * e), 0.3, '#5d4c38');
      }
      LT(jx - ux * 58, 4.2, jz - uz * 58, '#ffc98a', 2, 0.9);
    }
    St.reg(o.build('#ffd9a0', 0, 0.1), { fix: (q, m) => 0 });
    for (const [x, z] of Vs.vil) if (hashI(x | 0, z | 0, 5) < 0.35) LT(x + 7, 7.5, z + 7, '#ffbe78', 1.5, 0.8);
    Vs.bay = [sh[0], sh[1], ux, uz];
  };
  /* ---------- the famous ones: built from pieces (land.js), broken by break.js ---------- */
  const FL = {
    eiffel: [0, 0, 0],
    castle: [0.55, 0.42, 0.26],
    liberty: [0.42, 0.52, 0.4],
    tiananmen: [0.6, 0.4, 0.2],
    pearl: [0.4, 0.26, 0.4],
    towerbridge: [0.55, 0.46, 0.34],
    twist: [0.2, 0.24, 0.3],
    opener: [0.2, 0.24, 0.3],
    needle: [0.42, 0.4, 0.36],
    bamboo: [0.2, 0.34, 0.24],
    bullet: [0.2, 0.26, 0.3],
    sail: [0.3, 0.3, 0.46],
    orb: [0.3, 0.3, 0.4],
    opera: [0.13, 0.15, 0.19],
    clock: [0.62, 0.44, 0.2],
    arch: [0.6, 0.45, 0.24],
    pyramid: [0.62, 0.42, 0.2],
    arena: [0.62, 0.4, 0.2],
    pisa: [0.5, 0.45, 0.36],
    heaven: [0.4, 0.34, 0.3],
    taj: [0.42, 0.42, 0.5],
    parthenon: [0.56, 0.44, 0.28],
    cntower: [0.14, 0.13, 0.14],
    ring: [0.3, 0.27, 0.22],
    sky: [0.26, 0.27, 0.3],
    loop: [0.2, 0.24, 0.3],
    torii: [0.6, 0.36, 0.2],
    mallw: [0.11, 0.095, 0.07],
    mallc: [0.11, 0.095, 0.07],
    malle: [0.11, 0.095, 0.07],
  };
  Vs.M = {};
  Vs.load = async () => {
    await Lm.ready();
    for (const k in Vs.P0) {
      if (!Lm.K[k]) continue;
      const w = await HD[k]?.M;
      if (w) {
        Vs.M[k] = w.M;
        Lm.K[k].people = w.people;
        continue;
      }
      build(k);
      if (k.startsWith('mall')) Vs.hand?.(k, Vs.M[k].pieces, Vs.M[k].far, { ...opts(k), ...big(k) });
      await new Promise((r) => setTimeout(r));
    }
  };
  /* and the larger one became, the more pieces it is made of */
  const fine = (k) => (k === 'torii' ? 1 : (G.level > 1 ? 1.75 : G.level ? 1.35 : 1) * Math.min(1.6, Math.sqrt(Vs.UP[k] || 1))),
    build = (k) => {
      /* and in more pieces than anything else */
      Lm.fine = fine(k);
      Vs.M[k] = Lm.K[k].build();
      Lm.fine = 1;
    },
    opts = (k, far) => ({ far, name: k, store: 1, lod: Math.round(k === 'liberty' ? 2400 : 900 + 1.1 * (Vs.P0[k]?.[5] > 1 && !k.startsWith('mall') ? Vs.P0[k][4] : 0)) });
  /* ---------- the landmarks are made on other cores while the city is read ----------
     The same files, the same functions, the same numbers: land.js builds the pieces and break.js works out what holds what. That took 14 s of the
     loading on an i9. Wherever this can't be had (a page that may not start workers, a file from the disk, few cores, an error, 30 s
     without a word) they are made here, as before. The mall draws its letters on a canvas, so its pieces are built here; what holds what in
     it is worked out over there too. */
  const HD = {},
    big = (k) => (k.startsWith('mall') ? { lit: 0.25, span: 13 } : {});
  Vs.hand = null;
  Vs.early = () => {
    const S = G.src,
      nc = navigator.hardwareConcurrency || 2;
    if (nc < 4 || typeof Worker === 'undefined' || !(S.three && S.base && S.land && S.wonder && S.break) || /[?&]nohands/.test(location.search)) return;
    const here = Object.keys(Vs.P0).filter((k) => Lm.K[k] && k.startsWith('mall')),
      Q = Object.keys(Vs.P0).filter((k) => Lm.K[k] && !k.startsWith('mall')),
      W = [];
    for (const k of Q) {
      const h = (HD[k] = {});
      h.M = new Promise((r) => (h.gotM = r));
      h.K = new Promise((r) => (h.gotK = r));
    }
    const idle = [];
    let left = Q.length + here.length + Ax.bays(),
      url = null,
      quiet = 0;
    const end = () => {
        clearInterval(dog);
        Vs.hand = null;
        for (const w of W) w.terminate();
        W.length = 0;
        if (url) URL.revokeObjectURL(url);
        url = null;
        for (const k in HD) {
          HD[k].gotM(null);
          HD[k].gotK(null);
        }
      },
      stop = (e) => {
        if (!url) return;
        console.warn('landmarks: made in the page', e?.message || e);
        G.hands = 'off: ' + (e?.message || e);
        end();
      },
      /* counted in ticks: while the page itself is busy no word can arrive */
      dog = setInterval(() => ++quiet > 6 && stop('no word'), 5000);
    try {
      url = URL.createObjectURL(new Blob(['(' + far + ')()'], { type: 'text/javascript' }));
      const n = nc < 8 ? 1 : 3,
        next = (w) => {
          const k = Q.shift();
          if (!k) idle.push(w);
          else w.postMessage(k.pieces ? k : { k, fine: fine(k), o: opts(k) });
        };
      G.hands = n;
      for (let i = 0; i < n; i++) {
        const w = new Worker(url);
        W.push(w);
        w.onerror = (e) => {
          e.preventDefault?.();
          stop(e);
        };
        w.onmessageerror = stop;
        w.onmessage = ({ data: d }) => {
          quiet = 0;
          if (d.kept && d.K) G.keptK = (G.keptK || 0) + 1;
          if (d.err) return stop(d.err);
          if (d.M) HD[d.k].gotM(d);
          if (d.K) {
            HD[d.k].gotK(d.K);
            try {
              next(w);
            } catch (e) {
              return stop(e);
            }
            if (!--left) end();
          }
        };
        w.postMessage({ src: S, at: location.href, level: G.level, off: Kp.off });
        next(w);
      }
      /* pieces that were built here: the promise of their kit, or of null */
      Vs.hand = (k, pieces, far, o) => {
        const h = (HD[k] = { gotM() {} });
        h.K = new Promise((r) => (h.gotK = r));
        Q.push({ k, pieces, far, o });
        try {
          if (idle.length) next(idle.pop());
        } catch (e) {
          stop(e);
        }
        return h.K;
      };
    } catch (e) {
      stop(e);
    }
  };
  /* this one runs on the other core and sees nothing of the page */
  const far = function () {
    const buffers = (o, S = new Set()) => {
      if (ArrayBuffer.isView(o)) S.add(o.buffer);
      else if (o && typeof o === 'object') for (const k in o) buffers(o[k], S);
      return S;
    };
    let ready = null,
      key = null;
    self.onmessage = async ({ data: d }) => {
      try {
        if (d.src) {
          self.window = self;
          self.document = { createElement: () => ({ getContext: () => null }) };
          const f0 = self.fetch.bind(self);
          self.fetch = (u) => f0(new URL(u, d.at));
          importScripts(d.src.three, d.src.base);
          (0, eval)('(l)=>{G.level=l}')(d.level);
          Kp.off = d.off;
          importScripts(d.src.land, d.src.wonder, d.src.break);
          ready = Lm.ready();
          /* what they are made from: these files, and the shapes that land.js reads */
          key = Kp.key('url:' + d.src.three, 'url:' + d.src.base, 'url:' + d.src.land, 'url:' + d.src.wonder, 'url:' + d.src.break, d.level, ...Lm.files.map((f) => 'url:' + new URL(f, d.at)));
          return;
        }
        const k0 = await key,
          ky = k0 && (d.pieces ? k0 + ' ' + (await Kp.key(d.pieces, d.far || 0, d.o)) : k0 + ' ' + d.fine + JSON.stringify(d.o)),
          was = ky && (await Kp.get('lm ' + d.k));
        if (was?.key === ky && ky) {
          const { M, people, K } = was.v;
          if (M) self.postMessage({ k: d.k, M, people, kept: 1 });
          return self.postMessage({ k: d.k, K, kept: 1 }, [...buffers(K)]);
        }
        await ready;
        if (d.pieces) {
          const K = Br.ship(Br.kit(d.pieces, { ...d.o, far: d.far }));
          await Kp.put('lm ' + d.k, ky, { K });
          return self.postMessage({ k: d.k, K }, [...buffers(K)]);
        }
        Lm.fine = d.fine;
        const { pieces, ...M } = Lm.K[d.k].build();
        Lm.fine = 1;
        /* copied, as the kit still needs it */
        self.postMessage({ k: d.k, M, people: Lm.K[d.k].people });
        const K = Br.ship(Br.kit(pieces, { ...d.o, far: M.far }));
        await Kp.put('lm ' + d.k, ky, { M, people: Lm.K[d.k].people, K });
        self.postMessage({ k: d.k, K }, [...buffers(K)]);
      } catch (e) {
        self.postMessage({ err: String(e?.stack || e).slice(0, 300) });
      }
    };
  };
  /* model to map: a turns from x towards z */
  const put = (q, x, z) => {
    const m = q[5] || 1,
      c = Math.cos(q[2]) * m,
      s = Math.sin(q[2]) * m;
    return [q[0] + c * x - s * z, q[1] + s * x + c * z];
  };
  /* the island the statue stands on is land for whatever falls there */
  Vs.isles = (mask, MN) => {
    const q = Vs.P0.liberty,
      k = HS / MN,
      r = 79 * (q[5] || 1);
    for (let j = Math.floor((q[1] - r - HX) / k); j <= (q[1] + r - HX) / k; j++)
      for (let i = Math.floor((q[0] - r - HX) / k); i <= (q[0] + r - HX) / k; i++) if (Math.hypot(HX + (i + 0.5) * k - q[0], HX + (j + 0.5) * k - q[1]) < r) mask[j * MN + i] = 2;
  };
  Vs.gardens = (out) => {
    for (let x = 7690; x < 8420; x += 12)
      for (const e of [-1, 1]) for (const w of [54, 66]) out.push([x + hashI(x, w, 1) * 2, 2560 + e * w, 9 + 3 * hashI(x, w, e + 4), 3.4, hashI(x, w, e + 7) * 0.7 + (w < 60 ? 2 : 0)]);
    for (const k in Vs.M)
      for (const [x, z, h, r] of Vs.M[k].trees || []) {
        const p = put(Vs.P0[k], x, z);
        out.push([p[0], p[1], h, r, hashI(x | 0, z | 0, 3) * (hashI(x | 0, z | 0, 4) < 0.3 ? 1 : 0.9) + (hashI(x | 0, z | 0, 5) < 0.3 ? 2 : 0)]);
      }
  };
  /* lamps, and what they block of the sun */
  Vs.marks = () => {
    for (const k in Vs.M) {
      const q = Vs.P0[k],
        c = new THREE.Color();
      for (const [x, y, z, r, g, b, s, k2 = 9, ph = 0] of Lm.K[k].emit || []) {
        const p = put(q, x, z);
        Pl.LT(p[0], q[3] + y * (q[5] || 1), p[1], '#' + c.setRGB(r, g, b).getHexString(), s * 3, 0.7 + s * 0.25, k2, ph);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(Vs.M[k].far.p, 3));
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: 'varying float y;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;y=p.y;gl_Position=vec4((p.x+25076.)/49152.*2.-1.,(p.z+25076.)/49152.*2.-1.,1.-2.*(y+20.)/1500.,1.);}',
          fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(max(y,0.),0.,0.,1.);}',
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(q[0], q[3], q[1]);
      m.rotation.y = -q[2];
      m.scale.setScalar(q[5] || 1);
      m.updateMatrixWorld();
      m.frustumCulled = !1;
      City.hScene.add(m);
    }
  };
  Vs.place = async () => {
    Vs.O = {};
    await Br.blobs();
    for (const k in Vs.M) {
      const q = Vs.P0[k],
        f = FL[k] || FL.arch;
      const o = { ...opts(k, Vs.M[k].far), ...big(k) };
      if (k.startsWith('mall')) Object.assign(o, { spill: Ml.spill, burst: Ml.burst });
      let K = await HD[k]?.K;
      if (K) K = Br.unship(K, o);
      else {
        if (!Vs.M[k].pieces) build(k);
        K = Br.kit(Vs.M[k].pieces, { ...o, far: Vs.M[k].far });
      }
      Vs.O[k] = Br.add(K, {
        x: q[0],
        y: q[3],
        z: q[1],
        a: q[2],
        s: q[5] || 1,
        id: k,
        flood: { r: f[0], g: f[1], b: f[2] },
      });
      Vs.M[k].pieces = null;
      Gu.add?.(Vs.O[k], Lm.K[k].people);
      Lm.K[k].people = null;
      Br.pack(Vs.O[k]);
      Br.stow(Vs.O[k], 1);
      /* the page stays alive while they are made */
      await new Promise((r) => setTimeout(r));
    }
  };
  /* ---------- the aircraft flies into one of them ---------- */
  const CP = [
    [[0, 0, -33], [0, 0.4, 14], 2.6, 'f'],
    [[0, 0.8, 14], [0, 2, 36], 1.7, 'f'],
    [[-3, -1.9, -2], [-16, -0.6, 5], 0.6, 'wiL'],
    [[3, -1.9, -2], [16, -0.6, 5], 0.6, 'wiR'],
    [[-16, -0.6, 5], [-32, 1.2, 16], 0.3, 'woL'],
    [[16, -0.6, 5], [32, 1.2, 16], 0.3, 'woR'],
    [[0, 3, 30], [0, 13, 37], 0.4, 'fin'],
    [[-2, 1.7, 33], [-10.5, 2.7, 36], 0.3, 'stL'],
    [[2, 1.7, 33], [10.5, 2.7, 36], 0.3, 'stR'],
    [[-21.2, -3.6, -1], [-21.2, -3.6, 4], 1.1, 'e1'],
    [[21.2, -3.6, -1], [21.2, -3.6, 4], 1.1, 'e4'],
    [[-11.9, -4.6, -7], [-11.9, -4.6, -1], 1.1, 'e2'],
    [[11.9, -4.6, -7], [11.9, -4.6, -1], 1.1, 'e3'],
  ].map((c) => ({ a: V3(...c[0]), b: V3(...c[1]), r: c[2], k: c[3] }));
  const pa = V3(),
    pb = V3(),
    pc = V3(),
    pr = V3(),
    pu = V3();
  Vs.nb = 0;
  /* a landmark does not simply break where it is hit. The blow runs through it like a wave: glass and stone beside the way burst into hundreds of
     chips, whole blocks are thrown out of the far side, further off it cracks and drops pieces for seconds */
  const WV = [];
  let wt = 0;
  const wp = V3(),
    wq = new THREE.Quaternion(),
    wd = V3();
  Vs.burst = (o, p, v) => {
    const sp = v.length();
    if (sp < 30) return;
    const K = o.K;
    wq.set(o.qx, o.qy, o.qz, o.qw);
    WV.length = 0;
    wt = 0;
    const far = 26 + sp * 0.16;
    for (let i = 0; i < K.n; i++) {
      if (o.st[i]) continue;
      wp.set(K.c[i * 3], K.c[i * 3 + 1], K.c[i * 3 + 2])
        .multiplyScalar(o.s)
        .applyQuaternion(wq);
      const X = o.x + wp.x - p.x,
        Y = o.y + wp.y - p.y,
        Z = o.z + wp.z - p.z,
        al = clamp((X * v.x + Y * v.y + Z * v.z) / sp, 0, 60),
        dx = X - (v.x / sp) * al,
        dy = Y - (v.y / sp) * al,
        dz = Z - (v.z / sp) * al,
        d = Math.hypot(dx, dy, dz);
      let k = 0;
      if (K.kd[i] === 7) k = Math.random() < clamp(1.5 - d / (far * 2.4), 0, 1) ? 1 : 0;
      else if (d < far && !K.fix[i]) {
        const c = clamp(1.25 - d / far, 0, 1);
        if (Math.random() < c * 0.85) k = Math.random() < 0.66 ? 2 : 3;
      }
      if (k) WV.push([al / sp + d / 210 + Math.random() * 0.1 + (d > 14 ? Math.random() * 0.5 : 0), o, i, k, dx, dy, dz, d, sp, v.x / sp, v.y / sp, v.z / sp]);
    }
    WV.sort((a, b) => b[0] - a[0]);
    /* and what one hears and feels of it */
    Bl.shake = Math.max(Bl.shake || 0, 1.7);
    const c = G.cam.position;
    Snd.at('impact', p, c, 1.3, 0.62);
    Snd.at('boom', p, c, 1.1, 0.55);
    Snd.at('crush', p, c, 1.2, 0.7);
    setTimeout(() => Snd.at('rubble', p, G.cam.position, 1.2, 0.7), 260);
    setTimeout(() => Snd.at('tear', p, G.cam.position, 1, 0.55), 420);
    Bl.glow(p, 14);
    for (let i = 0; i < 26; i++)
      Ash.puff(
        p.x + (Math.random() - 0.5) * 16,
        p.y + (Math.random() - 0.5) * 16,
        p.z + (Math.random() - 0.5) * 16,
        (v.x / sp) * (8 + Math.random() * 34) + (Math.random() - 0.5) * 26,
        (Math.random() - 0.3) * 16,
        (v.z / sp) * (8 + Math.random() * 34) + (Math.random() - 0.5) * 26,
        4 + Math.random() * 4,
        7,
        2.6 + Math.random() * 2.6,
        0.4,
        1.3,
        0.1,
      );
  };
  const wave = (dt) => {
    if (!WV.length || !(dt > 0)) return;
    wt += dt;
    const M = G.level > 1 ? 64 : 36;
    for (let n = 0; n < M && WV.length && WV.at(-1)[0] < wt; n++) {
      const [, o, i, k, dx, dy, dz, d, sp, vx, vy, vz] = WV.pop();
      if (o.st[i]) continue;
      const near = clamp(1.25 - d / 40, 0.16, 1),
        l = Math.max(d, 0.5);
      wd.set((dx / l) * 0.75 + vx * 0.55 * near, (dy / l) * 0.6 + vy * 0.3 + 0.22, (dz / l) * 0.75 + vz * 0.55 * near).normalize();
      if (k === 1) Br.shatter(o, i, wd.x, wd.y, wd.z, 8 + sp * 0.3 * near, G.level > 1 ? 64 : 24, 0.8, 0.5);
      else if (k === 2) Br.shatter(o, i, wd.x, wd.y, wd.z, 9 + sp * 0.36 * near, G.level > 1 ? 116 : 44, 0.72, 0.85);
      else {
        const e = 6 + sp * 0.17 * near * (0.6 + 0.8 * Math.random());
        Br.fling(o, i, wd.x * e, wd.y * e * 1.15, wd.z * e, 3);
      }
      if (n % 9 === 0 && k !== 1)
        Ash.puff(o.x + K3(o, i, 0), o.y + K3(o, i, 1), o.z + K3(o, i, 2), wd.x * 12, wd.y * 7, wd.z * 12, 3.5 + Math.random() * 3, 6, 2.4 + Math.random() * 2, 0.34, 1.2, 0.05);
    }
  };
  const K3 = (o, i, a) => {
    wp.set(o.K.c[i * 3], o.K.c[i * 3 + 1], o.K.c[i * 3 + 2])
      .multiplyScalar(o.s)
      .applyQuaternion(wq.set(o.qx, o.qy, o.qz, o.qw));
    return wp.getComponent(a);
  };
  Vs.calm = () => {
    WV.length = 0;
  };
  Vs.step = (dt) => {
    if (!Br.L.length || !(dt > 0)) return;
    wave(dt);
    const w = S.alive ? S.pos : Wr.focus ? Wr.focus(pc) || pc : S.pos;
    Vs.nb = Br.near(w.x, w.z, 190).length;
    if (Fj.on || !Vs.nb || !S.alive || Rd.on || (S.gnd && S.V < 2)) return;
    let low = 1e9;
    for (const o of Br.near(S.pos.x, S.pos.z, 46)) low = Math.min(low, S.pos.y - 34 - o.cy - o.cr);
    if (low > 0) return;
    const n = Math.max(1, Math.ceil((S.V * dt) / 1.4));
    for (let i = n - 1; i >= 0; i--)
      for (const c of CP) {
        if (c.k !== 'f' && !Jet.parts[c.k].userData.on) continue;
        pa.copy(c.a)
          .applyQuaternion(S.q)
          .add(S.pos)
          .addScaledVector(S.vel, (-dt * i) / n);
        pb.copy(c.b)
          .applyQuaternion(S.q)
          .add(S.pos)
          .addScaledVector(S.vel, (-dt * i) / n);
        const m = Math.ceil(pa.distanceTo(pb) / 2);
        pr.copy(S.R || pr.set(1, 0, 0).applyQuaternion(S.q));
        pu.set(0, 1, 0).applyQuaternion(S.q);
        for (let j = 0; j <= m; j++)
          for (let e = 0; e < 5; e++) {
            pc.lerpVectors(pa, pb, j / m);
            if (e) pc.addScaledVector(e < 3 ? pr : pu, e & 1 ? c.r : -c.r);
            const q = Br.at(pc.x, pc.y, pc.z);
            if (!q) continue;
            const o = q.o,
              ms = o.K.m[q.i] * o.s ** 3,
              pt = pc.clone(),
              nr = V3(q.nx, q.ny, q.nz);
            if (nr.dot(S.vel) > 0) nr.negate();
            Br.hit(o, pt, c.k === 'f' ? 4.6 : c.k[0] === 'w' ? 3 : 2.2, S.vel.clone(), 1);
            Bl.shake = Math.max(Bl.shake || 0, 0.8);
            const H = c.k === 'f' ? Jet.parts.fusF.userData : null;
            if (H && ms < (o.K.fixed && !o.air ? 220 : 2600) && H.hp > 0.3) {
              /* a flagpole, a pane, a car: it goes on. A wall of a tower is never that, or it would be inside before it breaks */
              H.hp -= 0.16 + ms * 3e-5;
              S.vel.multiplyScalar(0.98);
              S.shake = 1;
              S.graze(pt, nr, S.vel, S.V, 0);
            } else if (H) {
              /* it goes on through the building, whatever becomes of the aircraft */
              Br.bore(o, pt, S.vel, 4.6, 2.4e5);
              (o.K.o.burst || Vs.burst)(o, pt, S.vel);
              S.wreckNow(pt, nr, S.V, 'bld');
              return;
            } else {
              S.lose(c.k, pt, nr, S.vel.clone());
              S.w.y += clamp(-c.a.x / 30, -1, 1) * -0.3;
              S.vel.multiplyScalar(0.95);
              S.shake = 1.2;
            }
            return;
          }
      }
  };
  /* a piece of the wreck strikes one: true as long as something is still in the way */
  Vs.strike = (p, b, h) => {
    const q = Br.at(p.x, p.y, p.z);
    if (!q) return !1;
    const sp = b.v.length(),
      o = q.o,
      i = q.i;
    h.n.set(q.nx, q.ny, q.nz);
    if (h.n.dot(b.v) > 0) h.n.negate();
    h.pen = 0.45;
    h.wall = 1;
    if (sp > 7 && !(G.t - (b.bt ?? -9) < 0.045)) {
      b.bt = G.t;
      const M = Wr.asm(b),
        k = Br.hit(o, p.clone(), clamp(0.9 + Math.cbrt(M) * 0.07, 1.2, 4.6), b.v.clone(), 0.85);
      if (k) {
        const f = Math.min(0.3, (k * o.K.m[i] * o.s ** 3 * 0.4) / (M + 2e4));
        b.v.multiplyScalar(1 - f);
        b.w.add(pc.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(sp * 0.03));
        for (const j of Wr.J) if (j.on && (j.a === b || j.b === b) && Math.random() < 0.5) j.d += 0.1 + sp * 0.0012;
        return !!Br.at(p.x, p.y, p.z);
      }
    }
    return !0;
  };
}
