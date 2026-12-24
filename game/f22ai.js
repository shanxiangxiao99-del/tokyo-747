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
  const say = (L, o = {}) => (Array.isArray(L) ? L : [L]).length && Atc.talk(Array.isArray(L) ? L : [L], { pri: 5, wait: 14, ...o });
  const any = (...L) => L[(Math.random() * L.length) | 0];

  /* ================= one fighter ================= */
  const born = (n, x, y, z, v) => {
    const s = (Ic.pool ??= [])[n] || (Ic.pool[n] = { ac: Rp.make(), n });
    if (!s.ac.g.parent) G.scene.add(s.ac.g);
    Object.assign(s, {
      p: V3(x, y, z), v: v.clone(), q: new THREE.Quaternion(), acc: V3(), roll: 0, xr: 0, want: V3(), wv: V3(), thr: 0.7, ab: 0, g: 1, dead: 0, st: { open: 0.35 }, rl: 0, busy: '', bt: 0,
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
    if (s.busy !== 'out' && S.alive) {
      a.copy(s.p).sub(S.pos);
      const l = a.length();
      /* the closer, the harder it breaks away: the wings of a 747 reach thirty metres */
      if (l < 46) {
        const e = a.applyQuaternion(q0.copy(S.q).conjugate());
        const dd = Math.min(Math.hypot(Math.max(0, Math.abs(e.x) - 32), e.y, Math.max(0, Math.abs(e.z) - 9)), Math.hypot(e.x, e.y, Math.max(0, Math.abs(e.z) - 35)));
        s.gap = dd;
        if (dd < 20) ac.addScaledVector(b.copy(s.p).sub(S.pos).normalize(), (20 - dd) * 4.5).y += (s.p.y > S.pos.y ? 1 : -1) * (20 - dd) * 3;
      } else s.gap = l;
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
    const wet = 0.35 + 0.65 * (G.u.uWet?.value || 0) + (s.p.y < 900 ? 0.25 : 0),
      mg = ss(3.4, 6.5, s.g) * wet;
    if (mg > 0.02 && l < 1600) {
      a.set(0, 0.35, -2.6).applyQuaternion(s.q).add(s.p);
      Rx.mist(a, s.q, 6.2, 1.15, 6.6, mg * (0.75 + 0.25 * Math.sin(G.t * 23 + s.seed)), s.seed);
    }
    const Mq = s.V / 340,
      cn = ss(0.93, 0.985, Mq) * ss(1.09, 1.03, Mq);
    s.cone += (cn - s.cone) * Math.min(1, dt * 4);
    if (s.cone > 0.03 && l < 3000) {
      a.set(0, 0.2, -0.4).applyQuaternion(s.q).add(s.p);
      Rx.mist(a, s.q, 7.4, 5.2, 5.5, s.cone * (0.7 + 0.3 * Math.sin(G.t * 17)), s.seed, 3);
    }
    if (Mq > 1.02 && !s.boomed && l < 1200) {
      s.boomed = 1;
      setTimeout(() => Snd.sonic(), Math.min(4000, (l / 343) * 1000));
    }
    if (Mq < 0.95) s.boomed = 0;
    /* two threads of vapour from the tips */
    const tv = ss(2.2, 4.2, s.g);
    for (const k of [0, 1]) {
      if (tv > 0.05 && !s.tip[k]) s.tip[k] = Rx.trail(0, { life: 1.5, w: 0.05, gr: 0.17, a: 1.15, step: Math.max(4, s.V * 0.036), k: 1, thin: 0.5, swirl: 0.35 });
      if (s.tip[k]) {
        a.copy(TIP);
        if (k) a.x = -a.x;
        a.applyQuaternion(s.q).add(s.p);
        if (tv > 0.02) Rx.lay(s.tip[k], a, tv * wet, null);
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

  /* ================= where they fly beside you ================= */
  const slot = (s, x, y, z, o = {}) => {
    /* the frame of the 747: its heading and climb, only part of its bank */
    f.copy(S.vel).normalize();
    r.crossVectors(f, a.set(0, 1, 0)).normalize();
    u.crossVectors(r, f);
    const bk = clamp(S.bank ? S.bank() : 0, -0.7, 0.7) * (o.bk ?? 0.55);
    r.applyAxisAngle(f, bk);
    u.applyAxisAngle(f, bk);
    const t = G.t + s.seed * 7,
      n = o.n ?? 1;
    s.want
      .copy(S.pos)
      .addScaledVector(r, x + Math.sin(t * 0.37) * 1.4 * n + Math.sin(t * 0.91) * 0.5 * n)
      .addScaledVector(u, y + Math.sin(t * 0.53 + 1) * 1.1 * n)
      .addScaledVector(f, z + Math.sin(t * 0.29 + 2) * 2.2 * n);
    s.wv.copy(S.vel);
    (s.ff ??= V3()).copy(S.vel).sub(s.lv ??= S.vel.clone()).divideScalar(Math.max(Ic.dt, 1e-3)).clampLength(0, 40);
    s.lv.copy(S.vel);
    s.kp = o.kp ?? 0.55;
    s.kd = o.kd ?? 1.45;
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
    if (w !== 'target' || !S.alive || Ic.rep) return;
    const n = v.clone().normalize();
    S.wreckNow(p.clone(), n.clone().negate(), Math.max(120, S.V * 0.8), 'air');
    Ic.end = 'hit';
    phase('out');
  };
  const loc = V3(),
    lo0 = V3();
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
      if (e.hits > 7 && e.on) {
        e.on = false;
        e.fire = 1;
        Po.bang(a.clone(), S.vel, 1.3, 1);
        S.w.y += Math.sign(e.x) * 0.05;
        S.shake = 1;
        Ic.engs = (Ic.engs || 0) + 1;
      }
      return true;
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

  /* ================= a collision, or one of them is shot down ================= */
  const crash = (s, p, v) => {
    if (s.dead) return;
    s.dead = 0.001;
    s.w = V3(rn() * 3, rn() * 1.5, rn() * 6);
    s.ac.g.position.copy(s.p);
    s.ac.g.quaternion.copy(s.q);
    Rp.breakup(s.ac, s.v);
    Rx.blast(p || s.p, s.v, 11);
    s.tr = Rx.trail(1, { life: 7, w: 1.1, gr: 1.3, a: 1.3, step: 6, swirl: 1.6, thin: 0.8, k: 2 });
    void v;
  };
  Ic.crash = crash;
  const fall = (s, dt) => {
    s.dead += dt;
    s.v.y -= 9.81 * dt;
    s.v.multiplyScalar(1 - 0.09 * dt);
    s.p.addScaledVector(s.v, dt);
    const l = s.w.length();
    if (l > 1e-4) s.q.multiply(q0.setFromAxisAngle(a.copy(s.w).divideScalar(l), l * dt)).normalize();
    s.ac.g.position.copy(s.p);
    s.ac.g.quaternion.copy(s.q);
    a.set(0, 0, 4).applyQuaternion(s.q).add(s.p);
    Rx.lay(s.tr, a, 1, s.v);
    const e = s.v.length();
    Fx.fire(a.x, a.y, a.z, 1.5, 5, 0.9, s.seed, s.v.x, s.v.y, s.v.z);
    Rp.tumble?.(s, dt);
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
    if (!S.alive || s.p.distanceToSquared(S.pos) > 2500) return;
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
      if (hull) S.wreckNow(at, n, Math.max(90, S.V * 0.7), 'air');
      else S.lose(x > 16 ? (loc.x < 0 ? 'woL' : 'woR') : loc.x < 0 ? 'wiL' : 'wiR', at, n, S.vel.clone());
      S.shake = 1;
      Snd.at('crunch', at, G.cam.position, 1.2, 0.9);
      return;
    }
  };

  /* ================= the story ================= */
  const phase = (p) => {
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
    Ic.end = '';
    Ic.calm = 0;
    Ic.fl = Math.max(Ic.fl, 6);
    phase('scramble');
    Ic.wait = now ? 4 : kind === 'rescue' ? 9 : 34;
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
    phase(Ic.kind === 'warn' ? 'loom' : 'join');
  };
  const leave = (how) => {
    if (Ic.ph === 'out' || !Ic.ph) return;
    phase('out');
    Ic.how = how;
  };
  Ic.leave = leave;
  /* the face was changed to friendly while they are here: they say good-bye */
  Ic.peace = () => {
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

  const PH = {
    scramble() {
      if (Ic.t > Ic.wait) enter();
    },
    /* one feels them before one sees them: a chirp in the warning receiver, a growl from behind, a shadow; then the first one slides over your head */
    loom(dt, A, B) {
      if (!A || !B) return phase('join');
      if (!Ic.k) {
        Ic.k = 1;
        Ic.chirp = 1;
        say(['iN1', 'iN1a'], { pri: 6 });
        Ic.lz = -760;
      }
      for (const s of [A, B]) s.burn = s.D > 700 && Ic.lz < -200 ? 1 : 0;
      A.vmax = 240;
      slot(A, -4, 40, Ic.lz, { n: 0.5, bk: 0.2, kp: 0.8, kd: 1.8 });
      slot(B, 95, 24, Math.min(-120, Ic.lz - 140), { n: 0.6 });
      if (A.D < 190) Ic.lz = Math.min(66, Ic.lz + dt * mix(30, 95, ss(-20, -420, Ic.lz)));
      if (Ic.lz > -90 && Ic.k === 1) {
        Ic.k = 2;
        say(any('iN2'), { delay: 0.5 });
      }
      if (Ic.lz >= 66 || Ic.t > 45) {
        A.vmax = 170;
        phase('join');
      }
    },
    join(dt, A, B) {
      A && slot(A, -58, 6, 4);
      B && slot(B, 60, 9, -14);
      const n = [A, B].filter((s) => s && s.D < 60).length;
      if (n && !Ic.k) {
        Ic.k = 1;
        for (const s of [A, B]) if (s) s.burn = 0;
        say(Ic.kind === 'rescue' ? ['iR2', 'iR2r'] : Ic.kind === 'friend' ? ['iU1', 'iU1a'] : ['iJ1', any('iJ1a', 'iJ1b')]);
      }
      if ((A?.D ?? 0) < 25 && (B?.D ?? 0) < 25 && Ic.t > 6) phase({ rescue: 'lead', friend: 'along' }[Ic.kind] || 'look');
      if (Ic.t > 60) phase({ rescue: 'lead', friend: 'along' }[Ic.kind] || 'look');
    },
    /* one slides forward until its pilot can look into your cockpit */
    look(dt, A, B) {
      A && slot(A, -29, 3.8, 31, { n: 0.6 });
      B && slot(B, 60, 9, -14);
      if (Ic.t > 6 && !Ic.k && A && A.D < 14) {
        Ic.k = 1;
        rock(A);
        say(['iL1', any('iL1a', 'iL1b')]);
      }
      if (Ic.t > 15) phase('show');
    },
    /* ahead and above, belly towards you, all doors open: five seconds to count what is inside */
    show(dt, A, B) {
      if (A) {
        slot(A, -34, 15, 84, { bk: 0.2 });
        const o = Ic.t > 6 && Ic.t < 13.5;
        A.xr = mix(A.xr, o ? 1.05 : 0, 1 - Math.exp(-dt * 2.4));
        A.bay = Ic.t > 7.2 && Ic.t < 12.6;
        A.sbay = Ic.t > 7.8 && Ic.t < 12.2;
      }
      B && slot(B, 60, 9, -14);
      if (Ic.t > 8 && !Ic.k) {
        Ic.k = 1;
        say(['iW1', any('iW1a', 'iW1b')]);
      }
      if (Ic.t > 17) phase('ask');
    },
    /* just for the view: they stay beside you, change places, show what they can do, and leave when their fuel runs low */
    along(dt, A, B) {
      const t = Ic.t % 60,
        w = t > 34 && t < 52;
      A && slot(A, w ? -24 : -36, w ? 9 : 4, w ? 66 : 20, { n: 0.8 });
      B && slot(B, w ? 20 : 46, w ? 5 : 8, w ? 78 : -4, { n: 0.8 });
      if (A) A.xr = mix(A.xr, w && t > 38 && t < 47 ? 0.9 : 0, 1 - Math.exp(-dt * 2));
      const k = (Ic.t / 26) | 0;
      if (k > (Ic.k || 0)) {
        Ic.k = k;
        if (k === 1) say(['iU2', 'iU2r']);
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
      A && slot(A, -29 - Math.max(0, 4 - Ic.asks) * 3, 4, 29, { n: 0.7 });
      B && slot(B, 47, 9, -4);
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
        else phase(Ic.asks % 3 === 1 ? 'buzz' : Ic.asks % 3 === 2 ? 'trace' : 'ask');
      }
    },
    /* over your head at thirty metres with everything it has */
    buzz(dt, A, B) {
      A && slot(A, -46, 5, 18);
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
    /* a burst across the bow: far enough to miss, near enough to hear */
    trace(dt, A, B) {
      B && slot(B, 60, 9, -14);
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
        Ic.way = Ic.fired % 2 === 0 ? (Math.random() < 0.55 ? 'gun' : 'missile') : 'gun';
        say(['iF1', 'iF2']);
      }
      const T = Ic.way === 'gun' ? [-30, 16, -240] : [-60, 70, -2350];
      A && slot(A, T[0], T[1], T[2], { n: 0.4, bk: 0 });
      B && slot(B, 120, 40, -200);
      if (A) A.vmax = 150;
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
      B && slot(B, 56, 7, -12);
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
    if (!Rx.M.length && Atc.on && Math.random() < 0.5) say(any('iK1', 'iK2', 'iK3'), { delay: 1.2, wait: 4 });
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
  /* he wants to see them now */
  Ic.call = () => {
    if (!S.alive || S.gnd) return;
    if (Ic.ph && Ic.ph !== 'out') return leave('sent');
    if (Ic.L.some((s) => s)) return;
    come(Jet.eng.some((e) => !e.on || !e.p.userData.on) || S.bad ? 'rescue' : Atc.mood === 'calm' ? 'friend' : 'warn', 1);
  };
  Ic.step = (dt, playing, rep) => {
    Ic.mood = Atc.mood || 'normal';
    if (rep) {
      if (Ic.L.length) Ic.reset();
      return;
    }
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
    /* what happened last time is not forgotten */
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
    if (Ic.ph && dt > 0) {
      Ic.t += dt;
      const [A, B] = [0, 1].map((k) => (Ic.L[k] && !Ic.L[k].dead ? Ic.L[k] : null));
      if (!S.alive && Ic.ph !== 'out') leave('crash');
      if (Ic.ph !== 'scramble' && Ic.ph !== 'out' && !A && !B) leave('gone');
      if (S.alive && Ic.ph !== 'out') steady(dt);
      if (Ic.kind === 'warn' && Ic.calm > (Ic.mood === 'mad' ? 40 : 16) && ['ask', 'buzz', 'trace', 'last'].includes(Ic.ph) && !Rx.M.length) phase('bye');
      if (S.gnd && S.V < 40 && Ic.kind === 'warn' && Ic.ph !== 'out') leave('home');
      PH[Ic.ph]?.(dt, A, B);
      for (const s of Ic.L) {
        if (!s) continue;
        if (s.dead) {
          fall(s, dt);
          continue;
        }
        if (s.rk > 0) {
          s.rk -= dt;
          s.xr = Math.sin(((s.rkT - s.rk) / 1.15) * TAU) * 0.62 * ss(0, 0.4, s.rk);
          if (s.rk <= 0) s.xr = 0;
        }
        fly(s, dt);
        rails(s, dt);
        doors(s, dt);
        touch(s);
        /* the gun sits in the right shoulder */
        if (s.aim) {
          a.set(1.72, 0.32, -2.4).applyQuaternion(s.q).add(s.p);
          if (s.aim === 'bow') b.copy(S.pos).addScaledVector(S.F, 62).add(c.set(0, 6, 0));
          else {
            const e = Ic.te || Jet.eng[0];
            b.set(e.x, e.y, e.z).applyQuaternion(S.q).add(S.pos);
          }
          const D = b.distanceTo(a);
          b.addScaledVector(d.copy(S.vel).sub(s.v), D / 1000).sub(a).normalize();
          b.y += (4.9 * D) / 1e6;
          Rx.gun(s.gun, true, a, b.normalize(), s.v, dt, { hit: s.aim === 'eng' ? round : null });
        } else if (s.gun.sp) Rx.gun(s.gun, false, a, b, s.v, dt);
        /* a missile that lost its way may take one of them: then it is their turn to throw decoys */
        if (Rx.M.some((m) => m.lit && m.tgt === s.tg)) {
          if (!s.fq || s.fq < G.t - 1.6) {
            s.fq = G.t;
            drop(s, 6);
          }
        }
        (s.tg ??= { p: s.p, v: s.v, own: s.own, hit: (p, v, w) => w === 'target' && crash(s, p, v) }).p = s.p;
        s.tg.v = s.v;
      }
    }
    if (dt > 0 && Rx.M.length) {
      for (const own of ['me', 'f0', 'f1']) Rx.lure(own, dt * (own === 'me' ? 2.4 : 5));
      /* fooled, with nothing left to see: now and then it finds the next hot thing */
      Ic.inb = Rx.M.find((m) => m.tgt === me && !m.aim);
    } else Ic.inb = null;
  };
  Ic.show = (dt) => {
    Fx.esc = Ic.L.length ? [0, 1].map((k) => (Ic.L[k] && !Ic.L[k].dead && Ic.L[k].ac.near.visible ? Ic.L[k].ac.g.matrixWorld : null)) : null;
    for (const s of Ic.L) if (s && !s.dead) show(s, dt);
    Rp.uRe && (Rp.uRe.value = G.expo);
    Rp.U.uRb.value = Math.max(0, ...Ic.L.map((s) => (s && !s.dead ? s.ab : 0)));
    Rp.U.uRn.value = ss(0.25, 0.8, G.u.uNt.value) * (1.2 / Math.max(G.expo, 0.05));
    Ic.sound?.(dt);
  };
  Ic.reset = () => {
    for (const s of Ic.L) if (s) s.ac.g.visible = false;
    Ic.L.length = 0;
    Ic.ph = '';
    Ic.heat = 0;
    Ic.plea = Ic.hi = Ic.age = Ic.chirp = 0;
    Ic.nd = 0;
    Ic.cool = 25;
    Ic.coolR = 0;
    Ic.fl = 6;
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
      cr = mk(2.7, (q) => {
        let e = 0;
        for (let i = 0; i < q.length; i++) {
          if (Math.random() < 0.0075) e = 0.25 + Math.random() ** 3 * 1.1;
          q[i] = e * (0.75 + 0.5 * Math.random()) - 0.12;
          e *= 0.955;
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
    const V = [0, 1].map(() => {
      const L = { rum: loop(no, 'lowpass', 120, 0.7), roar: loop(no, 'bandpass', 420, 0.5), hi: loop(no, 'highpass', 1500, 0.3), cr: loop(cr, 'highpass', 240, 0.4), wh: loop(no, 'bandpass', 2700, 14), gun: loop(gn, 'lowpass', 3800, 0.5) },
        air = A.createBiquadFilter(),
        pan = A.createStereoPanner ? A.createStereoPanner() : null;
      air.type = 'lowpass';
      for (const k in L) L[k].o.connect(air);
      pan ? air.connect(pan).connect(mas) : air.connect(mas);
      return { ...L, air: air.frequency, pan: pan?.pan };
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
    /* the warning in your ears that one is on its way */
    const o = A.createOscillator(),
      og = A.createGain();
    o.type = 'square';
    o.frequency.value = 1460;
    og.gain.value = 0;
    o.connect(og).connect(mas);
    o.start();
    return { A, V, rw: og.gain, rf: o.frequency };
  };
  Ic.sound = () => {
    if (!Ic.L.some((s) => s) && !Rx.M.length) {
      if (sn && sn.on) {
        sn.on = 0;
        for (const v of sn.V) for (const k of ['rum', 'roar', 'hi', 'cr', 'wh', 'gun']) v[k].g.setTargetAtTime(0, sn.A.currentTime, 0.2);
        sn.rw.setTargetAtTime(0, sn.A.currentTime, 0.02);
      }
      return;
    }
    sn ??= build();
    if (!sn) return;
    sn.on = 1;
    const t = sn.A.currentTime,
      cam = G.cam,
      inn = Eye.on || Wk.on || G.inside ? 0.38 : 1,
      quiet = Ic.dt > 0 ? clamp(Snd.ts ?? 1, 0.25, 1) : 0;
    [0, 1].forEach((i) => {
      const v = sn.V[i],
        s = Ic.L[i],
        set = (p, x, k = 0.06) => p.setTargetAtTime(x, t, k);
      if (!s || s.dead) {
        for (const k of ['rum', 'roar', 'hi', 'cr', 'wh', 'gun']) set(v[k].g, 0, 0.15);
        return;
      }
      a.copy(cam.position).sub(s.p);
      const l = a.length();
      a.divideScalar(l || 1);
      f.set(0, 0, -1).applyQuaternion(s.q);
      const be = 0.5 - 0.5 * a.dot(f) /* 1 behind it */,
        vr = b.copy(s.v).sub(S.alive ? S.vel : c.set(0, 0, 0)).dot(a),
        dop = clamp(1 / (1 - clamp(vr / 343, -0.8, 0.7)), 0.55, 1.9) * mix(0.62, 1, quiet),
        A0 = quiet * inn * clamp(60 / (l + 26), 0, 1.35),
        pw = 0.35 + 0.65 * s.thr,
        rear = 0.3 + 0.95 * ss(0.25, 0.8, be);
      set(v.rum.g, A0 * (0.55 * pw + 0.9 * s.ab) * (0.6 + 0.6 * rear));
      set(v.rum.f, (70 + 70 * pw + 40 * s.ab) * dop);
      set(v.roar.g, A0 * (0.34 * pw * pw + 0.75 * s.ab) * rear);
      set(v.roar.f, (300 + 330 * pw) * dop);
      set(v.hi.g, A0 * 0.1 * pw * (0.5 + be));
      set(v.cr.g, A0 * (0.05 * ss(0.8, 1, s.thr) + 0.7 * s.ab) * rear);
      set(v.cr.r, dop);
      set(v.wh.g, A0 * 0.42 * pw * ss(0.6, 0.1, be));
      set(v.wh.f, (1900 + 1500 * pw) * dop);
      set(v.gun.g, s.gun.sp > 0.6 && s.aim ? quiet * inn * clamp(150 / (l + 60), 0, 1.1) : 0, 0.02);
      set(v.gun.r, 0.96 + 0.08 * Math.random());
      set(v.air, clamp(17000 - l * 9, 380, 17000) * (inn < 1 ? 0.12 : 1));
      if (v.pan) {
        r.set(1, 0, 0).applyQuaternion(cam.quaternion);
        set(v.pan, clamp(-a.dot(r) * 0.8, -0.8, 0.8));
      }
      if (l < 130 && s.ab > 0.4) Bl.shake = Math.max(Bl.shake || 0, (1 - l / 130) * 0.55 * s.ab);
    });
    const m = Ic.inb;
    if (m && quiet) {
      const D = m.p.distanceTo(S.pos),
        ra = clamp(16 - D / 130, 5, 16);
      sn.rf.setTargetAtTime(D < 500 ? 1980 : 1460, t, 0.01);
      sn.rw.setTargetAtTime(Math.sin(t * ra * TAU) > 0 ? 0.05 : 0, t, 0.004);
    } else if (Ic.chirp > 0 && quiet) {
      /* three short tones: a radar has found you */
      Ic.chirp -= Math.max(Ic.dt, 0.001) * 0.6;
      sn.rf.setTargetAtTime(1130, t, 0.01);
      sn.rw.setTargetAtTime((Ic.chirp * 4.2) % 1 > 0.55 ? 0.035 : 0, t, 0.004);
    } else sn.rw.setTargetAtTime(0, t, 0.01);
  };
}
