/* Zero: the first of the crash-test dummies, and the only one that got up again. The player flies him himself. He uses the place of the F-22 mode (Fj): S is where he is,
   fighters hunt him with the same code, what he breaks is worked out by the same physics as every other hit.
   Mouse: where he looks. Left button: fists, held down: the heavy one; right button: heat out of his eyes; a direction pressed twice: dash. 1 (seize) 2 3 4 Q R F: skills, E: cars, X (time stands still) and V: the great ones. How fast he gets away, holds and stops was measured on the game Kevin likes best (24.47). Walls don't hurt him, only what is shot at him does; left alone he gets his breath back.
   Tk: the tanks that come for him. */
const Hr = { on: 0, hp: 100, dead: 0, ult: 0, cd: {} },
  Tk = { L: [], P: [] };
{
  const rn = () => Math.random() - 0.5,
    rnd = (a, b) => a + Math.random() * (b - a),
    a = V3(),
    b = V3(),
    c = V3(),
    d = V3(),
    f = V3(),
    r = V3(),
    w0 = V3(),
    UP = V3(0, 1, 0),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    E = new THREE.Euler();
  let K = {};
  const solid = (x, y, z) => Fj.solid(x, y, z),
    gnd = (x, z) => City.ground(x, z);

  /* ================= his body =================
     limbs hang on groups; every part is made of the same hard-surface builder as the aircraft */
  const M = {};
  /* C: other colours and another face, for the experiments that come after him */
  const build = (C = {}) => {
    const M = {},
      g = new THREE.Group(),
      mat = Hd.mat(),
      SUIT = C.SUIT || [0.028, 0.031, 0.036, 0.46, 0.55],
      PLATE = C.PLATE || [0.075, 0.082, 0.09, 0.34, 0.85],
      EDGE = C.EDGE || [0.32, 0.33, 0.34, 0.28, 0.95],
      RUB = [0.012, 0.012, 0.013, 0.82, 0],
      SKIN = C.SKIN || [0.62, 0.42, 0.035, 0.46, 0.02],
      MARK = [0.01, 0.01, 0.01, 0.5, 0];
    const part = (name, parent, p, fn) => {
      const o = new THREE.Group();
      o.position.set(...p);
      (parent || g).add(o);
      const h = new Hd.Hard();
      fn(h);
      const m = new THREE.Mesh(h.geo(false), mat);
      m.castShadow = m.receiveShadow = true;
      m.userData.fz = 1;
      m.frustumCulled = false;
      o.add(m);
      M[name] = o;
      return o;
    };
    const glow = (o, geo, x, y, z, k) => {
      const m = new THREE.Mesh(geo, k);
      m.position.set(x, y, z);
      m.frustumCulled = false;
      m.userData.fz = 1;
      o.add(m);
      return m;
    };
    const HOT = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 2.2, 0.5) }),
      CORE = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 5, 8) });
    /* a disc of the four-part mark that every dummy wears */
    const mark = (h, p, n, R) => {
      const N = V3(...n).normalize(),
        X = V3().crossVectors(Math.abs(N.y) > 0.9 ? V3(1, 0, 0) : UP, N).normalize(),
        Y = V3().crossVectors(N, X);
      for (let i = 0; i < 4; i++) {
        h.mat(i % 2 ? MARK : SKIN);
        const P = [[p[0] + N.x * 0.002, p[1] + N.y * 0.002, p[2] + N.z * 0.002]];
        for (let j = 0; j <= 5; j++) {
          const t = ((i + j / 5) * Math.PI) / 2;
          P.push([0, 1, 2].map((q) => p[q] + N.getComponent(q) * 0.002 + (X.getComponent(q) * Math.cos(t) + Y.getComponent(q) * Math.sin(t)) * R));
        }
        h.face(P);
      }
    };
    /* hips are the origin; he stands 1.92 high, faces -z */
    const pel = part('pel', null, [0, 0, 0], (h) => {
      h.mat(SUIT).rev([0, -0.13, 0], [0, 0.13, 0], [[0, 0.03], [0.03, 0.125], [0.12, 0.165], [0.2, 0.152], [0.26, 0.135]], 26, { smooth: true });
      h.mat(PLATE).rev([0, 0.05, 0], [0, 0.12, 0], [[0, 0.16], [0.008, 0.172], [0.05, 0.166], [0.058, 0.15]], 26);
      h.mat(EDGE).block([0, 0.085, -0.17], [0.034, 0, 0], [0, 0.022, 0], [0, 0, 0.008]);
      for (const s of [-1, 1]) {
        h.mat(PLATE).block([s * 0.15, -0.02, -0.02], [0.018, 0, 0], [0, 0.075, 0], [0, 0, 0.07], 0.3);
        h.mat(RUB).block([s * 0.166, 0.055, 0.03], [0.02, 0, 0], [0, 0.035, 0], [0, 0, 0.04], 0.2);
      }
    });
    const tor = part('tor', pel, [0, 0.12, 0], (h) => {
      /* belly of rubber rings, then the chest */
      h.mat(SUIT).tube([[0, -0.02, 0], [0, 0.08, -0.004], [0, 0.16, -0.006], [0, 0.24, 0]], (s) => 0.142 - 0.014 * Math.sin(s * 13) , 26);
      h.mat(RUB);
      for (let i = 0; i < 5; i++) h.rev([0, 0.02 + i * 0.038, -0.004], [0, 0.03 + i * 0.038, -0.004], [[0, 0.13], [0.002, 0.145], [0.008, 0.145], [0.01, 0.13]], 26);
      h.mat(SUIT).tube([[0, 0.2, 0], [0, 0.27, -0.006], [0, 0.35, -0.012], [0, 0.43, -0.006], [0, 0.49, 0.008], [0, 0.53, 0.016]], (s) => [0.15, 0.172, 0.186, 0.176, 0.125, 0.075][Math.min(5, Math.round(s / 0.066))], 28, { cap: 1 });
      for (const s of [-1, 1]) {
        /* breast plates, collar, ribs, shoulder blades */
        h.mat(PLATE).block([s * 0.092, 0.375, -0.166], [0.083, 0, s * 0.028], [0, 0.074, -0.006], [s * -0.004, 0.002, 0.021], 0.36);
        h.mat(EDGE).block([s * 0.092, 0.297, -0.166], [0.078, s * 0.012, s * 0.028], [0, 0.0045, 0], [0, 0, 0.016], 0.2);
        for (let i = 0; i < 3; i++) h.mat(PLATE).block([s * (0.135 - i * 0.012), 0.255 - i * 0.05, -0.095], [0.02, 0, s * 0.05], [0, 0.018, 0], [0.012, 0, -0.02], 0.3);
        h.mat(PLATE).block([s * 0.095, 0.39, 0.155], [0.075, 0, s * -0.02], [0, 0.095, 0.004], [0, 0, 0.024], 0.34);
        h.mat(PLATE).block([s * 0.13, 0.505, 0.0], [0.09, s * -0.026, 0], [0, 0.016, 0], [0, 0, 0.07], 0.36);
      }
      /* the spine: a row of links */
      for (let i = 0; i < 9; i++) h.mat(i % 2 ? RUB : EDGE).block([0, 0.03 + i * 0.054, 0.148 + 0.03 * Math.sin(i * 0.42)], [0.021, 0, 0], [0, 0.02, 0], [0, 0, 0.016], 0.3);
      /* ring round the heart */
      h.mat(EDGE).rev([0, 0.365, -0.176], [0, 0.365, -0.2], [[0, 0.03], [0.002, 0.05], [0.014, 0.05], [0.018, 0.042], [0.018, 0.034], [0.006, 0.032]], 30);
      mark(h, [0.196, 0.36, 0.02], [1, 0.05, 0], 0.03);
      mark(h, [-0.196, 0.36, 0.02], [-1, 0.05, 0], 0.03);
    });
    glow(tor, new THREE.CircleGeometry(0.033, 26).rotateY(Math.PI), 0, 0.365, -0.1865, CORE);
    for (const s of [-1, 1]) glow(tor, new THREE.BoxGeometry(0.004, 0.085, 0.004), s * 0.014, 0.44, -0.176, CORE).rotation.set(-0.16, 0, s * -0.5);
    const head = part('head', tor, [0, 0.55, 0.008], (h) => {
      h.mat(RUB).tube([[0, -0.03, 0.006], [0, 0.04, 0.0], [0, 0.09, -0.004]], 0.058, 18);
      for (let i = 0; i < 3; i++) h.mat(EDGE).rev([0, 0.0 + i * 0.026, 0.003], [0, 0.007 + i * 0.026, 0.002], [[0, 0.055], [0.001, 0.062], [0.006, 0.062], [0.007, 0.055]], 20);
      /* skull and jaw: the yellow of the dummies */
      h.mat(SKIN).tube([[0, 0.045, -0.03], [0, 0.075, -0.03], [0, 0.115, -0.018], [0, 0.165, -0.008], [0, 0.215, -0.002], [0, 0.255, 0.002], [0, 0.283, 0.004], [0, 0.297, 0.004]], (s) => { const L = [0.036, 0.058, 0.08, 0.094, 0.1, 0.09, 0.062, 0.006]; const t = Math.min(6.999, (s / 0.255) * 7), i = t | 0; return L[i] + (L[i + 1] - L[i]) * (t - i); }, 30, { cap: 1 });
      if (C.face) {
        /* no face at all: a mask in one piece with a ridge down the middle, two fins swept back over the ears */
        h.mat(PLATE).tube([[0, 0.052, -0.062], [0, 0.085, -0.075], [0, 0.13, -0.07], [0, 0.18, -0.058], [0, 0.23, -0.04], [0, 0.262, -0.022]], (s) => [0.022, 0.05, 0.062, 0.064, 0.056, 0.028][Math.min(5, Math.round(s / 0.045))], 26, { cap: 1 });
        for (let i = 0; i < 6; i++) h.mat(EDGE).block([0, 0.085 + i * 0.03, -0.133 + i * i * 0.0022], [0.004, 0, 0], [0, 0.014, 0.002 * i], [0, 0, 0.008], 0.3);
        for (const s of [-1, 1]) {
          h.mat(MARK).block([s * 0.034, 0.168, -0.121], [0.024, s * 0.006, s * 0.009], [0, 0.006, 0], [0, 0, 0.007], 0.3);
          for (let i = 0; i < 4; i++) h.mat(i % 2 ? EDGE : PLATE).block([s * (0.094 + i * 0.006), 0.19 + i * 0.03, 0.02 + i * 0.038], [0.006, 0, 0], [0, 0.024 - i * 0.003, 0.01], [0, 0.012, 0.03 - i * 0.003], 0.36);
        }
        return;
      }
      /* half of him has been repaired in steel */
      h.mat(PLATE).block([0, 0.092, -0.09], [0.043, 0, 0], [0, 0.021, 0], [0, 0.004, 0.02], 0.4);
      h.mat(MARK).block([0, 0.112, -0.108], [0.03, 0, 0], [0, 0.0022, 0], [0, 0, 0.004], 0);
      h.mat(SKIN).block([0, 0.15, -0.106], [0.0115, 0, 0], [0, 0.026, 0.007], [0, 0.002, 0.012], 0.42);
      h.mat(PLATE).block([0, 0.196, -0.092], [0.075, 0, 0], [0, 0.011, -0.004], [0, 0, 0.02], 0.4);
      for (const s of [-1, 1]) {
        h.mat(MARK).block([s * 0.037, 0.174, -0.1], [0.021, 0, s * 0.006], [0, 0.0105, 0], [0, 0, 0.006], 0.4);
        h.mat(PLATE).rev([s * 0.088, 0.16, 0.005], [s * 0.112, 0.16, 0.005], [[0, 0.035], [0.012, 0.032], [0.02, 0.02], [0.02, 0]], 20);
      }
      mark(h, [0, 0.247, -0.0905], [0, 0.42, -1], 0.017);
      /* crest over the head */
      for (let i = 0; i < 7; i++) {
        const t = -0.75 + i * 0.36;
        h.mat(i % 2 ? RUB : PLATE).block([0, 0.198 + Math.cos(t) * 0.101, 0.002 + Math.sin(t) * 0.101], [0.012, 0, 0], [0, Math.sin(t) * -0.018, Math.cos(t) * 0.018], [0, Math.cos(t) * 0.007, Math.sin(t) * 0.007], 0.3);
      }
    });
    [-1, 1].map((s) => (C.face ? glow(head, new THREE.BoxGeometry(0.03, 0.0045, 0.004), s * 0.034, 0.169, -0.1275, HOT).rotation.set(0, s * -0.36, s * 0.24) : glow(head, new THREE.SphereGeometry(0.0085, 12, 8), s * 0.036, 0.174, -0.1065, HOT)));
    for (const [n, s] of [['R', 1], ['L', -1]]) {
      const up = part('ua' + n, tor, [s * 0.215, 0.465, 0.004], (h) => {
        h.mat(RUB).ball([0, 0, 0], 0.062, 20);
        h.mat(PLATE).rev([s * -0.02, 0.055, 0], [s * 0.075, -0.05, 0], [[0, 0.03], [0.02, 0.066], [0.06, 0.083], [0.1, 0.08], [0.105, 0.07]], 24, { smooth: true });
        h.mat(EDGE).rev([s * 0.05, -0.022, 0], [s * 0.075, -0.05, 0], [[0, 0.08], [0.004, 0.085], [0.012, 0.084], [0.014, 0.076]], 24);
        h.mat(SUIT).tube([[0, -0.03, 0], [s * 0.006, -0.1, 0], [s * 0.004, -0.18, 0], [0, -0.27, 0]], (q) => 0.05 + 0.012 * Math.sin(Math.min(1, q / 0.24) * Math.PI), 20);
        h.mat(PLATE).block([s * 0.052, -0.155, 0], [0.011, 0, 0], [0, 0.062, 0], [0, 0, 0.034], 0.36);
      });
      const lo = part('fa' + n, up, [0, -0.29, 0], (h) => {
        h.mat(EDGE).cyl([-0.052, 0, 0], [0.052, 0, 0], 0.034, 18);
        h.mat(SUIT).tube([[0, -0.01, 0], [0, -0.09, 0], [0, -0.18, 0], [0, -0.255, 0]], (q) => 0.045 + 0.011 * Math.sin(Math.min(1, q / 0.15) * 2.2) - q * 0.045, 20);
        h.mat(PLATE).rev([0, -0.045, 0], [0, -0.225, 0], [[0, 0.05], [0.006, 0.0615], [0.09, 0.06], [0.17, 0.049], [0.18, 0.042]], 22);
        for (let i = 0; i < 4; i++) h.mat(i % 2 ? RUB : EDGE).block([s * 0.055, -0.08 - i * 0.034, 0], [0.007, 0, 0], [0, 0.011, 0], [0, 0, 0.026], 0.3);
        /* the hand: a fist */
        h.mat(RUB).block([0, -0.292, -0.004], [0.026, 0, 0], [0, 0.037, 0], [0, 0, 0.042], 0.4);
        for (let i = 0; i < 4; i++) h.mat(PLATE).block([s * -0.002, -0.334 + 0.004 * Math.abs(i - 1.4), -0.035 + i * 0.0215], [0.027, 0, 0], [0, 0.014, 0], [0, 0, 0.0095], 0.42);
        h.mat(PLATE).block([s * -0.022, -0.31, -0.044], [0.013, 0, 0], [0, 0.028, 0], [0, 0, 0.012], 0.42);
      });
      glow(lo, new THREE.BoxGeometry(0.004, 0.12, 0.005), s * 0.0605, -0.14, -0.018, CORE);
      const th = part('th' + n, pel, [s * 0.092, -0.09, 0], (h) => {
        h.mat(RUB).ball([0, 0, 0], 0.078, 20);
        h.mat(SUIT).tube([[0, 0, 0], [s * 0.004, -0.13, -0.006], [s * 0.002, -0.28, -0.004], [0, -0.42, 0]], (q) => 0.093 - q * 0.082 + 0.01 * Math.sin(Math.min(1, q / 0.3) * Math.PI), 24);
        h.mat(PLATE).block([s * 0.012, -0.19, -0.083], [0.05, 0, 0.006], [0, 0.115, 0.008], [0, 0, 0.013], 0.38);
        h.mat(PLATE).block([s * 0.083, -0.17, 0], [0.012, 0, 0], [0, 0.1, 0], [0, 0, 0.045], 0.36);
      });
      const sh = part('sh' + n, th, [0, -0.44, 0], (h) => {
        h.mat(EDGE).cyl([-0.06, 0, 0.004], [0.06, 0, 0.004], 0.043, 20);
        h.mat(PLATE).block([0, 0.006, -0.055], [0.04, 0, 0], [0, 0.048, -0.004], [0, 0, 0.014], 0.42);
        h.mat(SUIT).tube([[0, -0.01, 0], [0, -0.12, 0.012], [0, -0.25, 0.008], [0, -0.38, 0]], (q) => 0.058 + 0.014 * Math.sin(Math.min(1, q / 0.24) * Math.PI) - q * 0.05, 22);
        h.mat(PLATE).rev([0, -0.13, 0.006], [0, -0.385, 0], [[0, 0.055], [0.008, 0.074], [0.1, 0.068], [0.24, 0.05], [0.25, 0.044]], 22);
        /* boot */
        h.mat(RUB).block([0, -0.442, -0.052], [0.042, 0, 0], [0, 0.013, 0], [0, 0, 0.135], 0.3);
        h.mat(PLATE).block([0, -0.41, -0.05], [0.04, 0, 0], [0, 0.026, 0.004], [0, -0.012, 0.115], 0.42);
        h.mat(EDGE).block([0, -0.42, -0.165], [0.036, 0, 0], [0, 0.017, 0], [0, 0, 0.016], 0.42);
      });
      glow(sh, new THREE.BoxGeometry(0.005, 0.15, 0.004), 0, -0.24, -0.0655, CORE);
    }
    g.visible = false;
    G.scene.add(g);
    return { g, M, HOT, CORE, now: {} };
  };
  /* what every limb does: [x, y, z] turns. Poses are mixed, never switched */
  const POSE = {
    hover: { tor: [-0.04, 0, 0], head: [0.02, 0, 0], uaR: [0.1, 0, 0.3], uaL: [0.1, 0, -0.3], faR: [0.42, 0, 0], faL: [0.42, 0, 0], thR: [0.12, 0, 0.07], thL: [0.34, 0, -0.07], shR: [-0.3, 0, 0], shL: [-0.8, 0, 0] },
    fly: { tor: [0.1, 0, 0], head: [0.95, 0, 0], uaR: [2.95, 0, 0.1], uaL: [-0.12, 0, -0.16], faR: [0.08, 0, 0], faL: [0.3, 0, 0], thR: [-0.1, 0, 0.04], thL: [-0.02, 0, -0.04], shR: [-0.12, 0, 0], shL: [-0.36, 0, 0] },
    punch: { tor: [-0.1, 0.55, 0], head: [0, -0.4, 0], uaR: [1.62, 0, 0.05], uaL: [-0.6, 0, -0.4], faR: [0.05, 0, 0], faL: [1.7, 0, 0], thR: [-0.35, 0, 0.1], thL: [0.6, 0, -0.1], shR: [-0.3, 0, 0], shL: [-0.7, 0, 0] },
    jab: { tor: [-0.1, -0.55, 0], head: [0, 0.4, 0], uaL: [1.62, 0, -0.05], uaR: [-0.6, 0, 0.4], faL: [0.05, 0, 0], faR: [1.7, 0, 0], thR: [0.6, 0, 0.1], thL: [-0.35, 0, -0.1], shR: [-0.7, 0, 0], shL: [-0.3, 0, 0] },
    kick: { tor: [0.42, 0.25, 0], head: [-0.4, -0.2, 0], uaR: [-0.4, 0, 0.7], uaL: [0.7, 0, -0.8], faR: [1.2, 0, 0], faL: [1.3, 0, 0], thR: [1.72, 0, 0.05], thL: [-0.3, 0, -0.1], shR: [-0.06, 0, 0], shL: [-0.7, 0, 0] },
    wind: { tor: [0.05, -0.75, 0], head: [0, 0.62, 0], uaR: [-1.0, 0, 0.55], uaL: [1.1, 0, -0.25], faR: [2.05, 0, 0], faL: [0.9, 0, 0], thR: [0.1, 0, 0.14], thL: [0.5, 0, -0.1], shR: [-0.7, 0, 0], shL: [-0.8, 0, 0] },
    choke: { tor: [-0.06, 0.32, 0], head: [-0.05, -0.32, 0], uaR: [1.6, 0, 0.02], uaL: [-0.15, 0, -0.45], faR: [0.02, 0, 0], faL: [0.9, 0, 0], thR: [0.05, 0, 0.1], thL: [0.35, 0, -0.1], shR: [-0.25, 0, 0], shL: [-0.75, 0, 0] },
    held: { tor: [0.06, 0, 0], head: [0.42, 0, 0], uaR: [1.9, 0, -0.35], uaL: [1.9, 0, 0.35], faR: [1.55, 0, 0], faL: [1.55, 0, 0], thR: [0.35, 0, 0.12], thL: [0.05, 0, -0.12], shR: [-0.9, 0, 0], shL: [-0.5, 0, 0] },
    slam: { tor: [-0.25, 0, 0], head: [-0.3, 0, 0], uaR: [2.6, 0, 0.35], uaL: [2.6, 0, -0.35], faR: [0.7, 0, 0], faL: [0.7, 0, 0], thR: [0.7, 0, 0.12], thL: [0.2, 0, -0.12], shR: [-1.3, 0, 0], shL: [-1.0, 0, 0] },
    gather: { tor: [0.22, 0, 0], head: [0.35, 0, 0], uaR: [0.35, 0, 1.25], uaL: [0.35, 0, -1.25], faR: [0.35, 0, 0], faL: [0.35, 0, 0], thR: [-0.12, 0, 0.1], thL: [0.1, 0, -0.1], shR: [-0.25, 0, 0], shL: [-0.5, 0, 0] },
    throw: { tor: [-0.05, -0.2, 0], head: [0, 0.1, 0], uaR: [1.5, 0, 0.15], uaL: [1.5, 0, -0.15], faR: [0.15, 0, 0], faL: [0.15, 0, 0], thR: [0.1, 0, 0.1], thL: [0.4, 0, -0.1], shR: [-0.4, 0, 0], shL: [-0.7, 0, 0] },
    limp: { tor: [-0.3, 0, 0.2], head: [-0.5, 0.3, 0], uaR: [1.1, 0, 0.8], uaL: [0.9, 0, -0.9], faR: [0.6, 0, 0], faL: [0.8, 0, 0], thR: [0.5, 0, 0.2], thL: [0.2, 0, -0.25], shR: [-0.7, 0, 0], shL: [-0.9, 0, 0] },
  };
  const NOW = {};
  const pose = (P, dt, k = 9, NW = NOW, ML = M) => Mv.pose(P, dt, k, NW, ML); /* act.js */

  /* ================= the cape =================
     real cloth: a net of points held apart by threads, blown by the air that he flies through, kept out of his back and legs.
     It is worked out in a room that travels with him, so that nothing is lost far away from the middle of the map */
  const capeMake = (o = {}) => {
    const U = 11,
      V = 20,
      n = U * V,
      LN = o.len || 1.34,
      P = new Float64Array(n * 3),
      O = new Float64Array(n * 3),
      L = [];
    const geo = new THREE.BufferGeometry(),
      pa = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
      na = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
      uv = new Float32Array(n * 2),
      I = [];
    pa.setUsage(THREE.DynamicDrawUsage);
    na.setUsage(THREE.DynamicDrawUsage);
    const rest = (i, j, out) => {
      /* narrow at the shoulders, wide below; the hem is torn: every strip has its own length */
      const u = i / (U - 1) - 0.5,
        v = j / (V - 1),
        l = LN * (1 - 0.1 * v * v * (0.5 + 0.5 * Math.sin(i * 4.7 + 1.3) * Math.cos(i * 2.1)));
      return out.set(u * (0.36 + 0.62 * Math.pow(v, 0.8)), -v * l, 0);
    };
    const id = (i, j) => j * U + i;
    for (let j = 0; j < V; j++)
      for (let i = 0; i < U; i++) {
        uv[id(i, j) * 2] = i / (U - 1);
        uv[id(i, j) * 2 + 1] = j / (V - 1);
        const add = (i2, j2, k) => {
          if (i2 < 0 || i2 >= U || j2 >= V) return;
          rest(i, j, a);
          rest(i2, j2, b);
          L.push([id(i, j), id(i2, j2), a.distanceTo(b), k]);
        };
        add(i + 1, j, 1);
        add(i, j + 1, 1);
        add(i + 1, j + 1, 0.5);
        add(i - 1, j + 1, 0.5);
        add(i + 2, j, 0.12);
        add(i, j + 2, 0.12);
        if (i < U - 1 && j < V - 1) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
      }
    geo.setAttribute('position', pa);
    geo.setAttribute('normal', na);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(I);
    const mt = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, side: THREE.DoubleSide, color: 0xffffff });
    mt.onBeforeCompile = (s) => {
      s.vertexShader = 'varying vec2 vCu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu=uv;');
      /* dark outside, the yellow of the dummies inside, a border in both; the weave catches the light, the hem is worn */
      s.fragmentShader =
        'varying vec2 vCu;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
{vec2 q=vCu*vec2(150.,260.);float we=.5+.5*sin(q.x*6.283)*sin(q.y*6.283);float e=min(vCu.x,1.-vCu.x);float bd=smoothstep(.052,.045,e)*step(.018,e);float hem=smoothstep(.9,1.,vCu.y+.03*sin(vCu.x*61.)+.02*sin(vCu.x*143.));
vec3 ou=vec3(.021,.023,.028),nn=vec3(.40,.235,.02);vec3 k=gl_FrontFacing?mix(ou,vec3(.50,.32,.03),bd*.9):mix(nn,vec3(.02),bd*.8);
float ha=step(.5,fract((vCu.x*5.2+vCu.y*7.)*1.));k=mix(k,mix(vec3(.018),vec3(.46,.30,.025),ha),gl_FrontFacing?smoothstep(.868,.872,vCu.y)*smoothstep(.958,.954,vCu.y):0.);
diffuseColor.rgb=k*(.72+.5*we)*mix(1.,.45,hem);}`,
          )
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gl_FrontFacing?.78:.6;');
    };
    const m = new THREE.Mesh(geo, mt);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.fz = 1;
    m.visible = false;
    G.scene.add(m);
    const w = V3(),
      p = V3(),
      v0 = V3(),
      ac = V3(),
      A = Array.from({ length: U }, () => V3()),
      BL = [['tor', 0, 0.36, 0.02, 0.185], ['tor', 0, 0.16, 0, 0.165], ['pel', 0, 0, 0, 0.18], ['thR', 0, -0.14, 0, 0.115], ['thR', 0, -0.32, 0, 0.1], ['thL', 0, -0.14, 0, 0.115], ['thL', 0, -0.32, 0, 0.1], ['shR', 0, -0.12, 0, 0.09], ['shR', 0, -0.32, 0, 0.08], ['shL', 0, -0.12, 0, 0.09], ['shL', 0, -0.32, 0, 0.08]],
      BP = BL.map(() => V3());
    /* the threads and the balls of his body as plain rows of numbers: the same cloth for a quarter of the time (24.48) */
    const nl = L.length,
      LA = new Int32Array(nl),
      LB = new Int32Array(nl),
      L0 = new Float64Array(nl),
      LK = new Float64Array(nl),
      QB = new Float64Array(BL.length * 4);
    {
      let q = 0;
      for (const [i, j, l0, kk] of L) {
        LA[q] = i * 3;
        LB[q] = j * 3;
        L0[q] = l0;
        LK[q++] = kk;
      }
    }
    const pull = () => {
      const U3 = U * 3;
      for (let q = 0; q < nl; q++) {
        const x = LA[q],
          y = LB[q],
          ia = x < U3 ? 0 : 1,
          ib = y < U3 ? 0 : 1;
        if (ia + ib === 0) continue;
        const dx = P[y] - P[x],
          dy = P[y + 1] - P[x + 1],
          dz = P[y + 2] - P[x + 2],
          l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
          e = (((l - L0[q]) / l) * LK[q]) / (ia + ib);
        if (ia) {
          P[x] += dx * e;
          P[x + 1] += dy * e;
          P[x + 2] += dz * e;
        }
        if (ib) {
          P[y] -= dx * e;
          P[y + 1] -= dy * e;
          P[y + 2] -= dz * e;
        }
      }
    };
    const keepOut = () => {
      const m3 = n * 3,
        e4 = QB.length;
      for (let k = U * 3; k < m3; k += 3) {
        let x = P[k],
          y = P[k + 1],
          z = P[k + 2],
          hit = 0;
        for (let s = 0; s < e4; s += 4) {
          const dx = x - QB[s],
            dy = y - QB[s + 1],
            dz = z - QB[s + 2],
            R = QB[s + 3],
            d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= R * R || d2 < 1e-9) continue;
          const e = R / Math.sqrt(d2);
          x = QB[s] + dx * e;
          y = QB[s + 1] + dy * e;
          z = QB[s + 2] + dz * e;
          hit = 1;
        }
        if (hit) (P[k] = x), (P[k + 1] = y), (P[k + 2] = z);
      }
    };
    const C = { m };
    const anchors = () => {
      M.tor.updateWorldMatrix(true, true);
      for (let i = 0; i < U; i++) {
        const u = i / (U - 1) - 0.5;
        A[i].set(u * 0.4, 0.505 - Math.abs(u) * 0.05, 0.12 + 0.045 * Math.cos(u * 3)).applyMatrix4(M.tor.matrixWorld).sub(S.pos);
      }
      BL.forEach(([k, x, y, z, R], i) => {
        BP[i].set(x, y, z).applyMatrix4(M[k].matrixWorld).sub(S.pos).toArray(QB, i * 4);
        QB[i * 4 + 3] = R;
      });
    };
    C.reset = () => {
      anchors();
      for (let j = 0; j < V; j++)
        for (let i = 0; i < U; i++) {
          rest(i, j, a);
          const k = id(i, j) * 3;
          b.copy(A[i]).addScaledVector(S.R, a.x * 0.4);
          P[k] = O[k] = b.x + 0;
          P[k + 1] = O[k + 1] = b.y + a.y;
          P[k + 2] = O[k + 2] = b.z;
        }
      v0.copy(Hr.v);
    };
    C.step = (dt) => {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.05);
      anchors();
      const N = Math.max(1, Math.min(3, Math.ceil(dt * 120))),
        h = dt / N;
      /* the air that comes towards him, no more than cloth can stand; and the jerk when he takes off or stops */
      w.copy(Hr.v).multiplyScalar(-1);
      w.x += -3 + (Fx.wx || 0) * 0.3;
      w.z += -2 + (Fx.wz || 0) * 0.3;
      const l = w.length(),
        k0 = l > 1 ? (Math.min(l, 24) + 9 * Math.log(1 + Math.max(0, l - 24) / 40)) / l : 1;
      w.multiplyScalar(k0);
      By.lee(w, M);
      const wl = w.length();
      ac.copy(v0).sub(Hr.v).multiplyScalar(1 / dt);
      if (ac.length() > 60) ac.setLength(60);
      v0.copy(Hr.v);
      for (let q = 0; q < N; q++) {
        const T = G.t + q * h,
          dr = Math.exp(-h * 1.6);
        for (let j = 1; j < V; j++)
          for (let i = 0; i < U; i++) {
            const k = id(i, j) * 3,
              t = j / V;
            /* waves run down the cloth, quicker the quicker the air is */
            const f = Math.sin(T * (5 + wl * 0.75) - j * 0.72 + Math.sin(i * 0.9 + T * 2.3)) * (0.18 + 0.32 * t),
              g2 = Math.sin(T * (3.1 + wl * 0.4) + i * 1.1 - j * 0.4) * 0.22;
            const nx = na.array[k],
              ny = na.array[k + 1],
              nz = na.array[k + 2],
              vx = (P[k] - O[k]) / h,
              vy = (P[k + 1] - O[k + 1]) / h,
              vz = (P[k + 2] - O[k + 2]) / h;
            const rx = w.x - vx,
              ry = w.y - vy,
              rz = w.z - vz,
              dn = rx * nx + ry * ny + rz * nz + wl * (f + g2 * 0.6);
            const e = 4.2 * dn,
              tg = 0.9;
            const X = P[k],
              Y = P[k + 1],
              Z = P[k + 2];
            P[k] += (P[k] - O[k]) * dr + (nx * e + rx * tg + ac.x * 0.35) * h * h;
            P[k + 1] += (P[k + 1] - O[k + 1]) * dr + (ny * e + ry * tg - 9.81 + ac.y * 0.35) * h * h;
            P[k + 2] += (P[k + 2] - O[k + 2]) * dr + (nz * e + rz * tg + ac.z * 0.35) * h * h;
            O[k] = X;
            O[k + 1] = Y;
            O[k + 2] = Z;
          }
        for (let i = 0; i < U; i++) {
          const k = i * 3;
          P[k] = O[k] = A[i].x;
          P[k + 1] = O[k + 1] = A[i].y;
          P[k + 2] = O[k + 2] = A[i].z;
        }
        for (let it = 0; it < 6; it++) {
          pull();
          if (it % 3 === 2) keepOut(), By.back(P, O, U * 3, n * 3, M, S.pos, 1);
        }
        /* a thread that has run wild is laid back instead of tearing the picture */
        if (!isFinite(P[(n - 1) * 3]) || Math.abs(P[(n - 1) * 3]) > 6) return C.reset();
      }
      const NA = na.array;
      NA.fill(0);
      for (let t = 0; t < I.length; t += 3) {
        const x = I[t] * 3,
          y = I[t + 1] * 3,
          z = I[t + 2] * 3,
          ax = P[y] - P[x],
          ay = P[y + 1] - P[x + 1],
          az = P[y + 2] - P[x + 2],
          bx = P[z] - P[x],
          by = P[z + 1] - P[x + 1],
          bz = P[z + 2] - P[x + 2],
          X = ay * bz - az * by,
          Y = az * bx - ax * bz,
          Z = ax * by - ay * bx;
        NA[x] += X;
        NA[x + 1] += Y;
        NA[x + 2] += Z;
        NA[y] += X;
        NA[y + 1] += Y;
        NA[y + 2] += Z;
        NA[z] += X;
        NA[z + 1] += Y;
        NA[z + 2] += Z;
      }
      for (let i = 0; i < n * 3; i += 3) {
        const l = Math.sqrt(NA[i] * NA[i] + NA[i + 1] * NA[i + 1] + NA[i + 2] * NA[i + 2]) || 1;
        NA[i] /= l;
        NA[i + 1] /= l;
        NA[i + 2] /= l;
      }
      pa.array.set(P);
      pa.needsUpdate = na.needsUpdate = true;
      void p;
    };
    C.set = () => m.position.copy(S.pos);
    C.P = P;
    return C;
  };

  /* ================= light and heat ================= */
  let beams, ball, ring, core, dome, domes, domeMake, beamMake, ballMake;
  /* Blue, Red, and what the two become: 0, 1, 2 */
  const pow = [];
  const glow = (i, p, r) => {
    const m = pow[i];
    m.visible = true;
    m.position.copy(p);
    m.scale.setScalar(Math.max(0.05, r));
  };
  const fxMake = () => {
    const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
    /* a beam: a tube one looks through, hot in the middle, thin air glowing round it */
    const bg = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
    const bm = new THREE.ShaderMaterial(
      add({
        uniforms: { uT: G.u.uT, uP: { value: 1 }, uL: { value: 100 }, uK: { value: 0 } },
        side: THREE.FrontSide,
        /* far away it stays a few points wide on the screen: a line of light, not a hair that vanishes */
        vertexShader: 'varying vec3 vN,vV,vA;varying float vZ;void main(){vA=normalize(modelMatrix[2].xyz);float r=length(modelMatrix[0].xyz),k=max(1.,distance(cameraPosition,(modelMatrix*vec4(0.,0.,position.z,1.)).xyz)*.0027/r);vec4 p=modelMatrix*vec4(position.xy*k,position.z,1.);vN=normalize(mat3(modelMatrix)*vec3(position.x,position.y,0.));vV=normalize(cameraPosition-p.xyz);vZ=position.z;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: 'uniform float uT,uP,uL,uK;varying vec3 vN,vV,vA;varying float vZ;void main(){vec3 n=normalize(vN),v=normalize(vV),x=normalize(vA);/* one looks along the beam from behind him: only the part of the view across it counts, or its hot middle is never seen */v-=x*dot(v,x);float f=abs(dot(n,v/max(length(v),1e-4)));float c=pow(f,4.),h=pow(f,1.4);float w=.86+.14*sin(vZ*uL*1.7+uT*95.)*sin(vZ*uL*.61+uT*61.);gl_FragColor=vec4(mix(vec3(46.,20.,9.)*c+vec3(11.,1.1,.12)*h*.5,vec3(34.,30.,46.)*c+vec3(3.4,.5,11.)*h*.5,uK)*w*uP,1.);}',
      }),
    );
    beamMake = (k) => {
      const m = new THREE.Mesh(bg, bm.clone());
      m.material.uniforms.uT = G.u.uT;
      m.material.uniforms.uK.value = k;
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 6;
      m.userData.fz = 1;
      G.scene.add(m);
      return m;
    };
    beams = [beamMake(0), beamMake(0)];
    /* a ball of light that he throws */
    const sm = new THREE.ShaderMaterial(
      add({
        uniforms: { uT: G.u.uT, uP: { value: 1 }, uK: { value: 0 } },
        vertexShader: 'varying vec3 vN,vV,vO;void main(){vec4 p=modelMatrix*vec4(position,1.);vO=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: 'uniform float uT,uP,uK;varying vec3 vN,vV,vO;float h(vec3 p){return sin(p.x*7.+uT*9.)*sin(p.y*8.-uT*7.)*sin(p.z*7.+uT*11.);}void main(){float f=max(dot(normalize(vN),normalize(vV)),0.);float t=abs(h(vO)+.5*h(vO*2.1));float l=smoothstep(.16,.0,t);vec3 q=vec3(3.,14.,26.)*pow(f,5.)+vec3(4.,16.,30.)*l*pow(f,.7)+vec3(.3,1.6,3.4)*pow(1.-f,1.4)*smoothstep(0.,.25,f);gl_FragColor=vec4(mix(q,q.grb*vec3(1.1,.35,1.)+q.b*vec3(.5,.03,.35),uK)*uP,1.);}',
      }),
    );
    ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), sm);
    ballMake = (k) => {
      const m = new THREE.Mesh(ball.geometry, sm.clone());
      m.material.uniforms.uT = G.u.uT;
      m.material.uniforms.uK.value = k;
      m.visible = m.frustumCulled = false;
      m.renderOrder = 6;
      m.userData.fz = 1;
      G.scene.add(m);
      return m;
    };
    for (const [c1, c2, dir, dk] of [
      [V3(0.12, 1.5, 13), V3(0.8, 6, 24), -1, 0.78],
      [V3(14, 0.45, 0.2), V3(26, 3.6, 1.6), 1, 0.6],
      [V3(4.6, 0.55, 12), V3(24, 15, 34), 1, 0.86],
    ]) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 56, 36),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
          uniforms: { uT: G.u.uT, uA: { value: c1 }, uB: { value: c2 }, uS: { value: dir }, uD: { value: dk } },
          vertexShader: 'varying vec3 vN,vV,vO;void main(){vec4 p=modelMatrix*vec4(position,1.);vO=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
          fragmentShader: `uniform float uT,uS,uD;uniform vec3 uA,uB;varying vec3 vN,vV,vO;
