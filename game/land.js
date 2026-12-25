/* Famous landmarks, built to break. Lm.K[k] = { w, d, h, base, build() }, build() -> { pieces, far, trees }.
   pieces: { p, n, c, kind, fix }: triangles in local metres (y up, front towards -z), normals, linear colours.
   Every piece is closed, neighbours share their break faces exactly. Nothing is built or fetched at load time:
   await Lm.load('liberty') (or Lm.ready() for everything) before the first build() of a landmark that has a data file. */
const Lm = { K: {}, D: {}, fine: 1 }; /* fine: 1.5 before build() gives half as many pieces again */
{
  const hex = (h) => {
      const q = COL(h);
      return [q.r, q.g, q.b];
    },
    lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
    unit = (a) => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /* smooth value noise, -1..1, from a small table */
  let NT = null;
  const vn3 = (x, y, z, s = 0) => {
    if (!NT) {
      const r = RNG(99);
      NT = new Float32Array(32768);
      for (let i = 0; i < 32768; i++) NT[i] = r() * 2 - 1;
    }
    x += s * 11.37;
    y += s * 7.71;
    z += s * 3.93;
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z);
    let u = x - i,
      v = y - j,
      w = z - k;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    w *= w * (3 - 2 * w);
    const a = i & 31,
      b = (i + 1) & 31,
      c = (j & 31) << 5,
      d = ((j + 1) & 31) << 5,
      e = (k & 31) << 10,
      f = ((k + 1) & 31) << 10,
      p = NT[a | c | e] + (NT[b | c | e] - NT[a | c | e]) * u,
      q = NT[a | d | e] + (NT[b | d | e] - NT[a | d | e]) * u,
      r = NT[a | c | f] + (NT[b | c | f] - NT[a | c | f]) * u,
      t = NT[a | d | f] + (NT[b | d | f] - NT[a | d | f]) * u,
      g = p + (q - p) * v;
    return g + (r + (t - r) * v - g) * w;
  };
  /* growing list of floats */
  class Buf {
    constructor(n = 256) {
      this.a = new Float32Array(n);
      this.n = 0;
    }
    put(x, y, z) {
      if (this.n + 3 > this.a.length) {
        const b = new Float32Array(this.a.length * 2);
        b.set(this.a);
        this.a = b;
      }
      this.a[this.n++] = x;
      this.a[this.n++] = y;
      this.a[this.n++] = z;
    }
    end() {
      return this.a.slice(0, this.n);
    }
  }
  /* a mesh under construction */
  class Mesh {
    constructor(kind = 'stone', fix = false) {
      this.P = new Buf();
      this.N = new Buf();
      this.C = new Buf();
      this.kind = kind;
      this.fix = fix;
    }
    v(p, n, c) {
      this.P.put(p[0], p[1], p[2]);
      this.N.put(n[0], n[1], n[2]);
      this.C.put(c[0], c[1], c[2]);
      if (this.K) this.K.push(this.km);
    }
    /* from here on faces are of material n (number in break.js); the piece as a whole stays what it is */
    as(n) {
      this.K ??= [];
      this.km = n;
      return this;
    }
    tri(a, b, c, col, n) {
      const m = n || unit(cross(sub(b, a), sub(c, a)));
      this.v(a, m, col);
      this.v(b, m, col);
      this.v(c, m, col);
      return this;
    }
    quad(a, b, c, d, col, n) {
      return this.tri(a, b, c, col, n).tri(a, c, d, col, n);
    }
    poly(L, col, n) {
      for (let i = 1; i < L.length - 1; i++) this.tri(L[0], L[i], L[i + 1], col, n);
      return this;
    }
    /* box by centre, half axes */
    box(o, x, y, z, col, col2 = col) {
      const q = (i, j, k) => [
        o[0] + x[0] * i + y[0] * j + z[0] * k,
        o[1] + x[1] * i + y[1] * j + z[1] * k,
        o[2] + x[2] * i + y[2] * j + z[2] * k,
      ];
      const f = dot(cross(x, y), z) > 0 ? 1 : -1,
        Q = (a, b, c, d, k) => (f > 0 ? this.quad(a, b, c, d, k) : this.quad(d, c, b, a, k));
      Q(q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), q(1, -1, 1), col);
      Q(q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), q(-1, -1, -1), col);
      Q(q(-1, 1, -1), q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), col2);
      Q(q(-1, -1, 1), q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), col);
      Q(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), col);
      Q(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), col);
      return this;
    }
    bx(x, y, z, w, h, d, col, col2) {
      return this.box([x, y, z], [w / 2, 0, 0], [0, h / 2, 0], [0, 0, d / 2], col, col2);
    }
    /* straight member between two points, w across, t deep */
    bar(a, b, w, t, col, up) {
      const d = sub(b, a),
        l = len(d);
      if (l < 1e-4) return this;
      const u = unit(d);
      let r = cross(u, up || (Math.abs(u[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]));
      r = unit(r);
      const s = cross(r, u);
      return this.box(lerp3(a, b, 0.5), mul(r, w / 2), mul(s, t / 2), mul(u, l / 2), col);
    }
    /* round member along a list of points */
    tube(L, r, m, col, cap = true) {
      const R = [];
      for (let i = 0; i < L.length; i++) {
        const d = unit(sub(L[Math.min(i + 1, L.length - 1)], L[Math.max(i - 1, 0)])),
          a = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0.1] : [0, 1, 0])),
          b = cross(d, a),
          q = typeof r === 'function' ? r(i / (L.length - 1)) : r,
          K = [];
        for (let j = 0; j < m; j++) {
          const t = (j / m) * TAU,
            n = [
              a[0] * Math.cos(t) + b[0] * Math.sin(t),
              a[1] * Math.cos(t) + b[1] * Math.sin(t),
              a[2] * Math.cos(t) + b[2] * Math.sin(t),
            ];
          K.push([add(L[i], n, q), n]);
        }
        R.push(K);
      }
      for (let i = 0; i < L.length - 1; i++)
        for (let j = 0; j < m; j++) {
          const k = (j + 1) % m,
            A = R[i][j],
            B = R[i][k],
            C = R[i + 1][k],
            D = R[i + 1][j];
          this.v(A[0], A[1], col);
          this.v(B[0], B[1], col);
          this.v(C[0], C[1], col);
          this.v(A[0], A[1], col);
          this.v(C[0], C[1], col);
          this.v(D[0], D[1], col);
        }
      if (cap) {
        this.poly(R[0].map((q) => q[0]).reverse(), col);
        this.poly(
          R[L.length - 1].map((q) => q[0]),
          col,
        );
      }
      return this;
    }
    /* turned shape: [[radius, y], ...] from the bottom up, about (x, z) */
    lathe(x, z, L, m, col, a0 = 0) {
      // Each ring uses the same double-precision angular samples.
      const CT = [],
        ST = [];
      for (let j = 0; j <= Math.ceil(m); j++) {
        const a = a0 + (j / m) * TAU;
        CT[j] = Math.cos(a);
        ST[j] = Math.sin(a);
      }
      if (!Number.isInteger(m))
        for (let j = 0; j < m; j++) {
          const k = m - 1 - j,
            a = a0 + (k / m) * TAU;
          CT[k] = Math.cos(a);
          ST[k] = Math.sin(a);
        }
      const q = (r, y, j) => [x + r * CT[j], y, z + r * ST[j]];
      for (let i = 0; i < L.length - 1; i++) {
        const [r0, y0] = L[i],
          [r1, y1] = L[i + 1],
          l = Math.hypot(r1 - r0, y1 - y0) || 1,
          nr = (y1 - y0) / l,
          ny = -(r1 - r0) / l;
        const N = (k) => [nr * CT[k], ny, nr * ST[k]];
        // Adjacent faces share the same two ring vertices and normal.
        let A = q(r0, y0, 0),
          D = q(r1, y1, 0),
          n0 = N(0);
        for (let j = 0; j < m; j++) {
          const c = typeof col === 'function' ? col(i, j) : col,
            B = q(r0, y0, j + 1),
            C = q(r1, y1, j + 1),
            n1 = N(j + 1);
          if (r1 > 1e-4) {
            this.v(A, n0, c);
            this.v(D, n0, c);
            this.v(C, n1, c);
          }
          if (r0 > 1e-4) {
            this.v(A, n0, c);
            this.v(C, n1, c);
            this.v(B, n1, c);
          }
          A = B;
          D = C;
          n0 = n1;
        }
      }
      const e = (r, y, f) => {
        if (r < 1e-3) return;
        const K = [];
        for (let j = 0; j < m; j++) K.push(q(r, y, f ? m - 1 - j : j));
        this.poly(K, typeof col === 'function' ? col(0, 0) : col, [0, f ? 1 : -1, 0]);
      };
      e(L[0][0], L[0][1], 0);
      e(L[L.length - 1][0], L[L.length - 1][1], 1);
      return this;
    }
    end() {
      const r = { p: this.P.end(), n: this.N.end(), c: this.C.end(), kind: this.kind, fix: this.fix };
      if (this.K && this.K.length * 3 === r.p.length) r.k = Uint8Array.from(this.K);
      return r;
    }
    get n() {
      return this.P.n / 9;
    }
  }
  Lm.Mesh = Mesh;

  /* ---------- skins, walls and roofs that break ----------
     A tile is a flat convex polygon of the outer surface, anticlockwise from outside. Every corner has a colour and knows the point
     behind it on the inner surface. Tiles of one unit (a stone with its joints, a roof tile) stay together or are cut together.
     frac() shares all units out to cells, cuts some of them, and closes every piece: inner face, finished edges, rough break faces.
     Whatever the pattern, a piece is always closed: an edge without a partner in its own piece gets a side face. */
  class Tiles {
    constructor(inn, colIn) {
      this.L = [];
      this.inn = inn;
      this.ci = colIn;
      this.id = 1;
    }
    /* o: w inner points, n flat normal, N normal per corner, e edges (1: free and finished), ec their colour, u unit, ci colour of the inner
       face, d 1: only a face that lies on something, no back and no sides */
    add(P, col, o = {}) {
      const n = o.n || unit(cross(sub(P[1], P[0]), sub(P[P.length - 1], P[0]))),
        f = o.inn || this.inn;
      this.L.push({
        P,
        C: Array.isArray(col[0]) ? col : null,
        c: col,
        W: o.w || (o.d ? P : P.map((p) => f(p, n))),
        n,
        N: o.N || null,
        e: o.e || null,
        u: o.u || this.id++,
        ci: o.ci || null,
        ec: o.ec || null,
        d: o.d || 0,
      });
      return this;
    }
    /* a small closed block that goes with its unit: P outer face, W the face behind */
    block(P, W, col, o = {}) {
      return this.add(P, col, { ...o, w: W, e: P.map(() => 1), ci: o.ci || mul(col, 0.8) });
    }
    /* a stone of any outline: soft dark joint all round, flat or rough face. j: width of the joint, up: height of a rough face */
    rock(P, col, o = {}) {
      const m = P.length,
        c = [0, 0, 0],
        n = o.n || unit(cross(sub(P[(m / 3) | 0], P[0]), sub(P[((2 * m) / 3) | 0], P[0]))),
        f = o.inn || this.inn,
        W = o.w || P.map((p) => f(p, n)),
        u = o.u || this.id++,
        up = o.up || 0,
        dk = mul(col, o.dk ?? 0.55);
      for (const p of P) for (let k = 0; k < 3; k++) c[k] += p[k] / m;
      let r = 1e9;
      for (let i = 0; i < m; i++) {
        const a = P[i],
          b = P[(i + 1) % m],
          d = sub(b, a),
          l = len(d) || 1;
        if (l > 0.02) r = Math.min(r, len(cross(sub(c, a), d)) / l);
      }
      const j = Math.min(0.45, (o.j ?? 0.05) / Math.max(r, 0.05)),
        Q = P.map((p) => add(lerp3(p, c, j), n, up * 0.4));
      for (let i = 0; i < m; i++) {
        const k = (i + 1) % m;
        if (len(sub(P[k], P[i])) < 1e-4) continue;
        this.L.push({
          P: [P[i], P[k], Q[k], Q[i]],
          C: [dk, dk, col, col],
          c: col,
          W: [W[i], W[k], W[k], W[i]],
          n: up ? unit(cross(sub(P[k], P[i]), sub(Q[i], P[i]))) : n,
          N: null,
          e: o.e ? [o.e[i], 0, 0, 0] : null,
          u,
          ci: null,
        });
      }
      if (!up || m > 8) this.L.push({ P: Q, C: null, c: col, W, n, N: null, e: null, u, ci: null });
      else {
        /* rough face: facets round a point off the middle */
        const g = vn3(c[0] * 2.1, c[1] * 2.1, c[2] * 2.1, 3),
          h = vn3(c[0] * 2.1, c[1] * 2.1, c[2] * 2.1, 4),
          z = add(add(lerp3(c, Q[0], 0.28 * g), sub(Q[1], c), 0.25 * h), n, up * (0.9 + 0.35 * g)),
          w = W[0];
        for (let i = 0; i < m; i++) {
          const k = (i + 1) % m;
          if (len(sub(Q[k], Q[i])) < 1e-4) continue;
          const nn = unit(cross(sub(Q[k], Q[i]), sub(z, Q[i])));
          this.L.push({
            P: [Q[i], Q[k], z],
            C: null,
            c: mul(col, 1 + 0.13 * vn3(Q[i][0] * 3, Q[i][1] * 3, Q[i][2] * 3, 5)),
            W: [W[i], W[k], w],
            n: nn,
            N: null,
            e: null,
            u,
            ci: null,
          });
        }
      }
      return this;
    }
    stone(A, B, C, D, col, o = {}) {
      return this.rock([A, B, C, D], col, o);
    }
  }
  /* n seeds spread over the units, far from each other */
  const sow = (U, n, rnd) => {
    const m = U.length / 3,
      d = new Float32Array(m).fill(1e9),
      w = new Float32Array(m),
      S = [];
    for (let i = 0; i < m; i++) w[i] = 0.5 + 0.5 * rnd();
    let j = (rnd() * m) | 0;
    for (let i = 0; i < n && i < m; i++) {
      const x = U[j * 3],
        y = U[j * 3 + 1],
        z = U[j * 3 + 2];
      S.push(x, y, z);
      let b = -1,
        q = 1e-6;
      for (let k = 0, o = 0; k < m; k++, o += 3) {
        const e = (U[o] - x) ** 2 + (U[o + 1] - y) ** 2 + (U[o + 2] - z) ** 2;
        if (e < d[k]) d[k] = e;
        const v = d[k] * w[k];
        if (v > q) {
          q = v;
          b = k;
        }
      }
      if (b < 0) break;
      j = b;
    }
    return Float64Array.from(S);
  };
  /* where triangles are collected; grows, is used again and again */
  const O = { p: new Float32Array(3e5), n: new Float32Array(3e5), c: new Float32Array(3e5), k: 0 };
  const room = (m) => {
    if (O.k + m < O.p.length) return;
    for (const a of ['p', 'n', 'c']) {
      const b = new Float32Array(O.p.length * 2 + m);
      b.set(O[a].subarray(0, O.k));
      O['_' + a] = b;
    }
    for (const a of ['p', 'n', 'c']) O[a] = O['_' + a];
  };
  const wr = (p, n, c, s = 1) => {
    const k = O.k;
    O.p[k] = p[0];
    O.p[k + 1] = p[1];
    O.p[k + 2] = p[2];
    O.n[k] = n[0];
    O.n[k + 1] = n[1];
    O.n[k + 2] = n[2];
    O.c[k] = c[0] * s;
    O.c[k + 1] = c[1] * s;
    O.c[k + 2] = c[2] * s;
    O.k = k + 3;
  };
  /* one flat triangle, nothing if it has no area */
  const wt = (a, b, c, col, s) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx,
      l = Math.sqrt(x * x + y * y + z * z);
    if (l < 1e-6) return;
    const n = [x / l, y / l, z / l];
    wr(a, n, col, s);
    wr(b, n, col, s);
    wr(c, n, col, s);
  };
  /* a number for a corner (outer and inner point), well mixed: mirrored corners must not look alike */
  const hm = (h, v) => {
      h = Math.imul(h ^ Math.round(v * 256), 0x9e3779b1);
      return h ^ (h >>> 15);
    },
    vh = (p, w) => hm(hm(hm(hm(hm(hm(17, p[0]), p[1]), p[2]), w[0]), w[1]), w[2]) | 0;
  /* edges of one piece: open addressing on typed arrays, a stamp instead of clearing */
  const X = { n: 0, s: 1, a: null, b: null, v: null, t: null, et: [], ei: [], ok: [], k: 0 };
  const table = (m) => {
    let n = 8192;
    while (n < m * 3) n *= 2;
    if (n > X.n) {
      X.n = n;
      X.a = new Int32Array(n);
      X.b = new Int32Array(n);
      X.v = new Int32Array(n);
      X.t = new Int32Array(n);
    }
    X.s++;
    X.k = 0;
  };
  const edge = (a, b, t, i) => {
    const m = X.n - 1;
    /* a partner runs the other way */
    let h = (Math.imul(b, 0x9e3779b1) ^ Math.imul(a, 0x85ebca6b)) >>> 0;
    h = (h ^ (h >>> 15)) & m;
    while (X.t[h] === X.s) {
      if (X.a[h] === b && X.b[h] === a && X.v[h] >= 0) {
        X.ok[X.v[h]] = 0;
        X.v[h] = -1;
        return;
      }
      h = (h + 1) & m;
    }
    h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)) >>> 0;
    h = (h ^ (h >>> 15)) & m;
    while (X.t[h] === X.s) h = (h + 1) & m;
    X.t[h] = X.s;
    X.a[h] = a;
    X.b[h] = b;
    X.v[h] = X.k;
    X.et[X.k] = t;
    X.ei[X.k] = i;
    X.ok[X.k++] = 1;
  };
  const HV = new Int32Array(64);
  /* polygons of one piece -> closed mesh */
  const close = (L, o) => {
    O.k = 0;
    let ne = 0;
    for (const t of L) ne += t.P.length;
    table(ne);
    const ro = o.rough,
      br = o.brk,
      ci = o.ci,
      jag = (p) => [
        p[0] + ro * vn3(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7, 21),
        p[1] + ro * vn3(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7, 22),
        p[2] + ro * vn3(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7, 23),
      ],
      tone = (p, a) =>
        1 + a * vn3(p[0] * 1.9, p[1] * 1.9, p[2] * 1.9, 31) + a * 0.7 * vn3(p[0] * 5, p[1] * 5, p[2] * 5, 32);
    for (let z = 0; z < L.length; z++) {
      const t = L[z],
        P = t.P,
        W = t.W,
        m = P.length,
        N = t.N,
        C = t.C;
      room(m * 90);
      for (let i = 1; i < m - 1; i++) {
        wr(P[0], N ? N[0] : t.n, C ? C[0] : t.c, 1);
        wr(P[i], N ? N[i] : t.n, C ? C[i] : t.c, 1);
        wr(P[i + 1], N ? N[i + 1] : t.n, C ? C[i + 1] : t.c, 1);
      }
      if (t.d) continue;
      const c = t.ci || ci;
      for (let i = m - 2; i > 0; i--)
        wt(W[m - 1], W[i], W[i - 1], c, o.plain ? 1 : 1 + 0.15 * vn3(W[i][0] * 1.9, W[i][1] * 1.9, W[i][2] * 1.9, 31));
      for (let i = 0; i < m; i++) HV[i] = vh(P[i], W[i]);
      for (let i = 0; i < m; i++) {
        const a = HV[i],
          b = HV[i + 1 < m ? i + 1 : 0];
        if (a !== b) edge(a, b, t, i);
      }
    }
    /* stones come apart along their joints with flat faces, only cracks through a stone are rough. Corners where a crack meets a flat
       face stay straight, so that both sides fit */
    const F = new Set();
    if (ro >= 0.02)
      for (let z = 0; z < X.k; z++) {
        if (!X.ok[z]) continue;
        const t = X.et[z],
          i = X.ei[z];
        if (!t.e || t.e[i] !== 2) {
          const k = (i + 1) % t.P.length;
          F.add(vh(t.P[i], t.W[i]));
          F.add(vh(t.P[k], t.W[k]));
        }
      }
    const mid = (A, D) => {
      const p = lerp3(A, D, 0.4);
      return len(sub(A, D)) < 0.35 || F.has(vh(A, D)) ? [p, 0] : [jag(p), 1];
    };
    for (let z = 0; z < X.k; z++) {
      if (!X.ok[z]) continue;
      const t = X.et[z],
        i = X.ei[z],
        k = (i + 1) % t.P.length,
        A = t.P[i],
        B = t.P[k],
        D = t.W[i],
        C = t.W[k],
        fl = t.e ? t.e[i] : 0;
      room(64);
      if (fl === 1) {
        const c = t.ec || (t.C ? t.C[i] : t.c);
        wt(B, A, D, c, 0.9);
        wt(B, D, C, c, 0.9);
        continue;
      }
      const s = tone(lerp3(A, D, 0.4), 0.22);
      if (fl !== 2 || ro < 0.02) {
        wt(B, A, D, br, s);
        wt(B, D, C, br, s);
        continue;
      }
      const [p, f] = mid(A, D),
        [q, g] = mid(B, C),
        r = tone(q, 0.22);
      if (f || g) {
        wt(B, A, p, br, s);
        wt(B, p, q, br, r);
        wt(q, p, D, br, s * 0.95);
        wt(q, D, C, br, r * 0.95);
      } else if (len(sub(A, B)) + len(sub(C, D)) > 0.6 && len(sub(A, D)) + len(sub(B, C)) > 0.6) {
        /* straight rim, rough middle */
        const m = jag(lerp3(lerp3(A, B, 0.5), lerp3(D, C, 0.5), 0.45));
        wt(B, A, m, br, s);
        wt(A, D, m, br, s * 0.92);
        wt(D, C, m, br, r * 0.95);
        wt(C, B, m, br, r);
      } else {
        wt(B, A, D, br, s);
        wt(B, D, C, br, r);
      }
    }
    return { p: O.p.slice(0, O.k), n: O.n.slice(0, O.k), c: O.c.slice(0, O.k) };
  };
  /* o: seed, sc scale of the axes for the cells, warp + wf unevenness of the cell borders, rough break faces, cut 0..1 share of the units
     that are cut through (the others stay whole), kind, brk + ci colours of breaks and inner side, fix(centre, lowest y) */
  const frac = (T, n, o = {}) => {
    const rnd = RNG(o.seed || 1),
      sc = o.sc || [1, 1, 1],
      wa = o.warp ?? 0.8,
      wf = o.wf ?? 0.45,
      cut = o.cut ?? 1,
      br = o.brk || [0.4, 0.38, 0.35],
      op = { rough: o.rough ?? 0.12, brk: br, ci: o.ci || T.ci || mul(br, 0.8), plain: o.plain },
      warp = (x, y, z, q) => {
        const a = x * wf,
          b = y * wf,
          c = z * wf,
          d = a * 2.7,
          e = b * 2.7,
          f = c * 2.7;
        q[0] = x * sc[0] + wa * (vn3(a, b, c, 11) + 0.5 * vn3(d, e, f, 14));
        q[1] = y * sc[1] + wa * (vn3(a, b, c, 12) + 0.5 * vn3(d, e, f, 15));
        q[2] = z * sc[2] + wa * (vn3(a, b, c, 13) + 0.5 * vn3(d, e, f, 16));
        return q;
      };
    /* units */
    const ix = new Array(T.id).fill(null),
      G = [];
    for (const t of T.L) {
      let g = ix[t.u];
      if (!g) {
        ix[t.u] = g = { L: [], x: 0, y: 0, z: 0, k: 0 };
        G.push(g);
      }
      g.L.push(t);
      for (const p of t.P) {
        g.x += p[0];
        g.y += p[1];
        g.z += p[2];
        g.k++;
      }
    }
    const U = new Float64Array(G.length * 3);
    G.forEach((g, i) => {
      g.x /= g.k;
      g.y /= g.k;
      g.z /= g.k;
      U[i * 3] = g.x * sc[0];
      U[i * 3 + 1] = g.y * sc[1];
      U[i * 3 + 2] = g.z * sc[2];
    });
    const S = sow(U, Math.max(1, Math.round(n * Lm.fine)), rnd),
      ns = S.length / 3,
      M = Array.from({ length: ns }, () => []),
      q = [0, 0, 0],
      D = new Float64Array(ns);
    const dist = (x, y, z) => {
      let b = 0,
        e = 1e18;
      for (let k = 0, j = 0; k < ns; k++, j += 3) {
        const u = S[j] - x,
          v = S[j + 1] - y,
          w = S[j + 2] - z,
          d = (D[k] = u * u + v * v + w * w);
        if (d < e) {
          e = d;
          b = k;
        }
      }
      return b;
    };
    for (let i = 0; i < G.length; i++) {
      const g = G[i];
      if (cut < 1 && hashI(i, 7, 3) >= cut) {
        warp(g.x, g.y, g.z, q);
        const b = M[dist(q[0], q[1], q[2])];
        for (const t of g.L) b.push(t);
        continue;
      }
      for (const t of g.L) {
        const m = t.P.length,
          Q = [];
        let x = 0,
          y = 0,
          z = 0;
        for (const p of t.P) {
          const r = warp(p[0], p[1], p[2], [0, 0, 0]);
          Q.push(r);
          x += r[0] / m;
          y += r[1] / m;
          z += r[2] / m;
        }
        let r = 0;
        for (const p of Q) r = Math.max(r, (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2);
        r = Math.sqrt(r);
        const b = dist(x, y, z),
          K = [b];
        for (let k = 0; k < ns; k++) {
          if (k === b) continue;
          const e = D[k] - D[b],
            l = Math.sqrt(
              (S[k * 3] - S[b * 3]) ** 2 + (S[k * 3 + 1] - S[b * 3 + 1]) ** 2 + (S[k * 3 + 2] - S[b * 3 + 2]) ** 2,
            );
          if (e <= 2 * l * r + 1e-9) K.push(k);
        }
        if (K.length === 1) {
          M[b].push(t);
          continue;
        }
        /* cut: every corner carries its distances to the seeds in question */
        const VA = t.P.map((p, i) => {
          const g = K.map(
            (k) => (Q[i][0] - S[k * 3]) ** 2 + (Q[i][1] - S[k * 3 + 1]) ** 2 + (Q[i][2] - S[k * 3 + 2]) ** 2,
          );
          return [p, t.W[i], t.N ? t.N[i] : t.n, t.C ? t.C[i] : t.c, g];
        });
        /* distances are only linear on a triangle: larger or twisted outlines, and those where three cells may meet, are cut in triangles */
        let tw = m > 4 || (m > 3 && K.length > 2);
        if (m === 4)
          for (let k = 0; k < K.length && !tw; k++)
            for (let j = 0; j < k; j++) {
              const f = (i) => VA[i][4][k] < VA[i][4][j];
              if (f(0) === f(2) && f(1) === f(3) && f(0) !== f(1)) tw = true;
            }
        const EE = t.e || new Array(m).fill(0),
          parts = tw
            ? Array.from({ length: m - 2 }, (_, i) => [
                [VA[0], VA[i + 1], VA[i + 2]],
                [i === 0 ? EE[0] : 0, EE[i + 1], i === m - 3 ? EE[m - 1] : 0],
              ])
            : [[VA, EE]];
        for (const [V, EV] of parts)
          for (let k = 0; k < K.length; k++) {
            let L = V,
              E = EV;
            for (let j = 0; j < K.length && L.length > 2; j++) {
              if (j === k) continue;
              let any = false;
              for (const a of L) if (a[4][k] > a[4][j] + 1e-9) any = true;
              if (!any) continue;
              const A = [],
                F = [];
              for (let i = 0; i < L.length; i++) {
                const a = L[i],
                  b = L[(i + 1) % L.length],
                  ga = a[4][k] - a[4][j],
                  gb = b[4][k] - b[4][j],
                  ia = ga <= 1e-9,
                  ib = gb <= 1e-9;
                const X = () => {
                  /* the same point from both sides: always interpolate the same way round */
                  const s = ga / (ga - gb);
                  return [
                    lerp3(a[0], b[0], s),
                    lerp3(a[1], b[1], s),
                    lerp3(a[2], b[2], s),
                    lerp3(a[3], b[3], s),
                    a[4].map((v, x) => v + (b[4][x] - v) * s),
                  ];
                };
                if (ia) {
                  A.push(a);
                  F.push(E[i]);
                  if (!ib) {
                    A.push(X());
                    F.push(2); /* a crack */
                  }
                } else if (ib) {
                  A.push(X());
                  F.push(E[i]);
                }
              }
              L = A;
              E = F;
            }
            if (L.length < 3) continue;
            let ar = 0;
            for (let i = 1; i < L.length - 1; i++) ar += len(cross(sub(L[i][0], L[0][0]), sub(L[i + 1][0], L[0][0])));
            if (ar < 1e-5) continue;
            M[K[k]].push({
              P: L.map((a) => a[0]),
              W: L.map((a) => a[1]),
              N: t.N ? L.map((a) => a[2]) : null,
              C: t.C ? L.map((a) => a[3]) : null,
              c: t.c,
              n: t.n,
              e: E,
              ci: t.ci,
              ec: t.ec,
              d: t.d,
            });
          }
      }
    }
    const R = [];
    for (const L of M) {
      if (!L.length) continue;
      const m = close(L, op);
      if (m.p.length < 36) continue;
      m.kind = o.kind || 'stone';
      let lo = 1e9;
      for (let i = 1; i < m.p.length; i += 3) lo = Math.min(lo, m.p[i]);
      m.fix = typeof o.fix === 'function' ? !!o.fix(m, lo) : (o.fix ?? lo < 0.06);
      if (o.name) m.name = o.name;
      R.push(m);
    }
    return R;
  };
  /* the bare outer faces, for the distance */
  const plain = (T) => {
    O.k = 0;
    for (const t of T.L) {
      room(t.P.length * 9);
      for (let i = 1; i < t.P.length - 1; i++)
        for (const k of [0, i, i + 1]) wr(t.P[k], t.N ? t.N[k] : t.n, t.C ? t.C[k] : t.c);
    }
    return { p: O.p.slice(0, O.k), n: O.n.slice(0, O.k), c: O.c.slice(0, O.k) };
  };
  Lm.Tiles = Tiles;
  Lm.frac = frac;
  /* everything cut inside f comes in k times as many pieces */
  const finer = (k, f) => {
    const a = Lm.fine;
    Lm.fine = a * k;
    try {
      return f();
    } finally {
      Lm.fine = a;
    }
  };
  /* many small meshes into one far mesh */
  const join = (L) => {
    let n = 0;
    for (const m of L) n += m.p.length;
    const r = { p: new Float32Array(n), n: new Float32Array(n), c: new Float32Array(n) };
    let o = 0;
    for (const m of L) {
      r.p.set(m.p, o);
      r.n.set(m.n, o);
      r.c.set(m.c, o);
      if (m.k) (r.k ??= new Uint8Array(n / 3).fill(255)).set(m.k, o / 3);
      o += m.p.length;
    }
    return r;
  };
  /* data files, fetched once and only when asked for */
  const FILES = { liberty: 'liberty.json' },
    WAIT = {};
  Lm.load = (k) =>
    FILES[k]
      ? (WAIT[k] ||= fetch(FILES[k])
          .then((r) => {
            if (!r.ok) throw new Error(FILES[k] + ' ' + r.status);
            return r.json();
          })
          .then((d) => (Lm.D[k] = d))
          .catch((e) => {
            WAIT[k] = null;
            throw e;
          }))
      : Promise.resolve();
  Lm.ready = () => Promise.all(Object.keys(FILES).map(Lm.load));

  /* ================= 1. Statue of Liberty ================= */
  {
    const H = 42.1; /* the feet stand this high above the lawn */
    const decode = (d) => {
      const s = atob(d.b),
        B = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) B[i] = s.charCodeAt(i);
      let nv = 0;
      for (const p of d.p) nv += p[0];
      const e = [0, 1, 2].map((k) => (d.hi[k] - d.lo[k]) / 65535);
      const rd = (n, o) => {
        const P = new Float32Array(n * 3),
          N = new Float32Array(n * 3),
          C = new Float32Array(n * 3),
          u = new Uint16Array(B.buffer.slice(o, o + n * 6)),
          q = new Int8Array(B.buffer, o + n * 6, n * 2),
          c = new Uint8Array(B.buffer, o + n * 8, n * 3);
        for (let i = 0; i < n; i++) {
          for (let k = 0; k < 3; k++) {
            P[i * 3 + k] = d.lo[k] + u[i * 3 + k] * e[k] + (k === 1 ? H : 0);
            C[i * 3 + k] = (c[i * 3 + k] / 255) ** 2;
          }
          let x = q[i * 2] / 127,
            y = q[i * 2 + 1] / 127;
          const z = 1 - Math.abs(x) - Math.abs(y);
          if (z < 0) {
            const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
            y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1);
            x = a;
          }
          const l = Math.hypot(x, y, z) || 1;
          N[i * 3] = x / l;
          N[i * 3 + 1] = y / l;
          N[i * 3 + 2] = z / l;
        }
        return [P, N, C, o + n * 11];
      };
      const [P, N, C, o1] = rd(nv, 0);
      let o = o1,
        v0 = 0;
      const pieces = [];
      const TH = 0.13,
        raw = hex('#8a4a2c'),
        inside = hex('#4a3122');
      for (const [n, t, t2, solid, nm] of d.p) {
        const big = n > 256,
          k = t * 3 + t2 * 3,
          I = big ? new Uint16Array(B.buffer.slice(o, o + k * 2)) : new Uint8Array(B.buffer, o, k);
        o += big ? k * 2 : k;
        const name = d.names[nm];
        O.k = 0;
        room((t + t2) * 9 + (solid ? 0 : t * 54));
        const gold = name === 'flame',
          ic = gold ? hex('#6a4316') : inside,
          rw = gold ? hex('#e0a94a') : raw,
          p = O.p,
          q = O.n,
          c = O.c;
        for (let i = 0; i < t * 3; i++) {
          const v = (v0 + I[i]) * 3,
            x = O.k;
          for (let e = 0; e < 3; e++) {
            p[x + e] = P[v + e];
            q[x + e] = N[v + e];
            c[x + e] = C[v + e];
          }
          O.k += 3;
        }
        if (!solid) {
          for (let i = t * 3; i < k; i += 3)
            for (let j = 2; j >= 0; j--) {
              const v = (v0 + I[i + j]) * 3,
                x = O.k,
                h = 0.8 + 0.35 * vn3(P[v] * 1.3, P[v + 1] * 1.3, P[v + 2] * 1.3, 4);
              for (let e = 0; e < 3; e++) {
                p[x + e] = P[v + e] - N[v + e] * TH;
                q[x + e] = -N[v + e];
                c[x + e] = ic[e] * h;
              }
              O.k += 3;
            }
          /* torn edge: bare metal between the two skins */
          const E = new Map(),
            V = (i) => [P[(v0 + i) * 3], P[(v0 + i) * 3 + 1], P[(v0 + i) * 3 + 2]],
            U = (i) => add(V(i), [N[(v0 + i) * 3], N[(v0 + i) * 3 + 1], N[(v0 + i) * 3 + 2]], -TH);
          for (let i = 0; i < t * 3; i += 3)
            for (let j = 0; j < 3; j++) {
              const a = I[i + j],
                b = I[i + ((j + 1) % 3)];
              if (!E.delete(b * 65536 + a)) E.set(a * 65536 + b, 0);
            }
          for (const e of E.keys()) {
            const a = (e / 65536) | 0,
              b = e % 65536,
              A = V(a),
              B = V(b),
              D = U(a),
              F = U(b);
            wt(B, A, D, rw, 1);
            wt(B, D, F, rw, 1);
          }
        }
        pieces.push({
          p: O.p.slice(0, O.k),
          n: O.n.slice(0, O.k),
          c: O.c.slice(0, O.k),
          kind: gold ? 'gold' : 'copper',
          fix: false,
          name,
        });
        v0 += n;
      }
      const [n, t] = d.far,
        [FP, FN, FC, fo] = rd(n, o),
        I = new Uint16Array(B.buffer.slice(fo, fo + t * 6)),
        f = { p: new Float32Array(t * 9), n: new Float32Array(t * 9), c: new Float32Array(t * 9) };
      for (let i = 0; i < t * 3; i++)
        for (let k = 0; k < 3; k++) {
          f.p[i * 3 + k] = FP[I[i] * 3 + k];
          f.n[i * 3 + k] = FN[I[i] * 3 + k];
          f.c[i * 3 + k] = FC[I[i] * 3 + k];
        }
      return { pieces, far: f };
    };

    /* the iron frame of the figure */
    const frame = (rib) => {
      const R = [],
        ir = hex('#5b3a2c'),
        rd = hex('#6b3324'),
        dk = hex('#3d2a22');
      /* central pylon: four legs that lean in, nine bays with crossed ties */
      const lv = [];
      for (let i = 0; i <= 9; i++) lv.push(H + (i / 9) * 28.4);
      const hw = (y) => mix(2.05, 0.75, clamp((y - H) / 28.4, 0, 1)),
        cx = -0.35,
        cz = (y) => mix(0.1, -0.7, clamp((y - H) / 28.4, 0, 1)),
        L = (y, i) => [cx + [1, 1, -1, -1][i] * hw(y), y, cz(y) + [1, -1, -1, 1][i] * hw(y)];
      for (let b = 0; b < 9; b++)
        for (let s = 0; s < 2; s++) {
          const m = new Mesh('steel'),
            y0 = lv[b],
            y1 = lv[b + 1];
          for (const i of s ? [2, 3] : [0, 1]) {
            m.bar(L(y0, i), L(y1, i), 0.34, 0.34, ir, [0, 0, 1]);
            const j = (i + 1) % 4;
            m.bar(L(y0, i), L(y1, j), 0.13, 0.13, rd);
            m.bar(L(y0, j), L(y1, i), 0.13, 0.13, rd);
            m.bar(L(y1, i), L(y1, j), 0.2, 0.24, ir);
          }
          R.push(m.end());
        }
      /* net of flat bars that carries the skin, tied back to the pylon */
      for (let k = 0; k < rib.length; k++) {
        const [y, ...Q] = rib[k],
          up = rib[k + 1],
          n = Q.length;
        for (let s = 0; s < 5; s++) {
          const m = new Mesh('steel'),
            a = (s * n) / 5,
            P = (i) => [Q[((i % n) + n) % n][0], y + H, Q[((i % n) + n) % n][1]];
          for (let i = a; i < a + n / 5; i++) m.bar(P(i), P(i + 1), 0.07, 0.16, dk);
          for (let i = a; i < a + n / 5; i += 2) {
            const p = P(i),
              q = up && [up[1 + (i % n)][0], up[0] + H, up[1 + (i % n)][1]];
            if (q) m.bar(p, q, 0.06, 0.13, dk, [p[0] - cx, 0, p[2]]);
          }
          const i = a + ((n / 10) | 0),
            p = P(i);
          let g = 0;
          for (let q = 1; q < 4; q++) if (len(sub(L(p[1], q), p)) < len(sub(L(p[1], g), p))) g = q;
          const t = L(p[1], g);
          m.bar(p, t, 0.16, 0.16, rd);
          m.bar(p, add(t, [0, 1.6, 0]), 0.1, 0.1, rd);
          R.push(m.end());
        }
      }
      /* the arm: a lattice boom from the shoulder to the torch */
      const A = [
          [1.0, 25.4, -0.6],
          [2.1, 27.2, -0.95],
          [3.15, 29.7, -2.35],
          [4.08, 32.0, -3.85],
          [4.25, 34.6, -4.63],
          [4.42, 37.0, -5.38],
          [4.74, 38.9, -6.35],
        ],
        AW = [0.55, 0.48, 0.42, 0.33, 0.27, 0.19, 0.1];
      for (let i = 0; i < A.length - 1; i++) {
        const m = new Mesh('steel'),
          a = add(A[i], [0, H, 0]),
          b = add(A[i + 1], [0, H, 0]),
          u = unit(sub(b, a)),
          r = unit(cross(u, [0, 0, 1])),
          s = cross(r, u),
          w0 = AW[i],
          w1 = AW[i + 1],
          q = (c, w, k) => add(add(c, r, [1, 1, -1, -1][k] * w), s, [1, -1, -1, 1][k] * w);
        for (let k = 0; k < 4; k++) {
          m.bar(q(a, w0, k), q(b, w1, k), 0.12, 0.12, ir);
          m.bar(q(a, w0, k), q(b, w1, (k + 1) % 4), 0.07, 0.07, rd);
          m.bar(q(b, w1, k), q(b, w1, (k + 1) % 4), 0.08, 0.08, rd);
        }
        R.push(m.end());
      }
      /* double winding stair in the pylon, platform under the crown windows, stair and museum floors in the pedestal */
      for (const k of [0, Math.PI])
        R.push(...winding(cx, cz, H + 0.3, H + 27.6, (y) => Math.min(1.05, hw(y) - 0.12), 3.9, k, [0.2, 0.2, 0.19]));
      {
        const m = new Mesh('metal'),
          c = [-0.47, H + 31.05, -1.55];
        m.lathe(
          c[0],
          c[2],
          [
            [0.01, c[1] - 0.1],
            [1.0, c[1] - 0.1],
            [1.0, c[1]],
            [0.01, c[1]],
          ],
          10,
          [0.24, 0.23, 0.21],
        );
        for (let i = 0; i < 6; i++) {
          const a = Math.PI + (i / 6) * Math.PI,
            b = a + Math.PI / 6;
          m.bar(
            [c[0] + 0.95 * Math.cos(a), c[1] + 1, c[2] + 0.95 * Math.sin(a)],
            [c[0] + 0.95 * Math.cos(b), c[1] + 1, c[2] + 0.95 * Math.sin(b)],
            0.05,
            0.05,
            dk,
            [0, 1, 0],
          ).bx(c[0] + 0.95 * Math.cos(a), c[1] + 0.5, c[2] + 0.95 * Math.sin(a), 0.05, 1, 0.05, dk);
        }
        m.bar([c[0] - 0.4, c[1] - 0.05, c[2] + 0.4], [cx - 0.5, H + 27.9, -0.9], 0.12, 0.12, ir).bar(
          [c[0] + 0.4, c[1] - 0.05, c[2] + 0.4],
          [cx + 0.5, H + 27.9, -0.9],
          0.12,
          0.12,
          ir,
        );
        R.push(named(m, 'viewing platform', false));
        R.push(...winding(0, 0, 13.6, 41, () => 1.3, 4.6, 0, [0.3, 0.29, 0.27], 'stone'));
        for (const [i, y] of [13.52, 28.7, 35.3].entries())
          for (const e of [-1, 1])
            R.push(
              i || e < 0 ? showcase(e * 2.9, y, e * 1.4, 0.2 * e, i) : bench(2.9, y, 1.2, 0),
              bench(e * 1.2, y, -e * 3.1, Math.PI / 2),
            );
      }
      /* head arches */
      for (let s = 0; s < 2; s++) {
        const m = new Mesh('steel');
        for (let j = 0; j < 3; j++) {
          const z = -2.4 + j * 1.05,
            K = [];
          for (let i = 0; i <= 6; i++) {
            const t = (i / 6) * Math.PI * 0.5;
            K.push([-0.47 + (s ? 1 : -1) * 0.95 * Math.cos(t), H + 30.6 + 2.2 * Math.sin(t), z]);
          }
          for (let i = 0; i < 6; i++) m.bar(K[i], K[i + 1], 0.09, 0.12, dk);
          m.bar([-0.47 + (s ? 1 : -1) * 0.5, H + 27.6, -0.8], K[0], 0.12, 0.12, ir);
        }
        for (const i of [2, 4]) {
          const t = (i / 6) * Math.PI * 0.5,
            x = -0.47 + (s ? 1 : -1) * 0.95 * Math.cos(t),
            y = H + 30.6 + 2.2 * Math.sin(t);
          m.bar([x, y, -2.4], [x, y, -0.3], 0.09, 0.09, dk);
        }
        R.push(m.end());
      }
      return R;
    };

    /* granite: warm grey with a pink cast, every stone a little different, dark runs below the ledges */
    const granite = (x, y, z, s, tint = 0) => {
      const a = hashI((s * 7919) | 0, (x * 13 + z * 29) | 0, (y * 11) | 0),
        b = [
          [0.405, 0.365, 0.315],
          [0.44, 0.405, 0.355],
          [0.37, 0.335, 0.295],
          [0.425, 0.365, 0.31],
        ][(a * 4) | 0],
        k = 0.86 + 0.24 * hashI((x * 17) | 0, (z * 19) | 0, s) + 0.1 * vn3(x * 0.4, y * 0.4, z * 0.4, 6) + tint,
        w = clamp(vn3(x * 1.6, y * 0.13, z * 1.6, 8) * 1.6 - 0.35, 0, 1);
      return lerp3(mul(b, k), [0.13, 0.12, 0.1], w * 0.45);
    };
    /* one side of the square tower in tiles: f maps (across, up, out) to the world */
    const SIDE = [0, 1, 2, 3].map(
      (k) => (u, y, r) => (k === 0 ? [-u, y, -r] : k === 1 ? [-r, y, u] : k === 2 ? [u, y, r] : [r, y, -u]),
    );
    const pedestal = (lite) => {
      const CORE = 4.35,
        inn = (p) => {
          const m = Math.max(Math.abs(p[0]), Math.abs(p[2]), 1e-3),
            k = CORE / m;
          return [p[0] * k, p[1], p[2] * k];
        },
        T = new Tiles(inn, [0.3, 0.29, 0.27]),
        Y = (d) => H - d;
      const st = (F, u0, u1, d0, d1, r0, r1, o = {}) => {
        /* a stone from u0 to u1 (across), depths d0 (upper) and d1 (lower), out to r0 above and r1 below */
        const s = o.sc || 1,
          A = F(u0 * (o.mi ? r1 / o.mi : 1), Y(d1), r1),
          B = F(u1 * (o.mi ? r1 / o.mi : 1), Y(d1), r1),
          C = F(u1 * (o.mi ? r0 / o.mi : 1), Y(d0), r0),
          D = F(u0 * (o.mi ? r0 / o.mi : 1), Y(d0), r0),
          c = mul(granite(A[0], A[1], A[2], o.s || 1, o.t || 0), s);
        if (lite || o.flat) T.add([A, B, C, D], c);
        else T.stone(A, B, C, D, c, { j: o.j ?? 0.045, up: o.up || 0, dk: o.dk });
      };
      /* a course round the tower, mitred at the corners */
      const course = (d0, d1, r0, r1, w, o = {}) => {
        for (const F of SIDE) {
          const a = o.a ?? -1,
            b = o.b ?? 1,
            W = (b - a) * r1,
            n = lite ? 1 : Math.max(1, Math.round(W / w)),
            E = [a];
          const off = o.off ? 0.5 : 0;
          for (let i = 1; i < n + (off ? 1 : 0); i++)
            E.push(a + ((b - a) * (i - off + 0.18 * (hashI(i, (d0 * 10) | 0, 3) - 0.5))) / n);
          E.push(b);
          for (let i = 0; i < E.length - 1; i++)
            st(F, E[i], E[i + 1], d0, d1, r0, r1, { ...o, mi: 1, s: i + ((d0 * 7) | 0) });
        }
      };
      const band = (L, w, o) => {
        for (let i = 0; i < L.length - 1; i++)
          course(L[i][0], L[i + 1][0], L[i][1], L[i + 1][1], w, { ...o, off: i % 2, flat: true });
      };
      /* top: the slab the figure stands on */
      const g = lite ? 1 : 5;
      for (let i = 0; i < g; i++)
        for (let j = 0; j < g; j++) {
          const q = (a, b) => [(a / g) * 2 * 6.08 - 6.08, H + 0.0, (b / g) * 2 * 6.08 - 6.08],
            P = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)];
          T.add(P, granite(P[0][0], H, P[0][2], i + j * 5), {
            inn: (p) => [clamp(p[0], -4.35, 4.35), H - 0.9, clamp(p[2], -4.35, 4.35)],
          });
        }
      const T2 = [];
      course(0, 0.72, 6.08, 6.08, 2.4);
      course(0.72, 1.39, 6.08, 6.08, 2.4, { off: 1 });
      band(
        [
          [1.39, 6.08],
          [1.55, 6.42],
          [1.74, 6.7],
          [2.0, 6.7],
          [2.22, 6.52],
          [2.45, 6.42],
        ],
        2.6,
        { j: 0.03 },
      );
      course(2.45, 3.05, 6.42, 6.42, 1.7);
      course(3.05, 3.66, 6.42, 6.42, 1.7, { off: 1 });
      band(
        [
          [3.66, 6.42],
          [3.82, 6.56],
          [3.98, 6.66],
          [4.2, 6.7],
        ],
        2.4,
        { j: 0.03 },
      );
      course(4.2, 4.8, 6.7, 6.7, 1.8);
      course(4.8, 5.42, 6.7, 6.7, 1.8, { off: 1 });
      course(5.42, 6.45, 6.7, 6.7, 1.8);
      /* balcony: floor, edge, cove, architrave */
      const ledge = (d, r0, r1, w, up = 1) => {
        for (const F of SIDE) {
          const n = lite ? 1 : Math.max(1, Math.round((2 * r1) / w));
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 2 - 1,
              b = ((i + 1) / n) * 2 - 1,
              A = F(a * r0, Y(d), r0),
              B = F(b * r0, Y(d), r0),
              C = F(b * r1, Y(d), r1),
              D = F(a * r1, Y(d), r1),
              c = granite(D[0], D[1], D[2], i, up ? 0.04 : -0.12);
            T.add(up ? [D, C, B, A] : [A, B, C, D], c);
          }
        }
      };
      ledge(6.45, 6.7, 8.2, 2);
      band(
        [
          [6.45, 8.2],
          [6.56, 8.22],
          [6.6, 8.08],
          [7.3, 8.08],
        ],
        2.7,
      );
      band(
        [
          [7.3, 8.08],
          [7.42, 7.82],
          [7.58, 7.5],
          [7.85, 7.2],
        ],
        2.7,
        { j: 0.02 },
      );
      band(
        [
          [7.85, 7.2],
          [7.88, 7.56],
          [8.02, 7.58],
          [8.05, 7.4],
          [8.5, 7.4],
        ],
        2.9,
        { j: 0.03 },
      );
      /* loggia: piers at the corners, four fluted square columns, deep recess */
      const U = 4.78,
        RB = 5.3;
      ledge(8.5, RB, 7.4, 2.4, 0);
      for (const F of SIDE) {
        /* recess: back wall, floor, sides */
        for (let i = 0; i < 8; i++) {
          const d0 = 8.5 + (i * 5.1) / 8,
            d1 = d0 + 5.1 / 8,
            n = lite ? 1 : 5,
            o = i % 2 ? 0.5 : 0;
          for (let j = 0; j < n + (o && !lite ? 1 : 0); j++) {
            const a = lite ? -U : Math.max(-U, -U + ((j - o) * 2 * U) / n),
              b = lite ? U : Math.min(U, -U + ((j + 1 - o) * 2 * U) / n);
            if (!lite && i >= 5 && i < 8 && a < 0.65 && b > -0.65) {
              /* a doorway in the middle */
              if (a < -0.65) st(F, a, -0.65, d0, d1, RB, RB, { s: j });
              if (b > 0.65) st(F, 0.65, b, d0, d1, RB, RB, { s: j + 9 });
              T.add(
                [
                  F(Math.max(a, -0.65), Y(d1), RB - 0.25),
                  F(Math.min(b, 0.65), Y(d1), RB - 0.25),
                  F(Math.min(b, 0.65), Y(d0), RB - 0.25),
                  F(Math.max(a, -0.65), Y(d0), RB - 0.25),
                ],
                [0.05, 0.045, 0.04],
              );
            } else st(F, a, b, d0, d1, RB, RB, { s: j + i * 3, t: -0.1 });
          }
        }
        if (!lite)
          for (const s of [-1, 1]) {
            const x = s * 0.65,
              q = [F(x, Y(13.6), RB - 0.25), F(x, Y(13.6), RB), F(x, Y(11.6875), RB), F(x, Y(11.6875), RB - 0.25)];
            T.add(s < 0 ? q : q.slice().reverse(), [0.3, 0.27, 0.23]);
          }
        T.add([F(-U, Y(13.6), 6.75), F(U, Y(13.6), 6.75), F(U, Y(13.6), RB), F(-U, Y(13.6), RB)], [0.36, 0.33, 0.29]);
        for (let i = 0; i < 8; i++) {
          const d0 = 8.5 + (i * 5.5) / 8,
            d1 = d0 + 5.5 / 8,
            e = 7.32 + 0.12 * (i / 8);
          /* side faces of the recess */
          for (const s of [-1, 1]) {
            const P = [F(s * U, Y(d1), RB), F(s * U, Y(d1), e), F(s * U, Y(d0), e), F(s * U, Y(d0), RB)];
            T.add(s < 0 ? P : P.slice().reverse(), granite(P[0][0], P[0][1], P[0][2], i, -0.06));
          }
          /* piers with rough stones */
          for (const s of [-1, 1]) {
            const a = s * U,
              b = s * e,
              m = mix(a, b, i % 2 ? 0.38 : 0.62),
              o = { up: lite ? 0 : 0.15, s: i * 5 + s + 3, j: 0.07, dk: 0.4 };
            if (s > 0) {
              st(F, a, m, d0, d1, e, e, o);
              st(F, m, b, d0, d1, e, e, { ...o, s: i + 41 });
            } else {
              st(F, b, m, d0, d1, e, e, o);
              st(F, m, a, d0, d1, e, e, { ...o, s: i + 43 });
            }
          }
        }
        /* sill between the columns */
        for (const [d0, d1, r] of [
          [12.3, 12.95, 6.98],
          [12.95, 13.6, 6.98],
          [13.6, 14.0, 7.36],
        ]) {
          const n = lite ? 1 : 5;
          for (let j = 0; j < n; j++) st(F, -U + (j * 2 * U) / n, -U + ((j + 1) * 2 * U) / n, d0, d1, r, r, { s: j });
        }
        T.add([F(-U, Y(12.3), 6.98), F(U, Y(12.3), 6.98), F(U, Y(12.3), 6.6), F(-U, Y(12.3), 6.6)], [0.42, 0.39, 0.34]);
        T.add([F(U, Y(13.6), 6.6), F(-U, Y(13.6), 6.6), F(-U, Y(12.3), 6.6), F(U, Y(12.3), 6.6)], [0.3, 0.28, 0.24]);
        T.add(
          [F(-U, Y(13.6), 7.36), F(U, Y(13.6), 7.36), F(U, Y(13.6), 6.98), F(-U, Y(13.6), 6.98)],
          [0.42, 0.39, 0.34],
        );
        /* capital band of the piers */
      }
      band(
        [
          [14.0, 7.44],
          [14.05, 7.72],
          [14.3, 7.84],
          [14.5, 7.6],
        ],
        2.6,
        { j: 0.03 },
      );
      /* lower storey: panel between rough piers */
      for (const F of SIDE)
        for (let i = 0; i < 4; i++) {
          const d0 = 14.5 + (i * 2.7) / 4,
            d1 = d0 + 2.7 / 4,
            r = 7.52 + 0.03 * i;
          for (const s of [-1, 1]) {
            const a = s * U,
              b = s * r,
              m = mix(a, b, i % 2 ? 0.4 : 0.6),
              o = { up: lite ? 0 : 0.15, s: i * 7 + s + 5, j: 0.07, dk: 0.4 };
            for (const [x, y] of s > 0
              ? [
                  [a, m],
                  [m, b],
                ]
              : [
                  [b, m],
                  [m, a],
                ])
              st(F, x, y, d0, d1, r, r, o);
          }
          const n = lite ? 1 : 5,
            o = i % 2 ? 0.5 : 0,
            in_ = i > 0 && i < 3;
          for (let j = 0; j < n + (o && !lite ? 1 : 0); j++) {
            const a = lite ? -U : Math.max(-U, -U + ((j - o) * 2 * U) / n),
              b = lite ? U : Math.min(U, -U + ((j + 1 - o) * 2 * U) / n);
            st(F, a, b, d0, d1, r - 0.06 - (in_ ? 0.1 : 0), r - 0.06 - (in_ ? 0.1 : 0), { s: j + i });
          }
        }
      band(
        [
          [17.2, 7.8],
          [17.65, 7.8],
          [18.1, 7.8],
        ],
        2.2,
      );
      band(
        [
          [18.1, 7.8],
          [18.25, 7.98],
          [18.42, 8.02],
          [18.75, 8.02],
          [18.77, 8.1],
          [19.45, 8.12],
          [19.47, 8.26],
          [20.6, 8.3],
        ],
        2.4,
      );
      /* gabled teeth */
      if (!lite)
        for (const F of SIDE)
          for (let i = 0; i < 8; i++) {
            const c = -7.2 + (i * 14.4) / 7,
              w = 0.42,
              r = 8.62,
              q = 8.28,
              Yb = Y(20.6),
              Ym = Y(19.98),
              Yt = Y(19.62),
              cl = granite(c, i, 2, i, 0.04),
              P = [F(c - w, Yb, r), F(c + w, Yb, r), F(c + w, Ym, r), F(c, Yt, r), F(c - w, Ym, r)];
            T.add(P, cl);
            const B = P.map((p, k) => F([c - w, c + w, c + w, c, c - w][k], p[1], q));
            for (const [a, b] of [
              [1, 2],
              [2, 3],
              [3, 4],
              [4, 0],
            ])
              T.add([P[b], P[a], B[a], B[b]], mul(cl, 0.9));
          }
      band(
        [
          [20.6, 8.3],
          [20.61, 8.86],
          [21.0, 8.92],
          [21.35, 8.9],
          [21.5, 8.74],
          [21.7, 8.64],
          [21.9, 8.62],
        ],
        2.6,
        { j: 0.03 },
      );
      /* frieze with ten round shields on each side */
      course(21.9, 22.75, 8.62, 8.62, 1.72);
      course(22.75, 23.6, 8.62, 8.62, 1.72, { off: 1 });
      if (!lite)
        for (const F of SIDE)
          for (let i = 0; i < 10; i++) {
            const c = -7.72 + i * 1.7156,
              m = 14,
              y = Y(22.74),
              cl = granite(c, 7, i, i, 0.1),
              ring = (r, o) => {
                const L = [];
                for (let k = 0; k < m; k++)
                  L.push(F(c + r * Math.cos((k / m) * TAU), y + r * Math.sin((k / m) * TAU), 8.62 + o));
                return L;
              },
              A = ring(0.72, 0),
              B = ring(0.7, 0.14),
              C = ring(0.4, 0.26),
              D = F(c, y, 8.62 + 0.3);
            for (let k = 0; k < m; k++) {
              const j = (k + 1) % m;
              T.add([A[k], A[j], B[j], B[k]], mul(cl, 0.62));
              T.add([B[k], B[j], C[j], C[k]], cl);
              T.add([C[k], C[j], D], mul(cl, 1.06));
            }
          }
      band(
        [
          [23.6, 8.62],
          [23.78, 8.8],
          [24.0, 9.04],
          [24.2, 9.12],
          [25.0, 9.14],
        ],
        2.6,
        { j: 0.035 },
      );
      band(
        [
          [25.0, 9.16],
          [25.6, 9.22],
          [26.2, 9.28],
          [26.8, 9.33],
          [27.45, 9.38],
          [28.6, 9.45],
        ],
        2.1,
      );
      /* doorways: pediment on two shielded pilasters */
      if (!lite)
        for (const F of SIDE) {
          const y0 = Y(28.55),
            y1 = Y(26.1),
            y2 = Y(25.5),
            y3 = Y(24.35),
            r = 9.95,
            cl = granite(3, 9, 4, 2, 0.06),
            q = (u, y, o) => F(u, y, o);
          for (const s of [-1, 1]) {
            const a = s * 1.45 - 0.58,
              b = s * 1.45 + 0.58;
            T.stone(q(a, y0, r), q(b, y0, r), q(b, y1, r), q(a, y1, r), cl, { j: 0.06 });
            T.add([q(b, y0, r), q(b, y0, 9.4), q(b, y1, 9.3), q(b, y1, r)], mul(cl, 0.85));
            T.add([q(a, y0, 9.4), q(a, y0, r), q(a, y1, r), q(a, y1, 9.3)], mul(cl, 0.85));
          }
          T.add([q(-2.1, y1, r + 0.1), q(2.1, y1, r + 0.1), q(2.1, y2, r + 0.1), q(-2.1, y2, r + 0.1)], mul(cl, 1.05));
          T.add([q(-2.15, y2, r + 0.18), q(2.15, y2, r + 0.18), q(0, y3, r + 0.18)], mul(cl, 1.08));
          T.add([q(2.15, y2, r + 0.18), q(2.15, y2, 9.2), q(0, y3, 9.1), q(0, y3, r + 0.18)], mul(cl, 0.95));
          T.add([q(-2.15, y2, 9.2), q(-2.15, y2, r + 0.18), q(0, y3, r + 0.18), q(0, y3, 9.1)], mul(cl, 0.95));
          T.add([q(-2.1, y1, 9.3), q(2.1, y1, 9.3), q(2.1, y1, r + 0.1), q(-2.1, y1, r + 0.1)], mul(cl, 0.5));
          for (const s of [-1, 1])
            T.add(
              s > 0
                ? [q(2.1, y1, r + 0.1), q(2.1, y1, 9.3), q(2.1, y2, 9.25), q(2.1, y2, r + 0.1)]
                : [q(-2.1, y1, 9.3), q(-2.1, y1, r + 0.1), q(-2.1, y2, r + 0.1), q(-2.1, y2, 9.25)],
              mul(cl, 0.8),
            );
          T.add([q(-0.87, y0, 9.5), q(0.87, y0, 9.5), q(0.87, y1, 9.38), q(-0.87, y1, 9.38)], hex('#3b2f22'));
        }
      const out = lite
        ? []
        : frac(T, 190, {
            seed: 5,
            warp: 1.1,
            wf: 0.4,
            rough: 0.28,
            sc: [1, 1.15, 1],
            brk: [0.42, 0.4, 0.37],
            cut: 0.35,
            fix: false,
            name: 'pedestal',
          });
      /* what stands free: columns, parapet */
      const cols = [];
      for (const F of SIDE) {
        for (const c of [-4.3, -1.43, 1.43, 4.3]) {
          const m = new Mesh('stone'),
            cl = granite(c * 3, 5, c, 4, 0.08),
            bx = (u0, u1, d0, d1, r0, r1, k = 1) => {
              const o = F((u0 + u1) / 2, (Y(d0) + Y(d1)) / 2, (r0 + r1) / 2),
                x = sub(F(u1, 0, 0), F((u0 + u1) / 2, 0, 0)),
                z = sub(F(0, 0, r1), F(0, 0, (r0 + r1) / 2));
              m.box(o, x, [0, (Y(d0) - Y(d1)) / 2, 0], z, mul(cl, k));
            };
          bx(c - 0.47, c + 0.47, 9.05, 13.62, 6.34, 7.28);
          bx(c - 0.62, c + 0.62, 8.5, 8.82, 6.2, 7.42, 1.05);
          bx(c - 0.55, c + 0.55, 8.82, 9.05, 6.26, 7.36, 0.95);
          if (!lite)
            for (let k = -1; k <= 1; k++) bx(c + k * 0.27 - 0.07, c + k * 0.27 + 0.07, 9.4, 12.2, 7.27, 7.285, 0.45);
          cols.push(m.end());
        }
        /* parapet of the balcony */
        const n = lite ? 1 : 5;
        for (let i = 0; i < n; i++) {
          const m = new Mesh('stone'),
            a = -8.2 + (i * 16.4) / n,
            b = -8.2 + ((i + 1) * 16.4) / n,
            cl = granite(a, 5.2, 3, i, 0.05),
            bx = (u0, u1, y0, y1, r0, r1, k = 1) => {
              const o = F((u0 + u1) / 2, (y0 + y1) / 2, (r0 + r1) / 2);
              m.box(
                o,
                sub(F(u1, 0, 0), F((u0 + u1) / 2, 0, 0)),
                [0, (y1 - y0) / 2, 0],
                sub(F(0, 0, r1), F(0, 0, (r0 + r1) / 2)),
                mul(cl, k),
                mul(cl, k * 1.08),
              );
            };
          bx(a + (i ? 0.3 : 0.45), b - (i < n - 1 ? 0.3 : 0.45), Y(6.45), Y(5.3), 7.78, 8.12);
          bx(a + (i ? 0.3 : 0.45), b - (i < n - 1 ? 0.3 : 0.45), Y(5.3), Y(5.18), 7.72, 8.18, 1.05);
          if (!lite) {
            const post = (u) => {
              bx(u - 0.3, u + 0.3, Y(6.45), Y(5.15), 7.62, 8.26);
              const A = [],
                B = [];
              for (let k = 0; k <= 6; k++) {
                const t = (k / 6) * Math.PI;
                A.push(F(u + 0.3 * Math.cos(t), Y(5.15) + 0.28 * Math.sin(t), 8.26));
                B.push(F(u + 0.3 * Math.cos(t), Y(5.15) + 0.28 * Math.sin(t), 7.62));
              }
              m.poly(A, cl);
              m.poly(B.slice().reverse(), cl);
              for (let k = 0; k < 6; k++) m.quad(A[k + 1], A[k], B[k], B[k + 1], mul(cl, 1.05));
            };
            post(i ? a : a + 0.32);
          }
          cols.push(m.end());
        }
      }
      /* floors inside */
      const fl = [];
      if (!lite)
        for (const d of [6.4, 13.4, 19.2, 26.8]) {
          for (const [x, z] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const m = new Mesh('stone'),
              e = 4.3,
              t = 1.5;
            m.bx((x * (e + 0)) / 2 + 0, Y(d) - 0.2, z * ((e + t) / 2), e, 0.4, e - t, [0.33, 0.32, 0.3]);
            m.bx(x * ((e + t) / 2), Y(d) - 0.2, (z * t) / 2, e - t, 0.4, t, [0.33, 0.32, 0.3]);
            fl.push(m.end());
          }
        }
      if (lite) return { T, cols };
      return out.concat(cols, fl);
    };

    /* terraces, star fort, island. The star is drawn from its eleven points */
    const STAR = [
      [231, 162],
      [251, 162],
      [277, 133],
      [297, 178],
      [348, 178],
      [345, 232],
      [387, 247],
      [347, 283],
      [392, 317],
      [347, 338],
      [353, 402],
      [302, 389],
      [246, 451],
      [189, 387],
      [136, 402],
      [141, 338],
      [93, 320],
      [133, 285],
      [93, 249],
      [136, 231],
      [135, 178],
      [188, 182],
      [205, 137],
    ].map(([x, y]) => [-(x - 244) * 0.33, -(y - 285) * 0.33]);
    const FT = 7.45 /* top of the fort wall */,
      RI = 84; /* the island */
    const off = (S, k) =>
      S.map((p, i) => {
        const a = S[(i + S.length - 1) % S.length],
          b = S[(i + 1) % S.length],
          u = unit([p[0] - a[0], 0, p[1] - a[1]]),
          v = unit([b[0] - p[0], 0, b[1] - p[1]]),
          n = [u[2] + v[2], -(u[0] + v[0])],
          l = Math.hypot(n[0], n[1]) || 1,
          c = Math.max(0.42, (u[2] * n[0] - u[0] * n[1]) / l);
        return [p[0] + ((n[0] / l) * k) / c, p[1] + ((n[1] / l) * k) / c];
      });
    /* which way is out? */
    const sg = (() => {
      const a = off(STAR, 1);
      let k = 0;
      for (let i = 0; i < STAR.length; i++) k += Math.hypot(...a[i]) - Math.hypot(...STAR[i]);
      return k > 0 ? 1 : -1;
    })();
    const terraces = (lite) => {
      const T = new Tiles(
          (p) => {
            const m = Math.max(Math.abs(p[0]), Math.abs(p[2]), 1e-3),
              r = p[1] > H - 30.45 ? 11.4 : 18.6,
              k = Math.min(1, r / m);
            return [p[0] * k, p[1], p[2] * k];
          },
          [0.3, 0.29, 0.27],
        ),
        Y = (d) => H - d,
        R = [];
      const ring = (d0, d1, r0, r1, w, s) => {
        for (const F of SIDE) {
          const n = lite ? 1 : Math.round((2 * r1) / w),
            o = s % 2 ? 0.5 : 0;
          for (let i = 0; i < n + (o && !lite ? 1 : 0); i++) {
            const a = lite ? -1 : Math.max(-1, -1 + ((i - o) * 2) / n),
              b = lite ? 1 : Math.min(1, -1 + ((i + 1 - o) * 2) / n),
              A = F(a * r1, Y(d1), r1),
              c = granite(A[0], A[1], A[2], i + s * 7);
            if (lite) T.add([A, F(b * r1, Y(d1), r1), F(b * r0, Y(d0), r0), F(a * r0, Y(d0), r0)], c);
            else T.stone(A, F(b * r1, Y(d1), r1), F(b * r0, Y(d0), r0), F(a * r0, Y(d0), r0), c, { j: 0.05 });
          }
        }
      };
      const flat = (d, r0, r1, w, c, up = 1) => {
        for (const F of SIDE) {
          const n = lite ? 1 : Math.round((2 * r1) / w);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 2 - 1,
              b = ((i + 1) / n) * 2 - 1;
            const P = [F(a * r1, Y(d), r1), F(b * r1, Y(d), r1), F(b * r0, Y(d), r0), F(a * r0, Y(d), r0)];
            T.add(up ? P : P.reverse(), mul(c, 0.9 + 0.2 * hashI(i, (r0 * 9) | 0, 5)), {
              inn: (p) => [p[0], p[1] - 0.6, p[2]],
            });
          }
        }
      };
      /* upper terrace */
      ring(27.4, 27.52, 12.95, 12.95, 2.8, 0);
      ring(27.52, 28.6, 12.88, 12.88, 2.6, 1);
      ring(28.6, 28.75, 13.0, 13.0, 2.6, 0);
      for (let i = 0; i < 3; i++)
        ring(28.75 + i * 0.98, 28.75 + (i + 1) * 0.98, 12.92 + i * 0.02, 12.94 + i * 0.02, 2.1, i);
      flat(27.4, 12.5, 12.95, 2.8, [0.42, 0.39, 0.34]);
      flat(28.55, 9.45, 12.5, 2.4, [0.36, 0.34, 0.31]);
      /* lower terrace */
      ring(30.5, 30.62, 20.2, 20.2, 3, 1);
      ring(30.62, 31.7, 20.12, 20.12, 2.8, 0);
      ring(31.7, 31.85, 20.26, 20.26, 2.8, 1);
      for (let i = 0; i < 3; i++)
        ring(31.85 + i * 0.95, 31.85 + (i + 1) * 0.95, 20.18 + i * 0.02, 20.2 + i * 0.02, 2.3, i);
      flat(30.5, 19.75, 20.2, 3, [0.42, 0.39, 0.34]);
      flat(31.65, 12.96, 19.75, 2.6, [0.36, 0.34, 0.31]);
      /* inner faces of the two parapets */
      for (const F of SIDE)
        for (const [d0, d1, r] of [
          [27.4, 28.55, 12.5],
          [30.5, 31.65, 19.75],
        ]) {
          const n = lite ? 1 : 6;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 2 - 1,
              b = ((i + 1) / n) * 2 - 1;
            T.add(
              [F(b * r, Y(d1), r), F(a * r, Y(d1), r), F(a * r, Y(d0), r), F(b * r, Y(d0), r)],
              granite(a * 9, d0, r, i, -0.05),
              { inn: (p) => [p[0] * (1 + 0.2 / r), p[1], p[2] * (1 + 0.2 / r)] },
            );
          }
        }
      if (lite) return T;
      R.push(
        ...frac(T, 90, {
          seed: 8,
          warp: 1.2,
          wf: 0.35,
          rough: 0.25,
          sc: [1, 1.5, 1],
          brk: [0.42, 0.4, 0.37],
          cut: 0.35,
          fix: false,
          name: 'terrace',
        }),
      );
      /* solid concrete behind: stays */
      const m = new Mesh('stone', true),
        cc = [0.31, 0.3, 0.28];
      m.bx(0, (Y(28.62) + Y(30.5)) / 2, 0, 22.6, 1.88, 22.6, cc);
      m.bx(0, (Y(31.72) - 1) / 2, 0, 37, Y(31.72) + 1, 37, cc);
      R.push(m.end());
      return R;
    };
    const fort = (lite) => {
      const inS = off(STAR, -1.7 * sg),
        ba = off(STAR, 0.45 * sg),
        cap = off(STAR, 0.14 * sg),
        n = STAR.length,
        T = new Tiles(null, [0.27, 0.25, 0.22]),
        /* rows: y, how far down the slope */ yt = FT,
        rows = lite ? [0, 1.2, yt - 0.42] : [];
      if (!lite) for (let i = 0; i <= 15; i++) rows.push(i < 3 ? i * 0.42 : 1.26 + ((i - 3) / 12) * (yt - 0.42 - 1.26));
      const at = (i, t, y) => {
        const j = (i + 1) % n,
          k = y < 1.26 ? 1 - y / 1.26 : 0,
          a = lerp3([STAR[i][0], 0, STAR[i][1]], [ba[i][0], 0, ba[i][1]], k * 0.9 + 0.12 * (1 - y / yt)),
          b = lerp3([STAR[j][0], 0, STAR[j][1]], [ba[j][0], 0, ba[j][1]], k * 0.9 + 0.12 * (1 - y / yt)),
          p = lerp3(a, b, t);
        return [p[0], y, p[2]];
      };
      const inn = (i, t, y) => {
        const j = (i + 1) % n;
        return [mix(inS[i][0], inS[j][0], t), y, mix(inS[i][1], inS[j][1], t)];
      };
      const cp = (i, t, y) => {
        const j = (i + 1) % n;
        return [mix(cap[i][0], cap[j][0], t), y, mix(cap[i][1], cap[j][1], t)];
      };
      const put = (P, W, c) => {
        const q = cross(sub(P[1], P[0]), sub(P[2], P[0])),
          o = [P[0][0] - W[0][0], 0, P[0][2] - W[0][2]];
        if (dot(q, o) < 0) {
          P.reverse();
          W.reverse();
          if (Array.isArray(c[0])) c.reverse();
        }
        T.add(P, c, { w: W });
      };
      for (let i = 0; i < n; i++) {
        const L = Math.hypot(STAR[(i + 1) % n][0] - STAR[i][0], STAR[(i + 1) % n][1] - STAR[i][1]),
          m = lite ? 1 : Math.max(2, Math.round(L / 1.55));
        for (let r = 0; r < rows.length - 1; r++) {
          const E = [0];
          if (!lite)
            for (let k = 1; k < m + (r % 2); k++)
              E.push(clamp((k - (r % 2 ? 0.5 : 0) + 0.3 * (hashI(k, r, i) - 0.5)) / m, 0.01, 0.99));
          E.push(1);
          for (let k = 0; k < E.length - 1; k++) {
            const y0 = rows[r],
              y1 = rows[r + 1],
              P = [at(i, E[k], y0), at(i, E[k + 1], y0), at(i, E[k + 1], y1), at(i, E[k], y1)],
              W = [inn(i, E[k], y0), inn(i, E[k + 1], y0), inn(i, E[k + 1], y1), inn(i, E[k], y1)],
              c = mul(
                lerp3(granite(P[0][0], P[0][1], P[0][2], k + r * 31), [0.3, 0.27, 0.22], 0.35),
                0.82 + 0.1 * (y0 / yt),
              ),
              d = mul(c, 0.72);
            put(P, W, [d, d, c, c]);
          }
        }
        /* capstones */
        const k = lite ? 1 : Math.max(2, Math.round(L / 1.9));
        for (let q = 0; q < k; q++) {
          const a = q / k,
            b = (q + 1) / k,
            y0 = yt - 0.42,
            c = granite(i * 3 + q, 7, i, q, 0.08);
          put(
            [cp(i, a, y0), cp(i, b, y0), cp(i, b, yt), cp(i, a, yt)],
            [inn(i, a, y0), inn(i, b, y0), inn(i, b, yt - 0.02), inn(i, a, yt - 0.02)],
            c,
          );
          const P = [cp(i, a, yt), cp(i, b, yt), inn(i, b, yt), inn(i, a, yt)];
          if (cross(sub(P[1], P[0]), sub(P[2], P[0]))[1] < 0) P.reverse();
          T.add(P, mul(c, 1.05), { w: P.map((p) => [p[0], yt - 0.5, p[2]]) });
        }
      }
      if (lite) return T;
      return frac(T, 120, {
        seed: 12,
        warp: 1.0,
        wf: 0.4,
        rough: 0.25,
        sc: [1, 1.2, 1],
        brk: [0.4, 0.37, 0.33],
        cut: 0.35,
        fix: false,
        name: 'fort',
      });
    };
    /* radius of the star in a direction */
    const reach = (S, a) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      let m = 1e9;
      for (let i = 0; i < S.length; i++) {
        const p = S[i],
          q = S[(i + 1) % S.length],
          dx = q[0] - p[0],
          dz = q[1] - p[1],
          d = c * dz - s * dx;
        if (Math.abs(d) < 1e-9) continue;
        const t = (p[0] * dz - p[1] * dx) / d,
          u = (p[0] * s - p[1] * c) / d;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) m = Math.min(m, t);
      }
      return m;
    };
    const grass = (x, z) => {
      const a = vn3(x * 0.09, 0, z * 0.09, 41),
        b = vn3(x * 0.45, 0, z * 0.45, 42),
        c = vn3(x * 1.7, 0, z * 1.7, 43);
      return lerp3(mul([0.075, 0.125, 0.032], 1 + 0.25 * b + 0.2 * c), [0.13, 0.14, 0.05], clamp(0.3 + a * 0.6, 0, 1));
    };
    const pave = (x, z, k = 1) =>
      mul(
        [0.33, 0.315, 0.29],
        k * (0.92 + 0.1 * vn3(x * 0.3, 0, z * 0.3, 44) + 0.1 * hashI((x * 0.9) | 0, (z * 0.9) | 0, 3)),
      );
    const island = (lite) => {
      const R = [],
        nA = lite ? 48 : 192,
        nS = lite ? 1 : 24,
        iS = off(STAR, -1.7 * sg);
      const f = (a, r, y) => [r * Math.cos(a), y, r * Math.sin(a)];
      for (let s = 0; s < nS; s++) {
        const g = new Mesh('earth', true),
          p = new Mesh('stone', true),
          w = new Mesh('stone'),
          i0 = (s * nA) / nS,
          i1 = ((s + 1) * nA) / nS;
        const up = (m, A, B, C, D, cf) => {
          for (const t of [
            [A, D, C],
            [A, C, B],
          ]) {
            const n = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))),
              k = n[1] < 0 ? [t[0], t[2], t[1]] : t;
            for (const v of k) m.v(v, n[1] < 0 ? mul(n, -1) : n, cf(v[0], v[2]));
          }
        };
        for (let i = i0; i < i1; i++) {
          const a = (i / nA) * TAU,
            b = ((i + 1) / nA) * TAU,
            sa = reach(STAR, a),
            sb = reach(STAR, b),
            ia = reach(iS, a),
            ib = reach(iS, b),
            /* inside the fort: grass between the wall and the terrace */ qa =
              20.1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
            qb = 20.1 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)));
          const lerpR = (t) => [mix(qa, ia, t), mix(qb, ib, t)],
            kk = lite ? 1 : 3;
          for (let k = 0; k < kk; k++) {
            const [a0, b0] = lerpR(k / kk),
              [a1, b1] = lerpR((k + 1) / kk);
            up(
              g,
              f(a, a0, FT - 0.08),
              f(b, b0, FT - 0.08),
              f(b, b1, FT - 0.08),
              f(a, a1, FT - 0.08),
              k === 0 && !lite ? (x, z) => pave(x, z, 0.9) : grass,
            );
          }
          /* lawn from the wall foot to the promenade, a path halfway */
          const rows = lite ? [0, 1] : [0, 0.16, 0.3, 0.42, 0.55, 0.78, 1],
            yy = (r) => (lite ? 0 : 0.25 * Math.sin(clamp((74.5 - r) / 14, 0, 1) * Math.PI) * 0);
          for (let k = 0; k < rows.length - 1; k++) {
            const r = (t, q) => mix(q - 0.3, 74.5, t),
              isP = !lite && k === 2;
            up(
              isP ? p : g,
              f(a, r(rows[k], sa), yy(0)),
              f(b, r(rows[k], sb), yy(0)),
              f(b, r(rows[k + 1], sb), yy(0)),
              f(a, r(rows[k + 1], sa), yy(0)),
              isP ? pave : grass,
            );
          }
          /* promenade */
          up(p, f(a, 74.5, 0.02), f(b, 74.5, 0.02), f(b, 79, 0.02), f(a, 79, 0.02), pave);
          up(p, f(a, 79, 0.02), f(b, 79, 0.02), f(b, RI - 0.75, 0.02), f(a, RI - 0.75, 0.02), (x, z) =>
            pave(x, z, 1.08),
          );
        }
        if (g.n) R.push(g.end());
        if (p.n) R.push(p.end());
        /* sea wall: coping, stepped stone face down below the water */
        const T = [];
        for (let i = i0; i < i1; i += lite ? 1 : 2) {
          const a = (i / nA) * TAU,
            b = ((i + (lite ? 1 : 2)) / nA) * TAU,
            c = granite(i * 2, 1, 3, i, 0.02);
          for (const [r0, y0, r1, y1, k] of lite
            ? [[RI, 0.3, RI + 1.2, -6, 0.6]]
            : [
                [RI, 0.3, RI + 0.02, -0.12, 1],
                [RI + 0.02, -0.12, RI - 0.12, -0.14, 0.6],
                [RI - 0.12, -0.14, RI + 0.1, -1.4, 0.92],
                [RI + 0.1, -1.4, RI + 0.36, -2.7, 0.75],
                [RI + 0.36, -2.7, RI + 0.62, -3.9, 0.45],
                [RI + 0.62, -3.9, RI + 1.7, -9, 0.3],
              ]) {
            const cc = mul(
              lerp3(c, [0.09, 0.1, 0.06], clamp((-y1 - 2.4) / 1.6, 0, 1) * 0.8),
              k * (0.9 + 0.2 * hashI(i, (y0 * 10) | 0, 7)),
            );
            w.quad(f(a, r0, y0), f(b, r0, y0), f(b, r1, y1), f(a, r1, y1), cc);
          }
          w.quad(f(b, RI, 0.3), f(a, RI, 0.3), f(a, RI - 0.75, 0.3), f(b, RI - 0.75, 0.3), mul(c, 1.1));
          w.quad(f(b, RI - 0.75, 0.3), f(a, RI - 0.75, 0.3), f(a, RI - 0.75, -0.6), f(b, RI - 0.75, -0.6), mul(c, 0.8));
          if (!lite) {
            w.quad(
              f(a, RI - 0.75, -0.6),
              f(b, RI - 0.75, -0.6),
              f(b, RI - 0.75, -9),
              f(a, RI - 0.75, -9),
              mul(c, 0.5),
              [-Math.cos(a), 0, -Math.sin(a)],
            );
          }
        }
        if (!lite) {
          /* ends of the segment */
          for (const [i, d] of [
            [i0, 1],
            [i1, -1],
          ]) {
            const a = (i / nA) * TAU,
              L = [
                f(a, RI - 0.75, 0.3),
                f(a, RI, 0.3),
                f(a, RI + 0.1, -1.4),
                f(a, RI + 0.62, -3.9),
                f(a, RI + 1.7, -9),
                f(a, RI - 0.75, -9),
              ];
            w.poly(d > 0 ? L : L.reverse(), [0.3, 0.29, 0.27]);
          }
        }
        w.fix = true;
        R.push(w.end());
        void T;
        if (lite) continue;
        /* railing with balusters, lamp */
        const rl = new Mesh('steel'),
          rc = hex('#2c3a36');
        for (let i = i0; i < i1; i++) {
          const a = (i / nA) * TAU,
            b = ((i + 1) / nA) * TAU,
            r = RI - 0.38;
          rl.bar(f(a, r, 1.38), f(b, r, 1.38), 0.09, 0.07, rc);
          rl.bar(f(a, r, 0.48), f(b, r, 0.48), 0.05, 0.05, rc);
          rl.bar(f(a, r, 0.28), f(a, r, 1.46), 0.09, 0.09, rc, [1, 0, 0]);
          for (let k = 1; k < 5; k++) {
            const t = mix(a, b, k / 5);
            rl.bar(f(t, r, 0.48), f(t, r, 1.38), 0.03, 0.03, rc, [1, 0, 0]);
          }
        }
        R.push(rl.end());
        const lp = new Mesh('steel'),
          a = ((s + 0.5) / nS) * TAU,
          [x, , z] = f(a, 78.4, 0);
        lp.lathe(
          x,
          z,
          [
            [0.24, 0.02],
            [0.24, 0.3],
            [0.13, 0.45],
            [0.09, 0.9],
            [0.065, 4.1],
            [0.12, 4.2],
            [0.07, 4.32],
          ],
          8,
          rc,
        );
        lp.lathe(
          x,
          z,
          [
            [0.1, 4.32],
            [0.21, 4.62],
            [0.19, 4.86],
            [0.06, 5.02],
            [0.02, 5.16],
          ],
          8,
          [0.75, 0.68, 0.5],
        );
        R.push(lp.end());
      }
      return R;
    };
    const LAMPS = [];
    for (let s = 0; s < 24; s++) {
      const a = ((s + 0.5) / 24) * TAU;
      LAMPS.push([78.4 * Math.cos(a), 4.6, 78.4 * Math.sin(a), 1, 0.78, 0.48, 0.6]);
    }
    const TREES = [];
    {
      const r = RNG(77);
      for (let i = 0; i < 400 && TREES.length < 64; i++) {
        const a = r() * TAU,
          d = 58 + r() * 14.5,
          x = d * Math.cos(a),
          z = d * Math.sin(a);
        /* the view of the front stays open */
        if (z < 0 && Math.abs(x) < 16) continue;
        const q = reach(STAR, a),
          t = (d - q) / (74.5 - q);
        if (q > d - 4.5 || (t > 0.26 && t < 0.46)) continue;
        if (TREES.some((k) => Math.hypot(k[0] - x, k[1] - z) < 6.2)) continue;
        const h = 6.5 + r() * 5.5;
        TREES.push([+x.toFixed(2), +z.toFixed(2), +h.toFixed(2), +(h * (0.32 + r() * 0.1)).toFixed(2)]);
      }
    }
    Lm.K.liberty = {
      w: 2 * RI + 4,
      d: 2 * RI + 4,
      h: H + 45.4,
      base: 'island',
      flood: true,
      trees: TREES,
      emit: [
        [4.78, H + 43.9, -6.6, 1, 0.72, 0.3, 6],
        [-0.47, H + 32.6, -3.6, 1, 0.8, 0.5, 1.6],
        [0.9, H + 32.2, -3.1, 1, 0.8, 0.5, 1.2],
        [-1.85, H + 32.2, -3.1, 1, 0.8, 0.5, 1.2],
        ...LAMPS,
      ],
      build() {
        const f = decode(Lm.D.liberty);
        const pieces = f.pieces.concat(
          frame(Lm.D.liberty.rib),
          finer(1.45, () => [...pedestal(false), ...terraces(false), ...fort(false)]),
          island(false),
        );
        /* far: the same drawings with one tile per face */
        const p = pedestal(true),
          t = new Mesh('copper'),
          gr = hex('#6f9f8c'),
          Y = (y) => H + y;
        t.lathe(
          4.78,
          -6.6,
          [
            [0.1, Y(35.9)],
            [0.58, Y(37)],
            [0.6, Y(40.3)],
            [0.85, Y(40.6)],
            [1.7, Y(41.15)],
            [1.62, Y(41.4)],
            [1.5, Y(42.5)],
            [0.72, Y(42.5)],
            [0.65, Y(42.95)],
          ],
          9,
          gr,
        );
        /* rays of the crown and its band */
        const CF = [0, 0.488, -0.873],
          CU = [0, 0.873, 0.488],
          at = (a, f, u) => {
            const x = -0.47 + Math.sin(a) * (1.76 + f),
              k = Math.cos(a) * (2.46 + f);
            return [x, Y(31.66 + CF[1] * k + CU[1] * u), -1.32 + CF[2] * k + CU[2] * u];
          };
        for (let i = -6; i < 6; i++) {
          const a = i * 0.29,
            b = a + 0.29;
          t.quad(
            at(a, 0.15, -0.1),
            at(a, 0.42, 1 - 0.09 * a * a * 2),
            at(b, 0.42, 1 - 0.09 * b * b * 2),
            at(b, 0.15, -0.1),
            gr,
          );
          t.quad(
            at(b, -0.1, -0.1),
            at(b, -0.1, 1 - 0.18 * b * b),
            at(a, -0.1, 1 - 0.18 * a * a),
            at(a, -0.1, -0.1),
            gr,
          );
          t.quad(
            at(a, 0.42, 1 - 0.18 * a * a),
            at(a, -0.1, 1 - 0.18 * a * a),
            at(b, -0.1, 1 - 0.18 * b * b),
            at(b, 0.42, 1 - 0.18 * b * b),
            gr,
          );
        }
        for (let i = -3; i < 4; i++) {
          const a = i * 0.497,
            h = 0.9 - 0.18 * a * a,
            e = at(a, 3.1, h + 0.2);
          t.tri(at(a - 0.13, 0.1, h), at(a + 0.13, 0.1, h), e, gr)
            .tri(at(a + 0.13, 0.1, h), at(a, 0.1, h - 0.4), e, gr)
            .tri(at(a, 0.1, h - 0.4), at(a - 0.13, 0.1, h), e, gr);
        }
        t.box(
          [-7.43, Y(20.1), -2.12 + 0.3],
          [-1.5, -0.88, -1.0].map((v) => v * 0.78 * 1.29),
          [1.76, -2.92, 0.15],
          [-0.05, -0.02, 0.27],
          gr,
        );
        return {
          pieces,
          far: join([f.far, t.end(), plain(p.T), ...p.cols, plain(terraces(true)), plain(fort(true)), ...island(true)]),
          trees: TREES,
        };
      },
    };
  }

  /* ================= shared building tools ================= */
  /* a wall is drawn flat: u along it, v up, d out of it. F(u, v, d) gives the place in the world, th the depth of the inner face */
  class Wall {
    constructor(T, F, th, o = {}) {
      this.T = T;
      this.F = F;
      this.th = th;
      this.o = o;
    }
    /* any convex outline [[u, v, d], ...] anticlockwise from outside */
    poly(L, col, o = {}) {
      const F = this.F,
        th = o.th ?? this.th;
      this.T.add(
        L.map((q) => F(q[0], q[1], q[2] || 0)),
        col,
        { ...o, w: (o.W || L).map((q) => F(q[0], q[1], -th)) },
      );
      return this;
    }
    rect(u0, u1, v0, v1, d, col, o) {
      return this.poly(
        [
          [u0, v0, d],
          [u1, v0, d],
          [u1, v1, d],
          [u0, v1, d],
        ],
        col,
        o,
      );
    }
    /* a rectangle in many tiles, the colour from a function of (u, v) */
    grid(u0, u1, nu, v0, v1, nv, d, cf, o) {
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a = mix(u0, u1, i / nu),
            b = mix(u0, u1, (i + 1) / nu),
            c = mix(v0, v1, j / nv),
            e = mix(v0, v1, (j + 1) / nv);
          this.poly(
            [
              [a, c, d],
              [b, c, d],
              [b, e, d],
              [a, e, d],
            ],
            [cf(a, c), cf(b, c), cf(b, e), cf(a, e)],
            o,
          );
        }
      return this;
    }
    /* faces that stand on the wall: from depth d0 to d1 along a line of the outline */
    side(a, b, d0, d1, col, o = {}) {
      const F = this.F,
        th = this.th;
      this.T.add([F(a[0], a[1], d0), F(b[0], b[1], d0), F(b[0], b[1], d1), F(a[0], a[1], d1)], col, {
        ...o,
        w: [F(a[0], a[1], -th), F(b[0], b[1], -th), F(b[0], b[1], -th), F(a[0], a[1], -th)],
      });
      return this;
    }
    /* recess with a back wall: sides from the surface at d down to dd */
    recess(u0, u1, v0, v1, d, dd, colS, colB, o) {
      this.side([u0, v0], [u1, v0], d, dd, mul(colS, 1.05), o)
        .side([u1, v0], [u1, v1], d, dd, colS, o)
        .side([u1, v1], [u0, v1], d, dd, mul(colS, 0.6), o)
        .side([u0, v1], [u0, v0], d, dd, colS, o);
      if (colB) this.rect(u0, u1, v0, v1, dd, colB, o);
      return this;
    }
    /* raised or sunk moulding along u: profile [[v, d], ...] from below upwards */
    mould(u0, u1, L, col, n = 1, o = {}) {
      for (let k = 0; k < L.length - 1; k++) {
        const [a, d] = L[k],
          [b, e] = L[k + 1],
          c = Array.isArray(col[0]) ? col[k] : mul(col, e < d ? 1.08 : e > d + 0.01 ? 0.72 : 1);
        for (let i = 0; i < n; i++) {
          const x = mix(u0, u1, i / n),
            y = mix(u0, u1, (i + 1) / n);
          this.poly(
            [
              [x, a, d],
              [y, a, d],
              [y, b, e],
              [x, b, e],
            ],
            c,
            o,
          );
        }
      }
      return this;
    }
  }
  Lm.Wall = Wall;
  /* the four walls of a rectangular house, half sizes a (x) and b (z): u runs along each side, 0 in the middle. Corners are mitred */
  const four = (a, b, x0 = 0, z0 = 0) => [
    { l: a, F: (u, v, d) => [x0 - u * ((a + d) / a), v, z0 - b - d] },
    { l: b, F: (u, v, d) => [x0 - a - d, v, z0 + u * ((b + d) / b)] },
    { l: a, F: (u, v, d) => [x0 + u * ((a + d) / a), v, z0 + b + d] },
    { l: b, F: (u, v, d) => [x0 + a + d, v, z0 - u * ((b + d) / b)] },
  ];
  /* closed solid between two outlines of the same length */
  const loft = (m, A, B, col, capA = true, capB = true) => {
    const n = A.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.quad(A[i], A[j], B[j], B[i], col);
    }
    if (capA) m.poly(A.slice().reverse(), col);
    if (capB) m.poly(B, col);
    return m;
  };

  /* roofs of curved tiles in colours of their own. TI pans, TL covers, WH boards and gable, WD pendant, GO gold, PI2 width of a row */
  const roofKit = ({ TI, TL, WH, WD, GO, PI2 }) => {
    /* curved tile roof round a rectangle: upper line half sizes a, b at height y1, eaves e further out and h lower */
    const LIFT = 1.05;
    const roofAt = (a, b, e, h, y1, x0, z0, lf = LIFT) =>
      four(a, b, x0, z0).map((w, k) => {
        const l = k % 2 ? b : a;
        return {
          l,
          /* u in metres along the eaves, s 0 top .. 1 eaves, t height above the skin */
          R: (u, s, t) => {
            const q = l + e - Math.abs(u),
              g = 1.42 * s - 0.42 * s * s,
              up = lf * s * s * Math.exp(-Math.pow(Math.max(q, 0) / 3.1, 1.35)),
              r = e * s,
              y = y1 - h * g + up + t,
              F = [
                [-1, 0, 0, -1],
                [0, 1, -1, 0],
                [1, 0, 0, 1],
                [0, -1, 1, 0],
              ][k],
              o = (k % 2 ? a : b) + r;
            return [x0 + F[0] * u + F[2] * o, y, z0 + F[1] * u + F[3] * o];
          },
          e,
        };
      });
    /* one row: a flat pan and a round cover, on a strip a..b between two lines. at(x, j, t): point across x (0..1), at line j, height t */
    const HI = 0.17,
      BA = [0, 0.42, 0.71, 1];
    const row = (T, at, n, th, k, o) => {
      const u = T.id++;
      for (let j = 0; j < n; j++) {
        const g = k * (0.93 + 0.14 * hashI(u, j, 9)),
          E = [at(0, j, -th), at(1, j, -th), at(1, j + 1, -th), at(0, j + 1, -th)];
        if (len(sub(E[0], E[3])) < 1e-3 && len(sub(E[1], E[2])) < 1e-3) continue;
        const x = unit(sub(E[2], E[3]).map((v, i) => v + E[1][i] - E[0][i])),
          d = unit(sub(add(E[3], E[2]), add(E[0], E[1]))),
          n0 = unit(cross(d, x)),
          up = n0[1] < 0 ? mul(n0, -1) : n0,
          nl = unit(add(mul(up, 0.45), x, -0.9)),
          nr = unit(add(mul(up, 0.45), x, 0.9)),
          eg = j === n - 1 ? [1, 0, 0, 0] : null;
        /* pan */
        T.add([at(0, j + 1, 0), at(BA[1], j + 1, 0), at(BA[1], j, 0), at(0, j, 0)], mul(TI, 0.55 * g), {
          u,
          n: up,
          e: eg,
          ec: o.ec,
          ci: o.ci,
          w: [E[3], E[2], E[1], E[0]],
        });
        /* cover, left and right half, shaded as a tube */
        T.add([at(BA[1], j + 1, 0), at(BA[2], j + 1, HI), at(BA[2], j, HI), at(BA[1], j, 0)], mul(TL, 0.8 * g), {
          u,
          n: up,
          N: [nl, up, up, nl],
          e: eg,
          ec: o.ec,
          ci: o.ci,
          w: [E[2], E[2], E[1], E[1]],
        });
        T.add([at(BA[2], j + 1, HI), at(1, j + 1, 0), at(1, j, 0), at(BA[2], j, HI)], mul(TL, 0.8 * g), {
          u,
          n: up,
          N: [up, nr, nr, up],
          e: eg,
          ec: o.ec,
          ci: o.ci,
          w: [E[2], E[2], E[1], E[1]],
        });
      }
      if (o.cap) {
        /* round end tile */
        const c = at(0.71, n, 0),
          x = sub(at(1, n, 0), at(0.42, n, 0)),
          w = mul(x, 0.3 / (len(x) || 1) / 2 + 0.0),
          d = o.cap,
          L = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.5;
          L.push([
            c[0] + w[0] * Math.cos(a) * 1.1 + d[0] * 0.02,
            c[1] + 0.01 + 0.17 * Math.sin(a) + w[1] * Math.cos(a),
            c[2] + w[2] * Math.cos(a) * 1.1 + d[2] * 0.02,
          ]);
        }
        T.add(L, mul(TL, 1.5), { u, n: d, d: 1 });
      }
      return u;
    };
    /* tile rows on a slope with hips. s: { l, e, R(u, s, t) } */
    const rows = (T, s, n, lite, seed) => {
      const L = s.l + s.e,
        th = 0.42,
        s0 = (u) => clamp((Math.abs(u) - s.l) / s.e, 0, 1),
        dn = unit([s.R(0, 1, 0)[0] - s.R(0, 0, 0)[0], 0, s.R(0, 1, 0)[2] - s.R(0, 0, 0)[2]]);
      if (lite) {
        const U = [-1, -0.72, 0.72, 1];
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 3; i++) {
            const q = (k, x) => s.R(x * (s.l + s.e * (k / 2)), k / 2, 0.1);
            T.add([q(j + 1, U[i]), q(j + 1, U[i + 1]), q(j, U[i + 1]), q(j, U[i])], mul(TL, 0.62), { inn: (p) => p });
          }
        for (let i = 0; i < 3; i++)
          T.add(
            [s.R(U[i] * L, 1, -0.45), s.R(U[i + 1] * L, 1, -0.45), s.R(U[i + 1] * L, 1, 0.1), s.R(U[i] * L, 1, 0.1)],
            mul(WH, 0.7),
            { inn: (p) => p },
          );
        return;
      }
      const m = Math.max(1, Math.round((2 * L) / PI2)),
        w = (2 * L) / m,
        ec = mul(WH, 0.8),
        ci = mul(WH, 0.62),
        ti = 1 - Math.min(0.85, 1.9 / s.e);
      for (let i = 0; i < m; i++) {
        const a = -L + i * w,
          at = (x, j, t) => s.R(a + w * x, Math.max(s0(a + w * x), j / n), t);
        const u = row(T, at, n, th, 0.88 + 0.24 * hashI(i, seed, 3), { cap: dn, ec, ci });
        /* a white rafter below every row, and a piece of the eaves board */
        const x = a + w / 2,
          g = Math.max(ti, s0(x) + 0.06);
        if (g < 0.9) {
          const q = (x0, k, t) => s.R(x0, k, t);
          T.block(
            [q(x - 0.1, 0.97, -0.4), q(x + 0.1, 0.97, -0.4), q(x + 0.1, g, -0.4), q(x - 0.1, g, -0.4)],
            [q(x - 0.1, 0.97, -0.64), q(x + 0.1, 0.97, -0.64), q(x + 0.1, g, -0.64), q(x - 0.1, g, -0.64)],
            mul(WH, 0.62),
            { u },
          );
        }
      }
    };
    /* the ridge down a hip or along a gable: stacked tiles, a face at the end */
    const ridge = (L, w, h, o = {}) => {
      const M = [],
        n = o.cut || 1,
        k = L.length - 1;
      for (let q = 0; q < n; q++) {
        const m = new Mesh('tile'),
          a = (q * k) / n,
          b = ((q + 1) * k) / n,
          at = (t) =>
            lerp3(
              L[Math.min(k - 1, Math.floor(t))],
              L[Math.min(k, Math.floor(t) + 1)],
              t - Math.min(k - 1, Math.floor(t)),
            ),
          N = Math.max(1, Math.round(b - a)),
          ring = (t) => {
            const p = at(t),
              d = unit(sub(at(Math.min(k, t + 0.5)), at(Math.max(0, t - 0.5)))),
              r = unit(cross([0, 1, 0], d)),
              z = (x, y) => [p[0] + r[0] * x, p[1] + y, p[2] + r[2] * x];
            return [
              z(-w, -0.35),
              z(w, -0.35),
              z(w, h * 0.62),
              z(w * 1.25, h * 0.62),
              z(w * 1.25, h * 0.72),
              z(w * 0.62, h * 0.8),
              z(w * 0.3, h),
              z(-w * 0.3, h),
              z(-w * 0.62, h * 0.8),
              z(-w * 1.25, h * 0.72),
              z(-w * 1.25, h * 0.62),
              z(-w, h * 0.62),
            ];
          };
        for (let i = 0; i < N; i++) {
          const A = ring(a + ((b - a) * i) / N),
            B = ring(a + ((b - a) * (i + 1)) / N);
          for (let j = 0; j < A.length; j++) {
            const e = (j + 1) % A.length;
            m.quad(A[j], A[e], B[e], B[j], j === 1 || j === 11 ? mul(WH, 0.5) : j >= 5 && j <= 7 ? TL : TI);
          }
        }
        m.poly(ring(a).reverse(), TI).poly(ring(b), TI);
        if (q === 0 && o.face) face(m, at(0), unit(sub(at(0), at(0.4))), o.face);
        if (q === n - 1 && o.face2) face(m, at(k), unit(sub(at(k), at(k - 0.4))), o.face2);
        M.push(m.end());
      }
      return M;
    };
    /* end tile: a shield with horns */
    const face = (m, p, d, r) => {
      d = unit([d[0], 0, d[2]]);
      const s = [-d[2], 0, d[0]],
        L = [
          [-0.75, -0.55],
          [0.75, -0.55],
          [0.95, 0.1],
          [0.75, 0.75],
          [0.35, 1.0],
          [0, 1.45],
          [-0.35, 1.0],
          [-0.75, 0.75],
          [-0.95, 0.1],
        ],
        q = (x, y, z) => [p[0] + (s[0] * x + d[0] * z) * r, p[1] + (y + 0.35) * r, p[2] + (s[2] * x + d[2] * z) * r],
        A = L.map(([x, y]) => q(x, y, 0.32)),
        B = L.map(([x, y]) => q(x, y, -0.1)),
        c = q(0, 0.2, 0.44);
      for (let i = 0; i < L.length; i++) {
        const j = (i + 1) % L.length;
        m.tri(A[j], A[i], c, mul(TL, 0.9));
        m.quad(A[i], A[j], B[j], B[i], TI);
      }
      m.poly(B, TI);
    };
    /* gable that sits on a slope: front plane at distance f from the axis, spine from there back to g. ax: (across, up, along) -> world */
    const gable = (ax, hw, h, f, g, y0, o = {}) => {
      const R = [],
        T = new Tiles(null, mul(WH, 0.75)),
        curve = (s) => {
          /* s 0 ridge .. 1 foot: hollow like the big roofs, or an arched brow */
          if (o.kara)
            return [
              s,
              1 -
                (s < 0.5
                  ? 0.62 * Math.sin(s * Math.PI) ** 1.4 * 0.8
                  : 0.5 + 0.5 * (1 - (1 - (s - 0.5) * 2) ** 2) * 0.72 + 0.0),
            ];
          return [s, 1 - (1.36 * s - 0.36 * s * s)];
        };
      const N = o.kara ? 7 : 5,
        le = f - g,
        n = o.lite ? 1 : Math.max(2, Math.round(le / PI2));
      for (const sd of [-1, 1]) {
        const at = (s, z, t) => {
          const [x, y] = curve(s);
          return ax(sd * x * hw, y0 + y * h + t + (o.kara ? 0 : 0.3 * s ** 3), z);
        };
        if (o.lite)
          for (let j = 0; j < N; j++) {
            const P = [at((j + 1) / N, g, 0.08), at((j + 1) / N, f, 0.08), at(j / N, f, 0.08), at(j / N, g, 0.08)];
            T.add(sd > 0 ? P.reverse() : P, mul(TL, 0.62), { inn: (p) => p });
          }
        else
          for (let i = 0; i < n; i++)
            /* rows run from the ridge to the foot; left and right swap on the other side */
            row(
              T,
              (x, j, t) => at(j / N, g + (le * (i + (sd > 0 ? 1 - x : x))) / n, t),
              N,
              0.3,
              0.9 + 0.2 * hashI(i, sd + 1, 5),
              { ec: mul(TI, 0.8), ci: mul(WH, 0.6) },
            );
      }
      if (o.lite) R.T = T;
      else
        R.push(
          ...frac(T, Math.max(2, Math.round((le * hw) / 6.5)), {
            seed: (y0 * 7 + f * 3) | 0,
            warp: 0.5,
            rough: 0,
            cut: 0,
            kind: 'tile',
            brk: [0.12, 0.105, 0.09],
            fix: false,
            name: 'gable roof',
          }),
        );
      /* white front with barge boards and a pendant */
      const zf = f - (o.kara ? 0.55 : 0.7),
        L = [],
        FT_ = new Tiles(null, mul(WH, 0.6)),
        yb = y0 - (o.down ?? 1.2);
      for (let j = -N; j <= N; j++) {
        const [x, y] = curve(Math.abs(j) / N);
        L.push([Math.sign(j) * x * hw * 0.97, y * h - 0.12]);
      }
      for (let i = 0; i < L.length - 1; i++) {
        const A = L[i],
          B = L[i + 1],
          q = (p, y, z) => ax(p[0], y, z),
          c = mul(WH, 0.78),
          m = (p) => mix(yb, y0 + p[1], 0.45),
          e0 = i === 0 ? 1 : 0,
          e1 = i === L.length - 2 ? 1 : 0;
        if (o.lite)
          FT_.add([q(A, yb, zf), q(B, yb, zf), q(B, y0 + B[1], zf), q(A, y0 + A[1], zf)], c, { inn: (p) => p });
        else
          for (const [a0, a1, b0, b1, lo, hi] of [
            [yb, m(A), yb, m(B), 1, 0],
            [m(A), y0 + A[1], m(B), y0 + B[1], 0, 1],
          ])
            FT_.add([q(A, a0, zf), q(B, b0, zf), q(B, b1, zf), q(A, a1, zf)], c, {
              w: [q(A, a0, zf - 0.4), q(B, b0, zf - 0.4), q(B, b1, zf - 0.4), q(A, a1, zf - 0.4)],
              e: [lo, e1, hi, e0],
            });
      }
      if (o.lite) {
        R.push(plain(FT_));
        return R;
      }
      R.push(
        ...frac(FT_, Math.max(1, Math.round((hw * h) / 10)), {
          seed: (y0 * 5 + hw * 11) | 0,
          warp: 0.6,
          rough: 0.09,
          cut: 1,
          brk: [0.42, 0.34, 0.24],
          fix: false,
          name: 'gable wall',
        }),
      );
      let wb;
      for (const sd of [-1, 1]) {
        wb = new Mesh('wood');
        const M = [];
        for (let j = 0; j <= N; j++) {
          const [x, y] = curve(j / N);
          M.push([sd * x * hw * 1.0, y * h - 0.02 + (o.kara ? 0 : 0.3 * (j / N) ** 3)]);
        }
        for (let j = 0; j < N; j++) {
          /* two boards one behind the other, a dark edge below */
          for (const [z, d, w, c] of [
            [f - 0.12, 0.14, 0.62, WH],
            [f - 0.3, 0.16, 0.86, mul(WH, 0.8)],
          ]) {
            const p = [ax(M[j][0], y0 + M[j][1], z), ax(M[j + 1][0], y0 + M[j + 1][1], z)],
              lo = p.map((v) => [v[0], v[1] - w, v[2]]),
              bk = [ax(M[j][0], y0 + M[j][1], z - d), ax(M[j + 1][0], y0 + M[j + 1][1], z - d)],
              bl = bk.map((v) => [v[0], v[1] - w, v[2]]),
              Q = (a, b, c_, d_, k) => (sd > 0 ? wb.quad(a, b, c_, d_, k) : wb.quad(d_, c_, b, a, k));
            Q(lo[0], lo[1], p[1], p[0], c);
            Q(bl[1], bl[0], bk[0], bk[1], c);
            Q(bl[0], bl[1], lo[1], lo[0], mul(TI, 0.8));
            Q(p[0], p[1], bk[1], bk[0], c);
            if (j === 0) Q(bl[0], lo[0], p[0], bk[0], c);
            if (j === N - 1) Q(lo[1], bl[1], bk[1], p[1], c);
          }
        }
        if (sd < 0) R.push(Object.assign(wb.end(), { name: 'gable boards' }));
      }
      /* pendant and studs */
      const ps = o.kara ? 0.55 : Math.min(0.85, h * 0.16),
        G = [
          [0, 0.5],
          [0.55, 0.25],
          [0.95, -0.35],
          [0.6, -0.75],
          [0.35, -1.15],
          [0, -1.9],
          [-0.35, -1.15],
          [-0.6, -0.75],
          [-0.95, -0.35],
          [-0.55, 0.25],
        ],
        yg = y0 + h - 0.75,
        P1 = G.map(([x, y]) => ax(x * ps, yg + y * ps, f + 0.12)),
        P0 = G.map(([x, y]) => ax(x * ps, yg + y * ps, f - 0.12)),
        cc = ax(0, yg - 0.4 * ps, f + 0.26);
      for (let i = 0; i < G.length; i++) {
        const j = (i + 1) % G.length;
        wb.tri(P1[j], P1[i], cc, i % 2 ? GO : mul(GO, 0.7)).quad(P1[i], P1[j], P0[j], P0[i], mul(WH, 0.5));
      }
      wb.poly(P0, WD);
      R.push(Object.assign(wb.end(), { name: 'gable boards' }));
      const top = [];
      for (let i = 0; i <= 4; i++) top.push(ax(0, y0 + h + 0.02, mix(f + 0.15, g, i / 4)));
      R.push(
        ...ridge(top, 0.2, o.kara ? 0.4 : 0.55, { face: o.kara ? 0.42 : 0.55, cut: le > 6 ? 2 : 1 }).map((q) =>
          Object.assign(q, { name: 'ridge' }),
        ),
      );
      return R;
    };
    return { roofAt, rows, ridge, gable };
  };

  /* d: a mesh of things that only stand on m and go with it */
  const named = (m, name, fix, d) => {
    const r = Object.assign(m.end(), { name });
    if (d && d.P.n) {
      const e = d.end(),
        cat = (a, b) => {
          const q = new a.constructor(a.length + b.length);
          q.set(a);
          q.set(b, a.length);
          return q;
        };
      r.deco = r.p.length / 3;
      for (const k of ['p', 'n', 'c', 'k']) r[k] = cat(r[k], e[k]);
    }
    if (fix !== undefined) r.fix = fix;
    return r;
  };
  /* where dummies are while all is well: x, y (of the floor), z, a (which way they look, from x towards z), what they do:
     0 sits, 1 stands and looks, 2 walks to and fro along a (so many metres), 3 sits and types, 4 stands and talks, 5 sits at a table */
  let PP = [];
  const who = (x, y, z, a, px, pz, da, k, l = 0) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    PP.push([x + c * px - s * pz, y, z + s * px + c * pz, a + da, k, l]);
  };
  /* run f and keep the places it names */
  const peopled = (k, f) => {
    PP = [];
    const r = f();
    Lm.K[k].people = PP;
    PP = [];
    return r;
  };
  /*<inside>*/

  /* ================= what stands inside: small pieces of their own that fly out ================= */
  const WDC = [0.34, 0.2, 0.1],
    GRY = [0.3, 0.31, 0.33];
  /* parts: [x, y, z, width, height, depth, colour] in the frame of a thing that stands at x, y, z and looks along a (from x towards z) */
  const thing = (kind, name, x, y, z, a, parts, into) => {
    const m = into || new Mesh(kind),
      c = Math.cos(a),
      s = Math.sin(a);
    for (const [px, py, pz, w, h, d, col] of parts)
      m.box(
        [x + c * px - s * pz, y + py, z + s * px + c * pz],
        [(c * w) / 2, 0, (s * w) / 2],
        [0, h / 2, 0],
        [(-s * d) / 2, 0, (c * d) / 2],
        col,
      );
    return into || named(m, name, false);
  };
  const desks = (x, y, z, a, q) => {
    const P = [],
      w = q % 2 ? [0.55, 0.54, 0.5] : [0.42, 0.27, 0.14];
    for (const s of [-1, 1]) {
      P.push(
        [0, 0.72, s * 1.3, 1.5, 0.06, 2.3, w],
        [0, 0.35, s * 2.4, 1.3, 0.7, 0.06, w],
        [0, 0.35, s * 0.2, 1.3, 0.7, 0.06, w],
      );
      P.push(
        [-0.35, 1.02, s * 1.3, 0.05, 0.42, 0.75, [0.02, 0.025, 0.03]],
        [1.1, 0.45, s * 1.3, 0.5, 0.1, 0.5, GRY],
        [1.35, 0.78, s * 1.3, 0.08, 0.6, 0.5, GRY],
        [1.1, 0.2, s * 1.3, 0.12, 0.4, 0.12, GRY],
      );
    }
    for (const s of [-1, 1]) who(x, y, z, a, 1.08, s * 1.3, Math.PI, 3);
    return thing('wood', 'desks', x, y, z, a, P);
  };
  /* two rows of four places back to back, low screens between them */
  const island = (x, y, z, a, q, into, full = 0.72) => {
    const P = [[0, 0.95, 0, 0.05, 0.5, 6.2, q % 3 ? [0.2, 0.32, 0.36] : [0.5, 0.33, 0.16]]],
      w = q % 2 ? [0.62, 0.61, 0.57] : [0.46, 0.31, 0.17];
    for (const e of [-1, 1]) {
      P.push([e * 0.42, 0.72, 0, 0.8, 0.05, 6.2, w]);
      for (const v of [-3.05, 3.05]) P.push([e * 0.42, 0.35, v, 0.7, 0.7, 0.05, GRY]);
      for (let i = 0; i < 4; i++) {
        const v = -2.3 + i * 1.53,
          h = hashI(q, i, e + 3),
          c = h < 0.3 ? [0.42, 0.1, 0.07] : h < 0.5 ? [0.1, 0.2, 0.3] : [0.09, 0.1, 0.12],
          o = e * (1.18 + 0.25 * h);
        P.push(
          [e * 0.2, 0.98, v, 0.05, 0.4, 0.62, h > 0.4 ? [0.07, 0.17, 0.3] : [0.02, 0.022, 0.026]],
          [o, 0.45, v, 0.48, 0.1, 0.48, c],
          [o + e * 0.24, 0.8, v, 0.07, 0.6, 0.46, c],
        );
        if (!into)
          P.push([e * 0.55, 0.755, v, 0.18, 0.02, 0.44, [0.05, 0.05, 0.055]], [o, 0.21, v, 0.09, 0.4, 0.09, GRY]);
        if (h > 0.62) P.push([e * 0.6, 0.8, v + 0.5, 0.24, 0.08, 0.3, [0.7, 0.69, 0.64]]);
        if (hashI(q, i + 9, e) < full) who(x, y, z, a, o, v, e > 0 ? Math.PI : 0, 3);
      }
    }
    return thing('wood', 'desks', x, y, z, a, P, into);
  };
  const lounge = (x, y, z, a, q) => {
    const c = q % 3 ? [0.12, 0.2, 0.24] : [0.42, 0.13, 0.08];
    who(x, y, z, a, 1.15, 0.55, Math.PI, 0);
    who(x, y, z, a, -1.15, -0.4, 0, 0);
    if (q % 2) who(x, y, z, a, 1.15, -0.65, Math.PI, 0);
    return thing('cloth', 'sofas', x, y, z, a, [
      [1.2, 0.22, 0, 0.9, 0.44, 2.4, c],
      [1.6, 0.6, 0, 0.2, 0.5, 2.4, c],
      [-1.2, 0.22, 0, 0.9, 0.44, 2.4, c],
      [-1.6, 0.6, 0, 0.2, 0.5, 2.4, c],
      [0, 0.2, 0, 0.8, 0.4, 1.3, WDC],
      [0, 0.35, 2.1, 0.5, 0.7, 0.5, [0.5, 0.48, 0.44]],
      [0, 1.15, 2.1, 0.9, 0.9, 0.9, [0.07, 0.16, 0.04]],
    ]);
  };
  const screenWall = (x, y, z, a, q) =>
    who(x, y, z, a, 1.5, 0.6, Math.PI + 0.5, 4) ||
    who(x, y, z, a, 1.35, -0.6, Math.PI / 2 + 0.3, 4) ||
    thing('wood', 'partition', x, y, z, a, [
      [0, 1.4, 0, 0.12, 2.8, 4.2, [0.62, 0.6, 0.55]],
      [0.09, 1.5, 0, 0.06, 1.3, 2.6, q % 2 ? [0.16, 0.28, 0.36] : [0.45, 0.3, 0.12]],
      [-0.45, 0.45, 0.9, 0.7, 0.9, 1.8, WDC],
      [-0.5, 0.3, -1.4, 0.5, 0.6, 0.5, [0.5, 0.48, 0.44]],
      [-0.5, 1.1, -1.4, 0.8, 1.0, 0.8, [0.08, 0.17, 0.05]],
    ]);
  /* a table with chairs round it */
  const tableSet = (x, y, z, a, cloth = [0.62, 0.6, 0.55], ch = [0.42, 0.1, 0.07]) => {
    const P = [
      [0, 0.74, 0, 1.2, 0.05, 1.2, cloth],
      [0, 0.36, 0, 0.14, 0.72, 0.14, GRY],
      [0, 0.03, 0, 0.6, 0.06, 0.6, GRY],
    ];
    for (const [u, v] of [
      [1.05, 0],
      [-1.05, 0],
      [0, 1.05],
      [0, -1.05],
    ])
      (who(x, y, z, a, u * 1.02, v * 1.02, Math.atan2(-v, -u), 5),
        P.push(
          [u, 0.23, v, 0.44, 0.46, 0.44, ch],
          [u * 1.2, 0.68, v * 1.2, u ? 0.06 : 0.44, 0.5, u ? 0.44 : 0.06, ch],
        ));
    return thing('wood', 'tables', x, y, z, a, P);
  };
  /* straight stair with open steps between two strings */
  const flight = (A, B, w, col, kind = 'wood', name = 'stair') => {
    const m = new Mesh(kind),
      n = Math.max(3, Math.round(Math.abs(B[1] - A[1]) / 0.34)),
      d = unit([B[0] - A[0], 0, B[2] - A[2]]),
      s = [-d[2], 0, d[0]],
      l = Math.hypot(B[0] - A[0], B[2] - A[2]) / n;
    for (let i = 0; i < n; i++)
      m.box(lerp3(A, B, (i + 0.5) / n), mul(d, l * 0.55), [0, 0.035, 0], mul(s, w / 2), mul(col, 0.9 + 0.2 * (i % 2)));
    for (const e of [-1, 1]) {
      m.bar(add(A, s, (e * w) / 2), add(B, s, (e * w) / 2), 0.1, 0.32, mul(col, 0.75), [0, 1, 0]);
      m.bar(
        add(add(A, s, (e * w) / 2), [0, 1, 0]),
        add(add(B, s, (e * w) / 2), [0, 1, 0]),
        0.07,
        0.07,
        mul(col, 0.6),
        [0, 1, 0],
      );
    }
    return named(m, name, false);
  };
  /* winding stair round a post, in lengths of dy. r(y): radius; k: turned by so much against the first one */
  const winding = (cx, cz, y0, y1, r, dy, k, col, kind = 'metal') => {
    const R = [],
      n = Math.round((y1 - y0) / dy),
      f = typeof cz === 'function' ? cz : () => cz;
    for (let q = 0; q < n; q++) {
      const m = new Mesh(kind),
        a = mix(y0, y1, q / n),
        b = mix(y0, y1, (q + 1) / n),
        N = Math.max(4, Math.round((b - a) / 0.3));
      for (let i = 0; i < N; i++) {
        const y = mix(a, b, (i + 0.5) / N),
          t = k + y * 1.45,
          c = [Math.cos(t), 0, Math.sin(t)],
          R0 = r(y),
          z = f(y);
        m.box(
          [cx + (c[0] * R0) / 2, y, z + (c[2] * R0) / 2],
          mul(c, R0 / 2),
          [0, 0.03, 0],
          mul([-c[2], 0, c[0]], 0.17),
          mul(col, 0.9 + 0.2 * (i % 2)),
        );
        if (i % 2 === 0)
          m.bar(
            [cx + c[0] * R0, y, z + c[2] * R0],
            [cx + c[0] * R0, y + 1, z + c[2] * R0],
            0.05,
            0.05,
            mul(col, 0.8),
            [1, 0, 0],
          );
      }
      if (!k) m.bar([cx, a, f(a)], [cx, b, f(b)], 0.2, 0.2, mul(col, 0.7), [1, 0, 0]);
      R.push(named(m, 'winding stair', false));
    }
    return R;
  };
  /* toothed wheel about the axis ax, d thick */
  const gear = (m, c, ax, r, d, n, col) => {
    const u = unit(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(ax, u),
      p = (i, k, e) =>
        add(add(add(c, u, Math.cos((i / (n * 2)) * TAU) * k), v, Math.sin((i / (n * 2)) * TAU) * k), ax, e),
      R = (i) => (i % 2 ? r : r * 0.86);
    for (let i = 0; i < n * 2; i++) {
      const j = i + 1,
        A = p(i, R(i), d / 2),
        B = p(j, R(j), d / 2),
        C = p(j, R(j), -d / 2),
        D = p(i, R(i), -d / 2);
      m.quad(D, C, B, A, col)
        .tri(add(c, ax, d / 2), A, B, mul(col, 0.9))
        .tri(add(c, ax, -d / 2), C, D, mul(col, 0.9));
    }
    return m;
  };
  /* glass case on a wooden base with something in it */
  const showcase = (x, y, z, a, q) =>
    (q % 3 ? who(x, y, z, a, q % 2 ? 1.05 : -1.05, 0.3, q % 2 ? Math.PI : 0, 1) : 0) ||
    thing('wood', 'showcase', x, y, z, a, [
      [0, 0.45, 0, 0.8, 0.9, 1.9, q % 2 ? [0.12, 0.07, 0.045] : [0.36, 0.22, 0.11]],
      [0, 0.93, 0, 0.7, 0.06, 1.8, [0.5, 0.42, 0.3]],
      [0, 1.18, -0.45, 0.24, 0.44, 0.24, q % 3 ? [0.2, 0.42, 0.36] : [0.5, 0.34, 0.1]],
      [0, 1.08, 0.4, 0.3, 0.24, 0.42, q % 2 ? [0.55, 0.5, 0.42] : [0.35, 0.1, 0.06]],
      [0, 1.72, 0, 0.8, 0.05, 1.9, [0.12, 0.07, 0.045]],
      [0.38, 1.34, 0.93, 0.04, 0.76, 0.04, [0.12, 0.07, 0.045]],
      [-0.38, 1.34, 0.93, 0.04, 0.76, 0.04, [0.12, 0.07, 0.045]],
      [0.38, 1.34, -0.93, 0.04, 0.76, 0.04, [0.12, 0.07, 0.045]],
      [-0.38, 1.34, -0.93, 0.04, 0.76, 0.04, [0.12, 0.07, 0.045]],
    ]);
  const bench = (x, y, z, a, col = WDC, l = 2.4, kind = 'wood') =>
    who(x, y, z, a, 0.02, l * 0.22, hashI(x * 9, z * 9, 2) < 0.5 ? 0 : Math.PI, 0) ||
    (hashI(x * 7, z * 9, 4) < 0.5
      ? who(x, y, z, a, 0.02, -l * 0.2, hashI(x * 9, z * 9, 2) < 0.5 ? 0 : Math.PI, 0)
      : 0) ||
    thing(kind, 'bench', x, y, z, a, [
      [0, 0.44, 0, 0.5, 0.07, l, col],
      [0, 0.2, l * 0.38, 0.4, 0.4, 0.08, mul(col, 0.6)],
      [0, 0.2, -l * 0.38, 0.4, 0.4, 0.08, mul(col, 0.6)],
    ]);
  /* folding screen: panels in a zigzag, painted on both sides */
  const byobu = (x, y, z, a, q) => {
    const m = new Mesh('cloth'),
      c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < 4; i++) {
      const t = i % 2 ? 0.45 : -0.45,
        u = (i - 1.5) * 0.86,
        d = [-s * Math.cos(t) - c * Math.sin(t), 0, c * Math.cos(t) - s * Math.sin(t)],
        o = [-s * u + x, y + 0.86, c * u + z],
        n = [d[2], 0, -d[0]];
      m.box(o, mul(d, 0.46), [0, 0.86, 0], mul(n, 0.025), [0.1, 0.05, 0.03]);
      for (const f of [-1, 1]) {
        m.box(add(o, n, f * 0.03), mul(d, 0.41), [0, 0.8, 0], mul(n, 0.008), [0.62, 0.46, 0.17]);
        m.box(
          add(add(o, n, f * 0.042), [0, -0.3 + 0.2 * hashI(i, q, 3), 0]),
          mul(d, 0.34),
          [0, 0.2 + 0.14 * hashI(i, q, 9), 0],
          mul(n, 0.006),
          hashI(i, q, 7) < 0.5 ? [0.06, 0.16, 0.1] : [0.1, 0.2, 0.3],
        );
      }
    }
    return named(m, 'screen', false);
  };
  /* chest with iron bands */
  const chest = (x, y, z, a) =>
    thing('wood', 'chest', x, y, z, a, [
      [0, 0.42, 0, 0.7, 0.8, 1.5, [0.24, 0.13, 0.06]],
      [0, 0.84, 0, 0.76, 0.08, 1.56, [0.17, 0.09, 0.045]],
      [0, 0.44, 0.5, 0.74, 0.84, 0.08, [0.05, 0.05, 0.055]],
      [0, 0.44, -0.5, 0.74, 0.84, 0.08, [0.05, 0.05, 0.055]],
    ]);
  /*</inside>*/

  /* ================= 2. Castle: a white keep on a curved stone base ================= */
  {
    const WH = [0.74, 0.72, 0.67],
      TI = [0.105, 0.112, 0.122],
      TL = [0.2, 0.205, 0.21],
      WD = [0.13, 0.082, 0.05],
      GO = hex('#d9a03a'),
      DK = [0.02, 0.018, 0.016];
    /* fan-shaped stone base: half sizes at the top a, b, at the foot a + s, b + s, height h, centre x0, z0 */
    const base = (T, a, b, s, h, x0, z0, lite, seed, w0 = 2.15) => {
      const f = (t) => Math.pow(1 - t, 1.75),
        rows = lite ? 3 : Math.round(h / 1.24),
        inn = (p) => {
          const k = clamp(p[1] / h, 0, 1),
            c = s * f(k) - 1.6;
          return [x0 + clamp(p[0] - x0, -(a + c), a + c), p[1], z0 + clamp(p[2] - z0, -(b + c), b + c)];
        };
      for (let k = 0; k < 4; k++) {
        const l = k % 2 ? b : a,
          m = k % 2 ? a : b,
          at = (u, y) => {
            const e = s * f(clamp(y / h, 0, 1)),
              x = u * (l + e),
              z = m + e;
            return k === 0
              ? [x0 - x, y, z0 - z]
              : k === 1
                ? [x0 - z, y, z0 + x]
                : k === 2
                  ? [x0 + x, y, z0 + z]
                  : [x0 + z, y, z0 - x];
          };
        /* joints of every row; the line between two rows has the joints of both, so the stones fit like a puzzle */
        const J = [],
          Y = [];
        for (let r = 0; r <= rows; r++) Y.push((r / rows) * h);
        for (let r = 0; r < rows; r++) {
          const n = lite
              ? 3
              : Math.max(3, Math.round((2 * (l + s * f(r / rows))) / (w0 * (0.85 + 0.35 * hashI(r, k, seed))))),
            E = [-1];
          for (let i = 1; i < n; i++)
            E.push(-1 + (2 * (i + (lite ? 0 : 0.55 * (hashI(i, r * 4 + k, seed) - 0.5)) + (r % 2 ? 0.22 : -0.22))) / n);
          E.push(1);
          J.push(E);
        }
        const line = [];
        for (let r = 0; r <= rows; r++) {
          const L = [...(J[r - 1] || []), ...(J[r] || [])]
            .sort((x, y) => x - y)
            .filter((v, i, A) => !i || v - A[i - 1] > 1e-6);
          line.push(
            L.map((u) => [
              u,
              r > 0 && r < rows && Math.abs(u) < 1 && !lite
                ? Y[r] + 0.3 * (hashI((u * 4096) | 0, r * 4 + k, seed + 3) - 0.5)
                : Y[r],
            ]),
          );
        }
        for (let r = 0; r < rows; r++)
          for (let i = 0; i < J[r].length - 1; i++) {
            const u0 = J[r][i],
              u1 = J[r][i + 1],
              q = (L) => L.filter((p) => p[0] >= u0 - 1e-7 && p[0] <= u1 + 1e-7),
              P = [...q(line[r]), ...q(line[r + 1]).reverse()].map((p) => at(p[0], p[1])),
              g = hashI(i, r * 4 + k, seed + 5),
              cr = Math.abs(u0) > 0.999 || Math.abs(u1) > 0.999,
              y = Y[r] / h,
              c0 =
                g < 0.3
                  ? [0.27, 0.255, 0.22]
                  : g < 0.6
                    ? [0.32, 0.3, 0.265]
                    : g < 0.85
                      ? [0.225, 0.215, 0.195]
                      : [0.3, 0.265, 0.21],
              c1 = lerp3(
                mul(c0, 0.85 + 0.3 * hashI(i, r, seed + k)),
                [0.1, 0.115, 0.055],
                clamp(0.75 - y * 2.4 + 0.5 * vn3(P[0][0] * 0.2, P[0][1] * 0.3, P[0][2] * 0.2, 7), 0, 0.6),
              );
            if (lite) T.add([at(u0, Y[r]), at(u1, Y[r]), at(u1, Y[r + 1]), at(u0, Y[r + 1])], c1, { inn });
            else T.rock(P, mul(c1, cr ? 1.12 : 1), { up: cr ? 0.07 : 0.17, j: 0.1, dk: 0.32, inn });
          }
      }
    };
    const { roofAt, rows, ridge, gable } = roofKit({ TI, TL, WH, WD, GO, PI2: 0.8 });
    /* golden fish at the end of the ridge: the head rests on it and looks inwards, the tail stands to the sky */
    const fish = (x, y, z, dir, s) => {
      const m = new Mesh('gold'),
        K = 10,
        L = [
          [-0.78, 0.36, 0.12, 0.2],
          [-0.66, 0.36, 0.26, 0.24],
          [-0.4, 0.33, 0.36, 0.3],
          [-0.08, 0.32, 0.4, 0.33],
          [0.22, 0.44, 0.4, 0.33],
          [0.4, 0.75, 0.36, 0.29],
          [0.4, 1.1, 0.29, 0.23],
          [0.27, 1.42, 0.21, 0.17],
          [0.1, 1.68, 0.14, 0.11],
          [0.02, 1.88, 0.11, 0.07],
        ],
        n = L.length - 1,
        c = L.map((q) => [x + dir * q[0] * s, y + q[1] * s, z]),
        ax = L.map((_, i) => {
          const d = unit(sub(c[Math.min(n, i + 1)], c[Math.max(0, i - 1)]));
          return [-d[1] * dir, d[0] * dir, 0]; /* towards the back */
        }),
        R = L.map((q, i) => {
          const r = [];
          for (let j = 0; j < K; j++) {
            const a = (j / K) * TAU,
              k = 1 + (i > 2 && i < n && (i + j) % 2 ? 0.1 : 0),
              u = Math.cos(a) * q[2] * s * k,
              v = Math.sin(a) * q[3] * s * k * dir;
            r.push([c[i][0] + ax[i][0] * u, c[i][1] + ax[i][1] * u, z + v]);
          }
          return r;
        });
      for (let i = 0; i < n; i++)
        for (let j = 0; j < K; j++) {
          const e = (j + 1) % K;
          m.quad(R[i][j], R[i][e], R[i + 1][e], R[i + 1][j], mul(GO, 0.75 + 0.5 * hashI(i, j, 2)));
        }
      m.poly(R[0].slice().reverse(), GO).poly(R[n], GO);
      const fin = (P, w) => {
          const N = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))),
            A = P.map((p) => add(p, N, w)),
            B = P.map((p) => add(p, N, -w));
          for (let i = 1; i < P.length - 1; i++) m.tri(A[0], A[i], A[i + 1], GO).tri(B[0], B[i + 1], B[i], GO);
          for (let i = 0; i < P.length; i++) {
            const j = (i + 1) % P.length;
            m.quad(A[j], A[i], B[i], B[j], mul(GO, 0.8));
          }
        },
        q = (u, v, w) => [x + dir * u * s, y + v * s, z + w * s];
      /* tail of five rays, side fins, jaw, brows, spines down the back */
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.42 - 0.1,
          l = 0.95 - 0.09 * i * i,
          u = 0.02 + Math.sin(a) * l,
          v = 1.8 + Math.cos(a) * l;
        fin(
          [
            q(0.02 - 0.1, 1.8, 0),
            q(mix(0.02, u, 0.6) + 0.14 * Math.cos(a), mix(1.8, v, 0.6) - 0.14 * Math.sin(a), 0.06 * i),
            q(u, v, 0.1 * i),
            q(mix(0.02, u, 0.5) - 0.13 * Math.cos(a), mix(1.8, v, 0.5) + 0.13 * Math.sin(a), 0.06 * i),
          ],
          0.035 * s,
        );
      }
      for (const e of [-1, 1]) {
        fin([q(-0.2, 0.3, e * 0.3), q(0.05, 0.2, e * 0.62), q(0.42, 0.42, e * 0.8), q(0.12, 0.5, e * 0.34)], 0.03 * s);
        fin([q(-0.62, 0.52, e * 0.14), q(-0.42, 0.82, e * 0.3), q(-0.3, 0.6, e * 0.24)], 0.04 * s);
      }
      fin([q(-0.95, 0.12, 0), q(-0.5, 0.0, 0), q(-0.45, 0.2, 0), q(-0.72, 0.24, 0)], 0.17 * s);
      fin([q(-1.02, 0.52, 0), q(-0.7, 0.3, 0), q(-0.55, 0.58, 0)], 0.13 * s);
      for (let i = 3; i < n; i++) {
        const p = add(c[i], ax[i], -L[i][2] * s * 0.85),
          d = unit(sub(c[Math.min(n, i + 1)], c[i - 1]));
        fin([add(p, d, -0.15 * s), add(add(p, ax[i], -0.28 * s), d, 0.12 * s), add(p, d, 0.15 * s)], 0.03 * s);
      }
      return Object.assign(m.end(), { name: 'fish' });
    };
    /* plaster wall of one storey with a band of barred windows. win: centres and half widths */
    const plaster = (u, v) => mul(WH, 0.96 + 0.05 * vn3(u * 0.7, v * 0.7, 3, 2) + 0.03 * vn3(u * 3, v * 0.6, 5, 2));
    const storey = (T, w, y0, y1, th, win, v0, v1, lite) => {
      const W = new Wall(T, w.F, th),
        l = w.l,
        sh = (u, v) => mul(plaster(u, v), 0.62 + 0.38 * ss(y1 + 0.1, y1 - 1.7, v)),
        U = [[-l, 0]]; /* [place, 1: a window begins here] */
      const pier = (a, b) => {
        const n = lite ? 1 : Math.max(1, Math.round((b - a) / 2.6));
        for (let i = 1; i <= n; i++) U.push([mix(a, b, i / n), 0]);
      };
      let x = -l;
      for (const [c, h] of win) {
        pier(x, c - h);
        U[U.length - 1][1] = 1;
        U.push([c + h, 0]);
        x = c + h;
      }
      pier(x, l);
      const V = lite ? [y0, v0, v1, y1] : [y0 - 0.02, y0 + 0.42, y0 + 0.5, v0, v1, y1],
        D = lite ? [0, 0, 0, 0] : [0.16, 0.14, 0, 0, 0, 0],
        band = lite ? 1 : 3;
      for (let i = 0; i < U.length - 1; i++) {
        const a = U[i][0],
          b = U[i + 1][0];
        for (let j = 0; j < V.length - 1; j++) {
          if (j !== band || !U[i][1]) {
            const c = V[j],
              d = V[j + 1],
              k = !lite && j < 2 ? (j ? 1.1 : 0.7) : 1;
            W.poly(
              [
                [a, c, D[j]],
                [b, c, D[j]],
                [b, d, D[j + 1]],
                [a, d, D[j + 1]],
              ],
              [mul(sh(a, c), k), mul(sh(b, c), k), mul(sh(b, d), k), mul(sh(a, d), k)],
            );
          } else if (lite) W.rect(a, b, v0, v1, 0, mul(WH, 0.24));
          else {
            const g = { u: T.id++ },
              n = Math.max(2, Math.round((b - a) / 0.42)),
              r = 0.34;
            W.recess(a, b, v0, v1, 0, -r, mul(WH, 0.72), DK, g);
            for (let k = 0; k < n; k++) {
              const m = mix(a, b, (k + 0.5) / n),
                e = ((b - a) / n) * 0.23,
                f = { u: g.u, d: 1 };
              W.rect(m - e, m + e, v0, v1, -0.07, mul(WH, 0.86), f);
              W.side([m - e, v1], [m - e, v0], -r, -0.07, mul(WH, 0.45), f);
              W.side([m + e, v0], [m + e, v1], -r, -0.07, mul(WH, 0.45), f);
            }
          }
        }
      }
      return W;
    };
    /* white soffit with rafters under the eaves belongs to the roof: drawn as its inner face plus separate rafter strips */
    const keep = (x0, z0, S, lite, seed, far) => {
      /* S: { base, storeys: [{a, b, y0, y1, e, h, win}], top } */
      const R = [];
      S.st.forEach((q, k) => {
        const TW = new Tiles(null, [0.45, 0.4, 0.33]),
          TR = new Tiles(null, mul(WH, 0.7));
        const ws = four(q.a, q.b, x0, z0);
        ws.forEach((w, i) => {
          const win = [],
            l = w.l,
            n = q.win ? q.win[i % 2] : 0;
          if (n) {
            const st = (2 * l - 2.6) / n;
            for (let j = 0; j < n; j++) win.push([-l + 1.3 + st * (j + 0.5), Math.min(0.95, st * 0.3)]);
          }
          storey(TW, w, q.y0, q.y1 + 0.9, 0.55, win, q.y0 + (q.wy ?? 1.6), q.y0 + (q.wy ?? 1.6) + (q.wh ?? 1.5), lite);
        });
        if (lite) far.push(plain(TW));
        else
          R.push(
            ...frac(TW, Math.round(((q.a + q.b) * 4 * (q.y1 - q.y0)) / 18), {
              seed: seed + k,
              warp: 0.9,
              wf: 0.5,
              rough: 0.09,
              cut: 1,
              kind: 'stone',
              brk: [0.42, 0.34, 0.24],
              ci: [0.5, 0.46, 0.4],
              fix: false,
              name: 'wall',
            }),
          );
        /* roof round this storey */
        if (q.e) {
          const up = S.st[k + 1] || S.gab,
            a = up.a - 0.3,
            b = up.b - 0.3,
            y1 = up.y0 + 0.25,
            ea = q.a + q.e - a,
            eb = q.b + q.e - b,
            e = Math.max(ea, eb);
          /* hips run at 45 degrees: take the inner rectangle so that both sides come out the same */
          const A = q.a + q.e - e,
            B = q.b + q.e - e,
            h = y1 - (q.y1 + 0.35);
          roofAt(A, B, e, h, y1, x0, z0).forEach((s) => {
            rows(TR, s, Math.max(2, Math.round(e / 1.9)), lite, k);
          });
          if (lite) far.push(plain(TR));
          else {
            R.push(
              ...frac(TR, Math.round((8 * (A + B + e) * e * 0.62) / 15), {
                seed: seed + 20 + k,
                warp: 0.8,
                wf: 0.6,
                rough: 0.05,
                cut: 0.0,
                kind: 'tile',
                brk: [0.33, 0.24, 0.15],
                ci: mul(WH, 0.62),
                fix: false,
                name: 'roof',
              }),
            );
            /* hip ridges */
            for (const [sx, sz] of [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ]) {
              const L = [],
                rf = roofAt(A, B, e, h, y1, x0, z0)[0];
              for (let i = 0; i <= 5; i++) {
                const s = 0.03 + (i / 5) * 0.95,
                  p = rf.R(-(A + e * s), s, 0.12);
                L.push([x0 + sx * (A + e * s), p[1] + (i === 5 ? 0.12 : 0), z0 + sz * (B + e * s)]);
              }
              R.push(
                ...ridge(L, 0.21, 0.5, { face2: 0.42, cut: e > 5 ? 2 : 1 }).map((v) =>
                  Object.assign(v, { name: 'ridge' }),
                ),
              );
            }
          }
        }
        /* floor and posts */
        if (!lite) {
          const dn = k && !S.flat && S.st[k - 1],
            run = dn ? (q.y0 - dn.y0) * 0.75 : 0,
            si = k % 2 ? 1 : -1,
            sz0 = z0 + si * 0.55 * q.b,
            xt = x0 + si * (run / 2),
            ho = dn && [Math.min(xt - si * 2, xt), Math.max(xt - si * 2, xt), sz0 - 0.8, sz0 + 0.8],
            nx = Math.max(1, Math.round(q.a / 3.6)),
            nz = Math.max(1, Math.round(q.b / 3.6)),
            ix = q.a - 0.6,
            iz = q.b - 0.6;
          for (let i = 0; i < nx; i++)
            for (let j = 0; j < nz; j++) {
              const m = new Mesh('wood'),
                w = (2 * ix) / nx,
                d = (2 * iz) / nz,
                x = x0 - ix + w * (i + 0.5),
                z = z0 - iz + d * (j + 0.5),
                c = [0.26, 0.17, 0.095];
              /* a stretch from a to b, without what lies between u and v */
              const gap = (a, b, u, v, f) => {
                if (u >= b || v <= a) return f(a, b);
                if (u > a + 0.05) f(a, u);
                if (v < b - 0.05) f(v, b);
              };
              for (let p = 0; p < 5; p++) {
                const zz = z - d / 2 + (d * (p + 0.5)) / 5,
                  hit = ho && zz + d / 10 > ho[2] && zz - d / 10 < ho[3];
                gap(x - w / 2, x + w / 2, hit ? ho[0] : 1e9, hit ? ho[1] : 1e9, (a, b) =>
                  m.bx(
                    (a + b) / 2,
                    q.y0 + 0.02,
                    zz,
                    b - a,
                    0.1,
                    d / 5 - 0.03,
                    mul(c, 0.85 + 0.3 * hashI(p, i * 7 + j, k)),
                  ),
                );
              }
              for (const t of [-0.3, 0.3]) {
                const xx = x + t * w,
                  hit = ho && xx + 0.14 > ho[0] && xx - 0.14 < ho[1];
                gap(z - d / 2, z + d / 2, hit ? ho[2] - 0.4 : 1e9, hit ? ho[3] + 0.4 : 1e9, (a, b) =>
                  m.bx(xx, q.y0 - 0.2, (a + b) / 2, 0.28, 0.34, b - a, mul(c, 0.7)),
                );
              }
              R.push(Object.assign(m.end(), { name: 'floor' }));
            }
          if (dn)
            R.push(
              flight([xt - si * run, dn.y0 + 0.07, sz0], [xt - si * 0.05, q.y0 + 0.04, sz0], 1.2, [0.27, 0.17, 0.09]),
            );
          if (!S.flat && q.a > 6) {
            const fy = q.y0 + 0.07;
            R.push(
              byobu(x0 - si * q.a * 0.55, fy, z0 - si * q.b * 0.3, si * 0.3, k),
              byobu(x0 + si * q.a * 0.6, fy, z0 + 0.1 * q.b, Math.PI / 2 + 0.2, k + 4),
            );
            R.push(
              chest(x0 + si * q.a * 0.12, fy, z0 - si * (q.b - 1.6), Math.PI / 2),
              showcase(x0 - si * q.a * 0.15, fy, z0 - si * q.b * 0.38, Math.PI / 2, k),
            );
            if (q.a > 9)
              R.push(
                tableSet(x0 + si * q.a * 0.62, fy, z0 - si * q.b * 0.5, 0.4, [0.2, 0.11, 0.05], [0.3, 0.05, 0.04]),
                bench(x0 - si * q.a * 0.7, fy, z0 + si * q.b * 0.62, 0),
                chest(x0 - si * q.a * 0.35, fy, z0 + si * (q.b - 1.6), Math.PI / 2),
              );
          }
          const y1 = q.y1 + 1.6;
          for (const sx of [-0.42, 0.42])
            for (const sz of q.a > 9 ? [-0.42, 0.42] : [0]) {
              const m = new Mesh('wood');
              m.bx(x0 + sx * q.a, (q.y0 + y1) / 2, z0 + sz * q.b, 0.5, y1 - q.y0 - 0.1, 0.5, [0.2, 0.125, 0.07]);
              R.push(Object.assign(m.end(), { name: 'post' }));
            }
        }
      });
      /* the crowning roof: hipped below, a gable with the ridge along x above */
      const g = S.gab,
        hw = g.b + 0.5,
        L = g.a + 0.5,
        ry = g.y0 + g.h;
      if (lite) {
        for (const s of [-1, 1]) {
          const G = gable((x, y, z) => [x0 + s * z, y, z0 - s * x], hw + 0.35, g.h, L, 0, g.y0 + 0.15, {
            lite: 1,
            down: 0.4,
          });
          far.push(plain(G.T), G[G.length - 1]);
        }
        const m = new Mesh();
        m.bx(x0, ry + 0.35, z0, 2 * L, 0.6, 0.45, TI);
        for (const s of [-1, 1]) m.bx(x0 + s * (L - 0.6), ry + 1.5, z0, 0.8, 2, 0.6, GO);
        far.push(m.end());
      } else {
        for (const s of [-1, 1])
          R.push(...gable((x, y, z) => [x0 + s * z, y, z0 - s * x], hw + 0.35, g.h, L, 0, g.y0 + 0.15, { down: 0.4 }));
        for (const s of [-1, 1]) R.push(fish(x0 + s * (L - 0.75), ry + 0.42, z0, s, g.fish));
      }
      return R;
    };
    /* gables that decorate the slopes: [storey, side 0..3, offset, half width, height, arched] */
    const dress = (x0, z0, S, L, lite, far) => {
      const R = [];
      for (const [k, sd, off, hw, h, kara] of L) {
        const q = S.st[k],
          out = (sd % 2 ? q.a : q.b) + q.e - (kara ? 0.35 : 0.75),
          up = S.st[k + 1] || S.gab,
          inn = (sd % 2 ? up.a : up.b) - 0.2,
          ye = q.y1 + 0.35 + (kara ? 0.35 : 0.55),
          F = [
            (x, y, z) => [x0 - off - x, y, z0 - z],
            (x, y, z) => [x0 - z, y, z0 + off + x],
            (x, y, z) => [x0 + off + x, y, z0 + z],
            (x, y, z) => [x0 + z, y, z0 - off - x],
          ][sd],
          G = gable(F, hw, h, out, inn, ye, { kara, lite });
        if (lite) far.push(plain(G.T), G[G.length - 1]);
        else R.push(...G);
      }
      return R;
    };
    const MAIN = {
      st: [
        { a: 16.2, b: 13.2, y0: 15, y1: 20.2, e: 2.5, win: [9, 7], wy: 2.2 },
        { a: 14.3, b: 11.3, y0: 23.1, y1: 27.0, e: 2.4, win: [8, 6], wy: 1.5 },
        { a: 11.7, b: 9.0, y0: 30.1, y1: 33.6, e: 2.3, win: [6, 5], wy: 1.3 },
        { a: 9.3, b: 7.0, y0: 36.5, y1: 39.9, e: 2.2, win: [5, 4], wy: 1.2 },
        { a: 7.4, b: 5.4, y0: 42.4, y1: 46.7, e: 2.6, win: [5, 3], wy: 1.5, wh: 1.7 },
      ],
      gab: { a: 5.6, b: 3.6, y0: 49.0, h: 4.9, fish: 1.75 },
    };
    const SX = -39,
      SZ = 6;
    const SIDEK = {
      st: [
        { a: 7.6, b: 6.4, y0: 9, y1: 12.9, e: 1.9, win: [4, 3], wy: 1.5 },
        { a: 6.2, b: 5.0, y0: 15.0, y1: 18.2, e: 1.8, win: [3, 3], wy: 1.2 },
        { a: 4.8, b: 3.7, y0: 20.4, y1: 23.8, e: 2.0, win: [3, 2], wy: 1.2 },
      ],
      gab: { a: 3.7, b: 2.4, y0: 25.6, h: 3.3, fish: 1.15 },
    };
    /* low white wall with loopholes and its own little roof, from p to q; stone footing */
    const curtain = (p, q, lite, far, seed) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
        d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L],
        n = [-d[1], d[0]],
        /* u along, v up, k across (outwards) */ F = (u, v, k) => [
          p[0] + d[0] * u + n[0] * k,
          v,
          p[1] + d[1] * u + n[1] * k,
        ],
        R = [],
        N = lite ? 1 : Math.max(1, Math.round(L / 5.4));
      if (lite) {
        const m = new Mesh();
        const w = (a, b, y0, y1, c) =>
          m.box(
            F(L / 2, (y0 + y1) / 2, 0),
            mul(sub(F(L, 0, 0), F(0, 0, 0)), 0.5),
            [0, (y1 - y0) / 2, 0],
            mul(sub(F(0, 0, 1), F(0, 0, 0)), a),
            c,
          );
        w(1.0, 0, 0, 1.7, [0.27, 0.25, 0.22]);
        w(0.35, 0, 1.7, 4.4, WH);
        w(0.95, 0, 4.4, 4.75, TI);
        w(0.35, 0, 4.75, 5.1, TI);
        far.push(m.end());
        return R;
      }
      for (let i = 0; i < N; i++) {
        const a = (L * i) / N,
          b = (L * (i + 1)) / N,
          c = (a + b) / 2;
        /* footing: rough stones in two rows, both faces */
        const T = new Tiles(null, [0.24, 0.23, 0.2]);
        for (const s of [1, -1])
          for (let r = 0; r < 2; r++) {
            const m = 3,
              y0 = r * 0.85,
              y1 = y0 + 0.85,
              w = (y) => 1.15 - 0.28 * (y / 1.7);
            for (let j = 0; j < m; j++) {
              const u0 = mix(a, b, j ? (j + (r ? 0.2 : -0.2)) / m : 0),
                u1 = mix(a, b, j < m - 1 ? (j + 1 + (r ? 0.2 : -0.2)) / m : 1),
                P = [F(u0, y0, s * w(y0)), F(u1, y0, s * w(y0)), F(u1, y1, s * w(y1)), F(u0, y1, s * w(y1))],
                W = [F(u0, y0, 0), F(u1, y0, 0), F(u1, y1, 0), F(u0, y1, 0)];
              if (s < 0) {
                P.reverse();
                W.reverse();
              }
              T.rock(P, mul([0.29, 0.27, 0.235], 0.8 + 0.4 * hashI(i * 9 + j, r, seed + s)), {
                up: 0.13,
                j: 0.08,
                dk: 0.35,
                w: W,
              });
            }
          }
        T.add([F(a, 1.7, 0.87), F(b, 1.7, 0.87), F(b, 1.7, -0.87), F(a, 1.7, -0.87)], [0.3, 0.28, 0.24], {
          w: [F(a, 0.02, 0.6), F(b, 0.02, 0.6), F(b, 0.02, -0.6), F(a, 0.02, -0.6)],
        });
        R.push(...frac(T, 1, { rough: 0, cut: 0, fix: true, name: 'footing' }));
        /* plastered wall with one loophole */
        const m = new Mesh('stone'),
          hs = hashI(i, 3, seed) < 0.5 ? 0.22 : 0.13,
          hh = hs > 0.2 ? 0.22 : 0.42,
          y = 2.9,
          wl = mul(WH, 0.97),
          t = 0.32,
          bx = (u0, u1, y0, y1) =>
            m.box(
              F((u0 + u1) / 2, (y0 + y1) / 2, 0),
              mul(sub(F(u1, 0, 0), F(u0, 0, 0)), 0.5),
              [0, (y1 - y0) / 2, 0],
              mul(sub(F(0, 0, 1), F(0, 0, 0)), t),
              wl,
            );
        bx(a, c - hs, 1.7, 4.45);
        bx(c + hs, b, 1.7, 4.45);
        bx(c - hs, c + hs, 1.7, y - hh);
        bx(c - hs, c + hs, y + hh, 4.45);
        R.push(Object.assign(m.end(), { name: 'curtain' }));
        /* tiled coping */
        const g = new Mesh('tile'),
          k = Math.round((b - a) / 0.42);
        for (const s of [1, -1]) {
          const Q = (A, B, C, D, cc) => (s > 0 ? g.quad(A, B, C, D, cc) : g.quad(D, C, B, A, cc));
          for (let j = 0; j < k; j++) {
            const u0 = mix(a, b, j / k),
              u1 = mix(a, b, (j + 1) / k),
              um = mix(u0, u1, 0.5),
              cc = mul(TI, 0.85 + 0.3 * hashI(j, i, 4)),
              E = (u, z) => F(u, 4.5 + z, s * 0.98),
              I = (u, z) => F(u, 5.02 + z, s * 0.16);
            Q(E(u0, 0), E(um, 0.13), I(um, 0.13), I(u0, 0), mul(cc, 1.3));
            Q(E(um, 0.13), E(u1, 0), I(u1, 0), I(um, 0.13), cc);
            g.tri(...(s > 0 ? [E(u0, 0), E(u1, 0), E(um, 0.13)] : [E(u1, 0), E(u0, 0), E(um, 0.13)]), mul(TL, 1.1));
            g.tri(...(s > 0 ? [I(u1, 0), I(u0, 0), I(um, 0.13)] : [I(u0, 0), I(u1, 0), I(um, 0.13)]), TI);
          }
          Q(F(a, 4.3, s * 0.34), F(b, 4.3, s * 0.34), F(b, 4.5, s * 0.98), F(a, 4.5, s * 0.98), mul(WH, 0.55));
          Q(F(b, 5.02, 0), F(a, 5.02, 0), F(a, 5.02, s * 0.16), F(b, 5.02, s * 0.16), TI);
          for (const [u, f] of [
            [a, 1],
            [b, -1],
          ]) {
            const P = [F(u, 4.3, 0), F(u, 4.3, s * 0.34), F(u, 4.5, s * 0.98), F(u, 5.02, s * 0.16), F(u, 5.02, 0)];
            g.poly(f * s > 0 ? P.reverse() : P, mul(WH, 0.5));
          }
          Q(F(b, 4.3, s * 0.34), F(a, 4.3, s * 0.34), F(a, 4.3, 0), F(b, 4.3, 0), WH);
        }
        g.bar(F(a, 5.14, 0), F(b, 5.14, 0), 0.4, 0.3, TL);
        R.push(Object.assign(g.end(), { name: 'coping' }));
      }
      return R;
    };
    /* gate house: two stone shoulders, a great timber gate, a white storey across */
    const GX = -14,
      GZ = -34;
    const gate = (lite, far) => {
      const R = [],
        S = {
          flat: 1,
          st: [{ a: 9.2, b: 3.4, y0: 6.6, y1: 10.2, e: 1.7, win: [6, 1], wy: 1.3 }],
          gab: { a: 8.0, b: 1.9, y0: 11.9, h: 2.5, fish: 0.8 },
        };
      for (const s of [-1, 1]) {
        const T = new Tiles(null, [0.24, 0.23, 0.2]);
        base(T, 2.3, 3.0, 0.7, 6.4, GX + s * 6.5, GZ, lite, 31 + s, 1.5);
        T.add(
          [
            [GX + s * 6.5 - 2.3, 6.4, GZ + 3],
            [GX + s * 6.5 + 2.3, 6.4, GZ + 3],
            [GX + s * 6.5 + 2.3, 6.4, GZ - 3],
            [GX + s * 6.5 - 2.3, 6.4, GZ - 3],
          ],
          [0.3, 0.28, 0.25],
          { inn: (p) => [p[0], p[1] - 1, p[2]] },
        );
        if (lite) far.push(plain(T));
        else R.push(...frac(T, 9, { seed: 60 + s, warp: 0.7, rough: 0.12, cut: 0, name: 'shoulder' }));
      }
      R.push(...keep(GX, GZ, S, lite, 80, far));
      const m = new Mesh('wood'),
        w = [0.15, 0.095, 0.055];
      if (lite) {
        m.bx(GX, 2.6, GZ + 0.6, 8.6, 5.2, 0.4, w);
        m.bx(GX, 6.0, GZ, 9, 1, 6, w);
        far.push(m.end());
        return R;
      }
      for (const s of [-1, 1])
        for (const z of [-2.2, 2.2]) {
          const p = new Mesh('wood');
          p.bx(GX + s * 3.65, 2.75, GZ + z, 0.75, 5.5, 0.6, w);
          p.bx(GX + s * 3.65, 0.35, GZ + z, 0.86, 0.7, 0.7, [0.06, 0.06, 0.065]);
          R.push(Object.assign(p.end(), { name: 'gate post', fix: true }));
        }
      for (const z of [-2.2, 0, 2.2]) {
        const p = new Mesh('wood');
        p.bx(GX, 5.95, GZ + z, 9.2, 0.9, 0.7, mul(w, 1.1));
        R.push(Object.assign(p.end(), { name: 'lintel' }));
      }
      for (const s of [-1, 1]) {
        /* leaves: boards, iron straps, studs; standing ajar */
        const p = new Mesh('wood'),
          an = 0.5,
          hx = GX + s * 3.25,
          hz = GZ - 1.9,
          D = [-s * Math.cos(an), 0, Math.sin(an)],
          N = [D[2], 0, -D[0]],
          at = (u, y, k) => [hx + D[0] * u + N[0] * k, y, hz + D[2] * u + N[2] * k];
        for (let i = 0; i < 6; i++)
          p.box(
            at(0.26 + i * 0.5, 2.7, 0),
            mul(D, 0.24),
            [0, 2.55, 0],
            mul(N, 0.09),
            mul(w, 1.1 + 0.4 * hashI(i, s, 3)),
          );
        for (const y of [0.6, 1.7, 2.9, 4.1, 4.95])
          p.box(at(1.5, y, 0), mul(D, 1.5), [0, 0.13, 0], mul(N, 0.14), [0.045, 0.045, 0.05]);
        R.push(Object.assign(p.end(), { name: 'gate leaf' }));
      }
      return R;
    };
    /* gallery between the big and the small keep */
    const LINK = {
      flat: 1,
      st: [{ a: 7.6, b: 4.0, y0: 9, y1: 12.7, e: 1.6, win: [5, 0], wy: 1.4 }],
      gab: { a: 7.4, b: 2.3, y0: 14.3, h: 2.6, fish: 0 },
    };
    const make = (lite) => {
      const R = [],
        far = [],
        bs = (a, b, s, h, x, z, n, seed) => {
          const T = new Tiles(null, [0.2, 0.18, 0.15]);
          base(T, a, b, s, h, x, z, lite, seed);
          /* paved top */
          const k = lite ? 1 : Math.round(a / 2.6),
            q = lite ? 1 : Math.round(b / 2.6);
          for (let i = 0; i < k; i++)
            for (let j = 0; j < q; j++) {
              const X = (t) => x - a + (2 * a * t) / k,
                Z = (t) => z - b + (2 * b * t) / q;
              T.add(
                [
                  [X(i), h, Z(j + 1)],
                  [X(i + 1), h, Z(j + 1)],
                  [X(i + 1), h, Z(j)],
                  [X(i), h, Z(j)],
                ],
                mul([0.33, 0.31, 0.27], 0.9 + 0.2 * hashI(i, j, seed)),
                { inn: (p) => [x + clamp(p[0] - x, 1.6 - a, a - 1.6), h - 1.1, z + clamp(p[2] - z, 1.6 - b, b - 1.6)] },
              );
            }
          if (lite) far.push(plain(T));
          else {
            R.push(
              ...frac(T, n, { seed, warp: 1.3, wf: 0.35, rough: 0.2, cut: 0, brk: [0.25, 0.22, 0.18], name: 'base' }),
            );
            /* rubble heart: stays */
            const m = new Mesh('earth', true),
              c = [0.17, 0.14, 0.1],
              r = (y) => {
                const e = s * Math.pow(1 - y / h, 1.75) - 1.75;
                return [
                  [x - a - e, y, z + b + e],
                  [x + a + e, y, z + b + e],
                  [x + a + e, y, z - b - e],
                  [x - a - e, y, z - b - e],
                ];
              };
            const Y = [0, 0.25, 0.5, 0.75, 1].map((t) => t * (h - 1.25));
            for (let i = 0; i < 4; i++) loft(m, r(Y[i]), r(Y[i + 1]), c, i === 0, i === 3);
            R.push(Object.assign(m.end(), { name: 'heart' }));
          }
        };
      bs(17, 14, 6, 15, 0, 0, 120, 3);
      bs(8.2, 7, 3.2, 9, SX, SZ, 36, 5);
      bs(8, 4.5, 2.4, 9, -23.2, SZ, 18, 7);
      R.push(...keep(0, 0, MAIN, lite, 100, far));
      R.push(
        ...dress(
          0,
          0,
          MAIN,
          [
            [0, 0, 0, 5.4, 4.6, 0],
            [0, 2, 0, 5.4, 4.6, 0],
            [1, 1, 0, 8.2, 6.6, 0],
            [1, 3, 0, 8.2, 6.6, 0],
            [2, 0, -5.2, 3.3, 2.9, 0],
            [2, 0, 5.2, 3.3, 2.9, 0],
            [2, 2, -5.2, 3.3, 2.9, 0],
            [2, 2, 5.2, 3.3, 2.9, 0],
            [3, 0, 0, 3.4, 1.9, 1],
            [3, 2, 0, 3.4, 1.9, 1],
            [1, 0, 0, 4.0, 2.3, 1],
          ],
          lite,
          far,
        ),
      );
      R.push(...keep(SX, SZ, SIDEK, lite, 200, far));
      R.push(
        ...dress(
          SX,
          SZ,
          SIDEK,
          [
            [0, 0, 0, 3.4, 2.9, 0],
            [1, 1, 0, 3.6, 3.1, 0],
            [1, 0, 0, 2.4, 1.4, 1],
          ],
          lite,
          far,
        ),
      );
      R.push(...keep(-23.2, SZ, LINK, lite, 300, far).filter((m) => m.name !== 'fish'));
      R.push(...gate(lite, far));
      for (const [p, q] of [
        [
          [-51, -34],
          [-23.4, -34],
        ],
        [
          [-4.6, -34],
          [28, -34],
        ],
        [
          [28, -34],
          [28, -12],
        ],
        [
          [-51, -12],
          [-51, -34],
        ],
      ])
        R.push(...curtain(p, q, lite, far, (p[0] * 3 + q[1]) | 0));
      return lite ? join(far) : R;
    };
    Lm.K.castle = {
      w: 100,
      d: 62,
      h: 58,
      base: 'ground',
      flood: true,
      emit: [
        [-18, 3.2, -38.5, 1, 0.62, 0.3, 1.2],
        [-10, 3.2, -38.5, 1, 0.62, 0.3, 1.2],
        [0, 45, -6.5, 1, 0.72, 0.42, 1.5],
        [0, 45, 6.5, 1, 0.72, 0.42, 1.5],
        [-8.4, 45, 0, 1, 0.72, 0.42, 1.2],
        [8.4, 45, 0, 1, 0.72, 0.42, 1.2],
      ],
      build() {
        return { pieces: finer(1.45, () => make(false)), far: make(true), trees: [] };
      },
    };
  }

  /* ---------- more tools: shafts, pointed openings, bars on a wall ---------- */
  /* a round or many-sided shaft about a line, in lengths with ragged breaks that neighbours share. at(y): centre, R(y): radius,
     Y: heights of the breaks, m sides, col(side, y), o: step between rings, flat faces, amp of the breaks, kind, name, brk */
  const shaft = (at, R, Y, m, col, o = {}) => {
    const M = [],
      amp = o.amp ?? 0.3,
      step = o.step || 3,
      a0 = o.a0 || 0,
      br = o.brk || [0.45, 0.36, 0.24],
      pt = (y, j, k = 1, end = false) => {
        const c = at(y),
          a = a0 + (j / m) * TAU,
          x = Math.cos(a),
          z = Math.sin(a),
          e = end
            ? 0
            : amp *
              (vn3(c[0] + x * 1.7 * k, y * 3.1, c[1] + z * 1.7 * k, 17) +
                0.6 * vn3(c[0] * 2 + x * 5 * k, y * 7, c[1] * 2 + z * 5 * k, 18)),
          r = R(y + e, j) * k;
        return [c[0] + x * r, y + e, c[1] + z * r];
      };
    for (let i = 0; i < Y.length - 1; i++) {
      const g = new Mesh(o.kind || 'stone', i === 0 && !!o.fix),
        n = Math.max(1, Math.round((Y[i + 1] - Y[i]) / step)),
        L = [];
      for (let k = 0; k <= n; k++) {
        const y = mix(Y[i], Y[i + 1], k / n),
          brk = (k === 0 && i > 0) || (k === n && i < Y.length - 2);
        L.push(Array.from({ length: m + 1 }, (_, j) => pt(y, j % m, 1, !brk)));
      }
      for (let k = 0; k < n; k++)
        for (let j = 0; j < m; j++) {
          const A = L[k][j],
            B = L[k][j + 1],
            C = L[k + 1][j + 1],
            D = L[k + 1][j],
            c = col(j, (A[1] + D[1]) / 2);
          if (o.flat !== false) {
            const N = unit(cross(sub(D, A), sub(B, A)));
            g.quad(D, C, B, A, c, N);
          } else {
            const nn = (q) => {
                const p = a0 + (q / m) * TAU;
                return [Math.cos(p), 0, Math.sin(p)];
              },
              e = nn(j),
              f = nn(j + 1),
              c1 = col(j + 1, (A[1] + D[1]) / 2);
            g.v(D, e, c);
            g.v(C, f, c1);
            g.v(B, f, c1);
            g.v(D, e, c);
            g.v(B, f, c1);
            g.v(A, e, c);
          }
        }
      for (const [k, f, end] of [
        [0, -1, i === 0],
        [n, 1, i === Y.length - 2],
      ]) {
        const y = k ? Y[i + 1] : Y[i],
          mid = pt(y, 0, 0, end),
          H = Array.from({ length: m + 1 }, (_, j) => (end ? null : pt(y, j % m, 0.55)));
        for (let j = 0; j < m; j++) {
          const T = (a, b, c) =>
            g.tri(...(f > 0 ? [a, c, b] : [a, b, c]), end ? col(j, y) : mul(br, 0.8 + 0.4 * hashI(j, i * 2 + k, 9)));
          if (end) {
            if (R(y, j) > 0.02) T(mid, L[k][j], L[k][j + 1]);
          } else {
            T(H[j], L[k][j], L[k][j + 1]);
            T(H[j], L[k][j + 1], H[j + 1]);
            T(mid, H[j], H[j + 1]);
          }
        }
      }
      M.push(Object.assign(g.end(), { name: o.name || 'shaft' }));
    }
    return M;
  };
  /* heights along a pointed arch over x0..x1 springing at vs: [[half width left over, height], ...] from the spring to the tip */
  const ogive = (x0, x1, vs, n, k = 1) => {
    const w = x1 - x0,
      R = w * k,
      f = Math.acos(1 - w / 2 / R),
      L = [];
    for (let i = 0; i <= n; i++) L.push([x0 + R - R * Math.cos((f * i) / n), vs + R * Math.sin((f * i) / n)]);
    return L;
  };
  /* wall between u0 and u1 round a pointed opening x0..x1. V: heights of the courses below the spring (they contain vb), the arch, then v1.
     col(u, v) colour of a stone. o: n steps of the arch, s width of the moulded edge, sd its depth, j joints. Returns the inner outline */
  const pointed = (W, u0, u1, x0, x1, V, vb, vs, v1, col, o = {}) => {
    const n = o.n || 4,
      A = ogive(x0, x1, vs, n, o.k || 1),
      xm = (x0 + x1) / 2,
      s = o.s ?? 0.18,
      sd = o.sd ?? 0.3,
      T = W.T,
      F = (q, d) => W.F(q[0], q[1], d),
      w = (q) => W.F(q[0], q[1], -W.th),
      st = (L, e) => {
        const P = L.map((q) => F(q, 0)),
          c = col((L[0][0] + L[1][0]) / 2, (L[0][1] + L[2][1]) / 2);
        if (o.lite || o.j === 0) T.add(P, c, { w: L.map(w), e });
        else T.rock(P, c, { w: L.map(w), e, j: o.j ?? 0.035, dk: 0.62 });
      };
    for (let i = 0; i < V.length - 1; i++) {
      const a = V[i],
        b = V[i + 1];
      if (b <= vb + 1e-6) {
        const top = Math.abs(b - vb) < 1e-6;
        st([
          [u0, a],
          [x0, a],
          [x0, b],
          [u0, b],
        ]);
        st(
          [
            [x0, a],
            [x1, a],
            [x1, b],
            [x0, b],
          ],
          [0, 0, top ? 1 : 0, 0],
        );
        st([
          [x1, a],
          [u1, a],
          [u1, b],
          [x1, b],
        ]);
      } else {
        st(
          [
            [u0, a],
            [x0, a],
            [x0, b],
            [u0, b],
          ],
          [0, 1, 0, 0],
        );
        st(
          [
            [x1, a],
            [u1, a],
            [u1, b],
            [x1, b],
          ],
          [0, 0, 0, 1],
        );
      }
    }
    for (let i = 0; i < n; i++) {
      const [p, a] = A[i],
        [q, b] = A[i + 1];
      st(
        [
          [u0, a],
          [p, a],
          [q, b],
          [u0, b],
        ],
        [0, 1, 0, 0],
      );
      st(
        [
          [x0 + x1 - p, a],
          [u1, a],
          [u1, b],
          [x0 + x1 - q, b],
        ],
        [0, 0, 0, 1],
      );
    }
    const va = A[n][1];
    for (const [a, b] of [
      [u0, xm],
      [xm, u1],
    ])
      st([
        [a, va],
        [b, va],
        [b, v1],
        [a, v1],
      ]);
    /* outline, clockwise from the left foot; moulded edge towards the opening */
    const O0 = [],
      O1 = [],
      cx = xm;
    const add2 = (q, e) => {
      O0.push(q);
      O1.push(e);
    };
    for (const v of V) if (v >= vb - 1e-6 && v < vs - 1e-6) add2([x0, v], [x0 + s, v <= vb + 1e-6 ? vb + s : v]);
    A.forEach(([x, v], i) => {
      const f = i / n,
        d = unit([mix(1, 0.0, f) * 1 + (i === n ? 0 : 0), -f * 1.0, 0]);
      add2([x, v], i === n ? [cx, v - s * 1.5] : [x + d[0] * s, v + d[1] * s]);
    });
    for (let i = n - 1; i >= 0; i--) {
      const f = i / n,
        d = unit([1, -f / Math.max(1e-6, 1 - f), 0]),
        e = O1[O1.length - 2 * (n - i)];
      void d;
      add2([x0 + x1 - A[i][0], A[i][1]], [x0 + x1 - e[0], e[1]]);
    }
    for (const v of V.slice().reverse())
      if (v >= vb - 1e-6 && v < vs - 1e-6) add2([x1, v], [x1 - s, v <= vb + 1e-6 ? vb + s : v]);
    const m = O0.length;
    if (s > 0)
      for (let i = 0; i < m; i++) {
        const k = (i + 1) % m,
          c = col(O0[i][0], O0[i][1]);
        T.add([F(O0[i], 0), F(O1[i], -sd), F(O1[k], -sd), F(O0[k], 0)], mul(c, 0.86), {
          w: [w(O0[i]), w(O1[i]), w(O1[k]), w(O0[k])],
          e: [0, 1, 0, 0],
        });
      }
    return s > 0 ? O1 : O0;
  };
  /* thin closed pane or panel inside an outline (clockwise from outside) */
  const pane = (W, L, d, t, col, kind, name) => {
    const m = new Mesh(kind),
      A = L.map((q) => W.F(q[0], q[1], d)).reverse(),
      B = L.map((q) => W.F(q[0], q[1], d - t)).reverse(),
      n = A.length,
      c = [0, 0, 0],
      e = [0, 0, 0];
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        c[k] += A[i][k] / n;
        e[k] += B[i][k] / n;
      }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.tri(A[i], A[j], c, col).tri(B[j], B[i], e, col).quad(A[j], A[i], B[i], B[j], col);
    }
    return Object.assign(m.end(), { name });
  };
  /* bars along lines on a wall */
  const rods = (m, W, L, d, w, t, col, shut) => {
    const n = shut ? L.length : L.length - 1;
    for (let i = 0; i < n; i++) {
      const a = L[i],
        b = L[(i + 1) % L.length],
        p = W.F(a[0], a[1], d),
        q = W.F(b[0], b[1], d),
        u = unit(sub(W.F(a[0], a[1], d + 1), p));
      m.bar(p, q, w, t, col, u);
    }
    return m;
  };

  /* ================= 3. Clock tower ================= */
  {
    const A = 6.4,
      HON = [0.6, 0.445, 0.235],
      LEAD = [0.105, 0.125, 0.15],
      GOLD = hex('#e0a63c'),
      GLA = [0.05, 0.075, 0.095],
      DY = 54.0 /* middle of the dials */,
      DR = 3.95,
      DD = -0.3; /* depth of the dial in the wall */
    const honey = (u, v, s = 0) => {
      const k =
          0.88 + 0.22 * hashI(Math.round(u * 7) + s * 91, Math.round(v * 5), 3) + 0.06 * vn3(u * 0.35, v * 0.35, s, 4),
        g = clamp(vn3(u * 1.3 + s * 5, v * 0.12, 2, 6) * 1.7 - 0.45, 0, 1),
        c = hashI(Math.round(u * 5), Math.round(v * 7) + s, 8) < 0.2 ? [0.55, 0.375, 0.18] : HON;
      return lerp3(mul(c, k), [0.2, 0.16, 0.105], g * 0.5 + 0.16 * ss(14, 0, v));
    };
    /* heights of the courses from a to b, about h each */
    const lay = (a, b, h) => {
      const n = Math.max(1, Math.round((b - a) / h));
      return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
    };
    const strip = (W, u0, u1, V, col, lite, d = 0, n = 1) => {
      for (let i = 0; i < V.length - 1; i++)
        for (let k = 0; k < n; k++) {
          const a = mix(u0, u1, k / n),
            b = mix(u0, u1, (k + 1) / n),
            L = [
              [a, V[i]],
              [b, V[i]],
              [b, V[i + 1]],
              [a, V[i + 1]],
            ],
            P = L.map((q) => W.F(q[0], q[1], d)),
            w = L.map((q) => W.F(q[0], q[1], -W.th)),
            c = col((a + b) / 2, (V[i] + V[i + 1]) / 2);
          if (lite) W.T.add(P, c, { w });
          else W.T.rock(P, c, { w, j: 0.035, dk: 0.62 });
        }
    };
    const pier = (W, u0, u1, V, d, col, lite) => {
      strip(W, u0, u1, V, col, lite, d);
      for (let i = 0; i < V.length - 1; i++) {
        const c = col(u0, V[i]);
        W.side([u0, V[i + 1]], [u0, V[i]], 0, d, mul(c, 0.92)).side([u1, V[i]], [u1, V[i + 1]], 0, d, mul(c, 0.92));
      }
    };
    /* two lights and an eye under a pointed arch */
    const tracery = (W, x0, x1, vb, vs, d, k, col) => {
      const m = new Mesh('stone'),
        xm = (x0 + x1) / 2,
        w = (x1 - x0) / 2,
        v2 = vs - w * 0.25,
        r = w * 0.42;
      rods(
        m,
        W,
        [
          [xm, vb],
          [xm, v2 + 0.1],
        ],
        d,
        0.2,
        0.26,
        col,
      );
      for (const [a, b] of [
        [x0, xm],
        [xm, x1],
      ]) {
        const L = ogive(a, b, v2, 4);
        rods(m, W, L, d, 0.14, 0.24, col);
        rods(
          m,
          W,
          L.map(([x, v]) => [a + b - x, v]),
          d,
          0.14,
          0.24,
          col,
        );
        for (let i = 1; i < 4; i++)
          rods(
            m,
            W,
            [
              [a, mix(vb, v2, i / 4)],
              [b, mix(vb, v2, i / 4)],
            ],
            d - 0.05,
            0.07,
            0.1,
            [0.05, 0.05, 0.05],
          );
      }
      const C = [],
        cy = vs + w * 0.72;
      for (let i = 0; i < 12; i++) C.push([xm + r * Math.cos((i / 12) * TAU), cy + r * Math.sin((i / 12) * TAU)]);
      rods(m, W, C, d, 0.13, 0.24, col, true);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        rods(
          m,
          W,
          [
            [xm + r * Math.cos(a), cy + r * Math.sin(a)],
            [xm + r * 0.35 * Math.cos(a), cy + r * 0.35 * Math.sin(a)],
          ],
          d,
          0.12,
          0.2,
          col,
        );
      }
      return Object.assign(m.end(), { name: 'tracery' });
    };
    const HANDS = [];
    {
      const N = [
        [0, 0, -1],
        [-1, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
      ];
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 2; j++) {
          const r = 7.0 + DD + 0.22 + j * 0.13;
          HANDS.push({
            i: k * 2 + j,
            dial: k,
            minute: !!j,
            len: j ? 3.45 : 2.25,
            axis: N[k],
            pivot: [N[k][0] * r, DY, N[k][2] * r],
          });
        }
    }
    const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const make = (lite) => {
      const R = [],
        far = [],
        out = (T, n, o) => {
          if (lite) far.push(plain(T));
          else
            R.push(
              ...frac(T, n, {
                warp: 0.9,
                wf: 0.45,
                rough: 0.16,
                cut: 0.35,
                brk: [0.56, 0.44, 0.27],
                ci: [0.42, 0.33, 0.21],
                fix: false,
                ...o,
              }),
            );
        };
      /* hands first, so that their numbers never change: pieces 0..7. They point to twelve */
      if (!lite)
        for (const h of HANDS) {
          const m = new Mesh('metal'),
            n = h.axis,
            u = [n[2], 0, -n[0]] /* to the right for who looks at the dial */,
            q = (x, y, z) => add(add(add(h.pivot, u, x), [0, 1, 0], y), n, z),
            t = 0.05,
            c = [0.018, 0.02, 0.03],
            L = h.minute
              ? [
                  [-0.16, -0.85],
                  [0.16, -0.85],
                  [0.1, -0.3],
                  [0.13, 0.2],
                  [0.17, 2.1],
                  [0.2, 2.6],
                  [0, 3.45],
                  [-0.2, 2.6],
                  [-0.17, 2.1],
                  [-0.13, 0.2],
                  [-0.1, -0.3],
                ]
              : [
                  [-0.2, -0.6],
                  [0.2, -0.6],
                  [0.13, -0.2],
                  [0.17, 0.3],
                  [0.16, 1.15],
                  [0.36, 1.5],
                  [0, 2.25],
                  [-0.36, 1.5],
                  [-0.16, 1.15],
                  [-0.17, 0.3],
                  [-0.13, -0.2],
                ],
            K = L.length;
          for (let i = 0; i < K; i++) {
            const a = L[i],
              b = L[(i + 1) % K];
            m.quad(q(b[0], b[1], t), q(a[0], a[1], t), q(a[0], a[1], -t), q(b[0], b[1], -t), c);
          }
          for (let i = 0; i < 5; i++) {
            const a = L[1 + i],
              b = L[2 + i],
              f = L[(K - i) % K],
              g = L[(K - 1 - i) % K];
            m.quad(q(a[0], a[1], t), q(b[0], b[1], t), q(g[0], g[1], t), q(f[0], f[1], t), c);
            m.quad(q(f[0], f[1], -t), q(g[0], g[1], -t), q(b[0], b[1], -t), q(a[0], a[1], -t), c);
          }
          m.tube([q(0, 0, -0.1), q(0, 0, 0.09)], 0.3 - 0.06 * h.minute, 10, h.minute ? GOLD : c);
          R.push(Object.assign(m.end(), { name: h.minute ? 'minute hand' : 'hour hand' }));
        }
      const sides = (a, T, th) => four(a, a).map((w) => new Wall(T, w.F, th));
      const T0 = () => new Tiles(null, [0.42, 0.33, 0.21]);
      /* plinth: three battered courses, they stay */
      {
        const T = T0();
        for (const W of sides(A, T, 1.9)) {
          const P = [
            [0, 1.5],
            [0.8, 1.42],
            [1.6, 1.3],
            [1.75, 0.95],
            [2.4, 0.62],
          ];
          for (let i = 0; i < 4; i++) {
            const n = lite ? 1 : 6;
            for (let k = 0; k < n; k++) {
              const a = mix(-A, A, k / n),
                b = mix(-A, A, (k + 1) / n),
                L = [
                  [a, P[i][0], P[i][1]],
                  [b, P[i][0], P[i][1]],
                  [b, P[i + 1][0], P[i + 1][1]],
                  [a, P[i + 1][0], P[i + 1][1]],
                ],
                p = L.map((q) => W.F(...q)),
                w = L.map((q) => W.F(q[0], q[1], -1.9)),
                c = mul(honey(a, P[i][0], i), 0.8);
              if (lite) T.add(p, c, { w });
              else T.rock(p, c, { w, j: 0.05, dk: 0.5 });
            }
          }
        }
        out(T, 20, { seed: 1, fix: true, name: 'plinth' });
        if (!lite) {
          const m = new Mesh('stone', true);
          for (let i = 0; i < 3; i++)
            m.bx(
              0,
              0.1 + i * 0.2,
              -8.9 - (2 - i) * 0.18,
              6.4 - i * 0.5,
              0.2,
              3.6 - i * 0.36,
              mul(HON, 0.72 + 0.06 * i),
            );
          R.push(Object.assign(m.end(), { name: 'steps' }));
        }
      }
      /* ground stage: a door in front, windows elsewhere, two narrow lancets beside them */
      const stage = (v0, v1, cells, th, o = {}) => {
        const T = T0(),
          a = o.a || A;
        sides(a, T, th).forEach((W, k) => {
          const col = (u, v) => honey(u, v, k + 1);
          const c0 = cells[0],
            V = [...lay(v0, c0.vb, 1.0), ...lay(c0.vb, c0.vs, lite ? 99 : 1.05).slice(1)];
          const n = lite ? 2 : c0.n || 4,
            Va = ogive(c0.x0, c0.x1, c0.vs, n).map((q) => q[1]),
            VV = [...V, ...Va.slice(1), v1];
          let u = -a;
          for (const c of cells) {
            if (c.u0 > u + 1e-6) {
              const w = c.u0 - u;
              if (c.pier) pier(W, u, c.u0, VV, 0.42, col, lite);
              else strip(W, u, c.u0, VV, col, lite, 0, w > 2 ? 2 : 1);
            }
            /* a narrower opening keeps the heights of the first: its arch is stretched to the same courses */
            const L = pointed(W, c.u0, c.u1, c.x0, c.x1, V, c0.vb, c0.vs, v1, col, {
              n,
              lite,
              s: lite ? 0.25 : (c.s ?? 0.2),
              sd: lite ? 0.55 : (c.sd ?? 0.34),
              k: c.k,
            });
            if (lite)
              W.T.add(L.map((q) => W.F(q[0], q[1], -0.55)).reverse(), o.open ? [0.04, 0.04, 0.045] : GLA, {
                inn: (p) => p,
              });
            else if (!o.open) {
              const door = o.door && k === 0 && c.x1 - c.x0 > 2;
              R.push(
                pane(
                  W,
                  L,
                  -0.62,
                  0.1,
                  door ? [0.12, 0.06, 0.03] : GLA,
                  door ? 'wood' : 'glass',
                  door ? 'door' : 'window',
                ),
              );
              if (c.x1 - c.x0 > 2 && !door)
                R.push(tracery(W, c.x0 + 0.2, c.x1 - 0.2, c0.vb + 0.2, c0.vs, -0.45, k, mul(HON, 0.92)));
              if (door) {
                const m = new Mesh('metal');
                for (let i = 0; i < 4; i++)
                  for (const s of [-1, 1])
                    rods(
                      m,
                      W,
                      [
                        [s * 0.1, v0 + 0.8 + i * 1.15],
                        [s * (c.x1 - 0.35), v0 + 0.8 + i * 1.15],
                      ],
                      -0.56,
                      0.16,
                      0.1,
                      [0.03, 0.03, 0.03],
                    );
                R.push(Object.assign(m.end(), { name: 'hinges' }));
              }
            } else {
              const m = new Mesh('stone'),
                xm = (c.x0 + c.x1) / 2;
              rods(
                m,
                W,
                [
                  [xm, c0.vb + 0.15],
                  [xm, c0.vs + 0.9],
                ],
                -0.55,
                0.18,
                0.26,
                mul(HON, 0.9),
              );
              for (let i = 0; i < 5; i++) {
                /* slanting louvres in the lower half */
                const y = c0.vb + 0.5 + i * 0.55;
                for (const [p, q] of [
                  [c.x0 + 0.15, xm - 0.1],
                  [xm + 0.1, c.x1 - 0.15],
                ])
                  m.bar(
                    W.F(p, y, -0.6),
                    W.F(q, y, -0.6),
                    0.5,
                    0.07,
                    LEAD,
                    unit(add(sub(W.F(0, 0, 1), W.F(0, 0, 0)), [0, 1, 0], 1)),
                  );
              }
              R.push(Object.assign(m.end(), { name: 'louvres' }));
            }
            /* label over the arch */
            if (!lite && c.x1 - c.x0 > 2) {
              const O2 = ogive(c.x0 - 0.12, c.x1 + 0.12, c0.vs, 5),
                O3 = ogive(c.x0 - 0.42, c.x1 + 0.42, c0.vs, 5);
              for (const [f, keepOrder] of [
                [(x) => x, 0],
                [(x) => c.x0 + c.x1 - x, 1],
              ])
                for (let i = 0; i < 5; i++) {
                  const L2 = [
                    [O2[i][0], O2[i][1]],
                    [O2[i + 1][0], O2[i + 1][1]],
                    [O3[i + 1][0], O3[i + 1][1]],
                    [O3[i][0], O3[i][1]],
                  ].map((q) => [f(q[0]), Math.min(q[1], v1 - 0.03)]);
                  if (!keepOrder) L2.reverse();
                  T.block(
                    L2.map((q) => W.F(q[0], q[1], 0.2)).reverse(),
                    L2.map((q) => W.F(q[0], q[1], 0)).reverse(),
                    mul(HON, 1.02),
                  );
                }
            }
            u = c.u1;
          }
          strip(W, u, a, VV, col, lite, 0, a - u > 2 ? 2 : 1);
        });
        out(T, o.n || 34, { seed: (v0 * 3) | 0, name: o.name || 'wall' });
      };
      const belt = (v0, L, a, n, seed, o = {}) => {
        /* moulded course round the tower: profile [height, depth] */
        const T = T0();
        sides(a, T, 1.4).forEach((W, k) => {
          const N = lite ? 1 : 7;
          for (let i = 0; i < L.length - 1; i++)
            for (let j = 0; j < N; j++) {
              const p = mix(-a, a, j / N),
                q = mix(-a, a, (j + 1) / N),
                e = L[i + 1][1] - L[i][1];
              W.poly(
                [
                  [p, v0 + L[i][0], L[i][1]],
                  [q, v0 + L[i][0], L[i][1]],
                  [q, v0 + L[i + 1][0], L[i + 1][1]],
                  [p, v0 + L[i + 1][0], L[i + 1][1]],
                ],
                mul(honey(p, v0 + i, k + 5), e > 0.05 ? 0.72 : e < -0.05 ? 1.1 : 1.02),
              );
            }
          if (o.studs && !lite)
            for (let j = 0; j < o.studs; j++) {
              /* little gilded roses */
              const u = mix(-a + 1.6, a - 1.6, (j + 0.5) / o.studs),
                v = v0 + o.sv,
                r = 0.3,
                C = [];
              for (let i = 0; i < 8; i++)
                C.push([
                  u + r * Math.cos((i / 8) * TAU) * (i % 2 ? 0.75 : 1),
                  v + r * Math.sin((i / 8) * TAU) * (i % 2 ? 0.75 : 1),
                ]);
              T.block(
                C.map((q) => W.F(q[0], q[1], o.sd + 0.12)),
                C.map((q) => W.F(q[0], q[1], o.sd - 0.05)),
                GOLD,
              );
            }
        });
        out(T, n, { seed, cut: 0.6, name: 'belt' });
      };
      stage(2.4, 13.6, [{ u0: -2.7, u1: 2.7, x0: -1.6, x1: 1.6, vb: 6.6, vs: 9.7, n: 5, s: 0.4, sd: 0.6 }], 1.9, {
        n: 44,
      });
      {
        /* porch: a pointed door between two buttresses under a steep gable */
        const z0 = -7.0,
          z1 = -9.4,
          T = T0(),
          W = new Wall(T, (u, v, d) => [-u, v, z1 - d], 0.8),
          col = (u, v) => honey(u, v, 21),
          L = pointed(W, -2.5, 2.5, -1.25, 1.25, [0.6, 1.4, 2.2, 3.0], 0.6, 3.0, 5.6, col, {
            lite,
            n: lite ? 2 : 5,
            s: lite ? 0.2 : 0.42,
            sd: 0.55,
          });
        for (const s of [-1, 1]) {
          const S = new Wall(
            T,
            s < 0 ? (u, v, d) => [2.5 + d, v, z1 + 2.4 - u] : (u, v, d) => [-2.5 - d, v, z1 + u],
            0.8,
          );
          strip(S, 0, 2.4, [0.6, 1.4, 2.2, 3.0, 4.3, 5.6], col, lite, 0, lite ? 1 : 2);
        }
        /* gable and roof */
        const g = lite ? new Mesh() : null,
          q = (x, y, z) => [x, y, z],
          tri = [q(2.75, 5.6, z1 - 0.12), q(-2.75, 5.6, z1 - 0.12), q(0, 9.3, z1 - 0.12)];
        T.add(tri, col(0, 6), { w: tri.map((p) => add(p, [0, 0, 0.5])) });
        if (lite) {
          T.add(L.map((p) => W.F(p[0], p[1], -0.55)).reverse(), [0.1, 0.05, 0.03], { inn: (p) => p });
          for (const s of [-1, 1])
            g.quad(
              ...(s > 0
                ? [q(2.9, 5.5, z1), q(2.9, 5.5, z0), q(0, 9.5, z0), q(0, 9.5, z1)].reverse()
                : [q(-2.9, 5.5, z1), q(-2.9, 5.5, z0), q(0, 9.5, z0), q(0, 9.5, z1)]),
              LEAD,
            );
          far.push(plain(T), g.end());
        } else {
          R.push(
            ...frac(T, 16, {
              seed: 91,
              warp: 0.6,
              rough: 0.12,
              cut: 0.35,
              brk: [0.56, 0.44, 0.27],
              ci: [0.42, 0.33, 0.21],
              name: 'porch',
            }),
          );
          R.push(pane(W, L, -0.6, 0.14, [0.11, 0.055, 0.028], 'wood', 'door'));
          const m = new Mesh('metal');
          for (const y of [1.3, 2.4, 3.5])
            for (const s of [-1, 1])
              rods(
                m,
                W,
                [
                  [s * 0.06, y],
                  [s * 0.78, y],
                ],
                -0.55,
                0.13,
                0.08,
                [0.03, 0.03, 0.03],
              );
          rods(
            m,
            W,
            [
              [0, 0.7],
              [0, 4.6],
            ],
            -0.55,
            0.05,
            0.08,
            [0.03, 0.02, 0.015],
          );
          R.push(Object.assign(m.end(), { name: 'hinges' }));
          for (const s of [-1, 1]) {
            const r = new Mesh('tile'),
              n = 6;
            for (let i = 0; i < n; i++) {
              const a = q(s * mix(3.0, 0, i / n), mix(5.45, 9.55, i / n), z1 - 0.35),
                b = q(s * mix(3.0, 0, (i + 1) / n), mix(5.45, 9.55, (i + 1) / n), z1 - 0.35),
                L2 = [a, b, [b[0], b[1], z0], [a[0], a[1], z0]];
              if (s < 0) L2.reverse();
              const c2 = mul(LEAD, 0.85 + 0.3 * hashI(i, s + 1, 3)),
                D = L2.map((p) => [p[0] * 0.97, p[1] - 0.24, p[2]]);
              r.quad(...L2, c2).quad(D[3], D[2], D[1], D[0], c2);
              for (let k = 0; k < 4; k++) {
                const e = (k + 1) % 4;
                r.quad(L2[e], L2[k], D[k], D[e], mul(HON, 0.9));
              }
            }
            R.push(Object.assign(r.end(), { name: 'porch roof' }));
            const o = new Mesh('stone');
            o.bx(s * 2.75, 2.4, z1 - 0.25, 0.8, 4.8, 1.1, mul(HON, 0.95));
            o.bx(s * 2.75, 5.0, z1 - 0.15, 0.7, 0.5, 0.85, mul(HON, 1.05));
            o.lathe(
              s * 2.75,
              z1 - 0.15,
              [
                [0.42, 5.2],
                [0.4, 5.9],
                [0.5, 6.0],
                [0.02, 7.6],
              ],
              8,
              HON,
              Math.PI / 8,
            );
            R.push(Object.assign(o.end(), { name: 'buttress', fix: true }));
          }
          const f = new Mesh('gold');
          rods(
            f,
            W,
            Array.from({ length: 12 }, (_, i) => [
              0.62 * Math.cos((i / 12) * TAU),
              6.95 + 0.62 * Math.sin((i / 12) * TAU),
            ]),
            0.2,
            0.12,
            0.16,
            GOLD,
            true,
          );
          R.push(Object.assign(f.end(), { name: 'foils' }));
        }
      }
      belt(
        13.6,
        [
          [0, 0],
          [0.18, 0.32],
          [0.5, 0.5],
          [0.75, 0.5],
          [0.95, 0.12],
          [1.0, 0],
        ],
        A,
        14,
        11,
      );
      /* four storeys of tall windows in pairs */
      for (let i = 0; i < 4; i++) {
        const v0 = 14.6 + i * 8.2;
        stage(
          v0,
          v0 + 7.4,
          [
            { u0: -5.2, u1: -0.62, x0: -4.6, x1: -1.22, vb: v0 + 0.7, vs: v0 + 4.0 },
            { u0: 0.62, u1: 5.2, x0: 1.22, x1: 4.6, pier: 1 },
          ],
          1.4,
          { n: 30 },
        );
        belt(
          v0 + 7.4,
          i < 3
            ? [
                [0, 0],
                [0.12, 0.3],
                [0.3, 0.42],
                [0.45, 0.42],
                [0.7, 0.1],
                [0.8, 0],
              ]
            : [
                [0, 0],
                [0.2, 0.25],
                [0.45, 0.5],
                [0.7, 0.62],
                [0.8, 0.62],
              ],
          A,
          12,
          12 + i,
        );
      }
      /* corbels carry the clock storey */
      belt(
        47.4,
        [
          [0, 0.0],
          [0.5, 0.22],
          [0.9, 0.5],
          [1.1, 0.62],
          [1.7, 0.62],
        ],
        A + 0.02,
        14,
        17,
        { studs: 11, sv: 1.4, sd: 0.62 },
      );
      /* clock storey: a square frame with a round opening on each side */
      {
        const a = 7.0,
          T = T0(),
          N = lite ? 16 : 40,
          h = 4.75,
          v0 = 49.1,
          v1 = 60.0;
        sides(a, T, 1.3).forEach((W, k) => {
          const col = (u, v) => honey(u, v, k + 9),
            r0 = DR + 0.42,
            r1 = DR + 0.06,
            Q = [],
            C = [],
            D = [];
          for (let i = 0; i < N; i++) {
            const t = (i / N) * TAU,
              c = Math.cos(t),
              s = Math.sin(t),
              q = h / Math.max(Math.abs(c), Math.abs(s));
            Q.push([c * q, DY + s * q]);
            C.push([c * r0, DY + s * r0]);
            D.push([c * r1, DY + s * r1]);
          }
          const w = (q) => W.F(q[0], q[1], -W.th);
          for (let i = 0; i < N; i++) {
            const j = (i + 1) % N,
              c = col(C[i][0] * 3, C[i][1] * 3);
            const P = [C[i], Q[i], Q[j], C[j]];
            if (lite)
              T.add(
                P.map((q) => W.F(q[0], q[1], 0)),
                c,
                { w: P.map(w) },
              );
            else
              T.rock(
                P.map((q) => W.F(q[0], q[1], 0)),
                c,
                { w: P.map(w), j: 0.03, dk: 0.62 },
              );
            /* gilded moulding round the dial */
            T.add(
              [
                W.F(D[i][0], D[i][1], DD - 0.02),
                W.F(C[i][0], C[i][1], 0),
                W.F(C[j][0], C[j][1], 0),
                W.F(D[j][0], D[j][1], DD - 0.02),
              ],
              i % 2 ? GOLD : mul(GOLD, 0.82),
              { w: [w(D[i]), w(C[i]), w(C[j]), w(D[j])], e: [0, 0, 0, 1], ec: mul(HON, 0.7) },
            );
          }
          const V = [v0, ...Q.filter((q) => q[0] > h - 1e-6).map((q) => q[1]), (DY + h + v1) / 2, v1].sort(
              (x, y) => x - y,
            ),
            U = Q.filter((q) => q[1] > DY + h - 1e-6)
              .map((q) => q[0])
              .sort((x, y) => x - y);
          strip(W, -a, -h, V, col, lite);
          strip(W, h, a, V, col, lite);
          for (let i = 0; i < U.length - 1; i++) {
            strip(W, U[i], U[i + 1], [v0, DY - h], col, lite);
            strip(W, U[i], U[i + 1], [DY + h, (DY + h + v1) / 2, v1], col, lite);
          }
          if (lite) {
            const L = D.map((q) => W.F(q[0], q[1], DD));
            T.add(L, [0.72, 0.7, 0.62], { inn: (p) => p });
            for (let i = 0; i < 12; i++) {
              const t = (i / 12) * TAU,
                p = [Math.cos(t), Math.sin(t)],
                q = (r, z) => W.F(p[0] * r - p[1] * z, DY + p[1] * r + p[0] * z, DD + 0.06);
              T.add([q(2.5, -0.16), q(3.5, -0.16), q(3.5, 0.16), q(2.5, 0.16)], [0.02, 0.02, 0.03], { inn: (x) => x });
            }
            return;
          }
          /* frame of the square and gilded foils in its corners */
          const g = new Mesh('gold');
          for (const [sx, sy] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            const cx = sx * (h - 0.92),
              cy = DY + sy * (h - 0.92),
              L = [];
            for (let i = 0; i < 12; i++)
              L.push([cx + 0.6 * Math.cos((i / 12) * TAU), cy + 0.6 * Math.sin((i / 12) * TAU)]);
            rods(g, W, L, 0.08, 0.1, 0.16, GOLD, true);
            for (let i = 0; i < 4; i++) {
              const t = (i / 4) * TAU + Math.PI / 4;
              rods(
                g,
                W,
                [
                  [cx + 0.55 * Math.cos(t), cy + 0.55 * Math.sin(t)],
                  [cx, cy],
                ],
                0.07,
                0.16,
                0.12,
                GOLD,
              );
            }
          }
          R.push(Object.assign(g.end(), { name: 'foils' }));
          for (const [p, q] of [
            [
              [-h, DY - h],
              [h, DY - h],
            ],
            [
              [-h, DY + h],
              [h, DY + h],
            ],
            [
              [-h, DY - h],
              [-h, DY + h],
            ],
            [
              [h, DY - h],
              [h, DY + h],
            ],
          ])
            R.push(
              Object.assign(rods(new Mesh('stone'), W, [p, q], 0.12, 0.34, 0.36, mul(HON, 1.05)).end(), {
                name: 'frame',
              }),
            );
          /* the dial: opal glass, black figures, gilded minute ring */
          const G = new Tiles(null, [0.5, 0.49, 0.44]),
            X = (r, t, z = 0) => W.F(Math.sin(t) * r, DY + Math.cos(t) * r, DD + z),
            opal = [0.86, 0.84, 0.76],
            ink = [0.016, 0.018, 0.028],
            M = 60,
            B = [
              [0, 0.5, ink],
              [0.5, 1.15, opal],
              [1.15, 1.25, ink],
              [1.25, 2.35, opal],
              [2.35, 2.43, ink],
              [2.43, 3.32, opal],
              [3.32, 3.4, ink],
              [3.4, 3.72, opal],
              [3.72, DR + 0.04, ink],
            ];
          for (const [r, e, c] of B) {
            const st = e < 1.3 ? 5 : e < 2.5 ? 3 : 2;
            for (let i = 0; i < M; i += st) {
              const t0 = (i / M) * TAU,
                t1 = ((i + st) / M) * TAU,
                P = r > 0 ? [X(r, t0), X(r, t1), X(e, t1), X(e, t0)] : [X(0, 0), X(e, t1), X(e, t0)],
                q =
                  r > 0
                    ? [
                        [r, t0],
                        [r, t1],
                        [e, t1],
                        [e, t0],
                      ]
                    : [
                        [0, 0],
                        [e, t1],
                        [e, t0],
                      ];
              G.add(P, c, { w: q.map(([a, b]) => X(a, b, -0.12)), ci: c });
            }
          }
          const deco = (L, c) => {
            const P = L.map(([r, t, x]) =>
              W.F(Math.sin(t) * r + Math.cos(t) * x, DY + Math.cos(t) * r - Math.sin(t) * x, DD + 0.015),
            );
            if (dot(cross(sub(P[1], P[0]), sub(P[2], P[0])), HANDS[k * 2].axis) < 0) P.reverse();
            G.add(P, c, { d: 1 });
          };
          for (let i = 0; i < 60; i++) {
            const t = (i / 60) * TAU,
              f = i % 5 === 0;
            deco(
              [
                [3.42, t, -0.03 - 0.05 * f],
                [3.42, t, 0.03 + 0.05 * f],
                [3.7, t, 0.03 + 0.05 * f],
                [3.7, t, -0.03 - 0.05 * f],
              ],
              f ? GOLD : ink,
            );
          }
          for (let i = 0; i < 12; i++) {
            /* bars of the inner rose */
            const t = (i / 12) * TAU;
            deco(
              [
                [1.25, t + 0.26, -0.035],
                [1.25, t + 0.26, 0.035],
                [2.35, t + 0.26, 0.035],
                [2.35, t + 0.26, -0.035],
              ],
              ink,
            );
            deco(
              [
                [0.5, t, -0.03],
                [0.5, t, 0.03],
                [1.15, t, 0.03],
                [1.15, t, -0.03],
              ],
              ink,
            );
            const s = NUM[i],
              ws = { I: 0.2, V: 0.4, X: 0.42 },
              tot = [...s].reduce((q, c) => q + ws[c], 0);
            let x = -tot / 2;
            for (const c of s) {
              const m = x + ws[c] / 2,
                a = 2.52,
                b = 3.24,
                th = 0.055;
              if (c === 'I')
                deco(
                  [
                    [a, t, m - th],
                    [a, t, m + th],
                    [b, t, m + th],
                    [b, t, m - th],
                  ],
                  ink,
                );
              else if (c === 'V') {
                deco(
                  [
                    [a, t, m - 0.03],
                    [a, t, m + 0.05],
                    [b, t, m - 0.1],
                    [b, t, m - 0.2],
                  ],
                  ink,
                );
                deco(
                  [
                    [a, t, m - 0.03],
                    [a, t, m + 0.03],
                    [b, t, m + 0.19],
                    [b, t, m + 0.14],
                  ],
                  ink,
                );
              } else {
                deco(
                  [
                    [a, t, m + 0.09],
                    [a, t, m + 0.19],
                    [b, t, m - 0.09],
                    [b, t, m - 0.19],
                  ],
                  ink,
                );
                deco(
                  [
                    [a, t, m - 0.19],
                    [a, t, m - 0.13],
                    [b, t, m + 0.19],
                    [b, t, m + 0.13],
                  ],
                  ink,
                );
              }
              x += ws[c];
            }
          }
          R.push(
            ...frac(G, 11, {
              seed: 40 + k,
              warp: 0.7,
              wf: 0.6,
              rough: 0,
              cut: 1,
              kind: 'opal',
              brk: [0.6, 0.62, 0.58],
              fix: false,
              name: 'dial',
            }),
          );
        });
        out(T, 44, { seed: 77, name: 'clock storey' });
      }
      belt(
        60.0,
        [
          [0, 0.02],
          [0.25, 0.4],
          [0.6, 0.62],
          [0.95, 0.62],
          [1.15, 0.1],
          [1.2, 0],
        ],
        7.0,
        14,
        19,
        { studs: 13, sv: 0.78, sd: 0.62 },
      );
      /* belfry: open arches, bells behind louvres */
      stage(
        61.2,
        71.2,
        [
          { u0: -5.0, u1: -1.7, x0: -4.5, x1: -2.2, vb: 62.2, vs: 66.9, s: 0.16 },
          { u0: -1.7, u1: 1.7, x0: -1.15, x1: 1.15, s: 0.16 },
          { u0: 1.7, u1: 5.0, x0: 2.2, x1: 4.5, s: 0.16 },
        ],
        1.1,
        { n: 40, open: 1, name: 'belfry' },
      );
      belt(
        71.2,
        [
          [0, 0],
          [0.3, 0.3],
          [0.7, 0.62],
          [1.2, 0.7],
          [1.5, 0.7],
          [1.55, 0.3],
        ],
        A,
        14,
        23,
        { studs: 12, sv: 1.0, sd: 0.66 },
      );
      /* corner turrets from the ground to the parapet, with spirelets */
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const cx = sx * 6.35,
          cz = sz * 6.35,
          r = (y) => (y < 2.4 ? 2.05 - 0.14 * y : y < 13.6 ? 1.68 : y < 47.0 ? 1.5 : y < 60.4 ? 1.82 : 1.5),
          /* eight thin shafts at the corners of the octagon, flat faces between them */
          rb = (y, j) => (j % 3 ? 0.925 : 1.03) * r(y),
          Y = lite
            ? [0, 13.6, 47, 60.4, 72.8]
            : [
                0, 2.4, 6, 9.8, 13.6, 17, 20.4, 23.8, 27.2, 30.5, 33.8, 37.1, 40.4, 43.7, 47.0, 51.4, 55.9, 60.4, 63.5,
                66.6, 69.7, 72.8,
              ];
        if (lite) {
          const m = new Mesh();
          for (let i = 0; i < 4; i++)
            m.lathe(
              cx,
              cz,
              [
                [r(Y[i] + 2.5), Y[i]],
                [r(Y[i] + 2.5), Y[i + 1]],
              ],
              8,
              honey(sx, Y[i] + 5, 1),
              Math.PI / 8,
            );
          m.lathe(
            cx,
            cz,
            [
              [1.9, 72.8],
              [1.9, 73.6],
              [1.3, 73.8],
              [1.25, 76],
              [1.55, 76.4],
              [0.12, 83],
            ],
            8,
            LEAD,
            Math.PI / 8,
          );
          far.push(m.end());
          continue;
        }
        R.push(
          ...shaft(
            () => [cx, cz],
            rb,
            Y,
            24,
            (j, y) =>
              mul(honey(((j / 3) | 0) * 3 + sx, Math.round(y / 0.8), 2 + sz), j % 3 === 0 || j % 3 === 2 ? 1.04 : 0.9),
            { a0: Math.PI / 8, step: 1.75, amp: 0.28, brk: [0.56, 0.44, 0.27], fix: true, name: 'turret' },
          ),
        );
        for (const y of [14.1, 22.4, 30.6, 38.8, 47.7, 60.8]) {
          const m = new Mesh('stone');
          m.lathe(
            cx,
            cz,
            [
              [r(y - 0.6) - 0.05, y - 0.35],
              [r(y) + 0.3, y - 0.05],
              [r(y) + 0.34, y + 0.2],
              [r(y + 0.6) - 0.05, y + 0.5],
            ],
            8,
            mul(HON, 1.02),
            Math.PI / 8,
          );
          R.push(Object.assign(m.end(), { name: 'ring' }));
        }
        /* pinnacle: panelled drum, eight gablets, a crocketed spirelet */
        const p = new Mesh('stone');
        p.lathe(
          cx,
          cz,
          [
            [1.55, 72.8],
            [1.95, 73.3],
            [1.95, 73.6],
            [1.3, 73.9],
            [1.22, 76.2],
            [1.6, 76.5],
            [1.6, 76.7],
            [1.2, 76.8],
          ],
          8,
          HON,
          Math.PI / 8,
        );
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * TAU,
            d = [Math.cos(a), 0, Math.sin(a)],
            e = [-d[2], 0, d[0]],
            q = (x, y, z) => [cx + d[0] * z + e[0] * x, y, cz + d[2] * z + e[2] * x];
          p.quad(
            q(0.22, 74.2, 1.24),
            q(-0.22, 74.2, 1.24),
            q(-0.22, 75.7, 1.2),
            q(0.22, 75.7, 1.2),
            [0.06, 0.05, 0.04],
          );
          p.tri(q(0.5, 76.6, 1.52), q(-0.5, 76.6, 1.52), q(0, 77.9, 1.3), mul(HON, 1.05))
            .tri(q(-0.5, 76.6, 1.52), q(-0.5, 76.6, 0.9), q(0, 77.9, 1.3), HON)
            .tri(q(0.5, 76.6, 0.9), q(0.5, 76.6, 1.52), q(0, 77.9, 1.3), HON);
        }
        R.push(Object.assign(p.end(), { name: 'pinnacle' }));
        R.push(
          ...shaft(
            () => [cx, cz],
            (y) => Math.max(0.03, 1.3 * (1 - (y - 76.7) / 6)),
            [76.7, 79.2, 82.6],
            8,
            () => LEAD,
            { a0: Math.PI / 8, step: 3, amp: 0.2, kind: 'tile', name: 'spirelet' },
          ),
        );
        const g = new Mesh('gold');
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const y = 77.6 + i * 1.1,
              k = 1.3 * (1 - (y - 76.7) / 6) + 0.06,
              a = (j / 4) * TAU + Math.PI / 8;
            g.box(
              [cx + Math.cos(a) * k, y, cz + Math.sin(a) * k],
              [0.12 * Math.cos(a), 0.05, 0.12 * Math.sin(a)],
              [0, 0.15, 0],
              [-0.09 * Math.sin(a), 0, 0.09 * Math.cos(a)],
              GOLD,
            );
          }
        g.lathe(
          cx,
          cz,
          [
            [0.05, 82.2],
            [0.3, 82.55],
            [0.3, 82.75],
            [0.08, 83.05],
            [0.05, 83.9],
            [0.005, 84.5],
          ],
          8,
          GOLD,
        );
        R.push(Object.assign(g.end(), { name: 'crockets' }));
      }
      /* pierced parapet between the turrets */
      if (!lite)
        four(A, A).forEach((w) => {
          const W = new Wall(null, w.F, 1);
          for (let i = 0; i < 3; i++) {
            const m = new Mesh('stone'),
              a = mix(-4.7, 4.7, i / 3),
              b = mix(-4.7, 4.7, (i + 1) / 3),
              c = mul(HON, 0.98);
            rods(
              m,
              W,
              [
                [a, 72.85],
                [b, 72.85],
              ],
              0.42,
              0.24,
              0.42,
              c,
            );
            rods(
              m,
              W,
              [
                [a, 74.25],
                [b, 74.25],
              ],
              0.42,
              0.26,
              0.46,
              mul(HON, 1.06),
            );
            for (let j = 0; j < 4; j++) {
              const x = mix(a, b, (j + 0.5) / 4),
                h = (b - a) / 8,
                L = ogive(x - h, x + h, 73.4, 3);
              rods(m, W, L, 0.42, 0.13, 0.22, c);
              rods(
                m,
                W,
                L.map(([p, v]) => [2 * x - p, v]),
                0.42,
                0.13,
                0.22,
                c,
              );
              rods(
                m,
                W,
                [
                  [x - h, 72.9],
                  [x - h, 73.5],
                ],
                0.42,
                0.18,
                0.26,
                c,
              );
            }
            R.push(Object.assign(m.end(), { name: 'parapet' }));
          }
        });
      /* spire */
      {
        const y0 = 72.6,
          y1 = 92.6,
          r = (y) => 0.22 + 5.55 * Math.pow(clamp(1 - (y - y0) / (y1 - y0), 0, 1), 1.12),
          T = new Tiles(null, [0.16, 0.11, 0.07]),
          n = lite ? 3 : 16,
          P = (j, y, k = 0) => [
            Math.cos((j / 8 + 1 / 16) * TAU) * (r(y) - k),
            y,
            Math.sin((j / 8 + 1 / 16) * TAU) * (r(y) - k),
          ];
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < n; i++) {
            const a = mix(y0, y1, i / n),
              b = mix(y0, y1, (i + 1) / n),
              m = lite || i > 11 ? 1 : i > 6 ? 2 : 3,
              gd = !lite && (i === 5 || i === 11);
            for (let k = 0; k < m; k++) {
              const q = (t, y, e) => lerp3(P(j + 1, y, e), P(j, y, e), t),
                f = k / m,
                g = (k + 1) / m;
              T.add(
                [q(f, a, 0), q(g, a, 0), q(g, b, 0), q(f, b, 0)],
                gd ? mul(GOLD, 0.75) : mul(LEAD, 0.8 + 0.45 * hashI(i * 3 + k, j, 4)),
                {
                  w: [
                    q(f, a, Math.min(0.5, r(a) * 0.7)),
                    q(g, a, Math.min(0.5, r(a) * 0.7)),
                    q(g, b, Math.min(0.5, r(b) * 0.7)),
                    q(f, b, Math.min(0.5, r(b) * 0.7)),
                  ],
                },
              );
            }
          }
        if (lite) far.push(plain(T));
        else
          R.push(
            ...frac(T, 62, {
              seed: 5,
              warp: 0.7,
              wf: 0.6,
              rough: 0.12,
              cut: 0.7,
              kind: 'tile',
              brk: [0.24, 0.16, 0.09],
              fix: false,
              name: 'spire',
            }),
          );
        const g = new Mesh('gold');
        g.lathe(
          0,
          0,
          [
            [0.2, 92.0],
            [0.5, 92.5],
            [0.46, 92.75],
            [0.2, 92.95],
            [0.14, 93.4],
            [0.52, 93.75],
            [0.6, 94.1],
            [0.5, 94.45],
            [0.12, 94.75],
            [0.07, 95.4],
            [0.01, 96.6],
          ],
          10,
          GOLD,
        );
        if (!lite)
          for (const [x, z] of [
            [1, 0],
            [0, 1],
          ])
            g.bar([-0.75 * x, 95.35, -0.75 * z], [0.75 * x, 95.35, 0.75 * z], 0.12, 0.12, GOLD);
        if (lite) far.push(g.end());
        else {
          R.push(Object.assign(g.end(), { name: 'finial' }));
          /* ribs with crockets */
          for (let j = 0; j < 8; j++)
            for (let i = 0; i < 3; i++) {
              const m = new Mesh('gold'),
                a = mix(y0 + 0.4, y1 - 0.6, i / 3),
                b = mix(y0 + 0.4, y1 - 0.6, (i + 1) / 3),
                K = 3;
              for (let k = 0; k < K; k++)
                m.bar(P(j, mix(a, b, k / K), -0.04), P(j, mix(a, b, (k + 1) / K), -0.04), 0.24, 0.24, mul(GOLD, 0.8));
              for (let k = 0; k < 3; k++) {
                const y = mix(a, b, (k + 0.5) / 3),
                  c = P(j, y, -0.3),
                  t = (j / 8 + 1 / 16) * TAU,
                  s = 0.2;
                m.box(
                  c,
                  [s * Math.cos(t), s * 0.5, s * Math.sin(t)],
                  [0, s * 0.9, 0],
                  [-s * 0.6 * Math.sin(t), 0, s * 0.6 * Math.cos(t)],
                  GOLD,
                );
              }
              R.push(Object.assign(m.end(), { name: 'rib' }));
            }
        }
        /* dormers: four large, four small above */
        for (const [y, s, f, k] of [
          [74.4, 1.0, 0, 4],
          [81.6, 0.6, Math.PI / 4, 4],
        ])
          for (let j = 0; j < k; j++) {
            const m = new Mesh('stone'),
              t = (j / k) * TAU + f,
              d = [Math.cos(t), 0, Math.sin(t)],
              e = [-d[2], 0, d[0]],
              ro = r(y) * Math.cos(Math.PI / 8) + 0.25,
              q = (x, v, z) => [d[0] * (ro + z) + e[0] * x, y + v, d[2] * (ro + z) + e[2] * x],
              H = [
                [-1.05, 0],
                [1.05, 0],
                [1.05, 2.5],
                [0, 4.4],
                [-1.05, 2.5],
              ].map(([x, v]) => [x * s, v * s]),
              A_ = H.map(([x, v]) => q(-x, v, 0)),
              B_ = H.map(([x, v]) => q(-x, v, -2.4 * s - 0.6));
            m.poly(A_, HON).poly(B_.slice().reverse(), HON);
            for (let i = 0; i < 5; i++) {
              const n2 = (i + 1) % 5;
              m.quad(A_[n2], A_[i], B_[i], B_[n2], i === 2 || i === 3 ? LEAD : HON);
            }
            const O2 = [
              [-0.55, 0.5],
              [0.55, 0.5],
              [0.55, 2.2],
              [0.32, 2.75],
              [0, 3.15],
              [-0.32, 2.75],
              [-0.55, 2.2],
            ].map(([x, v]) => q(-x * s, v * s, 0.03));
            m.poly(O2, [0.03, 0.03, 0.035]);
            if (!lite) {
              rods(
                m,
                { F: (u, v, z) => q(-u, v, z) },
                [
                  [0, 0.5 * s],
                  [0, 2.9 * s],
                ],
                0.06,
                0.12 * s,
                0.1,
                HON,
              );
              for (const sd of [-1, 1])
                m.bar(q(sd * 1.2 * s, 2.3 * s, 0.06), q(0, 4.6 * s, 0.06), 0.2 * s, 0.3, mul(HON, 1.05), d);
              m.lathe(
                q(0, 0, 0)[0],
                q(0, 0, 0)[2],
                [
                  [0.06, y + 4.4 * s],
                  [0.2 * s, y + 4.75 * s],
                  [0.04, y + 5.1 * s],
                  [0.01, y + 5.8 * s],
                ],
                6,
                GOLD,
              );
              R.push(Object.assign(m.end(), { name: 'dormer' }));
            } else far.push(m.end());
          }
      }
      if (lite) return join(far);
      /* inside: floors, and in the belfry a frame with one great and four small bells */
      for (const y of [13.9, 22.4, 30.6, 38.8, 48.2, 60.9, 71.5]) {
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const m = new Mesh('stone'),
            e = 4.95,
            t = 1.1;
          m.bx((sx * e) / 2, y, (sz * (e + t)) / 2, e, 0.42, e - t, [0.4, 0.34, 0.25]);
          m.bx((sx * (e + t)) / 2, y, (sz * t) / 2, e - t, 0.42, t, [0.4, 0.34, 0.25]);
          R.push(Object.assign(m.end(), { name: 'floor' }));
        }
      }
      const fr = [0.045, 0.05, 0.055];
      R.push(
        ...winding(0, 0, 0.45, 48.3, () => 1.04, 5.4, 0, [0.3, 0.29, 0.27], 'stone'),
        ...winding(3.7, 3.7, 48.45, 60.6, () => 0.95, 4.1, 0, [0.12, 0.13, 0.14]),
      );
      for (const [i, y] of [13.9, 22.4, 30.6, 38.8].entries()) {
        const f = y + 0.21,
          a = (i * Math.PI) / 2;
        R.push(
          showcase(3 * Math.cos(a), f, 3 * Math.sin(a), a, i),
          bench(3.2 * Math.cos(a + 2.2), f, 3.2 * Math.sin(a + 2.2), a + 2.2),
          showcase(3.1 * Math.cos(a + 3.9), f, 3.1 * Math.sin(a + 3.9), a + 3.9, i + 1),
        );
      }
      {
        /* clock room: the going train in its iron frame, bevel wheels in the middle with a shaft to every dial, fly fan, cabinets */
        const f = 48.41,
          BR2 = [0.5, 0.34, 0.1],
          put = (m, n) => R.push(named(m, n, false));
        const m = new Mesh('metal');
        for (const x of [-1.7, 1.7]) for (const z of [-3.7, -2.3]) m.bx(x, f + 0.75, z, 0.16, 1.5, 0.16, fr);
        for (const z of [-3.7, -2.3]) for (const y of [0.12, 1.42]) m.bx(0, f + y, z, 3.6, 0.18, 0.16, fr);
        for (const x of [-1.7, 1.7])
          m.bx(x, f + 1.42, -3, 0.16, 0.18, 1.5, fr).bx(x, f + 0.12, -3, 0.16, 0.18, 1.5, fr);
        put(m, 'clock frame');
        for (const [x, r, n, y] of [
          [-1.0, 0.62, 22, 0.85],
          [0.05, 0.42, 16, 0.95],
          [0.85, 0.3, 12, 1.05],
          [1.3, 0.22, 10, 0.75],
        ]) {
          const g = new Mesh('metal');
          gear(g, [x, f + y, -2.62], [0, 0, 1], r, 0.09, n, BR2);
          g.bar([x, f + y, -3.8], [x, f + y, -2.2], 0.09, 0.09, mul(fr, 1.5), [0, 1, 0]);
          put(g, 'gear');
        }
        const d = new Mesh('metal');
        d.tube(
          [
            [-1.2, f + 0.62, -3.25],
            [1.2, f + 0.62, -3.25],
          ],
          0.3,
          10,
          [0.36, 0.25, 0.12],
        );
        put(d, 'drum');
        const Yd = DY;
        const v = new Mesh('metal');
        v.bar([0, f + 1.4, -2.75], [0, Yd - 0.5, -0.4], 0.1, 0.1, mul(fr, 2)).bx(0, Yd, 0, 0.5, 0.7, 0.5, fr);
        gear(v, [0, Yd - 0.42, 0], [0, 1, 0], 0.5, 0.1, 18, BR2);
        put(v, 'gear box');
        for (const [x, z] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const g = new Mesh('metal');
          g.bar([x * 0.24, Yd, z * 0.24], [x * 6.4, Yd, z * 6.4], 0.12, 0.12, mul(fr, 2.2));
          gear(g, [x * 0.45, Yd, z * 0.45], [x, 0, z], 0.4, 0.08, 14, BR2);
          put(g, 'shaft');
        }
        const p = new Mesh('metal');
        p.bar([0, f + 0.55, -4.2], [0, 42.6, -4.2], 0.07, 0.07, mul(fr, 2)).tube(
          [
            [0, 42.2, -4.2],
            [0, 43.3, -4.2],
          ],
          0.26,
          10,
          BR2,
        );
        put(p, 'pendulum');
        R.push(chest(-3.7, f, 2.6, 0), showcase(3.9, f, -1.2, 0, 1), bench(-3.9, f, -0.6, 0));
      }
      for (const s of [-1, 1]) {
        const m = new Mesh('metal');
        for (const z of [-3.2, 3.2]) m.bar([s * 2.6, 61.1, z], [s * 2.2, 69.6, z * 0.9], 0.36, 0.36, fr);
        m.bar([s * 2.6, 61.4, -3.2], [s * 2.2, 69.4, 2.9], 0.2, 0.2, fr)
          .bar([s * 2.6, 61.4, 3.2], [s * 2.2, 69.4, -2.9], 0.2, 0.2, fr)
          .bar([s * 2.2, 69.6, -3.2], [s * 2.2, 69.6, 3.2], 0.4, 0.5, fr);
        R.push(Object.assign(m.end(), { name: 'bell frame' }));
      }
      const bell = (x, y, z, s) => {
        const m = new Mesh('metal'),
          c = [0.2, 0.135, 0.055],
          L = [
            [0.3, 2.05],
            [0.62, 1.95],
            [0.72, 1.7],
            [0.78, 1.1],
            [0.9, 0.62],
            [1.18, 0.2],
            [1.36, 0],
            [1.28, -0.03],
            [1.08, 0.2],
            [0.8, 0.62],
            [0.68, 1.1],
            [0.6, 1.72],
            [0.02, 1.8],
          ].map(([r, h]) => [r * s, y + h * s]);
        m.lathe(x, z, L.reverse(), 18, (i) => mul(c, 0.8 + 0.3 * ((i * 7) % 3)));
        m.bx(x, y + 2.3 * s, z, 0.5 * s, 0.6 * s, 0.5 * s, fr);
        m.bx(x, y + 2.7 * s, z, 1.6 * s, 0.35 * s, 0.4 * s, [0.12, 0.075, 0.04]);
        m.lathe(
          x,
          z,
          [
            [0.05, y - 0.1 * s],
            [0.17 * s, y],
            [0.17 * s, y + 0.25 * s],
            [0.06 * s, y + 0.4 * s],
            [0.05 * s, y + 1.75 * s],
          ],
          8,
          fr,
        );
        R.push(Object.assign(m.end(), { name: 'bell' }));
      };
      bell(0, 65.9, 0, 1.35);
      for (const [x, z, s] of [
        [-3.4, -2.2, 0.6],
        [3.4, -2.2, 0.52],
        [3.4, 2.2, 0.66],
        [-3.4, 2.2, 0.46],
      ])
        bell(x, 66.9, z, s);
      return R;
    };
    Lm.K.clock = {
      w: 17,
      d: 21,
      h: 96.6,
      base: 'ground',
      flood: true,
      /* the eight hands are pieces 0 to 7 and point to twelve: turn a piece by -2 PI t about its axis (which points out of the dial)
         through its pivot; t is the share of a full round, clockwise seen from the street */
      hands: HANDS,
      emit: [
        ...HANDS.filter((h) => !h.minute).map((h) => [
          h.pivot[0] + h.axis[0] * 1.6,
          DY,
          h.pivot[2] + h.axis[2] * 1.6,
          1,
          0.9,
          0.66,
          5,
        ]),
        [0, 64.5, 0, 0.75, 1, 0.72, 2.2],
      ],
      build() {
        return { pieces: finer(1.65, () => make(false)), far: make(true), trees: [] };
      },
    };
  }

  /* ================= 5. Concert hall: two flowers of tiled petals round glass bowls, on a granite terrace by the water ================= */
  {
    const GR = [0.36, 0.3, 0.265],
      WT = [0.87, 0.865, 0.83],
      WM = [0.75, 0.75, 0.705],
      CE = [0.36, 0.55, 0.47],
      bkc = [0.05, 0.045, 0.04],
      BZ = [0.42, 0.29, 0.13],
      GL = [0.075, 0.12, 0.13],
      WO = [0.34, 0.185, 0.08],
      Y1 = 4.4,
      Y2 = 8.2;
    /* rounded outline with even spacing: n points of a superellipse */
    const oval = (a, b, n, z0 = 0) => {
      const L = [],
        K = 720,
        D = [0];
      for (let i = 0; i <= K; i++) {
        const t = (i / K) * TAU,
          c = Math.cos(t),
          s = Math.sin(t),
          e = 2 / 2.9;
        L.push([a * Math.sign(c) * Math.abs(c) ** e, z0 + b * Math.sign(s) * Math.abs(s) ** e]);
        if (i) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
      }
      const R = [];
      let k = 0;
      for (let i = 0; i < n; i++) {
        const d = (i / n) * D[K];
        while (D[k + 1] < d) k++;
        const f = (d - D[k]) / (D[k + 1] - D[k] || 1);
        R.push([mix(L[k][0], L[k + 1][0], f), mix(L[k][1], L[k + 1][1], f)]);
      }
      return R;
    };
    /* flowers: centre, foot radius, petals [angle from the back, height, half width, ring] */
    const FL = [
      {
        c: [-21, 6],
        r: 13,
        glass: [15.2, 21],
        P: [
          [0, 49.6, 13.5, 0],
          [50, 42, 12, 0],
          [-52, 40, 12, 0],
          [101, 30, 10.5, 0],
          [-102, 27.5, 10.5, 0],
          [146, 17, 8.4, 0],
          [-147, 15.5, 8.4, 0],
          [25, 33, 11, 1],
          [-27, 35, 11, 1],
          [76, 25, 10, 1],
          [-78, 22.5, 10, 1],
          [124, 15.5, 8, 1],
          [-125, 13.5, 8, 1],
        ],
      },
      {
        c: [38, 0],
        r: 8,
        glass: [9.4, 12],
        P: [
          [-14, 27, 8.6, 0],
          [58, 22, 7.6, 0],
          [-84, 21, 7.6, 0],
          [122, 14, 6.4, 0],
          [-150, 11, 5.8, 0],
          [20, 18, 7, 1],
          [-50, 17.5, 7, 1],
          [92, 12.5, 6, 1],
          [-118, 11.5, 6, 1],
        ],
      },
      {
        c: [50, -15],
        r: 3.6,
        glass: [4.3, 4.6],
        P: [
          [-20, 10.5, 4, 0],
          [70, 8.6, 3.6, 0],
          [-105, 8.2, 3.6, 0],
          [150, 5.6, 3, 0],
          [22, 7, 3.3, 1],
        ],
      },
    ];
    /* a petal: cupped, bulging, pointed. s 0..1 upwards, t -1..1 across, k inwards */
    const petal = (F, [an, H, W, ring], q) => {
      const a = an * DEG,
        d = [Math.sin(a), 0, Math.cos(a)],
        e = [Math.cos(a), 0, -Math.sin(a)],
        r0 = F.r * (ring ? 1.3 : 1),
        B = H * (ring ? 0.27 : 0.235) + F.r * 0.16,
        tw = (hashI(q, 3, 5) - 0.5) * 0.12 * H,
        at = (s, t) => {
          const w =
              W *
              Math.pow(Math.max(0, 1 - Math.pow(s, 2.7)), 0.8) *
              (0.6 + 0.4 * Math.sin(Math.PI * Math.min(0.75, s * 1.15 + 0.12))) *
              1.02,
            x = t * w,
            ro = r0 + B * Math.sin(s * 0.64 * Math.PI) + (ring ? 0.05 * H * s * s : 0),
            Rc = ro * 0.92 + 1.5,
            z = ro - (Rc - Math.sqrt(Math.max(0.01, Rc * Rc - Math.min(x * x, Rc * Rc * 0.8)))),
            y = Y2 - 0.4 + H * (0.94 * s + 0.06 * s * s) - 0.05 * H * s * (1 - s) * t * t * 1.6,
            l = x + tw * s * s;
          return [F.c[0] + d[0] * z + e[0] * l, y, F.c[1] + d[2] * z + e[2] * l];
        },
        nor = (s, t) => {
          const h = 0.004,
            s0 = clamp(s, 0.006, 0.985),
            t0 = clamp(t, -0.99, 0.99),
            u = sub(at(s0 + h, t0), at(s0 - h, t0)),
            v = sub(at(s0, t0 + h), at(s0, t0 - h)),
            n = unit(cross(v, u));
          return dot(n, d) < 0 && s < 0.6 ? mul(n, -1) : n;
        };
      return { at, nor, H, W, d };
    };
    const make = (lite) => {
      const R = [],
        far = [];
      FL.forEach((F, fi) => {
        F.P.forEach((p, q) => {
          const E = petal(F, p, q + fi * 20),
            T = new Tiles(null, [0.46, 0.44, 0.4]),
            ns = lite ? (fi ? 4 : 6) : Math.max(8, Math.round(E.H / 2.0)),
            nt = lite ? (fi === 2 ? 2 : 4) : Math.max(4, Math.round((E.W * 2) / 2.3 / 2) * 2),
            G = [],
            sg = (() => {
              /* outwards is where the back of the cup looks */
              const n = E.nor(0.35, 0);
              return dot(n, E.d) < 0 ? -1 : 1;
            })();
          for (let i = 0; i <= ns; i++) {
            const s = Math.min(0.9985, Math.pow(i / ns, 0.93)),
              L = [];
            for (let j = 0; j <= nt; j++) {
              const t = (j / nt) * 2 - 1,
                P = E.at(s, t),
                n = mul(E.nor(s, t), sg),
                th =
                  mix(1.35, 0.42, s) *
                  (1 - 0.55 * t ** 6) *
                  (0.55 + E.H / 90) *
                  (lite || j === 0 || j === nt ? 1 : j % 2 ? 1.75 : 0.6); /* the inner side is folded into ribs */
              L.push([P, n, add(P, n, -th), s, t]);
            }
            G.push(L);
          }
          for (let i = 0; i < ns; i++)
            for (let j = 0; j < nt; j++) {
              const A = G[i][j],
                B = G[i][j + 1],
                C = G[i + 1][j + 1],
                D = G[i + 1][j];
              /* tiled lids: glossy and matt in chevrons, green towards the foot */
              const s = (A[3] + D[3]) / 2,
                m = Math.abs(j - (nt - 1) / 2),
                g = (i + Math.floor(m)) % 3 === 0,
                gr = clamp(0.9 - s * 2.9 + 0.14 * (hashI(i, j, q) - 0.5), 0, 0.85) ** 1.2,
                c0 = lerp3(g ? WM : WT, CE, gr),
                ci = lerp3([0.7, 0.69, 0.64], [0.4, 0.5, 0.44], gr * 0.8),
                c = mul(c0, 0.95 + 0.09 * hashI(i, j, q + 9)),
                flip = dot(cross(sub(B[0], A[0]), sub(D[0], A[0])), A[1]) < 0,
                put = (V, cc, u, ed) => {
                  const L = flip ? V.slice().reverse() : V,
                    ee = ed && (flip ? [ed[2], ed[1], ed[0], ed[3]] : ed);
                  T.add(
                    L.map((v) => v[0]),
                    cc,
                    { N: L.map((v) => v[1]), n: L[0][1], w: L.map((v) => v[2]), u, e: ee, ec: BZ, ci },
                  );
                },
                rim = [i === 0 ? 1 : 0, j === nt - 1 ? 1 : 0, i === ns - 1 ? 1 : 0, j === 0 ? 1 : 0];
              if (lite) {
                put([A, B, C, D], c, 0, null);
                const I = [A, B, C, D].map((v) =>
                  add(v[0], v[1], Math.abs(v[4]) > 0.99 || v[3] > 0.99 || v[3] === 0 ? 0 : -0.5),
                );
                T.add(flip ? I : I.reverse(), mul(ci, 0.85), { inn: (x) => x });
                continue;
              }
              const u = T.id++,
                mid = [0, 1, 2].map((k) => [0, 1, 2].map((x) => (A[k][x] + B[k][x] + C[k][x] + D[k][x]) / 4)),
                w = Math.max(0.3, len(sub(B[0], A[0]))),
                h = Math.max(0.3, len(sub(D[0], A[0]))),
                k = Math.min(0.42, 0.09 / Math.min(w, h)) * 1.1,
                I = [A, B, C, D].map((v) => [lerp3(v[0], mid[0], k), v[1], v[2]]),
                dk = mul(c, 0.6),
                V = [A, B, C, D];
              if (len(sub(C[0], D[0])) < 0.25) {
                put([A, B, C, D], c, u, rim);
                continue;
              }
              /* a joint all round: strips that end on the same inner points */
              for (let x = 0; x < 4; x++) {
                const y = (x + 1) % 4,
                  L = [V[x], V[y], I[y], I[x]],
                  M = flip ? L.slice().reverse() : L,
                  ee = flip ? [0, 0, rim[x], 0] : [rim[x], 0, 0, 0];
                T.add(
                  M.map((v) => v[0]),
                  dk,
                  { N: M.map((v) => v[1]), n: M[0][1], w: M.map((v) => v[2]), u, e: ee, ec: BZ, ci },
                );
              }
              put(I, c, u, null);
            }
          if (lite) far.push(plain(T));
          else
            R.push(
              ...frac(T, Math.max(4, Math.round((E.H * E.W * 1.45) / 30)), {
                seed: q * 7 + fi * 50 + 3,
                warp: 1.6,
                wf: 0.32,
                rough: 0.16,
                cut: 0.45,
                kind: 'tile',
                brk: [0.5, 0.48, 0.44],
                fix: false,
                name: 'petal',
              }),
            );
        });
        /* glass bowl with bronze ribs */
        const [rg, hg] = F.glass,
          nu = lite ? 14 : fi === 2 ? 16 : fi ? 26 : 36,
          nv = lite ? 3 : fi === 2 ? 3 : fi ? 5 : 7,
          dome = (i, j, k = 0) => {
            const a = (i / nu) * TAU,
              b = (j / nv) * Math.PI * 0.5,
              r = (rg - k) * Math.cos(b) ** 0.82;
            return [F.c[0] + r * Math.cos(a), Y2 + (hg - k) * Math.sin(b), F.c[1] + r * Math.sin(a)];
          },
          TG = new Tiles(null, mul(GL, 0.8));
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const P = [dome(i + 1, j), dome(i, j), dome(i, j + 1), dome(i + 1, j + 1)],
              W = [dome(i + 1, j, 0.14), dome(i, j, 0.14), dome(i, j + 1, 0.14), dome(i + 1, j + 1, 0.14)],
              c = mul(GL, 0.8 + 0.5 * hashI(i, j, fi));
            if (j === nv - 1) TG.add(P.slice(0, 3), c, { w: W.slice(0, 3) });
            else {
              /* two triangles, leaning left and right in turn */
              const f = (i + j) % 2;
              const t = f
                ? [
                    [0, 1, 2],
                    [0, 2, 3],
                  ]
                : [
                    [0, 1, 3],
                    [1, 2, 3],
                  ];
              for (const [x, y, z] of t) TG.add([P[x], P[y], P[z]], c, { w: [W[x], W[y], W[z]] });
            }
          }
        if (lite) far.push(plain(TG));
        else {
          R.push(
            ...frac(TG, fi === 2 ? 8 : fi ? 22 : 44, {
              seed: 60 + fi,
              warp: 0.9,
              wf: 0.5,
              rough: 0,
              cut: 0.6,
              kind: 'glass',
              brk: [0.3, 0.42, 0.42],
              fix: false,
              name: 'glass',
            }),
          );
          const sec = fi === 2 ? 4 : fi ? 8 : 12;
          for (let s = 0; s < sec; s++)
            for (let j0 = 0; j0 < nv; j0 += 2) {
              const m = new Mesh('metal'),
                a = Math.round((s * nu) / sec),
                b = Math.round(((s + 1) * nu) / sec);
              for (let i = a; i < b; i++)
                for (let j = j0; j < Math.min(nv, j0 + 2); j++) {
                  if (i % 2 === 0)
                    m.bar(
                      dome(i, j, -0.12),
                      dome(i, j + 1, -0.12),
                      0.2,
                      0.34,
                      BZ,
                      unit(sub(dome(i, j, -1), dome(i, j))),
                    );
                  if (j)
                    m.bar(
                      dome(i, j, -0.08),
                      dome(i + 1, j, -0.08),
                      0.13,
                      0.24,
                      BZ,
                      unit(sub(dome(i, j, -1), dome(i, j))),
                    );
                }
              R.push(Object.assign(m.end(), { name: 'ribs' }));
            }
          /* the hall itself: a seed of warm wood under the glass, raked seats and a stage inside */
          const TW = new Tiles(null, mul(WO, 0.6)),
            rw = rg * 0.76,
            hw = hg * 0.8,
            K = 28,
            J = 6,
            sd = (i, j, k) => {
              const a = (i / K) * TAU,
                b = (j / J) * Math.PI * 0.5,
                r = (rw - k) * Math.cos(b) ** 0.7;
              return [F.c[0] + r * Math.cos(a), Y2 + (hw - k) * Math.sin(b), F.c[1] + r * Math.sin(a)];
            };
          for (let j = 0; j < J; j++)
            for (let i = 0; i < K; i++) {
              const P = [sd(i + 1, j, 0), sd(i, j, 0), sd(i, j + 1, 0), sd(i + 1, j + 1, 0)],
                W = [sd(i + 1, j, 0.4), sd(i, j, 0.4), sd(i, j + 1, 0.4), sd(i + 1, j + 1, 0.4)],
                n = j === J - 1 ? 3 : 4;
              TW.add(P.slice(0, n), mul(WO, 0.75 + 0.5 * hashI(i, 0, 7)), { w: W.slice(0, n) });
            }
          R.push(
            ...frac(TW, fi === 2 ? 6 : fi ? 14 : 26, {
              seed: 70 + fi,
              sc: [1, 0.6, 1],
              warp: 0.7,
              wf: 0.6,
              rough: 0.1,
              cut: 0.2,
              kind: 'wood',
              brk: [0.42, 0.27, 0.14],
              fix: false,
              name: 'hall',
            }),
          );
          if (fi < 2)
            for (let s = 0; s < 6; s++) {
              const m = new Mesh('wood'),
                st = 6,
                pr = [];
              for (let i = 0; i < st; i++)
                pr.push(
                  [rw * (0.28 + (0.6 * i) / st), Y2 + 0.1 + i * 0.55],
                  [rw * (0.28 + (0.6 * (i + 1)) / st), Y2 + 0.1 + i * 0.55],
                );
              const a0 = 0.15 + s * 0.45,
                a1 = a0 + 0.42,
                q = (v, a) => [F.c[0] + v[0] * Math.cos(a), v[1], F.c[1] + v[0] * Math.sin(a)],
                bt = Y2 - 0.1,
                L = [[pr[0][0], bt], ...pr, [pr[pr.length - 1][0], bt]],
                n = L.length;
              for (let i = 0; i < n; i++) {
                const e = (i + 1) % n;
                m.quad(
                  q(L[i], a1),
                  q(L[e], a1),
                  q(L[e], a0),
                  q(L[i], a0),
                  i === 0 || i >= n - 2 ? WO : i % 2 ? [0.28, 0.045, 0.035] : [0.2, 0.03, 0.025],
                );
              }
              for (let i = 0; i < n - 2; i++)
                m.tri(q(L[n - 1], a0), q(L[i], a0), q(L[i + 1], a0), WO).tri(
                  q(L[n - 1], a1),
                  q(L[i + 1], a1),
                  q(L[i], a1),
                  WO,
                );
              R.push(Object.assign(m.end(), { name: 'seats' }));
              for (let i = 0; i < st; i++) {
                const r = rw * (0.28 + (0.6 * (i + 0.42)) / st),
                  k = Math.max(2, Math.floor((r * 0.4) / 0.72)),
                  c = i % 2 ? [0.34, 0.04, 0.03] : [0.42, 0.055, 0.035],
                  o = new Mesh('cloth');
                for (let j = 0; j < k; j++) {
                  const a = mix(a0, a1, (j + 0.5) / k),
                    u = [Math.cos(a), 0, Math.sin(a)],
                    t = [-u[2], 0, u[0]],
                    p = [F.c[0] + r * u[0], Y2 + 0.1 + i * 0.55, F.c[1] + r * u[2]];
                  if (hashI(j, i, fi + 4) < 0.6) PP.push([p[0], p[1], p[2], a + Math.PI, 0, 0]);
                  o.box(add(p, [0, 0.24, 0]), mul(u, 0.24), [0, 0.24, 0], mul(t, 0.27), c).box(
                    add(add(p, u, 0.29), [0, 0.52, 0]),
                    mul(u, 0.05),
                    [0, 0.52, 0],
                    mul(t, 0.27),
                    mul(c, 0.8),
                  );
                }
                R.push(named(o, 'seat row', false));
              }
            }
          if (fi < 2) {
            /* the stage opposite: boards in five wedges, a grand piano, desks and chairs, canopy of reflectors, organ pipes */
            const c = [F.c[0], F.c[1]],
              ys = Y2 + 0.95,
              q = (r, a, y) => [c[0] + r * Math.cos(a), y, c[1] + r * Math.sin(a)];
            for (let s = 0; s < 5; s++) {
              const m = new Mesh('wood'),
                r = rw * 0.84,
                a0 = Math.PI + 0.12 + (s * (Math.PI - 0.24)) / 5,
                a1 = a0 + (Math.PI - 0.24) / 5,
                am = (a0 + a1) / 2,
                L = [q(rw * 0.04, Math.PI * 1.5, ys), q(r, a0, ys), q(r, am, ys), q(r, a1, ys)],
                B = L.map((v) => [v[0], Y2 - 0.1, v[2]]);
              m.poly(L.slice().reverse(), [0.4, 0.25, 0.12]).poly(B, WO);
              for (let i = 0; i < 4; i++) m.quad(L[i], L[(i + 1) % 4], B[(i + 1) % 4], B[i], mul(WO, 0.8));
              R.push(named(m, 'stage', false));
            }
            const st = fi ? 0.62 : 1;
            {
              const m = new Mesh('wood'),
                p = q(rw * 0.3, Math.PI * 1.42, ys),
                bk = [0.018, 0.017, 0.018],
                O = [
                  [-0.75, -0.7],
                  [0.75, -0.7],
                  [0.75, 0.3],
                  [0.3, 1.3],
                  [-0.3, 1.5],
                  [-0.75, 1.1],
                ];
              for (const [y0, y1, k] of [
                [0.68, 1.0, 1],
                [1.5, 1.53, 1],
              ]) {
                const A = O.map(([x, z]) => [p[0] + x * k, p[1] + y0, p[2] - z * k]),
                  B = A.map((v) => [v[0], p[1] + y1, v[2]]);
                m.poly(A.slice().reverse(), bk).poly(B, bk);
                for (let i = 0; i < 6; i++) m.quad(A[i], A[(i + 1) % 6], B[(i + 1) % 6], B[i], bk);
              }
              for (const [x, z] of [
                [-0.6, 0.5],
                [0.6, 0.5],
                [-0.1, -1.2],
              ])
                m.bx(p[0] + x, p[1] + 0.34, p[2] + z, 0.1, 0.68, 0.1, bk);
              m.bx(p[0] + 0.7, p[1] + 1.25, p[2] - 0.2, 0.05, 0.5, 0.05, bk)
                .bx(p[0], p[1] + 0.76, p[2] + 0.82, 1.3, 0.05, 0.22, [0.7, 0.68, 0.62])
                .bx(p[0], p[1] + 0.24, p[2] + 1.35, 0.7, 0.48, 0.35, bk);
              R.push(named(m, 'piano', false));
            }
            for (let i = 0; i < (fi ? 5 : 12); i++) {
              const a = Math.PI + 0.35 + (i % 6) * ((Math.PI - 0.7) / (fi ? 4 : 5)),
                p = q(rw * (i < 6 ? 0.58 : 0.74) * (fi ? 0.95 : 1), a, ys);
              PP.push([p[0], p[1], p[2], a + Math.PI, 3, 0]);
              R.push(
                thing('wood', 'desk', p[0], p[1], p[2], a + Math.PI, [
                  [0, 0.24, 0, 0.44, 0.06, 0.44, bkc],
                  [-0.2, 0.62, 0, 0.05, 0.5, 0.44, bkc],
                  [0, 0.12, 0.18, 0.4, 0.24, 0.05, bkc],
                  [0, 0.12, -0.18, 0.4, 0.24, 0.05, bkc],
                  [0.75, 0.55, 0, 0.05, 1.1, 0.05, bkc],
                  [0.72, 1.12, 0, 0.06, 0.32, 0.5, [0.62, 0.6, 0.54]],
                ]),
              );
            }
            for (let i = 0; i < (fi ? 3 : 6); i++) {
              const p = q(rw * 0.42, Math.PI + 0.4 + i * (fi ? 1.1 : 0.47), Y2 + hw * (0.62 + 0.04 * (i % 2)));
              R.push(
                thing('wood', 'reflector', p[0], p[1], p[2], i, [
                  [0, 0, 0, 1.9 * st, 0.12, 2.6 * st, [0.5, 0.33, 0.17]],
                  [0.8 * st, 1.2, 0, 0.05, 2.4, 0.05, GRY],
                  [-0.8 * st, 1.2, 0, 0.05, 2.4, 0.05, GRY],
                ]),
              );
            }
            for (let i = 0; i < (fi ? 2 : 4); i++) {
              const a = Math.PI * 1.5 + (i - (fi ? 0.5 : 1.5)) * 0.2,
                m = new Mesh('metal');
              for (let j = 0; j < 5; j++) {
                const p = q(rw * 0.9, a + (j - 2) * 0.036, ys + 0.6),
                  h = (4.2 + 2.4 * Math.sin(((i * 5 + j) / (fi ? 9 : 19)) * Math.PI)) * st;
                m.tube([p, [p[0], p[1] + h, p[2]]], 0.13 * st, 6, [0.5, 0.47, 0.4]);
              }
              R.push(named(m, 'pipes', false));
            }
            /* foyer between the wooden bowl and the glass */
            const rf = (rw + rg) / 2;
            for (let i = 0; i < (fi ? 6 : 12); i++) {
              const a = 0.3 + (i / (fi ? 6 : 12)) * TAU,
                p = q(rf, a, Y2 + 0.02);
              if (i % 3 === 0) {
                who(p[0], p[1], p[2], a, 0.85, 0.4, Math.PI, 4);
                who(p[0], p[1], p[2], a, 0.9, -0.5, Math.PI, 4);
              } else if (i % 3 === 2) who(p[0], p[1], p[2], a, 1, 1.4, Math.PI / 2, 2, 5);
              R.push(
                i % 3 === 0
                  ? thing('wood', 'bar', p[0], p[1], p[2], a, [
                      [0, 0.52, 0, 0.6, 1.04, 2.6, [0.3, 0.17, 0.08]],
                      [0, 1.07, 0, 0.8, 0.06, 2.8, [0.06, 0.05, 0.05]],
                      [-0.1, 1.25, 0.6, 0.2, 0.3, 0.5, BZ],
                    ])
                  : i % 3 === 1
                    ? bench(p[0], p[1], p[2], a, [0.34, 0.05, 0.035], 2, 'cloth')
                    : thing('cloth', 'plant', p[0], p[1], p[2], a, [
                        [0, 0.3, 0, 0.6, 0.6, 0.6, [0.5, 0.48, 0.44]],
                        [0, 1.1, 0, 0.9, 1, 0.9, [0.07, 0.17, 0.045]],
                        [0.1, 1.8, 0.1, 0.6, 0.6, 0.6, [0.09, 0.2, 0.05]],
                      ]),
              );
            }
          }
        }
      });
      /* ---------- terrace ---------- */
      const N = lite ? 36 : 108,
        L1 = oval(75, 45, N, 3),
        L2 = oval(64, 35.5, N, 4.5);
      const wall = (L, y0, y1, bat, th, name, n, seed) => {
        const T = new Tiles(null, mul(GR, 0.7)),
          cx = [0, 0];
        for (const p of L) {
          cx[0] += p[0] / L.length;
          cx[1] += p[1] / L.length;
        }
        const M = L.length,
          no = L.map((p, i) => {
            const a = L[(i + M - 1) % M],
              b = L[(i + 1) % M],
              v = unit([b[1] - a[1], 0, a[0] - b[0]]);
            return [v[0], v[2]];
          }),
          rows = lite ? 1 : Math.round((y1 - y0) / 1.05),
          at = (i, y, k) => {
            const f = Math.floor(i),
              g = i - f,
              p = L[((f % M) + M) % M],
              q = L[(f + 1) % M],
              m = no[((f % M) + M) % M],
              o = no[(f + 1) % M],
              e = k + bat * (1 - (y - y0) / (y1 - y0));
            return [mix(p[0], q[0], g) + mix(m[0], o[0], g) * e, y, mix(p[1], q[1], g) + mix(m[1], o[1], g) * e];
          };
        for (let r = 0; r < rows; r++)
          for (let i = 0; i < M; i++) {
            const o = lite ? 0 : r % 2 ? 0.5 : 0,
              a = i + o,
              b = i + 1 + o,
              u = mix(y0, y1, r / rows),
              v = mix(y0, y1, (r + 1) / rows),
              /* the line between two courses carries the joints of both */
              top = lite || r === rows - 1 ? [] : [a + 0.5],
              bot = lite || r === 0 ? [] : [a + 0.5],
              Q = [[b, u], ...bot.map((x) => [x, u]), [a, u], [a, v], ...top.map((x) => [x, v]), [b, v]],
              c = mul(GR, 0.8 + 0.4 * hashI(i, r, seed)),
              P = Q.map(([x, y]) => at(x, y, 0)),
              W = Q.map(([x, y]) => at(x, y, -th));
            if (lite) T.add(P, c, { w: W });
            else T.rock(P, c, { w: W, j: 0.05, dk: 0.5 });
          }
        if (lite) far.push(plain(T));
        else R.push(...frac(T, n, { seed, warp: 1.3, wf: 0.4, rough: 0.2, cut: 0.3, brk: mul(GR, 1.05), name }));
        return at;
      };
      wall(L1, 0, Y1, 0.7, 1.7, 'quay wall', 62, 81);
      wall(L2, Y1, Y2, 0.25, 1.5, 'terrace wall', 46, 82);
      /* paving: a grid of granite slabs trimmed by the edge of the terrace, with paler bands */
      const pave = (A, hole, y, n, seed) => {
        const T = new Tiles(null, mul(GR, 0.7)),
          M = A.length,
          g = lite ? 16 : 3.6,
          at = (L, x, z) => {
            for (let i = 0; i < L.length; i++) {
              const p = L[i],
                q = L[(i + 1) % L.length];
              if ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]) < 0) return false;
            }
            return true;
          };
        for (let ix = -Math.ceil(76 / g); ix < 76 / g; ix++)
          for (let iz = -Math.ceil(50 / g); iz < 52 / g; iz++) {
            const x0 = ix * g,
              z0 = iz * g;
            let P = [
              [x0, z0],
              [x0 + g, z0],
              [x0 + g, z0 + g],
              [x0, z0 + g],
            ];
            const k = P.filter((q) => at(A, q[0], q[1])).length;
            if (k === 0 && !at(A, x0 + g / 2, z0 + g / 2) && !lite) continue;
            if (hole && P.every((q) => at(hole, q[0], q[1]))) continue;
            if (k < 4)
              for (let i = 0; i < M && P.length > 2; i++) {
                const p = A[i],
                  q = A[(i + 1) % M],
                  f = (v) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]),
                  O2 = [];
                for (let j = 0; j < P.length; j++) {
                  const u = P[j],
                    v = P[(j + 1) % P.length],
                    fu = f(u),
                    fv = f(v);
                  if (fu >= 0) O2.push(u);
                  if (fu >= 0 !== fv >= 0) O2.push([mix(u[0], v[0], fu / (fu - fv)), mix(u[1], v[1], fu / (fu - fv))]);
                }
                P = O2;
              }
            if (P.length < 3) continue;
            const band = ix % 5 === 0 || iz % 5 === 0,
              c = mul(band ? [0.5, 0.455, 0.405] : [0.4, 0.35, 0.312], 0.9 + 0.17 * hashI(ix, iz, seed)),
              Q = P.map((q) => [q[0], y, q[1]]).reverse(),
              W = Q.map((q) => [q[0], y - 0.55, q[2]]);
            T.add(Q, c, { w: W, n: [0, 1, 0] }); /* no fine joints: they would shimmer from the air */
          }
        if (lite) far.push(plain(T));
        else
          R.push(...frac(T, n, { seed, warp: 1.4, wf: 0.3, rough: 0.1, cut: 0.2, brk: GR, fix: true, name: 'paving' }));
      };
      pave(L1, L2, Y1, 40, 91);
      pave(L2, null, Y2, 60, 92);
      {
        /* fill under the terraces: stays */
        const m = new Mesh('earth', true),
          A = L1.filter((_, i) => i % 3 === 0),
          B = L2.filter((_, i) => i % 3 === 0),
          K = A.length,
          c = [0.2, 0.17, 0.14],
          sc = (L, f, y) => L.map((p) => [p[0] * f, y, 4 + (p[1] - 4) * f]);
        if (!lite) {
          for (const [L, f, y0, y1] of [
            [A, 0.965, 0, Y1 - 0.6],
            [B, 0.95, Y1 - 0.6, Y2 - 0.6],
          ]) {
            const p = sc(L, f, y0),
              q = sc(L, f, y1);
            for (let i = 0; i < K; i++) {
              const j = (i + 1) % K;
              m.quad(p[j], p[i], q[i], q[j], c);
              m.tri([0, y1, 4], q[j], q[i], c);
              m.tri([0, y0, 4], p[i], p[j], c);
            }
          }
          R.push(Object.assign(m.end(), { name: 'fill' }));
        }
      }
      /* the great stair to the water, in three flights, and the one between the terraces */
      const stair = (x0, x1, z0, z1, y0, y1, n, bays, name) => {
        for (let b = 0; b < (lite ? 1 : bays); b++) {
          const m = new Mesh('stone', y0 < 1),
            a = mix(x0, x1, lite ? 0 : b / bays),
            e = mix(x0, x1, lite ? 1 : (b + 1) / bays),
            S = lite ? 3 : n;
          for (let i = 0; i < S; i++) {
            const za = mix(z0, z1, i / S),
              zb = mix(z0, z1, (i + 1) / S),
              ya = mix(y0, y1, i / S),
              yb = mix(y0, y1, (i + 1) / S),
              c = mul([0.42, 0.37, 0.33], 0.88 + 0.22 * hashI(i, b, 6));
            m.quad([e, ya, za], [a, ya, za], [a, yb, za], [e, yb, za], mul(c, 0.7));
            m.quad([e, yb, za], [a, yb, za], [a, yb, zb], [e, yb, zb], c);
            for (const [x, f] of [
              [a, 0],
              [e, 1],
            ]) {
              const Q = [
                [x, y0 - 0.3, za],
                [x, y0 - 0.3, zb],
                [x, yb, zb],
                [x, yb, za],
              ];
              m.poly(f ? Q.reverse() : Q, mul(c, 0.8));
            }
          }
          m.quad([a, y0 - 0.3, z1], [e, y0 - 0.3, z1], [e, y1, z1], [a, y1, z1], GR);
          m.quad([a, y0 - 0.3, z1], [a, y0 - 0.3, z0], [e, y0 - 0.3, z0], [e, y0 - 0.3, z1], GR);
          m.quad([e, y0 - 0.3, z0], [a, y0 - 0.3, z0], [a, y0, z0], [e, y0, z0], GR);
          (lite ? far : R).push(Object.assign(m.end(), { name }));
        }
      };
      stair(-30, 22, -51.5, -41.6, 0, Y1, 13, 9, 'stair');
      stair(-34, 26, -37.6, -30.4, Y1, Y2, 11, 10, 'stair');
      /* bronze rail with thin posts round both terraces, open at the stairs */
      if (!lite)
        for (const [L, y, xa, xb] of [
          [L1, Y1, -30, 22],
          [L2, Y2, -34, 26],
        ])
          for (let i = 0; i < N; i += 3) {
            const m = new Mesh('metal');
            for (let k = i; k < i + 3; k++) {
              const p = L[k % N],
                q = L[(k + 1) % N];
              if ((p[1] < -25 && p[0] > xa - 1 && p[0] < xb + 1) || (q[1] < -25 && q[0] > xa - 1 && q[0] < xb + 1))
                continue;
              const f = 0.992,
                P = [p[0] * f, y, p[1] * f],
                Q = [q[0] * f, y, q[1] * f];
              m.bar(add(P, [0, 1.12, 0]), add(Q, [0, 1.12, 0]), 0.12, 0.07, BZ);
              m.bar(add(P, [0, 0.6, 0]), add(Q, [0, 0.6, 0]), 0.035, 0.035, BZ).bar(
                add(P, [0, 0.2, 0]),
                add(Q, [0, 0.2, 0]),
                0.035,
                0.035,
                BZ,
              );
              m.bar(P, add(P, [0, 1.12, 0]), 0.07, 0.07, BZ, [1, 0, 0]);
            }
            if (m.n) R.push(Object.assign(m.end(), { name: 'rail' }));
          }
      return lite ? join(far) : R;
    };
    Lm.K.opera = {
      w: 151,
      d: 101,
      h: 58,
      base: 'quay',
      flood: true,
      emit: [
        [-21, 17, 6, 1, 0.7, 0.36, 7],
        [-21, 12, -7, 1, 0.72, 0.4, 3],
        [38, 14, 0, 1, 0.7, 0.36, 3.6],
        [50, 10.5, -15, 1, 0.72, 0.4, 1.6],
        ...oval(66, 37, 20, 4.5).map(([x, z]) => [x, Y2 + 1.2, z, 1, 0.74, 0.44, 0.35]),
      ],
      build() {
        return { pieces: finer(1.75, () => make(false)), far: make(true), trees: [] };
      },
    };
  }

  /* ================= 6. Triumphal arch ================= */
  {
    const HX_ = 23 /* half width */,
      HZ = 11.5,
      LS = [0.58, 0.515, 0.41],
      RW = 7.3 /* half width and spring of the great arch */,
      RS = 20.6,
      SW = 4.1 /* the same for the arch through the sides */,
      SS_ = 13.9,
      Y0 = 1.6,
      Y1 = 33.2 /* below the great cornice */,
      YT = 49.4;
    const lime = (u, v, s = 0) => {
      const k = 0.88 + 0.2 * hashI(Math.round(u * 6), Math.round(v * 6), s) + 0.07 * vn3(u * 0.3, v * 0.3, s, 4),
        g = clamp(vn3(u * 0.9, v * 0.1, s + 1, 6) * 1.7 - 0.5, 0, 1);
      return lerp3(mul(LS, k), [0.2, 0.175, 0.135], g * 0.45);
    };
    /* carved groups: heights over a field, made of soft bodies that overlap. Seven figures, some of them winged, drapery, spears, a rock below */
    const field = (seed, w, h, big = false) => {
      const r = RNG(seed),
        B = [],
        put = (x, y, a, b, t, d, z = 0) => B.push([x, y, a, b, Math.cos(t), Math.sin(t), d, z]);
      /* one figure, s metres for a unit, about two units tall. z: how far it stands out in front of the ground */
      const man = (x, y, s, lean, arm, arm2, wing, robe, d, z) => {
        const L = (u, v) => [
            x + (u * Math.cos(lean) + v * Math.sin(lean)) * s,
            y + (v * Math.cos(lean) - u * Math.sin(lean)) * s,
          ],
          p = (u, v, a, b, t, k, e = 0) => {
            const q = L(u, v);
            put(q[0], q[1], a * s, b * s, t - lean, k * d * s, z + e * d * s);
          },
          limb = (u0, v0, u1, v1, a, k, e) => {
            const l = Math.hypot(u1 - u0, v1 - v0);
            p((u0 + u1) / 2, (v0 + v1) / 2, a, l / 2 + a * 0.6, Math.atan2(u1 - u0, v1 - v0), k, e);
          };
        if (wing)
          for (const e of [-1, 1])
            for (let i = 0; i < 7; i++)
              limb(e * 0.16, 1.46 - 0.05 * i, e * (0.62 + 0.13 * i), 2.35 - 0.2 * i, 0.085, 0.1, 0.02);
        /* legs, one bent forward, or a robe in long folds */
        if (robe)
          for (let i = 0; i < 6; i++)
            limb(-0.13 + i * 0.052, 0.98, -0.34 + i * 0.14, 0.02, 0.07, 0.17 + 0.05 * (i % 2), 0.02);
        else {
          limb(-0.1, 0.95, -0.24, 0.5, 0.105, 0.2, 0);
          limb(-0.24, 0.5, -0.22, 0.02, 0.08, 0.16, 0);
          limb(0.1, 0.95, 0.3, 0.56, 0.11, 0.24, 0.08);
          limb(0.3, 0.56, 0.2, 0.04, 0.08, 0.17, 0.08);
          for (let i = 0; i < 4; i++) limb(-0.2 + i * 0.1, 1.0, -0.26 + i * 0.15, 0.68, 0.06, 0.2, 0.06); /* kilt */
        }
        p(0, 1.0, 0.18, 0.14, 0, 0.22, 0.03);
        p(0, 1.26, 0.21, 0.24, 0, 0.26, 0.04);
        p(0, 1.44, 0.27, 0.12, 0, 0.23, 0.04);
        p(0, 1.6, 0.075, 0.1, 0, 0.15, 0.06);
        p(0, 1.8, 0.115, 0.155, 0.05, 0.22, 0.09);
        p(0, 1.9, 0.14, 0.09, 0, 0.21, 0.07); /* hair or helmet */
        for (const [e, t] of [
          [1, arm],
          [-1, arm2],
        ]) {
          const ex = e * (0.27 + 0.3 * Math.cos(t)),
            ey = 1.46 + 0.3 * Math.sin(t);
          limb(e * 0.25, 1.46, ex, ey, 0.075, 0.17, 0.05);
          limb(ex, ey, ex + e * 0.26 * Math.cos(t + 0.6), ey + 0.3 * Math.sin(t + 0.6), 0.06, 0.15, 0.09);
        }
        /* cloak over the shoulder, blown to one side */
        for (let i = 0; i < 3; i++) limb(-0.22 - 0.05 * i, 1.4, -0.46 - 0.12 * i, 0.72 - 0.12 * i, 0.055, 0.13, 0.0);
      };
      if (big) {
        const s = h * 0.29;
        for (let i = 0; i < 4; i++)
          man(
            (i / 3 - 0.5) * w * 0.74,
            h * 0.2,
            s * 0.92,
            (r() - 0.5) * 0.2,
            0.9 - r() * 1.3,
            -0.9 - r() * 0.3,
            false,
            true,
            0.55,
            0.0,
          );
        for (let i = 0; i < 3; i++)
          man(
            (i - 1) * w * 0.3,
            h * (i === 1 ? 0.1 : 0.05),
            s,
            (i - 1) * -0.12 + (r() - 0.5) * 0.1,
            i === 1 ? 1.15 : 0.2 + r() * 0.7,
            -1.1 + r() * 0.5,
            false,
            r() < 0.35,
            1,
            0.22 * s,
          );
        man(w * 0.02, h * 0.53, s * 0.9, -0.22, 1.05, -0.35, true, true, 0.85, 0.12 * s);
        for (let i = 0; i < 4; i++) {
          const x = (r() - 0.5) * w * 0.86;
          put(x, h * 0.6, 0.07, h * 0.27, (r() - 0.5) * 0.35, 0.14, 0.05);
        }
        for (let i = 0; i < 6; i++)
          put(((i + 0.5) / 6 - 0.5) * w * 0.92, h * 0.02, w * 0.11, h * (0.05 + 0.025 * r()), 0, 0.9, 0.1);
      } else {
        const n = Math.max(2, Math.round(w / (h * 0.42)));
        for (let i = 0; i < n; i++)
          man(
            ((i + 0.5) / n - 0.5) * w * 0.86,
            h * 0.05,
            h * 0.43,
            (r() - 0.5) * 0.24,
            r() * 2 - 0.6,
            -0.9 + r() * 0.8,
            n < 3 && i === 0,
            r() < 0.5,
            1,
            0,
          );
      }
      return (x, y) => {
        /* the highest body wins, with a narrow blend where two meet */
        let m = 0,
          m2 = 0;
        for (const b of B) {
          const u = x - b[0],
            v = y - b[1],
            q = b[2] > b[3] ? b[2] : b[3];
          if (u > q || u < -q || v > q || v < -q) continue;
          const p = (u * b[4] - v * b[5]) / b[2],
            t = (u * b[5] + v * b[4]) / b[3],
            e = 1 - p * p - t * t;
          if (e <= 0) continue;
          const g = b[7] * Math.min(1, e * 6) + b[6] * Math.sqrt(e);
          if (g > m) {
            m2 = m;
            m = g;
          } else if (g > m2) m2 = g;
        }
        const k = 0.12,
          d = m - m2;
        return m2 > 0 && d < k ? m + ((k - d) * (k - d)) / (4 * k) : m;
      };
    };
    const make = (lite) => {
      const R = [],
        far = [];
      const FR = [
        { l: HX_, k: 0 },
        { l: HZ, k: 1 },
        { l: HX_, k: 2 },
        { l: HZ, k: 3 },
      ];
      const Fs = four(HX_, HZ);
      /* ---- the four piers with the two arches cut through: one skin of stone, open passages ---- */
      const V = [];
      for (let i = 0; i <= 10; i++) V.push(mix(Y0, SS_, i / 10));
      const T = new Tiles(null, [0.3, 0.26, 0.2]),
        th = 2.1,
        put = (P, W, c, o) => {
          if (lite || (o && o.flat)) T.add(P, c, { w: W, ...(o || {}) });
          else T.rock(P, c, { w: W, j: 0.05, dk: 0.55, ...(o || {}) });
        };
      /* a wall of level courses with an arched opening: half width l, opening half width r, spring sp, n wedge stones a side, top */
      const front = (TT, F, l, r, sp, n, s, top, t0, rise = 0.16, hc = 1.4) => {
        const R2 = r + (lite ? 0 : Math.min(1.5, r * 0.28)),
          ring = (k, q, sg) => {
            const a = (Math.PI / 2) * (q / n);
            return [sg * k * Math.cos(a), sp + k * Math.sin(a)];
          },
          st = (L, e) => {
            const P = L.map((q) => F(q[0], q[1], 0)),
              w = L.map((q) => F(q[0], q[1], -t0)),
              m = [0, 0];
            for (const q of L) {
              m[0] += q[0] / L.length;
              m[1] += q[1] / L.length;
            }
            const k = lime(m[0], m[1], s);
            if (lite) TT.add(P, k, { w, e });
            else TT.rock(P, k, { w, e, j: 0.05, dk: 0.55 });
          },
          /* where the ring ends at height y */
          xr = (y) => {
            if (y <= sp) return y < sp - 1e-6 ? r : R2;
            for (let q = 0; q < n; q++) {
              const A = ring(R2, q, 1),
                B = ring(R2, q + 1, 1);
              if (y <= B[1] + 1e-9) return mix(A[0], B[0], (y - A[1]) / (B[1] - A[1]));
            }
            return 0;
          };
        const lo = Math.max(1, Math.round((sp - Y0) / hc)),
          hi = lite ? 4 : Math.max(2, Math.round((top - sp) / hc)),
          Y = [];
        for (let q = 0; q < (lite ? 1 : lo); q++) Y.push(mix(Y0, sp, q / (lite ? 1 : lo)));
        for (let q = 0; q <= hi; q++) Y.push(mix(sp, top, q / hi));
        for (let q = 0; q < Y.length - 1; q++) {
          const y0 = Y[q],
            y1 = Y[q + 1],
            low = y1 <= sp + 1e-6,
            full = y0 >= sp + R2 - 1e-6;
          for (const sg of full ? [0] : [1, -1]) {
            const m = lite ? 1 : Math.max(1, Math.round((full ? 2 * l : l - (low ? r : 0)) / 2.3)),
              o = q % 2 ? 0.5 : 0,
              a0 = full ? -l : low ? r : 0,
              X = [];
            for (let x = 0; x <= m + (o ? 1 : 0); x++) X.push(clamp(a0 + ((x - o) * (l - a0)) / m, a0, l));
            const side = full ? [-l, ...X.slice(1, -1), l] : X;
            if (full) {
              for (let x = 0; x < side.length - 1; x++)
                if (side[x + 1] - side[x] > 0.05)
                  st([
                    [side[x], y0],
                    [side[x + 1], y0],
                    [side[x + 1], y1],
                    [side[x], y1],
                  ]);
              continue;
            }
            if (low) {
              for (let x = 0; x < X.length - 1; x++) {
                if (X[x + 1] - X[x] < 0.05) continue;
                const L = [
                  [X[x], y0],
                  [X[x + 1], y0],
                  [X[x + 1], y1],
                  [X[x], y1],
                ];
                if (sg > 0) st(L, [0, 0, 0, x === 0 ? 1 : 0]);
                else
                  st(
                    [
                      [-X[x + 1], y0],
                      [-X[x], y0],
                      [-X[x], y1],
                      [-X[x + 1], y1],
                    ],
                    [0, x === 0 ? 1 : 0, 0, 0],
                  );
              }
              continue;
            }
            /* a course that runs against the ring: its first stone takes up the curve */
            const e0 = xr(y0),
              e1 = Math.max(0, xr(Math.min(y1, sp + R2))),
              far_ = X.filter((x) => x > Math.max(e0, e1) + 0.7),
              x1 = far_.length ? far_[0] : l,
              C = [];
            for (let k = 0; k <= n; k++) {
              const v = ring(R2, k, 1);
              if (v[1] > y0 + 1e-6 && v[1] < y1 - 1e-6) C.push(v);
            }
            const L = [[x1, y1], ...(y1 > sp + R2 ? [[0, y1]] : [[e1, y1]]), ...C.reverse(), [e0, y0], [x1, y0]],
              M =
                sg > 0
                  ? L
                  : [
                      [-x1, y1],
                      [-x1, y0],
                      ...L.slice(1, -1)
                        .map((v) => [-v[0], v[1]])
                        .reverse(),
                    ],
              cc = lime((sg * (e0 + x1)) / 2, (y0 + y1) / 2, s);
            TT.add(
              M.map((v) => F(v[0], v[1], 0)),
              cc,
              { w: M.map((v) => F(v[0], v[1], -t0)), n: unit(cross(sub(F(1, 0, 0), F(0, 0, 0)), [0, 1, 0])) },
            );
            const X2 = [x1, ...far_.slice(1)];
            if (X2[X2.length - 1] < l - 1e-6) X2.push(l);
            for (let x = 0; x < X2.length - 1; x++) {
              if (X2[x + 1] - X2[x] < 0.05) continue;
              st(
                sg > 0
                  ? [
                      [X2[x], y0],
                      [X2[x + 1], y0],
                      [X2[x + 1], y1],
                      [X2[x], y1],
                    ]
                  : [
                      [-X2[x + 1], y0],
                      [-X2[x], y0],
                      [-X2[x], y1],
                      [-X2[x + 1], y1],
                    ],
              );
            }
          }
        }
        /* wedge stones */
        for (let q = 0; q < n; q++)
          for (const sg of [1, -1]) {
            if (lite) {
              /* the inner side of the arch */
              const A = ring(r, q, sg),
                B = ring(r, q + 1, sg),
                L = [F(A[0], A[1], 0), F(B[0], B[1], 0), F(B[0], B[1], -t0), F(A[0], A[1], -t0)];
              TT.add(sg > 0 ? L : L.reverse(), mul(LS, 0.6), { inn: (x) => x });
              continue;
            }
            const L = [ring(r, q, sg), ring(R2, q, sg), ring(R2, q + 1, sg), ring(r, q + 1, sg)],
              Q = sg > 0 ? L : L.slice().reverse(),
              key = q === n - 1;
            TT.rock(
              Q.map((v) => F(v[0], v[1], rise)),
              mul(lime(q * 3 * sg, sp + q, s), key ? 1.12 : 1.06),
              { w: Q.map((v) => F(v[0], v[1], -t0)), j: 0.05, dk: 0.55, e: [0, 1, 0, 1] },
            );
          }
        if (lite)
          for (const sg of [1, -1]) {
            const L = [F(sg * r, Y0, 0), F(sg * r, sp, 0), F(sg * r, sp, -t0), F(sg * r, Y0, -t0)];
            TT.add(sg > 0 ? L : L.reverse(), mul(LS, 0.8), { inn: (x) => x });
          }
      };
      const nA = lite ? 6 : 9;
      front(T, Fs[0].F, HX_, RW, RS, nA, 1, Y1, th);
      front(T, Fs[2].F, HX_, RW, RS, nA, 2, Y1, th);
      front(T, Fs[1].F, HZ, SW, SS_, lite ? 4 : 7, 3, Y1, th);
      front(T, Fs[3].F, HZ, SW, SS_, lite ? 4 : 7, 4, Y1, th);
      if (lite) far.push(plain(T));
      else
        R.push(
          ...frac(T, 250, {
            seed: 21,
            warp: 1.5,
            wf: 0.32,
            rough: 0.3,
            cut: 0.35,
            brk: [0.52, 0.45, 0.35],
            name: 'wall',
          }),
        );
      const TG = 1.7 /* thickness of the walls towards the great passage */,
        ZI = HZ - th,
        XI = HX_ - th;
      /* vaults: the great one along z, the small one along x, with sunk panels and gilded roses */
      const vault = (r, sp, l0, l1, axis, n, m, name, seed) => {
        const TV = new Tiles(null, [0.3, 0.26, 0.2]),
          t2 = 1.9,
          P = (a, z, k) => {
            const x = (r + k) * Math.cos(a),
              y = sp + (r + k) * Math.sin(a);
            return axis ? [z, y, x] : [x, y, z];
          },
          fl = axis ? 1 : 0;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const a0 = Math.PI * (i / n),
              a1 = Math.PI * ((i + 1) / n),
              z0 = mix(l0, l1, j / m),
              z1 = mix(l0, l1, (j + 1) / m),
              c = lime(i * 2, j * 3, seed),
              u = TV.id++,
              am = (a1 - a0) * 0.17,
              zm = (z1 - z0) * 0.17,
              O0 = [
                [a0, z0],
                [a1, z0],
                [a1, z1],
                [a0, z1],
              ],
              O1 = [
                [a0 + am, z0 + zm],
                [a1 - am, z0 + zm],
                [a1 - am, z1 - zm],
                [a0 + am, z1 - zm],
              ],
              Q = (L, ks, cc, wl) => {
                let p = L.map((q, x) => P(q[0], q[1], ks[x])),
                  w = wl.map((q) => P(q[0], q[1], t2));
                /* seen from inside the passage */
                const nn = cross(sub(p[1], p[0]), sub(p[2], p[0])),
                  mid = P((L[0][0] + L[2][0]) / 2, (L[0][1] + L[2][1]) / 2, 0),
                  inw = axis ? [0, sp - mid[1], -mid[2]] : [-mid[0], sp - mid[1], 0];
                if (dot(nn, inw) < 0) {
                  p = p.reverse();
                  w = w.reverse();
                }
                TV.add(p, cc, { u, w });
              };
            void fl;
            if (lite) {
              Q(O0, [0, 0, 0, 0], mul(c, 0.8), O0);
              continue;
            }
            for (let x = 0; x < 4; x++) {
              const y = (x + 1) % 4;
              Q([O0[x], O0[y], O1[y], O1[x]], [0, 0, 0, 0], mul(c, 1.03), [O0[x], O0[y], O0[y], O0[x]]);
              Q([O1[x], O1[y], O1[y], O1[x]], [0, 0, 0.42, 0.42], mul(c, 0.72), [O0[x], O0[y], O0[y], O0[x]]);
            }
            Q(O1, [0.42, 0.42, 0.42, 0.42], mul(c, 0.62), O0);
            /* rose */
            const ac = (a0 + a1) / 2,
              zc = (z0 + z1) / 2,
              s = 0.26 * (z1 - z0),
              q = (x, y, k) => P(ac + (x * s) / r, zc + y * s, k),
              pk = q(0, 0, 0.12);
            for (let x = 0; x < 8; x++) {
              const e = (x + 1) % 8,
                f = (k) =>
                  q(Math.cos((k / 8) * TAU) * (k % 2 ? 0.55 : 1), Math.sin((k / 8) * TAU) * (k % 2 ? 0.55 : 1), 0.4);
              let L = [f(x), f(e), pk];
              const nn = cross(sub(L[1], L[0]), sub(L[2], L[0])),
                inw = axis ? [0, sp - pk[1], -pk[2]] : [-pk[0], sp - pk[1], 0];
              if (dot(nn, inw) < 0) L = L.reverse();
              TV.add(L, hex('#caa24e'), { u, d: 1 });
            }
          }
        if (lite) far.push(plain(TV));
        else
          R.push(
            ...frac(TV, Math.round((n * m) / 3.2), {
              seed,
              warp: 1.1,
              wf: 0.4,
              rough: 0.25,
              cut: 0,
              brk: [0.52, 0.45, 0.35],
              fix: false,
              name,
            }),
          );
      };
      vault(RW, RS, -ZI, ZI, 0, lite ? 8 : 11, lite ? 1 : 8, 'vault', 31);
      vault(SW, SS_, RW + TG, XI, 1, lite ? 4 : 7, lite ? 1 : 5, 'side vault', 33);
      vault(SW, SS_, -XI, -RW - TG, 1, lite ? 4 : 7, lite ? 1 : 5, 'side vault', 34);
      /* walls inside: towards the great passage with the openings of the side passages, and the plain walls of these */
      const TI2 = new Tiles(null, [0.3, 0.26, 0.2]);
      front(TI2, (u, v, d) => [RW - d, v, u], ZI, SW, SS_, lite ? 4 : 7, 5, RS, TG, 0.1, 1.75);
      front(TI2, (u, v, d) => [-RW + d, v, -u], ZI, SW, SS_, lite ? 4 : 7, 6, RS, TG, 0.1, 1.75);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x0 = RW + TG,
            n = lite ? 1 : 5,
            k = lite ? 1 : 7;
          for (let q = 0; q < n; q++)
            for (let j = 0; j < k; j++) {
              const o = lite || j % 2 ? 0 : 0.5,
                a = mix(x0, XI, clamp((q - o + (q === 0 ? o : 0)) / n, 0, 1)),
                e = mix(x0, XI, q === n - 1 ? 1 : (q + 1 - o) / n),
                y0 = mix(Y0, SS_, j / k),
                y1 = mix(Y0, SS_, (j + 1) / k),
                L = [
                  [a, y0],
                  [e, y0],
                  [e, y1],
                  [a, y1],
                ],
                Q = sx * sz < 0 ? L : L.reverse(),
                P = Q.map((v) => [sx * v[0], v[1], sz * SW]),
                W = Q.map((v) => [sx * v[0], v[1], sz * (SW + 1.7)]),
                col = mul(lime(q * 3 + sx, j * 2, 7 + sz), 0.92);
              if (lite) TI2.add(P, col, { w: W });
              else TI2.rock(P, col, { w: W, j: 0.05, dk: 0.55 });
            }
        }
      if (lite) far.push(plain(TI2));
      else
        R.push(
          ...frac(TI2, 84, {
            seed: 37,
            warp: 1.3,
            wf: 0.35,
            rough: 0.25,
            cut: 0.35,
            brk: [0.52, 0.45, 0.35],
            name: 'passage',
          }),
        );
      /* ---- bands: plinth, impost, great cornice with brackets, attic, crown ---- */
      const belt = (L, a, b, n, seed, name, o = {}) => {
        const T3 = new Tiles(null, [0.3, 0.26, 0.2]);
        four(a, b).forEach((w, k) => {
          const W = new Wall(T3, w.F, o.th || 2.4),
            N = lite ? 1 : Math.round((2 * w.l) / 2.6),
            gap = o.gap && o.gap[k % 2];
          for (let i = 0; i < L.length - 1; i++)
            for (let j = 0; j < N; j++) {
              let x0 = mix(-w.l, w.l, j / N),
                x1 = mix(-w.l, w.l, (j + 1) / N);
              const parts = [];
              if (gap) {
                /* left open where the arches pass */
                if (x0 < -gap) parts.push([x0, Math.min(x1, -gap)]);
                if (x1 > gap) parts.push([Math.max(x0, gap), x1]);
              } else parts.push([x0, x1]);
              for (const [p, q] of parts) {
                if (q - p < 0.02) continue;
                const e = L[i + 1][1] - L[i][1],
                  fe = gap ? [0, Math.abs(q + gap) < 1e-6 ? 1 : 0, 0, Math.abs(p - gap) < 1e-6 ? 1 : 0] : null;
                W.poly(
                  [
                    [p, L[i][0], L[i][1]],
                    [q, L[i][0], L[i][1]],
                    [q, L[i + 1][0], L[i + 1][1]],
                    [p, L[i + 1][0], L[i + 1][1]],
                  ],
                  mul(lime(p, L[i][0], seed + k), e > 0.06 ? 0.66 : e < -0.06 ? 1.12 : 1.03),
                  { e: fe },
                );
              }
            }
          if (!lite && o.extra) o.extra(W, w.l, T3, k);
        });
        if (lite) far.push(plain(T3));
        else R.push(...frac(T3, n, { seed, warp: 1.1, wf: 0.4, rough: 0.2, cut: 0.6, brk: [0.52, 0.45, 0.35], name }));
      };
      belt(
        lite
          ? [
              [0, 1.2],
              [Y0, 0.9],
              [Y0 + 0.01, 0],
            ]
          : [
              [0, 1.3],
              [0.55, 1.3],
              [0.7, 1.0],
              [1.35, 0.95],
              [Y0, 0.6],
              [Y0 + 0.01, 0],
            ],
        HX_,
        HZ,
        34,
        41,
        'plinth',
        { gap: [RW, SW], th: 2.1 },
      );
      if (!lite)
        belt(
          [
            [SS_ - 0.9, 0],
            [SS_ - 0.8, 0.22],
            [SS_ - 0.35, 0.3],
            [SS_ - 0.2, 0.62],
            [SS_ + 0.1, 0.62],
            [SS_ + 0.2, 0.0],
          ],
          HX_,
          HZ,
          28,
          43,
          'impost',
          { gap: [RW, SW + 0.02], th: 0.3 },
        );
      /* frieze with a procession of small figures, brackets and teeth under the cornice */
      belt(
        lite
          ? [
              [Y1, 0],
              [Y1 + 0.2, 0.3],
              [Y1 + 3.3, 0.35],
              [Y1 + 3.9, 1.95],
              [Y1 + 4.8, 2.25],
              [Y1 + 5.1, 0],
            ]
          : [
              [Y1, 0],
              [Y1 + 0.15, 0.3],
              [Y1 + 0.45, 0.3],
              [Y1 + 0.6, 0.12],
              [Y1 + 2.7, 0.12],
              [Y1 + 2.85, 0.45],
              [Y1 + 3.15, 0.5],
              [Y1 + 3.3, 0.6],
              [Y1 + 3.75, 0.62],
              [Y1 + 3.9, 1.95],
              [Y1 + 4.5, 2.05],
              [Y1 + 4.75, 2.25],
              [Y1 + 4.95, 2.25],
              [Y1 + 5.1, 0.2],
            ],
        HX_,
        HZ,
        60,
        45,
        'cornice',
        {
          extra: (W, l, T3, k) => {
            const n = Math.round((2 * l) / 1.15);
            for (let i = 0; i < n; i++) {
              const u = mix(-l, l, (i + 0.5) / n),
                w = 0.24,
                a = [
                  [u - w, Y1 + 3.32, 1.7],
                  [u + w, Y1 + 3.32, 1.7],
                  [u + w, Y1 + 3.86, 1.8],
                  [u - w, Y1 + 3.86, 1.8],
                ],
                b = [
                  [u - w, Y1 + 3.0, 0.45],
                  [u + w, Y1 + 3.0, 0.45],
                  [u + w, Y1 + 3.86, 0.55],
                  [u - w, Y1 + 3.86, 0.55],
                ];
              T3.block(
                a.map((q) => W.F(...q)),
                b.map((q) => W.F(...q)),
                mul(LS, 1.02),
              );
            }
            /* the procession: a strip of relief */
            const f = field(300 + k, 9, 2.0),
              NX = Math.round((2 * l) / 0.42),
              NY = 5,
              h = (i, j) => {
                const u = mix(-l + 0.5, l - 0.5, i / NX),
                  v = (j / NY) * 2.0,
                  m = ((u / 1.05 + 100) % 1) - 0.5,
                  q = Math.floor(u / 1.05 + 100),
                  lean = (hashI(q, k, 3) - 0.5) * 0.5,
                  body = Math.max(0, 1 - ((m - lean * (v - 1) * 0.3) / 0.36) ** 2 - ((v - 0.85) / 0.95) ** 2),
                  head = Math.max(0, 1 - ((m - lean * 0.25) / 0.17) ** 2 - ((v - 1.68) / 0.24) ** 2);
                void f;
                return j === 0 || j === NY || i === 0 || i === NX
                  ? 0
                  : 0.36 * Math.sqrt(Math.max(body, head)) * (0.8 + 0.4 * hashI(q, 5, k));
              };
            for (let i = 0; i < NX; i++) {
              const id = T3.id++;
              for (let j = 0; j < NY; j++) {
                const q = (x, y) => W.F(mix(-l + 0.5, l - 0.5, x / NX), Y1 + 0.65 + (y / NY) * 2.0, 0.14 + h(x, y));
                T3.add([q(i, j), q(i + 1, j), q(i + 1, j + 1)], lime(i, j, 9), { u: id, d: 1 });
                T3.add([q(i, j), q(i + 1, j + 1), q(i, j + 1)], lime(i, j, 9), { u: id, d: 1 });
              }
            }
          },
        },
      );
      belt(
        lite
          ? [
              [Y1 + 5, 0],
              [YT - 2.4, 0],
              [YT - 1.6, 1.0],
              [YT - 0.6, 1.1],
              [YT, 0.5],
            ]
          : [
              [Y1 + 5.1, 0.2],
              [Y1 + 5.6, 0.2],
              [Y1 + 5.75, 0],
              [Y1 + 7.2, 0],
              [Y1 + 8.6, 0],
              [Y1 + 10.4, 0],
              [Y1 + 11.8, 0],
              [Y1 + 12.6, 0],
              [Y1 + 12.8, 0.35],
              [Y1 + 13.2, 0.5],
              [Y1 + 13.4, 1.1],
              [Y1 + 14.0, 1.2],
              [Y1 + 14.2, 0.55],
              [Y1 + 14.4, 0.5],
              [YT - 0.35, 0.5],
              [YT, 0.42],
            ],
        HX_,
        HZ,
        66,
        47,
        'attic',
        {
          th: 1.8,
          extra: (W, l, T3, k) => {
            /* round shields between flat pilasters */
            const n = Math.round((2 * l) / 4.2);
            for (let i = 0; i < n; i++) {
              const u = mix(-l, l, (i + 0.5) / n),
                v = Y1 + 9.2,
                id = T3.id++,
                rg = (r, d) =>
                  Array.from({ length: 16 }, (_, q) =>
                    W.F(u + r * Math.cos((q / 16) * TAU), v + r * Math.sin((q / 16) * TAU), d),
                  ),
                A = rg(1.42, 0.0),
                B = rg(1.36, 0.3),
                C = rg(1.05, 0.3),
                D = rg(1.0, 0.18),
                E = W.F(u, v, 0.4);
              for (let q = 0; q < 16; q++) {
                const e = (q + 1) % 16;
                T3.add([A[q], A[e], B[e], B[q]], mul(LS, 0.75), { u: id, d: 1 });
                T3.add([B[q], B[e], C[e], C[q]], mul(LS, 1.08), { u: id, d: 1 });
                T3.add([C[q], C[e], D[e], D[q]], mul(LS, 0.6), { u: id, d: 1 });
                T3.add([D[q], D[e], E], mul(LS, q % 2 ? 1.05 : 0.86), { u: id, d: 1 });
              }
              for (const s of i === 0 ? [-1, 1] : [1]) {
                const x = u + s * (l / n),
                  w = 0.42;
                if (Math.abs(x) > l - 0.3) continue;
                T3.block(
                  [
                    [x - w, Y1 + 5.8, 0.24],
                    [x + w, Y1 + 5.8, 0.24],
                    [x + w, Y1 + 12.6, 0.24],
                    [x - w, Y1 + 12.6, 0.24],
                  ].map((q) => W.F(...q)),
                  [
                    [x - w, Y1 + 5.8, 0],
                    [x + w, Y1 + 5.8, 0],
                    [x + w, Y1 + 12.6, 0],
                    [x - w, Y1 + 12.6, 0],
                  ].map((q) => W.F(...q)),
                  mul(LS, 1.03),
                );
              }
            }
            void k;
          },
        },
      );
      /* roof: great slabs and a step behind the parapet */
      {
        const nx = lite ? 1 : 10,
          nz = lite ? 1 : 5,
          a = HX_ - (lite ? -0.45 : 1.4),
          b = HZ - (lite ? -0.45 : 1.4);
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const m = new Mesh('stone'),
              w = (2 * a) / nx,
              d = (2 * b) / nz;
            m.bx(
              -a + w * (i + 0.5),
              YT - (lite ? 0.4 : 1.35),
              -b + d * (j + 0.5),
              w,
              0.9,
              d,
              mul(lime(i * 4, j * 4, 3), 0.9),
            );
            (lite ? far : R).push(Object.assign(m.end(), { name: 'roof slab' }));
          }
        if (!lite) {
          /* rubble fill between vault and attic, hollow in the middle: cross walls */
          for (let i = 0; i < 7; i++) {
            const m = new Mesh('stone'),
              x = mix(-19, 19, i / 6);
            m.bx(x, (Y1 + 0.4 + YT - 1.8) / 2, 0, 1.1, YT - 2.2 - Y1, 2 * HZ - 3.8, [0.36, 0.3, 0.23]);
            R.push(Object.assign(m.end(), { name: 'cross wall' }));
          }
        }
      }
      /* ---- four great groups on the piers, front and back; victories in the corners over the arch ---- */
      const relief = (F, u0, v0, w, h, dep, seed, nx, ny, np, big) => {
        const f = field(seed, w, h, big),
          TR = new Tiles(null, mul(LS, 0.7)),
          D = [];
        for (let j = 0; j <= ny; j++) {
          const L = [];
          for (let i = 0; i <= nx; i++) {
            const x = (i / nx - 0.5) * w,
              y = (j / ny) * h;
            L.push(0.1 + dep * f(x, y));
          }
          D.push(L);
        }
        const P = (i, j, k) => F(u0 + (i / nx - 0.5) * w, v0 + (j / ny) * h, k ?? D[j][i]),
          nr = (i, j) => {
            const a = P(Math.max(0, i - 1), j),
              b = P(Math.min(nx, i + 1), j),
              c = P(i, Math.max(0, j - 1)),
              d = P(i, Math.min(ny, j + 1));
            return unit(cross(sub(b, a), sub(d, c)));
          };
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const Q = [
                [i, j],
                [i + 1, j],
                [i + 1, j + 1],
                [i, j + 1],
              ],
              z = (D[j][i] + D[j + 1][i + 1]) / 2,
              c = mul(
                lerp3([0.24, 0.2, 0.15], LS, clamp(0.3 + z / (big ? 0.75 : 0.42), 0, 1.08)),
                0.94 + 0.12 * hashI(i, j, seed),
              ),
              pts = Q.map(([a, b]) => P(a, b)),
              ns = Q.map(([a, b]) => nr(a, b)),
              sn = (v, n) => Math.min(n, Math.round(v / 5) * 5),
              wi = Q.map(([a, b]) => P(sn(a, nx), sn(b, ny), -0.6)),
              id = TR.id++,
              ed = [j === 0 ? 1 : 0, i === nx - 1 ? 1 : 0, j === ny - 1 ? 1 : 0, i === 0 ? 1 : 0];
            /* split along the flatter diagonal */
            const s = Math.abs(D[j][i] - D[j + 1][i + 1]) < Math.abs(D[j][i + 1] - D[j + 1][i]);
            if (!big) {
              /* plate below in larger tiles, the carving is laid on it and goes with it */
              const g = 5,
                bi = Math.floor(i / g),
                bj = Math.floor(j / g),
                uid = 1000 + bi * 64 + bj;
              if (i % g === 0 && j % g === 0) {
                const i1 = Math.min(nx, i + g),
                  j1 = Math.min(ny, j + g),
                  L = [
                    [i, j],
                    [i1, j],
                    [i1, j1],
                    [i, j1],
                  ];
                TR.add(
                  L.map(([a, b]) => P(a, b, 0.09)),
                  mul(LS, 0.5),
                  {
                    u: uid,
                    w: L.map(([a, b]) => P(a, b, -0.6)),
                    e: [j === 0 ? 1 : 0, i1 === nx ? 1 : 0, j1 === ny ? 1 : 0, i === 0 ? 1 : 0],
                  },
                );
                TR.id = Math.max(TR.id, uid + 1);
              }
              for (const t of s
                ? [
                    [0, 1, 2],
                    [0, 2, 3],
                  ]
                : [
                    [0, 1, 3],
                    [1, 2, 3],
                  ])
                TR.add(
                  t.map((q) => pts[q]),
                  c,
                  { u: uid, N: t.map((q) => ns[q]), d: 1 },
                );
              continue;
            }
            for (const t of s
              ? [
                  [0, 1, 2],
                  [0, 2, 3],
                ]
              : [
                  [0, 1, 3],
                  [1, 2, 3],
                ])
              TR.add(
                t.map((q) => pts[q]),
                c,
                {
                  u: id,
                  N: t.map((q) => ns[q]),
                  w: t.map((q) => wi[q]),
                  e: t.map((q, x) =>
                    Math.abs(t[(x + 1) % 3] - q) === 2 ? 0 : (t[(x + 1) % 3] - q + 4) % 4 === 1 ? ed[q] : 0,
                  ),
                },
              );
          }
        R.push(
          ...frac(TR, np, {
            seed,
            warp: 0.9,
            wf: 0.5,
            rough: 0.15,
            cut: big ? 0.5 : 0,
            brk: [0.55, 0.48, 0.38],
            fix: false,
            name: 'relief',
          }),
        );
      };
      const px = (HX_ + RW) / 2;
      if (!lite) {
        [
          [0, 1],
          [0, -1],
          [2, 1],
          [2, -1],
        ].forEach(([k, s], i) => {
          relief(Fs[k].F, s * px, 4.6, 8.0, 12.6, 0.72, 51 + i * 7, 36, 54, 9, true);
          /* pedestal under the group, panel above it */
          const m = new Mesh('stone', true),
            q = (u0, u1, v0, v1, d0, d1, c) => {
              const o = Fs[k].F((u0 + u1) / 2, (v0 + v1) / 2, (d0 + d1) / 2),
                x = sub(Fs[k].F(u1, (v0 + v1) / 2, (d0 + d1) / 2), o),
                z = sub(Fs[k].F((u0 + u1) / 2, (v0 + v1) / 2, d1), o);
              m.box(o, [x[0], 0, 0], [0, (v1 - v0) / 2, 0], [0, 0, z[2]], c, mul(c, 1.08));
            };
          q(s * px - 4.4, s * px + 4.4, 0, 3.9, 0, 2.3, mul(LS, 0.97));
          q(s * px - 4.7, s * px + 4.7, 3.9, 4.6, 0, 2.6, mul(LS, 1.05));
          q(s * px - 4.8, s * px + 4.8, 0, 0.9, 0, 2.8, mul(LS, 0.9));
          R.push(Object.assign(m.end(), { name: 'pedestal' }));
          relief(Fs[k].F, s * px, 24.2, 10.4, 4.6, 0.62, 151 + i * 5, 46, 20, 5);
        });
        for (const k of [0, 2])
          for (const s of [-1, 1]) relief(Fs[k].F, s * 7.0, 28.6, 4.6, 4.1, 0.6, 251 + k + s, 20, 18, 3);
        for (const k of [1, 3])
          for (const s of [-1, 1]) relief(Fs[k].F, s * 6.6, 22.6, 6.6, 5.0, 0.6, 271 + k + s, 26, 20, 4);
      } else
        for (const k of [0, 2])
          for (const s of [-1, 1]) {
            const m = new Mesh();
            m.box(Fs[k].F(s * px, 10.4, 0.7), [3.6, 0, 0], [0, 5.8, 0], [0, 0, 0.7], mul(LS, 0.8), LS);
            m.box(Fs[k].F(s * px, 2.3, 1.2), [4.5, 0, 0], [0, 2.3, 0], [0, 0, 1.2], LS, LS);
            far.push(m.end());
          }
      void FR;
      return lite ? join(far) : R;
    };
    Lm.K.arch = {
      w: 50.5,
      d: 28,
      h: 49.4,
      base: 'ground',
      flood: true,
      emit: [
        [0, 25, 0, 1, 0.74, 0.42, 3.5],
        ...[
          [-15.1, -16],
          [15.1, -16],
          [-15.1, 16],
          [15.1, 16],
        ].map(([x, z]) => [x, 1.2, z, 1, 0.78, 0.48, 2.2]),
        ...[
          [-27, 0],
          [27, 0],
        ].map(([x, z]) => [x, 1.2, z, 1, 0.78, 0.48, 1.6]),
      ],
      build() {
        return { pieces: finer(1.8, () => make(false)), far: make(true), trees: [] };
      },
    };
  }

  /* ================= 7. Torii: a vermilion gate standing in the shallows ================= */
  {
    const RED = [0.56, 0.085, 0.03],
      BLK = [0.028, 0.026, 0.026],
      WOOD = [0.4, 0.24, 0.12],
      GREY = [0.19, 0.17, 0.14],
      PX = 6.6 /* the two great trunks */,
      SX = 6.6,
      SZ = 4.5;
    /* paint: faded and streaked in the sun, worn to grey wood near the water, green and white with shells below */
    const paint = (x, y, z, s = 0) => {
      const n = vn3(x * 1.1, y * 0.22, z * 1.1, 3 + s),
        m = vn3(x * 3.3, y * 0.5, z * 3.3, 8 + s),
        c = lerp3(mul(RED, 0.86 + 0.24 * n), [0.5, 0.15, 0.08], clamp(0.25 + 0.55 * m, 0, 0.55)),
        w = clamp(ss(4.3, 1.7, y + 0.9 * n + 0.5 * m) * 1.05, 0, 1),
        d = lerp3(c, mul(GREY, 0.8 + 0.4 * m), w),
        g = ss(1.55, 0.5, y + 0.35 * m);
      return lerp3(d, m > 0.12 ? [0.21, 0.205, 0.18] : [0.055, 0.075, 0.035], g * 0.9);
    };
    /* a beam of any section swept along a line and sawn in lengths; the breaks are splintered and fit together.
       at(t): [centre, axis across, axis up] for t 0..1, sec: outline [[across, up], ...], cuts: places of the breaks */
    const beam = (at, sec, cuts, col, o = {}) => {
      const R = [],
        K = sec.length,
        step = o.step || 6,
        amp = o.amp ?? 0.5,
        L = o.len || 1,
        /* splinters: the break wanders along the grain. b: which break, j: which corner, k < 1: the inner ring stands the other way */
        off = (b, j, k = 1) => {
          if (b === false || j < 0) return 0;
          const h = (q) => hashI(q, Math.round(cuts.indexOf(b) * 7) + 3, o.seed || 1) - 0.5;
          return ((h(j) * 1.7 + h((j >> 1) + 40)) * amp * (k < 1 ? -0.7 : 1)) / L;
        },
        P = (t, j, k = 1) => {
          const [c, a, b] = at(clamp(t, 0, 1)),
            [x, y] = j >= 0 ? sec[j] : [0, 0],
            f = (o.fat ? o.fat(t, j) : 1) * k;
          return add(add(c, a, x * f), b, y * f);
        };
      for (let i = 0; i < cuts.length - 1; i++) {
        const m = new Mesh(o.kind || 'wood', !!(o.fix && i === 0)),
          t0 = cuts[i],
          t1 = cuts[i + 1],
          n = Math.max(1, Math.round((t1 - t0) * step)),
          b0 = i > 0 ? t0 : false,
          b1 = i < cuts.length - 2 ? t1 : false,
          G = [];
        /* the offset of a break fades out along the piece, so that no ring runs over the next one */
        for (let q = 0; q <= n; q++)
          G.push(sec.map((_, j) => P(mix(t0, t1, q / n) + off(b0, j) * (1 - q / n) + off(b1, j) * (q / n), j)));
        const f = dot(cross(at(0.5)[1], at(0.5)[2]), sub(at(0.52)[0], at(0.48)[0])) > 0;
        /* outline runs anticlockwise when seen from where the line comes */
        const nr = (q, j) => {
          const a = G[q][(j + 1) % K],
            b = G[q][(j + K - 1) % K],
            c = G[Math.min(n, q + 1)][j],
            d = G[Math.max(0, q - 1)][j];
          return unit(f ? cross(sub(a, b), sub(c, d)) : cross(sub(c, d), sub(a, b)));
        };
        for (let q = 0; q < n; q++)
          for (let j = 0; j < K; j++) {
            const e = (j + 1) % K,
              V = [G[q][j], G[q][e], G[q + 1][e], G[q + 1][j]],
              C = V.map((p) => col(p, j));
            if (o.round) {
              const N = [nr(q, j), nr(q, e), nr(q + 1, e), nr(q + 1, j)];
              for (const t of f
                ? [
                    [0, 1, 2],
                    [0, 2, 3],
                  ]
                : [
                    [2, 1, 0],
                    [3, 2, 0],
                  ])
                for (const x of t) m.v(V[x], N[x], C[x]);
            } else {
              const N = unit(f ? cross(sub(V[1], V[0]), sub(V[3], V[0])) : cross(sub(V[3], V[0]), sub(V[1], V[0])));
              for (const t of f
                ? [
                    [0, 1, 2],
                    [0, 2, 3],
                  ]
                : [
                    [2, 1, 0],
                    [3, 2, 0],
                  ])
                for (const x of t) m.v(V[x], N, C[x]);
            }
          }
        /* ends: sawn flat, or torn with a second ring that stands the other way */
        for (const [q, b, end] of [
          [0, b0, 0],
          [n, b1, 1],
        ]) {
          const t = end ? t1 : t0,
            up = end ? f : !f,
            T = (x, y, z, c) => (up ? m.tri(x, y, z, c) : m.tri(z, y, x, c));
          if (b === false) {
            const c = P(t, -1);
            for (let j = 0; j < K; j++) T(c, G[q][j], G[q][(j + 1) % K], o.end || col(c, j));
          } else {
            const H = sec.map((_, j) => P(t + off(b, j, 0.55), j, 0.55)),
              c = P(t, -1);
            for (let j = 0; j < K; j++) {
              const e = (j + 1) % K,
                w = mul(WOOD, 0.75 + 0.55 * hashI(j, i + end * 5, 7));
              T(G[q][j], G[q][e], H[e], w);
              T(G[q][j], H[e], H[j], mul(w, 0.9));
              T(H[j], H[e], c, mul(w, 0.8));
            }
          }
        }
        R.push(Object.assign(m.end(), { name: o.name || 'beam' }));
      }
      return R;
    };
    const ngon = (n, r, f = () => 1) =>
      Array.from({ length: n }, (_, j) => [r * f(j) * Math.cos((j / n) * TAU), r * f(j) * Math.sin((j / n) * TAU)]);
    const make = (lite) => {
      const R = [],
        put = (L) => R.push(...L),
        nx = (n) => (lite ? 8 : n),
        cutsOf = (n, s) =>
          lite
            ? [0, 1]
            : [0, ...Array.from({ length: n - 1 }, (_, i) => (i + 1 + 0.36 * (hashI(i, s, 5) - 0.5)) / n), 1];
      /* ---- great trunks: whole camphor trees, bulging foot, leaning inwards, knots and long hollows ---- */
      for (const s of [-1, 1]) {
        const y1 = 13.4,
          n = nx(28),
          sd = s > 0 ? 2 : 7;
        const at = (t) => {
            const y = mix(-1.2, y1, t);
            return [
              [s * (PX - 0.055 * y + 0.1 * Math.sin(y * 0.55 + sd)), y, 0.07 * Math.sin(y * 0.7 + sd * 2)],
              [1, 0, 0],
              [0, 0, -1],
            ];
          },
          fat = (t, j) => {
            const y = mix(-1.2, y1, t),
              a = (j / n) * TAU;
            return (
              (1 + 0.5 * Math.exp(-(y + 0.4) / 1.35) * (1 + 0.32 * Math.sin(a * 5 + sd)) - 0.018 * y) *
              (1 +
                (lite
                  ? 0
                  : 0.035 * Math.sin(a * 3 + y * 0.35 + sd) +
                    0.03 * vn3(Math.cos(a) * 2.2, y * 0.32, Math.sin(a) * 2.2, sd)))
            );
          };
        put(
          beam(at, ngon(n, 1.34), cutsOf(9, sd), (p) => paint(p[0], p[1], p[2], sd), {
            len: 14.6,
            step: lite ? 4 : 34,
            round: true,
            fat,
            amp: 0.85,
            seed: sd,
            fix: true,
            name: 'trunk',
          }),
        );
        /* collar and block under the lintel */
        const m = new Mesh('wood');
        m.lathe(
          s * (PX - 0.055 * 13),
          0,
          [
            [1.0, 12.9],
            [1.55, 13.15],
            [1.6, 13.5],
            [1.6, 13.75],
            [1.2, 13.8],
          ],
          nx(24),
          (i) => (i === 0 ? mul(BLK, 1.4) : mul(RED, 0.92)),
        );
        put([Object.assign(m.end(), { name: 'collar' })]);
      }
      /* ---- four square side posts with their own little roofs, tied to the trunks ---- */
      const oct = (h, c) => [
        [-h + c, -h],
        [h - c, -h],
        [h, -h + c],
        [h, h - c],
        [h - c, h],
        [-h + c, h],
        [-h, h - c],
        [-h, -h + c],
      ];
      for (const s of [-1, 1])
        for (const e of [-1, 1]) {
          const x = s * SX,
            z = e * SZ,
            sd = 11 + s * 2 + e;
          const at = (t) => [
            [x - s * 0.02 * mix(-1.2, 8.3, t), mix(-1.2, 8.3, t), z - e * 0.03 * mix(-1.2, 8.3, t)],
            [1, 0, 0],
            [0, 0, -1],
          ];
          put(
            beam(at, oct(0.5, 0.13), cutsOf(6, sd), (p) => paint(p[0], p[1], p[2], sd), {
              len: 9.5,
              step: lite ? 1 : 18,
              amp: 0.55,
              seed: sd,
              fix: true,
              fat: (t) => 1 + 0.28 * Math.exp(-(t * 9.5 - 0.8) / 0.8),
              name: 'post',
            }),
          );
          /* cap */
          const m = new Mesh('wood'),
            y = 8.3,
            q = (u, v, w) => [x + u, y + v, z + w];
          m.bx(x, y + 0.13, z, 1.75, 0.26, 1.75, mul(RED, 0.9));
          if (!lite) m.bx(x, y + 0.36, z, 2.15, 0.2, 2.15, mul(RED, 1.02));
          const A = [q(-1.3, 0.46, -1.3), q(1.3, 0.46, -1.3), q(1.3, 0.46, 1.3), q(-1.3, 0.46, 1.3)],
            B = [q(-1.36, 0.66, -1.36), q(1.36, 0.66, -1.36), q(1.36, 0.66, 1.36), q(-1.36, 0.66, 1.36)],
            C = [q(-0.18, 1.35, -0.18), q(0.18, 1.35, -0.18), q(0.18, 1.35, 0.18), q(-0.18, 1.35, 0.18)];
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            m.quad(A[j], A[i], B[i], B[j], mul(BLK, 1.4)).quad(B[j], B[i], C[i], C[j], BLK);
          }
          m.poly(A, mul(RED, 0.6)).poly(C.slice().reverse(), BLK);
          put([Object.assign(m.end(), { name: 'cap', kind: 'tile' })]);
        }
      /* ties through trunk and posts, low and high, on both sides */
      const box = (a, b) => [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ];
      for (const s of [-1, 1])
        for (const [y, h] of [
          [3.5, 0.34],
          [6.9, 0.38],
        ]) {
          const xm = s * (PX - 0.055 * y),
            at = (t) => [
              [mix(xm, s * SX, Math.abs(t * 2 - 1)), y, mix(-SZ - 1.15, SZ + 1.15, t)],
              [-1, 0, 0],
              [0, 1, 0],
            ];
          put(
            beam(at, box(0.2, h), cutsOf(4, 31 + y + s), (p) => paint(p[0], p[1] + 1.2, p[2], 5), {
              len: 11.3,
              step: lite ? 2 : 10,
              amp: 0.4,
              seed: 31 + (y | 0) + s,
              end: mul(BLK, 1.3),
              name: 'tie',
            }),
          );
        }
      /* ---- the great tie beam across, with wedges ---- */
      {
        const y = 10.2,
          at = (t) => [
            [mix(-9.6, 9.6, t), y + 0.12 * Math.sin(t * Math.PI), 0],
            [0, 0, 1],
            [0, 1, 0],
          ];
        put(
          beam(at, box(0.42, 0.62), cutsOf(9, 51), (p) => mul(paint(p[0], 9 + p[1] * 0.2, p[2], 9), 1), {
            len: 19.2,
            step: lite ? 1 : 14,
            amp: 0.55,
            seed: 51,
            end: mul(BLK, 1.3),
            name: 'tie beam',
          }),
        );
        if (!lite)
          for (const s of [-1, 1])
            for (const e of [-1, 1]) {
              const m = new Mesh('wood'),
                x = s * (PX - 0.056) + e * 1.42 - s * 0.45;
              m.box([x, y + 0.72, 0], [0.42, 0.06 * e, 0], [0, 0.13, 0], [0, 0, 0.36], mul(BLK, 1.6));
              put([Object.assign(m.end(), { name: 'wedge' })]);
            }
      }
      /* ---- lintels: red below, black above, both curving up to the ends ---- */
      const lift = (x) => 1.55 * Math.pow(Math.abs(x) / 12, 2.5),
        slant = (t) => clamp((Math.abs(t - 0.5) - 0.46) / 0.04, 0, 1);
      {
        const X = 11.0,
          at = (t) => {
            const x = mix(-X, X, t);
            return [[x, 14.35 + lift(x) * 0.94, 0], [0, 0, 1], unit([-Math.sign(x) * 0.0, 1, 0])];
          };
        put(
          beam(at, box(0.66, 0.56), cutsOf(11, 61), (p) => paint(p[0], 9 + p[1] * 0.1, p[2], 13), {
            len: 22,
            step: lite ? 8 : 26,
            amp: 0.55,
            seed: 61,
            end: mul(BLK, 1.4),
            name: 'lower lintel',
          }),
        );
      }
      {
        const X = 11.7,
          at = (t) => {
            const x = mix(-X, X, t);
            return [
              [x + Math.sign(x) * 0.0, 15.35 + lift(x), 0],
              [0, 0, 1],
              [Math.sign(x) * 0.22 * slant(t), 1, 0],
            ];
          };
        put(
          beam(at, box(0.86, 0.44), cutsOf(12, 71), (p) => paint(p[0], 9 + p[1] * 0.1, p[2], 17), {
            len: 23.4,
            step: lite ? 8 : 26,
            amp: 0.55,
            seed: 71,
            end: mul(BLK, 1.4),
            name: 'upper lintel',
          }),
        );
      }
      /* roof on top: layers of bark, black edge, a ridge with end caps */
      {
        const X = 12.0,
          H = 15.79,
          n = lite ? 1 : 12,
          st = lite ? 8 : 4,
          sec = [
            [-1.62, 0.0],
            [1.62, 0.0],
            [1.7, 0.12],
            [1.66, 0.3],
            [0.95, 0.66],
            [0.34, 0.86],
            [0.34, 1.12],
            [0.2, 1.24],
            [-0.2, 1.24],
            [-0.34, 1.12],
            [-0.34, 0.86],
            [-0.95, 0.66],
            [-1.66, 0.3],
            [-1.7, 0.12],
          ];
        const at = (t) => {
          const x = mix(-X, X, t);
          return [
            [x, H + lift(x) * 1.03, 0],
            [0, 0, 1],
            [Math.sign(x) * 0.26 * slant(t), 1, 0],
          ];
        };
        put(
          beam(
            at,
            sec,
            cutsOf(n, 81),
            (p, j) =>
              j <= 0
                ? mul(RED, 0.55)
                : j <= 2 || j >= 12
                  ? mul(BLK, 1.7)
                  : j === 6 || j === 7 || j === 8 || j === 5 || j === 9
                    ? mul(BLK, 1.15)
                    : mul([0.075, 0.062, 0.05], 0.85 + 0.35 * vn3(p[0] * 2.2, p[1] * 4, p[2] * 5, 4)),
            {
              len: 24,
              step: lite ? st : 24,
              amp: 0.45,
              seed: 81,
              kind: 'tile',
              end: BLK,
              name: 'roof',
            },
          ),
        );
        if (!lite) {
          /* rafters' ends under the roof edge, in rows */
          for (const e of [-1, 1])
            for (let g = 0; g < 6; g++) {
              const m = new Mesh('wood');
              for (let i = 0; i < 9; i++) {
                const x = mix(-11.2, 11.2, (g * 9 + i + 0.5) / 54);
                m.box(
                  [x, H - 0.07 + lift(x) * 1.03, e * 1.14],
                  [0.075, 0, 0],
                  [0, 0.075, 0],
                  [0, 0, 0.36],
                  mul(RED, 1.05),
                  mul(RED, 0.7),
                );
              }
              put([Object.assign(m.end(), { name: 'rafters' })]);
            }
          /* gilded ends of the ridge */
          for (const s of [-1, 1]) {
            const m = new Mesh('gold'),
              c = [s * 12.32, H + lift(12) * 1.03 + 0.98, 0];
            m.tube([c, add(c, [s * 0.09, 0, 0])], 0.3, 12, hex('#d9a23a'));
            put([Object.assign(m.end(), { name: 'roundel' })]);
          }
        }
      }
      /* ---- strut between the beams with a framed, empty panel on both sides ---- */
      {
        const at = (t) => [
          [0, mix(10.75, 13.85, t), 0],
          [1, 0, 0],
          [0, 0, -1],
        ];
        put(
          beam(at, box(0.5, 0.32), cutsOf(2, 91), (p) => paint(p[0], 9, p[2], 21), {
            len: 3.1,
            step: lite ? 1 : 3,
            amp: 0.3,
            seed: 91,
            name: 'strut',
          }),
        );
        for (const e of [-1, 1]) {
          const m = new Mesh('wood'),
            z = e * 0.62,
            y = 12.35;
          m.bx(0, y, z, 1.5, 2.3, 0.1, [0.045, 0.04, 0.036]);
          if (!lite) {
            for (const s of [-1, 1])
              m.bx(s * 0.82, y, z + e * 0.02, 0.2, 2.75, 0.24, mul(RED, 0.95)).bx(
                0,
                y + s * 1.24,
                z + e * 0.02,
                1.9,
                0.22,
                0.24,
                mul(RED, 0.95),
              );
            for (const [x, v] of [
              [-0.82, -1.24],
              [0.82, -1.24],
              [-0.82, 1.24],
              [0.82, 1.24],
            ])
              m.bx(x, y + v, z + e * 0.1, 0.3, 0.3, 0.14, hex('#c9983a'));
          }
          put([Object.assign(m.end(), { name: 'panel' })]);
        }
      }
      /* ---- bronze bands, and stones round the feet ---- */
      if (!lite) {
        for (const s of [-1, 1])
          for (const y of [9.35, 11.05]) {
            const m = new Mesh('metal'),
              cx = s * (PX - 0.055 * y + 0.1 * Math.sin(y * 0.55 + (s > 0 ? 2 : 7))),
              r = 1.34 * (1 - 0.018 * y) * 1.035;
            m.lathe(
              cx,
              0.07 * Math.sin(y * 0.7 + (s > 0 ? 4 : 14)),
              [
                [r - 0.12, y - 0.13],
                [r + 0.03, y - 0.12],
                [r + 0.03, y + 0.12],
                [r - 0.12, y + 0.13],
              ],
              28,
              [0.12, 0.085, 0.035],
            );
            put([Object.assign(m.end(), { name: 'band' })]);
          }
        const r = RNG(19);
        for (const [cx, cz, k, rr] of [
          [-PX, 0, 16, 2.7],
          [PX, 0, 16, 2.7],
          [-SX, -SZ, 7, 1.35],
          [SX, -SZ, 7, 1.35],
          [-SX, SZ, 7, 1.35],
          [SX, SZ, 7, 1.35],
        ])
          for (let i = 0; i < k; i++) {
            const a = (i / k) * TAU + r() * 0.3,
              d = rr * (0.85 + 0.35 * r()),
              s = 0.3 + 0.4 * r(),
              c = [cx + Math.cos(a) * d, -0.05 + 0.1 * r(), cz + Math.sin(a) * d],
              m = new Mesh('stone', true),
              V = [],
              n = 7,
              col = mul(lerp3([0.2, 0.19, 0.165], [0.06, 0.08, 0.035], r() * 0.7), 0.8 + 0.5 * r());
            for (let l = 0; l < 3; l++) {
              const q = [];
              for (let j = 0; j < n; j++) {
                const t = (j / n) * TAU,
                  f = s * [1, 1.1, 0.55][l] * (0.8 + 0.4 * hashI(j + l * 9, i, k + ((cx * 3) | 0)));
                q.push([
                  c[0] + Math.cos(t) * f * 1.25,
                  c[1] + s * [-0.5, 0.05, 0.5][l] * (0.85 + 0.3 * hashI(j, l, i)),
                  c[2] + Math.sin(t) * f,
                ]);
              }
              V.push(q);
            }
            for (let l = 0; l < 2; l++)
              for (let j = 0; j < n; j++)
                m.quad(
                  V[l][(j + 1) % n],
                  V[l][j],
                  V[l + 1][j],
                  V[l + 1][(j + 1) % n],
                  mul(col, 0.85 + 0.3 * hashI(j, l, i)),
                );
            m.poly(V[0], col).poly(V[2].slice().reverse(), mul(col, 1.15));
            put([Object.assign(m.end(), { name: 'rock' })]);
          }
      }
      return lite ? join(R) : R;
    };
    Lm.K.torii = {
      w: 25,
      d: 12,
      h: 17.9,
      base: 'water',
      flood: true,
      /* y = 0 is the sea bed at the feet; the water should stand 0.6 to 1.2 m above it */
      emit: [
        [-6.6, 1.6, -7.2, 1, 0.6, 0.3, 1.6],
        [6.6, 1.6, -7.2, 1, 0.6, 0.3, 1.6],
        [-6.6, 1.6, 7.2, 1, 0.6, 0.3, 1.6],
        [6.6, 1.6, 7.2, 1, 0.6, 0.3, 1.6],
      ],
      build() {
        return { pieces: finer(3, () => make(false)), far: make(true), trees: [] };
      },
    };
  }
  /*<tian>*/

  /* ---------- small shared parts ---------- */
  /* box in the frame of a wall: u along, v up, d outwards */
  const slab = (m, F, u0, u1, v0, v1, d0, d1, c, ct) => {
    const q = (i, j, k) => F(i ? u1 : u0, j ? v1 : v0, k ? d1 : d0);
    m.quad(q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1), c);
    m.quad(q(1, 0, 0), q(0, 0, 0), q(0, 1, 0), q(1, 1, 0), c);
    m.quad(q(1, 0, 1), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1), c);
    m.quad(q(0, 0, 0), q(0, 0, 1), q(0, 1, 1), q(0, 1, 0), c);
    m.quad(q(0, 1, 1), q(1, 1, 1), q(1, 1, 0), q(0, 1, 0), ct || c);
    m.quad(q(0, 0, 0), q(1, 0, 0), q(1, 0, 1), q(0, 0, 1), c);
    return m;
  };
  /* soft body: an ellipsoid, r: three half sizes, ry: turn about the upright axis, rx: tilt */
  const blob = (m, c, r, col, ry = 0, rx = 0, nu = 10, nv = 7) => {
    const cy = Math.cos(ry),
      sy = Math.sin(ry),
      cx = Math.cos(rx),
      sx = Math.sin(rx),
      T = (p) => {
        const y = p[1] * cx - p[2] * sx,
          z = p[1] * sx + p[2] * cx;
        return [p[0] * cy + z * sy, y, z * cy - p[0] * sy];
      },
      at = (i, j) => {
        const a = (i / nu) * TAU,
          b = (j / nv) * Math.PI - Math.PI / 2,
          n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
        return [add(c, T([n[0] * r[0], n[1] * r[1], n[2] * r[2]])), unit(T([n[0] / r[0], n[1] / r[1], n[2] / r[2]]))];
      };
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const A = at(i, j),
          B = at(i + 1, j),
          C = at(i + 1, j + 1),
          D = at(i, j + 1);
        if (j < nv - 1) for (const q of [A, D, C]) m.v(q[0], q[1], col);
        if (j) for (const q of [A, C, B]) m.v(q[0], q[1], col);
      }
    return m;
  };

  /* ================= Gate of Heavenly Peace: a hall with golden roofs on a red wall with five passages ================= */
  {
    const RD = [0.4, 0.05, 0.034],
      RC = [0.46, 0.045, 0.028],
      MB = [0.72, 0.7, 0.65],
      TI = [0.5, 0.26, 0.035],
      TL = [0.74, 0.42, 0.06],
      GO = hex('#dda43a'),
      BL = [0.03, 0.09, 0.24],
      GN = [0.03, 0.2, 0.13],
      BR = [0.36, 0.27, 0.2],
      G0 = 1.2 /* the forecourt lies this high, the water of the moat at the level of the ground */,
      YT = 13.2 /* terrace on the wall */,
      YP = 14.7 /* floor of the hall */,
      WX = 60,
      WZ = 20,
      BT = 1.35 /* the wall leans in by this much */,
      TH = 2.4,
      PA = [
        [-22, 1.9],
        [-11.6, 2.2],
        [0, 2.65],
        [11.6, 2.2],
        [22, 1.9],
      ] /* passages: place, half width */,
      VS = 5.1,
      HA = 28.5,
      HB = 13.2,
      UX = [-28.5, -22.7, -16.7, -10.6, -4.3, 4.3, 10.6, 16.7, 22.7, 28.5],
      UZ = [-13.2, -9.4, -3.2, 3.2, 9.4, 13.2];
    const eav = roofKit({ TI, TL, WH: GN, WD: RC, GO, PI2: 1.0 }),
      gab = roofKit({ TI, TL, WH: [0.52, 0.06, 0.035], WD: GO, GO, PI2: 1.0 });
    const bat = (v) => BT * (1 - (v - G0) / (YT - G0));
    const red = (u, v) =>
      mul(
        RD,
        0.95 + 0.09 * vn3(u * 0.12, v * 0.16, 1, 3) + 0.05 * vn3(u * 0.9, v * 0.12, 4, 3) - 0.16 * ss(4.4, 2.8, v),
      );
    const mar = (a, b, c = 0) => mul(MB, 0.9 + 0.13 * hashI(Math.round(a * 5), Math.round(b * 5), c));
    const make = (lite) => {
      const R = [],
        far = [],
        out = (m, name, fix) => {
          if (lite) far.push(m.end ? m.end() : m);
          else R.push(named(m, name, fix));
        },
        cut = (T, n, o) => {
          if (lite) far.push(plain(T));
          else
            R.push(
              ...frac(T, n, { warp: 1.4, wf: 0.32, rough: 0.28, cut: 1, brk: BR, ci: mul(BR, 0.8), fix: false, ...o }),
            );
        };
      /* ---- the wall ---- */
      const sides = [
          { l: WX, F: (u, v, d) => [-u * ((WX + bat(v) + d) / WX), v, -(WZ + bat(v) + d)] },
          { l: WZ, F: (u, v, d) => [-(WX + bat(v) + d), v, u * ((WZ + bat(v) + d) / WZ)] },
          { l: WX, F: (u, v, d) => [u * ((WX + bat(v) + d) / WX), v, WZ + bat(v) + d] },
          { l: WZ, F: (u, v, d) => [WX + bat(v) + d, v, -u * ((WZ + bat(v) + d) / WZ)] },
        ],
        nA = lite ? 3 : 7,
        T = new Tiles(null, mul(BR, 0.8));
      sides.forEach((w, k) => {
        const W = new Wall(T, w.F, TH);
        if (k % 2) W.grid(-w.l, w.l, lite ? 1 : 10, G0, YT - 0.7, lite ? 1 : 4, 0, red);
        else {
          let u = -w.l;
          for (const [c, r] of PA) {
            const a = c - r - 1.6,
              b = c + r + 1.6;
            W.grid(u, a, lite ? 1 : Math.max(2, Math.round((a - u) / 4)), G0, 9.4, lite ? 1 : 3, 0, red);
            const V = lite ? [G0, VS] : [G0, 3.1, VS];
            pointed(W, a, b, c - r, c + r, V, G0, VS, 9.4, red, { n: nA, lite: true, s: 0, k: 0.5 });
            u = b;
          }
          W.grid(u, w.l, lite ? 1 : 8, G0, 9.4, lite ? 1 : 3, 0, red);
          W.grid(-w.l, w.l, lite ? 1 : 28, 9.4, YT - 0.7, lite ? 1 : 1, 0, red);
        }
      });
      cut(T, 112, { seed: 3, name: 'wall', fix: (m, lo) => lo < G0 + 0.05 });
      /* passages: vaulted, from front to back */
      for (const [c, r] of PA) {
        const L = [
            [-r, G0],
            [-r, 3.1],
            [-r, VS],
          ],
          Q = ogive(-r, r, VS, nA, 0.5);
        for (const q of Q.slice(1)) L.push(q);
        for (const q of Q.slice(0, -1).reverse()) L.push([-q[0], q[1]]);
        L.push([r, 3.1], [r, G0]);
        const TV = new Tiles(null, BR),
          m = lite ? 1 : 5,
          at = (q, s, k) => {
            const z = mix(-1, 1, s) * (WZ + bat(q[1]) - TH),
              n = q[1] <= VS ? [Math.sign(q[0]), 0] : unit([q[0], q[1] - VS, 0]);
            return [c + q[0] + n[0] * k, q[1] + n[1] * k, z];
          };
        for (let i = 0; i < L.length - 1; i++)
          for (let j = 0; j < m; j++) {
            const P = (k) => [
              at(L[i], j / m, k),
              at(L[i + 1], j / m, k),
              at(L[i + 1], (j + 1) / m, k),
              at(L[i], (j + 1) / m, k),
            ];
            TV.add(P(0), mul(RD, 0.62 + 0.08 * hashI(i, j, 5)), { w: P(1.3) });
          }
        cut(TV, 5, { seed: 20 + c, name: 'passage', fix: (q, lo) => lo < G0 + 0.05 });
        if (!lite) {
          /* gate leaves with rows of gilded studs, folded back */
          for (const s of [-1, 1]) {
            const g = new Mesh('wood'),
              F = (u, v, d) => [c + s * (r - 0.35 - d), v, -9 + u];
            g.box([c + s * (r - 0.35), 3.25, -9], [0.12, 0, 0], [0, 2, 0], [0, 0, r * 0.95], [0.32, 0.03, 0.02]);
            for (let i = 0; i < 6; i++)
              for (let j = 0; j < 7; j++)
                g.box(F((i - 2.5) * r * 0.3, 1.65 + j * 0.52, 0.16), [0.05, 0, 0], [0, 0.09, 0], [0, 0, 0.09], GO);
            R.push(named(g, 'gate leaf'));
          }
        }
      }
      /* earth and brick inside: between the passages it stays, above them it can fall in */
      {
        let x = -WX + 1.2;
        const c0 = [0.24, 0.19, 0.14],
          z = WZ - 1.7;
        for (const [c, r] of [...PA, [WX - 1.2 + 1.4, 0.1]]) {
          const b = c - r - 1.35;
          const m = new Mesh('earth');
          m.bx((x + b) / 2, (G0 + 12.3) / 2, 0, b - x, 12.3 - G0, 2 * z, c0);
          if (!lite) R.push(named(m, 'heart', true));
          if (c < WX && !lite)
            for (let i = 0; i < 4; i++) {
              const q = new Mesh('earth'),
                y = VS + r + 1.35;
              q.bx(c, (y + 12.3) / 2, -z + ((i + 0.5) * z) / 2, 2 * r + 2.7, 12.3 - y, z / 2, c0);
              R.push(named(q, 'heart'));
            }
          x = c + r + 1.35;
        }
      }
      /* white base, band and golden coping of the wall */
      const TB = new Tiles(null, mul(MB, 0.8));
      sides.forEach((w, k) => {
        const W = new Wall(TB, w.F, 0.3),
          gaps = k % 2 ? [] : PA,
          P = lite
            ? [
                [G0, 0.5],
                [2.5, 0.4],
                [2.51, 0],
              ]
            : [
                [G0, 0.55],
                [1.55, 0.55],
                [1.62, 0.4],
                [1.8, 0.28],
                [2.05, 0.28],
                [2.2, 0.44],
                [2.5, 0.48],
                [2.52, 0],
              ];
        let u = -w.l;
        for (const [a, b] of [...gaps.map(([c, r]) => [c - r, c + r]), [w.l, 0]]) {
          const n = lite ? 1 : Math.max(1, Math.round((a - u) / 2.4));
          for (let i = 0; i < n; i++)
            for (let j = 0; j < P.length - 1; j++) {
              const x = mix(u, a, i / n),
                y = mix(u, a, (i + 1) / n);
              W.poly(
                [
                  [x, P[j][0], P[j][1]],
                  [y, P[j][0], P[j][1]],
                  [y, P[j + 1][0], P[j + 1][1]],
                  [x, P[j + 1][0], P[j + 1][1]],
                ],
                mul(mar(x, j, k), P[j + 1][1] > P[j][1] ? 0.8 : 1),
                {
                  e: [0, i === n - 1 ? 1 : 0, 0, i === 0 ? 1 : 0],
                },
              );
            }
          u = b;
        }
      });
      cut(TB, 32, { seed: 5, name: 'foot', kind: 'stone', brk: mul(MB, 0.85), rough: 0.1, fix: true });
      sides.forEach((w, k) => {
        const n = lite ? 1 : k % 2 ? 8 : 22;
        for (let i = 0; i < n; i++) {
          const m = new Mesh('tile'),
            a = mix(-w.l, w.l, i / n),
            b = mix(-w.l, w.l, (i + 1) / n),
            F = w.F;
          slab(m, F, a, b, YT - 0.7, YT + 1.0, -0.75, 0.0, RD);
          slab(m, F, a, b, YT - 0.72, YT - 0.45, -0.7, 0.22, mul(GO, 0.8));
          /* little roof: two slopes with rows */
          const q = lite ? 1 : Math.round((b - a) / 0.75);
          for (let j = 0; j < q; j++) {
            const x = mix(a, b, j / q),
              y = mix(a, b, (j + 1) / q),
              c = mix(x, y, 0.55);
            for (const [d, f] of [
              [0.32, 1],
              [-1.07, 0],
            ]) {
              const E = (u, h) => F(u, YT + 1.0 + h, d),
                I = (u, h) => F(u, YT + 1.55 + h, -0.375),
                Q = (A, B, C, D, cc) => (f ? m.quad(A, B, C, D, cc) : m.quad(D, C, B, A, cc));
              Q(E(x, 0), E(c, 0.12), I(c, 0.12), I(x, 0), TI);
              Q(E(c, 0.12), E(y, 0), I(y, 0), I(c, 0.12), TL);
              if (f) m.tri(E(x, 0), E(y, 0), E(c, 0.12), TL);
              else m.tri(E(y, 0), E(x, 0), E(c, 0.12), TL);
            }
          }
          m.quad(F(a, YT + 1, -1.07), F(b, YT + 1, -1.07), F(b, YT + 1, 0.32), F(a, YT + 1, 0.32), mul(TI, 0.6));
          m.tri(F(b, YT + 1, 0.32), F(b, YT + 1, -1.07), F(b, YT + 1.55, -0.375), TI).tri(
            F(a, YT + 1, -1.07),
            F(a, YT + 1, 0.32),
            F(a, YT + 1.55, -0.375),
            TI,
          );
          slab(m, F, a, b, YT + 1.5, YT + 1.78, -0.52, -0.23, TL);
          out(m, 'coping');
        }
      });
      /* ---- floors: terrace, platform of the hall, forecourt ---- */
      const floor = (x0, x1, z0, z1, y, g, th, n, seed, name, fix, col, hole) => {
        const TF = new Tiles(null, BR),
          nx = lite ? 1 : Math.round((x1 - x0) / g),
          nz = lite ? 1 : Math.round((z1 - z0) / g);
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const a = mix(x0, x1, i / nx),
              b = mix(x0, x1, (i + 1) / nx),
              c = mix(z0, z1, j / nz),
              d = mix(z0, z1, (j + 1) / nz);
            if (hole && hole((a + b) / 2, (c + d) / 2)) continue;
            const P = [
              [a, y, d],
              [b, y, d],
              [b, y, c],
              [a, y, c],
            ];
            TF.add(P, mul(col, 0.9 + 0.2 * hashI(i, j, seed)), { w: P.map((p) => [p[0], y - th, p[2]]) });
          }
        cut(TF, n, { seed, name, fix, rough: 0.1, cut: 0.2 });
      };
      floor(
        -WX + 0.7,
        WX - 0.7,
        -WZ + 0.7,
        WZ - 0.7,
        YT,
        3.2,
        0.8,
        40,
        11,
        'terrace',
        false,
        [0.34, 0.32, 0.3],
        lite ? null : (x, z) => Math.abs(x) < HA + 2 && Math.abs(z) < HB + 1,
      );
      {
        const a = HA + 2.8,
          b = HB + 2.1,
          TP = new Tiles(null, mul(MB, 0.8)),
          P = lite
            ? [
                [YT, 0.2],
                [YP, 0.2],
              ]
            : [
                [YT, 0.35],
                [YT + 0.3, 0.35],
                [YT + 0.4, 0.05],
                [YT + 1.0, 0.05],
                [YT + 1.15, 0.3],
                [YP, 0.35],
              ];
        four(a, b).forEach((w, k) => {
          const W = new Wall(TP, w.F, 1.2),
            n = lite ? 1 : Math.round(w.l);
          for (let j = 0; j < P.length - 1; j++)
            for (let i = 0; i < n; i++)
              W.mould(mix(-w.l, w.l, i / n), mix(-w.l, w.l, (i + 1) / n), [P[j], P[j + 1]], mar(i, j, k));
        });
        cut(TP, 24, { seed: 12, name: 'platform', brk: mul(MB, 0.85), rough: 0.1 });
        floor(-a - 0.35, a + 0.35, -b - 0.35, b + 0.35, YP, 3.4, 0.7, 28, 13, 'hall floor', false, [0.4, 0.38, 0.35]);
      }
      /* marble balustrade from p to q (x, y, z), posts every two metres */
      const rail = (p, q, name = 'balustrade', curve = 0) => {
        const L = Math.hypot(q[0] - p[0], q[2] - p[2]),
          d = [(q[0] - p[0]) / L, 0, (q[2] - p[2]) / L],
          s = [-d[2], 0, d[0]],
          n = Math.max(1, Math.round(L / 2.1)),
          at = (t) => (curve ? add(lerp3(p, q, t), [0, curve * Math.sin(t * Math.PI), 0]) : lerp3(p, q, t));
        if (lite) {
          const m = new Mesh(),
            A = at(0),
            B = at(1);
          m.quad(A, B, add(B, [0, 1, 0]), add(A, [0, 1, 0]), mul(MB, 0.8)).quad(
            B,
            A,
            add(A, [0, 1, 0]),
            add(B, [0, 1, 0]),
            mul(MB, 0.8),
          );
          far.push(m.end());
          return;
        }
        for (let g = 0; g < n; g += 5) {
          const m = new Mesh('stone'),
            e = Math.min(n, g + 5);
          for (let i = g; i < e; i++) {
            const a = at(i / n),
              b = at((i + 1) / n),
              c = mar(i, p[0], p[2] | 0);
            const post = (o) => {
              m.box(add(o, [0, 0.6, 0]), mul(d, 0.15), [0, 0.6, 0], mul(s, 0.15), c);
              m.lathe(
                o[0],
                o[2],
                [
                  [0.1, o[1] + 1.2],
                  [0.19, o[1] + 1.32],
                  [0.2, o[1] + 1.55],
                  [0.1, o[1] + 1.7],
                ],
                7,
                c,
              );
            };
            post(a);
            if (i === n - 1) post(b);
            const bar = (y0, y1, w) => {
              const A = add(a, d, 0.15),
                B = add(b, d, -0.15);
              m.bar(add(A, [0, (y0 + y1) / 2, 0]), add(B, [0, (y0 + y1) / 2, 0]), w, y1 - y0, mul(c, 0.96));
            };
            bar(0.02, 0.5, 0.16);
            bar(0.82, 1.0, 0.2);
            for (const t of [0.33, 0.67])
              m.box(add(lerp3(a, b, t), [0, 0.66, 0]), mul(d, 0.09), [0, 0.17, 0], mul(s, 0.08), c);
          }
          R.push(named(m, name));
        }
      };
      {
        const a = HA + 2.9,
          b = HB + 2.2;
        for (const s of [-1, 1]) {
          rail([-a, YP, s * b], [-4.4, YP, s * b]);
          rail([4.4, YP, s * b], [a, YP, s * b]);
          rail([s * a, YP, -b], [s * a, YP, b]);
          /* steps from the terrace to the platform */
          const m = new Mesh('stone');
          for (let i = 0; i < (lite ? 1 : 6); i++) {
            const h = lite ? 0.7 : 1.5 - (i + 1) * 0.22;
            m.bx(0, YT + h / 2, s * (b + 0.35 + 0.18 + i * 0.36), 8.2, h, lite ? 1.2 : 0.36, mar(i, 1));
          }
          out(m, 'steps');
        }
      }
      /* ---- the hall: columns, lattice doors, painted beams, brackets ---- */
      const bases = [];
      const col = (x, z, y0, y1, r, name) => {
        if (lite) {
          const m = new Mesh();
          m.lathe(
            x,
            z,
            [
              [r, y0],
              [r, y1],
            ],
            5,
            RC,
          );
          far.push(m.end());
          return;
        }
        const n = y1 < 22 ? 2 : 1;
        const S = shaft(
          () => [x, z],
          () => r,
          n > 1 ? [y0 + 0.3, mix(y0, y1, 0.48 + 0.1 * hashI(x, z, 2)), y1] : [y0, y1],
          12,
          () => RC,
          { flat: false, step: 4, amp: 0.4, kind: 'wood', brk: [0.42, 0.27, 0.13], name },
        );
        R.push(...S);
        if (n > 1) bases.push([x, z, r]);
      };
      const Y1 = 19.4,
        Y2 = 21.0;
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 6; j++) {
          const edge = i === 0 || i === 9 || j === 0 || j === 5;
          if (edge) col(UX[i], UZ[j], YP, Y1 + 0.6, 0.46, 'column');
          else if ((i === 1 || i === 8 || j === 1 || j === 4) && !lite) col(UX[i], UZ[j], YP, 26.4, 0.5, 'column');
        }
      for (let i = 0; i < bases.length; i++) {
        const m = new Mesh('stone');
        for (const [x, z, r] of bases.slice(i, i + 1))
          m.lathe(
            x,
            z,
            [
              [r * 1.7, YP],
              [r * 1.7, YP + 0.12],
              [r * 1.25, YP + 0.3],
              [r * 0.9, YP + 0.31],
            ],
            10,
            MB,
          );
        R.push(named(m, 'column bases', false));
      }
      /* lattice walls between the inner columns */
      const lattice = (F, a, b, y0, y1, leaf) => {
        const m = new Mesh('wood'),
          n = Math.max(1, Math.round((b - a) / leaf)),
          gd = mul(GO, 0.62);
        slab(m, F, a, b, y1 - 0.32, y1, -0.14, 0.14, RC);
        slab(m, F, a, b, y0, y0 + 0.22, -0.16, 0.16, RC);
        for (let i = 0; i < n; i++) {
          const u = mix(a, b, i / n),
            v = mix(a, b, (i + 1) / n),
            y = mix(y0, y1, y1 - y0 > 3 ? 0.36 : 0.1);
          slab(m, F, u, u + 0.14, y0 + 0.22, y1 - 0.32, -0.1, 0.1, RC);
          slab(m, F, v - 0.14, v, y0 + 0.22, y1 - 0.32, -0.1, 0.1, RC);
          slab(m, F, u + 0.14, v - 0.14, y0 + 0.22, y, -0.07, 0.07, mul(RC, 0.9));
          slab(m, F, u + 0.14, v - 0.14, y, y1 - 0.32, -0.02, 0.02, [0.1, 0.045, 0.025]);
          for (const f of [1, -1]) {
            const G2 = (x, w, d) => F(x, w, d * f);
            if (y1 - y0 > 3)
              for (const [p, q] of [[0.1, 0.9]]) {
                const L = [
                  G2(mix(u, v, 0.5), y0 + 0.32, 0.08),
                  G2(mix(u, v, q) - 0.06, (y0 + y) / 2 + 0.1, 0.08),
                  G2(mix(u, v, 0.5), y - 0.1, 0.08),
                  G2(mix(u, v, p) + 0.06, (y0 + y) / 2 + 0.1, 0.08),
                ];
                m.poly(f > 0 ? L : L.reverse(), gd);
              }
            const bar = (x0, x1, w0, w1) => {
              const L = [G2(x0, w0, 0.05), G2(x1, w0, 0.05), G2(x1, w1, 0.05), G2(x0, w1, 0.05)];
              m.poly(f > 0 ? L : L.reverse(), gd);
            };
            for (let k = 1; k < 4; k++) bar(mix(u, v, k / 4) - 0.03, mix(u, v, k / 4) + 0.03, y, y1 - 0.32);
            const kn = Math.round((y1 - 0.32 - y) / 0.42);
            for (let k = 1; k < kn; k++)
              bar(u + 0.14, v - 0.14, mix(y, y1 - 0.32, k / kn) - 0.03, mix(y, y1 - 0.32, k / kn) + 0.03);
          }
        }
        R.push(named(m, 'lattice'));
      };
      if (lite) {
        const m = new Mesh();
        m.bx(0, (YP + Y1) / 2, 0, 2 * 22.7, Y1 - YP, 2 * 9.4, [0.2, 0.03, 0.02]);
        m.bx(0, 25, 0, 2 * 25.6, 3.6, 2 * 10.4, [0.24, 0.035, 0.022]);
        m.bx(0, (Y1 + 20.9) / 2, 0, 2 * HA + 1, 20.9 - Y1, 2 * HB + 1, [0.05, 0.13, 0.17]);
        m.bx(0, 26.6, 0, 52.4, 1.0, 22, [0.05, 0.13, 0.17]);
        far.push(m.end());
      } else {
        const g = 0.5;
        for (const s of [-1, 1]) {
          const F = (u, v, d) => [s * u, v, s * (9.4 + d)];
          for (let i = 1; i < 8; i++) lattice(F, UX[i] + g, UX[i + 1] - g, YP, Y1, 1.5);
          const H = (u, v, d) => [s * (22.7 + d), v, -s * u];
          for (let j = 1; j < 4; j++) lattice(H, UZ[j] + g, UZ[j + 1] - g, YP, Y1, 1.55);
        }
      }
      if (!lite) {
        /* exhibition: glass cases, blank panels, benches, a model of the gate on a table, a carpet down the middle */
        const f = YP + 0.01;
        for (let i = 0; i < 7; i++) {
          const m = new Mesh('cloth');
          m.bx(-18.6 + i * 6.2, YP + 0.03, 0, 6.15, 0.05, 3.2, [0.36, 0.03, 0.025]).bx(
            -18.6 + i * 6.2,
            YP + 0.06,
            0,
            6.15,
            0.02,
            2.5,
            [0.44, 0.05, 0.035],
          );
          R.push(named(m, 'carpet', false));
        }
        for (let i = 0; i < 8; i++)
          for (const e of [-1, 1]) {
            const x = -19.6 + i * 5.6 + (i % 2) * 0.4;
            if (Math.abs(x) < 3.4) continue;
            R.push(
              i % 3 === 1
                ? thing('wood', 'panel', x, f, e * 6.2, Math.PI / 2, [
                    [0, 1.35, 0, 0.12, 2.5, 3, [0.5, 0.06, 0.04]],
                    [0.08, 1.5, 0, 0.05, 1.6, 2.4, [0.62, 0.57, 0.45]],
                    [-0.08, 1.5, 0, 0.05, 1.6, 2.4, [0.45, 0.5, 0.48]],
                    [0, 0.05, 1.2, 0.7, 0.1, 0.12, WDC],
                    [0, 0.05, -1.2, 0.7, 0.1, 0.12, WDC],
                  ])
                : showcase(x, f, e * (i % 3 ? 6.6 : 5.2), Math.PI / 2, i + (e > 0 ? 3 : 0)),
            );
            if (i % 2) R.push(bench(x + 2.2, f, e * 7.9, Math.PI / 2, [0.24, 0.05, 0.03]));
          }
        const m = new Mesh('wood');
        m.bx(0, f + 0.4, 5.6, 4.6, 0.8, 2.6, [0.16, 0.08, 0.045])
          .bx(0, f + 1.0, 5.6, 3.8, 0.4, 1.5, RC)
          .bx(0, f + 1.24, 5.6, 4.0, 0.08, 1.7, MB)
          .bx(0, f + 1.42, 5.6, 2.2, 0.28, 0.9, mul(RC, 1.3));
        m.quad([-1.4, f + 1.56, 6.25], [1.4, f + 1.56, 6.25], [1.1, f + 1.8, 5.6], [-1.1, f + 1.8, 5.6], TI).quad(
          [1.4, f + 1.56, 4.95],
          [-1.4, f + 1.56, 4.95],
          [-1.1, f + 1.8, 5.6],
          [1.1, f + 1.8, 5.6],
          TI,
        );
        m.tri([1.4, f + 1.56, 6.25], [1.4, f + 1.56, 4.95], [1.1, f + 1.8, 5.6], TI)
          .tri([-1.4, f + 1.56, 4.95], [-1.4, f + 1.56, 6.25], [-1.1, f + 1.8, 5.6], TI)
          .quad([-1.4, f + 1.56, 4.95], [1.4, f + 1.56, 4.95], [1.4, f + 1.56, 6.25], [-1.4, f + 1.56, 6.25], RC);
        R.push(named(m, 'model', false));
      }
      /* painted beam with panels of blue, green and gold, and the brackets above it */
      const beams = (a, b, X, Z, y, name) => {
        four(a, b).forEach((w, k) => {
          const U = k % 2 ? Z : X;
          for (let i = 0; i < U.length - 1; i++) {
            let m = new Mesh('wood');
            const u0 = U[i],
              u1 = U[i + 1],
              F = w.F,
              l = u1 - u0;
            slab(m, F, u0, u1, y, y + 0.85, -0.25, 0.25, BL);
            slab(m, F, u0, u1, y - 0.55, y - 0.12, -0.18, 0.18, GN);
            for (const f of [1, -1]) {
              const dec = (p, q, v0, v1, c, d) => {
                const L = [F(p, v0, d * f), F(q, v0, d * f), F(q, v1, d * f), F(p, v1, d * f)];
                m.poly(f > 0 ? L : L.reverse(), c);
              };
              dec(u0, u1, y + 0.02, y + 0.09, GO, 0.26);
              dec(u0, u1, y + 0.76, y + 0.83, GO, 0.26);
              for (const [p, q, c] of [
                [0.05, 0.09, GO],
                [0.1, 0.2, GN],
                [0.21, 0.24, GO],
                [0.76, 0.79, GO],
                [0.8, 0.9, GN],
                [0.91, 0.95, GO],
              ])
                dec(u0 + p * l, u0 + q * l, y + 0.12, y + 0.73, c, 0.262);
              const h = [
                F(u0 + 0.28 * l, y + 0.42, 0.262 * f),
                F(u0 + 0.36 * l, y + 0.14, 0.262 * f),
                F(u0 + 0.64 * l, y + 0.14, 0.262 * f),
                F(u0 + 0.72 * l, y + 0.42, 0.262 * f),
                F(u0 + 0.64 * l, y + 0.7, 0.262 * f),
                F(u0 + 0.36 * l, y + 0.7, 0.262 * f),
              ];
              m.poly(f > 0 ? h : h.reverse(), [0.34, 0.05, 0.03]);
              /* two gilded clouds in the red field */
              for (const t of [0.42, 0.58])
                dec(u0 + (t - 0.035) * l, u0 + (t + 0.035) * l, y + 0.3, y + 0.54, GO, 0.264);
              for (let j = 0; j < 4; j++)
                dec(u0 + (0.1 + 0.22 * j) * l, u0 + (0.24 + 0.22 * j) * l, y - 0.43, y - 0.24, j % 2 ? GO : BL, 0.19);
            }
            /* brackets */ R.push(named(m, name));
            m = new Mesh('wood');
            const n = Math.round(l / 1.5);
            for (let j = 0; j < n; j++) {
              const c = mix(u0, u1, (j + 0.5) / n),
                q = j % 2 ? [BL, GN] : [GN, BL];
              slab(m, F, c - 0.2, c + 0.2, y + 0.85, y + 1.07, -0.22, 0.3, q[0]);
              slab(m, F, c - 0.44, c + 0.44, y + 1.07, y + 1.27, 0.0, 0.42, q[1]);
              slab(m, F, c - 0.12, c + 0.12, y + 1.07, y + 1.42, 0.3, 0.86, q[0]);
              slab(m, F, c - 0.5, c + 0.5, y + 1.42, y + 1.62, 0.52, 0.92, q[1]);
            }
            slab(m, F, u0, u1, y + 0.85, y + 1.7, -0.2, -0.04, mul(RC, 0.75));
            R.push(named(m, 'brackets'));
          }
        });
      };
      if (!lite) {
        beams(HA, HB, UX, UZ, Y1, 'beam');
        const U2 = UX.slice(1, 9).map((x) => x * 1.115),
          Z2 = UZ.slice(1, 5).map((z) => z * 1.1);
        four(25.3, 10.34).forEach((w, k) => {
          const U = k % 2 ? Z2 : U2;
          for (let i = 0; i < U.length - 1; i++) lattice(w.F, U[i] + 0.05, U[i + 1] - 0.05, 23.2, 25.5, 1.55);
        });
        for (const x of U2)
          for (const z of [-10.34, 10.34])
            R.push(
              named(
                new Mesh('wood').lathe(
                  x,
                  z,
                  [
                    [0.4, 22.9],
                    [0.4, 25.5],
                  ],
                  10,
                  RC,
                ),
                'short column',
              ),
            );
        beams(25.3, 10.34, U2, Z2, 25.5, 'beam');
        /* ceiling and trusses */
        for (let i = 0; i < 7; i++) {
          const m = new Mesh('wood'),
            x = (UX[i + 1] + UX[i + 2]) / 2,
            w = UX[i + 2] - UX[i + 1];
          m.bx(x, 22.3, 0, w, 0.35, 20, [0.3, 0.17, 0.08]);
          R.push(named(m, 'ceiling'));
          const t = new Mesh('wood');
          for (const s of [-1, 1]) t.bar([x, 27.4, s * 10], [x, 33.2, 0], 0.4, 0.5, [0.27, 0.15, 0.07]);
          t.bar([x, 27.4, -10], [x, 27.4, 10], 0.4, 0.55, [0.27, 0.15, 0.07]).bar(
            [x, 27.4, 0],
            [x, 33.2, 0],
            0.35,
            0.35,
            [0.27, 0.15, 0.07],
          );
          R.push(named(t, 'truss'));
        }
      }
      /* ---- roofs ---- */
      const beast = (m, p, d, s) => {
        /* a small sitting animal */
        const q = (z, y) => [p[0] + d[0] * z * s, p[1] + y * s, p[2] + d[2] * z * s],
          a = Math.atan2(d[0], d[2]);
        blob(m, q(-0.05, 0.3), [0.17 * s, 0.32 * s, 0.24 * s], TL, a, -0.35, 6, 4);
        blob(m, q(0.18, 0.68), [0.14 * s, 0.16 * s, 0.19 * s], TL, a, 0, 6, 4);
        blob(m, q(-0.3, 0.42), [0.05 * s, 0.26 * s, 0.07 * s], TI, a, 0.3, 5, 3);
      };
      const skirt = (a, b, e, h, y1, seed, n) => {
        const TR = new Tiles(null, mul(GN, 0.8));
        eav.roofAt(a, b, e, h, y1, 0, 0, 1.15).forEach((s) => eav.rows(TR, s, 4, lite, seed));
        if (lite) {
          far.push(plain(TR));
          return;
        }
        R.push(
          ...frac(TR, n, {
            seed,
            warp: 0.9,
            wf: 0.5,
            rough: 0.05,
            cut: 0,
            kind: 'tile',
            brk: [0.33, 0.2, 0.1],
            ci: [0.2, 0.1, 0.05],
            fix: false,
            name: 'roof',
          }),
        );
        const rf = eav.roofAt(a, b, e, h, y1, 0, 0, 1.15)[0];
        for (const [sx, sz] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]) {
          const L = [];
          for (let i = 0; i <= 6; i++) {
            const s = 0.02 + (i / 6) * 0.94,
              p = rf.R(-(a + e * s), s, 0.12);
            L.push([sx * (a + e * s), p[1], sz * (b + e * s)]);
          }
          R.push(...eav.ridge(L, 0.24, 0.62, { face2: 0.4, cut: 2 }).map((v) => Object.assign(v, { name: 'ridge' })));
          const m = new Mesh('tile'),
            d = unit([sx, 0, sz]);
          for (let i = 0; i < 7; i++) {
            const t = 3.3 + i * 0.38,
              k = Math.min(5, t | 0),
              p = lerp3(L[k], L[k + 1], t - k);
            beast(m, add(p, [0, 0.55, 0]), d, i === 0 ? 1.3 : 0.85);
          }
          R.push(named(m, 'beasts'));
        }
      };
      skirt(25.9, 10.9, 6.0, 2.75, 23.7, 41, 84);
      skirt(23.2, 7.7, 6.1, 3.1, 30.15, 43, 74);
      for (const s of [-1, 1]) {
        const G = gab.gable((x, y, z) => [s * z, y, -s * x], 8.1, 4.5, 23.9, 0, 30.2, { down: 0.5, lite });
        if (lite) far.push(plain(G.T), G[G.length - 1]);
        else R.push(...G.filter((m) => m.name !== 'ridge'));
        const F = (u, v, d) => [s * u, v, s * d];
        for (let i = 0; i < (lite ? 1 : 5); i++) {
          const m = new Mesh('tile'),
            a = mix(0, 23.6, lite ? 0 : i / 5),
            b = mix(0, 23.6, lite ? 1 : (i + 1) / 5);
          slab(m, F, a, b, 34.3, 35.35, -0.22, 0.22, TL);
          slab(m, F, a, b, 34.45, 34.62, -0.34, 0.34, TI);
          slab(m, F, a, b, 35.3, 35.5, -0.34, 0.34, TL);
          out(m, 'main ridge');
        }
        /* dragon-fish that bites the ridge */
        const m = new Mesh('tile'),
          O2 = [
            [24.3, 34.0],
            [24.5, 35.5],
            [24.75, 36.6],
            [24.45, 37.6],
            [23.75, 38.0],
            [23.2, 37.65],
            [23.3, 37.15],
            [23.8, 37.2],
            [23.95, 36.75],
            [23.5, 36.4],
            [22.9, 36.1],
            [22.3, 35.6],
            [22.6, 35.1],
            [22.4, 34.6],
            [23.0, 34.0],
          ],
          c = [23.75, 35.2];
        for (const d of [0.3, -0.3]) {
          const P = O2.map((p) => F(p[0], p[1], d)),
            C = F(c[0], c[1], d * 1.5);
          for (let i = 0; i < P.length; i++) {
            const j = (i + 1) % P.length;
            if (d > 0) m.tri(P[i], P[j], C, i % 2 ? TL : TI);
            else m.tri(P[j], P[i], C, i % 2 ? TL : TI);
          }
        }
        for (let i = 0; i < O2.length; i++) {
          const j = (i + 1) % O2.length;
          m.quad(
            F(O2[i][0], O2[i][1], -0.3),
            F(O2[j][0], O2[j][1], -0.3),
            F(O2[j][0], O2[j][1], 0.3),
            F(O2[i][0], O2[i][1], 0.3),
            TL,
          );
        }
        out(m, 'ridge dragon');
      }
      /* ---- forecourt with the moat and seven bridges ---- */
      const ZA = -33,
        ZB = -44,
        ZC = -50,
        stone = [0.42, 0.4, 0.37];
      floor(
        -WX - 3,
        WX + 3,
        ZA,
        WZ + BT + 3,
        G0,
        4.4,
        0.9,
        46,
        51,
        'pavement',
        true,
        stone,
        lite
          ? null
          : (x, z) => Math.abs(x) < WX - 2 && Math.abs(z) < WZ - 4 && !PA.some(([c, r]) => Math.abs(x - c) < r + 2.6),
      );
      floor(-WX - 3, WX + 3, ZC, ZB, G0, 4.4, 0.9, 16, 52, 'pavement', true, stone);
      {
        /* edges of the raised court: steps in front and behind, low walls beside, quays along the water */
        const m = new Mesh('stone', true),
          X = WX + 3,
          zb = WZ + BT + 3;
        for (let i = 0; i < (lite ? 2 : 6); i++) {
          const k = lite ? 2 : 6,
            h = G0 * (1 - (i + 1) / (k + 1)),
            d = 2.4 / k;
          m.bx(0, h / 2, ZC - (i + 0.5) * d, 2 * X, h, d, mar(i, 3));
          m.bx(0, h / 2, zb + (i + 0.5) * d, 2 * X, h, d, mar(i, 4));
        }
        for (const s of [-1, 1]) {
          m.bx(s * (X + 0.03), G0 / 2 - 0.02, (ZA + zb) / 2, 0.8, G0 - 0.04, zb - ZA, mul(MB, 0.85));
          m.bx(s * (X + 0.03), G0 / 2 - 0.02, (ZC + ZB) / 2, 0.8, G0 - 0.04, ZB - ZC, mul(MB, 0.85));
        }
        m.bx(0, G0 / 2 - 0.02, ZC + 0.37, 2 * X, G0 - 0.04, 0.8, mul(MB, 0.7)).bx(
          0,
          G0 / 2 - 0.02,
          zb - 0.37,
          2 * X,
          G0 - 0.04,
          0.8,
          mul(MB, 0.7),
        );
        m.bx(0, G0 / 2 - 0.02, ZA + 0.25, 2 * X, G0 - 0.04, 0.6, mul(MB, 0.85)).bx(
          0,
          G0 / 2 - 0.02,
          ZB - 0.25,
          2 * X,
          G0 - 0.04,
          0.6,
          mul(MB, 0.85),
        );
        out(m, 'quay');
        const w = new Mesh('glass', true);
        w.bx(0, 0.07, (ZA + ZB) / 2, 2 * X, 0.14, ZA - ZB, [0.035, 0.07, 0.055]);
        for (const s of [-1, 1]) w.bx(s * X, G0 / 2, (ZA + ZB) / 2, 0.5, G0, ZA - ZB, mul(MB, 0.6));
        out(w, 'water');
        const BG = [
          [-45, 5.4],
          [-22, 5.4],
          [-11.6, 6.2],
          [0, 8.6],
          [11.6, 6.2],
          [22, 5.4],
          [45, 5.4],
        ];
        let x = -X;
        for (const [c, b] of [...BG, [X, 0]]) {
          for (const z of [ZA, ZB]) rail([x + (x > -X ? 0.4 : 0), G0, z], [c - b / 2 - (b ? 0.4 : 0), G0, z]);
          x = c + b / 2;
        }
        for (const [c, b] of BG) {
          const N = lite ? 4 : 12,
            top = (t) => G0 + 0.02 + (b > 6 ? 1.35 : 1.1) * Math.sin(t * Math.PI),
            low = (t) => {
              /* three arches, the middle one wider */
              const q = [
                [0.06, 0.32],
                [0.36, 0.64],
                [0.68, 0.94],
              ].find(([p, r]) => t > p && t < r);
              if (!q) return 0.05;
              const e = (t - (q[0] + q[1]) / 2) / ((q[1] - q[0]) / 2);
              return Math.max(0.05, 0.05 + (top((q[0] + q[1]) / 2) - 0.75) * Math.sqrt(Math.max(0, 1 - e * e)));
            },
            Zt = (t) => mix(ZA + 0.8, ZB - 0.8, t);
          for (let g = 0; g < (lite ? 1 : 4); g++) {
            const s = new Mesh('stone'),
              a = lite ? 0 : g / 4,
              e = lite ? 1 : (g + 1) / 4,
              n = lite ? N : 8;
            for (let i = 0; i < n; i++) {
              const t = mix(a, e, i / n),
                u = mix(a, e, (i + 1) / n),
                x0 = c - b / 2,
                x1 = c + b / 2,
                P = (x, y, t) => [x, y, Zt(t)],
                k = mar(i + g * 7, c);
              s.quad(P(x0, top(t), t), P(x1, top(t), t), P(x1, top(u), u), P(x0, top(u), u), mul(k, 0.92));
              s.quad(P(x0, low(u), u), P(x1, low(u), u), P(x1, low(t), t), P(x0, low(t), t), mul(k, 0.6));
              s.quad(P(x1, low(t), t), P(x1, low(u), u), P(x1, top(u), u), P(x1, top(t), t), k);
              s.quad(P(x0, low(u), u), P(x0, low(t), t), P(x0, top(t), t), P(x0, top(u), u), k);
              if (i === 0) s.quad(P(x0, low(t), t), P(x1, low(t), t), P(x1, top(t), t), P(x0, top(t), t), k);
              if (i === n - 1) s.quad(P(x1, low(u), u), P(x0, low(u), u), P(x0, top(u), u), P(x1, top(u), u), k);
            }
            out(s, 'bridge');
          }
          for (const s of [-1, 1])
            for (let i = 0; i < 2; i++)
              rail(
                [c + s * (b / 2 - 0.2), top(i / 2), Zt(i / 2)],
                [c + s * (b / 2 - 0.2), top((i + 1) / 2), Zt((i + 1) / 2)],
                'bridge rail',
                (b > 6 ? 1.35 : 1.1) * 0.2,
              );
        }
      }
      /* ---- two lions and two marble columns ---- */
      for (const s of [-1, 1]) {
        const c = mul(MB, 0.88),
          dk = mul(MB, 0.7),
          ox = s * 7.6,
          oz = -28;
        if (lite) {
          far.push(
            new Mesh()
              .bx(ox, 2.1, oz, 1.8, 1.8, 2.4, c)
              .bx(ox, 3.8, oz - 0.1, 1.2, 1.8, 1.5, c)
              .end(),
          );
          far.push(
            new Mesh()
              .lathe(
                s * 31,
                -28.5,
                [
                  [0.55, G0],
                  [0.5, 10.4],
                  [0.8, 10.5],
                  [0.1, 11.6],
                ],
                6,
                c,
              )
              .end(),
          );
          continue;
        }
        const p = new Mesh('stone', true);
        p.bx(ox, G0 + 0.2, oz, 2.4, 0.4, 3.1, dk)
          .bx(ox, G0 + 0.9, oz, 2.0, 1.0, 2.7, c)
          .bx(ox, G0 + 1.5, oz, 2.3, 0.22, 3.0, c);
        R.push(named(p, 'lion base'));
        const m = new Mesh('stone'),
          y = G0 + 1.6,
          q = (x, v, z) => [ox + x, y + v, oz + z],
          B = (x, v, z, a, b, d, k = c, rx = 0, nu = 10, nv = 7) => blob(m, q(x, v, z), [a, b, d], k, 0, rx, nu, nv);
        B(0, 0.75, 0.5, 0.66, 0.72, 0.8);
        for (const e of [-1, 1]) {
          B(e * 0.5, 0.5, 0.5, 0.3, 0.52, 0.6);
          B(e * 0.55, 0.14, 0.05, 0.22, 0.16, 0.42);
          B(e * 0.36, 0.85, -0.62, 0.2, 0.86, 0.23);
          B(e * 0.38, 0.13, -0.86, 0.25, 0.17, 0.34);
        }
        B(0, 1.35, -0.1, 0.58, 0.95, 0.6, c, -0.35);
        B(0, 2.25, -0.38, 0.66, 0.64, 0.6);
        B(0, 2.08, -0.88, 0.4, 0.3, 0.34);
        B(0, 1.86, -0.86, 0.33, 0.14, 0.27, dk);
        B(0, 2.27, -1.14, 0.17, 0.13, 0.12);
        for (const e of [-1, 1]) {
          B(e * 0.25, 2.48, -0.9, 0.13, 0.12, 0.1, dk);
          B(e * 0.27, 2.62, -0.84, 0.2, 0.09, 0.14);
          B(e * 0.6, 2.6, -0.4, 0.1, 0.2, 0.16);
        }
        /* curls of the mane */
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 9; j++) {
            const a = (j / 8) * Math.PI * 1.25 - Math.PI * 0.125,
              b = 0.25 + i * 0.42;
            B(
              0.68 * Math.cos(a),
              2.25 + 0.66 * Math.sin(a) * Math.cos(b - 0.3),
              -0.42 + 0.62 * Math.sin(b),
              0.16,
              0.16,
              0.16,
              j % 2 ? c : mul(c, 0.92),
              0,
              6,
              5,
            );
          }
        for (let i = 0; i < 5; i++) B(0, 0.5 + i * 0.27, 1.22 - 0.05 * i, 0.2, 0.2, 0.17, c, 0, 7, 5);
        B(s * 0.38, 0.3, -1.05, 0.32, 0.32, 0.32, dk);
        R.push(named(m, 'lion'));
        /* column with a cloud board and a sitting beast on its dish */
        const cx = s * 31,
          cz = -28.5,
          b = new Mesh('stone', true);
        b.lathe(
          cx,
          cz,
          [
            [1.7, G0],
            [1.7, G0 + 0.25],
            [1.4, G0 + 0.4],
            [1.4, G0 + 0.85],
            [1.65, G0 + 1.0],
            [1.65, G0 + 1.2],
            [0.8, G0 + 1.3],
          ],
          8,
          c,
          Math.PI / 8,
        );
        R.push(named(b, 'column base'));
        /* a dragon winds up the shaft: a raised band */
        R.push(
          ...shaft(
            () => [cx, cz],
            (y, j) => 0.52 - 0.008 * y + 0.09 * Math.max(0, Math.cos((j / 16) * TAU - y * 1.9)) ** 5,
            [G0 + 1.28, 4.6, 7.1, 9.5],
            16,
            (j, y) => mul(MB, 0.86 + 0.18 * Math.max(0, Math.cos((j / 16) * TAU - y * 1.9))),
            { step: 0.3, amp: 0.25, brk: mul(MB, 0.8), name: 'marble column' },
          ),
        );
        const w = new Mesh('stone'),
          Lc = [
            [-1.5, 8.2],
            [-0.4, 7.9],
            [0.9, 8.0],
            [2.0, 8.35],
            [2.35, 8.9],
            [1.7, 9.15],
            [0.8, 8.9],
            [-0.5, 8.95],
            [-1.3, 8.75],
          ].map(([u, v]) => [u * s, v]);
        for (let i = 0; i < Lc.length; i++) {
          const a = Lc[i],
            e = Lc[(i + 1) % Lc.length],
            f = s > 0,
            g = [0.3 * s, 8.5];
          const Q = (z, r) => {
            const P = [
              [cx + a[0], a[1], z],
              [cx + e[0], e[1], z],
              [cx + g[0], g[1], z],
            ];
            w.poly(r === f ? P : P.reverse(), c);
          };
          Q(cz + 0.14, true);
          Q(cz - 0.14, false);
          const P = [
            [cx + a[0], a[1], cz - 0.14],
            [cx + e[0], e[1], cz - 0.14],
            [cx + e[0], e[1], cz + 0.14],
            [cx + a[0], a[1], cz + 0.14],
          ];
          w.poly(f ? P : P.reverse(), c);
        }
        R.push(named(w, 'cloud board'));
        const t = new Mesh('stone');
        t.lathe(
          cx,
          cz,
          [
            [0.42, 9.45],
            [0.95, 9.7],
            [1.0, 9.95],
            [0.5, 10.1],
          ],
          16,
          c,
        );
        blob(t, [cx, 10.55, cz], [0.32, 0.55, 0.42], c, 0, -0.3);
        blob(t, [cx, 11.2, cz - 0.28], [0.27, 0.28, 0.36], c);
        R.push(named(t, 'column top'));
      }
      /* plain red lanterns under the front eaves */
      if (!lite)
        for (let i = 1; i < 8; i++) {
          if (i === 4) continue;
          const m = new Mesh('wood'),
            x = (UX[i] + UX[i + 1]) / 2;
          m.lathe(
            x,
            -HB + 1.8,
            [
              [0.3, 16.95],
              [0.34, 17.1],
              [0.85, 17.4],
              [1.02, 17.85],
              [0.85, 18.3],
              [0.34, 18.6],
              [0.3, 18.75],
            ],
            14,
            (q) => (q === 0 || q === 5 ? GO : [0.62, 0.035, 0.02]),
          );
          m.bar([x, 18.75, -HB + 1.8], [x, 20.3, -HB + 1.8], 0.06, 0.06, [0.05, 0.04, 0.03]);
          R.push(named(m, 'lantern'));
        }
      return lite ? join(far) : R;
    };
    const LI = [];
    for (let i = -4; i <= 4; i++) {
      LI.push([i * 7, 16.8, -HB - 1.6, 1, 0.66, 0.32, 1.6], [i * 6.4, 24, -12.4, 1, 0.68, 0.34, 1.2]);
      if (i) LI.push([i * 13.4, 2.2, -23.4, 1, 0.55, 0.3, 1.5]);
    }
    for (const [c] of PA) LI.push([c, 5.6, -10, 1, 0.7, 0.4, 1], [c, 5.6, 10, 1, 0.7, 0.4, 1]);
    Lm.K.tiananmen = {
      w: 127,
      d: 80,
      h: 38,
      base: 'ground',
      flood: true,
      emit: LI,
      build() {
        return { pieces: finer(1.6, () => make(false)), far: make(true), trees: [] };
      },
    };
  }
  /*</tian>*/
  /*<pearl>*/

  /* ================= Broadcast tower with glass orbs. A design of its own: three splayed columns, a coral orb with a ring deck low down,
     a string of lanterns, a jade orb above, needle with light rings ================= */
  {
    const H = 456,
      CON = [0.5, 0.49, 0.47],
      ST = [0.46, 0.48, 0.5],
      CO = [
        [0.55, 0.1, 0.12],
        [0.68, 0.2, 0.14],
        [0.42, 0.06, 0.16],
        [0.74, 0.34, 0.2],
      ],
      JA = [
        [0.05, 0.34, 0.3],
        [0.1, 0.45, 0.4],
        [0.04, 0.22, 0.3],
        [0.3, 0.56, 0.5],
      ],
      Y1 = 98 /* lower orb */,
      Y2 = 286,
      LAN = [
        [141, 8.4],
        [167, 7.8],
        [192, 7.2],
        [216, 6.7],
        [239, 6.2],
      ];
    /* the columns lean in from wide feet and then stand upright */
    const rc = (y) => 8.6 + 27 * Math.pow(clamp(1 - y / 98, 0, 1), 2.1);
    const make = (lite) => {
      const R = [],
        far = [],
        out = (m, name, fix) => (lite ? far.push(m.end()) : R.push(named(m, name, fix)));
      const smooth = (at, r, ys, m, c, o) => {
        if (lite) {
          const g = new Mesh();
          for (let i = 0; i < ys.length - 1; i++) {
            const a = at(ys[i]),
              b = at(ys[i + 1]);
            g.tube(
              [
                [a[0], ys[i], a[1]],
                [b[0], ys[i + 1], b[1]],
              ],
              r(ys[i]),
              6,
              c(0, ys[i]),
              false,
            );
          }
          far.push(g.end());
        } else R.push(...shaft(at, r, ys, m, c, { flat: false, brk: [0.4, 0.38, 0.35], amp: 0.7, ...o }));
      };
      const lay = (a, b, h) =>
        Array.from({ length: Math.max(1, Math.round((b - a) / h)) + 1 }, (_, i, A) =>
          mix(a, b, i / Math.max(1, Math.round((b - a) / h))),
        );
      /* ---- columns, struts ---- */
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + Math.PI / 2,
          at = (y) => [rc(y) * Math.cos(a), rc(y) * Math.sin(a)];
        smooth(
          at,
          (y) => 4.3 - 0.0022 * y,
          lay(0, 276, lite ? 24 : 6.2),
          16,
          (j, y) => mul(CON, (Math.round(y / 4) % 6 === 0 ? 0.8 : 1) * (0.96 + 0.08 * vn3(j, y * 0.1, k, 3))),
          { step: 4, fix: true, name: 'column' },
        );
        /* slanted struts from the ground to the ring deck */
        for (const s of [-1, 1]) {
          const p = a + s * 0.42,
            A = [47 * Math.cos(p), 0, 47 * Math.sin(p)],
            B = [31 * Math.cos(a + s * 0.8), 92, 31 * Math.sin(a + s * 0.8)],
            n = lite ? 1 : 15;
          for (let i = 0; i < n; i++) {
            const m = new Mesh('metal');
            m.tube(
              [lerp3(A, B, i / n), lerp3(A, B, (i + 1) / n)],
              (t) => 1.75 - (0.4 * (i + t)) / n,
              lite ? 5 : 10,
              mul(ST, 1.05),
            );
            out(m, 'strut', i === 0);
          }
        }
      }
      /* cross rings between the columns */
      for (const y of [124, 154, 180, 204, 228, 252]) {
        const m = new Mesh('stone');
        for (let k = 0; k < 3; k++) {
          const p = (j) => [
            8.6 * Math.cos((j / 3) * TAU + Math.PI / 2),
            y,
            8.6 * Math.sin((j / 3) * TAU + Math.PI / 2),
          ];
          m.bar(p(k), p(k + 1), 2.2, 1.7, mul(CON, 0.9));
        }
        out(m, 'cross beam');
      }
      /* ---- an orb: faceted skin with panes and steel joints, ribs, floors ---- */
      const orb = (cy, rx, ry, nu, nv, pc, pal, floors, seed, inner) => {
        const pt = (i, j, k = 0) => {
            const b = (j / nv - 0.5) * Math.PI * 0.94,
              a = ((i + (j % 2) * 0.5) / nu) * TAU;
            return [
              (rx - k) * Math.cos(b) * Math.cos(a),
              cy + (ry - k) * Math.sin(b),
              (rx - k) * Math.cos(b) * Math.sin(a),
            ];
          },
          G = new Tiles(null, [0.16, 0.17, 0.19]),
          tri = (L, q) => {
            const P = L.map(([i, j]) => pt(i, j)),
              W = L.map(([i, j]) => pt(i, j, 0.5));
            if (dot(cross(sub(P[1], P[0]), sub(P[2], P[0])), sub(P[0], [0, cy, 0])) < 0) {
              P.reverse();
              W.reverse();
            }
            const c = mul(pal[(hashI(q, seed, 4) * pal.length) | 0], 0.85 + 0.35 * hashI(q, seed, 7)),
              band = Math.abs(L[0][1] - nv / 2) < 0.6 && Math.abs(L[1][1] - nv / 2) < 0.6 && false;
            if (lite) {
              G.add(P, band ? ST : c, { w: W });
              return;
            }
            /* steel joint all round, pane inside, a little raised to a point: it glitters */
            const u = G.id++,
              m = [0, 1, 2].map((x) => (P[0][x] + P[1][x] + P[2][x]) / 3),
              I = P.map((p) => lerp3(p, m, 0.1)),
              n = unit(sub(m, [0, cy, 0])),
              tip = add(m, n, 0.012 * rx);
            for (let x = 0; x < 3; x++) {
              const y = (x + 1) % 3;
              G.add([P[x], P[y], I[y], I[x]], ST, { u, w: [W[x], W[y], W[y], W[x]] });
              G.add([I[x], I[y], tip], mul(c, [0.8, 1.05, 1.25][x]), {
                u,
                w: [W[x], W[y], W[(x + 2) % 3]].map((w) => (x === 0 ? w : W[0])),
              });
            }
          };
        let q = 0;
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const e = j % 2;
            tri(
              [
                [i, j],
                [i + 1, j],
                [i + e, j + 1],
              ],
              q++,
            );
            tri(
              [
                [i + e, j + 1],
                [i + 1 + e, j + 1],
                [i + 1, j],
              ],
              q++,
            );
          }
        if (lite) far.push(plain(G));
        else
          R.push(
            ...frac(G, pc, {
              seed,
              warp: 0.12 * rx,
              wf: 1.6 / rx,
              rough: 0,
              cut: 0,
              kind: 'glass',
              brk: [0.3, 0.34, 0.36],
              ci: [0.14, 0.15, 0.17],
              fix: false,
              name: 'orb skin',
            }),
          );
        for (const s of [-1, 1]) {
          const m = new Mesh('metal'),
            r = rx * 0.17,
            y = cy + s * ry * 0.992;
          m.lathe(
            0,
            0,
            s > 0
              ? [
                  [r, y - 1.4],
                  [r, y],
                  [r * 0.6, y + 1.2],
                ]
              : [
                  [r * 0.6, y - 1.2],
                  [r, y],
                  [r, y + 1.4],
                ],
            lite ? 8 : 18,
            ST,
          );
          out(m, 'orb cap');
        }
        if (lite || !inner) return;
        /* ribs */
        for (let k = 0; k < 9; k++) {
          const m = new Mesh('metal'),
            a = (k / 9) * TAU,
            L = [];
          for (let i = 0; i <= 10; i++) {
            const b = (i / 10 - 0.5) * Math.PI * 0.86;
            L.push([
              (rx - 1.1) * Math.cos(b) * Math.cos(a),
              cy + (ry - 1.1) * Math.sin(b),
              (rx - 1.1) * Math.cos(b) * Math.sin(a),
            ]);
          }
          for (let i = 0; i < 10; i += 2)
            R.push(
              named(
                new Mesh('metal')
                  .bar(L[i], L[i + 1], 0.5, 0.9, mul(ST, 0.6))
                  .bar(L[i + 1], L[i + 2], 0.5, 0.9, mul(ST, 0.6)),
                'ribs',
              ),
            );
          for (const y of floors) {
            const r = (rx - 1.2) * Math.sqrt(Math.max(0, 1 - ((y - cy) / (ry - 1.1)) ** 2));
            m.bar(
              [5 * Math.cos(a), y - 0.7, 5 * Math.sin(a)],
              [r * Math.cos(a), y - 0.7, r * Math.sin(a)],
              0.4,
              0.8,
              mul(ST, 0.55),
            );
          }
          R.push(named(m, 'ribs'));
        }
        /* floors in sectors, a parapet and rows of seats and tables near the glass */
        for (const y of floors) {
          const r = (rx - 1.4) * Math.sqrt(Math.max(0, 1 - ((y - cy) / (ry - 1.1)) ** 2)),
            n = r > 14 ? 9 : 5;
          for (let k = 0; k < n; k++) {
            const m = new Mesh('stone').as(0),
              o = new Mesh('wood'),
              w = new Mesh('metal'),
              K = 4,
              c = mul([0.42, 0.4, 0.37], 0.9 + 0.2 * hashI(k, y | 0, 3)),
              cp = k % 2 ? [0.16, 0.2, 0.26] : [0.3, 0.17, 0.09];
            for (let i = 0; i < K; i++) {
              const a = ((k + i / K) / n) * TAU,
                b = ((k + (i + 1) / K) / n) * TAU,
                p = (q, h, t) => [q * Math.cos(t), h, q * Math.sin(t)],
                r0 = 4;
              m.as(13).quad(p(r0, y, b), p(r, y, b), p(r, y, a), p(r0, y, a), cp);
              m.as(15).quad(
                p(r0, y - 0.35, a),
                p(r, y - 0.35, a),
                p(r, y - 0.35, b),
                p(r0, y - 0.35, b),
                [0.66, 0.65, 0.62],
              );
              if (i % 2)
                m.as(16).quad(
                  p(r - 5, y - 0.37, a),
                  p(r - 1.8, y - 0.37, a),
                  p(r - 1.8, y - 0.37, a + 0.09),
                  p(r - 5, y - 0.37, a + 0.09),
                  [1, 0.93, 0.8],
                );
              m.as(0);
              m.quad(p(r, y - 0.35, b), p(r, y - 0.35, a), p(r, y, a), p(r, y, b), ST);
              m.quad(p(r0, y - 0.35, a), p(r0, y - 0.35, b), p(r0, y, b), p(r0, y, a), c);
              if (i === 0) m.quad(p(r0, y - 0.35, a), p(r0, y, a), p(r, y, a), p(r, y - 0.35, a), c);
              if (i === K - 1) m.quad(p(r, y - 0.35, b), p(r, y, b), p(r0, y, b), p(r0, y - 0.35, b), c);
              const t = (a + b) / 2;
              o.lathe(
                (r - 2.6) * Math.cos(t),
                (r - 2.6) * Math.sin(t),
                [
                  [0.12, y],
                  [0.12, y + 0.7],
                  [0.7, y + 0.72],
                  [0.7, y + 0.8],
                ],
                7,
                [0.5, 0.42, 0.33],
              );
              for (const h of [0.55, 1.05])
                w.bar(
                  p(r - 0.5, y + h, a),
                  p(r - 0.5, y + h, b),
                  0.06,
                  0.06,
                  h > 1 ? [0.6, 0.6, 0.58] : GRY,
                  [0, 1, 0],
                );
              w.bx(p(r - 0.5, 0, a)[0], y + 0.53, p(r - 0.5, 0, a)[2], 0.07, 1.06, 0.07, GRY);
              if (r > 14 && i % 2)
                o.bx(
                  (r - 6.4) * Math.cos(t),
                  y + 0.22,
                  (r - 6.4) * Math.sin(t),
                  1.1,
                  0.44,
                  1.1,
                  k % 2 ? [0.34, 0.1, 0.07] : [0.1, 0.2, 0.22],
                );
              if (hashI(k * 5 + i, y | 0, 8) < 0.62)
                for (const e of [-1, 1])
                  PP.push([
                    (r - 2.6) * Math.cos(t + e * 0.06),
                    y + 0.3,
                    (r - 2.6) * Math.sin(t + e * 0.06),
                    t - (e * Math.PI) / 2,
                    5,
                    0,
                  ]);
              else if (i === 1) PP.push([(r - 1.2) * Math.cos(t), y, (r - 1.2) * Math.sin(t), t, 1, 0]);
              if (i === 2 && k % 2)
                PP.push([(r - 4.4) * Math.cos(t), y, (r - 4.4) * Math.sin(t), t + Math.PI / 2, 2, 3]);
              for (const e of [-0.05, 0.05])
                o.bx(
                  (r - 2.6) * Math.cos(t + e * 1.2),
                  y + 0.4,
                  (r - 2.6) * Math.sin(t + e * 1.2),
                  0.5,
                  0.8,
                  0.5,
                  i % 2 ? [0.5, 0.12, 0.1] : [0.1, 0.22, 0.25],
                );
            }
            R.push(named(m, 'floor'), named(o, 'tables', false), named(w, 'railing', false));
          }
        }
      };
      orb(Y1, 25, 21, lite ? 14 : 26, lite ? 8 : 14, 96, CO, [84, 91, 98, 105, 112], 5, true);
      orb(Y2, 21.5, 20.5, lite ? 14 : 24, lite ? 8 : 14, 84, JA, [274, 280.5, 287, 293.5, 300], 6, true);
      LAN.forEach(([y, r], i) =>
        orb(y, r, r * 1.18, lite ? 8 : 12, lite ? 4 : 8, 9, i % 2 ? JA : CO, [], 10 + i, false),
      );
      orb(349, 8.6, 9.6, lite ? 8 : 14, lite ? 4 : 8, 14, CO, [], 20, false);
      /* lift shaft in the axis */
      smooth(
        () => [0, 0],
        () => 2.4,
        lay(0, 276, 11.5),
        10,
        () => mul(CON, 0.75),
        { step: 12, fix: true, name: 'lift shaft' },
      );
      smooth(
        () => [0, 0],
        (y) => mix(5.4, 3.4, (y - 300) / 42),
        lay(300, 342, lite ? 42 : 6),
        14,
        () => CON,
        { step: 5, name: 'neck' },
      );
      /* ring deck round the lower orb */
      {
        const n = lite ? 1 : 30,
          Rr = 33,
          y = 95;
        for (let k = 0; k < n; k++) {
          const m = new Mesh('metal'),
            K = lite ? 18 : 2,
            L = [];
          for (let i = 0; i <= K; i++) L.push(((k + i / K) / n) * TAU);
          const pr = [
              [-2.6, 0],
              [-1.6, -1.5],
              [1.6, -1.5],
              [2.7, 0],
              [2.4, 2.6],
              [1.5, 3.6],
              [-1.6, 3.6],
              [-2.4, 2.4],
            ],
            p = (a, q) => [(Rr + q[0]) * Math.cos(a), y + q[1], (Rr + q[0]) * Math.sin(a)];
          for (let i = 0; i < K; i++)
            for (let j = 0; j < 8; j++)
              m.quad(
                p(L[i + 1], pr[j]),
                p(L[i], pr[j]),
                p(L[i], pr[(j + 1) % 8]),
                p(L[i + 1], pr[(j + 1) % 8]),
                j === 3 || j === 7 ? [0.05, 0.08, 0.1] : ST,
              );
          m.poly(pr.map((q) => p(L[0], q)).reverse(), ST).poly(
            pr.map((q) => p(L[K], q)),
            ST,
          );
          const a = L[lite ? 0 : 1];
          m.bar(
            [23 * Math.cos(a), y + 0.5, 23 * Math.sin(a)],
            [(Rr - 2.2) * Math.cos(a), y + 0.5, (Rr - 2.2) * Math.sin(a)],
            2,
            1,
            ST,
          );
          out(m, 'ring deck');
        }
      }
      /* ---- needle: tapering mast in red and white, rings of light ---- */
      smooth(
        () => [0, 0],
        (y) => 0.35 + 2.3 * Math.pow(1 - (y - 357) / (H - 354), 0.9),
        lay(357, H - 6, lite ? 31 : 5.2),
        10,
        (j, y) => (Math.round((y - 357) / 7.8) % 2 ? [0.6, 0.07, 0.05] : [0.72, 0.71, 0.68]),
        { step: 4, kind: 'metal', brk: ST, amp: 0.3, name: 'mast' },
      );
      out(
        new Mesh('metal').lathe(
          0,
          0,
          [
            [0.4, H - 6.1],
            [0.25, H - 2],
            [0.02, H],
          ],
          6,
          ST,
        ),
        'tip',
      );
      for (const [y, r] of [
        [366, 5.6],
        [381, 4.6],
        [396, 3.7],
        [411, 2.9],
      ]) {
        const m = new Mesh('metal'),
          n = lite ? 8 : 20;
        for (let i = 0; i < n; i++)
          m.bar(
            [r * Math.cos((i / n) * TAU), y, r * Math.sin((i / n) * TAU)],
            [r * Math.cos(((i + 1) / n) * TAU), y, r * Math.sin(((i + 1) / n) * TAU)],
            0.5,
            0.9,
            [0.75, 0.6, 0.45],
          );
        for (let i = 0; i < 4; i++)
          m.bar(
            [0.8 * Math.cos((i / 4) * TAU), y, 0.8 * Math.sin((i / 4) * TAU)],
            [r * Math.cos((i / 4) * TAU), y, r * Math.sin((i / 4) * TAU)],
            0.25,
            0.4,
            ST,
          );
        out(m, 'light ring');
      }
      /* ---- round hall at the foot ---- */
      {
        const n = lite ? 16 : 40,
          r0 = 29,
          r1 = 53,
          p = (a, r, y) => [r * Math.cos(a), y, r * Math.sin(a)],
          G = new Tiles(null, [0.1, 0.13, 0.14]),
          D = new Tiles(null, mul(CON, 0.7));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU;
          for (const [q, e, y0, y1, T, c] of [
            [r1 - 2, r1 - 2, 0.6, 7, G, 1],
            [r1, r1, 7, 8.6, D, 0],
          ]) {
            const m = lite ? 1 : c ? 2 : 1;
            for (let j = 0; j < m; j++) {
              const u = mix(y0, y1, j / m),
                v = mix(y0, y1, (j + 1) / m);
              T.add(
                [p(b, q, u), p(a, q, u), p(a, e, v), p(b, e, v)],
                c ? mul([0.09, 0.15, 0.17], 0.7 + 0.7 * hashI(i, j, 3)) : mul(ST, 1.1),
                { w: [p(b, q - 0.3, u), p(a, q - 0.3, u), p(a, q - 0.3, v), p(b, q - 0.3, v)] },
              );
            }
          }
          const g = lite ? 1 : 4;
          for (let j = 0; j < g; j++) {
            const u = mix(r0, r1, j / g),
              v = mix(r0, r1, (j + 1) / g),
              y = (r) => 8.6 + 2.6 * Math.sin(((r - r0) / (r1 - r0)) * Math.PI),
              P = [p(b, u, y(u)), p(b, v, y(v)), p(a, v, y(v)), p(a, u, y(u))];
            D.add(P, j % 2 ? [0.4, 0.42, 0.42] : [0.12, 0.2, 0.08], { w: P.map((q) => [q[0], q[1] - 0.7, q[2]]) });
          }
          D.add([p(a, r0, 0.6), p(b, r0, 0.6), p(b, r0, 8.6), p(a, r0, 8.6)], CON, {
            w: [p(a, r0 + 0.5, 0.6), p(b, r0 + 0.5, 0.6), p(b, r0 + 0.5, 8.6), p(a, r0 + 0.5, 8.6)],
          });
        }
        if (lite) far.push(plain(G), plain(D));
        else {
          R.push(
            ...frac(G, 26, { seed: 31, warp: 1, rough: 0, cut: 0, kind: 'glass', name: 'hall glass', fix: false }),
          );
          R.push(
            ...frac(D, 60, {
              seed: 32,
              warp: 1.5,
              wf: 0.25,
              rough: 0.2,
              cut: 0.4,
              name: 'hall',
              fix: (m, lo) => lo < 0.7,
            }),
          );
        }
        const m = new Mesh('stone', true);
        m.lathe(
          0,
          0,
          [
            [58, 0],
            [58, 0.3],
            [56.5, 0.35],
            [56.5, 0.6],
            [0.01, 0.6],
          ],
          lite ? 20 : 48,
          (i) => (i > 2 ? [0.36, 0.345, 0.32] : mul(CON, 0.9)),
        );
        out(m, 'plinth', true);
      }
      return lite ? join(far) : R;
    };
    const LI = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        e = i % 2;
      LI.push(
        [26.5 * c, Y1 - 9 + 18 * e, 26.5 * s, 1, e ? 0.32 : 0.18, e ? 0.2 : 0.42, 3.2],
        [23 * c, Y2 - 8 + 16 * e, 23 * s, e ? 0.15 : 0.25, 1, e ? 0.75 : 0.5, 3],
      );
      LI.push([36.5 * c, 96, 36.5 * s, 0.7, 0.45, 1, 1.4]);
      if (e) LI.push([54 * c, 4, 54 * s, 1, 0.72, 0.42, 1.6]);
    }
    LAN.forEach(([y, r], i) => {
      for (let k = 0; k < 3; k++)
        LI.push([
          (r + 1.5) * Math.cos((k / 3) * TAU - Math.PI / 2),
          y,
          (r + 1.5) * Math.sin((k / 3) * TAU - Math.PI / 2),
          i % 2 ? 0.2 : 1,
          i % 2 ? 1 : 0.3,
          i % 2 ? 0.7 : 0.35,
          1.8,
        ]);
    });
    for (const [y, r, g, b] of [
      [349, 1, 0.35, 0.3],
      [366, 0.6, 0.5, 1],
      [381, 0.4, 0.7, 1],
      [396, 0.3, 1, 0.8],
      [411, 1, 0.8, 0.4],
    ])
      for (const k of [-1, 1]) LI.push([k * (y < 350 ? 10 : 5.5 - (y - 366) * 0.055), y, 0, r, g, b, 2]);
    LI.push([0, 430, 1.6, 1, 0.06, 0.04, 2.5], [0, H, 0, 1, 0.06, 0.04, 3]);
    Lm.K.pearl = {
      w: 116,
      d: 116,
      h: H,
      base: 'ground',
      flood: true,
      emit: LI,
      build() {
        const L = finer(2.1, () => make(false));
        for (const m of L) if ((m.name === 'column' || m.name === 'neck') && m.kind === 'stone') m.kind = 'concrete';
        return { pieces: L, far: make(true), trees: [] };
      },
    };
  }
  /*</pearl>*/
  /*<tb>*/

  /* ================= Bascule bridge between two Gothic towers, 244 m, axis along x, y = 0 the water ================= */
  {
    const SN = [0.5, 0.465, 0.395],
      TRM = [0.62, 0.59, 0.52],
      SLT = [0.1, 0.115, 0.135],
      BLU = [0.07, 0.24, 0.43],
      WHT = [0.74, 0.76, 0.78],
      GLA = [0.05, 0.07, 0.085],
      ASP = [0.075, 0.075, 0.08],
      GO = hex('#dba53a'),
      BRK = [0.4, 0.33, 0.25],
      Y0 = 9,
      CX = 41,
      A = 7.2,
      B = 9.6,
      XE = 117.5;
    const st = (u, v, s = 0) => {
      const g = clamp(vn3(u * 1.1 + s * 3, v * 0.13, s, 6) * 1.6 - 0.45, 0, 1);
      return lerp3(
        mul(SN, 0.86 + 0.24 * hashI(Math.round(u * 6) + s * 31, Math.round(v * 6), 5)),
        [0.17, 0.15, 0.12],
        g * 0.5,
      );
    };
    /* the chains: middle line and half depth at x */
    const chain = (x) => {
      const t = x < 97 ? (97 - x) / 48 : (x - 97) / 17;
      return x < 97
        ? [12.6 + 28.4 * Math.pow(t, 1.75), 0.35 + 1.45 * Math.sin(Math.PI * Math.min(1, t)) ** 0.8]
        : [12.6 + 12.4 * Math.pow(t, 1.25), 0.35 + 0.75 * Math.sin(Math.PI * Math.min(1, t))];
    };
    /* engine room in the pier: brick pillars, two boilers, cylinders with a toothed flywheel, accumulator, pipes, coal */
    const engine = (R, cx, s, y) => {
      const put = (m, n) => R.push(named(m, n, false)),
        IR = [0.05, 0.055, 0.06],
        GN2 = [0.05, 0.15, 0.1],
        BS = [0.5, 0.35, 0.11],
        top = 7.7;
      for (const x of [-5.6, 5.6])
        for (const z of [-12, -4, 4, 12]) {
          const m = new Mesh('stone');
          m.bx(cx + x, (y + top) / 2, z, 1.3, top - y, 1.3, [0.34, 0.17, 0.11]).bx(
            cx + x,
            top - 0.25,
            z,
            1.8,
            0.5,
            1.8,
            [0.42, 0.38, 0.32],
          );
          put(m, 'pillar');
        }
      for (const e of [-1, 1]) {
        const m = new Mesh('metal'),
          x = cx + e * 2.4;
        m.tube(
          [
            [x, y + 1.7, -14.4],
            [x, y + 1.7, -6.8],
          ],
          1.35,
          12,
          mul(IR, 1.4),
        );
        for (const z of [-13.6, -10.6, -7.6]) m.bx(x, y + 0.25, z, 2.2, 0.5, 0.5, [0.34, 0.17, 0.11]);
        m.tube(
          [
            [x, y + 2.9, -10],
            [x, top - 0.1, -10],
          ],
          0.3,
          8,
          IR,
        ).bx(x, y + 1.2, -14.5, 0.9, 0.7, 0.2, BS);
        put(m, 'boiler');
        const c = new Mesh('metal'),
          q = cx + e * 2.6;
        c.tube(
          [
            [q, y + 1.2, 0.4],
            [q, y + 1.2, 3.4],
          ],
          0.62,
          12,
          GN2,
        )
          .tube(
            [
              [q, y + 1.2, 3.4],
              [q, y + 1.2, 5.6],
            ],
            0.12,
            8,
            [0.5, 0.5, 0.5],
          )
          .bx(q, y + 0.3, 1.9, 1.1, 0.6, 3.4, IR);
        c.bx(q, y + 2.0, 1.9, 0.5, 0.5, 1.6, GN2);
        put(c, 'cylinder');
        const g = new Mesh('metal');
        gear(g, [cx + e * 0.9, y + 2.2, 7.4], [1, 0, 0], 2.0, 0.34, 26, GN2);
        g.bar([cx + e * 0.4, y + 2.2, 7.4], [cx + e * 2.8, y + 2.2, 7.4], 0.32, 0.32, [0.42, 0.42, 0.42], [0, 1, 0]).bx(
          cx + e * 2.4,
          y + 0.95,
          7.4,
          0.5,
          1.9,
          0.9,
          IR,
        );
        put(g, 'flywheel');
        const p = new Mesh('metal');
        p.tube(
          [
            [cx + e * 7.4, y + 3.8, -15],
            [cx + e * 7.4, y + 3.8, 0],
          ],
          0.16,
          6,
          BS,
        ).tube(
          [
            [cx + e * 7.4, y + 3.8, 0],
            [cx + e * 7.4, y + 3.8, 15],
          ],
          0.16,
          6,
          BS,
        );
        for (const z of [-14, -5, 5, 14]) p.bx(cx + e * 7.7, y + 3.8, z, 0.7, 0.14, 0.14, IR);
        put(p, 'pipes');
        const a = new Mesh('metal');
        a.tube(
          [
            [cx + e * 2.2, y, 12.6],
            [cx + e * 2.2, y + 4.6, 12.6],
          ],
          0.95,
          12,
          [0.3, 0.06, 0.04],
        ).tube(
          [
            [cx + e * 2.2, y + 4.6, 12.6],
            [cx + e * 2.2, y + 6, 12.6],
          ],
          0.3,
          8,
          [0.5, 0.5, 0.5],
        );
        put(a, 'accumulator');
      }
      R.push(bench(cx - 4.4, y, 9.2, 0), chest(cx + 4.4, y, -1.2, 0), desks(cx + s * 4.6, y, 9.4, 0, 1));
    };
    const make = (lite) => {
      const R = [],
        far = [],
        out = (m, name, fix) => (lite ? far.push(m.end()) : R.push(named(m, name, fix))),
        cut = (T, n, o) =>
          lite
            ? far.push(plain(T))
            : R.push(
                ...frac(T, n, {
                  warp: 1,
                  wf: 0.42,
                  rough: 0.2,
                  cut: 0.35,
                  brk: BRK,
                  ci: mul(BRK, 0.85),
                  fix: false,
                  ...o,
                }),
              );
      const slate = (P, i) => mul(SLT, 0.8 + 0.45 * hashI(i, (P[0][1] * 3) | 0, 3));
      /* a storey: four walls with pointed windows. fa, fb: windows on the short and long faces [[x0, x1], ...] */
      const storey = (cx, a, b, v0, v1, vb, vs, fa, fb, n, seed, o = {}) => {
        const T = new Tiles(null, mul(BRK, 0.85));
        four(a, b, cx, 0).forEach((w, k) => {
          const W = new Wall(T, w.F, 1.1),
            col = (u, v) => st(u, v, seed + k),
            road = o.road && k % 2,
            C = road ? [[-o.road, o.road]] : k % 2 ? fb : fa,
            b0 = road ? v0 : vb,
            s0 = road ? o.rs : vs,
            V = [];
          const rows = (p, q) => {
            const m = lite ? 1 : Math.max(1, Math.round((q - p) / 1.5));
            for (let i = 0; i < m; i++) V.push(mix(p, q, i / m));
          };
          if (b0 > v0 + 0.01) rows(v0, b0);
          rows(b0, s0);
          V.push(s0);
          C.forEach(([x0, x1], i) => {
            const u0 = i ? (C[i - 1][1] + x0) / 2 : -w.l,
              u1 = i < C.length - 1 ? (x1 + C[i + 1][0]) / 2 : w.l,
              L = pointed(W, u0, u1, x0, x1, V, b0, s0, v1, col, {
                n: lite ? 1 : road ? 5 : 3,
                lite,
                s: lite ? 0 : road ? 0.5 : 0.24,
                sd: 0.4,
                k: road ? 0.62 : 0.85,
              });
            if (road) return;
            if (lite) {
              T.add(L.map((q) => W.F(q[0], q[1], -0.4)).reverse(), GLA, { inn: (p) => p });
              return;
            }
            R.push(pane(W, L, -0.5, 0.1, GLA, 'glass', 'window'));
            const m = new Mesh('stone'),
              xm = (x0 + x1) / 2;
            if (x1 - x0 > 1.5)
              rods(
                m,
                W,
                [
                  [xm, vb + 0.24],
                  [xm, vs + (x1 - x0) * 0.45],
                ],
                -0.38,
                0.16,
                0.22,
                TRM,
              );
            for (const f of [0.35, 0.75])
              rods(
                m,
                W,
                [
                  [x0 + 0.24, mix(vb, vs, f)],
                  [x1 - 0.24, mix(vb, vs, f)],
                ],
                -0.38,
                0.13,
                0.2,
                TRM,
              );
            rods(
              m,
              W,
              [
                [x0 - 0.2, vb - 0.12],
                [x1 + 0.2, vb - 0.12],
              ],
              0.1,
              0.26,
              0.24,
              TRM,
            );
            R.push(named(m, 'tracery'));
          });
        });
        cut(T, n, { seed, name: 'wall' });
      };
      const belt = (cx, a, b, v0, L, n, seed) => {
        const T = new Tiles(null, mul(BRK, 0.85));
        four(a, b, cx, 0).forEach((w) => {
          const W = new Wall(T, w.F, 1),
            m = lite ? 1 : 5;
          for (let j = 0; j < L.length - 1; j++)
            for (let i = 0; i < m; i++)
              W.mould(
                mix(-w.l, w.l, i / m),
                mix(-w.l, w.l, (i + 1) / m),
                [
                  [v0 + L[j][0], L[j][1]],
                  [v0 + L[j + 1][0], L[j + 1][1]],
                ],
                mul(TRM, 0.92 + 0.12 * hashI(i, j, seed)),
              );
        });
        cut(T, n, { seed, name: 'belt', cut: 0.7 });
      };
      const spire = (x, z, y, r, h, name) => {
        if (lite) {
          far.push(
            new Mesh()
              .lathe(
                x,
                z,
                [
                  [r, y],
                  [0.05, y + h],
                ],
                6,
                SLT,
              )
              .end(),
          );
          return;
        }
        R.push(
          ...shaft(
            () => [x, z],
            (v) => Math.max(0.04, r * Math.max(0, 1 - (v - y) / h) ** 1.05),
            [y, y + h * 0.42, y + h],
            8,
            (j, v) => mul(SLT, 0.85 + 0.3 * hashI(j, v | 0, 2)),
            { a0: Math.PI / 8, step: 1.6, amp: 0.2, kind: 'tile', name },
          ),
        );
        R.push(
          named(
            new Mesh('gold').lathe(
              x,
              z,
              [
                [0.05, y + h - 0.5],
                [0.22, y + h - 0.2],
                [0.22, y + h],
                [0.05, y + h + 0.2],
                [0.01, y + h + 1.4],
              ],
              7,
              GO,
            ),
            'finial',
          ),
        );
      };
      const frame = [0.17, 0.05, 0.035];
      for (const s of [-1, 1]) {
        const cx = s * CX;
        /* ---- pier: granite courses, pointed cutwaters ---- */
        {
          const O2 = [
              [-10.5, -17],
              [-10.5, 17],
              [-7.5, 23],
              [0, 28],
              [7.5, 23],
              [10.5, 17],
              [10.5, -17],
              [7.5, -23],
              [0, -28],
              [-7.5, -23],
            ],
            T = new Tiles(null, mul(BRK, 0.7)),
            at = (i, y, k) => {
              const n = O2.length,
                f = ((i % n) + n) % n,
                p = O2[Math.floor(f)],
                q = O2[(Math.floor(f) + 1) % n],
                g = f - Math.floor(f),
                e = 1 + (k + 0.9 * (1 - (y + 9) / 17.6)) / 14;
              return [cx + mix(p[0], q[0], g) * e, y, mix(p[1], q[1], g) * (1 + (e - 1) * 0.6)];
            },
            rows = lite ? 2 : 10;
          for (let i = 0; i < O2.length; i++) {
            const p = O2[i],
              q = O2[(i + 1) % O2.length],
              m = lite ? 1 : Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 3.2);
            for (let r = 0; r < rows; r++) {
              const y0 = mix(-9, 8.6, r / rows),
                y1 = mix(-9, 8.6, (r + 1) / rows),
                E = [0];
              for (let j = 1; j < m + (r % 2); j++) E.push((j - (r % 2) * 0.5) / m);
              E.push(1);
              for (let j = 0; j < E.length - 1; j++) {
                const L = [
                    [i + E[j], y0],
                    [i + E[j + 1], y0],
                    [i + E[j + 1], y1],
                    [i + E[j], y1],
                  ],
                  P = L.map((v) => at(v[0], v[1], 0)),
                  w = L.map((v) => at(v[0], v[1], -2.2)),
                  wet = clamp((1.2 - y0) / 2.5, 0, 1),
                  c = lerp3(mul(st(i * 9 + E[j] * 7, y0, 3), 0.92), [0.06, 0.07, 0.045], wet * 0.8),
                  out2 = dot(cross(sub(P[1], P[0]), sub(P[2], P[0])), sub(P[0], w[0])) > 0;
                if (!out2) {
                  P.reverse();
                  w.reverse();
                }
                if (lite) T.add(P, c, { w });
                else T.rock(P, c, { w, j: 0.07, dk: 0.5, up: 0 });
              }
            }
          }
          cut(T, 32, { seed: 5 + s, name: 'pier', fix: true, warp: 1.6 });
          /* top slabs around the tower, parapet, heart */
          const h = new Mesh('earth', true);
          h.bx(cx, -4.1, 0, 16.4, 9.4, 34, [0.3, 0.27, 0.23]);
          if (!lite) engine(R, cx, s, 0.62);
          if (!lite) R.push(named(h, 'heart', true));
          const top = O2.map((_, i) => at(i, 8.6, 0)),
            n = top.length;
          for (let i = 0; i < n; i++) {
            const p = top[i],
              q = top[(i + 1) % n],
              c = [cx, 8.6, clamp((p[2] + q[2]) / 2, -14, 14)],
              d = [0, -0.9, 0],
              m = new Mesh('stone'),
              f = cross(sub(q, p), sub(c, p))[1] > 0,
              Tt = (a, b, e, k) => (f ? m.tri(a, b, e, k) : m.tri(b, a, e, k));
            Tt(p, q, c, mul(TRM, 0.8));
            Tt(add(q, d), add(p, d), add(c, d), SN);
            for (const [a, b] of [
              [p, q],
              [q, c],
              [c, p],
            ]) {
              Tt(b, a, add(a, d), SN);
              Tt(b, add(a, d), add(b, d), SN);
            }
            out(m, 'pier top', true);
            if (Math.abs(p[0] - q[0]) < 0.01) continue;
            const w = new Mesh('stone');
            w.bar(add(p, [0, 0.65, 0]), add(q, [0, 0.65, 0]), 0.5, 1.3, SN).bar(
              add(p, [0, 1.38, 0]),
              add(q, [0, 1.38, 0]),
              0.75,
              0.22,
              TRM,
            );
            out(w, 'parapet');
          }
        }
        /* ---- tower ---- */
        const w2 = [
            [-4.1, -2.0],
            [-1.05, 1.05],
            [2.0, 4.1],
          ],
          w3 = [
            [-6.2, -4.1],
            [-2.6, -0.5],
            [0.5, 2.6],
            [4.1, 6.2],
          ];
        storey(cx, A, B, Y0, 21.6, 12.4, 16.6, w2, w3, 24, 11 + s, { road: 5.4, rs: 14.6 });
        belt(
          cx,
          A,
          B,
          21.6,
          [
            [0, 0],
            [0.25, 0.35],
            [0.6, 0.5],
            [0.9, 0.5],
            [1.15, 0.1],
            [1.2, 0],
          ],
          6,
          21 + s,
        );
        storey(cx, A, B, 22.8, 31.4, 24.2, 27.6, w2, w3, 18, 31 + s);
        belt(
          cx,
          A,
          B,
          31.4,
          [
            [0, 0],
            [0.2, 0.3],
            [0.5, 0.42],
            [0.7, 0.42],
            [0.95, 0.05],
            [1, 0],
          ],
          6,
          41 + s,
        );
        storey(cx, A, B, 32.4, 40.4, 33.6, 36.8, w2, w3, 18, 51 + s);
        belt(
          cx,
          A,
          B,
          40.4,
          [
            [0, 0],
            [0.2, 0.3],
            [0.5, 0.42],
            [0.7, 0.42],
            [0.95, 0.05],
            [1, 0],
          ],
          6,
          61 + s,
        );
        storey(cx, A, B, 41.4, 47.6, 42.6, 44.9, w2, w3, 15, 71 + s);
        belt(
          cx,
          A,
          B,
          47.6,
          [
            [0, 0],
            [0.3, 0.4],
            [0.7, 0.75],
            [1.1, 0.8],
            [1.4, 0.75],
            [1.9, 0.75],
            [1.95, 0.35],
          ],
          8,
          81 + s,
        );
        /* corner turrets */
        for (const e of [-1, 1])
          for (const f of [-1, 1]) {
            const x = cx + e * (A + 0.1),
              z = f * (B + 0.1),
              r = (y) => (y < 11 ? 2.15 : y < 22 ? 1.95 : y < 48 ? 1.8 : 1.62);
            if (lite)
              far.push(
                new Mesh()
                  .lathe(
                    x,
                    z,
                    [
                      [1.95, 8.6],
                      [1.8, 51.6],
                    ],
                    6,
                    SN,
                  )
                  .end(),
              );
            else {
              R.push(
                ...shaft(
                  () => [x, z],
                  (y, j) => r(y) * (j % 2 ? 0.94 : 1.02),
                  [8.6, 13, 17.5, 22, 26.8, 31.8, 36.4, 41, 46, 51.6],
                  16,
                  (j, y) => mul(st(j * 3 + x, Math.round(y / 0.9), 4), j % 2 ? 1 : 1.05),
                  { a0: Math.PI / 8, step: 1.6, amp: 0.28, brk: BRK, name: 'turret' },
                ),
              );
              for (const y of [22, 31.8, 41, 48.6])
                R.push(
                  named(
                    new Mesh('stone').lathe(
                      x,
                      z,
                      [
                        [1.75, y - 0.4],
                        [2.15, y],
                        [2.2, y + 0.3],
                        [1.7, y + 0.6],
                      ],
                      8,
                      TRM,
                      Math.PI / 8,
                    ),
                    'rings',
                  ),
                );
              const m = new Mesh('stone');
              m.lathe(
                x,
                z,
                [
                  [1.5, 51.2],
                  [2.05, 51.7],
                  [2.05, 52.1],
                  [1.7, 52.2],
                ],
                8,
                TRM,
                Math.PI / 8,
              );
              R.push(named(m, 'rings'));
            }
            spire(x, z, 52, 1.85, 6.6, 'spirelet');
          }
        /* steep roof with a ridge along z, gablets on all four sides */
        {
          const T = new Tiles(null, [0.16, 0.11, 0.07]),
            y0 = 49.4,
            y1 = 60.4,
            lv = lite ? 1 : 6,
            P = (k, u, t, d) => {
              const a = mix(A + 0.2, 0.6, t) - d,
                b = mix(B + 0.2, 3.4, t) - d * 0.8,
                y = mix(y0, y1, t);
              return k === 0
                ? [cx - u * a, y, -b]
                : k === 1
                  ? [cx - a, y, u * b]
                  : k === 2
                    ? [cx + u * a, y, b]
                    : [cx + a, y, -u * b];
            };
          for (let k = 0; k < 4; k++)
            for (let i = 0; i < lv; i++) {
              const m = lite ? 1 : 5;
              for (let j = 0; j < m; j++) {
                const L = [
                    [mix(-1, 1, j / m), i / lv],
                    [mix(-1, 1, (j + 1) / m), i / lv],
                    [mix(-1, 1, (j + 1) / m), (i + 1) / lv],
                    [mix(-1, 1, j / m), (i + 1) / lv],
                  ],
                  Q = L.map((q) => P(k, q[0], q[1], 0));
                T.add(Q, slate(Q, j + k * 7), { w: L.map((q) => P(k, q[0], q[1], 0.45)) });
              }
            }
          cut(T, 20, { seed: 91 + s, kind: 'tile', name: 'roof', rough: 0.08, brk: [0.24, 0.16, 0.09] });
          const c = new Mesh('stone');
          c.bx(cx, y1 + 0.2, 0, 1.6, 0.7, 7.2, TRM);
          out(c, 'crest');
          if (!lite) {
            const g = new Mesh('gold');
            for (let i = 0; i < 9; i++) g.bx(cx, y1 + 0.95, mix(-3.3, 3.3, i / 8), 0.12, 0.9, 0.3, GO);
            R.push(named(g, 'cresting'));
          }
          for (const z of [-3.2, 3.2]) spire(cx, z, y1 + 0.5, 0.45, 3.0, 'finial');
          four(A + 0.2, B + 0.2, cx, 0).forEach((w, k) => {
            const m = new Mesh('stone'),
              h = 2.3,
              F = w.F,
              q = (u, v, d) => F(u, v, d),
              O3 = [
                [-h, 49.2],
                [h, 49.2],
                [h, 52.6],
                [0, 57.0],
                [-h, 52.6],
              ],
              dp = -4.2,
              f = O3.map((p) => q(p[0], p[1], 0.15)),
              b = O3.map((p) => q(p[0] * 1, p[1], dp));
            m.poly(f, SN).poly(b.slice().reverse(), SN);
            for (let i = 0; i < 5; i++) {
              const j = (i + 1) % 5;
              m.quad(f[j], f[i], b[i], b[j], i === 2 || i === 3 ? SLT : SN);
            }
            for (const x of lite ? [0] : [-0.95, 0.95])
              m.poly(
                [
                  [-0.6, 50.4],
                  [0.6, 50.4],
                  [0.6, 52.4],
                  [0, 53.6],
                  [-0.6, 52.4],
                ].map((p) => q(x + p[0], p[1], 0.17)),
                GLA,
              );
            if (!lite) {
              for (const e of [-1, 1])
                m.bar(q(e * 2.6, 52.2, 0.2), q(0, 57.4, 0.2), 0.32, 0.5, TRM, unit(sub(q(0, 50, 1), q(0, 50, 0))));
              slab(m, F, -h - 0.2, h + 0.2, 49.0, 49.4, 0, 0.5, TRM);
            }
            out(m, 'gablet');
          });
        }
        /* steel frame and floors inside */
        if (!lite) {
          for (const e of [-1, 1])
            for (const f of [-1, 1])
              for (const [p, q] of [
                [Y0, 22],
                [22, 32],
                [32, 41],
                [41, 48.5],
              ]) {
                const m = new Mesh('steel'),
                  x = cx + e * 5.1,
                  z = f * 7.5;
                m.lathe(
                  x,
                  z,
                  [
                    [0.55, p],
                    [0.55, q],
                  ],
                  8,
                  frame,
                  Math.PI / 8,
                );
                m.bar([x, q - 0.4, z], [cx, q - 0.4, z], 0.4, 0.8, frame).bar(
                  [x, q - 0.4, z],
                  [x, q - 0.4, 0],
                  0.4,
                  0.8,
                  frame,
                );
                m.bar([x, p + 0.6, z], [x, q - 0.8, f * 2.2], 0.22, 0.3, frame);
                R.push(named(m, 'steel frame'));
              }
          for (const y of [22, 32, 41, 48.6])
            for (const e of [-1, 1])
              for (const f of [-1, 1]) {
                const m = new Mesh('stone');
                m.bx(cx + e * 3.75, y + 0.12, f * 4.2, 4.7, 0.24, 8.4, [0.36, 0.33, 0.29]).bx(
                  cx + e * 0.7,
                  y + 0.12,
                  f * 4.9,
                  1.4,
                  0.24,
                  7,
                  [0.36, 0.33, 0.29],
                );
                R.push(named(m, 'floor'));
              }
          R.push(...winding(cx, 0, 22.24, 48.8, () => 1.3, 4.45, 0, frame));
          for (const [i, y] of [22.24, 32.24, 41.24].entries()) {
            for (const f of [-1, 1])
              R.push(
                i === 1
                  ? tableSet(cx + f * 3.2, y, f * 4.6, 0.5, [0.5, 0.42, 0.3])
                  : showcase(cx + f * 3.3, y, f * 4.4, i, i + (f > 0)),
                bench(cx - f * 3.6, y, f * 5.2, 0),
                showcase(cx - f * 3.4, y, f * 1.8, 0.2, i),
              );
          }
        }
        /* ---- abutment tower ---- */
        const ex = s * XE;
        storey(ex, 3.6, 10.2, Y0, 22.4, 12.6, 16.4, [[-0.95, 0.95]], [[-1, 1]], 14, 101 + s, { road: 5.6, rs: 14.4 });
        belt(
          ex,
          3.6,
          10.2,
          22.4,
          [
            [0, 0],
            [0.3, 0.45],
            [0.8, 0.6],
            [1.2, 0.55],
            [1.7, 0.5],
            [1.75, 0.1],
          ],
          8,
          111 + s,
        );
        for (const e of [-1, 1])
          for (const f of [-1, 1]) {
            const x = ex + e * 3.5,
              z = f * 10.1;
            if (lite)
              far.push(
                new Mesh()
                  .lathe(
                    x,
                    z,
                    [
                      [1.3, 0],
                      [1.2, 25.4],
                    ],
                    6,
                    SN,
                  )
                  .end(),
              );
            else {
              R.push(
                ...shaft(
                  () => [x, z],
                  (y, j) => (y < 11 ? 1.5 : 1.25) * (j % 2 ? 0.94 : 1.02),
                  [8.6, 13.5, 18.5, 23, 25.4],
                  16,
                  (j, y) => st(j * 3 + x, Math.round(y / 0.9), 4),
                  { a0: Math.PI / 8, step: 1.7, amp: 0.25, brk: BRK, name: 'turret' },
                ),
              );
              R.push(
                named(
                  new Mesh('stone').lathe(
                    x,
                    z,
                    [
                      [1.2, 25.1],
                      [1.5, 25.5],
                      [1.5, 25.8],
                      [1.2, 25.9],
                    ],
                    8,
                    TRM,
                    Math.PI / 8,
                  ),
                  'rings',
                ),
              );
            }
            spire(x, z, 25.7, 1.35, 4.6, 'spirelet');
          }
        {
          const m = new Mesh('tile'),
            P = (u, y, z) => [ex + u, y, z],
            a = 3.7,
            b = 10.2,
            L = [P(-a, 23.9, -b), P(-a, 23.9, b), P(a, 23.9, b), P(a, 23.9, -b)],
            U = [P(0, 29.6, -5), P(0, 29.6, 5)];
          m.quad(L[1], U[1], U[0], L[0], SLT)
            .quad(L[3], U[0], U[1], L[2], SLT)
            .tri(L[0], U[0], L[3], SLT)
            .tri(L[2], U[1], L[1], SLT)
            .quad(L[3], L[2], L[1], L[0], [0.2, 0.14, 0.09]);
          out(m, 'roof');
          const g = new Mesh('stone', true);
          for (const y of lite ? [0] : [-6, 0, 5.8])
            g.bx(ex, lite ? -0.2 : y, 0, 9.4 - y * 0.05, lite ? 17.6 : 5.9, 25 - y * 0.08, mul(SN, 0.82 + y * 0.015));
          out(g, 'abutment', true);
          const h = new Mesh('stone');
          h.bx(ex, 8.8, 0, 9.4, 0.42, 18, ASP).bx(ex, 8.92, -8, 9.3, 0.4, 2.2, TRM).bx(ex, 8.92, 8, 9.3, 0.4, 2.2, TRM);
          out(h, 'road', false);
        }
        /* road through the tower */
        for (let i = 0; i < (lite ? 1 : 3); i++) {
          const m = new Mesh('stone'),
            w = lite ? 21 : 7;
          m.bx(cx + (lite ? 0 : (i - 1) * 7), 8.8, 0, w, 0.42, 18, ASP);
          for (const f of [-1, 1]) m.bx(cx + (lite ? 0 : (i - 1) * 7), 8.93, f * 7.3, w, 0.4, 2.6, mul(TRM, 0.8));
          out(m, 'road');
        }
        /* ---- side span: deck panels, rails, hangers, chains ---- */
        const x0 = 51.5,
          x1 = 113,
          n = lite ? 1 : 12;
        for (let i = 0; i < n; i++)
          for (const f of [-1, 1]) {
            const a = mix(x0, x1, i / n),
              b = mix(x0, x1, (i + 1) / n),
              m = new Mesh('steel'),
              xm = (s * (a + b)) / 2,
              w = b - a;
            m.bx(xm, 8.75, f * 4.5, w, 0.5, 9, ASP);
            m.bx(xm, 8.98, f * 7.9, w, 0.3, 2.2, mul(TRM, 0.75));
            m.bx(xm, 8.3, f * 9.1, w, 1.9, 0.35, BLU);
            if (!lite) {
              m.bx(xm, 9.08, f * 9.1, w, 0.14, 0.7, WHT).bx(xm, 7.42, f * 9.1, w, 0.14, 0.7, WHT);
              for (let j = 0; j < 3; j++) m.bx(s * mix(a, b, (j + 0.5) / 3), 8.0, f * 4.5, 0.35, 1.1, 9, mul(BLU, 0.8));
              m.bx(xm, 9.0, f * 0.12, w * 0.5, 0.015, 0.12, WHT);
              for (let j = 0; j < 6; j++) m.bx(s * mix(a, b, (j + 0.5) / 6), 8.35, f * 9.3, 0.12, 1.6, 0.1, WHT);
            }
            out(m, 'deck');
            if (lite) {
              const g = new Mesh();
              for (let j = 0; j < 10; j++) {
                const p = mix(49, 114, j / 10),
                  q = mix(49, 114, (j + 1) / 10),
                  P = chain(p),
                  Q = chain(q);
                g.bar(
                  [s * p, P[0], f * 9.3],
                  [s * q, Q[0], f * 9.3],
                  0.8,
                  2 * Math.max(0.5, P[1]),
                  lerp3(BLU, WHT, 0.25),
                );
              }
              for (let j = 1; j < 6; j++)
                g.bx(
                  s * (51 + j * 10),
                  (8.5 + chain(51 + j * 10)[0]) / 2,
                  f * 9.3,
                  0.4,
                  chain(51 + j * 10)[0] - 8.5,
                  0.4,
                  WHT,
                );
              far.push(g.end());
            }
          }
        if (!lite)
          for (const f of [-1, 1]) {
            const N = 16,
              X = Array.from({ length: N + 1 }, (_, i) => (i <= 12 ? mix(49, 97, i / 12) : mix(97, 114, (i - 12) / 4)));
            for (let i = 0; i < N; i++) {
              const m = new Mesh('steel'),
                K = 2;
              for (let j = 0; j < K; j++) {
                const p = mix(X[i], X[i + 1], j / K),
                  q = mix(X[i], X[i + 1], (j + 1) / K),
                  P = chain(p),
                  Q = chain(q),
                  v = (x, y, z = 0) => [s * x, y, f * 9.3 + z];
                m.bar(v(p, P[0] + P[1]), v(q, Q[0] + Q[1]), 0.8, 0.5, BLU).bar(
                  v(p, P[0] - P[1]),
                  v(q, Q[0] - Q[1]),
                  0.8,
                  0.5,
                  BLU,
                );
                for (const z of [-0.42, 0.42])
                  m.bar(v(p, P[0] + P[1], z), v(q, Q[0] + Q[1], z), 0.1, 0.2, WHT).bar(
                    v(p, P[0] - P[1], z),
                    v(q, Q[0] - Q[1], z),
                    0.1,
                    0.2,
                    WHT,
                  );
                m.bar(v(p, P[0] - P[1]), v(q, Q[0] + Q[1]), 0.22, 0.24, WHT).bar(
                  v(p, P[0] + P[1]),
                  v(q, Q[0] - Q[1]),
                  0.22,
                  0.24,
                  WHT,
                );
                m.bar(v(q, Q[0] - Q[1]), v(q, Q[0] + Q[1]), 0.4, 0.3, BLU);
              }
              R.push(named(m, 'chain'));
              if (i && i < N) {
                const h = new Mesh('steel'),
                  y = chain(X[i])[0] - chain(X[i])[1];
                if (y > 10.2 && X[i] > 52 && X[i] < 112) {
                  h.tube(
                    [
                      [s * X[i], 9.1, f * 9.3],
                      [s * X[i], y + 0.1, f * 9.3],
                    ],
                    0.17,
                    7,
                    WHT,
                  );
                  h.lathe(
                    s * X[i],
                    f * 9.3,
                    [
                      [0.3, 9.1],
                      [0.3, 9.5],
                      [0.17, 9.7],
                    ],
                    7,
                    BLU,
                  );
                  R.push(named(h, 'hanger'));
                }
              }
            }
            /* railing of the side span */
            for (let i = 0; i < 9; i++) {
              const m = new Mesh('steel'),
                a = mix(x0, x1, i / 9),
                b = mix(x0, x1, (i + 1) / 9);
              m.bar([s * a, 10.25, f * 8.7], [s * b, 10.25, f * 8.7], 0.14, 0.12, BLU).bar(
                [s * a, 9.3, f * 8.7],
                [s * b, 9.3, f * 8.7],
                0.1,
                0.1,
                BLU,
              );
              for (let j = 0; j < 8; j++)
                m.bx(
                  s * mix(a, b, (j + 0.5) / 8),
                  9.75,
                  f * 8.7,
                  j % 4 ? 0.08 : 0.2,
                  1.1,
                  j % 4 ? 0.06 : 0.2,
                  j % 4 ? WHT : BLU,
                );
              R.push(named(m, 'rail'));
            }
          }
        /* ---- half of the opening span: tapering girders, deck, rails ---- */
        const hy = (x) => 8.5 - (1.0 + 3.4 * Math.pow(clamp(x / 30.5, 0, 1), 1.8));
        for (let i = 0; i < (lite ? 1 : 6); i++) {
          const k = lite ? 1 : 6,
            a = 0.12 + (30.5 * i) / k,
            b = (30.5 * (i + 1)) / k - (i === k - 1 ? 0.15 : 0),
            xm = (s * (a + b)) / 2;
          for (const f of [-1, 1]) {
            const m = new Mesh('steel');
            m.bx(xm, 8.75, f * 3.9, b - a, 0.5, 7.8, ASP);
            m.bx(xm, 8.98, f * 6.7, b - a, 0.3, 2.2, mul(TRM, 0.75));
            if (!lite) m.bx(xm, 9.0, f * 0.12, (b - a) * 0.5, 0.015, 0.12, WHT);
            for (const z of lite ? [7.6] : [2.6, 7.6]) {
              const Q = [
                  [a, 8.5],
                  [b, 8.5],
                  [b, hy(b)],
                  [a, hy(a)],
                ].map(([x, y]) => [s * x, y]),
                p = Q.map((q) => [q[0], q[1], f * z + 0.2]),
                q = Q.map((v) => [v[0], v[1], f * z - 0.2]);
              if (s > 0) p.reverse();
              else q.reverse();
              m.poly(p, BLU).poly(q, BLU);
              m.bar([s * a, hy(a), f * z], [s * b, hy(b), f * z], 1.0, 0.18, WHT);
              if (!lite)
                for (let j = 0; j <= 3; j++)
                  m.bx(
                    s * mix(a, b, (j + 0.2) / 3.4),
                    (8.5 + hy(mix(a, b, j / 3.4))) / 2,
                    f * z,
                    0.14,
                    8.5 - hy(mix(a, b, j / 3.4)) - 0.1,
                    0.7,
                    mul(BLU, 1.15),
                  );
            }
            out(m, 'bascule');
            if (!lite) {
              const r = new Mesh('steel'),
                z = f * 7.7;
              r.bar([s * a, 10.25, z], [s * b, 10.25, z], 0.14, 0.12, BLU).bar(
                [s * a, 9.3, z],
                [s * b, 9.3, z],
                0.1,
                0.1,
                BLU,
              );
              for (let j = 0; j < 8; j++)
                r.bx(
                  s * mix(a, b, (j + 0.5) / 8),
                  9.75,
                  z,
                  j % 4 ? 0.08 : 0.2,
                  1.1,
                  j % 4 ? 0.06 : 0.2,
                  j % 4 ? WHT : BLU,
                );
              R.push(named(r, 'rail'));
            }
          }
        }
      }
      /* ---- the two high walkways ---- */
      const n = lite ? 1 : 12,
        W0 = CX - A;
      for (const f of [-1, 1])
        for (let i = 0; i < n; i++) {
          const m = new Mesh('steel'),
            a = mix(-W0, W0, i / n),
            b = mix(-W0, W0, (i + 1) / n),
            z = f * 6,
            y0 = 41.6,
            y1 = 46.2;
          if (!lite && i > 2 && i < 9) {
            /* glass underfoot between two girders */
            for (const e of [-1, 1]) m.bx((a + b) / 2, y0, z + e * 1.4, b - a, 0.5, 0.8, mul(BLU, 0.8));
            m.bx(a + 0.1, y0, z, 0.2, 0.5, 2, mul(BLU, 0.7)).bx(b - 0.1, y0, z, 0.2, 0.5, 2, mul(BLU, 0.7));
            const g = new Mesh('glass');
            g.bx((a + b) / 2, y0 + 0.15, z, b - a - 0.4, 0.2, 2, [0.16, 0.26, 0.27]);
            R.push(named(g, 'glass floor', false));
          } else m.bx((a + b) / 2, y0, z, b - a, 0.5, 3.6, mul(BLU, 0.8));
          m.bx((a + b) / 2, y1 + 0.15, z, b - a, 0.3, 4.0, SLT);
          for (const e of [-1, 1]) {
            const q = z + e * 1.75;
            if (lite) {
              m.bx(0, (y0 + y1) / 2, q, b - a, y1 - y0, 0.2, lerp3(BLU, GLA, 0.4))
                .bx(0, y1 - 0.3, q, b - a, 0.5, 0.4, WHT)
                .bx(0, y0 + 0.5, q, b - a, 0.5, 0.4, WHT);
              continue;
            }
            m.bx((a + b) / 2, y0 + 0.4, q, b - a, 0.4, 0.4, WHT).bx((a + b) / 2, y1 - 0.2, q, b - a, 0.4, 0.4, WHT);
            m.bx((a + b) / 2, 43.8, q, b - a, 3.9, 0.06, GLA);
            for (let j = 0; j < 2; j++) {
              const p = mix(a, b, j / 2),
                r = mix(a, b, (j + 1) / 2);
              m.bar([p, y0 + 0.5, q + e * 0.1], [r, y1 - 0.3, q + e * 0.1], 0.2, 0.24, BLU, [0, 0, 1]).bar(
                [p, y1 - 0.3, q + e * 0.1],
                [r, y0 + 0.5, q + e * 0.1],
                0.2,
                0.24,
                BLU,
                [0, 0, 1],
              );
              m.bx(p + 0.13, 43.9, q + e * 0.08, 0.26, 4, 0.3, WHT);
            }
          }
          out(m, 'walkway');
        }
      return lite ? join(far) : R;
    };
    const LI = [];
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) {
        LI.push(
          [s * CX, 13, f * 14, 1, 0.8, 0.52, 3],
          [s * CX, 34, f * 13, 1, 0.8, 0.52, 2.4],
          [s * CX, 51, f * 12.5, 1, 0.82, 0.56, 1.8],
        );
        for (let i = 0; i < 4; i++) LI.push([s * (56 + i * 17), 12, f * 8, 1, 0.84, 0.6, 0.9]);
        LI.push(
          [s * 14, 47.6, f * 8.6, 0.5, 0.72, 1, 1.3],
          [s * 14, 11.6, f * 7.2, 1, 0.84, 0.6, 0.9],
          [s * XE, 14, f * 13, 1, 0.8, 0.52, 1.5],
        );
      }
      LI.push([s * CX, 17, 0, 1, 0.75, 0.45, 1.6], [s * 27, 5, 0, 1, 0.1, 0.06, 0.8]);
    }
    Lm.K.towerbridge = {
      w: 2 * XE + 10,
      d: 58,
      h: 65,
      base: 'water',
      flood: true,
      emit: LI,
      build() {
        return { pieces: finer(1.6, () => make(false)), far: make(true), trees: [] };
      },
    };
  }
  /*</tb>*/
  /*<glass>*/

  /* ================= Glass towers. Two designs of our own: a twisting tower on a five-lobed plan, and a tall slab with an eye in its head =================
     Every storey has its own panels, slabs and furniture, so that a blow bursts them storey by storey.
     zone(z) gives the loops of a zone of two storeys: { n panels round, at(i, f, y): place on the facade (panel i, 0..1),
     core: size of the core as a share of the plan, sec: sectors of the floors } */
  const ZH = 9.6,
    SH = 4.8;
  /* another colour of glass for some of the panels */
  const tn = (c, S, i) => {
    const t = S.tint?.(i);
    return t ? [c[0] * t[0], c[1] * t[1], c[2] * t[2]] : c;
  };
  const glassTower = (S, lite) => {
    const R = [],
      far = [],
      ST = S.steel,
      vary = (c, i, z, q = 0) => mul(c, 0.72 + 0.5 * hashI(i, z, 5 + q));
    for (let z = 0; z < S.zones; z++) {
      const y0 = z * ZH,
        crown = z >= S.floors,
        belt = S.belt(z);
      S.zone(z).forEach((L, li) => {
        const mid = (y) => {
            if (L.c) return L.c;
            let x = 0,
              w = 0;
            for (let i = 0; i < L.n; i++) {
              const p = L.at(i, 0, y);
              x += p[0] / L.n;
              w += p[1] / L.n;
            }
            return [x, w];
          },
          m0 = mid(y0 + 1),
          V = (i, f, y, k = 0, n) => {
            const p = L.at(i, f, y),
              t = L.top ? L.top(i, f, y) : y;
            return n ? [p[0] + n[0] * k, t, p[1] + n[2] * k] : [p[0], t, p[1]];
          },
          sg = (() => {
            /* does the loop run anticlockwise when seen from outside? */
            const a = V(0, 0, y0),
              b = V(0, 1, y0),
              n = cross(sub(b, a), [0, 1, 0]);
            return n[0] * (a[0] - m0[0]) + n[2] * (a[2] - m0[1]) > 0 ? 1 : -1;
          })(),
          out = (i, f, y) => {
            const e = 0.03,
              a = V(i, Math.max(0, f - e), y),
              b = V(i, Math.min(1, f + e), y);
            return unit(mul(cross([b[0] - a[0], 0, b[2] - a[2]], [0, 1, 0]), sg));
          };
        for (let i = 0; i < L.n; i++) {
          if (lite) {
            const m = new Mesh('glass').as(3),
              Q = (a, b, d, e, col, k = 3) => (m.as(k), sg > 0 ? m.quad(a, b, d, e, col) : m.quad(e, d, b, a, col)),
              K = S.fsub;
            for (let k = 0; k < K; k++)
              for (const [a, b, col] of [
                [0, 2.4, S.sheet?.(i, k, z) || mul(ST, 0.8 * (S.dim?.(i) ?? 1))],
                [2.4, ZH, S.sheet?.(i, k, z) || vary(tn(S.glass, S, i), i * K + k, z)],
              ]) {
                Q(
                  V(i, k / K, y0 + a),
                  V(i, (k + 1) / K, y0 + a),
                  V(i, (k + 1) / K, y0 + b),
                  V(i, k / K, y0 + b),
                  belt ? mul(ST, 0.6) : col,
                  a && !belt && !crown && !S.sheet?.(i, k, z) ? 7 : 3,
                );
                if (crown) {
                  const n = out(i, (k + 0.5) / K, y0);
                  Q(
                    V(i, (k + 1) / K, y0 + a, -0.4, n),
                    V(i, k / K, y0 + a, -0.4, n),
                    V(i, k / K, y0 + b, -0.4, n),
                    V(i, (k + 1) / K, y0 + b, -0.4, n),
                    mul(ST, 0.7),
                  );
                }
              }
            far.push(m.end());
            continue;
          }
          for (let s = 0; s < 2; s++) {
            const sheet = !!S.sheet?.(i, 0, 0),
              m = new Mesh('glass').as(7),
              Q = (a, b, d, e, col, k = 3) => (m.as(k), sg > 0 ? m.quad(a, b, d, e, col) : m.quad(e, d, b, a, col)),
              K = S.sub,
              J = S.flat ? 1 : K,
              ya = y0 + s * SH,
              yb = ya + SH,
              ym = ya + 1.05,
              h = 0.3,
              G = mul(S.glass, 0.7),
              N = Array.from({ length: K + 1 }, (_, k) => out(i, k / K, ya)),
              I = (k, y) => V(i, k / K, y, -h, N[k]),
              E = (k, y) => V(i, k / K, y);
            for (let k = 0; k < K; k++) {
              Q(
                E(k, ya),
                E(k + 1, ya),
                E(k + 1, ym),
                E(k, ym),
                sheet ? S.sheet(i, k, z * 2 + s) : mul(ST, (belt ? 0.55 : 0.9) * (S.dim?.(i) ?? 1)),
              );
              Q(
                E(k, ym),
                E(k + 1, ym),
                E(k + 1, yb),
                E(k, yb),
                sheet
                  ? S.sheet(i, k, z * 2 + s)
                  : belt
                    ? mul(ST, 0.34)
                    : vary(tn(S.glass, S, i), i * K + k, z * 2 + s, li),
                belt || crown || sheet ? 3 : 7,
              );
            }
            for (let k = 0; k < K; k += K / J) {
              const e = k + K / J;
              Q(I(e, ya), I(k, ya), I(k, ym), I(e, ym), [0.5, 0.5, 0.48], 15);
              Q(I(e, ym), I(k, ym), I(k, yb), I(e, yb), G, belt || crown ? 3 : 7);
              Q(I(k, ya), I(e, ya), E(e, ya), E(k, ya), ST);
              Q(E(k, yb), E(e, yb), I(e, yb), I(k, yb), ST);
            }
            Q(I(0, ya), E(0, ya), E(0, yb), I(0, yb), ST);
            Q(E(K, ya), I(K, ya), I(K, yb), E(K, yb), ST);
            for (const k of S.fins) {
              const p = E(k, ya),
                q = E(k, yb),
                n = N[k],
                t = [n[2] * sg, 0, -n[0] * sg],
                w = 0.13,
                d = S.fin,
                B = (o, x, e) => add(add(o, t, x * w), n, e);
              Q(B(p, -1, d), B(p, 1, d), B(q, 1, d), B(q, -1, d), S.fc);
              Q(B(p, 1, d), B(p, 1, 0), B(q, 1, 0), B(q, 1, d), S.fc);
              Q(B(p, -1, 0), B(p, -1, d), B(q, -1, d), B(q, -1, 0), S.fc);
            }
            R.push(named(m, crown ? 'crown' : 'facade'));
          }
        }
        if (crown) return;
        const IN = (u, y, k, e = 0) => {
          /* k: share of the way from the core to the facade, e: metres short of it */
          const i = clamp(Math.floor(u * L.n - 1e-9), 0, L.n - 1),
            p = L.at(i, u * L.n - i, y),
            q = mid(y),
            r = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1,
            t = k * (1 - e / r);
          return [mix(q[0], p[0], t), mix(q[1], p[1], t)];
        };
        if (lite) {
          if (S.lid(z)) {
            const m = new Mesh(),
              q = mid(y0 + ZH);
            for (let i = 0; i < L.n; i++) {
              const a = V(i, 0, y0 + ZH),
                b = V(i, 1, y0 + ZH),
                e = [q[0], y0 + ZH, q[1]];
              if (sg > 0) m.tri(e, a, b, mul(ST, 0.7));
              else m.tri(e, b, a, mul(ST, 0.7));
            }
            far.push(m.end());
          }
          return;
        }
        /* ---- one slab per sector and storey, a column and a few desks on it ---- */
        const c0 = [0.43, 0.42, 0.4],
          sec = L.sec - (y0 > S.slim ? 1 : 0);
        for (let f = 0; f < 2 + (S.lid(z) ? 1 : 0); f++)
          for (let s = 0; s < sec; s++) {
            const m = new Mesh('stone').as(19),
              w = new Mesh('wood').as(2),
              K = S.flat ? L.n / sec : 8,
              y = y0 + f * SH - (f === 2 ? 0.07 : 0),
              yy = Math.min(y, S.floors * ZH - 0.01),
              P = (j, k, h) => {
                const p = IN((s + j / K) / sec, yy, k, k === 1 ? 0.36 : 0);
                return [p[0], h, p[1]];
              },
              u = L.core,
              Q = (a, b, d, e, col) => (sg > 0 ? m.quad(a, b, d, e, col) : m.quad(e, d, b, a, col)),
              fw = hashI(z, f, 4) < 0.35,
              cc = mul(
                f === 2
                  ? [0.3, 0.31, 0.32]
                  : fw
                    ? [0.4, 0.26, 0.14]
                    : hashI(z, f, 6) < 0.5
                      ? [0.17, 0.19, 0.22]
                      : [0.26, 0.23, 0.2],
                0.9 + 0.2 * hashI(s, z, f),
              );
            for (let j = 0; j < K; j++) {
              m.as(f === 2 ? 19 : fw ? 2 : 13);
              Q(P(j, u, y), P(j, 1, y), P(j + 1, 1, y), P(j + 1, u, y), cc);
              m.as(15);
              Q(P(j + 1, u, y - 0.4), P(j + 1, 1, y - 0.4), P(j, 1, y - 0.4), P(j, u, y - 0.4), [0.7, 0.7, 0.68]);
              /* strips of light under the ceiling */
              m.as(16);
              for (const [a, b] of [
                [0.2, 0.34],
                [0.62, 0.76],
              ])
                for (const [k0, k1] of [
                  [mix(u, 1, 0.3), mix(u, 1, 0.58)],
                  [mix(u, 1, 0.68), mix(u, 1, 0.93)],
                ])
                  Q(
                    P(j + b, k0, y - 0.43),
                    P(j + b, k1, y - 0.43),
                    P(j + a, k1, y - 0.43),
                    P(j + a, k0, y - 0.43),
                    [1, 0.96, 0.88],
                  );
              m.as(19);
              Q(P(j, 1, y - 0.4), P(j + 1, 1, y - 0.4), P(j + 1, 1, y), P(j, 1, y), c0);
              Q(P(j + 1, u, y - 0.4), P(j, u, y - 0.4), P(j, u, y), P(j + 1, u, y), c0);
            }
            Q(P(0, u, y - 0.4), P(0, 1, y - 0.4), P(0, 1, y), P(0, u, y), c0);
            Q(P(K, 1, y - 0.4), P(K, u, y - 0.4), P(K, u, y), P(K, 1, y), c0);
            if (f < 2) {
              const p = IN((s + 0.5) / sec, yy, 1, 2.6),
                q = IN((s + 0.5) / sec, yy + SH - 0.4, 1, 2.6);
              m.as(15).bar([p[0], y, p[1]], [q[0], y + SH - 0.4, q[1]], 1.1, 1.1, [0.6, 0.59, 0.56]);
              /* most of the furniture is fixed to its floor and goes with it; every storey has two groups that fly by themselves (below) */
              if (!belt) {
                const c = mid(y);
                for (const t of [0.17, 0.83]) {
                  const g = (s + t) / sec,
                    v = IN(g, y, 1, 4.4),
                    h = hashI(z * 2 + f, s, t > 0.5 ? 41 : 42),
                    ra = Math.atan2(v[1] - c[1], v[0] - c[0]);
                  if (h < 0.8) island(v[0], y, v[1], ra, z * 8 + f * 4 + s + (t > 0.5 ? 2 : 0), w, 0.3);
                  else {
                    /* a meeting room: long table, chairs, screen */
                    const Q = [
                      [0, 0.73, 0, 1.4, 0.06, 4.4, [0.5, 0.34, 0.2]],
                      [0, 0.36, 1.4, 0.8, 0.7, 0.1, GRY],
                      [0, 0.36, -1.4, 0.8, 0.7, 0.1, GRY],
                      [0, 1.5, 3.1, 1.9, 1.1, 0.08, [0.04, 0.1, 0.18]],
                    ];
                    for (const e of [-1, 1])
                      for (let i = 0; i < 4; i++) {
                        Q.push(
                          [e * 1.1, 0.45, -1.7 + i * 1.12, 0.46, 0.1, 0.46, [0.12, 0.12, 0.13]],
                          [e * 1.34, 0.78, -1.7 + i * 1.12, 0.06, 0.56, 0.44, [0.12, 0.12, 0.13]],
                        );
                        if (hashI(i, z * 2 + f, e + s) < 0.5)
                          who(v[0], y, v[1], ra, e * 1.1, -1.7 + i * 1.12, e > 0 ? Math.PI : 0, 5);
                      }
                    thing('wood', '', v[0], y, v[1], ra, Q, w);
                  }
                }
              }
            }
            R.push(named(m, 'floors', z === 0 && f === 0, w));
          }
        /* ---- furniture that can fly: two groups per storey, desks by the window, sofas or a partition further in ---- */
        for (let f = 0; f < 4; f++) {
          const y = y0 + (f >> 1) * SH,
            q = hashI(z, f, 31),
            sc = L.sec - (y0 > S.slim ? 1 : 0),
            u = (((z * 3 + f * 2 + li) % sc) + 0.5) / sc,
            p = IN(u, y, 1, f % 2 ? 7.5 : 4.6),
            a = Math.atan2(p[1] - mid(y)[1], p[0] - mid(y)[0]);
          if (belt || (f % 2 && L.core < 0.1)) continue;
          R.push(
            f % 2 === 0 || q < 0.3
              ? island(p[0], y, p[1], a, z * 2 + f)
              : q < 0.6
                ? lounge(p[0], y, p[1], a, z)
                : screenWall(p[0], y, p[1], a, z),
          );
        }
        if (L.core > 0.1) {
          for (const e of [0, 0.5]) {
            const y = y0 + (e ? SH : 0),
              t = (z * 0.29 + e + 0.17) % 1,
              p = IN(t, y, mix(L.core, 1, 0.24)),
              q = IN((t + 0.02) % 1, y, mix(L.core, 1, 0.24));
            if (!belt) PP.push([p[0], y, p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), 2, 4]);
          }
          const m = new Mesh('stone').as(15),
            K = 10,
            ring = (y) =>
              Array.from({ length: K }, (_, j) => {
                const p = IN((j + 0.001) / K, y, L.core * 0.97);
                return [p[0], y, p[1]];
              }),
            A = ring(y0),
            B = ring(y0 + ZH);
          if (sg < 0) {
            A.reverse();
            B.reverse();
          }
          for (let j = 0; j < K; j++) {
            const e = (j + 1) % K;
            m.quad(
              A[j],
              A[e],
              B[e],
              B[j],
              mul(j % 3 ? [0.6, 0.58, 0.54] : [0.34, 0.22, 0.13], 0.9 + 0.15 * hashI(j, z, 3)),
            );
          }
          m.poly(A.slice().reverse(), [0.35, 0.33, 0.3]).poly(B, [0.35, 0.33, 0.3]);
          R.push(named(m, 'core', z === 0));
        }
      });
    }
    return [R, far];
  };
  {
    const base = (lite, r, R, far, col) => {
      const m = new Mesh('stone', true);
      m.lathe(
        0,
        0,
        [
          [r + 1.2, -0.5],
          [r + 1.2, 0.15],
          [r, 0.2],
          [r, 0.4],
          [0.01, 0.41],
        ],
        lite ? 20 : 48,
        (i) => mul(col, i > 2 ? 0.85 : 1),
      );
      if (lite) far.push(m.end());
      else R.push(named(m, 'plinth', true));
    };
    /* ---- twist: five soft lobes, turning by 143 degrees on the way up; the lobes open into a crown ---- */
    const ZF = 59,
      ZN = 62,
      NP = 10,
      TOP = ZF * ZH,
      R_ = (y) => mix(31.5, 16.5, Math.pow(clamp(y / TOP, 0, 1.06), 0.86)),
      at = (i, f, y) => {
        const a = ((i + f) / NP) * TAU,
          t = y / TOP,
          r = R_(y) * (1 + 0.13 * Math.cos(5 * a)),
          b = a - 2.5 * t * (0.75 + 0.25 * t);
        return [r * Math.cos(b), r * Math.sin(b)];
      },
      top = (i, f, y) => (y <= TOP ? y : TOP + (y - TOP) * (0.4 + 0.52 * (1 + Math.cos(5 * ((i + f) / NP) * TAU)))),
      S = {
        zones: ZN,
        floors: ZF,
        slim: 120,
        glass: [0.1, 0.21, 0.24],
        steel: [0.36, 0.4, 0.41],
        fc: [0.62, 0.66, 0.66],
        fin: 0.32,
        sub: 6,
        fsub: 2,
        fins: [0, 3],
        belt: (z) => z < ZF && z % 11 === 10,
        lid: (z) => z === ZF - 1,
        zone: (z) => [{ n: NP, at, top: z >= ZF ? top : null, core: 0.42, sec: 4 }],
      };
    const ET = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU,
        q = k * 2;
      ET.push([40 * Math.cos(a), 5, 40 * Math.sin(a), 1, 0.8, 0.55, 2.4]);
      for (let y = 48; y < TOP; y += 72) {
        const p = at(q, 0, y);
        ET.push([p[0] * 1.06, y, p[1] * 1.06, 0.55, 0.85, 1, 1.3]);
      }
      const p = at(q, 0, TOP + 20);
      ET.push(
        [p[0] * 0.85, TOP + 18, p[1] * 0.85, 0.7, 0.92, 1, 4],
        [p[0], top(q, 0, ZN * ZH) + 1, p[1], 1, 0.06, 0.04, 2],
      );
    }
    Lm.K.twist = {
      w: 74,
      d: 74,
      h: Math.ceil(top(0, 0, ZN * ZH)),
      base: 'ground',
      flood: false,
      emit: ET,
      build() {
        const [R] = glassTower(S, false),
          [, far] = glassTower(S, true);
        base(false, 38, R, far, [0.42, 0.41, 0.39]);
        base(true, 38, R, far, [0.42, 0.41, 0.39]);
        return { pieces: R, far: join(far), trees: [] };
      },
    };
    /* ---- opener: a slab that gets thinner upwards, with a pointed eye through its head ---- */
    const E0 = 38 * ZH,
      E1 = 47 * ZH,
      N = 50,
      HA = (y) => 29.5 - 5.2 * (y / 480),
      HB = (y) => 19.5 - 9.2 * Math.pow(y / 480, 1.7),
      eye = (y) => (y <= E0 || y >= E1 ? 0 : 13.5 * (1 - ((y - (E0 + E1) / 2) / ((E1 - E0) / 2)) ** 2)),
      poly = (C, m) => {
        /* corners as functions of y, m panels on each side */
        const L = [];
        m.forEach((k, s) => {
          for (let i = 0; i < k; i++) L.push([s, i, k]);
        });
        return (i, f, y) => {
          const [s, j, k] = L[i],
            a = C[s](y),
            b = C[(s + 1) % C.length](y),
            t = (j + f) / k;
          return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
        };
      },
      full = {
        n: 12,
        core: 0.4,
        sec: 4,
        at: poly(
          [(y) => [-HA(y), -HB(y)], (y) => [HA(y), -HB(y)], (y) => [HA(y), HB(y)], (y) => [-HA(y), HB(y)]],
          [4, 2, 4, 2],
        ),
      },
      half = (s) => ({
        n: 6,
        core: 0.05,
        sec: 3,
        at: poly(
          [
            (y) => [s * eye(y), -HB(y)],
            (y) => [s * HA(y), -HB(y)],
            (y) => [s * HA(y), HB(y)],
            (y) => [s * eye(y), HB(y)],
          ],
          [2, 1, 2, 1],
        ),
      }),
      O2 = {
        zones: N,
        floors: N,
        slim: 120,
        flat: 1,
        glass: [0.115, 0.16, 0.23],
        steel: [0.42, 0.43, 0.45],
        fc: [0.68, 0.7, 0.73],
        fin: 0.24,
        sub: 8,
        fsub: 1,
        fins: [0, 2, 4, 6],
        belt: (z) => z === 12 || z === 24 || z === 36,
        lid: (z) => z === N - 1,
        zone: (z) => (z * ZH >= E0 - 0.01 && z * ZH < E1 - 0.01 ? [half(-1), half(1)] : [full]),
      };
    const EO = [];
    for (let i = 0; i < 10; i++) {
      const y = mix(E0 + 8, E1 - 8, i / 9);
      for (const s of [-1, 1]) EO.push([s * (eye(y) - 1.2), y, 0, 1, 0.78, 0.5, 2.6]);
    }
    for (const s of [-1, 1])
      for (const f of [-1, 1])
        EO.push(
          [s * 24.5, 481, f * 10.2, 1, 0.06, 0.04, 2.2],
          [s * 24, 5, f * 24, 1, 0.8, 0.55, 2.4],
          [s * 27, 300, f * 14.5, 0.6, 0.8, 1, 1.6],
          [s * 28.5, 150, f * 18.5, 0.6, 0.8, 1, 1.6],
        );
    Lm.K.opener = {
      w: 76,
      d: 76,
      h: 480,
      base: 'ground',
      flood: false,
      emit: EO,
      build() {
        const [R] = glassTower(O2, false),
          [, far] = glassTower(O2, true);
        base(false, 37, R, far, [0.44, 0.43, 0.42]);
        base(true, 37, R, far, [0.44, 0.43, 0.42]);
        return { pieces: R, far: join(far), trees: [] };
      },
    };
    /* ================= Three that invite somebody to fly through, under or into them ================= */
    const rect = (x0, x1, z0, z1, m) => {
        /* corners may move with the height */
        const n = m.reduce((p, q) => p + q, 0);
        return {
          n,
          at: poly([(y) => [x0(y), z0(y)], (y) => [x1(y), z0(y)], (y) => [x1(y), z1(y)], (y) => [x0(y), z1(y)]], m),
        };
      },
      make = (S, r, col, extra) => () => {
        const [R] = glassTower(S, false),
          [, far] = glassTower(S, true);
        if (r) {
          base(false, r, R, far, col);
          base(true, r, R, far, col);
        }
        extra?.(R, far);
        return { pieces: R, far: join(far), trees: [] };
      },
      piece = (R, far, m, name = 'mast', fix = false) => {
        R.push(named(m, name, fix));
        far.push(m.end());
      };
    /* ---- ring: a round house with a round hole; an airliner fits through ---- */
    {
      const YC = 10 * ZH,
        RO = 109,
        RI = 6 * ZH,
        HO = (y) => Math.sqrt(Math.max(RO * RO - (y - YC) ** 2, 1)),
        HI = (y) => Math.sqrt(Math.max(RI * RI - (y - YC) ** 2, 0)),
        D = (y) => 17.5 - 3 * (y / 202),
        half = (s) => ({ ...rect((y) => s * HI(y), (y) => s * HO(y), (y) => -D(y), D, [4, 2, 4, 2]), core: 0.05, sec: 4 }),
        full = { ...rect((y) => -HO(y), HO, (y) => -D(y), D, [8, 2, 8, 2]), core: 0.3, sec: 5 },
        S = {
          zones: 21,
          floors: 21,
          slim: 1e9,
          flat: 1,
          glass: [0.12, 0.2, 0.25],
          steel: [0.5, 0.5, 0.49],
          fc: [0.8, 0.79, 0.76],
          fin: 0.4,
          sub: 8,
          fsub: 2,
          fins: [0, 4],
          belt: (z) => z === 3 || z === 16,
          lid: (z) => z === 20,
          zone: (z) => (z >= 4 && z < 16 ? [half(-1), half(1)] : [full]),
        },
        ER = [];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        for (const e of [-1, 1]) ER.push([(RI - 1) * Math.cos(a), YC + (RI - 1) * Math.sin(a), e * 15.6, 1, 0.8, 0.52, 2]);
        if (YC + RO * Math.sin(a) > 20) ER.push([(RO - 6) * Math.cos(a), YC + (RO - 6) * Math.sin(a), i % 2 ? 17 : -17, 0.6, 0.8, 1, 1.1]);
      }
      for (const e of [-1, 1]) ER.push([e * 25, 21 * ZH + 1, 0, 1, 0.06, 0.04, 2.4]);
      Lm.K.ring = {
        w: 228,
        d: 60,
        h: 203,
        base: 'ground',
        flood: false,
        emit: ER,
        build: make(S, 66, [0.43, 0.42, 0.4], (R, far) => {
          /* two hoops of steel, in lengths, one round the hole and one round the house */
          for (const [r, n, w, c] of [[RI + 0.4, 40, 1.5, [0.72, 0.62, 0.42]], [RO + 0.5, 56, 1.8, [0.74, 0.74, 0.73]]])
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU,
                b = ((i + 1) / n) * TAU;
              if (YC + r * Math.sin(a) < 1 || YC + r * Math.sin(b) < 1 || YC + r * Math.sin(a) > 21 * ZH || YC + r * Math.sin(b) > 21 * ZH) continue;
              for (const e of [-1, 1]) {
                const y = YC + r * Math.sin(a),
                  y2 = YC + r * Math.sin(b);
                piece(R, far, new Mesh('steel').bar([r * Math.cos(a), y, e * (D(y) + 0.3)], [r * Math.cos(b), y2, e * (D(y2) + 0.3)], w, w, c, [0, 0, 1]));
              }
            }
        }),
      };
    }
    /* ---- sky: three towers that carry a ship ---- */
    {
      const DK = 26,
        TX = [-78, 0, 78],
        spl = (y) => 12.5 + 8 * Math.pow(clamp(1 - y / 230, 0, 1), 2),
        tw = (x) => ({ ...rect(() => x - 23, () => x + 23, (y) => -spl(y), (y) => spl(y) * 0.86, [4, 2, 4, 2]), core: 0.36, sec: 4, c: [x, 0] }),
        sgn = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p),
        ship = {
          n: 24,
          core: 0.24,
          sec: 6,
          c: [6, 0],
          at: (i, f, y) => {
            const a = ((i + f) / 24) * TAU,
              k = mix(0.8, 1, ss(DK * ZH, DK * ZH + 9, y));
            return [6 + 128 * (0.94 + 0.06 * k) * sgn(Math.cos(a), 0.62), 18.5 * k * sgn(Math.sin(a), 0.72)];
          },
        },
        S = {
          zones: DK + 2,
          floors: DK + 2,
          slim: 1e9,
          glass: [0.15, 0.2, 0.22],
          steel: [0.6, 0.6, 0.58],
          fc: [0.86, 0.85, 0.82],
          fin: 0.5,
          sub: 6,
          fsub: 1,
          fins: [0, 3],
          belt: (z) => z === 12 || z === DK,
          lid: (z) => z === DK - 1 || z === DK + 1,
          zone: (z) => (z < DK ? TX.map(tw) : [ship]),
        },
        Y = (DK + 2) * ZH,
        ES = [];
      for (let i = 0; i < 44; i++) {
        const p = ship.at(i % 24, (i * 6) / 11 - Math.floor((i * 6) / 11), Y);
        if (i < 24) ES.push([ship.at(i, 0, Y)[0], Y + 0.6, ship.at(i, 0, Y)[1], 1, 0.82, 0.55, 1.7]);
        else if (p[1] > 0) ES.push([p[0], DK * ZH + 1, p[1] * 0.8, 0.5, 0.8, 1, 1.3]);
      }
      for (const x of TX) for (const y of [6, 70, 140]) for (const e of [-1, 1]) ES.push([x + 23.4 * e, y, 0, 1, 0.78, 0.5, y < 9 ? 2.4 : 1.2]);
      ES.push([134, Y + 4, 0, 1, 0.06, 0.04, 2.4], [-122, Y + 4, 0, 1, 0.06, 0.04, 2.4]);
      Lm.K.sky = {
        w: 262,
        d: 60,
        h: Y + 8,
        base: 'ground',
        flood: false,
        emit: ES,
        build: make(S, 0, null, (R, far) => {
          /* the ground floor hall that ties the three together */
          for (let i = 0; i < 22; i++) {
            const x = -110 + i * 10,
              m = new Mesh('stone', true);
            m.bx(x + 5, 0.1, 0, 10, 0.6, 52, [0.42, 0.41, 0.39]);
            piece(R, far, m, 'plinth', true);
          }
          /* on the deck: a pool the whole length of one side, planks, palms, sunshades, a rail of glass */
          for (let i = 0; i < 17; i++) {
            const x = -86 + i * 10;
            piece(R, far, new Mesh('stone').bx(x + 5, Y + 0.55, 9.4, 10, 1.1, 8.4, [0.72, 0.7, 0.66]).as(3).bx(x + 5, Y + 1.13, 9.6, 9.96, 0.06, 7.2, [0.05, 0.36, 0.44]), 'pool');
            piece(R, far, new Mesh('wood').bx(x + 5, Y + 0.16, -4, 9.9, 0.3, 17, i % 2 ? [0.42, 0.3, 0.19] : [0.39, 0.27, 0.17]), 'planks');
          }
          for (let i = 0; i < 26; i++) {
            const x = -88 + i * 7.1,
              z = i % 2 ? 2.6 : -10.5,
              h = 6 + 3 * hashI(i, 3, 8),
              m = new Mesh('wood').as(2).bar([x, Y + 0.3, z], [x + 0.6, Y + h, z + 0.3], 0.5, 0.5, [0.36, 0.27, 0.18]);
            for (let k = 0; k < 9; k++) {
              const a = (k / 9) * TAU + i,
                c = Math.cos(a),
                s = Math.sin(a),
                o = [x + 0.6, Y + h, z + 0.3],
                p = [o[0] + c * 1.9, o[1] + 0.7, o[2] + s * 1.9],
                q = [o[0] + c * 3.6, o[1] - 0.8, o[2] + s * 3.6],
                g = mul([0.13, 0.27, 0.08], 0.8 + 0.5 * hashI(i, k, 9)),
                e = [-s * 0.55, 0, c * 0.55];
              m.quad(add(o, e, 0.4), add(p, e), sub(p, e), add(o, e, -0.4), g).quad(add(o, e, -0.4), sub(p, e), add(p, e), add(o, e, 0.4), g);
              m.tri(add(p, e), q, sub(p, e), g).tri(sub(p, e), q, add(p, e), g);
            }
            piece(R, far, m, 'palm');
          }
          for (let i = 0; i < 20; i++) {
            const x = -84 + i * 8.6,
              z = -5.5,
              m = new Mesh('wood').as(2).bar([x, Y + 0.3, z], [x, Y + 3, z], 0.12, 0.12, [0.8, 0.8, 0.78]),
              c = [[0.85, 0.84, 0.8], [0.75, 0.16, 0.1], [0.12, 0.34, 0.5]][i % 3];
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * TAU,
                b = ((k + 1) / 8) * TAU,
                p = [x + 1.9 * Math.cos(a), Y + 2.6, z + 1.9 * Math.sin(a)],
                q = [x + 1.9 * Math.cos(b), Y + 2.6, z + 1.9 * Math.sin(b)],
                t = [x, Y + 3.3, z];
              m.tri(t, q, p, mul(c, k % 2 ? 1 : 0.8)).tri(t, p, q, mul(c, 0.4));
            }
            for (const e of [-1, 1]) m.bx(x + e * 1.1, Y + 0.7, z + 0.6, 0.7, 0.3, 2, [0.8, 0.78, 0.72]);
            piece(R, far, m, 'shade');
          }
          for (let i = 0; i < 24; i++) {
            const a = ship.at(i, 0.02, Y),
              b = ship.at(i, 0.98, Y);
            piece(R, far, new Mesh('glass').as(3).bar([a[0] * 0.995, Y + 0.7, a[1] * 0.98], [b[0] * 0.995, Y + 0.7, b[1] * 0.98], 0.16, 1.4, [0.42, 0.5, 0.5]), 'rail');
          }
        }),
      };
    }
    /* ---- loop: two leaning towers, joined at the foot over one corner and at the head over the other, with nothing under it ---- */
    {
      const H = 24 * ZH,
        d = (y) => 8 * (y / H),
        K = (v, s) => (y) => v + s * d(y),
        T0 = 4,
        T1 = 17,
        A = { ...rect(K(-40, 1), K(-6, 1), K(-40, 1), K(-6, 1), [2, 2, 2, 2]), core: 0.36, sec: 4 },
        B = { ...rect(K(6, -1), K(40, -1), K(6, -1), K(40, -1), [2, 2, 2, 2]), core: 0.36, sec: 4 },
        b1 = { ...rect(K(6, -1), K(40, -1), K(-40, 1), K(40, -1), [2, 4, 2, 4]), core: 0.3, sec: 4 },
        b2 = { ...rect(K(-40, 1), K(6, -1), K(-40, 1), K(-6, 1), [2, 2, 2, 2]), core: 0.3, sec: 4 },
        t1 = { ...rect(K(-40, 1), K(-6, 1), K(-40, 1), K(40, -1), [2, 4, 2, 4]), core: 0.3, sec: 4 },
        t2 = { ...rect(K(-6, 1), K(40, -1), K(6, -1), K(40, -1), [2, 2, 2, 2]), core: 0.3, sec: 4 },
        S = {
          zones: 24,
          floors: 24,
          slim: 1e9,
          flat: 1,
          glass: [0.1, 0.12, 0.15],
          steel: [0.3, 0.31, 0.33],
          fc: [0.4, 0.41, 0.43],
          fin: 0.2,
          sub: 8,
          fsub: 2,
          fins: [0, 2, 4, 6],
          belt: (z) => z === T0 - 1 || z === T1,
          lid: (z) => z === T0 - 1 || z === 23,
          zone: (z) => (z < T0 ? [b1, b2] : z < T1 ? [A, B] : [t1, t2]),
        },
        EL = [];
      for (let k = 0; k < 6; k++) EL.push([mix(-32, 32, k / 5), T1 * ZH - 0.8, k < 3 ? 20 + k * 4 : 28, 1, 0.8, 0.55, 2.2]);
      for (const [x, z] of [[-32, -32], [-32, 32], [32, 32]]) EL.push([x, H + 1, z, 1, 0.06, 0.04, 2.3], [x, H / 2, z, 0.6, 0.8, 1, 0.8]);
      for (const [x, z] of [[-42, -20], [20, -42], [42, 20], [-10, -42]]) EL.push([x, 5, z, 1, 0.8, 0.55, 2.4]);
      Lm.K.loop = {
        w: 86,
        d: 86,
        h: H,
        base: 'ground',
        flood: false,
        emit: EL,
        build: make(S, 60, [0.4, 0.4, 0.39], (R, far) => {
          /* a net of steel over every face, close where the load is great */
          const net = (P, z0, z1, side, w, n) => {
            const o = [0, 0, 0];
            for (let q = 0; q < P.n; q++) o[0] += P.at(q, 0, 0)[0] / P.n, o[2] += P.at(q, 0, 0)[1] / P.n;
            const [i0, i1] = side,
              at = (u, y) => {
                const f = mix(i0, i1, u),
                  i = Math.min(Math.floor(f), i1 - 1),
                  p = P.at(i, f - i, y),
                  r = Math.hypot(p[0] - o[0], p[1] - o[2]) || 1;
                return [p[0] + ((p[0] - o[0]) / r) * 0.75, y, p[1] + ((p[1] - o[2]) / r) * 0.75];
              };
            for (let z = z0; z < z1; z += 4)
              for (let k = 0; k < n; k++)
                for (const e of [0, 1]) {
                  const ya = z * ZH,
                    yb = Math.min(z + 4, z1) * ZH;
                  piece(R, far, new Mesh('steel').bar(at((k + e) / n, ya), at((k + 1 - e) / n, yb), w, 0.5, [0.55, 0.56, 0.57], [0, 0, 1]));
                }
          };
          net(A, T0, T1, [0, 2], 1.1, 2);
          net(A, T0, T1, [2, 4], 1.1, 2);
          net(A, T0, T1, [4, 6], 1.1, 2);
          net(A, T0, T1, [6, 8], 1.1, 2);
          net(B, T0, T1, [0, 2], 1.1, 2);
          net(B, T0, T1, [2, 4], 1.1, 2);
          net(B, T0, T1, [4, 6], 1.1, 2);
          net(B, T0, T1, [6, 8], 1.1, 2);
          net(t1, T1, 24, [0, 2], 1.1, 2);
          net(t1, T1, 24, [8, 12], 1.1, 4);
          net(t1, T1, 24, [6, 8], 1.1, 2);
          net(t2, T1, 24, [2, 4], 1.1, 2);
          net(t2, T1, 24, [4, 6], 1.1, 3);
          net(t2, T1, 24, [0, 2], 1.1, 3);
          net(b1, 0, T0, [2, 6], 1.1, 4);
          net(b2, 0, T0, [0, 2], 1.1, 3);
        }),
      };
    }
    /* ================= Four more of our own, each in a shape one knows from far away ================= */
    /* a steel needle in rings: L = [y0, y1, radius]; every ring is quartered */
    const needle = (L, R, far, c0 = [0.72, 0.74, 0.75], ox = 0, oz = 0) => {
      for (const [y0, y1, r] of L) {
        const n = Math.max(1, Math.round((y1 - y0) / 6)),
          h = r > 2 ? 4 : r > 0.8 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const a = mix(y0, y1, k / n),
            b = mix(y0, y1, (k + 1) / n),
            c = mul(c0, k % 2 ? 1 : 0.84);
          if (h === 1 || ox || oz)
            R.push(named(new Mesh('steel').bar([ox, a, oz], [ox, b, oz], r * 2, r * 2, c, [1, 0, 0]), 'mast', false));
          else
            for (let i = 0; i < h; i++) {
              const m = new Mesh('metal'),
                K = 3,
                p = (q, y, t) => [q * Math.cos(t), y, q * Math.sin(t)],
                ri = r - Math.min(0.35, r * 0.5);
              for (let j = 0; j < K; j++) {
                const u = ((i + j / K) / h) * TAU,
                  v = ((i + (j + 1) / K) / h) * TAU;
                m.quad(p(r, a, u), p(r, b, u), p(r, b, v), p(r, a, v), mul(c, 0.94 + 0.12 * hashI(i * 3 + j, k, 8)));
                m.quad(p(ri, a, v), p(ri, b, v), p(ri, b, u), p(ri, a, u), mul(c0, 0.5));
                m.quad(p(ri, b, u), p(ri, b, v), p(r, b, v), p(r, b, u), c);
                m.quad(p(r, a, u), p(r, a, v), p(ri, a, v), p(ri, a, u), c);
              }
              R.push(named(m, 'mast', false));
            }
        }
        if (h > 1 && !ox && !oz)
          R.push(
            named(
              new Mesh('steel').lathe(
                0,
                0,
                [
                  [r * 0.9, y0 - 0.12],
                  [r + 0.8, y0 - 0.1],
                  [r + 0.8, y0 + 0.3],
                  [r * 0.9, y0 + 0.34],
                ],
                14,
                mul(c0, 0.6),
              ),
              'collar',
              false,
            ),
          );
        far.push(
          new Mesh('steel')
            .lathe(
              ox,
              oz,
              [
                [r, y0],
                [r, y1],
                [0.01, y1 + 0.02],
              ],
              r > 2 ? 10 : 6,
              c0,
            )
            .end(),
        );
      }
    };
    /* one way to make them all: S for glassTower, rb: radius of the plinth, more(R, far): what is not glass */
    const tall = (k, S, o) => {
      Lm.K[k] = {
        w: o.w,
        d: o.w,
        h: o.h,
        base: 'ground',
        flood: false,
        emit: o.emit,
        build() {
          const [R] = glassTower(S, false),
            [, far] = glassTower(S, true);
          base(false, o.rb, R, far, [0.44, 0.43, 0.41]);
          base(true, o.rb, R, far, [0.44, 0.43, 0.41]);
          o.more(R, far);
          return { pieces: R, far: join(far), trees: o.trees || [] };
        },
      };
    };
    /* ---- needle: three wings about a core. One wing after the other steps back, in a spiral, up to a steel spire: 836 m ---- */
    {
      const ZN = 62,
        HW = (z) => mix(11.2, 7.6, z / ZN),
        LW = (z, w) => Math.max(0.62 * HW(z), 55 - 6.4 * Math.floor((z + w * 2.34 + 1) / 7)),
        zone = (z) => {
          const L = [];
          for (let w = 0; w < 3; w++) {
            const a = (w * TAU) / 3,
              c = Math.cos(a),
              s = Math.sin(a),
              h = HW(z),
              l = LW(z, w),
              k = 0.577 * h,
              p = (u, v) => [c * u - s * v, s * u + c * v],
              n = l - k > 22 ? 2 : l - k > 4 ? 1 : 0,
              q = l - k > 4 ? l : k + 0.01;
            for (let i = 0; i < n; i++) L.push((f) => p(mix(k, q, (i + f) / n), -h));
            for (let i = 0; i < 2; i++) {
              const t = (f) => ((i + f) / 2 - 0.5) * Math.PI;
              L.push((f) => p(q + h * Math.cos(t(f)), h * Math.sin(t(f))));
            }
            for (let i = 0; i < n; i++) L.push((f) => p(mix(q, k, (i + f) / n), h));
          }
          return [{ n: L.length, c: [0, 0], at: (i, f) => L[i](f), core: 0.24, sec: L.length > 12 ? 6 : 3 }];
        },
        step = (z) => z === ZN - 1 || [0, 1, 2].some((w) => LW(z, w) - LW(z + 1, w) > 1),
        TOP = ZN * ZH,
        EM = [];
      for (let w = 0; w < 3; w++) {
        const a = (w * TAU) / 3;
        EM.push([62 * Math.cos(a + 1.05), 5, 62 * Math.sin(a + 1.05), 1, 0.8, 0.55, 3]);
        for (let z = 0; z < ZN; z++)
          if (LW(z, w) - LW(z + 1, w) > 1)
            EM.push([
              (LW(z, w) + 4) * Math.cos(a),
              (z + 1) * ZH + 1.5,
              (LW(z, w) + 4) * Math.sin(a),
              1,
              0.86,
              0.62,
              2.4,
            ]);
      }
      EM.push([0, 838, 0, 1, 0.06, 0.04, 3.4], [0, 742, 3.4, 1, 0.06, 0.04, 2.4], [0, 640, 7, 1, 0.9, 0.7, 5]);
      tall(
        'needle',
        {
          zones: ZN,
          floors: ZN,
          slim: 1e9,
          glass: [0.19, 0.25, 0.31],
          steel: [0.6, 0.62, 0.64],
          fc: [0.78, 0.8, 0.82],
          fin: 0.42,
          sub: 4,
          fsub: 2,
          fins: [0, 2],
          belt: (z) => z % 15 === 14,
          lid: step,
          zone,
        },
        {
          w: 136,
          h: 836,
          rb: 68,
          emit: EM,
          more: (R, far) =>
            needle(
              [
                [TOP, TOP + 34, 8.4],
                [TOP + 34, TOP + 66, 6.4],
                [TOP + 66, TOP + 100, 4.6],
                [TOP + 100, TOP + 138, 3.1],
                [TOP + 138, TOP + 176, 1.9],
                [TOP + 176, TOP + 212, 1.1],
                [TOP + 212, 836, 0.5],
              ],
              R,
              far,
            ),
        },
      );
    }
    /* ---- bamboo: eight buds of eight storeys, each opening upwards, with a steel collar between them: 522 m ---- */
    {
      const Z0 = 9,
        ZB = Z0 + 32,
        ZN = 47,
        half = (y) => {
          const z = y / ZH;
          if (z < Z0) return mix(33, 25.5, z / Z0);
          if (z < ZB) return 23.6 + 5.4 * Math.pow((((z - Z0) % 4) + 1e-6) / 4, 1.25);
          return z < 44 ? 17 : 11.5;
        },
        /* the plan of a zone does not jump at its upper edge */
        oct = (z) => {
          const a = (y) => half(Math.min(y, (z + 1) * ZH - 0.02)),
            q = (sx, sz, e) => (y) => {
              const r = a(y),
                k = r * 0.72;
              return e ? [sx * k, sz * r] : [sx * r, sz * k];
            },
            C = [
              q(-1, -1, 1),
              q(1, -1, 1),
              q(1, -1, 0),
              q(1, 1, 0),
              q(1, 1, 1),
              q(-1, 1, 1),
              q(-1, 1, 0),
              q(-1, -1, 0),
            ];
          return { n: 12, c: [0, 0], core: 0.42, sec: 4, at: poly(C, [2, 1, 2, 1, 2, 1, 2, 1]) };
        },
        EM = [];
      for (const [x, z] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        EM.push([x * 38, 5, z * 38, 1, 0.8, 0.55, 3]);
        for (let b = 1; b <= 8; b++) EM.push([x * 21.5, (Z0 + b * 4) * ZH + 1.6, z * 21.5, 0.75, 1, 0.62, 2.4]);
      }
      EM.push([0, 523, 0, 1, 0.06, 0.04, 3.2]);
      tall(
        'bamboo',
        {
          zones: ZN,
          floors: ZN,
          slim: 1e9,
          flat: 1,
          glass: [0.1, 0.23, 0.19],
          steel: [0.4, 0.45, 0.42],
          fc: [0.6, 0.68, 0.6],
          fin: 0.34,
          sub: 4,
          fsub: 1,
          fins: [0, 2],
          belt: (z) => z === Z0 - 1,
          lid: (z) =>
            z === ZN - 1 || z === ZB - 1 || z === 43 || z === Z0 - 1 || (z >= Z0 && z < ZB && (z - Z0) % 4 === 3),
          zone: (z) => [oct(z)],
        },
        {
          w: 100,
          h: 522,
          rb: 48,
          emit: EM,
          more: (R, far) => {
            /* the collars, and on every bud a round badge in the middle of each side */
            for (let b = 0; b <= 8; b++) {
              const y = (Z0 + b * 4) * ZH,
                r = b ? 30.2 : 26.6,
                k = r * 0.72,
                Q = [
                  [-k, -r],
                  [k, -r],
                  [r, -k],
                  [r, k],
                  [k, r],
                  [-k, r],
                  [-r, k],
                  [-r, -k],
                ],
                lite = new Mesh('steel');
              for (let i = 0; i < 8; i++) {
                const p = Q[i],
                  q = Q[(i + 1) % 8],
                  N = i % 2 ? 1 : 3;
                for (let j = 0; j < N; j++) {
                  const a = [mix(p[0], q[0], j / N), y - 0.2, mix(p[1], q[1], j / N)],
                    c = [mix(p[0], q[0], (j + 1) / N), y - 0.2, mix(p[1], q[1], (j + 1) / N)];
                  R.push(named(new Mesh('steel').bar(a, c, 2.6, 1.3, [0.66, 0.72, 0.64]), 'collar', false));
                }
                lite.bar([p[0], y - 0.2, p[1]], [q[0], y - 0.2, q[1]], 2.6, 1.3, [0.66, 0.72, 0.64]);
              }
              if (b)
                for (let i = 0; i < 4; i++) {
                  const a = (i * TAU) / 4,
                    o = [Math.cos(a) * 28.6, y - 7.5, Math.sin(a) * 28.6],
                    e = [Math.cos(a), 0, Math.sin(a)],
                    t = [-Math.sin(a), 0, Math.cos(a)],
                    M = new Mesh('steel');
                  for (const m of [M, lite])
                    for (let j = 0; j < 12; j++) {
                      const u = (j / 12) * TAU,
                        v = ((j + 1) / 12) * TAU,
                        at = (w, r2, d) => add(add(add(o, t, Math.cos(w) * r2), [0, 1, 0], Math.sin(w) * r2), e, d);
                      m.quad(at(v, 3.1, 0.9), at(u, 3.1, 0.9), at(u, 1.7, 0.9), at(v, 1.7, 0.9), [0.76, 0.66, 0.36]);
                      m.quad(at(u, 3.1, 0.9), at(v, 3.1, 0.9), at(v, 3.1, -0.6), at(u, 3.1, -0.6), [0.6, 0.52, 0.28]);
                    }
                  R.push(named(M, 'badge', false));
                }
              far.push(lite.end());
            }
            needle(
              [
                [ZN * ZH, ZN * ZH + 14, 6.5],
                [ZN * ZH + 14, ZN * ZH + 34, 3.4],
                [ZN * ZH + 34, ZN * ZH + 54, 1.6],
                [ZN * ZH + 54, 522, 0.6],
              ],
              R,
              far,
              [0.66, 0.72, 0.66],
            );
          },
        },
      );
    }
    /* ---- bullet: round, widest at a third of its height, dark bands wind round it up to a glass dome: 262 m ---- */
    {
      const ZN = 25,
        H = 262,
        RR = 37,
        rad = (y) => {
          const t = clamp(y / H, 0, 1);
          return (
            RR *
            (t < 0.36
              ? 0.8 + 0.2 * Math.sin(((t / 0.36) * Math.PI) / 2)
              : Math.sqrt(Math.max(0.004, 1 - Math.pow((t - 0.36) / 0.645, 2.25))))
          );
        },
        NP = 18,
        at = (i, f, y) => {
          const b = ((i + f) / NP) * TAU + y * 0.0098;
          return [rad(y) * Math.cos(b), rad(y) * Math.sin(b)];
        },
        EM = [[0, H + 3, 0, 1, 0.06, 0.04, 3]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        EM.push(
          [46 * Math.cos(a), 5, 46 * Math.sin(a), 1, 0.8, 0.55, 2.6],
          [12 * Math.cos(a), 252, 12 * Math.sin(a), 0.7, 0.9, 1, 2.6],
        );
      }
      tall(
        'bullet',
        {
          zones: ZN,
          floors: ZN,
          slim: 1e9,
          glass: [0.17, 0.25, 0.27],
          steel: [0.68, 0.7, 0.7],
          fc: [0.84, 0.86, 0.86],
          fin: 0.5,
          sub: 4,
          fsub: 2,
          fins: [0, 2],
          tint: (i) => (i % 3 === 0 ? [0.22, 0.22, 0.26] : [1, 1, 1]),
          dim: (i) => (i % 3 === 0 ? 0.12 : 1),
          belt: () => false,
          lid: (z) => z === ZN - 1,
          zone: () => [{ n: NP, c: [0, 0], at, core: 0.36, sec: 6 }],
        },
        {
          w: 100,
          h: 266,
          rb: 48,
          emit: EM,
          more: (R, far) => {
            const y0 = ZN * ZH,
              r0 = rad(y0);
            for (let k = 0; k < 3; k++) {
              const u0 = k / 3,
                u1 = (k + 1) / 3,
                ring = (u) => [r0 * Math.cos((u * Math.PI) / 2), y0 + 24 * Math.sin((u * Math.PI) / 2)];
              for (let i = 0; i < 6; i++) {
                const m = new Mesh('glass').as(7);
                for (let j = 0; j < 2; j++) {
                  const a = ((i + j / 2) / 6) * TAU,
                    b = ((i + (j + 1) / 2) / 6) * TAU,
                    [ra, ya] = ring(u0),
                    [rb, yb] = ring(u1),
                    p = (r, y, t) => [r * Math.cos(t), y, r * Math.sin(t)];
                  m.quad(p(ra, ya, a), p(rb, yb, a), p(rb, yb, b), p(ra, ya, b), [0.12, 0.17, 0.19]);
                  m.quad(
                    p(ra - 0.3, ya, b),
                    p(rb - 0.3, yb, b),
                    p(rb - 0.3, yb, a),
                    p(ra - 0.3, ya, a),
                    [0.1, 0.14, 0.16],
                  );
                  m.as(3)
                    .bar(p(ra, ya, a), p(rb, yb, a), 0.4, 0.4, [0.8, 0.82, 0.82])
                    .as(7);
                }
                R.push(named(m, 'dome', false));
              }
            }
            far.push(
              new Mesh('glass')
                .lathe(
                  0,
                  0,
                  [0, 1, 2, 3].map((k) => [
                    Math.max(0.01, r0 * Math.cos((k / 6) * Math.PI)),
                    y0 + 24 * Math.sin((k / 6) * Math.PI),
                  ]),
                  14,
                  [0.12, 0.17, 0.19],
                )
                .end(),
            );
          },
        },
      );
    }
    /* ---- sail: a hotel like a spinnaker. A white skin swells between two steel bows, a mast stands behind, a round deck looks out over the sea: 330 m ---- */
    {
      const ZN = 29,
        H = ZN * ZH,
        XB = -30,
        X = (y) => XB + 7 + 58 * Math.pow(Math.cos(clamp(y / (H + 16), 0, 1) * 1.5), 0.82),
        W = (y) => 4 + (28 * (X(y) - XB - 5)) / 60,
        /* the swelling front: v from -1 to 1 */
        front = (y, v) => [
          X(y) + (1 - v * v) * (4 + 7 * Math.sin((clamp(y / H, 0, 1) * 0.8 + 0.1) * Math.PI)),
          v * W(y),
        ],
        L = [];
      for (let i = 0; i < 3; i++) L.push((f, y) => [mix(XB, X(y), (i + f) / 3), mix(-3.2, -W(y), (i + f) / 3)]);
      for (let i = 0; i < 5; i++) L.push((f, y) => front(y, mix(-1, 1, (i + f) / 5)));
      for (let i = 0; i < 3; i++) L.push((f, y) => [mix(X(y), XB, (i + f) / 3), mix(W(y), 3.2, (i + f) / 3)]);
      L.push((f) => [XB, mix(3.2, -3.2, f)]);
      const EM = [
        [XB - 5, 331, 0, 1, 0.06, 0.04, 3.2],
        [38, 5, 24, 1, 0.8, 0.55, 3],
        [38, 5, -24, 1, 0.8, 0.55, 3],
      ];
      for (let y = 30; y < H; y += 48)
        for (const e of [-1, 1]) EM.push([X(y) + 2, y, e * (W(y) + 2.5), 0.75, 0.85, 1, 2.2]);
      for (let i = 0; i < 8; i++)
        EM.push([X(206) + 14 + 13 * Math.cos((i / 8) * TAU), 209, 13 * Math.sin((i / 8) * TAU), 0.5, 1, 0.6, 1.2]);
      tall(
        'sail',
        {
          zones: ZN,
          floors: ZN,
          slim: 1e9,
          glass: [0.12, 0.2, 0.28],
          steel: [0.72, 0.73, 0.73],
          fc: [0.88, 0.88, 0.86],
          fin: 0.4,
          sub: 4,
          fsub: 2,
          fins: [0, 2],
          /* the white skin in front, in cloths with a seam on every storey */
          sheet: (i, k, z) => i > 2 && i < 8 && mul([0.86, 0.87, 0.85], 0.93 + 0.1 * hashI(i * 4 + k, z >> 1, 6)),
          belt: () => false,
          lid: (z) => z === ZN - 1,
          zone: () => [{ n: L.length, at: (i, f, y) => L[i](f, y), core: 0.2, sec: 4 }],
        },
        {
          w: 104,
          h: 330,
          rb: 50,
          emit: EM,
          more: (R, far) => {
            const WH = [0.84, 0.85, 0.84],
              lite = new Mesh('steel'),
              both = (a, b, w, t, name = 'bow') => {
                R.push(named(new Mesh('steel').bar(a, b, w, t, WH), name, false));
                lite.bar(a, b, w, t, WH);
              };
            /* the bows, and the struts that hold them off the glass */
            const bow = (y, e) => [X(y) + 1.5, y, e * (W(y) + 2.6)],
              N = 22;
            for (const e of [-1, 1])
              for (let i = 0; i < N; i++) {
                const y0 = (i / N) * H,
                  y1 = ((i + 1) / N) * H;
                both(bow(y0, e), bow(y1, e), 2.1, 2.1);
                if (i % 2) both(bow(y0, e), [X(y0) - 1.5, y0, e * (W(y0) - 0.6)], 0.8, 0.8, 'strut');
                if (i % 4 === 2) both(bow(y0, e), [XB - 5, y0 + 26, 0], 1.1, 1.1, 'strut');
              }
            /* the mast behind */
            for (let y = 0; y < 330; y += 11)
              both(
                [XB - 5, y, 0],
                [XB - 5, Math.min(330, y + 11), 0],
                y < 290 ? 3.4 : 1.5,
                y < 290 ? 3.4 : 1.5,
                'mast',
              );
            for (let y = 12; y < H; y += 24) both([XB - 5, y, 0], [XB + 1, y, 0], 1.6, 1.2, 'strut');
            /* the round deck */
            const cx = X(206) + 14,
              y = 206;
            for (let i = 0; i < 8; i++) {
              const m = new Mesh('stone').as(19),
                a = (i / 8) * TAU,
                b = ((i + 1) / 8) * TAU,
                p = (r, t, h) => [cx + r * Math.cos(t), h, r * Math.sin(t)],
                g = [0.16, 0.36, 0.22],
                put = (m) => {
                  m.quad(p(0.2, a, y), p(0.2, b, y), p(9, b, y), p(9, a, y), g);
                  m.quad(p(9, a, y), p(9, b, y), p(13, b, y), p(13, a, y), [0.62, 0.63, 0.62]);
                  m.quad(p(13, b, y - 1.2), p(13, a, y - 1.2), p(13, a, y), p(13, b, y), WH);
                  m.quad(p(13, a, y - 1.2), p(13, b, y - 1.2), p(3, b, y - 3.4), p(3, a, y - 3.4), mul(WH, 0.8));
                };
              put(m);
              R.push(named(m, 'deck', false));
              put(lite);
            }
            for (const e of [-1, 1]) both([cx - 1, y - 2.6, e * 5], [X(168) + 4, 168, e * 9], 1.6, 1.6, 'strut');
            far.push(lite.end());
          },
        },
      );
    }
  }
  /*</glass>*/
  /*<orb>*/

  /* ================= The ball: a hall for twelve thousand under a sphere of lights, 146 m across. The skin is one screen (material 25 of break.js)
     on a lattice of steel; inside a second dome, a bowl of seats, foyers in four storeys ================= */
  {
    const RR = 73,
      CY = 41,
      ri = RR - 0.7,
      Y0 = 0.4,
      e0 = Math.asin((Y0 - CY) / RR),
      sp = (r, e, a) => [r * Math.cos(e) * Math.cos(a), CY + r * Math.sin(e), r * Math.cos(e) * Math.sin(a)],
      RI = 15 /* rings */,
      el = (i) => mix(e0, Math.PI / 2, i / RI),
      cnt = (i) => Math.max(5, Math.round((48 * Math.cos(el(i + 0.5))) / Math.cos(0.1)));
    const EM = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      EM.push([86 * Math.cos(a), 5, 86 * Math.sin(a), 1, 0.8, 0.55, 2.4]);
    }
    EM.push([0, CY + RR + 2, 0, 1, 0.06, 0.04, 3]);
    Lm.K.orb = {
      w: 180,
      d: 180,
      h: Math.ceil(CY + RR),
      base: 'ground',
      flood: false,
      emit: EM,
      build() {
        const R = [],
          far = [];
        const skin = (e1, e2, a1, a2, ne, na, thick) => {
          const m = new Mesh('metal').as(25),
            c = [0.05, 0.05, 0.06];
          for (let i = 0; i < ne; i++)
            for (let j = 0; j < na; j++) {
              const p = mix(e1, e2, i / ne),
                q = mix(e1, e2, (i + 1) / ne),
                u = mix(a1, a2, j / na),
                v = mix(a1, a2, (j + 1) / na);
              m.as(25).quad(sp(RR, p, u), sp(RR, q, u), sp(RR, q, v), sp(RR, p, v), c);
              if (thick) m.as(3).quad(sp(ri, p, v), sp(ri, q, v), sp(ri, q, u), sp(ri, p, u), [0.16, 0.17, 0.18]);
            }
          if (thick) {
            m.as(3);
            const k = [0.3, 0.31, 0.32];
            for (let j = 0; j < na; j++) {
              const u = mix(a1, a2, j / na),
                v = mix(a1, a2, (j + 1) / na);
              m.quad(sp(RR, e1, u), sp(RR, e1, v), sp(ri, e1, v), sp(ri, e1, u), k);
              m.quad(sp(ri, e2, u), sp(ri, e2, v), sp(RR, e2, v), sp(RR, e2, u), k);
            }
            for (let i = 0; i < ne; i++) {
              const p = mix(e1, e2, i / ne),
                q = mix(e1, e2, (i + 1) / ne);
              m.quad(sp(ri, p, a1), sp(ri, q, a1), sp(RR, q, a1), sp(RR, p, a1), k);
              m.quad(sp(RR, p, a2), sp(RR, q, a2), sp(ri, q, a2), sp(ri, p, a2), k);
            }
          }
          return m;
        };
        for (let i = 0; i < RI; i++) {
          const n = cnt(i);
          for (let j = 0; j < n; j++) {
            R.push(named(skin(el(i), el(i + 1), (j / n) * TAU, ((j + 1) / n) * TAU, 3, 3, true), 'screen', false));
            far.push(skin(el(i), el(i + 1), (j / n) * TAU, ((j + 1) / n) * TAU, 1, 2, false).end());
          }
        }
        /* the lattice behind it */
        const ST = [0.5, 0.52, 0.54],
          rs = ri - 0.75,
          N = 24;
        for (let i = 0; i < RI - 1; i++)
          for (let j = 0; j < N; j++) {
            const o = (i % 2) * 0.5,
              a = ((j + o) / N) * TAU,
              e = (0.5 / N) * TAU,
              p = sp(rs, el(i), a);
            if (i > RI - 5 && j % 2) continue;
            const m = new Mesh('steel')
              .bar(p, sp(rs, el(i + 1), a + e), 1, 1, ST)
              .bar(p, sp(rs, el(i + 1), a - e), 1, 1, ST);
            R.push(named(m, 'lattice', i === 0));
          }
        /* foyers between the shells: slabs with a glass front inwards, people at the bars */
        for (let f = 0; f < 5; f++) {
          const y = Y0 + f * 9.5,
            r1 = Math.sqrt(Math.max(1, rs * rs - (y + 0.3 - CY) ** 2)) - 0.9,
            r0 = 46 + f * 1.6,
            K = 14;
          if (r1 < r0 + 2) continue;
          for (let j = 0; j < K; j++) {
            const m = new Mesh('stone').as(19),
              w = new Mesh('wood').as(2),
              Q = 3,
              at = (r, t, h) => [r * Math.cos(t), h, r * Math.sin(t)];
            for (let q = 0; q < Q; q++) {
              const u = ((j + q / Q) / K) * TAU,
                v = ((j + (q + 1) / Q) / K) * TAU;
              m.as(13).quad(
                at(r0, u, y),
                at(r0, v, y),
                at(r1, v, y),
                at(r1, u, y),
                f % 2 ? [0.3, 0.12, 0.13] : [0.42, 0.36, 0.28],
              );
              m.as(16).quad(
                at(r1, u, y - 0.7),
                at(r1, v, y - 0.7),
                at(r0, v, y - 0.7),
                at(r0, u, y - 0.7),
                [0.8, 0.7, 0.52],
              );
              m.as(19).quad(at(r0, v, y - 0.7), at(r0, v, y), at(r0, u, y), at(r0, u, y - 0.7), [0.5, 0.49, 0.46]);
              m.quad(at(r1, u, y - 0.7), at(r1, u, y), at(r1, v, y), at(r1, v, y - 0.7), [0.5, 0.49, 0.46]);
            }
            for (const s of [0, 1]) {
              const t = ((j + s) / K) * TAU;
              if (s) m.quad(at(r0, t, y - 0.7), at(r1, t, y - 0.7), at(r1, t, y), at(r0, t, y), [0.45, 0.44, 0.42]);
              else m.quad(at(r1, t, y - 0.7), at(r0, t, y - 0.7), at(r0, t, y), at(r1, t, y), [0.45, 0.44, 0.42]);
            }
            const t = ((j + 0.5) / K) * TAU,
              rm = (r0 + r1) / 2,
              c = at(rm, t, y);
            if (f < 4) m.as(15).bar(at(r0 + 1.4, t, y), at(r0 + 1.4 + 1.6, t, y + 8.8), 1.3, 1.3, [0.62, 0.61, 0.58]);
            if (r1 - r0 > 6) {
              thing(
                'wood',
                '',
                c[0],
                y,
                c[2],
                t,
                [
                  [0, 0.55, 0, 1.1, 1.1, 5, [0.3, 0.16, 0.1]],
                  [0, 1.13, 0, 1.3, 0.07, 5.2, [0.75, 0.72, 0.66]],
                  [2.2, 0.4, 2.4, 0.8, 0.8, 0.8, [0.55, 0.12, 0.12]],
                  [2.2, 0.4, -2.4, 0.8, 0.8, 0.8, [0.14, 0.2, 0.34]],
                ],
                w,
              );
              for (const [px, pz, k] of [
                [1.3, 1, 4],
                [1.3, -1.2, 4],
                [-1.3, 0, 1],
                [3, 3.6, 1],
              ])
                if (hashI(j, f, k + ((px * 10) | 0)) < 0.7) who(c[0], y, c[2], t, px, pz, Math.PI, k);
              if (j % 2) PP.push([c[0], y, c[2] + 0.01, t + Math.PI / 2, 2, 6]);
            }
            R.push(named(m, 'floors', f === 0, w));
          }
        }
        /* the bowl: three banks of seats, each cut in blocks, everybody at his place */
        const SEC = 18,
          B = [
            [16, 2, 28, 7.5],
            [29, 11.5, 38, 18.5],
            [38.5, 22, 45.6, 29.5],
          ];
        B.forEach(([a0, h0, a1, h1], b) => {
          for (let j = 0; j < SEC; j++) {
            const t0 = ((j + 0.03) / SEC) * TAU,
              t1 = ((j + 0.97) / SEC) * TAU,
              rows = 7,
              m = new Mesh('stone').as(15),
              d = new Mesh('wood').as(2),
              at = (r, t, h) => [r * Math.cos(t), h, r * Math.sin(t)],
              stage = Math.cos(((j + 0.5) / SEC) * TAU) > 0.55 && b < 2;
            if (stage) continue;
            const cu = b === 1 ? [0.36, 0.05, 0.07] : [0.1, 0.12, 0.2];
            for (let i = 0; i < rows; i++) {
              const r0 = mix(a0, a1, i / rows),
                r1 = mix(a0, a1, (i + 1) / rows),
                y = mix(h0, h1, i / (rows - 1)),
                yn = i ? mix(h0, h1, (i - 1) / (rows - 1)) : y - 0.6,
                g = [0.36, 0.35, 0.34],
                tm = (t0 + t1) / 2;
              for (const [u, v] of [
                [t0, tm],
                [tm, t1],
              ]) {
                m.quad(at(r0, u, y), at(r0, v, y), at(r1, v, y), at(r1, u, y), g);
                m.quad(at(r0, v, yn), at(r0, v, y), at(r0, u, y), at(r0, u, yn), mul(g, 0.8));
              }
              /* seats: one long bench of backs and cushions, dummies on two in five */
              const S = Math.max(3, Math.round((r0 * (t1 - t0)) / 1.15));
              for (let s = 0; s < S; s++) {
                const t = mix(t0, t1, (s + 0.5) / S),
                  r = mix(r0, r1, 0.45),
                  e = [Math.cos(t), 0, Math.sin(t)],
                  q = [-Math.sin(t), 0, Math.cos(t)],
                  p = at(r, t, y);
                d.box([p[0], y + 0.42, p[2]], mul(e, 0.24), [0, 0.05, 0], mul(q, 0.24), cu);
                d.box([p[0] + e[0] * 0.27, y + 0.75, p[2] + e[2] * 0.27], mul(e, 0.04), [0, 0.36, 0], mul(q, 0.24), cu);
                if (hashI(j * 9 + i, s, b) < 0.3) PP.push([p[0], y, p[2], t + Math.PI, 0, 0]);
              }
            }
            /* underside and ends close it */
            const lo = h0 - 1.6,
              hi = h1 - 1.4;
            for (const [u, v] of [
              [t0, (t0 + t1) / 2],
              [(t0 + t1) / 2, t1],
            ]) {
              m.quad(at(a1, u, hi), at(a1, v, hi), at(a0, v, lo), at(a0, u, lo), [0.3, 0.29, 0.28]);
              m.quad(at(a1, u, hi), at(a1, u, h1), at(a1, v, h1), at(a1, v, hi), [0.4, 0.39, 0.37]);
              m.quad(at(a0, v, lo), at(a0, v, h0), at(a0, u, h0), at(a0, u, lo), [0.4, 0.39, 0.37]);
            }
            m.quad(at(a0, t0, lo), at(a0, t0, h0), at(a1, t0, h1), at(a1, t0, hi), [0.36, 0.35, 0.33]);
            m.quad(at(a1, t1, hi), at(a1, t1, h1), at(a0, t1, h0), at(a0, t1, lo), [0.36, 0.35, 0.33]);
            /* what carries it */
            const tm = (t0 + t1) / 2;
            m.bar(at(a1 - 0.6, tm, Y0), at(a1 - 0.6, tm, h1 - 1), 1.4, 1.4, [0.55, 0.54, 0.5]);
            if (b) m.bar(at(a0 + 1, tm, Y0), at(a0 + 1, tm, h0), 1.1, 1.1, [0.55, 0.54, 0.5]);
            R.push(named(m, 'floors', true, d));
          }
        });
        /* the dome over the bowl, a screen as well */
        const ds = 50,
          DI = 7;
        for (let i = 0; i < DI; i++) {
          const f0 = mix(0.12, Math.PI / 2, i / DI),
            f1 = mix(0.12, Math.PI / 2, (i + 1) / DI),
            n = Math.max(4, Math.round(16 * Math.cos((f0 + f1) / 2)));
          for (let j = 0; j < n; j++) {
            const m = new Mesh('metal'),
              K = 2,
              at = (r, f, t) => [
                r * Math.cos(f) * Math.cos(t),
                30 + (r - 8) * Math.sin(f),
                r * Math.cos(f) * Math.sin(t),
              ];
            for (let q = 0; q < K; q++) {
              const u = ((j + q / K) / n) * TAU,
                v = ((j + (q + 1) / K) / n) * TAU;
              m.as(25).quad(at(ds, f0, v), at(ds, f1, v), at(ds, f1, u), at(ds, f0, u), [0.05, 0.05, 0.07]);
              m.as(3).quad(
                at(ds + 0.6, f0, u),
                at(ds + 0.6, f1, u),
                at(ds + 0.6, f1, v),
                at(ds + 0.6, f0, v),
                [0.24, 0.25, 0.26],
              );
              m.quad(at(ds, f0, u), at(ds + 0.6, f0, u), at(ds + 0.6, f0, v), at(ds, f0, v), ST);
              m.quad(at(ds, f1, v), at(ds + 0.6, f1, v), at(ds + 0.6, f1, u), at(ds, f1, u), ST);
            }
            /* hangers up to the lattice */
            const t = ((j + 0.5) / n) * TAU,
              p = at(ds + 0.4, (f0 + f1) / 2, t),
              c = unit([p[0], p[1] - CY, p[2]]),
              far1 = Math.min(rs - 0.4, 200);
            m.as(4).bar(p, [c[0] * far1, CY + c[1] * far1, c[2] * far1], 0.7, 0.7, ST);
            R.push(named(m, 'dome', false));
          }
        }
        /* stage with its towers of loudspeakers, a singer and a band */
        {
          const m = new Mesh('stone').as(2);
          m.lathe(
            27,
            0,
            [
              [13, Y0],
              [13, 2],
              [0.01, 2.01],
            ],
            24,
            [0.1, 0.09, 0.09],
          );
          R.push(named(m, 'stage', true));
          for (const s of [-1, 1]) {
            const w = new Mesh('wood').as(11);
            for (let i = 0; i < 6; i++)
              w.bx(31, 3.2 + i * 2.1, s * 13.5, 2, 1.9, 3, i % 2 ? [0.05, 0.05, 0.055] : [0.08, 0.08, 0.085]);
            R.push(named(w, 'speakers', false));
          }
          for (const [x, z] of [
            [21, 0],
            [26, 4],
            [26, -4],
            [30, 1.5],
            [31, -5],
          ])
            PP.push([x, 2.02, z, Math.PI, 4, 0]);
        }
        /* round steps at the foot */
        for (const lite of [0, 1]) {
          const m = new Mesh('stone', true).lathe(
            0,
            0,
            [
              [88, -0.5],
              [88, 0.12],
              [82, 0.14],
              [82, 0.28],
              [77, 0.3],
              [77, Y0],
              [0.01, Y0 + 0.01],
            ],
            lite ? 24 : 64,
            (i) => mul([0.46, 0.44, 0.41], i % 2 ? 1 : 0.82),
          );
          if (lite) far.push(m.end());
          else R.push(named(m, 'plinth', true));
        }
        return { pieces: R, far: join(far), trees: [] };
      },
    };
  }
  /*</orb>*/

  /*<cn>*/

  /* ================= The great concrete tower: 553 m. Three legs that run into a six-sided shaft, glass lifts in the niches between them,
     a round pod of seven storeys with a white ring underneath, a small pod higher up, a stepped steel mast ================= */
  {
    const CON = [0.5, 0.48, 0.44],
      STL = [0.6, 0.62, 0.63],
      WHI = [0.82, 0.82, 0.8],
      GLS = [0.07, 0.11, 0.13],
      YP = 336 /* the legs end under the pod */,
      YH = 443 /* and the shaft under the small one */,
      TIP = (y) => 9.4 + 23.8 * Math.pow(1 - clamp(y / YP, 0, 1), 2.25) /* how far out a leg reaches */,
      LW = (y) => mix(3.5, 2.7, y / YP) /* half its width */,
      AP = (y) => mix(6.6, 5.6, y / YP) /* the flat wall behind the lifts */,
      HEX = (y) => mix(6, 4.5, clamp((y - YP) / (YH - YP), 0, 1)),
      S3 = Math.sqrt(3) / 2,
      pol = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
    /* outline of the shaft, 0..18: six numbers to a leg (inner corner, two corners of the tip, inner corner, then the niche). d: metres inwards */
    const Y3 = (u, y, d = 0) => {
      const l = Math.floor(u / 6) % 3,
        t = u - Math.floor(u / 6) * 6,
        a = Math.PI / 2 + (l * TAU) / 3,
        w = LW(y) - d * 0.75,
        r = TIP(y) - d * 1.1,
        ap = AP(y) - d * 0.75,
        c = (ap - w * S3) * 2,
        W = w * 0.82;
      let p, q;
      if (t < 1) [p, q] = [mix(c, r, t), mix(-w, -W, t)];
      else if (t < 2) [p, q] = [r, mix(-W, W, t - 1)];
      else if (t < 3) [p, q] = [mix(r, c, t - 2), mix(W, w, t - 2)];
      else {
        /* along the wall to the next leg */
        const f = (t - 3) / 3,
          b = a + Math.PI / 3,
          h = c * S3 - w * 0.5,
          e = mix(-h, h, f);
        return [ap * Math.cos(b) - e * Math.sin(b), y, ap * Math.sin(b) + e * Math.cos(b)];
      }
      return [p * Math.cos(a) - q * Math.sin(a), y, p * Math.sin(a) + q * Math.cos(a)];
    };
    /* a closed piece of a wall. F(u, v, d): point at u along, v up, d 0 outside .. 1 inside. Edges wander by ru, rv; the neighbour shares them */
    const panel = (kind, name, F, u0, u1, v0, v1, nu, nv, col, o = {}) => {
      const m = new Mesh(kind),
        U = o.ru || (() => 0),
        V = o.rv || (() => 0),
        P = [0, 1].map((d) =>
          Array.from({ length: nu + 1 }, (_, i) =>
            Array.from({ length: nv + 1 }, (_, j) => {
              const s = i / nu,
                t = j / nv,
                va = v0 + V(mix(u0, u1, s), v0),
                vb = v1 + V(mix(u0, u1, s), v1),
                v = mix(va, vb, t),
                w = mix(v0, v1, t);
              return F(mix(u0 + U(u0, w), u1 + U(u1, w), s), v, d);
            }),
          ),
        ),
        A = P[0],
        B = P[1],
        x = cross(sub(A[1][0], A[0][0]), sub(A[0][1], A[0][0])),
        f = dot(x, sub(A[0][0], B[0][0])) > 0,
        Q = (a, b, c, d, k) => (f ? m.quad(a, b, c, d, k) : m.quad(d, c, b, a, k)),
        br = o.brk || mul(CON, 0.8),
        inn = o.inn || mul(CON, 0.75);
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          if (o.mat) m.as(o.mat(i, j, 0));
          Q(A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1], col(i, j));
          if (o.mat) m.as(o.mat(i, j, 1));
          Q(B[i + 1][j], B[i][j], B[i][j + 1], B[i + 1][j + 1], inn);
        }
      if (o.mat) m.as(o.edge ?? 3);
      for (let i = 0; i < nu; i++) {
        Q(B[i][0], B[i + 1][0], A[i + 1][0], A[i][0], br);
        Q(A[i][nv], A[i + 1][nv], B[i + 1][nv], B[i][nv], br);
      }
      for (let j = 0; j < nv; j++) {
        Q(B[0][j], A[0][j], A[0][j + 1], B[0][j + 1], br);
        Q(A[nu][j], B[nu][j], B[nu][j + 1], A[nu][j + 1], br);
      }
      return named(m, name, o.fix);
    };
    /* round wall: u is the angle */
    const drum = (R, th) => (u, v, d) => pol(R(v) - d * th, u, v);
    /* ring sector: floor, roof */
    const plate = (kind, name, r0, r1, a0, a1, y, t, n, o = {}) => {
      const m = new Mesh(kind).as(o.top ?? 0),
        P = (r, i, h) => pol(r, mix(a0, a1, i / n), h),
        c = o.col || [0.4, 0.39, 0.37],
        e = o.rim || mul(CON, 0.9),
        k = o.y1 ?? y;
      for (let i = 0; i < n; i++) {
        m.as(o.top ?? 0).quad(P(r0, i + 1, y), P(r1, i + 1, k), P(r1, i, k), P(r0, i, y), c);
        m.as(o.bot ?? 15).quad(
          P(r0, i, y - t),
          P(r1, i, k - t),
          P(r1, i + 1, k - t),
          P(r0, i + 1, y - t),
          o.under || [0.68, 0.67, 0.64],
        );
        if (o.lamp && i % 2 === 0) {
          const f = (r, j) => pol(r, mix(a0, a1, (i + j) / n), y - t - 0.03);
          for (const [p, q] of [
            [0.18, 0.44],
            [0.56, 0.84],
          ])
            m.as(16).quad(
              f(mix(r0, r1, p), 0.3),
              f(mix(r0, r1, q), 0.3),
              f(mix(r0, r1, q), 0.8),
              f(mix(r0, r1, p), 0.8),
              [1, 0.93, 0.8],
            );
        }
        m.as(o.edge ?? 0)
          .quad(P(r1, i, k - t), P(r1, i, k), P(r1, i + 1, k), P(r1, i + 1, k - t), e)
          .quad(P(r0, i + 1, y - t), P(r0, i + 1, y), P(r0, i, y), P(r0, i, y - t), e);
      }
      m.quad(P(r0, 0, y - t), P(r0, 0, y), P(r1, 0, k), P(r1, 0, k - t), e).quad(
        P(r1, n, k - t),
        P(r1, n, k),
        P(r0, n, y),
        P(r0, n, y - t),
        e,
      );
      return named(m, name, o.fix);
    };
    const F1 = 341.8,
      F2 = 346.3,
      F3 = 350.8,
      F4 = 355.3,
      /* the pod from outside, by height */
      RG = (y) => (y < F2 - 0.5 ? 17.4 : y < F3 ? mix(18.7, 19.2, (y - F2) / 4.5) : mix(19.3, 18.4, (y - F3) / 4.5)),
      conc = (u, y, s) => {
        /* poured in slow rings, streaked by rain */
        const b = 0.94 + 0.08 * hashI(Math.round(y / 2.1), 3, 7),
          g = vn3(u * 2.3, y * 0.012, s, 5);
        return mul(CON, b * (1 + 0.09 * g));
      };
    const make = () => {
      const R = [],
        NS = 40,
        LS = Array.from({ length: NS + 1 }, (_, k) => 0.12 + ((YP - 0.12) * k) / NS),
        rv = (u, v) => (v < 1 || v > YP - 1 ? 0 : 0.75 * vn3(u * 2.1, v * 0.37, 3, 8)),
        /* breaks between two pieces of one flat wall wander, corners of the plan stay where they are */
        ru = (u, v) => (Math.abs(u % 1) > 0.3 && u % 6 !== 0 ? 0.12 * vn3(u * 5, v * 0.6, 1, 4) : 0);
      for (let k = 0; k < NS; k++) {
        const y0 = LS[k],
          y1 = LS[k + 1],
          long = TIP(y0) - AP(y0) * 0.9 > 9.5;
        for (let l = 0; l < 3; l++) {
          const s = l * 6,
            C = (i, j) => conc(s + i * 0.3, mix(y0, y1, (j + 0.5) / 4), l),
            W = (a, b, n) =>
              R.push(
                panel('concrete', 'shaft', (u, v, d) => Y3(u, v, d * 1.1), s + a, s + b, y0, y1, n, 4, C, { ru, rv }),
              );
          if (long) {
            W(0, 0.5, 2);
            W(0.5, 1, 2);
            W(2, 2.5, 2);
            W(2.5, 3, 2);
          } else {
            W(0, 1, 2);
            W(2, 3, 2);
          }
          W(1, 2, 2);
          W(3, 4.5, 2);
          W(4.5, 6, 2);
          /* the glass front of the lifts, with a band of light on either edge */
          const a = Math.PI / 2 + ((l + 0.5) * TAU) / 3,
            m = new Mesh('glass').as(7),
            ex = [Math.cos(a), 0, Math.sin(a)],
            ey = [-ex[2], 0, ex[0]],
            q = (o, e, y) => [ex[0] * (AP(y) + o) + ey[0] * e, y, ex[2] * (AP(y) + o) + ey[2] * e],
            pn = (A, B, C2, D, c) => m.quad(A, B, C2, D, c).quad(D, C2, B, A, c);
          pn(q(2.1, -2.7, y0), q(2.1, -2.7, y1), q(2.1, 2.7, y1), q(2.1, 2.7, y0), mul(GLS, 1 + 0.3 * hashI(k, l, 3)));
          for (const e of [-1, 1]) {
            pn(q(-0.02, e * 2.7, y0), q(-0.02, e * 2.7, y1), q(2.1, e * 2.7, y1), q(2.1, e * 2.7, y0), GLS);
            m.as(3).bar(q(2.1, e * 2.7, y0), q(2.1, e * 2.7, y1), 0.24, 0.24, STL, ex);
            m.as(18).bar(q(2.16, e * 2.42, y0), q(2.16, e * 2.42, y1), 0.26, 0.1, [0.8, 0.8, 0.8], ex);
            m.as(7);
          }
          m.as(3).bar(q(2.12, 0, y0), q(2.12, 0, y1), 0.14, 0.16, STL, ex);
          for (let j = 0; j < 3; j++) {
            const y = mix(y0, y1, j / 3);
            m.bar(q(2.12, -2.7, y), q(2.12, 2.7, y), 0.12, 0.14, STL, [0, 1, 0]);
          }
          for (const e of [-1.4, 1.4]) m.bar(q(0.12, e, y0), q(0.12, e, y1), 0.16, 0.2, [0.2, 0.21, 0.22], ex);
          R.push(named(m, 'lift shaft', false));
        }
        /* a deck across the hollow every third ring, pipes and cables between them */
        if (k % 3 === 2) {
          const y = y1 - 1.2,
            t = 0.35,
            col = [0.38, 0.37, 0.35],
            slabOf = (L) => {
              const m = new Mesh('stone'),
                T = L.map((p) => [p[0], y, p[2]]),
                D = L.map((p) => [p[0], y - t, p[2]]);
              m.poly(T.slice().reverse(), col).poly(D, mul(col, 0.8));
              for (let i = 0; i < L.length; i++) {
                const j = (i + 1) % L.length;
                m.quad(D[i], T[i], T[j], D[j], col);
              }
              return named(m, 'deck', false);
            },
            I = (u) => Y3(u, y, 1.05);
          R.push(slabOf([I(0), I(3), I(6), I(9), I(12), I(15)]));
          for (let l = 0; l < 3; l++) R.push(slabOf([I(l * 6), I(l * 6 + 1), I(l * 6 + 2), I(l * 6 + 3)]));
        }
        if (k % 2 === 0) {
          const m = new Mesh('metal'),
            yb = LS[Math.min(NS, k + 2)];
          for (const [a, r, w, c] of [
            [0.4, 4.1, 0.34, [0.5, 0.5, 0.5]],
            [0.55, 4.2, 0.2, [0.42, 0.1, 0.06]],
            [2.5, 4.1, 0.26, [0.44, 0.24, 0.12]],
            [4.6, 4.1, 0.5, [0.36, 0.38, 0.4]],
            [4.85, 4.1, 0.1, [0.02, 0.02, 0.02]],
            [4.95, 4.1, 0.1, [0.4, 0.3, 0.03]],
          ])
            m.bar(pol(r, a, y0), pol(r, a, yb), w, w, c, [1, 0, 0]);
          R.push(named(m, 'pipes', false));
        }
      }
      R.push(...winding(0, 0, 0.3, YP - 1, () => 1.5, (YP - 1.3) / 34, 0, [0.42, 0.43, 0.42]));
      /* lifts on their way */
      for (const [l, e, y] of [
        [0, -1.35, 34],
        [0, 1.35, 212],
        [1, 1.35, 1.2],
        [1, -1.35, 121],
        [2, -1.35, 268],
        [2, 1.35, 66],
      ]) {
        const a = Math.PI / 2 + ((l + 0.5) * TAU) / 3,
          r = AP(y) + 1.15;
        R.push(
          thing('metal', 'lift', r * Math.cos(a), y, r * Math.sin(a), a, [
            [0, 0.06, e, 1.6, 0.12, 2.1, [0.2, 0.2, 0.21]],
            [0, 2.55, e, 1.6, 0.14, 2.1, [0.7, 0.7, 0.68]],
            [-0.75, 1.3, e, 0.08, 2.4, 2.1, STL],
            [0.76, 0.55, e, 0.05, 1, 2.1, [0.5, 0.42, 0.24]],
            [0.76, 1.3, e - 1, 0.06, 2.4, 0.06, STL],
            [0.76, 1.3, e + 1, 0.06, 2.4, 0.06, STL],
          ]),
        );
        for (const [u, v] of [
          [0.3, -0.6],
          [0.25, 0.1],
          [-0.2, 0.65],
        ])
          who(r * Math.cos(a), y + 0.12, r * Math.sin(a), a, u, e + v, 0, 1);
      }
      /* ---- the shaft goes on through the pod and up to the small one ---- */
      const HS_ = 15,
        hx = (u, v, d) => {
          const i = Math.floor(u),
            r = HEX(v) - d * 0.7,
            a = pol(r, (i / 6) * TAU, v),
            b = pol(r, ((i + 1) / 6) * TAU, v);
          return lerp3(a, b, u - i > 0.9999 ? 1 : u - i);
        };
      for (let k = 0; k < HS_; k++)
        for (let i = 0; i < 6; i++) {
          const y0 = mix(YP, 452.6, k / HS_),
            y1 = mix(YP, 452.6, (k + 1) / HS_);
          R.push(
            panel(
              'concrete',
              'shaft',
              (u, v, d) => (u >= i + 1 ? hx(i + 0.99999, v, d) : hx(Math.max(u, i), v, d)),
              i,
              i + 1,
              y0,
              y1,
              2,
              3,
              (a, b) => conc(i + a, mix(y0, y1, b / 3), 9),
              {
                rv: (u, v) => (v < YP + 1 || v > 452 ? 0 : 0.6 * vn3(Math.round((u % 6) * 2) * 1.7, v * 0.4, 5, 8)),
                inn: mul(CON, 0.8),
              },
            ),
          );
        }
      R.push(...winding(0, 0, YP, 446, () => 1.4, 11, 0, [0.42, 0.43, 0.42]));
      /* ---- the white ring ---- */
      const dough = (u, t, d) => {
        const c = Math.cos(t),
          s = Math.sin(t);
        return pol(13.4 + (4.3 - d * 0.3) * c, u, 338.3 + (3.3 - d * 0.3) * s);
      };
      for (let i = 0; i < 24; i++) {
        const a0 = (i / 24) * TAU,
          a1 = ((i + 1) / 24) * TAU;
        for (let j = 0; j < 4; j++)
          R.push(
            panel(
              'plaster',
              'ring',
              dough,
              a0,
              a1,
              -2.75 + j * 0.95,
              -1.8 + j * 0.95,
              3,
              3,
              (p, q) => mul(WHI, 0.97 + 0.05 * hashI(i, j, 2)),
              {
                inn: [0.6, 0.6, 0.58],
                brk: [0.7, 0.7, 0.68],
              },
            ),
          );
        if (i % 2) continue;
        /* brackets that carry the pod */
        const m = new Mesh('steel');
        m.bar(pol(6, a0, YP + 0.4), pol(16.6, a0, 340.6), 0.4, 0.8, [0.3, 0.31, 0.32]).bar(
          pol(6, a0, 340.9),
          pol(17, a0, 340.9),
          0.35,
          0.5,
          [0.3, 0.31, 0.32],
        );
        m.bar(pol(11.5, a0, 338.4), pol(11.5, a0, 340.8), 0.25, 0.25, [0.3, 0.31, 0.32]);
        R.push(named(m, 'bracket', false));
        R.push(
          plate('stone', 'deck', 6, 11.6, a0, (i + 2) * (TAU / 24), YP + 0.3, 0.3, 4, {
            bot: 0,
            under: mul(CON, 0.85),
          }),
        );
      }
      /* ---- floors ---- */
      const NF = 12,
        CP = [
          [0.13, 0.17, 0.22],
          [0.24, 0.1, 0.08],
          [0.18, 0.18, 0.2],
        ];
      for (let i = 0; i < NF; i++) {
        const a0 = (i / NF) * TAU,
          a1 = ((i + 1) / NF) * TAU,
          am = (a0 + a1) / 2,
          gl = i === 8 || i === 9; /* the glass floor looks north, over the entrance */
        if (gl) {
          R.push(plate('stone', 'floor', 6, 8.4, a0, a1, F1, 0.4, 4, { top: 13, col: CP[2], bot: 0 }));
          const m = new Mesh('glass').as(7),
            P = (r, t, h) => pol(r, mix(a0, a1, t), h),
            c = [0.09, 0.13, 0.14];
          m.quad(P(8.4, 1, F1), P(14, 1, F1), P(14, 0, F1), P(8.4, 0, F1), c).quad(
            P(8.4, 0, F1 - 0.12),
            P(14, 0, F1 - 0.12),
            P(14, 1, F1 - 0.12),
            P(8.4, 1, F1 - 0.12),
            c,
          );
          for (const t of [0.01, 0.25, 0.5, 0.75, 0.99])
            m.as(3).bar(P(8.4, t, F1 - 0.2), P(14, t, F1 - 0.2), 0.16, 0.3, STL, [0, 1, 0]);
          for (const r of [8.4, 9.8, 11.2, 12.6, 14])
            m.bar(P(r, 0, F1 - 0.2), P(r, 1, F1 - 0.2), 0.14, 0.28, STL, [0, 1, 0]);
          R.push(named(m, 'glass floor', false));
        } else {
          R.push(
            plate('stone', 'floor', 6, 10, a0, a1, F1, 0.4, 4, { top: 13, col: CP[2], bot: 0 }),
            plate('stone', 'floor', 10, 14, a0, a1, F1, 0.4, 4, { top: 13, col: CP[2], bot: 0 }),
          );
        }
        R.push(
          plate('stone', 'terrace', 14, 17.4, a0, a1, F1 - 0.05, 0.4, 4, { col: [0.34, 0.34, 0.33], bot: 0, rim: WHI }),
        );
        R.push(
          plate('stone', 'floor', 6, 12.4, a0, a1, F2, 0.45, 4, { top: 13, col: CP[0], lamp: 1 }),
          plate('stone', 'floor', 12.4, 18.6, a0, a1, F2, 0.45, 6, { top: 13, col: CP[0], lamp: 1, rim: STL }),
        );
        /* the restaurant: its outer ring turns, a gap and a brass strip between the two */
        R.push(
          plate('stone', 'floor', 6, 12.4, a0, a1, F3, 0.45, 4, { top: 2, col: [0.36, 0.22, 0.12], lamp: 1 }),
          plate('stone', 'turning floor', 12.5, 19, a0, a1, F3 + 0.02, 0.45, 6, {
            top: 13,
            col: CP[1],
            lamp: 1,
            rim: STL,
          }),
        );
        R.push(
          plate('stone', 'roof', 6, 12, a0, a1, F4, 0.5, 4, { col: [0.33, 0.33, 0.33], lamp: 1 }),
          plate('stone', 'roof', 12, 18.6, a0, a1, F4, 0.5, 6, { col: [0.33, 0.33, 0.33], lamp: 1, rim: WHI }),
        );
        /* fence of the open terrace */
        {
          const m = new Mesh('metal');
          for (let j = 0; j < 6; j++) {
            const a = mix(a0, a1, j / 6);
            m.bar(pol(17.2, a, F1 - 0.05), pol(17.35, a, F1 + 3.4), 0.12, 0.12, STL, [0, 0, 1]);
          }
          for (let j = 0; j < 9; j++)
            m.bar(
              pol(17.2 + j * 0.018, a0, F1 + 0.35 + j * 0.37),
              pol(17.2 + j * 0.018, a1, F1 + 0.35 + j * 0.37),
              0.045,
              0.045,
              [0.4, 0.41, 0.42],
              [0, 1, 0],
            );
          R.push(named(m, 'fence', false));
        }
        /* storeys of machines on the roof, each smaller than the one below */
        for (const [r, y0, y1, n] of [
          [13, F4, 358.4, 0],
          [9.6, 358.4, 361.2, 1],
        ]) {
          if (n && i % 2) continue;
          const b = n ? a1 + TAU / NF : a1;
          R.push(
            panel(
              'metal',
              'machine room',
              drum(() => r, 0.25),
              a0,
              b,
              y0,
              y1,
              4,
              6,
              (p, q) => (q % 2 ? [0.42, 0.43, 0.44] : [0.56, 0.57, 0.57]),
              { inn: GRY, brk: GRY },
            ),
            plate('stone', 'roof', 5.6, r, a0, b, y1 + 0.3, 0.3, 4, { col: [0.36, 0.36, 0.35], bot: 0 }),
          );
        }
        /* what stands on the floors */
        for (const e of [0.25, 0.75]) {
          const a = mix(a0, a1, e),
            p = pol(16.7, a, F3 + 0.02),
            q = pol(13.9, a + 0.12, F3 + 0.02);
          R.push(tableSet(p[0], p[1], p[2], a + 0.4, [0.74, 0.73, 0.7], [0.12, 0.13, 0.2]));
          if (e > 0.5) R.push(tableSet(q[0], q[1], q[2], a, [0.74, 0.73, 0.7], [0.12, 0.13, 0.2]));
        }
        if (i % 3 === 0) {
          const p = pol(9, am, F3);
          R.push(
            thing('wood', 'bar', p[0], p[1], p[2], am, [
              [0.4, 0.55, 0, 0.6, 1.1, 4, [0.22, 0.12, 0.06]],
              [0.4, 1.12, 0, 0.8, 0.06, 4.2, [0.5, 0.49, 0.46]],
              [-1.4, 1.1, 0, 0.4, 2.2, 3.6, [0.16, 0.09, 0.05]],
              [-1.15, 1.3, -0.8, 0.2, 0.3, 1.2, [0.1, 0.3, 0.12]],
              [-1.15, 1.8, 0.6, 0.2, 0.3, 1.2, [0.42, 0.2, 0.04]],
            ]),
          );
          who(p[0], p[1], p[2], am, -0.5, 0.4, 0, 4);
          who(p[0], p[1], p[2], am, 1.3, -0.9, Math.PI, 4);
          who(p[0], p[1], p[2], am, 1.3, 0.9, Math.PI, 4);
        } else if (i % 3 === 1) {
          const p = pol(10.8, am, F3);
          PP.push([p[0], p[1], p[2], am + Math.PI / 2, 2, 5]);
        }
        {
          /* look-out: telescopes at the glass, benches, cases with things to see */
          const p = pol(17.3, am, F2);
          R.push(
            thing('metal', 'telescope', p[0], p[1], p[2], am, [
              [0, 0.55, 0, 0.16, 1.1, 0.16, GRY],
              [0, 0.04, 0, 0.6, 0.08, 0.6, GRY],
              [0.05, 1.3, 0, 0.6, 0.3, 0.34, [0.36, 0.4, 0.44]],
              [-0.3, 1.36, 0, 0.12, 0.12, 0.24, [0.03, 0.03, 0.03]],
            ]),
          );
          who(p[0], p[1], p[2], am, -0.8, 0, 0, 1);
          who(p[0], p[1], p[2], am, 0.2, 1.6, 0, 1);
          if (i % 2) who(p[0], p[1], p[2], am, 0.1, -1.8, 0, 1);
          const q = pol(i % 2 ? 13.4 : 9.2, am, F2);
          R.push(
            i % 2
              ? bench(q[0], q[1], q[2], am, [0.4, 0.26, 0.14])
              : i % 4
                ? screenWall(q[0], q[1], q[2], am, i)
                : showcase(q[0], q[1], q[2], am, i),
          );
          if (i % 3 === 0) {
            const v = pol(15.2, am, F2);
            PP.push([v[0], v[1], v[2], am + Math.PI / 2, 2, 6]);
          }
        }
        {
          const p = pol(gl ? 11.2 : 12.8, am, F1),
            v = pol(16.2, am, F1 - 0.05);
          who(p[0], p[1], p[2], am, 0, 0.7, gl ? 0.4 : 0, gl ? 4 : 1);
          if (i % 2 || gl) who(p[0], p[1], p[2], am, 0.1, -0.9, gl ? 2.4 : 0.2, gl ? 4 : 1);
          if (gl) who(p[0], p[1], p[2], am, 1.4, 0.1, Math.PI, 4);
          who(v[0], v[1], v[2], am, 0.3, i % 2 ? 1.2 : -1, 0, 1);
          if (i % 3 === 0) PP.push([v[0] * 0.95, v[1], v[2] * 0.95, am + Math.PI / 2, 2, 4]);
          if (!gl && i % 2) R.push(bench(...pol(9.4, am, F1), am, [0.4, 0.26, 0.14]));
        }
      }
      /* glass all round: sill, pane, head */
      for (let i = 0; i < 36; i++) {
        const a0 = (i / 36) * TAU,
          a1 = ((i + 1) / 36) * TAU;
        for (const [r, y0, y1, s] of [
          [(y) => 14, F1, F2 - 0.45, 0],
          [RG, F2, F3 - 0.43, 1],
          [RG, F3 + 0.02, F4 - 0.5, 2],
        ]) {
          const g = mul(s === 1 ? [0.09, 0.13, 0.15] : [0.11, 0.1, 0.075], 0.8 + 0.4 * hashI(i, s, 5)),
            m = panel(
              'glass',
              'pod glass',
              drum(r, 0.16),
              a0,
              a1,
              y0,
              y1,
              2,
              5,
              (p, q) => (q === 0 || q === 4 ? mul(STL, 0.9) : g),
              {
                mat: (p, q, d) => (q === 0 || q === 4 ? (d ? 15 : 3) : 7),
                inn: mul(g, 0.8),
                brk: STL,
              },
            );
          R.push(m);
        }
      }
      /* ---- the small pod ---- */
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * TAU,
          a1 = ((i + 1) / 8) * TAU,
          am = (a0 + a1) / 2;
        R.push(
          panel(
            'metal',
            'cone',
            (u, v, d) => pol(mix(4.6, 7.7, (v - 443) / 3) - d * 0.25, u, v),
            a0,
            a1,
            443,
            446,
            4,
            2,
            () => WHI,
            { inn: GRY, brk: GRY },
          ),
          plate('stone', 'floor', 4.4, 7.7, a0, a1, 446.4, 0.4, 5, { top: 13, col: CP[0], bot: 0, rim: WHI }),
          panel(
            'metal',
            'cone',
            (u, v, d) => pol(mix(8.2, 4.5, (v - 450.4) / 2.4) - d * 0.25, u, v),
            a0,
            a1,
            450.4,
            452.8,
            4,
            2,
            () => mul(WHI, 0.9),
            { inn: [0.6, 0.6, 0.58], brk: GRY },
          ),
          panel(
            'metal',
            'cap',
            drum((y) => mix(4.6, 3, (y - 452.8) / 4.4), 0.4),
            a0,
            a1,
            452.8,
            457.2,
            3,
            2,
            () => mul(CON, 1.1),
            { inn: GRY, brk: GRY },
          ),
        );
        for (const e of [0, 0.5])
          R.push(
            panel(
              'glass',
              'pod glass',
              drum((y) => mix(7.6, 8.1, (y - 446.4) / 4), 0.14),
              a0 + (e * TAU) / 8,
              a0 + ((e + 0.5) * TAU) / 8,
              446.4,
              450.4,
              2,
              4,
              (p, q) => (q ? [0.09, 0.13, 0.15] : STL),
              {
                mat: (p, q, d) => (q ? 7 : 3),
                inn: [0.08, 0.1, 0.11],
                brk: STL,
              },
            ),
          );
        who(...pol(6.7, am, 446.4), am, 0, i % 2 ? 0.5 : -0.4, 0, 1);
        if (i % 3 === 0) who(...pol(5.8, am, 446.4), am, 0, 0.6, Math.PI / 2, 4);
      }
      /* ---- the mast: seven steps of white steel ---- */
      for (const [y0, y1, r] of [
        [457.2, 474, 2.5],
        [474, 490, 2.05],
        [490, 506, 1.65],
        [506, 520, 1.25],
        [520, 533, 0.85],
        [533, 544, 0.5],
        [544, 553.3, 0.2],
      ]) {
        const n = Math.max(2, Math.round((y1 - y0) / 4.1)),
          h = r > 1 ? 4 : r > 0.4 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const a = mix(y0, y1, k / n),
            b = mix(y0, y1, (k + 1) / n),
            c = k % 2 ? [0.74, 0.74, 0.73] : [0.62, 0.63, 0.64];
          if (h === 1)
            R.push(named(new Mesh('steel').bar([0, a, 0], [0, b, 0], r * 2, r * 2, WHI, [1, 0, 0]), 'mast', false));
          else
            for (let i = 0; i < h; i++)
              R.push(
                panel(
                  'metal',
                  'mast',
                  drum(() => r, Math.min(0.3, r * 0.5)),
                  (i / h) * TAU,
                  ((i + 1) / h) * TAU,
                  a,
                  b,
                  8 / h,
                  3,
                  () => c,
                  {
                    rv: (u, v) =>
                      v < y0 + 0.5 || v > y1 - 0.5 ? 0 : 0.3 * vn3(Math.cos(u) * 3, v, Math.sin(u) * 3, 2),
                    inn: GRY,
                    brk: GRY,
                  },
                ),
              );
        }
        R.push(
          named(
            new Mesh('steel').lathe(
              0,
              0,
              [
                [r * 0.9, y0 - 0.12],
                [r + 0.55, y0 - 0.1],
                [r + 0.55, y0 + 0.14],
                [r * 0.9, y0 + 0.18],
              ],
              12,
              [0.45, 0.46, 0.47],
            ),
            'collar',
            false,
          ),
        );
      }
      /* ================= the foot: paving, entrance hall between two legs ================= */
      for (const [r0, r1, n] of [
        [0.5, 20, 12],
        [20, 38, 24],
        [38, 60, 30],
      ])
        for (let i = 0; i < n; i++)
          R.push(
            plate('stone', 'paving', r0, r1, (i / n) * TAU, ((i + 1) / n) * TAU, 0.12, 0.9, 3, {
              fix: true,
              bot: 0,
              col: mul([0.42, 0.4, 0.37], (i % 2 ? 0.93 : 1) * (0.95 + 0.1 * hashI(i, r1, 2))),
            }),
          );
      const HA = -Math.PI / 2 - 0.62,
        HB = -Math.PI / 2 + 0.62,
        HT = 9.2,
        ha = (t) => mix(HA, HB, t);
      for (let i = 0; i < 8; i++) {
        const a0 = ha(i / 8),
          a1 = ha((i + 1) / 8);
        for (const [r0, r1] of [
          [10.5, 18.5],
          [18.5, 26.5],
          [26.5, 36.5],
        ])
          R.push(plate('stone', 'hall roof', r0, r1, a0, a1, HT, 0.6, 3, { col: [0.4, 0.41, 0.4], lamp: 1, rim: WHI }));
        for (const e of [0, 0.5])
          R.push(
            panel(
              'glass',
              'hall glass',
              drum(() => 34, 0.18),
              mix(a0, a1, e),
              mix(a0, a1, e + 0.5),
              i === 3 || i === 4 ? 3.2 : 0.12,
              HT - 0.6,
              2,
              4,
              (p, q) => ((p + q) % 5 ? [0.09, 0.13, 0.14] : [0.12, 0.16, 0.17]),
              {
                mat: () => 7,
                inn: [0.08, 0.11, 0.12],
                brk: STL,
              },
            ),
          );
        if (i % 2 === 0)
          for (const r of [17, 27]) {
            const p = pol(r, a1, 0.12);
            R.push(
              named(
                new Mesh('stone').as(15).bar(p, [p[0], HT - 0.6, p[2]], 0.8, 0.8, [0.7, 0.69, 0.66], [1, 0, 0]),
                'pillar',
                false,
              ),
            );
          }
      }
      /* its side walls */
      for (const a of [HA, HB])
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++)
            R.push(
              panel(
                'stone',
                'hall wall',
                (u, v, d) => {
                  const s = a === HA ? 1 : -1,
                    p = pol(u, a, v);
                  return [p[0] - Math.sin(a) * s * d * 0.5, v, p[2] + Math.cos(a) * s * d * 0.5];
                },
                mix(11, 34, i / 4),
                mix(11, 34, (i + 1) / 4),
                mix(0.12, HT - 0.6, j / 2),
                mix(0.12, HT - 0.6, (j + 1) / 2),
                3,
                2,
                () => mul(CON, 1.05 + 0.1 * hashI(i, j, 4)),
                {
                  ru: (u, v) => (u > 11.1 && u < 33.9 ? 0.4 * vn3(u, v * 0.7, 2, 6) : 0),
                  rv: (u, v) => (v > 1 && v < HT - 1 ? 0.35 * vn3(u * 0.5, v, 7, 6) : 0),
                  inn: [0.62, 0.6, 0.56],
                },
              ),
            );
      /* ticket desks and who queues at them, gates to the lifts, benches, a model of the tower */
      for (let i = 0; i < 5; i++) {
        const a = ha(0.2 + i * 0.15),
          p = pol(20.5, a, 0.12);
        R.push(
          thing('wood', 'counter', p[0], p[1], p[2], a, [
            [0, 0.52, 0, 0.7, 1.04, 2.6, [0.55, 0.53, 0.48]],
            [0.05, 1.07, 0, 0.9, 0.06, 2.7, [0.2, 0.12, 0.07]],
            [-0.1, 1.32, 0.6, 0.06, 0.4, 0.6, [0.03, 0.05, 0.08]],
            [-1.1, 0.46, 0.3, 0.46, 0.1, 0.46, [0.1, 0.1, 0.12]],
            [-1.32, 0.8, 0.3, 0.06, 0.6, 0.44, [0.1, 0.1, 0.12]],
          ]),
        );
        who(p[0], p[1], p[2], a, -1.08, 0.3, 0, 3);
        for (let j = 0; j < 3; j++)
          if (hashI(i, j, 6) < 0.75) who(p[0], p[1], p[2], a, 1.1 + j * 0.9, 0.2 * (j % 2), Math.PI, 1);
        const q = pol(14, ha(0.26 + i * 0.12), 0.12);
        R.push(
          thing('metal', 'gate', q[0], q[1], q[2], ha(0.26 + i * 0.12), [
            [0, 0.5, 0.35, 1.3, 1, 0.24, STL],
            [0, 1.03, 0.35, 1.36, 0.05, 0.28, [0.1, 0.35, 0.16]],
          ]),
        );
        if (i % 2) who(q[0], q[1], q[2], ha(0.26 + i * 0.12), 1.2, -0.2, Math.PI, 2, 3);
      }
      for (const [t, r] of [
        [0.15, 30],
        [0.32, 31],
        [0.68, 31],
        [0.85, 30],
      ])
        R.push(bench(...pol(r, ha(t), 0.12), ha(t), [0.4, 0.26, 0.14], 3));
      {
        const p = pol(27.5, ha(0.5), 0.12),
          m = new Mesh('wood');
        m.bx(p[0], 0.57, p[2], 1.8, 0.9, 1.8, [0.2, 0.12, 0.07]).lathe(
          p[0],
          p[2],
          [
            [0.24, 1.02],
            [0.09, 2.6],
            [0.08, 3.1],
            [0.26, 3.16],
            [0.26, 3.32],
            [0.06, 3.4],
            [0.05, 4.1],
            [0.01, 4.8],
          ],
          10,
          [0.66, 0.65, 0.62],
        );
        R.push(named(m, 'model', false));
        for (const [u, v, w] of [
          [1.7, 0.3, Math.PI],
          [-1.6, -0.5, 0],
          [0.3, 1.8, -Math.PI / 2],
        ])
          who(p[0], 0.12, p[2], ha(0.5), u, v, w, 1);
      }
      /* the square in front */
      for (let i = 0; i < 10; i++) {
        const a = 0.35 + (i / 10) * TAU,
          p = pol(45, a, 0.12);
        R.push(
          i % 2
            ? bench(...p, a, [0.36, 0.35, 0.33], 3.4, 'stone')
            : thing('stone', 'planter', ...p, a, [
                [0, 0.35, 0, 2.6, 0.7, 2.6, [0.5, 0.48, 0.44]],
                [0, 0.72, 0, 2.2, 0.1, 2.2, [0.09, 0.06, 0.04]],
                [0, 1.2, 0, 1.7, 1, 1.7, [0.07, 0.16, 0.04]],
              ]),
        );
        for (let j = 0; j < 3; j++) {
          const q = pol(38.5 + 14 * hashI(i, j, 11), a + 0.2 + 0.16 * j, 0.12);
          PP.push([q[0], q[1], q[2], hashI(i, j, 12) * TAU, j % 3 === 0 ? 1 : 2, j ? 9 : 0]);
        }
      }
      return R;
    };
    const lite = () => {
      const L = [],
        m = new Mesh(),
        ys = [0, 20, 45, 75, 115, 165, 225, 285, YP];
      for (let k = 0; k < ys.length - 1; k++)
        for (let l = 0; l < 3; l++)
          for (const [a, b, c] of [
            [0, 1, 1],
            [1, 2, 1],
            [2, 3, 1],
            [3, 6, 0],
          ]) {
            const q = (u, y) =>
              u >= (l + 1) * 6
                ? Y3(((l + 1) % 3) * 6, y)
                : u % 1 === 0 && u % 6 === 3 && c
                  ? Y3(u - 1e-6, y)
                  : Y3(u, y);
            m.quad(
              q(l * 6 + a, ys[k]),
              q(l * 6 + a, ys[k + 1]),
              q(l * 6 + b, ys[k + 1]),
              q(l * 6 + b, ys[k]),
              c ? CON : mul(CON, 0.55),
            );
          }
      m.lathe(
        0,
        0,
        [
          [6, YP],
          [4.5, YH],
          [7.7, 446],
          [7.9, 446.4],
        ],
        8,
        mul(CON, 0.95),
      );
      m.lathe(
        0,
        0,
        [
          [7.8, 446.4],
          [8.1, 450.4],
        ],
        12,
        [0.12, 0.15, 0.17],
      );
      m.lathe(
        0,
        0,
        [
          [8.2, 450.4],
          [4.5, 452.8],
          [3, 457.2],
        ],
        12,
        WHI,
      );
      const g = [0.1, 0.12, 0.13];
      m.lathe(
        0,
        0,
        [
          [9, 336],
          [13.4, 335],
          [16.6, 336.2],
          [17.7, 338.3],
          [16.8, 340.4],
          [14, 341.4],
        ],
        24,
        WHI,
      );
      m.lathe(
        0,
        0,
        [
          [14, 341.4],
          [17.4, 341.5],
          [17.4, 341.9],
        ],
        24,
        WHI,
      );
      m.lathe(
        0,
        0,
        [
          [14, 341.9],
          [14, F2 - 0.4],
          [18.6, F2 - 0.4],
          [18.7, F2 + 0.4],
        ],
        24,
        STL,
      );
      m.lathe(
        0,
        0,
        [
          [18.7, F2 + 0.4],
          [19.2, F3 - 0.4],
        ],
        24,
        g,
      );
      m.lathe(
        0,
        0,
        [
          [19.2, F3 - 0.4],
          [19.3, F3 + 0.4],
        ],
        24,
        STL,
      );
      m.lathe(
        0,
        0,
        [
          [19.3, F3 + 0.4],
          [18.6, F4 - 0.5],
        ],
        24,
        g,
      );
      m.lathe(
        0,
        0,
        [
          [18.6, F4 - 0.5],
          [18.6, F4],
          [13, F4 + 0.05],
          [13, 358.6],
          [9.6, 358.7],
          [9.6, 361.4],
          [5.6, 361.5],
        ],
        24,
        mul(WHI, 0.75),
      );
      let y0 = 457.2;
      for (const [y, r] of [
        [474, 2.5],
        [490, 2.05],
        [506, 1.65],
        [520, 1.25],
        [533, 0.85],
        [544, 0.5],
        [553.3, 0.2],
      ]) {
        m.lathe(
          0,
          0,
          [
            [r, y0],
            [r, y],
          ],
          6,
          [0.7, 0.7, 0.69],
        );
        y0 = y;
      }
      m.lathe(
        0,
        0,
        [
          [60, -0.6],
          [60, 0.12],
        ],
        32,
        [0.42, 0.4, 0.37],
      );
      L.push(m.end());
      const h = new Mesh();
      for (let i = 0; i < 6; i++) {
        const a = mix(-Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62, i / 6),
          b = mix(-Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62, (i + 1) / 6);
        h.quad(pol(36.5, a, 9.2), pol(10, a, 9.2), pol(10, b, 9.2), pol(36.5, b, 9.2), [0.4, 0.41, 0.4]).quad(
          pol(34, b, 0),
          pol(34, a, 0),
          pol(34, a, 9),
          pol(34, b, 9),
          g,
        );
      }
      L.push(h.end());
      return L;
    };
    /* at night: colours that change and climb the shaft, warm light in the pods, red lamps against collisions */
    const EC = [];
    for (let y = 12; y < 330; y += 13)
      for (let l = 0; l < 3; l++) {
        const a = Math.PI / 2 + ((l + 0.5) * TAU) / 3,
          r = AP(y) + 2.6;
        EC.push([r * Math.cos(a), y, r * Math.sin(a), 1, 1, 1, 2, 11, y / 330 + l * 0.02]);
      }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      EC.push([18.2 * Math.cos(a), 338.4, 18.2 * Math.sin(a), 1, 1, 1, 1.8, 11, 0.4 + i / 24]);
      if (i % 3 === 0) EC.push([19.6 * Math.cos(a), 350.6, 19.6 * Math.sin(a), 1, 0.72, 0.42, 1.6]);
      if (i % 4 === 0)
        EC.push(
          [19 * Math.cos(a), 356, 19 * Math.sin(a), 1, 0.05, 0.03, 2, 1, i / 12],
          [8.4 * Math.cos(a), 453, 8.4 * Math.sin(a), 1, 0.05, 0.03, 2, 1, 0.5],
        );
    }
    for (const y of [474, 506, 533]) for (const s of [-1, 1]) EC.push([s * 2.8, y, 0, 1, 0.05, 0.03, 1.6, 1, 0.25]);
    for (let y = 462; y < 545; y += 10) EC.push([0, y, 2.9, 1, 1, 1, 1.6, 11, y / 330]);
    EC.push([0, 554, 0, 1, 0.05, 0.03, 3, 1, 0], [0, 552, 0, 1, 1, 1, 3, 2, 0.3]);
    for (let i = 0; i < 10; i++) EC.push([52 * Math.cos(i * 0.628), 5, 52 * Math.sin(i * 0.628), 1, 0.8, 0.55, 2]);
    Lm.K.cntower = {
      w: 120,
      d: 120,
      h: 554,
      base: 'ground',
      foot: 4 /* height of the ground it stands on */,
      clear: 64 /* circle to be kept free */,
      flood: false,
      emit: EC,
      build() {
        const tr = [];
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * TAU + 0.1;
          if (Math.abs(((a + Math.PI / 2 + Math.PI) % TAU) - Math.PI) < 0.5) continue;
          tr.push([55.5 * Math.cos(a), 55.5 * Math.sin(a), 7 + 3 * hashI(i, 4, 4), 2.8]);
        }
        return { pieces: make(), far: join(lite()), trees: tr };
      },
    };
  }
  /*</cn>*/
  /* visitors who stand about, look out, walk: from x, z to x, z on the floor at y, so many of them, what they do, which way they look
     (9: any way, groups of two or three face each other). guests.js leaves out whoever finds no floor under him or something in his way */
  const HP = Math.PI / 2,
    MORE = {
      castle: [23.27, 30.27, 36.67, 42.57, 15.17].flatMap((y, i) => [
        [-7 + i, -5 + i, 7 - i, -5 + i, y, 4, 1, 9],
        [-8 + i, 3, 8 - i, 3, y, i < 3 ? 5 : 3, 4, 9],
        [-6, 6 - i, 6, 6 - i, y, 2, 2, 0],
      ]),
      liberty: [
        [-17, -16.8, 17, -16.8, 10.45, 9, 1, -HP],
        [-17, 16.8, 17, 16.8, 10.45, 8, 1, HP],
        [-16.8, -14, -16.8, 14, 10.45, 7, 1, Math.PI],
        [16.8, -14, 16.8, 14, 10.45, 7, 1, 0],
        [-14, -15.6, 14, -15.6, 10.45, 4, 2, 0],
        [-3, -2, 3, 2, 28.75, 3, 4, 9],
        [-3, 2, 3, -2, 35.75, 3, 4, 9],
        [-3, 2, 3, -2, 15.35, 3, 4, 9],
        [-1.6, -3.4, 1.2, -3.2, 73.95, 3, 1, -HP],
      ],
      opera: [
        [-44, 27, 26, 31, 8.25, 18, 4, 9],
        [-50, -8, -48, 22, 8.25, 8, 1, 9],
        [-30, -26, 20, -26, 8.25, 9, 1, -HP],
        [-35, 33, 20, 34, 8.25, 6, 2, 0],
        [-12, -12, -8, 12, 8.25, 6, 4, 9],
      ],
      clock: [14.15, 22.65, 30.85, 39.05, 48.45, 61.15].flatMap((y, i) => [
        [-3.4, -3.2, 3.4, -3.2, y, 2, 1, -HP],
        [-3.2, 3.2, 3, 3.4, y, 2, 4, 9],
      ]),
      arch: [
        [-20, -9.3, 20, -9.3, 48.55, 13, 1, -HP],
        [-20, 9.3, 20, 9.3, 48.55, 13, 1, HP],
        [-20.5, -6, -20.5, 6, 48.55, 4, 1, Math.PI],
        [20.5, -6, 20.5, 6, 48.55, 4, 1, 0],
        [-15, -2, 15, 3, 48.55, 11, 4, 9],
        [-14, 5, 14, 5, 48.55, 4, 2, 0],
      ],
      tiananmen: [
        [-44, -16.4, 44, -16.4, 13.25, 26, 1, -HP],
        [-54, -14, -32, -14, 13.25, 9, 1, -HP],
        [32, -14, 54, -14, 13.25, 9, 1, -HP],
        [-50, -4, -38, 8, 13.25, 6, 4, 9],
        [38, -4, 50, 8, 13.25, 6, 4, 9],
        [-20, 0, 20, 0, 14.85, 9, 2, 0],
        [-18, 2.6, 18, 2.6, 14.75, 8, 4, 9],
        [-20, -24, 20, -24, 1.25, 12, 1, HP],
      ],
      towerbridge: [
        ...[-41, 41].flatMap((x) => [
          [x - 5, 4, x + 5, 5, 22.25, 4, 4, 9],
          [x - 5, -5, x + 5, -5, 32.25, 4, 4, 9],
          [x - 5, 4, x + 5, 5, 41.25, 4, 1, 9],
          [x - 5, -6, x + 5, -3, 0.65, 3, 1, 9],
          [x - 5, 3, x + 5, 5, 0.65, 2, 2, 0],
        ]),
        [-30, -5.8, 30, -5.8, 41.85, 13, 1, -HP],
        [-30, 6.2, 30, 6.2, 41.85, 13, 1, HP],
        [-28, -6.4, 28, -6.4, 41.85, 5, 2, 0],
        [-112, -7.2, -56, -7.2, 9.1, 9, 2, 0],
        [56, 7.2, 112, 7.2, 9.1, 9, 2, 0],
        [-26, 7, 26, 7, 9.1, 5, 1, HP],
      ],
      pearl: [],
    };
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU,
      r = 32.4 + (i % 3) * 0.4;
    MORE.pearl.push([
      r * Math.cos(a),
      r * Math.sin(a),
      r * Math.cos(a),
      r * Math.sin(a),
      98.65,
      1,
      i % 4 === 3 ? 2 : 1,
      i % 4 === 3 ? a + HP : a,
    ]);
  }
  for (const k in Lm.K) {
    const f = Lm.K[k].build;
    Lm.K[k].build = (...a) => {
      const r = peopled(k, () => f(...a));
      (MORE[k] || []).forEach(([x0, z0, x1, z1, y, n, d, a], q) => {
        for (let i = 0; i < n; i++) {
          const h = (e) => hashI(q * 31 + i, e, 77),
            /* those who talk stand in twos and threes */
            g = d === 4 ? (i / 3) | 0 : i,
            u = clamp((g + 0.2 + 0.6 * hashI(q * 31 + g, 1, 77)) / (d === 4 ? Math.ceil(n / 3) : n), 0, 1),
            t = d === 4 ? ((i % 3) / 3) * TAU + 6 * hashI(g, q, 5) : 0,
            c = d === 4 ? 0.62 : 0;
          Lm.K[k].people.push([
            mix(x0, x1, u) + Math.cos(t) * c,
            y,
            mix(z0, z1, u) + Math.sin(t) * c + (d === 4 ? 0 : (h(2) - 0.5) * 0.5),
            d === 4 ? t + Math.PI : a === 9 ? h(3) * TAU : a + (h(3) - 0.5) * (d === 2 ? 0 : 0.9),
            d,
            d === 2 ? 5 : 0,
          ]);
        }
      });
      return r;
    };
  }
}
