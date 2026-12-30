/* The two fighters: how they fly, what they want, and when they come. They follow the laws of flight - every turn is banked, pulls no more than nine g -
   so they never stick to the 747 as if glued on.
   warn:   after very many dangerous manoeuvres they come, look, show what they carry, frighten, ask again and again, and only then...
   rescue: something is broken, or no runway in sight: they lead the way to the nearest one.
   Flying calmly for a while ends every quarrel. */
const Ic = { on: G.load('tk-ftr', '1') === '1', L: [], ph: '', kind: '', heat: 0, calm: 0, asks: 0, cool: 0, t: 0, fl: 0, mood: 'calm' };
{
  const rn = () => Math.random() - 0.5,
    rnd = (a, b) => a + Math.random() * (b - a),
    a = V3(),
    b = V3(),
    c = V3(),
    d = V3(),
    f = V3(),
    u = V3(),
    r = V3(),
    ac = V3(),
    M = new THREE.Matrix4(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion();
  /* Zero flies without a radio: nobody shouts at him about missiles and flares */
  const say = (L, o = {}) => !Fj.hero && (Array.isArray(L) ? L : [L]).length && Atc.talk(Array.isArray(L) ? L : [L], { pri: 5, wait: 14, ...o });
  const any = (...L) => L[(Math.random() * L.length) | 0];

  /* ================= one fighter ================= */
  const born = (n, x, y, z, v) => {
    const s = (Ic.pool ??= [])[n] || (Ic.pool[n] = { ac: Rp.make(), n });
    if (!s.ac.g.parent) G.scene.add(s.ac.g);
    Object.assign(s, {
      p: V3(x, y, z), v: v.clone(), q: new THREE.Quaternion(), acc: V3(), roll: 0, xr: 0, want: V3(), wv: V3(), thr: 0.7, ab: 0, g: 1, dead: 0, st: { open: 0.35 }, rl: 0, busy: '', bt: 0, idea: '', it: 0, side: undefined, kp: undefined, kd: undefined, mt: undefined, gt2: undefined, sbT: 0, bT: 0, lk: 0,
      gun: {}, ms: 0, near: 1e9, wt: null, fl: 3, own: 'f' + n, tip: [null, null], bayT: 0, look: 1, lastR: 0, V: v.length(), seed: Math.random() * 9, cone: 0, boomed: 0,
    });
    s.ac.ms = {};
    Rp.whole(s.ac);
    s.ac.dirty = true;
    f.copy(v).normalize();
    q0.setFromUnitVectors(a.set(0, 0, -1), f);
    s.q.copy(q0);
    s.ac.g.visible = true;
    Ic.L[n] = s;
    return s;
  };
  Ic.born = born;
  /* fly towards a place that itself moves: s.want in the world, s.wv its speed */
  const fly = (s, dt) => {
    if (!isFinite(s.p.x + s.p.y + s.p.z + s.v.x + s.v.y + s.v.z + s.want.x + s.want.y + s.want.z)) return; /* NaN guard: never poison the jet */
    const kp = s.kp ?? 0.55,
      kd = s.kd ?? 1.45;
    c.copy(s.want).sub(s.p);
    const D = c.length();
    s.D = D;
    /* far away it does not dive at the point but closes in with a speed it can still get rid of */
    const vc = Math.min(s.vmax ?? 170, Math.sqrt(2 * 16 * Math.max(0, D)) * 0.72);
    ac.copy(c).multiplyScalar(D > 1 ? Math.min(kp, (vc * kd) / D) : kp);
    ac.addScaledVector(a.copy(s.wv).sub(s.v), kd);
    if (s.ff) ac.add(s.ff);
    /* not into the ground, not into the 747, not into each other */
    const h = Bd.top0G(s.p.x, s.p.z) + 45;
    if (s.p.y < h + 40) ac.y += (h + 40 - s.p.y) * 1.6 - s.v.y * 0.8;
    if (s.busy !== 'out' && S.alive && Fj.on) {
      const l = a.copy(s.p).sub(S.pos).length();
      s.gap = l;
      if (l < 34) ac.addScaledVector(a.divideScalar(l || 1), (34 - l) * 3);
    } else if (s.busy !== 'out' && S.alive) {
      /* he looks one and a half seconds ahead: wherever the two would come too close, he gives way in good time, up or down, whichever is shorter */
      a.copy(s.p).sub(S.pos);
      const l = a.length();
      s.gap = l;
      if (l < 420) {
        b.copy(s.v).sub(S.vel);
        const vv = b.lengthSq(),
          T = clamp(vv > 1 ? -a.dot(b) / vv : 0, 0, 1.6);
        c.copy(a).addScaledVector(b, T).applyQuaternion(q0.copy(S.q).conjugate());
        const box = (e) => Math.min(Math.hypot(Math.max(0, Math.abs(e.x) - 32), e.y, Math.max(0, Math.abs(e.z) - 12)), Math.hypot(e.x, e.y, Math.max(0, Math.abs(e.z) - 36)));
        const dd = Math.min(box(c), box(d.copy(a).applyQuaternion(q0)));
        s.gap = dd;
        const saf = 19;
        if (dd < saf) {
          const up = (a.y + b.y * T >= -2 ? 1 : -1) * (saf - dd);
          ac.y += up * 5.5;
          ac.addScaledVector(c.set(a.x, 0, a.z).normalize(), (saf - dd) * 2.6);
        }
      }
    }
    for (const o of Ic.L) if (o && o !== s && !o.dead) if (o.p.distanceToSquared(s.p) < 900) ac.addScaledVector(a.copy(s.p).sub(o.p).normalize(), 25);
    /* what the wings can pull */
    f.copy(s.v).normalize();
    const lon = clamp(ac.dot(f), -22, 21);
    ac.addScaledVector(f, -ac.dot(f));
    ac.y += 9.81;
    ac.addScaledVector(f, -ac.dot(f));
    const gm = 82;
    if (ac.length() > gm) ac.setLength(gm);
    s.acc.lerp(ac, 1 - Math.exp(-dt * 5.5));
    s.lon = (s.lon || 0) + (lon - (s.lon || 0)) * (1 - Math.exp(-dt * 3));
    s.v.addScaledVector(s.acc, dt);
    s.v.y -= (9.81 - f.y * f.y * 9.81) * dt;
    s.v.addScaledVector(f, s.lon * dt);
    const V = (s.V = clamp(s.v.length(), 72, 640));
    s.v.setLength(V);
    s.p.addScaledVector(s.v, dt);
    s.g = s.acc.length() / 9.81;
    /* the top of the aircraft looks along the pull; roll it there, never faster than a man can bear */
    f.copy(s.v).normalize();
    u.copy(s.acc).addScaledVector(f, -s.acc.dot(f));
    if (u.lengthSq() < 4) u.lerp(a.set(0, 9.81, 0), 0.6);
    u.normalize();
    if (s.xr) u.applyAxisAngle(f, s.xr);
    r.crossVectors(f, u).normalize();
    u.crossVectors(r, f);
    /* slow flight means a high nose */
    const al = clamp((s.g * 0.021 * 210 * 210) / (V * V) + 0.012, -0.05, 0.42);
    s.al = (s.al || 0) + (al - (s.al || 0)) * Math.min(1, dt * 4);
    const nose = b.copy(f).multiplyScalar(Math.cos(s.al)).addScaledVector(u, Math.sin(s.al)),
      top = d.copy(u).multiplyScalar(Math.cos(s.al)).addScaledVector(f, -Math.sin(s.al));
    M.makeBasis(r, top, nose.negate());
    q1.setFromRotationMatrix(M);
    q0.copy(s.q);
    const an = q0.angleTo(q1);
    /* rolling rate, eased in and out */
    const rate = Math.min(s.rr ?? 3.4, an * 5.5);
    if (an > 1e-4) s.q.slerp(q1, Math.min(1, (rate * dt) / an));
    /* rates for the surfaces that make it happen */
    q0.conjugate().multiply(s.q);
    const k = q0.w < 0 ? -2 : 2,
      wx = (q0.x * k) / Math.max(dt, 1e-3),
      wy = (q0.y * k) / Math.max(dt, 1e-3),
      wz = (q0.z * k) / Math.max(dt, 1e-3),
      T = s.st,
      e = 1 - Math.exp(-dt * 9);
    T.ail = mix(T.ail || 0, clamp(wz * 0.5, -1, 1), e);
    T.ele = mix(T.ele || 0, clamp((s.g - 1) * 0.13 + wx * 0.5 + (s.al - 0.05) * -0.8 + Math.sin(G.t * 3.1 + s.seed) * 0.012, -1, 1), e);
    T.rud = mix(T.rud || 0, clamp(wy * -0.8, -1, 1), e);
    T.slat = mix(T.slat || 0, clamp(s.al * 3.2, 0, 1), e);
    T.flap = mix(T.flap || 0, ss(150, 95, V) * 0.8, e * 0.3);
    T.brake = mix(T.brake || 0, clamp((-s.lon - 9) / 10, 0, 1), e * 0.5);
    T.nz = mix(T.nz || 0, clamp(T.ele * -0.55 * ss(330, 120, V), -0.35, 0.35), e);
    /* throttle: what the way ahead asks for, and drag */
    const need = clamp((s.lon + 0.00011 * V * V + s.g * s.g * 0.28 + 9.81 * f.y) / 14, 0, 1.6);
    s.thr += (clamp(need, 0.12, 1) - s.thr) * Math.min(1, dt * 1.6);
    const wab = s.burn || need > 1.12 ? 1 : 0;
    if (wab && s.ab < 0.02) {
      s.pop = 1;
      Snd.at('boom', s.p, G.cam.position, 0.35, 1.7);
    }
    s.ab = clamp(s.ab + (wab ? dt / 0.7 : -dt / 0.35), 0, 1);
    T.open = mix(T.open, s.ab > 0.05 ? 0.35 + 0.65 * s.ab : 0.42 - 0.3 * s.thr, 1 - Math.exp(-dt * 4));
    /* he looks at you */
    if (s.look) {
      a.copy(S.pos).addScaledVector(S.F, 28).sub(s.p).applyQuaternion(q0.copy(s.q).conjugate());
      const yaw = Math.atan2(a.x, -a.z),
        pt = Math.atan2(a.y - 1, Math.hypot(a.x, a.z));
      const see = Math.abs(yaw) < 2.1;
      T.lookX = mix(T.lookX || 0, see ? clamp(yaw, -1.45, 1.45) : 0, 1 - Math.exp(-dt * 5));
      T.lookY = mix(T.lookY || 0, see ? clamp(pt, -0.6, 0.7) : 0, 1 - Math.exp(-dt * 5));
    }
    /* doors: open in a third of a second, spring a little, close slower */
    T.bay = clamp((T.bay || 0) + (s.bay ? dt / 0.35 : -dt / 0.8), 0, 1);
    T.side = clamp((T.side || 0) + (s.sbay ? dt / 0.35 : -dt / 0.8), 0, 1);
    T.gun = clamp((T.gun || 0) + (s.gunOn ? dt / 0.12 : -dt / 0.4), 0, 1);
  };
  /* flames, streaks from the wing tips, mist over the wings, the cone at the speed of sound */
  const NZ = V3(0.725, -0.035, 6.42),
    TIP = V3(6.8, 0, 3.75);
  const show = (s, dt) => {
    const A = s.ac,
      g = A.g,
      cam = G.cam.position,
      l = s.p.distanceTo(cam);
    g.position.copy(s.p);
    g.quaternion.copy(s.q);
    g.updateMatrixWorld();
    A.near.visible = l < 320;
    A.far.visible = !A.near.visible && l < 9000;
    A.glass.visible = l < 1500;
    Rp.pose(A, s.st, dt);
    Rp.drift(A, s.p, s.q, dt);
    /* its lights: red left, green right, a white blink on the tail. By day only a point, at night one sees them from far away */
    if (l < 5000 && dt > 0 && !s.dead) {
      const nt = G.u.uNt.value,
        z = (0.07 + 0.16 * nt) * (1 + l * 0.004);
      for (const [x, y, zz, c0] of [[-6.72, 0.02, 3.95, [1, 0.12, 0.06]], [6.72, 0.02, 3.95, [0.1, 1, 0.35]]]) Fx.emit({ p: a.set(x, y, zz).applyQuaternion(s.q).add(s.p).clone(), v: s.v, s: z, type: 4, life: 0.022, a: 0.5 + 0.7 * nt, c: c0, drag: 0 });
      if ((G.t * 1.15 + s.seed) % 1 < 0.07) for (const x of [-2.95, 2.95]) Fx.emit({ p: a.set(x, 2.95, 6.1).applyQuaternion(s.q).add(s.p).clone(), v: s.v, s: z * 2.6, type: 4, life: 0.022, a: 1 + nt, c: [1, 0.97, 0.9], drag: 0 });
    }
    if (l < 7000 && s.ab > 0.02) {
      u.set(0, 1, 0).applyQuaternion(s.q);
      for (const k of [1, -1]) {
        a.copy(NZ);
        a.x *= k;
        a.applyQuaternion(s.q).add(s.p);
        b.set(0, Math.sin(-s.st.nz || 0), 1).normalize().applyQuaternion(s.q);
        const fl = 0.94 + 0.06 * Math.sin(G.t * 71 + k * 2 + s.seed);
        Rx.burner(a, b, u, s.ab * fl * (s.pop ? 1.25 : 1), s.seed + k * 0.37);
      }
      s.pop = 0;
    }
    /* the same damp air as round the 747: a veil over the wings when they pull, streamers from the shoulders and the tips, a skirt near the speed of sound */
    const wet = clamp(0.72 + (Rn.on ? 0.4 : 0) + ss(700, 1500, s.p.y) * 0.3 + (s.p.y < 400 ? 0.15 : 0), 0, 1.25),
      mg = ss(2.4, 5.6, s.g) * wet * ss(95, 150, s.V);
    s.mg = (s.mg || 0) + (mg - (s.mg || 0)) * Math.min(1, dt * 9);
    if (s.mg > 0.02 && l < 2200) {
      a.set(0, 0.32, -2.9).applyQuaternion(s.q).add(s.p);
      Rx.mist(a, s.q, 6.4, 1.35, 7.4, s.mg * (0.72 + 0.28 * Math.sin(G.t * 23 + s.seed) * Math.sin(G.t * 9.1)), s.seed);
    }
    const Mq = s.V / 340,
      cn = ss(0.9, 0.975, Mq) * ss(1.12, 1.04, Mq);
    s.cone += (cn * clamp(wet, 0.6, 1) + (s.bang || 0) - s.cone) * Math.min(1, dt * 6);
    s.bang = Math.max(0, (s.bang || 0) - dt * 1.4);
    if (s.cone > 0.03 && l < 4000) {
      a.set(0, 0.2, -1.2).applyQuaternion(s.q).add(s.p);
      Rx.mist(a, s.q, 8.2, 5.6, 6.8, s.cone * (0.72 + 0.28 * Math.sin(G.t * 19) * Math.sin(G.t * 7.3)), s.seed, 3);
    }
    if (Mq > 1.01 && !s.boomed) {
      s.boomed = 1;
      s.bang = 0.8;
    }
    if (Mq < 0.93) s.boomed = 0;
    if (s !== Fj.s && dt > 0) wash(s, dt, l);
    /* threads of vapour: from the tips, and thicker ones from the shoulders in front of the wings */
    const tv = ss(1.9, 3.9, s.g),
      sv2 = ss(3.2, 6, s.g);
    for (const k of [0, 1, 2, 3]) {
      const st = k > 1 ? sv2 : tv;
      if (st > 0.05 && !s.tip[k] && l < 2500) s.tip[k] = Rx.trail(0, k > 1 ? { life: 0.55, w: 0.1, gr: 0.5, a: 0.8, step: Math.max(3, s.V * 0.018), k: 1, thin: 0.7, swirl: 0.8 } : { life: 1.9, w: 0.055, gr: 0.2, a: 1.2, step: Math.max(4, s.V * 0.045), k: 1, thin: 0.5, swirl: 0.35 });
      if (s.tip[k]) {
        k > 1 ? a.set(1.55, 0.42, -3.4) : a.copy(TIP);
        if (k & 1) a.x = -a.x;
        a.applyQuaternion(s.q).add(s.p);
        if (st > 0.02) Rx.lay(s.tip[k], a, st * wet, null);
        else {
          s.tip[k].live = 0;
          s.tip[k] = null;
        }
      }
    }
    /* low over water or dust: the air it presses down comes back up as spray */
    const h = s.p.y - Bd.top0G(s.p.x, s.p.z);
    if (h < 26 && dt > 0 && Math.random() < dt * 40 && l < 900) {
      const w = City.cls(s.p.x, s.p.z) <= 0;
      Fx.emit({ p: a.copy(s.p).setY(s.p.y - h + 0.5).clone(), v: V3(rn() * 16 + s.v.x * 0.12, 5 + Math.random() * 6, rn() * 16 + s.v.z * 0.12), s: 1.6, gs: 5, type: 0, life: 1.5, a: w ? 0.42 : 0.26, c: w ? [0.86, 0.9, 0.93] : [0.45, 0.4, 0.33], drag: 1.6, buoy: w ? -5 : 0 });
    }
  };

  /* What another aircraft does to the air you fly in. Its jet and the two whirls behind its wings shake whoever crosses them; a close pass is a blow and a howl;
     and when it is faster than its own noise, the noise comes as a wall: nothing, nothing, then two bangs in the chest */
  const wl = V3();
  const wash = (s, dt, l) => {
    wl.copy(S.pos).sub(s.p).applyQuaternion(q0.copy(s.q).conjugate());
    const z = wl.z,
      lat = Math.hypot(wl.x, wl.y);
    if (S.alive && !S.gnd) {
      if (z > 6 && z < 700) {
        const w = 13 + z * 0.045,
          k = ss(w * 2.1, w * 0.3, lat) * ss(700, 60, z) * (0.45 + 0.8 * s.ab + 0.12 * s.g);
        if (k > 0.02) {
          const m = Fj.on ? 2.2 : 1.7;
          /* the wings are thrown up and down in it, everything that is loose rattles */
          S.vel.y += rn() * 9 * k * dt;
          S.w.z += (rn() * 2.2 + Math.sign(wl.x || 1) * 0.35) * k * dt * m;
          S.w.x += rn() * 1.3 * k * dt * m;
          S.w.y += rn() * 0.7 * k * dt * m;
          S.vel.y -= 2.4 * k * dt;
          S.shake = Math.max(S.shake || 0, 0.75 * k);
          Bl.shake = Math.max(Bl.shake || 0, 0.7 * k);
        }
      }
      /* passing close and fast */
      const rel = c.copy(s.v).sub(S.vel).length();
      if (rel > 55 && l < 170 && s.wz !== undefined && Math.sign(z) !== Math.sign(s.wz) && (s.ws || 0) < G.t - 2) {
        s.ws = G.t;
        const k = clamp(rel / 170, 0.35, 1.6) * ss(170, 30, lat);
        /* forty tonnes of thrust right over the roof: a blow of pressure, the nose is pushed away, then its wake hits her like a pothole half a second later */
        if (!Fj.on) {
          Snd.play('boom', Math.min(1, 0.7 * k), 0.55);
          Snd.play('tear', Math.min(0.8, 0.45 * k), 0.5);
          s.wk = { t: 0.35 + 25 / rel, k, y: Math.sign(wl.y || 1) };
          S.w.x += (wl.y < 0 ? 0.05 : -0.05) * k;
          S.vel.y += (wl.y < 0 ? -1.6 : 1.2) * k;
          if (k > 0.55 && (Ic.bzT || 0) < G.t && Ic.ph !== 'strike') (Ic.bzT = G.t + 26), say(any(['zP1', 'zP2'], ['zP3'], ['zP4', 'zP4r'], ['zP5']), { pri: 6, wait: 5, delay: 0.9 });
        }
        r.set(1, 0, 0).applyQuaternion(G.cam.quaternion);
        Snd.whoosh?.(0.9 * k, clamp(c.copy(s.p).sub(G.cam.position).normalize().dot(r), -0.8, 0.8));
        S.shake = Math.max(S.shake || 0, 1.5 * k);
        Bl.shake = Math.max(Bl.shake || 0, 2 * k);
        S.w.z += rn() * 0.26 * k;
        S.w.x += 0.05 * k;
      }
      s.wz = z;
      if (s.wk && (s.wk.t -= dt) < 0) {
        const k = s.wk.k;
        S.w.z += (Math.random() < 0.5 ? -1 : 1) * 0.13 * k;
        S.w.x -= 0.045 * k * s.wk.y;
        S.vel.y -= 2.2 * k * s.wk.y;
        S.shake = Math.max(S.shake || 0, 1.2 * k);
        Bl.shake = Math.max(Bl.shake || 0, 1.5 * k);
        Snd.play('thud', Math.min(1, 0.9 * k), 0.6);
        s.wk = null;
      }
    }
    /* the wall of sound trails behind it as a cone: heard when its rim sweeps over the ear */
    const M = s.V / 340;
    if (M > 1.01) {
      c.copy(G.cam.position).sub(s.p).applyQuaternion(q0.copy(s.q).conjugate());
      const rim = Math.hypot(c.x, c.y) * Math.sqrt(M * M - 1),
        inside = c.z > rim;
      if (inside && s.rim === false) {
        const d = c.length();
        Snd.sonic();
        if (!Fj.on && Atc.on && !Ic.sb && Ic.L.length) {
          Ic.sb = 1;
          say(any(['iO30'], ['iO32', 'iO34'], ['iO33']), { pri: 5, delay: 1.4, wait: 6 });
        }
        const k = clamp(420 / (d + 60), 0.2, 2.2);
        S.shake = Math.max(S.shake || 0, k);
        Bl.shake = Math.max(Bl.shake || 0, 1.5 * k);
        if (S.alive && !S.gnd) (S.w.x += rn() * 0.16 * k), (S.w.z += rn() * 0.18 * k), (S.vel.y -= 1.4 * k), Snd.play('boom', Math.min(1, 0.6 * k), 0.42), Snd.play('glass', Math.min(0.5, 0.25 * k), 0.8);
        Bl.sw = { p: s.p.clone(), t: 0, s: 40 };
      }
      s.rim = inside;
    } else s.rim = undefined;
  };
  /* straight past at full speed: x to the side, y above; z runs from behind to far ahead */
  const dash = (s, x, y, dt, rel) => {
    s.zz += dt * rel;
    slot(s, x, y, Math.min(s.zz, 2400), { n: 0, kp: 1.1, kd: 2.3, free: 0 });
    s.wv.addScaledVector(sf, rel);
    s.vmax = 420;
    s.burn = 1;
  };
  /* ================= where they fly beside you ================= */
  /* What a pilot knows of the 747: he sees it, and he needs a moment. Its way and its speed reach him smoothed and late, so a sudden turn leaves him behind:
     he flies on, notices, and then makes a turn of his own. He never mirrors the hands of the player */
  const sf = V3(0, 0, -1),
    sv = V3();
  const watchHim = (dt) => {
    if (!Ic.seen || !(sv.lengthSq() > 1)) {
      sv.copy(S.vel);
      Ic.seen = 1;
    }
    sv.lerp(S.vel, 1 - Math.exp(-dt / 0.95));
    f.copy(S.vel).normalize();
    sf.lerp(f, 1 - Math.exp(-dt / 1.25)).normalize();
    f.set(0, 0, -1).applyQuaternion(G.cam.quaternion);
    f.y *= 0.6;
    cf.lerp(f, 1 - Math.exp(-dt / 0.8)).normalize();
  };
  const slot = (s, x, y, z, o = {}) => {
    f.copy(sf);
    r.crossVectors(f, a.set(0, 1, 0)).normalize();
    u.crossVectors(r, f);
    const t = G.t + s.seed * 7,
      n = o.n ?? 1;
    s.want
      .copy(S.pos)
      .addScaledVector(r, x + (Math.sin(t * 0.31) * 2.6 + Math.sin(t * 0.83) * 0.7) * n)
      .addScaledVector(u, y + (Math.sin(t * 0.43 + 1) * 1.9 + Math.sin(t * 1.1) * 0.4) * n)
      .addScaledVector(f, z + Math.sin(t * 0.23 + 2) * 4 * n);
    s.wv.copy(sv);
    s.ff = null;
    s.kp = o.kp ?? 0.34;
    s.kd = o.kd ?? 0.95;
    /* near enough is good enough: inside a few metres he leaves it alone */
    const D = s.want.distanceTo(s.p),
      free = o.free ?? 9;
    if (D < free) s.kp *= 0.25 + 0.75 * (D / free);
  };
  /* a place in front of the eye of the player, wherever his camera is: what they want to show him must be seen. x right, y up, z ahead */
  const cf = V3(0, 0, -1);
  const stage = (s, x, y, z, o = {}) => {
    f.copy(cf);
    r.crossVectors(f, a.set(0, 1, 0)).normalize();
    u.crossVectors(r, f);
    const t = G.t + s.seed * 7,
      n = o.n ?? 1;
    s.want
      .copy(G.cam.position)
      .addScaledVector(r, x + Math.sin(t * 0.37) * 0.9 * n)
      .addScaledVector(u, y + Math.sin(t * 0.53 + 1) * 0.7 * n)
      .addScaledVector(f, z + Math.sin(t * 0.29) * 1.2 * n);
    s.wv.copy(sv);
    s.ff = null;
    s.kp = 0.6;
    s.kd = 1.4;
  };
  /* the rail with the short missile swings out into the wind; e 0..1 */
  const rail = (s, e) => {
    for (const sd of ['R', 'L']) {
      const m = s.ac.ms[sd + '3'];
      if (m?.gone || s.push?.some((w) => w.z === m)) continue;
      if (!e && !m) continue;
      s.ac.ms[sd + '3'] = { x: 0.62 * e, ex: 0.62 * e, y: -0.05 * e, ey: -0.05 * e, z: 0, t: 0 };
      s.ac.dirty = true;
    }
  };
  /* ---------- what goes on in his head while nothing is asked of him ----------
     Every few seconds he has an idea of his own: slide over the top to the other side, look at you from below, pull ahead and weave, swing out wide
     and come back, roll, climb and look down, drop behind. x, y, z: where he wants to be, by how far he has come with the idea (0 to 1) */
  const IDEA = {
    beside: { t: [14, 26], w: 9, f: (s, q, k, dt) => plan2(s, dt) },
    cross: {
      t: [6, 9],
      w: 1.4,
      f: (s, q, k) => {
        const e = ss(0.08, 0.9, q);
        slot(s, k * s.gx * (1 - 2 * e), 8 + 34 * Math.sin(Math.PI * e), -6, { n: 0.4, free: 4 });
      },
      end: (s) => (s.side = -s.side),
    },
    under: {
      t: [7, 10],
      w: 1,
      ok: () => S.pos.y - Bd.top0G(S.pos.x, S.pos.z) > 170,
      f: (s, q, k) => {
        const e = ss(0.05, 0.92, q);
        slot(s, k * s.gx * (1 - 2 * e), -36 * Math.sin(Math.PI * e), 14, { n: 0.4, free: 4 });
      },
      end: (s) => (s.side = -s.side),
    },
    ahead: { t: [9, 14], w: 1.3, f: (s, q, k) => slot(s, k * (26 + 46 * Math.sin(q * 9)), 14 + 12 * Math.sin(q * 5), mix(40, 170, Math.sin(Math.PI * q)), { n: 0.6, free: 10 }) },
    wide: {
      t: [15, 21],
      w: 1.2,
      f: (s, q, k) => {
        const e = Math.sin(Math.PI * ss(0, 1, q));
        slot(s, k * (s.gx + 620 * e), 6 + 130 * e, -120 * e, { free: 12, kp: 0.4 });
        s.burn = q > 0.55 && q < 0.8 ? 1 : 0;
      },
    },
    roll: {
      t: [5, 6],
      w: 1,
      f: (s, q, k) => {
        slot(s, k * (s.gx + 9 * Math.sin(q * TAU)), 6 + 9 * (1 - Math.cos(q * TAU)), 12, { n: 0.3, free: 6 });
        s.xr = k * TAU * ss(0.2, 0.8, q);
      },
      end: (s) => (s.xr = 0),
    },
    high: { t: [9, 13], w: 0.9, f: (s, q, k) => { slot(s, k * 30, mix(10, 95, Math.sin(Math.PI * q)), -20, { free: 10 }); s.xr = k * 2.6 * ss(0.3, 0.45, q) * ss(0.75, 0.6, q); }, end: (s) => (s.xr = 0) },
    behind: { t: [8, 13], w: 0.8, f: (s, q, k) => slot(s, k * 34, 20, -150, { free: 20 }) },
  };
  /* how real pairs do it: the leader sits to the left of the cockpit, a little ahead and above, where the captain can see him; his wingman never comes forward with him
     but covers him from high behind, weaving, with a free view. From there the pair changes: one on each side, one on top and one below, one ahead and one behind.
     Both know the plan; how they get there is left to each of them */
  const FORM = [
    { w: 3, p: [[-31, 5, 30], [0, 58, -225, 62]] },
    { w: 2, p: [[-35, 4, 14], [37, 6, 9]] },
    { w: 1.5, p: [[-8, 31, 20], [13, -25, -66]] },
    { w: 1.3, p: [[-13, 11, 118, 20], [0, 26, -165, 40]] },
    { w: 1.3, p: [[-30, 7, 26], [33, 34, -58]] },
  ];
  const plan2 = (s, dt) => {
    if (!Ic.fm || Ic.fmT < G.t) {
      let w = Math.random() * FORM.reduce((q, x) => q + x.w, 0);
      const L = FORM.filter((x) => x !== Ic.fm);
      Ic.fm = L.find((x) => (w -= x.w) <= 0) || L[0];
      Ic.fmT = G.t + rnd(19, 32);
      /* now and then they change places */
      if (Math.random() < 0.35) Ic.swap = !Ic.swap;
      /* they tell each other what they are about to do */
      const w2 = FORM.indexOf(Ic.fm);
      if (Ic.kind === 'warn' && !Fj.on && !Atc.busy() && Ic.L[0] && Ic.L[1] && !Ic['fs' + w2] && w2 < 2) {
        Ic['fs' + w2] = 1;
        Ic.qt = G.t + 14;
        say(w2 ? ['iY5', 'iY6'] : ['iY3', 'iY4'], { pri: 4, wait: 5 });
      }
    }
    const p = Ic.fm.p[s.n ^ (Ic.swap ? 1 : 0)],
      wv = p[3] ? Math.sin(G.t * 0.42 + s.seed) * p[3] : 0,
      m = Ic.swap && !p[3] ? -1 : 1;
    slot(s, p[0] * m + wv, p[1] + (S.pos.y - Bd.top0G(S.pos.x, S.pos.z) < 190 ? Math.max(0, -p[1]) * 2 : 0), p[2], { free: p[3] ? 22 : 12 });
    s.burn = s.D > 420 ? 1 : 0;
    s.vmax = 190;
  };
  /* now and then somebody says something about it, never two in a row and never over something important */
  const QUIP = { under: ['iO1'], cross: ['iO2'], behind: ['iO3'], high: ['iO4', 'iO9'], roll: ['iO5', 'iO8'], ahead: ['iO6'], wide: ['iO7'] },
    CHAT = [['iO10', 'iO11'], ['iO12', 'iO11'], ['iO13', 'iO14'], ['iO15', 'iO16'], ['iO17', 'iO18', 'iO19', 'iO20'], ['iO21', 'iO22'], ['iO23', 'iO24'], ['iO25'], ['iO35', 'iO36'], ['iO37', 'iO38'], ['iO39'], ['iO40']];
  const remark = (s) => {
    if (Fj.on || Ic.kind === 'rescue' || Atc.busy() || (Ic.qt || 0) > G.t) return;
    const q = QUIP[s.idea];
    if (q && Math.random() < 0.6) {
      Ic.qt = G.t + rnd(9, 16);
      say(any(...q), { pri: 3, wait: 3, delay: 0.6 });
    } else if (Ic.kind === 'warn' && Math.random() < 0.55) {
      Ic.ch = Ic.ch?.length ? Ic.ch : CHAT.slice().sort(() => Math.random() - 0.5);
      Ic.qt = G.t + rnd(16, 26);
      say(Ic.ch.pop(), { pri: 3, wait: 5 });
    }
  };
  const think = (s, k, dt) => {
    s.side ??= k;
    s.gx ??= 44;
    s.gy ??= 0;
    s.gz ??= 0;
    s.it = (s.it ?? 0) - dt;
    if (!s.idea || s.it <= 0) {
      if (s.idea) IDEA[s.idea].end?.(s);
      /* never both on the same side for long, never the same idea twice */
      const o = Ic.L.find((x) => x && x !== s && !x.dead);
      let L = Object.keys(IDEA).filter((n) => n !== s.idea && (!IDEA[n].ok || IDEA[n].ok()));
      /* only one of them leaves his place at a time */
      if (o && o.idea && o.idea !== 'beside') L = ['beside'];
      else if (s.idea !== 'beside') L = ['beside'];
      let w = L.reduce((q, n) => q + IDEA[n].w, 0) * Math.random();
      s.idea = L.find((n) => (w -= IDEA[n].w) <= 0) || 'beside';
      s.it = s.il = rnd(...IDEA[s.idea].t);
      s.burn = 0;
      s.gx = rnd(32, 62);
      s.gy = rnd(-4, 16);
      s.gz = rnd(-26, 40);
      remark(s);
    }
    if (s.idea !== 'roll' && s.idea !== 'high') s.xr *= Math.exp(-dt * 3);
    IDEA[s.idea].f(s, 1 - s.it / s.il, s.side, dt);
  };
  const rock = (s, T = 3.2) => {
    s.rk = T;
    s.rkT = T;
  };
  /* decoys: the door opens, the plate slides out and locks, then row after row leaves its cell; when the last is gone all of it goes back */
  const drop = (s, n = 6, gap = 0.13) => {
    if (s.fdo || s.dead) return;
    s.fdo = 1;
    s.fdn = [n, gap];
  };
  /* in a dogfight they have to wait between two rows of decoys: whoever shoots a second time soon after finds them without any */
  const decoy = (s, n) => {
    if (G.t < (s.fcd || 0) || s.fdo) return;
    s.fcd = G.t + 25;
    drop(s, n);
  };
  const doors = (s, dt) => {
    const T = s.st;
    if (!s.fdo && !T.fd) return;
    const was = T.fd || 0;
    T.fd = clamp(was + (s.fdo ? dt / 0.55 : -dt / 0.9), 0, 1);
    if (s.fdo && T.fd >= 1 && !s.fdg) {
      s.fdg = 1;
      Snd.at('thud', s.p, G.cam.position, 0.4, 2.8);
      T.fc = 0;
      Rx.flares(() => (s.dead ? null : s), s.fdn[0], {
        gap: s.fdn[1],
        own: s.own,
        far: 0.71,
        y: -1.05,
        z: 2.1,
        sp: 38,
        each: (i) => (T.fc = ((i - 1) % 6) + 1),
        end: () => {
          s.fde = 0.5;
        },
      });
    }
    if (s.fde && (s.fde -= dt) <= 0) {
      s.fde = 0;
      s.fdo = s.fdg = 0;
    }
    if (T.fd <= 0) T.fc = 0;
  };
  /* ================= launching one ================= */
  const slotOf = (s, k) => {
    for (const sd of ['R', 'L']) for (const i of k ? [3] : [1, 0, 2]) if (!s.ac.ms[sd + i]?.gone) return [sd, i];
    return null;
  };
  const launch = (s, k, tgt) => {
    const w = slotOf(s, k);
    if (!w) return;
    const [sd, i] = w,
      m = Rp.MS[i],
      side = sd === 'R' ? 1 : -1,
      z = (s.ac.ms[sd + i] = { x: 0, y: 0, ex: 0, ey: 0, t: 0, k });
    (s.push ??= []).push({ z, sd: side, m, k, tgt, done: 0 });
  };
  Ic.launch = launch;
  const rails = (s, dt) => {
    if (!s.push) return;
    for (let i = s.push.length - 1; i >= 0; i--) {
      const w = s.push[i],
        z = w.z;
      s.ac.dirty = true;
      z.t += dt;
      if (!w.done) {
        /* the piston throws it down, the launcher follows a little way; a short one swings out on its rail */
        const e = clamp(z.t / (w.k ? 0.3 : 0.11), 0, 1);
        if (w.k) z.x = z.ex = 0.5 * ss(0, 1, e);
        else {
          z.y = -0.42 * e * e;
          z.ey = -0.24 * e * e;
        }
        if (e >= 1) {
          w.done = 1;
          z.gone = 1;
          a.set((w.m[0] + z.x) * w.sd, w.m[1] + z.y, w.m[2] - Rp.S0).applyQuaternion(s.q).add(s.p);
          b.set(w.k ? w.sd * 1.5 : 0, w.k ? 0 : -7.6, 0).applyQuaternion(s.q).add(s.v);
          Rx.fire({ k: w.k, p: a, v: b, q: s.q, own: s.own, tgt: w.tgt, hit: w.tgt?.hit });
          s.shot = (s.shot || 0) + 1;
          Snd.at('thud', a, G.cam.position, 0.7, 1.6);
        }
      } else {
        z.ey = Math.min(0, z.ey + dt * 0.4);
        z.ex = Math.max(0, z.ex - dt * 0.8);
        if (!z.ey && !z.ex) s.push.splice(i, 1);
      }
    }
  };

  /* ================= what a hit does to the 747 ================= */
  const me = { p: V3(), v: V3(), own: 'me' };
  Ic.me = me;
  me.hit = (p, v, w) => {
    if (Fj.on) return; /* the blast itself tells him: Fj.near */
    if (w !== 'target' || !S.alive || Ic.rep) return;
    /* one warhead does not take a jumbo out of the sky. It takes what it was aimed at: an engine first, then another, then the tail; only the last one is meant to end it */
    if (Ic.goal !== 'end' && maim(Ic.goal || 'eng', p, v, 1)) return;
    const n = v.clone().normalize();
    const nn = n.clone().negate(),
      E = Math.max(120, S.V * 0.8);
    Ic.note({ k: 'wreck', p: p.clone(), n: nn.clone(), E });
    Ic.why = 1;
    S.wreckNow(p.clone(), nn, E, 'air');
    Ic.end = 'hit';
    phase('out');
  };
  /* what is aimed at, in the axes of the 747: an engine that still runs, or the tail */
  const mark = (g) => {
    if (g === 'tail') return TL;
    if (g === 'end') return null;
    const L = Jet.eng.filter((e) => e.on && e.p.userData.on);
    if (!L.length) return null;
    if (!L.includes(Ic.te)) Ic.te = L[(Math.random() * L.length) | 0];
    return Ic.te;
  };
  const TL = { x: 0, y: 7.5, z: 27 };
  const key = (e) => Object.keys(Jet.parts).find((k) => Jet.parts[k] === e.p);
  /* it is wounded there: the thing goes, plates and pipes stream out behind, it burns, and she lurches. She still flies */
  const maim = (g, p, v, msl) => {
    const t = mark(g);
    if (!t) return 0;
    const P = V3(t.x, t.y, t.z).applyQuaternion(S.q).add(S.pos),
      q = S.vel.clone().multiplyScalar(0.8),
      sd = Math.sign(t.x) || (Math.random() < 0.5 ? 1 : -1),
      nn = v.clone().normalize().negate(),
      k = msl ? 1 : 0.6;
    Po.bang(P.clone(), S.vel, 2.6 * k + 0.4, 1);
    if (!msl) Rx.blast(P.clone(), S.vel, 6);
    for (let i = 0; i < 70 * k; i++) Fx.emit({ p: V3(P.x + rn() * 3, P.y + rn() * 3, P.z + rn() * 3), v: V3(S.vel.x + rn() * 70, S.vel.y + rn() * 70, S.vel.z + rn() * 70), s: 0.04 + Math.random() * 0.03, type: 2, life: 0.4 + Math.random() * 1.1, a: 1.8, c: [1, 0.7, 0.34], drag: 0.8, streak: 0.022 });
    Sh.skin?.(P, q, Math.round(34 * k), 18, 0.8, { r: 2.4, fire: 0.2 });
    for (const [n, c1] of [['rib', 14], ['beam', 5], ['cable', 9], ['insul', 8]]) Sh.bits?.(n, P, q, Math.round(c1 * k), 15, { r: 2.2, fire: 0.15 });
    Gt.burst?.('skin', P, q, 900 * k, 28, { r: 2.6 });
    S.shake = 1.3;
    Bl.shake = Math.max(Bl.shake || 0, 1.2 * k + 0.4);
    Snd.at('boom', P, G.cam.position, 1.2, 1);
    Snd.at('tear', P, G.cam.position, 1.1, 0.8);
    if (g === 'eng') {
      const kk = key(t),
        W = t.x < 0 ? 'wL' : 'wR';
      /* a warhead tears it off its pylon, twenty millimetres set it on fire */
      if (msl && Math.random() < 0.6) {
        Ic.note({ k: 'lose', p: P.clone(), n: nn.clone(), w: kk });
        S.lose(kk, P, nn, S.vel.clone());
      } else {
        t.on = false;
        t.fire = 1;
      }
      for (let i = 0; i < 3; i++) Dm.gash?.(W, V3(t.x + rn() * 2.4, t.y + 2.2, t.z + 5 + rn() * 4), 0.25 + Math.random() * 0.4 * k);
      S.w.z += sd * 0.11 * k;
      S.w.y -= sd * 0.05 * k;
      Ic.engs = (Ic.engs || 0) + 1;
      Ic.te = null;
    } else {
      /* the tail: one of the small wings goes, the fin is full of holes, the rudder hangs loose. The nose wants up and down, but trim and engines still hold her */
      const kk = Jet.parts.stL.userData.on && (sd < 0 || !Jet.parts.stR.userData.on) ? 'stL' : 'stR';
      Ic.tail = 1;
      if (Jet.parts[kk].userData.on) {
        Ic.note({ k: 'lose', p: P.clone(), n: nn.clone(), w: kk });
        S.lose(kk, P, nn, S.vel.clone());
      }
      for (let i = 0; i < 7; i++) Dm.gash?.('fin', V3(0, 4 + Math.random() * 7, 24 + Math.random() * 6), 0.2 + Math.random() * 0.45);
      Dm.gash?.('hull', V3(sd * 1.6, 1.2 + rn(), 26 + rn() * 3), 0.22);
      Ic.tail = 1;
      S.w.z += rn() * 0.2;
    }
    Ic.hurtT = G.t;
    Ic.got = 1;
    return 1;
  };
  const loc = V3(),
    lo0 = V3();
  /* against the fighter of the player */
  const roundJ = (from, to) => {
    const t = clamp(a.copy(S.pos).sub(from).dot(b.copy(to).sub(from)) / Math.max(1, b.lengthSq()), 0, 1);
    if (c.copy(from).lerp(to, t).distanceTo(S.pos) > (Fj.hero ? 2.6 : 4.5)) return false;
    spark(c);
    Fj.gh = (Fj.gh || 0) + 1;
    S.shake = 0.6;
    if (Fj.gh > 5) {
      Fj.gh = 0;
      Fj.hurt(0.28, c.clone(), 0);
    }
    return true;
  };
  /* a round of the gun: did it go through the hull, a wing, an engine? */
  const round = (from, to, s) => {
    if (!S.alive) return false;
    if (to.distanceToSquared(S.pos) > 6400) return false;
    q0.copy(S.q).conjugate();
    loc.copy(to).sub(S.pos).applyQuaternion(q0);
    lo0.copy(from).sub(S.pos).applyQuaternion(q0);
    /* it covers many metres between two pictures: what counts is where the line passes */
    const dz = loc.z - lo0.z || 1e-6;
    for (const e of Jet.eng) {
      if (!e.p.userData.on) continue;
      const t = (e.z - lo0.z) / dz;
      if (t < 0 || t > 1 || Math.hypot(mix(lo0.x, loc.x, t) - e.x, mix(lo0.y, loc.y, t) - e.y) > 1.8) continue;
      a.copy(from).lerp(to, t);
      spark(a, s);
      e.hits = (e.hits || 0) + 1;
      if (e.hits > 7 && e.on && !(Ic.ph === 'strike' && Ic.got)) (Ic.te = e), maim('eng', a, s.v, 0);
      return true;
    }
    if (Ic.goal === 'tail') {
      const t = (27 - lo0.z) / dz;
      if (t >= 0 && t <= 1 && Math.abs(mix(lo0.x, loc.x, t)) < 1.7) {
        const y = mix(lo0.y, loc.y, t);
        if (y > 1 && y < 13) {
          a.copy(from).lerp(to, t);
          spark(a, s);
          Ic.tg = (Ic.tg || 0) + 1;
          if (Ic.tg % 3 === 0) Dm.gash?.('fin', V3(0, y, 24 + Math.random() * 6), 0.14 + Math.random() * 0.2);
          if (Ic.tg > 13 && !Ic.got) (Ic.tg = 0), maim('tail', a, s.v, 0);
          return true;
        }
      }
    }
    for (let k = 0; k <= 10; k++) {
      c.copy(lo0).lerp(loc, k / 10);
      if (Math.abs(c.x) < 3.2 && Math.abs(c.y) < 3.6 && Math.abs(c.z) < 34) {
        spark(a.copy(from).lerp(to, k / 10), s);
        return true;
      }
    }
    return false;
  };
  const spark = (p, s) => {
    for (let i = 0; i < 5; i++)
      Fx.emit({ p, v: V3(S.vel.x + rn() * 50, S.vel.y + rn() * 50, S.vel.z + rn() * 50), s: 0.03 + Math.random() * 0.03, type: 2, life: 0.2 + Math.random() * 0.4, a: 1.6, c: [1, 0.75, 0.42], drag: 1, streak: 0.02 });
    if (Math.random() < 0.3) Snd.at('impact', p, G.cam.position, 0.25, 2.4);
    void s;
  };

  /* what both sides say once it has struck home: it depends on what is left of her */
  const after = () => {
    const off = Jet.eng.filter((e) => !e.on || !e.p.userData.on).length;
    if (Ic.goal === 'tail') {
      say(any(['zA5', 'zA5r'], ['zA6'], ['zA7', 'zB2']), { pri: 6, wait: 8 });
      say(any(['zC5', 'zC6'], ['zC7', 'zC8'], ['zC9']), { pri: 6, wait: 16, delay: 3.5 });
    } else if (off < 2) say(any(['zA1', 'zC1'], ['zA2', 'zC2'], ['zA3', 'zC1r']), { pri: 6, wait: 9 });
    else say(any(['zA4', 'zC3'], ['zA3', 'zC4'], ['zB1', 'zC3']), { pri: 6, wait: 9 });
  };
  /* ================= small talk =================
     two jets beside an airliner for minutes: they look over, wonder, count their fuel. And whoever else is in the air sees a fight and says so. Each line once a flight, never over something that matters */
  const told = new Set();
  let chat = 7,
    seenT = 25;
  const once = (L) => {
    const l = L.filter((k) => !told.has(k));
    if (!l.length) return;
    const k = any(...l);
    told.add(k);
    return k;
  };
  const gossip = (dt) => {
    if (G.t < 2) told.clear();
    if (!S.alive || S.wreck) return;
    const near = Ic.L.some((s) => s && !s.dead && s.p.distanceTo(S.pos) < 130);
    if (!Fj.on && near && ['look', 'show', 'along', 'lead', 'ask', 'head', 'bye'].includes(Ic.ph) && Ic.mood !== 'mad' && (chat -= dt) < 0) {
      chat = rnd(34, 60);
      const hurt = Dm.hole || S.lame || Jet.eng.some((e) => !e.on),
        k = once(['zS1', 'zS2', 'zS4', 'zS5', 'zS6', 'zS7', 'zS8', ...(hurt ? ['zS3'] : [])]);
      if (k) say(k, { pri: 2, wait: 5 });
    }
    /* a fight: missiles about, or guns */
    if ((Fj.on ? Ic.L.some((s) => s && !s.dead && s !== Fj.s) : Ic.ph === 'strike') && (seenT -= dt) < 0) {
      seenT = rnd(30, 50);
      const k = once(['zQ1', 'zQ2', 'zQ5', 'zQ6', ...(Ic.L.some((s) => s && s.V > 335) ? ['zQ3'] : [])]);
      if (k) say(k, { pri: 2, wait: 5 });
    }
  };
  /* ================= a collision, or one of them is shot down ================= */
  const crash = (s, p, v) => {
    if (s.dead) return;
    if (Fj.on) {
      const last = Ic.L.filter((x) => x && !x.dead).length < 2;
      say(last ? any('jK2', ['fC1'], ['fC2'], ['fC6']) : any('jK4', 'fC3', 'fH6'), { pri: 7, wait: 8, delay: 5 });
    }
    if (!told.has('zQ4')) told.add('zQ4'), say('zQ4', { pri: 3, wait: 14, delay: 9 });
    s.dead = 0.001;
    s.w = V3(rn() * 3, rn() * 1.5, rn() * 6);
    s.ac.g.position.copy(s.p);
    s.ac.g.quaternion.copy(s.q);
    s.lim = 0;
    if (Fj.on && !Ic.pb) {
      /* the warhead tears it open, it does not make it vanish: it burns, throws parts, rolls away over the wounded side, and goes to pieces a little later */
      q0.copy(s.q).conjugate();
      a.copy(p || s.p).sub(s.p).applyQuaternion(q0);
      const sd = (s.sd = a.x < 0 ? 'L' : 'R'),
        k = sd === 'R' ? 1 : -1;
      s.lim = 1.5 + Math.random() * 3.6;
      s.wd = V3(k * rnd(0.7, 2.4), 0.1, rnd(1.5, 6));
      s.w.set(-0.12 - Math.random() * 0.25, rn() * 0.3, -k * rnd(0.7, 2.6));
      s.nx = 0.15;
      Fj.say('ihit', s.n ? ['fH2', 'fH4', 'fH5'] : ['fH1', 'fH3', 'fH5', ['fH1', 'fH3']], 2, 1, { pri: 8, wait: 2, delay: 0.3 });
      const o = ['ail', 'flp', 'stb', 'rud', 'lef'].sort(() => rn());
      for (let i = 0; i < 2 + Math.random() * 2; i++) Rp.shed(s.ac, s.v, o[i], sd);
      if (Math.random() < 0.3) Rp.shed(s.ac, s.v, 'fin', sd);
      if (Math.random() < 0.6) (Rp.shed(s.ac, s.v, 'can', ''), Rp.headless(s.ac));
      b.copy(s.wd).applyQuaternion(s.q).add(s.p);
      Sh.skin?.(b, s.v, 38, 18, 0.55, { r: 1.8, c: undefined, fire: 0.25 });
      Sh.bits?.('flapp', b, s.v, 3, 14, { r: 1.5, s: 0.45 });
      Sh.bits?.('blade', b, s.v, 9, 18, { r: 1.2, s: 0.8 });
      Sh.bits?.('rib', b, s.v, 9, 15, { r: 1.2, fire: 0.2 });
      Sh.bits?.('cable', b, s.v, 6, 13, { r: 1.2 });
      Po.bang(b.clone(), s.v, 2.4, 1);
    } else Rp.breakup(s.ac, s.v);
    if (!Ic.pb) {
      Ic.note({ k: 'crash', n: s.n, p: s.p.clone(), q: s.q.clone(), v: s.v.clone(), w: s.w.clone() });
      Rx.blast(p || s.p, s.v, 11);
    }
    s.tr = Rx.trail(1, { life: 7, w: 1.1, gr: 1.3, a: 1.3, step: 6, swirl: 1.6, thin: 0.8, k: 2 });
    void v;
  };
  Ic.crash = crash;
  /* fire on what falls: worked out for every picture from where the aircraft and its pieces are drawn in it, so that it never comes loose from them */
  const fp = V3();
  Ic.burning = (s) => {
    const ac = s.ac,
      g = ac.g;
    g.updateMatrixWorld();
    const n = s.dead ? Math.min(1, s.dead * 4) : 1,
      fk = (i) => (0.78 + 0.22 * Math.sin(G.t * (23 + i * 5) + i * 2 + s.seed)) * n,
      v = s.v;
    if (s.lim) {
      for (let i = 0; i < 4; i++) {
        fp.set(mix(s.wd.x, Math.sign(s.wd.x) * 0.9, i / 3), 0.4, mix(s.wd.z, 6.8, i / 3)).applyMatrix4(g.matrixWorld);
        Fx.fire(fp.x, fp.y, fp.z, 1.7 * fk(i), (2 + 0.7 * i) * fk(i), 1.1, s.seed + 0.17 * i, v.x * 0.9, v.y * 0.9, v.z * 0.9);
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      fp.set((i - 1) * 0.9, 0.3, 2 + i * 1.8).applyMatrix4(g.matrixWorld);
      Fx.fire(fp.x, fp.y, fp.z, 1.9 * fk(i), 2.6 * fk(i), 1, s.seed + 0.21 * i, v.x * 0.8, v.y * 0.8, v.z * 0.8);
    }
    /* and on the pieces that fly beside it */
    if (ac.pcs)
      ac.pcs.forEach((p, i) => {
        if (i > 5 || (i & 1 && i > 2) || !p.p) return;
        Fx.fire(p.p.x, p.p.y, p.p.z, 0.95 * fk(i + 3), 1.7 * fk(i + 3), 0.9, (s.seed + 0.13 * i) % 1, p.v.x * 0.7, p.v.y * 0.7, p.v.z * 0.7);
      });
  };
  Fx.flSrc.push(() => {
    for (const s of Ic.L) if (s && s.dead && s.ac?.g.visible) Ic.burning(s);
    if (Fj.on && Fj.dead && !Fj.hero && Fj.s && Fj.dead < 3.3) Ic.burning(Object.assign(Fj.s, { dead: Fj.dead, lim: 0 }));
  });
  const fall = (s, dt) => {
    s.dead += dt;
    if (s.lim) {
      /* half of the wing still carries */
      s.v.y += 9.81 * dt * 0.62;
      s.w.z *= 1 + 0.16 * dt;
      b.copy(s.wd).applyQuaternion(s.q).add(s.p);
      for (let i = 0; i < 3; i++) if (Math.random() < dt * 46) Fx.emit({ p: b, v: V3(s.v.x * 0.72 + rn() * 34, s.v.y * 0.72 + rn() * 34, s.v.z * 0.72 + rn() * 34), s: 0.03 + Math.random() * 0.03, type: 2, life: 0.4 + Math.random() * 0.8, a: 1.7, c: [1, 0.68, 0.32], drag: 0.8, streak: 0.022 });
      if ((s.nx -= dt) < 0) {
        s.nx = 0.12 + Math.random() * 0.5;
        Sh.skin?.(b, s.v, 1 + ((Math.random() * 4) | 0), 8, 0.4, { r: 0.9, fire: 0.3 });
        if (Math.random() < 0.3) Rp.shed(s.ac, s.v, ['ail', 'flp', 'stb', 'rud', 'lef'][(Math.random() * 5) | 0], Math.random() < 0.75 ? s.sd : s.sd === 'R' ? 'L' : 'R');
        if (Math.random() < 0.16) Po.bang(b.clone(), s.v, 1.2, 1);
      }
      if (s.dead > s.lim) {
        s.lim = 0;
        s.w.set(rn() * 3, rn() * 2, rn() * 8);
        Rp.breakup(s.ac, s.v);
        Rx.blast(b.clone(), s.v, 14);
        /* the fuel goes up: a real ball of fire, black smoke that stays behind, hundreds of small pieces */
        Bl.big?.(b.clone(), s.v.clone().multiplyScalar(0.45), 1.8);
        for (let i = 0; i < 22; i++) Fx.emit({ p: V3(b.x + rn() * 9, b.y + rn() * 9, b.z + rn() * 9), v: V3(s.v.x * 0.45 + rn() * 30, s.v.y * 0.45 + rn() * 26 + 3, s.v.z * 0.45 + rn() * 30), s: 2.4, gs: 5, type: 0, life: 6 + Math.random() * 5, a: 0.62, c: [0.045, 0.042, 0.04], drag: 1.2 });
        Gt.burst?.('skin', b, s.v, 700, 36, { r: 3 });
        Gt.burst?.('dark', b, s.v, 260, 30, { r: 3 });
        Sh.bits?.('beam', b, s.v, 8, 24, { r: 2, fire: 0.5 });
        Sh.skin?.(b, s.v, 60, 27, 0.75, { r: 3.5, fire: 0.2 });
        for (const [k, n, z] of [['rib', 22, 1], ['flapp', 7, 0.55], ['cowlp', 6, 0.5], ['duct', 9, 0.6], ['cable', 16, 1], ['blade', 26, 0.8], ['insul', 10, 0.8]]) Sh.bits?.(k, b, s.v, n, 25, { r: 3, s: z, fire: 0.16 });
        Snd.at('boom', b, G.cam.position, 1.1, 0.9);
      }
    }
    s.v.y -= 9.81 * dt;
    s.v.multiplyScalar(1 - 0.09 * dt);
    s.p.addScaledVector(s.v, dt);
    const l = (s.w ??= V3(0.6, 0.2, 1.1)).length();
    if (l > 1e-4) s.q.multiply(q0.setFromAxisAngle(a.copy(s.w).divideScalar(l), l * dt)).normalize();
    s.ac.g.position.copy(s.p);
    s.ac.g.quaternion.copy(s.q);
    a.set(0, 0, 4).applyQuaternion(s.q).add(s.p);
    Rx.lay(s.tr, a, 1, s.v);
    const e = s.v.length();
    s.ac.pcs ? Rp.tumble(s, dt) : Rp.drift(s.ac, s.p, s.q, dt);
    void e;
    if (s.p.y < Bd.top0G(s.p.x, s.p.z) + 1) {
      s.p.y += 1;
      Bl.boom(s.p.clone(), 17, { v: s.v.clone() });
      Bd.blast(s.p.clone(), 12, 34, s.v.clone().normalize());
      s.ac.g.visible = false;
      if (s.tr) s.tr.live = 0;
      Ic.L[s.n] = null;
    }
  };
  /* the corners of a fighter against the body of the 747 */
  const PT = [V3(0, 0.2, -10.4), V3(6.7, 0, 3.4), V3(-6.7, 0, 3.4), V3(2.9, 3, 4.6), V3(-2.9, 3, 4.6), V3(4.3, 0, 7), V3(-4.3, 0, 7), V3(0, 0.8, -4), V3(0, 0, 5)];
  const touch = (s) => {
    if (!S.alive || Fj.on || s.p.distanceToSquared(S.pos) > 2500) return;
    q1.copy(S.q).conjugate();
    for (const p of PT) {
      a.copy(p).applyQuaternion(s.q).add(s.p);
      loc.copy(a).sub(S.pos).applyQuaternion(q1);
      const x = Math.abs(loc.x),
        hull = Math.hypot(loc.x / 3.4, (loc.y - 0.6) / 4.2) < 1 && loc.z > -33 && loc.z < 34,
        wing = x > 3 && x < 32 && Math.abs(loc.y + 1.6 - x * 0.09) < 1.1 && loc.z > -7 + (x - 3) * 0.75 && loc.z < 8 + (x - 3) * 0.42;
      if (!hull && !wing) continue;
      const at = a.clone(),
        n = s.v.clone().sub(S.vel).normalize();
      crash(s, at);
      Ic.why = 2;
      if (hull) {
        Ic.note({ k: 'wreck', p: at.clone(), n: n.clone(), E: Math.max(90, S.V * 0.7) });
        S.wreckNow(at, n, Math.max(90, S.V * 0.7), 'air');
      } else Ic.note({ k: 'lose', p: at.clone(), n: n.clone(), w: x > 16 ? (loc.x < 0 ? 'woL' : 'woR') : loc.x < 0 ? 'wiL' : 'wiR' }), S.lose(x > 16 ? (loc.x < 0 ? 'woL' : 'woR') : loc.x < 0 ? 'wiL' : 'wiR', at, n, S.vel.clone());
      S.shake = 1;
      Snd.at('crunch', at, G.cam.position, 1.2, 0.9);
      return;
    }
  };

  /* ================= the story ================= */
  const phase = (p) => {
    if (Ic.ph === 'show') for (const s of Ic.L) if (s) s.bay = s.sbay = 0;
    Ic.ph = p;
    Ic.t = 0;
    Ic.k = 0;
  };
  const come = (kind, now) => {
    if (Ic.L.some((s) => s)) return;
    Ic.kind = kind;
    Ic.asks = 0;
    Ic.fired = 0;
    Ic.engs = 0;
    Ic.tail = Ic.tg = Ic.two = 0;
    Ic.goal = '';
    Ic.end = '';
    Ic.calm = 0;
    Ic.fl = Math.max(Ic.fl, 6);
    phase('scramble');
    Ic.wait = now ? 4 : kind === 'rescue' ? 9 : 34;
    Ic.sent = 0;
    Ic.heat = 0;
    Ic.plea = 0;
    if (kind === 'rescue') say(['iR1', 'iR1r'], { pri: 6 });
    else if (kind === 'friend') void 0;
    else {
      say([any('iS1', 'iS2'), 'iH1', 'iH1r', any('iS1r', 'iS2r')], { pri: 6, wait: 26 });
      Nw.tell?.('ic2', '[[空军两架 F-22 紧急起飞]]，拦截市区上空的波音 747', '[[Two Air Force F-22s scrambled]] to intercept the Boeing 747 over the city', 1);
    }
  };
  Ic.come = come;
  Ic.hunt = () => {
    if (Ic.L.some((s) => s)) return;
    Ic.kind = 'hunt';
    Ic.end = '';
    Ic.fl = Math.max(Ic.fl, 8);
    phase('scramble');
    Ic.wait = 9;
  };
  Ic.rails = (s, dt) => rails(s, dt);
  Ic.doors = (s, dt) => doors(s, dt);
  Ic.drop = (s, n, g) => drop(s, n, g);
  /* they come from somewhere: off the runway of their base, if that is not too far from here */
  const depart = (fast) => {
    for (const k of [0, 1]) Db.start(k, fast);
    Ic.sent = 1;
    say(fast ? 'dB3' : any('dB1', 'dB2'), { pri: 7, wait: 12 });
  };
  const enter = () => {
    /* from behind and above, with a lot of speed to spare */
    f.copy(S.vel).setY(0).normalize();
    r.crossVectors(f, a.set(0, 1, 0));
    const y = Math.max(S.pos.y + 160, 420);
    for (const k of [0, 1]) {
      const x = k ? 90 : -90,
        z = -2300 - k * 180;
      b.copy(S.pos).addScaledVector(r, x).addScaledVector(f, z);
      const s = born(k, b.x, y + k * 25, b.z, a.copy(f).multiplyScalar(S.V + 150));
      s.burn = 1;
      s.vmax = 190;
    }
    phase(Ic.kind === 'hunt' ? 'hunt' : Ic.kind === 'warn' ? 'loom' : 'join');
  };
  const leave = (how) => {
    if (Ic.ph === 'out' || !Ic.ph) return;
    phase('out');
    Ic.how = how;
  };
  Ic.leave = leave;
  /* the face was changed to friendly while they are here: they say good-bye */
  Ic.peace = () => {
    if (Fj.on) {
      /* he wants to be alone: weapons safe, "clear", and away. What is already flying loses him */
      for (const m of Rx.M) if (m.tgt === me) m.tgt = { p: m.p.clone().addScaledVector(m.v, 40).add(V3(0, 9000, 0)), v: V3() };
      if (!Ic.ph || Ic.ph === 'out') return;
      say(any(['jP1', 'jP2'], ['fP3', 'fP4'], ['jP1', 'fP4', 'fP5']), { pri: 9, wait: 8 });
      for (const s of Ic.L) if (s) (s.gunOn = 0), (s.aim = ''), (s.lk = 0);
      return leave('peace');
    }
    if (!Ic.ph || Ic.ph === 'out') return;
    if (Ic.ph === 'scramble' || Ic.ph === 'loom') leave('sent');
    else phase('bye');
  };
  /* the nearest end of a runway one can still make, and the way to its glide path */
  const field = () => {
    let best = null,
      bd = 1e9;
    for (const A of Ax.all || []) for (const R of A.RW || []) for (const e of [[R.a, R.ux, R.uz], [R.b, -R.ux, -R.uz]]) {
      const x = e[0][0] ?? e[0].x,
        z = e[0][1] ?? e[0].z,
        dx = x - S.pos.x,
        dz = z - S.pos.z,
        D = Math.hypot(dx, dz),
        /* turning round costs way */
        t = D * (1.25 - 0.25 * ((dx * e[1] + dz * e[2]) / (D || 1)));
      if (t < bd) {
        bd = t;
        best = { x, z, ux: e[1], uz: e[2], D };
      }
    }
    return best;
  };
  const LEAD = V3();
  const guide = (dt) => {
    Ic.fT = (Ic.fT || 0) - dt;
    if (!Ic.fd || Ic.fT <= 0) {
      Ic.fT = 6;
      const n = field();
      if (n && (!Ic.fd || Math.hypot(n.x - Ic.fd.x, n.z - Ic.fd.z) < 10 || n.D < Ic.fd.D * 0.6)) Ic.fd = n;
    }
    const F = Ic.fd;
    if (!F) return null;
    /* first a gate seven kilometres before the runway, then down the slope of three degrees */
    const al = (S.pos.x - F.x) * F.ux + (S.pos.z - F.z) * F.uz,
      off = Math.abs((S.pos.x - F.x) * F.uz - (S.pos.z - F.z) * F.ux);
    F.D = Math.hypot(S.pos.x - F.x, S.pos.z - F.z);
    const fin = al < -500 && off < Math.max(260, -al * 0.22);
    Ic.fin = fin;
    const g = fin ? Math.min(-al - 900, 1e9) : 7000;
    LEAD.set(F.x - F.ux * Math.max(300, g), 0, F.z - F.uz * Math.max(300, g));
    LEAD.y = GY + clamp(Math.max(300, g) * 0.0524, 25, 460);
    return LEAD;
  };
  const steady = (dt) => {
    const ok = Math.abs(S.bank()) < 0.5 && Math.abs(S.vel.y) < 14 && Math.abs(S.pitch()) < 0.3 && S.pos.y - Bd.top0G(S.pos.x, S.pos.z) > (Ic.kind === 'rescue' ? 0 : 170);
    Ic.calm = ok ? Ic.calm + dt : Math.max(0, Ic.calm - dt * 3);
  };
  /* how wild it gets: only very much of it, for a long time, brings them out */
  const wild = (dt) => {
    const h = S.pos.y - Bd.top0G(S.pos.x, S.pos.z),
      bk = Math.abs(S.bank()),
      over = City.cls(S.pos.x, S.pos.z) > 0;
    let g = 0;
    if (S.gnd) return;
    /* rage: they come in any case, only a little later */
    if (Ic.mood === 'mad') g += 2.2;
    if (h < 90 && over && S.V > 75) g += 1.3;
    if (h < 35 && over) g += 1.2;
    if (bk > 1.15) g += 1.2;
    if (Math.abs(S.pitch()) > 0.7) g += 1;
    if (S.V > 270) g += 0.6;
    if (S.loadG > 2.4) g += 0.5;
    Ic.heat = Math.max(0, Ic.heat + (g ? g : -0.35) * dt);
    /* rage: no pleading. The tower gives up on you at once and they are already on their way */
    if (Ic.mood === 'mad' && Ic.heat > 34 && Ic.cool <= 0) {
      say('iP3', { pri: 6 });
      Nw.tell?.('ic1', '一架波音 747 在市区上空失控，空军接到击落命令', 'A Boeing 747 is out of control over the city. The Air Force has orders to shoot it down', 1);
      return come('warn', 1);
    }
    /* the friendly face: whatever you do up here, nobody comes to spoil it */
    if (Ic.mood === 'calm') return void (Ic.heat = 0);
    if (Ic.cool > 0) return void (Ic.heat = Math.min(Ic.heat, 20));
    /* nothing comes out of the blue: first the tower pleads, then it warns, then it picks up the telephone */
    const st = Ic.plea || 0;
    if (st === 0 && Ic.heat > 45) {
      Ic.plea = 1;
      say(['iP1', 'iP1r']);
    } else if (st === 1 && Ic.heat > 95) {
      Ic.plea = 2;
      say(['iP2', Ic.mood === 'mad' ? 'iP2m' : 'iP2r']);
    } else if (st === 2 && Ic.heat > 140) {
      Ic.plea = 3;
      say('iP3', { pri: 6 });
      Nw.tell?.('ic1', '一架波音 747 在市区上空连续危险飞行，塔台多次劝阻无效', 'A Boeing 747 keeps flying dangerously over the city. The tower has pleaded with it several times');
    } else if (st === 3 && Ic.heat > 160) come('warn');
    if (Ic.heat < 4) Ic.plea = 0;
  };
  /* broken but flying: help is sent */
  const need = (dt) => {
    const lost = Jet.eng.filter((e) => !e.on || !e.p.userData.on).length,
      bad = lost >= 2 || S.bad || (lost && S.V < 110);
    Ic.nd = bad && !S.gnd && S.pos.y > GY + 90 ? (Ic.nd || 0) + dt : 0;
    if (Ic.nd > 9 && (Ic.coolR || 0) <= 0) come('rescue');
  };

  /* what goes on in their heads. Every few seconds one looks at where everybody is and chooses what to try next:
     saddle: sit behind him; cut: fly to where he is going to be, guns first; zoom: climb away above him and come down on him; head: turn round far ahead and come at him face to face;
     bait: fly temptingly across his nose while the other one gets behind him */
  const trick = (s, k, dt, D, on, rage, mate) => {
    if (Fj.hero) return;
    s.tt = (s.tt ?? 1.5) - dt;
    const V = Math.max(60, S.vel.length());
    f.copy(S.vel).divideScalar(V);
    r.crossVectors(f, d.set(0, 1, 0)).normalize();
    c.copy(s.p).sub(S.pos);
    const fw = c.dot(f),
      up = c.y;
    if (s.tt < 0) {
      const L = [];
      if (fw < 0) L.push('saddle', 'cut', 'cut');
      if (fw > 900) L.push('head', 'head');
      if (D > 900) L.push('zoom', 'cut');
      if (mate && !mate.dead && mate.tac !== 'bait' && fw > -200 && D < 1800) L.push('bait');
      if (!L.length) L.push('saddle', 'zoom');
      let n = L[(Math.random() * L.length) | 0];
      if (n === s.tac) n = L[(Math.random() * L.length) | 0];
      /* never both the same */
      if (mate && mate.tac === n && n !== 'cut') n = 'cut';
      s.tac = n;
      s.zs = 0;
      s.tt = { saddle: 6, cut: 7, zoom: 13, head: 9, bait: 6 }[n] * (0.8 + 0.5 * Math.random());
    }
    const T = s.tac,
      sp = Math.max(150, s.v.length());
    if (T === 'cut') {
      const t = clamp(D / (sp + 60), 0.25, 3.2);
      s.want.copy(S.pos).addScaledVector(S.vel, t).addScaledVector(f, -70);
      if (D < 260) s.want.addScaledVector(r, k * 120).add(d.set(0, 60, 0));
      s.wv.copy(S.vel).multiplyScalar(1.12);
      s.vmax = D > 700 ? 360 : V + 45;
      s.kp = 0.85;
      s.kd = 1.4;
      s.burn = D > 500 ? 1 : 0;
    } else if (T === 'zoom') {
      if (!s.zs) {
        s.want.copy(S.pos).addScaledVector(f, -500).addScaledVector(r, k * 500);
        s.want.y = S.pos.y + 1000;
        s.wv.copy(S.vel);
        s.vmax = 350;
        s.burn = 1;
        if (up > 780) s.zs = 1;
      } else {
        const t = clamp(D / 330, 0.2, 3);
        s.want.copy(S.pos).addScaledVector(S.vel, t);
        s.wv.copy(s.want).sub(s.p).normalize().multiplyScalar(330);
        s.vmax = 360;
        s.kp = 1;
        s.kd = 1.5;
        s.burn = 1;
        if (D < 240) (s.zs = 0), (s.tt = 0);
      }
    } else if (T === 'head') {
      if (!s.zs) {
        s.want.copy(S.pos).addScaledVector(f, 3000).addScaledVector(r, k * 350);
        s.wv.copy(f).multiplyScalar(300);
        s.vmax = 380;
        s.burn = 1;
        if (fw > 1700) s.zs = 1;
      } else {
        s.want.copy(S.pos).addScaledVector(S.vel, D / (sp + V)).add(d.set(0, D < 500 ? 45 : 0, 0)).addScaledVector(r, D < 500 ? k * 30 : 0);
        s.wv.copy(s.want).sub(s.p).normalize().multiplyScalar(270);
        s.vmax = 290;
        s.kp = 1;
        s.kd = 1.5;
        if (D < 260 || fw < 0) (s.zs = 0), (s.tt = 0);
      }
    } else if (T === 'bait') {
      s.want.copy(S.pos).addScaledVector(f, 780).addScaledVector(r, 260 * Math.sin(Ic.t * 0.9)).add(d.set(0, 120 * Math.sin(Ic.t * 0.6), 0));
      s.wv.copy(S.vel);
      s.vmax = V + 70;
      s.kp = 0.8;
    }
    /* never into the houses for it */
    s.want.y = Math.max(s.want.y, City.top(s.want.x, s.want.z) + 60, 90);
    s.ff = null;
  };
  const PH = {
    /* the player flies a fighter himself: now it is a real fight. Each gets behind him, fires when it can see him, and takes its time between two shots */
    hunt(dt, A, B) {
      const rage = Ic.mood === 'mad',
        inb = Rx.M.filter((m) => m.tgt === me).length;
      for (const [s, k] of [[A, -1], [B, 1]]) {
        if (!s) continue;
        s.sbay = (s.sbT = (s.sbT || 0) - dt) > 0;
        s.bay = (s.bT = (s.bT || 0) - dt) > 0;
        a.copy(S.pos).sub(s.p);
        const D = a.length(),
          on = a.dot(b.copy(s.v).normalize()) / (D || 1);
        if (Fj.dead) {
          s.want.copy(S.pos).add(c.set(k * 700, 500, k * -300));
          s.wv.set(0, 0, 0);
          s.gunOn = 0;
          s.aim = '';
          s.vmax = 170;
          continue;
        }
        /* a place behind and a little to the side of him; whoever is ahead swings wide and comes round */
        f.copy(S.vel).normalize();
        r.crossVectors(f, c.set(0, 1, 0)).normalize();
        /* the hunter is hunted: when he sits behind one of them, that one no longer thinks of the chase. It rolls, pulls across his nose as hard as it can, throws decoys,
           dives or climbs away, and the other one uses the time to get behind him */
        c.copy(s.p).sub(S.pos);
        const mine = c.dot(S.F) / (D || 1);
        /* one of his missiles is on its way to this one: decoys, and a hard turn so that it has to look at his side. Early enough it saves him, late it does not */
        const mi = Rx.M.find((m) => m.lit && m.tgt?.upd === s && m.p.distanceTo(s.p) < 2300);
        if (mi && s.mis !== mi) {
          s.mis = mi;
          s.df = 2.6;
          s.rv = 1;
          c.copy(mi.v).cross(b.set(0, 1, 0));
          s.dk = c.dot(s.v) > 0 ? 1 : -1;
          s.dy = s.p.y < 450 ? 0.5 : -0.35;
          if (Math.random() < (rage ? 0.85 : 0.6)) decoy(s, 6);
        }
        if (!(s.df > 0) && mine > 0.94 && D < 1700 && (s.dfc = (s.dfc ?? 0.7) - dt) < 0) {
          s.df = rnd(3, 6);
          s.dfc = rnd(0.5, 2);
          s.dk = Math.random() < 0.5 ? 1 : -1;
          s.dy = s.p.y < 500 ? rnd(0.1, 0.8) : rnd(-0.55, 0.75);
          Fj.say('chase', s.n ? ['fE6', ['fE6', 'fE7'], 'fE4', 'fE8'] : ['fE7', 'fE3', 'fE8', 'fE11'], 11, 0.8, { wait: 3 });
        }
        if (s.df > 0) {
          s.df -= dt;
          /* it reverses once in the middle: scissors */
          if (s.df < 1.6 && !s.rv) (s.rv = 1), (s.dk = -s.dk);
          if (s.df <= 0) s.rv = 0;
          f.copy(s.v).normalize();
          r.crossVectors(f, c.set(0, 1, 0)).normalize();
          s.want.copy(s.p).addScaledVector(f, 260).addScaledVector(r, s.dk * 760).add(c.set(0, 520 * s.dy, 0));
          s.want.y = Math.max(s.want.y, City.top(s.want.x, s.want.z) + 90);
          s.wv.copy(f).multiplyScalar(230);
          s.kp = 1.1;
          s.kd = 1.2;
          s.vmax = 255;
          s.burn = 1;
          s.look = 0;
          s.gunOn = 0;
          s.aim = '';
          s.ff = null;
          continue;
        }
        const back = 380 + 160 * Math.sin(Ic.t * 0.11 + k);
        if (!(Fj.hero && Hr.chase(s, k, dt, D))) {
        s.want.copy(S.pos).addScaledVector(f, -back).addScaledVector(r, k * 90).add(c.set(0, 40 + 60 * Math.sin(Ic.t * 0.23 + k * 2), 0));
        s.wv.copy(S.vel);
        s.ff = null;
        s.kp = 0.6;
        s.kd = 1.3;
        s.vmax = D > 2500 ? 330 : 210;
        s.burn = D > 900 ? 1 : 0;
        s.look = 1;
        }
        trick(s, k, dt, D, on, rage, s === A ? B : A);
        s.mt = (s.mt ?? rnd(4, 7)) - dt;
        if (s.mt < 0 && on > 0.9 && D > 480 && D < 4200 && inb < (rage ? 3 : 2) && !s.push?.length) {
          s.mt = rage ? rnd(6, 10) : rnd(10, 16);
          /* now and then two, one shortly after the other: the second comes when the decoys are gone */
          if (Math.random() < (rage ? 0.5 : 0.28)) s.mt = 0.8, (s.twice = !s.twice), !s.twice && (s.mt = rnd(8, 13));
          const sh = D < 1500 ? 1 : 0;
          sh ? (s.sbT = 1.5) : (s.bT = 1.6);
          launch(s, sh, me);
          if (Math.random() < 0.6) say(sh ? 'jH2' : 'jH1', { pri: 6, wait: 3 });
        }
        if (on > 0.93 && D < 4200) s.lk = s.mt < 3 ? 2 : D < 3000 ? 1 : 0;
        /* the gun: they use it whenever their nose is on him, in short bursts */
        s.gt2 = (s.gt2 ?? rnd(2, 4)) - dt;
        const gun = on > (D < 420 ? 0.965 : 0.982) && D < 1050 && s.gt2 < 0;
        s.gunOn = s.gt2 < 0.4 && D < 1300;
        s.aim = gun ? 'me' : '';
        if (s.gt2 < -1.5 || (s.gt2 < -0.5 && !gun)) s.gt2 = rage ? rnd(1.2, 3) : rnd(2.2, 4.8);
      }
      if (!A && !B) return;
      if (Ic.t > 6) {
        const low = S.pos.y < City.top(S.pos.x, S.pos.z) + 40 || S.pos.y < 160;
        Fj.say('hunt', Ic.t < 14 ? [['fE1', 'fE2'], ['fE1']] : low ? ['fE12', 'fE13', 'fC4', 'fE14'] : S.g > 7 ? ['fE4', 'fE3', 'fE11'] : ['fE2', 'fE5', 'fE9', 'fE10', 'fE14', 'fE3', ['fC3', 'fE3']], 13, 1, { pri: 4, wait: 3 });
      }
      if (Atc.mood === 'calm') Ic.peace();
    },
    scramble() {
      const near = !Fj.on && Db.near() < 15000 && (Ic.kind !== 'hunt' || Db.near() > 2500);
      if (near && !Ic.sent) {
        /* time enough to watch them roll out, or, when it burns, they stand on the runway already */
        if (Ic.wait > 20 ? Ic.t > 4 : Ic.t > Math.min(Ic.wait, 3)) return depart(Ic.wait < 20);
      }
      if (Ic.sent) {
        if (Ic.L.some((s) => s && !s.dead && !s.roll) && !Ic.L.some((s) => s && s.roll)) phase('climb');
        else if (!Ic.L.some((s) => s && !s.dead)) leave('gone');
        return;
      }
      if (Ic.t > Ic.wait) enter();
    },
    /* on two pillars of fire to where he is */
    climb(dt, A, B) {
      if (!A && !B) return;
      f.copy(S.vel).setY(0).normalize();
      r.crossVectors(f, a.set(0, 1, 0));
      if (!Ic.k) {
        Ic.k = 1;
        say(any(['dB7', 'dB8'], ['dB9', 'dB10']), { pri: 6, delay: 2 });
      }
      let n = 0;
      for (const s of [A, B]) {
        if (!s) continue;
        const k = s.n ? 1 : -1;
        s.want.copy(S.pos).addScaledVector(r, k * 90).addScaledVector(f, -1500 - s.n * 160);
        s.want.y = Math.max(S.pos.y + 160 + s.n * 25, 420);
        s.wv.copy(S.vel);
        s.ff = null;
        s.kp = 0.5;
        s.kd = 1.3;
        s.vmax = 430;
        s.burn = 1;
        s.look = 1;
        if (s.p.distanceTo(S.pos) < 2700) n++;
      }
      /* he is faster than they are: then they were somewhere nearer already */
      if (Ic.t > 42 && !n) return enter();
      if (n >= (A && B ? 2 : 1) || Ic.t > 70) {
        for (const s of [A, B]) if (s) s.vmax = 190;
        phase(Ic.kind === 'hunt' ? 'hunt' : Ic.kind === 'warn' ? 'loom' : 'join');
      }
    },
    /* one feels them before one sees them: a chirp in the warning receiver, a growl from behind, a shadow; then the first one slides over your head */
    loom(dt, A, B) {
      if (!A || !B) return phase('join');
      if (!Ic.k) {
        Ic.k = 1;
        Ic.chirp = 1;
        say(['iN1', 'iN1a'], { pri: 6 });
        A.zz = -2300;
      }
      /* the first one goes over your head faster than its own noise */
      const rel = Math.max(215, 372 - S.V);
      const mad = Ic.mood === 'mad';
      dash(A, 9, 36, dt, rel);
      B.burn = B.D > 700 ? 1 : 0;
      slot(B, -34, 5, 6, { n: 0.7, free: 12 });
      if (A.zz > -60 && Ic.k === 1) {
        Ic.k = 2;
        if (mad) say(['mZ1', any('mZ1a', 'mZ1b')], { pri: 8, delay: 0.9 });
        else say('iN2', { delay: 1.6 });
      }
      if (A.zz > 1500 || Ic.t > 26) {
        A.vmax = 200;
        A.burn = 0;
        A.idea = 'wide';
        A.side = 1;
        A.gx = 48;
        A.it = 13;
        A.il = 26;
        phase(mad ? 'strike' : 'join');
        Ic.said = 1;
      }
    },
    /* rage. One warning was all there was. One of them goes back and up, his radar stops sweeping and stares, two and a half seconds later the missile is on its way; the other
       one covers him from high behind. Then they change. In between one comes close with his gun. It ends when you are gone, or when you change your mind about the red face */
    strike(dt, A, B) {
      if (!A && !B) return;
      if (Ic.two && G.t > Ic.two) {
        Ic.two = 0;
        const X = Ic.sa ? B : A;
        if (X && S.alive) launch(X, 0, me);
      }
      if (Ic.mood !== 'mad') return phase('ask');
      if (!Ic.k) {
        Ic.k = 1;
        Ic.sn = 0;
        Ic.st = 0;
        Ic.sw = '';
        /* he has said it in the join as well, if he came to him in another mood */
        if (!Ic.said) (Ic.said = 1), say(['mZ1', any('mZ1a', 'mZ1b')], { pri: 8 });
      }
      const wait = Ic.sn ? 0 : 6.5;
      if (!Ic.sw && Ic.t > wait && Ic.st <= 0) {
        Ic.sn++;
        Ic.got = 0;
        /* they do it as they were taught: take the engines, two of them; then the tail, so that he can hardly steer; look at him for a moment; and then one of them says "finish" */
        const off = Jet.eng.filter((e) => !e.on || !e.p.userData.on).length;
        Ic.goal = off < 2 ? 'eng' : !Ic.tail ? 'tail' : 'end';
        /* sixty of a hundred times the gun, forty times a missile, well mixed */
        if (!Ic.bag?.length) Ic.bag = ['gun', 'msl', 'gun', 'msl', 'gun'].sort(() => Math.random() - 0.5);
        Ic.sw = Ic.goal === 'end' ? 'msl' : Ic.bag.pop();
        if (Ic.goal === 'tail') say(any(['zT1', 'zT1r'], ['zT2']), { pri: 7, wait: 5 });
        else if (Ic.goal === 'end') say(any(['zF1', 'zF1r'], ['zF2'], ['zF3', 'zF3r'], ['zF4']), { pri: 9, wait: 5 });
        else if (Ic.sn > 1) say(any(['zE1'], ['zE2', 'zE2r'], ['zE3']), { pri: 6, wait: 5 });
        /* who is far takes the missile, who is near the gun */
        const back = (s) => a.copy(s.p).sub(S.pos).dot(S.F);
        Ic.sa = !A ? 1 : !B ? 0 : Ic.sw === 'msl' ? (back(A) < back(B) ? 0 : 1) : Math.abs(back(A) + 190) < Math.abs(back(B) + 190) ? 0 : 1;
        Ic.st = 0;
        Ic.sl = 0;
        if (Ic.sn === 1) say(['mZ2', 'mZ11'], { pri: 7 });
        else if (Ic.sn === 3) say('mZ10', { pri: 6 });
      }
      const X = Ic.sa ? B : A,
        Y = Ic.sa ? A : B;
      if (Y) {
        slot(Y, 130 * Math.sin(Ic.t * 0.4), 90, -330, { free: 25 });
        Y.burn = Y.D > 420 ? 1 : 0;
        Y.vmax = 200;
        Y.gunOn = 0;
        Y.aim = '';
        Y.bay = 0;
      }
      if (!Ic.sw) {
        Ic.st -= dt;
        if (X) {
          slot(X, -120, 70, -900, { free: 30 });
          X.gunOn = 0;
          X.aim = '';
          X.bay = 0;
          X.lk = 1;
        }
        return;
      }
      if (!X) return void ((Ic.sw = ''), (Ic.st = 3));
      Ic.st += dt;
      if (Ic.sw === 'msl') {
        slot(X, Ic.sa ? 90 : -60, 80, -1650, { n: 0.3, bk: 0 });
        X.vmax = 190;
        X.burn = X.D > 900 ? 1 : 0;
        a.copy(S.pos).sub(X.p);
        const D = a.length(),
          on = a.dot(b.copy(X.v).normalize()) / (D || 1);
        if (!Ic.sl) {
          X.lk = 1;
          if (D > 800 && on > 0.9 && (a.dot(S.F) > D * 0.6 || Ic.st > 24)) Ic.sl = Ic.st;
        } else {
          const t = Ic.st - Ic.sl;
          X.lk = t < 9 ? 2 : 1;
          X.bay = t > 1.7 && t < 4.4;
          if (Ic.k === 1 && t > 0.1) (Ic.k = 2), Ic.goal !== 'end' && say(Ic.sa ? 'mZ3' : 'mZ4', { pri: 7, delay: 1 });
          if (Ic.k === 2 && t > 2.6) {
            Ic.k = 3;
            launch(X, 0, me);
            /* the last time two go out, one after the other */
            if (Ic.goal === 'end') Ic.two = G.t + 0.9;
            say(Ic.goal === 'end' ? any('zD1', 'zD2', 'zD3', 'zD4') : Ic.fired % 2 ? 'iX2' : 'mZ9', { pri: 8, delay: 1.2, wait: 3 });
            Ic.fired++;
          }
          if (Ic.k === 3 && t > 5 && !Rx.M.some((m) => m.tgt === me)) {
            if (S.alive && !Ic.got) say(any(['mZ6', 'mZ7'], ['zM1', 'zM1r'], ['zM2'], ['zM3']), { pri: 5, wait: 4 });
            else if (S.alive) after();
            Ic.k = 1;
            Ic.sw = '';
            Ic.st = Ic.goal === 'tail' && Ic.got ? rnd(9, 13) : rnd(4, 8);
          }
        }
      } else {
        slot(X, -22 + Math.min(12, Ic.st * 2), 9, -190, { n: 0.3, bk: 0 });
        X.vmax = 210;
        X.lk = 1;
        const near = X.D < 40 || Ic.st > 12;
        if (near && !Ic.sl) {
          Ic.sl = Ic.st;
          const L = Jet.eng.filter((e) => e.on && e.p.userData.on);
          Ic.te = L[(Math.random() * L.length) | 0] || Jet.eng[0];
          say('mZ5', { pri: 7 });
        }
        const t = Ic.sl ? Ic.st - Ic.sl : -1;
        X.gunOn = t > 0.4 && t < 6;
        /* he sees that it burns, and lets go of the trigger */
        X.aim = !Ic.got && ((t > 1.4 && t < 2.6) || (t > 3.4 && t < 5.2)) ? 'eng' : '';
        X.gunOn = X.gunOn && !Ic.got;
        if (t > 6.5) {
          X.gunOn = 0;
          X.aim = '';
          Ic.fired++;
          Ic.sw = '';
          Ic.st = Ic.goal === 'tail' && Ic.got ? rnd(9, 13) : rnd(3, 6);
          if (Ic.got && S.alive) after();
        }
      }
    },
    join(dt, A, B) {
      if (Ic.mood === 'mad' && Ic.kind === 'warn' && Ic.t > 4) return phase('strike');
      /* the other one is suddenly there, on your left, and looks at you */
      const lo = Ic.kind === 'warn';
      A && (lo && A.idea === 'wide' ? think(A, 1, dt) : slot(A, lo ? 52 : -46, 6, 4));
      B && slot(B, lo ? -34 : 50, lo ? 5 : 9, lo ? 14 : -8, { n: 0.7 });
      const n = [A, B].filter((s) => s && s.D < 60).length;
      if (n && !Ic.k) {
        Ic.k = 1;
        for (const s of [A, B]) if (s) s.burn = 0;
        say(Ic.kind === 'rescue' ? ['iR2', 'iR2r'] : Ic.kind === 'friend' ? ['iU1', 'iU1a'] : ['iJ1', any('iJ1a', 'iJ1b')]);
      }
      if ((A?.D ?? 0) < 60 && (B?.D ?? 0) < 40 && Ic.t > 9) phase({ rescue: 'lead', friend: 'along' }[Ic.kind] || 'look');
      if (Ic.t > 60) phase({ rescue: 'lead', friend: 'along' }[Ic.kind] || 'look');
    },
    /* one slides forward until its pilot can look into your cockpit */
    look(dt, A, B) {
      A && slot(A, -29, 3.8, 31, { n: 0.6 });
      B && think(B, 1, dt);
      if (Ic.t > 6 && !Ic.k && A && A.D < 18) {
        Ic.k = 1;
        rock(A);
        say(['iL1', any('iL1a', 'iL1b')]);
      }
      if (Ic.t > 15) phase('show');
    },
    /* muscles. Right in front of your eyes, first one, then the other: he rolls his belly towards you, the doors at the side snap open and the short missiles
       swing out on their rails, then the big doors in the belly with six more. He takes his time, so that you can count. The clock only runs while he is in place */
    show(dt, A, B) {
      if (!A && !B) return phase('ask');
      const st = (Ic.sh = Ic.k ? Ic.sh : 0);
      const act = (s, k, t0) => {
        if (!s) return true;
        const q = st - t0,
          on = q > -3 && q < 12.5;
        if (!on) {
          think(s, k, dt);
          return true;
        }
        stage(s, k * mix(17, 12.5, ss(0, 3, q)), 6.2, 36, { n: q > 0 ? 1 : 0.5 });
        s.burn = s.D > 260 ? 1 : 0;
        s.vmax = 200;
        const o = ss(0.4, 1.8, q) * ss(11.6, 10.3, q);
        s.xr = mix(s.xr, k * 1.15 * o, 1 - Math.exp(-dt * 5));
        s.sbay = q > 1.9 && q < 10.2;
        rail(s, ss(2.3, 3.0, q) * ss(9.8, 9.1, q));
        s.bay = q > 4.2 && q < 10.0;
        if (s.sbay && !s.sn1) (s.sn1 = 1), Snd.at('thud', s.p, G.cam.position, 0.9, 1.7);
        if (s.bay && !s.sn2) (s.sn2 = 1), Snd.at('thud', s.p, G.cam.position, 1.1, 1.2);
        if (q < 0) s.sn1 = s.sn2 = 0;
        /* he waits until he is really there */
        return q > -0.2 && q < 11 ? s.D < 13 : true;
      };
      if (!Ic.k) {
        Ic.k = 1;
        Ic.sh = -3;
      }
      const a1 = act(A, -1, 0),
        b1 = act(B, 1, 11.5);
      if ((a1 && b1) || Ic.t > 75) Ic.sh += dt;
      if (Ic.sh > 1.2 && Ic.k === 1) {
        Ic.k = 2;
        say(['iW1', any('iW1a', 'iW1b')], { pri: 6 });
      }
      if (Ic.sh > 13 && Ic.k === 2) {
        Ic.k = 3;
        say(['iW2', any('iW2a', 'iW2b')], { pri: 6 });
      }
      if (Ic.sh > 24.5 || Ic.t > 90) {
        for (const s of [A, B]) if (s) (s.bay = s.sbay = 0), rail(s, 0);
        phase(Ic.kind === 'friend' ? 'along' : 'ask');
        if (Ic.kind === 'friend') (Ic.t = 80), (Ic.k = 3);
      }
    },
    /* just for the view: they stay beside you, change places, show what they can do, and leave when their fuel runs low */
    along(dt, A, B) {
      A && think(A, -1, dt);
      B && think(B, 1, dt);
      const k = (Ic.t / 26) | 0;
      if (k > (Ic.k || 0)) {
        Ic.k = k;
        if (k === 1) say(['iU2', 'iU2r']);
        else if (k === 2) return void ((Ic.back = Ic.t), phase('show'));
        else if (k === 4) say('iU3');
        else if (A && k % 2) rock(A);
      }
      if (Ic.t > 200) {
        say('iU4');
        G.save('tk-dawn', '');
        leave('sent');
      }
    },
    /* the long part: question, wait, question. In between a fright now and then */
    ask(dt, A, B) {
      /* the longer it takes, the closer he stays */
      A && (Ic.t < 11 ? slot(A, -29 - Math.max(0, 4 - Ic.asks) * 3, 4, 29, { n: 0.7 }) : think(A, -1, dt));
      B && think(B, 1, dt);
      if (!Ic.k && Ic.t > 2) {
        Ic.k = 1;
        Ic.asks++;
        Ic.gap = rnd(24, 36) * (Ic.mood === 'mad' ? 0.62 : 1);
        const n = Ic.asks;
        say(['iA' + clamp(n, 1, 10), Ic.mood === 'mad' ? any('iM1', 'iM2', 'iM3', 'iM4', 'iM5', 'iM6') : any('iC1', 'iC2', 'iC3', 'iC4', 'iC5')].filter(Boolean));
        if (A && n % 2) rock(A);
        /* over there somebody wants it to end, and he does not give in */
        if (n === 6) say(['iV1', 'iV1r'], { delay: 9, wait: 24 });
        if (n === 9) say(['iV2', 'iV2r'], { delay: 9, wait: 24 });
        if (n === 4) say(any('iD1', ['iD2', 'iD3']), { delay: 10, wait: 24 });
      }
      if (Ic.t > Ic.gap) {
        if (Ic.asks >= (Ic.mood === 'mad' ? 4 : 10) && Ic.asks % 2 === 0 && Ic.fired < 3) phase('last');
        else phase(Ic.asks % 5 === 4 ? 'show' : Ic.asks % 6 === 1 ? 'head' : Ic.asks % 3 === 1 ? 'buzz' : Ic.asks % 3 === 2 ? 'trace' : 'ask');
      }
    },
    /* over your head at thirty metres with everything it has */
    buzz(dt, A, B) {
      A && think(A, -1, dt);
      if (!B) return phase('ask');
      if (Ic.t < 7) {
        slot(B, 14, 34, -420, { n: 0 });
        B.vmax = 90;
      } else {
        if (!Ic.k) {
          Ic.k = 1;
          B.burn = 1;
          Ic.zz = -420;
          B.vmax = 260;
        }
        Ic.zz += dt * mix(60, 190, ss(7, 10, Ic.t));
        slot(B, 7, 30, Math.min(Ic.zz, 900), { n: 0, kp: 1.2, kd: 2.4 });
        B.wv.addScaledVector(f, mix(60, 190, ss(7, 10, Ic.t)));
        B.p.distanceTo(S.pos) < 60 &&
          Ic.k === 1 &&
          ((Ic.k = 2), (S.shake = 1), (S.w.x += 0.05), (S.w.z += rn() * 0.12), say(any('iB1', 'iB2'), { delay: 0.9 }));
        if (Ic.zz > 620 || Ic.t > 17) {
          B.burn = 0;
          B.vmax = 170;
          phase('ask');
        }
      }
    },
    /* the old signal for one who does not listen: he crosses in front of your nose from left to right, close, burners lit, decoys falling, and you fly through his wash */
    head(dt, A, B) {
      B && think(B, 1, dt);
      if (!A) return phase('ask');
      const q = ss(6, 9.5, Ic.t);
      slot(A, mix(-95, 130, q), 9 + 16 * Math.sin(Math.PI * q), mix(70, 125, Math.sin(Math.PI * q)), { n: 0.2, free: 0, kp: 0.9, kd: 1.9 });
      A.burn = Ic.t > 6 && Ic.t < 10 ? 1 : 0;
      A.vmax = 220;
      if (Ic.t > 6.6 && !Ic.k) {
        Ic.k = 1;
        drop(A, 5, 0.14);
        say(any('iB1', 'iY2'), { delay: 1.8 });
      }
      if (Ic.t > 12.5) {
        A.vmax = 170;
        phase('ask');
      }
    },
    /* a burst across the bow: far enough to miss, near enough to hear */
    trace(dt, A, B) {
      B && think(B, 1, dt);
      if (!A) return phase('ask');
      slot(A, -52, 10, -24, { n: 0.4 });
      if (Ic.t > 5 && !Ic.k) {
        Ic.k = 1;
        say('iT1');
      }
      const on = (Ic.t > 7.5 && Ic.t < 8.3) || (Ic.t > 9.3 && Ic.t < 10.2);
      A.aim = on ? 'bow' : '';
      A.gunOn = Ic.t > 7 && Ic.t < 10.5;
      if (Ic.t > 11 && Ic.k === 1) {
        Ic.k = 2;
        say(any('iT1a', 'iT1b'));
      }
      if (Ic.t > 14) phase('ask');
    },
    /* it is said once more, they drop back, and then */
    last(dt, A, B) {
      if (!Ic.k) {
        Ic.k = 1;
        Ic.way = Math.random() < 0.6 ? 'gun' : 'missile';
        say(['iF1', 'iF2']);
      }
      const T = Ic.way === 'gun' ? [-30, 16, -240] : [-60, 70, -2350];
      A && slot(A, T[0], T[1], T[2], { n: 0.4, bk: 0 });
      B && slot(B, 120, 40, -200);
      if (A) A.vmax = 150;
      if (A && Ic.way === 'missile') A.lk = Ic.t > 19 ? 2 : Ic.t > 9 ? 1 : 0;
      if (Ic.t > (Ic.way === 'gun' ? 11 : 24)) phase(Ic.way);
    },
    gun(dt, A) {
      if (!A) return phase('ask');
      slot(A, -22 + Math.min(12, Ic.t * 3), 9, -190, { n: 0.3, bk: 0 });
      if (!Ic.k) {
        Ic.k = 1;
        const L = Jet.eng.filter((e) => e.on && e.p.userData.on);
        Ic.te = L[(Math.random() * L.length) | 0];
        for (const e of Jet.eng) e.hits = 0;
        say('iG1', { pri: 7 });
        G.save('tk-dawn', 'shot');
        Nw.tell?.('ic3', '[[战斗机开火]]：波音 747 一台发动机被击中，仍在飞行', '[[Shots fired]]: one engine of the Boeing 747 is hit, it is still flying', 1);
      }
      A.gunOn = Ic.t > 1.5 && Ic.t < 7;
      A.aim = (Ic.t > 2.6 && Ic.t < 3.5) || (Ic.t > 4.6 && Ic.t < 5.8) ? 'eng' : '';
      if (Ic.t > 7.5) {
        A.gunOn = 0;
        A.aim = '';
        Ic.fired++;
        if (Ic.engs) {
          say(['iG2', Ic.mood === 'mad' ? 'iG2a' : 'iG2b']);
          /* that was enough: from now on they bring it home */
          Ic.kind = 'rescue';
          Ic.coolR = 60;
          phase('lead');
        } else phase('ask');
      }
    },
    missile(dt, A, B) {
      if (!A) return phase('ask');
      slot(A, -60, 60, -2300, { n: 0.3, bk: 0 });
      B && slot(B, 160, 60, -300);
      if (!Ic.k) {
        Ic.k = 1;
        say('iX1', { pri: 7 });
      }
      A.lk = Ic.t < 6 ? 2 : 1;
      A.bay = Ic.t > 1.2 && Ic.t < 4;
      if (Ic.t > 1.9 && Ic.k === 1) {
        Ic.k = 2;
        launch(A, 0, me);
        say('iX2', { pri: 8, delay: 1.1 });
      }
      if (Ic.t > 5 && !Rx.M.some((m) => m.own === A.own)) {
        Ic.fired++;
        if (S.alive) {
          say(['iX3', any('iX3a', 'iX3b')]);
          phase('ask');
          Ic.asks = 7;
        }
      }
    },
    /* the way home */
    lead(dt, A, B) {
      const W = guide(dt);
      B && think(B, 1, dt);
      if (A && W) {
        a.copy(W).sub(S.pos);
        const D = a.length();
        a.normalize();
        /* always in sight ahead, a little to the left, turning into the way first */
        slot(A, -20, 12, 95, { bk: 0.2 });
        f.copy(S.vel).normalize();
        b.copy(a).setY(clamp(a.y, -0.12, 0.08)).normalize();
        const an = clamp(f.x * b.z - f.z * b.x, -1, 1);
        r.crossVectors(f, c.set(0, 1, 0)).normalize();
        A.want.addScaledVector(r, an * 46).addScaledVector(c.set(0, 1, 0), clamp((W.y - S.pos.y) * 0.05, -22, 14));
        A.xr = mix(A.xr, clamp(an * 0.5, -0.5, 0.5), 1 - Math.exp(-dt * 1.5));
        void D;
      }
      if (!Ic.k && Ic.t > 1) {
        Ic.k = 1;
        A && rock(A);
        say(['iG3', 'iG3r']);
        Ic.gt = 22;
      }
      Ic.gt -= dt;
      if (Ic.gt < 0 && W) {
        Ic.gt = rnd(26, 38);
        f.copy(S.vel).normalize();
        a.copy(W).sub(S.pos).normalize();
        const x = f.x * a.z - f.z * a.x,
          dot = f.x * a.x + f.z * a.z;
        say(Ic.fin ? any('iG7', 'iG8') : dot < 0.86 || Math.abs(x) > 0.35 ? (x > 0 ? 'iGR' : 'iGL') : S.pos.y > W.y + 260 ? 'iG5' : S.pos.y < W.y - 120 ? 'iG4' : any('iG6', 'iG9'));
      }
      if (S.gnd && S.V < 60) {
        say(['iZ1', 'iZ1r']);
        Nw.tell?.('ic5', '[[两架 F-22 护送受损的波音 747 安全落地]]', '[[Two F-22s lead a damaged Boeing 747 safely home]]', 1);
        leave('home');
      }
    },
    /* wings rocked, burners lit, a few decoys as a salute, and up they go */
    bye(dt, A, B) {
      A && slot(A, -46, 5, 18);
      B && slot(B, 52, 8, 6);
      if (!Ic.k) {
        Ic.k = 1;
        G.save('tk-dawn', 'calm');
        Nw.tell?.('ic4', '虚惊一场：波音 747 恢复平稳飞行，战斗机摇翅膀告别', 'All is well: the Boeing 747 flies calmly again, the fighters rock their wings and leave', 1);
        say(['iE1', Ic.mood === 'mad' ? 'iE1m' : any('iE1a', 'iE1b')]);
        A && rock(A, 4);
        B && rock(B, 4);
      }
      if (Ic.t > 11) leave('calm');
    },
    out(dt, A, B) {
      for (const [s, k] of [[A, -1], [B, 1]]) {
        if (!s) continue;
        s.busy = 'out';
        s.xr = 0;
        s.bay = s.sbay = s.gunOn = 0;
        s.aim = '';
        if (Ic.t < 0.1 || !s.od) {
          f.copy(s.v).normalize();
          r.crossVectors(f, a.set(0, 1, 0)).normalize();
          s.od = f.clone().multiplyScalar(0.55).addScaledVector(r, k * 0.75).add(a.set(0, 0.62, 0)).normalize();
          if (Ic.how !== 'crash') s.sal = 0.9;
        }
        if (s.sal && (s.sal -= dt) <= 0) {
          s.sal = 0;
          drop(s, 6, 0.16);
        }
        s.burn = 1;
        s.vmax = 320;
        s.wv.copy(s.od).multiplyScalar(330);
        s.want.copy(s.p).addScaledVector(s.od, 500);
        s.ff = null;
        if (Ic.t > 22 || s.p.distanceTo(S.pos) > 9000) {
          s.ac.g.visible = false;
          for (const t of s.tip) if (t) t.live = 0;
          Ic.L[s.n] = null;
        }
      }
      if (!Ic.L.some((s) => s)) {
        Ic.ph = '';
        Ic.cool = 420;
        Ic.coolR = 240;
        Ic.heat = 0;
        for (const e of Jet.eng) e.hits = 0;
      }
    },
  };

  /* ================= the key F: decoys of the 747 =================
     two flat boxes under the tail end of the hull. A lid slides aft, a plate with twelve cells comes down on two rods, fires, goes back */
  const box = (Ic.box = { x: 1.5, y: 0, z: 13.5, a: 0, n: 0, go: 0 });
  box.make = () => {
    const s = box.z + 33,
      th = 2.72,
      q = Jet.sect(s, th),
      h = new Hd.Hard(),
      R = (box.rig = new Hd.Rig(40));
    box.x = Math.abs(q[0]);
    box.y = q[1];
    const B = { body: R.bone(), lid: R.bone(), pl: R.bone() };
    for (let i = 0; i < 6; i++) B['c' + i] = R.bone();
    box.B = B;
    for (const sd of [1, -1]) {
      h.sx = sd;
      const x = box.x,
        y = box.y;
      h.b = 0;
      /* a shallow fairing with a slot in it */
      h.mat('belly');
      const P = (u, v) => {
        const e = (1 - Math.abs(u) ** 3.2) * (1 - Math.abs(v) ** 3.2);
        return [x + v * 0.34, y + 0.1 - 0.22 * Math.max(0, e) ** 0.55 + 0.05 * v, box.z + u * 0.95];
      };
      const n = 14;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 8; j++) {
          const u0 = -1 + (2 * i) / n,
            u1 = -1 + (2 * (i + 1)) / n,
            v0 = -1 + (2 * j) / 8,
            v1 = -1 + (2 * (j + 1)) / 8;
          if (i > 2 && i < 11 && j > 1 && j < 6) continue;
          h.face([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]);
        }
      const yb = P(0, 0)[1];
      h.mat('black').block([x, yb + 0.16, box.z], [0.17, 0, 0], [0, 0.01, 0], [0, 0, 0.54]);
      for (const e of [-0.17, 0.17]) h.mat('aluD').block([x + e, yb + 0.085, box.z], [0.006, 0, 0], [0, 0.08, 0], [0, 0, 0.54]);
      for (const e of [-0.54, 0.54]) h.mat('aluD').block([x, yb + 0.085, box.z + e], [0.17, 0, 0], [0, 0.08, 0], [0, 0, 0.006]);
      h.b = B.lid;
      h.mat('belly').block([x, yb + 0.006, box.z], [0.168, 0, 0], [0, 0.006, 0], [0, 0, 0.538]);
      h.b = B.pl;
      h.mat('aluD').block([x, yb + 0.1, box.z], [0.15, 0, 0], [0, 0.05, 0], [0, 0, 0.5]);
      for (const e of [-0.3, 0.3]) h.mat('chrome').cyl([x, yb + 0.14, box.z + e], [x, yb + 0.34, box.z + e], 0.016, 8);
      for (let i = 0; i < 6; i++)
        for (const e of [-0.072, 0.072]) {
          const c = [x + e, yb + 0.05, box.z - 0.4 + i * 0.16];
          h.b = B.pl;
          h.mat('dark').rev(c, [c[0], c[1] - 0.02, c[2]], [[0, 0.058], [0.016, 0.058], [0.016, 0.049], [0, 0.049]], 16);
          h.mat('black').rev([c[0], c[1] + 0.001, c[2]], [c[0], c[1] - 0.02, c[2]], [[0.001, 0.05], [0.001, 0]], 14);
          h.b = B['c' + i];
          h.mat([0.5, 0.1, 0.05, 0.4, 0.1]).rev(c, [c[0], c[1] - 0.02, c[2]], [[0, 0.048], [0.01, 0.046], [0.01, 0]], 14);
        }
    }
    h.sx = 1;
    const m = (box.m = R.mesh(h.geo(true), Hd.mat(), [0, box.y, box.z], 3));
    m.userData.fz = m.userData.hd = 1;
    Jet.root.add(m);
  };
  const BM = new THREE.Matrix4();
  box.step = (dt) => {
    if (!box.go && !box.a) return;
    const w = box.a;
    box.a = clamp(box.a + (box.go ? dt / 0.6 : -dt / 1.1), 0, 1);
    if (!w && box.a) Snd.servo?.(0.5, 900, 0.05);
    if (box.go && box.a >= 1 && box.fire) {
      Snd.at('thud', S.pos, G.cam.position, 0.5, 2.6);
      box.fire();
      box.fire = null;
    }
    if (box.end && (box.end -= dt) <= 0) {
      box.end = 0;
      box.go = 0;
    }
    if (!box.a) box.n = 0;
    const l = ss(0, 0.5, box.a),
      p = ss(0.4, 1, box.a),
      R = box.rig,
      B = box.B;
    R.set(B.lid, BM.makeTranslation(0, 0.012 * ss(0, 0.08, box.a) * 0 - 0.006 * l, 1.02 * l));
    R.set(B.pl, BM.makeTranslation(0, -0.2 * p, 0));
    for (let i = 0; i < 6; i++) R.set(B['c' + i], i < box.n ? BM.makeScale(0, 0, 0) : BM.makeTranslation(0, -0.2 * p, 0));
    R.update();
  };
  /* ---------- */
  Ic.flare = () => {
    if (!S.alive || Ic.fl <= 0 || Ic.ft > G.t - 1.2) return false;
    Ic.ft = G.t;
    Ic.fl--;
    const s = { p: S.pos, v: S.vel, q: S.q };
    const D = Ic.box;
    D.go = 1;
    D.n = 0;
    D.fire = () =>
      Rx.flares(() => (S.alive ? s : null), 8, { far: D.x, y: D.y - 0.2, z: D.z - 0.3, sp: 42, gap: 0.12, own: 'me', each: (i) => (D.n = ((i - 1) % 6) + 1), end: () => (D.end = 0.7) });
    Snd.click();
    /* whoever sits next to you has something to say about that */
    if (!Rx.M.length && Atc.on && Math.random() < 0.5) say(Ic.L.some((x) => x) ? 'iO31' : any('iK1', 'iK2', 'iK3'), { delay: 1.2, wait: 4 });
    return true;
  };

  /* ================= every picture ================= */
  /* both aircraft are built while the game loads, so that nothing has to be made when they come */
  Ic.prep = () => {
    for (const n of [0, 1]) {
      const s = ((Ic.pool ??= [])[n] = { ac: Rp.make(), n });
      G.scene.add(s.ac.g);
    }
    box.make();
  };
  /* ---------- what they did is kept for the last twenty seconds, so that a replay shows them again: who came how close, whose missile it was, and the blow itself */
  const RC = [],
    EV = [];
  const keep = () => {
    if (!Ic.L.some((s) => s) && !Rx.M.length) return;
    RC.push({
      t: G.t,
      L: [0, 1].map((k) => {
        const s = Ic.L[k];
        return s && !s.dead ? { p: s.p.clone(), q: s.q.clone(), v: s.v.clone(), ab: s.ab, g: s.g, V: s.V, st: { ...s.st } } : null;
      }),
      M: Rx.M.map((m) => ({ id: m.sd, k: m.k, p: m.p.clone(), q: m.q.clone(), v: m.v.clone(), lit: m.lit && m.t - m.fall < m.burn })),
    });
    while (RC.length && RC[0].t < G.t - 20) RC.shift();
    while (EV.length && EV[0].t < G.t - 20) EV.shift();
  };
  Ic.note = (o) => EV.push({ t: G.t, ...o });
  const playBack = (dt, at) => {
    Ic.th = 0;
    if (!RC.length && !EV.length) return;
    if (!Ic.pb) {
      Rx.clear();
      for (const s of Ic.L) if (s) s.ac.g.visible = false;
      Ic.L.length = 0;
      Ic.ph = '';
      Ic.pb = { at, tr: {} };
    }
    const P = Ic.pb,
      back = at < P.at - 0.05;
    Ic.dt = dt;
    let i = RC.length - 1;
    while (i > 0 && RC[i].t > at) i--;
    const A = RC[i],
      B = RC[Math.min(RC.length - 1, i + 1)],
      k = A && B && B.t > A.t ? clamp((at - A.t) / (B.t - A.t), 0, 1) : 0,
      on = A && at >= A.t - 0.1 && at < RC.at(-1).t + 0.1;
    for (const n of [0, 1]) {
      /* one that is already breaking up goes on falling by itself */
      if (Ic.L[n]?.dead) {
        if (!back) {
          fall(Ic.L[n], dt);
          continue;
        }
        Ic.L[n].ac.g.visible = false;
        if (Ic.L[n].tr) Ic.L[n].tr.live = 0;
        Ic.L[n] = null;
      }
      const a0 = on && A.L[n],
        b0 = (on && B.L[n]) || a0;
      if (!a0) {
        if (Ic.L[n]) (Ic.L[n].ac.g.visible = false), (Ic.L[n] = null);
        continue;
      }
      const s = Ic.L[n] || born(n, a0.p.x, a0.p.y, a0.p.z, a0.v);
      s.p.copy(a0.p).lerp(b0.p, k);
      s.q.copy(a0.q).slerp(b0.q, k);
      s.v.copy(a0.v);
      s.ab = a0.ab;
      s.g = a0.g;
      s.V = a0.V;
      s.st = a0.st;
    }
    if (back) {
      Rx.clear();
      P.tr = {};
    }
    for (const m of Rx.pool) m.visible = false;
    if (on)
      for (const m of A.M) {
        const q = B.M.find((x) => x.id === m.id) || m,
          o = Rx.pool.find((x) => !x.visible && x.userData.k === m.k);
        if (!o) continue;
        o.visible = true;
        o.position.copy(m.p).lerp(q.p, k);
        o.quaternion.copy(m.q);
        if (m.lit) {
          a.set(0, 0, 1).applyQuaternion(m.q);
          b.copy(o.position).addScaledVector(a, m.k ? 1.5 : 1.82);
          (Rx.also ??= []).push([b.clone(), a.clone(), m.k ? 0.055 : 0.075, m.id]);
          P.tr[m.id] ??= Rx.trail(1, { life: 9, w: 0.32, gr: 0.72, a: 1.5, step: 7.5, swirl: 0.9, thin: 0.62, in: 0.02 });
          Rx.lay(P.tr[m.id], b, 1, null);
        } else if (P.tr[m.id]) P.tr[m.id].live = 0;
      }
    for (const e of EV)
      if (P.at < e.t && at >= e.t && at < e.t + 1.5) {
        if (e.k === 'blast') Rx.blast(e.p, e.v, e.sz);
        else if (e.k === 'crash') {
          const s = Ic.L[e.n] || born(e.n, e.p.x, e.p.y, e.p.z, e.v);
          s.p.copy(e.p);
          s.q.copy(e.q);
          s.v.copy(e.v);
          crash(s);
          s.w.copy(e.w);
        } else if (e.k === 'wreck' && S.alive) S.wreckNow(e.p.clone(), e.n.clone(), e.E, 'air');
        else if (e.k === 'lose' && S.alive) S.lose(e.w, e.p.clone(), e.n.clone(), S.vel.clone());
      }
    P.at = at;
  };
  /* he wants to see them now */
  Ic.call = () => {
    if (!S.alive || S.gnd) return;
    if (Ic.ph && Ic.ph !== 'out') return leave('sent');
    if (Ic.L.some((s) => s)) return;
    come(Jet.eng.some((e) => !e.on || !e.p.userData.on) || S.bad ? 'rescue' : Atc.mood === 'calm' ? 'friend' : 'warn', 1);
  };
  /* who looks at us: nobody, a radar that sweeps, one that has stopped and stares, a missile */
  const threat = (dt) => {
    let th = 0;
    if (S.alive && !Fj.dead) {
      if (Ic.ph) for (const s of Ic.L) if (s && !s.dead) th = Math.max(th, s.lk || 0);
      if (Ic.chirp > 0) (Ic.chirp -= dt * 0.28), (th = Math.max(th, 1));
      if (Ic.inb) th = 3;
    }
    /* a lock that flickers would only be noise */
    if (th >= (Ic.th || 0)) (Ic.th = th), (Ic.tht = 0.45);
    else if ((Ic.tht -= dt) < 0) Ic.th = th;
  };
  Ic.step = (dt, playing, rep, at = 0) => {
    Ic.mood = Atc.mood || 'normal';
    if (rep) return playBack(dt, at);
    if (Ic.pb) Ic.pb = null;
    Ic.dt = dt;
    box.step(dt);
    if (dt > 0) {
      Ic.cool -= dt;
      Ic.coolR = (Ic.coolR || 0) - dt;
      /* decoys come back slowly */
      Ic.fr = (Ic.fr || 0) + dt;
      if (Ic.fr > 25) {
        Ic.fr = 0;
        Ic.fl = Math.min(6, Ic.fl + 1);
      }
    }
    me.p.copy(S.pos);
    me.v.copy(S.vel);
    me.snap = 0;
    if (!Fj.on && Ic.ph === 'strike') {
      const t = mark(Ic.goal || 'eng');
      if (t) me.p.set(t.x, t.y, t.z).applyQuaternion(S.q).add(S.pos);
      me.snap = 1;
    }
    /* what happened last time is not forgotten */
    if (Fj.on) playing = false;
    if (playing && dt > 0 && !Ic.hi && !S.gnd && (Ic.age = (Ic.age || 0) + dt) > 38) {
      Ic.hi = 1;
      const w = G.load('tk-dawn', '');
      if (w && Ic.on && !Ic.ph) say(w === 'shot' ? 'iQ3' : any('iQ1', 'iQ2'), { pri: 3 });
      G.save('tk-dawn', '');
    }
    if (playing && dt > 0 && S.alive && Ic.on && !Ic.ph) {
      wild(dt);
      if (!Ic.ph && Ic.mood !== 'calm') need(dt);
    }
    if (dt > 0) gossip(dt);
    if (Ic.ph && dt > 0) {
      Ic.t += dt;
      const [A, B] = [0, 1].map((k) => (Ic.L[k] && !Ic.L[k].dead ? Ic.L[k] : null));
      if (!S.alive && Ic.ph !== 'out') leave('crash');
      if (Ic.ph !== 'scramble' && Ic.ph !== 'out' && !A && !B) leave('gone');
      /* he touched a building while they are watching */
      if (!Fj.on && (A || B) && S.alive && Bd.L.length > (Ic.nb ?? 0) && S.pos.y < 330 && (Ic.hb || 0) < G.t) {
        Ic.hb = G.t + 40;
        say(any(['iO28', 'iO29'], ['iO26', 'iO27']), { pri: 5, wait: 5 });
      }
      Ic.nb = Bd.L.length;
      watchHim(dt);
      if (S.alive && Ic.ph !== 'out') steady(dt);
      if (Ic.kind === 'warn' && Ic.calm > (Ic.mood === 'mad' ? 40 : 16) && ['ask', 'buzz', 'trace', 'last', 'show', 'head'].includes(Ic.ph) && !Rx.M.length) phase('bye');
      if (Ic.mood === 'mad' && Ic.kind === 'warn' && ['look', 'show', 'ask', 'buzz', 'head', 'trace', 'last', 'bye'].includes(Ic.ph)) phase('strike');
      if (S.gnd && S.V < 40 && Ic.kind === 'warn' && Ic.ph !== 'out') leave('home');
      for (const s of Ic.L) if (s) s.lk = 0;
      PH[Ic.ph]?.(dt, A, B);
      for (const s of Ic.L) {
        if (!s) continue;
        if (s.dead) {
          fall(s, dt);
          continue;
        }
        /* in Zero's hands */
        if (s.held || s.air) continue;
        if (s.rk > 0) {
          s.rk -= dt;
          s.xr = Math.sin(((s.rkT - s.rk) / 1.15) * TAU) * 0.62 * ss(0, 0.4, s.rk);
          if (s.rk <= 0) s.xr = 0;
        }
        if (s.roll) {
          Db.roll(s, dt);
          continue;
        }
        fly(s, dt);
        rails(s, dt);
        doors(s, dt);
        touch(s);
        /* the gun sits in the right shoulder */
        if (s.aim) {
          a.set(1.72, 0.32, -2.4).applyQuaternion(s.q).add(s.p);
          if (s.aim === 'bow') b.copy(S.pos).addScaledVector(S.F, 62).add(c.set(0, 6, 0));
          else if (s.aim === 'me') {
            /* the further, the wider the stream */
            const w = 3 + S.pos.distanceTo(a) * 0.006;
            b.copy(S.pos).add(c.set(rn() * w, rn() * w, rn() * w));
          }
          else {
            const e = (Ic.ph === 'strike' && mark(Ic.goal)) || Ic.te || Jet.eng[0];
            b.set(e.x, e.y, e.z).applyQuaternion(S.q).add(S.pos);
          }
          const D = b.distanceTo(a);
          b.addScaledVector(d.copy(S.vel).sub(s.v), D / 1000).sub(a).normalize();
          b.y += (4.9 * D) / 1e6;
          Rx.gun(s.gun, true, a, b.normalize(), s.v, dt, { hit: s.aim === 'eng' ? round : s.aim === 'me' ? roundJ : null });
        } else if (s.gun.sp) Rx.gun(s.gun, false, a, b, s.v, dt);
        /* a missile that lost its way may take one of them: then it is their turn to throw decoys */
        if (Rx.M.some((m) => m.lit && m.tgt === s.tg)) {
          if (!s.fq || s.fq < G.t - 1.6) {
            s.fq = G.t;
            decoy(s, 6);
          }
        }
        (s.tg ??= { p: s.p, v: s.v, own: s.own, hit: (p, v, w) => w === 'target' && crash(s, p, v) }).p = s.p;
        s.tg.v = s.v;
      }
    }
    if (dt > 0 && Rx.M.length) {
      for (const own of ['me', 'f0', 'f1']) Rx.lure(own, dt * (own === 'me' ? 2.4 : 5));
      /* fooled, with nothing left to see: now and then it finds the next hot thing */
      Ic.inb = null;
      let q = 1e9;
      for (const m of Rx.M)
        if (m.tgt === me && !m.aim && !m.lost && m.lit) {
          const D = m.p.distanceTo(S.pos);
          if (D < q && D < (Fj.on ? 3000 : 1e9)) (q = D), (Ic.inb = m);
        }
    } else Ic.inb = null;
    if (dt > 0) threat(dt);
    if (dt > 0 && !Fj.on) keep();
  };
  Ic.show = (dt) => {
    Fx.esc = Ic.L.length ? [0, 1].map((k) => (Ic.L[k] && !Ic.L[k].dead && Ic.L[k].ac.near.visible ? Ic.L[k].ac.g.matrixWorld : null)) : null;
    for (const s of Ic.L) if (s && !s.dead) show(s, dt);
    if (Fj.on && Fj.s && !Fj.dead && !Fj.hero) {
      show(Fj.s, dt);
      Rp.sit(Fj.view === 1, dt, Fj.s);
      if (Fj.view === 1) Rp.headless(Fj.ac);
      else if (Fj.oh) Rp.headless(Fj.ac), (Fj.ac.dirty = true);
      Fj.oh = Fj.view === 1;
    }
    if (Fj.hero && !Hr.dead) Hr.mist();
    Rp.uRe && (Rp.uRe.value = G.expo);
    Rp.U.uRb.value = Math.max(Fj.on && Fj.s ? Math.max(Fj.s.ab, Fj.flt.eng > 0 ? 0.03 : 0.1 + 0.3 * S.thr) : 0.16, ...Ic.L.map((s) => (s && !s.dead ? s.ab : 0)));
    Rp.U.uRn.value = ss(0.25, 0.8, G.u.uNt.value) * (1.2 / Math.max(G.expo, 0.05));
    Ic.sound?.(dt);
  };
  Ic.reset = () => {
    Db.reset();
    Ic.sent = 0;
    for (const s of Ic.L) if (s) s.ac.g.visible = false;
    Ic.L.length = 0;
    Ic.ph = '';
    told.clear();
    Ic.heat = 0;
    Ic.plea = Ic.hi = Ic.age = Ic.chirp = 0;
    Ic.nd = 0;
    Ic.cool = 25;
    Ic.coolR = 0;
    Ic.fl = 6;
    Ic.seen = 0;
    Ic.sb = Ic.hb = Ic.said = Ic.th = 0;
    Ic.fm = null;
    Ic.fs0 = Ic.fs1 = 0;
    Ic.swap = false;
    Ic.why = 0;
    Ic.pb = null;
    RC.length = EV.length = 0;
    Ic.fd = null;
    Ic.inb = null;
    Ic.ft = -9;
    box.go = box.end = 0;
    box.fire = null;
    if (box.a) {
      box.a = 1e-4;
      box.step(1);
    }
    Rx.clear();
  };

  /* ================= sound =================
     four layers for each: a rumble one feels, a roar, the crackle of a burner - many tiny shocks, steep in front and slow behind -, and the whine of the fans from ahead */
  let sn = null;
  const build = () => {
    const bus = Snd.bus();
    if (!bus) return null;
    const { ac: A, mas } = bus,
      R = A.sampleRate,
      mk = (sec, fn) => {
        const bf = A.createBuffer(1, (R * sec) | 0, R);
        fn(bf.getChannelData(0));
        return bf;
      };
    const no = mk(3.1, (q) => {
        let l = 0;
        for (let i = 0; i < q.length; i++) {
          l = l * 0.985 + rn() * 0.3;
          q[i] = l * 0.9 + rn() * 0.5;
        }
      }),
      /* crackle: the pressure of a jet this loud does not swing evenly, it jumps up and falls back slowly. Thousands of small steps of very different height, in bursts:
         that is the sound of torn cloth */
      cr = mk(4.3, (q) => {
        let e = 0,
          bu = 0.5,
          bt = 0;
        for (let i = 0; i < q.length; i++) {
          if (--bt < 0) {
            bt = R * (0.006 + 0.05 * Math.random());
            bu = 0.25 + 0.95 * Math.random() ** 1.6;
          }
          if (Math.random() < 0.02 * (48000 / R) * bu) e += (0.12 + Math.random() ** 4 * 1.5) * bu;
          q[i] = Math.tanh(e * 1.25) - 0.17;
          e *= 1 - 0.035 * (48000 / R);
        }
      }),
      gn = mk(0.5, (q) => {
        const n = R / 100;
        for (let i = 0; i < q.length; i++) {
          const p = (i % n) / n;
          q[i] = (Math.exp(-p * 9) * (rn() * 1.8 + 0.4) + Math.sin(p * TAU) * 0.35) * 0.9;
        }
      });
    const loop = (bf, type, fr, q) => {
      const s = A.createBufferSource(),
        fl = A.createBiquadFilter(),
        g = A.createGain();
      s.buffer = bf;
      s.loop = true;
      fl.type = type;
      fl.frequency.value = fr;
      fl.Q.value = q;
      g.gain.value = 0;
      s.connect(fl).connect(g);
      s.start(0, Math.random());
      return { g: g.gain, f: fl.frequency, r: s.playbackRate, o: g };
    };
    /* the walls of a street answer: first single slaps, then a rolling tail that gets duller */
    const ir = A.createBuffer(2, (R * 2.6) | 0, R);
    for (let ch = 0; ch < 2; ch++) {
      const q = ir.getChannelData(ch);
      let l = 0;
      for (let i = 0; i < q.length; i++) {
        const t = i / R;
        l += (rn() - l) * clamp(0.75 * Math.exp(-t * 1.6), 0.05, 1);
        q[i] = l * 0.05 * Math.exp(-t * 2.3) * ss(0, 0.05, t);
      }
      for (let k = 0; k < 11; k++) {
        const i0 = ((0.035 + 0.62 * Math.random() ** 1.5) * R) | 0,
          v = (0.5 * (0.4 + Math.random()) * (1 - i0 / R)) * (Math.random() < 0.5 ? -1 : 1);
        for (let i = 0; i < 90; i++) q[i0 + i] += v * Math.exp(-i / 16) * (0.6 + 0.4 * rn());
      }
    }
    const wet = A.createGain(),
      cv = A.createConvolver(),
      wl = A.createBiquadFilter();
    cv.normalize = true;
    cv.buffer = ir;
    wl.type = 'lowpass';
    wl.frequency.value = 3400;
    wet.gain.value = 0;
    wet.connect(cv).connect(wl).connect(mas);
    /* so loud that the ear itself, and every microphone, bends */
    const crv = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) {
      const x = (i / 512 - 1) * 1.6;
      crv[i] = Math.tanh(x * 1.15) * 0.98;
    }
    const V = [0, 1, 2].map(() => {
      const L = {
          sub: loop(no, 'lowpass', 52, 1.1),
          rum: loop(no, 'lowpass', 120, 0.7),
          roar: loop(no, 'bandpass', 420, 0.5),
          hi: loop(no, 'highpass', 1500, 0.3),
          cr: loop(cr, 'highpass', 130, 0.4),
          wh: loop(no, 'bandpass', 2700, 14),
          w2: loop(no, 'bandpass', 4100, 22),
          air_: loop(no, 'bandpass', 900, 0.8),
          gun: loop(gn, 'lowpass', 3800, 0.5),
        },
        sum = A.createGain(),
        sh = A.createWaveShaper(),
        /* the same sound a moment later from the ground: both together make the sweep that everybody knows from a jet passing low */
        dl = A.createDelay(0.06),
        dg = A.createGain(),
        air = A.createBiquadFilter(),
        pan = A.createStereoPanner ? A.createStereoPanner() : null;
      sh.curve = crv;
      air.type = 'lowpass';
      dg.gain.value = 0;
      dl.delayTime.value = 0.004;
      sum.gain.value = 0.62;
      for (const k in L) L[k].o.connect(sum);
      sum.connect(sh).connect(air);
      sh.connect(dl).connect(dg).connect(air);
      const end = pan ? air.connect(pan) : air;
      end.connect(mas);
      end.connect(wet);
      return { ...L, air: air.frequency, pan: pan?.pan, dl: dl.delayTime, dg: dg.gain, H: [], tau: 0, keys: Object.keys(L) };
    });
    Rx.hiss = (p) => {
      const l = p.distanceTo(G.cam.position);
      if (l > 4000) return;
      const s = A.createBufferSource(),
        fl = A.createBiquadFilter(),
        g = A.createGain(),
        t = A.currentTime + Math.min(5, l / 343);
      s.buffer = no;
      s.loop = true;
      fl.type = 'bandpass';
      fl.frequency.setValueAtTime(1900, t);
      fl.frequency.exponentialRampToValueAtTime(420, t + 2.4);
      fl.Q.value = 0.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(Math.min(1.1, 170 / (l + 70)), t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 3);
      s.connect(fl).connect(g).connect(mas);
      s.start(t);
      s.stop(t + 3.1);
    };
    return { A, V, wet: wet.gain };
  };
  /* its voices are made when a flight begins: done at the first sound, one saw it stop for 40 ms */
  Ic.tune = () => {
    sn ??= build();
  };
  Ic.sound = () => {
    if (!Ic.L.some((s) => s) && !Rx.M.length && !Fj.on) {
      if (sn && sn.on) {
        sn.on = 0;
        for (const v of sn.V) {
          for (const k of v.keys) Snd.to(v[k].g, 0, sn.A.currentTime, 0.2);
          v.H.length = 0;
          v.tau = 0;
        }
        Tn.off();
      }
      return;
    }
    sn ??= build();
    if (!sn) return;
    sn.on = 1;
    const t = sn.A.currentTime,
      cam = G.cam,
      inn = Ar.in ? 0.38 : 1,
      quiet = Ic.dt > 0 ? clamp(Snd.ts ?? 1, 0.25, 1) : 0;
    const cx = cam.position,
      gh = Math.max(1.2, cx.y - City.ground(cx.x, cx.z)),
      /* how much of a street is around the ear */
      str = Fj.on || !Ar.in ? ss(90, 8, gh) * (City.cls(cx.x, cx.z) > 0 ? 1 : 0.25) : 0;
    Snd.to(sn.wet, 0.16 * quiet + 0.95 * str * quiet, t, 0.2);
    Ic.now = (Ic.now || 0) + Ic.dt;
    [0, 1, 2].forEach((i) => {
      const v = sn.V[i],
        s = i === 2 ? (Fj.on && !Fj.dead && !Fj.hero ? Fj.s : null) : Ic.L[i],
        set = (p, x, k = 0.05) => Snd.to(p, x, t, k);
      if (!s || s.dead) {
        for (const k of v.keys) set(v[k].g, 0, 0.15);
        v.H.length = 0;
        v.tau = 0;
        return;
      }
      /* sound needs its time: what one hears now left the aircraft tau seconds ago, where it was then, with the power it had then. That alone gives the pitch that falls as it
         passes, and the picture that is ahead of its own noise */
      const H = v.H;
      if (Ic.dt > 0 || !H.length) H.push({ t: Ic.now, x: s.p.x, y: s.p.y, z: s.p.z, th: s.thr, ab: s.ab, q: s.q.clone() });
      while (H.length > 2 && H[1].t < Ic.now - 7) H.shift();
      let k = H.length - 1,
        h = null,
        tau = 0,
        g0 = 0;
      for (; k >= 0; k--) {
        const e = H[k],
          T = Ic.now - e.t,
          g = Math.hypot(cx.x - e.x, cx.y - e.y, cx.z - e.z) - 343 * T;
        if (g <= 0) {
          const n = H[k + 1];
          tau = n ? mix(Ic.now - n.t, T, clamp(g0 / Math.max(1e-6, g0 - g), 0, 1)) : T;
          h = e;
          break;
        }
        g0 = g;
      }
      const near = Math.hypot(cx.x - s.p.x, cx.y - s.p.y, cx.z - s.p.z);
      if (!h) {
        /* not heard yet. Close by it does not matter */
        if (near > 160) {
          for (const n of v.keys) set(v[n].g, 0, 0.08);
          v.tau = -1;
          return;
        }
        h = H[0];
        tau = near / 343;
      }
      a.set(cx.x - h.x, cx.y - h.y, cx.z - h.z);
      const l = a.length();
      a.divideScalar(l || 1);
      f.set(0, 0, -1).applyQuaternion(h.q);
      const be = 0.5 - 0.5 * a.dot(f) /* 1 behind it */,
        dr = v.tau >= 0 && Ic.dt > 0 && Math.abs(tau - v.tau) < 0.25 ? 1 - (tau - v.tau) / Ic.dt : 1;
      if (Math.abs(tau - v.tau) > 0.25) v.dop = 1;
      v.tau = tau;
      v.dop = mix(v.dop || 1, clamp(dr, 0.45, 2.6), 0.35);
      const dop = v.dop * mix(0.62, 1, quiet),
        out = i === 2 && Fj.view !== 1,
        /* no soft curve: near is brutally loud and it stays loud for a long way */
        A0 = quiet * (i === 2 && Fj.view !== 2 ? (Fj.view ? 0.3 : 0.62) : inn * clamp(Math.pow(75 / (l + 30), 0.85), 0, 1.5)) * ss(5200, 2600, l),
        pw = 0.35 + 0.65 * h.th,
        ab = h.ab,
        rear = 0.24 + 1.05 * ss(0.3, 0.78, be),
        fr = ss(0.72, 0.25, be),
        far = ss(150, 1800, l);
      set(v.sub.g, A0 * (0.35 * pw + 1.15 * ab) * (0.4 + 0.8 * rear) * 1.5);
      set(v.sub.f, (44 + 16 * ab) * mix(1, dop, 0.6));
      set(v.rum.g, A0 * (0.55 * pw + 1.0 * ab) * (0.45 + 0.75 * rear));
      set(v.rum.f, (80 + 80 * pw + 60 * ab) * dop);
      set(v.roar.g, A0 * (0.4 * pw * pw + 0.8 * ab) * rear * (1 - 0.35 * far));
      set(v.roar.f, (290 + 340 * pw + 120 * ab) * dop);
      set(v.hi.g, A0 * (0.1 * pw + 0.16 * ab) * (0.4 + be) * (1 - 0.8 * far));
      set(v.cr.g, A0 * (0.1 * ss(0.75, 1, h.th) + 0.95 * ab) * rear * (out ? 1 : 0.35));
      set(v.cr.r, clamp(dop * (0.92 + 0.12 * Math.sin(Ic.now * 1.7 + i)), 0.4, 2.4));
      set(v.wh.g, A0 * 0.5 * pw * fr * (1 - far));
      set(v.wh.f, (1900 + 1500 * pw) * dop);
      set(v.w2.g, A0 * 0.3 * pw * fr * (1 - far));
      set(v.w2.f, clamp((3300 + 1700 * pw) * dop, 800, 9000));
      /* the air that is torn open around a fast body, heard before the engines are */
      const sp = Math.min(1.4, (s.v.length() / 260) ** 2);
      set(v.air_.g, A0 * 0.55 * sp * (0.35 + fr));
      set(v.air_.f, (520 + 700 * fr) * dop);
      set(v.gun.g, s.gun.sp > 0.6 && s.aim ? quiet * inn * clamp(150 / (l + 60), 0, 1.1) : 0, 0.02);
      set(v.gun.r, 0.96 + 0.08 * Math.random());
      set(v.air, clamp(19000 * Math.exp(-l / 900), 420, 19000) * (inn < 1 ? 0.12 : 1));
      /* way of the echo from the ground compared with the direct one */
      const hs = Math.max(2, h.y - City.ground(h.x, h.z)),
        dd = (Math.sqrt(l * l + 4 * hs * gh) - l) / 343;
      set(v.dl, clamp(dd, 0.0002, 0.05), 0.03);
      set(v.dg, 0.75 * ss(60, 4, gh) * ss(900, 60, l));
      if (v.pan) {
        r.set(1, 0, 0).applyQuaternion(cam.quaternion);
        set(v.pan, clamp(-a.dot(r) * 0.8, -0.8, 0.8) * ss(4, 40, l));
      }
      /* one feels it in the chest and in the camera */
      const fe = out && Fj.view === 2 ? A0 * (0.3 + ab) * rear : 0;
      if (fe > 0.25) Bl.shake = Math.max(Bl.shake || 0, Math.min(1, (fe - 0.2) * 0.9));
      if (i < 2 && near < 130 && s.ab > 0.4) Bl.shake = Math.max(Bl.shake || 0, (1 - near / 130) * 0.55 * s.ab);
    });
    const m = Ic.inb,
      D = m ? m.p.distanceTo(S.pos) : 0;
    Tn.th = Ic.th || 0;
    Tn.near = m ? ss(1900, 260, D) : 0;
    /* what the own missiles say about the target */
    const tg = Fj.on && !Fj.hero && !Fj.dead && Fj.msl > 0 ? Fj.tgt : null;
    Tn.sk = tg ? (Fj.lock > 0.99 ? 1 : Fj.lock * 0.98) : -1;
    Tn.kind = tg && tg.k < 3 && tg.p.distanceTo(S.pos) < 1900 ? 1 : 0;
    Tn.step(Ic.dt, quiet > 0.2);
  };
}