float h(vec3 p){return fract(sin(dot(p,vec3(12.7,78.2,37.7)))*43758.5);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
void main(){vec3 N=normalize(vN),V=normalize(vV);float f=max(dot(N,V),0.);
 /* seen as a disc: r from its middle to its rim, threads that wind inwards or outwards */
 float r=sqrt(max(1.-f*f,0.));vec3 x=normalize(cross(V,vec3(.13,1.,.07))),y=cross(x,V);float an=atan(dot(N,y),dot(N,x));
 float tw=an+uS*(uT*5.)-uS*2.6*log(max(r,.06));vec3 q=vec3(cos(tw)*2.6,sin(tw)*2.6,r*5.-uS*uT*4.);float w=n(q)*.6+n(q*2.3+7.)*.4;float th=smoothstep(.09,.0,abs(w-.5))*smoothstep(0.,.35,r);
 /* veins on its skin */float v=n(vO*4.+vec3(0.,uT*1.4,uT))*.6+n(vO*9.-uT*2.2)*.4;float ve=smoothstep(.05,.0,abs(v-.5));
 float co=exp(-r*r*(uD>.8?26.:17.)),rim=pow(r,7.)*smoothstep(1.,.965,r);
 vec3 c=uA*(rim*2.3+th*.8+ve*.7*r+.05)+uB*(co*1.5+th*co*2.+ve*.22);
 float a=clamp(uD*smoothstep(1.,.8,r)+co,0.,1.);gl_FragColor=vec4(c*smoothstep(1.,.985,r),a);}`,
        }),
      );
      m.visible = m.frustumCulled = false;
      m.renderOrder = 7;
      m.userData.fz = 1;
      G.scene.add(m);
      pow.push(m);
    }
    /* a wave of pressure: only its rim can be seen, where the light goes through most of it */
    const rm = new THREE.ShaderMaterial(
      add({
        uniforms: { uP: { value: 1 }, uC: { value: V3(1, 1, 1) } },
        side: THREE.DoubleSide,
        vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: 'uniform float uP;uniform vec3 uC;varying vec3 vN,vV;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC*(pow(f,5.)*1.6+pow(f,18.)*3.)*uP,1.);}',
      }),
    );
    ring = [0, 1, 2, 3, 4, 5, 6].map(() => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28), rm.clone());
      m.userData.w = null;
      return m;
    });
    /* the point: a hole without light, a thin burning rim, and what falls into it as a disc that turns */
    const cu = { uT: G.u.uT, uP: { value: 1 } };
    core = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: cu,
        vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float uT,uP;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){float r=length(vP),a=atan(vP.y,vP.x);if(r>4.4)discard;float hole=smoothstep(1.03,.97,r);
 float rim=exp(-pow((r-1.07)*17.,2.))*3.2+exp(-max(r-1.,0.)*5.5)*step(1.,r)*.55;
 float sw=a*2.+log(max(r,.2))*5.5+uT*7.;vec2 q=vec2(cos(sw),sin(sw))*1.7+vec2(r*1.6-uT*2.6,r*.7);float d=n(q*1.4)*.6+n(q*3.4)*.4;float disc=smoothstep(.42,.82,d)*smoothstep(4.3,1.5,r)*smoothstep(1.,1.25,r);
 vec3 c=vec3(9.,6.6,3.6)*rim+mix(vec3(7.,2.6,.5),vec3(9.,7.,4.4),smoothstep(2.6,1.1,r))*disc*.55;gl_FragColor=vec4(c*uP,clamp(hole+disc*.3,0.,1.));}`,
      }),
    );
    core.userData.u = cu;
    /* the shell of a space of one's own. From inside it is all there is: the city behind it is gone. From outside a dark drop with a burning rim.
       uK 0: Zero's: endless night, a ring of light round everything, stars that stream away. 1: the other's: a red sky that is being cut to pieces.
       uCr: up to six places where it has been struck, xyz where, w how badly; uBk: how much of it is left to break */
    const N3 = `float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.3+7.)*.14+n(p*8.9+1.)*.06;}`;
    domeMake = (tint) => {
      const du = { uT: G.u.uT, uP: { value: 1 }, uK: { value: tint }, uIn: { value: 1 }, uSw: { value: 0 }, uSp: { value: V3(1, 0, 0) }, uSo: { value: 0 }, uCr: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 1, 0, 0)) } };
      /* it covers the sky behind it as well: otherwise the sea and the thin high cloud are still added to it afterwards */
      const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1, 64, 40),
        new THREE.ShaderMaterial({
          ...blend,
          side: THREE.DoubleSide,
          uniforms: du,
          defines: { K: tint },
          vertexShader: 'varying vec3 vO,vV,vN,vW;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;vO=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
          fragmentShader: `uniform float uT,uP,uSw,uSo;uniform vec3 uSp;uniform vec4 uCr[6];varying vec3 vO,vV,vN,vW;${N3}
vec3 cr(vec3 q){vec3 o=vec3(0.);for(int i=0;i<6;i++){float w=uCr[i].w;if(w<=0.)continue;float a=acos(clamp(dot(q,uCr[i].xyz),-1.,1.)),R=.16+.5*w;if(a>R)continue;
 /* broken glass: the edges between cells, thinner and rarer outwards */
 vec3 p=q*(22.+14.*fract(float(i)*.37)),c=floor(p);float d1=9.,d2=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=c+vec3(x,y,z),r=g+vec3(h(g),h(g+17.),h(g+41.))-p;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 float e=smoothstep(.055,.0,sqrt(d2)-sqrt(d1))*smoothstep(R,R*.3,a);o+=vec3(e,exp(-a*a*90.)*w,0.);}return o;}
void main(){vec3 q=normalize(vO),V=normalize(vV);
 /* two spaces in one place: only one side of the sky is this one's, with a torn, burning seam (uSp, uSo: the plane; boss.js moves it) */
 float se=0.;if(uSw>0.){float s=dot(vW,uSp)-uSo+(fb(q*7.+vec3(0.,uT*1.6,0.))-.5)*74.;if(s<0.)discard;se=exp(-s*.55)*1.6+exp(-s*.11)*.2;}
 float c=abs(dot(normalize(vN),V)),r=pow(1.-c,3.);vec3 ck=cr(q),col;float al;
 if(gl_FrontFacing){/* from outside */
  float b=fb(q*4.+uT*.15),t=smoothstep(.05,.0,abs(b-.5));
#if K==0
  col=vec3(.004,.006,.016)+vec3(.35,.7,1.9)*t*.8+vec3(1.2,1.9,4.2)*r;
#else
  col=vec3(.014,.002,.003)+vec3(2.2,.12,.1)*t*.8+vec3(4.2,.3,.25)*r;
#endif
  al=.97;}
 else{al=1.;
#if K==0
  /* a ring of light lies round everything, tilted; it streams */
  vec3 ax=normalize(vec3(.34,.9,.27));float hgt=dot(q,ax);vec3 u=normalize(cross(ax,vec3(0.,0.,1.))),v=cross(ax,u);float an=atan(dot(q,v),dot(q,u));
  float fl=n(vec3(cos(an)*5.,sin(an)*5.,hgt*34.+uT*.4))*.6+n(vec3(cos(an+uT*.11)*13.,sin(an+uT*.11)*13.,hgt*60.))*.4;
  float band=exp(-pow(abs(hgt)*(15.+9.*fl),1.35)),core=exp(-pow(hgt*85.,2.));
  col=vec3(.5,.85,2.1)*band*(.35+1.1*fl)+vec3(3.4,3.8,4.6)*core*(.6+.6*fl)+vec3(.18,.10,.45)*exp(-abs(hgt)*4.2)*.7;
  /* far clouds of violet and blue */
  float neb=fb(q*2.3+vec3(0.,uT*.012,0.));col+=mix(vec3(.02,.05,.17),vec3(.16,.035,.22),fb(q*3.7+9.))*smoothstep(.42,.78,neb)*1.1;
  /* stars, and some that stream away from the point he looks at */
  vec3 g=q*90.,ic=floor(g);float st=h(ic);vec3 f=fract(g)-.5;col+=step(.985,st)*smoothstep(.22,.0,length(f))*vec3(1.6,1.9,2.6)*(.5+.5*sin(uT*3.+st*900.));
  float ra=acos(clamp(q.y,-1.,1.)),aa=atan(q.z,q.x),ln=floor(aa*38.),hh=h(vec3(ln,3.,1.)),sp=fract(hh*7.+uT*(.25+.5*hh)-ra*.7);col+=step(.62,hh)*smoothstep(.4,.0,abs(fract(aa*38.)-.5))*pow(sp,9.)*vec3(.7,1.1,2.2)*1.6*smoothstep(0.,.5,ra);
  /* a sun without light, straight ahead of the gate */
  vec3 hd=normalize(vec3(-.45,.42,-.8));float hr=acos(clamp(dot(q,hd),-1.,1.));float ho=smoothstep(.236,.226,hr);col*=1.-ho;col+=vec3(2.8,3.2,4.4)*exp(-pow((hr-.24)*85.,2.))+vec3(.4,.6,1.5)*exp(-max(hr-.24,0.)*11.)*step(.235,hr)*.6;
#else
  /* heavy red cloud, turning */
  float cs=cos(uT*.05),sn=sin(uT*.05);vec3 w=vec3(cs*q.x-sn*q.z,q.y*1.8,sn*q.x+cs*q.z);float k=fb(w*2.6+fb(w*3.1+uT*.05)*1.6);
  col=mix(vec3(.012,.001,.002),vec3(.62,.035,.02),smoothstep(.35,.75,k))+vec3(2.4,.42,.09)*pow(smoothstep(.56,.8,k),2.)*.8;
  col*=.45+.8*smoothstep(-.1,.7,q.y);
  /* a black sun with a torn edge */
  vec3 hd=normalize(vec3(.35,.62,-.7));float hr=acos(clamp(dot(q,hd),-1.,1.)),ed=.21+.02*n(q*26.+uT*.8);float ho=smoothstep(ed,ed-.012,hr);col*=1.-ho;col+=vec3(5.,.62,.18)*exp(-pow((hr-ed)*48.,2.))+vec3(1.4,.1,.05)*exp(-max(hr-ed,0.)*8.)*step(ed-.01,hr)*.7;
  /* cuts right across the sky, each there for a moment */
  for(int i=0;i<4;i++){float T=uT*(1.1+.23*float(i))+float(i)*.31,id=floor(T),ft=fract(T);vec3 m=normalize(vec3(h(vec3(id,float(i),1.)),h(vec3(id,float(i),2.)),h(vec3(id,float(i),3.)))-.5),e=normalize(cross(m,vec3(.3,.8,.5)));float d=abs(dot(q,m)),l=smoothstep(.95,.2,abs(dot(q,e)));col+=vec3(7.,5.6,5.2)*exp(-d*420.*(1.+ft*4.))*l*pow(1.-ft,3.)*1.3+vec3(2.6,.2,.1)*exp(-d*46.)*l*pow(1.-ft,2.)*.5;}
#endif
 }
#if K==0
 vec3 cc=vec3(2.4,3.,4.4);
#else
 vec3 cc=vec3(5.,2.2,1.4);
#endif
 col+=cc*(ck.x*1.1+ck.y*.16)+vec3(6.,2.3,1.5)*se;
 gl_FragColor=vec4(col*uP,al*clamp(uP,0.,1.));}`,
        }),
      );
      dome.userData.u = du;
      /* its floor: still black water in which its sky stands */
      const fl = new THREE.Mesh(
        new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2),
        new THREE.ShaderMaterial({
          ...blend,
          uniforms: { ...du },
          defines: { K: tint },
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -8,
          vertexShader: 'varying vec3 vW;varying vec2 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;vP=position.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
          fragmentShader: `uniform float uT,uP,uSw,uSo;uniform vec3 uSp;varying vec3 vW;varying vec2 vP;${N3}
void main(){if(uSw>0.&&dot(vW,uSp)-uSo+(n(vec3(vW.xz*.06,uT*1.6))-.5)*50.<0.)discard;float r=length(vP);vec3 V=normalize(cameraPosition-vW);float f=pow(1.-max(V.y,0.),4.);
 /* rings run over it from the middle, small waves */
 float a=n(vec3(vW.xz*.11,uT*.35)),b=n(vec3(vW.xz*.42,uT*.7));float w=sin(r*70.-uT*5.)*exp(-r*2.4)*.5+(a+b*.5-.75);
#if K==0
 vec3 c=vec3(.004,.007,.018)+vec3(.25,.45,1.1)*(f*.9+smoothstep(.12,.0,abs(w))*.16)+vec3(.8,1.3,2.8)*smoothstep(.02,.0,abs(r-.985));float al=.93;
#else
 float vn=smoothstep(.05,.0,abs(n(vec3(vW.xz*.09,uT*.1))-.5));vec3 c=vec3(.02,.001,.002)+vec3(1.1,.07,.03)*(f*.8+smoothstep(.12,.0,abs(w))*.14)+vec3(2.6,.3,.06)*vn*.5+vec3(3.4,.3,.15)*smoothstep(.02,.0,abs(r-.985));float al=.93;
#endif
 gl_FragColor=vec4(c*uP,al*clamp(uP,0.,1.)*smoothstep(1.,.97,r));}`,
        }),
      );
      dome.userData.floor = fl;
      for (const m of [dome, fl]) {
        m.visible = m.frustumCulled = false;
        m.renderOrder = m === fl ? 5 : 6;
        m.userData.fz = 1;
        G.scene.add(m);
      }
      return dome;
    };
    /* the light in there: factors for the sun and for the sky */
    const LA = V3(),
      LB = V3(),
      ONE3 = V3(1, 1, 1);
    Hr.dusk = 1;
    Hr.light = () => {
      Hr.dusk = 1;
      /* the great ball over the town takes the day with it */
      const hv = Hr.hv || (Hr.vc?.dk ? Hr.vc : null);
      if (hv) {
        LA.set(0.1, 0.085, 0.13).lerp(ONE3, 1 - hv.dk);
        LB.set(0.3, 0.28, 0.4).lerp(ONE3, 1 - hv.dk);
        Hr.dusk = 1 - 0.5 * hv.dk;
        return [LA, LB];
      }
      const w = Bo.dm || Hr.dom,
        k = w ? ss(w.R + 3, w.R - 12, G.cam.position.distanceTo(w.p)) * ss(10, 60, w.R) : 0;
      if (k < 0.01) {
        /* while he says the words for his last cut the day goes out, red */
        const A = Bo.live && Bo.a?.k === 'world' && !Bo.a.s ? Bo.a.t / (Bo.a.net ? 7 : 4.2) : 0,
          q = (Hr.dim = Math.max(Math.min(1, A), (Hr.dim || 0) - 0.02));
        if (q < 0.01) return null;
        Hr.dusk = 1 - 0.42 * ss(0, 1, q);
        LA.set(0.3, 0.07, 0.05).lerp(ONE3, 1 - ss(0, 1, q));
        LB.set(0.42, 0.2, 0.2).lerp(ONE3, 1 - ss(0, 1, q));
        return [LA, LB];
      }
      const b = (w === Bo.dm) !== !!Hr.one;
      LA.set(b ? 0.5 : 0.1, b ? 0.07 : 0.15, b ? 0.05 : 0.34).lerp(ONE3, 1 - k);
      LB.set(b ? 0.95 : 0.5, b ? 0.24 : 0.62, b ? 0.21 : 1.35).lerp(ONE3, 1 - k);
      return [LA, LB];
    };
    /* put it there: centre, radius, how bright */
    Hr.space = (m, p, R, u) => {
      const fl = m.userData.floor;
      m.visible = R > 1;
      m.position.copy(p);
      m.scale.setScalar(Math.max(1, R));
      m.userData.u.uP.value = u;
      /* closed, it is a wall for the clouds and the haze as well */
      m.material.depthWrite = u > 0.6 && u < 1.03;
      const g = gnd(p.x, p.z) + 0.09,
        q = R * R - (g - p.y) ** 2;
      fl.visible = m.visible && q > 1;
      if (fl.visible) fl.position.set(p.x, g, p.z), fl.scale.setScalar(Math.sqrt(q));
    };
    domes = [domeMake(0), domeMake(1)];
    dome = domes[0];
    for (const m of [ core, ball, ...ring]) {
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = 6;
      m.userData.fz = 1;
      G.scene.add(m);
    }
  };
  /* a wave that runs out from p to R metres in t seconds */
  const wave = (p, R, t, col = [1, 1, 1], pw = 1) => {
    const m = ring.find((x) => !x.userData.w) || ring[0];
    m.userData.w = { p: p.clone(), R, t, T: 0, pw };
    m.material.uniforms.uC.value.set(...col);
    m.visible = true;
  };

  /* ================= what he does to things ================= */
  const pay = (n) => {
    if (Bo.busy) return void (Hr.who = 0);
    Fj.harm += n;
    /* what the city will not forget, and the chain: every blow within three seconds of the last one counts */
    Hr.sin += n;
    if (n > 0.6) {
      Hr.ch++;
      Hr.chT = 3;
      Hr.chk = 1;
    }
    const g = n * 0.35 * (1 + Math.min(1, Hr.ch / 80));
    Hr.ult = Math.min(100, Hr.ult + g);
    Hr.ult2 = Math.min(100, Hr.ult2 + g * 0.7);
  };
  /* a blow at p that goes the way n: r how far it reaches, k how hard (1: a warhead) */
  const smash = (p, n, r, k) => {
    Du.push(p, r * 1.4, 34 * k, 0.5 * k);
    if (k > 0.8 && p.y < gnd(p.x, p.z) + 40) Hr.street(p.x, p.z);
    const v = c.copy(n).multiplyScalar(210 * k).clone();
    Bd.blast(p, r, 55 * k, n);
    Bd.poke(p, v, Math.min(330, 200 * k), clamp(r * 0.16, 1.6, 6), 1);
    Db.blast(p, r);
    Cars.blast?.(p, r * 0.7, 26 * k);
    const w = Bd.where(p.x + n.x * 2, p.y, p.z + n.z * 2) || Bd.where(p.x, p.y, p.z);
    if (w && k > 0.8 && Fw.can(w.B)) {
      const l = Math.hypot(n.x, n.z) || 1;
      Fw.fell(w.B, p.y, n.x / l, n.z / l, 0.26 * k, 0.9 * k);
      if (w.B.F) Fw.noteHit(w.B.F, n.x / l, n.z / l, 0.045);
    }
    for (const o of [...Br.near(p.x, p.z, r)]) {
      if (Math.hypot(o.cx - p.x, o.cy - p.y, o.cz - p.z) - o.cr > r * 0.6) continue;
      Br.hit(o, p.clone(), Math.min(17, r * 0.6), n.clone().multiplyScalar(80 * k), 2.4 * k);
    }
    St.ram(b.copy(p).addScaledVector(n, -r * 0.2), a.copy(p).addScaledVector(n, r * 0.4), Math.min(7, r * 0.4), v);
    St.blast?.(p, r, 30 * k);
    harm(p, r * 1.3, k);
    if (p.y < gnd(p.x, p.z) + 9) Bl.mark(p, Math.min(18, r * 0.6));
    pay(8 * k);
  };
  /* the black flash: a blow that lands with everything at once. Both have it. The longer he goes on hitting without one, the nearer it is; and after one, for four seconds, the next comes easily.
     p where, n which way, R how far the lightning runs, w: 0 Zero, 1 the other one */
  Hr.dark = (p, n, R, w) => {
    Mv.dark(p, n, R);
    wave(p, R * 1.3, 0.45, [3.2, 0.35, 0.4], 1.6);
    lampOn(p, R * 1.7, 3.4, 0.4, 0.45);
    Fx.emit({ p: p.clone(), s: R * 0.07, type: 4, life: 0.08, a: 0.7, c: [1.6, 0.28, 0.24], drag: 0 });
    for (let i = 0; i < 60; i++) Fx.emit({ p: p.clone(), v: V3(rn() * 150 + n.x * 70, rn() * 130 + n.y * 70, rn() * 150 + n.z * 70), s: 0.05, type: 2, life: 0.3 + Math.random() * 0.5, a: 2, c: i % 3 ? [2.6, 0.2, 0.22] : [1.6, 1.1, 1.1], drag: 2.4, streak: 0.045 });
    /* what stands there, and behind it */
    const q = d.copy(n).normalize().clone();
    for (let i = 0; i < 4; i++) {
      const at = p.clone().addScaledVector(q, i * 17);
      if (!i || solid(at.x, at.y, at.z) || solid(at.x + q.x * 10, at.y, at.z + q.z * 10)) O.push({ k: 'air', t: i * 0.045, r: 24 - i * 2, p: at, n: q, pw: 1.7 - i * 0.18 });
    }
    boomS(1.3, 0.7);
    Snd.play('tear', 1.2, 0.55);
    Snd.play('impact', 1.3, 0.55);
    Bl.shake = Math.max(Bl.shake || 0, 1.7);
    Hl.ev(w ? '「一」打出黑闪' : '零打出黑闪');
  };
  const luck = (k = 1) => {
    if (Hr.dk1) return (Hr.dk1 = 0), 1;
    Hr.bn = (Hr.bn || 0) + 1;
    const q = G.t < (Hr.bz || -9) ? 0.18 : Math.min(0.15, 0.02 + 0.008 * Hr.bn);
    if (Math.random() > (Hr.up > 0 ? Math.max(0.3, q * 3) : q) * k) return 0;
    Hr.bn = 0;
    Hr.bz = G.t + 4;
    Hr.hp = Math.min(100, Hr.hp + 6);
    Hr.ult = Math.min(100, Hr.ult + 8);
    return 1;
  };
  /* fighters, helicopters, airliners and tanks near a blow */
  const harm = (p, r, k) => {
    if (Hr.up > 0) (r *= 1.25), (k *= 1.5);
    if (Hr.on) wallHit(p, r, k);
    Str.strike(p, r, k);
    if (Bo.busy) return;
    Bo.near(p, r, k);
    for (const s of Ic.L) if (s && !s.dead && s.p.distanceTo(p) < r + 8) down(s);
    for (const o of Ft.H) if (o.on && !o.fall && !o.o && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < r + 6) Ft.down(o, V3(rn() * 20, 10, rn() * 20), V3(o.x, o.y, o.z));
    for (const o of Ft.L) if (!o.o && !(o.w > 0) && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < r + 22) Ft.wound(o, o.T, V3(o.x, o.y, o.z), V3(rn() * 30, -10, rn() * 30));
    for (const t of Tk.L) if (!t.dead && t.p.distanceTo(p) < r + 4) tankHurt(t, k * 2 * ss(r + 4, 0, t.p.distanceTo(p)) + 0.4, p);
  };
  const down = (s) => {
    Ic.crash(s, s.p.clone(), s.v.clone().multiplyScalar(0.4).add(V3(rn() * 40, 20, rn() * 40)));
    Fj.shot = (Fj.shot || 0) + 1;
    Fj.kills++;
    Hr.ult = Math.min(100, Hr.ult + 12);
  };
  /* where he looks: the first hard thing along the line, or the air at the end of it */
  const ray = (o, n, L, out) => {
    let t = 1.2;
    while (t < L) {
      const st = 1.6 + t * 0.006;
      out.copy(n).multiplyScalar(t).add(o);
      if (solid(out.x, out.y, out.z)) {
        let lo = Math.max(0, t - st),
          hi = t;
        for (let i = 0; i < 5; i++) {
          const m = (lo + hi) / 2;
          out.copy(n).multiplyScalar(m).add(o);
          solid(out.x, out.y, out.z) ? (hi = m) : (lo = m);
        }
        out.copy(n).multiplyScalar(hi).add(o);
        return hi;
      }
      t += st;
    }
    out.copy(n).multiplyScalar(L).add(o);
    return 0;
  };
  const EY = V3(),
    AIM = V3(0, 0, -1),
    HIT = V3();
  let bt = 0,
    bn = 0;
  const laser = (dt, k, n) => {
    M.head.updateWorldMatrix(true, false);
    EY.set(0, 0.174, -0.11).applyMatrix4(M.head.matrixWorld);
    const L = 1600;
    let hit = ray(EY, n, L, HIT),
      D = hit || L;
    /* what flies in the way: first come, first burnt */
    let got = null;
    const look = (x, p, R, kind) => {
      a.copy(p).sub(EY);
      const t = a.dot(n);
      if (t < 2 || t > D) return;
      if (a.addScaledVector(n, -t).length() < R + t * 0.004) {
        D = t;
        got = [x, kind];
      }
    };
    for (const s of Ic.L) if (s && !s.dead) look(s, s.p, 7, 0);
    for (const o of Ft.H) if (o.on && !o.fall && !o.o) look(o, b.set(o.x, o.y, o.z), 5, 1);
    for (const o of Ft.L) if (!o.o && !(o.w > 0)) look(o, b.set(o.x, o.y, o.z), 16, 2);
    for (const t of Tk.L) if (!t.dead) look(t, b.copy(t.p).setY(t.p.y + 1.3), 2.6, 3);
    for (const m of Rx.M) if (m.tgt === Ic.me) look(m, m.p, 3, 4);
    /* against his own kind the beam need not be placed to the hand's breadth */
    if (Bo.live) look(Bo, b.copy(Bo.p).setY(Bo.p.y + 0.3), 2.6 + Bo.p.distanceTo(EY) * 0.012, 5);
    if (Bo.live && Bo.giant.up()) {
      /* the great one: the place on it that the ray passes */
      const T = Bo.giant.p,
        l = Math.hypot(T.x - EY.x, T.z - EY.z);
      look(Bo.giant, b.set(T.x, clamp(EY.y + (n.y / (Math.hypot(n.x, n.z) || 1e-3)) * l, T.y + 2, T.y + 23), T.z), 4.4, 6);
    }
    if (got) HIT.copy(n).multiplyScalar(D).add(EY);
    Hr.bs = 1;
    Hr.bk = k;
    const l = G.cam.position.distanceTo(HIT);
    if (got) {
      const [x, q] = got;
      x.burnt = (x.burnt || 0) + dt * k;
      Fx.emit({ p: HIT.clone(), s: 1.6 + l * 0.002, type: 4, life: 0.05, a: 1.2, c: [1, 0.6, 0.3], drag: 0 });
      if (q === 5) Bo.hurt(dt * k * 5.5, n, 0);
      if (q === 6) Bo.giant.hurt(dt * k * 9, n);
      else if (q === 4) {
        x.tgt = { p: x.p.clone().add(V3(0, 4000, 0)), v: V3() };
        Rx.blast(x.p, x.v, 6);
        x.t = 99;
      } else if (x.burnt > [0.5, 0.35, 1.1, 0.55, 9, 1e9][q]) {
        x.burnt = 0;
        if (q === 0) down(x);
        else if (q === 1) Ft.down(x, V3(rn() * 10, 0, rn() * 10), HIT.clone());
        else if (q === 2) Ft.wound(x, x.T, HIT.clone(), n.clone().multiplyScalar(90));
        else tankHurt(x, 3, HIT);
        pay(12);
      }
    } else if (hit) {
      const wet = HIT.y < GY + 1 && City.cls(HIT.x, HIT.z) <= 0;
      if (Math.random() < dt * 40) Fx.emit({ p: HIT.clone(), s: 1.1 * k + l * 0.0022, type: 4, life: 0.05, a: 1.1, c: [1, 0.55, 0.22], drag: 0 });
      for (let i = 0; i < 2; i++) Fx.emit({ p: HIT.clone(), v: V3(rn() * 26 - n.x * 14, rn() * 22 + 9 - n.y * 14, rn() * 26 - n.z * 14), s: 0.03 + l * 2e-5, type: 2, life: 0.3 + Math.random() * 0.6, a: 1.7, c: wet ? [0.8, 0.9, 1] : [1, 0.6, 0.24], drag: 1.2, streak: 0.02 });
      if ((bt -= dt) <= 0) {
        bt = 0.075;
        Fx.emit({ p: HIT.clone(), v: V3(rn() * 4, 4 + Math.random() * 3, rn() * 4), s: 0.5 * k, gs: 3, type: 0, life: 1.8, a: 0.4, c: wet ? [0.86, 0.9, 0.93] : [0.17, 0.155, 0.145], drag: 1 });
        if (!wet) {
          /* it cuts: a deep narrow hole, and the columns behind it give way when it has been cut through */
          a.copy(HIT).addScaledVector(n, 0.8);
          Bd.poke(a.clone(), n.clone().multiplyScalar(60 * k), 170 * k, 1.5 + 1.3 * k, k > 1.4 ? 1 : 0);
          if (++bn % 3 === 0) Bd.blast(a, 5 + 4 * k, 12 * k, n);
          for (const q of Br.near(HIT.x, HIT.z, 2)) if (Br.at(a.x, a.y, a.z)) Br.hit(q, a.clone(), 1.6 * k, n.clone().multiplyScalar(26), 0.9 * k);
          Cars.blast?.(HIT, 3, 9 * k);
          const w = Bd.where(a.x, a.y, a.z);
          if (w && bn % 8 === 0 && Fw.can(w.B)) Fw.fell(w.B, a.y, n.x, n.z, 0.05 * k, 0.15);
          pay(0.5 * k);
        }
      }
      if (Math.random() < dt * 5) Bl.mark(HIT, 1.5);
    }
  };

  /* ================= skills ================= */
  const SK = [
    ['1', 'seize', 9, '擒拿', 'Seize'],
    ['2', 'inf', 15, '无下限', 'Infinity'],
    ['3', 'fall', 18, '陨落', 'Starfall'],
    ['4', 'well', 12, '奇点', 'Singularity'],
    ['q', 'blue', 9, '苍', 'Blue'],
    ['e', 'grab', 0, '抓取', 'Grab'],
    ['r', 'red', 6, '赫', 'Red'],
    ['f', 'violet', 14, 'Murasaki', 'Murasaki'],
    ['g', 'pulse', 45, '反转', 'Reversal'],
    ['x', 'stop', 0, '时间停止', 'Time stop'],
    ['v', 'zero', 0, '零域', 'Zero domain'],
  ];
  /* and what One has, on the same keys */
  const SK1 = [
    ['1', 'seize', 9, '擒拿', 'Seize'],
    ['2', 'inf', 15, '刃罩', 'Edge veil'],
    ['3', 'fall', 18, '陨落', 'Starfall'],
    ['4', 'rift', 10, '裂地', 'Rift'],
    ['q', 'cuts', 4.5, '斩', 'Cut'],
    ['e', 'grab', 0, '抓取', 'Grab'],
    ['r', 'arrow', 10, '燃尽', 'Burn'],
    ['f', 'net', 12, '刃网', 'Net'],
    ['g', 'pulse', 45, '反转', 'Reversal'],
    ['x', 'chain', 0, '连闪', 'Everywhere'],
    ['v', 'zero', 0, '斩域', 'Domain of cuts'],
  ];
  Hr.SK = SK;
  const kit = () => (Hr.one ? SK1 : SK);
  const INF = 8,
    /* Red into Blue, once; then so many seconds of rest */
    BOTH = 300,
    WAKE = 12;
  const O = [];
  const boomS = (v, r = 1, n = 'boom') => Snd.play(n, v, r);
  const DO = {
    punch(ch = 0) {
      Hr.act = { k: 'punch', t: 0, T: 0.5, d: 0, ch };
      /* against the other one the fist goes where he is: a leap and a blow */
      if (Bo.live) {
        const D = a.copy(Bo.eyeOn()).sub(S.pos).length();
        if (D < 320 && (D < 70 || a.dot(S.F) > D * 0.35)) Object.assign(Hr.act, { bo: 1, T: 1.35 });
      }
    },
    grab() {
      if (GR.length) fling();
      else grab();
    },
    seize() {
      /* he flies at him, takes him by the neck, burns his mask from an arm's length and throws him away. With nobody of his kind there, a fighter or a tank will do */
      let q = null;
      if (Bo.live && Bo.lock) q = null;
      else if (Bo.live) {
        a.copy(Bo.p).sub(S.pos);
        const D = a.length();
        if (D < 300 && (D < 40 || a.dot(S.F) > D * 0.25)) q = { k: 5, get p() { return Bo.p; } };
      } else {
        let m = 320;
        for (const s of Ic.L) if (s && !s.dead && a.copy(s.p).sub(S.pos).length() < m && a.dot(S.F) > a.length() * 0.5) (m = a.length()), (q = { k: 0, s, get p() { return s.p; } });
        for (const t of Tk.L) if (!t.dead && a.copy(t.p).sub(S.pos).length() < m && a.dot(S.F) > a.length() * 0.5) (m = a.length()), (q = { k: 3, s: t, get p() { return t.p; } });
      }
      if (!q) return (Hr.cd[1] = 0.4), void Snd.click();
      Hr.act = { k: 'seize', t: 0, T: 9, st: 0, q };
      boomS(0.7, 1.1);
    },
    dash() {
      Hr.act = { k: 'dash', t: 0, T: 0.4, n: (Hr.dd || AIM).clone() };
      Hr.inv = 0.45;
      wave(S.pos, 34, 0.4, [0.8, 0.9, 1], 0.8);
      boomS(0.9, 0.8);
      Bl.shake = Math.max(Bl.shake || 0, 0.8);
    },
    /* Infinity: what comes at him gets slower the nearer it is, and never arrives. It lasts a few seconds; then all that hangs there flies off */
    inf() {
      Hr.inf = INF;
      Hr.ih = [];
      wave(S.pos, 24, 0.5, [0.7, 1.2, 1.8], 1.2);
      boomS(0.6, 1.5);
      Snd.play('tear', 0.3, 2.2);
    },
    /* Blue: a point he leads with his eyes. Whatever is near it is dragged along */
    blue() {
      street(S.pos.x + AIM.x * 40, S.pos.z + AIM.z * 40);
      Hr.act = { k: 'throw', m: 'b', t: 0, T: 0.45, d: 1 };
      Hr.ao = { p: EY.clone().addScaledVector(AIM, 5), t: 0, T: 3.4, b: 0, s: 0, D: 6 };
      wave(Hr.ao.p, 26, 0.35, [0.3, 1.1, 3.2], -1);
      boomS(0.7, 0.55);
    },
    /* Red: the opposite. It goes where he points, and there everything is driven apart */
    red() {
      Hr.act = { k: 'throw', m: 'r', t: 0, T: 0.42, d: 0 };
    },
    /* both at once: for a second they circle each other before his hands, then they are one, and what that touches is no more */
    violet() {
      Hr.act = { k: 'violet', t: 0, T: 1.75, d: 0 };
      Hr.zoom = 0.3;
      boomS(0.6, 0.35);
      Snd.play('tear', 0.5, 0.4);
    },
    cuts() {
      Hr.act = { k: 'throw', m: 'r', t: 0, T: 0.55, d: 1 };
      Bo.mine.cuts(S.pos, () => AIM);
      street(S.pos.x + AIM.x * 60, S.pos.z + AIM.z * 60);
    },
    rift() {
      Hr.act = { k: 'gather', m: 's', t: 0, T: 0.45 };
      Bo.mine.rift(S.pos.clone().addScaledVector(AIM, 4), AIM.clone());
    },
    net() {
      Hr.act = { k: 'throw', m: 'b', t: 0, T: 0.5, d: 1 };
      Bo.mine.net(S.pos.clone(), AIM.clone());
      street(S.pos.x + AIM.x * 60, S.pos.z + AIM.z * 60);
    },
    arrow() {
      Hr.act = { k: 'throw', m: 'r', t: 0, T: 0.5, d: 1 };
      Bo.mine.arrow(EY.clone(), AIM.clone());
    },
    chain() {
      Hr.ult = 0;
      Hr.act = { k: 'gather', t: 0, T: 0.3 };
      if (Bo.live && Bo.gap(S.pos) > 900) return;
      Bo.mine.chain();
    },
    /* he wakes up what is in him: for twelve seconds his wounds close by themselves, every blow and every power is stronger, black flashes come far more often,
       he takes less harm and is faster. Then a long rest */
    pulse() {
      Hr.up = WAKE;
      Hr.act = { k: 'gather', t: 0, T: 0.55 };
      Hr.pu = { p: S.pos.clone(), t: 0, F: 0, L: [], g: 0, s: 0 };
      street(S.pos.x, S.pos.z);
      wave(S.pos, 520, 1.5, [1.1, 1.15, 1.25], 1.7);
      wave(S.pos, 190, 0.5, [2.6, 2.7, 3], 2);
      wave(S.pos, 60, 0.22, [5, 5, 5.4], 2);
      Bl.shake = S.shake = 2;
      Hr.zoom = 0.7;
      for (const [q, v, e] of [['boom', 1.5, 0.42], ['impact', 1.3, 0.5], ['tear', 0.6, 0.35]]) Snd.play(q, v, e);
      Nk.gale?.(0.6);
      for (const m of Rx.M) if (m.tgt === Ic.me && m.p.distanceTo(S.pos) < 420) {
        m.tgt = { p: m.p.clone().addScaledVector(m.v, 4).add(V3(rn() * 900, 500, rn() * 900)), v: V3() };
      }
      Tk.S.length = 0;
      harm(S.pos, 95, 1.6);
      Cars.blast?.(S.pos, 34, 30);
      Gs.shock?.(S.pos, 240);
      Du.push(S.pos, 120, 60, 0.7);
      Bd.shove(S.pos, 130, 60);
      { const g = gnd(S.pos.x, S.pos.z); if (S.pos.y - g < 25) Gd.crater(S.pos.clone().setY(g), 15, 3.4); }
      Hr.hp = Math.min(100, Hr.hp + 12);
      if (S.pos.y - gnd(S.pos.x, S.pos.z) < 60) Bd.blast(S.pos, 24, 34, UP);
    },
    well() {
      /* a point that draws everything in, and then lets go of it all at once. Pressed again it lets go earlier */
      const D = Math.min(ray(EY, AIM, 300, HIT) || 170, 300);
      const p = EY.clone().addScaledVector(AIM, Math.max(26, D - 9));
      p.y = Math.max(p.y, gnd(p.x, p.z) + 16);
      street(p.x, p.z);
      Hr.act = { k: 'throw', m: 'w', t: 0, T: 0.6, d: 1 };
      Hr.well = { p, t: 0, T: 2.9, b: 0, s: 0 };
      wave(p, 90, 0.5, [1.6, 1.1, 0.5], -1);
      boomS(0.7, 0.45);
    },
    zero() {
      /* his own space: inside it nothing has weight */
      Hr.ult2 = 0;
      const p = S.pos.clone();
      street(p.x, p.z);
      /* into somebody else's: the two grind against each other, and the older one goes to pieces */
      if (Bo.dm && Bo.dm.p.distanceTo(p) < Bo.dm.R + DR) Bo.dm.vs = 1.1;
      for (const c1 of dome.userData.u.uCr.value) c1.w = 0;
      Hr.dom = wallOf({ p, t: 0, b: 0, R: 0 }, dome, () => (Hr.dom.t = Math.max(Hr.dom.t, DT)));
      Hr.act = { k: 'gather', m: 'd', t: 0, T: 0.9 };
      wave(p, DR * 1.5, 0.9, [1.6, 1.8, 2.4], 1.6);
      boomS(1.1, 0.42);
      Snd.play('impact', 0.8, 0.5);
      Bl.shake = Math.max(Bl.shake || 0, 1.3);
    },
    stop() {
      /* everything stands still but him. What he breaks, throws and pushes meanwhile hangs there; it all happens at once when he lets go */
      Hr.ult = 0;
      Hr.stop = Hr.ST;
      Hr.act = { k: 'gather', m: 's', t: 0, T: 0.45 };
      wave(S.pos, 420, 0.7, [0.9, 1.3, 1.7], 1.5);
      clock('halt', 1, true);
      Bl.shake = Math.max(Bl.shake || 0, 0.9);
      Hr.zoom = 0.7;
    },
    fall() {
      ray(EY, AIM, 1500, HIT);
      const p = HIT.clone();
      p.y = gnd(p.x, p.z);
      Hr.act = { k: 'fall', t: 0, T: 30, st: 0, p };
      boomS(0.9, 0.55);
    },
  };
  Hr.light ??= () => null;
  Hr.WK = 0.01;
  Hr.ST = 4;
  /* what one hears when time stops: the air is sucked away backwards, a blow as of an iron gate far below, and then only wheels, tooth by tooth, until they catch again. All worked out here, no recording */
  const CK = {};
  const clockMake = () => {
    const r = 44100,
      N = (Hr.ST * r) | 0,
      h = new Float32Array(N),
      f = new Float32Array((1.5 * r) | 0),
      H0 = 0.46;
    let lo = 0,
      l2 = 0,
      p0 = 0,
      p1 = 0;
    const PT = [[1, 0.5, 1.5], [1.483, 0.36, 1.1], [2.092, 0.3, 0.8], [2.71, 0.2, 0.55], [3.86, 0.13, 0.35]],
      ph = PT.map(() => 0);
    for (let i = 0; i < N; i++) {
      const t = i / r,
        w = Math.random() * 2 - 1;
      let v = 0;
      if (t < H0) {
        const u = t / H0;
        lo += (w - lo) * (0.02 + 0.5 * u * u);
        l2 += (lo - l2) * 0.35;
        p1 += (TAU * (60 + 520 * u ** 3)) / r;
        v = (l2 * 1.9 + 0.28 * Math.sin(p1)) * u ** 3.2 * (t > H0 - 0.012 ? (H0 - t) / 0.012 : 1);
      } else {
        const s = t - H0,
          a = Math.min(1, s / 0.004),
          bend = 1 - 0.16 * (1 - Math.exp(-s * 2.2));
        p0 += (TAU * (34 + 74 * Math.exp(-s * 7))) / r;
        v = 0.95 * Math.sin(p0) * Math.exp(-s * 2.1) + w * 0.4 * Math.exp(-s * 34);
        PT.forEach(([m, g, d], j) => {
          ph[j] += (TAU * 311 * m * bend) / r;
          v += 0.34 * g * Math.sin(ph[j] + 0.6 * Math.sin(ph[0] * 0.5)) * Math.exp(-s / (d * 0.55));
        });
        v = Math.tanh(v * 1.25) * a;
      }
      h[i] = v * 0.8;
    }
    /* the wheels */
    const tick = (B, at, g, hi) => {
      for (let i = 0, o = (at * r) | 0; i < 2600 && o + i < B.length; i++) {
        const t = i / r;
        B[o + i] += g * ((Math.random() * 2 - 1) * 0.5 * Math.exp(-t * 900) + 0.55 * Math.sin(TAU * (hi ? 2380 : 1810) * t) * Math.exp(-t * 170) + 0.3 * Math.sin(TAU * (hi ? 5120 : 4270) * t) * Math.exp(-t * 330) + 0.45 * Math.sin(TAU * (hi ? 236 : 188) * t) * Math.exp(-t * 95));
      }
    };
    for (let t = H0 + 0.42, i = 0; t < Hr.ST - 0.12; i++) {
      const u = (t - H0) / (Hr.ST - H0);
      tick(h, t, (i % 4 ? 0.3 : 0.52) * (0.75 + 0.25 * u), i & 1);
      if (i % 4 === 0) tick(h, t + 0.034, 0.2, 1);
      t += 0.142 + 0.16 * ss(0.74, 1, u);
    }
    /* they catch: faster and faster, and everything falls at once */
    for (let t = 0, i = 0, d = 0.075; t < 0.42; i++, t += d, d *= 0.86) tick(f, t, 0.28 + 0.4 * t, i & 1);
    lo = p0 = 0;
    for (let i = 0; i < f.length; i++) {
      const t = i / r,
        s = t - 0.4,
        w = Math.random() * 2 - 1;
      lo += (w - lo) * 0.09;
      if (s > 0) (p0 += (TAU * (30 + 90 * Math.exp(-s * 6))) / r), (f[i] += Math.tanh((1.2 * Math.sin(p0) + lo * 1.6) * Math.exp(-s * 4.2)) * Math.min(1, s / 0.003));
      f[i] *= 0.72 * Math.min(1, (1.5 - t) * 8);
    }
    CK.halt = { d: h };
    CK.free = { d: f };
    // Predecode the two supplied X cues without separate asset requests.
    const clips = {"halt":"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","free":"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VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVX/+6JEDA/wAAAAAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV"};
    for (const key of ['halt', 'free']) {
      const entry = CK[key];
      try {
        const ac = Snd.bus?.()?.ac || new OfflineAudioContext(1, 1, 44100);
        const bytes = Uint8Array.from(atob(clips[key]), c => c.charCodeAt(0));
        ac.decodeAudioData(bytes.buffer).then(b => { entry.clip = b; })
          .catch(() => console.warn('Time cue unavailable', key));
      } catch { console.warn('Time cue unavailable', key); }
    }
  };
  const clock = (k, g0, useClip = false) => {
    const n = Snd.bus?.() || Wd.audio?.(),
      B = CK[k];
    if (CK.on) {
      try {
        CK.on.stop();
      } catch {}
      CK.on = null;
    }
    if (!n || !B) return;
    const clip = useClip && B.clip;
    if (!clip && !B.b) (B.b = n.ac.createBuffer(1, B.d.length, 44100)), B.b.copyToChannel(B.d, 0);
    const s = n.ac.createBufferSource(),
      g = n.ac.createGain();
    s.buffer = clip || B.b;
    g.gain.value = clip ? 1.5 * g0 : g0;
    if (useClip && Snd.on && n.ac.state === 'suspended') n.ac.resume().catch(() => {});
    s.connect(g).connect(n.mas);
    s.start();
    CK.on = s;
  };
  const hold = (dt) => {
    const on = Hr.stop > 0;
    /* as what he really is, the other one breaks out of it */
    if (on && Bo.live && Bo.ph > 2 && !Bo.rp && !Bo.lock && Hr.ST - Hr.stop > 1.7) {
      Hr.stop = 1e-4;
      wave(Bo.p, 240, 0.6, [5, 1, 0.6], 2);
      Snd.play('crunch', 1.4, 0.6);
      Snd.play('impact', 1.3, 0.7);
      Bo.broke?.();
    }
    if (on && (Hr.stop -= dt) <= 0) {
      Hr.stop = 0;
      clock('free', 1, true);
      wave(S.pos, 520, 0.6, [1.5, 1.4, 1.2], 1.8);
      boomS(1, 0.6);
      Snd.play('rubble', 1, 0.8);
      Bl.shake = Math.max(Bl.shake || 0, 1.4);
      Hr.zoom = 0.5;
    }
    /* how far the stillness has spread, metres */
    const k = (Hr.sk = clamp((Hr.sk || 0) + (Hr.stop > 0.25 || Hr.frz > 0 ? dt / 0.55 : -dt / 0.3), 0, 1));
    Fx.uStp.value = k > 0 ? 3 + 2500 * k * k + 9e4 * k ** 8 : 0;
  };
  const use = (k) => {
    if (Hr.frz > 0 || Hr.gp > 0) return;
    /* One: Cut and Burn together are his last cut. The two keys within a moment of each other */
    if (Hr.one && (k === 'q' || k === 'r')) {
      const o = k === 'q' ? 'r' : 'q';
      if (G.t - (Hr.lk?.[o] ?? -9) < 0.45 && !(Hr.cd.both > 0) && !Hr.wd && !Hr.dead && Hr.act?.k !== 'fall') {
        Hr.lk = {};
        Hr.cd.both = BOTH;
        Hr.act = null;
        Hr.wd = { t: 0, me: 1, o: S.pos, tg: V3(), tv: V3() };
        Hl.mark('both', 4);
        Hl.skill(k);
        return;
      }
      (Hr.lk ??= {})[k] = G.t;
    }
    if (Hr.wd) return;
    const s = kit().find((x) => x[0] === k);
    if (k === '4' && Hr.well && !Hr.dead) return void (Hr.well.t = Math.max(Hr.well.t, Hr.well.T));
    if (k === '2' && Hr.inf > 0.3 && !Hr.dead) return void (Hr.inf < INF - 0.4 && (Hr.inf = 1e-3));
    if (k === 'q' && Hr.ao && Hr.ao.t > 0.4 && !Hr.dead) return void (Hr.ao.t = Math.max(Hr.ao.t, Hr.ao.T));
    if (!s || Hr.dead || Hr.act?.k === 'fall' || Hr.act?.k === 'violet' || Hr.act?.k === 'seize') return;
    if (k === 'x' ? Hr.ult < 100 || Hr.stop > 0 : k === 'v' ? Hr.ult2 < 100 && !Hr.dom : (Hr.cd[k] || 0) > 0) return;
    /* once more: he lets go of it earlier */
    if (k === 'v' && Hr.dom) return void (Hr.dom.t > 1.2 && (Hr.dom.t = Math.max(Hr.dom.t, DT)));
    Hr.cd[k] = s[2];
    Hr.last = k;
    Hl.skill(k);
    DO[s[1]]();
  };
  /* the fists: right, left, and a kick that throws. Held down, he draws back for the heavy one; the longer, the harder */
  const jab = () => {
    const A = Hr.act;
    if (Hr.dead || Hr.frz > 0 || Hr.gp > 0 || Hr.wd || (A && A.k !== 'jab' && A.k !== 'dash' && A.k !== 'throw' && A.k !== 'gather')) return;
    if (A?.k === 'jab' && A.t < 0.2) return void (Hr.nx = 1);
    Hr.nx = 0;
    const i = G.t - (Hr.jt || -9) < 0.8 ? ((Hr.ji || 0) + 1) % 3 : 0;
    Hr.ji = i;
    Hr.jt = G.t;
    Hl.skill('jab');
    Hr.act = { k: 'jab', i, t: 0, T: i === 2 ? 0.46 : 0.3, d: 0 };
    if (Bo.live) {
      a.copy(Bo.eyeOn()).sub(S.pos);
      const D = a.length();
      if (D < 130 && (D < 14 || a.dot(S.F) > D * 0.5)) (Hr.act.bo = 1), (Hr.act.T = 0.8);
    }
    Snd.play('tear', 0.22, 2.6);
  };
  const dodge = (n) => {
    if (Hr.dead || Hr.gp > 0 || (Hr.cd.dash || 0) > 0 || ['fall', 'violet', 'seize'].includes(Hr.act?.k)) return;
    Hr.cd.dash = 0.9;
    Hl.skill('dash');
    Hr.dd = n;
    DO.dash();
  };
  /* his space: a dark shell runs out from him. In it everything floats, whoever hunts him can't move, and he himself is quicker and heals. Then the weight comes back all at once */
  const DR = 145,
    DT = 8;
  /* the wall. Nobody comes through it as he likes: who flies against it is thrown back, and leaves a crack. After three or four great blows it breaks, and with it the whole space.
     w: p where, R how far, hp what is left of the wall, m its shell, end(): it has broken */
  const wallOf = (w, m, end) => Object.assign(w, { hp: 100, m, end, ci: 0 });
  const crack = (w, q, n, at) => {
    if (w.hp <= 0) return;
    w.hp -= n;
    const C = w.m.userData.u.uCr.value,
      k = clamp(0.25 + n / 60, 0.25, 1);
    let c1 = C.find((e) => e.w > 0 && e.x * q.x + e.y * q.y + e.z * q.z > 0.95);
    if (!c1) (c1 = C[w.ci++ % 6]), c1.set(q.x, q.y, q.z, 0);
    c1.w = Math.min(1.2, c1.w + k);
    at = at || V3(w.p.x + q.x * w.R, w.p.y + q.y * w.R, w.p.z + q.z * w.R);
    Snd.at?.('crunch', at, G.cam.position, 1, 1.7);
    Snd.at?.('impact', at, G.cam.position, 0.8, 1.3);
    Gt.burst('glass', at, V3(-q.x * 14, -q.y * 14 + 3, -q.z * 14), 60, 16, { r: 4 });
    for (let i = 0; i < 26; i++) Fx.emit({ p: at.clone().add(V3(rn() * 5, rn() * 5, rn() * 5)), v: V3(rn() * 60 - q.x * 30, rn() * 60 - q.y * 30, rn() * 60 - q.z * 30), s: 0.05, type: 2, life: 0.3 + Math.random() * 0.4, a: 1.7, c: w.m === dome ? [0.6, 1, 2] : [2, 0.5, 0.3], drag: 1.4, streak: 0.03 });
    Bl.shake = Math.max(Bl.shake || 0, 0.9 * k);
    if (w.hp <= 0) {
      Hl.ev(w.m === dome ? '自己的领域被打破' : 'boss 的领域被打破');
      /* in pieces */
      for (let i = 0; i < 16; i++) {
        d.set(rn(), Math.random() * 0.8 + 0.03, rn()).normalize();
        a.copy(w.p).addScaledVector(d, w.R * 0.98);
        Gt.burst('glass', a, d.clone().multiplyScalar(-18), 60, 20, { r: 16 });
      }
      for (let i = 0; i < 90; i++) d.set(rn(), rn() + 0.3, rn()).normalize(), Fx.emit({ p: w.p.clone().addScaledVector(d, w.R), v: d.clone().multiplyScalar(rnd(10, 90)), s: 0.08, type: 2, life: 0.5 + Math.random() * 0.7, a: 1.8, c: w.m === dome ? [0.6, 1, 2] : [2, 0.5, 0.3], drag: 1, streak: 0.03 });
      wave(w.p, w.R * 1.7, 0.8, w.m === dome ? [1, 1.6, 3] : [3.4, 0.7, 0.5], 1.8);
      for (const [n0, v, e] of [['impact', 1.3, 1.5], ['crunch', 1.2, 0.8], ['boom', 1, 0.8]]) Snd.play(n0, v, e);
      Bl.shake = S.shake = 1.6;
      w.end();
    }
  };
  const spaces = () => [Hr.dom, Bo.dm].filter((w) => w && w.hp > 0 && w.R > 20);
  /* blows near the wall count too */
  const wallHit = (p, r, k) => {
    for (const w of spaces()) {
      const l = d.copy(p).sub(w.p).length();
      if (Math.abs(l - w.R) < r * 0.5 + 6) crack(w, d.divideScalar(l || 1).clone(), 15 * Math.min(k, 3), p.clone());
    }
  };
  const walls = (dt) => {
    for (const w of spaces()) {
      a.copy(S.pos).sub(w.p);
      const l = a.length() || 1;
      w.in ??= l < w.R + 4;
      if (w.in ? l > w.R - 2.6 : l < w.R + 2.6) {
        a.divideScalar(l);
        const s = w.in ? 1 : -1,
          V = Hr.v.dot(a) * s;
        S.pos.copy(w.p).addScaledVector(a, w.R - 2.7 * s);
        if (V > 45 && G.t - (w.lt || -9) > 0.16) (w.lt = G.t), crack(w, a.clone(), clamp(V * 0.11, 6, 48));
        /* pressed against it with all his strength: it gives way little by little */
        else if ((K?.Shift || K?.shift) && G.t - (w.lt || -9) > 0.35) (w.lt = G.t), crack(w, a.clone(), 9);
        if (V > 0 && w.hp > 0) Hr.v.addScaledVector(a, -V * s * (V > 45 ? 1.5 : 1));
      }
      /* what was sent after him goes off on it */
      for (const m of Rx.M) {
        const q = m.p.distanceTo(w.p);
        if (q > w.R + 60) m.dz = w;
        else if (m.dz === w && q < w.R + 3) m.t = 99;
      }
      for (const c1 of w.m.userData.u.uCr.value) if (c1.w > 0) c1.w = Math.max(0.3, c1.w - dt * 0.06);
    }
  };
  /* two spaces in one place. For a second they grind against each other, sparks and splinters between the shells; then the older one bursts. w: the one that loses, o: the other */
  const grind = (w, o, dt) => {
    w.vs -= dt;
    const u = o ? o.R : w.R * 0.8;
    for (let i = 0; i < 9; i++) {
      d.set(rn(), Math.random() * 0.6 - 0.05, rn()).normalize();
      const q = rnd(Math.min(u, w.R), Math.max(u, w.R));
      b.copy(w.p).addScaledVector(d, q);
      if (b.y < gnd(b.x, b.z)) continue;
      Fx.emit({ p: b.clone(), v: V3(rn() * 90, rn() * 90, rn() * 90), s: 0.12, type: 2, life: 0.35 + Math.random() * 0.4, a: 2, c: i & 1 ? [0.7, 1.3, 3] : [3, 0.8, 0.5], drag: 1, streak: 0.05 });
      if (!i) Fx.emit({ p: b.clone(), s: 14, type: 4, life: 0.08, a: 1, c: Math.random() < 0.5 ? [0.5, 0.8, 1] : [1, 0.4, 0.3], drag: 0 });
    }
    Bl.shake = Math.max(Bl.shake || 0, 1.1);
    if ((w.vt = (w.vt || 0) - dt) < 0 && w.hp > 12) {
      w.vt = 0.14;
      d.set(rn(), Math.random() * 0.7, rn()).normalize();
      crack(w, d.clone(), 6);
      wave(w.p, w.R, 0.3, w === Hr.dom ? [3.4, 0.7, 0.5] : [0.8, 1.4, 3], 0.9);
    }
    if (w.vs <= 0) d.set(0, 0.6, 0.8), crack(w, d.clone(), 999);
  };
  const zone = (dt) => {
    const w = Hr.dom;
    /* of two shells the wide one is painted first, or the near one hides it */
    dome.renderOrder = Bo.dk > 0.01 ? 5.5 : 6;
    if (Bo.dm?.vs > 0 && dt > 0) {
      grind(Bo.dm, w, dt);
      /* thrown out of his own he does not answer with another at once */
      if (!Bo.dm) Bo.lastK = Bo.lastR = G.t;
    }
    if (!w) return void (dome.visible = dome.userData.floor.visible = false);
    w.t += dt;
    if (w.vs > 0 && w.t < DT && dt > 0) {
      grind(w, Bo.dm, dt);
      /* burst from within: nothing falls on him, and part of the strength is left for the next one */
      if (w.hp <= 0) (w.lost = 1), (Hr.ult2 = Math.max(Hr.ult2, 45));
    }
    const p = w.p,
      out = ss(0, 0.75, w.t),
      end = w.t - DT;
    w.R = DR * (1 - (1 - out) ** 3) * (end > 0 ? Math.max(0, 1 - end / 0.28) : 1);
    Hr.space(dome, p, w.R, end > 0 ? Math.max(0, 1 - end / 0.28) * (1 + end * 6) : Math.min(1, out * 1.6));
    if (end <= 0 && Hr.one) {
      /* his own space: everything in it is cut, again and again */
      Hr.hp = Math.min(100, Hr.hp + dt * 5);
      for (const k in Hr.cd) Hr.cd[k] = Math.max(0, Hr.cd[k] - dt * 2);
      if (Bo.live && Bo.p.distanceTo(p) < w.R && (w.bh = (w.bh || 0) - dt) < 0) {
        w.bh = 0.24;
        Bo.mine.slash(Bo.eyeOn().clone(), 9);
        Bo.hurt(4.4, V3(rn(), rn(), rn()).normalize(), 0);
      }
      if ((w.b -= dt) <= 0 && out > 0.9) {
        w.b = 0.05;
        for (let i = 0; i < 2; i++) {
          const t = rnd(0, TAU),
            q = DR * Math.sqrt(Math.random()) * 0.95,
            x = p.x + Math.cos(t) * q,
            z = p.z + Math.sin(t) * q,
            top = City.top(x, z);
          b.set(x, rnd(gnd(x, z) + 2, Math.max(gnd(x, z) + 22, Math.min(top, p.y + 60))), z);
          const y = b.clone();
          Bo.mine.slash(y, 14 + 16 * Math.random());
          if (solid(y.x, y.y, y.z)) Bd.blast(y, 9, 20, UP), pay(1.2);
        }
        for (const t of [...Tk.L]) if (!t.dead && Math.random() < 0.05 && Math.hypot(t.p.x - p.x, t.p.z - p.z) < w.R) tankHurt(t, 9, t.p);
        for (const s of Ic.L) if (s && !s.dead && Math.random() < 0.04 && s.p.distanceTo(p) < w.R) down(s);
        if (Math.random() < 0.4) Snd.play('tear', 0.35, 1.4 + Math.random());
      }
      return;
    }
    if (end <= 0) {
      Hr.hp = Math.min(100, Hr.hp + dt * 7);
      for (const k in Hr.cd) Hr.cd[k] = Math.max(0, Hr.cd[k] - dt * 2);
      Bd.lift(p, w.R, dt, 22);
      for (const c0 of Cars.D) {
        if (Math.hypot(c0.x - p.x, c0.z - p.z) > w.R || c0.y > p.y + 70) continue;
        if (!c0.mode) (c0.vx = c0.dx * c0.sp), (c0.vz = c0.dz * c0.sp), (c0.vy = 0);
        c0.mode = 1;
        c0.sl = 0;
        const e = Math.exp(-dt * 1.2);
        c0.vx *= e;
        c0.vz *= e;
        c0.vy = c0.vy * e + (9.81 + 6 + 5 * Math.sin(c0.q * 40)) * dt;
        c0.wx += rn() * 1.6 * dt;
        c0.wz += rn() * 1.6 * dt;
      }
      for (const t of Tk.L) if (!t.dead && Math.hypot(t.p.x - p.x, t.p.z - p.z) < w.R) (t.up = Math.min(26, (t.up || 0) + dt * 5)), (t.ft = Math.max(t.ft, 1)), (t.v = 0);
      for (const s of Ic.L) if (s && !s.dead && s.p.distanceTo(p) < w.R * 1.4) s.v.multiplyScalar(Math.exp(-dt * 1.2));
      for (const m of Rx.M) if (m.tgt === Ic.me && m.p.distanceTo(p) < w.R) m.tgt = { p: m.p.clone().add(V3(rn() * 200, 900, rn() * 200)), v: V3() };
      Bo.hold(p, w.R, dt);
      /* and the soldiers: one after the other gives up */
      for (const t of [...Tk.L]) if (!t.dead && !t.held && Math.random() < dt * 0.22 && Math.hypot(t.p.x - p.x, t.p.z - p.z) < w.R) tankHurt(t, 9, t.p);
      for (const s of Ic.L) if (s && !s.dead && !s.held && Math.random() < dt * 0.16 && s.p.distanceTo(p) < w.R * 1.4) down(s);
      if ((w.b -= dt) <= 0 && out > 0.9) {
        w.b = 0.07;
        /* rooms, fronts and slabs come loose and rise */
        for (let i = 0; i < 2; i++) {
          const t = rnd(0, TAU),
            q = DR * Math.sqrt(Math.random()) * 0.95,
            x = p.x + Math.cos(t) * q,
            z = p.z + Math.sin(t) * q,
            top = City.top(x, z);
          b.set(x, rnd(gnd(x, z) + 3, Math.max(gnd(x, z) + 5, Math.min(top, p.y + 60))), z);
          if (!solid(b.x, b.y, b.z)) continue;
          Bd.poke(b.clone(), V3(rn() * 20, 55, rn() * 20), 230, 2.8, 1);
          Bd.blast(b, 9, 16, UP);
          pay(1.4);
        }
        if (Math.random() < 0.12) Snd.at?.('rubble', b, G.cam.position, 0.6, 0.5);
      }
      return;
    }
    if (!w.d) {
      /* the weight comes back */
      w.d = 1;
      Bd.lift(p, DR, 0.016, 0, 95);
      for (const c0 of Cars.D) if (c0.mode === 1 && Math.hypot(c0.x - p.x, c0.z - p.z) < DR) c0.vy = -60;
      for (const t of [...Tk.L]) if (!t.dead && Math.hypot(t.p.x - p.x, t.p.z - p.z) < DR) tankHurt(t, 9, t.p);
      for (const s of Ic.L) if (s && !s.dead && s.p.distanceTo(p) < DR * 1.4) down(s);
      if (!w.lost) Bo.drop(p, DR);
      const g = p.clone().setY(gnd(p.x, p.z));
      wave(g, DR * 2.2, 1.1, [2.4, 2.2, 2.6], 1.8);
      Gs.shock?.(g, DR);
      Bl.boom(g.clone(), 40, {});
      for (const [q, v] of [['boom', 1.4], ['rubble', 1.1], ['impact', 1.3]]) Snd.play(q, v, 0.5);
      Bl.shake = S.shake = 2.3;
      Hr.zoom = 0.8;
      const seen = new Set(),
        L = [];
      for (let x = -DR; x <= DR; x += 60)
        for (let z = -DR; z <= DR; z += 60)
          for (const o of City.near(p.x + x, p.z + z)) {
            const id = o[7] && o[0] + '|' + o[1];
            if (!o[7] || o[7] === City.px || o[6] > 0 || seen.has(id)) continue;
            seen.add(id);
            const l = Math.hypot(o[0] - p.x, o[1] - p.z);
            if (l < DR + o[11] * 0.5) L.push([l, o]);
          }
      L.sort((x, y) => x[0] - y[0]);
      L.slice(0, 16).forEach(([l, o], i) => Q.push({ t: G.t + 0.03 + i * 0.075, x: o[0], z: o[1], h: o[4], l, p: g }));
      Q.sort((x, y) => x.t - y.t);
      for (const o of Br.near(p.x, p.z, DR * 0.7)) Q.push({ t: G.t + 0.2, o, p: g, l: 1 });
      pay(60);
    }
    if (end > 0.4) Hr.dom = null;
  };
  /* G: the air itself. A front that runs out from him through the streets like that of the bomb; what stands in its way feels it one after the other */
  const PF = (t) => 470 * (1 - Math.exp(-t * 1.75));
  const gust = (dt) => {
    const w = Hr.pu;
    if (!w) return void (Hr.puF && (Hr.puF.w = 0));
    if (!(dt > 0)) return;
    w.t += dt;
    const F0 = w.F,
      F = (w.F = PF(w.t)),
      p = w.p,
      h = p.y - GY,
      k = 1 - F / 480;
    if (Hr.puF) Hr.puF.w = ss(2.5, 1.2, w.t);
    if (F > h) Str.strike(a.set(p.x, GY + 1, p.z), Math.sqrt(F * F - h * h), 0.35 + 0.9 * k);
    for (const q of Cars.D) {
      a.set(q.x - p.x, q.y + 1 - p.y, q.z - p.z);
      const l = a.length();
      if (l > F || l < F0 || q.dead) continue;
      if (!q.mode) (q.vx = q.dx * q.sp), (q.vz = q.dz * q.sp);
      const e = ((14 + 40 * k) * Math.min(1.4, Math.sqrt(1500 / q.m))) / (l || 1);
      q.mode = 1;
      q.sl = 0;
      q.vx += a.x * e;
      q.vz += a.z * e;
      q.vy += 4 + 12 * k;
      q.wx += rn() * 10 * k;
      q.wz += rn() * 10 * k;
      Cars.hurt(q, 3, 0.25 + 0.5 * k, rn() > 0 ? 1 : -1);
      if (l < 70) Cars.wreck(q, 14);
    }
    for (const s of Ic.L) if (s && !s.dead && s.p.distanceTo(p) < F * 0.9) down(s);
    for (const t of [...Tk.L]) if (!t.dead && t.p.distanceTo(p) < Math.min(F, 170)) tankHurt(t, 9, t.p);
    for (const m of Rx.M) if (m.tgt === Ic.me && m.p.distanceTo(p) < F) m.t = 99;
    if (Bo.live && !w.bo && Bo.p.distanceTo(p) < F) (w.bo = 1), F < 260 && Bo.hurt(20, a.copy(Bo.p).sub(p).clone(), 240);
    if (Bo.live && !w.gi && Bo.giant.up() && Bo.giant.gap(p) < F) (w.gi = 1), F < 260 && Bo.giant.hurt(26, UP);
    /* fronts and panes along the front, a few in every picture */
    if ((w.g -= dt) < 0 && F < 400) {
      w.g = 0.045;
      for (let i = 0; i < 3; i++) {
        const t = rnd(0, TAU),
          x = p.x + Math.cos(t) * F,
          z = p.z + Math.sin(t) * F,
          top = City.top(x, z),
          g = gnd(x, z);
        if (top < g + 4) {
          if (i < 2) Fx.emit({ p: V3(x, g + 1.5, z), v: V3(Math.cos(t) * 46 * k + rn() * 6, 5, Math.sin(t) * 46 * k + rn() * 6), s: 4, gs: 8, type: 0, life: 2.6, a: 0.34 * (0.4 + k), c: [0.56, 0.52, 0.46], drag: 1 });
          continue;
        }
        b.set(x, rnd(g + 2, Math.min(top, p.y + F * 0.6)), z);
        c.set(Math.cos(t), 0.1, Math.sin(t));
        Gt.burst('glass', b, c.clone().multiplyScalar(26 * (0.4 + k)), 60, 12, { r: 9 });
        if (F < 210) Bd.blast(b, 11 + 7 * k, 20 + 34 * k, c.clone());
      }
    }
    if (!w.q) {
      /* the nearest houses do not only lose their fronts */
      w.q = 1;
      const seen = new Set(),
        L = [];
      for (let x = -150; x <= 150; x += 60)
        for (let z = -150; z <= 150; z += 60)
          for (const o of City.near(p.x + x, p.z + z)) {
            const id = o[7] && o[0] + '|' + o[1];
            if (!o[7] || o[7] === City.px || o[6] > 0 || seen.has(id)) continue;
            seen.add(id);
            const l = Math.hypot(o[0] - p.x, o[1] - p.z);
            if (l < 150 + o[11] * 0.5 && o[4] > p.y - 60) L.push([l, o]);
          }
      L.sort((x, y) => x[0] - y[0]);
      L.slice(0, 16).forEach(([l, o]) => Q.push({ t: G.t - Math.log(1 - Math.min(0.9, l / 470)) / 1.75 + 0.04, x: o[0], z: o[1], h: o[4], l, p }));
      Q.sort((x, y) => x.t - y.t);
      pay(30);
    }
    if (w.t > 2.6) Hr.pu = null;
  };
  /* houses he has gone through: none of them stays as it was. Each comes down, storey after storey, as soon as there is room for one more */
  const OW = new Map();
  let ot = 0;
  /* the house in whose walls this place lies, whether anything is left there or not */
  const houseAt = (x, y, z) => {
    const w = Bd.where(x, y, z);
    if (w) return w.B;
    for (let i = Bd.L.length - 1; i >= 0; i--) {
      const B = Bd.L[i],
        dx = x - B.x,
        dz = z - B.z;
      if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue;
      if (Math.abs(dx * B.c + dz * B.s) < B.w / 2 + 2.5 && Math.abs(-dx * B.s + dz * B.c) < B.d / 2 + 2.5 && y > B.y0 - 2 && y < B.y0 + B.h + 3) return B;
    }
    return null;
  };
  Hr.houseAt = houseAt;
  const owe = (B, y, n) => {
    if (!B || B.gone) return;
    Hl.house(B, y);
    const e = OW.get(B);
    if (e) return void (e.n = Math.min(3, e.n + 0.2));
    if (OW.size < 60) OW.set(B, { n: 3, t: G.t + 0.05, y, x: n.x, z: n.z, i: 0 });
  };
  const owes = (dt) => {
    if (!OW.size || (ot -= dt) > 0) return;
    ot = 0.05;
    let m = 0;
    for (const [B, e] of OW) {
      if (e.t > G.t) continue;
      if (e.n <= 0 || !B.left || B.left < B.n0 * 0.12 || G.t - e.t > 9) {
        OW.delete(B);
        continue;
      }
      if (m++ > 1) break;
      e.n--;
      const l = Math.hypot(e.x, e.z) || 1,
        x = e.x / l,
        z = e.z / l,
        /* first where he went through, then further down */
        y = Math.max(B.y0 + 2, e.i ? B.y0 + B.h * (e.i > 1 ? 0.12 : 0.4) : Math.min(e.y, B.y0 + B.h * 0.8));
      e.i++;
      e.t = G.t + 0.55 + Math.random() * 0.3;
      if (Fw.can(B)) {
        Fw.fell(B, y, x, z, 0.42 + 0.2 * e.i, 0.7 + 0.3 * e.i);
        if (B.F) Fw.noteHit(B.F, x, z, 0.045);
      } else {
        const r = clamp(Math.max(B.w, B.d) * 0.55, 8, 24);
        b.set(B.x, B.hou ? B.y0 + B.h * 0.5 : y, B.z);
        c.set(x, 0.15, z);
        Bd.blast(b, r, 52, c.clone());
        Bd.poke(b.clone(), c.clone().multiplyScalar(170), 320, 5, 1);
        B.chk = 1;
      }
      pay(2);
    }
  };
  Hr.owe = owe;
  /* the point: first it draws, then for a moment there is nothing at all, then it bursts */
  const WR = 125;
  /* everything round p is drawn to it: loose pieces, cars, tanks, aircraft, the other one, and the fronts of the houses. w keeps the beat */
  const suck = (w, p, R, k, dt, tint) => {
    Bd.pull(p, R, 190 * k + 30, dt, 14);
    for (const c0 of Cars.D) {
      a.set(p.x - c0.x, p.y - c0.y, p.z - c0.z);
      const d0 = a.length();
      if (d0 > R) continue;
      if (!c0.mode) (c0.vx = c0.dx * c0.sp), (c0.vz = c0.dz * c0.sp), (c0.vy = c0.vy || 0);
      c0.mode = 1;
      c0.sl = 0;
      const q = ((60 * k * dt) / (d0 || 1)) * (1.2 - d0 / R);
      c0.vx += a.x * q - a.z * q * 0.4;
      c0.vy += (a.y / (d0 || 1)) * 42 * k * dt * (1.2 - d0 / R) + 7 * dt;
      c0.vz += a.z * q + a.x * q * 0.4;
      c0.wx += rn() * 3 * dt;
      c0.wz += rn() * 3 * dt;
    }
    for (const s of Ic.L) if (s && !s.dead && s.p.distanceTo(p) < R * 2.4) s.v.addScaledVector(a.copy(p).sub(s.p).normalize(), 150 * k * dt);
    for (const t of Tk.L) if (!t.dead) {
      a.copy(p).sub(t.p).setY(0);
      const l = a.length();
      if (l < R && l > 7) t.p.addScaledVector(a.divideScalar(l), 16 * k * dt), (t.rock = 1);
    }
    Bo.pull(p, R * 1.2, k, dt);
    Du.pull(p, R, 75 * k, dt);
    if ((w.fk = (w.fk || 0) - dt) < 0) (w.fk = 0.25), Str.strike(p, R * 0.6, 0.12, V3(0, 7, 0));
    /* it tears at the houses round it: pieces of their fronts come off towards it */
    if ((w.b -= dt) <= 0) {
      w.b = 0.085;
      for (let i = 0; i < 2; i++) {
        d.set(rn(), rn() * 0.7 - 0.1, rn()).normalize();
        const L = ray(p, d, R * 0.85, w0);
        if (!L) continue;
        c.copy(d).negate();
        Bd.poke(w0.clone().addScaledVector(d, 0.8), c.clone().multiplyScalar(80), 230, 2.4 + k, 1);
        Bd.blast(w0, 8 + 3 * k, 14 + 14 * k, c.clone());
        Gt.burst('stone', w0, c.clone().multiplyScalar(45), 26, 9, { r: 3 });
        pay(1.2);
      }
      for (let i = 0; i < 5; i++) {
        d.set(rn(), rn(), rn()).normalize();
        const q = rnd(R * 0.16, R * 0.56);
        b.copy(p).addScaledVector(d, q);
        if (b.y < gnd(b.x, b.z)) continue;
        Fx.emit({ p: b.clone(), v: d.clone().multiplyScalar(-q * 1.9).add(V3(-d.z * 24, 0, d.x * 24)), s: 0.05, type: 2, life: 0.5, a: 1.1, c: tint ? [0.25, 0.6, 1.5] : [1, 0.72, 0.34], drag: 0, streak: 0.03 });
        if (i < 2) Fx.emit({ p: b.clone(), v: d.clone().multiplyScalar(-q * 1.2).add(V3(-d.z * 16, 0, d.x * 16)), s: 2, gs: -0.8, type: 0, life: 0.85, a: 0.22, c: [0.44, 0.42, 0.39], drag: 0 });
      }
      if ((w.s -= 0.085) <= 0) (w.s = 0.34), Snd.at?.('tear', p, G.cam.position, 0.55 + 0.4 * k, 0.35 + 0.35 * (w.t / w.T));
    }
  };
  const well = (dt) => {
    const w = Hr.well;
    if (!w) return void (core.visible = false);
    w.t += dt;
    const p = w.p;
    core.visible = true;
    core.position.copy(p);
    core.rotation.y += dt * 2;
    core.lookAt(G.cam.position);
    if (w.t < w.T) {
      const k = ss(0, 0.9, w.t),
        r = (2.2 + 4.6 * k + 0.25 * Math.sin(G.t * 31)) * 1;
      core.scale.setScalar(r);
      core.userData.u.uP.value = 0.5 + 0.9 * k;
      Bl.shake = Math.max(Bl.shake || 0, 0.55 * k * ss(600, 60, p.distanceTo(S.pos)));
      suck(w, p, WR, k, dt, 0);
      return;
    }
    const e = w.t - w.T;
    if (e < 0.2) {
      /* the breath before it */
      core.scale.setScalar(6.8 * Math.max(0.02, 1 - e / 0.2));
      core.userData.u.uP.value = 2 + e * 20;
      Bd.pull(p, WR, 420, dt, 0);
      return;
    }
    Hr.well = null;
    for (const g of [...GR, ...TH]) (g.c.held = 0), g.c.of && (g.c.of.air = 0);
    GR.length = TH.length = 0;
    core.visible = false;
    Bl.big(p.clone(), V3(0, 4, 0), 2.6);
    Rx.strike(p.clone(), V3(0, -60, 0), 3);
    wave(p, 330, 1.1, [2.8, 2, 1], 1.8);
    wave(p, 150, 0.5, [3.4, 3, 2.4], 1.6);
    Gs.shock?.(p, 170);
    for (const [q, v] of [['boom', 1.4], ['impact', 1.2], ['rubble', 0.9]]) Snd.play(q, v, 0.62);
    Bl.shake = S.shake = 2;
    Hr.zoom = 0.6;
    smash(p.clone(), UP.clone(), 44, 2.3);
    harm(p, 105, 2.4);
    Cars.blast?.(p, 60, 55);
    if (p.y - gnd(p.x, p.z) < 30) Gd.crater(p.clone().setY(gnd(p.x, p.z)), 16, 4);
    const seen = new Set();
    let m = 0;
    for (let x = -60; x <= 60; x += 60)
      for (let z = -60; z <= 60; z += 60)
        for (const o of City.near(p.x + x, p.z + z)) {
          const id = o[7] && o[0] + '|' + o[1];
          if (!o[7] || o[7] === City.px || o[6] > 0 || seen.has(id)) continue;
          seen.add(id);
          const l = Math.hypot(o[0] - p.x, o[1] - p.z);
          if (l < 62 + o[11] && m++ < 7) Q.push({ t: G.t + 0.05 + l / 300, x: o[0], z: o[1], h: o[4], l, p: p.clone() });
        }
    Q.sort((x, y) => x.t - y.t);
  };
  /* the great one: the ground under a circle of streets jumps, and what stands on it falls one after the other as the wave goes by */
  const Q = [];
  const doom = (p) => {
    const R = 210;
    Bl.big(p.clone().setY(p.y + 4), V3(0, 6, 0), 3.4);
    Rx.strike(p.clone(), V3(0, -300, 0), 4);
    Gd.crater(p, 24, 6);
    wave(p, 420, 1.5, [1.2, 1.1, 1], 1.6);
    wave(p, 230, 0.8, [3, 1.8, 0.9], 1.2);
    Gs.shock?.(p, 200);
    for (const [q, e] of [['boom', 1.4], ['rubble', 1], ['impact', 1.2]]) Snd.play(q, e, 0.6);
    Bl.shake = S.shake = 2.2;
    smash(p.clone().setY(p.y + 3), UP.clone(), 30, 2);
    harm(p, 260, 3);
    Cars.blast?.(p, 80, 60);
    const seen = new Set();
    for (let x = -R; x <= R; x += 60)
      for (let z = -R; z <= R; z += 60)
        for (const o of City.near(p.x + x, p.z + z)) {
          const id = o[7] && o[8] + '|' + o[0] + '|' + o[1];
          if (!o[7] || o[7] === City.px || o[6] > 0 || seen.has(id)) continue;
          seen.add(id);
          const l = Math.hypot(o[0] - p.x, o[1] - p.z);
          if (l < R + o[11]) Q.push({ t: G.t + l / 260, x: o[0], z: o[1], h: o[4], l, p });
        }
    Q.sort((x, y) => x.t - y.t);
    for (const o of Br.near(p.x, p.z, 160)) Q.push({ t: G.t + Math.hypot(o.cx - p.x, o.cz - p.z) / 260, o, p, l: 1 });
  };
  const doomStep = () => {
    let n = 0;
    for (let i = 0; i < Q.length && n < 3; i++) {
      const e = Q[i];
      if (e.t > G.t) continue;
      Q.splice(i--, 1);
      n++;
      if (e.o) {
        a.set(e.o.cx, Math.min(e.o.cy, GY + 14), e.o.cz);
        Br.hit(e.o, a.clone(), 14, a.clone().sub(e.p).setY(8).normalize().multiplyScalar(90), 3);
        continue;
      }
      const dx = (e.x - e.p.x) / (e.l || 1),
        dz = (e.z - e.p.z) / (e.l || 1),
        k = 1.5 * ss(250, 20, e.l) + 0.35;
      b.set(e.x - dx * 4, GY + Math.min(9, (e.h - GY) * 0.35), e.z - dz * 4);
      c.set(dx, 0.1, dz);
      Bd.blast(b, 16 + 10 * k, 60 * k, c.clone());
      Bd.poke(b.clone(), c.clone().multiplyScalar(170 * k), 300, 4, 1);
      const w = Bd.where(b.x, b.y, b.z) || Bd.where(e.x, b.y, e.z);
      if (w && Fw.can(w.B)) {
        Fw.fell(w.B, b.y, dx, dz, 0.5 * k, 1.6 * k);
        if (w.B.F) Fw.noteHit(w.B.F, dx, dz, 0.05);
      }
      if (i % 2) Snd.at?.('boom', b, G.cam.position, 0.6, 0.7 + Math.random() * 0.4);
    }
  };

  /* ================= getting in and out ================= */
  Hr.prep = () => {
    const me = build(),
      ot = build(Bo.CLOTH);
    ot.g.visible = false;
    ot.CORE.color.setRGB(7, 0.8, 1.4);
    ot.HOT.color.setRGB(9, 1.6, 0.7);
    BODY = [me, ot];
    Object.assign(M, me.M);
    Hr.g = me.g;
    arcs = [Mv.arc([0.35, 0.8, 1.9], -0.2, -0.46, 0.16, 0.8), Mv.arc([0.35, 0.8, 1.9], -0.2, -0.46, 0.16, 0.8), Mv.arc([0.35, 0.8, 1.9], -0.2, -0.52, 0.18, 0.9)];
    me.gh = ghost = Mv.ghost(me.g, [0.25, 0.7, 1.9], 6, 0.3);
    ot.gh = Mv.ghost(ot.g, [2.1, 0.25, 0.3], 6, 0.3);
    Mv.darkMake();
    eyeMake();
    clockMake();
    Hr.mHot = me.HOT;
    Hr.mCore = me.CORE;
    fxMake();
    Hr.cape = capeMake();
    Tk.prep();
    /* what the other experiments share with him */
    Hr.kit = { build, pose, POSE, wave, smash, ray, solid, gnd, boomS, beam: () => beamMake(1), ball: () => ballMake(1), domes: () => domes, M, waves, crack, wallOf, wallHit, still: () => { for (const m of ring) (m.userData.w = null), (m.visible = false); } };
    Bo.prep();
  };
  Hr.begin = () => {
    Hr.wear(Hr.one);
    Hr.on = 1;
    Hr.up = Hr.frz = Hr.gp = 0;
    Hr.wd = null;
    const g = Math.max(City.top(S.pos.x, S.pos.z), 0) + 130;
    S.pos.y = Math.max(150, g);
    Hr.yaw = (-S.hdg() * Math.PI) / 180;
    Hr.pit = -0.12;
    Hr.v = V3();
    Hr.dead = 0;
    Hr.hp = 100;
    Hr.ult = 35;
    Hr.ult2 = 60;
    Hr.cd = {};
    Hr.act = null;
    Hr.ht = -99;
    Hr.wt = 14;
    Hr.kr = {};
    Hr.cut = 1;
    Hr.tilt = Hr.tiltv = 0;
    Hr.lean = Hr.leanv = 0;
    Q.length = O.length = 0;
    Fj.view = 1;
    Fj.mx = Fj.my = 0;
    Fj.mg = 0;
    Hr.g.visible = Hr.cape.m.visible = true;
    Hr.capeNew = 1;
    Fj.ac.g.visible = false;
    Hr.sin = Hr.sinT = 0;
    Hr.ch = Hr.chT = 0;
    Hr.ml = null;
    Hr.ex = Hr.ey = Hr.mv = Hr.ft = 0;
    Hr.ck = 1;
    Hr.stop = Hr.sk = 0;
    Hr.lz = Hr.lm = Hr.inv = Hr.nx = Hr.fu = 0;
    Hr.jt = -9;
    Hr.ao = Hr.vb = Hr.hv = Hr.lp = null;
    if (eye) eye.visible = false;
    Hr.puffOff();
    Hr.tp = {};
    Fx.uStp.value = 0;
    Bo.begin();
    Tk.begin();
    ui().hidden = false;
  };
  Hr.end = () => {
    if (!Hr.on) return;
    /* what hung round him or was on its way is free again: a helicopter is used again in the next game, and it does nothing while it is held */
    for (const g of [...GR, ...TH]) (g.c.held = 0), g.c.of && (g.c.of.held = g.c.of.air = 0);
    GR.length = TH.length = 0;
    Hl.end();
    Hr.on = Hr.stop = Hr.sk = 0;
    Fx.uStp.value = 0;
    document.body.classList.remove('hrF');
    Fj.hero = 0;
    Fj.view = 0;
    Fj.mg = 0;
    Hr.g.visible = Hr.cape.m.visible = false;
    for (const q of [...arcs, ghost]) q.off();
    Mv.darkOff();
    Bo.end();
    lock(0);
    for (const m of [...beams, core, dome, dome.userData.floor, ball, ...ring, ...pow]) m.visible = false;
    Hr.well = Hr.dom = Hr.ao = Hr.vb = Hr.hv = null;
    if (eye) eye.visible = false;
    Hr.inf = Hr.ia = 0;
    Hr.vc = null;
    Hr.puffOff();
    if (Hr.lp) (Hr.lp = null), !Wd.on && (G.u.uNb.value.w = 0);
    if (shell) shell.visible = false;
    for (const m of ring) m.userData.w = null;
    Q.length = O.length = 0;
    Tk.end();
    ui().hidden = HB.hidden = true;
    Hr.pu = null;
    OW.clear();
  };
  Hr.hurt = (n, p, thru) => {
    if (Hr.inf > 0 && !thru && Hr.on && !Hr.dead) return void Hr.touch(p);
    if (Hr.dead || !Hr.on || Hr.inv > 0 || (Hr.act?.k === 'seize' && Hr.act.st)) return;
    /* in the middle of a great blow nothing stops him */
    const k = (Hr.act?.k === 'fall' || Hr.act?.k === 'dash' ? 0.25 : 1) * (Hr.up > 0 && n < 50 ? 0.6 : 1);
    Hr.hp -= n * 15 * k;
    Mv.kick(NOW, Math.min(1.2, 0.3 + n * 0.5));
    Hl.took(n * k);
    Hr.ht = G.t;
    Hr.red = 1;
    S.shake = Math.max(S.shake || 0, 0.5 + n * 0.4);
    if (p) Hr.v.addScaledVector(a.copy(S.pos).sub(p).normalize(), 14 * Math.min(1.5, n) * k);
    for (let i = 0; i < 16; i++) Fx.emit({ p: S.pos.clone().add(V3(rn(), rn(), rn())), v: V3(rn() * 30, rn() * 30, rn() * 30), s: 0.02, type: 2, life: 0.3 + Math.random() * 0.5, a: 1.6, c: [1, 0.72, 0.36], drag: 1, streak: 0.02 });
    Snd.play('impact', 0.5, 1.2);
    if (Hr.hp <= 0) {
      Hr.hp = 0;
      Hl.died();
      Hr.dead = 1e-3;
      Fj.dead = 1e-3;
      Hr.act = null;
      beams.forEach((m) => (m.visible = false));
      Snd.play('tear', 0.7, 0.8);
    }
  };

  /* the mouse is caught with the first click and let go with Esc. Where a page may not catch it, he steers with where it points, as before */
  const lock = (on) => {
    const v = document.getElementById('view');
    try {
      if (on) {
        if (!document.pointerLockElement) v.requestPointerLock?.()?.catch?.(() => {});
      } else if (document.pointerLockElement) (Hr.let = 1), document.exitPointerLock();
    } catch {}
  };
  Hr.lock = lock;
  addEventListener('mousemove', (e) => {
    if (!Hr.on) return;
    /* a page that may not catch the mouse: its movement turns him all the same, and at the edge of the picture he goes on turning */
    Hr.ex = (e.clientX / innerWidth) * 2 - 1;
    Hr.ey = 1 - (e.clientY / innerHeight) * 2;
    Hr.ml ??= [0, 0];
    /* a button let go outside the picture */
    if (!(e.buttons & 2)) Hr.lz = 0;
    /* some mice throw one mad number now and then */
    if (Math.abs(e.movementX) < 600 && Math.abs(e.movementY) < 600) (Hr.ml[0] += e.movementX), (Hr.ml[1] += e.movementY);
  });
  addEventListener('mousedown', (e) => {
    const lk = !!document.pointerLockElement;
    if (!Hr.on || !(lk || e.target?.id === 'view')) return;
    /* a menu or a pause is not a fight */
    if (!(Hr.sy > performance.now() - 500)) return;
    if (e.button === 0) (Hr.lm = 1e-3), jab();
    if (e.button === 2) Hr.lz = 1;
  });
  addEventListener('mouseup', (e) => {
    if (!Hr.on) return;
    if (e.button === 0) Hr.lm = 0;
    if (e.button === 2) Hr.lz = 0;
  });
  /* ================= E: cars rise from the street and hang round him; once more, they fly where he looks ================= */
  const GR = [],
    TH = [];
  /* the traffic near by becomes real cars, each one by itself */
  const street = (x, z) => {
    Cars.near(x, z, 200);
  };
  Hr.street = street;
  const grab = () => {
    if (GR.length || Hr.act?.k === 'fall') return;
    ray(EY, AIM, 260, w0);
    street(S.pos.x + (w0.x - S.pos.x) * 0.5, S.pos.z + (w0.z - S.pos.z) * 0.5);
    const L = [];
    for (const q of Cars.D) {
      if (q.dead || q.held) continue;
      const l = Math.min(Math.hypot(q.x - S.pos.x, q.y - S.pos.y, q.z - S.pos.z), Math.hypot(q.x - w0.x, q.z - w0.z) + 20);
      if (l < 150) L.push([l, q]);
    }
    L.sort((x, y) => x[0] - y[0]);
    /* what flies and what shoots comes first: fighters, helicopters, tanks. Shells and missiles are caught out of the air */
    const near = (x, y, z, R) => Math.min(Math.hypot(x - S.pos.x, y - S.pos.y, z - S.pos.z), Math.hypot(x - w0.x, y - w0.y, z - w0.z) + 20) < R,
      take = (o, p, k, hurt) => {
        o.held = 1;
        GR.push({ c: { of: o, k, hurt, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, get x() { return p.x; }, set x(v) { p.x = v; }, get y() { return p.y; }, set y(v) { p.y = v; }, get z() { return p.z; }, set z(v) { p.z = v; }, get dead() { return !!(o.dead || o.fall); }, set held(v) { o.held = v; } }, t: 0, a: rnd(0, TAU) });
      };
    for (const s of Ic.L) if (s && !s.dead && !s.held && GR.length < 3 && near(s.p.x, s.p.y, s.p.z, 420)) take(s, s.p, 'jet', () => down(s));
    for (const o of Ft.H) if (o.on && !o.fall && !o.o && !o.held && GR.length < 4 && near(o.x, o.y, o.z, 320)) take(o, o, 'heli', (p) => Ft.down(o, V3(rn() * 20, 10, rn() * 20), p));
    for (const t of Tk.L) if (!t.dead && !t.held && GR.length < 5 && near(t.p.x, t.p.y, t.p.z, 220)) take(t, t.p, 'tank', (p) => ((t.p.y = Math.max(t.p.y, gnd(t.p.x, t.p.z))), t.dead || tankHurt(t, 9, p)));
    for (let i = Tk.S.length - 1; i >= 0; i--) {
      const s = Tk.S[i];
      if (s.p.distanceTo(S.pos) > 260 || GR.length > 7) continue;
      Tk.S.splice(i, 1);
      const o = { p: s.p.clone() };
      take(o, o.p, 'shell', () => {});
    }
    for (const m of Rx.M)
      if (m.tgt === Ic.me && m.p.distanceTo(S.pos) < 420) {
        /* a missile is sent where he looks */
        const e = w0.clone();
        m.tgt = { p: e, v: V3() };
        m.v.copy(AIM).multiplyScalar(Math.max(300, m.v.length()));
        wave(m.p.clone(), 16, 0.25, [1.4, 1, 0.5], 1);
      }
    for (const [, q] of L.slice(0, 7 - GR.length)) {
      if (!q.mode) (q.vx = q.dx * q.sp), (q.vz = q.dz * q.sp);
      q.held = 1;
      q.mode = 1;
      GR.push({ c: q, t: 0, a: rnd(0, TAU) });
    }
    if (!GR.length) return void Snd.click();
    Hr.gt = 0;
    boomS(0.45, 1.5);
    wave(S.pos, 40, 0.4, [1.4, 1, 0.5], 0.7);
  };
  const fling = () => {
    if (!GR.length) return;
    GR.forEach((g, i) => {
      g.c.held = 0;
      if (g.c.of) g.c.of.air = 1;
      d.set(rn(), rn(), rn()).multiplyScalar(i ? 0.07 : 0);
      d.add(AIM).normalize();
      g.v = d.clone().multiplyScalar(230 - i * 14);
      g.t = -i * 0.05;
      TH.push(g);
    });
    GR.length = 0;
    if (!Hr.act) Hr.act = { k: 'throw', t: 0, T: 0.45, d: 1 };
    boomS(0.9, 1.05);
    wave(S.pos, 60, 0.35, [1.5, 1.1, 0.6], 1);
    Bl.shake = Math.max(Bl.shake || 0, 0.7);
  };
  const freight = (dt, dw = dt) => {
    if (GR.length) {
      Hr.gt += dt;
      GR.forEach((g, i) => {
        const q = g.c;
        if (q.dead) return;
        const t = G.t * 1.1 + (i / GR.length) * TAU;
        a.copy(S.pos).addScaledVector(S.F, (q.of && q.k !== 'shell' ? 17 : 7.5) + 2 * Math.sin(t * 0.7)).addScaledVector(S.R, Math.cos(t) * (q.of && q.k !== 'shell' ? 21 : 8)).addScaledVector(UP, 1.5 + Math.sin(t) * (q.of && q.k !== 'shell' ? 11 : 4.6));
        a.x -= q.x;
        a.y -= q.y;
        a.z -= q.z;
        const l = a.length(),
          k = Math.min(9, 260 / (l + 1));
        q.vx = a.x * k + Hr.v.x;
        q.vy = a.y * k + Hr.v.y;
        q.vz = a.z * k + Hr.v.z;
        /* pulled through walls it would hang there: near him it goes where it is wanted */
        if (l < 60 || q.of || Hr.gt > 1.2) (q.x += q.vx * dt), (q.y += q.vy * dt), (q.z += q.vz * dt), (q.vx = q.vy = q.vz = 0);
        q.wx = Math.sin(t) * 0.8;
        q.wz = Math.cos(t) * 0.8;
        if (q.k === 'shell') Fx.emit({ p: V3(q.x, q.y, q.z), s: 1.3, type: 4, life: 0.05, a: 1.2, c: [1, 0.55, 0.2], drag: 0 });
        else if (q.k === 'jet' || q.k === 'heli') q.of.v?.set?.(0, 0, 0);
        q.mode = 1;
        q.sl = 0;
      });
    }
    dt = dw;
    for (let i = TH.length - 1; i >= 0; i--) {
      const g = TH[i],
        q = g.c;
      g.t += dt;
      if (g.t < 0) {
        q.vx = q.vz = 0;
        q.vy = 0.2;
        continue;
      }
      g.v.y -= 6 * dt;
      const n = Math.max(1, Math.ceil((g.v.length() * dt) / 3));
      let hit = 0;
      a.set(q.x, q.y + 0.7, q.z);
      for (let j = 0; j < n && !hit; j++) {
        a.addScaledVector(g.v, dt / n);
        if (solid(a.x, a.y, a.z) || a.y < gnd(a.x, a.z) + 0.3) hit = 1;
        for (const s of Ic.L) if (s && s !== q.of && !s.dead && !s.air && !s.held && s.p.distanceToSquared(a) < 260) hit = 1;
        for (const t of Tk.L) if (t !== q.of && !t.dead && !t.air && !t.held && Math.hypot(t.p.x - a.x, t.p.y + 1.4 - a.y, t.p.z - a.z) < 5) hit = 1;
        if (Bo.live && Bo.gap(a) < 5) hit = 1;
      }
      q.x = a.x;
      q.y = a.y - 0.7;
      q.z = a.z;
      q.vx = q.vy = q.vz = 0;
      q.wx = 9;
      q.wy = 4;
      q.mode = 1;
      q.sl = 0;
      if (q.k === 'shell') Fx.emit({ p: a.clone(), s: 2.4, type: 4, life: 0.05, a: 1.3, c: [1, 0.6, 0.25], drag: 0 });
      if (!hit && g.t < 4) continue;
      TH.splice(i, 1);
      if (!hit) {
        if (q.of) q.of.held = q.of.air = 0;
        continue;
      }
      const p = a.clone(),
        v = g.v.clone().normalize();
      const tk = q.of,
        big = q.k === 'jet' ? 1.35 : q.k === 'shell' ? 0.8 : 1;
      smash(p, v, tk ? 22 * big : 15, tk ? 1.5 : 1.05);
      Bl.boom(p.clone(), tk ? 26 * big : 15, {});
      if (tk) Rx.blast(p.clone(), V3(0, 8, 0), 14), Gs.shock?.(p, 110), (Bl.shake = Math.max(Bl.shake || 0, 1.2));
      Rx.strike(p.clone(), g.v, 0.8);
      Snd.at?.('boom', p, G.cam.position, 1, 0.95);
      Snd.at?.('crunch', p, G.cam.position, 1, 0.8);
      q.vx = v.x * -9 + rn() * 8;
      q.vy = 7;
      q.vz = v.z * -9 + rn() * 8;
      if (tk) (tk.held = tk.air = 0), tk.dead || q.hurt(p);
      else Cars.wreck?.(q, 40);
    }
  };

  /* ================= every picture ================= */
  Hr.step = (dt, keys) => {
    K = keys;
    if (!(dt > 0)) return;
    Hr.sy = performance.now();
    Hr.inv = Math.max(0, (Hr.inv || 0) - dt);
    for (const k in Hr.cd) Hr.cd[k] = Math.max(0, Hr.cd[k] - dt);
    Hr.red = Math.max(0, (Hr.red || 0) - dt * 1.8);
    /* he looks where the mouse goes, at once; the cross stays in the middle */
    const dz = (v, z) => (Math.abs(v) < z ? 0 : ((Math.abs(v) - z) / (1 - z)) * Math.sign(v));
    if (!Hr.dead) {
      const lk = document.pointerLockElement === document.getElementById('view');
      if (Hr.ml) {
        /* the mouse is held: every bit of it turns him at once, as in a shooter */
        Hr.yaw -= Hr.ml[0] * 0.00215;
        Hr.pit = clamp(Hr.pit - Hr.ml[1] * 0.00195, -1.45, 1.4);
        Hr.mv = Hr.mv * 0.8 + Hr.ml[0] * 0.2 || 0;
        Hr.ml[0] = Hr.ml[1] = 0;
      }
      Fj.mx = Fj.my = 0;
      const gx = lk ? 0 : dz(Hr.ex || 0, 0.8),
        gy = lk ? 0 : dz(Hr.ey || 0, 0.8);
      Hr.yaw -= gx * 2.6 * dt;
      Hr.pit = clamp(Hr.pit + gy * 1.5 * dt, -1.45, 1.4);
      if (K.ArrowLeft) Hr.yaw += 1.9 * dt;
      if (K.ArrowRight) Hr.yaw -= 1.9 * dt;
      if (K.ArrowUp) Hr.pit = Math.min(1.25, Hr.pit + 1.3 * dt);
      if (K.ArrowDown) Hr.pit = Math.max(-1.35, Hr.pit - 1.3 * dt);
    }
    E.set(Hr.pit, Hr.yaw, 0, 'YXZ');
    S.q.setFromEuler(E);
    S.basis();
    M.head.updateWorldMatrix(true, false);
    EY.set(0, 0.174, -0.11).applyMatrix4(M.head.matrixWorld);
    if (G.cam) AIM.set(Fj.mx || 0, Fj.my || 0, 0.5).unproject(G.cam).sub(G.cam.position).normalize();
    /* the line of sight starts at the camera, his eyes are somewhere else: both meet on what is aimed at */
    if (!Hr.dead) {
      const D = ray(G.cam.position, AIM, 1600, w0) || 1600;
      if (D > 12) AIM.copy(w0).sub(EY).normalize();
    }
    hold(dt);
    if (Hr.dead) return lie(dt);
    const dw = Hr.stop > 0 ? dt * Hr.WK : dt;
    /* breath: left in peace for a while, he is whole again */
    if (G.t - Hr.ht > 5) Hr.hp = Math.min(100, Hr.hp + dt * 9);
    if (Hr.up > 0) {
      Hr.up = Math.max(0, Hr.up - dt);
      Hr.hp = Math.min(100, Hr.hp + dt * 7);
      /* one sees it on him: small lightning runs over his body, and the air moves away in rings */
      for (let i = 0; i < 2; i++) {
        a.set(rn(), rn() * 1.3, rn()).normalize();
        Fx.emit({ p: S.pos.clone().addScaledVector(a, 0.55), v: Hr.v.clone().add(V3(rn() * 7, 2 + rn() * 7, rn() * 7)), s: 0.018, type: 2, life: 0.14 + Math.random() * 0.12, a: 1.9, c: Hr.one ? [2.6, 0.7, 0.4] : i ? [2.4, 2.2, 1.5] : [1.2, 1.9, 2.8], drag: 0, streak: 0.04 });
      }
      if ((Hr.uq = (Hr.uq || 0) - dt) < 0) (Hr.uq = 0.8), wave(S.pos, 13, 0.5, Hr.one ? [1.6, 0.5, 0.4] : [0.9, 1.1, 1.4], 0.8);
      if (!Hr.up) Snd.play('tear', 0.4, 1.6);
    }
    Hr.ult = Math.min(100, Hr.ult + dt * 0.55);
    Hr.ult2 = Math.min(100, Hr.ult2 + dt * 0.8);
    for (const [k] of kit()) {
      if (K[k] && !Hr.kr[k]) use(k);
      Hr.kr[k] = !!K[k];
    }
    /* a direction pressed twice: he is somewhere else, and nothing hits him on the way */
    for (const [k, v, m] of [['w', S.F, 1], ['s', S.F, -1], ['d', S.R, 1], ['a', S.R, -1]]) {
      if (K[k] && !Hr.kr[k]) {
        if (G.t - (Hr.tp[k] || -9) < 0.28) (Hr.tp[k] = -9), dodge(v.clone().multiplyScalar(m));
        else Hr.tp[k] = G.t;
      }
      Hr.kr[k] = !!K[k];
    }
    /* the left button is still down after the first blow: he winds up */
    if (Hr.lm > 0) {
      Hr.lm += dt;
      if (Hr.lm > 0.3 && (!Hr.act || Hr.act.k === 'jab')) Hr.act = { k: 'wind', t: 0, T: 99 };
      if (Hr.act?.k === 'wind') Hr.fu = Math.min(1, Hr.act.t / 0.9);
    } else if (Hr.act?.k === 'wind') {
      const c0 = Hr.fu;
      Hr.act = null;
      Hl.skill('fist');
      DO.punch(0.35 + 0.65 * c0);
    }
    if (Hr.nx && !Hr.act) jab();
    move(dt);
    walls(dt);
    act(dt);
    gust(dw);
    owes(dt);
    freight(dt, dw);
    orbs(dw);
    well(dw);
    zone(dw);
    doomStep();
    waves(dt);
    infinity(dt);
    Tk.step(dw);
    law(dw);
    body(dt);
    charge();
    rays();
    Bo.step(dw);
    /* with nobody to fight his edges have to move all the same */
    if (Hr.one && Bo.bf !== G.t) Bo.arms(dw);
    if ((Hr.chT -= dw) < 0) Hr.ch = 0;
    Hr.chk = Math.max(0, (Hr.chk || 0) - dt * 5);
    if (Hr.capeNew) (Hr.capeNew = 0), Hr.cape.reset();
    Hr.cape.step(dt);
    Hr.cape.set();
  };
  const lie = (dt) => {
    if (GR.length) {
      for (const g of GR) g.c.held = 0;
      GR.length = 0;
    }
    Hr.stop = 0;
    freight(dt);
    Hr.dead += dt;
    Fj.dead = Hr.dead;
    Hr.v.y -= 14 * dt;
    Hr.v.multiplyScalar(1 - 0.4 * dt);
    a.copy(Hr.v).multiplyScalar(dt).add(S.pos);
    const g = gnd(a.x, a.z) + 0.35;
    if (a.y < g) {
      a.y = g;
      if (Hr.v.y < -18) Bl.boom(a.clone(), 8, {});
      Hr.v.multiplyScalar(0.2);
      Hr.v.y = 0;
    }
    if (!solid(a.x, a.y + 0.5, a.z)) S.pos.copy(a);
    else S.pos.y = Math.max(a.y, g);
    S.vel.copy(Hr.v).addScaledVector(S.F, 0.5);
    pose(POSE.limp, dt, 5);
    Hr.tilt += (-1.35 - Hr.tilt) * Math.min(1, dt * 3);
    set();
    orbs(dt);
    well(dt);
    zone(dt);
    doomStep();
    waves(dt);
    Tk.step(dt);
    Bo.step(dt);
    Hr.cape.step(dt);
    Hr.cape.set();
    if (Hr.dead > 4.2) {
      /* he gets up again. He always does */
      Hr.dead = Fj.dead = 0;
      Hr.hp = 60;
      Hr.ht = G.t - 2;
      Hr.v.set(0, 32, 0);
      wave(S.pos, 60, 0.5, [0.5, 1.6, 2.6], 1);
      for (const m of Rx.M) if (m.tgt === Ic.me) m.tgt = { p: m.p.clone().add(V3(0, 5000, 0)), v: V3() };
    }
  };
  let tr = null,
    brk = 0,
    sonic = 0;
  const move = (dt) => {
    const A = Hr.act,
      fast = !!(K.Shift || K.shift);
    /* Shift: he bursts away faster than sound, wherever he looks. No other key is needed for it */
    /* two gears, as measured: first to 830 km/h, after a second and a half through the sound to 1700. Let go, he stands within a second */
    if (Hr.frz > 0) {
      /* somebody else has stopped the time: he sees everything and can't move a finger */
      Hr.frz -= dt;
      Hr.v.set(0, 0, 0);
      if (Hr.frz <= 0) clock('free', 0.9);
      return;
    }
    if (Hr.gp > 0) {
      /* in ONE's hand (boss.js puts him there) */
      Hr.gp -= dt;
      Hr.v.set(0, 0, 0);
      return;
    }
    Hr.ft = fast ? (Hr.ft || 0) + dt : 0;
    Hr.g1 = fast ? (Hr.g1 || 0) + (1 - (Hr.g1 || 0)) * (1 - Math.exp(-dt * 2)) : 0;
    Hr.g2 = fast && Hr.ft > 1.6 ? (Hr.g2 || 0) + (1 - (Hr.g2 || 0)) * (1 - Math.exp(-dt * 1.2)) : 0;
    let sp = (fast ? Math.max(74, 230 * Hr.g1 + 246 * Hr.g2) : 74) * (Hr.up > 0 ? 1.45 : 1),
      e = 2.35;
    f.set(0, 0, 0);
    r.copy(S.R);
    if (K.w) f.add(S.F);
    if (K.s) f.addScaledVector(S.F, -0.8);
    if (K.d) f.add(r);
    if (K.a) f.sub(r);
    if (K[' ']) f.add(UP);
    if (K.c) f.sub(UP);
    if (fast && f.lengthSq() < 0.01) f.copy(S.F);
    if (f.lengthSq() > 0.01) f.normalize();
    else e = 2.8;
    if (fast && !Hr.fast && !A && f.lengthSq() > 0.5) {
      /* the kick at the start: the air bursts where he stood */
      Hr.v.addScaledVector(f, 24);
      wave(S.pos, 20, 0.3, [0.9, 0.95, 1], 0.8);
      boomS(0.5, 1.35);
      Bl.shake = Math.max(Bl.shake || 0, 0.3);
      const hg = S.pos.y - gnd(S.pos.x, S.pos.z);
      if (hg < 14) {
        Ash.roll?.(S.pos.x, S.pos.z, 4, 14, 22, 1);
        Gt.burst('stone', a.copy(S.pos).setY(S.pos.y - hg + 0.3), V3(0, 7, 0), 60, 12, { r: 3 });
      }
    }
    Hr.fast = fast;
    if (A?.k === 'punch' && A.bo && !A.d) {
      f.copy(Bo.eyeOn()).sub(S.pos);
      const l = f.length();
      f.divideScalar(l || 1);
      sp = Math.min(760, 40 + l * 9);
      e = 16;
      Hr.yaw += Math.atan2(Math.sin(Math.atan2(-f.x, -f.z) - Hr.yaw), Math.cos(Math.atan2(-f.x, -f.z) - Hr.yaw)) * Math.min(1, dt * 9);
      Hr.pit += (Math.asin(clamp(f.y, -1, 1)) - Hr.pit) * Math.min(1, dt * 9);
    } else if (A?.k === 'jab' && A.bo) {
      f.copy(Bo.eyeOn()).sub(S.pos);
      const l = Bo.gap(S.pos);
      f.normalize();
      sp = l > 3.4 ? Math.min(430, 40 + l * 11) : 0;
      e = 20;
      Hr.yaw += Math.atan2(Math.sin(Math.atan2(-f.x, -f.z) - Hr.yaw), Math.cos(Math.atan2(-f.x, -f.z) - Hr.yaw)) * Math.min(1, dt * 7);
      Hr.pit += (Math.asin(clamp(f.y, -1, 1)) - Hr.pit) * Math.min(1, dt * 7);
    } else if (A?.k === 'jab') {
      /* into the air: a step forward with every blow */
      if (A.t < 0.1 && Hr.v.length() < 60) f.copy(AIM), (sp = 90), (e = 9);
    } else if (A?.k === 'seize') {
      f.copy(A.q.p).sub(S.pos);
      const l = f.length();
      f.divideScalar(l || 1);
      if (A.st) (sp = 0), (e = 9);
      else (sp = Math.min(640, 60 + l * 9)), (e = 18);
      const w = A.st ? 0 : 9;
      Hr.yaw += Math.atan2(Math.sin(Math.atan2(-f.x, -f.z) - Hr.yaw), Math.cos(Math.atan2(-f.x, -f.z) - Hr.yaw)) * Math.min(1, dt * w);
      Hr.pit += ((A.st ? 0.04 : Math.asin(clamp(f.y, -1, 1))) - Hr.pit) * Math.min(1, dt * 7);
    } else if (A?.k === 'dash') {
      f.copy(A.n);
      sp = 420;
      e = 16;
    } else if (A?.k === 'slam') {
      f.set(0, -1, 0);
      sp = 420;
      e = 6;
    } else if (A?.k === 'fall') {
      if (A.st === 0) {
        /* up into the sky, over the place */
        f.copy(A.p).setY(Math.max(620, A.p.y + 560)).sub(S.pos);
        const l = f.length();
        f.normalize();
        sp = Math.min(520, l * 2.6);
        e = 5;
        if (l < 25 || A.t > 3) (A.st = 1), (A.t0 = A.t);
      } else if (A.st === 1) {
        sp = 0;
        e = 6;
        if (A.t - A.t0 > 1.15) {
          A.st = 2;
          boomS(1, 0.6);
          wave(S.pos, 120, 0.5, [1, 1, 1], 1.2);
        }
      } else {
        f.copy(A.p).sub(S.pos).normalize();
        sp = 980;
        e = 9;
      }
    }
    Hr.v.lerp(a.copy(f).multiplyScalar(sp), 1 - Math.exp(-dt * e));
    const V = Hr.v.length(),
      n = Math.max(1, Math.ceil((V * dt) / 2.2));
    /* an airliner in his way: he goes in on one side and out on the other */
    if (V > 60) for (const o of Ft.L) {
      if (o.o || o.w > 0 || Math.hypot(o.x - S.pos.x, o.y - S.pos.y, o.z - S.pos.z) > 15 + V * dt) continue;
      Ft.wound(o, o.T, S.pos.clone(), Hr.v.clone().multiplyScalar(0.25));
      boomS(1.1, 0.8);
      S.shake = 1;
      pay(20);
    }
    brk -= dt;
    /* bridges, masts, cranes, ships: made of members, not of rooms */
    if (V > 40 && dt > 0 && St.ram(S.pos, a.copy(Hr.v).multiplyScalar(dt).add(S.pos), 2 + V / 260, c.copy(Hr.v).multiplyScalar(0.5).clone())) {
      S.shake = Math.max(S.shake || 0, 0.5);
      pay(6);
    }
    /* cars and buses in his way fly off to the side, torn open */
    if (V > 9 && dt > 0 && S.pos.y < 60) {
      const q = Cars.ram(S.pos, a.copy(Hr.v).multiplyScalar(dt).add(S.pos), Hr.v, 0.8);
      if (q) (S.shake = Math.max(S.shake || 0, 0.35)), pay(2 * q);
    }
    for (let i = 0; i < n; i++) {
      a.copy(Hr.v).multiplyScalar(dt / n).add(S.pos);
      const g = gnd(a.x, a.z) + 1.05;
      if (a.y < g) {
        if (A?.k === 'fall' && A.st === 2) {
          S.pos.set(a.x, g, a.z);
          Hr.v.set(0, 0, 0);
          Hr.act = null;
          doom(S.pos.clone().setY(g - 1));
          return;
        }
        if (Hr.v.y < -70 || A?.k === 'slam') {
          land(a.setY(g).clone(), -Hr.v.y);
          if (A?.k === 'slam') Hr.act = null;
        }
        a.y = g;
        Hr.v.y = Math.max(0, Hr.v.y);
      }
      if (solid(a.x, a.y, a.z) || solid(a.x, a.y + 0.7, a.z)) {
        const k = V / 330;
        if (V < 30) {
          /* slowly, he only leans on the wall */
          Hr.v.multiplyScalar(0.15);
          break;
        }
        /* fast, there is no wall: he comes out on the other side. It costs him nothing but a little speed */
        if (brk <= 0) {
          brk = 0.02 + 5 / Math.max(60, V);
          b.copy(Hr.v).divideScalar(V);
          Bd.poke(a.clone(), Hr.v.clone().multiplyScalar(0.5), Math.min(330, 120 + V * 0.6), 2 + 1.2 * k, 1);
          Bd.blast(a, 7 + 7 * k, 14 + 26 * k, b.clone());
          for (const o of Br.near(a.x, a.z, 3)) if (Br.at(a.x, a.y, a.z)) (Br.hit(o, a.clone(), 3 + 2 * k, Hr.v.clone().multiplyScalar(0.4), 1.4), Br.bore(o, a.clone(), Hr.v.clone(), 2, 21000));
          Du.push(a, 5 + 4 * k, 26 + 20 * k, 0.7);
          if (V > 90) owe(houseAt(a.x, a.y, a.z), a.y, b);
          Snd.at?.('crunch', a, G.cam.position, 0.8, 0.8 + Math.random() * 0.3);
          S.shake = Math.max(S.shake || 0, 0.35 + 0.3 * k);
          Hr.v.multiplyScalar(0.997);
          pay(2 + 3 * k);
        }
      }
      S.pos.copy(a);
    }
    if (S.pos.y > 3200) S.pos.y = 3200;
    S.vel.copy(Hr.v).addScaledVector(S.F, 0.5);
    S.V = V;
    S.gnd = false;
    /* through the wall of sound: a cone of cloud and a bang */
    if (V > 343 && !sonic) {
      sonic = 1;
      wave(S.pos, 46, 0.42, [0.9, 0.95, 1], 1);
      boomS(0.9, 0.7);
      Bl.shake = Math.max(Bl.shake || 0, 0.7);
      if (S.pos.y - gnd(S.pos.x, S.pos.z) < 130) Gs.shock?.(S.pos, 70);
    }
    if (V < 300) sonic = 0;
    /* flat over the street: whoever stands there is taken along */
    if (V > 90 && S.pos.y - GY < 11) {
      Str.strike(S.pos, 2.6 + V / 75, 0.25 + V / 700, a.copy(Hr.v).multiplyScalar(0.3).clone());
      Du.push(S.pos, 3 + V / 90, V * 0.12, 0.3);
    }
    /* cloud only while he goes through it, and a breath of it while he stays near */
    Hr.cone = Math.max(ss(290, 345, V) * ss(470, 360, V), (Hr.cone || 0) - dt * 1.5);
    if (V > 140) {
      tr ??= Rx.trail(1, { life: 2.2, w: 0.22, gr: 0.5, a: 0.34, step: 5, swirl: 0.6, thin: 0.9 });
      Rx.lay(tr, S.pos, ss(140, 330, V), null);
    } else if (tr) {
      tr.live = 0;
      tr = null;
    }
    /* the air tears past in thin threads: only at the edge of what one sees, never before his face */
    if (V > 260 && Math.random() < dt * 90 * ss(260, 600, V)) {
      const t = Math.random() * TAU,
        q = rnd(5, 15);
      a.copy(Hr.v).divideScalar(V);
      b.copy(S.pos).addScaledVector(a, rnd(20, 60)).addScaledVector(S.R, Math.cos(t) * q).addScaledVector(S.U, Math.sin(t) * q);
      Fx.emit({ p: b.clone(), v: Hr.v.clone().multiplyScalar(0.12), s: 0.018, type: 2, life: 0.22, a: 0.32, c: [0.9, 0.95, 1], drag: 0, streak: 0.03 });
    }
    /* near the street his wind takes the dust along */
    const hg = S.pos.y - gnd(S.pos.x, S.pos.z);
    if (hg < 16 && V > 60 && Math.random() < dt * 40) Fx.emit({ p: V3(S.pos.x + rn() * 5, S.pos.y - hg + 0.4, S.pos.z + rn() * 5), v: V3(Hr.v.x * 0.1 + rn() * 5, 3, Hr.v.z * 0.1 + rn() * 5), s: 1, gs: 4, type: 0, life: 2, a: 0.24, c: [0.55, 0.52, 0.47], drag: 1.1 });
  };
  const land = (p, v) => {
    const k = clamp(v / 300, 0.35, 1.5);
    Gd.crater(p, 7 + 8 * k, 1.6 + 1.9 * k);
    Bl.boom(p.clone(), 12 + 14 * k, {});
    Gt.burst('chunk', p, V3(0, 14, 0), 160 * k, 24, { r: 5, s: 1.2 });
    Gt.burst('stone', p, V3(0, 10, 0), 200 * k, 22, { r: 6 });
    wave(p, 60 + 60 * k, 0.55, [1.2, 1.1, 1], 1.1);
    Gs.shock?.(p, 70 * k + 25);
    Snd.play('boom', 1.1, 0.7);
    Snd.play('rubble', 0.8, 0.9);
    Bl.shake = Math.max(Bl.shake || 0, 0.9 + k);
    smash(p.clone().setY(p.y + 2), UP.clone(), 22 + 16 * k, 0.9 + 0.7 * k);
    /* the houses round the crater are hit at their feet */
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * TAU,
        R = 14 + 14 * k;
      Q.push({ t: G.t + 0.04 + i * 0.012, x: p.x + Math.cos(t) * R, z: p.z + Math.sin(t) * R, h: GY + 20, l: R + 70, p });
    }
  };
  /* what he does with the one he has got hold of */
  const hands = (A, dt) => {
    const q = A.q,
      big = q.k === 5,
      gone = big ? !Bo.live : q.s.dead;
    A.on = 0;
    if (gone || (!A.st && A.t > 2)) return void (Hr.act = null);
    if (!A.st) {
      if (q.p.distanceTo(S.pos) > (big ? 4.5 : 11)) return;
      A.st = 1;
      A.t0 = A.t;
      Hr.v.multiplyScalar(0.05);
      wave(q.p, 40, 0.35, [1.2, 1.1, 1], 1.2);
      boomS(1, 0.9);
      Snd.play('impact', 1.2, 0.6);
      Bl.shake = Math.max(Bl.shake || 0, 1.1);
      if (big) Bo.take();
      else {
        Hr.act = { k: 'jab', i: 2, t: 0.1, T: 0.5, d: 1 };
        q.k === 0 ? down(q.s) : tankHurt(q.s, 9, q.p);
        pay(12);
      }
      return;
    }
    const t = A.t - A.t0;
    if (t > 0.42 && t < 2.15) {
      A.on = 1;
      Bo.face(HIT);
      Hr.bk = 1.5;
      Hr.bs = 1;
      Bo.hurt(dt * 17, S.F, 0);
      Bl.shake = Math.max(Bl.shake || 0, 0.45);
      Fx.emit({ p: HIT.clone(), s: 0.5, type: 4, life: 0.05, a: 0.9, c: [1, 0.6, 0.3], drag: 0 });
      for (let i = 0; i < 3; i++) Fx.emit({ p: HIT.clone(), v: V3(rn() * 13 - S.F.x * 5, rn() * 11 + 3, rn() * 13 - S.F.z * 5), s: 0.012, type: 2, life: 0.25 + Math.random() * 0.45, a: 1.8, c: [1, 0.62, 0.25], drag: 1.2, streak: 0.02 });
    } else if (t > 2.35) {
      /* and away with him: through whatever stands there */
      Hr.act = { k: 'punch', t: 0.2, T: 0.65, d: 1 };
      Bo.free();
      Bo.hurt(16, a.copy(AIM), 400, 1);
      wave(S.pos, 90, 0.45, [1.2, 1.1, 1], 1.5);
      boomS(1.2, 0.75);
      Bl.shake = Math.max(Bl.shake || 0, 1.5);
    }
  };
  /* the beams begin in his eyes: worked out last, when he is where the picture shows him. Before, they hung where he had been a moment ago, eight metres behind him at full speed */
  const rays = () => {
    if (!Hr.bs) return void beams.forEach((m) => (m.visible = false));
    Hr.bs = 0;
    const k = Hr.bk;
    EY.set(0, 0.174, -0.11).applyMatrix4(M.head.matrixWorld);
    /* what they hit may have been passed already in this moment */
    if (d.copy(HIT).sub(EY).dot(AIM) < 1.5 && Hr.act?.k !== 'seize' && Hr.act?.k !== 'sweep') HIT.copy(EY).addScaledVector(AIM, 25);
    beams.forEach((m, i) => {
      const s = i ? 1 : -1;
      a.set(s * 0.036, 0.174, -0.108).applyMatrix4(M.head.matrixWorld);
      m.position.copy(a);
      b.copy(HIT).sub(a);
      const l = b.length();
      m.quaternion.setFromUnitVectors(c.set(0, 0, -1), b.divideScalar(l || 1));
      const wd = Hr.act?.k === 'seize' ? 0.016 : (0.03 + 0.045 * k) * (0.92 + 0.16 * Math.random()) + G.cam.position.distanceTo(a) * 0.0009;
      m.scale.set(wd, wd, l);
      m.material.uniforms.uP.value = 0.55 + 0.45 * k;
      m.material.uniforms.uL.value = l;
      m.visible = true;
    });
  };
  const act = (dt) => {
    const A = Hr.act;
    let on = 0;
    if (A) {
      A.t += dt;
      if (A.k === 'punch' && A.bo && !A.d) {
        const D = Bo.gap(S.pos);
        if (!Bo.live || A.t > 1.2) (A.bo = 0), (A.d = 1), (A.T = 0);
        else if (D < 8) {
          A.d = 1;
          A.T = A.t + 0.4;
          a.copy(Bo.eyeOn()).sub(S.pos).normalize();
          a.lerp(AIM, 0.5).normalize();
          const dk = luck(1.6);
          Bo.hit((22 + 22 * (A.ch || 0)) * (dk ? 1.7 : 1), a, 230);
          if (dk) Hr.dark(Bo.eyeOn().clone(), a.clone(), 60, 0);
          wave(Bo.eyeOn(), 70, 0.45, [1.2, 1.1, 1], 1.5);
          Hr.v.multiplyScalar(0.12);
          boomS(1.1, 0.8);
          Snd.play('impact', 1.2, 0.6);
          Bl.shake = Math.max(Bl.shake || 0, 1.5);
          Hr.zoom = 1;
        }
      } else if (A.k === 'punch' && !A.d && A.t > 0.13) {
        A.d = 1;
        /* the air in front of his fist hits like a train: three blows one behind the other along the line */
        wave(a.copy(S.pos).addScaledVector(AIM, 8), 30, 0.3, [1, 1, 1], 1.2);
        const D = ray(S.pos, AIM, 150, HIT) || 150;
        for (const l of [0, 14, 30, 48]) O.push({ k: 'air', t: 0.03 + (Math.min(D, 60) + l) / 600, p: S.pos.clone().addScaledVector(AIM, Math.min(D, 60) + l), n: AIM.clone(), pw: (0.95 + 0.6 * (A.ch || 0)) - l * 0.012 });
        boomS(1, 0.85);
        Snd.play('impact', 1, 0.7);
        Bl.shake = Math.max(Bl.shake || 0, 0.9);
      }
      if (A.k === 'jab' && !A.d) {
        const D = A.bo ? Bo.gap(S.pos) : 0;
        if (A.bo && (!Bo.live || A.t > 0.7)) (A.d = 1), (A.T = 0);
        else if (A.bo ? D < 4.6 : A.t > 0.08) {
          A.d = 1;
          A.T = A.t + (A.i === 2 ? 0.34 : 0.2);
          const dk = luck();
          if (dk) {
            /* it reaches him even when the fist does not */
            const far = !A.bo && Bo.live && Bo.gap(S.pos) < 48;
            a.copy(A.bo || far ? Bo.eyeOn() : f.copy(S.pos).addScaledVector(AIM, 9)).sub(S.pos).normalize();
            const n = a.clone();
            A.T += 0.12;
            if (A.bo || far) (Bo.arm = 0), (Bo.jb = 0), Bo.hit(A.i === 2 ? 22 : 15, n, 190);
            Hr.dark(A.bo || far ? Bo.eyeOn().clone() : S.pos.clone().addScaledVector(n, Math.min(ray(S.pos, AIM, 16, HIT) || 6, 14)), n, 46, 0);
            Hr.zoom = Math.max(Hr.zoom || 0, 0.9);
            if (A.bo) Hr.v.multiplyScalar(0.1);
          } else if (A.bo) {
            a.copy(Bo.eyeOn()).sub(S.pos).normalize();
            Bo.hit(A.i === 2 ? 11 : 5.5, a, A.i === 2 ? 150 : 0);
            if (A.i < 2) Bo.stun(0.5, a);
            Hr.v.copy(Bo.gt ? Bo.giant.v : Bo.v);
            Hr.hp = Math.min(100, Hr.hp + 2.5);
            wave(Bo.eyeOn(), A.i === 2 ? 46 : 20, 0.3, [1.2, 1.1, 1], A.i === 2 ? 1.3 : 0.9);
            Hr.zoom = Math.max(Hr.zoom || 0, A.i === 2 ? 0.7 : 0.3);
            Snd.play('impact', 1, A.i === 2 ? 0.7 : 1.05 + 0.1 * A.i);
          } else {
            const l = Math.min(ray(S.pos, AIM, 16, HIT) || 9, 14);
            O.push({ k: 'air', t: 0, r: A.i === 2 ? 9 : 6, p: S.pos.clone().addScaledVector(AIM, l), n: AIM.clone(), pw: A.i === 2 ? 0.7 : 0.45 });
            wave(a.copy(S.pos).addScaledVector(AIM, 2.2), 7, 0.2, [1, 1, 1], 0.7);
            Snd.play('impact', 0.7, 1.15);
          }
          Bl.shake = Math.max(Bl.shake || 0, A.i === 2 ? 0.8 : 0.4);
        }
      }
      if (A.k === 'seize') hands(A, dt), (on = A.on | 0);
      if (A.k === 'throw' && !A.d && A.t > 0.16) {
        A.d = 1;
        O.push({ k: 'red', t: 1.3, p: S.pos.clone().addScaledVector(AIM, 2.4).add(V3(0, 0.4, 0)), v: AIM.clone().multiplyScalar(430).addScaledVector(Hr.v, 0.4) });
        wave(S.pos.clone().addScaledVector(AIM, 3), 22, 0.25, [3.2, 0.5, 0.3], 1.2);
        Snd.play('boom', 0.7, 1.5);
        Hr.v.addScaledVector(AIM, -26);
      }
      if (A.k === 'violet') {
        const t = A.t / 1.15;
        if (!A.d) {
          Bl.shake = Math.max(Bl.shake || 0, 0.25 + 0.7 * t * t);
          Hr.v.multiplyScalar(Math.exp(-dt * 3));
          if ((A.s = (A.s || 0) - dt) < 0) (A.s = 0.22), Snd.play('tear', 0.25 + 0.4 * t, 0.4 + 0.9 * t);
          for (let i = 0; i < 3; i++) {
            d.set(rn(), rn(), rn()).normalize();
            const q = rnd(4, 15);
            Fx.emit({ p: V3(S.pos.x + AIM.x * 3.4 + d.x * q, S.pos.y + 0.5 + AIM.y * 3.4 + d.y * q, S.pos.z + AIM.z * 3.4 + d.z * q), v: d.clone().multiplyScalar(-q * 3.4).add(Hr.v), s: 0.03, type: 2, life: 0.28, a: 1.5, c: i ? [0.75, 0.3, 1.5] : [1.5, 0.3, 0.5], drag: 0, streak: 0.03 });
          }
          if (t >= 1) {
            A.d = 1;
            O.push({ k: 'violet', t: 6.6, R0: 22, gr: 2, p: S.pos.clone().addScaledVector(AIM, 15).add(V3(0, 0.5, 0)), v: AIM.clone().multiplyScalar(265), g: 0, l: 0 });
            wave(S.pos.clone().addScaledVector(AIM, 9), 170, 0.6, [2.2, 0.9, 4], 2);
            wave(S.pos.clone().addScaledVector(AIM, 9), 420, 1.2, [1.2, 0.5, 2.4], 1.3);
            Gs.shock?.(S.pos, 150);
            for (const [q, v, e] of [['boom', 1.4, 0.42], ['impact', 1.2, 0.5], ['tear', 0.8, 0.5]]) Snd.play(q, v, e);
            Bl.shake = S.shake = 2;
            Hr.zoom = 0.9;
            Hr.v.addScaledVector(AIM, -70);
          }
        }
      }
      if (A.t > A.T) Hr.act = null;
    }
    if (!on && Hr.lz && !(A && (A.k === 'fall' || A.k === 'slam' || A.k === 'seize' || A.k === 'punch' || A.k === 'jab'))) {
      laser(dt, 1.15, AIM);
      on = 1;
    }
    if (on && !(Hr.hum > G.t)) {
      Hr.hum = G.t + 0.22;
      Snd.play('tear', 0.16, 2.3);
    }
    Hr.heat = (Hr.heat || 0) + ((on ? 1 : 0) - (Hr.heat || 0)) * (1 - Math.exp(-dt * 12));
    const h = 2.5 + 32 * Hr.heat;
    Hr.mHot.color.setRGB(h, h * (0.2 + 0.16 * Hr.heat), h * (0.04 + 0.08 * Hr.heat));
    const u = 0.7 + 0.3 * Math.sin(G.t * 3) + (Hr.ult >= 100 ? 1.4 + Math.sin(G.t * 9) : 0) + (A?.k === 'fall' ? 5 : 0);
    Hr.mCore.color.setRGB(1.1 * u, 4.6 * u, 7.4 * u);
  };
  const orbs = (dt) => {
    ball.visible = false;
    for (const m of pow) m.visible = false;
    azure(dt);
    burstV(dt);
    words(dt);
    hover(dt);
    last(dt);
    pop(dt);
    lamp(dt);
    for (let i = O.length - 1; i >= 0; i--) {
      const o = O[i];
      o.t -= dt;
      if (o.k === 'air') {
        if (o.t > 0) continue;
        O.splice(i, 1);
        smash(o.p, o.n, o.r || 15, o.pw);
        if (solid(o.p.x, o.p.y, o.p.z)) Gt.burst('chunk', o.p, o.n.clone().multiplyScalar(30), o.r ? 26 : 90, 20, { r: o.r ? 2 : 4, s: 1.1 });
        continue;
      }
      if (Bo.live) {
        /* it bends towards him, if it was thrown his way */
        a.copy(Bo.eyeOn()).sub(o.p).normalize();
        const V = o.v.length();
        if (a.dot(o.v) > V * 0.6) o.v.lerp(a.multiplyScalar(V), Math.min(1, dt * 5)).setLength(V);
      }
      if (o.k === 'violet') {
        if (purple(o, dt)) O.splice(i, 1);
        continue;
      }
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if (solid(o.p.x, o.p.y, o.p.z)) hit = 1;
        /* into the blue point: that is the third colour, there and at once */
        if (Hr.ao && !(Hr.cd.both > 0) && Hr.ao.p.distanceToSquared(o.p) < 300) hit = 2;
        for (const s of Ic.L) if (s && !s.dead && s.p.distanceToSquared(o.p) < 500) hit = 1;
        for (const t of Tk.L) if (!t.dead && t.p.distanceToSquared(o.p) < 26) hit = 1;
        if (Bo.live && Bo.gap(o.p) < 5.5) hit = 1;
      }
      glow(1, o.p, 0.85 + 0.12 * Math.sin(G.t * 50));
      Fx.emit({ p: o.p.clone(), s: 5, type: 4, life: 0.05, a: 0.9, c: [1, 0.25, 0.15], drag: 0 });
      if (hit || o.t < 0) {
        O.splice(i, 1);
        c.copy(o.v).normalize();
        if (hit === 2) {
          const p = Hr.ao.p.clone();
          Hr.ao = null;
          Hr.cd.both = BOTH;
          both(p, c.clone());
        } else apart(o.p, c.clone());
      }
    }
  };
  /* cars within R of p are thrown away from it */
  const toss = (p, R, sp) => {
    for (const q of Cars.D) {
      a.set(q.x - p.x, q.y + 1 - p.y, q.z - p.z);
      const l = a.length();
      if (l > R || q.dead) continue;
      if (!q.mode) (q.vx = q.dx * q.sp), (q.vz = q.dz * q.sp);
      const k = (sp * (1.1 - l / R) * Math.min(1.4, Math.sqrt(1500 / q.m))) / (l || 1);
      q.mode = 1;
      q.sl = 0;
      q.vx += a.x * k;
      q.vz += a.z * k;
      q.vy += 8 + a.y * k * 0.5 + 16 * (1 - l / R);
      q.wx += rn() * 12;
      q.wz += rn() * 12;
      Cars.hurt(q, 3, 0.5, rn() > 0 ? 1 : -1);
      if (l < 45) Cars.wreck(q, 14);
    }
  };
  /* Red goes off: from this point everything flies outwards */
  const apart = (p, n) => {
    const R = 95;
    wave(p, 170, 0.55, [4.2, 0.7, 0.4], 2);
    wave(p, 70, 0.28, [5, 2.4, 1.8], 1.8);
    Gs.shock?.(p, 120);
    boomS(1.4, 0.7);
    Snd.play('impact', 1.2, 0.8);
    Snd.at?.('rubble', p, G.cam.position, 1.1, 0.8);
    Bl.shake = Math.max(Bl.shake || 0, 1.7 * ss(700, 40, p.distanceTo(S.pos)));
    smash(p.clone(), n, 36, 2);
    for (const k of [14, 30, 48]) if (solid(p.x + n.x * k, p.y + n.y * k, p.z + n.z * k)) O.push({ k: 'air', t: k / 420, r: 17, p: p.clone().addScaledVector(n, k), n: n.clone(), pw: 1.5 - k * 0.012 });
    Bd.shove(p, R, 95);
    Du.push(p, R, 70, 0.9);
    for (const k of ['chunk', 'stone', 'glass']) Gt.burst(k, p, n.clone().multiplyScalar(30), k === 'chunk' ? 150 : 260, 46, { r: 5 });
    harm(p, 60, 2);
    Cars.near(p.x, p.z, 120);
    toss(p, R, 62);
    if (p.y - gnd(p.x, p.z) < 14) Gd.crater(p.clone().setY(gnd(p.x, p.z)), 13, 3);
    for (let i = 0; i < 60; i++) d.set(rn(), rn() + 0.2, rn()).normalize(), Fx.emit({ p: p.clone(), v: d.clone().multiplyScalar(rnd(60, 190)), s: 0.05, type: 2, life: 0.4 + Math.random() * 0.4, a: 1.7, c: [1.6, 0.35, 0.2], drag: 1.6, streak: 0.03 });
  };
  /* Red into Blue: the third colour. They catch each other and whirl closer and closer, everything round them is drawn in; then there is one, it flies on by itself,
     falls back into a point, and goes off like the bomb, in its own light */
  const both = (p, n) => {
    Hl.mark('both', 4);
    street(p.x, p.z);
    if (p.y < gnd(p.x, p.z) + 34) n.y = Math.max(n.y, 0.02);
    n.normalize();
    Hr.vb = { p, n, t: 0, w: 0, u: V3().crossVectors(n, Math.abs(n.y) > 0.9 ? V3(1, 0, 0) : UP).normalize(), b: 0, s: 0 };
    Hr.vb.v = V3().crossVectors(Hr.vb.u, n);
    wave(p, 90, 0.5, [2.4, 0.9, 4.2], 1.6);
    Snd.play('tear', 0.8, 0.4);
    Snd.play('impact', 1, 1.3);
    Hr.zoom = 0.6;
  };
  const VT = 1.15;
  const zap = (x, y, k, col, s = 0.09) => {
    /* lightning from x to y: a broken line of sparks */
    const N = 7;
    for (let i = 0; i < N; i++) {
      const q = 1 - Math.abs((2 * (i + 0.5)) / N - 1);
      c.copy(x).lerp(y, (i + 0.5) / N).add(d.set(rn(), rn(), rn()).multiplyScalar(k * q));
      d.copy(y).sub(x).add(w0.set(rn(), rn(), rn()).multiplyScalar(k * 2.4));
      Fx.emit({ p: c.clone(), v: d.clone().multiplyScalar(1.6), s, type: 2, life: 0.1, a: 2.2, c: col, drag: 0, streak: 0.1 });
    }
  };
  const burstV = (dt) => {
    const w = Hr.vb;
    if (!w) return;
    w.t += dt;
    const p = w.p;
    if (w.t < VT) {
      /* the whirl */
      const k = w.t / VT,
        r = 13 * (1 - k) ** 0.8 + 0.8;
      w.w += dt * (4 + 34 * k * k);
      a.copy(w.u).multiplyScalar(Math.cos(w.w)).addScaledVector(w.v, Math.sin(w.w));
      const x = p.clone().addScaledVector(a, r),
        y = p.clone().addScaledVector(a, -r),
        z = 3.4 + 1.6 * k;
      glow(0, x, z * (1 + 0.08 * Math.sin(G.t * 61)));
      glow(1, y, z * (1 + 0.08 * Math.cos(G.t * 53)));
      glow(2, p, 0.6 + 5.5 * k * k);
      Fx.emit({ p: x, s: 22, type: 4, life: 0.05, a: 0.6, c: [0.2, 0.5, 1], drag: 0 });
      Fx.emit({ p: y, s: 22, type: 4, life: 0.05, a: 0.6, c: [1, 0.22, 0.14], drag: 0 });
      /* what they leave behind them while they turn */
      for (const [q, col] of [[x, [0.3, 0.8, 2]], [y, [2, 0.4, 0.25]]]) {
        d.copy(p).sub(q).cross(w.n).normalize();
        for (let i = 0; i < 3; i++) Fx.emit({ p: q.clone().add(V3(rn() * 4, rn() * 4, rn() * 4)), v: d.clone().multiplyScalar(20 + 30 * k).add(V3(rn() * 9, rn() * 9, rn() * 9)), s: 0.07, type: 2, life: 0.4, a: 1.6, c: col, drag: 1, streak: 0.04 });
      }
      if ((w.b -= dt) < 0) {
        w.b = 0.07;
        zap(x, y, 3 + 5 * k, [1.6, 0.7, 2.4]);
        for (let i = 0; i < 6; i++) {
          d.set(rn(), rn(), rn()).normalize();
          const q = rnd(24, 80);
          Fx.emit({ p: p.clone().addScaledVector(d, q), v: d.clone().multiplyScalar(-q * 2.6), s: 0.05, type: 2, life: 0.38, a: 1.5, c: i % 2 ? [0.9, 0.35, 1.7] : [0.5, 0.6, 1.7], drag: 0, streak: 0.05 });
        }
      }
      if ((w.s -= dt) < 0) (w.s = 0.3 - 0.2 * k), wave(p, 70 + 60 * k, 0.32, [1.8, 0.8, 3.2], -1 - k), Snd.play('tear', 0.3 + 0.5 * k, 0.5 + 1.3 * k);
      Bd.pull(p, 90, 260, dt, 14);
      Du.pull(p, 90, 90, dt);
      Bl.shake = Math.max(Bl.shake || 0, (0.4 + 1.1 * k) * ss(700, 40, p.distanceTo(S.pos)));
      return;
    }
    if (!w.go) {
      /* one */
      w.go = 1;
      for (const [R, t, col, pw] of [[60, 0.25, [6, 5, 7], 2.4], [260, 0.8, [2.6, 0.9, 4.6], 2], [420, 1.3, [1.6, 0.5, 3.2], 1.3]]) wave(p, R, t, col, pw);
      for (const [q, v, e] of [['boom', 1.5, 0.36], ['impact', 1.3, 0.45], ['rubble', 1.1, 0.6]]) Snd.play(q, v, e);
      Bl.shake = S.shake = 2.2;
      Hr.zoom = 0.9;
      Gs.shock?.(p, 160);
      harm(p, 60, 2);
      gone(p, 17, 1);
      for (let i = 0; i < 70; i++) d.set(rn(), rn(), rn()).normalize(), Fx.emit({ p: p.clone(), v: d.clone().multiplyScalar(rnd(50, 210)), s: 0.07, type: 2, life: 0.4 + Math.random() * 0.6, a: 1.9, c: i % 3 ? [1.1, 0.4, 1.9] : [2, 1.8, 2.2], drag: 1.3, streak: 0.04 });
      /* where it will hang: high over the one he fights, or over the town well ahead of him */
      const h = Math.hypot(w.n.x, w.n.z) || 1,
        q = Bo.live && Math.hypot(Bo.p.x - p.x, Bo.p.z - p.z) < 1500 ? V3(Bo.p.x, 0, Bo.p.z) : V3(S.pos.x + (w.n.x / h) * 720, 0, S.pos.z + (w.n.z / h) * 720);
      /* not straight over his own head */
      a.copy(q).sub(S.pos).setY(0);
      if (a.length() < 420) q.copy(S.pos).addScaledVector(a.length() > 1 ? a.normalize() : a.set(w.n.x / h, 0, w.n.z / h), 420);
      q.y = Math.max(gnd(q.x, q.z), GY) + 430;
      Hr.hv = { a: p.clone(), p: p.clone(), to: q, t: 0, R: 9, dk: 0, h: 0, s: 0, b: 0, l: 0, fk: 0 };
      pay(50);
      Hr.vb = null;
    }
  };
  /* It does not run off. It climbs over the roofs and hangs there, as large as a hill, and takes everything first: the light of the day, the dust of the streets, cars, whole
     fronts. A heart beats in it, faster and faster. Then it is quiet */
  const UPT = 1.7,
    HOLD = 6.2;
  let eye = null;
  const eyeMake = () => {
    eye = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
        uniforms: { uT: G.u.uT, uK: { value: 0 }, uH: { value: 0 }, uP: { value: 1 }, uR: { value: 1 } },
        vertexShader: 'varying vec2 vP;uniform float uR;void main(){vP=position.xy*6.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=vP*uR;gl_Position=projectionMatrix*p;}',
        /* uK how full it is, uH the beat, both 0 to 1 */
        fragmentShader: `uniform float uT,uK,uH,uP;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.7)*.28+n(p*4.4+9.1)*.15+n(p*9.2+1.3)*.07;}
/* a ring of torn light round the ball, tilted and turning: x how bright, y how much of it is in front */
vec2 hoop(vec2 p,float a,float sq,float R,float w,float sp){float c=cos(a),s=sin(a);vec2 q=vec2(c*p.x+s*p.y,(-s*p.x+c*p.y)/sq);float r=length(q),an=atan(q.y,q.x);if(abs(r-R)>w*3.)return vec2(0.);
 vec2 u=vec2(cos(an-uT*sp),sin(an-uT*sp));float k=fb(u*3.+vec2(r*5.,0.))*.6+fb(u*9.+r*14.)*.4;float d=exp(-pow((r-R)/w,2.))*smoothstep(.34,.72,k)*1.5+exp(-pow((r-R)/w*5.,2.))*(.4+.9*k);
 return vec2(d,smoothstep(.06,-.06,q.y*sq));}
void main(){float r=length(vP);if(r>5.99)discard;float an=atan(vP.y,vP.x);vec3 BLU=vec3(.35,1.1,5.2),RED=vec3(5.4,.55,.4),VIO=vec3(2.5,.75,5.4);
 /* the two it was made of still chase each other in its light */
 float sd=.5+.5*sin(an+uT*1.9);vec3 two=mix(BLU,RED,smoothstep(.3,.7,sd));vec3 c=vec3(0.);float al=0.;
 /* rays, longer with every beat */
 float ry=n(vec2(an*7.+uT*.35,1.))*n(vec2(an*17.-uT*.6,4.));float out1=max(r-1.,0.);c+=mix(VIO,two,.45)*ry*exp(-out1*(1.75-.75*uK-.45*uH))*step(1.,r)*(.5+1.5*uK)*.9;
 c+=VIO*exp(-out1*(2.6-uK))*step(1.,r)*(.22+.35*uH);
 /* the ball: nearly black inside, threads of light that are drawn to its middle, a white skin */
 float m=smoothstep(1.02,.985,r);if(m>0.){float z=sqrt(max(1.-r*r,0.));float tw=an+uT*1.4+3.4*log(max(r,.05));vec2 q=vec2(cos(tw),sin(tw))*2.2;float f=fb(q+vec2(r*3.+uT*1.3,z*2.)),g=fb(q*2.7+vec2(uT*2.1,r*5.));
  vec3 b=vec3(.012,.004,.03)+mix(VIO,two,.6)*pow(smoothstep(.07,.0,abs(f-.5)),2.)*(.45+1.2*uK)+VIO*smoothstep(.055,.0,abs(g-.52))*.35*r;b+=vec3(7.,5.,9.)*pow(1.-z,5.)*(.7+.8*uH);b+=vec3(9.,8.,10.)*exp(-r*r*(60.-42.*uK*uK))*(.25+uK*1.4+uH);c=mix(c,b,m);al=m;}
 /* a thin line of white round it, and one further out where the light bends */
 c+=vec3(8.,6.5,9.)*exp(-pow((r-1.03)*30.,2.))*(.8+uH)+VIO*exp(-pow((r-1.32)*16.,2.))*.35*(.5+uK);
 for(int i=0;i<4;i++){float fi=float(i),R=1.75+.62*fi,sq=.2+.13*fi+.05*sin(uT*.6+fi*2.);float op=smoothstep(fi*.2,fi*.2+.22,uK+.12);if(op<=0.)continue;vec2 o=hoop(vP,.5+fi*1.9+uT*(.16+.05*fi)*(fi==1.||fi==3.?-1.:1.),sq,R*(1.+.05*uH),.15+.05*fi,(3.4-.6*fi)*(fi==1.?-1.:1.));
  float vis=mix(1.-m,1.,o.y);vec3 k=i==0?vec3(6.,4.6,7.):i==1?BLU:i==2?RED:VIO;c+=k*o.x*vis*op*(.42+.4*uH);al=max(al,min(o.x*vis*op*.3,.6));}
 float ed=smoothstep(5.95,4.,r);gl_FragColor=vec4(c*uP*ed,clamp(al*uP,0.,1.)*ed);}`,
      }),
    );
    eye.frustumCulled = eye.visible = false;
    eye.userData.fz = 1;
    eye.renderOrder = 7;
    G.scene.add(eye);
  };
  /* Zero as the enemy: his ball, and the great one that hangs over the town */
  Hr.shoot = (p, v) => O.push({ k: 'violet', foe: 1, t: 5, R0: 20, gr: 2, p, v, g: 0, l: 0 });
  Hr.sphere = (p, at) => {
    const q = at.clone();
    q.y = Math.max(gnd(q.x, q.z), GY) + 430;
    Hr.hv = { foe: 1, a: p.clone(), p: p.clone(), to: q, t: 0, R: 9, dk: 0, h: 0, s: 0, b: 0, l: 0, fk: 0 };
    wave(p, 200, 0.7, [2.6, 0.9, 4.6], 2);
    Nw.tell?.('sph', '「零」[[把苍和赫合在一起]]，快离开那颗球，至少 900 米', 'Zero [[joins Blue and Red]]. Get away from that ball, 900 metres at least', 1);
  };
  Hr.freeze = (t) => {
    if (Hr.dead) return;
    Hr.frz = t;
    Hr.act = null;
    Hr.stop = 0;
    clock('halt', 0.9);
    wave(Bo.p, 420, 0.6, [0.9, 1.3, 1.7], 1.6);
    Hr.zoom = 0.6;
  };
  /* his own words, when he is One: the same as the other one says, and the same cut */
  const words = (dt) => {
    const w = Hr.wd;
    if (!w) return;
    if (Hr.dead) return void (Hr.wd = null);
    const T = 5.2;
    w.t += dt;
    w.tg.copy(S.pos).addScaledVector(AIM, 400);
    Hr.inv = Math.max(Hr.inv || 0, 0.2);
    Hr.v.multiplyScalar(Math.exp(-dt * 2.5));
    Bo.mine.chant(w, T, dt, 400);
    if (Bo.sub && !Bo.on && (Bo.sub.t += dt) > 1.6) Bo.sub = null;
    if (w.t < T) return;
    Hr.wd = null;
    if (!Bo.on) Bo.sub = null;
    Hr.act = { k: 'throw', m: 'r', t: 0, T: 0.6, d: 1 };
    Hr.zoom = 1;
    Hr.inv = 1.2;
    Bo.mine.letGo(S.pos.clone(), AIM.clone(), w.roll, 1);
  };
  const hover = (dt) => {
    const w = Hr.hv;
    if (!w) return void (eye && (eye.visible = false));
    w.t += dt;
    const up = ss(0, UPT, w.t),
      k = clamp((w.t - UPT) / HOLD, 0, 1),
      p = w.p,
      u = eye.material.uniforms;
    /* it swings up in a curve: first over the roofs, then out */
    p.x = mix(w.a.x, w.to.x, up * up * (3 - 2 * up));
    p.z = mix(w.a.z, w.to.z, up * up * (3 - 2 * up));
    p.y = mix(w.a.y, w.to.y, 1 - (1 - up) ** 2.2) + 5 * Math.sin(w.t * 1.3) * up;
    w.R = mix(9, 40, up) + 26 * k ** 1.4;
    w.h = Math.max(0, w.h - dt * 3.2);
    w.dk = ss(0.2, UPT + 1.6, w.t);
    const g = w.to.y - 430;
    eye.visible = true;
    eye.position.copy(p);
    u.uR.value = w.R * (1 + 0.05 * w.h);
    u.uK.value = k;
    u.uH.value = w.h;
    u.uP.value = 1 / Math.max(0.35, G.expo ** 0.5);
    /* its light falls on what lies under it, not on the whole town */
    lampOn(p, 900, 0.7 + 1.1 * k + 1.9 * w.h, 0.5 + 0.7 * k + 1.2 * w.h, 1 + 1.5 * k + 2.6 * w.h);
    /* the beat */
    if (w.t > UPT * 0.8 && (w.b -= dt) < 0) {
      w.b = mix(1.05, 0.2, k ** 0.75);
      w.h = 1;
      Snd.play('boom', 0.75 + 0.6 * k, 0.26 + 0.12 * k);
      Snd.play('impact', 0.35 + 0.4 * k, 0.3 + 0.1 * k);
      wave(p, w.R * (5 + 6 * k), 0.55 - 0.25 * k, [1.5, 0.6, 3.2], -1.2 - k);
      wave(p, 260 + 420 * k, 0.9, [0.8, 0.32, 1.7], 0.9);
      Bl.shake = Math.max(Bl.shake || 0, 0.5 + 1.1 * k);
      Du.push(V3(p.x, g + 10, p.z), 160 + 150 * k, 9 + 14 * k, 0.4);
    }
    if ((w.s -= dt) < 0) (w.s = 0.55 - 0.3 * k), Snd.play('tear', 0.25 + 0.55 * k, 0.3 + 1.5 * k * k);
    /* what stands and lies under it is torn loose and goes up */
    if (up > 0.5) {
      const q = w.q || (w.q = { b: 0, s: 0, t: 0, T: HOLD });
      q.t = w.t;
      suck(q, a0.set(p.x, g + 70, p.z), 150 + 60 * k, 0.5 + 0.8 * k, dt, 0);
      Bl.shake = Math.max(Bl.shake || 0, 0.35 + 0.8 * k);
    }
    /* the dust of the streets winds up to it like a screw */
    if ((w.l -= dt) < 0 && up > 0.3) {
      w.l = 0.028;
      for (let i = 0; i < 2; i++) {
        const an = w.t * 2.6 + i * Math.PI + rn() * 0.8,
          r = rnd(60, 170) * (1 - 0.35 * k),
          x = p.x + Math.cos(an) * r,
          z = p.z + Math.sin(an) * r;
        Ash.puff(x, gnd(x, z) + 4 + Math.random() * 20, z, -Math.sin(an) * 46 - Math.cos(an) * 16, 58 + 60 * k + Math.random() * 30, Math.cos(an) * 46 - Math.sin(an) * 16, 7 + Math.random() * 6, 12, 5 + Math.random() * 3, 0.62, 0.35, 0.5, 1);
      }
      for (let i = 0; i < 7; i++) {
        /* sparks and crumbs that run up the whole way */
        const an = Math.random() * TAU,
          r = rnd(20, 190),
          x = p.x + Math.cos(an) * r,
          z = p.z + Math.sin(an) * r,
          y = g + Math.random() * 300,
          v = 170 + 240 * k;
        d.set(p.x - x, p.y - y, p.z - z).normalize();
        Fx.emit({ p: V3(x, y, z), v: d.clone().multiplyScalar(v).add(V3(-Math.sin(an) * 70, 0, Math.cos(an) * 70)), s: 0.22, type: 2, life: 0.7, a: 1.8, c: i % 3 ? [1.2, 0.5, 2.4] : i % 2 ? [0.4, 0.9, 2.6] : [2.6, 0.4, 0.3], drag: 0, streak: 0.05 });
      }
      for (let i = 0; i < 4; i++) {
        d.set(rn(), rn(), rn()).normalize();
        const r = w.R * rnd(3, 7);
        Fx.emit({ p: p.clone().addScaledVector(d, r), v: d.clone().multiplyScalar(-r * 2.4), s: w.R * 0.006, type: 2, life: 0.38, a: 1.9, c: i & 1 ? [0.9, 0.5, 2.2] : [1.6, 1.3, 2.2], drag: 0, streak: 0.06 });
      }
    }
    /* lightning out of it into the houses below; where it strikes, stone flies */
    if (up > 0.8 && (w.fk -= dt) < 0) {
      w.fk = mix(0.34, 0.07, k);
      const an = Math.random() * TAU,
        r = rnd(20, 330),
        x = p.x + Math.cos(an) * r,
        z = p.z + Math.sin(an) * r,
        y = Math.max(City.top(x, z), gnd(x, z)),
        q = V3(x, y, z);
      d.copy(q).sub(p).normalize();
      zap(p.clone().addScaledVector(d, w.R), q, 34, [1.6, 0.9, 3.4], 0.55);
      Fx.emit({ p: q.clone(), s: 26, type: 4, life: 0.09, a: 1, c: [0.7, 0.4, 1.4], drag: 0 });
      if (solid(x, y - 2, z)) Bd.blast(q, 11, 26, V3(0, 1, 0));
      Gt.burst('stone', q, V3(0, 34, 0), 60, 16, { r: 4 });
      Gt.burst('chunk', q, V3(0, 28, 0), 14, 12, { r: 3 });
      Snd.at?.('impact', q, G.cam.position, 0.7, 1.1);
    }
    if (w.t < UPT + HOLD) return;
    Hr.hv = null;
    eye.visible = false;
    Hr.vc = { p: p.clone(), t: 0, T: 0.85, R: w.R, dk: 1, foe: w.foe };
  };
  /* the end of it: all of it in one point, not a sound, and then the bomb */
  const a0 = V3();
  const last = (dt) => {
    const w = Hr.vc;
    if (!w) return;
    w.t += dt;
    if (w.t < w.T) {
      const k = Math.min(1, w.t / (w.T * 0.62));
      glow(2, w.p, w.R * (1 - k) ** 2 + 1.1);
      /* a cold star, and nothing else */
      Fx.emit({ p: w.p.clone(), s: 190 * (1 - k) + 30, type: 4, life: 0.05, a: 0.9, c: [0.75, 0.45, 1.2], drag: 0 });
      lampOn(w.p, 900, 0.5 + 1.6 * (1 - k), 0.4 + 1.2 * (1 - k), 0.7 + 2.2 * (1 - k));
      if (k < 1 && (w.s = (w.s || 0) - dt) < 0) (w.s = 0.12), wave(w.p, 520, 0.4, [2, 0.8, 3.8], -2.2);
      return;
    }
    Hr.vc = null;
    if (!w.foe) Hr.inv = Math.max(Hr.inv || 0, 3);
    else if (Math.hypot(w.p.x - S.pos.x, w.p.z - S.pos.z) < 850) (Hr.inv = Hr.inf = 0), Hr.hurt(99, w.p, 1);
    else Hr.inv = Math.max(Hr.inv || 0, 3), Hr.hurt(0, w.p);
    wave(w.p, 600, 1.4, [5, 2.4, 8], 2.4);
    harm(w.p, 90, 3);
    if (Nk.on && Nk.own && Nk.t < 14) {
      gone(w.p, 34, 1);
      Bd.shove(w.p, 120, 80);
      return;
    }
    for (const q of Ic.L) if (q && !q.dead && q.p.distanceTo(w.p) < 1500) down(q);
    for (const q of [...Tk.L]) if (!q.dead && q.p.distanceTo(w.p) < 1500) tankHurt(q, 9, q.p);
    for (const q of Ft.L) if (!q.o && !(q.w > 0) && Math.hypot(q.x - w.p.x, q.z - w.p.z) < 1100) Ft.wound(q, q.T, V3(q.x, q.y, q.z), V3(rn() * 40, -10, rn() * 40));
    /* two bars of his life */
    if (!w.foe && Bo.live && Bo.gap(w.p) < 1100) for (let i = 2; i--; ) Bo.bar(a.copy(Bo.p).sub(w.p).normalize().clone());
    Hl.mark('nuke', 25);
    Nk.burst(w.p.x, w.p.z, 62, 1);
  };
  /* what lies within R of p is no more */
  const gone = (p, R, all) => {
    const m = Bd.erase(p, R);
    for (const o of [...Br.near(p.x, p.z, R)]) if (Math.hypot(o.cx - p.x, o.cy - p.y, o.cz - p.z) - o.cr < R) Br.hit(o, p.clone(), R * 0.95, V3(0, 2, 0), 5);
    for (const q of Cars.D) if (!q.dead && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < R + 1) (q.dead = 1), (Bd.past += 27), Gt.burst('dark', { x: q.x, y: q.y + 1, z: q.z }, V3(0, 5, 0), 20, 8, { r: 1.5 });
    for (const q of Ic.L) if (q && !q.dead && q.p.distanceTo(p) < R + 8) down(q);
    for (const q of [...Tk.L]) if (!q.dead && q.p.distanceTo(p) < R + 3) tankHurt(q, 9, q.p);
    for (const q of Ft.L) if (!q.o && !(q.w > 0) && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < R + 18) Ft.wound(q, q.T, p.clone(), V3(rn() * 40, -10, rn() * 40));
    if (m) pay(0.5 * m);
    void all;
    return m;
  };
  /* its light on the streets. The bomb has the same lamp for itself: then this one is out */
  const lampOn = (p, r, x, y, z) => (Hr.lp = { p: p.clone(), r, c: [x, y, z], t: 0.5 });
  const lamp = (dt) => {
    const l = Hr.lp;
    if (!l) return;
    l.t -= dt;
    if (Wd.on) return void (Hr.lp = null);
    const k = clamp(l.t / 0.35, 0, 1) ** 2 / Math.max(0.05, G.expo);
    G.u.uNb.value.set(l.p.x, l.p.y, l.p.z, k > 0 ? l.r * l.r : 0);
    G.u.uNbc.value.set(l.c[0] * k, l.c[1] * k, l.c[2] * k);
    if (l.t <= 0) Hr.lp = null;
  };
  /* The great violet ball. As big as a house of fifteen storeys, and nothing stops it: it bores its way through whatever stands there for as far as one can see.
     What lies in its way is no more; what stands beside it is torn open and drawn after it; under it a trench is ploughed through the streets */
  const purple = (o, dt) => {
    /* no wall of anybody's space stands that */
    for (const w of spaces()) if (Math.abs(o.p.distanceTo(w.p) - w.R) < 14) crack(w, a.copy(o.p).sub(w.p).normalize().clone(), 999, o.p.clone());
    o.g = Math.min(1, o.g + dt * 2.6);
    o.T = (o.T || 0) + dt;
    const R = (o.R0 + o.gr * o.T) * (0.3 + 0.7 * o.g),
      V = o.v.length(),
      L = V * dt,
      h = Math.hypot(o.v.x, o.v.z) || 1,
      sx = -o.v.z / h,
      sz = o.v.x / h;
    St.ram(o.p, a.copy(o.p).addScaledVector(o.v, dt), R * 0.9, b.copy(o.v).multiplyScalar(0.12).clone(), 0.5);
    Cars.near(o.p.x, o.p.z);
    o.p.addScaledVector(o.v, dt);
    const g = gnd(o.p.x, o.p.z),
      low = o.p.y - g < R * 1.5;
    /* it does not stop at the ground either: it runs along it, half sunk in. Only what was thrown steeply down goes in */
    if (o.v.y < 0 && o.v.y > -0.72 * V && o.p.y < g + R * 0.5) {
      o.v.y *= Math.exp(-dt * 14);
      o.v.setLength(V);
      o.p.y = Math.max(o.p.y, g + R * 0.38);
    }
    o.l += L;
    if (o.l > R * 0.28) {
      o.l = 0;
      const m = gone(o.p, R, 0);
      o.m = (o.m || 0) + m;
      if (m) {
        /* the edges it leaves glow for a moment */
        for (let i = 0; i < 16; i++) {
          d.set(rn(), rn(), rn()).normalize();
          a.copy(o.p).addScaledVector(d, R + 0.6);
          Fx.emit({ p: a.clone(), v: d.clone().multiplyScalar(rnd(6, 40)).addScaledVector(o.v, 0.06), s: 0.13, type: 2, life: 0.6 + Math.random(), a: 1.7, c: [0.8, 0.35, 1.5], drag: 1.2, streak: 0.02 });
        }
        Gt.burst('stone', o.p, V3(o.v.x * 0.15, 9, o.v.z * 0.15), 130, 26, { r: R * 1.7 });
        if ((o.s = (o.s || 0) - 1) < 0) (o.s = 3), Snd.at?.('crunch', o.p, G.cam.position, 1.3, 0.4);
      }
      if (o.p.y - R * 0.85 < g) Gd.crater(a.copy(o.p).setY(g).clone(), R * 0.72, clamp((g - o.p.y + R) * 0.3, 1.6, 4), a.copy(o.v).multiplyScalar(0.1).clone());
    }
    /* beside it: now on this side, now on that */
    o.w = (o.w || 0) + L;
    if (o.w > 15) {
      o.w = 0;
      const e = (o.e = -(o.e || 1)),
        q = V3(o.p.x + sx * e * (R + 5), Math.max(o.p.y, g + 5), o.p.z + sz * e * (R + 5)),
        n = V3(sx * e, 0.15, sz * e).normalize(),
        hit = solid(q.x, q.y, q.z) || solid(q.x + n.x * 8, q.y, q.z + n.z * 8);
      if (hit) {
        Bd.blast(q, 19, 34, n);
        const v = n.clone().multiplyScalar(34).addScaledVector(o.v, 0.22);
        for (const [k, c] of [['glass', 260], ['chunk', 70], ['plate', 30], ['stone', 160]]) Gt.burst(k, q, v, c, 20, { r: 9 });
      }
      if (low) {
        for (let i = 0; i < 4; i++) {
          const u = rnd(18, 46);
          Ash.puff(q.x + rn() * 12, g + 3 + Math.random() * 7, q.z + rn() * 12, n.x * u + o.v.x * 0.12, 5 + Math.random() * 12, n.z * u + o.v.z * 0.12, 6 + Math.random() * 5, 9, 6 + Math.random() * 5, 0.8, 1.1, 0.2, 1);
        }
        G.folk?.thud?.(V3(o.p.x, g + 2, o.p.z), 44, 900, R * 1.15);
        G.folk?.blast?.(V3(o.p.x, g + 1, o.p.z), R * 0.9, 34);
        Gt.burst('chunk', V3(q.x, g + 1, q.z), V3(n.x * 26, 20, n.z * 26), 60, 14, { r: 6 });
      }
      Str.strike(o.p, R * 2, 1);
      toss(o.p, R * 2.8, 46);
    }
    /* what is loose is drawn after it and falls into it */
    Bd.pull(o.p, R * 3.2, 420, dt, 8);
    Du.pull(o.p, R * 3, 170, dt);
    harm(o.p, R * 1.1, 1.5);
    if (o.foe) {
      if (!o.b && o.p.distanceTo(S.pos) < R + 3) (o.b = 1), Hr.inv > 0 || ((Hr.inf = 0), Hr.hurt(3.2, o.p, 1));
    } else if (Bo.live && !o.b && Bo.gap(o.p) < R + 4) {
      o.b = 1;
      Bo.hit(110, o.v.clone().normalize(), 300);
    }
    glow(2, o.p, R * (0.96 + 0.04 * Math.sin(G.t * 43)));
    lampOn(o.p, R * 4.5, 5.2, 2.3, 8.4);
    Fx.emit({ p: o.p.clone(), s: R * 4.6, type: 4, life: 0.05, a: 0.55, c: [0.62, 0.28, 1], drag: 0 });
    if ((o.q = (o.q || 0) - dt) < 0) {
      o.q = 0.045;
      /* the way it came hangs in the air for a moment */
      Fx.emit({ p: o.p.clone().addScaledVector(o.v, -R / V), s: R * 2.4, type: 4, life: 0.8, a: 0.26, c: [0.5, 0.2, 1], drag: 0 });
      /* lightning from its skin to what stands round it */
      for (let i = 0; i < 2; i++) {
        d.set(rn(), rn() * 0.8 - 0.15, rn()).normalize();
        const x = o.p.clone().addScaledVector(d, R * 0.97),
          y = o.p.clone().addScaledVector(d, R * rnd(1.7, 2.7)).add(V3(rn() * R, rn() * R, rn() * R));
        zap(x, y, R * 0.3, [1.5, 0.8, 2.4], R * 0.014);
      }
    }
    if ((o.y = (o.y || 0) - dt) < 0) (o.y = 0.26), wave(o.p, R * 4, 0.6, [1.5, 0.6, 2.9], 0.8), Snd.at?.('boom', o.p, G.cam.position, 0.9, 0.42);
    /* light that is drawn into it */
    for (let i = 0; i < 5; i++) {
      d.set(rn(), rn(), rn()).normalize();
      const k = R * rnd(1.8, 3.4);
      Fx.emit({ p: o.p.clone().addScaledVector(d, k), v: d.clone().multiplyScalar(-k * 3).add(o.v), s: R * 0.006, type: 2, life: 0.26, a: 1.7, c: [1.1, 0.6, 1.9], drag: 0, streak: 0.05 });
    }
    const D = o.p.distanceTo(S.pos);
    Bl.shake = Math.max(Bl.shake || 0, 1.5 * ss(1100, 40, D));
    if (o.p.y < g - 6) o.t = 0;
    if (o.t > 0 && o.p.y < 1500) return 0;
    Hr.vd = { p: o.p.clone().setY(Math.max(o.p.y, g + 8)), t: 0, R, go: 0 };
    return 1;
  };
  /* where the one from his hands ends: a great explosion, but no bomb */
  Hr.puffOff = () => {
    Hr.vd = null;
    if (Hr.pq) Hr.pq.q.w = 0;
  };
  const pop = (dt) => {
    const w = Hr.vd;
    if (!w) return;
    w.t += dt;
    const p = w.p,
      g = gnd(p.x, p.z);
    if (w.t < 0.3) {
      const k = w.t / 0.3;
      glow(2, p, w.R * (1 - k) ** 2 + 0.7);
      lampOn(p, w.R * 4, 5, 2.4, 8);
      Bd.pull(p, 140, 520, dt, 20);
      if (!w.s) (w.s = 1), wave(p, 190, 0.3, [2, 0.8, 3.8], -2);
      return;
    }
    if (!w.go) {
      w.go = 1;
      const low = p.y - g < 60;
      wave(p, 230, 0.6, [5, 2.6, 7], 2.4);
      wave(p, 620, 1.6, [2, 0.9, 3.4], 1.6);
      Gs.shock?.(p, 260);
      gone(p, 42, 1);
      Rx.blast(p.clone(), V3(0, 10, 0), 17);
      for (const [q, v, e] of [['boom', 1.5, 0.34], ['boom', 1.2, 0.6], ['impact', 1.2, 0.45], ['rubble', 1.2, 0.6]]) Snd.at?.(q, p, G.cam.position, v, e);
      Bl.shake = Math.max(Bl.shake || 0, 2 * ss(2600, 200, p.distanceTo(S.pos)));
      /* ring after ring, one blow after the other */
      for (let i = 0; i < 20; i++) {
        const o = i < 8 ? 0 : 1,
          an = (o ? (i - 8) / 12 : i / 8) * TAU + o * 0.2,
          r = o ? 105 : 58,
          n = V3(Math.cos(an), 0.05, Math.sin(an)),
          q = p.clone().addScaledVector(n, r);
        q.y = Math.max(gnd(q.x, q.z) + 9, p.y - 10);
        if (solid(q.x, q.y, q.z) || solid(q.x + n.x * 12, q.y, q.z + n.z * 12)) O.push({ k: 'air', t: 0.03 + i * 0.035, r: o ? 20 : 26, p: q, n, pw: o ? 1.05 : 1.6 });
      }
      Bd.shove(p, 170, 95);
      Du.push(p, 170, 80, 0.8);
      Cars.near(p.x, p.z, 170);
      toss(p, 170, 80);
      harm(p, 120, 3);
      if (low) {
        Gd.crater(p.clone().setY(g), 34, 4);
        G.folk?.blast?.(V3(p.x, g + 1, p.z), 70, 60);
        for (let i = 0; i < 46; i++) {
          const an = Math.random() * TAU,
            u = rnd(35, 95);
          Ash.puff(p.x + Math.cos(an) * 30, g + 2 + Math.random() * 6, p.z + Math.sin(an) * 30, Math.cos(an) * u, 3 + Math.random() * 9, Math.sin(an) * u, 8 + Math.random() * 7, 11, 8 + Math.random() * 6, 0.85, 1, 0.15, 1);
        }
      }
      for (const k of ['chunk', 'stone', 'plate']) Gt.burst(k, p, V3(0, 30, 0), k === 'stone' ? 500 : 220, 70, { r: 14, s: 1.3 });
      for (let i = 0; i < 90; i++) d.set(rn(), rn() + 0.15, rn()).normalize(), Fx.emit({ p: p.clone(), v: d.clone().multiplyScalar(rnd(90, 320)), s: 0.3, type: 2, life: 0.5 + Math.random() * 0.8, a: 1.9, c: i % 3 ? [1.6, 0.9, 1.5] : [1.8, 1, 0.5], drag: 1.2, streak: 0.03 });
      pay(40);
    }
    if (w.t < 3) lampOn(p, 210, 26 * Math.exp(-w.t * 3) + 0.01, 15 * Math.exp(-w.t * 3), 15 * Math.exp(-w.t * 3.4));
    /* its dust climbs, and rolls over at the top */
    if (w.t < 4 && (w.q = (w.q || 0) - dt) < 0) {
      w.q = 0.05;
      const k = 1 - w.t / 5;
      Ash.puff(p.x + rn() * 26, Math.max(g, p.y - 20) + 4 + Math.random() * 12, p.z + rn() * 26, rn() * 9, 52 * k + Math.random() * 16, rn() * 9, 11 + Math.random() * 6, 10, 9 + Math.random() * 6, 0.9, 0.42, 0.5, 1);
    }
    /* a small cloud of the great kind stands over the place for a while */
    if (Hr.pq) {
      const t = w.t - 0.3,
        u = t * 1.7,
        T = 95 * (1 - Math.exp(-u / 95)),
        M = 0.27,
        P = Hr.pq;
      P.q.set(p.x, p.z, u, 1);
      P.s.set((520 + 118 * T ** 0.86) * M, (40 + 78 * T ** 0.75) * M, (90 + 330 * (1 - Math.exp(-u / 0.5)) + 88 * T ** 0.58) * M, (110 + 40 * T ** 0.6) * M);
      P.g.set(-1.1 * u ** 0.62, 74 * u ** 0.9 * M, (760 * (1 - Math.exp(-u / 1.8)) + 30 * T) * M, ss(0, 0.12, t) * ss(20, 11, t));
      P.h.set(17 * Math.exp(-u * 1.25) + 1.5 * Math.exp(-u / 3.4), 5.2 * Math.exp(-u / 14) * ss(0.2, 2.2, u), 0, 0.9 / Math.max(0.05, G.expo));
    }
    if (w.t > 20) Hr.puffOff();
  };
  /* Blue follows his eyes, a little behind them */
  const AOR = 74;
  const azure = (dt) => {
    const w = Hr.ao;
    if (!w) return;
    w.t += dt;
    if (w.t > w.T || Hr.dead) {
      /* it closes: what it had gathered drops and bursts apart a little */
      Hr.ao = null;
      wave(w.p, 60, 0.35, [0.5, 1.6, 4], 1.4);
      smash(w.p.clone(), UP.clone(), 15, 0.9);
      boomS(0.7, 1.1);
      return;
    }
    const far = Math.min(80, 12 + w.t * 90),
      D = Math.min((ray(EY, AIM, far + 6, w0) || far + 6) - 3, far);
    w.D += (Math.max(9, D) - w.D) * (1 - Math.exp(-dt * 5));
    a.copy(EY).addScaledVector(AIM, w.D);
    a.y = Math.max(a.y, gnd(a.x, a.z) + 4);
    a.sub(w.p);
    const l = a.length(),
      st = Math.min(l, (60 + l * 5) * dt);
    if (l > 0.01) w.p.addScaledVector(a, st / l);
    if ((w.q = (w.q || 0) - dt) < 0) (w.q = 0.4), street(w.p.x, w.p.z);
    const k = ss(0, 0.4, w.t) * 1.15;
    suck(w, w.p, AOR, k, dt, 1);
    glow(0, w.p, (3.7 + 0.35 * Math.sin(G.t * 37)) * ss(0, 0.25, w.t) * ss(w.T, w.T - 0.12, w.t) + 0.2);
    Fx.emit({ p: w.p.clone(), s: 19, type: 4, life: 0.05, a: 0.55, c: [0.2, 0.5, 1], drag: 0 });
    Bl.shake = Math.max(Bl.shake || 0, 0.45 * k * ss(300, 20, w.p.distanceTo(S.pos)));
  };
  /* the two in his hands, until they are one */
  const charge = () => {
    const A = Hr.act;
    if (A?.k !== 'violet' || A.d) return;
    const t = clamp(A.t / 1.15, 0, 1),
      q = 2.1 * (1 - ss(0.35, 0.86, t)),
      an = t * t * 15;
    b.copy(EY).addScaledVector(AIM, 3.6);
    c.copy(S.R).multiplyScalar(Math.cos(an)).addScaledVector(S.U, Math.sin(an) * 0.8);
    if (t < 0.86) {
      glow(0, a.copy(b).addScaledVector(c, -q), 0.42 + 0.2 * t);
      glow(1, a.copy(b).addScaledVector(c, q), 0.42 + 0.2 * t);
    }
    if (t > 0.72) glow(2, b, 0.3 + 2.4 * ss(0.72, 1, t));
  };
  /* the skin of Infinity: next to nothing, until something touches it; then rings run over it from that place */
  let shell = null;
  const infinity = (dt) => {
    const on = Hr.inf > 0;
    if (!on && !shell?.visible) return;
    if (!shell) {
      shell = new THREE.Mesh(
        new THREE.SphereGeometry(1, 48, 32),
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
          uniforms: { uT: G.u.uT, uA: { value: 0 }, uH: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 1, 0, 9)) } },
          vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelMatrix*vec4(position,1.);vN=normal;vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
          fragmentShader: 'uniform float uT,uA;uniform vec4 uH[4];varying vec3 vN,vV;void main(){vec3 n=normalize(vN);float f=1.-abs(dot(n,normalize(vV))),e=pow(f,7.)*smoothstep(1.,.93,f)*.42+.0025;for(int i=0;i<4;i++){float a=acos(clamp(dot(n,uH[i].xyz),-1.,1.)),t=uH[i].w;if(t>1.)continue;float k=(1.-t)*(1.-t);e+=k*(exp(-pow((a-t*2.2)*9.,2.))+.6*exp(-pow((a-t*1.4)*13.,2.))+.8*exp(-a*a*26.));}gl_FragColor=vec4(vec3(.42,.78,1.25)*e*uA,1.);}',
        }),
      );
      shell.frustumCulled = false;
      shell.renderOrder = 6;
      shell.userData.fz = 1;
      G.scene.add(shell);
    }
    const u = shell.material.uniforms;
    for (const h of u.uH.value) h.w += dt * 1.6;
    Hr.ia = clamp((Hr.ia || 0) + (on ? dt * 5 : -dt * 4), 0, 1);
    u.uA.value = Hr.ia;
    shell.visible = Hr.ia > 0;
    shell.position.copy(S.pos).addScaledVector(UP, 0.1);
    shell.scale.setScalar(2.3 * (0.7 + 0.3 * Hr.ia));
    if (!on) return;
    if ((Hr.iq = (Hr.iq || 0) - dt) < 0) (Hr.iq = 0.1), Bd.shove(S.pos, 8, 9), Hr.v.length() < 60 && Du.push(S.pos, 6, 7, 0);
    if ((Hr.inf -= dt) <= 0 || Hr.dead) {
      Hr.inf = 0;
      Hr.inv = Math.max(Hr.inv || 0, 0.9);
      wave(S.pos, 60, 0.4, [0.7, 1.2, 1.8], 1.4);
      boomS(0.8, 1.2);
    }
  };
  /* something has come as far as it can */
  Hr.touch = (p) => {
    if (!shell) return;
    const H = shell.material.uniforms.uH.value,
      h = H.reduce((x, y) => (y.w > x.w ? y : x));
    a.copy(p || G.cam.position).sub(S.pos).normalize();
    h.set(a.x, a.y, a.z, 0);
    if (G.t - (Hr.it || -9) > 0.09) (Hr.it = G.t), Snd.play('tear', 0.16, 3);
  };
  const waves = (dt) => {
    for (const m of ring) {
      const w = m.userData.w;
      if (!w) continue;
      w.T += dt;
      const t = w.T / w.t;
      if (t >= 1) {
        m.userData.w = null;
        m.visible = false;
        continue;
      }
      m.position.copy(w.p);
      /* less than nothing: it runs inwards */
      const back = w.pw < 0;
      m.scale.setScalar(Math.max(0.1, back ? w.R * (1 - t) ** 1.6 : w.R * (1 - (1 - t) ** 2.2)));
      m.material.uniforms.uP.value = back ? -w.pw * 0.45 * Math.min(1, t * 3) : w.pw * 0.5 * (1 - t) ** 1.6;
    }
  };
  const set = () => {
    /* he lies along the way he flies when he is fast, and stands in the air when he is slow */
    E.set(Hr.dead ? 0 : Hr.pit * (0.25 + 0.75 * clamp(Hr.tilt / -1.4, 0, 1)), Hr.yaw, Hr.lean, 'YXZ');
    q0.setFromEuler(E);
    q1.setFromAxisAngle(a.set(1, 0, 0), Hr.tilt);
    Hr.g.quaternion.copy(q0).multiply(q1);
    Hr.g.position.copy(S.pos);
    /* standing in the air he rises and sinks a little */
    if (!Hr.dead && !(Hr.frz > 0)) {
      Hr.bb = (Hr.bb || 0) + ((Hr.v.length() < 9 && S.pos.y > gnd(S.pos.x, S.pos.z) + 3 ? 1 : 0) - (Hr.bb || 0)) * 0.05;
      Hr.g.position.y += Hr.bb * (0.075 * Math.sin(G.t * 1.35) + 0.03 * Math.sin(G.t * 2.3));
    }
    Hr.g.updateMatrixWorld(true);
  };
  const body = (dt) => {
    const A = Hr.act,
      V = Hr.v.length(),
      fw = Hr.v.dot(S.F),
      side = Hr.v.dot(S.R),
      go = ss(30, 130, fw);
    let P = Mv.rest(go, V, POSE);
    if (A) P = A.k === 'jab' ? [POSE.punch, POSE.jab, POSE.kick][A.i] : A.k === 'wind' ? POSE.wind : A.k === 'seize' ? (A.st ? POSE.choke : POSE.fly) : A.k === 'punch' ? POSE.punch : A.k === 'throw' || A.k === 'violet' ? POSE.throw : A.k === 'slam' ? POSE.slam : A.k === 'gather' || (A.k === 'fall' && A.st < 2) ? POSE.gather : P;
    if (Hr.gp > 0) P = Mv.P.hurt;
    const z = A ? Mv.zero(A, POSE) : null;
    Mv.sway(NOW, Hr.v, Hr.g.quaternion, dt);
    Hr.yw = (Hr.yw || 0) + ((dt > 0 ? Math.atan2(Math.sin(Hr.yaw - (Hr.y0 ?? Hr.yaw)), Math.cos(Hr.yaw - (Hr.y0 ?? Hr.yaw))) / dt : 0) - (Hr.yw || 0)) * (1 - Math.exp(-dt * 9));
    Hr.y0 = Hr.yaw;
    pose(Mv.air(NOW, z?.P || P, side, Hr.v.y, fw, Hr.yw, dt, z ? 0.45 : 1 - 0.45 * go), dt, z ? z.k : 6.5 + 2 * go);
    let T = -1.38 * go + clamp(-fw * 0.004, -0.25, 0.3) * (1 - go);
    if (A?.k === 'slam') T = 0.25;
    if (A?.k === 'fall') T = A.st === 2 ? -1.5 : 0;
    if (['punch', 'throw', 'violet', 'jab', 'wind', 'gather'].includes(A?.k)) T *= 0.25;
    if (A?.k === 'seize') T = A.st ? 0 : -1.3;
    /* on springs that swing a little past: he has a weight */
    const sp = (n, to, w) => {
      const h = Math.min(dt, 0.05) / 2;
      for (let i = 0; i < 2; i++) (Hr[n + 'v'] = (Hr[n + 'v'] || 0) + ((to - Hr[n]) * w * w - 2 * 0.72 * w * (Hr[n + 'v'] || 0)) * h), (Hr[n] += Hr[n + 'v'] * h);
    };
    sp('tilt', T, 9);
    sp('lean', clamp(-side * 0.012 - clamp((Hr.mv || 0) * 0.03, -0.6, 0.6) * go, -0.9, 0.9), 7.5);
    set();
    /* bands of light behind his fists, images behind him when he dashes, and what gathers in his hands */
    const hit = A && ['jab', 'punch', 'throw', 'violet'].includes(A.k) ? 1 : 0;
    Mv.darkStep(dt);
    arcs[0].step(M.faR, S.pos, dt, hit, 7, 20);
    arcs[1].step(M.faL, S.pos, dt, hit, 7, 20);
    arcs[2].step(M.shR, S.pos, dt, A?.k === 'jab' && A.i === 2 ? 1 : 0, 8, 22);
    ghost.step(dt, Hr.up > 0 || A?.k === 'dash' || (A?.k === 'punch' && A.bo && V > 90), 0.03);
    if (z?.hot > 0.2)
      for (const [q, col] of A.m === 'r' ? [['faR', [3, 0.5, 0.3]]] : [['faR', [3, 0.5, 0.35]], ['faL', [0.35, 1.1, 3.2]]]) {
        cp1.set(0, -0.36, 0).applyMatrix4(M[q].matrixWorld);
        for (let i = 0; i < 2; i++) {
          a.set(rn(), rn(), rn()).normalize();
          const l = rnd(0.4, 1.3);
          Fx.emit({ p: cp1.clone().addScaledVector(a, l), v: a.clone().multiplyScalar(-l * 5).add(Hr.v), s: 0.014, type: 2, life: 0.18, a: 1.5, c: col, drag: 0, streak: 0.03 });
        }
      }
  };
  let arcs = null,
    ghost = null,
    BODY = null;
  /* who he is this time: 0 Zero, 1 One. One is put off for now (Kevin, 29 Dec): only with ?one=1 in the address */
  Hr.one = /[?&]one=1/.test(location.search) ? 1 : 0;
  Hr.wear = (i) => {
    Hr.one = i ? 1 : 0;
    const q = BODY[Hr.one],
      z = BODY[1 - Hr.one];
    z.g.visible = false;
    z.gh.off();
    Object.assign(M, q.M);
    Hr.g = q.g;
    ghost = q.gh;
    Hr.mHot = q.HOT;
    Hr.mCore = q.CORE;
    dome.visible = dome.userData.floor.visible = false;
    dome = domes[Hr.one];
    faces();
  };
  const cp1 = V3();

  /* the skirt of cloud round him while he breaks through the sound */
  const mq = new THREE.Quaternion();
  Hr.mist = () => {
    if (!(Hr.cone > 0.03)) return;
    const l = Hr.v.length();
    if (l < 50) return;
    mq.setFromUnitVectors(a.set(0, 0, -1), b.copy(Hr.v).divideScalar(l));
    a.copy(S.pos).addScaledVector(b, 0.6);
    Rx.mist(a, mq, 3.1, 3.1, 3.4, 1.5 * Hr.cone, 4.7, 3);
  };

  /* ================= who comes =================
     nobody at first. When he starts to break things, tanks roll out and two fighters come; more of them after every wave */
  const law = (dt) => {
    if (Atc.mood === 'calm') return;
    if (Bo.law(dt)) return;
    Hr.wt -= dt;
    /* peace: nobody, ever. Normal: a good deal has to be broken first. Rage: a short while of fun, then they are there */
    if (Hr.sin - (Bo.base || 0) > (Atc.mood === 'mad' ? 60 : 300)) {
      Tk.want = Math.min(6, 2 + (Fj.wave || 0));
      if (!Ic.ph && Hr.wt <= 0) {
        Hr.wt = 24;
        Fj.wave = (Fj.wave || 0) + 1;
        Ic.hunt();
        if (Fj.wave < 2) Nw.tell?.('hr', '[[实验体「零」攻击市区]]，空军和装甲部队出动', '[[Experiment Zero attacks the city]], fighters and tanks sent out', 1);
      }
    }
  };
  /* fighters can't stand still behind a man who stands still: they circle him, and one after the other comes in. s: the fighter, k: its side */
  Hr.chase = (s, k, dt, D) => {
    s.hw = (s.hw ?? rnd(2, 6)) - dt;
    if (s.hw < -9) s.hw = rnd(5, 10);
    const slow = Hr.v.length() < 110;
    if (!slow) return false;
    if (s.hw < 0) {
      /* the run: straight at him, off over his head at the end */
      s.want.copy(S.pos).add(c.set(k * 30, D < 420 ? 130 : 25, k * -20));
      if (D < 330) s.hw = rnd(6, 10);
      s.wv.copy(a.copy(S.pos).sub(s.p).normalize()).multiplyScalar(190);
      s.kp = 0.9;
      s.kd = 1.2;
    } else {
      const t = Ic.t * 0.2 * k + k;
      s.want.set(S.pos.x + Math.cos(t) * 1050, Math.max(S.pos.y + 170, 330), S.pos.z + Math.sin(t) * 1050);
      s.wv.set(-Math.sin(t) * 210 * k, 0, Math.cos(t) * 210 * k);
      s.kp = 0.35;
      s.kd = 1;
    }
    s.ff = null;
    s.vmax = 240;
    s.burn = D > 1500 ? 1 : 0;
    s.look = 1;
    return true;
  };

  /* ================= the picture ================= */
  const cp = V3(),
    cl = V3();
  Hr.camera = (cm, dt, cut, look, zoom) => {
    if (Hr.cut) (cut = true), (Hr.cut = 0);
    const V = Hr.v.length(),
      A = Hr.act,
      go = ss(60, 330, V),
      ultra = ss(345, 640, V),
      z = clamp(zoom, 0.6, 3);
    /* over his right shoulder; the faster, the further behind */
    let R = (6 + 0.9 * go + 0.7 * ultra) * z;
    if (A?.k === 'fall') R = A.st < 2 ? 9 : 26;
    if (Hr.dead) R = 8;
    /* near, when he fights with his hands; nearest, when he has him by the neck */
    const cl1 = A?.k === 'seize' && A.st ? 1 : 0,
      cl2 = !cl1 && Bo.live && Bo.p.distanceTo(S.pos) < 12 ? 1 : 0;
    Hr.cl = (Hr.cl || 0) + (cl1 + cl2 * 0.35 - (Hr.cl || 0)) * (1 - Math.exp(-dt * 7));
    if (!Hr.dead) R *= 1 - 0.5 * Hr.cl;
    b.copy(S.pos).addScaledVector(UP, 0.72 + 0.5 * go);
    c.copy(b).addScaledVector(S.R, 0.9 * (1 - 0.5 * go) + 0.75 * Hr.cl).addScaledVector(S.F, -R).addScaledVector(S.U, 1.15 + 0.5 * go - 0.75 * Hr.cl);
    if (Hr.dead) c.copy(b).add(a.set(Math.cos(Hr.dead * 0.25) * R, 4, Math.sin(Hr.dead * 0.25) * R));
    /* a wall between him and the picture: come nearer */
    let k = 1;
    for (let t = 0.15; t <= 1; t += 0.12) {
      a.copy(b).lerp(c, t);
      if (solid(a.x, a.y, a.z)) {
        k = Math.max(0.12, t - 0.16);
        break;
      }
    }
    /* when he goes through houses the picture goes after him: it does not jump to his neck at every wall */
    k = Math.max(k, ss(60, 110, V));
    k = Hr.ck = cut ? k : k < (Hr.ck ?? 1) ? Hr.ck + (k - Hr.ck) * (1 - Math.exp(-dt * 22)) : Hr.ck + (k - Hr.ck) * (1 - Math.exp(-dt * 5));
    c.lerp(b, 1 - k);
    const g = gnd(c.x, c.z) + 0.5;
    if (c.y < g) c.y = g;
    /* the picture hangs on him by a spring: he pulls away when he takes off, it catches up */
    if (cut) cp.copy(c).sub(S.pos);
    else cp.lerp(a.copy(c).sub(S.pos), 1 - Math.exp(-dt * 13));
    cm.position.copy(S.pos).add(cp).addScaledVector(Hr.v, -0.0032 * (1 - go * 0.45));
    cm.up.set(0, 1, 0);
    if (Hr.dead) {
      cm.lookAt(S.pos);
    } else {
      cm.quaternion.copy(S.q);
      cm.rotateZ(-Hr.lean * 0.12 * go);
      cm.rotateX(look.y * -0.6);
      cm.rotateY(-look.x);
    }
    const sh = clamp((S.shake || 0) * 0.8 + (Bl.shake || 0) * 0.7 + go * 0.1 + ultra * 0.16, 0, 2.2);
    if (sh > 0.01) {
      const t = G.t * 23;
      cm.rotateX((Math.sin(t * 1.3) + Math.sin(t * 2.17 + 1)) * 0.0034 * sh);
      cm.rotateY((Math.sin(t * 1.1 + 2) + Math.sin(t * 1.9)) * 0.0034 * sh);
      cm.rotateZ(Math.sin(t * 0.8) * 0.0024 * sh);
    }
    S.shake = Math.max(0, (S.shake || 0) - dt * 2);
    cm.near = Hr.cl > 0.02 || k < 0.9 ? 0.14 : 0.45;
    Hr.zoom = Math.max(0, (Hr.zoom || 0) - dt * 2.4);
    const fv = 62 + 20 * go + 7 * ultra + (A?.k === 'dash' ? 6 : 0) - 14 * Hr.zoom;
    cm.fov = cut ? fv : cm.fov + (fv - cm.fov) * (1 - Math.exp(-dt * 6));
    cm.updateProjectionMatrix();
    void cl;
  };

  /* ================= what one sees of it on the glass: small, at the lower edge ================= */
  let UI = null,
    cells = [],
    HU,
    HB,
    bar,
    uz = null;
  const ui = () => {
    if (UI) return UI;
    const st = document.createElement('style');
    st.textContent =
      '#hrH{position:fixed;left:18px;bottom:16px;width:clamp(140px,12.5vw,240px);z-index:3;pointer-events:none;display:flex;align-items:center;gap:8px;color:#fff;font:700 13px/1 Barlow,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px #000c}#hrH[hidden]{display:none}#hrH .h{position:relative;flex:1;height:11px;overflow:hidden;background:#0a1218b8;clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%)}#hrH .h i,#hrH .h s{position:absolute;inset:0;transform-origin:0 50%}#hrH .h s{background:#fff4e6}#hrH .h i{background:linear-gradient(#ffd06a,#ff7a45)}#hrH.lo .h i{background:linear-gradient(#ff8a70,#e8281e)}#hrH.inf .h i{background:linear-gradient(#e6f6ff,#8ecbff)}#hrH b{min-width:26px;text-align:right}body.hrF #map{bottom:36px}body.nw #hrH{margin-bottom:30px}#hrU{position:fixed;left:50%;bottom:42px;transform:translateX(-50%);z-index:3;display:grid;justify-items:center;gap:9px;pointer-events:none;color:#fff;font-family:Barlow,"Microsoft YaHei",sans-serif}#hrU[hidden]{display:none}#hrU .h{width:min(330px,40vw);height:7px;border-radius:4px;background:#0a1218a8;overflow:hidden}#hrU .h i{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#ff7a45,#ffd06a)}#hrU .r{display:flex;gap:7px}#hrU .c{position:relative;width:48px;height:50px;border-radius:8px;background:#0a1218b0;overflow:hidden;display:grid;place-items:center}#hrU .c svg{width:23px;height:23px;margin-top:-8px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#hrU .c u{position:absolute;inset:0;background:#060b10d8;transform-origin:50% 0}#hrU .c b{position:absolute;left:5px;top:2px;font-size:11px;line-height:1.2;font-weight:700;opacity:.85}body.hrF #view{cursor:none}body:has(#hrU:not([hidden])) #atc{bottom:138px}#hrU .c.on2{box-shadow:0 0 0 2px #ffd06a}#hrU .c.x{width:58px;height:58px;margin-top:-6px}#hrU .c.x svg{width:31px;height:31px;stroke:#7fe3ff}#hrU .c.k2 svg{stroke:#cfeaff}#hrU .c.on3{box-shadow:0 0 0 2px #cfeaff}#hrU .c.kf svg{stroke:#c892ff}#hrU .c.big{width:58px;height:58px;margin-top:-6px;box-shadow:0 0 0 2px #b98cff,0 0 14px #9a5cffaa}#hrU .c.big.off{box-shadow:none}#hrU .c.big svg{stroke:#d9b8ff}#hrU .c.big.off svg{opacity:.18}#hrU .c.big em{position:absolute;top:15px;left:0;right:0;text-align:center;font:700 19px/1 Barlow,sans-serif;font-style:normal}#hrU .c.big span{bottom:7px}#hrU .c.big i{position:absolute;left:5px;right:5px;bottom:3px;height:3px;border-radius:2px;background:#ffffff2e;overflow:hidden}#hrU .c.big i s{display:block;height:100%;background:linear-gradient(90deg,#6db4ff,#c892ff,#ff7a6a);transform-origin:0 50%}#hrU .c.kr svg{stroke:#ff7565}#hrU .c.kq svg{stroke:#6db4ff}#hrU .c.x.on{box-shadow:0 0 0 2px #7fe3ff,0 0 18px #48c8ff90}#hrU .c span{position:absolute;bottom:2px;left:0;right:0;text-align:center;font-size:9.5px;white-space:nowrap;opacity:.8}';
    document.head.append(st);
    UI = document.createElement('div');
    UI.id = 'hrU';
    UI.hidden = true;
    const IC = {
      1: 'M8 21v-5l-3-4V7a1.4 1.4 0 0 1 2.8 0v3M7.8 9V4a1.4 1.4 0 0 1 2.8 0v5M10.600 9V3.400a1.4 1.4 0 0 1 2.8 0V9M13.400 9V5a1.4 1.4 0 0 1 2.8 0v8l-2 4v4',
      e: 'M3 16v-4l3-5h11l4 5v4zM7 16v2M17 16v2M3 12h18M12 5V1M9 3l3-2 3 2',
      q: 'M12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3M12 7a5 5 0 0 1 5 5M12 17a5 5 0 0 1-5-5M20.500 12A8.500 8.500 0 0 0 12 3.500M3.500 12a8.500 8.500 0 0 0 8.500 8.500',
      r: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 7V2M10 4l2-2 2 2M12 17v5M10 20l2 2 2-2M7 12H2M4 10l-2 2 2 2M17 12h5M20 10l2 2-2 2',
      f: 'M9 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M15 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 9v6',
      2: 'M8 8.500a3.500 3.500 0 1 0 0 7c3.500 0 4.500-7 8-7a3.500 3.500 0 1 1 0 7c-3.500 0-4.500-7-8-7',
      4: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2c6 1 9 5 9 10M12 22c-6-1-9-5-9-10M2 6c3-3 7-3 10 0M22 18c-3 3-7 3-10 0',
      g: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 1.6a10.4 10.4 0 1 0 0 20.8 10.4 10.4 0 0 0 0-20.8',
      v: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8.5a2.4 3.5 0 1 0 0 7 2.4 3.5 0 0 0 0-7M5 19l-2 3M19 19l2 3M12 1V0',
      x: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3.5 2.5M4 4l16 16',
      3: 'M20 3l-9 9M20 3l-3 7M20 3l-7 3M9 11a4 4 0 1 0 4 4M3 22c3-2 5 1 8-1s6 2 10-1',
    };
    HB = document.createElement('div');
    HB.id = 'hrH';
    HB.hidden = true;
    HB.innerHTML = '<div class="h"><s></s><i></i></div><b></b>';
    bar = HB.querySelector('i');
    document.body.append(HB);
    const R = document.createElement('div');
    R.className = 'r';
    ICO = [IC, { ...IC, ...IC1 }];
    cells = SK.map(([k]) => {
      const c = document.createElement('div');
      c.className = 'c k' + k + (k === 'x' || k === 'v' ? ' x' : '');
      c.innerHTML = `<svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg><u></u><b>${k.toUpperCase()}</b><span></span>`;
      R.append(c);
      return c;
    });
    /* the last one: its rest runs along a bar */
    HU = document.createElement('div');
    HU.className = 'c big';
    HU.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7M12 5V1.500M12 22.500V19M5 12H1.500M22.500 12H19"/></svg><em></em><b>Q+R</b><span></span><i><s></s></i>';
    R.append(HU);
    UI.append(R);
    document.body.append(UI);
    return UI;
  };
  /* his pictures and names on the keys */
  const faces = () => {
    if (!cells.length) return;
    SK.forEach(([k], i) => cells[i].querySelector('path').setAttribute('d', ICO[Hr.one][k]));
    UI.classList.toggle('one', !!Hr.one);
    uz = null;
  };
  const IC1 = {
    q: 'M4 20L20 4M3 13L13 3M11 21L21 11',
    r: 'M3 21L15 9M15 9l1-5 4-1-1 4-4 2M6 18c-1-3 1-5 3-5M9 15c3-1 5 0 5 2',
    f: 'M4 8h16M4 16h16M8 4v16M16 4v16M2 12h20M12 2v20',
    4: 'M12 2l-2 5 3 3-4 4 3 3-2 5M10 7L5 9M13 10l6 1M9 14l-6 2M12 17l6 3',
    2: 'M12 3l2 4 4-1-1 4 4 2-4 2 1 4-4-1-2 4-2-4-4 1 1-4-4-2 4-2-1-4 4 1z',
    x: 'M12 12L4 4M12 12l9-6M12 12l7 8M12 12L4 19M12 12V2M12 12h9M12 12v9M12 12H3',
    v: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M5 17L19 7M7 19L20 11M4 12L15 5',
    g: 'M3 12h12M9 6l8 6-8 6M17 5v14M21 7v10',
  };
  let ICO = null;
  const scr = (p, cm) => {
    b.copy(p).project(cm);
    return b.z < 1 && b.z > -1;
  };
  Hr.draw = (g, W, H, cm, hide, zh) => {
    UI.hidden = HB.hidden = !!hide;
    document.body.classList.toggle('hrF', !hide);
    if (hide) return;
    const hq = clamp(Hr.hp / 100, 0, 1).toFixed(3);
    if (HB.q !== hq) {
      HB.q = hq;
      bar.style.transform = `scaleX(${hq})`;
      HB.lastChild.textContent = Math.ceil(Hr.hp);
      HB.classList.toggle('lo', Hr.hp < 30);
      HB.at = G.t;
    }
    {
      /* what was just lost stays white for a moment, then follows. Moved by hand: a CSS transition here made the browser
         build and drop a layer of its own over the picture at every blow, and the picture stood still for a quarter of a second */
      const now = G.t,
        d = clamp(now - (HB.wt ?? now), 0, 0.1),
        w = HB.w ?? +hq;
      HB.wt = now;
      HB.w = w <= +hq ? +hq : now - HB.at < 0.15 ? w : Math.max(+hq, w - d * (0.12 + (w - hq) * 7));
      const t = HB.w.toFixed(3);
      if (HB.ws !== t) HB.querySelector('s').style.transform = `scaleX(${(HB.ws = t)})`;
    }
    if (HB.f !== Hr.inf > 0) HB.classList.toggle('inf', (HB.f = Hr.inf > 0));
    kit().forEach(([k, , t, a1, a2], i) => {
      const u = cells[i].children[1],
        q = k === 'x' ? 1 - Hr.ult / 100 : k === 'v' ? 1 - Hr.ult2 / 100 : t ? (Hr.cd[k] || 0) / t : 0;
      u.style.transform = `scaleY(${clamp(q, 0, 1).toFixed(3)})`;
      if (k === 'x') cells[i].classList.toggle('on', Hr.ult >= 100);
      if (k === 'v') cells[i].classList.toggle('on', Hr.ult2 >= 100);
      if (uz !== zh) cells[i].children[3].textContent = zh ? a1 : a2;
      if (k === 'e') cells[i].classList.toggle('on2', GR.length > 0);
      if (k === '2') cells[i].classList.toggle('on3', Hr.inf > 0);
    });
    {
      const q = Math.ceil(Hr.cd.both || 0),
        r = (1 - (Hr.cd.both || 0) / BOTH).toFixed(3);
      if (uz !== zh) HU.children[3].textContent = zh ? '终极' : 'Ultimate';
      if (HU.q !== q) (HU.q = q), (HU.children[1].textContent = q || ''), HU.classList.toggle('off', q > 0);
      if (HU.r !== r) HU.lastChild.firstChild.style.transform = `scaleX(${(HU.r = r)})`;
    }
    uz = zh;
    const k = clamp(H / 900, 0.7, 1.35);
    if (Hr.red > 0) {
      const q = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
      q.addColorStop(0, 'rgba(255,40,20,0)');
      q.addColorStop(1, `rgba(255,40,20,${0.34 * Hr.red})`);
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    }
    if (Hr.ch > 4) {
      const q = Math.min(1, Hr.chT / 0.8);
      g.textAlign = 'right';
      g.fillStyle = `rgba(255,255,255,${0.95 * q})`;
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = 6;
      g.font = `700 ${Math.round((34 + 8 * Hr.chk) * k)}px Barlow,sans-serif`;
      g.fillText(Hr.ch, W - 74 * k, H * 0.42);
      g.font = `600 ${Math.round(12 * k)}px Barlow,"Microsoft YaHei",sans-serif`;
      g.textAlign = 'left';
      g.fillText(zh ? '连锁' : 'chain', W - 68 * k, H * 0.42);
      g.fillStyle = `rgba(255,190,90,${0.9 * q})`;
      g.fillRect(W - 134 * k, H * 0.42 + 8 * k, 100 * k * clamp(Hr.chT / 3, 0, 1), 2 * k);
      g.shadowBlur = 0;
    }
    {
      const v = Hr.v.length();
      g.textAlign = 'right';
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = 5;
      g.fillStyle = v > 343 ? 'rgba(255,205,120,.96)' : 'rgba(255,255,255,.92)';
      g.font = `700 ${Math.round(27 * k)}px Barlow,sans-serif`;
      g.fillText(Math.round(v * 3.6), W - 62 * k, H - 60 * k);
      g.font = `600 ${Math.round(11 * k)}px Barlow,sans-serif`;
      g.textAlign = 'left';
      g.fillText('km/h', W - 56 * k, H - 60 * k);
      g.shadowBlur = 0;
    }
    if (Hr.dead) return;
    const line = (...p) => {
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
      g.stroke();
    };
    /* where he aims */
    const x = ((Fj.mx || 0) * 0.5 + 0.5) * W,
      y = (0.5 - (Fj.my || 0) * 0.5) * H,
      s = (Hr.lz ? 6 : 9) * k;
    g.lineWidth = 2 * k;
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 3;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(x + i * s, y + j * s, x + i * (s + 6 * k), y + j * (s + 6 * k));
    g.fillStyle = '#fff';
    g.fillRect(x - k, y - k, 2 * k, 2 * k);
    if (Hr.act?.k === 'wind') {
      /* how far the heavy fist is drawn back */
      g.beginPath();
      g.arc(x, y, 21 * k, -Math.PI / 2, -Math.PI / 2 + TAU * Hr.fu);
      g.strokeStyle = Hr.fu >= 1 ? '#ffd06a' : 'rgba(255,255,255,.92)';
      g.lineWidth = 3 * k;
      g.stroke();
      g.lineWidth = 2 * k;
    }
    /* those who are after him */
    const M1 = Ic.inb;
    Bo.draw(g, W, H, cm, k, zh);
    for (const e of [...Ic.L.map((q) => q && !q.dead && [q.p, 0]), ...Tk.L.map((t) => !t.dead && [t.p, 0]), Bo.live && [Bo.p, 1], M1 && [M1.p, 1]]) {
      if (!e || (e[0] === Bo.p && Bo.p.distanceTo(S.pos) < 9)) continue;
      g.strokeStyle = g.fillStyle = e[1] ? 'rgba(255,92,74,.95)' : 'rgba(255,176,74,.85)';
      a.copy(e[0]).sub(cm.position).applyQuaternion(q0.copy(cm.quaternion).conjugate());
      const an = Math.atan2(a.x, a.y),
        v = scr(e[0], cm),
        bo = Bo.live && e[0] === Bo.p,
        m = bo ? 1.7 : 1;
      if (bo && Bo.a && !Bo.a.s && Math.sin(G.t * 40) > 0) g.strokeStyle = g.fillStyle = '#fff';
      if (bo) g.font = `700 ${Math.round(13 * k)}px Barlow,sans-serif`, (g.textAlign = 'center');
      if (v && Math.abs(b.x) < 0.95 && Math.abs(b.y) < 0.95) {
        const X = (b.x * 0.5 + 0.5) * W,
          Y = (0.5 - b.y * 0.5) * H - 14 * k,
          w = 5.5 * k * m;
        if (bo) g.fillText(`${Math.round(e[0].distanceTo(S.pos))} m`, X, Y - w - 6 * k);
        g.beginPath();
        g.moveTo(X - w, Y - w);
        g.lineTo(X + w, Y - w);
        g.lineTo(X, Y + w * 0.7);
        g.closePath();
        g.fill();
      } else {
        g.save();
        g.translate(W / 2 + Math.sin(an) * 190 * k, H / 2 - Math.cos(an) * 190 * k);
        if (bo) g.fillText(`${Math.round(e[0].distanceTo(S.pos))} m`, -Math.sin(an) * 30 * k, Math.cos(an) * 30 * k + 5 * k);
        g.rotate(an);
        g.beginPath();
        g.moveTo(0, -10 * k * m);
        g.lineTo(6 * k * m, 5 * k * m);
        g.lineTo(-6 * k * m, 5 * k * m);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
    g.shadowBlur = 0;
  };

  /* ================= tanks =================
     the shape is Astra's (tank.js), an own design: hull and tower are two meshes, the gun is a third that can rise */
  Tk.S = [];
  const R0 = 1.62;
  Tk.prep = () => {
    const mt = Hd.mat(),
      G1 = TankModel();
    Tk.P = Array.from({ length: 6 }, () => {
      const m = G1.map((g) => {
        const o = new THREE.Mesh(g, mt);
        o.castShadow = o.receiveShadow = true;
        o.userData.fz = 1;
        return o;
      });
      const T = new THREE.Group();
      T.add(m[0]);
      const t2 = new THREE.Group();
      t2.position.set(0, 1.49, 0);
      t2.add(m[1]);
      const t3 = new THREE.Group();
      t3.position.set(0, 0.54, -1.37);
      t3.add(m[2]);
      t2.add(t3);
      G.scene.add(T);
      G.scene.add(t2);
      T.visible = t2.visible = false;
      return { T, tw: t2, gun: t3 };
    });
  };
  Tk.begin = () => {
    Tk.want = 0;
    Tk.nt = 0;
  };
  Tk.end = () => {
    for (const t of Tk.L) t.m.T.visible = t.m.tw.visible = false;
    Tk.L.length = Tk.S.length = 0;
    for (const m of Tk.P) m.used = 0;
  };
  /* open street: ground, nothing over it, room round about */
  const free = (x, z, R = 4) => {
    if (City.cls(x, z) <= 0) return false;
    for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (City.top(x + i * R, z + j * R) > gnd(x, z) + 0.7) return false;
    return Bd.pile(x, z) < GY + 1;
  };
  const come = () => {
    const m = Tk.P.find((x) => !x.used);
    if (!m) return;
    for (let i = 0; i < 30; i++) {
      const t = Math.random() * TAU,
        R = rnd(170, 430),
        x = S.pos.x + Math.cos(t) * R,
        z = S.pos.z + Math.sin(t) * R;
      if (!free(x, z)) continue;
      /* not where one looks */
      a.set(x - S.pos.x, 0, z - S.pos.z).normalize();
      if (R < 260 && a.dot(S.F) > 0.5) continue;
      let h = 0,
        best = -1;
      for (let j = 0; j < 12; j++) {
        let n = 0;
        while (n < 14 && free(x + Math.sin((j / 12) * TAU) * n * 8, z - Math.cos((j / 12) * TAU) * n * 8, 2.5)) n++;
        if (n > best) (best = n), (h = (j / 12) * TAU);
      }
      if (best < 3) continue;
      m.used = 1;
      m.T.visible = m.tw.visible = true;
      Tk.L.push({ m, p: V3(x, gnd(x, z), z), h, v: 0, ta: h, el: 0, hp: 3, dead: 0, ft: rnd(2.5, 5), rc: 0, rock: 0, tv: null });
      return;
    }
  };
  const tankHurt = (t, n, p) => {
    if (t.dead) return;
    t.hp -= n;
    if (t.hp > 0) return void (t.rock = 0.4);
    t.dead = 1e-3;
    const q = t.p.clone().setY(t.p.y + 1.6);
    Bl.boom(q, 17, {});
    Rx.strike(q.clone(), V3(0, -90, 0), 1.3);
    Bd.blast(q, 12, 30, UP);
    Snd.at?.('boom', q, G.cam.position, 1.2, 0.8);
    /* what it carried goes off: the tower flies */
    t.tv = { v: V3(rn() * 9, rnd(13, 21), rn() * 9), w: V3(rn() * 5, rn() * 3, rn() * 5) };
    Hr.ult = Math.min(100, Hr.ult + 8);
    Fj.shot = (Fj.shot || 0) + 0.06;
    void p;
  };
  const SH = Tk.S;
  Fx.flSrc.push(() => {
    if (!Hr.on) return;
    Tk.L.forEach((t, i) => {
      if (!t.dead || t.p.distanceTo(S.pos) > 900) return;
      const k = ss(45, 6, t.dead);
      Fx.fire(t.p.x, t.p.y + 1.3, t.p.z, 1.3 * k + 0.2, 3.8 * k + 0.4, 0.95 * k, (i * 0.37) % 1);
      Fx.fire(t.p.x + 0.8, t.p.y + 1.1, t.p.z + 1.6, 0.8 * k + 0.1, 2.6 * k + 0.3, 0.85 * k, (i * 0.37 + 0.4) % 1);
    });
  });
  Tk.step = (dt) => {
    if (!Tk.L.length && !Tk.want) return;
    if ((Tk.nt -= dt) < 0) {
      Tk.nt = 2.2;
      if (Tk.L.filter((t) => !t.dead).length < Tk.want) come();
    }
    for (let i = Tk.L.length - 1; i >= 0; i--) {
      const t = Tk.L[i],
        m = t.m,
        D = t.p.distanceTo(S.pos);
      if (D > 1500 || t.dead > 45) {
        m.T.visible = m.tw.visible = false;
        m.used = 0;
        Tk.L.splice(i, 1);
        continue;
      }
      if (t.dead) {
        t.dead += dt;
        if (t.tv) {
          t.tv.v.y -= 9.81 * dt;
          m.tw.position.addScaledVector(t.tv.v, dt);
          const l = t.tv.w.length();
          m.tw.quaternion.premultiply(q0.setFromAxisAngle(a.copy(t.tv.w).divideScalar(l || 1), l * dt));
          const g = Math.max(gnd(m.tw.position.x, m.tw.position.z), GY) + 0.35;
          if (m.tw.position.y < g) {
            m.tw.position.y = g;
            t.tv = null;
            Snd.at?.('thud', m.tw.position, G.cam.position, 1, 0.8);
          }
        }
        const k = ss(45, 6, t.dead);
        if ((t.sm = (t.sm || 0) - dt) < 0) {
          t.sm = 0.09;
          Fx.emit({ p: V3(t.p.x + rn(), t.p.y + 2.4, t.p.z + rn()), v: V3(rn() * 1.5 - 1, 5.5, rn() * 1.5), s: 1.1, gs: 2.6, type: 0, life: 6, a: 0.55 * k, c: [0.05, 0.047, 0.045], drag: 0.4 });
        }
        continue;
      }
      /* it drives while the way is free, turns away where it isn't, and stops to shoot */
      a.set(Math.sin(t.h), 0, -Math.cos(t.h));
      const ok = free(t.p.x + a.x * 9, t.p.z + a.z * 9, 2.2),
        go = ok && t.ft > 1.1 && D > 120;
      t.v += ((go && !t.held ? 7.5 : 0) - t.v) * Math.min(1, dt * (t.held ? 9 : 1.4));
      if (!ok) t.h += dt * 0.6 * (t.sd ??= Math.random() < 0.5 ? 1 : -1);
      t.p.addScaledVector(a, t.v * dt);
      if (!t.held && !t.air) t.p.y = gnd(t.p.x, t.p.z);
      /* the tower follows him, with a little lead */
      const T = D / 1100;
      b.copy(S.pos).addScaledVector(Hr.v, T);
      c.copy(t.p).setY(t.p.y + 2.03);
      b.sub(c);
      let da = Math.atan2(b.x, -b.z) - t.ta;
      da = ((((da + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      t.ta += clamp(da, -0.8 * dt, 0.8 * dt);
      const el = Math.atan2(b.y, Math.hypot(b.x, b.z));
      t.el += clamp(clamp(el, -0.12, 0.95) - t.el, -0.5 * dt, 0.5 * dt);
      t.ft -= dt;
      if (t.ft < 0 && !t.held && Math.abs(da) < 0.05 && Math.abs(el - t.el) < 0.06 && D < 1100 && !Hr.dead) {
        t.ft = rnd(4, 6.5);
        t.rc = 1;
        t.rock = 1;
        d.set(Math.sin(t.ta) * Math.cos(t.el), Math.sin(t.el), -Math.cos(t.ta) * Math.cos(t.el));
        c.addScaledVector(d, 6.1);
        d.x += rn() * 0.012;
        d.y += rn() * 0.012;
        d.z += rn() * 0.012;
        SH.push({ p: c.clone(), v: d.clone().normalize().multiplyScalar(1100), t: 0 });
        Po.bang(c.clone(), d.clone().multiplyScalar(30), 1.6, 1);
        Fx.emit({ p: c.clone(), s: 4, type: 4, life: 0.06, a: 1.5, c: [1, 0.8, 0.5], drag: 0 });
        for (let j = 0; j < 8; j++) Fx.emit({ p: V3(t.p.x + rn() * 6, t.p.y + 0.4, t.p.z + rn() * 6), v: V3(rn() * 12, 2, rn() * 12), s: 1.2, gs: 3, type: 0, life: 1.8, a: 0.3, c: [0.5, 0.47, 0.42], drag: 1.6 });
        Snd.at?.('boom', c, G.cam.position, 1, 1.15);
      }
      t.rc *= Math.exp(-dt * 5);
      t.rock *= Math.exp(-dt * 4);
      if (t.up) {
        if (!Hr.dom) t.up = Math.max(0, t.up - dt * 60);
        t.p.y += t.up;
      }
      m.T.position.copy(t.p);
      E.set(Math.sin(G.t * 14) * 0.05 * t.rock * Math.cos(t.ta - t.h), -t.h, 0, 'YXZ');
      m.T.quaternion.setFromEuler(E);
      m.tw.position.set(t.p.x, t.p.y + 1.49, t.p.z);
      E.set(0, -t.ta, 0);
      m.tw.quaternion.setFromEuler(E);
      m.gun.rotation.x = t.el;
      m.gun.position.z = -1.37 + 0.42 * t.rc;
    }
    /* shells: they are fast, one sees a spark go by */
    for (let i = SH.length - 1; i >= 0; i--) {
      const s = SH[i];
      s.t += dt;
      const l = s.v.length() * dt,
        n = Math.max(1, Math.ceil(l / 4));
      let hit = 0;
      a.copy(s.p);
      for (let j = 0; j < n && !hit; j++) {
        s.p.addScaledVector(s.v, dt / n);
        if (Hr.inf > 0 && s.p.distanceToSquared(S.pos) < 14) hit = 3;
        else if (s.p.distanceToSquared(S.pos) < 5.5) hit = 2;
        else if (solid(s.p.x, s.p.y, s.p.z)) hit = 1;
      }
      Fx.emit({ p: s.p.clone(), v: s.v.clone().multiplyScalar(0.02), s: 0.16, type: 2, life: 0.05, a: 2, c: [1, 0.66, 0.3], drag: 0, streak: 0.05 });
      if (hit || s.t > 2.6) {
        SH.splice(i, 1);
        if (hit === 3) Hr.touch(s.p);
        if (!hit || hit === 3) continue;
        c.copy(s.v).normalize();
        Rx.strike(s.p.clone(), s.v, 0.9);
        Rx.blast(s.p, V3(), 6);
        if (hit === 2) Hr.hurt(0.35, s.p);
        else {
          Bd.poke(s.p.clone(), s.v.clone().multiplyScalar(0.3), 280, 2.1, 1);
          Bd.blast(s.p, 9, 24, c.clone());
          const e = s.p.distanceTo(S.pos);
          if (e < 14) Hr.hurt(0.2 * ss(14, 2, e), s.p);
        }
      }
    }
  };
}
