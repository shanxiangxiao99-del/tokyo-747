/* What moves besides the traffic: boats with real wakes, helicopters, other airliners on the parallel runway.
   Wakes, jet wash and splash rings are drawn into a map of the water round the camera that the sea shader reads. */
const Lv = { B: [], H: [], P: [], N: 0 };
{
  const PI = Math.PI,
    q2 = G.level > 1,
    rn = () => Math.random() - 0.5,
    W = '#e9ebe8',
    DK = '#1b2328',
    RD = '#8e231c';
  /* ---------- a small modeller: flat boxes, smooth lofts, tubes, with a colour per vertex ---------- */
  const mk = (f) => {
    const P = [],
      N = [],
      C = [],
      a = V3(),
      b = V3(),
      c = V3(),
      n = V3();
    const m = {
      tri: (p, q, r, col) => {
        a.set(...p);
        b.set(...q);
        c.set(...r);
        n.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
        for (const v of [p, q, r]) {
          P.push(...v);
          N.push(n.x, n.y, n.z);
          C.push(col.r, col.g, col.b);
        }
      },
      quad: (p, q, r, s, col) => {
        m.tri(p, q, r, col);
        m.tri(p, r, s, col);
      },
      box: (x, y, z, l, h, w, col, tp = 1, rk = 0) => {
        col = COL(col);
        const v = [];
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            for (const k of [-1, 1]) {
              const t = j > 0 ? tp : 1;
              v.push([x + ((i * l) / 2) * t + (j > 0 ? rk : 0), y + (j * h) / 2, z + ((k * w) / 2) * t]);
            }
        for (const f of [
          [0, 1, 3, 2],
          [4, 6, 7, 5],
          [0, 4, 5, 1],
          [2, 3, 7, 6],
          [0, 2, 6, 4],
          [1, 5, 7, 3],
        ])
          m.quad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], col);
      },
      grid: (f, U, V, col) => {
        const p = [];
        for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) p.push(V3(...f(i / U, j / V)));
        const at = (i, j) => p[clamp(i, 0, U) * (V + 1) + clamp(j, 0, V)],
          nm = (i, j) => {
            a.copy(at(i + 1, j)).sub(at(i - 1, j));
            b.copy(at(i, j + 1)).sub(at(i, j - 1));
            n.copy(a).cross(b);
            if (n.lengthSq() < 1e-12) {
              a.copy(at(i + 1, j)).sub(at(i - 1, j));
              b.copy(at(i === 0 ? 1 : i === U ? U - 1 : i, j + 1)).sub(at(i === 0 ? 1 : i === U ? U - 1 : i, j - 1));
              n.copy(a).cross(b);
            }
            n.normalize();
            return [n.x, n.y, n.z];
          };
        const cf = typeof col === 'function',
          k0 = cf ? 0 : COL(col);
        for (let i = 0; i < U; i++)
          for (let j = 0; j < V; j++)
            for (const [u, v] of [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 0],
              [1, 1],
              [0, 1],
            ]) {
              const e = at(i + u, j + v);
              P.push(e.x, e.y, e.z);
              N.push(...nm(i + u, j + v));
              const k = cf ? col((i + 0.5) / U, (j + 0.5) / V) : k0;
              C.push(k.r, k.g, k.b);
            }
      },
      tube: (p, q, r0, r1, col, k = 8) => {
        const A = V3(...p),
          B = V3(...q),
          d = B.clone().sub(A).normalize(),
          s = V3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0)
            .cross(d)
            .normalize(),
          t = d.clone().cross(s);
        m.grid(
          (u, v) => {
            const g = v * TAU,
              r = mix(r0, r1, u);
            return [
              A.x + (B.x - A.x) * u + (s.x * Math.cos(g) + t.x * Math.sin(g)) * r,
              A.y + (B.y - A.y) * u + (s.y * Math.cos(g) + t.y * Math.sin(g)) * r,
              A.z + (B.z - A.z) * u + (s.z * Math.cos(g) + t.z * Math.sin(g)) * r,
            ];
          },
          1,
          k,
          col,
        );
        if (r0 > 0.15) m.fan(A, s, t, r0, k, col, -1);
        if (r1 > 0.15) m.fan(B, s, t, r1, k, col, 1);
      },
      fan: (o, s, t, r, k, col, sg) => {
        const c0 = COL(col);
        for (let i = 0; i < k; i++) {
          const g = (i / k) * TAU,
            h = ((i + 1) / k) * TAU,
            p = (g) => [
              o.x + (s.x * Math.cos(g) + t.x * Math.sin(g)) * r,
              o.y + (s.y * Math.cos(g) + t.y * Math.sin(g)) * r,
              o.z + (s.z * Math.cos(g) + t.z * Math.sin(g)) * r,
            ];
          sg > 0 ? m.tri([o.x, o.y, o.z], p(g), p(h), c0) : m.tri([o.x, o.y, o.z], p(h), p(g), c0);
        }
      },
    };
    f(m);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    return g;
  };
  /* hull: x forward, waterline at y=0 */
  const hull = (
    m,
    L,
    B,
    H,
    {
      side = W,
      deck = '#8b8478',
      low = '#6d2620',
      bow = 0.36,
      st = 0.88,
      sh = 0.45,
      bul = 0.55,
      D = 1.6,
      rake = 0.05,
      line = 0,
    } = {},
  ) => {
    const n = 18,
      w = (t) =>
        (B / 2) *
        mix(st, 1, ss(0, 0.3, t)) *
        Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - 1 + bow) / bow), 2.1)), 0.75),
      top = (t) => H * (1 + sh * Math.pow(Math.max(0, (t - 0.4) / 0.6), 2)),
      X = (t, h) => -L / 2 + t * L * (1 - rake * (1 - h));
    for (const s of [-1, 1]) {
      const g = (y0, y1, k0, k1, col) =>
        m.grid(
          (u, v) => {
            const y = mix(y0 <= 0 ? y0 : top(u) * y0, y1 > 0 ? top(u) * y1 : y1, v),
              k = mix(k0, k1, v);
            return s > 0 ? [X(u, Math.max(0, y / H)), y, w(u) * k] : [X(u, Math.max(0, y / H)), y, -w(u) * k];
          },
          n,
          2,
          col,
        );
      g(-D, 0, 0.5, 0.86, low);
      g(0, 0.72, 0.86, 0.97, side);
      g(0.72, 1, 0.97, 1, line ? line : side);
      m.grid((u, v) => [X(u, 1), top(u) + bul * (1 - v) * 0.999, s * w(u) * (1 - v * 0.04)], n, 1, side);
      m.grid((u, v) => [X(u, 1), top(u) + bul * v, s * w(u)], n, 1, side);
    }
    m.grid((u, v) => [X(u, 1), top(u) - 0.02, w(u) * (v * 2 - 1) * 0.985], n, 1, deck);
    const b = w(0);
    m.quad([-L / 2, -D, -b * 0.5], [-L / 2, -D, b * 0.5], [-L / 2, H + bul, b], [-L / 2, H + bul, -b], COL(side));
    return { top, w };
  };
  const win = (m, x, y, z, l, h, w, col = DK) => m.box(x, y, z, l, h, w, col);
  /* k: name, n: how many, L length, v speed m/s, h height that an aircraft would hit, r turning rate */
  const T = [
    {
      k: 'speed',
      n: 6,
      L: 9.5,
      B: 2.9,
      v: 17,
      h: 2.4,
      r: 0.3,
      g: (m) => {
        hull(m, 9.5, 2.9, 0.95, {
          side: '#f2f3f0',
          deck: '#c9b48e',
          low: '#1d3f66',
          bow: 0.55,
          sh: 0.35,
          bul: 0.18,
          D: 0.5,
          line: '#24507e',
        });
        m.box(0.5, 1.35, 0, 2.6, 0.7, 2, W, 0.8, -0.2);
        win(m, 1.1, 1.62, 0, 1.5, 0.5, 1.75);
        m.box(-1.6, 1.15, 0, 1.6, 0.45, 1.9, '#d9d4c8');
        m.box(-1.9, 1.6, 0, 0.3, 0.7, 1.9, '#d9d4c8');
        m.box(-4.7, 0.75, 0, 0.7, 1.3, 0.6, '#2a2d30');
        m.tube([-1, 1.2, -1.2], [-1.3, 2.5, -1.1], 0.05, 0.05, '#c9ccce', 5);
        m.tube([-1, 1.2, 1.2], [-1.3, 2.5, 1.1], 0.05, 0.05, '#c9ccce', 5);
        m.box(-1.3, 2.55, 0, 1.6, 0.08, 2.4, '#24507e');
      },
    },
    {
      k: 'ferry',
      n: 4,
      L: 34,
      B: 8.2,
      v: 9,
      h: 9,
      r: 0.1,
      g: (m) => {
        hull(m, 34, 8.2, 1.9, {
          side: '#f0f1ee',
          deck: '#5f6f66',
          low: '#1a4f7a',
          bow: 0.3,
          sh: 0.25,
          line: '#1f6aa8',
        });
        m.box(-1.5, 3.35, 0, 25, 2.7, 7, '#f0f1ee', 0.985);
        win(m, -1.4, 3.7, 0, 24, 1.35, 7.1);
        for (let i = 0; i < 12; i++) m.box(-12.8 + i * 2.05, 3.7, 0, 0.22, 1.4, 7.16, '#f0f1ee');
        m.box(-1.8, 4.85, 0, 25.4, 0.2, 7.4, '#dfe2df');
        for (let i = 0; i < 8; i++)
          for (const z of [-2.1, 0, 2.1]) m.box(-11 + i * 1.7, 5.3, z, 0.5, 0.75, 1.6, '#2e7ab0');
        for (const z of [-3.5, 3.5]) {
          m.box(-6, 5.95, z, 17, 0.06, 0.06, W);
          m.box(-6, 5.5, z, 17, 0.05, 0.05, W);
          for (let i = 0; i < 9; i++) m.box(-14.4 + i * 2.1, 5.45, z, 0.07, 1, 0.07, W);
        }
        m.box(6.6, 6, 0, 4, 2.2, 5, '#f0f1ee', 0.9, -0.2);
        win(m, 7, 6.35, 0, 3.6, 0.9, 4.8);
        m.tube([5.4, 7, 0], [5, 10.4, 0], 0.09, 0.05, W, 5);
        m.box(5.2, 8.8, 0, 0.25, 0.16, 1.7, W);
      },
    },
    {
      k: 'tug',
      n: 4,
      L: 27,
      B: 9,
      v: 5.5,
      h: 9,
      r: 0.14,
      g: (m) => {
        hull(m, 27, 9, 1.9, { side: '#1c2024', deck: '#6b3a2a', low: RD, bow: 0.42, sh: 0.8, bul: 0.8, st: 0.94 });
        for (let i = 0; i < 9; i++)
          for (const s of [-1, 1])
            m.box(-11 + i * 2.4, 1.5, s * (i > 6 ? 4.5 - (i - 6) * 0.75 : 4.55), 1.1, 1.2, 0.6, '#101214');
        m.box(2.4, 4, 0, 10, 3, 6.2, W, 0.96);
        win(m, 2.4, 4.3, 0, 9.7, 0.7, 6.3);
        m.box(4, 6.8, 0, 5.4, 2.7, 4.8, W, 0.84);
        win(m, 4.05, 7.05, 0, 5, 1.05, 4.75);
        m.box(4, 8.35, 0, 5, 0.25, 4.6, '#d8481f');
        for (const s of [-1, 1]) {
          m.tube([-3, 2, s * 2], [-3.3, 8.2, s * 2], 0.62, 0.5, '#d8481f', 10);
          m.tube([-3.3, 8.2, s * 2], [-3.3, 8.8, s * 2], 0.54, 0.54, '#15181a', 10);
        }
        m.box(-7, 2.7, 0, 2.4, 1.5, 2.6, '#3c4246');
        m.tube([4, 8.4, 0], [3.7, 13.4, 0], 0.14, 0.06, W, 6);
        m.box(3.8, 11.2, 0, 0.2, 0.2, 2.6, W);
        m.tube([11.6, 4, -3], [11.6, 4, 3], 0.7, 0.7, '#101214', 9);
      },
    },
    {
      k: 'yakata',
      n: 6,
      L: 23,
      B: 4.8,
      v: 3.4,
      h: 5,
      r: 0.09,
      g: (m) => {
        hull(m, 23, 4.8, 1.05, {
          side: '#7a4a2a',
          deck: '#b48a58',
          low: '#2a1c14',
          bow: 0.4,
          sh: 0.7,
          bul: 0.3,
          D: 0.7,
        });
        m.box(-1.5, 2.1, 0, 15.5, 1.8, 4, '#caa87a');
        win(m, -1.5, 2.25, 0, 15, 1, 4.08, '#f0dca8');
        for (let i = 0; i < 10; i++) m.box(-8.7 + i * 1.6, 2.2, 0, 0.16, 1.5, 4.12, '#5a3520');
        m.quad([-10, 3.05, -2.6], [7, 3.05, -2.6], [6.6, 3.8, 0], [-9.6, 3.8, 0], COL('#4a5058'));
        m.quad([7, 3.05, 2.6], [-10, 3.05, 2.6], [-9.6, 3.8, 0], [6.6, 3.8, 0], COL('#4a5058'));
        m.tri([7, 3.05, -2.6], [7, 3.05, 2.6], [6.6, 3.8, 0], COL('#5a3520'));
        m.tri([-10, 3.05, 2.6], [-10, 3.05, -2.6], [-9.6, 3.8, 0], COL('#5a3520'));
        for (let i = 0; i < 11; i++)
          for (const s of [-1, 1])
            m.tube([-9 + i * 1.6, 2.45, s * 2.62], [-9 + i * 1.6, 2.95, s * 2.62], 0.22, 0.22, '#d8281c', 7);
      },
    },
    {
      k: 'yacht',
      n: 5,
      L: 12,
      B: 3.6,
      v: 3.8,
      h: 15,
      r: 0.12,
      g: (m) => {
        hull(m, 12, 3.6, 1, {
          side: '#f4f4f1',
          deck: '#b99768',
          low: '#16324c',
          bow: 0.6,
          st: 0.7,
          sh: 0.25,
          bul: 0.12,
          D: 0.8,
        });
        m.box(0.4, 1.35, 0, 4.2, 0.6, 2, '#f4f4f1', 0.86);
        win(m, 0.4, 1.4, 0, 3.6, 0.28, 2.02);
        m.tube([0.8, 1, 0], [0.8, 16, 0], 0.1, 0.06, '#d7dadb', 6);
        m.tube([0.8, 2.2, 0], [-4.6, 2.3, 0], 0.08, 0.08, '#d7dadb', 6);
        const s = (a, b, c, bl) =>
          m.grid(
            (u, v) => {
              const x = mix(mix(a[0], b[0], u), c[0], v),
                y = mix(mix(a[1], b[1], u), c[1], v);
              return [x, y, bl * Math.sin(u * PI) * (1 - v)];
            },
            6,
            8,
            (u, v) => COL(v > 0.5 && v < 0.56 ? '#c9cbc6' : '#f3f2ec'),
          );
        s([0.7, 2.5, 0], [-4.5, 2.6, 0], [0.75, 15.6, 0], 1);
        s([5.7, 1.6, 0], [0.2, 1.9, 0], [0.85, 13.2, 0], 1.1);
      },
    },
    {
      k: 'fish',
      n: 5,
      L: 15,
      B: 3.9,
      v: 6.5,
      h: 6,
      r: 0.16,
      g: (m) => {
        hull(m, 15, 3.9, 1.25, {
          side: '#e9ece9',
          deck: '#6f9aa0',
          low: '#1f5f8a',
          bow: 0.5,
          sh: 1,
          bul: 0.5,
          D: 1,
          line: '#2a78a8',
        });
        m.box(-2.2, 2.6, 0, 3.6, 2.4, 2.5, W, 0.9);
        win(m, -2, 3, 0, 3.3, 0.8, 2.5);
        m.box(-2.2, 3.95, 0, 4.2, 0.14, 3, '#2a78a8');
        m.tube([1.5, 1.3, 0], [1.5, 6.4, 0], 0.08, 0.05, '#c9ccce', 5);
        m.tube([1.5, 5.8, 0], [-2.2, 4, 0], 0.03, 0.03, '#666', 4);
        for (let i = 0; i < 5; i++)
          m.tube([1.9 + i * 0.75, 2.7, -1.4], [1.9 + i * 0.75, 2.7, 1.4], 0.13, 0.13, '#f6f1d8', 6);
        m.box(-5.6, 1.7, 0, 1.4, 0.8, 2, '#c4532f');
        m.box(3.4, 1.65, 0, 1.8, 0.7, 1.8, '#d9b32a');
      },
    },
    {
      k: 'coaster',
      n: 4,
      L: 82,
      B: 13,
      v: 6.2,
      h: 15,
      r: 0.035,
      big: 1,
      g: (m) => {
        hull(m, 82, 13, 4.6, { side: '#234a63', deck: '#7a4a38', low: RD, bow: 0.2, sh: 0.42, bul: 0.9, D: 3 });
        for (let i = 0; i < 3; i++) {
          m.box(-14 + i * 17.5, 5.6, 0, 15.4, 1.6, 9.2, '#8f4f38');
          m.box(-14 + i * 17.5, 6.55, 0, 15.8, 0.35, 9.5, '#a85e42');
        }
        const s = -32;
        for (let d = 0; d < 3; d++) {
          m.box(s, 6 + d * 2.7, 0, 10 - d * 0.8, 2.6, 11 - d * 0.5, W);
          win(m, s + 0.2, 6.4 + d * 2.7, 0, 9.9 - d * 0.8, 0.75, 11.05 - d * 0.5);
        }
        m.box(s + 0.6, 14.1, 0, 6.5, 2.5, 12.6, W, 0.95);
        win(m, s + 0.8, 14.5, 0, 6.4, 1.1, 12.3);
        m.box(s - 3.4, 14.6, 0, 2.4, 5, 3.4, '#c4532f');
        m.box(s - 3.4, 17.3, 0, 2.5, 0.6, 3.5, '#15181a');
        m.tube([s + 1, 15.4, 0], [s + 1, 22, 0], 0.22, 0.12, W, 6);
        m.box(s + 1, 19.4, 0, 0.3, 0.25, 4, W);
        m.tube([34, 5.6, 0], [34, 15, 0], 0.24, 0.14, W, 6);
        for (let i = 0; i < 12; i++) for (const e of [-1, 1]) m.box(-22 + i * 4.4, 5.9, e * 6.1, 0.12, 1.1, 0.12, W);
        for (const e of [-1, 1]) {
          m.box(-6, 6.4, e * 6.1, 52, 0.08, 0.08, W);
          m.box(s - 1, 10.4, e * 6, 6, 1.7, 1.8, '#e8762a');
        }
      },
    },
    {
      k: 'barge',
      n: 3,
      L: 62,
      B: 15,
      v: 3.6,
      h: 9,
      r: 0.03,
      big: 1,
      g: (m) => {
        m.box(7, 0.9, 0, 46, 3.4, 14.6, '#4a3a32');
        m.box(7, 2.75, 0, 46.4, 0.5, 15, '#6a5a4e');
        m.grid(
          (u, v) => {
            const x = u * 2 - 1,
              z = v * 2 - 1,
              h =
                Math.max(0, 1 - Math.pow(Math.abs(x), 3)) *
                Math.max(0, 1 - z * z) *
                (3.4 + Math.sin(u * 9) * 0.7 + Math.sin(u * 23 + v * 9) * 0.25);
            return [7 - x * 21, 2.9 + h, z * 6.7];
          },
          26,
          10,
          (u, v) => COL(['#a08a68', '#ab9472', '#947e5e'][((u * 53 + v * 29) | 0) % 3]),
        );
        m.box(-24, 1.4, 0, 15, 2.8, 7, '#1c2024', 1.02);
        m.box(-24, 4.2, 0, 9, 2.8, 5.4, W, 0.95);
        win(m, -23.9, 4.5, 0, 8.8, 0.7, 5.45);
        m.box(-22.6, 6.9, 0, 4.4, 2.5, 4.2, W, 0.85);
        win(m, -22.5, 7.1, 0, 4.1, 1, 4.2);
        m.tube([-27, 3, -1.4], [-27, 8, -1.4], 0.5, 0.42, '#2e6a4a', 9);
        m.tube([-27, 3, 1.4], [-27, 8, 1.4], 0.5, 0.42, '#2e6a4a', 9);
        m.tube([-22.6, 8.1, 0], [-22.8, 12.6, 0], 0.12, 0.06, W, 5);
      },
    },
    {
      k: 'patrol',
      n: 2,
      L: 36,
      B: 7.4,
      v: 12,
      h: 12,
      r: 0.14,
      g: (m) => {
        hull(m, 36, 7.4, 2.6, {
          side: '#eef0ef',
          deck: '#5a6a70',
          low: '#1c4a80',
          bow: 0.42,
          sh: 0.5,
          bul: 0.7,
          D: 1.4,
        });
        for (const s of [-1, 1])
          for (const [x, w, c] of [
            [8.6, 1.7, '#123f86'],
            [6.6, 0.6, '#5aa0d8'],
          ])
            m.quad(
              [x, 0.5, s * 3.72],
              [x + w, 0.5, s * 3.72],
              [x + w - 1.5, 2.9, s * 3.83],
              [x - 1.5, 2.9, s * 3.83],
              COL(c),
            );
        m.box(-1, 4.6, 0, 15, 2.8, 5.8, '#eef0ef', 0.96);
        win(m, -1, 4.95, 0, 14.6, 0.7, 5.85);
        m.box(3, 7.2, 0, 7, 2.5, 5, '#eef0ef', 0.86);
        win(m, 3.2, 7.5, 0, 6.6, 1.05, 4.95);
        m.tube([1, 8, 0], [0, 14, 0], 0.4, 0.14, '#dfe2e1', 7);
        m.box(0.4, 11.6, 0, 1.7, 0.35, 2.8, '#c9cdce');
        m.box(12.4, 3.9, 0, 1.6, 1, 1.2, '#5b6468');
        m.tube([12.8, 4.1, 0], [15.4, 4.5, 0], 0.1, 0.08, '#3a4044', 6);
        m.box(-7, 6.6, 0, 2, 2.4, 2.6, '#123f86');
        m.box(-12.5, 3.6, 0, 5.5, 0.9, 2.2, '#e8762a');
      },
    },
  ];
  /* ---------- the map of the water ---------- */
  const MQ = 150,
    PN = 40,
    PR = 64,
    pA = new Float32Array(PN * PR * 2);
  let pT,
    pR = 0;
  let rt, wS, wC, wm, wg;
  const st = []; /* splash rings, foam patches, jet wash: x,z,r0,t,l,k,a */
  Lv.stamp = (x, z, r, l, k = 1, a = 1, dx = 0, dz = 0) => {
    if (st.length > 84) st.shift();
    st.push({ x, z, r, l, k, a, t: 0, dx, dz });
  };
  const wakeInit = () => {
    const S0 = q2 ? 1024 : 512;
    rt = new THREE.WebGLRenderTarget(S0, S0, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: !1,
    });
    wS = new THREE.Scene();
    wC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
    const g = (wg = new THREE.InstancedBufferGeometry()),
      p = [],
      I = [],
      n = 30;
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) p.push(i / n, 0, s);
    for (let i = 0; i < n; i++) {
      const o = i * 2;
      I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(I);
    for (const k of ['iA', 'iB'])
      g.setAttribute(
        k,
        new THREE.InstancedBufferAttribute(new Float32Array(MQ * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
    g.instanceCount = 0;
    /* where each boat has really been: one row a boat, newest place first */
    pT = new THREE.DataTexture(pA, PN, PR, THREE.RGFormat, THREE.FloatType);
    pT.needsUpdate = !0;
    /* iA: x,z,heading,length  iB: kind,amount,row of the path or age 0..1,seed */
    const m = G.mat(
      `attribute vec4 iA,iB;uniform vec4 uFq;uniform highp sampler2D tPt;varying vec2 vB,vF;flat varying vec4 vI,vJ;void main(){float L=iA.w,k=iB.x;vec2 f=vec2(cos(iA.z),sin(iA.z)),r=vec2(-f.y,f.x),q;vF=f;if(k<.5){float b=position.x*L*9.,h=L*.09+b*.24+2.5;vB=vec2(b,position.z*h);
 /* the wake lies along the way the boat has come, not behind its stern like a stick */
 float d=b-L*.47,ds=L*.25,of=fract(iB.z)*ds;int n=int(iB.z);vec2 c=iA.xy-f*d,t=f;
 if(d>0.){vec2 p0=texelFetch(tPt,ivec2(0,n),0).rg;if(d<of)c=mix(iA.xy,p0,d/max(of,.01));
  else{float u=min((d-of)/ds,37.);int i=int(u);float w=fract(u);vec2 a=texelFetch(tPt,ivec2(i,n),0).rg,e=texelFetch(tPt,ivec2(i+1,n),0).rg,g=texelFetch(tPt,ivec2(i+2,n),0).rg;c=mix(a,e,w);t=mix(a-e,e-g,w);}
  t=normalize(mix(f,t/max(length(t),1e-3),smoothstep(0.,L*.5,d))+1e-5);}
 r=vec2(-t.y,t.x);vF=t;q=c+r*(position.z*h);}else{float R=k<1.5?L:k<2.5?L:L;vB=vec2(position.x*2.-1.,position.z);q=iA.xy+f*vB.x*R*(k>2.5?3.2:1.)+r*vB.y*R;}vI=iA;vJ=iB;gl_Position=vec4((q-uFq.xy)*uFq.z*2.,0.,1.);}`,
      `varying vec2 vB,vF;flat varying vec4 vI,vJ;void main(){float L=vI.w,k=vJ.x,am=vJ.y;vec2 f=normalize(vF),r=vec2(-f.y,f.x);float fo=0.;vec2 s=vec2(0.);
    if(k<.5){float b=vB.x,v=vB.y,a=abs(v),ar=a-b*.19-L*.045,w=L*.02+.5+b*.022;float e=exp(-ar*ar/(w*w)),fd=exp(-b/(L*3.6))*(1.-smoothstep(.7,1.,b/(L*9.)));fo=e*fd*.9;float tr=L*.055+b*.014+.35;fo+=exp(-v*v/(tr*tr)*1.4)*smoothstep(L*.75,L*1.,b)*exp(-(b-L)/(L*3.2))*(1.-smoothstep(.75,1.,b/(L*9.)))*.95;fo+=exp(-ar*ar/(w*w*.3))*exp(-b/(L*.5))*.5;
     float wv=sin(ar*6.2832/(L*.1+2.2)+b*.02)*exp(-max(ar,0.)/(L*.2+2.))*step(a,b*.19+L*.2+4.)*exp(-b/(L*5.));s=r*sign(v)*(e*.3*exp(-b/(L*5.))+wv*.13)+f*wv*.05;fo*=am;s*=am;}
    else if(k<1.5){/* ring */float R=length(vB),g=vJ.z,e=(R-g*.82)/.1;fo=exp(-e*e)*(1.-g)*.8+exp(-R*R*7.)*(1.-g)*(1.-g)*1.2;s=(R>1e-3?(f*vB.x+r*vB.y)/R:vec2(0.))*cos(e*1.8)*exp(-e*e*.5)*(1.-g)*.45;fo*=am;s*=am;}
    else if(k<2.5){float R=length(vB);fo=(1.-smoothstep(.2,1.,R+.35*(vn(vB*3.+vJ.w*9.)-.5)))*am*(1.-vJ.z);}
    else{/* jet wash: beaten flat, white in the middle, ripples outward */float R=length(vB);float e=(1.-smoothstep(.1,1.,R))*am*(1.-vJ.z);fo=e*.75;s=(f*vB.x*.3+r*vB.y)*sin(R*17.-uT*9.)*e*.5;}
    gl_FragColor=vec4(fo,s,1.);}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide, u: { uFq: Lv.uFq, tPt: { value: pT } } },
    );
    m.blending = THREE.CustomBlending;
    m.blendSrc = m.blendDst = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    m.depthTest = !1;
    wm = new THREE.Mesh(g, m);
    wm.frustumCulled = !1;
    wS.add(wm);
    Lv.uFm.value = rt.texture;
  };
  Lv.uFq = { value: V4(0, 0, 0, 0) };
  Lv.uFm = { value: null };
  const wput = (x, z, a, L, k, am, g, sd) => {
    const n = wg.instanceCount;
    if (n >= MQ) return;
    const A = wg.attributes.iA.array,
      B = wg.attributes.iB.array,
      o = n * 4;
    A[o] = x;
    A[o + 1] = z;
    A[o + 2] = a;
    A[o + 3] = L;
    B[o] = k;
    B[o + 1] = am;
    B[o + 2] = g;
    B[o + 3] = sd;
    wg.instanceCount = n + 1;
  };
  /* the way a boat has come, a point every quarter of its length */
  const path = (b) => {
    const ds = T[b.k].L * 0.25;
    b.pt ??= new Float32Array(PN * 2);
    let d = b.pn === undefined ? 1e9 : Math.hypot(b.x - b.pt[b.pn * 2], b.z - b.pt[b.pn * 2 + 1]);
    if (d > ds * 5) {
      const c = Math.cos(b.a) * ds,
        s = Math.sin(b.a) * ds;
      for (let i = 0; i < PN; i++) {
        b.pt[(PN - 1 - i) * 2] = b.x - c * i;
        b.pt[(PN - 1 - i) * 2 + 1] = b.z - s * i;
      }
      b.pn = PN - 1;
      d = 0;
    }
    while (d >= ds) {
      const o = b.pn * 2,
        k = ds / d,
        x = mix(b.pt[o], b.x, k),
        z = mix(b.pt[o + 1], b.z, k);
      b.pn = (b.pn + 1) % PN;
      b.pt[b.pn * 2] = x;
      b.pt[b.pn * 2 + 1] = z;
      d -= ds;
    }
    b.pd = clamp(d / ds, 0, 0.99);
  };
  const row = (b) => {
    if (!b.pt || pR >= PR) return -1;
    const o = pR * PN * 2;
    for (let j = 0; j < PN; j++) {
      const i = ((b.pn - j + PN) % PN) * 2;
      pA[o + j * 2] = b.pt[i];
      pA[o + j * 2 + 1] = b.pt[i + 1];
    }
    return pR++ + b.pd;
  };
  /* once per picture, before the scene */
  Lv.water = (R) => {
    if (!rt) return;
    const c = G.cam,
      p = c.position,
      f = V3();
    c.getWorldDirection(f);
    const h = Math.hypot(f.x, f.z) || 1,
      sz = clamp(p.y * 9 + 700, 900, 5600),
      tx = (sz / rt.width) * 8,
      cx = Math.round((p.x + (f.x / h) * sz * 0.34) / tx) * tx,
      cz = Math.round((p.z + (f.z / h) * sz * 0.34) / tx) * tx;
    Lv.uFq.value.set(cx, cz, 1 / sz, 0);
    wg.instanceCount = 0;
    pR = 0;
    const R2 = sz * 0.75;
    for (const b of Lv.B) {
      if (b.sk > 1) continue;
      const L = T[b.k].L,
        am = clamp(b.v / T[b.k].v, 0, 1.2) * (b.k === 4 ? 0.3 : b.k === 7 ? 0.6 : 1);
      if (am > 0.04 && b.on !== 0 && Math.hypot(b.x - cx, b.z - cz) < R2 + L * 9) {
        path(b);
        const r = row(b);
        if (r >= 0) wput(b.x, b.z, b.a, L, 0, am, r, b.s);
      }
    }
    pT.needsUpdate = !0;
    for (const q of st)
      if (Math.hypot(q.x - cx, q.z - cz) < R2 + q.r)
        wput(q.x, q.z, Math.atan2(q.dz, q.dx), q.r, q.k, q.a, q.t / q.l, q.r * 0.37);
    for (const k of ['iA', 'iB']) wg.attributes[k].needsUpdate = !0;
    R.setRenderTarget(rt);
    R.setClearColor(0, 0);
    R.clear();
    if (wg.instanceCount) R.render(wS, wC);
    Lv.uFq.value.w = 1;
  };
  /* ---------- boats ---------- */
  const wetAt = (x, z) => City.cls(x, z) === 0;
  const clear = (x, z) => wetAt(x, z) && !City.hit(x, 2.5, z) && !City.hit(x, 9, z);
  const M = [];
  const m4 = new THREE.Matrix4(),
    qq = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    e0 = new THREE.Euler(0, 0, 0, 'YXZ'),
    v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    one = V3(1, 1, 1);
  const drop = (b, x, z, r0, r1) => {
    const t = T[b.k];
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * TAU,
        r = mix(r0, r1, Math.random()),
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      if (X < -3500 || X > 15000 || Z < -3500 || Z > 16000 || !clear(X, Z)) continue;
      const h = Math.random() * TAU,
        c = Math.cos(h),
        s = Math.sin(h);
      let ok = 1;
      for (let k = -1; k < 7 && ok; k++)
        for (const e of [-1, 1])
          if (!clear(X + c * k * t.L * 0.6 - s * e * t.B * 1.4, Z + s * k * t.L * 0.6 + c * e * t.B * 1.4)) ok = 0;
      if (!ok) continue;
      b.x = X;
      b.z = Z;
      b.a = b.ta = h;
      b.v = t.v * 0.8;
      b.w = 0;
      b.sk = 0;
      b.on = 1;
      b.p = Math.random();
      return 1;
    }
    b.on = 0;
    return 0;
  };
  const steer = (b) => {
    const t = T[b.k],
      d = t.L * 0.8 + t.v * 7,
      free = (a) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        let r = 0;
        for (let i = 1; i <= 5; i++) {
          const q = t.L * 0.5 + (d * i) / 5;
          for (const e of [0, -1, 1])
            if (!clear(b.x + c * q - s * e * (t.B * 0.9 + 3), b.z + s * q + c * e * (t.B * 0.9 + 3))) return r;
          r = i / 5;
        }
        return r;
      };
    let bs = -1,
      ba = b.a;
    for (const o of [0, 0.35, -0.35, 0.75, -0.75, 1.25, -1.25, 1.9, -1.9, 2.6, -2.6]) {
      const f = free(b.a + o),
        s = f * 2 - Math.abs(o) * 0.42 + (o * b.tn > 0 ? 0.05 : 0);
      if (s > bs) {
        bs = s;
        ba = b.a + o;
        b.fr = f;
      }
      if (!o && f >= 1) break;
    }
    for (const o of Lv.B) {
      if (o === b || !o.on) continue;
      const dx = o.x - b.x,
        dz = o.z - b.z,
        D = Math.hypot(dx, dz);
      if (D < (t.L + T[o.k].L) * 1.1 + t.v * 3) {
        const f = (dx * Math.cos(b.a) + dz * Math.sin(b.a)) / D;
        if (f > 0.5) ba = b.a + 0.6;
      }
    }
    if (b.fr > 0.95 && Math.random() < 0.06) {
      b.tn = rn();
      ba += b.tn * 1.2;
    }
    b.ta = ba;
  };
  const sinkFx = (b, v, k = 1) => {
    const t = T[b.k],
      p = V3(b.x, 1.5, b.z);
    for (let i = 0; i < (t.big ? 26 : 12) * k; i++)
      Fx.emit({
        p: V3(b.x + rn() * t.L * 0.6, 1, b.z + rn() * t.B),
        v: V3(v.x * 0.12 + rn() * 16, 6 + Math.random() * (12 + t.L * 0.2), v.z * 0.12 + rn() * 16),
        s: 1.2,
        gs: 7,
        type: 0,
        life: 1.8 + Math.random() * 1.4,
        a: 0.5,
        c: [0.85, 0.9, 0.93],
        drag: 0.6,
        buoy: -9,
      });
    const u = { x: v.x * 0.35, y: 6, z: v.z * 0.35 },
      r = Math.min(t.L * 0.3, 12);
    Sh.bits('bar', p, u, t.big ? 16 : 6, 12, { r });
    Sh.bits('floorp', p, u, t.big ? 14 : 5, 12, { r });
    Sh.bits('glass', p, u, 18, 10, { r });
    Sh.bits('cbit', p, u, t.big ? 30 : 16, 14, { r, c: COL(W) });
    Sh.bits('duct', p, u, t.big ? 8 : 2, 10, { r, s: 0.7 });
    Lv.stamp(b.x, b.z, t.L * 1.6 + 14, 3.6, 1, 1);
    Lv.stamp(b.x, b.z, t.L * 0.7 + 4, 26, 2, 0.8);
  };
  /* struck: small ones go to pieces, large ones heel over and go down */
  Lv.sink = (b, v, k = 1) => {
    if (b.sk) return;
    b.sk = 0.01;
    b.hv = clamp(Math.hypot(v.x, v.z) * 0.012, 0.2, 1);
    b.rs = Math.sign(-v.x * Math.sin(b.a) + v.z * Math.cos(b.a)) || 1;
    sinkFx(b, v, k);
    Snd.at('splash', V3(b.x, 1, b.z), G.cam.position, 1, 0.9);
    Snd.at('crunch', V3(b.x, 1, b.z), G.cam.position, 0.9, 1);
    if (T[b.k].big || Math.random() < 0.4) Bl.light?.(V3(b.x, 3, b.z), 4, T[b.k].L * 0.2, 14);
  };
  const stepB = (b, dt, far) => {
    const t = T[b.k];
    if (b.sk) {
      b.sk += dt;
      b.v *= 1 - dt * 0.9;
      b.x += Math.cos(b.a) * b.v * dt;
      b.z += Math.sin(b.a) * b.v * dt;
      if (b.sk > t.L * 0.12 + 7) b.on = 0;
      return;
    }
    if ((b.th -= dt) < 0) {
      b.th = 0.45 + Math.random() * 0.35;
      steer(b);
    }
    let d = b.ta - b.a;
    d -= Math.round(d / TAU) * TAU;
    const w = clamp(d * 0.6, -t.r, t.r);
    b.w += (w - b.w) * Math.min(1, dt * 1.5);
    b.v += (t.v * (b.fr > 0.55 ? 1 : 0.25 + b.fr) - b.v) * Math.min(1, dt * 0.35);
    b.a += b.w * dt * Math.min(1, (b.v / t.v) * 1.6);
    b.x += Math.cos(b.a) * b.v * dt;
    b.z += Math.sin(b.a) * b.v * dt;
    path(b);
  };
  const poseB = (b) => {
    const t = T[b.k],
      k = 1 / Math.sqrt(t.L),
      T0 = G.t + b.s * 50;
    let y = (Math.sin(T0 * 1.3) * 0.5 + Math.sin(T0 * 0.83 + 2) * 0.5) * 0.9 * k,
      ro = (Math.sin(T0 * 0.9) * 0.6 + Math.sin(T0 * 1.7 + 1) * 0.4) * 0.28 * k - b.w * (t.v > 9 ? 1.3 : 0.5),
      pi = Math.sin(T0 * 1.1 + 0.7) * 0.22 * k + (b.k === 0 ? (0.055 * b.v) / 17 : 0);
    if (b.k === 4) ro += 0.2 * Math.sin(b.a * 1 + 0.8);
    if (b.sk) {
      const s = ss(0, t.L * 0.1 + 5, b.sk);
      y -= s * (t.h * 0.6 + 2.5) + Math.max(0, b.sk - 6) * 0.5;
      ro += b.rs * (b.hv * 1.1 * ss(0, 1.4, b.sk) + s * 0.5);
      pi += s * 0.5 * (b.s > 0.5 ? 1 : -1);
    }
    e0.order = 'YZX';
    e0.set(ro, -b.a, pi);
    qq.setFromEuler(e0);
    m4.compose(v0.set(b.x, y, b.z), qq, one);
  };
  /* ---------- helicopters ---------- */
  const HL = [
    ['#e8e9e6', '#1f5fae', 'news'],
    ['#f2f2ee', '#c4261c', 'fire'],
    ['#23418a', '#e9ebe8', 'police'],
    ['#d8a81c', '#26292c', 'tour'],
    ['#e9ebe8', '#2c7a52', 'med'],
    ['#8c1f1a', '#e9ebe8', 'tour'],
  ];
  const helo = (c) =>
    mk((m) => {
      const [a, b] = c,
        A = COL(a),
        B2 = COL(b),
        GL = COL('#10181e');
      const prof = (u) => {
        const s = Math.pow(Math.sin(clamp(u, 0, 1) * PI), 0.62);
        return s;
      };
      /* cabin: nose forward along -z, like the aircraft */ m.grid(
        (u, v) => {
          const g = v * TAU,
            r = prof(u * 0.92 + 0.04),
            w = 1.05 * r,
            h = 1.12 * r * (u > 0.6 ? mix(1, 0.72, (u - 0.6) / 0.4) : 1);
          return [Math.sin(g) * w, 0.1 + Math.cos(g) * h + (u > 0.5 ? (u - 0.5) * 0.5 : 0), -2.7 + u * 5];
        },
        16,
        18,
        (u, v) => {
          const c0 = Math.cos(v * TAU),
            s0 = Math.abs(Math.sin(v * TAU));
          if (u < 0.34 && c0 > -0.45 && !(Math.abs(Math.abs(Math.sin(v * TAU)) - 0.02) < 0.05 && c0 > 0.5)) return GL;
          if (u > 0.38 && u < 0.68 && c0 > -0.05 && c0 < 0.72 && (u < 0.5 || u > 0.53)) return GL;
          return c0 < -0.25 ? B2 : A;
        },
      );
      m.grid(
        (u, v) => {
          const g = v * TAU,
            r = mix(0.46, 0.15, u);
          return [Math.sin(g) * r, 0.55 + Math.cos(g) * r + u * 0.25, 1.8 + u * 5.2];
        },
        8,
        10,
        (u, v) => (u > 0.3 && u < 0.46 ? B2 : A),
      );
      m.box(0, 1.35, 0.55, 0.95, 0.7, 2.1, b, 0.8);
      m.tube([0, 1.6, 0.1], [0, 2.15, 0.1], 0.09, 0.09, '#3a3f42', 6);
      m.box(0.24, 1.35, 1.75, 0.3, 0.3, 0.6, '#1b1d1f');
      m.box(-0.24, 1.35, 1.75, 0.3, 0.3, 0.6, '#1b1d1f');
      m.quad([0, 0.7, 6.3], [0, 0.9, 7.3], [0, 2.2, 7.9], [0, 2.2, 7.3], A);
      m.quad([0, 0.5, 6.4], [0, -0.35, 7.5], [0, -0.35, 7.8], [0, 0.7, 7.3], B2);
      m.box(0, 0.85, 5.3, 2.1, 0.06, 0.55, a);
      for (const s of [-1, 1]) m.box(s * 1.05, 0.85, 5.35, 0.05, 0.7, 0.7, b);
      for (const s of [-1, 1]) {
        m.tube([s * 1.05, -1.55, -1.9], [s * 1.05, -1.55, 1.7], 0.055, 0.055, '#2a2d30', 6);
        m.tube([s * 1.05, -1.55, -1.9], [s * 1.05, -1.25, -2.35], 0.055, 0.055, '#2a2d30', 5);
        for (const z of [-1.1, 0.9]) m.tube([s * 0.5, -0.75, z], [s * 1.05, -1.55, z], 0.045, 0.045, '#2a2d30', 5);
      }
      for (let i = 0; i < 3; i++) {
        const g = (i / 3) * TAU + 0.4;
        m.box(0.16, 0.95 + Math.cos(g) * 0.0, 7.35, 0.03, 1.75, 0.14, '#c9ccce');
      }
      if (c[2] === 'news') {
        m.tube([0, -0.9, -2.1], [0, -1.25, -2.1], 0.24, 0.24, '#15181a', 10);
      }
    });
  const blades = () =>
    mk((m) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          p = (r, w, y) => [c * r - s * w, y, s * r + c * w];
        for (const y of [0]) {
          m.quad(
            p(0.3, -0.16, y),
            p(5.4, -0.16, y + 0.12),
            p(5.4, 0.16, y + 0.09),
            p(0.3, 0.16, y - 0.05),
            COL('#1d2022'),
          );
          m.quad(
            p(4.9, -0.165, y + 0.115),
            p(5.42, -0.165, y + 0.13),
            p(5.42, 0.165, y + 0.1),
            p(4.9, 0.165, y + 0.085),
            COL('#d9b32a'),
          );
        }
      }
      m.box(0, 0.02, 0, 0.7, 0.16, 0.7, '#4a4f52');
    });
  let bl, dc, cone;
  const heliReset = () => {
    Lv.H.forEach((h, i) => {
      const a = (i / 6) * TAU + 1;
      h.x = Math.cos(a) * mix(1500, 4200, h.s);
      h.z = -900 + Math.sin(a) * mix(1500, 4200, h.s);
      h.y = 260 + i * 22;
      h.a = a + PI / 2;
      h.v = 44;
      h.w = 0;
      h.pi = h.ro = 0;
      h.on = 1;
      h.job = null;
      h.tt = 0;
      h.ty = h.y;
      h.fall = 0;
      h.g = 0;
    });
  };
  const stepH = (h, i, dt) => {
    if (!h.on) return;
    if (h.fall) {
      /* hit: it spins down on its own torque */ h.vy -= 9.8 * dt;
      h.g += dt * 5;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.z += h.vz * dt;
      h.a += h.sp * dt;
      h.ro += h.sp * 0.3 * dt;
      h.fall += dt;
      if (Math.random() < dt * 24)
        Fx.emit({
          p: V3(h.x, h.y + 1, h.z),
          v: V3(rn() * 4, 3, rn() * 4),
          s: 1.2,
          gs: 3.4,
          type: 0,
          life: 2.4,
          a: 0.5,
          c: [0.05, 0.047, 0.045],
          drag: 1,
        });
      if (h.y < City.top(h.x, h.z) + 1.5 || h.y < 1) {
        h.on = 0;
        const p = V3(h.x, Math.max(h.y, 1), h.z);
        if (City.cls(h.x, h.z) === 0 && h.y < 4) Lv.stamp(h.x, h.z, 24, 3, 1, 1);
        Bl.boom(p, 9, { v: V3(h.vx * 0.3, 0, h.vz * 0.3) });
        Sh.bits('bar', p, V3(h.vx * 0.3, 3, h.vz * 0.3), 10, 12, { r: 3 });
        Sh.bits('cbit', p, V3(h.vx * 0.3, 3, h.vz * 0.3), 24, 14, { r: 3 });
      }
      return;
    }
    /* where to: a slow round over the city, or a circle about the crash */
    let tx,
      tz,
      sp = 44,
      hv = h.job;
    if (hv) {
      const dx = h.x - hv.x,
        dz = h.z - hv.z,
        d = Math.hypot(dx, dz) || 1,
        R = hv.r,
        an = Math.atan2(dz, dx) + (d < R * 1.6 ? 0.5 : 0.12);
      tx = hv.x + Math.cos(an) * R;
      tz = hv.z + Math.sin(an) * R;
      sp = d > R * 2 ? 68 : 21;
      h.ty = Math.max(hv.y + 75 + i * 16, h.tp + 38);
    } else {
      h.tt -= dt;
      const d = Math.hypot(h.gx - h.x, h.gz - h.z);
      if (!(h.tt > 0) || d < 250) {
        const c = S.pos,
          a = Math.random() * TAU,
          r = mix(900, 3400, Math.random());
        h.gx = clamp(c.x + S.vel.x * 9 + Math.cos(a) * r, -7000, 9000);
        h.gz = clamp(c.z + S.vel.z * 9 + Math.sin(a) * r, -8000, 8500);
        h.tt = 70;
        h.hy = mix(70, 190, Math.random());
      }
      tx = h.gx;
      tz = h.gz;
      h.ty = h.tp + h.hy;
    }
    if ((h.th -= dt) < 0) {
      h.th = 0.5;
      let t = GY;
      for (let k = 0; k < 8; k++) {
        const q = k * sp * 1.1;
        for (const e of [-14, 0, 14])
          t = Math.max(
            t,
            City.top(h.x + Math.cos(h.a) * q - Math.sin(h.a) * e, h.z + Math.sin(h.a) * q + Math.cos(h.a) * e),
          );
      }
      h.tp = t;
    }
    let d = Math.atan2(tz - h.z, tx - h.x) - h.a;
    d -= Math.round(d / TAU) * TAU;
    const w = clamp(d * 0.7, -0.32, 0.32) * (h.v < 30 ? 1.5 : 1);
    h.w += (w - h.w) * Math.min(1, dt * 1.4);
    h.a += h.w * dt;
    const v1 = h.v;
    h.v += clamp(sp - h.v, -4 * dt, 4 * dt);
    h.y += clamp((h.ty - h.y) * 0.35, -7, h.ty - h.y > 40 ? 16 : 10) * dt;
    h.x += Math.cos(h.a) * h.v * dt;
    h.z += Math.sin(h.a) * h.v * dt;
    const pi = (-0.16 * h.v) / 60 - clamp((sp - h.v) * 0.02, -0.12, 0.12);
    h.pi += (pi - h.pi) * Math.min(1, dt * 1.2);
    h.ro += (Math.atan((h.w * h.v) / 9.8) - h.ro) * Math.min(1, dt * 2);
  };
  Lv.down = (h, v) => {
    if (h.fall || !h.on) return;
    h.fall = 0.01;
    h.vx = Math.cos(h.a) * h.v * 0.3 + v.x * 0.35;
    h.vz = Math.sin(h.a) * h.v * 0.3 + v.z * 0.35;
    h.vy = 4;
    h.sp = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 3);
    const p = V3(h.x, h.y, h.z);
    Sh.bits('blade', p, V3(v.x * 0.4, 4, v.z * 0.4), 10, 22, { r: 3 });
    Sh.bits('cbit', p, V3(v.x * 0.4, 4, v.z * 0.4), 22, 16, { r: 2.5 });
    Sh.bits('glass', p, V3(v.x * 0.4, 2, v.z * 0.4), 24, 12, { r: 2 });
    Snd.at('crunch', p, G.cam.position, 1.2, 1.1);
    for (let i = 0; i < 16; i++)
      Fx.emit({
        p,
        v: V3(v.x * 0.4 + rn() * 30, rn() * 22, v.z * 0.4 + rn() * 30),
        s: 0.08,
        type: 2,
        life: 0.6 + Math.random(),
        a: 1.4,
        c: [1, 0.7, 0.35],
        drag: 0.5,
        streak: 0.03,
      });
  };
  /* ---------- the other airliners ---------- */
  const liner = () =>
    mk((m) => {
      const R = 2.95,
        L = 60,
        w = '#e8eaea';
      m.grid(
        (u, v) => {
          const g = v * TAU,
            x = u * L,
            k =
              u < 0.12
                ? Math.pow(Math.sin(((u / 0.12) * PI) / 2), 0.58)
                : u > 0.7
                  ? 1 - Math.pow((u - 0.7) / 0.3, 1.7) * 0.94
                  : 1;
          return [
            Math.sin(g) * R * k,
            Math.cos(g) * R * k + (u > 0.7 ? Math.pow((u - 0.7) / 0.3, 1.7) * 1.9 : u < 0.12 ? -(1 - k) * 0.5 : 0),
            -L / 2 + x,
          ];
        },
        34,
        20,
        (u, v) => {
          const c = Math.cos(v * TAU);
          if (u < 0.055 && c > 0.45 && c < 0.92 && u > 0.022) return COL('#11181d');
          return c < -0.45 ? COL('#a9b0b4') : COL(w);
        },
      );
      for (const s of [-1, 1])
        for (let i = 0; i < 44; i++) {
          const z = -L / 2 + 7 + i * 1;
          if (Math.abs(i - 21) < 1) continue;
          m.quad(
            [s * (R + 0.012) * 0.985, 0.42, z - 0.19],
            [s * (R + 0.012) * 0.985, 0.42, z + 0.19],
            [s * (R + 0.012) * 0.955, 0.92, z + 0.19],
            [s * (R + 0.012) * 0.955, 0.92, z - 0.19],
            COL('#26333c'),
          );
        }
      for (const s of [-1, 1])
        for (const z of [-24.4, -9, 9, 20])
          m.quad(
            [s * (R + 0.01) * 0.997, -0.5, z - 0.5],
            [s * (R + 0.01) * 0.997, -0.5, z + 0.5],
            [s * (R + 0.01) * 0.86, 1.5, z + 0.5],
            [s * (R + 0.01) * 0.86, 1.5, z - 0.5],
            COL('#d3d7d8'),
          );
      for (const s of [-1, 1]) {
        const W2 = [
          [2.2, -1.4, -6, 12.5],
          [10, -0.7, 1.2, 7.6],
          [30, 1.5, 12.5, 2.2],
        ];
        for (let i = 0; i < 2; i++) {
          const a = W2[i],
            b = W2[i + 1],
            t0 = 0.62 - i * 0.22,
            t1 = 0.4 - i * 0.26;
          m.quad(
            [s * a[0], a[1] + t0, a[2]],
            [s * b[0], b[1] + t1, b[2]],
            [s * b[0], b[1], b[2] + b[3]],
            [s * a[0], a[1], a[2] + a[3]],
            COL('#c3c8ca'),
          );
          m.quad(
            [s * a[0], a[1] - t0 * 0.5, a[2]],
            [s * a[0], a[1], a[2] + a[3]],
            [s * b[0], b[1], b[2] + b[3]],
            [s * b[0], b[1] - t1 * 0.5, b[2]],
            COL('#a9b0b4'),
          );
        }
        m.quad([s * 30, 1.5, 12.5], [s * 31, 3.6, 14.5], [s * 31, 3.6, 15.8], [s * 30, 1.5, 14.7], COL('#e8eaea'));
        m.grid(
          (u, v) => {
            const g = v * TAU,
              r = 1.62 * (u < 0.2 ? mix(0.9, 1, u / 0.2) : u > 0.55 ? mix(1, 0.62, (u - 0.55) / 0.45) : 1);
            return [s * 9.6 + Math.sin(g) * r, -2.5 + Math.cos(g) * r, -4.6 + u * 6];
          },
          8,
          14,
          (u, v) => (u < 0.13 ? COL('#b9bfc2') : COL('#e3e6e6')),
        );
        m.tube([s * 9.6, -2.5, -4.1], [s * 9.6, -2.5, -4], 1.4, 1.4, '#14181a', 12);
        m.box(s * 9.6, -1, -1, 0.35, 1.6, 5, '#d5d9da');
        m.quad([s * 0.8, 1.6, 23.5], [s * 10.5, 2.4, 29.4], [s * 10.5, 2.4, 31.4], [s * 0.8, 1.6, 29], COL('#d5d9da'));
        m.quad([s * 0.8, 1.4, 23.5], [s * 0.8, 1.4, 29], [s * 10.5, 2.3, 31.4], [s * 10.5, 2.3, 29.4], COL('#a9b0b4'));
      }
    });
  const fin = () =>
    mk((m) => {
      const a = [
        [0, 2.4, 18.5],
        [0, 12, 27.6],
        [0, 12, 31.2],
        [0, 2.4, 29],
      ];
      for (const s of [-0.22, 0.22]) m.quad(...a.map((p) => [s * (p[1] > 6 ? 0.4 : 1), p[1], p[2]]), COL('#ffffff'));
    });
  const gearG = () =>
    mk((m) => {
      for (const [x, z, r] of [
        [0, -22, 0.55],
        [-5, 3, 0.72],
        [5, 3, 0.72],
      ]) {
        m.tube([x, -2, z], [x, -4.6 + r, z], 0.16, 0.13, '#b9bfc2', 7);
        for (const s of [-1, 1])
          for (const d of x ? [-0.9, 0.9] : [0])
            m.tube([x + s * 0.35, -4.6 + r, z + d], [x + s * 0.8, -4.6 + r, z + d], r, r, '#15171a', 14);
      }
    });
  /* body, fin, wheels: the airport's aircraft are cut from the same cloth (lax.js) */
  Lv.shape = () => [liner(), fin(), gearG()];
  const PC = ['#1c4fa0', '#b5202a', '#e07b1c', '#1f7a5a'];
  let fm, gm;
  /* position along a line: approach and landing, or take-off and climb, on 34L */
  const pathP = (p, o) => {
    const r = Pl.RW[1],
      s = p.u;
    let y = GY + 4.6,
      pi = 0,
      v = 70,
      al = s;
    if (p.k === 0) {
      /* landing: s from -15000 to the far end */ if (s < 350) {
        y = GY + 4.6 + Math.max(0, 350 - s) * 0.0524;
        pi = 0.05;
      } else {
        pi = 0.05 * (1 - ss(350, 700, s));
      }
      v = s < 350 ? mix(72, 92, ss(0, 9000, -s)) : Math.max(11, mix(70, 11, ss(350, 2050, s)));
    } else {
      const d = Math.max(0, s - 1700);
      v = clamp(Math.sqrt(Math.max(0, s - 120) * 3.6) + 3, 3, mix(84, 125, ss(1700, 7000, s)));
      pi = ss(1450, 1800, s) * 0.24 * (1 - 0.45 * ss(4000, 9000, s));
      y = GY + 4.6 + d * 0.16 + Math.min(d, 600) ** 2 * 0.00003;
    }
    o.set(r.a[0] + r.ux * al, y, r.a[1] + r.uz * al);
    p.v = v;
    p.pi = pi;
    p.h = Math.atan2(r.ux, -r.uz);
    return o;
  };
  /* nothing appears or goes while you could be looking at it */
  const seen = (v) => {
    const c = G.cam;
    v1.copy(v).sub(c.position);
    const d = v1.length();
    return d < 6000 && c.getWorldDirection(v2).dot(v1) > d * 0.3;
  };
  const stepP = (p, i, dt) => {
    if (p.w > 0) {
      p.w -= dt;
      if (p.w <= 0) {
        const k = p.k,
          u = p.u;
        p.k = 1 - k;
        p.u = p.k ? 60 : -15500;
        pathP(p, v0);
        if (seen(v0) || (p.k && Lv.P.some((o) => o !== p && !(o.w > 0) && (o.k ? o.u < 2600 : o.u > -6500)))) {
          p.k = k;
          p.u = u;
          p.w = 3;
        }
      }
      return;
    }
    p.u += p.v * dt;
    pathP(p, v0);
    if (p.k === 0 && p.u > 2350) {
      p.u = 2350;
      p.v = 0;
      p.hold = (p.hold || 0) + dt;
      if (p.hold > 14 && !seen(v0)) {
        p.w = 10;
        p.hold = 0;
      }
    }
    if (p.k === 1 && p.u > 21000) p.w = 12 + Math.random() * 20;
  };
  /* ---------- lights of everything that moves ---------- */
  let li = 0;
  const L0 = 14,
    LM = (Lv.LM = 120);
  const lit = (x, y, z, c, i, s, k = 0, ph = 0) => {
    if (li >= LM) return;
    const o = L0 + li++;
    Pl.lpos[o * 3] = x;
    Pl.lpos[o * 3 + 1] = y;
    Pl.lpos[o * 3 + 2] = z;
    Pl.lcol[o * 3] = c[0];
    Pl.lcol[o * 3 + 1] = c[1];
    Pl.lcol[o * 3 + 2] = c[2];
    Pl.lq[o * 4] = i;
    Pl.lq[o * 4 + 1] = s;
    Pl.lq[o * 4 + 2] = k;
    Pl.lq[o * 4 + 3] = ph;
  };
  const cR = [1, 0.05, 0.03],
    cG = [0.05, 1, 0.25],
    cW = [1, 0.95, 0.85],
    cY = [1, 0.75, 0.4],
    cO = [1, 0.3, 0.1];
  /* ---------- set up ---------- */
  Lv.init = () => {
    wakeInit();
    const inst = (g, n, cols) => {
      const o = new THREE.InstancedMesh(g, mat, n);
      o.frustumCulled = !1;
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < n; i++) o.setColorAt(i, cols ? cols[i % cols.length] : COL('#ffffff'));
      o.count = 0;
      G.scene.add(o);
      return o;
    };
    const { svs, sfs } = City.shaders,
      mat = G.mat(svs, sfs, {
        side: THREE.DoubleSide,
        vc: 1,
        u: { uEm: { value: COL('#ffd9a0').multiplyScalar(0.05) }, uGl: { value: 0.25 }, uPix: { value: 0 } },
      });
    T.forEach((t, k) => {
      const n = q2 ? t.n : Math.ceil(t.n / 2);
      M[k] = inst(mk(t.g), n);
      for (let i = 0; i < n; i++)
        Lv.B.push({
          k,
          x: 0,
          z: 0,
          a: 0,
          ta: 0,
          v: 0,
          w: 0,
          s: Math.random(),
          th: Math.random(),
          tn: rn(),
          fr: 1,
          sk: 0,
          on: 0,
        });
    });
    Lv.hm = HL.map((c) => inst(helo(c), 1));
    for (let i = 0; i < HL.length; i++)
      Lv.H.push({ s: (i * 0.37 + 0.2) % 1, on: 1, th: i * 0.1, tp: 60, tt: 0, hy: 120, r: 0 });
    bl = inst(blades(), HL.length * 2);
    const dg = new THREE.CircleGeometry(5.5, 40);
    dg.rotateX(-PI / 2);
    dc = new THREE.InstancedMesh(
      dg,
      G.mat(
        `varying vec3 vL;void main(){vL=position;vP=(instanceMatrix*vec4(position,1.)).xyz;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`.replace(
          /^/,
          City.shaders.VCOM,
        ),
        City.shaders.VCOM +
          `varying vec3 vL;void main(){float r=length(vL.xz)/5.5,a=atan(vL.z,vL.x);float k=.13+.1*pow(abs(cos(a*2.-uT*31.)),6.);k*=smoothstep(1.,.97,r)*(1.-.5*r)*smoothstep(.02,.1,r);vec3 c=vec3(.05)/PI*(uAmb*1.4+uSunC*.6)+vec3(.35,.28,.05)/PI*uAmb*smoothstep(.9,.93,r)*smoothstep(1.,.97,r);gl_FragColor=vec4(aerial(c,uCam,vP),k);}`,
        { tr: !0, dw: !1, side: THREE.DoubleSide },
      ),
      HL.length,
    );
    dc.frustumCulled = !1;
    dc.renderOrder = 8;
    dc.count = 0;
    G.scene.add(dc);
    /* searchlight */ {
      const g = new THREE.CylinderGeometry(0.25, 1, 1, 20, 1, !0);
      g.translate(0, -0.5, 0);
      cone = new THREE.Mesh(
        g,
        G.mat(
          City.shaders.VCOM +
            `varying vec3 vL;void main(){vL=position;vP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          City.shaders.VCOM +
            `varying vec3 vL;uniform float uI;void main(){vec3 V=normalize(vP-uCam);float f=abs(dot(normalize(vN),V));float k=pow(f,1.6)*(1.+vL.y)*(1.+vL.y)*.6+.05*(1.+vL.y);gl_FragColor=vec4(vec3(.8,.9,1.)*uI*k*(.7+.6*vn(vP.xz*.05+uT*.2)),0.);}`,
          { tr: !0, dw: !1, side: THREE.DoubleSide, u: { uI: { value: 0 } } },
        ),
      );
      const mt = cone.material;
      mt.blending = THREE.CustomBlending;
      mt.blendSrc = THREE.OneFactor;
      mt.blendDst = THREE.OneFactor;
      mt.blendEquation = THREE.AddEquation;
      cone.frustumCulled = !1;
      cone.renderOrder = 9;
      cone.visible = !1;
      G.scene.add(cone);
    }
    Lv.pm = inst(liner(), 4);
    fm = inst(fin(), 4, PC.map(COL));
    gm = inst(gearG(), 4);
    for (let i = 0; i < 4; i++)
      Lv.P.push({ k: i & 1, u: i & 1 ? 60 : -15500 + i * 5200, w: i === 1 ? 20 : i === 3 ? 70 : 0, v: 60, vis: 1, i });
    Lv.reset();
  };
  Lv.reset = () => {
    const c = S.pos;
    for (const b of Lv.B)
      if (!b.on || b.sk || Math.hypot(b.x - c.x, b.z - c.z) > 4200)
        drop(b, clamp(c.x, -1500, 12000), clamp(c.z, -1500, 13000), 300, 3600) || drop(b, 3500, 3500, 200, 5200);
    heliReset();
    st.length = 0;
    Lv.job = 0;
  };
  /* something went off near them */
  Lv.blast = (p, r) => {
    for (const b of Lv.B)
      if (b.on && !b.sk && p.y < 40 && Math.hypot(b.x - p.x, b.z - p.z) < r + T[b.k].L * 0.4)
        Lv.sink(b, V3((b.x - p.x) * 0.5, 0, (b.z - p.z) * 0.5));
    for (const h of Lv.H)
      if (h.on && Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) < r * 0.9)
        Lv.down(h, V3((h.x - p.x) * 0.4, 3, (h.z - p.z) * 0.4));
    if (City.cls(p.x, p.z) === 0 && p.y < 25) {
      Lv.stamp(p.x, p.z, r * 2.4 + 18, 4.5, 1, 1);
      Lv.stamp(p.x, p.z, r * 0.8 + 6, 30, 2, 0.85);
    }
  };
  /* the aircraft, in one piece, against boats and helicopters */
  const loc = V3(),
    qi = new THREE.Quaternion();
  const plane = () => {
    if (!S.alive || S.wreck) return;
    qi.copy(S.q).invert();
    if (S.pos.y < 60)
      for (const b of Lv.B) {
        if (!b.on || b.sk) continue;
        const t = T[b.k],
          dx = b.x - S.pos.x,
          dz = b.z - S.pos.z;
        if (dx * dx + dz * dz > (t.L * 0.5 + 42) ** 2) continue;
        for (let i = -2; i < 3; i++) {
          const u = i * t.L * 0.2;
          loc
            .set(
              b.x + Math.cos(b.a) * u - S.pos.x,
              Math.min(t.h * (i < 0 || b.k === 4 ? 1 : 0.62), S.pos.y) - S.pos.y,
              b.z + Math.sin(b.a) * u - S.pos.z,
            )
            .applyQuaternion(qi);
          const x = Math.abs(loc.x),
            B = t.B * 0.5;
          if (Math.abs(loc.z) > 36 + B) continue;
          const lo =
              x < 3.4 + B
                ? -4.6
                : x < 8
                  ? -2.2
                  : Math.abs(x - 11.9) < 2.2 + B || Math.abs(x - 21.2) < 2.2 + B
                    ? -5.4 + (x > 15 ? 1.2 : 0)
                    : x < 33 + B
                      ? -1.3 + x * 0.03
                      : 99,
            wz = x < 4 + B ? 0 : Math.abs(loc.z - (x - 3) * 0.62 + 4) > 9 + B;
          if (wz || lo > 90 || loc.y < lo) continue;
          const p = V3(b.x, Math.max(1, S.pos.y + lo), b.z);
          Lv.sink(b, S.vel);
          S.shake = 1;
          if (t.big && x < 8) {
            S.wreckNow(p, V3(-S.vel.x, 3, -S.vel.z).normalize(), S.V * 0.6, 'sea');
            return;
          }
          if ((x > 8 && Math.abs(x - 11.9) < 3) || Math.abs(x - 21.2) < 3) {
            const k = loc.x < 0 ? (x > 16 ? 'e1' : 'e2') : x > 16 ? 'e4' : 'e3';
            if (Math.random() < 0.75) S.lose(k, p, V3(0, 1, 0), S.vel.clone());
          } else if (x > 24 && t.big) S.lose(loc.x < 0 ? 'woL' : 'woR', p, V3(0, 1, 0), S.vel.clone());
          S.vel.multiplyScalar(t.big ? 0.9 : 0.985);
          break;
        }
      }
    for (const h of Lv.H) {
      if (!h.on || h.fall) continue;
      const dx = h.x - S.pos.x,
        dy = h.y - S.pos.y,
        dz = h.z - S.pos.z;
      if (dx * dx + dy * dy + dz * dz > 2000) continue;
      loc.set(dx, dy, dz).applyQuaternion(qi);
      const x = Math.abs(loc.x),
        fu = x < 5.4 && Math.abs(loc.y) < 6 && Math.abs(loc.z) < 37,
        wg2 = x < 35 && Math.abs(loc.y - 0.5) < 4 && Math.abs(loc.z - (x - 3) * 0.62) < 8,
        tl = x < 12 && loc.z > 28 && loc.z < 40 && loc.y > 0 && loc.y < 16;
      if (!fu && !wg2 && !tl) continue;
      Lv.down(h, S.vel);
      S.shake = 1;
      const p = V3(h.x, h.y, h.z);
      if (tl) S.lose(loc.y > 5 && x < 3 ? 'fin' : loc.x < 0 ? 'stL' : 'stR', p, V3(0, 0, -1), S.vel.clone());
      else if (wg2 && !fu) {
        if (Math.abs(x - 11.9) < 4 || Math.abs(x - 21.2) < 4)
          S.lose(loc.x < 0 ? (x > 16 ? 'e1' : 'e2') : x > 16 ? 'e4' : 'e3', p, V3(0, 1, 0), S.vel.clone());
        else if (x > 17) S.lose(loc.x < 0 ? 'woL' : 'woR', p, V3(0, 1, 0), S.vel.clone());
      } else Jet.dent(loc, V3(-loc.x, -loc.y, 0).normalize(), 3, 1.2, 0.8);
    }
    for (const p of Lv.P) {
      if (!p.vis || p.w > 0) continue;
      pathP(p, v2);
      if (v2.distanceTo(S.pos) > 62) continue;
      loc.copy(v2).sub(S.pos).applyQuaternion(qi);
      if (Math.abs(loc.y) < 9 && (Math.abs(loc.x) < 9 || (Math.abs(loc.z) < 30 && Math.abs(loc.x) < 40))) {
        const q = v2.clone();
        p.w = 40;
        p.vis = 0;
        Bl.boom(q, 46, { v: S.vel.clone().multiplyScalar(0.2) });
        for (const k of ['wallp0', 'wallp1', 'row3', 'floorp', 'cowlp'])
          Sh.bits(k, q, S.vel.clone().multiplyScalar(0.4), 14, 26, { r: 10 });
        S.wreckNow(q, V3(-S.vel.x, 0, -S.vel.z).normalize(), S.V, 'bld');
        return;
      }
    }
  };
  /* wash of four engines on the water, and foam torn off it by anything heavy */
  let wt = 0;
  const wash = (dt) => {
    if (!S.alive || S.pos.y > 70 || S.V < 20 || City.cls(S.pos.x, S.pos.z) !== 0) return;
    if ((wt -= dt) > 0) return;
    wt = 0.09;
    const k = 1 - S.pos.y / 70,
      b = S.pos.y * 1.4 + 26;
    for (const s of [-1, 1])
      Lv.stamp(
        S.pos.x - S.F.x * b + S.R.x * s * 15,
        S.pos.z - S.F.z * b + S.R.z * s * 15,
        7 + S.pos.y * 0.16,
        3.2,
        3,
        k * k * 0.8,
        S.F.x,
        S.F.z,
      );
  };
  /* ---------- every frame ---------- */
  Lv.step = (dt, on) => {
    if (!Lv.pm) return;
    const c = G.cam.position,
      nt = G.u.uNt.value;
    li = 0;
    for (let i = st.length; i--;) {
      st[i].t += dt;
      if (st[i].t >= st[i].l) st.splice(i, 1);
    }
    const n = T.map(() => 0);
    for (const b of Lv.B) {
      const t = T[b.k];
      if (!b.on) {
        if (Math.random() < dt * 0.6) drop(b, clamp(S.pos.x, -1500, 12000), clamp(S.pos.z, -1500, 13000), 1800, 4200);
        continue;
      }
      const d = Math.hypot(b.x - c.x, b.z - c.z);
      if (d > 5600 && !b.sk && Math.random() < dt) {
        if (!drop(b, clamp(c.x + S.vel.x * 14, -1500, 12000), clamp(c.z + S.vel.z * 14, -1500, 13000), 1500, 3800))
          b.on = 1;
      }
      stepB(b, dt);
      if (d > 9000) continue;
      poseB(b);
      M[b.k].setMatrixAt(n[b.k]++, m4);
      if (nt > 0.25 && !b.sk && d < 5000) {
        const C = Math.cos(b.a),
          Z = Math.sin(b.a),
          at = (x, y, z, ...a) => lit(b.x + C * x - Z * z, y, b.z + Z * x + C * z, ...a);
        at(-t.L * 0.1, t.h + 1, 0, cW, 3, 0.8);
        if (d < 2600) {
          at(t.L * 0.3, t.h * 0.5, -t.B * 0.45, cR, 1.6, 0.5);
          at(t.L * 0.3, t.h * 0.5, t.B * 0.45, cG, 1.6, 0.5);
        }
        if (b.k === 3 && d < 2200)
          for (let i = 0; i < 5; i++) for (const s of [-1, 1]) at(-8 + i * 3.4, 2.6, s * 2.6, cO, 2.4, 0.8);
        if (b.k === 1 && d < 2600)
          for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(-10 + i * 6, 3.6, s * 3.6, cY, 2.2, 1);
      }
    }
    M.forEach((o, k) => {
      o.count = n[k];
      if (n[k]) o.instanceMatrix.needsUpdate = !0;
    });
    let r = 0;
    Lv.H.forEach((h, i) => {
      stepH(h, i, dt);
      const o = Lv.hm[i];
      o.count = 0;
      if (!h.on) {
        if (Math.random() < dt * 0.02) {
          h.on = 1;
          h.fall = 0;
          h.job = null;
          h.x = c.x + 3800;
          h.z = c.z;
          h.y = 300;
          h.pi = h.ro = 0;
          h.tt = 0;
          h.v = 40;
        }
        return;
      }
      const d = Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z);
      if (d > 7000) return;
      e0.order = 'YXZ';
      e0.set(h.pi, -h.a - PI / 2, -h.ro);
      qq.setFromEuler(e0);
      o.setMatrixAt(0, m4.compose(v0.set(h.x, h.y, h.z), qq, one));
      o.count = 1;
      o.instanceMatrix.needsUpdate = !0;
      v1.set(0, 2.2, 0.1).applyQuaternion(qq).add(v0);
      if (!h.fall) {
        dc.setMatrixAt(r, m4.compose(v1, qq, one));
        q1.setFromAxisAngle(v2.set(0, 1, 0), (G.t * 37 + i) % TAU);
        bl.setMatrixAt(r++, m4.compose(v1, qq.clone().multiply(q1), one));
      }
      lit(h.x, h.y - 1, h.z, cR, 30, 0.8, 2, h.s);
      if (nt > 0.25) {
        v2.set(-1.1, 0.8, 5.3).applyQuaternion(qq).add(v0);
        lit(v2.x, v2.y, v2.z, cR, 3, 0.4);
        v2.set(1.1, 0.8, 5.3).applyQuaternion(qq).add(v0);
        lit(v2.x, v2.y, v2.z, cG, 3, 0.4);
      }
    });
    dc.count = bl.count = r;
    if (r) dc.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = !0;
    let pn = 0,
      gn = 0;
    Lv.P.forEach((p, i) => {
      stepP(p, i, dt);
      if (p.w > 0 || !p.vis) return;
      pathP(p, v0);
      e0.order = 'YXZ';
      e0.set(p.pi, -p.h, 0);
      qq.setFromEuler(e0);
      m4.compose(v0, qq, one);
      Lv.pm.setMatrixAt(pn, m4);
      fm.setMatrixAt(pn, m4);
      fm.setColorAt(pn, COL(PC[i]));
      pn++;
      if (p.k ? p.u < 3400 : p.u > -9000) gm.setMatrixAt(gn++, m4);
      const at = (x, y, z, ...a) => {
        v1.set(x, y, z).applyQuaternion(qq).add(v0);
        lit(v1.x, v1.y, v1.z, ...a);
      };
      at(-31, 3, 14, cR, 8, 0.5);
      at(31, 3, 14, cG, 8, 0.5);
      at(0, -3, 0, cR, 45, 1, 2, i * 0.3);
      if (p.k === 0 || p.u < 3000) {
        at(-4, -1, -8, cW, 60, 1.3);
        at(4, -1, -8, cW, 60, 1.3);
      }
    });
    Lv.pm.count = fm.count = pn;
    gm.count = gn;
    if (gn) gm.instanceMatrix.needsUpdate = !0;
    if (pn) {
      Lv.pm.instanceMatrix.needsUpdate = fm.instanceMatrix.needsUpdate = !0;
      fm.instanceColor.needsUpdate = !0;
    }
    Rs.lamps((x, y, z) => lit(x, y, z, cR, nt > 0.3 ? 26 : 14, 1.1));
    for (let i = li; i < LM; i++) Pl.lpos[(L0 + i) * 3 + 1] = -9999;
    if (on) {
      plane();
      wash(dt);
    }
    /* after a crash two of them come to look, one with a searchlight */
    if (S.wreck && !Lv.job && S.impact) {
      Lv.job = 1;
      const p = S.impact.pt,
        L = Lv.H.filter((h) => h.on && !h.fall)
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))
          .slice(0, 2);
      L.forEach((h, i) => {
        if (Math.hypot(h.x - p.x, h.z - p.z) > 1500) {
          const a = Math.atan2(h.z - p.z, h.x - p.x);
          h.x = p.x + Math.cos(a) * 1500;
          h.z = p.z + Math.sin(a) * 1500;
          h.y = Math.max(h.y, City.top(h.x, h.z) + 60);
        }
        h.job = { x: p.x, z: p.z, y: Math.max(GY, Math.min(City.top(p.x, p.z), 150)), r: 150 + i * 60 };
      });
    }
    const sl =
      nt > 0.35 &&
      Lv.H.find((h) => h.on && !h.fall && h.job && Math.hypot(h.x - h.job.x, h.z - h.job.z) < h.job.r * 2.4);
    cone.visible = !!sl;
    if (sl) {
      const j = sl.job;
      v0.set(sl.x, sl.y - 1.4, sl.z);
      v1.set(j.x + Math.sin(G.t * 0.37) * 26, GY, j.z + Math.cos(G.t * 0.29) * 26);
      v2.copy(v0).sub(v1);
      const L = v2.length();
      v2.divideScalar(L);
      cone.position.copy(v0);
      cone.quaternion.setFromUnitVectors(ax.set(0, 1, 0), v2);
      cone.scale.set(L * 0.075, L, L * 0.075);
      cone.material.uniforms.uI.value = (0.05 / G.expo) * ss(0.35, 0.8, nt);
      cone.updateMatrixWorld();
    }
    /* the nearest rotor is the one you hear */ let hn = 0;
    for (const h of Lv.H)
      if (h.on) hn = Math.max(hn, 1 / (1 + (Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) / 90) ** 2));
    Snd.rotor?.(hn);
  };
  const ax = V3();
}
