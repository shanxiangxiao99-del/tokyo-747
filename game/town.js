/* Places instead of rows of flat houses: petrol stations, corner shops, markets, parks, courts, shrines, car parks, clinics, fire stations, fairgrounds, school yards.
   Every one is built from real parts. From afar it is one light mesh; whatever is about to be hit is opened into its parts, which then
   come away, fall and burn like any other steelwork (struct.js). A petrol station goes up pump by pump, then the tanks. */
const Tw = { P: [], Q: [], near: 0 };
{
  const { VCOM } = City.shaders,
    L2 = G.level,
    FAR = L2 > 1 ? 3600 : L2 ? 2400 : 1300,
    NEAR = L2 > 1 ? 460 : L2 ? 300 : 170,
    NN = L2 > 1 ? 26 : 14,
    NF = L2 > 1 ? 420 : L2 ? 240 : 110,
    C = (c) => COL(c),
    rn = () => Math.random() - 0.5;
  /* ================= one picture with everything that is written on them ================= */
  const AT = 2048,
    RC = {};
  const atlas = () => {
    const c = document.createElement('canvas');
    c.width = c.height = AT;
    const g = c.getContext('2d'),
      F = '"Noto Sans JP","Noto Sans CJK JP","Yu Gothic",Meiryo,Arial,sans-serif';
    let X = 4,
      Y = 4,
      H = 0;
    const put = (k, w, h, f) => {
      if (X + w + 6 > AT) {
        X = 4;
        Y += H + 6;
        H = 0;
      }
      g.save();
      g.translate(X, Y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      f(w, h);
      g.restore();
      RC[k] = [(X + 1) / AT, 1 - (Y + h - 1) / AT, (w - 2) / AT, (h - 2) / AT];
      X += w + 6;
      H = Math.max(H, h);
    };
    const tx = (s, x, y, z, col, a = 'center', w = 800) => {
      g.fillStyle = col;
      g.font = `${w} ${z}px ${F}`;
      g.textAlign = a;
      g.textBaseline = 'middle';
      g.fillText(s, x, y);
    };
    const bg = (w, h, a) => {
      g.fillStyle = a;
      g.fillRect(0, 0, w, h);
    };
    ['#d4232c', '#e9781a', '#1763ab', '#178246'].forEach((b, i) =>
      put('oil' + i, 640, 60, (w, h) => {
        bg(w, h, b);
        tx(['HINODE OIL', 'SUNRISE', 'AOI ENERGY', 'MIDORI GAS'][i], 214, 32, 46, '#fff');
        tx('SELF  24h', 520, 32, 32, '#ffe27a');
      }),
    );
    ['#d4232c', '#e9781a', '#1763ab', '#178246'].forEach((b, i) =>
      put('price' + i, 230, 400, (w, h) => {
        bg(w, h, '#f5f6f5');
        g.fillStyle = b;
        g.fillRect(0, 0, w, 82);
        tx(['HINODE', 'SUNRISE', 'AOI', 'MIDORI'][i], w / 2, 44, 44, '#fff');
        [
          ['REGULAR', '4.59'],
          ['PLUS', '4.89'],
          ['DIESEL', '5.09'],
        ].forEach(([n, p], k) => {
          const y = 98 + k * 98;
          tx(n, 14, y + 14, 23, '#30363b', 'left', 700);
          g.fillStyle = '#101417';
          g.fillRect(12, y + 30, w - 24, 56);
          tx('$', 30, y + 60, 34, '#ffb21e');
          tx(p, w / 2 + 18, y + 60, 52, k === 2 ? '#7dff8f' : '#ffb21e');
        });
      }),
    );
    [
      ['HANA MART', '#0c8a5a', '#fff', '#f4a61c'],
      ['NIKO 24', '#e2492d', '#fff', '#1b7f4a'],
      ['STAR MART', '#1a4f9c', '#fff', '#e23b3b'],
    ].forEach(([n, b, f, s], i) =>
      put('mart' + i, 760, 74, (w, h) => {
        bg(w, h, '#f7f7f4');
        g.fillStyle = b;
        g.fillRect(0, 14, w, h - 28);
        g.fillStyle = s;
        g.fillRect(0, h - 14, w, 7);
        tx(n, w * 0.36, h / 2 + 1, 44, f);
        tx('食品・日用品', w * 0.76, h / 2 + 1, 30, f, 'center', 700);
      }),
    );
    [
      ['MIDORI MARKET', '#157a3e', '緑市場'],
      ['KAZE HOME CENTER', '#c9381f', 'ホームセンター'],
      ['TOKYO BOOKS', '#1e3a78', '本・文具'],
    ].forEach(([n, b, j], i) =>
      put('big' + i, 900, 150, (w, h) => {
        bg(w, h, b);
        tx(n, w / 2, 58, 82, '#fff');
        tx(j, w / 2, 121, 40, '#ffe9a8', 'center', 700);
      }),
    );
    put('hosp', 520, 100, (w, h) => {
      bg(w, h, '#f7f8f8');
      g.fillStyle = '#c8202b';
      g.fillRect(36, 18, 22, 64);
      g.fillRect(15, 39, 64, 22);
      tx('SAKURA HOSPITAL', 300, 38, 42, '#1d2a35');
      tx('桜病院　救急入口', 300, 78, 26, '#1d2a35', 'center', 700);
    });
    put('fire', 520, 84, (w, h) => {
      bg(w, h, '#b81f24');
      tx('FIRE STATION　消防署', w / 2, h / 2, 42, '#fff');
    });
    put('p', 150, 150, (w, h) => {
      bg(w, h, '#1553a6');
      tx('P', w / 2, 80, 128, '#fff');
    });
    put('prate', 230, 150, (w, h) => {
      bg(w, h, '#ffd21c');
      tx('24h  PARKING', w / 2, 34, 30, '#111');
      tx('$3', 78, 98, 76, '#c8202b');
      tx('/ hour', 160, 104, 32, '#111');
    });
    put('fun', 860, 110, (w, h) => {
      bg(w, h, '#fff3c4');
      'SAKURA FUN PARK'.split('').forEach((s, i) => tx(s, 50 + i * 54, 56, 74, ['#e23b3b', '#1a7fd0', '#e8931a', '#1b9a55', '#a6399c'][i % 5]));
    });
    /* what stands behind the glass */
    [0, 1].forEach((v) =>
      put('shelf' + v, 380, 200, (w, h) => {
        bg(w, h, '#e9e4d6');
        const R = RNG(9 + v);
        for (let r = 0; r < 5; r++) {
          g.fillStyle = '#8b8f92';
          g.fillRect(0, 36 + r * 38, w, 3);
          for (let x = 2; x < w; ) {
            const q = 6 + R() * 12,
              z = 14 + R() * 17;
            g.fillStyle = `hsl(${(R() * 360) | 0},${40 + R() * 45}%,${34 + R() * 34}%)`;
            g.fillRect(x, 36 + r * 38 - z, q, z);
            g.fillStyle = 'rgba(255,255,255,.55)';
            if (R() < 0.6) g.fillRect(x + 1, 36 + r * 38 - z * 0.7, q - 2, 3);
            x += q + 1;
          }
        }
      }),
    );
    put('vend', 110, 200, (w, h) => {
      bg(w, h, '#c4242b');
      g.fillStyle = '#eef4f6';
      g.fillRect(9, 14, w - 18, 104);
      const R = RNG(4);
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 7; i++) {
          g.fillStyle = `hsl(${(R() * 360) | 0},70%,${40 + R() * 20}%)`;
          g.fillRect(14 + i * 12, 20 + r * 25, 8, 18);
        }
      g.fillStyle = '#1a1d20';
      g.fillRect(20, 150, w - 40, 28);
      g.fillStyle = '#dfe3e5';
      g.fillRect(w - 26, 124, 12, 20);
    });
    put('shut', 200, 150, (w, h) => {
      bg(w, h, '#c02a24');
      for (let y = 0; y < h; y += 15) {
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(0, y, w, 3);
      }
      g.fillStyle = '#dbe6ea';
      for (let i = 0; i < 4; i++) g.fillRect(16 + i * 46, 34, 32, 22);
    });
    put('shoji', 160, 120, (w, h) => {
      bg(w, h, '#f3ead2');
      g.fillStyle = '#3d2a1c';
      for (let x = 0; x <= w; x += 20) g.fillRect(x - 1, 0, 3, h);
      for (let y = 0; y <= h; y += 24) g.fillRect(0, y - 1, w, 3);
      g.fillRect(0, h - 22, w, 22);
    });
    put('clock', 128, 128, (w) => {
      g.fillStyle = '#20262b';
      g.fillRect(0, 0, w, w);
      g.fillStyle = '#f8f8f4';
      g.beginPath();
      g.arc(64, 64, 58, 0, 7);
      g.fill();
      g.strokeStyle = '#111';
      for (let i = 0; i < 12; i++) {
        g.lineWidth = i % 3 ? 3 : 7;
        const a = (i / 12) * 6.283;
        g.beginPath();
        g.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46);
        g.lineTo(64 + Math.sin(a) * 54, 64 - Math.cos(a) * 54);
        g.stroke();
      }
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(64, 64);
      g.lineTo(42, 44);
      g.moveTo(64, 64);
      g.lineTo(86, 26);
      g.stroke();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  /* ================= shapes, all one metre in size ================= */
  const SH = {};
  const from = (g) => {
    const q = g.index ? g.toNonIndexed() : g;
    return { p: q.attributes.position.array, n: q.attributes.normal.array, u: q.attributes.uv.array, k: null };
  };
  const shapes = () => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    SH.box = [from(box), from(box)];
    SH.cyl = [from(new THREE.CylinderGeometry(0.5, 0.5, 1, 18)), from(new THREE.CylinderGeometry(0.5, 0.5, 1, 6))];
    SH.con = [from(new THREE.CylinderGeometry(0.02, 0.5, 1, 20)), from(new THREE.CylinderGeometry(0.02, 0.5, 1, 7))];
    SH.sph = [from(new THREE.SphereGeometry(0.5, 14, 9)), from(new THREE.SphereGeometry(0.5, 6, 4))];
    /* a temple roof: steep at the ridge, flat at the eaves, corners swept up */
    const jr = (N, M) => {
      const P = [],
        U = [];
      const at = (k, i) => {
        const t = k / N,
          q = i / M,
          s = (q * 4) % 4,
          e = Math.floor(s) % 4,
          f = (s - Math.floor(s)) * 2 - 1,
          hx = mix(0.5, 0.2, Math.pow(t, 0.8)),
          hz = mix(0.5, 0.015, t),
          x = e === 0 ? f * hx : e === 1 ? hx : e === 2 ? -f * hx : -hx,
          z = e === 0 ? hz : e === 1 ? -f * hz : e === 2 ? -hz : f * hz,
          c = Math.pow(Math.abs(f), 3.2) * Math.pow(1 - t, 4) * 0.16;
        return [x, -0.42 + 0.92 * Math.pow(t, 1.55) + c, z];
      };
      const quad = (a, b, c, d) => {
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let i = 0; i < 6; i++) U.push(2, 0);
      };
      for (let k = 0; k < N; k++) for (let i = 0; i < M; i++) quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i));
      /* the edge has a thickness, and there are rafters' shade below */
      for (let i = 0; i < M; i++) {
        const a = at(0, i),
          b = at(0, i + 1),
          d = (p) => [p[0] * 0.97, p[1] - 0.075, p[2] * 0.97];
        quad(d(a), d(b), b, a);
        quad([a[0] * 0.3, -0.36, a[2] * 0.3], [b[0] * 0.3, -0.36, b[2] * 0.3], d(b), d(a));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeVertexNormals();
      return from(g);
    };
    SH.roof = [jr(7, 32), jr(2, 8)];
    /* a fuel pump */
    const parts = (L) => {
      const P = [],
        N = [],
        U = [],
        K = [];
      for (const [s, x, y, z, w, h, d, c] of L) {
        const g = SH[s][0],
          k = C(c);
        for (let i = 0; i < g.p.length; i += 3) {
          P.push(g.p[i] * w + x, g.p[i + 1] * h + y, g.p[i + 2] * d + z);
          const n = V3(g.n[i] / w, g.n[i + 1] / h, g.n[i + 2] / d).normalize();
          N.push(n.x, n.y, n.z);
          U.push(2, 0);
          K.push(k.r, k.g, k.b);
        }
      }
      return { p: P, n: N, u: U, k: K };
    };
    SH.pump = [
      parts([
        ['box', 0, -0.44, 0, 1, 0.12, 1, '#55595c'],
        ['box', 0, -0.08, 0, 0.84, 0.62, 0.8, '#ffffff'],
        ['box', 0, 0.12, 0.41, 0.62, 0.2, 0.03, '#0b1a12'],
        ['box', 0, 0.12, -0.41, 0.62, 0.2, 0.03, '#0b1a12'],
        ['box', 0, 0.15, 0.43, 0.4, 0.06, 0.01, '#9dffb0'],
        ['box', 0, 0.15, -0.43, 0.4, 0.06, 0.01, '#9dffb0'],
        ['box', 0, 0.4, 0, 0.98, 0.2, 0.92, '#ffffff'],
        ['box', 0, 0.29, 0, 0.9, 0.03, 0.86, '#c9ccce'],
        ...[-1, 1].flatMap((s) => [
          ['box', s * 0.45, -0.06, 0.16, 0.08, 0.2, 0.2, '#1a1c1e'],
          ['box', s * 0.45, -0.06, -0.16, 0.08, 0.2, 0.2, '#c0262c'],
          ['cyl', s * 0.47, -0.24, 0.16, 0.05, 0.24, 0.07, '#101112'],
          ['cyl', s * 0.47, -0.24, -0.16, 0.05, 0.24, 0.07, '#101112'],
        ]),
      ]),
      SH.box[1],
    ];
    /* a parked car seen on an upper deck */
    const car = (N) => {
      const P = [],
        U = [],
        K = [];
      const prof = [
        [-0.5, 0.24, 0.42],
        [-0.47, 0.5, 0.46],
        [-0.24, 0.56, 0.48],
        [-0.12, 0.93, 0.4],
        [0.2, 0.96, 0.4],
        [0.36, 0.62, 0.48],
        [0.48, 0.56, 0.46],
        [0.5, 0.26, 0.42],
      ];
      const q = (a, b, c, d, k) => {
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        const o = C(k);
        for (let i = 0; i < 6; i++) {
          U.push(k === '#0c1013' ? 3 : 2, 0);
          K.push(o.r, o.g, o.b);
        }
      };
      const Yv = (y) => y - 0.5;
      for (let i = 0; i < prof.length - 1; i++) {
        const [z0, y0, w0] = prof[i],
          [z1, y1, w1] = prof[i + 1],
          gl = i === 2 || i === 4;
        q([-w0, Yv(y0), z0], [-w1, Yv(y1), z1], [w1, Yv(y1), z1], [w0, Yv(y0), z0], gl ? '#0c1013' : '#ffffff');
        for (const s of [-1, 1]) {
          const w = 0.5 * s,
            lo = 0.2,
            m0 = Math.min(y0, 0.58),
            m1 = Math.min(y1, 0.58);
          const a = [w, Yv(lo), z0],
            b = [w, Yv(lo), z1],
            c = [w * 0.97, Yv(m1), z1],
            d = [w * 0.97, Yv(m0), z0];
          s > 0 ? q(a, d, c, b, '#ffffff') : q(b, c, d, a, '#ffffff');
          if (y0 > 0.6 || y1 > 0.6) {
            const e = [w0 * s, Yv(y0), z0],
              f = [w1 * s, Yv(y1), z1];
            s > 0 ? q(d, e, f, c, '#0c1013') : q(c, f, e, d, '#0c1013');
          }
        }
      }
      q([-0.42, Yv(0.24), -0.5], [0.42, Yv(0.24), -0.5], [0.42, Yv(0.2), 0.5], [-0.42, Yv(0.2), 0.5], '#15171a');
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeVertexNormals();
      const o = from(g);
      const Pp = [...o.p],
        Nn = [...o.n],
        Uu = [...o.u];
      if (N)
        for (const x of [-0.43, 0.43])
          for (const z of [-0.3, 0.31]) {
            const w = SH.cyl[1];
            for (let i = 0; i < w.p.length; i += 3) {
              Pp.push(w.p[i + 1] * 0.13 + x, w.p[i] * 0.44 - 0.28, w.p[i + 2] * 0.15 + z);
              Nn.push(w.n[i + 1], w.n[i], w.n[i + 2]);
              Uu.push(2, 0);
              K.push(0.012, 0.012, 0.013);
            }
          }
      return { p: Pp, n: Nn, u: Uu, k: K };
    };
    SH.car = [car(1), car(0)];
  };
  /* ================= the parts of each place ================= */
  const X1 = V3(1, 1, 1);
  const maker = () => {
    const L = [],
      q = new THREE.Quaternion(),
      e = new THREE.Euler();
    const add = (s, m, c, o) => {
      L.push({ s, m, c: C(c), f: o.f ?? 2, g: o.g || 0, t: o.t || null, st: o.st ?? 1, tag: o.tag || '', br: o.br || 0 });
      return L[L.length - 1];
    };
    const M = {
      L,
      sh: (s, x, y, z, w, h, d, c, o = {}) =>
        add(s, new THREE.Matrix4().compose(V3(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.r || 0, o.rz || 0)), V3(w, h, d)), c, o),
      b: (x, y, z, w, h, d, c, o) => M.sh('box', x, y, z, w, h, d, c, o),
      c: (x, y, z, r, h, c, o) => M.sh('cyl', x, y, z, r * 2, h, r * 2, c, o),
      l: (ax, ay, az, bx, by, bz, t, c, o = {}) => {
        const a = V3(ax, ay, az),
          b = V3(bx, by, bz),
          d = b.clone().sub(a),
          l = d.length();
        d.divideScalar(l);
        const r = Math.abs(d.y) > 0.98 ? V3(1, 0, 0) : V3(0, 1, 0).cross(d).normalize(),
          f = V3().crossVectors(r, d),
          m = new THREE.Matrix4().makeBasis(r.multiplyScalar(t), d.multiplyScalar(l), f.multiplyScalar(o.t2 || t));
        m.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
        return add(o.s || 'cyl', m, c, o);
      },
      /* flat paint on the ground: stays when all else is gone */
      p: (x, z, w, d, c, o = {}) => M.b(x, o.y || 0.085, z, w, 0.02, d, c, { st: 0, ...o }),
    };
    return M;
  };
  const W1 = '#eceded',
    WL = '#f3f3ef',
    ST = '#aab0b4',
    DK = '#33393e',
    GLS = '#1a2a31',
    RED = '#c3271f',
    WD = '#8a6138';
  /* a shop: glass front towards -z, shelves, counter, fridges */
  const shop = (M, x, z, w, d, h, sign, R, wall = '#e8e5dc') => {
    const f = z - d / 2,
      n = Math.max(3, Math.round(w / 1.95)),
      p = w / n;
    M.b(x, h / 2, z + d / 2, w, h, 0.18, wall);
    for (const s of [-1, 1]) for (const k of [-0.25, 0.25]) M.b(x + (s * w) / 2, h / 2, z + k * d, 0.18, h, d / 2, wall);
    for (const s of [-1, 1]) M.b(x + (s * w) / 4, h + 0.1, z - 0.3, w / 2 + 0.3, 0.24, d + 1.1, '#d8dad9');
    M.b(x, 0.1, z, w, 0.06, d, '#cfc9bb', { st: 0 });
    M.b(x, h - 0.42, f - 0.28, w + 0.2, 0.86, 0.12, '#ffffff', { t: sign, g: 0.7 });
    for (let i = 0; i <= n; i++) M.b(x - w / 2 + i * p, h * 0.39, f, 0.09, h * 0.78, 0.12, DK);
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + (i + 0.5) * p;
      if (i === n >> 1) {
        M.b(u - p * 0.36, h * 0.37, f - 0.05, p * 0.44, h * 0.72, 0.03, GLS, { f: 3 });
        continue;
      }
      M.b(u, h * 0.4, f, p - 0.09, h * 0.74, 0.04, GLS, { f: 3 });
    }
    M.b(x, h * 0.42, z + d / 2 - 0.35, w - 0.8, h * 0.66, 0.5, '#ffffff', { t: 'shelf0', g: 0.5 });
    for (let i = 0; i < Math.floor(w / 2.9) - 1; i++) {
      const u = x - w / 2 + 2.2 + i * 2.7;
      M.b(u, 0.82, z + 0.4, 0.5, 1.45, d * 0.5, '#ffffff', { t: 'shelf1', g: 0.35 });
    }
    M.b(x + w / 2 - 1.5, 0.6, z - 0.6, 0.8, 1, d * 0.45, WD);
    M.b(x + w / 2 - 1.5, 1.25, z - 0.4, 0.4, 0.34, 0.4, DK);
    for (const k of [-0.25, 0.25]) for (const j of [-0.2, 0.25]) M.b(x + k * w, h - 0.05, z + j * d, 1.6, 0.05, 0.3, '#ffffff', { g: 3.2 });
    M.b(x - w * 0.22, h + 0.62, z + d * 0.2, 1.5, 0.8, 1, '#b7bbbd');
    M.c(x - w * 0.22, h + 1.04, z + d * 0.2, 0.36, 0.06, '#50565a');
    void R;
  };
  const lamp = (M, x, z, h = 4.6) => {
    M.c(x, h / 2, z, 0.055, h, '#3d4348');
    M.c(x, 0.2, z, 0.12, 0.4, '#3d4348');
    M.sh('sph', x, h + 0.12, z, 0.42, 0.42, 0.42, '#fff6dc', { g: 3 });
  };
  const bench = (M, x, z, r) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      P = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    for (const v of [-0.15, 0.02, 0.19]) {
      const [a, b] = P(0, v);
      M.b(a, 0.47, b, 1.7, 0.045, 0.14, WD, { r });
    }
    for (const y of [0.68, 0.84]) {
      const [a, b] = P(0, 0.3);
      M.b(a, y, b, 1.7, 0.12, 0.04, WD, { r, rx: 0.16 });
    }
    for (const u of [-0.7, 0.7]) {
      const [a, b] = P(u, 0.05);
      M.b(a, 0.25, b, 0.06, 0.44, 0.44, '#2f3438', { r });
    }
  };
  const fence = (M, x0, z0, x1, z1, h, c = '#6d7a74') => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(l / 3.4)),
      r = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i <= n; i++) M.c(mix(x0, x1, i / n), h / 2, mix(z0, z1, i / n), 0.04, h, c);
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, (i + 0.5) / n),
        z = mix(z0, z1, (i + 0.5) / n);
      M.b(x, h / 2, z, l / n, h - 0.1, 0.012, c, { f: 6, r });
      M.b(x, h - 0.03, z, l / n, 0.045, 0.045, c, { r });
    }
  };
  const mast = (M, x, z, h, tx, tz) => {
    M.c(x, h / 2, z, 0.11, h, '#9aa2a7');
    const r = Math.atan2(tx - x, tz - z);
    M.b(x, h, z, 1.9, 0.09, 0.09, '#6d757a', { r });
    for (const u of [-0.7, 0, 0.7])
      M.b(x + Math.cos(r) * u + Math.sin(r) * 0.16, h - 0.1, z - Math.sin(r) * u + Math.cos(r) * 0.16, 0.5, 0.42, 0.2, '#fffbe8', { r, rx: 0.5, g: 5 });
  };
  const goal = (M, x, z, r, w = 5, h = 2.1, d = 1.4) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      P = (u, v) => [x + c * u + s * v, z - s * u + c * v],
      L = (u, y, v, u2, y2, v2, t = 0.1) => {
        const a = P(u, v),
          b = P(u2, v2);
        M.l(a[0], y, a[1], b[0], y2, b[1], t, WL);
      };
    L(-w / 2, 0, 0, -w / 2, h, 0);
    L(w / 2, 0, 0, w / 2, h, 0);
    L(-w / 2, h, 0, w / 2, h, 0);
    for (const u of [-w / 2, w / 2]) {
      L(u, h, 0, u, 0.05, d, 0.05);
      L(u, 0.05, 0, u, 0.05, d, 0.05);
    }
    L(-w / 2, 0.05, d, w / 2, 0.05, d, 0.05);
    const q = P(0, d / 2);
    M.b(q[0], h / 2, q[1], w, 0.012, Math.hypot(h, d), WL, { f: 6, r, rx: Math.atan2(h, d) });
  };
  const hoop = (M, x, z, r) => {
    const s = Math.sin(r),
      c = Math.cos(r);
    M.c(x, 1.55, z, 0.07, 3.1, '#c9ced1');
    M.l(x, 2.9, z, x + s * 1.1, 3.15, z + c * 1.1, 0.08, '#c9ced1');
    M.b(x + s * 1.15, 3.35, z + c * 1.15, 1.8, 1.05, 0.05, W1, { r });
    M.b(x + s * 1.19, 3.2, z + c * 1.19, 0.6, 0.45, 0.03, RED, { r });
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        X = x + s * 1.42,
        Z = z + c * 1.42;
      M.l(X + Math.cos(a) * 0.23, 3.05, Z + Math.sin(a) * 0.23, X + Math.cos(b) * 0.23, 3.05, Z + Math.sin(b) * 0.23, 0.022, '#e2561c');
    }
  };
  const swing = (M, x, z, r, n = 2) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      w = n * 1.5,
      P = (u, v) => [x + c * u + s * v, z - s * u + c * v],
      L = (u, y, v, u2, y2, v2, t, k) => {
        const a = P(u, v),
          b = P(u2, v2);
        M.l(a[0], y, a[1], b[0], y2, b[1], t, k);
      };
    for (const u of [-w / 2, w / 2]) for (const v of [-0.9, 0.9]) L(u, 0, v, u, 2.5, 0, 0.09, '#2c74b8');
    L(-w / 2 - 0.1, 2.5, 0, w / 2 + 0.1, 2.5, 0, 0.1, '#e6b321');
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 1.4;
      for (const e of [-0.24, 0.24]) L(u + e, 2.46, 0, u + e, 0.52, 0.08, 0.02, '#7a8186');
      const q = P(u, 0.08);
      M.b(q[0], 0.5, q[1], 0.56, 0.05, 0.24, '#23282c', { r });
    }
  };
  const slide = (M, x, z, r, k = '#e2562a') => {
    const c = Math.cos(r),
      s = Math.sin(r),
      P = (u, v) => [x + c * u + s * v, z - s * u + c * v],
      L = (u, y, v, u2, y2, v2, t, kk) => {
        const a = P(u, v),
          b = P(u2, v2);
        M.l(a[0], y, a[1], b[0], y2, b[1], t, kk);
      };
    for (const u of [-0.42, 0.42]) {
      L(u, 0, -2.6, u, 2, -1.7, 0.06, '#2c74b8');
      for (const v of [-1.7, -0.7]) L(u, 0, v, u, 2.9, v, 0.07, '#2c74b8');
      L(u, 2.8, -1.7, u, 2.8, -0.7, 0.05, '#e6b321');
      L(u, 2.12, -0.7, u, 0.36, 2.5, 0.05, k);
    }
    for (let i = 1; i < 6; i++) L(-0.42, i * 0.34, -2.6 + i * 0.153, 0.42, i * 0.34, -2.6 + i * 0.153, 0.04, '#d6dadc');
    let q = P(0, -1.2);
    M.b(q[0], 2, q[1], 0.86, 0.06, 1, '#e6b321', { r });
    q = P(0, 0.9);
    M.b(q[0], 1.13, q[1], 0.74, 0.03, 3.68, '#c8ced2', { r, rx: Math.atan2(1.76, 3.2) });
    q = P(0, 2.75);
    M.b(q[0], 0.28, q[1], 0.74, 0.03, 0.6, '#c8ced2', { r });
  };
  const dome = (M, x, z, R = 1.9) => {
    const n = 9,
      Y = [0, 0.45, 0.8, 1],
      K = ['#d13b2e', '#e6b321', '#2c8f58'];
    const P = (i, k) => {
      const a = (i / n) * TAU,
        e = Math.acos(Math.min(1, 1 - Y[k])),
        q = Math.sqrt(Math.max(0, 1 - Y[k] * Y[k]));
      void e;
      return [x + Math.cos(a) * R * q, Y[k] * R * 0.95, z + Math.sin(a) * R * q];
    };
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        M.l(...P(i, k), ...P(i, k + 1), 0.05, K[k]);
        if (k) M.l(...P(i, k), ...P(i + 1, k), 0.05, K[k]);
        if (k < 2) M.l(...P(i, k), ...P(i + 1, k + 1), 0.04, K[(k + 1) % 3]);
      }
  };
  const tree = (o, x, z, h, r, ch) => o.tr.push([x, z, h, r, ch]);
  /* k: { w, d: room it needs, h: height, g: colour of its ground, f(M, R, o): parts } */
  const K = {
    gas: {
      w: 34,
      d: 24,
      h: 9.4,
      g: '#a3a39e',
      f(M, R, o) {
        const v = o.v;
        for (const x of [-12, -4, 4, 12]) M.p(x, -2.2, 0.14, 15, '#e9e9e2');
        for (const x of [-8, 0, 8]) {
          M.b(x, 0.18, -2.2, 1.25, 0.2, 7.6, '#cbcbc5');
          for (const s of [-1, 1]) {
            M.b(x, 0.19, -2.2 + s * 3.7, 1.3, 0.23, 0.34, '#e6b01a');
            M.sh('pump', x, 1.18, -2.2 + s * 1.95, 0.98, 1.82, 0.62, '#ffffff', { br: 1, tag: 'pump' });
            for (const e of [-0.4, 0.4]) M.c(x + e, 0.62, -2.2 + s * 3.35, 0.06, 0.9, '#e6b01a');
          }
          M.b(x, 0.62, -2.2, 0.42, 0.72, 0.42, '#3a4045');
          M.b(x, 2.9, -2.2, 0.44, 5, 0.44, W1);
          M.b(x, 1.9, -2.2, 0.5, 0.9, 0.5, '#ffffff', { f: 5 });
        }
        for (const s of [-1, 1])
          for (const e of [-1, 1]) M.b(s * 6.8, 5.75, -2.2 + e * 3.6, 13.6, 0.62, 7.2, '#eff0ef');
        for (const e of [-1, 1]) {
          for (const s of [-1, 1]) M.b(s * 6.8, 5.85, -2.2 + e * 7.3, 13.6, 1, 0.14, '#ffffff', { f: 5, g: 0.55 });
          M.b(0, 5.9, -2.2 + e * 7.4, 9.6, 0.9, 0.06, '#ffffff', { t: 'oil' + v, g: 0.9 });
          M.b(0, 5.3, -2.2 + e * 7.36, 27.2, 0.1, 0.05, '#ffffff', { g: 1.4 });
          M.b(e * 13.66, 5.85, -2.2, 0.14, 1, 14.7, '#ffffff', { f: 5, g: 0.55 });
        }
        for (const x of [-10, -4, 4, 10]) for (const z of [-7, -2.2, 2.6]) M.b(x, 5.42, z, 1.5, 0.05, 0.8, '#ffffff', { g: 4 });
        for (const x of [-9, 7]) M.b(x, 6.3, -1, 1.2, 0.5, 0.9, '#b7bbbd');
        shop(M, 0.5, 8.7, 15, 5.2, 3.6, 'mart' + (v % 3), R);
        M.b(-10.6, 1.05, 8.4, 1.1, 1.9, 0.8, '#ffffff', { t: 'vend', g: 0.8 });
        M.b(-9.3, 1.05, 8.4, 1.1, 1.9, 0.8, '#ffffff', { t: 'vend', g: 0.8 });
        for (let i = 0; i < 9; i++) M.c(-12.4 - (i % 3) * 0.72, 0.22 + ((i / 3) | 0) * 0.25, 10.4, 0.33, 0.24, '#141517');
        M.b(12.4, 1.35, 9.4, 4.4, 2.6, 0.12, '#4a90c2');
        M.b(12.4, 2.75, 7.8, 4.8, 0.14, 3.6, '#4a90c2');
        for (const x of [10.2, 14.6]) M.b(x, 1.35, 6.2, 0.14, 2.7, 0.14, W1);
        M.b(15.2, 0.85, 2, 0.5, 1.6, 0.42, RED);
        for (const x of [-15.3, -13.1]) M.b(x, 2.1, -10.4, 0.2, 4.2, 0.2, '#c8ccce');
        M.b(-14.2, 6.3, -10.4, 2.7, 4.6, 0.36, '#ffffff', { t: 'price' + v, g: 0.9 });
        M.b(-14.2, 8.85, -10.4, 2.9, 0.5, 0.42, '#ffffff', { f: 5, g: 0.6 });
        for (const x of [-15.6, 15.6]) M.b(x, 0.3, 0, 0.3, 0.45, 20, '#b9bab5', { st: 0 });
        for (const x of [-8, 0, 8]) for (const s of [-1, 1]) if (R() < 0.42) o.cars.push([x + s * 2.35, -2.2 + (R() - 0.5) * 3.4, R() < 0.5 ? 0 : Math.PI]);
        for (const x of [5, 8, 11]) tree(o, x + 4, 11, 3.6, 1.5, 0);
      },
    },
    shop: {
      w: 34,
      d: 24,
      h: 8,
      g: '#5d6063',
      f(M, R, o) {
        const v = o.v % 3;
        shop(M, -4, 7.2, 19, 8, 3.9, 'mart' + v, R, '#dcd8cc');
        M.p(-4, 2.4, 20, 1.6, '#b9b6ac');
        for (let i = 0; i < 10; i++) {
          const x = -13.5 + i * 2.8;
          M.p(x, -1.2, 0.12, 5, '#eeeeea');
          if (i < 9) {
            M.b(x + 1.4, 0.13, 0.9, 1.7, 0.13, 0.17, '#e9e7dd');
            if (R() < 0.55) o.cars.push([x + 1.4, -1.3, R() < 0.7 ? 0 : Math.PI]);
          }
        }
        for (let i = 0; i < 6; i++) M.p(9 + i * 1.05, -8.6, 0.5, 3.4, '#eeeeea');
        M.b(-12.5, 1.05, 2.3, 1.1, 1.9, 0.75, '#ffffff', { t: 'vend', g: 0.9 });
        for (const x of [4.2, 4.9]) M.b(x, 0.55, 2.7, 0.55, 0.95, 0.5, ['#3f7d57', '#2f6fa8'][x > 4.5 ? 1 : 0]);
        for (let i = 0; i < 6; i++) M.l(9.5 + i * 0.7, 0.05, 4.4, 9.5 + i * 0.7, 0.75, 4.1, 0.04, ST);
        M.l(9.2, 0.5, 4.25, 13.4, 0.5, 4.25, 0.045, ST);
        M.c(14.6, 3.6, -10, 0.13, 7.2, '#c4c9cc');
        M.b(14.6, 6.4, -10, 3.4, 2.2, 0.3, '#ffffff', { t: 'mart' + v, g: 1 });
        M.b(14.6, 4.7, -10, 1.6, 1.1, 0.24, '#ffffff', { t: 'p', g: 0.7 });
        lamp(M, -15.5, -8, 5.4);
        lamp(M, 2, -10.6, 5.4);
        for (let i = 0; i < 4; i++) tree(o, -15 + i * 2.2, 11.2, 4.2, 1.7, R() < 0.4 ? 1 : 0);
        tree(o, 13, 9.5, 5.5, 2.3, 1);
      },
    },
    market: {
      w: 57,
      d: 33,
      h: 14,
      g: '#5b5e61',
      add: [[0, 8.2, 46, 14, 8.6, 0.32, 3]],
      f(M, R, o) {
        const v = o.v % 3;
        for (const x of [-9, 9]) for (const z of [2.2, 8]) M.b(x, 10, z, 0.24, 2.8, 0.24, ST);
        M.b(0, 11.3, 1.4, 22, 3.6, 0.4, '#ffffff', { t: 'big' + v, g: 1 });
        for (const x of [-7, 7]) M.c(x, 2, -2.2, 0.16, 4, W1);
        M.b(0, 4.1, -0.6, 17, 0.3, 4.4, '#dfe1e0');
        M.b(0, 4.1, -2.86, 17, 0.55, 0.14, ['#157a3e', '#c9381f', '#1e3a78'][v], { g: 0.6 });
        M.p(0, -0.4, 46, 3, '#c4c0b4');
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 18; i++) {
            const x = -25 + i * 2.75,
              z = -5.6 - r * 7.8;
            M.p(x, z, 0.12, 4.9, '#eeeeea');
            if (i < 17 && R() < 0.62) o.cars.push([x + 1.37, z, R() < 0.6 ? 0 : Math.PI]);
          }
        for (const x of [-16, 16]) {
          for (const e of [-1.6, 1.6]) M.l(x + e, 0, -2.6, x + e, 2.2, -2.2, 0.06, ST);
          M.b(x, 2.3, -1.9, 3.6, 0.05, 1.9, '#9fc4d6', { rx: 0.18, f: 3 });
          for (let i = 0; i < 6; i++) M.b(x - 1 + i * 0.36, 0.62, -1.7, 0.05, 0.62, 0.9, '#c9ced1', { f: 6 });
        }
        for (const x of [-22, -7, 8, 23]) lamp(M, x, -9.5, 6);
        for (let i = 0; i < 9; i++) tree(o, -26 + i * 6.5, -15.6, 4.4, 1.9, i % 3 === 0 ? 1 : 0);
      },
    },
    park: {
      w: 38,
      d: 24,
      h: 6,
      g: '#5d7f36',
      n: 1,
      f(M, R, o) {
        M.p(0, 0, 2.4, 24, '#c9b795', { y: 0.08 });
        M.p(-9, 0, 18, 2.2, '#c9b795', { y: 0.083 });
        M.p(10, -3, 15, 13, '#d8c79f', { y: 0.081 });
        slide(M, 6, -5.4, 0.3);
        swing(M, 13, -6.8, 0, 3);
        dome(M, 13.6, -0.6);
        for (const [x, z, k] of [
          [7.4, 1.4, '#e8b52a'],
          [9.2, 2, '#d8443a'],
        ]) {
          M.c(x, 0.28, z, 0.1, 0.45, '#666c70');
          M.b(x, 0.68, z, 0.34, 0.32, 0.86, k);
          M.sh('sph', x, 0.98, z + 0.42, 0.36, 0.4, 0.4, k);
        }
        M.l(3.6, 0.62, -0.6, 7, 0.3, -2.2, 0.1, '#2c8f58');
        for (const e of [-1, 1]) {
          M.b(16.4, 0.16, 3.2 + e * 1.8, 3.8, 0.3, 0.22, '#b98d5a');
          M.b(16.4 + e * 1.8, 0.16, 3.2, 0.22, 0.3, 3.6, '#b98d5a');
        }
        M.p(16.4, 3.2, 3.4, 3.4, '#e6d6ac', { y: 0.12 });
        /* a shelter */
        for (const x of [-15.6, -11.4]) for (const z of [5.4, 9]) M.b(x, 1.25, z, 0.16, 2.5, 0.16, '#6a4527');
        M.sh('roof', -13.5, 3.15, 7.2, 6.4, 1.7, 5.6, '#4f5c56');
        M.b(-13.5, 0.7, 7.2, 1.8, 0.08, 0.8, WD);
        for (const z of [6.3, 8.1]) M.b(-13.5, 0.42, z, 1.8, 0.07, 0.34, WD);
        M.b(-13.5, 0.35, 7.2, 0.2, 0.7, 0.2, '#6a4527');
        bench(M, -6, 1.9, Math.PI);
        bench(M, -10, -1.9, 0);
        bench(M, 2.2, 6, -Math.PI / 2);
        bench(M, -2.2, -7, Math.PI / 2);
        bench(M, 8, 4.4, Math.PI);
        for (const [x, z] of [
          [-1.8, 10.4],
          [1.8, -10.4],
          [-17, 1.8],
          [4, 3.6],
        ])
          lamp(M, x, z, 3.6);
        M.c(-3.2, 0.45, 3.4, 0.24, 0.9, '#9a9d9c');
        fence(M, 3, -11, 18, -11, 1.1, '#e4e6e4');
        const T = [
          [-17, -9.6],
          [-12.5, -8.4],
          [-7, -10],
          [-4.6, -4.6],
          [-16.6, -4.4],
          [-8, 6],
          [-4.6, 9.6],
          [-17.4, 10.6],
          [5, 9.4],
          [10, 10.2],
          [15.6, 9.4],
          [17.6, -9],
          [2.6, -9.4],
        ];
        T.forEach(([x, z], i) => tree(o, x + R() - 0.5, z + R() - 0.5, 6 + R() * 5, 2.8 + R() * 1.8, i % 5 === 4 ? 0 : 1));
      },
    },
    court: {
      w: 44,
      d: 25,
      h: 10,
      g: '#3c6b54',
      f(M, R, o) {
        /* tennis on the left, basketball on the right */
        M.p(-11, 0, 18.6, 21.6, '#2f6d9e');
        M.p(-11, 0, 8.23 + 2.74, 0.09 + 23.77 - 6, '#3479ad', { y: 0.088 });
        const q = (x, z, w, d, c = '#f5f5f0') => M.p(x, z, w, d, c, { y: 0.094 });
        for (const x of [-5.48, -4.11, 4.11, 5.48]) q(-11 + x, 0, 0.09, 19);
        for (const z of [-9.5, 9.5]) q(-11, z, 10.97, 0.1);
        for (const z of [-5.2, 5.2]) q(-11, z, 8.23, 0.08);
        q(-11, 0, 0.08, 10.4);
        for (const x of [-6.2, 6.2]) M.c(-11 + x, 0.55, 0, 0.05, 1.1, '#23282c');
        M.b(-11, 0.5, 0, 12.4, 0.86, 0.012, '#23282c', { f: 6 });
        M.b(-11, 0.95, 0, 12.4, 0.07, 0.03, W1);
        M.b(-3.6, 1.5, 0, 0.5, 0.06, 0.6, '#c9ced1');
        for (const e of [-0.22, 0.22]) for (const z of [-0.5, 0.5]) M.l(-3.6 + e, 0, z, -3.6 + e, 1.5, z * 0.4, 0.04, '#c9ced1');
        M.p(11, 0, 18, 21.6, '#b4552e');
        M.p(11, -7.8, 4.9, 5.8, '#2f6d9e', { y: 0.088 });
        M.p(11, 7.8, 4.9, 5.8, '#2f6d9e', { y: 0.088 });
        for (const x of [-7.5, 7.5]) q(11 + x, 0, 0.09, 21);
        for (const z of [-10.5, 0, 10.5]) q(11, z, 15, 0.09);
        for (const s of [-1, 1]) {
          q(11, s * 4.9, 4.9, 0.08);
          for (const x of [-2.45, 2.45]) q(11 + x, s * 7.7, 0.08, 5.6);
          hoop(M, 11, s * 11, s > 0 ? Math.PI : 0);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI,
              b = ((i + 1) / 12) * Math.PI;
            M.l(11 + Math.cos(a) * 6.75, 0.1, s * (9.4 - Math.sin(a) * 6.75), 11 + Math.cos(b) * 6.75, 0.1, s * (9.4 - Math.sin(b) * 6.75), 0.08, '#f5f5f0', { st: 0, s: 'box', t2: 0.02 });
          }
        }
        fence(M, -21.5, -12, 21.5, -12, 3.2);
        fence(M, -21.5, 12, 21.5, 12, 3.2);
        fence(M, -21.5, -12, -21.5, 12, 3.2);
        fence(M, 21.5, -12, 21.5, 7, 3.2);
        fence(M, 0.6, -12, 0.6, 12, 2.4);
        for (const [x, z] of [
          [-20.6, -11.2],
          [20.6, -11.2],
          [-20.6, 11.2],
          [20.6, 11.2],
        ])
          mast(M, x, z, 9.4, x * 0.4, 0);
        bench(M, -20.4, 0, Math.PI / 2);
        bench(M, 20.4, -3, -Math.PI / 2);
        void R;
        void o;
      },
    },
    shrine: {
      w: 32,
      d: 24,
      h: 14,
      g: '#a9a08d',
      f(M, R, o) {
        const V = '#c8391f';
        M.p(0, -4.5, 2.6, 15, '#8f8c84');
        for (let i = 0; i < 8; i++) M.b(0, 0.11, -10.8 + i * 1.75, 2.4, 0.06, 1.55, i % 2 ? '#a5a199' : '#9a968d', { st: 0 });
        /* gate */
        for (const x of [-2.4, 2.4]) {
          M.l(x * 1.06, 0, -9.6, x, 4.9, -9.6, 0.44, V);
          M.c(x * 1.06, 0.22, -9.6, 0.34, 0.44, '#26201c');
        }
        M.b(0, 3.95, -9.6, 5.9, 0.3, 0.26, V);
        M.b(0, 5, -9.6, 5.6, 0.34, 0.42, V);
        for (const s of [-1, 1]) {
          M.l(s * 2.6, 5.05, -9.6, s * 3.9, 5.34, -9.6, 0.42, V, { s: 'box', t2: 0.36 });
          M.l(s * 2.6, 5.3, -9.6, s * 4.05, 5.62, -9.6, 0.5, '#26201c', { s: 'box', t2: 0.14 });
        }
        M.b(0, 5.27, -9.6, 5.4, 0.14, 0.52, '#26201c');
        M.b(0, 4.5, -9.6, 0.5, 0.8, 0.12, '#26201c');
        /* lanterns of stone */
        for (const s of [-1, 1])
          for (const z of [-7.2, -3.4, 0.2]) {
            const x = s * 2.7;
            M.c(x, 0.12, z, 0.34, 0.24, '#8d8a80');
            M.c(x, 0.62, z, 0.12, 0.8, '#98958b');
            M.b(x, 1.16, z, 0.46, 0.34, 0.46, '#a19e94', { g: 1.2 });
            M.sh('roof', x, 1.46, z, 0.9, 0.36, 0.9, '#86837a');
          }
        /* hall */
        M.b(0, 0.35, 6.2, 12.6, 0.7, 8.6, '#8d8a80');
        for (let i = 0; i < 4; i++) M.b(0, 0.1 + i * 0.16, 1.1 + i * 0.32, 3.4, 0.16, 0.36, '#9a968d');
        for (const x of [-5.2, -1.8, 1.8, 5.2]) for (const z of [2.7, 9.6]) M.c(x, 2.3, z, 0.17, 3.2, V);
        for (const x of [-5.2, 5.2]) M.c(x, 2.3, 6.2, 0.17, 3.2, V);
        for (const x of [-3.5, 3.5]) M.b(x, 2.2, 3.4, 3.1, 2.9, 0.1, '#ffffff', { t: 'shoji', g: 1.5 });
        M.b(0, 2.2, 3.4, 3.3, 2.9, 0.1, '#ffffff', { t: 'shoji', g: 1.5 });
        for (const s of [-1, 1]) M.b(s * 5.15, 2.2, 6.4, 0.12, 2.9, 6, '#efe8d8');
        M.b(0, 2.2, 9.5, 10.2, 2.9, 0.12, '#efe8d8');
        M.b(0, 3.95, 6.2, 11.6, 0.26, 7.9, '#6a4527');
        M.sh('roof', 0, 6, 6.2, 16.4, 4.4, 12.4, '#3f6a5c');
        M.b(0, 8.35, 6.2, 6.6, 0.42, 0.5, '#2d4d43');
        for (const s of [-1, 1]) M.l(s * 3.3, 8.4, 6.2, s * 3.7, 9.2, 6.2, 0.26, '#caa24a', { s: 'box' });
        M.b(-9.6, 0.5, -1, 1.6, 0.9, 0.9, '#8d8a80');
        for (const x of [-10.5, -8.7]) for (const z of [-1.6, -0.4]) M.b(x, 1.2, z, 0.12, 2.4, 0.12, '#6a4527');
        M.sh('roof', -9.6, 2.85, -1, 3.2, 1, 2.6, '#4f5c56');
        const T = [
          [-14, -9],
          [-13, 3],
          [-12.4, 9],
          [12.6, 9.4],
          [13.4, 3],
          [12, -3],
          [13.6, -9],
          [-8, -8],
          [8.2, -7.6],
        ];
        T.forEach(([x, z], i) => tree(o, x + R(), z + R(), 9 + R() * 7, 3 + R() * 2, i % 3 === 1 ? 1 : 0));
      },
    },
    pagoda: {
      w: 26,
      d: 22,
      h: 33,
      g: '#a9a08d',
      t: 1,
      f(M, R, o) {
        const V = '#b8371f';
        M.b(0, 0.5, 0, 11, 1, 11, '#8d8a80');
        let y = 1;
        for (let i = 0; i < 5; i++) {
          const w = 7.4 - i * 0.75,
            h = i ? 2.5 : 3.6;
          for (const a of [-1, 1])
            for (const b of [-1, 1]) M.c((a * w) / 2, y + h / 2, (b * w) / 2, 0.2, h, V);
          for (const a of [-1, 1]) {
            M.b(0, y + h / 2, (a * w) / 2, w - 0.4, h - 0.2, 0.14, i ? '#efe8d8' : '#ffffff', i ? {} : { t: 'shoji', g: 1.2 });
            M.b((a * w) / 2, y + h / 2, 0, 0.14, h - 0.2, w - 0.4, '#efe8d8');
            M.b(0, y + 0.55, (a * (w + 1)) / 2, w + 1, 0.1, 0.1, V);
            M.b((a * (w + 1)) / 2, y + 0.55, 0, 0.1, 0.1, w + 1, V);
          }
          M.b(0, y + h + 0.12, 0, w + 1.6, 0.34, w + 1.6, '#6a4527');
          M.sh('roof', 0, y + h + 1.15, 0, w + 6, 2, w + 6, '#46574f');
          y += h + 1.7;
        }
        M.c(0, y + 3, 0, 0.12, 7, '#caa24a');
        for (let i = 0; i < 7; i++) M.c(0, y + 1.6 + i * 0.5, 0, 0.55 - i * 0.05, 0.1, '#caa24a');
        M.sh('sph', 0, y + 6.4, 0, 0.6, 0.7, 0.6, '#caa24a');
        for (const [x, z] of [
          [-10, -8],
          [10, -8.6],
          [-10.4, 7.6],
          [10.6, 8],
          [0, 9.6],
        ])
          tree(o, x, z, 8 + R() * 5, 3 + R() * 1.6, R() < 0.6 ? 1 : 0);
      },
    },
    deck: {
      w: 42,
      d: 28,
      h: 17,
      g: '#77797a',
      f(M, R, o) {
        const n = 5,
          fh = 3.1,
          CX = [-19, -9.5, 0, 9.5, 19],
          CZ = [-12, 0, 12],
          KC = ['#d9dcde', '#2a2f34', '#8f2a26', '#2c4f7c', '#c8ccce', '#e9e9e6', '#4c565d', '#b98a2c', '#16181a'];
        for (let l = 0; l <= n; l++) {
          const y = l * fh;
          if (l < n) for (const x of CX) for (const z of CZ) M.b(x, y + fh / 2 - 0.1, z, 0.6, fh - 0.26, 0.6, '#b8b8b2');
          if (!l) continue;
          for (let i = 0; i < 4; i++)
            for (let k = 0; k < 2; k++) {
              if (i === 3 && k === 1 && l < n) {
                M.l(9.6, y - fh + 0.1, 6, 19, y, 6, 11.6, '#9a9b97', { s: 'box', t2: 0.22 });
                continue;
              }
              M.b(-14.25 + i * 9.5, y, -6 + k * 12, 9.46, 0.24, 11.96, '#a9aaa5');
            }
          for (const s of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
              M.b(-14.25 + i * 9.5, y + 0.6, s * 12.05, 9.4, 1, 0.14, l % 2 ? '#e8e8e2' : '#dedfd9');
              M.b(-14.25 + i * 9.5, y + 1.2, s * 12.05, 9.4, 0.06, 0.06, ST);
            }
            for (let k = 0; k < 2; k++) M.b(s * 19.1, y + 0.6, -6 + k * 12, 0.14, 1, 11.8, '#e8e8e2');
          }
          for (let i = 0; i < 12; i++)
            for (const s of [-1, 1]) {
              if (s > 0 && i > 7) continue;
              if (R() < (l === n ? 0.35 : 0.6))
                M.sh('car', -16.6 + i * 2.75, y + 0.84, s * 8.9, 1.8, 1.46, 4.4, KC[(R() * KC.length) | 0], { r: s > 0 ? 0 : Math.PI, tag: 'car' });
            }
          if (l < n) for (const x of [-12, 0, 12]) M.b(x, y + fh - 0.32, 0, 1.6, 0.08, 0.2, '#ffffff', { g: 2.4 });
        }
        M.b(-19.6, n * fh + 1.6, -9.5, 0.3, 3.6, 4, '#ffffff', { t: 'p', g: 1 });
        for (const z of [-10.8, -8.2]) M.b(-19.3, n * fh + 1, z, 0.2, 2.4, 0.2, ST);
        M.c(-20.4, 3, -13.2, 0.1, 6, '#c4c9cc');
        M.b(-20.4, 5, -13.2, 2.4, 1.6, 0.2, '#ffffff', { t: 'prate', g: 0.9 });
        for (let i = 0; i < 9; i++) if (R() < 0.6) o.cars.push([-16.6 + i * 2.75, -8.9, 0]);
      },
    },
    clinic: {
      w: 52,
      d: 30,
      h: 32,
      g: '#8d9191',
      add: [
        [-4, 7, 36, 13, 27, 0.2, 3],
        [16, -1, 14, 16, 13, 0.21, 2],
      ],
      f(M, R, o) {
        for (const x of [-9, 1]) for (const z of [-3.4, -0.6]) M.c(x, 2, z, 0.16, 4, W1);
        M.b(-4, 4.15, -2.2, 13, 0.34, 5.4, W1);
        M.b(-4, 4.3, -4.95, 10.4, 1.9, 0.14, '#ffffff', { t: 'hosp', g: 0.9 });
        M.p(-4, -2.2, 14, 6, '#b84a3a');
        for (const [x, z] of [
          [-7, -2.4],
          [-1.6, -2.4],
        ]) {
          M.sh('car', x, 1.4, z, 2, 2.3, 5.4, '#f4f5f5', { r: Math.PI / 2, tag: 'car' });
          M.b(x, 1.3, z, 5, 0.22, 2.05, RED);
          M.b(x + 1.4, 2.62, z, 0.3, 0.2, 1.4, '#ff3a2a', { g: 3 });
        }
        for (const s of [0, Math.PI / 2]) M.b(-20, 7.4, -11, s ? 1.2 : 3.6, s ? 3.6 : 1.2, 0.6, '#cf2430', { g: 2 });
        for (const x of [-20.8, -19.2]) M.b(x, 2.8, -11, 0.18, 5.6, 0.18, ST);
        for (let i = 0; i < 11; i++) {
          const x = -14 + i * 2.75;
          M.p(x, -11, 0.12, 4.9, '#eeeeea');
          if (i < 10 && R() < 0.6) o.cars.push([x + 1.37, -11, 0]);
        }
        for (const x of [-22, 6, 22]) lamp(M, x, -7, 5);
        for (let i = 0; i < 6; i++) tree(o, -24, 12 - i * 4, 5, 2.1, i % 2);
        for (let i = 0; i < 3; i++) tree(o, 24.6, -13 + i * 3.4, 5, 2.1, 1);
      },
    },
    fire: {
      w: 37,
      d: 24,
      h: 23,
      g: '#8f9293',
      add: [
        [-3, 5.4, 24, 11, 10.6, 0.62, 2],
        [12.4, 6, 5.4, 5.4, 21, 0.62, 7],
      ],
      f(M, R, o) {
        for (let i = 0; i < 4; i++) {
          const x = -11.4 + i * 5.6;
          M.b(x, 2.1, -0.24, 4.7, 4, 0.12, '#ffffff', { t: 'shut' });
          M.p(x, -5.6, 0.14, 9, '#f0d23a');
        }
        M.b(-3, 5, -0.36, 13, 1.5, 0.16, '#ffffff', { t: 'fire', g: 0.9 });
        for (const x of [-8.6, 2.6]) {
          /* an engine out on the apron */
          M.b(x, 1.75, -5.4, 2.4, 2.2, 6.6, '#c4211f');
          M.b(x, 1.95, -9, 2.4, 1.9, 1.7, '#c4211f');
          M.b(x, 2.2, -9.87, 2.1, 0.95, 0.06, GLS, { f: 3 });
          M.b(x, 0.95, -6.2, 2.46, 0.2, 8, '#e8e8e4');
          M.b(x, 2.98, -9, 1.9, 0.2, 0.34, '#2a6bff', { g: 4 });
          for (const e of [-0.45, 0.45]) M.b(x + e, 3.05, -4.9, 0.07, 0.1, 6.4, '#c9ced1');
          for (let i = 0; i < 12; i++) M.b(x, 3.05, -7.8 + i * 0.52, 0.9, 0.05, 0.05, '#c9ced1');
          for (const s of [-1, 1]) for (const z of [-8.9, -4.6, -3.2]) M.c(x + s * 1.1, 0.5, z, 0.5, 0.3, '#121314', { rz: Math.PI / 2 });
        }
        for (const x of [-15.6, -14.6]) {
          M.c(x, 4.6, -10.4, 0.05, 9.2, W1);
          M.b(x + 0.75, 8.5, -10.4, 1.4, 0.9, 0.02, x < -15 ? '#ffffff' : '#c4211f');
        }
        lamp(M, 16, -9, 6);
        for (let i = 0; i < 4; i++) tree(o, 9 + i * 2.6, 11, 4.4, 1.8, i % 2);
        void R;
      },
    },
    fun: {
      w: 62,
      d: 37,
      h: 49,
      g: '#b9a98a',
      t: 1,
      f(M, R, o) {
        const HU = ['#e23b3b', '#1a7fd0', '#e8b11a', '#1b9a55', '#a6399c', '#f27a1c'],
          cx = -15,
          cy = 25,
          r = 22,
          n = 28;
        /* the wheel */
        for (const z of [-1.5, 1.5]) {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU,
              b = ((i + 1) / n) * TAU,
              P = (t, q) => [cx + Math.cos(t) * q, cy + Math.sin(t) * q, 3 + z];
            M.l(...P(a, r), ...P(b, r), 0.3, '#f2f2ee', { s: 'box' });
            M.l(...P(a, r - 1.8), ...P(b, r - 1.8), 0.18, '#f2f2ee', { s: 'box' });
            M.l(...P(a, r - 1.8), ...P(b, r), 0.12, '#d6d8d6');
            if (i % 2 === 0) M.l(cx, cy, 3 + z * 0.8, ...P(a, r), 0.14, HU[(i / 2) % 6]);
          }
          for (const s of [-1, 1]) M.l(cx + s * 9.5, 0, 3 + z * 3.4, cx, cy, 3 + z * 1.2, 0.8, '#2b6fa8', { s: 'box' });
          M.l(cx - 5.6, 10.5, 3 + z * 2.5, cx + 5.6, 10.5, 3 + z * 2.5, 0.4, '#2b6fa8', { s: 'box' });
        }
        M.c(cx, cy, 3, 1.1, 5, '#e8b11a', { rx: Math.PI / 2 });
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            x = cx + Math.cos(a) * (r + 0.1),
            y = cy + Math.sin(a) * (r + 0.1);
          M.l(x, y, 1.6, x, y, 4.4, 0.12, '#d6d8d6');
          M.sh('sph', x, y - 1.35, 3, 1.9, 2.1, 1.9, HU[i % 6], { tag: 'cab' });
          M.b(x, y - 1.25, 3, 1.96, 0.7, 1.5, GLS, { f: 3 });
        }
        /* a coaster round the edge */
        const N = 76,
          T = [];
        for (let i = 0; i < N; i++) {
          const t = (i / N) * TAU,
            h = 3 + 5.2 * Math.pow(Math.max(0, Math.sin(t * 1.0 + 0.9)), 1.2) * 1.9 + 2.2 * Math.max(0, Math.sin(t * 4 + 0.6));
          T.push([Math.cos(t) * 28.6 * (1 + 0.04 * Math.cos(4 * t)), h, Math.sin(t) * 16]);
        }
        for (let i = 0; i < N; i++) {
          const a = T[i],
            b = T[(i + 1) % N],
            dx = b[0] - a[0],
            dz = b[2] - a[2],
            l = Math.hypot(dx, dz),
            nx = -dz / l,
            nz = dx / l;
          for (const s of [-0.5, 0.5]) M.l(a[0] + nx * s, a[1], a[2] + nz * s, b[0] + nx * s, b[1], b[2] + nz * s, 0.14, RED);
          M.l(a[0], a[1] - 0.42, a[2], b[0], b[1] - 0.42, b[2], 0.26, '#f2f2ee');
          M.l(a[0] - nx * 0.5, a[1], a[2] - nz * 0.5, a[0] + nx * 0.5, a[1], a[2] + nz * 0.5, 0.08, '#f2f2ee');
          if (i % 3 === 0) {
            M.l(a[0] + nx * 1.1, 0, a[2] + nz * 1.1, a[0], a[1] - 0.4, a[2], 0.2, '#f2f2ee');
            M.l(a[0] - nx * 1.1, 0, a[2] - nz * 1.1, a[0], a[1] - 0.4, a[2], 0.2, '#f2f2ee');
          }
        }
        for (let i = 0; i < 5; i++) {
          const a = T[8 + i],
            b = T[9 + i],
            r2 = Math.atan2(b[0] - a[0], b[2] - a[2]);
          M.b((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.55, (a[2] + b[2]) / 2, 1.2, 0.8, 1.9, HU[i], { r: r2 });
        }
        /* a merry-go-round and stalls */
        M.c(12, 0.25, 2, 5.2, 0.4, '#d8443a');
        M.c(12, 2.4, 2, 0.6, 4.4, '#e8b11a');
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU,
            x = 12 + Math.cos(a) * 3.7,
            z = 2 + Math.sin(a) * 3.7;
          M.c(x, 2.4, z, 0.04, 4.2, '#e8c84a');
          M.sh('sph', x, 1.4 + (i % 3) * 0.25, z, 0.5, 0.62, 1.3, i % 2 ? '#f4f0e6' : '#7a4a2a', { r: -a });
          M.sh('sph', x - Math.sin(a) * 0.62, 1.95 + (i % 3) * 0.25, z + Math.cos(a) * 0.62, 0.28, 0.56, 0.42, i % 2 ? '#f4f0e6' : '#7a4a2a', { r: -a });
          M.b(x, 4.62, z, 1.9, 0.4, 0.12, HU[i % 6], { r: -a + Math.PI / 2, g: 1.2 });
        }
        M.sh('con', 12, 5.9, 2, 11, 2.4, 11, '#f0e2c0');
        for (let i = 0; i < 5; i++) {
          const x = -4 + i * 6.4,
            z = -10.6;
          for (const u of [-1.5, 1.5]) for (const v of [-1.1, 1.1]) M.b(x + u, 1.25, z + v, 0.09, 2.5, 0.09, W1);
          M.sh('roof', x, 2.95, z, 4, 1.2, 3.2, HU[i]);
          M.b(x, 0.6, z + 1.05, 3, 1.1, 0.1, HU[(i + 2) % 6]);
          M.b(x, 1.2, z - 0.9, 2.8, 1.2, 0.3, '#ffffff', { t: 'shelf1', g: 0.8 });
        }
        for (const x of [-5, 5]) M.c(22 + x, 3.4, 13, 0.24, 6.8, '#1a7fd0');
        M.b(22, 6.6, 13, 12, 1.6, 0.3, '#ffffff', { t: 'fun', g: 1 });
        for (const [x, z] of [
          [3, -6],
          [3, 9],
          [20, -5],
          [21, 7],
        ])
          lamp(M, x, z, 5);
        void o;
        void R;
      },
    },
    /* what a school has round its sports ground; lies over the ground of two blocks by two */
    yard: {
      w: 0,
      d: 0,
      h: 9,
      g: null,
      f(M, R, o) {
        const w = 46 + 22,
          d = 40;
        for (const s of [-1, 1]) goal(M, s * w * 0.36, 5, s > 0 ? -Math.PI / 2 : Math.PI / 2, 6, 2.2, 1.6);
        for (const s of [-1, 1]) hoop(M, s * 12, -d * 0.34, s > 0 ? -Math.PI / 2 : Math.PI / 2);
        for (let i = 0; i < 4; i++) {
          M.c(-w * 0.44 + i * 1.7, 0.9 + i * 0.14, d * 0.62, 0.045, 1.8 + i * 0.28, '#c9ced1');
          if (i < 3) M.l(-w * 0.44 + i * 1.7, 1.3 + i * 0.35, d * 0.62, -w * 0.44 + i * 1.7 + 1.7, 1.3 + i * 0.35, d * 0.62, 0.045, '#c9ced1');
        }
        swing(M, w * 0.3, d * 0.66, 0, 4);
        slide(M, w * 0.44, d * 0.62, Math.PI);
        dome(M, w * 0.17, d * 0.66, 2.1);
        for (const x of [-1.4, 0, 1.4]) {
          M.c(x, 4.4, -d * 0.5, 0.05, 8.8, W1);
          M.b(x + 0.7, 8.1, -d * 0.5, 1.3, 0.85, 0.02, x === 0 ? '#ffffff' : x < 0 ? '#1763ab' : '#178246');
        }
        M.b(0, 0.5, -d * 0.42, 2.4, 1, 1.6, '#b7bbbd');
        M.b(-9, 4.4, -d * 0.5, 1.6, 1.6, 0.2, '#ffffff', { t: 'clock', g: 0.6 });
        M.b(-9, 1.8, -d * 0.5, 0.2, 3.6, 0.2, ST);
        for (let i = 0; i < 9; i++) tree(o, -w * 0.5 + i * w * 0.125, d * 0.74, 6 + R() * 2, 2.8 + R(), 1);
      },
    },
  };
  Tw.K = K;
  const BR = ['#d4232c', '#e9781a', '#1763ab', '#178246'];
  const VA = 4,
    B = {};
  /* ================= choosing: called for each block of low houses while the city is laid out ================= */
  const PICK = [
    ['fun', 0.03],
    ['clinic', 0.05],
    ['market', 0.12],
    ['deck', 0.07],
    ['court', 0.08],
    ['fire', 0.035],
    ['pagoda', 0.015],
    ['shrine', 0.07],
    ['gas', 0.065],
    ['shop', 0.13],
    ['park', 0.4],
  ];
  const parts = (k, v) => {
    const id = k + v;
    if (!B[id]) {
      const M = maker(),
        o = { v, cars: [], tr: [] };
      K[k].f(M, RNG(v * 37 + k.length * 11 + 5), o);
      B[id] = { L: M.L, cars: o.cars, tr: o.tr };
    }
    return B[id];
  };
  const put = (k, x, z, a, w, d, r) => {
    const q = K[k],
      v = (r * 997) % VA | 0,
      c = Math.cos(a),
      s = Math.sin(a),
      p = { k, x, z, a, c, s, w, d, v, r: Math.hypot(w || 70, d || 60) / 2, h: q.h, st: 0 };
    if (City.bare?.(x, z, 14)) return parts(k, v) && p;
    Tw.P.push(p);
    const E = parts(k, v);
    for (const [u, t, W, D, H, sd, st] of q.add || []) City.add(x + c * u - s * t, z + s * u + c * t, W, D, H, a, sd, st);
    for (const [u, t, h, rr, ch] of E.tr) {
      const X = x + c * u - s * t,
        Z = z + s * u + c * t;
      if (City.cls(X, Z) === 1 || City.cls(X, Z) === 2) City.gard.push([X, Z, h, rr, (ch ? 2 : 0) + ((X * 0.37 + Z * 0.11) % 1 + 1) % 1]);
    }
    return p;
  };
  Tw.cell = (x, z, a, w, d, R, dc, keep) => {
    const inn = dc < 6800,
      v = R();
    if (v > (inn ? 0.6 : 0.14)) return 0;
    const c = Math.cos(a),
      s = Math.sin(a);
    for (const [u, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [0, 0],
    ])
      if (City.cls(x + (c * u * w - s * t * d) / 2, z + (s * u * w + c * t * d) / 2) !== 1) return 0;
    for (const q of keep) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < (q[2] + 30) ** 2) return 0;
    if (inn && v > 0.36) {
      /* two or three real apartment houses with a garden, not a row of little ones */
      const m = w > 96 ? 2 : 1,
        W = w / m;
      for (let i = 0; i < m; i++) {
        const u = (i - (m - 1) / 2) * W,
          h = 24 + R() * R() * 58,
          sd = R();
        City.add(x + c * u, z + s * u, Math.min(62, W * (0.55 + 0.2 * R())), Math.min(34, d * (0.36 + 0.2 * R())), h, a, sd, [1, 1, 2, 3, 5][(R() * 5) | 0]);
      }
      for (let i = 0; i < 11; i++) {
        const u = (R() - 0.5) * w * 0.94,
          t = d * 0.44 * (R() < 0.5 ? 1 : -1);
        City.gard.push([x + c * u - s * t, z + s * u + c * t, 5 + R() * 3, 2 + R() * 1.4, (R() < 0.4 ? 2 : 0) + R()]);
      }
      return m;
    }
    let t = 0;
    const F = PICK.filter(([k]) => K[k].w <= w + 2 && K[k].d <= d + 2 && (inn || !K[k].add) && (k !== 'fun' || dc < 5200));
    for (const f of F) t += f[1];
    if (!t) return 0;
    let q = R() * t,
      k = F[F.length - 1][0];
    for (const f of F)
      if ((q -= f[1]) <= 0) {
        k = f[0];
        break;
      }
    put(k, x, z, a + (R() < 0.5 ? Math.PI : 0), w, d, R());
    return 1;
  };
  Tw.school = (x, z, a, r) => put('yard', x, z, a, 0, 0, r);
  /* ================= drawing ================= */
  const vs =
    VCOM +
    `varying vec3 vC;varying vec2 vU;flat varying float vG;
#ifdef POOL
attribute vec4 aUv;
#else
attribute vec2 aFl;
#endif
void main(){
#ifdef POOL
 vC=color.rgb*instanceColor;if(aUv.z>0.){vU=aUv.xy+uv*aUv.zw;vG=fract(aUv.w*64.)*4.;}else{vU=vec2(uv.x>2.5&&uv.x<3.5?3.:aUv.x,0.);vG=aUv.y;}
#else
 vC=color.rgb;if(aFl.x>4.5)vC*=instanceColor;vU=uv;vG=aFl.y;
#endif
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);mat3 m=mat3(instanceMatrix);vN=normalize(mat3(modelMatrix)*(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const fs =
    VCOM +
    `varying vec3 vC;varying vec2 vU;flat varying float vG;uniform sampler2D tTw;
