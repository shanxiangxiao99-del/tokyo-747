/* Two things that happen inside the hull: the air that rushes out through a hole, and the captain who gets up and has a look. */
const Pr = { on: 0, p: 1, f: 0, fog: 0, t: 0 },
  Wk = { on: 0, p: null, d: 1, yaw: 0, pit: 0, bob: 0, say: null };
{
  const F1 = -0.62,
    F2 = 2.2,
    Z0 = -33,
    DOORS = [17.8, 28.4, 41.8, 57.2],
    N = 220;
  const hp = V3(),
    a = V3(),
    b = V3(),
    c = V3(),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    one = V3(1, 1, 1);
  /* ---------- what lies about in a cabin: kind, place, speed, turning; in aircraft axes ---------- */
  const T = [];
  let ms = null;
  const KD = [
    /* paper, cup, blanket, pillow, bag, magazine: size, how easily the wind takes it */
    [0.21, 0.003, 0.29, 1.6],
    [0.075, 0.1, 0.075, 1.3],
    [0.62, 0.02, 0.46, 1.25],
    [0.4, 0.13, 0.28, 0.9],
    [0.42, 0.3, 0.2, 0.42],
    [0.21, 0.008, 0.28, 0.9],
  ];
  const CLR = [['#f4f3ee', '#ffffff', '#e9ecef'], ['#ffffff', '#e8e2d6'], ['#31456f', '#7a2438', '#5b6470'], ['#f1efe9', '#dfe4ec'], ['#1d2126', '#3a2c22', '#25406b', '#6d1f2c'], ['#b43b32', '#2b6a86', '#d6a93c', '#e9e6df']];
  const geo = (k) => {
    if (k === 1) return new THREE.CylinderGeometry(0.036, 0.026, 0.095, 12, 1, !0);
    const s = KD[k];
    if (s[1] < 0.03) {
      /* sheets and cloth are never quite flat */
      const g = new THREE.PlaneGeometry(s[0], s[2], 6, 6).rotateX(-Math.PI / 2),
        p = g.attributes.position,
        h = k === 2 ? 0.075 : 0.022;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * (k === 2 ? 11 : 9) + 1) * Math.cos(p.getZ(i) * (k === 2 ? 13 : 7)) * h);
      g.computeVertexNormals();
      return g;
    }
    const g = new THREE.BoxGeometry(s[0], s[1], s[2], 6, 4, 6),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = (p.getX(i) / s[0]) * 2,
        y = (p.getY(i) / s[1]) * 2,
        z = (p.getZ(i) / s[2]) * 2,
        l = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), k === 3 ? 2 : 5) + Math.pow(Math.abs(z), 5), k === 3 ? -0.28 : -0.2);
      p.setXYZ(i, (x * l * s[0]) / 2, (y * l * s[1]) / 2, (z * l * s[2]) / 2);
    }
    g.computeVertexNormals();
    return g;
  };
  Pr.make = () => {
    const R = RNG(4711);
    ms = KD.map((s, k) => {
      const o = new THREE.InstancedMesh(geo(k), new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), 60);
      o.frustumCulled = !1;
      o.castShadow = o.receiveShadow = !0;
      o.setColorAt(0, COL('#ffffff'));
      o.count = 0;
      o.visible = !1;
      Jet.root.add(o);
      return o;
    });
    const S0 = Wr.seats;
    for (let i = 0; i < N; i++) {
      const s = S0[(R() * S0.length) | 0],
        k = [0, 0, 0, 1, 1, 2, 3, 4, 5][(R() * 9) | 0],
        fl = R() < 0.45;
      T.push({
        k,
        h: V3(s.x + (R() - 0.5) * 0.4, s.y + (fl ? 0.03 + KD[k][1] / 2 : 0.74 + KD[k][1] / 2), s.z - (fl ? 0.42 : 0.3) + (R() - 0.5) * 0.15),
        c: COL(CLR[k][(R() * CLR[k].length) | 0]),
        r: R() * 6.28,
        p: V3(),
        v: V3(),
        w: V3(),
        e: V3(),
      });
    }
    Pr.reset();
  };
  Pr.reset = () => {
    Pr.on = Pr.f = Pr.fog = Pr.t = 0;
    Pr.p = 1;
    for (const t of T) {
      t.p.copy(t.h);
      t.v.set(0, 0, 0);
      t.e.set(0, t.r, 0);
      t.out = 0;
    }
    roar(0);
    mist(0);
  };
  const mist = (v) => {
    const o = document.getElementById('mist');
    if (!o) return;
    o.hidden = v < 0.01;
    o.style.opacity = v;
  };
  /* ---------- the sound of it ---------- */
  let ns = null;
  const roar = (v) => {
    if (!ns) {
      if (v < 0.01) return;
      const B = Snd.bus();
      if (!B) return;
      const L = B.ac.sampleRate * 3,
        bf = B.ac.createBuffer(1, L, B.ac.sampleRate),
        d = bf.getChannelData(0);
      let l = 0;
      for (let i = 0; i < L; i++) {
        const w = Math.random() * 2 - 1;
        l = l * 0.86 + w * 0.14;
        d[i] = l * 2.4 + w * 0.12;
      }
      /* the ends meet */
      for (let i = 0; i < 4000; i++) d[L - 1 - i] = mix(d[i], d[L - 1 - i], i / 4000);
      const s = B.ac.createBufferSource(),
        f = B.ac.createBiquadFilter(),
        g = B.ac.createGain();
      s.buffer = bf;
      s.loop = !0;
      f.type = 'lowpass';
      f.frequency.value = 900;
      g.gain.value = 0;
      s.connect(f).connect(g).connect(B.mas);
      s.start();
      ns = { ac: B.ac, f, g };
    }
    const t = ns.ac.currentTime;
    ns.g.gain.setTargetAtTime(v * 0.42, t, 0.08);
    ns.f.frequency.setTargetAtTime(500 + 3800 * v, t, 0.1);
  };
  /* ---------- the hull is open ---------- */
  const inside = () => Wk.on || Pr.see;
  Pr.step = (dt, rdt, ts) => {
    /* the lamps: steady, shaken when the hull opens, dead soon after the crash */
    const li = (G.lampK ?? 0.24) / Math.max(0.25, G.expo || 1),
      lt = S.alive ? (Pr.on && Pr.t < 2.6 && Math.sin(G.t * 61) + Math.sin(G.t * 37) > 0.7 ? 0.15 : 1) : Math.max(0, 1 - (Wr.t || 0) * 2) * (Math.random() < 0.5 ? 1 : 0.2);
    Dm.U.uLit.value = li * lt;
    const A = Dm.hA || 0;
    if (!(dt > 0)) {
      if (Pr.on) roar(0);
      return;
    }
    if (!S.alive || !A) {
      if (Pr.on) {
        Pr.on = 0;
        roar(0);
      }
      Pr.f *= Math.exp(-dt * 4);
      Pr.fog *= Math.exp(-dt * 1.5);
      mist(inside() ? Pr.fog * 0.62 : 0);
      return;
    }
    const V = clamp(S.V / 160, 0, 1.4);
    if (!Pr.on) {
      Pr.on = 1;
      Pr.t = 0;
      if (!S.gnd) {
        const k = inside() ? 1 : 0.4;
        Snd.play('impact', k, 1.5);
        Snd.play('tear', k * 0.8, 1.25, 0.02);
        Snd.whoosh(k);
        Pr.fog = 1;
        Bl.shake = Math.max(Bl.shake || 0, 0.6);
      }
    }
    Pr.t += dt;
    /* the higher, the more the air inside wants out; what it cannot do slowly it does at once */
    const dp = Math.max(0, Pr.p) * (0.4 + 0.6 * clamp(S.pos.y / 3000, 0, 1));
    const out = S.gnd ? 0 : dp * Math.min(1, A * 1.6);
    Pr.p = Math.max(0, Pr.p - out * dt * 0.42);
    Pr.f = clamp(out * 1.5 + V * Math.min(0.55, 0.12 + A * 0.14), 0, 1.6);
    Pr.fog = Math.max(0, Pr.fog - dt * (0.2 + Math.min(1, A) * 0.4));
    if (!S.gnd && Pr.t > 0.7 && !Cab.drop) Cab.drop = 1;
    roar(Math.min(1, Pr.f) * (inside() ? 1 : 0.22) * (ts < 0.6 ? 0.6 : 1));
    mist(inside() ? Pr.fog * 0.62 : 0);
    /* to the outside: a white plume and whatever was loose close to the hole */
    if (out > 0.12 && Math.random() < dt * 40 * out) {
      const h = hole(hp.set(0, 0, 0));
      if (h) {
        Dm.norm('hull', h[0], h[1], c).applyQuaternion(S.q);
        a.copy(Dm.back('hull', h[0], h[1], b)).applyQuaternion(S.q).add(S.pos);
        b.copy(S.vel).multiplyScalar(0.8).addScaledVector(c, 16);
        Sh.bits(Math.random() < 0.6 ? 'liner' : 'insul', a, b, 1, 4, { r: 0.4, s: 0.5 });
        Gt.burst('fluff', a, b, 10, 6, { r: 0.4 });
      }
    }
    const w = Pr.f;
    for (const t of T) {
      if (t.out) continue;
      const K = KD[t.k][3];
      const h = hole(t.p);
      if (!h) break;
      Dm.back('hull', h[0], h[1], a);
      a.sub(t.p);
      const d = Math.max(0.3, a.length()),
        pl = (w * K * 26) / (0.6 + d * 0.32);
      if (t.v.lengthSq() < 0.001 && pl < 5) continue;
      /* first along the aisle, then across to the hole; a swirl on top */
      const n = G.t * 5 + t.r * 9;
      t.v.addScaledVector(a, (pl * dt) / d);
      t.v.x += Math.sin(n) * w * 9 * dt;
      t.v.y += (Math.cos(n * 1.3) * w * 9 + Math.min(9, pl * 0.5) - 9.81 + (S.g > 1 ? 0 : 3)) * dt;
      t.v.multiplyScalar(Math.exp(-dt * (0.8 + K * 0.9)));
      const sp = t.v.length();
      t.p.addScaledVector(t.v, dt);
      t.e.x += dt * sp * 1.9 * Math.sin(t.r * 7);
      t.e.y += dt * sp * 1.3;
      t.e.z += dt * sp * 1.7 * Math.cos(t.r * 5);
      if (d < 0.55 || (sp * dt * 1.5 > d && d < 2)) {
        t.out = 1;
        b.copy(t.p).applyQuaternion(S.q).add(S.pos);
        a.normalize().multiplyScalar(14).applyQuaternion(S.q).addScaledVector(S.vel, 0.85);
        Sh.bits(t.k === 4 ? 'bag' : 'liner', b, a, 1, 3, { r: 0.1, s: t.k === 4 ? 1 : 0.4 });
        continue;
      }
      /* walls, floor, ceiling */
      const up = t.p.y > 2.3,
        lo = (up ? F2 : F1) + 0.04,
        hi = up ? 4.5 : 1.95,
        X = up ? 1.9 : 2.95;
      if (t.p.y < lo) {
        t.p.y = lo;
        t.v.y = Math.abs(t.v.y) * 0.3;
        t.v.multiplyScalar(0.9);
      } else if (t.p.y > hi) {
        t.p.y = hi;
        t.v.y = -Math.abs(t.v.y) * 0.3;
      }
      if (Math.abs(t.p.x) > X && d > 1) {
        t.p.x = Math.sign(t.p.x) * X;
        t.v.x *= -0.35;
      }
      t.p.z = clamp(t.p.z, -26, 26);
    }
  };
  /* the opening that pulls most at this place */
  const hole = (p) => {
    let o = null,
      m0 = 1e9;
    for (const h of Dm.HL) {
      Dm.back('hull', h[0], h[1], b);
      const d = b.distanceToSquared(p) / (0.2 + h[2]);
      if (d < m0) {
        m0 = d;
        o = h;
      }
    }
    return o;
  };
  Pr.draw = () => {
    if (!ms) return;
    const v = S.alive && !Wr.on && !Fj.on && (Wk.on || Pr.see || (Dm.hole && !Dm.pit));
    for (const o of ms) {
      o.visible = !!v;
      o.count = 0;
    }
    if (!v) return;
    for (const t of T) {
      if (t.out) continue;
      const o = ms[t.k];
      if (o.count >= 60) continue;
      o.setMatrixAt(o.count, m.compose(t.p, q.setFromEuler(e.set(t.e.x, t.e.y, t.e.z)), one));
      o.setColorAt(o.count, t.c);
      o.count++;
    }
    for (const o of ms) {
      o.instanceMatrix.needsUpdate = !0;
      if (o.instanceColor) o.instanceColor.needsUpdate = !0;
    }
  };

  /* ================= getting up and walking about ================= */
  const L = {
    zh: { up: '离开座位', back: 'E 回到机长座位', dn: '楼下：主客舱', top: '楼上：上层客舱', go: 'WASD 走动　Shift 快走　拖动看四周　E 回座位', st: ['舱压', '机身破损', '左翼', '右翼', '发动机', '乘客'], ok: '正常', br: '氧气面罩已放下', hurt: (n) => `${n} 个受伤` },
    en: { up: 'Leave the seat', back: 'E  back to the seat', dn: 'Downstairs: main cabin', top: 'Upstairs: upper cabin', go: 'WASD walk   Shift faster   drag to look   E back to the seat', st: ['Cabin air', 'Hull torn', 'Left wing', 'Right wing', 'Engines', 'Passengers'], ok: 'fine', br: 'oxygen masks down', hurt: (n) => `${n} hurt` },
  };
  Wk.L = () => L[Wk.lang?.() === 'en' ? 'en' : 'zh'];
  Wk.start = () => {
    Wk.on = 1;
    Wk.p = V3(0, F2, 7.7 + Z0);
    Wk.d = 1;
    Wk.v = V3();
    Wk.yaw = Math.PI;
    Wk.pit = -0.06;
    Wk.y0 = S.pos.y;
    Wk.fd = 1;
    Wk.kn = 0;
    Wk.say?.(Wk.L().go, 5);
  };
  Wk.stop = () => {
    if (!Wk.on) return;
    Wk.on = 0;
    const o = document.getElementById('wst');
    if (o) o.hidden = !0;
    fade(0);
    mist(0);
  };
  const fade = (v) => {
    const o = document.getElementById('wfd');
    if (!o) return;
    o.hidden = v < 0.01;
    o.style.opacity = Math.min(1, v);
  };
  /* may one stand here? */
  const free = (x, s, d) => {
    if (d) return s > 7.35 && s < 22.7 && Math.abs(x) < (Math.abs(s - 14.8) < 0.45 ? 1.2 : 0.2);
    if (s < 8.4 || s > 58) return !1;
    const X = Math.abs(x);
    if (X > 1.06 && X < 1.42) return !0;
    if (s < 9.35) return X < 2.4;
    for (const q of DOORS) {
      const u = Math.abs(s - q);
      if (u < 0.86 && X < 2.62 && (X > 1.06 || u > 0.68)) return !0;
    }
    return !1;
  };
  Wk.free = free;
  Wk.step = (rdt, K, stop) => {
    if (!Wk.on) return;
    Wk.fd = Math.max(0, Wk.fd - rdt * 3.2);
    fade(Wk.fd);
    if (stop) return;
    const p = Wk.p,
      f = (K.w ? 1 : 0) - (K.s ? 1 : 0),
      r = (K.d ? 1 : 0) - (K.a ? 1 : 0),
      sp = K.Shift ? 3.4 : 1.75,
      l = Math.hypot(f, r) || 1,
      sy = Math.sin(Wk.yaw),
      cy = Math.cos(Wk.yaw),
      k = S.wreck ? 0 : 1,
      vx = ((-sy * f + cy * r) / l) * sp * k,
      vz = ((-cy * f - sy * r) / l) * sp * k,
      g = 1 - Math.exp(-rdt * 9);
    Wk.v.x += (vx - Wk.v.x) * g;
    Wk.v.z += (vz - Wk.v.z) * g;
    /* a rushing cabin pulls at him too */
    let wx = 0,
      wz = 0;
    if (Pr.f > 0.25 && S.alive) {
      const h = hole(p);
      if (h) {
        wz = clamp(h[0] + Z0 - p.z, -1, 1) * Pr.f * 0.9;
        wx = Math.sin(G.t * 3) * 0.1;
      }
    }
    const nx = p.x + (Wk.v.x + wx) * rdt,
      nz = p.z + (Wk.v.z + wz) * rdt,
      s = p.z - Z0;
    if (free(nx, s, Wk.d)) p.x = nx;
    else if (Math.abs(vz) > 0.3) {
      /* he finds the aisle by himself */
      const t = Wk.d ? 0 : Math.sign(p.x || 1) * 1.24,
        u = p.x + clamp(t - p.x, -1, 1) * rdt * 2.2;
      if (free(u, s, Wk.d)) p.x = u;
    }
    if (free(p.x, nz - Z0, Wk.d)) p.z = nz;
    else if (Math.abs(vz) > 0.3) {
      const t = Wk.d ? 0 : Math.sign(p.x || 1) * 1.24,
        u = p.x + clamp(t - p.x, -1, 1) * rdt * 2.2;
      if (free(u, s, Wk.d)) p.x = u;
    }
    const v = Math.hypot(Wk.v.x, Wk.v.z);
    Wk.bob += v * rdt;
    /* stairs: behind the last row upstairs, by the second door below */
    const S1 = p.z - Z0;
    if (Wk.d && S1 > 22.55 && vz > 0.3) {
      Wk.d = 0;
      p.set(1.9, F1, 17.8 + Z0);
      Wk.yaw = Math.PI / 2 + 0.6;
      Wk.fd = 1.25;
      Wk.say?.(Wk.L().dn, 2);
      Wk.v.set(0, 0, 0);
    } else if (!Wk.d && Math.abs(S1 - 17.8) < 0.5 && p.x > 2.5 && vx > 0.3) {
      Wk.d = 1;
      p.set(0, F2, 22.2 + Z0);
      Wk.yaw = 0;
      Wk.fd = 1.25;
      Wk.say?.(Wk.L().top, 2);
      Wk.v.set(0, 0, 0);
    }
    p.y = Wk.d ? F2 : F1;
    /* a blow throws him to the floor */
    const gf = S.wreck ? 1 : clamp((Math.abs((S.g || 1) - 1) - 1.2) * 0.4, 0, 0.5);
    Wk.kn += (gf - Wk.kn) * Math.min(1, rdt * (gf > Wk.kn ? 7 : 1.2));
    stat();
  };
  /* the eye */
  Wk.eye = (cam) => {
    const p = Wk.p,
      B = S.wreck ? bodyAt(p.z) : null,
      Q = B ? B.q : S.q;
    a.set(
      p.x + Math.sin(Wk.bob * 3.6) * 0.016,
      p.y + (Wk.d ? 1.6 : 1.64) + Math.abs(Math.cos(Wk.bob * 3.6)) * 0.03 - Wk.kn * 0.95,
      p.z,
    );
    if (S.alive) {
      const k = clamp(Pr.f * 0.02 + (Bl.shake || 0) * 0.03 + (S.buf || 0) * 0.02, 0, 0.06);
      a.x += (Math.random() - 0.5) * k;
      a.y += (Math.random() - 0.5) * k;
    }
    if (B) a.sub(B.c);
    a.applyQuaternion(Q).add(B ? B.p : S.pos);
    cam.position.copy(a);
    cam.quaternion.copy(Q);
    cam.rotateY(Wk.yaw);
    cam.rotateX(Wk.pit + Wk.kn * 0.25);
    cam.rotateZ(Wk.kn * 0.35);
  };
  const bodyAt = (z) => {
    const F = Wr.fus;
    for (let i = F.length - 1; i >= 0; i--) if (z >= F[i].z0) return F[i];
    return F[0];
  };
  Wk.look = (dx, dy) => {
    Wk.yaw += dx;
    Wk.pit = clamp(Wk.pit + dy, -1.25, 1.25);
  };
  let sT = 0;
  const stat = () => {
    if (G.t - sT < 0.2 && sT <= G.t) return;
    sT = G.t;
    const o = document.getElementById('wst');
    if (!o) return;
    o.hidden = !1;
    const t = Wk.L(),
      on = (k) => Jet.parts[k].userData.on,
      w = (i) => {
        let m = 0;
        for (let x = 4; x < 31; x += 0.5) m = Math.max(m, Dm.box(i, x));
        return on(i ? 'wiR' : 'wiL') ? Math.max(m, (31.6 - Math.min(31.6, S.cut[i])) / 31.6) : 1;
      },
      en = Jet.eng.filter((e) => e.on && e.p.userData.on).length,
      hu = Wr.seats.filter((s) => s.hurt || s.out).length,
      pc = (v) => (v < 0.005 ? t.ok : '-' + Math.round(v * 100) + '%'),
      R = [
        [Math.round((0.35 + 0.65 * Pr.p) * 100) + '%', Pr.p > 0.97 ? 0 : Pr.p > 0.6 ? 1 : 2],
        [(Dm.hA || 0) > 0.01 ? (Dm.hA || 0).toFixed(1) + ' m²' : t.ok, Dm.hA > 2 ? 2 : Dm.hA > 0.01 ? 1 : 0],
        [pc(w(0)), w(0) > 0.4 ? 2 : w(0) > 0.005 ? 1 : 0],
        [pc(w(1)), w(1) > 0.4 ? 2 : w(1) > 0.005 ? 1 : 0],
        [en + ' / 4', en < 2 ? 2 : en < 4 ? 1 : 0],
        [hu ? t.hurt(hu) : Cab.drop ? t.br : Wr.seats.length + '', hu ? 2 : Cab.drop ? 1 : 0],
      ];
    o.innerHTML = R.map((r, i) => `<span class="l${r[1]}"><i>${t.st[i]}</i>${r[0]}</span>`).join('');
  };
}
