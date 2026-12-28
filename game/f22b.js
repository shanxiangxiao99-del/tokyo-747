/* The F-22, second part: puts the pieces together (f22.js has the shape and the paint), and moves them.
   Rp.geo(q): one geometry with all of it, q 1 for close by, less for far off. Rp.make(): an aircraft; Rp.pose(ac, state, dt): what it does with its parts. */
{
  const F = Rp.fn,
    { patch, slab, loc, lin, uni, arch, DR, FC } = F,
    { WG, ST, FN, S0 } = Rp,
    { v: Vv } = Hd,
    { sub, add, mul, crs, nrm } = Vv;
  /* every part that moves: its number in the rig, a point on its hinge and the way the hinge runs (right side; the left is its mirror) */
  const BN = ['body'],
    HI = [null];
  const bone = (n, p, d) => {
    BN.push(n);
    HI.push(p ? { p: V3(...loc(p)), d: V3(...d).normalize() } : null);
    return BN.length - 1;
  };
  const span = (W, x0, c0, x1, c1) => {
    const f = (x, c) => W.at(x, mix(W.le(x), W.te(x), c), 0);
    const a = f(x0, c0),
      b = f(x1, c1);
    return [a, sub(b, a)];
  };
  /* share of the chord where the flaps begin */
  const cLe = (x) => mix(0.66, 0.36, (x - 2.3) / 4.3) / (WG.te(x) - WG.le(x)),
    cTe = (x) => 1 - mix(1.42, 0.62, (x - 2.1) / 4.2) / (WG.te(x) - WG.le(x)),
    cRu = (h) => 0.68;
  const B = { body: 0 };
  for (const sd of ['R', 'L']) {
    B['wng' + sd] = bone('wng' + sd, null);
    B['fin' + sd] = bone('fin' + sd, null);
    B['lef' + sd] = bone('lef' + sd, ...span(WG, 2.35, cLe(2.35), 6.55, cLe(6.55)));
    B['flp' + sd] = bone('flp' + sd, ...span(WG, 2.12, cTe(2.12), 4.25, cTe(4.25)));
    B['ail' + sd] = bone('ail' + sd, ...span(WG, 4.28, cTe(4.28), 6.3, cTe(6.3)));
    B['stb' + sd] = bone('stb' + sd, [1.98, -0.02, 16.55], [1, 0, 0]);
    B['rud' + sd] = bone('rud' + sd, ...span(FN, 0.3, 0.68, 2.72, 0.68));
    B['noU' + sd] = bone('noU' + sd, [0.72, 0.43, 15.95], [1, 0, 0]);
    B['noL' + sd] = bone('noL' + sd, [0.72, -0.5, 15.95], [1, 0, 0]);
    B['mdO' + sd] = bone('mdO' + sd, [1.07, -0.96, 9], [0, 0, 1]);
    B['mdI' + sd] = bone('mdI' + sd, [0.03, -0.96, 9], [0, 0, 1]);
    B['sdU' + sd] = bone('sdU' + sd, [1.86, -0.14, 9], [0, 0, 1]);
    B['sdL' + sd] = bone('sdL' + sd, [1.53, -0.74, 9], [0, 0, 1]);
    B['ndr' + sd] = bone('ndr' + sd, [0.35, -0.62, 5], [0, 0, 1]);
    B['ldr' + sd] = bone('ldr' + sd, [1.9, 0.0, 13], [0, 0, 1]);
    B['leg' + sd] = bone('leg' + sd, [1.3, -0.35, 12.75], [0, 0, 1]);
    B['whl' + sd] = bone('whl' + sd, [1.62, -1.6, 12.85], [1, 0, 0]);
    B['fdr' + sd] = bone('fdr' + sd, [0.92, -0.9, 12.9], [0, 0, 1]);
    B['fbx' + sd] = bone('fbx' + sd, [0, 0, 0], [0, 0, 1]);
    for (let i = 0; i < 6; i++) B['fc' + i + sd] = bone('fc' + i + sd, [0, 0, 0], [0, 0, 1]);
    for (let i = 0; i < 4; i++) B['ms' + i + sd] = bone('ms' + i + sd, [0, 0, 0], [0, 0, 1]);
    for (let i = 0; i < 4; i++) B['ej' + i + sd] = bone('ej' + i + sd, [0, 0, 0], [0, 0, 1]);
  }
  B.can = bone('can', [0, 0.95, 6.62], [1, 0, 0]);
  B.head = bone('head', [0, 0.9, 5.02], [0, 1, 0]);
  B.stick = bone('stick', [0.36, 0.42, 4.55], [1, 0, 0]);
  B.nleg = bone('nleg', [0, -0.45, 5.75], [1, 0, 0]);
  B.nwhl = bone('nwhl', [0, -1.72, 5.35], [1, 0, 0]);
  B.gun = bone('gun', [1.72, 0.2, 9.0], [0, 0, 1]);
  B.cab = bone('cab', null);
  Rp.B = B;
  /* where the missiles hang: x, y, s of the middle, kind */
  Rp.MS = [
    [0.27, -0.62, 9.95, 0],
    [0.6, -0.66, 9.75, 0],
    [0.88, -0.62, 9.95, 0],
    [1.52, -0.43, 9.55, 1],
  ];

  /* ---------- missiles: own designs of the two usual kinds ---------- */
  const missile = (h, k, c = [0, 0, 0], fb = null) => {
    /* k 0: the long one that is led by radar; 1: the short one with an eye for heat. fb: numbers of the four moving fins when it flies on its own */
    const L = k ? 3.02 : 3.66,
      r = k ? 0.0635 : 0.089,
      z0 = -L / 2,
      N = fb ? 32 : 18,
      p = (z) => [c[0], c[1], c[2] + z],
      at = (z, a, e = 0) => [c[0] + Math.cos(a) * (r + e), c[1] + Math.sin(a) * (r + e), c[2] + z0 + z];
    if (fb) h.b = 0;
    /* the nose: a pointed cap of ceramics, or a small dome of glass in a ring of steel with the eye behind it */
    if (k) {
      h.mat([0.03, 0.03, 0.045, 0.04, 0.35]).rev(p(z0), p(z0 + 1), [[0, 0.002], [0.004, 0.016], [0.013, 0.029], [0.026, 0.038], [0.036, 0.0415]], N, { smooth: true });
      h.mat('steel').rev(p(z0), p(z0 + 1), [[0.036, 0.0415], [0.037, 0.046], [0.052, 0.049], [0.056, 0.0485]], N);
      h.mat('misD').rev(p(z0), p(z0 + 1), [[0.056, 0.0485], [0.1, 0.0555], [0.17, 0.0612], [0.25, r]], N, { smooth: true });
    } else h.mat([0.56, 0.55, 0.5, 0.42, 0]).rev(p(z0), p(z0 + 1), [[0, 0.0015], [0.012, 0.007], [0.05, 0.0165], [0.11, 0.028], [0.2, 0.0425], [0.31, 0.057], [0.43, 0.07], [0.56, 0.0805], [0.66, 0.0862], [0.74, r]], N, { smooth: true });
    const n1 = k ? 0.25 : 0.74;
    h.mat('mis').rev(p(z0 + n1), p(L / 2), [[0, r], [L - n1 - 0.16, r]], N);
    /* the last hand's breadth has been hot */
    h.mat([0.2, 0.185, 0.17, 0.5, 0.35]).rev(p(z0 + n1), p(L / 2), [[L - n1 - 0.16, r], [L - n1 - 0.03, r], [L - n1, r * 0.86]], N);
    /* sleeves between the sections, coloured bands: yellow for the charge, brown for the motor */
    const ring = (z, w, col, e = 0.0009) => h.mat(col).rev(p(z0 + z), p(z0 + z + w), [[0, r], [0.0006, r + e], [w - 0.0006, r + e], [w, r]], N);
    ring(k ? 0.95 : 1.02, 0.04, [0.5, 0.33, 0.03, 0.5, 0]);
    ring(k ? 1.5 : 1.95, 0.04, [0.14, 0.07, 0.035, 0.5, 0]);
    const J = k ? [0.25, 0.68, 1.3] : [0.76, 1.3, 1.88, 3.26];
    for (const z of J) {
      ring(z, 0.028, 'misD', 0.0012);
      ring(z + 0.0125, 0.003, 'rpDark', 0.0014);
    }
    h.mat('rpDark').rev(p(L / 2 - 0.16), p(L / 2 + 0.01), [[0.168, r * 0.86], [0.166, r * 0.74], [0.09, r * 0.4], [0.02, r * 0.36], [0.02, 0]], N);
    /* a fin: a flat plate, ground to an edge all round, in a shoe that carries it */
    const fin = (z, a, ro, ri, h1, t, m = 'mis', mv = 0) => {
      for (let i = 0; i < 4; i++) {
        const an = Math.PI / 4 + (i * Math.PI) / 2,
          u = [Math.cos(an), Math.sin(an), 0],
          v = [-u[1], u[0], 0],
          q = (rr, zz, e) => add(add(p(z0 + zz), u, rr), v, e);
        if (fb) h.b = 0;
        h.mat('misD').block(p(z0 + z + a / 2).map((w, n) => w + u[n] * (r + 0.004)), mul(v, t * 1.9), mul(u, 0.007), [0, 0, a * 0.52]);
        if (fb && mv) {
          h.mat('steel').cyl(q(r, z + a * 0.5, 0), q(r + 0.012, z + a * 0.5, 0), 0.017, 12);
          h.b = fb[i];
        }
        h.mat(m);
        const O = [[r + 0.004, z], [r + h1, z + ro], [r + h1, z + a - ri], [r + 0.004, z + a]],
          mx = O.reduce((s, o) => s + o[0], 0) / 4,
          mz = O.reduce((s, o) => s + o[1], 0) / 4,
          I = O.map((o, n) => [mix(o[0], mx, n === 0 || n === 3 ? 0.02 : 0.2), mix(o[1], mz, 0.24)]);
        for (const e of [1, -1]) {
          const put = (T) => h.face(e < 0 ? T.reverse() : T);
          for (let j = 0; j < 4; j++) {
            const n = (j + 1) % 4;
            put([q(O[j][0], O[j][1], 0), q(O[n][0], O[n][1], 0), q(I[n][0], I[n][1], t * e), q(I[j][0], I[j][1], t * e)]);
          }
          put(I.map((o) => q(o[0], o[1], t * e)));
        }
      }
      if (fb) h.b = 0;
    };
    if (k) {
      fin(0.42, 0.2, 0.15, 0, 0.09, 0.0042, 'misD', 1);
      fin(2.52, 0.42, 0.24, 0, 0.13, 0.005);
      /* little wheels at the tips of the tail that the wind spins: they keep it from rolling */
      for (let i = 0; i < 4; i++) {
        const an = Math.PI / 4 + (i * Math.PI) / 2,
          a = at(2.88, an, 0.122),
          v = [-Math.sin(an) * 0.007, Math.cos(an) * 0.007, 0];
        h.mat('steel').cyl(add(a, v, -1), add(a, v, 1), 0.02, 12);
      }
    } else {
      fin(1.7, 0.46, 0.38, 0.0, 0.135, 0.006);
      fin(3.27, 0.31, 0.2, 0.02, 0.15, 0.006, 'misD', 1);
    }
    /* the pipe on its back in which the wires run past the motor, clips over it */
    const w0 = k ? 1.36 : 1.95,
      w1 = k ? 2.5 : 3.24;
    h.mat('mis');
    for (const a of k ? [0] : [0, Math.PI]) {
      h.block(at((w0 + w1) / 2, a, 0.003), [0.006, 0, 0], [0, 0.011, 0], [0, 0, (w1 - w0) / 2]);
      h.mat('misD');
      for (let z = w0 + 0.12; z < w1; z += 0.3) h.block(at(z, a, 0.0035), [0.0072, 0, 0], [0, 0.017, 0], [0, 0, 0.011]);
      h.mat('mis');
    }
    /* what it hung on, screws in every sleeve, hatches */
    h.mat('misD');
    for (const z of k ? [0.8, 1.42, 2.3] : [L * 0.42, L * 0.62]) h.block([c[0], c[1] + r + 0.007, c[2] + z0 + z], [0.013, 0, 0], [0, 0.009, 0], [0, 0, 0.04]).block([c[0], c[1] + r + 0.017, c[2] + z0 + z], [0.02, 0, 0], [0, 0.003, 0], [0, 0, 0.03]);
    h.mat('steel');
    for (const z of J)
      for (let i = 0; i < (fb ? 12 : 8); i++) {
        const an = (i / (fb ? 12 : 8)) * TAU + 0.2;
        h.bolt(at(z + 0.021, an, 0.001), [Math.cos(an), Math.sin(an), 0], 0.0036, 0.001);
      }
    /* small words along the side, both sides */
    const k0 = h.k;
    const word = (i, z, l, hh, a) => {
      const cx = (i % 4) / 4,
        cy = 1 - (((i / 4) | 0) + 1) / 3,
        s = Math.cos(a) > 0 ? 1 : -1;
      h.mat([1, 1, 1, 0.55, 0.05]);
      patch(h, (e, f) => { const q = at(z + (s > 0 ? 1 - e : e) * l, a + s * (0.5 - f) * (hh / r), 0.0012); return [q[0], q[1], q[2] + S0]; }, [0, 1], [0, 0.33, 0.67, 1], { s: 1, k: 13, uv: (q, e, f) => [cx + 0.004 + e * 0.242, cy + 0.01 + (1 - f) * 0.313] });
      h.k = k0;
    };
    for (const a of [0.42, Math.PI - 0.42]) {
      word(0, k ? 0.75 : 1.12, 0.17, 0.085, a);
      word(5, k ? 1.12 : 2.3, 0.13, 0.065, a);
      word(8, k ? 1.7 : 2.6, 0.17, 0.085, a);
      word(1, k ? 2.0 : 1.4, 0.15, 0.075, a);
    }
    if (fb) h.b = 0;
  };
  Rp.missile = missile;

  /* ---------- all of it ---------- */
  const build = (q) => {
    const h = new Hd.Hard(),
      hi = q > 0.9,
      n = (v) => Math.max(1, Math.round(v * q)),
      Q = (a, b, k) => lin(a, b, Math.max(1, Math.round(k * q))),
      each = (fn) => {
        for (const sd of ['R', 'L']) {
          h.sx = sd === 'R' ? 1 : -1;
          fn((k) => (h.b = k ? B[k + sd] ?? 0 : 0), sd);
          h.b = 0;
        }
        h.sx = 1;
      };
    /* which picture a point takes its paint from: the one it faces */
    const uvS = (p) => F.uvSide(p);
    each((bn) => {
      h.mat('rp');
      bn();
      const ST0 = uni(Q(0, 0.5, 8), Q(0.5, 2.95, 12), Q(2.95, 3.5, 6), Q(3.5, 7.2, 14));
      /* the seam between two pictures lies along the edge of the body and where the side turns into the belly */
      patch(h, F0.upF, ST0, Q(0, 1, 12), { s: 1, uv: F.uvTop });
      patch(h, F0.loF, ST0, Q(0, 0.34, 7), { s: 1, uv: uvS, k: hi ? 7.9 : 7 });
      patch(h, F0.loF, ST0, Q(0.34, 1, 12), { s: 1, uv: F.uvBot, k: hi ? 7.9 : 7 });
      /* middle */
      const SM = uni(Q(7.2, 9, 8), Q(9, 15.95, 18));
      patch(h, arch, uni(Q(6.55, 7.2, 4), SM), Q(0, 1, 10), { s: 1, uv: F.uvTop });
      patch(h, F0.upM, SM, Q(0, 1, 18), { s: 1, uv: F.uvTop });
      const kH = hi ? 7.9 : 7;
      patch(h, F0.loM, SM, Q(0, 1, 6), { s: 1, uv: uvS, k: kH });
      patch(h, F0.loM, SM, Q(1, 2, 5), { s: 1, uv: F.uvBot, k: kH });
      patch(h, F0.loM, SM, Q(2, 3, 5), { s: 1, uv: F.uvBot, k: kH });
      /* ---- intakes: the mouth is cut back, upper lip first ---- */
      const lip = (x, y) => 5.55 + (x - 1.02) * 0.9 - (y - 0.1) * 0.62;
      const NC = (s) => {
        /* corners at s, outside: inner top, outer top, outer bottom, inner bottom */
        const t = ss(5.5, 7.2, s);
        return [
          [mix(1.075, 1.03, t), mix(0.075, 0.27, t * t)],
          [F0.ex(s), F0.ey(s)],
          [F0.kx(s), F0.ky(s)],
          [mix(0.735, 0.62, t), mix(-0.915, -0.95, t)],
        ];
      };
      const WT = 0.045,
        RF = [];
      /* one wall between corners i and j, from the lip to where the belly takes over */
      const wall = (i, j, m, uv, sg) => {
        const f = (o) => (u, v) => {
          let s = 0;
          const e = (S) => {
            const c = NC(S),
              a = c[i],
              b = c[j];
            let P = [mix(a[0], b[0], v), mix(a[1], b[1], v)];
            if (o) {
              const mx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4,
                my = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4;
              const l = Math.hypot(mx - P[0], my - P[1]);
              const w = WT * o * (1 + 0.35 * Math.abs(v * 2 - 1));
              P = [P[0] + ((mx - P[0]) / l) * w, P[1] + ((my - P[1]) / l) * w];
            }
            /* outside and below it is the skin of the middle body, carried on to the front */
            if (i === 1) P = F0.loM(S, v * 1.5).slice(0, 2);
            if (i === 2) P = F0.loM(S, mix(1.5, 2.52, v)).slice(0, 2);
            if (i === 0) P[1] = mix(P[1], F0.midY(7.2, P[0]) - o * WT, ss(6.2, 7.2, S));
            return P;
          };
          let P = e(6);
          for (let k = 0; k < 4; k++) P = e((s = lip(P[0], P[1])));
          s = mix(s, 7.22, u);
          P = e(s);
          return [P[0], P[1], s];
        };
        h.mat('rp');
        patch(h, f(0), Q(0, 1, 8), Q(0, 1, m), { s: sg, uv });
        /* rim, a finger wide, and the way in */
        h.mat('rpEdge');
        const o0 = f(0),
          o1 = (RF[i] = f(1));
        patch(h, (u, v) => { const a = o0(0, v), b = o1(0, v), t = u; const r = Math.sin(Math.PI * t) * 0.012; const c = [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) - r]; return c; }, lin(0, 1, hi ? 4 : 1), Q(0, 1, m), { s: -sg, k: 0 });
      };
      wall(0, 1, 8, F.uvTop, 1);
      wall(1, 2, 8, uvS, 1);
      wall(2, 3, 8, F.uvBot, 1);
      wall(3, 0, 8, uvS, 1);
      /* the duct bends in and up, so that the engine is never seen */
      const duct = (u, v) => {
        const i = Math.min(3, Math.floor(v * 4)),
          b = RF[i](0, v * 4 - i),
          mx = 1.29,
          my = -0.4,
          x = b[0],
          y = b[1],
          s = mix(b[2], 7.68, u),
          t = ss(0.3, 1, u),
          l = Math.hypot(x - mx, y - my) || 1,
          rr = mix(l, 0.36, t);
        return [mix(mx, 1.05, t) + ((x - mx) / l) * rr, mix(my, -0.26, t) + ((y - my) / l) * rr, s];
      };
      h.mat('rpDuct');
      h.fx = (p) => [mix(0.6, 0.02, ss(-4.7, -3.2, p[2])), 0];
      const D0 = Q(0, 1, 10);
      for (let i = 0; i < 4; i++)
        patch(h, duct, D0, lin(i / 4, (i + 1) / 4 - 1e-5, n(8)), { s: -1, k: 0 });
      h.mat('rpDark');
      patch(h, (u, v) => { const p = duct(1, u); return [mix(p[0], 1.05, v), mix(p[1], -0.26, v), p[2] - 0.02]; }, uni([0, 1, 2, 3].map((i) => lin(i / 4, (i + 1) / 4 - 1e-4, n(8)))), [0, 1], { s: -1, k: 0 });
      h.fx = null;
      /* plate that keeps the slow air of the body out: closes the gap towards the back */
      h.mat('rp');
      patch(h, (u, v) => { const s = mix(6.35, 7.21, u), a = F0.loF(s, mix(0.12, 0.86, v)), c = NC(s), e = [mix(c[0][0], c[3][0], v), mix(c[0][1], c[3][1], v)], t = u * u; return [mix(a[0] * 0.99, e[0] + 0.02, t), mix(a[1], e[1], t), s]; }, Q(0, 1, 5), Q(0, 1, 5), { s: 1, uv: uvS });
      /* ---- wings ---- */
      bn('wng');
      const xR = [1.55, 1.8, 2.1],
        one = () => 1,
        nul = () => 0;
      slab(h, WG, xR, nul, one, n(26), { le: 1 });
      slab(h, WG, uni([2.1, 2.34], Q(2.34, 6.56, 8), [6.56, 6.6]), (x) => (x > 2.345 && x < 6.555 ? cLe(x) + 0.0025 : x < 2.345 ? cLe(2.35) : cLe(6.55)), (x) => cTe(clamp(x, 2.12, 6.3)) - 0.003, n(16), { round: [0, 0] });
      /* the root in front of the flap that droops, and the tip */
      slab(h, WG, [2.1, 2.335], nul, (x) => cLe(2.35), n(8), { le: 1 });
      slab(h, WG, uni([6.6, 6.7, 6.78]), nul, one, n(22), { le: 1 });
      slab(h, WG, [6.565, 6.6], nul, (x) => cLe(6.55), n(8), { le: 1 });
      slab(h, WG, [6.33, 6.6], (x) => cTe(6.3) - 0.003, one, n(6));
      bn('lef');
      slab(h, WG, Q(2.35, 6.55, 7), nul, cLe, n(9), { le: 1, round: [0, 0.5] });
      bn('flp');
      slab(h, WG, Q(2.12, 4.25, 4), cTe, one, n(8), { round: [0.9, 0] });
      bn('ail');
      slab(h, WG, Q(4.28, 6.3, 4), cTe, one, n(8), { round: [0.9, 0] });
      bn('stb');
      slab(h, ST, uni([1.99, 2.2, 2.5], Q(2.5, 4.42, 6)), nul, one, n(18), { le: 1 });
      /* tails, a little toed */
      bn('fin');
      const fo = { le: 1, f: 0, uvU: (p, x) => F.uvFin(x, p[2]), uvL: (p, x) => F.uvFin(x, p[2]) };
      const HF = (o) => ({ ...fo, ...o });
      slab(h, FN, uni([-0.3, 0, 0.29]), nul, one, n(16), HF());
      slab(h, FN, uni([0.29], Q(0.3, 2.72, 5), [2.73]), nul, () => 0.677, n(13), HF());
      slab(h, FN, uni([2.73, 2.95, 3.05]), nul, one, n(16), HF());
      bn('rud');
      slab(h, FN, Q(0.3, 2.72, 5), () => 0.68, one, n(7), HF({ le: 0, round: [0.9, 0] }));
      bn();
      /* ---- the beams beside the nozzles that carry the tails, and the piece between the engines ---- */
      h.mat('rp');
      const bx = tb0([[14, 1.27], [16, 1.27], [17, 1.36], [17.75, 1.6]]),
        by = tb0([[14, 0.4], [16, 0.38], [17, 0.24], [17.75, 0.06]]),
        bl = tb0([[14, -0.6], [16, -0.5], [17, -0.3], [17.75, -0.08]]),
        bo = tb0([[14, 1.9], [16, 1.965], [17.2, 1.965], [17.75, 1.9]]);
      const BS = Q(14.6, 17.75, 9);
      patch(h, (s, t) => [mix(bx(s), bo(s), t), mix(by(s), 0.1, t * t) + 0.0, s], BS, Q(0, 1, 5), { s: 1, uv: F.uvTop });
      patch(h, (s, t) => [bo(s), mix(0.1, -0.12, t), s], BS, [0, 0.5, 1], { s: 1, uv: uvS });
      patch(h, (s, t) => [mix(bo(s), bx(s), t), mix(-0.12, bl(s), Math.sin((t * Math.PI) / 2)), s], BS, Q(0, 1, 5), { s: 1, uv: F.uvBot });
      patch(h, (s, t) => [bx(s), mix(bl(s), by(s), t), s], BS, [0, 0.5, 1], { s: 1, uv: uvS });
      patch(h, (s, t) => [mix(bx(17.75), bo(17.75), s), mix(by(17.75), bl(17.75), t), 17.75], [0, 1], [0, 1], { s: 1, uv: uvS });
      const mx2 = tb0([[15, 0.19], [16, 0.18], [17.05, 0.05]]);
      patch(h, (s, t) => [mix(0, mx2(s), t), mix(0.44, 0.1, ss(15.9, 17.05, s)), s], Q(15.6, 17.05, 4), [0, 1], { s: 1, uv: F.uvTop });
      patch(h, (s, t) => [mix(mx2(s), 0, t), mix(-0.5, -0.12, ss(15.9, 17.05, s)), s], Q(15.6, 17.05, 4), [0, 1], { s: 1, uv: F.uvBot });
      patch(h, (s, t) => [mx2(s), mix(mix(0.44, 0.1, ss(15.9, 17.05, s)), mix(-0.5, -0.12, ss(15.9, 17.05, s)), t), s], Q(15.6, 17.05, 4), [0, 1], { s: 1, uv: uvS });
      /* ---- nozzles: flat, two flaps with a point in the middle, fire-proof plates inside ---- */
      const X0 = 0.2,
        X1 = 1.25;
      for (const e of [1, -1]) {
        bn(e > 0 ? 'noU' : 'noL');
        const y0 = e > 0 ? 0.42 : -0.49,
          tip = (x) => 1.12 + 0.3 * (1 - Math.abs((x - 0.725) / 0.525)),
          /* at rest the flaps run in so far that the slit is half open */
          yo = (d) => y0 - e * (0.02 * d + 0.075 * d * d),
          out = (u, v) => { const x = mix(X0 + 0.012, X1 - 0.012, v), L = tip(x), d = u * L; return [x, yo(d), 15.93 + d]; },
          inn = (u, v) => { const x = mix(X0 + 0.02, X1 - 0.02, v), L = tip(x), d = u * L; return [x, yo(d) - e * mix(0.13, 0.008, u ** 0.8), 15.93 + d]; };
        h.mat('rp');
        const Vn = uni(Q(0, 0.5, 6), Q(0.5, 1, 6));
        /* the last hand's breadth is bare metal */
        patch(h, (u, v) => out(u * 0.72, v), Q(0, 1, 6), Vn, { s: e, uv: e > 0 ? F.uvTop : F.uvBot });
        h.mat('rpHot');
        patch(h, (u, v) => out(0.72 + u * 0.28, v), Q(0, 1, 3), Vn, { s: e, uv: (p, u) => [p[0], 0.55 + 0.4 * u], k: 10 });
        patch(h, inn, Q(0, 1, 8), Vn, { s: -e, uv: (p, u) => [p[0], u * 0.9], k: 10 });
        for (const v of [0, 1])
          patch(h, (u, t) => { const a = out(u, v), b = inn(u, v); return [mix(a[0], b[0], t), mix(a[1], b[1], t), a[2]]; }, Q(0, 1, 5), [0, 1], { s: v ? -e : e, uv: (p, u) => [p[0], u], k: 10 });
        if (hi) {
          /* ribs and slots of the cooling air on the plates inside */
          h.mat('dark', 0.5);
          for (let i = 1; i < 9; i++) {
            const a = inn(i / 9.5, 0.03),
              c = inn(i / 9.5, 0.97);
            h.block([(a[0] + c[0]) / 2, a[1] - e * 0.002, a[2] - S0], [(c[0] - a[0]) / 2, 0, 0], [0, 0.004, 0], [0, 0, 0.008], 0);
          }
        }
        bn();
      }
      /* side walls, throat, the ring that holds the fire, and the glowing far end */
      h.mat('rpHot');
      for (const [x, sg] of [[X0, 1], [X1, -1]])
        patch(h, (u, v) => [x + sg * (0.006 + (1 - u) * 0.0), mix(mix(-0.49, -0.2, u), mix(0.42, 0.13, u), v), mix(15.0, 17.0, u)], Q(0, 1, 6), Q(0, 1, 4), { s: sg > 0 ? 1 : -1, uv: (p, u) => [p[1], u * 0.8], k: 10 });
      h.mat('rp');
      for (const [x, sg] of [[X1 + 0.012, 1]])
        patch(h, (u, v) => [x, mix(mix(-0.49, -0.2, u), mix(0.42, 0.13, u), v), mix(15.9, 17.02, u)], Q(0, 1, 4), [0, 1], { s: sg > 0 ? -1 : 1, uv: uvS });
      const R0 = 0.5,
        thr = (u, v) => { const a = v * TAU, c = Math.cos(a), sn = Math.sin(a), m = Math.max(Math.abs(c) / 0.525, Math.abs(sn) / 0.455), bx = [c / m, sn / m], t = ss(0, 1, u); return [0.725 + mix(c * R0, bx[0] * 0.995, t), -0.035 + mix(sn * R0, bx[1] * 0.985, t), mix(13.7, 15.97, u)]; };
      h.mat('rpHot');
      patch(h, thr, Q(0, 1, 7), lin(0, 1, n(24)), { s: 1, uv: (p, u) => [p[0], u * 0.6], k: 10 });
      if (hi) {
        h.mat('hot');
        for (const r of [0.17, 0.34]) h.rev([0.725, -0.035, 13.85 - S0], [0.725, -0.035, 13.95 - S0], [[0, r], [0.0, r + 0.03], [0.09, r + 0.045], [0.09, r - 0.015], [0, r]], 24);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          h.block([0.725 + Math.cos(a) * 0.27, -0.035 + Math.sin(a) * 0.27, 13.9 - S0], [Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0], [-Math.sin(a) * 0.013, Math.cos(a) * 0.013, 0], [0, 0, 0.05], 0.1);
        }
        h.rev([0.725, -0.035, 13.7 - S0], [0.725, -0.035, 14.3 - S0], [[0, 0.2], [0.25, 0.17], [0.5, 0.06], [0.56, 0]], 18, { smooth: true });
      }
      h.mat('rpHot', 0.6);
      patch(h, (u, v) => { const a = v * TAU; return [0.725 + Math.cos(a) * R0 * u, -0.035 + Math.sin(a) * R0 * u, 13.72]; }, [0, 1], lin(0, 1, n(24)), { s: 1, k: 10, uv: () => [0, 0.2] });
      /* what closes the hull behind the hinge */
      h.mat('rpDark');
      patch(h, (u, v) => { const x = mix(0.0, 1.3, v); return [x, mix(-0.5, 0.42, u), 15.9]; }, [0, 1], [0, 0.14, 1], { s: -1, k: 0 });
      if (!hi) {
        /* far off the office is a dark hollow under the glass */
        h.mat('rpDark');
        patch(h, (s, t) => [Rp.wc(s) * t, Rp.ft(s) + 0.05, s], Q(2.97, 6.55, 8), [0, 1], { s: 1, k: 0 });
        return;
      }

      /* ================= only close by ================= */
      /* ---- doors: a piece of the hull itself with an inside ---- */
      const leaf = (b, id, f, Ul, Vl, uv, sg, hu, hv, th = 0.03) => {
        bn(b);
        h.mat('rp');
        patch(h, f, Ul, Vl, { s: sg, uv, k: 7 + id / 10 });
        h.mat('rpIn');
        patch(h, (u, v) => { const p = f(u, v), e = 1e-3, a = f(u + e, v), dv = e * Math.sign(Vl[1] - Vl[0]); let c = sub(f(u, v + dv), p); if (!isFinite(c[0] + c[1] + c[2])) /* past the last edge the hull has no shape: look back instead */ c = mul(sub(f(u, v - dv), p), -1); const N = nrm(crs(sub(a, p), c)); return add(p, N, -sg * th); }, Ul, Vl, { s: -sg, k: 7 + (id + 4) / 10 });
        void hu;
        void hv;
        bn();
      };
      const belly = (s, x) => [x, F0.ky(s), s];
      const sm = lin(7.55, 12.15, 14);
      leaf('mdO', 1, belly, sm, lin(1.09, 0.5505, 3), F.uvBot, 1);
      leaf('mdI', 1, belly, sm, lin(0.5495, 0.025, 3), F.uvBot, 1);
      const sideP = (s, t) => F0.loM(s, t);
      leaf('sdU', 2, sideP, lin(7.75, 11.45, 12), lin(0.2, 0.5245, 3), uvS, 1);
      leaf('sdL', 2, sideP, lin(7.75, 11.45, 12), lin(0.5255, 1, 4), uvS, 1);
      leaf('ldr', 4, sideP, lin(11.85, 13.95, 8), lin(0, 1, 5), uvS, 1);
      leaf('ndr', 3, F0.loF, lin(3.55, 6.25, 10), lin(0.4, 1, 8), F.uvBot, 1);
      /* decoys: a small door, and under it a plate with twelve cells that slides out before it fires */
      leaf('fdr', 1, belly, lin(12.55, 13.3, 3), [0.925, 0.71, 0.495], F.uvBot, 1, 0, 0, 0.014);
      {
        const y0 = F0.ky(12.9) + 0.03;
        h.mat('rpDark');
        const P = (x, y, s) => [x, y, s - S0];
        h.face([P(0.49, y0 + 0.24, 12.55), P(0.49, y0 + 0.24, 13.3), P(0.93, y0 + 0.24, 13.3), P(0.93, y0 + 0.24, 12.55)]);
        h.mat('rpBay', 0.6);
        for (const x of [0.49, 0.93]) h.face([P(x, y0 - 0.02, 12.55), P(x, y0 - 0.02, 13.3), P(x, y0 + 0.24, 13.3), P(x, y0 + 0.24, 12.55)]);
        for (const s of [12.55, 13.3]) h.face([P(0.49, y0 - 0.02, s), P(0.93, y0 - 0.02, s), P(0.93, y0 + 0.24, s), P(0.49, y0 + 0.24, s)]);
        bn('fbx');
        h.mat('aluD').block(P(0.71, y0 + 0.075, 12.92), [0.17, 0, 0], [0, 0.055, 0], [0, 0, 0.29]);
        h.mat('steel').cyl(P(0.6, y0 + 0.1, 12.72), P(0.6, y0 + 0.24, 12.72), 0.014, 8).cyl(P(0.82, y0 + 0.1, 13.12), P(0.82, y0 + 0.24, 13.12), 0.014, 8);
        for (let i = 0; i < 6; i++)
          for (const x of [0.635, 0.785]) {
            const c = P(x, y0 + 0.02, 12.69 + i * 0.092);
            h.mat('dark').rev(c, add(c, [0, -0.012, 0]), [[0, 0.038], [0.011, 0.038], [0.011, 0.031], [0, 0.031]], 14);
            h.mat('rpDark').rev(add(c, [0, 0.002, 0]), add(c, [0, -0.012, 0]), [[0.001, 0.032], [0.001, 0]], 12);
          }
        for (let i = 0; i < 6; i++) {
          bn('fc' + i);
          for (const x of [0.635, 0.785]) {
            const c = P(x, y0 + 0.012, 12.69 + i * 0.092);
            h.mat([0.5, 0.1, 0.05, 0.4, 0.1]).rev(c, add(c, [0, -0.012, 0]), [[0, 0.03], [0.007, 0.029], [0.007, 0]], 12);
          }
        }
        bn();
      }
      /* ribs and hinges on the inside of the big doors */
      h.mat('rpIn', 0.9);
      for (const [b, x] of [['mdO', 0.81], ['mdI', 0.29]]) {
        bn(b);
        for (let i = 0; i < 9; i++) h.block([x, -0.915, 8.05 + i * 0.45 - S0], [0.225, 0, 0], [0, 0.022, 0], [0, 0, 0.018]);
        h.block([x, -0.92, 9.85 - S0], [0.014, 0, 0], [0, 0.02, 0], [0, 0, 1.95]);
      }
      bn();
      /* ---- bays ---- */
      const box = (x0, x1, y0, y1, s0, s1, col = 'rpBay') => {
        h.mat(col);
        const P = (x, y, s) => [x, y, s - S0];
        /* five sides seen from within, open below */
        h.face([P(x0, y1, s0), P(x0, y1, s1), P(x1, y1, s1), P(x1, y1, s0)]);
        h.face([P(x0, y0, s0), P(x0, y0, s1), P(x0, y1, s1), P(x0, y1, s0)]);
        h.face([P(x1, y0, s1), P(x1, y0, s0), P(x1, y1, s0), P(x1, y1, s1)]);
        h.face([P(x0, y0, s0), P(x0, y1, s0), P(x1, y1, s0), P(x1, y0, s0)]);
        h.face([P(x0, y0, s1), P(x1, y0, s1), P(x1, y1, s1), P(x0, y1, s1)]);
        h.mat(col, 0.88);
        for (let s = s0 + 0.25; s < s1 - 0.1; s += 0.42) {
          h.block([(x0 + x1) / 2, y1 - 0.02, s - S0], [(x1 - x0) / 2, 0, 0], [0, 0.025, 0], [0, 0, 0.02]);
          for (const x of [x0 + 0.015, x1 - 0.015]) h.block([x, (y0 + y1) / 2 + 0.02, s - S0], [0.018, 0, 0], [0, (y1 - y0) / 2 - 0.03, 0], [0, 0, 0.018]);
        }
      };
      box(0.025, 1.09, -0.945, -0.4, 7.72, 11.98);
      h.mat('rpBay');
      const PI = [['hydG', 0.012], ['hydB', 0.009], ['steel', 0.011], ['hydY', 0.008]];
      PI.forEach(([c, r], i) => h.pipe([[0.1 + i * 0.035, -0.43, 7.8 - S0], [0.1 + i * 0.035, -0.43, 9 - S0], [0.13 + i * 0.035, -0.46, 9.3 - S0], [0.12 + i * 0.035, -0.45, 11.9 - S0]], r, c));
      h.loom([[1.05, -0.47, 7.8 - S0], [1.05, -0.46, 9 - S0], [1.04, -0.49, 10.4 - S0], [1.05, -0.46, 11.9 - S0]], 0.02, 6);
      for (let i = 0; i < 6; i++) h.mat('aluD').box(0.42 + (i % 2) * 0.36, -0.435, 8.05 + i * 0.66 - S0, 0.12, 0.06, 0.18);
      /* bay at the side: lies slanting in the wall of the intake */
      {
        const c = (s) => { const a = F0.loM(s, 0.2), b = F0.loM(s, 0.9); return [a, b]; };
        h.mat('rpBay');
        const P = (s, t, d) => { const [a, b] = c(s); return [mix(a[0], b[0], t) - d, mix(a[1], b[1], t), s - S0]; };
        for (const [s0, s1, t0, t1, d] of [[7.9, 11.3, -0.03, 1.06, 0.3]]) {
          h.face([P(s0, t0, d), P(s1, t0, d), P(s1, t1, d), P(s0, t1, d)]);
          h.face([P(s0, t0, 0.02), P(s1, t0, 0.02), P(s1, t0, d), P(s0, t0, d)]);
          h.face([P(s0, t1, d), P(s1, t1, d), P(s1, t1, 0.02), P(s0, t1, 0.02)]);
          h.face([P(s0, t0, 0.02), P(s0, t0, d), P(s0, t1, d), P(s0, t1, 0.02)]);
          h.face([P(s1, t0, d), P(s1, t0, 0.02), P(s1, t1, 0.02), P(s1, t1, d)]);
        }
        h.mat('rpBay', 0.85);
        for (let s = 8.1; s < 11.2; s += 0.4) h.tube([P(s, 0.02, 0.275), P(s, 1, 0.275)], 0.014, 5);
      }
      /* wells of the wheels: the walls end where the skin is */
      {
        const pit = (f, S, t0, t1, d) => {
          /* f(s,t): the skin; d(s,t): the bottom of the well above it */
          h.mat('rpBay');
          patch(h, (s, t) => d(s, t), S, lin(t0, t1, 4), { s: 1, k: 0 });
          for (const [t, g] of [[t0, 1], [t1, -1]]) patch(h, (s, v) => { const a = f(s, t), b = d(s, t); return [mix(a[0], b[0], v), mix(a[1], b[1], v), s]; }, S, [0.04, 1], { s: g, k: 0 });
          for (const [s, g] of [[S[0], 1], [S.at(-1), -1]]) patch(h, (t, v) => { const a = f(s, t), b = d(s, t); return [mix(a[0], b[0], v), mix(a[1], b[1], v), s]; }, lin(t0, t1, 4), [0.04, 1], { s: g, k: 0 });
        };
        pit(F0.loF, lin(3.7, 6.12, 6), 0.42, 1, (s, t) => { const p = F0.loF(s, t); return [p[0] * 0.98, -0.12 + 0 * t, s]; });
        pit(F0.loM, lin(11.98, 13.85, 4), -0.02 + 0.02, 0.98, (s, t) => { const p = F0.loM(s, t); return [p[0] - 0.62, mix(-0.02, p[1], 0.85), s]; });
        h.mat('rpBay', 0.8);
        for (let s = 12.3; s < 13.7; s += 0.3) { const a = F0.loM(s, 0.02), b = F0.loM(s, 0.95); h.tube([[a[0] - 0.59, -0.05, s - S0], [b[0] - 0.59, b[1] * 0.85, s - S0]], 0.02, 5); }
        h.pipe([[1.3, -0.1, 12.1 - S0], [1.28, -0.12, 13.0 - S0], [1.25, -0.2, 13.7 - S0]], 0.012, 'hydG');
      }
      /* ---- missiles on their launchers ---- */
      Rp.MS.forEach(([x, y, s, k], i) => {
        bn('ms' + i);
        missile(h, k, [x, y, s - S0]);
        bn('ej' + i);
        h.mat('aluD');
        if (!k) {
          h.block([x, y + 0.125, s - S0], [0.035, 0, 0], [0, 0.03, 0], [0, 0, 0.62]);
          for (const d of [-0.42, 0.42]) {
            h.mat('chrome').cyl([x, y + 0.13, s + d - S0], [x, y + 0.5, s + d - 0.12 - S0], 0.017, 8);
            h.mat('aluD').block([x, y + 0.11, s + d - S0], [0.05, 0, 0], [0, 0.014, 0], [0, 0, 0.05]);
          }
        } else {
          h.block([x - 0.12, y, s - S0], [0.03, 0, 0], [0, 0.04, 0], [0, 0, 1.1]);
          for (const d of [-0.7, 0.7]) h.mat('steel').cyl([x - 0.42, y + 0.03, s + d - S0], [x - 0.13, y, s + d - S0], 0.02, 8);
        }
        bn();
      });
      /* ---- the small lid in front of the gun, right side only ---- */
      if (h.sx > 0) {
        bn('gun');
        h.mat('rp');
        patch(h, (s, t) => { const p = F0.upM(s, mix(0.78, 0.92, t)); return [p[0], p[1] + 0.006, s]; }, lin(8.6, 9.25, 4), [0, 0.5, 1], { s: 1, uv: F.uvTop });
        bn();
        h.mat('rpDark');
        patch(h, (s, t) => { const p = F0.upM(s, mix(0.79, 0.91, t)); return [p[0], p[1] + 0.003, s]; }, lin(8.62, 9.23, 4), [0, 0.5, 1], { s: 1, k: 0 });
      }
      /* ---- strips that glow ---- */
      const strip = (f, U1, V1) => { h.mat([0.3, 0.32, 0.26, 0.4, 0]); patch(h, (u, v) => f(u, v), U1, V1, { s: 1, k: 11 }); };
      strip((s, t) => { const p = F0.upF(s, 0.86 + 0.05 * t); return [p[0] + 0.004, p[1] + 0.005, s]; }, lin(3.35, 4.15, 4), [0, 1]);
      strip((s, t) => { const p = F0.upM(s, 0.97 + 0.02 * t); return [p[0], p[1] + 0.006, s]; }, lin(14.8, 15.6, 3), [0, 1]);
      strip((s, t) => { const y = 0.004 + 0.045 * t; return [WG.x1 + 0.004, 0.012 - 0.03 - 0.025 + y, s]; }, lin(13.0, 13.7, 2), [0, 1]);
      for (const nn of [1, -1])
        patch(h, (s, t) => { const hh = 1.75 + 0.06 * t, c = (s - FN.le(hh)) / (FN.te(hh) - FN.le(hh)), y = Math.max(0.02, 5 * 0.045 * 0.6 * 0.12 * (FN.te(hh) - FN.le(hh)) * 2.2); void c; return FN.at(hh, s, nn * (0.074 + 0 * y)); }, lin(13.45, 14.15, 3), [0, 1], { s: nn > 0 ? -1 : 1, k: 11 });
      /* ---- small things: probes for the air, aerials, pins that shed the charge, lamps ---- */
      h.mat('steel');
      h.rev([0.36, -0.2, 0.98 - S0], [0.36, -0.2, 0.62 - S0], [[0, 0.016], [0.12, 0.012], [0.3, 0.008], [0.36, 0.004]], 8);
      h.tube([[0.33, -0.17, 1.1 - S0], [0.37, -0.2, 0.98 - S0], [0.37, -0.2, 0.9 - S0]], 0.012, 6);
      h.mat('dark');
      for (const x of [2.6, 3.4, 4.2, 5.0, 5.8]) h.cyl([x, 0.0, WG.te(x) - S0 - 0.02], [x, 0.0, WG.te(x) + 0.09 - S0], 0.004, 4);
      h.mat('rubber');
      if (h.sx > 0) h.block([0, -0.975, 13.0 - S0], [0.006, 0, 0], [0, 0.05, 0.0], [0, -0.02, 0.09]);
      /* ---- legs ---- */
      bn('leg');
      h.mat('white').cyl([1.32, -0.35, 12.75 - S0], [1.58, -1.2, 12.8 - S0], 0.085, 16);
      h.mat('chrome').cyl([1.575, -1.18, 12.8 - S0], [1.62, -1.5, 12.82 - S0], 0.058, 16);
      h.mat('white').cyl([1.62, -1.48, 12.82 - S0], [1.625, -1.66, 12.85 - S0], 0.075, 14);
      h.cyl([1.5, -1.6, 12.85 - S0], [1.72, -1.6, 12.85 - S0], 0.05, 12);
      h.cyl([1.2, -0.4, 12.2 - S0], [1.52, -1.05, 12.74 - S0], 0.034, 10).cyl([1.2, -0.4, 13.35 - S0], [1.52, -1.05, 12.86 - S0], 0.034, 10);
      h.mat('alu').tube([[1.52, -1.12, 12.7 - S0], [1.56, -1.34, 12.58 - S0], [1.6, -1.55, 12.72 - S0]], 0.018, 6);
      h.pipe([[1.4, -0.45, 12.66 - S0], [1.56, -1.15, 12.7 - S0], [1.64, -1.4, 12.68 - S0], [1.66, -1.58, 12.76 - S0]], 0.008, 'hydG');
      h.mat('lamp').ball([1.5, -0.9, 12.62 - S0], 0.055, 10);
      bn('whl');
      const tyre = (c, R, w) => {
        const X = [1, 0, 0];
        h.mat('tyre').rev(add(c, X, -w / 2), add(c, X, w / 2), [[0.02, R * 0.56], [0, R * 0.7], [0.012, R * 0.88], [w * 0.16, R * 0.975], [w * 0.36, R], [w * 0.64, R], [w * 0.84, R * 0.975], [w - 0.012, R * 0.88], [w, R * 0.7], [w - 0.02, R * 0.56]], 30, { smooth: 0.5 });
        h.mat('dark', 0.5);
        for (const d of [-0.05, 0, 0.05]) h.rev(add(c, X, d * w * 4 - 0.004), add(c, X, d * w * 4 + 0.004), [[0, R * 1.0012], [0.008, R * 1.0012]], 30);
        h.mat('white').rev(add(c, X, -w / 2 + 0.02), add(c, X, w / 2 - 0.02), [[0.03, 0.05], [0.03, R * 0.3], [0, R * 0.5], [0, R * 0.57], [w - 0.04, R * 0.57], [w - 0.04, R * 0.5], [w - 0.07, R * 0.3], [w - 0.07, 0.05]], 20);
      };
      tyre([1.62, -1.6, 12.85 - S0], 0.47, 0.29);
      bn();
    });
    /* ================= in the middle, once ================= */
    if (hi) {
      h.b = B.nleg;
      h.mat('white').cyl([0, -0.5, 5.75 - S0], [0, -1.28, 5.42 - S0], 0.065, 14);
      h.mat('chrome').cyl([0, -1.26, 5.43 - S0], [0, -1.5, 5.35 - S0], 0.045, 14);
      h.mat('white').block([0, -1.52, 5.35 - S0], [0.17, 0, 0], [0, 0.045, 0], [0, 0, 0.05]);
      for (const x of [-0.155, 0.155]) h.block([x, -1.63, 5.35 - S0], [0.016, 0, 0], [0, 0.13, 0], [0, 0, 0.045]);
      h.cyl([0, -0.98, 5.55 - S0], [0, -0.55, 4.75 - S0], 0.036, 10);
      h.mat('lamp').ball([-0.12, -1.0, 5.45 - S0], 0.05, 10).ball([0.12, -1.0, 5.45 - S0], 0.05, 10);
      h.pipe([[0.05, -0.6, 5.65 - S0], [0.075, -1.2, 5.4 - S0], [0.1, -1.5, 5.3 - S0]], 0.007, 'hydB');
      h.b = B.nwhl;
      {
        const c = [0, -1.72, 5.35 - S0],
          X = [1, 0, 0],
          R = 0.29,
          w = 0.22;
        h.mat('tyre').rev(add(c, X, -w / 2), add(c, X, w / 2), [[0.02, R * 0.56], [0, R * 0.72], [0.01, R * 0.88], [w * 0.2, R * 0.98], [w * 0.4, R], [w * 0.6, R], [w * 0.8, R * 0.98], [w - 0.01, R * 0.88], [w, R * 0.72], [w - 0.02, R * 0.56]], 26, { smooth: 0.5 });
        h.mat('white').rev(add(c, X, -w / 2 + 0.02), add(c, X, w / 2 - 0.02), [[0.02, 0.03], [0, R * 0.5], [0, R * 0.57], [w - 0.04, R * 0.57], [w - 0.04, R * 0.5], [w - 0.06, 0.03]], 18);
      }
      h.b = 0;
      cockpit(h);
      words(h);
    }
    return h.geo(true);
  };
  const F0 = { ...Rp, kx: null, ky: null };
  /* the two lines of the lower corner are only known inside f22.js: read them off the shape */
  F0.kx = (s) => Rp.loM(s, 1)[0] < 0 ? 0 : kc(s)[0];
  F0.ky = (s) => Rp.loM(s, 3)[1];
  const kc = (s) => {
    const a = Rp.loM(s, 2);
    return [a[0] + 0.16, a[1]];
  };
  const tb0 = F.tb;

  /* ---------- the office: seat, man, screens. All of it hangs under the glass ---------- */
  const cockpit = (h) => {
    h.b = B.cab;
    const p = (x, y, s) => [x, y, s - S0];
    /* tub */
    h.mat('rpEdge', 0.35);
    const SS = lin(3.0, 6.6, 12);
    for (const sx of [1, -1]) {
      h.sx = sx;
      patch(h, (s, t) => { const w = Rp.wc(s) * 0.98, y = Rp.ft(s) - 0.012; return [w, mix(y, 0.1, t), s]; }, SS, [0, 0.5, 1], { s: 1, k: 0 });
      /* sill: a seal of rubber, and the frame of the canopy sits on it */
      h.mat('rubber');
      patch(h, (s, t) => { const w = Rp.wc(s), y = Rp.ft(s); return [w - 0.05 + 0.06 * t, y + 0.006 * Math.sin(Math.PI * t), s]; }, SS, [0, 0.5, 1], { s: 1, k: 0 });
      h.b = B.can;
      h.mat('rp');
      patch(h, (s, t) => { const a = arch(s, mix(0.86, 1, t)); return [a[0] + 0.004, a[1] + 0.006, s]; }, uni(lin(2.97, 3.4, 6), lin(3.4, 6.55, 14)), [0, 0.5, 1], { s: 1, uv: F.uvTop });
      h.mat('rubber');
      h.b = B.cab;
      patch(h, (s, t) => { const a = arch(s, mix(0.83, 1, t)); return [a[0] * 0.965, a[1], s]; }, uni(lin(3.05, 3.4, 4), lin(3.4, 6.5, 12)), [0, 1], { s: -1, k: 0 });
      h.b = B.can;
      /* the hoop at the back */
      h.mat('rp');
      patch(h, (s, t) => { const a = arch(s, t); return [a[0] + 0.003, a[1] + 0.005, s]; }, [6.42, 6.55], lin(0, 1, 10), { s: 1, uv: F.uvTop });
      h.b = B.cab;
      h.mat('rpEdge', 0.35);
    }
    h.sx = 1;
    h.face([p(-0.6, 0.1, 3), p(-0.6, 0.1, 6.7), p(0.6, 0.1, 6.7), p(0.6, 0.1, 3)]);
    h.face([p(-0.52, 0.1, 6.55), p(-0.52, 0.8, 6.55), p(0.52, 0.8, 6.55), p(0.52, 0.1, 6.55)]);
    /* deck behind the seat with its boxes */
    h.mat('dark', 0.7).block(p(0, 0.72, 6.1), [0.46, 0, 0], [0, 0.03, 0], [0, 0, 0.42]);
    for (const [x, s, w, d] of [[-0.24, 6.0, 0.13, 0.14], [0.22, 6.1, 0.15, 0.2], [0, 6.3, 0.09, 0.1]]) h.mat('black').block(p(x, 0.79, s), [w, 0, 0], [0, 0.05, 0], [0, 0, d]);
    /* seat */
    h.mat('black');
    const bk = 0.32;
    h.block(p(0, 0.62, 5.42), [0.24, 0, 0], [0, 0.44 * Math.cos(bk), 0.44 * Math.sin(bk)], [0, -0.05 * Math.sin(bk), 0.05 * Math.cos(bk)]);
    h.block(p(0, 0.27, 4.98), [0.24, 0, 0], [0, 0.06, 0], [0, 0, 0.27]);
    h.mat([0.05, 0.06, 0.04, 0.9, 0]).block(p(0, 0.345, 4.98), [0.2, 0, 0], [0, 0.025, 0], [0, 0, 0.24]);
    h.block(p(0, 0.62, 5.35), [0.18, 0, 0], [0, 0.34 * Math.cos(bk), 0.34 * Math.sin(bk)], [0, -0.03, 0.05]);
    h.mat('black').block(p(0, 1.09, 5.56), [0.15, 0, 0], [0, 0.11, 0.02], [0, 0, 0.07]);
    h.mat('dark').cyl(p(-0.22, 0.2, 5.5), p(-0.22, 1.12, 5.72), 0.028, 8).cyl(p(0.22, 0.2, 5.5), p(0.22, 1.12, 5.72), 0.028, 8);
    /* the loop one pulls to get out */
    h.mat([0.75, 0.55, 0.03, 0.5, 0]).tube([p(-0.09, 0.34, 4.72), p(-0.08, 0.44, 4.68), p(0.08, 0.44, 4.68), p(0.09, 0.34, 4.72)], 0.012, 6);
    /* the man is a dummy like all others: yellow face, marks, helmet */
    h.mat('sage');
    h.tube([p(0, 0.36, 5.05), p(0, 0.56, 5.18), p(0, 0.76, 5.24), p(0, 0.86, 5.22)], (S) => mix(0.17, 0.12, S * 1.6), 12, { cap: 1 });
    h.mat([0.16, 0.17, 0.15, 0.8, 0]).tube([p(-0.13, 0.5, 5.06), p(-0.13, 0.7, 5.1), p(-0.1, 0.84, 5.18)], 0.035, 6).tube([p(0.13, 0.5, 5.06), p(0.13, 0.7, 5.1), p(0.1, 0.84, 5.18)], 0.035, 6);
    h.mat('sage');
    /* right hand on the stick at the side, left on the throttles */
    h.tube([p(0.17, 0.78, 5.2), p(0.27, 0.6, 5.12), p(0.33, 0.5, 4.92), p(0.36, 0.49, 4.66)], 0.05, 8, { cap: 1 });
    h.tube([p(-0.17, 0.78, 5.2), p(-0.28, 0.6, 5.1), p(-0.35, 0.47, 4.85), p(-0.37, 0.45, 4.62)], 0.05, 8, { cap: 1 });
    h.tube([p(0.1, 0.42, 5.0), p(0.13, 0.52, 4.6), p(0.13, 0.36, 4.22), p(0.12, 0.2, 3.95)], 0.07, 8, { cap: 1 });
    h.tube([p(-0.1, 0.42, 5.0), p(-0.13, 0.52, 4.6), p(-0.13, 0.36, 4.22), p(-0.12, 0.2, 3.95)], 0.07, 8, { cap: 1 });
    h.mat('dyY').ball(p(0.36, 0.5, 4.63), 0.045, 8).ball(p(-0.37, 0.46, 4.6), 0.045, 8);
    h.b = B.head;
    h.mat('dyY').rev(p(0, 0.82, 5.18), p(0, 0.96, 5.14), [[0, 0.055], [0.14, 0.05]], 10);
    h.rev(p(0, 0.92, 5.08), p(0, 1.18, 5.08), [[0, 0.02], [0.03, 0.06], [0.09, 0.09], [0.16, 0.096], [0.22, 0.075], [0.26, 0]], 14, { smooth: true });
    h.mat([0.3, 0.32, 0.32, 0.35, 0]).rev(p(0, 0.99, 5.11), p(0, 1.235, 5.12), [[0, 0.105], [0.06, 0.128], [0.13, 0.13], [0.19, 0.1], [0.23, 0.045], [0.24, 0]], 18, { smooth: true });
    h.mat([0.01, 0.01, 0.012, 0.05, 0.4]).rev(p(0, 1.01, 5.05), p(0, 1.13, 5.045), [[0, 0.085], [0.02, 0.1], [0.08, 0.102], [0.12, 0.08]], 16, { smooth: true });
    h.mat('black').tube([p(0, 0.99, 4.98), p(0.0, 0.94, 4.965), p(0.03, 0.8, 5.0), p(0.12, 0.62, 5.06)], 0.026, 8);
    h.b = B.cab;
    /* panel: four big screens and two small ones, glare shield, the glass one looks through */
    const tl = 0.32,
      up = [0, Math.cos(tl), Math.sin(tl) * -1],
      scr = (x, y, s, w, hh, k) => {
        const c = p(x, y, s),
          X = [w / 2, 0, 0],
          Y = mul(up, hh / 2),
          N = nrm(crs(X, Y)),
          q = add(c, N, 0.006),
          k0 = h.k;
        h.mat('black').block(add(c, N, -0.012), [w / 2 + 0.012, 0, 0], mul(up, hh / 2 + 0.012), mul(N, 0.014));
        h.mat([1, 1, 1, 0.25, 0]).k = 12 + k / 10;
        h.face([add(add(q, X, -1), Y, -1), add(add(q, X, 1), Y, -1), add(add(q, X, 1), Y, 1), add(add(q, X, -1), Y, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        h.k = k0;
      };
    h.mat('rpEdge', 0.3).block(p(0, 0.6, 4.02), [0.44, 0, 0], mul(up, 0.24), [0, 0.01, 0.03]);
    scr(0, 0.62, 4.06, 0.2, 0.2, 2);
    scr(-0.225, 0.64, 4.06, 0.16, 0.16, 1);
    scr(0.225, 0.64, 4.06, 0.16, 0.16, 3);
    scr(0, 0.42, 4.13, 0.16, 0.16, 4);
    scr(-0.1, 0.785, 4.0, 0.1, 0.075, 5);
    scr(0.1, 0.785, 4.0, 0.1, 0.075, 6);
    h.mat('black').block(p(0, 0.87, 3.86), [0.36, 0, 0], [0, 0.02, 0], [0, -0.01, 0.2]);
    h.block(p(0, 0.92, 3.8), [0.1, 0, 0], [0, 0.035, 0], [0, 0, 0.12]);
    h.mat('steel').tube([p(-0.12, 0.92, 3.86), p(-0.125, 1.12, 3.93)], 0.007, 5).tube([p(0.12, 0.92, 3.86), p(0.125, 1.12, 3.93)], 0.007, 5);
    for (const x of [-0.42, 0.42]) h.mat('black').block(p(x, 0.4, 4.8), [0.075, 0, 0], [0, 0.03, 0], [0, 0, 0.6]);
    for (const x of [-0.42, 0.42]) for (let i = 0; i < 6; i++) h.mat(i % 3 ? 'dark' : 'white', 0.5).block(p(x, 0.435, 4.35 + i * 0.17), [0.05, 0, 0], [0, 0.007, 0], [0, 0, 0.045]);
    h.b = B.stick;
    h.mat('black').cyl(p(0.36, 0.42, 4.62), p(0.35, 0.56, 4.6), 0.02, 8);
    h.b = B.cab;
    h.mat('black').block(p(-0.37, 0.47, 4.58), [0.045, 0, 0], [0, 0.03, 0], [0, 0, 0.05]);
    h.b = 0;
  };
  /* ---------- words on the skin: small sheets that follow it ---------- */
  const words = (h) => {
    const put = (i, f, w, flip, tone = 1) => {
      /* f(a,b) with a,b in 0..1 gives a point on the skin; the word runs along a */
      const cx = (i % 4) / 4,
        cy = 1 - (((i / 4) | 0) + 1) / 3;
      const k0 = h.k;
      h.mat([1, 1, 1, 0.55, 0.1], tone);
      patch(h, f, lin(0, 1, 3), [0, 0.5, 1], { s: flip, k: 13, uv: (p, a, b) => [cx + 0.004 + (a) * 0.242, cy + 0.01 + (1 - b) * 0.313] });
      h.k = k0;
      void w;
    };
    const L = 0.004;
    for (const sd of [1, -1]) {
      const sideM = (s, y) => { let t = 0.5; for (let i = 0; i < 12; i++) { const p = Rp.loM(s, t); t = clamp(t + (p[1] - y) * 0.9, 0, 1); } const p = Rp.loM(s, t); return [sd * (p[0] + L), p[1], s]; };
      const sideF = (s, t) => { const p = Rp.upF(s, t); return [sd * (p[0] + L), p[1] + L, s]; };
      /* letters run forward on the right side and aft on the left */
      const run = (a, s0, l) => (sd > 0 ? s0 + l * (1 - a) : s0 + l * a);
      put(2, (a, b) => sideM(run(a, 6.95, 0.42), mix(-0.2, -0.36, b)), 0, sd > 0 ? 1 : 1);
      put(3, (a, b) => sideF(run(a, 4.55, 0.4), mix(0.55, 0.72, b)), 0, 1);
      put(8, (a, b) => sideM(run(a, 11.45, 0.36), mix(-0.3, -0.45, b)), 0, 1);
      put(7, (a, b) => { const s = run(a, 15.2, 0.45); return [sd * 1.0, 0, s].map((v, i) => (i === 1 ? Rp.upM(s, 0.35)[1] + 0.012 : i === 0 ? sd * mix(0.75, 0.95, b) : v)); }, 0, sd);
      /* tails: whose they are, and a number */
      const fin = (i, h0, h1, s0, l, nn) => put(i, (a, b) => { const hh = mix(h1, h0, b), s = nn * sd > 0 ? s0 + l * (1 - a) : s0 + l * a, p = FN.at(hh, s, nn * 0.0); const c = clamp((s - FN.le(hh)) / (FN.te(hh) - FN.le(hh)), 0.001, 1), t = 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * 0.045 * (FN.te(hh) - FN.le(hh)) + 0.006; const q = FN.at(hh, s, nn * t); void p; return [q[0] * sd, q[1], q[2]]; }, 0, nn * sd > 0 ? 1 : 1);
      for (const nn of [1, -1]) {
        fin(4, 1.2, 1.46, 13.5, 0.62, nn);
        fin(5, 0.92, 1.16, 13.6, 0.42, nn);
        fin(10, 1.95, 2.25, 13.75, 0.5, nn);
      }
    }
  };

  /* ---------- the glass: one piece, a breath of gold on it ---------- */
  const glassGeo = (q) => {
    const h = new Hd.Hard(),
      U1 = uni(lin(2.955, 3.3, Math.round(6 * q)), lin(3.3, 6.5, Math.round(20 * q)));
    h.b = B.can;
    for (const sx of [1, -1]) {
      h.sx = sx;
      patch(h, arch, U1, lin(0, 0.9, Math.round(14 * q)), { s: 1, k: 0 });
    }
    return h.geo(true);
  };
  const glassMat = () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.03, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1, specularIntensity: 1, ior: 1.6 });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
 {/* what is mirrored is added, what lies behind is seen through smoky gold; the film shines gold where it is met straight and pale where one looks along it */
 float f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));vec3 g=mix(vec3(1.,.66,.26),vec3(1.,.93,.8),smoothstep(.35,1.,f));float a=mix(.44,.86,pow(f,2.));gl_FragColor=vec4(gl_FragColor.rgb*g*mix(8.5,1.9,smoothstep(0.,.8,f)),a);}`,
      );
    };
    /* one pass: drawn twice, inside and outside would each ask for a program of their own */
    m.forceSinglePass = true;
    m.customProgramCacheKey = () => 'f22g';
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    return m;
  };

  /* ================= an aircraft ================= */
  /* words lie on the skin: they throw no shadow, or each would sit in a dark box */
  let DM;
  const depthMat = () => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec3 aK;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif(aK.z>10.5)gl_Position=vec4(2.,2.,2.,1.);');
    };
    m.customProgramCacheKey = () => 'f22d';
    return m;
  };
  let G1, G2, GG, GM, GC;
  const LVL = [1, 0.4];
  Rp.prep = () => {
    if (G1) return;
    G1 = build(1);
    G2 = build(LVL[1]);
    GG = glassGeo(1);
    GM = glassMat();
    GC = [0, 1].map((k) => {
      const h = new Hd.Hard();
      missile(h, k, [0, 0, 0], [1, 2, 3, 4]);
      return h.geo(true);
    });
    Rp.tris = [G1.index.count / 3, G2.index.count / 3];
  };
  Rp.shot = (k) => {
    Rp.prep();
    const R = new Hd.Rig(5);
    for (let i = 0; i < 5; i++) R.bone();
    const m = R.mesh(GC[k], Rp.mat(), [0, 0, 0], 2.2);
    m.castShadow = true;
    m.userData.fz = 1;
    /* four fins, each turns about the line it sticks out along. p: nose up, y: nose right, r: roll; radians */
    const M = new THREE.Matrix4(),
      z = k ? -1.51 + 0.585 : -1.83 + 3.42;
    m.userData.steer = (p, y, r) => {
      for (let i = 0; i < 4; i++) {
        const an = Math.PI / 4 + (i * Math.PI) / 2,
          c = Math.cos(an),
          s = Math.sin(an),
          a = clamp((k ? -1 : 1) * (p * c - y * s) + r, -0.42, 0.42);
        M.makeRotationAxis(ta.set(c, s, 0), a);
        M.setPosition(0 - M.elements[8] * z, 0 - M.elements[9] * z, z - M.elements[10] * z);
        R.set(i + 1, M);
      }
      R.update();
    };
    m.userData.steer(0, 0, 0);
    return m;
  };
  Rp.make = () => {
    Rp.prep();
    const g = new THREE.Group(),
      rig = new Hd.Rig(BN.length);
    BN.forEach(() => rig.bone());
    const near = rig.mesh(G1, Rp.mat(), [0, 0.6, -1.1], 11.5),
      far = rig.mesh(G2, Rp.mat(), [0, 0.6, -1.1], 11.5),
      glass = rig.mesh(GG, GM, [0, 1, -5.8], 2.4);
    near.castShadow = true;
    near.receiveShadow = true;
    near.customDepthMaterial = DM ??= depthMat();
    far.visible = false;
    glass.renderOrder = 3;
    for (const o of [near, far, glass]) o.userData.fz = 1;
    g.add(near, far, glass);
    const ac = { g, rig, near, far, glass, st: {}, out: new Uint8Array(8), a: {} };
    g.visible = false;
    Rp.pose(ac, {}, 0);
    return ac;
  };

  /* ---------- movement ---------- */
  const M = new THREE.Matrix4(),
    MT = new THREE.Matrix4(),
    ax = V3(),
    ho = V3(),
    q0 = new THREE.Quaternion(),
    sca = V3(1, 1, 1),
    off = V3();
  /* turn part n about its hinge, moved along by d */
  const turn = (ac, n, a, dx = 0, dy = 0, dz = 0) => {
    if (ac.lost?.[n]) return;
    const i = B[n],
      H0 = HI[i],
      L = n.endsWith('L') && n !== 'gun';
    ho.copy(H0.p);
    ax.copy(H0.d);
    if (L) {
      /* mirror image: the point changes sides; the axis too, and the turn runs the other way round */
      ho.x = -ho.x;
      ax.y = -ax.y;
      ax.z = -ax.z;
    }
    q0.setFromAxisAngle(ax, a);
    M.makeRotationFromQuaternion(q0);
    off.copy(ho).applyQuaternion(q0);
    M.setPosition(ho.x - off.x + (L ? -dx : dx), ho.y - off.y + dy, ho.z - off.z + dz);
    ac.rig.set(i, M);
  };
  const hide = (ac, n) => {
    MT.makeScale(0, 0, 0);
    ac.rig.set(B[n], MT);
  };
  Rp.turn = turn;
  /* seen from his own seat a man has no head */
  Rp.headless = (ac) => {
    hide(ac, 'head');
    if (Rp.pit?.g.visible) {
      /* and he sits in the office that was built for his eyes: the small one of the outside view is taken away */
      hide(ac, 'cab');
      hide(ac, 'stick');
    } else ac.rig.set(B.cab, M.identity());
    ac.rig.update();
    ac.dirty = true;
  };
  const D0 = { ail: 0, ele: 0, rud: 0, flap: 0, slat: 0, brake: 0, gear: 0, canopy: 0, bay: 0, side: 0, gun: 0, nz: 0, open: 0.35, lookX: 0, lookY: 0, wheel: 0, fd: 0, fc: 0 };
  Rp.pose = (ac, s, dt) => {
    if (ac.pcs) return;
    const a = ac.a;
    let go = !a.on;
    a.on = 1;
    for (const k in D0) {
      const v = s[k] ?? D0[k];
      /* fast surfaces follow in no time, doors and legs take theirs outside */
      if (a[k] === undefined || Math.abs(a[k] - v) > 2e-4) {
        a[k] = v;
        go = true;
      }
    }
    if (!go && !ac.dirty) return;
    ac.dirty = false;
    for (const sd of ['R', 'L']) {
      const k = sd === 'R' ? 1 : -1;
      turn(ac, 'lef' + sd, a.slat * 0.42);
      /* right hinges run outwards: a positive turn about +x lifts the rear edge down */
      turn(ac, 'flp' + sd, a.flap * 0.5 + a.ail * k * 0.28 - a.brake * 0.35);
      turn(ac, 'ail' + sd, a.ail * k * 0.4 - a.flap * 0.12 + a.brake * 0.45);
      turn(ac, 'stb' + sd, -a.ele * 0.42 + a.ail * k * 0.12);
      turn(ac, 'rud' + sd, -a.rud * 0.5 * k + a.brake * 0.45);
      const op = mix(0.1, -0.09, a.open);
      turn(ac, 'noU' + sd, op - a.nz);
      turn(ac, 'noL' + sd, -op - a.nz);
      const e = ss(0, 1, a.bay),
        f = ss(0, 1, a.side);
      /* the two halves of a door fold against each other */
      turn(ac, 'mdO' + sd, e * 1.75);
      turn(ac, 'mdI' + sd, -e * 1.62);
      turn(ac, 'sdU' + sd, f * 1.45);
      turn(ac, 'sdL' + sd, -f * 1.9);
      const gd = ss(0, 0.35, a.gear),
        gl = ss(0.25, 1, a.gear);
      turn(ac, 'ndr' + sd, gd * 1.55);
      turn(ac, 'ldr' + sd, gd * 1.5);
      /* legs fold in and forward */
      turn(ac, 'leg' + sd, (1 - gl) * -1.32, 0, (1 - gl) * 0.12, 0);
      if (a.gear < 0.02) {
        hide(ac, 'leg' + sd);
        hide(ac, 'whl' + sd);
      } else {
        const i = B['whl' + sd];
        const H1 = HI[i],
          L = sd === 'L';
        ho.copy(H1.p);
        if (L) ho.x = -ho.x;
        MT.makeTranslation(ho.x, ho.y, ho.z).multiply(M2.makeRotationX(-a.wheel)).multiply(M3.makeTranslation(-ho.x, -ho.y, -ho.z));
        M.fromArray(ac.rig.a, B['leg' + sd] * 16).multiply(MT);
        ac.rig.set(i, M);
      }
      /* the door turns out of the way, then the plate comes down and locks */
      const fd = ss(0, 0.5, a.fd),
        fx = ss(0.42, 1, a.fd);
      turn(ac, 'fdr' + sd, fd * 1.9);
      MT.makeTranslation(0, -0.115 * fx, 0);
      ac.rig.set(B['fbx' + sd], MT);
      for (let i = 0; i < 6; i++) i < a.fc ? hide(ac, 'fc' + i + sd) : (MT.makeTranslation(0, -0.115 * fx, 0), ac.rig.set(B['fc' + i + sd], MT));
      for (let i = 0; i < 4; i++) {
        const w = ac.ms?.[sd + i];
        if (w?.gone || (!a.bay && !a.side && i < 4 && !w)) hide(ac, 'ms' + i + sd);
        else {
          MT.makeTranslation((w?.x || 0) * k, w?.y || 0, w?.z || 0);
          ac.rig.set(B['ms' + i + sd], MT);
        }
        MT.makeTranslation((w?.ex || 0) * k, w?.ey || 0, 0);
        ac.rig.set(B['ej' + i + sd], MT);
      }
    }
    turn(ac, 'can', a.canopy * 0.75);
    {
      /* the head: turn, then nod */
      const H0 = HI[B.head];
      ho.copy(H0.p);
      M.makeTranslation(ho.x, ho.y, ho.z)
        .multiply(M2.makeRotationY(-a.lookX))
        .multiply(M3.makeRotationX(a.lookY))
        .multiply(MT.makeTranslation(-ho.x, -ho.y, -ho.z));
      ac.rig.set(B.head, M);
    }
    turn(ac, 'stick', a.ele * 0.12);
    const gl = ss(0.25, 1, a.gear);
    turn(ac, 'nleg', (1 - gl) * 1.62, 0, (1 - gl) * 0.1, 0);
    if (a.gear < 0.02) {
      hide(ac, 'nleg');
      hide(ac, 'nwhl');
    } else {
      ho.copy(HI[B.nwhl].p);
      MT.makeTranslation(ho.x, ho.y, ho.z).multiply(M2.makeRotationX(-a.wheel * 1.6)).multiply(M3.makeTranslation(-ho.x, -ho.y, -ho.z));
      M.fromArray(ac.rig.a, B.nleg * 16).multiply(MT);
      ac.rig.set(B.nwhl, M);
    }
    turn(ac, 'gun', -a.gun * 1.3);
    ac.rig.update();
  };
  const M2 = new THREE.Matrix4(),
    M3 = new THREE.Matrix4();
  /* ---------- it breaks: wings, tails and the canopy go their own ways, each with the turn it had ---------- */
  const PC = [
    { b: ['wng', 'lef', 'flp', 'ail'], c: [3.6, 0, 1.6], p: 0.85 },
    { b: ['fin', 'rud'], c: [2.3, 1.8, 3.3], p: 0.8 },
    { b: ['stb'], c: [3, 0, 6], p: 0.75 },
  ];
  /* one part comes off, the rest flies on: n e.g. 'ail', sd 'R' or 'L'. A wing takes with it what hangs on it */
  const HANG = { wng: PC[0].b, fin: PC[1].b },
    KG = { wng: 0.35, fin: 0.5, stb: 0.5, can: 1.2, lef: 1.1, flp: 0.9, ail: 1.3, rud: 1.1 };
  Rp.shed = (ac, v, n, sd, push) => {
    if (ac.pcs || ac.lost?.[n + sd]) return null;
    const rn = () => Math.random() - 0.5,
      k = sd === 'L' ? -1 : 1,
      c = V3(),
      w = PC.find((q) => q.b[0] === n),
      nm = (HANG[n] || [n]).map((q) => q + sd).filter((q) => !ac.lost?.[q]);
    if (w) c.set(w.c[0] * k, w.c[1], w.c[2]);
    else if (HI[B[n + sd]]) (c.copy(HI[B[n + sd]].p), (c.x = Math.abs(c.x) * k), n === 'can' && c.set(0, 1, -5.8));
    ac.lost ??= {};
    for (const q of nm) ac.lost[q] = 1;
    ac.g.updateMatrixWorld();
    const p = { i: nm.map((q) => B[q]), c, v: V3(k * (3 + Math.random() * 9), 3 + rn() * 10, 8 + rn() * 14).applyQuaternion(ac.g.quaternion).add(v), w: V3(rn() * 16, rn() * 10, rn() * 20), q: ac.g.quaternion.clone(), d: KG[n] || 0.9, t: 0 };
    if (push) p.v.add(push);
    p.p = c.clone().applyMatrix4(ac.g.matrixWorld);
    p.m0 = p.i.map((i) => new THREE.Matrix4().fromArray(ac.rig.a, i * 16));
    (ac.fly ??= []).push(p);
    for (const o of [ac.near, ac.far, ac.glass]) o.frustumCulled = false;
    return p;
  };
  const go = (ac, p, dt) => {
    const V = p.v.length(),
      lw = p.w.length();
    p.v.multiplyScalar(Math.max(0, 1 - p.d * 0.006 * V * dt));
    p.v.y -= 9.81 * dt;
    p.p.addScaledVector(p.v, dt);
    if (lw > 0.01) p.q.premultiply(tq.setFromAxisAngle(ta.copy(p.w).divideScalar(lw), lw * dt));
    p.i.forEach((i, j) => {
      M.compose(p.p, p.q, sca).premultiply(MT).multiply(M3.makeTranslation(-p.c.x, -p.c.y, -p.c.z)).multiply(p.m0[j]);
      ac.rig.set(i, M);
    });
  };
  /* where the lost parts are by now, seen from the aircraft at p, q */
  Rp.drift = (ac, p, q, dt) => {
    const L = ac.fly;
    if (!L?.length) return;
    MT.compose(p, q, sca).invert();
    for (let k = L.length; k--; ) {
      const f = L[k];
      f.t += dt;
      if (f.t > 9 || f.p.y < 0) {
        const Z = new THREE.Matrix4().makeScale(0, 0, 0);
        for (const i of f.i) ac.rig.set(i, Z);
        L.splice(k, 1);
      } else go(ac, f, dt);
    }
    ac.rig.update();
    if (!L.length && !ac.pcs) for (const o of [ac.near, ac.far, ac.glass]) o.frustumCulled = true;
  };
  Rp.breakup = (ac, v) => {
    const L = [],
      rn = () => Math.random() - 0.5;
    for (const sd of ['R', 'L'])
      for (const q of PC) {
        if (Math.random() > q.p || ac.lost?.[q.b[0] + sd]) continue;
        const k = sd === 'R' ? 1 : -1;
        L.push({ i: q.b.filter((n) => !ac.lost?.[n + sd]).map((n) => B[n + sd]), c: V3(q.c[0] * k, q.c[1], q.c[2]), v: V3(k * (4 + Math.random() * 16), rn() * 22, rn() * 20 + 6), w: V3(rn() * 9, rn() * 6, rn() * 14), q: new THREE.Quaternion(), d: 0.4 + Math.random() * 0.5, m0: null });
      }
    if (!ac.lost?.can) L.push({ i: [B.can], c: V3(0, 1, -5.8), v: V3(rn() * 6, 14, 12), w: V3(rn() * 12, rn() * 4, rn() * 8), q: new THREE.Quaternion(), d: 1.2 });
    /* each piece is kept in the world, not on the body that spins away under it */
    ac.pcs = L;
    ac.g.updateMatrixWorld();
    for (const p of L) {
      p.v.applyQuaternion(ac.g.quaternion).add(v);
      p.p = p.c.clone().applyMatrix4(ac.g.matrixWorld);
      p.q.copy(ac.g.quaternion);
      p.m0 = p.i.map((i) => new THREE.Matrix4().fromArray(ac.rig.a, i * 16));
    }
    for (const o of [ac.near, ac.far, ac.glass]) o.frustumCulled = false;
    return L;
  };
  const tq = new THREE.Quaternion(),
    ta = V3();
  Rp.tumble = (s, dt) => {
    const ac = s.ac;
    if (!ac.pcs) return;
    MT.compose(s.p, s.q, sca).invert();
    for (const p of ac.pcs) go(ac, p, dt);
    ac.rig.update();
    Rp.drift(ac, s.p, s.q, dt);
  };
  Rp.whole = (ac) => {
    ac.pcs = null;
    ac.lost = null;
    ac.fly = [];
    ac.a = {};
    for (const n of ['wngR', 'wngL', 'finR', 'finL']) ac.rig.set(B[n], M.identity());
    for (const o of [ac.near, ac.far, ac.glass]) o.frustumCulled = true;
  };
}
