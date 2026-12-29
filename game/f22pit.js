/* The office of the F-22 as its pilot sees it: built for a pair of eyes 5.1 m behind the nose, shown only from the seat.
   Everything a hand can reach is really there: six screens with their keys, the glass in front with its frame, a keypad, two consoles with switches, a stick at the right and throttles at the left, gloves, sleeves, knees.
   The screens are live. Axes of the aircraft: x right, y up, z aft; s is metres from the nose. */
{
  const S0 = 10.6,
    { v: Vv } = Hd,
    { add, mul, crs, nrm, sub } = Vv,
    { patch, lin } = Rp.fn,
    p = (x, y, s) => [x, y, s - S0];
  /* where the eyes are */
  const EYE = V3(0, 1.13, 5.1 - S0);
  /* the glass: its lower edge, upper edge, half width there; leaning towards the pilot */
  const GL = { y0: 0.9, s0: 4.02, y1: 1.3, s1: 4.34, w0: 0.225, w1: 0.2 };
  Rp.pit = null;
  const M = {
    skin: [0.05, 0.055, 0.062, 0.62, 0],
    frame: [0.105, 0.115, 0.125, 0.5, 0.15],
    face: [0.02, 0.022, 0.025, 0.55, 0],
    con: [0.055, 0.06, 0.066, 0.6, 0],
    pad: [0.016, 0.017, 0.018, 0.95, 0],
    key: [0.075, 0.08, 0.085, 0.55, 0],
    mark: [0.62, 0.64, 0.62, 0.6, 0],
    suit: [0.1, 0.108, 0.082, 0.92, 0],
    suitD: [0.066, 0.072, 0.054, 0.92, 0],
    glove: [0.095, 0.1, 0.075, 0.8, 0],
    palm: [0.15, 0.13, 0.09, 0.75, 0],
    yel: [0.75, 0.52, 0.03, 0.5, 0],
  };
  const BNS = { stick: 1, thr: 2, trig: 3, pedR: 4, pedL: 5 };
  /* a screen: middle, width, height, name; q its corner points for the picture */
  const SCR = [];
  const build = () => {
    const h = new Hd.Hard(),
      R = RNG(5150);
    /* the deeper in the tub, the less sky it sees */
    h.fx = (q) => [mix(0.32, 1, ss(0.05, 0.8, q[1])), 0];
    /* ---------- walls: ribs, a padded sill, boxes ---------- */
    const SS = lin(3.3, 6.5, 18);
    for (const sx of [1, -1]) {
      h.sx = sx;
      h.mat(M.skin);
      patch(h, (s, t) => { const w = Rp.wc(s) * 0.985, y = Rp.ft(s) - 0.012; return [w - 0.05 * Math.sin(Math.PI * t) * 0.6 - 0.02 * t, mix(y, 0.08, t), s]; }, SS, lin(0, 1, 6), { s: 1, k: 0 });
      for (let i = 0; i < 9; i++) {
        const s = 3.7 + i * 0.32,
          w = Rp.wc(s);
        h.mat(M.con).block(p(w - 0.035, 0.55, s), [0.012, 0, 0], [0.012, 0.17, 0], [0, 0, 0.012]);
      }
      /* a cable tray and pipes along the wall */
      h.mat('black').tube(lin(3.8, 6.2, 8).map((s) => p(Rp.wc(s) - 0.05, 0.6, s)), 0.011, 6);
      h.mat('wireB').tube(lin(3.8, 6.2, 8).map((s) => p(Rp.wc(s) - 0.047, 0.575, s)), 0.007, 5);
      /* sill: a soft roll, then the seal the glass comes down on */
      h.mat(M.pad);
      patch(h, (s, t) => { const w = Rp.wc(s), y = Rp.ft(s), a = Math.PI * t; return [w - 0.045 - 0.04 * Math.cos(a), y - 0.012 + 0.026 * Math.sin(a), s]; }, SS, lin(0, 1, 8), { s: 1, k: 0 });
      h.mat('rubber');
      patch(h, (s, t) => { const w = Rp.wc(s), y = Rp.ft(s), a = Math.PI * t; return [w - 0.006 - 0.012 * Math.cos(a), y + 0.004 + 0.012 * Math.sin(a), s]; }, SS, lin(0, 1, 4), { s: 1, k: 0 });
      /* hooks that hold the canopy */
      for (const s of [4.05, 4.65, 5.25, 5.85]) {
        const w = Rp.wc(s), y = Rp.ft(s);
        h.mat('steel').block(p(w - 0.03, y + 0.022, s), [0.014, 0, 0], [0, 0.016, 0], [0, 0, 0.022], 0.3);
        h.mat(M.face).block(p(w - 0.052, y + 0.012, s), [0.016, 0, 0], [0, 0.012, 0], [0, 0, 0.034], 0.3);
      }
    }
    /* the frame of the canopy from inside: a milled beam with a groove, bolts, grips to pull it down, and a strip with words */
    for (const sx of [1, -1]) {
      h.sx = sx;
      const ar = (s, t, o = 0) => { const a = Rp.fn.arch(s, t); return [a[0] * 0.952 - o, a[1], s]; },
        CS = lin(3.15, 6.45, 26);
      h.mat(M.frame);
      patch(h, (s, t) => ar(s, mix(0.85, 0.997, t), 0.016 * Math.sin(Math.PI * Math.min(1, t * 1.4)) ** 0.5), CS, lin(0, 1, 7), { s: -1, k: 0 });
      h.mat('rubber');
      patch(h, (s, t) => { const a = Math.PI * t, q = ar(s, 0.848); return [q[0] - 0.007 * Math.sin(a), q[1] - 0.008 * Math.cos(a), s]; }, CS, lin(0, 1, 4), { s: 1, k: 0 });
      for (let i = 0; i < 24; i++) {
        const s = 3.55 + i * 0.118,
          a = ar(s, 0.965, 0.01),
          b = ar(s, 0.882, 0.012);
        for (const q of [a, b]) h.mat('dark', 0.9).bolt([q[0], q[1], q[2] - S0], [-1, 0.35, 0], 0.0052, 0.003);
      }
      for (const s of [4.35, 5.55]) {
        const a = ar(s - 0.075, 0.93, 0.014),
          b = ar(s + 0.075, 0.93, 0.014),
          q = (c, o) => [c[0] - o, c[1] - o * 0.25, c[2] - S0];
        h.mat(M.key).tube([q(a, 0), q(a, 0.026), q([a[0], a[1], a[2] + 0.014], 0.034), q([b[0], b[1], b[2] - 0.014], 0.034), q(b, 0.026), q(b, 0)], 0.0062, 8);
      }
      const w0 = ar(4.85, 0.925, 0.019);
      h.mat([0.5, 0.42, 0.05, 0.6, 0]).block([w0[0], w0[1], 4.85 - S0], [0.0012, 0, 0], [0.004, 0.011, 0], [0, 0, 0.05], 0);
      for (let i = 0; i < 6; i++) h.mat('black').block([w0[0] - 0.0016, w0[1], 4.812 + i * 0.015 - S0], [0.0006, 0, 0], [0.0022, 0.006, 0], [0, 0, 0.0045], 0);
    }
    h.sx = 1;
    h.mat(M.skin, 0.6).face([p(-0.6, 0.08, 3), p(-0.6, 0.08, 6.7), p(0.6, 0.08, 6.7), p(0.6, 0.08, 3)]);
    h.mat(M.skin, 0.5).face([p(-0.55, 0.08, 6.5), p(-0.55, 0.8, 6.5), p(0.55, 0.8, 6.5), p(0.55, 0.08, 6.5)]);

    /* ---------- the panel ---------- */
    const tl = 0.3,
      up = [0, Math.cos(tl), -Math.sin(tl)],
      Zp = nrm(crs([1, 0, 0], up)),
      /* a place on the panel: x, and u metres up along it, o out towards the pilot */
      P = (x, u, o = 0) => add(add(p(x, 0.63, 4.05), up, u), Zp, o);
    /* the plate itself follows the walls */
    h.mat(M.face);
    h.plate(P(0, 0, -0.012), [1, 0, 0], up, [[-0.44, 0.215], [-0.445, 0.05], [-0.43, -0.13], [-0.2, -0.16], [-0.16, -0.4], [0.16, -0.4], [0.2, -0.16], [0.43, -0.13], [0.445, 0.05], [0.44, 0.215]], [], 0.02);
    const word = (x, u, w, t = 0.0016) => h.mat(M.mark).block(P(x, u, 0.001), [w, 0, 0], mul(up, t), mul(Zp, 0.0006), 0);
    const screw = (q, n) => h.mat('dark', 0.8).bolt(q, n, 0.0042, 0.002);
    const scr = (n, x, u, w, hh, keys = 5) => {
      const c = P(x, u, 0.004),
        b = 0.017;
      /* frame of four bars with soft edges, the pane lies deeper */
      h.mat(M.face, 1.5);
      for (const e of [-1, 1]) {
        h.block(add(c, up, e * (hh / 2 + b / 2)), [w / 2 + b, 0, 0], mul(up, b / 2), mul(Zp, 0.009), 0.35);
        h.block(add(c, [1, 0, 0], e * (w / 2 + b / 2)), [b / 2, 0, 0], mul(up, hh / 2), mul(Zp, 0.009), 0.35);
      }
      /* keys on all four sides, each with a line that says it is one */
      for (let i = 0; i < keys; i++) {
        const t = ((i + 0.5) / keys - 0.5) * 0.86;
        for (const e of [-1, 1]) {
          const a = add(add(c, [1, 0, 0], t * w), up, e * (hh / 2 + b / 2)),
            d = add(add(c, up, t * hh), [1, 0, 0], e * (w / 2 + b / 2)),
            q = Math.min(0.0085, (w / keys) * 0.3);
          h.mat(M.key).block(add(a, Zp, 0.011), [q, 0, 0], mul(up, 0.0052), mul(Zp, 0.0035), 0.3);
          h.block(add(d, Zp, 0.011), [0.0052, 0, 0], mul(up, q), mul(Zp, 0.0035), 0.3);
          h.mat(M.mark).block(add(a, Zp, 0.0148), [q * 0.45, 0, 0], mul(up, 0.0006), mul(Zp, 0.0003), 0);
          h.block(add(d, Zp, 0.0148), [0.0006, 0, 0], mul(up, q * 0.45), mul(Zp, 0.0003), 0);
        }
      }
      for (const a of [-1, 1]) for (const d of [-1, 1]) screw(add(add(add(c, [1, 0, 0], a * (w / 2 + b / 2)), up, d * (hh / 2 + b / 2)), Zp, 0.008), Zp);
      const q = add(c, Zp, 0.001);
      SCR.push({ n, w, h: hh, P: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => add(add(q, [1, 0, 0], (a * w) / 2), up, (d * hh) / 2)) });
    };
    scr('map', 0, 0.02, 0.215, 0.215);
    scr('att', -0.275, 0.035, 0.17, 0.17);
    scr('eng', 0.275, 0.035, 0.17, 0.17);
    scr('sto', 0, -0.245, 0.17, 0.17);
    scr('ufl', -0.155, 0.186, 0.088, 0.05, 3);
    scr('ufr', 0.155, 0.186, 0.088, 0.05, 3);
    /* keypad under the glass: twelve keys, two knobs */
    h.mat(M.face, 1.4).block(P(0, 0.183, 0.012), [0.078, 0, 0], mul(up, 0.029), mul(Zp, 0.014), 0.25);
    for (let i = 0; i < 12; i++) {
      const c = P(-0.047 + (i % 6) * 0.0188, 0.196 - ((i / 6) | 0) * 0.021, 0.029);
      h.mat(M.key, 1.1).block(c, [0.0075, 0, 0], mul(up, 0.0078), mul(Zp, 0.004), 0.3);
      h.mat(M.mark).block(add(c, Zp, 0.0045), [0.002, 0, 0], mul(up, 0.0028), mul(Zp, 0.0002), 0);
    }
    const knob = (c, n, r, l, col = M.key) => {
      const N = nrm(n);
      h.mat(col).rev(c, add(c, N, l), [[0, r * 1.15], [l * 0.25, r], [l, r * 0.88], [l, 0]], 14);
      /* a groove all round for the fingers, a white line on top */
      const x = nrm(crs(N, Math.abs(N[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])),
        y = crs(N, x),
        a = R() * 6.28,
        d = add(mul(x, Math.cos(a)), y, Math.sin(a));
      h.mat(M.mark).block(add(add(c, N, l + 0.0004), d, r * 0.5), mul(d, r * 0.36), mul(crs(N, d), r * 0.08), mul(N, 0.0005), 0);
    };
    knob(P(-0.066, 0.183, 0.026), Zp, 0.0085, 0.013);
    knob(P(0.066, 0.183, 0.026), Zp, 0.0085, 0.013);
    /* standby dials to the outside, round, with a glass over them */
    for (const [x, u] of [[-0.4, 0.13], [0.4, 0.13]]) {
      h.mat(M.key, 0.8).rev(P(x, u, 0), P(x, u, 0.012), [[0, 0.034], [0.01, 0.033], [0.012, 0.029], [0.006, 0.027], [0.006, 0]], 26);
      h.mat(M.mark);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU,
          d = add([Math.sin(a), 0, 0], up, Math.cos(a));
        h.block(add(P(x, u, 0.0066), d, 0.0235), mul(d, 0.0028), mul(crs(Zp, d), 0.0006), mul(Zp, 0.0003), 0);
      }
      const d = add([Math.sin(x * 9), 0, 0], up, Math.cos(x * 9));
      h.block(add(P(x, u, 0.0085), d, 0.009), mul(d, 0.011), mul(crs(Zp, d), 0.0009), mul(Zp, 0.0004), 0);
    }
    /* switches under the side screens; the handle for the wheels, striped, at the left */
    const toggle = (c, n, f, col = 'steel', g = 0) => {
      const N = nrm(n);
      h.mat('dark').rev(c, add(c, N, 0.004), [[0, 0.0062], [0.004, 0.005], [0.004, 0]], 8);
      const e = add(add(c, N, 0.017), f, (R() < 0.7 ? 1 : -1) * 0.006);
      h.mat(col).cyl(c, e, 0.0016, 6, 0.0024).ball(e, 0.0029, 6);
      if (g) {
        /* a red cover that must be lifted first */
        const x = crs(N, f);
        h.mat('red', 0.7).block(add(add(c, N, 0.011), f, 0.002), mul(x, 0.0065), mul(f, 0.012), mul(N, 0.0085), 0.3);
      }
    };
    for (const sg of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = sg * (0.215 + i * 0.042);
        toggle(P(x, -0.1, 0.002), Zp, up, 'steel', i === 3 && sg > 0);
        word(x, -0.082, 0.009);
      }
    h.mat('dark').block(P(-0.4, 0.02, 0.012), [0.016, 0, 0], mul(up, 0.05), mul(Zp, 0.012), 0.3);
    h.mat('steel').cyl(P(-0.4, 0.035, 0.02), P(-0.4, 0.028, 0.075), 0.0045, 8);
    h.mat([0.55, 0.57, 0.55, 0.3, 0]).rev(P(-0.412, 0.028, 0.078), P(-0.388, 0.028, 0.078), [[0, 0], [0, 0.017], [0.003, 0.02], [0.021, 0.02], [0.024, 0.017], [0.024, 0]], 18);
    /* emergency jettison: yellow and black round a button */
    for (let i = 0; i < 6; i++) h.mat(i % 2 ? 'black' : M.yel).block(P(0.375 + i * 0.01, -0.02, 0.002), [0.005, 0, 0], mul(up, 0.02), mul(Zp, 0.002), 0);
    knob(P(0.4, -0.02, 0.004), Zp, 0.011, 0.01, C('red'));

    /* ---------- the hood over it: cloth, a lip, the unit that throws the picture on the glass ---------- */
    const hood = (x, s) => 0.925 - 0.16 * Math.abs(x / 0.47) ** 2.6 - 0.05 * ss(3.95, 3.4, s);
    h.mat(M.pad);
    const HX = lin(-0.47, 0.47, 26);
    const wd = (s) => Math.min(0.47, Rp.wc(s) - 0.03) / 0.47;
    patch(h, (x, s) => p(x * wd(s), hood(x, s), s).map((v, i) => (i === 2 ? v + S0 : v)), HX, lin(3.35, 4.09, 8), { s: -1, k: 0 });
    patch(h, (x, t) => { const a = t * Math.PI; return [x * wd(4.09), hood(x, 4.09) - 0.013 + 0.013 * Math.cos(a), 4.09 + 0.013 * Math.sin(a)]; }, HX, lin(0, 1, 6), { s: 1, k: 0 });
    patch(h, (x, s) => [x * wd(s), hood(x, s) - 0.026, s], HX, lin(3.6, 4.09, 2), { s: 1, k: 0 });
    /* stitches along the lip */
    for (let i = 0; i < 44; i++) {
      const x = -0.44 + i * 0.02047;
      h.mat(M.key, 1.2).block([x * wd(4.07), hood(x, 4.07) + 0.001, 4.07 - S0], [0.0048, 0, 0], [0, 0.0008, 0], [0, 0, 0.0008], 0);
    }
    /* body of the projector */
    h.mat(M.face, 1.3);
    h.block(p(0, 0.905, 3.86), [0.135, 0, 0], [0, 0.03, 0.004], [0, -0.01, 0.17], 0.4);
    h.mat([0.004, 0.004, 0.006, 0.04, 0.3]).block(p(0, 0.938, 3.88), [0.085, 0, 0], [0, 0.003, 0], [0, -0.006, 0.09], 0.2);
    h.mat(M.key).block(p(0, 0.905, 4.035), [0.12, 0, 0], [0, 0.02, 0], [0, 0, 0.012], 0.35);
    for (const x of [-0.09, -0.06, 0.06, 0.09]) knob(p(x, 0.905, 4.046), [0, 0.1, 1], 0.0075, 0.011);
    /* arms that hold the glass, a thin frame round it */
    const g = (x, t) => p(mix(GL.w0, GL.w1, t) * x, mix(GL.y0, GL.y1, t), mix(GL.s0, GL.s1, t));
    for (const e of [-1, 1]) {
      h.mat(M.key, 0.9);
      h.block(add(g(e, 0.16), [0, -0.02, -0.004]), [0.006, 0, 0], [0, 0.075, 0.06], [0, -0.016, 0.02], 0.3);
      h.tube([g(e, 0), g(e, 0.35), g(e, 0.7), g(e, 0.93)], 0.0042, 6);
      for (const t of [0.08, 0.2, 0.3]) h.mat('steel').bolt(add(g(e, t), [e * 0.006, 0, 0]), [e, 0, 0], 0.005, 0.003);
    }
    /* compass-sized camera on the right of the hood */
    h.mat(M.face).block(p(0.225, 0.915, 3.98), [0.022, 0, 0], [0, 0.018, 0], [0, 0, 0.04], 0.4);
    h.mat([0.01, 0.01, 0.015, 0.05, 0.4]).rev(p(0.225, 0.917, 4.02), p(0.225, 0.917, 4.026), [[0, 0.011], [0.006, 0.009], [0.006, 0]], 14);

    /* ---------- the consoles at both sides ---------- */
    const con = (sg) => {
      const x0 = sg * 0.335,
        x1 = sg * 0.5,
        cx = (x0 + x1) / 2,
        w = Math.abs(x1 - x0) / 2,
        tilt = 0.12 * sg,
        N = nrm([-tilt, 1, 0]),
        X = nrm([1, tilt, 0]),
        yy = (s) => 0.53 - 0.03 * ss(4.6, 5.7, s),
        A = (u, s, o = 0) => add(add(p(cx, yy(s), s), X, u), N, o);
      h.mat(M.skin, 0.8).block(add(p(cx, 0.32, 5.05), [0, 0, 0]), [w, 0, 0], [0, 0.19, 0], [0, 0, 0.86], 0.05);
      let s = 4.28;
      while (s < 5.8) {
        const l = 0.07 + R() * 0.07;
        /* one box: its plate, screws, what sits on it */
        h.mat(M.con, 0.9 + R() * 0.25).block(A(0, s + l / 2, 0.004), mul(X, w - 0.006), mul(N, 0.004), [0, 0, l / 2 - 0.003], 0.25);
        for (const a of [-1, 1]) for (const b of [0.012, l - 0.012]) screw(A(a * (w - 0.014), s + b, 0.008), N);
        const free = sg > 0 ? s < 4.45 || s > 4.8 : s < 4.36 || s > 4.92;
        if (free) {
          const kind = (R() * 4) | 0,
            n = 3 + ((R() * 3) | 0);
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) / n - 0.5) * (w * 1.6),
              c = A(u, s + l * 0.55, 0.008);
            if (kind === 0) knob(c, N, 0.011, 0.014);
            else if (kind === 1) toggle(c, N, [0, 0, -1], 'steel', R() < 0.15);
            else if (kind === 2) {
              h.mat(M.key).block(add(c, N, 0.003), mul(X, 0.009), mul(N, 0.003), [0, 0, 0.009], 0.3);
              h.mat(M.mark).block(add(c, N, 0.0064), mul(X, 0.004), mul(N, 0.0002), [0, 0, 0.0007], 0);
            } else i % 2 ? knob(c, N, 0.008, 0.012) : toggle(c, N, [0, 0, -1]);
            h.mat(M.mark).block(A(u, s + 0.014, 0.0083), mul(X, 0.008), mul(N, 0.0002), [0, 0, 0.0008], 0);
          }
          h.mat(M.mark).block(A(0, s + l - 0.009, 0.0083), mul(X, 0.02), mul(N, 0.0002), [0, 0, 0.0011], 0);
        }
        s += l + 0.002;
      }
      return A;
    };
    const AR = con(1),
      AL = con(-1);
    /* hose for air and the plug of the helmet, over the left side */
    h.mat('rubber').tube([p(-0.3, 0.5, 5.6), p(-0.27, 0.62, 5.42), p(-0.2, 0.72, 5.32), p(-0.11, 0.78, 5.24)], (S) => 0.017 + 0.0018 * Math.sin(S * 420), 8);
    h.mat('dark').tube([p(-0.31, 0.5, 5.62), p(-0.25, 0.58, 5.45), p(-0.17, 0.7, 5.36)], 0.005, 5);

    /* ---------- the stick: it hardly moves, it feels the force. The grip is shaped, with its hats and a trigger ---------- */
    h.b = BNS.stick;
    const sk = AR(0.0, 4.64, 0);
    h.mat('rubber').rev(add(sk, [0, 0.005, 0]), add(sk, [0, 0.05, 0]), [[0, 0.036], [0.008, 0.032], [0.012, 0.034], [0.018, 0.028], [0.023, 0.03], [0.03, 0.022], [0.045, 0.018]], 16);
    const G0 = add(sk, [0, 0.05, 0]),
      ax = nrm([0.05, 1, 0.12]),
      gr = (t) => add(G0, ax, t);
    h.mat(M.face, 1.2).tube([gr(0), gr(0.03), gr(0.07), gr(0.11), gr(0.135)], (S) => 0.0165 + 0.004 * Math.sin(S * 3.2 + 0.4), 12, { cap: 1 });
    h.block(gr(0.145), [0.026, 0, 0], [0, 0.017, -0.004], [0, 0.005, 0.024], 0.45);
    for (const [x, z, r] of [[-0.012, -0.004, 0.0062], [0.012, -0.006, 0.0056], [0, 0.012, 0.005]]) h.mat(x ? M.key : C('red')).rev(add(gr(0.16), [x, 0, z]), add(gr(0.172), [x, 0, z]), [[0, r], [0.008, r * 0.75], [0.0095, r], [0.012, r * 0.8], [0.012, 0]], 10);
    h.b = BNS.trig;
    h.mat(M.key).tube([add(gr(0.125), [0, 0, -0.022]), add(gr(0.11), [0, 0, -0.034]), add(gr(0.095), [0, 0, -0.03])], 0.005, 6, { cap: 1 });
    /* a gloved hand closed round it, and the sleeve behind it */
    const hand = (b, G, A, sd, o) => {
      h.b = b;
      const F = [0, 0, -1],
        O = [sd, 0, 0];
      /* the back of the hand */
      h.mat(M.glove);
      const w = add(add(G, A, 0.055), O, 0.03);
      h.tube([add(w, [sd * 0.012, -0.004, 0.085]), add(w, [sd * 0.008, 0.002, 0.045]), add(w, [0, 0.004, 0.01]), add(w, [-sd * 0.004, 0.004, -0.016])], (S) => 0.03 + 0.008 * Math.sin(S * 26), 12, { cap: 1 });
      /* four fingers, three links each, lying one over the other */
      for (let i = 0; i < 4; i++) {
        const c = add(G, A, 0.088 - i * 0.0195),
          r = [0.0092, 0.0095, 0.009, 0.0078][i],
          e = i ? 0 : o.idx || 0;
        const q = [add(add(c, O, 0.031), F, 0.012), add(add(c, O, 0.02), F, 0.034 + e * 0.012), add(add(c, O, -0.004), F, 0.039 + e * 0.004), add(add(c, O, -0.022), F, 0.022)];
        h.mat(M.glove).tube(q, r, 8, { cap: 1 });
        h.mat(M.palm).ball(q[1], r * 1.09, 7).ball(q[2], r * 1.05, 7);
      }
      /* the thumb rests on top */
      h.mat(M.glove).tube([add(add(G, A, 0.078), [sd * 0.026, 0, 0.032]), add(add(G, A, 0.112), [sd * 0.006, 0, 0.034]), add(add(G, A, 0.142), [-sd * 0.008, 0, 0.018])], 0.0103, 8, { cap: 1 });
      /* cuff, sleeve with folds, up to the elbow */
      const c0 = add(w, [sd * 0.012, -0.004, 0.092]);
      h.mat(M.glove, 0.8).tube([c0, add(c0, [sd * 0.004, -0.002, 0.035])], 0.0375, 14, { cap: 1 });
      h.mat(M.suit).tube([add(c0, [sd * 0.003, -0.002, 0.03]), add(c0, [sd * 0.012, -0.006, 0.12]), add(c0, [sd * 0.016, 0.0, 0.24]), add(c0, [sd * 0.0, 0.07, 0.4]), add(c0, [-sd * 0.1, 0.24, 0.5])], (S) => 0.036 + 0.015 * Math.min(1, S * 3) + 0.0032 * Math.sin(S * 95) + 0.0022 * Math.sin(S * 170 + 1), 16);
      h.mat(M.suitD).block(add(c0, [sd * 0.043, 0.01, 0.14]), [0.003, 0, 0], [0, 0.018, 0], [0, 0, 0.045], 0.2);
      h.b = 0;
    };
    hand(BNS.stick, G0, ax, 1, { idx: 1 });

    /* ---------- the throttles: two levers with one grip, on their rail ---------- */
    h.b = 0;
    const tq = (u, s) => AL(u, s, 0.006);
    for (const u of [-0.022, 0.022]) h.mat([0.004, 0.004, 0.005, 0.7, 0]).block(tq(u, 4.64), [0.004, 0, 0], [0, 0.003, 0], [0, 0, 0.17], 0);
    for (let i = 0; i < 7; i++) h.mat(M.mark).block(tq(0.045, 4.5 + i * 0.045), [0.006, 0, 0], [0, 0.0028, 0], [0, 0, 0.0008], 0);
    h.b = BNS.thr;
    const T0 = AL(0, 4.64, 0.008);
    for (const u of [-0.022, 0.022]) h.mat('dark').block(add(T0, [u, 0.03, 0]), [0.003, 0, 0], [0, 0.034, 0], [0, 0, 0.012], 0.2);
    h.mat(M.face, 1.25).block(add(T0, [0, 0.082, 0]), [0.036, 0, 0], [0, 0.021, 0.004], [0, -0.006, 0.034], 0.45);
    h.block(add(T0, [0.03, 0.088, -0.008]), [0.012, 0.002, 0], [0, 0.026, 0], [0, 0, 0.024], 0.45);
    for (const [x, y, z] of [[0.043, 0.1, -0.012], [0.043, 0.084, -0.002], [0.044, 0.09, 0.01]]) knob(add(T0, [x, y, z]), [1, 0.2, 0], 0.005, 0.006);
    /* the left hand lies on it from above, the fingers over the front */
    {
      const w = add(T0, [-0.006, 0.112, 0.03]);
      h.mat(M.glove).tube([add(w, [-0.018, 0.0, 0.085]), add(w, [-0.01, 0.008, 0.04]), add(w, [-0.002, 0.008, 0.0]), add(w, [0, 0.0, -0.03])], (S) => 0.032 + 0.007 * Math.sin(S * 25), 12, { cap: 1 });
      for (let i = 0; i < 4; i++) {
        const x = 0.02 - i * 0.0195,
          l = [0, 0.006, 0.003, -0.006][i],
          q = [add(w, [x, 0.004, -0.028]), add(w, [x, 0.0, -0.058 - l]), add(w, [x + 0.001, -0.024, -0.074 - l]), add(w, [x + 0.002, -0.042, -0.062 - l])];
        h.mat(M.glove).tube(q, 0.0093 - (i === 3 ? 0.0012 : 0), 8, { cap: 1 });
        h.mat(M.palm).ball(q[1], 0.0101, 7).ball(q[2], 0.0097, 7);
      }
      h.mat(M.glove).tube([add(w, [0.022, -0.004, 0.022]), add(w, [0.045, -0.014, -0.004]), add(w, [0.05, -0.02, -0.034])], 0.0105, 8, { cap: 1 });
      const c0 = add(w, [-0.02, -0.002, 0.092]);
      h.mat(M.glove, 0.8).tube([c0, add(c0, [-0.004, -0.002, 0.036])], 0.038, 14, { cap: 1 });
      h.mat(M.suit).tube([add(c0, [-0.003, -0.002, 0.03]), add(c0, [-0.01, -0.012, 0.12]), add(c0, [-0.012, -0.004, 0.25]), add(c0, [0.02, 0.07, 0.4]), add(c0, [0.12, 0.24, 0.5])], (S) => 0.036 + 0.015 * Math.min(1, S * 3) + 0.0032 * Math.sin(S * 91) + 0.0022 * Math.sin(S * 163 + 1), 16);
      h.mat(M.suitD).block(add(c0, [-0.02, 0.055, 0.17]), [0.02, 0, 0], [0, 0.003, 0], [0, 0, 0.04], 0.2);
    }
    h.b = 0;

    /* ---------- legs, seat, straps, the handle between the knees ---------- */
    for (const sg of [-1, 1]) {
      const fold = (a) => (S) => a - 0.018 * S * 1.2 + 0.0036 * Math.sin(S * 62 + sg) + 0.0026 * Math.sin(S * 121);
      h.mat(M.suit).tube([p(sg * 0.1, 0.44, 5.42), p(sg * 0.13, 0.5, 5.1), p(sg * 0.155, 0.55, 4.8), p(sg * 0.165, 0.56, 4.62), p(sg * 0.165, 0.51, 4.52), p(sg * 0.16, 0.36, 4.38), p(sg * 0.15, 0.2, 4.2)], fold(0.093), 18, { cap: 1 });
      /* the trousers that squeeze when he pulls: a bladder on the thigh, laces at the side */
      h.mat(M.suitD).tube([p(sg * 0.125, 0.535, 5.2), p(sg * 0.145, 0.585, 4.95), p(sg * 0.155, 0.61, 4.78)], 0.066, 12, { cap: 1 });
      for (let i = 0; i < 9; i++) h.mat(M.palm, 0.7).block(p(sg * 0.222, 0.545, 5.15 - i * 0.045), [0.0015, 0, 0], [0, 0.017, 0.007], [0, -0.0012, 0.0028], 0);
      h.b = sg > 0 ? BNS.pedR : BNS.pedL;
      h.mat('black').tube([p(sg * 0.15, 0.24, 4.26), p(sg * 0.15, 0.17, 4.16), p(sg * 0.15, 0.2, 3.98)], 0.05, 12, { cap: 1 });
      h.mat('dark').block(p(sg * 0.15, 0.2, 3.92), [0.055, 0, 0], [0, 0.07, -0.03], [0, 0.005, 0.01], 0.3);
      h.b = 0;
    }
    /* a board with today's frequencies on the right knee */
    {
      const c = p(0.15, 0.665, 4.86),
        n = nrm([0.05, 1, 0.24]),
        z = nrm(crs([1, 0, 0], n)),
        x = nrm(crs(n, z));
      h.mat(M.key, 0.8).block(c, mul(x, 0.066), mul(n, 0.004), mul(z, 0.09), 0.2);
      h.mat([0.55, 0.55, 0.5, 0.85, 0]).block(add(c, n, 0.0048), mul(x, 0.058), mul(n, 0.0008), mul(z, 0.078), 0);
      for (let i = 0; i < 13; i++) h.mat([0.03, 0.03, 0.04, 0.8, 0]).block(add(add(add(c, n, 0.0058), z, 0.066 - i * 0.0108), x, -0.012 + R() * 0.012), mul(x, 0.022 + R() * 0.02), mul(n, 0.0002), mul(z, 0.0011), 0);
      h.mat('steel').block(add(add(c, n, 0.008), z, 0.082), mul(x, 0.02), mul(n, 0.004), mul(z, 0.006), 0.3);
    }
    h.mat(M.pad).block(p(0, 0.4, 5.15), [0.25, 0, 0], [0, 0.05, 0], [0, 0, 0.36], 0.3);
    for (let i = 0; i < 5; i++) for (const e of [0, 1]) h.mat((i + e) % 2 ? 'black' : M.yel).block(p(-0.036 + i * 0.018, 0.545 - e * 0.012, 4.78), [0.009, 0, 0], [0, 0.007, 0], [0, 0, 0.007], 0.2);
    for (const e of [-1, 1]) h.mat(M.yel).tube([p(e * 0.045, 0.54, 4.78), p(e * 0.05, 0.5, 4.79), p(e * 0.04, 0.44, 4.82)], 0.007, 7);
    h.mat(M.suitD, 0.8).block(p(0, 0.62, 5.2), [0.016, 0, 0], [0, 0.06, 0.05], [0, -0.002, 0.003], 0);
    for (const e of [-1, 1]) h.block(p(e * 0.12, 0.6, 5.28), [0.05, -0.01, 0], [0.012, 0.03, 0.02], [0, -0.002, 0.003], 0);
    h.mat('steel').block(p(0, 0.6, 5.17), [0.024, 0, 0], [0, 0.022, 0.018], [0, -0.004, 0.006], 0.3);
    return h.geo(true);
  };
  const C = (n) => Hd.C[n];

  /* ================= what the screens show ================= */
  const cvs = {},
    SZ = { map: [512, 512], att: [384, 384], eng: [384, 384], sto: [384, 384], ufl: [256, 146], ufr: [256, 146] };
  const GR = '#5dfc8e',
    CY = '#6fd8ff',
    AM = '#ffbe4a',
    RD = '#ff5a48',
    WH = '#e9f2f0',
    F = (z, b = 600) => `${b} ${z}px "B612 Mono",ui-monospace,Consolas,monospace`;
  const tx = (g, t, x, y, z, c = GR, al = 'left', b = 600) => {
    g.font = F(z, b);
    g.fillStyle = c;
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
  };
  const KN = 1.94384,
    FT = 3.28084;
  /* labels beside the keys, as in every aircraft with such screens */
  const osb = (g, T, W, H) => {
    T.top?.forEach((t, i) => tx(g, t, W * (0.07 + ((i + 0.5) / 5) * 0.86), 12, 15, i === (T.on ?? -1) ? '#06140b' : GR, 'center'));
    T.bot?.forEach((t, i) => tx(g, t, W * (0.07 + ((i + 0.5) / 5) * 0.86), H - 11, 15, GR, 'center'));
  };
  const DRAW = {
    /* the picture of everything: the map that turns with him, rings, who is where, whose missile flies */
    map(g, W, H) {
      g.fillStyle = '#03070a';
      g.fillRect(0, 0, W, H);
      const m = document.getElementById('map'),
        z = 1.3;
      if (m && m.width) {
        g.globalAlpha = 0.5;
        g.filter = 'saturate(.55) brightness(.85)';
        g.drawImage(m, 300 - W / 2 / z, 262 - (H * 0.62) / z, W / z, H / z, 0, 0, W, H);
        g.filter = 'none';
        g.globalAlpha = 1;
      }
      const cx = W / 2,
        cy = H * 0.62,
        mp = (8.5 + clamp(S.V, 0, 190) * 0.085) / z,
        hd = S.hdg() * DEG;
      g.strokeStyle = 'rgba(111,216,255,.55)';
      g.lineWidth = 1.6;
      for (const r of [1852, 3704]) {
        g.beginPath();
        g.arc(cx, cy, r / mp, 0, TAU);
        g.stroke();
        tx(g, String(Math.round(r / 1852)), cx + (r / mp) * 0.707 + 5, cy - (r / mp) * 0.707 - 5, 14, CY);
      }
      /* what the radar sweeps over */
      g.beginPath();
      for (const e of [-1, 1]) (g.moveTo(cx, cy), g.lineTo(cx + e * W * 0.75, cy - W * 0.75));
      g.strokeStyle = 'rgba(93,252,142,.35)';
      g.stroke();
      const to = (q) => {
        const x = q.x - S.pos.x,
          y = q.z - S.pos.z;
        return [cx + (x * Math.cos(hd) + y * Math.sin(hd)) / mp, cy + (-x * Math.sin(hd) + y * Math.cos(hd)) / mp];
      };
      const sym = (q, v, c, k) => {
        const [x, y] = to(q);
        if (x < 6 || y < 6 || x > W - 6 || y > H - 6) return;
        const a = Math.atan2(v.x, -v.z) - hd;
        g.save();
        g.translate(x, y);
        g.strokeStyle = g.fillStyle = c;
        g.lineWidth = 2.4;
        g.beginPath();
        if (k === 0) (g.moveTo(0, -9), g.lineTo(9, 7), g.lineTo(-9, 7), g.closePath(), g.fill());
        else if (k === 1) (g.arc(0, 0, 6, Math.PI, 0), g.stroke());
        else (g.moveTo(-5, 0), g.lineTo(0, -6), g.lineTo(5, 0), g.lineTo(0, 6), g.closePath(), g.fill());
        g.rotate(a);
        g.beginPath();
        g.moveTo(0, -9);
        g.lineTo(0, -24);
        g.stroke();
        g.restore();
        if (k === 0) tx(g, String(Math.round((q.y * FT) / 1000)), x + 13, y + 2, 14, c);
      };
      for (const q of Ft.L) if (!q.o && !(q.w > 0) && q.x !== undefined) sym(q, { x: q.vx || 0, z: q.vz || 0 }, CY, 1);
      for (const s of Ic.L) if (s && !s.dead) sym(s.p, s.v, RD, 0);
      for (const s of Rx.M) sym(s.p, s.v, s.own === 'me' ? GR : AM, 2);
      const T = Fj.tgt;
      if (T) {
        const [x, y] = to(T.p);
        g.strokeStyle = Fj.lock > 0.55 ? RD : WH;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 15, 0, TAU);
        g.stroke();
        g.setLineDash([6, 6]);
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(x, y);
        g.stroke();
        g.setLineDash([]);
      }
      /* himself */
      g.strokeStyle = WH;
      g.lineWidth = 3;
      g.beginPath();
      for (const [a, b, c, d] of [[0, -14, 0, 14], [-13, 0, 13, 0], [-6, 12, 6, 12]]) (g.moveTo(cx + a, cy + b), g.lineTo(cx + c, cy + d));
      g.stroke();
      g.fillStyle = '#03070acc';
      g.fillRect(cx - 34, 26, 68, 26);
      g.strokeStyle = GR;
      g.lineWidth = 1.6;
      g.strokeRect(cx - 34, 26, 68, 26);
      tx(g, String(Math.round(S.hdg()) % 360).padStart(3, '0'), cx, 40, 20, GR, 'center', 700);
      osb(g, { top: ['SIT', 'RDR', '', 'DEF', 'CNI'], bot: ['DCL', 'EXP', 'RNG 4', 'NAV', 'MENU'] }, W, H);
      tx(g, `GS ${Math.round(Math.hypot(S.vel.x, S.vel.z) * KN)}`, 12, H - 38, 17, GR);
      if (T) tx(g, `${(T.p.distanceTo(S.pos) / 1852).toFixed(1)} NM`, W - 12, H - 38, 17, Fj.lock > 0.55 ? RD : GR, 'right');
    },
    /* attitude: a ball, a ladder, speed and height at its sides */
    att(g, W, H) {
      const bk = Math.atan2(-S.R.y, S.U.y),
        pt = Math.asin(clamp(S.F.y, -1, 1)) / DEG,
        pd = H / 62;
      g.save();
      g.fillStyle = '#04080b';
      g.fillRect(0, 0, W, H);
      g.beginPath();
      g.rect(0, 24, W, H - 48);
      g.clip();
      g.translate(W / 2, H / 2);
      g.rotate(-bk);
      const y = pt * pd;
      let q = g.createLinearGradient(0, y - 260, 0, y);
      q.addColorStop(0, '#0d3d86');
      q.addColorStop(1, '#4d93d6');
      g.fillStyle = q;
      g.fillRect(-600, y - 1200, 1200, 1200);
      q = g.createLinearGradient(0, y, 0, y + 260);
      q.addColorStop(0, '#8a5a2a');
      q.addColorStop(1, '#3a2410');
      g.fillStyle = q;
      g.fillRect(-600, y, 1200, 1200);
      g.strokeStyle = WH;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-600, y);
      g.lineTo(600, y);
      g.stroke();
      g.lineWidth = 2;
      for (let a = -80; a <= 80; a += 5) {
        if (!a) continue;
        const yy = y - a * pd,
          w = a % 10 ? 22 : 50;
        if (Math.abs(yy) > 150) continue;
        g.beginPath();
        g.moveTo(-w, yy);
        g.lineTo(w, yy);
        g.stroke();
        if (a % 10 === 0) (tx(g, String(Math.abs(a)), -w - 8, yy, 15, WH, 'right'), tx(g, String(Math.abs(a)), w + 8, yy, 15, WH));
      }
      g.restore();
      /* the aircraft that stands still in the middle */
      g.strokeStyle = '#111';
      for (const [c, w] of [['#0a0a0a', 7], [AM, 4]]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(W / 2 - 62, H / 2);
        g.lineTo(W / 2 - 22, H / 2);
        g.lineTo(W / 2 - 11, H / 2 + 12);
        g.lineTo(W / 2, H / 2);
        g.lineTo(W / 2 + 11, H / 2 + 12);
        g.lineTo(W / 2 + 22, H / 2);
        g.lineTo(W / 2 + 62, H / 2);
        g.stroke();
      }
      const bx = (x, t, al) => {
        g.fillStyle = '#000c';
        g.fillRect(x, H / 2 - 15, 74, 30);
        g.strokeStyle = GR;
        g.lineWidth = 1.6;
        g.strokeRect(x, H / 2 - 15, 74, 30);
        tx(g, t, al ? x + 68 : x + 6, H / 2 + 1, 20, GR, al ? 'right' : 'left', 700);
      };
      bx(6, String(Math.round(S.V * KN)), 1);
      bx(W - 80, String(Math.round((S.pos.y * FT) / 10) * 10), 1);
      tx(g, `M ${(S.V / 340).toFixed(2)}`, 8, H / 2 + 34, 16, GR);
      tx(g, `G ${S.g.toFixed(1)}`, 8, H / 2 + 54, 16, S.g > 7 ? AM : GR);
      tx(g, `${Math.round((S.vel.y * FT * 60) / 100) * 100}`, W - 8, H / 2 + 34, 16, GR, 'right');
      osb(g, { top: ['ATT', 'HSI', 'TF', 'ILS', ''], bot: ['', 'BRT', '', 'SYM', 'MENU'] }, W, H);
    },
    /* engines: turns, heat, nozzle, fuel; and what is wrong with them */
    eng(g, W, H) {
      g.fillStyle = '#03070a';
      g.fillRect(0, 0, W, H);
      const s = Fj.s || {},
        f = Fj.flt,
        n = f.eng > 0 ? 0.24 : 0.62 + 0.38 * S.thr,
        v = [n, n].map((q, i) => q + 0.004 * Math.sin(G.t * 3 + i));
      tx(g, 'L', W * 0.3, 42, 20, WH, 'center', 700);
      tx(g, 'R', W * 0.7, 42, 20, WH, 'center', 700);
      const row = (y, nm, k, t, c) => {
        tx(g, nm, W / 2, y, 15, CY, 'center');
        for (let i = 0; i < 2; i++) {
          const x = W * (i ? 0.7 : 0.3),
            kk = clamp(k(i), 0, 1);
          g.strokeStyle = 'rgba(93,252,142,.35)';
          g.lineWidth = 9;
          g.beginPath();
          g.arc(x, y, 34, Math.PI * 0.75, Math.PI * 2.05);
          g.stroke();
          g.strokeStyle = c?.(i) || GR;
          g.beginPath();
          g.arc(x, y, 34, Math.PI * 0.75, Math.PI * (0.75 + 1.3 * kk));
          g.stroke();
          tx(g, t(i), x, y + 3, 17, c?.(i) || GR, 'center', 700);
        }
      };
      row(92, 'N2 %', (i) => v[i], (i) => (v[i] * 100).toFixed(0), (i) => (f.eng > 0 ? RD : v[i] > 0.985 ? AM : GR));
      row(182, 'EGT', (i) => 0.25 + 0.6 * v[i] + 0.12 * (s.ab || 0), (i) => String(Math.round(f.eng > 0 ? 310 + 20 * i : 420 + 470 * v[i] + 90 * (s.ab || 0))), () => (f.eng > 0 ? AM : GR));
      row(272, 'NOZ', () => s.st?.open || 0.3, () => `${Math.round((s.st?.open || 0.3) * 100)}`);
      const fu = clamp(1 - G.t / 5400, 0.2, 1);
      tx(g, `FF ${Math.round((1.9 * S.thr + 14 * (s.ab || 0)) * 10) * 100}`, 14, H - 44, 16, GR);
      tx(g, `FUEL ${(18.0 * fu).toFixed(1)}`, W - 14, H - 44, 16, GR, 'right');
      osb(g, { top: ['ENG', 'FCS', 'FUEL', 'ELEC', 'HYD'], bot: ['', 'TEST', '', 'LOG', 'MENU'] }, W, H);
      if (f.eng > 0 && Math.sin(G.t * 12) > -0.3) {
        g.fillStyle = RD;
        g.fillRect(W / 2 - 88, 124, 176, 26);
        tx(g, 'FLAMEOUT', W / 2, 138, 19, '#140302', 'center', 700);
      }
    },
    /* what still hangs under it, and what is broken: the aircraft from above */
    sto(g, W, H) {
      g.fillStyle = '#03070a';
      g.fillRect(0, 0, W, H);
      const L = Fj.ac?.lost || {},
        c = (n) => (L[n] ? RD : 'rgba(93,252,142,.9)');
      g.save();
      g.translate(W / 2, 40);
      g.scale(15.4, 15.4);
      g.lineWidth = 0.12;
      const pol = (Q, col, m) => {
        for (const e of m ? [1, -1] : [1]) {
          const k = typeof col === 'function' ? col(e > 0 ? 'R' : 'L') : col;
          g.strokeStyle = k;
          g.fillStyle = k === RD ? 'rgba(255,90,72,.18)' : 'rgba(93,252,142,.08)';
          g.beginPath();
          Q.forEach(([x, y], i) => (i ? g.lineTo(x * e, y) : g.moveTo(x * e, y)));
          g.closePath();
          g.fill();
          g.stroke();
        }
      };
      pol([[0, 0], [0.65, 2], [1.02, 5], [1.45, 7], [1.5, 15.8], [0, 16.6]], 'rgba(93,252,142,.9)', 1);
      pol([[1.5, 8.2], [6.5, 12.7], [6.6, 14], [4.3, 14.6], [1.5, 14.9]], (s) => c('wng' + s), 1);
      pol([[4.3, 13.9], [6.5, 13.4], [6.6, 14], [4.3, 14.6]], (s) => c('ail' + s), 1);
      pol([[1.6, 14.1], [4.2, 13.9], [4.2, 14.6], [1.6, 14.9]], (s) => c('flp' + s), 1);
      pol([[1.7, 15.7], [4.3, 17.6], [4.4, 18.4], [2.6, 18.9], [1.7, 17.8]], (s) => c('stb' + s), 1);
      pol([[1.6, 13.0], [2.9, 15.4], [2.9, 16.3], [1.9, 16.2]], (s) => (L['fin' + s] ? RD : c('rud' + s)), 1);
      /* the missiles where they hang */
      const ms = Fj.ac?.ms || {};
      for (const e of ['L', 'R'])
        for (let i = 0; i < 4; i++) {
          const x = (i === 3 ? 1.28 : 0.22 + i * 0.32) * (e === 'R' ? 1 : -1);
          g.fillStyle = ms[e + i]?.gone ? 'rgba(93,252,142,.18)' : WH;
          g.fillRect(x - 0.07, i === 3 ? 8.4 : 8, 0.14, i === 3 ? 2.3 : 3.3);
        }
      g.restore();
      tx(g, 'GUN', 14, 60, 15, CY);
      tx(g, '480', 14, 80, 19, GR, 'left', 700);
      tx(g, 'GBU', 14, 116, 15, CY);
      tx(g, String(Fj.bmb), 14, 136, 19, GR, 'left', 700);
      tx(g, 'NUK', 14, 170, 15, CY);
      tx(g, Fj.nkt > 0 ? 'T-' + Math.ceil(Fj.nkt) : String(Fj.nks), 14, 190, 19, Fj.nkt > 0 || !Fj.nks ? RD : GR, 'left', 700);
      tx(g, 'AAM', W - 14, 60, 15, CY, 'right');
      tx(g, String(Fj.msl), W - 14, 80, 19, Fj.msl ? GR : RD, 'right', 700);
      tx(g, 'FLR', W - 14, 116, 15, CY, 'right');
      tx(g, String(Ic.fl), W - 14, 136, 19, Ic.fl ? GR : RD, 'right', 700);
      const ar = Fj.trg ? 'GUN' : Fj.lock > 0.55 ? 'SHOOT' : 'ARM';
      g.strokeStyle = Fj.lock > 0.55 ? RD : GR;
      g.lineWidth = 2;
      g.strokeRect(W / 2 - 44, H - 52, 88, 26);
      tx(g, ar, W / 2, H - 38, 18, Fj.lock > 0.55 ? RD : GR, 'center', 700);
      osb(g, { top: ['A-A', 'A-G', '', 'JETT', 'CHK'], bot: ['', '', '', '', 'MENU'] }, W, H);
    },
    ufl(g, W, H) {
      g.fillStyle = '#020504';
      g.fillRect(0, 0, W, H);
      const t = new Date();
      tx(g, 'COM1', 10, 24, 18, CY);
      tx(g, '251.900', W - 10, 24, 22, GR, 'right', 700);
      tx(g, 'COM2', 10, 58, 18, CY);
      tx(g, '121.500', W - 10, 58, 22, GR, 'right', 700);
      tx(g, 'IFF', 10, 92, 18, CY);
      tx(g, '4  7700', W - 10, 92, 22, GR, 'right', 700);
      tx(g, `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`, W / 2, 126, 20, WH, 'center');
    },
    ufr(g, W, H) {
      g.fillStyle = '#020504';
      g.fillRect(0, 0, W, H);
      const f = Fj.flt,
        A = [];
      if (Ic.inb) A.push(['MISSILE', RD]);
      if (Fj.hp < 1.2) A.push(['FIRE', RD]);
      if (f.eng > 0) A.push(['ENG FLAMEOUT', RD]);
      if (f.ctl > 0) A.push(['FLCS DEGRADED', AM]);
      if (Fj.hp < 2.95) A.push(['STRUCTURE', AM]);
      if (Object.keys(Fj.ac?.lost || {}).length) A.push(['SURFACE LOST', AM]);
      if (Ic.fl < 2) A.push(['FLARE LOW', AM]);
      if (!A.length) (tx(g, 'NO CAUTIONS', W / 2, H / 2 - 12, 20, GR, 'center'), tx(g, 'ALL SYSTEMS', W / 2, H / 2 + 16, 18, CY, 'center'));
      A.slice(0, 4).forEach(([t, c], i) => tx(g, t, 12, 22 + i * 34, 21, c, 'left', 700));
    },
  };
  let WM, GM2;
  const make = () => {
    if (Rp.pit) return Rp.pit;
    const g = new THREE.Group(),
      rig = new Hd.Rig(8);
    for (let i = 0; i < 6; i++) rig.bone();
    const body = rig.mesh(build(), stuff(), [0, 0.7, -5.6], 2);
    g.add(body);
    /* the panes: black glass that shines by itself, with fingerprints and what the sky mirrors in it */
    WM = [];
    for (const s of SCR) {
      const [w, h] = SZ[s.n],
        c = (cvs[s.n] = document.createElement('canvas'));
      c.width = w;
      c.height = h;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 8;
      s.t = t;
      s.c = c.getContext('2d');
      const q = new THREE.BufferGeometry(),
        P = s.P.flat();
      q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      q.setIndex([0, 1, 2, 0, 2, 3]);
      q.computeVertexNormals();
      const m = new THREE.Mesh(q, (s.m = pane(t)));
      m.frustumCulled = false;
      g.add(m);
    }
    /* the glass in front */
    const N = 10,
      V = [],
      U = [],
      I = [];
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const x = (i / N) * 2 - 1,
          t = j / N,
          /* corners cut off at the top, the pane bulges a hair */
          k = t > 0.8 ? 1 - 0.55 * ((t - 0.8) / 0.2) ** 2 * 0.35 : 1,
          w = mix(GL.w0, GL.w1, t) * k;
        V.push(x * w, mix(GL.y0, GL.y1, t), mix(GL.s0, GL.s1, t) - S0 - 0.016 * (1 - x * x));
        U.push(i / N, t);
        if (i < N && j < N) {
          const a = i * (N + 1) + j;
          I.push(a, a + N + 1, a + N + 2, a, a + N + 2, a + 1);
        }
      }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    q.setIndex(I);
    q.computeVertexNormals();
    GM2 = G.mat(
      'varying vec2 vU;varying vec3 vN2,vW2;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW2=w.xyz;vN2=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
      `varying vec2 vU;varying vec3 vN2,vW2;
void main(){vec3 V=normalize(vW2-uCam),n=normalize(vN2);if(dot(n,V)>0.)n=-n;float f=pow(1.-abs(dot(n,V)),4.);vec3 r=reflect(V,n);
 /* a coat that throws back only one green: seen aslant the whole pane is a breath of it; the rim of the glass is bright where it is cut */
 vec2 e=min(vU,1.-vU);float rim=smoothstep(.018,.004,e.x)+smoothstep(.022,.006,1.-vU.y);
 vec3 sky=mix(uAmb*.9,uSunC*.05+uAmb*1.3,smoothstep(-.1,.5,r.y))+uSunC*pow(max(dot(r,uSun),0.),350.)*3.;
 vec3 c=sky*(vec3(.05,.1,.07)+f*.5)+uAmb*vec3(.1,.34,.2)*rim*.6;float a=.045+.3*f+rim*.22;gl_FragColor=vec4(c,a);}`,
      { tr: true, dw: false, side: THREE.DoubleSide, still: 1 },
    );
    GM2.blending = THREE.CustomBlending;
    GM2.blendSrc = THREE.OneFactor;
    GM2.blendDst = THREE.OneMinusSrcAlphaFactor;
    GM2.blendSrcAlpha = THREE.ZeroFactor;
    GM2.blendDstAlpha = THREE.OneFactor;
    const gm = new THREE.Mesh(q, GM2);
    gm.renderOrder = 4;
    gm.frustumCulled = false;
    g.add(gm);
    g.traverse((o) => (o.userData.fz = 1));
    g.visible = false;
    return (Rp.pit = { g, rig, body, k: 0, st: { ip: 0, ir: 0, iy: 0, th: 0, tr: 0 } });
  };
  /* the same metal, but the sun comes in only over the sill, past the hood and past the head rest: worked out for every point, so the edge of the light wanders sharply over hands and panel when he turns */
  const US = { uSl: { value: V3(0, 1, 0) } };
  const stuff = () => {
    const m = Hd.mat(31),
      o = m.onBeforeCompile;
    if (m.userData.pit) return m;
    m.userData.pit = 1;
    m.onBeforeCompile = (s, r) => {
      o(s, r);
      Object.assign(s.uniforms, US);
      s.fragmentShader =
        'uniform vec3 uSl;\n' +
        s.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
 {vec3 p=vHp,d=uSl;float L=1.;
  if(abs(d.x)>1e-3){float w=sign(d.x)*.535,t=(w-p.x)/d.x;if(t>0.){vec3 q=p+d*t;L*=smoothstep(.835,.87,q.y);/* the arms that carry the glass, the grips */}}
  if(d.z<-1e-3){float t=(-6.51-p.z)/d.z;if(t>0.&&p.z>-6.5){vec3 q=p+d*t;L*=smoothstep(.915,.94,q.y+.16*pow(abs(q.x)/.47,2.6));}t=(-6.45-p.z)/d.z;if(t>0.){vec3 q=p+d*t;float a=abs(abs(q.x)-.215);L*=1.-(1.-smoothstep(.004,.009,a))*step(q.y,1.3)*step(.9,q.y);}}
  if(d.z>1e-3){float t=(-5.0-p.z)/d.z;if(t>0.){vec3 q=p+d*t;float h=max(abs(q.x)-.2,0.);L*=smoothstep(.0,.05,max(q.y-1.32,h-.02)+.0);}}
  if(p.z<-6.5&&p.y<.86)L*=smoothstep(-6.62,-6.52,p.z);
  L*=step(0.,d.y+.25);reflectedLight.directDiffuse*=L;reflectedLight.directSpecular*=L;}`,
        );
    };
    m.customProgramCacheKey = () => 'f22p';
    return m;
  };
  const pane = (t) =>
    G.mat(
      'varying vec2 vU;varying vec3 vN2,vW2;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW2=w.xyz;vN2=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
      `uniform sampler2D tS;uniform float uGl;varying vec2 vU;varying vec3 vN2,vW2;
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 V=normalize(vW2-uCam),n=normalize(vN2);if(dot(n,V)>0.)n=-n;vec3 c=texture2D(tS,vU).rgb;float f=.035+.6*pow(1.-abs(dot(n,V)),5.);vec3 r=reflect(V,n);
 /* fingers have been here */float sm=smoothstep(.55,.8,ns(vU*7.)*.7+ns(vU*31.)*.3);
 vec2 e=min(vU,1.-vU);float d=smoothstep(0.,.03,min(e.x,e.y));
 vec3 sky=mix(uAmb*.25,uAmb*1.1,smoothstep(-.1,.7,r.y))+uSunC*(pow(max(dot(r,uSun),0.),60.)*1.2+sm*.02*max(dot(n,uSun),0.));
 gl_FragColor=vec4(c*uGl*(.75+.25*d)+sky*(f+sm*.02)+vec3(.002),1.);}`,
      { u: { tS: { value: t }, uGl: { value: 1 } }, still: 1 },
    );
  Rp.office = make;
  const qi = new THREE.Quaternion();
  const E1 = new THREE.Matrix4(),
    E2 = new THREE.Matrix4(),
    E3 = new THREE.Matrix4();
  const about = (i, c, rx, rz, dz = 0, ry = 0) => {
    E1.makeTranslation(c[0], c[1], c[2] + dz).multiply(E2.makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).multiply(E3.makeTranslation(-c[0], -c[1], -c[2]));
    Rp.pit.rig.set(i, E1);
  };
  const ORD = ['map', 'att', 'eng', 'map', 'sto', 'att', 'ufr', 'map', 'eng', 'att', 'ufl'];
  Rp.EYE = EYE;
  Rp.GL = GL;
  /* every picture while he looks out of the seat */
  Rp.sit = (on, dt, s) => {
    const O = Rp.pit;
    if (!O) return;
    O.g.visible = !!on;
    if (!on) return;
    const t = O.st,
      e = 1 - Math.exp(-dt * 16);
    t.ip += ((s.ip || 0) - t.ip) * e;
    t.ir += ((s.ir || 0) - t.ir) * e;
    t.iy += ((s.iy || 0) - t.iy) * e;
    t.th += (S.thr * 0.8 + (s.ab || 0) * 0.32 - t.th) * (1 - Math.exp(-dt * 7));
    t.tr += ((Fj.trg ? 1 : 0) - t.tr) * e;
    const j = clamp((S.shake || 0) * 0.012, 0, 0.02) * Math.sin(G.t * 73);
    about(BNS.stick, [0.417, 0.53, 4.64 - S0], t.ip * 0.13 + j, -t.ir * 0.13);
    E1.multiply(E2.makeTranslation(0, 0, t.tr * 0.006));
    O.rig.set(BNS.trig, E1);
    about(BNS.thr, [-0.417, 0.53, 4.64 - S0], 0, 0, 0.09 - t.th * 0.17);
    about(BNS.pedR, [0.15, 0.2, 4.2 - S0], 0, 0, t.iy > 0 ? -t.iy * 0.05 : -t.iy * 0.03);
    about(BNS.pedL, [-0.15, 0.2, 4.2 - S0], 0, 0, t.iy < 0 ? t.iy * 0.05 : t.iy * 0.03);
    O.rig.update();
    /* one screen at a time */
    if ((O.w = (O.w || 0) - dt) <= 0 || O.fresh !== 1) {
      O.w = 0.033;
      const L = O.fresh !== 1 ? SCR.map((q) => q.n) : [ORD[(O.k = (O.k + 1) % ORD.length)]];
      O.fresh = 1;
      for (const n of L) {
        const q = SCR.find((x) => x.n === n),
          [w, h] = SZ[n];
        q.c.setTransform(1, 0, 0, 1, 0, 0);
        /* shaken, the picture jumps and tears */
        const bad = Fj.flt.hud > 0 && Math.random() < 0.5;
        DRAW[n](q.c, w, h);
        if (bad) {
          const y = (Math.random() * h) | 0;
          q.c.drawImage(q.c.canvas, 0, y, w, 30, (Math.random() - 0.5) * 80, y, w, 30);
          if (Math.random() < 0.3) ((q.c.fillStyle = '#02050a'), q.c.fillRect(0, 0, w, h));
        }
        q.t.needsUpdate = true;
      }
    }
    US.uSl.value.copy(G.u.uSun.value).applyQuaternion(qi.copy(S.q).conjugate());
    for (const q of SCR) q.m.uniforms.uGl.value = 0.62 / Math.max(0.05, G.expo);
  };
}
