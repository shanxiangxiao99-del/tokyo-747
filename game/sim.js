/* Flight physics for a 250 t four-engine jet, contact with ground, water and buildings, and what breaks. */
const S = {
  pos: V3(),
  vel: V3(),
  q: new THREE.Quaternion(),
  w: V3(),
  thr: 0,
  flap: 0,
  flapSet: 0,
  gear: 1,
  gearSet: 1,
  brk: 0,
  spd: 0,
  spdSet: 0,
  ail: 0,
  ele: 0,
  rud: 0,
  gHold: 0,
  V: 0,
  al: 0,
  be: 0,
  ra: 0,
  g: 1,
  gnd: !1,
  assist: !0,
  alive: !0,
  rev: 0,
  fx: 0,
  bodies: [],
  wreck: !1,
  wet: !1,
  wheel: 0,
  shake: 0,
};
{
  const MASS = 25e4,
    AR = 525,
    GR = 9.81,
    I = V3(4.5e7, 7e7, 2.6e7);
  const WH = [
    [0, -5.9, -25.2],
    [-1.9, -5.9, 3.1],
    [1.9, -5.9, 3.1],
    [-5.5, -5.9, -0.1],
    [5.5, -5.9, -0.1],
  ].map((a) => V3(...a));
  /* contact points: x,y,z,part */
  const CP = [
    [0, -1, -33, 'fusF'],
    [0, 4.2, -28, 'fusF'],
    [0, -3.9, -24, 'fusF'],
    [0, -3.9, -13, 'fusF'],
    [3.2, 0, -20, 'fusF'],
    [-3.2, 0, -20, 'fusF'],
    [0, 5, -15, 'fusF'],
    [0, -4.4, -3, 'fusM'],
    [0, -4.4, 6, 'fusM'],
    [0, -3.9, 12, 'fusM'],
    [3.25, 0, 2, 'fusM'],
    [-3.25, 0, 2, 'fusM'],
    [0, 3.4, 4, 'fusM'],
    [0, -3.3, 18, 'fusA'],
    [0, -1, 27, 'fusA'],
    [0, 1.3, 37, 'fusA'],
    [0, 3.3, 20, 'fusA'],
    ...[-1, 1].flatMap((k) => {
      const s = k < 0 ? 'L' : 'R';
      return [
        [k * 9, -1.6, -3, 'wi' + s],
        [k * 9, -1.9, 7, 'wi' + s],
        [k * 15.5, -0.9, 2, 'wi' + s],
        [k * 15.5, -1.1, 9, 'wi' + s],
        [k * 20, -0.2, 6, 'wo' + s],
        [k * 25, 0.3, 9.5, 'wo' + s],
        [k * 31.5, 1.1, 16, 'wo' + s],
        [k * 32.9, 2.9, 19, 'wo' + s],
        [k * 10.8, 2.6, 36, 'st' + s],
      ];
    }),
    [0, 13.2, 36, 'fin'],
    [0, 8, 30, 'fin'],
    [-21.2, -3.6, 3, 'e1'],
    [-11.9, -4.6, -4.5, 'e2'],
    [11.9, -4.6, -4.5, 'e3'],
    [21.2, -3.6, 3, 'e4'],
  ].map((a) => ({ p: V3(a[0], a[1], a[2]), k: a[3] }));
  const f = V3(),
    t = V3(),
    vb = V3(),
    a1 = V3(),
    a2 = V3(),
    a3 = V3(),
    qi = new THREE.Quaternion(),
    F = V3(),
    U = V3(),
    R = V3();
  S.F = F;
  S.U = U;
  S.R = R;
  S.basis = () => {
    F.set(0, 0, -1).applyQuaternion(S.q);
    U.set(0, 1, 0).applyQuaternion(S.q);
    R.set(1, 0, 0).applyQuaternion(S.q);
  };
  S.bank = () => Math.atan2(-R.y, U.y);
  S.pitch = () => Math.asin(clamp(F.y, -1, 1));
  S.hdg = () => (Math.atan2(F.x, -F.z) / DEG + 360) % 360;
  const on = (k) => Jet.parts[k].userData.on;
  S.ev = {};
  const ev = (k, ...a) => S.ev[k]?.(...a);
  S.sn = 0;
  S.set = (x, y, z, h, v, o = {}) => {
    S.sn++;
    S.pos.set(x, y, z);
    S.q.setFromEuler(new THREE.Euler((o.pitch || 0) * DEG, -h * DEG, 0, 'YXZ'));
    S.basis();
    S.vel.copy(F).multiplyScalar(v);
    S.vel.y = v * Math.sin((o.path || 0) * DEG);
    S.w.set(0, 0, 0);
    S.thr = o.thr || 0;
    S.flap = o.flap || 0;
    S.flapSet = o.flapSet ?? 0;
    S.gear = S.gearSet = o.gear ?? 1;
    S.spd = S.spdSet = 0;
    S.gHold = (o.path || 0) * DEG;
    S.gnd = v < 1;
    S.alive = !0;
    S.wreck = !1;
    S.wet = !1;
    S.bodies.length = 0;
    S.ail = S.ele = S.rud = S.brk = 0;
    S.rev = 0;
    S.shake = 0;
    for (const e of Jet.eng) e.n1 = 0.25 + 0.75 * S.thr;
    S.air = v > 1;
    S.st = S.buf = 0;
    S.down = null;
    S.belly = 0;
  };
  S.step = (dt) => {
    if (!S.alive) return;
    S.basis();
    qi.copy(S.q).invert();
    vb.copy(S.vel).applyQuaternion(qi);
    const V = (S.V = S.vel.length()),
      u = Math.max(2, -vb.z),
      al = (S.al = V > 12 ? Math.atan2(-vb.y, u) : 0),
      be = (S.be = V > 12 ? Math.atan2(vb.x, u) : 0);
    const rho = 1.225 * Math.exp(-S.pos.y / 9000),
      Q = 0.5 * rho * V * V,
      eff = clamp(Q / 3300, 0, 1.25),
      fl = S.flap,
      ge = S.gear;
    S.Q = Q;
    const am = mix(0.245, 0.27, fl);
    let CL = 0.27 + 0.95 * fl + 5.1 * clamp(al, -0.2, am) - 0.35 * S.spd;
    if (al > am) CL = mix(CL, 0.75, ss(am, am + 0.16, al));
    const agl = S.pos.y - 6 - (City.cls(S.pos.x, S.pos.z) === 0 ? 0 : GY),
      gef = mix(0.55, 1, clamp(agl / 45, 0, 1));
    const lL0 = S.asy || 0;
    const lL = (on('wiL') ? 0.31 : 0) + (on('woL') && on('wiL') ? 0.19 : 0),
      lR = (on('wiR') ? 0.31 : 0) + (on('woR') && on('wiR') ? 0.19 : 0),
      lf = lL + lR;
    const CD =
      0.0175 +
      0.047 * gef * CL * CL +
      0.022 * ge +
      0.075 * fl * fl +
      0.018 * fl +
      0.075 * S.spd +
      0.5 * ss(am - 0.03, am + 0.3, Math.abs(al)) +
      0.45 * be * be +
      (1 - lf) * 0.09 +
      (S.dra || 0) +
      0.035 * ss(238, 300, V) +
      0.16 * ss(290, 370, V);
    f.set(0, 0, 0);
    let mx = 0,
      my = 0,
      mz = 0;
    if (V > 1) {
      const x = vb.x / V,
        y = vb.y / V,
        z = vb.z / V,
        L = CL * Q * AR * lf,
        D = CD * Q * AR;
      f.set(-x * D - be * Q * AR * (on('fin') ? 1 : 0.35), -z * L - y * D, y * L - z * D);
      S.g = f.y / (MASS * GR);
      mz = (lL - lR + lL0) * CL * Q * AR * 15 * -1;
      mz *= 1;
    }
    /* engines */
    let Tm = 0;
    for (const e of Jet.eng) {
      const ok = e.on && e.p.userData.on,
        tg = ok ? 0.25 + 0.75 * S.thr : e.p.userData.on ? 0.12 * Math.min(1, V / 120) : 0;
      e.n1 += (tg - e.n1) * (1 - Math.exp(-dt * (tg > e.n1 ? 0.75 : 0.55)));
      const r = clamp((e.n1 - 0.25) / 0.75, 0, 1);
      let T = ok
        ? (S.gta ? 372e3 * (1 + (S.bo || 0) * 1.1) : 272e3) *
          Math.pow(r, 1.35) *
          (1 - ((S.gta ? 0.2 : 0.33) * V) / 250) *
          Math.pow(rho / 1.225, 0.75)
        : 0;
      if (S.rev > 0 && ok) T = -T * 0.55 * S.rev - (S.rev > 0.5 ? 52e3 : 0) * Math.min(1, V / 40);
      Tm += T;
      f.z -= T;
      my += T * e.x * 1;
    }
    const imb = my;
    S.T = Tm;
    f.applyQuaternion(S.q);
    f.y -= MASS * GR;
    /* attitude */
    const bank = S.bank(),
      pit = S.pitch(),
      om = V > 45 && !S.gnd ? (GR * Math.tan(clamp(bank, -1.1, 1.1))) / V : 0;
    t.set(0, -om, 0).applyQuaternion(qi);
    let p, q, r;
    const ctl = on('fin') ? 1 : 0.25,
      cE = (on('stL') ? 0.5 : 0) + (on('stR') ? 0.5 : 0);
    if (S.assist && S.gta && !S.gnd) {
      /* arcade handling: the aircraft goes where it is pointed and stays there */ p = S.ail * 0.86;
      if (Math.abs(S.ail) < 0.04) p = Math.abs(bank) < 0.42 ? clamp(-bank * 0.5, -0.14, 0.14) : 0;
      const g = Math.asin(clamp(S.vel.y / Math.max(V, 1), -1, 1));
      if (Math.abs(S.ele) > 0.04) {
        q = S.ele * 0.36;
        S.gHold = g;
      } else {
        S.gHold = clamp(S.gHold, -1.35, 1.35);
        q = Math.abs(bank) < 1.35 ? clamp((S.gHold - g) * 0.9, -0.1, 0.1) : 0;
      }
      if (al > am - 0.055) q -= (al - am + 0.055) * 2.6;
      if (al < -0.12) q -= (al + 0.12) * 4;
      p -= t.z;
      q += t.x;
      r = t.y - S.rud * 0.2 - be * 1.1;
    } else if (S.real && !S.gnd) {
      /* the real thing: the surfaces only make it start to turn or pitch. It keeps the bank it has, sinks its nose in turns, yaws the wrong way first and swings from side to side */
      S.tr = clamp((S.tr || 0) + S.ele * dt * 0.08, -1, 1);
      const th = S.T0 || 0;
      S.T0 = th + (Tm / 1.1e6 - th) * Math.min(1, dt * 2);
      q = (0.036 - 0.028 * fl + S.tr * 0.17 + S.ele * (S.ele > 0 ? 0.15 : 0.12) + (th - 0.35) * 0.018 - al) * 1.45;
      p = S.ail * 0.36 * (1 - 0.35 * ss(150, 240, V)) - be * 0.55 + bank * 0.012 - t.z * 0.35;
      r = -be * 1.05 - S.rud * 0.13 + S.ail * 0.05 * ss(0.1, 0.4, al * 4);
    } else if (S.assist) {
      p = S.ail * 0.42;
      if (Math.abs(S.ail) < 0.04) p = clamp(-bank * 0.75, -0.25, 0.25);
      else if (Math.abs(bank) > 1.05 && p * bank > 0) p = -(Math.abs(bank) - 1.05) * 1.6 * Math.sign(bank);
      const g = Math.asin(clamp(S.vel.y / Math.max(V, 1), -1, 1));
      if (S.gnd) q = S.ele > 0.05 ? (pit < 0.17 ? S.ele * 0.075 : -0.03) : S.nose ? 0 : -0.045;
      else {
        if (Math.abs(S.ele) > 0.04) {
          q = S.ele * 0.17;
          S.gHold = g;
          if ((pit > 0.5 && q > 0) || (pit < -0.6 && q < 0)) q = 0;
        } else {
          const slow = mix(92, 66, fl);
          S.gHold = clamp(S.gHold, -0.2, 0.2);
          q = clamp(((V < slow ? Math.min(S.gHold, -0.03 - (slow - V) * 0.005) : S.gHold) - g) * 0.95, -0.09, 0.09);
        }
        if (al > am - 0.055) q -= (al - am + 0.055) * 2.6;
        if (al < -0.1) q -= (al + 0.1) * 4;
      }
      p -= t.z;
      q += t.x;
      r = t.y - S.rud * 0.09 - be * 1.3;
    } else {
      p = S.ail * 0.5 - be * 0.25;
      q = (0.035 - 0.03 * fl + S.ele * (S.ele > 0 ? 0.26 : 0.18) - al) * 1.7;
      r = -be * 1.6 - S.rud * 0.13;
      if (S.gnd && S.nose && S.ele < 0.05) q = 0;
      if (!S.gnd) {
        p += (hashI((G.t * 3) | 0, 1) - 0.5) * 0.02;
        q += (hashI((G.t * 3) | 0, 2) - 0.5) * 0.008;
      }
    }
    /* rough air: slow gusts that rock the aircraft, stronger near the roofs */
    const sn = (t, k) => Math.sin(t + k) * 0.5 + Math.sin(t * 2.3 + k * 1.7) * 0.3 + Math.sin(t * 4.1 + k * 2.9) * 0.2,
      T = G.t;
    let soft = 1;
    if (!S.gnd && V > 30) {
      const tb = (0.3 + 0.8 * Math.exp(-Math.max(0, agl) / 240)) * clamp(V / 130, 0.3, 1.4);
      p += tb * 0.05 * sn(T * 0.9, 1);
      q += tb * 0.0085 * sn(T * 0.75, 4);
      r += tb * 0.007 * sn(T * 0.8, 7);
      S.vel.y += tb * 1.1 * sn(T * 1.15, 2) * dt;
      /* the stall: first the airflow starts to break away and the airframe trembles, then lift goes, the nose falls and one wing goes first */
      const near = ss(am - 0.06, am, al),
        deep = ss(am - 0.005, am + 0.09, al) * ss(20, 60, agl);
      const slow = S.st > 0.35 && (al > am - 0.05 || V < mix(84, 60, fl));
      S.st = clamp(
        (S.st || 0) +
          (slow ? Math.max(deep, 0.55) : deep > S.st ? deep : -1) * (slow || deep > S.st ? dt * 0.9 : dt * 0.55),
        0,
        1,
      );
      if (S.st < 0.05) S.sd = Math.abs(bank) > 0.06 ? Math.sign(bank) : Math.sin(T * 3.7) > 0 ? 1 : -1;
      const k = S.st,
        gt = S.gta ? 0.55 : 1;
      S.buf = Math.max(near * 0.5, k);
      p += S.buf * 0.045 * Math.sin(T * 19) * Math.sin(T * 2.9);
      q += S.buf * 0.012 * Math.sin(T * 16.3 + 1);
      if (k > 0.02) {
        p += k * S.sd * 0.34 * gt * (1 - ss(0.7, 1.25, Math.abs(bank)));
        r -= k * S.sd * 0.05 * gt;
        q -= k * (0.2 + 0.1 * gt) * ss(-0.62, -0.1, pit);
        soft = 1 - 0.62 * k;
        if (S.assist) S.gHold = Math.min(S.gHold, Math.asin(clamp(S.vel.y / Math.max(V, 1), -1, 1)));
      }
    } else {
      S.st = 0;
      S.buf = 0;
    }
    const w = S.w,
      e = (S.gnd ? eff : Math.max(eff, 0.08)) * soft;
    const qk = S.gta ? 2.3 : S.real && !S.gnd ? 0.72 : 1;
    w.z += (-p - w.z) * (1 - Math.exp(-dt * 2.1 * qk * e * ctl));
    w.x += (q - w.x) * (1 - Math.exp(-dt * 1.9 * qk * e * Math.max(cE, 0.1)));
    w.y += (r - w.y) * (1 - Math.exp(-dt * (S.real && !S.gnd ? 0.75 : 1.7) * e * ctl));
    w.y += (imb / I.y) * dt * (S.real ? 0.8 : S.assist && eff > 0.3 ? 0.25 : 1);
    w.z += (mz / I.z) * dt * 0.9;
    if (cE < 0.9) w.x -= (1 - cE) * 0.25 * eff * dt;
    /* wheels */
    let load = 0;
    S.nose = !1;
    const was = S.gnd;
    if (S.gear > 0.95)
      for (let k = 0; k < 5; k++) {
        a1.copy(WH[k]).applyQuaternion(S.q);
        const x = S.pos.x + a1.x,
          z = S.pos.z + a1.z,
          c = City.cls(x, z);
        if (c === 0) continue;
        const pen = GY - (S.pos.y + a1.y);
        if (pen <= 0 || pen > 3) continue;
        a2.copy(w).cross(WH[k]).applyQuaternion(S.q);
        const n = clamp((k ? 2.3e6 : 1.1e6) * pen - (k ? 5.2e5 : 2.6e5) * (S.vel.y + a2.y), 0, 4e6);
        if (n <= 0) continue;
        load += n;
        f.y += n;
        if (!k) S.nose = !0;
        a3.set(0, n, 0).applyQuaternion(qi);
        const h = WH[k];
        w.x += ((h.y * a3.z - h.z * a3.y) / I.x) * dt;
        w.z += ((h.x * a3.y - h.y * a3.x) / I.z) * dt;
      }
    S.gnd = load > 2e4;
    const rw = Pl.onRunway(S.pos.x, S.pos.z);
    S.rw = rw;
    if (S.gnd && !was) ev('touch', -S.vel.y, bank, pit, rw);
    S.vel.addScaledVector(f, dt / MASS);
    if (S.gnd) {
      const l = Math.hypot(F.x, F.z) || 1,
        fx = F.x / l,
        fz = F.z / l,
        gp = Math.min(1, load / (MASS * GR));
      let vf = S.vel.x * fx + S.vel.z * fz,
        vs = -S.vel.x * fz + S.vel.z * fx;
      vs -= clamp(vs * 5 * dt, -6.5 * gp * dt, 6.5 * gp * dt);
      const pav = rw || City.cls(S.pos.x, S.pos.z) === 3,
        d = ((pav ? 0.016 : 0.07) + S.brk * 0.36 * (1 - 0.38 * G.u.uWet.value)) * GR * gp * dt;
      vf = Math.abs(vf) < d ? 0 : vf - Math.sign(vf) * d;
      S.vel.x = vf * fx - vs * fz;
      S.vel.z = vf * fz + vs * fx;
      const st = clamp(S.rud + (S.assist ? S.ail : 0), -1, 1);
      w.y +=
        ((-st * Math.min(0.24, Math.abs(vf) * 0.045)) / (1 + Math.abs(vf) * 0.075) - w.y) * Math.min(1, dt * 5 * gp);
      S.wheel = vf / 0.62;
      S.slip = vs;
    } else S.wheel *= 1 - dt * 0.4;
    S.pos.addScaledVector(S.vel, dt);
    const m = w.length();
    if (m > 1e-7) S.q.multiply(qi.setFromAxisAngle(a1.copy(w).divideScalar(m), m * dt)).normalize();
    S.flap += clamp(S.flapSet - S.flap, -dt * 0.12, dt * 0.12);
    S.gear += clamp(S.gearSet - S.gear, -dt * 0.22, dt * 0.22);
    S.spd += clamp(S.spdSet - S.spd, -dt * 1.2, dt * 1.2);
    const rv = S.gnd && S.thr < 0.03 && V > 18 && S.brk > 0.2 ? 1 : 0;
    S.rev += clamp(rv - S.rev, -dt * 0.7, dt * 0.7);
    const flx = clamp(S.g * 1.55 * (V > 30 ? 1 : 0) + (S.gnd ? -0.35 : 0), -0.8, 4.2);
    {
      /* the wings are springs: they bend with the load, and go on swinging after every bump */ const k = S.gnd
          ? 120
          : 74,
        c = S.gnd ? 15 : 8.5 + V * 0.02,
        fl2 = S.flu || 0,
        bf = S.buf || 0,
        gu = S.gnd ? 0 : clamp(V / 130, 0.3, 1.5) * (0.35 + Math.exp(-Math.max(0, agl) / 260));
      S.fxv =
        (S.fxv || 0) +
        ((flx - S.fx) * k -
          S.fxv * c +
          gu * 7 * (Math.sin(G.t * 2.1) * 0.5 + Math.sin(G.t * 4.7 + 1) * 0.3 + Math.sin(G.t * 7.3 + 2) * 0.35) +
          bf * 46 * Math.sin(G.t * 15.5) +
          fl2 * 95 * Math.sin(G.t * 19)) *
          dt;
      S.fx = clamp(S.fx + S.fxv * dt, -1.7, 5);
      S.fav =
        (S.fav || 0) +
        ((-S.w.z * 2.2 - (S.fa || 0)) * 40 -
          S.fav * c +
          gu * 4 * (Math.sin(G.t * 3.3) + 0.6 * Math.sin(G.t * 5.9 + 2)) +
          fl2 * 70 * Math.sin(G.t * 22 + 1) +
          bf * 30 * Math.sin(G.t * 13 + 1)) *
          dt;
      S.fa = clamp((S.fa || 0) + S.fav * dt, -1.3, 1.3);
    }
    S.shake = Math.max(0, S.shake - dt * 1.4);
  };
  /* damage: called once per rendered frame with a fine sweep */
  const dirW = V3(),
    lp = V3();
  S.collide = (dt) => {
    if (!S.alive) return;
    S.basis();
    const low = S.pos.y < 700;
    S.scr = 0;
    if (!low) return;
    const n = Math.max(1, Math.ceil((S.V * dt) / 2.2));
    for (const c of CP) {
      const P = Jet.parts[c.k].userData;
      if (!P.on) continue;
      a1.copy(c.p);
      a1.y += c.p.x && Math.abs(c.p.x) > 4 ? S.fx * Math.pow((Math.abs(c.p.x) - 3.2) / 29, 2) : 0;
      a2.copy(a1).applyQuaternion(S.q);
      a3.copy(S.w).cross(c.p).applyQuaternion(S.q).add(S.vel);
      let hit = null;
      for (let i = 0; i < n && !hit; i++) {
        const k = (i / n) * dt,
          x = S.pos.x + a2.x - a3.x * k,
          y = S.pos.y + a2.y - a3.y * k,
          z = S.pos.z + a2.z - a3.z * k;
        if (y < GY + 640 && y > -20) {
          const h = City.hit(x, y, z) || (Bd.L.length && Bd.hitAt(x, y, z));
          if (h) hit = { h, x, y, z };
        }
      }
      if (hit) {
        if (strike(c, hit, a3.clone(), dt)) return;
        continue;
      }
      const x = S.pos.x + a2.x,
        y = S.pos.y + a2.y,
        z = S.pos.z + a2.z,
        cl = City.cls(x, z),
        gy = cl === 0 ? 0 : cl < 0 ? 0 : GY,
        pen = gy - y;
      if (pen <= 0) continue;
      if (cl === 0 && c.p.y > 1 && !c.k.startsWith('w') && S.V < 20) continue;
      if (scrape(c, x, gy, z, pen, a3.clone(), dt, cl === 0 || cl < 0)) return;
    }
  };
  const strike = (c, o, v, dt) => {
    /* building */
    const { b, u, v: vv, c: cs, s } = o.h,
      du = b[2] / 2 - Math.abs(u),
      dv = b[3] / 2 - Math.abs(vv),
      dt2 = b[4] - o.y,
      sm = b[4] < 15 && b[2] * b[3] < 700,
      sp = v.length();
    let nx = 0,
      ny = 0,
      nz = 0;
    if (dt2 < Math.min(du, dv) && v.y < 0) ny = 1;
    else if (du < dv) {
      const q = Math.sign(u);
      nx = cs * q;
      nz = s * q;
    } else {
      const q = Math.sign(vv);
      nx = -s * q;
      nz = cs * q;
    }
    const nr = dirW.set(nx, ny, nz),
      vn = -v.dot(nr);
    if (vn <= 0 && !sm) return !1;
    const P = Jet.parts[c.k].userData,
      pt = V3(o.x, o.y, o.z),
      E = sm ? Math.min(vn, sp) * 0.45 : Math.max(vn, sp * 0.25);
    ev('mark', pt, sm ? 9 : clamp(5 + E * 0.16, 6, 24), nr.clone());
    if (E > 9) {
      local(c, nr, E);
      if (c.k.startsWith('fus') || (c.k.startsWith('wi') && !sm)) {
        wreck(pt, nr.clone(), E, 'bld');
        return !0;
      }
      P.hp = 0;
      lose(c.k, pt, nr, v);
      const arm = c.p.x;
      S.w.y += clamp(arm / 30, -1, 1) * Math.min(0.5, E * 0.006);
      S.w.z += clamp(arm / 30, -1, 1) * 0.25;
      S.vel.multiplyScalar(sm ? 0.985 : 0.93);
      S.shake = 1;
      return !1;
    }
    S.vel.addScaledVector(nr, Math.max(vn, 0) * 1.1);
    S.shake = 0.6;
    ev('crunch', pt, 0.4);
    return !1;
  };
  const scrape = (c, x, gy, z, pen, v, dt, wet) => {
    /* ground or water */
    const P = Jet.parts[c.k].userData,
      vn = -v.y,
      h = Math.hypot(v.x, v.z),
      pt = V3(x, gy, z),
      up = dirW.set(0, 1, 0),
      fus = c.k.startsWith('fus'),
      eng = c.k[0] === 'e';
    if (!P.first || G.t - P.first > 0.6) {
      P.first = G.t;
      ev(wet ? 'splash' : 'crunch', pt, clamp(vn / 8 + h / 160, 0.15, 1.2));
    }
    const lim = fus ? (wet ? 6.5 : 7.5) : eng ? (wet ? 2.5 : 3.2) : 4.5;
    if ((vn > lim * (fus ? 1.7 : 1.3) && fus) || (fus && c.p.z < -30 && vn > 5 && S.pitch() < -0.16)) {
      local(c, up, vn + h * 0.1);
      wreck(pt, up.clone(), Math.hypot(vn, h * 0.4), wet ? 'sea' : 'gnd');
      return !0;
    }
    P.hp -= dt * (h * 0.004 + vn * 0.03) * (wet ? 1.6 : 1) * (fus ? 0.16 : eng ? 1.4 : 0.8);
    if (vn > lim) P.hp -= 0.6;
    if (!wet && h > 8) {
      S.scr = Math.max(S.scr, clamp(h / 60, 0.2, 1));
      ev('sparks', pt, v, h, c.k);
    } else if (wet && h > 6) ev('spray', pt, v, h);
    if (!wet && h > 14) ev('gouge', pt, v, fus ? 3.2 : 1.4);
    if (Math.random() < dt * 14) local(c, up, 2 + vn);
    const k = wet ? 0.9e6 : 3.2e6,
      n = clamp(k * pen - (wet ? 3.4e5 : 4.4e5) * v.y, 0, 5e6);
    const mu = wet ? 0.34 + 0.012 * h : 0.38;
    S.vel.y += (n / MASS) * dt;
    const fr = Math.min((h / Math.max(dt, 1e-4)) * 0.02, (mu * n) / MASS + (wet ? h * h * 0.0007 : 0));
    if (h > 0.3) {
      S.vel.x -= (v.x / h) * fr * dt;
      S.vel.z -= (v.z / h) * fr * dt;
    }
    a2.set((-v.x / Math.max(h, 0.1)) * n * mu, n, (-v.z / Math.max(h, 0.1)) * n * mu).applyQuaternion(
      qi.copy(S.q).invert(),
    );
    S.w.x += ((c.p.y * a2.z - c.p.z * a2.y) / I.x) * dt;
    S.w.y += ((c.p.z * a2.x - c.p.x * a2.z) / I.y) * dt * 0.6;
    S.w.z += ((c.p.x * a2.y - c.p.y * a2.x) / I.z) * dt;
    S.w.multiplyScalar(1 - dt * 0.5);
    if (fus) {
      S.belly = G.t;
      S.wet = wet;
    }
    if (P.hp <= 0) {
      if (fus) {
        if (h > 32) {
          wreck(pt, up.clone(), h * 0.5, wet ? 'sea' : 'gnd');
          return !0;
        }
        P.hp = 0.3;
      } else lose(c.k, pt, up, v, eng || (!wet && h > 45));
    }
    return !1;
  };
  const local = (c, nW, E) => {
    lp.copy(nW).applyQuaternion(qi.copy(S.q).invert());
    Jet.dent(c.p, lp, clamp(2.6 + E * 0.09, 2.6, 9), clamp(E * 0.022, 0.08, 1.9), clamp(0.25 + E * 0.02, 0.3, 0.95));
  };
  /* a part comes off and becomes its own rigid body */
  const EXT = {
    fusF: [3.2, 4, 12],
    fusM: [3.4, 3.8, 12],
    fusA: [3, 3.4, 11.5],
    wiL: [7, 1.2, 7],
    wiR: [7, 1.2, 7],
    woL: [8, 1, 6],
    woR: [8, 1, 6],
    e1: [1.4, 1.4, 3.4],
    e2: [1.4, 1.4, 3.4],
    e3: [1.4, 1.4, 3.4],
    e4: [1.4, 1.4, 3.4],
    fin: [0.6, 5.5, 7],
    stL: [5.5, 0.6, 4],
    stR: [5.5, 0.6, 4],
  };
  const lose = (k, pt, nr, v, fire = !0) => {
    const p = Jet.parts[k];
    if (!p.userData.on) return;
    for (const [a, b] of [
      ['wiL', 'woL'],
      ['wiR', 'woR'],
      ['wiL', 'e2'],
      ['wiR', 'e3'],
      ['woL', 'e1'],
      ['woR', 'e4'],
      ['fusA', 'fin'],
      ['fusA', 'stL'],
      ['fusA', 'stR'],
    ])
      if (k === a) lose(b, pt, nr, v, !1);
    p.userData.on = !1;
    const c = p.userData.c;
    const w = c.clone().applyQuaternion(S.q).add(S.pos),
      vel = S.w.clone().cross(c).applyQuaternion(S.q).add(S.vel);
    const e = Jet.eng.find((q) => q.p === p);
    if (e) {
      e.on = !1;
      e.fire = 0;
    }
    G.scene.attach(p); /* re-centre on the part's own middle */
    const h = new THREE.Group();
    h.position.copy(w);
    h.quaternion.copy(S.q);
    G.scene.add(h);
    h.attach(p);
    const x = EXT[k];
    const r = () => Math.random() - 0.5;
    vel.addScaledVector(nr, 2 + Math.random() * 7).add(V3(r() * 9, Math.random() * 7, r() * 9));
    S.bodies.push({
      h,
      k,
      x,
      v: vel,
      q: h.quaternion,
      p: h.position,
      w: V3(r() * 2.6, r() * 2, r() * 2.6),
      m: x[0] * x[1] * x[2],
      fire: fire ? (k[0] === 'e' || k[0] === 'w' ? 18 + Math.random() * 16 : k === 'fusM' ? 45 : 8) : 0,
      t: 0,
      rest: 0,
    });
    p.userData.tears?.forEach((t) => (t.visible = !0));
    ev('lost', k, w, fire);
  };
  S.lose = lose;
  const wreck = (pt, nr, E, why) => {
    if (!S.alive) return;
    S.alive = !1;
    S.wreck = !0;
    S.hitV = S.V;
    S.why = why;
    S.impact = {
      vel: S.vel.clone(),
      v: S.V,
      vs: S.vel.y,
      E,
      pt: pt.clone(),
      bank: S.bank() / DEG,
      pitch: S.pitch() / DEG,
      g: Math.round(clamp((S.V * S.V) / (2 * 9.81 * (why === 'sea' ? 9 : 6)), 6, 400)),
    };
    S.shake = 1.6;
    Wr.start();
    ev('wreck', pt, nr, E, why);
  };
  S.wreckNow = wreck;
  /* rigid debris: eight corners against ground, water and buildings */
  const cn = V3(),
    cv = V3(),
    im = V3();
  S.debris = (dt) => {
    for (const b of S.bodies) {
      b.t += dt;
      if (b.rest > 1.2) continue;
      const n = 2,
        h = dt / n;
      for (let s = 0; s < n; s++) {
        b.v.y -= 9.81 * h;
        const sp = b.v.length();
        b.v.multiplyScalar(1 - Math.min(0.5, h * (0.004 + sp * 0.0011)));
        b.p.addScaledVector(b.v, h);
        const wl = b.w.length();
        if (wl > 9) b.w.multiplyScalar(9 / wl);
        if (wl > 1e-4) b.q.premultiply(qi.setFromAxisAngle(im.copy(b.w).divideScalar(wl), wl * h)).normalize();
        const r2 = (b.x[0] ** 2 + b.x[1] ** 2 + b.x[2] ** 2) / 2.6;
        let tc = 0;
        for (let i = 0; i < 8; i++) {
          cn.set(i & 1 ? b.x[0] : -b.x[0], i & 2 ? b.x[1] : -b.x[1], i & 4 ? b.x[2] : -b.x[2]).applyQuaternion(b.q);
          const x = b.p.x + cn.x,
            y = b.p.y + cn.y,
            z = b.p.z + cn.z;
          cv.copy(b.w).cross(cn).add(b.v);
          let nx = 0,
            ny = 1,
            nz = 0,
            pen = 0;
          const c = City.cls(x, z);
          if (c === 0 || c < 0) {
            if (y < 0) {
              b.wet = !0;
              b.v.multiplyScalar(1 - h * 1.3);
              b.w.multiplyScalar(1 - h * 1.6);
              b.v.y += h * (b.k[0] === 'e' ? 2 : 9.9 * Math.min(1.1, -y * 0.5));
              if (b.t > 8) b.v.y -= h * (b.t - 8) * 0.5;
            }
            continue;
          }
          const bh = City.hit(x, y, z);
          if (bh) {
            const q = bh.b,
              du = q[2] / 2 - Math.abs(bh.u),
              dv = q[3] / 2 - Math.abs(bh.v),
              dy = q[4] - y;
            if (dy < Math.min(du, dv) + 1.5) pen = dy;
            else if (du < dv) {
              const g = Math.sign(bh.u);
              nx = bh.c * g;
              ny = 0;
              nz = bh.s * g;
              pen = du;
            } else {
              const g = Math.sign(bh.v);
              nx = -bh.s * g;
              ny = 0;
              nz = bh.c * g;
              pen = dv;
            }
          } else if (y < GY) pen = GY - y;
          else continue;
          const vn = cv.x * nx + cv.y * ny + cv.z * nz;
          b.p.x += nx * pen * 0.35;
          b.p.y += ny * pen * 0.35;
          b.p.z += nz * pen * 0.35;
          tc++;
          if (vn >= 0) continue;
          const j = (-(1 + (vn < -6 ? 0.22 : 0)) * vn) / (1 + (cn.lengthSq() / r2) * 0.6);
          const tx = cv.x - vn * nx,
            ty = cv.y - vn * ny,
            tz = cv.z - vn * nz,
            tl = Math.hypot(tx, ty, tz) || 1,
            fr = Math.min(j * 0.55, tl * 0.4);
          im.set(nx * j - (tx / tl) * fr, ny * j - (ty / tl) * fr, nz * j - (tz / tl) * fr);
          b.v.add(im);
          b.w.add(cn.clone().cross(im).divideScalar(r2));
          if (-vn > 5 && (!b.lh || b.t - b.lh > 0.25)) {
            b.lh = b.t;
            ev('clang', V3(x, y, z), -vn, b);
          } else if (tl > 7) ev('slide', V3(x, y, z), b.v, b, tl);
        }
        if (tc) {
          b.v.multiplyScalar(1 - h * 0.55);
          b.w.multiplyScalar(1 - h * 2.4);
        }
      }
      if (b.v.lengthSq() < 0.5 && b.w.lengthSq() < 0.06) b.rest += dt;
      else b.rest = 0;
    }
  };
  /* look ahead along the flight path for the terrain warning */
  S.ahead = () => {
    const v = S.vel;
    for (let s = 1; s < 15; s += 0.45) {
      const x = S.pos.x + v.x * s,
        y = S.pos.y + v.y * s - 9,
        z = S.pos.z + v.z * s,
        w = 8 + s * 3;
      for (const o of [0, -1, 1]) {
        if (
          City.top(x - (v.z / S.V) * o * w, z + (v.x / S.V) * o * w) > y &&
          City.top(x - (v.z / S.V) * o * w, z + (v.x / S.V) * o * w) > GY + 8
        )
          return s;
      }
    }
    return 99;
  };
}
