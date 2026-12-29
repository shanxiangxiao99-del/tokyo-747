/* More of the famous ones of the world, out of the same kit as land.js: closed pieces whose neighbours share their faces, so that they break like all the others.
   Measured in the metres of the real ones; sights.js says how many times larger they stand here. */
G.src.wonder = document.currentScript?.src;
{
  const { Tiles, Mesh, frac } = Lm,
    { plain, unit, cross, sub, add, mul, vn3, lerp3 } = Lm.kit;
  const named = (m, name, fix) => {
      const r = Object.assign(m.end(), { name });
      if (fix !== undefined) r.fix = fix;
      return r;
    },
    /* a patch of a surface F(u right, v up, d outwards), seen from outside */
    patch = (T, F, u0, u1, v0, v1, col, th, o = {}) => {
      const d = o.d0 || 0,
        q = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ];
      return T.add(
        q.map((p) => F(p[0], p[1], d)),
        typeof col === 'function' ? q.map((p) => col(p[0], p[1])) : col,
        { w: q.map((p) => F(p[0], p[1], d - th)), ...o },
      );
    },
    grid = (T, F, u0, u1, nu, v0, v1, nv, col, th, o) => {
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) patch(T, F, mix(u0, u1, i / nu), mix(u0, u1, (i + 1) / nu), mix(v0, v1, j / nv), mix(v0, v1, (j + 1) / nv), col, th, o);
    },
    /* a band or a post that stands out of a wall by k */
    band = (T, F, u0, u1, v0, v1, k, col, n = 1) => {
      for (let i = 0; i < n; i++) {
        const a = mix(u0, u1, i / n),
          b = mix(u0, u1, (i + 1) / n),
          P = (d) => [F(a, v0, d), F(b, v0, d), F(b, v1, d), F(a, v1, d)];
        T.block(P(k), P(-0.05), col, { ci: col, ec: mul(col, 0.86) });
      }
    },
    /* outline of an opening, from its left foot over the top: round, or with a point */
    curve = (a, b, ys, h, n, pt) => {
      const L = [],
        c = (a + b) / 2,
        r = (b - a) / 2;
      for (let i = 0; i <= n; i++) {
        const x = -Math.cos((i / n) * Math.PI),
          e = Math.abs(x);
        L.push([c + x * r, ys + h * (pt ? 0.74 * Math.pow(Math.max(0, 1 - e ** 1.9), 0.55) + 0.26 * (1 - e) : Math.sqrt(Math.max(0, 1 - x * x)))]);
      }
      return L;
    },
    /* one bay of wall from u0 to u1 with an opening between a and b that rises to ys + h */
    bay = (T, F, u0, u1, a, b, v0, ys, h, v1, col, th, n, pt) => {
      const L = curve(a, b, ys, h, n, pt),
        dk = (u, v) => mul(typeof col === 'function' ? col(u, v) : col, 0.72),
        c = (p) => (typeof col === 'function' ? col(p[0], p[1]) : col),
        put = (q, e) =>
          T.add(
            q.map((p) => F(p[0], p[1], 0)),
            q.map(c),
            { w: q.map((p) => F(p[0], p[1], -th)), e, ec: dk(q[0][0], q[0][1]) },
          );
      put([[u0, v0], [a, v0], [a, ys], [u0, ys]], [0, 1, 0, 0]);
      put([[b, v0], [u1, v0], [u1, ys], [b, ys]], [0, 0, 0, 1]);
      put([[u0, ys], [a, ys], [a, v1], [u0, v1]], [0, 0, 0, 0]);
      put([[b, ys], [u1, ys], [u1, v1], [b, v1]], [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) put([L[i], L[i + 1], [L[i + 1][0], v1], [L[i][0], v1]], [1, 0, 0, 0]);
    },
    /* the hollow behind an opening: its vault and its back wall */
    niche = (T, F, a, b, v0, ys, h, dep, col, cb, n, pt) => {
      const L = [[a, v0], ...curve(a, b, ys, h, n, pt), [b, v0]],
        c = [(a + b) / 2, v0 + (ys - v0) * 0.6];
      for (let i = 0; i < L.length - 1; i++) {
        const p = L[i],
          q = L[i + 1],
          o = (s, k) => {
            const l = Math.hypot(s[0] - c[0], s[1] - c[1]) || 1;
            return [s[0] + ((s[0] - c[0]) / l) * k, s[1] + ((s[1] - c[1]) / l) * k];
          },
          R = (k) => {
            const A = o(p, k),
              B = o(q, k);
            return [F(A[0], A[1], -0.3), F(B[0], B[1], -0.3), F(B[0], B[1], -dep), F(A[0], A[1], -dep)];
          };
        T.add(R(0), mul(col, 0.8 - 0.25 * (i > 0 && i < L.length - 2 ? 1 : 0)), { w: R(0.9) });
      }
      for (let i = 1; i < L.length - 2; i++) {
        const p = L[i],
          q = L[i + 1],
          P = (d) => [F(p[0], v0, d), F(q[0], v0, d), F(q[0], q[1], d), F(p[0], p[1], d)];
        T.add(P(-dep), cb, { w: P(-dep - 0.9) });
      }
    },
    /* turned shapes in tiles: L = [[radius, y], ...] from the bottom up (outside), m tiles round, thick th inwards */
    round = (T, L, m, col, th, o = {}) => {
      const cx = o.x || 0,
        cz = o.z || 0,
        a0 = o.a0 || 0;
      for (let i = 0; i < L.length - 1; i++) {
        const [r0, y0] = L[i],
          [r1, y1] = L[i + 1],
          l = Math.hypot(r1 - r0, y1 - y0) || 1,
          nr = (y1 - y0) / l,
          ny = -(r1 - r0) / l;
        for (let j = 0; j < m; j++) {
          const at = (r, y, k) => [cx + r * Math.cos(a0 - (k / m) * TAU), y, cz + r * Math.sin(a0 - (k / m) * TAU)],
            N = (k) => [nr * Math.cos(a0 - (k / m) * TAU), ny, nr * Math.sin(a0 - (k / m) * TAU)],
            q = [
              [r0, y0, j],
              [r0, y0, j + 1],
              [r1, y1, j + 1],
              [r1, y1, j],
            ].filter((p, k, A) => !(p[0] < 1e-3 && k && A[k - 1][0] < 1e-3));
          if (q.length < 3 || (r0 < 1e-3 && r1 < 1e-3)) continue;
          T.add(
            q.map((p) => at(...p)),
            typeof col === 'function' ? col(i, j, (y0 + y1) / 2) : col,
            { N: q.map((p) => N(p[2])), w: q.map((p) => at(Math.max(0, p[0] - nr * th), p[1] - ny * th, p[2])) },
          );
        }
      }
    },
    /* collects what is built: pieces for the near, plain faces for the far */
    yard = (lite) => {
      const R = [],
        far = [];
      return {
        R,
        far,
        cut: (T, n, o) => {
          if (!lite) return void R.push(...frac(T, n, o));
          far.push(plain(T));
          /* a wall that is seen from both sides needs its back from afar as well */
          if (o.back) far.push(plain({ L: T.L.map((t) => ({ P: t.W.slice().reverse(), c: mul(t.C ? t.C[0] : t.c, 0.85), n: mul(t.n, -1) })) }));
        },
        out: (m, name, fix) => (lite ? far.push(m.end()) : R.push(named(m, name, fix))),
        end: () => (lite ? Lm.kit.join(far) : R),
      };
    };

  /* ================= the great pyramid: courses of blocks, the last of its white casing at the top ================= */
  {
    const B = 115.2,
      H = 146.6,
      SA = [0.56, 0.43, 0.26],
      BR = [0.5, 0.4, 0.27];
    const make = (lite) => {
      const Y = yard(lite),
        NR = 46,
        rh = H / NR,
        wide = (k) => B * (1 - k / NR);
      for (let s = 0; s < 4; s++) {
        const T = new Tiles(null, mul(BR, 0.7)),
          c = [1, 0, -1, 0][s],
          e = [0, 1, 0, -1][s],
          /* u to the right seen from outside, the wall looks along (c, e) */
          F = (u, v, d) => [c * d + e * u, v, e * d - c * u],
          inn = (p) => [p[0] * 0.8, Math.max(0, p[1] - 9), p[2] * 0.8];
        for (let k = 0; k < NR; k++) {
          const r = wide(k),
            q = wide(k + 1),
            y0 = k * rh,
            y1 = y0 + rh,
            cased = k > NR * 0.85,
            m = Math.max(1, Math.round((2 * r) / (lite ? 24 : 5.4)));
          for (let i = 0; i < m; i++) {
            const a = mix(-r, r, i / m),
              b = mix(-r, r, (i + 1) / m),
              h = hashI(i, k * 4 + s, 11),
              w = lite ? 0 : cased ? 0 : h < 0.05 ? 1.7 : h * 0.55,
              t = 0.82 + 0.3 * hashI(i, k * 4 + s, 12) + 0.12 * vn3(a * 0.03, y0 * 0.04, s * 9, 2),
              col = cased ? mul([0.74, 0.69, 0.58], 0.9 + 0.14 * h) : mul(SA, t),
              u = T.id++;
            if (cased) {
              const P = [F(a, y0, r), F(b, y0, r), F(mix(-q, q, (i + 1) / m), y1, q), F(mix(-q, q, i / m), y1, q)];
              T.add(P, col, { u, w: P.map(inn) });
              continue;
            }
            const P = [F(a, y0, r - w), F(b, y0, r - w), F(b, y1 - w * 0.2, r - w), F(a, y1 - w * 0.2, r - w)];
            if (lite) T.add(P, col, { u, w: P.map(inn) });
            else T.stone(...P, col, { u, w: P.map(inn), j: 0.16, dk: 0.6 });
            const g = (v) => clamp(v, -q + 1.2, q - 1.2),
              Q = [F(a, y1 - w * 0.2, r - w), F(b, y1 - w * 0.2, r - w), F(g(b), y1 - w * 0.2, q - 1.6), F(g(a), y1 - w * 0.2, q - 1.6)];
            T.add(Q, mul(col, 1.08), { u, w: Q.map(inn) });
          }
        }
        Y.cut(T, 120, { seed: 40 + s, warp: 3, wf: 0.12, rough: 0.5, cut: 0.25, brk: BR, ci: mul(BR, 0.8), name: 'side', fix: (m, lo) => lo < 0.3 });
      }
      if (!lite) {
        /* it is solid: what stands behind the outer blocks */
        const g = 20 / Math.cbrt(Lm.fine);
        for (let y = 0; y < H * 0.7; y += g) {
          const r = B * (1 - (y + g) / H) * 0.79 + 2,
            n = Math.max(1, Math.round((2 * r) / g));
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
              const m = new Mesh('stone'),
                q = (2 * r) / n,
                h = hashI(i + n * j, y | 0, 5);
              m.bx(-r + (i + 0.5) * q, y + g / 2, -r + (j + 0.5) * q, q * 0.995, g * 0.995, q * 0.995, mul(BR, 0.75 + 0.35 * h));
              Y.out(m, 'core', y === 0);
            }
        }
      }
      return Y.end();
    };
    Lm.K.pyramid = { w: 230, d: 230, h: 147, base: 'ground', flood: true, people: [], emit: [[-90, 3, -118, 1, 0.7, 0.4, 5], [90, 3, -118, 1, 0.7, 0.4, 5], [118, 3, 0, 1, 0.7, 0.4, 5], [-118, 3, 0, 1, 0.7, 0.4, 5], [0, 147.5, 0, 1, 0.8, 0.5, 5]], build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }

  /* ================= the arena of Rome: four storeys of arches on one side, the inner ring laid open on the other ================= */
  {
    const A = 94,
      C = 78,
      NB = 80,
      ST = [0, 10.6, 22.2, 33.6, 48.4],
      TR = [0.6, 0.5, 0.37],
      BR = [0.42, 0.29, 0.2];
    const tone = (u, v) => mul(TR, 0.84 + 0.2 * vn3(u * 9, v * 0.16, 3, 2) + 0.1 * vn3(u * 40, v * 0.9, 5, 2) - 0.1 * ss(12, 0, v));
    const make = (lite) => {
      const Y = yard(lite),
        n = lite ? 3 : 7,
        /* bays, clockwise from above; back is how far inside the outer face the wall stands */
        ring = (back) => (u, v, d) => {
          const t = -(u / NB) * TAU;
          return [(A - back + d) * Math.cos(t), v, (C - back + d) * Math.sin(t)];
        },
        full = (i) => {
          const q = (i + 4) % NB;
          return q < 46 ? 4 : q === 46 || q === 79 ? 3 : q === 47 || q === 78 ? 2 : 0;
        };
      const T = new Tiles(null, mul(BR, 0.85)),
        F = ring(0),
        T2 = new Tiles(null, mul(BR, 0.85)),
        F2 = ring(13.5);
      for (let i = 0; i < NB; i++) {
        const S = full(i);
        for (let s = 0; s < S; s++) {
          const y0 = ST[s],
            y1 = ST[s + 1];
          if (s < 3) bay(T, F, i, i + 1, i + 0.19, i + 0.81, y0, y0 + (y1 - y0) * 0.5, 2.3, y1, tone, 2.8, n);
          else if (i & 1) grid(T, F, i, i + 1, lite ? 1 : 2, y0, y1, lite ? 1 : 3, tone, 2.4);
          else bay(T, F, i, i + 1, i + 0.36, i + 0.64, y0 + 0.01, y0 + 7, 0.2, y1, tone, 2.4, 2);
          band(T, F, i, i + 1, y1 - 1.1, y1, 0.9, mul(TR, 1.05));
          if (!lite) {
            band(T, F, i - 0.055, i + 0.055, y0, y1 - 1.1, s === 3 ? 0.4 : 0.75, mul(TR, 0.98));
            if (s === 3) for (const q of [0.3, 0.7]) band(T, F, i + q - 0.02, i + q + 0.02, y1 - 4.4, y1 - 3.6, 0.8, TR);
          }
        }
        /* the ring behind it */
        const Z = S === 4 ? 3 : 2;
        for (let s = 0; s < Z; s++) {
          const y1 = s === 1 && Z === 2 ? ST[2] - (hashI(i, 2, 8) < 0.35 ? 3.4 * hashI(i, 3, 8) : 0) : ST[s + 1];
          bay(T2, F2, i, i + 1, i + 0.22, i + 0.78, ST[s], ST[s] + 5.2, 2, y1, (u, v) => mul(mix3(TR, BR, 0.45 + 0.4 * vn3(u * 7, v * 0.3, 2, 2)), 0.95), 2, n);
        }
      }
      Y.cut(T, 330, { seed: 3, warp: 1.6, wf: 0.3, rough: 0.4, brk: BR, name: 'wall', back: 1, fix: (m, lo) => lo < 0.2 });
      Y.cut(T2, 190, { back: 1, seed: 4, warp: 1.6, wf: 0.3, rough: 0.4, brk: BR, name: 'ring', fix: (m, lo) => lo < 0.2 });
      /* floors of the galleries, and the walls that run inwards */
      for (let i = 0; i < NB; i++) {
        const S = Math.min(3, full(i)),
          at = (b, y, u) => ring(b)(u, y, 0);
        for (let s = 1; s <= S; s++) {
          if (lite) continue;
          const m = new Mesh('stone'),
            y = ST[s];
          m.quad(at(13.4, y, i), at(13.4, y, i + 1), at(2.7, y, i + 1), at(2.7, y, i), mul(BR, 1.05)).quad(at(2.7, y - 1.2, i), at(2.7, y - 1.2, i + 1), at(13.4, y - 1.2, i + 1), at(13.4, y - 1.2, i), mul(BR, 0.7));
          m.quad(at(2.7, y - 1.2, i + 1), at(2.7, y - 1.2, i), at(2.7, y, i), at(2.7, y, i + 1), BR).quad(at(13.4, y - 1.2, i), at(13.4, y - 1.2, i + 1), at(13.4, y, i + 1), at(13.4, y, i), BR);
          m.quad(at(2.7, y - 1.2, i), at(13.4, y - 1.2, i), at(13.4, y, i), at(2.7, y, i), BR).quad(at(13.4, y - 1.2, i + 1), at(2.7, y - 1.2, i + 1), at(2.7, y, i + 1), at(13.4, y, i + 1), BR);
          Y.out(m, 'floor');
        }
        if (i % 2 === 0) {
          /* a wedge that carries the seats */
          const m = new Mesh('stone'),
            w = 0.09,
            P = (b, y, k) => at(b, y, i + 0.5 + k * w),
            top = [
              [15.4, 0],
              [50.5, 0],
              [50.5, 3.2],
              [15.4, 22.4],
            ];
          for (const k of [-1, 1]) m.poly((k < 0 ? top : top.slice().reverse()).map((q) => P(q[0], q[1], k)), mul(BR, 0.9));
          for (let q = 0; q < 4; q++) {
            const a = top[q],
              b = top[(q + 1) % 4];
            m.quad(P(a[0], a[1], 1), P(b[0], b[1], 1), P(b[0], b[1], -1), P(a[0], a[1], -1), BR);
          }
          Y.out(m, 'wedge', true);
        }
      }
      /* the seats: worn steps, some gone */
      {
        const K = new Tiles(null, mul(BR, 0.8)),
          rows = lite ? 7 : 20;
        for (let r = 0; r < rows; r++) {
          const b0 = mix(51, 15.6, r / rows),
            b1 = mix(51, 15.6, (r + 1) / rows),
            y0 = mix(3.4, 23.4, r / rows),
            y1 = mix(3.4, 23.4, (r + 1) / rows),
            G0 = (b, y, u) => ring(b)(-u, y, 0);
          for (let i = 0; i < NB; i++) {
            if (!lite && hashI(i, r, 21) < 0.07) continue;
            const c = mul(mix3(TR, BR, 0.6 * hashI(i >> 1, r >> 2, 22)), 0.8 + 0.35 * hashI(i, r, 23)),
              u = K.id++,
              P = [G0(b0, y0, i), G0(b0, y0, i + 1), G0(b0, y1, i + 1), G0(b0, y1, i)],
              Q = [G0(b0, y1, i), G0(b0, y1, i + 1), G0(b1, y1, i + 1), G0(b1, y1, i)],
              dn = (p) => [p[0], p[1] - 1.5, p[2]];
            K.add(P, mul(c, 0.8), { u, w: P.map((p) => [p[0] * 1.02, p[1] - 1.2, p[2] * 1.02]) });
            K.add(Q, c, { u, w: Q.map(dn) });
          }
        }
        Y.cut(K, 130, { seed: 8, warp: 1.6, wf: 0.3, rough: 0.3, brk: BR, name: 'seats' });
      }
      /* the wall round the sand, half a floor, and the passages under the other half */
      {
        const W = new Tiles(null, BR),
          R = (u, v, d) => ring(51)(-u, v, -d);
        grid(W, R, 0, NB, lite ? 40 : 80, 0, 3.4, 1, (u, v) => mul(TR, 0.9 + 0.1 * vn3(u, v, 1, 1)), 1.2);
        Y.cut(W, 40, { seed: 9, brk: BR, name: 'rim', fix: true });
        for (let k = -6; k <= 6; k++) {
          const z = k * 3.7,
            l = 40 * Math.sqrt(Math.max(0, 1 - (z / 26.4) ** 2));
          for (let i = 0; i < 8; i++) {
            const m = new Mesh('stone');
            m.bx(-l + ((i + 0.5) * l) / 4, 1.2, z, l / 4 - 0.8, 2.4, 1, mul(BR, 0.8 + 0.4 * hashI(i, k + 9, 2)));
            Y.out(m, 'cellar', true);
          }
          if (k < 6)
            for (let i = 0; i < 6; i++) {
              const m = new Mesh('wood'),
                q = 40 * Math.sqrt(Math.max(0, 1 - ((z + 1.85) / 27) ** 2));
              m.bx(-q + ((i + 0.5) * q * 0.95) / 6, 2.62, z + 1.85, (q * 0.95) / 6, 0.4, 3.7, mul([0.58, 0.45, 0.28], 0.9 + 0.2 * hashI(i, k + 9, 3)));
              Y.out(m, 'boards');
            }
        }
      }
      return Y.end();
    };
    const mix3 = lerp3,
      E = [];
    for (let i = 0; i < 40; i++) {
      const t = -((i * 2 + 0.5) / NB) * TAU;
      for (const y of i < 23 ? [3, 13.6, 25] : [3, 13]) E.push([(i < 23 ? A - 5 : A - 17) * Math.cos(t), y, (i < 23 ? C - 5 : C - 17) * Math.sin(t), 1, 0.62, 0.28, 2.2]);
    }
    Lm.K.arena = { w: 188, d: 156, h: 48.4, base: 'ground', flood: true, people: [], emit: E, build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }

  /* ================= the leaning tower of Pisa ================= */
  {
    const MB = [0.76, 0.73, 0.66],
      GR = [0.5, 0.49, 0.47],
      BR = [0.6, 0.56, 0.49],
      LE = 0.0695;
    const make = (lite) => {
      const Y = yard(lite),
        n = lite ? 2 : 5,
        wall = (r, m) => (u, v, d) => [(r + d) * Math.cos((-u / m) * TAU), v, (r + d) * Math.sin((-u / m) * TAU)],
        tone = (u, v) => mul(((v * 1.7) | 0) % 5 === 0 ? GR : MB, 0.9 + 0.12 * vn3(u * 3, v * 1.3, 2, 2)),
        T = new Tiles(null, mul(BR, 0.8));
      /* foot: blind arches between half columns */
      const W0 = wall(7.75, 15);
      for (let i = 0; i < 15; i++) {
        grid(T, W0, i, i + 1, lite ? 1 : 4, 0, 11, lite ? 1 : 6, tone, 2.4);
        if (lite) continue;
        band(T, W0, i - 0.07, i + 0.07, 0, 8.2, 0.45, MB);
        const L = curve(i + 0.07, i + 0.93, 8, 1.5, 8);
        for (let k = 0; k < 8; k++) {
          const P = (d, e) => [W0(L[k][0], L[k][1], d), W0(L[k + 1][0], L[k + 1][1], d), W0(L[k + 1][0], L[k + 1][1] + e, d), W0(L[k][0], L[k][1] + e, d)];
          T.block(P(0.4, 0.55), P(-0.05, 0.55), MB, { ci: MB });
        }
      }
      round(T, [[7.75, 11], [8.35, 11.2], [8.35, 11.8], [6.1, 11.81]], lite ? 24 : 60, MB, 0.55);
      for (let s = 0; s < 6; s++) {
        const y = 11.8 + s * 6.05,
          D = wall(7.7, 30),
          I = wall(6.1, 30);
        grid(T, I, 0, 30, lite ? 20 : 30, y, y + 6.05, lite ? 1 : 3, tone, 2.1);
        for (let i = 0; i < 30; i++) {
          bay(T, D, i, i + 1, i + 0.13, i + 0.87, y + 3.6, y + 3.75, 0.62, y + 5.4, MB, 0.5, n);
          if (lite && i % 2) continue;
          const m = new Mesh('stone'),
            p = D(i, 0, -0.25);
          m.lathe(p[0], p[2], [[0.34, y], [0.34, y + 0.18], [0.23, y + 0.3], [0.2, y + 3.1], [0.34, y + 3.35], [0.36, y + 3.62]], lite ? 4 : 9, mul(MB, 0.9 + 0.14 * hashI(i, s, 3)));
          Y.out(m, 'column');
        }
        round(T, [[7.7, y + 5.4], [8.1, y + 5.5], [8.1, y + 6.05], [s < 5 ? 6.1 : 0.3, y + 6.051]], lite ? 24 : 60, MB, 0.5);
      }
      /* where the bells hang */
      {
        const y = 48.1,
          D = wall(5.7, 12);
        for (let i = 0; i < 12; i++) bay(T, D, i, i + 1, i + 0.2, i + 0.8, y, y + 3.4, 1.1, y + 6.6, (u, v) => (((v * 2) | 0) % 3 ? MB : mul([0.6, 0.42, 0.32], 1)), 1, n);
        round(T, [[5.7, y + 6.6], [6.2, y + 6.8], [6.2, y + 7.4], [4.2, y + 7.41]], 36, MB, 0.45);
        if (!lite)
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU,
              m = new Mesh('copper');
            m.lathe(3.6 * Math.cos(a), 3.6 * Math.sin(a), [[0.75, y + 2.2], [0.6, y + 2.6], [0.42, y + 3.4], [0.1, y + 3.8]], 12, [0.2, 0.24, 0.17]);
            m.bar([3.6 * Math.cos(a), y + 3.7, 3.6 * Math.sin(a)], [5 * Math.cos(a), y + 6.2, 5 * Math.sin(a)], 0.16, 0.16, [0.2, 0.15, 0.1]);
            Y.out(m, 'bell');
          }
        const f = new Mesh('metal');
        f.bar([5.4, y + 7.2, 0], [5.4, y + 13, 0], 0.12, 0.12, [0.7, 0.7, 0.7]);
        Y.out(f, 'pole');
      }
      Y.cut(T, 420, { seed: 5, warp: 0.7, wf: 0.6, rough: 0.14, brk: BR, name: 'wall', fix: (m, lo) => lo < 0.05 });
      const b = new Mesh('stone', true);
      b.lathe(0, 0, [[10.6, -0.6], [10.6, 0.02], [10.2, 0.03]], lite ? 16 : 40, mul(MB, 0.8));
      Y.out(b, 'plinth', true);
      const E = Y.end();
      /* and it leans */
      for (const q of lite ? [E] : E) for (let i = 0; i < q.p.length; i += 3) q.p[i] += Math.max(0, q.p[i + 1]) * LE;
      return E;
    };
    const L = [];
    for (let s = 0; s < 7; s++) for (let i = 0; i < 10; i++) L.push([7 * Math.cos((i / 10) * TAU) + (s * 6 + 12.4) * LE, s * 6 + 12.4, 7 * Math.sin((i / 10) * TAU), 1, 0.78, 0.46, 1.6]);
    Lm.K.pisa = { w: 21, d: 21, h: 61, base: 'ground', flood: true, people: [], emit: L, build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }

  /* ================= the hall of prayer: three blue roofs over three white terraces ================= */
  {
    const MB = [0.78, 0.77, 0.73],
      RD = [0.42, 0.045, 0.03],
      GO = [0.78, 0.5, 0.13],
      BR = [0.4, 0.31, 0.24],
      BLU = [0.022, 0.06, 0.2],
      Y0 = 6;
    const make = (lite) => {
      const Y = yard(lite),
        m = lite ? 36 : 72;
      const T = new Tiles(null, mul(MB, 0.7));
      for (const [r, y, b] of [
        [45, 0, 37.5],
        [38, 2, 30.5],
        [31, 4, 0.4],
      ]) {
        round(T, [[r, y], [r, y + 1.5], [r + 0.4, y + 1.6], [r + 0.4, y + 2]], m, (i, j) => mul(MB, 0.88 + 0.14 * hashI(i, j, y + 1)), 2);
        const nr = lite ? 1 : Math.max(2, Math.round((r - b) / 4));
        const L = [];
        for (let i = 0; i <= nr; i++) L.push([mix(r + 0.4, b, i / nr), y + 2 + i * 1e-3]);
        round(T, L, m, (i, j) => mul(MB, 0.72 + 0.12 * hashI(i, j, y + 2)), 1.4);
        if (!lite)
          for (let q = 0; q < 24; q++) {
            /* railing: posts with round heads, slabs between them; open where the stairs come up */
            if (q % 6 === 0) continue;
            const g = new Mesh('stone');
            for (let i = 0; i < 4; i++) {
              const a = ((q + i / 4) / 24) * TAU,
                b1 = ((q + (i + 1) / 4) / 24) * TAU,
                p = (t, h) => [(r - 0.3) * Math.cos(t), y + 2 + h, (r - 0.3) * Math.sin(t)];
              g.lathe(p(a, 0)[0], p(a, 0)[2], [[0.17, y + 1.95], [0.17, y + 3.2], [0.22, y + 3.3], [0.2, y + 3.75], [0.05, y + 3.9]], 7, MB);
              g.bar(p(a, 0.45), p(b1, 0.45), 0.14, 0.8, mul(MB, 0.95)).bar(p(a, 1.05), p(b1, 1.05), 0.2, 0.16, MB);
            }
            Y.out(g, 'railing');
          }
      }
      Y.cut(T, 170, { seed: 7, warp: 1.4, wf: 0.3, rough: 0.25, brk: mul(MB, 0.8), name: 'terrace', fix: (q, lo) => lo < 0.2 || lo < 4 });
      if (!lite)
        for (let k = 0; k < 4; k++)
          for (let t = 0; t < 3; t++) {
            const g = new Mesh('stone', true),
              a = (k * Math.PI) / 2,
              r = [45.4, 38.4, 31.4][t];
            for (let i = 0; i < 9; i++) {
              const d = r + 0.2 + i * 0.42,
                h = 2 - i * 0.22;
              g.box([d * Math.cos(a), t * 2 + h / 2, d * Math.sin(a)], [0.22 * Math.cos(a), 0, 0.22 * Math.sin(a)], [0, h / 2, 0], [-3.6 * Math.sin(a), 0, 3.6 * Math.cos(a)], mul(MB, 0.86));
            }
            Y.out(g, 'stair', true);
          }
      /* the hall: a drum of red doors, painted beams above */
      const W = new Tiles(null, mul(BR, 0.8)),
        paint = (i, j) => [BLU, [0.02, 0.17, 0.11], GO, [0.05, 0.13, 0.34]][(j * 3 + i * 5) % 4],
        drum = (r, y, h) => round(W, [[r, y], [r, y + h * 0.36], [r + 0.15, y + h * 0.38], [r + 0.15, y + h * 0.68], [r + 0.3, y + h * 0.7], [r + 0.3, y + h]], lite ? 36 : 96, (i, j) => (i % 2 ? GO : paint(i, j)), 0.7);
      round(W, [[12.2, Y0], [12.2, Y0 + 1.6], [12.2, Y0 + 5.4], [12.2, Y0 + 7]], lite ? 36 : 96, (i, j) => (j % 8 === 0 ? mul(RD, 1.1) : i === 0 ? RD : i === 1 ? (j % 2 ? [0.5, 0.2, 0.05] : [0.3, 0.06, 0.03]) : (j + i) % 2 ? RD : GO), 0.8);
      drum(12.6, Y0 + 7, 2.6);
      drum(10.6, 19.6, 3.6);
      drum(7.6, 27.2, 3.4);
      Y.cut(W, 150, { seed: 9, warp: 0.7, wf: 0.5, rough: 0.12, brk: BR, name: 'hall', kind: 'wood', fix: (q, lo) => lo < Y0 + 0.05 });
      /* roofs of blue glazed tiles, a gold ball on top */
      const roof = (r0, y0, r1, y1, seed, n) => {
        const R = new Tiles(null, [0.3, 0.12, 0.06]),
          k = lite ? 5 : 12,
          L = [[r0 - 0.6, y0 - 0.55], [r0, y0 - 0.45], [r0, y0]];
        for (let i = 1; i <= k; i++) {
          const u = i / k;
          L.push([mix(r0, r1, u), y0 + (y1 - y0) * (0.62 * u + 0.38 * u ** 2.6)]);
        }
        round(R, L, lite ? 48 : 120, (i, j) => (i < 2 ? (j % 2 ? GO : [0.02, 0.2, 0.14]) : mul(BLU, (j % 2 ? 1.35 : 0.72) * (0.9 + 0.25 * hashI(i, j, seed)))), 0.55);
        /* under the eaves: brackets in green, blue and gold */
        round(R, [[r1 + 1.6 > r0 - 5 ? r0 - 5 : r0 - 5.2, y0 - 0.9], [r0 - 0.6, y0 - 0.56]].reverse(), lite ? 36 : 96, (i, j) => paint(1, j), 0.4);
        Y.cut(R, n, { seed, warp: 0.8, wf: 0.45, rough: 0.12, cut: 0.7, brk: [0.3, 0.17, 0.09], name: 'roof', kind: 'tile', fix: false });
      };
      roof(18.4, 15.9, 10.7, 19.9, 21, 130);
      roof(15.4, 23.5, 7.7, 27.5, 22, 110);
      roof(12, 30.9, 1.1, 39.2, 23, 120);
      const f = new Mesh('gold');
      f.lathe(0, 0, [[1.3, 38.9], [1.5, 39.6], [0.9, 40.2], [1.2, 41], [1.75, 42], [1.6, 43], [0.8, 43.9], [0.1, 44.4]], lite ? 8 : 20, GO);
      Y.out(f, 'ball');
      if (!lite) {
        /* pillars outside, the four great golden ones inside, beams between them */
        for (let i = 0; i < 28; i++) {
          const o = i < 12 ? [15.2, 0.5, 15.5, RD, 12] : i < 24 ? [9.4, 0.55, 23, RD, 12] : [5.2, 0.8, 30.5, GO, 4],
            a = ((i + 0.5) / o[4]) * TAU,
            g = new Mesh('wood', true),
            x = o[0] * Math.cos(a),
            z = o[0] * Math.sin(a);
          g.lathe(x, z, [[o[1] * 1.5, Y0], [o[1] * 1.5, Y0 + 0.3], [o[1], Y0 + 0.35], [o[1] * 0.94, o[2]]], 14, o[3]);
          Y.out(g, 'pillar', true);
          const e = new Mesh('wood'),
            b = ((i + 1.5) / o[4]) * TAU;
          e.bar([x, o[2] - 0.6, z], [o[0] * Math.cos(b), o[2] - 0.6, o[0] * Math.sin(b)], 0.5, 1, [0.03, 0.16, 0.2]);
          Y.out(e, 'beam');
        }
      }
      return Y.end();
    };
    const L = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      L.push([13.4 * Math.cos(a), 13, 13.4 * Math.sin(a), 1, 0.66, 0.3, 2.6], [36 * Math.cos(a), 4.6, 36 * Math.sin(a), 1, 0.8, 0.5, 1.4]);
      if (i % 2) L.push([11.8 * Math.cos(a), 21.6, 11.8 * Math.sin(a), 1, 0.62, 0.28, 2], [8.8 * Math.cos(a), 29.4, 8.8 * Math.sin(a), 1, 0.62, 0.28, 2]);
    }
    Lm.K.heaven = { w: 91, d: 91, h: 44.4, base: 'ground', flood: true, people: [], emit: L, build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }

  /* ================= the white tomb by the river: a great dome, four small ones, four minarets ================= */
  {
    const MB = [0.8, 0.79, 0.76],
      SH = [0.6, 0.59, 0.57],
      IN = [0.2, 0.2, 0.2],
      RS = [0.42, 0.17, 0.1],
      BR = [0.62, 0.6, 0.56],
      GO = [0.8, 0.54, 0.16],
      P0 = 5.6,
      BW = 28,
      CH = 8;
    const make = (lite) => {
      const Y = yard(lite),
        n = lite ? 4 : 10,
        tone = (u, v) => mul(MB, 0.93 + 0.08 * vn3(u * 0.5, v * 0.5, 4, 3));
      /* platform */
      {
        const T = new Tiles(null, mul(BR, 0.9));
        for (let s = 0; s < 4; s++) {
          const c = [1, 0, -1, 0][s],
            e = [0, 1, 0, -1][s],
            F = (u, v, d) => [c * (47.5 + d) + e * u, v, e * (47.5 + d) - c * u];
          for (let i = 0; i < 19; i++) {
            const a = -47.5 + i * 5;
            grid(T, F, a, a + 5, 1, 0, P0, lite ? 1 : 2, tone, 2.5);
            if (!lite) {
              const L = curve(a + 0.9, a + 4.1, 3, 1.5, 6, 1);
              for (let k = 0; k < 6; k++) {
                const P = (d) => [F(L[k][0], 0.8, d), F(L[k + 1][0], 0.8, d), F(L[k + 1][0], L[k + 1][1], d), F(L[k][0], L[k][1], d)];
                T.block(P(0.08), P(-0.05), SH, { ci: SH });
              }
            }
          }
          band(T, F, -47.7, 47.7, P0 - 0.5, P0, 0.4, MB, lite ? 1 : 19);
        }
        const g = lite ? 6 : 20,
          q = 95 / g;
        for (let i = 0; i < g; i++)
          for (let j = 0; j < g; j++) {
            const x = -47.5 + i * q,
              z = -47.5 + j * q;
            T.add([[x, P0, z], [x, P0, z + q], [x + q, P0, z + q], [x + q, P0, z]], mul((i + j) % 2 ? MB : [0.62, 0.52, 0.44], 0.82), { w: [[x, P0 - 2, z], [x, P0 - 2, z + q], [x + q, P0 - 2, z + q], [x + q, P0 - 2, z]] });
          }
        Y.cut(T, 150, { seed: 3, warp: 1.5, wf: 0.3, rough: 0.25, brk: BR, name: 'platform', fix: true });
      }
      /* the body: eight faces, every one with deep pointed niches */
      {
        const T = new Tiles(null, mul(BR, 0.85)),
          top = 25.5;
        for (let s = 0; s < 8; s++) {
          const t = -(s * Math.PI) / 4,
            c = Math.cos(t),
            e = Math.sin(t),
            wide = s % 2 === 0,
            D = wide ? BW : BW * Math.SQRT2 - CH / Math.SQRT2,
            HW = wide ? BW - CH : CH / Math.SQRT2,
            F = (u, v, d) => [c * (D + d) + e * u, v, e * (D + d) - c * u];
          const two = (a, b) => {
            const m = (a + b) / 2,
              w = Math.min(3.5, (b - a) / 2 - 1.3);
            for (const [v0, v1] of [
              [P0, 15.4],
              [15.4, top],
            ]) {
              bay(T, F, a, b, m - w, m + w, v0 + 0.6, v0 + 5.2, 3.1, v1, tone, 1.4, n, 1);
              grid(T, F, a, b, 1, v0, v0 + 0.6, 1, tone, 1.4);
              niche(T, F, m - w, m + w, v0 + 0.6, v0 + 5.2, 3.1, 3.4, MB, SH, n, 1);
              if (!lite) for (const [x, y, z, q] of [[a + 0.35, a + 0.6, v0 + 0.5, v1 - 0.5], [b - 0.6, b - 0.35, v0 + 0.5, v1 - 0.5], [a + 0.35, b - 0.35, v1 - 0.75, v1 - 0.5]]) band(T, F, x, y, z, q, 0.06, IN);
            }
          };
          if (wide) {
            two(-HW, -10);
            two(10, HW);
            /* the great portal stands higher and a little before the wall */
            const G1 = (u, v, d) => F(u, v, d + 1.4);
            bay(T, G1, -10, 10, -6.4, 6.4, P0, 17.2, 7.2, 29.6, tone, 2.6, lite ? 6 : 16, 1);
            niche(T, G1, -6.4, 6.4, P0, 17.2, 7.2, 7.5, MB, SH, lite ? 6 : 16, 1);
            if (!lite) {
              for (const k of [-1, 1]) band(T, G1, k * 8.6 - 0.55, k * 8.6 + 0.55, P0 + 0.6, 28.6, 0.07, IN, 1);
              band(T, G1, -9.15, 9.15, 27.4, 28.6, 0.07, IN, 4);
              for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const x = k * (1.2 + i * 0.6), y = 25.4 + 0.12 * i; if (y < 27.2) band(T, G1, x - 0.16, x + 0.16, y - 0.16, y + 0.16, 0.07, i % 2 ? RS : [0.08, 0.2, 0.12]); }
              for (let i = 0; i < 13; i++) band(T, G1, -9.9 + i * 1.6, -9 + i * 1.6, 29.6, 30.5, 0, MB);
            }
            for (const k of [-1, 1]) {
              const m = new Mesh('stone'),
                p = G1(k * 10, 0, 0);
              m.lathe(p[0], p[2], [[0.42, P0], [0.42, 31.4], [0.62, 31.6], [0.5, 32.6], [0.1, 33.6]], lite ? 5 : 10, MB);
              Y.out(m, 'pinnacle');
            }
          } else two(-HW, HW);
          band(T, F, -HW, HW, top - 0.1, top + 1, 0.35, MB, lite ? 1 : wide ? 12 : 4);
        }
        /* flat roof */
        const E = [];
        for (let s = 0; s < 8; s++) {
          const a = BW,
            b = BW - CH,
            q = [[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]];
          E.push(q[s]);
        }
        for (let s = 0; s < 8; s++) {
          const a = E[s],
            b = E[(s + 1) % 8];
          for (let k = 0; k < (lite ? 1 : 3); k++) {
            const f = lite ? 0.35 : 0.35 + k * 0.217,
              g = lite ? 1 : f + 0.217,
              P = (y) => [[a[0] * g, y, a[1] * g], [a[0] * f, y, a[1] * f], [b[0] * f, y, b[1] * f], [b[0] * g, y, b[1] * g]];
            T.add(P(top), SH, { w: P(top - 1.4) });
          }
        }
        Y.cut(T, 420, { seed: 5, warp: 1, wf: 0.4, rough: 0.2, brk: BR, name: 'body', fix: (m, lo) => lo < P0 + 0.05 });
      }
      /* domes */
      const bulb = (x, z, r, y, k, seed, cnt) => {
        const T = new Tiles(null, mul(BR, 0.9));
        const L = [[0.86, -0.72], [0.86, -0.12], [0.93, -0.06], [0.93, 0], [0.87, 0.02], [0.97, 0.22], [1.02, 0.42], [1.03, 0.6], [0.99, 0.8], [0.9, 1.02], [0.76, 1.24], [0.57, 1.45], [0.37, 1.63], [0.2, 1.77], [0.09, 1.88], [0.03, 1.96]].filter((q, i) => k || i > 1).map((q) => [q[0] * r, y + q[1] * r]);
        round(T, L, lite ? 16 : k ? 48 : 20, (i, j, h) => mul(MB, 0.92 + 0.08 * hashI(i, j, seed) - (k && i === 1 && j % 3 ? 0.2 : 0)), r * 0.085, { x, z });
        Y.cut(T, cnt, { seed, warp: 0.9, wf: 0.4, rough: 0.16, brk: BR, name: 'dome' });
        const m = new Mesh('gold'),
          t = y + 1.92 * r,
          g = r * 0.09;
        m.lathe(x, z, [[g * 1.7, t], [g * 0.6, t + g * 1.2], [g * 1.3, t + g * 3], [g * 0.4, t + g * 4.6], [g * 0.8, t + g * 5.8], [g * 0.2, t + g * 7], [0.02, t + g * 11]], lite ? 5 : 10, GO);
        Y.out(m, 'finial');
      };
      bulb(0, 0, 10.8, 33.4, 1, 11, 190);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const kiosk = (x, z, y, r, h, seed) => {
            for (let i = 0; i < 8; i++) {
              const t = ((i + 0.5) / 8) * TAU,
                m = new Mesh('stone');
              m.lathe(x + r * Math.cos(t), z + r * Math.sin(t), [[r * 0.13, y], [r * 0.08, y + h * 0.1], [r * 0.08, y + h * 0.86], [r * 0.15, y + h]], lite ? 4 : 7, MB);
              Y.out(m, 'post');
            }
            const p = new Mesh('stone');
            p.lathe(x, z, [[r * 1.02, y + h], [r * 1.42, y + h - r * 0.08], [r * 1.42, y + h], [r * 0.95, y + h + r * 0.24]], lite ? 8 : 16, MB);
            Y.out(p, 'eave');
            bulb(x, z, r * 0.95, y + h + r * 0.24, 0, seed, 12);
          };
          kiosk(a * 16.6, b * 16.6, 25.5, 3.6, 5, 31 + a + b * 3);
          /* minaret: leans outwards by a hair, three balconies */
          const x = a * 43.6,
            z = b * 43.6,
            T = new Tiles(null, mul(BR, 0.9)),
            r = (y) => mix(3, 1.85, (y - P0) / 34),
            L = [[3.5, P0], [3.5, P0 + 0.9]];
          let y = P0 + 0.9;
          for (const [t, f] of [[16.8, 1], [27.6, 1], [37.4, 1]]) {
            const k = lite ? 1 : 5;
            for (let i = 0; i <= k; i++) L.push([r(mix(y, t, i / k)), mix(y, t, i / k) + (i ? 0 : 0.01)]);
            L.push([r(t) + 1.05 * f, t + 0.7], [r(t) + 1.05, t + 1.5], [r(t) + 0.8, t + 1.51], [r(t) + 0.8, t + 0.8], [r(t), t + 0.81]);
            y = t + 0.81;
          }
          round(T, L, lite ? 10 : 20, (i, j) => mul(MB, 0.9 + 0.1 * hashI(i, j, 7)), 0.55, { x, z });
          Y.cut(T, 46, { seed: 51 + a + b * 3, warp: 0.5, wf: 0.6, rough: 0.12, brk: BR, name: 'minaret', fix: (m, lo) => lo < P0 + 0.05 });
          kiosk(x, z, 38.2, 1.6, 2.8, 41 + a + b * 3);
        }
      return Y.end();
    };
    const L = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      L.push([12 * Math.cos(a), 27, 12 * Math.sin(a), 1, 0.9, 0.76, 3.4], [50 * Math.cos(a), 1.5, 50 * Math.sin(a), 0.9, 0.85, 1, 2.6]);
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [18.4, 29.2, 39]) L.push([a * 43.6, y, b * 43.6, 1, 0.84, 0.6, 1.8]);
    Lm.K.taj = { w: 95, d: 95, h: 67, base: 'ground', flood: true, people: [], emit: L, build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }

  /* ================= the temple above Athens, as it was when it was new ================= */
  {
    const MB = [0.79, 0.73, 0.61],
      BR = [0.66, 0.6, 0.48],
      BL = [0.05, 0.12, 0.33],
      RD = [0.46, 0.09, 0.05],
      NX = 8,
      NZ = 17,
      X = 14.2,
      Z = 33.4,
      Y0 = 1.65,
      HC = 10.4,
      YA = Y0 + HC;
    const make = (lite) => {
      const Y = yard(lite);
      /* three great steps */
      for (let s = 0; s < 3; s++) {
        const a = 16.9 - s * 0.7,
          b = 36.2 - s * 0.7,
          y = s * 0.55,
          nx = lite ? 2 : 6,
          nz = lite ? 4 : 12;
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            if (s < 2 && i && j && i < nx - 1 && j < nz - 1) continue;
            const m = new Mesh('stone', true);
            m.bx(mix(-a, a, (i + 0.5) / nx), y + 0.275, mix(-b, b, (j + 0.5) / nz), (2 * a) / nx, 0.55, (2 * b) / nz, mul(MB, 0.84 + 0.14 * hashI(i, j, s)));
            Y.out(m, 'step', true);
          }
      }
      const P = [];
      for (let i = 0; i < NX; i++) for (const e of [-1, 1]) P.push([mix(-X, X, i / (NX - 1)), e * Z]);
      for (let j = 1; j < NZ - 1; j++) for (const e of [-1, 1]) P.push([e * X, mix(-Z, Z, j / (NZ - 1))]);
      for (let i = 1; i < 7; i++) for (const e of [-1, 1]) P.push([mix(-X, X, i / 7) * 0.76, e * (Z - 4.6), 0.86]);
      const fl = lite ? 8 : 40;
      P.forEach(([x, z, q = 1], k) => {
        /* drums, fluted, a little fuller in the middle */
        const N = lite ? 1 : 5,
          r = (t) => q * (mix(0.95, 0.74, t) + 0.035 * Math.sin(t * Math.PI)),
          H = HC - 0.9;
        for (let d = 0; d < N; d++) {
          const m = new Mesh('stone'),
            t0 = d / N,
            t1 = (d + 1) / N,
            c = mul(MB, 0.9 + 0.13 * hashI(k, d, 4)),
            at = (j, t) => {
              const R = r(t) * (lite || j % 2 ? 1 : 0.93),
                a = (j / fl) * TAU;
              return [x + R * Math.cos(a), Y0 + t * H, z + R * Math.sin(a)];
            };
          for (let j = 0; j < fl; j++) m.quad(at(j, t0), at(j, t1), at(j + 1, t1), at(j + 1, t0), mul(c, j % 2 || lite ? 1 : 0.86));
          const A = [],
            B = [];
          for (let j = 0; j < fl; j++) A.push(at(j, t0)), B.push(at(fl - 1 - j, t1));
          m.poly(A, c, [0, -1, 0]).poly(B, c, [0, 1, 0]);
          Y.out(m, 'drum', false);
        }
        const m = new Mesh('stone');
        m.lathe(x, z, [[r(1), YA - 0.9], [r(1) + 0.38 * q, YA - 0.46], [r(1) + 0.4 * q, YA - 0.4]], lite ? 8 : 24, MB);
        m.bx(x, YA - 0.2, z, 2.05 * q, 0.4, 2.05 * q, MB);
        Y.out(m, 'capital');
      });
      /* beams, frieze and cornice, all the way round */
      const run = (a, b, ax, w, n, o, l) => {
        for (let i = 0; i < n; i++) {
          const c = mix(a, b, (i + 0.5) / n),
            d = (b - a) / n,
            bx = (m, y, h, t, col, dd = d) => (ax ? m.bx(w, y + h / 2, c, t, h, dd, col) : m.bx(c, y + h / 2, w, dd, h, t, col)),
            A = new Mesh('stone');
          bx(A, YA, 1.35, 1.9, mul(MB, 0.92 + 0.1 * hashI(i, l, 6)));
          Y.out(A, 'beam');
          const f = new Mesh('stone');
          bx(f, YA + 1.35, 1.35, 1.75, mul(MB, 0.9));
          if (!lite) {
            const e = Math.sign(w);
            for (const g of [-0.25, 0.25]) {
              const cc = c + g * d,
                q = (k, t, col, y, h) => (ax ? f.bx(w + e * k, y, cc + t, 0.14, h, 0.2, col) : f.bx(cc + t, y, w + e * k, 0.2, h, 0.14, col));
              for (const t of [-0.28, 0, 0.28]) q(0.94, t, BL, YA + 2, 1.2);
              /* between them: figures in relief on red */
              const p = cc + d * 0.25;
              ax ? f.bx(w + e * 0.89, YA + 2, p, 0.03, 1.15, d * 0.27, RD) : f.bx(p, YA + 2, w + e * 0.89, d * 0.27, 1.15, 0.03, RD);
              for (const t of [-0.3, 0.2]) {
                const h = 0.8 + 0.25 * hashI(i, t * 10, l);
                ax ? f.bx(w + e * 0.97, YA + 1.45 + h / 2, p + t, 0.16, h, 0.26, MB) : f.bx(p + t, YA + 1.45 + h / 2, w + e * 0.97, 0.26, h, 0.16, MB);
              }
            }
          }
          Y.out(f, 'frieze');
          const k = new Mesh('stone'),
            e = Math.sign(w) * 0.45;
          ax ? k.bx(w + e, YA + 2.95, c, 2.7, 0.5, d, MB) : k.bx(c, YA + 2.95, w + e, d, 0.5, 2.7, MB);
          Y.out(k, 'cornice');
        }
      };
      for (const e of [-1, 1]) {
        run(-X - 0.95, X + 0.95, 0, e * Z, NX - 1, 0, 1 + e);
        run(-Z + 0.95, Z - 0.95, 1, e * X, NZ - 1, 0, 5 + e);
      }
      const y1 = YA + 3.2,
        RI = 4.1,
        EX = X + 1.9;
      /* the gables with their figures */
      for (const e of [-1, 1]) {
        const n = lite ? 4 : 12;
        for (let i = 0; i < n; i++) {
          const a = mix(-EX, EX, i / n),
            b = mix(-EX, EX, (i + 1) / n),
            h = (x) => RI * (1 - Math.abs(x) / EX),
            m = new Mesh('stone'),
            z0 = e * (Z - 0.4),
            z1 = e * (Z + 0.5),
            Q = (z) => [[a, y1, z], [b, y1, z], [b, y1 + h(b), z], [a, y1 + h(a), z]],
            A = Q(z1),
            B = Q(z0);
          m.poly(e > 0 ? A : A.slice().reverse(), mul(BL, 1.1)).poly(e > 0 ? B.slice().reverse() : B, MB);
          for (let k = 0; k < 4; k++) {
            const q = (k + 1) % 4,
              F = [A[k], B[k], B[q], A[q]];
            m.poly(e > 0 ? F : F.reverse(), MB);
          }
          if (!lite && Math.min(h(a), h(b)) > 0.5) {
            const c = (a + b) / 2,
              H = Math.min(h(a), h(b)) * 0.86;
            m.lathe(c, e * (Z + 0.95), [[0.42, y1], [0.34, y1 + H * 0.3], [0.44, y1 + H * 0.62], [0.2, y1 + H * 0.76], [0.24, y1 + H * 0.88], [0.05, y1 + H]], 8, MB);
          }
          Y.out(m, 'gable');
        }
      }
      /* roof of marble tiles */
      {
        const T = new Tiles(null, [0.34, 0.2, 0.11]),
          nz = lite ? 8 : 52,
          nr = lite ? 2 : 9,
          zz = Z + 1.7;
        for (const e of [-1, 1])
          for (let j = 0; j < nz; j++)
            for (let i = 0; i < nr; i++) {
              const u = (k) => mix(EX + 0.3, 0, k / nr),
                y = (k) => y1 + 0.15 + (RI + 0.25) * (k / nr),
                z0 = mix(-zz, zz, j / nz),
                z1 = mix(-zz, zz, (j + 1) / nz),
                P = [[e * u(i), y(i) + (lite ? 0 : 0.12), z0], [e * u(i), y(i) + (lite ? 0 : 0.12), z1], [e * u(i + 1), y(i + 1), z1], [e * u(i + 1), y(i + 1), z0]];
              if (e > 0) P.reverse();
              T.add(P, mul(MB, (j % 2 ? 1.02 : 0.86) * (0.94 + 0.1 * hashI(i, j, e + 3))), { w: P.map((p) => [p[0], p[1] - 0.5, p[2]]) });
            }
        Y.cut(T, 150, { seed: 14, warp: 0.8, wf: 0.4, rough: 0.1, cut: 0.5, brk: BR, name: 'roof', kind: 'tile', fix: false });
      }
      /* the house of the goddess inside, and the goddess */
      {
        const T = new Tiles(null, mul(BR, 0.9)),
          a = 9.6,
          b = 23;
        for (let s = 0; s < 4; s++) {
          const c = [1, 0, -1, 0][s],
            e = [0, 1, 0, -1][s],
            D = s % 2 ? b : a,
            W = s % 2 ? a : b,
            F = (u, v, d) => [c * (D + d) + e * u, v, e * (D + d) - c * u],
            col = (u, v) => mul(MB, 0.86 + 0.08 * vn3(u, v, s, 3));
          if (s % 2) {
            bay(T, F, -W, W, -2.5, 2.5, Y0, Y0 + 9, 0.1, YA, col, 1.2, 2);
          } else grid(T, F, -W, W, lite ? 2 : 16, Y0, YA, lite ? 1 : 5, col, 1.2);
        }
        Y.cut(T, 90, { seed: 15, warp: 0.8, wf: 0.4, rough: 0.15, brk: BR, name: 'cella', fix: (m, lo) => lo < Y0 + 0.05 });
        if (!lite) {
          const m = new Mesh('gold', true);
          m.bx(0, Y0 + 0.6, -9, 6, 1.2, 4, MB);
          m.lathe(0, -9, [[1.5, Y0 + 1.2], [1.25, Y0 + 4], [1.05, Y0 + 5.6], [1.3, Y0 + 7.2], [0.5, Y0 + 8], [0.62, Y0 + 8.7], [0.55, Y0 + 9.3], [0.1, Y0 + 9.9]], 16, [0.78, 0.55, 0.2]);
          m.bar([1.9, Y0 + 1.2, -9.8], [1.9, Y0 + 10, -9.8], 0.14, 0.14, [0.78, 0.55, 0.2]);
          Y.out(m, 'statue', true);
          for (let j = 0; j < 16; j++) {
            const q = new Mesh('wood');
            q.bx(0, YA + 1, mix(-Z + 2, Z - 2, j / 15), 2 * X - 1.9, 0.9, 0.7, [0.3, 0.18, 0.1]);
            q.bar([0, YA + 1.4, mix(-Z + 2, Z - 2, j / 15)], [0, y1 + RI - 0.3, mix(-Z + 2, Z - 2, j / 15)], 0.6, 0.6, [0.3, 0.18, 0.1]);
            Y.out(q, 'truss');
          }
        }
      }
      return Y.end();
    };
    const L = [];
    for (let i = 0; i < 17; i++) for (const e of [-1, 1]) L.push([e * 12.2, 2.4, mix(-33, 33, i / 16), 1, 0.72, 0.4, 2.4]);
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) L.push([mix(-13, 13, i / 7), 2.4, e * 31, 1, 0.72, 0.4, 2.4]);
    Lm.K.parthenon = { w: 34, d: 73, h: 19.6, base: 'ground', flood: true, people: [], emit: L, build: () => ({ pieces: make(false), far: make(true), trees: [] }) };
  }
}
