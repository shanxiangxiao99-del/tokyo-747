/* How the three of them move: Zero, One and the great one.
   Before, every joint went straight to its place and stood still there. Now each joint is a spring with a weight: the trunk leads, the upper arm follows, the forearm and
   the lower leg swing after it and a little too far; what the body does to its own limbs (thrust, brake, a blow) goes into them as well; and nobody ever stands quite still.
   A move is a row of poses with times (drawing back, the blow, the swing after it), not one pose. The blows themselves happen at the same moments as before.
   Also here: the band of light behind a fast hand or blade, and the images somebody leaves behind who is too quick to be seen */
const Mv = {};
{
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
    a = V3(),
    b = V3(),
    c = V3(),
    qi = new THREE.Quaternion(),
    N = ['tor', 'head', 'uaR', 'uaL', 'faR', 'faL', 'thR', 'thL', 'shR', 'shL'],
    /* how quickly it follows, and how much it is damped (1: not a hair too far) */
    F = { tor: [1.18, 0.86], head: [0.86, 0.8], uaR: [1, 0.74], uaL: [1, 0.74], faR: [0.82, 0.62], faL: [0.82, 0.62], thR: [1.02, 0.84], thL: [1.02, 0.84], shR: [0.84, 0.72], shL: [0.84, 0.72] },
    ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
    st = (NW) => (NW.$ ??= { v: {}, t: Math.random() * 90, q: 1, pv: null, ac: V3() });

  Mv.pose = (P, dt, k, NW, ML) => {
    const s = st(NW),
      { ac, t } = s;
    dt = Math.min(dt, 0.06);
    s.t += dt * (NW.sl || 1);
    const w0 = k * 1.55,
      n = Math.max(1, Math.ceil((dt * w0 * 1.2) / 0.4)),
      h = dt / n;
    s.q += ((k < 9.5 ? 1 : 0.5) - s.q) * (1 - Math.exp(-dt * 4));
    const af = clampA(ac.z),
      as = clampA(ac.x),
      au = clampA(ac.y);
    for (const j of N) {
      const p = P[j];
      if (!p) continue;
      const o = (NW[j] ??= [p[0], p[1], p[2]]),
        v = (s.v[j] ??= [0, 0, 0]),
        [f, z] = F[j],
        w = w0 * f,
        w2 = w * w,
        zw = 2 * z * w,
        l = j[0] === 'u' ? 0 : j[0] === 't' && j[1] === 'h' ? 1 : j[0] === 's' ? 2 : j[0] === 'f' ? 3 : 4;
      /* thrown forward the limbs stay behind, thrown sideways they hang over to the other side, thrown up they are pressed down */
      const g0 = l === 0 ? af : l === 1 ? af * 0.9 - au * 0.3 : l === 2 ? -Math.abs(af) * 0.5 : l === 3 ? Math.abs(af) * 0.35 : l === 4 && j === 'tor' ? -af * 0.25 : 0,
        g2 = l < 2 ? -as * 0.8 : j === 'tor' ? as * 0.3 : 0;
      /* the wish itself does not jump from pose to pose either: a muscle needs a moment before it pulls with all it has */
      const gl = ((s.g ??= {})[j] ??= [p[0], p[1], p[2]]),
        gk = Mv.raw ? 1 : 1 - Math.exp(-dt * w * (NW.soft || 2.1));
      for (let i = 0; i < 3; i++) {
        gl[i] += (p[i] - gl[i]) * gk;
        const tg = gl[i] + (i === 0 ? g0 : i === 2 ? g2 : 0);
        let x = o[i],
          u = v[i];
        for (let e = 0; e < n; e++) {
          u += ((tg - x) * w2 - zw * u) * h;
          x += u * h;
        }
        o[i] = x;
        v[i] = u;
      }
    }
    /* breath, and slow drifts that never fall together */
    const q = s.q * (NW.lf ?? 1),
      br = Math.sin(t * 1.9),
      d1 = Math.sin(t * 0.83),
      d2 = Math.sin(t * 1.13 + 1.4),
      d3 = Math.sin(t * 0.61 + 0.7),
      d4 = Math.sin(t * 0.97 + 0.5);
    const S = (j, x, y, z) => {
      const o = NW[j];
      if (!o) return;
      let ox = o[0];
      /* elbows and knees bend one way only */
      if (j[0] === 'f' && ox < 0) ox *= 0.25;
      else if (j[0] === 's' && ox > 0) ox *= 0.25;
      ML[j].rotation.set(ox + x * q, o[1] + y * q, o[2] + z * q);
    };
    S('tor', 0.026 * br, 0.05 * d3, 0.028 * d1);
    S('head', -0.014 * br + 0.03 * d2, 0.07 * Math.sin(t * 0.47 + 2), -0.02 * d1);
    S('uaR', 0.08 * d2, 0, 0.03 * br + 0.03 * d3);
    S('uaL', 0.08 * d1, 0, -0.03 * br + 0.03 * d4);
    S('faR', 0.1 * d4, 0, 0);
    S('faL', 0.1 * Math.sin(t * 1.21 + 2.2), 0, 0);
    S('thR', 0.07 * d1, 0, 0.012 * d2);
    S('thL', 0.07 * d4, 0, 0.012 * d3);
    S('shR', -0.08 - 0.08 * d2, 0, 0);
    S('shL', -0.08 - 0.08 * d1, 0, 0);
    /* the hips turn with the shoulders */
    if (ML.pel && NW.tor) {
      const y = NW.tor[1];
      ML.pel.rotation.y = y * 0.36;
      ML.tor.rotation.y -= y * 0.36;
      ML.pel.rotation.z = NW.tor[2] * 0.25;
    }
  };
  const clampA = (x) => 0.42 * Math.tanh(x / 0.42);
  /* what the flight does to the limbs: v its speed, q how the body lies */
  Mv.sway = (NW, v, q, dt, k = 1) => {
    const s = st(NW);
    if (!s.pv) return void (s.pv = v.clone());
    if (dt < 1e-4) return;
    a.copy(v).sub(s.pv).divideScalar(dt);
    s.pv.copy(v);
    const l = a.length();
    if (l > 150) a.multiplyScalar(150 / l);
    a.applyQuaternion(qi.copy(q).invert()).multiplyScalar(0.0042 * k);
    s.ac.lerp(a, 1 - Math.exp(-dt * 10));
  };
  /* where the body is drawn. It follows the place o.p that the fight works with, but its speed never jumps: every start, stop and turn is drawn out over a tenth of a second.
     w: how closely, far: how far off it may be. Somebody who leaps through space (more than it could have flown) is simply there */
  Mv.glide = (o, p, dt, w, far) => {
    const g = (o.gl0 ??= { p: p.clone(), q: p.clone(), v: V3(), u: V3() });
    if (dt < 1e-4) return g.p;
    a.copy(p).sub(g.q).divideScalar(dt);
    const l = a.length();
    g.q.copy(p);
    if (Mv.raw || l > 900 + g.u.length() * 2 || !isFinite(l) || !isFinite(g.p.x)) {
      g.p.copy(p);
      g.v.set(0, 0, 0);
      g.u.set(0, 0, 0);
      return g.p;
    }
    g.u.copy(a);
    const n = Math.max(1, Math.ceil(dt * w * 3)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      /* the place itself moves on during the picture as well */
      b.copy(p).addScaledVector(a, -dt * (1 - (i + 1) / n)).sub(g.p);
      g.v.addScaledVector(b, w * w * h).addScaledVector(c.copy(a).sub(g.v), Math.min(0.9, 2 * w * h));
      g.p.addScaledVector(g.v, h);
    }
    b.copy(g.p).sub(p);
    const e = b.length();
    if (e > far) g.p.copy(p).addScaledVector(b, far / e);
    return g.p;
  };
  /* a blow that he takes: n about 1. Blows that come one on the heels of the other do not make him twitch each time */
  Mv.kick = (NW, n) => {
    if (!Mv.raw) {
      const s = st(NW);
      if (s.kt !== undefined && G.t - s.kt < 0.24 && G.t >= s.kt) return;
      s.kt = G.t;
    }
    const v = st(NW).v,
      r = () => Math.random() * 2 - 1,
      K = { tor: [5, 5 * r(), 3 * r()], head: [8, 6 * r(), 3 * r()], uaR: [5 + 3 * r(), 0, 5], uaL: [5 + 3 * r(), 0, -5], faR: [4, 0, 0], faL: [4, 0, 0], thR: [4 + 3 * r(), 0, 1], thL: [4 + 3 * r(), 0, -1], shR: [-5, 0, 0], shL: [-5, 0, 0] };
    for (const j in K) if (v[j]) for (let i = 0; i < 3; i++) v[j][i] += K[j][i] * n;
  };
  Mv.blank = () => Object.fromEntries(N.map((j) => [j, [0, 0, 0]]));
  Mv.mix = (o, A, B, u) => {
    for (const j of N) for (let i = 0; i < 3; i++) o[j][i] = A[j][i] + (B[j][i] - A[j][i]) * u;
    return o;
  };
  /* K: time, pose, time, pose ... */
  Mv.seq = (o, t, K) => {
    let i = 0;
    while (i + 2 < K.length && t >= K[i + 2]) i += 2;
    if (i + 2 >= K.length) return K[i + 1];
    return Mv.mix(o, K[i + 1], K[i + 3], ss(K[i], K[i + 2], t));
  };
  /* the great one. Before, it went from one pose straight into the next; a body of that weight first sinks and turns away, then hip, shoulder and arm come one after the other,
     the arm swings on past the place it hit, and only then it stands up again. w: how long it draws back; bob, lx, lz: hips down, leaning forward, leaning sideways */
  const g1 = {},
    g2 = {},
    GR = { bob: 0, lx: 0, lz: 0, P: null, k: 8 };
  const over = (o, A, B, u) => {
    /* beyond B, seen from A */
    for (const j of N) for (let i = 0; i < 3; i++) (o[j] ??= [0, 0, 0])[i] = A[j][i] + (B[j][i] - A[j][i]) * u;
    return o;
  };
  const rest = {};
  Mv.great = (A, w, P) => {
    const k = A.k,
      odd = A.i & 1,
      [W, H] = k === 'toss' ? [P.lift, P.tossed] : k === 'grab' ? [P.wide, P.reach] : k === 'combo' ? (odd ? [P.raise, P.swing] : [P.wide, P.back]) : k === 'swipe' || k === 'wheel' ? [P.raise, P.swing] : k === 'arms' ? (odd ? [P.raise, P.swing] : [P.wide, P.back]) : k === 'sweep' ? [P.wide, P.back] : k === 'spikes' ? [P.raise, P.smash] : k === 'volley' ? [P.lift, P.tossed] : k === 'stomp' ? [P.knee, P.swing] : [P.knee, P.up],
      o = (GR.o ??= Mv.blank()),
      t = A.t;
    for (const j of N) rest[j] ??= [0, 0, 0];
    over(rest, P.stand, H, 0.3);
    if (!A.s) {
      const u = Math.min(1.1, t / w);
      /* first a little the other way, then back as far as it goes, and a moment before the blow the hips already turn */
      over(g1, P.stand, W, (k === 'combo' || k === 'arms') && A.i ? 0.55 : -0.12);
      over(g2, P.stand, W, 1.14);
      GR.P = Mv.seq(o, u, [0, g1, 0.16, g1, 0.72, g2, 0.9, g2, 1.1, W]);
      GR.k = 7 + 2.5 * u;
      const d = ss(0.05, 0.7, u);
      GR.bob = (k === 'leap' || k === 'pounce' || k === 'run' ? -3.6 : -1.7) * d;
      GR.lx = 0.1 * d;
      GR.lz = (odd ? 0.08 : -0.08) * d;
    } else {
      over(g1, W, H, 1.16);
      GR.P = Mv.seq(o, t, [0, H, 0.1, g1, 0.24, g1, 0.62, rest]);
      GR.k = 13 - 6 * ss(0.1, 0.45, t);
      const d = 1 - ss(0.16, 0.6, t);
      GR.bob = -2.6 * d;
      GR.lx = -0.2 * d;
      GR.lz = (odd ? -0.1 : 0.1) * d;
    }
    return GR;
  };
  /* the same for the other side */
  const mir = (P) => {
    const o = {};
    for (const j of N) {
      const [x, y, z] = P[j];
      o[j.endsWith('R') ? j.slice(0, -1) + 'L' : j.endsWith('L') ? j.slice(0, -1) + 'R' : j] = [x, -y, -z];
    }
    return o;
  };
  /* tor, head, upper arm R L, forearm R L, thigh R L, shin R L */
  const p = (tor, head, uR, uL, fR, fL, tR, tL, sR, sL) => ({ tor, head, uaR: uR, uaL: uL, faR: [fR, 0, 0], faL: [fL, 0, 0], thR: [tR, 0, 0.1], thL: [tL, 0, -0.1], shR: [sR, 0, 0], shL: [sL, 0, 0] });
  const Q = (Mv.P = {
    hover: p([-0.04, 0, 0], [0.02, 0, 0], [0.1, 0, 0.3], [0.1, 0, -0.3], 0.42, 0.42, 0.12, 0.34, -0.3, -0.8),
    idle: p([0.05, -0.28, 0.03], [-0.05, 0.24, 0], [0.12, 0, 0.42], [0.45, 0, -0.2], 0.4, 1.15, 0.02, 0.5, -0.22, -1.0),
    /* a cut from the right to the left, one back up, one from above; 0 drawn back, 1 gone through */
    a0: p([0.08, -0.85, 0], [0, 0.72, 0], [1.5, 0, 1.35], [0.9, 0, -0.25], 1.1, 1.2, -0.3, 0.75, -0.5, -1.1),
    a1: p([-0.24, 0.9, 0.1], [0.12, -0.72, 0], [1.25, 0, -1.0], [-0.7, 0, -0.6], 0.12, 0.5, 0.62, -0.35, -0.95, -0.35),
    b0: p([-0.16, 0.85, 0], [0.06, -0.7, 0], [0.7, 0, -0.95], [-0.45, 0, -0.55], 1.5, 0.8, 0.5, -0.2, -1.0, -0.4),
    b1: p([0.2, -0.7, -0.12], [-0.06, 0.58, 0], [2.3, 0, 0.95], [0.6, 0, -0.75], 0.08, 1.0, -0.42, 0.8, -0.3, -1.2),
    c0: p([0.32, -0.2, 0], [-0.24, 0.15, 0], [2.95, 0, 0.2], [2.75, 0, -0.1], 1.3, 1.4, 0.1, 0.72, -0.9, -1.5),
    c1: p([-0.6, 0.15, 0], [0.5, -0.1, 0], [0.55, 0, -0.12], [0.4, 0, 0.1], 0.15, 0.2, -0.3, 0.9, -0.5, -1.2),
    /* a flick of the open hand */
    f1: p([-0.1, 0.5, 0], [0, -0.42, 0], [1.6, 0, 0.35], [0.45, 0, -0.5], 0.04, 1.6, 0.55, 0.05, -0.9, -0.45),
    /* a sign made with both hands before the chest */
    sign: p([-0.08, 0, 0], [-0.14, 0, 0], [1.02, 0, -0.38], [1.02, 0, 0.38], 1.72, 1.72, 0.2, 0.6, -0.5, -1.2),
    raise: p([0.1, -0.3, 0], [-0.12, 0.3, 0], [2.0, 0, 0.75], [0.95, 0, 0.1], 0.35, 1.6, 0.05, 0.6, -0.35, -1.15),
    high: p([0.28, -0.35, 0], [-0.2, 0.3, 0], [3.0, 0, 0.22], [1.45, 0, -0.35], 0.12, 0.15, -0.15, 0.65, -0.35, -1.2),
    /* the bow */
    bow0: p([0, -0.35, 0], [0, 0.3, 0], [1.35, 0, 0.1], [1.4, 0, -0.1], 1.1, 0.9, -0.1, 0.45, -0.3, -0.7),
    bow1: p([0.06, -0.95, 0], [0, 0.85, 0], [1.42, 0, 0.75], [1.56, 0, -0.9], 2.25, 0.02, -0.45, 0.7, -0.45, -0.8),
    bow2: p([0.1, -1.05, 0], [0, 0.9, 0], [1.15, 0, 1.6], [1.56, 0, -0.95], 0.25, 0.02, -0.5, 0.75, -0.4, -0.85),
    cross: p([-0.22, 0, 0], [0.1, 0, 0], [1.3, 0, -0.85], [1.5, 0, 0.85], 0.95, 0.95, 0.5, 0.8, -1.1, -1.5),
    open: p([0.24, 0, 0], [-0.18, 0, 0], [1.4, 0, 1.4], [1.4, 0, -1.4], 0.08, 0.08, -0.2, 0.3, -0.3, -0.7),
    low: p([-0.35, 0, 0], [0.3, 0, 0], [-0.3, 0, 0.45], [-0.3, 0, -0.45], 0.5, 0.5, 0.5, 0.75, -1.1, -1.4),
    up: p([0.26, 0, 0], [0.24, 0, 0], [2.45, 0, 0.85], [2.45, 0, -0.85], 0.15, 0.15, -0.15, 0.25, -0.25, -0.6),
    beam: p([-0.16, 0, 0], [0.1, 0, 0], [-0.6, 0, 0.75], [-0.6, 0, -0.75], 0.75, 0.75, -0.1, 0.35, -0.4, -0.9),
    coil: p([-0.38, -0.55, 0], [0.42, 0.45, 0], [-0.9, 0, 0.4], [0.9, 0, -0.1], 1.95, 1.5, 0.95, 0.35, -1.75, -1.25),
    kick0: p([-0.12, -0.35, 0], [0.05, 0.3, 0], [-0.5, 0, 0.5], [0.95, 0, -0.3], 1.2, 1.3, -0.75, 0.3, -1.6, -0.5),
    kick1: p([0.42, 0.25, 0], [-0.4, -0.2, 0], [-0.4, 0, 0.75], [0.7, 0, -0.85], 0.9, 1.1, 1.75, -0.35, -0.04, -0.7),
    land: p([-0.55, 0.25, 0], [0.55, -0.15, 0], [0.55, 0, -0.05], [-0.8, 0, -0.75], 0.1, 0.35, 0.25, 1.6, -1.9, -1.75),
    curl: p([-0.6, 0, 0], [-0.55, 0, 0], [1.25, 0, -0.35], [1.25, 0, 0.35], 2.0, 2.0, 1.45, 1.6, -2.0, -2.1),
    burst: p([0.34, 0, 0], [0.42, 0, 0], [0.65, 0, 1.5], [0.65, 0, -1.5], 0.1, 0.1, -0.22, 0.1, -0.25, -0.5),
    hurt: p([0.38, 0.2, 0.08], [0.45, 0, 0], [0.95, 0, 0.75], [0.8, 0, -0.85], 0.7, 0.8, 0.6, 0.35, -0.9, -0.6),
    /* Zero's hands */
    z0: p([0.05, -0.5, 0], [0, 0.42, 0], [0.85, 0, 0.55], [0.7, 0, -0.3], 2.1, 0.8, -0.1, 0.45, -0.4, -0.8),
    z1: p([-0.14, 0.42, 0], [0.02, -0.38, 0], [1.58, 0, 0.36], [-0.5, 0, -0.35], 0.02, 0.9, -0.25, 0.5, -0.3, -0.75),
    z2: p([0.05, 0.3, 0], [0, -0.26, 0], [1.95, 0, 0.42], [-0.2, 0, -0.4], 0.45, 0.8, 0, 0.4, -0.3, -0.75),
    pull: p([0.06, 0.25, 0], [0, -0.2, 0], [0.75, 0, 0.35], [-0.1, 0, -0.35], 1.75, 0.6, 0.1, 0.35, -0.35, -0.8),
    v0: p([0.1, 0, 0], [-0.06, 0, 0], [1.15, 0, 1.2], [1.15, 0, -1.2], 0.55, 0.55, 0, 0.4, -0.3, -0.85),
    v1: p([-0.12, 0, 0], [0.02, 0, 0], [1.25, 0, -0.32], [1.25, 0, 0.32], 0.8, 0.8, 0.15, 0.55, -0.5, -1.1),
    v2: p([-0.12, -0.75, 0], [0.04, 0.65, 0], [-0.15, 0, 0.2], [0.75, 0, 0.55], 1.75, 1.5, -0.3, 0.7, -0.5, -1.2),
    v3: p([-0.24, 0.08, 0], [0.16, -0.05, 0], [1.82, 0, -0.1], [1.82, 0, 0.1], 0.02, 0.02, -0.45, 0.4, -0.3, -0.7),
    v4: p([0.1, 0, 0], [0, 0, 0], [1.9, 0, 0.12], [1.9, 0, -0.12], 0.4, 0.4, -0.05, 0.3, -0.3, -0.7),
    halt: p([-0.02, 0.4, 0], [0, -0.35, 0], [1.62, 0, 0.36], [-0.25, 0, -0.45], 0.1, 0.7, -0.1, 0.4, -0.25, -0.8),
  });
  Object.assign(Q, {
    /* flying fast: the arms swept back like wings, one knee a little drawn up */
    dive: p([0.16, 0.05, 0], [0.92, 0, 0], [-0.42, 0, 0.34], [-0.3, 0, -0.26], 0.16, 0.22, -0.14, 0.12, -0.12, -0.5),
    /* the other way of standing in the air */
    idl2: p([0.02, 0.24, -0.03], [-0.02, -0.2, 0], [0.42, 0, 0.18], [0.08, 0, -0.46], 1.0, 0.35, 0.46, -0.02, -1.05, -0.25),
    /* before a fist, the fist, and the hands up again */
    j0: p([0.02, -0.72, 0.04], [0, 0.62, 0], [-0.75, 0, 0.42], [1.15, 0, -0.12], 2.15, 1.25, -0.25, 0.62, -0.55, -0.95),
    j1: p([-0.2, 0.78, 0.05], [0.08, -0.66, 0], [1.62, 0, 0.0], [-0.75, 0, -0.42], 0.0, 1.95, -0.5, 0.62, -0.35, -0.8),
    gd: p([-0.08, 0.18, 0], [0.04, -0.15, 0], [0.95, 0, 0.12], [0.8, 0, -0.2], 1.75, 1.6, 0.05, 0.5, -0.5, -0.95),
    k2: p([0.05, -0.55, 0], [0, 0.4, 0], [0.55, 0, 0.5], [0.6, 0, -0.45], 1.4, 1.3, 0.85, 0.1, -0.9, -0.75),
    /* throwing with the whole body: over the shoulder, and through */
    h0: p([0.3, -0.62, 0.08], [-0.15, 0.55, 0], [2.7, 0, 0.55], [1.1, 0, -0.35], 1.55, 0.5, -0.4, 0.75, -0.6, -1.15),
    h1: p([-0.42, 0.62, 0.06], [0.3, -0.5, 0], [0.95, 0, -0.35], [-0.65, 0, -0.55], 0.15, 0.8, 0.45, -0.4, -1.0, -0.4),
  });
  Q.f2 = mir(Q.f1);
  for (const k of ['j0', 'j1', 'gd', 'h0', 'h1']) Q[k + 'L'] = mir(Q[k]);
  Q.y0 = mir(Q.z0);
  Q.y1 = mir(Q.z1);
  Q.pullL = mir(Q.pull);
  const CUT = [
      [Q.a0, Q.a1],
      [Q.b0, Q.b1],
      [Q.c0, Q.c1],
    ],
    o1 = Mv.blank(),
    o2 = Mv.blank(),
    o3 = Mv.blank(),
    o4 = Mv.blank(),
    ret = { P: null, k: 7, hot: 0 };

  /* beyond a pose, as an arm swings a little further than where it stops */
  const past = (P, k = 1.13) => (P.$o ??= Object.fromEntries(N.map((j) => [j, P[j].map((x, i) => (j[0] === 'f' || j[0] === 's' ? x : x * k))])));
  /* what flying does to a body, on top of any pose. L: speed to the right, up, forward (m/s, in his own axes), w how fast he turns; k how much of it.
     The legs trail behind the way he goes, the trunk leans into it; when he brakes he sits back against the air with his arms out; rising he stretches, falling he draws up his knees */
  Mv.air = (NW, P, x, y, z, w, dt, k = 1) => {
    const s = st(NW),
      e = 1 - Math.exp(-Math.min(dt, 0.05) * 7),
      A = (s.air ??= [0, 0, 0, 0, 0, 0, 0]),
      th = Math.tanh,
      gx = th(x / 38),
      gy = th(y / 34),
      gz = th(z / 60);
    /* how much slower or faster he just became: the slow copy of his speed against the quick one */
    A[4] += (gz - A[4]) * (1 - Math.exp(-dt * 2.4));
    A[5] += (gx - A[5]) * (1 - Math.exp(-dt * 2.4));
    A[0] += (gx - A[0]) * e;
    A[1] += (gy - A[1]) * e;
    A[2] += (gz - A[2]) * e;
    A[3] += (th(w / 3) - A[3]) * e;
    const br = Math.max(0, A[4] - A[2]) * 1.5,
      go = Math.max(0, A[2] - A[4]) * 1.5,
      sx = A[0],
      up = Math.max(0, A[1]),
      dn = Math.max(0, -A[1]),
      f = Math.max(0, A[2]),
      b = Math.max(0, -A[2]),
      sd = A[5] - A[0],
      /* he hangs in the air like a swimmer treads water; flying, the legs never lie together: one is ahead, and they change places slowly */
      T = G.t + (s.ph ??= Math.random() * 9),
      id = Math.max(0, 1 - Math.hypot(x, y, z) / 14),
      w1 = Math.sin(T * 1.25),
      w2 = Math.sin(T * 1.25 - 1.9),
      w3 = Math.sin(T * 0.72 + 0.6),
      go2 = Math.min(1, f * 1.4),
      cr = Math.tanh(2.2 * Math.sin(T * 0.55)),
      /* lying along his way at speed there is nothing left to trail: the legs are stretched */
      li = (s.li = (s.li || 0) + (ss(45, 120, z) - (s.li || 0)) * e),
      sl = 1 - 0.85 * li,
      o = Mv.mix(o4, P, P, 0),
      a = (j, i, v) => (o[j][i] += v * k);
    a('tor', 0, -0.2 * f * sl + 0.22 * b + 0.3 * br - 0.26 * go + 0.1 * up - 0.12 * dn);
    a('tor', 1, 0.16 * sx + 0.26 * A[3]);
    a('tor', 2, -0.2 * sx + 0.16 * sd);
    a('head', 0, 0.16 * f - 0.16 * b - 0.2 * br + 0.2 * go);
    a('head', 1, -0.12 * sx + 0.2 * A[3] - 0.07 * id * w3);
    a('tor', 1, 0.09 * id * w3 + 0.1 * go2 * cr);
    a('tor', 2, 0.05 * id * w1);
    a('tor', 0, 0.035 * id * w2);
    a('thR', 0, id * 0.15 * w1 + go2 * (0.2 * sl * cr + 0.04 * li * cr + 0.03 * Math.sin(T * 7)));
    a('thL', 0, id * 0.15 * w2 - go2 * (0.2 * sl * cr + 0.04 * li * cr + 0.03 * Math.sin(T * 7 + 2)));
    a('shR', 0, id * 0.17 * (w2 - 0.6) - go2 * (0.24 + 0.24 * cr) * (sl + 0.25 * li));
    a('shL', 0, id * 0.17 * (w1 - 0.6) - go2 * (0.24 - 0.24 * cr) * (sl + 0.25 * li));
    a('uaR', 2, id * 0.08 * (0.6 + w1));
    a('uaL', 2, -id * 0.08 * (0.6 + w2));
    a('uaR', 0, id * 0.09 * w3 - go2 * 0.1 * cr);
    a('uaL', 0, -id * 0.09 * w3 + go2 * 0.1 * cr);
    a('faR', 0, id * 0.12 * w2);
    a('faL', 0, id * 0.12 * w1);
    for (const [n, m] of [['R', 1], ['L', -1]]) {
      a('ua' + n, 0, (-0.35 * f - 0.55 * go) * sl + 0.4 * b + 0.75 * br - 0.12 * up + 0.2 * dn);
      a('ua' + n, 2, m * (0.5 * br - 0.12 * up + 0.42 * dn + 0.16 * go) - 0.2 * sx);
      a('fa' + n, 0, 0.35 * br + 0.2 * dn - 0.15 * go);
      a('th' + n, 0, (-0.34 * f - 0.42 * go) * sl + 0.4 * b + 0.75 * br - 0.18 * up + 0.42 * dn + m * (0.2 * sd - 0.12 * A[3]));
      a('th' + n, 2, -0.3 * sx + m * 0.05 * dn);
      a('sh' + n, 0, (-0.32 * f - 0.5 * go) * sl - 0.25 * b - 0.35 * br + 0.18 * up - 0.7 * dn - 0.2 * Math.abs(sx));
      if (o['sh' + n][0] > 0) o['sh' + n][0] = 0;
    }
    return o;
  };
  /* standing in the air: never the same for long. go: how much he flies instead, V how fast */
  Mv.rest = (go, V, X, ph = 0) => {
    const t = G.t + ph,
      a = ss(-0.45, 0.65, Math.sin(t * 0.62)),
      b = ss(0, 0.9, Math.sin(t * 0.41 + 1.7)),
      R0 = Mv.mix(o3, Mv.mix(o3, Q.hover, Q.idle, a), Q.idl2, b);
    if (go < 0.01) return R0;
    /* one fist ahead, and the faster he gets the more both arms lie back */
    /* from the one to the other he changes in a third of a second, and the arm goes out at the side, not down through the wind */
    X.fw = V > (X.fw ? 290 : 330) ? 1 : 0;
    const d = Math.min(0.06, Math.max(0, G.t - (X.ft ?? G.t)));
    X.ft = G.t;
    X.fk = (X.fk || 0) + Math.max(-d / 0.4, Math.min(d / 0.4, X.fw - (X.fk || 0)));
    const k = ss(0, 1, X.fk);
    for (const j of N) for (let i = 0; i < 3; i++) R0[j][i] += (X.fly[j][i] + (Q.dive[j][i] - X.fly[j][i]) * k - R0[j][i]) * go;
    if (X.fly !== Q.dive) R0.uaR[2] += go * 5.2 * k * (1 - k);
    return R0;
  };
  /* how long ago the last of several blows was: N counts them down */
  const since = (A, dt) => (A.n9 !== A.N ? ((A.n9 = A.N), (A.t9 = 0)) : (A.t9 += dt));
  /* One. W: how long the drawing back takes; X: the plain poses; go: how much he flies */
  Mv.one = (Bo, A, st0, go, X, dt) => {
    const R = ret;
    R.hot = 0;
    R.k = 7;
    if (Bo.fo && (Bo.fo.t += dt) > Bo.fo.T) Bo.fo = null;
    if (st0 === 'held') return (R.P = X.held), (R.k = 9), R;
    if (st0 === 'turn') {
      const t = 3.2 - Bo.th;
      return (R.P = Mv.seq(o1, t, [0, Q.hurt, 0.35, Q.curl, 1.5, Q.curl, 1.85, Q.burst])), (R.k = t > 1.4 && t < 2.2 ? 13 : 6), R;
    }
    if (st0 === 'stag') return (R.P = Q.hurt), (R.k = 13), R;
    if (st0 === 'thrown' || st0 === 'dazed' || Bo.on === 3) {
      /* thrown about: arms and legs fly this way and that */
      X.limpL ??= mir(X.limp);
      return (R.P = Mv.mix(o1, X.limp, X.limpL, 0.5 + 0.5 * Math.sin(G.t * (st0 === 'thrown' ? 5.2 : 1.5)))), (R.k = st0 === 'thrown' ? 9 : 6.5), R;
    }
    if (!A) {
      const f = Bo.fo;
      const Z = Mv.rest(go, Bo.v.length(), { fly: Q.dive });
      /* after a blow the arm swings through and only then sinks */
      if (f && f.t < f.T) return (R.P = Mv.seq(o1, f.t, [0, past(f.P), 0.1, past(f.P), f.T * 0.55, f.P, f.T, Z])), (R.k = 14 - (6 * f.t) / f.T), R;
      return (R.P = Z), (R.k = 6 + 2 * go), R;
    }
    const w = A.wd || 1,
      u = A.s ? 1 : A.t / w,
      last = !A.s && w - A.t < 0.07;
    R.k = 13;
    R.hot = A.s ? 0 : u;
    switch (A.k) {
      case 'cut': {
        const i = A.i || 0,
          near = A.s ? A.h < 0.08 && A.N > 0 : last,
          held = A.s && (A.h > 0.26 || A.N <= 0);
        /* he does not stand and wait with his arm drawn back: it goes back slowly and a little further all the time */
        R.P = near ? past(CUT[(i + 1) % 3][1]) : held ? CUT[i % 3][1] : !A.s ? Mv.seq(o1, u, [0, Q.gd, 0.3, Q.gd, 0.62, CUT[(i + 1) % 3][0], 0.94, past(CUT[(i + 1) % 3][0], 1.2)]) : CUT[(i + 1) % 3][0];
        R.k = near || held ? 18 : 12;
        R.hot = near ? 1 : 0.6;
        break;
      }
      case 'orbs':
        /* thrown over the shoulder, right and left in turn */
        if (!A.s) R.P = Mv.seq(o1, u, [0, Q.low, 0.35, Q.low, 0.8, Q.h0, 1, Q.h0]);
        else {
          const q = since(A, dt),
            r = A.N % 2;
          R.P = Mv.seq(o1, q, [0, r ? Q.h1 : Q.h1L, 0.09, past(r ? Q.h1 : Q.h1L), 0.3, r ? Q.h0L : Q.h0]);
        }
        R.k = A.s ? 15 : 11;
        break;
      case 'world': {
        /* four words, four signs */
        /* before the great net he draws it out between his hands, once and again */
        R.P = last ? Q.c1 : A.net === 2 ? Mv.seq(o1, A.t / w, [0, Q.sign, 0.14, Q.sign, 0.24, Q.open, 0.42, Q.up, 0.5, Q.a0, 0.6, Q.a1, 0.7, Q.b0, 0.78, Q.b1, 0.9, Q.c0]) : A.net ? Mv.seq(o1, A.t / w, [0, Q.sign, 0.16, Q.sign, 0.24, Q.cross, 0.36, Q.open, 0.46, Q.cross, 0.58, Q.open, 0.66, Q.raise, 0.76, Q.high, 0.84, Q.high, 0.9, Q.c0]) : Mv.seq(o1, A.t / w, [0, Q.sign, 0.22, Q.sign, 0.3, Q.raise, 0.47, Q.raise, 0.56, Q.high, 0.74, Q.high, 0.82, Q.c0]);
        R.k = last ? 22 : 9;
        break;
      }
      case 'spear':
        R.P = A.s ? Q.bow2 : Mv.seq(o1, u, [0, Q.sign, 0.22, Q.bow0, 0.85, Q.bow1]);
        R.k = A.s ? 20 : 10;
        break;
      case 'rain':
        /* he leads it like an orchestra */
        R.P = !A.s ? Mv.seq(o1, u, [0, Q.sign, 0.75, Q.sign, 0.95, Q.open]) : Mv.mix(o1, Mv.mix(o1, Q.open, Q.up, 0.5 + 0.5 * Math.sin(A.t * 2.1)), Q.idle, 0.18 + 0.18 * Math.sin(A.t * 1.27));
        R.k = A.s ? 6.5 : 12;
        R.hot = A.s ? 0.4 : u;
        break;
      case 'mesh':
        /* one net from each hand, and the third from both */
        R.P = !A.s ? Mv.seq(o1, u, [0, Q.sign, 0.5, Q.a0, 1, Q.b0]) : A.N === 2 ? Q.a1 : A.N === 1 ? Q.b1 : Q.open;
        R.k = A.s ? 16 : 12;
        break;
      case 'sun':
        /* the two blades: apart, crossed over his head, and brought down */
        R.P = last ? Q.c1 : Mv.seq(o1, u, [0, Q.sign, 0.1, Q.open, 0.24, Q.open, 0.36, Q.cross, 0.5, Q.up, 0.86, Q.up, 0.95, past(Q.c0)]);
        R.k = last ? 22 : 8;
        break;
      case 'trio':
      case 'lock':
      case 'web':
        R.P = last ? Q.open : Mv.seq(o1, u, [0, Q.sign, 0.3, Q.sign, 0.65, Q.cross]);
        R.k = last ? 20 : 11;
        break;
      case 'plunge':
      case 'dusk':
      case 'dawn':
      case 'line':
        R.P = last ? Q.c1 : Mv.seq(o1, u, [0, Q.low, 0.25, Q.low, 0.6, Q.high, 0.92, past(Q.c0)]);
        R.k = last ? 21 : 11;
        break;
      case 'fan':
      case 'crown':
      case 'orbit':
      case 'night':
      case 'swords':
      case 'drop':
      case 'moon':
        if (A.k === 'crown' && A.s) {
          /* each wheel is thrown with the whole body: arms in, then flung out */
          const q = since(A, dt);
          R.P = Mv.seq(o1, q, [0, Q.burst, 0.1, past(Q.open), 0.26, Q.cross, 0.42, Q.curl, 0.5, Q.burst]);
        } else R.P = Mv.seq(o1, u, [0, Q.low, 0.4, Q.low, 0.8, Q.up, 0.96, past(Q.up)]);
        R.k = 13;
        break;
      case 'beam':
      case 'purple':
      case 'sphere':
      case 'halt':
        R.P = A.s ? Mv.mix(o1, Q.beam, Q.burst, 0.16 + 0.14 * Math.sin(A.t * 5.3) + 0.08 * Math.sin(A.t * 12.1)) : Mv.seq(o1, u, [0, Q.sign, 0.2, Q.cross, 0.6, Q.cross, 0.86, Q.beam, 1, past(Q.beam)]);
        R.k = A.s ? 9 : 11;
        break;
      case 'rush':
        R.P = A.s ? X.fly : Mv.seq(o1, u, [0, Q.gd, 0.25, Mv.mix(o4, Q.gd, Q.coil, 0.7), 1, past(Q.coil, 1.2)]);
        R.k = A.s ? 16 : 11;
        break;
      case 'dance':
      case 'rev': {
        const M = [
          [X.wind, X.punch],
          [Q.kick0, Q.kick1],
          [Q.a0, Q.a1],
          [Q.c0, Q.c1],
        ][(A.i || 0) % 4];
        R.P = A.m || (A.w1 > 0 && A.w1 < 0.05) ? M[1] : M[0];
        R.k = A.m ? 24 : 16;
        R.hot = 0.8;
        break;
      }
      case 'whirl':
        /* wound up like a spring, then round twice with both arms out */
        R.P = A.s ? Mv.seq(o1, A.t, [0, Q.a1, 0.12, past(Q.open), 0.45, past(Q.open), 0.62, Q.a1]) : Mv.seq(o1, u, [0, Q.gd, 1, past(Q.a0, 1.15)]);
        R.k = A.s ? 18 : 14;
        break;
      case 'grip':
        /* the hand open and far ahead; then his arm holds him up; then he throws him over */
        R.P = A.g ? Mv.seq(o1, A.q, [0, X.choke, 0.34, X.choke, 0.5, Q.h0]) : A.s ? Q.z1 : Mv.seq(o1, u, [0, Q.gd, 1, past(Q.z0, 1.15)]);
        R.k = A.g ? 13 : 15;
        break;
      case 'hurl': {
        /* he lifts them with both hands, and throws them one after the other */
        const q = A.s ? (A.t + 0.0) % 0.3 : 0,
          r = A.s && (A.t / 0.3) % 2 < 1;
        R.P = A.s ? Mv.seq(o1, q, [0, r ? Q.h1 : Q.h1L, 0.1, past(r ? Q.h1 : Q.h1L), 0.28, r ? Q.h0L : Q.h0]) : Mv.seq(o1, u, [0, Q.low, 0.25, Q.low, 0.8, Q.up, 1, Q.h0]);
        R.k = A.s ? 15 : 9;
        break;
      }
      case 'slam':
      case 'fall':
        R.P = !A.s ? Mv.seq(o1, u, [0, Q.curl, 0.5, Q.up, 0.9, Q.c0]) : A.t < 0.5 && A.k === 'fall' ? Q.c0 : X.fly;
        R.k = 11;
        break;
      default:
        R.P = A.s ? X.gather : Q.hover;
    }
    return R;
  };
  /* what is left of a move when it is over: he does not drop his arms at once */
  const AFTER = { whirl: [Q.a1, 0.4], grip: [Q.h1, 0.55], hurl: [Q.h1, 0.5], cut: [null, 0.45], world: [Q.c1, 0.9], web: [Q.open, 0.55], line: [Q.c1, 0.6], fan: [Q.up, 0.6], slam: [Q.land, 0.75], fall: [Q.land, 1.05], dance: [null, 0.35], rev: [null, 0.35], rush: [Q.a1, 0.35], spear: [Q.bow2, 0.3], beam: [Q.low, 0.35] };
  Mv.after = (Bo, A) => {
    const f = AFTER[A.k];
    if (!f) return;
    Bo.fo = { t: 0, T: f[1], P: f[0] || (A.k === 'cut' ? CUT[(A.i || 0) % 3][1] : [Q.f1, Q.kick1, Q.a1, Q.c1][(A.i || 0) % 4]) };
  };

  /* Zero */
  Mv.zero = (A, X) => {
    const R = ret,
      t = A.t;
    R.P = null;
    R.k = 16;
    R.hot = 0;
    if (A.k === 'throw') {
      R.k = 21;
      if (!A.m && A.d === 0) R.P = Q.z1;
      if (A.m === 'r') (R.P = Mv.seq(o2, t, [0, Q.z0, 0.07, Q.z0, 0.12, Q.z1, 0.24, Q.z1, 0.42, Q.z2])), (R.hot = t < 0.16 ? 1 : 0);
      else if (A.m === 'b') (R.P = Mv.seq(o2, t, [0, Q.y1, 0.2, Q.y1, 0.45, Q.pullL])), (R.k = 19);
      else if (A.m === 'w') (R.P = Mv.seq(o2, t, [0, Q.up, 0.12, Q.up, 0.26, Q.v3, 0.6, Q.pull])), (R.k = 18);
      else R.P ??= Mv.seq(o2, t, [0, Q.c0, 0.05, Q.v3, 0.2, Q.c1, 0.45, Q.hover]);
    } else if (A.k === 'violet') {
      R.P = Mv.seq(o2, t, [0, Q.v0, 0.32, Q.v0, 0.62, Q.v1, 0.8, Q.v1, 0.98, Q.v2, 1.06, Q.v2, 1.12, Q.v3, 1.35, Q.v3, 1.6, Q.v4]);
      R.k = t > 1.02 && t < 1.4 ? 24 : 12;
      R.hot = t < 1.15 ? 1 : 0;
    } else if (A.k === 'gather') {
      if (A.m === 'd') R.P = Mv.seq(o2, t, [0, Q.sign, 0.4, Q.sign, 0.52, Q.burst, 0.8, Q.open]);
      else if (A.m === 's') (R.P = Q.halt), (R.k = 20);
      else (R.P = Mv.seq(o2, t, [0, Q.curl, 0.04, Q.burst, 0.35, Q.burst, 0.55, Q.open])), (R.k = 19);
    } else if (A.k === 'fall') R.P = A.st < 2 ? Q.curl : X.fly;
    else if (A.k === 'jab') {
      /* right, left, foot. While he is still on his way the fist stays drawn back; it lands when he does, goes on a little and comes back to his guard */
      const i = A.i,
        W0 = [Q.j0, Q.j0L, Q.kick0][i],
        H = [Q.j1, Q.j1L, Q.kick1][i],
        E = [Q.j0L, Q.k2, Q.gd][i],
        T = i === 2 ? 0.34 : 0.2;
      R.P = A.d ? Mv.seq(o2, Math.max(0, t - (A.T - T)), [0, H, 0.06, past(H), T * 0.62, H, T + 0.08, E]) : A.bo ? W0 : Mv.seq(o2, t, [0, W0, 0.03, W0, 0.075, H]);
      R.k = A.d ? 21 : 24;
    } else if (A.k === 'punch') {
      const q = A.d ? t - (A.bo ? A.T - 0.4 : 0.13) : -1;
      R.P = A.d ? Mv.seq(o2, Math.max(0, q), [0, Q.j1, 0.08, past(Q.j1), 0.24, Q.j1, 0.5, Q.gd]) : A.bo ? Q.coil : Mv.seq(o2, t, [0, Q.j0, 0.08, past(Q.j0), 0.13, Q.j1]);
      R.k = A.d ? 19 : 22;
    } else if (A.k === 'wind') (R.P = Mv.mix(o2, Q.j0, past(Q.j0), 0.5 + 0.5 * Math.sin(t * 9))), (R.k = 12);
    else if (A.k === 'dash') (R.P = Q.dive), (R.k = 17);
    return R;
  };

  /* ================= a band of light behind a fast hand ================= */
  Mv.arc = (col, len0, len1, T = 0.2, wide = 1) => {
    const M = 14,
      SUB = 4,
      n = M * SUB + 1,
      geo = new THREE.BufferGeometry(),
      pa = new THREE.BufferAttribute(new Float32Array(n * 6), 3),
      ua = new THREE.BufferAttribute(new Float32Array(n * 4), 2),
      I = [];
    pa.setUsage(THREE.DynamicDrawUsage);
    ua.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    geo.setAttribute('position', pa);
    geo.setAttribute('uv', ua);
    geo.setIndex(I);
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: { uC: { value: new THREE.Vector3(...col) } },
        vertexShader: 'varying vec2 vP;void main(){vP=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform vec3 uC;varying vec2 vP;void main(){float a=clamp(vP.x,0.,1.),v=clamp(vP.y,0.,1.);a*=1.-.7*smoothstep(.9,1.,a);float e=smoothstep(.6,.94,v)*(1.-smoothstep(.95,1.,v)),b=v*v*(1.-smoothstep(.9,1.,v));float s=.6+.4*sin(v*53.+a*7.)*sin(v*21.-a*4.);vec3 k=uC*b*a*a*.62*s+mix(uC,vec3(1.),.3)*2.6*e*a*a;gl_FragColor=vec4(k,min((.5*b+.45*e)*a,1.));}',
      }),
    );
    m.frustumCulled = m.visible = false;
    m.renderOrder = 6;
    m.userData.fz = 1;
    G.scene.add(m);
    const L = [];
    let was = null;
    const cr = (o, k, q0, q1, q2, q3, t) => {
      const t2 = t * t,
        t3 = t2 * t,
        A0 = -0.5 * t3 + t2 - 0.5 * t,
        A1 = 1.5 * t3 - 2.5 * t2 + 1,
        A2 = -1.5 * t3 + 2 * t2 + 0.5 * t,
        A3 = 0.5 * t3 - 0.5 * t2;
      return o.copy(q0[k]).multiplyScalar(A0).addScaledVector(q1[k], A1).addScaledVector(q2[k], A2).addScaledVector(q3[k], A3);
    };
    return {
      m,
      /* limb: the part whose lower end leads; org: what the band travels with; on: 0 to 1 */
      step(limb, org, dt, on, v0 = 9, v1 = 26) {
        for (const o of L) o.t -= dt / T;
        while (L.length && L[0].t <= 0) L.shift();
        limb.updateWorldMatrix(true, false);
        const e = L.length >= M ? L.shift() : { r: V3(), p: V3() };
        e.r.set(0, len0, 0).applyMatrix4(limb.matrixWorld).sub(org);
        e.p.set(0, len1, 0).applyMatrix4(limb.matrixWorld).sub(org);
        const v = was && dt > 1e-4 ? e.p.distanceTo(was) / dt : 0;
        (was ??= V3()).copy(e.p);
        e.t = 1;
        e.k = on * ss(v0, v1, v) * wide;
        if (dt > 1e-4) L.push(e);
        let any = 0;
        for (const o of L) any = Math.max(any, o.k * o.t);
        m.visible = L.length > 2 && any > 0.01;
        if (!m.visible) return;
        m.position.copy(org);
        let q = 0;
        const N1 = L.length;
        for (let i = 0; i < n; i++) {
          const x = Math.min(i / SUB, N1 - 1),
            j = Math.min(N1 - 2, Math.floor(x)),
            t = x - j,
            q0 = L[Math.max(0, j - 1)],
            q1 = L[j],
            q2 = L[j + 1],
            q3 = L[Math.min(N1 - 1, j + 2)];
          cr(b, 'r', q0, q1, q2, q3, t);
          cr(c, 'p', q0, q1, q2, q3, t);
          pa.array[q * 6] = b.x;
          pa.array[q * 6 + 1] = b.y;
          pa.array[q * 6 + 2] = b.z;
          pa.array[q * 6 + 3] = c.x;
          pa.array[q * 6 + 4] = c.y;
          pa.array[q * 6 + 5] = c.z;
          const al = (q1.t + (q2.t - q1.t) * t) * (q1.k + (q2.k - q1.k) * t);
          ua.array[q * 4] = ua.array[q * 4 + 2] = Math.max(0, al);
          ua.array[q * 4 + 1] = 0;
          ua.array[q * 4 + 3] = 1;
          q++;
        }
        pa.needsUpdate = ua.needsUpdate = true;
      },
      off() {
        L.length = 0;
        was = null;
        m.visible = false;
      },
    };
  };

  /* ================= images left behind ================= */
  /* lo: the same body made of few triangles (its joints M): nine copies of the fine one would be a million */
  Mv.ghost = (g, col, n = 7, T = 0.34, lo = null, M = null) => {
    const src = [];
    g.updateMatrixWorld(true);
    if (lo)
      for (const k in lo) {
        const o = lo[k].children.find((q) => q.isMesh);
        src.push({ geometry: o.geometry, visible: true, parent: M[k], get matrixWorld() { return M[k].matrixWorld; } });
      }
    else g.traverse((o) => o.isMesh && !o.isInstancedMesh && o.geometry.attributes.normal && src.push(o));
    const mt = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: { uC: { value: new THREE.Vector3(...col) } },
        vertexShader:
          'attribute float aI;varying float vA,vR;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vR=1.-abs(dot(n,normalize(p.xyz)));vA=aI;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'uniform vec3 uC;varying float vA,vR;void main(){gl_FragColor=vec4(uC*(.05+pow(vR,2.2))*vA*vA,0.);}',
      }),
      al = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    al.setUsage(THREE.DynamicDrawUsage);
    const D = src.map((o) => {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', o.geometry.attributes.position);
      q.setAttribute('normal', o.geometry.attributes.normal);
      if (o.geometry.index) q.setIndex(o.geometry.index);
      q.setAttribute('aI', al);
      const m = new THREE.InstancedMesh(q, mt, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = m.visible = false;
      m.renderOrder = 5;
      m.userData.fz = 1;
      G.scene.add(m);
      return m;
    });
    let i = 0,
      h = 0,
      live = 0;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    return {
      D,
      /* on: he leaves some now; every: seconds between two */
      step(dt, on, every = 0.035) {
        let any = 0;
        if (live)
          for (let q = 0; q < n; q++) {
            al.array[q] = Math.max(0, al.array[q] - dt / T);
            if (al.array[q] > 0) any = 1;
          }
        if ((h -= dt) <= 0 && on) {
          h = every;
          i = (i + 1) % n;
          al.array[i] = any = 1;
          src.forEach((o, q) => {
            let v = o.visible;
            for (let e = o.parent; e && v; e = e.parent) v = e.visible;
            D[q].setMatrixAt(i, v ? o.matrixWorld : zero);
            D[q].instanceMatrix.needsUpdate = true;
          });
        }
        if (any || live) al.needsUpdate = true;
        if (any !== live) for (const m of D) m.visible = !!any;
        live = any;
      },
      off() {
        al.array.fill(0);
        live = 0;
        for (const m of D) m.visible = false;
      },
    };
  };

  /* ================= the black flash ================= */
  /* Now and then a blow lands with everything at once. Then the air splits: black lightning with a burning red edge, out of the point where it hit, in all directions but mostly on
     through what was struck; a black star in the middle for a tenth of a second. The lines jump to new places every twentieth of a second */
  const NB = 26 /* lightnings */,
    NS = 33 /* corners of each */,
    DKS = [];
  Mv.darkMake = (n = 3) => {
    const V = NB * NS * 2,
      I = [];
    for (let i = 0; i < NB; i++)
      for (let k = 0; k < NS - 1; k++) {
        const a = (i * NS + k) * 2;
        I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    const blend = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor },
      bolt = () =>
        new THREE.ShaderMaterial({
          ...blend,
          uniforms: { uC: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 1 } },
          vertexShader:
            'attribute vec3 aT;attribute vec2 aS;varying vec2 vS;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 t=mat3(modelViewMatrix)*aT,n=normalize(cross(t,p.xyz)+vec3(1e-5));vS=vec2(sign(aS.x),aS.y);/* one that runs past the eye stays a line and does not become a plank */p.xyz+=n*aS.x*clamp(-p.z/42.,.012,1.);gl_Position=projectionMatrix*p;}',
          fragmentShader:
            'uniform vec3 uC;uniform float uK;varying vec2 vS;void main(){float c=abs(vS.x),core=1.-smoothstep(.4,.48,c),e=smoothstep(.36,.5,c)*exp(-max(c-.48,0.)*8.)*(1.-smoothstep(.8,1.,c)),r=smoothstep(.36,.45,c)*(1.-smoothstep(.45,.58,c));gl_FragColor=vec4((uC*e*3.2+vec3(3.,1.5,1.4)*r*.8)*uK,min(1.,core+e*.55)*uK);}',
        }),
      star = () =>
        new THREE.ShaderMaterial({
          ...blend,
          uniforms: { uC: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 1 }, uG: { value: 0 }, uS: { value: 0 }, uR: { value: 1 } },
          vertexShader: 'varying vec2 vS;uniform float uR;void main(){vS=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*min(uR,-p.z*.62);gl_Position=projectionMatrix*p;}',
          fragmentShader:
            'uniform vec3 uC;uniform float uK,uG,uS;varying vec2 vS;float h(float n){return fract(sin(n*127.1+uS)*43758.5);}float sp(float a,float n){float x=a*n,i=floor(x),f=fract(x);float v=h(i),w=h(i+17.);float d=abs(f-.5)*2.;return pow(max(1.-d,0.),1.3+2.*w)*(.25+.75*v*v);}void main(){float r=length(vS),a=atan(vS.y,vS.x)/6.2831853+.5;float l=(.2+.8*max(sp(a,23.),sp(a+.013,41.)*.7))*uG;float b=1.-smoothstep(l*.86,l*.9+.004,r),e=smoothstep(l*.8,l*.92,r)*exp(-max(r-l*.92,0.)*26.);gl_FragColor=vec4((uC*2.6*e+vec3(2.4,1.2,1.1)*e*e)*uK,min(1.,b+e*.4)*uK);}',
        });
    for (let q = 0; q < n; q++) {
      const g = new THREE.BufferGeometry(),
        at = (k, s) => {
          const b = new THREE.BufferAttribute(new Float32Array(V * s), s);
          b.setUsage(THREE.DynamicDrawUsage);
          g.setAttribute(k, b);
          return b;
        },
        P = at('position', 3),
        T = at('aT', 3),
        S = at('aS', 2);
      g.setIndex(I);
      const m = new THREE.Mesh(g, bolt()),
        s = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), star());
      for (const o of [m, s]) {
        o.frustumCulled = o.visible = false;
        o.userData.fz = 1;
        G.scene.add(o);
      }
      m.renderOrder = 8;
      s.renderOrder = 9;
      DKS.push({ m, s, P, T, S, t: 9, L: 1, j: 0, n: V3(), R: 1 });
    }
  };
  const lay = (D) => {
    const { P, T, S, R, n } = D,
      r = () => Math.random() * 2 - 1,
      pt = [];
    for (let i = 0; i < NB; i++) {
      /* the last third are branches of the others */
      const root = i >= NB - 12 ? pt[((i * 5) % (NB - 12)) * NS + 6 + ((Math.random() * 18) | 0)] : null;
      a.set(r(), r() * 0.8, r()).normalize();
      if (i % 3) a.addScaledVector(n, 1.1).normalize();
      const len = R * (root ? 0.22 + 0.2 * Math.random() : 0.42 + 0.58 * Math.random() ** 1.5),
        w = R * (root ? 0.011 : 0.018 + 0.017 * Math.random() ** 2);
      /* halved again and again, every middle thrown aside by a part of its length: large bends with small ones in them */
      const q = [];
      q[0] = root ? root.clone() : V3();
      q[NS - 1] = q[0].clone().addScaledVector(a, len);
      for (let h = NS - 1; h > 1; h >>= 1)
        for (let k = h >> 1; k < NS; k += h) {
          const z = (len * h * 0.21) / (NS - 1);
          q[k] = V3().copy(q[k - (h >> 1)]).add(q[k + (h >> 1)]).multiplyScalar(0.5);
          q[k].x += r() * z;
          q[k].y += r() * z;
          q[k].z += r() * z;
        }
      for (let k = 0; k < NS; k++) pt[i * NS + k] = q[k];
      for (let k = 0; k < NS; k++) {
        const u = k / (NS - 1);
        b.copy(q[Math.min(NS - 1, k + 1)]).sub(q[Math.max(0, k - 1)]).normalize();
        for (let e = 0; e < 2; e++) {
          const o = (i * NS + k) * 2 + e;
          P.setXYZ(o, q[k].x, q[k].y, q[k].z);
          T.setXYZ(o, b.x, b.y, b.z);
          S.setXY(o, (e ? 1 : -1) * w * (1 - u * 0.86) * (0.7 + 0.6 * Math.random()), u);
        }
      }
    }
    P.needsUpdate = T.needsUpdate = S.needsUpdate = true;
  };
  Mv.dark = (p, n, R, col = [2.6, 0.16, 0.2]) => {
    const D = DKS.reduce((x, y) => (y.t - y.L > x.t - x.L ? y : x));
    D.t = 0;
    D.L = 0.46;
    D.j = 0;
    D.R = R;
    D.n.copy(n).normalize();
    D.m.position.copy(p);
    D.s.position.copy(p);
    for (const o of [D.m, D.s]) (o.visible = true), o.material.uniforms.uC.value.set(...col), (o.material.uniforms.uK.value = 1);
    D.s.material.uniforms.uR.value = R * 0.5;
    lay(D);
  };
  Mv.darkStep = (dt) => {
    for (const D of DKS) {
      if (!D.m.visible) continue;
      D.t += dt;
      const u = D.t / D.L;
      if (u >= 1) {
        D.m.visible = D.s.visible = false;
        continue;
      }
      if ((D.j += dt) > 0.05 && u < 0.7) (D.j = 0), lay(D), (D.s.material.uniforms.uS.value = Math.random() * 9);
      D.m.material.uniforms.uK.value = 1 - ss(0.45, 1, u);
      const v = D.s.material.uniforms;
      v.uG.value = 0.35 + 0.65 * ss(0, 0.16, u);
      v.uK.value = 1 - ss(0.2, 0.5, u);
    }
  };
  Mv.darkOff = () => {
    for (const D of DKS) D.m.visible = D.s.visible = false;
  };
}
