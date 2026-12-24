/* The player flies the F-22 himself. The rest of the game goes on looking at S (where the player is, how fast); here S is moved by a fighter instead of the 747,
   which stays out of the picture. Weapons: gun, missiles that lock, bombs with a mark where they will fall. What happens to the city is worked out by the same
   physics that the 747 meets. Peace, normal, rage: Atc.mood decides who comes. */
const Fj = { on: 0, s: null, hp: 3, view: 0, tgt: null, lock: 0, msl: 8, bmb: 12, harm: 0, dead: 0, kills: 0, cost: 0 };
{
  const rn = () => Math.random() - 0.5,
    rnd = (a, b) => a + Math.random() * (b - a),
    a = V3(),
    b = V3(),
    c = V3(),
    d = V3(),
    f = V3(),
    u = V3(),
    r3 = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    E0 = new THREE.Euler();
  let K = null;
  /* is there something hard at this place? */
  const solid = (Fj.solid = (x, y, z) => y < City.ground(x, z) || (y < 660 && !!(City.hit(x, y, z) || (Bd.L.length && Bd.hitAt(x, y, z)))) || !!Br.at(x, y, z));
  Rx.solid = solid;

  /* ================= getting in and out ================= */
  Fj.prep = () => {
    Fj.ac = Rp.make();
    G.scene.add(Fj.ac.g);
    /* a bomb: 430 kg, with a kit of fins on its tail */
    const h = new Hd.Hard();
    h.mat([0.2, 0.22, 0.19, 0.6, 0.1]).rev([0, 0, -1.2], [0, 0, 1.2], [[0, 0.02], [0.08, 0.07], [0.3, 0.13], [0.62, 0.178], [1.2, 0.182], [1.7, 0.15], [2.1, 0.11], [2.35, 0.1], [2.36, 0]], 18, { smooth: true });
    h.mat([0.55, 0.36, 0.02, 0.45, 0]).rev([0, 0, -0.62], [0, 0, -0.55], [[0, 0.1785], [0.07, 0.1795]], 18);
    h.mat('misD');
    for (let i = 0; i < 4; i++) {
      const an = Math.PI / 4 + (i * Math.PI) / 2,
        x = Math.cos(an),
        y = Math.sin(an);
      h.block([x * 0.21, y * 0.21, 0.98], [x * 0.11, y * 0.11, 0], [-y * 0.005, x * 0.005, 0], [0, 0, 0.17]);
      h.block([x * 0.19, y * 0.19, -0.1], [x * 0.02, y * 0.02, 0], [-y * 0.006, x * 0.006, 0], [0, 0, 0.5]);
    }
    const g = h.geo(false);
    Fj.bp = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(g, Hd.mat());
      m.visible = false;
      m.castShadow = true;
      m.userData.fz = 1;
      G.scene.add(m);
      return m;
    });
  };
  const place = (x, y, z, h, v) => {
    S.set(x, y, z, h, v, { thr: 0.6, gear: 0 });
    S.gnd = false;
    S.g = 1;
    const s = (Fj.s = Fj.s || { ac: Fj.ac, own: 'me', n: 9 });
    Object.assign(s, { p: S.pos.clone(), v: S.vel.clone(), q: S.q.clone(), V: v, g: 1, ab: 0, thr: 0.6, al: 0.03, lon: 0, st: { open: 0.35 }, seed: 3.1, tip: [null, null], cone: 0, boomed: 0, gun: {}, dead: 0, pop: 0, fdo: 0, fdg: 0, fde: 0, push: [], wr: 0, wp: 0, wy: 0, look: 0 });
    Fj.ac.ms = {};
    Rp.whole(Fj.ac);
    Fj.ac.dirty = true;
    Fj.ac.g.visible = true;
    Fj.hp = 3;
    Fj.dead = 0;
    Fj.msl = 8;
    Fj.bmb = 12;
    Fj.rel = Fj.reb = 0;
    Fj.tgt = null;
    Fj.lock = 0;
  };
  Fj.begin = (P) => {
    Fj.on = 1;
    Fj.harm = Fj.kills = Fj.cost = Fj.warned = Fj.wave = 0;
    Fj.calm = 0;
    Jet.root.visible = false;
    Fj.home = P;
    place(P[0], Math.max(P[1], 420), P[2], P[3], 190);
    Fj.cv = null;
    hud().hidden = false;
  };
  Fj.end = () => {
    if (!Fj.on) return;
    Fj.on = 0;
    Fj.ac.g.visible = false;
    for (const t of Fj.s?.tip || []) if (t) t.live = 0;
    for (const o of B) o.m.visible = false;
    B.length = 0;
    Jet.root.visible = true;
    hud().hidden = true;
  };

  /* ================= flying ================= */
  Fj.step = (dt, keys) => {
    K = keys;
    const s = Fj.s;
    if (!s) return;
    if (Fj.dead) return wreck(dt);
    if (!(dt > 0)) return;
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n;
    /* the stick: up arrow pushes, down arrow pulls, as in the 747 */
    const ip = S.ele,
      ir = S.ail,
      iy = S.rud,
      ab = !!(K.Shift || K.shift);
    s.burn = ab;
    let V = S.vel.length();
    for (let i = 0; i < n; i++) {
      S.basis();
      V = S.vel.length();
      /* a hand on the stick is never a step: it eases in and out */
      const e = 1 - Math.exp(-h * 7);
      s.ip = (s.ip || 0) + (ip - (s.ip || 0)) * e;
      s.ir = (s.ir || 0) + (ir - (s.ir || 0)) * e;
      s.iy = (s.iy || 0) + (iy - (s.iy || 0)) * e;
      /* what the wings can give: little when slow, nine times the weight at most */
      const gl = Math.min(9.2, (V * V) / (62 * 62)),
        f0 = a.copy(S.vel).divideScalar(V || 1),
        bank = Math.atan2(-S.R.y, S.U.y);
      /* in a turn it holds its height by itself as far as the bank allows */
      const hold = Math.abs(s.ip) < 0.15 ? clamp(1 / Math.max(0.42, Math.cos(clamp(bank, -1.15, 1.15))), 1, 2.4) * Math.max(0, Math.sqrt(1 - f0.y * f0.y)) * (S.U.y > 0 ? 1 : 0.2) : 1;
      const gw = clamp(hold + s.ip * (s.ip > 0 ? gl - 1 : 3.4), -2.6, gl),
        wpT = ((gw * 9.81 - 9.81 * S.U.y) / Math.max(V, 60)) * 1,
        wrT = s.ir * mix(1.6, 4.1, ss(70, 190, V)) - (Math.abs(ir) < 0.01 && Math.abs(bank) < 0.5 && Math.abs(ip) < 0.01 ? bank * 0.55 : 0),
        wyT = s.iy * 0.42;
      s.wp += (wpT - s.wp) * (1 - Math.exp(-h * 8));
      s.wr += (wrT - s.wr) * (1 - Math.exp(-h * 8.5));
      s.wy += (wyT - s.wy) * (1 - Math.exp(-h * 4));
      q0.setFromEuler(E0.set(s.wp * h, -s.wy * h, -s.wr * h, 'XYZ'));
      S.q.multiply(q0).normalize();
      S.basis();
      /* the air turns the way it flies after the nose; what the turn takes from the speed */
      const k = 1 - Math.exp(-h * mix(1.2, 5.2, ss(60, 200, V)));
      f.copy(f0).lerp(S.F, k).normalize();
      const g = s.gw = gw;
      const Mq = V / 340,
        dr = V * V * (0.000082 + 0.00005 * ss(0.88, 1.06, Mq)) + g * g * 0.16 * (170 / Math.max(V, 90)) + (K.b ? V * V * 0.00016 : 0),
        th = 13.5 * S.thr * (S.thr > 0.02 ? 1 : 0) + 17 * s.ab;
      V = clamp(V + (th - dr - 9.81 * f.y) * h, 58, 640);
      S.vel.copy(f).multiplyScalar(V);
      /* too slow to fly: it sinks */
      if (V < 95) S.vel.y -= (95 - V) * 0.12;
      b.copy(S.vel).multiplyScalar(h);
      const st = Math.max(1, Math.ceil(b.length() / 1.7));
      S.pos.add(b);
      if (st) if (touch()) return;
    }
    S.V = V;
    S.g = s.gw;
    S.w.set(s.wp, -s.wy, -s.wr);
    S.gnd = false;
    S.sn++;
    /* up to the edge of the map and of the air */
    if (S.pos.y > 9000) S.vel.y = Math.min(S.vel.y, 0);
    const wab = ab ? 1 : 0;
    if (wab && s.ab < 0.02) {
      s.pop = 1;
      Snd.play('boom', 0.35, 1.6);
    }
    s.ab = clamp(s.ab + (wab ? dt / 0.5 : -dt / 0.35), 0, 1);
    s.p.copy(S.pos);
    s.q.copy(S.q);
    s.v.copy(S.vel);
    s.V = V;
    s.g += (s.gw - s.g) * Math.min(1, dt * 7);
    s.thr = S.thr;
    s.al = clamp((s.g * 0.021 * 44100) / (V * V) + 0.012, -0.05, 0.4);
    const T = s.st,
      e = 1 - Math.exp(-dt * 11);
    T.ail = mix(T.ail || 0, clamp(s.ir * 0.9 + s.wr * -0.05, -1, 1), e);
    T.ele = mix(T.ele || 0, clamp(s.ip * 0.85 + (s.g - 1) * 0.05, -1, 1), e);
    T.rud = mix(T.rud || 0, s.iy, e);
    T.slat = mix(T.slat || 0, clamp(s.al * 3.2, 0, 1), e);
    T.flap = mix(T.flap || 0, ss(140, 90, V) * 0.8, e * 0.3);
    T.brake = mix(T.brake || 0, K.b ? 1 : 0, e * 0.6);
    T.nz = mix(T.nz || 0, clamp(s.ip * -0.35 * ss(330, 120, V), -0.35, 0.35), e);
    T.open = mix(T.open, s.ab > 0.05 ? 0.35 + 0.65 * s.ab : 0.42 - 0.3 * s.thr, 1 - Math.exp(-dt * 4));
    T.lookX = mix(T.lookX || 0, clamp(s.ir * 0.5 + s.iy * 0.4, -0.9, 0.9), 1 - Math.exp(-dt * 4));
    T.lookY = mix(T.lookY || 0, clamp(s.ip * 0.25, -0.2, 0.35), 1 - Math.exp(-dt * 4));
    s.bay = Fj.bo > 0;
    s.sbay = Fj.so > 0;
    Fj.bo -= dt;
    Fj.so -= dt;
    T.bay = clamp((T.bay || 0) + (s.bay ? dt / 0.3 : -dt / 0.8), 0, 1);
    T.side = clamp((T.side || 0) + (s.sbay ? dt / 0.3 : -dt / 0.8), 0, 1);
    T.gun = clamp((T.gun || 0) + (Fj.trg ? dt / 0.12 : -dt / 0.4), 0, 1);
    Ic.rails(s, dt);
    Ic.doors(s, dt);
    seek(dt);
    arms(dt);
    law(dt);
  };
  /* the corners of the aircraft; between two steps it moves less than two metres */
  const PT = [V3(0, 0.1, -10.4), V3(0, -0.9, -3), V3(6.7, 0, 3.4), V3(-6.7, 0, 3.4), V3(0, 0.2, 6), V3(3.8, 0, 7.6), V3(-3.8, 0, 7.6)];
  const touch = () => {
    if (S.pos.y > 700 && S.pos.y - City.ground(S.pos.x, S.pos.z) > 60) return 0;
    for (const p of PT) {
      a.copy(p).applyQuaternion(S.q).add(S.pos);
      if (solid(a.x, a.y, a.z)) {
        die(a.clone());
        return 1;
      }
    }
    return 0;
  };
  Fj.hit = () => {
    /* struck by a missile, or by enough rounds */
    if (Fj.dead || G.t - (Fj.ht || -9) < 1) return;
    Fj.ht = G.t;
    Fj.hp--;
    S.shake = 1.4;
    Bl.shake = 1.5;
    Rx.trail && !Fj.s.sm && (Fj.s.sm = Rx.trail(1, { life: 5, w: 0.5, gr: 0.9, a: 0.7, step: 6, swirl: 1, thin: 0.8, k: 2 }));
    if (Fj.hp <= 0) die(S.pos.clone());
  };
  const die = (p) => {
    const s = Fj.s;
    if (Fj.dead) return;
    Fj.dead = 1e-3;
    S.shake = 1;
    s.p.copy(S.pos);
    s.v.copy(S.vel);
    s.q.copy(S.q);
    s.w = V3(rn() * 3, rn() * 2, rn() * 7);
    Fj.ac.g.position.copy(s.p);
    Fj.ac.g.quaternion.copy(s.q);
    Rp.breakup(Fj.ac, s.v);
    const v = S.vel.clone(),
      n = v.clone().normalize();
    Bl.boom(p, 19, { v });
    Bd.poke(p, v, v.length(), 3, 1);
    Bd.blast(p, 15, 44, n);
    for (const o of Br.near(p.x, p.z, 6)) if (Br.at(p.x, p.y, p.z)) (Br.hit(o, p, 3.2, v, 1.4), Br.bore(o, p, v, 2.2, 19000));
    s.v.multiplyScalar(0.12);
    Fj.trg = 0;
  };
  const wreck = (dt) => {
    const s = Fj.s;
    Fj.dead += dt;
    s.v.y -= 9.81 * dt;
    s.v.multiplyScalar(1 - 0.5 * dt);
    a.copy(s.v).multiplyScalar(dt).add(s.p);
    if (!solid(a.x, a.y, a.z)) s.p.copy(a);
    const l = s.w.length();
    if (l > 1e-3) s.q.multiply(q0.setFromAxisAngle(b.copy(s.w).divideScalar(l), l * dt)).normalize();
    s.w.multiplyScalar(1 - 0.6 * dt);
    Fj.ac.g.position.copy(s.p);
    Fj.ac.g.quaternion.copy(s.q);
    Fj.ac.g.updateMatrixWorld();
    Rp.tumble(s, dt);
    if (Fj.dead < 2.5) Fx.fire(s.p.x, s.p.y, s.p.z, 1.3, 4.5, 1 - Fj.dead / 3, 0.4, s.v.x, s.v.y, s.v.z);
    /* straight back into the air, a little way back and higher: nobody wants to wait */
    if (Fj.dead > 3.4) {
      f.copy(S.vel).setY(0).normalize();
      if (!isFinite(f.x)) f.set(0, 0, -1);
      const x = S.pos.x - f.x * 1500,
        z = S.pos.z - f.z * 1500,
        y = Math.max(City.top(x, z) + 260, 620);
      place(x, y, z, ((Math.atan2(f.x, -f.z) / DEG) % 360 + 360) % 360, 190);
      Fj.cv = null;
      if (s.sm) s.sm.live = 0;
      s.sm = null;
      Fj.cut = 1;
    }
  };

  /* ================= what one can aim at ================= */
  const each = (fn) => {
    for (const p of Ft.L) if (!(p.w > 0) && !p.o) fn(p, 0, p.x, p.y, p.z, p.vx || 0, p.vy || 0, p.vz || 0);
    for (const p of Ft.H) if (p.on && !p.fall && !p.o) fn(p, 1, p.x, p.y, p.z, p.vx, p.vy, p.vz);
    for (const s of Ic.L) if (s && !s.dead) fn(s, 2, s.p.x, s.p.y, s.p.z, s.v.x, s.v.y, s.v.z);
    for (const o of Br.L) if (!o.air && o.cr > 14) fn(o, 3, o.cx, o.cy, o.cz, 0, 0, 0);
  };
  const NAME = [['客机', 'AIRLINER'], ['直升机', 'HELO'], ['敌机', 'BANDIT'], ['地标', 'LANDMARK'], ['大楼', 'BUILDING']];
  let sk = 0;
  const seek = (dt) => {
    const T = Fj.tgt;
    if (T) {
      const o = T.o;
      if (T.k === 2) (T.p.copy(o.p), T.v.copy(o.v));
      else if (T.k < 2) (T.p.set(o.x, o.y, o.z), T.v.set(o.vx || 0, o.vy || 0, o.vz || 0));
      if ((T.k === 2 && o.dead) || (T.k < 2 && (o.o || o.fall || o.w > 0))) Fj.tgt = null;
      else {
        a.copy(T.p).sub(S.pos);
        const l = a.length();
        if (l > 9500 || a.dot(S.F) < l * 0.5) Fj.tgt = null;
        else Fj.lock = clamp(Fj.lock + (a.dot(S.F) > l * 0.86 ? dt / 0.7 : -dt / 0.5), 0, 1);
      }
    }
    if ((sk -= dt) > 0) return;
    sk = 0.12;
    /* where the nose points at the ground or at a wall */
    let hit = null;
    a.copy(S.F);
    for (let t = 40, st = 9; t < 5200; t += st, st = 9 + t * 0.004) {
      b.copy(a).multiplyScalar(t).add(S.pos);
      if (b.y > 700) {
        if (a.y >= 0 && b.y > 720) break;
        continue;
      }
      if (solid(b.x, b.y, b.z)) {
        hit = b.clone();
        break;
      }
    }
    Fj.gnd = hit;
    if (Fj.tgt && !Fj.next) return;
    let best = null,
      bs = 1e9;
    const old = Fj.tgt?.o;
    each((o, k, x, y, z, vx, vy, vz) => {
      if (Fj.next && o === old) return;
      a.set(x - S.pos.x, y - S.pos.y, z - S.pos.z);
      const l = a.length();
      if (l > (k === 3 ? 4200 : 7500) || l < 60) return;
      const cs = a.dot(S.F) / l;
      if (cs < (k === 3 ? 0.985 : 0.93)) return;
      /* what can fight back comes first, then what flies, then what stands */
      const sc = (1 - cs) * 900 + l * 0.004 + [6, 6, -30, 40][k];
      if (sc < bs) {
        bs = sc;
        best = { o, k, p: V3(x, y, z), v: V3(vx, vy, vz) };
      }
    });
    if (best || Fj.next) {
      Fj.tgt = best;
      Fj.lock = 0;
    }
    Fj.next = 0;
  };

  /* ================= weapons ================= */
  const pay = (n) => {
    Fj.harm += n;
    Fj.calm = 0;
  };
  /* a warhead goes off: air burst or against something */
  const burst = (p, v, pow, big) => {
    const n = v.lengthSq() > 1 ? v.clone().normalize() : V3(0, -1, 0);
    if (big) Bl.boom(p.clone(), 25, { v: v.clone().multiplyScalar(0.3) });
    Bd.blast(p, big ? 36 : 21, pow * 1.5, n);
    Db.blast(p, big ? 34 : 14);
    if (!big) Bd.poke(p, v, Math.min(330, v.length()), 2.6, 1);
    /* columns go with it: a few hits at the same height and the whole tower comes down */
    const w = Bd.where(p.x + n.x * 2, p.y, p.z + n.z * 2) || Bd.where(p.x, p.y, p.z) || Bd.where(p.x - n.x * 3, p.y - 3, p.z - n.z * 3);
    if (w && Fw.can(w.B)) {
      const l = Math.hypot(n.x, n.z) || 1;
      Fw.fell(w.B, p.y, n.x / l, n.z / l, big ? 0.34 : 0.17, big ? 1.4 : 0.5);
      if (w.B.F) w.B.F.hit = { t: G.t, dx: n.x / l, dz: n.z / l, om: big ? 0.05 : 0.04 };
    }
    for (const o of [...Br.near(p.x, p.z, big ? 30 : 14)]) {
      const l = Math.hypot(o.cx - p.x, o.cy - p.y, o.cz - p.z) - o.cr;
      if (l > (big ? 20 : 9)) continue;
      Br.hit(o, V3(p.x, p.y, p.z), big ? 17 : 9.5, n.clone().multiplyScalar(big ? 85 : 70), big ? 3 : 2.2);
      if (!big) Br.bore(o, V3(p.x, p.y, p.z), v.clone(), 3.6, 26000);
    }
    if (p.y < City.ground(p.x, p.z) + 9) Bl.mark(p, big ? 17 : 9);
    pay(big ? 16 : 10);
  };
  const kill = (T, p, v) => {
    const o = T.o;
    if (T.k === 2) Ic.crash(o, p.clone(), v);
    else if (T.k === 1) Ft.down(o, v);
    else if (T.k === 0 && !o.o) {
      const u1 = v.clone().multiplyScalar(0.35).add(V3(o.vx || 0, o.vy || 0, o.vz || 0).multiplyScalar(0.65));
      Ft.smash(o, o.T, V3(o.x + rn() * 4, o.y + rn(), o.z + rn() * 4), u1, Math.random() < 0.5 ? 'hull' : Math.random() < 0.5 ? 'wingL' : 'wingR', 2.4);
    }
    if (T.k < 3) Fj.kills++;
    if (T.k < 2) pay(30);
    if (T.k === 2) Fj.ks = G.t;
  };
  const shoot = () => {
    if (Fj.msl <= 0 || (Fj.mt || 0) > G.t) return;
    Fj.mt = G.t + 0.45;
    const T0 = Fj.tgt && Fj.lock > 0.55 ? Fj.tgt : null,
      p0 = T0 ? null : Fj.gnd ? Fj.gnd.clone() : S.F.clone().multiplyScalar(6000).add(S.pos),
      T = T0 || { k: 4, p: p0, v: V3(), o: null };
    if (T.k === 3) {
      /* a landmark: not its middle but the place one looks at, if one looks at it */
      const g = Fj.gnd;
      if (g && Math.hypot(g.x - T.o.cx, g.y - T.o.cy, g.z - T.o.cz) < T.o.cr) T.p.copy(g);
    }
    const near = T0 && T.k < 3 && T.p.distanceTo(S.pos) < 1900 ? 1 : 0;
    const free = (k) => ['R', 'L'].some((sd) => (k ? [3] : [0, 1, 2]).some((i) => !Fj.ac.ms[sd + i]?.gone));
    const k = near && free(1) ? 1 : free(0) ? 0 : 1;
    k ? (Fj.so = 1.4) : (Fj.bo = 1.5);
    const live = { p: T.p, v: T.v, own: T.k === 2 ? T.o.own : null, hit: null, T };
    if (T.k !== 2 && T.k < 3) live.upd = T.o;
    live.hit = (p, v, w) => {
      if (w === 'target' && T.k < 3) kill(T, p, v);
      else burst(p, v, 40, 0);
    };
    Ic.launch(Fj.s, k, live);
    Fj.msl--;
    Fj.rel = 0;
    pay(1);
    Fj.last = T;
  };
  const B = [];
  const drop = () => {
    if (Fj.bmb <= 0 || (Fj.bt || 0) > G.t) return;
    const m = Fj.bp.find((x) => !x.visible);
    if (!m) return;
    Fj.bt = G.t + 0.22;
    Fj.bo = 1.2;
    Fj.bmb--;
    Fj.reb = 0;
    Fj.sd = -(Fj.sd || 1);
    a.set(0.5 * Fj.sd, -1.3, -0.7).applyQuaternion(S.q).add(S.pos);
    m.visible = true;
    B.push({ m, p: a.clone(), v: S.vel.clone().addScaledVector(S.U, -5), q: S.q.clone(), t: 0 });
    Snd.play('thud', 0.6, 1.4);
    pay(1);
  };
  const bombs = (dt) => {
    for (let i = B.length - 1; i >= 0; i--) {
      const o = B[i];
      o.t += dt;
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 4));
      let hit = 0;
      for (let k = 0; k < n && !hit; k++) {
        const h = dt / n;
        o.v.y -= 9.81 * h;
        o.v.multiplyScalar(1 - 0.02 * h);
        o.p.addScaledVector(o.v, h);
        if (solid(o.p.x, o.p.y, o.p.z)) hit = 1;
      }
      /* the fins turn its nose into the way it falls */
      q1.setFromUnitVectors(a.set(0, 0, -1), b.copy(o.v).normalize());
      o.q.slerp(q1, Math.min(1, dt * 1.6));
      o.m.position.copy(o.p);
      o.m.quaternion.copy(o.q);
      if (hit || o.t > 40) {
        o.m.visible = false;
        B.splice(i, 1);
        if (hit) {
          Rx.blast(o.p, o.v.clone().multiplyScalar(0.1), 14);
          burst(o.p, o.v, 95, 1);
        }
      }
    }
  };
  /* where a bomb let go now would strike */
  const fallAt = () => {
    b.copy(S.pos);
    c.copy(S.vel).addScaledVector(S.U, -5);
    for (let i = 0; i < 90; i++) {
      c.y -= 9.81 * 0.16;
      b.addScaledVector(c, 0.16);
      if (b.y < 700 && solid(b.x, b.y, b.z)) return b;
    }
    return null;
  };
  /* rounds of twenty millimetres against walls, glass, aircraft */
  let chip = 0;
  const round = (p0, p1, s) => {
    for (const x of Ic.L) if (x && !x.dead && x.p.distanceToSquared(p1) < 900) {
      const t = clamp(a.copy(x.p).sub(p0).dot(b.copy(p1).sub(p0)) / Math.max(1, b.lengthSq()), 0, 1);
      if (c.copy(p0).lerp(p1, t).distanceTo(x.p) < 5.2) {
        for (let i = 0; i < 4; i++) Fx.emit({ p: c, v: V3(x.v.x + rn() * 60, x.v.y + rn() * 60, x.v.z + rn() * 60), s: 0.04, type: 2, life: 0.4, a: 1.6, c: [1, 0.7, 0.35], drag: 1, streak: 0.02 });
        x.gh = (x.gh || 0) + 1;
        if (x.gh > 9) kill({ k: 2, o: x }, x.p.clone(), s.v);
        return true;
      }
    }
    for (const x of Ft.L) if (!x.o && !(x.w > 0) && (x.x - p1.x) ** 2 + (x.y - p1.y) ** 2 + (x.z - p1.z) ** 2 < 2500) {
      a.set(x.x, x.y, x.z);
      const t = clamp(b.copy(a).sub(p0).dot(d.copy(p1).sub(p0)) / Math.max(1, d.lengthSq()), 0, 1);
      if (c.copy(p0).lerp(p1, t).distanceTo(a) < 9) {
        x.gh = (x.gh || 0) + 1;
        if (x.gh > 16) kill({ k: 0, o: x }, a.clone(), s.v);
        return true;
      }
    }
    if (p1.y > 700) return false;
    const n = Math.ceil(p0.distanceTo(p1) / 3);
    for (let i = 1; i <= n; i++) {
      c.copy(p0).lerp(p1, i / n);
      if (!solid(c.x, c.y, c.z)) continue;
      const w = c.y < GY + 1 && City.cls(c.x, c.z) <= 0;
      if (Math.random() < 0.6) Fx.emit({ p: c.clone(), v: V3(rn() * 7 - s.v.x * 0.012, 3 + Math.random() * 5, rn() * 7 - s.v.z * 0.012), s: 0.25, gs: w ? 1.6 : 2.4, type: 0, life: w ? 0.9 : 1.1, a: 0.42, c: w ? [0.85, 0.9, 0.93] : [0.5, 0.47, 0.42], drag: 1.4, buoy: w ? -9 : 0 });
      for (let j = 0; j < 2; j++) Fx.emit({ p: c.clone(), v: V3(rn() * 40, rn() * 30 + 10, rn() * 40), s: 0.03, type: 2, life: 0.3, a: 1.4, c: [1, 0.75, 0.4], drag: 1.5, streak: 0.018 });
      if (!w && chip <= 0) {
        /* twelve times a second the wall really gives way */
        chip = 0.085;
        a.copy(s.v).normalize();
        Bd.poke(c.clone(), s.v.clone().multiplyScalar(0.12), 120, 1.15);
        const o = Br.at(c.x, c.y, c.z);
        if (o) for (const q of Br.near(c.x, c.z, 1)) Br.hit(q, c.clone(), 0.9, a.clone().multiplyScalar(30), 0.6);
        pay(0.3);
      }
      return true;
    }
    return false;
  };
  const arms = (dt) => {
    chip -= dt;
    const s = Fj.s;
    Fj.trg = !!(K[' '] || Fj.mg);
    a.set(1.72, 0.34, -3.6).applyQuaternion(S.q).add(S.pos);
    b.copy(S.F);
    /* a computer helps the last degree */
    if (Fj.tgt && Fj.tgt.k !== 3) {
      const D = Fj.tgt.p.distanceTo(S.pos);
      if (D < 1500) {
        c.copy(Fj.tgt.p).addScaledVector(d.copy(Fj.tgt.v).sub(S.vel), D / 1010).sub(a).normalize();
        if (c.dot(S.F) > 0.9945) b.copy(c);
      }
    }
    s.aim = Fj.trg ? 'x' : '';
    Rx.gun(s.gun, Fj.trg, a, b, S.vel, dt, { hit: round });
    if (Fj.trg) S.shake = Math.max(S.shake || 0, 0.16);
    if (K.e || Fj.mm) shoot();
    if (K.q && !Fj.kq) Fj.next = 1;
    Fj.kq = K.q;
    if (K.x || K.g) drop();
    bombs(dt);
    /* the ground crew never sleeps */
    Fj.rel += dt;
    if (Fj.msl < 8 && Fj.rel > (Fj.msl ? 5 : 3)) {
      Fj.rel = 0;
      Fj.msl = 8;
      Fj.ac.ms = {};
      Fj.ac.dirty = true;
    }
    Fj.reb += dt;
    if (Fj.bmb < 12 && Fj.reb > 3.2) {
      Fj.reb = 0;
      Fj.bmb = 12;
    }
    /* targets that move are followed by the missiles on their way */
    for (const m of Rx.M) {
      const o = m.tgt?.upd;
      if (o) (m.tgt.p.set(o.x, o.y, o.z), m.tgt.v.set(o.vx || 0, o.vy || 0, o.vz || 0));
    }
    if (s.sm) Rx.lay(s.sm, a.set(0, 0, 7).applyQuaternion(S.q).add(S.pos), 0.6, null);
  };

  Fj.flare = () => {
    if (Fj.dead || Ic.fl <= 0 || !Fj.s || Fj.s.fdo) return;
    Ic.fl--;
    Ic.drop(Fj.s, 6, 0.11);
  };
  /* ================= who comes ================= */
  const say = (L, o) => Atc.talk(L, { pri: 6, wait: 14, ...o });
  const law = (dt) => {
    const m = Atc.mood;
    Fj.wt = (Fj.wt || 0) - dt;
    if (m === 'calm') return void (Fj.harm = 0);
    if (Ic.ph) return;
    Fj.calm += dt;
    if (Fj.calm > 12) Fj.harm = Math.max(0, Fj.harm - dt * 3);
    if (m === 'mad') {
      if (Fj.wt <= 0 && (Fj.age = (Fj.age || 0) + dt) > 7) {
        Fj.wt = 34;
        Ic.hunt(++Fj.wave);
        say(Fj.wave > 1 ? ['jK3'] : ['jS1', 'jS1r']);
        if (Fj.wave < 2) Nw.tell?.('jw', '[[一架 F-22 失控]]，空军起飞拦截', '[[An F-22 has gone rogue]], the Air Force is on its way', 1);
      }
      return;
    }
    if (Fj.harm > 40 && !Fj.warned) {
      Fj.warned = 1;
      say(['jW1']);
    } else if (Fj.harm > 90 && Fj.warned === 1) {
      Fj.warned = 2;
      say(['jW2']);
    } else if (Fj.harm > 140 && Fj.wt <= 0) {
      Fj.warned = 0;
      Fj.harm = 0;
      Fj.wt = 70;
      Ic.hunt(++Fj.wave);
      say(['jS1', 'jS1r']);
      Nw.tell?.('jw' + Fj.wave, '[[F-22 攻击市区]]，空军两架战机起飞拦截', '[[An F-22 attacks the city]], two fighters are sent to stop it', 1);
    }
  };

  /* ================= the camera behind it ================= */
  const cp = V3(),
    cu = V3(0, 1, 0),
    lk = V3();
  Fj.camera = (cm, dt, cut, look, zoom, still) => {
    const s = Fj.s;
    if (Fj.cut) {
      cut = true;
      Fj.cut = 0;
    }
    cm.near = 0.6;
    if (Fj.dead) {
      a.copy(s.p).sub(cm.position);
      const l = a.length();
      if (l > 70) cm.position.addScaledVector(a, Math.min(1, dt * 0.8) * (1 - 70 / l));
      const g = City.top(cm.position.x, cm.position.z) + 6;
      if (cm.position.y < g) cm.position.y = mix(cm.position.y, g, Math.min(1, dt * 4));
      lk.lerp(s.p, 1 - Math.exp(-dt * 5));
      cm.up.set(0, 1, 0);
      cm.lookAt(lk);
      return;
    }
    const V = S.V;
    if (Fj.view === 2) {
      /* a man on the street: he stands where one can see the sky, turns his head after it, and is moved on when it is gone */
      const w = (Fj.st ??= { p: V3(), l: V3(), t: 0, on: 0 });
      a.copy(S.pos).sub(w.p);
      const gone = a.length() > 1500 && a.dot(S.vel) > 0;
      if (cut || !w.on || gone || (w.t += dt) > 26) {
        w.on = 1;
        w.t = 0;
        f.copy(S.vel).setY(0);
        const vh = Math.max(60, f.length());
        f.divideScalar(vh || 1);
        if (!(f.lengthSq() > 0.5)) f.copy(S.F).setY(0).normalize();
        r3.set(-f.z, 0, f.x);
        const lead = clamp(vh * 4.6, 500, 1500);
        let bs = 1e9;
        for (let i = 0; i < 260; i++) {
          const z0 = (Math.random() < 0.5 ? -1 : 1) * rnd(26, 95),
            k = rnd(-260, 260),
            px = S.pos.x + f.x * (lead + k) + r3.x * z0,
            pz = S.pos.z + f.z * (lead + k) + r3.z * z0,
            gy = City.ground(px, pz);
          if (City.cls(px, pz) <= 0 || City.top(px, pz) > gy + 0.6) continue;
          /* free ground around him, houses not far, and a free view back along the way it comes */
          let sc = Math.abs(Math.abs(z0) - 48) * 0.35;
          for (let j = 0; j < 8; j++) {
            const q = (j / 8) * TAU,
              cx = Math.cos(q),
              cz = Math.sin(q);
            if (City.top(px + cx * 4, pz + cz * 4) > gy + 1.5) sc += 40;
            if (City.top(px + cx * 20, pz + cz * 20) > gy + 6) sc -= 3;
          }
          for (let j = 1; j < 9; j++) {
            const h = City.top(px - f.x * j * 24, pz - f.z * j * 24) - gy;
            sc += Math.max(0, h - 1.7 - (S.pos.y - gy) * ((j * 24) / lead) * 1.4) * 1.5;
          }
          if (sc < bs) {
            bs = sc;
            w.p.set(px, gy + 1.72, pz);
          }
        }
        if (bs > 1e8) w.p.set(S.pos.x + f.x * lead, City.top(S.pos.x + f.x * lead, S.pos.z + f.z * lead) + 1.72, S.pos.z + f.z * lead);
        w.l.copy(S.pos);
        Fj.sc = 1;
      }
      cm.near = 0.12;
      /* the head is a little slower than the aircraft */
      w.l.lerp(S.pos, 1 - Math.exp(-dt * 16));
      const D = w.l.distanceTo(w.p);
      cm.position.copy(w.p);
      cm.up.set(0, 1, 0);
      cm.lookAt(w.l);
      const fv = clamp(13500 / Math.max(60, D), 13, 72) * zoom;
      cm.fov = Fj.sc ? fv : mix(cm.fov, fv, 1 - Math.exp(-dt * 3));
      Fj.sc = 0;
      const sh = Math.min(1.6, (Bl.shake || 0) * 1.5),
        t = G.t * 21;
      cm.rotateX((Math.sin(t * 1.3) + Math.sin(t * 2.17 + 1)) * 0.0042 * sh + Math.sin(G.t * 1.1) * 0.0012);
      cm.rotateY((Math.sin(t * 1.1 + 2) + Math.sin(t * 1.9)) * 0.0042 * sh + Math.sin(G.t * 0.8) * 0.0014);
      cm.updateProjectionMatrix();
      return;
    }
    if (Fj.view === 1) {
      /* in the seat */
      cm.position.set(0, 1.12, -5.5).applyQuaternion(S.q).add(S.pos);
      cm.quaternion.copy(S.q);
      cm.rotateY(-look.x);
      cm.rotateX(-look.y);
      cm.near = 0.08;
      cm.fov = 68;
      cm.updateProjectionMatrix();
      return;
    }
    /* it follows the way it flies with a little delay: the aircraft swings in the picture, the world does not */
    f.copy(S.F).multiplyScalar(0.62).addScaledVector(a.copy(S.vel).normalize(), 0.38).normalize();
    if (cut || !Fj.cv) {
      Fj.cv = f.clone();
      cu.set(0, 1, 0);
    } else Fj.cv.lerp(f, 1 - Math.exp(-dt * 5.2)).normalize();
    /* the horizon tips with it, but only a part of the way */
    u.copy(S.U);
    if (u.y < -0.2) u.y *= 0.4;
    u.multiplyScalar(0.5).add(a.set(0, 1, 0)).normalize();
    cu.lerp(u, 1 - Math.exp(-dt * 4)).normalize();
    const r = (17.5 + V * 0.012 + s.ab * 2.4) * zoom,
      back = K?.c ? Math.PI : 0;
    d.copy(Fj.cv);
    c.crossVectors(d, cu).normalize();
    u.crossVectors(c, d);
    d.applyAxisAngle(u, -(look.x + back));
    c.crossVectors(d, u).normalize();
    d.applyAxisAngle(c, -look.y);
    cm.position.copy(S.pos).addScaledVector(d, -r).addScaledVector(u, 3.6 * zoom + 0.4);
    const g = City.ground(cm.position.x, cm.position.z) + 1.5;
    if (cm.position.y < g) cm.position.y = g;
    cm.up.copy(u);
    lk.copy(S.pos).addScaledVector(d, 60).addScaledVector(u, 2.2);
    cm.lookAt(lk);
    /* speed is felt: it widens and trembles */
    const fv = 58 + clamp((V - 150) * 0.03, 0, 11) + s.ab * 6;
    cm.fov = cut ? fv : mix(cm.fov, fv, 1 - Math.exp(-dt * 4));
    const sh = clamp((S.shake || 0) * 0.5 + (Bl.shake || 0) * 0.5 + ss(4, 9, s.g) * 0.18 + ss(260, 420, V) * 0.12 * ss(500, 60, S.pos.y) + s.ab * 0.05, 0, 1.4);
    if (sh > 0.01 && dt > 0) {
      const t = G.t * 17;
      cm.rotateX((Math.sin(t * 1.3) + Math.sin(t * 2.17 + 1)) * 0.0024 * sh);
      cm.rotateY((Math.sin(t * 1.1 + 2) + Math.sin(t * 1.9)) * 0.0024 * sh);
      cm.rotateZ(Math.sin(t * 0.8) * 0.0016 * sh);
    }
    S.shake = Math.max(0, (S.shake || 0) - dt * 2);
    cm.updateProjectionMatrix();
    void still;
  };

  /* ================= the green glass =================
     only lines, thin, and only what one needs: where it goes, how fast, how high, what is locked, what is left */
  let HC = null,
    hx = null;
  const hud = () => {
    if (!HC) {
      HC = document.createElement('canvas');
      HC.id = 'fjh';
      HC.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
      document.body.append(HC);
      hx = HC.getContext('2d');
    }
    return HC;
  };
  const scr = (p, cm, o) => {
    o.copy(p).project(cm);
    return o.z < 1 && o.z > -1;
  };
  let ht = 0;
  Fj.draw = (cm, hide, zh) => {
    if (!Fj.on || !HC) return;
    const W = innerWidth,
      H = innerHeight,
      now = performance.now();
    if (HC.width !== W || HC.height !== H) {
      HC.width = W;
      HC.height = H;
    }
    if (now - ht < 15) return;
    ht = now;
    const g = hx;
    g.clearRect(0, 0, W, H);
    if (hide || Fj.dead) return;
    const k = clamp(H / 900, 0.7, 1.35),
      s = Fj.s,
      GR = 'rgba(116,255,164,.86)',
      DIM = 'rgba(116,255,164,.42)',
      RD = 'rgba(255,92,74,.95)';
    g.lineWidth = 1.5 * k;
    g.strokeStyle = GR;
    g.fillStyle = GR;
    g.shadowColor = 'rgba(0,30,14,.75)';
    g.shadowBlur = 3;
    g.font = `600 ${14 * k}px "B612 Mono",ui-monospace,Consolas,monospace`;
    g.textBaseline = 'middle';
    const line = (...p) => {
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
      g.stroke();
    };
    /* the nose */
    a.copy(S.F).multiplyScalar(4000).add(S.pos);
    if (scr(a, cm, b)) {
      const x = (b.x * 0.5 + 0.5) * W,
        y = (0.5 - b.y * 0.5) * H;
      g.beginPath();
      g.arc(x, y, 21 * k, 0, TAU);
      g.stroke();
      line(x - 30 * k, y, x - 21 * k, y);
      line(x + 21 * k, y, x + 30 * k, y);
      line(x, y - 30 * k, x, y - 21 * k);
      g.fillRect(x - 1, y - 1, 2, 2);
      /* pitch lines: the horizon and ten degrees above and below, faint */
      const bk = Math.atan2(-S.R.y, S.U.y),
        pt = Math.asin(clamp(S.F.y, -1, 1)) / DEG,
        ppd = H / (cm.fov || 60);
      g.save();
      g.translate(x, y);
      g.rotate(-bk);
      g.strokeStyle = DIM;
      g.fillStyle = DIM;
      for (let q = Math.ceil((pt - 11) / 10) * 10; q <= pt + 11; q += 10) {
        const yy = (pt - q) * ppd,
          w = (q ? 62 : 120) * k,
          i0 = 46 * k;
        if (Math.abs(yy) > 190 * k) continue;
        if (q < 0) g.setLineDash([7 * k, 5 * k]);
        line(-w - i0, yy, -i0, yy);
        line(i0, yy, w + i0, yy);
        g.setLineDash([]);
        if (q) {
          g.textAlign = 'left';
          g.fillText(Math.abs(q), w + i0 + 6 * k, yy);
        }
      }
      g.restore();
      g.strokeStyle = GR;
      g.fillStyle = GR;
      /* speed left, height right */
      const box = (bx, by, t, al, sub) => {
        const w = 74 * k,
          h = 25 * k;
        g.strokeRect(al === 'r' ? bx - w : bx, by - h / 2, w, h);
        g.textAlign = al === 'r' ? 'right' : 'left';
        g.font = `700 ${17 * k}px "B612 Mono",ui-monospace,Consolas,monospace`;
        g.fillText(t, al === 'r' ? bx - 7 * k : bx + 7 * k, by + 1);
        g.font = `600 ${12.5 * k}px "B612 Mono",ui-monospace,Consolas,monospace`;
        g.fillStyle = DIM;
        sub.forEach((q, i) => g.fillText(q, al === 'r' ? bx - 5 * k : bx + 5 * k, by + (26 + i * 17) * k));
        g.fillStyle = GR;
      };
      box(x - 205 * k, y, Math.round(S.V * 3.6), 'r', [`M ${(S.V / 340).toFixed(2)}`, `G ${s.g.toFixed(1)}`, s.ab > 0.05 ? (zh ? '加力' : 'AB') : `${Math.round(S.thr * 100)}%`]);
      box(x + 205 * k, y, Math.round(S.pos.y - City.ground(S.pos.x, S.pos.z)), 'l', [`${S.vel.y >= 0 ? '+' : ''}${Math.round(S.vel.y)} m/s`]);
      /* heading */
      const hd = S.hdg();
      g.textAlign = 'center';
      const hy = y - 218 * k;
      for (let q = Math.ceil((hd - 24) / 5) * 5; q <= hd + 24; q += 5) {
        const xx = x + (q - hd) * 7 * k,
          m = ((q % 360) + 360) % 360;
        line(xx, hy, xx, hy + (q % 10 ? 5 : 9) * k);
        if (q % 10 === 0) g.fillText(m % 90 ? String(m / 10).padStart(2, '0') : 'NESW'[m / 90], xx, hy - 9 * k);
      }
      line(x - 5 * k, hy + 17 * k, x, hy + 11 * k, x + 5 * k, hy + 17 * k);
      g.fillStyle = GR;
      if (Fj.hp < 3) {
        g.fillStyle = RD;
        g.textAlign = 'center';
        g.fillText(zh ? (Fj.hp < 2 ? '重伤' : '受损') : Fj.hp < 2 ? 'CRITICAL' : 'DAMAGED', x, y + 200 * k);
      }
    }
    /* bombs: where they would fall */
    if (S.F.y < 0.25 && S.pos.y < 3500 && (Fj.fa = (Fj.fa || 0) + 1) % 3 === 0) Fj.fp = fallAt()?.clone() || null;
    if (Fj.fp && S.F.y < 0.25 && scr(Fj.fp, cm, b)) {
      const x = (b.x * 0.5 + 0.5) * W,
        y = (0.5 - b.y * 0.5) * H;
      g.strokeStyle = DIM;
      g.beginPath();
      g.arc(x, y, 9 * k, 0, TAU);
      g.stroke();
      line(x - 15 * k, y, x - 9 * k, y);
      line(x + 9 * k, y, x + 15 * k, y);
      g.strokeStyle = GR;
    }
    /* the one that is watched, and an arrow to it when it is out of the picture */
    const T = Fj.tgt;
    if (T) {
      const v = scr(T.p, cm, b),
        L = Fj.lock > 0.55;
      g.strokeStyle = g.fillStyle = L ? RD : GR;
      const x = (b.x * 0.5 + 0.5) * W,
        y = (0.5 - b.y * 0.5) * H,
        D = T.p.distanceTo(S.pos);
      if (v && x > 0 && x < W && y > 0 && y < H) {
        const w = clamp((T.k === 3 ? T.o.cr : 12) / D * H, 13, 60) * k * (L ? 1 : 1.25 + 0.3 * Math.sin(now / 60)),
          e = w * 0.42;
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(x + i * w, y + j * (w - e), x + i * w, y + j * w, x + i * (w - e), y + j * w);
        g.textAlign = 'left';
        g.font = `600 ${12.5 * k}px "B612 Mono",ui-monospace,Consolas,monospace`;
        g.fillText(`${NAME[T.k][zh ? 0 : 1]} ${(D / 1000).toFixed(1)}km`, x + w + 7 * k, y - w + 5 * k);
        if (L) g.fillText(zh ? '锁定' : 'LOCK', x + w + 7 * k, y - w + 21 * k);
      }
    }
    /* one that is after you */
    const M = Ic.inb;
    for (const e of [...Ic.L.map((q) => q && !q.dead && q !== T?.o && [q.p, 0]), M && [M.p, 1]]) {
      if (!e) continue;
      a.copy(e[0]).sub(S.pos).applyQuaternion(q0.copy(cm.quaternion).conjugate());
      const an = Math.atan2(a.x, a.y),
        v = scr(e[0], cm, b),
        on = v && Math.abs(b.x) < 0.95 && Math.abs(b.y) < 0.95;
      g.strokeStyle = g.fillStyle = e[1] ? RD : 'rgba(255,176,74,.85)';
      if (on) {
        const x = (b.x * 0.5 + 0.5) * W,
          y = (0.5 - b.y * 0.5) * H,
          w = 11 * k;
        line(x, y - w, x + w, y, x, y + w, x - w, y, x, y - w);
      } else {
        const R = 175 * k,
          x = W / 2 + Math.sin(an) * R,
          y = H / 2 - Math.cos(an) * R;
        g.save();
        g.translate(x, y);
        g.rotate(an);
        g.beginPath();
        g.moveTo(0, -11 * k);
        g.lineTo(8 * k, 6 * k);
        g.lineTo(-8 * k, 6 * k);
        g.closePath();
        e[1] ? g.fill() : g.stroke();
        g.restore();
      }
    }
    if (M) {
      g.fillStyle = RD;
      g.textAlign = 'center';
      g.font = `700 ${19 * k}px "Noto Sans SC",system-ui,sans-serif`;
      if (Math.sin(now / 55) > -0.35) g.fillText(zh ? `导弹 ${(M.p.distanceTo(S.pos) / 1000).toFixed(1)} 公里   按 F` : `MISSILE ${(M.p.distanceTo(S.pos) / 1000).toFixed(1)} km   F`, W / 2, H * 0.72);
    }
    g.shadowBlur = 0;
  };
}
