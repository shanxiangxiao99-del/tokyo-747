/* The landing gear of the 747: one nose leg, two wing legs, two body legs, their doors and the bays they fold into.
   Written as it stands with the legs down, struts drawn out and bogies level; a rig moves every link from there. All in aircraft axes. */
const Gr = { on: 1, t: [0, 0, 0, 0, 0], c: [0.4, 0.4, 0.4, 0.4, 0.4], st: 0 };
{
  const { sub, add, mul, crs, len, nrm, lp } = Hd.v,
    AX = -5.68 /* axle, strut fully out */,
    WR = 0.6225,
    A30 = Math.PI / 6,
    /* all of it was drawn for a hull that hung lower: the whole gear, bays and doors stand this much higher in the aircraft */
    DY = (Gr.DY = 0.55);
  /* where each leg turns, its axis, how far, how far the bogie tilts in the air */
  const LEG = [
    { T: [0, -2.72, -25.2], n: [1, 0, 0], a: 1.78, tilt: 0 },
    { T: [-1.9, -2.2, 3.35], n: [1, 0, 0], a: 1.55, tilt: 0.12 },
    { T: [1.9, -2.2, 3.35], n: [1, 0, 0], a: 1.55, tilt: 0.12 },
    { T: [-5.5, -1.75, -0.1], n: [Math.sin(A30), 0, Math.cos(A30)], a: 1.52, tilt: 0.92 },
    { T: [5.5, -1.75, -0.1], n: [Math.sin(A30), 0, -Math.cos(A30)], a: 1.52, tilt: 0.92 },
  ];
  Gr.LEG = LEG;
  /* ---------- the belly: hull and wing fairing in one skin ---------- */
  const yc = (s) => (Jet.lib.cub(Jet.lib.TM, s) + Jet.lib.cub(Jet.lib.TB, s)) / 2;
  const fair = (z) => ss(-14, -8.6, z) * (1 - ss(7.4, 14, z));
  Gr.belly = (z, th) => {
    const s = clamp(z + 33, 0.02, 70.2),
      p = Jet.sect(s, th),
      f = fair(z);
    if (f <= 0) return p;
    const c = yc(s),
      x = p[0],
      y = p[1] - c,
      r = Math.hypot(x, y),
      sn = Math.abs(x) / r,
      cs = Math.abs(y) / r,
      rb = Math.pow(Math.pow(sn / 3.66, 3.6) + Math.pow(cs / 3.8, 3.6), -1 / 3.6),
      k = f * ss(-0.35, -1.7, p[1]);
    const q = 1 + (Math.max(0, rb - r) * k) / r;
    return [x * q, c + y * q];
  };
  /* in the measure of the gear */
  const belly = (z, th) => {
    const p = Gr.belly(z, th);
    return [p[0], p[1] - DY];
  };
  /* the same places are asked for again and again while the aircraft is built: each is searched for once */
  const TH = new Map();
  let nTH = 0;
  const thOf = (x, z) => {
    let M = TH.get(z);
    if (!M) TH.set(z, (M = new Map()));
    let a = M.get(x);
    if (a === undefined) {
      a = thAt(x, z);
      if (++nTH > 50000) {
        TH.clear();
        nTH = 0;
      } else M.set(x, a);
    }
    return a;
  };
  const thAt = (x, z) => {
    let a = Math.PI,
      b = Math.PI / 2 + 0.25;
    for (let i = 0; i < 22; i++) {
      const m = (a + b) / 2;
      belly(z, m)[0] < x ? (a = m) : (b = m);
    }
    return (a + b) / 2;
  };
  const under = (x, z) => belly(z, thOf(Math.abs(x), z))[1];
  Gr.under = (x, z) => under(x, z) + DY;
  /* wing skin, up or down, at a place */
  const wskA = (x, z, up) => {
    const { lin, wy, wt, foil } = Jet.lib,
      c = lin(Math.max(2.4, x), 2),
      u = clamp((z - lin(Math.max(2.4, x), 1)) / c, 0.001, 1);
    return (
      wy(x) +
      foil(u, wt(x)) * c * (up ? 1 : -0.82) +
      Math.sin(u * Math.PI) * c * 0.012 -
      (u - 0.25) * c * Math.tan(mix(2.5, -1.5, x / 32) * DEG)
    );
  };
  const wsk = (x, z, up) => wskA(x, z, up) - DY;
  /* the openings, for the paint of hull, fairing and wing. vDp: place in aircraft axes */
  Gr.cut = `{vec3 gq=vec3(abs(vDp.x),vDp.y-.55,vDp.z);if(gq.y<-1.05){
 if(gq.x<.74&&gq.z>-28.9&&gq.z<-24.5)discard;
 if(gq.z>-3.06&&gq.z<4.02){
  if(gq.x>.42&&gq.x<2.76&&gq.z>-.98&&gq.z<3.92&&gq.y<-3.)discard;
  if(gq.x>.42&&gq.z<-1.08&&gq.y<-2.44+.12*step(3.3,gq.x)&&gq.x<3.75)discard;
#ifdef WNG
  if(gq.y<-1.2&&pow(gq.x/3.6,3.6)+pow(abs(gq.y+.475)/3.75,3.6)<1.)discard;float e=gq.x/3.25,k=(gq.y+.475)/3.38;if(e*e+k*k<.97||(gq.x<3.62&&gq.y<-1.75&&gq.z<-1.08))discard;
  vec2 w=gq.xz-vec2(5.5,-.1);float al=dot(w,vec2(-.866,-.5)),pe=dot(w,vec2(-.5,.866));if(gq.y<-1.75+(gq.x-5.5)*.1&&al>-.6&&al<2.32&&abs(pe)<.46)discard;
#endif
 }}}
`;
  /* ---------- wheels ---------- */
  const wheel = (h, c, W, dir, lo) => {
    /* dir: +1 the brake sits towards -x */
    const b0 = h.b,
      w = 0.215,
      N = lo === 2 ? 20 : lo ? 14 : lo === 0 ? 60 : 48;
    h.b = W;
    /* tyre: side walls smooth, tread with grooves */
    const pr = [
        /* bead behind the flange, the fat side, a round shoulder, the crown */
        [-0.76, 0.3],
        [-0.86, 0.318],
        [-0.98, 0.365],
        [-1.06, 0.43],
        [-1.07, 0.49],
        [-1.02, 0.545],
        [-0.91, 0.585],
        [-0.76, 0.606],
        [-0.42, 0.62],
        [0, WR],
      ],
      P = [
        ...pr,
        ...pr
          .slice(0, -1)
          .map((q) => [-q[0], q[1]])
          .reverse(),
      ],
      M = P.length,
      nn = P.map((_, i) => {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(M - 1, i + 1)],
          dx = (b[0] - a[0]) * w,
          dr = b[1] - a[1],
          l = Math.hypot(dx, dr);
        return [-dr / l, dx / l];
      });
    h.mat('tyre').k = 3;
    const id = [];
    for (let j = 0; j < M; j++) {
      const row = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * TAU,
          C = Math.cos(t),
          S = Math.sin(t),
          [x, r] = P[j],
          tr = Math.abs(x) < 0.8 && r > 0.55,
          sx = x < 0 ? -1 : 1;
        row.push(
          h.v([c[0] + x * w, c[1] + C * r, c[2] + S * r], [nn[j][0], C * nn[j][1], S * nn[j][1]], tr ? x : sx * (2 + r), t),
        );
      }
      id.push(row);
    }
    for (let j = 0; j < M - 1; j++)
      for (let i = 0; i < N; i++) h.q(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]);
    h.k = 0;
    const a = [c[0] - w, c[1], c[2]],
      b = [c[0] + w, c[1], c[2]];
    /* rim */
    h.mat('hub');
    if (lo === 2) {
      /* only the rubber, with its inside */
      h.mat('rubber').rev(
        a,
        b,
        [
          [0.03, 0.31],
          [0.01, 0.46],
          [0.08, 0.57],
          [2 * w - 0.08, 0.57],
          [2 * w - 0.01, 0.46],
          [2 * w - 0.03, 0.31],
        ],
        N,
        { smooth: true },
      );
      h.b = b0;
      return;
    }
    if (lo) {
      h.rev(
        a,
        b,
        [
          [0.09, 0],
          [0.09, 0.2],
          [0.05, 0.3],
          [2 * w - 0.05, 0.3],
          [2 * w - 0.09, 0.2],
          [2 * w - 0.09, 0],
        ],
        12,
      );
      h.b = b0;
      return;
    }
    const hb = (o) => {
      /* one half: flange, well, dished web with holes, bolts, cap */
      const p = o > 0 ? b : a,
        q = o > 0 ? a : b,
        X = [o, 0, 0];
      h.mat('hub').rev(
        p,
        q,
        [
          [0.03, 0.305],
          [0.012, 0.318],
          [0.02, 0.334],
          [0.045, 0.335],
        ],
        N,
      );
      h.rev(
        p,
        q,
        [
          [0.1, 0.262],
          [0.06, 0.275],
          [0.03, 0.305],
        ],
        N,
        { smooth: true },
      );
      const O = [],
        H = [];
      for (let i = 0; i < 24; i++) O.push([Math.cos((i / 24) * TAU) * 0.265, Math.sin((i / 24) * TAU) * 0.265]);
      for (let k = 0; k < 9; k++) {
        const t = (k / 9) * TAU,
          L = [];
        for (let i = 0; i < 7; i++)
          L.push([
            Math.cos(t) * 0.192 + Math.cos((i / 7) * TAU) * 0.036,
            Math.sin(t) * 0.192 + Math.sin((i / 7) * TAU) * 0.036,
          ]);
        H.push(L);
      }
      const m = [p[0] - o * 0.1, p[1], p[2]];
      h.plate(m, [0, 1, 0], [0, 0, 1], O, H, 0.018);
      h.mat('steel');
      for (let k = 0; k < 12; k++) {
        const t = ((k + 0.5) / 12) * TAU;
        h.bolt([m[0] + o * 0.009, m[1] + Math.cos(t) * 0.242, m[2] + Math.sin(t) * 0.242], X, 0.012, 0.014);
      }
      h.mat('hub').rev(
        [m[0], c[1], c[2]],
        [m[0] + o, c[1], c[2]],
        o === dir
          ? [
              [0, 0.128],
              [0.035, 0.12],
              [0.07, 0.092],
              [0.085, 0.085],
              [0.1, 0.07],
              [0.1, 0],
            ]
          : [
              [0, 0.135],
              [0.04, 0.11],
              [0.08, 0.105],
            ],
        18,
      );
      if (o === dir) {
        h.mat('alu');
        for (let k = 0; k < 6; k++)
          h.bolt(
            [m[0] + o * 0.083, m[1] + Math.cos(k * 1.047) * 0.076, m[2] + Math.sin(k * 1.047) * 0.076],
            X,
            0.007,
            0.008,
          );
      }
      h.mat('black').cyl(
        [m[0] + o * 0.008, m[1] + 0.225, m[2] - 0.075],
        [m[0] + o * 0.045, m[1] + 0.23, m[2] - 0.077],
        0.006,
        5,
      );
    };
    hb(dir);
    /* the side towards the brake is hidden by it */
    h.mat('hub').rev(
      dir > 0 ? a : b,
      dir > 0 ? b : a,
      [
        [0.22, 0.13],
        [0.2, 0.25],
        [0.1, 0.262],
        [0.05, 0.28],
        [0.02, 0.31],
        [0.045, 0.335],
      ],
      24,
      { smooth: 0.7 },
    );
    h.b = b0;
  };
  /* stack of brake discs with its housing, pistons and pipe unions; sits on the bogie */
  const brake = (h, c, o, N = 18) => {
    const x = (d) => [c[0] + o * d, c[1], c[2]];
    h.mat('dark').rev(
      x(0),
      x(0.5),
      [
        [-0.02, 0.09],
        [-0.02, 0.2],
        [0, 0.22],
        [0.045, 0.22],
        [0.05, 0.205],
        [0.05, 0.1],
      ],
      16,
    );
    for (let i = 0; i < (N > 12 ? 5 : 3); i++) {
      const a = 0.056 + i * 0.026;
      h.mat(i & 1 ? 'carbon' : 'steel', i & 1 ? 1 : 0.7).rev(
        x(a),
        x(a + 1),
        [
          [0, 0.12],
          [0, i & 1 ? 0.232 : 0.246],
          [0.02, i & 1 ? 0.232 : 0.246],
        ],
        N,
      );
    }
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * TAU + 0.3,
        p = [c[0] - o * 0.02, c[1] + Math.cos(t) * 0.165, c[2] + Math.sin(t) * 0.165];
      h.mat('alu').rev(
        p,
        add(p, [-o, 0, 0], 0.03),
        [
          [0, 0.03],
          [0.03, 0.03],
          [0.03, 0],
        ],
        8,
      );
      h.mat('steel').bolt(add(p, [-o, 0, 0], 0.03), [-o, 0, 0], 0.012);
    }
  };
  /* ---------- strut pieces ---------- */
  const lug = (h, c, ax, r, w) => {
    ax = nrm(ax);
    h.rev(
      add(c, ax, -w / 2 - 0.01),
      add(c, ax, w / 2),
      [
        [0, 0],
        [0, r * 0.5],
        [0.01, r * 0.5],
        [0.01, r],
        [w + 0.01, r],
        [w + 0.01, r * 0.5],
        [w + 0.02, r * 0.5],
        [w + 0.02, 0],
      ],
      r > 0.06 ? 12 : 9,
    );
  };
  /* bar with an H section and an eye at each end; s: side the pins run along */
  const brace = (h, a, b, s, w, d, c = 'strut') => {
    const D = nrm(sub(b, a)),
      up = crs(D, nrm(s)),
      A = add(a, D, w * 0.7),
      B = add(b, D, -w * 0.7),
      t = 0.016,
      q = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, -d / 2 + t],
        [t / 2, -d / 2 + t],
        [t / 2, d / 2 - t],
        [w / 2, d / 2 - t],
        [w / 2, d / 2],
        [-w / 2, d / 2],
        [-w / 2, d / 2 - t],
        [-t / 2, d / 2 - t],
        [-t / 2, -d / 2 + t],
        [-w / 2, -d / 2 + t],
      ];
    h.mat(c).ext(q, A, B, up, { cap: 1 });
    lug(h, a, s, w * 0.72, w * 1.05);
    lug(h, b, s, w * 0.72, w * 1.05);
  };
  const tubeBrace = (h, a, b, s, r, c = 'strut') => {
    const D = nrm(sub(b, a)),
      l = len(sub(b, a));
    h.mat(c).rev(
      a,
      b,
      [
        [r, 0],
        [r, r * 0.7],
        [r * 2.4, r],
        [l * 0.5, r * 1.12],
        [l - r * 2.4, r],
        [l - r, r * 0.7],
        [l - r, 0],
      ],
      14,
      { smooth: true },
    );
    lug(h, a, s, r * 1.35, r * 1.8);
    lug(h, b, s, r * 1.35, r * 1.8);
    void D;
  };
  /* ram: barrel and rod with their own bones */
  const ram = (h, a, b, s, r, bB, bR, lo) => {
    const D = nrm(sub(b, a)),
      L = len(sub(b, a)),
      m = L * 0.62;
    h.b = bB;
    h.mat('grey');
    if (lo) h.cyl(a, add(a, D, m), r, 8);
    else {
      lug(h, a, s, r * 1.15, r * 1.7);
      h.rev(
        a,
        b,
        [
          [r * 1.2, 0],
          [r * 1.2, r * 0.9],
          [r * 1.5, r],
          [r * 2.6, r],
          [r * 2.7, r * 1.14],
          [r * 3.4, r * 1.14],
          [r * 3.5, r],
          [m - r * 1.4, r],
          [m - r * 1.3, r * 1.16],
          [m - r * 0.2, r * 1.16],
          [m, r * 0.95],
          [m, r * 0.5],
        ],
        14,
      );
      const u = crs(D, nrm(s)),
        q = (z, o) => add(add(a, D, z), u, o);
      h.pipe([q(r * 3, r), q(r * 3, r * 1.7), q(m - r, r * 1.7), q(m - r, r)], r * 0.14, 'hydB', { n: 5 });
      h.mat('steel').bolt(q(m - r * 0.8, r * 1.1), u, r * 0.22);
    }
    h.b = bR;
    h.mat('chrome').rev(
      a,
      b,
      [
        [m - r * 2.5, r * 0.46],
        [L - r * 1.2, r * 0.46],
      ],
      lo ? 6 : 12,
    );
    if (!lo) {
      h.mat('steel').rev(
        a,
        b,
        [
          [L - r * 2, r * 0.46],
          [L - r * 2, r * 0.62],
          [L - r * 1.1, r * 0.62],
          [L - r * 0.8, r * 0.4],
        ],
        10,
      );
      lug(h, b, s, r * 0.85, r * 1.2);
    }
  };
  /* pipes and wires that run down a strut of radius R at (x,z), at angle t round it */
  const run = (h, x, z, R, t, y0, y1, n, r, cols) => {
    for (let i = 0; i < n; i++) {
      const a = t + ((i - (n - 1) / 2) * r * 2.9) / (R + r * 1.6),
        q = (y, k = 1) => [x + Math.sin(a) * (R + r * 1.6 * k), y, z + Math.cos(a) * (R + r * 1.6 * k)];
      h.pipe(
        [q(y0 + 0.05, 2.6), q(y0, 1), q((y0 + y1) / 2 + 0.12 * (i % 2)), q(y1, 1), q(y1 - 0.06, 2.4)],
        r,
        cols[i % cols.length],
        { band: ['hydB', 'yellow', 'red', 'green'][i % 4], r: 0.03 },
      );
    }
    for (let y = y0 - 0.12; y > y1 + 0.05; y -= 0.3) {
      const c = [x + Math.sin(t) * (R + r * 1.6), y, z + Math.cos(t) * (R + r * 1.6)],
        s = [Math.cos(t), 0, -Math.sin(t)];
      h.mat('alu').block(
        c,
        mul(s, n * r * 1.55 + 0.012),
        [0, 0.011, 0],
        [Math.sin(t) * r * 1.5, 0, Math.cos(t) * r * 1.5],
      );
      h.mat('steel').bolt(add(c, [Math.sin(t), 0, Math.cos(t)], r * 1.5), [Math.sin(t), 0, Math.cos(t)], 0.009);
    }
  };
  const wrun = (h, x, z, R, t, y0, y1, r) => {
    const q = (y, k = 1, d = 0) => [
        x + Math.sin(t + d) * (R + r * 1.2 * k),
        y,
        z + Math.cos(t + d) * (R + r * 1.2 * k),
      ],
      P = [];
    for (let i = 0; i <= 7; i++) P.push(q(mix(y0, y1, i / 7), 1 + (i % 2) * 0.35, 0.03 * Math.sin(i * 2)));
    h.loom(P, r, 7, { n: 4, k: 3 });
    for (let y = y0 - 0.1; y > y1; y -= 0.34)
      h.clip(q(y, 1.15), [0, 1, 0], [-Math.sin(t), 0, -Math.cos(t)], r, r * 1.9);
  };
  /* scissors: two A-shaped links, knee aft (o=1) or forward (-1) */
  const scissor = (h, L, x, z, yA, yB, l, o, bU, bL, lo) => {
    const kn = Hd.knee(V3(x, yA, z), V3(x, yB, z), l, l, V3(0, 0, o), V3());
    L.sc = { a: V3(x, yA, z), b: V3(x, yB, z), k: kn.clone(), l, h: V3(0, 0, o), u: bU, d: bL };
    for (const [p, b, w0] of [
      [[x, yA, z], bU, 0.2],
      [[x, yB, z], bL, 0.17],
    ]) {
      const k = [kn.x, kn.y, kn.z],
        D = sub(k, p),
        l2 = len(D),
        n = nrm(crs([1, 0, 0], D));
      h.b = b;
      h.mat('strut');
      const O = [
        [-w0, 0],
        [w0, 0],
        [w0, 0.05],
        [0.06, l2 - 0.03],
        [0.06, l2 + 0.045],
        [-0.06, l2 + 0.045],
        [-0.06, l2 - 0.03],
        [-w0, 0.05],
      ];
      if (lo) {
        h.plate(p, [1, 0, 0], D, O, [], 0.05);
        continue;
      }
      const H = [
        [
          [-w0 + 0.075, 0.09],
          [w0 - 0.075, 0.09],
          [0.028, l2 * 0.68],
          [-0.028, l2 * 0.68],
        ],
      ];
      h.plate(p, [1, 0, 0], D, O, H, 0.034);
      for (const s of [-1, 1]) {
        /* raised rims along both sides, eyes at the hinge */
        h.block(
          add(lp([x + s * w0, p[1], p[2]], [x + s * 0.06, k[1], k[2]], 0.5), n, 0),
          mul(nrm(sub([x + s * 0.06, k[1], k[2]], [x + s * w0, p[1], p[2]])), l2 * 0.47),
          [0.013, 0, 0],
          mul(n, 0.034),
        );
        lug(h, [x + s * (w0 - 0.02), p[1], p[2]], [1, 0, 0], 0.052, 0.07);
      }
      if (b === bU) {
        lug(h, k, [1, 0, 0], 0.05, 0.13);
        h.mat('steel').cyl([x - 0.1, k[1], k[2]], [x + 0.1, k[1], k[2]], 0.018, 8);
      }
    }
  };
  /* what takes the shock: cylinder down to y1, chrome below it, with collars, gland, filler valve, plates */
  const oleo = (h, L, x, z, y0, y1, R, r, bC, bP, lo) => {
    h.b = bC;
    h.mat('strut');
    const D = y0 - y1,
      a = [x, y0, z],
      b = [x, y1, z];
    if (lo) h.cyl(a, b, R, 10);
    else {
      h.rev(
        a,
        b,
        [
          [0, 0],
          [0, R * 0.9],
          [0.02, R],
          [D * 0.16, R],
          [D * 0.18, R * 1.1],
          [D * 0.22, R * 1.1],
          [D * 0.24, R],
          [D * 0.56, R * 0.97],
          [D * 0.58, R * 1.12],
          [D * 0.63, R * 1.12],
          [D * 0.65, R * 0.97],
          [D - 0.2, R * 0.97],
          [D - 0.18, R * 1.16],
          [D - 0.05, R * 1.16],
          [D - 0.04, R * 1.05],
          [D, R * 1.02],
          [D, r],
        ],
        26,
      );
      h.mat('steel');
      for (let i = 0; i < 12; i++)
        h.bolt(
          [x + Math.cos((i / 12) * TAU) * R * 1.09, y1 + 0.05, z + Math.sin((i / 12) * TAU) * R * 1.09],
          [0, -1, 0],
          0.012,
        );
      h.mat('dark').rev(
        b,
        [x, y1 - 1, z],
        [
          [0, R * 0.95],
          [0.02, R * 0.9],
          [0.028, r],
        ],
        22,
      );
    }
    h.b = bP;
    h.mat('chrome').rev(
      [x, y1 + 0.9, z],
      [x, AX, z],
      [
        [0, r],
        [y1 + 0.9 - AX - 0.2, r],
      ],
      lo ? 10 : 26,
    );
    void L;
  };
  /* lamp with glass and rim; d: where it shines */
  const lamp = (h, c, d, r) => {
    d = nrm(d);
    h.mat('grey').rev(
      add(c, d, -r * 1.1),
      add(c, d, 0.02),
      [
        [0, 0],
        [0, r * 0.45],
        [r * 0.35, r * 0.8],
        [r * 1.05, r],
        [r * 1.12, r * 1.06],
        [r * 1.1 + 0.02, r * 1.06],
        [r * 1.1 + 0.02, r * 0.93],
      ],
      20,
      { smooth: 0.6 },
    );
    h.mat('chrome').rev(
      add(c, d, -r * 0.5),
      add(c, d, 1),
      [
        [0, 0],
        [r * 0.1, r * 0.4],
        [r * 0.5, r * 0.92],
      ],
      18,
      { smooth: true },
    );
    h.mat('glass').rev(
      add(c, d, 0.0),
      add(c, d, 1),
      [
        [0, r * 0.93],
        [r * 0.12, r * 0.5],
        [r * 0.15, 0],
      ],
      18,
      { smooth: true },
    );
  };
  /* ---------- the bogie: four wheels on a beam ---------- */
  const bogie = (h, L, x, z, B, lo) => {
    const y = AX,
      hw = 0.56,
      hb = 0.735;
    h.b = B.tr;
    h.mat('strut');
    const F = [x, y, z - hb - 0.05],
      A = [x, y, z + hb + 0.05];
    if (lo) h.cyl(F, A, 0.12, 8);
    else {
      h.rev(
        F,
        A,
        [
          [0, 0],
          [0, 0.085],
          [0.02, 0.1],
          [0.12, 0.105],
          [0.35, 0.125],
          [0.62, 0.17],
          [0.95, 0.17],
          [1.22, 0.125],
          [1.45, 0.105],
          [1.55, 0.1],
          [1.57, 0.085],
          [1.57, 0],
        ],
        20,
        { smooth: 0.8 },
      );
      /* the pivot in the middle */
      h.rev(
        [x - 0.2, y, z],
        [x + 0.2, y, z],
        [
          [0, 0],
          [0, 0.1],
          [0.015, 0.115],
          [0.385, 0.115],
          [0.4, 0.1],
          [0.4, 0],
        ],
        18,
      );
      h.word(9, [x + 0.128, y + 0.0, z + 0.42], [0, 0, -1], [0, 1, 0], 0.16);
    }
    h.b = B.pi;
    h.mat('strut');
    if (!lo) {
      /* fork at the foot of the strut */
      h.rev(
        [x, y + 0.42, z],
        [x, y, z],
        [
          [0, 0.14],
          [0, 0.165],
          [0.05, 0.175],
          [0.16, 0.18],
        ],
        20,
      );
      for (const s of [-1, 1]) {
        h.plate(
          [x + s * 0.235, y, z],
          [0, 0, 1],
          [0, 1, 0],
          [
            [-0.13, -0.06],
            [-0.07, -0.13],
            [0.07, -0.13],
            [0.13, -0.06],
            [0.15, 0.3],
            [-0.15, 0.3],
          ],
          [],
          0.05,
        );
        h.block([x + s * 0.16, y + 0.3, z], [0.1, 0, 0], [0, 0.05, 0], [0, 0, 0.14]);
      }
      h.mat('steel').cyl([x - 0.29, y, z], [x + 0.29, y, z], 0.055, 12);
      h.bolt([x + 0.29, y, z], [1, 0, 0], 0.045, 0.03);
      h.bolt([x - 0.29, y, z], [-1, 0, 0], 0.045, 0.03);
    } else h.box(x, y + 0.2, z, 0.4, 0.5, 0.3);
    h.b = B.tr;
    let i = 0;
    for (const e of [-1, 1]) {
      const ze = z + e * hb;
      h.mat('strut').rev(
        [x - hw - 0.1, y, ze],
        [x + hw + 0.1, y, ze],
        [
          [0, 0],
          [0, 0.06],
          [0.2, 0.075],
          [hw - 0.05, 0.095],
          [hw + 0.25, 0.095],
          [2 * hw, 0.075],
          [2 * hw + 0.2, 0.06],
          [2 * hw + 0.2, 0],
        ],
        lo ? 8 : 14,
      );
      for (const s of [-1, 1]) {
        const c = [x + s * hw, y, ze];
        wheel(h, c, B.wh[i++], s, lo);
        if (!lo) {
          h.b = B.tr;
          brake(h, [c[0] - s * 0.3, y, ze], s);
          /* the rod that takes the turning force of the brake to the strut, and its pipe */
          const p = [c[0] - s * 0.325, y - 0.2, ze - e * 0.03],
            q = [x + s * 0.2, y - 0.16, z + e * 0.13];
          h.mat('grey').cyl(p, q, 0.022, 8);
          lug(h, p, [1, 0, 0], 0.04, 0.05);
          lug(h, q, [1, 0, 0], 0.04, 0.05);
          h.pipe(
            [
              [x + s * 0.09, y + 0.15, z + e * 0.2],
              [x + s * 0.12, y + 0.16, z + e * 0.42],
              [x + s * 0.2, y + 0.2, ze - e * 0.1],
              [c[0] - s * 0.34, y + 0.17, ze],
            ],
            0.012,
            s > 0 ? 'hydB' : 'hydY',
            { soft: 1, k: 4, n: 5 },
          );
          h.pipe(
            [
              [x + s * 0.06, y + 0.16, z + e * 0.2],
              [x + s * 0.09, y + 0.17, z + e * 0.44],
              [x + s * 0.17, y + 0.12, ze - e * 0.14],
              [c[0] - s * 0.345, y + 0.06, ze - e * 0.12],
            ],
            0.01,
            'steel',
            { soft: 1, k: 4, n: 5 },
          );
          h.loom(
            [
              [x + s * 0.03, y + 0.16, z + e * 0.2],
              [x + s * 0.05, y + 0.15, z + e * 0.45],
              [x + s * 0.1, y + 0.1, ze - e * 0.05],
              [x + s * 0.16, y + 0.06, ze],
            ],
            0.012,
            4,
            { k: 4, n: 3 },
          );
        }
      }
    }
    if (lo) return;
    /* junction of pipes on top of the beam */
    h.mat('alu').box(x, y + 0.185, z - 0.24, 0.17, 0.05, 0.08);
    h.box(x, y + 0.185, z + 0.24, 0.17, 0.05, 0.08);
    h.mat('steel');
    for (const e of [-1, 1])
      for (const s of [-1, 0, 1]) h.bolt([x + s * 0.055, y + 0.21, z + e * 0.24], [0, 1, 0], 0.012);
  };
  /* hoses from the strut to the bogie, long enough for its whole stroke */
  const loops = (h, x, z, y, B, o) => {
    const s0 = [B.leg, B.tr];
    for (let i = 0; i < 4; i++) {
      const s = i < 2 ? -1 : 1,
        q = i % 2 ? 0.06 : 0.1;
      h.k = 4;
      h.mat(['black', 'hydB', 'black', 'hydY'][i], 1.1).tube(
        Hd.curve(
          [
            [x + s * q, y, z + o * 0.24],
            [x + s * q * 1.3, y - 0.22, z + o * 0.42],
            [x + s * q * 1.5, y - 0.62, z + o * 0.5],
            [x + s * q * 1.3, AX + 0.34, z + o * 0.44],
            [x + s * q * 0.8, AX + 0.2, z + o * 0.26],
          ],
          5,
        ),
        0.016,
        7,
        { w: s0 },
      );
      h.k = 0;
    }
    h.loom(
      [
        [x, y + 0.02, z + o * 0.25],
        [x + 0.02, y - 0.25, z + o * 0.46],
        [x, y - 0.66, z + o * 0.55],
        [x - 0.02, AX + 0.36, z + o * 0.47],
        [x, AX + 0.2, z + o * 0.24],
      ],
      0.018,
      5,
      { w: s0, k: 5 },
    );
  };
  /* ---------- the legs. h: right hand side is written, left is its mirror ---------- */
  const bones = (R, n) => {
    const o = {};
    for (const k of n) o[k] = R.bone();
    o.wh = [R.bone(), R.bone(), R.bone(), R.bone()];
    return o;
  };
  const NM = ['fx', 'leg', 'st', 'pi', 'tr', 'su', 'sd', 'b1', 'b2', 'b3', 'b4', 'ab', 'ar', 'tb', 'tr2', 'hk'];
  /* two links between a fixed point p and a point q on the leg */
  const fold = (L, k, p, q, l1, l2, hint, b1, b2) => {
    const P = V3(...p),
      Q = V3(...q),
      H = V3(...hint),
      K = Hd.knee(P, Q, l1, l2, H, V3());
    (L.fo ??= []).push({ p: P, q: Q, l1, l2, h: H, k: K, b1, b2, h0: H.clone() });
    void k;
    return [K.x, K.y, K.z];
  };
  const rod = (L, k, p, q, bB, bR, side) => {
    L[k] = { p: V3(...p), q: V3(...q), h: V3(...side), bB, bR };
  };
  const wingLeg = (h, L, B, lo) => {
    const [x, y, z] = [5.5, -1.75, -0.1],
      ax = [Math.sin(A30), 0, -Math.cos(A30)],
      out = [Math.cos(A30), 0, Math.sin(A30)],
      T = [x, y, z],
      at = (a, o, yy) => [x + ax[0] * a + out[0] * o, yy, z + ax[2] * a + out[2] * o];
    oleo(h, L, x, z, y + 0.16, -4.32, 0.205, 0.132, B.leg, B.pi, lo);
    h.b = B.leg;
    h.mat('strut');
    /* trunnion: the shaft it swings on, webs down to the cylinder */
    if (lo) h.cyl(at(-0.62, 0, y), at(0.95, 0, y), 0.12, 8);
    else {
      h.rev(
        at(-0.66, 0, y),
        at(1.02, 0, y),
        [
          [0, 0],
          [0, 0.075],
          [0.12, 0.08],
          [0.13, 0.12],
          [0.3, 0.145],
          [0.5, 0.21],
          [0.86, 0.21],
          [1.1, 0.145],
          [1.4, 0.115],
          [1.42, 0.08],
          [1.68, 0.075],
          [1.68, 0],
        ],
        20,
        { smooth: 0.75 },
      );
      h.plate(
        at(0.52, 0, y - 0.05),
        ax,
        [0, -1, 0],
        [
          [-0.34, 0],
          [0.34, 0.02],
          [0.32, 0.1],
          [-0.3, 0.86],
          [-0.36, 0.86],
        ],
        [
          [
            [-0.2, 0.12],
            [0.14, 0.14],
            [-0.2, 0.55],
          ],
        ],
        0.045,
      );
      h.plate(
        at(-0.4, 0, y - 0.05),
        ax,
        [0, -1, 0],
        [
          [0.24, 0],
          [-0.2, 0.02],
          [-0.18, 0.1],
          [0.2, 0.6],
          [0.26, 0.6],
        ],
        [],
        0.045,
      );
    }
    /* forward brace: on the axis at its upper end, so it swings with the leg */
    const Q = at(0.42, 0.02, y),
      R = [x + ax[0] * 0.13, -3.62, z + ax[2] * 0.13];
    lo ? h.cyl(Q, R, 0.05, 6) : tubeBrace(h, Q, R, out, 0.052);
    /* folding side brace to the hull */
    const p1 = [3.38, -1.35, -0.52],
      q1 = add([x, -3.3, z], out, -0.2),
      k1 = fold(L, 'side', p1, q1, 1.52, 1.52, [0.2, 0.75, 0.7], B.b1, B.b2);
    h.b = B.b1;
    lo ? h.cyl(p1, k1, 0.05, 6) : brace(h, p1, k1, ax, 0.12, 0.17);
    h.b = B.b2;
    lo ? h.cyl(k1, q1, 0.05, 6) : brace(h, k1, q1, ax, 0.12, 0.15);
    /* the ram that folds it */
    const pa = add([4.05, -1.22, -0.35], ax, -0.55),
      qa = add(add([x, -2.5, z], out, -0.2), ax, -0.24);
    rod(L, 'ac', pa, qa, B.ab, B.ar, ax);
    ram(h, pa, qa, ax, 0.095, B.ab, B.ar, lo);
    scissor(h, L, x, z + 0.19, -4.2, AX + 0.36, 0.66, 1, B.su, B.sd, lo);
    bogie(h, L, x, z, B, lo);
    /* holds the bogie at its angle in the air */
    const pt = [x, AX + 0.78, z - 0.16],
      qt = [x, AX + 0.11, z - 0.52];
    rod(L, 'ti', pt, qt, B.tb, B.tr2, [1, 0, 0]);
    if (!lo) {
      h.b = B.pi;
      h.mat('strut').rev(
        [x, AX + 0.9, z],
        [x, AX + 0.6, z],
        [
          [0, 0.132],
          [0, 0.155],
          [0.18, 0.155],
          [0.2, 0.132],
        ],
        18,
      );
      ram(h, pt, qt, [1, 0, 0], 0.042, B.tb, B.tr2);
      h.b = B.leg;
      const a = Math.atan2(out[0], out[2]);
      run(h, x, z, 0.205, a - 1.25, -2.3, -4.05, 4, 0.0125, ['steel', 'hydB', 'hydY', 'steel']);
      run(h, x, z, 0.205, a + 2.5, -2.4, -4.0, 3, 0.011, ['hydG', 'steel', 'steel']);
      wrun(h, x, z, 0.205, a + 1.45, -2.1, -4.05, 0.024);
      loops(h, x, z, -4.05, B, -1);
      /* hoses over the trunnion */
      for (let i = 0; i < 5; i++) {
        h.k = 4;
        const o = -0.12 + i * 0.05;
        h.mat(['black', 'hydB', 'hydY', 'black', 'hydG'][i]).tube(
          Hd.curve(
            [
              at(o - 0.2, -0.62, y + 0.34),
              at(o - 0.1, -0.4, y + 0.2),
              at(o, -0.34, y - 0.12),
              at(o * 0.6, -0.24, y - 0.4),
              at(o * 0.6, -0.225, y - 0.62),
            ],
            5,
          ),
          0.016,
          7,
          { w: [B.fx, B.leg] },
        );
        h.k = 0;
      }
      h.loom(
        [at(0.24, -0.6, y + 0.32), at(0.22, -0.42, y + 0.1), at(0.2, -0.3, y - 0.2), at(0.12, -0.235, y - 0.55)],
        0.026,
        7,
        { w: [B.fx, B.leg] },
      );
      h.mat('alu').box(...add([x, -2.02, z], out, 0.24), 0.16, 0.2, 0.18);
      h.word(8, add([x, -3.02, z], [0, 0, 1], 0.209), [1, 0, 0], [0, 1, 0], 0.15);
      h.word(5, add([x, -2.72, z], [0, 0, 1], 0.209), [1, 0, 0], [0, 1, 0], 0.13);
      h.mat('red').cyl(add([x, -2.85, z], [0, 0, 1], 0.2), add([x, -2.85, z], [0, 0, 1], 0.25), 0.012, 6);
      h.b = B.pi;
      h.word(4, [x, AX + 0.74, z + 0.158], [1, 0, 0], [0, 1, 0], 0.1);
      /* roller the uplock catches */
      h.b = B.leg;
      h.mat('steel').cyl(add([x, -4.0, z], ax, 0.24), add([x, -4.0, z], ax, 0.36), 0.045, 12);
      h.mat('strut').plate(
        add([x, -4.0, z], ax, 0.22),
        out,
        [0, 1, 0],
        [
          [-0.09, -0.1],
          [0.09, -0.1],
          [0.07, 0.1],
          [-0.07, 0.1],
        ],
        [],
        0.03,
      );
    }
    /* the door that is fixed to the leg: closes the slot in the wing */
    void out;
  };
  /* skin of the wing seen from the folded leg: distance outboard of the strut for each place along it */
  const strutDoor = (h, x, z, ax, out, lo) => {
    const n = lo ? 3 : 10,
      m = lo ? 2 : 5,
      Q = [],
      a = 1.52;
    /* a place on the wing's lower side in the folded state, brought back to the leg hanging down */
    const M = new THREE.Matrix4().makeRotationAxis(V3(...LEG[4].n), LEG[4].a).setPosition(0, 0, 0),
      I = M.clone().invert(),
      T = V3(...LEG[4].T),
      f = (al, pe, d) => {
        const X = x - 0.866 * al - 0.5 * pe,
          Z = z - 0.5 * al + 0.866 * pe,
          y = wsk(X, Z, 0) + 0.012 + d,
          v = V3(X, y, Z).sub(T).applyMatrix4(I).add(T);
        return [v.x, v.y, v.z];
      };
    void a;
    void ax;
    for (const d of [0, 0.05]) {
      const G2 = [];
      for (let i = 0; i <= n; i++) {
        const r = [];
        for (let j = 0; j <= m; j++) r.push(f(mix(-0.57, 2.26, i / n), mix(-0.44, 0.44, j / m), d));
        G2.push(r);
      }
      Q.push(G2);
    }
    slab(h, Q[0], Q[1], 'wingP', 'green', 1);
    if (lo) return;
    /* ribs inside, and the rods that hold it on the strut */
    h.mat('greenD');
    for (let i = 1; i < n; i += 2)
      for (let j = 0; j < m; j++)
        h.ext(
          [
            [-0.012, 0],
            [0.012, 0],
            [0.012, 0.055],
            [-0.012, 0.055],
          ],
          Q[1][i][j],
          Q[1][i][j + 1],
          mul(out, -1),
          {},
        );
    for (const i of [2, 5, 8])
      for (const j of [1, 4]) {
        const p = Q[1][i][j],
          q = [x + (p[0] - x) * 0.28, p[1] + 0.1, z + (p[2] - z) * 0.28];
        h.mat('grey').cyl(p, q, 0.018, 6);
        h.mat('steel').bolt(add(p, out, -0.02), mul(out, -1), 0.02);
      }
    h.word(10, lp(Q[0][4][2], Q[0][4][3], 0.5), [0, 0, -1], [0, 1, 0], 0.22);
  };
  /* a thin door: outer grid A, inner grid B, edges closed */
  const slab = (h, A, B, co, ci, fl) => {
    const n = A.length - 1,
      m = A[0].length - 1,
      no = (G2, i, j, s) => {
        const a = G2[Math.min(n, i + 1)][j],
          b = G2[Math.max(0, i - 1)][j],
          c = G2[i][Math.min(m, j + 1)],
          d = G2[i][Math.max(0, j - 1)];
        return mul(nrm(crs(sub(a, b), sub(c, d))), s);
      };
    /* which way is out */
    const o = nrm(sub(A[0][0], B[0][0])),
      s = Math.sign(no(A, n >> 1, m >> 1, 1).reduce((q, v, k) => q + v * o[k], 0)) || 1;
    for (const [G2, c, k] of [
      [A, co, s],
      [B, ci, -s],
    ]) {
      h.mat(c).k = c === 'belly' || c === 'bellyN' || c === 'wingP' ? 6 : 1;
      const id = G2.map((r, i) =>
        r.map((p, j) => h.v(p, no(G2, i, j, k), len(sub(p, G2[i][0])), len(sub(p, G2[0][j])))),
      );
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          k > 0
            ? h.q(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1])
            : h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]);
      h.k = 0;
    }
    h.mat('alu', 0.8);
    const e = (a, b, c, d) => h.face([a, b, c, d]);
    for (let i = 0; i < n; i++) {
      e(A[i][0], A[i + 1][0], B[i + 1][0], B[i][0]);
      e(A[i][m], B[i][m], B[i + 1][m], A[i + 1][m]);
    }
    for (let j = 0; j < m; j++) {
      e(A[0][j], B[0][j], B[0][j + 1], A[0][j + 1]);
      e(A[n][j], A[n][j + 1], B[n][j + 1], B[n][j]);
    }
    void fl;
  };
  const bodyLeg = (h, L, B, lo) => {
    const [x, y, z] = [1.9, -2.2, 3.35];
    oleo(h, L, x, z, y + 0.17, -4.4, 0.2, 0.13, B.leg, B.pi, lo);
    h.b = B.leg;
    h.mat('strut');
    if (lo) h.cyl([x - 0.7, y, z], [x + 0.7, y, z], 0.11, 8);
    else {
      h.rev(
        [x - 0.82, y, z],
        [x + 0.82, y, z],
        [
          [0, 0],
          [0, 0.075],
          [0.14, 0.08],
          [0.15, 0.115],
          [0.4, 0.14],
          [0.6, 0.205],
          [1.04, 0.205],
          [1.24, 0.14],
          [1.49, 0.115],
          [1.5, 0.08],
          [1.64, 0.075],
          [1.64, 0],
        ],
        20,
        { smooth: 0.75 },
      );
      for (const s of [-1, 1])
        h.plate(
          [x + s * 0.2, y - 0.05, z],
          [s, 0, 0],
          [0, -1, 0],
          [
            [0, 0],
            [0.44, 0.02],
            [0.42, 0.1],
            [0.03, 0.8],
            [-0.03, 0.8],
          ],
          [
            [
              [0.06, 0.12],
              [0.3, 0.13],
              [0.06, 0.52],
            ],
          ],
          0.045,
        );
    }
    for (const s of [-1, 1]) {
      const a = [x + s * 0.66, y, z],
        b = [x + s * 0.1, -3.75, z];
      lo ? h.cyl(a, b, 0.05, 6) : tubeBrace(h, a, b, [0, 0, 1], 0.055);
    }
    /* folding drag brace, forward and up */
    const p1 = [x, -1.5, 1.25],
      q1 = [x, -3.72, z - 0.22],
      k1 = fold(L, 'drag', p1, q1, 1.5, 1.52, [0, 1, 0.25], B.b1, B.b2);
    h.b = B.b1;
    if (lo) h.cyl(p1, k1, 0.06, 6);
    else
      for (const s of [-1, 1])
        brace(h, [p1[0] + s * 0.17, p1[1], p1[2]], [k1[0] + s * 0.07, k1[1], k1[2]], [1, 0, 0], 0.075, 0.15);
    h.b = B.b2;
    lo ? h.cyl(k1, q1, 0.06, 6) : brace(h, k1, q1, [1, 0, 0], 0.13, 0.16);
    const pa = [x - 0.42, -1.35, 1.9],
      qa = [x - 0.24, -2.75, z - 0.12];
    rod(L, 'ac', pa, qa, B.ab, B.ar, [1, 0, 0]);
    ram(h, pa, qa, [1, 0, 0], 0.09, B.ab, B.ar, lo);
    scissor(h, L, x, z + 0.19, -4.28, AX + 0.36, 0.64, 1, B.su, B.sd, lo);
    bogie(h, L, x, z, B, lo);
    const pt = [x, AX + 0.78, z - 0.16],
      qt = [x, AX + 0.11, z - 0.52];
    rod(L, 'ti', pt, qt, B.tb, B.tr2, [1, 0, 0]);
    if (lo) return;
    h.b = B.pi;
    h.mat('strut').rev(
      [x, AX + 0.9, z],
      [x, AX + 0.6, z],
      [
        [0, 0.13],
        [0, 0.155],
        [0.18, 0.155],
        [0.2, 0.13],
      ],
      18,
    );
    ram(h, pt, qt, [1, 0, 0], 0.042, B.tb, B.tr2);
    h.b = B.leg;
    run(h, x, z, 0.2, 1.75, -2.9, -4.1, 4, 0.0125, ['steel', 'hydB', 'hydY', 'steel']);
    run(h, x, z, 0.2, -2.35, -3.0, -4.1, 3, 0.011, ['hydG', 'steel', 'steel']);
    wrun(h, x, z, 0.2, 0.75, -2.7, -4.12, 0.024);
    loops(h, x, z, -4.12, B, -1);
    for (let i = 0; i < 5; i++) {
      h.k = 4;
      const o = x - 0.14 + i * 0.06;
      h.mat(['black', 'hydB', 'hydY', 'black', 'hydG'][i]).tube(
        Hd.curve(
          [
            [o, y + 0.42, z + 0.4],
            [o, y + 0.2, z + 0.42],
            [o, y - 0.16, z + 0.36],
            [o, y - 0.46, z + 0.25],
            [o, y - 0.7, z + 0.22],
          ],
          5,
        ),
        0.016,
        7,
        { w: [B.fx, B.leg] },
      );
      h.k = 0;
    }
    h.loom(
      [
        [x + 0.24, y + 0.44, z + 0.38],
        [x + 0.24, y + 0.1, z + 0.42],
        [x + 0.2, y - 0.3, z + 0.3],
        [x + 0.1, y - 0.6, z + 0.22],
      ],
      0.026,
      7,
      { w: [B.fx, B.leg] },
    );
    h.word(8, [x, -3.3, z + 0.202], [1, 0, 0], [0, 1, 0], 0.15);
    h.word(5, [x, -3.55, z + 0.202], [1, 0, 0], [0, 1, 0], 0.13);
    h.mat('steel').cyl([x + 0.2, -4.12, z], [x + 0.36, -4.12, z], 0.045, 12);
    h.b = B.pi;
    h.word(4, [x, AX + 0.74, z + 0.158], [1, 0, 0], [0, 1, 0], 0.1);
  };
  const noseLeg = (h, L, B, lo) => {
    const [x, y, z] = LEG[0].T;
    oleo(h, L, x, z, y + 0.16, -4.42, 0.165, 0.112, B.leg, B.pi, lo);
    h.b = B.leg;
    h.mat('strut');
    if (lo) h.cyl([-0.6, y, z], [0.6, y, z], 0.1, 8);
    else {
      h.rev(
        [-0.66, y, z],
        [0.66, y, z],
        [
          [0, 0],
          [0, 0.065],
          [0.1, 0.07],
          [0.11, 0.1],
          [0.36, 0.12],
          [0.5, 0.17],
          [0.82, 0.17],
          [0.96, 0.12],
          [1.21, 0.1],
          [1.22, 0.07],
          [1.32, 0.065],
          [1.32, 0],
        ],
        20,
        { smooth: 0.75 },
      );
    }
    for (const s of [-1, 1]) {
      const a = [s * 0.54, y, z],
        b = [s * 0.08, -3.72, z];
      lo ? h.cyl(a, b, 0.045, 6) : tubeBrace(h, a, b, [0, 0, 1], 0.045);
    }
    /* drag brace, two arms above, one below, with the lock links between */
    const p1 = [0, -2.12, -26.95],
      q1 = [0, -3.66, z - 0.18],
      k1 = fold(L, 'drag', p1, q1, 1.2, 1.24, [0, 1, 0.1], B.b1, B.b2);
    h.b = B.b1;
    if (lo) h.cyl(p1, k1, 0.05, 6);
    else {
      for (const s of [-1, 1]) brace(h, [s * 0.4, p1[1], p1[2]], [s * 0.08, k1[1], k1[2]], [1, 0, 0], 0.07, 0.12);
      h.mat('strut').cyl(
        [-0.2, mix(p1[1], k1[1], 0.5), mix(p1[2], k1[2], 0.5)],
        [0.2, mix(p1[1], k1[1], 0.5), mix(p1[2], k1[2], 0.5)],
        0.03,
        8,
      );
    }
    h.b = B.b2;
    lo ? h.cyl(k1, q1, 0.05, 6) : brace(h, k1, q1, [1, 0, 0], 0.11, 0.13);
    const pa = [0.3, -1.98, -26.3],
      qa = [0.21, -3.1, z - 0.1];
    rod(L, 'ac', pa, qa, B.ab, B.ar, [1, 0, 0]);
    ram(h, pa, qa, [1, 0, 0], 0.07, B.ab, B.ar, lo);
    scissor(h, L, x, z + 0.16, -4.32, AX + 0.3, 0.62, 1, B.su, B.sd, lo);
    /* axle and two wheels */
    h.b = B.tr;
    h.mat('strut').rev(
      [-0.56, AX, z],
      [0.56, AX, z],
      [
        [0, 0],
        [0, 0.05],
        [0.16, 0.06],
        [0.42, 0.09],
        [0.7, 0.09],
        [0.96, 0.06],
        [1.12, 0.05],
        [1.12, 0],
      ],
      lo ? 8 : 14,
    );
    h.rev(
      [x, AX + 0.36, z],
      [x, AX - 0.12, z],
      [
        [0, 0.112],
        [0, 0.135],
        [0.2, 0.15],
        [0.42, 0.14],
        [0.48, 0.1],
        [0.48, 0],
      ],
      lo ? 8 : 18,
    );
    for (const s of [-1, 1]) wheel(h, [s * 0.455, AX, z], B.wh[s < 0 ? 0 : 1], s, lo);
    /* lamps: two for landing, two for taxiing */
    h.b = B.leg;
    if (!lo) {
      for (const s of [-1, 1]) {
        lamp(h, [s * 0.33, -3.98, z - 0.2], [s * 0.06, -0.12, -1], 0.13);
        lamp(h, [s * 0.3, -4.3, z - 0.16], [s * 0.5, -0.1, -1], 0.085);
        h.mat('grey').cyl([s * 0.12, -3.95, z - 0.02], [s * 0.32, -3.98, z - 0.12], 0.018, 6);
        h.cyl([s * 0.12, -4.26, z - 0.02], [s * 0.29, -4.3, z - 0.1], 0.014, 6);
        h.loom(
          [
            [s * 0.12, -3.86, z + 0.05],
            [s * 0.22, -3.88, z - 0.02],
            [s * 0.32, -3.92, z - 0.08],
          ],
          0.009,
          3,
          { k: 4, n: 3 },
        );
      }
    }
    if (lo) return;
    /* steering: collar with two rams */
    h.b = B.st;
    h.mat('strut').rev(
      [x, -4.08, z],
      [x, -4.4, z],
      [
        [0, 0.17],
        [0, 0.205],
        [0.02, 0.215],
        [0.13, 0.215],
        [0.15, 0.2],
        [0.3, 0.2],
        [0.32, 0.17],
      ],
      22,
    );
    h.b = B.leg;
    for (const s of [-1, 1]) {
      h.mat('grey').cyl([s * 0.26, -4.13, z + 0.3], [s * 0.26, -4.13, z - 0.06], 0.045, 10);
      h.mat('chrome').cyl([s * 0.26, -4.13, z - 0.06], [s * 0.2, -4.13, z - 0.2], 0.02, 8);
      h.mat('strut').box(s * 0.2, -4.13, z + 0.26, 0.14, 0.08, 0.07);
    }
    run(h, x, z, 0.165, 2.2, -3.0, -3.95, 3, 0.011, ['steel', 'hydB', 'hydY']);
    run(h, x, z, 0.165, -2.3, -3.0, -3.8, 2, 0.011, ['hydG', 'steel']);
    wrun(h, x, z, 0.165, -0.7, -2.95, -4.02, 0.02);
    for (let i = 0; i < 4; i++) {
      h.k = 4;
      const o = -0.1 + i * 0.066;
      h.mat(['black', 'hydB', 'hydY', 'black'][i]).tube(
        Hd.curve(
          [
            [o, y + 0.4, z + 0.34],
            [o, y + 0.18, z + 0.36],
            [o, y - 0.16, z + 0.3],
            [o, y - 0.42, z + 0.2],
          ],
          5,
        ),
        0.013,
        7,
        { w: [B.fx, B.leg] },
      );
      h.k = 0;
    }
    h.loom(
      [
        [0.18, y + 0.42, z + 0.32],
        [0.18, y + 0.1, z + 0.36],
        [0.14, y - 0.25, z + 0.24],
        [0.06, y - 0.5, z + 0.18],
      ],
      0.02,
      6,
      { w: [B.fx, B.leg] },
    );
    /* tow lug and turning limit mark */
    h.b = B.st;
    h.mat('red').rev(
      [x, -4.24, z],
      [x, -4.3, z],
      [
        [0, 0.202],
        [0, 0.206],
        [0.045, 0.206],
        [0.045, 0.202],
      ],
      22,
      { arc: 0.12, a0: 2.2 },
    );
    h.b = B.tr;
    h.mat('strut');
    for (const s of [-1, 1]) lug(h, [s * 0.07, AX + 0.06, z - 0.17], [1, 0, 0], 0.045, 0.03);
    h.b = B.leg;
    h.word(12, [x, -3.55, z + 0.167], [1, 0, 0], [0, 1, 0], 0.14);
    h.word(5, [x, -3.35, z + 0.167], [1, 0, 0], [0, 1, 0], 0.11);
    h.word(4, [x, -3.75, z + 0.167], [1, 0, 0], [0, 1, 0], 0.09);
    h.mat('steel').cyl([-0.12, -4.0, z + 0.19], [0.12, -4.0, z + 0.19], 0.035, 12);
  };
  /* the same wheel and brake as loose pieces, lying on their side. t: 1 whole, 2 the tyre alone */
  const lay = (h, F, y = 0) => {
    const o = h.p.length / 3;
    for (let i = 0; i < F.p.length; i += 3) {
      h.p.push(F.p[i + 2], F.p[i] + y, F.p[i + 1]);
      h.n.push(F.n[i + 2], F.n[i], F.n[i + 1]);
    }
    h.c.push(...F.c);
    h.m.push(...F.m);
    h.u.push(...F.u);
    h.w.push(...F.w);
    for (const i of F.i) h.i.push(i + o);
  };
  Gr.wheelAt = (h, t) => {
    const F = new Hd.Hard();
    wheel(F, [0, 0, 0], 0, 1, t === 2 ? 2 : undefined);
    lay(h, F);
  };
  Gr.brakeAt = (h) => {
    const F = new Hd.Hard();
    brake(F, [-0.08, 0, 0], 1, 11);
    lay(h, F);
  };
  Object.assign(Gr, { lug, brace, tubeBrace, slab, lamp, wsk: wskA, thOf });
  /* ---------- the doors ---------- */
  const DOOR = (Gr.DOOR = []);
  /* x0..x1 across (or up round the side, w: by angle), z0..z1 along; hg: hinge at x0 (0) or x1 (1) */
  const door = (h, bone, x0, x1, z0, z1, hg, lo, o = {}) => {
    const n = lo ? 2 : o.n || 10,
      m = lo ? 2 : o.m || 6,
      Q = [];
    const at = (i, j, d) => {
      const z = mix(z0, z1, i / n);
      let t;
      if (o.top) {
        const a = thOf(x0, z);
        let b0 = a,
          b1 = Math.PI / 2;
        for (let k = 0; k < 20; k++) {
          const q = (b0 + b1) / 2;
          belly(z, q)[1] < o.top ? (b0 = q) : (b1 = q);
        }
        t = mix(a, b0, Math.pow(j / m, 0.9));
      } else t = thOf(mix(x0, x1, j / m), z);
      const p = belly(z, t),
        e = belly(z, t + 0.01),
        g = belly(z, t - 0.01),
        nx = -(e[1] - g[1]),
        ny = e[0] - g[0],
        l = Math.hypot(nx, ny) || 1;
      let ox = nx / l,
        oy = ny / l;
      if (ox * p[0] + oy * (p[1] + 0.3) < 0) {
        ox = -ox;
        oy = -oy;
      }
      return [p[0] - ox * d, p[1] - oy * d, z];
    };
    for (const d of [0.002, 0.052]) {
      const G2 = [];
      for (let i = 0; i <= n; i++) {
        const r = [];
        for (let j = 0; j <= m; j++) r.push(at(i, j, d));
        G2.push(r);
      }
      Q.push(G2);
    }
    h.b = bone;
    slab(h, Q[0], Q[1], o.paint || 'belly', 'white');
    const I = Q[1],
      e = hg ? m : 0,
      a = I[0][e],
      b = I[n][e];
    if (!lo) {
      /* frames on the inside, seals, hinge arms, a horn for the ram */
      for (let i = 0; i <= n; i += 2)
        for (let j = 0; j < m; j++) {
          const p = I[i][j],
            q = I[i][j + 1],
            u = nrm(sub(p, Q[0][i][j])),
            w = 0.08;
          h.mat('white', 0.9).ext(
            [
              [-0.018, 0],
              [0.018, 0],
              [0.018, 0.006],
              [0.004, 0.006],
              [0.004, w],
              [0.03, w],
              [0.03, w + 0.006],
              [-0.004, w + 0.006],
              [-0.004, 0.006],
              [-0.018, 0.006],
            ],
            p,
            q,
            u,
            { cap: j === 0 || j === m - 1 },
          );
        }
      for (const j of [1, (m / 2) | 0, m - 1])
        for (let i = 0; i < n; i++)
          h.mat('white', 0.82).ext(
            [
              [-0.012, 0],
              [0.012, 0],
              [0.012, 0.05],
              [-0.012, 0.05],
            ],
            I[i][j],
            I[i + 1][j],
            nrm(sub(I[i][j], Q[0][i][j])),
            {},
          );
      h.mat('rubber').tube(
        I.map((r) => add(r[hg ? 0 : m], nrm(sub(r[0], Q[0][0][0])), 0.004)),
        0.014,
        5,
      );
      for (const f of o.arms || [0.12, 0.5, 0.88]) {
        const i = Math.round(f * n),
          p = I[i][e],
          q = I[i][hg ? m - 2 : 2],
          u = nrm(sub(p, Q[0][i][e]));
        h.mat('strut').plate(
          add(p, u, 0.03),
          sub(q, p),
          u,
          [
            [-0.02, -0.02],
            [len(sub(q, p)), -0.02],
            [len(sub(q, p)), 0.05],
            [0.12, 0.13],
            [0.02, 0.15],
            [-0.05, 0.1],
          ],
          [
            [
              [0.08, 0.02],
              [0.2, 0.02],
              [0.1, 0.08],
            ],
          ],
          0.03,
        );
        lug(h, add(p, u, 0.07), [0, 0, 1], 0.035, 0.07);
      }
      if (o.word) {
        const i = (n * 0.6) | 0,
          j = m >> 1,
          p = I[i][j],
          Y = sub(I[i][j + (hg ? 1 : -1)], p),
          X = sub(I[i + 1][j], p),
          u = nrm(sub(p, Q[0][i][j])),
          s = Hd.v.dot(crs(X, Y), u) > 0 ? 1 : -1;
        h.word(
          o.word[0],
          add(lp(lp(I[i][j], I[i + 1][j], 0.5), I[i][j + (hg ? 1 : -1)], 0.45), u, 0.004),
          mul(X, s),
          Y,
          o.word[1],
        );
      }
      h.mat('greenD').loom(
        [I[1][hg ? m - 1 : 1], I[(n / 2) | 0][hg ? m - 1 : 1], I[n - 1][hg ? m - 1 : 1]].map((p) =>
          add(p, [0, 1, 0], 0.075),
        ),
        0.012,
        4,
        { k: 6, n: 3 },
      );
    }
    return { a: V3(a[0], a[1] + 0.05, a[2]), d: V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize() };
  };
  /* ---------- the bays ---------- */
  const lampOf = (L) => (p, n) => {
    let s = 0;
    for (const l of L) {
      const x = l[0] - p[0],
        y = l[1] - p[1],
        z = l[2] - p[2],
        d2 = x * x + y * y + z * z + 0.04,
        d = Math.sqrt(d2);
      s += (l[3] * (0.22 + 0.78 * Math.max(0, (n[0] * x + n[1] * y + n[2] * z) / d))) / (0.35 + d2);
    }
    return Math.sqrt(Math.min(1, s));
  };
  const Z7 = [
    [-0.03, 0],
    [0.004, 0],
    [0.004, 0.062],
    [0.032, 0.062],
    [0.032, 0.066],
    [0, 0.066],
    [0, 0.004],
    [-0.03, 0.004],
  ];
  const IB = (w, d, t = 0.006) => [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, t],
    [t / 2, t],
    [t / 2, d - t],
    [w / 2, d - t],
    [w / 2, d],
    [-w / 2, d],
    [-w / 2, d - t],
    [-t / 2, d - t],
    [-t / 2, t],
    [-w / 2, t],
  ];
  Object.assign(Gr, { Z7, IB });
  /* wall with stiffeners standing on it. a: corner, u: along, v: up (vectors), nu/nv: how many each way, i: side it is seen from */
  const wall = (h, a, u, v, nu, nv, c = 'green', o = {}) => {
    const b = add(a, u),
      d = add(a, v),
      e = add(b, v),
      n = nrm(crs(u, v));
    h.mat(c).sheet(a, b, e, d);
    for (let i = 0; i <= nu; i++)
      h.mat(c, 0.85 + (i % 3) * 0.06).ext(o.sec || Z7, add(a, u, i / nu), add(d, u, i / nu), n, {});
    for (let i = 1; i < nv; i++)
      h.mat(c, 0.9).ext(
        [
          [-0.02, 0],
          [0.02, 0],
          [0.02, 0.03],
          [0.016, 0.03],
          [0.016, 0.004],
          [-0.02, 0.004],
        ],
        add(a, v, i / nv),
        add(b, v, i / nv),
        n,
        {},
      );
    return n;
  };
  /* bulkhead across the belly at z, cut to the shape of the skin; f: which way it looks */
  const bulk = (h, z, f, xm, top, n) => {
    const O = [
      [0, top],
      [0, under(0.01, z) + 0.05],
    ];
    for (let i = 1; i <= 9; i++) {
      const x = (xm * i) / 9;
      let y = under(x, z) + 0.05;
      if (i > 5 && y > -2.5) y = Math.min(y, -2.5);
      O.push([x, y]);
    }
    O.push([xm, top]);
    h.mat('green').plate([0, 0, z], [1, 0, 0], [0, 1, 0], O, [], 0.01, { k: 1 });
    for (let i = 0; i <= n; i++) {
      const x = 0.02 + (xm * i) / n;
      h.mat('green', 0.85 + (i % 3) * 0.06).ext(
        Z7,
        [x, under(Math.min(x, xm - 0.02), z) + 0.06, z + f * 0.005],
        [x, top, z + f * 0.005],
        [0, 0, f],
        {},
      );
    }
    for (const y of [-1.7, -2.5, -3.3]) {
      let x = xm;
      while (x > 0.5 && under(x, z) > y - 0.06) x -= 0.1;
      h.mat('green', 0.9).ext(
        [
          [-0.02, 0],
          [0.02, 0],
          [0.02, 0.03],
          [0.016, 0.03],
          [0.016, 0.004],
          [-0.02, 0.004],
        ],
        [0, y, z + f * 0.005],
        [x, y, z + f * 0.005],
        [0, 0, f],
        {},
      );
    }
  };
  const bottle = (h, a, b, r, c, o = {}) => {
    const l = len(sub(b, a));
    h.mat(c).rev(
      a,
      b,
      [
        [0, 0],
        [0.01, r * 0.5],
        [r * 0.35, r * 0.88],
        [r * 0.7, r],
        [l - r * 0.7, r],
        [l - r * 0.35, r * 0.88],
        [l - 0.01, r * 0.5],
        [l, 0],
      ],
      18,
      { smooth: true },
    );
    h.mat('steel');
    for (const f of [0.28, 0.72])
      h.rev(
        lp(a, b, f - 0.02),
        lp(a, b, f + 0.02),
        [
          [0, r],
          [0, r * 1.04],
          [l * 0.04, r * 1.04],
          [l * 0.04, r],
        ],
        18,
      );
    const d = nrm(sub(b, a));
    h.rev(
      b,
      add(b, d),
      [
        [-0.01, r * 0.18],
        [0.04, r * 0.18],
        [0.045, r * 0.28],
        [0.08, r * 0.28],
        [0.08, 0],
      ],
      8,
    );
    if (o.w !== undefined)
      h.word(o.w, add(lp(a, b, 0.5), o.n, r), o.x || d, crs(o.n, o.x || d), Math.min(l * 0.4, 0.26));
  };
  /* valve block with unions, plugs and a wire */
  const valve = (h, c, s, n, R) => {
    h.mat(R() < 0.5 ? 'alu' : 'aluD').box(c[0], c[1], c[2], s, s * 0.7, s * 0.8);
    const k = nrm(n),
      x = Hd.v.perp(k),
      y = crs(k, x);
    h.mat('cad').cyl(add(c, k, s * 0.3), add(c, k, s * 0.95), s * 0.22, 8);
    h.mat('black').cyl(add(c, k, s * 0.95), add(c, k, s * 1.15), s * 0.14, 7);
    for (let i = 0; i < 4; i++) {
      const p = add(add(add(c, x, (i % 2 ? 0.32 : -0.32) * s), y, (i < 2 ? 0.3 : -0.3) * s), k, s * 0.4);
      h.mat('steel').bolt(p, k, s * 0.09);
    }
  };
  /* everything inside the big bay, right half; the left half is its mirror with other fittings */
  const mainBay = (h, sd) => {
    const R = RNG(40 + sd),
      top = -1.32,
      L = [
        [0.7, -1.15, -2.2, 0.55],
        [2.4, -1.2, 0.6, 0.55],
        [0.7, -1.15, 2.4, 0.55],
        [2.2, -2.6, 3.7, 0.35],
      ],
      lf = lampOf(L);
    h.fx = (p, n) => {
      /* the deeper, the less of the sky; what looks down sees the ground */
      const d = clamp((p[1] + 4.3) / 3.4, 0, 1),
        e = Math.min(p[2] + 3.05, 4 - p[2]);
      return [mix(0.62, 0.2, d) * (0.72 + 0.28 * clamp(e / 0.5, 0, 1)) * (n[1] < -0.3 ? 1 : 0.72), lf(p, n)];
    };
    const x0 = 0,
      z0 = -3.04,
      z1 = 4,
      hull = (z, y, f) => {
        let a = Math.PI / 2 - 0.2,
          b = Math.PI;
        for (let i = 0; i < 18; i++) {
          const m = (a + b) / 2;
          belly(z, m)[1] > y ? (a = m) : (b = m);
        }
        return belly(z, (a + b) / 2)[0] - f;
      };
    /* roof: pressure floor with beams across and along */
    h.mat('green').sheet([x0, top, z1], [x0, top, z0], [3.12, top, z0], [3.12, top, z1]);
    for (let z = z0 + 0.2; z < z1; z += 0.508)
      h.mat('green', 0.9).ext(IB(0.07, 0.2), [0, top, z], [3.1, top, z], [0, -1, 0], {});
    for (const x of [0.5, 1.15, 1.9, 2.6])
      h.mat('green', 0.8).ext(IB(0.05, 0.1), [x, top, z0], [x, top, z1], [0, -1, 0], {});
    /* front wall is the rear spar, back wall holds the cabin pressure */
    bulk(h, z0, 1, 3.55, top, 10);
    bulk(h, z1, -1, 3.12, top, 9);
    /* side: frames of the hull with stringers, down to where the wing comes in */
    const ys = [top, -1.55, -1.9, -2.35, -2.8, -3.3, -3.75, -4.15];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 6; j++) {
        const a = mix(-0.98, z1, j / 6),
          b = mix(-0.98, z1, (j + 1) / 6),
          y = ys[i],
          w = ys[i + 1];
        h.mat('green', 0.95).sheet(
          [hull(a, y, 0.1), y, a],
          [hull(a, w, 0.1), w, a],
          [hull(b, w, 0.1), w, b],
          [hull(b, y, 0.1), y, b],
        );
      }
    for (let z = -0.98; z <= z1; z += 0.508)
      for (let i = 0; i < 7; i++)
        h.mat('green', 0.8).ext(
          Z7,
          [hull(z, ys[i], 0.105), ys[i], z],
          [hull(z, ys[i + 1], 0.105), ys[i + 1], z],
          [-1, 0.15, 0],
          {},
        );
    for (const y of [-1.2, -1.6, -2.05, -2.5, -3])
      h.mat('greenD').ext(
        [
          [-0.02, 0],
          [0.02, 0],
          [0.02, 0.028],
          [-0.02, 0.028],
        ],
        [hull(-0.98, y, 0.1), y, -0.98],
        [hull(z1, y, 0.1), y, z1],
        [-1, 0, 0],
        {},
      );
    /* beam between the two bays, the keel, with holes */
    const kb = [],
      nh = 8;
    for (let i = 0; i < nh; i++) {
      const z = 0.5 + i * 0.86,
        c = [];
      for (let k = 0; k < 10; k++) c.push([z + Math.cos((k / 10) * TAU) * 0.2, 0.6 + Math.sin((k / 10) * TAU) * 0.2]);
      kb.push(c);
    }
    h.mat('green').plate(
      [0.4, -4.3, z0],
      [0, 0, 1],
      [0, 1, 0],
      [
        [0, 0],
        [7.04, 0],
        [7.04, 1.2],
        [0, 1.2],
      ],
      kb,
      0.012,
      { k: 1 },
    );
    h.mat('green', 0.9).ext(IB(0.12, 0.06), [0.4, -3.1, z0], [0.4, -3.1, z1], [0, 1, 0], {});
    h.ext(IB(0.14, 0.05), [0.4, -4.36, z0], [0.4, -4.36, z1], [0, 1, 0], {});
    for (let z = z0 + 0.25; z < z1; z += 0.86) h.ext(Z7, [0.406, -4.3, z], [0.406, -3.1, z], [1, 0, 0], {});
    /* frame between the bay of the wing gear and that of the body gear: posts and a header, open between */
    h.mat('green', 0.85).ext(IB(0.12, 0.16), [0.4, -3.1, -1.03], [0.4, top, -1.03], [1, 0, 0], {});
    const rim = (z, a, b, w, d) => {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const u = mix(a, b, i / n),
          v = mix(a, b, (i + 1) / n);
        h.ext(IB(w, d), [u, under(u, z) + 0.03, z], [v, under(v, z) + 0.03, z], [0, 1, 0], {});
      }
    };
    rim(-1.03, 0.4, 3.3, 0.08, 0.16);
    h.ext(IB(0.1, 0.14), [2.95, under(2.95, -1) + 0.1, -1.03], [2.95, top, -1.03], [-1, 0, 0], {});
    /* edges of the openings */
    h.mat('greenD');
    rim(z0 + 0.05, 0.4, 3.3, 0.08, 0.1);
    rim(3.96, 0.4, 2.8, 0.06, 0.1);
    h.ext(IB(0.09, 0.12), [2.8, under(2.8, 0) + 0.05, -1], [2.8, under(2.8, 3) + 0.05, 3.95], [0, 1, 0], {});
    /* ---- plumbing: a bank of pipes along the roof, down the walls, across the front ---- */
    const co = ['steel', 'hydB', 'steel', 'hydY', 'hydG', 'steel', 'hydB', 'steel', 'hydY'],
      ba = ['hydB', 'yellow', 'red', 'green'];
    for (let i = 0; i < 9; i++) {
      const x = 1.28 + i * 0.062,
        y = top - 0.235 - (i % 3) * 0.004,
        r = [0.016, 0.02, 0.0125][i % 3],
        ye = -1.6 - ((i * 7) % 5) * 0.32;
      h.pipe(
        [
          [x, ye, z0 + 0.09],
          [x, y, z0 + 0.09],
          [x, y, -0.4 + i * 0.03],
          [x + 0.12, y, -0.1 + i * 0.03],
          [x + 0.12, y, z1 - 0.1],
          [x + 0.12, -1.5 - ((i * 5) % 6) * 0.26, z1 - 0.1],
        ],
        r,
        co[i],
        { band: ba[i % 4], r: 0.06, n: 7 },
      );
    }
    for (let z = z0 + 0.3; z < z1 - 0.1; z += 0.508) {
      const o = z > -0.2 ? 0.12 : 0;
      h.mat('blue', 0.9).box(1.53 + o, top - 0.235, z - 0.1, 0.6, 0.03, 0.022);
      h.mat('alu').box(1.53 + o, top - 0.213, z - 0.1, 0.62, 0.006, 0.03);
      h.mat('steel');
      for (const e of [-0.28, -0.1, 0.1, 0.28]) h.bolt([1.53 + o + e, top - 0.25, z - 0.1], [0, -1, 0], 0.008);
    }
    /* pipes on the front wall */
    for (let i = 0; i < 6; i++) {
      const y = -1.25 - i * 0.075;
      h.pipe(
        [
          [0.5, y - 0.4, z0 + 0.1],
          [0.5 + i * 0.04, y, z0 + 0.1],
          [2.7 - i * 0.05, y, z0 + 0.1],
          [2.7 - i * 0.05, -2.5 - i * 0.1, z0 + 0.1],
          [3.2, -2.55 - i * 0.1, z0 + 0.12],
        ],
        [0.018, 0.0125, 0.015][i % 3],
        co[(i + 3) % 9],
        { band: ba[(i + 1) % 4], n: 7 },
      );
    }
    for (const x of [0.9, 1.5, 2.1]) {
      h.mat('blue', 0.9).box(x, -1.44, z0 + 0.1, 0.022, 0.5, 0.03);
      h.mat('steel').bolt([x, -1.22, z0 + 0.115], [0, 0, 1], 0.009);
      h.bolt([x, -1.66, z0 + 0.115], [0, 0, 1], 0.009);
    }
    /* reservoir, accumulators, filters */
    bottle(h, [2.35, -1.62, 1.7], [2.35, -1.62, 2.75], 0.23, 'white', {
      w: sd > 0 ? 2 : 3,
      n: [-0.55, -0.83, 0],
      x: [0, 0, -1],
    });
    for (const z of [1.98, 2.47])
      h.mat('alu').rev(
        [2.35, -1.62, z - 0.02],
        [2.35, -1.62, z + 0.02],
        [
          [0, 0.232],
          [0, 0.245],
          [0.04, 0.245],
          [0.04, 0.232],
        ],
        18,
      );
    bottle(h, [0.6, -2.55, -2.75], [0.6, -1.75, -2.75], 0.095, 'red', { w: 8, n: [0.4, 0, 0.92], x: [0.92, 0, -0.4] });
    bottle(h, [0.85, -2.55, -2.8], [0.85, -1.85, -2.8], 0.075, 'blue');
    bottle(h, [2.75, -2.9, 0.1], [2.75, -2.2, 0.1], 0.085, 'yellow');
    for (let i = 0; i < 3; i++) {
      const p = [2.0 + i * 0.2, -1.95, z1 - 0.17];
      h.mat('alu').box(p[0], p[1] + 0.03, p[2], 0.15, 0.09, 0.13);
      h.mat(i === 1 ? 'hydB' : 'aluD').rev(
        add(p, [0, -0.01, 0]),
        add(p, [0, -0.36, 0]),
        [
          [0, 0.05],
          [0.02, 0.058],
          [0.28, 0.058],
          [0.33, 0.035],
          [0.35, 0],
        ],
        14,
        { smooth: 0.7 },
      );
      h.mat('red').cyl(add(p, [0, 0.07, 0]), add(p, [0, 0.11, 0]), 0.014, 6);
      h.pipe([add(p, [-0.05, 0.05, 0]), add(p, [-0.05, 0.3, 0]), [p[0] - 0.05, -1.35, z1 - 0.12]], 0.0125, 'steel', {});
    }
    /* valves with their short pipes */
    for (let i = 0; i < 9; i++) {
      const f = i < 5,
        c = f
          ? [0.95 + i * 0.36, -2.12 - (i % 2) * 0.3, z0 + 0.13]
          : [0.52, -1.5 - ((i * 3) % 4) * 0.3, -0.5 + (i - 5) * 1.05],
        n = f ? [0, 0, 1] : [1, 0, 0],
        s = 0.1 + R() * 0.06;
      valve(h, c, s, n, R);
      for (const e of [-1, 1])
        h.pipe(
          [
            add(c, [f ? e * s * 0.4 : 0, s * 0.3, f ? 0 : e * s * 0.4]),
            add(c, [f ? e * s * 0.6 : 0, 0.22, f ? 0 : e * s * 0.6]),
            add(c, [f ? e * s : 0, 0.42 + R() * 0.2, f ? -0.02 : e * s]),
          ],
          0.0095,
          co[(i * 2 + (e > 0 ? 1 : 0)) % 9],
          { r: 0.03, n: 5 },
        );
      h.loom(
        [
          add(c, n, s * 1.1),
          add(add(c, n, s * 1.4), [0.05, 0.12, 0]),
          add(c, f ? [0.16, 0.5, 0.03] : [0.03, 0.5, 0.16]),
        ],
        0.008,
        3,
        { k: 5, n: 3 },
      );
    }
    /* flap drive: motor with gearbox on the front wall, shafts to both sides */
    if (sd > 0) {
      h.mat('aluD').box(0.0, -2.75, z0 + 0.3, 0.5, 0.36, 0.4, 0.1);
      h.mat('steel').rev(
        [0, -2.75, z0 + 0.45],
        [0, -2.75, z0 + 0.95],
        [
          [0, 0.17],
          [0.02, 0.19],
          [0.1, 0.19],
          [0.12, 0.15],
          [0.4, 0.15],
          [0.42, 0.1],
          [0.5, 0.1],
          [0.5, 0],
        ],
        18,
      );
    }
    h.mat('steel').cyl([0.25, -2.75, z0 + 0.28], [3.7, -2.62, z0 + 0.28], 0.032, 10);
    for (const x of [1.1, 2.2, 3.1]) {
      h.mat('alu').rev(
        [x - 0.03, -2.72, z0 + 0.28],
        [x + 0.03, -2.72, z0 + 0.28],
        [
          [0, 0.034],
          [0, 0.07],
          [0.06, 0.07],
          [0.06, 0.034],
        ],
        12,
      );
      h.box(x, -2.72, z0 + 0.14, 0.05, 0.06, 0.24);
    }
    /* hot air duct in its silver jacket */
    h.mat('foil').k = 5;
    h.tube(
      Hd.curve(
        [
          [0.62, -1.42, z0 + 0.1],
          [0.62, -1.42, -1.6],
          [0.66, -1.45, 0.6],
          [0.62, -1.42, 2.6],
          [0.62, -1.42, z1],
        ],
        6,
      ),
      0.13,
      14,
    );
    h.k = 0;
    h.mat('steel');
    for (let z = z0 + 0.6; z < z1; z += 1.1)
      h.rev(
        [0.63, -1.43, z - 0.018],
        [0.63, -1.43, z + 0.018],
        [
          [0, 0.128],
          [0, 0.142],
          [0.036, 0.142],
          [0.036, 0.128],
        ],
        16,
      );
    /* looms: thick along the hull side, others across the roof and down to boxes */
    const lo = (P, r, n, f) => {
      h.loom(P, r, n, { k: 4, every: 0.3 });
      const Q = Hd.curve(P, 4);
      for (let i = 2; i < Q.length - 1; i += 4) h.clip(Q[i], sub(Q[i + 1], Q[i]), f, r);
    };
    for (let k = 0; k < 3; k++) {
      const y = -1.12 - k * 0.3,
        P = [];
      for (let i = 0; i <= 8; i++) {
        const z = mix(-0.9, z1 - 0.1, i / 8);
        P.push([hull(z, y, 0.2) + (i % 2) * 0.02, y - 0.02 * (i % 2), z]);
      }
      lo(P, [0.034, 0.024, 0.028][k], [9, 6, 7][k], [1, 0, 0]);
    }
    lo(
      [
        [0.9, top - 0.13, z0 + 0.3],
        [0.92, top - 0.15, -1.6],
        [0.9, top - 0.13, 0],
        [0.94, top - 0.15, 1.6],
        [0.9, top - 0.13, z1 - 0.2],
      ],
      0.032,
      8,
      [0, 1, 0],
    );
    lo(
      [
        [1.05, top - 0.13, z0 + 0.3],
        [1.03, top - 0.14, -1.2],
        [1.06, top - 0.13, 0.9],
        [1.03, top - 0.14, 2.6],
        [1.05, top - 0.13, z1 - 0.2],
      ],
      0.022,
      6,
      [0, 1, 0],
    );
    lo(
      [
        [3.0, -1.3, z0 + 0.1],
        [2.85, -1.95, z0 + 0.1],
        [2.9, -2.6, z0 + 0.1],
        [2.8, -3.3, z0 + 0.1],
      ],
      0.026,
      8,
      [0, 0, -1],
    );
    lo(
      [
        [0.7, -1.2, z1 - 0.1],
        [0.75, -1.9, z1 - 0.1],
        [0.7, -2.6, z1 - 0.1],
        [0.8, -3.4, z1 - 0.1],
      ],
      0.024,
      8,
      [0, 0, 1],
    );
    /* junction boxes with plugs */
    for (const [x, y, z, n] of [
      [1.3, -2.9, z1 - 0.09, -1],
      [1.75, -2.85, z1 - 0.09, -1],
      [1.6, -3.2, z0 + 0.09, 1],
    ]) {
      h.mat(n > 0 ? 'grey' : 'white').box(x, y, z, 0.34, 0.26, 0.13, 0.05);
      h.word(n > 0 ? 9 : 11, [x, y + 0.06, z + n * 0.066], [n, 0, 0], [0, 1, 0], 0.16);
      for (let i = 0; i < 4; i++) {
        const p = [x - 0.12 + i * 0.08, y - 0.13, z];
        h.mat('cad').cyl(p, add(p, [0, -0.045, 0]), 0.02, 8);
        h.loom(
          [add(p, [0, -0.04, 0]), add(p, [0.01, -0.16, 0.01 * n]), add(p, [0.05 - i * 0.03, -0.32, -0.03 * n])],
          0.011,
          4,
          { k: 4, n: 3 },
        );
      }
    }
    /* steering cables with pulleys */
    for (let i = 0; i < 4; i++) {
      const x = 0.47 + i * 0.05,
        y = top - 0.33;
      h.mat('steel').cyl([x, y, z0 + 0.05], [x, y, z1 - 0.05], 0.004, 4);
      for (const z of [-1.2, 1.4])
        h.mat('honey', 0.8).rev(
          [x - 0.012, y + 0.045, z],
          [x + 0.012, y + 0.045, z],
          [
            [0, 0],
            [0, 0.05],
            [0.006, 0.043],
            [0.018, 0.043],
            [0.024, 0.05],
            [0.024, 0],
          ],
          14,
        );
    }
    for (const z of [-1.2, 1.4]) h.mat('alu').box(0.55, top - 0.25, z, 0.26, 0.012, 0.08);
    /* lamps, plates, uplocks */
    for (const l of L.slice(0, 3)) {
      h.mat('grey').box(l[0], l[1] + 0.09, l[2], 0.22, 0.05, 0.12);
      const f = h.fx;
      h.fx = () => [1, 1];
      h.mat('lamp').rev(
        [l[0], l[1] + 0.065, l[2]],
        [l[0], l[1] - 0.1, l[2]],
        [
          [0, 0.055],
          [0.02, 0.05],
          [0.04, 0.03],
          [0.045, 0],
        ],
        12,
        { smooth: true },
      );
      h.fx = f;
    }
    h.word(0, [1.0, -2.95, z0 + 0.012], [1, 0, 0], [0, 1, 0], 0.3);
    h.word(1, [2.4, -3.45, z0 + 0.012], [1, 0, 0], [0, 1, 0], 0.34);
    h.word(10, [1.9, -3.5, z1 - 0.012], [-1, 0, 0], [0, 1, 0], 0.36);
    h.word(4, [0.413, -3.7, 0.4], [0, 0, 1], [0, 1, 0], 0.24);
    h.word(7, [0.413, -3.25, -1.7], [0, 0, 1], [0, 1, 0], 0.22);
    /* bearings of the body leg: two posts from the roof */
    for (const s of [-1, 1]) {
      const x = 1.9 + s * 0.78;
      h.mat('greenD').plate(
        [x, -2.2, 3.35],
        [0, 0, 1],
        [0, 1, 0],
        [
          [-0.16, -0.14],
          [0.16, -0.14],
          [0.3, 1.32],
          [-0.3, 1.32],
        ],
        [
          [
            [-0.08, 0.35],
            [0.08, 0.35],
            [0.14, 0.95],
            [-0.14, 0.95],
          ],
        ],
        0.05,
      );
      h.mat('steel').rev(
        [x - 0.05, -2.2, 3.35],
        [x + 0.05, -2.2, 3.35],
        [
          [0, 0.07],
          [0, 0.13],
          [0.1, 0.13],
          [0.1, 0.07],
        ],
        18,
      );
      for (let i = 0; i < 6; i++)
        h.bolt([x + s * 0.028, -2.2 + Math.cos(i) * 0.16 + 0.03, 3.35 + Math.sin(i) * 0.13], [s, 0, 0], 0.012);
    }
    h.mat('greenD').box(1.9, -1.42, 1.25, 0.5, 0.14, 0.16);
    h.ext(IB(0.12, 0.3), [1.75, top, 1.25], [1.75, -1.4, 1.25], [0, 0, 1], {});
    h.ext(IB(0.12, 0.3), [2.05, top, 1.25], [2.05, -1.4, 1.25], [0, 0, 1], {});
    h.box(1.48, -1.2, 1.9, 0.12, 0.42, 0.16);
    h.fx = null;
  };
  /* the slot in the wing the leg folds into, right side */
  const wingBay = (h) => {
    const [tx, , tz] = LEG[4].T,
      L = [
        [4.6, -1.35, -0.9, 0.3],
        [3.5, -1.4, -1.3, 0.35],
      ],
      lf = lampOf(L);
    h.fx = (p, n) => [mix(0.6, 0.24, clamp((p[1] + 2.4) / 1.2, 0, 1)), lf(p, n)];
    const P = (al, pe) => [tx - 0.866 * al - 0.5 * pe, tz - 0.5 * al + 0.866 * pe],
      dn = (a, p) => {
        const q = P(a, p);
        return [q[0], wsk(q[0], q[1], 0) + 0.012, q[1]];
      },
      up = (a, p) => {
        const q = P(a, p);
        return [q[0], wsk(q[0], q[1], 1) - 0.07, q[1]];
      },
      A = [-0.6, 0, 0.6, 1.2, 1.8, 2.4];
    for (const s of [-1, 1]) {
      const e = s * 0.66;
      for (let i = 0; i < 5; i++) {
        const q = [dn(A[i], e), dn(A[i + 1], e), up(A[i + 1], e), up(A[i], e)];
        s > 0 ? h.mat('green').sheet(q[1], q[0], q[3], q[2]) : h.mat('green').sheet(...q);
        const n = nrm(sub([...P(0, 0)].length ? [P(0, 0)[0], 0, P(0, 0)[1]] : 0, [P(0, e)[0], 0, P(0, e)[1]]));
        h.mat('green', 0.85).ext(Z7, dn(A[i] + 0.05, e), up(A[i] + 0.05, e), n, {});
        h.ext(Z7, dn(A[i] + 0.35, e), up(A[i] + 0.35, e), n, {});
      }
      /* ledge between wall and edge of the opening */
      for (let i = 0; i < 5; i++) {
        const q = [dn(A[i], e), dn(A[i + 1], e), dn(A[i + 1], s * 0.47), dn(A[i], s * 0.47)];
        s > 0 ? h.mat('greenD').face(q) : h.mat('greenD').face(q.reverse());
      }
    }
    for (let i = 0; i < 5; i++)
      h.mat('green', 0.9).sheet(up(A[i], -0.66), up(A[i + 1], -0.66), up(A[i + 1], 0.66), up(A[i], 0.66));
    for (let a = -0.45; a < 2.4; a += 0.35)
      h.mat('green', 0.8).ext(IB(0.05, 0.09), up(a, -0.66), up(a, 0.66), [0, -1, 0], {});
    {
      const q = [dn(-0.6, -0.66), dn(-0.6, 0.66), up(-0.6, 0.66), up(-0.6, -0.66)];
      h.mat('green').sheet(...q.reverse());
    }
    /* bearings of the trunnion */
    const ax = [Math.sin(A30), 0, -Math.cos(A30)];
    for (const a of [-0.6, 0.97]) {
      const c = [tx + ax[0] * a * 0.98, -1.75, tz + ax[2] * a * 0.98];
      h.mat('greenD').plate(
        c,
        [0.866, 0, 0.5],
        [0, 1, 0],
        [
          [-0.17, -0.15],
          [0.17, -0.15],
          [0.26, 0.42],
          [-0.26, 0.42],
        ],
        [],
        0.06,
      );
      h.mat('steel').rev(
        add(c, ax, -0.05),
        add(c, ax, 0.05),
        [
          [0, 0.075],
          [0, 0.13],
          [0.1, 0.13],
          [0.1, 0.075],
        ],
        16,
      );
    }
    /* pipes and wires along both sides */
    const co = ['hydB', 'steel', 'hydY', 'steel', 'hydG'];
    for (let i = 0; i < 5; i++) {
      const f = (a) => {
        const q = P(a, -0.6 + (i % 2) * 0.03);
        return [q[0], mix(wsk(q[0], q[1], 0), wsk(q[0], q[1], 1), 0.42 + i * 0.1), q[1]];
      };
      h.pipe([f(-0.5), f(0.4), f(1.3), f(2.4)], [0.0125, 0.016][i % 2], co[i], {
        band: ['yellow', 'red', 'hydB', 'green'][i % 4],
        n: 6,
      });
    }
    for (const a of [0.1, 0.75, 1.4, 2]) {
      const q = P(a, -0.6);
      h.mat('blue', 0.9).box(q[0], mix(wsk(q[0], q[1], 0), wsk(q[0], q[1], 1), 0.62), q[1], 0.03, 0.34, 0.03);
    }
    const W = (a, o) => {
      const q = P(a, 0.58);
      return [q[0], mix(wsk(q[0], q[1], 0), wsk(q[0], q[1], 1), o), q[1]];
    };
    h.loom([W(-0.5, 0.72), W(0.3, 0.7), W(1, 0.74), W(1.7, 0.7), W(2.4, 0.72)], 0.03, 10, { k: 5 });
    h.loom([W(-0.5, 0.55), W(0.4, 0.57), W(1.2, 0.53), W(2.4, 0.56)], 0.02, 7, { k: 5 });
    for (const a of [0, 0.6, 1.2, 1.8]) h.clip(W(a, 0.71), [-0.866, 0, -0.5], [-0.5, 0, 0.866], 0.03);
    valve(h, add(W(0.7, 0.35), [0, 0, -0.02]), 0.12, [0.5, 0, -0.866], RNG(4));
    valve(h, add(W(1.6, 0.35), [0, 0, -0.02]), 0.1, [0.5, 0, -0.866], RNG(5));
    h.fx = null;
  };
  const noseBay = (h) => {
    const z0 = -28.92,
      z1 = -24.46,
      top = -1.78,
      hw = 0.8,
      L = [
        [0.5, -2.0, -28.2, 0.4],
        [-0.5, -2.0, -26.6, 0.4],
        [0.45, -2.1, -24.8, 0.35],
      ],
      lf = lampOf(L),
      R = RNG(3);
    h.fx = (p, n) => [mix(0.62, 0.22, clamp((p[1] + 3.8) / 1.9, 0, 1)) * (n[1] < -0.3 ? 1 : 0.75), lf(p, n)];
    h.mat('green').sheet([-hw, top, z0], [hw, top, z0], [hw, top, z1], [-hw, top, z1]);
    for (let z = z0 + 0.15; z < z1; z += 0.508)
      h.mat('green', 0.88).ext(IB(0.06, 0.12), [-hw, top, z], [hw, top, z], [0, -1, 0], {});
    for (const x of [-0.45, 0, 0.45])
      h.mat('green', 0.8).ext(IB(0.04, 0.07), [x, top, z0], [x, top, z1], [0, -1, 0], {});
    const yb = (z) => under(0.74, z) + 0.02;
    for (const s of [-1, 1]) {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = mix(z0, z1, i / n),
          b = mix(z0, z1, (i + 1) / n),
          q = [
            [s * hw, yb(a), a],
            [s * hw, yb(b), b],
            [s * hw, top, b],
            [s * hw, top, a],
          ];
        h.mat('green');
        s < 0 ? h.sheet(q[1], q[0], q[3], q[2]) : h.sheet(...q);
        h.mat('green', 0.84).ext(Z7, [s * hw, yb(a + 0.05), a + 0.05], [s * hw, top, a + 0.05], [-s, 0, 0], {});
        h.mat('greenD').face(
          s > 0
            ? [
                [s * hw, yb(a), a],
                [0.735 * s, yb(a) - 0.015, a],
                [0.735 * s, yb(b) - 0.015, b],
                [s * hw, yb(b), b],
              ]
            : [
                [s * hw, yb(a), a],
                [s * hw, yb(b), b],
                [0.735 * s, yb(b) - 0.015, b],
                [0.735 * s, yb(a) - 0.015, a],
              ],
        );
      }
      for (const y of [-2.2, -2.65, -3.1])
        h.mat('greenD').ext(
          [
            [-0.018, 0],
            [0.018, 0],
            [0.018, 0.024],
            [-0.018, 0.024],
          ],
          [s * hw, y, z0],
          [s * hw, y, z1],
          [-s, 0, 0],
          {},
        );
    }
    wall(h, [-hw, yb(z0), z0], [2 * hw, 0, 0], [0, top - yb(z0), 0], 5, 3, 'green');
    wall(h, [hw, yb(z1), z1], [-2 * hw, 0, 0], [0, top - yb(z1), 0], 5, 3, 'green');
    const co = ['hydB', 'steel', 'hydY', 'steel', 'hydG'];
    for (let i = 0; i < 5; i++) {
      const y = top - 0.18 - i * 0.055,
        x = 0.72;
      h.pipe(
        [
          [x, y - 0.5, z0 + 0.1],
          [x, y, z0 + 0.12],
          [x, y, z1 - 0.12],
          [x - 0.3 - i * 0.05, y - 0.1, z1 - 0.1],
        ],
        [0.0125, 0.015][i % 2],
        co[i],
        { band: ['yellow', 'red', 'hydB', 'green'][i % 4], n: 6 },
      );
    }
    for (let z = z0 + 0.4; z < z1; z += 0.508) h.mat('blue', 0.9).box(0.725, top - 0.29, z, 0.03, 0.3, 0.022);
    const lo = (P, r, n, f) => {
      h.loom(P, r, n, { k: 4, every: 0.3 });
      const Q = Hd.curve(P, 4);
      for (let i = 2; i < Q.length - 1; i += 4) h.clip(Q[i], sub(Q[i + 1], Q[i]), f, r);
    };
    lo(
      [
        [-0.72, -2.0, z0 + 0.1],
        [-0.71, -2.02, -27.8],
        [-0.72, -2.0, -26.7],
        [-0.71, -2.02, -25.6],
        [-0.72, -2.0, z1 - 0.1],
      ],
      0.03,
      10,
      [-1, 0, 0],
    );
    lo(
      [
        [-0.72, -2.32, z0 + 0.1],
        [-0.72, -2.3, -27.4],
        [-0.72, -2.34, -26],
        [-0.72, -2.32, z1 - 0.1],
      ],
      0.02,
      7,
      [-1, 0, 0],
    );
    lo(
      [
        [-0.25, top - 0.14, z0 + 0.1],
        [-0.27, top - 0.15, -27.3],
        [-0.25, top - 0.14, -26],
        [-0.27, top - 0.15, z1 - 0.1],
      ],
      0.024,
      8,
      [0, 1, 0],
    );
    lo(
      [
        [0.3, top - 0.14, z0 + 0.1],
        [0.28, top - 0.15, -27.5],
        [0.31, top - 0.14, -26.2],
        [0.29, top - 0.15, z1 - 0.1],
      ],
      0.03,
      9,
      [0, 1, 0],
    );
    lo(
      [
        [0.55, -3.0, z0 + 0.1],
        [0.35, -2.5, z0 + 0.09],
        [-0.1, -2.35, z0 + 0.1],
        [-0.5, -2.55, z0 + 0.09],
        [-0.62, -3.05, z0 + 0.1],
      ],
      0.024,
      8,
      [0, 0, -1],
    );
    lo(
      [
        [0.5, -2.1, z1 - 0.1],
        [0.2, -2.25, z1 - 0.1],
        [-0.15, -2.1, z1 - 0.1],
        [-0.2, -2.7, z1 - 0.1],
        [-0.15, -3.3, z1 - 0.1],
      ],
      0.026,
      8,
      [0, 0, 1],
    );
    /* a bank of pipes under the roof, over to the left wall */
    for (let i = 0; i < 6; i++) {
      const x = -0.02 + i * 0.045;
      h.pipe(
        [
          [x, top - 0.5 - i * 0.1, z1 - 0.1],
          [x, top - 0.16, z1 - 0.12],
          [x, top - 0.16, -27.6 + i * 0.07],
          [-0.7, top - 0.16 - i * 0.004, -27.6 + i * 0.07],
          [-0.735, -2.9 - (i % 3) * 0.1, -27.6 + i * 0.07],
        ],
        [0.0125, 0.015, 0.011][i % 3],
        ['hydB', 'hydY', 'steel', 'hydG', 'hydB', 'steel'][i],
        { band: ['yellow', 'red', 'green'][i % 3], n: 6 },
      );
    }
    for (let z = -27.2; z < z1; z += 0.508) h.mat('blue', 0.9).box(0.09, top - 0.16, z, 0.32, 0.026, 0.02);
    bottle(h, [-0.6, -2.62, -28.6], [-0.6, -2.62, -28.05], 0.075, 'blue');
    bottle(h, [0.58, -2.75, -24.75], [0.58, -2.1, -24.75], 0.07, 'red', {
      w: 8,
      n: [-0.7, 0, -0.7],
      x: [0.7, 0, -0.7],
    });
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1,
        c = [s * 0.7, -2.72 - (i % 3) * 0.12, -28.3 + i * 0.62],
        w = 0.08 + R() * 0.04;
      valve(h, c, w, [-s, 0, 0], R);
      for (const e of [-1, 1])
        h.pipe(
          [add(c, [0, w * 0.3, e * w * 0.4]), add(c, [0, 0.2, e * w * 0.6]), add(c, [0, 0.42, e * w])],
          0.008,
          co[(i * 2 + (e > 0 ? 1 : 0)) % 5],
          { r: 0.03, n: 5 },
        );
    }
    h.mat('white').box(-0.4, -2.35, z1 - 0.1, 0.34, 0.26, 0.12, 0.05);
    h.word(11, [-0.4, -2.3, z1 - 0.165], [-1, 0, 0], [0, 1, 0], 0.16);
    for (const l of L) {
      h.mat('grey').box(l[0] + Math.sign(l[0]) * 0.1, l[1] + 0.05, l[2], 0.06, 0.12, 0.2);
      const f = h.fx;
      h.fx = () => [1, 1];
      h.mat('lamp').rev(
        [l[0] + Math.sign(l[0]) * 0.07, l[1], l[2]],
        [l[0] - Math.sign(l[0]), l[1], l[2]],
        [
          [0, 0.05],
          [0.02, 0.045],
          [0.04, 0.025],
          [0.045, 0],
        ],
        12,
        { smooth: true },
      );
      h.fx = f;
    }
    /* bearings */
    for (const s of [-1, 1]) {
      h.mat('greenD').box(s * 0.7, LEG[0].T[1] + 0.05, -25.2, 0.18, 0.36, 0.42, 0.1);
      h.mat('steel').rev(
        [s * 0.6, LEG[0].T[1], -25.2],
        [s * 0.66, LEG[0].T[1], -25.2],
        [
          [0, 0.07],
          [0, 0.12],
          [0.06, 0.12],
          [0.06, 0.07],
        ],
        16,
      );
      h.mat('greenD').box(s * 0.55, -2.08, -26.95, 0.46, 0.16, 0.18);
    }
    h.word(1, [-0.79, -3.0, -27], [0, 0, -1], [0, 1, 0], 0.3);
    h.word(4, [0.79, -3.05, -26.4], [0, 0, 1], [0, 1, 0], 0.22);
    h.word(0, [0.0, -2.5, z0 + 0.012], [1, 0, 0], [0, 1, 0], 0.26);
    h.fx = null;
  };
  /* ---------- put together ---------- */
  const MESH = { near: [], far: [], bay: [], dark: [], door: [], doorF: [] };
  Gr.M = MESH;
  Gr.make = (P) => {
    const R = (Gr.rig = new Hd.Rig(256)),
      m = Hd.mat();
    const put = (g, geo, c, r, k) => {
      const o = R.mesh(geo, m, c, r);
      o.castShadow = o.receiveShadow = true;
      o.userData.fz = o.userData.hd = 1;
      g.add(o);
      MESH[k].push(o);
      return o;
    };
    Jet.gear = [];
    Jet.anim.wheel = [];
    let nt = 0;
    LEG.forEach((L, i) => {
      const g = new THREE.Group(),
        sx = i === 1 || i === 3 ? -1 : 1;
      g.position.set(...L.T);
      P[i ? 'fusM' : 'fusF'].add(g);
      const B = (L.B = bones(R, NM)),
        f = i === 0 ? noseLeg : i < 3 ? bodyLeg : wingLeg;
      for (const lo of [0, 1]) {
        const h = new Hd.Hard(sx);
        h.R = RNG(60 + i);
        L.fo = null;
        f(h, L, B, lo);
        nt += lo ? 0 : h.tris;
        const o = put(g, h.geo(true), [L.T[0], (L.T[1] - 6) / 2, L.T[2]], 5, lo ? 'far' : 'near');
        o.position.set(-L.T[0], DY - L.T[1], -L.T[2]);
        o.userData.leg = i;
        o.castShadow = !!lo;
        o.userData.lite = lo;
      }
      L.sx = sx;
      /* the mirror of the points the rig works with */
      if (sx < 0) {
        const mi = (v) => v && (v.x = -v.x);
        for (const q of L.fo) [q.p, q.q, q.h, q.k, q.h0].forEach(mi);
        for (const k of ['ac', 'ti']) if (L[k]) [L[k].p, L[k].q, L[k].h].forEach(mi);
        if (L.sc) [L.sc.a, L.sc.b, L.sc.k, L.sc.h].forEach(mi);
      }
      L.tv = V3(...L.T);
      L.nv = V3(...L.n);
      const o = { g, ax: 'x', an: 0, y: L.T[1] };
      Jet.gear.push(o);
      for (let k = 0; k < (i ? 4 : 2); k++)
        Jet.anim.wheel.push({ rotation: { x: 0 }, userData: {}, leg: i, b: B.wh[k] });
    });
    /* doors: [name, x0, x1, z0, z1, hinge, angle, kind] kind 0: closes again when the legs are down, 1: stays open with them */
    for (const [w, D] of [
      [
        'fusF',
        [
          [0.012, 0.732, -28.88, -26.03, 1, 1.52, 0, { n: 8, m: 4, word: [10, 0.26], paint: 'bellyN' }],
          [0.012, 0.732, -26.01, -24.52, 1, 1.5, 1, { n: 6, m: 4, arms: [0.2, 0.8], paint: 'bellyN' }],
        ],
      ],
      [
        'fusM',
        [
          [0.43, 2.75, -0.97, 2.64, 1, 1.5, 0, { n: 8, m: 7, word: [10, 0.36] }],
          [0.43, 2.75, 2.66, 3.91, 1, 1.45, 1, { n: 4, m: 7, arms: [0.2, 0.8] }],
          [0.43, 0, -3.05, -1.09, 0, -1.5, 0, { n: 6, m: 12, top: -2.44, word: [1, 0.36] }],
        ],
      ],
    ]) {
      const hs = [0, 1].map(() => [new Hd.Hard(1), new Hd.Hard(-1)]);
      for (const d of D)
        for (const s of [1, -1]) {
          const b = R.bone(),
            q = [0, 1].map((lo) => door(hs[lo][s > 0 ? 0 : 1], b, d[0], d[1], d[2], d[3], d[4], lo, d[7]))[0];
          q.a.x *= s;
          q.d.x *= s;
          DOOR.push({ b, a: q.a, d: q.d, an: d[5] * s, k: d[6], w: w === 'fusF' ? 0 : d[4] ? 1 : 2 });
        }
      const c = w === 'fusF' ? [0, -4, -26.7] : [0, -4.4, 0.4],
        r = w === 'fusF' ? 3 : 6.5;
      for (const lo of [0, 1])
        for (const h of hs[lo])
          ((nt += lo ? 0 : h.tris), ((e) => ((e.position.y = DY), (e.userData.lite = lo)))(put(P[w], h.geo(true), c, r, lo ? 'doorF' : 'door')));
    }
    /* the doors on the wing legs move with them, but they are still seen when the legs are in: they close the slots in the wings */
    for (const s of [1, -1])
      for (const lo of [0, 1]) {
        const h = new Hd.Hard(s),
          c = Math.cos(A30),
          q = Math.sin(A30);
        h.b = LEG[s > 0 ? 4 : 3].B.leg;
        strutDoor(h, 5.5, -0.1, [q, 0, -c], [c, 0, q], lo);
        nt += lo ? 0 : h.tris;
        const e = put(P[s > 0 ? 'wiR' : 'wiL'], h.geo(true), [s * 4.6, -3, -0.4], 3.4, lo ? 'doorF' : 'door');
        e.position.y = DY;
        e.userData.lite = lo;
      }
    /* bays */
    const st = (p, h) => {
      nt += h.tris;
      const ge = h.geo();
      if (p !== 'wiL' && p !== 'wiR') {
        /* nothing of a bay may stand out of the skin */
        const V = ge.attributes.position;
        for (let i = 0; i < V.count; i++) {
          const z = V.getZ(i);
          let x = V.getX(i);
          if (p === 'fusF') {
            const w = belly(z, Math.PI * 0.62)[0] - 0.05;
            if (Math.abs(x) > w) V.setX(i, (x = Math.sign(x) * w));
          }
          const y = under(Math.min(Math.abs(x), 3.4), z) + 0.035;
          if (V.getY(i) < y) V.setY(i, y);
        }
      }
      const o = Hd.static(ge);
      o.castShadow = false;
      o.position.y = DY;
      P[p].add(o);
      MESH.bay.push(o);
    };
    {
      const h = new Hd.Hard(1);
      noseBay(h);
      st('fusF', h);
      for (const s of [1, -1]) {
        const a = new Hd.Hard(s);
        mainBay(a, s);
        st('fusM', a);
        const b = new Hd.Hard(s);
        wingBay(b);
        st(s > 0 ? 'wiR' : 'wiL', b);
      }
      /* seen from far: just dark hollows */
      const dk = (p, x, y, z, w, e, d) => {
        const o = new THREE.Mesh(
          new THREE.BoxGeometry(w, e, d),
          (Jet.M.well ??= new THREE.MeshStandardMaterial({ color: '#3a3e28', roughness: 1, side: THREE.BackSide })),
        );
        o.position.set(x, y, z);
        o.userData.fz = 1;
        P[p].add(o);
        o.userData.lite = 1;
        o.userData.lite = 1;
        MESH.dark.push(o);
      };
      dk('fusF', 0, -1.75, -26.7, 1.62, 1.1, 4.5);
      dk('fusM', 0, -2.15, 0.48, 6.2, 2.7, 7.06);
    }
    Gr.tris = nt;
    Gr.cnt = {};
    for (const k in MESH) Gr.cnt[k] = MESH[k].map((o) => o.geometry.index.count / 3);
    Gr.pose({ gear: 1, wheel: 0 }, 0);
  };
  /* ---------- movement ---------- */
  const M0 = new THREE.Matrix4(),
    M1 = new THREE.Matrix4(),
    M2 = new THREE.Matrix4(),
    MT = new THREE.Matrix4(),
    ML = new THREE.Matrix4(),
    MP = new THREE.Matrix4(),
    MB = new THREE.Matrix4(),
    q1 = V3(),
    q2 = V3(),
    q3 = V3(),
    q4 = V3(),
    xx = V3(1, 0, 0),
    yy = V3(0, 1, 0),
    zz = V3(0, 0, 1);
  /* turn about a line through a */
  const turn = (M, a, n, t) =>
    M.makeTranslation(a.x, a.y, a.z)
      .multiply(M1.makeRotationAxis(n, t))
      .multiply(M2.makeTranslation(-a.x, -a.y, -a.z));
  Gr.seq = (g) => {
    /* 1 down and locked .. 0 up and locked: doors open, legs fold, doors close */
    const r = 1 - g;
    return {
      door: ss(0, 0.17, r) * (1 - ss(0.83, 0.995, r)),
      aft: 1 - ss(0.83, 0.995, r),
      leg: [ss(0.16, 0.8, r), ss(0.2, 0.83, r), ss(0.2, 0.83, r), ss(0.15, 0.78, r), ss(0.17, 0.8, r)],
      lock: ss(0.76, 0.86, r),
    };
  };
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const ease = (a, b, k) => a + (b - a) * k;
  const QI = new THREE.Quaternion();
  let last = -9,
    lastV = '';
  Gr.pose = (s, dt) => {
    const rig = Gr.rig,
      K = Gr.seq(s.gear),
      up = s.gear < 0.004;
    /* how high each leg stands over the ground: the strut gives way, the bogie lays itself flat */
    let mv = 0;
    Gr.sq = 0;
    const root = Jet.root,
      e = root.matrix.elements,
      Q = root.quaternion,
      hy = root.position.y;
    void e;
    for (let i = 0; i < 5; i++) {
      const L = LEG[i];
      let c = 0,
        t = L.tilt;
      if (s.gear > 0.5 && hy < GY + 60) {
        q1.set(L.T[0], AX - WR + DY, L.T[2]).applyQuaternion(Q);
        const gap = hy + q1.y - (Gr.floor ? Gr.floor(root.position.x + q1.x, root.position.z + q1.z) : GY);
        /* the tyres give way too: a hand's breadth under the weight, much more when it comes down hard */
        const sq = clamp(Math.min(0.06, -gap * 0.3) + Math.max(0, Gr.hit || 0) * (i ? 1 : 0.6), 0, 0.19) * (gap < 0 ? 1 : 0);
        Gr.sq = Math.max(Gr.sq || 0, sq);
        c = clamp(-gap - sq, 0, 0.86);
        if (L.tilt) t = Math.asin(clamp(gap / 0.735, 0, Math.sin(L.tilt)));
      }
      /* the wing trucks stay as they hang, the body trucks stand up a little so that they fit */
      const k = dt > 0 ? 1 - Math.exp(-dt * 14) : 1,
        c0 = Gr.c[i],
        t0 = Gr.t[i];
      Gr.c[i] = ease(c0, c, k);
      Gr.t[i] = ease(t0, t, k);
      mv += Math.abs(Gr.c[i] - c0) + Math.abs(Gr.t[i] - t0);
    }
    {
      const U = Hd.U.uGp.value;
      q1.set(0, 1, 0).applyQuaternion(QI.copy(Q).invert());
      U.set(q1.x, q1.y, q1.z, hy - (Gr.floor ? Gr.floor(root.position.x, root.position.z) : GY) + DY);
      Hd.U.uSq.value = Gr.sq;
    }
    const st = clamp(
        -(s.rud || 0) * (S && S.gnd ? 0.5 : 0) * clamp(1.4 - Math.abs(S ? S.V || 0 : 0) / 30, 0.1, 1),
        -0.7,
        0.7,
      ),
      s0 = Gr.st;
    Gr.st = ease(s0, st, dt > 0 ? 1 - Math.exp(-dt * 3) : 1);
    let wm = 0;
    for (const w of Jet.anim.wheel) {
      const d = dt * (s.wheel || 0);
      w.rotation.x -= d;
      wm += Math.abs(d);
    }
    /* what is worth drawing */
    const cam = G.cam,
      dist = cam ? cam.position.distanceTo(root.position) : 0,
      near = dist < (Gr.FAR || 230) && !Gr.lo,
      open = K.door > 0.002 || K.aft > 0.002,
      v = (up ? 0 : 1) + (near ? 2 : 0) + (open ? 4 : 0);
    Jx.pose(dist);
    if (v !== lastV) {
      lastV = v;
      for (const o of MESH.near) o.visible = !up && near;
      for (const o of MESH.far) {
        /* close by it only throws the shadow */
        o.visible = !up;
        o.material = near ? ghost : Hd.M;
      }
      for (const o of MESH.bay) o.visible = open && near;
      for (const o of MESH.dark) o.visible = open && !near;
      for (const o of MESH.door) o.visible = near;
      for (const o of MESH.doorF) o.visible = !near;
      for (const g of Jet.gear) g.g.visible = !up;
      last = -9;
    }
    Hd.U.uLamp.value = open ? (0.9 * (Gr.lampK ?? 1)) / (G.expo || 1) : 0;
    if (s.gear === last && mv + Math.abs(Gr.st - s0) < 1e-5 && wm < 1e-5) return;
    last = s.gear;
    /* doors */
    for (const d of DOOR) {
      const a = d.k ? K.aft : K.door;
      turn(MT, d.a, d.d, d.an * a);
      rig.set(d.b, MT);
    }
    if (up) {
      for (let i = 3; i < 5; i++) rig.set(LEG[i].B.leg, turn(ML, LEG[i].tv, LEG[i].nv, LEG[i].a));
      return;
    }
    for (let i = 0; i < 5; i++) {
      const L = LEG[i],
        B = L.B,
        f = K.leg[i];
      turn(ML, L.tv, L.nv, L.a * f);
      rig.set(B.leg, ML);
      /* steering collar */
      const st = i ? 0 : Gr.st;
      MT.copy(ML);
      if (st) MT.multiply(turn(MB, L.tv, yy, st));
      rig.set(B.st, MT);
      const c = Gr.c[i] * (1 - ss(0, 0.1, f)),
        ti = mix(Gr.t[i], L.tilt, ss(0, 0.2, f));
      MP.copy(MT).multiply(M0.makeTranslation(0, c, 0));
      rig.set(B.pi, MP);
      q1.set(L.T[0], AX, L.T[2]);
      MB.copy(MP);
      if (ti) MB.multiply(turn(M0, q1, xx, ti));
      rig.set(B.tr, MB);
      let n = 0;
      for (const w of Jet.anim.wheel) {
        if (w.leg !== i) continue;
        const z = L.T[2] + (i ? (n < 2 ? -0.735 : 0.735) : 0);
        q2.set(0, AX, z);
        M0.copy(MB).multiply(turn(MT, q2, xx, w.rotation.x));
        rig.set(w.b, M0);
        n++;
      }
      /* scissors */
      const Z = L.sc;
      if (Z) {
        /* in the axes of the strut */
        q1.copy(Z.a);
        q2.copy(Z.b).setY(Z.b.y + c);
        Hd.knee(q1, q2, Z.l, Z.l, Z.h, q3);
        Hd.link(M0, Z.a, Z.k, xx, q1, q3, xx);
        MT.copy(ML);
        if (st) MT.multiply(turn(MB, L.tv, yy, st));
        rig.set(Z.u, M0.premultiply(MT));
        Hd.link(M0, Z.b, Z.k, xx, q2, q3, xx);
        rig.set(Z.d, M0.premultiply(MT));
      }
      /* folding braces */
      for (const F of L.fo) {
        q2.copy(F.q).applyMatrix4(ML);
        Hd.knee(F.p, q2, F.l1, F.l2, F.h, q3);
        q4.crossVectors(q1.subVectors(q2, F.p), F.h).normalize();
        const o = L.fo.s0 ?? (L.fo.s0 = V3().crossVectors(V3().subVectors(F.q, F.p), F.h).normalize());
        Hd.link(M0, F.p, F.k, o, F.p, q3, q4);
        rig.set(F.b1, M0);
        Hd.link(M0, F.q, F.k, o, q2, q3, q4);
        rig.set(F.b2, M0);
      }
      const A = L.ac;
      q2.copy(A.q).applyMatrix4(ML);
      Hd.link(M0, A.p, A.q, A.h, A.p, q2, A.h);
      rig.set(A.bB, M0);
      Hd.link(M0, A.q, A.p, A.h, q2, A.p, A.h);
      rig.set(A.bR, M0);
      const Y = L.ti;
      if (Y) {
        /* both ends move: work in the axes of the piston */
        rig.set(Y.bB, MP);
        q1.set(L.T[0], AX, L.T[2]);
        turn(MT, q1, xx, ti);
        q2.copy(Y.q).applyMatrix4(MT);
        Hd.link(M0, Y.p, Y.q, xx, Y.p, q2, xx);
        rig.set(Y.bB, M0.premultiply(MP));
        Hd.link(M0, Y.q, Y.p, xx, q2, Y.p, xx);
        rig.set(Y.bR, M0.premultiply(MP));
      }
    }
    void zz;
  };
}
