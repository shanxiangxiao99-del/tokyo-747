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
    const G1 = m('#a39a8d', 0.62, 0, { bumpMap: leather, bumpScale: 0.15 }),
      G2 = m('#65523f', 0.7, 0, { bumpMap: leather, bumpScale: 0.15 }),
      BK = m('#17181a', 0.75),
      GS = m('#26221f', 0.88, 0, { bumpMap: leather, bumpScale: 0.5 }),
      CH = m('#c4c8cc', 0.28, 0.9),
      LE = m('#5b4632', 0.62, 0, { bumpMap: leather, bumpScale: 0.4 }),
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
    Pit.pn = [];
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
      g.applyMatrix4(new THREE.Matrix4().makeBasis(ux, uy, n).setPosition(p[0]));
      add(g, mt);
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
      pane(mir([a, b, c, d], s), 0.034, G1);
      pane(mir([b, e, f, c], s), 0.04, G1);
      pane(mir([e, g0, h0, f], s), 0.045, G1);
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
      /* the seams between the panes and the lining are covered by a strip */ bar3(M(g0), M(h0), 0.06, G1);
      bar3(M(h0), M(f), 0.05, G1);
      bar3(M(f), M(c), 0.05, G1);
      bar3(M(c), M(d), 0.05, G1);
      bar3(M(b), M(e), 0.05, G2);
      bar3(M(e), M(g0), 0.05, G2);
      bar3(M(a), M(b), 0.045, GS);
      quad([M(b), M(lo(b)), [X + s * 1.75, -1.45, -1.7], [X + s * 1.75, 0.2, -1.7]], BK);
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
        -0.34,
      );
      o.rotation.set(Math.PI / 2 + 0.3, 0, 0);
      box(0.96, 0.05, 1.06, X, 0.625, -0.34, G2, 0.3);
      const kn = new THREE.CylinderGeometry(0.0085, 0.0105, 0.018, 14),
        tg = new THREE.CapsuleGeometry(0.0035, 0.016, 3, 6),
        M = new THREE.Matrix4(),
        K = new THREE.InstancedMesh(kn, KN, 70),
        Tg = new THREE.InstancedMesh(tg, CH, 110);
      o.updateMatrix();
      const pl = (i, ins, l) => {
        const p = V3((RN() - 0.5) * 0.86, (RN() - 0.5) * 0.95, l).applyMatrix4(o.matrix);
        M.makeRotationFromEuler(new THREE.Euler(0.3 + (ins === Tg ? (RN() - 0.5) * 0.9 : 0), 0, 0)).setPosition(p);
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
    /* mode control panel */
    const mt = panel(1280, 96, '#5e4e3e', (P) => {
      P.mod(2, 2, 1276, 92);
      const D = (x, s, w = 92) => {
        P.g.fillStyle = '#070707';
        P.g.fillRect(x - w / 2, 14, w, 30);
        P.g.fillStyle = '#ffd9a4';
        P.g.font = '700 27px "B612",Arial';
        P.g.textAlign = 'center';
        P.g.fillText(s, x, 38);
      };
      D(250, '250');
      D(490, '330');
      D(760, '0000', 100);
      D(1000, '10000', 116);
      for (const [x, s] of [
        [250, 'IAS/MACH'],
        [490, 'HDG'],
        [760, 'VERT SPD'],
        [1000, 'ALT'],
      ])
        P.txt(x, 11, s, 9);
      for (let i = 0; i < 17; i++) {
        P.btn(40 + i * 72, 72, 34, 14, i % 5 === 1 ? '#1f7a35' : undefined);
      }
    });
    {
      const o = add(
        new THREE.PlaneGeometry(1.18, 0.05),
        m('#fff', 0.6, 0, { map: mt, emissive: '#fff', emissiveMap: mt, emissiveIntensity: 0, side: THREE.FrontSide }),
        X,
        -0.3165,
        -0.8305,
      );
      o.rotation.x = -0.1;
      Pit.mcpM = o.material;
      for (const x of [-0.34, -0.13, 0.105, 0.315, -0.46, 0.46]) {
        const k = add(
          new THREE.CylinderGeometry(0.0125, 0.0145, 0.024, 20).rotateX(Math.PI / 2),
          KN,
          X + x,
          -0.326,
          -0.822,
        );
        const l = add(new THREE.BoxGeometry(0.002, 0.012, 0.002), m('#eee'), X + x, -0.319, -0.8095);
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
        rbox(w + 0.034, w + 0.034, 0.016, 0.014, x, y, zz - 0.004, BK, tl);
        const o = add(new THREE.PlaneGeometry(w, w), mt, x, y, zz + 0.0095);
        o.rotation.x = tl;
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
      [scr(Pit.eic, X, -0.835, 0.2, -0.62, -0.86), 'e'],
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
    /* pedestal */
    {
      const t = panel(512, 1024, '#66543f', (P) => {
        fillMods(P, 6, 330, 506, 1018);
        for (const x of [36, 300]) {
          P.g.fillStyle = '#262626';
          P.g.beginPath();
          P.g.roundRect(x, 20, 176, 290, 8);
          P.g.fill();
          P.g.fillStyle = '#06140a';
          P.g.fillRect(x + 16, 34, 144, 84);
          P.g.fillStyle = '#46ff72';
          P.g.font = '700 11px monospace';
          P.g.textAlign = 'left';
          ['RTE  RJTT/RJTT', 'RWY 34R', 'HANEDA 2', 'CRZ 030', 'ILS 22'].forEach((s, i) =>
            P.g.fillText(s, x + 22, 50 + i * 15),
          );
          for (let i = 0; i < 42; i++) P.btn(x + 14 + (i % 7) * 22, 132 + ((i / 7) | 0) * 28, 17, 20, '#3b3d3f');
        }
      });
      rbox(0.54, 0.5, 1.04, 0.02, X, -1.09, -0.38, G2);
      const o = add(
        new THREE.PlaneGeometry(0.5, 1.0),
        m('#fff', 0.65, 0, { map: t, side: THREE.FrontSide }),
        X,
        -0.826,
        -0.38,
      );
      o.rotation.x = -Math.PI / 2;
    }
    Pit.thr = [];
    {
      rbox(0.25, 0.085, 0.24, 0.02, X, -0.8, -0.52, G2);
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Group();
        g.position.set(X - 0.081 + i * 0.054, -0.84, -0.52);
        R.add(g);
        box(0.011, 0.22, 0.028, 0, 0.11, 0, CH, 0, 0, 0, g);
        const h = add(
          new THREE.CapsuleGeometry(0.0165, 0.02, 6, 14).rotateZ(Math.PI / 2),
          m('#8e877b', 0.5),
          0,
          0.232,
          0,
          g,
        );
        box(0.03, 0.05, 0.012, 0, 0.2, -0.022, KN, 0.35, 0, 0, g);
        Pit.thr.push(g);
      }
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
      add(new THREE.CylinderGeometry(0.028, 0.045, 0.62, 16), KN, 0, 0.31, 0, g);
      const h = new THREE.Group();
      h.position.set(0, 0.65, 0.035);
      g.add(h);
      rbox(0.15, 0.075, 0.045, 0.02, 0, 0, 0, KN, 0, h);
      add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 22).rotateX(Math.PI / 2), CH, 0, 0, 0.03, h);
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
        add(new THREE.TubeGeometry(cu, 40, 0.0155, 12), LE, 0, 0, 0, h);
        const e = cu.getPoint(1);
        add(new THREE.SphereGeometry(0.0165, 14, 10), LE, e.x, e.y, e.z, h);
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
        add(new THREE.PlaneGeometry(0.06, 0.03), m('#fff', 0.5, 0, { map: t }), 0, 0, 0.0425, h);
      }
      Pit.yoke.push([g, h]);
    }
    /* seats, compass, vents, handholds */
    for (const x of [-0.02, X * 2 + 0.02]) {
      rbox(0.52, 0.14, 0.5, 0.05, x, -0.98, 0.16, LE);
      rbox(0.5, 0.8, 0.13, 0.08, x, -0.46, 0.44, LE, -0.14);
      rbox(0.27, 0.2, 0.09, 0.05, x, 0.05, 0.53, LE, -0.14);
      for (const s of [-1, 1]) rbox(0.055, 0.05, 0.34, 0.02, x + s * 0.29, -0.66, 0.16, KN);
    }
    rbox(0.07, 0.055, 0.05, 0.012, X, 0.31, -1.045, BK);
    {
      const o = add(
        new THREE.PlaneGeometry(0.044, 0.026),
        new THREE.MeshBasicMaterial({ color: '#d7ffdf' }),
        X,
        0.312,
        -1.0155,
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
    Pit.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 20);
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
    const e = 1 / G.expo,
      u = G.u,
      nt = u.uNt.value;
    Pit.lit.forEach((m) => m.color.setScalar(0.74 * e));
    Pit.cmp.color.setRGB(0.2 * e, 0.3 * e, 0.2 * e);
    Pit.mcpM.emissiveIntensity = 0.16 * e;
    {
      /* light bounces around a brown cabin: warmer than the sky outside */ const a = u.uAmb.value,
        b = u.uSide.value,
        l = a.x * 0.3 + a.y * 0.55 + a.z * 0.15,
        q = b.x * 0.3 + b.y * 0.55 + b.z * 0.15,
        h = 0.72;
      Pit.hemi.color.setRGB(mix(a.x, l * 1.1, h), mix(a.y, l, h), mix(a.z, l * 0.84, h));
      Pit.hemi.groundColor.setRGB(mix(b.x, q * 1.16, h), mix(b.y, q, h), mix(b.z, q * 0.78, h));
    }
    Pit.hemi.intensity = 5.2;
    Pit.sun.color.setRGB(...u.uSunC.value.toArray());
    Pit.sun.position.copy(u.uSun.value).multiplyScalar(6);
    Pit.fl.forEach((l, i) => (l.intensity = (i ? 0.07 + 0.05 * nt : 0.1 + 0.14 * nt) * e));
  };
}
