/* The overhead panel of the 747-400, three columns of modules, laid out after the real one. y runs forward: the lights at the bottom are nearest the windscreen. */
{
  const X = 0.53,
    { at, I, Mo, Pic, word } = Kt,
    AM = '#ffb340',
    W = '#ebe6d8',
    box = (w, h, d, r, k, M, n = 3) => Kt.put(Dk.rb(w, h, d, r, n), k, M);
  const F = (Pd.FO = at(X, 0.6, -0.205, Math.PI / 2 - 0.235));
  const dial = (m, x, y, d, L, h = 2.6, t = 2.2) => {
    for (const [a, s, e] of L) {
      const q = a * DEG,
        c = Math.sin(q),
        k = -Math.cos(q),
        r0 = d * 0.6,
        r1 = r0 + t,
        r2 = r1 + 1 + Math.abs(k) * h * 0.55 + (e || 0);
      m.line(
        [
          [x + c * r0, y + k * r0],
          [x + c * r1, y + k * r1],
        ],
        0.5,
      );
      if (s) m.t(s, x + c * r2, y + k * r2, h, { a: c > 0.3 ? 'l' : c < -0.3 ? 'r' : 'c' });
    }
  };
  /* faces of the square switches. A ring round ON: the switch is latched; dark amber words light up only when something is wrong */
  const C = {};
  const fc = {
    on: (lo) => (g, w, h) => {
      g.strokeStyle = W;
      g.lineWidth = 0.45;
      g.beginPath();
      g.arc(w / 2, h * 0.25, 2.5, 0, TAU);
      g.stroke();
      word(g, 'ON', w / 2, h * 0.25, 2.1, { w: 15 });
      g.fillStyle = 'rgba(255,255,255,.06)';
      g.fillRect(0, h * 0.49, w, 0.35);
      if (lo) word(g, lo, w / 2, h * 0.76, lo.length > 5 ? 2.1 : 2.7, { c: '#4a3414', k: 0.86 });
    },
    tx:
      (a, b, ca = W, cb = '#4a3414') =>
      (g, w, h) => {
        word(g, a, w / 2, h * 0.27, a.length > 5 ? 2.2 : 2.8, { c: ca, k: 0.86 });
        g.fillStyle = 'rgba(255,255,255,.06)';
        g.fillRect(0, h * 0.49, w, 0.35);
        if (b) word(g, b, w / 2, h * 0.74, b.length > 5 ? 2.2 : 2.8, { c: cb, k: 0.86 });
      },
    bar: (s) => (g, w, h) => {
      if (s) word(g, s, w / 2, h * 0.28, s.length > 5 ? 2.2 : 2.8, { k: 0.86 });
      g.fillStyle = '#d9d4c6';
      g.fillRect(w * 0.14, h * 0.62, w * 0.72, 0.9);
    },
  };
  const S = 17.6;
  /* a switch in a white frame; the same face is drawn once only */
  const sw = (m, x, y, key, f, o = {}) => {
    const w = o.w ?? S,
      h = o.h ?? S;
    if (o.fr !== 0) m.frame(x - w / 2 - 1.6, y - h / 2 - 1.6, w + 3.2, h + 3.2, 1.6, 0.55);
    C[key] = m.sq(x, y, w, h, f, { like: C[key], rim: 1.2, s: 4, sh: 2 });
    if (o.g) m.guard(x, y, w + 2.6, h + 2.6, o.g === 2 ? { ink: I.red, hinge: I.red } : {});
    if (o.lamp)
      m.lit(
        x,
        y + h * 0.23,
        w * 0.66,
        3.8,
        o.lamp,
        (g, a, b) => word(g, o.lt || 'OFF', a / 2, b / 2, 2.7, { c: AM, k: 0.86 }),
        { z: 4.9, s: 5, key: 'l' + (o.lt || 'OFF') },
      );
  };
  const small = (m, x, y, w, h, key, f, lamp, lt) => {
    C[key] = m.sq(x, y, w, h, f, { like: C[key], rim: 0.9, s: 4, sh: 2, d: 2 });
    if (lamp)
      m.lit(x, y, w * 0.74, 3.6, lamp, (g, a, b) => word(g, lt, a / 2, b / 2, 2.4, { c: AM, k: 0.84 }), {
        z: 3.5,
        s: 5,
        key: 's' + lt,
      });
  };
  const dzs = (m) =>
    m.dz([
      [6, 7],
      [m.w - 6, 7],
      [6, m.h - 7],
      [m.w - 6, m.h - 7],
    ]);
  const num = (m, x, y, n) => m.ring(x, y, 2.7, 0.5).t(n, x, y, 2.9);
  Pd.over = (R) => {
    const BR = Kt.ink('#6b5f53', 0.62, 0, 0.5),
      LN = 600;
    /* the box it is built into, with rounded edges and cooling slots */
    const c0 = F.clone().multiply(at(0, -LN / 2000, -0.052));
    box(0.83, LN / 1000 + 0.044, 0.1, 0.016, BR, c0, 4);
    Kt.quad(F, -0.392, -LN / 1000 - 0.004, 0.392, 0.004, -0.0012, I.gap, null, 0.04);
    for (const s of [-1, 1])
      Kt.plate(
        F,
        s < 0 ? -0.414 : 0.391,
        -LN / 1000 - 0.02,
        s < 0 ? -0.391 : 0.414,
        0.02,
        -0.002,
        0.008,
        BR,
        null,
        0.002,
      );
    Kt.plate(F, -0.414, -LN / 1000 - 0.02, 0.414, -LN / 1000 - 0.004, -0.002, 0.007, BR, null, 0.002);
    Kt.plate(F, -0.414, 0.004, 0.414, 0.02, -0.002, 0.008, BR, null, 0.002);
    const o = { s: 2.35, d: 3, cell: 0.06 },
      xl = -388,
      xc = -147,
      xr = 151,
      wl = 237,
      wc = 294,
      wr = 237;
    let y = 0,
      m;
    const next = (x, w, h, q = o) => {
      const r = new Mo(F, x, y, w, h, q);
      dzs(r);
      y += h + 3;
      return r;
    };
    /* ================= left column ================= */
    m = next(xl, wl, 66);
    m.frame(150, 8, 70, 50, 1, 0.3, 'rgba(0,0,0,.6)');
    m.t('ELT', 185, 16, 2.8).t('ON  ARMED  RESET', 185, 22, 2.6);
    m.shr(172, 27, 26, 17, 0.5, 2).frame(171, 26, 28, 19, 1.5);
    box(0.022, 0.013, 0.013, 0.002, I.bk, m.at(185, 35.5, 5, 0, 0.18));
    m = next(xl, wl, 60);
    m = next(xl, wl, 56);
    m.t('ELEC ENG CONTROL', 132, 9, 3);
    [72, 106, 148, 182].forEach((x, i) => {
      num(m, x + 2, 16, String(i + 1));
      sw(m, x + 2, 34, 'eec', fc.tx('NORM', 'ALTN'), { w: 23, h: 23, g: 1 });
    });
    m = next(xl, wl, 46);
    m.t('IRS', 80, 6, 2.8).t('IRS', 156, 6, 2.8);
    [
      [42, 'L'],
      [118, 'C'],
      [194, 'R'],
    ].forEach(([x, t]) => {
      m.t(t, x, 6, 2.8);
      dial(
        m,
        x,
        30,
        21,
        [
          [-75, 'OFF'],
          [-38, 'ALIGN'],
          [0, 'NAV'],
          [42, 'ATT'],
        ],
        2.5,
      );
      m.sel(x, 30, 0, 21);
    });
    /* electrics */
    m = next(xl, wl, 200);
    m.t('STANDBY POWER', 42, 8, 2.7);
    dial(
      m,
      42,
      30,
      22,
      [
        [-48, 'OFF'],
        [0, 'AUTO'],
        [48, 'BAT'],
      ],
      2.6,
    );
    m.sel(42, 30, 0, 22);
    m.t('L-UTILITY-R', 118, 7, 2.6);
    sw(m, 108, 21, 'ut', fc.on('OFF'));
    sw(m, 129, 21, 'ut', fc.on('OFF'));
    m.t('APU', 196, 7, 2.7);
    dial(
      m,
      196,
      32,
      24,
      [
        [-50, 'OFF'],
        [0, 'ON'],
        [48, 'START'],
      ],
      2.6,
    );
    m.sel(196, 32, -50, 24);
    m.line(
      [
        [158, 4],
        [158, 52],
        [232, 52],
      ],
      0.6,
    );
    m.t('BATTERY', 118, 40, 2.7);
    sw(m, 118, 56, 'bat', fc.on('OFF'), { w: 22, h: 22, g: 1 });
    [
      [36, 'EXT PWR 1', 'ON'],
      [78, 'APU GEN 1', 'ON'],
      [158, 'APU GEN 2', 'ON'],
      [200, 'EXT PWR 2', 'ON'],
    ].forEach(([x, t]) => {
      m.t(t, x, 54.4, 2.5);
      sw(m, x, 67.6, 'gen', fc.tx('AVAIL', 'ON', '#44423c', '#44423c'));
      m.line(
        [
          [x, 78],
          [x, 86],
        ],
        0.5,
      );
    });
    m.line(
      [
        [36, 86],
        [200, 86],
      ],
      0.6,
    );
    [44, 90, 146, 192].forEach((x, i) => {
      m.line(
        [
          [x, 86],
          [x, 91],
        ],
        0.5,
      );
      sw(m, x, 101.5, 'tie', fc.tx('AUTO', 'ISLN'));
      m.line(
        [
          [x, 112],
          [x, 127],
        ],
        0.5,
      );
      m.frame(x + (i < 2 ? -20 : 6), 116, 14, 5, 2.4, 0.45).t('BUS ' + (i + 1), x + (i < 2 ? -13 : 13), 118.5, 2.2);
      m.line(
        [
          [x + (i < 2 ? -6 : 0), 118.5],
          [x + (i < 2 ? 0 : 6), 118.5],
        ],
        0.5,
      );
      sw(m, x, 137.5, 'gc', fc.on('OFF'), { lamp: 24 + i });
      m.line(
        [
          [x, 148],
          [x, 157],
        ],
        0.5,
      );
      num(m, x, 159, String(i + 1));
      sw(m, x, 175.5, 'dd', fc.tx('', 'DRIVE'), { w: 21, h: 22, g: 1, lamp: 24 + i, lt: 'DRIVE' });
    });
    m.t('BUS', 118, 98, 2.6)
      .t('TIE', 118, 102, 2.6)
      .t('GEN', 118, 136, 2.6)
      .t('CONT', 118, 140, 2.6)
      .t('DRIVE', 118, 172, 2.6)
      .t('DISC', 118, 176, 2.6);
    /* hydraulics */
    m = next(xl, wl, 104);
    m.t('HYD', 118, 9, 2.7).t('PUMPS', 118, 21.6, 2.6);
    m.line(
      [
        [24, 21.6],
        [106, 21.6],
      ],
      0.5,
    ).line(
      [
        [130, 21.6],
        [212, 21.6],
      ],
      0.5,
    );
    m.t('DEMAND', 118, 62, 2.5).t('ENGINE', 118, 90, 2.5).t('AUX', 176, 57, 2.5).t('AUX', 28, 57, 2.5);
    [44, 90, 146, 192].forEach((x, i) => {
      small(m, x, 13.5, 21, 9, 'hf', fc.tx('', ''), 24 + i, 'SYS FAULT');
      small(m, x, 29.5, 21, 9, 'hf', fc.tx('', ''));
      dial(
        m,
        x,
        57,
        23,
        [
          [-48, 'OFF'],
          [0, 'AUTO'],
          [48, 'ON'],
        ],
        2.5,
      );
      m.sel(x, 57, 0, 23);
      sw(m, x, 86, 'he', fc.on('PRESS'), { lamp: 24 + i, lt: 'PRESS' });
    });
    m = next(xl, wl, 600 - y, { ...o });
    const Lh = m.h;
    m.t('STORM', 34, 8, 2.6).t('OFF', 34, 12.6, 2.5).tog(34, 25, 'u', { r: 6.6, l: 14 }).t('ON', 34, 37.4, 2.5);
    m.t('CKT BKR', 88, 8, 2.6).t('OVHD PANEL', 88, 12.6, 2.5).sel(88, 28, 0, 20);
    m.t('GLARESHIELD', 144, 8, 2.6).t('PANEL/FLOOD', 144, 12.6, 2.5).rd(144, 28, 21, { h: 9, n: 10, two: 0.9, a: 160 });
    m.t('DOME', 200, 10, 2.6).rd(200, 28, 17, { h: 12, n: 12, a: -30 });
    void Lh;
    /* ================= middle column ================= */
    y = 0;
    m = next(xc, wc, 106);
    m.t('FIRE/OVHT', 34, 49, 2.7).t('TEST', 34, 53.6, 2.7).ring(34, 66, 7, 0.6).pb(34, 66, 9);
    m.line(
      [
        [60, 38],
        [60, 98],
      ],
      0.6,
    )
      .line(
        [
          [120, 38],
          [120, 98],
        ],
        0.6,
      )
      .line(
        [
          [186, 38],
          [186, 98],
        ],
        0.6,
      )
      .line(
        [
          [240, 38],
          [240, 98],
        ],
        0.6,
      );
    m.t('EMER LIGHTS', 91, 46, 2.7)
      .t('OFF', 79, 58, 2.6, { a: 'r' })
      .t('ARMED', 79, 66, 2.6, { a: 'r' })
      .t('ON', 79, 74, 2.6, { a: 'r' });
    m.shr(88, 52, 17, 30, 0.5, 2).frame(87, 51, 19, 32, 1.6);
    box(0.0135, 0.0255, 0.013, 0.002, I.bk, m.at(96.5, 67, 4.5, -0.12));
    m.t('CAPT AUDIO SYSTEM', 153, 8, 2.7)
      .t('NORM', 153, 13.4, 2.6)
      .tog(153, 24, 'u', { r: 7, fat: 1.2 })
      .t('VHF-L DIRECT', 153, 36, 2.6);
    m.t('OBS AUDIO SYSTEM', 153, 47, 2.7)
      .t('NORM', 153, 53, 2.6)
      .tog(153, 65, 'm', { r: 7, fat: 1.2 })
      .t('CAPT', 143, 65, 2.6, { a: 'r' })
      .t('F/O', 163, 65, 2.6, { a: 'l' });
    m.t('INTERPHONE', 213, 45, 2.7).t('SERV', 201, 54, 2.5).t('CARGO/CABIN', 224, 54, 2.2, { k: 0.86 });
    m.tog(201, 66, 'u', { r: 7, l: 12 })
      .tog(225, 66, 'u', { r: 7, l: 12 })
      .t('OFF', 213, 60, 2.4)
      .t('ON', 213, 74, 2.4);
    m.t('FUEL XFER', 266, 45, 2.7).t('MAIN 1&4', 266, 50, 2.7);
    sw(m, 266, 66, 'fx', fc.bar(''), { w: 22, h: 22, g: 1 });
    /* fire handles in their recess */
    m = next(xc, wc, 116, { ...o, css: '#54493e' });
    m.dr((g) => {
      const q = g.createLinearGradient(0, 6, 0, 108);
      q.addColorStop(0, 'rgba(0,0,0,.62)');
      q.addColorStop(0.35, 'rgba(0,0,0,.2)');
      q.addColorStop(1, 'rgba(0,0,0,.05)');
      g.fillStyle = q;
      g.beginPath();
      g.roundRect(14, 6, 266, 86, 4);
      g.fill();
    });
    for (let i = 0; i < 9; i++) for (const b of [30, 54]) m.screw(30 + i * 29, b, 4.4);
    const hd = [];
    [50, 114, 180, 244].forEach((x, i) => {
      const p = new Pic(23, 54, 5);
      Kt.clip(p, (g) => {
        p.flood('#1d2326', 0.5, 0.3);
        word(g, 'DISCH', 11.5, 7, 2.7);
        g.strokeStyle = W;
        g.lineWidth = 0.55;
        g.beginPath();
        g.arc(11.5, 24, 12, -2.2, -0.94);
        g.stroke();
        word(g, 'A', 3.4, 16.4, 2.4);
        word(g, 'B', 19.6, 16.4, 2.4);
        word(g, String(i + 1), 11.5, 35, 12, { c: '#4d120c', w: 17 });
        g.strokeStyle = 'rgba(255,255,255,.12)';
        g.strokeRect(1, 1, 21, 52);
      });
      m.sh(x, 46, 22, 0.6);
      const M = m.at(x, 50);
      box(0.0085, 0.02, 0.022, 0.003, I.st, m.at(x, 27, 8));
      box(0.023, 0.054, 0.016, 0.005, I.bk, M.clone().multiply(at(0, 0, 0.017)), 4);
      Kt.quad(M, -0.0104, -0.0255, 0.0104, 0.0255, 0.02515, { ...I.dial, r: 0.4 }, p.uv(0.9, 0.9, 21.2, 52.2));
      m.lit(x, 58, 13, 15, 16 + i, (g, w, h) => word(g, String(i + 1), w / 2, h / 2, 12, { c: '#ff2c18', w: 19 }), {
        z: 25.4,
        css: '#1d2326',
      });
      hd.push(M);
      small(m, x - 11.5, 101, 21, 9, 'bd', fc.tx('', ''));
      small(m, x + 11.5, 101, 21, 9, 'bd', fc.tx('', ''));
    });
    m.t('BTL A DISCH', 82, 111, 2.1).t('BTL B DISCH', 212, 111, 2.1);
    m = next(xc, wc, 66, { ...o });
    m.dr((g) => {
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.beginPath();
      g.roundRect(8, 6, 92, 54, 3);
      g.fill();
    });
    {
      const p = new Pic(56, 22, 5);
      Kt.clip(p, (g) => {
        p.flood('#1d2326', 0.5, 0.3);
        word(g, 'APU', 31, 11, 9, { c: '#4d120c', w: 17 });
        word(g, 'DISCH', 9, 8, 2.4);
        g.strokeStyle = W;
        g.lineWidth = 0.5;
        g.beginPath();
        g.arc(20, 11, 9, 2.4, 3.9);
        g.stroke();
      });
      m.sh(54, 34, 26, 0.6);
      box(0.012, 0.012, 0.02, 0.003, I.st, m.at(40, 34, 7));
      box(0.012, 0.012, 0.02, 0.003, I.st, m.at(68, 34, 7));
      box(0.056, 0.022, 0.015, 0.005, I.bk, m.at(54, 34, 16), 4);
      Kt.quad(
        m.at(54, 34),
        -0.0268,
        -0.0098,
        0.0268,
        0.0098,
        0.02365,
        { ...I.dial, r: 0.4 },
        p.uv(1.2, 1.2, 53.6, 19.6),
      );
    }
    small(m, 120, 14, 22, 11, 'bd2', fc.tx('', ''));
    m.t('BTL DISCH', 120, 24, 2.1);
    m.rd(132, 44, 25, { h: 13, n: 18, ink: I.bk, mark: 0 });
    m.line(
      [
        [158, 4],
        [158, 62],
      ],
      0.6,
    );
    m.t('MAIN', 200, 7, 2.6).t('CARGO FIRE', 262, 8, 2.7).t('DEPRESS/DISCH', 262, 13, 2.5);
    m.t('A', 184, 12, 2.4)
      .t('R', 184, 15.6, 2.4)
      .t('M', 184, 19.2, 2.4)
      .t('A', 216, 12, 2.4)
      .t('R', 216, 15.6, 2.4)
      .t('M', 216, 19.2, 2.4);
    sw(m, 200, 20, 'ca', fc.bar('ARM'));
    m.t('FWD', 180, 34, 2.5).t('AFT', 220, 34, 2.5);
    sw(m, 180, 47, 'ca', fc.bar('ARM'));
    sw(m, 220, 47, 'ca', fc.bar('ARM'));
    sw(m, 262, 32, 'cd', fc.bar('DISCH'), { w: 25, h: 25, g: 1 });
    /* starting, ignition, jettison */
    m = next(xc, wc, 76);
    m.t('START', 88, 7, 2.8);
    [28, 68, 108, 148].forEach((x, i) => {
      num(m, x, 8, String(i + 1));
      m.sh(x, 23, 9, 0.6);
      const M = m.at(x, 22);
      Kt.turn(
        M,
        [
          [0.0082, 0],
          [0.0082, 0.002],
          [0.0055, 0.003],
          [0.005, 0.012],
        ],
        20,
        I.st,
      );
      Kt.turn(
        M,
        [
          [0.0062, 0.01],
          [0.0082, 0.012, 1],
          [0.0082, 0.026, 1],
          [0.0066, 0.028],
          [0, 0.028],
        ],
        0,
        I.bk,
        { kn: [14, 0.08] },
      );
    });
    m.t('STBY', 32, 37, 2.5).t('IGNITION', 88, 37, 2.5).t('AUTO', 124, 37, 2.5);
    m.line(
      [
        [20, 37],
        [14, 37],
        [14, 41],
      ],
      0.45,
    )
      .line(
        [
          [44, 37],
          [72, 37],
        ],
        0.45,
      )
      .line(
        [
          [104, 37],
          [116, 37],
        ],
        0.45,
      )
      .line(
        [
          [133, 37],
          [148, 37],
          [148, 41],
        ],
        0.45,
      );
    dial(
      m,
      32,
      58,
      21,
      [
        [-45, '1'],
        [0, 'NORM'],
        [45, '2'],
      ],
      2.5,
    );
    m.sel(32, 58, 0, 21);
    m.t('CON', 74, 45, 2.5);
    sw(m, 74, 58, 'con', fc.bar('ON'));
    dial(
      m,
      114,
      58,
      21,
      [
        [-45, '1'],
        [0, 'BOTH'],
        [45, '2'],
      ],
      2.5,
    );
    m.sel(114, 58, -45, 21);
    m.t('AUTOSTART', 154, 45, 2.2);
    sw(m, 154, 58, 'as', fc.on('OFF'));
    m.line(
      [
        [174, 5],
        [174, 70],
      ],
      0.7,
    );
    m.t('FUEL', 204, 8, 2.6).t('TO REMAIN', 204, 12.6, 2.6).rd(204, 25, 15, { h: 13, n: 18, mark: 0 });
    dial(
      m,
      250,
      25,
      21,
      [
        [0, 'OFF'],
        [45, 'A'],
        [90, 'B'],
      ],
      2.7,
    );
    m.sel(250, 25, 0, 21);
    m.t('FUEL', 264, 45, 2.6).t('JETTISON', 264, 49.6, 2.6);
    m.ts(['DO NOT JETT', 'WITH FLAPS', 'IN TRANSIT', 'BETWEEN 1&5'], 265, 56, 1.8, { lh: 1.9 });
    m.t('L-NOZZLE-R', 212, 43, 2.5);
    for (const x of [200, 224]) sw(m, x, 58, 'nz', fc.bar('ON'), { w: 20, h: 21, g: 2 });
    /* fuel */
    m = next(xc, wc, 114);
    {
      const A = [28, 74, 104, 190, 220, 266];
      m.t('FUEL', 48, 6, 2.5).t('X FEED', 48, 10.6, 2.5).t('FUEL', 246, 6, 2.5).t('X FEED', 246, 10.6, 2.5);
      m.line(
        [
          [34, 9],
          [16, 9],
          [16, 60],
        ],
        0.7,
      ).line(
        [
          [260, 9],
          [278, 9],
          [278, 60],
        ],
        0.7,
      );
      num(m, 16, 9, '1');
      num(m, 278, 9, '4');
      sw(m, 48, 23, 'xf', fc.bar('VALVE'));
      sw(m, 246, 23, 'xf', fc.bar('VALVE'));
      sw(m, 92, 24, 'xg', fc.bar('VALVE'), { w: 22, h: 22, g: 1 });
      sw(m, 202, 24, 'xg', fc.bar('VALVE'), { w: 22, h: 22, g: 1 });
      num(m, 115, 10, '2');
      num(m, 179, 10, '3');
      m.line(
        [
          [62, 23],
          [70, 23],
          [70, 9],
          [112, 9],
        ],
        0.7,
      ).line(
        [
          [182, 9],
          [224, 9],
          [224, 23],
          [232, 23],
        ],
        0.7,
      );
      m.line(
        [
          [118, 12],
          [118, 48],
          [104, 48],
          [104, 56],
        ],
        0.7,
      ).line(
        [
          [176, 12],
          [176, 48],
          [190, 48],
          [190, 56],
        ],
        0.7,
      );
      m.t('L  CTR  R', 147, 14, 2.6);
      m.line(
        [
          [132, 9],
          [132, 4],
          [162, 4],
          [162, 9],
        ],
        0.6,
      );
      sw(m, 136, 28, 'ct', fc.on('PRESS'));
      sw(m, 158, 28, 'ct', fc.on('PRESS'));
      for (const [x, s] of [
        [76, 1],
        [218, 1],
      ]) {
        /* the scavenge symbol: a little heap of dots */
        void s;
        for (let r = 0; r < 5; r++)
          for (let i = 0; i <= r; i++) m.fill(x + (i - r / 2) * 3 - 0.8, 38 + r * 2.4, 1.6, 1.5, W, 0.8);
      }
      const T = ['MAIN 1', 'OVRD 2', 'MAIN 2', 'MAIN 3', 'OVRD 3', 'MAIN 4'];
      A.forEach((x, i) => {
        m.t(T[i], x, 55, 2.5);
        m.frame(x - 10.4, 59, 20.8, 47, 1.6);
        sw(m, x, 70.8, 'fp', fc.on('PRESS'), { fr: 0 });
        sw(m, x, 94.2, 'fp', fc.on('PRESS'), { fr: 0 });
      });
      for (const x of [51, 243])
        ('FWD'.split('').forEach((c, i) => m.t(c, x, 66 + i * 4, 2.5)),
          'AFT'.split('').forEach((c, i) => m.t(c, x, 90 + i * 4, 2.5)));
      m.ts(['FUEL', 'PUMPS'], 147, 78, 2.8);
    }
    /* ice, wipers, window heat */
    m = next(xc, wc, 66);
    m.t('NACELLE ANTI-ICE', 74, 6, 2.6);
    [18, 54, 82, 120].forEach((x, i) => {
      num(m, x + (i === 0 ? 0 : i === 3 ? 0 : 0), i % 3 ? 11.5 : 14, String(i + 1));
      C.na = m.sq(x, i % 3 ? 22 : 28, 22, 18, fc.tx('AUTO', 'VALVE'), { like: C.na, rim: 1.2, s: 4, sh: 2 });
    });
    C.na = m.sq(68, 48, 24, 18, null, { like: C.na, rim: 1.2 });
    m.t('WING', 38, 53, 2.6).t('ANTI-ICE', 100, 53, 2.6);
    m.line(
      [
        [136, 4],
        [136, 62],
      ],
      0.7,
    );
    for (const x of [160, 268]) {
      dial(
        m,
        x,
        36,
        22,
        [
          [0, 'OFF'],
          [45, 'LO'],
          [90, 'HI'],
        ],
        2.6,
      );
      m.sel(x, 36, 0, 22);
      m.sh(x - 3, 11, 5, 0.5);
      Kt.turn(
        m.at(x - 3, 10),
        [
          [0.0058, 0],
          [0.0058, 0.001],
          [0.0046, 0.0026],
          [0, 0.0032],
        ],
        18,
        Kt.ink('#20262a', 0.25),
      );
      m.t('WIPER', x, 57, 2.6);
    }
    m.t('WINDOW HEAT', 214, 6, 2.6);
    sw(m, 204, 21, 'wh', fc.on('INOP'));
    sw(m, 224, 21, 'wh', fc.on('INOP'));
    m.t('WASHER', 214, 37, 2.5)
      .line(
        [
          [202, 37],
          [198, 37],
          [198, 40],
        ],
        0.45,
      )
      .line(
        [
          [226, 37],
          [230, 37],
          [230, 40],
        ],
        0.45,
      );
    m.tog(204, 48, 'm', { r: 6.4, l: 12 })
      .tog(224, 48, 'm', { r: 6.4, l: 12 })
      .t('ON', 214, 54, 2.3)
      .t('L-WINDSHIELD-R', 214, 60.5, 2.4);
    /* lights */
    m = next(xc, wc, 600 - y);
    m.t('AISLE STAND', 36, 6, 2.5).t('PANEL/FLOOD', 36, 10.6, 2.4).rd(36, 28, 21, { h: 9, n: 10, two: 0.9, a: 170 });
    m.t('LANDING', 128, 5, 2.6)
      .t('OUTBD', 93, 10.6, 2.4)
      .t('INBD', 163, 10.6, 2.4)
      .t('OFF', 128, 20, 2.4)
      .t('ON', 128, 36, 2.4);
    [
      [80, 'L'],
      [106, 'R'],
      [150, 'L'],
      [176, 'R'],
    ].forEach(([x, t], i) => {
      m.t(t, x, 14, 2.4);
      m.tog(x, 26, 'd', { r: 6.8, l: 13, fat: 1.2 });
      Pd.llt ||= [];
      void i;
    });
    m.t('RWY', 200, 7, 2.4)
      .t('TURNOFF', 226, 7, 2.4)
      .t('L', 206, 12, 2.4)
      .t('R', 230, 12, 2.4)
      .tog(206, 26, 'u', { r: 6.8, l: 15 })
      .tog(230, 26, 'u', { r: 6.8, l: 15 })
      .t('OFF', 218, 14.6, 2.3)
      .t('ON', 218, 37, 2.4);
    m.t('TAXI', 262, 7, 2.5).t('OFF', 262, 12.6, 2.4).tog(262, 26, 'u', { r: 6.8, l: 14 }).t('ON', 262, 37.6, 2.4);
    /* ================= right column ================= */
    y = 0;
    m = next(xr, wr, 78);
    m = next(xr, wr, 82);
    {
      /* a timer like a kitchen clock: minutes of oxygen */
      const p = new Pic(58, 58, 5);
      Kt.clip(p, (g) => {
        const q = g.createLinearGradient(0, 0, 58, 58);
        q.addColorStop(0, '#e3e8ea');
        q.addColorStop(0.5, '#a9b1b6');
        q.addColorStop(1, '#cfd6d9');
        g.fillStyle = q;
        g.fillRect(-1, -1, 60, 60);
        g.translate(29, 29);
        for (let i = 0; i < 60; i++) {
          g.save();
          g.rotate((i / 60) * TAU);
          g.fillStyle = '#20262a';
          g.fillRect(-0.15, -28, 0.3, i % 5 ? 2.4 : 4.4);
          if (i % 5 === 0) word(g, String((60 - i) % 60), 0, -21, 3.4, { c: '#20262a', w: 13 });
          g.restore();
        }
        word(g, 'MINUTES', 0, -14.4, 2, { c: '#20262a' });
      });
      m.sh(44, 40, 30, 0.6);
      const M = m.at(44, 40);
      Kt.turn(
        M,
        [
          [0.0305, 0],
          [0.0305, 0.0025],
          [0.029, 0.0036],
        ],
        40,
        I.st,
      );
      Kt.disc(M, 0.029, 0.0036, { ...I.dial, r: 0.3, k: 0.5, e: 0 }, p.uv(), 40);
      Kt.turn(
        M,
        [
          [0.0155, 0.0036, 1],
          [0.0145, 0.014, 1],
          [0.0128, 0.0158],
          [0, 0.0158],
        ],
        0,
        I.ch,
        { kn: [40, 0.05] },
      );
      m.fill(8, 72, 48, 6, '#6e1f38', 0.6).t('SUPRNMRY OXY', 32, 75, 2.3);
    }
    m = next(xr, wr, 60);
    m.t('PASS OXYGEN', 48, 7, 2.6)
      .t('RESET', 38, 20, 2.5, { a: 'r' })
      .t('NORM', 38, 33, 2.5, { a: 'r' })
      .t('ON', 38, 47, 2.5, { a: 'r' });
    m.shr(46, 14, 18, 36, 0.5, 2).frame(45, 13, 20, 38, 1.6);
    box(0.014, 0.024, 0.014, 0.002, I.bk, m.at(55, 32, 5));
    m.line(
      [
        [82, 5],
        [82, 55],
      ],
      0.6,
    ).line(
      [
        [164, 5],
        [164, 55],
      ],
      0.6,
    );
    m.t('YAW DAMPER', 123, 8, 2.6).t('UPPER  LOWER', 123, 13.6, 2.6);
    sw(m, 113, 30, 'yd', fc.on('INOP'), { w: 19, h: 24 });
    sw(m, 134, 30, 'yd', fc.on('INOP'), { w: 19, h: 24 });
    m.t('VOICE RECORDER', 200, 9, 2.4).t('AUTO', 200, 16, 2.5).tog(200, 30, 'u', { r: 7, l: 12 }).t('ON', 200, 43, 2.5);
    /* cabin altitude */
    m = next(xr, wr, 78);
    m.t('MAX P .11 PSI', 44, 8, 2.1)
      .t('TAKEOFF & LDG', 44, 12.4, 2.1)
      .t('OUTFLOW', 122, 14, 2.6)
      .t('-VALVES-', 122, 19, 2.6)
      .t('CABIN ALTITUDE', 202, 8, 2.6)
      .t('CONTROL', 202, 13, 2.6);
    for (const [x, t, l] of [
      [92, 'MAN L', 'l'],
      [152, 'MAN R', 'r'],
    ]) {
      const p = (C.ofv ||= (() => {
        const q = new Pic(20, 20, 5);
        Kt.clip(q, (g) => {
          g.fillStyle = '#11181f';
          g.fillRect(-1, -1, 22, 22);
          g.fillStyle = '#cfe2ee';
          g.beginPath();
          g.moveTo(10, 10);
          g.lineTo(4.4, 5);
          g.lineTo(6.4, 3.4);
          g.fill();
          g.strokeStyle = '#cfe2ee';
          g.lineWidth = 0.4;
          for (let i = 0; i < 9; i++) {
            const a = 2.6 + i * 0.48;
            g.beginPath();
            g.moveTo(10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9);
            g.lineTo(10 + Math.cos(a) * 7.2, 10 + Math.sin(a) * 7.2);
            g.stroke();
          }
        });
        return q;
      })());
      m.sh(x, 21, 11, 0.5);
      Kt.turn(
        m.at(x, 21),
        [
          [0.0115, 0],
          [0.0115, 0.0022],
          [0.0098, 0.003],
          [0.0096, 0.0008],
        ],
        26,
        I.dm,
      );
      Kt.disc(m.at(x, 21), 0.0097, 0.001, I.dial, p.uv(), 26);
      m.t('OP', x - 12, 11, 2.2).t('CL', x - 12, 32, 2.2);
      m.t(t, x, 39, 2.4);
      sw(m, x, 53, 'of', fc.bar('ON'));
      void l;
    }
    m.t('OPEN', 122, 37, 2.4).tog(122, 49, 'm', { r: 6.6, l: 13 }).t('CLOSE', 122, 62, 2.4);
    m.t('LDG ALT', 48, 40, 2.6).rd(48, 54, 16, { h: 13, n: 20, mark: 0 }).t('PULL ON', 48, 68, 2.4);
    m.t('AUTO SELECT', 202, 28, 2.4);
    dial(
      m,
      202,
      53,
      21,
      [
        [0, 'NORM'],
        [45, 'A'],
        [90, 'B'],
      ],
      2.5,
    );
    m.sel(202, 53, 0, 21);
    /* temperatures */
    m = next(xr, wr, 126);
    m.t('FAN', 26, 8, 2.6).t('FLT', 62, 8, 2.5).t('DECK', 62, 12.6, 2.5).t('TEMP', 98, 8, 2.6);
    sw(m, 34, 26, 'fn', fc.bar(''));
    const tmp = (x, yy, q) => {
      m.ring(x, yy, 16.4, 0.6, 2.4, 2.4 + 4.62);
      dial(m, x, yy, 21, [[0, 'AUTO']], 2.4, 1.2);
      m.t('C', x - 15, yy + 14, 2.4).t('W', x + 15, yy + 14, 2.4);
      for (let i = 0; i < 6; i++)
        m.fill(x + Math.cos(2.4 + i * 0.92) * 14.4 - 0.5, yy + Math.sin(2.4 + i * 0.92) * 14.4 - 0.5, 1, 1, W, 0.5);
      m.sel(x, yy, q, 21);
    };
    tmp(80, 29, 0);
    tmp(148, 29, 12);
    tmp(196, 29, -8);
    m.t('FWD', 134, 7, 2.5).t('PASS TEMP', 172, 7, 2.5).t('AFT', 210, 7, 2.5);
    m.t('ZONE RST', 32, 49, 2.5);
    sw(m, 32, 63, 'zr', fc.tx('SYS', 'FAULT', '#4a3414'));
    m.t('TRIM AIR', 76, 49, 2.5);
    sw(m, 76, 63, 'ta', fc.on('OFF'));
    tmp(148, 72, 6);
    tmp(196, 72, 0);
    m.t('LOWER LOBE TEMP', 172, 51, 2.3);
    m.t('EQUIP COOLING', 34, 80, 2.4);
    dial(
      m,
      34,
      102,
      21,
      [
        [-52, 'STBY'],
        [0, 'NORM'],
        [52, 'OVRD'],
      ],
      2.4,
    );
    m.sel(34, 102, 0, 21);
    m.t('HI FLOW', 82, 93, 2.4).t('PACK RST', 116, 93, 2.4).t('AFT CARGO HT', 184, 93, 2.4);
    sw(m, 82, 107, 'fn', fc.bar(''));
    sw(m, 116, 107, 'zr', null);
    sw(m, 150, 107, 'fn', null);
    sw(m, 184, 107, 'ta', null);
    /* packs and bleed air */
    m = next(xr, wr, 118);
    m.t('PACKS', 82, 6, 2.6).t('PACKS', 160, 6, 2.6);
    [
      [40, '1'],
      [120, '2'],
      [200, '3'],
    ].forEach(([x, t], i) => {
      m.t(t, x, 6, 2.8);
      dial(
        m,
        x,
        31,
        22,
        [
          [-48, 'OFF'],
          [0, 'NORM'],
          [36, 'A'],
          [70, 'B'],
        ],
        2.5,
      );
      m.sel(x, 31, 0, 22);
      m.line(
        [
          [x, 45],
          [x, i === 1 ? 58 : 52],
        ],
        0.6,
      );
    });
    m.t('L ISLN', 80, 33, 2.5).t('R ISLN', 160, 33, 2.5);
    sw(m, 80, 46, 'il', fc.bar('VALVE'));
    sw(m, 160, 46, 'il', fc.bar('VALVE'));
    m.line(
      [
        [14, 52],
        [70, 52],
      ],
      0.7,
    )
      .line(
        [
          [90, 52],
          [150, 52],
        ],
        0.7,
      )
      .line(
        [
          [170, 52],
          [226, 52],
        ],
        0.7,
      );
    m.t('WING', 12, 60, 2.4).t('TAI', 12, 64.4, 2.4).t('WING', 226, 60, 2.4).t('TAI', 226, 64.4, 2.4);
    m.t('APU', 120, 61, 2.5);
    sw(m, 120, 74, 'ab', fc.on('VALVE'));
    m.t('ENGINE', 120, 92, 2.5).t('BLEED', 120, 97, 2.5);
    [34, 74, 166, 206].forEach((x, i) => {
      m.line(
        [
          [x, 52],
          [x, 60],
        ],
        0.6,
      );
      small(m, x, 66, 21, 9, 'bf', fc.tx('', ''), 24 + i, 'SYS FAULT');
      num(m, x, 76.6, String(i + 1));
      m.line(
        [
          [x, 71],
          [x, 73.6],
        ],
        0.5,
      ).line(
        [
          [x, 79.6],
          [x, 82],
        ],
        0.5,
      );
      sw(m, x, 94, 'be', fc.on('OFF'), { lamp: 24 + i });
    });
    m = next(xr, wr, 600 - y);
    [
      [28, 'BEACON', 'LWR', 'd', 'BOTH'],
      [66, 'NAV', 'OFF', 'd', 'ON'],
      [104, 'STROBE', 'OFF', 'd', 'ON'],
      [140, 'WING', 'OFF', 'u', 'ON'],
      [174, 'LOGO', 'OFF', 'd', 'ON'],
    ].forEach(([x, a, b, q, c], i) => {
      m.t(a, x, 7, 2.5)
        .t(b, x, 12, 2.4)
        .tog(x, 25, q, { r: 6.8, l: i % 2 ? 11 : 15, fat: i % 2 ? 1.6 : 1.1 })
        .t(c, x, 37.4, 2.4);
    });
    m.line(
      [
        [192, 4],
        [192, 38],
      ],
      0.6,
    );
    m.t('IND LTS', 212, 7, 2.5)
      .t('TEST', 212, 12, 2.4)
      .tog(212, 25, 'm', { r: 6.8 })
      .t('BRT', 223, 25, 2.3, { a: 'l' })
      .t('DIM', 212, 37.4, 2.4);
    Pd.breakers(R, BR);
  };
  /* behind it: rows of circuit breakers on the ceiling and on the back wall */
  Pd.breakers = (R, BR) => {
    const p = (Pd.cbp = new Pic(400, 260, 1.7)),
      m = Object.create(Mo.prototype);
    Object.assign(m, { p, w: 400, h: 260, ink: I.br });
    Kt.clip(p, () => p.flood('#6a5e52', 1, 1));
    const V = [5, 3, 10, 15, 7, 25, 50],
      NM = [
        'ADC',
        'FMC',
        'IRU',
        'VHF',
        'EIU',
        'FCC',
        'DFDR',
        'ILS',
        'RA',
        'WXR',
        'SAT',
        'APU',
        'GCU',
        'BCU',
        'TR',
        'BAT',
        'FQIS',
        'EEC',
        'IGN',
        'OXY',
      ];
    for (let r = 0; r < 9; r++) {
      const yy = 16 + r * 28;
      if (r % 3 === 0) {
        m.fill(4, yy - 13, 392, 82, 'rgba(0,0,0,.08)', 2);
        m.frame(4, yy - 13, 392, 82, 2, 0.4, 'rgba(0,0,0,.5)');
        m.dz([
          [8, yy - 8],
          [392, yy - 8],
          [8, yy + 64],
          [392, yy + 64],
        ]);
      }
      for (let i = 0; i < 20; i++) {
        if (hashI(i, r, 5) < 0.09) continue;
        const x = 19 + i * 19;
        m.t(NM[(hashI(i, r, 6) * NM.length) | 0], x, yy - 9, 2.5, { w: 14, k: 0.86 });
        m.sh(x, yy, 5, 0.7);
        m.dr((g) => {
          g.fillStyle = '#8f8b80';
          g.beginPath();
          g.arc(x, yy, 5.4, 0, TAU);
          g.fill();
          g.fillStyle = '#0d0d0e';
          g.beginPath();
          g.arc(x, yy, 4.6, 0, TAU);
          g.fill();
          g.fillStyle = '#232325';
          g.beginPath();
          g.arc(x, yy, 3.6, 0, TAU);
          g.fill();
        });
        m.t(String(V[(hashI(i, r, 7) * V.length) | 0]), x, yy, 2.8, { w: 15 });
      }
    }
    const G = F.clone().multiply(at(0, 0.022, 0));
    box(0.83, 0.33, 0.09, 0.014, BR, G.clone().multiply(at(0, 0.166, -0.048)), 3);
    Kt.plate(
      G,
      -0.4,
      0.01,
      -0.002,
      0.322,
      -0.003,
      0.004,
      { ...I.br, c: [1, 1, 1] },
      p.uv(0, 0, 400, 260),
      0.0008,
      0.06,
      I.br,
    );
    Kt.plate(
      G,
      0.002,
      0.01,
      0.4,
      0.322,
      -0.003,
      0.004,
      { ...I.br, c: [1, 1, 1] },
      p.uv(0, 0, 400, 260),
      0.0008,
      0.06,
      I.br,
    );
  };
}
