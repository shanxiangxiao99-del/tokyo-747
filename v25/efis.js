/* What the six screens of the 747-400 show: primary flight display, navigation display, engine display and the page below it.
   Letters are written with an even stroke, as the tubes of these screens did. All drawing is in units of 1/640 of the lit square. */
{
  const cv = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    W = '#f2f2f6',
    GN = '#25f04a',
    MG = '#ff62ff',
    CN = '#2fd9ff',
    AM = '#ffad1c',
    RD = '#ff2a1c',
    GY = '#55525f'; /* the violet grey behind the tapes */
  const K = (Pit.K = G.level ? 1.25 : 1),
    N = Math.round(640 * K);
  Pit.pfd = cv(N, N);
  Pit.nd = cv(N, N);
  Pit.eic = cv(N, N);
  Pit.low = cv(N, N);
  /* ---------- letters: 52 wide, 100 high, one stroke wide ---------- */
  const GL = {
    A: 'M0 100L26 0L52 100M9 66H43',
    B: 'M0 0V100H32Q52 100 52 74Q52 50 32 48H0M32 48Q48 46 48 24Q48 0 30 0H0',
    C: 'M52 20Q46 0 27 0Q0 0 0 50Q0 100 27 100Q46 100 52 80',
    D: 'M0 0V100H24Q52 100 52 50Q52 0 24 0Z',
    E: 'M50 0H0V100H50M0 48H38',
    F: 'M50 0H0V100M0 48H38',
    G: 'M52 20Q46 0 27 0Q0 0 0 50Q0 100 27 100Q52 100 52 74V55H30',
    H: 'M0 0V100M52 0V100M0 48H52',
    I: 'M10 0H42M26 0V100M10 100H42',
    J: 'M46 0V72Q46 100 24 100Q2 100 2 74',
    K: 'M0 0V100M50 0L0 58M17 42L52 100',
    L: 'M0 0V100H48',
    M: 'M0 100V0L26 46L52 0V100',
    N: 'M0 100V0L52 100V0',
    O: 'M26 0Q52 0 52 50Q52 100 26 100Q0 100 0 50Q0 0 26 0',
    P: 'M0 100V0H28Q52 0 52 27Q52 54 28 54H0',
    Q: 'M26 0Q52 0 52 50Q52 100 26 100Q0 100 0 50Q0 0 26 0M32 70L54 104',
    R: 'M0 100V0H28Q52 0 52 27Q52 53 28 53H0M28 53L52 100',
    S: 'M49 18Q44 0 26 0Q3 0 3 24Q3 44 26 48Q52 53 52 75Q52 100 26 100Q4 100 0 80',
    T: 'M0 0H52M26 0V100',
    U: 'M0 0V70Q0 100 26 100Q52 100 52 70V0',
    V: 'M0 0L26 100L52 0',
    W: 'M0 0L12 100L26 38L40 100L52 0',
    X: 'M0 0L52 100M52 0L0 100',
    Y: 'M0 0L26 48L52 0M26 48V100',
    Z: 'M0 0H52L0 100H52',
    0: 'M26 0Q50 0 50 50Q50 100 26 100Q2 100 2 50Q2 0 26 0',
    1: 'M8 20L28 0V100',
    2: 'M3 27Q3 0 27 0Q50 0 50 26Q50 44 30 60Q4 80 3 100H51',
    3: 'M3 20Q6 0 26 0Q49 0 49 24Q49 47 24 47Q51 47 51 74Q51 100 26 100Q4 100 1 78',
    4: 'M40 100V0L1 70H52',
    5: 'M48 0H9L5 46Q14 36 28 36Q51 36 51 67Q51 100 25 100Q5 100 1 80',
    6: 'M44 10Q38 0 27 0Q3 0 3 56Q3 100 27 100Q51 100 51 68Q51 40 28 40Q8 40 4 62',
    7: 'M1 0H51Q24 40 20 100',
    8: 'M26 47Q5 47 5 23Q5 0 26 0Q47 0 47 23Q47 47 26 47Q1 47 1 74Q1 100 26 100Q51 100 51 74Q51 47 26 47',
    9: 'M8 90Q14 100 25 100Q49 100 49 44Q49 0 25 0Q1 0 1 32Q1 60 24 60Q44 60 48 38',
    '-': 'M4 52H48',
    '+': 'M2 52H50M26 26V78',
    '.': 'M22 94H30V100H22Z',
    ',': 'M28 90L20 112',
    '/': 'M46 -4L6 104',
    ':': 'M22 32H30V38H22ZM22 82H30V88H22Z',
    '°': 'M20 0Q34 0 34 15Q34 30 20 30Q6 30 6 15Q6 0 20 0',
    '%': 'M48 0L4 100M12 4Q22 4 22 18Q22 32 12 32Q2 32 2 18Q2 4 12 4M40 68Q50 68 50 82Q50 96 40 96Q30 96 30 82Q30 68 40 68',
    '<': 'M44 14L6 50L44 86',
    '>': 'M8 14L46 50L8 86',
    '(': 'M36 -6Q14 20 14 50Q14 80 36 106',
    ')': 'M16 -6Q38 20 38 50Q38 80 16 106',
    '=': 'M4 38H48M4 66H48',
    '#': 'M18 8L10 92M42 8L34 92M0 36H52M0 64H52',
    '^': 'M26 100V4M4 34L26 2L48 34',
    _: 'M26 0V96M4 66L26 98L48 66',
    '@': 'M0 0H52V100H0Z',
  };
  const CH = Object.keys(GL),
    IX = {};
  CH.forEach((c, i) => {
    IX[c] = i;
    GL[c] = new Path2D(GL[c]);
  });
  const SP = new Map();
  /* one strip of letters for each size and colour, drawn once */
  const strip = (h, c) => {
    const px = Math.max(5, Math.round(h * K)),
      k = px + c;
    let s = SP.get(k);
    if (!s) {
      const p = Math.max(2, Math.ceil(px * 0.12)),
        w = Math.ceil(px * 0.52) + p * 2,
        q = cv(w * CH.length, px + p * 2 + Math.ceil(px * 0.12)),
        g = q.getContext('2d');
      g.strokeStyle = c;
      g.lineJoin = g.lineCap = 'round';
      CH.forEach((m, i) => {
        g.setTransform(px / 100, 0, 0, px / 100, i * w + p, p);
        g.lineWidth = Math.max(14.5, 140 / px);
        g.stroke(GL[m]);
      });
      SP.set(k, (s = { q, w, h: q.height, p, px }));
    }
    return s;
  };
  const AD = 0.7;
  /* s at x,y (middle line), h high; a: l c r. ~ before a letter makes it small */
  const tx = (g, s, x, y, h, c = W, a = 'l') => {
    s = String(s);
    const S = strip(h, c),
      hs = h * 0.74;
    let n = 0;
    for (let i = 0; i < s.length; i++)
      if (s[i] !== '~') n += (i && s[i - 1] === '~' ? 0.74 : 1) * (s[i] === '.' || s[i] === ':' ? 0.62 : 1);
    const w = (n - 0.26) * h * AD;
    x = a === 'c' ? x - w / 2 : a === 'r' ? x - w : x;
    for (let i = 0; i < s.length; i++) {
      let m = s[i],
        q = S,
        k = 1;
      if (m === '~') {
        m = s[++i];
        q = strip(hs, c);
        k = 0.74;
      }
      const nr = m === '.' || m === ':';
      if (m !== ' ' && IX[m] !== undefined) {
        const X = Math.round((x - (nr ? h * k * 0.1 : 0)) * K - q.p),
          Y = Math.round((y + h / 2) * K - q.px - q.p);
        g.drawImage(q.q, IX[m] * q.w, 0, q.w, q.h, X / K, Y / K, q.w / K, q.h / K);
      }
      x += h * AD * k * (nr ? 0.62 : 1);
    }
    return w;
  };
  const start = (c) => {
    const g = c.getContext('2d', { alpha: !1 });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#020203';
    g.fillRect(0, 0, N, N);
    g.setTransform(K, 0, 0, K, 0, 0);
    g.lineJoin = 'round';
    g.lineCap = 'butt';
    return g;
  };
  const ln = (g, p, c = W, w = 2.6) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]);
    g.stroke();
  };
  const poly = (g, p, f, s, w = 2.6) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]);
    g.closePath();
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (s) {
      g.strokeStyle = s;
      g.lineWidth = w;
      g.stroke();
    }
  };
  const inBox = (g, x, y, w, h, f) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    f();
    g.restore();
  };
  Pit.tx2 = tx;
  /* a figure that rolls: v is the running value of this place, shown with its neighbours */
  const roll = (g, v, x, y, h, c, stp = 1, wrap = 10, pad = 1) => {
    const b = Math.floor(v / stp),
      r = v / stp - b;
    for (let j = -1; j < 3; j++) {
      const q = ((((b + j) * stp) % wrap) + wrap) % wrap;
      tx(g, String(q).padStart(pad, '0'), x, y + (r - j) * h * 1.32, h, c);
    }
  };
  /* ---------- what the pilots have chosen; the same as on the panel in front of them ---------- */
  Pit.modes = (D) => {
    const ap = !!D.ils,
      to = D.thr > 0.95 && !D.rev;
    return {
      at: D.rev ? 'IDLE' : D.gnd ? (D.thr > 0.6 ? 'THR REF' : '') : to ? 'THR REF' : D.thr < 0.12 ? 'IDLE' : 'SPD',
      roll: D.gnd ? (D.thr > 0.6 ? 'TO/GA' : '') : ap ? 'LOC' : D.wp ? 'LNAV' : 'HDG HOLD',
      pitch: D.gnd
        ? D.thr > 0.6
          ? 'TO/GA'
          : ''
        : ap
          ? 'G/S'
          : Math.abs(D.vs) > 700
            ? 'FLCH SPD'
            : D.wp
              ? 'VNAV ALT'
              : 'ALT',
      r2: ap && !D.gnd ? 'ROLLOUT' : '',
      p2: ap && !D.gnd ? 'FLARE' : D.gnd && D.thr > 0.6 ? 'VNAV' : '',
    };
  };
  const M0 = { t: -9, kt: 0, a: 0, n: {} };
  /* ================= primary flight display ================= */
  const CX = 285,
    CY = 320;
  Pit.drawPFD = (c, D) => {
    const g = start(c),
      kt = D.kt,
      al = D.alt,
      sel = Pd.sel(D),
      md = Pit.modes(D);
    /* how fast the speed is changing: where it will be in ten seconds */
    {
      const dt = G.t - M0.t;
      if (dt > 0.02) {
        if (dt < 1) M0.a += ((kt - M0.kt) / dt - M0.a) * Math.min(1, dt * 1.6);
        else M0.a = 0;
        M0.kt = kt;
        M0.t = G.t;
      } else if (dt < 0) M0.t = G.t;
    }
    /* mode annunciator */
    g.fillStyle = '#26252d';
    g.fillRect(101, 10, 117, 48);
    g.fillRect(222, 10, 116, 48);
    g.fillRect(342, 10, 117, 48);
    ln(g, [220, 12, 220, 56], '#d9d9e2', 2);
    ln(g, [340, 12, 340, 56], '#d9d9e2', 2);
    tx(g, md.at, 160, 25, 17, GN, 'c');
    tx(g, md.roll, 280, 25, 17, GN, 'c');
    tx(g, md.pitch, 400, 25, 17, GN, 'c');
    if (md.r2) tx(g, md.r2, 280, 47, 13, W, 'c');
    if (md.p2) tx(g, md.p2, 400, 47, 13, W, 'c');
    /* attitude */
    const X0 = 135,
      X1 = 435,
      Y0 = 152,
      Y1 = 488,
      k = 7.5,
      b = D.bank;
    g.save();
    g.beginPath();
    g.roundRect(X0, Y0, X1 - X0, Y1 - Y0, 24);
    g.clip();
    g.translate(CX, CY);
    g.rotate(-b);
    const py = (D.pitch / DEG) * k,
      hy = clamp(py, -150, 150);
    g.fillStyle = '#1b93e0';
    g.fillRect(-420, -600, 840, 600 + hy);
    g.fillStyle = '#8a5713';
    g.fillRect(-420, hy, 840, 700);
    ln(g, [-420, hy, 420, hy], W, 2.8);
    inBox(g, -140, -128, 280, 262, () => {
      for (let d = -90; d <= 90; d += 2.5) {
        if (!d) continue;
        const y = py - d * k;
        if (y < -132 || y > 138) continue;
        const w = d % 10 === 0 ? 52 : d % 5 === 0 ? 26 : 13;
        ln(g, [-w, y, w, y], W, 2.4);
        if (d % 10 === 0 && y > -116 && y < 124) {
          tx(g, Math.abs(d), -w - 8, y, 16, W, 'r');
          tx(g, Math.abs(d), w + 9, y, 16, W);
        }
        /* red chevrons point back to the horizon */
        if (Math.abs(d) >= 30 && d % 10 === 0)
          poly(g, [-22, y - Math.sign(d) * 30, 0, y - Math.sign(d) * 10, 22, y - Math.sign(d) * 30], null, RD, 4);
      }
    });
    g.restore();
    /* bank scale */
    g.save();
    g.translate(CX, CY);
    for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
      const r = a * DEG,
        l = a % 30 === 0 ? 19 : a % 45 === 0 ? 12 : 11,
        s = Math.sin(r),
        q = -Math.cos(r);
      ln(g, [s * 146, q * 146, s * (146 + l), q * (146 + l)], W, 2.4);
    }
    poly(g, [0, -146, -8, -160, 8, -160], W);
    g.rotate(-b);
    const ov = Math.abs(b) > 35 * DEG;
    poly(g, [0, -144, -12, -124, 12, -124], ov ? AM : null, ov ? AM : W, 2.4);
    const sl = clamp((D.ny || 0) * 30, -20, 20);
    poly(g, [-12 + sl, -121, 12 + sl, -121, 13.5 + sl, -114, -13.5 + sl, -114], ov ? AM : null, ov ? AM : W, 2.4);
    g.restore();
    /* flight director */
    if (!D.gnd || D.thr > 0.6) {
      let dx = 0,
        dy = 0;
      if (D.ils) {
        dx = clamp(-D.ils.loc * 26 - (b / DEG) * 1.2, -80, 80) * -1;
        dy = clamp(-D.ils.gs * 26, -70, 70);
      } else if (D.wp) {
        let q = sel.hdg - D.hdg;
        q = ((q + 540) % 360) - 180;
        dx = clamp(clamp(q, -25, 25) - b / DEG, -30, 30) * 2.6;
        dy = clamp(((sel.alt - al) / 400) * 9 - D.vs / 260, -11, 11) * -5;
      }
      M0.fx = (M0.fx ?? dx) + (dx - (M0.fx ?? dx)) * 0.12;
      M0.fy = (M0.fy ?? dy) + (dy - (M0.fy ?? dy)) * 0.12;
      ln(g, [CX + M0.fx, CY - 74, CX + M0.fx, CY + 74], MG, 4);
      ln(g, [CX - 74, CY + M0.fy, CX + 74, CY + M0.fy], MG, 4);
    }
    /* the aircraft */
    for (const s of [-1, 1])
      poly(
        g,
        [
          CX + s * 112,
          CY - 5,
          CX + s * 50,
          CY - 5,
          CX + s * 50,
          CY + 22,
          CX + s * 59,
          CY + 22,
          CX + s * 59,
          CY + 5,
          CX + s * 112,
          CY + 5,
        ],
        '#030304',
        W,
        2.4,
      );
    poly(g, [CX - 5, CY - 5, CX + 5, CY - 5, CX + 5, CY + 5, CX - 5, CY + 5], '#030304', W, 2.4);
    tx(g, D.assist ? 'FD' : 'MAN', CX, 136, 18, D.assist ? GN : AM, 'c');
    /* ---- speed ---- */
    const sy = (v) => CY - (v - kt) * 3.84,
      T0 = 92,
      T1 = 548;
    g.fillStyle = GY;
    g.fillRect(12, T0, 78, T1 - T0);
    inBox(g, 8, T0, 122, T1 - T0, () => {
      g.strokeStyle = W;
      for (let v = Math.max(30, Math.ceil((kt - 62) / 10) * 10); v < kt + 62; v += 10) {
        const y = sy(v);
        ln(g, [73, y, 90, y], W, 2.6);
        if (v % 20 === 0) tx(g, v, 66, y, 17.5, W, 'r');
      }
      /* too fast: red blocks from the top; too slow: from the bottom, amber before it */
      g.fillStyle = RD;
      const yv = sy(D.vmo),
        ys = sy(D.vs1);
      if (yv > T0) {
        g.fillStyle = '#0a0a0c';
        g.fillRect(91, T0, 9, yv - T0);
        g.fillStyle = RD;
        for (let y = yv; y > T0 - 18; y -= 18) g.fillRect(91, y - 9, 9, 9);
      }
      if (!D.gnd) {
        const ya = sy(D.vs1 * 1.13);
        ln(g, [101, ya, 93, ya, 93, Math.min(ys, T1)], AM, 3);
        if (ys < T1) {
          g.fillStyle = '#0a0a0c';
          g.fillRect(91, ys, 9, T1 - ys);
          g.fillStyle = RD;
          for (let y = ys; y < T1 + 18; y += 18) g.fillRect(91, y, 9, 9);
        }
      }
      /* flap speeds */
      for (const [v, s] of D.vref
        ? [
            [D.vref, 'REF'],
            [D.vref + 20, '20'],
            [D.vref + 40, '5'],
          ]
        : D.flap > 0.02
          ? [
              [232, 'UP'],
              [212, '1'],
              [192, '5'],
            ]
          : [[232, 'UP']]) {
        const y = sy(v);
        if (y < T0 || y > T1) continue;
        ln(g, [91, y, 102, y], GN, 3);
        tx(g, s, 105, y, 13, GN);
      }
      /* the magenta bug */
      const yb = clamp(sy(sel.spd), T0 + 3, T1 - 3);
      poly(g, [84, yb, 96, yb - 9, 118, yb - 9, 118, yb + 9, 96, yb + 9], null, MG, 2.8);
      if (Math.abs(M0.a) > 0.35 && !D.gnd) {
        const y = sy(kt + clamp(M0.a * 10, -45, 45)),
          s = y < CY ? 1 : -1;
        ln(g, [81, CY, 81, y], GN, 3);
        poly(g, [81, y - s * 1, 76, y + s * 9, 86, y + s * 9], GN);
      }
    });
    poly(g, [6, CY - 33, 66, CY - 33, 66, CY - 9, 78, CY, 66, CY + 9, 66, CY + 33, 6, CY + 33], '#030304', W, 2.6);
    {
      const v = Math.max(30, kt),
        cl = kt < D.vs1 * 1.05 && !D.gnd ? RD : kt > D.vmo ? RD : W,
        h = Math.floor(v / 10);
      if (h >= 10) tx(g, Math.floor(h / 10), 12, CY, 25, cl);
      tx(g, h % 10, 29.5, CY, 25, cl);
      inBox(g, 44, CY - 31, 21, 62, () => roll(g, v % 10, 47, CY, 25, cl));
    }
    tx(g, D.gnd && kt < 40 ? sel.spd : sel.spd, 72, 72, 21, MG, 'r');
    {
      const mach = kt / (661.5 * (1 - al * 3.4e-6)) / Math.sqrt(Math.max(0.3, 1 - al * 6.88e-6)) ** 1.4;
      mach > 0.4
        ? tx(g, '.' + String(Math.round(mach * 1000)).padStart(3, '0'), 18, 576, 21, W)
        : tx(g, '~G~S' + Math.round(D.gs ?? kt), 12, 576, 21, W);
    }
    /* ---- height ---- */
    const ay = (v) => CY - (v - al) * 0.56;
    g.fillStyle = GY;
    g.fillRect(476, T0, 84, T1 - T0);
    inBox(g, 462, T0, 102, T1 - T0, () => {
      for (let v = Math.ceil((al - 420) / 100) * 100; v < al + 420; v += 100) {
        const y = ay(v);
        ln(g, [476, y, 489, y], W, v % 500 ? 2.4 : 4.4);
        if (v % 200 === 0) {
          const a = Math.abs(v),
            q = Math.floor(a / 1000);
          if (q) tx(g, (v < 0 ? '-' : '') + q, 518, y, 17.5, W, 'r');
          tx(g, String(a % 1000).padStart(a < 1000 ? 1 : 3, '0'), 551, y, 14, W, 'r');
          if (v % 1000 === 0) {
            ln(g, [494, y - 14, 554, y - 14], W, 2);
            ln(g, [494, y + 14, 554, y + 14], W, 2);
          }
        }
      }
      /* ground: hatched amber */
      const gy = ay(al - D.ra * 3.281);
      if (gy < T1) {
        g.save();
        g.beginPath();
        g.rect(477, gy, 82, T1 - gy);
        g.clip();
        for (let i = -4; i < 40; i++) ln(g, [470, gy + i * 15, 566, gy + i * 15 - 60], AM, 2);
        g.restore();
        ln(g, [476, gy, 560, gy], AM, 3);
      }
      const yb = clamp(ay(sel.alt), T0 + 4, T1 - 4);
      poly(
        g,
        [464, yb - 17, 488, yb - 17, 488, yb - 8, 478, yb, 488, yb + 8, 488, yb + 17, 464, yb + 17],
        null,
        MG,
        2.8,
      );
    });
    poly(
      g,
      [566, CY - 33, 492, CY - 33, 492, CY - 9, 480, CY, 492, CY + 9, 492, CY + 33, 566, CY + 33],
      '#030304',
      W,
      2.6,
    );
    {
      const a = Math.max(0, al),
        t = Math.floor(a / 10000),
        q = Math.floor(a / 1000) % 10,
        r = a % 100;
      const hr = (Math.floor(a / 100) % 10) + (r > 80 ? (r - 80) / 20 : 0),
        th = q + (a % 1000 > 980 ? ((a % 1000) - 980) / 20 : 0);
      if (t) tx(g, t, 494, CY, 25);
      else inBox(g, 494, CY - 13, 14, 26, () => poly(g, [496, CY + 12, 507, CY - 12, 507, CY + 12], null, GN, 2));
      inBox(g, 510, CY - 31, 17, 62, () => (a >= 1000 || th > 0 ? roll(g, th, 511, CY, 25, W) : 0));
      inBox(g, 527, CY - 31, 13, 62, () => roll(g, hr, 528, CY, 18, W));
      inBox(g, 540, CY - 31, 25, 62, () => roll(g, r, 540.5, CY, 16, W, 20, 100, 2));
    }
    {
      const a = sel.alt;
      a >= 1000 && tx(g, Math.floor(a / 1000), 512, 72, 21, MG, 'r');
      tx(g, String(a % 1000).padStart(a >= 1000 ? 3 : 1, '0'), 550, 73, 17, MG, 'r');
    }
    tx(g, al > 18000 ? 'STD' : '29.92 ~I~N', 520, 576, 17, GN, 'c');
    /* ---- climb and descent ---- */
    poly(g, [580, 188, 602, 188, 634, 262, 634, 378, 602, 452, 580, 452], GY);
    {
      const f = (v) => {
          const a = Math.min(6, Math.abs(v));
          return -Math.sign(v) * (a < 1 ? a * 54 : a < 2 ? 54 + (a - 1) * 32 : 86 + (a - 2) * 8.6);
        },
        v = D.vs / 1000;
      for (const q of [0.5, 1, 1.5, 2, 4, 6])
        for (const s of [-1, 1]) {
          const y = CY + f(q * s);
          ln(g, [q % 1 && q < 2 ? 594 : 592, y, 601, y], W, q % 1 ? 2 : 3);
          if (q === 1 || q === 2 || q === 6) tx(g, q, 583, y, 12.5, W);
        }
      ln(g, [588, CY, 601, CY], W, 3);
      inBox(g, 580, 180, 56, 280, () => ln(g, [668, CY, 602, CY + f(v)], W, 4));
      if (Math.abs(D.vs) > 400)
        tx(g, Math.min(9999, Math.round(Math.abs(D.vs) / 50) * 50), 634, v > 0 ? 172 : 469, 17, W, 'r');
    }
    /* ---- compass ---- */
    g.save();
    g.beginPath();
    g.rect(135, 528, 300, 112);
    g.clip();
    g.translate(CX, 776);
    g.fillStyle = GY;
    g.beginPath();
    g.arc(0, 0, 230, 0, TAU);
    g.fill();
    for (let d = Math.ceil((D.hdg - 44) / 5) * 5; d < D.hdg + 44; d += 5) {
      const a = (d - D.hdg) * DEG,
        s = Math.sin(a),
        q = -Math.cos(a),
        m = ((d % 360) + 360) % 360;
      ln(g, [s * 230, q * 230, s * (m % 10 ? 222 : 215), q * (m % 10 ? 222 : 215)], W, 2.4);
      if (m % 10 === 0 && Math.abs(a) < 0.56) {
        g.save();
        g.translate(s * 200, q * 200);
        g.rotate(a);
        tx(g, m / 10, 0, 0, m % 30 ? 13 : 18, W, 'c');
        g.restore();
      }
    }
    {
      /* selected heading, and the way over the ground */
      let q = ((((sel.hdg - D.hdg + 540) % 360) + 360) % 360) - 180;
      q = clamp(q, -40, 40) * DEG;
      g.save();
      g.rotate(q);
      poly(g, [-13, -230, 13, -230, 13, -239, 6, -239, 0, -231, -6, -239, -13, -239], null, MG, 2.6);
      g.restore();
      ln(g, [0, -228, 0, -120], W, 2.4);
      ln(g, [-7, -196, 7, -196], W, 2.4);
    }
    g.restore();
    poly(g, [CX, 545, CX - 9, 530, CX + 9, 530], null, W, 2.6);
    tx(g, String(sel.hdg || 360).padStart(3, '0') + '~H', 176, 626, 17, MG, 'c');
    tx(g, 'MAG', 392, 626, 15, GN, 'c');
    /* ---- landing beam, radio height ---- */
    if (D.ils) {
      tx(g, 'ILS/' + D.ils.n, 137, 98, 13.5, W);
      tx(g, 'DME ' + D.ils.d.toFixed(1), 137, 116, 13.5, W);
      for (const o of [-76, -38, 38, 76]) {
        g.strokeStyle = W;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(CX + o, 504, 4, 0, TAU);
        g.moveTo(456, CY + o);
        g.arc(452, CY + o, 4, 0, TAU);
        g.stroke();
      }
      ln(g, [CX, 495, CX, 513], W, 2.4);
      ln(g, [443, CY, 461, CY], W, 2.4);
      const dm = (x, y, f) => poly(g, [x - 10, y, x, y - 7, x + 10, y, x, y + 7], f ? MG : null, MG, 2.4),
        l = D.ils.loc * 30.4,
        q = -D.ils.gs * 54;
      dm(CX + clamp(l, -90, 90), 504, Math.abs(l) < 80);
      g.save();
      g.translate(452, CY + clamp(q, -90, 90));
      g.rotate(Math.PI / 2);
      dm(0, 0, Math.abs(q) < 80);
      g.restore();
    }
    if (D.ra * 3.281 < 2500 && !D.gnd) {
      const f = D.ra * 3.281,
        v = f > 500 ? Math.round(f / 20) * 20 : f > 100 ? Math.round(f / 10) * 10 : Math.round(f / 2) * 2;
      g.fillStyle = '#030304c0';
      g.fillRect(CX - 40, 453, 80, 29);
      tx(g, v, CX, 468, 21, f < 200 ? AM : W, 'c');
      /* the runway rises to meet the aircraft */
      if (f < 200 && D.gear > 0.9 && D.ils)
        poly(
          g,
          [
            CX - 26,
            CY + 24 + f * 0.5,
            CX + 26,
            CY + 24 + f * 0.5,
            CX + 34,
            CY + 40 + f * 0.5,
            CX - 34,
            CY + 40 + f * 0.5,
          ],
          '#1d8d3a',
          GN,
          2,
        );
    }
    if (D.pull || D.stall || D.shear) {
      const s = D.shear ? 'WINDSHEAR' : D.pull ? 'PULL UP' : 'STALL';
      if ((G.t * 3) % 1 < 0.72) {
        g.fillStyle = '#050304d8';
        g.fillRect(CX - 92, 402, 184, 44);
        tx(g, s, CX, 424, 32, RD, 'c');
      }
    }
  };
  /* ================= navigation display ================= */
  /* the ground as the terrain computer paints it: a field of dots. Water blue, parks green, the city faint */
  const base = () => {
    const n = 1024,
      c = cv(n, n),
      g = c.getContext('2d'),
      im = g.createImageData(n, n),
      M = City.mask,
      k = City.MN / n,
      Q = [
        [10, 64, 108],
        [30, 34, 40],
        [16, 62, 28],
        [44, 48, 56],
        [58, 56, 40],
        [34, 36, 38],
        [18, 66, 26],
      ];
    /* MN 6144 / n 1024: k is exactly 6, sample cell is (6j+3, 6i+3).
       Direct indices + flat palette; same pixels byte for byte.
       General form kept if sizes change. */
    if (k === 6) {
      const Qr = Q.map((q) => q[0]),
        Qg = Q.map((q) => q[1]),
        Qb = Q.map((q) => q[2]);
      for (let j = 0; j < n; j++) {
        const r = (j * 6 + 3) * City.MN;
        let o = j * n * 4;
        for (let i = 0; i < n; i++, o += 4) {
          const v0 = M[r + i * 6 + 3],
            v = v0 < 7 ? v0 : 1,
            d = (i + j) & 1 ? 0.42 : 1;
          im.data[o] = Qr[v] * d;
          im.data[o + 1] = Qg[v] * d;
          im.data[o + 2] = Qb[v] * d;
          im.data[o + 3] = 255;
        }
      }
    } else
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const v = M[(((j + 0.5) * k) | 0) * City.MN + (((i + 0.5) * k) | 0)],
            o = (j * n + i) * 4,
            q = Q[v] || Q[1],
            d = (i + j) & 1 ? 0.42 : 1;
          im.data[o] = q[0] * d;
          im.data[o + 1] = q[1] * d;
          im.data[o + 2] = q[2] * d;
          im.data[o + 3] = 255;
        }
    g.putImageData(im, 0, 0);
    return c;
  };
  /* rain on the radar: green, yellow, red, in coarse steps */
  const wxr = () => {
    const n = 256,
      c = cv(n, n),
      g = c.getContext('2d'),
      im = g.createImageData(n, n),
      nz = (x, y, m, s) => {
        x = (x / n) * m;
        y = (y / n) * m;
        const i = Math.floor(x),
          j = Math.floor(y);
        let u = x - i,
          v = y - j;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const h = (a, b) => hashI(((a % m) + m) % m, ((b % m) + m) % m, s);
        return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = nz(i, j, 9, 1) * 0.5 + nz(i, j, 22, 2) * 0.27 + nz(i, j, 60, 3) * 0.15 + nz(i, j, 128, 4) * 0.1,
          o = (j * n + i) * 4,
          q =
            v > 0.72
              ? [235, 30, 22, 255]
              : v > 0.655
                ? [240, 208, 30, 255]
                : v > 0.555
                  ? [22, 200, 58, 255]
                  : [0, 0, 0, 0];
        im.data.set(q, o);
      }
    g.putImageData(im, 0, 0);
    return c;
  };
  /* map: centre (px,pz), scale metres per unit, heading up */
  Pit.map = (g, cx, cy, r, D, mpp) => {
    Pit.base ??= base();
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();
    g.translate(cx, cy);
    g.rotate(-D.hdg * DEG);
    const s = HS / 1024 / mpp,
      P = (x, z) => [(x - D.x) / mpp, (z - D.z) / mpp];
    g.imageSmoothingEnabled = !0;
    g.drawImage(Pit.base, (HX - D.x) / mpp, (HX - D.z) / mpp, 1024 * s, 1024 * s);
    if (typeof Rn !== 'undefined' && Rn.on) {
      Pit.wx ??= wxr();
      const L = 26000,
        q = L / mpp,
        o = (G.t * 6) % L;
      g.imageSmoothingEnabled = !1;
      g.globalAlpha = 0.9;
      for (let j = -1; j < 2; j++)
        for (let i = -2; i < 2; i++) {
          const x = (Math.floor(D.x / L) + i) * L + o,
            z = (Math.floor(D.z / L) + j) * L,
            [a, b] = P(x, z);
          g.drawImage(Pit.wx, a, b, q, q);
        }
      g.globalAlpha = 1;
      g.imageSmoothingEnabled = !0;
    }
    /* runways: two lines and a number */
    for (const q of Ax.rws || Pl.RW) {
      const a = P(...q.a),
        b = P(...q.b),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (-(b[1] - a[1]) / l) * 3.2,
        ny = ((b[0] - a[0]) / l) * 3.2;
      ln(g, [a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny], W, 2.2);
      ln(g, [a[0] - nx, a[1] - ny, b[0] - nx, b[1] - ny], W, 2.2);
    }
    if (D.course) {
      const a = P(D.course[0], D.course[1]),
        b = P(D.course[2], D.course[3]);
      g.setLineDash([12, 7]);
      ln(g, [...a, ...b], W, 2);
      g.setLineDash([]);
    }
    if (D.wp) {
      const w = P(...D.wp);
      ln(g, [0, 0, ...w], MG, 3);
    }
    /* names stay upright */
    const up = (x, y, f) => {
      g.save();
      g.translate(x, y);
      g.rotate(D.hdg * DEG);
      f();
      g.restore();
    };
    if (Pl.RW[0]) {
      const q = Pl.RW[0],
        a = P(...q.a);
      up(a[0], a[1], () => tx(g, q.n || '', 12, 4, 13, W));
      const m = P((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2);
      up(m[0], m[1], () => {
        g.strokeStyle = CN;
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(0, 0, 9, 0, TAU);
        g.stroke();
        tx(g, 'RJTT', 15, 16, 14, CN);
      });
    }
    if (D.wp) {
      const w = P(...D.wp);
      up(w[0], w[1], () => {
        poly(g, [0, -13, 3.4, -3.4, 13, 0, 3.4, 3.4, 0, 13, -3.4, 3.4, -13, 0, -3.4, -3.4], null, MG, 2.6);
        tx(
          g,
          ('' + (D.wpn || ''))
            .replace(/[^\x20-\x7e]/g, '')
            .toUpperCase()
            .slice(0, 9) || 'WPT',
          18,
          10,
          15,
          MG,
        );
      });
    }
    g.restore();
  };
  /* the other airliners and the helicopters, as the transponder hears them: [x, z, height in feet] */
  const TF = [];
  const traffic = () => {
    TF.length = 0;
    if (typeof Lv === 'undefined') return TF;
    for (const p of Ax.P || []) if (p.on && !p.hit) TF.push([p.x, p.z, (p.y - 6) * 3.281]);
    for (const p of Lv.P || []) if (!(p.w > 0) && !p.o) TF.push([p.x, p.z, (p.y - 6) * 3.281]);
    for (const h of Lv.H || []) if (h.on && !h.fall) TF.push([h.x, h.z, (h.y - 6) * 3.281]);
    return TF;
  };
  const NX = 318,
    NY = 524,
    NR = 452;
  Pit.drawND = (c, D) => {
    const g = start(c),
      sel = Pd.sel(D),
      rg = D.wpd > 8600 || !D.wpd ? 10 : 5,
      mpp = (rg * 1852) / NR,
      gs = D.gs ?? D.kt;
    inBox(g, 0, 70, 640, 570, () => Pit.map(g, NX, NY, NR, D, mpp));
    /* the rose */
    g.save();
    g.beginPath();
    g.rect(0, 0, 640, 560);
    g.clip();
    g.strokeStyle = W;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(NX, NY, NR, -Math.PI / 2 - 0.78, -Math.PI / 2 + 0.78);
    g.stroke();
    for (let d = Math.ceil((D.hdg - 46) / 5) * 5; d < D.hdg + 46; d += 5) {
      const a = (d - D.hdg) * DEG,
        s = Math.sin(a),
        q = -Math.cos(a),
        m = ((d % 360) + 360) % 360;
      ln(g, [NX + s * NR, NY + q * NR, NX + s * (NR - (m % 10 ? 10 : 22)), NY + q * (NR - (m % 10 ? 10 : 22))], W, 2.8);
      if (m % 30 === 0) {
        g.save();
        g.translate(NX + s * (NR - 38), NY + q * (NR - 38));
        g.rotate(a);
        tx(g, m / 10, 0, 0, 20, W, 'c');
        g.restore();
      }
    }
    /* chosen heading */
    {
      let q = ((((sel.hdg - D.hdg + 540) % 360) + 360) % 360) - 180;
      if (Math.abs(q) < 46) {
        g.save();
        g.translate(NX, NY);
        g.rotate(q * DEG);
        poly(g, [-17, -NR, 17, -NR, 17, -NR - 11, 8, -NR - 11, 0, -NR - 2, -8, -NR - 11, -17, -NR - 11], null, MG, 2.6);
        g.setLineDash([9, 8]);
        ln(g, [0, -NR, 0, -30], MG, 2);
        g.setLineDash([]);
        g.restore();
      }
    }
    /* track line with its distances */
    ln(g, [NX, NY - 4, NX, NY - NR], W, 2.6);
    for (const f of [0.25, 0.5, 0.75]) ln(g, [NX - 6, NY - NR * f, NX + 6, NY - NR * f], W, 2.4);
    tx(g, rg / 2, NX - 11, NY - NR * 0.5, 15, W, 'r');
    /* where it will be if it keeps turning */
    if (Math.abs(D.bank) > 0.03 && !D.gnd) {
      const w = (9.81 * Math.tan(D.bank)) / Math.max(40, gs / 1.944),
        v = gs / 1.944 / mpp;
      g.strokeStyle = W;
      g.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        for (let j = 0; j <= 8; j++) {
          const t = i * 10 + 1.5 + (j / 8) * 7.5,
            a = w * t,
            x = NX + (v / w) * (1 - Math.cos(a)),
            y = NY - (v / w) * Math.sin(a);
          j ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
    }
    g.restore();
    /* altitude reached here */
    if (Math.abs(D.vs) > 200 && Math.sign(sel.alt - D.alt) === Math.sign(D.vs)) {
      const d = (((sel.alt - D.alt) / D.vs) * 60 * (gs / 1.944)) / mpp;
      if (d > 14 && d < NR - 10) {
        g.strokeStyle = GN;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(NX, NY, d, -Math.PI / 2 - 0.16, -Math.PI / 2 + 0.16);
        g.stroke();
      }
    }
    poly(g, [NX, NY, NX - 15, NY + 42, NX + 15, NY + 42], null, W, 3);
    /* other aircraft */
    for (const p of D.tfc || traffic()) {
      const dx = p[0] - D.x,
        dz = p[1] - D.z,
        s = Math.sin(D.hdg * DEG),
        q = Math.cos(D.hdg * DEG),
        x = NX + (dx * q + dz * s) / mpp,
        y = NY + (-dx * s + dz * q) / mpp;
      if (Math.hypot(x - NX, y - NY) > NR - 12 || y > 610) continue;
      const near = Math.hypot(dx, dz) < 3000 && Math.abs(p[2] - D.alt) < 1000,
        cl = near ? AM : CN;
      if (near) {
        g.fillStyle = AM;
        g.beginPath();
        g.arc(x, y, 7, 0, TAU);
        g.fill();
      } else poly(g, [x, y - 9, x + 7, y, x, y + 9, x - 7, y], null, cl, 2.4);
      const h = Math.round((p[2] - D.alt) / 100);
      tx(g, (h < 0 ? '-' : '+') + String(Math.abs(h)).padStart(2, '0'), x, y + (h < 0 ? 18 : -18), 12, cl, 'c');
    }
    /* boxes of words round the edge */
    g.fillStyle = '#020203';
    g.fillRect(0, 0, 640, 60);
    g.fillRect(0, 60, 176, 24);
    tx(g, '~G~S' + Math.round(gs) + ' ~T~A~S' + Math.round(D.tas ?? D.kt * (1 + (D.alt || 0) / 60000)), 10, 24, 18, W);
    const wd = D.wind || [326, 12];
    tx(g, String(Math.round(wd[0])).padStart(3, '0') + '°/' + Math.round(wd[1]), 10, 48, 18, W);
    g.save();
    g.translate(28, 84);
    g.rotate((wd[0] - D.hdg + 180) * DEG);
    ln(g, [0, 17, 0, -15], W, 2.6);
    poly(g, [0, -19, -6, -8, 6, -8], W);
    g.restore();
    tx(g, 'HDG', 266, 36, 17, GN, 'r');
    tx(g, 'MAG', 371, 36, 17, GN);
    ln(g, [276, 12, 276, 53, 360, 53, 360, 12], W, 2.8);
    tx(g, String(Math.round(D.hdg) % 360 || 360).padStart(3, '0'), 318, 33, 26, W, 'c');
    poly(g, [NX, 70, NX - 9, 56, NX + 9, 56], '#020203', W, 2.6);
    if (D.wpn || D.wp) {
      tx(
        g,
        ('' + (D.wpn || 'WPT'))
          .replace(/[^\x20-\x7e]/g, '')
          .toUpperCase()
          .slice(0, 11)
          .trim() || 'WPT01',
        630,
        20,
        18,
        MG,
        'r',
      );
      const z = new Date(Date.now() + (D.wpd / 1852 / Math.max(60, gs)) * 36e5);
      tx(
        g,
        String(z.getUTCHours()).padStart(2, '0') +
          String(z.getUTCMinutes()).padStart(2, '0') +
          '.' +
          ((z.getUTCSeconds() / 6) | 0) +
          '~Z',
        630,
        43,
        18,
        W,
        'r',
      );
      tx(g, ((D.wpd || 0) / 1852).toFixed(1) + '~N~M', 630, 66, 18, W, 'r');
    }
    const rn = typeof Rn !== 'undefined' && Rn.on;
    tx(g, 'TFC', 12, 414, 14, CN);
    tx(g, 'ARPT', 12, 436, 14, CN);
    tx(g, rn ? 'WXR' : 'TERR', 12, 500, 15, CN);
    if (rn) {
      tx(g, '-1', 12, 520, 15, CN);
      tx(g, 'VAR', 12, 540, 15, CN);
    }
    tx(g, 'VOR L', 12, 578, 15, GN);
    tx(g, Ax.code || 'HND', 12, 598, 15, GN);
    /* the traffic computer: yellow when somebody comes close, red when it gives an order */
    if (D.tcas) tx(g, 'TRAFFIC', NX, 556, 22, D.tcas === 'TRAFFIC' ? AM : RD, 'c');
    tx(g, 'DME ' + (Math.hypot(D.x - Pl.RW[0].a[0], D.z - Pl.RW[0].a[1]) / 1852).toFixed(1), 12, 618, 15, GN);
    tx(g, 'VOR R', 628, 578, 15, GN, 'r');
    tx(g, 'TYO', 628, 598, 15, GN, 'r');
    tx(g, 'GPS', 500, 604, 13.5, GN, 'c');
    tx(g, 'IRS(3)', 500, 622, 13.5, GN, 'c');
  };
  /* ================= engines ================= */
  /* everything a turbine shows follows its fan, each at its own pace */
  const EN = [0, 1, 2, 3].map(() => ({}));
  const follow = (D) => {
    const t = G.t,
      dt = clamp(t - (M0.et ?? t), 0, 0.5),
      jump = M0.et === undefined || t < M0.et || t - M0.et > 3;
    M0.et = t;
    D.eng.forEach((e, i) => {
      const q = EN[i],
        on = e.on && !e.lost,
        n = e.lost ? 0 : e.n1,
        w = (hashI(i, 3) - 0.5) * 2,
        T = {
          n2: on ? 0.6 + n * 0.45 + w * 0.004 : n * 0.5,
          n3: on ? 0.63 + n * 0.37 - w * 0.005 : n * 0.55,
          egt: e.fire ? 942 : on ? 390 + n * 430 + w * 9 : 60 + n * 200,
          ff: on ? 0.7 + n * n * 8.8 + w * 0.05 : 0,
          op: on ? 28 + n * 30 + w * 2 : n * 20,
          ot: on ? 74 + n * 34 + w * 5 : 30,
          vb: e.fire ? 3.4 : on ? 0.5 + n * 0.5 + w * 0.2 : 0.1,
        },
        R = { n2: 1.4, n3: 1.8, egt: 0.8, ff: 2.6, op: 1.2, ot: 0.12, vb: 0.8 };
      for (const k in T) q[k] = jump || q[k] === undefined ? T[k] : q[k] + (T[k] - q[k]) * (1 - Math.exp(-dt * R[k]));
      q.oq = e.lost ? 0 : 19 - i * 0.6 - (e.fire ? 7 : 0);
    });
  };
  const col = (e) => (e.fire ? RD : !e.on || e.lost ? AM : W);
  /* a column with its figure in a box. v: value, k: 0..1 of the scale, L: marks [k, colour, half width] */
  const tape = (g, x, y, h, k, s, c, L = [], o = {}) => {
    const w = o.w ?? 66,
      bh = 27;
    g.strokeStyle = c === W ? '#d9d9e2' : c;
    g.lineWidth = 2.4;
    g.strokeRect(x - w / 2, y, w, bh);
    tx(g, s, x + w / 2 - 5, y + bh / 2 + 0.6, 18, c, 'r');
    const t = y + bh + 9;
    g.fillStyle = '#3d3b46';
    g.fillRect(x - 7, t, 14, h);
    k = clamp(k, 0, 1);
    g.fillStyle = c;
    g.fillRect(x - 7, t + h * (1 - k), 14, h * k);
    for (const [q, l, r] of L) ln(g, [x - r, t + h * (1 - q), x + r, t + h * (1 - q)], l, 3.4);
    return t;
  };
  const drawTop = (D) => {
    const g = start(Pit.eic),
      Q = [62, 144, 232, 314];
    follow(D);
    const tat = Math.round(16 - (D.alt || 0) * 0.00198 + (D.kt / 100) ** 2 * 1.1);
    tx(g, 'TAT', 20, 24, 15, CN);
    tx(g, (tat < 0 ? '-' : '+') + Math.abs(tat) + '~C', 60, 24, 18, W);
    const ref = D.gnd ? 1.062 : D.flap > 0.2 || D.vref ? 1.058 : D.vs > 500 ? 1.012 : 0.965;
    tx(
      g,
      D.rev ? 'REV' : D.gnd ? 'TO' : D.vref || D.flap > 0.2 ? 'GA' : D.vs > 500 ? 'CLB' : 'CRZ',
      188,
      24,
      18,
      GN,
      'c',
    );
    D.eng.forEach((e, i) => {
      const c = col(e),
        q = EN[i],
        x = Q[i],
        rv = D.rev && e.on && !e.lost;
      tx(g, rv ? 'REV' : (ref * 100).toFixed(1), x, 49, 15, GN, 'c');
      const cmd = D.rev ? 0.72 : 0.22 + 0.82 * D.thr;
      const t = tape(g, x, 62, 152, e.lost ? 0 : e.n1 / 1.15, e.lost ? 'XX' : (e.n1 * 104).toFixed(1), c, [
        [1.0, RD, 13],
        [0.965, AM, 11],
        [ref / 1.196, GN, 12],
      ]);
      if (!e.lost && e.on)
        poly(
          g,
          [
            x + 9,
            t + 152 * (1 - clamp(cmd / 1.15, 0, 1)),
            x + 19,
            t + 152 * (1 - clamp(cmd / 1.15, 0, 1)) - 6,
            x + 19,
            t + 152 * (1 - clamp(cmd / 1.15, 0, 1)) + 6,
          ],
          null,
          W,
          2,
        );
      const h = q.egt;
      tape(
        g,
        x,
        288,
        104,
        e.lost ? 0 : h / 1000,
        e.lost ? 'XX' : Math.round(h),
        h > 925 && !e.lost ? RD : h > 880 && !e.lost ? AM : c === RD ? RD : c,
        [
          [0.96, RD, 13],
          [0.925, AM, 11],
        ],
      );
      if (e.fire && (G.t * 2) % 1 < 0.6) tx(g, 'FIRE', x, 446, 16, RD, 'c');
      else if (!e.on && !e.lost) tx(g, 'FAIL', x, 446, 15, AM, 'c');
    });
    tx(g, 'N1', 188, 176, 17, CN, 'c');
    tx(g, 'EGT', 188, 372, 17, CN, 'c');
    /* messages: red ones first */
    let y = 26;
    for (const m of D.msg.slice(0, 11)) {
      tx(
        g,
        String(m[0])
          .replace(/[^\x20-\x7e]/g, '')
          .toUpperCase()
          .slice(0, 17),
        m[1] > 1 ? 380 : 386,
        y,
        17,
        m[1] > 1 ? RD : m[1] ? AM : W,
      );
      y += 24;
    }
    /* wheels */
    {
      const d = D.gear > 0.97,
        u = D.gear < 0.03,
        x = 436,
        v = 330;
      if (!u) {
        ln(g, [x - 40, v - 17, x + 40, v - 17, x + 40, v + 17, x - 40, v + 17, x - 40, v - 17], d ? GN : W, 2.8);
        if (d) tx(g, 'DOWN', x, v, 20, GN, 'c');
        else
          inBox(g, x - 39, v - 16, 78, 32, () => {
            for (let i = -4; i < 14; i++) ln(g, [x - 60 + i * 11, v + 20, x - 24 + i * 11, v - 20], W, 2.4);
          });
        tx(g, 'GEAR', x, v + 33, 16, CN, 'c');
      } else {
        ln(g, [x - 40, v - 17, x + 40, v - 17, x + 40, v + 17, x - 40, v + 17, x - 40, v - 17], '#8e8c99', 2);
        tx(g, 'UP', x, v, 20, W, 'c');
        tx(g, 'GEAR', x, v + 33, 16, CN, 'c');
      }
    }
    /* flaps: a column that fills from the top */
    {
      const x = 556,
        t = 318,
        h = 128,
        f = clamp(D.flap, 0, 1);
      ln(g, [x - 10, t, x + 10, t, x + 10, t + h, x - 10, t + h, x - 10, t], W, 2.4);
      g.fillStyle = W;
      g.fillRect(x - 9, t + 1, 18, Math.max(0, (h - 2) * f));
      const S = [0, 1, 5, 10, 20, 25, 30],
        n = S.reduce((a, b) => (Math.abs(b - f * 30) < Math.abs(a - f * 30) ? b : a), 0),
        ok = Math.abs(n - f * 30) < 1.2,
        yy = t + h * (n / 30);
      ln(g, [x - 16, yy, x + 16, yy], ok ? GN : MG, 3.4);
      tx(g, n ? String(n) : 'UP', x + 24, clamp(yy, t + 8, t + h - 4), 20, ok ? GN : MG);
      tx(g, 'FLAPS', x, t + h + 17, 16, CN, 'c');
    }
    if (D.spd > 0.05) tx(g, 'SPEEDBRAKE EXT', 386, y + 2 > 290 ? 290 : y, 17, D.ra < 250 && !D.gnd ? AM : W);
    if (D.brk) tx(g, 'BRAKES', 386, 484, 16, W);
    /* air, fuel, weight */
    ln(g, [14, 474, 626, 474], '#3a3945', 1.6);
    const fu = Pd.fuel(D),
      ca = Math.round(Math.min(8000, (D.alt || 0) * 0.2) / 100) * 100;
    tx(g, 'CAB ALT', 20, 496, 14, CN);
    tx(g, ca, 176, 496, 17, W, 'r');
    tx(g, 'RATE', 216, 496, 14, CN);
    tx(g, (D.vs < -200 ? '-' : '') + Math.round(Math.min(500, Math.abs(D.vs) * 0.12) / 50) * 50, 340, 496, 17, W, 'r');
    tx(g, 'LDG ALT', 20, 524, 14, CN);
    tx(g, '30', 160, 524, 17, W, 'r');
    tx(g, 'AUTO', 170, 525, 12, W);
    tx(g, 'DELTA P', 216, 524, 14, CN);
    tx(g, Math.min(8.9, (D.alt || 0) * 0.00031).toFixed(1), 340, 524, 17, W, 'r');
    tx(g, 'DUCT', 20, 552, 14, CN);
    tx(g, D.eng.some((e) => e.on) ? '38' : '6', 102, 552, 17, D.eng.some((e) => e.on) ? W : AM, 'r');
    tx(g, 'PRESS', 112, 552, 14, CN);
    tx(g, '37', 196, 552, 17, W, 'r');
    tx(g, 'TOTAL FUEL', 380, 552, 15, CN);
    tx(g, fu.toFixed(1), 612, 552, 21, fu < 12 ? AM : W, 'r');
    tx(g, 'KGS X 1000', 612, 526, 12, CN, 'r');
    tx(g, 'GR WT', 20, 586, 14, CN);
    tx(g, (201.6 + fu).toFixed(1), 146, 586, 17, W, 'r');
    tx(g, 'SAT', 216, 586, 14, CN);
    tx(g, (tat - 6 < 0 ? '-' : '+') + Math.abs(tat - Math.round((D.kt / 100) ** 2 * 1.1)) + '~C', 262, 586, 17, W);
    tx(g, 'FUEL TEMP', 380, 586, 15, CN);
    tx(g, '+' + (12 - Math.round((D.alt || 0) / 6000)) + '~C', 612, 586, 18, W, 'r');
  };
  const drawLow = (D) => {
    const g = start(Pit.low),
      Q = [84, 196, 444, 556];
    if (EN[0].n2 === undefined) follow(D);
    /* a pointer beside a thin scale */
    const pt = (x, y, h, k, s, c, L = []) => {
      ln(g, [x + 14, y, x + 14, y + h], W, 2.4);
      for (const [a, b, l] of L) ln(g, [x + 14, y + h * (1 - a), x + 14, y + h * (1 - b)], l, 4.4);
      const yy = y + h * (1 - clamp(k, 0, 1));
      poly(g, [x + 16, yy, x + 29, yy - 7, x + 29, yy + 7], null, c, 2.4);
      tx(g, s, x + 6, y + h / 2, 17, c, 'r');
    };
    D.eng.forEach((e, i) => {
      const c = col(e) === RD ? W : col(e),
        q = EN[i],
        x = Q[i],
        z = e.lost;
      tape(g, x, 14, 82, z ? 0 : q.n2 / 1.15, z ? 'XX' : (q.n2 * 100).toFixed(1), c, [[0.985, RD, 13]], { w: 74 });
      tape(g, x, 146, 82, z ? 0 : q.n3 / 1.15, z ? 'XX' : (q.n3 * 100).toFixed(1), c, [[0.985, RD, 13]], { w: 74 });
      ln(g, [x - 37, 280, x + 37, 280, x + 37, 307, x - 37, 307, x - 37, 280], c === W ? '#d9d9e2' : c, 2.4);
      tx(g, z ? 'XX' : q.ff.toFixed(1), x + 32, 294, 18, c, 'r');
      const op = z ? 0 : q.op;
      pt(x, 330, 74, op / 80, Math.round(op), op < 22 ? (op < 12 ? RD : AM) : W, [
        [0, 0.16, RD],
        [0.16, 0.28, AM],
      ]);
      pt(x, 424, 74, q.ot / 180, z ? 'XX' : Math.round(q.ot), W, [
        [0.93, 1, RD],
        [0.86, 0.93, AM],
      ]);
      tx(g, z ? 'XX' : q.oq.toFixed(0), x + 18, 530, 18, q.oq < 5 ? AM : W, 'r');
      pt(x, 556, 66, q.vb / 5, z ? 'XX' : q.vb.toFixed(1), q.vb > 2.6 ? AM : W);
    });
    for (const [s, y] of [
      ['N2', 86],
      ['N3', 218],
      ['FF', 294],
      ['OIL PRESS', 366],
      ['OIL TEMP', 460],
      ['OIL QTY', 530],
      ['VIB', 588],
    ])
      tx(g, s, 320, y, 17, CN, 'c');
  };
  Pit.drawTop = drawTop;
  Pit.drawLow = drawLow;
  /* one call, one picture. The page of the engines, the page below it and the small screens (radios, counters, flight computers) take turns */
  let en = 0;
  Pit.eL = 0;
  Pit.drawEIC = (c, D) => {
    const k = ++en % 4;
    if (k & 1 && Pd.lc && Pd.liveDraw(D)) {
      Pit.eL = 2;
      return;
    }
    Pit.eL = k === 2 ? 1 : 0;
    if (Pit.eL) drawLow(D);
    else drawTop(D);
  };
}
