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

  /* ================= what is said =================
     one subject has its own silence afterwards, so that nobody chatters: g the subject, cd how long it is quiet after, p how likely */
  const cdn = {};
  const one = (L) => L[(Math.random() * L.length) | 0];
  Fj.say = (g, L, cd = 10, p = 1, o = {}) => {
    if ((cdn[g] || -99) > G.t || Math.random() > p || !Fj.on || Fj.hero) return;
    cdn[g] = G.t + cd * (0.8 + Math.random() * 0.5);
    /* never the same one twice running */
    let k = one(L);
    if (k === cdn['_' + g]) k = one(L);
    cdn['_' + g] = k;
    Atc.talk(Array.isArray(k) ? k : [k], { pri: 5, wait: 5, ...o });
  };
  /* ================= getting in and out ================= */
  Fj.prep = () => {
    Fj.ac = Rp.make();
    G.scene.add(Fj.ac.g);
    Fj.ac.g.add(Rp.office().g);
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
    /* the big one, two of them: a bright round body with a dark nose, and the ribbon parachute that gives him time to get away */
    const w = new Hd.Hard(),
      cyl = (z0, z1, r, m) => w.mat(m).rev([0, 0, z0], [0, 0, z1], [[0, r], [Math.abs(z1 - z0), r]], 32);
    /* 3.6 m long and a third of a metre thick: pale nose, bare metal body in sections, a tail kit with four broad fins that can turn */
    w.mat([0.74, 0.74, 0.7, 0.46, 0.05]).rev([0, 0, -1.8], [0, 0, 1.8], [[0, 0.012], [0.03, 0.045], [0.1, 0.078], [0.24, 0.115], [0.44, 0.146], [0.66, 0.162], [0.78, 0.166]], 32, { smooth: true });
    w.mat([0.6, 0.61, 0.62, 0.36, 0.8]).rev([0, 0, -1.8], [0, 0, 1.8], [[0.79, 0.167], [0.8, 0.17], [2.32, 0.17], [2.33, 0.167]], 32);
    w.mat([0.42, 0.43, 0.43, 0.5, 0.55]).rev([0, 0, -1.8], [0, 0, 1.8], [[2.34, 0.167], [2.36, 0.17], [3.1, 0.164], [3.42, 0.14], [3.58, 0.118], [3.6, 0.1], [3.6, 0]], 32);
    cyl(-1.03, -1.0, 0.1712, [0.09, 0.09, 0.09, 0.5, 0.3]);
    cyl(-0.62, -0.57, 0.1716, [0.5, 0.045, 0.03, 0.5, 0]);
    cyl(-0.18, -0.165, 0.1713, [0.1, 0.1, 0.1, 0.5, 0.3]);
    cyl(0.27, 0.285, 0.1713, [0.1, 0.1, 0.1, 0.5, 0.3]);
    cyl(0.53, 0.565, 0.1718, [0.09, 0.09, 0.09, 0.5, 0.3]);
    /* covers with their screws, the two eyes it hangs on, the plug that is torn out when it leaves */
    for (const [an, z, l, q] of [[0.5, -0.42, 0.2, 0.05], [2.6, -0.4, 0.13, 0.07], [3.9, 0.08, 0.24, 0.05], [5.4, 0.1, 0.1, 0.06]]) {
      const x = Math.cos(an),
        y = Math.sin(an);
      w.mat([0.52, 0.53, 0.53, 0.42, 0.7]).block([x * 0.17, y * 0.17, z], [x * 0.004, y * 0.004, 0], [-y * q, x * q, 0], [0, 0, l]);
      for (const i of [-1, 1]) for (const j of [-1, 1]) w.mat([0.16, 0.16, 0.16, 0.4, 0.8]).block([x * 0.173 - y * q * 0.82 * i, y * 0.173 + x * q * 0.82 * i, z + j * l * 0.88], [x * 0.0025, y * 0.0025, 0], [-y * 0.005, x * 0.005, 0], [0, 0, 0.005]);
    }
    for (const z of [-0.5, 0.26]) w.mat([0.2, 0.2, 0.2, 0.35, 0.9]).block([0, 0.19, z], [0.012, 0, 0], [0, 0.024, 0], [0, 0, 0.03]);
    w.mat([0.03, 0.03, 0.03, 0.7, 0]).block([0, 0.178, -0.12], [0.03, 0, 0], [0, 0.012, 0], [0, 0, 0.05]);
    for (let i = 0; i < 4; i++) {
      const an = Math.PI / 4 + (i * Math.PI) / 2,
        x = Math.cos(an),
        y = Math.sin(an);
      w.mat([0.56, 0.57, 0.58, 0.38, 0.75]).block([x * 0.265, y * 0.265, 1.36], [x * 0.115, y * 0.115, 0.03], [-y * 0.007, x * 0.007, 0], [0, 0, 0.22]);
      w.mat([0.2, 0.2, 0.2, 0.4, 0.8]).block([x * 0.16, y * 0.16, 1.36], [x * 0.02, y * 0.02, 0], [-y * 0.018, x * 0.018, 0], [0, 0, 0.05]);
    }
    const c = new Hd.Hard();
    c.mat([0.72, 0.7, 0.64, 0.95, 0]);
    /* rings of cloth with air between them, and the lines */
    for (let i = 0; i < 6; i++) {
      const r0 = 0.35 + i * 0.44,
        z = (r) => 7.6 - r * r * 0.17;
      c.rev([0, 0, z(r0)], [0, 0, z(r0 + 0.34)], [[0, r0], [z(r0) - z(r0 + 0.34) || 0.01, r0 + 0.34]], 28, { smooth: true });
    }
    const line = [];
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * TAU;
      line.push(0, 0, 1.78, Math.cos(t) * 2.86, Math.sin(t) * 2.86, 6.2);
    }
    const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3)),
      body = new THREE.Mesh(w.geo(false), Hd.mat()),
      cg = c.geo(false),
      chute = new THREE.Mesh(cg, Hd.mat()),
      /* the same cloth seen from inside */
      ci = cg.clone(),
      nr = ci.attributes.normal;
    for (let i = 0; i < nr.array.length; i++) nr.array[i] *= -1;
    if (ci.index) for (let i = 0, t; i < ci.index.count; i += 3) (t = ci.index.array[i]), (ci.index.array[i] = ci.index.array[i + 1]), (ci.index.array[i + 1] = t);
    else
      for (const k in ci.attributes) {
        const A = ci.attributes[k],
          s = A.itemSize;
        for (let i = 0; i < A.count; i += 3) for (let j = 0, t; j < s; j++) (t = A.array[i * s + j]), (A.array[i * s + j] = A.array[(i + 1) * s + j]), (A.array[(i + 1) * s + j] = t);
      }
    chute.add(new THREE.Mesh(ci, Hd.mat()));
    chute.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x8a8678 })));
    body.add(chute);
    body.visible = false;
    body.castShadow = chute.castShadow = true;
    body.userData.fz = chute.userData.fz = 1;
    G.scene.add(body);
    N1 = { m: body, c: chute, on: 0, p: V3(), v: V3(), q: new THREE.Quaternion(), t: 0 };
  };
  let N1 = null;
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
    Object.assign(Fj.flt, { eng: 0, ctl: 0, hud: 0 });
    s.wd = null;
    Fj.dead = 0;
    Fj.msl = 8;
    Fj.bmb = 12;
    Fj.nks = 2;
    Fj.nb = Fj.nq = 0;
    watchB(0);
    if (N1) (N1.on = 0), (N1.m.visible = false);
    Fj.nkt = 0;
    Fj.rel = Fj.reb = 0;
    Fj.tgt = null;
    Fj.lock = 0;
  };
  Fj.begin = (P) => {
    Fj.on = 1;
    Fj.shot = Fj.seen = Fj.bt = Fj.lt = 0;
    Fj.harm = Fj.kills = Fj.cost = Fj.warned = Fj.wave = 0;
    Fj.calm = 0;
    Jet.root.visible = false;
    Fj.home = P;
    place(P[0], Math.max(P[1], 420), P[2], P[3], 190);
    Fj.cv = null;
    hud().hidden = false;
    for (const k in cdn) delete cdn[k];
    cdn.view = G.t + 25;
    if (!Fj.hero) Fj.say('go', ['fB1', 'fB2', 'fB3', ['fB4', 'fB1']], 99, 1, { delay: 2.5 });
  };
  Fj.end = () => {
    if (!Fj.on) return;
    Hr.end();
    Fj.on = 0;
    if (BL) BL.hidden = true;
    Fj.ac.g.visible = false;
    for (const t of Fj.s?.tip || []) if (t) t.live = 0;
    for (const o of B) o.m.visible = false;
    B.length = 0;
    if (N1) (N1.on = 0), (N1.m.visible = false);
    Jet.root.visible = true;
    hud().hidden = true;
  };

  /* ================= flying ================= */
  const BW = { v: 0, r: 0, p: 0, y: 0, k: 0, x: 0, z: 0 };
  Fj.step = (dt, keys) => {
    if (Fj.hero) return Hr.step(dt, keys);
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
      const e = 1 - Math.exp(-h * 11),
        F = Fj.flt,
        /* a computer that has been shaken gives the stick only half of what it asks, and pulls to one side */
        bad = F.ctl > 0 ? ss(0, 0.5, F.ctl) : 0;
      s.ip = (s.ip || 0) + (ip * (1 - 0.5 * bad) + bad * 0.12 * Math.sin(G.t * 11) - (s.ip || 0)) * e;
      s.ir = (s.ir || 0) + (ir * (1 - 0.5 * bad) + bad * F.sd * (0.24 + 0.2 * Math.sin(G.t * 7.3)) - (s.ir || 0)) * e;
      s.iy = (s.iy || 0) + (iy - (s.iy || 0)) * e;
      /* 24.39: he wants the feel of the jets in GTA V, a little slower: it answers at once, stops at once and goes where the nose points, 24.40: up, down and turning were too slow for him at speed, so the nose always comes round at 40 degrees a second or more */
      const gl = Math.max(Math.min(14, (V * V) / (54 * 54)), Math.min(26, V * 0.078) * ss(110, 170, V)) + 2 * ss(150, 80, V),
        f0 = a.copy(S.vel).divideScalar(V || 1),
        bank = Math.atan2(-S.R.y, S.U.y);
      /* in a turn it holds its height by itself as far as the bank allows */
      const hold = Math.abs(s.ip) < 0.15 ? clamp(1 / Math.max(0.42, Math.cos(clamp(bank, -1.15, 1.15))), 1, 2.4) * Math.max(0, Math.sqrt(1 - f0.y * f0.y)) * (S.U.y > 0 ? 1 : 0.2) : 1;
      const gw = clamp(hold + s.ip * (s.ip > 0 ? gl - 1 : 1 + gl * 0.62), -gl * 0.62, gl),
        wpT = ((gw * 9.81 - 9.81 * S.U.y) / Math.max(V, 60)) * 1,
        wrT = s.ir * mix(2.5, 4.8, ss(70, 190, V)) - (Math.abs(ir) < 0.01 && Math.abs(bank) < 0.5 && Math.abs(ip) < 0.01 ? bank * 0.55 : 0),
        wyT = s.iy * mix(1, 0.78, ss(110, 330, V));
      /* a blast: it throws him about, and for seconds his hand on the stick counts for little */
      const bl = Nk.push(BW),
        kb = bl ? 1 - BW.k : 1;
      s.wp += ((bl ? wpT * kb + BW.p : wpT) - s.wp) * (1 - Math.exp(-h * 11.5));
      s.wr += ((bl ? wrT * kb + BW.r : wrT) - s.wr) * (1 - Math.exp(-h * 12.5));
      s.wy += ((bl ? wyT * kb + BW.y : wyT) - s.wy) * (1 - Math.exp(-h * 6.8));
      q0.setFromEuler(E0.set(s.wp * h, -s.wy * h, -s.wr * h, 'XYZ'));
      S.q.multiply(q0).normalize();
      S.basis();
      /* the air turns the way it flies after the nose; what the turn takes from the speed */
      const k = 1 - Math.exp(-h * mix(2, 7.2, ss(60, 200, V)));
      f.copy(f0).lerp(S.F, k).normalize();
      const g = (s.gw = gw > 7 ? 7 + (gw - 7) * 0.32 : gw);
      const Mq = V / 340,
        dr = V * V * (0.000085 + 0.00005 * ss(0.88, 1.06, Mq)) + g * g * 0.16 * (170 / Math.max(V, 90)) + (K.b ? 6 + V * V * 0.0003 : 0),
        th = (14.3 * S.thr * (S.thr > 0.02 ? 1 : 0) + 18.5 * s.ab) * (F.eng > 0 ? 0.12 : 1);
      V = clamp(V + (th - dr - 9.81 * f.y) * h, 58, 640);
      S.vel.copy(f).multiplyScalar(V);
      /* too slow to fly: it sinks */
      if (V < 95) S.vel.y -= (95 - V) * 0.12;
      b.copy(S.vel).multiplyScalar(h);
      if (bl) (b.x += BW.x * BW.v * h), (b.z += BW.z * BW.v * h), (b.y += Math.max(0, BW.v) * 0.12 * h);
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
    const wab = ab && !(Fj.flt.eng > 0) ? 1 : 0;
    if (wab && s.ab < 0.02) {
      s.pop = 1;
      Snd.play('boom', 0.35, 1.6);
    }
    s.ab = clamp(s.ab + (wab ? dt / 0.3 : -dt / 0.3), 0, 1);
    s.p.copy(S.pos);
    s.q.copy(S.q);
    s.v.copy(S.vel);
    s.V = V;
    s.g += (s.gw - s.g) * Math.min(1, dt * 7);
    s.thr = S.thr;
    s.al = clamp((s.g * 0.021 * 44100) / (V * V) + 0.012, -0.05, 0.4);
    const T = s.st,
      e = 1 - Math.exp(-dt * 11);
    /* one sees who flies: the tail goes to its stop when he pulls, and against the roll when he lets go */
    T.ail = mix(T.ail || 0, clamp(s.ir * 1.15 - s.wr * 0.05, -1, 1), e);
    T.ele = mix(T.ele || 0, clamp(s.ip * 1.05 - s.wp * 0.1 + (s.g - 1) * 0.03, -1, 1), e);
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
    ail(dt);
    seek(dt);
    arms(dt);
    law(dt);
  };
  /* the corners of the aircraft; between two steps it moves less than two metres */
  const PT = [V3(0, 0.1, -10.4), V3(0, -0.9, -3), V3(6.7, 0, 3.4), V3(-6.7, 0, 3.4), V3(0, 0.2, 6), V3(3.8, 0, 7.6), V3(-3.8, 0, 7.6)];
  const touch = () => {
    /* into an airliner: the end of both */
    for (const x of Ft.L) {
      if (x.o || x.w > 0 || (x.x - S.pos.x) ** 2 + (x.y - S.pos.y) ** 2 + (x.z - S.pos.z) ** 2 > 3600) continue;
      a.copy(S.pos).sub(b.set(x.x, x.y, x.z));
      const l = a.length(),
        along = Math.abs(a.dot(b.set(0, 0, 1).applyQuaternion(x.q))),
        off = Math.sqrt(Math.max(0, l * l - along * along));
      if (along > 34 || off > 11) continue;
      kill({ k: 0, o: x }, S.pos.clone(), S.vel.clone());
      die(S.pos.clone());
      return 1;
    }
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
  /* ================= what a warhead close by does =================
     it need not touch: thousands of rods go through skin, pipes and computers. Fj.hp 3 is whole. */
  Fj.flt = { eng: 0, ctl: 0, hud: 0, sd: 1 };
  Fj.near = (p, v, w) => {
    if (!Fj.on || Fj.dead || !Fj.s) return;
    const d = p.distanceTo(S.pos);
    if (d > 75) return;
    if (d < 11 && w === 'target') return Fj.hurt(rnd(1.25, 1.6), p, 1);
    const k = ss(75, 12, d);
    /* the wave: a blow, a rattle, sparks along the hull */
    a.copy(S.pos).sub(p).divideScalar(d || 1);
    S.vel.addScaledVector(a, 9 * k);
    if (d < 48) Fj.hurt(0.12 + 0.75 * ss(48, 9, d), p, 0);
    else (S.shake = Math.max(S.shake || 0, k), (Bl.shake = Math.max(Bl.shake || 0, k)));
  };
  Fj.hurt = (n, p, full) => {
    /* missiles and shells are a nuisance to him, not his death: that is what the other one is for */
    if (Fj.hero) return Hr.hurt(n * 0.3, p);
    if (Fj.dead || !Fj.s) return;
    const s = Fj.s,
      F = Fj.flt,
      k = clamp(n, 0.15, 1.5);
    Fj.hp -= n;
    Fj.ht = G.t;
    S.shake = Math.max(S.shake || 0, 0.7 + k);
    Bl.shake = Math.max(Bl.shake || 0, 0.6 + k);
    /* which side it came from */
    q0.copy(S.q).conjugate();
    a.copy(p).sub(S.pos).applyQuaternion(q0);
    const sd = a.x < 0 ? 'L' : 'R',
      si = sd === 'R' ? 1 : -1;
    s.wr += si * (0.8 + 2.4 * Math.random()) * k * -1;
    s.wp += rn() * 1.2 * k;
    s.wy += rn() * 1.1 * k;
    s.wd = V3(si * rnd(1, 3.2), 0.1, rnd(0.5, 5.5));
    c.copy(s.wd).applyQuaternion(S.q).add(S.pos);
    for (let i = 0; i < 24 + 40 * k; i++) Fx.emit({ p: V3(c.x + rn() * 3, c.y + rn() * 2, c.z + rn() * 3), v: V3(S.vel.x * 0.9 + rn() * 44, S.vel.y * 0.9 + rn() * 44, S.vel.z * 0.9 + rn() * 44), s: 0.03 + Math.random() * 0.03, type: 2, life: 0.3 + Math.random() * 0.8, a: 1.8, c: [1, 0.72, 0.36], drag: 0.9, streak: 0.022 });
    b.copy(S.vel).multiplyScalar(0.9);
    Sh.skin?.(c, b, Math.round(5 + 14 * k), 10, 0.4, { r: 1.3, fire: 0.15 });
    Sh.bits?.('cable', c, b, Math.round(2 + 4 * k), 9, { r: 1 });
    /* parts of it go: small ones first */
    const o = ['ail', 'flp', 'lef', 'rud', 'stb'].sort(() => rn()),
      m = full ? 2 + (Math.random() < 0.5) : n > 0.3 ? 1 : Math.random() < 0.35 ? 1 : 0;
    d.copy(S.pos).sub(p).normalize().multiplyScalar(10);
    for (let i = 0, g = 0; i < 5 && g < m; i++) if (Rp.shed(Fj.ac, S.vel, o[i], sd, d)) g++;
    if (full && Math.random() < 0.35) Rp.shed(Fj.ac, S.vel, 'fin', sd, d);
    /* something fails for a moment, and comes back */
    F.sd = si;
    const r = Math.random();
    if (n > 0.2) F.hud = Math.max(F.hud, 0.7 + 1.5 * k);
    if (full || (n > 0.3 && r < 0.45)) F.eng = Math.max(F.eng, 1.8 + 1.8 * k);
    if (full || (n > 0.3 && r >= 0.45)) F.ctl = Math.max(F.ctl, 1.6 + 1.6 * k);
    Snd.play('crunch', 0.5 + 0.4 * k, 1.1);
    Snd.play('impact', 0.7, 0.8);
    if (full) Snd.play('tear', 0.8, 0.9);
    if (Fj.hp <= 0) {
      Fj.say('dead', ['fY10', 'fD10'], 3, 1, { pri: 8, wait: 1 });
      return die(S.pos.clone());
    }
    /* the aircraft says what is broken, he says what he thinks of it */
    const w = F.eng > 0.5 ? (si > 0 ? 'fD2' : 'fD1') : F.ctl > 0.5 ? one(['fD4', 'fD6']) : si > 0 ? 'fD9' : 'fD8';
    Fj.say('hurt', full ? [['fY1', w], ['fY3', w]] : [['fY2', w], ['fY3', w], ['fY2']], 5, 1, { pri: 8, wait: 4, delay: 0.4 });
    if (Fj.hp < 1.2) Fj.say('fire', [['fD5', 'fY9'], ['fD5', 'fY4']], 25, 1, { pri: 7, delay: 3.5, wait: 8 });
  };
  Fj.hit = () => Fj.hurt(1, S.pos.clone().add(V3(rn() * 8, rn() * 8, rn() * 8)), 1);
  /* the crew chief in its computers: what failed is started again; what burns, burns */
  /* flames are asked for anew for every picture (what is put in during a step is thrown away before it is drawn: that is why it never burned before 24.45) */
  Fx.flSrc.push(() => {
    const s = Fj.s,
      B = Fj.flt?.bn || 0;
    if (Fj.on && !Fj.hero && !Fj.dead && s?.wd && B > 0.02) {
      const w0 = s.wd,
        gx = Math.sign(w0.x) || 1,
        big = 0.35 + 0.65 * B,
        k = 0.9;
      Fj.ac.g.updateMatrixWorld();
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          fl = 0.72 + 0.28 * Math.sin(G.t * (31 + i * 7) + i * 2.1) * Math.sin(G.t * (19 + i * 5)) + 0.16 * Math.random();
        d2.set(mix(w0.x, gx * 0.95, t) + 0.25 * Math.sin(G.t * 13 + i * 1.7), 0.5 + 0.2 * Math.sin(G.t * 17 + i), mix(w0.z, 7.4, t)).applyMatrix4(Fj.ac.g.matrixWorld);
        Fx.fire(d2.x, d2.y, d2.z, (2 - 0.7 * Math.abs(t - 0.45)) * fl * big, (1.5 + 1.6 * t) * fl * big, 1.25 * big, 0.13 + i * 0.137, S.vel.x * k, S.vel.y * k, S.vel.z * k);
      }
    }
    for (const q of SC) {
      const e = ss(0, 1.2, q.t) * ss(q.T, q.T - 7, q.t);
      for (let i = 0; i < 3; i++) Fx.fire(q.p.x + Math.sin(i * 2.1 + q.sd) * 2.2, q.p.y + i * 0.9 - 1, q.p.z + Math.cos(i * 2.1 + q.sd) * 2.2, (1.5 + 0.5 * i) * e * q.k, (3 + 1.3 * Math.sin(G.t * (5 + i) + q.sd)) * e * q.k, 0.95 * e, (q.sd + i * 0.31) % 1);
    }
  });
  /* places on landmarks that burn: black smoke stands over them, embers and bits still fall out for a while */
  const SC = [],
    d2 = V3();
  const scars = (dt) => {
    for (let i = SC.length; i--; ) {
      const q = SC[i];
      if ((q.t += dt) > q.T || !(q.o.st ? Br.L.includes(q.o) : 1)) {
        SC.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 7) Fx.emit({ p: q.p.clone().add(V3(rn() * 4, 2 + rn() * 2, rn() * 4)), v: V3(rn() * 2 - 1, 5 + Math.random() * 3, rn() * 2), s: 2.4, gs: 3.4, type: 0, life: 7, a: 0.5 * ss(q.T, q.T - 6, q.t), c: [0.05, 0.047, 0.045], drag: 0.35 });
      if (Math.random() < dt * 1.6 * (1 - q.t / q.T)) Gt.burst('stone', q.p, V3(q.n.x * -6, 1, q.n.z * -6), 12, 4, { r: 2.5 });
      if (Math.random() < dt * 5) Fx.emit({ p: q.p.clone(), v: V3(rn() * 8, rn() * 4, rn() * 8), s: 0.03, type: 2, life: 1.1, a: 1.5, c: [1, 0.62, 0.26], drag: 0.5, streak: 0.02 });
    }
  };
  Fj.scars = SC;
  Fj.testBurst = (p, v) => burst(p, v, 40, 0);
  const ail = (dt) => {
    const s = Fj.s,
      F = Fj.flt;
    if (F.eng > 0) {
      const e = F.eng;
      F.eng -= dt;
      /* it coughs, and lights again with a bang */
      if (Math.random() < dt * 5) Po.bang(a.set(rn() > 0 ? 0.7 : -0.7, 0, 7.4).applyQuaternion(S.q).add(S.pos).clone(), S.vel, 0.6, 1);
      if (e > 0 && F.eng <= 0) {
        s.pop = 1;
        S.shake = Math.max(S.shake || 0, 0.4);
        Snd.play('boom', 0.5, 1.5);
        Fj.say('back', ['fY6', 'fD7', ['fD3', 'fY6']], 4, 1, { pri: 6, wait: 3 });
      }
    }
    if (F.ctl > 0 && F.ctl - dt <= 0 && !(F.eng > 0)) Fj.say('back', ['fY8', 'fD7'], 4, 0.9, { pri: 6, wait: 3 });
    F.ctl -= dt;
    F.hud -= dt;
    if (Fj.hp < 2.3 && !s.sm) s.sm = Rx.trail(1, { life: 5, w: 0.75, gr: 1.5, a: 1.6, step: 5, swirl: 1.3, thin: 0.6, k: 2 });
    F.bn = clamp((F.bn || 0) + (Fj.hp < 1.2 ? dt * 0.7 : -dt * 0.8), 0, 1);
    if (s.sm && s.wd) {
      a.copy(s.wd).applyQuaternion(S.q).add(S.pos);
      Rx.lay(s.sm, a, Fj.hp < 1.2 ? 1 : 0.55, null);
      if (Fj.hp < 1.2) {
        /* it burns out of the hole and along the back to the nozzles: tongues of flame that the wind lays flat, every one with a life of its own,
           black smoke that rolls off them, and their light on the skin */
        const w0 = s.wd,
          gx = Math.sign(w0.x) || 1,
          big = 0.35 + 0.65 * F.bn;
        for (let i = 0; i < 5; i++) {
          const t = i / 4,
            fl = 0.72 + 0.28 * Math.sin(G.t * (31 + i * 7) + i * 2.1) * Math.sin(G.t * (19 + i * 5)) + 0.16 * Math.random();
          d.set(mix(w0.x, gx * 0.95, t) + 0.22 * Math.sin(G.t * 13 + i * 1.7), 0.55 + 0.18 * Math.sin(G.t * 17 + i), mix(w0.z, 7.2, t)).applyQuaternion(S.q).add(S.pos);
void fl;
          if (Math.random() < dt * 13 * big) Fx.emit({ p: d.clone(), v: V3(S.vel.x * 0.72 + rn() * 7, S.vel.y * 0.72 + 3 + rn() * 5, S.vel.z * 0.72 + rn() * 7), s: 0.9, gs: 5.5, type: 0, life: 1.9 + Math.random(), a: 0.6 * big, c: [0.035, 0.032, 0.03], drag: 1.3 });
        }
        if (Math.random() < dt * 24) Fx.emit({ p: a.clone(), v: b.copy(S.vel).clone(), s: 3.4 * big, type: 4, life: 0.07, a: 0.34, c: [1, 0.46, 0.14], drag: 0 });
        if (Math.random() < dt * 22) Fx.emit({ p: a, v: V3(S.vel.x * 0.8 + rn() * 16, S.vel.y * 0.8 + rn() * 16, S.vel.z * 0.8 + rn() * 16), s: 0.03, type: 2, life: 0.7, a: 1.6, c: [1, 0.68, 0.32], drag: 0.8, streak: 0.02 });
        if (Math.random() < dt * 1.1) Sh.skin?.(a, S.vel, 1, 5, 0.3, { r: 0.5 });
      }
    }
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
    for (const p of Ft.L) if ((p.o && p.wd?.P) || (!(p.w > 0) && !p.o)) fn(p, 0, p.x, p.y, p.z, p.vx || 0, p.vy || 0, p.vz || 0);
    for (const p of Ft.H) if (p.on && !p.fall && !p.o) fn(p, 1, p.x, p.y, p.z, p.vx, p.vy, p.vz);
    for (const s of Ic.L) if (s && !s.dead) fn(s, 2, s.p.x, s.p.y, s.p.z, s.v.x, s.v.y, s.v.z);
    if (Bo.live) fn(Bo, 5, Bo.p.x, Bo.p.y, Bo.p.z, Bo.v.x, Bo.v.y, Bo.v.z);
    for (const o of Br.L) if (!o.air && o.cr > 14) fn(o, 3, o.cx, o.cy, o.cz, 0, 0, 0);
  };
  const NAME = [['客机', 'AIRLINER'], ['直升机', 'HELO'], ['敌机', 'BANDIT'], ['地标', 'LANDMARK'], ['大楼', 'BUILDING'], ['「一」', 'ONE']];
  let sk = 0;
  const seek = (dt) => {
    const T = Fj.tgt;
    if (T) {
      const o = T.o;
      if (T.k === 2 || T.k === 5) (T.p.copy(o.p), T.v.copy(o.v));
      else if (T.k < 2) (T.p.set(o.x, o.y, o.z), T.v.set(o.vx || 0, o.vy || 0, o.vz || 0));
      if ((T.k === 5 && !Bo.live) || (T.k === 2 && o.dead) || (T.k < 2 && !(o.o && o.wd) && (o.o || o.fall || o.w > 0))) Fj.tgt = null;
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
      const sc = (1 - cs) * 900 + l * 0.004 + [6, 6, -30, 40, 0, -60][k];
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
    if (Bo.live) {
      const l = Bo.p.distanceTo(p),
        R = big ? 36 : 17;
      if (l < R) Bo.hurt((big ? 150 : 95) * ss(R, R * 0.35, l), a.copy(Bo.p).sub(p).addScaledVector(n, 3).clone(), 170, 1);
    }
    if (big) Bl.boom(p.clone(), 25, { v: v.clone().multiplyScalar(0.3) });
    Bd.blast(p, big ? 34 : 19, pow * 1.5, n);
    Db.blast(p, big ? 34 : 14);
    if (!big) Bd.poke(p, v, Math.min(330, v.length()), 2.6, 1);
    /* columns go with it: a few hits at the same height and the whole tower comes down */
    const w = Bd.where(p.x + n.x * 2, p.y, p.z + n.z * 2) || Bd.where(p.x, p.y, p.z) || Bd.where(p.x - n.x * 3, p.y - 3, p.z - n.z * 3);
    if (w && Fw.can(w.B)) {
      const l = Math.hypot(n.x, n.z) || 1;
      Fw.fell(w.B, p.y, n.x / l, n.z / l, big ? 0.42 : 0.22, big ? 1.8 : 0.7);
      if (w.B.F) Fw.noteHit(w.B.F, n.x / l, n.z / l, big ? 0.05 : 0.04);
    }
    for (const o of [...Br.near(p.x, p.z, big ? 30 : 14)]) {
      const l = Math.hypot(o.cx - p.x, o.cy - p.y, o.cz - p.z) - o.cr;
      if (l > (big ? 20 : 9)) continue;
      if (o.cr > 14 && !o.air) {
        /* a landmark is built for storms and earthquakes. One warhead makes a hole and a fire; it takes a good dozen in the same thing until its bones are so weak that a blow goes right through */
        o.mh = (o.mh || 0) + (big ? 1.6 : 1);
        const f = ss(3, 15, o.mh);
        Br.hit(o, V3(p.x, p.y, p.z), mix(big ? 6 : 4, big ? 15 : 9, f), n.clone().multiplyScalar(mix(38, 80, f)), mix(0.8, big ? 2.8 : 2.2, f));
        if (!big && f > 0.45) Br.bore(o, V3(p.x, p.y, p.z), v.clone(), 1.6 + 2 * f, 6000 + 20000 * f);
        /* what one sees of it: pieces fly out towards him, dust, sheets and rods, glass, and it goes on burning there */
        const P0 = V3(p.x, p.y, p.z),
          bk = n.clone().multiplyScalar(-24).add(V3(0, 9, 0));
        Gt.burst('chunk', P0, bk, 190, 26, { r: 3.5, s: 1.1 });
        Gt.burst('stone', P0, bk, 420, 34, { r: 4 });
        Gt.burst('plate', P0, bk, 70, 30, { r: 3 });
        Gt.burst('glass', P0, bk, 320, 30, { r: 5 });
        Sh.bits?.('beam', P0, bk, 10, 20, { r: 3, fire: 0.3 });
        Sh.bits?.('rib', P0, bk, 14, 22, { r: 3, fire: 0.3 });
        for (let i = 0; i < 9; i++) Br.dust?.(P0.x + rn() * 9, P0.y + rn() * 7, P0.z + rn() * 9, 5 + Math.random() * 4, 2);
        Bl.shake = Math.max(Bl.shake || 0, 0.7 * ss(2600, 200, P0.distanceTo(S.pos)));
        Snd.at?.('rubble', P0, G.cam.position, 1.2, 0.6);
        if (SC.length > 9) SC.shift();
        SC.push({ o, p: P0, n: n.clone(), t: 0, T: 26 + Math.random() * 18, sd: Math.random() * 6, k: big ? 1.5 : 1 });
        continue;
      }
      Br.hit(o, V3(p.x, p.y, p.z), big ? 17 : 9.5, n.clone().multiplyScalar(big ? 85 : 70), big ? 3 : 2.2);
      if (!big) Br.bore(o, V3(p.x, p.y, p.z), v.clone(), 3.6, 26000);
    }
    if (p.y < City.ground(p.x, p.z) + 9) Bl.mark(p, big ? 17 : 9);
    pay(big ? 16 : 10);
  };
  const kill = (T, p, v) => {
    const o = T.o;
    if (T.k === 2) Ic.crash(o, p.clone(), v);
    else if (T.k === 1) Ft.down(o, v, p.clone());
    else if (T.k === 0 && !o.o) Ft.wound(o, o.T, p.clone(), v);
    else if (T.k === 0 && o.o && o.wd) Ft.again(o.wd, p, v);
    if (T.k === 2) {
      const left = Ic.L.filter((x) => x && !x.dead).length;
      Fj.say('kill', left ? ['fX1', 'fX2', 'fX3', 'fX4', ['fX6', 'fX3']] : ['fX5', 'fX2', ['fX1', 'fX7']], 3, 1, { pri: 7, delay: 1.2 });
    } else if (T.k === 0) {
      Fj.say('may', [['fA1', 'fA4'], ['fA2', 'fA5'], ['fA2', 'fA3'], 'fA6', ['fA1', 'fA3']], 5, 1, { pri: 7, delay: 1.4, wait: 9 });
      Fj.say('sorry', ['fL1', 'fL2', 'fL3', 'fL4', 'fC5', 'fA7', 'fA8'], 14, 0.8, { delay: 8, wait: 12 });
    }
    if (T.k < 3) Fj.kills++;
    if (T.k === 2) Fj.shot = (Fj.shot || 0) + 1;
    if (T.k < 2) pay(30);
    if (T.k === 2) Fj.ks = G.t;
  };
  /* it looks for heat: an engine, in the axes of what it follows */
  const hot = (T) => {
    if (T.k === 5) return V3(0, 0.3, 0);
    if (T.k === 2) return V3(Math.random() < 0.5 ? 1 : -1, 0, 5);
    const K = Ft.kit(T.o.T, 1),
      L = [];
    if (K) for (let i = 0; i < K.n; i++) if (K.nm[i] === (T.k ? 'core' : 'fan')) L.push(i);
    if (!L.length) return V3(0, 0.5, 0);
    const i = L[(Math.random() * L.length) | 0] * 3;
    return V3(K.c[i], K.c[i + 1], K.c[i + 2] + 0.6);
  };
  const follow = (g) => {
    const o = g.upd;
    if (!o) return;
    if (g.T.k === 5) {
      if (!Bo.live) return void (g.upd = null);
      g.p.copy(Bo.p);
      g.v.copy(Bo.v);
    } else if (g.T.k === 2) {
      if (o.dead) return void (g.upd = null);
      g.p.copy(g.loc).applyQuaternion(o.q).add(o.p);
      g.v.copy(o.v);
    } else {
      if (!(o.o && o.wd) && (o.o || o.w > 0)) return void (g.upd = null);
      if (o.wd) {
        /* it tumbles now: the missile goes for the middle of what is left */
        g.p.set(o.x, o.y, o.z);
        g.v.set(o.vx, o.vy, o.vz);
        return;
      }
      g.p.copy(g.loc).applyQuaternion(o.q);
      g.p.x += o.x;
      g.p.y += o.y;
      g.p.z += o.z;
      g.v.set(o.vx || 0, o.vy || 0, o.vz || 0);
    }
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
    const live = { p: T.p.clone(), v: T.v.clone(), own: T.k === 2 ? T.o.own : null, hit: null, T };
    if (T.k < 3 || T.k === 5) {
      live.upd = T.o;
      live.snap = 1;
      live.loc = hot(T);
    }
    live.hit = (p, v, w) => {
      if (w === 'target' && T.k < 3) live.upd && kill(T, p, v);
      else burst(p, v, 40, 0);
    };
    Ic.launch(Fj.s, k, live);
    Fj.say('fox', T.k > 2 ? ['fM5', 'fM3'] : k ? ['fM2'] : ['fM1', 'fM3', 'fM4'], 7, 0.85, { pri: 6, wait: 1.5 });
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
  /* the big one. It hangs on its parachute and goes off half a kilometre above the ground, never before he had nine seconds to get away */
  Fj.nuke = () => {
    /* on its way: B again and the eye goes with it, once more and it comes back */
    if (Fj.nw || N1.on) return watchB(!Fj.nw);
    if (Fj.nks <= 0 || Fj.dead || (Nk.on && Nk.own && Nk.t < 14)) return;
    if (!(Fj.nb > 0)) {
      Fj.nb = 20;
      Fj.nb0 = G.t;
      Snd.play('thud', 0.7, 0.55);
      Snd.click?.();
      return;
    }
    /* the door needs a moment */
    if (G.t - Fj.nb0 < 0.45) return void (Fj.nq = 1);
    Fj.nb = 0;
    Fj.nks--;
    Fj.bo = 1.6;
    Object.assign(N1, { on: 1, t: 0, gd: 0 });
    N1.p.set(0, -1.6, -0.4).applyQuaternion(S.q).add(S.pos);
    /* let go it falls straight down: nearly all of his speed is taken from it at once */
    N1.v.copy(S.vel).multiplyScalar(0.55).addScaledVector(S.U, -14);
    N1.q.copy(S.q);
    N1.m.visible = true;
    N1.c.scale.setScalar(0.01);
    Snd.play('thud', 0.9, 0.8);
    Atc.mood !== 'calm' && pay(60);
  };
  const watchB = (on) => {
    if (!Fj.nw === !on) return;
    Fj.nw = on ? 1 : 0;
    /* from the seat one can't see it: for that time he looks from outside */
    if (on) (Fj.nv = Fj.view), (Fj.view = 0);
    else Fj.view = Fj.nv || 0;
    Fj.cut = 1;
    Fj.ns = 0;
  };
  const big = (dt) => {
    const o = N1;
    if (Fj.nw && !o.on && (!Nk.on || (Nk.sl && Nk.sl.t > 4) || Nk.t > 40)) watchB(0);
    if (!o.on) return void (Fj.nkt = 0);
    o.t += dt;
    const op = ss(0.7, 1.5, o.t);
    if (!o.gd) {
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 4));
      for (let k = 0; k < n && !o.gd; k++) {
        const h = dt / n;
        o.v.y -= 9.8 * h;
        o.v.multiplyScalar(Math.exp(-h * (0.02 + op * (0.12 + o.v.length() * 0.0065))));
        const sd = Math.exp(-h * (0.5 + 1.6 * op));
        o.v.x *= sd;
        o.v.z *= sd;
        o.p.addScaledVector(o.v, h);
        if (solid(o.p.x, o.p.y - 0.4, o.p.z)) (o.gd = 1), o.p.addScaledVector(o.v, -h);
      }
      q1.setFromUnitVectors(a.set(0, 0, -1), b.copy(o.v).normalize());
      o.q.slerp(q1, Math.min(1, dt * 2.4));
    } else o.v.set(0, 0, 0);
    o.c.scale.set(o.gd ? 0.7 : op + 0.01, o.gd ? 0.25 : op + 0.01, op * (1 + 0.04 * Math.sin(o.t * 19)) + 0.01);
    o.m.position.copy(o.p);
    o.m.quaternion.copy(o.q);
    const hg = o.p.y - City.ground(o.p.x, o.p.z);
    Fj.nkt = Math.max(0.1, 9 - o.t, o.gd ? 0 : Math.min(26 - o.t, (hg - 480) / Math.max(20, -o.v.y)));
    if (o.t > 9 && (o.gd || hg < 480 || o.t > 26)) {
      o.on = 0;
      o.m.visible = false;
      Nk.burst(o.p.x, o.p.z);
    }
  };
  const BG = 52;
  const bombs = (dt) => {
    for (let i = B.length - 1; i >= 0; i--) {
      const o = B[i];
      o.t += dt;
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 4));
      let hit = 0;
      for (let k = 0; k < n && !hit; k++) {
        const h = dt / n;
        /* a motor in its tail drives it down (24.45): it strikes in less than half the time */
        o.v.y -= BG * h;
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
          Rx.blast(o.p, o.v.clone().multiplyScalar(0.1), 17);
          Rx.strike(o.p.clone(), o.v, 2.2);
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
      c.y -= BG * 0.16;
      b.addScaledVector(c, 0.16);
      if (b.y < 700 && solid(b.x, b.y, b.z)) return b;
    }
    return null;
  };
  /* rounds of twenty millimetres against walls, glass, aircraft. Every one of them carries ten grams that go off a hand's breadth inside: a flash, a ball of fire as big as a door, a ring of splinters */
  let pop1 = 0;
  const pop = (p, v, big, w) => {
    const l = p.distanceTo(G.cam.position);
    Fx.emit({ p, s: 2.1 * big + l * 0.0016, type: 4, life: 0.05, a: 1.5, c: [1, 0.82, 0.5], drag: 0 });
    for (let j = 0; j < 5; j++) Fx.emit({ p, v: V3(v.x + rn() * 60, v.y + rn() * 50 + 8, v.z + rn() * 60), s: 0.035 + l * 2e-5, type: 2, life: 0.28 + Math.random() * 0.3, a: 1.7, c: [1, 0.72, 0.36], drag: 1.6, streak: 0.018 });
    if (pop1 > 0) return;
    pop1 = 0.045;
    if (!w) Po.bang(p.clone(), v, 0.62 * big, 1);
    if ((Fj.pn = (Fj.pn || 0) + 1) % 2) Snd.at?.('boom', p, G.cam.position, 0.42, 2.1 + Math.random() * 0.5);
  };
  let chip = 0;
  const round = (p0, p1, s) => {
    if (Bo.live && Bo.p.distanceToSquared(p1) < 2500) {
      const t = clamp(a.copy(Bo.p).sub(p0).dot(b.copy(p1).sub(p0)) / Math.max(1, b.lengthSq()), 0, 1);
      if (c.copy(p0).lerp(p1, t).distanceTo(Bo.p) < 4.2) {
        pop(c, Bo.v, 0.8);
        Bo.hurt(2.6, b.normalize().clone(), 0);
        return true;
      }
    }
    for (const x of Ic.L) if (x && !x.dead && x.p.distanceToSquared(p1) < 900) {
      const t = clamp(a.copy(x.p).sub(p0).dot(b.copy(p1).sub(p0)) / Math.max(1, b.lengthSq()), 0, 1);
      if (c.copy(p0).lerp(p1, t).distanceTo(x.p) < 5.2) {
        pop(c, x.v, 0.9);
        Fj.say('hits', ['fG2', 'fG3'], 13, 0.5, { wait: 1.5 });
        /* it takes pieces with it, one by one */
        if (Math.random() < 0.5) Sh.skin?.(c, x.v, 1, 9, 0.3, { r: 0.5, fire: 0.2 });
        if (Math.random() < 0.12) Rp.shed(x.ac, x.v, ['ail', 'flp', 'lef', 'rud', 'stb'][(Math.random() * 5) | 0], Math.random() < 0.5 ? 'R' : 'L');
        x.gh = (x.gh || 0) + 1;
        if (x.gh > 9) kill({ k: 2, o: x }, x.p.clone(), s.v);
        return true;
      }
    }
    for (const x of Ft.L) if (((x.o && x.wd?.P) || (!x.o && !(x.w > 0))) && (x.x - p1.x) ** 2 + (x.y - p1.y) ** 2 + (x.z - p1.z) ** 2 < 2500) {
      a.set(x.x, x.y, x.z);
      const t = clamp(b.copy(a).sub(p0).dot(d.copy(p1).sub(p0)) / Math.max(1, d.lengthSq()), 0, 1);
      if (c.copy(p0).lerp(p1, t).distanceTo(a) < 9) {
        x.gh = (x.gh || 0) + 1;
        pop(c, d.set(x.vx || 0, x.vy || 0, x.vz || 0), 1);
        if (Math.random() < 0.3) Sh.skin?.(c, V3(x.vx || 0, x.vy || 0, x.vz || 0), 1, 7, 0.35, { r: 0.6 });
        if (x.gh > 16) (x.gh = 0), kill({ k: 0, o: x }, c.clone(), s.v);
        return true;
      }
    }
    if (p1.y > 700) return false;
    const n = Math.ceil(p0.distanceTo(p1) / 3);
    for (let i = 1; i <= n; i++) {
      c.copy(p0).lerp(p1, i / n);
      if (!solid(c.x, c.y, c.z)) continue;
      Fj.lh = c.clone();
      const w = c.y < GY + 1 && City.cls(c.x, c.z) <= 0;
      if (!w && c.y < GY + 3) Cars.shot(c);
      if (Math.random() < 0.6) Fx.emit({ p: c.clone(), v: V3(rn() * 7 - s.v.x * 0.012, 3 + Math.random() * 5, rn() * 7 - s.v.z * 0.012), s: 0.25, gs: w ? 1.6 : 2.4, type: 0, life: w ? 0.9 : 1.1, a: 0.42, c: w ? [0.85, 0.9, 0.93] : [0.5, 0.47, 0.42], drag: 1.4, buoy: w ? -9 : 0 });
      if (!w || Math.random() < 0.3) pop(c.clone(), d.set(-s.v.x * 0.006, 2, -s.v.z * 0.006), w ? 0.5 : 1, w);
      if (!w && chip <= 0) {
        /* twelve times a second the wall really gives way */
        chip = 0.085;
        a.copy(s.v).normalize();
        Bd.poke(c.clone(), s.v.clone().multiplyScalar(0.12), 150, 1.7);
        Sh.bits?.('glass', c, a.clone().multiplyScalar(-6), 3, 9, { r: 0.8 });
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
    pop1 -= dt;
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
    /* in the seat the gun goes where the mouse points. The rounds carry the speed of the aircraft with them: that is taken off, so they really pass through the mark */
    Fj.sure = 0;
    if (Fj.view === 1 && Fj.mx !== undefined && G.cam) {
      const M = c.set(Fj.mx, Fj.my, 0.5).unproject(G.cam).sub(G.cam.position).normalize();
      if (M.dot(S.F) > 0.5) {
        b.copy(M);
        let best = 0.9988;
        for (const q of Ic.L)
          if (q && !q.dead && q.p) {
            const D = q.p.distanceTo(S.pos);
            if (D > 2200) continue;
            d.copy(q.p).addScaledVector(q.v || S.vel, D / 1010).addScaledVector(S.vel, -D / 1010).sub(a).normalize();
            const w = f.copy(q.p).sub(G.cam.position).normalize().dot(M);
            if (w > best) {
              best = w;
              b.copy(d);
              Fj.sure = 1;
            }
          }
        if (!Fj.sure) {
          b.multiplyScalar(900).add(G.cam.position).sub(a).normalize();
          const vw = S.vel.dot(b),
            k = vw + Math.sqrt(Math.max(1, vw * vw - S.vel.lengthSq() + 1030 * 1030));
          b.multiplyScalar(k).sub(S.vel).normalize();
        }
      }
    }
    s.aim = Fj.trg ? 'x' : '';
    Rx.gun(s.gun, Fj.trg, a, b, S.vel, dt, { hit: round });
    if (Fj.trg) {
      S.shake = Math.max(S.shake || 0, 0.16);
      if (s.gun.sp > 0.6) Fj.say('gun', ['fG1'], 22, 0.8, { pri: 6, wait: 1 });
    }
    if (K.e || Fj.mm) shoot();
    if (K.q && !Fj.kq) Fj.next = 1;
    Fj.kq = K.q;
    if (K.x || K.g) drop();
    if (K.n && !Fj.kn) Fj.nuke();
    /* B once: the door for the big one stands open; it shuts by itself when he does not let go */
    if (Fj.nb > 0) {
      Fj.bo = Math.max(Fj.bo || 0, 0.3);
      if ((Fj.nb -= dt) <= 0) Fj.nb = 0;
    }
    Fj.kn = K.n;
    if (Fj.nq && Fj.nb > 0 && G.t - Fj.nb0 >= 0.45) (Fj.nq = 0), Fj.nuke();
    if (!(Fj.nb > 0)) Fj.nq = 0;
    bombs(dt);
    big(dt);
    scars(dt);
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
    for (const m of Rx.M) if (m.tgt?.upd) follow(m.tgt);

  };

  Fj.flare = () => {
    if (Fj.dead || Ic.fl <= 0 || !Fj.s || Fj.s.fdo) return;
    Ic.fl--;
    Ic.drop(Fj.s, 6, 0.11);
    Fj.say('flare', S.ail > 0.3 ? ['fF1', 'fF2', 'fF4'] : S.ail < -0.3 ? ['fF1', 'fF3', 'fF4'] : ['fF1', 'fF4'], 9, 0.8, { pri: 6, wait: 1 });
  };
  /* ================= who comes ================= */
  const say = (L, o) => !Fj.hero && Atc.talk(L, { pri: 6, wait: 14, ...o });
  /* a missile that was meant for him and is no more a danger: ho how it ended */
  Fj.lost = (ho) => {
    if (ho === 'flare') Fj.say('safe', ['fN3', 'fN1'], 9, 0.8);
    else Fj.say('safe', [['fN1'], ['fN2', 'fN7'], ['fN5'], ['fN6'], 'fN4', ['fN2']], 9, 0.85);
  };
  const talkS = (dt) => {
    /* the small remarks of somebody who flies alone */
    const h = S.pos.y - City.ground(S.pos.x, S.pos.z);
    if (S.g > 8.6) Fj.say('gee', ['fT4'], 90, 0.4);
    if (S.V > 345) Fj.say('mach', h < 700 ? ['fT3', 'fT7'] : ['fT3'], 120, 0.5);
    else if (h < 60 && S.V > 120) Fj.say('low', ['fT1', 'fT2', 'fT8'], 60, 0.5);
    else if (h > 900 && !Ic.ph && !(Fj.hp < 3)) Fj.say('view', ['fT6'], 150, 0.5);
    void dt;
  };
  const law = (dt) => {
    talkS(dt);
    /* while the other one is loose nobody hunts him: they are on the same side */
    if (Bo.rp) Fj.harm = 0;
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
    if (Fj.hero) return Hr.camera(cm, dt, cut, look, zoom);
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
      /* the head is not screwed on: it is pressed down and to the side by what the aircraft does, and it looks a little into the turn */
      const hd = (s.hd ??= { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0 }),
        e = cut ? 1 : 1 - Math.exp(-dt * 7);
      hd.y += (clamp((1 - s.g) * 0.0052, -0.05, 0.02) - hd.y) * e;
      hd.x += (clamp(s.wr * -0.007 - s.wy * 0.02, -0.03, 0.03) - hd.x) * e;
      hd.z += (clamp((s.ab || 0) * 0.02 - (K?.b ? 0.02 : 0), -0.03, 0.03) - hd.z) * e;
      hd.ry += (clamp((s.ir || 0) * 0.05 + (s.iy || 0) * 0.05, -0.1, 0.1) - hd.ry) * e;
      hd.rx += (clamp((s.ip || 0) * 0.035, -0.02, 0.05) - hd.rx) * e;
      hd.rz += (clamp((s.ir || 0) * 0.03, -0.05, 0.05) - hd.rz) * e;
      const sk = clamp((S.shake || 0) * 0.7 + (Bl.shake || 0) * 0.5 + ss(4.5, 9, s.g) * 0.25 + s.ab * 0.06 + (Fj.trg ? 0.2 : 0), 0, 1.6),
        t = G.t * 41;
      a.set(hd.x + Math.sin(t * 1.7) * 0.0018 * sk, hd.y + (Math.sin(t) + Math.sin(t * 2.3 + 1)) * 0.0022 * sk, hd.z).add(Rp.EYE);
      cm.position.copy(a.applyQuaternion(S.q)).add(S.pos);
      cm.quaternion.copy(S.q);
      /* the eyes go along with the gun sight, a third of the way */
      hd.mx = (hd.mx || 0) + ((Fj.mx || 0) * 0.34 - (hd.mx || 0)) * (1 - Math.exp(-dt * 5));
      hd.my = (hd.my || 0) + ((Fj.my || 0) * 0.2 - (hd.my || 0)) * (1 - Math.exp(-dt * 5));
      cm.rotateY(-look.x - hd.ry - hd.mx);
      cm.rotateX(-look.y - 0.035 + hd.my + hd.rx + (Math.sin(t * 1.13) + Math.sin(t * 1.9)) * 0.0011 * sk);
      cm.rotateZ(-hd.rz + Math.sin(t * 0.77) * 0.0016 * sk);
      S.shake = Math.max(0, (S.shake || 0) - dt * 2);
      cm.near = 0.05;
      cm.fov = 66;
      cm.updateProjectionMatrix();
      return;
    }
    if (Fj.nw) {
      const o = N1;
      cm.up.set(0, 1, 0);
      if (o.on && Fj.nkt > 0.7 && !(Fj.ns > 0)) {
        /* beside it and a little above, so that the city lies under it */
        const w = 0.7 + o.t * 0.09,
          r = 8.5 + 3 * ss(0.6, 2, o.t);
        cm.position.set(o.p.x + Math.cos(w) * r, o.p.y + 3.4 + 2.6 * ss(0.6, 2, o.t), o.p.z + Math.sin(w) * r);
        lk.copy(o.p).y -= 1.6;
        cm.lookAt(lk);
        cm.fov = 52;
      } else {
        /* back at the aircraft, looking over it to where it goes off */
        Fj.ns = 1;
        const x = o.on ? o.p.x : Nk.x,
          z = o.on ? o.p.z : Nk.z;
        d.set(x - S.pos.x, 0, z - S.pos.z).normalize();
        cm.position.copy(S.pos).addScaledVector(d, -25);
        cm.position.x += d.z * 7;
        cm.position.z -= d.x * 7;
        cm.position.y = Math.max(S.pos.y + 4.5, City.ground(cm.position.x, cm.position.z) + 2);
        lk.copy(S.pos).addScaledVector(d, 900);
        lk.y += 190;
        cm.lookAt(lk);
        cm.fov = 50;
      }
      S.shake = Math.max(0, (S.shake || 0) - dt * 2);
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
  /* ================= the glass in the cockpit =================
     a real one: what it shows is thrown out to infinity, so every line lies on the thing it stands for, and there is no line where there is no glass. Knots, feet, as in every fighter */
  const KN = 1.94384,
    FT = 3.28084;
  const glass = (g, cm, W, H) => {
    const s = Fj.s,
      L = Rp.GL,
      px = H / 2 / Math.tan((cm.fov * DEG) / 2),
      k = px / 690,
      XY = (o) => [(o.x * 0.5 + 0.5) * W, (0.5 - o.y * 0.5) * H],
      /* a point of the aircraft, and a direction in the world */
      at = (x, y, z) => (a.set(x, y, z).applyQuaternion(S.q).add(S.pos), scr(a, cm, b) ? XY(b) : null),
      dir = (v) => (a.copy(v).multiplyScalar(9000).add(cm.position), scr(a, cm, b) ? XY(b) : null),
      GRN = 'rgba(120,255,150,.98)';
    /* the edge of the pane */
    const E = [];
    for (const [x, t] of [[-1, 0.03], [-1, 0.8], [-0.93, 0.92], [-0.82, 0.985], [0.82, 0.985], [0.93, 0.92], [1, 0.8], [1, 0.03]]) {
      const q = at(mix(L.w0, L.w1, t) * x * 0.975, mix(L.y0, L.y1, t), mix(L.s0, L.s1, t) - 10.6);
      if (!q) return;
      E.push(q);
    }
    g.save();
    g.beginPath();
    E.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    g.clip();
    g.strokeStyle = g.fillStyle = GRN;
    g.lineWidth = 1.55 * k;
    g.lineCap = 'round';
    g.shadowColor = 'rgba(0,38,14,.9)';
    g.shadowBlur = 3.2 * k;
    const F = (z, w = 600) => (g.font = `${w} ${z * k}px "B612 Mono",ui-monospace,Consolas,monospace`),
      line = (...p) => {
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
        g.stroke();
      },
      tx = (t, x, y, al = 'left') => ((g.textAlign = al), g.fillText(t, x, y));
    const N = dir(S.F);
    if (!N) return void g.restore();
    const [nx, ny] = N,
      /* up in the aircraft, as it stands on the picture: the numbers tilt with the glass when he turns his head */
      up = at(0, 1.3, -6.2),
      dn = at(0, 0.95, -6.2),
      rot = up && dn ? Math.atan2(up[0] - dn[0], dn[1] - up[1]) : 0;
    const loc = (x, y, fn) => {
      g.save();
      g.translate(nx, ny);
      g.rotate(rot);
      g.translate(x * k, y * k);
      fn();
      g.restore();
    };
    /* the ladder: bars every five degrees, on the way it flies. Their ends point to the horizon; below it they are broken and bent */
    const hv = Math.hypot(S.vel.x, S.vel.z) || 1,
      ux = S.vel.x / hv,
      uz = S.vel.z / hv,
      el = Math.asin(clamp(S.vel.y / (S.V || 1), -1, 1)) / DEG,
      bar = (q) => {
        const c1 = Math.cos(q * DEG),
          y = Math.sin(q * DEG),
          h = 0.012;
        return [dir(f.set(ux * c1, y, uz * c1)), dir(f.set(ux * c1 - uz * h, y, uz * c1 + ux * h))];
      };
    F(12);
    g.textBaseline = 'middle';
    for (let q = Math.ceil((el - 14) / 5) * 5; q <= el + 14; q += 5) {
      if (Math.abs(q) > 85) continue;
      const [c0, r0] = bar(q);
      if (!c0 || !r0) continue;
      const an = Math.atan2(r0[1] - c0[1], r0[0] - c0[0]),
        i0 = 26 * k,
        w = (q ? 74 : 230) * k,
        d = q > 0 ? 7 * k : -7 * k;
      g.save();
      g.translate(...c0);
      g.rotate(an);
      if (q < 0) g.setLineDash([8 * k, 5 * k]);
      const sl = q < 0 ? Math.min(12, -q * 0.35) * k : 0;
      line(-w, -sl, -i0, 0);
      line(i0, 0, w, -sl);
      g.setLineDash([]);
      if (q) {
        line(-w, -sl, -w, -sl + d);
        line(w, -sl, w, -sl + d);
        tx(String(Math.abs(q)), -w - 6 * k, -sl + d * 0.6, 'right');
        tx(String(Math.abs(q)), w + 6 * k, -sl + d * 0.6);
      }
      g.restore();
    }
    /* where it goes: the small aircraft */
    const V = dir(f.copy(S.vel).divideScalar(S.V || 1));
    if (V) {
      g.save();
      g.translate(...V);
      g.rotate(rot);
      g.lineWidth = 1.9 * k;
      g.beginPath();
      g.arc(0, 0, 6.5 * k, 0, TAU);
      g.stroke();
      line(-20 * k, 0, -6.5 * k, 0);
      line(6.5 * k, 0, 20 * k, 0);
      line(0, -6.5 * k, 0, -13 * k);
      g.restore();
    }
    g.lineWidth = 1.55 * k;
    /* the nose: the cross of the gun */
    loc(0, 0, () => {
      line(-9 * k, 0, -3 * k, 0);
      line(3 * k, 0, 9 * k, 0);
      line(0, -9 * k, 0, -3 * k);
      line(0, 3 * k, 0, 9 * k);
    });
    /* speed, height: tapes would hide the world, numbers in boxes do not */
    const box = (x, y, t, small, al) =>
      loc(x, y, () => {
        const w = 62 * k,
          h = 22 * k,
          sx = al === 'r' ? -w : 0;
        /* lines stop where a number stands */
        g.clearRect(sx - 3 * k, -h / 2 - 3 * k, w + 6 * k, h + 6 * k);
        g.strokeRect(sx, -h / 2, w, h);
        F(17, 700);
        if (small) {
          const wS = 27 * k;
          tx(t, sx + w - wS - 2 * k, 1, 'right');
          F(13, 700);
          tx(small, sx + w - 4 * k, 2 * k, 'right');
        } else tx(t, sx + w - 6 * k, 1, 'right');
        F(12);
      });
    const alt = Math.max(0, S.pos.y * FT),
      ag = Math.max(0, (S.pos.y - City.ground(S.pos.x, S.pos.z)) * FT);
    box(-90, 0, String(Math.round(S.V * KN)), '', 'r');
    box(90, 0, String(Math.floor(alt / 1000)), String(Math.round((alt % 1000) / 10) * 10).padStart(3, '0').slice(-3), 'l');
    F(12);
    loc(-148, 0, () => {
      tx(`M ${(S.V / 340).toFixed(2)}`, 0, 26 * k);
      tx(`G ${s.g.toFixed(1)}`, 0, 42 * k);
      tx(`a ${Math.round((s.al / DEG) * 10) / 10}`, 0, 58 * k);
      tx(s.ab > 0.05 ? `AB ${1 + Math.round(s.ab * 4)}` : `MIL ${Math.round(S.thr * 100)}`, 0, 74 * k);
    });
    loc(92, 0, () => {
      tx(`${S.vel.y >= 0 ? '+' : '-'}${Math.abs(Math.round((S.vel.y * FT * 60) / 100) * 100)}`, 2 * k, -24 * k);
      if (ag < 5000) tx(`R ${Math.round(ag / 10) * 10}`, 2 * k, 26 * k);
    });
    /* heading, along the upper edge */
    loc(0, -86, () => {
      const hd = S.hdg();
      F(12);
      for (let q = Math.ceil((hd - 13) / 5) * 5; q <= hd + 13; q += 5) {
        const x = (q - hd) * 7.4 * k,
          m = ((q % 360) + 360) % 360;
        line(x, 0, x, (q % 10 ? 4 : 8) * k);
        if (q % 10 === 0 && Math.abs(x) > 20 * k) tx(String(m / 10).padStart(2, '0'), x, -9 * k, 'center');
      }
      g.strokeRect(-17 * k, -19 * k, 34 * k, 17 * k);
      F(14, 700);
      tx(String(Math.round(hd) % 360).padStart(3, '0'), 0, -10 * k, 'center');
    });
    /* weapons */
    loc(-146, 122, () => {
      F(12);
      const T = Fj.tgt,
        n = T && T.k < 3 && T.p.distanceTo(S.pos) < 1900;
      tx(Fj.trg ? 'GUN' : n ? `SRM ${Fj.msl}` : `MRM ${Fj.msl}`, 0, 0);
      tx('ARM', 0, 16 * k);
    });
    const T = Fj.tgt;
    if (T) {
      const D = T.p.distanceTo(S.pos),
        v = scr(T.p, cm, b) ? XY(b) : null,
        on = Fj.lock > 0.55;
      if (v) {
        const w = 15 * k;
        g.lineWidth = (on ? 2.2 : 1.4) * k;
        g.save();
        g.translate(...v);
        g.rotate(rot);
        g.strokeRect(-w, -w, 2 * w, 2 * w);
        g.restore();
        /* off the glass: a line from the nose says where to look */
        if (Math.hypot(v[0] - nx, v[1] - ny) > 150 * k) {
          const q = Math.atan2(v[1] - ny, v[0] - nx);
          line(nx + Math.cos(q) * 12 * k, ny + Math.sin(q) * 12 * k, nx + Math.cos(q) * 62 * k, ny + Math.sin(q) * 62 * k);
        }
      }
      g.lineWidth = 1.5 * k;
      /* how far it is and how far the missile reaches: a staircase at the right */
      loc(136, 40, () => {
        const R = 7400,
          y = (d) => 82 * k * (1 - clamp(d / R, 0, 1));
        line(0, 0, 0, 82 * k);
        line(-5 * k, y(4800), 5 * k, y(4800));
        line(-5 * k, y(700), 5 * k, y(700));
        line(0, y(4800), 8 * k, y(4800), 8 * k, y(700), 0, y(700));
        line(-10 * k, y(D) - 5 * k, -2 * k, y(D), -10 * k, y(D) + 5 * k);
        F(12);
        tx((D / 1852).toFixed(1), -13 * k, y(D), 'right');
      });
      if (on && Math.sin(performance.now() / 70) > -0.5) loc(0, 62, () => (F(15, 700), tx('SHOOT', 0, 0, 'center')));
      if (T.k < 3 && D < 1900) {
        /* the circle in which the seeker looks */
        g.beginPath();
        g.arc(nx, ny, 46 * k, 0, TAU);
        g.setLineDash(on ? [] : [3 * k, 6 * k]);
        g.stroke();
        g.setLineDash([]);
      }
      /* the funnel of the gun: where rounds would be when they get there */
      if (T.k < 3 && D < 1500) {
        const q = dir(f.copy(T.p).addScaledVector(c.copy(T.v).sub(S.vel), D / 1010).sub(S.pos).normalize());
        if (q) {
          g.beginPath();
          g.arc(q[0], q[1], 11 * k, 0, TAU);
          g.stroke();
          g.fillRect(q[0] - k, q[1] - k, 2 * k, 2 * k);
          g.lineWidth = 2.4 * k;
          g.beginPath();
          g.arc(q[0], q[1], 15 * k, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(D / 1500, 0, 1));
          g.stroke();
          g.lineWidth = 1.5 * k;
        }
      }
    }
    /* the bomb: a line from where it goes to where it would fall */
    if (S.F.y < 0.1 && S.pos.y < 3500 && (Fj.fa = (Fj.fa || 0) + 1) % 3 === 0) Fj.fp = fallAt()?.clone() || null;
    if (Fj.fp && S.F.y < 0.06 && V && scr(Fj.fp, cm, b)) {
      const q = XY(b);
      line(V[0], V[1] + 7 * k, q[0], q[1] - 8 * k);
      g.beginPath();
      g.arc(q[0], q[1], 8 * k, 0, TAU);
      g.stroke();
      g.fillRect(q[0] - 1.2 * k, q[1] - 1.2 * k, 2.4 * k, 2.4 * k);
    }
    /* two seconds from the ground: a cross over everything, get out of here */
    if (Fj.gnd && S.V > 80 && Fj.gnd.distanceTo(S.pos) / S.V < 2.1 && Math.sin(performance.now() / 60) > -0.2) {
      g.lineWidth = 4 * k;
      line(nx - 70 * k, ny - 70 * k, nx + 70 * k, ny + 70 * k);
      line(nx + 70 * k, ny - 70 * k, nx - 70 * k, ny + 70 * k);
    }
    g.restore();
    /* what comes for him from outside the glass: his helmet shows only that, small */
    const Mi = Ic.inb;
    if (Mi) {
      a.copy(Mi.p).sub(S.pos).applyQuaternion(q0.copy(cm.quaternion).conjugate());
      const an = Math.atan2(a.x, a.y);
      g.save();
      g.translate(W / 2 + Math.sin(an) * 250 * k, H / 2 - Math.cos(an) * 250 * k);
      g.rotate(an);
      g.fillStyle = 'rgba(255,92,74,.95)';
      g.beginPath();
      g.moveTo(0, -11 * k);
      g.lineTo(8 * k, 7 * k);
      g.lineTo(0, 3 * k);
      g.lineTo(-8 * k, 7 * k);
      g.fill();
      g.restore();
    }
  };
  let ht = 0;
  /* how much money lies in ruins: a small line at the top, it runs up to the new sum */
  let BL = null;
  const bill = (hide, zh) => {
    if (!BL) {
      BL = document.createElement('div');
      BL.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:3;pointer-events:none;text-align:center;color:#fff;font:600 19px/1.15 "B612 Mono",ui-monospace,Consolas,monospace;text-shadow:0 1px 4px #000b;white-space:nowrap';
      BL.innerHTML = '<small style="display:block;font:500 11px/1.4 B612,\'Microsoft YaHei\',sans-serif;opacity:.75"></small><span></span>';
      document.body.append(BL);
    }
    const off = !Fj.on || hide;
    if (BL.hidden !== off) BL.hidden = off;
    if (off) return;
    const now = performance.now();
    if (now > (Fj.lt || 0)) {
      Fj.lt = now + 600;
      try {
        Fj.cost = Math.max(Fj.cost, G.bill() + (Fj.shot || 0) * 1.5e8);
      } catch {}
    }
    const d = Fj.cost - (Fj.seen || 0);
    Fj.seen = Math.abs(d) < 2000 ? Fj.cost : (Fj.seen || 0) + d * 0.08;
    const t = '$' + (Math.round(Fj.seen / 1000) * 1000).toLocaleString('en-US'),
      w = zh ? '已破坏' : 'Destroyed';
    if (BL.lastChild.textContent !== t) BL.lastChild.textContent = t;
    if (BL.firstChild.textContent !== w) BL.firstChild.textContent = w;
  };
  Fj.draw = (cm, hide, zh) => {
    if (BL || Fj.on) bill(hide, zh);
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
    if (Fj.hero) return Hr.draw(g, W, H, cm, hide, zh);
    if (hide || Fj.dead) return;
    /* shaken, the picture on the glass tears and comes back */
    if (Fj.flt.hud > 0 && Math.sin(now * 0.021) + Math.sin(now * 0.0537) * 1.3 < 0.5 * Fj.flt.hud) return;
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
    const vw0 = document.getElementById('view'),
      cr = Fj.view === 1 && !hide ? 'none' : '';
    if (vw0 && vw0.style.cursor !== cr) vw0.style.cursor = cr;
    if (Fj.nb > 0 || Fj.nkt > 0) {
      /* the aircraft says what its door does, and then how long there is to get away */
      const x = W / 2,
        y = H * 0.24,
        op = Fj.nb > 0,
        ok = op && G.t - Fj.nb0 > 0.9,
        t = op ? (ok ? (zh ? '核弹舱门 已打开' : 'NUCLEAR BAY OPEN') : zh ? '核弹舱门 打开中' : 'NUCLEAR BAY OPENING') : (zh ? '核弹 ' : 'NUKE ') + 'T-' + Math.ceil(Fj.nkt),
        w = 236 * k,
        h = 40 * k;
      g.save();
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(26,6,4,.72)';
      g.strokeStyle = g.fillStyle;
      g.fillRect(x - w / 2, y - h / 2, w, h);
      g.strokeStyle = RD;
      g.lineWidth = 1.6 * k;
      g.strokeRect(x - w / 2, y - h / 2, w, h);
      /* the two halves of the door swing apart */
      const u = op ? clamp((G.t - Fj.nb0) / 0.9, 0, 1) : 0,
        dx = x - w / 2 + 26 * k;
      g.fillStyle = g.strokeStyle = RD;
      g.fillRect(dx - 2.6 * k, y - 8 * k, 5.2 * k, 14 * k);
      g.beginPath();
      for (const q of [-1, 1]) {
        const an = u * 1.5;
        g.moveTo(dx + q * 11 * k, y + 10 * k);
        g.lineTo(dx + q * 11 * k - q * 10 * k * Math.cos(an), y + 10 * k + 7 * k * Math.sin(an));
      }
      g.stroke();
      g.font = `700 ${15 * k}px "B612 Mono","Noto Sans SC",ui-monospace,Consolas,monospace`;
      g.textAlign = 'center';
      g.fillText(t, x + 16 * k, y + 1);
      g.restore();
    }
    if (Fj.nw) return;
    if (Bo.on) g.save(), Bo.draw(g, W, H, cm, k, zh), g.restore();
    if (Fj.view === 1) {
      glass(g, cm, W, H, zh);
      if (Fj.mx !== undefined && !hide) {
        /* the sight of the gun, where the mouse is: a dot with four short strokes; they close in when it has somebody */
        const x = ((Fj.mx + 1) / 2) * W,
          y = ((1 - Fj.my) / 2) * H,
          r = Fj.sure ? 7 : 11;
        g.save();
        g.strokeStyle = g.fillStyle = Fj.sure ? '#fff' : '#9dffb0';
        g.lineWidth = 2;
        g.shadowColor = '#000a';
        g.shadowBlur = 3;
        g.beginPath();
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          g.moveTo(x + i * r, y + j * r);
          g.lineTo(x + i * (r + 8), y + j * (r + 8));
        }
        g.stroke();
        g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
        g.restore();
      }
      return;
    }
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
      const F = Fj.flt,
        W1 = [];
      if (F.eng > 0) W1.push(zh ? `发动机熄火 重启 ${F.eng.toFixed(1)}` : `FLAMEOUT RELIGHT ${F.eng.toFixed(1)}`);
      if (F.ctl > 0) W1.push(zh ? `飞控故障 ${F.ctl.toFixed(1)}` : `FLCS FAULT ${F.ctl.toFixed(1)}`);
      if (Fj.hp < 1.2) W1.push(zh ? '起火' : 'FIRE');
      if (W1.length) {
        g.fillStyle = RD;
        g.textAlign = 'center';
        W1.forEach((q, i) => g.fillText(q, x, y + (200 + i * 19) * k));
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
    for (const e of [...Ic.L.map((q) => q && !q.dead && q !== T?.o && [q.p, 0]), M && [M.p, 1], Bo.live && T?.k !== 5 && [Bo.p, 1]]) {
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
    /* how long he has: a bar that runs out under the nose, no words */
    if (M) {
      const D = M.p.distanceTo(S.pos),
        cl = Math.max(60, a.copy(M.v).sub(S.vel).dot(b.copy(S.pos).sub(M.p)) / (D || 1)),
        w = 92 * k * clamp(D / cl / 7, 0.02, 1);
      g.fillStyle = RD;
      g.fillRect(W / 2 - w, H * 0.5 + 150 * k, w * 2, 3 * k);
    }
    g.shadowBlur = 0;
  };
}
