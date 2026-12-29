/* The other aircraft: airliners, a business jet, a turboprop, helicopters. Every type is described by a few profiles; from these come
   the model for far away, the one for near by (both instanced, painted in the shader: windows, doors, livery, panel lines)
   and, once one is about to be hit, some hundred pieces for break.js: curved skin with frames, floors, seats, spars, engines. */
const Ft = { L: [], H: [], T: [], n: 0 };
{
  const PI = Math.PI,
    rn = () => Math.random() - 0.5;
  /* ================= curves ================= */
  /* smooth through the points, never beyond them */
  const curve = (X, Y) => {
    const n = X.length,
      d = [],
      m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++)
      if (d[i - 1] * d[i] > 0) {
        const a = X[i] - X[i - 1],
          b = X[i + 1] - X[i];
        m[i] = (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
      }
    return (x) => {
      if (x <= X[0]) return Y[0];
      if (x >= X[n - 1]) return Y[n - 1];
      let i = 0;
      while (x > X[i + 1]) i++;
      const h = X[i + 1] - X[i],
        t = (x - X[i]) / h,
        u = t * t,
        v = u * t;
      return (2 * v - 3 * u + 1) * Y[i] + (v - 2 * u + t) * h * m[i] + (3 * u - 2 * v) * Y[i + 1] + (v - u) * h * m[i + 1];
    };
  };
  /* ================= a growing list of triangles ================= */
  let X = 0,
    Y = 0,
    Z = 0,
    cr = 1,
    cg = 1,
    cb = 1;
  class Mesh {
    constructor(cap = 4096) {
      this.n = 0;
      this.cap = cap;
      this.P = new Float32Array(cap * 3);
      this.N = new Float32Array(cap * 3);
      this.C = new Float32Array(cap * 3);
      this.D = new Float32Array(cap * 3) /* how far it moves with flaps or gear */;
      this.X = new Uint16Array(cap);
      this.K = new Uint8Array(cap);
      this.x = 0;
      this.k = 9;
      this.mv = null;
    }
    grow() {
      const c = (this.cap *= 2);
      for (const k of ['P', 'N', 'C', 'D']) {
        const a = new Float32Array(c * 3);
        a.set(this[k]);
        this[k] = a;
      }
      const x = new Uint16Array(c),
        k = new Uint8Array(c);
      x.set(this.X);
      k.set(this.K);
      this.X = x;
      this.K = k;
    }
    v(x, y, z, a, b, c, r = cr, g = cg, w = cb) {
      if (this.n === this.cap) this.grow();
      const i = this.n++,
        o = i * 3;
      this.P[o] = x;
      this.P[o + 1] = y;
      this.P[o + 2] = z;
      this.N[o] = a;
      this.N[o + 1] = b;
      this.N[o + 2] = c;
      this.C[o] = r;
      this.C[o + 1] = g;
      this.C[o + 2] = w;
      if (this.mv) {
        this.mv(x, y, z);
        this.D[o] = X;
        this.D[o + 1] = Y;
        this.D[o + 2] = Z;
      }
      this.X[i] = this.x;
      this.K[i] = this.k;
    }
    /* corners from..to of another list */
    copy(m, a, b) {
      while (this.n + b - a > this.cap) this.grow();
      this.P.set(m.P.subarray(a * 3, b * 3), this.n * 3);
      this.N.set(m.N.subarray(a * 3, b * 3), this.n * 3);
      this.C.set(m.C.subarray(a * 3, b * 3), this.n * 3);
      this.X.fill(this.x, this.n, this.n + b - a);
      this.K.fill(this.k, this.n, this.n + b - a);
      this.n += b - a;
    }
    tri(a, b, c) {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2];
      let x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= l;
      y /= l;
      z /= l;
      this.v(a[0], a[1], a[2], x, y, z);
      this.v(b[0], b[1], b[2], x, y, z);
      this.v(c[0], c[1], c[2], x, y, z);
    }
    quad(a, b, c, d) {
      this.tri(a, b, c);
      this.tri(a, c, d);
    }
    /* f(u, v) puts a point into X, Y, Z. Its outside is du x dv; flip turns it over. par: colour carries the place on the surface */
    grid(f, U, V, o = {}) {
      const W = V + 1,
        n = (U + 1) * W,
        p = new Float64Array(n * 3),
        c = o.c ? new Float32Array(n * 3) : null,
        us = o.us,
        vs = o.vs;
      for (let i = 0; i <= U; i++)
        for (let j = 0; j <= V; j++) {
          const q = (i * W + j) * 3;
          f(us ? us[i] : i / U, vs ? vs[j] : j / V);
          p[q] = X;
          p[q + 1] = Y;
          p[q + 2] = Z;
          if (c) {
            o.c(us ? us[i] : i / U, vs ? vs[j] : j / V);
            c[q] = cr;
            c[q + 1] = cg;
            c[q + 2] = cb;
          }
        }
      const N = new Float64Array(n * 3),
        sg = o.flip ? -1 : 1;
      for (let i = 0; i <= U; i++)
        for (let j = 0; j <= V; j++) {
          const q = (i * W + j) * 3;
          let a = Math.max(0, i - 1),
            b = Math.min(U, i + 1),
            e = j - 1,
            g = j + 1;
          if (o.wrap) {
            if (e < 0) e = V - 1;
            if (g > V) g = 1;
          } else {
            e = Math.max(0, e);
            g = Math.min(V, g);
          }
          let x = 0,
            y = 0,
            z = 0,
            l = 0;
          for (let t = 0; t < 2 && l < 1e-12; t++) {
            if (t) {
              /* a pole: look from the next ring */
              const k = i === 0 ? 1 : i === U ? U - 1 : i;
              a = Math.max(0, k - 1);
              b = Math.min(U, k + 1);
            }
            const k = t ? (i === 0 ? 1 : i === U ? U - 1 : i) : i,
              A = (a * W + j) * 3,
              B = (b * W + j) * 3,
              E = (k * W + e) * 3,
              G2 = (k * W + g) * 3,
              ux = p[B] - p[A],
              uy = p[B + 1] - p[A + 1],
              uz = p[B + 2] - p[A + 2],
              vx = p[G2] - p[E],
              vy = p[G2 + 1] - p[E + 1],
              vz = p[G2 + 2] - p[E + 2];
            x = uy * vz - uz * vy;
            y = uz * vx - ux * vz;
            z = ux * vy - uy * vx;
            l = x * x + y * y + z * z;
          }
          l = sg / (Math.sqrt(l) || 1);
          N[q] = x * l;
          N[q + 1] = y * l;
          N[q + 2] = z * l;
        }
      const put = (q) => (c ? this.v(p[q], p[q + 1], p[q + 2], N[q], N[q + 1], N[q + 2], c[q], c[q + 1], c[q + 2]) : this.v(p[q], p[q + 1], p[q + 2], N[q], N[q + 1], N[q + 2]));
      for (let i = 0; i < U; i++)
        for (let j = 0; j < V; j++) {
          const a = (i * W + j) * 3,
            b = a + W * 3,
            d = a + 3,
            e = b + 3;
          if (o.skip && o.skip(i, j)) continue;
          if (o.flip) {
            put(a);
            put(e);
            put(b);
            put(a);
            put(d);
            put(e);
          } else {
            put(a);
            put(b);
            put(e);
            put(a);
            put(e);
            put(d);
          }
        }
      return this;
    }
    /* turned about an axis along z through x, y: L = [z, r, z, r ...] from front to back seen from outside */
    rev(x, y, L, V = 16, o = {}) {
      const U = L.length / 2 - 1;
      return this.grid(
        (u, v) => {
          const i = Math.round(u * U),
            a = v * TAU;
          X = x + Math.sin(a) * L[i * 2 + 1];
          Y = y + Math.cos(a) * L[i * 2 + 1];
          Z = L[i * 2] + (o.dz ? o.dz(i, v) : 0);
        },
        U,
        V,
        { wrap: true, c: o.par ? (u, v) => ((cr = u), (cg = v), (cb = 0)) : null, ...o },
      );
    }
    disc(x, y, z, r, V, back) {
      for (let j = 0; j < V; j++) {
        const a = (j / V) * TAU,
          b = ((j + 1) / V) * TAU,
          p = [x + Math.sin(a) * r, y + Math.cos(a) * r, z],
          q = [x + Math.sin(b) * r, y + Math.cos(b) * r, z];
        back ? this.tri([x, y, z], q, p) : this.tri([x, y, z], p, q);
      }
      return this;
    }
    /* a round bar from p to q, closed */
    bar(p, q, r0, r1 = r0, V = 8, cap = true) {
      let ax = q[0] - p[0],
        ay = q[1] - p[1],
        az = q[2] - p[2];
      const l = Math.hypot(ax, ay, az) || 1;
      ax /= l;
      ay /= l;
      az /= l;
      /* two directions across it */
      let sx = Math.abs(ay) > 0.9 ? 1 : 0,
        sy = Math.abs(ay) > 0.9 ? 0 : 1,
        sz = 0;
      const d = sx * ax + sy * ay;
      sx -= ax * d;
      sy -= ay * d;
      sz -= az * d;
      const m = Math.hypot(sx, sy, sz);
      sx /= m;
      sy /= m;
      sz /= m;
      const tx = ay * sz - az * sy,
        ty = az * sx - ax * sz,
        tz = ax * sy - ay * sx,
        at = (a, r, o) => [o[0] + (sx * Math.cos(a) + tx * Math.sin(a)) * r, o[1] + (sy * Math.cos(a) + ty * Math.sin(a)) * r, o[2] + (sz * Math.cos(a) + tz * Math.sin(a)) * r],
        nm = (a) => [sx * Math.cos(a) + tx * Math.sin(a), sy * Math.cos(a) + ty * Math.sin(a), sz * Math.cos(a) + tz * Math.sin(a)];
      for (let j = 0; j < V; j++) {
        const a = (j / V) * TAU,
          b = ((j + 1) / V) * TAU,
          A = at(a, r0, p),
          B = at(b, r0, p),
          C = at(a, r1, q),
          D = at(b, r1, q),
          n = nm(a),
          o = nm(b);
        this.v(...A, ...n);
        this.v(...B, ...o);
        this.v(...D, ...o);
        this.v(...A, ...n);
        this.v(...D, ...o);
        this.v(...C, ...n);
        if (cap) {
          this.tri(p, B, A);
          this.tri(q, C, D);
        }
      }
      return this;
    }
    box(x, y, z, w, h, d, tp = 1, bv = 0) {
      const c = [];
      for (const k of [-1, 1]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.push([x + ((i * w) / 2) * (j > 0 ? tp : 1), y + (j * h) / 2, z + (k * d) / 2 + (j > 0 ? bv : 0)]);
      this.quad(c[3], c[2], c[1], c[0]);
      this.quad(c[4], c[5], c[6], c[7]);
      this.quad(c[0], c[1], c[5], c[4]);
      this.quad(c[2], c[3], c[7], c[6]);
      this.quad(c[1], c[2], c[6], c[5]);
      this.quad(c[3], c[0], c[4], c[7]);
      return this;
    }
    col(r, g = r, b = r) {
      /* painted parts keep the root of the colour, like the pieces do */
      cr = Math.sqrt(r);
      cg = Math.sqrt(g);
      cb = Math.sqrt(b);
      return this;
    }
    geo() {
      const n = this.n,
        nk = new Int8Array(n * 4),
        cl = new Uint8Array(n * 4),
        ix = new Uint16Array(n * 2),
        g = new THREE.InstancedBufferGeometry();
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) {
          nk[i * 4 + k] = this.N[i * 3 + k] * 127;
          cl[i * 4 + k] = clamp(this.C[i * 3 + k], 0, 1) * 255;
        }
        nk[i * 4 + 3] = this.K[i];
        cl[i * 4 + 3] = 255;
        ix[i * 2 + 1] = this.X[i];
      }
      g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
      g.setAttribute('aN', new THREE.BufferAttribute(nk, 4, true));
      g.setAttribute('aC', new THREE.BufferAttribute(cl, 4, true));
      g.setAttribute('aI', new THREE.BufferAttribute(ix, 2));
      g.setAttribute('aM', new THREE.BufferAttribute(this.D.slice(0, n * 3), 3));
      return g;
    }
  }
  Ft.Mesh = Mesh;
  /* what a corner belongs to: the paint asks for it. Plus 32 x how it moves: 1 flaps, 2 gear, 3 turns with the fan */
  const HULL = 0,
    WING = 1,
    FIN = 2,
    STAB = 3,
    COWL = 4,
    LIP = 5,
    FAN = 6,
    DARK = 7,
    HOT = 8,
    TYRE = 9,
    LEG = 10,
    TIP = 11,
    LAMP = 12,
    BLADE = 13,
    PYL = 15,
    SPIN = 16,
    LINER = 17,
    FAIR = 18,
    PLAIN = 19;
  /* ================= the types ================= */
  /* D: height of the hull; profiles from the nose in D, top, bottom and half width in D. wing, stab, fin: [x, y, z of the front edge, chord,
     thickness, how far it is tilted up, twist]; eng: [x, y, z of the lip, length, largest radius, fan radius] */
  const NOSE = [0, 0.004, 0.015, 0.05, 0.11, 0.2, 0.32, 0.46, 0.62, 0.8, 1.0, 1.3, 1.65],
    N_T = [-0.12, -0.083, -0.05, 0.004, 0.06, 0.118, 0.186, 0.274, 0.367, 0.432, 0.468, 0.493, 0.5],
    N_B = [-0.12, -0.157, -0.188, -0.237, -0.286, -0.334, -0.378, -0.415, -0.446, -0.47, -0.486, -0.497, -0.5],
    N_W = [0, 0.04, 0.076, 0.136, 0.196, 0.258, 0.315, 0.365, 0.408, 0.443, 0.471, 0.493, 0.5],
    /* the tail, measured forward from its end */
    TAIL = [0, 0.05, 0.4, 0.9, 1.5, 2.1, 2.7, 3.3],
    T_T = [0.3, 0.318, 0.366, 0.417, 0.458, 0.484, 0.496, 0.5],
    T_B = [0.17, 0.152, 0.065, -0.08, -0.255, -0.395, -0.475, -0.5],
    T_W = [0.06, 0.08, 0.152, 0.25, 0.355, 0.436, 0.485, 0.5];
  const TY = [
    {
      k: 'wide',
      L: 66.8,
      D: 6.08,
      W: 5.96,
      mass: 215e3,
      gy: -5.55 /* ground under it with the gear down */,
      wing: [
        [1.2, -1.75, -13.2, 14.2, 0.14, 0, 3.5],
        [3.0, -1.5, -11.7, 12.6, 0.138, 0, 3],
        [10.4, -0.45, -6.5, 7.9, 0.112, 0, 1.4],
        [19.5, 0.9, -0.1, 5.4, 0.1, 0, 0.2],
        [28.2, 2.35, 6.0, 3.0, 0.095, 0, -1.2],
        [30.6, 2.95, 8.1, 2.0, 0.09, 0, -1.8],
        [32.0, 3.45, 10.0, 1.1, 0.09, 0, -2],
        [32.7, 3.78, 11.5, 0.35, 0.09, 0, -2],
      ],
      stab: [
        [0.4, 0.95, 23.7, 6.9, 0.11, 0, 0],
        [1.6, 1.08, 24.6, 6.2, 0.105, 0, 0],
        [9.0, 1.95, 30.1, 2.4, 0.09, 0, 0],
        [9.6, 2.04, 30.9, 1.6, 0.08, 0, 0],
      ],
      fin: [
        [0, 2.3, 16.4, 11.8, 0.06, 90, 0],
        [0, 3.3, 19.3, 9.4, 0.085, 90, 0],
        [0, 4.3, 20.4, 8.5, 0.1, 90, 0],
        [0, 10.9, 26.7, 3.7, 0.09, 90, 0],
        [0, 11.5, 27.5, 2.8, 0.08, 90, 0],
      ],
      eng: [
        [-10.3, -2.95, -11.3, 5.6, 1.93, 1.53],
        [10.3, -2.95, -11.3, 5.6, 1.93, 1.53],
      ],
      chev: 1,
      belly: [-15.5, 7.5, 0.5],
      gear: [
        { x: 0, z: -27.9, r: 0.52, w: 0.36, n: 1, tr: 0.42, y0: -2.3 },
        { x: -5.3, z: 1.9, r: 0.7, w: 0.5, n: 2, tr: 0.7, y0: -1.6, bs: 0.95 },
        { x: 5.3, z: 1.9, r: 0.7, w: 0.5, n: 2, tr: 0.7, y0: -1.6, bs: 0.95 },
      ],
      door: [5.7, 17.2, 44.6, 56.3],
      win: [7.2, 57, 0.62, 0.533, 0.13, 0.19, 0.1],
      ck: [3.75, 0.62, 1.66, 1],
      sat: 0.42,
      cap: 9,
    },
    {
      k: 'narrow',
      L: 37.6,
      D: 4.14,
      W: 3.95,
      mass: 68e3,
      gy: -3.62,
      wing: [
        [0.8, -1.2, -7.6, 7.6, 0.145, 0, 3],
        [1.98, -1.08, -6.8, 6.6, 0.14, 0, 2.6],
        [6.4, -0.62, -4.5, 3.95, 0.115, 0, 1],
        [11, -0.05, -2.1, 2.85, 0.108, 0, 0],
        [16.0, 0.62, 0.55, 1.75, 0.1, 0, -1],
        [16.7, 0.8, 1.0, 1.62, 0.095, 22, -1],
        [17.15, 1.12, 1.5, 1.45, 0.09, 50, -1],
        [17.42, 1.65, 2.05, 1.24, 0.088, 72, -1],
        [17.62, 2.5, 2.75, 0.86, 0.085, 80, -1],
        [17.76, 3.15, 3.4, 0.4, 0.08, 82, -1],
      ],
      stab: [
        [0.25, 0.72, 12.9, 4.3, 0.11, 0, 0],
        [1.0, 0.8, 13.3, 3.9, 0.105, 0, 0],
        [5.9, 1.32, 16.1, 1.5, 0.09, 0, 0],
        [6.22, 1.36, 16.45, 1.05, 0.08, 0, 0],
      ],
      fin: [
        [0, 1.6, 8.4, 7.4, 0.06, 90, 0],
        [0, 2.2, 10.0, 6.0, 0.09, 90, 0],
        [0, 2.7, 10.5, 5.5, 0.1, 90, 0],
        [0, 7.7, 14.4, 2.35, 0.09, 90, 0],
        [0, 8.1, 14.8, 1.8, 0.08, 90, 0],
      ],
      eng: [
        [-5.75, -2.0, -8.0, 3.9, 1.24, 1.0],
        [5.75, -2.0, -8.0, 3.9, 1.24, 1.0],
      ],
      belly: [-9.6, 4.6, 0.34],
      gear: [
        { x: 0, z: -13.6, r: 0.38, w: 0.24, n: 1, tr: 0.26, y0: -1.5 },
        { x: -3.8, z: 0.95, r: 0.58, w: 0.42, n: 1, tr: 0.46, y0: -1.0 },
        { x: 3.8, z: 0.95, r: 0.58, w: 0.42, n: 1, tr: 0.46, y0: -1.0 },
      ],
      door: [4.9, 14.7, 15.6, 32],
      win: [6.4, 31.1, 0.42, 0.533, 0.115, 0.17, 0.09],
      ck: [2.55, 0.52, 1.26, 0],
      sat: 0.3,
      cap: 7,
    },
    {
      k: 'jumbo',
      L: 70.6,
      D: 6.5,
      W: 6.5,
      mass: 285e3,
      gy: -5.95,
      hump: [2.28, 2.42, 1.6, 21, 37] /* middle and radius of the upper deck, from, full to, gone at (metres from the nose) */,
      wing: [
        [1.4, -2.2, -17.6, 17.6, 0.135, 0, 3],
        [3.25, -1.95, -15.9, 15.4, 0.13, 0, 2.6],
        [12.6, -0.7, -7.6, 9.2, 0.105, 0, 1.2],
        [21, 0.45, -0.2, 6.4, 0.095, 0, 0.2],
        [30, 1.75, 7.8, 4.1, 0.09, 0, -1.2],
        [32.4, 2.25, 10.2, 2.9, 0.09, 0, -1.6],
        [33.9, 2.65, 12.2, 1.7, 0.085, 0, -2],
        [34.6, 2.9, 13.7, 0.5, 0.08, 0, -2],
      ],
      stab: [
        [0.5, 0.85, 23.4, 9.2, 0.1, 0, 0],
        [2.0, 1.02, 24.7, 8.1, 0.1, 0, 0],
        [10.6, 2.05, 32.0, 2.9, 0.09, 0, 0],
        [11.2, 2.13, 32.7, 2.0, 0.08, 0, 0],
      ],
      fin: [
        [0, 2.5, 15.2, 15, 0.06, 90, 0],
        [0, 3.6, 18.6, 12, 0.085, 90, 0],
        [0, 4.7, 19.9, 11, 0.095, 90, 0],
        [0, 12.9, 28.2, 4.3, 0.085, 90, 0],
        [0, 13.5, 28.9, 3.5, 0.08, 90, 0],
      ],
      eng: [
        [-20.9, -2.35, -5.6, 4.8, 1.5, 1.2],
        [-11.8, -3.45, -13.2, 4.8, 1.5, 1.2],
        [11.8, -3.45, -13.2, 4.8, 1.5, 1.2],
        [20.9, -2.35, -5.6, 4.8, 1.5, 1.2],
      ],
      chev: 1,
      belly: [-19, 9, 0.4],
      gear: [
        { x: 0, z: -27.5, r: 0.62, w: 0.42, n: 1, tr: 0.46, y0: -2.4 },
        { x: -5.5, z: -1.2, r: 0.62, w: 0.46, n: 2, tr: 0.56, y0: -1.9, bs: 0.74 },
        { x: 5.5, z: -1.2, r: 0.62, w: 0.46, n: 2, tr: 0.56, y0: -1.9, bs: 0.74 },
        { x: -1.95, z: 2.1, r: 0.62, w: 0.46, n: 2, tr: 0.56, y0: -2.6, bs: 0.74 },
        { x: 1.95, z: 2.1, r: 0.62, w: 0.46, n: 2, tr: 0.56, y0: -2.6, bs: 0.74 },
      ],
      door: [9.6, 19.4, 40.5, 53.5],
      win: [5.6, 56, 0.5, 0.508, 0.13, 0.19, 0.1],
      win2: [9.4, 27.4, 2.72],
      ck: [6.1, 2.72, 3.95, 0],
      cap: 9,
    },
    {
      k: 'biz',
      L: 30.4,
      D: 2.72,
      W: 2.6,
      mass: 38e3,
      gy: -2.32,
      nose: 1.12,
      wing: [
        [0.5, -0.98, -4.0, 6.6, 0.12, 0, 2],
        [1.25, -0.92, -3.2, 5.7, 0.115, 0, 2],
        [5.6, -0.52, -0.3, 3.5, 0.1, 0, 0.6],
        [13.6, 0.22, 5.0, 1.75, 0.09, 0, -1],
        [14.1, 0.34, 5.35, 1.6, 0.085, 26, -1],
        [14.4, 0.56, 5.72, 1.42, 0.08, 56, -1],
        [14.62, 1.1, 6.3, 1.1, 0.08, 74, -1],
        [14.86, 1.85, 7.1, 0.62, 0.08, 76, -1],
      ],
      stab: [
        [0.05, 5.82, 12.2, 3.0, 0.09, 0, 0],
        [0.5, 5.82, 12.5, 2.75, 0.09, 0, 0],
        [4.7, 5.72, 15.1, 1.25, 0.08, 0, 0],
        [4.95, 5.71, 15.35, 0.85, 0.08, 0, 0],
      ],
      fin: [
        [0, 0.9, 6.8, 7.2, 0.06, 90, 0],
        [0, 1.5, 9.2, 5.1, 0.09, 90, 0],
        [0, 2.0, 9.7, 4.8, 0.1, 90, 0],
        [0, 5.5, 12.4, 3.2, 0.095, 90, 0],
        [0, 5.85, 12.6, 3.1, 0.09, 90, 0],
      ],
      eng: [
        [-2.22, 0.72, 5.9, 4.4, 0.9, 0.68],
        [2.22, 0.72, 5.9, 4.4, 0.9, 0.68],
      ],
      rear: 1,
      belly: [-5, 3.6, 0.2],
      gear: [
        { x: 0, z: -11.4, r: 0.27, w: 0.17, n: 1, tr: 0.18, y0: -0.9 },
        { x: -2.15, z: 1.7, r: 0.42, w: 0.27, n: 1, tr: 0.3, y0: -0.7 },
        { x: 2.15, z: 1.7, r: 0.42, w: 0.27, n: 1, tr: 0.3, y0: -0.7 },
      ],
      door: [4.7, 0, 0, 0],
      win: [6.1, 18.6, 0.3, 1.5, 0.3, 0.2, 0.2],
      ck: [2.35, 0.22, 0.92, 0],
      cap: 6,
    },
    {
      k: 'prop',
      L: 27.2,
      D: 2.9,
      W: 2.87,
      mass: 21e3,
      gy: -2.42,
      nose: 1.25,
      wing: [
        [0.2, 1.5, -2.35, 2.62, 0.17, 0, 2],
        [1.4, 1.5, -2.35, 2.62, 0.17, 0, 2],
        [4.9, 1.52, -2.35, 2.62, 0.165, 0, 2],
        [12.9, 1.86, -1.78, 1.62, 0.13, 0, 0],
        [13.45, 1.89, -1.6, 1.15, 0.12, 0, 0],
      ],
      stab: [
        [0.05, 5.3, 10.9, 2.0, 0.1, 0, 0],
        [0.4, 5.3, 10.95, 1.95, 0.1, 0, 0],
        [3.4, 5.32, 11.5, 1.1, 0.09, 0, 0],
        [3.65, 5.32, 11.62, 0.8, 0.08, 0, 0],
      ],
      fin: [
        [0, 0.9, 4.2, 9.0, 0.05, 90, 0],
        [0, 1.6, 7.0, 6.2, 0.07, 90, 0],
        [0, 2.4, 8.4, 4.75, 0.1, 90, 0],
        [0, 5.0, 10.4, 2.75, 0.1, 90, 0],
        [0, 5.4, 10.8, 2.3, 0.09, 90, 0],
      ],
      eng: [
        [-4.05, 1.28, -5.6, 6.2, 0.62, 0.36],
        [4.05, 1.28, -5.6, 6.2, 0.62, 0.36],
      ],
      props: 1.97,
      pods: [1.62, -1.02, -0.2, 2.6, 0.44],
      gear: [
        { x: 0, z: -10.2, r: 0.23, w: 0.16, n: 1, tr: 0.2, y0: -1.1 },
        { x: -2.05, z: 0.35, r: 0.43, w: 0.3, n: 1, tr: 0.22, y0: -1.0 },
        { x: 2.05, z: 0.35, r: 0.43, w: 0.3, n: 1, tr: 0.22, y0: -1.0 },
      ],
      door: [3.6, 21.6, 0, 0],
      win: [5.2, 21, 0.38, 0.79, 0.14, 0.19, 0.12],
      ck: [2.1, 0.32, 1.02, 0],
      cap: 6,
    },
    /* two full decks, the biggest thing in the sky */
    {
      k: 'mega',
      sh: 2,
      L: 72.7,
      D: 8.4,
      W: 7.14,
      mass: 460e3,
      gy: -6.95,
      wing: [
        [1.7, -2.7, -18.4, 20, 0.14, 0, 3],
        [3.55, -2.35, -16.6, 17.8, 0.135, 0, 2.6],
        [13.5, -0.7, -7.6, 10.6, 0.11, 0, 1.2],
        [24.5, 1.1, 0.7, 7, 0.098, 0, 0],
        [36.4, 3.05, 9.9, 3.7, 0.09, 0, -1.4],
        [38.5, 3.5, 11.8, 2.6, 0.09, 0, -1.7],
        [39.5, 3.85, 13.2, 1.5, 0.085, 0, -2],
        [39.95, 4.1, 14.4, 0.5, 0.08, 0, -2],
      ],
      stab: [
        [0.5, 1.2, 22.6, 11, 0.1, 0, 0],
        [2.2, 1.42, 24.2, 9.8, 0.1, 0, 0],
        [14.2, 2.95, 33.2, 3.5, 0.09, 0, 0],
        [15.1, 3.08, 34.2, 2.3, 0.08, 0, 0],
      ],
      fin: [
        [0, 3.2, 13.2, 17.6, 0.06, 90, 0],
        [0, 4.5, 17.4, 13.8, 0.085, 90, 0],
        [0, 5.8, 19, 12.6, 0.095, 90, 0],
        [0, 15.4, 27.8, 5.3, 0.085, 90, 0],
        [0, 16.1, 28.6, 4.2, 0.08, 90, 0],
      ],
      eng: [
        [-25.7, -1.75, -3.6, 5.6, 1.8, 1.45],
        [-14.9, -3.45, -12.2, 5.6, 1.8, 1.45],
        [14.9, -3.45, -12.2, 5.6, 1.8, 1.45],
        [25.7, -1.75, -3.6, 5.6, 1.8, 1.45],
      ],
      belly: [-19.5, 10, 0.5],
      gear: [
        { x: 0, z: -28.6, r: 0.62, w: 0.44, n: 1, tr: 0.5, y0: -3 },
        { x: -6.2, z: -0.6, r: 0.7, w: 0.5, n: 2, tr: 0.62, y0: -2.2, bs: 0.85 },
        { x: 6.2, z: -0.6, r: 0.7, w: 0.5, n: 2, tr: 0.62, y0: -2.2, bs: 0.85 },
        { x: -2.6, z: 2.9, r: 0.7, w: 0.5, n: 3, tr: 0.62, y0: -3.2, bs: 1.7 },
        { x: 2.6, z: 2.9, r: 0.7, w: 0.5, n: 3, tr: 0.62, y0: -3.2, bs: 1.7 },
      ],
      door: [7.4, 20.5, 43.5, 56],
      win: [8.6, 59, -0.32, 0.533, 0.13, 0.19, 0.1],
      win2: [9.4, 55, 2.32],
      ck: [5.1, 0.5, 1.7, 0],
      cap: 9,
    },
    /* long and thin, four small engines */
    {
      k: 'quad',
      sh: 0,
      L: 75.3,
      D: 5.64,
      W: 5.64,
      mass: 255e3,
      gy: -5.35,
      wing: [
        [1.2, -1.7, -14.6, 14.6, 0.14, 0, 3.2],
        [2.85, -1.45, -13.1, 13, 0.137, 0, 2.8],
        [10.2, -0.45, -7.4, 8.1, 0.112, 0, 1.3],
        [19.8, 0.85, -0.6, 5.5, 0.1, 0, 0.2],
        [29.6, 2.2, 6.6, 2.9, 0.095, 0, -1.2],
        [30.4, 2.45, 7.3, 2.6, 0.09, 24, -1.4],
        [31.0, 2.95, 8.2, 2.1, 0.085, 52, -1.4],
        [31.6, 4.2, 9.8, 1.0, 0.08, 74, -1.4],
      ],
      stab: [
        [0.4, 0.9, 27.4, 7.4, 0.11, 0, 0],
        [1.6, 1.04, 28.4, 6.6, 0.105, 0, 0],
        [9.9, 2.0, 34.4, 2.5, 0.09, 0, 0],
        [10.5, 2.08, 35.1, 1.6, 0.08, 0, 0],
      ],
      fin: [
        [0, 2.1, 19.6, 13, 0.06, 90, 0],
        [0, 3.1, 23, 10, 0.085, 90, 0],
        [0, 4.1, 24.3, 9, 0.1, 90, 0],
        [0, 11.1, 31, 3.9, 0.09, 90, 0],
        [0, 11.7, 31.8, 3, 0.08, 90, 0],
      ],
      eng: [
        [-19.4, -1.75, -3.7, 4.4, 1.42, 1.14],
        [-9.3, -2.75, -11.5, 4.4, 1.42, 1.14],
        [9.3, -2.75, -11.5, 4.4, 1.42, 1.14],
        [19.4, -1.75, -3.7, 4.4, 1.42, 1.14],
      ],
      belly: [-17, 8, 0.45],
      gear: [
        { x: 0, z: -31.4, r: 0.52, w: 0.36, n: 1, tr: 0.42, y0: -2.2 },
        { x: -5.3, z: 1.2, r: 0.7, w: 0.5, n: 2, tr: 0.7, y0: -1.5, bs: 0.95 },
        { x: 5.3, z: 1.2, r: 0.7, w: 0.5, n: 2, tr: 0.7, y0: -1.5, bs: 0.95 },
        { x: 0, z: 2.2, r: 0.62, w: 0.46, n: 2, tr: 0.5, y0: -2.4, bs: 0.8 },
      ],
      door: [5.4, 19, 49, 63.5],
      win: [6.9, 64, 0.55, 0.533, 0.13, 0.19, 0.1],
      ck: [3.4, 0.55, 1.55, 0],
      sat: 0.36,
      cap: 9,
    },
    /* the third engine sits in the root of the fin */
    {
      k: 'tri',
      sh: 0,
      L: 61,
      D: 6.02,
      W: 6.02,
      mass: 200e3,
      gy: -5.6,
      wing: [
        [1.3, -1.8, -11, 14, 0.14, 0, 3.4],
        [3.05, -1.55, -9.6, 12.2, 0.138, 0, 3],
        [9.8, -0.6, -4.6, 7.9, 0.112, 0, 1.3],
        [17.2, 0.45, 0.9, 5.3, 0.1, 0, 0.2],
        [24.4, 1.45, 6.3, 2.8, 0.095, 0, -1.2],
        [24.9, 1.75, 6.9, 2.5, 0.09, 30, -1.4],
        [25.3, 2.4, 7.7, 1.9, 0.085, 62, -1.4],
        [25.75, 3.7, 9.1, 0.9, 0.08, 76, -1.4],
      ],
      stab: [
        [0.4, 0.75, 20.8, 6.6, 0.11, 0, 0],
        [1.5, 0.9, 21.7, 5.9, 0.105, 0, 0],
        [8.4, 1.8, 26.6, 2.5, 0.09, 0, 0],
        [9, 1.88, 27.3, 1.6, 0.08, 0, 0],
      ],
      fin: [
        [0, 2.3, 17.6, 9.6, 0.09, 90, 0],
        [0, 5.7, 19.6, 8.4, 0.11, 90, 0],
        [0, 6.4, 20.1, 8, 0.11, 90, 0],
        [0, 11, 24.4, 3.9, 0.09, 90, 0],
        [0, 11.6, 25.1, 3, 0.08, 90, 0],
      ],
      eng: [
        [-8.9, -2.75, -8.9, 5.0, 1.55, 1.24],
        [8.9, -2.75, -8.9, 5.0, 1.55, 1.24],
        [0, 4.35, 16.4, 11.6, 1.5, 1.24],
      ],
      belly: [-13, 8, 0.45],
      gear: [
        { x: 0, z: -24.6, r: 0.52, w: 0.36, n: 1, tr: 0.42, y0: -2.3 },
        { x: -5.3, z: 1.6, r: 0.68, w: 0.5, n: 2, tr: 0.68, y0: -1.6, bs: 0.85 },
        { x: 5.3, z: 1.6, r: 0.68, w: 0.5, n: 2, tr: 0.68, y0: -1.6, bs: 0.85 },
      ],
      door: [5.8, 15.5, 38, 50],
      win: [7.4, 51, 0.6, 0.533, 0.13, 0.19, 0.1],
      ck: [3.6, 0.6, 1.62, 0],
      cap: 9,
    },
    /* the grey one with the high wing, that belongs to Dawn Base */
    {
      k: 'lift',
      sh: 4,
      L: 53,
      D: 6.9,
      W: 6.8,
      mass: 195e3,
      gy: -4.6,
      wing: [
        [0.6, 2.9, -11.4, 13.2, 0.14, 0, 2.6],
        [3.0, 2.85, -10, 11.8, 0.135, 0, 2.4],
        [10, 2.45, -5.4, 8.2, 0.115, 0, 1.2],
        [17.4, 1.95, -0.5, 5.6, 0.105, 0, 0.2],
        [24.2, 1.5, 4.1, 3.4, 0.1, 0, -1],
        [24.7, 1.6, 4.6, 3.1, 0.09, 30, -1],
        [25.1, 2.1, 5.2, 2.5, 0.085, 62, -1],
        [25.6, 3.7, 6.7, 1.1, 0.08, 76, -1],
      ],
      stab: [
        [0.05, 12.2, 21.2, 5.6, 0.1, 0, 0],
        [0.7, 12.2, 21.5, 5.4, 0.1, 0, 0],
        [9.2, 11.8, 26.2, 2.4, 0.09, 0, 0],
        [9.8, 11.75, 26.8, 1.6, 0.08, 0, 0],
      ],
      fin: [
        [0, 2.4, 12.6, 11.6, 0.07, 90, 0],
        [0, 3.6, 15, 9.6, 0.1, 90, 0],
        [0, 4.8, 15.8, 9, 0.11, 90, 0],
        [0, 11.6, 21, 6.2, 0.1, 90, 0],
        [0, 12.1, 21.3, 5.9, 0.095, 90, 0],
      ],
      eng: [
        [-14.2, -0.35, -7.6, 5.0, 1.36, 1.08],
        [-7.6, 0.05, -12, 5.0, 1.36, 1.08],
        [7.6, 0.05, -12, 5.0, 1.36, 1.08],
        [14.2, -0.35, -7.6, 5.0, 1.36, 1.08],
      ],
      bullet: 1,
      pods: [3.5, -2.1, -0.6, 6.6, 1.05],
      gear: [
        { x: 0, z: -18.2, r: 0.5, w: 0.36, n: 1, tr: 0.4, y0: -2.6 },
        { x: -4.1, z: -1.6, r: 0.62, w: 0.5, n: 2, tr: 0.6, y0: -2.2, bs: 1.3 },
        { x: 4.1, z: -1.6, r: 0.62, w: 0.5, n: 2, tr: 0.6, y0: -2.2, bs: 1.3 },
      ],
      door: [7.6, 0, 0, 0],
      win: [13, 13.4, 0.9, 6, 0.14, 0.19, 0.12],
      ck: [3.6, 0.8, 2.1, 0],
      cap: 7,
    },
    /* the white needle: faster than its own noise, in its time */
    {
      k: 'delta',
      sh: 3,
      L: 61.6,
      D: 3.3,
      W: 2.9,
      mass: 120e3,
      gy: -5.3,
      nose: 2.6,
      wing: [
        [0.6, -1.15, -15.5, 38.4, 0.03, 0, 1],
        [1.45, -1.12, -11, 33.8, 0.032, 0, 1],
        [3.6, -1.05, 0.2, 22.5, 0.034, 0, 0.6],
        [6.6, -0.98, 7.6, 14.8, 0.034, 0, 0],
        [10.2, -0.92, 13.2, 8.7, 0.034, 0, 0],
        [12.1, -0.9, 17.4, 4.1, 0.034, 0, 0],
        [12.65, -0.9, 19.6, 1.7, 0.034, 0, 0],
        [12.8, -0.9, 20.6, 0.6, 0.034, 0, 0],
      ],
      stab: [
        [0.05, -0.2, 27.2, 1.2, 0.08, 0, 0],
        [0.15, -0.2, 27.3, 1.1, 0.08, 0, 0],
        [0.3, -0.2, 27.4, 1, 0.08, 0, 0],
        [0.36, -0.2, 27.5, 0.8, 0.08, 0, 0],
      ],
      fin: [
        [0, 0.9, 12.4, 14.6, 0.03, 90, 0],
        [0, 1.8, 15.2, 11.9, 0.035, 90, 0],
        [0, 3.2, 18, 9.3, 0.035, 90, 0],
        [0, 6.4, 22.4, 4.8, 0.035, 90, 0],
        [0, 6.9, 23.1, 3.9, 0.035, 90, 0],
      ],
      eng: [
        [-6.15, -1.95, 9.8, 11, 0.78, 0.62],
        [-4.5, -1.95, 9.8, 11, 0.78, 0.62],
        [4.5, -1.95, 9.8, 11, 0.78, 0.62],
        [6.15, -1.95, 9.8, 11, 0.78, 0.62],
      ],
      gear: [
        { x: 0, z: -14.4, r: 0.4, w: 0.27, n: 1, tr: 0.3, y0: -1.2 },
        { x: -3.8, z: 3.6, r: 0.6, w: 0.4, n: 2, tr: 0.34, y0: -1.3, bs: 0.8 },
        { x: 3.8, z: 3.6, r: 0.6, w: 0.4, n: 2, tr: 0.34, y0: -1.3, bs: 0.8 },
      ],
      door: [9.4, 24.5, 0, 0],
      win: [11, 45, 0.42, 0.7, 0.085, 0.12, 0.07],
      ck: [7.6, 0.45, 0.98, 0],
      cap: 6,
    },
  ];
  Ft.T = TY;
  /* ---------- hull: tables, then points by distance and angle ---------- */
  const HT = 320;
  const table = (T) => {
    const { L, D } = T,
      W = T.W / D,
      ns = T.nose || 1,
      a = NOSE.map((v) => v * D * ns),
      b = TAIL.map((v) => L - v * D).reverse(),
      X = [...a, ...b],
      j = (n, t) => curve(X, [...n, ...t.slice().reverse()]),
      tp = j(N_T, T_T),
      bt = j(N_B, T_B),
      wd = j(N_W, T_W),
      H = (T.ht = new Float32Array((HT + 1) * 7));
    for (let i = 0; i <= HT; i++) {
      /* finer at both ends */
      const u = i / HT,
        s = L * at2(u),
        o = i * 7,
        t = tp(s) * D,
        q = bt(s) * D,
        z = s - L / 2;
      let bl = 0;
      if (T.belly) bl = ss(T.belly[0], T.belly[0] + 0.7 * D, z) * (1 - ss(T.belly[1] - 0.9 * D, T.belly[1], z));
      H[o] = (t + q) / 2;
      H[o + 1] = wd(s) * D * W;
      H[o + 2] = (t - q) / 2;
      H[o + 3] = (t - q) / 2 + bl * (T.belly ? T.belly[2] : 0);
      H[o + 4] = 2 + bl * 1.1;
      if (T.hump) {
        const [y, r, s0, s1, s2] = T.hump,
          k = ss(s0 - 1.2, s0 + 9, s) * (1 - ss(s1, s2 + 3, s));
        H[o + 5] = mix(-1.2, y, k);
        H[o + 6] = r * mix(0.72, 1, k) * ss(0, 6, s) * (1 - ss(s2, s2 + 7, s));
      }
    }
  };
  /* share of the way along the hull: dense at the nose and the tail */
  const at2 = (u) => {
      const c = (1 - Math.cos(u * PI)) / 2;
      return u * 0.35 + c * 0.65;
    },
    inv2 = (s) => {
      let a = 0,
        b = 1;
      for (let i = 0; i < 16; i++) {
        const m = (a + b) / 2;
        at2(m) < s ? (a = m) : (b = m);
      }
      return (a + b) / 2;
    };
  /* point of the hull at height z along the axis, th from the top towards +x, moved inwards by d */
  const hullP = (T, z, th, d = 0) => {
    const H = T.ht,
      u = T.inv ? T.inv[clamp(Math.round(((z + T.L / 2) / T.L) * 2000), 0, 2000)] * HT : inv2(clamp(z / T.L + 0.5, 0, 1)) * HT,
      i = Math.min(HT - 1, u | 0),
      f = u - i,
      o = i * 7,
      g = (k) => H[o + k] + (H[o + 7 + k] - H[o + k]) * f,
      cy = g(0),
      s = Math.sin(th),
      c = Math.cos(th),
      w = Math.max(0, g(1) - d),
      h = Math.max(0, (c > 0 ? g(2) : g(3)) - d),
      e = c > 0 ? 2 : g(4);
    let r = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(s), e) + Math.pow(Math.abs(c), e), 1 / e);
    X = w * s * r;
    Y = cy + h * c * r;
    Z = z;
    if (T.hump) {
      /* the upper deck: a second, smaller barrel melted into the first */
      const R = g(6) - d,
        dy = g(5) - cy;
      if (R > 0.05) {
        const q = R * R - dy * dy * s * s;
        if (q > 0) {
          const t2 = c * dy + Math.sqrt(q),
            t1 = Math.hypot(X, Y - cy),
            k = 0.7,
            m = Math.max(0, 1 - Math.abs(t2 - t1) / k),
            t = Math.max(t1, t2) + m * m * k * 0.25;
          if (t > t1) {
            X = s * t;
            Y = cy + c * t;
          }
        }
      }
    }
  };
  Ft.hullP = (T, z, th, d) => {
    hullP(T, z, th, d);
    return [X, Y, Z];
  };
  /* ---------- wings and tails ---------- */
  const WT = 96;
  const wtab = (st) => {
    const n = st.length,
      t = [0];
    for (let i = 1; i < n; i++) t.push(t[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]));
    const F = [0, 1, 2, 3, 4, 5, 6].map((k) => curve(t, st.map((s) => s[k]))),
      A = new Float32Array((WT + 1) * 7);
    for (let i = 0; i <= WT; i++) for (let k = 0; k < 7; k++) A[i * 7 + k] = F[k]((i / WT) * t[n - 1]);
    A.len = t[n - 1];
    A.ks = t.map((v) => v / t[n - 1]);
    return A;
  };
  /* half thickness of the profile and its middle line, in chords */
  const thick = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1021 * x * x * x * x),
    camb = (x) => 0.014 * (x < 0.42 ? (x / 0.42) * (2 - x / 0.42) : 1 - ((x - 0.42) / 0.58) ** 2) - 0.012 * Math.max(0, x - 0.62) ** 2 * 7;
  /* t 0..1 along the span, x 0..1 along the chord, h -1..1 from the lower to the upper skin; sd: which side */
  const wingP = (A, t, x, h, sd = 1, cm = 1) => {
    const u = clamp(t, 0, 1) * WT,
      i = Math.min(WT - 1, u | 0),
      f = u - i,
      o = i * 7,
      g = (k) => A[o + k] + (A[o + 7 + k] - A[o + k]) * f,
      c = g(3),
      a = g(6) * DEG,
      q = g(5) * DEG,
      zz = (x - 0.25) * c,
      yy = (camb(x) * cm + h * thick(x) * g(4)) * c,
      y = yy * Math.cos(a) - zz * Math.sin(a);
    X = (g(0) - Math.sin(q) * y) * sd;
    Y = g(1) + Math.cos(q) * y;
    Z = g(2) + 0.25 * c + zz * Math.cos(a) + yy * Math.sin(a);
  };
  Ft.wingP = (A, t, x, h, sd) => {
    wingP(A, t, x, h, sd);
    return [X, Y, Z];
  };
  for (const T of TY) {
    table(T);
    T.inv = new Float32Array(2001);
    for (let i = 0; i <= 2000; i++) T.inv[i] = inv2(i / 2000);
    T.W1 = wtab(T.wing);
    T.S1 = wtab(T.stab);
    T.F1 = wtab(T.fin);
    T.span = T.wing.at(-1)[0] * 2;
  }
  /* where along the span a given x lies */
  const atX = (A, x) => {
    let i = 0;
    while (i < WT && A[i * 7 + 7] < x) i++;
    const a = A[i * 7],
      b = A[Math.min(WT, i + 1) * 7];
    return clamp((i + (b > a ? (x - a) / (b - a) : 0)) / WT, 0, 1);
  };
  /* ================= the model seen from outside ================= */
  const GEAR = 64,
    FLAP = 32,
    TURN = 96;
  /* skin of a wing: from the rear edge over the top to the front and back underneath */
  const wingM = (m, A, sd, part, ns, nc, o = {}) => {
    m.x = part;
    const cm = o.cm ?? 1,
      sec = (v) => {
        const x = (1 + Math.cos(v * TAU)) / 2;
        return [x, v < 0.5 ? 1 : -1];
      };
    const us = o.us || Array.from({ length: ns + 1 }, (_, i) => mix(o.t0 || 0, 1, i / ns));
    m.grid(
      (u, v) => {
        const [x, h] = sec(v);
        wingP(A, u, x, h, sd, cm);
      },
      us.length - 1,
      nc,
      {
        us,
        flip: sd < 0,
        c: (u, v) => {
          const [x] = sec(v);
          cr = x;
          cg = u;
          cb = v < 0.5 ? 1 : 0;
        },
      },
    );
    /* closed at the tip */
    const L = [];
    for (let j = 0; j <= nc; j++) {
      const [x, h] = sec(j / nc);
      wingP(A, 1, x, h, sd, cm);
      L.push([X, Y, Z]);
    }
    cr = 0.5;
    cg = 1;
    cb = 1;
    for (let j = 1; j < nc / 2; j++) {
      const a = L[j - 1],
        b = L[j],
        c = L[nc - j],
        d = L[nc - j + 1];
      sd > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a);
    }
  };
  /* profile of an engine: [share of the length, share of the radius] */
  const OUT = [0, 0.862, 0.006, 0.893, 0.03, 0.928, 0.09, 0.968, 0.2, 0.995, 0.34, 1, 0.5, 0.985, 0.66, 0.935, 0.82, 0.86, 1, 0.765],
    INN = [0, 0.862, 0.006, 0.835, 0.03, 0.812, 0.09, 0.8, 0.18, 0.812, 0.3, 0.835];
  const prof = (e, L, from = 0) => {
    const o = [];
    for (let i = from * 2; i < L.length; i += 2) o.push(e[2] + L[i] * e[3], L[i + 1] * e[4]);
    return o;
  };
  const fanB = (m, e, n, seg, part = FAN) => {
    /* broad swept blades: more pitch at the root, more sweep at the tip */
    const zf = e[2] + e[3] * 0.3,
      R = e[5] * 0.985;
    m.x = part + TURN;
    m.mv = () => ((X = e[0]), (Y = e[1]), (Z = 0));
    m.col(0.085, 0.09, 0.1);
    for (let b = 0; b < n; b++)
      for (const back of [0, 1])
        m.grid(
          (u, v) => {
            const r = mix(0.28, 1, u) * R,
              tw = mix(28, 63, Math.pow(u, 0.8)) * DEG,
              ch = R * mix(0.3, 0.44, Math.sin(u * 2.4)),
              q = (v - 0.5) * ch,
              a = (b / n) * TAU + (Math.sin(tw) * q) / r + 0.1 * Math.sin(u * 3) + (back ? 0.012 / r : 0);
            X = e[0] + Math.sin(a) * r;
            Y = e[1] + Math.cos(a) * r;
            Z = zf + Math.cos(tw) * q + 0.1 * R * u * u;
          },
          seg,
          1,
          { flip: !back },
        );
    m.mv = null;
  };
  const engM = (m, T, e, lo) => {
    const V = lo ? 12 : 32,
      [x, y, z, len, R] = e;
    if (T.props) return propE(m, T, e, lo);
    const tilt = (i, v) => (i === 0 ? 0 : 0) - Math.cos(v * TAU) * R * 0.045 * Math.max(0, 1 - i / 6);
    if (lo) {
      m.x = COWL;
      m.rev(x, y, prof(e, [0, 0.862, 0.03, 0.93, 0.2, 0.995, 0.5, 0.985, 1, 0.765]), V, { par: 1 });
      m.x = DARK;
      m.col(0.02);
      m.disc(x, y, z + len * 0.12, R * 0.84, V, 1);
      m.disc(x, y, z + len * 0.98, R * 0.76, V, 0);
      return;
    }
    m.x = LIP;
    m.rev(x, y, prof(e, OUT.slice(0, 8)), V, { par: 1, dz: tilt });
    m.x = COWL;
    const o = OUT.slice(6),
      ch = T.chev ? 1 : 0;
    m.rev(x, y, prof(e, o), V, { par: 1, dz: (i, v) => tilt(i + 3, v) + (ch && i === o.length / 2 - 1 ? ((v * V) & 1 ? 0.09 : -0.06) * len * 0.55 : 0) });
    /* down the throat: bright lip, then the lining to the fan */
    m.x = LIP;
    m.rev(x, y, prof(e, INN.slice(0, 8)), V, { flip: true, par: 1, dz: tilt });
    m.x = LINER;
    m.col(0.34, 0.35, 0.36);
    m.rev(x, y, prof(e, INN, 3), V, { flip: true, dz: (i, v) => tilt(i + 3, v) });
    m.x = DARK;
    m.col(0.012);
    m.disc(x, y, z + len * 0.4, R * 0.84, V / 2, 1);
    fanB(m, e, T.k === 'biz' ? 16 : 20, 3);
    const zf = z + len * 0.3;
    m.x = SPIN + TURN;
    m.mv = () => ((X = x), (Y = y), (Z = 0));
    m.rev(x, y, [zf - 0.42 * e[5], 0.004, zf - 0.38 * e[5], 0.075 * e[5], zf - 0.24 * e[5], 0.17 * e[5], zf - 0.04 * e[5], 0.262 * e[5], zf + 0.16 * e[5], 0.3 * e[5]], 14, { par: 1 });
    m.mv = null;
    /* behind: the cold duct, the core and its cone */
    m.x = DARK;
    m.col(0.05);
    m.rev(x, y, [z + len * 0.62, R * 0.72, z + len * 0.985, R * 0.742], V, { flip: true, dz: (i, v) => (ch && i ? ((v * V) & 1 ? 0.09 : -0.06) * len * 0.55 : 0) });
    m.x = HOT;
    m.col(0.42, 0.41, 0.4);
    m.rev(x, y, [z + len * 0.64, R * 0.6, z + len * 0.86, R * 0.575, z + len * 1.05, R * 0.47, z + len * 1.2, R * 0.37], V / 2);
    m.col(0.03);
    m.x = DARK;
    m.disc(x, y, z + len * 0.68, R * 0.74, V / 2, 0);
    m.disc(x, y, z + len * 1.16, R * 0.365, V / 2, 0);
    m.x = HOT;
    m.col(0.3, 0.25, 0.2);
    m.rev(x, y, [z + len * 1.12, R * 0.26, z + len * 1.24, R * 0.215, z + len * 1.42, R * 0.03], 12);
  };
  /* a turboprop: long slim nacelle on the wing, chin intake, spinner; the blades are drawn apart */
  const propE = (m, T, e, lo) => {
    const V = lo ? 10 : 20,
      [x, y, z, len, R] = e;
    m.x = COWL;
    m.grid(
      (u, v) => {
        const a = v * TAU,
          s = u,
          r = R * (s < 0.12 ? mix(0.52, 0.86, Math.sqrt(s / 0.12)) : s < 0.35 ? mix(0.86, 1, ss(0.12, 0.35, s)) : mix(1, 0.16, ss(0.55, 1, s))),
          low = Math.cos(a) < 0 ? 1.32 - 0.22 * ss(0.5, 1, s) : 1;
        X = x + Math.sin(a) * r * 0.86;
        Y = y + Math.cos(a) * r * low - 0.12 * ss(0.5, 1, s);
        Z = z + s * len;
      },
      lo ? 6 : 16,
      V,
      { wrap: true, c: (u, v) => ((cr = u), (cg = v), (cb = 0)) },
    );
    m.x = DARK;
    m.col(0.02);
    m.disc(x, y, z + 0.01, R * 0.5, V, 1);
    if (lo) return;
    /* the intake under the spinner and the exhaust */
    m.grid(
      (u, v) => {
        const a = v * TAU;
        X = x + Math.sin(a) * 0.3 * u;
        Y = y - R * 0.98 + Math.cos(a) * 0.13 * u;
        Z = z + 0.17;
      },
      1,
      12,
      { flip: true },
    );
    m.x = HOT;
    m.col(0.25, 0.2, 0.16);
    m.bar([x + R * 0.7, y + 0.1, z + len * 0.52], [x + R * 1.02, y + 0.14, z + len * 0.6], 0.16, 0.15, 10);
    m.x = SPIN + TURN;
    m.mv = () => ((X = x), (Y = y), (Z = 0));
    m.rev(x, y, [z - 0.62, 0.004, z - 0.56, 0.1, z - 0.4, 0.2, z - 0.16, 0.285, z + 0.02, 0.31], 16, { par: 1 });
    m.x = BLADE + TURN;
    m.col(0.05);
    for (let b = 0; b < 6; b++) propB(m, T, e, b);
    m.mv = null;
  };
  /* arm between engine and wing */
  const pylon = (m, T, e, lo) => {
    if (T.props) return;
    m.x = PYL;
    const [x, y, z, len, R] = e;
    if (T.rear) {
      const s = Math.sign(x);
      m.grid(
        (u, v) => {
          const a = v * TAU,
            q = (1 + Math.cos(a)) / 2;
          X = mix(x - s * R * 0.8, s * 0.6, u);
          Y = mix(y, 0.52, u) + Math.sin(a) * 0.14 * Math.sqrt(q);
          Z = z + len * 0.22 + (1 - q) * len * 0.62;
        },
        1,
        lo ? 6 : 12,
        { wrap: true, flip: s < 0, c: () => ((cr = 0.5), (cg = 0.5), (cb = 0)) },
      );
      return;
    }
    const t = atX(T.W1, Math.abs(x)),
      sd = Math.sign(x),
      A = T.W1;
    wingP(A, t, 0.0, 0, sd);
    const zl = Z,
      yl = Y;
    wingP(A, t, 0.55, -1, sd);
    const zr = Z,
      yr = Y;
    const z0 = z + len * 0.2,
      top = y + R * 0.97;
    m.grid(
      (u, v) => {
        const a = v * TAU,
          zz = mix(z0, zr, u),
          /* upper line climbs from the cowl over the front edge, the lower follows cowl and core */
          k = clamp((zz - z0) / (zl + 0.8 - z0), 0, 1);
        let yt = mix(top - 0.12, yl + 0.18, Math.pow(k, 0.7));
        if (zz > zl) {
          wingP(A, t, clamp(((zz - zl) / Math.max(0.1, zr - zl)) * 0.55, 0.02, 0.55), -0.6, sd);
          yt = Math.min(yt, Y + 0.05);
        }
        const yb = zz < z + len ? y + R * mix(0.9, 0.55, ss(z + len * 0.55, z + len, zz)) : mix(y + R * 0.5, yr - 0.02, ss(z + len, zr, zz)),
          w = 0.24 * R * Math.pow(Math.sin(clamp(u * 0.94 + 0.03, 0, 1) * PI), 0.45);
        X = x + Math.sin(a) * w * 0.5;
        Y = (yt + yb) / 2 + (Math.cos(a) * Math.max(0.02, yt - yb)) / 2;
        Z = zz;
      },
      lo ? 3 : 12,
      lo ? 4 : 12,
      { wrap: true, c: (u, v) => ((cr = u), (cg = v), (cb = 0)) },
    );
  };
  /* one leg with its wheels */
  const legM = (m, T, g, lo, solid) => {
    const { x, z, r, w, n, tr, y0 } = g,
      ax = T.gy + r,
      V = lo ? 7 : 14,
      s = Math.sign(x),
      up = Math.max(0.5, y0 - ax - 0.2),
      mg = solid ? 0 : GEAR;
    if (!solid) m.mv = () => ((X = x ? -s * Math.min(2.2, Math.abs(x) * 0.4) : 0), (Y = up + 0.35), (Z = x ? 0 : -1.2));
    m.x = LEG + mg;
    m.col(0.62, 0.63, 0.64);
    if (lo) {
      m.bar([x * 0.96, y0 + 0.4, z], [x, ax, z], r * 0.24, r * 0.2, 5, false);
    } else {
      m.bar([x * 0.96, y0 + 0.5, z], [x, mix(y0, ax, 0.55), z], r * 0.25, r * 0.24, 12);
      m.col(0.82, 0.83, 0.85);
      m.bar([x, mix(y0, ax, 0.5), z], [x, ax, z], r * 0.15, r * 0.15, 10);
      m.col(0.55, 0.56, 0.58);
      /* struts, torque links, lines */
      m.bar([x * 0.96, mix(y0, ax, 0.42), z], [x * 0.96 - s * r * 2.1, y0 + 0.3, z - (x ? 0 : r * 2.6)], r * 0.1, r * 0.1, 8);
      m.bar([x * 0.96, mix(y0, ax, 0.4), z], [x * 0.96, y0 + 0.3, z + r * 2.2], r * 0.09, r * 0.09, 8);
      m.bar([x, mix(y0, ax, 0.52), z + r * 0.2], [x, mix(y0, ax, 0.72), z + r * 0.62], r * 0.07, r * 0.07, 6);
      m.bar([x, mix(y0, ax, 0.72), z + r * 0.62], [x, mix(y0, ax, 0.94), z + r * 0.16], r * 0.07, r * 0.07, 6);
      m.col(0.05);
      m.bar([x + r * 0.2, y0, z - r * 0.22], [x + r * 0.17, ax + 0.1, z - r * 0.16], r * 0.03, r * 0.03, 5);
    }
    const Z0 = n > 1 ? [-g.bs, g.bs] : [0];
    m.col(0.5, 0.51, 0.53);
    if (n > 1) m.bar([x, ax, z - g.bs - r * 0.2], [x, ax, z + g.bs + r * 0.2], r * 0.17, r * 0.17, lo ? 5 : 10);
    for (const q of Z0) {
      m.x = LEG + mg;
      m.col(0.5, 0.51, 0.53);
      if (!lo) m.bar([x - tr - w * 0.4, ax, z + q], [x + tr + w * 0.4, ax, z + q], r * 0.12, r * 0.12, 8);
      for (const d of [-1, 1]) {
        const cx = x + d * tr;
        /* tyre with a round shoulder, dished rim */
        const L = lo
          ? [-0.5, 0.0, -0.5, 1, 0.5, 1, 0.5, 0]
          : [-0.4, 0.5, -0.5, 0.74, -0.4, 0.95, -0.18, 1, 0.18, 1, 0.4, 0.95, 0.5, 0.74, 0.4, 0.5];
        m.x = TYRE + mg;
        m.col(0.022);
        m.grid(
          (u, v) => {
            const i = Math.round(u * (L.length / 2 - 1)),
              a = -v * TAU;
            X = cx + L[i * 2] * w;
            Y = ax + Math.cos(a) * L[i * 2 + 1] * r;
            Z = z + q + Math.sin(a) * L[i * 2 + 1] * r;
          },
          L.length / 2 - 1,
          V,
          { wrap: true },
        );
        if (lo) continue;
        m.x = LEG + mg;
        m.col(0.68, 0.69, 0.7);
        for (const e of [-1, 1])
          m.grid(
            (u, v) => {
              const a = -v * TAU * e;
              X = cx + e * w * mix(0.12, 0.42, u * u);
              Y = ax + Math.cos(a) * u * r * 0.52;
              Z = z + q + Math.sin(a) * u * r * 0.52;
            },
            2,
            10,
            { wrap: true, flip: true },
          );
      }
    }
    /* doors */
    if (!lo) {
      m.x = PLAIN + mg;
      m.col(0.7, 0.71, 0.72);
      if (x) m.box(x + s * (tr + w * 0.7), mix(y0, ax, 0.32), z, 0.05, (y0 - ax) * 0.62, r * 2.1);
      else for (const d of [-1, 1]) m.box(d * r * 1.15, y0 - r * 0.9, z - r * 0.4, 0.04, r * 1.7, r * 3.4);
    }
    m.mv = null;
  };
  /* flaps: panels that slide back and down out of the wing */
  const flapM = (m, T, sd, lo) => {
    const A = T.W1,
      xk = Math.abs(T.eng[T.eng.length - 1][0]),
      R = T.D * 0.5,
      top = T.wing[T.k === 'prop' ? 3 : T.wing.findIndex((w) => w[5] > 0 || w[3] < T.wing[2][3] * 0.42) - 1]?.[0] || T.span * 0.42;
    for (const [a, b] of T.rear || T.props ? [[R * 1.05, top * 0.66]] : [[R * 1.05, xk * 0.93], [xk * 1.08, top * 0.74]]) {
      const t0 = atX(A, a),
        t1 = atX(A, b),
        ns = lo ? 1 : 5,
        nc = lo ? 4 : 10;
      m.x = WING + FLAP;
      let c = 1,
        cz = 0,
        cy = 0;
      m.mv = (x, y, z) => {
        /* swing about its nose, then out along the track */
        const e = 31 * DEG,
          dy = y - cy,
          dz = z - cz,
          ny = dy * Math.cos(e) - dz * Math.sin(e),
          nz = dz * Math.cos(e) + dy * Math.sin(e);
        X = 0;
        Y = ny - dy - c * 0.055;
        Z = nz - dz + c * 0.13;
      };
      const pos = (u, v) => {
        const t = mix(t0, t1, u),
          q = (1 + Math.cos(v * TAU)) / 2,
          x = 0.72 + 0.275 * q,
          h = v < 0.5 ? 1 : -1;
        wingP(A, t, 0.72, 0, sd);
        cy = Y;
        cz = Z;
        wingP(A, t, 0, 0, sd);
        c = (cz - Z) / 0.72;
        wingP(A, t, x, 0, sd);
        const k = c * 0.024 * Math.sqrt(1 - q) * (0.35 + q) * 2.2;
        Y += h * k - c * 0.004;
      };
      /* the grid asks for all points first: chord and pivot are found again for each corner */
      const old = m.v;
      m.v = function (x, y, z, ...r) {
        const t = atX(A, Math.abs(x));
        wingP(A, t, 0.72, 0, sd);
        cy = Y;
        cz = Z;
        wingP(A, t, 0, 0, sd);
        c = (cz - Z) / 0.72;
        old.call(this, x, y, z, ...r);
      };
      m.grid(pos, ns, nc, { flip: sd < 0, c: (u, v) => ((cr = 0.86 + 0.1 * ((1 + Math.cos(v * TAU)) / 2)), (cg = 0.5), (cb = v < 0.5 ? 1 : 0)) });
      delete m.v;
      m.mv = null;
      if (lo) continue;
      /* track fairings: slim canoes under the wing */
      m.x = FAIR;
      m.col(0.6, 0.61, 0.62);
      for (const f of [0.22, 0.8]) {
        const t = mix(t0, t1, f);
        wingP(A, t, 0.52, -1, sd);
        const x = X,
          y = Y,
          z0 = Z;
        wingP(A, t, 1.0, -1, sd);
        const z1 = Z + (Z - z0) * 0.32,
          y1 = Y;
        const w = clamp((z1 - z0) * 0.075, 0.09, 0.26);
        m.grid(
          (u, v) => {
            const g = v * TAU,
              q = Math.pow(Math.sin(clamp(u * 0.97 + 0.015, 0, 1) * PI), 0.62);
            X = x + Math.sin(g) * w * q;
            Y = mix(y, y1, u) - w * 0.55 + Math.cos(g) * w * 1.35 * q;
            Z = mix(z0, z1, u);
          },
          7,
          8,
          { wrap: true },
        );
      }
    }
  };
  const rows = (T, lo) => {
    const D = T.D,
      n = T.nose || 1,
      a = (lo ? [0, 0.03, 0.16, 0.42, 0.85, 1.6] : [0, 0.004, 0.015, 0.035, 0.07, 0.115, 0.175, 0.25, 0.335, 0.43, 0.53, 0.64, 0.77, 0.93, 1.12, 1.36, 1.65]).map((v) => v * D * n),
      b = (lo ? [0, 0.7, 1.6, 3.3] : [0, 0.12, 0.35, 0.65, 1, 1.35, 1.7, 2.05, 2.45, 2.85, 3.3]).map((v) => T.L - v * D).reverse(),
      o = [...a],
      s0 = a.at(-1),
      s1 = b[0],
      k = lo ? (T.hump ? 4 : 2) : Math.ceil((s1 - s0) / (D * (T.hump ? 0.55 : 0.8)));
    for (let i = 1; i < k; i++) o.push(mix(s0, s1, i / k));
    return [...o, ...b].map((s) => s / T.L);
  };
  const lofts = (T, lo) => {
    const m = new Mesh(lo ? 4096 : 32768),
      { L, D } = T,
      us = rows(T, lo),
      nv = lo ? 12 : 32;
    m.x = HULL;
    m.grid((u, v) => hullP(T, (u - 0.5) * L, v * TAU), us.length - 1, nv, { us, wrap: true, c: (u, v) => ((cr = u), (cg = v), (cb = 0)) });
    /* the end of the tail: auxiliary power unit */
    hullP(T, L / 2, 0);
    const y1 = Y;
    hullP(T, L / 2, PI);
    m.x = DARK;
    m.col(0.02);
    m.disc(0, (y1 + Y) / 2, L / 2 - 0.01, (y1 - Y) / 2, lo ? 6 : 14, 0);
    const kn = (A, n) => {
      /* rows where the plan bends, and some between */
      const o = [];
      for (let i = 0; i < A.ks.length - 1; i++) {
        const k = lo ? 1 : Math.max(1, Math.round((A.ks[i + 1] - A.ks[i]) * n));
        for (let j = 0; j < k; j++) o.push(mix(A.ks[i], A.ks[i + 1], j / k));
      }
      o.push(1);
      return lo ? o.filter((_, i) => i === 0 || i === o.length - 1 || i % 2 === 0) : o;
    };
    for (const s of [-1, 1]) {
      wingM(m, T.W1, s, WING, 0, lo ? 6 : 20, { us: kn(T.W1, 12) });
      wingM(m, T.S1, s, STAB, 0, lo ? 4 : 14, { us: kn(T.S1, 6), cm: 0 });
      flapM(m, T, s, lo);
    }
    wingM(m, T.F1, 1, FIN, 0, lo ? 4 : 16, { us: kn(T.F1, 7), cm: 0 });
    if (T.rear || T.props || T.bullet) {
      /* bullet where fin and tailplane meet */
      const [x, y, z, c] = T.stab[0];
      m.x = PLAIN;
      m.col(0.75);
      m.grid(
        (u, v) => {
          const a = v * TAU,
            q = Math.pow(Math.sin(clamp(u * 0.98 + 0.01, 0, 1) * PI), 0.55);
          X = x * 0 + Math.sin(a) * 0.2 * q;
          Y = y + Math.cos(a) * 0.19 * q;
          Z = mix(z - 0.35, z + c + 0.35, u);
        },
        lo ? 3 : 10,
        lo ? 5 : 12,
        { wrap: true },
      );
    }
    for (const e of T.eng) {
      engM(m, T, e, lo);
      pylon(m, T, e, lo);
    }
    for (const g of T.gear) legM(m, T, g, lo);
    if (T.pods)
      for (const s of [-1, 1]) {
        const [x, y, z, l, r] = T.pods;
        m.x = PLAIN;
        m.col(0.72);
        m.grid(
          (u, v) => {
            const a = v * TAU,
              q = Math.pow(Math.sin(clamp(u * 0.98 + 0.01, 0, 1) * PI), 0.5);
            X = s * (x * 0.84 + Math.sin(a) * r * 1.25 * q);
            Y = y + Math.cos(a) * r * q;
            Z = z + (u - 0.45) * l * 2;
          },
          lo ? 4 : 12,
          lo ? 6 : 14,
          { wrap: true, flip: s < 0 },
        );
      }
    if (!lo) bits(m, T);
    return m;
  };
  /* aerials, lamps, probes */
  const bits = (m, T) => {
    const { L, D } = T;
    m.x = PLAIN;
    m.col(0.78);
    const blade = (z, th, h, c) => {
      hullP(T, z, th);
      const x = X,
        y = Y,
        s = Math.cos(th) > 0 ? 1 : -1;
      m.grid(
        (u, v) => {
          const a = v * TAU,
            q = (1 + Math.cos(a)) / 2,
            k = mix(1, 0.55, u);
          X = x + Math.sin(a) * 0.035 * k;
          Y = y + s * (u * h - 0.03);
          Z = z + (1 - q - 0.5) * c * k + u * h * 0.55;
        },
        2,
        8,
        { wrap: true, flip: s < 0 },
      );
    };
    const h = clamp(D * 0.07, 0.18, 0.42);
    for (const [z, t] of [[-0.29, 0], [-0.06, 0], [0.21, 0], [-0.24, PI], [0.08, PI], [0.2, PI]]) blade(z * L, t, h, h * 1.1);
    if (T.sat) {
      m.x = HULL;
      hullP(T, L * 0.08, 0);
      const y0 = Y;
      m.grid(
        (u, v) => {
          const a = v * TAU,
            r = u;
          X = Math.sin(a) * r * D * 0.19;
          Z = L * 0.08 - Math.cos(a) * r * D * 0.62;
          Y = y0 - 0.5 * D * (1 - Math.sqrt(Math.max(0, 1 - (X / (D * 0.5)) ** 2))) + T.sat * D * 0.14 * Math.sqrt(Math.max(0, 1 - r * r)) - 0.02;
        },
        5,
        18,
        { wrap: true, flip: true, c: () => ((cr = 0.6), (cg = 0), (cb = 1)) },
      );
    }
    /* red flashers above and below, lamps at the wing tips and in the wing roots */
    const dome = (x, y, z, r, k, c, sq = 1) => {
      m.x = LAMP;
      m.col(...c);
      m.grid(
        (u, v) => {
          const a = v * TAU,
            b = u * PI;
          X = x + Math.sin(b) * Math.sin(a) * r;
          Y = y + Math.cos(b) * r * sq;
          Z = z + Math.sin(b) * Math.cos(a) * r * k;
        },
        5,
        8,
        { wrap: true, flip: true },
      );
    };
    hullP(T, -L * 0.02, 0);
    dome(0, Y, -L * 0.02, 0.1, 1.4, [0.6, 0.02, 0.01]);
    hullP(T, L * 0.03, PI);
    dome(0, Y, L * 0.03, 0.1, 1.4, [0.6, 0.02, 0.01]);
    for (const s of [-1, 1]) {
      const i = T.wing.findIndex((w) => w[5] > 0 || w[3] < T.wing[2][3] * 0.42),
        w = T.wing[i > 0 ? i : T.wing.length - 1];
      dome(s * w[0], w[1] + 0.02, w[2] + 0.12, 0.09, 2.6, s < 0 ? [0.7, 0.02, 0.01] : [0.01, 0.55, 0.12], 0.8);
      wingP(T.W1, atX(T.W1, D * 0.62), 0.0, 0, s);
      dome(X, Y, Z + 0.05, 0.13, 1, [0.9, 0.92, 0.95]);
    }
    /* probes beside the nose */
    m.x = LEG;
    m.col(0.6);
    for (const s of [-1, 1])
      for (const t of [1.75, 2.02]) {
        hullP(T, -L / 2 + D * 0.55, s * t);
        const p = [X, Y, Z];
        hullP(T, -L / 2 + D * 0.55, s * t, -0.14);
        m.bar(p, [X, Y, Z], 0.02, 0.016, 5);
        m.bar([X, Y, Z + 0.05], [X, Y, Z - 0.26], 0.018, 0.012, 5);
      }
  };
  Ft.lofts = lofts;
  /* ================= helicopters ================= */
  /* z, top, bottom, half width, roundness of the body in metres */
  const HE = [
    {
      k: 'light',
      L: 10.4,
      D: 2.4,
      W: 1.9,
      mass: 2900,
      gy: -1.78,
      B: [
        [-3.2, -0.36, -0.36, 0, 2],
        [-3.17, -0.26, -0.47, 0.12, 2],
        [-3.05, -0.08, -0.66, 0.3, 2.1],
        [-2.75, 0.22, -0.86, 0.55, 2.3],
        [-2.25, 0.68, -1.02, 0.79, 2.5],
        [-1.6, 1.08, -1.1, 0.92, 2.7],
        [-0.8, 1.27, -1.12, 0.96, 2.8],
        [0.3, 1.3, -1.1, 0.95, 2.8],
        [1.1, 1.27, -0.95, 0.86, 2.7],
        [1.8, 1.2, -0.5, 0.62, 2.5],
        [2.5, 1.12, 0.06, 0.4, 2.2],
        [3.3, 1.06, 0.36, 0.29, 2],
        [4.6, 1.02, 0.48, 0.235, 2],
        [6.1, 0.98, 0.55, 0.19, 2],
      ],
      rot: [[0, 2.28, 0.05, 5.1, 4, 1]],
    },
    {
      k: 'twin',
      L: 16.2,
      D: 2.6,
      W: 2.6,
      mass: 15500,
      gy: -2.24,
      B: [
        [-8.05, -0.5, -0.5, 0, 2],
        [-8.0, -0.32, -0.68, 0.24, 2],
        [-7.8, -0.02, -0.92, 0.55, 2.1],
        [-7.35, 0.42, -1.12, 0.86, 2.3],
        [-6.7, 0.86, -1.24, 1.08, 2.6],
        [-5.7, 1.12, -1.3, 1.2, 3],
        [-4.4, 1.18, -1.32, 1.25, 3.6],
        [3.6, 1.18, -1.32, 1.25, 3.6],
        [4.8, 1.2, -1.12, 1.24, 3.4],
        [6.2, 1.22, -0.55, 1.18, 3],
        [7.4, 1.24, 0.06, 1.02, 2.6],
        [8.0, 1.2, 0.42, 0.8, 2.3],
        [8.15, 1.02, 0.62, 0.42, 2],
      ],
      rot: [
        [0, 2.52, -5.45, 9.1, 3, 1],
        [0, 4.36, 6.45, 9.1, 3, -1],
      ],
    },
  ];
  Ft.HE = HE;
  for (const T of HE) {
    const Z = T.B.map((b) => b[0]);
    T.f = [1, 2, 3, 4].map((k) => curve(Z, T.B.map((b) => b[k])));
    T.z0 = Z[0];
    T.z1 = Z.at(-1);
  }
  const bodyP = (T, z, th, d = 0) => {
    const t = T.f[0](z),
      b = T.f[1](z),
      e = T.f[3](z),
      s = Math.sin(th),
      c = Math.cos(th),
      r = 1 / Math.pow(Math.pow(Math.abs(s), e) + Math.pow(Math.abs(c), e), 1 / e);
    X = Math.max(0, T.f[2](z) - d) * s * r;
    Y = (t + b) / 2 + Math.max(0, (t - b) / 2 - d) * c * r;
    Z = z;
  };
  Ft.bodyP = (T, z, th, d) => {
    bodyP(T, z, th, d);
    return [X, Y, Z];
  };
  const HB = 20 /* body of a helicopter: painted by side view */,
    SPINY = 128 /* turns about the mast */;
  /* a smooth pod: middle, half sizes, how blunt */
  const pod = (m, x, y, z, a, b, c, U, V, bl = 0.55, bend = 0) =>
    m.grid(
      (u, v) => {
        const g = v * TAU,
          q = Math.pow(Math.sin(clamp(u * 0.98 + 0.01, 0, 1) * PI), bl);
        X = x + Math.sin(g) * a * q;
        Y = y + Math.cos(g) * b * q + bend * u * u;
        Z = z + (u - 0.5) * 2 * c;
      },
      U,
      V,
      { wrap: true },
    );
  /* a rotor: hub, grips, blades that droop a little less when they turn */
  const rotorM = (m, [x, y, z, R, n, dir], lo) => {
    m.mv = () => ((X = x), (Y = dir), (Z = z));
    m.x = LEG + SPINY;
    m.col(0.3, 0.31, 0.33);
    if (!lo) {
      m.bar([x, y - 0.16, z], [x, y + 0.14, z], R * 0.042, R * 0.036, 12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        m.bar([x + Math.sin(a) * R * 0.03, y, z + Math.cos(a) * R * 0.03], [x + Math.sin(a) * R * 0.12, y + 0.02, z + Math.cos(a) * R * 0.12], R * 0.014, R * 0.011, 7);
      }
    }
    m.x = BLADE + SPINY;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        s = Math.sin(a),
        c = Math.cos(a),
        ch = R * (n === 3 ? 0.088 : 0.062);
      m.grid(
        (u, v) => {
          const r = mix(0.11, 1, u) * R,
            q = (1 + Math.cos(v * TAU)) / 2,
            w = ch * Math.min(1, 0.45 + u * 5) * (u > 0.93 ? 1 - (u - 0.93) * 5 : 1),
            h = (v < 0.5 ? 1 : -1) * thick(q) * 0.11 * w,
            o = (q - 0.3) * w * dir,
            tw = mix(0.16, -0.02, u);
          X = x + s * r + c * o;
          Y = y + 0.02 + h - (q - 0.3) * w * tw + R * 0.045 * u * u - 0.004 * R;
          Z = z + c * r - s * o;
        },
        lo ? 2 : 8,
        lo ? 4 : 8,
        {
          flip: dir > 0,
          c: (u) => {
            /* yellow tips, dark blades */
            const t = u > 0.93 ? 1 : 0;
            cr = Math.sqrt(t ? 0.6 : 0.035);
            cg = Math.sqrt(t ? 0.42 : 0.037);
            cb = Math.sqrt(t ? 0.03 : 0.04);
          },
        },
      );
    }
    m.mv = null;
  };
  const lightM = (m, T, lo) => {
    const V = lo ? 12 : 32,
      z = lo ? [-3.2, -3.05, -2.6, -1.6, 0.3, 1.8, 3, 6.1] : [-3.2, -3.17, -3.1, -2.98, -2.8, -2.55, -2.25, -1.9, -1.5, -1, -0.4, 0.3, 0.8, 1.25, 1.65, 2.05, 2.45, 2.9, 3.6, 4.8, 6.1];
    m.x = HB;
    m.col(1);
    m.grid((u, v) => bodyP(T, u, v * TAU), z.length - 1, V, { us: z, wrap: true });
    /* gearbox and engines under one cowling */
    m.grid(
      (u, v) => {
        const g = (v - 0.5) * PI * 1.1,
          q = Math.pow(Math.sin(clamp(u * 0.94 + 0.03, 0, 1) * PI), 0.42) * mix(1, 0.72, u);
        X = Math.sin(g) * 0.6 * q;
        Y = 1.06 + Math.cos(g) * 0.62 * q;
        Z = mix(-1.35, 2.9, u);
      },
      lo ? 4 : 14,
      lo ? 6 : 14,
      {},
    );
    if (!lo) {
      m.x = DARK;
      m.col(0.02);
      for (const s of [-1, 1]) {
        m.x = HOT;
        m.col(0.2, 0.17, 0.14);
        m.bar([s * 0.3, 1.42, 1.9], [s * 0.42, 1.5, 2.62], 0.13, 0.14, 12);
        m.x = DARK;
        m.col(0.01);
        m.disc(s * 0.42, 1.5, 2.64, 0.12, 10, 0);
        /* intakes */
        m.grid(
          (u, v) => {
            const a = v * TAU;
            X = s * (0.44 + 0.07 * (1 - u));
            Y = 1.4 + Math.cos(a) * 0.13 * u;
            Z = -0.35 + Math.sin(a) * 0.27 * u;
          },
          1,
          12,
          { flip: s > 0 },
        );
      }
    }
    m.x = LEG;
    m.col(0.32);
    m.bar([0, 1.55, 0.05], [0, 2.2, 0.05], 0.1, 0.08, lo ? 5 : 10);
    /* fin with the fan inside it */
    m.x = FIN;
    const fin = wtab([[0, 0.5, 5.55, 1.5, 0.12, 90, 0], [0, 1.0, 5.6, 1.62, 0.13, 90, 0], [0, 1.75, 6.05, 1.12, 0.11, 90, 0], [0, 2.45, 6.55, 0.72, 0.09, 90, 0]]);
    wingM(m, fin, 1, HB, lo ? 2 : 8, lo ? 4 : 12, { cm: 0 });
    m.x = HB;
    m.col(1);
    const R = 0.62;
    m.grid(
      (u, v) => {
        const a = u * TAU,
          b = v * TAU;
        X = Math.sin(b) * 0.17;
        const r = R + 0.06 + Math.cos(b) * 0.09;
        Y = 1.04 + Math.sin(a) * r;
        Z = 6.42 - Math.cos(a) * r;
      },
      lo ? 10 : 28,
      lo ? 4 : 8,
      { flip: true },
    );
    for (const s of [-1, 1]) {
      m.x = DARK;
      m.col(0.012);
      for (let j = 0, n = lo ? 10 : 24; j < n; j++) {
        const a = (j / n) * TAU,
          b = ((j + 1) / n) * TAU,
          p = [s * 0.105, 1.04 + Math.sin(a) * R, 6.42 - Math.cos(a) * R],
          q = [s * 0.105, 1.04 + Math.sin(b) * R, 6.42 - Math.cos(b) * R];
        s > 0 ? m.tri([s * 0.105, 1.04, 6.42], p, q) : m.tri([s * 0.105, 1.04, 6.42], q, p);
      }
      if (!lo) {
        m.x = PLAIN;
        m.col(0.5);
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * TAU + 0.1;
          m.bar([s * 0.12, 1.04, 6.42], [s * 0.12, 1.04 + Math.sin(a) * R, 6.42 - Math.cos(a) * R], 0.05, 0.035, 4, false);
        }
        m.bar([0, 1.04, 6.42], [s * 0.16, 1.04, 6.42], 0.13, 0.11, 10);
      }
      /* tailplane with end plates */
      const st = wtab([[0.05, 0.78, 4.55, 0.62, 0.12, 0, 0], [1.25, 0.8, 4.6, 0.55, 0.11, 0, 0]]);
      wingM(m, st, s, HB, lo ? 1 : 2, lo ? 4 : 10, { cm: 0 });
      const ep = wtab([[1.27, 0.32, 4.75, 0.5, 0.09, 90, 0], [1.27, 0.8, 4.5, 0.75, 0.09, 90, 0], [1.27, 1.5, 4.95, 0.45, 0.09, 90, 0]]);
      wingM(m, ep, s, HB, lo ? 2 : 4, lo ? 4 : 8, { cm: 0 });
      /* skids: tubes bent up in front, bows across */
      m.x = LEG;
      m.col(0.12, 0.125, 0.13);
      const x = 1.08,
        y = T.gy + 0.05,
        V2 = lo ? 4 : 8,
        path = [[-2.35, 0.34], [-2.15, 0.14], [-1.9, 0.03], [-1.6, 0], [1.75, 0]];
      for (let i = 0; i < path.length - 1; i++) m.bar([s * x, y + path[i][1], path[i][0]], [s * x, y + path[i + 1][1], path[i + 1][0]], 0.055, 0.055, V2, false);
      for (const zz of [-1.15, 0.85]) {
        const q = [[1.08, 0], [1.02, 0.28], [0.82, 0.56], [0.4, 0.7], [0, 0.72]];
        for (let i = 0; i < q.length - 1; i++) m.bar([s * q[i][0], y + q[i][1], zz], [s * q[i + 1][0], y + q[i + 1][1], zz], 0.045, 0.045, lo ? 4 : 7, false);
      }
      if (!lo) m.box(s * 1.02, y + 0.3, -0.45, 0.2, 0.03, 0.55);
    }
    rotorM(m, T.rot[0], lo);
    if (lo) return;
    /* camera ball, landing lamp, aerials */
    m.x = PLAIN;
    m.col(0.06);
    pod(m, 0, -1.24, -2.0, 0.2, 0.21, 0.2, 8, 12, 0.5);
    m.x = LAMP;
    m.col(0.03, 0.04, 0.06);
    pod(m, 0, -1.24, -2.17, 0.11, 0.11, 0.05, 4, 8, 0.5);
    m.col(0.9, 0.92, 0.95);
    pod(m, 0.42, -1.12, -1.6, 0.1, 0.09, 0.1, 5, 8, 0.5);
    m.col(0.6, 0.02, 0.01);
    pod(m, 0, 2.5, 7.0, 0.05, 0.06, 0.08, 4, 7, 0.5);
    m.x = PLAIN;
    m.col(0.1);
    for (const [y, z0, h] of [[0.98, 4.1, 0.3], [-1.12, 0.2, -0.32]]) m.bar([0, y, z0], [0, y + h, z0 + 0.12], 0.02, 0.012, 5);
    m.bar([0.3, 0.34, -2.62], [0.3, 0.36, -3.1], 0.014, 0.01, 5);
  };
  const twinM = (m, T, lo) => {
    const V = lo ? 12 : 32,
      z = lo ? [-8.05, -7.8, -7, -5.7, -4.4, 3.6, 6.2, 8.15] : [-8.05, -8.02, -7.92, -7.75, -7.5, -7.15, -6.7, -6.2, -5.6, -4.9, -4, -2.5, -1, 0.5, 2, 3.4, 4.2, 5, 5.8, 6.6, 7.3, 7.8, 8.05, 8.15];
    m.x = HB;
    m.col(1);
    m.grid((u, v) => bodyP(T, u, v * TAU), z.length - 1, V, { us: z, wrap: true });
    /* the two towers that carry the rotors */
    const tower = (z0, z1, y0, y1, w, lean) =>
      m.grid(
        (u, v) => {
          const g = v * TAU,
            k = u,
            a = mix(z0, z0 + (z1 - z0) * lean[0], k),
            b = mix(z1, z1 - (z1 - z0) * lean[1], k),
            s = Math.sin(g),
            c = Math.cos(g),
            q = u > 0.86 ? Math.sqrt(1 - ((u - 0.86) / 0.14) ** 2 * 0.92) : 1;
          X = s * w * mix(1, 0.62, k) * q * (c < 0 ? Math.pow(Math.abs(s), 0.25) : 1);
          Z = (a + b) / 2 + (-c * (b - a) * q) / 2;
          Y = mix(y0, y1, u);
        },
        lo ? 4 : 12,
        lo ? 8 : 20,
        { wrap: true, flip: true },
      );
    tower(-7.0, -3.3, 0.7, 2.28, 0.78, [0.28, 0.3]);
    tower(3.9, 8.35, 0.7, 4.08, 0.86, [0.42, 0.06]);
    for (const s of [-1, 1]) {
      /* tanks along the sides */
      m.x = HB;
      m.col(1);
      m.grid(
        (u, v) => {
          const g = v * TAU,
            q = Math.pow(Math.sin(clamp(u * 0.98 + 0.01, 0, 1) * PI), 0.22),
            c = Math.cos(g),
            r = Math.pow(Math.abs(Math.sin(g)), 0.7) * Math.sign(Math.sin(g));
          X = s * (1.2 + r * 0.62 * q);
          Y = -0.86 + Math.sign(c) * Math.pow(Math.abs(c), 0.75) * 0.47 * q;
          Z = mix(-5.0, 4.9, u);
        },
        lo ? 4 : 16,
        lo ? 6 : 14,
        { wrap: true, flip: s < 0 },
      );
      /* engines beside the rear tower */
      m.x = PLAIN;
      m.col(0.5, 0.51, 0.5);
      pod(m, s * 1.18, 1.72, 5.6, 0.45, 0.45, 1.6, lo ? 4 : 12, lo ? 6 : 16, 0.3);
      if (!lo) {
        m.x = DARK;
        m.col(0.02);
        m.disc(s * 1.18, 1.72, 4.02, 0.33, 14, 1);
        m.x = HOT;
        m.col(0.2, 0.17, 0.14);
        m.bar([s * 1.2, 1.76, 7.0], [s * 1.46, 1.86, 7.62], 0.31, 0.34, 14, false);
        m.x = DARK;
        m.col(0.012);
        m.disc(s * 1.44, 1.86, 7.55, 0.31, 12, 0);
      }
      /* wheels */
      for (const [zz, n] of [[-3.7, 2], [4.5, 1]])
        for (let i = 0; i < n; i++) {
          const x = s * (1.42 + i * 0.36),
            r = 0.33;
          m.x = LEG;
          m.col(0.4);
          if (!i) m.bar([s * 1.45, -1.25, zz], [s * 1.55, T.gy + r, zz], 0.07, 0.06, lo ? 4 : 8);
          m.x = TYRE;
          m.col(0.022);
          m.bar([x - 0.13, T.gy + r, zz], [x + 0.13, T.gy + r, zz], r, r, lo ? 8 : 16);
          if (!lo) {
            m.x = LEG;
            m.col(0.6);
            m.bar([x - 0.14, T.gy + r, zz], [x + 0.14, T.gy + r, zz], r * 0.5, r * 0.5, 12);
          }
        }
    }
    m.x = LEG;
    m.col(0.32);
    for (const r of T.rot) m.bar([0, r[1] - 0.6, r[2]], [0, r[1], r[2]], 0.2, 0.16, lo ? 5 : 12);
    for (const r of T.rot) rotorM(m, r, lo);
    if (lo) return;
    m.x = PLAIN;
    m.col(0.12);
    m.bar([0.42, 0.62, -7.15], [0.42, 0.66, -7.8], 0.016, 0.012, 5);
    m.bar([0, -1.3, 1.2], [0, -1.62, 1.35], 0.03, 0.02, 5);
    /* winch over the right door */
    m.x = LEG;
    m.col(0.5);
    m.bar([1.2, 1.0, -4.7], [1.85, 1.1, -4.7], 0.05, 0.05, 6);
    m.bar([1.72, 0.92, -4.86], [1.72, 0.92, -4.54], 0.13, 0.13, 10);
    m.x = LAMP;
    m.col(0.9, 0.92, 0.95);
    pod(m, 0, -1.3, -6.0, 0.13, 0.1, 0.13, 5, 8, 0.5);
    m.col(0.6, 0.02, 0.01);
    pod(m, 0, 4.12, 7.5, 0.07, 0.08, 0.1, 4, 7, 0.5);
  };
  /* ================= the same aircraft in pieces, with what is inside ================= */
  const PAINT = 9,
    SKIN = 8,
    CLOTH = 13,
    GUTS = 14,
    IRON = 3;
  /* ragged line: x along it in metres, id which line */
  const NV = new Float32Array(1024);
  {
    const r = RNG(41);
    for (let i = 0; i < 1024; i++) NV[i] = r() * 2 - 1;
  }
  const n1 = (x, id) => {
      const i = Math.floor(x),
        f = x - i,
        a = NV[(i * 7 + id * 131) & 1023],
        b = NV[((i + 1) * 7 + id * 131) & 1023];
      return a + (b - a) * f;
    },
    jag = (x, id) => 0.62 * n1(x * 1.9, id) + 0.38 * n1(x * 4.3, id + 57);
  /* one plate cut out of a surface: outside painted, inside bare with frames, torn edges all round.
     U, V: from, to; ju, jv: how far each border strays */
  const plate = (m, o) => {
    const { f, U, V, nu, nv, ju, jv, flip } = o,
      W = nv + 1,
      n = (nu + 1) * W,
      A = new Float64Array(n * 3),
      B = new Float64Array(n * 3),
      N = new Float64Array(n * 3),
      Q = new Float64Array(n * 2),
      eu = (U[1] - U[0]) * 0.02,
      ev = (V[1] - V[0]) * 0.02;
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const a = o.tip ? (i / nu) ** 2 : i / nu,
          b = j / nv,
          un = mix(U[0], U[1], a),
          vn = mix(V[0], V[1], b),
          u = un + (ju ? mix(ju[0](vn), ju[1](vn), a) : 0),
          v = vn + (jv ? mix(jv[0](un), jv[1](un), b) : 0),
          q = (i * W + j) * 3;
        f(u + eu, v);
        const x0 = X,
          y0 = Y,
          z0 = Z;
        f(u - eu, v);
        const ux = x0 - X,
          uy = y0 - Y,
          uz = z0 - Z;
        f(u, v + ev);
        const x1 = X,
          y1 = Y,
          z1 = Z;
        f(u, v - ev);
        const vx = x1 - X,
          vy = y1 - Y,
          vz = z1 - Z;
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = (flip ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        nx *= l;
        ny *= l;
        nz *= l;
        /* first how thick: asking may move the point */
        const d = typeof o.d === 'function' ? o.d(u, v) : o.d;
        f(u, v);
        A[q] = X;
        A[q + 1] = Y;
        A[q + 2] = Z;
        N[q] = nx;
        N[q + 1] = ny;
        N[q + 2] = nz;
        B[q] = X - nx * d;
        B[q + 1] = Y - ny * d;
        B[q + 2] = Z - nz * d;
        Q[(q / 3) * 2] = u;
        Q[(q / 3) * 2 + 1] = v;
      }
    const at = (i, j) => (i * W + j) * 3,
      put = (P, q, s) => {
        if (s > 0 && o.c) o.c(Q[(q / 3) * 2], Q[(q / 3) * 2 + 1]);
        m.v(P[q], P[q + 1], P[q + 2], N[q] * s, N[q + 1] * s, N[q + 2] * s);
      },
      face = (P, i, j, s) => {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, j + 1),
          d = at(i, j + 1);
        if (s > 0 && o.xf) m.x = o.xf((Q[(a / 3) * 2] + Q[(c / 3) * 2]) / 2);
        if (s > 0 === !flip) {
          put(P, a, s);
          put(P, b, s);
          put(P, c, s);
          put(P, a, s);
          put(P, c, s);
          put(P, d, s);
        } else {
          put(P, a, s);
          put(P, c, s);
          put(P, b, s);
          put(P, a, s);
          put(P, d, s);
          put(P, c, s);
        }
      };
    m.k = PAINT;
    m.x = o.x || 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) face(A, i, j, 1);
    const I = o.in || { k: SKIN, c: [0.36, 0.4, 0.2] };
    m.k = I.k;
    m.x = I.x || 0;
    [cr, cg, cb] = I.c;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) face(B, i, j, -1);
    /* bare torn metal along the borders */
    m.k = SKIN;
    m.x = 0;
    [cr, cg, cb] = o.e || [0.5, 0.51, 0.52];
    const wall = (p, q) => {
      const a = [A[p], A[p + 1], A[p + 2]],
        b = [A[q], A[q + 1], A[q + 2]],
        c = [B[q], B[q + 1], B[q + 2]],
        d = [B[p], B[p + 1], B[p + 2]];
      flip ? m.quad(d, c, b, a) : m.quad(a, b, c, d);
    };
    for (let i = 0; i < nu; i++) {
      wall(at(i + 1, 0), at(i, 0));
      wall(at(i, nv), at(i + 1, nv));
    }
    for (let j = 0; j < nv; j++) {
      wall(at(0, j), at(0, j + 1));
      wall(at(nu, j + 1), at(nu, j));
    }
    if (!o.ribs) return;
    /* frames across, stringers along, standing on the inner side */
    m.k = SKIN;
    [cr, cg, cb] = o.ribs.c || [0.44, 0.47, 0.25];
    const len = o.ribs.len,
      nf = o.ribs.n,
      hw = o.ribs.w / len / 2;
    for (let i = 0; i < nf; i++) {
      const t = (i + 0.5) / nf,
        g = (tt) => {
          const s = clamp(tt, 0, 1) * nu,
            e = Math.min(nu - 1, s | 0);
          return [e, s - e];
        },
        [a, fa] = g(t - hw),
        [b, fb] = g(t + hw);
      for (let j = 0; j < nv; j++) {
        const pt = (e, w, jj, h) => {
            const p = at(e, jj),
              q = at(e + 1, jj),
              r = [];
            for (let z = 0; z < 3; z++) r.push(mix(B[p + z], B[q + z], w) - mix(N[p + z], N[q + z], w) * h);
            return r;
          },
          h = o.ribs.h,
          p = pt(a, fa, j, 0),
          r = pt(a, fa, j + 1, 0),
          q = pt(b, fb, j, 0),
          u = pt(b, fb, j + 1, 0),
          p2 = pt(a, fa, j, h),
          r2 = pt(a, fa, j + 1, h),
          q2 = pt(b, fb, j, h),
          u2 = pt(b, fb, j + 1, h),
          F = (A2, B2, C2, D2) => (flip ? m.quad(D2, C2, B2, A2) : m.quad(A2, B2, C2, D2));
        F(p2, r2, r, p);
        F(q, u, u2, q2);
        F(q2, u2, r2, p2);
        if (j === 0) F(p, q, q2, p2);
        if (j === nv - 1) F(r2, u2, u, r);
      }
    }
    if (o.ribs.s)
      for (let k = 0; k < o.ribs.s; k++) {
        const t = ((k + 0.5) / o.ribs.s) * nv,
          e = Math.min(nv - 1, t | 0),
          w = t - e,
          dw = o.ribs.sw || 0.05,
          pt = (i, ww, h) => {
            const p = at(i, e),
              q = at(i, e + 1),
              r = [];
            for (let z = 0; z < 3; z++) r.push(mix(B[p + z], B[q + z], ww) - mix(N[p + z], N[q + z], ww) * h);
            return r;
          },
          h = o.ribs.h * 0.45,
          w0 = clamp(w - dw, 0, 1),
          w1 = clamp(w + dw, 0, 1),
          F = (A2, B2, C2, D2) => (flip ? m.quad(D2, C2, B2, A2) : m.quad(A2, B2, C2, D2));
        for (let i = 0; i < nu; i++) {
          F(pt(i, w0, 0), pt(i + 1, w0, 0), pt(i + 1, w0, h), pt(i, w0, h));
          F(pt(i, w1, h), pt(i + 1, w1, h), pt(i + 1, w1, 0), pt(i, w1, 0));
          F(pt(i, w0, h), pt(i + 1, w0, h), pt(i + 1, w1, h), pt(i, w1, h));
        }
      }
  };
  const lin3 = (r, g = r, b = r) => ((cr = r), (cg = g), (cb = b));
  /* pieces of one type, a few at a time */
  const shop = function* (T) {
    const R = [],
      add = (f, kind, o = {}) => {
        const m = new Mesh(o.cap || 1024);
        f(m);
        const n = m.n;
        if (!n) return;
        R.push({ p: m.P.slice(0, n * 3), n: m.N.slice(0, n * 3), c: m.C.slice(0, n * 3), x: m.X.slice(0, n), k: m.K.slice(0, n), kind, ex: 0, g: 0, ...o });
      };
    yield;
    if (T.B) yield* (T === HE[0] ? lightP : twinP)(T, add);
    else yield* linerP(T, add);
    return R;
  };
  Ft.shop = shop;
  /* a closed plate between two skins of a wing: h from the lower to the upper side, along the span or along the chord */
  const web = (m, A, sd, t0, t1, x0, x1, th, cm = 1) => {
    const P = (t, x, h, o) => {
        wingP(A, t, x, h * 0.86, sd, cm);
        return o ? [X, Y, Z + o] : [X, Y, Z];
      },
      along = Math.abs(t1 - t0) > 1e-6,
      a = along ? [P(t0, x0, -1, -th), P(t1, x1, -1, -th), P(t1, x1, 1, -th), P(t0, x0, 1, -th)] : [P(t0, x0, -1), P(t0, x1, -1), P(t0, x1, 1), P(t0, x0, 1)],
      b = along ? [P(t0, x0, -1, th), P(t1, x1, -1, th), P(t1, x1, 1, th), P(t0, x0, 1, th)] : a.map((p) => [p[0] + sd * th * 2, p[1], p[2]]),
      f = along ? sd > 0 : sd < 0;
    /* faces so that both look outwards */
    const q = (p, r, s, t) => (f ? m.quad(p, r, s, t) : m.quad(t, s, r, p));
    q(a[3], a[2], a[1], a[0]);
    q(b[0], b[1], b[2], b[3]);
    q(a[0], a[1], b[1], b[0]);
    q(a[2], a[3], b[3], b[2]);
    q(a[1], a[2], b[2], b[1]);
    q(a[3], a[0], b[0], b[3]);
  };
  /* a whole wing, tailplane or fin in bays */
  const wingBays = function* (T, add, A, sd, part, ks, g, o = {}) {
    const cm = o.cm ?? 1,
      sec = (v) => {
        v -= Math.floor(v);
        return [(1 + Math.cos(v * TAU)) / 2, v < 0.5 ? 1 : -1];
      },
      f = (u, v) => {
        const [x, h] = sec(v);
        wingP(A, u, x, h, sd, cm);
      },
      par = (u, v) => {
        const [x, h] = sec(v);
        cr = x;
        cg = u;
        cb = h > 0 ? 1 : 0;
      },
      dp = (u, v) => {
        /* never thicker than there is room for */
        const [x] = sec(v);
        wingP(A, u, x, 1, sd, cm);
        const a = X,
          b = Y,
          c = Z;
        wingP(A, u, x, -1, sd, cm);
        return Math.min(o.d || 0.06, 0.36 * Math.hypot(a - X, b - Y, c - Z) + 0.002);
      },
      span = A.len,
      cut = o.cut || [0.83, 1.17, 1.265, 1.36, 1.64, 1.735, 1.83],
      js = ks.map((k, i) => (i === 0 || i === ks.length - 1 ? () => 0 : (v) => (jag(v * 9, i * 3 + part * 11 + (sd > 0 ? 40 : 0)) * 0.16) / span)),
      jc = cut.map((c, i) => (i % (cut.length - 1) === 0 ? null : (u) => jag(u * span, i * 5 + part * 7 + (sd > 0 ? 90 : 0)) * 0.008)),
      j0 = (u) => jag(u * span, 3 + part * 7 + (sd > 0 ? 90 : 0)) * 0.008;
    jc[0] = jc[cut.length - 1] = j0;
    let area = 0;
    for (let i = 0; i < ks.length - 1; i++) {
      const u = (ks[i] + ks[i + 1]) / 2;
      wingP(A, u, 0, 0, sd);
      const z0 = Z;
      wingP(A, u, 1, 0, sd);
      const ch = Z - z0,
        bl = (ks[i + 1] - ks[i]) * span,
        outer = i >= (o.out ?? 99) ? 1 : 0;
      area = ch * bl;
      for (let c = 0; c < cut.length - 1; c++) {
        const te = c === 0,
          le = cut[c] < 1.5 && cut[c + 1] > 1.5,
          up = cut[c + 1] <= 1.5;
        add(
          (m) =>
            plate(m, {
              f,
              c: par,
              flip: sd < 0,
              U: [ks[i], ks[i + 1]],
              V: [cut[c], cut[c + 1]],
              nu: 2,
              nv: te ? 6 : le ? 8 : 3,
              ju: [js[i], js[i + 1]],
              jv: [jc[c], jc[c + 1]],
              d: dp,
              x: part,
              in: { k: SKIN, c: te || le ? [0.4, 0.41, 0.42] : [0.42, 0.45, 0.24] },
              ribs: te || le || ch < 1.6 ? null : { n: 2, w: 0.05, h: Math.min(0.1, ch * 0.018), len: bl, s: 3, sw: 0.09 },
            }),
          'paint',
          { g: g + outer, ex: 1, m: area * (te ? 8 : le ? 9 : 11), lf: part === WING && up && !te ? area : part === STAB && up ? area * 1e-6 : 0, name: part === WING ? 'wing' : part === FIN ? 'fin' : 'stab' },
        );
      }
      if (ch > 0.9)
        add(
          (m) => {
            m.k = SKIN;
            lin3(0.45, 0.48, 0.27);
            const a = ks[i],
              b = ks[i + 1];
            web(m, A, sd, a, b, 0.16, 0.16, 0.025, cm);
            web(m, A, sd, a, b, 0.64, 0.64, 0.025, cm);
            web(m, A, sd, mix(a, b, 0.5), mix(a, b, 0.5), 0.18, 0.62, 0.02, cm);
          },
          'skin',
          { g: g + outer, m: area * (part === WING ? 26 : 12), fuel: part === WING ? area : 0, name: 'spar' },
        );
      yield;
    }
  };
  const linerP = function* (T, add) {
    const { L, D } = T,
      h = L / 2,
      big = D > 3,
      nc = T.cap,
      /* rings of the hull */
      lb = clamp(D * 0.56, 1.5, 3.4),
      s0 = D * 0.24 * (T.nose || 1),
      s1 = D * 0.62 * (T.nose || 1),
      nb = Math.round((L - D * 0.5 - s1) / lb),
      S = [0, s0, s1];
    for (let i = 1; i <= nb; i++) S.push(mix(s1, L - D * 0.5, i / nb));
    S.push(L);
    const f = (z, th) => hullP(T, z, th),
      par = (z, th) => ((cr = (z + h) / L), (cg = th / TAU - Math.floor(th / TAU)), (cb = 0)),
      ring = S.map((s, i) => (i === 0 || i === S.length - 1 ? () => 0 : i < 2 ? () => 0 : (th) => jag((th - Math.floor(th / TAU) * TAU) * D * 0.5, i * 3) * 0.17 * (Math.abs(Math.sin(th * 0.5)) > 0.02 ? 1 : 0))),
      fl = -0.105 * D,
      grp = (s) => (s < 0.13 * L ? 1 : s < 0.36 * L ? 2 : s < 0.56 * L ? 3 : s < 0.78 * L ? 4 : 5);
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        n = i === 0 ? 2 : i === 1 ? 4 : i === S.length - 2 ? 2 : i > S.length - 5 ? Math.max(4, nc - 3) : nc;
      for (let k = 0; k < n; k++) {
        /* borders between plates lie at the same angles from ring to ring: a plate starts at the crown */
        const t0 = ((k - 0.5) / n) * TAU,
          t1 = ((k + 0.5) / n) * TAU,
          mid = Math.abs((k / n) * TAU > PI ? (k / n) * TAU - TAU : (k / n) * TAU),
          cabin = big && mid > 0.55 && mid < 1.85 && a > D * 0.9 && b < L - 2.6 * D && T.k !== 'prop',
          edge = (q) => (i < 2 || i === S.length - 2 ? () => 0 : (z) => (jag(z, q * 7 + 300) * 0.13) / (D * 0.5));
        add(
          (m) =>
            plate(m, {
              f,
              c: par,
              U: [a - h, b - h],
              V: [t0, t1],
              nu: i === 0 ? 7 : i === 1 ? 4 : 3,
              tip: i === 0,
              nv: Math.max(3, Math.round(32 / n)),
              ju: [ring[i], ring[i + 1]],
              jv: [edge(k), edge((k + 1) % n)],
              d: i === 0 || i === S.length - 2 ? 0.03 : 0.045,
              x: HULL,
              in: cabin ? { k: PAINT, x: LINER, c: [0.86, 0.85, 0.83] } : { k: SKIN, c: i === 0 ? [0.5, 0.44, 0.3] : [0.35, 0.4, 0.17] },
              ribs: i === 0 || i === S.length - 2 || cabin ? null : { n: big ? 4 : 3, w: 0.05, h: big ? 0.11 : 0.07, len: b - a, s: 4, sw: 0.045 },
            }),
          'paint',
          { g: grp((a + b) / 2), ex: 1, m: (((b - a) * D * PI) / n) * 13, name: 'hull' },
        );
      }
      yield;
      if (i < 2) continue;
      /* ---------- inside this ring ---------- */
      const z = (a + b) / 2 - h,
        ln = b - a,
        gp = grp((a + b) / 2),
        tail = b > L - 2.3 * D;
      hullP(T, z, PI / 2);
      const wd = X;
      if (tail || wd < 0.7) continue;
      const fw = Math.sqrt(Math.max(0.05, 1 - (fl / (D / 2)) ** 2)) * wd - 0.1,
        nf = big ? 3 : 1;
      for (let k = 0; k < nf; k++)
        add(
          (m) => {
            m.k = SKIN;
            const x = ((k + 0.5) / nf) * 2 * fw - fw,
              w = (2 * fw) / nf - 0.01;
            lin3(0.36, 0.37, 0.39);
            m.box(x, fl, z, w, 0.05, ln * 0.99);
            lin3(0.42, 0.45, 0.24);
            const nb2 = big ? 3 : 2;
            for (let q = 0; q < nb2; q++) m.box(x, fl - 0.13, z + ((q + 0.5) / nb2 - 0.5) * ln, w, 0.2, 0.05);
            lin3(0.6);
            for (const q of [-0.3, 0.3]) m.box(x + q * w, fl + 0.032, z, 0.05, 0.016, ln * 0.98);
          },
          'skin',
          { g: gp, m: ((ln * 2 * fw) / nf) * 22, name: 'floor' },
        );
      /* seats: rows of three, or two in a small cabin; none in the freighter's belly */
      if (a > 1.5 * D && b < L - 2.75 * D) {
        const rowsN = Math.max(1, Math.floor(ln / 0.84)),
          col = [[0.05, 0.08, 0.19], [0.09, 0.1, 0.12], [0.24, 0.06, 0.05]][i % 3 === 0 ? 0 : i % 3 === 1 ? 0 : 1],
          blocks = T.k === 'biz' ? [[-0.72, 1], [0.72, 1]] : big && D > 5 ? [[-fw + 1.12, 3], [0, 3], [fw - 1.12, 3]] : D > 3.5 ? [[-1.02, 3], [1.02, 3]] : [[-0.68, 2], [0.68, 2]];
        for (const [x, ns] of blocks)
          add(
            (m) => {
              m.k = CLOTH;
              for (let r = 0; r < rowsN; r++) {
                const zz = z + ((r + 0.5) / rowsN - 0.5) * ln,
                  sw = 0.49;
                for (let k = 0; k < ns; k++) {
                  const sx = x + (k - (ns - 1) / 2) * sw;
                  lin3(...col.map((c) => c * (0.85 + 0.3 * h01(i * 31 + r * 7 + k + x))));
                  m.box(sx, fl + 0.43, zz - 0.06, 0.44, 0.13, 0.46, 0.94);
                  m.box(sx, fl + 0.8, zz + 0.2, 0.43, 0.66, 0.1, 0.8, 0.13);
                }
                m.k = SKIN;
                lin3(0.32);
                m.box(x, fl + 0.2, zz + 0.02, ns * sw * 0.62, 0.35, 0.3, 1.2);
                m.k = CLOTH;
              }
            },
            'cloth',
            { g: gp, m: ns * rowsN * 42, name: 'seat' },
          );
        if (big && D > 3.5)
          for (const sd of [-1, 1])
            add(
              (m) => {
                m.k = PAINT;
                m.x = PLAIN;
                m.col(0.72, 0.71, 0.69);
                const x = sd * fw * 0.66,
                  y = fl + 1.92,
                  w = fw * 0.42;
                /* luggage bins with a rounded belly */
                m.grid(
                  (u, v) => {
                    const q = v * TAU,
                      s = Math.sin(q),
                      c = Math.cos(q);
                    X = x + (Math.sign(s) * Math.pow(Math.abs(s), 0.6) * w) / 2;
                    Y = y + Math.sign(c) * Math.pow(Math.abs(c), 0.6) * 0.21 + (X - x) * sd * 0.12;
                    Z = z + (u - 0.5) * ln * 0.98;
                  },
                  1,
                  10,
                  { wrap: true },
                );
                for (const e of [-1, 1]) m.box(x, y, z + e * ln * 0.488, w * 0.9, 0.36, 0.02);
              },
              'skin',
              { g: gp, m: 60, name: 'bin' },
            );
      }
      /* the hold */
      if (big && D > 3.5 && a > 1.7 * D && b < L - 3 * D && (a < 0.27 * L || a > 0.56 * L)) {
        const hh = D > 5 ? 1.5 : 0.95,
          y = fl - 0.32 - hh / 2;
        for (const sd of D > 5 ? [-1, 1] : [0])
          add(
            (m) => {
              m.k = IRON;
              const w = D > 5 ? 1.95 : 1.9,
                x = sd * (w / 2 + 0.04);
              lin3(0.52, 0.53, 0.55);
              const d = ln * 0.86,
                /* chamfered where the hull curves */ q = sd || 1,
                P = [[-w / 2, -hh / 2], [w / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]];
              if (sd > 0) P.splice(1, 1, [w / 2 - 0.5, -hh / 2], [w / 2, -hh / 2 + 0.55]);
              else if (sd < 0) P.splice(0, 1, [-w / 2, -hh / 2 + 0.55], [-w / 2 + 0.5, -hh / 2]);
              void q;
              const A2 = P.map((p) => [x + p[0], y + p[1], z - d / 2]),
                B2 = P.map((p) => [x + p[0], y + p[1], z + d / 2]);
              for (let k = 0; k < P.length; k++) {
                const e = (k + 1) % P.length;
                if (k % 2) lin3(0.44, 0.45, 0.47);
                else lin3(0.56, 0.57, 0.59);
                m.quad(A2[k], A2[e], B2[e], B2[k]);
              }
              lin3(0.5);
              for (let k = 1; k < P.length - 1; k++) {
                m.tri(A2[0], A2[k + 1], A2[k]);
                m.tri(B2[0], B2[k], B2[k + 1]);
              }
            },
            'metal',
            { g: gp, m: D > 5 ? 900 : 500, name: 'hold' },
          );
      }
      yield;
    }
    /* flight deck: panel, desk, two seats; the wall behind it; the round wall in the tail */
    {
      const zc = T.ck[0] - h,
        y = T.ck[1],
        cw = D * 0.3;
      add(
        (m) => {
          m.k = GUTS;
          lin3(0.05, 0.055, 0.06);
          m.box(0, y - 0.32, zc - 0.55, cw * 1.9, 0.5, 0.35, 0.86, 0.1);
          m.box(0, y - 0.62, zc + 0.35, 0.5, 0.34, 1.3);
          lin3(0.1, 0.3, 0.45);
          for (const x of [-0.55, -0.2, 0.2, 0.55]) m.box(x * cw, y - 0.28, zc - 0.36, 0.2 * cw, 0.2, 0.02);
        },
        'dark',
        { g: 1, m: 500, name: 'deck' },
      );
      for (const s of [-1, 1])
        add(
          (m) => {
            m.k = CLOTH;
            lin3(0.12, 0.12, 0.13);
            m.box(s * 0.56, y - 0.62, zc + 0.35, 0.5, 0.16, 0.5);
            m.box(s * 0.56, y - 0.2, zc + 0.62, 0.48, 0.86, 0.13, 0.75, 0.12);
            m.k = SKIN;
            lin3(0.25);
            m.box(s * 0.56, y - 0.85, zc + 0.4, 0.3, 0.32, 0.4);
          },
          'cloth',
          { g: 1, m: 120, name: 'crew' },
        );
      for (const [s, g] of [[T.D * 1.12, 1], [L - 2.35 * D, 5]])
        add(
          (m) => {
            const z = s - h;
            m.k = SKIN;
            lin3(0.42, 0.46, 0.24);
            for (const e of [0, 1])
              for (let j = 0; j < 16; j++) {
                hullP(T, z, (j / 16) * TAU, 0.16);
                const p = [X, Y, z + e * 0.06];
                hullP(T, z, ((j + 1) / 16) * TAU, 0.16);
                const q = [X, Y, z + e * 0.06];
                hullP(T, z, 0);
                const c = [0, T.ht ? (Y + (hullP(T, z, PI), Y)) / 2 : 0, z + e * 0.06 + (e ? 0.12 : 0.12) * (g === 5 ? 3 : 0)];
                e ? m.tri(c, q, p) : m.tri(c, p, q);
                if (!e) {
                  const a = [p[0], p[1], p[2] + 0.06],
                    b = [q[0], q[1], q[2] + 0.06];
                  m.quad(p, a, b, q);
                }
              }
          },
          'skin',
          { g, m: 260, name: 'wall' },
        );
    }
    yield;
    /* ---------- wings and tail ---------- */
    const bays = (A, n, pw = 1) => Array.from({ length: n + 1 }, (_, i) => Math.pow(i / n, pw)),
      nw = T.k === 'jumbo' ? 11 : T.k === 'wide' ? 10 : T.k === 'narrow' ? 9 : 7;
    for (const s of [-1, 1]) {
      yield* wingBays(T, add, T.W1, s, WING, bays(T.W1, nw, 0.94), s < 0 ? 10 : 12, { d: big ? 0.07 : 0.045, out: Math.round(nw * 0.58) });
      yield* wingBays(T, add, T.S1, s, STAB, bays(T.S1, big ? 5 : 4), 20 + (s > 0 ? 1 : 0), { d: 0.045, cm: 0, cut: [0.84, 1.16, 1.34, 1.66, 1.84] });
    }
    yield* wingBays(T, add, T.F1, 1, FIN, bays(T.F1, big ? 6 : 5, 0.9), 22, { d: 0.05, cm: 0, cut: [0.84, 1.16, 1.34, 1.66, 1.84] });
    /* the box that joins the wings under the floor */
    {
      const A = T.W1;
      wingP(A, 0, 0.16, 0);
      const z0 = Z;
      wingP(A, 0, 0.64, 0);
      const z1 = Z,
        y = T.wing[0][1],
        w = T.wing[0][0] + 0.3,
        hy = T.wing[0][3] * T.wing[0][4] * 0.42;
      for (let k = 0; k < 2; k++)
        add(
          (m) => {
            m.k = SKIN;
            lin3(0.44, 0.47, 0.26);
            const a = mix(z0, z1, k / 2),
              b = mix(z0, z1, (k + 1) / 2);
            m.box(0, y, (a + b) / 2, w * 2, hy * 2, b - a);
          },
          'steel',
          { g: 3, m: T.mass * 0.035, name: 'box' },
        );
    }
    /* ---------- engines ---------- */
    for (let q = 0; q < T.eng.length; q++) {
      yield* engP(T, add, T.eng[q], 30 + q);
      add(
        (m) => {
          m.k = PAINT;
          pylon(m, T, T.eng[q], 0);
          if (!T.rear) return;
        },
        'steel',
        { g: 30 + q, m: T.mass * 0.006, name: 'pylon' },
      );
    }
    for (const g of T.gear)
      add(
        (m) => {
          m.k = PAINT;
          legM(m, T, g, 0, 1);
        },
        'steel',
        { g: g.x ? 3 : 1, m: T.mass * (g.x ? 0.032 / (T.gear.length - 1) : 0.006), name: 'gear', cap: 4096 },
      );
    yield;
    if (T.pods)
      for (const s of [-1, 1])
        add(
          (m) => {
            m.k = PAINT;
            const [x, y, z, l, r] = T.pods;
            m.x = PLAIN;
            m.col(0.72);
            m.grid(
              (u, v) => {
                const a = v * TAU,
                  k = Math.pow(Math.sin(clamp(u * 0.98 + 0.01, 0, 1) * PI), 0.5);
                X = s * (x * 0.84 + Math.sin(a) * r * 1.25 * k);
                Y = y + Math.cos(a) * r * k;
                Z = z + (u - 0.45) * l * 2;
              },
              10,
              12,
              { wrap: true, flip: s < 0 },
            );
          },
          'skin',
          { g: 3, ex: 1, m: 180, name: 'pod' },
        );
    if (T.rear || T.props)
      add(
        (m) => {
          const [, y, z, c] = T.stab[0];
          m.k = PAINT;
          m.x = PLAIN;
          m.col(0.75);
          pod(m, 0, y, z + c / 2, 0.2, 0.19, c / 2 + 0.35, 8, 10, 0.55);
        },
        'skin',
        { g: 22, ex: 1, m: 40, name: 'stab' },
      );
  };
  const engP = function* (T, add, e, g) {
    const [x, y, z, len, R] = e,
      E = T.mass * (T.eng.length > 2 ? 0.018 : T.rear ? 0.05 : 0.036);
    if (T.props) {
      /* nacelle in three rings of four plates, a turbine, spinner and blades */
      const f = (s, v) => {
        const a = v * TAU,
          r = R * (s < 0.12 ? mix(0.52, 0.86, Math.sqrt(Math.max(0, s) / 0.12)) : s < 0.35 ? mix(0.86, 1, ss(0.12, 0.35, s)) : mix(1, 0.16, ss(0.55, 1, s))),
          low = Math.cos(a) < 0 ? 1.32 - 0.22 * ss(0.5, 1, s) : 1;
        X = x + Math.sin(a) * r * 0.86;
        Y = y + Math.cos(a) * r * low - 0.12 * ss(0.5, 1, s);
        Z = z + s * len;
      };
      const K = [0, 0.16, 0.42, 0.7, 1];
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++)
          add((m) => plate(m, { f, U: [K[i], K[i + 1]], V: [k / 4 + 0.125, (k + 1) / 4 + 0.125], nu: 3, nv: 5, d: 0.03, x: COWL, c: (u, v) => ((cr = u), (cg = v - Math.floor(v)), (cb = 0)) }), 'paint', { g, ex: 1, m: 26, name: 'cowl' });
      add(
        (m) => {
          m.k = GUTS;
          lin3(0.2, 0.19, 0.18);
          m.rev(x, y, [z + 0.1, 0.02, z + 0.12, 0.24, z + 0.7, 0.3, z + 0.75, 0.22, z + 1.5, 0.26, z + 2.2, 0.2, z + 2.22, 0.02], 10);
          lin3(0.4, 0.32, 0.2);
          for (let k = 0; k < 5; k++) m.bar([x + Math.sin(k * 1.3) * 0.31, y + Math.cos(k * 1.3) * 0.31, z + 0.2], [x + Math.sin(k * 1.3) * 0.27, y + Math.cos(k * 1.3) * 0.27, z + 1.9], 0.025, 0.025, 5);
        },
        'dark',
        { g, m: E, name: 'core' },
      );
      add(
        (m) => {
          m.k = PAINT;
          m.x = SPIN;
          m.rev(x, y, [z - 0.62, 0.004, z - 0.56, 0.1, z - 0.4, 0.2, z - 0.16, 0.285, z + 0.02, 0.31, z + 0.04, 0.01], 14, { par: 1 });
        },
        'steel',
        { g, m: 90, name: 'fan' },
      );
      for (let b = 0; b < 6; b++)
        add(
          (m) => {
            m.k = PAINT;
            m.x = BLADE;
            m.col(0.05);
            propB(m, T, e, b);
          },
          'steel',
          { g: 50 + g, m: 14, name: 'blade' },
        );
      yield;
      return;
    }
    /* cowls: outside the loft, inside the throat, three sectors */
    const O = curve(OUT.filter((_, i) => !(i & 1)), OUT.filter((_, i) => i & 1)),
      I = curve([0, 0.03, 0.09, 0.18, 0.3, 0.6, 1], [0.86, 0.812, 0.8, 0.812, 0.835, 0.74, 0.742]),
      f = (u, v) => {
        const a = v * TAU,
          s = clamp(u, 0, 1);
        X = x + Math.sin(a) * O(s) * R;
        Y = y + Math.cos(a) * O(s) * R;
        Z = z + s * len - Math.cos(a) * R * 0.045 * Math.max(0, 1 - s * 4) + (T.chev && s > 0.999 ? ((Math.round(v * 32) & 1 ? 0.09 : -0.06) * len) * 0.55 : 0);
      },
      K = [0, 0.16, 0.5, 1];
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        add(
          (m) =>
            plate(m, {
              f,
              U: [K[i], K[i + 1]],
              V: [k / 3 + 1 / 6, (k + 1) / 3 + 1 / 6],
              nu: i === 0 ? 5 : 4,
              nv: 10,
              ju: [i ? (v) => (jag(v * 18, i * 9 + g) * 0.05) / len : () => 0, i < 2 ? (v) => (jag(v * 18, (i + 1) * 9 + g) * 0.05) / len : () => 0],
              d: (u) => Math.max(0.03, (O(clamp(u, 0, 1)) - I(clamp(u, 0, 1))) * R * (u < 0.02 ? 0.4 : 1)),
              x: COWL,
              xf: (u) => (u < 0.035 ? LIP : COWL),
              c: (u, v) => ((cr = u), (cg = v - Math.floor(v)), (cb = 0)),
              in: { k: PAINT, x: LINER, c: [0.55, 0.56, 0.57] },
              e: [0.3, 0.31, 0.31],
            }),
          'paint',
          { g, ex: 1, m: E * 0.035, name: 'cowl' },
        );
      }
    yield;
    const zf = z + len * 0.3,
      F = e[5];
    add(
      (m) => {
        m.k = PAINT;
        m.x = SPIN;
        m.rev(x, y, [zf - 0.42 * F, 0.004, zf - 0.38 * F, 0.075 * F, zf - 0.24 * F, 0.17 * F, zf - 0.04 * F, 0.262 * F, zf + 0.16 * F, 0.3 * F], 14, { par: 1 });
        m.k = GUTS;
        lin3(0.3);
        m.x = 0;
        m.rev(x, y, [zf + 0.16 * F, 0.3 * F, zf + 0.3 * F, 0.3 * F, zf + 0.32 * F, 0.02], 14);
      },
      'steel',
      { g, m: E * 0.1, name: 'fan' },
    );
    const nB = T.k === 'biz' ? 16 : 20,
      full = new Mesh(4096);
    full.k = PAINT;
    fanB(full, e, nB, 3, FAN - TURN);
    const per = full.n / nB;
    for (let b = 0; b < 5; b++)
      add(
        (m) => {
          const i0 = Math.round((b * nB) / 5) * per,
            i1 = Math.round(((b + 1) * nB) / 5) * per;
          m.k = PAINT;
          m.x = FAN;
          m.copy(full, i0, i1);
        },
        'steel',
        { g, m: E * 0.02, name: 'blade' },
      );
    yield;
    /* the core with its plumbing, the hot end, the cone */
    const c0 = z + len * 0.42;
    add(
      (m) => {
        m.k = GUTS;
        lin3(0.24, 0.24, 0.25);
        const r = R * 0.42;
        m.rev(x, y, [c0, 0.02, c0 + 0.01, r * 0.9, c0 + len * 0.1, r, c0 + len * 0.11, r * 0.86, c0 + len * 0.3, r * 0.92, c0 + len * 0.31, r * 0.02], 16);
        lin3(0.42, 0.4, 0.36);
        for (const q of [0.03, 0.15, 0.24]) m.rev(x, y, [c0 + len * q, r * 0.8, c0 + len * q, r * 1.06, c0 + len * (q + 0.018), r * 1.06, c0 + len * (q + 0.018), r * 0.8], 16);
        for (let k = 0; k < 9; k++) {
          const a = k * 0.7 + (k % 3) * 0.2,
            q = r * 1.03;
          k % 2 ? lin3(0.5, 0.42, 0.26) : lin3(0.3, 0.31, 0.33);
          m.bar([x + Math.sin(a) * q, y + Math.cos(a) * q, c0 + len * 0.04], [x + Math.sin(a + 0.35) * q, y + Math.cos(a + 0.35) * q, c0 + len * 0.27], R * 0.022, R * 0.022, 5);
        }
        lin3(0.13, 0.14, 0.15);
        m.box(x, y - r * 1.05, c0 + len * 0.13, r * 0.7, r * 0.34, len * 0.14);
      },
      'dark',
      { g, m: E * 0.46, name: 'core', cap: 4096 },
    );
    add(
      (m) => {
        m.k = PAINT;
        m.x = HOT;
        m.col(0.42, 0.41, 0.4);
        const r0 = [z + len * 0.7, R * 0.02, z + len * 0.71, R * 0.6, z + len * 0.86, R * 0.575, z + len * 1.05, R * 0.47, z + len * 1.2, R * 0.37, z + len * 1.19, R * 0.33, z + len * 0.95, R * 0.4, z + len * 0.94, R * 0.02];
        m.rev(x, y, r0, 16);
      },
      'steel',
      { g, m: E * 0.14, name: 'core' },
    );
    add(
      (m) => {
        m.k = PAINT;
        m.x = HOT;
        m.col(0.3, 0.25, 0.2);
        m.rev(x, y, [z + len * 0.96, R * 0.02, z + len * 0.97, R * 0.3, z + len * 1.12, R * 0.26, z + len * 1.24, R * 0.215, z + len * 1.42, R * 0.03], 12);
      },
      'steel',
      { g, m: E * 0.03, name: 'core' },
    );
    yield;
  };
  /* one blade of a propeller */
  const propB = (m, T, e, b) => {
    const [x, y, z] = e,
      a = (b / 6) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    m.grid(
      (u, v) => {
        const r = mix(0.14, 1, u) * T.props,
          q = (1 + Math.cos(v * TAU)) / 2 - 0.4,
          w = 0.34 * Math.sin(Math.min(1, 0.25 + u) * PI * 0.62) * (u > 0.94 ? 1 - (u - 0.94) * 6 : 1),
          tw = mix(20, 64, u) * DEG,
          h = (v < 0.5 ? 1 : -1) * thick(q + 0.4) * 0.1 * w,
          p = q * w * Math.sin(tw) + h * Math.cos(tw);
        X = x + s * r + c * p;
        Y = y + c * r - s * p;
        Z = z - 0.2 - q * w * Math.cos(tw) + h * Math.sin(tw);
      },
      7,
      8,
      {},
    );
  };
  const h01 = (i) => {
    const v = Math.sin(i * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  /* ---------- helicopters in pieces ---------- */
  const shell = function* (T, add, Z0, nc, o = {}) {
    const f = (z, th) => bodyP(T, z, th),
      ring = Z0.map((_, i) => (i === 0 || i === Z0.length - 1 ? () => 0 : (th) => jag((th - Math.floor(th / TAU) * TAU) * T.D * 0.5, i * 3) * 0.05));
    for (let i = 0; i < Z0.length - 1; i++) {
      const n = typeof nc === 'function' ? nc(i) : nc;
      for (let k = 0; k < n; k++)
        add(
          (m) =>
            plate(m, {
              f,
              U: [Z0[i], Z0[i + 1]],
              V: [((k - 0.5) / n) * TAU, ((k + 0.5) / n) * TAU],
              nu: i === 0 ? 6 : 3,
              tip: i === 0,
              nv: Math.round(30 / n),
              ju: [ring[i], ring[i + 1]],
              d: 0.03,
              x: HB,
              c: () => lin3(1),
              in: { k: SKIN, c: [0.3, 0.31, 0.32] },
              ribs: i === 0 ? null : { n: 2, w: 0.04, h: 0.045, len: Z0[i + 1] - Z0[i], s: 2, sw: 0.05 },
            }),
          'paint',
          { g: o.g ? o.g(i) : 1, ex: 1, m: ((Z0[i + 1] - Z0[i]) * T.D * 3) / n * 9, name: i === 0 ? 'nose' : 'hull' },
        );
      yield;
    }
  };
  /* the blades and the hub; turned to where they were when it was struck */
  const rotorP = (T, add, r, q) => {
    const all = new Mesh(8192);
    all.k = PAINT;
    rotorM(all, r, 0);
    /* hub first, then n equal blades */
    let i0 = 0;
    while (i0 < all.n && (all.X[i0] & 31) !== BLADE) i0++;
    const per = (all.n - i0) / r[4],
      cp = (m, a, b, x) => {
        m.k = PAINT;
        m.x = x;
        m.copy(all, a, b);
      };
    add((m) => cp(m, 0, i0, LEG), 'steel', { g: 6 + q, m: T.mass * 0.05, name: 'hub' });
    for (let b = 0; b < r[4]; b++) add((m) => cp(m, i0 + b * per, i0 + (b + 1) * per, BLADE), 'steel', { g: 20 + q * 5 + b, m: T.mass * 0.016, name: 'blade' });
  };
  const seat2 = (add, x, y, z, g, n = 1, c = [0.08, 0.09, 0.11]) =>
    add(
      (m) => {
        m.k = CLOTH;
        for (let k = 0; k < n; k++) {
          lin3(...c);
          m.box(x + k * 0.52, y + 0.36, z, 0.46, 0.13, 0.46, 0.94);
          m.box(x + k * 0.52, y + 0.76, z + 0.24, 0.45, 0.72, 0.1, 0.78, 0.13);
          m.k = SKIN;
          lin3(0.3);
          m.box(x + k * 0.52, y + 0.15, z + 0.03, 0.34, 0.3, 0.34);
          m.k = CLOTH;
        }
      },
      'cloth',
      { g, m: 24 * n, name: 'seat' },
    );
  const lightP = function* (T, add) {
    yield* shell(T, add, [-3.2, -2.55, -1.55, -0.55, 0.45, 1.45, 2.4, 3.5, 4.8, 6.1], (i) => (i < 6 ? 6 : 3), { g: (i) => (i < 6 ? 1 : 2) });
    /* everything round the hull that is one part each: taken from the model for near by */
    const A = new Mesh(16384);
    A.k = PAINT;
    lightM(A, T, 0);
    yield;
    const pick = (f, kind, o) =>
      add(
        (m) => {
          m.k = PAINT;
          for (let i = 0; i < A.n; i += 3) {
            const x = (A.P[i * 3] + A.P[i * 3 + 3] + A.P[i * 3 + 6]) / 3,
              y = (A.P[i * 3 + 1] + A.P[i * 3 + 4] + A.P[i * 3 + 7]) / 3,
              z = (A.P[i * 3 + 2] + A.P[i * 3 + 5] + A.P[i * 3 + 8]) / 3;
            if (A.X[i] < 32 && f(x, y, z, A.X[i])) {
              m.x = A.X[i];
              m.copy(A, i, i + 3);
            }
          }
        },
        kind,
        { cap: 4096, ...o },
      );
    const body = (x, y, z) => {
      if (z > 6.12) return false;
      bodyP(T, clamp(z, T.z0, T.z1), Math.atan2(x, y - (T.f[0](z) + T.f[1](z)) / 2));
      return Math.hypot(x - X, y - Y) < 0.012;
    };
    pick((x, y, z, k) => !body(x, y, z) && y > 1.02 && z < 3 && k !== LEG && Math.abs(x) < 0.75, 'skin', { g: 3, ex: 1, m: 90, name: 'cowl' });
    pick((x, y, z, k) => k !== LEG && z > 4.95 && Math.abs(x) < 0.6 && !body(x, y, z), 'skin', { g: 4, ex: 1, m: 70, name: 'fin' });
    for (const s of [-1, 1]) {
      pick((x, y, z) => x * s > 0.02 && z > 4.3 && z < 5.95 && (Math.abs(x) >= 0.6 || (y > 0.7 && y < 0.88 && z < 5.2 && !body(x, y, z))), 'skin', { g: 4, ex: 1, m: 22, name: 'stab' });
      pick((x, y, z, k) => x * s > 0 && y < -1.0 && !body(x, y, z) && (k === LEG || k === HB || k === PLAIN) && Math.abs(z) < 2.6 && Math.hypot(x, z + 2) > 0.4, 'steel', { g: 5, m: 30, name: 'skid' });
    }
    pick((x, y, z, k) => k === LEG && y > 1.4 && Math.abs(x) < 0.3 && Math.abs(z) < 0.4, 'steel', { g: 6, m: 120, name: 'mast' });
    pick((x, y, z, k) => Math.hypot(x, z + 2) <= 0.42 && y < -0.98 && (k === PLAIN || k === LAMP), 'dark', { g: 1, m: 40, name: 'ball' });
    yield;
    for (const z of [-1.6, -0.1])
      add(
        (m) => {
          m.k = SKIN;
          lin3(0.33);
          m.box(0, -0.72, z + 0.1, 1.55, 0.06, 1.46);
          lin3(0.4, 0.43, 0.24);
          for (const q of [-0.5, 0, 0.5]) m.box(0, -0.83, z + 0.1 + q, 1.4, 0.16, 0.05);
        },
        'skin',
        { g: 1, m: 60, name: 'floor' },
      );
    add(
      (m) => {
        m.k = GUTS;
        lin3(0.05);
        m.box(0, -0.12, -2.3, 1.0, 0.55, 0.3, 0.8, -0.08);
        m.box(0, -0.5, -1.85, 0.3, 0.4, 0.9);
      },
      'dark',
      { g: 1, m: 60, name: 'deck' },
    );
    for (const s of [-1, 1]) {
      seat2(add, s * 0.44, -0.69, -1.25, 1);
      seat2(add, s * 0.44, -0.69, 0.35, 1);
      add(
        (m) => {
          m.k = GUTS;
          lin3(0.26, 0.25, 0.24);
          m.rev(s * 0.27, 1.32, [0.5, 0.02, 0.52, 0.15, 1.0, 0.18, 1.02, 0.13, 1.75, 0.15, 1.76, 0.02], 10);
        },
        'dark',
        { g: 3, m: 115, name: 'core' },
      );
    }
    add(
      (m) => {
        m.k = GUTS;
        lin3(0.36, 0.37, 0.38);
        m.box(0, 1.32, 0.02, 0.6, 0.5, 0.7, 0.7);
      },
      'steel',
      { g: 3, m: 140, name: 'box' },
    );
    rotorP(T, add, T.rot[0], 0);
    yield;
  };
  const twinP = function* (T, add) {
    yield* shell(T, add, [-8.05, -7.35, -6.3, -5.2, -4, -2.7, -1.4, -0.1, 1.2, 2.5, 3.8, 5.1, 6.4, 7.5, 8.15], (i) => (i === 0 ? 4 : 8), { g: (i) => 1 + ((i / 5) | 0) });
    const A = new Mesh(16384);
    A.k = PAINT;
    twinM(A, T, 0);
    const pick = (f, kind, o) =>
      add(
        (m) => {
          m.k = PAINT;
          for (let i = 0; i < A.n; i += 3) {
            const x = (A.P[i * 3] + A.P[i * 3 + 3] + A.P[i * 3 + 6]) / 3,
              y = (A.P[i * 3 + 1] + A.P[i * 3 + 4] + A.P[i * 3 + 7]) / 3,
              z = (A.P[i * 3 + 2] + A.P[i * 3 + 5] + A.P[i * 3 + 8]) / 3;
            if (A.X[i] < 32 && f(x, y, z, A.X[i])) {
              m.x = A.X[i];
              m.copy(A, i, i + 3);
            }
          }
        },
        kind,
        { cap: 4096, ...o },
      );
    const body = (x, y, z) => {
      const c = (T.f[0](z) + T.f[1](z)) / 2;
      let th = Math.atan2(x, y - c);
      bodyP(T, z, th);
      return Math.abs(Math.hypot(x, y - c) - Math.hypot(X, Y - c)) < 0.02;
    };
    for (const [a, b, g] of [[0.7, 1.5, 3], [1.5, 2.4, 3]]) pick((x, y, z, k) => k === HB && z < -3 && Math.abs(x) < 0.8 && y > a && y <= b && !body(x, y, z), 'skin', { g, ex: 1, m: 160, name: 'tower' });
    for (const [a, b] of [[0.7, 1.7], [1.7, 2.8], [2.8, 4.2]]) pick((x, y, z, k) => k === HB && z > 3.5 && Math.abs(x) < 0.9 && y > a && y <= b && !body(x, y, z), 'skin', { g: 4, ex: 1, m: 170, name: 'tower' });
    for (const s of [-1, 1]) {
      for (const [a, b] of [[-5.1, -1.7], [-1.7, 1.6], [1.6, 5]]) pick((x, y, z, k) => k === HB && x * s > 0.5 && y < -0.3 && z > a && z <= b && !body(x, y, z), 'skin', { g: 2, ex: 1, m: 380, name: 'tank' });
      pick((x, y, z, k) => x * s > 0.7 && y > 1.2 && z > 3.9 && k !== HB, 'dark', { g: 4, ex: 1, m: 600, name: 'engine' });
      for (const z0 of [-3.7, 4.5]) pick((x, y, z, k) => x * s > 0.9 && y < -1.2 && Math.abs(z - z0) < 0.7 && (k === LEG || k === TYRE), 'steel', { g: 5, m: 90, name: 'gear' });
    }
    for (const r of T.rot) pick((x, y, z, k) => k === LEG && Math.abs(x) < 0.3 && Math.abs(z - r[2]) < 0.4 && y > 1.3, 'steel', { g: r[2] < 0 ? 3 : 4, m: 500, name: 'mast' });
    yield;
    for (let i = 0; i < 6; i++) {
      const z = -5.6 + i * 1.75;
      add(
        (m) => {
          m.k = SKIN;
          lin3(0.3, 0.31, 0.3);
          m.box(0, -0.86, z, 2.2, 0.06, 1.73);
          lin3(0.4, 0.43, 0.24);
          for (const q of [-0.5, 0, 0.5]) m.box(0, -1.0, z + q, 1.9, 0.22, 0.06);
        },
        'skin',
        { g: 2, m: 130, name: 'floor' },
      );
      if (i > 0)
        for (const s of [-1, 1])
          add(
            (m) => {
              /* folding benches, red webbing */
              m.k = CLOTH;
              lin3(0.42, 0.07, 0.04);
              m.box(s * 0.86, -0.42, z, 0.42, 0.05, 1.6);
              m.box(s * 1.06, -0.02, z, 0.05, 0.7, 1.6);
              m.k = SKIN;
              lin3(0.4);
              m.box(s * 0.7, -0.63, z - 0.6, 0.04, 0.4, 0.04);
              m.box(s * 0.7, -0.63, z + 0.6, 0.04, 0.4, 0.04);
            },
            'cloth',
            { g: 2, m: 40, name: 'seat' },
          );
    }
    add(
      (m) => {
        m.k = GUTS;
        lin3(0.05);
        m.box(0, -0.1, -7.05, 1.4, 0.55, 0.3, 0.85, -0.08);
        m.box(0, -0.55, -6.6, 0.4, 0.4, 0.9);
      },
      'dark',
      { g: 1, m: 200, name: 'deck' },
    );
    for (const s of [-1, 1]) seat2(add, s * 0.55, -0.83, -6.05, 1);
    T.rot.forEach((r, q) => rotorP(T, add, r, q));
    yield;
  };
  /* ---------- the kits: made in the background, a few milliseconds at a time ---------- */
  const jobs = new Map();
  let owe = 0;
  const make1 = function* (T) {
    const P = yield* shop(T);
    /* lift goes with the area of the wing, the tail trims it */
    let A = 0;
    for (const p of P) if (p.lf > 1e-3) A += p.lf;
    for (const p of P) if (p.lf > 1e-3) p.lf /= A;
    yield;
    const K = yield* Br.kitJob(P, { mass: T.mass, name: T.k, gap: 0.09, ao: 0, seed: 11, sec: T.D * 1.15 });
    trim(K);
    T.kit = K;
    return K;
  };
  /* centre of lift over centre of weight: the tailplane carries the rest */
  const trim = (K) => {
    let M = 0,
      Z0 = 0,
      zw = 0,
      zt = 0,
      At = 0;
    for (let i = 0; i < K.n; i++) {
      M += K.m[i];
      Z0 += K.m[i] * K.c[i * 3 + 2];
      zw += K.lf[i] > 1e-5 ? K.lf[i] * K.c[i * 3 + 2] : 0;
      if (K.nm[i] === 'stab') {
        At += K.ar[i * 3 + 1];
        zt += K.ar[i * 3 + 1] * K.c[i * 3 + 2];
      }
    }
    K.cz = Z0 / M;
    if (!At) return;
    zt /= At;
    const t = clamp((zw - K.cz) / (zw - zt), -0.4, 0.4);
    for (let i = 0; i < K.n; i++) K.lf[i] = K.nm[i] === 'stab' ? (t * K.ar[i * 3 + 1]) / At : K.lf[i] * (1 - t);
    K.trim = t;
  };
  Ft.kit = (T, now) => {
    if (T.kit) return T.kit;
    let j = jobs.get(T);
    if (!j) jobs.set(T, (j = make1(T)));
    const t = performance.now(),
      lim = S.wreck || G.phys > 5 ? 0.4 : 2.5;
    /* one step of the work may take ten times its share. It pays that back in the pictures after it, so nothing piles up in the seconds of a crash */
    if (!now && owe > 0) {
      owe -= lim;
      return null;
    }
    let u = 0;
    do {
      const r = j.next();
      if (r.done) {
        jobs.delete(T);
        owe = 0;
        return T.kit;
      }
      u = performance.now() - t;
    } while (now || u < lim);
    owe = u - lim;
    return null;
  };
  /* ================= paint ================= */
  /* six airlines that do not exist: body, main colour, second colour, lettering */
  const LV = [
    ['KAZE AIR', '#eef0f1', '#12397d', '#4fa3d9', '#12397d'],
    ['NORDVIK', '#c9ced1', '#0f5f66', '#e8b23a', '#0d4a50'],
    ['SOLANA', '#f1ece2', '#c8321f', '#f08c1e', '#a92616'],
    ['MERIDIA CARGO', '#e9ebec', '#17243f', '#b9c4cf', '#17243f'],
    ['JADE PACIFIC', '#f0f2ef', '#0b5a41', '#5bb58c', '#0b5a41'],
    ['AURELIA', '#2a1836', '#1a0e24', '#d2a544', '#dcb968'],
  ];
  /* and seven more; they borrow the pattern of one of the first six (two further on), but no colour and no sign */
  const LW = [
    ['SORA JET', '#f4f5f3', '#d93a6e', '#2b3a67', '#2b3a67'],
    ['GULFSTAR', '#f3efe6', '#7c1433', '#b8934a', '#7c1433'],
    ['POLARIS', '#e7edf1', '#12467e', '#d8322a', '#12467e'],
    ['TITAN FREIGHT', '#e2b62e', '#1d1d1f', '#c8321f', '#1d1d1f'],
    ['VERDE SUR', '#f1f2ea', '#2c7440', '#f0b323', '#2c7440'],
    ['NOCTURNE', '#1b1d22', '#0c0d10', '#8f9aa8', '#c9d1da'],
    ['DAWN AIRLIFT', '#7b8388', '#6d757a', '#646c71', '#40474c'],
  ];
  const HV = [
    ['CITY NEWS', '#eceeed', '#174f9e', '#e23b2e', '#174f9e'],
    ['FIRE RESCUE', '#f3f1ec', '#b8201a', '#f2c230', '#b8201a'],
    ['POLICE', '#dfe5ea', '#1d3a80', '#e8b21c', '#f1f3f4'],
    ['SKYLINE TOURS', '#1f2326', '#d29a17', '#f2f2ee', '#f2f2ee'],
    ['AIR MEDIC', '#f2f4f2', '#1f7d50', '#d8321f', '#1f7d50'],
    ['COAST RESCUE', '#f1f1ee', '#e2561a', '#1b2a4a', '#f4f4f0'],
  ];
  const REG = ['JA872K', 'JA319V', 'LN-RKO', 'LN-FJD', 'EC-SLN', 'EC-MQT', 'HP-1804M', 'HP-1799M', 'B-18657', 'B-16712', '9H-AUR', '9H-ELA', 'JA787K', 'JA652V', 'LN-TOR', 'EC-NAR'];
  let tFt = null;
  const atlas = () => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 2048;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 2048);
    g.fillStyle = g.strokeStyle = '#fff';
    g.textBaseline = 'middle';
    LV.forEach((l, i) => {
      /* lettering, 96 high */
      g.font = `${i === 2 || i === 4 ? 'italic ' : ''}${[700, 600, 800, 900, 600, 500][i]} ${i === 3 ? 70 : 82}px ${['Arial', 'Helvetica', 'Verdana', 'Arial Black, Arial', 'Georgia', 'Georgia'][i]}, sans-serif`;
      if ('letterSpacing' in g) g.letterSpacing = ['4px', '10px', '2px', '0px', '1px', '16px'][i];
      g.fillText(l[0], 6, i * 96 + 50, 1010);
    });
    if ('letterSpacing' in g) g.letterSpacing = '1px';
    REG.forEach((r, i) => {
      g.font = '700 40px Arial, sans-serif';
      g.fillText(r, (i % 4) * 256 + 6, 600 + ((i / 4) | 0) * 48, 246);
    });
    HV.forEach((l, i) => {
      g.font = '800 72px Arial, Helvetica, sans-serif';
      g.fillText(l[0], 6, 1024 + i * 96 + 50, 1010);
    });
    LW.forEach((l, i) => {
      g.font = `${[800, 500, 700, 900, 600, 400, 700][i]} ${i === 3 ? 74 : 80}px ${['Verdana', 'Georgia', 'Arial', 'Arial Black, Arial', 'Helvetica', 'Georgia', 'Arial'][i]}, sans-serif`;
      if ('letterSpacing' in g) g.letterSpacing = ['0px', '10px', '8px', '0px', '3px', '14px', '6px'][i];
      g.fillText(l[0], 1030, i * 96 + 50, 1000);
    });
    if ('letterSpacing' in g) g.letterSpacing = '1px';
    /* the signs on the fins, 170 wide */
    const at = (i, f) => {
      g.save();
      g.translate((i > 5 ? 1024 + (i - 6) * 146 + 85 - 12 : i * 170 + 85), 912);
      g.beginPath();
      f();
      g.restore();
    };
    g.lineCap = 'round';
    at(0, () => {
      for (const [r, w, a, b] of [[62, 13, 2.6, 5.7], [42, 11, 2.9, 6.1], [23, 9, 3.2, 6.6]]) {
        g.lineWidth = w;
        g.beginPath();
        g.arc(-4, 14, r, a, b);
        g.stroke();
      }
    });
    at(1, () => {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU,
          r = k % 2 ? 17 : k % 4 ? 38 : 74;
        g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
      g.fill();
    });
    at(2, () => {
      g.arc(0, 18, 34, PI, 0);
      g.fill();
      for (let k = 0; k < 7; k++) {
        const a = PI + (PI * (k + 0.5)) / 7;
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(Math.cos(a) * 46, 18 + Math.sin(a) * 46);
        g.lineTo(Math.cos(a) * 72, 18 + Math.sin(a) * 72);
        g.stroke();
      }
    });
    at(3, () => {
      g.lineWidth = 8;
      for (const w of [60, 34, 8]) {
        g.beginPath();
        g.ellipse(0, 0, w, 60, 0, 0, TAU);
        g.stroke();
      }
      for (const y of [-26, 26]) {
        g.beginPath();
        g.moveTo(-54, y);
        g.lineTo(54, y);
        g.stroke();
      }
    });
    at(4, () => {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, 66);
        g.quadraticCurveTo(s * 78, 20, s * 30, -64);
        g.quadraticCurveTo(s * 34, 4, 0, 66);
        g.fill();
      }
    });
    at(5, () => {
      g.arc(0, 0, 60, 0.5, TAU - 0.9);
      g.arc(20, -8, 46, TAU - 0.9, 0.5, true);
      g.fill();
      g.beginPath();
      g.arc(34, -10, 13, 0, TAU);
      g.fill();
    });
    /* the seven further ones: a bird of two strokes, a falling star, an arrow to the north, a T in a ring, a leaf, a moon behind bars, three rays */
    at(6, () => {
      g.lineWidth = 13;
      for (const [y, w] of [[-14, 58], [20, 40]]) {
        g.beginPath();
        g.moveTo(-w, y - 18);
        g.quadraticCurveTo(-w * 0.35, y - 16, 0, y + 14);
        g.quadraticCurveTo(w * 0.35, y - 16, w, y - 18);
        g.stroke();
      }
    });
    at(7, () => {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU,
          r = k % 2 ? 18 : 44;
        g.lineTo(14 + Math.sin(a) * r, -14 - Math.cos(a) * r);
      }
      g.fill();
      g.lineWidth = 7;
      for (const d of [0, 18, 36]) {
        g.beginPath();
        g.moveTo(-14 - d * 0.3, 6 + d * 0.9);
        g.lineTo(-58 + d * 0.5, 44 + d * 0.6);
        g.stroke();
      }
    });
    at(8, () => {
      g.moveTo(0, -66);
      g.lineTo(38, 58);
      g.lineTo(0, 34);
      g.lineTo(-38, 58);
      g.fill();
    });
    at(9, () => {
      g.lineWidth = 11;
      g.arc(0, 0, 54, 0, TAU);
      g.stroke();
      g.fillRect(-32, -32, 64, 16);
      g.fillRect(-9, -32, 18, 66);
    });
    at(10, () => {
      g.moveTo(-34, 56);
      g.quadraticCurveTo(-60, -40, 40, -60);
      g.quadraticCurveTo(58, 40, -34, 56);
      g.fill();
    });
    at(11, () => {
      g.arc(0, 0, 54, 0, TAU);
      g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      for (const y of [4, 24, 44]) g.rect(-70, y, 140, 8);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    });
    at(12, () => {
      g.lineWidth = 12;
      for (const a of [-0.6, 0, 0.6]) {
        g.beginPath();
        g.moveTo(Math.sin(a) * 26, 30 - Math.cos(a) * 26);
        g.lineTo(Math.sin(a) * 84, 30 - Math.cos(a) * 84);
        g.stroke();
      }
      g.beginPath();
      g.arc(0, 42, 20, PI, 0);
      g.fill();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.flipY = false;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  /* what the corner shader hands on, and the paint itself. a is what the corner carries: a colour, or for wings and engines the place
     along the chord and the span */
  const PV = `uniform vec3 uLv[76];flat varying vec4 vI;flat varying vec3 vB0,vB1,vB2,vB3,vSl;
void dressV(vec4 i,vec4 q){vI=i;int k=int(i.x+.5)*4;vB0=uLv[k];vB1=uLv[k+1];vB2=uLv[k+2];vB3=uLv[k+3];q.xyz=-q.xyz;vec3 s=uSunQ;vSl=s+2.*cross(q.xyz,cross(q.xyz,s)+q.w*s);}
`;
  /* the floodlights over the aprons of the airport */
  const PF = (Ax.glow || 'float glowA(vec3 p){return 0.;}') + `
vec3 apron(vec3 a,vec3 n){if(uNt<.2||vP.y>60.)return vec3(0.);float r=glowA(vP);return a*vec3(1.,.9,.74)*uNt*uNt*(r*(.08+.15*max(n.y,0.)+.07*(1.-abs(n.y)))+.006);}
uniform sampler2D tFt;uniform vec4 uTy,uTz,uTw,uTu,uCk,uDr,uEm,uSw[5];flat varying vec4 vI;flat varying vec3 vB0,vB1,vB2,vB3,vSl;
float sf=1.;
float bxr(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float ins(float d,float px){return clamp(.5-d/px,0.,1.);}
float lin(float d,float w,float px){return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px);}
/* u, v: place in the field, o, e: field in the atlas, w: its size in metres. Read along the slope, so it stays sharp when seen from the front */
float ink(vec2 v,vec2 o,vec2 e,vec2 w,float sd){vec2 k=e/w*vec2(sd,-1.),a=vec2(gx.z,gx.y)*k,b=vec2(gy.z,gy.y)*k;float i=textureGrad(tFt,o+v*e,a,b).r,s=clamp(.13+length(max(abs(a),abs(b)))*90.,.13,.5);return smoothstep(.5-s,.5+s,i*1.06);}
/* which of the six patterns, and where the name stands in the atlas */
float pat(){return vI.x>11.5?mod(floor(vI.x+.5)-10.,6.):vI.x;}
/* the pattern of the hull: t from nose to tail, h height in hulls */
vec3 coat(vec3 q,float t,float h,float px){float li=pat(),D=uTy.y,L=uTy.x*2.;vec3 a=vB0;
 if(li<.5){float d=q.z-(.2*L+q.y*1.05-.13*L*pow(max(.12-h,0.)*1.6,1.7));a=mix(a,vB2,ins(abs(d+.03*L)-.008*L,px));a=mix(a,vB1,ins(-d,px));}
 else if(li<1.5){float b=-.2+1.05*pow(max(t-.6,0.)*2.5,1.7),d=(h-b)*D;a=mix(a,vB2,ins(abs(d-.035*D)-.012*D,px));a=mix(a,vB1,ins(d,px));}
 else if(li<2.5){float c=-.13+.85*pow(max(t-.62,0.)*2.63,2.),d=(h-c)*D;a=mix(a,vB1,ins(abs(d)-.05*D,px));a=mix(a,vB2,ins(abs(d-.085*D)-.016*D,px));a=mix(a,vB1,ins(-(q.z-(.33*L+q.y*.9)),px));}
 else if(li<3.5){float b=-.05-.62*pow(clamp(1.-t*13.,0.,1.),1.6)+.8*pow(max(t-.8,0.)*5.,1.6);a=mix(a,vB1,ins((h-b)*D,px));a=mix(a,vB2,ins(abs((h-b)*D-.05*D)-.012*D,px));}
 else if(li<4.5){float d=q.z-q.y*1.1-.17*L;a=mix(a,vB2,ins(-d,px)*ins(d-.03*L,px));a=mix(a,mix(vB1,vB2,.45),ins(-(d-.042*L),px)*ins(d-.085*L,px));a=mix(a,vB1,ins(-(d-.097*L),px));}
 else{float c=-.06-.12*cos(t*4.2)+.7*pow(max(t-.7,0.)*3.3,2.),d=(h-c)*D;a=mix(a,vB1,ins(d,px));a=mix(a,vB2,ins(abs(d)-.013*D,px));}
 return a;}
/* ---------- helicopters: glass, doors and colours in side view */
void paintH(vec3 q,vec3 m,float k,float px,inout vec3 a,inout float ro,inout float mt,inout float gl,inout vec3 em){
 vec3 c=a;float x=abs(q.x),z=q.z,y=q.y,tw=step(.5,uTy.w),fine=smoothstep(.05,.012,px),g=0.,ln=0.,fr=0.;
 if(k>19.5&&k<20.5){a=vB0;
  if(tw<.5){float top=y-.98-.06*(z+1.);
   /* livery: a sweep from the nose under the doors up to the boom */
   float d=y+.42-.0*z-.5*smoothstep(1.,4.5,z)*1.3-.35*smoothstep(-1.8,-3.2,z)*-1.;a=mix(a,vB1,ins(d,px));a=mix(a,vB2,ins(abs(d-.07)-.028,px));a=mix(a,vB1,ins(.05-(z-4.6-.5*(y-.8)),px));
   if(y>1.3&&z<3.2)a=vB1;
   /* windscreen in two halves, chin windows, doors with their own glass */
   float lw=-.36+.16*smoothstep(-2.3,-3.,z)*0.;float w1=max(max(lw-y,y-1.02),max(-3.08-z,z+1.32+.42*(y-.2)));w1=max(w1,.045-x);float w2=max(max(-.88-y,y+.5),max(-2.86-z,z+2.2+.3*y*.0));w2=max(w2,.1-x);
   float w3=bxr(vec2(z+.62+.16*(y-.3)*step(0.,.3-z),y-.36),vec2(.5,.52),.12),w4=bxr(vec2(z-.62,y-.38),vec2(.52,.48),.14),w5=bxr(vec2(z-1.42,y-.5),vec2(.17,.3),.1);
   float side=step(.55,x);float w=min(min(w1,w2),max(min(min(w3,w4),w5),-side+.5));g=ins(w,px)*step(z,2.);fr=ins(abs(w-.035)-.02,px)*step(z,2.);
   float d1=bxr(vec2(z+.62,y-.0),vec2(.6,.98),.14),d2=bxr(vec2(z-.64,y-.0),vec2(.6,.96),.1);ln=max(lin(d1,.009,px),lin(d2,.009,px))*side;ln=max(ln,ins(bxr(vec2(z+.2,y+.28),vec2(.08,.025),.02),px)*side);ln=max(ln,lin(z-2.5,.006,px));ln=max(ln,lin(z-4.4,.006,px)*.6);
   /* cooling grilles on the cowling */if(y>1.32&&z>.4&&z<1.6){float s=step(.5,fract(z*11.));a=mix(a,vec3(.02),.75*s*fine*step(.3,x));}
   float H=.36,W=H*10.667,u=(z-2.05)/W;if(q.x>0.)u=1.-u;vec2 v=vec2(u,(.82+H*.5-y)/H);H=.34;if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.&&x>.08)a=mix(a,z>4.4?vB0:vB3,ink(v,vec2(0.,(1024.+floor(vI.x-5.5)*96.)/2048.),vec2(.5,.046875),vec2(W,H),q.x<0.?1.:-1.));
  }else{float d=y+.62;a=mix(a,vB1,ins(abs(d-.55)-.42,px)*step(-6.4,z+0.*y));a=mix(a,vB1,ins(-(z-4.4-.6*(y-1.5)),px)*step(1.25,y));a=mix(a,vB1,step(y,2.4)*step(1.22,y)*step(z,0.));
   float w1=max(max(-.42-y,y-.72),max(-7.98-z,z+6.45+.35*(y)));w1=max(w1,.05-x);w1=max(w1,.045-abs(x-.62));float w2=max(max(-1.02-y,y+.56),max(-7.8-z,z+7.0));w2=max(w2,.12-x);float w3=bxr(vec2(z+5.95,y-.12),vec2(.36,.42),.1);
   float f=(z+3.55)/1.72,i=floor(f+.5);float w4=length(vec2((f-i)*1.72,y-.32))-.235;w4=max(w4,max(-.5-i,i-4.5));float side=step(.8,x);float w=min(min(w1,w2),max(min(w3,w4),.5-side));g=ins(w,px);fr=ins(abs(w-.04)-.024,px);
   float d1=bxr(vec2(z+4.75,y+.12),vec2(.44,.92),.1)*step(0.,q.x)+9.*step(q.x,0.);ln=lin(d1,.012,px);ln=max(ln,lin(fract(z/1.9+.2)*1.9-.95,.006,px)*.5);ln=max(ln,lin(y-1.0,.005,px)*.5*side);ln=max(ln,lin(z-5.2,.01,px)*step(y,.9));
   float H=.62,W=H*10.667,u=(z+3.1)/W;if(q.x>0.)u=1.-u;vec2 v=vec2(u,(-.12+H*.5-y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.&&side>.5)a=mix(a,vB3,ink(v,vec2(0.,(1024.+floor(vI.x-5.5)*96.)/2048.),vec2(.5,.046875),vec2(W,H),q.x<0.?1.:-1.));}
  a*=1.-.75*ln*fine;a*=1.-.16*smoothstep(-.3,-1.1,y)*T3(q*vec3(.9,.9,.2)).b;a=mix(a,vec3(.03),fr*.8*(1.-g));
  a=mix(a,vec3(.014,.018,.022),g);ro=mix(ro,.03,g);gl=mix(gl,1.,g);em+=vec3(.6,.8,1.)*g*uNt*uNt*.02;
 }else{a=c*c;if(k>4.5&&k<5.5){a=vec3(.7);mt=.9;ro=.2;}else if(k>6.5&&k<7.5){ro=1.;gl=0.;}else if(k>7.5&&k<8.5){mt=.85;ro=.45;}else if(k>8.5&&k<9.5){ro=.85;gl=.12;}else if(k>9.5&&k<10.5){mt=.3;ro=.38;}else if(k>11.5&&k<12.5){gl=1.;ro=.05;em+=a*uNt*.25;}else{ro=.35;gl=.6;}}
}
void paint(vec3 q,vec3 m,vec2 id,float px,float D0,inout vec3 a,inout float ro,inout float mt,inout float gl,inout vec3 n,inout vec3 em){
 float k=mod(id.x+.01,32.);k=floor(k);
#ifdef HELI
 paintH(q,m,k,px,a,ro,mt,gl,em);return;
#endif
 vec3 c=a;float ty=uTw.w,L=uTy.x*2.,D=uTy.y,s=q.z+uTy.x,t=s/L,h=q.y/D,fine=smoothstep(.09,.02,px),gr=T3(q*.37).b-.5;
#ifdef INST
 /* its own shadow: wing on hull and engines, hull on wing */
 if(vSl.y>.03||vSl.y<-.03){if(k!=1.&&k!=11.){vec3 p=q;float e=1e3;for(int i=uZ;i<2;i++){float x=abs(p.x),y=uSw[0].y;for(int j=uZ;j<4;j++){vec4 u=uSw[j],v=uSw[j+1];if(x>=u.x&&x<v.x)y=mix(u.y,v.y,(x-u.x)/(v.x-u.x));}e=(y-q.y)/vSl.y;p=q+vSl*e;}
   if(e>.12&&e<40.){float x=abs(p.x);for(int j=uZ;j<4;j++){vec4 u=uSw[j],v=uSw[j+1];if(x>=u.x&&x<v.x){float f=(x-u.x)/(v.x-u.x),z=mix(u.z,v.z,f),w=mix(u.w,v.w,f),b=.04+.012*e;sf*=1.-smoothstep(-b,b,min(p.z-z,z+w-p.z))*(1.-smoothstep(v.x-.3,v.x,x)*step(2.5,float(j)));}}}}
  if(k>.5){float l=length(vSl.xy),dd=(q.x*vSl.y-q.y*vSl.x)/max(l,.01),R=uTy.z*.5,g=-dot(q.xy,vSl.xy);vec2 cp=q.xy+vSl.xy*(g/max(l*l,1e-3));if(g>0.&&length(q.xy)>R*1.02){float z=q.z+vSl.z*g/max(l*l,1e-3);sf*=1.-smoothstep(R+.12,R-.12,abs(dd))*smoothstep(-uTy.x,-uTy.x+D,z)*smoothstep(uTy.x,uTy.x-3.*D,z);}}}
#endif
 if(k<.5){ /* ---------- hull */
  a=coat(q,t,h,px);if(c.b>.5)a=vB0*.96;
  float sd=q.x<0.?1.:-1.;
  /* skin joints, belly dirt, the radome */
  float jt=lin(fract(s/2.67+.4)*2.67-1.335,.006,px)*.5+lin(abs(h)-.31,.005,px)*.35;jt=max(jt,lin(s-uTw.z*.0-.24*D,.007,px)*.8);a*=1.-.4*jt*fine;
  a*=1.-(.1+.5*gr)*smoothstep(-.12,-.46,h)*(.5+.5*T3(vec3(q.x*.9,q.y*.9,q.z*.045)).b);a*=1.+.03*gr;ro+=.05*gr;
  float cab=(abs(vI.x-3.)<.5||abs(vI.x-15.)<.5)&&ty<2.5||ty>3.5&&vI.x>17.5?0.:1.;
  /* cabin windows */
  float dz=1e3;for(int i=uZ;i<4;i++){float d=i==0?uDr.x:i==1?uDr.y:i==2?uDr.z:uDr.w;if(d>0.&&abs(s-d)<abs(dz))dz=s-d;}
  for(int u=uZ;u<2;u++){float wy=u==0?uTy.w:uTz.w,z0=u==0?uTz.x:uTu.x,z1=u==0?uTz.y:uTu.y;if(wy<-50.||s<z0||s>z1||abs(q.y-wy)>.5||(u==0&&abs(dz)<.86))continue;
   float f=(s-z0)/uTz.z,i=floor(f),w=vK.w;vec2 e=vec2((fract(f)-.5)*uTz.z,q.y-wy);float d=bxr(e,uTw.xy,uTw.z);
   float g=ins(d,px)*cab;a=mix(a,a*.62,ins(abs(d-.022)-.016,px)*cab*.8);float r=h1(vec2(i+float(u)*91.,sd*3.+vI.y*7.));vec3 gls=r>.8?vec3(.34,.33,.31):r>.62?mix(vec3(.02,.024,.03),vec3(.34,.33,.31),step(0.,e.y)):vec3(.02,.024,.03);
   a=mix(a,gls,g);ro=mix(ro,.04,g);gl=mix(gl,1.,g);em+=vec3(1.,.8,.52)*g*uNt*uNt*(r>.8?.012:.07+.1*r)*(1.-w);}
  /* doors */
  if(abs(dz)<1.){float dy=uTy.w+(.07-.29)*1.;vec2 b=ty>.5&&ty<1.5&&s>10.&&s<20.?vec2(.26,.5):vec2(min(.53,D*.12),min(.95,D*.27));if(b.y<.6)dy=uTy.w;vec2 e=vec2(dz,q.y-dy);float d=bxr(e,b,.16),o=lin(d,.012,px);a=mix(a,a*.3,o*.85);a=mix(a,vB1*.5+.25,ins(abs(d-.09)-.025,px)*.35);
   if(b.y>.6){float g=ins(bxr(e-vec2(0.,b.y*.42),vec2(.1,.14),.08),px);a=mix(a,vec3(.02),g);a=mix(a,a*.45,ins(bxr(e-vec2(b.x*.55,-.02),vec2(.09,.035),.02),px)*.8);}
   else if(cab>.5){float g=ins(bxr(e-vec2(0.,.1),vec2(.115,.17),.09),px);a=mix(a,vec3(.02,.024,.03),g);gl=mix(gl,1.,g);}}
  /* cargo doors low on the right side */
  if(sd<0.&&ty<2.5){for(int i=uZ;i<2;i++){float z=i==0?.2*L:.72*L;float d=bxr(vec2(s-z,q.y+.27*D),vec2(.22*D,.14*D),.12);a=mix(a,a*.45,lin(d,.012,px)*.8);}}
  /* lettering: read from the nose on the left side, towards it on the right */
  if(uTu.w>0.){float H=uTu.w,W=H*10.667,u=(s-uTu.z)/W;if(sd<0.)u=1.-u;vec2 v=vec2(u,(uEm.w+H*.5-q.y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.)a=mix(a,vB3,ink(v,vI.x>11.5?vec2(.5,floor(vI.x-11.5)*.046875):vec2(0.,floor(vI.x+.5)*.046875),vec2(.5,.046875),vec2(W,H),sd));}
  {float H=clamp(D*.085,.22,.46),W=H*5.33,z0=ty>2.5&&ty<3.5?.56*L:.775*L,u=(s-z0)/W,y=(ty>2.5?.02:.2)*D;if(sd<0.)u=1.-u;vec2 v=vec2(u,(y+H*.5-q.y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){float r=floor(mod(vI.x*2.+floor(vI.y*8.)*2.+.5,16.));vec2 o=vec2(mod(r,4.)*.125,(576.+floor(r*.25)*48.)/2048.);vec3 ic=dot(a,vec3(.33))>.25?vec3(.03):vec3(.8);a=mix(a,ic,ink(v,o,vec2(.125,.0234375),vec2(W,H),sd));}}
  /* flight deck: panes round the nose, posts between them, on some a dark mask round it all */
  if(s<uCk.x+2.6&&q.y>uCk.y-.5){float x=abs(q.x),r=length(vec2(x,uCk.x-s)),ph=atan(x,uCk.x-s),lo=uCk.y-.03*D*ph,hi=uCk.z-.035*D*ph*ph,e=1.62;
   float dd=max(max(lo-q.y,q.y-hi),(ph-e)*r);float ps=min(min(abs(ph)*r,abs(ph-.60)*r),abs(ph-1.12)*r)-.032;float g=ins(dd,px)*ins(-ps,px);
   if(uCk.w>.5)a=mix(a,vec3(.012),ins(max(max(lo-.1-q.y,q.y-hi-.12),(ph-e-.22)*r-(q.y-lo)*.35),px));
   a=mix(a,a*.35,ins(abs(dd)-.02,px)*(1.-uCk.w)*.8);a=mix(a,vec3(.015,.019,.024),g);ro=mix(ro,.03,g);gl=mix(gl,1.,g);em+=vec3(.5,.75,1.)*g*uNt*uNt*.02;}
 }else if(k<1.5||k>10.5&&k<11.5||k>2.5&&k<3.5){ /* ---------- wing, tailplane: c = chord, span, upper side */
  float w=fwidth(c.x)*.7+1e-4,v=fwidth(c.y)*.7+1e-4,up=step(.5,c.b),x=c.x,y=c.y;a=mix(vec3(.4,.41,.42),vec3(.47,.48,.49),1.-up);float lp=pat();if(lp>4.5&&vI.x<11.5||vI.x>16.5&&vI.x<17.5)a*=.8;if(vI.x>17.5)a=vB0*(.92+.1*up);
  if(k>2.5&&k<3.5)a=lp>4.5||vI.x>16.5?vB0*1.1:vec3(.68,.69,.7);
  float ln=0.;if(k<1.5){float hg=.725;ln=max(lin(x-hg,.0012,w),lin(x-.115,.0009,w)*.8);float rear=step(hg,x);for(int i=uZ;i<6;i++){float e=i==0?.09:i==1?.31:i==2?.34:i==3?.63:i==4?.645:.86;ln=max(ln,lin(y-e,.0007,v)*rear);}
   float sp=step(.6,x)*step(x,hg)*up*step(.12,y)*step(y,.64);ln=max(ln,sp*max(lin(fract(y*16.)-.5,.012,v*16.),lin(x-.6,.001,w)));ln=max(ln,lin(fract(y*9.)-.5,.006,v*9.)*step(x,.115)*.8);
   ln=max(ln,.35*max(lin(x-.38,.0008,w),lin(fract(y*11.)-.5,.006,v*11.)*step(.115,x)*step(x,.6)));
   if(up<.5){vec2 e=vec2((fract(y*15.)-.5)/15.*uSw[3].x*.9,(x-.33)*uSw[2].w);ln=max(ln,lin(length(e*vec2(1.,1.8))-.24,.012,px)*.6*step(.1,y)*step(y,.8));}
   /* soot and oil along the stream */a*=1.-.1*smoothstep(.5,.8,T3(vec3(q.x*.5,.3,q.z*.09)).b+.2*x)*(1.-.5*up);}
  else ln=max(lin(x-.7,.0014,w),lin(x-.1,.001,w)*.6);
  a*=1.-.72*ln*smoothstep(.12,.03,px);
  /* bare front edge */float le=ins((x-.028)/w*px,px);a=mix(a,vec3(.72,.73,.75),le);mt=mix(mt,.92,le);ro=mix(ro+.1,.2,le);gl=mix(.75,1.,le);
  if(k<1.5&&y>uEm.z){float tp=smoothstep(uEm.z,uEm.z+.012,y);a=mix(a,vB1,tp*(1.-le));}
 }else if(k<2.5){ /* ---------- fin */
  float w=fwidth(c.x)*.7+1e-4;float li=pat();a=vB1;float d=q.z-q.y*1.05;
  if(li>.5&&li<1.5)a=mix(vB1,vB0,smoothstep(.55,1.,c.y)*.0+smoothstep(.62,.64,c.x+c.y*.35)*.9);if(li>1.5&&li<2.5)a=mix(vB1,vB2,smoothstep(-.01,.01,c.x-.62+.3*c.y));
  if(li>3.5&&li<4.5)a=mix(a,vB2,step(.5,fract(c.x*2.1-c.y*.8+.15))*step(c.x,.62)*.8);
  vec2 e=(vec2(q.z,q.y)-uEm.xy)/(uTw.w<-.5?1.:D*.42);if(q.x>0.)e.x=-e.x;e=e*.5+.5;e.y=1.-e.y;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){a=mix(a,li>4.5?vB2:vec3(.92),ink(e,vI.x>11.5?vec2(.5+(floor(vI.x-11.5)*146.-12.)/2048.,827./2048.):vec2(floor(li+.5)*170./2048.,827./2048.),vec2(170./2048.,170./2048.),vec2(D*.84),q.x>0.?-1.:1.));}
  float ln=max(lin(c.x-.67,.0016,w),lin(c.x-.09,.001,w)*.6);ln=max(ln,lin(c.y-.52,.0012,fwidth(c.y)*.7+1e-4)*step(.67,c.x));a*=1.-.6*ln*smoothstep(.12,.03,px);
  float le=ins((c.x-.03)/w*px,px);a=mix(a,vec3(.7),le);mt=mix(mt,.9,le);ro=mix(ro,.22,le);
 }else if(k<4.5||k>14.5&&k<15.5){ /* ---------- engine cowls, pylon */
  float w=fwidth(c.x)*.7+1e-4,v=fwidth(c.y)*.7+1e-4;{float lp=pat();a=lp<.5||lp>3.5?vB1:lp<1.5?vec3(.52,.54,.55):vB0;}if(k>5.)a=vec3(.6,.61,.62);
  if(pat()>1.5&&pat()<2.5&&k<5.)a=mix(a,vB1,ins(abs(c.x-.3)*30.-1.2,w*30.));
  float ln=max(lin(c.x-.16,.002,w),lin(c.x-.5,.002,w));ln=max(ln,lin(abs(c.y-.5),.0009,v)*1.);if(k>5.)ln*=.3;a*=1.-.6*ln*smoothstep(.1,.02,px);a*=1.-.35*smoothstep(.82,1.,c.x)*(k<5.?1.:.4);
  /* warning ring round the intake */a=mix(a,vec3(.55,.03,.02),lin(c.x-.075,.004,w)*(k<5.?.7:0.));
 }else if(k<5.5){a=vec3(.74,.75,.77);mt=.95;ro=.16;gl=1.;}
 else if(k<6.5){a=c*c;mt=.7;ro=.3;gl=.9;float f=1.;a*=.55+.6*T3(q*.9).b;}
 else if(k<7.5){a=c*c;ro=1.;gl=0.;}
 else if(k<8.5){a=c*c;mt=.85;ro=.42;gl=.9;a*=1.+.5*gr;}
 else if(k<9.5){a=c*c;ro=.85;gl=.15;}
 else if(k<10.5){a=c*c;mt=.25;ro=.35;gl=.8;}
 else if(k<12.5){a=c*c;gl=1.;ro=.05;em+=a*uNt*.25;}
 else if(k<13.5){a=c*c;gl=.4;ro=.5;}
 else if(k<16.5){a=vec3(.03);float f=fwidth(c.x)*4.+.02;a=mix(a,vec3(.85),smoothstep(.09+f,.09,abs(fract(c.y-c.x*1.15)-.5))*step(.12,c.x));gl=.8;ro=.3;}
 else if(k<17.5){a=c*c;gl=.3;ro=.6;}
 else{a=c*c;gl=.7;ro=.3;}
}`;
  const AU = Ax.uni || {};
  /* per type and per livery: the numbers the paint needs */
  const paintU = (T) => {
    const i = T.sh ?? TY.indexOf(T),
      w = T.wing,
      sw = [w[1], w[2], w[3], w[4], w[Math.min(5, w.length - 1)]].map((s) => V4(s[0], s[1], s[2], s[3])),
      f = T.fin.at(-3),
      g = T.fin.at(-2),
      tip = w.findIndex((s) => s[5] > 15);
    return {
      ...AU,
      tFt: { value: tFt },
      uTy: { value: V4(T.L / 2, T.D, T.W, T.win[2]) },
      uTz: { value: V4(T.win[0], T.win[1], T.win[3], T.win2 ? T.win2[2] : -99) },
      uTw: { value: V4(T.win[4], T.win[5], T.win[6], i) },
      uTu: { value: V4(T.win2 ? T.win2[0] : 0, T.win2 ? T.win2[1] : 0, T.door[0] + T.D * (i > 2 ? 0.9 : 0.42), i === 3 ? 0 : T.D * (i === 2 ? 0.2 : i === 1 ? 0.27 : 0.24)) },
      uCk: { value: V4(...T.ck) },
      uDr: { value: V4(...T.door) },
      uEm: { value: V4(mix(f[2] + f[3] * 0.47, g[2] + g[3] * 0.47, 0.5), mix(f[1], g[1], 0.5), tip > 0 ? T.W1.ks[tip] : 2, T.win2 ? 1.55 : T.win[2] + T.D * (i === 1 ? 0.21 : 0.19)) },
      uSw: { value: sw },
    };
  };
  const heliU = (T) => {
    const z = { value: V4() };
    return { ...AU, tFt: { value: tFt }, uTy: { value: V4(T.L / 2, T.D, T.W, HE.indexOf(T)) }, uTz: z, uTw: z, uTu: z, uCk: z, uDr: z, uEm: z, uSw: { value: [0, 1, 2, 3, 4].map(() => V4()) } };
  };
  Ft.paints = () => [Ft.paint(TY[0]), Ft.paint(HE[0])];
  const lvU = { value: null };
  /* ================= drawing the whole ones ================= */
  const NI = 64 /* of one type at once */;
  const IV = `varying vec3 vP,vN;varying vec3 vC,vL,vM;varying float vA;flat varying vec4 vK;
attribute vec4 aN,aC,iP,iQ,iS;attribute vec2 aI;attribute vec3 aM;uniform vec3 uSunQ;
vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
${PV}void main(){float g=floor(aI.y/32.+.01);vec3 p=position,n=aN.xyz;
 if(g>.5&&g<1.5)p+=aM*iP.w;
 else if(g>1.5&&g<2.5){if(iS.z<.02){gl_Position=vec4(2.,2.,2.,1.);return;}p+=aM*(1.-iS.z);}
 else if(g>3.5){float c=cos(iS.w*aM.y),s=sin(iS.w*aM.y);vec2 d=p.xz-aM.xz;p.xz=aM.xz+vec2(c*d.x+s*d.y,-s*d.x+c*d.y);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);}
 else if(g>2.5){float c=cos(iS.w),s=sin(iS.w);vec2 d=p.xy-aM.xy;p.xy=aM.xy+vec2(c*d.x-s*d.y,s*d.x+c*d.y);n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y);}
 dressV(iS,iQ);vL=position;if(g<.5||g>1.5)vL=p;vM=n;vC=aC.rgb;vA=aC.a;vK=vec4(floor(aN.w*127.+.5),.5,aI.y,0.);vP=iP.xyz+rq(p,iQ);vN=rq(n,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const inst = (g, n) => {
    for (const k of ['iP', 'iQ', 'iS']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 1; /* one of each is drawn behind the loading picture */
    return g;
  };
  /* the same paint for the pieces */
  Ft.paint = (T) => ({
    vd: 'uniform vec3 uSunQ;uniform vec4 uLi;' + PV,
    vx: 'dressV(uLi,uQ);',
    glsl: PF,
    d: T.B ? { HELI: 1 } : {},
    u: (a) => ({ ...T.pu, uLi: { value: V4(a.lv || 0, a.sd ?? 0.5, 0, 0) } }),
  });
  const make = () => {
    tFt = atlas();
    lvU.value = [...LV, ...HV, ...LW].flatMap((l) => l.slice(1).map((c) => {
      const q = COL(c);
      return V3(q.r, q.g, q.b);
    }));
    for (const T of HE) {
      const u = (T.pu = { ...heliU(T), uLv: lvU, uSunQ: G.u.uSun, uRb: { value: V4() }, uFl: { value: V4() } }),
        mt = G.mat(IV, Br.frag(PF), { u, d: { INST: 1, PAINT: 1, HELI: 1 } }),
        b = T === HE[0] ? lightM : twinM;
      [T.near, T.farM] = [0, 1].map((lo) => {
        const m = new Mesh(lo ? 4096 : 16384);
        b(m, T, lo);
        T['n' + lo] = m.n / 3;
        return new THREE.Mesh(inst(m.geo(), NI), mt);
      });
    }
    for (const T of TY) {
      const u = (T.pu = { ...paintU(T), uLv: lvU, uSunQ: G.u.uSun, uRb: { value: V4() }, uFl: { value: V4() } }),
        mt = G.mat(IV, Br.frag(PF), { u, d: { INST: 1, PAINT: 1 } });
      T.near = new THREE.Mesh(inst(lofts(T, 0).geo(), NI), mt);
      T.farM = new THREE.Mesh(inst(lofts(T, 1).geo(), NI), mt);
    }
    for (const T of [...TY, ...HE])
      for (const m of [T.near, T.farM]) {
        m.frustumCulled = false;
        G.scene.add(m);
      }
  };
  const ALL = [...TY, ...HE];
  /* put one into the picture this frame */
  Ft.show = (T, near, x, y, z, q, lv, sd, flap, gear, spin) => {
    const g = (near ? T.near : T.farM).geometry,
      i = g.instanceCount;
    if (i >= NI) return;
    g.attributes.iP.setXYZW(i, x, y, z, flap);
    g.attributes.iQ.setXYZW(i, q.x, q.y, q.z, q.w);
    g.attributes.iS.setXYZW(i, lv, sd, gear, spin);
    g.instanceCount = i + 1;
  };
  Ft.clear = () => {
    for (const T of ALL) T.near.geometry.instanceCount = T.farM.geometry.instanceCount = 0;
    disc.geometry.instanceCount = shad.geometry.instanceCount = 0;
  };
  Ft.flush = () => {
    const f = (m) => {
      if (m.geometry.instanceCount) for (const k of ['iP', 'iQ', 'iS']) m.geometry.attributes[k].needsUpdate = true;
    };
    for (const T of ALL) f(T.near), f(T.farM);
    f(disc);
    f(shad);
  };
  /* ================= discs of turning blades, and the shadow on the ground ================= */
  const ND = 48;
  let disc, shad;
  const extras = () => {
    const VC = 'varying vec3 vP,vN;',
      rq = 'vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}';
    const g = new THREE.InstancedBufferGeometry(),
      c = new THREE.CircleGeometry(1, 48).rotateX(-PI / 2);
    g.setAttribute('position', c.attributes.position);
    g.setIndex(c.index);
    inst(g, ND);
    disc = new THREE.Mesh(
      g,
      G.mat(
        `${VC}attribute vec4 iP,iQ,iS;varying vec3 vL;flat varying vec4 vI;${rq}void main(){vL=position;vI=iS;vN=rq(vec3(0.,1.,0.),iQ);vP=iP.xyz+rq(position*iP.w,iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        /* a veil, darker where a blade just was; pale ring from the painted tips */
        `${VC}varying vec3 vL;flat varying vec4 vI;void main(){float r=length(vL.xz),a=atan(vL.z,vL.x);vec3 n=normalize(vN),V=normalize(vP-uCam);float ed=1./max(abs(dot(n,V)),.16),s=pow(abs(cos(a*vI.x*.5-uT*vI.y)),7.);float k=(.075+.12*s)*smoothstep(1.,.985,r)*smoothstep(.1,.2,r)*(1.-.45*r)*min(ed,3.);vec3 c=vec3(.05)/PI*(uAmb*1.4+uSunC*.6);c+=vec3(.55,.42,.06)/PI*(uAmb+uSunC*.5)*smoothstep(.93,.945,r);gl_FragColor=vec4(aerial(c,uCam,vP),clamp(k*vI.z,0.,.8));}`,
        { tr: true, dw: false, side: THREE.DoubleSide, still: 1 },
      ),
    );
    disc.renderOrder = 8;
    /* the sun looks through a sheet on the ground at the plan of the aircraft: hull, wings, tailplane, fin */
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    q.setIndex([0, 2, 1, 0, 3, 2]);
    inst(q, 90);
    const pl = ALL.flatMap((T) => {
      const a = (st, n) => {
        const o = [];
        for (let i = 0; i < n; i++) {
          const s = st[Math.min(i, st.length - 1)];
          o.push(V4(s[0], s[1], s[2], s[3]));
        }
        return o;
      };
      if (T.B) return [...a([[0, 0, 0, 0]], 8), V4(T.L / 2, T.W, T.D, T.rot[0][3])];
      const w = T.wing;
      return [...a([w[1], w[2], w[3], w[4], w[Math.min(5, w.length - 1)]], 5), ...a([T.stab[1], T.stab[2]], 2), V4(T.fin[2][1], T.fin[2][2], T.fin.at(-1)[1], T.fin.at(-1)[2]), V4(T.L / 2, T.W, T.D, 0)];
    });
    shad = new THREE.Mesh(
      q,
      G.mat(
        `${VC}attribute vec4 iP,iQ,iS;uniform vec3 uSunQ;flat varying vec3 vO,vS;flat varying vec4 vI;flat varying vec4 vQ;${rq}void main(){vI=iS;vQ=iQ;vO=iP.xyz;vec3 s=uSunQ;float t=(iP.y-iS.w)/max(s.y,.12);vec2 c=iP.xz-s.xz*t;float R=iP.w*(1.+.6/max(s.y,.3));vP=vec3(c.x+position.x*R,iS.w+.09,c.y+position.z*R);vN=vec3(0.,1.,0.);vec4 q=vec4(-iQ.xyz,iQ.w);vS=rq(s,q);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        `${VC}flat varying vec3 vO,vS;flat varying vec4 vI;flat varying vec4 vQ;uniform vec4 uPl[63];${rq}
float strip(vec4 u,vec4 v,vec3 p,float b){float x=abs(p.x),f=clamp((x-u.x)/(v.x-u.x),0.,1.),z=mix(u.z,v.z,f),w=mix(u.w,v.w,f);return smoothstep(-b,b,min(p.z-z,z+w-p.z))*step(u.x,x)*step(x,v.x);}
/* the ray from the ground towards the sun against one slanted panel, left and right */
float pane(vec4 u,vec4 v,vec3 p,vec3 d,float b){float m=(v.y-u.y)/max(v.x-u.x,.01),r=0.;for(int k=uZ;k<2;k++){float e=k==0?1.:-1.,q=d.y-m*e*d.x;if(abs(q)<.02)continue;vec3 h=p+d*((u.y+m*(e*p.x-u.x)-p.y)/q);if(h.x*e>0.)r=max(r,strip(u,v,h,b));}return r;}
void main(){int o=int(vI.x+.5)*9;vec4 q=vec4(-vQ.xyz,vQ.w);vec3 p=rq(vP-vO,q),d=vS;vec4 B=uPl[o+8];float H=vO.y-vI.w,b=.05+.0047*H/max(uSun.y,.1),s=0.;
 /* hull: how close does the ray pass the axis */
 {float l=length(d.xy),g=-dot(p.xy,d.xy)/max(l*l,1e-3),e=abs(p.x*d.y-p.y*d.x)/max(l,.01),z=p.z+d.z*g,R=B.y*.5*smoothstep(B.x,B.x*.45,abs(z))+.0;R*=mix(.9,1.,smoothstep(-1.,1.,z));s=smoothstep(R+b,R-b,e)*step(.01,R);}
 float yy=d.y;if(abs(yy)>.02){
  for(int j=uZ;j<4;j++){vec4 u=uPl[o+j],v=uPl[o+j+1];if(u.w<=0.)break;s=max(s,pane(u,v,p,d,b));}
  vec4 u=uPl[o+5],v=uPl[o+6];if(u.w>0.)s=max(s,pane(u,v,p,d,b));
  if(B.w>0.){vec3 h=p+d*(B.z*.95-p.y)/yy;s=max(s,.22*smoothstep(B.w+b,B.w-b,length(h.xz)));}}
 /* what stands close to the ground takes the sky away beneath it */float oc=0.;if(H<9.){float R=B.y*.5;oc=smoothstep(R+2.6,R-1.,abs(p.x))*smoothstep(B.x+1.,B.x-5.,abs(p.z));for(int j=uZ;j<4;j++){vec4 u=uPl[o+j],v=uPl[o+j+1];if(u.w<=0.)break;oc=max(oc,.75*strip(u,v,p,2.4));}oc*=.5*smoothstep(9.,3.,H);}
 float D=length(vP-uCam);s*=.72*sunVis(vP,vec3(0.,1.,0.))*(1.-smoothstep(2500.,4000.,D))*vI.z;s=1.-(1.-s)*(1.-oc*smoothstep(3000.,2200.,D));if(s<.01)discard;gl_FragColor=vec4(vec3(0.),s*airT(uCam,vP).g);}`,
        { tr: true, dw: false, po: -8, side: THREE.DoubleSide, u: { uSunQ: G.u.uSun, uPl: { value: pl } } },
      ),
    );
    shad.renderOrder = 6;
    for (const m of [disc, shad]) {
      m.frustumCulled = false;
      G.scene.add(m);
    }
  };
  const QA = new THREE.Quaternion(),
    QB = new THREE.Quaternion(),
    VA = V3(),
    VB = V3(),
    XQ = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), PI / 2);
  /* everything that turns on one aircraft */
  const discs = (T, x, y, z, q, k) => {
    const a = disc.geometry.attributes;
    for (const r of T.rot || (T.props ? T.eng : [])) {
      const i = disc.geometry.instanceCount;
      if (i >= ND) return;
      const h = T.rot;
      VA.set(r[0], h ? r[1] + 0.12 * (r[3] / 5) : r[1], h ? r[2] : r[2] - 0.2).applyQuaternion(q);
      QB.copy(q);
      if (!h) QB.multiply(XQ);
      a.iP.setXYZW(i, x + VA.x, y + VA.y, z + VA.z, h ? r[3] : T.props);
      a.iQ.setXYZW(i, QB.x, QB.y, QB.z, QB.w);
      a.iS.setXYZW(i, h ? r[4] : 6, h ? 31 * r[5] : 47, k * (h ? 1 : 2.1), 0);
      disc.geometry.instanceCount = i + 1;
    }
  };
  const shadow = (T, x, y, z, q, gr) => {
    const g = shad.geometry,
      i = g.instanceCount;
    if (i >= 90 || y - gr > 420) return;
    g.attributes.iP.setXYZW(i, x, y, z, T.B ? T.rot[0][3] + T.L * 0.5 : Math.max(T.span, T.L) * 0.54);
    g.attributes.iQ.setXYZW(i, q.x, q.y, q.z, q.w);
    g.attributes.iS.setXYZW(i, ALL.indexOf(T), 0, 1 - ss(260, 420, y - gr), gr);
    g.instanceCount = i + 1;
  };
  Ft.discs = discs;
  Ft.shadow = shadow;
  Ft.init = () => {
    make();
    extras();
  };
  /* ================= traffic ================= */
  const NA = 26,
    NH = 7,
    E0 = new THREE.Euler(),
    V0 = V3(),
    V1 = V3(),
    V2 = V3(),
    V4_ = V3(),
    KTS = 0.5144;
  /* which runways are used: [number in Pl.RW, 1 in the other direction]. The player starts from the first and lands on it */
  Ft.plan = { arr: [1, 0] };
  const RWY = (q) => {
    const r = Pl.RW[Math.min(q[0], Pl.RW.length - 1)] || { a: [0, 0], b: [2500, 0], ux: 1, uz: 0, L: 2500 };
    return q[1] ? { x: r.b[0], z: r.b[1], ux: -r.ux, uz: -r.uz, L: r.L } : { x: r.a[0], z: r.a[1], ux: r.ux, uz: r.uz, L: r.L };
  };
  /* speed over the threshold, to lift off, in the climb */
  const SP = { wide: [72, 80, 125], narrow: [69, 76, 122], jumbo: [77, 86, 128], biz: [63, 66, 128], prop: [57, 58, 92], mega: [73, 84, 126], quad: [74, 84, 124], tri: [79, 87, 130], lift: [60, 66, 108], delta: [83, 100, 150] };
  const plane1 = (i) => ({
    i,
    T: TY[0],
    lv: 0,
    sd: 0,
    m: 'cru' /* app: arriving, dep: leaving, cru: on its way, hold: circling, free: for the next app or dep */,
    x: 0,
    y: 1500,
    z: 0,
    h: 0,
    v: 110,
    vs: 0,
    ro: 0,
    pi: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    fl: 0,
    ge: 0,
    sp: 0,
    q: new THREE.Quaternion(),
    w: 0 /* > 0: not there */,
    vis: 0,
    s: 0,
    t: 0,
    tx: 0,
    tz: 0,
    ty: 0,
    hx: 0,
    hz: 0,
    hd: 0,
    hs: 0,
    h0: 0,
    av: 0,
    o: null,
    a: 0,
    k: 0,
    u: 0,
  });
  for (let i = 0; i < NA; i++) Ft.L.push(plane1(i));
  /* who flies what */
  const CAST = [
    /* those that come down to the airport or have just left it: lax.js calls and hands over */
    ...Array.from({ length: 9 }, () => [0, 0, 'free']),
    /* crossing */ [3, 5, 'cru'], [4, 4, 'cru'], [1, 3, 'cru'], [0, 1, 'cru'],
    /* circling */ [0, 2, 'hold'], [1, 5, 'hold'], [4, 1, 'hold'],
    /* and the rest of the sky: the fourth number is how high */
    [5, 13, 'cru', 1010], [8, 18, 'cru', 900], [6, 14, 'cru', 2080], [7, 15, 'cru', 1130], [9, 12, 'cru', 3300],
    [5, 17, 'cru', 2420], [0, 16, 'cru', 960], [1, 12, 'cru', 1060], [2, 3, 'cru', 2700], [8, 18, 'cru', 2000],
  ];
  const face = (p) => {
      E0.set(p.pi, -p.h, -p.ro, 'YXZ');
      p.q.setFromEuler(E0);
    },
    /* nothing appears or goes while somebody could be looking at it */
    seen = (x, y, z) => {
      const c = G.cam;
      V1.set(x, y, z).sub(c.position);
      const d = V1.length();
      return d < 7000 && c.getWorldDirection(V2).dot(V1) > d * 0.25;
    };
  const along = (p, r, s, off = 0) => {
    p.x = r.x + r.ux * s - r.uz * off;
    p.z = r.z + r.uz * s + r.ux * off;
    p.h = Math.atan2(r.ux, -r.uz);
  };
  const GS = Math.tan(3 * DEG),
    TD = 400 /* touch down that far in, as in lax.js */;
  const far = (p) => ((p.w = 1e9), (p.m = 'free'), (p.o = p.to = null));
  const spawn = (p, first) => {
    const c = CAST[p.i];
    p.T = TY[c[0]];
    p.lv = c[1];
    p.sd = (p.i * 0.37 + 0.11) % 1;
    p.m = c[2];
    p.o = null;
    p.w = p.t = p.vs = p.ro = p.pi = p.av = 0;
    p.fl = p.ge = 0;
    p.vis = 1;
    p.v = SP[p.T.k][2] * 0.92;
    const S0 = SP[p.T.k];
    if (p.m === 'free') {
      far(p);
      if (first && p.i < 2) {
        /* two have left a while ago */
        const r = Pl.RW[p.i];
        if (!r) return;
        p.T = TY[p.i];
        p.lv = p.i * 4;
        leave(p, r, p.i);
        p.x = r.a[0] + r.ux * (8200 + p.i * 1500);
        p.z = r.a[1] + r.uz * (8200 + p.i * 1500);
        p.y = GY + 900 + p.i * 260;
        p.h = Math.atan2(r.ux, -r.uz);
        p.v = S0[2];
        p.vs = 11;
        p.pi = 0.14;
      }
      if (p.w > 0) return;
    } else if (p.m === 'cru') {
      const a = first ? p.i * 2.1 + 0.4 : Math.random() * TAU,
        R = first ? 3500 + (p.i % 4) * 2600 : 17000,
        b = a + PI + rn() * 1.1;
      p.x = Math.cos(a) * R + 1200;
      p.z = Math.sin(a) * R + 3500;
      p.tx = Math.cos(b) * 19000 + 1200;
      p.tz = Math.sin(b) * 19000 + 3500;
      p.y = p.ty = (c[3] ?? [2250, 930, 2900, 2550][p.i % 4]) + rn() * 40; /* clear of those who circle: 1250 to 1900 */
      p.h = Math.atan2(p.tx - p.x, -(p.tz - p.z));
      if (!first && seen(p.x, p.y, p.z)) return void (p.w = 4);
    } else {
      /* race tracks over the bay, one above the other */
      const k = p.i - 13,
        r = RWY(Ft.plan.arr);
      p.hx = r.x - r.ux * 7000 - r.uz * (9000 + k * 300);
      p.hz = r.z - r.uz * 7000 + r.ux * (9000 + k * 300);
      p.hd = p.h0 = Math.atan2(r.ux, -r.uz);
      p.hs = k;
      p.y = p.ty = GY + 1250 + k * 320;
      p.x = p.hx;
      p.z = p.hz + k * 900;
      p.h = p.hd;
      p.v = SP[p.T.k][2] * 0.86;
      p.t = 12 + k * 9;
    }
    face(p);
  };
  /* off it goes: the right runway to the right, the left one to the left, clear of the bridge and of each other */
  const leave = (p, r, i) => {
    const e = i ? -1 : 1;
    p.m = 'dep';
    p.w = p.t = p.av = p.hs = 0;
    p.o = p.to = null;
    p.vis = 1;
    p.s = 0;
    p.tx = r.a[0] + r.ux * 14000 - e * r.uz * 15000;
    p.tz = r.a[1] + r.uz * 14000 + e * r.ux * 15000;
  };
  const spare = () => {
    for (const p of Ft.L) if (p.m === 'free' && p.w > 0 && !p.o) return p;
    return null;
  };
  /* one that lax.js has brought into the air (or that goes round) flies on here, exactly as it was. False: nobody free */
  Ft.take = (p) => {
    const f = spare();
    if (!f) return false;
    leave(f, Pl.RW[p.r], p.r);
    for (const k of ['T', 'lv', 'sd', 'x', 'y', 'z', 'h', 'pi', 'ro', 'fl', 'ge', 'v', 'vx', 'vy', 'vz']) f[k] = p[k];
    f.vs = p.vy;
    face(f);
    return true;
  };
  /* lax.js wants the next arrival for the stand of p: it starts far out, a little to the side, behind all others for that runway */
  Ft.call = (p) => {
    const APART = 17500;
    const f = spare(),
      r = Pl.RW[p.r];
    if (!f) return null;
    /* one at a time on the way down: he turns in when the one ahead is on the ground */
    let last = -17000;
    for (const o of Ft.L) if (o.m === 'app' && o.r === p.r) last = Math.min(last, o.s - APART);
    for (const o of Ax.P) if (o !== p && o.on && !o.hit && o.r === p.r && o.st === 'in' && o.s < 15500) last = Math.min(last, o.s - 15500 - APART);
    const e = p.r ? -1 : 1,
      s = last,
      x = r.a[0] + r.ux * s - r.uz * e * 5200,
      z = r.a[1] + r.uz * s + r.ux * e * 5200;
    if (last < -46000 || seen(x, GY + 1450, z)) return null;
    Object.assign(f, { T: p.T, lv: [0, 1, 2, 4, 5, 12, 13, 14, 16, 17][(Math.random() * 10) | 0], sd: Math.random(), m: 'app', r: p.r, to: p, w: 0, o: null, vis: 1, x, z, y: GY + 1450, vs: 0, ro: 0, pi: 0.03, av: 0, fl: 0, ge: 0, s });
    f.v = SP[p.T.k][2] * 0.88;
    f.h = Math.atan2(r.ux, -r.uz) - e * 1.1;
    face(f);
    return f;
  };
  /* the wheels meet the ground: a puff */
  /* another airport became the active one: whoever was on the way to the old one flies on across the country */
  Ft.swap = () => {
    for (const p of Ft.L) {
      if (p.m !== 'app' && p.m !== 'dep' && p.m !== 'free') continue;
      p.to = null;
      if (p.m === 'free' || p.o || !seen(p.x, p.y, p.z)) far(p);
      else if (p.m === 'app') {
        p.m = 'dep';
        p.tx = p.x + Math.sin(p.h) * 30000;
        p.tz = p.z - Math.cos(p.h) * 30000;
      }
    }
  };
  Ft.puff = (p) => {
    for (const g of p.T.gear)
      if (g.x)
        for (let i = 0; i < 4; i++)
          Fx.emit?.({ p: V0.set(p.x + g.x * Math.cos(p.h) + rn(), GY + 0.4, p.z + g.x * Math.sin(p.h) + rn()), v: V1.set(p.vx * 0.15, 1.2, p.vz * 0.15), s: 0.7, gs: 3, type: 0, life: 1.6, a: 0.34, c: [0.71, 0.72, 0.74], drag: 1.4 });
  };
  /* turn towards heading b with no more bank than passengers like */
  const steer = (p, b, dt, mx = 0.43) => {
    let d = b - p.h;
    d -= Math.round(d / TAU) * TAU;
    const w = clamp(d * 1.5, -mx, mx) + p.av * 0.5;
    p.ro += clamp(w - p.ro, -0.16 * dt, 0.16 * dt) + (w - p.ro) * Math.min(1, dt * 0.35);
    p.h += ((9.81 * Math.tan(p.ro)) / Math.max(40, p.v)) * dt;
    p.h -= Math.round(p.h / TAU) * TAU;
  };
  const climb = (p, vs, dt, a = 1.6) => (p.vs += clamp(vs - p.vs, -a * dt, a * dt));
  const pace = (p, v, dt, a = 1.1) => (p.v += clamp(v - p.v, -a * dt, a * dt));
  /* 300 m above or below each other: who climbs levels off beneath another, who cruises gives way in good time.
     Returns how fast it should climb, null when the way is free */
  const room = (p) => {
    const dep = p.m === 'dep',
      far2 = dep ? 36e6 : 81e6;
    let v = null,
      n = far2;
    for (const q of Ft.L) {
      if (q === p || q.m === 'free' || q.w > 0 || q.o) continue;
      const dx = q.x - p.x,
        dy = q.y - p.y,
        dz = q.z - p.z,
        d = dx * dx + dz * dz;
      if (d > n || Math.abs(dy) > (dep ? 340 : 290) || (dep && dy < 0)) continue;
      /* already going apart */
      if (d > 4e6 && (q.vx - p.vx) * dx + (q.vz - p.vz) * dz > 0) continue;
      n = d;
      v = dep ? (dy < 260 && p.y > 600 ? -4 : 0) : (dy || p.i - q.i) > 0 ? (p.y > 860 ? -7 : 0) : 7;
    }
    return v;
  };
  /* one step of one of them */
  const fly = (p, dt) => {
    const S0 = SP[p.T.k],
      gy = GY - p.T.gy;
    /* somebody in the way? Give him room: up and to the other side, gently */
    let up = 0;
    p.av *= Math.exp(-dt * 0.6);
    if (S.alive && p.m !== 'free') {
      const dx = S.pos.x - p.x,
        dy = S.pos.y - p.y,
        dz = S.pos.z - p.z,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 2600 && Math.abs(dy) < 260) {
        const cl = -((S.vel.x - p.vx) * dx + (S.vel.z - p.vz) * dz) / d,
          k = clamp(1 - d / 2600, 0, 1) * (cl > 8 || d < 500 ? 1 : 0);
        if (k > 0) {
          up = (dy > 0 && p.y > 500 ? -1 : 1) * 7 * k;
          p.av = mix(p.av, (Math.cos(p.h) * dx + Math.sin(p.h) * dz > 0 ? -1 : 1) * 0.55 * k, Math.min(1, dt * 1.5));
        }
      }
    }
    if (p.m === 'app') {
      const q = Pl.RW[p.r],
        dx = p.x - q.a[0],
        dz = p.z - q.a[1],
        off = -dx * q.uz + dz * q.ux;
      p.s = dx * q.ux + dz * q.uz;
      const ahead = clamp(Math.abs(off) * 1.1, 900, 3200),
        D = TD - p.s,
        want = gy + 0.6 + Math.max(0, D) * GS;
      steer(p, Math.atan2(q.ux * ahead + q.uz * off, -(q.uz * ahead - q.ux * off)), dt);
      pace(p, D < 11500 ? 74 : D < 19000 ? mix(74, S0[2] * 0.88, ss(11500, 19000, D)) : S0[2] * 0.88, dt);
      p.fl = clamp(p.fl + clamp((D < 6500 ? 1 : D < 14000 ? 0.45 : 0) - p.fl, -0.05 * dt, 0.05 * dt), 0, 1);
      p.ge = clamp(p.ge + clamp((D < 8500 ? 1 : 0) - p.ge, -0.13 * dt, 0.13 * dt), 0, 1);
      /* level until it meets the glide path, then down along it */
      climb(p, clamp((want - p.y) * 0.25, -4, 0) - (want < p.y + 60 ? p.v * GS : 0) + up, dt, 1.4);
      p.pi += (0.035 + p.vs / p.v + 0.045 * (1 - p.fl * 0.4) - p.pi) * Math.min(1, dt * 0.9);
      p.y = Math.max(gy + 40, p.y + p.vs * dt);
      let dh = p.h - Math.atan2(q.ux, -q.uz);
      dh -= Math.round(dh / TAU) * TAU;
      /* the airport takes it from here: on the line, at the right height */
      if (p.s > -10500 && ((Math.abs(off) < 25 && Math.abs(dh) < 0.03 && Math.abs(want - p.y) < 25) || p.s > -6000)) {
        const t = p.to;
        if (t && t.f === p && !t.hit) {
          p.vy = p.vs;
          Ax.take(t, p);
        }
        far(p);
        return;
      }
    } else if (p.m === 'dep') {
      const air = true,
        alt = p.y - gy;
      pace(p, S0[2], dt, 0.9);
      const rot = p.v > S0[1] ? 1 : 0;
      p.pi += ((rot ? (air ? 0.06 + p.vs / Math.max(60, p.v) : 0.13) : 0) - p.pi) * Math.min(1, dt * (air ? 0.7 : 0.55));
      if (rot && p.pi > 0.07) {
        const v = alt > 400 ? room(p) : null;
        climb(p, (v ?? (p.T.k === 'biz' ? 17 : p.T.k === 'prop' ? 8 : 12) * (alt > 2400 ? clamp((3000 - alt) / 600, 0, 1) : 1)) + up, dt, 2);
      }
      p.y = Math.max(gy, p.y + p.vs * dt);
      p.ge = clamp(p.ge + clamp((alt < 35 ? 1 : 0) - p.ge, -0.12 * dt, 0.12 * dt), 0, 1);
      p.fl = clamp(p.fl + clamp((alt < 380 ? 0.45 : 0) - p.fl, -0.03 * dt, 0.03 * dt), 0, 1);
      if (alt > 130) steer(p, Math.atan2(p.tx - p.x, -(p.tz - p.z)), dt);
      else p.ro *= Math.exp(-dt);
      if (Math.hypot(p.x - p.tx, p.z - p.tz) < 1500 || Math.hypot(p.x, p.z - 6000) > 26000) {
        if (seen(p.x, p.y, p.z)) (p.tx += Math.sin(p.h) * 9000), (p.tz -= Math.cos(p.h) * 9000);
        else return far(p);
      }
    } else {
      let b;
      if (p.m === 'cru') {
        b = Math.atan2(p.tx - p.x, -(p.tz - p.z));
        const d = Math.hypot(p.tx - p.x, p.tz - p.z);
        if (d < 2500) {
          if (seen(p.x, p.y, p.z)) {
            /* somebody follows: turn round and cross once more */
            const a = Math.random() * TAU;
            p.tx = Math.cos(a) * 15000 + 1200;
            p.tz = Math.sin(a) * 15000 + 3500;
          } else p.w = 2 + Math.random() * 10;
        }
      } else {
        /* a minute straight, half a turn to the right, a minute back, half a turn */
        b = p.hd;
        let d = b - p.h;
        d -= Math.round(d / TAU) * TAU;
        if (Math.abs(d) < 0.25) {
          p.t -= dt;
          if (p.t < 0) {
            p.hd += PI;
            p.t = 45;
          }
          /* on the leg that leads to the beacon: over it */
          const cx = Math.cos(b),
            cz = Math.sin(b);
          if (Math.cos(b - p.h0) > 0) b -= clamp(((p.x - p.hx) * cx + (p.z - p.hz) * cz) * 0.0003, -0.22, 0.22);
        } else if (d < 0 && d < -1) b = p.h + 2.6;
      }
      steer(p, b, dt, p.m === 'hold' ? 0.38 : 0.36);
      climb(p, ((p.m === 'cru' ? room(p) : null) ?? clamp((p.ty - p.y) * 0.12, -6, 6)) + up, dt);
      p.y += p.vs * dt;
      pace(p, S0[2] * (p.m === 'hold' ? 0.84 : p.y < 1200 ? 0.86 : 1), dt);
      p.pi += (0.03 + p.vs / p.v - p.pi) * Math.min(1, dt * 0.8);
    }
    p.x += Math.sin(p.h) * p.v * dt;
    p.z -= Math.cos(p.h) * p.v * dt;
    p.vx = Math.sin(p.h) * p.v;
    p.vz = -Math.cos(p.h) * p.v;
    p.vy = p.vs;
    face(p);
  };
  /* ---------- helicopters ---------- */
  const HC2 = [[0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [1, 11], [1, 7]];
  for (let i = 0; i < NH; i++)
    Ft.H.push({ i, T: HE[HC2[i][0]], lv: HC2[i][1], x: 0, y: 300, z: 0, a: 0, v: 40, w: 0, pi: 0, ro: 0, on: 1, fall: 0, s: (i * 0.37 + 0.2) % 1, th: i * 0.1, tp: 60, tt: 0, hy: 120, ty: 300, gx: 0, gz: 0, job: null, vx: 0, vy: 0, vz: 0, q: new THREE.Quaternion(), o: null, dead: 0 });
  const heliUp = (h, a, r) => {
    h.x = Math.cos(a) * r;
    h.z = -900 + Math.sin(a) * r;
    h.y = h.ty = 260 + h.i * 22;
    h.a = a + PI / 2;
    h.v = 44;
    h.w = h.pi = h.ro = h.tt = h.fall = 0;
    h.on = 1;
    h.job = h.o = null;
  };
  const heli = (h, dt) => {
    /* in Zero's hands */
    if (h.held || h.air) return;
    /* where to: a slow round over the city, or a circle about the crash */
    const big = h.T === HE[1];
    let tx,
      tz,
      sp = big ? 52 : 44;
    const j = h.job;
    if (j) {
      const dx = h.x - j.x,
        dz = h.z - j.z,
        d = Math.hypot(dx, dz) || 1,
        an = Math.atan2(dz, dx) + (d < j.r * 1.6 ? 0.5 : 0.12);
      tx = j.x + Math.cos(an) * j.r;
      tz = j.z + Math.sin(an) * j.r;
      sp = d > j.r * 2 ? 68 : 21;
      h.ty = Math.max(j.y + 75 + h.i * 16, h.tp + 38);
    } else {
      h.tt -= dt;
      if (!(h.tt > 0) || Math.hypot(h.gx - h.x, h.gz - h.z) < 250) {
        const a = Math.random() * TAU,
          r = mix(900, 3400, Math.random());
        h.gx = clamp(S.pos.x + S.vel.x * 9 + Math.cos(a) * r, -7000, 7000);
        h.gz = clamp(S.pos.z + S.vel.z * 9 + Math.sin(a) * r, -8000, 8500);
        h.tt = 70;
        h.hy = mix(70, 190, Math.random()) + (big ? 60 : 0);
      }
      tx = h.gx;
      tz = h.gz;
      h.ty = h.tp + h.hy;
      /* round the mountain, not over it */
      const I = typeof Vs !== 'undefined' && Vs.I;
      if (I) {
        const dx = h.x - I.x,
          dz = h.z - I.z,
          d = Math.hypot(dx, dz) || 1;
        if (d < I.R + 700) {
          tx = h.x + (dx / d) * 900 - (dz / d) * 300;
          tz = h.z + (dz / d) * 900 + (dx / d) * 300;
        }
      }
    }
    if ((h.th -= dt) < 0) {
      h.th = 0.5;
      let t = GY;
      for (let k = 0; k < 8; k++) {
        const q = k * sp * 1.1;
        for (let e = -14; e < 15; e += 14) t = Math.max(t, City.top(h.x + Math.cos(h.a) * q - Math.sin(h.a) * e, h.z + Math.sin(h.a) * q + Math.cos(h.a) * e));
      }
      /* the bridge with its towers, and whatever famous thing stands near */
      const A = typeof Vs !== 'undefined' && Vs.A;
      if (A) {
        const B = Vs.B,
          ux = B[0] - A[0],
          uz = B[1] - A[1];
        for (let k = 0; k < 2; k++) {
          const x = h.x + Math.cos(h.a) * sp * 9 * k - A[0],
            z = h.z + Math.sin(h.a) * sp * 9 * k - A[1],
            u = clamp((x * ux + z * uz) / (ux * ux + uz * uz), 0, 1);
          if (Math.hypot(x - ux * u, z - uz * u) < 420) t = Math.max(t, 215);
        }
      }
      for (const o of Br.near(h.x, h.z, 380)) if (!o.tmp) t = Math.max(t, o.y + o.K.hi[1] * o.s);
      h.tp = t;
    }
    let d = Math.atan2(tz - h.z, tx - h.x) - h.a;
    d -= Math.round(d / TAU) * TAU;
    const w = clamp(d * 0.7, -0.32, 0.32) * (h.v < 30 ? 1.5 : 1);
    h.w += (w - h.w) * Math.min(1, dt * 1.4);
    h.a += h.w * dt;
    h.v += clamp(sp - h.v, -4 * dt, 4 * dt);
    const vy = clamp((h.ty - h.y) * 0.35, -7, h.ty - h.y > 40 ? 16 : 10);
    h.vy += (vy - h.vy) * Math.min(1, dt * 1.6);
    h.y += h.vy * dt;
    h.vx = Math.cos(h.a) * h.v;
    h.vz = Math.sin(h.a) * h.v;
    h.x += h.vx * dt;
    h.z += h.vz * dt;
    h.pi += ((-0.16 * h.v) / 60 - clamp((sp - h.v) * 0.02, -0.12, 0.12) - h.pi) * Math.min(1, dt * 1.2);
    h.ro += (Math.atan((h.w * h.v) / 9.8) - h.ro) * Math.min(1, dt * 2);
  };
  const faceH = (h) => {
    E0.set(h.pi, -h.a - PI / 2, -h.ro, 'YXZ');
    h.q.setFromEuler(E0);
  };
  /* ================= two aircraft meet ================= */
  /* corners of an aircraft that can touch something, and whether a point lies in one */
  const corners = (T) => {
    const o = [],
      put = () => o.push(X, Y, Z);
    if (T.B) {
      for (let z = T.z0; z <= T.z1; z += T.L / 9) for (let k = 0; k < 6; k++) bodyP(T, z, (k / 6) * TAU), put();
      for (const r of T.rot) for (let k = 0; k < 10; k++) o.push(r[0] + Math.sin(k * 0.628) * r[3], r[1], r[2] + Math.cos(k * 0.628) * r[3]);
      return new Float32Array(o);
    }
    for (let z = -T.L / 2; z <= T.L / 2; z += 2.4) for (let k = 0; k < 6; k++) hullP(T, z, (k / 6) * TAU), put();
    for (const s of [-1, 1]) {
      for (let t = 0.08; t <= 1.001; t += 0.077) for (const x of [0.02, 0.45, 0.97]) wingP(T.W1, t, x, 0, s), put();
      for (let t = 0.2; t <= 1.001; t += 0.2) for (const x of [0.02, 0.97]) wingP(T.S1, t, x, 0, s, 0), put();
    }
    for (let t = 0.1; t <= 1.001; t += 0.15) for (const x of [0.02, 0.97]) wingP(T.F1, t, x, 0, 1, 0), put();
    for (const e of T.eng) for (const u of [0, 0.5, 1]) for (let k = 0; k < 4; k++) o.push(e[0] + Math.sin(k * 1.57) * e[4], e[1] + Math.cos(k * 1.57) * e[4], e[2] + u * e[3]);
    return new Float32Array(o);
  };
  const flat = (A, x, y, z, pad, up) => {
    /* x along the span, y through it */
    const t = up ? 0 : atX(A, x);
    let i = t * WT;
    if (up) {
      /* a fin: find the height */
      let a = 0;
      while (a < WT && A[(a + 1) * 7 + 1] < x) a++;
      const p = A[a * 7 + 1],
        q = A[Math.min(WT, a + 1) * 7 + 1];
      i = a + (q > p ? clamp((x - p) / (q - p), 0, 1) : 0);
    }
    const a = Math.min(WT - 1, i | 0) * 7,
      f = i - Math.min(WT - 1, i | 0),
      g = (k) => A[a + k] + (A[a + 7 + k] - A[a + k]) * f,
      c = g(3);
    return z > g(2) - pad && z < g(2) + c + pad && Math.abs(y - (up ? 0 : g(1))) < c * g(4) * 0.55 + pad;
  };
  const inT = (T, x, y, z, pad) => {
    if (T.B) {
      if (z > T.z0 - pad && z < T.z1 + pad) {
        const c = (T.f[0](z) + T.f[1](z)) / 2;
        bodyP(T, clamp(z, T.z0, T.z1), Math.atan2(x, y - c));
        if (Math.hypot(x, y - c) < Math.hypot(X, Y - c) + pad) return 'hull';
      }
      for (const r of T.rot) if (Math.abs(y - r[1]) < 0.35 + pad && Math.hypot(x - r[0], z - r[2]) < r[3]) return 'rotor';
      return null;
    }
    if (Math.abs(z) < T.L / 2 + pad) {
      const zz = clamp(z, -T.L / 2, T.L / 2),
        u = T.inv[clamp(Math.round(((zz + T.L / 2) / T.L) * 2000), 0, 2000)] * HT,
        cy = T.ht[Math.min(HT, Math.round(u)) * 7];
      if (Math.abs(x) < T.W * 0.5 + pad && Math.abs(y) < T.D) {
        hullP(T, zz, Math.atan2(x, y - cy));
        if (Math.hypot(x, y - cy) < Math.hypot(X, Y - cy) + pad) return 'hull';
      }
    }
    const ax = Math.abs(x);
    if (ax < T.span / 2 + pad && flat(T.W1, ax, y, z, pad)) return x < 0 ? 'wingL' : 'wingR';
    for (let i = 0; i < T.eng.length; i++) {
      const e = T.eng[i];
      if (z > e[2] - pad && z < e[2] + e[3] + pad && Math.hypot(x - e[0], y - e[1]) < e[4] + pad) return 'eng';
    }
    if (ax < T.stab.at(-1)[0] + pad && flat(T.S1, ax, y, z, pad)) return 'stab';
    if (ax < 1 && y > 0 && y < T.fin.at(-1)[1] + pad && flat(T.F1, y, x, z, pad, 1)) return 'fin';
    return null;
  };
  /* the player's own aircraft, by the names of its parts */
  const in7 = (x, y, z, pad) => {
    const ax = Math.abs(x);
    if (z > -33.5 - pad && z < 37 + pad) {
      const k = z < -24 ? Math.sqrt(clamp((z + 34) / 10, 0, 1)) : z > 14 ? 1 - ((z - 14) / 24) * 0.85 : 1,
        hi = (z < -8 ? 5.1 : mix(5.1, 3.4, ss(-8, 2, z))) * k,
        lo = -3.7 * k + (z > 14 ? (z - 14) * 0.05 : 0);
      if (ax < 3.25 * k + pad && y < hi + pad && y > lo - pad) return z < -9 ? 'fusF' : z < 14 ? 'fusM' : 'fusA';
    }
    if (ax < 32.9 + pad) {
      const u = clamp((ax - 3) / 29.6, 0, 1),
        c = mix(7.6, 2, Math.pow(u, 0.75)),
        m = -1 + (ax - 3) * 0.63;
      if (Math.abs(z - m) < c + pad && Math.abs(y - (-1.7 + ax * 0.095)) < mix(0.75, 0.2, u) + pad) return (ax > 17.4 ? 'wo' : 'wi') + (x < 0 ? 'L' : 'R');
    }
    for (const [n, ex, ey, ez] of E7) if (Math.abs(z - ez) < 3.4 + pad && Math.hypot(x - ex, y - ey) < 1.45 + pad) return n;
    if (ax < 11.2 + pad && Math.abs(y - (1.5 + ax * 0.1)) < 0.5 + pad && Math.abs(z - (29.5 + ax * 0.68)) < mix(4.6, 1.6, clamp(ax / 11, 0, 1)) + pad) return 'st' + (x < 0 ? 'L' : 'R');
    if (ax < 0.7 + pad && y > 2 && y < 13.4 + pad && Math.abs(z - (25.5 + (y - 3) * 0.85)) < mix(6, 2.4, clamp((y - 3) / 10, 0, 1)) + pad) return 'fin';
    return null;
  };
  const E7 = [['e1', -21.2, -3.4, 0.5], ['e2', -11.9, -4.4, -6.8], ['e3', 11.9, -4.4, -6.8], ['e4', 21.2, -3.4, 0.5]];
  /* its corners, taken from the same shape */
  const C7 = (() => {
    const o = [];
    for (let z = -33; z <= 36; z += 2.6) {
      const k = z < -24 ? Math.sqrt(clamp((z + 34) / 10, 0, 1)) : z > 14 ? 1 - ((z - 14) / 24) * 0.85 : 1;
      o.push(0, (z < -8 ? 5 : 3.4) * k, z, 0, -3.6 * k, z, 3.2 * k, 0, z, -3.2 * k, 0, z, 2.3 * k, (z < -8 ? 3.4 : 2.4) * k, z, -2.3 * k, (z < -8 ? 3.4 : 2.4) * k, z);
    }
    for (const s of [-1, 1]) {
      for (let x = 4; x < 33; x += 2.4) {
        const u = (x - 3) / 29.6,
          c = mix(7.6, 2, Math.pow(u, 0.75)) * 0.96,
          m = -1 + (x - 3) * 0.63;
        for (const q of [-1, 0, 1]) o.push(s * x, -1.7 + x * 0.095, m + q * c);
      }
      for (let x = 2; x < 11.2; x += 2.2) o.push(s * x, 1.5 + x * 0.1, 29.5 + x * 0.68 - 3.6, s * x, 1.5 + x * 0.1, 29.5 + x * 0.68 + 2.6);
    }
    for (let y = 4; y < 13.5; y += 1.8) o.push(0, y, 25.5 + (y - 3) * 0.85 - 4, 0, y, 25.5 + (y - 3) * 0.85 + 3.4);
    for (const [, x, y, z] of E7) for (const q of [-3.2, 0, 3.2]) o.push(x, y + 1.4, z + q, x, y - 1.4, z + q, x + 1.4, y, z + q, x - 1.4, y, z + q);
    return new Float32Array(o);
  })();
  const hitR = { p: V3(), a: '', b: '' };
  const Qi = new THREE.Quaternion(),
    Qj = new THREE.Quaternion();
  /* did the player and this one touch during the last dt? Both moved: look at as many moments as it takes */
  const meet = (T, x, y, z, vx, vy, vz, q, dt) => {
    const rx = vx - S.vel.x,
      ry = vy - S.vel.y,
      rz = vz - S.vel.z,
      n = clamp(Math.ceil((Math.sqrt(rx * rx + ry * ry + rz * rz) * dt) / 1.3), 1, 8);
    T.cn ??= corners(T);
    Qi.copy(S.q).invert();
    Qj.copy(q).invert();
    for (let k = n - 1; k >= 0; k--) {
      const b = (k / n) * dt,
        ox = x - S.pos.x - rx * b,
        oy = y - S.pos.y - ry * b,
        oz = z - S.pos.z - rz * b;
      for (let i = 0; i < T.cn.length; i += 3) {
        V0.set(T.cn[i], T.cn[i + 1], T.cn[i + 2]).applyQuaternion(q);
        V0.x += ox;
        V0.y += oy;
        V0.z += oz;
        if (V0.x * V0.x + V0.y * V0.y + V0.z * V0.z > 1700) continue;
        V1.copy(V0).applyQuaternion(Qi);
        const w = in7(V1.x, V1.y, V1.z, 0.1);
        if (w) {
          hitR.a = w;
          hitR.p.copy(V0).add(S.pos);
          hitR.b = inT(T, T.cn[i], T.cn[i + 1], T.cn[i + 2], 0.5) || 'hull';
          return true;
        }
      }
      for (let i = 0; i < C7.length; i += 3) {
        V0.set(C7[i], C7[i + 1], C7[i + 2]).applyQuaternion(S.q);
        V1.set(V0.x - ox, V0.y - oy, V0.z - oz).applyQuaternion(Qj);
        if (Math.abs(V1.z) > T.L || Math.abs(V1.x) > (T.span || 22)) continue;
        const w = inT(T, V1.x, V1.y, V1.z, 0.1);
        if (w) {
          hitR.b = w;
          hitR.a = in7(C7[i], C7[i + 1], C7[i + 2], 0.5) || 'fusM';
          hitR.p.copy(V0).add(S.pos);
          return true;
        }
      }
    }
    return false;
  };
  Ft.meet = meet;
  Ft.hitR = hitR;
  /* ---------- it comes apart ---------- */
  const burn = [] /* engines and torn wings that burn: o, piece, how long, size */,
    mist = [];
  const spark = (p, v, n, w) => {
    for (let i = 0; i < n; i++)
      Fx.emit?.({
        p: V0.set(p.x + rn() * w, p.y + rn() * w, p.z + rn() * w),
        v: V1.set(v.x + rn() * 60, v.y + rn() * 46, v.z + rn() * 60),
        s: 0.05 + Math.random() * 0.07,
        type: 2,
        life: 0.4 + Math.random() * 1.1,
        a: 1.5,
        c: [1, 0.74, 0.4],
        drag: 0.6,
        streak: 0.02,
      });
  };
  const fuel = (p, v, n, w) => {
    for (let i = 0; i < n; i++)
      Fx.emit?.({
        p: V0.set(p.x + rn() * w, p.y + rn() * w * 0.5, p.z + rn() * w),
        v: V1.set(v.x * 0.72 + rn() * 9, v.y * 0.5 + rn() * 6, v.z * 0.72 + rn() * 9),
        s: 1.1 + Math.random() * 1.4,
        gs: 7,
        type: 0,
        life: 0.9 + Math.random() * 1.1,
        a: 0.2,
        c: [0.8, 0.83, 0.86],
        drag: 1.9,
      });
  };
  /* the whole one goes out of the picture, the same in pieces takes its place and flies on */
  const open = (b, T, lv, sd, gear, w) => {
    const K = Ft.kit(T, 1),
      o = Br.add(K, { x: b.x, y: b.y, z: b.z, q: b.q, paint: Ft.paint(T), lv, sd, tmp: 1 });
    o.ac = b;
    o.born = G.t;
    if (gear < 0.5) for (let i = 0; i < K.n; i++) if (K.nm[i] === 'gear') Br.hide(o, i);
    Br.free(o, V2.set(b.vx, b.vy, b.vz), w);
    b.o = o;
    return o;
  };
  /* p where, v the speed of what struck it, a which part of it: wingL, hull, eng, ... , e how hard (1 a wing tip, 3 head-on) */
  const smash = (b, T, p, v, a, e) => {
    if (b.o) return;
    if ((b.y || 0) > GY + 60 && typeof Nw !== 'undefined') Nw.ev('midair');
    if (b.ax) Ax.out(b);
    const air = !T.B,
      o = open(b, T, b.lv, b.sd, b.ge ?? 1, V4_.set(b.pi * 0, 0, 0)),
      own = V2.set(b.vx, b.vy, b.vz),
      P = p.clone(),
      U = v.clone(),
      K = o.K;
    /* what struck it does not stop at the skin: it ploughs on along the line they met on until its force is spent */
    const dir = U.clone().sub(own),
      rel = dir.length();
    dir.divideScalar(rel || 1);
    const deep = a === 'hull' ? e * (air ? 9 : 4) : e * 2.6,
      r0 = clamp((air ? 1.3 : 0.8) + e * (air ? 0.75 : 0.5), 0.8, T.D * 0.62);
    for (let s = 0, k = 0; s <= deep && k < 9; s += r0 * 1.5, k++) {
      const f = 1 - s / (deep + 3);
      Br.hit(o, P.clone().addScaledVector(dir, s), r0 * (0.7 + 0.45 * f), own.clone().addScaledVector(dir, rel * (0.25 + 0.6 * f)), 0.3 + e * 0.3 * f);
    }
    /* a wing that is struck folds at its root under its own lift */
    if (a[0] === 'w' && e > 0.8 && Math.random() < 0.3 + e * 0.25) {
      const s = a === 'wingL' ? -1 : 1,
        q = Ft.wingP(T.W1, 0.12 + Math.random() * 0.14, 0.4, 0, s);
      Br.tear(o, V3(...q).applyQuaternion(b.q).add(V3(b.x, b.y, b.z)), 1.2);
    }
    if (b.ax && b.y < GY + 9 && air && e > 0.5) {
      /* standing, it cannot give way: the hull breaks before and behind the wing, legs fold, it comes down on its belly */
      const w = T.wing[0],
        l = P.clone().sub(V3(b.x, b.y, b.z)).applyQuaternion(b.q.clone().conjugate()).z,
        /* right through on the side that was struck, the other end only gives */
        fore = l < w[2] + w[3] * 0.5,
        k = 0.5 + e * 0.2,
        j = T.D * 0.4;
      Br.cut(o, w[2] - 1.2 - Math.random() * 2, fore && e > 0.9 ? 1 : k, j);
      Br.cut(o, w[2] + w[3] + 1.5 + Math.random() * 3, !fore && e > 0.9 ? 1 : k, j);
      for (let i = 0; i < K.n; i++) if (K.nm[i] === 'gear' && Math.random() < 0.45 + e * 0.3) Br.cutOff(o, i);
    }
    /* and it is thrown round: the blow acts far from its middle */
    let main = null;
    for (const c of Br.C) if (c.o === o && !c.dead && (!main || c.n > main.n)) main = c;
    if (main) {
      const c = main,
        x = P.x - c.x,
        y = P.y - c.y,
        z = P.z - c.z,
        k = Math.min(0.12, ((air ? 9e3 : 1.4e3) * e) / c.m) / (0.12 * c.R * c.R),
        jx = U.x - own.x,
        jy = U.y - own.y,
        jz = U.z - own.z,
        mx = air ? 1.1 : 3.5;
      c.wx += clamp((y * jz - z * jy) * k, -mx, mx) + rn() * 0.12;
      c.wy += clamp((z * jx - x * jz) * k, -mx, mx) + rn() * 0.12;
      c.wz += clamp((x * jy - y * jx) * k, -mx, mx) + rn() * 0.5;
      /* the frames are bent all along it: more of it opens in the next seconds */
      c.hurt = air ? e * 0.16 : e * 0.35;
      /* three tonnes do not stop a jumbo: they go with it */
      const f = air ? 0.1 * clamp(25e4 / (25e4 + c.m), 0, 1) : 0.45;
      c.vx += jx * f;
      c.vy += jy * f + (air ? 0 : 5);
      c.vz += jz * f;
      if (T.B) c.wy += (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.8); /* nothing holds it against its own rotor any more */
    }
    spark(P, V3().copy(U).lerp(own, 0.5), 60, 3);
    if (air && e > 0.5) {
      /* what is inside comes out where it was opened: skin, frames, blankets, looms, bags, a few seats */
      const q = V3().copy(U).lerp(own, 0.55),
        k = Math.min(1.6, e * 0.55) * (T.D > 5 ? 1 : 0.55);
      Sh.skin?.(P, q, Math.round(30 * k), 16, 0.8, { r: T.D * 0.6 });
      for (const [n, c] of a === 'hull' ? [['rib', 16], ['insul', 22], ['liner', 20], ['cable', 9], ['bag', 18], ['seat', T.k === 'lift' ? 0 : 14], ['glass', 30]] : [['rib', 20], ['beam', 8], ['cable', 6]])
        if (c) Sh.bits?.(n, P, q, Math.round(c * k), 15, { r: T.D * 0.55, fire: 0.06 });
      Gt.burst?.('skin', P, q, 700, 26, { r: T.D * 0.6 });
    }
    if (air) {
      fuel(P, V3().copy(U).lerp(own, 0.6), a[0] === 'w' ? 26 : 9, 5);
      mist.push({ o, i: near(o, P, a[0] === 'w' ? 'wing' : null), t: a[0] === 'w' ? 5 : 1.5 });
    }
    /* one engine or two catch fire, not the sky */
    let n = 0;
    for (let i = 0; i < K.n && n < 3; i++)
      if (K.nm[i] === (T.B ? 'core' : 'fan') && Math.random() < (a === 'eng' ? 0.9 : 0.45)) {
        burn.push({ o, i, t: 14 + Math.random() * 16, s: T.B ? 0.45 : clamp(T.D * 0.17, 0.4, 1.1) });
        n++;
      }
    const c = G.cam.position;
    Snd.at?.('impact', P, c, 1.1, 0.95);
    Snd.at?.('crunch', P, c, 1.2, 0.8);
    Snd.at?.('tear', P, c, 1.1, 0.7);
    return o;
  };
  Ft.smash = smash;
  /* ---------- struck by a missile ----------
     a warhead of ten kilos does not dissolve an airliner. It tears a hole where it goes off, sets the engine or the wing beside it on fire, and what is loose streams out behind;
     the crew holds it for a few seconds, it leans over to the wounded side, something goes up a second time, a wing or the hull gives way, and only then it falls */
  const WD = [];
  Ft.wound = (b, T, p, v) => {
    if (b.o) return;
    if (b.ax) Ax.out(b);
    const o = open(b, T, b.lv, b.sd, b.ge ?? 0, V4_.set(0, 0, 0)),
      K = o.K,
      own = V3(b.vx || 0, b.vy || 0, b.vz || 0),
      dir = v.clone().normalize(),
      big = clamp(T.D / 4, 0.45, 1.5),
      l = p.clone().sub(V3(b.x, b.y, b.z)).applyQuaternion(b.q.clone().conjugate());
    Br.hit(o, p, 0.9 + 0.75 * big, own.clone().addScaledVector(dir, 26), 0.75);
    spark(p, own, 90, 2.5);
    Po.bang(p.clone(), own, 2.6 * big, 1);
    const q = own.clone().multiplyScalar(0.8);
    Sh.skin?.(p, q, Math.round(34 * big), 19, 0.75, { r: T.D * 0.4, fire: 0.22 });
    for (const [n, c] of [['rib', 16], ['beam', 6], ['cable', 10], ['insul', 12]]) Sh.bits?.(n, p, q, Math.round(c * big), 16, { r: T.D * 0.4, fire: 0.2 });
    Gt.burst?.('skin', p, q, 900, 30, { r: T.D * 0.5 });
    /* what burns: the engine it flew into, and the edge of the hole */
    const i = near(o, p, T.B ? 'core' : 'fan'),
      j = near(o, p, null);
    for (const [e, s] of [[i, 1.25], [j, 1]]) burn.push({ o, i: e, t: 40, s: s * clamp(T.D * 0.2, 0.42, 1.3) });
    if (Math.abs(l.x) > T.D * 0.55) mist.push({ o, i: near(o, p, 'wing'), t: 7 });
    const sd = l.x < 0 ? -1 : 1,
      wing = Math.abs(l.x) > T.D * 0.55 && !T.B;
    WD.push((b.wd = { b, o, T, i: j, k2: i, l, sd, t: 0, big, nx: 0.1, b2: 0.9 + Math.random() * 2, end: T.B ? 1.4 + Math.random() * 2.5 : 3.6 + Math.random() * 4, wing, ro: 0, tr: Rx.trail(1, { life: 10, w: 1.5 * big, gr: 1.9, a: 3.4, step: 6.5, swirl: 1.5, thin: 0.55, k: 2 }) }));
    /* now and then the first one already finds the tank */
    if (Math.random() < 0.16) (b.wd.b2 = 0.12), (b.wd.pop = 0.35 + Math.random() * 0.8);
    const c = G.cam.position;
    Snd.at?.('boom', p, c, 1.3, 1);
    Snd.at?.('tear', p, c, 1.1, 0.8);
    return o;
  };
  const wounded = (dt) => {
    for (let n = WD.length; n--; ) {
      const w = WD[n],
        o = w.o,
        at = { o, i: w.i };
      w.t += dt;
      let m = null;
      for (const c of Br.C) if (c.o === o && !c.dead && (!m || c.n > m.n)) m = c;
      const dead = !m || !Br.L.includes(o) || w.t > 40 || m.y < City.ground(m.x, m.z) + 5;
      if (dead) {
        /* there are only so many trails: it may never have got one */
        if (w.tr) w.tr.live = 0;
        w.b.wd = null;
        WD.splice(n, 1);
        continue;
      }
      const vel = V1.set(m.vx, m.vy, m.vz).clone();
      /* the edge of the hole: the nearest piece that still hangs on the greater part */
      if (o.D[w.i * 8 + 3] !== 1 || w.mn !== m.n) {
        w.mn = m.n;
        let bd = 1e9;
        for (let q = 0, c = o.K.c; q < m.n; q++) {
          const i = m.id[q],
            e = (c[i * 3] - w.l.x) ** 2 + (c[i * 3 + 1] - w.l.y) ** 2 + (c[i * 3 + 2] - w.l.z) ** 2;
          if (e < bd && o.D[i * 8 + 3] === 1) (bd = e), (w.i = at.i = i);
        }
      }
      const ok = where(at, 0);
      const P = ok ? V3(at.x, at.y, at.z) : V3(m.x, m.y, m.z);
      Rx.lay(w.tr, P, 1, vel);
      w.P = P;
      w.v = vel;
      /* it can still be aimed at and hit again */
      w.b.x = m.x;
      w.b.y = m.y;
      w.b.z = m.z;
      w.b.vx = vel.x;
      w.b.vy = vel.y;
      w.b.vz = vel.z;
      if (w.pop > 0 && (w.pop -= dt) <= 0) apart(w);
      const young = 1 - ss(0.5, 5, w.t);
      if (Math.random() < dt * (14 + 60 * young)) spark(P, vel.clone().multiplyScalar(0.8), 2 + ((Math.random() * 4) | 0), 1.2);
      if ((w.nx -= dt) < 0) {
        w.nx = 0.12 + Math.random() * (0.3 + 0.5 * (1 - young));
        const q = vel.clone().multiplyScalar(0.82);
        Sh.skin?.(P, q, 1 + ((Math.random() * 3 * w.big) | 0), 7, 0.6, { r: 1.6, fire: 0.25 });
        if (Math.random() < 0.4) Sh.bits?.(['rib', 'cable', 'insul'][(Math.random() * 3) | 0], P, q, 2, 8, { r: 1.4, fire: 0.3 });
        /* and now and then a whole panel round the hole works loose */
        if (Math.random() < 0.28) {
          const K = o.K,
            c = K.c;
          for (let t = 0; t < 40; t++) {
            const i = (Math.random() * K.n) | 0;
            if (o.D[i * 8 + 3] !== 1 || i === w.i || i === w.k2) continue;
            if (Math.hypot(c[i * 3] - w.l.x, c[i * 3 + 1] - w.l.y, c[i * 3 + 2] - w.l.z) > 2.6 + w.t) continue;
            Br.cutOff(o, i);
            break;
          }
        }
      }
      if (w.t < w.end) {
        /* the crew holds it as long as it goes: it leans over, more and more, and the nose drops */
        const c = m;
        Qi.set(c.a, c.b, c.c, c.d);
        V2.set(0, 0, -1).applyQuaternion(Qi);
        const f = V2.clone(),
          r = V2.set(1, 0, 0).applyQuaternion(Qi).clone(),
          hold = w.t / w.end,
          ro = w.sd * (0.03 + 0.34 * hold * hold) + 0.05 * Math.sin(w.t * 2.1 + w.big * 9),
          pi = -(0.012 + 0.06 * hold) + 0.02 * Math.sin(w.t * 1.7),
          k = 1 - Math.exp(-dt * 2.2);
        c.wx += (f.x * ro + r.x * pi - c.wx) * k;
        c.wy += (f.y * ro + r.y * pi - w.sd * 0.04 - c.wy) * k;
        c.wz += (f.z * ro + r.z * pi - c.wz) * k;
      } else if (!w.gone) {
        w.gone = 1;
        Po.bang(P.clone(), vel, 3 * w.big, 1);
        /* a helicopter has no wing that could come off: looking for one stopped the whole game */
        if ((w.T.W1 || w.T.wing) && (w.wing || Math.random() < 0.35)) {
          const q = Ft.wingP(w.T.W1 || w.T.wing, 0.1 + Math.random() * 0.16, 0.4, 0, w.sd);
          /* the piece of the wing that lies there, wherever it is now */
          let b = -1,
            bd = 1e9;
          for (let i = 0, c = o.K.c; i < o.K.n; i++) {
            const e = (c[i * 3] - q[0]) ** 2 + (c[i * 3 + 1] - q[1]) ** 2 + (c[i * 3 + 2] - q[2]) ** 2;
            if (e < bd && o.D[i * 8 + 3] === 1) (bd = e), (b = i);
          }
          const g = { o, i: b };
          if (b >= 0 && where(g, 0)) Br.tear(o, V3(g.x, g.y, g.z), 1.7);
          Br.tear(o, P, 1.2);
        } else {
          Br.cut(o, w.l.z, 1, w.T.D * 0.4);
          m.chg = 1;
        }
        Sh.skin?.(P, vel, Math.round(40 * w.big), 20, 0.9, { r: 3, fire: 0.15 });
        Gt.burst?.('skin', P, vel, 900, 28, { r: 3 });
        Snd.at?.('tear', P, G.cam.position, 1.3, 0.65);
      }
      if (!w.two && w.t > w.b2) {
        w.two = 1;
        /* the tank beside it */
        Rx.blast(P.clone(), vel, 6 + 4 * w.big);
        Br.tear(o, P, 0.7);
        spark(P, vel, 60, 3);
        Snd.at?.('boom', P, G.cam.position, 1.1, 0.8);
      }
    }
  };
  Ft.WD = WD;
  /* struck once more while it falls: a new hole at the new place, a new fire. How much it can take is not known beforehand: it may fly on, lose a wing, or go to pieces in the air */
  Ft.again = (w, p, v) => {
    const o = w.o;
    if (!w.P || !Br.L.includes(o)) return;
    w.hits = (w.hits || 1) + 1;
    const vel = w.v.clone(),
      g = { o, i: 0 };
    let bd = 1e9,
      q = -1;
    /* the piece that lies nearest to where it struck and still hangs on */
    for (let i = 0; i < o.K.n; i++) {
      if (o.D[i * 8 + 3] !== 1) continue;
      g.i = i;
      if (!where(g, 0)) continue;
      const e = (g.x - p.x) ** 2 + (g.y - p.y) ** 2 + (g.z - p.z) ** 2;
      if (e < bd) (bd = e), (q = i);
    }
    if (q < 0) return;
    g.i = q;
    where(g, 0);
    const P = V3(g.x, g.y, g.z);
    Po.bang(P.clone(), vel, 3 * w.big, 1);
    Rx.blast(P.clone(), vel, 7 + 3 * w.big);
    Br.tear(o, P, 1 + 0.35 * w.hits);
    burn.push({ o, i: q, t: 34, s: clamp(w.T.D * 0.22, 0.5, 1.4) });
    spark(P, vel, 110, 3);
    Sh.skin?.(P, vel, Math.round(46 * w.big), 22, 0.9, { r: 3, fire: 0.25 });
    for (const [k, c] of [['rib', 14], ['beam', 7], ['cable', 10], ['insul', 12]]) Sh.bits?.(k, P, vel, Math.round(c * w.big), 18, { r: 2.6, fire: 0.25 });
    Gt.burst?.('skin', P, vel, 800, 30, { r: 3 });
    Snd.at?.('boom', P, G.cam.position, 1.3, 0.95);
    Snd.at?.('tear', P, G.cam.position, 1.1, 0.75);
    w.end = Math.min(w.end, w.t + 0.3 + Math.random() * 1.6);
    if (w.hits > 2 || Math.random() < 0.45) w.pop = 0.05 + Math.random() * 0.45;
    void v;
  };
  /* the tanks go up: it ends there, in the air, and comes down in many burning pieces */
  const apart = (w) => {
    const o = w.o,
      P = w.P.clone(),
      vel = w.v.clone();
    if (w.ap) return;
    w.ap = w.gone = 1;
    Bl.big?.(P.clone(), vel.clone().multiplyScalar(0.5), 2.2 + w.big);
    Rx.blast(P.clone(), vel, 17);
    Br.cut(o, w.l.z, 1, w.T.D * 0.4);
    const g = { o, i: 0 };
    for (let k = 0; k < 7; k++) {
      for (let t = 0; t < 20; t++) {
        g.i = (Math.random() * o.K.n) | 0;
        if (o.D[g.i * 8 + 3] === 1 && where(g, 0)) break;
      }
      if (!where(g, 0)) continue;
      const q = V3(g.x, g.y, g.z);
      Br.tear(o, q, 1.4);
      if (k < 4) burn.push({ o, i: near(o, q, null), t: 26, s: 1 });
      Sh.skin?.(q, vel, Math.round(26 * w.big), 34, 1, { r: 3, fire: 0.35 });
    }
    spark(P, vel, 240, 4);
    Gt.burst?.('skin', P, vel, 1600, 44, { r: 5 });
    Snd.at?.('boom', P, G.cam.position, 1.6, 0.65);
    Bl.shake = Math.max(Bl.shake || 0, 1.1 * ss(1400, 100, P.distanceTo(G.cam.position)));
  };
  const near = (o, p, nm) => {
    let b = 0,
      d = 1e9;
    const K = o.K;
    for (let i = 0; i < K.n; i++) {
      if (nm && K.nm[i] !== nm) continue;
      V0.set(K.c[i * 3], K.c[i * 3 + 1], K.c[i * 3 + 2]).applyQuaternion(o.ac.q);
      const e = (V0.x + o.x - p.x) ** 2 + (V0.y + o.y - p.y) ** 2 + (V0.z + o.z - p.z) ** 2;
      if (e < d) {
        d = e;
        b = i;
      }
    }
    return b;
  };
  /* where a piece is now, and how fast: from its row in the table and the one before */
  const where = (b, dt) => {
    const D = b.o.D,
      j = b.i * 8,
      K = b.o.K;
    if (D[j + 3] !== 1) return false;
    Qi.set(D[j + 4], D[j + 5], D[j + 6], D[j + 7]);
    V0.set(K.c[b.i * 3], K.c[b.i * 3 + 1], K.c[b.i * 3 + 2]).applyQuaternion(Qi);
    const x = V0.x + D[j],
      y = V0.y + D[j + 1],
      z = V0.z + D[j + 2];
    if (b.x !== undefined && dt > 0) {
      const k = Math.min(1, dt * 12);
      b.vx = mix(b.vx || 0, (x - b.x) / dt, k);
      b.vy = mix(b.vy || 0, (y - b.y) / dt, k);
      b.vz = mix(b.vz || 0, (z - b.z) / dt, k);
    }
    b.x = x;
    b.y = y;
    b.z = z;
    return true;
  };
  const fires = (dt) => {
    for (let k = burn.length; k--; ) {
      const b = burn[k];
      if ((b.t -= dt) < 0 || !where(b, dt) || !Br.L.includes(b.o) || b.y < -1) burn.splice(k, 1);
      else if (Math.random() < dt * 9 && Math.hypot(b.vx || 0, b.vz || 0) > 20)
        Fx.emit?.({ p: V0.set(b.x, b.y, b.z), v: V1.set((b.vx || 0) * 0.5, (b.vy || 0) * 0.5 + 1, (b.vz || 0) * 0.5), s: 0.9 * b.s, gs: 4, type: 0, life: 2.4, a: 0.4, c: [0.05, 0.047, 0.045], drag: 1 });
    }
    for (let k = mist.length; k--; ) {
      const b = mist[k];
      if ((b.t -= dt) < 0 || !where(b, dt)) mist.splice(k, 1);
      else if (Math.random() < dt * 34) fuel(V4_.set(b.x, b.y, b.z), V2.set(b.vx || 0, b.vy || 0, b.vz || 0), 1, 2.5);
    }
  };
  /* what the player loses: a wing for a wing, everything for a head-on */
  const struck = (b, T, dt) => {
    const p = hitR.p.clone(),
      a = hitR.a,
      rel = Math.hypot(S.vel.x - b.vx, S.vel.y - b.vy, S.vel.z - b.vz),
      v = S.vel.clone(),
      small = T.B || T.D < 3,
      n = V3(b.vx, b.vy, b.vz).sub(S.vel).normalize(),
      e = clamp(rel / 75, 0.3, 3) * (hitR.b === 'hull' && a[0] === 'f' ? 1.25 : 1);
    S.shake = 1;
    if (b.ax && rel < 24 && b.y < GY + 9) {
      /* a bump at walking pace on the apron: a wing tip and a lot of paperwork */
      if (rel < 1.2) return;
      if (a[0] === 'w' && rel > 4) S.lose(a[2] === 'L' ? 'woL' : 'woR', p, n, v);
      S.vel.multiplyScalar(-0.12);
      b.v = 0;
      spark(p, v, 10, 1);
      Snd.at?.('crunch', p, G.cam.position, 1.2, 0.9);
      return;
    }
    if (rel < 9) {
      /* they rub along each other and part again */
      if (a[0] === 'f') Jet.dent?.(V0.copy(p).sub(S.pos).applyQuaternion(Qi.copy(S.q).invert()), V3(0, p.y > S.pos.y ? -1 : 1, 0), 3, 0.6, 0.8);
      spark(p, v, 14, 1);
      Snd.at?.('crunch', p, G.cam.position, 0.8, 1.1);
      const s = p.y > S.pos.y ? 1 : -1;
      S.vel.y -= s * 2.5;
      b.vs = (b.vs || 0) + s * 3;
      b.y += s * 0.4;
      return;
    }
    if (!Ft.re) Ft.rec = { b, T, t: G.t, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, q: b.q.clone() };
    smash(b, T, p, v, hitR.b, e);
    if (a[0] === 'f' && a !== 'fin') {
      if (small && rel < 160 && T.B) {
        Jet.dent?.(V0.copy(p).sub(S.pos).applyQuaternion(Qi.copy(S.q).invert()), n, 3.6, 1.6, 0.9);
        S.vel.multiplyScalar(0.97);
        S.w.x += rn() * 0.1;
        S.w.y += rn() * 0.12;
      } else S.wreckNow(p, n, S.V * clamp(rel / 160, 0.3, 1), S.gnd || b.y < GY + 9 ? 'gnd' : 'air');
    } else {
      S.lose(a, p, n, v);
      /* a large one takes the inner wing as well, and the blow is felt all through */
      const m = T.mass / (T.mass + 25e4);
      S.vel.x += (b.vx - v.x) * m * 0.12;
      S.vel.y += (b.vy - v.y) * m * 0.12;
      S.vel.z += (b.vz - v.z) * m * 0.12;
      if (a[0] === 'w') {
        S.w.y += (a[2] === 'L' ? 1 : -1) * clamp(rel * 0.0012, 0.03, 0.35);
        if (a[1] === 'i' && rel > 110 && hitR.b === 'hull') S.wreckNow(p, n, S.V * 0.5, S.gnd || b.y < GY + 9 ? 'gnd' : 'air');
      }
    }
  };
  /* everybody who is close enough to matter */
  const close = (p, dt) => {
    const dx = p.x - S.pos.x,
      dy = p.y - S.pos.y,
      dz = p.z - S.pos.z,
      d = dx * dx + dy * dy + dz * dz;
    if (d < 9e5 && !p.T.kit) need = p.T; /* get its pieces ready */
    if (d > 7000 || (Ft.re && Ft.re.b !== p) || !meet(p.T, p.x, p.y, p.z, p.vx, p.vy, p.vz, p.q, dt)) return;
    struck(p, p.T, dt);
  };
  Ft.plane = (dt) => {
    if (Fj.on || !S.alive || S.wreck || Rd.on) return;
    for (const p of Ft.L) if (!(p.w > 0) && !p.o && p.vis && S.alive) close(p, dt);
    for (const p of Ax.P || []) if (p.on && !p.hit && !p.o && S.alive) close(p, dt);
    /* those at the gates */
    if (S.pos.y < GY + 60) for (const p of Ax.planes) if (p.on && !p.o && S.alive) close(p, dt);
    if (!S.alive) return;
    for (const h of Ft.H) {
      if (!h.on || h.fall || h.o) continue;
      const d = (h.x - S.pos.x) ** 2 + (h.y - S.pos.y) ** 2 + (h.z - S.pos.z) ** 2;
      if (d < 4e5 && !h.T.kit) need = h.T;
      if (d > 3600 || (Ft.re && Ft.re.b !== h)) continue;
      if (meet(h.T, h.x, h.y, h.z, h.vx, h.vy, h.vz, h.q, dt)) {
        struck(h, h.T, dt);
        if (h.o) {
          h.fall = 0.01;
          h.dead = 60;
        }
        if (!S.alive) return;
      }
    }
  };
  /* a helicopter that something else brought down */
  Ft.down = (h, v, p) => {
    if (h.fall || !h.on || h.o) return;
    if (p) Ft.wound(h, h.T, p, v);
    else smash(h, h.T, V3(h.x + rn(), h.y + 0.6, h.z + rn()), V3(h.vx + v.x * 0.4, 4, h.vz + v.z * 0.4), 'hull', 1);
    h.fall = 0.01;
    h.dead = 60;
  };
  /* the last seconds once more: t seconds before they met, that one is whole again and on its way */
  Ft.again = (t) => {
    const r = Ft.rec;
    Ft.re = null;
    /* the pieces are gone already (Br.reset): whoever they belonged to is whole again or called anew */
    Ax.mend?.(r?.b);
    for (const p of Ft.L) if (p.o && p !== r?.b) p.m === 'dep' || p.m === 'app' || p.m === 'free' ? far(p) : ((p.o = null), (p.w = 5));
    if (!r || Math.abs(r.t - (S.hitT ?? -99)) > 12) return;
    const b = r.b;
    if (b.o) Br.drop(b.o);
    b.o = null;
    b.w = b.fall = b.dead = 0;
    b.on = b.vis = 1;
    t -= S.hitT - r.t;
    if (t > 0) Ft.re = { b, r, t };
    else b.w = b.on === undefined ? 5 : 0;
  };
  /* ================= every frame ================= */
  const lamps = (p, d, nt, lit, tw) => {
    const T = p.T,
      q = p.q,
      at = (x, y, z, c, i, s, k, ph) => {
        V0.set(x, y, z).applyQuaternion(q);
        lit(p.x + V0.x, p.y + V0.y, p.z + V0.z, c, i, s, k, ph);
      };
    if (T.B) {
      at(0, T.gy + 0.7, 0.4, cR, 30, 0.8, 2, p.s);
      if (nt > 0.25 && d < 3000) {
        at(-T.W * 0.6, 0.6, T.L * 0.3, cR, 3, 0.4, 0, 0);
        at(T.W * 0.6, 0.6, T.L * 0.3, cG, 3, 0.4, 0, 0);
      }
      return;
    }
    if (p.li === 1) {
      /* rolling: beacon, wing tips, the lamp on the nose leg */
      const w = T.wing[T.wing.length - 3];
      if (d > 7000) return;
      at(0, T.D * 0.52, 0, cR, 45, 1, 2, p.sd);
      at(0, T.gy + 1.6, T.gear[0].z - 0.4, cW, 26, 0.8, 0, 0);
      if (d > 3000) return;
      at(-w[0], w[1] + 0.1, w[2] + 0.4, cR, 8, 0.5, 0, 0);
      at(w[0], w[1] + 0.1, w[2] + 0.4, cG, 8, 0.5, 0, 0);
      return;
    }
    const w = T.wing[T.wing.length - 3],
      top = T.k === 'jumbo' ? 3.4 : T.D * 0.52;
    if (d < 14000) at(0, tw ? -T.D * 0.55 : top, 0, cR, 45, 1, 2, p.sd);
    if (d < 5200) {
      at(-w[0], w[1] + 0.1, w[2] + 0.4, cR, 8, 0.5, 0, 0);
      at(w[0], w[1] + 0.1, w[2] + 0.4, cG, 8, 0.5, 0, 0);
      at(-w[0], w[1] + 0.1, w[2] + 1, cW, 60, 0.9, 4, p.sd);
      at(w[0], w[1] + 0.1, w[2] + 1, cW, 60, 0.9, 4, p.sd);
    } else at(0, 0, -T.L * 0.1, cW, 70, 1.2, 4, p.sd);
    /* landing lights shine forward: hardly anything of them from behind */
    if (p.ge > 0.5 || p.y < 1100) {
      const c = G.cam.position,
        k = ((c.x - p.x) * Math.sin(p.h) - (c.z - p.z) * Math.cos(p.h)) / Math.max(d, 1),
        i = (6 + 170 * Math.pow(clamp(k, 0, 1), 5)) * (p.ge > 0.5 ? 1 : 0.6);
      if (k > 0) {
        if (d < 3500) for (const s of [-1, 1]) at(s * T.D * 0.62, T.wing[1][1], T.wing[1][2] + 1, cW, i, 1.2, 0, 0);
        else at(0, -1, -T.L * 0.2, cW, i * 1.6, 1.7, 0, 0);
      }
    }
  };
  const cR = [1, 0.05, 0.03],
    cG = [0.05, 1, 0.25],
    cW = [1, 0.95, 0.85];
  /* the type whose pieces are wanted soonest */
  let need = null,
    t0 = 1;
  Ft.step = (dt, lit = () => {}) => {
    const c = G.cam.position,
      nt = G.u.uNt.value;
    Ft.clear();
    if (Ft.re) {
      /* played again: straight to where they met */
      const r = Ft.re,
        b = r.b;
      r.t -= dt;
      if (!b.o) {
        b.x = r.r.x - r.r.vx * r.t;
        b.y = r.r.y - r.r.vy * r.t;
        b.z = r.r.z - r.r.vz * r.t;
        b.q.copy(r.r.q);
        b.vx = r.r.vx;
        b.vy = r.r.vy;
        b.vz = r.r.vz;
      }
      if (r.t < -4) Ft.re = null;
    }
    for (const p of Ft.L) {
      if (p.o) {
        /* in pieces: tidy up when they lie still and nobody looks */
        if (G.t - p.o.born > 75 && !seen(p.o.cx, p.o.cy, p.o.cz)) {
          Br.drop(p.o);
          p.o = null;
          p.i < 9 ? far(p) : (p.w = 5);
        }
        continue;
      }
      if (p.m === 'free') continue;
      if (p.w > 0) {
        p.w -= dt;
        if (p.w <= 0) spawn(p, 0);
        continue;
      }
      if (dt > 0 && !(Ft.re && Ft.re.b === p)) fly(p, dt);
      if (p.w > 0) continue;
      p.a = p.h;
      const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
      if (d > 30000) continue;
      Ft.show(p.T, d < 60 + p.T.L * 13, p.x, p.y, p.z, p.q, p.lv, p.sd, p.fl, p.ge, (G.t * (p.v < 5 ? 14 : 23) + p.i) % TAU);
      if (p.T.props && d < 2500) discs(p.T, p.x, p.y, p.z, p.q, 1);
      if (p.y < GY + 420 && d < 5000) shadow(p.T, p.x, p.y, p.z, p.q, City.cls(p.x, p.z) === 0 ? 0 : GY);
      lamps(p, d, nt, lit, c.y < p.y);
    }
    /* the airport's: rolling, landing, leaving, and at the gates */
    for (const p of Ax.P || []) {
      if (p.o) {
        if (G.t - p.o.born > 75 && !seen(p.o.cx, p.o.cy, p.o.cz)) {
          Br.drop(p.o);
          p.o = null;
          Ax.back(p);
        }
        continue;
      }
      if (!p.on || p.hit) continue;
      const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
      Ft.show(p.T, d < 60 + p.T.L * 11, p.x, p.y, p.z, p.q, p.lv, p.sd, p.fl, p.ge, p.li ? (G.t * (p.v < 20 ? 9 : 23) + p.i) % TAU : p.sd);
      if (p.y < GY + 420 && d < 5000) shadow(p.T, p.x, p.y, p.z, p.q, GY);
      if (p.li) lamps(p, d, nt, lit, c.y < p.y);
    }
    for (const p of Ax.planes) {
      if (p.o || !p.on) continue;
      const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
      if (d > 9000) continue;
      Ft.show(p.T, d < 60 + p.T.L * 6, p.x, p.y, p.z, p.q, p.lv, p.sd, 0, 1, p.sd);
      if (d < 3000) shadow(p.T, p.x, p.y, p.z, p.q, GY);
    }
    for (const h of Ft.H) {
      if (h.o) {
        h.dead -= dt;
        if (h.dead < 0 && !seen(h.o.cx, h.o.cy, h.o.cz)) {
          Br.drop(h.o);
          h.o = null;
          h.on = h.fall = 0;
        }
        continue;
      }
      if (!h.on) {
        if (Math.random() < dt * 0.05) {
          heliUp(h, 0, 0);
          h.x = c.x + (c.x > 2500 ? -3800 : 3800);
          h.z = c.z;
          h.y = City.top(h.x, h.z) + 280;
        }
        continue;
      }
      if (dt > 0 && !(Ft.re && Ft.re.b === h)) heli(h, dt);
      if (!(Ft.re && Ft.re.b === h)) faceH(h);
      const d = Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z);
      if (d > 8000) continue;
      Ft.show(h.T, d < 420, h.x, h.y, h.z, h.q, h.lv, h.s, 0, 1, (G.t * 37 + h.i) % TAU);
      if (d < 2600) discs(h.T, h.x, h.y, h.z, h.q, 1);
      if (h.y < GY + 420 && d < 1800 && h.tp < GY + 6) shadow(h.T, h.x, h.y, h.z, h.q, GY);
      lamps(h, d, nt, lit, 0);
    }
    Ft.flush();
    if (WD.length && dt > 0) wounded(dt);
    if (burn.length || mist.length) fires(dt);
    /* the pieces of what may be hit next, one type at a time */
    if (need && dt > 0) {
      Ft.kit(need);
      need = null;
    } else if (jobs.size && dt > 0) Ft.kit(jobs.keys().next().value);
    else if (dt > 0 && (t0 -= dt) < 0) {
      t0 = 2;
      for (const T of ALL) if (!T.kit) {
        Ft.kit(T);
        break;
      }
    }
  };
  /* the pieces of every type are worked out while the menu is up: one step of it can take a tenth of a second, and that was felt as a jerk in the middle of a flight (24.47) */
  Ft.brew = (ms) => {
    const t = performance.now();
    for (const T of ALL) {
      if (T.kit) continue;
      let j = jobs.get(T);
      if (!j) jobs.set(T, (j = make1(T)));
      while (performance.now() - t < ms) if (j.next().done) {
        jobs.delete(T);
        break;
      }
      if (!T.kit) return false;
    }
    return true;
  };
  Ft.reset = () => {
    burn.length = mist.length = 0;
    for (const w of WD) if (w.tr) w.tr.live = 0;
    WD.length = 0;
    Ft.re = Ft.rec = null;
    for (const p of Ft.L) {
      p.o = null;
      spawn(p, 1);
    }
    for (const h of Ft.H) heliUp(h, (h.i / NH) * TAU + 1, mix(1500, 4200, h.s));
  };
  /* the flames sit on the engines wherever those have got to */
  Fx.flSrc?.push(() => {
    for (const w of WD)
      if (w.P) {
        /* where the hole is in this very picture, not where it was one step ago: at three hundred metres a second that is a wing's breadth */
        const at = { o: w.o, i: w.i };
        if (where(at, 0)) w.P.set(at.x, at.y, at.z);
        /* fed with kerosene in three hundred knots of wind: a torch as long as a bus, that roots all along the torn edge */
        const g = Math.min(1, w.t * 3) * (0.85 + 0.15 * Math.sin(w.t * 17 + w.i)),
          v = w.v;
        for (let k = 0; k < 3; k++) {
          const a = (k - 1) * 0.9 * w.big;
          Fx.fire(w.P.x + a * 0.4, w.P.y + a * 0.35, w.P.z - a * 0.5, (1.9 - 0.4 * Math.abs(k - 1)) * w.big * g, (9.5 - 2.5 * Math.abs(k - 1)) * w.big * g, 1, k * 0.31 + w.big, v.x * 0.55, v.y * 0.55, v.z * 0.55);
        }
      }
    for (const b of burn)
      if (b.x !== undefined && where(b, 0)) {
        const k = Math.min(1, b.t * 0.25);
        Fx.fire(b.x, b.y, b.z, b.s * 0.55, b.s * 2.4 * k, 0.5 + 0.5 * k, b.i * 0.37, (b.vx || 0) * 0.35, (b.vy || 0) * 0.35, (b.vz || 0) * 0.35);
      }
  });
  /* striking the ground, the first heavy part sets fire to what fuel is left */
  Ft.land = (k, p, v, o) => {
    if (k !== 'land' || !o.ac || v < 34 || (o.blew || 0) > 1 || o.ac.T.B) return;
    o.blew = (o.blew || 0) + 1;
    if (City.cls(p.x, p.z) === 0) return;
    Bl.boom?.(p.clone(), clamp(Math.cbrt(o.ac.T.mass) * 0.2, 5, 12), { v: V3() });
  };
  Lv.P = Ft.L;
  Lv.H = Ft.H;
}
