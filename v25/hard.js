/* Hard surfaces: a builder for metal parts (struts, pipes, looms, plates with holes, bolts), one material for all of them, and a rig that moves many rigid parts in one draw.
   Everything is written in the aircraft's own axes: x right, y up, z aft. */
const Hd = {};
{
  /* what things are made of: r, g, b, roughness, metal */
  const lin = (c) => {
    const k = COL(c);
    return [k.r, k.g, k.b];
  };
  Hd.C = {};
  for (const [k, c, r, m] of [
    ['green', '#848a76', 0.62, 0.05],
    ['greenD', '#5e6455', 0.66, 0.05],
    ['white', '#dfe2df', 0.42, 0],
    ['cream', '#d3d2c4', 0.5, 0],
    ['grey', '#a9afb2', 0.45, 0.1],
    ['belly', '#a9afb3', 0.42, 0],
    ['bellyN', '#b5bbbf', 0.4, 0],
    ['wingP', '#c4cbd0', 0.42, 0.42],
    ['strut', '#c9cdce', 0.36, 0.12],
    ['alu', '#b9bdbf', 0.38, 0.85],
    ['aluD', '#82878a', 0.5, 0.8],
    ['steel', '#9b9ea0', 0.32, 0.95],
    ['dark', '#3b3f42', 0.55, 0.6],
    ['black', '#17181a', 0.6, 0],
    ['chrome', '#e6eaed', 0.07, 1],
    ['ti', '#8f8577', 0.4, 0.9],
    ['brass', '#b98f45', 0.35, 0.95],
    ['cad', '#b3a05a', 0.42, 0.85],
    ['rubber', '#1b1c1d', 0.88, 0],
    ['tyre', '#2c2d2f', 0.86, 0],
    ['carbon', '#26272a', 0.7, 0.1],
    ['hub', '#a9a69e', 0.4, 0.35],
    ['red', '#b3261e', 0.4, 0],
    ['blue', '#2c5f9e', 0.38, 0.25],
    ['yellow', '#d9a521', 0.42, 0.15],
    ['orange', '#cc5a1c', 0.5, 0],
    ['hydG', '#3f8a55', 0.35, 0.45],
    ['hydB', '#3b74b4', 0.35, 0.45],
    ['hydY', '#cfae3a', 0.36, 0.45],
    ['wire', '#e6e2d4', 0.55, 0],
    ['wireB', '#26282b', 0.6, 0],
    ['wireR', '#c23a26', 0.55, 0],
    ['wireY', '#e2b233', 0.55, 0],
    ['wireG', '#3f8f57', 0.55, 0],
    ['wireL', '#3f74b8', 0.55, 0],
    ['foil', '#c9cccd', 0.28, 0.9],
    ['quilt', '#c6c2b2', 0.55, 0.1],
    ['glass', '#dfe9ee', 0.06, 0.1],
    ['lamp', '#fff6e2', 0.2, 0],
    ['honey', '#c0a266', 0.7, 0],
    ['seat', '#24406f', 0.85, 0],
    ['hot', '#6d6258', 0.42, 0.9],
  ])
    Hd.C[k] = [...lin(c), r, m];
  const C = Hd.C;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = (a) => Math.hypot(a[0], a[1], a[2]),
    nrm = (a) => mul(a, 1 / (len(a) || 1)),
    lp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
    perp = (d) => nrm(crs(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  Hd.v = { sub, add, mul, dot, crs, len, nrm, lp, perp };
  /* a smooth line through points */
  const curve = (Hd.curve = (P, k = 5) => {
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        d = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < k; j++) {
        const t = j / k,
          t2 = t * t,
          t3 = t2 * t,
          q = [];
        for (let n = 0; n < 3; n++)
          q.push(
            0.5 *
              (2 * b[n] +
                (c[n] - a[n]) * t +
                (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 +
                (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3),
          );
        o.push(q);
      }
    }
    o.push(P.at(-1));
    return o;
  });
  /* pipes are bent with a small radius, not smeared: rounds each corner */
  const bend = (Hd.bend = (P, r = 0.05, k = 3) => {
    const o = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const a = sub(P[i - 1], P[i]),
        b = sub(P[i + 1], P[i]),
        q = Math.min(r, len(a) * 0.45, len(b) * 0.45),
        A = add(P[i], nrm(a), q),
        B = add(P[i], nrm(b), q);
      for (let j = 0; j <= k; j++) {
        const t = j / k;
        o.push(lp(lp(A, P[i], t), lp(P[i], B, t), t));
      }
    }
    o.push(P.at(-1));
    return o;
  });
  class Hard {
    constructor(sx = 1) {
      this.p = [];
      this.n = [];
      this.c = [];
      this.m = [];
      this.u = [];
      this.w = [];
      this.i = [];
      this.sx = sx;
      this.b = 0; /* bone */
      this.b2 = 0;
      this.bw = 0;
      this.C = C.alu;
      this.k = 0; /* kind of surface: 0 plain, 1 sheet with rivets, 2 word plate, 3 tread, 4 braid, 5 quilt */
      this.sh = 1;
      this.fx = null;
      this.R = RNG(77);
    }
    mat(n, sh = 1) {
      this.C = typeof n === 'string' ? C[n] : n;
      this.sh = sh;
      return this;
    }
    v(p, n, s = 0, t = 0) {
      const f = this.fx ? this.fx(p, n) : null;
      this.p.push(p[0] * this.sx, p[1], p[2]);
      this.n.push(n[0] * this.sx, n[1], n[2]);
      const k = this.C;
      this.c.push(k[0] * this.sh, k[1] * this.sh, k[2] * this.sh);
      this.m.push(k[3], k[4], f ? f[0] : 1, f ? f[1] : 0);
      this.u.push(s, t, this.k);
      this.w.push(this.b, this.b2, this.bw);
      return this.p.length / 3 - 1;
    }
    t(a, b, c) {
      this.sx > 0 ? this.i.push(a, b, c) : this.i.push(a, c, b);
    }
    q(a, b, c, d) {
      this.t(a, b, c);
      this.t(a, c, d);
    }
    /* flat face, corners the right way round seen from outside */
    face(P, st) {
      const n = nrm(crs(sub(P[1], P[0]), sub(P[2], P[0]))),
        o = P.map((p, i) => this.v(p, n, st ? st[i][0] : 0, st ? st[i][1] : 0));
      for (let i = 1; i < P.length - 1; i++) this.t(o[0], o[i], o[i + 1]);
      return this;
    }
    /* sheet that shows its rivets: s,t in metres along the first and the second side */
    sheet(a, b, c, d) {
      const k = this.k,
        w = len(sub(b, a)),
        h = len(sub(d, a));
      this.k = 1;
      this.face(
        [a, b, c, d],
        [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ],
      );
      this.k = k;
      return this;
    }
    /* turned part along a line. pr: [metres from a, radius]; every step has its own edge */
    rev(a, b, pr, n = 14, o = {}) {
      const d = nrm(sub(b, a)),
        x = o.x ? nrm(o.x) : perp(d),
        y = crs(d, x),
        cs = [],
        sm = o.smooth;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * TAU * (o.arc || 1) + (o.a0 || 0);
        cs.push(add(mul(x, Math.cos(t)), y, Math.sin(t)));
      }
      const N = [];
      for (let j = 0; j < pr.length - 1; j++) {
        const dz = pr[j + 1][0] - pr[j][0],
          dr = pr[j + 1][1] - pr[j][1],
          l = Math.hypot(dz, dr) || 1;
        N.push([-dr / l, dz / l]);
      }
      let S = 0;
      for (let j = 0; j < pr.length - 1; j++) {
        const l = Math.hypot(pr[j + 1][0] - pr[j][0], pr[j + 1][1] - pr[j][1]);
        if (l < 1e-6) continue;
        const R = [];
        for (const e of [0, 1]) {
          let nn = N[j];
          if (sm) {
            const q = N[e ? j + 1 : j - 1];
            if (q && q[0] * nn[0] + q[1] * nn[1] > (sm === true ? 0.3 : sm)) {
              nn = [nn[0] + q[0], nn[1] + q[1]];
              const f = Math.hypot(...nn);
              nn = [nn[0] / f, nn[1] / f];
            }
          }
          const [z, r] = pr[j + e],
            row = [],
            c = add(a, d, z);
          for (let i = 0; i <= n; i++)
            row.push(this.v(add(c, cs[i], r), add(mul(d, nn[0]), cs[i], nn[1]), i / n, S + e * l));
          R.push(row);
        }
        S += l;
        for (let i = 0; i < n; i++) {
          if (pr[j][1] > 1e-5) this.t(R[0][i], R[0][i + 1], R[1][i + 1]);
          if (pr[j + 1][1] > 1e-5) this.t(R[0][i], R[1][i + 1], R[1][i]);
        }
      }
      return this;
    }
    /* plain rod with small bevels */
    cyl(a, b, r, n = 10, r2 = r) {
      const l = len(sub(b, a)),
        e = Math.min(r * 0.18, l * 0.2);
      return this.rev(
        a,
        b,
        r < 0.024
          ? [
              [0, 0],
              [0, r],
              [l, r2],
              [l, 0],
            ]
          : [
              [0, 0],
              [0, r - e],
              [e, r],
              [l - e, r2],
              [l, r2 - e],
              [l, 0],
            ],
        n,
      );
    }
    ball(c, r, n = 10) {
      const p = [];
      for (let i = 0; i <= 6; i++)
        p.push([r - Math.cos((i / 6) * Math.PI) * r, Math.sin((i / 6) * Math.PI) * r + 1e-6]);
      return this.rev(add(c, [0, -r, 0]), add(c, [0, r, 0]), p, n, { smooth: true });
    }
    /* pipe or wire along points. o.w: [bone at start, bone at end] for hoses that flex */
    tube(P, r, n = 6, o = {}) {
      let d = nrm(sub(P[1], P[0])),
        x = perp(d),
        S = 0;
      const rows = [],
        B = [this.b, this.b2, this.bw];
      let L = 0;
      if (o.w) for (let i = 1; i < P.length; i++) L += len(sub(P[i], P[i - 1]));
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(P.length - 1, i + 1)];
        d = nrm(sub(b, a));
        x = nrm(sub(x, mul(d, dot(x, d))));
        const y = crs(d, x);
        if (i) S += len(sub(P[i], P[i - 1]));
        if (o.w) {
          this.b = o.w[0];
          this.b2 = o.w[1];
          this.bw = ss(0.08, 0.92, S / L);
        }
        const row = [],
          R = typeof r === 'function' ? r(S) : r;
        for (let k = 0; k <= n; k++) {
          const t = (k / n) * TAU,
            m = add(mul(x, Math.cos(t)), y, Math.sin(t));
          row.push(this.v(add(P[i], m, R), m, k / n, S));
        }
        rows.push(row);
      }
      for (let i = 0; i < rows.length - 1; i++)
        for (let k = 0; k < n; k++) this.q(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
      if (o.cap)
        for (const e of [0, 1]) {
          const R = rows[e ? rows.length - 1 : 0],
            c = this.v(P[e ? P.length - 1 : 0], mul(nrm(sub(P[1], P[0])), e ? 1 : -1));
          for (let k = 0; k < n; k++) e ? this.t(c, R[k], R[k + 1]) : this.t(c, R[k + 1], R[k]);
        }
      [this.b, this.b2, this.bw] = B;
      return this;
    }
    /* block with bevelled edges. X,Y,Z: half sides as vectors */
    block(c, X, Y, Z, e = 0.12) {
      const A = [X, Y, Z],
        L = A.map(len),
        U = A.map(nrm);
      if (dot(crs(U[0], U[1]), U[2]) < 0) {
        U[2] = mul(U[2], -1);
      }
      e = Math.min(...L) < 0.013 ? 0 : Math.min(e * Math.min(...L) * 2, Math.min(...L) * 0.45);
      const pt = (s, k) => {
        /* corner s, on the face that looks along axis k */
        let p = c;
        for (let i = 0; i < 3; i++) p = add(p, U[i], s[i] * (L[i] - (i === k ? 0 : e)));
        return p;
      };
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1]) {
          const i = (k + 1) % 3,
            j = (k + 2) % 3,
            f = (a, b) => {
              const q = [0, 0, 0];
              q[k] = s;
              q[i] = a;
              q[j] = b;
              return pt(q, k);
            },
            P = [f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)];
          if (s < 0) P.reverse();
          this.face(P);
        }
      if (e > 0.0015) {
        for (let k = 0; k < 3; k++) {
          const i = (k + 1) % 3,
            j = (k + 2) % 3;
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              const f = (z, q) => {
                const s = [0, 0, 0];
                s[k] = z;
                s[i] = a;
                s[j] = b;
                return pt(s, q);
              };
              const P = [f(-1, i), f(1, i), f(1, j), f(-1, j)],
                n = crs(sub(P[1], P[0]), sub(P[2], P[0])),
                w = add(mul(U[i], a), U[j], b);
              if (dot(n, w) < 0) P.reverse();
              this.face(P);
            }
        }
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            for (const d of [-1, 1]) {
              const s = [a, b, d],
                P = [pt(s, 0), pt(s, 1), pt(s, 2)],
                n = crs(sub(P[1], P[0]), sub(P[2], P[0])),
                w = add(add(mul(U[0], a), U[1], b), U[2], d);
              if (dot(n, w) < 0) P.reverse();
              this.face(P);
            }
      }
      return this;
    }
    box(x, y, z, w, h, d, e) {
      return this.block([x, y, z], [w / 2, 0, 0], [0, h / 2, 0], [0, 0, d / 2], e);
    }
    /* a length of rolled section from a to b. S: outline as [side, up] pairs, closed or open with thickness */
    ext(S, a, b, up, o = {}) {
      const d = nrm(sub(b, a)),
        x = nrm(crs(up, d)),
        y = crs(d, x),
        f = (p, q) => add(add(p, x, q[0]), y, q[1]),
        n = S.length,
        L = len(sub(b, a));
      let area = 0;
      for (let i = 0; i < n; i++) {
        const p = S[i],
          q = S[(i + 1) % n];
        area += p[0] * q[1] - q[0] * p[1];
      }
      for (let i = 0; i < n - (o.open ? 1 : 0); i++) {
        const p = S[i],
          q = S[(i + 1) % n];
        const P = area > 0 || o.open ? [f(a, p), f(a, q), f(b, q), f(b, p)] : [f(a, q), f(a, p), f(b, p), f(b, q)],
          w = Math.hypot(p[0] - q[0], p[1] - q[1]);
        this.face(P, [
          [0, 0],
          [w, 0],
          [w, L],
          [0, L],
        ]);
      }
      if (o.cap) {
        const T = THREE.ShapeUtils.triangulateShape(
          S.map((q) => new THREE.Vector2(...q)),
          [],
        );
        for (const [i, j, k] of T) {
          const A = [S[i], S[j], S[k]],
            w = (A[1][0] - A[0][0]) * (A[2][1] - A[0][1]) - (A[2][0] - A[0][0]) * (A[1][1] - A[0][1]);
          if (w < 0) A.reverse();
          this.face(A.map((q) => f(b, q)));
          this.face(A.map((q) => f(a, q)).reverse());
        }
      }
      return this;
    }
    /* flat plate in the plane of X,Y from c: outline and holes in metres, thickness th */
    plate(c, X, Y, O, H = [], th = 0.012, o = {}) {
      X = nrm(X);
      Y = nrm(sub(Y, mul(X, dot(X, Y))));
      const Z = crs(X, Y),
        V2 = (q) => q.map((p) => new THREE.Vector2(...p));
      const ar = (q) => q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0);
      if (ar(O) < 0) O = O.slice().reverse();
      H = H.map((h) => (ar(h) > 0 ? h.slice().reverse() : h));
      const T = THREE.ShapeUtils.triangulateShape(V2(O), H.map(V2)),
        A = [...O, ...H.flat()],
        f = (q, z) => add(add(add(c, X, q[0]), Y, q[1]), Z, z),
        k = this.k;
      this.k = o.k || 0;
      for (const s of [1, -1]) {
        const id = A.map((q) => this.v(f(q, (s * th) / 2), mul(Z, s), q[0], q[1]));
        for (const [i, j, l] of T) {
          const w = (A[j][0] - A[i][0]) * (A[l][1] - A[i][1]) - (A[l][0] - A[i][0]) * (A[j][1] - A[i][1]);
          w * s > 0 ? this.t(id[i], id[j], id[l]) : this.t(id[i], id[l], id[j]);
        }
      }
      this.k = k;
      if (!o.thin)
        for (const L of [O, ...H])
          for (let i = 0; i < L.length; i++) {
            const p = L[i],
              q = L[(i + 1) % L.length];
            this.face([f(p, -th / 2), f(q, -th / 2), f(q, th / 2), f(p, th / 2)]);
          }
      return this;
    }
    bolt(p, n, r = 0.012, h = r * 0.9) {
      n = nrm(n);
      const x = perp(n),
        y = crs(n, x),
        R = [];
      for (let i = 0; i < 6; i++) R.push(add(mul(x, Math.cos((i / 6) * TAU) * r), y, Math.sin((i / 6) * TAU) * r));
      const T = R.map((q) => add(add(p, q), n, h));
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        this.face([add(p, R[i]), add(p, R[j]), T[j], T[i]]);
      }
      return this.face(T);
    }
    /* pipe with nuts at both ends and coloured bands */
    pipe(P, r, col = 'steel', o = {}) {
      const s = this.C,
        h = this.sh;
      this.mat(col);
      const Q = o.soft ? curve(P, o.k || 5) : bend(P, o.r || r * 5, 2);
      this.tube(Q, r, o.n || 6, o);
      if (!o.bare) {
        this.mat('steel');
        for (const [a, b] of [
          [P[0], Q[1]],
          [P.at(-1), Q.at(-2)],
        ]) {
          const d = nrm(sub(b, a));
          this.rev(
            a,
            b,
            [
              [0, r],
              [0, r * 1.75],
              [r * 2.4, r * 1.75],
              [r * 2.4, r * 1.3],
              [r * 4, r * 1.3],
            ],
            6,
          );
          void d;
        }
        if (o.band) {
          this.mat(o.band);
          const i = (Q.length / 2) | 0,
            d = nrm(sub(Q[i], Q[i - 1])),
            m = lp(Q[i], Q[i - 1], 0.5);
          this.rev(
            add(m, d, -r * 2.4),
            add(m, d, r * 2.4),
            [
              [0, r],
              [0, r * 1.08],
              [r * 4.8, r * 1.08],
              [r * 4.8, r],
            ],
            8,
          );
        }
      }
      this.C = s;
      this.sh = h;
      return this;
    }
    /* bundle of wires that share a way, tied together every so often */
    loom(P, r, n = 7, o = {}) {
      const s = this.C,
        h = this.sh,
        Q = o.raw ? P : curve(P, o.k || 5),
        cl = o.cl || ['wire', 'wire', 'wireL', 'wireB', 'wireR', 'wireY', 'wireG'],
        T = [];
      const wr = (r / Math.sqrt(n)) * 1.05;
      for (let i = 0; i < n; i++) {
        const a = (i / Math.max(1, n - 1)) * TAU + this.R() * 0.5,
          R = i ? (r - wr) * (0.75 + this.R() * 0.35) : 0;
        T.push([Math.cos(a) * R, Math.sin(a) * R, cl[(this.R() * cl.length) | 0], this.R() * 2]);
      }
      let x = perp(nrm(sub(Q[1], Q[0])));
      const F = Q.map((q, i) => {
        const d = nrm(sub(Q[Math.min(Q.length - 1, i + 1)], Q[Math.max(0, i - 1)]));
        x = nrm(sub(x, mul(d, dot(x, d))));
        return [x, crs(d, x), d];
      });
      for (const t of T) {
        this.mat(t[2], 0.8 + this.R() * 0.3);
        const L = Q.map((q, i) => {
          const a = i * 0.12 + 0.35 * Math.sin(i * 0.7 + t[3]),
            c = Math.cos(a),
            e = Math.sin(a);
          return add(add(q, F[i][0], t[0] * c - t[1] * e), F[i][1], t[0] * e + t[1] * c);
        });
        this.tube(L, wr, o.n || (wr < 0.011 ? 3 : 4), o);
      }
      if (!o.w) {
        this.mat(o.tie || 'cream');
        const st = Math.max(2, Math.round((o.every || 0.22) / (len(sub(Q[1], Q[0])) || 1)));
        for (let i = st >> 1; i < Q.length - 1; i += st) {
          const d = F[i][2];
          this.rev(
            add(Q[i], d, -0.007),
            add(Q[i], d, 0.007),
            [
              [0, r * 0.9],
              [0, r * 1.1],
              [0.014, r * 1.1],
              [0.014, r * 0.9],
            ],
            7,
          );
        }
      }
      this.C = s;
      this.sh = h;
      return this;
    }
    /* P clamp with cushion and screw. p: middle of the pipe, d: way of the pipe, f: towards the wall, l: how far the wall is */
    clip(p, d, f, r, l = r * 2.6) {
      const s = this.C,
        h = this.sh;
      d = nrm(d);
      f = nrm(sub(f, mul(d, dot(f, d))));
      this.mat('blue', 0.8).rev(
        add(p, d, -r * 0.6 - 0.004),
        add(p, d, r * 0.6 + 0.004),
        [
          [0, r * 0.96],
          [0, r * 1.24],
          [r * 1.2 + 0.008, r * 1.24],
          [r * 1.2 + 0.008, r * 0.96],
        ],
        8,
      );
      this.mat('alu');
      const x = crs(d, f),
        w = Math.max(0.007, r * 0.6);
      this.block(add(p, f, (r + l) / 2), mul(f, (l - r) / 2 + r * 0.3), mul(x, 0.004), mul(d, w));
      this.mat('steel').bolt(add(add(p, f, l * 0.72), x, 0.004), x, Math.max(0.006, r * 0.4));
      this.C = s;
      this.sh = h;
      return this;
    }
    /* a printed plate: n of the atlas, lying at c, X to the right, Y up, w wide */
    word(n, c, X, Y, w) {
      const s = this.C,
        h = this.sh,
        [u, v, a, b] = Hd.AT[n] || Hd.AT[0],
        H = (w * b) / (2 * a);
      X = mul(nrm(X), (w / 2) * this.sx);
      Y = mul(nrm(Y), H / 2);
      let N = mul(nrm(crs(X, Y)), 1);
      if (this.sx < 0) N = mul(N, -1);
      c = add(c, N, 0.003);
      this.mat('white').k = 2;
      const P = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        id = P.map(([i, j]) => this.v(add(add(c, X, i), Y, j), N, u + ((i + 1) / 2) * a, v + ((j + 1) / 2) * b));
      this.sx < 0 ? this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]) : this.q(id[0], id[1], id[2], id[3]);
      this.k = 0;
      this.C = s;
      this.sh = h;
      return this;
    }
    get tris() {
      return this.i.length / 3;
    }
    geo(rig = false) {
      const g = new THREE.BufferGeometry(),
        n = this.p.length / 3,
        U8 = (a, s, k) => {
          const o = new Uint8Array(n * s);
          for (let i = 0; i < o.length; i++) o[i] = clamp(Math.round(a[i] * 255), 0, 255);
          g.setAttribute(k, new THREE.BufferAttribute(o, s, true));
        };
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
      const N = new Int16Array(n * 3);
      for (let i = 0; i < N.length; i++) N[i] = clamp(Math.round(this.n[i] * 32767), -32767, 32767);
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
      /* kept in the root, so that dark paint has enough steps */
      U8(
        this.c.map((v) => Math.sqrt(Math.max(0, v))),
        3,
        'color',
      );
      U8(this.m, 4, 'aM');
      g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.u), 3));
      if (rig) {
        const a = new Uint16Array(n * 4),
          w = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          a[i * 4] = this.w[i * 3];
          a[i * 4 + 1] = this.w[i * 3 + 1];
          w[i * 4] = 1 - this.w[i * 3 + 2];
          w[i * 4 + 1] = this.w[i * 3 + 2];
        }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4));
        g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
      }
      g.setIndex(
        n > 65535
          ? new THREE.BufferAttribute(new Uint32Array(this.i), 1)
          : new THREE.BufferAttribute(new Uint16Array(this.i), 1),
      );
      this.p = this.n = this.c = this.m = this.u = this.w = this.i = null;
      return g;
    }
  }
  Hd.Hard = Hard;
  /* ---------- words ---------- */
  const WORDS = [
    ['NO STEP', '#c8261c', '#ffffff', 1],
    ['CAUTION\nDOOR MOVES FAST', '#e0b020', '#141414', 0],
    ['HYD SYS 1\nRETURN', '#2f63a5', '#ffffff', 0],
    ['HYD SYS 4\nPRESSURE', '#2f63a5', '#ffffff', 0],
    ['LUBRICATE\nEVERY 600 HRS', '#e8e6dc', '#1c1c1c', 0],
    ['DOWNLOCK PIN\nINSERT HERE', '#c8261c', '#ffffff', 0],
    ['TIRE PRESSURE\n205 PSI', '#e8e6dc', '#1c1c1c', 0],
    ['UPLOCK RELEASE', '#e0b020', '#141414', 0],
    ['BRAKE ACCUMULATOR\nPRECHARGE 750 PSI', '#e8e6dc', '#a01c14', 0],
    ['W14-2207-08', '#e8e6dc', '#1c1c1c', 1],
    ['DANGER\nKEEP CLEAR', '#c8261c', '#ffffff', 0],
    ['P/N 65B16311-7', '#9aa0a3', '#1c1c1c', 1],
    ['TOW LIMIT 65\u00b0', '#c8261c', '#ffffff', 1],
    ['STATIC PORT\nDO NOT PLUG', '#e8e6dc', '#c8261c', 0],
    ['CUT HERE IN\nEMERGENCY', '#e8e6dc', '#c8261c', 0],
    ['HOIST POINT', '#e8e6dc', '#1c1c1c', 1],
  ];
  const atlas = () => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const g = c.getContext('2d');
    Hd.AT = [];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    WORDS.forEach(([t, b, f, one], i) => {
      const x = (i % 4) * 256,
        y = ((i / 4) | 0) * 128,
        h = one ? 64 : 124;
      g.fillStyle = b;
      g.fillRect(x + 2, y + 2, 252, h);
      g.strokeStyle = f;
      g.lineWidth = 3;
      g.strokeRect(x + 8, y + 8, 240, h - 12);
      g.fillStyle = f;
      const L = t.split('\n');
      L.forEach((s, k) => {
        let z = one ? 38 : 40;
        g.font = `700 ${z}px Arial,sans-serif`;
        const w = g.measureText(s).width;
        if (w > 222) z *= 222 / w;
        g.font = `700 ${z}px Arial,sans-serif`;
        g.fillText(s, x + 128, y + 2 + h / 2 + (k - (L.length - 1) / 2) * 44);
      });
      Hd.AT.push([(x + 3) / 1024, 1 - (y + 1 + h) / 512, 250 / 1024, (h - 2) / 1024]);
    });
    /* v in the texture runs over 512 dots, u over 1024 */
    for (const a of Hd.AT) a[3] *= 2;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  /* ---------- the material ---------- */
  Hd.U = {
    uLamp: { value: 0 },
    tWd: { value: null },
    uWet: { value: 0 },
    tTy: { value: null },
    uGp: { value: V4(0, 1, 0, 99) } /* the ground, in aircraft axes: tyres lie flat on it */,
    uSq: { value: 0 } /* by how much they are pressed in */,
  };
  /* what is moulded into the side of a tyre: name, size, plies, arrows, once round. Height in the picture's brightness */
  const side = () => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 2048, 64);
    g.fillStyle = '#fff';
    g.textBaseline = 'middle';
    g.font = '900 52px Arial, sans-serif';
    g.fillText('AEROGRIP', 30, 34);
    g.fillText('AEROGRIP', 1060, 34);
    g.font = '700 30px Arial, sans-serif';
    g.fillText('49x19.0-22   32 PR   235 MPH', 400, 20);
    g.fillText('TUBELESS   LOAD 56600 LBS', 400, 48);
    g.fillText('AIRCRAFT ONLY   INFLATE WITH NITROGEN', 1420, 20);
    g.fillText('SERIAL 7470 1223   R-3', 1420, 48);
    for (let i = 0; i < 6; i++) g.fillRect(920 + i * 16, 14, 6, 36);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const VP = 'uniform vec4 uGp;uniform float uSq;attribute vec4 aM;attribute vec3 aK;varying vec4 vHm;varying vec3 vHk;varying vec3 vHp;\n',
    FP = `varying vec4 vHm;varying vec3 vHk;varying vec3 vHp;uniform float uLamp;uniform sampler2D tWd,tTy;float hdH=0.;
float hdh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float hdn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hdh(i),hdh(i+vec3(1,0,0)),f.x),mix(hdh(i+vec3(0,1,0)),hdh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hdh(i+vec3(0,0,1)),hdh(i+vec3(1,0,1)),f.x),mix(hdh(i+vec3(0,1,1)),hdh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 hdb(vec3 N,vec3 P,float h){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);return normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));}
`,
    FC = `
diffuseColor.rgb*=vColor.rgb; /* the colour is kept as its root */
float hdD,hdR=0.,hdT=0.;{float fw=length(fwidth(vHp)),n1=hdn(vHp*3.1),n2=mix(.5,hdn(vHp*19.),smoothstep(.06,.01,fw)),n3=mix(.5,hdn(vHp*83.),smoothstep(.014,.003,fw));
 hdD=smoothstep(.52,.86,n1*.55+n2*.45);float k=vHk.z;
 if(k<5.5)diffuseColor.rgb*=.86+.2*n1+.14*(n3-.5);
 if(k<.5){diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.45,.38),hdD*.32);hdR=hdD*.25+(n3-.5)*.12;}
 else if(k<1.5){/* sheet metal: rows of rivets, dirt where it lies */vec2 g=vHk.xy,f=fwidth(g);float fa=smoothstep(.02,.004,max(f.x,f.y));vec2 c=vec2(.034,.15);vec2 a=vec2(mod(g.x,c.x)-c.x*.5,mod(g.y+.02,c.y)-.02),b=vec2(mod(g.x+.02,c.y*2.)-.02,mod(g.y,c.x)-c.x*.5);float r=min(length(a),length(b)),h=smoothstep(.0055,.003,r);hdH=h*.0016*fa;float ring=smoothstep(.01,.0055,r)*(1.-h);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.5,.42),(hdD*.3+ring*.4*fa));hdR=hdD*.2;}
 else if(k<2.5){vec4 t=texture2D(tWd,vHk.xy);diffuseColor.rgb=t.rgb*(.75+.3*n2);}
 else if(k<3.5){/* tyre. |x| up to 1 across the tread, above 2 the side: 2 + radius; y the angle round */float x=vHk.x,fa=smoothstep(.02,.004,fw);vec3 base=vec3(.0135,.0135,.0142);
  if(abs(x)<1.5){float w=fwidth(x),g=0.,ar=vHk.y*.62;for(int i=0;i<4;i++){float c=-.54+.36*float(i);g=max(g,smoothstep(.06+w,.045,abs(x-c)));}g*=smoothstep(.3,.08,w);
   /* worn: fine lines round it, small cuts, rubber rolled up, grey dust off the runway */
   float ln=mix(.5,hdn(vec3(x*95.,ar*1.3,3.)),fa),cu=smoothstep(.8,.86,hdn(vec3(x*13.,ar*42.,7.)))*fa;hdH=-g*.012*smoothstep(.1,.02,w)+(ln-.5)*.0011-cu*.0016;
   diffuseColor.rgb=mix(base*(.8+.55*ln+.5*n1),vec3(.05,.047,.042),(1.-g)*(.12+.3*hdD)*step(abs(x),.93));diffuseColor.rgb*=(1.-.8*g)*(1.-.5*cu);hdR=.02;}
  else{float r=abs(x)-2.,a=vHk.y/6.2832;vec2 q=vec2(x>0.?a:-a,(r-.415)/.092);float tx=q.y>0.&&q.y<1.?texture2D(tTy,q).g:0.;
   float ri=smoothstep(.0035,.0015,abs(r-.362))+smoothstep(.003,.001,abs(r-.402))+smoothstep(.003,.001,abs(r-.519)),rb=smoothstep(.53,.545,r)*smoothstep(.592,.582,r)*(.5+.5*sin(vHk.y*230.));
   hdH=(tx*.0016+ri*.0022+rb*.0013)*smoothstep(.012,.003,fw);diffuseColor.rgb=mix(base*(1.+.3*n2+.7*tx+.4*ri),vec3(.06,.052,.042),hdD*.22+smoothstep(.54,.6,r)*.14);hdR=-.18+.16*hdD-.05*tx;}
  hdT=1.;}
 else if(k<4.5){float b=abs(fract(vHk.y*60.+vHk.x*4.)-.5)+abs(fract(vHk.y*60.-vHk.x*4.)-.5);diffuseColor.rgb*=.7+.45*b*smoothstep(.02,.004,fwidth(vHk.y));}
 else if(k>5.5){/* outside paint over rivets: clean, the rows only just show */vec2 g=vHk.xy,f=fwidth(g);float fa=smoothstep(.012,.003,max(f.x,f.y));vec2 a=vec2(mod(g.x,.034)-.017,mod(g.y+.02,.3)-.02),b=vec2(mod(g.x+.02,.5)-.02,mod(g.y,.034)-.017);float r=min(length(a),length(b));hdH=smoothstep(.006,.004,r)*.0005*fa;diffuseColor.rgb*=1.-(vHm.y>.6?0.:.1)*smoothstep(.0065,.005,r)*smoothstep(.003,.0045,r)*fa;hdD*=.12;}
 else{/* quilted blanket: pillows held by threads */vec2 g=abs(fract(vHk.xy*vec2(5.,5.))-.5)*2.;float h=(1.-pow(g.x,6.))*(1.-pow(g.y,6.));hdH=h*.012*smoothstep(.05,.01,fwidth(vHk.x))+.004*n2;diffuseColor.rgb*=.75+.3*h;}
}
`;
  const MC = [];
  /* f: 1 for things on the wings, which bend; 2 for loose pieces (loose.js builds on it) */
  Hd.mat = (f = 0) => {
    if (MC[f]) return MC[f];
    const kind = f;
    f = f === 1;
    Hd.U.tWd.value ??= atlas();
    Hd.U.tTy.value ??= side();
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      metalness: 1,
      side: THREE.DoubleSide,
      envMapIntensity: 1,
    });
    m.shadowSide = THREE.FrontSide;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, Hd.U, f ? { uFx: Jet.U.uFx, uFa: Jet.U.uFa, uClip: Jet.U.uClip } : {});
      s.vertexShader =
        VP +
        (f ? 'uniform float uFx,uFa;\n' : '') +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvHm=aM;vHk=aK;vHp=position;' +
            (f ? 'transformed.y+=(uFx+sign(position.x)*uFa)*pow(max(abs(position.x)-3.2,0.)/29.,2.);' : ''),
        );
      /* tyres on the ground: flat where they stand, bulging out beside it */
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        'if(aK.z>2.5&&aK.z<3.5&&uGp.w<30.){float gd=dot(uGp.xyz,transformed)+uGp.w;if(gd<.34){float q=1.-max(gd,0.)/.34;transformed.x+=clamp(aK.x,-1.,1.)*uSq*q*q*(abs(aK.x)>1.5?.62:.4);if(gd<.004)transformed-=uGp.xyz*(gd-.004);}}\n#include <project_vertex>',
      );
      s.fragmentShader =
        FP +
        (f ? 'uniform vec2 uClip;\n' : '') +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            (f ? 'if(abs(vHp.x)>(vHp.x<0.?uClip.x:uClip.y))discard;\n' : '') + '#include <color_fragment>\n' + FC,
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vHm.x+hdR,.05,1.);')
          .replace(
            '#include <metalnessmap_fragment>',
            'float metalnessFactor=vHk.z>1.5&&vHk.z<2.5?0.:vHm.y*(1.-.6*hdD);',
          )
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\nif(hdH!=0.)normal=hdb(normal,-vViewPosition,hdH);',
          )
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.64)*uLamp*vHm.w*vHm.w;',
          )
          .replace(
            '#include <lights_fragment_end>',
            '#include <lights_fragment_end>\n{float ao=vHm.z;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*(.25+.75*ao);if(hdT>.5){reflectedLight.directSpecular*=.4;reflectedLight.indirectSpecular*=.55;}}',
          )
          .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.;');
    };
    m.customProgramCacheKey = () => (f ? 'hdf' : 'hd');
    if (!kind) Hd.M = m;
    return (MC[kind] = m);
  };
  /* ---------- many rigid parts, one draw: matrices in a small picture. They are kept in aircraft axes, so the same rig serves the flying aircraft and the wreck ---------- */
  Hd.Rig = class {
    constructor(max = 256) {
      const w = Math.ceil(Math.sqrt(max * 4) / 4) * 4;
      this.a = this.boneMatrices = new Float32Array(w * w * 4);
      this.boneTexture = new THREE.DataTexture(this.a, w, w, THREE.RGBAFormat, THREE.FloatType);
      this.boneTexture.needsUpdate = true;
      this.bones = [];
      this.n = 0;
      this.dirty = true;
      this.uuid = THREE.MathUtils.generateUUID();
    }
    bone() {
      I4.toArray(this.a, this.n * 16);
      return this.n++;
    }
    set(i, m) {
      m.toArray(this.a, i * 16);
      this.dirty = true;
    }
    update() {
      if (this.dirty) this.boneTexture.needsUpdate = true;
      this.dirty = false;
    }
    computeBoneTexture() {
      return this;
    }
    dispose() {}
    mesh(g, m, c, r) {
      const o = new THREE.SkinnedMesh(g, m);
      o.bindMode = 'detached';
      o.skeleton = this;
      o.boundingSphere = new THREE.Sphere(V3(...c), r);
      return o;
    }
  };
  const I4 = new THREE.Matrix4();
  /* from a rest pose to where it is now: a rigid link given by its two ends and a side direction */
  const bA = new THREE.Matrix4(),
    bB = new THREE.Matrix4(),
    x1 = V3(),
    y1 = V3(),
    z1 = V3();
  const frame = (M, a, b, h) => {
    y1.subVectors(b, a).normalize();
    x1.copy(h).addScaledVector(y1, -h.dot(y1)).normalize();
    z1.crossVectors(x1, y1);
    return M.makeBasis(x1, y1, z1).setPosition(a);
  };
  Hd.link = (M, a0, b0, h0, a, b, h) => M.multiplyMatrices(frame(bB, a, b, h), frame(bA, a0, b0, h0).invert());
  /* the knee of two links between p and q */
  Hd.knee = (p, q, l1, l2, h, o) => {
    x1.subVectors(q, p);
    const d = clamp(x1.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4);
    x1.normalize();
    y1.copy(h).addScaledVector(x1, -h.dot(x1)).normalize();
    const a = (d * d + l1 * l1 - l2 * l2) / (2 * d);
    return o
      .copy(p)
      .addScaledVector(x1, a)
      .addScaledVector(y1, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
  };
  Hd.static = (g) => {
    const o = new THREE.Mesh(g, Hd.mat());
    o.castShadow = o.receiveShadow = true;
    o.userData.fz = o.userData.hd = 1;
    return o;
  };
}
