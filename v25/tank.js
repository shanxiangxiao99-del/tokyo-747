/* The tank "Kestrel", an own design made by Astra (TK-01, for 24.44): hull, tower and gun as three shapes. Metres, forward -z, the ground at 0.
   How it drives, aims and breaks is in hero.js. */
const TankModel = () => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos;
  const paint = [0.113, 0.143, 0.106, 0.75, 0.18],
    clay = [0.153, 0.093, 0.052, 0.96, 0.02];
  const glass = [0.025, 0.145, 0.18, 0.14, 0.64];
  function model() {
    const h = new Hd.Hard(),
      t = new Hd.Hard(),
      g = new Hd.Hard();
    // Tapered armour courses, with a recessed seam between castings.
    function armour(b, rings) {
      let last;
      for (const [y, w, f, r, n] of rings) {
        const next = [
          [-w * 0.52, y, f],
          [w * 0.52, y, f],
          [w, y, n],
          [w, y, r - 0.32],
          [w - 0.32, y, r],
          [0.32 - w, y, r],
          [-w, y, r - 0.32],
          [-w, y, n],
        ];
        if (last)
          for (let i = 0; i < 8; i++) {
            const j = (i + 1) % 8;
            b.face([last[i], next[i], next[j], last[j]]);
          }
        else b.face(next);
        last = next;
      }
      b.face(last.reverse());
    }
    h.mat(paint, 0.77);
    armour(h, [
      [0.34, 1.1, -2.93, 3.05, -2.66],
      [0.95, 1.38, -3.6, 3.35, -3.1],
      [1.49, 1.32, -2.12, 3.16, -1.83],
    ]);
    h.mat('dark').box(0, 1.49, 2.2, 2.13, 0.07, 1.53);
    for (let i = 0; i < 19; i++) h.mat(paint).box(0, 1.55, 1.58 + i * 0.071, 2.04, 0.062, 0.042);
    t.mat('black').cyl([0, 0, 0], [0, 0.22, 0], 1.02, 32);
    t.mat(paint);
    armour(t, [
      [0.13, 1.28, -1.68, 1.89, -0.86],
      [0.51, 1.54, -1.96, 2.04, -0.72],
      [1, 1.14, -1.11, 1.82, -0.4],
    ]);
    let seed = 71;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const k of [-1, 1]) {
      const x = k * 1.39;
      // Tread shoes with a raised steel cleat and weathered outer pins.
      function shoe(y, z, a) {
        const u = cos(a),
          v = sin(a);
        h.mat(rand() < 0.23 ? clay : 'dark', 0.54 + rand() * 0.46).block(
          [x, y, z],
          [0.345, 0, 0],
          [0, 0.052 * u, 0.052 * v],
          [0, -0.099 * v, 0.099 * u],
          0.06,
        );
        h.mat('steel', 0.46).block([x, y + 0.057 * u, z + 0.057 * v], [0.304, 0, 0], [0, 0.014 * u, 0.014 * v], [0, -0.021 * v, 0.021 * u]);
      }
      for (let i = 0; i < 26; i++) for (const s of [-1, 1]) shoe(0.616 + 0.54 * s, (i - 12.5) * 0.22, s > 0 ? 0 : Math.PI);
      for (let i = 0; i < 8; i++)
        for (const s of [-1, 1]) {
          const a = (s * (i + 0.5) * Math.PI) / 8;
          shoe(0.616 + 0.54 * cos(a), s * 2.86 + 0.54 * sin(a), a);
        }
      for (let i = -3; i <= 3; i++) {
        const z = i * 0.89,
          y = 0.56;
        const rim = (a, b, r, c) => h.mat(c).cyl([k * a, y, z], [k * b, y, z], r, 20);
        rim(1.13, 1.63, 0.433, 'rubber');
        rim(1.62, 1.655, 0.355, paint);
        rim(1.655, 1.67, 0.264, 'dark');
        rim(1.67, 1.725, 0.153, paint);
        for (let j = 0; j < 8; j++)
          h.mat('steel', 0.5).bolt([1.672 * k, y + 0.208 * sin((j * tau) / 8), z + 0.208 * cos((j * tau) / 8)], [k, 0, 0], 0.021);
      }
      h.mat(paint).box(x, 1.28, 0, 0.84, 0.135, 6.78);
      for (let i = 0; i < 7; i++) {
        const z = (i - 3) * 0.905;
        h.mat(paint, 0.78 + rand() * 0.29).box(1.766 * k, 1.05, z, 0.107, 0.5, 0.883);
        h.mat('steel', 0.55).box(1.821 * k, 1.218, z, 0.018, 0.035, 0.61);
        for (let j = 0; j < 8; j++)
          h.mat(j === 0 ? 'aluD' : clay, 0.48 + rand() * 0.5).box(
            1.822 * k,
            j === 0 ? 1.28 : 0.83 + 0.09 * rand(),
            z + 0.69 * (rand() - 0.5),
            0.009,
            0.014 + rand() * 0.056,
            0.023 + rand() * 0.087,
          );
      }
      h.mat('dark').box(x, 1.395, -2.87, 0.38, 0.22, 0.28);
      h.mat('cream').box(x, 1.4, -3.017, 0.294, 0.132, 0.031);
      t.mat('dark').cyl([k * 0.55, 0.99, 0.52], [k * 0.55, 1.09, 0.52], 0.436, 24);
      t.mat(paint).cyl([k * 0.55, 1.09, 0.52], [k * 0.55, 1.145, 0.52], 0.39, 24);
      t.mat('steel').tube(
        [
          [k * 0.46, 1.14, 0.5],
          [k * 0.46, 1.22, 0.5],
          [k * 0.64, 1.22, 0.5],
          [k * 0.64, 1.14, 0.5],
        ],
        0.016,
      );
      t.mat('dark').box(k * 0.55, 1.09, -0.15, 0.47, 0.2, 0.25);
      t.mat(glass).box(k * 0.55, 1.1, -0.281, 0.39, 0.109, 0.022);
      t.mat(paint, 0.8).box(k * 1.38, 0.58, 0.99, 0.41, 0.49, 1.63);
      for (let j = 0; j < 4; j++) {
        const z = -0.54 + j * 0.18;
        t.mat('dark').cyl([k * 1.42, 0.53, z], [k * 1.71, 0.93, z - 0.18], 0.076, 10);
        t.mat('black').cyl([k * 1.71, 0.93, z - 0.18], [k * 1.72, 0.944, z - 0.186], 0.055, 10);
      }
      // Hinged stowage lids, roof vents, hatch vision blocks, towing lugs.
      for (let i = 0; i < 3; i++) {
        const z = 0.48 + i * 0.51;
        t.mat(paint, 0.88 + i * 0.09).box(k * 1.43, 0.85, z, 0.36, 0.06, 0.48);
        t.mat('dark').box(k * 1.6, 0.65, z, 0.041, 0.16, 0.082);
        t.mat('aluD', 0.72).box(k * 1.627, 0.68, z, 0.02, 0.035, 0.092);
      }
      for (let i = 0; i < 9; i++) {
        t.mat('dark').box(k * 0.51, 1.012, 1.12 + i * 0.056, 0.68, 0.029, 0.032);
        t.mat('steel', 0.55).bolt([k * 0.55 + 0.319 * cos((i * tau) / 9), 1.146, 0.52 + 0.319 * sin((i * tau) / 9)], [0, 1, 0], 0.019);
      }
      t.mat(paint).box(k * 0.87, 1.067, -0.27, 0.19, 0.14, 0.22);
      t.mat(glass).box(k * 0.87, 1.073, -0.39, 0.15, 0.087, 0.03);
      h.mat('steel', 0.54).tube(
        [
          [k * 0.65, 0.93, -3.52],
          [k * 0.65, 0.89, -3.76],
          [k * 0.82, 0.89, -3.76],
          [k * 0.82, 0.93, -3.52],
        ],
        0.036,
      );
      h.mat('dark').tube(
        [
          [k * 1.27, 1.53, -1.7],
          [k * 1.27, 1.59, -1.97],
          [k * 1.09, 1.59, -2.04],
          [k * 1.09, 1.49, -1.8],
        ],
        0.026,
      );
      t.mat('dark').cyl([k * 0.94, 0.94, 1.32], [k * 0.99, 2.17, 1.47], 0.015, 6, 0.006);
    }
    g.mat('dark').box(0, 0, -0.12, 0.77, 0.64, 0.94);
    g.mat(paint).cyl([0, 0, -0.48], [0, 0, -4.55], 0.163, 24, 0.107);
    for (const [z, l, r] of [
      [0.59, 0.31, 0.198],
      [1.34, 0.085, 0.17],
      [2.2, 0.68, 0.204],
      [4.2, 0.38, 0.146],
    ])
      g.mat('dark').cyl([0, 0, -z], [0, 0, -z - l], r, 24);
    g.mat('black').cyl([0, 0, -4.58], [0, 0, -4.586], 0.096, 24);
    return [h.geo(), t.geo(), g.geo()];
  }
  return model();
};
/* A second one, lower and flatter, sand-coloured (by Claude): links all round, blocks of armour, a baggage basket, a machine gun on the hatch */
const TankModel2 = () => {
  const PA = [0.17, 0.175, 0.125, 0.72, 0.08],
    PB = [0.115, 0.12, 0.085, 0.76, 0.08],
    TR = [0.045, 0.042, 0.038, 0.7, 0.5],
    RB = [0.02, 0.02, 0.02, 0.88, 0],
    DK = [0.02, 0.022, 0.02, 0.6, 0.1],
    GL = [0.02, 0.035, 0.04, 0.08, 0.3];
  const hull = new Hd.Hard();
  /* P: 8 corners, lower four then upper four, both counter-clockwise from above, front left first */
  const box = (h, [q0, q1, q2, q3, q4, q5, q6, q7]) => {
    h.face([q4, q5, q6, q7]);
    h.face([q3, q2, q1, q0]);
    h.face([q0, q1, q5, q4]);
    h.face([q1, q2, q6, q5]);
    h.face([q2, q3, q7, q6]);
    h.face([q3, q0, q4, q7]);
  };
  hull.mat(PA);
  box(hull, [[-1.05, 0.5, -3.3], [-1.05, 0.45, 3.3], [1.05, 0.45, 3.3], [1.05, 0.5, -3.3], [-1.05, 1.0, -3.72], [-1.05, 1.32, 3.42], [1.05, 1.32, 3.42], [1.05, 1.0, -3.72]]);
  box(hull, [[-1.78, 0.98, -3.72], [-1.78, 1.0, 3.42], [1.78, 1.0, 3.42], [1.78, 0.98, -3.72], [-1.74, 1.02, -3.72], [-1.7, 1.42, 3.36], [1.7, 1.42, 3.36], [1.74, 1.02, -3.72]]);
  box(hull, [[-1.7, 1.02, -3.7], [-1.7, 1.02, -1.4], [1.7, 1.02, -1.4], [1.7, 1.02, -3.7], [-1.66, 1.04, -3.68], [-1.62, 1.42, -1.5], [1.62, 1.42, -1.5], [1.66, 1.04, -3.68]]);
  for (const s of [-1, 1]) {
    hull.mat(PB);
    for (let i = 0; i < 6; i++) hull.block([s * 1.83, 0.86, -2.95 + i * 1.16], [0.035, 0, 0], [0, 0.29, 0], [0, 0, 0.56], 0.2);
    /* the track: links all round */
    hull.mat(TR);
    const pt = (t) => {
      const l0 = 5.5,
        rr = 0.36,
        ar = Math.PI * rr;
      t *= 2 * l0 + 2 * ar;
      if (t < l0) return [0.06 + 2 * rr, -l0 / 2 + t, 0];
      t -= l0;
      if (t < ar) return [0.06 + rr + Math.cos(t / rr) * rr, l0 / 2 + Math.sin(t / rr) * rr, t / rr];
      t -= ar;
      if (t < l0) return [0.06, l0 / 2 - t, Math.PI];
      t -= l0;
      return [0.06 + rr - Math.cos(t / rr) * rr, -l0 / 2 - Math.sin(t / rr) * rr, Math.PI + t / rr];
    };
    for (let i = 0; i < 82; i++) {
      const [y, z, an] = pt(i / 82);
      hull.block([s * 1.42, y, z], [0.29, 0, 0], [0, 0.028 * Math.cos(an), 0.028 * Math.sin(an)], [0, -0.066 * Math.sin(an), 0.066 * Math.cos(an)], 0.2);
    }
    for (let i = 0; i < 7; i++) {
      const z = -2.42 + i * 0.807;
      hull.mat(RB).cyl([s * 1.17, 0.41, z], [s * 1.66, 0.41, z], 0.325, 26);
      hull.mat(PB).cyl([s * 1.15, 0.41, z], [s * 1.685, 0.41, z], 0.235, 22);
      hull.mat(DK).cyl([s * 1.66, 0.41, z], [s * 1.7, 0.41, z], 0.07, 12);
      for (let j = 0; j < 8; j++) hull.mat('steel').bolt([s * 1.688, 0.41 + Math.cos((j * TAU) / 8) * 0.15, z + Math.sin((j * TAU) / 8) * 0.15], [s, 0, 0], 0.017, 0.012);
    }
    hull.mat(PB).cyl([s * 1.2, 0.5, 3.0], [s * 1.67, 0.5, 3.0], 0.27, 14);
    hull.mat(PB).cyl([s * 1.2, 0.5, -3.0], [s * 1.67, 0.5, -3.0], 0.27, 20);
    hull.mat(DK).block([s * 1.35, 1.17, -3.5], [0.14, 0, 0], [0, 0.07, 0], [0, 0, 0.08]);
    hull.mat([0.7, 0.7, 0.66, 0.1, 0]).rev([s * 1.35, 1.17, -3.575], [s * 1.35, 1.17, -3.6], [[0, 0.055], [0.01, 0.05], [0.012, 0]], 14);
    hull.mat('steel').tube([[s * 0.55, 0.72, -3.58], [s * 0.55, 0.78, -3.7], [s * 0.55, 0.68, -3.74], [s * 0.55, 0.62, -3.62]], 0.03, 8);
    hull.mat(PB).block([s * 1.48, 1.52, 0.4], [0.18, 0, 0], [0, 0.11, 0], [0, 0, 0.7], 0.2).block([s * 1.48, 1.52, 2.1], [0.18, 0, 0], [0, 0.11, 0], [0, 0, 0.6], 0.2);
    hull.mat('steel').tube([[s * 1.2, 1.45, -1.2], [s * 1.24, 1.47, 0.2], [s * 1.2, 1.46, 1.7], [s * 1.1, 1.44, 2.9]], 0.018, 7);
    hull.mat(RB).block([s * 1.45, 0.72, 3.48], [0.3, 0, 0], [0, 0.26, 0], [0, 0, 0.012]);
  }
  hull.mat(PB).cyl([0.45, 1.33, -1.75], [0.45, 1.47, -1.75], 0.27, 22);
  for (let i = -1; i < 2; i++) hull.mat(GL).block([0.45 + i * 0.15, 1.5, -2.03 + Math.abs(i) * 0.05], [0.06, 0, 0], [0, 0.03, 0], [0, 0, 0.03]);
  hull.mat(DK);
  for (let i = 0; i < 14; i++) hull.block([0, 1.445, 1.75 + i * 0.11], [0.95, 0, 0], [0, 0.012, 0.012], [0, -0.002, 0.03], 0);
  hull.block([0.6, 1.05, 3.45], [0.3, 0, 0], [0, 0.1, 0], [0, 0, 0.04]);
  const tw = new Hd.Hard(),
    pr = [[-0.62, -1.62], [-1.42, -0.55], [-1.48, 0.9], [-1.2, 1.75], [1.2, 1.75], [1.48, 0.9], [1.42, -0.55], [0.62, -1.62]],
    lo = pr.map(([x, z]) => [x, 0.06, z]),
    hi = pr.map(([x, z]) => [x * 0.84, 0.74, z * 0.86 + 0.08]);
  tw.mat(PA);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    tw.face([lo[i], lo[j], hi[j], hi[i]]);
  }
  tw.face([...hi]);
  tw.face([...lo].reverse());
  tw.mat(PB).cyl([0, -0.06, 0.1], [0, 0.08, 0.1], 1.12, 40);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) tw.mat(PB).block([s * (0.82 + i * 0.26), 0.42, -1.32 + i * 0.36], [0.13, 0, s * 0.18], [s * -0.04, 0.24, 0.03], [s * 0.05, 0, -0.035], 0.2);
    for (let i = 0; i < 4; i++) tw.mat(DK).cyl([s * 1.33, 0.6, i * 0.13], [s * 1.52, 0.74, -0.06 + i * 0.13], 0.045, 10);
  }
  tw.mat(DK);
  for (let i = 0; i < 9; i++) tw.tube([[-1.15 + i * 0.2875, 0.1, 1.78], [-1.15 + i * 0.2875, 0.12, 2.14], [-1.15 + i * 0.2875, 0.55, 2.14]], 0.012, 5);
  for (const y of [0.12, 0.34, 0.55]) tw.tube([[-1.2, y, 1.75], [-1.2, y, 2.15], [1.2, y, 2.15], [1.2, y, 1.75]], 0.014, 5);
  tw.mat([0.16, 0.14, 0.1, 0.9, 0]).block([-0.5, 0.3, 1.95], [0.5, 0, 0], [0, 0.15, 0], [0, 0, 0.13], 0.45).block([0.6, 0.27, 1.95], [0.4, 0, 0], [0, 0.12, 0], [0, 0, 0.13], 0.45);
  for (const [x, z, R1] of [[0.52, 0.35, 0.33], [-0.55, 0.45, 0.28]]) {
    tw.mat(PB).cyl([x, 0.72, z], [x, 0.86, z], R1, 24).cyl([x, 0.86, z], [x, 0.91, z], R1 * 0.72, 22);
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * TAU;
      tw.mat(GL).block([x + Math.cos(t) * R1 * 0.95, 0.82, z + Math.sin(t) * R1 * 0.95], [Math.cos(t) * 0.03, 0, Math.sin(t) * 0.03], [0, 0.03, 0], [-Math.sin(t) * 0.07, 0, Math.cos(t) * 0.07], 0.2);
    }
  }
  tw.mat(PB).block([0.62, 0.86, -0.62], [0.13, 0, 0], [0, 0.13, 0], [0, 0, 0.16], 0.2);
  tw.mat(GL).block([0.62, 0.88, -0.79], [0.09, 0, 0], [0, 0.07, 0], [0, 0, 0.01]);
  tw.mat('steel').cyl([0.52, 1.08, 0], [0.52, 1.1, -0.95], 0.022, 10).block([0.52, 1.07, 0.12], [0.05, 0, 0], [0, 0.07, 0], [0, 0, 0.22]).cyl([0.52, 0.9, 0.1], [0.52, 1.05, 0.1], 0.025, 8);
  for (const x of [-0.95, 0.95]) tw.mat(DK).cyl([x, 0.7, 1.35], [x * 1.04, 2.9, 1.7], 0.012, 6, 0.005);
  /* the gun: a mantlet, a sleeve against the heat, the bulge that sucks out the smoke */
  const gn = new Hd.Hard();
  gn.mat(PA).block([0, 0, -0.1], [0.42, 0, 0], [0, 0.23, 0], [0, 0, 0.3], 0.3);
  gn.mat(PB).cyl([0, 0, -0.35], [0, 0, -0.75], 0.17, 24);
  gn.mat(PA).cyl([0, 0, -0.7], [0, 0, -2.5], 0.105, 24).cyl([0, 0, -2.45], [0, 0, -3.15], 0.15, 26).cyl([0, 0, -3.1], [0, 0, -5.15], 0.092, 24);
  for (const z of [-1.3, -1.9, -3.7, -4.3]) gn.mat(DK).cyl([0, 0, z], [0, 0, z - 0.05], 0.112, 22);
  gn.mat('steel').cyl([0, 0, -5.1], [0, 0, -5.32], 0.105, 22);
  gn.mat('rpDark').rev([0, 0, -5.325], [0, 0, -5.2], [[0, 0.06], [0.001, 0]], 16);
  gn.mat(DK).cyl([0.27, 0.04, -0.35], [0.27, 0.04, -0.62], 0.028, 10);
  return [hull, tw, gn].map((h) => h.geo(false));
};
