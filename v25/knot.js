/* The outer ring: an expressway round the west and north of the city, and the interchanges where it meets the roads that lead out.
   One road passes over the other; four loops and four wide curves join them on a green field.
   Kn.ring(d) adds the road to the data, Kn.plan(d, mask, MN) finds the crossings and clears their ground, Kn.lift(i, x, z) is how much
   road i rises there, Kn.make(S) builds the curves. */
const Kn = { K: [], R: [] };
{
  const RING = [
      [-5150, 8050],
      [-5600, 7600],
      [-7500, 5500],
      [-8900, 2700],
      [-9650, -700],
      [-9450, -4300],
      [-8200, -7600],
      [-5900, -10000],
      [-2600, -11500],
      [1200, -11900],
      [4900, -11000],
      [5500, -10700],
    ],
    UP = 8.6,
    FLD = 300;
  /* a smooth line through points */
  const curve = (P, st) => {
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        d = P[Math.min(P.length - 1, i + 2)],
        n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / st));
      for (let k = 0; k < n; k++) {
        const t = k / n,
          f = (q) =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * t +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
        o.push([f(0), f(1)]);
      }
    }
    o.push(P.at(-1));
    return o;
  };
  const base = (r) => 15 + hashI(r[0], r[1]) * 3;
  let ri = -1;
  Kn.ring = (d) => {
    ri = d.roads.length;
    d.roads.push(curve(RING, 60).flatMap((p) => [Math.round(p[0]), Math.round(p[1])]));
  };
  Kn.plan = (d, mask, MN) => {
    const st = HS / MN,
      L = d.roads.map((r) => {
        const p = [];
        for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]);
        return p;
      }),
      A = L[ri];
    for (let j = 0; j < L.length; j++) {
      if (j === ri) continue;
      const B = L[j];
      for (let a = 0; a + 1 < A.length; a++)
        for (let b = 0; b + 1 < B.length; b++) {
          const [p, q, r, s] = [A[a], A[a + 1], B[b], B[b + 1]],
            ux = q[0] - p[0],
            uz = q[1] - p[1],
            vx = s[0] - r[0],
            vz = s[1] - r[1],
            D = ux * vz - uz * vx;
          if (!D) continue;
          const t = ((r[0] - p[0]) * vz - (r[1] - p[1]) * vx) / D,
            u = ((r[0] - p[0]) * uz - (r[1] - p[1]) * ux) / D;
          if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
          const x = p[0] + ux * t,
            z = p[1] + uz * t,
            /* The normalized cross product is mathematically at most 1,
               but roundoff can exceed it at a right angle. */
            an = Math.asin(Math.min(1, Math.abs(D) / Math.hypot(ux, uz) / Math.hypot(vx, vz)));
          let ok = an > 0.85 && !Kn.K.some((k) => Math.hypot(k.x - x, k.z - z) < 800);
          for (let e = 0; e < 40 && ok; e++) if (!City.cls(x + Math.cos(e) * FLD * (0.3 + 0.7 * (e & 1)), z + Math.sin(e) * FLD * (0.3 + 0.7 * (e & 1)))) ok = !1;
          Kn.K.push({ x, z, i: j, up: UP - base(d.roads[ri]) + base(d.roads[j]), ok });
        }
    }
    for (const k of Kn.K) {
      if (!k.ok) continue;
      City.keep.push([k.x, k.z, FLD - 12]);
      const n = Math.ceil((FLD + 20) / st),
        i0 = ((k.x - HX) / st) | 0,
        j0 = ((k.z - HX) / st) | 0;
      for (let b = -n; b <= n; b++)
        for (let a = -n; a <= n; a++) {
          const o = (j0 + b) * MN + i0 + a,
            r = Math.hypot(a, b) * st;
          if (r < FLD + 14 * Math.sin(Math.atan2(b, a) * 5 + k.x) && mask[o] && mask[o] !== 2) mask[o] = 2;
        }
    }
  };
  Kn.lift = (i, x, z) => {
    if (i !== ri) return 0;
    let e = 0;
    for (const k of Kn.K) {
      const d = Math.hypot(x - k.x, z - k.z);
      if (d < 620) e = Math.max(e, k.up * (1 - ss(90, 620, d)));
    }
    /* both ends come down to the streets */
    const a = RING[0],
      b = RING.at(-1),
      d = Math.min(Math.hypot(x - a[0], z - a[1]), Math.hypot(x - b[0], z - b[1]));
    return e - 12.5 * (1 - ss(20, 560, d));
  };
  const cell = new Map();
  /* is this spot under one of the curves? */
  Kn.near = (x, z) => {
    const l = cell.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32));
    if (l) for (let i = 0; i < l.length; i += 3) if ((x - l[i]) ** 2 + (z - l[i + 1]) ** 2 < l[i + 2]) return !0;
    return !1;
  };
  const mark = (p, r) => {
    for (const [x, z] of p) {
      const s = new Set();
      for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) s.add(Math.floor((x + a) / 32) * 4096 + Math.floor((z + b) / 32));
      for (const k of s) (cell.get(k) ?? cell.set(k, []).get(k)).push(x, z, r * r);
    }
  };
  const HR = 4.5;
  Kn.lay = (d) => {
    const W = (i) => {
      const r = d.roads[i],
        p = [];
      for (let k = 0; k < r.length; k += 2) p.push([r[k], r[k + 1]]);
      return City.dens(p, 12);
    };
    const ring = W(ri);
    for (const K of Kn.K) {
      if (!K.ok) continue;
      /* the four arms as they really run: a point s metres out, and the direction there */
      const arm = (p, sg) => {
        let i0 = 0,
          m = 1e9;
        p.forEach((q, i) => {
          const e = Math.hypot(q[0] - K.x, q[1] - K.z);
          if (e < m) ((m = e), (i0 = i));
        });
        const q = [[K.x, K.z]],
          c = [0];
        for (let i = i0 + sg; i >= 0 && i < p.length && c.at(-1) < 520; i += sg) {
          const l = Math.hypot(p[i][0] - q.at(-1)[0], p[i][1] - q.at(-1)[1]);
          if (l < 4) continue;
          c.push(c.at(-1) + l);
          q.push(p[i]);
        }
        const at = (s, off, side) => {
          let i = 1;
          while (i < q.length - 1 && c[i] < s) i++;
          const t = (s - c[i - 1]) / (c[i] - c[i - 1]),
            f = q[Math.max(0, i - 2)],
            g = q[Math.min(q.length - 1, i + 1)],
            l = Math.hypot(g[0] - f[0], g[1] - f[1]),
            ux = (g[0] - f[0]) / l,
            uz = (g[1] - f[1]) / l;
          return [mix(q[i - 1][0], q[i][0], t) - uz * off * side, mix(q[i - 1][1], q[i][1], t) + ux * off * side, ux, uz];
        };
        const e = at(120, 0, 1);
        return { at, a: Math.atan2(e[1] - K.z, e[0] - K.x), L: c.at(-1) };
      };
      const pa = ring,
        pb = W(K.i),
        ya = (x, z) => base(d.roads[ri]) + Kn.lift(ri, x, z),
        yb = () => base(d.roads[K.i]),
        AR = [
          { ...arm(pa, 1), y: ya },
          { ...arm(pa, -1), y: ya },
          { ...arm(pb, 1), y: yb },
          { ...arm(pb, -1), y: yb },
        ].sort((a, b) => a.a - b.a);
      for (let q = 0; q < 4; q++) {
        const A = AR[q],
          B = AR[(q + 1) % 4],
          ph = (B.a - A.a + TAU) % TAU,
          bi = A.a + ph / 2,
          off = 9.2 + HR;
        if (ph > 2.6 || A.L < 420 || B.L < 420) continue;
        /* wide curve outside */
        {
          const S = 400,
            w = (s) => 0.4 + (HR - 0.4) * ss(S + 40, S - 60, s),
            p0 = A.at(S - 70, off, 1),
            p3 = B.at(S - 70, off, -1),
            h = 150,
            P = [];
          for (let s = S + 40; s > S - 70; s -= 12) P.push([...A.at(s, 9.2 + w(s), 1).slice(0, 2), w(s)]);
          for (let i = 0; i <= 36; i++) {
            const t = i / 36,
              u = 1 - t,
              f = (k) =>
                u * u * u * p0[k] +
                3 * u * u * t * (p0[k] - p0[k + 2] * h) +
                3 * u * t * t * (p3[k] - p3[k + 2] * h) +
                t * t * t * p3[k];
            P.push([f(0), f(1), HR]);
          }
          for (let s = S - 60; s <= S + 40; s += 12) P.push([...B.at(s, 9.2 + w(s), -1).slice(0, 2), w(s)]);
          Kn.R.push({ P, A, B });
        }
        /* loop inside: on past the crossing, off, once round and back over it */
        {
          const r = ph > Math.PI / 2 ? 62 : 52,
            dT = (r + off) / Math.tan(ph / 2),
            c = (r + off) / Math.sin(ph / 2),
            cx = K.x + Math.cos(bi) * c,
            cz = K.z + Math.sin(bi) * c,
            Q = [],
            w = (s) => 0.4 + (HR - 0.4) * ss(12, Math.max(30, dT - 6), s);
          for (let s = 14; s < dT - 12; s += 12) Q.push([...A.at(s, 9.2 + w(s), 1).slice(0, 2), w(s)]);
          const a0 = A.a - Math.PI / 2,
            tot = Math.PI + ph,
            n = Math.round((tot * r) / 11);
          for (let i = 1; i < n; i++) {
            const a = a0 + (tot * i) / n;
            Q.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, HR]);
          }
          const e = [];
          for (let s = 14; s < dT - 12; s += 12) e.push([...B.at(s, 9.2 + w(s), -1).slice(0, 2), w(s)]);
          Kn.R.push({ P: [...Q, ...e.reverse()], A, B });
        }
      }
    }
    for (const R of Kn.R) {
      /* even out the joints, then heights by the way gone */
      let p = R.P;
      for (let k = 0; k < 3; k++)
        p = p.map((q, i) =>
          i && i < p.length - 1 ? [0, 1, 2].map((j) => (p[i - 1][j] + 2 * q[j] + p[i + 1][j]) / 4) : q,
        );
      const s = [0];
      for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      const l = s.at(-1);
      R.y = p.map((q, i) => {
        const k = ss(0.2, 0.8, s[i] / l);
        return mix(R.A.y(q[0], q[1]), R.B.y(q[0], q[1]), k) - 0.04;
      });
      R.s = s;
      R.p = p.map((q) => [q[0], q[1]]);
      R.w = p.map((q) => q[2]);
      mark(R.p, 12);
    }
    for (const K of Kn.K)
      if (K.ok) for (const p of [ring, W(K.i)]) mark(p.filter((q) => Math.hypot(q[0] - K.x, q[1] - K.z) < 340), 17);
  };
  Kn.make = (pl, PW) => {
    for (const R of Kn.R) {
      const way = { p: R.p, s: R.s, y: R.y, n: 1 },
        ref = {},
        cut = [0];
      City.ways.push(way);
      const m = City.roadMesh(City.ribbon(R.p, (i) => R.w[i], (x, z, s, i) => R.y[i], 1.5));
      let s = 0;
      for (let i = 2; i < R.p.length - 2; i++) {
        s += R.s[i] - R.s[i - 1];
        if (s < 34) continue;
        s = 0;
        cut.push(i);
        const y = R.y[i] - 1.5,
          [x, z] = R.p[i],
          a = Math.atan2(R.p[i + 1][1] - R.p[i - 1][1], R.p[i + 1][0] - R.p[i - 1][0]);
        if (R.w[i] < 3) continue;
        pl.grp(PW.length);
        PW.push(ref);
        pl.box(x, y / 2 - 1, z, 1.9, y + 0.2, 2.1, a, '#8f8c86');
        pl.box(x, y - 0.7, z, 1.9, 1.4, 7, a, '#8f8c86');
      }
      cut.push(R.p.length - 1);
      ref.W = St.way(m, R.p, R.s, R.y, HR, cut, { road: 1, way });
    }
  };
}
