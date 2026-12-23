/* The aisle stand of the 747-400: engine screen and flight computers, thrust levers, fuel switches, radios, trim, transponder. And the small live screens on it. */
{
  const X = 0.53,
    { at, I, Mo, Pic, word } = Kt,
    { FA, FS } = Pd,
    mm = (F, x, y, z = 0, rx = 0, ry = 0, rz = 0) => F.clone().multiply(at(x / 1000, -y / 1000, z / 1000, rx, ry, rz)),
    box = (w, h, d, r, k, M, n = 3) => Kt.put(Dk.rb(w, h, d, r, n), k, M);
  const dial = (m, x, y, d, L, h = 2.5, t = 2.4) => {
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
        0.45,
      );
      if (s) m.t(s, x + c * r2, y + k * r2, h, { a: c > 0.3 ? 'l' : c < -0.3 ? 'r' : 'c' });
    }
  };
  /* ---------- small live screens: one canvas for flight computers, radios, clocks, windows of the autopilot panel ---------- */
  const LW = 1024,
    LH = 1024,
    uv = (x, y, w, h) => [x / LW, 1 - (y + h) / LH, (x + w) / LW, 1 - y / LH],
    RG = {
      cl: [0, 0, 508, 372],
      cr: [512, 0, 508, 372],
      cc: [0, 376, 508, 372],
      spd: [512, 376, 250, 85],
      hdg: [768, 376, 250, 85],
      vs: [512, 465, 250, 76],
      alt2: [768, 465, 250, 69],
      alt: [512, 545, 206, 64],
      gmt: [724, 545, 214, 60],
      et: [724, 610, 170, 60],
      xp: [512, 614, 190, 60],
      r0: [0, 752, 336, 76],
      r1: [340, 752, 336, 76],
      r2: [680, 752, 336, 76],
      r3: [0, 832, 336, 76],
      r4: [340, 832, 336, 76],
      r5: [680, 832, 336, 76],
    };
  Pd.lv = {};
  for (const k in RG) Pd.lv[k] = uv(...RG[k]);
  Pd.lv.clk = [Pd.lv.gmt, Pd.lv.et];
  Pd.live0 = () => {
    const c = (Pd.lc = document.createElement('canvas'));
    c.width = LW;
    c.height = LH;
    const g = (Pd.lg = c.getContext('2d'));
    g.fillStyle = '#000';
    g.fillRect(0, 0, LW, LH);
    const t = (Pd.lt = new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    Kt.uM.value = t;
  };
  const inR = (k, f) => {
    const g = Pd.lg,
      [x, y, w, h] = RG[k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    f(g, w, h);
    g.restore();
  };
  /* counters with figures on turning drums. v: the number, n: how many drums */
  const drums = (g, w, h, v, n, o = {}) => {
    const cw = o.cw ?? 47,
      x0 = (o.x ?? w / 2) - (n * cw) / 2,
      H = h * 0.62,
      y0 = h * 0.24;
    let a = Math.abs(v);
    const st = o.step ?? 1;
    for (let i = n - 1; i >= 0; i--) {
      const p = 10 ** (n - 1 - i),
        d = a / p;
      let q = d % 10;
      /* a drum turns only while the one to its right goes through nine to nought */
      if (p > st) {
        const lo = (a % p) / p,
          t = 1 - st / p;
        q = Math.floor(q) + Math.max(0, (lo - t) / (1 - t));
      }
      const x = x0 + i * cw;
      g.save();
      g.beginPath();
      g.rect(x, y0, cw - 3, H);
      g.clip();
      const f = g.createLinearGradient(0, y0, 0, y0 + H);
      f.addColorStop(0, '#0a0a0a');
      f.addColorStop(0.5, '#1c1c1e');
      f.addColorStop(1, '#080808');
      g.fillStyle = f;
      g.fillRect(x, y0, cw, H);
      const b = Math.floor(q),
        r = q - b,
        zh = H * 0.72;
      for (let j = -1; j < 3; j++) {
        const y = y0 + H * 0.56 + (r - j) * H * 1.02,
          c = 1 - Math.min(1, Math.abs(r - j) * 0.7);
        if (y < y0 - zh || y > y0 + H + zh) continue;
        word(g, String((b + j + 10) % 10), x + (cw - 3) / 2, y, zh, {
          w: 13,
          c: `rgba(255,248,232,${0.25 + 0.75 * c})`,
        });
      }
      g.restore();
    }
  };
  Pd.drums = drums;
  /* seven-bar red figures of the radios */
  const SG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd'];
  const seg = (g, s, x, y, h, c) => {
    const w = h * 0.52,
      t = h * 0.13;
    g.strokeStyle = c;
    g.lineWidth = t;
    g.lineCap = 'round';
    for (const ch of s) {
      if (ch === '.') {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x - h * 0.02, y + h, t * 0.7, 0, TAU);
        g.fill();
        x += h * 0.14;
        continue;
      }
      if (ch !== ' ')
        for (const k of ch === '-' ? 'g' : SG[+ch]) {
          const P = {
              a: [0, 0, 1, 0],
              b: [1, 0, 1, 0.5],
              c: [1, 0.5, 1, 1],
              d: [0, 1, 1, 1],
              e: [0, 0.5, 0, 1],
              f: [0, 0, 0, 0.5],
              g: [0, 0.5, 1, 0.5],
            }[k],
            e = t * 0.75,
            vx = P[0] === P[2],
            sk = (yy) => (1 - yy) * h * 0.08;
          g.beginPath();
          g.moveTo(x + P[0] * w + sk(P[1]) + (vx ? 0 : e), y + P[1] * h + (vx ? e : 0));
          g.lineTo(x + P[2] * w + sk(P[3]) - (vx ? 0 : e), y + P[3] * h - (vx ? e : 0));
          g.stroke();
        }
      x += w + h * 0.27;
    }
  };
  /* a page of a flight computer: 24 columns, 14 rows of green letters */
  const page = (k, L) =>
    inR(k, (g, w, h) => {
      const cw = (w - 44) / 24,
        rh = (h - 30) / 14;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      for (const [r, s, a, sm, col] of L) {
        g.font = `${sm ? 400 : 700} ${sm ? 17 : 23}px B612,Consolas,monospace`;
        g.fillStyle = col || '#4dff7c';
        const n = s.length,
          x = a === 'r' ? 24 - n : a === 'c' ? (24 - n) / 2 : a || 0;
        for (let i = 0; i < n; i++) if (s[i] !== ' ') g.fillText(s[i], 22 + (x + i + 0.5) * cw, 15 + (r + 0.5) * rh);
      }
    });
  const f3 = (v) => String(Math.round(((v % 360) + 360) % 360) || 360).padStart(3, '0');
  let lT = -9,
    lk = '',
    roll = { spd: 250, hdg: 0, alt: 5000 };
  /* about once a second, and while a counter is turning */
  Pd.liveDraw = (D) => {
    const t = G.t,
      sel = Pd.sel(D),
      far =
        Math.abs(roll.spd - sel.spd) > 0.02 || Math.abs(roll.alt - sel.alt) > 1 || Math.abs(roll.hdg - sel.hdg) > 0.02,
      due = t - lT > 1 || t < lT,
      alt = Math.max(0, D.alt || 0);
    if (!due && !(far && t - lT > 0.05) && !(t - lT > 0.2 && Math.abs(alt - (Pd.la ?? -99)) > 4)) return 0;
    const dt = clamp(t - lT, 0, 0.2);
    const go = (k, v, r) => {
      const d = v - roll[k];
      roll[k] = Math.abs(d) < 0.02 ? v : roll[k] + clamp(d, -r * dt - Math.abs(d) * 0.1, r * dt + Math.abs(d) * 0.1);
    };
    if (Pd.cold || Math.abs(dt) > 5) Object.assign(roll, sel);
    go('spd', sel.spd, 12);
    let q = sel.hdg - roll.hdg;
    if (q > 180) roll.hdg += 360;
    else if (q < -180) roll.hdg -= 360;
    go('hdg', sel.hdg, 40);
    go('alt', sel.alt, 900);
    lT = t;
    Pd.la = alt;
    inR('spd', (g, w, h) => drums(g, w, h, roll.spd, 3));
    inR('hdg', (g, w, h) => drums(g, w, h, ((roll.hdg % 360) + 360) % 360, 3));
    inR('alt2', (g, w, h) => drums(g, w, h, roll.alt, 5, { cw: 38, step: 100 }));
    inR('vs', (g, w, h) => {
      /* the window is shut unless a rate of climb is being held */
      g.fillStyle = '#0d0d0e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#161618';
        g.fillRect(20 + i * 43, h * 0.24, 40, h * 0.62);
        g.strokeStyle = '#2a2a2c';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(20 + i * 43, h * 0.55);
        g.lineTo(60 + i * 43, h * 0.55);
        g.stroke();
      }
    });
    inR('alt', (g, w, h) => {
      const a = alt;
      drums(g, w, h * 1.12, a, 5, { cw: 40, step: 20 });
      if (a < 10000) {
        g.fillStyle = '#cfd34a';
        for (let i = 0; i < 6; i++) {
          g.save();
          g.beginPath();
          g.rect(4, h * 0.27, 35, h * 0.69);
          g.clip();
          g.translate(4 + i * 14 - 20, 0);
          g.beginPath();
          g.moveTo(0, h);
          g.lineTo(7, h);
          g.lineTo(27, 0);
          g.lineTo(20, 0);
          g.fill();
          g.restore();
        }
      }
    });
    const z = new Date(),
      p2 = (v) => String(v).padStart(2, '0');
    inR('gmt', (g, w, h) => seg(g, p2(z.getUTCHours()) + ' ' + p2(z.getUTCMinutes()), 26, 9, h - 20, '#ffa63d'));
    inR('et', (g, w, h) =>
      seg(g, p2(((t / 3600) | 0) % 100) + ' ' + p2(((t / 60) | 0) % 60), 14, 11, h - 24, '#ffa63d'),
    );
    if (due) {
      inR('xp', (g, w, h) => seg(g, D.msg?.some((m) => m[1] > 1) ? '7700' : '2747', 16, 10, h - 20, '#ff4a38'));
      const F = ['118.100', '121.700', '126.000', '128.800', '131.450', '121.500'];
      F.forEach((f, i) => inR('r' + i, (g, w, h) => seg(g, f, 34, 14, h - 30, i & 1 ? '#ff6a4a' : '#ff4030')));
      Pd.pages(D);
    }
    Pd.lt.needsUpdate = !0;
    return 1;
  };
  /* what the autopilot panel has been set to: the next beacon, its height, the speed for it */
  const SL = { spd: 250, hdg: 0, alt: 5000 };
  Pd.sel = (D) => {
    SL.spd = D.vref || (D.flap > 0.05 ? 180 : 250);
    let h = D.hdg;
    if (D.wp) h = (Math.atan2(D.wp[0] - D.x, -(D.wp[1] - D.z)) / DEG + 360) % 360;
    SL.hdg = D.wp ? Math.round(h) % 360 : (Pd.kh ??= Math.round(D.hdg) % 360);
    SL.alt = D.ils ? 3000 : Math.max(1000, Math.round((D.alt || 0) / 1000) * 1000);
    if (Pd.ka !== undefined && Math.abs(Pd.ka - (D.alt || 0)) < 900 && !D.ils) SL.alt = Pd.ka;
    Pd.ka = SL.alt;
    return SL;
  };
  Pd.pages = (D) => {
    const nm =
        ((D.wpn || '') + '')
          .replace(/[^\x20-\x7e]/g, '')
          .toUpperCase()
          .slice(0, 10) || 'WPT01',
      nd = D.wpd ? D.wpd / 1852 : 0,
      gs = Math.max(60, D.kt || 0),
      min = (nd / gs) * 60,
      z = new Date(Date.now() + min * 6e4),
      ti = String(z.getUTCHours()).padStart(2, '0') + String(z.getUTCMinutes()).padStart(2, '0') + 'Z',
      fu = Pd.fuel(D);
    page('cl', [
      [0, 'SAKURA747 PROGRESS', 1],
      [0, '1/2', 'r', 1],
      [1, 'LAST', 1, 1],
      [1, 'ALT', 9, 1],
      [1, 'ATA', 15, 1],
      [1, 'FUEL', 'r', 1],
      [2, 'RJTT', 0],
      [2, String(Math.round((D.alt || 0) / 100) * 100), 8],
      [3, 'TO', 1, 1],
      [3, 'DTG', 9, 1],
      [3, 'ETA', 15, 1],
      [4, nm, 0, 0, '#ff7cff'],
      [4, nd.toFixed(nd < 10 ? 1 : 0), 9],
      [4, ti, 14],
      [4, fu.toFixed(1), 'r'],
      [5, 'NEXT', 1, 1],
      [6, 'RJTT', 0],
      [6, (nd + 9).toFixed(0), 9],
      [6, fu > 1 ? (fu - 0.9).toFixed(1) : '0.0', 'r'],
      [7, 'DEST', 1, 1],
      [8, 'RJTT', 0],
      [8, (nd + 14).toFixed(0), 9],
      [9, 'SEL SPD', 1, 1],
      [9, 'TO T/D', 'r', 1],
      [10, String(Pd.sel(D).spd), 0],
      [11, '-'.repeat(24), 0, 1],
      [12, '<POS REPORT', 0],
      [12, 'POS REF>', 'r'],
    ]);
    page('cr', [
      [0, 'ACT RTE 1 LEGS', 'c'],
      [0, '1/2', 'r', 1],
      [1, f3(Pd.sel(D).hdg) + '°', 1, 1],
      [1, nd.toFixed(1) + 'NM', 10, 1],
      [2, nm, 0, 0, '#ff7cff'],
      [2, Pd.sel(D).spd + '/' + String(Pd.sel(D).alt).padStart(5), 'r'],
      [3, '157°', 1, 1],
      [3, '4.2NM', 10, 1],
      [4, 'CI34R', 0],
      [4, '180/ 3000', 'r'],
      [5, '337°', 1, 1],
      [5, '3.1NM', 10, 1],
      [6, 'FI34R', 0],
      [6, '160/ 1600', 'r'],
      [7, '337°', 1, 1],
      [7, '5.0NM', 10, 1],
      [8, 'RW34R', 0],
      [8, '148/   60', 'r'],
      [11, '-'.repeat(24), 0, 1],
      [12, '<RTE 2 LEGS', 0],
      [12, 'RTE DATA>', 'r'],
    ]);
    page('cc', [
      [0, 'MENU', 'c'],
      [2, '<FMC', 0],
      [2, 'EFIS CP', 12, 1],
      [2, 'SELECT>', 'r'],
      [4, '<ACARS', 0],
      [4, 'EICAS CP', 11, 1],
      [4, 'SELECT>', 'r'],
      [6, '<SAT', 0],
      [8, '<ACMS', 0],
      [10, '<CMC', 0],
      [12, 'MEMORY>', 'r'],
    ]);
  };
  /* tonnes left, as the engine screen shows it too */
  Pd.fuel = (D) => (typeof Fu !== 'undefined' && Fu.level ? Fu.level() * 163.4 : (D.fuel ?? 97.4));
  /* ---------- a flight computer: 146 x 229 ---------- */
  const cdu = (R, F, x, y, k, z = 4) => {
    const o = new THREE.Group();
    mm(F, x, y, z).decompose(o.position, o.quaternion, o.scale);
    R.add(o);
    const b = Kt.b;
    Kt.b = Kt.bone(o);
    const m = new Mo(at(), -73, -114.5, 146, 229, { d: 5, z: 0, s: 3.6, like: Pd.cd });
    Pd.cd ||= m;
    m.dz([
      [6, 6],
      [140, 6],
      [6, 223],
      [140, 223],
    ]);
    /* the screen under its hood */
    m.shr(20, 13, 106, 80, 0.7, 3);
    m.fill(18, 11, 110, 84, '#0b0b0c', 9);
    const g = m.at(73, 53);
    Kt.plate(g, -0.056, 0.0412, 0.056, 0.0438, 0, 0.0036, I.bs);
    Kt.plate(g, -0.056, -0.0436, 0.056, -0.0412, 0, 0.0018, I.bs);
    for (const s of [-1, 1])
      Kt.plate(g, s < 0 ? -0.0575 : 0.0545, -0.0436, s < 0 ? -0.0545 : 0.0575, 0.0438, 0, 0.0024, I.bs);
    m.live(73, 53, 104, 78, Pd.lv[k], 0.4);
    const K = (a, c, w, h, L, zt = 2.7, col) => {
      m.fill(a - w / 2, c - h / 2, w, h, col || '#29231e', 0.8);
      L.forEach((s, i) => m.t(s, a, c + (i - (L.length - 1) / 2) * zt * 1.28, zt, { w: 14, k: 0.86 }));
      m.key(a, c, w, h, 2.6, I.bd);
    };
    for (let i = 0; i < 6; i++)
      for (const s of [0, 1]) {
        const a = s ? 137 : 9,
          c = 27 + i * 11.6;
        m.fill(a - 4.5, c - 2.9, 9, 5.8, '#29231e', 0.6);
        m.line(
          [
            [a - 2.4, c],
            [a + 2.4, c],
          ],
          0.8,
        );
        m.key(a, c, 9, 5.8, 2.6, I.bd);
      }
    [
      ['INIT', 'REF'],
      ['RTE'],
      ['DEP', 'ARR'],
      ['ATC'],
      ['VNAV'],
      ['FIX'],
      ['LEGS'],
      ['HOLD'],
      ['FMC', 'COMM'],
      ['PROG'],
    ].forEach((s, i) => K(20 + (i % 5) * 21, 108 + ((i / 5) | 0) * 14, 18.5, 11.4, s));
    K(130, 122, 18, 11.4, ['EXEC']);
    m.lit(130, 112.6, 11, 1.8, 0, (g, w, h) => {
      g.fillStyle = '#6b5a1c';
      g.fillRect(0, 0, w, h);
    });
    K(20, 136, 18.5, 11.4, ['MENU']);
    K(41, 136, 18.5, 11.4, ['NAV', 'RAD']);
    K(20, 150, 18.5, 11.4, ['PREV', 'PAGE']);
    K(41, 150, 18.5, 11.4, ['NEXT', 'PAGE']);
    m.rd(133, 100, 9, { h: 8, n: 12, a: 40 });
    m.t('BRT', 121, 100, 2.3);
    '123456789.0±'.split('').forEach((c, i) => {
      const a = 14 + (i % 3) * 16.4,
        d = 166 + ((i / 3) | 0) * 14.4;
      m.dr((g) => {
        g.fillStyle = '#29231e';
        g.beginPath();
        g.arc(a, d, 6, 0, TAU);
        g.fill();
      });
      c === '±'
        ? m.t('+/-', a, d, 3.2)
        : c === '.'
          ? m.fill(a - 0.8, d + 0.4, 1.6, 1.6, '#ebe6d8', 0.8)
          : m.t(c, a, d, 5, { w: 14 });
      const M = m.at(a, d);
      Kt.turn(
        M,
        [
          [0.0062, 0],
          [0.006, 0.002],
          [0.0055, 0.0026],
        ],
        20,
        I.bd,
      );
      Kt.disc(M, 0.0055, 0.0026, { ...I.bd, c: [1, 1, 1], e: 1 }, m.p.uv(a - 5.5, d - 5.5, 11, 11), 20);
    });
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      .split('')
      .forEach((c, i) => K(66 + (i % 5) * 16.2, 136 + ((i / 5) | 0) * 14.4, 12.6, 11.4, [c], 5));
    K(82.2, 208, 12.6, 11.4, ['SP']);
    K(98.4, 208, 12.6, 11.4, ['DEL']);
    K(114.6, 208, 12.6, 11.4, ['/'], 5);
    K(130.8, 208, 12.6, 11.4, ['CLR']);
    Kt.b = b;
    /* its box below */
    const c = Kt.b;
    Kt.b = Kt.b;
    Kt.b = c;
    return o;
  };
  /* ---------- radio and audio panel: 156 x 135 ---------- */
  const radio = (F, x, y, n) => {
    const m = new Mo(F, x, y, 156, 135, { s: 3.2, d: 4, like: Pd.rad });
    Pd.rad ||= m;
    m.dz([
      [6, 6],
      [150, 6],
      [6, 129],
      [150, 129],
      [6, 48],
      [150, 48],
    ]);
    m.line(
      [
        [3, 48],
        [153, 48],
      ],
      0.35,
      'rgba(0,0,0,.55)',
    );
    m.t('ACTIVE', 36, 6, 2.5).t('STANDBY', 92, 6, 2.5);
    for (const [a, k] of [
      [36, n * 2],
      [92, n * 2 + 1],
    ]) {
      m.win(a, 15, 42, 10.5, 3, { rk: I.bs, rim: 1.2 });
      m.live(a, 15, 42, 9.5, Pd.lv['r' + k]);
    }
    m.pb(64, 15, 6);
    m.line(
      [
        [58.5, 15],
        [61, 15],
      ],
      0.5,
    ).line(
      [
        [67, 15],
        [69.5, 15],
      ],
      0.5,
    );
    ['VHF L', 'VHF C', 'VHF R', 'HF L', 'AM', 'HF R'].forEach((s, i) => {
      const a = 22 + (i % 3) * 17,
        c = 28.5 + ((i / 3) | 0) * 11;
      m.fill(a - 7.4, c - 4.5, 14.8, 9, '#1a1a1c', 0.8);
      m.t(s, a, c - 0.6, 2.4, { k: 0.88 });
      m.key(a, c, 14.8, 9, 2.2);
    });
    m.fill(72, 35, 14, 9, '#1a1a1c', 0.8).t('OFF', 79, 39, 2.5).key(79, 39.5, 14, 9, 2.2);
    m.t('HF SENS', 102, 27, 2.1).rd(102, 37, 9.5, { h: 8, a: 20 });
    m.rd(132, 31, 25, { h: 11, n: 20, two: 1.1, mark: 0 });
    /* transmit on, listen to */
    const A = ['VHF L', 'VHF C', 'VHF R', 'FLT', 'CAB', 'PA'],
      B = ['HF L', 'HF R', 'SAT L', 'SAT R', 'INT', 'SPKR'];
    [A, B].forEach((L, r) =>
      L.forEach((s, i) => {
        const a = 17 + i * 24.4,
          c = 57 + r * 34;
        m.fill(a - 8.6, c - 4.4, 17.2, 8.8, '#1a1a1c', 0.8);
        m.t(s, a, c - 1.2, 2.5, { k: 0.88 });
        if (!r && i === 0) m.fill(a - 4, c + 1.6, 8, 1.2, '#7fe08f', 0.4);
        else m.fill(a - 4, c + 1.6, 8, 1.2, '#2c2c2e', 0.4);
        if (r < 1 || i < 4) m.key(a, c, 17.2, 8.8, 2.2);
        m.rd(a, c + 14.5, 10.5, { h: 9, n: 14, a: ((i * 67 + r * 40) % 150) - 60, skirt: 1, sk: I.bk });
      }),
    );
    m.t('R/T', 14, 111, 2.3).tog(14, 120, 'm', { r: 5, l: 12 }).t('INT', 14, 129, 2.3);
    for (const [a, L] of [
      [
        46,
        [
          [-60, 'VOR L'],
          [0, ''],
          [60, 'ADF L'],
        ],
      ],
      [
        86,
        [
          [-60, 'V'],
          [0, 'B'],
          [60, 'R'],
        ],
      ],
      [
        126,
        [
          [-60, 'APP L'],
          [0, 'C'],
          [60, 'MKR'],
        ],
      ],
    ]) {
      dial(m, a, 123, 13, L, 2.1, 1.6);
      m.rd(a, 123, 13, { h: 9, n: 14 });
    }
    return m;
  };
  /* ================= the whole stand ================= */
  Pd.stand = (R) => {
    /* bodies. The slope in front carries the screen, the quadrant follows, then the flat part with the radios */
    const PB = Kt.ink('#6d6155', 0.64, 0, 0.5);
    const W = 0.274,
      fa = (y, z) => [
        -0.787 + y * Math.cos(0.93) + z * Math.sin(0.93),
        -0.782 - y * Math.sin(0.93) + z * Math.cos(0.93),
      ];
    {
      const a = fa(0.129, -0.002),
        b = fa(-0.132, -0.002),
        s = new THREE.Shape();
      s.moveTo(a[1], -1.36);
      s.lineTo(a[1], a[0] - 0.012);
      s.lineTo(a[1] + 0.004, a[0]);
      s.lineTo(b[1], b[0]);
      s.lineTo(-0.655, -0.895);
      s.lineTo(-0.34, -0.895);
      s.lineTo(-0.34, -1.36);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: W * 2, bevelEnabled: !1 });
      g.rotateY(-Math.PI / 2);
      g.translate(X + W, 0, 0);
      Kt.put(g, PB);
      Kt.quad(FA, -W, -0.132, W, 0.129, 0.0002, I.gap, null, 0.04);
    }
    /* lower engine screen sits in the middle (made with the others), a flight computer on either side */
    for (const s of [-1, 1]) {
      const o = cdu(R, FA, s * 195, 0, s < 0 ? 'cl' : 'cr');
      Pit.off.push(o);
      const b = Kt.b;
      Kt.b = Kt.b;
      box(0.136, 0.216, 0.03, 0.004, I.gap, mm(FA, s * 195, 0, -16));
      Kt.b = b;
      Kt.plate(FA, s < 0 ? -W : 0.2695, -0.13, s < 0 ? -0.2695 : W, 0.127, 0, 0.006, PB);
    }
    Kt.plate(FA, -W, 0.1195, W, 0.129, 0, 0.006, PB);
    Kt.plate(FA, -W, -0.132, W, -0.1215, 0, 0.006, PB);
    Pd.quad(R, PB);
    /* the flat part */
    const L = 0.445;
    box(0.532, 0.53, L + 0.02, 0.014, PB, at(X, -0.8265 - 0.265, -0.33 + L / 2));
    Kt.quad(FS, -0.25, -L + 0.006, 0.25, -0.004, 0.0035, I.gap, null, 0.04);
    for (const s of [-1, 1]) Kt.plate(FS, s < 0 ? -0.262 : 0.2395, -L, s < 0 ? -0.2395 : 0.262, 0, 0.002, 0.0055, PB);
    Kt.plate(FS, -0.262, -L, 0.262, -L + 0.008, 0.002, 0.0055, PB);
    radio(FS, -238, 4, 0);
    radio(FS, 82, 4, 1);
    radio(FS, -238, 141, 2);
    Pd.mids(R);
  };
  /* radar, third computer, trim, printer; transponder; signs, autobrakes, evacuation */
  Pd.mids = (R) => {
    {
      const m = new Mo(FS, -80, 4, 160, 48, { s: 3, d: 4 });
      m.dz([
        [6, 6],
        [154, 6],
        [6, 42],
        [154, 42],
      ]);
      m.t('WX RADAR', 80, 6, 2.6);
      for (const [a, t, L, q] of [
        [
          28,
          'TILT',
          [
            [-90, 'DN'],
            [0, '0'],
            [90, 'UP'],
          ],
          -15,
        ],
        [
          132,
          'GAIN',
          [
            [-120, 'MIN'],
            [0, ''],
            [120, 'MAX'],
          ],
          30,
        ],
      ]) {
        dial(m, a, 27, 15, L, 2.2);
        m.rd(a, 27, 15, { h: 13, n: 16, a: q, skirt: 1 });
        m.t(t, a, 43, 2.4);
      }
      ['TFR', 'WX', 'WX+T', 'MAP', 'GC', 'TEST'].forEach((s, i) => {
        const a = 62 + (i % 3) * 18,
          c = 19 + ((i / 3) | 0) * 14;
        m.fill(a - 7.6, c - 5, 15.2, 10, '#1a1a1c', 0.8)
          .t(s, a, c, 2.7, { k: 0.9 })
          .key(a, c, 15.2, 10, 2.4);
      });
    }
    cdu(R, FS, 0, 170, 'cc', 3);
    {
      /* rudder and aileron trim */
      const m = new Mo(FS, -80, 287, 160, 92, { s: 3, d: 4 });
      m.dz([
        [6, 6],
        [154, 6],
        [6, 86],
        [154, 86],
      ]);
      m.t('RUDDER TRIM', 104, 7, 2.9);
      m.fill(60, 13, 88, 9, '#0b0b0b', 1);
      for (let i = -15; i <= 15; i++)
        m.line(
          [
            [104 + i * 2.7, 13.6],
            [104 + i * 2.7, i % 5 ? 16 : 18],
          ],
          i % 5 ? 0.35 : 0.6,
        );
      for (const [a, s] of [
        [-15, '15'],
        [-10, '10'],
        [-5, '5'],
        [0, '0'],
        [5, '5'],
        [10, '10'],
        [15, '15'],
      ])
        m.t(s, 104 + a * 2.7, 20, 1.9);
      Pd.rtr = new THREE.Group();
      m.at(104, 14.5, 0.4).decompose(Pd.rtr.position, Pd.rtr.quaternion, Pd.rtr.scale);
      Pd.rtr.userData.x0 = Pd.rtr.position.x;
      R.add(Pd.rtr);
      {
        const b = Kt.b;
        Kt.b = Kt.bone(Pd.rtr);
        Kt.put(
          new THREE.CircleGeometry(0.0022, 3, -Math.PI / 2),
          Kt.ink('#ffb648', 0.5, 0, 0, 1),
          at(0, -0.0008, 0.0003),
        );
        Kt.b = b;
      }
      m.t('NOSE', 74, 36, 2.5).t('LEFT', 74, 40.6, 2.5).t('NOSE', 142, 36, 2.5).t('RIGHT', 142, 40.6, 2.5);
      m.line(
        [
          [79, 48],
          [76, 52],
          [80, 55],
        ],
        0.7,
      ).line(
        [
          [137, 48],
          [140, 52],
          [136, 55],
        ],
        0.7,
      );
      m.rd(108, 51, 41, { h: 17, n: 30, kd: 0.06, mark: 0 });
      Kt.plate(m.at(108, 51), -0.0195, -0.0042, 0.0195, 0.0042, 0.017, 0.012, I.iv, null, 0.0015);
      Kt.quad(m.at(108, 51), -0.0008, 0.002, 0.0008, 0.0195, 0.0172, I.bk);
      m.line(
        [
          [57, 26],
          [57, 82],
        ],
        0.6,
      );
      m.t('CTR', 74, 70, 2.5).sq(74, 80, 15, 12, [['CTR', 0, 3]], { sh: 2 });
      m.t('AILERON', 29, 12, 2.7).t('LEFT WING DN', 29, 22, 2.1).t('RIGHT WING DN', 29, 72, 2.1);
      m.dr((g) => {
        g.strokeStyle = '#ebe6d8';
        g.lineWidth = 0.6;
        for (const s of [0, Math.PI]) {
          g.beginPath();
          g.arc(29, 47, 19, s + 0.9, s + Math.PI - 0.9);
          g.stroke();
        }
      });
      for (const s of [-1, 1]) {
        m.shr(29 + s * 9 - 5, 38, 10, 18, 0.5, 2);
        box(0.0095, 0.018, 0.013, 0.003, I.iv, m.at(29 + s * 9, 47, 5));
      }
    }
    {
      /* printer: a slot with a tongue of paper */
      const m = new Mo(FS, -80, 381, 160, 58, { s: 3, d: 4 });
      m.dz([
        [6, 6],
        [154, 6],
        [6, 52],
        [154, 52],
      ]);
      m.t('DATA PRINTER', 80, 7, 2.7);
      m.shr(26, 13, 108, 9, 0.6, 2);
      m.fill(26, 13, 108, 9, '#050505', 1);
      const p = new Pic(94, 40, 3);
      Kt.clip(p, (g) => {
        p.flood('#e9e7df', 0.3, 0.3);
        [
          'ACARS  RJTT TOKYO INTL  INFO K',
          'WIND 330/08  VIS 10KM  FEW030',
          'TEMP 11  DP 02  QNH 1013',
          'ARR RWY 34R 34L  DEP RWY 05',
          'SAKURA747  GATE 107  SPOT 14',
        ].forEach((s, i) => word(g, s, 5, 6 + i * 6, 2.3, { a: 'l', c: '#23262a', w: 12, k: 0.8 }));
      });
      const M = m.at(80, 17.5, 1);
      Kt.sheet(
        (u, v) => [(u - 0.5) * 0.094, -v * 0.036, Math.sin(v * 2.3) * 0.012 - v * 0.004],
        4,
        10,
        { ...I.pap, c: [1, 1, 1] },
        [p.uv()[0], p.uv()[3], p.uv()[2], p.uv()[1]],
        M,
      );
      ['SLEW', 'RESET', 'TEST', 'MSG', 'FAIL', 'PAPER'].forEach((s, i) => {
        const a = 20 + i * 24;
        m.t(s, a, 34, 2.1);
        i < 3
          ? m.pb(a, 43, 9)
          : m
              .fill(a - 7, 39, 14, 8, '#17171a', 0.8)
              .t(s, a, 43, 2.4, { c: i === 3 ? '#4a6f9c' : '#8a6420' })
              .key(a, 43, 14, 8, 1.6);
      });
    }
    {
      /* transponder and TCAS */
      const m = new Mo(FS, 82, 141, 156, 74, { s: 3, d: 4 });
      m.dz([
        [6, 6],
        [150, 6],
        [6, 68],
        [150, 68],
      ]);
      m.t('ATC', 78, 6, 3);
      m.win(78, 17, 40, 12, 3, { rk: I.bs, rim: 1.2 });
      m.live(78, 17, 39, 11, Pd.lv.xp);
      dial(
        m,
        26,
        26,
        16,
        [
          [-60, 'L'],
          [60, 'R'],
        ],
        2.4,
      );
      m.t('XPNDR', 26, 9, 2.4).sel(26, 26, -60, 16);
      dial(
        m,
        128,
        26,
        16,
        [
          [-60, 'ABS', 0],
          [0, 'N'],
          [60, 'REL', 0],
        ],
        2.2,
      );
      m.sel(128, 26, 0, 16);
      m.rd(62, 40, 16, { h: 9, n: 16, two: 1, mark: 0 }).rd(94, 40, 16, { h: 9, n: 16, two: 1, mark: 0 });
      m.t('IDENT', 78, 56, 2.3).pb(78, 64, 8);
      dial(
        m,
        30,
        60,
        13,
        [
          [-85, 'STBY'],
          [-40, 'ALT OFF'],
          [40, 'XPNDR'],
          [85, 'TA/RA'],
        ],
        1.9,
        1.6,
      );
      m.sel(30, 60, 85, 13);
      dial(
        m,
        126,
        60,
        13,
        [
          [-60, 'ABV'],
          [0, 'N'],
          [60, 'BLW'],
        ],
        2,
        1.6,
      );
      m.sel(126, 60, 0, 13);
      const q = new Mo(FS, 82, 217, 156, 61, { s: 3, d: 4 });
      q.dz([
        [6, 6],
        [150, 6],
        [6, 55],
        [150, 55],
      ]);
      q.t('FLT DECK DOOR', 40, 9, 2.6);
      dial(
        q,
        40,
        33,
        20,
        [
          [-60, 'UNLKD'],
          [0, 'AUTO'],
          [60, 'DENY'],
        ],
        2.3,
      );
      q.sel(40, 33, 0, 20);
      q.line(
        [
          [78, 6],
          [78, 54],
        ],
        0.5,
      );
      q.t('SELCAL', 117, 9, 2.6);
      ['VHF L', 'VHF C', 'VHF R', 'HF L', 'HF R', 'SAT'].forEach((s, i) => {
        const a = 97 + (i % 3) * 20,
          c = 23 + ((i / 3) | 0) * 18;
        q.fill(a - 8, c - 6, 16, 12, '#1a1a1c', 0.8)
          .t(s, a, c, 2.5, { k: 0.86 })
          .key(a, c, 16, 12, 2.4);
      });
    }
    {
      /* lights of the stand, observer's plugs, a stowage lid with its latch */
      const m = new Mo(FS, 82, 280, 156, 159, { s: 2, d: 4 });
      m.dz([
        [6, 6],
        [150, 6],
        [6, 153],
        [150, 153],
      ]);
      m.t('CABIN READY', 78, 10, 2.4);
      ['FWD', 'UPR', 'AFT'].forEach((s, i) => {
        m.fill(42 + i * 25, 16, 22, 11, '#d9b52a', 1)
          .t(s, 53 + i * 25, 21.5, 3.4, { c: '#1d1705' })
          .key(53 + i * 25, 21.5, 22, 11, 2, Kt.ink('#a88a1c'));
      });
      m.frame(14, 38, 128, 108, 5, 0.5, 'rgba(0,0,0,.6)');
      m.frame(14.6, 38.6, 126.8, 106.8, 5, 0.35, 'rgba(255,238,212,.2)');
      m.t('STOWAGE', 78, 50, 3);
      m.t('MAX 1 KG', 78, 57, 2.2);
      const M = m.at(78, 124);
      Kt.turn(
        M,
        [
          [0.011, 0],
          [0.011, 0.0012],
          [0.0095, 0.002],
          [0, 0.002],
        ],
        26,
        I.st,
      );
      box(0.0052, 0.021, 0.006, 0.0018, I.ch, m.at(78, 124, 4.5, 0, 0, 0.5));
    }
    {
      /* signs and autobrakes */
      const m = new Mo(FS, -238, 278, 156, 92, { s: 3, d: 4 });
      m.dz([
        [6, 6],
        [150, 6],
        [6, 86],
        [150, 86],
      ]);
      m.t('AUTOBRAKES', 78, 8, 2.8);
      dial(
        m,
        78,
        33,
        22,
        [
          [-95, 'RTO'],
          [-60, 'OFF'],
          [-30, 'DISARM', 0],
          [0, '1'],
          [25, '2'],
          [50, '3'],
          [75, '4'],
          [100, 'MAX AUTO', 0],
        ],
        2.2,
      );
      m.sel(78, 33, 25, 22);
      for (const [a, t] of [
        [36, 'NO SMOKING'],
        [120, 'SEAT BELTS'],
      ]) {
        m.t(t, a, 50, 2.6);
        dial(
          m,
          a,
          71,
          20,
          [
            [-50, 'OFF'],
            [0, ''],
            [50, 'ON'],
          ],
          2.3,
        );
        m.t('AUTO', a, 55.4, 2.1);
        m.sel(a, 71, 50, 20);
      }
      m.sq(20, 24, 20, 18, [
        ['CREW', -0.4, 3],
        ['REST', 0.2, 3],
      ]);
      for (const a of [128, 143]) {
        m.sh(a, 24, 6, 0.6);
        Kt.turn(
          m.at(a, 24),
          [
            [0.0068, 0],
            [0.0068, 0.003],
            [0.0045, 0.0034],
            [0.0042, 0.0006],
          ],
          20,
          I.bk,
        );
      }
      m.t('JACK', 136, 35, 2);
      const e = new Mo(FS, -238, 372, 156, 67, { s: 3, d: 4 });
      e.dz([
        [6, 6],
        [150, 6],
        [6, 61],
        [150, 61],
      ]);
      e.fill(46, 6, 62, 13, '#c25a1c', 1).t('EVAC', 77, 10.6, 5.4, { w: 16 }).t('PRESS TO TEST', 77, 16.2, 1.7);
      e.frame(12, 22, 132, 38, 3, 0.8, '#c8432c');
      e.t('COMMAND', 34, 27, 2.5).t('ON', 17, 33, 2.4).t('ARM', 18, 43, 2.4).t('OFF', 18, 53, 2.4);
      e.shr(27, 32, 15, 23, 0.5, 3);
      box(0.014, 0.024, 0.017, 0.003, I.red, e.at(34, 43.5, 6));
      e.t('HORN', 77, 27, 2.5).t('SHUTOFF', 77, 31.5, 2.5).rd(77, 45, 14, { h: 12, n: 16, mark: 0 });
      e.t('PNEU', 122, 27, 2.3);
      Kt.turn(
        e.at(122, 44),
        [
          [0.0115, 0],
          [0.0115, 0.003],
          [0.0098, 0.0036],
          [0.0095, 0.0004],
          [0, 0.0004],
        ],
        26,
        I.bk,
      );
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * TAU,
          r = i ? 5 : 0;
        Kt.turn(
          e.at(122 + Math.cos(a) * r, 44 + Math.sin(a) * r),
          [
            [0.0011, 0.0004],
            [0.0009, 0.0018],
            [0, 0.0018],
          ],
          8,
          I.dm,
        );
      }
    }
  };
  /* ================= quadrant: speedbrake, thrust, flaps, fuel switches, trim ================= */
  Pd.quad = (R, PB) => {
    const py = -0.84,
      pz = -0.52,
      F = at(X, py, pz, -Math.PI / 2),
      QB = Kt.ink('#5f5348', 0.62, 0, 0.5);
    void F;
    /* a hump round the axle of the levers: three strips side by side, the middle one with four slots */
    const arc = (x0, x1, r, a0, a1, pic, k, n = 22) =>
      Kt.sheet(
        (u, v) => {
          const a = mix(a1, a0, v);
          return [X + mix(x0, x1, u), py + Math.cos(a) * r, pz + Math.sin(a) * r];
        },
        Math.max(2, Math.round((x1 - x0) / 0.02)),
        n,
        k,
        pic && pic.uv(),
      );
    const A0 = -1.18,
      A1 = 0.92;
    const strip = (x0, x1, r, f, s = 3) => {
      const p = new Pic((x1 - x0) * 1000, r * (A1 - A0) * 1000, s);
      Kt.clip(p, (g) => {
        p.flood(I.br.css, 1, 1);
        f?.(g, p.w, p.h, (a) => ((a - A0) / (A1 - A0)) * p.h);
      });
      arc(x0, x1, r, A0, A1, p, { ...I.br, c: [1, 1, 1] });
      for (const [x, n] of [
        [x0, -1],
        [x1, 1],
      ]) {
        /* cheeks */
        const o = [],
          q = [],
          J = [];
        o.push(X + x, py - 0.03, pz);
        q.push(n, 0, 0);
        for (let i = 0; i <= 20; i++) {
          const a = mix(A0, A1, i / 20);
          o.push(X + x, py + Math.cos(a) * r, pz + Math.sin(a) * r);
          q.push(n, 0, 0);
          if (i) n > 0 ? J.push(0, i + 1, i) : J.push(0, i, i + 1);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3));
        g.setIndex(J);
        Kt.put(g, I.br);
      }
      return p;
    };
    const slot = (g, x, y0, y1, w = 10) => {
      g.fillStyle = '#040302';
      g.beginPath();
      g.roundRect(x - w / 2, y0, w, y1 - y0, w / 2);
      g.fill();
      g.strokeStyle = 'rgba(255,240,215,.22)';
      g.lineWidth = 0.5;
      g.stroke();
    };
    const wd = (g, s, x, y, h, o) => word(g, s, x, y, h, o);
    strip(-0.112, 0.112, 0.1, (g, w, h, Y) => {
      for (let i = 0; i < 4; i++) slot(g, w / 2 - 78 + i * 52, Y(-0.72), Y(0.62), 15);
      for (const x of [w / 2 - 52, w / 2, w / 2 + 52])
        for (let i = 0; i <= 12; i++)
          ((g.fillStyle = '#ebe6d8'),
            g.fillRect(x - (i % 3 ? 2.5 : 4.5), Y(-0.55 + i * 0.085) - 0.25, i % 3 ? 5 : 9, 0.5));
      wd(g, 'IDLE', w / 2, Y(0.6), 2.8);
      wd(g, 'FULL', w / 2, Y(-0.68), 2.8);
    });
    /* speedbrake: left. DN and ARM aft... the lever goes back to raise the spoilers */
    strip(-0.232, -0.114, 0.092, (g, w, h, Y) => {
      slot(g, 86, Y(-0.8), Y(0.72), 9);
      wd(g, 'SPEEDBRAKE', 38, Y(-0.95), 3.2);
      for (const [a, s] of [
        [-0.42, 'DN'],
        [-0.27, 'ARM'],
        [0.2, 'FLIGHT DETENT'],
        [0.48, 'UP'],
      ]) {
        wd(g, s, 72, Y(a), 3, { a: 'r' });
        g.fillStyle = '#ebe6d8';
        g.fillRect(74.5, Y(a) - 0.3, 5, 0.6);
      }
    });
    /* flaps: right, with the gates one has to lift over */
    strip(0.114, 0.232, 0.092, (g, w, h, Y) => {
      slot(g, 86 - 0, Y(-0.85), Y(0.8), 9);
      wd(g, 'FLAP', 32, Y(-0.95), 3.2);
      for (let i = 0; i < 7; i++) {
        const a = mix(-0.45, 0.5, [0, 0.1, 0.24, 0.42, 0.62, 0.81, 1][i]);
        wd(g, ['UP', '1', '5', '10', '20', '25', '30'][i], 62, Y(a), 3.6, { a: 'r' });
        g.fillStyle = '#ebe6d8';
        g.fillRect(65, Y(a) - 0.3, 14, 0.6);
        g.fillStyle = '#040302';
        g.fillRect(82, Y(a) - 1.6, i === 1 || i === 4 ? 14 : 11, 3.2);
      }
    });
    /* outer rails with the stabiliser scales */
    const trim = new Pic(24, 96, 5);
    Kt.clip(trim, (g) => {
      g.fillStyle = '#0a0a0a';
      g.fillRect(-1, -1, 26, 98);
      g.fillStyle = '#2f9c46';
      g.fillRect(1.5, 32, 4, 30);
      wd(g, 'APL', 12, 4, 2.6);
      wd(g, 'NOSE', 12, 8, 2.6);
      wd(g, 'DN', 12, 12, 2.6);
      wd(g, 'UP', 12, 92, 2.6);
      for (let i = 0; i <= 14; i++) {
        const y = 17 + i * 5;
        g.fillStyle = '#ebe6d8';
        g.fillRect(6.5, y - 0.25, i % 2 ? 3 : 5, 0.5);
        if (i % 2 === 0) wd(g, String(i), 17, y, 3);
      }
    });
    Pd.stab = [];
    for (const s of [-1, 1]) {
      box(0.04, 0.12, 0.29, 0.008, PB, at(X + s * 0.254, -0.852, -0.512));
      const M = at(X + s * 0.254, -0.7918, -0.525, -Math.PI / 2);
      Kt.plate(M, -0.0142, -0.05, 0.0142, 0.05, 0, 0.002, I.bk);
      Kt.quad(M, -0.012, -0.048, 0.012, 0.048, 0.0022, I.dial, trim.uv());
      const o = new THREE.Group();
      M.clone()
        .multiply(at(0, 0.003, 0.0026))
        .decompose(o.position, o.quaternion, o.scale);
      o.userData.z = o.position.z;
      R.add(o);
      const b = Kt.b;
      Kt.b = Kt.bone(o);
      Kt.quad(at(), -0.0115, -0.0009, 0.0045, 0.0009, 0, Kt.ink('#ffb02e', 0.5, 0, 0, 1));
      Kt.put(new THREE.CircleGeometry(0.0026, 3, 0), Kt.ink('#ffb02e', 0.5, 0, 0, 1), at(-0.0095, 0, 0.0001));
      Kt.b = b;
      Pd.stab.push(o);
    }
    /* fuel switches on a sloping panel behind the levers */
    const FC = at(X, -0.8, -0.388, -Math.PI / 2 + 0.3);
    box(0.52, 0.125, 0.06, 0.006, PB, FC.clone().multiply(at(0, 0, -0.0315)));
    {
      const m = new Mo(FC, -236, -58, 472, 114, { s: 2.8, d: 3 });
      m.dz([
        [8, 12],
        [464, 12],
        [8, 104],
        [464, 104],
        [236, 12],
      ]);
      m.t('FUEL CONTROL', 222, 18, 3.6);
      m.line(
        [
          [190, 18],
          [130, 18],
          [130, 24],
        ],
        0.6,
      ).line(
        [
          [254, 18],
          [314, 18],
          [314, 24],
        ],
        0.6,
      );
      Pd.fcs = [];
      for (let i = 0; i < 4; i++) {
        const a = 144 + i * 52;
        m.ring(a, 34, 4.2, 0.6).t(String(i + 1), a, 34, 4.4);
        if (i < 3) m.t('RUN', a + 26, 50, 3).t('CUTOFF', a + 26, 78, 3);
        m.sh(a, 63, 13, 0.7);
        Kt.turn(
          m.at(a, 63),
          [
            [0.0125, 0],
            [0.0125, 0.0014],
            [0.011, 0.0026],
            [0.0062, 0.0026],
            [0.006, 0.0004],
          ],
          26,
          I.ch,
        );
        const o = new THREE.Group();
        m.at(a, 63, -4).decompose(o.position, o.quaternion, o.scale);
        o.userData.q = o.quaternion.clone();
        R.add(o);
        Pd.fcs.push(o);
        const b = Kt.b;
        Kt.b = Kt.bone(o);
        Kt.turn(
          at(),
          [
            [0.0042, 0],
            [0.004, 0.02],
            [0.0062, 0.0225],
            [0.0088, 0.0265],
            [0.0095, 0.031],
            [0.0084, 0.0355],
            [0.0055, 0.0385],
            [0, 0.0395],
          ],
          20,
          I.bk,
        );
        Kt.l = 20 + i;
        Kt.turn(
          at(),
          [
            [0.0056, 0.0386],
            [0.004, 0.0394],
            [0, 0.0396],
          ],
          14,
          Kt.ink('#1b0706', 0.3),
        );
        Kt.l = 0;
        Kt.b = b;
      }
      m.frame(348, 14, 112, 86, 4, 0.8);
      m.t('STAB TRIM', 380, 22, 3).t('CUT OUT', 380, 92, 3).t('2', 368, 30, 3).t('3', 392, 30, 3);
      for (const a of [368, 392]) {
        m.shr(a - 9, 36, 18, 48, 0.6, 3);
        box(0.017, 0.046, 0.017, 0.003, I.red, m.at(a, 60, 7));
        box(0.013, 0.006, 0.006, 0.002, I.red, m.at(a, 80, 16));
        for (const e of [42, 78]) Kt.quad(m.at(a, e), -0.0065, -0.0004, 0.0065, 0.0004, 0.0157, Kt.ink('#5e0d08', 0.5));
      }
      m.t('APL NOSE', 436, 24, 2.4)
        .t('DN', 436, 28.6, 2.4)
        .t('APL NOSE', 436, 86, 2.4)
        .t('UP', 436, 90.6, 2.4)
        .t('ALTN', 416, 57, 2.4);
      m.sq(
        438,
        57,
        26,
        36,
        [
          ['▲', -0.6, 4],
          ['STAB', -0.16, 3.4],
          ['TRIM', 0.16, 3.4],
        ],
        {},
      );
      m.fill(16, 34, 92, 50, '#8f8f88', 1.5);
      m.ts(
        ['NOTE: FUEL SWITCHES TO', 'CUTOFF BEFORE FIRE HANDLE', 'IS PULLED', 'APU: 1 MINUTE COOL DOWN'],
        62,
        42,
        3.4,
        { c: '#1b1b1b', w: 13, k: 0.8, lh: 2.9 },
      );
    }
    /* thrust levers: black arms, one ivory grip made of four with their numbers */
    Pit.thr = [];
    Pd.rev = [];
    const num = new Pic(40, 14, 6);
    Kt.clip(num, (g) => {
      g.fillStyle = I.iv.css;
      g.fillRect(-1, -1, 42, 16);
      for (let i = 0; i < 4; i++) word(g, String(i + 1), 5 + i * 10, 7, 7.4, { c: '#3a342a', w: 12 });
    });
    for (let i = 0; i < 4; i++) {
      const o = new THREE.Group(),
        x = -0.078 + i * 0.052;
      o.position.set(X + x, py, pz);
      R.add(o);
      Pit.thr.push(o);
      const b = Kt.b,
        S = I.bk,
        sd = i < 2 ? -1 : 1,
        lean = sd * (i === 0 || i === 3 ? 0.0055 : 0.0018);
      Kt.b = Kt.bone(o);
      box(0.012, 0.13, 0.03, 0.003, I.dm, at(0, 0.085, 0));
      box(i === 0 || i === 3 ? 0.035 : 0.03, 0.082, 0.052, 0.006, S, at(lean, 0.162, 0.004), 4);
      box(0.026, 0.03, 0.03, 0.006, S, at(lean * 0.6, 0.209, 0.002));
      /* the grip: a barrel between two rims */
      const w = 0.0247,
        r = 0.0192;
      Kt.turn(
        at(0, 0.232, 0, 0, Math.PI / 2, 0),
        [
          [0.006, -w],
          [r * 0.97, -w],
          [r, -w * 0.93],
          [r, -w * 0.72],
          [r * 0.9, -w * 0.45],
          [r * 0.87, 0],
          [r * 0.9, w * 0.45],
          [r, w * 0.72],
          [r, w * 0.93],
          [r * 0.97, w],
          [0.006, w],
        ],
        30,
        I.iv,
      );
      const u = num.uv(i * 10, 0, 10, 14);
      Kt.sheet(
        (s, v) => {
          const a = mix(0.95, 0.12, v),
            q = r * 0.885;
          return [mix(-0.0085, 0.0085, s), 0.232 + Math.cos(a) * q, Math.sin(a) * q];
        },
        1,
        7,
        { ...I.iv, c: [1, 1, 1] },
        u,
      );
      Kt.b = b;
      /* the reverser lever lies on its front; it swings up and back */
      const q = new THREE.Group();
      q.position.set(lean, 0.17, -0.022);
      o.add(q);
      Pd.rev.push(q);
      Kt.b = Kt.bone(q);
      box(0.0085, 0.062, 0.0085, 0.002, I.st, at(0, 0.024, -0.007));
      box(0.03, 0.013, 0.016, 0.005, I.bm, at(0, 0.056, -0.009), 4);
      Kt.b = b;
    }
    /* go-around switches at either side of the grip */
    /* speedbrake: ivory paddle on a steel bar */
    {
      const g = (Pit.spL = new THREE.Group());
      g.position.set(X - 0.146, py, pz);
      R.add(g);
      const b = Kt.b;
      Kt.b = Kt.bone(g);
      box(0.0055, 0.13, 0.014, 0.0015, I.ch, at(0, 0.115, 0));
      const h = Kt.ink('#ddd2b4', 0.4);
      box(0.0135, 0.082, 0.024, 0.006, h, at(0, 0.204, 0, 0.02), 5);
      Kt.quad(at(0.0069, 0.204, 0, 0, Math.PI / 2, 0), -0.0018, -0.026, 0.0018, 0.026, 0, Kt.ink('#5b5346'));
      Kt.b = b;
    }
    {
      const g = (Pit.flL = new THREE.Group());
      g.position.set(X + 0.2, py, pz);
      R.add(g);
      const b = Kt.b;
      Kt.b = Kt.bone(g);
      box(0.0055, 0.125, 0.013, 0.0015, I.ch, at(0, 0.115, 0));
      box(0.043, 0.0175, 0.02, 0.006, Kt.ink('#ddd2b4', 0.4), at(0, 0.182, 0), 5);
      box(0.018, 0.012, 0.012, 0.003, I.dm, at(0, 0.166, 0));
      Kt.b = b;
    }
    /* parking brake at the captain's side */
    {
      const M = at(X - 0.254, -0.796, -0.405);
      Kt.turn(
        M.clone().multiply(at(0, 0, 0, -Math.PI / 2)),
        [
          [0.0088, 0],
          [0.0088, 0.002],
          [0.006, 0.0026],
        ],
        18,
        I.st,
      );
      Kt.turn(
        M.clone().multiply(at(0, 0.002, 0, -Math.PI / 2 + 0.35)),
        [
          [0.0032, 0],
          [0.0032, 0.022],
          [0.0056, 0.026],
          [0.0078, 0.04],
          [0.0074, 0.058],
          [0.005, 0.064],
          [0, 0.065],
        ],
        18,
        I.iv,
      );
    }
    /* front skirt between the slope and the hump */
    Kt.sheet((u, v) => [X + mix(-0.274, 0.274, u), mix(-0.8655, -0.8, v), mix(-0.676, -0.622, v)], 14, 3, QB);
    Kt.sheet((u, v) => [X + mix(-0.234, 0.234, u), mix(-0.808, -0.79, v), mix(-0.433, -0.445, v)], 14, 2, QB);
  };
}
