/* Flight deck and live instrument screens. */
const Pit = {};
{
  const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const F = (z, w = 700) => `${w} ${z}px B612,"Segoe UI",Arial,sans-serif`;
  const W = '#f4f4f4',
    GN = '#2bff5e',
    MG = '#ff5cff',
    CY = '#3de8ff',
    AM = '#ffb01f',
    RD = '#ff2d20';
  Pit.pfd = cv(640, 640);
  Pit.nd = cv(640, 640);
  Pit.eic = cv(640, 640);
  /* D: flight data passed in by the game */
  Pit.drawPFD = (c, D) => {
    const g = c.getContext('2d'),
      N = 640;
    g.fillStyle = '#000';
    g.fillRect(0, 0, N, N);
    g.textBaseline = 'middle';
    const cx = 300,
      cy = 300,
      k = 7.4;
    g.save();
    g.beginPath();
    g.roundRect(128, 120, 344, 360, 26);
    g.clip();
    g.translate(cx, cy);
    g.rotate(-D.bank);
    const py = (D.pitch / DEG) * k;
    g.fillStyle = '#1c74d8';
    g.fillRect(-500, -900, 1000, 900 + py);
    g.fillStyle = '#7c4a16';
    g.fillRect(-500, py, 1000, 900);
    g.strokeStyle = g.fillStyle = W;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-500, py);
    g.lineTo(500, py);
    g.stroke();
    g.font = F(17);
    g.textAlign = 'center';
    for (let d = -60; d <= 60; d += 2.5) {
      if (!d) continue;
      const y = py - d * k;
      if (y < -150 || y > 150) continue;
      const w = d % 10 === 0 ? 58 : d % 5 === 0 ? 30 : 15;
      g.beginPath();
      g.moveTo(-w, y);
      g.lineTo(w, y);
      g.stroke();
      if (d % 10 === 0) {
        g.fillText(Math.abs(d), -w - 20, y);
        g.fillText(Math.abs(d), w + 20, y);
      }
    }
    g.restore();
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = W;
    g.lineWidth = 3;
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
      const r = a * DEG,
        l = a % 30 === 0 ? 22 : 12;
      g.beginPath();
      g.moveTo(Math.sin(r) * 172, -Math.cos(r) * 172);
      g.lineTo(Math.sin(r) * (172 + l), -Math.cos(r) * (172 + l));
      g.stroke();
    }
    g.rotate(-D.bank);
    g.fillStyle = Math.abs(D.bank) > 0.61 ? AM : W;
    g.beginPath();
    g.moveTo(0, -170);
    g.lineTo(-11, -150);
    g.lineTo(11, -150);
    g.fill();
    g.restore();
    g.fillStyle = '#000';
    g.strokeStyle = W;
    g.lineWidth = 3;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + s * 150, cy - 6);
      g.lineTo(cx + s * 62, cy - 6);
      g.lineTo(cx + s * 62, cy + 24);
      g.lineTo(cx + s * 74, cy + 24);
      g.lineTo(cx + s * 74, cy + 7);
      g.lineTo(cx + s * 150, cy + 7);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.fillRect(cx - 7, cy - 7, 14, 14);
    g.strokeRect(cx - 7, cy - 7, 14, 14);
    /* speed tape */
    const kt = D.kt;
    g.fillStyle = '#4b5158';
    g.fillRect(24, 120, 88, 360);
    g.save();
    g.beginPath();
    g.rect(24, 120, 100, 360);
    g.clip();
    g.fillStyle = g.strokeStyle = W;
    g.font = F(22);
    g.textAlign = 'right';
    for (let v = Math.floor((kt - 60) / 10) * 10; v < kt + 62; v += 10) {
      if (v < 30) continue;
      const y = cy - (v - kt) * 3.2;
      g.beginPath();
      g.moveTo(98, y);
      g.lineTo(112, y);
      g.stroke();
      if (v % 20 === 0) g.fillText(v, 92, y);
    }
    const by = (v) => cy - (v - kt) * 3.2;
    g.fillStyle = RD;
    for (let y = by(D.vs1); y < 490; y += 14) g.fillRect(112, y, 10, 8);
    for (let y = by(D.vmo); y > 110; y -= 14) g.fillRect(112, y - 8, 10, 8);
    g.fillStyle = AM;
    g.fillRect(113, by(D.vs1 * 1.13), 4, D.vs1 * 0.13 * 3.2);
    if (D.vref) {
      g.fillStyle = GN;
      g.textAlign = 'left';
      g.fillText('◂', 98, by(D.vref));
    }
    g.restore();
    const box = (x, y, w, h, t, z = 30, col = W) => {
      g.fillStyle = '#000';
      g.strokeStyle = W;
      g.lineWidth = 2.5;
      g.fillRect(x, y - h / 2, w, h);
      g.strokeRect(x, y - h / 2, w, h);
      g.fillStyle = col;
      g.font = F(z);
      g.textAlign = 'right';
      g.fillText(t, x + w - 7, y + 2);
    };
    box(20, cy, 78, 48, Math.max(30, Math.round(kt)), 32, kt < D.vs1 * 1.05 && !D.gnd ? RD : W);
    /* altitude tape */
    const al = D.alt;
    g.fillStyle = '#4b5158';
    g.fillRect(488, 120, 92, 360);
    g.save();
    g.beginPath();
    g.rect(488, 120, 92, 360);
    g.clip();
    g.fillStyle = g.strokeStyle = W;
    g.font = F(19);
    g.textAlign = 'left';
    for (let v = Math.floor((al - 420) / 100) * 100; v < al + 430; v += 100) {
      const y = cy - (v - al) * 0.42;
      g.beginPath();
      g.moveTo(488, y);
      g.lineTo(502, y);
      g.stroke();
      if (v % 200 === 0) g.fillText(v, 506, y);
    }
    g.restore();
    box(502, cy, 96, 48, Math.round(al / 10) * 10, 28);
    g.fillStyle = '#4b5158';
    g.beginPath();
    g.moveTo(600, 190);
    g.lineTo(618, 190);
    g.lineTo(636, 250);
    g.lineTo(636, 350);
    g.lineTo(618, 410);
    g.lineTo(600, 410);
    g.fill();
    const v = clamp(D.vs / 1000, -6, 6),
      vy =
        cy -
        Math.sign(v) *
          Math.min(
            100,
            Math.abs(v) <= 1
              ? Math.abs(v) * 46
              : Math.abs(v) <= 2
                ? 46 + (Math.abs(v) - 1) * 30
                : 76 + (Math.abs(v) - 2) * 6,
          );
    g.strokeStyle = W;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(660, cy);
    g.lineTo(606, vy);
    g.stroke();
    if (Math.abs(D.vs) > 400) {
      g.fillStyle = W;
      g.font = F(18);
      g.textAlign = 'right';
      g.fillText(Math.abs(Math.round(D.vs / 50) * 50), 636, v > 0 ? 168 : 432);
    }
    /* heading */
    g.save();
    g.beginPath();
    g.rect(128, 520, 344, 110);
    g.clip();
    g.translate(cx, 760);
    g.fillStyle = '#4b5158';
    g.beginPath();
    g.arc(0, 0, 215, 0, TAU);
    g.fill();
    g.fillStyle = g.strokeStyle = W;
    g.font = F(20);
    g.textAlign = 'center';
    for (let d = 0; d < 360; d += 5) {
      const a = (d - D.hdg) * DEG;
      if (Math.cos(a) < 0.6) continue;
      const q = d % 10 === 0 ? 14 : 7;
      g.beginPath();
      g.moveTo(Math.sin(a) * 215, -Math.cos(a) * 215);
      g.lineTo(Math.sin(a) * (215 - q), -Math.cos(a) * (215 - q));
      g.lineWidth = 2.5;
      g.stroke();
      if (d % 30 === 0) {
        g.save();
        g.translate(Math.sin(a) * 186, -Math.cos(a) * 186);
        g.rotate(a);
        g.fillText(d / 10, 0, 0);
        g.restore();
      }
    }
    g.restore();
    g.fillStyle = W;
    g.beginPath();
    g.moveTo(cx, 545);
    g.lineTo(cx - 9, 530);
    g.lineTo(cx + 9, 530);
    g.fill();
    /* ILS, radio altitude, modes */
    if (D.ils) {
      g.strokeStyle = W;
      g.lineWidth = 2;
      for (const o of [-70, -35, 35, 70]) {
        g.beginPath();
        g.arc(cx + o, 500, 4, 0, TAU);
        g.stroke();
        g.beginPath();
        g.arc(480, cy + o, 4, 0, TAU);
        g.stroke();
      }
      g.fillStyle = MG;
      const dm = (x, y) => {
        g.beginPath();
        g.moveTo(x - 9, y);
        g.lineTo(x, y - 9);
        g.lineTo(x + 9, y);
        g.lineTo(x, y + 9);
        g.fill();
      };
      dm(cx + clamp(D.ils.loc * 28, -84, 84), 500);
      dm(480, cy - clamp(D.ils.gs * 50, -84, 84));
      g.font = F(17);
      g.textAlign = 'left';
      g.fillText('ILS ' + D.ils.n + '  DME ' + D.ils.d.toFixed(1), 128, 96);
    }
    if (D.ra < 2500 && !D.gnd) {
      g.fillStyle = D.ra < 200 ? AM : W;
      g.font = F(26);
      g.textAlign = 'center';
      g.fillText(Math.round(D.ra / (D.ra < 100 ? 5 : 10)) * (D.ra < 100 ? 5 : 10), cx, 458);
    }
    g.font = F(18);
    g.textAlign = 'center';
    g.fillStyle = GN;
    g.fillText(D.rev ? 'REV' : D.thr > 0.95 ? 'TO/GA' : 'THR', 180, 34);
    g.fillText(D.ils ? 'LOC' : 'HDG SEL', 300, 34);
    g.fillText(D.ils ? 'G/S' : 'ALT', 430, 34);
    g.strokeStyle = '#5a6066';
    g.lineWidth = 1.5;
    g.strokeRect(118, 16, 382, 36);
    g.fillStyle = D.assist ? GN : AM;
    g.fillText(D.assist ? 'FBW' : 'MAN', cx, 72);
    if (D.pull) {
      g.fillStyle = RD;
      g.font = F(34);
      g.fillText('PULL UP', cx, 430);
    } else if (D.stall) {
      g.fillStyle = RD;
      g.font = F(34);
      g.fillText('STALL', cx, 430);
    }
  };
  /* map: centre (px,pz), scale metres per pixel, heading up */
  const base = () => {
    const n = 1024,
      c = cv(n, n),
      g = c.getContext('2d'),
      im = g.createImageData(n, n),
      M = City.mask,
      k = City.MN / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = M[(((j + 0.5) * k) | 0) * City.MN + (((i + 0.5) * k) | 0)],
          o = (j * n + i) * 4,
          q = [
            [14, 34, 52],
            [58, 66, 72],
            [40, 74, 50],
            [92, 96, 102],
            [120, 112, 92],
            [70, 70, 68],
          ][v] || [58, 66, 72];
        im.data.set([...q, 255], o);
      }
    g.putImageData(im, 0, 0);
    return c;
  };
  Pit.map = (g, cx, cy, r, D, mpp, labels = !0) => {
    Pit.base ??= base();
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();
    g.fillStyle = '#0e2234';
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.translate(cx, cy);
    g.rotate(-D.hdg * DEG);
    const s = HS / 1024 / mpp;
    g.imageSmoothingEnabled = !0;
    g.drawImage(Pit.base, (HX - D.x) / mpp, (HX - D.z) / mpp, 1024 * s, 1024 * s);
    g.strokeStyle = '#fff';
    g.lineWidth = 2.5;
    for (const q of Pl.RW) {
      g.beginPath();
      g.moveTo((q.a[0] - D.x) / mpp, (q.a[1] - D.z) / mpp);
      g.lineTo((q.b[0] - D.x) / mpp, (q.b[1] - D.z) / mpp);
      g.stroke();
    }
    if (D.course) {
      g.strokeStyle = '#ff5cff';
      g.setLineDash([7, 6]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo((D.course[0] - D.x) / mpp, (D.course[1] - D.z) / mpp);
      g.lineTo((D.course[2] - D.x) / mpp, (D.course[3] - D.z) / mpp);
      g.stroke();
      g.setLineDash([]);
    }
    if (D.wp) {
      let x = (D.wp[0] - D.x) / mpp,
        y = (D.wp[1] - D.z) / mpp;
      const l = Math.hypot(x, y);
      if (l > r - 10) {
        x *= (r - 10) / l;
        y *= (r - 10) / l;
      }
      g.fillStyle = '#ff5cff';
      g.beginPath();
      g.arc(x, y, 6, 0, TAU);
      g.fill();
    }
    g.restore();
    g.fillStyle = '#fff';
    g.strokeStyle = '#07131c';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx, cy - 13);
    g.lineTo(cx + 3, cy - 3);
    g.lineTo(cx + 13, cy + 4);
    g.lineTo(cx + 3, cy + 3);
    g.lineTo(cx + 2, cy + 10);
    g.lineTo(cx - 2, cy + 10);
    g.lineTo(cx - 3, cy + 3);
    g.lineTo(cx - 13, cy + 4);
    g.lineTo(cx - 3, cy - 3);
    g.closePath();
    g.fill();
    g.stroke();
  };
  Pit.drawND = (c, D) => {
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 640, 640);
    Pit.map(g, 320, 400, 300, D, 22);
    g.fillStyle = '#000';
    g.fillRect(0, 0, 640, 92);
    g.strokeStyle = W;
    g.fillStyle = W;
    g.lineWidth = 2.5;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = F(20);
    for (let d = 0; d < 360; d += 10) {
      const a = (d - D.hdg) * DEG;
      if (Math.cos(a) < 0.2) continue;
      const x = Math.sin(a),
        y = -Math.cos(a);
      g.beginPath();
      g.moveTo(320 + x * 300, 400 + y * 300);
      g.lineTo(320 + x * (d % 30 ? 290 : 280), 400 + y * (d % 30 ? 290 : 280));
      g.stroke();
      if (d % 30 === 0) g.fillText(d / 10, 320 + x * 262, 400 + y * 262);
    }
    g.fillStyle = '#000';
    g.fillRect(272, 64, 96, 36);
    g.strokeRect(272, 64, 96, 36);
    g.fillStyle = W;
    g.font = F(26);
    g.fillText(String(Math.round(D.hdg) % 360).padStart(3, '0'), 320, 83);
    g.font = F(18);
    g.textAlign = 'left';
    g.fillText('GS ' + Math.round(D.kt), 18, 28);
    g.fillStyle = MG;
    g.textAlign = 'right';
    if (D.wpn) g.fillText(D.wpn, 622, 28);
    if (D.wpd) g.fillText((D.wpd / 1852).toFixed(1) + ' NM', 622, 54);
  };
  Pit.drawEIC = (c, D) => {
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 640, 640);
    g.textBaseline = 'middle';
    const col = (i, e) => (e.fire ? RD : !e.on || e.lost ? AM : W);
    D.eng.forEach((e, i) => {
      const x = 72 + i * 96,
        bar = (y, h, v, t, red) => {
          g.strokeStyle = '#8a9096';
          g.lineWidth = 2;
          g.strokeRect(x - 12, y, 24, h);
          g.fillStyle = e.lost ? '#333' : col(i, e);
          const k = clamp(v, 0, 1.08);
          g.fillRect(x - 10, y + h - (h * k) / 1.1, 20, (h * k) / 1.1);
          g.fillStyle = RD;
          g.fillRect(x - 18, y + h * 0.055, 36, 3);
          g.fillStyle = col(i, e);
          g.font = F(21);
          g.textAlign = 'center';
          g.fillText(e.lost ? 'XX' : t, x, y - 17);
        };
      bar(76, 150, e.n1, (e.n1 * 104).toFixed(1));
      bar(282, 120, e.fire ? 1.04 : 0.35 + e.n1 * 0.52, e.fire ? '942' : Math.round(300 + e.n1 * 520));
    });
    g.fillStyle = CY;
    g.font = F(18);
    g.textAlign = 'left';
    g.fillText('N1', 430, 150);
    g.fillText('EGT', 430, 340);
    g.font = F(19);
    let y = 80;
    for (const m of D.msg.slice(0, 9)) {
      g.fillStyle = m[1] > 1 ? RD : m[1] ? AM : W;
      g.fillText(m[0], 478, y);
      y += 27;
    }
    g.strokeStyle = W;
    g.lineWidth = 2;
    g.strokeRect(80, 470, 26, 130);
    g.fillStyle = W;
    g.fillRect(82, 472, 22, 126 * D.flap);
    g.fillStyle = GN;
    g.font = F(24);
    g.fillText('FLAPS', 120, 520);
    g.fillText(String(Math.round(D.flap * 30)), 120, 552);
    const gd = D.gear > 0.97 ? ['DOWN', GN] : D.gear < 0.03 ? ['UP', W] : ['▨▨', AM];
    g.fillStyle = gd[1];
    g.strokeStyle = gd[1];
    g.strokeRect(280, 500, 96, 44);
    g.textAlign = 'center';
    g.fillText(gd[0], 328, 524);
    g.fillStyle = CY;
    g.fillText('GEAR', 328, 568);
    g.textAlign = 'left';
    g.fillStyle = W;
    g.font = F(20);
    g.fillText('GW 250.0', 470, 520);
    g.fillText('FUEL 48.2', 470, 550);
    if (D.spd > 0.05) {
      g.fillStyle = AM;
      g.fillText('SPD BRK', 470, 580);
    }
  };
  /* ---------- 3D deck: metres, pilot's eye at the origin, aircraft centreline at x = +.53 ---------- */
  Pit.make = () => {
    const sc = (Pit.scene = new THREE.Scene()),
      R = (Pit.root = new THREE.Group());
    sc.add(R);
    const X = 0.53,
      RN = RNG(4);
    const m = (c, r = 0.7, k = 0, o = {}) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k, side: THREE.DoubleSide, ...o });
    const leather = (() => {
      const c = cv(256, 256),
        g = c.getContext('2d');
      g.fillStyle = '#808080';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const v = (90 + RN() * 90) | 0;
        g.fillStyle = `rgba(${v},${v},${v},.5)`;
        g.beginPath();
        g.arc(RN() * 256, RN() * 256, 0.6 + RN() * 1.7, 0, TAU);
        g.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    })();
    const G1 = m('#8f887b', 0.66, 0, { bumpMap: leather, bumpScale: 0.22 }),
      FR = m('#7f7a70', 0.58, 0, { bumpMap: leather, bumpScale: 0.12 }),
      G2 = m('#62513f', 0.72, 0, { bumpMap: leather, bumpScale: 0.2 }),
      BK = m('#17181a', 0.75),
      GS = m('#26221f', 0.88, 0, { bumpMap: leather, bumpScale: 0.5 }),
      CH = m('#c4c8cc', 0.28, 0.9),
      LE = m('#8a5a32', 0.55, 0, { bumpMap: leather, bumpScale: 0.4 }),
      YK = m('#1b1918', 0.5, 0, { bumpMap: leather, bumpScale: 0.2 }),
      wool = (() => {
        const c = cv(256, 256),
          g = c.getContext('2d');
        g.fillStyle = '#9a9a9a';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 5200; i++) {
          const v = (118 + RN() * 92) | 0,
            x = RN() * 256,
            y = RN() * 256,
            a = RN() * 6.3;
          g.strokeStyle = `rgba(${v},${v},${v},.42)`;
          g.lineWidth = 1 + RN() * 1.4;
          g.beginPath();
          g.arc(x, y, 1.2 + RN() * 2.6, a, a + 3.6);
          g.stroke();
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
      })(),
      SH = m('#8f8b83', 1, 0, { map: wool, bumpMap: wool, bumpScale: 2.2 }),
      KN = m('#2a2b2d', 0.5),
      GY2 = m('#94897b', 0.6);
    const add = (g, mt, x = 0, y = 0, z = 0, p = R) => {
      const o = new THREE.Mesh(g, mt);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = !0;
      p.add(o);
      return o;
    };
    const box = (w, h, d, x, y, z, mt, rx = 0, ry = 0, rz = 0, p = R) => {
      const o = add(new THREE.BoxGeometry(w, h, d), mt, x, y, z, p);
      o.rotation.set(rx, ry, rz);
      return o;
    };
    const rbox = (w, h, d, r, x, y, z, mt, rx = 0, p = R) => {
      const s = new THREE.Shape();
      const a = w / 2 - r,
        b = h / 2 - r;
      s.absarc(a, b, r, 0, Math.PI / 2);
      s.absarc(-a, b, r, Math.PI / 2, Math.PI);
      s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
      s.absarc(a, -b, r, Math.PI * 1.5, TAU);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelEnabled: !0,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
        curveSegments: 6,
      });
      g.translate(0, 0, -d / 2);
      const o = add(g, mt, x, y, z, p);
      o.rotation.x = rx;
      return o;
    };
    const quad = (p, mt) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 4, 0, 4, 4, 0, 4], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      add(g, mt);
    };
    /* one window: a solid frame with a rounded opening, bent into place */
    const RU = m('#0d0e0f', 0.5);
    Pit.pn = [];
    Pit.scr = [];
    const pane = (P, bd, mt, ex = 0.05) => {
      Pit.pn.push(P);
      const p = P.map((a) => V3(...a)),
        ux = p[1].clone().sub(p[0]).normalize(),
        n = ux.clone().cross(p[3].clone().sub(p[0])).normalize(),
        uy = n.clone().cross(ux),
        q = p.map((a) => {
          const d = a.clone().sub(p[0]);
          return new THREE.Vector2(d.dot(ux), d.dot(uy));
        }),
        c = q.reduce((a, b) => a.add(b), new THREE.Vector2()).multiplyScalar(0.25);
      const off = (d) =>
        q.map((_, i) => {
          const a = q[(i + 3) % 4],
            b = q[i],
            e = q[(i + 1) % 4],
            u = b.clone().sub(a).normalize(),
            v = e.clone().sub(b).normalize(),
            nu = new THREE.Vector2(-u.y, u.x),
            nv = new THREE.Vector2(-v.y, v.x),
            k = 1 / (1 + nu.dot(nv));
          return b.clone().add(nu.add(nv).multiplyScalar(d * k));
        });
      const O = off(-ex),
        I = off(bd),
        s = new THREE.Shape(O),
        h = new THREE.Path(),
        r = 0.085;
      for (let i = 0; i < 4; i++) {
        const a = I[(i + 3) % 4],
          b = I[i],
          e = I[(i + 1) % 4],
          s1 = b.clone().add(a.clone().sub(b).setLength(r)),
          s2 = b.clone().add(e.clone().sub(b).setLength(r));
        i ? h.lineTo(s1.x, s1.y) : h.moveTo(s1.x, s1.y);
        h.quadraticCurveTo(b.x, b.y, s2.x, s2.y);
      }
      h.closePath();
      s.holes.push(h);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.045,
        bevelEnabled: !0,
        bevelSize: 0.012,
        bevelThickness: 0.016,
        bevelSegments: 4,
        curveSegments: 10,
      });
      const B4 = new THREE.Matrix4().makeBasis(ux, uy, n).setPosition(p[0]);
      g.applyMatrix4(B4);
      add(g, mt);
      /* the rubber lip the glass sits in, and the screws that hold the frame */
      const H = h.getPoints(10),
        q3 = [];
      for (const a of H) if (!q3.length || q3.at(-1).distanceTo(V3(a.x, a.y, 0.05)) > 0.012) q3.push(V3(a.x, a.y, 0.05));
      if (q3[0].distanceTo(q3.at(-1)) < 0.02) q3.pop();
      const lip = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q3, !0, 'catmullrom', 0.3), 150, 0.0085, 8, !0);
      lip.applyMatrix4(B4);
      add(lip, RU);
      const cn = q3.reduce((a, b) => a.add(b), V3()).divideScalar(q3.length);
      let run = 0.05;
      for (let i = 0; i < q3.length; i++) {
        const a = q3[i],
          b = q3[(i + 1) % q3.length],
          l = a.distanceTo(b),
          d = b.clone().sub(a).normalize(),
          o = V3(d.y, -d.x, 0);
        if (o.dot(a.clone().sub(cn)) < 0) o.negate();
        while (run < l) {
          Pit.scr.push(a.clone().addScaledVector(d, run).addScaledVector(o, 0.027).setZ(0.0625).applyMatrix4(B4), n);
          run += 0.085;
        }
        run -= l;
      }
    };
    const bar3 = (a, b, t, mt) => {
      const A = V3(...a),
        B = V3(...b),
        o = add(new THREE.BoxGeometry(t, A.distanceTo(B), t), mt);
      o.position.copy(A).add(B).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(V3(0, 1, 0), B.sub(A).normalize());
    };
    const mir = (P, s) => {
      const q = P.map((a) => [X + s * a[0], a[1], a[2]]);
      return s > 0 ? q : [q[1], q[0], q[3], q[2]];
    };
    const a = [0, -0.2, -1.47],
      b = [1.12, -0.2, -1.13],
      c = [0.97, 0.4, -0.8],
      d = [0, 0.4, -1.09],
      e = [1.48, -0.19, -0.3],
      f = [1.29, 0.41, -0.24],
      g0 = [1.58, -0.18, 0.62],
      h0 = [1.37, 0.41, 0.58];
    for (const s of [-1, 1]) {
      pane(mir([a, b, c, d], s), 0.034, FR);
      pane(mir([b, e, f, c], s), 0.04, FR);
      pane(mir([e, g0, h0, f], s), 0.045, FR);
      const M = (p) => [X + s * p[0], p[1], p[2]],
        up = [
          [0.0, 0.6, -0.98],
          [0.5, 0.62, -0.72],
          [0.62, 0.66, -0.2],
          [0.62, 0.68, 0.7],
        ];
      quad([M(d), M(c), M(up[1]), M(up[0])], G1);
      quad([M(c), M(f), M(up[2]), M(up[1])], G1);
      quad([M(f), M(h0), M(up[3]), M(up[2])], G1);
      quad([M(up[0]), M(up[1]), M(up[2]), M(up[3])], G1);
      const lo = (p, k = 1.03, y = 1.22) => [p[0] * k, p[1] - y, p[2]];
      quad([M(b), M(e), M(lo(e)), M(lo(b))], G2);
      quad([M(e), M(g0), M(lo(g0)), M(lo(e))], G2);
      rbox(0.12, 0.09, 0.85, 0.03, X + s * 1.44, -0.3, 0.12, G2, 0);
      /* behind the last window: the side lining runs on to the back wall, and closes against the ceiling and the floor */ const E = 1.34,
        gb = [1.6, -0.17, E],
        hb = [1.4, 0.42, E],
        ub = [0.62, 0.72, E],
        lb = [1.64, -1.42, E];
      quad([M(g0), M(gb), M(hb), M(h0)], G1);
      quad([M(h0), M(hb), M(ub), M(up[3])], G1);
      quad([M(g0), M(gb), M(lb), M(lo(g0))], G2);
      quad([M([0.0, 0.72, E]), M(ub), M(up[3]), M([0.0, 0.7, 0.7])], G1);
      /* the seams between the panes and the lining are covered by a strip */ bar3(M(g0), M(h0), 0.06, FR);
      bar3(M(h0), M(f), 0.05, FR);
      bar3(M(f), M(c), 0.05, FR);
      bar3(M(c), M(d), 0.05, FR);
      bar3(M(b), M(e), 0.05, G2);
      bar3(M(e), M(g0), 0.05, G2);
      bar3(M(a), M(b), 0.045, GS);
      quad([M(b), M(lo(b)), [X + s * 1.75, -1.45, -1.7], [X + s * 1.75, -0.42, -1.7]], BK);
    }
    {
      const n = Pit.scr.length / 2,
        o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0042, 0.0046, 0.0025, 10), m('#5d5a53', 0.4, 0.7), n),
        M4 = new THREE.Matrix4(),
        q4 = new THREE.Quaternion();
      for (let i = 0; i < n; i++)
        o.setMatrixAt(i, M4.compose(Pit.scr[i * 2], q4.setFromUnitVectors(V3(0, 1, 0), Pit.scr[i * 2 + 1]), V3(1, 1, 1)));
      o.receiveShadow = !0;
      R.add(o);
    }
    quad(
      [
        [X - 0.7, 0.66, -1.0],
        [X + 0.7, 0.66, -1.0],
        [X + 0.7, 0.74, 1.3],
        [X - 0.7, 0.74, 1.3],
      ],
      G1,
    );
    quad(
      [
        [X - 1.75, -1.42, 1.33],
        [X + 1.75, -1.42, 1.33],
        [X + 1.75, 0.85, 1.33],
        [X - 1.75, 0.85, 1.33],
      ],
      G2,
    );
    quad(
      [
        [X - 1.7, -1.35, -1.6],
        [X + 1.7, -1.35, -1.6],
        [X + 1.7, -1.35, 1.4],
        [X - 1.7, -1.35, 1.4],
      ],
      BK,
    );
    /* panels are drawn once: switches, guarded buttons, knobs, screws, engraved lines */
    const panel = (w, h, base, fn) => {
      const c = cv(w, h),
        g = c.getContext('2d');
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const P = {
        g,
        w,
        h,
        mod(x, y, W2, H2) {
          g.fillStyle = '#00000030';
          g.fillRect(x + 3, y + 4, W2, H2);
          g.fillStyle = base;
          g.fillRect(x, y, W2, H2);
          g.strokeStyle = '#ffffff2a';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y + H2);
          g.lineTo(x, y);
          g.lineTo(x + W2, y);
          g.stroke();
          g.strokeStyle = '#00000066';
          g.beginPath();
          g.moveTo(x + W2, y);
          g.lineTo(x + W2, y + H2);
          g.lineTo(x, y + H2);
          g.stroke();
          for (const [a, b] of [
            [7, 7],
            [W2 - 7, 7],
            [7, H2 - 7],
            [W2 - 7, H2 - 7],
          ]) {
            g.fillStyle = '#2b2a28';
            g.beginPath();
            g.arc(x + a, y + b, 3.4, 0, TAU);
            g.fill();
            g.strokeStyle = '#8a877f';
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(x + a - 2, y + b - 2);
            g.lineTo(x + a + 2, y + b + 2);
            g.stroke();
          }
        },
        knob(x, y, r) {
          const q = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
          q.addColorStop(0, '#77757099');
          q.addColorStop(1, '#141414');
          g.fillStyle = '#0006';
          g.beginPath();
          g.arc(x + 2, y + 4, r + 2, 0, TAU);
          g.fill();
          g.fillStyle = '#1d1d1e';
          g.beginPath();
          g.arc(x, y, r, 0, TAU);
          g.fill();
          g.fillStyle = q;
          g.fill();
          g.strokeStyle = '#eee';
          g.lineWidth = 2;
          const a = RN() * TAU;
          g.beginPath();
          g.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35);
          g.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
          g.stroke();
        },
        tog(x, y) {
          g.fillStyle = '#1a1a1a';
          g.beginPath();
          g.arc(x, y, 6, 0, TAU);
          g.fill();
          const q = g.createLinearGradient(x - 4, 0, x + 4, 0);
          q.addColorStop(0, '#fff');
          q.addColorStop(1, '#777');
          g.fillStyle = q;
          g.beginPath();
          g.roundRect(x - 3.5, y - 15, 7, 17, 3.5);
          g.fill();
        },
        btn(x, y, W2, H2, col) {
          g.fillStyle = '#101010';
          g.beginPath();
          g.roundRect(x - 2, y - 2, W2 + 4, H2 + 4, 3);
          g.fill();
          g.fillStyle = col || '#26282a';
          g.beginPath();
          g.roundRect(x, y, W2, H2, 2);
          g.fill();
        },
        txt(x, y, s, z = 9, c2 = '#d9d6cc') {
          g.fillStyle = c2;
          g.font = `700 ${z}px Arial`;
          g.textAlign = 'center';
          g.fillText(s, x, y);
        },
      };
      fn(P);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const LB = [
      'ELEC',
      'HYD',
      'FUEL',
      'BLEED',
      'PACK',
      'ICE',
      'LIGHTS',
      'APU',
      'ADIRU',
      'OXY',
      'CABIN',
      'ENG',
      'FIRE',
      'WIPER',
      'PUMP',
      'XFER',
      'ISLN',
      'TRIM',
      'TEST',
      'STBY',
    ];
    const fillMods = (P, x0, y0, x1, y1) => {
      let y = y0;
      while (y < y1 - 50) {
        const H = Math.min(y1 - y, 70 + RN() * 90);
        let x = x0;
        while (x < x1 - 40) {
          const W2 = Math.min(x1 - x, 90 + RN() * 150);
          P.mod(x, y, W2 - 5, H - 5);
          P.txt(x + W2 / 2, y + 17, LB[(RN() * 20) | 0], 11);
          const k = RN();
          for (let b = y + 38; b < y + H - 18; b += 36)
            for (let a = x + 26; a < x + W2 - 20; a += k < 0.4 ? 30 : 36) {
              const r = RN();
              r < 0.36
                ? P.tog(a, b + 6)
                : r < 0.6
                  ? P.knob(a, b, 11)
                  : r < 0.93
                    ? P.btn(a - 11, b - 9, 22, 18, RN() < 0.12 ? '#c9861b' : RN() < 0.12 ? '#2f7d3f' : undefined)
                    : 0;
              if (RN() < 0.5) P.txt(a, b + 22, ['ON', 'OFF', 'AUTO', 'L', 'R', '1', '2', 'ARM'][(RN() * 8) | 0], 7);
            }
          x += W2;
        }
        y += H;
      }
    };
    /* overhead */
    {
      const t = panel(1024, 1024, '#6a5847', (P) => {
        fillMods(P, 8, 8, 1016, 1016);
        for (let i = 0; i < 4; i++) {
          P.g.fillStyle = '#8f1a14';
          P.g.beginPath();
          P.g.roundRect(300 + i * 110, 470, 70, 26, 6);
          P.g.fill();
          P.txt(335 + i * 110, 488, 'ENG ' + (i + 1), 13, '#fff');
        }
      });
      const o = add(
        new THREE.PlaneGeometry(0.92, 1.02),
        m('#fff', 0.6, 0, { map: t, side: THREE.FrontSide }),
        X,
        0.585,
        -0.325,
      );
      o.rotation.set(Math.PI / 2 - 0.235, 0, 0);
      box(0.98, 0.1, 1.07, X, 0.636, -0.337, G2, -0.235);
      box(0.985, 0.012, 0.02, X, 0.463, -0.823, GY2, -0.235);
      const kn = new THREE.CylinderGeometry(0.0085, 0.0105, 0.018, 14),
        tg = new THREE.CapsuleGeometry(0.0035, 0.016, 3, 6),
        M = new THREE.Matrix4(),
        K = new THREE.InstancedMesh(kn, KN, 70),
        Tg = new THREE.InstancedMesh(tg, CH, 110);
      o.updateMatrix();
      const pl = (i, ins, l) => {
        const p = V3((RN() - 0.5) * 0.86, (RN() - 0.5) * 0.95, l).applyMatrix4(o.matrix);
        M.makeRotationFromEuler(new THREE.Euler(-0.235 + (ins === Tg ? (RN() - 0.5) * 0.9 : 0), 0, 0)).setPosition(p);
        ins.setMatrixAt(i, M);
      };
      for (let i = 0; i < 70; i++) pl(i, K, 0.009);
      for (let i = 0; i < 110; i++) pl(i, Tg, 0.01);
      R.add(K, Tg);
    }
    /* glareshield: a padded hood extruded from its side profile */
    {
      const s = new THREE.Shape();
      s.moveTo(-1.6, -0.36);
      s.lineTo(-1.6, -0.262);
      s.quadraticCurveTo(-1.2, -0.25, -0.875, -0.258);
      s.quadraticCurveTo(-0.815, -0.26, -0.812, -0.268);
      s.quadraticCurveTo(-0.812, -0.276, -0.832, -0.278);
      s.lineTo(-0.846, -0.282);
      s.lineTo(-0.852, -0.338);
      s.lineTo(-0.9, -0.344);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 2.42,
        steps: 26,
        bevelEnabled: !0,
        bevelSize: 0.012,
        bevelThickness: 0.02,
        bevelSegments: 3,
        curveSegments: 14,
      });
      g.rotateY(-Math.PI / 2);
      g.translate(X + 1.21, 0, 0);
      g.rotateY(0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) - X;
        p.setZ(i, p.getZ(i) + Math.max(0, Math.abs(x) - 0.66) ** 2 * 0.2);
      }
      g.computeVertexNormals();
      add(g, GS);
    }
    /* mode control panel: a box of its own on top of the hood, a display control at either end */
    Pit.off = [];
    {
      const W = 2048,
        HH = 190,
        t = panel(W, HH, '#6b5742', (P) => {
          const g = P.g;
          for (let i = 0; i < 5000; i++) {
            g.fillStyle = `rgba(${RN() < 0.5 ? '0,0,0' : '255,230,195'},${RN() * 0.05})`;
            g.fillRect(RN() * W, RN() * HH, 2, 2);
          }
          for (const [x, w] of [
            [4, 300],
            [308, 1432],
            [1744, 300],
          ])
            P.mod(x, 4, w - 4, HH - 8);
          const win = (x, y, w, tx) => {
              g.fillStyle = '#1b1713';
              g.fillRect(x - w / 2 - 5, y - 5, w + 10, 44);
              g.fillStyle = '#050505';
              g.fillRect(x - w / 2, y, w, 34);
              g.fillStyle = '#fff1d6';
              g.font = '700 31px B612,Arial';
              g.textAlign = 'center';
              g.fillText(tx, x, y + 28);
            },
            b = (x, y, tx, on) => {
              g.fillStyle = '#0d0c0b';
              g.fillRect(x - 21, y - 14, 42, 34);
              g.fillStyle = on ? '#1d2a1c' : '#2a2723';
              g.fillRect(x - 18, y - 11, 36, 28);
              if (on) {
                g.fillStyle = '#63ff8a';
                g.fillRect(x - 13, y - 7, 26, 4);
              }
              P.txt(x, y + 11, tx, 9.5, '#f3ead8');
            };
          for (const x0 of [0, 1740]) {
            P.txt(x0 + 62, 24, 'MINS', 11);
            P.knob(x0 + 62, 62, 24);
            P.txt(x0 + 150, 24, 'ND MODE', 10);
            P.knob(x0 + 150, 62, 20);
            P.txt(x0 + 238, 24, 'BARO', 11);
            P.knob(x0 + 238, 62, 24);
            P.tog(x0 + 106, 118);
            P.tog(x0 + 194, 118);
            ['WXR', 'STA', 'WPT', 'ARPT', 'DATA', 'POS'].forEach((k, i) => b(x0 + 40 + i * 44, 146, k, i === 0));
          }
          P.txt(350, 30, 'F/D', 11);
          P.tog(350, 66);
          P.txt(350, 92, 'ON', 9);
          P.txt(410, 30, 'A/T ARM', 11);
          P.tog(410, 66);
          b(350, 140, 'THR', 0);
          b(410, 140, 'SPD', 1);
          win(520, 26, 108, '250');
          P.txt(520, 82, 'IAS / MACH', 11);
          P.knob(520, 128, 26);
          b(610, 70, 'LNAV', 1);
          b(610, 128, 'VNAV', 0);
          b(664, 128, 'FL CH', 0);
          win(780, 26, 92, '330');
          P.txt(780, 82, 'HDG', 11);
          P.knob(780, 128, 26);
          b(862, 128, 'HOLD', 0);
          win(970, 26, 112, '0000');
          P.txt(970, 82, 'VERT SPD', 11);
          P.g.fillStyle = '#17181a';
          P.g.fillRect(952, 96, 36, 72);
          for (let i = 0; i < 9; i++) {
            P.g.fillStyle = i % 2 ? '#3a3b3d' : '#0c0c0d';
            P.g.fillRect(954, 98 + i * 7.6, 32, 5);
          }
          b(1050, 128, 'V/S', 0);
          win(1170, 26, 138, '10000');
          P.txt(1170, 82, 'ALT', 11);
          P.knob(1170, 128, 26);
          b(1256, 128, 'HOLD', 0);
          b(1330, 60, 'LOC', 0);
          b(1330, 122, 'APP', 0);
          P.txt(1500, 26, 'A / P  ENGAGE', 12);
          for (let i = 0; i < 3; i++) b(1430 + i * 66, 62, 'CMD', i === 0);
          g.fillStyle = '#8f1a14';
          g.fillRect(1400, 104, 196, 26);
          P.txt(1498, 122, 'DISENGAGE', 13, '#fff');
          P.txt(1680, 30, 'F/D', 11);
          P.tog(1680, 66);
        }),
        G3 = new THREE.Group();
      G3.position.set(X, -0.262, -0.862);
      G3.rotation.x = -0.07;
      R.add(G3);
      const bx = Dk.rb(1.1, 0.112, 0.14, 0.012, 3),
        o0 = add(bx, G2, 0, 0, 0, G3);
      o0.castShadow = !0;
      const o = add(
        new THREE.PlaneGeometry(1.085, 0.1005),
        m('#fff', 0.6, 0, { map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0, side: THREE.FrontSide }),
        0,
        0,
        0.0706,
        G3,
      );
      Pit.mcpM = o.material;
      const px = (x) => (x / W - 0.5) * 1.085,
        py = (y) => (0.5 - y / HH) * 0.1005;
      for (const [x, y, q] of [
        [62, 62, 0.0128],
        [150, 62, 0.0105],
        [238, 62, 0.0128],
        [1802, 62, 0.0128],
        [1890, 62, 0.0105],
        [1978, 62, 0.0128],
        [520, 128, 0.0135],
        [780, 128, 0.0135],
        [1170, 128, 0.0135],
      ]) {
        add(new THREE.CylinderGeometry(q * 0.86, q, 0.021, 22).rotateX(Math.PI / 2), KN, px(x), py(y), 0.0805, G3);
        add(new THREE.BoxGeometry(0.0018, q * 0.8, 0.0012), m('#eee'), px(x), py(y) + q * 0.42, 0.0913, G3);
      }
      Pit.off.push(G3);
      /* the big red and amber lamps in front of either pilot */
      Pit.wl = [];
      for (const x of [-0.6, 0.6])
        for (const k of [0, 1]) {
          const c = cv(64, 48),
            g = c.getContext('2d');
          g.fillStyle = '#fff';
          g.fillRect(0, 0, 64, 48);
          g.fillStyle = '#000';
          g.font = '700 13px Arial';
          g.textAlign = 'center';
          g.fillText(k ? 'CAUTION' : 'WARNING', 32, 29);
          const tt = new THREE.CanvasTexture(c),
            w = m(k ? '#4a3208' : '#3f0b08', 0.35, 0, { emissive: k ? '#ff9a1c' : '#ff2412', emissiveMap: tt, emissiveIntensity: 0, side: THREE.FrontSide });
          box(0.046, 0.034, 0.03, X + x + (x > 0 ? 1 : -1) * k * 0.05, -0.296, -0.845, BK);
          const l = add(new THREE.PlaneGeometry(0.036, 0.025), w, X + x + (x > 0 ? 1 : -1) * k * 0.05, -0.296, -0.8292);
          Pit.wl.push([l.material, k]);
        }
    }
    /* main instrument panel */
    {
      const t = panel(2048, 440, '#66543f', (P) => {
        const g = P.g;
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = `rgba(${RN() < 0.5 ? '0,0,0' : '255,235,205'},${RN() * 0.045})`;
          g.fillRect(RN() * 2048, RN() * 440, 2, 2);
        }
        const seam = (x0, y0, x1, y1) => {
            g.strokeStyle = '#0000006b';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x0, y0);
            g.lineTo(x1, y1);
            g.stroke();
            g.strokeStyle = '#ffe9c81f';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x0 + 2, y0 + 2);
            g.lineTo(x1 + 2, y1 + 2);
            g.stroke();
          },
          screw = (x, y) => {
            g.fillStyle = '#2c261f';
            g.beginPath();
            g.arc(x, y, 5, 0, TAU);
            g.fill();
            g.strokeStyle = '#a5937a';
            g.lineWidth = 1.3;
            g.beginPath();
            g.moveTo(x - 3, y - 3);
            g.lineTo(x + 3, y + 3);
            g.stroke();
          };
        /* one sheet for each pilot, one in the middle */ for (const x of [380, 820, 1228, 1668]) seam(x, 0, x, 262);
        seam(0, 262, 2048, 262);
        for (const x of [505, 713, 1024, 1335, 1543]) {
          g.fillStyle = '#1d1a17';
          g.beginPath();
          g.roundRect(x - 106, 40, 212, 212, 16);
          g.fill();
          g.strokeStyle = '#8a7860';
          g.lineWidth = 2;
          g.stroke();
        }
        for (const x of [392, 808, 832, 1216, 1240, 1656]) for (const y of [14, 250]) screw(x, y);
        /* standby speed and height, clock */ const dial = (x, y, r, n, a) => {
          g.fillStyle = '#181512';
          g.beginPath();
          g.arc(x, y, r + 7, 0, TAU);
          g.fill();
          g.strokeStyle = '#9c8a70';
          g.lineWidth = 2;
          g.stroke();
          g.fillStyle = '#060606';
          g.beginPath();
          g.arc(x, y, r, 0, TAU);
          g.fill();
          g.strokeStyle = '#eee';
          for (let i = 0; i < n; i++) {
            const q = (i / n) * TAU;
            g.lineWidth = i % 5 ? 1.2 : 2.6;
            g.beginPath();
            g.moveTo(x + Math.cos(q) * r * 0.94, y + Math.sin(q) * r * 0.94);
            g.lineTo(x + Math.cos(q) * r * (i % 5 ? 0.84 : 0.76), y + Math.sin(q) * r * (i % 5 ? 0.84 : 0.76));
            g.stroke();
          }
          g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(x - Math.cos(a) * r * 0.18, y - Math.sin(a) * r * 0.18);
          g.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
          g.stroke();
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(x, y, 4, 0, TAU);
          g.fill();
        };
        dial(868, 58, 33, 40, -1.2);
        dial(868, 228, 33, 50, 0.7);
        dial(330, 70, 31, 60, -0.4);
        dial(1718, 70, 31, 60, -0.4);
        /* gear and flap placards, a few switches */ P.txt(1180, 30, 'LANDING GEAR', 12);
        P.txt(1180, 54, 'UP', 12);
        P.txt(1180, 232, 'DN', 12);
        for (const [x, y] of [
          [1262, 56],
          [1262, 96],
          [1262, 136],
        ]) {
          P.btn(x - 17, y - 10, 34, 20, '#1d2a1c');
        }
        P.txt(1262, 166, 'NOSE GEAR', 8);
        P.knob(1262, 204, 15);
        P.txt(1262, 234, 'AUTOBRAKE', 9);
        for (const x of [402, 1646]) {
          P.knob(x + 0, 120, 13);
          P.knob(x, 170, 13);
          P.txt(x, 146, 'BRT', 8);
          P.txt(x, 196, 'BRT', 8);
        }
        for (const x of [250, 1798]) {
          P.tog(x, 60);
          P.tog(x + 30, 60);
          P.txt(x + 15, 84, 'MAP LT', 8);
        }
        g.fillStyle = '#00000026';
        g.fillRect(0, 264, 2048, 176);
      });
      const o = add(
        new THREE.PlaneGeometry(2.6, 0.56),
        m('#fff', 0.65, 0, { map: t, side: THREE.FrontSide }),
        X,
        -0.63,
        -0.985,
      );
      o.rotation.x = -0.16;
      box(2.7, 0.6, 0.05, X, -0.635, -1.03, G2, -0.16);
      box(2.8, 0.6, 0.05, X, -1.15, -0.95, BK);
      box(2.7, 0.012, 0.03, X, -0.703, -0.965, GY2);
    }
    Pit.lit = [];
    Pit.scrG = [];
    const TX = new Map(),
      scr = (c, x, y, w, tl = -0.16, z) => {
        let t = TX.get(c);
        if (!t) {
          TX.set(c, (t = new THREE.CanvasTexture(c)));
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
        }
        const mt = new THREE.MeshBasicMaterial({ map: t }),
          zz = z ?? -0.962 + (y + 0.63) * -0.16;
        const gq = new THREE.Group();
        gq.position.set(x, y, zz);
        gq.rotation.x = tl;
        R.add(gq);
        Pit.scrG.push(gq);
        rbox(w + 0.034, w + 0.034, 0.016, 0.014, 0, 0, -0.004, BK, 0, gq);
        box(w, w, 0.09, 0, 0, -0.056, KN, 0, 0, 0, gq);
        const o = add(new THREE.PlaneGeometry(w, w), mt, 0, 0, 0.0095, gq);
        o.castShadow = !1;
        Pit.lit.push(mt);
        return t;
      };
    const Y = -0.535;
    Pit.tex = [
      [scr(Pit.pfd, -0.13, Y, 0.222), 'p'],
      [scr(Pit.nd, 0.135, Y, 0.222), 'n'],
      [scr(Pit.eic, X, Y, 0.222), 'e'],
      [scr(Pit.nd, X * 2 - 0.135, Y, 0.222), 'n'],
      [scr(Pit.pfd, X * 2 + 0.13, Y, 0.222), 'p'],
      [scr(Pit.eic, X, -0.8, 0.15, -0.955, -0.826), 'e'],
    ];
    Pit.tx = { p: Pit.tex[0][0], n: Pit.tex[1][0], e: Pit.tex[2][0] };
    /* gear lever, standby horizon */
    const gl = (Pit.gearL = new THREE.Group());
    gl.position.set(X + 0.205, -0.545, -0.98);
    R.add(gl);
    box(0.012, 0.012, 0.1, 0, 0, 0.05, CH, 0, 0, 0, gl);
    add(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 22).rotateZ(Math.PI / 2), m('#b3aea2', 0.5), 0, 0, 0.108, gl);
    {
      const c = cv(128, 128),
        g = c.getContext('2d');
      g.fillStyle = '#2b7fd0';
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#7a4a1c';
      g.fillRect(0, 64, 128, 64);
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      for (let i = -3; i < 4; i++) {
        g.beginPath();
        g.moveTo(64 - (i ? 14 : 60), 64 + i * 13);
        g.lineTo(64 + (i ? 14 : 60), 64 + i * 13);
        g.stroke();
      }
      g.strokeStyle = '#ffb000';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(26, 64);
      g.lineTo(50, 64);
      g.moveTo(78, 64);
      g.lineTo(102, 64);
      g.stroke();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const o = add(new THREE.CircleGeometry(0.034, 28), m('#fff', 0.4, 0, { map: t }), X - 0.2, -0.49, -0.966);
      o.rotation.x = -0.16;
      const rg = add(new THREE.TorusGeometry(0.036, 0.005, 10, 30), BK, X - 0.2, -0.49, -0.964);
      rg.rotation.x = -0.16;
    }
    /* pedestal: two flight computers and the lower screen on the slope, the levers, the radios, a telephone */
    {
      const cdu = panel(320, 440, '#4d4438', (P) => {
        const g = P.g;
        P.mod(2, 2, 316, 436);
        g.fillStyle = '#121110';
        g.beginPath();
        g.roundRect(44, 18, 232, 168, 10);
        g.fill();
        g.fillStyle = '#04120a';
        g.fillRect(56, 28, 208, 148);
        g.fillStyle = '#58ff86';
        g.font = '700 14px monospace';
        g.textAlign = 'left';
        ['ACT RTE 1    1/2', ' RJTT / RJTT', 'RWY   34R', 'CRZ   FL100', 'FUEL  61.4', '<INDEX   LEGS>'].forEach((q, i) => g.fillText(q, 64, 50 + i * 23));
        for (let i = 0; i < 6; i++) {
          P.btn(14, 38 + i * 23, 20, 13, '#d8d4c8');
          P.btn(286, 38 + i * 23, 20, 13, '#d8d4c8');
        }
        const K = ['INIT', 'RTE', 'DEP', 'ATC', 'VNAV', 'FIX', 'LEGS', 'HOLD', 'FMC', 'PROG', 'MENU', 'NAV'];
        for (let i = 0; i < 12; i++) {
          const x = 22 + (i % 6) * 47,
            y = 200 + ((i / 6) | 0) * 30;
          P.btn(x, y, 40, 22, '#33322f');
          P.txt(x + 20, y + 15, K[i], 10, '#efeade');
        }
        for (let i = 0; i < 42; i++) {
          const x = 24 + (i % 7) * 40,
            y = 266 + ((i / 7) | 0) * 28;
          P.btn(x, y, 30, 21, '#33322f');
          P.txt(x + 15, y + 15, 'ABCDE12FGHIJ34KLMNO56PQRST78UVWXY9.Z/0<>+-'[i], 12, '#efeade');
        }
      });
      const t = panel(1024, 1024, '#66543f', (P) => {
        const g = P.g;
        fillMods(P, 8, 40, 330, 1016);
        fillMods(P, 694, 40, 1016, 1016);
        P.mod(340, 40, 344, 470);
        g.fillStyle = '#121110';
        g.fillRect(392, 60, 240, 150);
        g.fillStyle = '#04120a';
        g.fillRect(400, 68, 224, 134);
        g.fillStyle = '#58ff86';
        g.font = '700 15px monospace';
        g.textAlign = 'left';
        ['TUNE 118.10', 'TWR  ACTIVE', 'GND  121.70', 'GUARD 121.50'].forEach((q, i) => g.fillText(q, 410, 94 + i * 28));
        for (let i = 0; i < 48; i++) P.btn(362 + (i % 8) * 39, 226 + ((i / 8) | 0) * 45, 30, 30, '#33322f');
        P.mod(340, 516, 344, 260);
        P.txt(512, 548, 'RUDDER TRIM', 17);
        g.strokeStyle = '#e9e3d4';
        g.lineWidth = 3;
        for (let i = 0; i < 15; i++) {
          const q = (-0.5 + (i - 7) * 0.13) * 1 * Math.PI * 0.5 - 0.8 + 0.8;
          void q;
          g.beginPath();
          g.moveTo(420 + i * 13, 560);
          g.lineTo(420 + i * 13, i % 7 ? 570 : 578);
          g.stroke();
        }
        P.mod(340, 782, 344, 234);
        P.txt(512, 812, 'EVAC', 17, '#ffb8a8');
        g.fillStyle = '#8f1a14';
        g.fillRect(470, 830, 84, 50);
      });
      const PD = m('#5d4e3d', 0.7, 0, { bumpMap: leather, bumpScale: 0.2 });
      rbox(0.54, 0.5, 0.66, 0.02, X, -1.09, -0.19, PD);
      /* the slope */
      {
        const q = new THREE.Shape();
        q.moveTo(-0.97, -1.35);
        q.lineTo(-0.97, -0.765);
        q.lineTo(-0.93, -0.752);
        q.lineTo(-0.72, -0.9);
        q.lineTo(-0.5, -0.872);
        q.lineTo(-0.5, -1.35);
        q.closePath();
        const g = new THREE.ExtrudeGeometry(q, { depth: 0.52, bevelEnabled: !0, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 });
        g.rotateY(-Math.PI / 2);
        g.translate(X + 0.26, 0, 0);
        add(g, PD);
      }
      const cm = m('#fff', 0.6, 0, { map: cdu, side: THREE.FrontSide, emissive: '#fff', emissiveMap: cdu, emissiveIntensity: 0 });
      Pit.cduM = cm;
      for (const x of [-0.168, 0.168]) {
        const g = new THREE.Group();
        g.position.set(X + x, -0.8, -0.827);
        g.rotation.x = -0.955;
        R.add(g);
        add(Dk.rb(0.152, 0.212, 0.03, 0.008, 3), KN, 0, 0, -0.012, g);
        add(new THREE.PlaneGeometry(0.146, 0.2), cm, 0, 0, 0.0036, g);
        Pit.off.push(g);
      }
      const o = add(new THREE.PlaneGeometry(0.51, 0.6), m('#fff', 0.65, 0, { map: t, side: THREE.FrontSide }), X, -0.8235, -0.17);
      o.rotation.x = -Math.PI / 2;
      /* trim wheel knob, telephone on its rest */
      add(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 28), m('#d9d5c8', 0.55), X, -0.809, -0.055);
      add(new THREE.BoxGeometry(0.05, 0.02, 0.008), m('#c9c5b8', 0.55), X, -0.788, -0.055);
      const ph = new THREE.Group();
      ph.position.set(X, -0.806, 0.115);
      R.add(ph);
      const pc = m('#a3947c', 0.5);
      add(Dk.rb(0.22, 0.026, 0.05, 0.012, 5), pc, 0, 0.02, 0, ph);
      for (const x of [-0.088, 0.088]) add(Dk.rb(0.052, 0.034, 0.056, 0.014, 5), pc, x, 0.004, 0, ph);
      Pit.off.push(ph);
      add(Dk.rb(0.3, 0.03, 0.09, 0.012, 3), KN, X, -0.822, 0.115);
    }
    Pit.thr = [];
    {
      const TB = m('#121315', 0.48),
        TW = m('#dedacd', 0.5);
      rbox(0.27, 0.1, 0.27, 0.03, X, -0.822, -0.51, G2);
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Group();
        g.position.set(X - 0.078 + i * 0.052, -0.84, -0.52);
        R.add(g);
        add(Dk.rb(0.034, 0.19, 0.05, 0.009, 3), TB, 0, 0.115, 0, g);
        add(new THREE.CylinderGeometry(0.0195, 0.0195, 0.046, 24).rotateZ(Math.PI / 2), TW, 0, 0.232, 0, g);
        add(new THREE.CylinderGeometry(0.0205, 0.0205, 0.012, 24).rotateZ(Math.PI / 2), TB, 0, 0.232, 0, g);
        /* the reverser lever lies in front */
        add(Dk.rb(0.024, 0.09, 0.012, 0.005, 3), m('#7f8285', 0.35, 0.6), 0, 0.175, -0.038, g).rotation.x = 0.3;
        Pit.thr.push(g);
        /* fuel control switches */
        const f = new THREE.Group();
        f.position.set(X - 0.099 + i * 0.044, -0.776, -0.402);
        f.rotation.x = -0.25;
        R.add(f);
        add(new THREE.CylinderGeometry(0.004, 0.005, 0.034, 10), CH, 0, 0.017, 0, f);
        add(new THREE.SphereGeometry(0.0125, 18, 12), TB, 0, 0.04, 0, f);
      }
      for (let i = 0; i < 2; i++) add(Dk.rb(0.02, 0.03, 0.036, 0.005, 3), m('#a01f19', 0.45), X + 0.082 + i * 0.026, -0.765, -0.402).rotation.x = -0.25;
      rbox(0.3, 0.06, 0.09, 0.012, X, -0.803, -0.4, G2, -0.25);
      /* parking brake */
      const pb = add(Dk.rb(0.02, 0.012, 0.07, 0.005, 3), TW, X - 0.215, -0.8, -0.42);
      pb.rotation.x = 0.5;
    }
    for (const x of [-0.2, 0.2]) {
      const g = new THREE.Group();
      g.position.set(X + x, -0.83, -0.48);
      R.add(g);
      box(0.012, 0.13, 0.02, 0, 0.065, 0, CH, 0, 0, 0, g);
      x > 0
        ? rbox(0.046, 0.02, 0.03, 0.008, 0, 0.135, 0, m('#8e877b', 0.5), 0, g)
        : add(new THREE.SphereGeometry(0.017, 16, 12), KN, 0, 0.135, 0, g);
      if (x > 0) Pit.flL = g;
      else Pit.spL = g;
    }
    /* control columns */
    Pit.yoke = [];
    for (const x of [0, X * 2]) {
      const g = new THREE.Group();
      g.position.set(x, -1.25, -0.6);
      R.add(g);
      add(new THREE.CylinderGeometry(0.032, 0.04, 0.62, 22), YK, 0, 0.31, 0, g);
      add(new THREE.CylinderGeometry(0.037, 0.037, 0.05, 22), KN, 0, 0.3, 0, g);
      for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.105 - i * 0.017, 0.012, 8, 30).rotateX(Math.PI / 2), KN, x, -1.338 + i * 0.017, -0.6);
      const h = new THREE.Group();
      h.position.set(0, 0.65, 0.035);
      g.add(h);
      add(Dk.rb(0.15, 0.08, 0.05, 0.022, 5), YK, 0, 0, 0, h);
      add(Dk.rb(0.098, 0.175, 0.03, 0.012, 5), YK, 0, 0.05, 0.016, h);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 22).rotateX(Math.PI / 2), CH, 0, -0.022, 0.032, h);
      {
        /* the checklist in its clip */
        const c = cv(180, 330),
          k = c.getContext('2d');
        k.fillStyle = '#f1eee2';
        k.fillRect(0, 0, 180, 330);
        k.fillStyle = '#1c1e20';
        k.textAlign = 'center';
        k.font = '700 17px Arial';
        for (const [y, tt] of [
          [26, 'BEFORE START'],
          [112, 'TAKEOFF'],
          [196, 'APPROACH'],
          [258, 'LANDING'],
        ]) {
          k.fillText(tt, 90, y);
        }
        k.font = '11px Arial';
        for (const [y, n] of [
          [42, 4],
          [128, 4],
          [212, 2],
          [274, 3],
        ])
          for (let i = 0; i < n; i++) {
            k.textAlign = 'left';
            k.fillText(['Oxygen', 'Fuel', 'Flaps', 'Doors', 'Trim'][(i + n) % 5] + ' ' + '.'.repeat(16), 12, y + i * 15);
            k.textAlign = 'right';
            k.fillText(['CHECKED', 'SET', 'ARMED', 'CLOSED'][(i * 3 + n) % 4], 170, y + i * 15);
          }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        const q = add(new THREE.PlaneGeometry(0.078, 0.143), m('#fff', 0.85, 0, { map: t }), 0, 0.056, 0.0325, h);
        q.rotation.x = -0.02;
        add(Dk.rb(0.05, 0.016, 0.012, 0.004, 3), CH, 0, 0.133, 0.034, h);
      }
      for (const s of [-1, 1]) {
        const cu = new THREE.CatmullRomCurve3(
          [
            [0.05, -0.005, 0],
            [0.1, -0.03, 0.004],
            [0.145, -0.018, 0.01],
            [0.166, 0.03, 0.016],
            [0.17, 0.085, 0.018],
            [0.156, 0.14, 0.014],
            [0.135, 0.165, 0.008],
          ].map((p) => V3(s * p[0], p[1], p[2])),
        );
        add(new THREE.TubeGeometry(cu, 44, 0.0162, 14), YK, 0, 0, 0, h);
        const e = cu.getPoint(1);
        add(Dk.rb(0.04, 0.05, 0.036, 0.013, 5), YK, e.x, e.y + 0.004, e.z, h);
        add(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 14).rotateX(Math.PI / 2), KN, e.x, e.y + 0.012, e.z + 0.021, h);
        add(new THREE.BoxGeometry(0.012, 0.02, 0.014), m('#b3201c', 0.5), s * 0.163, 0.12, 0.031, h);
      }
      {
        const c = cv(128, 64),
          k = c.getContext('2d');
        k.fillStyle = '#1a1a1b';
        k.fillRect(0, 0, 128, 64);
        k.fillStyle = '#ddd';
        k.font = '700 26px Arial';
        k.textAlign = 'center';
        k.fillText('747', 64, 41);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        add(new THREE.PlaneGeometry(0.05, 0.025), m('#fff', 0.5, 0, { map: t }), 0, -0.022, 0.0385, h);
      }
      Pit.yoke.push([g, h]);
    }
    /* seats, compass, vents, handholds */
    for (const x of [-0.02, X * 2 + 0.02]) {
      const sr = (w, hh, d, q, a, b, c, mt, rx = 0) => {
        const o = add(Dk.rb(w, hh, d, q, 7), mt, a, b, c);
        o.rotation.x = rx;
        return o;
      };
      sr(0.52, 0.13, 0.52, 0.055, x, -0.932, 0.05, SH, 0.03);
      sr(0.48, 0.78, 0.12, 0.055, x, -0.47, 0.29, SH, -0.14);
      for (const s of [-1, 1]) sr(0.07, 0.7, 0.15, 0.03, x + s * 0.235, -0.48, 0.275, SH, -0.14);
      sr(0.54, 0.86, 0.05, 0.022, x, -0.46, 0.362, m('#5f584a', 0.62), -0.14);
      Pit.off.push(sr(0.3, 0.21, 0.1, 0.045, x, 0.03, 0.31, LE, -0.14));
      for (const s of [-1, 1]) {
        sr(0.06, 0.05, 0.36, 0.022, x + s * 0.295, -0.665, 0.14, LE);
        sr(0.02, 0.2, 0.05, 0.008, x + s * 0.3, -0.77, 0.26, KN);
      }
    }
    {
      const g = new THREE.Group();
      g.position.set(X, 0.31, -1.045);
      R.add(g);
      Pit.off.push(g);
      rbox(0.07, 0.055, 0.05, 0.012, 0, 0, 0, BK, 0, g);
      const o = add(
        new THREE.PlaneGeometry(0.044, 0.026),
        new THREE.MeshBasicMaterial({ color: '#d7ffdf' }),
        0,
        0.002,
        0.0295,
        g,
      );
      o.castShadow = !1;
      Pit.lit.push(o.material);
      Pit.cmp = o.material;
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const v = add(new THREE.TorusGeometry(0.03, 0.008, 10, 22), BK, X + s * (1.02 + i * 0.09), -0.42, -0.93);
        v.rotation.x = -0.16;
        add(new THREE.CircleGeometry(0.028, 20), KN, X + s * (1.02 + i * 0.09), -0.42, -0.932).rotation.x = -0.16;
      }
    const hemi = (Pit.hemi = new THREE.HemisphereLight('#fff', '#888', 1)),
      sun = (Pit.sun = new THREE.DirectionalLight('#fff', 1));
    sun.castShadow = !0;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: 0.1, far: 14 });
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.012;
    sc.add(hemi, sun, sun.target);
    Pit.fl = [
      [X, 0.45, -0.1, '#ffe2ba'],
      [0, -0.33, -0.78, '#ffcf96'],
      [X, -0.33, -0.78, '#ffcf96'],
      [X * 2, -0.33, -0.78, '#ffcf96'],
    ].map((q, i) => {
      const l = new THREE.PointLight(q[3], 0, i ? 1.1 : 3.5, 1.8);
      l.position.set(q[0], q[1], q[2]);
      R.add(l);
      return l;
    });
    Pit.red = [0, X * 2].map((x) => {
      const l = new THREE.PointLight('#ff2a14', 0, 1.6, 1.8);
      l.position.set(x, -0.26, -0.74);
      R.add(l);
      return l;
    });
    Pit.fsh = new THREE.PointLight('#cfe2ff', 0, 3, 1.6);
    Pit.fsh.position.set(X, -0.45, -0.75);
    R.add(Pit.fsh);
    Pit.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 20);
    Dk.make({ m, R, leather, panel, canvas: cv });
  };
  Pit.pose = (s) => {
    Rn.wipe(G.rdt || 0.016);
    Pit.yoke.forEach(([g, h]) => {
      g.rotation.x = 0.02 + s.ele * 0.13;
      h.rotation.z = -s.ail * 0.95;
    });
    Pit.thr.forEach((g, i) => (g.rotation.x = 0.52 - s.thr * 1.0));
    Pit.flL.rotation.x = -0.45 + s.flap * 0.95;
    Pit.spL.rotation.x = -0.42 + s.spd * 0.9;
    Pit.gearL.rotation.x = (s.gear > 0.5 ? 1 : -1) * 0.42;
    Dk.pose(s, Math.min(0.05, Pit.dt || 0));
    const e = 1 / G.expo,
      u = G.u,
      nt = u.uNt.value;
    const lu = Dk.lum ?? 1,
      dk = Dk.k ?? 1;
    Pit.lit.forEach((m, i) => m.color.setScalar(0.74 * e * (Dk.on && Dk.pw < 0.9 ? (hashI(i, (G.t * 24) | 0, 3) < Dk.pw * 1.2 ? 0.4 + 0.6 * lu : 0.004) : lu)));
    Pit.cmp.color.setRGB(0.2 * e * lu, 0.3 * e * lu, 0.2 * e * lu);
    Pit.mcpM.emissiveIntensity = (0.05 + 0.09 * nt) * e * lu;
    Pit.cduM.emissiveIntensity = (0.05 + 0.07 * nt) * e * lu;
    {
      /* master warning and caution: they blink until the trouble is over */
      const al = Dk.alarm,
        b = (G.t * 2.6) % 1 < 0.58 ? 1 : 0.06;
      for (const [w, k] of Pit.wl) w.emissiveIntensity = (al > (k ? 1 : 2) ? b * 1.5 : 0.0) * e * lu;
      Pit.red.forEach((l) => (l.intensity = (al > 2 ? b * 0.05 : 0) * e * lu));
      Pit.fsh.intensity = (Dk.fls || 0) * 0.5 * e;
    }
    {
      /* light bounces around a brown cabin: warmer than the sky outside */ const a = u.uAmb.value,
        b = u.uSide.value,
        l = a.x * 0.3 + a.y * 0.55 + a.z * 0.15,
        q = b.x * 0.3 + b.y * 0.55 + b.z * 0.15,
        h = 0.72;
      Pit.hemi.color.setRGB(mix(a.x, l * 1.1, h), mix(a.y, l, h), mix(a.z, l * 0.84, h));
      Pit.hemi.groundColor.setRGB(mix(b.x, q * 1.16, h), mix(b.y, q, h), mix(b.z, q * 0.78, h));
    }
    Pit.hemi.intensity = 6.4 * dk;
    Pit.sun.color.setRGB(...u.uSunC.value.toArray()).multiplyScalar(dk);
    Pit.sun.position.copy(u.uSun.value).multiplyScalar(6);
    Pit.fl.forEach((l, i) => (l.intensity = (i ? 0.07 + 0.05 * nt : 0.1 + 0.14 * nt) * e * lu));
  };
}
