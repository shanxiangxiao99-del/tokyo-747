/* The panels of a 747-400, laid out after the real aircraft: main panel, glareshield with mode control panel, aisle stand, overhead panel.
   Millimetres on the panels, metres in the room. Origin: the captain's eyes; the centre line of the aircraft is at x = .53. */
const Pd = { S: [] };
{
  const X = 0.53,
    { at, I, Mo, Pic, word } = Kt,
    LT = '#ebe6d8',
    mm = (F, x, y, z = 0, rx = 0, ry = 0, rz = 0) => F.clone().multiply(at(x / 1000, -y / 1000, z / 1000, rx, ry, rz));
  /* frames */
  const FM = (Pd.FM = at(X, -0.575, -0.895, -0.2)),
    FA = (Pd.FA = at(X, -0.787, -0.782, -0.93)),
    FS = (Pd.FS = at(X, -0.8235, -0.33, -Math.PI / 2)),
    FO = (Pd.FO = at(X, 0.558, -0.78, Math.PI / 2 - 0.235));
  /* the names round a rotary switch: [degrees clockwise from the top, name] */
  const dial = (m, x, y, d, L, h = 2.5, o = {}) => {
    for (const [a, s, e] of L) {
      const q = a * DEG,
        c = Math.sin(q),
        k = -Math.cos(q),
        r0 = d * 0.6,
        r1 = r0 + (o.t ?? 2.4),
        r2 = r1 + 1 + Math.abs(k) * h * 0.55 + (e || 0);
      m.line(
        [
          [x + c * r0, y + k * r0],
          [x + c * r1, y + k * r1],
        ],
        0.45,
      );
      if (s) m.t(s, x + c * r2, y + k * r2, h, { a: c > 0.3 ? 'l' : c < -0.3 ? 'r' : 'c', k: o.k });
    }
  };
  const box = (w, h, d, r, k, M) => Kt.put(Dk.rb(w, h, d, r, 3), k, M);
  const grp = (R, x, y, z, rx = 0) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.rotation.x = rx;
    R.add(o);
    return o;
  };
  const onBone = (o, f) => {
    const b = Kt.b;
    Kt.b = Kt.bone(o);
    f();
    Kt.b = b;
  };
  /* a needle or drum that turns about its own spot. Returns the object to turn */
  const pivot = (R, M, f, z = 0) => {
    const o = new THREE.Group();
    M.decompose(o.position, o.quaternion, o.scale);
    o.userData.q = o.quaternion.clone();
    o.userData.z = z;
    R.add(o);
    onBone(o, f);
    return o;
  };
  const turnTo = (Pd.turnTo = (o, a) => {
    o.quaternion.copy(o.userData.q).multiply(Pd.q.setFromAxisAngle(Pd.ax, -a));
  });
  void turnTo;
  Pd.q = new THREE.Quaternion();
  Pd.ax = V3(0, 0, 1);
  /* ================= the frame of a screen ================= */
  const GL = 0.214,
    FR = 0.238;
  let fp;
  const bezel = (M, w = FR, h = FR, gw = GL, gh = GL, r = 0.02, up = 0.009) => {
    const W = w * 1000,
      H = h * 1000;
    if (!fp || fp.w !== W) {
      fp = new Pic(W, H, 2.4);
      const m = Object.create(Mo.prototype);
      Object.assign(m, { p: fp, w: W, h: H, M, z: 0, ink: I.br });
      Kt.clip(fp, () => fp.flood(I.br.css, 1, 1));
      m.wear(2);
      for (const s of [0, 1]) {
        /* the corner brackets at the top */
        m.dr((g) => {
          const q = (p, c, l) => {
            g.beginPath();
            p.forEach((a, i) => (i ? g.lineTo(s ? W - a[0] : a[0], a[1]) : g.moveTo(s ? W - a[0] : a[0], a[1])));
            g.strokeStyle = c;
            g.lineWidth = l;
            g.stroke();
          };
          q(
            [
              [0, 31],
              [14, 31],
              [36, 7.5],
              [36, 0],
            ],
            'rgba(0,0,0,.5)',
            0.9,
          );
          q(
            [
              [0, 30.2],
              [13.4, 30.2],
              [35, 7],
            ],
            'rgba(255,238,212,.22)',
            0.5,
          );
        });
        m.screw(s ? W - 12 : 12, 12, 6.4);
        m.screw(s ? W - 5.6 : 5.6, H - 8, 4.2);
      }
      m.dr((g) => {
        g.fillStyle = '#d9d6cd';
        g.beginPath();
        g.arc(W - 15, H - 6, 2, 0, TAU);
        g.fill();
        g.fillStyle = '#6c6a64';
        g.beginPath();
        g.arc(W - 15, H - 6, 1.1, 0, TAU);
        g.fill();
      });
    }
    const uv = fp.uv(),
      a = w / 2,
      b = h / 2,
      c = gw / 2,
      d = gh / 2,
      S = [];
    /* ring of points: rounded opening inside, square rim outside */
    const add = (x, y) => {
      const k = Math.min(a / Math.max(1e-6, Math.abs(x)), b / Math.max(1e-6, Math.abs(y)));
      S.push([x, y, clamp(x * k, -a, a), clamp(y * k, -b, b)]);
    };
    for (let q = 0; q < 4; q++) {
      const sx = q === 0 || q === 3 ? 1 : -1,
        sy = q < 2 ? 1 : -1;
      for (let i = 0; i <= 7; i++) {
        const t = (q + i / 7) * (Math.PI / 2);
        add(sx * (c - r) + Math.cos(t) * r, sy * (d - r) + Math.sin(t) * r);
      }
    }
    const g = new THREE.BufferGeometry(),
      p = [],
      n = [],
      t = [],
      J = [],
      V = (x, y, z, nx, ny, nz) => {
        p.push(x, y, z);
        n.push(nx, ny, nz);
        t.push(mix(uv[0], uv[2], x / w + 0.5), mix(uv[1], uv[3], y / h + 0.5));
        return p.length / 3 - 1;
      },
      bv = 0.0016,
      N = S.length;
    for (let i = 0; i < N; i++) {
      const A = S[i],
        B = S[(i + 1) % N],
        f = 1 - (2 * bv) / w;
      /* front */
      const q = [
        V(A[0], A[1], up, 0, 0, 1),
        V(A[2] * f, A[3] * f, up, 0, 0, 1),
        V(B[2] * f, B[3] * f, up, 0, 0, 1),
        V(B[0], B[1], up, 0, 0, 1),
      ];
      J.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
    g.setIndex(J);
    Kt.put(g, { ...I.br, c: [1, 1, 1] }, M, (u, v) => [u, v]);
    /* rim and sides */
    for (const [x0, y0, x1, y1, nx, ny] of [
      [-a, -b, a, -b, 0, -1],
      [a, -b, a, b, 1, 0],
      [a, b, -a, b, 0, 1],
      [-a, b, -a, -b, -1, 0],
    ]) {
      const e = new THREE.BufferGeometry(),
        f = 1 - (2 * bv) / w,
        s = Math.SQRT1_2;
      e.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            x0,
            y0,
            0,
            x1,
            y1,
            0,
            x1,
            y1,
            up - bv,
            x0,
            y0,
            up - bv,
            x0,
            y0,
            up - bv,
            x1,
            y1,
            up - bv,
            x1 * f,
            y1 * f,
            up,
            x0 * f,
            y0 * f,
            up,
          ],
          3,
        ),
      );
      e.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(
          [
            nx,
            ny,
            0,
            nx,
            ny,
            0,
            nx,
            ny,
            0,
            nx,
            ny,
            0,
            nx * s,
            ny * s,
            s,
            nx * s,
            ny * s,
            s,
            nx * s,
            ny * s,
            s,
            nx * s,
            ny * s,
            s,
          ],
          3,
        ),
      );
      e.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      Kt.put(e, I.br, M);
    }
    /* the well down to the glass, with a black seal */
    const e = new THREE.BufferGeometry(),
      P = [],
      Q = [],
      K = [];
    for (let i = 0; i < N; i++) {
      const A = S[i],
        B = S[(i + 1) % N],
        l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (l < 1e-7) continue;
      const nx = -(B[1] - A[1]) / l,
        ny = (B[0] - A[0]) / l,
        o = P.length / 3;
      P.push(A[0], A[1], up, B[0], B[1], up, B[0], B[1], up - 0.007, A[0], A[1], up - 0.007);
      for (let j = 0; j < 4; j++) Q.push(nx * 0.8, ny * 0.8, 0.6);
      K.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    e.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    e.setIndex(K);
    Kt.put(e, I.bs, M);
    Kt.quad(M, -a, -b, a, b, 0.0004, I.gap);
  };
  /* ================= round instruments ================= */
  const inst = (F, x, y, d, like, f, k = 6) => {
    /* square case 3 inches wide with cut corners, black well, glass. f draws the dial, 100 units across the radius */
    const q = d / 2,
      m = new Mo(F, x - q - 8, y - q - 8, d + 16, d + 16, { d: 4, like: like?.m, s: 3 });
    if (!like)
      for (const [a, b] of [
        [6, 6],
        [d + 10, 6],
        [6, d + 10],
        [d + 10, d + 10],
      ])
        m.screw(a, b, 5);
    const M = m.at(q + 8, q + 8),
      r = q / 1000;
    m.sh(q + 8, q + 8, q * 1.02, 0.5, 0.06);
    Kt.turn(
      M,
      [
        [r * 1.07, 0],
        [r * 1.07, 0.003],
        [r * 1.03, 0.0044],
        [r * 0.985, 0.0044],
        [r * 0.965, 0.0016, 0, I.bm],
      ],
      44,
      I.bm,
    );
    const p = like?.p || new Pic(d, d, k);
    if (!like)
      Kt.clip(p, (g) => {
        g.fillStyle = '#0b0b0c';
        g.fillRect(-1, -1, d + 2, d + 2);
        g.translate(q, q);
        g.scale(q / 100, q / 100);
        f(g);
      });
    Kt.disc(M, r * 0.97, 0.0016, I.dial, p.uv(d * 0.015, d * 0.015, d * 0.97, d * 0.97), 40);
    return { m, p, M };
  };
  const tick = (g, a, r0, r1, w, c = LT) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
    g.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    g.stroke();
  };
  const hand = (l, w, k = I.pap, tail = 0.2) => {
    const M = at();
    Kt.put(
      new THREE.BufferGeometry()
        .setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            [
              -w,
              0,
              0,
              w,
              0,
              0,
              w * 0.8,
              l * 0.82,
              0,
              0,
              l,
              0,
              -w * 0.8,
              l * 0.82,
              0,
              -w * 1.2,
              -l * tail,
              0,
              w * 1.2,
              -l * tail,
              0,
            ],
            3,
          ),
        )
        .setAttribute('normal', new THREE.Float32BufferAttribute(new Array(7).fill([0, 0, 1]).flat(), 3))
        .setIndex([0, 1, 2, 0, 2, 4, 4, 2, 3, 5, 6, 1, 5, 1, 0]),
      k,
      M,
    );
    Kt.turn(
      M,
      [
        [w * 3, 0.0002],
        [w * 2.8, 0.001],
        [0, 0.0012],
      ],
      16,
      I.bk,
    );
  };
  const WHT = Kt.ink('#f2efe6', 0.6, 0, 0, 1);
  /* ================= main panel ================= */
  Pd.main = (R) => {
    Pd.racks();
    const clk = {},
      sel = {};
    for (const s of [-1, 1]) {
      const mir = (x, w) => (s < 0 ? x : -x - w);
      /* source selectors, outermost column */
      {
        const m = new Mo(FM, mir(-932, 106), -204, 106, 410, { like: sel.m, s: 2.5 });
        sel.m ||= m;
        m.dz([
          [7, 8],
          [99, 8],
          [7, 402],
          [99, 402],
          [7, 206],
          [99, 206],
        ]);
        for (const [y, t, L, a] of [
          [
            139,
            'FLT DIR',
            [
              [-60, 'L'],
              [0, 'C'],
              [60, 'R'],
            ],
            -60,
          ],
          [
            190,
            'NAV',
            [
              [-60, 'FMC L'],
              [0, 'FMC R'],
              [60, 'CDU'],
            ],
            -60,
          ],
          [
            241,
            'EIU',
            [
              [-75, 'L'],
              [-20, 'AUTO', 1],
              [30, 'C'],
              [80, 'R'],
            ],
            -20,
          ],
          [
            292,
            'IRS',
            [
              [-60, 'L'],
              [0, 'C'],
              [60, 'R'],
            ],
            -60,
          ],
          [
            343,
            'AIR DATA',
            [
              [-60, 'L'],
              [0, 'C'],
              [60, 'R'],
            ],
            -60,
          ],
        ]) {
          m.t(t, 53, y - 24.5, 3);
          dial(m, 53, y, 21, L, 2.4);
          m.sel(53, y, a, 21);
        }
        m.t('SOURCE SELECT', 53, 96, 3);
        m.line(
          [
            [24, 96],
            [12, 96],
            [12, 366],
            [94, 366],
            [94, 96],
            [82, 96],
          ],
          0.5,
        );
      }
      /* clock, and under it the radio compass */
      {
        const x = 778 * s;
        const T = new Mo(FM, mir(-824, 92), -204, 92, 90, { like: sel.a, s: 2 });
        if (!sel.a) {
          sel.a = T;
          T.dz([
            [7, 8],
            [85, 8],
            [7, 82],
            [85, 82],
          ]);
        }
        const q = inst(FM, x, -62, 80, clk.c, (g) => {
          for (let i = 0; i < 60; i++) tick(g, (i / 60) * TAU, 94, i % 5 ? 88 : 82, i % 5 ? 1.6 : 3);
          for (let i = 1; i < 7; i++)
            word(g, String(i * 10), Math.sin((i / 6) * TAU) * 69, -Math.cos((i / 6) * TAU) * 69, 13);
          word(g, 'GMT', 0, -47, 8);
          word(g, 'ET', -24, 48, 8);
          word(g, 'CHR', 24, 48, 8);
          g.fillStyle = '#040404';
          g.fillRect(-46, -40, 92, 27);
          g.fillRect(-34, 14, 68, 25);
          g.strokeStyle = '#3a3a3a';
          g.lineWidth = 1.4;
          g.strokeRect(-46, -40, 92, 27);
          g.strokeRect(-34, 14, 68, 25);
        });
        clk.c ||= q;
        Kt.m = 1;
        const L = Pd.lv.clk;
        Kt.quad(q.M, -0.0178, 0.0056, 0.0178, 0.0156, 0.0019, WHT, L[0]);
        Kt.quad(q.M, -0.0132, -0.0152, 0.0132, -0.0058, 0.0019, WHT, L[1]);
        Kt.m = 0;
        for (const [a, b] of [
          [-36, -36],
          [36, -36],
          [-36, 36],
          [36, 36],
        ])
          q.m.rd(48 + a * 1.12, 48 + b * 1.12, 8, { h: 6, n: 12, mark: 0 });
        q.m.t('GMT', 14, 20, 1.9).t('CHR', 82, 20, 1.9).t('DATE', 14, 78, 1.9).t('ET', 82, 78, 1.9);
        (Pd.sec ||= []).push(pivot(R, q.M.clone().multiply(at(0, 0, 0.0024)), () => hand(0.034, 0.0006, WHT, 0.25)));
        /* RMI: the card turns with the heading */
        const c = inst(FM, x, 45, 80, clk.r, (g) => {
          for (let i = 0; i < 8; i++) tick(g, (i / 8) * TAU, 99, 91, 3.4);
          word(g, 'VOR', -78, 84, 9);
          word(g, 'ADF', 78, 84, 9);
        });
        clk.r ||= c;
        const cd =
          Pd.card ||
          (Pd.card = (() => {
            const p = new Pic(74, 74, 6);
            Kt.clip(p, (g) => {
              g.fillStyle = '#0b0b0c';
              g.fillRect(-1, -1, 76, 76);
              g.translate(37, 37);
              g.scale(0.37, 0.37);
              for (let i = 0; i < 72; i++) tick(g, (i / 72) * TAU, 96, i % 2 ? 90 : 83, i % 2 ? 1.6 : 2.6);
              for (let i = 0; i < 12; i++) {
                g.save();
                g.rotate((i / 12) * TAU);
                word(g, ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'][i], 0, -68, 15);
                g.restore();
              }
            });
            return p;
          })());
        (Pd.rmi ||= []).push(
          pivot(R, c.M.clone().multiply(at(0, 0, 0.002)), () => Kt.disc(at(), 0.0355, 0, I.dial, cd.uv(), 40)),
        );
        (Pd.rmj ||= []).push(
          pivot(R, c.M.clone().multiply(at(0, 0, 0.0026)), () => {
            Kt.quad(at(), -0.0009, -0.028, 0.0009, 0.026, 0, WHT);
            Kt.put(new THREE.CircleGeometry(0.0042, 3, Math.PI / 2), WHT, at(0, 0.027, 0));
          }),
        );
        for (const a of [-1, 1]) c.m.rd(48 + a * 40, 88, 9, { h: 7, n: 12 });
        const Z = new Mo(FM, mir(-824, 92), 94, 92, 112, { like: sel.b, s: 2 });
        if (!sel.b) {
          sel.b = Z;
          Z.dz([
            [7, 8],
            [85, 8],
            [7, 104],
            [85, 104],
          ]);
        }
        Z.t('PNL', 46, 34, 2.4).rd(46, 58, 17, { a: -40 });
        dial(
          Z,
          46,
          58,
          18,
          [
            [-135, 'OFF'],
            [135, 'BRT'],
          ],
          2.2,
        );
      }
      /* over the two screens: which of them shows what, and the flight number */
      {
        const a = new Mo(FM, mir(-730, 156), -204, 156, 83, { like: sel.c, s: 2 });
        if (!sel.c) {
          sel.c = a;
          a.dz([
            [8, 8],
            [148, 8],
            [8, 75],
            [148, 75],
          ]);
          /* registration and the code the ground calls it by */
          a.fill(48, 34, 60, 30, '#1b1814', 1.4);
          a.frame(48.6, 34.6, 58.8, 28.8, 1.2, 0.35, '#8f887a');
          a.t('JA747S', 78, 43, 6.4, { w: 16 }).t('SELCAL  BG-HJ', 78, 54.4, 3.4).t('B747-446  LN 1163', 78, 60, 2);
        }
        const b = new Mo(FM, mir(-572, 178), -204, 178, 83, { like: sel.d, s: 3 });
        if (!sel.d) {
          sel.d = b;
          b.dz([
            [7, 10],
            [171, 10],
            [7, 74],
            [171, 74],
          ]);
          b.line(
            [
              [89, 20],
              [89, 76],
            ],
            0.5,
          );
        }
        const kn = (x, t, L, q) => {
          b.t(t, x, 23, 3);
          b.t('NORM', x, 31, 2.7);
          dial(
            b,
            x,
            54,
            22,
            [
              [-55, L[0], 0],
              [0, ''],
              [55, L[1], 0],
            ],
            2.6,
          );
          b.sel(x, 54, q, 22);
        };
        kn(48, 'INBD CRT', ['EICAS', 'PFD'], 0);
        kn(130, 'LWR CRT', ['EICAS PRI', 'ND'], 0);
        const c = new Mo(FM, mir(-392, 149), -204, 149, 83, { like: sel.e, s: 3 });
        if (!sel.e) {
          sel.e = c;
          c.dz([
            [7, 10],
            [142, 10],
            [7, 74],
            [142, 74],
          ]);
          c.t('FLIGHT NUMBER', 50, 36, 2.4);
          /* the counter: white figures on black drums */
          c.shr(28, 41, 44, 17, 0.5, 2);
          c.fill(28, 41, 44, 17, '#0a0a0a', 1.4);
          for (let i = 0; i < 4; i++) {
            c.fill(30 + i * 10.4, 42.6, 9.2, 13.8, '#161617', 0.6);
            c.t('0747'[i], 34.6 + i * 10.4, 49.6, 8, { w: 13 });
          }
        }
        Kt.plate(c.at(50, 49.5), -0.0236, -0.0104, 0.0236, -0.0088, 0, 0.0014, I.br);
        Kt.plate(c.at(50, 49.5), -0.0236, 0.0088, 0.0236, 0.0104, 0, 0.0014, I.br);
        for (let i = 0; i < 4; i++) c.rd(34.6 + i * 10.4, 67, 7, { h: 5, n: 14, mark: 0 });
      }
    }
    /* under the captain's screens: brakes */
    {
      const a = new Mo(FM, -730, 121, 208, 85, { s: 2 });
      a.dz([
        [8, 8],
        [200, 8],
        [8, 77],
        [200, 77],
      ]);
      a.t('MAP LIGHT', 60, 26, 2.6).rd(60, 48, 17, { a: -120, two: 0.5 });
      dial(
        a,
        60,
        48,
        18,
        [
          [-135, 'OFF'],
          [135, 'BRT'],
        ],
        2.2,
      );
      a.t('UTILITY', 140, 26, 2.6).rd(140, 48, 14, { a: 100 });
      dial(
        a,
        140,
        48,
        15,
        [
          [-135, 'OFF'],
          [135, 'BRT'],
        ],
        2.2,
      );
      const m = new Mo(FM, -520, 121, 278, 85, { s: 3 });
      m.dz([
        [8, 8],
        [270, 8],
        [8, 77],
        [270, 77],
      ]);
      m.t('BRAKE SOURCE', 62, 20, 2.7);
      m.shr(48, 26, 28, 14, 0.5, 2);
      Kt.plate(m.at(62, 33), -0.0145, -0.0075, 0.0145, 0.0075, 0, 0.0022, I.bk);
      m.lit(
        62,
        33,
        26,
        12,
        9,
        (g, w, h) => {
          word(g, 'BRAKE', w / 2, 3.6, 2.7, { c: '#ffab3a', k: 0.9 });
          word(g, 'SOURCE', w / 2, 8.2, 2.7, { c: '#ffab3a', k: 0.9 });
        },
        { z: 2.4 },
      );
      const q = inst(
        mm(FM, -520, 121, 3),
        126,
        42,
        50,
        null,
        (g) => {
          /* pounds per square inch, in thousands */
          for (let i = 0; i <= 16; i++) tick(g, (-140 + i * 17.5) * DEG, 90, i % 4 ? 80 : 72, i % 4 ? 2.4 : 5);
          for (let i = 0; i <= 4; i++)
            word(g, String(i), Math.sin((-140 + i * 70) * DEG) * 55, -Math.cos((-140 + i * 70) * DEG) * 55, 19);
          g.strokeStyle = '#f0b429';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(0, 0, 94, (-230 + 5) * DEG, (-230 + 65) * DEG);
          g.stroke();
          g.strokeStyle = '#35b04a';
          g.beginPath();
          g.arc(0, 0, 94, (-230 + 190) * DEG, (-230 + 240) * DEG);
          g.stroke();
          word(g, 'BRAKE', 0, 38, 11);
          word(g, 'PRESS', 0, 53, 11);
          word(g, 'PSI X 1000', 0, 74, 8.5);
        },
        8,
      );
      Pd.brk = pivot(R, q.M.clone().multiply(at(0, 0, 0.0022)), () => hand(0.0205, 0.0008, WHT, 0.28));
      m.t('AUTOBRAKES ON AISLE STAND', 216, 24, 1.9);
      m.t('CHECK ACCUMULATOR PRECHARGE 750 PSI', 212, 33, 1.7);
      m.pb(212, 54, 9);
      m.t('PARK BRAKE TEST', 212, 65, 2);
    }
    /* under the first officer's screens: ground proximity */
    {
      const m = new Mo(FM, 243, 121, 278, 85, { s: 3 });
      m.dz([
        [8, 8],
        [270, 8],
        [8, 77],
        [270, 77],
      ]);
      m.t('GND PROX', 139, 11, 3.4);
      m.line(
        [
          [108, 11],
          [22, 11],
          [22, 16],
        ],
        0.6,
      ).line(
        [
          [170, 11],
          [256, 11],
          [256, 16],
        ],
        0.6,
      );
      const S = [
        [44, 'G/S INHIBIT', ''],
        [107, 'FLAP OVRD', 'OVRD'],
        [170, 'GEAR OVRD', 'OVRD'],
        [234, 'TERR OVRD', 'OVRD'],
      ];
      S.forEach(([x, t, u], i) => {
        m.t(t, x, 23, 2.6);
        m.sq(x, 47, 28, 28, [
          [i ? 'GND' : 'GND', -0.55, 3.4],
          [i ? 'PROX' : 'PROX', -0.18, 3.4],
          [u || 'G/S INHB', 0.5, 3.4],
        ]);
        if (i) m.guard(x, 47, 32, 32);
      });
      const a = new Mo(FM, 522, 121, 208, 85, { s: 2 });
      a.dz([
        [8, 8],
        [200, 8],
        [8, 77],
        [200, 77],
      ]);
      a.t('MAP LIGHT', 148, 26, 2.6).rd(148, 48, 17, { a: -120, two: 0.5 });
      dial(
        a,
        148,
        48,
        18,
        [
          [-135, 'OFF'],
          [135, 'BRT'],
        ],
        2.2,
      );
      a.t('UTILITY', 68, 26, 2.6).rd(68, 48, 14, { a: 100 });
      dial(
        a,
        68,
        48,
        15,
        [
          [-135, 'OFF'],
          [135, 'BRT'],
        ],
        2.2,
      );
    }
    Pd.standby(R);
    Pd.gear(R);
    /* over the engine screen */
    {
      const m = new Mo(FM, -119, -204, 238, 83, { s: 3.2 });
      m.dz([
        [7, 10],
        [231, 10],
        [7, 75],
        [231, 75],
      ]);
      m.t('BRT', 38, 25, 2.8);
      m.line(
        [
          [28, 25],
          [19, 25],
          [19, 31],
        ],
        0.5,
      ).line(
        [
          [48, 25],
          [58, 25],
          [58, 31],
        ],
        0.5,
      );
      m.t('UPR CRT', 19, 36, 2.3).t('LWR CRT', 58, 36, 2.3);
      m.rd(19, 54, 14, { a: 40, two: 0.6 }).rd(58, 54, 14, { a: 70, two: 0.6 });
      m.t('EIU SEL', 103, 24, 2.8);
      dial(
        m,
        103,
        54,
        21,
        [
          [-70, 'L'],
          [-22, 'AUTO', 1],
          [28, 'C'],
          [75, 'R'],
        ],
        2.4,
      );
      m.sel(103, 54, -22, 21);
      m.line(
        [
          [143, 22],
          [143, 76],
        ],
        0.7,
      );
      m.t('HDG REF', 166, 25, 2.8).t('NORM', 166, 36, 2.3).tog(166, 52, 'u', { r: 7 }).t('TRUE', 166, 68, 2.3);
      m.t('FMC MASTER', 209, 25, 2.6);
      dial(
        m,
        209,
        54,
        20,
        [
          [-45, 'L'],
          [45, 'R'],
        ],
        2.6,
      );
      m.sel(209, 54, -45, 20);
      const u = new Mo(FM, -119, 121, 238, 18, { s: 2, bv: 0.6 });
      u.dz([
        [8, 9],
        [230, 9],
      ]);
      u.t('LOWER DISPLAY', 119, 9, 2.2);
    }
  };
  /* what one sees when a screen has been torn out: a dark bay with rails, plugs and its cut loom. And the dark ground behind all the modules */
  Pd.racks = () => {
    const H = [-606, -362, 0, 362, 606].map((x) => x / 1000),
      h = 0.1165,
      G = (x0, y0, x1, y1) => Kt.quad(FM, x0, y0, x1, y1, -0.004, I.gap, null, 0.05),
      wall = Kt.ink('#23211e', 0.7, 0.2),
      r = Kt.rnd;
    G(-0.94, h, 0.94, 0.216);
    G(-0.94, -0.214, 0.94, -h);
    [-0.94, ...H].forEach((x, i) => G(i ? x + h : x, -h, i < 5 ? H[i] - h : 0.94, h));
    const col = ['#d9d5c8', '#cfcabb', '#e3dfd2', '#c8622a', '#20211f', '#d9d5c8', '#5f7f9c', '#d6d1c2'].map((c) =>
      Kt.ink(c, 0.5),
    );
    for (const x of H) {
      const M = FM.clone().multiply(at(x, 0, -0.004)),
        d = 0.105;
      for (const [rx, ry, dx, dy] of [
        [0, Math.PI / 2, -h, 0],
        [0, -Math.PI / 2, h, 0],
        [Math.PI / 2, 0, 0, h],
        [-Math.PI / 2, 0, 0, -h],
      ])
        Kt.quad(
          M.clone().multiply(at(dx, dy, -d / 2, rx, ry)),
          ry ? -d / 2 : -h,
          ry ? -h : -d / 2,
          ry ? d / 2 : h,
          ry ? h : d / 2,
          0,
          wall,
          null,
          0.06,
        );
      Kt.quad(M, -h, -h, h, h, -d, Kt.ink('#171614', 0.8, 0.1), null, 0.06);
      for (const s of [-1, 1])
        box(0.012, 0.008, 0.095, 0.001, I.st, M.clone().multiply(at(s * 0.104, -0.09, -0.052)), 1);
      box(0.13, 0.06, 0.008, 0.002, I.dm, M.clone().multiply(at(0, 0.02, -d + 0.005)), 1);
      for (const q of [-0.036, 0.036])
        Kt.turn(
          M.clone().multiply(at(q, 0.02, -d + 0.009)),
          [
            [0.0165, 0],
            [0.0165, 0.012],
            [0.014, 0.013],
            [0.013, 0.006],
            [0, 0.006],
          ],
          20,
          I.st,
        );
      /* the loom: tied near the plugs, frayed at its end */
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU,
          sx = (i % 2 ? 0.036 : -0.036) + Math.cos(a) * 0.007,
          sy = 0.02 + Math.sin(a) * 0.007,
          ex = sx * 0.5 + (r() - 0.5) * 0.14,
          ey = -0.03 - r() * 0.075,
          ez = -0.012 - r() * 0.03;
        Kt.put(
          Dk.tube(
            [
              [sx, sy, -d + 0.02],
              [sx * 0.9, sy - 0.012, -d + 0.045],
              [mix(sx, ex, 0.5), mix(sy, ey, 0.6) - 0.02, mix(-d, ez, 0.75)],
              [ex, ey, ez],
            ],
            0.0013 + r() * 0.0011,
            12,
            5,
          ),
          col[i % col.length],
          M,
        );
      }
    }
    /* the plug behind the autopilot panel */
    const Q = at(X, -0.262, -0.7185);
    for (let i = 0; i < 12; i++) {
      const a = (i - 5.5) * 0.012 + (r() - 0.5) * 0.01,
        l = 0.012 + r() * 0.03;
      Kt.put(
        Dk.tube(
          [
            [a * 0.4, 0.026, -0.004],
            [a * 0.8, 0.01, 0.0025],
            [a, -l * 0.5, 0.0035],
            [a * 1.3 + (r() - 0.5) * 0.02, -l, 0.003],
          ],
          0.0012,
          10,
          5,
        ),
        col[i % col.length],
        Q,
      );
    }
  };
  /* standby horizon, speed and height, one above the other */
  Pd.standby = (R) => {
    const a = new Mo(FM, -241, -204, 120, 36, { s: 2 }),
      z = new Mo(FM, -241, 137, 120, 69, { s: 2 });
    a.dz([
      [8, 8],
      [112, 8],
    ]);
    z.dz([
      [8, 61],
      [112, 61],
    ]);
    z.t('STATIC', 34, 20, 2.4).t('ALTN', 34, 27, 2).tog(34, 42, 'u', { r: 6.4 }).t('NORM', 34, 55, 2);
    z.t('STBY INST LT', 84, 20, 2.2).rd(84, 40, 14, { a: 60 });
    /* horizon: a ball behind a round opening */
    {
      const q = inst(FM, -181, -117, 82, null, (g) => {
        g.fillStyle = '#050505';
        g.fillRect(-100, -100, 200, 200);
      });
      const p = new Pic(120, 60, 5);
      Kt.clip(p, (g) => {
        /* unrolled ball: 360 degrees across, 180 up */
        g.fillStyle = '#6f97ad';
        g.fillRect(-1, -1, 122, 31);
        g.fillStyle = '#4b3a2c';
        g.fillRect(-1, 30, 122, 31);
        g.fillStyle = '#1b1613';
        g.fillRect(-1, 50, 122, 12);
        g.fillStyle = '#f4f1e8';
        g.fillRect(-1, 29.8, 122, 0.4);
        for (let d = 10; d < 90; d += 10)
          for (const s of [-1, 1]) {
            const y = 30 - (s * d) / 3;
            for (let k = 0; k < 4; k++) {
              const x = 15 + k * 30;
              g.fillRect(x - (d % 20 ? 2.2 : 4), y - 0.12, d % 20 ? 4.4 : 8, 0.24);
              if (!(d % 20)) {
                word(g, String(d), x - 6, y, 1.9, { c: '#f4f1e8' });
                word(g, String(d), x + 6, y, 1.9, { c: '#f4f1e8' });
              }
            }
          }
      });
      const uv = p.uv(),
        r = 0.0355;
      Pd.ball = pivot(R, q.M.clone().multiply(at(0, 0, -0.0235)), () => {
        Kt.sheet(
          (u, v) => {
            const a = (u - 0.5) * 2.7,
              b = (v - 0.5) * 2.7;
            return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
          },
          22,
          18,
          { ...I.dial, r: 0.55 },
          [
            mix(uv[0], uv[2], 0.375 - 1.35 / TAU),
            mix(uv[1], uv[3], 0.5 - 1.35 / Math.PI),
            mix(uv[0], uv[2], 0.375 + 1.35 / TAU),
            mix(uv[1], uv[3], 0.5 + 1.35 / Math.PI),
          ],
        );
      });
      /* the mask in front of the ball, with the bank marks */
      const c = new Pic(82, 82, 6);
      Kt.clip(c, (g) => {
        g.fillStyle = '#111112';
        g.fillRect(-1, -1, 84, 84);
        g.translate(41, 41);
        g.scale(0.41, 0.41);
        for (const d of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60])
          tick(g, d * DEG, 92, d % 30 ? 80 : 76, d % 30 ? 2.4 : 4);
      });
      const cu = c.uv(),
        o = 0.041 * 0.97,
        i = 0.0305;
      const g = new THREE.RingGeometry(i, o, 44, 1);
      Kt.put(g, { ...I.dial, r: 0.6 }, q.M.clone().multiply(at(0, 0, 0.0125 - 0.0109)), (u, v, w) => [
        mix(cu[0], cu[2], w.x / 0.082 + 0.5),
        mix(cu[1], cu[3], w.y / 0.082 + 0.5),
      ]);
      Kt.turn(
        q.M,
        [
          [i * 0.985, -0.004],
          [i, 0.0022],
        ],
        40,
        I.bk,
      );
      /* the little aircraft */
      const W = Kt.ink('#f08a1c', 0.5, 0, 0, 1);
      for (const s of [-1, 1]) {
        Kt.plate(
          q.M,
          Math.min(s * 0.009, s * 0.024),
          -0.0008,
          Math.max(s * 0.009, s * 0.024),
          0.0008,
          0.0123,
          0.0008,
          W,
        );
        Kt.plate(
          q.M,
          Math.min(s * 0.009, s * 0.0106),
          -0.006,
          Math.max(s * 0.009, s * 0.0106),
          0.0008,
          0.0123,
          0.0008,
          W,
        );
      }
      Kt.plate(q.M, -0.0011, -0.0011, 0.0011, 0.0011, 0.0123, 0.0008, W);
      Kt.put(new THREE.CircleGeometry(0.0034, 3, -Math.PI / 2), W, q.M.clone().multiply(at(0, 0.0262, 0.0126)));
      q.m.rd(12, 85, 13, { h: 12, n: 16, mark: 0 });
      q.m.t('PULL TO', 86, 78, 1.8).t('CAGE', 86, 81.6, 1.8);
      q.m.rd(86, 89, 9, { h: 7, n: 12 });
    }
    /* airspeed: needle over a scale that opens up at low speed */
    const spA = (Pd.spA = (v) =>
      v < 60
        ? (v / 60) * 14
        : v < 100
          ? 14 + (v - 60) * 0.95
          : v < 250
            ? 52 + (v - 100) * 1.02
            : 205 + (v - 250) * 0.72);
    {
      const q = inst(FM, -181, -15, 82, null, (g) => {
        for (let v = 60; v <= 450; v += v < 250 ? 5 : 10) {
          const a = spA(v) * DEG,
            b = v % (v < 250 ? 20 : 50) === 0,
            c = v % 10 === 0;
          tick(g, a, 95, b ? 78 : c ? 84 : 88, b ? 3.4 : 1.8);
          if (v % (v < 200 ? 20 : 50) === 0) word(g, String(v), Math.sin(a) * 62, -Math.cos(a) * 62, 13);
        }
        word(g, 'KNOTS', 0, 24, 9);
        g.strokeStyle = '#e8402c';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(Math.sin(spA(365) * DEG) * 97, -Math.cos(spA(365) * DEG) * 97);
        g.lineTo(Math.sin(spA(365) * DEG) * 74, -Math.cos(spA(365) * DEG) * 74);
        g.stroke();
      });
      Pd.asi = pivot(R, q.M.clone().multiply(at(0, 0, 0.0024)), () => hand(0.0335, 0.0011, WHT, 0.3));
    }
    {
      const q = inst(FM, -181, 87, 82, null, (g) => {
        for (let i = 0; i < 50; i++) tick(g, (i / 50) * TAU, 95, i % 5 ? 88 : 80, i % 5 ? 1.8 : 3.4);
        for (let i = 0; i < 10; i++)
          word(g, String(i), Math.sin((i / 10) * TAU) * 66, -Math.cos((i / 10) * TAU) * 66, 17);
        word(g, 'ALT', 0, 24, 10);
        g.fillStyle = '#040404';
        g.fillRect(-50, -34, 84, 27);
        g.fillRect(-44, 38, 38, 17);
        g.fillRect(6, 38, 38, 17);
        word(g, '1013', -25, 46.5, 11);
        word(g, '2992', 25, 46.5, 11);
        word(g, 'HPA', -25, 61, 6);
        word(g, 'IN HG', 25, 61, 6);
      });
      Kt.m = 1;
      Kt.quad(q.M, -0.0205, 0.0032, 0.0139, 0.0138, 0.0019, WHT, Pd.lv.alt);
      Kt.m = 0;
      Pd.alt = pivot(R, q.M.clone().multiply(at(0, 0, 0.0026)), () => hand(0.0335, 0.0011, WHT, 0.3));
      q.m.rd(12, 86, 12, { h: 11, n: 16, mark: 0 });
      q.m.t('BARO', 12, 76, 1.9);
    }
  };
  /* gear lever, flap limits, the spare ways to get them out */
  Pd.gear = (R) => {
    const m = new Mo(FM, 121, -204, 120, 410, { s: 3 });
    m.dz([
      [7, 8],
      [113, 8],
      [7, 402],
      [113, 402],
      [113, 200],
    ]);
    m.t('FLAP LIMIT', 31, 27, 2.6);
    m.fill(12, 32, 38, 54, '#cfc8b4', 1);
    m.dr((g) => {
      g.strokeStyle = '#2a241d';
      g.lineWidth = 0.4;
      g.strokeRect(13, 33, 36, 52);
    });
    ['1     280K', '5     260K', '10    240K', '20    230K', '25    205K', '30    180K'].forEach((s, i) => {
      const [a, b] = s.split(/ +/);
      m.t(a, 20, 39.4 + i * 8, 3.6, { c: '#1a1612', w: 14 }).t(b, 38, 39.4 + i * 8, 3.6, { c: '#1a1612', w: 14 });
      if (i)
        m.line(
          [
            [13, 35.4 + i * 8],
            [49, 35.4 + i * 8],
          ],
          0.25,
          '#2a241d',
        );
    });
    m.t('ALTN FLAPS', 86, 27, 2.8).t('OFF', 86, 35, 2.4);
    dial(
      m,
      86,
      58,
      22,
      [
        [-50, 'RET'],
        [0, ''],
        [50, 'EXT'],
      ],
      2.4,
    );
    m.sel(86, 58, 0, 22);
    m.line(
      [
        [86, 74],
        [86, 80],
      ],
      0.6,
    );
    m.t('ALTN', 86, 84, 2.6);
    m.sq(86, 101, 21, 21, [['ALTN', -0.4, 3]]);
    m.guard(86, 101, 26, 26);
    /* the slot of the lever */
    m.shr(22, 104, 26, 188, 0.5, 4);
    m.fill(22, 104, 26, 188, '#050403', 13);
    m.frame(21, 103, 28, 190, 14, 0.7);
    m.t('L', 12, 118, 3)
      .t('A', 12, 123.6, 3)
      .t('N', 12, 129.2, 3)
      .t('D', 12, 134.8, 3)
      .t('G', 12, 140.4, 3)
      .t('G', 12, 150, 3)
      .t('E', 12, 155.6, 3)
      .t('A', 12, 161.2, 3)
      .t('R', 12, 166.8, 3);
    m.t('UP', 60, 117, 4).line(
      [
        [50, 117],
        [54, 117],
      ],
      0.7,
    );
    m.t('OFF', 61, 198, 4).line(
      [
        [50, 198],
        [54, 198],
      ],
      0.7,
    );
    m.t('DN', 60, 281, 4).line(
      [
        [50, 281],
        [54, 281],
      ],
      0.7,
    );
    m.t('GEAR LIMIT (IAS)', 88, 132, 2.2);
    m.t('OPERATING', 86, 143, 2.1)
      .t('RETRACT 270K-.82M', 86, 149, 2.1, { k: 0.86 })
      .t('EXTEND 270K-.82M', 86, 155, 2.1, { k: 0.86 });
    m.t('EXTENDED 320K-.82M', 87, 163, 2.1, { k: 0.84 });
    m.t('LOCK', 88, 220, 2.6).t('OVRD', 88, 225, 2.6).pb(88, 235, 10);
    m.t('ALTN GEAR EXTEND', 60, 312, 2.8);
    m.line(
      [
        [24, 312],
        [16, 312],
        [16, 318],
      ],
      0.5,
    ).line(
      [
        [96, 312],
        [104, 312],
        [104, 318],
      ],
      0.5,
    );
    for (const [x, t] of [
      [34, 'NOSE/BODY'],
      [86, 'WING'],
    ]) {
      m.t(t, x, 322, 2.5);
      m.sq(x, 342, 22, 22, [['ALTN', -0.4, 3]]);
      m.guard(x, 342, 27, 27);
    }
    m.t('GEAR DOWN BEFORE LANDING', 60, 372, 2).t('SPEEDBRAKE ARM', 60, 378, 2);
    /* the lever: a flat arm and a wheel one can feel in the dark */
    const gl = (Pit.gearL = new THREE.Group());
    mm(FM, 121 + 35, -204 + 198, -118).decompose(gl.position, gl.quaternion, gl.scale);
    gl.rotation.set(0, 0, 0);
    R.add(gl);
    onBone(gl, () => {
      const E = at(0, 0, 0, -0.2);
      const M = (y, z, rx = 0, rz = 0) => E.clone().multiply(at(0, y, z, rx, 0, rz));
      box(0.011, 0.02, 0.15, 0.003, I.st, M(0, 0.118));
      box(0.017, 0.026, 0.034, 0.004, I.dm, M(0, 0.176));
      const W = Kt.ink('#b3ac99', 0.34),
        w = 0.0135,
        r = 0.0265;
      const T = E.clone()
        .multiply(at(0, 0, 0.2))
        .multiply(at(0, 0, 0, 0, Math.PI / 2, 0));
      Kt.turn(
        T,
        [
          [0.004, -w * 0.5],
          [r * 0.5, -w * 0.52],
          [r * 0.56, -w * 0.9],
          [r * 0.8, -w],
          [r * 0.94, -w * 0.86, 1],
          [r, -w * 0.5, 1],
          [r, w * 0.5, 1],
          [r * 0.94, w * 0.86, 1],
          [r * 0.8, w],
          [r * 0.56, w * 0.9],
          [r * 0.5, w * 0.52],
          [0.004, w * 0.5],
        ],
        0,
        W,
        { kn: [22, 0.055] },
      );
      Kt.turn(
        T,
        [
          [0.0075, -w * 0.95],
          [0.0075, w * 0.95],
        ],
        16,
        I.dm,
      );
      for (const s of [-1, 1])
        Kt.turn(
          E.clone().multiply(at(0, 0, 0.2, 0, (s * Math.PI) / 2, 0)),
          [
            [0.0075, w * 0.95],
            [0.0058, w * 1.05],
            [0, w * 1.05],
          ],
          16,
          I.ch,
        );
    });
  };
  /* ================= the screens themselves ================= */
  Pd.screens = (R, glass) => {
    Pit.scrG = [];
    const L = [
      [FM, -606, 0, 'p'],
      [FM, -362, 0, 'n'],
      [FM, 0, 0, 'e'],
      [FM, 362, 0, 'n'],
      [FM, 606, 0, 'p'],
      [FA, 0, 0, 'l'],
    ];
    for (const [F, x, y, k] of L) {
      const o = new THREE.Group(),
        M = mm(F, x, y, 0);
      M.decompose(o.position, o.quaternion, o.scale);
      R.add(o);
      Pit.scrG.push(o);
      onBone(o, () => {
        bezel(at());
        box(0.2, 0.2, 0.16, 0.006, I.dm, at(0, 0, -0.084));
      });
      const g = new THREE.PlaneGeometry(GL + 0.004, GL + 0.004),
        u = g.attributes.uv,
        a = (GL + 0.004) / Pd.AC;
      for (let i = 0; i < 4; i++) u.setXY(i, (u.getX(i) - 0.5) * a + 0.5, (u.getY(i) - 0.5) * a + 0.5);
      const q = new THREE.Mesh(g, glass(k));
      q.position.z = 0.0032;
      o.add(q);
    }
  };
  Pd.AC = 0.198; /* the lit part of a screen, metres */
  /* ================= glareshield ================= */
  Pd.glare = (R) => {
    /* the padded top: its edge runs level in front of the pilots and drops away to the side windows */
    const L = [
        [0, -0.222, -0.722],
        [0.56, -0.222, -0.722],
        [0.86, -0.226, -0.718],
        [0.985, -0.248, -0.708],
        [1.09, -0.298, -0.688],
        [1.2, -0.37, -0.65],
        [1.284, -0.49, -0.556],
      ],
      E = [
        [0, -0.236, -1.45],
        [0.56, -0.236, -1.282],
        [0.86, -0.234, -1.19],
        [1.05, -0.234, -1.12],
        [1.186, -0.238, -0.95],
        [1.268, -0.27, -0.765],
        [1.356, -0.472, -0.586],
      ],
      U = [0, 0.4, 0.62, 0.72, 0.81, 0.9, 1],
      pick = (A, t) => {
        let i = 0;
        while (i < U.length - 2 && t > U[i + 1]) i++;
        const k = clamp((t - U[i]) / (U[i + 1] - U[i]), 0, 1),
          s = i === 0 ? k : k * k * (3 - 2 * k) * 0.3 + k * 0.7;
        return [0, 1, 2].map((j) => mix(A[i][j], A[i + 1][j], s));
      };
    /* the outer end closes in a round nose instead of a blade */
    const nose = (t) => Math.sqrt(Math.max(0.002, 1 - clamp((t - 0.945) / 0.055, 0, 1) ** 2)),
      warp = (u) =>
        u < 0.56
          ? (u / 0.56) * 0.82
          : u < 0.8
            ? 0.82 + ((u - 0.56) / 0.24) * 0.125
            : 0.945 + 0.055 * Math.sin(((u - 0.8) / 0.2) * Math.PI * 0.5);
    for (const s of [-1, 1]) {
      const f = (t, v) => {
        const c1 = nose(t),
          e = pick(E, t),
          l = pick(L, t).map((a, i) => mix(e[i], a, c1)),
          r = 0.0235 * (1 + 0.25 * ss(0.8, 0.95, t)) * c1,
          dx = l[0] - e[0],
          dz = l[2] - e[2],
          q = Math.hypot(dx, dz) || 1;
        let a, y;
        /* v: 0 at the window, .45 where the roll begins, .75 where it ends, 1 under the panel edge */
        if (v < 0.45) {
          const k = v / 0.45,
            h = Math.sin(k * Math.PI) * 0.006 * c1;
          a = mix(0, q - r, k);
          y = mix(e[1], l[1], k ** 1.6) + h;
        } else if (v < 0.78) {
          const k = ((v - 0.45) / 0.33) * 3.0;
          a = q - r + Math.sin(k) * r;
          y = l[1] - r + Math.cos(k) * r;
        } else {
          const k = (v - 0.78) / 0.22,
            c = Math.sin(3.0),
            z = Math.cos(3.0);
          a = q - r + c * r - k * mix(0.185, 0.05, ss(0.8, 1, t)) * c1;
          y = l[1] - r + z * r - k * mix(0.105, 0.03, ss(0.55, 1, t)) * c1;
        }
        return [X + s * (e[0] + (dx / q) * a), y, e[2] + (dz / q) * a];
      };
      Kt.sheet((u, v) => f(warp(s > 0 ? u : 1 - u), 1 - v), 60, 34, I.lt);
      /* a rubber edging where it meets the wall */
      {
        const q = [];
        for (let i = 0; i <= 22; i++) {
          const t = 0.62 + 0.38 * (i / 22),
            e = pick(E, t);
          q.push([X + s * (e[0] + 0.004), e[1] + 0.001, e[2]]);
        }
        Kt.put(Dk.tube(q, 0.0068, 60, 9), I.lt);
      }
      /* the seam in the vinyl a finger's width from the edge, and the slots that blow warm air at the glass */
      const st = Kt.ink('#2b2723', 0.8);
      for (let i = 0; i < 74; i++) {
        const t = 0.03 + (i / 74) * 0.89,
          a = f(t, 0.415),
          b = f(t + 0.004, 0.415);
        const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        Kt.put(
          new THREE.BoxGeometry(d.length() * 1.1, 0.0007, 0.0012),
          st,
          at(
            a[0],
            a[1] + 0.0007,
            a[2],
            0,
            -Math.atan2(d.z, d.x),
            Math.atan2(d.y, Math.hypot(d.x, d.z)) * Math.sign(d.x || 1),
          ),
        );
      }
      for (let i = 0; i < 46; i++) {
        const t = 0.02 + (i / 46) * 0.7,
          a = f(t, 0.045);
        Kt.put(new THREE.BoxGeometry(0.0042, 0.0016, 0.032), I.gap, at(a[0], a[1] + 0.0008, a[2], 0, s * -0.28));
      }
    }
    /* the block that carries the control panels; it can be torn off as a whole */
    const G3 = grp(R, X, -0.2535, -0.7045, -0.16);
    Pit.off.push(G3);
    Pd.mcp = G3;
    onBone(G3, () => {
      const F = at(-0.488, 0.0495, 0),
        hb = Kt.ink('#1b1714', 0.7, 0, 0.8);
      /* housing and its lip */
      box(0.99, 0.106, 0.15, 0.008, hb, at(0, 0, -0.0785));
      Kt.put(Dk.rb(1.0, 0.016, 0.2, 0.0065, 4), I.lt, at(0, 0.0605, -0.0865, 0.05));
      Kt.plate(
        at(0, 0.0528, 0.0045, Math.PI / 2 - 0.05),
        -0.47,
        -0.0045,
        0.47,
        0.0045,
        0,
        0.002,
        Kt.ink('#cfc6b2', 0.4),
      );
      /* the rail it is bolted to, below */
      Kt.plate(at(0, -0.053, -0.002), -0.489, -0.0045, 0.489, 0.0025, 0, 0.0055, Kt.ink('#5a4e42', 0.55, 0.1, 0.3));
      Pd.efis(R, F, 0);
      Pd.efis(R, F, 820);
      Pd.modes(R, F, 158);
      Pd.dsp(R, F, 725);
    });
    /* master warning and caution, one block for each pilot */
    for (const s of [-1, 1]) {
      const M = at(X + s * 0.531, -0.2345, -0.7125, -0.16, s * -0.05);
      Kt.put(Dk.rb(0.074, 0.074, 0.1, 0.012, 5), I.lt, M.clone().multiply(at(0, 0, -0.05)));
      const m = new Mo(M.clone().multiply(at(0, 0, 0.0002)), -26, -25, 52, 50, {
        ink: I.bm,
        d: 1.5,
        s: 4,
        clean: 1,
        like: Pd.mwL,
      });
      Pd.mwL ||= m;
      m.shr(6, 6, 40, 38, 0.5, 3);
      Kt.plate(m.at(26, 25), -0.0205, -0.0195, 0.0205, 0.0195, 0, 0.003, I.bk);
      m.lit(
        26,
        15.8,
        38,
        17,
        1,
        (g, w, h) => {
          g.fillStyle = '#3a0905';
          g.fillRect(0, 0, w, h);
          word(g, 'WARNING', w / 2, h / 2, 5.4, { c: '#ff3a26', w: 17, k: 0.92 });
        },
        { z: 3.4, s: 5, key: 'war' },
      );
      m.lit(
        26,
        34.2,
        38,
        17,
        2,
        (g, w, h) => {
          g.fillStyle = '#3d2504';
          g.fillRect(0, 0, w, h);
          word(g, 'CAUTION', w / 2, h / 2, 5.4, { c: '#ffb02e', w: 17, k: 0.92 });
        },
        { z: 3.4, s: 5, key: 'cau' },
      );
      /* let into the padding further out: map light, talk button, stop watch, and the answers to a message from the ground */
      const N = at(X + s * 0.6595, -0.2455, -0.7158, -0.16, s * -0.02),
        e = (x) => (s < 0 ? x : 164 - x);
      Kt.put(Dk.rb(0.17, 0.037, 0.05, 0.0065, 4), I.lt, N.clone().multiply(at(0, 0, -0.0262)));
      const p = new Mo(N.clone().multiply(at(0, 0, -0.0012)), -82, -15.5, 164, 31, {
        ink: I.bm,
        d: 1.5,
        s: 4,
        wear: 0.6,
      });
      p.screw(4, 4, 4.4).screw(160, 4, 4.4).screw(4, 27, 4.4).screw(160, 27, 4.4);
      p.t('MAP LT', e(19), 4.6, 2.7).t('CLOCK', e(45), 4.6, 2.7).t('MIC', e(67), 4.6, 2.7).t('ATC', e(119), 4.6, 2.7);
      p.line(
        [
          [e(90), 9.4],
          [e(90), 4.6],
          [e(111), 4.6],
        ],
        0.45,
      ).line(
        [
          [e(127), 4.6],
          [e(148), 4.6],
          [e(148), 9.4],
        ],
        0.45,
      );
      p.rd(e(19), 18, 14, { h: 10, n: 18, a: s * 30 });
      for (const x of [45, 67]) Pd.gsB = p.sq(e(x), 18, 14.5, 14.5, [], { rim: 1.1, sh: 2, d: 3, like: Pd.gsB });
      ['ACPT', 'CANC', 'RJCT'].forEach(
        (t, i) =>
          (Pd['gs' + t] = p.sq(e(94) + (i * 25 - (s < 0 ? 0 : 50)), 18, 21, 14.5, [[t, 0, 3.2]], {
            rim: 1.1,
            sh: 2,
            d: 3,
            like: Pd['gs' + t],
          })),
      );
    }
  };
  /* the corner beside each pilot: a slanting panel under the end of the glareshield with his air, heaters and lamps */
  Pd.aux = (R) => {
    const BR = Kt.ink('#5d5044', 0.66, 0, 0.5);
    for (const s of [-1, 1]) {
      const W = (dx, y, z) => [X + s * dx, y, z],
        Q = (a, b, c, d, k) =>
          Kt.sheet(
            (u, v) => {
              if (s < 0) u = 1 - u;
              return [0, 1, 2].map((j) => mix(mix(a[j], b[j], u), mix(d[j], c[j], u), v));
            },
            10,
            8,
            k,
          );
      /* a b below, d c above; from the main panel outwards */
      Q(W(0.924, -0.63, -0.882), W(1.36, -0.6, -0.585), W(1.352, -0.466, -0.615), W(0.924, -0.34, -0.945), BR);
      Q(W(0.924, -1.36, -0.882), W(1.03, -1.36, -0.8), W(1.03, -0.6, -0.8), W(0.924, -0.6, -0.882), BR);
      const F = at(X + s * 1.148, -0.515, -0.738, 0, s * -0.595, 0).multiply(at(0, 0, 0, -0.13));
      const m = new Mo(F, -128, -62, 256, 118, { s: 2.4, d: 3, like: Pd.axL });
      Pd.axL ||= m;
      m.dz([
        [8, 8],
        [248, 8],
        [8, 110],
        [248, 110],
      ]);
      m.t('WSHLD AIR', 34, 22, 2.8).t('ON', 34, 31, 2.5).tog(34, 45, 'd', { r: 7 }).t('OFF', 34, 59, 2.5);
      for (const [x, t] of [
        [84, 'SHOULDER HEATER'],
        [140, 'FOOT HEATER'],
      ]) {
        m.t(t, x, 22, 2.6);
        dial(
          m,
          x,
          48,
          21,
          [
            [-45, 'LO'],
            [0, 'OFF'],
            [45, 'HI'],
          ],
          2.6,
        );
        m.sel(x, 48, 0, 21);
      }
      m.t('PANEL FLOOD', 84, 74, 2.5).rd(84, 93, 17, { a: 80, two: 0.6 });
      m.t('MAP', 140, 74, 2.5).rd(140, 93, 17, { a: -20 });
      m.t('OXYGEN', 34, 74, 2.5);
      m.fill(22, 80, 24, 24, '#2a231d', 12);
      Kt.turn(
        m.at(34, 92),
        [
          [0.0125, 0],
          [0.0125, 0.002],
          [0.0108, 0.003],
          [0.0104, 0.0006],
          [0, 0.0006],
        ],
        26,
        I.st,
      );
      Kt.quad(m.at(34, 92), -0.007, -0.0014, 0.007, 0.0014, 0.001, Kt.ink('#e7c52c', 0.5));
      /* an air outlet: a ball in a ring */
      {
        const M = m.at(207, 60);
        m.sh(207, 60, 30, 0.6);
        Kt.turn(
          M,
          [
            [0.031, 0],
            [0.031, 0.004],
            [0.0285, 0.0075],
            [0.0245, 0.006],
          ],
          34,
          I.bk,
        );
        Kt.put(
          new THREE.SphereGeometry(0.0245, 26, 14, 0, TAU, 0, 1.35).rotateX(Math.PI / 2),
          I.bm,
          M.clone().multiply(at(0, 0, -0.006)),
        );
        const V = M.clone().multiply(at(0, 0, -0.006, -0.35, 0.3));
        for (let i = -2; i < 3; i++)
          Kt.put(
            new THREE.BoxGeometry(0.021 - Math.abs(i) * 0.0025, 0.0011, 0.004),
            I.gap,
            V.clone().multiply(at(0, i * 0.0042, 0.0245)),
          );
        Kt.turn(
          V,
          [
            [0.0125, 0.0232],
            [0.0122, 0.0262],
            [0.0108, 0.0262],
            [0.0106, 0.0232],
          ],
          24,
          I.bk,
        );
      }
    }
  };
  /* what one pilot's screens show: 156 x 99 */
  Pd.efis = (R, F, x) => {
    const m = new Mo(F, x, 0, 156, 99, { s: 4, d: 4, like: Pd.efL });
    Pd.efL ||= m;
    m.dz([
      [5, 34],
      [151, 34],
      [5, 94],
      [151, 94],
    ]);
    m.t('DH', 10, 8, 2.6).t('MDA', 34, 8, 2.6).t('RST', 20.7, 38, 2.4);
    m.ring(20.7, 22, 12.4, 0.5, -2.4, -0.75);
    const cp = (s, k = 1) => {
      const p = new Pic(10, 10, 6);
      Kt.clip(p, (g) => {
        g.fillStyle = '#121214';
        g.fillRect(-1, -1, 12, 12);
        word(g, s, 5, 5, 3.6, { w: 17, k });
      });
      return p;
    };
    const C = (Pd.caps ||= { r: cp('RST'), s: cp('STD'), c: cp('CTR'), t: cp('TFC'), h: cp('SEL') });
    m.rd(20.7, 22, 17, { h: 8, skirt: 1, cap: C.r, mark: 0 });
    m.t('FPV', 55, 10, 2.6).pb(55, 20, 9, { ink: I.cap });
    m.t('MTRS', 98, 10, 2.6).pb(98, 20, 9, { ink: I.cap });
    m.t('IN', 111, 8, 2.6).t('HPA', 137, 8, 2.6).t('BARO', 122, 38, 2.4);
    m.ring(122, 22, 12.4, 0.5, -2.4, -0.75);
    m.rd(122, 22, 17, { h: 8, skirt: 1, cap: C.s, mark: 0 });
    dial(
      m,
      48.6,
      54,
      15,
      [
        [-75, 'VOR'],
        [-38, 'APP'],
        [0, 'MAP'],
        [45, 'PLN'],
      ],
      2.3,
      { t: 2 },
    );
    m.rd(48.6, 54, 15, { h: 8, skirt: 1, cap: C.c, mark: 0 });
    dial(
      m,
      91.7,
      54,
      15,
      [
        [-105, '10'],
        [-70, '20'],
        [-35, '40'],
        [0, '80'],
        [35, '160'],
        [70, '320'],
        [105, '640'],
      ],
      2.1,
      { t: 2 },
    );
    m.rd(91.7, 54, 15, { h: 8, skirt: 1, cap: C.t, mark: 0 });
    for (const [a, c] of [
      [20, 'L'],
      [136, 'R'],
    ]) {
      m.t('VOR ' + c, a, 46, 2.3)
        .tog(a, 57, 'm', { r: 5.2, l: 12 })
        .t('ADF ' + c, a, 68, 2.3);
    }
    ['WXR', 'STA', 'WPT', 'ARPT', 'DATA', 'POS', 'TERR'].forEach((s, i) => {
      const a = 14 + i * 21.4;
      m.t(s, a, 76.5, 2.4);
      Pd.efB = m.sq(a, 86, 17.5, 11, [], { like: Pd.efB, rim: 1.1, sh: 2 });
    });
  };
  /* the autopilot's panel: 565 x 99, everything where the aircraft has it */
  Pd.modes = (R, F, x0) => {
    const m = new Mo(F, x0, 0, 565, 99, { s: 4, d: 4 });
    for (const [a, b] of [
      [28, 15],
      [8, 68],
      [231, 16],
      [226, 88],
      [330, 15],
      [388, 88],
      [545, 15],
      [526, 86],
      [120, 92],
    ])
      m.screw(a, b, 7);
    /* a switch with a name and a strip of light under it */
    const sw = (a, b, s, l, h = 21) => {
      m.sq(a, b, 21, h, [[s, -0.46, 3.5, 0, 0.82]], { s: 5, d: 5 });
      if (l)
        m.lit(
          a,
          b + h * 0.12,
          12.5,
          3.2,
          l,
          (g, w, H) => {
            g.fillStyle = '#1a0d05';
            g.fillRect(0, 0, w, H);
            for (let j = 0; j < 4; j++)
              for (let i = 0; i < 12; i++) {
                g.fillStyle = '#ffa24a';
                g.beginPath();
                g.arc((i + 0.5 + (j & 1) * 0.5) * (w / 12.5), (j + 0.5) * (H / 4), 0.42, 0, TAU);
                g.fill();
              }
          },
          { z: 6.5, s: 6, key: 'bar' },
        );
    };
    const wn = (a, b, w, s, k) => {
      m.t(s, a, b - 13.5, 3.8);
      m.win(a, b, w, 17, 4, { rk: I.br, rim: 2, up: 1.6 });
      m.live(a, b, w, 17, Pd.lv[k]);
    };
    m.t('F/D', 18, 23, 3.4).t('ON', 18, 29.5, 3.4).tog(18, 44, 'u', { r: 8.2, l: 16, fat: 1.2 }).t('OFF', 18, 57, 3.4);
    m.t('A/T ARM', 53, 7, 3.6)
      .tog(53, 20.5, 'u', { r: 9.4, l: 19, fat: 1.35, ring: 0 })
      .ring(53, 20.5, 10, 0.7, 0.9 * Math.PI, 2.1 * Math.PI)
      .ring(53, 20.5, 10, 0.7, 0.02, 0.62)
      .ring(53, 20.5, 10, 0.7, 2.5, 3.1)
      .t('OFF', 53, 32, 3.4);
    sw(54, 50, 'THR', 0);
    sw(54, 81, 'SPD', 10);
    wn(98, 23, 50, 'IAS/MACH', 'spd');
    m.t('SEL', 79, 39, 3.4).ring(79, 52, 7.6, 0.7).pb(79, 52, 8);
    m.line(
      [
        [93, 34],
        [93, 42],
        [86.5, 46],
      ],
      0.6,
    ).line(
      [
        [97, 34],
        [96, 56],
      ],
      0.6,
    );
    m.line(
      [
        [66, 76],
        [80, 73],
      ],
      0.6,
    )
      .line(
        [
          [110, 62],
          [127, 52],
        ],
        0.6,
      )
      .line(
        [
          [110, 74],
          [128, 80],
        ],
        0.6,
      );
    m.ring(96, 68, 14.6, 0.7);
    m.rd(96, 68, 24, { h: 22, n: 34, kd: 0.05, mark: 0 });
    sw(141, 21, 'L NAV', 3);
    sw(141, 45.5, 'V NAV', 4);
    sw(141, 81, 'FL CH', 5);
    wn(189, 23, 50, 'HDG', 'hdg');
    dial(
      m,
      188,
      52,
      25,
      [
        [-90, 'AUTO'],
        [-55, '5'],
        [-22, ''],
        [0, ''],
        [24, ''],
        [58, '25'],
      ],
      3.2,
      { t: 3.4 },
    );
    m.t('BANK', 214, 54, 3.2).t('LIMIT', 214, 59.5, 3.2);
    m.rd(188, 52, 25, { h: 7, n: 12, kd: 0.05, two: 1.9, mark: 0 });
    Kt.disc(m.at(188, 52), 0.0056, 0.0207, { ...I.dial, r: 0.3 }, Pd.caps.h.uv(), 20);
    sw(188, 81, 'HOLD', 6);
    wn(273, 23, 56, 'VERT SPD', 'vs');
    /* the wheel for climb and descent */
    m.t('DN', 247, 46, 3.4).t('UP', 247, 90, 3.4);
    m.line(
      [
        [247, 51],
        [247, 65],
      ],
      0.6,
    )
      .line(
        [
          [244.6, 54],
          [247, 50.6],
          [249.4, 54],
        ],
        0.6,
      )
      .line(
        [
          [242, 68],
          [252, 68],
        ],
        0.6,
      )
      .line(
        [
          [247, 71],
          [247, 85],
        ],
        0.6,
      )
      .line(
        [
          [244.6, 82],
          [247, 85.4],
          [249.4, 82],
        ],
        0.6,
      );
    m.line(
      [
        [262, 46],
        [262, 42.5],
        [274, 42.5],
        [274, 46],
      ],
      0.6,
    ).line(
      [
        [262, 90],
        [262, 93.5],
        [274, 93.5],
        [274, 90],
      ],
      0.6,
    );
    m.shr(261, 47, 14, 42, 0.5, 2.4);
    m.fill(261, 47, 14, 42, '#070605', 1);
    {
      const W = m.at(268, 68, -11),
        n = 40,
        r = 0.0225;
      Kt.turn(
        W.multiply(at(0, 0, 0, 0, Math.PI / 2, 0)),
        [
          [r * 0.86, -0.0052],
          [r, -0.0048, 1],
          [r, 0.0048, 1],
          [r * 0.86, 0.0052],
        ],
        0,
        I.iv,
        { kn: [n, 0.06] },
      );
    }
    sw(305, 81, 'V/S', 7);
    wn(356, 23, 62, 'ALT', 'alt2');
    m.ring(355, 52, 13.6, 0.7);
    m.rd(355, 52, 23, { h: 20, n: 34, kd: 0.05, mark: 0 });
    m.line(
      [
        [355, 34],
        [355, 37],
      ],
      0.6,
    );
    sw(355, 81, 'HOLD', 8);
    sw(410, 52, 'LOC', 11);
    sw(410, 81, 'APP', 12);
    m.t('A/P ENGAGE', 477, 7, 3.8);
    m.line(
      [
        [456, 7],
        [436, 7],
        [436, 11],
      ],
      0.6,
    ).line(
      [
        [498, 7],
        [518, 7],
        [518, 11],
      ],
      0.6,
    );
    ['L', 'C', 'R'].forEach((s, i) => {
      const a = 447 + i * 30.6;
      m.t(s, a, 13.5, 3.2);
      sw(a, 30, 'CMD', 13 + i, 23);
    });
    m.t('F/D', 544, 27, 3.4)
      .t('ON', 544, 33.5, 3.4)
      .tog(544, 47, 'u', { r: 8.2, l: 16, fat: 1.2 })
      .t('OFF', 544, 60, 3.4);
    m.t('DISENGAGE', 477, 71, 3.8);
    /* the bar one slaps down */
    m.shr(444, 77, 66, 15, 0.5, 3);
    m.fill(444, 77, 66, 15, '#0c0a08', 1);
    Kt.put(Dk.rb(0.064, 0.0125, 0.013, 0.003, 4), I.iv, m.at(477, 84, 5));
  };
  /* which page the engine screens show: 93 x 99 */
  Pd.dsp = (R, F, x) => {
    const m = new Mo(F, x, 0, 93, 99, { s: 4, d: 4 });
    m.screw(43, 9, 6);
    m.screw(43, 90, 6);
    const S = [
      [20, 18, 'ENG'],
      [67, 18, 'STAT'],
      [18, 39, 'ELEC'],
      [44, 39, 'FUEL'],
      [70, 39, 'ECS'],
      [18, 60, 'HYD'],
      [44, 60, 'DRS'],
      [70, 60, 'GEAR'],
    ];
    for (const [a, b, s] of S) m.sq(a, b, 20, 14.5, [[s, -0.1, 3, 0, 0.9]], { rim: 1.1, sh: 2 });
    for (const [a, s] of [
      [18, 'CANC'],
      [70, 'RCL'],
    ]) {
      m.t(s, a, 72, 2.6);
      m.ring(a, 84, 8.6, 1.1);
      m.pb(a, 84, 11);
    }
  };
}
