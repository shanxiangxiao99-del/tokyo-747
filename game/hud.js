/* What is on the screen in flight: a satnav-like map with the state of the aircraft under it on the left, real displays on the right. */
const Hud = {};
{
  const W = '#f2f5f6',
    GN = '#35f06a',
    AM = '#ffb01f',
    RD = '#ff3b30',
    CY = '#46dcff',
    F = (z, w = 700) => `${w} ${z}px B612,"Segoe UI","Microsoft YaHei",Arial,sans-serif`;
  let base = null;
  /* the city drawn as a road map, two pixels where the old one had one */
  const mk = () => {
    const n = 2048,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'),
      im = g.createImageData(n, n),
      M = City.mask,
      k = City.MN / n,
      Q = [
        [24, 58, 82],
        [62, 68, 75],
        [62, 92, 60],
        [86, 90, 96],
        [150, 148, 140],
        [70, 72, 76],
        [52, 84, 48],
      ];
    /* the four places asked for in each point are the same in every row and column */
    const MN = City.MN,
      at = new Int32Array(n * 2),
      C = new Float64Array(256 * 3),
      o = im.data;
    for (let i = 0; i < n * 2; i++) at[i] = ((i >> 1) + (i & 1 ? 0.75 : 0.25)) * k;
    for (let q = 0; q < 256; q++) C.set(Q[q] || Q[1], q * 3);
    for (let j = 0, w = 0; j < n; j++) {
      const r0 = at[j * 2] * MN,
        r1 = at[j * 2 + 1] * MN;
      for (let i = 0; i < n; i++, w += 4) {
        const c0 = at[i * 2],
          c1 = at[i * 2 + 1],
          a = M[r0 + c0] * 3,
          b = M[r0 + c1] * 3,
          d = M[r1 + c0] * 3,
          e = M[r1 + c1] * 3;
        o[w] = (C[a] + C[b] + C[d] + C[e]) / 4;
        o[w + 1] = (C[a + 1] + C[b + 1] + C[d + 1] + C[e + 1]) / 4;
        o[w + 2] = (C[a + 2] + C[b + 2] + C[d + 2] + C[e + 2]) / 4;
        o[w + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    base = c;
  };
  /* made while the game loads: in the first picture of the first flight it was a stop of a quarter of a second */
  Hud.prep = () => base || mk();
  const LM = () =>
    (Hud.lm ??= [
      ...[
        ['rb', Pl.RB ? [(Pl.RB[0][0] + Pl.RB[1][0]) / 2, (Pl.RB[0][1] + Pl.RB[1][1]) / 2] : null],
        ['tw', Pl.TOWER],
        ['sj', Pl.TOCHO],
        ['st', Pl.TREE],
      ].filter((q) => q[1]),
      ...(Pl.blips || []),
    ]);
  const jet = (g, s) => {
    g.beginPath();
    for (const [x, y] of [
      [0, -13],
      [2.2, -9],
      [2.4, -3],
      [13, 4.6],
      [13, 7],
      [2.4, 3.4],
      [1.8, 9.5],
      [5.6, 12.4],
      [5.6, 14.2],
      [0, 12.8],
      [-5.6, 14.2],
      [-5.6, 12.4],
      [-1.8, 9.5],
      [-2.4, 3.4],
      [-13, 7],
      [-13, 4.6],
      [-2.4, -3],
      [-2.2, -9],
    ])
      g.lineTo(x * s, y * s);
    g.closePath();
  };
  /* 600 by 400 for the map, 44 below for the two bars */
  Hud.map = (c, D, o) => {
    if (!base) mk();
    const g = c.getContext('2d'),
      w = 600,
      h = 400,
      cx = 300,
      cy = 262,
      mpp = 8.5 + clamp(S.V, 0, 190) * 0.085,
      R = 22;
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, R);
    g.clip();
    g.fillStyle = '#183a52';
    g.fillRect(0, 0, w, h);
    g.translate(cx, cy);
    g.rotate(-D.hdg * DEG);
    g.imageSmoothingEnabled = !0;
    g.imageSmoothingQuality = 'high';
    const P = (x, z) => [(x - D.x) / mpp, (z - D.z) / mpp],
      s = HS / 2048 / mpp;
    /* only the part that can be seen */ {
      const r = 560 * mpp,
        u0 = clamp(Math.floor(((D.x - r - HX) / HS) * 2048), 0, 2047),
        v0 = clamp(Math.floor(((D.z - r - HX) / HS) * 2048), 0, 2047),
        u1 = clamp(Math.ceil(((D.x + r - HX) / HS) * 2048), 0, 2048),
        v1 = clamp(Math.ceil(((D.z + r - HX) / HS) * 2048), 0, 2048);
      if (u1 > u0 && v1 > v0) {
        const [x, y] = P(HX + (u0 / 2048) * HS, HX + (v0 / 2048) * HS);
        g.drawImage(base, u0, v0, u1 - u0, v1 - v0, x, y, (u1 - u0) * s, (v1 - v0) * s);
      }
    }
    g.lineCap = 'round';
    for (const q of Ax.rws || Pl.RW) {
      const a = P(...q.a),
        b = P(...q.b);
      g.strokeStyle = '#1d2226';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
      g.strokeStyle = '#f2f5f6';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
    }
    if (D.course) {
      const a = P(D.course[0], D.course[1]),
        b = P(D.course[2], D.course[3]);
      g.strokeStyle = '#d06bff';
      g.setLineDash([16, 12]);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
      g.setLineDash([]);
    }
    if (D.wp && !D.course) {
      const b = P(...D.wp);
      g.strokeStyle = '#ffd23f';
      g.lineWidth = 5;
      g.globalAlpha = 0.85;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(...b);
      g.stroke();
      g.globalAlpha = 1;
    }
    const up = (x, y, f) => {
      g.save();
      g.translate(x, y);
      g.rotate(D.hdg * DEG);
      f();
      g.restore();
    };
    /* other aircraft */ if (typeof Lv !== 'undefined') {
      g.fillStyle = '#d5dde2';
      for (const L of [Lv.P, Ax.P || []]) for (const p of L) {
        if (p.w > 0 || p.o || p.x === undefined) continue;
        const [x, y] = P(p.x, p.z);
        if (Math.abs(x) > 420 || Math.abs(y) > 420) continue;
        g.save();
        g.translate(x, y);
        g.rotate(p.a || 0);
        jet(g, 0.62);
        g.fill();
        g.restore();
      }
    }
    /* the one who tears the city down: a small red point, at the rim when he is further off */
    if (typeof Bo !== 'undefined' && Bo.on === 2 && Bo.p) {
      const [x0, y0] = P(Bo.p.x, Bo.p.z),
        h1 = D.hdg * DEG,
        cs = Math.cos(h1),
        sn = Math.sin(h1);
      /* the frame does not turn with the map */
      let x1 = x0 * cs + y0 * sn,
        y1 = -x0 * sn + y0 * cs;
      const q = Math.min(1, 278 / Math.max(1, Math.abs(x1)), (y1 < 0 ? 240 : 116) / Math.max(1, Math.abs(y1)));
      (x1 *= q), (y1 *= q);
      const x = x1 * cs - y1 * sn,
        y = x1 * sn + y1 * cs;
      g.fillStyle = `rgba(255,70,58,${0.1 + 0.1 * Math.sin(G.t * 3)})`;
      g.beginPath();
      g.arc(x, y, 17, 0, TAU);
      g.fill();
      g.fillStyle = q < 1 ? 'rgba(235,70,58,.75)' : '#eb463a';
      g.beginPath();
      g.arc(x, y, 7, 0, TAU);
      g.fill();
    }
    /* places worth seeing */ for (const [k, q] of LM()) {
      const [x, y] = P(...q);
      if (Math.abs(x) > 430 || Math.abs(y) > 430) continue;
      up(x, y, () => {
        g.fillStyle = '#0c1318d0';
        g.beginPath();
        g.arc(0, 0, 13, 0, TAU);
        g.fill();
        g.strokeStyle = '#ffd23f';
        g.lineWidth = 2.5;
        g.stroke();
        g.fillStyle = '#ffd23f';
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU - Math.PI / 2,
            r = i % 2 ? 3.4 : 8;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
      });
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    /* where to go: on the edge while it is off the map */ if (D.wp) {
      let [x, y] = P(...D.wp);
      const a = -D.hdg * DEG,
        X = x * Math.cos(a) - y * Math.sin(a),
        Y = x * Math.sin(a) + y * Math.cos(a);
      const k = Math.max(X > 0 ? X / (w - cx - 22) : -X / (cx - 22), Y > 0 ? Y / (h - cy - 22) : -Y / (cy - 22), 1);
      g.save();
      g.translate(cx + X / k, cy + Y / k);
      g.rotate(Math.PI / 4);
      g.fillStyle = '#d06bff';
      g.strokeStyle = '#160b1e';
      g.lineWidth = 3;
      g.fillRect(-8.5, -8.5, 17, 17);
      g.strokeRect(-8.5, -8.5, 17, 17);
      g.restore();
    }
    /* north */ {
      const a = -D.hdg * DEG,
        X = Math.sin(a),
        Y = -Math.cos(a),
        k = Math.min(
          X > 0 ? (w - cx - 24) / X : X < 0 ? (24 - cx) / X : 1e9,
          Y > 0 ? (h - cy - 24) / Y : Y < 0 ? (24 - cy) / Y : 1e9,
        );
      g.fillStyle = '#0c1318e0';
      g.beginPath();
      g.arc(cx + X * k, cy + Y * k, 15, 0, TAU);
      g.fill();
      g.fillStyle = W;
      g.font = F(18);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('N', cx + X * k, cy + Y * k + 1);
    }
    g.save();
    g.translate(cx, cy);
    if (Fj.on && Fj.hero) {
      /* a man, not an aircraft: an arrowhead */
      g.beginPath();
      for (const [x, y] of [[0, -20], [14, 16], [0, 8], [-14, 16]]) g.lineTo(x, y);
      g.closePath();
    } else jet(g, 1.45);
    g.fillStyle = '#fff';
    g.strokeStyle = '#0a1014';
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.restore();
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#0004');
    v.addColorStop(0.2, '#0000');
    v.addColorStop(0.8, '#0000');
    v.addColorStop(1, '#0006');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.restore();
    g.strokeStyle = '#0a1014';
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, R);
    g.stroke();
    g.strokeStyle = '#ffffff30';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, R - 3);
    g.stroke();
    /* the airframe, and the boost */ const bar = (x, ww, k, cl, bg) => {
      g.fillStyle = '#0a1014d8';
      g.beginPath();
      g.roundRect(x, 410, ww, 24, 7);
      g.fill();
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(x + 4, 414, ww - 8, 16, 4);
      g.fill();
      if (k > 0.005) {
        g.fillStyle = cl;
        g.beginPath();
        g.roundRect(x + 4, 414, (ww - 8) * clamp(k, 0.02, 1), 16, 4);
        g.fill();
      }
    };
    if (Fj.on && Fj.hero) return;
    const I = Hud.health();
    bar(
      3,
      370,
      I,
      I > 0.66 ? '#58c46a' : I > 0.33 ? '#e8a62c' : '#e5392f',
      I > 0.66 ? '#24462b' : I > 0.33 ? '#4d3a14' : '#4d1814',
    );
    bar(379, 218, o.boost, o.boosting ? '#ff6a3c' : '#ffb02e', '#46341a');
  };
  const WG = {
    woL: 0.12,
    woR: 0.12,
    wiL: 0.24,
    wiR: 0.24,
    fin: 0.12,
    stL: 0.08,
    stR: 0.08,
    e1: 0.07,
    e2: 0.07,
    e3: 0.07,
    e4: 0.07,
  };
  Hud.health = () => {
    if (Fj.on) return clamp(Fj.dead ? 0 : Fj.hp / 3, 0, 1);
    if (!Jet.parts) return 1;
    let k = 1;
    for (const n in WG) {
      const p = Jet.parts[n];
      if (!p) continue;
      if (!p.userData.on) k -= WG[n];
      else if (p.userData.hp < 1) k -= WG[n] * 0.6 * (1 - clamp(p.userData.hp, 0, 1));
    }
    for (const e of Jet.eng) if (e.p.userData.on && (e.fire > 0 || e.out)) k -= 0.05;
    return clamp(k, 0, 1);
  };
  /* seen from above, nose up; what is damaged turns amber, what is gone is only an outline */
  const SH = {
    fus: [
      [0, -35],
      [2.1, -32],
      [3.2, -27],
      [3.2, 14],
      [2.4, 26],
      [0.8, 35],
      [-0.8, 35],
      [-2.4, 26],
      [-3.2, 14],
      [-3.2, -27],
      [-2.1, -32],
    ],
    wiR: [
      [3.2, -10],
      [17, 3],
      [17, 10.4],
      [8, 8.6],
      [3.2, 8.8],
    ],
    woR: [
      [17, 3],
      [32.2, 17.4],
      [33, 21],
      [30.8, 20.4],
      [17, 10.4],
    ],
    stR: [
      [1.8, 25],
      [11, 32],
      [11, 35],
      [1.6, 32.4],
    ],
    e3: [
      [10.4, -6.4],
      [13, -6.4],
      [12.8, 0.4],
      [10.6, 0.4],
    ],
    e4: [
      [19.6, 2.4],
      [22, 2.4],
      [21.8, 8.6],
      [19.8, 8.6],
    ],
  };
  for (const [a, b] of [
    ['wiL', 'wiR'],
    ['woL', 'woR'],
    ['stL', 'stR'],
    ['e2', 'e3'],
    ['e1', 'e4'],
  ])
    SH[a] = SH[b].map(([x, y]) => [-x, y]);
  SH.fin = [
    [-0.5, 20],
    [0.5, 20],
    [0.5, 34],
    [-0.5, 34],
  ];
  const plan = (g, x, y, k) => {
    g.save();
    g.translate(x, y);
    g.lineJoin = 'round';
    const fl = ((G.t * 3) | 0) % 2;
    for (const n of ['wiL', 'wiR', 'woL', 'woR', 'stL', 'stR', 'fus', 'e1', 'e2', 'e3', 'e4', 'fin']) {
      const p = Jet.parts[n],
        on = n === 'fus' || p?.userData.on,
        e = Jet.eng.find((q) => q.p === p),
        hp = n === 'fus' ? 1 : (p?.userData.hp ?? 1);
      let c = e && e.fire > 0 ? (fl ? RD : AM) : hp < 0.7 || (e && (e.out || !e.on)) ? AM : '#c3ccd2';
      g.beginPath();
      for (const [a, b] of SH[n]) g.lineTo(a * k, b * k);
      g.closePath();
      if (on) {
        g.fillStyle = c === '#c3ccd2' ? '#aeb8bf' : c;
        g.globalAlpha = n === 'fus' || e ? 1 : 0.82;
        g.fill();
        g.globalAlpha = 1;
        g.strokeStyle = '#05080a';
        g.lineWidth = 2;
        g.stroke();
      } else {
        g.setLineDash([5, 5]);
        g.strokeStyle = RD;
        g.lineWidth = 2.5;
        g.stroke();
        g.setLineDash([]);
      }
    }
    g.restore();
  };
  /* one round instrument in the corner: speed round the outside, thrust inside it, height under the digits, the tank at the foot.
     Beside it the aircraft from above, faint while all is well. 760 by 480 */
  const N = (z, i = 1) => `${i ? 'italic ' : ''}600 ${z}px Dash,"Barlow Condensed","Arial Narrow",Arial,sans-serif`,
    T = (z, w = 600) => `${w} ${z}px "PingFang SC","Microsoft YaHei",B612,Arial,sans-serif`;
  let nv = 0,
    na = 0;
  Hud.dial = (c, D, t) => {
    const g = c.getContext('2d'),
      X = 528,
      Y = 232,
      R = 194,
      A0 = 0.77 * Math.PI,
      A1 = 2.23 * Math.PI,
      VM = 1200,
      v = S.V * 3.6,
      an = (k) => A0 + (A1 - A0) * clamp(k, 0, 1),
      arc = (r, w, a, b, col, cap) => {
        g.lineWidth = w;
        g.strokeStyle = col;
        g.lineCap = cap || 'butt';
        g.beginPath();
        g.arc(X, Y, r, a, b);
        g.stroke();
      };
    nv += (v - nv) * 0.35;
    na += (D.eng.reduce((a, e) => a + (e.lost || !e.on ? 0 : e.n1), 0) / 4 - na) * 0.3;
    g.clearRect(0, 0, 760, 480);
    {
      const b = g.createRadialGradient(X, Y, 60, X, Y, R + 40);
      b.addColorStop(0, 'rgba(5,9,13,.6)');
      b.addColorStop(0.82, 'rgba(5,9,13,.42)');
      b.addColorStop(1, 'rgba(5,9,13,0)');
      g.fillStyle = b;
      g.beginPath();
      g.arc(X, Y, R + 40, 0, TAU);
      g.fill();
    }
    /* speed */
    const lim = S.gta ? 1210 : 810;
    arc(R, 9, A0, A1, 'rgba(255,255,255,.17)');
    arc(R, 9, an(lim / VM), A1 + 0.0001, 'rgba(255,66,52,.75)');
    const f = g.createLinearGradient(X - R, 0, X + R, 0);
    f.addColorStop(0, '#9fb6c4');
    f.addColorStop(1, '#ffffff');
    arc(R, 9, A0, an(nv / VM), nv > lim ? '#ff4a3a' : f);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i <= 12; i++) {
      const a = an(i / 12),
        cs = Math.cos(a),
        sn = Math.sin(a),
        b = i % 2 === 0;
      g.strokeStyle = 'rgba(255,255,255,' + (b ? 0.85 : 0.4) + ')';
      g.lineWidth = b ? 3 : 2;
      g.beginPath();
      g.moveTo(X + cs * (R - 9), Y + sn * (R - 9));
      g.lineTo(X + cs * (R - (b ? 20 : 15)), Y + sn * (R - (b ? 20 : 15)));
      g.stroke();
      if (b) {
        g.font = N(24, 0);
        g.fillStyle = i * 100 >= lim ? '#ff7a6c' : 'rgba(255,255,255,.72)';
        g.fillText(i, X + cs * (R - 38), Y + sn * (R - 38));
      }
    }
    /* thrust */
    const bo = (S.bo || 0) > 0.05;
    arc(R - 62, 5, A0, A1, 'rgba(255,255,255,.12)', 'round');
    if (na > 0.05) arc(R - 62, 5, A0, an(na), bo ? '#ff7a2c' : D.rev ? '#45e07a' : '#59c8ff', 'round');
    /* needle */
    {
      const a = an(nv / VM);
      g.save();
      g.translate(X, Y);
      g.rotate(a);
      g.shadowColor = '#ff3a28';
      g.shadowBlur = 14;
      g.fillStyle = '#ff5140';
      g.beginPath();
      g.moveTo(R - 74, -3.5);
      g.lineTo(R + 7, -1.4);
      g.lineTo(R + 7, 1.4);
      g.lineTo(R - 74, 3.5);
      g.fill();
      g.restore();
    }
    g.shadowColor = 'rgba(0,0,0,.8)';
    g.shadowBlur = 8;
    g.fillStyle = '#fff';
    g.font = N(104);
    g.fillText(Math.round(v), X - 6, Y - 10);
    g.font = T(17);
    g.fillStyle = 'rgba(255,255,255,.78)';
    g.fillText(t.kmh, X, Y + 46);
    g.fillStyle = bo ? '#ff9a55' : 'rgba(255,255,255,.7)';
    g.fillText(bo ? t.bo : t.th + ' ' + Math.round(clamp(na, 0, 1.1) * 100) + '%', X, Y - 74);
    /* height, with an arrow while it climbs or sinks */
    const h = Math.round(Math.max(0, S.pos.y - 5.35 - GY));
    g.font = N(42);
    g.fillStyle = '#fff';
    const s = h.toLocaleString('en-US'),
      w = g.measureText(s).width;
    g.fillText(s, X - 6, Y + 88);
    g.font = T(17);
    g.fillStyle = 'rgba(255,255,255,.78)';
    g.textAlign = 'left';
    g.fillText(t.m, X + w / 2 + 2, Y + 92);
    if (Math.abs(D.vs) > 200) {
      const up = D.vs > 0,
        x = X - w / 2 - 24,
        y = Y + 88;
      g.fillStyle = up ? '#8fe6a4' : D.vs < -2400 ? '#ff6a5a' : '#ffd07a';
      g.beginPath();
      g.moveTo(x, y + (up ? -10 : 10));
      g.lineTo(x + 9, y + (up ? 6 : -6));
      g.lineTo(x - 9, y + (up ? 6 : -6));
      g.fill();
    }
    /* the tank */
    if (typeof Fu !== 'undefined') {
      const k = Fu.level(),
        lk = Fu.leak[0] || Fu.leak[2],
        fl = ((G.t * 2.4) | 0) % 2,
        co = k < 0.1 || lk ? (fl ? '#ff5140' : '#8c2a22') : k < 0.22 ? '#ffb02e' : '#eef3f5',
        x0 = X - 84,
        y0 = Y + 150;
      /* a pump */
      g.fillStyle = co;
      g.beginPath();
      g.roundRect(x0 - 12, y0 - 14, 17, 27, 3);
      g.fill();
      g.fillRect(x0 - 15, y0 + 11, 23, 4);
      g.fillStyle = 'rgba(5,9,13,.9)';
      g.fillRect(x0 - 8.5, y0 - 10, 10, 8);
      g.strokeStyle = co;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x0 + 6, y0 - 3);
      g.quadraticCurveTo(x0 + 12, y0 - 2, x0 + 11, y0 + 6);
      g.quadraticCurveTo(x0 + 13, y0 + 13, x0 + 16, y0 + 5);
      g.lineTo(x0 + 15, y0 - 7);
      g.lineTo(x0 + 10, y0 - 12);
      g.stroke();
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = clamp(k * n - i, 0, 1);
        g.fillStyle = 'rgba(255,255,255,.2)';
        g.fillRect(x0 + 28 + i * 11, y0 - 8, 8, 17);
        if (a > 0) {
          g.fillStyle = co;
          g.fillRect(x0 + 28 + i * 11, y0 - 8, 8 * a, 17);
        }
      }
      g.fillStyle = '#fff';
      g.font = N(26);
      g.fillText(Math.ceil(k * 100) + '%', x0 + 145, y0 + 1);
      if (lk) {
        g.textAlign = 'center';
        g.font = T(17);
        g.fillStyle = '#ff7a6c';
        g.fillText(t.lk, X, y0 + 32);
      }
    }
    g.shadowBlur = 0;
    /* the aircraft from above */
    const hl = Hud.health();
    g.save();
    g.globalAlpha = 1;
    if (hl > 0.995) {
      g.globalAlpha = 0.5;
      ghost(g, 170, 268, 2.3);
    } else plan(g, 170, 268, 2.7);
    g.restore();
    /* what is out: wheels, flaps, brakes */
    g.shadowColor = 'rgba(0,0,0,.85)';
    g.shadowBlur = 6;
    g.textAlign = 'center';
    let y = 392;
    const tag = (a, col) => {
      g.font = T(18);
      g.fillStyle = col;
      g.fillText(a, 170, y);
      y += 26;
    };
    if (D.spd > 0.05 || D.brk) tag(D.brk && D.gnd ? t.b : t.s, '#ffc35a');
    y = 150;
    for (const m of D.msg.slice(0, 3)) {
      g.font = T(18, 700);
      g.fillStyle = m[1] > 1 ? '#ff6a5a' : '#ffc35a';
      g.fillText(m[0], 170, y, 300);
      y -= 26;
    }
    g.shadowBlur = 0;
  };
  /* the same outline in one colour */
  const ghost = (g, x, y, k) => {
    g.translate(x, y);
    g.beginPath();
    for (const n of ['wiL', 'wiR', 'woL', 'woR', 'stL', 'stR', 'fus', 'e1', 'e2', 'e3', 'e4', 'fin']) {
      SH[n].forEach(([a, b], i) => (i ? g.lineTo(a * k, b * k) : g.moveTo(a * k, b * k)));
      g.closePath();
    }
    g.fillStyle = '#dfe8ed';
    g.fill();
  };
  /* 960 by 560: engines and airframe on the left screen, primary flight display on the right one */
  const bez = (g, x, y, w, h) => {
    const b = g.createLinearGradient(x, y, x, y + h);
    b.addColorStop(0, '#3c4247');
    b.addColorStop(0.06, '#22272b');
    b.addColorStop(1, '#14181b');
    g.fillStyle = b;
    g.beginPath();
    g.roundRect(x, y, w, h, 26);
    g.fill();
    g.fillStyle = '#000';
    g.beginPath();
    g.roundRect(x + 12, y + 12, w - 24, h - 24, 14);
    g.fill();
  };
  const shine = (g, x, y, w, h) => {
    g.save();
    g.beginPath();
    g.roundRect(x + 12, y + 12, w - 24, h - 24, 14);
    g.clip();
    const s = g.createLinearGradient(x, y, x + w * 0.8, y + h);
    s.addColorStop(0, '#ffffff1c');
    s.addColorStop(0.34, '#ffffff07');
    s.addColorStop(0.35, '#ffffff00');
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    g.restore();
  };
  Hud.inst = (c, D, t) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 960, 560);
    bez(g, 0, 40, 392, 520);
    bez(g, 400, 0, 560, 560);
    g.drawImage(Pit.pfd, 416, 16, 528, 528);
    shine(g, 400, 0, 560, 560);
    g.textBaseline = 'middle';
    D.eng.forEach((e, i) => {
      const x = 62 + i * 76,
        y = 112,
        h = 150,
        cl = e.fire ? RD : !e.on || e.lost ? AM : W;
      g.fillStyle = '#15191c';
      g.fillRect(x - 13, y, 26, h);
      const k = clamp(e.n1 / 1.1, 0, 1);
      g.fillStyle = e.lost ? '#3a2020' : D.rev && !e.lost ? GN : e.fire ? RD : '#e7ecee';
      if (!e.lost) g.fillRect(x - 13, y + h - h * k, 26, h * k);
      g.strokeStyle = '#8c959b';
      g.lineWidth = 2;
      g.strokeRect(x - 13, y, 26, h);
      g.fillStyle = RD;
      g.fillRect(x - 20, y + h * 0.055, 40, 4);
      const ty = y + h - h * clamp((0.22 + 0.82 * D.thr) / 1.1, 0, 1);
      if (!e.lost) {
        g.fillStyle = GN;
        g.beginPath();
        g.moveTo(x + 15, ty);
        g.lineTo(x + 25, ty - 7);
        g.lineTo(x + 25, ty + 7);
        g.fill();
      }
      g.fillStyle = cl;
      g.font = F(23);
      g.textAlign = 'center';
      g.fillText(e.lost ? '—' : D.rev ? 'REV' : (e.n1 * 104).toFixed(0), x, y - 20);
    });
    g.fillStyle = CY;
    g.font = F(18);
    g.textAlign = 'left';
    g.fillText('N1', 330, 118);
    g.fillText('%', 330, 142);
    plan(g, 96, 402, 1.72);
    const row = (y, a, b, cl) => {
      g.fillStyle = '#93a0a8';
      g.font = F(18, 400);
      g.textAlign = 'left';
      g.fillText(a, 186, y);
      g.fillStyle = cl;
      g.font = F(24);
      g.textAlign = 'right';
      g.fillText(b, 366, y);
    };
    row(306, t.f, String(Math.round(D.flap * 30)), D.flap > 0.02 ? GN : W);
    row(346, t.g, D.gear > 0.97 ? t.dn : D.gear < 0.03 ? t.up : '···', D.gear > 0.97 ? GN : D.gear < 0.03 ? W : AM);
    /* one lamp a leg */ for (let i = 0; i < 3; i++) {
      g.fillStyle = D.gear > 0.97 ? GN : D.gear < 0.03 ? '#2a3136' : AM;
      g.beginPath();
      g.arc(196 + i * 22, 376, 6.5, 0, TAU);
      g.fill();
    }
    if (D.spd > 0.05 || D.brk) row(376, '', D.brk && D.gnd ? t.b : t.s, AM);
    let y = 414;
    for (const m of D.msg.slice(0, 4)) {
      g.fillStyle = m[1] > 1 ? RD : AM;
      g.font = F(17);
      g.textAlign = 'left';
      g.fillText(m[0], 186, y, 182);
      y += 26;
    }
    if (!D.msg.length) {
      g.fillStyle = '#93a0a8';
      g.font = F(18, 400);
      g.textAlign = 'left';
      g.fillText(t.gs, 186, 424);
      g.fillStyle = W;
      g.font = F(24);
      g.textAlign = 'right';
      g.fillText(
        D.vs > 60
          ? '↑ ' + Math.round(D.vs * 0.00508 * 10) / 10
          : D.vs < -60
            ? '↓ ' + Math.round(-D.vs * 0.00508 * 10) / 10
            : '0',
        330,
        454,
      );
      g.font = F(17, 400);
      g.fillStyle = '#93a0a8';
      g.fillText('m/s', 366, 456);
    }
    shine(g, 0, 40, 392, 520);
  };
  /* keys drawn as keys: "[W]" in a text becomes a key cap, "*name*" stands out */
  Hud.rich = (e, s) => {
    if (e.rs === s) return;
    e.rs = s;
    e.replaceChildren(
      ...s
        .split(/(\[[^\]]+\]|\*[^*]+\*)/)
        .filter(Boolean)
        .map((q) => {
          if (q[0] === '[') {
            const k = document.createElement('kbd');
            k.textContent = q.slice(1, -1);
            return k;
          }
          if (q[0] === '*') {
            const k = document.createElement('em');
            k.textContent = q.slice(1, -1);
            return k;
          }
          return document.createTextNode(q);
        }),
    );
  };
}
