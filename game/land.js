/* Famous landmarks, built to break. Lm.K[k] = { w, d, h, base, build() }, build() -> { pieces, far, trees }.
   pieces: { p, n, c, kind, fix }: triangles in local metres (y up, front towards -z), normals, linear colours.
   Every piece is closed, neighbours share their break faces exactly. Nothing is built or fetched at load time:
   await Lm.load('liberty') (or Lm.ready() for everything) before the first build() of a landmark that has a data file. */
const Lm = { K: {}, D: {} };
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
    len = (a) => Math.hypot(a[0], a[1], a[2]),
    unit = (a) => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /* smooth value noise, -1..1 */
  const vn3 = (x, y, z, s = 0) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z),
      u = ss(0, 1, x - i),
      v = ss(0, 1, y - j),
      w = ss(0, 1, z - k),
      h = (a, b, c) => hashI(i + a + (k + c) * 7919, j + b, s);
    return (
      mix(
        mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v),
        mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v),
        w,
      ) *
        2 -
      1
    );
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
      const q = (r, y, j) => [x + r * Math.cos(a0 + (j / m) * TAU), y, z + r * Math.sin(a0 + (j / m) * TAU)];
      for (let i = 0; i < L.length - 1; i++) {
        const [r0, y0] = L[i],
          [r1, y1] = L[i + 1],
          l = Math.hypot(r1 - r0, y1 - y0) || 1,
          nr = (y1 - y0) / l,
          ny = -(r1 - r0) / l;
        for (let j = 0; j < m; j++) {
          const N = (k) => [nr * Math.cos(a0 + (k / m) * TAU), ny, nr * Math.sin(a0 + (k / m) * TAU)],
            c = typeof col === 'function' ? col(i, j) : col,
            A = q(r0, y0, j),
            B = q(r0, y0, j + 1),
            C = q(r1, y1, j + 1),
            D = q(r1, y1, j);
          if (r1 > 1e-4) {
            this.v(A, N(j), c);
            this.v(D, N(j), c);
            this.v(C, N(j + 1), c);
          }
          if (r0 > 1e-4) {
            this.v(A, N(j), c);
            this.v(C, N(j + 1), c);
            this.v(B, N(j + 1), c);
          }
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
      return { p: this.P.end(), n: this.N.end(), c: this.C.end(), kind: this.kind, fix: this.fix };
    }
    get n() {
      return this.P.n / 9;
    }
  }
  Lm.Mesh = Mesh;

  /* ---------- masonry that breaks ----------
     A tile is a flat convex polygon of the outer surface; every corner knows its position, its colour and the point behind it on the
     inner surface. frac() cuts all tiles by an irregular pattern of cells and closes each cell with an inner face and break faces.
     edge flags: 0 goes on in the next tile, 1 free edge with a finished side face */
  class Tiles {
    constructor(inn, colIn) {
      this.L = [];
      this.inn = inn;
      this.ci = colIn;
    }
    add(P, col, o = {}) {
      const n = o.n || unit(cross(sub(P[1], P[0]), sub(P[2], P[0])));
      this.L.push({
        P,
        C: Array.isArray(col[0]) ? col : P.map(() => col),
        W: o.w || P.map((p) => (o.inn || this.inn)(p, n)),
        n,
        N: o.N,
        e: o.e || 0,
        q: o.q,
      });
      return this;
    }
    /* a stone: face with a soft dark joint all round. A B C D anticlockwise seen from outside, j: width of the joint, up: bulge of a rough face */
    stone(A, B, C, D, col, o = {}) {
      const j = o.j ?? 0.05,
        w = Math.min(len(sub(B, A)), len(sub(C, D))),
        h = Math.min(len(sub(D, A)), len(sub(C, B)));
      if (w < j * 3 || h < j * 3) return this.add([A, B, C, D], col, o);
      const n = o.n || unit(cross(sub(B, A), sub(D, A))),
        u = j / w,
        v = j / h,
        at = (s, t) => lerp3(lerp3(A, B, s), lerp3(D, C, s), t),
        dk = mul(col, o.dk ?? 0.55),
        b = o.up || 0,
        lift = (p, k) => add(p, n, k),
        a = lift(at(u, v), b * 0.35),
        q = lift(at(1 - u, v), b * 0.35),
        c = lift(at(1 - u, 1 - v), b * 0.35),
        d = lift(at(u, 1 - v), b * 0.35),
        e = o.e || [0, 0, 0, 0];
      const w4 = (L) => L.map((p) => (o.inn || this.inn)(p, n)),
        T = (L, cs, ed, nn) =>
          this.L.push({ P: L, C: cs, W: w4(L), n: nn || unit(cross(sub(L[1], L[0]), sub(L[2], L[0]))), e: ed });
      T([A, B, q, a], [dk, dk, col, col], [e[0], 0, 0, 0]);
      T([B, C, c, q], [dk, dk, col, col], [e[1], 0, 0, 0]);
      T([C, D, d, c], [dk, dk, col, col], [e[2], 0, 0, 0]);
      T([D, A, a, d], [dk, dk, col, col], [e[3], 0, 0, 0]);
      if (!b) T([a, q, c, d], [col, col, col, col], 0, n);
      else {
        /* rock face: a rough dome of six facets */
        const r = (s, t, k) => {
            const p = at(s, t),
              g = vn3(p[0] * 2.3, p[1] * 2.3, p[2] * 2.3, 9);
            return lift(p, b * (k + 0.55 * g));
          },
          m0 = r(0.34 + 0.08 * vn3(A[0], A[1], A[2], 3), 0.45, 1),
          m1 = r(0.68 + 0.08 * vn3(B[0], B[1], B[2], 4), 0.56, 1),
          k = (p) => mul(col, 1 + 0.16 * vn3(p[0] * 3, p[1] * 3, p[2] * 3, 5));
        for (const [x, y, z] of [
          [a, q, m0],
          [q, m1, m0],
          [q, c, m1],
          [c, d, m1],
          [d, m0, m1],
          [d, a, m0],
        ])
          T([x, y, z], [k(x), k(y), k(z)], 0);
      }
      return this;
    }
  }
  /* spread n seeds over the tiles, far from each other */
  const sow = (T, n, sc, rnd) => {
    const L = T.L.map((t) => {
        const c = [0, 0, 0];
        for (const p of t.P) for (let k = 0; k < 3; k++) c[k] += (p[k] * sc[k]) / t.P.length;
        return c;
      }),
      d = new Float32Array(L.length).fill(1e9),
      S = [];
    let j = (rnd() * L.length) | 0;
    for (let i = 0; i < n && i < L.length; i++) {
      const s = L[j];
      S.push(s);
      let b = -1,
        m = 0;
      for (let k = 0; k < L.length; k++) {
        const e = (L[k][0] - s[0]) ** 2 + (L[k][1] - s[1]) ** 2 + (L[k][2] - s[2]) ** 2;
        if (e < d[k]) d[k] = e;
        const v = d[k] * (0.55 + 0.45 * rnd());
        if (v > m) {
          m = v;
          b = k;
        }
      }
      if (b < 0) break;
      j = b;
    }
    return S;
  };
  const NA = 12; /* numbers per corner: position, normal, colour, inner point */
  const frac = (T, n, o = {}) => {
    const rnd = RNG(o.seed || 1),
      sc = o.sc || [1, 1, 1],
      S = sow(T, n, sc, rnd),
      wa = o.warp ?? 0.8,
      wf = o.wf ?? 0.45,
      ro = o.rough ?? 0.12,
      M = S.map(() => null),
      br = o.brk || [0.4, 0.38, 0.35],
      ci = o.ci || T.ci || mul(br, 0.8),
      wq = (p) => [
        p[0] * sc[0] + wa * (vn3(p[0] * wf, p[1] * wf, p[2] * wf, 11) + 0.5 * vn3(p[0] * wf * 2.7, p[1] * wf * 2.7, p[2] * wf * 2.7, 14)),
        p[1] * sc[1] + wa * (vn3(p[0] * wf, p[1] * wf, p[2] * wf, 12) + 0.5 * vn3(p[0] * wf * 2.7, p[1] * wf * 2.7, p[2] * wf * 2.7, 15)),
        p[2] * sc[2] + wa * (vn3(p[0] * wf, p[1] * wf, p[2] * wf, 13) + 0.5 * vn3(p[0] * wf * 2.7, p[1] * wf * 2.7, p[2] * wf * 2.7, 16)),
      ];
    /* grid of seeds */
    let G = new Map();
    const area = o.cell || 1,
      gs = Math.max(0.5, Math.cbrt(S.length) > 0 ? area : 1);
    let ext = 0;
    for (const s of S) ext = Math.max(ext, Math.abs(s[0]), Math.abs(s[1]), Math.abs(s[2]));
    const cs = Math.max(gs, ext / 18),
      key = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + (c + 64);
    S.forEach((s, i) => {
      const k = key(Math.floor(s[0] / cs), Math.floor(s[1] / cs), Math.floor(s[2] / cs));
      if (!G.has(k)) G.set(k, []);
      G.get(k).push(i);
    });
    const near = (q, out) => {
      const a = Math.floor(q[0] / cs),
        b = Math.floor(q[1] / cs),
        c = Math.floor(q[2] / cs);
      let bi = -1,
        bd = 1e18;
      const D = [];
      for (let r = 1; r < 9; r++) {
        D.length = 0;
        for (let x = -r; x <= r; x++)
          for (let y = -r; y <= r; y++)
            for (let z = -r; z <= r; z++) {
              const l = G.get(key(a + x, b + y, c + z));
              if (l) for (const i of l) D.push([(S[i][0] - q[0]) ** 2 + (S[i][1] - q[1]) ** 2 + (S[i][2] - q[2]) ** 2, i]);
            }
        if (D.length) {
          D.sort((u, v) => u[0] - v[0]);
          if (D[0][0] < (r * cs) ** 2 || r === 8) break;
        }
      }
      if (D.length) {
        bd = D[0][0];
        bi = D[0][1];
        for (let i = 0; i < D.length && i < 5; i++) out.add(D[i][1]);
      }
      return bd + bi * 0;
    };
    const jag = (p) => {
      const f = 1.7;
      return [
        p[0] + ro * vn3(p[0] * f, p[1] * f, p[2] * f, 21),
        p[1] + ro * vn3(p[0] * f, p[1] * f, p[2] * f, 22),
        p[2] + ro * vn3(p[0] * f, p[1] * f, p[2] * f, 23),
      ];
    };
    const tone = (p, c, a = 0.22) => mul(c, 1 + a * vn3(p[0] * 1.9, p[1] * 1.9, p[2] * 1.9, 31) + a * 0.7 * vn3(p[0] * 5, p[1] * 5, p[2] * 5, 32));
    for (const t of T.L) {
      const m = t.P.length,
        V = [],
        cand = new Set();
      const Q = t.P.map((p) => {
        const q = wq(p);
        near(q, cand);
        return q;
      });
      const K = [...cand];
      for (let i = 0; i < m; i++) {
        const a = new Float64Array(NA + K.length),
          nn = t.N ? t.N[i] : t.n;
        a.set(t.P[i], 0);
        a.set(nn, 3);
        a.set(t.C[i], 6);
        a.set(t.W[i], 9);
        for (let k = 0; k < K.length; k++) {
          const s = S[K[k]];
          a[NA + k] = (Q[i][0] - s[0]) ** 2 + (Q[i][1] - s[1]) ** 2 + (Q[i][2] - s[2]) ** 2;
        }
        V.push(a);
      }
      for (let k = 0; k < K.length; k++) {
        let L = V,
          E = t.e ? t.e.slice() : new Array(m).fill(0);
        for (let j = 0; j < K.length && L.length; j++) {
          if (j === k) continue;
          let any = false,
            all = true;
          for (const a of L) {
            const g = a[NA + k] - a[NA + j];
            if (g > 1e-9) any = true;
            else all = false;
          }
          if (!any) continue;
          if (all) {
            L = [];
            break;
          }
          const A = [],
            F = [];
          for (let i = 0; i < L.length; i++) {
            const a = L[i],
              b = L[(i + 1) % L.length],
              ga = a[NA + k] - a[NA + j],
              gb = b[NA + k] - b[NA + j],
              ia = ga <= 1e-9,
              ib = gb <= 1e-9;
            const cut = () => {
              const s = ga / (ga - gb),
                c = new Float64Array(a.length);
              for (let x = 0; x < c.length; x++) c[x] = a[x] + (b[x] - a[x]) * s;
              return c;
            };
            if (ia) {
              A.push(a);
              if (ib) F.push(E[i]);
              else {
                F.push(E[i]);
                A.push(cut());
                F.push(2);
              }
            } else if (ib) {
              A.push(cut());
              F.push(E[i]);
            }
          }
          L = A;
          E = F;
        }
        if (L.length < 3) continue;
        const id = K[k],
          me = M[id] || (M[id] = new Mesh(o.kind || 'stone'));
        const vx = (a) => {
          me.P.put(a[0], a[1], a[2]);
          me.N.put(a[3], a[4], a[5]);
          me.C.put(a[6], a[7], a[8]);
        };
        for (let i = 1; i < L.length - 1; i++) {
          vx(L[0]);
          vx(L[i]);
          vx(L[i + 1]);
        }
        /* inner side */
        const I = L.map((a) => [a[9], a[10], a[11]]).reverse();
        for (let i = 1; i < I.length - 1; i++) {
          const c = cross(sub(I[i], I[0]), sub(I[i + 1], I[0]));
          if (len(c) > 1e-6) me.tri(I[0], I[i], I[i + 1], tone(I[i], ci, 0.15), unit(c));
        }
        for (let i = 0; i < L.length; i++) {
          if (!E[i]) continue;
          const a = L[i],
            b = L[(i + 1) % L.length],
            A = [a[0], a[1], a[2]],
            B = [b[0], b[1], b[2]],
            C = [b[9], b[10], b[11]],
            D = [a[9], a[10], a[11]];
          if (len(sub(A, B)) < 1e-5) continue;
          if (E[i] === 1) {
            const s = [a[6] * 0.9, a[7] * 0.9, a[8] * 0.9];
            me.quad(B, A, D, C, s);
          } else {
            /* rough break: two bent strips, the same from both sides */
            const p = jag(lerp3(A, D, 0.4)),
              q = jag(lerp3(B, C, 0.4));
            const f = (x, y, z) => {
              const c = cross(sub(y, x), sub(z, x));
              if (len(c) > 1e-7) me.tri(x, y, z, tone(lerp3(x, z, 0.5), br), unit(c));
            };
            f(B, A, p);
            f(B, p, q);
            f(q, p, D);
            f(q, D, C);
          }
        }
      }
    }
    const R = [];
    M.forEach((m, i) => {
      if (!m || m.P.n < 36) return;
      const s = S[i];
      m.fix = o.fix ? o.fix(s[0] / sc[0], s[1] / sc[1], s[2] / sc[2]) : false;
      R.push(m.end());
    });
    return R;
  };
  Lm.Tiles = Tiles;
  Lm.frac = frac;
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
        const name = d.names[nm],
          m = new Mesh(name === 'flame' ? 'gold' : 'copper');
        m.name = name;
        const V = (i) => [P[(v0 + i) * 3], P[(v0 + i) * 3 + 1], P[(v0 + i) * 3 + 2]],
          W = (i) => [N[(v0 + i) * 3], N[(v0 + i) * 3 + 1], N[(v0 + i) * 3 + 2]],
          K = (i) => [C[(v0 + i) * 3], C[(v0 + i) * 3 + 1], C[(v0 + i) * 3 + 2]];
        for (let i = 0; i < t * 3; i++) m.v(V(I[i]), W(I[i]), K(I[i]));
        if (!solid) {
          const gold = name === 'flame',
            ic = gold ? hex('#6a4316') : inside,
            U = (i) => add(V(i), W(i), -TH);
          for (let i = t * 3; i < k; i += 3)
            for (const j of [0, 2, 1]) {
              const q = I[i + j],
                w = W(q),
                p = U(q);
              m.v(p, [-w[0], -w[1], -w[2]], mul(ic, 0.8 + 0.35 * vn3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, 4)));
            }
          /* torn edge: bare metal between the two skins */
          const E = new Map();
          for (let i = 0; i < t * 3; i += 3)
            for (let j = 0; j < 3; j++) {
              const a = I[i + j],
                b = I[i + ((j + 1) % 3)],
                q = a < b ? a * 65536 + b : b * 65536 + a;
              if (E.has(q)) E.set(q, null);
              else E.set(q, [a, b]);
            }
          for (const q of E.values()) if (q) m.quad(V(q[1]), V(q[0]), U(q[0]), U(q[1]), gold ? hex('#e0a94a') : raw);
        }
        pieces.push(m.end());
        pieces[pieces.length - 1].name = name;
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
              q = up ? [up[1 + (i % n)][0], up[0] + H, up[1 + (i % n)][1]] : add(p, [0, 1, 0]);
            m.bar(p, q, 0.06, 0.13, dk, [p[0] - cx, 0, p[2]]);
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
        [1.0, 25.6, -0.6],
        [2.3, 27.7, -1.3],
        [3.25, 30.0, -2.55],
        [4.1, 32.2, -3.95],
        [4.35, 34.6, -4.7],
        [4.5, 36.8, -5.35],
        [4.72, 39.2, -6.35],
      ];
      for (let i = 0; i < A.length - 1; i++) {
        const m = new Mesh('steel'),
          a = add(A[i], [0, H, 0]),
          b = add(A[i + 1], [0, H, 0]),
          u = unit(sub(b, a)),
          r = unit(cross(u, [0, 0, 1])),
          s = cross(r, u),
          w0 = mix(0.62, 0.3, i / 6),
          w1 = mix(0.62, 0.3, (i + 1) / 6),
          q = (c, w, k) => add(add(c, r, [1, 1, -1, -1][k] * w), s, [1, -1, -1, 1][k] * w);
        for (let k = 0; k < 4; k++) {
          m.bar(q(a, w0, k), q(b, w1, k), 0.12, 0.12, ir);
          m.bar(q(a, w0, k), q(b, w1, (k + 1) % 4), 0.07, 0.07, rd);
          m.bar(q(b, w1, k), q(b, w1, (k + 1) % 4), 0.08, 0.08, rd);
        }
        R.push(m.end());
      }
      /* head arches */
      for (let s = 0; s < 2; s++) {
        const m = new Mesh('steel');
        for (let j = 0; j < 3; j++) {
          const z = -2.4 + j * 1.05,
            K = [];
          for (let i = 0; i <= 6; i++) {
            const t = (i / 6) * Math.PI * 0.5;
            K.push([-0.47 + (s ? 1 : -1) * 1.15 * Math.cos(t), H + 30.6 + 2.2 * Math.sin(t), z]);
          }
          for (let i = 0; i < 6; i++) m.bar(K[i], K[i + 1], 0.09, 0.12, dk);
          m.bar([-0.47 + (s ? 1 : -1) * 1.15, H + 28, -0.8], K[0], 0.12, 0.12, ir);
        }
        for (const i of [2, 4]) {
          const t = (i / 6) * Math.PI * 0.5,
            x = -0.47 + (s ? 1 : -1) * 1.15 * Math.cos(t),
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
    const SIDE = [0, 1, 2, 3].map((k) => (u, y, r) => (k === 0 ? [-u, y, -r] : k === 1 ? [-r, y, u] : k === 2 ? [u, y, r] : [r, y, -u]));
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
          for (let i = 1; i < n + (off ? 1 : 0); i++) E.push(a + ((b - a) * (i - off + 0.18 * (hashI(i, (d0 * 10) | 0, 3) - 0.5))) / n);
          E.push(b);
          for (let i = 0; i < E.length - 1; i++) st(F, E[i], E[i + 1], d0, d1, r0, r1, { ...o, mi: 1, s: i + ((d0 * 7) | 0) });
        }
      };
      const band = (L, w, o) => {
        for (let i = 0; i < L.length - 1; i++) course(L[i][0], L[i + 1][0], L[i][1], L[i + 1][1], w, { ...o, off: i % 2 });
      };
      /* top: the slab the figure stands on */
      const g = lite ? 1 : 5;
      for (let i = 0; i < g; i++)
        for (let j = 0; j < g; j++) {
          const q = (a, b) => [(a / g) * 2 * 6.08 - 6.08, H + 0.0, (b / g) * 2 * 6.08 - 6.08],
            P = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)];
          T.add(P, granite(P[0][0], H, P[0][2], i + j * 5), { inn: (p) => [clamp(p[0], -4.35, 4.35), H - 0.9, clamp(p[2], -4.35, 4.35)] });
        }
      const T2 = [];
      course(0, 0.72, 6.08, 6.08, 2.4);
      course(0.72, 1.39, 6.08, 6.08, 2.4, { off: 1 });
      band([[1.39, 6.08], [1.55, 6.42], [1.74, 6.7], [2.0, 6.7], [2.22, 6.52], [2.45, 6.42]], 2.6, { j: 0.03 });
      course(2.45, 3.05, 6.42, 6.42, 1.7);
      course(3.05, 3.66, 6.42, 6.42, 1.7, { off: 1 });
      band([[3.66, 6.42], [3.82, 6.56], [3.98, 6.66], [4.2, 6.7]], 2.4, { j: 0.03 });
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
      band([[6.45, 8.2], [6.56, 8.22], [6.6, 8.08], [7.3, 8.08]], 2.7);
      band([[7.3, 8.08], [7.42, 7.82], [7.58, 7.5], [7.85, 7.2]], 2.7, { j: 0.02 });
      band([[7.85, 7.2], [7.88, 7.56], [8.02, 7.58], [8.05, 7.4], [8.5, 7.4]], 2.9, { j: 0.03 });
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
              T.add([F(Math.max(a, -0.65), Y(d1), RB - 0.25), F(Math.min(b, 0.65), Y(d1), RB - 0.25), F(Math.min(b, 0.65), Y(d0), RB - 0.25), F(Math.max(a, -0.65), Y(d0), RB - 0.25)], [0.05, 0.045, 0.04]);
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
        for (const [d0, d1, r] of [[12.3, 12.95, 6.98], [12.95, 13.6, 6.98], [13.6, 14.0, 7.36]]) {
          const n = lite ? 1 : 5;
          for (let j = 0; j < n; j++) st(F, -U + (j * 2 * U) / n, -U + ((j + 1) * 2 * U) / n, d0, d1, r, r, { s: j });
        }
        T.add([F(-U, Y(12.3), 6.98), F(U, Y(12.3), 6.98), F(U, Y(12.3), 6.6), F(-U, Y(12.3), 6.6)], [0.42, 0.39, 0.34]);
        T.add([F(U, Y(13.6), 6.6), F(-U, Y(13.6), 6.6), F(-U, Y(12.3), 6.6), F(U, Y(12.3), 6.6)], [0.3, 0.28, 0.24]);
        T.add([F(-U, Y(13.6), 7.36), F(U, Y(13.6), 7.36), F(U, Y(13.6), 6.98), F(-U, Y(13.6), 6.98)], [0.42, 0.39, 0.34]);
        /* capital band of the piers */
      }
      band([[14.0, 7.44], [14.05, 7.72], [14.3, 7.84], [14.5, 7.6]], 2.6, { j: 0.03 });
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
            for (const [x, y] of s > 0 ? [[a, m], [m, b]] : [[b, m], [m, a]]) st(F, x, y, d0, d1, r, r, o);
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
      band([[17.2, 7.8], [17.65, 7.8], [18.1, 7.8]], 2.2);
      band([[18.1, 7.8], [18.25, 7.98], [18.42, 8.02], [18.75, 8.02], [18.77, 8.1], [19.45, 8.12], [19.47, 8.26], [20.6, 8.3]], 2.4);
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
            for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 0]]) T.add([P[b], P[a], B[a], B[b]], mul(cl, 0.9));
          }
      band([[20.6, 8.3], [20.61, 8.86], [21.0, 8.92], [21.35, 8.9], [21.5, 8.74], [21.7, 8.64], [21.9, 8.62]], 2.6, { j: 0.03 });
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
                for (let k = 0; k < m; k++) L.push(F(c + r * Math.cos((k / m) * TAU), y + r * Math.sin((k / m) * TAU), 8.62 + o));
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
      band([[23.6, 8.62], [23.78, 8.8], [24.0, 9.04], [24.2, 9.12], [25.0, 9.14]], 2.6, { j: 0.035 });
      band([[25.0, 9.16], [25.6, 9.22], [26.2, 9.28], [26.8, 9.33], [27.45, 9.38], [28.6, 9.45]], 2.1);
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
          for (const s of [-1, 1]) T.add(s > 0 ? [q(2.1, y1, r + 0.1), q(2.1, y1, 9.3), q(2.1, y2, 9.25), q(2.1, y2, r + 0.1)] : [q(-2.1, y1, 9.3), q(-2.1, y1, r + 0.1), q(-2.1, y2, r + 0.1), q(-2.1, y2, 9.25)], mul(cl, 0.8));
          T.add([q(-0.87, y0, 9.5), q(0.87, y0, 9.5), q(0.87, y1, 9.38), q(-0.87, y1, 9.38)], hex('#3b2f22'));
        }
      const out = lite ? [] : frac(T, 190, { seed: 5, warp: 1.1, wf: 0.4, rough: 0.28, sc: [1, 1.15, 1], brk: [0.42, 0.4, 0.37] });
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
              m.box(o, sub(F(u1, 0, 0), F((u0 + u1) / 2, 0, 0)), [0, (y1 - y0) / 2, 0], sub(F(0, 0, r1), F(0, 0, (r0 + r1) / 2)), mul(cl, k), mul(cl, k * 1.08));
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
          for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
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
    const STAR = [[231, 162], [251, 162], [277, 133], [297, 178], [348, 178], [345, 232], [387, 247], [347, 283], [392, 317], [347, 338], [353, 402], [302, 389], [246, 451], [189, 387], [136, 402], [141, 338], [93, 320], [133, 285], [93, 249], [136, 231], [135, 178], [188, 182], [205, 137]].map(
      ([x, y]) => [-(x - 244) * 0.33, -(y - 285) * 0.33],
    );
    const FT = 7.45, /* top of the fort wall */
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
      const T = new Tiles((p) => {
          const m = Math.max(Math.abs(p[0]), Math.abs(p[2]), 1e-3),
            r = p[1] > H - 30.45 ? 11.4 : 18.6,
            k = Math.min(1, r / m);
          return [p[0] * k, p[1], p[2] * k];
        }, [0.3, 0.29, 0.27]),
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
            T.add(up ? P : P.reverse(), mul(c, 0.9 + 0.2 * hashI(i, (r0 * 9) | 0, 5)), { inn: (p) => [p[0], p[1] - 0.6, p[2]] });
          }
        }
      };
      /* upper terrace */
      ring(27.4, 27.52, 12.95, 12.95, 2.8, 0);
      ring(27.52, 28.6, 12.88, 12.88, 2.6, 1);
      ring(28.6, 28.75, 13.0, 13.0, 2.6, 0);
      for (let i = 0; i < 3; i++) ring(28.75 + i * 0.98, 28.75 + (i + 1) * 0.98, 12.92 + i * 0.02, 12.94 + i * 0.02, 2.1, i);
      flat(27.4, 12.5, 12.95, 2.8, [0.42, 0.39, 0.34]);
      flat(28.55, 9.45, 12.5, 2.4, [0.36, 0.34, 0.31]);
      /* lower terrace */
      ring(30.5, 30.62, 20.2, 20.2, 3, 1);
      ring(30.62, 31.7, 20.12, 20.12, 2.8, 0);
      ring(31.7, 31.85, 20.26, 20.26, 2.8, 1);
      for (let i = 0; i < 3; i++) ring(31.85 + i * 0.95, 31.85 + (i + 1) * 0.95, 20.18 + i * 0.02, 20.2 + i * 0.02, 2.3, i);
      flat(30.5, 19.75, 20.2, 3, [0.42, 0.39, 0.34]);
      flat(31.65, 12.96, 19.75, 2.6, [0.36, 0.34, 0.31]);
      /* inner faces of the two parapets */
      for (const F of SIDE)
        for (const [d0, d1, r] of [[27.4, 28.55, 12.5], [30.5, 31.65, 19.75]]) {
          const n = lite ? 1 : 6;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 2 - 1,
              b = ((i + 1) / n) * 2 - 1;
            T.add([F(b * r, Y(d1), r), F(a * r, Y(d1), r), F(a * r, Y(d0), r), F(b * r, Y(d0), r)], granite(a * 9, d0, r, i, -0.05), { inn: (p) => [p[0] * (1 + 0.2 / r), p[1], p[2] * (1 + 0.2 / r)] });
          }
        }
      if (lite) return T;
      R.push(...frac(T, 90, { seed: 8, warp: 1.2, wf: 0.35, rough: 0.25, sc: [1, 1.5, 1], brk: [0.42, 0.4, 0.37] }));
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
          if (!lite) for (let k = 1; k < m + (r % 2); k++) E.push(clamp((k - (r % 2 ? 0.5 : 0) + 0.3 * (hashI(k, r, i) - 0.5)) / m, 0.01, 0.99));
          E.push(1);
          for (let k = 0; k < E.length - 1; k++) {
            const y0 = rows[r],
              y1 = rows[r + 1],
              P = [at(i, E[k], y0), at(i, E[k + 1], y0), at(i, E[k + 1], y1), at(i, E[k], y1)],
              W = [inn(i, E[k], y0), inn(i, E[k + 1], y0), inn(i, E[k + 1], y1), inn(i, E[k], y1)],
              c = mul(lerp3(granite(P[0][0], P[0][1], P[0][2], k + r * 31), [0.3, 0.27, 0.22], 0.35), 0.82 + 0.1 * (y0 / yt)),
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
          put([cp(i, a, y0), cp(i, b, y0), cp(i, b, yt), cp(i, a, yt)], [inn(i, a, y0), inn(i, b, y0), inn(i, b, yt - 0.02), inn(i, a, yt - 0.02)], c);
          const P = [cp(i, a, yt), cp(i, b, yt), inn(i, b, yt), inn(i, a, yt)];
          if (cross(sub(P[1], P[0]), sub(P[2], P[0]))[1] < 0) P.reverse();
          T.add(P, mul(c, 1.05), { w: P.map((p) => [p[0], yt - 0.5, p[2]]) });
        }
      }
      if (lite) return T;
      return frac(T, 120, { seed: 12, warp: 1.0, wf: 0.4, rough: 0.25, sc: [1, 1.2, 1], brk: [0.4, 0.37, 0.33] });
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
    const pave = (x, z, k = 1) => mul([0.33, 0.315, 0.29], k * (0.92 + 0.1 * vn3(x * 0.3, 0, z * 0.3, 44) + 0.1 * hashI((x * 0.9) | 0, (z * 0.9) | 0, 3)));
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
          for (const t of [[A, D, C], [A, C, B]]) {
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
            /* inside the fort: grass between the wall and the terrace */ qa = 20.1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
            qb = 20.1 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)));
          const lerpR = (t) => [mix(qa, ia, t), mix(qb, ib, t)],
            kk = lite ? 1 : 3;
          for (let k = 0; k < kk; k++) {
            const [a0, b0] = lerpR(k / kk),
              [a1, b1] = lerpR((k + 1) / kk);
            up(g, f(a, a0, FT - 0.08), f(b, b0, FT - 0.08), f(b, b1, FT - 0.08), f(a, a1, FT - 0.08), k === 0 && !lite ? (x, z) => pave(x, z, 0.9) : grass);
          }
          /* lawn from the wall foot to the promenade, a path halfway */
          const rows = lite ? [0, 1] : [0, 0.16, 0.3, 0.42, 0.55, 0.78, 1],
            yy = (r) => (lite ? 0 : 0.25 * Math.sin(clamp((74.5 - r) / 14, 0, 1) * Math.PI) * 0);
          for (let k = 0; k < rows.length - 1; k++) {
            const r = (t, q) => mix(q - 0.3, 74.5, t),
              isP = !lite && k === 2;
            up(isP ? p : g, f(a, r(rows[k], sa), yy(0)), f(b, r(rows[k], sb), yy(0)), f(b, r(rows[k + 1], sb), yy(0)), f(a, r(rows[k + 1], sa), yy(0)), isP ? pave : grass);
          }
          /* promenade */
          up(p, f(a, 74.5, 0.02), f(b, 74.5, 0.02), f(b, 79, 0.02), f(a, 79, 0.02), pave);
          up(p, f(a, 79, 0.02), f(b, 79, 0.02), f(b, RI - 0.75, 0.02), f(a, RI - 0.75, 0.02), (x, z) => pave(x, z, 1.08));
        }
        if (g.n) R.push(g.end());
        if (p.n) R.push(p.end());
        /* sea wall: coping, stepped stone face down below the water */
        const T = [];
        for (let i = i0; i < i1; i += lite ? 1 : 2) {
          const a = (i / nA) * TAU,
            b = ((i + (lite ? 1 : 2)) / nA) * TAU,
            c = granite(i * 2, 1, 3, i, 0.02);
          for (const [r0, y0, r1, y1, k] of lite ? [[RI, 0.3, RI + 1.2, -6, 0.6]] : [[RI, 0.3, RI + 0.02, -0.12, 1], [RI + 0.02, -0.12, RI - 0.12, -0.14, 0.6], [RI - 0.12, -0.14, RI + 0.1, -1.4, 0.92], [RI + 0.1, -1.4, RI + 0.36, -2.7, 0.75], [RI + 0.36, -2.7, RI + 0.62, -3.9, 0.45], [RI + 0.62, -3.9, RI + 1.7, -9, 0.3]]) {
            const cc = mul(lerp3(c, [0.09, 0.1, 0.06], clamp((-y1 - 2.4) / 1.6, 0, 1) * 0.8), k * (0.9 + 0.2 * hashI(i, (y0 * 10) | 0, 7)));
            w.quad(f(a, r0, y0), f(b, r0, y0), f(b, r1, y1), f(a, r1, y1), cc);
          }
          w.quad(f(b, RI, 0.3), f(a, RI, 0.3), f(a, RI - 0.75, 0.3), f(b, RI - 0.75, 0.3), mul(c, 1.1));
          w.quad(f(b, RI - 0.75, 0.3), f(a, RI - 0.75, 0.3), f(a, RI - 0.75, -0.6), f(b, RI - 0.75, -0.6), mul(c, 0.8));
          if (!lite) {
            w.quad(f(a, RI - 0.75, -0.6), f(b, RI - 0.75, -0.6), f(b, RI - 0.75, -9), f(a, RI - 0.75, -9), mul(c, 0.5), [-Math.cos(a), 0, -Math.sin(a)]);
          }
        }
        if (!lite) {
          /* ends of the segment */
          for (const [i, d] of [[i0, 1], [i1, -1]]) {
            const a = (i / nA) * TAU,
              L = [f(a, RI - 0.75, 0.3), f(a, RI, 0.3), f(a, RI + 0.1, -1.4), f(a, RI + 0.62, -3.9), f(a, RI + 1.7, -9), f(a, RI - 0.75, -9)];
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
        lp.lathe(x, z, [[0.24, 0.02], [0.24, 0.3], [0.13, 0.45], [0.09, 0.9], [0.065, 4.1], [0.12, 4.2], [0.07, 4.32]], 8, rc);
        lp.lathe(x, z, [[0.1, 4.32], [0.21, 4.62], [0.19, 4.86], [0.06, 5.02], [0.02, 5.16]], 8, [0.75, 0.68, 0.5]);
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
        const pieces = f.pieces.concat(frame(Lm.D.liberty.rib), pedestal(false), terraces(false), fort(false), island(false));
        /* far: the same drawings with one tile per face */
        const plain = (T) => {
          const m = new Mesh();
          for (const t of T.L)
            for (let i = 1; i < t.P.length - 1; i++)
              for (const k of [0, i, i + 1]) m.v(t.P[k], t.n, t.C[k]);
          return m.end();
        };
        const p = pedestal(true);
        return { pieces, far: join([f.far, plain(p.T), ...p.cols, plain(terraces(true)), plain(fort(true)), ...island(true)]), trees: TREES };
      },
    };
  }
}
