'use strict';
/* The instruments of the aircraft one flies, seen from outside: small, on dark glass, at the lower edge. The airliner and the fighter have nothing in common here.
   747: a real attitude ball with shading, four engines side by side with speed and temperature, the flap detents, five wheels. F-22: flat screens with thin lines: who is around,
   attitude with load and angle of attack, two nozzles from behind that open with the burner, and what still hangs in the bays. */
const Gg = {};
{
  const N = (z, w = 600) => `${w} ${z}px Dash,"Barlow Condensed","Arial Narrow",Arial,sans-serif`,
    M = (z, w = 600) => `${w} ${z}px "B612 Mono",ui-monospace,Consolas,monospace`,
    Z = (z, w = 600) => `${w} ${z}px "PingFang SC","Microsoft YaHei","Noto Sans SC",B612,Arial,sans-serif`,
    GN = '#6fe08d',
    AM = '#ffb547',
    RD = '#ff5a48',
    WH = '#eef3f5',
    DM = 'rgba(214,226,233,.58)';
  const lay = {};
  /* what never changes is painted once */
  const still = (k, w, h, fn) => {
    if (!lay[k]) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      fn(c.getContext('2d'));
      lay[k] = c;
    }
    return lay[k];
  };
  const glass = (g, x, y, w, h, r, a = 0.5) => {
    const b = g.createLinearGradient(x, y, x, y + h);
    b.addColorStop(0, `rgba(10,16,21,${a * 0.82})`);
    b.addColorStop(1, `rgba(4,8,11,${a})`);
    g.fillStyle = b;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
    g.strokeStyle = 'rgba(210,228,238,.13)';
    g.lineWidth = 1.5;
    g.stroke();
  };

  /* ---------- the ball: a globe with the horizon round it, turned as the aircraft is ---------- */
  const lat = (g, R, q, p, l0, l1, first) => {
    const cq = Math.cos(q),
      sq = Math.sin(q),
      cp = Math.cos(p),
      sp = Math.sin(p);
    let on = !first;
    for (let i = 0; i <= 28; i++) {
      const l = l0 + ((l1 - l0) * i) / 28,
        x = cq * Math.sin(l),
        y = sq * cp - cq * Math.cos(l) * sp,
        z = sq * sp + cq * Math.cos(l) * cp;
      if (z < -0.02) {
        on = false;
        continue;
      }
      on ? g.lineTo(x * R, -y * R) : g.moveTo(x * R, -y * R);
      on = true;
    }
  };
  const ball = (g, X, Y, R, pitch, bank, slip) => {
    const p = clamp(pitch, -1.45, 1.45);
    g.save();
    g.translate(X, Y);
    g.save();
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.clip();
    g.rotate(-bank);
    let b = g.createLinearGradient(0, -R, 0, R);
    b.addColorStop(0, '#6b4c2c');
    b.addColorStop(1, '#33241a');
    g.fillStyle = b;
    g.fillRect(-R, -R, 2 * R, 2 * R);
    /* the sky half of the globe */
    b = g.createLinearGradient(0, -R, 0, R);
    b.addColorStop(0, '#1d4f80');
    b.addColorStop(1, '#5d97bf');
    g.fillStyle = b;
    g.beginPath();
    lat(g, R, 0, p, -Math.PI / 2, Math.PI / 2, 1);
    g.arc(0, 0, R + 1, 0, Math.PI, true);
    g.closePath();
    g.fill();
    g.strokeStyle = '#f2f5f6';
    g.lineWidth = R * 0.026;
    g.beginPath();
    lat(g, R, 0, p, -Math.PI / 2, Math.PI / 2, 1);
    g.stroke();
    /* every ten degrees, the short ones in between; a globe squeezes them towards its edge, so they are spread a little */
    g.lineCap = 'round';
    g.fillStyle = 'rgba(255,255,255,.86)';
    g.font = N(R * 0.17);
    g.textBaseline = 'middle';
    for (let d = -80; d <= 80; d += 10) {
      if (!d) continue;
      const q = d * DEG;
      if (Math.abs(q - p) > 1.05) continue;
      const w = d % 20 ? 0.13 : 0.3;
      g.strokeStyle = 'rgba(255,255,255,.8)';
      g.lineWidth = R * 0.016;
      g.beginPath();
      lat(g, R, q, p, -w / Math.cos(q), w / Math.cos(q), 1);
      g.stroke();
      if (d % 20 === 0) {
        const y = -Math.sin(q - p) * R;
        g.textAlign = 'right';
        g.fillText(Math.abs(d), -R * 0.36, y);
        g.textAlign = 'left';
        g.fillText(Math.abs(d), R * 0.36, y);
      }
    }
    g.restore();
    /* light from above, the edge in shadow */
    b = g.createRadialGradient(-R * 0.3, -R * 0.42, R * 0.1, 0, 0, R);
    b.addColorStop(0, 'rgba(255,255,255,.17)');
    b.addColorStop(0.45, 'rgba(255,255,255,0)');
    b.addColorStop(0.8, 'rgba(0,0,0,.16)');
    b.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = b;
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.fill();
    /* the bank scale stands still, the pointer turns with the sky */
    g.strokeStyle = 'rgba(238,243,245,.85)';
    for (const d of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
      const a = d * DEG,
        l = d % 30 ? 0.07 : 0.13;
      g.lineWidth = d % 30 ? R * 0.018 : R * 0.03;
      g.beginPath();
      g.moveTo(Math.sin(a) * R * 1.05, -Math.cos(a) * R * 1.05);
      g.lineTo(Math.sin(a) * R * (1.05 + l), -Math.cos(a) * R * (1.05 + l));
      g.stroke();
    }
    g.fillStyle = WH;
    g.beginPath();
    g.moveTo(0, -R * 1.04);
    g.lineTo(R * 0.075, -R * 1.17);
    g.lineTo(-R * 0.075, -R * 1.17);
    g.fill();
    g.save();
    g.rotate(-bank);
    g.fillStyle = Math.abs(bank) > 0.62 ? AM : WH;
    g.beginPath();
    g.moveTo(0, -R * 0.97);
    g.lineTo(R * 0.085, -R * 0.81);
    g.lineTo(-R * 0.085, -R * 0.81);
    g.fill();
    /* slips it, the little bar moves out from under the pointer */
    g.fillRect(-R * 0.085 + clamp(slip, -1, 1) * R * 0.2, -R * 0.785, R * 0.17, R * 0.038);
    g.restore();
    /* the aircraft */
    g.lineJoin = 'round';
    for (const [w, c] of [[0.1, 'rgba(0,0,0,.85)'], [0.052, '#ffd23f']]) {
      g.strokeStyle = c;
      g.lineWidth = R * w;
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(s * R * 0.66, 0);
        g.lineTo(s * R * 0.3, 0);
        g.lineTo(s * R * 0.3, R * 0.09);
      }
      g.moveTo(-0.01, 0);
      g.lineTo(0.01, 0);
      g.stroke();
    }
    g.restore();
  };

  /* ================= 747 ================= 640 x 300 */
  const EG = [0, 0, 0, 0];
  Gg.jumbo = (c, D, zh) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 640, 300);
    g.drawImage(
      still('j' + zh, 640, 300, (q) => {
        glass(q, 2, 2, 636, 296, 26, 0.68);
        q.strokeStyle = 'rgba(210,228,238,.1)';
        q.lineWidth = 1.5;
        for (const x of [262, 494]) {
          q.beginPath();
          q.moveTo(x, 26);
          q.lineTo(x, 274);
          q.stroke();
        }
        /* engines: the frame of each tape */
        for (let i = 0; i < 4; i++) {
          const x = 294 + i * 52;
          q.fillStyle = 'rgba(255,255,255,.07)';
          q.fillRect(x - 9, 58, 18, 128);
          q.fillRect(x - 9, 212, 18, 44);
          q.strokeStyle = 'rgba(214,226,233,.42)';
          q.lineWidth = 1.5;
          for (const k of [0, 0.25, 0.5, 0.75, 1]) {
            const y = 186 - 128 * (k / 1.1);
            q.beginPath();
            q.moveTo(x - 13, y);
            q.lineTo(x - 9, y);
            q.stroke();
          }
          q.fillStyle = RD;
          q.fillRect(x - 13, 186 - (128 * 1.04) / 1.1, 26, 2.5);
          q.fillRect(x - 13, 212 + 4, 26, 2.5);
        }
        q.fillStyle = DM;
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.font = N(17);
        q.fillText('N1', 268 + 212, 176);
        q.fillText('EGT', 268 + 210, 247);
        /* flaps: the detents of the real lever */
        q.font = Z(15);
        q.textAlign = 'left';
        q.fillText(zh ? '襟翼' : 'FLAP', 514, 32);
        q.fillText(zh ? '起落架' : 'GEAR', 514, 206);
      }),
      0,
      0,
    );
    /* the ball lags a little and never jumps */
    ball(g, 132, 156, 98, D.pitch, D.bank, clamp((S.slip || 0) / 22, -1, 1));
    /* engines */
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    D.eng.forEach((e, i) => {
      const x = 294 + i * 52,
        k = e.lost ? 0 : clamp(e.n1 / 1.1, 0, 1),
        run = e.on && !e.lost,
        /* the temperature follows the speed, but slowly, and a fire drives it off the scale */
        et = (EG[i] += ((e.fire ? 1.08 : run ? 0.42 + 0.5 * e.n1 : 0.1) - EG[i]) * (e.fire ? 0.09 : 0.03));
      const fl = ((G.t * 3) | 0) % 2;
      g.fillStyle = e.lost ? '#5b2a26' : e.fire ? RD : D.rev && run ? GN : run ? WH : AM;
      if (k > 0) g.fillRect(x - 9, 186 - 128 * k, 18, 128 * k);
      /* what the lever asks for */
      if (!e.lost) {
        const y = 186 - 128 * clamp((0.22 + 0.82 * D.thr) / 1.1, 0, 1);
        g.fillStyle = GN;
        g.beginPath();
        g.moveTo(x + 11, y);
        g.lineTo(x + 19, y - 5.5);
        g.lineTo(x + 19, y + 5.5);
        g.fill();
      }
      const h = 44 * clamp(et, 0, 1);
      g.fillStyle = et > 0.93 ? RD : et > 0.86 ? AM : '#b9c7cf';
      if (!e.lost) g.fillRect(x - 9, 256 - h, 18, h);
      g.font = N(e.lost || e.fire || (D.rev && run) ? 19 : 25);
      g.fillStyle = e.lost ? RD : e.fire ? (fl ? RD : '#ffd9d3') : D.rev && run ? GN : run ? WH : AM;
      g.fillText(e.lost ? '—' : e.fire ? 'FIRE' : D.rev && run ? 'REV' : String(Math.round(e.n1 * 104)), x, 40);
      g.font = N(16);
      g.fillStyle = DM;
      g.fillText(i + 1, x, 274);
    });
    /* flaps: the lever in its gate, and where the flaps really are. Between two detents they are on their way */
    const DT = [0, 1, 5, 10, 20, 25, 30],
      x0 = 548,
      ya = 52,
      yb = 176,
      fd = clamp(D.flap, 0, 1) * 30;
    let k = 0;
    while (k < 5 && fd > DT[k + 1]) k++;
    const yf = ya + ((yb - ya) * (k + (fd - DT[k]) / (DT[k + 1] - DT[k]))) / 6,
      set = S.flapSet ?? D.flap,
      mv = Math.abs(set - D.flap) > 0.015;
    g.strokeStyle = 'rgba(214,226,233,.4)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, ya);
    g.lineTo(x0, yb);
    g.stroke();
    g.font = N(18);
    DT.forEach((d, i) => {
      const y = ya + ((yb - ya) * i) / 6,
        at = Math.abs(yf - y) < 5;
      g.fillStyle = at ? (d ? GN : WH) : DM;
      g.fillRect(x0 - 5, y - 1, 10, 2);
      g.textAlign = 'right';
      g.fillText(d ? d : zh ? '收' : 'UP', x0 - 12, y);
    });
    g.fillStyle = fd > 0.3 ? 'rgba(111,224,141,.85)' : 'rgba(238,243,245,.6)';
    g.fillRect(x0 - 2, ya, 4, yf - ya);
    g.fillStyle = mv ? AM : fd > 0.3 ? GN : WH;
    g.beginPath();
    g.moveTo(x0 + 5, yf);
    g.lineTo(x0 + 17, yf - 8);
    g.lineTo(x0 + 17, yf + 8);
    g.fill();
    /* the wing from the side: the flap comes out and down */
    g.save();
    g.translate(576, 108);
    g.strokeStyle = 'rgba(238,243,245,.75)';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(2, 0);
    g.quadraticCurveTo(6, -9, 34, -3);
    g.moveTo(2, 0);
    g.quadraticCurveTo(12, 5, 34, -0.5);
    g.stroke();
    g.translate(33 + 5 * D.flap, -1 + 3 * D.flap);
    g.rotate(D.flap * 0.72);
    g.strokeStyle = fd > 0.3 ? GN : 'rgba(238,243,245,.75)';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(15, 1);
    g.stroke();
    g.restore();
    if (D.spd > 0.05) {
      g.textAlign = 'center';
      g.font = Z(14);
      g.fillStyle = AM;
      g.fillText(zh ? '减速板' : 'SPD BRK', 598, 150);
    }
    /* five legs where they stand under the aircraft: nose, wings, body. Hatched while they move */
    const dn = D.gear > 0.97,
      up = D.gear < 0.03;
    for (const [x, y] of [[568, 228], [534, 250], [602, 250], [555, 268], [581, 268]]) {
      g.beginPath();
      g.roundRect(x - 10, y - 7, 20, 14, 4);
      if (up) {
        g.strokeStyle = 'rgba(214,226,233,.34)';
        g.lineWidth = 1.5;
        g.stroke();
      } else if (dn) {
        g.fillStyle = GN;
        g.fill();
      } else {
        g.save();
        g.clip();
        g.strokeStyle = AM;
        g.lineWidth = 3;
        for (let q = -2; q < 5; q++) {
          g.beginPath();
          g.moveTo(x - 16 + q * 7, y + 8);
          g.lineTo(x - 2 + q * 7, y - 8);
          g.stroke();
        }
        g.restore();
      }
    }
  };

  /* ================= F-22 ================= 900 x 300: three flat screens */
  const LN = 'rgba(150,232,214,.9)',
    LD = 'rgba(150,232,214,.36)',
    LT = 'rgba(178,232,220,.72)',
    v = new THREE.Vector3();
  /* the outline from above, nose up, metres */
  const OUT = [[0, -9.5], [0.75, -6.6], [1.5, -4.2], [2.05, -1.9], [6.7, 2.9], [6.55, 4.4], [2.6, 5.7], [4.4, 7.6], [4.3, 8.7], [1.9, 9.1], [1.5, 8.6], [0.7, 8.9], [0, 8.3]];
  Gg.raptor = (c, D, zh) => {
    const g = c.getContext('2d'),
      s = Fj.s;
    if (!s) return;
    g.clearRect(0, 0, 900, 300);
    g.drawImage(
      still('r' + zh, 900, 300, (q) => {
        for (const [x, w] of [[2, 276], [288, 276], [574, 324]]) {
          glass(q, x, 2, w, 296, 10, 0.74);
          /* a screen has keys round it */
          q.fillStyle = 'rgba(210,228,238,.14)';
          for (let i = 0; i < 5; i++) q.fillRect(x + w * (0.2 + i * 0.15) - 9, 291, 18, 3);
        }
        q.strokeStyle = LD;
        q.lineWidth = 1.3;
        for (const r of [38, 76, 114]) {
          q.beginPath();
          q.arc(140, 150, r, 0, TAU);
          q.stroke();
        }
        q.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          q.moveTo(140 + Math.sin(a) * 114, 150 - Math.cos(a) * 114);
          q.lineTo(140 + Math.sin(a) * (i % 3 ? 121 : 126), 150 - Math.cos(a) * (i % 3 ? 121 : 126));
        }
        q.stroke();
        q.fillStyle = LD;
        q.font = M(13);
        q.textBaseline = 'middle';
        q.textAlign = 'left';
        q.fillText('4', 182, 122);
        q.fillText('8', 220, 95);
      }),
      0,
      0,
    );
    g.textBaseline = 'middle';
    /* ---------- who is around, nose up; the rings are four, eight and twelve kilometres */
    const hd = D.hdg * DEG,
      ch = Math.cos(hd),
      sh = Math.sin(hd),
      pt = (p) => {
        const x = p.x - S.pos.x,
          z = p.z - S.pos.z,
          l = Math.hypot(x, z) || 1,
          m = Math.min(l / 1000 / 12, 1) * 114;
        return [140 + ((x * ch + z * sh) / l) * m, 150 - ((x * sh - z * ch) / l) * m, l];
      };
    g.lineWidth = 2;
    g.strokeStyle = LN;
    g.beginPath();
    g.moveTo(140, 141);
    g.lineTo(146, 157);
    g.lineTo(140, 153);
    g.lineTo(134, 157);
    g.closePath();
    g.stroke();
    /* what the nose can see */
    g.strokeStyle = LD;
    g.lineWidth = 1.3;
    g.beginPath();
    for (const q of [-0.52, 0.52]) {
      g.moveTo(140, 141);
      g.lineTo(140 + Math.sin(q) * 114, 150 - Math.cos(q) * 114);
    }
    g.stroke();
    const sw = Math.sin(G.t * 2.1) * 0.52;
    g.beginPath();
    g.moveTo(140, 141);
    g.lineTo(140 + Math.sin(sw) * 112, 150 - Math.cos(sw) * 112);
    g.stroke();
    g.fillStyle = LN;
    for (const p of Ft.L) {
      if (p.w > 0 || p.o) continue;
      const [x, y, l] = pt(p);
      if (l < 12500) g.fillRect(x - 2.5, y - 2.5, 5, 5);
    }
    for (const q of Ic.L) {
      if (!q || q.dead) continue;
      const [x, y] = pt(q.p),
        lk = q.lk === 2 && ((G.t * 6) | 0) % 2;
      v.copy(q.v).normalize();
      const a = Math.atan2(v.x * ch + v.z * sh, v.x * sh - v.z * ch);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = q.lk ? RD : AM;
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(6, 6);
      g.lineTo(-6, 6);
      g.fill();
      g.restore();
      if (lk) {
        g.strokeStyle = RD;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(140, 150);
        g.stroke();
      }
    }
    for (const m of Rx.M) {
      const [x, y] = pt(m.p),
        me = m.tgt === Ic.me;
      g.fillStyle = me ? RD : WH;
      g.beginPath();
      g.arc(x, y, me ? 4.5 : 3, 0, TAU);
      g.fill();
    }
    g.textAlign = 'center';
    g.font = M(16, 700);
    if (Ic.th) {
      const fl = ((G.t * (Ic.th === 3 ? 8 : 4)) | 0) % 2;
      g.fillStyle = Ic.th > 1 ? (fl ? RD : '#7a2a22') : AM;
      g.fillText((zh ? ['', '被扫描', '被锁定', '导弹来袭'] : ['', 'SEARCH', 'LOCKED', 'MISSILE'])[Ic.th], 140, 24);
    }
    /* ---------- attitude: flat, open, only lines */
    const X = 426,
      Y = 146,
      R = 92;
    g.save();
    g.beginPath();
    g.arc(X, Y, R, 0, TAU);
    g.clip();
    g.translate(X, Y);
    g.rotate(-D.bank);
    const pp = 2.5,
      y0 = (D.pitch / DEG) * pp;
    g.fillStyle = 'rgba(46,92,128,.34)';
    g.fillRect(-R * 1.5, y0 - 600, R * 3, 600);
    g.fillStyle = 'rgba(92,70,46,.4)';
    g.fillRect(-R * 1.5, y0, R * 3, 600);
    g.strokeStyle = LN;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-R, y0);
    g.lineTo(R, y0);
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(150,232,214,.62)';
    g.fillStyle = 'rgba(150,232,214,.62)';
    g.font = M(12);
    for (let d = -90; d <= 90; d += 10) {
      const y = y0 - d * pp;
      if (!d || Math.abs(y) > R) continue;
      const w = d % 30 ? 17 : 32;
      g.setLineDash(d < 0 ? [5, 4] : []);
      g.beginPath();
      g.moveTo(-w, y);
      g.lineTo(w, y);
      g.stroke();
      if (d % 30 === 0) g.fillText(Math.abs(d), w + 14, y);
    }
    g.setLineDash([]);
    g.restore();
    g.strokeStyle = LD;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(X, Y, R, 0, TAU);
    g.stroke();
    for (const d of [-60, -30, 0, 30, 60]) {
      const a = d * DEG;
      g.beginPath();
      g.moveTo(X + Math.sin(a) * R, Y - Math.cos(a) * R);
      g.lineTo(X + Math.sin(a) * (R + 8), Y - Math.cos(a) * (R + 8));
      g.stroke();
    }
    g.save();
    g.translate(X, Y);
    g.rotate(-D.bank);
    g.fillStyle = LN;
    g.beginPath();
    g.moveTo(0, -R + 1);
    g.lineTo(6, -R + 13);
    g.lineTo(-6, -R + 13);
    g.fill();
    g.restore();
    g.strokeStyle = WH;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(X - 40, Y);
    g.lineTo(X - 15, Y);
    g.lineTo(X - 7, Y + 9);
    g.lineTo(X, Y);
    g.lineTo(X + 7, Y + 9);
    g.lineTo(X + 15, Y);
    g.lineTo(X + 40, Y);
    g.stroke();
    /* load on the left, angle of attack on the right, as two bows round it */
    const bow = (k, l, col, txt, nm) => {
      const a0 = l ? Math.PI - 0.62 : 0.62,
        dir = l ? 1 : -1;
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(150,232,214,.14)';
      g.beginPath();
      g.arc(X, Y, R + 16, l ? Math.PI - 0.62 : -0.62, l ? Math.PI + 0.62 : 0.62);
      g.stroke();
      if (k > 0.01) {
        g.strokeStyle = col;
        g.beginPath();
        g.arc(X, Y, R + 16, a0, a0 + dir * 1.24 * k, !l);
        g.stroke();
      }
      g.fillStyle = col;
      g.font = M(17, 700);
      g.textAlign = l ? 'left' : 'right';
      g.fillText(txt, l ? 304 : 548, 262);
      g.fillStyle = LT;
      g.font = Z(13);
      g.fillText(nm, l ? 304 : 548, 279);
    };
    const al = (S.al || 0) / DEG;
    bow(clamp(Math.abs(s.g) / 9, 0, 1), 1, s.g > 8 ? RD : s.g > 6 ? AM : LN, s.g.toFixed(1), 'G');
    bow(clamp(Math.abs(al) / 30, 0, 1), 0, Math.abs(al) > 22 ? AM : LN, al.toFixed(0) + '°', zh ? '迎角' : 'AOA');
    g.textAlign = 'center';
    g.fillStyle = S.V > 340 ? AM : LN;
    g.font = M(20, 700);
    g.fillText('M ' + (S.V / 340).toFixed(2), X, 268);
    /* ---------- the nozzles from behind: flat, wide, and they open when the burner is lit */
    for (const i of [0, 1]) {
      const x = 622 + i * 62,
        ab = clamp(s.ab || 0, 0, 1),
        th = clamp(s.thr ?? S.thr, 0, 1),
        op = 5 + 5 * (1 - th) + 13 * ab,
        w = 21;
      g.fillStyle = 'rgba(0,0,0,.55)';
      g.beginPath();
      g.moveTo(x - w, 72 - op);
      g.lineTo(x + w, 72 - op);
      g.lineTo(x + w, 72 + op);
      g.lineTo(x - w, 72 + op);
      g.closePath();
      g.fill();
      const b = g.createRadialGradient(x, 72, 1, x, 72, w * 1.1);
      b.addColorStop(0, ab > 0.05 ? `rgba(255,${(214 + 30 * ab) | 0},180,${0.55 + 0.45 * ab})` : `rgba(255,150,84,${0.12 + 0.35 * th})`);
      b.addColorStop(0.55, ab > 0.05 ? `rgba(255,128,60,${0.35 + 0.4 * ab})` : `rgba(210,82,36,${0.05 + 0.2 * th})`);
      b.addColorStop(1, 'rgba(90,40,120,0)');
      g.fillStyle = b;
      g.fill();
      g.strokeStyle = LN;
      g.lineWidth = 1.8;
      g.stroke();
      /* the two flaps, seen from their edge */
      g.beginPath();
      for (const e of [-1, 1]) {
        g.moveTo(x - w - 4, 72 + e * 24);
        g.lineTo(x - w, 72 + e * op);
        g.moveTo(x + w + 4, 72 + e * 24);
        g.lineTo(x + w, 72 + e * op);
        g.moveTo(x - w - 4, 72 + e * 24);
        g.lineTo(x + w + 4, 72 + e * 24);
        for (const q of [-0.33, 0.33]) {
          g.moveTo(x + (w + 4) * q, 72 + e * 24);
          g.lineTo(x + w * q, 72 + e * op);
        }
      }
      g.strokeStyle = LD;
      g.lineWidth = 1.3;
      g.stroke();
      /* a bar under each: dry thrust, then the burner in another colour */
      const tw = 46,
        tx = x - 23,
        tt = th * 0.68 + ab * 0.32;
      g.fillStyle = 'rgba(150,232,214,.14)';
      g.fillRect(tx, 112, tw, 7);
      g.fillStyle = LN;
      g.fillRect(tx, 112, tw * Math.min(tt, 0.68), 7);
      if (ab > 0.02) {
        g.fillStyle = AM;
        g.fillRect(tx + tw * 0.68, 112, tw * 0.32 * ab, 7);
      }
      g.fillStyle = ab > 0.05 ? AM : LN;
      g.font = M(15, 700);
      g.textAlign = 'center';
      g.fillText(Math.round(th * 100 + ab * 50), x, 135);
    }
    /* wheels and flaps, small */
    const gd = s.st?.gear ?? 0;
    g.font = Z(14);
    g.fillStyle = LT;
    g.textAlign = 'left';
    g.fillText(zh ? '起落架' : 'GEAR', 598, 172);
    for (const [x, y] of [[668, 166], [656, 178], [680, 178]]) {
      g.beginPath();
      g.arc(x, y, 4.2, 0, TAU);
      if (gd > 0.97) {
        g.fillStyle = GN;
        g.fill();
      } else {
        g.strokeStyle = gd > 0.03 ? AM : LD;
        g.lineWidth = 1.5;
        g.stroke();
      }
    }
    const row = (y, n, val, k, col) => {
      g.textAlign = 'left';
      g.font = Z(15);
      g.fillStyle = LT;
      g.fillText(n, 598, y);
      g.textAlign = 'right';
      g.font = M(16, 700);
      g.fillStyle = k ? col || LN : RD;
      g.fillText(val, 712, y);
    };
    row(204, zh ? '导弹' : 'MSL', Fj.msl, Fj.msl);
    row(226, zh ? '炸弹' : 'BMB', Fj.bmb, Fj.bmb);
    row(248, zh ? '核弹' : 'NUK', Fj.nkt > 0 ? 'T-' + Math.ceil(Fj.nkt) : Fj.nb > 0 ? (zh ? '舱门开' : 'OPEN') : Fj.nks, Fj.nks || Fj.nkt > 0, Fj.nkt > 0 || Fj.nb > 0 ? RD : LN);
    row(270, zh ? '热焰' : 'FLR', Ic.fl, Ic.fl);
    row(292, zh ? '机体' : 'HULL', Math.max(0, Math.round((clamp(Fj.hp, 0, 3) / 3) * 100)) + '%', Fj.hp > 1, Fj.hp < 3 ? AM : LN);
    /* ---------- the bays from above, and what is left in them. Which door is open shows */
    const ox = 810,
      oy = 152,
      k = 13;
    g.strokeStyle = Fj.hp < 2 ? RD : Fj.hp < 3 ? AM : LN;
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.beginPath();
    OUT.forEach(([x, y], i) => (i ? g.lineTo(ox + x * k, oy + y * k) : g.moveTo(ox + x * k, oy + y * k)));
    for (let i = OUT.length - 2; i > 0; i--) g.lineTo(ox - OUT[i][0] * k, oy + OUT[i][1] * k);
    g.closePath();
    g.stroke();
    const bay = (x, y, w, h, o) => {
      g.strokeStyle = o > 0.1 ? AM : LD;
      g.lineWidth = o > 0.1 ? 2 : 1.3;
      g.strokeRect(ox + x * k, oy + y * k, w * k, h * k);
    };
    bay(-1.15, -2.1, 1.08, 4.1, s.bo2 ?? s.st?.bay ?? 0);
    bay(0.07, -2.1, 1.08, 4.1, s.bo2 ?? s.st?.bay ?? 0);
    bay(-2.1, -1.5, 0.72, 3.2, s.st?.side ?? 0);
    bay(1.38, -1.5, 0.72, 3.2, s.st?.side ?? 0);
    const gone = (sd, i) => Fj.ac?.ms[sd + i]?.gone;
    for (const sd of ['L', 'R'])
      for (const i of [0, 1, 2, 3]) {
        const e = sd === 'R' ? 1 : -1,
          x = i === 3 ? 1.74 : 0.28 + i * 0.33,
          y = i === 3 ? -1.2 : -1.8 + (i & 1) * 0.12,
          l = i === 3 ? 2.6 : 3.4;
        if (gone(sd, i)) continue;
        g.strokeStyle = i === 3 ? '#9fd8ff' : WH;
        g.lineWidth = i === 3 ? 3 : 3.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ox + e * x * k, oy + y * k);
        g.lineTo(ox + e * x * k, oy + (y + l) * k);
        g.stroke();
        g.lineCap = 'butt';
      }
  };
}
