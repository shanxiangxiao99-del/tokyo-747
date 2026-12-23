/* Beside and below the pilots: the steering tiller and its scale, oxygen masks, plugs, mats, pedal cranks, scuffed kick plates, the handset. */
{
  const X = 0.53,
    { at, I, Mo, Pic, word } = Kt,
    LT = '#ebe6d8',
    box = (w, h, d, r, k, M, n = 3) => Kt.put(Dk.rb(w, h, d, r, n), k, M);
  /* painted metal that shoes and flight bags have been at for thirty years */
  let kp;
  const kick = (M, w, h, o = {}) => {
    if (!kp) {
      kp = new Pic(480, 360, 1.3);
      const m = Object.create(Mo.prototype);
      Object.assign(m, { p: kp, w: 480, h: 360, ink: I.br });
      Kt.clip(kp, () => kp.flood('#5b5146', 1, 1.6));
      m.wear(3);
      m.dr((g) => {
        const r = Kt.rnd;
        for (let i = 0; i < 90; i++) {
          const x = r() * 480,
            y = 360 - r() * r() * 330,
            l = 6 + r() * 40,
            a = (r() - 0.5) * 0.7;
          g.strokeStyle = r() < 0.62 ? `rgba(18,15,12,${0.1 + r() * 0.2})` : `rgba(206,196,178,${0.06 + r() * 0.13})`;
          g.lineWidth = 0.4 + r() * 2.2;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + l * 0.5, y + l * a * 0.4, x + l, y + l * a);
          g.stroke();
        }
        const q = g.createLinearGradient(0, 200, 0, 360);
        q.addColorStop(0, 'rgba(15,12,9,0)');
        q.addColorStop(1, 'rgba(15,12,9,.42)');
        g.fillStyle = q;
        g.fillRect(0, 0, 480, 360);
      });
      for (const x of [10, 163, 317, 470]) for (const y of [10, 350]) m.screw(x, y, 8);
    }
    Kt.plate(
      M,
      -w / 2,
      -h / 2,
      w / 2,
      h / 2,
      0,
      o.d ?? 0.004,
      { ...I.br, c: [1, 1, 1], e: 0 },
      kp.uv(0, 0, Math.min(480, w * 1000), Math.min(360, h * 1000)),
      0.0012,
      0.05,
      Kt.ink('#5b5146', 0.62, 0, 0.5),
    );
  };
  /* the lining below the windows is out of reach of shoes: clean paint, a few marks from sleeves and bags */
  let wp;
  const wall = (M, w, h) => {
    if (!wp) {
      wp = new Pic(580, 300, 1);
      const m = Object.create(Mo.prototype);
      Object.assign(m, { p: wp, w: 580, h: 300, ink: I.br });
      Kt.clip(wp, () => wp.flood('#6b6054', 0.7, 0.3));
      m.wear(0.8);
      m.dr((g) => {
        const r = Kt.rnd,
          q = g.createLinearGradient(0, 0, 0, 300);
        q.addColorStop(0, 'rgba(255,240,214,.05)');
        q.addColorStop(0.6, 'rgba(0,0,0,0)');
        q.addColorStop(1, 'rgba(10,8,6,.3)');
        g.fillStyle = q;
        g.fillRect(0, 0, 580, 300);
        for (let i = 0; i < 26; i++) {
          const x = r() * 580,
            y = 120 + r() * 170,
            l = 4 + r() * 22;
          g.strokeStyle = r() < 0.5 ? `rgba(22,18,14,${0.05 + r() * 0.1})` : `rgba(210,200,182,${0.04 + r() * 0.08})`;
          g.lineWidth = 0.3 + r() * 0.8;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + l, y + (r() - 0.5) * l * 0.4);
          g.stroke();
        }
      });
      for (let x = 10; x < 580; x += 112) for (const y of [9, 291]) m.screw(x, y, 7);
    }
    Kt.plate(
      M,
      -w / 2,
      -h / 2,
      w / 2,
      h / 2,
      0,
      0.005,
      { ...I.br, c: [1, 1, 1], e: 0 },
      wp.uv(0, 0, Math.min(580, w * 1000), Math.min(300, h * 1000)),
      0.0014,
      0.04,
      Kt.ink('#6b6054', 0.62, 0, 0.5),
    );
  };
  /* a pocket with charts and the aircraft's papers */
  const pocket = (M) => {
    const k = Kt.ink('#3b342c', 0.55, 0, 0.6),
      W = 0.225,
      H = 0.125;
    Kt.plate(M, -W / 2, -H / 2, W / 2, H / 2, 0.003, 0.004, k, null, 0.0015, 0.04);
    const F = M.clone().multiply(at(0, -H / 2, 0.006, 0.17));
    Kt.plate(F, -W / 2, 0, W / 2, H * 0.8, 0.012, 0.0035, k, null, 0.0014, 0.04);
    for (const x of [-1, 1])
      box(0.004, H * 0.8, 0.028, 0.001, k, M.clone().multiply(at(x * (W / 2 - 0.002), -H * 0.1, 0.02)), 1);
    box(W, 0.004, 0.02, 0.001, k, M.clone().multiply(at(0, -H / 2 + 0.002, 0.014)), 1);
    /* rubbed edge */
    box(W * 0.99, 0.0022, 0.0042, 0.0009, Kt.ink('#6d6252', 0.45, 0.2), F.clone().multiply(at(0, H * 0.8, 0.0138)), 1);
    [
      ['#dcd6c4', 0.17, 0.148, -0.018, 0.0045, 0.02],
      ['#2d4a6e', 0.155, 0.137, 0.016, 0.0095, -0.03],
      ['#e8e3d3', 0.148, 0.121, -0.028, 0.0135, 0.045],
      ['#7c2a20', 0.12, 0.112, 0.04, 0.017, -0.015],
    ].forEach(([c, w, h, x, z, a], i) => {
      const P = M.clone().multiply(at(x, -H / 2 + 0.006 + h / 2, 0.006 + z, 0.13, 0, a));
      box(w, h, i % 2 ? 0.0035 : 0.0022, 0.001, Kt.ink(c, 0.62), P, 1);
      if (i === 0 || i === 2)
        for (let j = 0; j < 5; j++)
          Kt.quad(
            P,
            -w * 0.42,
            h * 0.5 - 0.009 - j * 0.0052,
            w * (j === 0 ? 0.05 : 0.3 - ((j * 7) % 3) * 0.12),
            h * 0.5 - 0.0074 - j * 0.0052,
            0.00122,
            Kt.ink(j === 0 ? '#23211e' : '#8d8878', 0.8),
          );
    });
  };
  Pd.side = () => {
    let ox, mat, jk, tl, cr;
    for (const s of [-1, 1]) {
      const F = (dx, z, y = -0.5748) => at(X + s * dx, y, z, -Math.PI / 2);
      /* steering tiller: scale plate, column, the black half wheel with its grip */
      {
        const m = new Mo(F(1.142, -0.655), -82, -98, 164, 196, { d: 3, s: 2.4, like: tl });
        if (!tl) {
          tl = m;
          m.dz([
            [8, 8],
            [156, 8],
            [8, 188],
            [156, 188],
          ]);
          m.t('NOSE GEAR STEERING', 82, 16, 4);
          const c = [82, 104];
          m.ring(c[0], c[1], 62, 0.8, -Math.PI / 2 - 1.3, -Math.PI / 2 + 1.3);
          for (let a = -70; a <= 70; a += 10) {
            const q = a * DEG,
              n = Math.sin(q),
              k = -Math.cos(q),
              l = a % 20 ? 4 : 7;
            m.line(
              [
                [c[0] + n * 62, c[1] + k * 62],
                [c[0] + n * (62 + l), c[1] + k * (62 + l)],
              ],
              0.8,
            );
            if (a % 20 === 10 || a === 0 || a % 20 === -10) m.t(String(Math.abs(a)), c[0] + n * 74, c[1] + k * 74, 4.4);
          }
          m.t('L', 14, 74, 6).t('R', 150, 74, 6);
          m.t('PUSH TO CENTER', 82, 180, 3);
        }
        m.sh(82, 104, 34, 0.7);
        const T = m.at(82, 104),
          BK = Kt.ink('#1a1a1c', 0.46);
        Kt.turn(
          T,
          [
            [0.036, 0],
            [0.036, 0.006],
            [0.03, 0.011],
            [0.017, 0.014],
            [0.014, 0.05],
            [0.0125, 0.062],
          ],
          30,
          I.dm,
        );
        Kt.turn(
          T,
          [
            [0.021, 0.056],
            [0.021, 0.07],
            [0.017, 0.074],
            [0, 0.0745],
          ],
          28,
          BK,
        );
        const W = T.clone().multiply(at(0, 0, 0.066, 0.09));
        Kt.put(
          new THREE.TorusGeometry(0.056, 0.0086, 12, 40, Math.PI * 1.36),
          BK,
          W.clone().multiply(at(0, 0, 0, 0, 0, -Math.PI * 0.18)),
        );
        for (const a of [-0.18, 0.5, 1.18])
          box(
            0.05,
            0.013,
            0.0085,
            0.004,
            BK,
            W.clone().multiply(at(Math.cos(a * Math.PI) * 0.03, Math.sin(a * Math.PI) * 0.03, 0, 0, 0, a * Math.PI)),
          );
        Kt.turn(
          W.clone().multiply(at(Math.cos(0.62 * Math.PI) * 0.056, Math.sin(0.62 * Math.PI) * 0.056, 0)),
          [
            [0.0088, 0.004],
            [0.0102, 0.016],
            [0.0128, 0.034],
            [0.012, 0.044],
            [0.007, 0.0485],
            [0, 0.049],
          ],
          20,
          BK,
        );
        Kt.quad(T, -0.0012, 0.006, 0.0012, 0.017, 0.0747, Kt.ink('#f0ead9', 0.5));
      }
      /* ribbed rubber mats */
      mat ||= (() => {
        const p = new Pic(400, 520, 0.9);
        Kt.clip(p, (g) => {
          p.flood('#1d1e20', 1, 1);
          for (let y = 0; y < 520; y += 7) {
            g.fillStyle = 'rgba(0,0,0,.42)';
            g.fillRect(0, y, 400, 2.6);
            g.fillStyle = 'rgba(255,255,255,.055)';
            g.fillRect(0, y + 2.6, 400, 1.4);
          }
          const r = Kt.rnd;
          for (let i = 0; i < 240; i++) {
            g.fillStyle = `rgba(214,206,190,${r() * 0.12})`;
            g.fillRect(r() * 400, r() * 520, 1 + r() * 3, 0.8 + r());
          }
          g.strokeStyle = 'rgba(214,206,190,.09)';
          g.lineWidth = 5;
          g.beginPath();
          g.arc(300, 210, 40, 0.4, 5.6);
          g.stroke();
        });
        return p;
      })();
      const RB = Kt.ink('#1b1c1e', 0.9);
      for (const [z0, z1, x0, x1] of [
        [-0.545, 0.045, 1.02, 1.42],
        [0.365, 0.97, 1.02, 1.45],
      ]) {
        const c = (x0 + x1) / 2,
          w = x1 - x0,
          h = z1 - z0;
        Kt.plate(
          F(c, (z0 + z1) / 2, -0.5755),
          -w / 2,
          -h / 2,
          w / 2,
          h / 2,
          0,
          0.0085,
          { ...RB, c: [1, 1, 1] },
          mat.uv(0, 0, 400, Math.min(520, h * 1000)),
          0.002,
          0.05,
          RB,
        );
      }
      /* oxygen mask: a grey box, two sprung doors with red ears that one squeezes */
      {
        box(0.215, 0.15, 0.285, 0.014, Kt.ink('#7f786c', 0.52, 0, 0.3), at(X + s * 1.3, -0.5, 0.2), 4);
        const M = F(1.3, 0.2, -0.4252);
        ox ||= (() => {
          const p = new Pic(96, 250, 2.4);
          Kt.clip(p, (g) => {
            p.flood('#9a9285', 1, 1);
            const C = '#221e19';
            word(g, 'OXYGEN', 48, 60, 8, { c: C, w: 17 });
            word(g, 'MASK', 48, 73, 8, { c: C, w: 17 });
            word(g, 'SQUEEZE RED EARS', 48, 92, 4, { c: C });
            word(g, 'AND PULL', 48, 99, 4, { c: C });
            word(g, 'N 100% PUSH', 48, 150, 4.4, { c: C });
            word(g, 'EMERGENCY', 48, 178, 4.4, { c: '#8c1c14' });
            word(g, 'PRESS TO TEST AND RESET', 48, 214, 3.2, { c: C });
            g.strokeStyle = 'rgba(0,0,0,.4)';
            g.lineWidth = 0.6;
            g.strokeRect(3, 3, 90, 244);
          });
          return p;
        })();
        const k = Kt.ink('#9a9285', 0.5, 0, 0.3);
        for (const q of [-1, 1]) {
          Kt.plate(
            M.clone().multiply(at(q * 0.0493, 0, 0)),
            -0.0478,
            -0.126,
            0.0478,
            0.126,
            0,
            0.006,
            { ...k, c: [1, 1, 1] },
            ox.uv(),
            0.0022,
            0.05,
            k,
          );
          box(0.021, 0.05, 0.02, 0.006, I.red, M.clone().multiply(at(q * 0.0135, 0.098, 0.012)), 4);
          for (let i = -2; i < 3; i++)
            box(0.022, 0.0018, 0.004, 0.0008, I.red, M.clone().multiply(at(q * 0.0135, 0.098 + i * 0.008, 0.0225)), 1);
        }
        /* flow indicator and test slide */
        Kt.turn(
          M.clone().multiply(at(-0.066, -0.09, 0.006)),
          [
            [0.0115, 0],
            [0.0115, 0.002],
            [0.0095, 0.003],
            [0.009, 0.0006],
            [0, 0.0006],
          ],
          26,
          I.dm,
        );
        for (const a of [0, Math.PI / 2])
          Kt.quad(
            M.clone().multiply(at(-0.066, -0.09, 0.0069, 0, 0, a + 0.78)),
            -0.0065,
            -0.0016,
            0.0065,
            0.0016,
            0,
            Kt.ink('#e9c928', 0.5),
          );
      }
      /* plugs, call switches */
      {
        const m = new Mo(F(1.103, 0.205), -78, -140, 156, 280, { d: 3, s: 1.9, like: jk });
        if (!jk) {
          jk = m;
          m.dz([
            [8, 8],
            [148, 8],
            [8, 272],
            [148, 272],
          ]);
          m.t('HEADPHONE', 42, 26, 4).t('BOOM MIC', 112, 26, 4).t('HAND MIC', 42, 92, 4).t('OXY MIC', 112, 92, 4);
          m.line(
            [
              [12, 122],
              [144, 122],
            ],
            0.6,
          );
          m.t('LAMP', 38, 136, 4).t('SEAT HEAT', 112, 136, 4).t('OFF', 112, 178, 3.4);
          m.t('FLASHLIGHT', 78, 206, 4);
        }
        for (const [x, y] of [
          [42, 48],
          [112, 48],
          [42, 110],
          [112, 110],
        ]) {
          m.sh(x, y, 11, 0.6);
          Kt.turn(
            m.at(x, y),
            [
              [0.0105, 0],
              [0.0105, 0.0024],
              [0.0088, 0.0036],
              [0.0046, 0.0036],
              [0.0042, 0.0006],
              [0, 0.0006],
            ],
            22,
            I.st,
          );
        }
        m.rd(38, 158, 20, { h: 12, n: 18, a: -40, skirt: 1 });
        m.tog(112, 158, 'd', { r: 8, l: 16 });
        /* torch in its clip */
        for (const x of [40, 116]) box(0.008, 0.03, 0.016, 0.002, I.st, m.at(x, 236, 7));
        Kt.put(
          new THREE.CylinderGeometry(0.0125, 0.0125, 0.112, 20).rotateZ(Math.PI / 2),
          Kt.ink('#c9a21d', 0.45),
          m.at(78, 236, 14),
        );
        Kt.put(new THREE.CylinderGeometry(0.0175, 0.0125, 0.028, 20).rotateZ(Math.PI / 2), I.bk, m.at(14, 236, 14));
      }
      /* cup holder in the front mat */
      Kt.turn(
        F(1.12, -0.28, -0.567),
        [
          [0.045, 0],
          [0.045, 0.005],
          [0.041, 0.007],
          [0.0385, 0.005],
          [0.037, 0.0012],
          [0, 0.0012],
        ],
        34,
        I.bk,
      );
      /* the wall below the windows: riveted plates */
      for (const [p, q, z0] of [
        [[1.12, -0.2, -1.13], [1.48, -0.19, -0.3], 0.4],
        [[1.48, -0.19, -0.3], [1.58, -0.18, 0.62], 0.02],
      ]) {
        const a = V3(X + s * p[0], p[1], p[2]),
          c = V3(X + s * q[0], q[1], q[2]),
          n = V3(-s, 0, 0),
          dn = V3(X + s * p[0] * 1.03, p[1] - 1.22, p[2])
            .sub(a)
            .normalize(),
          x = c.clone().sub(a),
          l = x.length();
        x.normalize();
        n.crossVectors(x, dn);
        if (n.x * -s < 0) n.negate();
        const up = dn.clone().negate(),
          rt = V3().crossVectors(up, n),
          t0 = z0,
          w = l * (1 - t0) - 0.03,
          m = a
            .clone()
            .addScaledVector(x, l * (t0 + (1 - t0) / 2))
            .addScaledVector(dn, 0.225);
        const M = new THREE.Matrix4().makeBasis(rt, up, n).setPosition(m.addScaledVector(n, 0.002));
        wall(M, w, 0.27);
        if (t0 > 0.2) pocket(M.clone().multiply(at(s * 0.108, -0.066, 0.005)));
      }
      /* doors and drawers of the console, towards the seat */
      for (const [z, w] of [
        [-0.6, 0.5],
        [-0.06, 0.52],
        [0.5, 0.56],
      ]) {
        const M = at(X + s * 1.004, -0.99, z, 0, (-s * Math.PI) / 2, 0);
        kick(M, w, 0.36, { d: 0.005 });
        box(0.075, 0.02, 0.012, 0.004, I.st, M.clone().multiply(at(0, 0.142, 0.009)));
      }
      /* under the main panel: the crank that brings the pedals nearer */
      for (const q of [-1, 1]) {
        if (q === -1) continue;
        const M = at(X + s * (0.53 - 0.205), -0.868, -0.868, -0.1);
        const m = new Mo(M, -62, -80, 124, 168, { d: 3, s: 2, like: cr });
        if (!cr) {
          cr = m;
          m.dz([
            [8, 8],
            [116, 8],
            [8, 160],
            [116, 160],
          ]);
          m.t('RUDDER PEDAL', 62, 26, 4).t('ADJUST', 62, 33, 4);
          m.t('FWD', 26, 48, 3.4).t('AFT', 98, 48, 3.4);
          m.ring(62, 88, 38, 0.7, -2.5, -0.64);
        }
        m.sh(62, 88, 30, 0.6);
        const T = m.at(62, 88);
        Kt.turn(
          T,
          [
            [0.031, 0],
            [0.031, 0.005],
            [0.028, 0.0075],
            [0.01, 0.0085],
            [0.009, 0.0125],
            [0, 0.0125],
          ],
          34,
          I.dm,
        );
        box(0.011, 0.034, 0.006, 0.002, I.st, T.clone().multiply(at(0.008, 0.012, 0.0125, 0, 0, -0.6)));
        Kt.turn(
          T.clone().multiply(at(0.0165, 0.0245, 0.014)),
          [
            [0.0065, 0],
            [0.0085, 0.01],
            [0.0098, 0.022],
            [0.0085, 0.028],
            [0, 0.0295],
          ],
          20,
          I.iv,
        );
      }
    }
    /* the sides of the stand between the seats */
    for (const s of [-1, 1]) {
      kick(at(X + s * 0.2745, -1.12, -0.72, 0, (s * Math.PI) / 2, 0), 0.32, 0.36);
      kick(at(X + s * 0.2745, -1.11, -0.42, 0, (s * Math.PI) / 2, 0), 0.24, 0.36);
      kick(at(X + s * 0.266, -1.1, -0.09, 0, (s * Math.PI) / 2, 0), 0.4, 0.36);
    }
    kick(at(X, -1.11, 0.1365), 0.46, 0.36);
    /* the wall the pedals hang on */
    Kt.sheet(
      (u, v) => [X + mix(-0.94, 0.94, u), mix(-1.35, -0.78, v), -0.978 + 0.06 * v],
      30,
      8,
      Kt.ink('#2f2a24', 0.8, 0, 0.5),
    );
    for (let i = -4; i <= 4; i++)
      box(0.02, 0.56, 0.02, 0.003, Kt.ink('#3b342c', 0.7, 0, 0.5), at(X + i * 0.22, -1.07, -0.945));
  };
  /* the lining over the pilots: panels with their seams, a reading lamp, an air outlet */
  Pd.lining = () => {
    const K = Pit.wc,
      LN = Kt.ink('#a0968a', 0.8, 0, 0.7),
      SM = Kt.ink('#6f675c', 0.7);
    for (const s of [-1, 1]) {
      const W = (p) => V3(X + s * p[0], p[1], p[2]);
      [
        [K.c, K.f, [0.62, 0.66, -0.2], [0.5, 0.62, -0.72], 0.4, 0.27, 0],
        [K.f, K.h, [0.62, 0.68, 0.7], [0.62, 0.66, -0.2], 0.68, 0.42, 1],
      ].forEach(([a, b, c, d, w, h, k]) => {
        const A = W(a),
          B = W(b),
          C = W(c),
          D = W(d),
          m = A.clone().add(B).add(C).add(D).multiplyScalar(0.25),
          x = B.clone().add(C).sub(A).sub(D).normalize(),
          y0 = C.clone().add(D).sub(A).sub(B),
          n = V3().crossVectors(x, y0).normalize();
        if (n.dot(V3(X, -0.3, 0).sub(m)) < 0) n.negate();
        const y = V3().crossVectors(n, x);
        if (y.y < 0) {
          y.negate();
          x.negate();
        }
        const M = new THREE.Matrix4().makeBasis(x, y, n).setPosition(m.addScaledVector(n, 0.004));
        const sh = (ww, hh, r) => {
          const q = new THREE.Shape(),
            p = ww / 2,
            t = hh / 2;
          q.moveTo(-p + r, -t);
          q.lineTo(p - r, -t);
          q.absarc(p - r, -t + r, r, -Math.PI / 2, 0);
          q.lineTo(p, t - r);
          q.absarc(p - r, t - r, r, 0, Math.PI / 2);
          q.lineTo(-p + r, t);
          q.absarc(-p + r, t - r, r, Math.PI / 2, Math.PI);
          q.lineTo(-p, -t + r);
          q.absarc(-p + r, -t + r, r, Math.PI, Math.PI * 1.5);
          return q;
        };
        Kt.put(
          new THREE.ExtrudeGeometry(sh(w + 0.012, h + 0.012, 0.045), {
            depth: 0.001,
            bevelEnabled: !1,
            curveSegments: 6,
          }),
          SM,
          M,
        );
        Kt.put(
          Kt.soft(
            new THREE.ExtrudeGeometry(sh(w, h, 0.04), {
              depth: 0.004,
              bevelEnabled: !0,
              bevelSize: 0.003,
              bevelThickness: 0.003,
              bevelSegments: 2,
              curveSegments: 8,
            }),
          ),
          LN,
          M,
        );
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          Kt.turn(
            M.clone().multiply(at(u * (w / 2 - 0.028), v * (h / 2 - 0.028), 0.0068)),
            [
              [0.0048, 0],
              [0.0046, 0.0009],
              [0, 0.0013],
            ],
            12,
            Kt.ink('#7e7568', 0.45, 0.4),
          );
        /* the smoked sun visor, folded up under the lining, hangs on two clamps from its rail */
        if (k) {
          const RL = Kt.ink('#2f3134', 0.4, 0.6);
          box(0.36, 0.158, 0.0032, 0.0015, Kt.ink('#161c19', 0.14), M.clone().multiply(at(0, -0.207, 0.0235)), 2);
          for (const q of [-0.12, 0.12]) {
            const F = M.clone().multiply(at(q, -0.292, 0.018));
            box(0.026, 0.036, 0.015, 0.004, RL, F, 3);
            Kt.turn(
              F.clone().multiply(at(0, 0.006, 0.0075)),
              [
                [0.0085, 0],
                [0.0085, 0.006],
                [0.007, 0.0085],
                [0, 0.009],
              ],
              16,
              I.bk,
            );
          }
        }
        /* lamp and outlet */
        const L = M.clone().multiply(at(k ? -0.17 : -0.04, k ? 0.02 : -0.02, 0.0065));
        Kt.turn(
          L,
          [
            [0.041, 0],
            [0.041, 0.004],
            [0.034, 0.012],
            [0.029, 0.02],
            [0.0265, 0.012],
          ],
          30,
          I.bk,
        );
        Kt.l = 29;
        Kt.turn(
          L,
          [
            [0.0268, 0.0125],
            [0.018, 0.0155],
            [0, 0.0165],
          ],
          24,
          Kt.ink('#e8dfc4', 0.2),
        );
        Kt.l = 0;
        const G = M.clone().multiply(at(k ? 0.03 : 0.08, k ? 0.02 : -0.02, 0.0065));
        Kt.turn(
          G,
          [
            [0.03, 0],
            [0.03, 0.003],
            [0.024, 0.007],
            [0.021, 0.004],
            [0.019, 0.012],
            [0.012, 0.016],
            [0.0105, 0.009],
            [0, 0.009],
          ],
          26,
          Kt.ink('#4a453d', 0.5, 0.2),
        );
      });
      /* seams from the lining down to the window posts */
      const v = (a, b) => {
        const A = W(a),
          B = W(b);
        Kt.put(
          new THREE.BoxGeometry(0.005, A.distanceTo(B), 0.004),
          SM,
          new THREE.Matrix4().compose(
            A.clone().add(B).multiplyScalar(0.5),
            new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()),
            V3(1, 1, 1),
          ),
        );
      };
      /* the rail the sun visor slides on */
      {
        const q = [
            [1.012, 0.4205, -0.7],
            [1.115, 0.4255, -0.46],
            [1.212, 0.43, -0.2],
            [1.262, 0.43, 0.2],
            [1.3, 0.43, 0.55],
          ].map((p) => [X + s * p[0], p[1], p[2]]),
          RL = Kt.ink('#2f3134', 0.4, 0.6);
        Kt.put(Dk.tube(q, 0.0048, 44, 8), RL);
        for (const i of [0, 1, 2, 4]) box(0.022, 0.017, 0.016, 0.004, RL, at(q[i][0], q[i][1] + 0.007, q[i][2]), 2);
      }
      const cut = (a, b) => a.map((q, i) => mix(q, b[i], 0.1));
      v(cut(K.c, [0.5, 0.62, -0.72]), [0.5, 0.62, -0.72]);
      v(cut(K.f, [0.62, 0.66, -0.2]), [0.62, 0.66, -0.2]);
    }
  };
  /* the handset on its rest behind the stand, with a curly cord */
  Pd.phone = (R) => {
    const pc = Kt.ink('#a3967d', 0.46),
      g = new THREE.Group();
    g.position.set(X, -0.806, 0.196);
    R.add(g);
    box(0.33, 0.05, 0.11, 0.012, Kt.ink('#5f554a', 0.62, 0, 0.5), at(X, -0.852, 0.19), 4);
    const b = Kt.b;
    Kt.b = Kt.bone(g);
    Kt.put(
      Dk.tube(
        [
          [-0.1, 0.004, 0],
          [-0.075, 0.02, 0],
          [-0.03, 0.026, 0],
          [0.03, 0.026, 0],
          [0.075, 0.02, 0],
          [0.1, 0.004, 0],
        ],
        0.0135,
        34,
        12,
      ),
      pc,
    );
    Kt.put(Dk.rb(0.15, 0.014, 0.036, 0.006, 4), pc, at(0, 0.036, 0));
    for (const x of [-0.098, 0.098]) {
      Kt.put(Dk.rb(0.056, 0.03, 0.054, 0.013, 6), pc, at(x, 0.002, 0));
      Kt.turn(
        at(x, -0.0125, 0, Math.PI / 2),
        [
          [0.0185, 0],
          [0.0175, 0.003],
          [0, 0.0036],
        ],
        24,
        I.bk,
      );
    }
    const p = new Pic(130, 26, 3.4);
    Kt.clip(p, (c) => {
      p.flood('#e6e0cc', 0.4, 0.4);
      ['FLT DECK  EP', 'CABIN  31', 'PURSER  5E', 'ALL CALL  46', 'PA  42', 'PILOT ALERT  55'].forEach((t, i) =>
        word(c, t, 6 + ((i / 2) | 0) * 42, 8 + (i % 2) * 10, 3, { a: 'l', c: '#2a2620' }),
      );
    });
    Kt.quad(at(0, 0.0432, 0, -Math.PI / 2), -0.065, -0.013, 0.065, 0.013, 0, { ...I.pap, c: [1, 1, 1] }, p.uv());
    Kt.b = b;
    Pit.off.push(g);
    const P = [];
    for (let i = 0; i <= 190; i++) {
      const t = i / 190,
        a = t * TAU * 19;
      P.push([
        X - 0.128 - Math.sin(t * Math.PI) * 0.05 + Math.cos(a) * 0.0075,
        -0.82 - Math.sin(t * Math.PI) * 0.13 - t * 0.03,
        0.2 + t * 0.04 + Math.sin(a) * 0.0075,
      ]);
    }
    Kt.put(Dk.tube(P, 0.0019, 420, 5), Kt.ink('#8f8470', 0.5));
  };
  void LT;
}
