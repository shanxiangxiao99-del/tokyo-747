/* Landmarks, bridges, trains, ships, Haneda airport, mountains and every light point. */
const Pl = { trains: [], lights: [], ships: [] };
{
  const { VCOM, GCAR, gvs } = City.shaders;
  const at = (lo, la) => LL(lo, la);
  for (let i = 0; i < 14 + Lv.LM; i++)
    Pl.lights.push([
      0,
      -9999,
      0,
      '#fff',
      0,
      1,
      0,
      0,
    ]); /* these move: the aircraft's, then boats, helicopters and airliners (live.js) */
  const LT = (x, y, z, c, i, size, kind = 0, ph = 0) =>
    Pl.lights.push([x, y, z, c, i, size, kind, ph]); /* kind 0 steady 1 slow red blink 2 strobe 3 papi 4 rabbit, 5 to 8 with a direction (lax.js), 9 at night only, 10 sparkling at night, 11 at night in colours that change */
  Pl.TOWER = at(139.7454, 35.6586);
  Pl.TREE = at(139.8107, 35.7101);
  Pl.RB = [at(139.7583, 35.6377), at(139.769, 35.6353)];
  Pl.TOCHO = at(139.6917, 35.6896);
  City.keep.push(
    [...Pl.TOWER, 250],
    [...Pl.TREE, 190],
    [...Pl.TOCHO, 95],
    [...at(139.6966, 35.6914), 45],
    [...at(139.7293, 35.6604), 62],
    [...at(139.742, 35.6612), 75],
    [...at(139.7492, 35.6667), 50],
    [...at(139.7742, 35.627), 95],
    [...at(139.7145, 35.6779), 190],
    [...at(139.7519, 35.7056), 130],
    [...at(139.7671, 35.6812), 70],
  );
  Pl.LT = LT;
  Vs.keep();
  const cb = (...a) => City.add(...a);
  Pl.before = () => {
    /* buildings made of the same facade shader */
    Vs.before();
    cb(...Pl.TOWER, 120, 120, 41, 0.35, 0.37, 3);
    cb(...Pl.TOWER, 80, 80, 57.4, 0.35, 0.37, 3);
    const oct = (x, z, w, h, sd, st, y = GY) => {
      for (let k = 0; k < 4; k++) cb(x, z, w, w * 0.72, h, (k * Math.PI) / 4 + 0.2, sd, st, y);
    };
    const [tx, tz] = Pl.TOCHO,
      A = 0.12,
      c = Math.cos(A),
      s = Math.sin(A),
      L = (u, v) => [tx + c * u - s * v, tz + s * u + c * v];
    cb(...L(0, 0), 104, 40, 150, A, 0.62, 2);
    for (const k of [-1, 1]) {
      cb(...L(k * 36, 0), 32, 34, 163, A, 0.62, 2);
      cb(...L(k * 36, 0), 25, 25, 243, A + Math.PI / 4, 0.62, 2);
      cb(...L(k * 36, 0), 12, 12, 250, A, 0.62, 7);
    }
    cb(...L(0, 70), 120, 40, 28, A, 0.62, 2);
    oct(...at(139.7293, 35.6604), 62, 238, 0.31, 3);
    oct(...at(139.7293, 35.6604), 40, 246, 0.31, 7);
    const m = at(139.742, 35.6612);
    oct(...m, 66, 200, 0.83, 4);
    oct(...m, 60, 275, 0.83, 4);
    oct(...m, 50, 322, 0.83, 4);
    oct(...m, 36, 330, 0.83, 4);
    cb(...at(139.7407, 35.6622), 40, 40, 235, 0.5, 0.27, 1);
    const t = at(139.7492, 35.6667);
    cb(...t, 64, 48, 255, 0.35, 0.44, 4);
    cb(t[0], t[1], 44, 38, 266, 0.35, 0.44, 5);
    const f = at(139.7742, 35.627);
    const B = -0.62,
      k = (u, v) => [f[0] + Math.cos(B) * u - Math.sin(B) * v, f[1] + Math.sin(B) * u + Math.cos(B) * v];
    Pl.fuji = { k, B };
    cb(...k(-76, 0), 40, 32, 120, B, 0.9, 5);
    cb(...k(76, 0), 46, 32, 112, B, 0.9, 5);
    cb(...k(0, 10), 190, 60, 24, B, 0.9, 2);
    for (const [a, b, w, d, h] of [
      [139.7655, 35.6805, 44, 40, 205],
      [139.766, 35.6825, 46, 42, 198],
      [139.7645, 35.6846, 50, 40, 212],
      [139.769, 35.6845, 48, 44, 226],
      [139.7693, 35.6803, 50, 46, 205],
    ])
      cb(...at(a, b), w, d, h, 0.32, hashI(a * 1e4, b * 1e4), 4);
    const st = at(139.7663, 35.6812);
    cb(st[0], st[1], 30, 300, 18, 0.32, 0.1, 2);
  };
  /* a ship's hull in a unit box: plated sides, deck, and the red bottom; it flares and rises toward the bow */
  const hullG = () => {
    const N = 30,
      V = [0, 0.17, 0.3, 0.55, 0.8, 1],
      hw = (t, v) => {
        const st = Math.min(1, 0.66 + 0.34 * Math.min(1, t / 0.16) * (0.5 + 0.5 * v) + (t < 0.16 ? 0.1 * v : 0)),
          b = clamp((1 - t) / mix(0.3, 0.2, v), 0, 1);
        return 0.5 * Math.min(1, st) * Math.pow(Math.sin((b * Math.PI) / 2), mix(1.05, 0.7, v)) * (v < 0.17 ? 0.97 : 1);
      },
      px = (t, v) => t - 0.5 + Math.pow(t, 9) * 0.035 * (v - 0.3) - (1 - Math.min(1, t / 0.1)) * 0.012 * (1 - v),
      py = (t, v) => v - 0.5 + (ss(0.76, 1, t) * 0.24 + ss(0.1, 0, t) * 0.05) * v * v;
    const mk = (f) => {
        const P = [],
          I = [];
        f((a, b, c, d) => {
          const o = P.length / 3;
          P.push(...a, ...b, ...c, ...d);
          I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        });
        let g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setIndex(I);
        g.computeVertexNormals();
        return g;
      },
      pt = (i, v, s) => {
        const t = 1 - Math.pow(1 - i / N, 1.35);
        return [px(t, v), py(t, v), s * hw(t, v)];
      };
    const side = (a, b) => (q) => {
      for (let i = 0; i < N; i++)
        for (let j = a; j < b; j++)
          for (const s of [-1, 1]) {
            const A = pt(i, V[j], s),
              B = pt(i + 1, V[j], s),
              C = pt(i + 1, V[j + 1], s),
              D = pt(i, V[j + 1], s);
            s > 0 ? q(A, B, C, D) : q(B, A, D, C);
          }
      for (let j = a; j < b; j++) q(pt(0, V[j], -1), pt(0, V[j], 1), pt(0, V[j + 1], 1), pt(0, V[j + 1], -1));
    };
    return [
      mk(side(1, 5)),
      mk((q) => {
        for (let i = 0; i < N; i++) {
          const f = (k, s) => {
            const p = pt(k, 1, s);
            p[1] -= 0.05;
            p[2] *= 0.985;
            return p;
          };
          q(f(i, -1), f(i, 1), f(i + 1, 1), f(i + 1, -1));
        }
      }),
      mk(side(0, 1)),
    ];
  };
  /* cranes stand where a quay drops into the water; found once the coast is known */
  const ROWS = (Pl.ROWS = [
    [139.7672, 35.6125, 139.7685, 35.607, 5],
    [139.7825, 35.6138, 139.7862, 35.609, 5],
  ]);
  Pl.quay = () => {
    Pl.cr = [];
    const w = (x, z) => City.cls(x, z) === 0;
    for (const [lo, la, lo2, la2, n] of ROWS) {
      const a = at(lo, la),
        b = at(lo2, la2),
        dx = (b[0] - a[0]) / n,
        dz = (b[1] - a[1]) / n,
        l = Math.hypot(dx, dz),
        ang = Math.atan2(dz, dx);
      for (let i = 0; i < n; i++) {
        const x = a[0] + dx * (i + 0.5),
          z = a[1] + dz * (i + 0.5);
        let best = null;
        for (const sg of [1, -1]) {
          const nx = (-dz / l) * sg,
            nz = (dx / l) * sg;
          for (let v = -420; v <= 420; v += 4) {
            if (best && Math.abs(v) >= Math.abs(best.v)) continue;
            const f = (k) => w(x + nx * (v + k), z + nz * (v + k));
            if (f(-6) && f(-20) && f(-45) && !f(4) && !f(20) && !f(50) && !f(85)) best = { v, nx, nz };
          }
        }
        if (!best) continue;
        let v = best.v;
        while (!w(x + best.nx * (v - 0.5), z + best.nz * (v - 0.5)) && v > best.v - 8) v -= 0.5;
        const X = x + best.nx * (v + 3.5),
          Z = z + best.nz * (v + 3.5);
        if (Pl.cr.some((c) => Math.hypot(c.x - X, c.z - Z) < 46)) continue;
        Pl.cr.push({ x: X, z: Z, nx: best.nx, nz: best.nz, ang });
        City.keep.push([X + best.nx * 20, Z + best.nz * 20, 46], [X + best.nx * 68, Z + best.nz * 68, 52]);
      }
    }
  };
  Pl.build = () => {
    const S = City.Solid,
      U = City.unp,
      D = City.data;
    /* Tokyo Tower */
    {
      const o = new S().grp('tt'),
        [X, Z] = Pl.TOWER,
        A = 0.35,
        /* three times the real one: a kilometre high */ K = 1.5 * Vs.UP.tower,
        hw = (y) =>
          y < 150
            ? mix(9.5, 42, Math.pow(1 - y / 150, 1.75))
            : y < 250
              ? mix(3, 9.5, (250 - y) / 100)
              : mix(0.9, 3, (333 - y) / 83);
      const cr = (k, y) => {
        const a = A + Math.PI / 4 + (k * Math.PI) / 2,
          r = hw(y) * 1.414 * K;
        return V3(X + Math.cos(a) * r, GY + y * K, Z + Math.sin(a) * r);
      };
      const col = (y) =>
        [
          [45, 1],
          [78, 0],
          [112, 1],
          [150, 0],
          [180, 1],
          [212, 0],
          [250, 1],
          [272, 0],
          [292, 1],
          [312, 0],
          [334, 1],
        ].find((q) => y < q[0])[1]
          ? '#ee4a16'
          : '#f2ece2';
      let y = 0;
      const ys = [0];
      while (y < 250) {
        y += Math.max(3.4, hw(y) * 0.44);
        ys.push(Math.min(y, 250));
      }
      for (let i = 0; i < ys.length - 1; i++) {
        const a = ys[i],
          b = ys[i + 1],
          q = col((a + b) / 2),
          t = mix(1.7, 0.6, a / 250) * K;
        for (let k = 0; k < 4; k++) {
          o.beam(cr(k, a), cr(k, b), t, q);
          if (!(k >= 0 && a < 26)) o.beam(cr(k, b), cr(k + 1, b), t * 0.45, q);
          if (a > 26) {
            o.beam(cr(k, a), cr(k + 1, b), t * 0.34, q);
            o.beam(cr(k + 1, a), cr(k, b), t * 0.34, q);
            const m0 = cr(k, a).lerp(cr(k + 1, a), 0.5),
              m1 = cr(k, b).lerp(cr(k + 1, b), 0.5);
            if (a < 140) o.beam(m0, m1, t * 0.3, q);
          }
        }
      }
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 8; i++) {
          const u = i / 7,
            p = cr(k, 26).lerp(cr(k + 1, 26), u);
          p.y = GY + (6 + 20 * Math.sin(u * Math.PI) ** 0.6) * K;
          if (i) {
            const v = (i - 1) / 7,
              q = cr(k, 26).lerp(cr(k + 1, 26), v);
            q.y = GY + (6 + 20 * Math.sin(v * Math.PI) ** 0.6) * K;
            o.beam(q, p, 1.1 * K, '#ee4a16');
          }
        }
      /* the two decks are real houses: floors in plates, posts, sills, panes and a roof, so that they come apart like one */
      const cA = Math.cos(A),
        sA = Math.sin(A),
        at2 = (u, v) => [X + cA * u - sA * v, Z + sA * u + cA * v],
        deck = (Y, W, n, F, H) => {
          for (let f = 0; f <= F; f++) {
            const w = f === F ? W * 0.94 : f ? W : W * 0.92,
              q = w / n;
            for (let i = 0; i < n; i++)
              for (let j = 0; j < n; j++) {
                const p = at2((i + 0.5) * q - w / 2, (j + 0.5) * q - w / 2);
                o.box(p[0], Y + f * H, p[1], q * 1.005, f === F ? 0.8 : 0.55, q * 1.005, A, f === F ? '#e9e5dc' : f ? '#cfcabf' : '#f0ebe2');
              }
          }
          for (let f = 0; f < F; f++)
            for (let e = 0; e < 4; e++)
              for (let i = 0; i < n; i++) {
                const q = W / n,
                  u = (i + 0.5) * q - W / 2,
                  r = W / 2 - 0.35,
                  [x1, z1] = e === 0 ? [u, r] : e === 1 ? [r, u] : e === 2 ? [u, -r] : [-r, u],
                  p = at2(x1, z1),
                  a = A + (e % 2 ? Math.PI / 2 : 0),
                  y = Y + f * H;
                o.box(p[0], y + H * 0.16, p[1], q * 0.995, H * 0.3, 0.5, a, f ? '#f4f0e8' : '#ee4a16');
                o.box(p[0], y + H * 0.62, p[1], q * 0.95, H * 0.6, 0.16, a, '#31505f');
                if (i) {
                  const [x2, z2] = e === 0 ? [u - q / 2, r] : e === 1 ? [r, u - q / 2] : e === 2 ? [u - q / 2, -r] : [-r, u - q / 2],
                    t = at2(x2, z2);
                  o.box(t[0], y + H * 0.62, t[1], 0.45, H * 0.66, 0.55, a, '#f4f0e8');
                }
              }
        };
      deck(GY + 144.6 * K, 26.6 * K, G.level ? 6 : 4, 2, 5 * K);
      deck(GY + 155 * K, 19 * K, G.level ? 4 : 3, 1, 3.6 * K);
      deck(GY + 247 * K, 10 * K, 3, 1, 5.6 * K);
      for (let q = 250; q < 333; q += 6) o.box(X, GY + (q + 3) * K, Z, hw(q) * 1.5 * K, 6 * K, hw(q) * 1.5 * K, A, col(q + 3));
      St.reg(o.build('#ff7a24', 0.0, 0.42), { towers: [{}] });
      for (const [y, w] of [
        [0, 40],
        [30, 30],
        [60, 22],
        [100, 17],
        [150, 27],
        [200, 9],
        [250, 5],
      ])
        City.soft(X, Z, w * 1.5 * K, w * 1.5 * K, (y > 20 ? 42 : y + 42) * K, A, GY + (y > 20 ? y * K : 0));
      City.soft(X, Z, 3 * K, 3 * K, 333 * K, A);
      LT(X, GY + 334 * K, Z, '#ff2a14', 5, 2.6, 1);
      LT(X, GY + 250 * K, Z, '#ff2a14', 4, 2, 1, 0.5);
    }
    /* Skytree */
    {
      const o = new S().grp('st'),
        [X, Z] = Pl.TREE,
        w = '#dfe6ec',
        K = Vs.UP.tree,
        r = (y) =>
          y < 300
            ? mix(12.5, 33, Math.pow(1 - y / 300, 1.35))
            : y < 450
              ? mix(9, 12.5, (450 - y) / 150)
              : y < 497
                ? 6
                : mix(0.9, 3.2, (634 - y) / 137);
      const n = 24,
        pt = (k, y) => {
          const a = (k / n) * TAU,
            tr = 1 + 0.16 * Math.cos(3 * a) * Math.max(0, 1 - y / 300);
          return V3(X + Math.cos(a) * r(y) * tr * K, GY + y * K, Z + Math.sin(a) * r(y) * tr * K);
        };
      const ys = [];
      for (let y = 0; y <= 450; y += 12.5) ys.push(y);
      for (let i = 0; i < ys.length - 1; i++)
        for (let k = 0; k < n; k++) {
          const a = ys[i],
            b = ys[i + 1];
          if (k % 2 === 0) o.beam(pt(k, a), pt(k, b), (a < 300 ? 1.15 : 0.8) * K, w);
          if ((i + k) % 2) o.beam(pt(k, a), pt(k + 1, b), 0.7 * K, w);
          else o.beam(pt(k + 1, a), pt(k, b), 0.7 * K, w);
          if (i % 2 === 0) o.beam(pt(k, b), pt(k + 1, b), 0.6 * K, w);
        }
      for (let q = 497; q < 634; q += 7) o.box(X, GY + (q + 3.5) * K, Z, r(q) * 1.8 * K, 7 * K, r(q) * 1.8 * K, q * 0.1, w);
      for (let q = 0; q < 497; q += 14.2)
        for (const a of [0, Math.PI / 4]) o.box(X, GY + (q + 7.1) * K, Z, 9 * K, 14.2 * K, 9 * K, a, '#aeb8c0');
      const mesh = o.build('#6f8dff', 0.1, 0.2),
        dks = [];
      const lat = (pr, c, gl, em) => {
        const g = new THREE.LatheGeometry(
            pr.map((p) => new THREE.Vector2(p[0] * K, p[1] * K)),
            40,
          ),
          m = City.solidMesh(g, c, { gl, em, k: 0.5, side: THREE.DoubleSide });
        m.position.set(X, GY, Z);
        m.frustumCulled = !1;
        dks.push(m);
      };
      lat(
        [
          [12, 338],
          [19, 345],
          [21.5, 350],
          [23, 356],
          [22, 358],
          [13, 363],
        ],
        '#9fb2c2',
        0.7,
        '#9db4ff',
      );
      lat(
        [
          [8, 440],
          [13, 446],
          [15, 452],
          [13.5, 457],
          [7, 460],
        ],
        '#9fb2c2',
        0.7,
        '#9db4ff',
      );
      St.reg(mesh, { towers: [{}], objs: dks });
      for (const [y0, w2, h] of [
        [0, 56, 100],
        [100, 42, 100],
        [200, 30, 140],
        [338, 44, 26],
        [364, 20, 80],
        [440, 28, 22],
        [462, 10, 40],
      ])
        City.soft(X, Z, w2 * K, w2 * K, h * K, 0, GY + y0 * K);
      City.soft(X, Z, 4 * K, 4 * K, 634 * K);
      LT(X, GY + 635 * K, Z, '#ffffff', 10, 2.6, 2);
      for (const y of [350, 452])
        for (let k = 0; k < 4; k++)
          LT(X + 23 * K * Math.cos(k * 1.57), GY + y * K, Z + 23 * K * Math.sin(k * 1.57), '#ff2a14', 4, 1.8, 1, 0.2);
    }
    /* Rainbow Bridge */
    const RB = Pl.RB.map((p) => V3(p[0], 0, p[1])),
      rd = RB[1].clone().sub(RB[0]),
      rl = rd.length();
    rd.divideScalar(rl);
    const rs = V3(-rd.z, 0, rd.x),
      rp = (t, y, s = 0) => RB[0].clone().addScaledVector(rd, t).addScaledVector(rs, s).setY(y);
    {
      const o = new S().grp('rb'),
        w = '#eef0ee',
        mid = rl / 2,
        T = [mid - 285, mid + 285],
        yd = (t) => 50 + 3 * Math.sin(clamp(t / rl, 0, 1) * Math.PI);
      for (const t of T) {
        for (const s of [-15, 15]) {
          for (let y = -4; y < 126; y += 13)
            o.box(rp(t, 0, s).x, y + 6.5, rp(t, 0, s).z, 7 - y * 0.018, 13, 6 - y * 0.014, Math.atan2(rd.z, rd.x), w);
          LT(rp(t, 127, s).x, 127, rp(t, 0, s).z, '#ff2a14', 4, 1.7, 1, 0.3);
        }
        o.beam(rp(t, 122, -15), rp(t, 122, 15), 6, w);
        o.beam(rp(t, 84, -15), rp(t, 84, 15), 5, w);
        o.beam(rp(t, 40, -15), rp(t, 40, 15), 6, w);
        o.grp(null).box(rp(t, 0).x, 0, rp(t, 0).z, 24, 8, 46, Math.atan2(rd.z, rd.x), '#8b8880');
        o.grp('rb');
        City.proxy(rp(t, 0).x, rp(t, 0).z, 24, 46, 4, Math.atan2(rd.z, rd.x), 0);
      }
      for (const t of [mid - 400, mid + 400]) {
        const p = rp(t, 0);
        o.grp(null).box(p.x, 20, p.z, 42, 44, 36, Math.atan2(rd.z, rd.x), '#bdb9b0');
        o.grp('rb');
        City.proxy(p.x, p.z, 42, 36, 42, Math.atan2(rd.z, rd.x), 0);
      }
      for (let t = mid - 400; t < mid + 400; t += 14.3) {
        const u = t + 14.3;
        for (const s of [-15, 15]) {
          o.beam(rp(t, yd(t) - 1, s), rp(u, yd(u) - 1, s), 1.1, w);
          o.beam(rp(t, yd(t) - 9, s), rp(u, yd(u) - 9, s), 1.1, w);
          o.beam(rp(t, yd(t) - 9, s), rp(u, yd(u) - 1, s), 0.7, w);
          o.beam(rp(u, yd(u) - 9, s), rp(u, yd(u) - 1, s), 0.6, w);
        }
      }
      const cy = (t) => {
        const a = Math.abs(t - mid);
        return a < 285 ? 56 + 68 * (a / 285) ** 2 : mix(124, 50, (a - 285) / 115);
      };
      for (let t = mid - 400; t < mid + 399; t += 12) {
        for (const s of [-15, 15]) {
          o.beam(rp(t, cy(t), s), rp(t + 12, cy(t + 12), s), 1, w);
          if (Math.abs(t - mid) < 283) o.beam(rp(t, cy(t), s), rp(t, yd(t), s), 0.32, '#d8dcda');
          LT(
            rp(t, cy(t) + 1, s).x,
            cy(t) + 1,
            rp(t, 0, s).z,
            Math.abs(t - mid) < 285 ? '#eafff0' : '#ffd9a0',
            1.4,
            0.7,
          );
        }
      }
      {
        const U0 = RB[0],
          u = (c) => (c.x - U0.x) * rd.x + (c.z - U0.z) * rd.z,
          sd = (c) => Math.abs((c.x - U0.x) * rs.x + (c.z - U0.z) * rs.z);
        St.reg(o.build('#fff0dc', 0, 0.16), {
          towers: T.map((t) => ({ f: (c) => Math.abs(u(c) - t) < 9 })),
          prog: {
            u,
            d: rd.clone(),
            ch: 28.6,
            v: 26,
            reg: [
              [mid - 400, T[0]],
              [T[0], T[1]],
              [T[1], mid + 400],
            ],
            fixed: (c) => T.some((t) => Math.abs(u(c) - t) < 8),
            ways: (W) => W.road || W.rail,
            at: (c) => sd(c) < 30,
          },
        });
      }
      for (const t of T) City.soft(rp(t, 0).x, rp(t, 0).z, 12, 40, 126, Math.atan2(rd.z, rd.x), -2);
      for (let t = mid - 400; t < mid + 400; t += 60)
        City.soft(rp(t + 30, 0).x, rp(t + 30, 0).z, 60, 32, 14, Math.atan2(rd.z, rd.x), 41);
      Pl.rb = { rp, mid, yd };
    }
    /* expressways */
    Pl.snap = (q) => {
      /* roads and rails that cross the bridge run along its middle */ const dx = q[0] - RB[0].x,
        dz = q[1] - RB[0].z,
        u = dx * rd.x + dz * rd.z,
        s = dx * rs.x + dz * rs.z,
        w = (1 - ss(440, 640, Math.abs(u - rl / 2))) * (1 - ss(120, 190, Math.abs(s)));
      return [q[0] - rs.x * s * w, q[1] - rs.z * s * w];
    };
    Pl.under = (x, z) => {
      const d = Math.hypot(x - (RB[0].x + (rd.x * rl) / 2), z - (RB[0].z + (rd.z * rl) / 2));
      return 1 - ss(430, 1300, d);
    };
    {
      const rc = rp(rl / 2, 0),
        yf = (x, z) => {
          const d = Math.hypot(x - rc.x, z - rc.z);
          return mix(53, 15, ss(400, 1150, d));
        },
        pl = new S();
      City.ways = [];
      const PW = [];
      for (const [ri, r] of D.roads.entries()) {
        const p = City.dens(U(r), 22).map(Pl.snap);
        {
          const y = [],
            s2 = [];
          let q = 0;
          p.forEach((v, i) => {
            if (i) q += Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]);
            s2.push(q);
            y.push(yf(v[0], v[1]) + hashI(r[0], r[1]) * 3 + Kn.lift(ri, v[0], v[1]));
          });
          City.ways.push({ p, s: s2, y });
        }
        const way = City.ways.at(-1),
          rm = City.roadMesh(City.ribbon(p, 9.2, (x, z, s, i) => way.y[i], 1.9)),
          cut = [0],
          ref = {};
        let s = 0;
        for (let i = 1; i < p.length - 1; i++) {
          s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
          const hang = Math.hypot(p[i][0] - rc.x, p[i][1] - rc.z) < 405;
          if (s < 42 && !hang) continue;
          s = 0;
          cut.push(i);
          const y = way.y[i] - 1.9;
          if (hang) continue;
          pl.grp(PW.length);
          PW.push(ref);
          const a = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]);
          pl.box(p[i][0], y / 2 - 1.4, p[i][1], 2.6, y + 0.8, 3.4, a, '#8f8c86');
          pl.box(p[i][0], y - 1.6, p[i][1], 2.6, 1.8, 15, a, '#8f8c86');
          pl.box(p[i][0], y - 0.35, p[i][1], 1.6, 0.7, 12, a, '#6f6d69');
        }
        cut.push(p.length - 1);
        ref.W = St.way(rm, p, way.s, way.y, 9.2, cut, { road: 1, way });
      }
      Kn.make(pl, PW);
      St.reg(pl.build(), (g) => ({ kind: 'pier', W: PW[g].W }));
    }
    Vs.gate();
    Vs.steel();
    Vs.island();
    Vs.marks();
    /* river bridges */
    {
      const o = new S(),
        RV = [],
        cs = ['#4d86b8', '#c9584a', '#5f9a72', '#b9b4a6', '#3f6a8c', '#d0a24a'];
      const cross = (l, step, w, big) => {
        const p = City.dens(U(l), 30);
        let s = step * 0.5,
          k = 0;
        for (let i = 3; i < p.length - 3; i++) {
          s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
          if (s < step) continue;
          s = 0;
          const dx = p[i + 2][0] - p[i - 2][0],
            dz = p[i + 2][1] - p[i - 2][1],
            q = Math.hypot(dx, dz),
            nx = -dz / q,
            nz = dx / q,
            a = V3(p[i][0] - nx * w, 9, p[i][1] - nz * w),
            b = V3(p[i][0] + nx * w, 9, p[i][1] + nz * w);
          const c = cs[k++ % 6];
          const pp = City.dens(
              [
                [a.x, a.z],
                [b.x, b.z],
              ],
              20,
            ),
            np = big ? 9 : 3,
            yy = 9 + (big ? 3 : 0),
            cum = [0];
          for (let u = 1; u < pp.length; u++)
            cum.push(cum[u - 1] + Math.hypot(pp[u][0] - pp[u - 1][0], pp[u][1] - pp[u - 1][1]));
          const W = St.way(
              City.roadMesh(City.ribbon(pp, big ? 10 : 8.5, () => yy, 1.6)),
              pp,
              cum,
              pp.map(() => yy),
              big ? 10 : 8.5,
              Array.from({ length: np + 1 }, (_, u) => Math.round((u / np) * (pp.length - 1))),
              { river: 1 },
            ),
            bd = b.clone().sub(a),
            bl = bd.length();
          bd.divideScalar(bl);
          o.grp('a' + RV.length);
          RV.push({ W, a: a.clone(), bd, bl });
          if (!big)
            for (const sd of [-9.5, 9.5])
              for (let u = 0; u < 10; u++) {
                const f = (v) => {
                  const t = v / 10;
                  return a
                    .clone()
                    .lerp(b, 0.12 + 0.76 * t)
                    .addScaledVector(V3(dx / q, 0, dz / q), sd)
                    .setY(9 + 13 * Math.sin(t * Math.PI));
                };
                o.beam(f(u), f(u + 1), 1.1, c);
                const h = f(u + 0.5);
                o.beam(h.clone().setY(9), h, 0.3, c);
                o.beam(f(u).setY(9), f(u + 1).setY(9), 0.8, c);
                if (sd > 0 && u > 1 && u < 8) {
                  const g = f(u + 0.5);
                  o.beam(g, g.clone().addScaledVector(V3(dx / q, 0, dz / q), -19), 0.5, c);
                }
              }
          for (let u = 1; u < (big ? 9 : 3); u++) {
            const g = a.clone().lerp(b, u / np);
            o.grp('p' + (RV.length - 1) + '_' + u).box(
              g.x,
              yy / 2 - 3,
              g.z,
              4,
              yy + 2.6,
              16,
              Math.atan2(b.z - a.z, b.x - a.x),
              '#8f8c86',
            );
          }
        }
      };
      cross(D.rivers.sumida, 560, 100, !1);
      cross(D.rivers.ara, 1500, 330, !0);
      St.reg(o.build('#ffe2b0', 0, 0.2), (g) => {
        const r = RV[+g.slice(1).split('_')[0]];
        return g[0] === 'p'
          ? { kind: 'pier', W: r.W }
          : {
              prog: {
                u: (c) => (c.x - r.a.x) * r.bd.x + (c.z - r.a.z) * r.bd.z,
                d: r.bd,
                ch: 22,
                v: 24,
                reg: [[0, r.bl]],
                ways: (W) => W === r.W,
              },
            };
      });
    }
    /* rail and trains */
    {
      const dn = City.dens,
        rp2 = new S(),
        RP2 = [],
        mst = new S(),
        MW2 = [];
      const lines = [];
      for (const r of D.rail) {
        const k = r[0],
          pr = dn(U(r.slice(1)), 18),
          p = pr.map(Pl.snap),
          y = k === 1 ? 9.5 : k === 2 ? 17 : 13,
          mv = pr.some((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) > 1),
          ys = p.map((q) => (mv ? mix(y, 43.5, Pl.under(q[0], q[1])) : y));
        let yi = 0;
        const g = City.ribbon(p, mv ? 4 : k === 1 ? 6.5 : k === 2 ? 4 : 1.3, () => ys[yi++], k === 1 && !mv ? 6 : 1.6);
        const m = City.railMesh(g);
        let L = 0;
        const cum = [0];
        for (let i = 1; i < p.length; i++) {
          L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
          cum.push(L);
        }
        const rail = { p, cum, L, y: y + 2.3, k, ys: mv ? ys : null };
        if (L > 900) lines.push(rail);
        const cut = [];
        for (let i = 0; i < p.length; i += 2) cut.push(i);
        if (cut.at(-1) !== p.length - 1) cut.push(p.length - 1);
        const W = St.way(m, p, cum, ys, mv ? 4 : k === 1 ? 6.5 : k === 2 ? 4 : 1.3, cut, { rail });
        /* masts and contact wires */ if (k < 3 && L > 300)
          for (let i = 2; i < p.length - 2; i += 2) {
            if (Math.hypot(p[i][0] + 1700, p[i][1] + 2300) > 6200) continue;
            const a = p[i],
              b = p[i + 2] || p.at(-1),
              l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
              ux = (b[0] - a[0]) / l,
              uz = (b[1] - a[1]) / l,
              h2 = mv || k === 2 ? 3.6 : 5.9,
              y0 = ys[i],
              y1 = ys[i + 2] ?? y0,
              at2 = (q, y, t) => V3(q[0] - uz * t, y, q[1] + ux * t);
            mst.grp(MW2.length);
            MW2.push(W.sp[i >> 1]);
            for (const e of [-1, 1]) mst.beam(at2(a, y0, e * h2), at2(a, y0 + 6.2, e * h2), 0.26, '#8d9396');
            mst.beam(at2(a, y0 + 5.9, -h2), at2(a, y0 + 5.9, h2), 0.2, '#8d9396');
            for (const e of [-1, 1]) {
              const o = e * (mv || k === 2 ? 1.9 : 2.6);
              mst.beam(at2(a, y0 + 5.1, o), at2(b, y1 + 5.1, o), 0.035, '#2a2c2e');
            }
          }
        if (k > 1 || mv)
          for (const i of cut) {
            if (!i || i === p.length - 1) continue;
            const y = ys[i];
            if (
              mv &&
              (y < 11 || Math.hypot(p[i][0] - (RB[0].x + (rd.x * rl) / 2), p[i][1] - (RB[0].z + (rd.z * rl) / 2)) < 405)
            )
              continue;
            const a = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]);
            rp2.grp(RP2.length);
            RP2.push(W);
            rp2.box(p[i][0], y / 2 - 1.5, p[i][1], 1.6, y - 1, k === 2 ? 2.2 : 1.5, a, '#a19d94');
            rp2.box(p[i][0], y - 2.7, p[i][1], 1.6, 1.4, k === 2 ? 7 : 2.6, a, '#a19d94');
          }
      }
      St.reg(rp2.build(), (g) => ({ kind: 'pier', W: RP2[g] }));
      for (const [g, s] of St.reg(mst.build(), { kind: 'mast' })) (MW2[g].on ??= []).push(s);
      lines.sort((a, b) => b.L - a.L);
      const cars = [],
        col = ['#cfd5d2', '#d6dadc', '#e8e6de'];
      lines.slice(0, 34).forEach((l, i) => {
        const n = l.k === 1 ? 10 : 6,
          m = Math.max(1, Math.round(l.L / 5200));
        for (let q = 0; q < m; q++)
          Pl.trains.push({
            l,
            n,
            s: hashI(i, q) * l.L,
            v: (l.k === 1 ? 21 : 14) * (q % 2 ? 1 : -1),
            o: l.k === 1 ? (q % 2 ? 2.6 : -2.6) : 0,
            i0: cars.length,
          });
        for (let q = 0; q < m * n; q++) cars.push(col[i % 3]);
      });
      const o = new S();
      for (const c of cars) o.box(0, -50, 0, 19.3, 3.5, 2.9, 0, c);
      Pl.trainMesh = o.build('#fff2c8', 0.2, 0.22);
      const st = new S();
      Pl.trains.forEach((t, i) => {
        for (let q = 0; q < t.n; q++)
          st.box(0, -50, 0, 19.2, 0.9, 3, 0, ['#7fb526', '#f08a24', '#2a9bd6', '#e2503a', '#f2c12e'][i % 5]);
      });
      Pl.stripe = st.build();
    }
    /* cocoon tower, dome, stadium, Fuji TV ball */
    {
      const [x, z] = at(139.6966, 35.6914);
      const pr = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        pr.push(new THREE.Vector2(Math.max(0.4, 24 * Math.pow(Math.sin(mix(0.72, Math.PI - 0.18, t)), 0.8)), t * 204));
      }
      let g = new THREE.LatheGeometry(pr, 48);
      let m = City.solidMesh(g, '#fff', { d: { COCOON: 1 }, side: THREE.DoubleSide });
      m.position.set(x, GY, z);
      City.proxy(x, z, 38, 38, 190);
      City.proxy(x, z, 18, 18, 204);
      const [dx, dz] = at(139.7519, 35.7056);
      g = new THREE.SphereGeometry(1, 40, 14, 0, TAU, 0, Math.PI / 2);
      m = City.solidMesh(g, '#f1f0ea', { em: '#fff4e0', k: 0.16 });
      m.scale.set(104, 46, 104);
      m.position.set(dx, GY + 10, dz);
      City.proxy(dx, dz, 150, 150, 40);
      const [sx, sz] = at(139.7145, 35.6779);
      g = new THREE.LatheGeometry(
        [
          [84, 46],
          [100, 49],
          [140, 47],
          [150, 30],
          [146, 0],
        ].map((a) => new THREE.Vector2(...a)),
        64,
      );
      m = City.solidMesh(g, '#cdc8bd', { side: THREE.DoubleSide, em: '#fff4e0', k: 0.1 });
      m.scale.x = 0.82;
      m.scale.z = 1.1;
      m.position.set(sx, GY, sz);
      g = new THREE.CircleGeometry(84, 48).rotateX(-Math.PI / 2);
      m = City.solidMesh(g, '#3f7a35');
      m.scale.x = 0.82;
      m.scale.z = 1.1;
      m.position.set(sx, GY + 1.5, sz);
      City.proxy(sx, sz, 220, 300, 44);
      const f = Pl.fuji,
        o = new S().grp('fj');
      for (let l = 0; l < 5; l++)
        for (const v of [-10, 10]) {
          const a = f.k(-60, v),
            b = f.k(56, v);
          o.beam(V3(a[0], GY + 34 + l * 19, a[1]), V3(b[0], GY + 34 + l * 19, b[1]), 4.5, '#c9d0d4');
        }
      for (let l = 0; l < 6; l++)
        for (const v of [-10, 10]) {
          const a = f.k(-46 + l * 18, v);
          for (let q = 0; q < 4; q++) o.box(a[0], GY + 33.75 + q * 21.5, a[1], 4, 21.5, 4, f.B, '#c9d0d4');
        }
      St.reg(o.build('#bcd4ff', 0.4, 0.2), { anc: (m) => m.up });
      const q = f.k(38, 0);
      m = City.solidMesh(new THREE.SphereGeometry(16, 40, 28), '#b9c2c8', { gl: 1, em: '#cfe0ff', k: 0.1 });
      m.position.set(q[0], GY + 92, q[1]);
      City.soft(...f.k(0, 0), 130, 30, 116, f.B);
      City.proxy(q[0], q[1], 24, 24, 26, f.B, GY + 79);
    }
    /* container port: ship-to-shore cranes along the quays, stacks behind them */
    const box5 = ['#b5432f', '#2f5d8a', '#3f7d57', '#c98a2e', '#8a8f93', '#d8d4c8', '#7a2f3c'];
    {
      const o = new S(),
        R = RNG(9);
      Pl.cr.forEach((q, i) => {
        const { x, z, nx, nz, ang } = q,
          C = Math.cos(ang),
          Q = Math.sin(ang),
          P = (u, y, v) => V3(x + C * u + nx * v, y, z + Q * u + nz * v),
          c = ['#d8472e', '#e9e4d8', '#2f6fa8'][i % 3],
          bx = (u, y, v, w, h, d, col) => {
            const p = P(u, y, v);
            o.box(p.x, p.y, p.z, w, h, d, ang, col);
          };
        o.grp('k' + i);
        for (const u of [-9, 9]) {
          for (const v of [0, 26]) {
            o.beam(P(u, GY, v), P(u, 24, v), 1.7, c);
            o.beam(P(u, 24, v), P(u, 48, v), 1.5, c);
            bx(u, GY + 0.7, v, 5, 1.5, 1.4, '#2c2e30');
          }
          o.beam(P(u, 15, 0), P(u, 15, 26), 1.3, c);
          o.beam(P(u, 16, 0), P(u, 45, 26), 0.7, c);
          for (let k = 0; k < 6; k++) o.beam(P(u * 0.42, 47.5, -54 + k * 18), P(u * 0.42, 47.5, -36 + k * 18), 1.7, c);
          o.beam(P(u, 47, 0), P(u * 0.42, 47, 0), 1.2, c);
          o.beam(P(u, 47, 26), P(u * 0.42, 47, 26), 1.2, c);
          o.beam(P(u * 0.9, 48, 0), P(0, 76, 2), 1.1, c);
          o.beam(P(u * 0.9, 48, 26), P(0, 76, 2), 0.7, c);
        }
        for (const v of [0, 26]) {
          o.beam(P(-9, 24, v), P(9, 24, v), 1.4, c);
          o.beam(P(-9, 15, v), P(9, 15, v), 1.1, c);
        }
        for (let k = 0; k < 13; k++) {
          const v = -52 + k * 8.2;
          if (v > 46) break;
          o.beam(P(-3.8, 47.6, v), P(3.8, 47.6, v), 0.5, c);
        }
        for (const v of [-50, -26, 42])
          for (const u of [-2.4, 2.4]) o.beam(P(u * 0.3, 75.6, 2), P(u, 48.4, v), 0.34, '#50555a');
        bx(0, 52, 33, 8, 6, 13, '#dfe2e2');
        bx(0, 49.5, -14 + ((i * 7) % 5) * 5, 6, 1.6, 5, '#3a3f44');
        {
          const v = -14 + ((i * 7) % 5) * 5,
            y = 16 + ((i * 13) % 18);
          for (const u of [-2.6, 2.6])
            for (const e of [-1, 1]) o.beam(P(u, 48.6, v + e), P(u, y + 3.4, v + e), 0.09, '#2a2c2e');
          bx(0, y + 3, v, 12.2, 0.6, 2.4, '#d9b32a');
          if (i % 2) bx(0, y + 1.3, v, 12.2, 2.6, 2.44, box5[i % 7]);
          bx(3.2, 45, v + 5, 2.2, 2.6, 2.6, '#26343c');
        }
        const t = P(0, 76, 2);
        LT(t.x, 77, t.z, '#ff2a14', 3, 1.4, 1, i * 0.1);
        for (const v of [-52, 20]) {
          const p = P(0, 45, v);
          LT(p.x, 45, p.z, '#fff3d8', 9, 1.5);
        }
        City.soft(P(0, 0, 13).x, P(0, 0, 13).z, 22, 30, 50, ang);
        City.soft(P(0, 0, -6).x, P(0, 0, -6).z, 8, 100, 8, ang, 44);
        for (let a = 0; a < 4; a++)
          for (let b = 0; b < 4; b++) {
            const u = -39 + a * 26 + (hashI(i, a) - 0.5) * 1.2,
              v = 44 + b * 13.5,
              p = P(u, 0, v);
            if (City.cls(p.x, p.z) < 1) continue;
            o.grp('b' + i + '_' + a + b);
            const h = (R() * 5) | 0;
            for (let e = 0; e < h; e++)
              for (let w = 0; w < 3; w++) {
                if (e === h - 1 && R() < 0.3) continue;
                if (R() < 0.35)
                  for (const s of [-1, 1])
                    bx(u + s * 3.05, GY + 1.3 + e * 2.6, v + (w - 1) * 2.6, 5.98, 2.59, 2.44, box5[(R() * 7) | 0]);
                else bx(u, GY + 1.3 + e * 2.6, v + (w - 1) * 2.6, 12.19, 2.59, 2.44, box5[(R() * 7) | 0]);
              }
            if (h) City.soft(p.x, p.z, 12.2, 7.7, h * 2.6, ang);
          }
        o.grp('t' + i);
        {
          const v = 33,
            u = -20 + R() * 40;
          bx(u, GY + 2, v, 2.4, 2.8, 2.4, '#e8e4da');
          bx(u - 7.6, GY + 1.2, v, 12.4, 0.4, 2.4, '#3a3f44');
          bx(u - 7.6, GY + 2.7, v, 12.19, 2.59, 2.44, box5[(R() * 7) | 0]);
        }
      });
      St.reg(o.build('#ffe9c0', 0, 0.04), (g) => (g[0] === 'k' ? { towers: [{ k: 0.7 }] } : { kind: 'box' }));
    }
    /* ships: a plated hull that floods, and everything on deck as separate pieces */
    {
      const HM = [],
        HC = [],
        DC = [],
        R = RNG(21),
        o = new S(),
        SH = [],
        hull = ['#7a2620', '#1d3550', '#2b2f33', '#30536b', '#5a2b1c', '#224a3c'];
      const ship = (x, z, a, L, k, v, wake = 0) => {
        const c = Math.cos(a),
          s = Math.sin(a),
          id = SH.length;
        for (const t of [-0.5, -0.25, 0, 0.25, 0.5])
          for (const e of [-0.1, 0.1])
            if (City.cls(x + c * L * t - s * L * e, z + s * L * t + c * L * e) !== 0) return 0;
        if (SH.some((q) => Math.hypot(q.x - x, q.z - z) < (q.len + L) * 0.55)) return 0;
        const cruise = k === 3,
          small = L < 70,
          W = L * (cruise ? 0.14 : small ? 0.24 : 0.152),
          h = small ? L * 0.055 + 1 : L * 0.052,
          b = (u, y, w, l, hh, d, q) => o.box(x + c * u - s * w, y, z + s * u + c * w, l, hh, d, a, q),
          bm = (u0, y0, w0, u1, y1, w1, t, q) =>
            o.beam(
              V3(x + c * u0 - s * w0, y0, z + s * u0 + c * w0),
              V3(x + c * u1 - s * w1, y1, z + s * u1 + c * w1),
              t,
              q,
            ),
          hc = cruise ? '#eceae4' : hull[(id * 5 + k) % 6],
          rd2 = '#7a2a22',
          gr = '#b9bcbc',
          wh = '#ece9e1';
        o.grp('s' + id);
        const n0 = o.m.length;
        const HH = h + 2.4,
          hm = new THREE.Matrix4().set(c * L, 0, -s * W, x, 0, HH, 0, h - HH / 2, s * L, 0, c * W, z, 0, 0, 0, 1);
        HM.push(hm);
        HC.push(hc);
        DC.push(cruise ? '#a98a62' : small ? '#8f8a80' : '#6f4436');
        void rd2;
        const nh = 0;
        /* rails */ if (!cruise)
          for (let i = 2; i < 12; i++)
            for (const e of [-1, 1]) {
              b((i / 16 - 0.47) * L, h + 0.95, e * W * 0.485, L / 16, 0.09, 0.09, wh);
              b((i / 16 - 0.44) * L, h + 0.5, e * W * 0.485, 0.1, 0.9, 0.1, wh);
            }
        const dkh = 2.9;
        let top = h;
        if (cruise) {
          const n = Math.max(4, Math.round(L * 0.032));
          for (let d = 0; d < n; d++) {
            const f = 0.86 - d * 0.035,
              u0 = -L * 0.03 - d * L * 0.006;
            b(u0, h + 1.45 + d * dkh, 0, L * f, dkh * 0.62, W * 0.93, wh);
            b(u0, h + 2.7 + d * dkh, 0, L * f * 0.99, dkh * 0.42, W * 0.9, '#2b3b47');
            for (let i = 0; i < 8; i++)
              for (const e of [-1, 1])
                b(u0 + ((i - 3.5) * L * f) / 8, h + 2.2 + d * dkh, e * W * 0.475, (L * f) / 8 - 0.3, 0.9, 0.25, wh);
          }
          top = h + n * dkh;
          b(-L * 0.22, top + 5, 0, L * 0.07, 10, W * 0.4, '#1d3d78');
          b(-L * 0.22, top + 10.6, 0, L * 0.05, 1.2, W * 0.32, '#22262a');
          b(L * 0.3, top + 2, 0, L * 0.05, 3.4, W * 0.96, '#26343c');
          b(L * 0.02, top + 0.4, 0, L * 0.1, 0.5, W * 0.35, '#3f9ab8');
          for (let i = 0; i < 9; i++)
            for (const e of [-1, 1])
              b((i - 4.5) * L * 0.07, h + 4.4, e * (W * 0.5 + 1.1), L * 0.045, 2.3, 2.4, '#e8762a');
          bm(L * 0.27, top + 3, 0, L * 0.27, top + 16, 0, 0.5, wh);
        } else if (small) {
          b(-L * 0.1, h + 1.6, 0, L * 0.44, 3.2, W * 0.7, k === 5 ? '#8a3a24' : wh);
          b(-L * 0.1, h + 3.4, 0, L * 0.48, 0.4, W * 0.8, k === 5 ? '#3a2a20' : '#c9ccce');
          if (k === 5)
            for (let i = 0; i < 8; i++)
              for (const e of [-1, 1])
                b((-0.1 + (i / 7 - 0.5) * 0.4) * L, h + 1.8, e * W * 0.36, 0.5, 0.8, 0.3, '#ff9a4a');
          else {
            b(L * 0.02, h + 4.8, 0, L * 0.14, 2.5, W * 0.5, wh);
            b(L * 0.05, h + 5.1, 0, L * 0.13, 1, W * 0.52, '#22303a');
            b(-L * 0.2, h + 5, 0, 2, 3, 2, '#c4532f');
          }
          bm(0, h + 5, 0, 0, h + 11, 0, 0.18, '#50555a');
          for (let i = 0; i < 6; i++)
            for (const e of [-1, 1]) b((i - 2.9) * L * 0.11, h * 0.66, e * W * 0.5, 1.1, 1.1, 0.7, '#1a1b1d');
        } else {
          const st = -L * 0.37,
            sw = W * 0.86,
            n = Math.round(L * 0.028) + 1;
          for (let d = 0; d < n; d++) {
            b(st, h + 1.45 + d * dkh, 0, L * 0.085, dkh * 0.7, sw * (1 - d * 0.02), wh);
            b(st + 0.3, h + 2.75 + d * dkh, 0, L * 0.084, dkh * 0.32, sw * 0.985 * (1 - d * 0.02), '#3a4a55');
          }
          top = h + n * dkh;
          b(st + L * 0.01, top + 1.6, 0, L * 0.05, 3, W * 1.02, wh);
          b(st + L * 0.012, top + 1.9, 0, L * 0.052, 1.3, W * 1.0, '#1c2a33');
          b(st - L * 0.055, h + (top - h) * 0.55, 0, L * 0.036, (top - h) * 1.1, W * 0.3, '#c4532f');
          b(st - L * 0.055, h + (top - h) * 1.12, 0, L * 0.034, 1.6, W * 0.28, '#1d1f21');
          bm(st + L * 0.01, top + 3, 0, st + L * 0.01, top + 13, 0, 0.45, wh);
          bm(st + L * 0.01, top + 9, -3, st + L * 0.01, top + 9, 3, 0.35, wh);
          b(st + L * 0.01, top + 4.2, 3, 0.5, 1, 3, wh);
          for (const e of [-1, 1]) {
            b(st, h + 7, e * (W * 0.46 + 0.9), 7.5, 2.4, 2.6, '#e8762a');
            bm(L * 0.42, h + 1, e * W * 0.1, L * 0.42, h + 4, e * W * 0.1, 1, gr);
          }
          bm(L * 0.4, h, 0, L * 0.4, h + 15, 0, 0.5, wh);
          if (k === 0) {
            /* container bays */ const nb = Math.floor((L * 0.68) / 13.2),
              nw = Math.max(4, Math.floor((W * 0.95) / 2.5));
            for (let i = 0; i < nb; i++) {
              const u = -L * 0.31 + 6.8 + i * 13.2,
                H2 = 2 + ((R() * 4) | 0),
                t = u / L + 0.5,
                ww = Math.min(1, Math.pow(Math.max(0, (1 - t) * 4.2), 0.62) + 0.1),
                nn = Math.floor(nw * ww);
              b(u, h + 0.75, 0, 12.8, 1.1, nn * 2.5, '#5a5f63');
              for (let e = 0; e < nn; e += 1)
                for (let q = 0; q < H2; q++) {
                  if (q === H2 - 1 && R() < 0.4) continue;
                  b(u, h + 2.7 + q * 2.6, (e - (nn - 1) / 2) * 2.5, 12.19, 2.59, 2.44, box5[(R() * 7) | 0]);
                }
              for (const e of [-1, 1]) bm(u + 6.6, h, e * nn * 1.25, u + 6.6, h + 7, e * nn * 1.25, 0.4, gr);
            }
          } else if (k === 1) {
            /* bulk carrier: hatches and deck cranes */ for (let i = 0; i < 6; i++) {
              const u = -L * 0.26 + i * L * 0.115;
              b(u, h + 1.3, 0, L * 0.082, 2, W * 0.62, '#8a4a34');
              b(u, h + 2.5, 0, L * 0.084, 0.5, W * 0.64, '#9a5a3a');
              if (i < 5) {
                const q = u + L * 0.0575;
                bm(q, h, 0, q, h + 15, 0, 2.2, '#d9b32a');
                b(q, h + 15.6, 0, 4, 3.4, 4, '#d9b32a');
                bm(q, h + 16, 0, q - L * 0.09 * (i % 2 ? 1 : -1), h + 22, W * 0.1, 1.1, '#d9b32a');
              }
            }
          } else {
            /* tanker: pipes, manifold, catwalk */ for (const e of [-3, -1.6, 0, 1.6, 3])
              bm(
                -L * 0.3,
                h + 1.8,
                e,
                L * 0.38,
                h + 1.8,
                e,
                0.6,
                ['#c9ccce', '#b85a3a', '#8a8f93'][Math.abs(e | 0) % 3],
              );
            for (let i = 0; i < 9; i++) {
              b(-L * 0.28 + i * L * 0.075, h + 1, 0, 0.8, 2, 9, gr);
              b(-L * 0.27 + i * L * 0.075, h + 1, W * 0.3 * (i % 2 ? 1 : -1), 3, 1.4, 3, '#b85a3a');
            }
            for (let i = 0; i < 5; i++) b((i - 2) * 2.4, h + 2.4, 0, 0.7, 1, W * 0.9, '#c9ccce');
            for (const e of [-1, 1]) bm(4, h, e * W * 0.3, 4, h + 11, e * W * 0.3, 0.9, gr);
          }
        }
        for (let i = n0 + 0; i < o.m.length; i++);
        SH.push({ x, z, ang: a, len: L, nh, k, W, h });
        if (Pl.ships.length < 14) Pl.ships.push(V4(x, z, a, v > 0 ? L : 0));
        LT(x - c * L * 0.36, top + 4, z - s * L * 0.36, '#fff2d0', 3, 1.4);
        LT(x + c * L * 0.4, h + 6, z + s * L * 0.4, '#fff2d0', 2, 1);
        if (cruise)
          for (let i = 0; i < 9; i++)
            for (const e of [-1, 1])
              LT(
                x + c * (i - 4) * L * 0.09 - s * e * W * 0.5,
                h + 8,
                z + s * (i - 4) * L * 0.09 + c * e * W * 0.5,
                '#ffe0a0',
                4,
                2.2,
              );
        City.proxy(x, z, L * 0.94, W * 0.92, h + 0.4, a, 0);
        City.soft(x, z, L * 0.9, W * 0.9, top - h, a, h);
        return 1;
      };
      Pl.shipAt = [];
      for (const [x, z, a, L, v, k] of [
        [2600, -300, 1.1, 120, 1, 1],
        [1500, 2400, 1.35, 210, 1, 3],
        [6200, 3900, 2.6, 260, 1, 0],
        [7600, 7600, 0.4, 300, 1, 0],
        [5200, 6400, 2.2, 180, 1, 2],
        [9400, 5200, -0.5, 230, 0, 2],
        [10800, 8600, 0.9, 280, 1, 0],
        [8200, 11600, 2.9, 240, 1, 1],
        [12600, 3600, 0.2, 200, 0, 2],
        [-200, -650, 1.9, 46, 1, 5],
        [650, 900, 1.4, 60, 1, 5],
        [3800, 8300, 2.4, 150, 1, 1],
        [11800, 12400, -0.8, 310, 1, 0],
        [6800, 900, 1.2, 90, 1, 1],
      ])
        ship(x, z, a, L, k, v);
      /* moored under the cranes */ Pl.cr.forEach((q, i) => {
        if (i % 2 === 0) {
          const L = 190 + ((i * 37) % 80);
          ship(q.x - q.nx * (L * 0.076 + 6.5), q.z - q.nz * (L * 0.076 + 6.5), q.ang + (i % 4 ? Math.PI : 0), L, 0, 0);
        }
      });
      /* and in the basins */ So.dock.forEach((q, i) => {
        const tx = -q.nz,
          tz = q.nx;
        for (const [f, sg] of [
          [0.24, 1],
          [0.62, -1],
        ]) {
          const L = Math.min(150 + ((i * 53 + f * 100) % 90), q.L * 0.42),
            e = sg * (q.w / 2 - L * 0.076 - 5);
          ship(q.x + q.nx * q.L * f + tx * e, q.z + q.nz * q.L * f + tz * e, Math.atan2(q.nz, q.nx) + (sg > 0 ? Math.PI : 0), L, [0, 1, 2][(i + (sg > 0)) % 3], 0);
        }
      });
      for (let i = 0; i < 150 && SH.length < 58; i++) {
        const u = R(),
          x = -1500 + R() * 13500,
          z = -1500 + R() * 13500,
          k = u < 0.24 ? 5 : u < 0.44 ? 4 : u < 0.62 ? 0 : u < 0.78 ? 1 : u < 0.92 ? 2 : 3;
        ship(x, z, R() * TAU, k > 3 ? 26 + R() * 34 : k === 3 ? 190 + R() * 70 : 110 + R() * 170, k, R() < 0.6 ? 1 : 0);
      }
      Pl.SH = SH;
      const Hs = hullG(),
        h0 = City.copies(Hs[0], HM, HC, { d: { DECK: 2 } }),
        h1 = City.copies(Hs[1], HM, DC),
        h2 = City.copies(
          Hs[2],
          HM,
          HM.map(() => '#7a2a22'),
        );
      St.reg(o.build('#ffe9c0', 0, 0.05, { DECK: 1 }), (g) => {
        const n = +g.slice(1),
          q = SH[n];
        return {
          kind: 'ship',
          ang: q.ang,
          len: q.len,
          dk: q.h - 1,
          ex: [
            [h0, n],
            [h1, n],
            [h2, n],
          ],
        };
      });
      /* a sinking hull stops holding things up */ const gone = [];
      St.unprox = (s) => {
        const r = City.px;
        for (let i = 0; i < r.n; i++) {
          const o = i * 4;
          if (Math.abs(r.A[o] - s.x) < 8 && Math.abs(r.A[o + 1] - s.z) < 8 && r.A[o + 2] > 1) {
            gone.push([o, r.A[o + 2]]);
            r.A[o + 2] = 0;
          }
        }
        City.forget(s.x, s.z, s.len);
        for (const b of Wr.B) if (b.on && Math.hypot(b.p.x - s.x, b.p.z - s.z) < s.len * 0.6) b.rest = 0;
      };
      St.reprox = () => {
        for (const [o, w] of gone) {
          City.px.A[o + 2] = w;
          City.forget(City.px.A[o], City.px.A[o + 1], 320);
        }
        gone.length = 0;
      };
    }
    /* aviation lights on tall roofs */
    for (const g of City.grid.flat()) {
      if (!g) continue;
      for (let k = 0; k < g.n; k++) {
        const o = k * 4,
          h = g.B[o] + g.Y[k];
        if (g.B[o] + g.Y[k] < 110) break;
        if (g.A[o + 2] < 5 || g.B[o + 3] > 6.5 || City.top(g.A[o], g.A[o + 1]) > h + 14) continue;
        const w = g.A[o + 2] / 2 - 0.6,
          d = g.A[o + 3] / 2 - 0.6,
          c = Math.cos(g.B[o + 1]),
          s = Math.sin(g.B[o + 1]),
          ph = hashI(g.A[o], g.A[o + 1]);
        for (const [u, v] of [
          [-w, -d],
          [w, d],
        ])
          LT(g.A[o] + c * u - s * v, h + 1.5, g.A[o + 1] + s * u + c * v, '#ff2012', h > 150 ? 4.2 : 3.2, 1.7, 1, ph);
      }
    }
    airport();
    mountains();
    lights();
  };
  /* the runways of the airport that is active: apt.js puts them here */
  Pl.RW = [];
  Pl.onRunway = (x, z) => {
    for (const r of Pl.RW) {
      const dx = x - r.cx,
        dz = z - r.cz,
        s = dx * r.ux + dz * r.uz,
        t = -dx * r.uz + dz * r.ux;
      if (Math.abs(s) < r.L / 2 + 60 && Math.abs(t) < r.W / 2 + 3) return { r, s, t };
    }
    return null;
  };
  /* the fields themselves are in apt.js, hnd.js, lax.js, yyz.js */
  const airport = () => Ax.build(LT);
  /* facade boxes go through the building shader, so they are added before City.build */
  Pl.terminals = () => Ax.before();
  /* ================= Fuji and the western ranges ================= */
  const mountains = () => {
    const vs =
      VCOM +
      `attribute float aH;varying float vH2;void main(){vP=position;vN=normal;vH2=aH;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
    const fs =
      VCOM +
      `varying float vH2;void main(){vec3 n=normalize(vN);float k=fb(vP.xz*.0011);vec3 a=mix(vec3(.05,.07,.035),vec3(.11,.095,.075),smoothstep(700.,2200.,vH2+k*500.));a=mix(a,vec3(.78,.8,.84),smoothstep(2150.,2600.,vH2+(k-.5)*1500.+n.y*160.));vec3 c=a/PI*(uSunC*max(dot(n,uSun),0.)+uAmb*.8+uSide*.6);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
    const P = [],
      H = [],
      I = [];
    const drop = (d) => ((d * d) / 12742e3) * 0.86;
    const rid = (x, z) => {
      let s = 0,
        a = 0.5,
        f = 1 / 9000;
      for (let k = 0; k < 5; k++) {
        const n = (() => {
          const X = x * f + k * 17,
            Z = z * f + k * 31,
            i = Math.floor(X),
            j = Math.floor(Z),
            u = ss(0, 1, X - i),
            v = ss(0, 1, Z - j);
          return mix(mix(hashI(i, j, k), hashI(i + 1, j, k), u), mix(hashI(i, j + 1, k), hashI(i + 1, j + 1, k), u), v);
        })();
        s += a * (1 - Math.abs(n * 2 - 1));
        a *= 0.5;
        f *= 2.03;
      }
      return s;
    };
    const grid = (x0, z0, x1, z1, n, m, hf) => {
      const b = P.length / 3;
      for (let j = 0; j <= m; j++)
        for (let i = 0; i <= n; i++) {
          const x = mix(x0, x1, i / n),
            z = mix(z0, z1, j / m),
            h = hf(x, z);
          P.push(x, h - drop(Math.hypot(x, z)), z);
          H.push(h);
        }
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const o = b + j * (n + 1) + i;
          I.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2);
        }
    };
    grid(-82000, -62000, -38000, 46000, 130, 260, (x, z) => {
      const e = ss(-38000, -52000, x),
        t = ss(46000, 30000, z);
      return (
        e * t * (rid(x, z) * 2350 - 520 + 500 * ss(-15000, -45000, z) * ss(-50000, -75000, x)) * ss(9000, 27000, Math.hypot(x - Vs.F[0], z - Vs.F[1])) + (e < 0.001 ? -60 : 0)
      );
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, G.mat(vs, fs, { side: THREE.DoubleSide }));
    m.frustumCulled = !1;
    City.group.add(m);
    Vs.fuji();
  };
  /* ================= light points: drawn after the scene, tested against its depth ================= */
  const lights = () => {
    const n = Pl.lights.length,
      p = new Float32Array(n * 3),
      c = new Float32Array(n * 3),
      q = new Float32Array(n * 4);
    Pl.lights.forEach((l, i) => {
      p.set(l.slice(0, 3), i * 3);
      const k = COL(l[3]);
      c.set([k.r, k.g, k.b], i * 3);
      q.set([l[4], l[5], l[6], l[7]], i * 4);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(c, 3));
    g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
    const m = G.mat(
      `attribute vec3 aC;attribute vec4 aQ;varying vec3 vC;varying float vG;uniform sampler2D tD,tC;uniform float uPx,uCov;uniform vec2 uNF;
   void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float d=length(v.xyz),i=aQ.x,k=aQ.z;vec3 c=aC;if(uWx.y>0.&&position.y<700.)i*=pwr(position.xz);
    vG=0.;
    /* the lamps of the aircraft: 12 a landing light, 13 a beacon, 14 a strobe */if(k>11.5){vG=1.;if(k>13.5)i*=step(.94,fract(uT*.7));else if(k>12.5){float f=fract(uT*.95)-.12;i*=.03+exp(-f*f*260.);}}
    else if(k>.5&&k<1.5)i*=mix(.12,1.,smoothstep(-.2,.5,sin(uT*2.1+aQ.w*6.283)))*smoothstep(.3,.75,uNt);
    else if(k>1.5&&k<2.5)i*=step(.94,fract(uT*.7+aQ.w));
    else if(k>2.5&&k<3.5){float a=atan(uCam.y-position.y,length(uCam.xz-position.xz))*57.29578;c=a>aQ.w?vec3(1.):vec3(1.,.04,.02);}
    else if(k>10.5){i*=smoothstep(.3,.75,uNt);c=.5+.5*cos(6.2832*(aQ.w-uT*.045+vec3(0.,.33,.67)));}
    else if(k>9.5)i*=smoothstep(.5,.8,uNt)*step(.9,fract(uT*1.7+aQ.w*7.3));
    else if(k>8.5)i*=smoothstep(.3,.75,uNt);
    else if(k>3.5&&k<4.5){float f=fract(uT*2.+aQ.w);i*=smoothstep(.9,1.,f);}
    /* lamps with a direction: another colour from behind, or none */
    else if(k>4.5){float f=dot(normalize(uCam.xz-position.xz),vec2(cos(aQ.w),sin(aQ.w)));if(k>7.5)i*=smoothstep(-.02,.2,f);else if(f<0.)c=k<5.5?vec3(1.,.03,.015):k<6.5?vec3(1.,.87,.62):vec3(1.);}
    vec2 uv=gl_Position.xy/gl_Position.w*.5+.5;float z=texture2D(tD,uv).r;float lz=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));float vis=lz>-v.z-max(2.,d*.004)-min(90.,d*d/uPx*3./max(abs(uCam.y-position.y),4.))*step(position.y,9.)?1.:0.;
    float s=aQ.y*uPx/d*2.4;float day=mix(.35,1.,smoothstep(0.,.6,uNt));float e=1.;if(s<1.7){e=s*s/2.89;s=1.7;}e=max(e,.012*smoothstep(26000.,2000.,d));vec3 T=exp(-d*4.4e-6*uHaze*exp(-max(uCam.y,0.)/2400.)*vec3(1.,1.2,1.6));
    vC=c*i*e*T*day*vis*.9;/* clouds between the lamp and the eye */if(uCov>.6)vC*=pow(textureLod(tC,clamp(uv,.001,.999),0.).a,1.4);gl_PointSize=min(s,90.);if(vis<.5||v.z>0.||dot(vC,vec3(1.))<1e-4)gl_Position=vec4(2.,2.,2.,1.);}`,
      `varying vec3 vC;varying float vG;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p),f;if(vG>.5){/* a small hot filament, a soft glare round it, four faint rays */float e=max(0.,1.-r);f=exp(-r*130.)+(.011*exp(-r*7.)+.014*(exp(-abs(p.x)*70.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*70.)*exp(-abs(p.x)*4.)))*e*e;}else f=(exp(-r*7.)+.12*exp(-r*2.))*step(r,1.);gl_FragColor=vec4(vC*f,1.);}`,
      { tr: !0, dw: !1, u: { tC: Fx.U.tC, tD: { value: null }, uPx: { value: 900 }, uNF: { value: new THREE.Vector2(1, 1e5) } } },
    );
    m.blending = THREE.CustomBlending;
    m.blendSrc = m.blendDst = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    m.depthTest = !1;
    const o = new THREE.Points(g, m);
    o.frustumCulled = !1;
    Pl.points = o;
    Pl.lpos = p;
    Pl.lcol = c;
    Pl.lq = q;
  };
  const M4 = new THREE.Matrix4(),
    posOn = (l, s) => {
      s = ((s % l.L) + l.L) % l.L;
      let a = 0,
        b = l.cum.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        l.cum[m] > s ? (b = m) : (a = m);
      }
      const f = (s - l.cum[a]) / (l.cum[b] - l.cum[a] || 1);
      return [
        mix(l.p[a][0], l.p[b][0], f),
        mix(l.p[a][1], l.p[b][1], f),
        l.p[b][0] - l.p[a][0],
        l.p[b][1] - l.p[a][1],
        l.ys ? mix(l.ys[a], l.ys[b], f) + 2.3 : l.y,
      ];
    };
  const tcar = (t, q) => (((t.s - q * 20 * Math.sign(t.v)) % t.l.L) + t.l.L) % t.l.L;
  /* a car whose track has gone leaves the rails and falls as a body of its own */
  const jump = (t, q, v, p) => {
    (t.off ??= new Set()).add(q);
    t.stop = 1;
    const P = posOn(t.l, tcar(t, q)),
      l = Math.hypot(P[2], P[3]) || 1,
      k = Math.sign(t.v) * Math.min(Math.abs(t.v), t.cv ?? 1e9),
      nr = p ? Math.exp(-Math.hypot(P[0] - p.x, P[1] - p.z) / 16) : 0;
    const b = St.loose(
      [
        [Pl.trainMesh, t.i0 + q],
        [Pl.stripe, t.i0 + q],
      ],
      V3((P[2] / l) * k, 0, (P[3] / l) * k).addScaledVector(v || V3(), nr * 0.3),
      V3(
        (Math.random() - 0.5) * 0.8 + nr * 2 * (Math.random() - 0.5),
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.8,
      ),
    );
    b.nc = 0.3;
  };
  Pl.derail = (l, s0, s1, v, p) => {
    (l.cut ??= []).push([s0, s1]);
    for (const t of Pl.trains) {
      if (t.l !== l) continue;
      for (let q = 0; q < t.n; q++) {
        const s = tcar(t, q);
        if (!t.off?.has(q) && s > s0 - 7 && s < s1 + 7) jump(t, q, v, p);
      }
    }
  };
  Pl.rerail = () => {
    for (const t of Pl.trains) {
      t.off = null;
      t.stop = 0;
      t.cv = undefined;
      t.l.cut = null;
    }
  };
  Pl.step = (dt) => {
    if (!Pl.trainMesh) return;
    for (const t of Pl.trains) {
      let k = 1;
      if (t.l.cut) {
        t.cv = Math.max(0, (t.cv ?? Math.abs(t.v)) - dt * 3.4);
        k = t.cv / Math.abs(t.v);
      }
      t.s += t.v * dt * k;
      for (let q = 0; q < t.n; q++) {
        if (t.off?.has(q)) continue;
        if (t.l.cut && k > 0) {
          const s = tcar(t, q);
          if (t.l.cut.some((c) => s > c[0] && s < c[1])) {
            jump(t, q);
            continue;
          }
        }
        const p = posOn(t.l, t.s - q * 20 * Math.sign(t.v)),
          l = Math.hypot(p[2], p[3]) || 1,
          c = p[2] / l,
          s = p[3] / l,
          x = p[0] - s * t.o,
          z = p[1] + c * t.o;
        M4.set(19.3 * c, 0, -2.9 * s, x, 0, 3.5, 0, p[4], 19.3 * s, 0, 2.9 * c, z, 0, 0, 0, 1);
        Pl.trainMesh.setMatrixAt(t.i0 + q, M4);
        M4.set(19.2 * c, 0, -3 * s, x, 0, 0.7, 0, p[4] - 0.7, 19.2 * s, 0, 3 * c, z, 0, 0, 0, 1);
        Pl.stripe.setMatrixAt(t.i0 + q, M4);
      }
    }
    Pl.trainMesh.instanceMatrix.needsUpdate = Pl.stripe.instanceMatrix.needsUpdate = !0;
  };
}
