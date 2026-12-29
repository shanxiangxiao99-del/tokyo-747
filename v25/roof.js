/* What people put on and against their buildings: water tanks, air handlers, aerials, washing, fire stairs, shop signs.
   Kept for the buildings around the camera only; every item belongs to a building and falls with it. */
const Rf = { n: 0 };
{
  const q0 = G.level,
    R0 = q0 > 1 ? 640 : q0 ? 280 : 0,
    K = {},
    memo = new Map();
  let cx = 1e9,
    cz = 1e9,
    dirty = 0,
    job = null;
  const mk = (f) => {
    const m = new Wr.Mesh2();
    f(m, COL);
    const g = m.flatGeo();
    return g;
  };
  const wh = '#dedcd4',
    gy = '#8f9496',
    dk = '#23272a',
    md = '#6b7175',
    st = '#a9b0b4';
  /* a panel with room for words: the whole of one board of signs.js lies on it */
  const WD = [];
  const word = (p, q, r2, s, c) => WD.push([p, q, r2, s, c]);
  const kit = {
    acu: [
      3600,
      0.9,
      (m) => {
        const w = COL('#d3d2cb'),
          d = COL(dk);
        m.box(0, 0.12, 0, 1.22, 0.12, 0.72, COL(md));
        m.box(0, 0.98, 0, 1.2, 1.6, 0.74, w);
        m.box(0, 0.98, 0.38, 1.02, 1.34, 0.02, COL('#565c60'));
        for (let i = 0; i < 9; i++) m.box(0, 0.38 + i * 0.15, 0.395, 1.02, 0.05, 0.02, w);
        m.cyl(0, 1.86, 0, 0.33, 0.2, 12, COL('#b9bbb6'), 'y');
        m.cyl(0, 1.965, 0, 0.29, 0.02, 12, d, 'y');
        m.box(0, 1.985, 0, 0.6, 0.015, 0.05, w);
        m.box(0, 1.985, 0, 0.05, 0.015, 0.6, w);
      },
    ],
    unit: [
      900,
      0.5,
      (m) => {
        const w = COL('#e2e0d8');
        m.box(0, 0.36, 0, 0.8, 0.56, 0.3, w);
        m.cyl(-0.09, 0.36, 0.155, 0.235, 0.02, 14, COL(dk));
        for (let i = 0; i < 4; i++) m.box(-0.09, 0.2 + i * 0.11, 0.17, 0.46, 0.014, 0.012, w);
        m.box(-0.28, 0.04, 0, 0.08, 0.08, 0.34, COL(md));
        m.box(0.28, 0.04, 0, 0.08, 0.08, 0.34, COL(md));
      },
    ],
    tankP: [
      520,
      1.8,
      (m) => {
        const w = COL('#d6cfae'),
          l = COL('#b7b08f'),
          s = COL(md);
        for (const x of [-1.1, 1.1]) for (const z of [-0.8, 0.8]) m.box(x, 0.4, z, 0.12, 0.8, 0.12, s);
        m.box(0, 0.84, 0, 2.6, 0.1, 2, s);
        m.box(0, 1.9, 0, 2.5, 2, 1.9, w);
        for (let i = -1; i < 2; i++) {
          m.box(i * 0.83 + 0.0, 1.9, 0.96, 0.05, 2, 0.03, l);
          m.box(i * 0.83, 1.9, -0.96, 0.05, 2, 0.03, l);
          m.box(1.26, 1.9, i * 0.6, 0.03, 2, 0.05, l);
          m.box(-1.26, 1.9, i * 0.6, 0.03, 2, 0.05, l);
        }
        m.box(0, 1.9, 0, 2.56, 0.06, 1.96, l);
        m.box(0.6, 2.95, 0.3, 0.6, 0.12, 0.6, l);
        for (const x of [-0.2, 0.2]) m.box(-0.7 + x, 1.6, 1.05, 0.04, 2.9, 0.04, s);
        for (let i = 0; i < 8; i++) m.box(-0.7, 0.4 + i * 0.34, 1.05, 0.4, 0.03, 0.03, s);
      },
    ],
    tankC: [
      340,
      1.5,
      (m) => {
        const s = COL('#bcc3c7');
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.8;
          m.box(Math.cos(a) * 0.75, 0.35, Math.sin(a) * 0.75, 0.1, 0.7, 0.1, COL(md));
        }
        m.cyl(0, 1.95, 0, 1, 2.5, 18, s, 'y');
        m.cyl(0, 3.36, 0, 0.98, 0.34, 18, COL('#aab2b6'), 'y', 0.12);
        for (let i = 0; i < 3; i++) m.cyl(0, 1.1 + i * 0.8, 0, 1.02, 0.06, 18, COL('#8d969a'), 'y');
      },
    ],
    cool: [
      420,
      2.6,
      (m) => {
        const w = COL('#cfc8b6');
        m.box(0, 1.5, 0, 3.3, 2.6, 3.3, w);
        for (const z of [-1.67, 1.67])
          for (let i = 0; i < 9; i++) m.box(0, 0.55 + i * 0.2, z, 2.9, 0.09, 0.05, COL(md));
        for (const x of [-1.67, 1.67])
          for (let i = 0; i < 9; i++) m.box(x, 0.55 + i * 0.2, 0, 0.05, 0.09, 2.9, COL(md));
        m.cyl(0, 3.1, 0, 1.32, 0.62, 20, COL('#b8b2a2'), 'y');
        m.cyl(0, 3.38, 0, 1.24, 0.02, 20, COL(dk), 'y');
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3;
          m.quad(
            [-Math.cos(a) * 1.2 - 0.1 * Math.sin(a), 3.4, -Math.sin(a) * 1.2 + 0.1 * Math.cos(a)],
            [Math.cos(a) * 1.2 - 0.1 * Math.sin(a), 3.44, Math.sin(a) * 1.2 + 0.1 * Math.cos(a)],
            [Math.cos(a) * 1.2 + 0.14 * Math.sin(a), 3.4, Math.sin(a) * 1.2 - 0.14 * Math.cos(a)],
            [-Math.cos(a) * 1.2 + 0.14 * Math.sin(a), 3.44, -Math.sin(a) * 1.2 - 0.14 * Math.cos(a)],
            COL('#9aa1a4'),
          );
        }
        for (const x of [-1.4, 1.4]) m.box(x, 0.1, 0, 0.2, 0.2, 3.2, COL(md));
      },
    ],
    duct: [
      320,
      2.4,
      (m) => {
        const s = COL('#b4bbbf'),
          l = COL('#8b9397');
        m.box(0, 0.75, 0, 5, 0.62, 0.62, s);
        for (let i = 0; i < 6; i++) m.box(-2.4 + i * 0.96, 0.75, 0, 0.06, 0.72, 0.72, l);
        for (const x of [-1.7, 0, 1.7]) m.box(x, 0.22, 0, 0.1, 0.44, 0.7, COL(md));
        m.box(2.5, 1.15, 0, 0.62, 1.4, 0.62, s);
        m.box(2.75, 1.85, 0, 1.1, 0.6, 0.62, s);
        m.box(3.32, 1.85, 0, 0.03, 0.52, 0.54, COL(dk));
      },
    ],
    ant: [
      620,
      0.5,
      (m) => {
        const s = COL('#a8afb2');
        m.cyl(0, 1.9, 0, 0.03, 3.8, 6, s, 'y');
        m.box(0, 3.45, 0.1, 0.03, 0.03, 1.7, s);
        for (let i = 0; i < 8; i++) m.box(0, 3.45, -0.65 + i * 0.21, 0.62 - 0.045 * i, 0.018, 0.018, s);
        m.box(0, 2.85, 0, 0.95, 0.025, 0.025, s);
        for (const x of [-0.45, -0.15, 0.15, 0.45]) m.box(x, 2.85, 0, 0.018, 0.018, 0.75, s);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.09;
          m.quad(
            [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3],
            [Math.cos(a) * 1.3 + 0.02, 0, Math.sin(a) * 1.3],
            [0.01, 2.4, 0],
            [0, 2.4, 0],
            COL('#707679'),
          );
        }
      },
    ],
    dish: [
      300,
      0.5,
      (m) => {
        const w = COL('#e6e6e1');
        m.cyl(0, 0.5, 0, 0.035, 1, 6, COL(gy), 'y');
        const n = 14,
          c = V3(0, 1.12, 0.05),
          ax = V3(0, 0.62, 0.78),
          u = V3(1, 0, 0),
          v = V3().crossVectors(ax, u);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU,
            P = (t, r, d) => [
              c.x + (u.x * Math.cos(t) + v.x * Math.sin(t)) * r + ax.x * d,
              c.y + (u.y * Math.cos(t) + v.y * Math.sin(t)) * r + ax.y * d,
              c.z + (u.z * Math.cos(t) + v.z * Math.sin(t)) * r + ax.z * d,
            ];
          m.quad(P(a, 0.22, 0.03), P(b, 0.22, 0.03), P(b, 0.44, 0.13), P(a, 0.44, 0.13), w);
          m.quad(P(a, 0, 0), P(b, 0, 0), P(b, 0.22, 0.03), P(a, 0.22, 0.03), w);
        }
        m.box(0, 1.34, 0.45, 0.07, 0.07, 0.1, COL(dk));
        m.box(0, 1.12, 0.34, 0.02, 0.4, 0.02, COL(gy));
      },
    ],
    rail: [
      5600,
      2.1,
      (m) => {
        const s = COL('#c4c9cb');
        for (let i = 0; i < 5; i++) m.box(-2 + i, 0.55, 0, 0.045, 1.1, 0.045, s);
        for (const y of [0.35, 0.72, 1.1]) m.box(0, y, 0, 4.04, 0.04, 0.04, s);
      },
    ],
    wash: [
      420,
      1.6,
      (m) => {
        const s = COL('#b9c0c3'),
          cc = ['#eeeeea', '#eeeeea', '#8fb2d0', '#eeeeea', '#d9a7a0', '#4b5a74', '#e6dcb4'];
        for (const x of [-1.6, 1.6]) {
          m.box(x, 0.95, 0, 0.05, 1.9, 0.05, s);
          m.box(x, 1.85, 0, 0.05, 0.05, 1, s);
          m.box(x, 0.05, 0, 0.3, 0.1, 0.8, COL('#9c9b95'));
        }
        for (const z of [-0.4, 0.4]) m.box(0, 1.88, z, 3.3, 0.035, 0.035, s);
        let x = -1.45,
          i = 0;
        const R = RNG(9);
        while (x < 1.3) {
          const w = 0.35 + R() * 0.75,
            l = 0.6 + R() * 0.75,
            z = i % 2 ? 0.4 : -0.4,
            c = COL(cc[i % 7]),
            b = (R() - 0.5) * 0.16;
          m.quad(
            [x, 1.88, z],
            [x + w, 1.88, z],
            [x + w, 1.88 - l, z + b],
            [x, 1.88 - l * (0.94 + 0.1 * R()), z + b * 1.4],
            c,
          );
          x += w * 0.62 + 0.08;
          i++;
        }
      },
    ],
    pv: [
      700,
      1.6,
      (m) => {
        const p = COL('#101a30'),
          f = COL('#9aa2a8');
        const a = 0.35;
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 1.06,
            q = (u, v) => [x + u, 0.35 + v * Math.sin(a), -v * Math.cos(a) + 0.8];
          m.quad(q(-0.5, 0), q(0.5, 0), q(0.5, 1.7), q(-0.5, 1.7), p);
          for (const t of [0, 0.57, 1.13, 1.7])
            m.quad(
              q(-0.52, t - 0.02).map((v, k) => v + (k === 1 ? 0.012 : 0)),
              q(0.52, t - 0.02).map((v, k) => v + (k === 1 ? 0.012 : 0)),
              q(0.52, t + 0.02).map((v, k) => v + (k === 1 ? 0.012 : 0)),
              q(-0.52, t + 0.02).map((v, k) => v + (k === 1 ? 0.012 : 0)),
              f,
            );
          for (const t of [-0.51, 0, 0.51])
            m.quad(
              q(t - 0.012, 0).map((v, k) => v + (k === 1 ? 0.014 : 0)),
              q(t + 0.012, 0).map((v, k) => v + (k === 1 ? 0.014 : 0)),
              q(t + 0.012, 1.7).map((v, k) => v + (k === 1 ? 0.014 : 0)),
              q(t - 0.012, 1.7).map((v, k) => v + (k === 1 ? 0.014 : 0)),
              f,
            );
        }
        for (const x of [-1.4, 0, 1.4]) {
          m.box(x, 0.17, 0.75, 0.05, 0.34, 0.05, f);
          m.box(x, 0.46, -0.7, 0.05, 0.92, 0.05, f);
        }
      },
    ],
    plant: [
      420,
      0.9,
      (m) => {
        const R = RNG(4);
        m.box(0, 0.22, 0, 1.7, 0.44, 0.55, COL('#8a6a50'));
        for (let i = 0; i < 7; i++) {
          const x = -0.7 + i * 0.235,
            h = 0.4 + R() * 0.6;
          m.cyl(
            x,
            0.44 + h / 2,
            (R() - 0.5) * 0.2,
            0.16 + 0.1 * R(),
            h,
            6,
            COL(['#3d6a2c', '#557f33', '#2f5a34'][i % 3]),
            'y',
            0.06,
          );
        }
      },
    ],
    vent: [
      520,
      0.7,
      (m) => {
        const s = COL('#aab1b5');
        for (const [x, h] of [
          [-0.55, 0.9],
          [0, 1.3],
          [0.5, 0.75],
        ]) {
          m.cyl(x, h / 2, 0, 0.13, h, 9, s, 'y');
          m.cyl(x, h + 0.08, 0, 0.27, 0.2, 9, s, 'y', 0.16);
        }
      },
    ],
    stair: [
      3000,
      1.9,
      (m) => {
        /* one storey of an outside stair: two flights and landings; height 1 */ const s = COL('#8e9599'),
          t = COL('#6c7377');
        for (const z of [-2.05, 2.05]) m.box(0, z < 0 ? 0.5 : 0.012, z, 2.1, 0.03, 1, t);
        const fl = (x, y0, y1, z0, z1) => {
          const n = 8;
          for (let i = 0; i < n; i++) {
            const k = (i + 0.5) / n;
            m.box(x, mix(y0, y1, k), mix(z0, z1, k), 0.95, 0.014, 0.34, t);
          }
          for (const e of [-0.49, 0.49]) {
            m.quad([x + e, y0 - 0.05, z0], [x + e, y0 + 0.03, z0], [x + e, y1 + 0.03, z1], [x + e, y1 - 0.05, z1], s);
            m.quad([x + e, y0 + 0.3, z0], [x + e, y0 + 0.33, z0], [x + e, y1 + 0.33, z1], [x + e, y1 + 0.3, z1], s);
            for (let i = 0; i < 5; i++) {
              const k = i / 4;
              m.box(x + e, mix(y0, y1, k) + 0.16, mix(z0, z1, k), 0.025, 0.33, 0.025, s);
            }
          }
        };
        fl(-0.52, 0, 0.5, 1.55, -1.55);
        fl(0.52, 0.5, 1, -1.55, 1.55);
        for (const x of [-1.05, 1.05]) for (const z of [-2.5, 2.5]) m.box(x, 0.5, z, 0.1, 1, 0.1, s);
        for (const z of [-2.53, 2.53]) {
          const y = z < 0 ? 0.5 : 0;
          for (const h of [0.17, 0.33]) m.box(0, y + h, z, 2.1, 0.012, 0.03, s);
        }
      },
    ],
    sgA: [
      460,
      1.2,
      (m) => {
        const w = COL('#ffffff');
        m.box(0, 2.2, 0, 0.22, 4.4, 1.1, w);
        for (const y of [0.8, 3.6]) m.box(0, y, -0.78, 0.06, 0.06, 0.5, COL(md));
        for (const e of [-1, 1])
          word(
            [e * 0.115, 4.4, e * 0.55],
            [e * 0.115, 4.4, -e * 0.55],
            [e * 0.115, 0, -e * 0.55],
            [e * 0.115, 0, e * 0.55],
            w,
          );
      },
    ],
    sgB: [
      460,
      1.2,
      (m) => {
        const w = COL('#ffffff');
        m.box(0, 1.6, 0, 0.18, 3.2, 0.8, w);
        m.box(0, 1.6, -0.55, 0.06, 0.06, 0.4, COL(md));
        for (const e of [-1, 1])
          word(
            [e * 0.095, 3.2, e * 0.4],
            [e * 0.095, 3.2, -e * 0.4],
            [e * 0.095, 0, -e * 0.4],
            [e * 0.095, 0, e * 0.4],
            w,
          );
      },
    ],
    sgC: [
      460,
      1.6,
      (m) => {
        const w = COL('#ffffff');
        m.box(0, 0.6, 0, 4, 1.06, 0.16, w);
        word([-1.98, 1.1, 0.085], [1.98, 1.1, 0.085], [1.98, 0.1, 0.085], [-1.98, 0.1, 0.085], w);
      },
    ],
    awn: [
      420,
      1.6,
      (m) => {
        const a = COL('#ffffff'),
          b = COL('#e9e6dc');
        for (let i = 0; i < 8; i++) {
          const x0 = -1.7 + i * 0.425,
            c = i % 2 ? a : b.clone().multiplyScalar(0.45);
          m.quad([x0, 0.62, 0], [x0 + 0.425, 0.62, 0], [x0 + 0.425, 0.1, 1.15], [x0, 0.1, 1.15], c);
          m.quad([x0, 0.1, 1.15], [x0 + 0.425, 0.1, 1.15], [x0 + 0.425, -0.12, 1.16], [x0, -0.12, 1.16], c);
        }
        m.quad([-1.7, 0.62, 0], [-1.7, 0.1, 1.15], [-1.7, 0.1, 1.1], [-1.7, 0.55, 0], a);
        m.quad([1.7, 0.62, 0], [1.7, 0.1, 1.15], [1.7, 0.1, 1.1], [1.7, 0.55, 0], a);
      },
    ],
    hut: [
      560,
      1.8,
      (m) => {
        const c = COL('#c9c5ba');
        m.box(0, 1.25, 0, 2.8, 2.5, 3.4, c);
        m.box(0, 2.55, 0, 3.1, 0.12, 3.7, COL('#8e8c86'));
        m.box(0.3, 1.02, 1.71, 0.92, 2, 0.03, COL('#5b6a72'));
        m.box(0.62, 1, 1.74, 0.05, 0.12, 0.04, COL(dk));
        m.box(-0.85, 1.6, 1.71, 0.6, 0.5, 0.02, COL(dk));
      },
    ],
  };
  Rf.init = () => {
    if (!R0) return;
    const sm = (Rf.sm = new THREE.MeshStandardMaterial({
      vertexColors: !0,
      roughness: 0.62,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }));
    sm.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    sm.customProgramCacheKey = () => 'sh2';
    const f = q0 > 1 ? 1 : 0.55;
    for (const k in kit) {
      WD.length = 0;
      const [n, r, b] = kit[k],
        N = Math.ceil(n * f);
      let g = mk(b);
      const lit = /^sg/.test(k),
        nv = g.attributes.position.count;
      if (lit) {
        /* corner points of the boards, with their place in the picture */ const P = [...g.attributes.position.array],
          Nn = [...g.attributes.normal.array],
          C = [...g.attributes.color.array],
          U = new Array(nv * 2).fill(-1);
        for (const w of WD) {
          const a = V3(...w[0]),
            b2 = V3(...w[1]),
            c = V3(...w[3]),
            n2 = b2.clone().sub(a).cross(c.clone().sub(a)).normalize().multiplyScalar(-1);
          for (const [i, u, v] of [
            [0, 0, 0],
            [2, 1, 1],
            [1, 1, 0],
            [0, 0, 0],
            [3, 0, 1],
            [2, 1, 1],
          ]) {
            P.push(...w[i]);
            Nn.push(n2.x, n2.y, n2.z);
            C.push(w[4].r, w[4].g, w[4].b);
            U.push(u, v);
          }
        }
        g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setAttribute(
          'aT',
          new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage),
        );
      } else g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(nv * 2), 2));
      const m = new THREE.InstancedMesh(
        g,
        G.mat(City.shaders.svs, City.shaders.sfs, {
          vc: !0,
          side: THREE.DoubleSide,
          d: lit ? { SIGN: 1 } : {},
          u: {
            uEm: { value: COL(lit ? '#ffffff' : '#000').multiplyScalar(lit ? 1.1 : 0) },
            uGl: { value: /pv|tankC/.test(k) ? 0.5 : 0 },
            uPix: { value: 0 },
          },
        }),
        N,
      );
      m.count = 0;
      m.frustumCulled = !1;
      m.setColorAt(0, COL('#fff'));
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      G.scene.add(m);
      K[k] = { m, n: N, r, c: 0, A: m.instanceMatrix.array, C: m.instanceColor.array, T: lit ? g.attributes.aT : null };
      if (k !== 'rail' && k !== 'stair')
        Sh.reg('r_' + k, g, Rf.sm, clamp((N * 0.12) | 0, 16, 110), { sh: 1, vt: 30, r: r * 0.4 });
      else Sh.reg('r_' + k, g, Rf.sm, k === 'rail' ? 220 : 90, { sh: 1, vt: 26, r: 0.3 });
    }
    const sh = Cars.more;
    Cars.more = (s) => {
      sh?.(s);
      let i = 0;
      for (const o of Rf.S) {
        if (i++ > 520) break;
        s(o[0], o[1], o[2], o[3], o[4], o[5], o[6]);
      }
    };
    Rf.on = !0;
  };
  Rf.S = [];
  Rf.cars = [];
  /* the painted bays of the car parks: same cells and same hash as the ground shader */
  const plans = new Map(),
    lotM = new Map();
  const lots = (x, z, R, out) => {
    const S = City.seeds,
      i0 = Math.floor((x - SX) / SC),
      j0 = Math.floor((z - SX) / SC);
    if (lotM.size > 6000) lotM.clear();
    {
      const a = (R && job.q % 3) - 1,
        b = ((job.q / 3) | 0) - 1;
      job.q++;
      for (let once = 0; once < 1; once++) {
        const i = i0 + a,
          j = j0 + b;
        if (i < 0 || j < 0 || i >= SN || j >= SN) continue;
        const id = j * SN + i,
          sx = S[id * 4],
          sz = S[id * 4 + 1];
        if (Math.hypot(sx - x, sz - z) > R + 420) continue;
        let g = plans.get(id);
        if (g === undefined) plans.set(id, (g = City.plan(i, j)));
        if (!g) continue;
        const c = Math.cos(g.A),
          s = Math.sin(g.A),
          dx = x - g.X,
          dz = z - g.Z,
          u = c * dx + s * dz,
          v = -s * dx + c * dz,
          k = ss(70, 210, Math.hypot(u, v)),
          U = u + 10 * Math.sin(v / 88 + g.r * 20) * k,
          V = v + 8 * Math.sin(u / 112 + g.r * 31) * k,
          n = Math.ceil(R / 23),
          m = Math.ceil(R / 17),
          q = Math.fround(g.r * 91),
          ci = Math.floor(U / 23),
          cj = Math.floor(V / 17);
        for (let e = -m; e <= m; e++)
          for (let d = -n; d <= n; d++) {
            const gx = ci + d,
              gy = cj + e;
            if (Cars.h1(Math.fround(gx + q), Math.fround(gy + q)) >= 0.32) continue;
            /* only blocks that are car parks (city.js) */
            if (Cars.h1(Math.fround(Math.floor(((gx + 0.5) * 23) / g.bw) + Math.floor(g.r * 613)), Math.fround(Math.floor(((gy + 0.5) * 17) / g.bd) + Math.floor(g.r * 613))) >= 0.3) continue;
            const ky = id * 1e4 + (gx + 50) * 100 + gy + 50;
            let L = lotM.get(ky);
            if (!L) {
              L = [];
              for (let w = -4; w < 5; w++)
                for (const sd of [-1, 1]) {
                  const h = hashI(gx * 31 + w, gy * 17 + sd, id & 1023);
                  if (h > 0.52) continue;
                  const W = g.warp((gx + 0.5) * 23 + w * 2.6, (gy + 0.5) * 17 + sd * 5.6),
                    X = g.X + W[0],
                    Z = g.Z + W[1],
                    an = g.A + W[2],
                    fx = -Math.sin(an),
                    fz = Math.cos(an);
                  const lx = ((gx + 0.5) * 23 + w * 2.6) / g.bw,
                    ly = ((gy + 0.5) * 17 + sd * 5.6) / g.bd,
                    rx = (0.5 - Math.abs(lx - Math.floor(lx) - 0.5)) * g.bw,
                    ry = (0.5 - Math.abs(ly - Math.floor(ly) - 0.5)) * g.bd;
                  if (rx < 4.2 || ry < 5.4 || g.edge(W[0], W[1]) < 18 || City.cls(X, Z) !== 1 || Tw.inside(X, Z, 1.5)) continue;
                  if (
                    City.hit(X + fx * 2.6, GY + 1, Z + fz * 2.6) ||
                    City.hit(X - fx * 2.6, GY + 1, Z - fz * 2.6) ||
                    City.hit(X + fz * 1.2, GY + 1, Z - fx * 1.2) ||
                    City.hit(X - fz * 1.2, GY + 1, Z + fx * 1.2) ||
                    (City.sk && 0)
                  )
                    continue;
                  const t = (h * 40) % 1 < 0.5 ? 0 : Math.PI;
                  L.push([X, Z, Math.atan2(fx, fz) + t + (((h * 77) % 1) - 0.5) * 0.06, (h * 1913) % 1]);
                }
              lotM.set(ky, L);
            }
            for (const p of L) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < R * R) out.push(p);
          }
      }
    }
  };
  /* items of one building: k, local side/height/depth, turn, scale y, colour */
  const VC = [
      '#c0271d',
      '#e8b21c',
      '#f3f0e6',
      '#1c5fae',
      '#1d8a4c',
      '#e4681c',
      '#f6f4ee',
      '#7a2f8a',
      '#d43c6a',
      '#f3f0e6',
      '#17324f',
    ].map(COL),
    W1 = COL('#ffffff');
  const items = (r, k) => {
    const o = k * 4,
      x = r.A[o],
      z = r.A[o + 1],
      w = r.A[o + 2],
      d = r.A[o + 3],
      h = r.B[o],
      a = r.B[o + 1],
      st = r.B[o + 3],
      y0 = r.Y[k],
      sd = r.B[o + 2],
      top = y0 + h,
      L = [];
    if (st > 6.5 || h > 330) return L;
    const H = (n) => hashI((x * 3) | 0, (z * 3) | 0, n),
      ca = Math.cos(a),
      sa = Math.sin(a);
    const free = (u, v, y) => !City.hit(x + ca * u - sa * v, y, z + sa * u + ca * v);
    const put = (k, u, y, v, t = 0, s = 1, c = W1, sy = 1) =>
      L.push({
        k,
        x: x + ca * u - sa * v,
        y,
        z: z + sa * u + ca * v,
        a: a + t,
        s,
        sy,
        c,
        t:
          k[0] === 's' && k[1] === 'g'
            ? (k === 'sgC' ? 32 : 0) + ((hashI((x * 7) | 0, (z * 7) | 0, 200 + L.length) * 32) | 0)
            : 0,
      });
    if (st < 0.5) {
      /* houses: an aerial on the ridge, a unit by the wall */ if (H(1) < 0.42)
        put(H(2) < 0.75 ? 'ant' : 'dish', (H(3) - 0.5) * w * 0.3, top - 0.2, 0, H(4) * 6);
      if (H(5) < 0.5) {
        const s = H(6) < 0.5 ? -1 : 1;
        if (H(8) < 0.75) {
          const t = -s,
            u = t * (w / 2 + 1.35),
            v = (H(9) < 0.5 ? 1 : -1) * (d / 2 - 2.3);
          if (
            [-2.2, 0, 2.2].every((e) => free(u - 0.85, v + e, GY + 1) && free(u + 0.95, v + e, GY + 1)) &&
            City.cls(x + ca * u - sa * v, z + sa * u + ca * v) === 1
          )
            L.push({
              car: [x + ca * u - sa * v, z + sa * u + ca * v, Math.atan2(-sa, ca) + (H(10) < 0.5 ? Math.PI : 0), H(12)],
            });
        }
        if (free(s * (w / 2 + 0.35), (H(7) - 0.5) * d * 0.6, GY + 1))
          put('unit', s * (w / 2 + 0.32), y0, (H(7) - 0.5) * d * 0.6, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      return L;
    }
    const e = 1.3,
      W = w - 2 * e,
      D = d - 2 * e;
    if (W > 3 && D > 3) {
      const cells = [],
        n = Math.max(1, (W / 3.4) | 0),
        m = Math.max(1, (D / 3.4) | 0);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) cells.push([(-0.5 + (i + 0.5) / n) * W, (-0.5 + (j + 0.5) / m) * D]);
      for (let i = cells.length - 1; i > 0; i--) {
        const j = (H(100 + i) * (i + 1)) | 0;
        [cells[i], cells[j]] = [cells[j], cells[i]];
      }
      let q = 0;
      const nx = () => {
        while (q < cells.length) {
          const c = cells[q++];
          if (free(c[0], c[1], top + 0.6)) return c;
        }
        return null;
      };
      const add = (k, p, t = 0, s = 1, c) => {
        if (H(200 + q) > p) return;
        const u = nx();
        if (u) put(k, u[0], top, u[1], t, s, c);
      };
      if (st < 1.5) {
        if (h < 40) add('hut', 0.75, H(9) < 0.5 ? 0 : Math.PI);
        add(H(11) < 0.6 ? 'tankP' : 'tankC', 0.8, H(12) < 0.5 ? 0 : Math.PI / 2);
        if (W * D > 240) {
          add('tankP', 0.7);
          add('acu', 0.8);
          add('acu', 0.8);
          add('hut', 0.5);
          add('vent', 0.7);
        }
        add('ant', 0.85, H(13) * 6);
        add('dish', 0.4, H(14) * 6);
        for (let i = 0; i < 3; i++) add('wash', h < 34 ? 0.5 : 0.1, H(15 + i) < 0.5 ? 0 : Math.PI / 2);
        add('plant', 0.4, 0);
        add('vent', 0.6);
        add('pv', 0.25);
        add('pv', 0.2);
      } else if (st < 3.5) {
        add('hut', h < 50 ? 0.6 : 0.2, H(9) < 0.5 ? 0 : Math.PI);
        const row = 2 + ((H(20) * 4) | 0);
        for (let i = 0; i < row + Math.min(8, ((W * D) / 70) | 0); i++) add('acu', 0.92, H(21) < 0.5 ? 0 : Math.PI / 2);
        add('tankP', 0.4);
        add('duct', 0.6, H(22) < 0.5 ? 0 : Math.PI / 2);
        add('vent', 0.6);
        add('ant', 0.5, H(23) * 6);
        add('cool', W > 14 ? 0.45 : 0);
        add('pv', 0.25);
        add('pv', 0.25);
        add('plant', 0.25);
      } else if (st < 5.5) {
        const big = Math.min(6, ((W * D) / 90) | 0);
        for (let i = 0; i < big; i++) add('cool', 0.6, 0, 0.9 + 0.4 * H(31 + i));
        for (let i = 0; i < big + 2; i++) add('acu', 0.9, H(41) < 0.5 ? 0 : Math.PI / 2);
        for (let i = 0; i < 2; i++) add('duct', 0.7, H(43 + i) < 0.5 ? 0 : Math.PI / 2);
        add('vent', 0.8);
        add('ant', 0.4);
      } else {
        for (let i = 0; i < 4; i++) add('vent', 0.7);
        add('duct', 0.3);
      }
      /* railings round the edge */ if (st < 3.5 && h < 62 && H(50) < 0.62) {
        const rl = (L, f) => {
          const n = Math.max(1, Math.round(L / 4));
          for (let i = 0; i < n; i++) f((-0.5 + (i + 0.5) / n) * L, L / n / 4);
        };
        for (const s of [-1, 1]) {
          rl(w - 0.5, (u, q) => {
            if (free(u, s * (d / 2 - 0.25), top + 0.6))
              L.push({
                k: 'rail',
                x: x + ca * u - sa * s * (d / 2 - 0.25),
                y: top,
                z: z + sa * u + ca * s * (d / 2 - 0.25),
                a,
                s: 1,
                sx: q,
                sy: 1,
                c: W1,
              });
          });
          rl(d - 0.5, (v, q) => {
            if (free(s * (w / 2 - 0.25), v, top + 0.6))
              L.push({
                k: 'rail',
                x: x + ca * s * (w / 2 - 0.25) - sa * v,
                y: top,
                z: z + sa * s * (w / 2 - 0.25) + ca * v,
                a: a + Math.PI / 2,
                s: 1,
                sx: q,
                sy: 1,
                c: W1,
              });
          });
        }
      }
    }
    /* against the walls */
    if (y0 < GY + 0.6 && st < 3.5 && h > 8 && h < 66) {
      const fh = st < 1.5 ? 3 : st < 2.5 ? 3.7 : 3.8;
      if (H(60) < 0.5 && d > 6.5) {
        const s = H(61) < 0.5 ? -1 : 1,
          u = s * (w / 2 + 1.12),
          v = (H(62) - 0.5) * (d - 6.2);
        if (
          [-2.4, 0, 2.4].every((e) => free(u + s * 0.9, v + e, GY + 2) && free(u + s * 0.9, v + e, GY + h * 0.7)) &&
          City.cls(x + ca * u - sa * v, z + sa * u + ca * v) !== 0
        ) {
          const n = Math.floor((h - 1) / fh);
          for (let i = 0; i < n && i < 17; i++)
            L.push({
              k: 'stair',
              x: x + ca * u - sa * v,
              y: y0 + i * fh,
              z: z + sa * u + ca * v,
              a,
              s: 1,
              sy: fh,
              c: W1,
            });
        }
      }
      for (const f of [1, -1]) {
        const v = f * (d / 2),
          p = H(63 + f) < (st < 1.5 ? 0.3 : 0.62);
        if (!free(0, v + f * 2.4, GY + 2)) continue;
        if (p) {
          const s = H(70 + f) < 0.5 ? -1 : 1,
            u = s * (w / 2 - 0.55),
            n = H(72 + f) < 0.45 && h > 14 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const k2 = H(74 + f + i) < 0.5 ? 'sgA' : 'sgB';
            put(
              k2,
              u,
              y0 + 4.6 + i * 4.9,
              v + f * (k2 === 'sgA' ? 0.95 : 0.75),
              f > 0 ? 0 : Math.PI,
              1,
              VC[(H(80 + f + i * 3) * VC.length) | 0],
            );
          }
        }
        const m = Math.floor(w / 4.4);
        for (let i = 0; i < m; i++) {
          const g = H(90 + i * 2 + f);
          if (g < 0.22)
            put(
              'awn',
              (-0.5 + (i + 0.5) / m) * w,
              y0 + 3,
              v,
              f > 0 ? 0 : Math.PI,
              1,
              VC[(H(120 + i + f) * VC.length) | 0],
            );
          else if (g < 0.4 && st > 1.5)
            put(
              'sgC',
              (-0.5 + (i + 0.5) / m) * w,
              y0 + 3.05,
              v + f * 0.12,
              f > 0 ? 0 : Math.PI,
              1,
              VC[(H(130 + i + f) * VC.length) | 0],
            );
        }
      }
    }
    return L;
  };
  const Y = V3(0, 1, 0),
    P = V3(),
    S = V3(),
    Q = new THREE.Quaternion(),
    M = new THREE.Matrix4();
  let lx = 0,
    lz = 0;
  /* collect over several frames so that nothing hitches */
  const start = (x, z) => {
    cx = x;
    cz = z;
    const l = [],
      R = R0,
      CH = 1024;
    for (let j = -1; j < 2; j++)
      for (let i = -1; i < 2; i++) {
        const a = (((x - HX) / CH) | 0) + i,
          b = (((z - HX) / CH) | 0) + j;
        for (const r of City.grid[b * (HS / CH) + a] || []) {
          for (let k = 0; k < r.n; k++) {
            const o = k * 4,
              dx = r.A[o] - x,
              dz = r.A[o + 1] - z,
              d = dx * dx + dz * dz;
            if (d < R * R && r.A[o + 2] > 0.1) l.push([d, r, k]);
          }
        }
      }
    l.sort((a, b) => a[0] - b[0]);
    job = { l, i: 0, o: [], c: [], q: 0 };
  };
  const key = (r, k) => {
    r.uid ??= ++Rf.uid;
    return r.uid * 1e5 + k;
  };
  Rf.uid = 0;
  const place = (t) => {
    Q.setFromAxisAngle(Y, -t.a);
    S.set(t.s * (t.sx || 1), t.s * t.sy, t.s);
    M.compose(P.set(t.x, t.y, t.z), Q, S);
    t.m = new Float32Array(M.elements);
  };
  const FINE = new Set(['unit', 'dish', 'ant', 'vent', 'plant', 'wash', 'duct', 'awn']);
  const fill = (o) => {
    for (const k in K) K[k].c = 0;
    Rf.S.length = 0;
    Rf.cars.length = 0;
    for (const c of job.c) if (!City.bare?.(c[0], c[1], 2)) Rf.cars.push(c);
    if (typeof Ml !== 'undefined') Ml.near(cx, cz, Rf.cars);
    for (const [L, dd] of o)
      for (const t of L) {
        if (dd > 1.1e5 && FINE.has(t.k)) continue;
        if (t.car) {
          if (Math.hypot(t.car[0] - cx, t.car[1] - cz) < 330) Rf.cars.push(t.car);
          continue;
        }
        const q = K[t.k];
        if (q.c >= q.n) continue;
        if (!t.m) place(t);
        q.A.set(t.m, q.c * 16);
        {
          const e = q.c * 3;
          q.C[e] = t.c.r;
          q.C[e + 1] = t.c.g;
          q.C[e + 2] = t.c.b;
        }
        if (q.T) q.T.array[q.c] = t.t;
        q.c++;
        if (Rf.S.length < 520 && t.k !== 'rail' && t.k !== 'ant' && t.k !== 'stair' && t.k[0] !== 's' && t.k !== 'awn')
          Rf.S.push([t.x, t.y + 0.02, t.z, -t.a, q.r * 0.9, q.r * 0.62, q.r * 0.5]);
      }
    G.u.uRf.value.set(cx, cz, R0 - 30);
    Rf.n = 0;
    for (const k in K) {
      const q = K[k];
      q.m.count = q.c;
      Rf.n += q.c;
      q.m.instanceMatrix._updateRange.count = Math.max(1, q.c) * 16;
      q.m.instanceMatrix.needsUpdate = !0;
      q.m.instanceColor._updateRange.count = Math.max(1, q.c) * 3;
      q.m.instanceColor.needsUpdate = !0;
      if (q.T) {
        q.T._updateRange.count = Math.max(1, q.c);
        q.T.needsUpdate = !0;
      }
    }
  };
  Rf.step = () => {
    if (!Rf.on) return;
    const c = G.cam.position;
    if (c.y > GY + 900) {
      if (Rf.n) {
        for (const k in K) K[k].m.count = 0;
        Rf.n = 0;
        Rf.S.length = 0;
        Rf.cars.length = 0;
        if (typeof Ml !== 'undefined') Ml.near(1e7, 1e7, Rf.cars);
        G.u.uRf.value.z = 0;
        cx = 1e9;
      }
      return;
    }
    /* the faster he goes, the longer one collection has to do: at 1700 km/h it would begin anew eight times a second */
    const V = Math.hypot(c.x - lx, c.z - lz) / Math.max(G.rdt || 0.016, 0.004);
    lx = c.x;
    lz = c.z;
    if (!job && (Math.hypot(c.x - cx, c.z - cz) > 55 + Math.min(110, V * 0.3) || dirty)) {
      dirty = 0;
      start(c.x, c.z);
    }
    if (job) {
      const t0 = performance.now();
      while (job.i < job.l.length && (performance.now() - t0 < 1.6 || Rf.now)) {
        const [, r, k] = job.l[job.i++],
          u = key(r, k);
        if (r.A[k * 4 + 2] < 0.1) continue;
        /* pressed flat by the bomb: what stood on it lies underneath */
        if (City.sunk) {
          const e = k * 4,
            h = r.B[e] + r.Y[k];
          if (City.sunk(r.A[e], r.A[e + 1], r.B[e + 2], h) < h - 1) continue;
        }
        let L = memo.get(u);
        if (!L) {
          if (memo.size > 9000) memo.clear();
          memo.set(u, (L = items(r, k)));
          /* worked out house by house: all of them in the last picture took up to 30 ms */
          for (const t of L) if (!t.car) place(t);
        }
        if (L.length) job.o.push([L, job.l[job.i - 1][0]]);
      }
      while (job.i >= job.l.length && job.q < 9 && (performance.now() - t0 < 1.6 || Rf.now))
        lots(cx, cz, Math.min(R0, 300), job.c);
      if (job.i >= job.l.length && job.q >= 9 && (performance.now() - t0 < 1.2 || Rf.now)) {
        Tw.cars(cx, cz, Math.min(R0, 300), job.c);
        fill(job.o);
        job = null;
      }
    }
  };
  /* the building is breaking up: its things come loose */
  Rf.drop = (r, k, at) => {
    if (!Rf.on) return;
    const L = memo.get(key(r, k));
    dirty = 1;
    if (!L) return;
    let n = 0;
    for (const t of L) {
      if (t.car) continue;
      if (n++ > 46) break;
      const dx = t.x - (at?.x ?? t.x),
        dz = t.z - (at?.z ?? t.z),
        l = Math.hypot(dx, dz) || 1,
        q = 5 + Math.random() * 9;
      Sh.add(
        'r_' + t.k,
        { x: t.x, y: t.y + 0.5, z: t.z },
        {
          x: (dx / l) * q + (Math.random() - 0.5) * 6,
          y: 2 + Math.random() * 7,
          z: (dz / l) * q + (Math.random() - 0.5) * 6,
        },
        { s: t.s, st: 1, w: 3, c: t.c },
      );
    }
  };
  Rf.reset = () => {
    dirty = 1;
  };
}
