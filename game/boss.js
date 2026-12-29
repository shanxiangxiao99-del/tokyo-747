/* The other experiments. When Zero has broken more than anybody can put up with, the authorities say so in the news, take their soldiers away and open the next tank:
   somebody of his own kind comes down from the sky and fights him. Each one that is beaten is followed later by a stronger one.
   p is where he is (hips), v how he moves. hp of 100 is shown; what a blow takes away is divided by how tough he is. */
const Bo = { live: 0, on: 0, no: 0, L: [] };
{
  const rn = () => Math.random() - 0.5,
    rnd = (a, b) => a + Math.random() * (b - a),
    a = V3(),
    b = V3(),
    c = V3(),
    d = V3(),
    f = V3(),
    eye = V3(),
    UP = V3(0, 1, 0),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    E = new THREE.Euler(),
    /* who comes, one after the other */
    WHO = [
      { zh: '一', en: 'ONE', sub: ['比零更早醒来，被关了十一年', 'Awake before Zero. Locked away for eleven years'], hp: 8.5, k: 0.8, at: ['cut', 'cut'], big: 'spear', rain: 1 },
      { zh: '二', en: 'TWO', sub: ['用一的残骸重新造的', 'Rebuilt from what was left of One'], hp: 10.5, k: 0.95, at: ['beam', 'orbs'], big: 'fall', rain: 1, sky: 1 },
      { zh: '三', en: 'THREE', sub: ['没有人记得什么时候造过它', 'Nobody remembers building this one'], hp: 12.5, k: 1.1, at: ['cut', 'beam', 'orbs', 'cut'], big: 'spear', rain: 1 },
    ],
    SC = 1.36,
    /* how much has to be broken before they come: first word, second word, the door opens */
    LIM = [1000, 2000, 3000];
  let K, R, beams, orb, dome, tr = null;
  Bo.LIM = LIM;
  Bo.prep = () => {
    K = Hr.kit;
    R = K.build({
      face: 1,
      SUIT: [0.05, 0.05, 0.056, 0.42, 0.7],
      PLATE: [0.66, 0.67, 0.68, 0.24, 0.08],
      EDGE: [0.4, 0.035, 0.05, 0.3, 0.6],
      SKIN: [0.5, 0.03, 0.04, 0.4, 0.1],
    });
    R.g.scale.setScalar(SC);
    R.HOT.color.setRGB(9, 1.2, 7);
    R.CORE.color.setRGB(7, 0.7, 4.6);
    beams = [K.beam(), K.beam()];
    orb = [0, 1, 2, 3, 4].map(() => K.ball());
    Bo.mkSlash();
    dome = K.dome();
  };
  const hide = () => {
    for (const m of [...beams, ...orb, ...SL]) m.visible = false;
    BL.length = 0;
    Bo.sp = null;
    if (dome) dome.visible = false;
    if (tr) (tr.live = 0), (tr = null);
  };
  Bo.begin = () => {
    Bo.on = Bo.live = Bo.no = Bo.said = 0;
    Bo.base = 0;
    Bo.L.length = 0;
    Bo.card = 0;
    R.g.visible = false;
    hide();
  };
  Bo.end = () => {
    Bo.on = Bo.live = 0;
    Bo.L.length = 0;
    if (R) R.g.visible = false;
    if (beams) hide();
  };

  /* ================= how it comes to that ================= */
  const tell = (k, z, e) => Nw.tell?.('bo' + k + Bo.no, z, e, 1);
  /* true while soldiers have nothing to do here */
  Bo.law = (dt) => {
    if (Bo.on) return Bo.on > 0;
    const s = (Hr.sin - Bo.base) / (Atc.mood === 'mad' ? 0.36 : 1) / (1 + 0.2 * Bo.no),
      w = WHO[Math.min(Bo.no, 2)];
    if (s > LIM[0] && Bo.said < 1) {
      Bo.said = 1;
      tell('a', '[[政府紧急声明]]：实验体「零」造成的破坏已超出容忍范围', '[[Emergency statement]]: the damage done by Zero is past all tolerance');
    } else if (s > LIM[1] && Bo.said < 2) {
      Bo.said = 2;
      tell('b', `内阁批准 [[最后手段]]，另一个实验体「${w.zh}」的舱门正在解锁`, `Cabinet approves the [[last resort]]: the cell of experiment ${w.en} is being unlocked`);
    } else if (s > LIM[2] && !Hr.dead && Hr.act?.k !== 'fall') Bo.come();
    void dt;
    return false;
  };
  Bo.come = () => {
    const w = WHO[Math.min(Bo.no, 2)];
    Bo.w = w;
    Bo.on = 1;
    Bo.t = 0;
    Bo.live = 0;
    tell('c', `[[实验体「${w.zh}」已放出]]，所有部队撤离市中心`, `[[Experiment ${w.en} RELEASED]]. All forces withdraw from the centre`);
    Tk.want = 0;
    Ic.leave?.('off');
    K.boomS(0.5, 0.42);
  };
  /* he falls out of the sky in front of him */
  const arrive = () => {
    c.copy(S.F).setY(0);
    if (c.lengthSq() < 0.01) c.set(0, 0, -1);
    c.normalize();
    const far = Bo.rp ? 1500 : 150;
    Bo.to = V3(S.pos.x + c.x * far, 0, S.pos.z + c.z * far);
    /* on land, if there is any near */
    for (let i = 0; i < 24 && City.cls(Bo.to.x, Bo.to.z) <= 0; i++) {
      const t = i * 0.8,
        R1 = far - 40 + i * (Bo.rp ? 90 : 22);
      Bo.to.set(S.pos.x + Math.sin(t) * R1, 0, S.pos.z + Math.cos(t) * R1);
    }
    Bo.to.y = K.gnd(Bo.to.x, Bo.to.z) + 1.4;
    Bo.p = Bo.to.clone().addScaledVector(c, 700).setY(1900);
    Bo.v = Bo.to.clone().sub(Bo.p).normalize().multiplyScalar(620);
    Bo.on = 2;
    Bo.t = 0;
    Bo.hp = 100;
    Bo.st = 'in';
    Bo.a = null;
    Bo.cd = 2.2;
    Bo.tilt = Bo.glow = Bo.hitT = 0;
    Bo.yaw = Math.atan2(c.x, c.z);
    Bo.ph = 1;
    Bo.side = 1;
    Bo.sw = 3;
    Bo.os = Bo.dz = Bo.arm = 0;
    Bo.dzt = -99;
    R.g.visible = true;
    tr = Rx.trail(1, { life: 3, w: 0.5, gr: 0.8, a: 0.5, step: 6, swirl: 0.6, thin: 0.9 });
  };

  /* ================= blows on him ================= */
  /* held by a quick blow: the next one finds him where he is */
  Bo.stun = (t, n) => {
    if (!Bo.live || Bo.st === 'held' || Bo.st === 'dazed') return;
    /* after a whole row of blows he has learned: for a while he stands them and strikes back */
    if (G.t < (Bo.arm || 0)) return;
    Bo.st = 'stag';
    Bo.a = null;
    Bo.th = t;
    Bo.v.copy(n).multiplyScalar(26);
    for (const m of beams) m.visible = false;
  };
  /* by the neck, in Zero's hand */
  Bo.take = () => {
    Bo.st = 'held';
    Bo.a = null;
    Bo.v.set(0, 0, 0);
    for (const m of beams) m.visible = false;
  };
  Bo.free = () => {
    if (Bo.st === 'held') Bo.st = 'free';
  };
  Bo.face = (out) => {
    R.M.head.updateWorldMatrix(true, false);
    return out.set(0, 0.165, -0.12).applyMatrix4(R.M.head.matrixWorld);
  };
  Bo.hurt = (n, dir, push, far) => {
    if (!Bo.live) return;
    if (Bo.st === 'dazed') n *= 1.35;
    n *= 1 + 0.004 * Math.min(100, Hr.ch || 0);
    Bo.hp -= n / Bo.w.hp;
    Bo.hitT = 1;
    Hr.ult = Math.min(100, Hr.ult + Math.min(6, n * 0.22));
    if (n > 3) {
      Hr.ch++;
      Hr.chT = 3;
      Hr.chk = 1;
      for (let i = 0; i < 26; i++) Fx.emit({ p: Bo.p.clone(), v: V3(rn() * 60, rn() * 50 + 8, rn() * 60), s: 0.035, type: 2, life: 0.35 + Math.random() * 0.6, a: 1.8, c: [1, 0.62, 0.95], drag: 1, streak: 0.02 });
      Gt.burst('plate', Bo.p, V3(dir.x * 20, 9, dir.z * 20), 16, 14, { r: 1 });
    }
    /* too much at once, and for a moment he only hangs there: that is the time to get at him */
    Bo.dz = (Bo.dz || 0) + n;
    if (Bo.dz > 46 && G.t - Bo.dzt > 9 && Bo.st !== 'held') (Bo.dz = 0), (Bo.dzt = G.t), (Bo.dzn = 1);
    if (push && Bo.st !== 'held') {
      /* he is thrown, and whatever stands behind him is in the way. Not out of sight: Zero has to find him again */
      if (!far) push = Math.min(push, 190);
      Bo.st = 'thrown';
      Bo.a = null;
      Bo.th = 0.4 + push / 520;
      Bo.v.copy(dir).normalize().multiplyScalar(push);
      Bo.v.y += push * 0.06;
    }
    if (Bo.ph === 1 && Bo.hp < 55) {
      Bo.ph = 2;
      rage(`「${Bo.w.zh}」的 [[限制器失效]]`, `The [[limiter]] of ${Bo.w.en} has failed`, 'd');
    } else if (Bo.ph === 2 && Bo.hp < 22) {
      Bo.ph = 3;
      rage(`「${Bo.w.zh}」[[失去控制]]，建议全城避难`, `${Bo.w.en} is [[out of control]]. The whole city is told to take shelter`, 'e');
    }
    if (Bo.hp <= 0) die();
  };
  const rage = (z, e, k) => {
    tell(k, z, e);
    K.wave(Bo.p, 130, 0.7, [2.4, 0.5, 1.8], 1.5);
    Gs.shock?.(Bo.p, 80);
    Bl.shake = Math.max(Bl.shake || 0, 1.2);
    K.boomS(1, 0.55);
    if (!Bo.rp && Bo.p.distanceTo(S.pos) < 60) Hr.v.addScaledVector(a.copy(S.pos).sub(Bo.p).normalize(), 130);
    Bo.cd = Math.min(Bo.cd, 0.9);
  };
  /* the blows that reach all round (skills of Zero) */
  Bo.near = (p, r, k) => {
    if (!Bo.live) return;
    const D = Bo.p.distanceTo(p);
    if (D > r + 5) return;
    a.copy(Bo.p).sub(p);
    if (a.lengthSq() < 0.5) a.copy(S.F);
    const e = ss(r + 6, r * 0.2, D);
    /* one great blow is made of several small ones: only the first of them in a moment counts in full */
    const again = G.t - (Bo.nt || -9) < 0.25 ? 0.15 : 1;
    Bo.nt = G.t;
    Bo.hurt(17 * Math.min(k, 3) * e * again, a, k > 0.8 && again === 1 ? 120 + 90 * Math.min(k, 3) * e : 0);
  };
  /* drawn to the point that Zero has made: he can't get away from it and does nothing else */
  Bo.pull = (p, R, k, dt) => {
    if (!Bo.live) return;
    const D = a.copy(p).sub(Bo.p).length();
    if (D > R || Bo.st === 'held') return;
    Bo.v.multiplyScalar(Math.exp(-dt * 2.5)).addScaledVector(a, ((210 * k) / (D || 1)) * dt);
    Bo.st = 'thrown';
    Bo.a = null;
    Bo.th = Math.max(Bo.th || 0, 0.25);
    for (const m of beams) m.visible = false;
  };
  /* caught in the space where nothing has weight: he hangs in the air, and what he was about to do comes to nothing */
  Bo.hold = (p, R1, dt) => {
    if (!Bo.live || Bo.st === 'held' || Bo.p.distanceTo(p) > R1) return;
    Bo.v.multiplyScalar(Math.exp(-dt * 4)).add(V3(0, 7 * dt, 0));
    Bo.st = 'thrown';
    Bo.a = null;
    Bo.th = Math.max(Bo.th || 0, 0.25);
    for (const m of beams) m.visible = false;
    Bo.hurt(dt * 2.4, UP, 0);
  };
  Bo.drop = (p, R1) => {
    if (Bo.live && Bo.p.distanceTo(p) < R1 * 1.1) Bo.hurt(48, V3(rn() * 0.4, -1, rn() * 0.4), 330);
  };
  const die = () => {
    Bo.live = 0;
    Bo.on = 3;
    Bo.t = 0;
    Bo.hp = 0;
    hide();
    Bo.L.length = 0;
    Bo.v.multiplyScalar(0.4).setY(24);
    Hr.ult = 100;
    Hr.hp = 100;
    Hr.zoom = 1;
    Fj.kills++;
    K.boomS(1.2, 0.6);
    K.wave(Bo.p, 190, 0.9, [2.6, 0.7, 2], 1.7);
    Bl.shake = Math.max(Bl.shake || 0, 1.6);
    tell('f', `[[「${Bo.w.zh}」的信号消失]]，官方沉默`, `[[Signal of ${Bo.w.en} lost]]. The authorities are silent`);
  };

  /* ================= moving ================= */
  /* what he flies into gives way. Few pieces at a time: the rest of the picture needs its share */
  const plow = (dt, hard) => {
    const V = Bo.v.length(),
      n = Math.max(1, Math.ceil((V * dt) / 3));
    Bo.pk = (Bo.pk || 0) - dt;
    if (Bo.p.y - K.gnd(Bo.p.x, Bo.p.z) < 6) Cars.ram(Bo.p, a.copy(Bo.p).addScaledVector(Bo.v, dt), Bo.v, 1);
    St.ram(Bo.p, a.copy(Bo.p).addScaledVector(Bo.v, dt), 2, b.copy(Bo.v).multiplyScalar(0.5));
    for (let i = 0; i < n; i++) {
      a.copy(Bo.p).addScaledVector(Bo.v, dt / n);
      const g = K.gnd(a.x, a.z) + 1.4;
      if (a.y < g) {
        if (Bo.v.y < -60) {
          Gd.crater(a, 9, 2.4);
          Bl.boom(a.clone(), 14, {});
          Gs.shock?.(a, 60);
          Gt.burst('chunk', a, V3(0, 14, 0), 90, 22, { r: 5, s: 1.1 });
          Snd.at?.('boom', a, G.cam.position, 1.2, 0.7);
        }
        a.y = g;
        Bo.v.y = Math.max(0, Bo.v.y) + (hard ? 6 : 0);
        Bo.v.multiplyScalar(0.9);
      }
      if (K.solid(a.x, a.y, a.z)) {
        if (V < 40) {
          Bo.v.multiplyScalar(-0.2).setY(16);
          return;
        }
        if (Bo.pk <= 0) {
          Bo.pk = 0.05 + 6 / V;
          b.copy(Bo.v).divideScalar(V);
          Bd.poke(a.clone(), Bo.v.clone().multiplyScalar(0.6), Math.min(330, 130 + V * 0.6), 2.6, 1);
          Bd.blast(a, 9, 24 + V * 0.05, b.clone());
          for (const o of Br.near(a.x, a.z, 3)) if (Br.at(a.x, a.y, a.z)) Br.hit(o, a.clone(), 4, Bo.v.clone().multiplyScalar(0.4), 1.5);
          const w = Bd.where(a.x, a.y, a.z);
          if (w && Fw.can(w.B) && Math.random() < (hard ? 0.6 : 0.25)) Fw.fell(w.B, a.y, b.x, b.z, 0.2, 0.6);
          Snd.at?.('crunch', a, G.cam.position, 0.9, 0.75);
          Bo.v.multiplyScalar(0.94);
        }
      }
      Bo.p.copy(a);
    }
  };
  /* steer towards a wanted speed */
  const want = (x, y, z, dt, e) => {
    const k = 1 - Math.exp(-dt * e);
    Bo.v.x += (x - Bo.v.x) * k;
    Bo.v.y += (y - Bo.v.y) * k;
    Bo.v.z += (z - Bo.v.z) * k;
  };

  /* ================= let loose =================
     from the weather panel: he comes down over the city and takes it apart by himself. In the fighter or in the airliner there is no Zero to fight: he goes from house to house,
     and turns on the aircraft when it comes too near. tp, tv: what he is after, and how fast that moves */
  const tp = V3(),
    tv = V3(),
    home = V3();
  let rt = 0;
  const aim = (dt) => {
    if (!Bo.rp) return void (tp.copy(S.pos), tv.copy(Hr.v || S.vel));
    if (Bo.ra) {
      tp.copy(S.pos);
      tv.copy(S.vel);
      if ((Bo.ra -= dt) <= 0 || !S.alive || Fj.dead || Bo.p.distanceTo(S.pos) > 1700) Bo.ra = 0;
      return;
    }
    tv.set(0, 0, 0);
    if (Bo.a || (rt -= dt) > 0) return;
    rt = rnd(2.2, 4.2);
    if (Fj.on && S.alive && !Fj.dead && Bo.p.distanceTo(S.pos) < 1200 && Math.random() < 0.45) return void (Bo.ra = rnd(4, 7));
    let best = null,
      bs = -1;
    for (let i = 0; i < 18; i++) {
      const t = rnd(0, TAU),
        q = rnd(50, 330),
        x = Bo.p.x + Math.cos(t) * q,
        z = Bo.p.z + Math.sin(t) * q;
      if (Math.hypot(x - home.x, z - home.z) > 1500) continue;
      for (const o of City.near(x, z)) {
        if (!o[7] || o[7] === City.px || o[6] > 6 || o[12]) continue;
        const h = o[4] - GY,
          sc = Math.min(h, 170) * rnd(0.4, 1) + Math.min(o[2], 60) * 0.5 - q * 0.08;
        if (sc > bs) (bs = sc), (best = o);
      }
    }
    if (best) tp.set(best[0], GY + clamp((best[4] - GY) * rnd(0.3, 0.7), 5, 150), best[1]);
    else tp.set(home.x + rn() * 900, GY + 40, home.z + rn() * 900);
  };
  /* what would have hit Zero */
  const sting = (n, p) => {
    if (!Bo.rp) return Hr.hurt(n, p);
    if (!Bo.ra || !Fj.on || Fj.dead) return;
    if (n < 0.3) {
      /* a beam that sweeps over it: not every tenth of a second a whole hit */
      if ((Bo.bt = (Bo.bt || 0) + n) < 0.8) return;
      n = 0.5;
      Bo.bt = 0;
    }
    Fj.hurt(Math.min(0.7, n * 0.7), Bo.p.clone());
  };
  Bo.loose = (on) => {
    if (!on) {
      if (Bo.rp) Bo.quit();
      return;
    }
    if (Bo.on) return;
    if (Hr.on) return Bo.come();
    Bo.begin();
    Bo.rp = 1;
    Bo.ra = 0;
    Bo.w = WHO[0];
    Bo.on = 1;
    Bo.t = 2.5;
    tell('c' + (Bo.rn = (Bo.rn || 0) + 1), '[[实验体「一」冲出收容所]]，正在市中心拆楼，请立即远离', '[[Experiment ONE has broken out]] and is tearing down the city centre. Get away from there');
    if (Fj.on) plan2 = G.t + 9;
    K.boomS(0.5, 0.42);
  };
  let plan2 = 0;
  Bo.quit = () => {
    if (!Bo.rp) return;
    Bo.rp = Bo.ra = 0;
    Bo.end();
    Hr.kit.still();
  };

  /* ================= what he does =================
     every attack begins with a moment in which one sees it coming: his heart and eyes flare up, he draws back */
  const ATT = {
    rush: { w: 0.95 },
    beam: { w: 1.05 },
    orbs: { w: 0.8 },
    slam: { w: 0.8 },
    fall: { w: 1.9 },
    cut: { w: 0.85 },
    rain: { w: 1.6 },
    spear: { w: 2 },
  };
  const pick = (D) => {
    const L = [];
    if (Bo.rp) {
      /* alone in the city: fists through the walls, blades, beams, and now and then the great one */
      if (Bo.ra) return ['beam', 'orbs', 'orbs'][(Math.random() * 3) | 0];
      if (G.t - (Bo.lastF || -99) > 26) return (Bo.lastF = G.t), Math.random() < 0.5 ? 'spear' : 'fall';
      if (G.t - (Bo.lastR || -99) > 40 && Bo.ph > 1) return (Bo.lastR = G.t), 'rain';
      return ['rush', 'rush', 'rush', 'cut', 'cut', 'beam', 'beam', 'slam'][(Math.random() * 8) | 0];
    }
    /* where he can't be seen he does not cut and does not shoot: at most he comes flying */
    if (Bo.os > 0.2) return 'rush';
    const low = S.pos.y - K.gnd(S.pos.x, S.pos.z) < 45;
    L.push('rush', 'rush');
    for (const k of Bo.w.at) if (D > (k === 'cut' ? 14 : 38)) L.push(k);
    /* blades from everywhere: only when he is angry, and not twice running */
    if (Bo.w.rain && Bo.ph > 1 && D < 130 && G.t - (Bo.lastR || -99) > 17) return (Bo.lastR = G.t), 'rain';
    if (low && D < 220) L.push('slam', 'slam');
    if (Bo.ph > 2 && G.t - (Bo.lastF || -99) > 22) return (Bo.lastF = G.t), Bo.w.big;
    let k = L[(Math.random() * L.length) | 0];
    if (k === Bo.last && Math.random() < 0.7) k = L[(Math.random() * L.length) | 0];
    return (Bo.last = k);
  };
  const strike = (n, push) => {
    if (Bo.rp) return;
    if (Hr.dead || Hr.inv > 0 || (Hr.act?.k === 'seize' && Hr.act.st)) return;
    a.copy(S.pos).sub(Bo.p).normalize();
    Hr.hurt(n * Bo.w.k, null);
    Hr.v.copy(a).multiplyScalar(push).add(V3(0, push * 0.12, 0));
    Hr.act = null;
    /* a moment in which nothing else can hit him: no blow comes on top of another */
    Hr.inv = 0.7;
    K.wave(S.pos, 60, 0.4, [2.2, 0.7, 1.7], 1.4);
    K.boomS(1.1, 0.75);
    Snd.play('impact', 1.1, 0.7);
    Bl.shake = Math.max(Bl.shake || 0, 1.7);
  };
  const fight = (dt) => {
    const A = Bo.a,
      D = f.copy(tp).sub(Bo.p).length();
    f.divideScalar(D || 1);
    /* does Zero have him in the picture? */
    const see = Bo.rp || -f.dot(S.F) > 0.74;
    Bo.os = see ? 0 : (Bo.os || 0) + dt;
    Bo.dz = Math.max(0, (Bo.dz || 0) - dt * 4);
    if (Bo.st === 'held') {
      a.copy(S.F).setY(0).normalize();
      Bo.p.copy(tp).addScaledVector(a, 0.98).add(b.set(S.R.x * 0.14, -0.28, S.R.z * 0.14));
      Bo.v.set(0, 0, 0);
      Bo.glow = Math.max(Bo.glow, 0.5 + 0.5 * Math.random());
      if (Hr.act?.k !== 'seize') Bo.st = 'free';
      return;
    }
    if (Bo.st === 'stag' || Bo.st === 'dazed') {
      Bo.th -= dt;
      Bo.v.multiplyScalar(Math.exp(-dt * 6));
      if (Bo.st === 'dazed' && Math.random() < dt * 26) Fx.emit({ p: Bo.p.clone().add(V3(rn(), rn() * 1.6 + 0.6, rn())), v: V3(rn() * 9, rn() * 8 + 3, rn() * 9), s: 0.025, type: 2, life: 0.5, a: 1.7, c: [1, 0.6, 0.95], drag: 1, streak: 0.02 });
      plow(dt, 0);
      if (Bo.dzn) (Bo.dzn = 0), (Bo.st = 'dazed'), (Bo.th = 2.6);
      if (Bo.th <= 0) (Bo.st = 'free'), (Bo.cd = Math.max(Bo.cd, 0.8));
      return;
    }
    if (Bo.dzn && Bo.st !== 'thrown') return (Bo.dzn = 0), (Bo.st = 'dazed'), (Bo.th = 2.6), (Bo.a = null), beams.forEach((m) => (m.visible = false));
    if (Bo.st === 'thrown') {
      Bo.th -= dt;
      Bo.v.multiplyScalar(Math.exp(-dt * 1.5));
      Bo.v.y -= 12 * dt;
      plow(dt, 1);
      if (Bo.th <= 0) (Bo.st = Bo.dzn ? 'dazed' : 'free'), Bo.dzn && (Bo.th = 2.6), (Bo.dzn = 0), (Bo.cd = Math.max(Bo.cd, 1.1));
      return;
    }
    if (!A) {
      /* free: he circles, near enough to be seen, and closes in from afar */
      if ((Bo.sw -= dt) < 0) (Bo.sw = rnd(1.6, 4)), (Bo.side = -Bo.side);
      const far = D > 190,
        R0 = 38 + 10 * Math.sin(G.t * 0.6),
        rad = clamp((D - R0) * 1.6, -34, far ? 480 : 70),
        sd = far ? 0 : 20 * Bo.side * (1 + 0.15 * Bo.ph);
      if (Bo.os > 0.6 && !far) {
        /* he does not hang about behind his back: he comes round to where he is seen */
        a.copy(S.F).setY(0).normalize().multiplyScalar(44).add(tp).addScaledVector(S.R, 10 * Bo.side).setY(tp.y + 5);
        a.y = Math.max(a.y, K.gnd(a.x, a.z) + 7);
        a.sub(Bo.p).multiplyScalar(2);
        if (a.length() > 150) a.setLength(150);
        want(a.x, a.y, a.z, dt, 3);
        plow(dt, 0);
        if (!Hr.dead && Bo.os > 6 && (Bo.cd -= dt) <= 0) (Bo.a = { k: 'rush', t: 0, s: 0 }), Snd.at?.('tear', Bo.p, G.cam.position, 1, 1.3);
        return;
      }
      const hg = K.gnd(Bo.p.x, Bo.p.z) + 7;
      let vy = f.y * rad + (tp.y + 4 + 3 * Math.sin(G.t * 1.1) - Bo.p.y) * 1.2;
      if (Bo.p.y < hg) vy = Math.max(vy, 14);
      want(f.x * rad - f.z * sd, clamp(vy, -120, 160), f.z * rad + f.x * sd, dt, far ? 3 : 2.4);
      plow(dt, 0);
      if (Hr.dead) return;
      if ((Bo.cd -= dt) <= 0 && D < (Bo.rp ? 1300 : 700)) {
        const k = pick(D);
        Bo.a = { k, t: 0, s: 0 };
        Snd.at?.('tear', Bo.p, G.cam.position, 0.7, k === 'fall' ? 0.5 : 1.7);
      }
      return;
    }
    A.t += dt;
    const w = ATT[A.k].w * (Bo.ph > 1 ? 0.85 : 1);
    const done = (cd) => {
      Bo.a = null;
      Bo.cd = (Bo.rp ? 0.4 : 1) * cd * (Bo.ph === 1 ? 1.45 : Bo.ph === 2 ? 1.1 : 0.85) + Math.random() * 0.6;
      for (const m of beams) m.visible = false;
    };
    if (A.s === 0) {
      /* the moment before */
      Bo.glow = Math.max(Bo.glow, A.t / w);
      const u = A.k === 'fall' ? 190 : A.k === 'rain' ? 1 : A.k === 'slam' ? 70 : -9;
      want(-f.x * 12, u > 0 ? u : f.y * -9, -f.z * 12, dt, 6);
      plow(dt, 0);
      if (A.t < w) return;
      A.s = 1;
      A.t = 0;
      if (A.k === 'rush') {
        /* he aims at where Zero will be */
        A.n = tp.clone().addScaledVector(tv, Math.min(0.2, D / 900)).sub(Bo.p).normalize();
        A.L = Math.min(900, D + 110);
        A.l = 0;
        K.wave(Bo.p, 40, 0.4, [2, 0.6, 1.6], 1.2);
        Snd.at?.('boom', Bo.p, G.cam.position, 1.1, 0.95);
      } else if (A.k === 'beam') {
        eye.copy(Bo.p).setY(Bo.p.y + 0.9);
        A.n = tp.clone().sub(eye).normalize().applyAxisAngle(UP, 0.34 * Bo.side).normalize();
        A.T = 1.7 + 0.35 * Bo.ph;
        A.h = 0;
      } else if (A.k === 'orbs') {
        A.N = 2 + Bo.ph;
        A.h = 0;
      } else if (A.k === 'slam') A.y = Bo.p.y;
      else if (A.k === 'fall') A.to = tp.clone();
      return;
    }
    if (A.k === 'rush') {
      Bo.glow = 1;
      const V = 270 + 30 * Bo.ph;
      Bo.v.copy(A.n).multiplyScalar(V);
      /* does he pass him on the way of this picture? */
      a.copy(tp).sub(Bo.p);
      const t = clamp(a.dot(A.n), 0, V * dt);
      const near = a.addScaledVector(A.n, -t).length();
      A.l += V * dt;
      if (!Bo.rp && near < (Hr.act?.k === 'dash' ? 3 : 5) && !Hr.dead) {
        Bo.p.copy(tp).addScaledVector(A.n, -2.6);
        if (Hr.act?.k === 'punch' && Hr.act.bo && !Hr.act.d) {
          /* fist against fist: both fly apart, and the street under them pays for it */
          K.wave(Bo.p, 210, 0.8, [2, 1.6, 2.6], 1.8);
          Gs.shock?.(Bo.p, 120);
          K.smash(Bo.p.clone(), UP.clone(), 24, 1);
          Hr.act = null;
          Hr.v.copy(A.n).multiplyScalar(150).setY(30);
          Bl.shake = 1.8;
          K.boomS(1.3, 0.5);
          Bo.hurt(9, a.copy(A.n).negate(), 190);
          return;
        }
        strike(0.95, 120);
        Bo.v.multiplyScalar(0.15);
        /* in the later rounds one blow is not enough */
        if (Bo.ph > 1 && !A.two && Math.random() < 0.6) Bo.a = { k: 'rush', t: ATT.rush.w * 0.35, s: 0, two: 1 };
        else done(1.7);
        return;
      }
      plow(dt, 0);
      if (A.l > A.L) {
        Bo.v.multiplyScalar(0.25);
        if (Bo.ph > 1 && !A.two) Bo.a = { k: 'rush', t: ATT.rush.w * 0.3, s: 0, two: 1 };
        else done(1.5);
      }
    } else if (A.k === 'beam') {
      Bo.glow = 1.2;
      want(-f.z * 14 * Bo.side, 0, f.x * 14 * Bo.side, dt, 3);
      plow(dt, 0);
      R.M.head.updateWorldMatrix(true, false);
      eye.set(0, 0.169, -0.13).applyMatrix4(R.M.head.matrixWorld);
      a.copy(tp).sub(eye).normalize();
      /* it turns only so fast: who flies across it quickly gets away */
      const an = Math.acos(clamp(a.dot(A.n), -1, 1)),
        mx = (0.42 + 0.16 * Bo.ph) * dt;
      A.n.lerp(a, an > 1e-4 ? Math.min(1, mx / an) : 1).normalize();
      let L = K.ray(eye, A.n, 1200, c) || 1200,
        on = 0;
      a.copy(tp).sub(eye);
      const t = a.dot(A.n);
      if (!Hr.dead && t > 1 && t < L + 1.5 && a.addScaledVector(A.n, -t).length() < 1.5) (L = t), (on = 1);
      c.copy(eye).addScaledVector(A.n, L);
      A.c = (A.c || V3()).copy(c);
      A.on = 1;
      beams.forEach((m, i) => {
        b.set((i ? 1 : -1) * 0.034, 0.169, -0.128).applyMatrix4(R.M.head.matrixWorld);
        m.position.copy(b);
        d.copy(c).sub(b);
        const l = d.length();
        m.quaternion.setFromUnitVectors(a.set(0, 0, -1), d.divideScalar(l || 1));
        const wd = 0.055 * (0.9 + 0.2 * Math.random()) + G.cam.position.distanceTo(b) * 0.0008;
        m.scale.set(wd, wd, l);
        m.material.uniforms.uP.value = 1;
        m.material.uniforms.uL.value = l;
        m.visible = true;
      });
      if ((A.h -= dt) <= 0) {
        A.h = 0.12;
        Snd.at?.('tear', eye, G.cam.position, 0.3, 1.9);
        if (on) sting(0.16 * Bo.w.k, null);
        else if (L < 1199) {
          Bd.poke(c.clone().addScaledVector(A.n, 0.8), A.n.clone().multiplyScalar(80), 210, 2.6, 1);
          Bd.blast(c, 6, 16, A.n.clone());
          Cars.blast?.(c, 4, 12);
          const w2 = Bd.where(c.x + A.n.x, c.y + A.n.y, c.z + A.n.z);
          if (w2 && Fw.can(w2.B) && Math.random() < 0.25) Fw.fell(w2.B, c.y, A.n.x, A.n.z, 0.08, 0.2);
        }
        Fx.emit({ p: c.clone(), s: 2.4, type: 4, life: 0.09, a: 1.2, c: [1, 0.5, 0.95], drag: 0 });
      }
      for (let i = 0; i < 2; i++) Fx.emit({ p: c.clone(), v: V3(rn() * 34 - A.n.x * 16, rn() * 26 + 10, rn() * 34 - A.n.z * 16), s: 0.04, type: 2, life: 0.3 + Math.random() * 0.5, a: 1.7, c: [1, 0.55, 0.9], drag: 1.2, streak: 0.02 });
      if (A.t > A.T) done(1.8);
    } else if (A.k === 'cut') {
      /* one after the other, each at another slant */
      Bo.glow = 0.7;
      want(-f.z * 22 * Bo.side, 2, f.x * 22 * Bo.side, dt, 4);
      plow(dt, 0);
      A.N ??= 1 + Bo.ph;
      if ((A.h = (A.h || 0) - dt) <= 0 && A.N-- > 0) {
        A.h = 0.52 - 0.05 * Bo.ph;
        A.i = (A.i || 0) + 1;
        const T1 = D / 190;
        a.copy(tp).addScaledVector(tv, Math.min(0.3, T1) * 0.4).sub(Bo.p).normalize();
        blade(Bo.p.clone().addScaledVector(a, 3), a.clone(), (A.i % 2 ? 1 : -1) * rnd(0.25, 1.1), 13 + 4 * Bo.ph, 190);
        Snd.at?.('tear', Bo.p, G.cam.position, 1, 2.1);
        Snd.at?.('impact', Bo.p, G.cam.position, 0.5, 1.9);
      }
      if (A.N <= 0 && A.h < -0.15) done(1.5);
    } else if (A.k === 'rain') {
      /* a hundred metres round him every wall and every street is cut, again and again. Out of it, or into him */
      Bo.glow = 1.5;
      want(0, 0, 0, dt, 5);
      plow(dt, 0);
      A.T ??= 3.4 + 0.5 * Bo.ph;
      A.h = (A.h || 0) - dt;
      A.g = (A.g || 0) - dt;
      if (A.h <= 0) {
        A.h = 0.045;
        const t = rnd(0, TAU),
          q = RAIN * Math.sqrt(Math.random()),
          x = Bo.p.x + Math.cos(t) * q,
          z = Bo.p.z + Math.sin(t) * q,
          g0 = K.gnd(x, z),
          y = rnd(g0 + 2, Math.max(g0 + 26, Math.min(City.top(x, z), Bo.p.y + 40)));
        if (Bo.w.sky) {
          /* his space is another: columns of light come down */
          const y1 = Math.max(g0, City.top(x, z));
          mesh(b.set(x, y1 + 55, z).clone(), V3(1, 0, 0).applyAxisAngle(UP, rnd(0, 3)), UP.clone(), 60, 2.2, 0.26, 0);
          b.y = y1 + 0.5;
          Fx.emit({ p: b.clone(), s: 9, type: 4, life: 0.09, a: 1, c: [1, 0.6, 0.9], drag: 0 });
          Bd.blast(b, 9, 26, V3(0, -1, 0));
          Bd.poke(b.clone(), V3(0, -190, 0), 290, 2.8, 1);
          const w3 = Bd.where(b.x, b.y - 2, b.z);
          if (w3 && Fw.can(w3.B) && Math.random() < 0.1) Fw.fell(w3.B, b.y - 6, rn(), rn(), 0.2, 0.5);
        } else slash(b.set(x, y, z), rnd(9, 26));
        if (Math.random() < 0.4) Snd.at?.('tear', b, G.cam.position, 0.5, 1.7 + Math.random() * 0.8);
      }
      if (A.g <= 0) {
        A.g = 0.26;
        Bl.shake = Math.max(Bl.shake || 0, 0.5 * ss(300, 60, D));
        if (D < RAIN && !Hr.dead) {
          slash(b.copy(tp).add(V3(rn() * 3, rn() * 3, rn() * 3)), 6);
          sting(0.07 * Bo.w.k, null);
        }
      }
      if (A.t > A.T) done(2.4);
    } else if (A.k === 'spear') {
      /* fire drawn out like a bow, and let go */
      Bo.glow = 2;
      want(0, 0, 0, dt, 6);
      plow(dt, 0);
      if (!A.f) {
        A.f = 1;
        a.copy(tp).addScaledVector(tv, Math.min(0.4, D / 620) * 0.6).sub(Bo.p).normalize();
        Bo.sp = { p: Bo.p.clone().addScaledVector(a, 3), v: a.clone().multiplyScalar(560), t: 0 };
        K.wave(Bo.p, 90, 0.5, [3, 1.4, 0.5], 1.6);
        K.boomS(1.2, 0.7);
      }
      if (A.t > 0.8) done(2.6);
    } else if (A.k === 'orbs') {
      Bo.glow = 0.8;
      want(-f.z * 30 * Bo.side, 4, f.x * 30 * Bo.side, dt, 3);
      plow(dt, 0);
      if ((A.h -= dt) <= 0 && A.N-- > 0) {
        A.h = 0.24;
        a.copy(f).applyAxisAngle(UP, rnd(-0.5, 0.5)).add(V3(0, rnd(0, 0.5), 0)).normalize();
        if (Bo.L.length < orb.length) Bo.L.push({ p: Bo.p.clone().addScaledVector(a, 2.4), v: a.clone().multiplyScalar(120), t: 0 });
        Snd.at?.('boom', Bo.p, G.cam.position, 0.7, 1.7);
      }
      if (A.N <= 0 && A.h < -0.2) done(2);
    } else {
      /* down onto the street. The great one comes from far above */
      const big = A.k === 'fall';
      Bo.glow = 1.6;
      if (big) {
        /* he follows him until shortly before he falls */
        if (A.t < 0.5) return void (A.to.copy(tp), want(0, 0, 0, dt, 8), plow(dt, 0));
        a.copy(A.to).setY(K.gnd(A.to.x, A.to.z) + 1).sub(Bo.p).normalize().multiplyScalar(820);
        Bo.v.copy(a);
      } else {
        a.copy(tp).sub(Bo.p).setY(0);
        const l = a.length();
        a.multiplyScalar(Math.min(1, 200 / (l || 1)));
        Bo.v.set(a.x, -330, a.z);
      }
      const g = K.gnd(Bo.p.x, Bo.p.z) + 1.4;
      if (Bo.p.y + Bo.v.y * dt <= g + 1 || A.t > 3) {
        Bo.p.y = Math.max(g, Bo.p.y + Bo.v.y * dt);
        Bo.v.set(0, 0, 0);
        const r = big ? 190 : 95;
        b.copy(Bo.p).setY(g - 1.4);
        Gd.crater(b, big ? 20 : 11, big ? 5 : 2.8);
        Bl.boom(b.clone(), big ? 34 : 20, {});
        K.wave(b, r * 1.6, big ? 1 : 0.6, [2.2, 0.9, 1.9], 1.5);
        Gs.shock?.(b, r);
        Gt.burst('chunk', b, V3(0, 18, 0), big ? 260 : 130, 28, { r: 7, s: 1.3 });
        Snd.play('boom', 1.2, big ? 0.5 : 0.65);
        Snd.play('rubble', 0.8, 0.8);
        Bl.shake = Math.max(Bl.shake || 0, big ? 2.2 : 1.4);
        ruin(b, r * 0.7, big ? 9 : 4);
        const h = tp.y - K.gnd(tp.x, tp.z),
          l = Math.hypot(tp.x - b.x, tp.z - b.z);
        /* in the air the wave goes by under him */
        if (l < r && h < (big ? 40 : 16)) strike((big ? 2.6 : 1.3) * ss(r * 1.1, r * 0.2, l) + 0.3, 130);
        done(big ? 3 : 2);
      } else Bo.p.addScaledVector(Bo.v, dt);
    }
  };
  /* ================= blades =================
     nothing but an edge of light: a thin crescent that flies, or a line that is there for a tenth of a second. What it meets is parted along the line, and the upper half slides off */
  const RAIN = 105,
    BL = [];
  let SL = [];
  const mkSlash = () => {
    const g = new THREE.PlaneGeometry(2, 1, 24, 1),
      m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: { uL: { value: 1 }, uB: { value: 0 } },
        vertexShader: 'uniform float uB;varying vec2 vP;void main(){vP=vec2(position.x,position.y*2.);vec3 p=position;p.y-=uB*p.x*p.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform float uL;varying vec2 vP;void main(){float x=abs(vP.x),w=pow(max(1.-x*x,0.),.8);float y=vP.y;float e=smoothstep(w*.34+.02,0.,abs(y-.25*w)),k=smoothstep(w*.95,0.,abs(y))*.5;vec3 c=vec3(9.,7.6,8.4)*e+vec3(2.6,.25,.6)*k;gl_FragColor=vec4(c*uL*w,clamp(k*.75*uL,0.,1.)*w);}',
      });
    SL = Array.from({ length: 34 }, () => {
      const o = new THREE.Mesh(g, m.clone());
      o.visible = o.frustumCulled = false;
      o.renderOrder = 6;
      o.userData.fz = 1;
      G.scene.add(o);
      return o;
    });
  };
  Bo.mkSlash = mkSlash;
  const m4 = new THREE.Matrix4();
  const mesh = (p, n, u, L, w, T, bend) => {
    const o = SL.find((x) => !x.visible) || SL[0];
    o.visible = true;
    o.position.copy(p);
    /* x along the edge, y the way it flies */
    c.crossVectors(u, n).normalize();
    o.quaternion.setFromRotationMatrix(m4.makeBasis(u, n, c));
    o.scale.set(L, w, 1);
    o.material.uniforms.uB.value = bend;
    o.material.uniforms.uL.value = 1;
    o.userData.sl = { t: 0, T };
    return o;
  };
  const part = (p, n, k) => {
    /* one place of the cut */
    Bd.poke(p.clone(), n.clone().multiplyScalar(140 * k), 250, 1.5, 1);
    if (Math.random() < 0.35) Bd.blast(p, 5, 13 * k, n);
    for (let i = 0; i < 3; i++) Fx.emit({ p: p.clone(), v: V3(rn() * 40, rn() * 26 + 6, rn() * 40), s: 0.03, type: 2, life: 0.3 + Math.random() * 0.4, a: 1.6, c: [1, 0.8, 0.75], drag: 1.2, streak: 0.02 });
  };
  /* it flies: from p along n, turned by roll round its way, L metres to either side */
  const blade = (p, n, roll, L, v) => {
    const u = V3().crossVectors(n, UP).normalize();
    if (u.lengthSq() < 0.1) u.set(1, 0, 0);
    u.applyAxisAngle(n, roll);
    BL.push({ p, n, u, L, v, t: 0, l: 9, seen: new Set(), m: mesh(p, n, u, L * 0.5, 5, 99, 0.55) });
  };
  /* it is simply there */
  const slash = (p, L) => {
    a.set(rn(), rn() * 0.9, rn()).normalize();
    d.set(rn(), rn(), rn());
    d.addScaledVector(a, -d.dot(a)).normalize();
    const u = a.clone(),
      n = d.clone();
    mesh(p, n, u, L, 0.9, 0.16, 0.04);
    let m = 0;
    for (let s = -L; s <= L && m < 3; s += 4) {
      c.copy(p).addScaledVector(u, s);
      if (K.solid(c.x, c.y, c.z)) part(c, n, 0.8), m++;
    }
    if (m > 1) {
      const w = Bd.where(p.x, p.y, p.z);
      if (w && Fw.can(w.B) && Math.random() < 0.12) Fw.fell(w.B, p.y, n.x, n.z, 0.12, 0.4);
    }
    if (p.y < K.gnd(p.x, p.z) + 5) Bl.mark(p.clone().setY(K.gnd(p.x, p.z)), 2.5);
  };
  const blades = (dt) => {
    for (const o of SL) {
      const s = o.userData.sl;
      if (!o.visible || !s || s.T > 9) continue;
      s.t += dt;
      o.material.uniforms.uL.value = 1 - s.t / s.T;
      if (s.t >= s.T) o.visible = false;
    }
    for (let i = BL.length - 1; i >= 0; i--) {
      const q = BL[i];
      q.t += dt;
      const V = q.v * dt;
      q.l += V;
      q.p.addScaledVector(q.n, V);
      const wd = Math.min(1, 0.5 + q.t * 3);
      q.m.position.copy(q.p);
      q.m.scale.set(q.L * wd, 5 + 3 * wd, 1);
      /* Zero: how far is he from the edge that has just gone by */
      a.copy(tp).sub(q.p);
      const al = a.dot(q.n),
        x = a.dot(q.u);
      if (!q.hit && (!Bo.rp || Bo.ra) && al < 3 && al > -V - 2 && Math.abs(x) < q.L * wd && a.addScaledVector(q.n, -al).addScaledVector(q.u, -x).length() < 1.7) {
        q.hit = 1;
        sting(0.6 * Bo.w.k, null);
        if (!Bo.rp) Hr.v.addScaledVector(q.n, 25);
        slash(b.copy(tp), 5);
        Snd.play('impact', 0.9, 1.4);
      }
      /* every six metres of its way it looks along its whole edge what it meets */
      if (q.l > 6) {
        q.l = 0;
        let m = 0;
        const st = 5.5;
        for (let s = -q.L * wd + Math.random() * st; s < q.L * wd && m < 5; s += st) {
          b.copy(q.p).addScaledVector(q.u, s).addScaledVector(q.n, -8 * (s / q.L) ** 2);
          if (b.y < K.gnd(b.x, b.z)) {
            if (Math.random() < 0.3) Bl.mark(b.clone().setY(K.gnd(b.x, b.z)), 2);
            continue;
          }
          if (!K.solid(b.x, b.y, b.z)) continue;
          m++;
          part(b, q.n, 1);
          for (const o of Br.near(b.x, b.z, 2)) if (Br.at(b.x, b.y, b.z)) Br.hit(o, b.clone(), 3, q.n.clone().multiplyScalar(60), 1.6);
          const w = Bd.where(b.x, b.y, b.z);
          if (w && !q.seen.has(w.B) && Math.abs(s) < q.L * 0.7) {
            q.seen.add(w.B);
            /* parted: the upper half goes the way of the slant */
            if (Fw.can(w.B)) {
              const e = Math.sign(q.u.y) || 1,
                lx = q.n.x * 0.4 - q.u.x * e,
                lz = q.n.z * 0.4 - q.u.z * e,
                l = Math.hypot(lx, lz) || 1;
              Fw.fell(w.B, b.y, lx / l, lz / l, 0.42, 1.1);
            }
            Snd.at?.('crunch', b, G.cam.position, 0.9, 0.7);
          }
        }
        if (m) q.v *= 0.95;
      }
      if (q.t > 2.2 || q.v < 90) {
        q.m.userData.sl = { t: 0, T: 0.12 };
        BL.splice(i, 1);
      }
    }
    const o = Bo.sp;
    if (o) {
      o.t += dt;
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if (o.p.distanceToSquared(tp) < 16 || K.solid(o.p.x, o.p.y, o.p.z) || o.p.y < K.gnd(o.p.x, o.p.z)) hit = 1;
      }
      a.copy(o.v).normalize();
      for (let i = 0; i < 5; i++) Fx.emit({ p: o.p.clone().addScaledVector(a, -i * 1.9), v: V3(rn() * 9, rn() * 9 + 2, rn() * 9), s: 1.5 - i * 0.16, gs: 2.4, type: 1, life: 0.32, a: 0.9, c: [1, 0.5, 0.16], drag: 1 });
      if (hit || o.t > 3) {
        Bo.sp = null;
        if (hit) {
          const p = o.p.clone();
          Bl.big(p.clone(), V3(0, 5, 0), 3);
          Rx.strike(p.clone(), o.v, 3);
          K.wave(p, 300, 1.1, [3, 1.5, 0.6], 1.7);
          Gs.shock?.(p, 150);
          Bd.blast(p, 42, 110, a.clone());
          Bd.poke(p.clone(), a.clone().multiplyScalar(220), 330, 6, 1);
          Cars.blast?.(p, 50, 45);
          if (p.y < K.gnd(p.x, p.z) + 20) Gd.crater(p.clone().setY(K.gnd(p.x, p.z)), 18, 5);
          Snd.play('boom', 1.4, 0.5);
          Bl.shake = Math.max(Bl.shake || 0, 2);
          ruin(p, 85, 7);
          const l = p.distanceTo(tp);
          if (l < 60) strike(2.4 * ss(62, 8, l) + 0.2, 170);
        }
      }
    }
  };
  /* houses round a blow of his: some of them give way, the nearest first */
  const ruin = (p, r, n) => {
    const L = [],
      seen = new Set();
    for (let x = -r; x <= r; x += 60)
      for (let z = -r; z <= r; z += 60)
        for (const o of City.near(p.x + x, p.z + z)) {
          const id = o[7] && o[0] + '|' + o[1];
          if (!o[7] || o[7] === City.px || o[6] > 0 || seen.has(id)) continue;
          seen.add(id);
          const l = Math.hypot(o[0] - p.x, o[1] - p.z);
          if (l < r + o[11]) L.push([l, o]);
        }
    L.sort((x, y) => x[0] - y[0]);
    L.slice(0, n).forEach(([l, o], i) => (Bo.Q ??= []).push({ t: G.t + 0.08 + i * 0.13, x: o[0], z: o[1], h: o[4], l, p: p.clone() }));
  };
  const ruins = () => {
    const Q = Bo.Q;
    if (!Q?.length || Q[0].t > G.t) return;
    const e = Q.shift(),
      x = (e.x - e.p.x) / (e.l || 1),
      z = (e.z - e.p.z) / (e.l || 1);
    b.set(e.x - x * 4, GY + Math.min(9, (e.h - GY) * 0.35), e.z - z * 4);
    c.set(x, 0.1, z);
    Bd.blast(b, 18, 60, c.clone());
    Bd.poke(b.clone(), c.clone().multiplyScalar(170), 300, 4, 1);
    const w = Bd.where(b.x, b.y, b.z) || Bd.where(e.x, b.y, e.z);
    if (w && Fw.can(w.B)) Fw.fell(w.B, b.y, x, z, 0.5, 1.6);
  };
  const shots = (dt) => {
    orb.forEach((m, i) => (m.visible = i < Bo.L.length));
    for (let i = Bo.L.length - 1; i >= 0; i--) {
      const o = Bo.L[i],
        m = orb[i];
      o.t += dt;
      a.copy(tp).sub(o.p);
      const D = a.length();
      a.divideScalar(D || 1);
      b.copy(o.v).normalize();
      /* it hunts him, but it can't turn sharply, and gives up after a while */
      if (o.t < 4 && !Hr.dead) b.lerp(a, Math.min(1, dt * (1.3 + 0.35 * Bo.ph))).normalize();
      o.v.copy(b).multiplyScalar(Math.min(215, 120 + o.t * 70));
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if (o.p.distanceToSquared(tp) < 7) hit = 2;
        else if (K.solid(o.p.x, o.p.y, o.p.z) || o.p.y < K.gnd(o.p.x, o.p.z)) hit = 1;
      }
      m.position.copy(o.p);
      m.scale.setScalar(0.95 + 0.1 * Math.sin(G.t * 37 + i));
      if (hit || o.t > 6.5) {
        Bo.L.splice(i, 1);
        K.wave(o.p, 36, 0.4, [2.4, 0.6, 1.9], 1.2);
        if (hit) {
          Rx.strike(o.p.clone(), o.v, 1.2);
          Rx.blast(o.p, V3(), 8);
          Snd.at?.('boom', o.p, G.cam.position, 1, 0.9);
          if (hit === 1) Bd.blast(o.p, 12, 34, b.clone()), Bd.poke(o.p.clone(), o.v.clone().multiplyScalar(0.7), 280, 3, 1);
          const l = o.p.distanceTo(tp);
          if (l < 11) sting((hit === 2 ? 0.95 : 0.5 * ss(11, 2, l)) * Bo.w.k, o.p);
        }
      }
    }
    orb.forEach((m, i) => (m.visible = i < Bo.L.length));
  };

  /* ================= his body in the picture ================= */
  const show = (dt) => {
    const V = Bo.v.length(),
      A = Bo.a,
      hd = Bo.st === 'held',
      k = Bo.st === 'thrown' || Bo.st === 'dazed' || Bo.on === 3,
      go = k ? 0 : ss(60, 200, V);
    let P = go > 0.5 ? K.POSE.fly : K.POSE.hover;
    if (hd) P = K.POSE.held;
    else if (k) P = K.POSE.limp;
    else if (A) P = A.k === 'rush' ? (A.s ? K.POSE.fly : K.POSE.punch) : A.k === 'orbs' || A.k === 'cut' ? (A.i % 2 ? K.POSE.punch : K.POSE.throw) : A.k === 'spear' ? K.POSE.throw : A.k === 'slam' ? K.POSE.slam : A.k === 'fall' ? (A.s ? K.POSE.slam : K.POSE.gather) : A.s ? K.POSE.gather : K.POSE.hover;
    K.pose(P, dt, A || k ? 14 : 7, R.now, R.M);
    /* he looks at Zero; when he flies he lies along his way */
    a.copy(tp).sub(Bo.p);
    if (go > 0.5) a.lerp(b.copy(Bo.v), 0.85);
    const y = Math.atan2(-a.x, -a.z);
    Bo.yaw += Math.atan2(Math.sin(y - Bo.yaw), Math.cos(y - Bo.yaw)) * (1 - Math.exp(-dt * 10));
    const pi = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -1.3, 1.3);
    Bo.pi = (Bo.pi || 0) + (pi * (0.35 + 0.65 * go) - (Bo.pi || 0)) * (1 - Math.exp(-dt * 10));
    Bo.tilt += ((Bo.st === 'dazed' ? -0.35 : k ? -1.9 : -1.38 * go) - Bo.tilt) * (1 - Math.exp(-dt * 8));
    E.set(Bo.pi, Bo.yaw, k ? Math.sin(G.t * 7) * 0.4 : 0, 'YXZ');
    q0.setFromEuler(E);
    q1.setFromAxisAngle(c.set(1, 0, 0), Bo.tilt);
    R.g.quaternion.copy(q0).multiply(q1);
    R.g.position.copy(Bo.p);
    R.g.updateMatrixWorld(true);
    /* his beams, too, begin where his eyes are now */
    if (A?.on && A.c) beams.forEach((m, i) => {
      m.position.set((i ? 1 : -1) * 0.034, 0.169, -0.128).applyMatrix4(R.M.head.matrixWorld);
      d.copy(A.c).sub(m.position);
      const l = d.length();
      m.quaternion.setFromUnitVectors(a.set(0, 0, -1), d.divideScalar(l || 1));
      m.scale.z = l;
    });
    Bo.glow *= Math.exp(-dt * 4);
    Bo.hitT = Math.max(0, Bo.hitT - dt * 5);
    const u = (0.8 + 0.25 * Math.sin(G.t * (3 + 3 * Bo.ph)) + 4.5 * Bo.glow + 3 * Bo.hitT) * (Bo.on === 3 ? 0.4 + Math.random() : 1);
    R.CORE.color.setRGB(7 * u, 0.7 * u, 4.6 * u);
    R.HOT.color.setRGB(5 + 9 * Bo.glow, 0.8 + 2 * Bo.glow, 4 + 8 * Bo.glow);
    if (V > 120 && !k) {
      tr ??= Rx.trail(1, { life: 1.6, w: 0.26, gr: 0.6, a: 0.36, step: 5, swirl: 0.6, thin: 0.9 });
      Rx.lay(tr, Bo.p, ss(120, 330, V), null);
    } else if (tr) (tr.live = 0), (tr = null);
  };

  /* ================= every step ================= */
  const shell = (dt) => {
    const A = Bo.a,
      on = Bo.live && A?.k === 'rain';
    Bo.dk = clamp((Bo.dk || 0) + (on ? dt * 1.7 : -dt * 4), 0, 1);
    dome.visible = Bo.dk > 0.01;
    if (!dome.visible) return;
    if (on) dome.position.copy(Bo.p);
    dome.scale.setScalar(RAIN * 1.08 * (1 - (1 - Bo.dk) ** 3));
    dome.userData.u.uP.value = on ? Bo.dk : 1 + (1 - Bo.dk) * 3;
  };
  Bo.step = (dt) => {
    if (!Bo.rp) return step1(dt);
    /* far from the eye his blows are only heard */
    const sh = Bl.shake || 0,
      ss0 = S.shake || 0;
    Hr.kit.waves(dt);
    if (plan2 && G.t > plan2) {
      plan2 = 0;
      tell('h' + Bo.rn, '国防部：[[所有战机获准开火]]，必要时可以使用核弹', 'Ministry of Defence: [[all fighters are cleared to fire]], nuclear weapons if there is no other way');
    }
    if (Bo.on === 2 && Bo.live && !home.on) home.copy(Bo.p), (home.on = 1);
    if (Bo.on !== 2) home.on = 0;
    step1(dt);
    const n = Bo.p ? ss(1100, 60, Bo.p.distanceTo(S.pos)) : 0;
    Bl.shake = sh + Math.max(0, (Bl.shake || 0) - sh) * n;
    S.shake = ss0 + Math.max(0, (S.shake || 0) - ss0) * n;
    if (!Bo.on) (Bo.rp = 0), Hr.kit.still(), Wd.ui?.();
  };
  const step1 = (dt) => {
    if (dome) shell(dt);
    if (!Bo.on) return;
    Bo.t += dt;
    Bo.card = Math.max(0, (Bo.card || 0) - dt);
    ruins();
    if (Bo.on === 1) {
      /* the soldiers go, it gets quiet */
      if (Bo.t > 5.5 && (Bo.rp || !Hr.dead)) arrive();
      return;
    }
    if (Bo.on === 2 && Bo.st === 'in') {
      Bo.p.addScaledVector(Bo.v, dt);
      Bo.glow = 1.4;
      show(dt);
      if (Bo.p.y <= Bo.to.y + 6) {
        Bo.p.copy(Bo.to);
        Bo.v.set(0, 0, 0);
        b.copy(Bo.p).setY(Bo.p.y - 1.4);
        Gd.crater(b, 17, 4.5);
        Bl.boom(b.clone(), 36, {});
        Rx.strike(b.clone(), V3(0, -300, 0), 2.6);
        K.wave(b, 300, 1.1, [2.6, 0.9, 2.2], 1.7);
        Gs.shock?.(b, 170);
        Gt.burst('chunk', b, V3(0, 22, 0), 240, 30, { r: 7, s: 1.3 });
        for (const [q, e] of [['boom', 1.4], ['rubble', 1], ['impact', 1.1]]) Snd.play(q, e, 0.55);
        Bl.shake = 2.2;
        ruin(b, 110, 5);
        Bo.st = 'free';
        Bo.live = 1;
        Bo.cd = 2.6;
        Bo.card = 4.2;
        Hr.hp = 100;
      }
      return;
    }
    if (Bo.on === 3) {
      /* beaten: he goes down burning, and there is nothing left */
      Bo.v.y -= 16 * dt;
      Bo.p.addScaledVector(Bo.v, dt);
      Bo.glow = 1.5;
      const g = K.gnd(Bo.p.x, Bo.p.z) + 0.8;
      if (R.g.visible) {
        show(dt);
        if (Math.random() < dt * 30) Fx.emit({ p: Bo.p.clone(), v: V3(rn() * 6, 4, rn() * 6), s: 0.8, gs: 3, type: 0, life: 3, a: 0.5, c: [0.06, 0.05, 0.06], drag: 0.7 });
        if (Bo.p.y < g || Bo.t > 7) {
          R.g.visible = false;
          if (tr) (tr.live = 0), (tr = null);
          Bl.big(Bo.p.clone().setY(g + 2), V3(0, 6, 0), 2.2);
          K.wave(Bo.p, 330, 1.3, [2.8, 1, 2.3], 1.7);
          Gs.shock?.(Bo.p, 150);
          Gd.crater(Bo.p.clone().setY(g - 0.8), 15, 4);
          Gt.burst('plate', Bo.p, V3(0, 20, 0), 160, 34, { r: 2 });
          Snd.play('boom', 1.4, 0.5);
          Bl.shake = 2;
          ruin(Bo.p, 70, 3);
        }
      }
      if (Bo.t > 10) {
        /* it begins again from nothing; the next one is stronger */
        Bo.on = 0;
        Bo.no++;
        Bo.said = 0;
        Bo.base = Hr.sin;
        Fj.harm = 0;
        Hr.wt = 10;
        if (Bo.rp) return;
        tell('g', '军方：[[下一个实验品]] 正在准备', 'Army: the [[next experiment]] is being prepared');
      }
      return;
    }
    if (!Bo.live) return;
    /* Zero himself rushes through him */
    if (!Bo.rp && !Hr.dead && Hr.v.length() > 260 && Hr.act?.k !== 'punch' && G.t - (Bo.ram || -9) > 0.9 && Bo.st !== 'thrown' && Bo.st !== 'held' && Hr.act?.k !== 'seize' && Hr.act?.k !== 'jab' && Bo.a?.k !== 'rush' && Bo.p.distanceTo(S.pos) < 6) {
      Bo.ram = G.t;
      a.copy(Hr.v).normalize();
      Bo.hurt(Hr.act?.k === 'dash' ? 20 : 12, a.clone(), 260);
      K.wave(Bo.p, 60, 0.4, [1.2, 1.1, 1], 1.3);
      K.boomS(1, 0.8);
      Bl.shake = Math.max(Bl.shake || 0, 1.2);
      Hr.v.multiplyScalar(0.55);
    }
    aim(dt);
    fight(dt);
    if (!Bo.live) return;
    if (!isFinite(Bo.p.x + Bo.p.y + Bo.p.z)) Bo.p.copy(S.pos).add(V3(40, 20, 0)), Bo.v.set(0, 0, 0), (Bo.st = 'free'), (Bo.a = null);
    shots(dt);
    blades(dt);
    show(dt);
  };

  /* ================= on the glass: his name when he comes, his strength while he lives ================= */
  Bo.draw = (g, W, H, cm, k, zh) => {
    if (Bo.on === 2 && Bo.live) {
      const w = Math.min(520 * k, W * 0.42),
        x = (W - w) / 2,
        y = 92 * k;
      Bo.sh = Bo.sh === undefined || Bo.sh < Bo.hp ? Bo.hp : Bo.sh + (Bo.hp - Bo.sh) * 0.06;
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 6;
      g.textAlign = 'center';
      g.fillStyle = 'rgba(255,255,255,.95)';
      g.font = `700 ${Math.round(15 * k)}px Barlow,"Microsoft YaHei",sans-serif`;
      g.fillText(zh ? `「${Bo.w.zh}」` : Bo.w.en, W / 2, y - 9 * k);
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(8,10,16,.62)';
      g.fillRect(x, y, w, 8 * k);
      g.fillStyle = 'rgba(255,235,245,.85)';
      g.fillRect(x, y, (w * clamp(Bo.sh, 0, 100)) / 100, 8 * k);
      g.fillStyle = Bo.ph > 2 ? '#ff3b6b' : Bo.ph > 1 ? '#f0488f' : '#d94fb0';
      g.fillRect(x, y, (w * clamp(Bo.hp, 0, 100)) / 100, 8 * k);
      g.fillStyle = 'rgba(8,10,16,.8)';
      for (const q of [0.22, 0.55]) g.fillRect(x + w * q, y, 2 * k, 8 * k);
    }
    if (Bo.card > 0) {
      const t = 4.2 - Bo.card,
        q = ss(0, 0.35, t) * ss(0, 0.8, Bo.card);
      g.save();
      g.globalAlpha = q;
      g.textAlign = 'center';
      g.shadowColor = 'rgba(0,0,0,.7)';
      g.shadowBlur = 18 * k;
      g.fillStyle = '#fff';
      g.font = `900 ${Math.round(((zh ? 128 : 104) + 26 * (1 - ss(0, 0.5, t))) * k)}px ${zh ? '"Songti SC","STSong","SimSun","Noto Serif SC",serif' : 'Barlow,sans-serif'}`;
      g.fillText(zh ? `「${Bo.w.zh}」` : Bo.w.en, W / 2, H * 0.34);
      g.font = `500 ${Math.round(19 * k)}px Barlow,"Microsoft YaHei",sans-serif`;
      g.fillStyle = 'rgba(255,225,240,.95)';
      g.fillText(Bo.w.sub[zh ? 0 : 1], W / 2, H * 0.34 + 46 * k);
      g.restore();
    }
    g.textAlign = 'left';
    void cm;
    void q2;
  };
}