void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),a=vC;if(!gl_FrontFacing)n=-n;float D=length(vP-uCam),px=D*.0011;vec3 e=vec3(0.);float gl=0.,nt=uNt*uNt;
 if(vU.x<=1.01){vec4 t=texture2D(tTw,vU);a*=t.rgb;e=a*vG*nt;}
 else if(vU.x<2.5||vU.x>4.5&&vU.x<5.5){e=a*vG*nt;a*=.93+.14*vn(vP.xz*1.7+vP.y*2.3);}
 else if(vU.x<3.5){gl=.5;e=vec3(1.,.86,.62)*.05*nt;}
 else if(vU.x>5.5){vec2 q=vec2(dot(vP.xz,abs(n.y)>.6?vec2(1.,0.):normalize(vec2(-n.z,n.x)+1e-4)),abs(n.y)>.6?vP.z:vP.y)*9.;vec2 w=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float ln=max(w.x,w.y),fd=smoothstep(.02,.07,px);if(fd<.99&&ln<.43&&h1(gl_FragCoord.xy)>fd*.3)discard;if(fd>=.99&&h1(gl_FragCoord.xy)>.3)discard;}
 else{a*=.8+.34*FB(vP.xz,.35)+.1*VN(vP.xz,2.3);a*=1.-.3*smoothstep(.62,.8,FB(vP.xz+31.,.21));}
 if(vU.x>3.5&&vU.x<4.5&&a.g>1.25*a.r&&a.g>1.25*a.b){/* turf like the one around it */float g1=FB(vP.xz,.31),g2=VN(vP.xz,2.1);a=mix(vec3(.066,.098,.036),vec3(.13,.16,.066),FB(vP.xz,.035))*(.62+.5*g1+.26*g2);}
 a*=1.-.94*burnt(vP);float sv=sunVis(vP,n),ao=skyAO(vP,n);if(uWet>0.)a*=1.-.35*uWet*max(n.y,0.);
 float ct=mix(.62,1.,smoothstep(0.,1.3,vP.y-4.));vec3 c=litv(a,vP,n,mix(1.,ao,.7)*mix(1.,ct,step(n.y,.5)),sv);
 vec3 R=reflect(V,n);float sp=pow(max(dot(R,uSun),0.),60.);
 if(gl>0.){float F=gl*(.12+.88*pow(1.-max(dot(-V,n),0.),4.));c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z))+uSunC*pow(max(dot(R,uSun),0.),300.)*8.*sv,F);}
 else c+=uSunC*sp*.05*sv*(1.-burnt(vP));
 gl_FragColor=vec4(aerial(c+e,uCam,vP),1.);}`;
  const N3 = new THREE.Matrix3(),
    v0 = V3(),
    v1 = V3(),
    sc = V3();
  const merge = (L, lo) => {
    const visible = [];
    let n = 0;
    for (const m of L) {
      if (lo) {
        m.m.extractBasis(v0, v1, sc);
        const big = Math.max(v0.length(), v1.length(), sc.length()),
          mid = [v0.length(), v1.length(), sc.length()].sort((a, b) => a - b)[1];
        if (!m.st ? big * mid < 9 : big < 1.7 || (big < 4 && mid < 0.13) || m.f === 6) continue;
      }
      visible.push(m);
      n += SH[m.s][lo ? 1 : 0].p.length / 3;
    }
    // Count once, then pack the final attributes directly rather than
    // retaining temporary double arrays for position, normal, color, UV and flags.
    const P = new Float32Array(n * 3),
      U = new Float32Array(n * 2),
      n4 = new Int8Array(n * 4),
      c4 = new Uint16Array(n * 4),
      f2 = new Uint16Array(n * 2),
      H = THREE.DataUtils.toHalfFloat,
      h0 = H(0), h5 = H(5);
    let o = 0;
    for (const m of visible) {
      const g = SH[m.s][lo ? 1 : 0];
      N3.getNormalMatrix(m.m);
      const r = m.t ? RC[m.t] : null, k = g.k,
        hg = H(m.g),
        hr = k ? 0 : H(m.c.r), hc = k ? 0 : H(m.c.g), hb = k ? 0 : H(m.c.b);
      for (let i = 0, j = 0; i < g.p.length; i += 3, j += 2, o++) {
        v0.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m.m);
        v1.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(N3).normalize();
        const p3 = o * 3, p4 = o * 4, p2 = o * 2;
        P[p3] = v0.x;
        P[p3 + 1] = v0.y;
        P[p3 + 2] = v0.z;
        n4[p4] = Math.round(v1.x * 127);
        n4[p4 + 1] = Math.round(v1.y * 127);
        n4[p4 + 2] = Math.round(v1.z * 127);
        const fl = g.u[j] > 2.5 && g.u[j] < 3.5 && k ? 3 : m.f,
          br = m.br && k && k[i] > 0.9 && k[i + 1] > 0.9 && k[i + 2] > 0.9;
        c4[p4] = k ? H(m.c.r * k[i]) : hr;
        c4[p4 + 1] = k ? H(m.c.g * k[i + 1]) : hc;
        c4[p4 + 2] = k ? H(m.c.b * k[i + 2]) : hb;
        if (r) {
          U[p2] = r[0] + g.u[j] * r[2];
          U[p2 + 1] = r[1] + g.u[j + 1] * r[3];
        } else U[p2] = m.st ? (br ? 5 : fl) : 4;
        f2[p2] = m.f === 5 || br ? h5 : h0;
        f2[p2 + 1] = hg;
      }
    }
    /* 36 bytes a corner instead of 52, and none in the memory of the page once they are on the card */
    const g = new THREE.BufferGeometry(),
      half = (a, k) => {
        const b = new THREE.BufferAttribute(a, k);
        b.isFloat16BufferAttribute = true;
        return b;
      },
      set = (k, a) => {
        a.onUpload(function () {
          this.array = null;
        });
        g.setAttribute(k, a);
      };
    set('position', new THREE.BufferAttribute(P, 3));
    /* measured now: later the corners are gone */
    g.computeBoundingSphere();
    g.computeBoundingBox();
    set('normal', new THREE.BufferAttribute(n4, 4, true));
    set('color', half(c4, 4));
    set('uv', new THREE.BufferAttribute(U, 2));
    set('aFl', half(f2, 2));
    return g;
  };
  let DM = null,
    slab = null,
    cx = 1e9,
    cz = 1e9,
    dirty = 0;
  const GR = new Map(),
    gk = (i, j) => (j + 200) * 1000 + i + 200;
  Tw.make = () => {
    const tex = atlas();
    shapes();
    const u = { tTw: { value: tex } },
      mt = G.mat(vs, fs, { vc: !0, u, side: THREE.DoubleSide }),
      mp = G.mat(vs, fs, { vc: !0, u, d: { POOL: 1 }, side: THREE.DoubleSide });
    Tw.mt = mt;
    for (const p of Tw.P) {
      const k = gk(Math.floor(p.x / 500), Math.floor(p.z / 500));
      let l = GR.get(k);
      if (!l) GR.set(k, (l = []));
      l.push(p);
    }
    DM = {};
    const inst = (g, n, m) => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.setColorAt(0, C('#fff'));
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.frustumCulled = !1;
      o.count = 0;
      City.group.add(o);
      return o;
    };
    for (const k in K)
      for (let v = 0; v < VA; v++) {
        const id = k + v;
        if (!B[id]) continue;
        DM[id] = [inst(merge(B[id].L, 0), Math.ceil(NN / 2), mt), inst(merge(B[id].L, 1), Math.ceil(NF / 3), mt)];
      }
    /* the ground they stand on */
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
      n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const U = new Float32Array(n * 2),
      Fl = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      U[i * 2] = 4;
      Fl[i * 2] = 5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('aFl', new THREE.BufferAttribute(Fl, 2));
    slab = inst(g, L2 > 1 ? 2600 : 1200, mt);
    pools(mp, inst);
  };
  /* ---------- parts of opened places ---------- */
  const PO = {},
    NO = { box: L2 > 1 ? 4200 : 2200, cyl: L2 > 1 ? 2600 : 1300, con: 24, sph: 260, roof: 90, pump: 90, car: 420 };
  const pools = (m, inst) => {
    for (const s in NO) {
      const q = SH[s][0],
        g = new THREE.BufferGeometry(),
        n = q.p.length / 3;
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(q.k || new Float32Array(n * 3).fill(1), 3));
      const A = new THREE.InstancedBufferAttribute(new Float32Array(NO[s] * 4), 4);
      g.setAttribute('aUv', A);
      const o = inst(g, NO[s], m);
      PO[s] = { o, A, free: Array.from({ length: NO[s] }, (_, i) => NO[s] - 1 - i), top: 0 };
    }
  };
  const M4 = new THREE.Matrix4(),
    M5 = new THREE.Matrix4(),
    ONE = V3(1, 1, 1),
    Yx = V3(0, 1, 0),
    Qt = new THREE.Quaternion();
  const mat = (p) => M4.compose(v0.set(p.x, GY, p.z), Qt.setFromAxisAngle(Yx, -p.a), ONE);
  const OP = [];
  const shut = (p) => {
    for (const [s, i] of p.sl || []) {
      const q = PO[s];
      q.o.instanceMatrix.array.fill(0, i * 16, i * 16 + 16);
      q.o.instanceMatrix.needsUpdate = !0;
      q.free.push(i);
    }
    p.sl = null;
    p.st = 0;
    if (p.s) {
      p.s.mem = null;
      p.s.ix = [];
    }
    dirty = 1;
  };
  const open = (s) => {
    const p = s.pl;
    if (p.st) return;
    /* room for it: one that is still whole and lies behind closes again */
    const L = parts(p.k, p.v).L,
      need = {};
    for (const m of L) need[m.s] = (need[m.s] || 0) + 1;
    for (const k in need)
      while (PO[k].free.length < need[k]) {
        const i = OP.findIndex((q) => q !== p && !q.hit && (G.t - q.t0 > 2 || q.t0 > G.t));
        if (i < 0) return;
        shut(OP.splice(i, 1)[0]);
      }
    p.st = 1;
    p.t0 = G.t;
    p.sl = [];
    s.ix = [];
    OP.push(p);
    const T = mat(p).clone(),
      br = C(BR[p.v]);
    for (const m of L) {
      const q = PO[m.s],
        i = q.free.pop();
      M5.multiplyMatrices(T, m.m);
      q.o.setMatrixAt(i, M5);
      q.o.setColorAt(i, m.f === 5 || m.br ? (m.br ? br : br) : m.c);
      const r = m.t ? RC[m.t] : null;
      if (r) q.A.setXYZW(i, r[0], r[1], r[2], r[3]);
      else q.A.setXYZW(i, m.st ? (m.f === 5 ? 2 : m.f) : 4, m.g, 0, 0);
      q.top = Math.max(q.top, i + 1);
      q.o.count = q.top;
      q.o.instanceMatrix.needsUpdate = q.o.instanceColor.needsUpdate = q.A.needsUpdate = !0;
      p.sl.push([m.s, i]);
      if (m.st) {
        s.ix.push([q.o, i]);
      }
    }
    s.tags = L.filter((m) => m.st).map((m) => m.tag);
    dirty = 1;
  };
  /* still closed, and nothing really touches it? (a ball of radius r whose lowest point is at y) */
  const shutAt = (x, y, z, r) => {
    const p = shutAt.p,
      X = x - p.x,
      Z = z - p.z;
    return y > GY + p.h || Math.abs(p.c * X + p.s * Z) > (p.w || 70) / 2 + r || Math.abs(-p.s * X + p.c * Z) > (p.d || 60) / 2 + r;
  };
  /* ---------- it was hit ---------- */
  const hurt = (s, pt, v, off) => {
    const p = s.pl;
    p.hit = 1;
    if (p.k !== 'gas' || p.boom) return;
    const pumps = off.some((m) => s.tags[m.k] === 'pump');
    if (!pumps && (p.dmg = (p.dmg || 0) + off.length) < 26) return;
    ignite(p, pt);
  };
  const ignite = (p, pt) => {
    if (p.boom) return;
    p.boom = 1;
    const at = (u, y, t) => V3(p.x + p.c * u - p.s * t, GY + y, p.z + p.s * u + p.c * t);
    const L = [];
    for (const u of [-8, 0, 8]) for (const t of [-4.15, -0.25]) L.push(at(u, 1.2, t));
    L.sort((a, b) => a.distanceToSquared(pt) - b.distanceToSquared(pt));
    /* pump after pump, then what lies in the ground */
    let t = 0.02;
    L.forEach((q, i) => {
      Tw.Q.push([t, () => (i % 2 ? Bl.boom(q, 13, { v: V3(0, 6, 0) }) : Bl.big(q, V3(rn() * 5, 7, rn() * 5), 0.55))]);
      t += 0.16 + Math.random() * 0.34;
    });
    Tw.Q.push([t + 0.35, () => Bl.big(at(0, 1.5, 4), V3(0, 12, 0), 1.7)]);
  };
  Tw.ignite = ignite;
  Tw.near = (x, z, r) => {
    const o = [];
    for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++)
      for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++)
        for (const p of GR.get(gk(i, j)) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) o.push(p);
    return o;
  };
  /* is this spot part of one of them? */
  Tw.inside = (x, z, m = 0) => {
    for (let i = Math.floor((x - 40) / 500); i <= Math.floor((x + 40) / 500); i++)
      for (let j = Math.floor((z - 40) / 500); j <= Math.floor((z + 40) / 500); j++)
        for (const p of GR.get(gk(i, j)) || []) {
          const X = x - p.x,
            Z = z - p.z;
          if (Math.abs(p.c * X + p.s * Z) < (p.w || 46) / 2 + m && Math.abs(-p.s * X + p.c * Z) < (p.d || 40) / 2 + m) return p;
        }
    return null;
  };
  /* ---------- which ones are drawn, and how finely ---------- */
  const COLS = {};
  const refresh = (now) => {
    const c = G.cam.position;
    if (!now && !dirty && Math.hypot(c.x - cx, c.z - cz) < 90) return;
    dirty = 0;
    cx = c.x;
    cz = c.z;
    const L = Tw.near(cx, cz, FAR),
      n = {};
    for (const p of L) p.q = (p.x - cx) ** 2 + (p.z - cz) ** 2;
    L.sort((a, b) => a.q - b.q);
    const hi = Math.max(0, c.y - 60);
    let sn = 0;
    for (const id in DM) n[id] = [0, 0];
    for (const p of L) {
      const q = p.q + hi * hi;
      if (K[p.k].g && sn < slab.instanceMatrix.count) {
        M4.compose(v0.set(p.x, GY + 0.01, p.z), Qt.setFromAxisAngle(Yx, -p.a), v1.set(p.w + 1.4, 0.13, p.d + 1.4));
        slab.setMatrixAt(sn, M4);
        slab.setColorAt(sn++, (COLS[p.k] ??= C(K[p.k].g)));
      }
      if (!p.s && p.q < 1.2e6) {
        const s = (p.s = {
          kind: 'steel',
          x: p.x,
          z: p.z,
          rx: p.r * 0.9,
          rz: p.r * 0.9,
          h: GY + p.h,
          y0: GY,
          pl: p,
          open,
          hurt,
          shut: (x, y, z, r) => !p.st && ((shutAt.p = p), shutAt(x, y, z, r)),
          ix: [],
          objs: [],
          towers: K[p.k].t ? [{}] : null,
        });
        St.place(s);
      }
      if (p.st) continue;
      const id = p.k + p.v;
      let l = q < NEAR * NEAR ? 0 : 1;
      if (!l && n[id][0] >= DM[id][0].instanceMatrix.count) l = 1;
      if (l && n[id][1] >= DM[id][1].instanceMatrix.count) continue;
      const o = DM[id][l],
        i = n[id][l]++;
      o.setMatrixAt(i, mat(p));
      o.setColorAt(i, (COLS['b' + p.v] ??= C(BR[p.v])));
    }
    slab.count = sn;
    slab.instanceMatrix.needsUpdate = slab.instanceColor.needsUpdate = !0;
    for (const id in DM)
      for (const l of [0, 1]) {
        const o = DM[id][l];
        o.count = n[id][l];
        if (o.count) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = !0;
      }
    Tw.n = L.length;
  };
  /* parked cars belong to the traffic code, which knows how they are crushed */
  Tw.cars = (x, z, R, out) => {
    for (const p of Tw.near(x, z, R)) {
      if (p.st) continue;
      const E = parts(p.k, p.v);
      E.cars.forEach(([u, t, y], i) => out.push([p.x + p.c * u - p.s * t, p.z + p.s * u + p.c * t, y - p.a, (((p.x + i * 7.3) * 0.137) % 1 + 1) % 1]));
    }
  };
  Tw.step = (dt) => {
    if (!DM) return;
    refresh();
    if (!(dt > 0) || !Tw.Q.length) return;
    const go = [];
    Tw.Q = Tw.Q.filter((q) => (q[0] -= dt) > 0 || (go.push(q), 0));
    for (const q of go) q[1]();
  };
  /* fire or a heavy blow close by sets the pumps off too */
  Tw.blast = (p, r, pw) => {
    if (!DM || pw < 24) return;
    for (const q of Tw.near(p.x, p.z, r * 0.6 + 14)) if (q.k === 'gas' && !q.boom && p.y < GY + 30) Tw.Q.push([0.25 + Math.random() * 0.5, () => ignite(q, p)]);
  };
  Tw.reset = () => {
    Tw.Q.length = 0;
    while (OP.length) shut(OP.pop());
    for (const p of Tw.P) if (p.hit || p.boom) p.hit = p.boom = p.dmg = 0;
    dirty = 1;
  };
}
