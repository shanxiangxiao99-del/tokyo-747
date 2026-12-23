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
    if (T.rear || T.props) {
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
      wingM(m, st, s, PLAIN, lo ? 1 : 2, lo ? 4 : 10, { cm: 0 });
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
    c.width = 1024;
    c.height = 2048;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 2048);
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
    /* the signs on the fins, 170 wide */
    const at = (i, f) => {
      g.save();
      g.translate(i * 170 + 85, 912);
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
  const PV = `uniform vec3 uLv[48];flat varying vec4 vI;flat varying vec3 vB0,vB1,vB2,vB3,vSl;
void dressV(vec4 i,vec4 q){vI=i;int k=int(i.x+.5)*4;vB0=uLv[k];vB1=uLv[k+1];vB2=uLv[k+2];vB3=uLv[k+3];q.xyz=-q.xyz;vec3 s=uSunQ;vSl=s+2.*cross(q.xyz,cross(q.xyz,s)+q.w*s);}
`;
  const PF = `uniform sampler2D tFt;uniform vec4 uTy,uTz,uTw,uTu,uCk,uDr,uEm,uSw[5];flat varying vec4 vI;flat varying vec3 vB0,vB1,vB2,vB3,vSl;
float sf=1.;
float bxr(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float ins(float d,float px){return clamp(.5-d/px,0.,1.);}
float lin(float d,float w,float px){return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px);}
/* u, v: place in the field, o, e: field in the atlas, w: its size in metres. Read along the slope, so it stays sharp when seen from the front */
float ink(vec2 v,vec2 o,vec2 e,vec2 w,float sd){vec2 k=e/w*vec2(sd,-1.),a=vec2(gx.z,gx.y)*k,b=vec2(gy.z,gy.y)*k;float i=textureGrad(tFt,o+v*e,a,b).r,s=clamp(.13+length(max(abs(a),abs(b)))*90.,.13,.5);return smoothstep(.5-s,.5+s,i*1.06);}
/* the pattern of the hull: t from nose to tail, h height in hulls */
vec3 coat(vec3 q,float t,float h,float px){float li=vI.x,D=uTy.y,L=uTy.x*2.;vec3 a=vB0;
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
   float H=.36,W=H*10.667,u=(z-2.05)/W;if(q.x>0.)u=1.-u;vec2 v=vec2(u,(.82+H*.5-y)/H);H=.34;if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.&&x>.08)a=mix(a,z>4.4?vB0:vB3,ink(v,vec2(0.,(1024.+floor(vI.x-5.5)*96.)/2048.),vec2(1.,.046875),vec2(W,H),q.x<0.?1.:-1.));
  }else{float d=y+.62;a=mix(a,vB1,ins(abs(d-.55)-.42,px)*step(-6.4,z+0.*y));a=mix(a,vB1,ins(-(z-4.4-.6*(y-1.5)),px)*step(1.25,y));a=mix(a,vB1,step(y,2.4)*step(1.22,y)*step(z,0.));
   float w1=max(max(-.42-y,y-.72),max(-7.98-z,z+6.45+.35*(y)));w1=max(w1,.05-x);w1=max(w1,.045-abs(x-.62));float w2=max(max(-1.02-y,y+.56),max(-7.8-z,z+7.0));w2=max(w2,.12-x);float w3=bxr(vec2(z+5.95,y-.12),vec2(.36,.42),.1);
   float f=(z+3.55)/1.72,i=floor(f+.5);float w4=length(vec2((f-i)*1.72,y-.32))-.235;w4=max(w4,max(-.5-i,i-4.5));float side=step(.8,x);float w=min(min(w1,w2),max(min(w3,w4),.5-side));g=ins(w,px);fr=ins(abs(w-.04)-.024,px);
   float d1=bxr(vec2(z+4.75,y+.12),vec2(.44,.92),.1)*step(0.,q.x)+9.*step(q.x,0.);ln=lin(d1,.012,px);ln=max(ln,lin(fract(z/1.9+.2)*1.9-.95,.006,px)*.5);ln=max(ln,lin(y-1.0,.005,px)*.5*side);ln=max(ln,lin(z-5.2,.01,px)*step(y,.9));
   float H=.62,W=H*10.667,u=(z+3.1)/W;if(q.x>0.)u=1.-u;vec2 v=vec2(u,(-.12+H*.5-y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.&&side>.5)a=mix(a,vB3,ink(v,vec2(0.,(1024.+floor(vI.x-5.5)*96.)/2048.),vec2(1.,.046875),vec2(W,H),q.x<0.?1.:-1.));}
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
  float cab=step(3.5,abs(vI.x-3.)+4.*step(3.5,ty)-.0*ty);cab=vI.x>2.5&&vI.x<3.5&&ty<2.5?0.:1.;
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
  if(uTu.w>0.){float H=uTu.w,W=H*10.667,u=(s-uTu.z)/W;if(sd<0.)u=1.-u;vec2 v=vec2(u,(uEm.w+H*.5-q.y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.)a=mix(a,vB3,ink(v,vec2(0.,floor(vI.x+.5)*.046875),vec2(1.,.046875),vec2(W,H),sd));}
  {float H=clamp(D*.085,.22,.46),W=H*5.33,z0=ty>2.5&&ty<3.5?.56*L:.775*L,u=(s-z0)/W,y=(ty>2.5?.02:.2)*D;if(sd<0.)u=1.-u;vec2 v=vec2(u,(y+H*.5-q.y)/H);if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){float r=floor(mod(vI.x*2.+floor(vI.y*8.)*2.+.5,16.));vec2 o=vec2(mod(r,4.)*.25,(576.+floor(r*.25)*48.)/2048.);vec3 ic=dot(a,vec3(.33))>.25?vec3(.03):vec3(.8);a=mix(a,ic,ink(v,o,vec2(.25,.0234375),vec2(W,H),sd));}}
  /* flight deck: panes round the nose, posts between them, on some a dark mask round it all */
  if(s<uCk.x+2.6&&q.y>uCk.y-.5){float x=abs(q.x),r=length(vec2(x,uCk.x-s)),ph=atan(x,uCk.x-s),lo=uCk.y-.03*D*ph,hi=uCk.z-.035*D*ph*ph,e=1.62;
   float dd=max(max(lo-q.y,q.y-hi),(ph-e)*r);float ps=min(min(abs(ph)*r,abs(ph-.60)*r),abs(ph-1.12)*r)-.032;float g=ins(dd,px)*ins(-ps,px);
   if(uCk.w>.5)a=mix(a,vec3(.012),ins(max(max(lo-.1-q.y,q.y-hi-.12),(ph-e-.22)*r-(q.y-lo)*.35),px));
   a=mix(a,a*.35,ins(abs(dd)-.02,px)*(1.-uCk.w)*.8);a=mix(a,vec3(.015,.019,.024),g);ro=mix(ro,.03,g);gl=mix(gl,1.,g);em+=vec3(.5,.75,1.)*g*uNt*uNt*.02;}
 }else if(k<1.5||k>10.5&&k<11.5||k>2.5&&k<3.5){ /* ---------- wing, tailplane: c = chord, span, upper side */
  float w=fwidth(c.x)*.7+1e-4,v=fwidth(c.y)*.7+1e-4,up=step(.5,c.b),x=c.x,y=c.y;a=mix(vec3(.4,.41,.42),vec3(.47,.48,.49),1.-up);if(vI.x>4.5)a*=.8;
  if(k>2.5&&k<3.5)a=vI.x>4.5?vB0*1.2:vec3(.68,.69,.7);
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
  float w=fwidth(c.x)*.7+1e-4;float li=vI.x;a=vB1;float d=q.z-q.y*1.05;
  if(li>.5&&li<1.5)a=mix(vB1,vB0,smoothstep(.55,1.,c.y)*.0+smoothstep(.62,.64,c.x+c.y*.35)*.9);if(li>1.5&&li<2.5)a=mix(vB1,vB2,smoothstep(-.01,.01,c.x-.62+.3*c.y));
  if(li>3.5&&li<4.5)a=mix(a,vB2,step(.5,fract(c.x*2.1-c.y*.8+.15))*step(c.x,.62)*.8);
  vec2 e=(vec2(q.z,q.y)-uEm.xy)/(uTw.w<-.5?1.:D*.42);if(q.x>0.)e.x=-e.x;e=e*.5+.5;e.y=1.-e.y;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){a=mix(a,li>4.5?vB2:vec3(.92),ink(e,vec2(floor(li+.5)*170./1024.,827./2048.),vec2(170./1024.,170./2048.),vec2(D*.84),q.x>0.?-1.:1.));}
  float ln=max(lin(c.x-.67,.0016,w),lin(c.x-.09,.001,w)*.6);ln=max(ln,lin(c.y-.52,.0012,fwidth(c.y)*.7+1e-4)*step(.67,c.x));a*=1.-.6*ln*smoothstep(.12,.03,px);
  float le=ins((c.x-.03)/w*px,px);a=mix(a,vec3(.7),le);mt=mix(mt,.9,le);ro=mix(ro,.22,le);
 }else if(k<4.5||k>14.5&&k<15.5){ /* ---------- engine cowls, pylon */
  float w=fwidth(c.x)*.7+1e-4,v=fwidth(c.y)*.7+1e-4;a=vI.x<.5||vI.x>3.5?vB1:vI.x<1.5?vec3(.52,.54,.55):vI.x<2.5?vB0:vB0;if(k>5.)a=vec3(.6,.61,.62);
  if(vI.x>1.5&&vI.x<2.5&&k<5.)a=mix(a,vB1,ins(abs(c.x-.3)*30.-1.2,w*30.));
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
  /* per type and per livery: the numbers the paint needs */
  const paintU = (T) => {
    const i = TY.indexOf(T),
      w = T.wing,
      sw = [w[1], w[2], w[3], w[4], w[Math.min(5, w.length - 1)]].map((s) => V4(s[0], s[1], s[2], s[3])),
      f = T.fin.at(-3),
      g = T.fin.at(-2),
      tip = w.findIndex((s) => s[5] > 15);
    return {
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
    return { tFt: { value: tFt }, uTy: { value: V4(T.L / 2, T.D, T.W, HE.indexOf(T)) }, uTz: z, uTw: z, uTu: z, uCk: z, uDr: z, uEm: z, uSw: { value: [0, 1, 2, 3, 4].map(() => V4()) } };
  };
  const lvU = { value: null };
  /* ================= drawing the whole ones ================= */
  const NI = 40 /* of one type at once */;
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
    g.instanceCount = 0;
    return g;
  };
  Ft.dbg = {};
  const make = () => {
    tFt = atlas();
    lvU.value = [...LV, ...HV].flatMap((l) => l.slice(1).map((c) => {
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
  };
  Ft.flush = () => {
    for (const T of ALL) for (const m of [T.near, T.farM]) if (m.geometry.instanceCount) for (const k of ['iP', 'iQ', 'iS']) m.geometry.attributes[k].needsUpdate = true;
  };
  Ft.init = () => {
    make();
  };
}
