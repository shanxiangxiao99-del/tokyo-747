/* Flight physics for a 250 t four-engine jet, contact with ground, water and buildings, and what breaks.
   Whole, it flies by the simple model. Once something is missing every surface is worked out by itself (Hv, further down). */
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
  /* how far out each wing still reaches, left and right; strength left in each wing; is it still whole */
  cut: [33, 33],
  hw: [1, 1],
  hot: [0, 0],
  bad: 0,
};
{
  const MASS = 25e4,
    AR = 525,
    GR = 9.81,
    I = V3(4.5e7, 7e7, 2.6e7);
  const WH = [
    [0, -5.35, -25.2],
    [-1.9, -5.35, 3.1],
    [1.9, -5.35, 3.1],
    [-5.5, -5.35, -0.1],
    [5.5, -5.35, -0.1],
  ].map((a) => V3(...a));
  /* contact points: x,y,z,part */
  const CP = [
    [0, 0.2, -33, 'fusF'],
    [0, 3.6, -27.6, 'fusF'],
    [0, -3.3, -24, 'fusF'],
    [0, -3.3, -13, 'fusF'],
    [3.2, 0, -20, 'fusF'],
    [-3.2, 0, -20, 'fusF'],
    [0, 4.45, -15, 'fusF'],
    [0, -3.75, -3, 'fusM'],
    [0, -3.75, 6, 'fusM'],
    [0, -3.3, 12, 'fusM'],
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
        [k * 32.5, 3.2, 19.5, 'wo' + s],
        [k * 10.8, 3.35, 36, 'st' + s],
      ];
    }),
    [0, 13.8, 37, 'fin'],
    [0, 8, 30, 'fin'],
    [-21.2, -3.25, 3, 'e1'],
    [-11.9, -4.3, -4.2, 'e2'],
    [11.9, -4.3, -4.2, 'e3'],
    [21.2, -3.25, 3, 'e4'],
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
  const OK = {};
  S.set = (x, y, z, h, v, o = {}) => {
    S.sn++;
    S.pos.set(x, y, z);
    S.q.setFromEuler(new THREE.Euler((o.pitch || 0) * DEG, -h * DEG, 0, 'YXZ'));
    S.basis();
    S.vel.copy(F).multiplyScalar(v);
    S.vel.y = v * Math.sin((o.path || 0) * DEG);
    S.w.set(0, 0, 0);
    /* a fresh start: nothing of the flight before counts any more */
    S.V = v;
    OK.p = null;
    if (S.Q !== S.Q) S.Q = 0;
    if (S.T !== S.T) S.T = 0;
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
    S.tn = S.tb = S.tv = S.ta = S.va = S.vr = 0;
    S.rev = 0;
    S.shake = 0;
    S.fx = v < 1 ? 0 : 1.5;
    S.fxv = S.fa = S.fav = S.flu = 0;
    for (const e of Jet.eng) e.n1 = 0.25 + 0.75 * S.thr;
    S.air = v > 1;
    S.st = S.buf = 0;
    S.down = null;
    S.belly = 0;
    S.bad = S.lame = 0;
    S.cut[0] = S.cut[1] = 33;
    S.hw[0] = S.hw[1] = 1;
    S.hot[0] = S.hot[1] = 0;
    S.it = S.rb = S.yb = 0;
    S.fail = 0;
    S.ovT = 0;
    Jet.U.uClip.value.set(33, 33);
    bal();
  };
  /* ---------- an aircraft that is no longer whole: every surface lifts, drags and stalls by itself, where it is and in the air it meets.
     Nothing but its own shape and what is left of the controls holds it straight ---------- */
  const SRF = [
      ['wiL', -1, 163, -9.3, -1.1, 2.4, 0],
      ['wiR', 1, 163, 9.3, -1.1, 2.4, 0],
      ['woL', -1, 100, -23, 0.4, 10, 1],
      ['woR', 1, 100, 23, 0.4, 10, 1],
      ['stL', -1, 64, -5.4, 2, 33.6, 2],
      ['stR', 1, 64, 5.4, 2, 33.6, 2],
      ['fin', 0, 77, 0, 7.4, 32.4, 3],
    ].map((a) => ({ k: a[0], s: a[1], A: a[2], r: V3(a[3], a[4], a[5]), t: a[6], N: 0 })),
    MW = {
      wiL: 25e3,
      wiR: 25e3,
      woL: 8e3,
      woR: 8e3,
      e1: 5.4e3,
      e2: 5.4e3,
      e3: 5.4e3,
      e4: 5.4e3,
      stL: 2.3e3,
      stR: 2.3e3,
      fin: 2.5e3,
    },
    cg = V3(0, -0.4, 3),
    Iq = V3().copy(I),
    rr = V3(),
    pv = V3(),
    fp = V3(),
    bm = V3(),
    cf = V3();
  let mass = MASS;
  /* weight, balance and inertia of what is left */
  const bal = () => {
    let x = 0,
      z = 3 * MASS,
      iz = I.z;
    mass = MASS;
    for (const k in MW)
      if (Jet.parts[k] && !on(k)) {
        const c = Jet.parts[k].userData.c;
        mass -= MW[k];
        x -= MW[k] * c.x;
        z -= MW[k] * c.z;
        iz -= MW[k] * c.x * c.x;
      }
    cg.set(x / mass, -0.4, z / mass);
    Iq.set((I.x * mass) / MASS, (I.y * mass) / MASS, Math.max(iz, 6e6));
    S.m = mass;
  };
  const surf = (rho, be, fl, ail, ele, rud, F0, M0) => {
    let cw = 0,
      nw = 0;
    for (const q of SRF) {
      q.N = 0;
      if (!on(q.k)) continue;
      let A = q.A,
        x = q.r.x,
        z = q.r.z;
      if (q.t === 1) {
        const c = S.cut[q.s < 0 ? 0 : 1];
        if (c < 31) {
          A *= c < 24 ? 0.5 : 0.79;
          x = q.s * (c < 24 ? 19.4 : 21.9);
          z = c < 24 ? 6.8 : 8.9;
        }
      }
      rr.set(x - cg.x, q.r.y - cg.y, z - cg.z);
      pv.copy(S.w).cross(rr).add(vb);
      if (q.t === 3) {
        const l = Math.hypot(pv.x, pv.z) || 1,
          a = Math.atan2(pv.x, -pv.z) + rud * 0.2,
          t = ss(0.3, 0.5, Math.abs(a)),
          cy = mix(3.1 * a, 1.05 * Math.sin(2 * a), t),
          cd = 0.012 + mix(0.06 * cy * cy, 1.6 * Math.sin(a) ** 2, t),
          k = (0.5 * rho * l * l * A) / l;
        fp.set((-cy * -pv.z - cd * pv.x) * k, 0, (-cy * -pv.x - cd * pv.z) * k);
        q.N = fp.x;
      } else {
        const up = pv.y,
          l = Math.hypot(up, pv.z) || 1,
          w = q.t < 2;
        let a = Math.atan2(-up, -pv.z);
        if (w)
          a +=
            0.053 +
            fl * (q.t ? 0.05 : 0.2) -
            q.s * ail * (q.t ? 0.013 : 0.024) +
            (S.asy || 0) * q.s * -0.35 +
            q.s * S.rb -
            0.05 * S.spd;
        else a += S.it - 0.075 * (nw ? cw / nw : 0) - ele * 0.2;
        const am = w ? mix(0.25, 0.28, fl) : 0.3,
          t = ss(am, am + 0.13, Math.abs(a)),
          /* with the outer half ripped away the rest has lost skin, slats and flaps too */ hu =
            q.t === 0 && !on(q.s < 0 ? 'woL' : 'woR') ? 0.7 : 1,
          cl = mix((w ? 5.1 : 4.2) * a, 1.05 * Math.sin(2 * a), t) * hu,
          cd = 0.012 + mix(0.05 * cl * cl, 1.75 * Math.sin(a) ** 2, t) + 0.07 * fl * fl + (1 - hu) * 0.13,
          /* in a slip the wing that goes ahead carries more */ sw = w ? clamp(1 + 1.05 * q.s * be, 0.35, 1.6) : 1,
          k = (0.5 * rho * l * l * A * sw) / l;
        if (w) {
          cw += cl;
          nw++;
        }
        fp.set(0, (cl * -pv.z - cd * up) * k, (cl * up - cd * pv.z) * k);
        q.N = fp.y;
      }
      F0.add(fp);
      M0.add(cf.copy(rr).cross(fp));
    }
    /* the body: drag, and a push away from straight that the tail has to hold against */
    for (const z of [-21, 0, 20]) {
      rr.set(-cg.x, -cg.y, z - cg.z);
      pv.copy(S.w).cross(rr).add(vb);
      const c = Math.hypot(pv.x, pv.y) * -0.5 * rho * 130;
      fp.set(pv.x * c * 0.85, pv.y * c, 0);
      F0.add(fp);
      M0.add(cf.copy(rr).cross(fp));
    }
    const V = vb.length(),
      cd0 = 4.2 + 11.5 * S.gear + 6 * (S.dra || 0) * 100;
    F0.addScaledVector(vb, -0.5 * rho * V * cd0);
    M0.x += rho * 2100 * -vb.z * -vb.y;
    M0.y += rho * 2300 * -vb.z * vb.x;
    /* torn ends stand in the wind */
    for (const [k, x, z, A] of [
      ['wiL', -3.4, -2, 13],
      ['wiR', 3.4, -2, 13],
      ['woL', -16.4, 6, 7],
      ['woR', 16.4, 6, 7],
    ])
      if (!on(k) && !(k[1] === 'o' && !on('wi' + k[2]))) {
        const f = 0.5 * rho * V * Math.abs(vb.z) * A * (x < 0 ? 1 + S.yb : 1 - S.yb);
        F0.z += f;
        M0.y -= x * f;
      }
  };
  /* what each joint can take, in g of the whole aircraft: the big modes forgive more */
  const loads = (dt, V) => {
    const ul = S.gta ? 7 : S.real ? 4.6 : 6.6,
      g = Object.fromEntries(SRF.map((q) => [q.k, q]));
    S.shd = 0;
    for (const i of [0, 1]) {
      const s = i ? 'R' : 'L',
        a = g['wi' + s],
        b = g['wo' + s];
      if (!on(a.k)) continue;
      /* a burning wing loses its strength in seconds */ if (S.hot[i] > 0) {
        S.hot[i] += dt;
        S.hw[i] = Math.max(0.04, S.hw[i] - dt * (S.gta ? 0.088 : 0.105));
      }
      const mr = (Math.abs(a.N * 6.3 + (on(b.k) ? b.N * 20 : 0)) / (14.1e6 * ul)) * (S.hot[i] > 0 ? 2.6 : 1),
        mo = on(b.k) ? Math.abs(b.N * 6.6) / (3.08e6 * ul) : 0;
      S.shd = Math.max(S.shd, mr / S.hw[i], mo);
      if (mo > 1) {
        tear(b.k, i ? 17 : -17, 6);
        return;
      }
      if (mr > S.hw[i]) {
        tear(a.k, i ? 4 : -4, 0);
        S.fail = Math.max(S.fail, 0.01);
        return;
      }
    }
    for (const [k, c, x, z] of [
      ['stL', 1.35e6, -3, 31],
      ['stR', 1.35e6, 3, 31],
      ['fin', 1.35e6, 0, 30],
    ]) {
      const n = Math.abs(g[k].N) / (c * (S.gta ? 1.5 : S.real ? 1 : 1.45));
      S.shd = Math.max(S.shd, n);
      if (on(k) && n > 1) {
        tear(k, x, z);
        return;
      }
    }
    /* with a whole wing or the tail gone there is nothing left to fly: a few turns and it goes to pieces */
    const out = (on('woL') ? 0 : 1) + (on('woR') ? 0 : 1),
      eo = Jet.eng.filter((e) => !e.p.userData.on).length,
      lost = !on('wiL') || !on('wiR') ? 1.5 : (!on('stL') && !on('stR')) || !on('fin') ? 0.8 : out + eo * 0.45 > 2.2 ? 0.75 : out + eo * 0.45 > 1.8 ? 0.4 : 0;
    if (lost) {
      /* long before it breaks up the wind is already undressing it */
      S.str = (S.str || 0) - dt * lost * clamp(V / 110, 0.2, 1.6) * (1 + S.fail * 3);
      if (S.str < 0) {
        S.str = 0.1 + Math.random() * 0.4;
        const p = V3((Math.random() - 0.5) * 6, 1 + Math.random() * 3, -18 + Math.random() * 44).applyQuaternion(S.q).add(S.pos);
        Sh.skin(p, S.vel.clone().multiplyScalar(0.94), 3 + ((Math.random() * 5) | 0), 5, 0.8, { r: 1.5 });
        Sh.bits(Math.random() < 0.5 ? 'insul' : 'cable', p, S.vel.clone().multiplyScalar(0.92), 3, 5, { r: 1.5 });
        Snd.at('tear', p, G.cam.position, 0.3 + S.fail * 0.4, 0.8 + Math.random() * 0.6);
        ev('crunch', p, 0.15 + S.fail * 0.3);
      }
      const rate = S.w.length(),
        q = clamp((V - 60) / 120, 0.2, 1.6);
      S.fail += dt * lost * (0.16 + rate * 0.36 + (Math.abs(S.be) + Math.abs(S.al)) * 0.8) * q;
      if (S.fail > 1 && S.pos.y > GY + 12) {
        const p = V3(0, 0, S.w.x > 0 ? 12 : -8).applyQuaternion(S.q).add(S.pos);
        wreck(p, S.vel.clone().normalize().negate(), V * 0.5, 'air');
      }
    }
  };
  const tear = (k, x, z) => {
    const p = V3(x, 0, z).applyQuaternion(S.q).add(S.pos);
    lose(k, p, S.U.clone().multiplyScalar(S.g < 0 ? -1 : 1), S.vel, !0, 1);
  };
  S.bal = bal;
  /* A turn asked for with A and D, flown the way a pilot flies it: the wing goes down first, the nose comes round after it, and let go it rolls out again.
     S.tb is the bank it is on its way to; it starts and stops softly, so the weight of the machine is felt. Gives the roll rate, or null when nobody asks for a turn */
  const turn = (dt, V, bank, lim, rate, om) => {
    if (Math.abs(S.ail) > 0.04 || S.gnd || Math.abs(bank) > 1.35) {
      S.tn = 0;
      return null;
    }
    if (!S.tn) {
      if (Math.abs(S.rud) < 0.02) return null;
      S.tn = 1;
      S.tb = bank;
      S.tv = clamp(-S.w.z, -0.6, 0.6);
    }
    const want = S.rud * Math.min(lim, Math.atan((rate * V) / GR));
    S.ta = om * om * (want - S.tb) - 1.86 * om * S.tv;
    S.tw = want - S.tb;
    S.tv += S.ta * dt;
    S.tb += S.tv * dt;
    if (Math.abs(S.rud) < 0.02 && Math.abs(S.tb) < 0.006 && Math.abs(S.tv) < 0.006 && Math.abs(bank) < 0.02) S.tn = 0;
    return S.tv + (S.tb - bank) * 1.9;
  };
  S.step = (dt) => {
    /* one number gone wrong anywhere would spread through everything: go back to the last good moment */
    const sum = S.pos.x + S.pos.y + S.pos.z + S.vel.x + S.vel.y + S.vel.z + S.w.x + S.w.y + S.w.z + S.q.x + S.q.w;
    if (S.fx !== S.fx || S.fxv !== S.fxv) {
      S.fx = 1.5;
      S.fxv = 0;
      S.nan = (S.nan || 0) + 1;
    }
    for (const k of ['ail', 'ele', 'rud', 'buf', 'flu', 'thr', 'g', 'fa', 'fav', 'shake']) if (S[k] !== S[k]) S[k] = 0;
    if (sum !== sum) {
      S.nan = (S.nan || 0) + 1;
      if (OK.p) {
        S.pos.copy(OK.p);
        S.vel.copy(OK.v);
        S.q.copy(OK.q);
      }
      S.w.set(0, 0, 0);
      S.basis();
    } else {
      (OK.p ??= V3()).copy(S.pos);
      (OK.v ??= V3()).copy(S.vel);
      (OK.q ??= new THREE.Quaternion()).copy(S.q);
    }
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
    const agl = S.pos.y - 6 - City.ground(S.pos.x, S.pos.z),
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
      (S.gta
        ? (0.026 - 0.018 * ss(0, 0.6, S.bo || 0)) * ss(225, 285, V) + 0.13 * ss(315, 370, V)
        : 0.035 * ss(238, 300, V) + 0.16 * ss(290, 370, V));
    f.set(0, 0, 0);
    let mx = 0,
      my = 0,
      mz = 0;
    const bad = S.bad && !S.gnd;
    if (bad) {
      bm.set(0, 0, 0);
      /* no hand is steady in a machine like this, but the pilot fights it */
      const lvl = S.assist && Math.min(S.cut[0], S.cut[1]) > 24 && on('woL') && on('woR'),
        a = clamp(S.ail + (lvl && Math.abs(S.ail) < 0.05 ? clamp(-S.bank() * 0.8, -0.5, 0.5) : 0) + S.w.z * 0.5, -1, 1);
      surf(rho, be, fl, a, S.ele, clamp(S.rud - be * 0.6, -1, 1), f, bm);
      S.g = f.y / (mass * GR);
      /* loose metal in the wind: it shakes and pulls about */
      const sh = clamp(Q / 12e3, 0, 2) * 2.4e6;
      bm.x += sh * Math.sin(G.t * 17.3) * Math.sin(G.t * 2.1);
      bm.y += sh * 0.8 * Math.sin(G.t * 13.1 + 1);
      bm.z += sh * 1.1 * Math.sin(G.t * 19.7 + 2) * Math.sin(G.t * 3.3);
    } else if (V > 1) {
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
        tg = ok ? 0.25 + 0.75 * Math.max(S.thr, S.rev > 0.5 && V > 24 ? 0.62 * S.rev : 0) : e.p.userData.on ? 0.12 * Math.min(1, V / 120) : 0;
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
      if (bad) {
        bm.y += T * (e.x - cg.x);
        bm.x -= T * (e.y - cg.y);
      }
    }
    const imb = my;
    S.T = Tm;
    f.applyQuaternion(S.q);
    f.y -= mass * GR;
    /* attitude */
    const bank = S.bank(),
      pit = S.pitch(),
      om = V > 45 && !S.gnd ? (GR * Math.tan(clamp(bank, -1.1, 1.1))) / V : 0;
    t.set(0, -om, 0).applyQuaternion(qi);
    let p, q, r;
    const tn = bad || !S.assist || (S.real && !S.gnd) ? null : turn(dt, V, bank, S.gta ? 0.7 : 0.5, S.gta ? 0.048 : 0.037, S.gta ? 1.3 : 1.05);
    const ctl = on('fin') ? 1 : 0.25,
      cE = (on('stL') ? 0.5 : 0) + (on('stR') ? 0.5 : 0);
    if (S.assist && S.gta && !S.gnd) {
      /* arcade handling: the aircraft goes where it is pointed and stays there */ p = S.ail * 0.86;
      if (tn !== null) p = tn;
      else if (Math.abs(S.ail) < 0.04) p = Math.abs(bank) < 0.42 ? clamp(-bank * 0.5, -0.14, 0.14) : 0;
      const g = Math.asin(clamp(S.vel.y / Math.max(V, 1), -1, 1));
      if (Math.abs(S.ele) > 0.04) {
        /* full stick pulls a little over five g; only with the boost burning can it be pulled hard enough to break */
        /* with half a tail it still answers, but gently: whoever hauls at it would tear the other half off */
        const gm = (5.4 + 4.2 * ss(0.3, 0.9, S.bo || 0)) * (cE < 0.9 ? 0.42 : 1);
        q = clamp(S.ele * 0.36, (-GR * gm * 0.62) / Math.max(V, 60), (GR * gm) / Math.max(V, 60));
        S.gHold = g;
      } else {
        S.gHold = clamp(S.gHold, -1.35, 1.35);
        q = Math.abs(bank) < 1.35 ? clamp((S.gHold - g) * (cE < 0.9 ? 1.7 : 0.9), -0.1, 0.1) : 0;
      }
      if (al > am - 0.055) q -= (al - am + 0.055) * 2.6;
      if (al < -0.12) q -= (al + 0.12) * 4;
      p -= t.z;
      q += t.x;
      /* rolling into it, the nose first hangs back a little */
      r = t.y - S.rud * (tn !== null ? 0.03 : 0.07) + (tn !== null ? p * 0.012 : 0) - be * 1.1;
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
      if (tn !== null) p = tn;
      else if (Math.abs(S.ail) < 0.04) p = clamp(-bank * 0.75, -0.25, 0.25);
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
      r = t.y - S.rud * (S.gnd ? 0.09 : tn !== null ? 0.008 : 0.05) + (tn !== null ? p * 0.05 : 0) - be * 1.3;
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
      /* a thunderstorm takes hold of the aircraft: long heaves, and every few seconds a blow that throws it up, down or on one wing */
      const stm = clamp(((Rn.on || 0) - 0.75) / 0.65, 0, 1) * (S.gta ? 0.45 : 1),
        tb = (0.3 + 0.8 * Math.exp(-Math.max(0, agl) / 240)) * clamp(V / 130, 0.3, 1.4) * (1 + 1.7 * stm);
      if (stm > 0.05 && agl > 60) {
        S.gN = (S.gN ?? 5) - dt;
        if (S.gN < 0) {
          S.gN = 3.5 + Math.random() * 9;
          S.gT = 0;
          S.gK = [(Math.random() - 0.58) * 40, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 0.55, 0.45 + Math.random() * 0.8];
        }
        if (S.gK && S.gT < S.gK[3]) {
          const e = Math.sin((Math.PI * S.gT) / S.gK[3]) * stm * ss(60, 320, agl);
          S.gT += dt;
          S.vel.y += S.gK[0] * e * dt;
          p += S.gK[1] * e;
          q += S.gK[2] * e;
          Bl.shake = Math.max(Bl.shake || 0, 0.22 * e);
        }
      }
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
    /* what the hands do: wheel over, back to the middle once it rolls, a touch the other way to stop it */
    const va = tn !== null ? /* seen from behind: down goes one, up the other, the moment the key is pressed, and a little stays while it turns */ clamp((S.tw || 0) * 0.8 + S.rud * 0.1, -0.5, 0.5) : S.ail,
      vr = tn !== null ? clamp(S.rud * 0.8 + S.ta * 0.12, -1, 1) : S.rud;
    S.va = tn !== null || Math.abs((S.va || 0) - va) > 0.02 ? (S.va || 0) + clamp(va - (S.va || 0), -dt * 1.9, dt * 1.9) : va;
    S.vr = (S.vr || 0) + clamp(vr - (S.vr || 0), -dt * 2.6, dt * 2.6);
    const w = S.w,
      e = (S.gnd ? eff : Math.max(eff, 0.08)) * soft;
    if (bad) {
      cf.set(w.x * Iq.x, w.y * Iq.y, w.z * Iq.z);
      rr.copy(w).cross(cf);
      w.x += ((bm.x - rr.x) / Iq.x) * dt;
      w.y += ((bm.y - rr.y) / Iq.y) * dt;
      w.z += ((bm.z - rr.z) / Iq.z) * dt;
      const l = w.length();
      if (l > 4.2) w.multiplyScalar(4.2 / l);
      loads(dt, V);
      if (!S.alive) return;
    } else {
      const qk = S.gta ? 2.3 : S.real && !S.gnd ? 0.72 : 1;
      w.z += (-p - w.z) * (1 - Math.exp(-dt * 2.1 * qk * e * ctl));
      w.x += (q - w.x) * (1 - Math.exp(-dt * 1.9 * qk * e * Math.max(cE, 0.1)));
      w.y += (r - w.y) * (1 - Math.exp(-dt * (S.real && !S.gnd ? 0.75 : 1.7) * e * ctl));
      w.y += (imb / I.y) * dt * (S.real ? 0.8 : S.assist && eff > 0.3 ? 0.25 : 1);
      w.z += (mz / I.z) * dt * 0.9;
      if (cE < 0.9) {
        w.x -= (1 - cE) * (S.lame ? 0.035 : 0.25) * eff * dt;
        if (S.lame) {
          /* half of the tail and a dead rudder: she hunts up and down and wags */
          w.x += (Math.sin(T * 1.7) + Math.sin(T * 2.9 + 1)) * 0.02 * dt * eff;
          w.z += (Math.sin(T * 1.1) * 0.09 + Math.sin(T * 0.47) * 0.06) * dt * eff;
          w.y += Math.sin(T * 1.3 + 2) * 0.03 * dt * eff;
        }
      }
    }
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
        const pen = (c === 6 ? Vs.h(x, z) : GY) - (S.pos.y + a1.y);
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
    S.vel.addScaledVector(f, dt / mass);
    if (S.gnd) {
      const l = Math.hypot(F.x, F.z) || 1,
        fx = F.x / l,
        fz = F.z / l,
        gp = Math.min(1, load / (mass * GR));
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
    /* doors, legs, doors again: about nine seconds each way */
    S.gear += clamp(S.gearSet - S.gear, -dt * 0.115, dt * 0.115);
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
      if (!P.on || (c.k[1] === 'o' && Math.abs(c.p.x) > S.cut[c.p.x < 0 ? 0 : 1])) continue;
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
        if (!S.alive) return;
        continue;
      }
      const x = S.pos.x + a2.x,
        y = S.pos.y + a2.y,
        z = S.pos.z + a2.z,
        cl = City.cls(x, z),
        gy = City.ground(x, z),
        pen = gy - y;
      if (pen <= 0) continue;
      if (cl === 6) {
        /* flown into the mountainside */
        const nr = Vs.nrm(x, z),
          vn = -a3.dot(nr);
        if (vn > 13 || pen > 6) {
          local(c, nr, vn);
          if (c.k.startsWith('fus') || vn > 60) {
            wreck(V3(x, gy, z), nr, Math.max(vn, S.V * 0.55), 'gnd');
            return;
          }
          lose(c.k, V3(x, gy, z), nr, a3.clone());
          S.shake = 1.2;
          continue;
        }
      }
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
      const fus = c.k.startsWith('fus');
      if (fus || c.k.startsWith('wi')) {
        const gl = Math.max(vn, 0) / Math.max(sp, 1);
        if (sm || gl < (fus ? 0.4 : 0.27)) {
          if (!P.ht || G.t - P.ht > 0.1) {
            P.ht = G.t;
            wear(c, 0.35 + Math.random() * 0.4 + E * 0.004, 1, sp);
            P.hp -= (sm ? 0.1 + sp * 0.0009 : 0.09 + Math.max(vn, 0) * 0.0062) * (S.gta ? 0.75 : 1) * (fus ? 1 : 1.25);
            Bd.poke(pt, S.vel, sp, sm ? 3.4 : 2.2, sm ? 1 : 0);
            graze(pt, nr, v, sp, sm);
            if (Math.random() < 0.3 && !fus && P.hp < 0.6) burn(c.p.x < 0 ? 0 : 1);
          }
          if (P.hp > 0) {
            if (!sm) {
              S.vel.addScaledVector(nr, Math.max(vn, 0) * 1.12 + 1);
              S.pos.addScaledVector(nr, 0.5);
            }
            S.vel.multiplyScalar(sm ? 0.988 : 0.984);
            S.w.y += clamp(-c.p.z / 40, -0.6, 0.6) * (nx * S.R.x + nz * S.R.z) * -0.12;
            S.w.z += rn2() * 0.1;
            S.shake = 1;
            return !1;
          }
        }
        if (fus) {
          wreck(pt, nr.clone(), E, 'bld');
          return !0;
        }
        /* the wall takes the wing, the rest goes on without it */
        lose(c.k, pt, nr, v);
        Bd.poke(pt, S.vel, sp, 4, 1);
        S.w.y += (c.p.x > 0 ? -1 : 1) * Math.min(0.9, 0.2 + E * 0.004);
        S.vel.multiplyScalar(0.88);
        S.shake = 1.4;
        return !1;
      }
      if (c.k[1] === 'o' && Math.abs(c.p.x) > 28 && (sm || E < 70)) {
        /* only the tip caught it */ clip(c.p.x < 0 ? 0 : 1, sm || E < 40 ? 27.4 : 22.2, pt, nr);
        S.w.y += clamp(c.p.x / 30, -1, 1) * -0.16;
        S.shake = 1;
        return !1;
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
  const rn2 = () => Math.random() - 0.5;
  /* skin torn at a feeler, drawn out by the wind of whatever it touched */
  const wear = (c, r, h, sp, b = 0.95) => {
    const k = Dm.key(c.k, c.p.x),
      l = clamp(sp / 110, 0.1, 1.5) * (0.7 + Math.random() * 1.6),
      hu = k === 'hull' || k === 'fin';
    if (k) Dm.hit(k, c.p, r, { h, d: 0.1 + 0.2 * Math.random(), b, ex: hu ? l : 0, ey: hu ? 0 : l * 0.5, k: 8 });
  };
  S.wear = wear;
  const graze = (p, n, v, sp, sm) => {
    const u = v.clone().multiplyScalar(0.55).addScaledVector(n, 6);
    Sh.skin(p, u, 14, 9, 0.7, { r: 3 });
    Sh.bits('rib', p, u, 3, 9, { r: 2 });
    Sh.bits('glass', p, u.clone().multiplyScalar(0.5), sm ? 8 : 26, 10, { r: 4, s: 0.3 });
    Gt.burst('skin', p, u, 260, 11, { r: 3 });
    Gt.burst('stone', p, u.clone().multiplyScalar(0.4), 420, 12, { r: 4, n });
    for (let i = 0; i < 26; i++)
      Fx.emit({
        p: V3(p.x + rn2(), p.y + rn2(), p.z + rn2()),
        v: V3(v.x * 0.7 + rn2() * 30, v.y * 0.6 + rn2() * 26, v.z * 0.7 + rn2() * 30).addScaledVector(n, 9),
        s: 0.06,
        type: 2,
        life: 0.5 + Math.random() * 0.8,
        a: 1.5,
        c: [1, 0.72, 0.36],
        drag: 0.6,
        streak: 0.035,
        bounce: 1,
      });
    ev('crunch', p, clamp(sp / 160, 0.5, 1.1));
    Snd.at('tear', p, G.cam.position, 0.9, 0.8 + Math.random() * 0.4);
  };
  S.graze = graze;
  /* fuel runs out of a torn wing and burns */
  const burn = (i) => {
    if (S.hot[i] || !on(i ? 'wiR' : 'wiL')) return;
    S.hot[i] = 0.01;
  };
  S.ignite = burn;
  /* the wing breaks off outside x: the rest stays on */
  const clip = (i, x, pt, nr) => {
    const k = i ? 'woR' : 'woL';
    if (!on(k) || S.cut[i] <= x + 0.1) return;
    if (x < 17) return lose(k, pt, nr, S.vel);
    first();
    S.cut[i] = x;
    S.bad = 1;
    Jet.U.uClip.value.setComponent(i, x);
    S.clipFit();
    bal();
    Wr.shed(k, pt, { from: x, k: 12, n: nr, keep: 0.94 });
    const w = V3((i ? 1 : -1) * (x + 2), 1, 13).applyQuaternion(S.q).add(S.pos);
    ev('lost', i ? 'tipR' : 'tipL', w, !1);
  };
  S.clip = clip;
  /* flaps, slats and lamps past the break go with it */
  S.clipFit = () => {
    for (const k of ['ail', 'flap', 'spoil', 'slat'])
      for (const g of Jet.anim[k] || []) {
        const u = g.userData;
        if (u.x === undefined) continue;
        const l = S.cut[u.k < 0 ? 0 : 1];
        if (l < 31 && u.x > l - 3) {
          g.visible = !1;
          if (u.bay) u.bay.visible = !1;
        }
      }
  };
  /* the setting of the tail that held it level a moment ago, so that nothing jumps when the finer model takes over */
  const first = () => {
    if (S.bad || S.V < 20) return;
    qi.copy(S.q).invert();
    vb.copy(S.vel).applyQuaternion(qi);
    const rho = 1.225 * Math.exp(-S.pos.y / 9000),
      m = [0, 0.02].map((i) => {
        S.it = i;
        f.set(0, 0, 0);
        bm.set(0, 0, 0);
        surf(rho, S.be, S.flap, 0, 0, 0, f, bm);
        return bm.x;
      });
    S.it = clamp((-m[0] / (m[1] - m[0] || 1)) * 0.02, -0.14, 0.14);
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
    const lim = fus ? (wet ? 8 : 9.5) : eng ? (wet ? 3 : 4.2) : 5.5;
    if ((vn > lim * (S.gta ? 2.1 : 1.7) && fus) || (fus && c.p.z < -30 && vn > 11 && S.pitch() < -0.16)) {
      local(c, up, vn + h * 0.1);
      wreck(pt, up.clone(), Math.hypot(vn, h * 0.4), wet ? 'sea' : 'gnd');
      return !0;
    }
    P.hp -= dt * (h * 0.004 + vn * 0.03) * (wet ? 1.6 : 1) * (fus ? 0.09 : eng ? 1.2 : 0.55);
    if (vn > lim) P.hp -= 0.6;
    if (!wet && h > 8) {
      S.scr = Math.max(S.scr, clamp(h / 60, 0.2, 1));
      ev('sparks', pt, v, h, c.k);
    } else if (wet && h > 6) ev('spray', pt, v, h);
    if (!wet && h > 14) ev('gouge', pt, v, fus ? 3.2 : 1.4);
    if (Math.random() < dt * 14) local(c, up, 2 + vn);
    if (h > 4 && Math.random() < dt * (wet ? 5 : 26)) wear(c, 0.2 + Math.random() * 0.35 + clamp(vn * 0.02, 0, 0.4), Math.random() < 0.35 + vn * 0.08 ? 1 : 0, h * 1.4);
    const k = wet ? 0.9e6 : 3.2e6,
      n = clamp(k * pen - (wet ? 3.4e5 : 4.4e5) * v.y, 0, 5e6);
    const mu = wet ? 0.34 + 0.012 * h : 0.38;
    S.vel.y += (n / mass) * dt;
    const fr = Math.min((h / Math.max(dt, 1e-4)) * 0.02, (mu * n) / mass + (wet ? h * h * 0.0007 : 0));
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
  const lose = (k, pt, nr, v, fire = !0, own = 0) => {
    const p = Jet.parts[k];
    /* the fighter and Zero use the place of the 747 in the code: it flew along with them unseen, as big as it is, and ran into towers, bridges and airliners (24.47) */
    if (!p || !p.userData.on || Fj.on) return;
    first();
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
    p.visible = !1;
    const w = p.userData.c.clone().applyQuaternion(S.q).add(S.pos);
    const e = Jet.eng.find((q) => q.p === p);
    if (e) {
      e.on = !1;
      if (S.alive && (own || e.n1 > 0.5)) Dm.pepper(V3(e.x, e.y, e.z), 17, 12, { r: 0.22 });
      e.fire = 0;
    } else if (S.gta && k[0] === 's' && Ic.tail && !S.bad && on(k === 'stL' ? 'stR' : 'stL') && on('fin')) S.lame = 1; /* shot, not torn: she limps, but whoever holds her can still hold her */
    else S.bad = 1;
    bal();
    if (S.alive) {
      /* it goes as the plates, flaps and ribs it is made of, torn from the break outwards */
      const n = Wr.shed(k, pt, { k: own ? 9 : 13, n: nr, keep: 0.95, fire: fire && k[0] !== 's' ? 0.2 : 0 });
      if (k[0] === 'w') {
        const i = k[2] === 'L' ? 0 : 1;
        if (k[1] === 'o') burn(i);
        S.hw[i] = Math.min(S.hw[i], 0.85);
        /* the blow goes through the whole aircraft, and what is left is never even */
        S.w.z += (i ? 1 : -1) * -0.2;
        S.w.y += (i ? 1 : -1) * -0.05;
        S.w.x += rn2() * 0.1;
        S.rb += rn2() * 0.035;
        S.yb = clamp(S.yb + rn2() * 0.9, -0.7, 0.7);
        S.it += 0.014;
      } else if (k === 'fin') {
        S.w.y += (Math.random() < 0.5 ? -1 : 1) * (0.07 + Math.random() * 0.08);
        S.w.z += rn2() * 0.2;
      } else if (k[0] === 's') {
        S.w.x -= 0.05 + Math.random() * 0.06;
        S.w.z += rn2() * 0.16;
      }
      void n;
      stump();
    }
    ev('lost', k, w, fire);
  };
  /* the open end that stays behind */
  const stump = () => {
    for (const q in Jet.stumps || {}) {
      const g = Jet.stumps[q],
        i = q[1] === 'L' ? 0 : 1,
        wi = on(i ? 'wiR' : 'wiL'),
        wo = on(i ? 'woR' : 'woL');
      g.visible = q[0] === 'o' ? wi && !wo : !wi;
    }
  };
  S.stump = stump;
  /* what is missing, to be kept with a moment that can be played again */
  S.loss = () => ({
    off: Object.keys(Jet.parts).filter((k) => !on(k)),
    cut: S.cut.slice(),
    hw: S.hw.slice(),
    hot: S.hot.slice(),
    it: S.it,
    rb: S.rb,
    yb: S.yb,
    bad: S.bad,
    fail: S.fail,
    fu: typeof Fu === 'undefined' ? null : Fu.keep(),
    dm: Dm.n,
  });
  S.unloss = (o) => {
    if (!o) return;
    S.cut = o.cut.slice();
    S.hw = o.hw.slice();
    S.hot = o.hot.slice();
    S.it = o.it;
    S.rb = o.rb;
    S.yb = o.yb;
    S.bad = o.bad;
    S.fail = o.fail;
    for (const k of o.off) {
      Jet.parts[k].userData.on = !1;
      Jet.parts[k].visible = !1;
    }
    for (const b of Wr.B) {
      const k = Wr.PART[b.k];
      if (b.fg && k && (!on(k) || (k[1] === 'o' && Math.abs(b.c.x) > S.cut[b.c.x < 0 ? 0 : 1]))) b.fg.on = 2;
    }
    Jet.U.uClip.value.set(S.cut[0], S.cut[1]);
    S.clipFit();
    bal();
    stump();
    if (o.fu) Fu.set(o.fu);
    if (o.dm !== undefined) Dm.to(o.dm);
  };
  S.lose = lose;
  const wreck = (pt, nr, E, why) => {
    /* Zero is no aircraft: nothing he flies into ends the game */
    if (!S.alive || Fj.on) return;
    S.alive = !1;
    S.wreck = !0;
    S.hitT = G.t;
    S.hitV = S.V;
    S.why = why;
    S.impact = {
      vel: S.vel.clone(),
      v: S.V,
      vs: S.vel.y,
      E,
      pt: pt.clone(),
      cy: S.pos.y,
      bank: S.bank() / DEG,
      pitch: S.pitch() / DEG,
      g: Math.round(clamp((S.V * S.V) / (2 * 9.81 * (why === 'sea' ? 9 : 6)), 6, 400)),
    };
    S.shake = 1.6;
    if (why === 'air') Wr.air = !0;
    Wr.start();
    if (why === 'air') {
      /* it parts where it was struck, or where a wing was torn out */
      const q = pt.clone().sub(S.pos).applyQuaternion(S.q.clone().invert());
      Wr.cutAt(clamp(q.z + 33 + rn2() * 6, 9, 60));
      Wr.open0();
    }
    ev('wreck', pt, nr, E, why);
  };
  S.wreckNow = wreck;
  /* the hull is cut through at s metres from the nose: it breaks there */
  S.snap2 = (s) => {
    if (!S.alive || S.gnd) return;
    const p = V3(0, 0, s - 33).applyQuaternion(S.q).add(S.pos);
    wreck(p, S.vel.clone().normalize().negate(), S.V * 0.5, 'air');
    Wr.cutAt?.(s);
  };
  /* rigid debris: eight corners against ground, water and buildings */
  const cn = V3(),
    cS = V3(),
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
          } else {
            pen = (c === 6 ? Vs.h(x, z) : GY) - y;
            if (pen <= 0) continue;
            if (c === 6) ({ x: nx, y: ny, z: nz } = Vs.nrm(x, z, cS));
          }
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
        const top = City.top(x - (v.z / S.V) * o * w, z + (v.x / S.V) * o * w);
        if (top > y && top > GY + 8) return s;
      }
    }
    return 99;
  };
}
