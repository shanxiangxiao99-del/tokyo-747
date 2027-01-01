/* The parts bin of the flight deck. Everything hard in there (panels, knobs, switches, levers, window frames) is one mesh with one big sheet
   of paint and lettering, so hundreds of parts cost a single draw. A label is drawn on the sheet and its knob is put on the panel in 3D by the
   same call, so the two always meet. Parts that move or can be torn off hang on "bones". */
const Kt = { lamp: new Float32Array(32) };
{
  const NB = 48,
    m4 = () => new THREE.Matrix4();
  Kt.at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
    m4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, s, s));
  /* ---------- what a part is made of: colour, roughness, metalness, grain of the surface, how much of its lettering lights up ---------- */
  Kt.ink = (c, r = 0.6, k = 0, g = 0, e = 0) => {
    const q = COL(c);
    return { c: [q.r, q.g, q.b], css: c, r, k, g, e };
  };
  const I = (Kt.I = {
    br: Kt.ink('#675b4d', 0.62, 0, 0.5, 1) /* the brown of every Boeing of that time */,
    bs: Kt.ink('#5f554a', 0.66, 0, 0.5),
    bd: Kt.ink('#4c4238', 0.7, 0, 0.5),
    gap: Kt.ink('#0b0a09', 0.95),
    iv: Kt.ink('#cdbf98', 0.44) /* ivory knobs */,
    bk: Kt.ink('#141416', 0.5),
    bm: Kt.ink('#1a1a1b', 0.72, 0, 0.4),
    cap: Kt.ink('#19191b', 0.3, 0, 0, 1),
    ch: Kt.ink('#c9ccce', 0.24, 0.95),
    st: Kt.ink('#8b8d8e', 0.42, 0.85),
    dm: Kt.ink('#4a4b4d', 0.5, 0.7),
    lt: Kt.ink('#17130f', 0.86, 0, 1) /* the black vinyl over the glareshield */,
    yk: Kt.ink('#21150f', 0.36, 0, 0.12) /* control wheels: dark brown, polished by hands */,
    red: Kt.ink('#821409', 0.42),
    pap: Kt.ink('#fff', 0.88),
    fac: Kt.ink('#fff', 0.6, 0, 0.5, 1),
    dial: Kt.ink('#fff', 0.5, 0, 0, 1),
  });
  /* ---------- the mesh ---------- */
  const P = [],
    N = [],
    T = [],
    C = [],
    X4 = [],
    Y4 = [],
    J = [];
  Kt.b = 0; /* the bone new parts hang on */
  Kt.l = 0; /* the lamp that lights them */
  Kt.m = 0; /* 1: the picture is on the small live screens, not on the sheet */
  const wt = [0, 0]; /* a white spot on the sheet for parts without a picture */
  const vx = (x, y, z, a, b, c, u, v, k) => {
    /* a corner without a direction would come out as a white spark */
    if (!(a * a + b * b + c * c > 0.2)) {
      a = c = 0;
      b = 1;
    }
    P.push(x, y, z);
    N.push(a, b, c);
    T.push(u, v);
    C.push(k.c[0], k.c[1], k.c[2]);
    X4.push(k.r, k.k, k.e, 0);
    Y4.push(Kt.b, Kt.l, k.g, Kt.m);
    return P.length / 3 - 1;
  };
  const v0 = V3(),
    n0 = V3(),
    n3 = new THREE.Matrix3();
  /* any three.js shape. f(u, v, position): where on the sheet a corner lies */
  Kt.put = (g, k, M = null, f = null) => {
    const p = g.attributes.position,
      n = g.attributes.normal,
      t = g.attributes.uv,
      o = P.length / 3,
      fl = M && M.determinant() < 0;
    if (M) n3.getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) {
      v0.fromBufferAttribute(p, i);
      n0.fromBufferAttribute(n, i);
      const w = f ? f(t ? t.getX(i) : 0, t ? t.getY(i) : 0, v0) : wt;
      if (M) {
        v0.applyMatrix4(M);
        n0.applyMatrix3(n3).normalize();
      }
      vx(v0.x, v0.y, v0.z, n0.x, n0.y, n0.z, w[0], w[1], k);
    }
    const q = g.index ? g.index.array : null,
      m = q ? q.length : p.count;
    for (let i = 0; i < m; i += 3) {
      const a = q ? q[i] : i,
        b = q ? q[i + 1] : i + 1,
        c = q ? q[i + 2] : i + 2;
      fl ? J.push(o + a, o + c, o + b) : J.push(o + a, o + b, o + c);
    }
  };
  /* parts cut from a profile come with flat faces: where these meet at a shallow angle they share one normal, large faces count most */
  Kt.soft = (g, deg = 40) => {
    const p = (g.index ? g.toNonIndexed() : g).attributes.position,
      n = p.count,
      F = new Float32Array(n),
      G = new Float32Array(n * 3),
      m = new Map(),
      c0 = Math.cos((deg * Math.PI) / 180),
      a = V3(),
      b = V3(),
      c = V3();
    const at3 = (i) =>
      Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1).sub(a);
      c.fromBufferAttribute(p, i + 2).sub(a);
      b.cross(c);
      const l = b.length() || 1e-9;
      for (let j = i; j < i + 3; j++) {
        F[j] = l;
        G.set([b.x / l, b.y / l, b.z / l], j * 3);
        const q = at3(j);
        m.has(q) ? m.get(q).push(j) : m.set(q, [j]);
      }
    }
    const O = [],
      N = [],
      ix = [],
      had = new Map();
    for (let i = 0; i < n; i++) {
      const q = at3(i),
        x = G[i * 3],
        y = G[i * 3 + 1],
        z = G[i * 3 + 2];
      a.set(0, 0, 0);
      for (const j of m.get(q))
        if (G[j * 3] * x + G[j * 3 + 1] * y + G[j * 3 + 2] * z > c0)
          ((a.x += G[j * 3] * F[j]), (a.y += G[j * 3 + 1] * F[j]), (a.z += G[j * 3 + 2] * F[j]));
      a.normalize();
      const u = q + '|' + Math.round(a.x * 200) + ',' + Math.round(a.y * 200) + ',' + Math.round(a.z * 200);
      let o = had.get(u);
      if (o === undefined) {
        had.set(u, (o = O.length / 3));
        O.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(a.x, a.y, a.z);
      }
      ix.push(o);
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.Float32BufferAttribute(O, 3));
    r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    r.setIndex(ix);
    return r;
  };
  const pt = (M, x, y, z, a, b, c, u, v, k) => {
    v0.set(x, y, z).applyMatrix4(M);
    n0.set(a, b, c).transformDirection(M);
    return vx(v0.x, v0.y, v0.z, n0.x, n0.y, n0.z, u, v, k);
  };
  const qd = (a, b, c, d) => J.push(a, b, c, a, c, d);
  /* a flat rectangle facing +z, cut into cells so that soft shade can lie on it. r: [u0,v0,u1,v1] left bottom, right top */
  Kt.quad = (M, x0, y0, x1, y1, z, k, r = null, cell = 0) => {
    const nx = cell ? Math.max(1, Math.round((x1 - x0) / cell)) : 1,
      ny = cell ? Math.max(1, Math.round((y1 - y0) / cell)) : 1,
      o = P.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / ny;
        pt(
          M,
          mix(x0, x1, u),
          mix(y0, y1, v),
          z,
          0,
          0,
          1,
          r ? mix(r[0], r[2], u) : wt[0],
          r ? mix(r[1], r[3], v) : wt[1],
          k,
        );
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = o + j * (nx + 1) + i;
        qd(a, a + 1, a + nx + 2, a + nx + 1);
      }
  };
  /* a plate that stands out of its ground by d, with a bevelled rim. face: picture on the front */
  Kt.plate = (M, x0, y0, x1, y1, z, d, k, r = null, bv = 0.0008, cell = 0, side = k) => {
    const zt = z + d;
    bv = Math.min(bv, d * 0.9);
    Kt.quad(M, x0 + bv, y0 + bv, x1 - bv, y1 - bv, zt, k, r, cell);
    const c = [
        [x0, y0, 1, 1],
        [x1, y0, -1, 1],
        [x1, y1, -1, -1],
        [x0, y1, 1, -1],
      ],
      nn = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
    for (let i = 0; i < 4; i++) {
      const a = c[i],
        b = c[(i + 1) % 4],
        n = nn[i],
        s = Math.SQRT1_2;
      const e = (p, u, w, h) =>
        pt(M, p[0] + p[2] * u, p[1] + p[3] * u, w, n[0] * h, n[1] * h, h < 1 ? s : 0, wt[0], wt[1], side);
      qd(e(a, 0, zt - bv, s), e(b, 0, zt - bv, s), e(b, bv, zt, s), e(a, bv, zt, s));
      qd(e(a, 0, z, 1), e(b, 0, z, 1), e(b, 0, zt - bv, 1), e(a, 0, zt - bv, 1));
    }
  };
  /* a turned part: rings [radius, height] from the panel outwards. o.kn: [grooves, depth] on rings marked with 1; every ring edge is sharp unless marked 2 */
  Kt.turn = (M, S, n, k, o = {}) => {
    const kn = o.kn,
      m = kn ? kn[0] * 2 : n,
      cs = [];
    for (let i = 0; i <= m; i++) cs.push([Math.cos((i / m) * TAU), Math.sin((i / m) * TAU)]);
    const rd = (s, i) => (kn && s[2] ? s[0] * (i & 1 ? 1 - kn[1] : 1) : s[0]);
    for (let j = 0; j < S.length - 1; j++) {
      const a = S[j],
        b = S[j + 1],
        dr = a[0] - b[0],
        dz = b[1] - a[1],
        l = Math.hypot(dr, dz) || 1,
        nr = dz / l,
        nz = dr / l,
        kj = b[3] || a[3] || k,
        flat = kn && (a[2] || b[2]);
      if (flat) {
        for (let i = 0; i < m; i++) {
          const A = cs[i],
            B = cs[i + 1],
            ra = rd(a, i),
            rb = rd(a, i + 1),
            rc = rd(b, i + 1),
            re = rd(b, i),
            ex = B[0] * rb - A[0] * ra,
            ey = B[1] * rb - A[1] * ra,
            q = Math.hypot(ex, ey) || 1,
            nx = (ey / q) * nr,
            ny = (-ex / q) * nr;
          qd(
            pt(M, A[0] * ra, A[1] * ra, a[1], nx, ny, nz, wt[0], wt[1], kj),
            pt(M, B[0] * rb, B[1] * rb, a[1], nx, ny, nz, wt[0], wt[1], kj),
            pt(M, B[0] * rc, B[1] * rc, b[1], nx, ny, nz, wt[0], wt[1], kj),
            pt(M, A[0] * re, A[1] * re, b[1], nx, ny, nz, wt[0], wt[1], kj),
          );
        }
        continue;
      }
      const base = P.length / 3;
      for (let i = 0; i <= m; i++) {
        const [c, s] = cs[i];
        pt(M, c * a[0], s * a[0], a[1], c * nr, s * nr, nz, wt[0], wt[1], kj);
        pt(M, c * b[0], s * b[0], b[1], c * nr, s * nr, nz, wt[0], wt[1], kj);
      }
      for (let i = 0; i < m; i++) {
        const q = base + i * 2;
        if (a[0] > 1e-6) J.push(q, q + 2, q + 1);
        if (b[0] > 1e-6) J.push(q + 2, q + 3, q + 1);
      }
    }
  };
  /* a disc with a picture */
  Kt.disc = (M, r, z, k, R, n = 28) => {
    const o = P.length / 3,
      cu = (R[0] + R[2]) / 2,
      cv = (R[1] + R[3]) / 2,
      hu = (R[2] - R[0]) / 2,
      hv = (R[3] - R[1]) / 2;
    pt(M, 0, 0, z, 0, 0, 1, cu, cv, k);
    for (let i = 0; i <= n; i++) {
      const c = Math.cos((i / n) * TAU),
        s = Math.sin((i / n) * TAU);
      pt(M, c * r, s * r, z, 0, 0, 1, cu + c * hu, cv + s * hv, k);
    }
    for (let i = 1; i <= n; i++) J.push(o, o + i, o + i + 1);
  };
  /* a curved sheet: f(u,v) gives the place, u and v from 0 to 1, v upwards on the picture */
  Kt.sheet = (f, nu, nv, k, R = null, M = null) => {
    const o = P.length / 3,
      h = 1e-3,
      a = V3(),
      b = V3(),
      c = V3();
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv;
        a.set(...f(Math.min(u + h, 1), v)).sub(b.set(...f(Math.max(u - h, 0), v)));
        c.set(...f(u, Math.min(v + h, 1))).sub(b.set(...f(u, Math.max(v - h, 0))));
        a.cross(c).normalize();
        b.set(...f(u, v));
        if (M) {
          b.applyMatrix4(M);
          a.transformDirection(M);
        }
        vx(b.x, b.y, b.z, a.x, a.y, a.z, R ? mix(R[0], R[2], u) : wt[0], R ? mix(R[1], R[3], v) : wt[1], k);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = o + j * (nu + 1) + i;
        qd(q, q + 1, q + nu + 2, q + nu + 1);
      }
  };
  /* ---------- lettering: drawn with a pen of even width, after the letters engraved on such panels. Letters are 100 high ---------- */
  const GL = {
    A: [74, 'M0 100L37 0L74 100M13 66H61'],
    B: [50, 'M0 46H26A27 27 0 0 1 26 100H0V0H22A23 23 0 0 1 22 46'],
    C: [84, 'M84 17A50 50 0 1 0 84 83'],
    D: [74, 'M0 0V100H24A50 50 0 0 0 24 0Z'],
    E: [46, 'M46 0H0V100H46M0 48H42'],
    F: [45, 'M45 0H0V100M0 48H40'],
    G: [97, 'M85 16A50 50 0 1 0 97 56H54'],
    H: [64, 'M0 0V100M64 0V100M0 48H64'],
    I: [0, 'M0 0V100'],
    J: [32, 'M32 0V74A20 24 0 0 1 0 88'],
    K: [58, 'M0 0V100M55 0L0 61M19 41L58 100'],
    L: [42, 'M0 0V100H42'],
    M: [88, 'M0 100L10 0L44 76L78 0L88 100'],
    N: [66, 'M0 100V0L66 100V0'],
    O: [100, 'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0'],
    P: [51, 'M0 100V0H24A27 27 0 0 1 24 54H0'],
    Q: [100, 'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0M62 66L98 104'],
    R: [54, 'M0 100V0H24A26 26 0 0 1 24 52H0M24 52L54 100'],
    S: [50, 'M46 15C40 4 31 0 24 0C10 0 3 11 3 23C3 56 50 41 50 73C50 90 38 100 25 100C12 100 4 92 0 80'],
    T: [56, 'M0 0H56M28 0V100'],
    U: [60, 'M0 0V69A30 31 0 0 0 60 69V0'],
    V: [72, 'M0 0L36 100L72 0'],
    W: [104, 'M0 0L26 100L52 8L78 100L104 0'],
    X: [62, 'M0 0L62 100M62 0L0 100'],
    Y: [64, 'M0 0L32 50L64 0M32 50V100'],
    Z: [58, 'M0 0H58L0 100H58'],
    0: [58, 'M29 0C62 0 62 100 29 100C-4 100 -4 0 29 0'],
    1: [22, 'M0 15L22 0V100'],
    2: [54, 'M1 28A26 26 0 1 1 46 45L0 100H54'],
    3: [54, 'M4 17A23 22 0 1 1 27 46A27 27 0 1 1 0 80'],
    4: [58, 'M43 100V0L0 71H58'],
    5: [52, 'M47 0H14L8 45A29 29 0 1 1 0 84'],
    6: [56, 'M38 0L6 55M28 44A28 28 0 1 1 27.9 44'],
    7: [52, 'M0 0H52L15 100'],
    8: [56, 'M28 0A22 22 0 1 1 27.9 0M28 44A28 28 0 1 1 27.9 44'],
    9: [56, 'M50 45L18 100M28 0A28 28 0 1 1 27.9 0'],
    '/': [40, 'M40 -6L0 106'],
    '-': [30, 'M0 54H30'],
    '–': [46, 'M0 54H46'],
    '.': [2, 'M-3 97H5'],
    ',': [2, 'M3 92L-3 112'],
    ':': [2, 'M-3 34H5M-3 97H5'],
    "'": [2, 'M1 0V26'],
    '&': [64, 'M64 100L12 34C4 20 10 0 25 0C41 0 44 20 34 32C22 45 0 52 0 74C0 90 10 100 24 100C42 100 54 82 57 58'],
    '%': [84, 'M72 0L12 100M18 0A16 22 0 1 1 17.9 0M66 56A16 22 0 1 1 65.9 56'],
    '°': [26, 'M13 0A13 13 0 1 1 12.9 0'],
    '+': [48, 'M0 52H48M24 28V76'],
    '=': [44, 'M0 40H44M0 64H44'],
    '<': [36, 'M36 16L0 50L36 84'],
    '>': [36, 'M0 16L36 50L0 84'],
    '(': [18, 'M18 -8C-4 24 -4 76 18 108'],
    ')': [18, 'M0 -8C22 24 22 76 0 108'],
    '^': [40, 'M20 100V4M0 32L20 2L40 32'],
    _: [40, 'M20 0V96M0 68L20 98L40 68'],
    '#': [60, 'M18 10L10 90M48 10L40 90M0 36H60M-2 66H56'],
    '*': [40, 'M20 10V60M0 22L40 48M40 22L0 48'],
  };
  for (const k in GL) GL[k][1] = new Path2D(GL[k][1]);
  const WD = (Kt.wide = (s, sp = 24) => {
    let l = -sp;
    for (const c of s) l += c === ' ' ? 40 : (GL[c]?.[0] ?? 40) + sp;
    return l;
  });
  /* s at x,y (its middle line), h high. o.a: l, c or r; o.w: weight of the pen; o.c: colour; o.k: narrower */
  const word = (Kt.word = (g, s, x, y, h, o = {}) => {
    const sp = o.sp ?? 24,
      l = WD(s, sp),
      k = h / 100,
      kx = k * (o.k ?? 1);
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    g.scale(kx, k);
    g.translate(o.a === 'l' ? 0 : o.a === 'r' ? -l : -l / 2, -50);
    g.lineWidth = o.w ?? 15;
    g.strokeStyle = o.c || '#ebe6d8';
    g.lineJoin = 'round';
    g.lineCap = 'butt';
    for (const c of s) {
      if (c === ' ') {
        g.translate(40, 0);
        continue;
      }
      const q = GL[c];
      if (q) g.stroke(q[1]);
      g.translate((q ? q[0] : 40) + sp, 0);
    }
    g.restore();
    return l * kx;
  });
  /* ---------- the sheet ---------- */
  let g, NS, U, SH, PL, rnd, gr1, gr2;
  /* where every picture lies on the sheet: width, height, x, y. Made by tools/sheet.py; may be empty */
  const PK = [
    /*PK*/ 360, 1230, 0, 0, 265, 1025, 368, 0, 526, 825, 642, 0, 352, 643, 1176, 0, 672, 631, 1536, 0, 231, 600, 2216,
    0, 355, 580, 2456, 0, 355, 580, 2820, 0, 572, 572, 3184, 0, 297, 532, 3764, 0, 492, 492, 3184, 580, 492, 492, 2456,
    588, 492, 492, 1536, 640, 492, 492, 642, 834, 480, 480, 2956, 1080, 480, 480, 3444, 1080, 120, 480, 3932, 540, 394,
    471, 2036, 640, 557, 470, 2036, 1120, 360, 468, 1142, 834, 624, 468, 0, 1238, 444, 444, 1510, 1140, 680, 442, 632,
    1334, 500, 432, 2602, 1568, 400, 400, 3110, 1568, 624, 396, 1320, 1592, 2260, 396, 0, 1996, 372, 396, 3518, 1568,
    248, 336, 2602, 1088, 1322, 320, 2268, 2008, 312, 318, 2268, 1598, 600, 300, 2268, 2336, 580, 300, 2876, 2336, 557,
    297, 3464, 2336, 294, 294, 1952, 1598, 294, 294, 3598, 1972, 294, 294, 0, 2400, 290, 290, 302, 2400, 288, 288, 600,
    2400, 288, 288, 896, 2400, 615, 284, 1192, 2400, 557, 278, 3464, 2642, 480, 276, 1816, 2644, 468, 276, 2304, 2644,
    691, 273, 600, 2696, 115, 270, 3764, 540, 115, 270, 2956, 588, 115, 270, 3932, 1028, 115, 270, 3932, 1306, 691, 268,
    1300, 2928, 762, 266, 2000, 2928, 834, 255, 2770, 2928, 834, 255, 0, 2978, 691, 250, 2770, 3192, 534, 249, 0, 1714,
    447, 249, 2780, 2644, 557, 245, 0, 2702, 310, 240, 3612, 2928, 184, 224, 3684, 818, 468, 222, 1300, 2692, 468, 201,
    542, 1784, 208, 200, 2956, 866, 198, 198, 1018, 1784, 557, 193, 3470, 3192, 557, 184, 2000, 3202, 557, 184, 842,
    3204, 468, 183, 1408, 3204, 184, 180, 368, 1034, 691, 179, 0, 3242, 480, 174, 3470, 3394, 416, 170, 1816, 2400, 416,
    170, 842, 2978, 170, 170, 1176, 652, 312, 166, 1884, 3394, 557, 156, 2204, 3394, 691, 156, 700, 3396, 691, 156, 0,
    3430, 480, 144, 2770, 3450, 557, 141, 2204, 3558, 557, 141, 700, 3560, 240, 138, 1400, 3396, 557, 132, 1266, 3560,
    656, 124, 3258, 3576, 656, 124, 0, 3594, 282, 120, 2602, 1432, 557, 118, 1266, 3700, 280, 110, 1832, 3568, 557, 109,
    1832, 3708, 90, 100, 3080, 588, 90, 100, 1354, 652, 90, 100, 3080, 696, 100, 100, 1320, 1310, 557, 94, 2398, 3708,
    65, 93, 3684, 580, 90, 90, 2858, 1088, 90, 90, 2858, 1186, 90, 90, 2858, 1284, 90, 90, 1320, 1418, 90, 90, 3900,
    1584, 90, 90, 3998, 1584, 90, 90, 3900, 1682, 90, 90, 3998, 1682, 90, 90, 3898, 1780, 90, 90, 3996, 1780, 691, 90,
    2964, 3708, 442, 89, 2770, 3602, 88, 88, 1224, 1784, 190, 85, 3898, 1878, 190, 85, 1952, 1900, 240, 84, 3664, 3708,
    64, 84, 1452, 652, 80, 80, 1418, 1418, 76, 76, 1452, 744, 72, 76, 3684, 682, 76, 76, 1418, 1506, 76, 76, 1224, 1880,
    75, 75, 2150, 1900, 75, 75, 2268, 1924, 75, 75, 2352, 1924, 75, 75, 2436, 1924, 240, 72, 664, 3710, 68, 72, 560,
    1034, 750, 65, 0, 3790, 60, 60, 1354, 760, 60, 60, 560, 1114, 60, 60, 1962, 1140, 60, 60, 1962, 1208, 60, 60, 1962,
    1276, 76, 60, 1320, 1516, 59, 59, 1428, 1310, 59, 59, 1962, 1344, 59, 59, 1962, 1412, 59, 59, 1962, 1480, 59, 59,
    542, 1714, 59, 59, 2520, 1924, 59, 59, 3900, 1972, 59, 59, 3968, 1972, 59, 59, 3900, 2040, 59, 59, 3968, 2040, 59,
    59, 3900, 2108, 59, 59, 3968, 2108, 59, 59, 3900, 2176, 59, 59, 3968, 2176, 59, 59, 3900, 2244, 59, 59, 3968, 2244,
    59, 59, 3236, 2644, 59, 59, 3304, 2644, 59, 59, 3372, 2644, 57, 57, 4030, 2312, 57, 57, 4030, 2378, 54, 54, 3080,
    804, 68, 46, 560, 1182, 68, 46, 3598, 2274, 68, 46, 3674, 2274, 68, 46, 3750, 2274, 68, 46, 1816, 2578, 68, 46,
    1892, 2578, 68, 46, 1968, 2578, 68, 46, 2044, 2578, 46, 46, 3876, 818, 72, 46, 2120, 2578, 72, 46, 3236, 2712, 72,
    46, 3316, 2712, 51, 45, 2892, 1382, 78, 36, 3236, 2766, 476, 36, 0, 3726, 31, 36, 3888, 540, 31, 36, 3888, 584, 31,
    36, 3888, 628, 31, 36, 3888, 672, 58, 32, 3684, 766, 76, 32, 3322, 2766, 36, 27, 3888, 716, 24, 24, 4060, 540, 72,
    24, 2216, 608, 72, 24, 2296, 608, 72, 24, 2376, 608, 75, 20, 3684, 1050, 59, 19, 3768, 1050, 70, 19, 3836, 1050, 59,
    19, 2438, 1088, 78, 18, 2506, 1088, 40, 7, 3876, 872, 40, 7, 3876, 888, 40, 7, 3876, 904 /*KP*/,
  ];
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  Kt.open = () => {
    NS = Kt.NS = G.level > 1 ? 4096 : G.level ? 3072 : 2048;
    U = NS / 4096;
    Kt.cv = canvas(NS, NS);
    g = Kt.g = Kt.cv.getContext('2d');
    PL = new Map();
    Kt.sizes = [];
    let top = 0;
    for (let i = 0; i + 3 < PK.length; i += 4) {
      const [w, h, x, y] = PK.slice(i, i + 4),
        k = w + ' ' + h;
      (PL.get(k) || PL.set(k, []).get(k)).push([x, y]);
      top = Math.max(top, y + h + 16);
    }
    SH = [{ x: 0, y: Math.min(NS, Math.ceil(top * U)), w: NS }];
    Kt.used = 0;
    rnd = Kt.rnd = RNG(747);
    g.fillStyle = '#1c1916';
    g.fillRect(0, 0, NS, NS);
    /* grain of the paint, and large soft stains */
    gr1 = canvas(256, 256);
    let q = gr1.getContext('2d');
    const im = q.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) {
      const v = rnd(),
        a = Math.abs(v - 0.5) * 2;
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > 0.5 ? 255 : 0;
      im.data[i * 4 + 3] = a * a * 30;
    }
    q.putImageData(im, 0, 0);
    gr2 = canvas(512, 512);
    q = gr2.getContext('2d');
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        r = 14 + rnd() * 90,
        w = rnd() < 0.5,
        a = 0.012 + rnd() * 0.022;
      for (const [dx, dy] of [
        [0, 0],
        [512, 0],
        [-512, 0],
        [0, 512],
        [0, -512],
      ]) {
        const f = q.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        f.addColorStop(0, w ? `rgba(255,240,215,${a})` : `rgba(0,0,0,${a})`);
        f.addColorStop(1, w ? 'rgba(255,240,215,0)' : 'rgba(0,0,0,0)');
        q.fillStyle = f;
        q.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    gr1 = g.createPattern(gr1, 'repeat');
    gr2 = g.createPattern(gr2, 'repeat');
    const w = Kt.room(24, 24);
    g.fillStyle = '#fff';
    g.fillRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);
    wt[0] = (w.x + w.w / 2) / NS;
    wt[1] = 1 - (w.y + w.h / 2) / NS;
  };
  /* a free place on the sheet: as low as possible on the skyline of what is there already */
  Kt.room = (w, h) => {
    w = Math.ceil(w);
    h = Math.ceil(h);
    Kt.sizes.push([w, h]);
    /* the places were worked out beforehand (PK); anything new goes where there is room left */
    const q = PL.get(w + ' ' + h);
    if (q?.length) {
      const [x, y] = q.pop();
      return { x: x * U + 4, y: y * U + 4, w: Math.ceil(w * U), h: Math.ceil(h * U) };
    }
    w = Math.ceil(w * U);
    h = Math.ceil(h * U);
    const pw = w + 8,
      ph = h + 8;
    let b = -1,
      by = 1e9,
      bw = 1e9;
    for (let i = 0; i < SH.length; i++) {
      const x = SH[i].x;
      if (x + pw > NS) break;
      let y = 0,
        waste = 0,
        l = pw;
      for (let j = i; l > 0; j++) {
        y = Math.max(y, SH[j].y);
        l -= SH[j].w;
      }
      l = pw;
      for (let j = i; l > 0; j++) {
        waste += (y - SH[j].y) * Math.min(l, SH[j].w);
        l -= SH[j].w;
      }
      if (y + ph <= NS && (y + ph < by - 0.5 || (Math.abs(y + ph - by) < 1 && waste < bw))) {
        b = i;
        by = y + ph;
        bw = waste;
      }
    }
    if (b < 0) {
      console.warn('flight deck: sheet is full', w, h);
      return { x: 4, y: 40, w: 4, h: 4 };
    }
    const x = SH[b].x,
      n = { x, y: by, w: pw };
    let e = x + pw,
      j = b;
    while (j < SH.length && SH[j].x + SH[j].w <= e) j++;
    const rest = [];
    if (j < SH.length && SH[j].x < e) {
      rest.push({ x: e, y: SH[j].y, w: SH[j].x + SH[j].w - e });
      j++;
    }
    SH.splice(b, j - b, n, ...rest);
    Kt.used += pw * ph;
    return { x: x + 4, y: by - ph + 4, w, h };
  };
  Kt.fill = () => ({ high: Math.max(...SH.map((s) => s.y)), of: NS, used: +(Kt.used / NS / NS).toFixed(3) });
  /* the picture of a part: a rectangle on the sheet that is drawn in millimetres, origin top left */
  class Pic {
    constructor(w, h, s) {
      this.w = w;
      this.h = h;
      this.s = s * U;
      this.r = Kt.room(w * s, h * s);
      this.go();
    }
    go() {
      g.setTransform(this.s, 0, 0, this.s, this.r.x, this.r.y);
      return g;
    }
    /* the sheet coordinates of a rectangle given in millimetres: left, bottom, right, top */
    uv(x = 0, y = 0, w = this.w, h = this.h) {
      const a = this.r.x + x * this.s,
        b = this.r.y + y * this.s;
      return [a / NS, 1 - (b + h * this.s) / NS, (a + w * this.s) / NS, 1 - b / NS];
    }
    flood(c, gn = 1, st = 1) {
      this.go();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const { x, y, w, h } = this.r;
      g.fillStyle = c;
      g.fillRect(x - 4, y - 4, w + 8, h + 8);
      if (st) {
        g.globalAlpha = st;
        g.fillStyle = gr2;
        g.save();
        g.translate((rnd() * 512) | 0, (rnd() * 512) | 0);
        g.fillRect(x - 4 - 600, y - 4 - 600, w + 1208, h + 1208 > 0 ? h + 1208 : 0);
        g.restore();
        g.globalAlpha = 1;
      }
      if (gn) {
        g.globalAlpha = gn;
        g.fillStyle = gr1;
        g.fillRect(x - 4, y - 4, w + 8, h + 8);
        g.globalAlpha = 1;
      }
      this.go();
      return this;
    }
  }
  Kt.Pic = Pic;
  /* keep a drawing inside its own rectangle */
  Kt.clip = (p, f) => {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.rect(p.r.x - 4, p.r.y - 4, p.r.w + 8, p.r.h + 8);
    g.clip();
    p.go();
    f(g);
    g.restore();
  };
  const LP = {};
  /* ---------- a module: a plate with lettering, screwed on a panel, and what stands on it. All sizes in millimetres, x to the right, y down from its top left corner ---------- */
  class Mo {
    /* F: frame of the panel (its own x to the right, y up, z towards the crew), x,y: place of the module on it, d: thickness, z: how far its back is off the frame */
    constructor(F, x, y, w, h, o = {}) {
      this.w = w;
      this.h = h;
      this.ink = o.ink || I.br;
      this.d = o.d ?? 3;
      this.z = (o.z ?? 0) + this.d;
      this.M = F.clone().multiply(Kt.at(x / 1000, -y / 1000, 0));
      this.like = o.like;
      this.p = o.like ? o.like.p : new Pic(w, h, o.s ?? 3);
      if (!o.like) Kt.clip(this.p, () => this.p.flood(o.css || this.ink.css, 1, o.st ?? 1));
      if (!o.bare) {
        const R = this.p.uv(0, 0, w, h);
        Kt.plate(
          this.M,
          0,
          -h / 1000,
          w / 1000,
          0,
          (o.z ?? 0) / 1000,
          this.d / 1000,
          { ...this.ink, c: [1, 1, 1], e: 1 },
          R,
          (o.bv ?? 0.8) / 1000,
          o.cell ?? 0.03,
          this.ink,
        );
      }
      if (!o.like && !o.clean) this.wear(o.wear ?? 1);
      if (o.sc) for (const [a, b] of o.sc) this.screw(a, b);
    }
    /* a frame standing on the plate */
    at(x, y, z = 0, rx = 0, ry = 0, rz = 0) {
      return this.M.clone().multiply(Kt.at(x / 1000, -y / 1000, (this.z + z) / 1000, rx, ry, rz));
    }
    /* draw: skipped when the picture is shared with a twin */
    dr(f) {
      if (this.like) return this;
      Kt.clip(this.p, f);
      return this;
    }
    wear(k) {
      this.dr((g) => {
        const { w, h } = this;
        /* the rim is a little lighter where sleeves and screwdrivers have rubbed */
        g.strokeStyle = 'rgba(255,238,212,.11)';
        g.lineWidth = 0.5;
        g.strokeRect(0.5, 0.5, w - 1, h - 1);
        g.strokeStyle = 'rgba(0,0,0,.22)';
        g.beginPath();
        g.moveTo(0, h - 0.2);
        g.lineTo(w - 0.2, h - 0.2);
        g.lineTo(w - 0.2, 0);
        g.stroke();
        const n = (((w + h) * 0.05) | 0) * k;
        for (let i = 0; i < n; i++) {
          const e = (rnd() * 4) | 0,
            u = rnd(),
            x = e < 2 ? u * w : e === 2 ? 0.2 + rnd() * 0.6 : w - 0.2 - rnd() * 0.6,
            y = e < 2 ? (e ? h - 0.2 - rnd() * 0.6 : 0.2 + rnd() * 0.6) : u * h;
          g.fillStyle = rnd() < 0.55 ? 'rgba(196,184,164,.5)' : 'rgba(28,24,20,.5)';
          g.beginPath();
          g.ellipse(x, y, (e < 2 ? 1.6 : 0.4) * rnd() + 0.15, (e < 2 ? 0.4 : 1.6) * rnd() + 0.15, 0, 0, TAU);
          g.fill();
        }
        for (let i = 0; i < n * 0.5; i++) {
          const x = rnd() * w,
            y = rnd() * h,
            a = rnd() * TAU,
            l = 1 + rnd() * 6;
          g.strokeStyle = rnd() < 0.6 ? 'rgba(226,214,192,.13)' : 'rgba(20,16,12,.16)';
          g.lineWidth = 0.12 + rnd() * 0.16;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          g.stroke();
        }
      });
    }
    t(s, x, y, h = 3, o = {}) {
      return this.dr((g) => word(g, s, x, y, h, o));
    }
    /* several lines, the first at y */
    ts(L, x, y, h = 3, o = {}) {
      L.forEach((s, i) => this.t(s, x, y + i * h * (o.lh ?? 1.45), h, o));
      return this;
    }
    line(p, w = 0.55, c = '#ebe6d8') {
      return this.dr((g) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        p.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])));
        g.stroke();
      });
    }
    ring(x, y, r, w = 0.55, a0 = 0, a1 = TAU, c = '#ebe6d8') {
      return this.dr((g) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.arc(x, y, r, a0, a1);
        g.stroke();
      });
    }
    frame(x, y, w, h, r = 1.5, lw = 0.55, c = '#ebe6d8') {
      return this.dr((g) => {
        g.strokeStyle = c;
        g.lineWidth = lw;
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.stroke();
      });
    }
    fill(x, y, w, h, c, r = 0) {
      return this.dr((g) => {
        g.fillStyle = c;
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.fill();
      });
    }
    /* soft shade round something that stands on the plate; light comes from above */
    sh(x, y, r, k = 0.6, d = 0.22) {
      return this.dr((g) => {
        const q = g.createRadialGradient(x, y + r * d, r * 0.72, x, y + r * d, r * 1.62);
        q.addColorStop(0, `rgba(8,5,2,${k * 0.92})`);
        q.addColorStop(0.35, `rgba(8,5,2,${k * 0.4})`);
        q.addColorStop(1, 'rgba(8,5,2,0)');
        g.fillStyle = q;
        g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.8);
      });
    }
    shr(x, y, w, h, k = 0.55, s = 3.4) {
      return this.dr((g) => {
        g.fillStyle = `rgba(8,5,2,${k / 5})`;
        for (let i = 0; i < 6; i++) {
          const e = (i / 5) * s;
          g.beginPath();
          g.roundRect(x - e * 0.8, y - e * 0.5, w + e * 1.6, h + e * 1.7, 1 + e);
          g.fill();
        }
      });
    }
    /* screws are painted: a dished hole, a head with a cross that many screwdrivers have been in */
    screw(x, y, d = 6.4, slot = 0) {
      return this.dr((g) => {
        const r = d / 2,
          a = rnd() * TAU;
        let q = g.createRadialGradient(x, y, r * 0.8, x, y, r * 1.5);
        q.addColorStop(0, 'rgba(0,0,0,.55)');
        q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q;
        g.beginPath();
        g.arc(x, y, r * 1.5, 0, TAU);
        g.fill();
        g.fillStyle = '#17130f';
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
        q = g.createLinearGradient(x - r * 0.5, y - r, x + r * 0.5, y + r);
        const w = rnd();
        q.addColorStop(0, w < 0.3 ? '#a89a86' : '#9a9184');
        q.addColorStop(0.5, w < 0.3 ? '#7f7262' : '#756c60');
        q.addColorStop(1, '#3d362e');
        g.fillStyle = q;
        g.beginPath();
        g.arc(x, y, r * 0.86, 0, TAU);
        g.fill();
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = '#0d0b09';
        if (slot) g.fillRect(-r * 0.78, -r * 0.13, r * 1.56, r * 0.26);
        else {
          g.fillRect(-r * 0.5, -r * 0.12, r, r * 0.24);
          g.fillRect(-r * 0.12, -r * 0.5, r * 0.24, r);
          g.fillStyle = 'rgba(214,206,190,.55)';
          g.fillRect(-r * 0.46, r * 0.12, r * 0.34, r * 0.07);
          g.fillRect(r * 0.12, -r * 0.46, r * 0.07, r * 0.34);
        }
        g.restore();
        g.strokeStyle = 'rgba(255,240,214,.28)';
        g.lineWidth = r * 0.1;
        g.beginPath();
        g.arc(x, y, r * 0.8, 3.4, 5.4);
        g.stroke();
      });
    }
    /* quarter-turn fasteners at the edges of a box */
    dz(L) {
      for (const [x, y] of L) this.screw(x, y, 7.4, 1);
      return this;
    }
    /* ---- knobs. a: where it points, degrees clockwise from straight up ---- */
    /* the ivory selector: a round foot with a bar across it that ends in a point */
    sel(x, y, a = 0, d = 23, o = {}) {
      this.sh(x, y, d * 0.52, 0.72);
      const M = this.at(x, y, 0, 0, 0, -a * DEG),
        r = d / 2000,
        h = (o.h ?? 13) / 1000,
        k = o.ink || I.iv;
      Kt.turn(
        M,
        [
          [r, 0],
          [r, h * 0.2],
          [r * 0.93, h * 0.33],
          [r * 0.52, h * 0.4],
        ],
        26,
        k,
      );
      /* the bar */
      const w = r * 0.42,
        L0 = -r * 0.94,
        L1 = r * 1.2;
      this.bar(M, w, L0, L1, h * 0.3, h, k);
      Kt.quad(M, -w * 0.19, r * 0.02, w * 0.19, L1 - r * 0.16, h + 0.00018, I.bk);
      return this;
    }
    bar(M, w, y0, y1, z0, z1, k) {
      const S = [
          [-w, y0 + w * 0.7],
          [-w * 0.7, y0 + w * 0.18],
          [0, y0],
          [w * 0.7, y0 + w * 0.18],
          [w, y0 + w * 0.7],
          [w * 0.92, y1 - w * 0.9],
          [w * 0.44, y1 - w * 0.12],
          [0, y1],
          [-w * 0.44, y1 - w * 0.12],
          [-w * 0.92, y1 - w * 0.9],
        ],
        n = S.length,
        b = 0.14 * w;
      for (let i = 0; i < n; i++) {
        const a = S[i],
          c = S[(i + 1) % n],
          dx = c[0] - a[0],
          dy = c[1] - a[1],
          l = Math.hypot(dx, dy),
          nx = dy / l,
          ny = -dx / l;
        qd(
          pt(M, a[0], a[1], z0, nx, ny, 0, wt[0], wt[1], k),
          pt(M, c[0], c[1], z0, nx, ny, 0, wt[0], wt[1], k),
          pt(M, c[0], c[1], z1 - b, nx, ny, 0, wt[0], wt[1], k),
          pt(M, a[0], a[1], z1 - b, nx, ny, 0, wt[0], wt[1], k),
        );
        const f = 1 - b / Math.max(w, 1e-6),
          s = Math.SQRT1_2,
          m = (y0 + y1) / 2,
          u = (p) => [p[0] * f, m + (p[1] - m) * (1 - (b * 1.6) / (y1 - y0))];
        const A = u(a),
          D = u(c);
        qd(
          pt(M, a[0], a[1], z1 - b, nx * s, ny * s, s, wt[0], wt[1], k),
          pt(M, c[0], c[1], z1 - b, nx * s, ny * s, s, wt[0], wt[1], k),
          pt(M, D[0], D[1], z1, nx * s, ny * s, s, wt[0], wt[1], k),
          pt(M, A[0], A[1], z1, nx * s, ny * s, s, wt[0], wt[1], k),
        );
      }
      const f = 1 - b / w,
        m = (y0 + y1) / 2,
        q = P.length / 3;
      pt(M, 0, m, z1, 0, 0, 1, wt[0], wt[1], k);
      for (const p of S) pt(M, p[0] * f, m + (p[1] - m) * (1 - (b * 1.6) / (y1 - y0)), z1, 0, 0, 1, wt[0], wt[1], k);
      for (let i = 0; i < n; i++) J.push(q, q + 1 + i, q + 1 + ((i + 1) % n));
    }
    /* a round fluted knob; two: a smaller one on top of it; mark: a pointer line */
    rd(x, y, d = 20, o = {}) {
      this.sh(x, y, d * 0.54, 0.72);
      const M = this.at(x, y, 0, 0, 0, -(o.a ?? 0) * DEG),
        r = d / 2000,
        h = (o.h ?? d * 0.72) / 1000,
        k = o.ink || I.iv,
        n = o.n ?? Math.max(12, Math.round(d * 1.15));
      if (o.skirt)
        Kt.turn(
          M,
          [
            [r * 1.22, 0],
            [r * 1.22, h * 0.12],
            [r * 1.05, h * 0.2],
          ],
          24,
          o.sk || k,
        );
      Kt.turn(
        M,
        [
          [r, 0, 1],
          [r * 0.97, h * 0.86, 1],
          [r * 0.9, h * 0.97],
          [r * 0.84, h],
          [0, h],
        ],
        0,
        k,
        { kn: [n, o.kd ?? 0.07] },
      );
      if (o.two) {
        const t = o.two;
        Kt.turn(
          M,
          [
            [r * 0.6, h, 1],
            [r * 0.57, h * (1 + t), 1],
            [r * 0.5, h * (1 + t * 1.12)],
            [0, h * (1 + t * 1.12)],
          ],
          0,
          o.ink2 || k,
          { kn: [Math.max(10, (n * 0.62) | 0), 0.08] },
        );
      }
      if (o.mark !== 0) Kt.quad(M, -r * 0.06, r * 0.3, r * 0.06, r * 0.8, h + 0.0002, I.bk);
      if (o.cap) {
        /* a black button in the middle with a word on it */
        const c = o.cap;
        Kt.turn(
          M,
          [
            [r * 0.62, h],
            [r * 0.6, h * 1.1],
            [r * 0.52, h * 1.16],
          ],
          20,
          I.bk,
        );
        Kt.disc(this.at(x, y), r * 0.52, h * 1.16, { ...I.dial, r: 0.3 }, c.uv(), 20);
      }
      return this;
    }
    /* small push button with a round collar */
    pb(x, y, d = 8, o = {}) {
      this.sh(x, y, d * 0.6, 0.5);
      const M = this.at(x, y),
        r = d / 2000;
      Kt.turn(
        M,
        [
          [r * 1.3, 0],
          [r * 1.3, 0.0012],
          [r * 1.02, 0.0016],
          [r * 1.02, 0.0004],
        ],
        20,
        o.co || I.dm,
      );
      Kt.turn(
        M,
        [
          [r * 0.92, 0],
          [r * 0.92, 0.0042],
          [r * 0.78, 0.0052],
          [0, 0.0054],
        ],
        18,
        o.ink || I.bk,
      );
      return this;
    }
    /* ---- toggle switch. s: u m d l r; the white ring is painted ---- */
    tog(x, y, s = 'u', o = {}) {
      const r = o.r ?? 7;
      if (o.ring !== 0) this.ring(x, y, r, 0.65);
      this.dr((g) => {
        const q = g.createRadialGradient(x, y, r * 0.25, x, y, r * 0.86);
        q.addColorStop(0, '#050403');
        q.addColorStop(0.72, '#0c0a08');
        q.addColorStop(1, 'rgba(10,8,6,0)');
        g.fillStyle = q;
        g.beginPath();
        g.arc(x, y, r * 0.86, 0, TAU);
        g.fill();
      });
      const M = this.at(x, y),
        q = r / 1000,
        l = (o.l ?? 15) / 1000,
        t = 0.42,
        k = o.ink || I.ch,
        a = s === 'u' ? -t : s === 'd' ? t : 0,
        b = s === 'l' ? -t : s === 'r' ? t : 0;
      Kt.turn(
        M,
        [
          [q * 0.66, 0],
          [q * 0.66, 0.0016],
          [q * 0.5, 0.0022],
          [q * 0.34, 0.0022],
        ],
        6,
        I.st,
      );
      const B = M.clone().multiply(Kt.at(0, 0, 0.0008, a, b, 0)),
        e = o.fat ?? 1;
      Kt.turn(
        B,
        [
          [0.0013 * e, 0],
          [0.0017 * e, l * 0.45],
          [0.0025 * e, l * 0.8],
          [0.0026 * e, l * 0.92],
          [0.0019 * e, l],
          [0, l * 1.02],
        ],
        12,
        k,
      );
      return this;
    }
    /* ---- black square switch with lettering that lights up. L: lines [text, y from -1 to 1, height mm, colour] or a painter ---- */
    sq(x, y, w = 19, h = w, L = [], o = {}) {
      this.shr(x - w / 2, y - h / 2, w, h, 0.62, o.sh ?? 3);
      const M = this.at(x, y),
        a = w / 2000,
        b = h / 2000,
        d = (o.d ?? 3.4) / 1000,
        i = (o.rim ?? 1.5) / 1000;
      if (o.rim !== 0) Kt.plate(M, -a, -b, a, b, 0, d * 0.62, I.bk, null, 0.0007);
      const p = o.like || new Pic(w - 3, h - 3, o.s ?? this.p.s / U);
      if (!o.like) {
        Kt.clip(p, (g) => {
          p.flood(o.css || '#17171a', 0.7, 0);
          const W = p.w,
            H = p.h;
          let q = g.createLinearGradient(0, 0, 0, H);
          q.addColorStop(0, 'rgba(255,255,255,.07)');
          q.addColorStop(0.5, 'rgba(255,255,255,.015)');
          q.addColorStop(1, 'rgba(0,0,0,.25)');
          g.fillStyle = q;
          g.fillRect(0, 0, W, H);
          if (typeof L === 'function') L(g, W, H);
          else
            for (const [s, v, z, c, k] of L) word(g, s, W / 2, (H * (v + 1)) / 2, z ?? 2.6, { c, w: 14, k: k ?? 0.86 });
        });
      }
      Kt.plate(
        M,
        -a + i,
        -b + i,
        a - i,
        b - i,
        d * 0.5,
        d * 0.5 + (o.up ?? 1.3) / 1000,
        { ...I.cap, c: [1, 1, 1] },
        p.uv(),
        0.0006,
        0,
        I.bk,
      );
      return p;
    }
    /* a raised key whose face is the piece of the module's own picture that lies under it */
    key(x, y, w, h, up = 2.4, k = I.cap, z = 0, bv = 0.0006) {
      this.shr(x - w / 2, y - h / 2, w, h, 0.5, 1.6);
      Kt.plate(
        this.at(x, y),
        -w / 2000,
        -h / 2000,
        w / 2000,
        h / 2000,
        z / 1000,
        up / 1000,
        { ...k, c: [1, 1, 1] },
        this.p.uv(x - w / 2, y - h / 2, w, h),
        bv,
        0,
        k,
      );
      return this;
    }
    /* a lamp behind a mask: l is the number of the lamp */
    lit(x, y, w, h, l, f, o = {}) {
      const p = (o.key && LP[o.key]) || new Pic(w, h, o.s ?? this.p.s / U);
      if (!(o.key && LP[o.key]))
        Kt.clip(p, (g) => {
          p.flood(o.css || '#0b0a0a', 0.4, 0);
          f(g, w, h);
        });
      if (o.key) LP[o.key] = p;
      const b = Kt.l;
      Kt.l = l;
      Kt.quad(
        this.at(x, y),
        -w / 2000,
        -h / 2000,
        w / 2000,
        h / 2000,
        (o.z ?? 0.15) / 1000,
        { ...I.cap, c: [0.1, 0.1, 0.1], e: 0 },
        p.uv(),
      );
      Kt.l = b;
      return p;
    }
    /* a face that shows a piece of the small live screens */
    live(x, y, w, h, uv, z = 0.2) {
      Kt.m = 1;
      Kt.quad(this.at(x, y), -w / 2000, -h / 2000, w / 2000, h / 2000, z / 1000, I.dial, uv);
      Kt.m = 0;
      return this;
    }
    /* a clear guard, seen as a grey glint, over a switch */
    guard(x, y, w, h, o = {}) {
      const M = this.at(x, y),
        a = w / 2000,
        b = h / 2000;
      const k = o.ink || Kt.ink('#7d8486', 0.16, 0.1);
      for (const s of [-1, 1])
        Kt.plate(M, s < 0 ? -a : a - 0.0012, -b, s < 0 ? -a + 0.0012 : a, b, 0, 0.0085, k, null, 0.0004);
      Kt.plate(M, -a, b - 0.0014, a, b + 0.0016, 0, 0.0095, o.hinge || I.st, null, 0.0006);
      Kt.plate(M, -a, -b, a, -b + 0.0012, 0, 0.0085, k, null, 0.0004);
      return this;
    }
    /* a sunk window with a frame round it. Returns the frame its floor lies in */
    win(x, y, w, h, o = {}) {
      const M = this.at(x, y),
        a = w / 2000,
        b = h / 2000,
        k = o.ink || I.bm,
        t = (o.rim ?? 1.6) / 1000,
        u = (o.up ?? 1.2) / 1000;
      this.shr(x - w / 2 - t * 1000, y - h / 2 - t * 1000, w + t * 2000, h + t * 2000, 0.4, 2);
      /* the rim stands on the plate, the well is a dark floor */
      const E = [
        [-a - t, -b - t, a + t, -b],
        [-a - t, b, a + t, b + t],
        [-a - t, -b, -a, b],
        [a, -b, a + t, b],
      ];
      for (const e of E) Kt.plate(M, e[0], e[1], e[2], e[3], 0, u, o.rk || this.ink, null, 0.0005);
      Kt.quad(M, -a, -b, a, b, 0.0001, k);
      return M;
    }
  }
  Kt.Mo = Mo;
  /* ---------- bones: anything with a place and an attitude. 0 never moves ---------- */
  const BO = [null];
  Kt.uB = { value: Array.from({ length: NB }, m4) };
  Kt.uL = { value: Kt.lamp };
  Kt.uK = { value: 0 }; /* how bright the lettering glows */
  Kt.uF = { value: V3() }; /* the strip light under the edge of the glareshield */
  Kt.uM = { value: null }; /* the small live screens */
  Kt.uG = { value: 1 }; /* and how bright they are */
  Kt.bone = (o) => {
    if (BO.length >= NB) throw new Error('flight deck: too many moving parts');
    BO.push(o);
    return BO.length - 1;
  };
  const mt = m4();
  Kt.sync = (R) => {
    for (let i = 1; i < BO.length; i++) {
      const o = BO[i],
        m = Kt.uB.value[i];
      o.updateMatrix();
      if (!o.visible) {
        m.elements.fill(0);
        m.elements[15] = 1;
        continue;
      }
      m.copy(o.matrix);
      for (let p = o.parent; p && p !== R; p = p.parent) {
        p.updateMatrix();
        m.premultiply(mt.copy(p.matrix));
      }
    }
  };
  /* ---------- light: how much of the room each corner can see. The deck is put into little cells, and rays feel their way out of each corner ---------- */
  const shade = () => {
    const s = 0.021,
      O = [-1.28, -1.42, -1.72],
      D = [172, 104, 148],
      V = new Uint8Array(D[0] * D[1] * D[2]),
      n = P.length / 3,
      W = new Float32Array(P.length),
      Q = new Float32Array(N.length);
    for (let i = 0; i < n; i++) {
      const b = Y4[i * 4];
      v0.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      n0.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
      if (b) {
        v0.applyMatrix4(Kt.uB.value[b]);
        n0.transformDirection(Kt.uB.value[b]);
      }
      W[i * 3] = (v0.x - O[0]) / s;
      W[i * 3 + 1] = (v0.y - O[1]) / s;
      W[i * 3 + 2] = (v0.z - O[2]) / s;
      Q[i * 3] = n0.x;
      Q[i * 3 + 1] = n0.y;
      Q[i * 3 + 2] = n0.z;
    }
    const cell = (x, y, z) =>
      x < 0 || y < 0 || z < 0 || x >= D[0] || y >= D[1] || z >= D[2] ? -1 : ((z | 0) * D[1] + (y | 0)) * D[0] + (x | 0);
    for (let t = 0; t < J.length; t += 3) {
      const a = J[t] * 3,
        b = J[t + 1] * 3,
        c = J[t + 2] * 3,
        l = Math.max(
          Math.hypot(W[b] - W[a], W[b + 1] - W[a + 1], W[b + 2] - W[a + 2]),
          Math.hypot(W[c] - W[a], W[c + 1] - W[a + 1], W[c + 2] - W[a + 2]),
        ),
        m = Math.max(1, Math.ceil(l * 1.1));
      for (let i = 0; i <= m; i++)
        for (let j = 0; j <= m - i; j++) {
          const u = i / m,
            v = j / m,
            q = cell(
              W[a] + (W[b] - W[a]) * u + (W[c] - W[a]) * v,
              W[a + 1] + (W[b + 1] - W[a + 1]) * u + (W[c + 1] - W[a + 1]) * v,
              W[a + 2] + (W[b + 2] - W[a + 2]) * u + (W[c + 2] - W[a + 2]) * v,
            );
          if (q >= 0) V[q] = 1;
        }
    }
    const R = [],
      K = 40;
    for (let i = 0; i < K; i++) {
      const y = 1 - ((i + 0.5) / K) * 2,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996;
      R.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    const ST = [1.1, 2.2, 3.4, 4.8, 6.6, 8.8, 11.6, 15, 19],
      mx = 22;
    for (let i = 0; i < n; i++) {
      const nx = Q[i * 3],
        ny = Q[i * 3 + 1],
        nz = Q[i * 3 + 2],
        x = W[i * 3] + nx * 1.45,
        y = W[i * 3 + 1] + ny * 1.45,
        z = W[i * 3 + 2] + nz * 1.45;
      let o = 0,
        w = 0;
      for (const d of R) {
        const c = d[0] * nx + d[1] * ny + d[2] * nz;
        if (c < 0.12) continue;
        w += c;
        for (const t of ST) {
          const q = cell(x + d[0] * t, y + d[1] * t, z + d[2] * t);
          if (q >= 0 && V[q]) {
            o += c * (1 - t / mx);
            break;
          }
        }
      }
      X4[i * 4 + 3] = Math.min(1, (o / w) * 1.06);
    }
  };
  /* ---------- the finished mesh ---------- */
  const NZ = `float kh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  Kt.NZ = NZ;
  /* what a pane in here mirrors: the windows, and behind the crew a light ceiling, a door and two dark seats; smudges catch the light */
  Kt.RF = `uniform vec3 uEy,uAc;uniform int uZ;
vec3 rfl(vec3 p,vec3 n){vec3 vd=normalize(p-uEy),r=reflect(vd,n);float F=.018+.6*pow(1.-max(dot(-vd,n),0.),5.),sm=kn(p*vec3(43.,31.,43.))*kn(p*vec3(170.,120.,170.)+4.);vec3 rc=vec3(0.);
 for(int i=uZ;i<8;i++){vec3 w=uWn[i].xyz,d=uWc[i]-p;float q=dot(r,w),t=dot(d,w)/(abs(q)<.02?.02:q);if(t>.05){vec3 h=r*t-d;float a=sqrt(uWn[i].w);rc+=uAc*smoothstep(1.15,.85,max(abs(h.y)/(a*.36),length(h.xz)/(a*.8)));}}
 {float t=(1.3-p.z)/max(r.z,.05);vec3 h=p+r*t;float sx=min(abs(h.x),abs(h.x-1.06)),c=mix(.16,.62,smoothstep(-.7,.5,h.y));c=mix(c,.95,(1.-smoothstep(.3,.36,abs(h.x-.53)))*.5);c*=1.-.75*(1.-smoothstep(.2,.32,sx))*(1.-smoothstep(-.05,.18,h.y));rc+=uAc*c*.42;}
 return rc*F*(.75+1.6*sm)+uAc*(.0016+.016*sm*sm);}
`;
  Kt.mirror = (s) => Object.assign(s.uniforms, { uEy: Dk.E ? Dk.E.uEy : { value: V3() }, uAc: G.u.uAmb, uZ: G.u.uZ });
  /* the glass over the round instruments adds only what it mirrors: [frame, radius, height] */
  Kt.panes = [];
  const glaze = (R) => {
    const p = [],
      n = [],
      ix = [];
    for (const [M, r, z] of Kt.panes) {
      const o = p.length / 3;
      n0.set(0, 0, 1).transformDirection(M);
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * TAU,
          k = i < 32 ? r : 0;
        v0.set(Math.cos(a) * k, Math.sin(a) * k, z).applyMatrix4(M);
        p.push(v0.x, v0.y, v0.z);
        n.push(n0.x, n0.y, n0.z);
        if (i < 32) ix.push(o + 32, o + i, o + ((i + 1) % 32));
      }
    }
    Kt.panes = [];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      transparent: !0,
      depthWrite: !1,
      /* light is added, the alpha stays: it says where the deck covers the world */
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: `varying vec3 vN;void main(){vN=normal;vec3 transformed=position;
#include <project_vertex>
}`,
      fragmentShader:
        'uniform vec3 uWc[8];uniform vec4 uWn[8];varying vec3 vRl,vN;\n' +
        NZ +
        Kt.RF +
        'void main(){gl_FragColor=vec4(rfl(vRl,normalize(vN))*2.4,1.);}',
    });
    Kt.mirror(m);
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = !1;
    o.renderOrder = 4;
    R.add(o);
  };
  const BV = `attribute vec4 aY;uniform mat4 uB[${NB}];\n`;
  Kt.build = (R) => {
    Kt.sync(R);
    const t0 = performance.now();
    shade();
    const n = P.length / 3,
      b = new THREE.BufferGeometry(),
      by = (a, k) => {
        const o = new Uint8Array(a.length);
        for (let i = 0; i < a.length; i++) o[i] = clamp(Math.round(a[i] * k), 0, 255);
        return o;
      },
      nn = new Int8Array(n * 4);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) nn[i * 4 + j] = Math.round(clamp(N[i * 3 + j], -1, 1) * 127);
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    b.setAttribute('normal', new THREE.BufferAttribute(nn, 4, !0));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    /* colours are kept as roots, dark tones would show steps otherwise */
    b.setAttribute('color', new THREE.BufferAttribute(by(C.map(Math.sqrt), 255), 3, !0));
    b.setAttribute('aX', new THREE.BufferAttribute(by(X4, 255), 4, !0));
    const y = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      y[i * 4] = Y4[i * 4];
      y[i * 4 + 1] = Y4[i * 4 + 1];
      y[i * 4 + 2] = Math.round(Y4[i * 4 + 2] * 200);
      y[i * 4 + 3] = Y4[i * 4 + 3];
    }
    b.setAttribute('aY', new THREE.BufferAttribute(y, 4, !1));
    b.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(J, 1) : new THREE.Uint16BufferAttribute(J, 1));
    const t = (Kt.tex = new THREE.CanvasTexture(Kt.cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 12;
    /* the drawing has done its work once it is on the graphics card */
    t.onUpdate = () => {
      if (!Kt.keep) Kt.cv.width = Kt.cv.height = 1;
    };
    const m = (Kt.mat = new THREE.MeshStandardMaterial({ map: t, vertexColors: !0, side: THREE.DoubleSide }));
    m.defines.KIT = 1;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uB: Kt.uB, uLm: Kt.uL, uK: Kt.uK, uF: Kt.uF, tM: Kt.uM, uG: Kt.uG });
      Kt.mirror(s);
      s.vertexShader =
        `attribute vec4 aX;uniform float uLm[32];varying vec4 vX;varying vec3 vY;\n` +
        BV +
        s.vertexShader
          .replace('#include <beginnormal_vertex>', 'mat4 bM=uB[int(aY.x+.5)];vec3 objectNormal=mat3(bM)*normal;')
          .replace(
            '#include <begin_vertex>',
            'vec3 transformed=(bM*vec4(position,1.)).xyz;vX=aX;vY=vec3(uLm[int(aY.y+.5)],aY.z/200.,aY.w);',
          )
          .replace('#include <color_vertex>', 'vColor=color*color;');
      s.fragmentShader =
        `uniform float uK,uG;uniform vec3 uF;uniform sampler2D tM;varying vec4 vX;varying vec3 vY;\n` +
        NZ +
        Kt.RF +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `vec3 lv=vec3(0.);{vec2 g1=dFdx(vMapUv),g2=dFdy(vMapUv);if(vY.z>.5){lv=textureGrad(tM,vMapUv,g1,g2).rgb;diffuseColor.rgb=vec3(.012);}else diffuseColor*=textureGrad(map,vMapUv,g1,g2);}vec3 lc=diffuseColor.rgb;`,
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vX.x;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vX.y;')
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
{vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);float fp=max(length(px),length(py)),a1=1.-smoothstep(.00012,.0006,fp),a2=1.-smoothstep(.0008,.004,fp);
 float h=(kn(vRl*1700.)*a1*.00006+kn(vRl*420.+7.)*a2*.0001)*vY.y;vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 nn=abs(dt)*normal+sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);float nl=dot(nn,nn);if(nl>1e-30)normal=nn*inversesqrt(nl);
 if(vY.y>.01)roughnessFactor=clamp(roughnessFactor+(kn(vRl*23.)-.5)*.16,.05,1.);}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `{float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1));totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.83,.6)*uK*vX.z*smoothstep(.17,.5,lm))+lc*vY.x+lv*uG;if(vY.z>.5)totalEmissiveRadiance+=rfl(vRl,normalize(uVR*normal))*.4;
 /* the strip light tucked under the lip of the glareshield washes down over the autopilot panel */
 if(vRl.z<-.66&&vRl.y<-.2&&vRl.y>-.33){vec3 d=vec3(clamp(vRl.x,.05,1.01),-.197,-.6975)-vRl;float r=length(d);totalEmissiveRadiance+=diffuseColor.rgb*uF*max(dot(normalize(uVR*normal),d/r)*.8+.2,0.)*(1.-smoothstep(.02,.14,r))*.3/(r+.02);}}`,
          );
    };
    m.customProgramCacheKey = () => 'kit';
    const o = (Kt.me = new THREE.Mesh(b, m)),
      dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    dm.onBeforeCompile = (s) => {
      s.uniforms.uB = Kt.uB;
      s.vertexShader =
        BV +
        s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=(uB[int(aY.x+.5)]*vec4(position,1.)).xyz;');
    };
    dm.userData.dk = 1;
    o.customDepthMaterial = dm;
    o.castShadow = o.receiveShadow = !0;
    o.frustumCulled = !1;
    R.add(o);
    glaze(R);
    Kt.info = { v: n, t: J.length / 3, ms: Math.round(performance.now() - t0), ...Kt.fill(), bones: BO.length };
    P.length = N.length = T.length = C.length = X4.length = Y4.length = J.length = 0;
    return o;
  };
}
