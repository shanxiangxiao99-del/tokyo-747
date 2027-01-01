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
      { zh: '一', en: 'ONE', sub: ['比零更早醒来，被关了十一年', 'Awake before Zero. Locked away for eleven years'], hp: 15, k: 1.6, at: ['cut', 'cut', 'web', 'line'], big: 'spear', rain: 1, gi: 1 },
      { zh: '二', en: 'TWO', sub: ['用一的残骸重新造的', 'Rebuilt from what was left of One'], hp: 18, k: 1.8, at: ['beam', 'orbs', 'line', 'web', 'moon', 'drop'], big: 'fall', rain: 1, sky: 1, tm: 1, x2: 1 },
      { zh: '三', en: 'THREE', sub: ['没有人记得什么时候造过它', 'Nobody remembers building this one'], hp: 21, k: 2, at: ['cut', 'beam', 'orbs', 'crown', 'moon', 'line', 'purple'], big: 'purple', rain: 1, gi: 1, tm: 1, x2: 1, sph: 1 },
    ],
    SC = 1.36,
    /* how much has to be broken before they come: first word, second word, the door opens */
    LIM = [1000, 2000, 3000];
  /* what One wears: his enemy sees it, or the one who plays him */
  Bo.CLOTH = {
    face: 1,
    SUIT: [0.05, 0.05, 0.056, 0.42, 0.7],
    PLATE: [0.66, 0.67, 0.68, 0.24, 0.08],
    EDGE: [0.4, 0.035, 0.05, 0.3, 0.6],
    SKIN: [0.5, 0.03, 0.04, 0.4, 0.1],
  };
  /* Zero as the enemy: he stands on the side of the town */
  const NIL = { zh: '零', en: 'ZERO', sub: ['他站在人类这一边，来阻止你', 'He stands with the people, and has come to stop you'], hp: 18, k: 1.8, at: ['beam', 'orbs', 'beam', 'orbs', 'line'], big: 'purple', rain: 1, sky: 1, z: 1, tm: 1 };
  let R1 = null,
    R0 = null;
  const dress = () => {
    const z = !!Bo.w?.z,
      q = z ? R0 : R1;
    if (R !== q) (R.g.visible = false), (R = q);
    ghost?.off();
    ghost = q.gh;
    dome = K.domes()[z ? 0 : 1];
  };
  let K, R, beams, orb, dome, tr = null, wing = null, arcs = null, ghost = null;
  /* capes: seen whenever the one who wears them is seen */
  const capes = {};
  const follow = (m, g) => Object.defineProperty(m, 'visible', { get: () => g.visible, set() {} });
  Bo.LIM = LIM;
  Bo.prep = () => {
    K = Hr.kit;
    /* his body and his cape: body.js */
    R = R1 = By.one({});
    R.g.scale.setScalar(SC);
    By.q = 0.3;
    const lo = By.one({});
    By.q = 1;
    G.scene.remove(lo.g);
    capes.one = By.cape({ ...By.WEAR.one, M: R1.M, sc: SC, sl: 1.12, at: () => R1.g.position, vel: () => Bo.v });
    follow(capes.one.m, R1.g);
    sunMake();
    beams = [K.beam(), K.beam()];
    orb = [0, 1, 2, 3, 4].map(() => K.ball());
    Bo.mkSlash();
    dome = K.domes()[1];
    /* what opens behind his back at the end: eight blades */
    wing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const h = new Hd.Hard(),
        s1 = i & 1 ? 1 : -1,
        q = i >> 1;
      h.mat([0.03, 0.03, 0.034, 0.3, 0.9]).block([0, 0.62, 0], [0.05 - q * 0.005, 0, 0], [0, 0.56, 0], [0, 0, 0.012], 0.2);
      h.mat([0.5, 0.03, 0.03, 0.25, 0.7]).block([0.052 - q * 0.005, 0.62, 0], [0.006, 0, 0], [0, 0.55, 0], [0, 0, 0.007], 0.1);
      const o = new THREE.Mesh(h.geo(false), Hd.mat());
      o.castShadow = true;
      o.frustumCulled = false;
      o.userData = { fz: 1, s: s1, q };
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.006, 1.06, 0.016), R.HOT);
      e.position.set(0.06 - q * 0.005, 0.62, 0);
      e.userData.fz = 1;
      e.frustumCulled = false;
      o.add(e);
      wing.add(o);
    }
    wing.visible = false;
    R.M.tor.add(wing);
    arms2();
    arcs = [Mv.arc([3.2, 0.55, 0.5], -0.24, -1.7, 0.24), Mv.arc([3.2, 0.55, 0.5], -0.24, -1.25, 0.2, 0.8), Mv.arc([3.2, 0.55, 0.5], -0.22, -0.95, 0.2)];
    R1.gh = ghost = Mv.ghost(R.g, [2.1, 0.3, 0.22], 9, 0.36, lo.M, R1.M);
    R0 = K.twin;
    R0.g.scale.setScalar(SC);
    R0.g.visible = false;
    R0.gh = Mv.ghost(R0.g, [0.3, 0.8, 2.2], 9, 0.36);
    Tn.make();
    thornMake();
  };
  const hide = () => {
    for (const m of [...beams, ...orb, ...SL]) m.visible = false;
    BL.length = Bo.nx = SW.length = CR.length = Bo.nt = 0;
    Bo.calm?.();
    Bo.sp = null;
    if (dome) dome.visible = dome.userData.floor.visible = false;
    Bo.dm = null;
    FA.length = 0;
    Bo.fo = null;
    for (const q of arcs || []) q.off();
    ghost?.off();
    for (const o of lump) (o.on = 0), (o.m.visible = false);
    if (tr) (tr.live = 0), (tr = null);
  };
  Bo.begin = () => {
    Bo.on = Bo.live = Bo.no = Bo.said = 0;
    Bo.base = 0;
    Bo.L.length = 0;
    Bo.card = 0;
    Bo.sub = null;
    Tn.off();
    R.g.visible = false;
    hide();
  };
  Bo.end = () => {
    Bo.on = Bo.live = 0;
    Bo.L.length = 0;
    Tn.off();
    if (R) R1.g.visible = R0.g.visible = false;
    if (beams) hide();
  };

  /* ================= how it comes to that ================= */
  const tell = (k, z, e) => Nw.tell?.('bo' + k + Bo.no, z, e, 1);
  /* true while soldiers have nothing to do here */
  Bo.law = (dt) => {
    if (Bo.on) return Bo.on > 0;
    const s = (Hr.sin - Bo.base) / (Atc.mood === 'mad' ? 0.36 : 1) / (1 + 0.2 * Bo.no),
      w = Hr.one ? NIL : WHO[Math.min(Bo.no, 2)];
    if (s > LIM[0] && Bo.said < 1) {
      Bo.said = 1;
      tell('a', '[[政府紧急声明]]：实验体「' + (Hr.one ? '一' : '零') + '」造成的破坏已超出容忍范围', '[[Emergency statement]]: the damage done by ' + (Hr.one ? 'One' : 'Zero') + ' is past all tolerance');
    } else if (s > LIM[1] && Bo.said < 2) {
      Bo.said = 2;
      tell('b', `内阁批准 [[最后手段]]，另一个实验体「${w.zh}」的舱门正在解锁`, `Cabinet approves the [[last resort]]: the cell of experiment ${w.en} is being unlocked`);
    } else if (s > LIM[2] && !Hr.dead && Hr.act?.k !== 'fall') Bo.come();
    void dt;
    return false;
  };
  Bo.come = () => {
    const w = Hr.one ? NIL : WHO[Math.min(Bo.no, 2)];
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
    Bo.tf = Bo.tk = Bo.jb = Bo.gr = Bo.cz = Bo.ar = Bo.ab = Bo.wl = Bo.wr = Bo.sn = Bo.lastS = Bo.fin = Bo.rf = 0;
    dress();
    Bo.lock = 0;
    Bo.sub = null;
    Bo.lastW = Bo.lastR = Bo.lastF = -99;
    R.g.scale.setScalar(SC);
    wing.visible = false;
    Bo.side = 1;
    Bo.sw = 3;
    Bo.os = Bo.dz = Bo.arm = 0;
    Bo.dzt = -99;
    Bo.hl = Bo.hz = Bo.fr = 0;
    Bo.lastK = Bo.dg = -99;
    R.g.visible = true;
    tr = Rx.trail(1, { life: 3, w: 0.5, gr: 0.8, a: 0.5, step: 6, swirl: 0.6, thin: 0.9 });
  };

  /* ================= blows on him ================= */
  /* held by a quick blow: the next one finds him where he is */
  /* at seven he only waits to do his two last things once. Whoever breaks one of them off there has met it: he needs not begin it again and again before he may fall */
  const met = () => {
    if (Bo.ph < 3 || Bo.hp > 7.001) return;
    const k = Bo.a?.k;
    if (k === 'sun') Bo.sn = 1;
    else if (k === 'world' || k === 'sphere') Bo.w1 = 1;
  };
  /* and what that is: 0 when he owes nothing */
  const owed = () => (Bo.ph < 3 || Bo.rp || Bo.rf || Bo.ar > 0 || Bo.hp > 7.001 ? 0 : Bo.fin && !Bo.sn ? 'sun' : !Bo.w1 ? (Bo.w.z ? 'sphere' : 'world') : 0);
  Bo.stun = (t, n) => {
    if (!Bo.live || Bo.lock || Bo.gt || Bo.dm || Bo.st === 'held' || Bo.st === 'dazed' || Bo.st === 'turn' || Bo.a?.k === 'rev' || Bo.a?.k === 'world') return;
    /* after a whole row of blows he has learned: for a while he stands them and strikes back */
    if (G.t < (Bo.arm || 0) || G.t < (Bo.fr || 0)) return;
    Bo.st = 'stag';
    met();
    Bo.a = null;
    Bo.th = t;
    Bo.v.copy(n).multiplyScalar(26);
    for (const m of beams) m.visible = false;
  };
  /* by the neck, in Zero's hand */
  Bo.take = () => {
    Bo.st = 'held';
    met();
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
  /* how far something is from his skin. The great one is a tower, not a point */
  Bo.gap = (p) => {
    /* two of them: the nearer one counts, and what comes next hits him (Bo.gt) */
    const l = Bo.p.distanceTo(p);
    Bo.gt = 0;
    if (!Tn.up()) return l;
    const g = Tn.gap(p);
    if (g < l) return (Bo.gt = 1), g;
    return l;
  };
  /* which of the two Zero is after: the one he looks at; he does not change his mind at every glance */
  const eo = V3();
  Bo.eyeOn = () => {
    if (!Tn.up()) return (Bo.gt = 0), Bo.p;
    const s1 = (p, k) => {
      eo.copy(p).sub(S.pos);
      const l = eo.length() || 1;
      return eo.dot(S.F) / l - l * 0.0012 + k;
    };
    Tn.near(S.pos, T2);
    Bo.sel = s1(T2, Bo.sel ? 0.12 : 0) > s1(Bo.p, Bo.sel ? 0 : 0.12) ? 1 : 0;
    Bo.gt = Bo.sel;
    return Bo.sel ? T2 : Bo.p;
  };
  const T2 = V3();
  /* a blow that has met one of them */
  Bo.hit = (n, dir, push, far) => (Bo.gt && Tn.up() ? Tn.hurt(n, dir) : Bo.hurt(n, dir, push, far));
  const spark = (p, dir, N, col) => {
    for (let i = 0; i < N; i++) Fx.emit({ p: p.clone(), v: V3(rn() * 60 + dir.x * 12, rn() * 50 + 8, rn() * 60 + dir.z * 12), s: 0.035, type: 2, life: 0.35 + Math.random() * 0.6, a: 1.8, c: col, drag: 1, streak: 0.02 });
  };
  const jabbed = () => Hr.act?.k === 'jab' && Hr.act.bo;
  Bo.hurt = (n, dir, push, far) => {
    if (!Bo.live) return;
    if (Bo.lock) {
      /* while the great one stands nothing reaches him any more */
      if (G.t - (Bo.lk || -9) > 0.12) (Bo.lk = G.t), K.wave(Bo.p, 9, 0.25, [3, 1.7, 0.4], 1), Snd.at?.('impact', Bo.p, G.cam.position, 0.6, 2.2);
      return;
    }
    if (G.t < Bo.gr || Bo.st === 'turn') return;
    if (G.t < (Bo.fr || 0)) push = 0;
    /* quick blows, again and again: he reads them. Then they only ring on his arms, and he is behind the one who throws them */
    if (jabbed()) {
      if (G.t < Bo.arm) {
        n *= 0.2;
        push = 0;
        spark(Bo.p, dir, 14, [1.6, 1.5, 1.2]);
        Snd.play('impact', 0.7, 2.1);
      }
      if (G.t - (Bo.jt || -9) > 2.6) Bo.jb = 0;
      Bo.jt = G.t;
      /* not in the middle of his words: he threw them away for it, and at seven he had to begin them again, for as long as somebody went on striking.
         One answer, then a pause: in the last bar he did nothing else any more but step behind Zero (19 times in 27 seconds) */
      if (++Bo.jb >= (Bo.ph === 1 ? 5 : Bo.ph === 2 ? 4 : 3) && Bo.st !== 'held' && Bo.st !== 'dazed' && Bo.a?.k !== 'world' && Bo.a?.k !== 'sun' && G.t - (Bo.rvt ?? -9) > 3.4) {
        Bo.rvt = G.t;
        Bo.jb = 0;
        Bo.arm = G.t + 4;
        push = 0;
        Bo.st = 'free';
        Bo.a = { k: Math.random() < 0.6 ? 'rev' : Math.random() < 0.6 ? 'whirl' : 'grip', t: 0, s: 0 };
      }
    }
    if (Bo.st === 'dazed') n *= 1.35;
    /* Zero awake: G */
    if (Hr.up > 0) n *= 1.6;
    n *= 1 + 0.004 * Math.min(100, Hr.ch || 0);
    /* in stopped time one can place blows, not win the fight */
    if (Hr.stop > 0) n *= 0.45;
    const says = (Bo.a?.k === 'world' || Bo.a?.k === 'sun') && !Bo.a.s;
    if (says) n *= 0.4;
    /* over his last bar lies the armour of what he really is. First that has to go */
    if (Bo.ph > 2 && Bo.ar > 0 && !Bo.rp) {
      if (Hr.on) Hl.dealt('boss', n, jabbed() ? 'jab' : null);
      Bo.lh = G.t;
      Bo.hitT = 1;
      if (!(Hr.stop > 0)) Hr.ult = Math.min(100, Hr.ult + Math.min(6, n * 0.12));
      /* as much as two of his bars, and no blow takes more than a seventh of it */
      Bo.ar -= Math.min(0.14, n / (Bo.w.hp * 50));
      if (n > 3) {
        Hr.ch++;
        Hr.chT = 3;
        Hr.chk = 1;
        spark(Bo.p, dir, 30, [2.4, 2, 1.5]);
        Gt.burst('mail', Bo.p, V3(dir.x * 26, 12, dir.z * 26), 60, 18, { r: 1.2 });
        Snd.play('impact', 0.8, 2.4);
      }
      if (Bo.ar <= 0) bare(dir);
      return;
    }
    /* four bars. No blow goes through more than one of them */
    const lo = Math.max(0, Math.ceil(Bo.hp / 25 - 1e-6) - 1) * 25,
      /* he does not go before he has made his last cut once */
      least = Bo.ph > 2 && !Bo.rp && (!Bo.w1 || (!Bo.w.z && !Bo.sn)) ? 7 : 0;
    /* the last of his life he defends with everything: a blow takes little more than half, and no single one more than a third of what a bar holds */
    if (Bo.ph > 2 && !Bo.rp) n = Math.min(n * (Bo.fin ? 0.75 : 0.55), Bo.w.hp * 12);
    if (Hr.on) Hl.dealt('boss', n, jabbed() ? 'jab' : null);
    Bo.lh = G.t;
    Bo.hp = Math.max(lo, Math.min(Bo.hp, least), Bo.hp - n / Bo.w.hp);
    Bo.hitT = 1;
    if (!(Hr.stop > 0)) Hr.ult = Math.min(100, Hr.ult + Math.min(6, n * 0.12));
    if (n > 3) {
      Hr.ch++;
      Hr.chT = 3;
      Hr.chk = 1;
      spark(Bo.p, dir, 26, [1, 0.62, 0.95]);
      Gt.burst('mail', Bo.p, V3(dir.x * 20, 9, dir.z * 20), 40, 14, { r: 1 });
    }
    /* he is saying his words: nothing moves him. The first time nothing stops him either; later enough of it at once breaks them off */
    if (says) {
      push = 0;
      /* the black sun can't be broken off at all the first time, and later only with very much */
      const sn = Bo.a.k === 'sun';
      if ((sn ? Bo.sn : Bo.w1) && (Bo.cz += n) > (sn ? 110 : 46)) {
        Bo.cz = 0;
        Bo.a = null;
        Bo.sub = null;
        Bo.dzn = 1;
        Bo.dzt = G.t;
        K.wave(Bo.p, 120, 0.6, [3, 0.8, 0.6], 1.6);
        Snd.play('crunch', 1.2, 0.8);
      }
    }
    /* too much at once, and for a moment he only hangs there: that is the time to get at him */
    Bo.dz = (Bo.dz || 0) + n;
    if (Bo.dz > 70 && !says && G.t - Bo.dzt > 14 && Bo.st !== 'held' && !Bo.dm) (Bo.dz = 0), (Bo.dzt = G.t), (Bo.dzn = 1);
    if (push && Bo.st !== 'held' && !Bo.dm) {
      /* he is thrown, and whatever stands behind him is in the way. Not out of sight: Zero has to find him again */
      if (!far) push = Math.min(push, 190);
      Bo.st = 'thrown';
      Bo.a = null;
      Bo.th = 0.4 + push / 520;
      Bo.v.copy(dir).normalize().multiplyScalar(push);
      Bo.v.y += push * 0.06;
    }
    if (Bo.hp <= lo + 1e-6) broke(lo);
    /* he can't go before he has used both blades at once: then he does it now */
    else if (Bo.fin && !Bo.sn && !Bo.rf && Bo.hp <= least && Bo.a?.k !== 'sun' && Bo.nx !== 'sun') (Bo.nx = 'sun'), (Bo.lastS = G.t), (Bo.cd = Math.min(Bo.cd, 0.5));
    /* and the same for his last words, when they were broken off or never begun: without them he stayed at seven, however long one struck him */
    else if (least && !Bo.w1 && !Bo.rf && Bo.hp <= least && !/^(world|sphere|sun)$/.test(Bo.nx || Bo.a?.k)) (Bo.nx = Bo.w.z ? 'sphere' : 'world'), (Bo.lastW = G.t), (Bo.cd = Math.min(Bo.cd, 0.5));
  };
  /* the third colour, whole: one bar is gone, whatever was in it */
  Bo.bar = (dir) => {
    if (!Bo.live) return;
    if (Tn.up() && (Bo.gt || Bo.lock)) return Tn.hurt(75 * Tn.TH, dir, 1);
    if (Bo.st === 'turn') return;
    Bo.gr = 0;
    Bo.arm = 0;
    if (Bo.ph > 2 && Bo.ar > 0 && !Bo.rp) {
      /* what would cost him a whole bar takes a third of the armour */
      Bo.ar -= 0.34;
      if (Bo.ar <= 0.02) return bare(dir);
      Bo.hitT = 1;
      K.wave(Bo.p, 140, 0.5, [4.4, 2.6, 1], 2);
      Gt.burst('mail', Bo.p, V3(0, 10, 0), 260, 40, { r: 2, s: 1.3 });
      Snd.play('crunch', 1.3, 0.8);
      Snd.play('impact', 1.2, 1.1);
      return;
    }
    const lo = Math.max(0, Math.ceil(Bo.hp / 25 - 1e-6) - 1) * 25;
    Bo.hurt((Bo.hp - lo + 0.01) * Bo.w.hp, dir, 420, 1);
  };
  /* the armour is broken: from here on it is his own life */
  const bare = (dir) => {
    Bo.ar = 0;
    Bo.ab = 1;
    Bo.hp = Math.max(Bo.hp, 25);
    Bo.gr = G.t + 0.6;
    if (Bo.a?.k !== 'world' && Bo.a?.k !== 'sphere') (Bo.dzn = 1), (Bo.dzt = G.t), (Bo.a = null);
    /* with the second blade all of his blood comes back: four bars, and now it is about them */
    if (!Bo.w.z) (Bo.fin = 1), (Bo.gr = G.t + 3), second();
    for (const [r1, t1, c1, p1] of [[60, 0.2, [8, 6, 4], 2.6], [260, 0.7, [4.4, 2.2, 1], 2], [520, 1.3, [2, 0.6, 0.3], 1.4]]) K.wave(Bo.p, r1, t1, c1, p1);
    Gt.burst('mail', Bo.p, V3(0, 10, 0), 900, 52, { r: 2, s: 1.5 });
    Gt.burst('dark', Bo.p, V3(0, 10, 0), 120, 52, { r: 2, s: 0.8 });
    for (let i = 0; i < 90; i++) a.set(rn(), rn(), rn()).normalize(), Fx.emit({ p: Bo.p.clone(), v: a.clone().multiplyScalar(rnd(40, 190)), s: 0.09, type: 2, life: 0.5 + Math.random() * 0.6, a: 2, c: i % 3 ? [3, 1.4, 0.5] : [3, 2.6, 2], drag: 1.6, streak: 0.04 });
    for (const [n1, v1, e1] of [['crunch', 1.4, 0.6], ['impact', 1.4, 0.7], ['glass', 1, 0.6], ['boom', 1.1, 0.6]]) Snd.play(n1, v1, e1);
    Gs.shock?.(Bo.p, 130);
    Bl.shake = Math.max(Bl.shake || 0, 2);
    Hr.zoom = 1;
    tell('ar', `「${Bo.w.zh}」的 [[护甲碎了]]`, `The [[armour]] of ${Bo.w.en} is broken`);
    void dir;
  };
  /* he has two blades of his own. The left one he draws when Asura has fallen and he shows what he is, the right one when his armour breaks; with it he is whole again, and uses both at once */
  const second = () =>
    later(0.9, () => {
      if (!Bo.live || Bo.wr) return;
      /* he does not break off his last cut for it */
      if (Bo.a?.k === 'world') return second();
      draw2();
    });
  const draw1 = () => {
    Bo.wl = 0.01;
    later(0.15, () => {
      if (!Bo.live) return;
      Bo.sub = { t: 0, z: '出鞘，「昏」', e: 'Unsheathed: DUSK', last: 1 };
      steel('faL', [6, 0.7, 0.3]);
    });
  };
  const draw2 = () => {
    Bo.wr = 0.01;
    Bo.rf = 1;
    Bo.gr = G.t + 2.2;
    Bo.nx = 'sun';
    Bo.lastS = G.t;
    Bo.dzn = 0;
    Bo.a = null;
    Bo.st = 'free';
    Bo.cd = 1.1;
    Bo.sub = { t: 0, z: '出鞘，「晨」', e: 'Unsheathed: DAWN', last: 1 };
    steel('faR', [7, 5, 2.2]);
    if (!Bo.rp && Bo.p.distanceTo(S.pos) < 80) Hr.v.addScaledVector(a.copy(S.pos).sub(Bo.p).normalize(), 170);
    tell('w2', `「${Bo.w.zh}」[[拔出第二把刀，血全部回满]]`, `${Bo.w.en} [[draws the second blade and is whole again]]`);
  };
  const steel = (h, col) => {
    const p = V3(0, -0.4, 0).applyMatrix4(R.M[h].matrixWorld);
    K.wave(p, 120, 0.5, col, 2);
    K.wave(p, 30, 0.3, col, -1.6);
    for (let i = 0; i < 70; i++) a.set(rn(), rn(), rn()).normalize(), Fx.emit({ p: p.clone(), v: a.clone().multiplyScalar(rnd(20, 110)), s: 0.05, type: 2, life: 0.5, a: 2, c: col.map((x) => x * 0.4), drag: 1.5, streak: 0.04 });
    for (const [n1, v1, e1] of [['tear', 1.2, 1.7], ['glass', 0.8, 1.5], ['impact', 1, 1.3]]) Snd.play(n1, v1, e1);
    Bo.glow = 2;
    Bl.shake = Math.max(Bl.shake || 0, 1.2);
  };
  /* own designs. DAWN: long, straight, pale steel with gold along its back and a broken ring for a guard. DUSK: a black crescent, red on the inside of the curve */
  const arms2 = () => {
    const make = (len, curve, w0, edge, back, trim, lit) => {
      const h = new Hd.Hard(),
        N = 14,
        P = (t) => [curve * Math.sin(t * 2.2) * 0.5, -0.47 - len * t * (1 - 0.1 * Math.abs(curve)), -0.3 * len * t + curve * 0.55 * t * t * len];
      let p0 = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          [, y, z] = P(t),
          w = w0 * (1 - 0.55 * t ** 3) * (i === N ? 0.1 : 1) * (1 + 0.22 * Math.sin(t * Math.PI)),
          q = { e: [0, y, z - w], b: [0, y, z + w * 0.5], l: [-0.011 * (1 - t * 0.6), y, z], r: [0.011 * (1 - t * 0.6), y, z] };
        if (p0) {
          h.mat(edge);
          h.face([p0.e, q.e, q.r, p0.r]).face([p0.l, q.l, q.e, p0.e]);
          h.mat(back);
          h.face([p0.r, q.r, q.b, p0.b]).face([p0.b, q.b, q.l, p0.l]);
        }
        p0 = q;
      }
      /* the hilt lies in his fist, wound with cord; a pommel; the guard */
      h.mat([0.05, 0.03, 0.03, 0.7, 0.1]);
      for (let i = 0; i < 6; i++) h.block([0, -0.29 - i * 0.027, 0], [0.013, 0, 0], [0, 0.011, 0], [0, 0, 0.016], 0.3);
      h.mat(trim);
      h.block([0, -0.265, 0], [0.018, 0, 0], [0, 0.012, 0], [0, 0, 0.02], 0.35);
      for (let i = 0; i < 9; i++) {
        const e = -2.2 + (i / 8) * 4.4;
        h.block([0, -0.462 + 0.03 * Math.cos(e) - 0.03, 0.075 * Math.sin(e)], [0.014, 0, 0], [0, 0.012, 0], [0, 0, 0.012], 0.25);
      }
      const m = new THREE.Mesh(h.geo(false), Hd.mat()),
        l = new THREE.MeshBasicMaterial({ color: new THREE.Color(...lit), fog: false });
      l.toneMapped = false;
      /* the line of light along it: ten short pieces, one shape */
      const LP = [],
        LI = [];
      for (let i = 0; i < 10; i++) {
        const [, y0, z0] = P(i / 10),
          [, y1, z1] = P((i + 1) / 10),
          g = new THREE.BoxGeometry(0.0035, Math.hypot(y1 - y0, z1 - z0) * 0.98, 0.0035);
        g.rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(0, (y0 + y1) / 2, (z0 + z1) / 2 + w0 * 0.2);
        const n = LP.length / 3;
        LP.push(...g.attributes.position.array);
        for (const q of g.index.array) LI.push(q + n);
      }
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3));
        g.setIndex(LI);
        const o = new THREE.Mesh(g, l);
        o.userData.fz = 1;
        o.frustumCulled = false;
        m.add(o);
      }
      m.castShadow = true;
      m.frustumCulled = m.visible = false;
      m.userData.fz = 1;
      return m;
    };
    Bo.mR = make(1.35, 0, 0.034, [0.86, 0.84, 0.78, 0.14, 1], [0.62, 0.42, 0.14, 0.24, 1], [0.7, 0.48, 0.16, 0.22, 1], [9, 6, 2.2]);
    Bo.mL = make(1.0, 0.62, 0.05, [0.32, 0.03, 0.025, 0.16, 0.95], [0.02, 0.018, 0.02, 0.28, 0.95], [0.4, 0.05, 0.03, 0.25, 1], [8, 0.6, 0.25]);
    R1.M.faR.add(Bo.mR);
    R1.M.faL.add(Bo.mL);
  };
  const tint = (o, g) => {
    if (o) o.material.uniforms.uG.value = g;
    return o;
  };
  /* where the i-th sword of light stands behind him: b its middle, c1 the way it points, d across */
  const c1 = V3();
  const ray1 = (i, t) => {
    const e = -0.35 + (i / 25) * (Math.PI + 0.7),
      r = 21 + 9 * (i % 2) + 1.5 * Math.sin(t * 3 + i);
    d.copy(tp).sub(Bo.p).setY(0).normalize();
    c1.set(-d.z * Math.cos(e), Math.sin(e), d.x * Math.cos(e));
    b.copy(Bo.p).addScaledVector(d, -5).addScaledVector(c1, r);
  };
  const SW = [],
    CR = [];
  /* what DUSK takes from him becomes his: up to the end of the bar he is in */
  const drink = () => {
    if (Bo.rf) return;
    Bo.hp = Math.min(Math.min(100, Math.ceil(Bo.hp / 25 - 1e-6) * 25), Bo.hp + 1.6);
    for (let i = 0; i < 14; i++) {
      a.copy(S.pos).add(V3(rn() * 3, rn() * 3, rn() * 3));
      Fx.emit({ p: a.clone(), v: Bo.p.clone().sub(a).multiplyScalar(1.6), s: 0.08, type: 2, life: 0.55, a: 1.8, c: [2.6, 0.15, 0.12], drag: 0, streak: 0.05 });
    }
  };
  const steels = (dt) => {
    for (let i = SW.length - 1; i >= 0; i--) {
      const o = SW[i];
      o.t += dt;
      if (o.t < 0) {
        d.copy(tp).sub(o.p).normalize();
        tint(mesh(o.p.clone(), V3().crossVectors(o.u, d).normalize(), o.u.clone(), 10, 2.6, 0.03, 0), 1);
        continue;
      }
      if (!o.n) {
        const l = o.p.distanceTo(tp);
        o.n = tp.clone().addScaledVector(tv, Math.min(0.6, l / 360)).add(V3(rn() * 9, rn() * 9, rn() * 9)).sub(o.p).normalize();
        if (i % 3 === 0) Snd.at?.('tear', o.p, G.cam.position, 0.8, 2.1 + 0.5 * Math.random());
      }
      o.p.addScaledVector(o.n, 360 * dt);
      tint(mesh(o.p.clone(), V3().crossVectors(o.n, UP).normalize(), o.n.clone(), 13, 2.4, 0.03, 0), 1);
      tint(mesh(o.p.clone(), UP.clone().addScaledVector(o.n, -o.n.y).normalize(), o.n.clone(), 13, 2.4, 0.03, 0), 1);
      let end = o.t > 1.6;
      if (K.solid(o.p.x, o.p.y, o.p.z)) (end = 1), Bd.blast(o.p.clone(), 8, 26, o.n.clone()), Gt.burst('stone', o.p, o.n.clone().multiplyScalar(-14), 20, 9, { r: 1.5 });
      if (!Bo.rp && !Hr.dead && o.p.distanceTo(S.pos) < 5.5) (end = 1), G.t - (Bo.nh || -9) > 0.2 && ((Bo.nh = G.t), sting(0.4 * Bo.w.k, null));
      if (end) SW.splice(i, 1);
    }
    for (let i = CR.length - 1; i >= 0; i--) {
      const o = CR[i];
      o.t += dt;
      a.copy(tp).sub(o.p).normalize();
      if (o.t > 0.22) o.v.lerp(a.multiplyScalar(215), 1 - Math.exp(-dt * (o.t > 0.6 ? 7.5 : 3.6))).setLength(215);
      o.p.addScaledVector(o.v, dt);
      const n = o.v.clone().normalize(),
        u = V3().crossVectors(n, UP).normalize().applyAxisAngle(n, 0.5 * Math.sin(o.t * 9));
      tint(mesh(o.p.clone(), n, u, 17, 11, 0.05, 0.75), 3);
      if ((o.h -= dt) < 0) (o.h = 0.04), tint(mesh(o.p.clone(), n.clone(), u.clone(), 15, 6, 0.36, 0.75), 3);
      if ((o.x -= dt) < 0) (o.x = 0.08), tread(o.p.x, o.p.y, o.p.z, 12, n.clone());
      const hit = !Bo.rp && !Hr.dead && o.p.distanceTo(S.pos) < 9;
      if (hit) sting(0.6 * Bo.w.k, null), Hr.inf > 0 || drink(), Hr.v.addScaledVector(n, 45);
      if (hit || o.t > 3.2) CR.splice(i, 1);
    }
  };
  /* they grow out of light in half a second */
  const hold2 = (dt) => {
    /* his blood comes back within a second and a half */
    if (Bo.rf && Bo.live) (Bo.hp = Math.min(100, Bo.hp + dt * 60)), Bo.hp >= 100 && (Bo.rf = 0);
    if (!Bo.mR) return;
    for (const [m, k] of [[Bo.mL, 'wl'], [Bo.mR, 'wr']]) {
      if (Bo[k] > 0) Bo[k] = Math.min(1, Bo[k] + dt * (k === 'wl' ? 0.75 : 1.6));
      const v = ss(k === 'wl' ? 0.6 : 0.1, 1, Bo[k] || 0);
      m.visible = v > 0.01 && R === R1;
      if (m.visible) m.scale.setScalar(v);
    }
  };
  /* a bar has gone */
  const broke = (lo) => {
    if (Hr.on) Hl.stage(lo ? '打掉一段，剩 ' + lo / 25 + ' 段' : '打赢');
    if (lo === 25 && Tn.on) Bo.hp = 25.01;
    Bo.gr = G.t + 1.1;
    Bo.jb = Bo.cz = Bo.dz = 0;
    Bo.crk = 1;
    K.wave(Bo.p, 150, 0.6, [3.2, 1.6, 2.6], 1.8);
    Snd.play('impact', 1.2, 1.5);
    Snd.play('crunch', 1, 1.3);
    Hr.zoom = Math.max(Hr.zoom || 0, 0.8);
    Bl.shake = Math.max(Bl.shake || 0, 1.2);
    if (lo <= 0) return die();
    if (Bo.fin) {
      /* the end of it: each bar is only a bar. When two are gone the black sun rises once more */
      if (lo === 50 && Bo.a?.k !== 'sun' && G.t - Bo.lastS > 28) (Bo.nx = 'sun'), (Bo.lastS = G.t), (Bo.cd = 0.6);
      rage(`「${Bo.w.zh}」还剩 [[${['一', '两', '三'][lo / 25 - 1]}管血]]`, `${Bo.w.en}: [[${lo / 25} bar${lo > 25 ? 's' : ''} left]]`, 'f' + lo);
    } else if (lo === 75) (Bo.ph = 2), rage(`「${Bo.w.zh}」的 [[限制器失效]]`, `The [[limiter]] of ${Bo.w.en} has failed`, 'd');
    else if (lo === 50) {
      Bo.ph = 2;
      if (Bo.rp) 0;
      else if (Bo.w.gi) Tn.come();
      else (Bo.nx = 'halt'), (Bo.lastH = G.t), (Bo.cd = 0.4), rage(`「${Bo.w.zh}」[[让时间停住了]]`, `${Bo.w.en} [[stops time]]`, 'ti');
    }
    else if (Tn.on) {
      /* the last bar is his only when the great one has fallen */
      Bo.lock = 1;
      Bo.a = null;
      Bo.dm = null;
      Bo.dzn = 0;
      Bo.st = 'free';
      for (const m of beams) m.visible = false;
      Bo.bp = Bo.p.clone();
      Bo.sub = { t: 0, z: '修罗，护我', e: 'Asura, shield me', last: 1 };
      rage(`「${Bo.w.zh}」躲到 [[「修罗」]] 身后，先打倒它`, `${Bo.w.en} withdraws behind [[ASURA]]. It has to fall first`, 'd2');
    } else (Bo.ph = 3), Bo.rp ? rage(`「${Bo.w.zh}」[[失去控制]]，建议全城避难`, `${Bo.w.en} is [[out of control]]. The whole city is told to take shelter`, 'e') : turn();
  };
  /* what he really is */
  const turn = () => {
    Bo.st = 'turn';
    Bo.a = null;
    Bo.th = 3.2;
    Bo.dzn = 0;
    Bo.dm = null;
    for (const m of beams) m.visible = false;
    tell('e', `「${Bo.w.zh}」[[显出原身]]，建议全城避难`, `${Bo.w.en} [[shows what he really is]]. The whole city is told to take shelter`);
    K.boomS(1.2, 0.4);
    Snd.play('tear', 1, 0.35);
  };
  Bo.broke = () => tell('st', `「${Bo.w.zh}」[[挣脱了静止的时间]]`, `${Bo.w.en} [[breaks out of the stopped time]]`);
  const rage = (z, e, k) => {
    tell(k, z, e);
    K.wave(Bo.p, 130, 0.7, [2.4, 0.5, 1.8], 1.5);
    Gs.shock?.(Bo.p, 80);
    Bl.shake = Math.max(Bl.shake || 0, 1.2);
    K.boomS(1, 0.55);
    if (!Bo.rp && Bo.p.distanceTo(S.pos) < 60) Hr.v.addScaledVector(a.copy(S.pos).sub(Bo.p).normalize(), 130);
    Bo.cd = Math.min(Bo.cd, 0.9);
  };
  /* thrown about for too long he tears himself loose, and strikes back at once. For a while nothing holds him then */
  const loose1 = (D) => {
    Bo.hl = Bo.jb = 0;
    Bo.st = 'free';
    Bo.a = null;
    Bo.dzn = Bo.th = 0;
    Bo.v.set(0, 0, 0);
    Bo.fr = G.t + 2.6;
    Bo.arm = G.t + 2;
    Bo.glow = 2;
    Bo.nx = owed() || (D < 26 ? (Math.random() < 0.5 ? 'whirl' : 'grip') : Bo.ph > 1 && Math.random() < 0.5 ? 'dance' : 'grip');
    Bo.cd = 0.18;
    if (Hr.on) Hl.ev('boss 挣脱');
    for (const [r1, t1, c1, p1] of [[34, 0.2, [6, 3, 2.4], 2], [110, 0.5, [3.4, 0.8, 0.5], 1.7]]) K.wave(Bo.p, r1, t1, c1, p1);
    Gt.burst('dark', Bo.p, V3(0, 8, 0), 60, 30, { r: 2 });
    for (const [n1, v1, e1] of [['impact', 1.2, 0.8], ['tear', 0.9, 0.6]]) Snd.play(n1, v1, e1);
    Bl.shake = Math.max(Bl.shake || 0, 1.2);
    if (D < 34) strike(0.32, 150);
  };
  /* the blows that reach all round (skills of Zero) */
  Bo.near = (p, r, k) => {
    if (!Bo.live) return;
    if (Tn.up()) {
      const D = Tn.gap(p);
      if (D < r + 5) {
        const again = G.t - (Tn.nt || -9) < 0.25 ? 0.15 : 1;
        Tn.nt = G.t;
        Tn.hurt(17 * Math.min(k, 3) * Math.max(0.5, ss(r + 6, r * 0.2, D)) * again, a.copy(Tn.p).sub(p));
      }
    }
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
    if (Bo.live && Tn.up() && Tn.gap(p) < R) Tn.slow = 0.12;
    if (!Bo.live || Bo.lock || Bo.dm || Bo.st === 'turn' || Bo.a?.k === 'world' || Bo.a?.k === 'sun') return;
    const D = a.copy(p).sub(Bo.p).length();
    if (D > R || Bo.st === 'held' || G.t < (Bo.fr || 0)) return;
    Bo.v.multiplyScalar(Math.exp(-dt * 2.5)).addScaledVector(a, ((210 * k) / (D || 1)) * dt);
    Bo.st = 'thrown';
    Bo.a = null;
    Bo.th = Math.max(Bo.th || 0, 0.25);
    for (const m of beams) m.visible = false;
  };
  /* caught in the space where nothing has weight: he hangs in the air, and what he was about to do comes to nothing */
  Bo.hold = (p, R1, dt) => {
    if (Bo.live && Tn.up() && Tn.gap(p) < R1) (Tn.slow = 0.3), Tn.hurt(dt * 8, UP);
    if (!Bo.live || Bo.lock || Bo.st === 'held' || Bo.st === 'turn' || Bo.p.distanceTo(p) > R1) return;
    /* two spaces in one place: they grind against each other, and nobody holds anybody */
    if (Bo.dm || Bo.a?.vs) return;
    if (G.t - (Bo.hzt || -9) > 1) Bo.hz = 0;
    Bo.hzt = G.t;
    if ((Bo.hz = (Bo.hz || 0) + dt) > 2.2 && Bo.w.rain && Bo.ph > 1 && !Bo.rp && G.t - (Bo.lastK ?? -99) > 45) {
      /* he answers with his own: it opens inside Zero's and bursts it */
      Bo.hz = 0;
      Bo.lastK = Bo.lastR = G.t;
      Bo.st = 'free';
      Bo.th = Bo.dzn = 0;
      Bo.v.set(0, 0, 0);
      Bo.a = { k: 'rain', t: 0, s: 0, vs: 1 };
      Bo.sub = { t: 0, z: '这里归我', e: 'This place is mine', last: 1 };
      Snd.play('tear', 1, 0.6);
      if (Hr.on) Hl.ev('boss 用领域顶零的领域');
      return;
    }
    Bo.v.multiplyScalar(Math.exp(-dt * 4)).add(V3(0, 7 * dt, 0));
    Bo.st = 'thrown';
    met();
    Bo.a = null;
    Bo.th = Math.max(Bo.th || 0, 0.25);
    for (const m of beams) m.visible = false;
    /* whoever is in there slowly loses his strength */
    Bo.hurt(dt * 5, UP, 0);
  };
  Bo.drop = (p, R1) => {
    if (Bo.live && Tn.up() && Tn.gap(p) < R1) Tn.hurt(48, UP);
    if (Bo.live && Bo.p.distanceTo(p) < R1 * 1.1) Bo.hurt(48, V3(rn() * 0.4, -1, rn() * 0.4), 330);
  };
  const die = () => {
    Bo.sub = null;
    wing.visible = false;
    Bo.dm = null;
    if (Hr.on) Hl.won(Bo.w.zh);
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
          if (w) Fw.wound(w.B, a, hard ? 7 : 5, 0.6);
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
  /* as what he really is every blow of his goes through Infinity, and breaks it */
  const keen = () => {
    if (!(Bo.tf > 0.9) || Bo.rp || !(Hr.inf > 0) || Hr.dead) return;
    Hr.shatter();
  };
  /* what would have hit Zero */
  const sting = (n, p, thru) => {
    if (!Bo.rp) return keen(), Hr.hurt(n, p, thru);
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
    spear: { w: 1.7 },
    web: { w: 0.8 },
    mesh: { w: 0.42 },
    line: { w: 0.75 },
    crown: { w: 0.85 },
    moon: { w: 1.1 },
    drop: { w: 0.7 },
    purple: { w: 1.5 },
    sphere: { w: 1.4 },
    halt: { w: 0.7 },
    orbit: { w: 0.7 },
    trio: { w: 0.55 },
    plunge: { w: 0.6 },
    lock: { w: 0.45 },
    sun: { w: 11 },
    dusk: { w: 0.5 },
    night: { w: 0.7 },
    dawn: { w: 0.95 },
    swords: { w: 1.25 },
    dance: { w: 0.45 },
    fan: { w: 0.8 },
    rev: { w: 0.16 },
    whirl: { w: 0.4 },
    grip: { w: 0.6 },
    hurl: { w: 1 },
    world: { w: 7 },
  };
  const pick = (D) => {
    const L = [];
    if (Bo.nx) {
      const k = Bo.nx;
      Bo.nx = 0;
      return k;
    }
    if (Bo.rp) {
      /* alone in the city: fists through the walls, blades, beams, and now and then the great one */
      if (Bo.ra) return ['beam', 'orbs', 'orbs'][(Math.random() * 3) | 0];
      if (G.t - (Bo.lastW || -99) > 38 && Bo.t > 14) return (Bo.lastW = G.t), 'world';
      if (G.t - (Bo.lastF || -99) > 13) return (Bo.lastF = G.t), (Bo.fi = !Bo.fi) ? 'spear' : 'fall';
      if (G.t - (Bo.lastR || -99) > 30 && Bo.t > 8) return (Bo.lastR = G.t), 'rain';
      return ['rush', 'rush', 'cut', 'cut', 'beam', 'slam', 'line', 'line', 'fan', 'fan'][(Math.random() * 10) | 0];
    }
    /* where he can't be seen he does not cut and does not shoot: at most he comes flying */
    if (Bo.os > 0.2) return 'rush';
    const low = S.pos.y - K.gnd(S.pos.x, S.pos.z) < 45;
    L.push('rush', 'rush');
    for (const k of Bo.w.at) if (D > (k === 'cut' ? 14 : 38)) L.push(k);
    if (D > 24) L.push('mesh', 'mesh', 'mesh');
    /* near: a turn with blades all round him. A hand at the throat, and into the next house. Pieces of the street */
    if (D < 30) L.push('whirl', 'whirl', 'whirl', 'grip');
    if (D < 260) L.push('grip', 'grip');
    if (!Bo.w.z) {
      /* a ring of blades that fly one by one; three of him at once; the weight of the sky; crosses that shut where he is */
      if (D < 300) L.push('orbit', 'orbit', 'lock', 'lock');
      if (D < 220 && Bo.ph > 1) L.push('trio', 'trio');
      if (D < 260 && !low && G.t - (Bo.lastP || -99) > 9) L.push('plunge', 'plunge');
    }
    /* what each blade can do by itself: DUSK drinks blood, DAWN is light */
    if (Bo.wl && !Bo.w.z && D < 420) {
      L.push('dusk', 'dusk', 'dusk');
      if (G.t - (Bo.lastN || -99) > 13) L.push('night', 'night', 'night');
    }
    if (Bo.wr && !Bo.w.z) L.push('dawn', 'dawn', 'dawn', 'swords', 'swords', 'swords');
    /* with both blades in his hands: the black sun */
    if (Bo.wr && !Hr.dom && !Hr.hv && !Hr.vc && G.t - (Bo.lastS || -99) > 62) return (Bo.lastS = G.t), 'sun';
    if (D > 34 && !Bo.w.z && !Tn.on && Bo.p.y - K.gnd(Bo.p.x, Bo.p.z) < 160) L.push('hurl', 'hurl');
    /* blades from everywhere: only when he is angry, and not twice running */
    if (Bo.w.rain && Bo.ph > 1 && D < 88 && !Hr.dom && !Tn.on && G.t - (Bo.lastR || -99) > 34) return (Bo.lastR = G.t), 'rain';
    /* the last thing he has: only as what he really is */
    if (Bo.ph > 2 && !Hr.dom && !Hr.hv && G.t - (Bo.lastW || -99) > 34) return (Bo.lastW = G.t), Bo.w.z || (Bo.w.sph && Math.random() < 0.5) ? 'sphere' : 'world';
    /* those who can stop time do it, but not often */
    if (Bo.w.tm && Bo.ph > 1 && D < 260 && G.t - (Bo.lastH || -99) > 24) return (Bo.lastH = G.t), 'halt';
    if (Bo.w.z) {
      if (Bo.ph > 1) L.push('dance', 'dance', 'purple', 'drop');
      if (Bo.ph > 2) L.push('dance', 'purple', 'drop');
    } else {
      if (Bo.ph > 1) L.push('dance', 'dance', 'fan', 'drop', 'moon');
      if (Bo.ph > 2) L.push('dance', 'fan', 'web', 'crown', 'crown', 'moon', 'drop');
    }
    if (low && D < 220) L.push('slam', 'slam');
    if (Bo.ph > 2 && G.t - (Bo.lastF || -99) > 22) return (Bo.lastF = G.t), Bo.w.big;
    let k = L[(Math.random() * L.length) | 0];
    if (k === Bo.last && Math.random() < 0.7) k = L[(Math.random() * L.length) | 0];
    return (Bo.last = k);
  };
  const strike = (n, push) => {
    if (Bo.rp) return;
    keen();
    if (Hr.inf > 0 && !Hr.dead) return void Hr.touch(Bo.p);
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
    if (!Bo.rp && !Hr.dead) {
      const tied = (Bo.st === 'stag' || Bo.st === 'thrown') && !Bo.dzn && !(Hr.dom && Bo.hzt > G.t - 0.2);
      Bo.hl = tied ? (Bo.hl || 0) + dt : Math.max(0, (Bo.hl || 0) - dt * 0.4);
      if (tied && Bo.hl > (Bo.ph === 1 ? 3 : Bo.ph === 2 ? 2.4 : 1.8)) return loose1(D);
      /* he sees the heavy fist or the dash coming: he is not there any more, and behind Zero. Not every time */
      const q = Hr.act;
      if (Bo.st === 'free' && q && ((q.k === 'punch' && q.bo && !q.d) || (q.k === 'dash' && Hr.v.dot(f) < -110)) && D < 70 && G.t - (Bo.dg ?? -99) > (Bo.ph === 1 ? 12 : Bo.ph === 2 ? 9 : 6) && (!A || (!A.s && A.k !== 'world' && A.k !== 'sun' && !A.vs))) {
        Bo.dg = G.t;
        Bo.a = { k: 'rev', t: 0, s: 0 };
        for (const m of beams) m.visible = false;
        if (Hr.on) Hl.ev('boss 闪开');
        return;
      }
    }
    if (Bo.st === 'turn') {
      /* the shell bursts: he hangs there, grows, the blades open behind him */
      Bo.th -= dt;
      const t = 3.2 - Bo.th,
        k1 = ss(0.9, 2.5, t);
      want(0, 5, 0, dt, 4);
      Bo.p.addScaledVector(Bo.v, dt);
      Bo.glow = 0.6 + 2.4 * k1;
      R.g.scale.setScalar(SC * (1 + 0.62 * k1));
      wing.visible = k1 > 0.02 && !Bo.w.z;
      wing.userData.k = k1;
      Bo.tf = k1;
      Bl.shake = Math.max(Bl.shake || 0, 0.5 + 0.9 * k1);
      if ((Bo.tq = (Bo.tq || 0) - dt) < 0) {
        Bo.tq = 0.34 - 0.2 * k1;
        K.wave(Bo.p, 60 + 90 * k1, 0.4, [3, 0.5, 0.35], -1.4);
        Snd.play('tear', 0.4 + 0.5 * k1, 0.5 + k1);
        Gt.burst('mail', Bo.p, V3(0, 6, 0), 20, 22, { r: 1 });
      }
      for (let i = 0; i < 5; i++) {
        a.set(rn(), rn(), rn()).normalize();
        const q = rnd(9, 40);
        Fx.emit({ p: Bo.p.clone().addScaledVector(a, q), v: a.clone().multiplyScalar(-q * 2.4), s: 0.05, type: 2, life: 0.4, a: 1.6, c: i % 2 ? [2, 0.35, 0.2] : [1.6, 1, 0.6], drag: 0, streak: 0.04 });
      }
      if (Bo.th <= 0) {
        Bo.st = 'free';
        Bo.cd = 0.5;
        Bo.card = 4.2;
        Bo.gr = 0;
        /* and the first thing he does as what he really is: his words, and the last cut */
        Bo.nx = Bo.w.z ? 'sphere' : 'world';
        Bo.ar = 1;
        if (!Bo.w.z) draw1();
        Bo.w1 = 0;
        Bo.lastW = G.t;
        Bo.cd = 1.2;
        for (const [r1, t1, c1, p1] of [[420, 1.2, [3.4, 0.7, 0.4], 2], [140, 0.4, [6, 4, 3], 2.2]]) K.wave(Bo.p, r1, t1, c1, p1);
        Gs.shock?.(Bo.p, 240);
        for (const [n1, v1, e1] of [['boom', 1.5, 0.4], ['impact', 1.3, 0.5], ['rubble', 1, 0.6]]) Snd.play(n1, v1, e1);
        Bl.shake = 2.4;
        ruin(Bo.p, 120, 8);
        if (!Bo.rp && Bo.p.distanceTo(S.pos) < 90) Hr.v.addScaledVector(a.copy(S.pos).sub(Bo.p).normalize(), 190);
      }
      return;
    }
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
        if (Hr.on && (k === 'rain' || k === 'world')) Hl.ev(k === 'rain' ? 'boss 展开领域' : 'boss 开始吟唱');
        Snd.at?.('tear', Bo.p, G.cam.position, 0.7, k === 'fall' ? 0.5 : 1.7);
      }
      return;
    }
    A.t += dt;
    /* two last things: the cut, as it was, and in turn with it the great net, for which he needs far more words */
    if (A.k === 'world' && A.net === undefined) A.net = Bo.rp ? 0 : (Bo.wn = (Bo.wn || 0) + 1) % 3 === 2 ? 1 : Bo.wn % 3 === 0 ? 2 : 0;
    const w = (A.wd = A.net === 1 ? 11 : A.net === 2 ? 8.5 : A.vs ? 0.8 : ATT[A.k].w * (Bo.ph > 1 ? 0.85 : 1));
    const done = (cd) => {
      Mv.after(Bo, A);
      Bo.a = null;
      Bo.cd = (Bo.rp ? 0.2 : 1) * cd * (Tn.on ? 1.5 : 1) * (Bo.ph === 1 ? 0.7 : Bo.ph === 2 ? 0.55 : 0.4) * (Bo.wl ? 0.75 : 1) + Math.random() * 0.35;
      for (const m of beams) m.visible = false;
    };
    if (A.s === 0) {
      /* the moment before */
      Bo.glow = Math.max(Bo.glow, A.t / w);
      const u = A.k === 'fall' ? 190 : A.k === 'rain' ? 1 : A.k === 'slam' ? 70 : -9;
      want(-f.x * 12, u > 0 ? u : f.y * -9, -f.z * 12, dt, 6);
      plow(dt, 0);
      if (A.k === 'world') (A.o = Bo.p), (A.tg = tp), (A.tv = tv), chant(A, w, dt, D);
      if (A.k === 'sun') sunrise(A, w, dt);
      if (A.k === 'dawn') {
        /* the line lies fixed for the last third of a second */
        if (A.t < w - 0.34 || !A.n) (A.n = tp.clone().addScaledVector(tv, 0.5).sub(Bo.p)).normalize();
        if ((A.h = (A.h || 0) - dt) < 0) {
          A.h = 0.05;
          tint(mesh(Bo.p.clone().addScaledVector(A.n, 300), V3().crossVectors(A.n, UP).normalize(), A.n.clone(), 300, 0.5 + 1.2 * (A.t / w) ** 3, 0.08, 0), 1);
        }
      }
      if (A.k === 'swords') {
        /* they come up behind him one after the other, like the rays of a sun */
        if (!A.w) (A.w = 1), (Bo.sub = { t: 0, z: '晨 · 万剑', e: 'DAWN: ten thousand swords', last: 0 });
        if ((A.h = (A.h || 0) - dt) < 0) {
          A.h = 0.045;
          const n = Math.floor(26 * ss(0, 0.8, A.t / w));
          for (let i = 0; i < n; i++) ray1(i, A.t), tint(mesh(b.clone(), V3().crossVectors(c1, d).normalize(), c1.clone(), 10, 2.6, 0.075, 0), 1);
          /* the day gathers behind him */
          K.lampOn(Bo.p, 260, 3 * (A.t / w), 2.3 * (A.t / w), 1.1 * (A.t / w));
          for (let i = 0; i < 4; i++) {
            const e = Math.random() * TAU,
              r = rnd(40, 70);
            a.set(-d.z * Math.cos(e), Math.sin(e), d.x * Math.cos(e)).multiplyScalar(r);
            Fx.emit({ p: Bo.p.clone().add(a), v: a.clone().multiplyScalar(-1.7), s: 0.14, type: 2, life: 0.5, a: 1.9, c: [2.8, 2.1, 0.9], drag: 0, streak: 0.06 });
          }
        }
      }
      if (A.k === 'spear') {
        /* fire gathers between his hands and is drawn out, longer and longer, into an arrow */
        if (!A.w) (A.w = 1), Bo.sub = { t: 0, z: '燃尽', e: 'Burn it all', last: 1 };
        const u = ss(0, 1, A.t / w),
          e = 1 + 9 * u;
        a.copy(tp).sub(Bo.p).normalize();
        for (let i = 0, n = dt * (60 + 160 * u); i < n; i++) {
          const s = rnd(-0.35, 1) * e;
          Fx.emit({ p: Bo.p.clone().addScaledVector(a, 1.4 + s).add(V3(rn() * 0.3, rn() * 0.3 + 0.4, rn() * 0.3)), v: a.clone().multiplyScalar(-7).add(V3(rn() * 2, rn() * 2 + 2, rn() * 2)), s: 0.25 + 0.5 * u, gs: 1.2, type: 1, life: 0.26, a: 0.95, c: [1, 0.44, 0.12], drag: 1 });
        }
        for (let i = 0; i < 3; i++) {
          c.set(rn(), rn(), rn()).multiplyScalar(9).add(Bo.p);
          Fx.emit({ p: c.clone(), v: Bo.p.clone().sub(c).multiplyScalar(3), s: 0.05, type: 2, life: 0.3, a: 1.8, c: [2.4, 1, 0.3], drag: 0, streak: 0.05 });
        }
      }
      if (A.k === 'hurl') {
        /* three pieces of the street come up and hang round him */
        if (!A.w) {
          A.w = 1;
          let i = 0;
          for (const o of lump) {
            if (o.on) continue;
            const e = (i / 3) * TAU + 0.6;
            Object.assign(o, { on: 1, by: 1, vq: 0, i, t: -(w + 0.05 + 0.3 * i), r: 3 });
            o.v.set(0, 0, 0);
            o.p.set(Bo.p.x + Math.cos(e) * 13, 0, Bo.p.z + Math.sin(e) * 13);
            o.p.y = K.gnd(o.p.x, o.p.z);
            o.m.scale.setScalar(o.r * 0.8);
            o.m.visible = true;
            Gd.crater(o.p.clone(), 5, 1.6);
            Gt.burst('stone', o.p, V3(0, 15, 0), 60, 12, { r: 3 });
            i++;
          }
          A.N = i;
          Snd.at?.('rubble', Bo.p, G.cam.position, 1.1, 0.7);
          Snd.at?.('crunch', Bo.p, G.cam.position, 1, 0.5);
        }
      }
      if (A.t < w) return;
      A.s = 1;
      A.t = 0;
      if (A.k === 'grip') {
        A.n = tp.clone().addScaledVector(tv, Math.min(0.25, D / 700)).sub(Bo.p).normalize();
        A.L = Math.min(460, D + 60);
        A.l = 0;
        K.wave(Bo.p, 34, 0.35, [2.4, 0.6, 0.5], 1.2);
        Snd.at?.('tear', Bo.p, G.cam.position, 1.1, 0.9);
        return;
      }
      if (A.k === 'whirl' || A.k === 'hurl') return void (A.h = 0);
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
      } else if (A.k === 'mesh') {
        A.N = 2 + (Bo.ph > 1);
        A.h = 0;
      } else if (A.k === 'web') {
        net();
        return done(1.3);
      } else if (A.k === 'line') {
        a.copy(tp).addScaledVector(tv, 0.25).sub(Bo.p).setY(0).normalize();
        for (const e of Bo.rp ? [-0.9, -0.3, 0.3, 0.9, 2.6, -2.6] : Bo.ph > 1 ? [-0.32, 0, 0.32] : [0]) rift(Bo.p, a.clone().applyAxisAngle(UP, e));
        Snd.at?.('boom', Bo.p, G.cam.position, 1, 0.8);
        return done(1.4);
      } else if (A.k === 'fan') {
        const N = 5 + 2 * Bo.ph;
        for (let i = 0; i < N; i++) {
          const e = (i / (N - 1) - 0.5) * 2.7;
          a.set(-f.z * Math.sin(e), 0.9 + 0.7 * Math.cos(e), f.x * Math.sin(e)).normalize();
          FA.push({ p: Bo.p.clone().addScaledVector(a, 2), v: a.clone().multiplyScalar(74), t: -i * 0.03 });
        }
        Snd.at?.('tear', Bo.p, G.cam.position, 1, 0.8);
        return done(1.5);
      } else if (A.k === 'dance' || A.k === 'rev') {
        A.N = A.k === 'rev' ? 1 : A.qk ? 4 : 2 + Bo.ph;
        A.h = 0;
      } else if (A.k === 'world') {
        a.copy(tp).addScaledVector(tv, Math.min(0.35, D / 560)).sub(Bo.p).normalize();
        const n = a.clone();
        Bo.w1 = 1;
        Bo.sub = null;
        const net2 = A.net;
        if (net2 === 2) return wheel(), done(3.4);
        if (!net2) letGo(Bo.p, n, A.roll, 0);
        /* and once more, crosswise, from where he stands then: one has to get away from both */
        if (!net2) return later(0.5, () => letGo(Bo.p, a.copy(tp).sub(Bo.p).normalize().clone(), A.roll + Math.PI / 2, 0)), done(3);
        /* three great nets, each turned against the one before: one has to find the hole in every one of them */
        cage(Bo.p.clone(), n, A.roll + 0.4, 2);
        later(0.75, () => Bo.live && !Hr.dead && cage(Bo.p.clone(), a.copy(tp).addScaledVector(tv, 0.12).sub(Bo.p).normalize().clone(), A.roll + 1.1, 2));
        later(1.5, () => Bo.live && !Hr.dead && cage(Bo.p.clone(), a.copy(tp).addScaledVector(tv, 0.12).sub(Bo.p).normalize().clone(), A.roll + 0.1, 2));
        return done(3);
      } else if (A.k === 'sun') {
        Bo.sn = 1;
        Bo.sub = null;
        const p = A.sp.clone();
        Hr.sunfall(p, a.copy(tp).sub(p).normalize().multiplyScalar(185).clone(), 86, putSun);
        /* and both blades, crosswise from one end of the sky to the other, a breath before it */
        const n = tp.clone().sub(Bo.p).normalize();
        for (const [r1, g1] of [[0.62, 1], [-0.62, 3]]) {
          const q = blade(Bo.p.clone().addScaledVector(n, 6), n.clone(), r1, 950, 520, 1);
          q.cg = 1;
          tint(q.m, g1);
          tint(q.m2, g1);
        }
        for (const [r1, t1, c1, p1] of [[160, 0.3, [9, 3, 1.4], 2.6], [520, 0.9, [6, 1.4, 0.6], 2.2], [1100, 1.8, [2.6, 0.5, 0.3], 1.5]]) K.wave(p, r1, t1, c1, p1);
        for (const [n1, v1, e1] of [['boom', 1.6, 0.32], ['tear', 1.5, 0.35], ['impact', 1.5, 0.4]]) Snd.play(n1, v1, e1);
        Bl.shake = S.shake = 2.4;
        return done(7);
      } else if (A.k === 'dusk') {
        /* three crescents: thrown wide, they come round after him */
        for (let i = 0; i < 3; i++)
          later(0.02 + i * 0.24, () => {
            if (!Bo.live || Hr.dead) return;
            const n = tp.clone().sub(Bo.p).normalize(),
              e = [-1, 1, 0][i] * 0.95;
            CR.push({ p: Bo.p.clone().addScaledVector(n, 4), v: n.applyAxisAngle(UP, e).add(V3(0, i === 2 ? 0.75 : 0.1, 0)).normalize().multiplyScalar(190), t: 0, h: 0, x: 0 });
            Snd.at?.('tear', Bo.p, G.cam.position, 1.3, 0.7 + 0.12 * i);
          });
        return done(1.6);
      } else if (A.k === 'night') {
        /* the light goes out. Out of the dark they come, from all sides; before each of them something glints */
        Bo.lastN = G.t;
        Bo.nt = G.t + 4.2;
        Bo.sub = { t: 0, z: '昏 · 夜幕', e: 'DUSK: nightfall', last: 0 };
        K.wave(Bo.p, 420, 0.9, [2.4, 0.2, 0.2], -1.8);
        for (const [n1, v1, e1] of [['boom', 1.2, 0.28], ['tear', 0.9, 0.3]]) Snd.play(n1, v1, e1);
        for (let i = 0; i < 11; i++)
          later(0.55 + i * 0.3, () => {
            if (!Bo.live || Hr.dead) return;
            const o = V3(rn(), rn() * 0.6 + 0.12, rn()).normalize().multiplyScalar(62).add(tp);
            Fx.emit({ p: o.clone(), s: 7, type: 4, life: 0.34, a: 0.8, c: [1, 0.1, 0.08], drag: 0 });
            later(0.34, () => {
              if (!Bo.live || Hr.dead) return;
              const q = blade(o.clone(), tp.clone().addScaledVector(tv, 0.16).sub(o).normalize(), rnd(-1.5, 1.5), 22, 330, 0, 1);
              q.sm = q.dr = 1;
              tint(q.m, 3);
              K.wave(o, 30, 0.3, [3.4, 0.2, 0.2], 1.6);
              Snd.at?.('tear', o, G.cam.position, 1.1, 1.2);
            });
          });
        return done(3.2);
      } else if (A.k === 'dawn') {
        const p0 = Bo.p.clone(),
          n = A.n.clone(),
          s1 = V3().crossVectors(n, UP).normalize();
        for (const [r1, t1, c1, p1] of [[70, 0.25, [8, 6, 3], 2.4], [260, 0.7, [5, 3.6, 1.6], 2]]) K.wave(p0, r1, t1, c1, p1);
        for (const [n1, v1, e1] of [['tear', 1.6, 0.6], ['boom', 1.4, 0.45], ['impact', 1.3, 0.5]]) Snd.play(n1, v1, e1);
        Bl.shake = Math.max(Bl.shake || 0, 2);
        Bl.flash = Math.max(Bl.flash || 0, 0.08);
        tint(mesh(p0.clone().addScaledVector(n, 310), UP.clone(), n.clone(), 320, 46, 0.42, 0), 1);
        tint(mesh(p0.clone().addScaledVector(n, 310), s1, n.clone(), 320, 26, 0.42, 0), 1);
        for (let i = 0; i < 13; i++)
          later(0.01 + i * 0.028, () => {
            const q = p0.clone().addScaledVector(n, 18 + i * 46),
              g = K.gnd(q.x, q.z);
            tread(q.x, q.y, q.z, 15, n.clone());
            if (q.y - g < 60) {
              const h = V3(q.x, g + 1, q.z);
              tint(mesh(h.clone().setY(g + 32), s1, UP.clone(), 36, 9, 0.4, 0), 1);
              Gt.burst('stone', h, V3(0, 34, 0), 34, 14, { r: 5 });
              if (i % 3 === 0) Gd.crater(h.clone(), 11, 3), Bl.boom(h.clone(), 18, {});
            }
          });
        /* how far is he from the line */
        a.copy(tp).sub(p0);
        const al = a.dot(n);
        if (!Bo.rp && al > 0 && al < 630 && a.addScaledVector(n, -al).length() < 11) sting(1.15, null), Hr.v.addScaledVector(n, 130);
        return done(2);
      } else if (A.k === 'swords') {
        Bo.sub = null;
        for (let i = 0; i < 26; i++) {
          ray1(i, w);
          SW.push({ p: b.clone(), u: c1.clone(), n: null, t: -0.05 - i * 0.055 });
        }
        return done(2.6);
      } else if (A.k === 'orbit') {
        for (let i = 0; i < 9; i++)
          later(0.05 + i * 0.12, () => {
            if (!Bo.live || Hr.dead) return;
            const e = (i / 9) * TAU + G.t,
              o = Bo.p.clone().add(V3(Math.cos(e) * 7, Math.sin(e) * 5, Math.sin(e) * 7));
            blade(o, a.copy(tp).addScaledVector(tv, Math.min(0.3, D / 700)).sub(o).normalize().clone(), rnd(-1.5, 1.5), 9, 250, 0, 1).sm = 1;
            Snd.at?.('tear', o, G.cam.position, 0.8, 1.9 + i * 0.05);
          });
        return done(1.7);
      } else if (A.k === 'trio') {
        /* he is in three places, and from all three the same cut comes through the middle. He himself is where the third one was */
        vanish(Bo.p);
        const e0 = Math.random() * TAU;
        for (let i = 0; i < 3; i++) {
          const e = e0 + (i / 3) * TAU,
            o = V3(tp.x + tv.x * 0.2 + Math.cos(e) * 58, tp.y + rnd(-6, 16), tp.z + tv.z * 0.2 + Math.sin(e) * 58);
          vanish(o);
          K.wave(o, 26, 0.35, [3, 0.5, 0.35], -1.4);
          later(0.42 + i * 0.13, () => {
            if (!Bo.live || Hr.dead) return;
            const n = tp.clone().addScaledVector(tv, 0.12).sub(o).normalize();
            blade(o.clone(), n, rnd(-1.2, 1.2), 24, 300, 0, 1).sm = 1;
            blade(o.clone(), n.clone(), rnd(-1.2, 1.2) + 1.5, 16, 300, 0, 1).sm = 1;
            Snd.at?.('tear', o, G.cam.position, 1.1, 1.3);
          });
          if (i === 2) Bo.p.copy(o), Bo.v.set(0, 0, 0);
        }
        return done(1.6);
      } else if (A.k === 'plunge') {
        /* the sky gets heavy over Zero: he is pressed down till he strikes the ground, or gets out of it sideways */
        Bo.lastP = G.t;
        const x = tp.x,
          z = tp.z;
        let hit = 0;
        for (let i = 0; i < 13; i++)
          later(i * 0.08, () => {
            if (!Bo.live || Hr.dead || hit || Bo.rp) return;
            const g = K.gnd(x, z);
            for (let j = 0; j < 3; j++) {
              const e = Math.random() * TAU,
                r = 24 * Math.sqrt(Math.random());
              mesh(V3(x + Math.cos(e) * r, Math.max(g + 40, S.pos.y + rnd(-20, 60)), z + Math.sin(e) * r), V3(Math.cos(e), 0, Math.sin(e)), UP.clone(), 46, 0.8, 0.14, 0);
            }
            if (Math.hypot(S.pos.x - x, S.pos.z - z) > 26) return;
            keen();
            if (Hr.inf > 0) return void ((hit = 1), Hr.touch(S.pos.clone().add(V3(0, 4, 0))));
            Hr.v.x *= 0.72;
            Hr.v.z *= 0.72;
            Hr.v.y = Math.min(Hr.v.y, -60 - i * 22);
            if (S.pos.y < g + 7 || K.solid(S.pos.x, S.pos.y - 3, S.pos.z)) {
              hit = 1;
              b.copy(S.pos).setY(S.pos.y - 1);
              Gd.crater(b.clone(), 13, 3.4);
              Gt.burst('stone', b, V3(0, 22, 0), 160, 20, { r: 5 });
              Gt.burst('chunk', b, V3(0, 18, 0), 60, 16, { r: 5 });
              Bd.blast(b.clone(), 14, 40, V3(0, -1, 0));
              Gs.shock?.(b, 110);
              for (const [n1, v1, e1] of [['boom', 1.2, 0.6], ['rubble', 0.9, 0.8]]) Snd.play(n1, v1, e1);
              Bl.shake = Math.max(Bl.shake || 0, 1.8);
              sting(0.75, null);
            }
          });
        K.wave(V3(x, tp.y + 30, z), 60, 0.5, [2.6, 0.5, 0.4], -1.6);
        for (const [n1, v1, e1] of [['boom', 1.1, 0.3], ['impact', 0.8, 0.45]]) Snd.play(n1, v1, e1);
        return done(1.8);
      } else if (A.k === 'lock') {
        /* a cross as fine as hair where he will be; half a second later it shuts. Five times, each on his heels */
        for (let i = 0; i < 5; i++)
          later(i * 0.32, () => {
            if (!Bo.live || Hr.dead) return;
            const p = tp.clone().addScaledVector(tv, 0.42),
              n = p.clone().sub(Bo.p).normalize(),
              u = V3().crossVectors(n, UP).normalize().applyAxisAngle(n, 0.78 + rn() * 0.5),
              v = V3().crossVectors(u, n);
            mesh(p, n, u, 34, 0.3, 0.46, 0);
            mesh(p, n, v, 34, 0.3, 0.46, 0);
            later(0.46, () => {
              if (!Bo.live || Hr.dead) return;
              mesh(p, n, u, 38, 4.5, 0.22, 0);
              mesh(p, n, v, 38, 4.5, 0.22, 0);
              if (K.solid(p.x, p.y, p.z)) Bd.blast(p.clone(), 12, 40, n), Bd.poke(p.clone(), n.clone().multiplyScalar(140), 280, 3.4, 1);
              Snd.at?.('tear', p, G.cam.position, 1, 1.5);
              if (p.distanceTo(tp) < 9.5 && !Bo.rp) sting(0.62, null), Hr.v.addScaledVector(n, 40);
            });
          });
        return done(2.1);
      } else if (A.k === 'crown') {
        A.N = 3;
        A.h = 0;
      } else if (A.k === 'moon') {
        RG.push({ c: tp.clone(), R: 150, h: 0 });
        K.wave(tp, 320, 0.8, [4, 0.8, 0.5], -1.8);
        Snd.play('tear', 1, 0.6);
        return done(2.2);
      } else if (A.k === 'drop') {
        for (let i = 0; i < 6 + 2 * Bo.ph; i++) later(0.17 * i, () => (Bo.live && !Hr.dead ? sky(0) : 0));
        return done(2.6);
      } else if (A.k === 'purple') {
        a.copy(tp).addScaledVector(tv, Math.min(0.5, D / 420)).sub(Bo.p).normalize();
        Hr.shoot(Bo.p.clone().addScaledVector(a, 24), a.clone().multiplyScalar(300));
        K.wave(Bo.p, 160, 0.5, [3.2, 1.3, 5], 2);
        for (const [n1, v1, e1] of [['boom', 1.3, 0.4], ['impact', 1.1, 0.6]]) Snd.play(n1, v1, e1);
        Bl.shake = Math.max(Bl.shake || 0, 1.5);
        return done(2.4);
      } else if (A.k === 'sphere') {
        Bo.w1 = 1;
        Hr.sphere(Bo.p.clone(), tp);
        return done(2);
      } else if (A.k === 'halt') {
        Hr.freeze(1.5);
        Bo.a = { k: 'dance', t: 0, s: 0, qk: 1 };
        return;
      } else if (A.k === 'slam') A.y = Bo.p.y;
      else if (A.k === 'fall') A.to = tp.clone();
      return;
    }
    if (A.k === 'whirl') {
      /* three rings of edges, each wider than the last */
      Bo.glow = 1.5;
      want(f.x * 46, f.y * 46, f.z * 46, dt, 5);
      plow(dt, 0);
      if ((A.h -= dt) <= 0) {
        if ((A.i = (A.i || 0) + 1) > 3) return done(0.9);
        A.h = 0.19;
        const r = 5 + 7 * A.i,
          tl = rnd(-0.35, 0.35);
        for (let i = 0; i < 7; i++) {
          const e = (i / 7) * TAU + A.i * 0.45,
            n = V3(Math.cos(e), Math.sin(e) * tl, Math.sin(e)).normalize(),
            u = V3(-Math.sin(e), Math.cos(e) * tl, Math.cos(e)).normalize();
          mesh(Bo.p.clone().addScaledVector(n, r), n, u, r * 0.56, 2.6 + 0.9 * A.i, 0.26, 0.3);
          b.copy(Bo.p).addScaledVector(n, r);
          if (K.solid(b.x, b.y, b.z)) part(b, n, 0.9);
        }
        K.wave(Bo.p, r * 1.7, 0.25, [3.4, 0.9, 0.6], 1.3);
        Snd.at?.('tear', Bo.p, G.cam.position, 1.2, 1.1 + 0.25 * A.i);
        Bl.shake = Math.max(Bl.shake || 0, 0.6);
        if (!A.x && D < r + 5 && Math.abs(tp.y - Bo.p.y) < 13) (A.x = 1), strike(0.62, 170);
      }
    } else if (A.k === 'hurl') {
      Bo.glow = 1.2;
      want(-f.z * 18 * Bo.side, 3, f.x * 18 * Bo.side, dt, 3);
      plow(dt, 0);
      if (A.t > 0.25 + 0.3 * (A.N || 0)) done(1.3);
    } else if (A.k === 'grip') {
      Bo.glow = 1.3;
      if (A.g) {
        /* by the throat: he looks at him, turns, and lets go of him with all his strength */
        const t = (A.q += dt);
        Bo.v.set(0, 0, 0);
        if (Hr.dead || !(Hr.gp > 0)) return done(1);
        a.copy(A.n).setY(0).normalize();
        S.pos.copy(Bo.p).addScaledVector(a, 1.15).setY(Bo.p.y + 0.28);
        Hr.v.set(0, 0, 0);
        if (t < 0.52) return;
        /* where to? If there is a wall near, through it */
        let best = 1e9;
        d.copy(A.n).setY(-0.7).normalize();
        for (let i = 0; i < 10; i++) {
          const e = (i / 10) * TAU;
          b.set(Math.cos(e), -0.16, Math.sin(e)).normalize();
          const l = K.ray(S.pos, b, 170, c) || 1e9;
          if (l > 9 && l < best) (best = l), d.copy(b);
        }
        const n = d.clone();
        Hr.gp = 0;
        strike(1, 0);
        Hr.v.copy(n).multiplyScalar(270);
        K.wave(S.pos, 90, 0.4, [3, 0.9, 0.6], 1.7);
        K.boomS(1.2, 0.6);
        return done(1.5);
      }
      const V = 330 + 20 * Bo.ph;
      /* he corrects his way a little */
      A.n.lerp(f, Math.min(1, dt * 1.6)).normalize();
      Bo.v.copy(A.n).multiplyScalar(V);
      a.copy(tp).sub(Bo.p);
      const t = clamp(a.dot(A.n), 0, V * dt),
        near = a.addScaledVector(A.n, -t).length();
      A.l += V * dt;
      if (near < (Hr.act?.k === 'dash' ? 2.6 : 4.4) && !Hr.dead && !(Hr.inv > 0) && !(Hr.act?.k === 'seize' && Hr.act.st)) {
        Bo.p.copy(tp).addScaledVector(A.n, -1.2);
        keen();
        if (Hr.inf > 0) return Hr.touch(Bo.p), (Bo.v.copy(A.n).multiplyScalar(-60)), done(1.4);
        A.g = 1;
        A.q = 0;
        Hr.act = null;
        Hr.gp = 0.7;
        Bo.v.set(0, 0, 0);
        Snd.play('impact', 1, 1.2);
        Snd.play('crunch', 0.6, 1.4);
        Bl.shake = Math.max(Bl.shake || 0, 1);
        return;
      }
      plow(dt, 0);
      if (A.l > A.L) Bo.v.multiplyScalar(0.2), done(1.2);
    } else if (A.k === 'rush') {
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
        strike(Bo.fin ? 0.7 : 0.95, 120);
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
          if (w2 && Math.random() < 0.3) Fw.wound(w2.B, c, 4, 0.6);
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
    } else if (A.k === 'crown') {
      /* a wheel of blades, thrown out to all sides, three times, each turned a little against the last */
      Bo.glow = 1.3;
      want(0, 3, 0, dt, 5);
      plow(dt, 0);
      if ((A.h -= dt) <= 0) {
        if (A.N-- <= 0) return done(1.4);
        A.h = 0.5;
        A.i = (A.i || 0) + 1;
        const m = 10,
          pt = Math.atan2(tp.y - Bo.p.y, Math.hypot(tp.x - Bo.p.x, tp.z - Bo.p.z));
        for (let i = 0; i < m; i++) {
          const e = ((i + (A.i % 2) * 0.5) / m) * TAU + Math.atan2(tp.z - Bo.p.z, tp.x - Bo.p.x);
          a.set(Math.cos(e) * Math.cos(pt), Math.sin(pt) * Math.cos(e - Math.atan2(tp.z - Bo.p.z, tp.x - Bo.p.x)), Math.sin(e) * Math.cos(pt)).normalize();
          blade(Bo.p.clone().addScaledVector(a, 4), a.clone(), A.i % 2 ? 1.2 : 0.2, 11, 150, 0, 1);
        }
        K.wave(Bo.p, 120, 0.4, [4, 0.8, 0.6], 1.5);
        Snd.at?.('tear', Bo.p, G.cam.position, 1.2, 1.2);
        Snd.at?.('impact', Bo.p, G.cam.position, 1, 0.9);
      }
    } else if (A.k === 'dance' || A.k === 'rev') {
      /* he is gone; a line of light, and he comes from another side */
      A.h -= dt;
      if (A.m) {
        /* the blow itself */
        Bo.glow = 1.4;
        Bo.v.copy(A.n).multiplyScalar(A.V);
        Bo.p.addScaledVector(Bo.v, dt);
        A.l += A.V * dt;
        if (!A.x && Bo.p.distanceTo(tp) < 5 + A.V * dt * 0.6) {
          A.x = 1;
          /* he has the black flash as well */
          const dk = Bo.dk1 || Math.random() < 0.13 + 0.04 * Bo.ph ? 1 : 0;
          Bo.dk1 = 0;
          keen();
          if (dk && !(Hr.inf > 0)) Hr.dark(tp.clone(), A.n.clone(), 46, 1);
          strike((A.k === 'rev' ? 0.7 : 0.42) * (dk ? 2 : 1), dk ? 210 : A.k === 'rev' ? 150 : 55);
          slash(tp.clone(), 7);
          Hr.inv = Math.min(Hr.inv || 0, A.k === 'rev' ? 0.6 : 0.26);
        }
        if (A.l > A.L) {
          A.m = 0;
          A.h = 0.1;
          Bo.v.multiplyScalar(0.1);
          if (A.N <= 0) return done(1.5);
        }
        return;
      }
      if (A.h <= 0 && A.N > 0) {
        A.N--;
        vanish(Bo.p);
        const e = rnd(0, TAU),
          R0 = A.k === 'rev' ? 8 : 15;
        if (A.k === 'rev') a.copy(S.F).setY(0.25).normalize().multiplyScalar(-R0);
        else a.set(Math.cos(e), rnd(-0.1, 0.55), Math.sin(e)).normalize().multiplyScalar(R0);
        Bo.p.copy(tp).addScaledVector(tv, 0.12).add(a);
        Bo.p.y = Math.max(Bo.p.y, K.gnd(Bo.p.x, Bo.p.z) + 1.6);
        vanish(Bo.p);
        Bo.v.set(0, 0, 0);
        A.w1 = A.k === 'rev' ? 0.24 : 0.3 - 0.03 * Bo.ph;
        A.h = 9;
        A.i = (A.i || 0) + 1;
        Snd.at?.('tear', Bo.p, G.cam.position, 0.9, 2.3);
        if (tr) (tr.live = 0), (tr = null);
        return;
      }
      if (A.w1 > 0 && (A.w1 -= dt) <= 0) {
        A.n = tp.clone().addScaledVector(tv, 0.05).sub(Bo.p).normalize();
        A.V = 230;
        A.l = A.x = 0;
        A.L = Bo.p.distanceTo(tp) + 16;
        A.m = 1;
        mesh(Bo.p.clone().addScaledVector(A.n, A.L * 0.5), V3().crossVectors(A.n, UP).normalize(), A.n.clone(), A.L * 0.62, 0.5, 0.22, 0);
      }
    } else if (A.k === 'rain') {
      /* a hundred metres round him every wall and every street is cut, again and again. Out of it, or into him */
      Bo.glow = 1.5;
      want(0, 0, 0, dt, 5);
      plow(dt, 0);
      if (!A.T) {
        A.T = Bo.rp ? 5 : 9;
        for (const c1 of dome.userData.u.uCr.value) c1.w = 0;
        /* it closes round both of them. Out again only through the wall */
        Bo.dm = K.wallOf({ p: Bo.p.clone(), R: 0, Rf: RAIN * 1.08 }, dome, () => {
          Bo.dm = null;
          if (Bo.a?.k === 'rain') Bo.a = null;
          Bo.dzn = 1;
          Bo.dzt = G.t;
        });
        if (A.vs && Hr.dom) Hr.dom.vs = 1.3;
        K.wave(Bo.p, RAIN * 1.6, 0.9, [3.4, 0.5, 0.4], 1.8);
        for (const [n1, v1, e1] of [['impact', 1.2, 0.45], ['tear', 0.9, 0.4], ['boom', 1.1, 0.45]]) Snd.play(n1, v1, e1);
        Bl.shake = Math.max(Bl.shake || 0, 1.4);
      }
      if (!Bo.rp && (A.cc = (A.cc ?? 1.4) - dt) < 0) {
        A.cc = 1.15;
        a.copy(tp).sub(Bo.p).normalize();
        blade(Bo.p.clone().addScaledVector(a, 3), a.clone(), rnd(-1.2, 1.2), 16, 170);
      }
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
          if (w3 && Math.random() < 0.2) Fw.wound(w3.B, b, 7, 0.6);
        } else slash(b.set(x, y, z), rnd(9, 26));
        if (Math.random() < 0.4) Snd.at?.('tear', b, G.cam.position, 0.5, 1.7 + Math.random() * 0.8);
      }
      if (A.g <= 0) {
        A.g = 0.26;
        Bl.shake = Math.max(Bl.shake || 0, 0.5 * ss(300, 60, D));
        if (D < RAIN && !Hr.dead) {
          slash(b.copy(tp).add(V3(rn() * 3, rn() * 3, rn() * 3)), 6);
          sting(0.05 * Bo.w.k, null, 1);
        }
      }
      /* what his blades have ground to dust he sets on fire */
      if (A.t > A.T) (Bo.dm = null), done(2.4), Bo.ph > 1 && !Bo.rp && ((Bo.nx = 'spear'), (Bo.cd = 0.35));
    } else if (A.k === 'mesh') {
      /* his ordinary blow: hardly a word, and nets fly, one after the other, each turned a little */
      want(-f.z * 26 * Bo.side, 0, f.x * 26 * Bo.side, dt, 4);
      plow(dt, 0);
      if ((A.h -= dt) <= 0) {
        if (A.N <= 0) return done(0.9);
        A.N--;
        A.h = A.N ? 0.42 : 0.35;
        A.e = (A.e ?? rnd(-0.4, 0.4)) + 0.52;
        if (Bo.ph > 1 && !A.N && Math.random() < 0.6) {
          /* to end with, one long cut */
          a.copy(tp).addScaledVector(tv, Math.min(0.4, D / 380)).sub(Bo.p).normalize();
          blade(Bo.p.clone().addScaledVector(a, 4), a.clone(), A.e, 120, 380).one = 1;
          Snd.at?.('tear', Bo.p, G.cam.position, 1.3, 0.8);
          Snd.at?.('boom', Bo.p, G.cam.position, 0.9, 0.9);
        } else net(2, 8.5, 200 + 25 * Bo.ph, A.e);
        Bo.glow = 1.4;
      }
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
        const r = big ? (Bo.rp ? 240 : 190) : 95;
        b.copy(Bo.p).setY(g - 1.4);
        Gd.crater(b, big ? 20 : 11, big ? 5 : 2.8);
        Bl.boom(b.clone(), big ? 34 : 20, {});
        K.wave(b, r * 1.6, big ? 1 : 0.6, [2.2, 0.9, 1.9], 1.5);
        Gs.shock?.(b, r);
        Gt.burst('chunk', b, V3(0, 18, 0), big ? 260 : 130, 28, { r: 7, s: 1.3 });
        Snd.play('boom', 1.2, big ? 0.5 : 0.65);
        Snd.play('rubble', 0.8, 0.8);
        Bl.shake = Math.max(Bl.shake || 0, big ? 2.2 : 1.4);
        ruin(b, r * 0.7, (big ? 9 : 4) * (Bo.rp ? 2 : 1));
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
    BL = [],
    /* arrows of fire, and the cracks that run along the ground */
    FA = [],
    RF = [];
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
        uniforms: { uL: { value: 1 }, uB: { value: 0 }, uG: { value: 0 } },
        vertexShader: 'uniform float uB;varying vec2 vP;void main(){vP=vec2(position.x,position.y*2.);vec3 p=position;p.y-=uB*p.x*p.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform float uL,uG;varying vec2 vP;void main(){float x=abs(vP.x),w=pow(max(1.-x*x,0.),.8);float y=vP.y;float e=smoothstep(w*.34+.02,0.,abs(y-.25*w)),k=smoothstep(w*.95,0.,abs(y))*.5;vec3 c=mix(vec3(9.,7.6,8.4)*e+vec3(2.6,.25,.6)*k,vec3(5.,4.5,3.7)*e+vec3(.95,.6,.24)*k,min(uG,1.));if(uG>1.5)c=vec3(9.5,4.4,1.)*e+vec3(3.4,.8,.08)*k;if(uG>2.5)c=vec3(8.,.5,.28)*e+vec3(1.9,.03,.06)*k;gl_FragColor=vec4(c*uL*w,clamp(k*.75*uL,0.,1.)*w);}',
      });
    SL = Array.from({ length: 120 }, () => {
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
    o.material.uniforms.uG.value = 0;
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
  const blade = (p, n, roll, L, v, kill = 0, lite = 0, T = 0) => {
    const u = V3().crossVectors(n, UP).normalize();
    if (u.lengthSq() < 0.1) u.set(1, 0, 0);
    u.applyAxisAngle(n, roll);
    const q = { p, n, u, L, v, kill, lite, T, t: 0, l: 9, seen: new Set(), m: mesh(p, n, u, L * 0.5, 5, 99, kill ? 0.25 : 0.55) };
    /* seen from the front an edge is a hair: the last cut also has a face, a sheet of light across its way */
    if (kill) q.m2 = mesh(p, V3().crossVectors(u, n).normalize(), u, L * 0.5, 9, 99, 0);
    BL.push(q);
    return q;
  };
  /* a net of them: he has to go through one of its holes. n edges each way, gap metres apart, V how fast */
  const net = (n0 = 2, gap = 9.5, V = 150, e = rnd(-0.5, 0.5), lead = 0.5) => {
    a.copy(tp).addScaledVector(tv, Math.min(lead, Bo.p.distanceTo(tp) / V) * 0.85).sub(Bo.p).normalize();
    const n = a.clone(),
      u = V3().crossVectors(n, UP).normalize(),
      v = V3().crossVectors(u, n),
      L = (n0 + 0.4) * gap;
    u.applyAxisAngle(n, e);
    v.applyAxisAngle(n, e);
    const o = Bo.p.clone().addScaledVector(n, 5);
    for (let i = -n0; i <= n0; i++) {
      for (const s of [0, 1]) blade(o.clone().addScaledVector(s ? u : v, i * gap), n.clone(), e + (s * Math.PI) / 2, L, V, 0, 1).nt = 1;
    }
    Snd.at?.('tear', Bo.p, G.cam.position, 1.2, 1.5);
    Snd.at?.('impact', Bo.p, G.cam.position, 0.8, 1.6);
  };
  const vanish = (p) => {
    for (let i = 0; i < 24; i++) Fx.emit({ p: p.clone().add(V3(rn() * 1.4, rn() * 2.4, rn() * 1.4)), v: V3(rn() * 40, rn() * 40, rn() * 40), s: 0.05, type: 2, life: 0.28, a: 1.7, c: i % 3 ? [2, 0.4, 0.5] : [2, 1.7, 1.6], drag: 3, streak: 0.05 });
    Fx.emit({ p: p.clone(), s: 9, type: 4, life: 0.1, a: 1, c: [1, 0.3, 0.35], drag: 0 });
  };
  /* arrows: up like a peacock's tail, a moment's rest, then down on him */
  const arrows = (dt) => {
    for (let i = FA.length - 1; i >= 0; i--) {
      const o = FA[i];
      o.t += dt;
      if (o.t < 0) continue;
      if (o.t < 0.75) o.v.multiplyScalar(Math.exp(-dt * 2.6));
      else {
        b.copy(tp).addScaledVector(tv, 0.12).sub(o.p).normalize();
        if (o.t < 2) o.v.lerp(b.multiplyScalar(210), Math.min(1, dt * (o.t < 0.95 ? 9 : 2.4)));
      }
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if (o.p.distanceToSquared(tp) < 9) hit = 2;
        else if (o.t > 0.8 && (K.solid(o.p.x, o.p.y, o.p.z) || o.p.y < K.gnd(o.p.x, o.p.z))) hit = 1;
      }
      a.copy(o.v).normalize();
      Fx.emit({ p: o.p.clone(), v: a.clone().multiplyScalar(4), s: 0.34, type: 2, life: 0.06, a: 2.2, c: [2.2, 1, 0.35], drag: 0, streak: 0.14 });
      Fx.emit({ p: o.p.clone().addScaledVector(a, -1.4), v: V3(rn() * 4, rn() * 4 + 1, rn() * 4), s: 0.8, gs: 1.6, type: 1, life: 0.3, a: 0.8, c: [1, 0.46, 0.14], drag: 1 });
      if (!hit && o.t < 4) continue;
      FA.splice(i, 1);
      if (!hit) continue;
      Rx.blast(o.p, V3(), 7);
      Bd.blast(o.p, 11, 32, a.clone());
      const w = Bd.where(o.p.x + a.x * 2, o.p.y, o.p.z + a.z * 2);
      if (w) Fw.wound(w.B, o.p, 7, 0.6);
      const l = o.p.distanceTo(tp);
      if (l < 9) sting((hit === 2 ? 0.4 : 0.25 * ss(9, 2, l)) * Bo.w.k, o.p);
    }
  };
  /* the ground splits towards him, blades of light stand up out of the crack */
  const rift = (p, n, me = 0) => RF.push({ x: p.x, z: p.z, n, l: 6, h: 0, L: me ? 330 : 230, me });
  /* a ring of edges that closes round one place from all sides. Over it or under it, or through it with a dash */
  const RG = [];
  const moons = (dt) => {
    for (let i = RG.length - 1; i >= 0; i--) {
      const o = RG[i];
      o.R -= (74 + 40 * ss(150, 30, o.R)) * dt;
      if ((o.h -= dt) < 0) {
        o.h = 0.045;
        const n = 18;
        for (let j = 0; j < n; j++) {
          const e = ((j + 0.5) / n) * TAU + o.R * 0.02;
          a.set(Math.cos(e), 0, Math.sin(e));
          mesh(b.copy(o.c).addScaledVector(a, o.R).clone(), a.clone().negate(), V3(-a.z, 0, a.x), (o.R * Math.PI) / n + 1.5, 2.4, 0.09, 0.3);
        }
        for (let j = 0; j < 3; j++) {
          const e = Math.random() * TAU;
          b.set(o.c.x + Math.cos(e) * o.R, o.c.y + rn() * 6, o.c.z + Math.sin(e) * o.R);
          if (K.solid(b.x, b.y, b.z)) part(b, V3(-Math.cos(e), 0, -Math.sin(e)), 1), Math.random() < 0.3 && slash(b.clone(), 9);
        }
        Fx.emit({ p: o.c.clone(), s: 9, type: 4, life: 0.06, a: 0.5, c: [1, 0.25, 0.2], drag: 0 });
      }
      const l = Math.hypot(tp.x - o.c.x, tp.z - o.c.z);
      if (!o.hit && Math.abs(l - o.R) < 5 && Math.abs(tp.y - o.c.y) < 8) (o.hit = 1), strike(0.7, 60), slash(tp.clone(), 8);
      if (o.R > 5) continue;
      RG.splice(i, 1);
      K.wave(o.c, 150, 0.5, [5, 1.4, 0.8], 2);
      Rx.blast(o.c.clone(), V3(0, 4, 0), 12);
      Snd.at?.('boom', o.c, G.cam.position, 1.3, 0.5);
      if (tp.distanceTo(o.c) < 26) strike(0.5, 120);
    }
  };
  /* a cut that comes down out of the sky where he will be: first a hair of light, then it */
  const sky = (me) => {
    const T = me ? Bo.p : tp,
      p = V3(T.x + (me ? 0 : tv.x * 0.6) + rn() * 9, T.y, T.z + (me ? 0 : tv.z * 0.6) + rn() * 9),
      e = rn() * 3;
    mesh(p.clone(), V3(1, 0, 0).applyAxisAngle(UP, e), UP.clone(), 260, 0.4, 0.42, 0);
    later(0.42, () => {
      const q = blade(p.clone().setY(p.y + 90), V3(0.02, -1, 0.02).normalize(), e, 26, 460);
      q.me = me;
      q.v0 = 1;
      Snd.at?.('tear', p, G.cam.position, 1, 1.5);
      Snd.at?.('impact', p, G.cam.position, 0.9, 0.8);
      Bl.shake = Math.max(Bl.shake || 0, 0.7);
    });
  };
  const rifts = (dt) => {
    for (let i = RF.length - 1; i >= 0; i--) {
      const o = RF[i];
      if (!o) break;
      if ((o.h -= dt) > 0) continue;
      o.h = 0.042;
      o.l += 10;
      const x = o.x + o.n.x * o.l + rn() * 3,
        z = o.z + o.n.z * o.l + rn() * 3,
        g = K.gnd(x, z);
      b.set(x, g + 11, z);
      mesh(b.clone(), V3(1, 0, 0).applyAxisAngle(UP, rnd(0, 3)), V3(rn() * 0.35, 1, rn() * 0.35).normalize(), rnd(12, 20), 2.6, 0.36, 0.05);
      b.y = g + 1;
      Gt.burst('stone', b, V3(o.n.x * 6, 22, o.n.z * 6), 34, 12, { r: 3 });
      Gt.burst('chunk', b, V3(0, 18, 0), 10, 10, { r: 2 });
      if (i % 2 === 0 || Math.random() < 0.5) Bl.mark(b.clone().setY(g), 3.4);
      Fx.emit({ p: b.clone(), s: 10, type: 4, life: 0.12, a: 0.9, c: [1, 0.4, 0.4], drag: 0 });
      Str.strike(b, 6, 1);
      Cars.blast?.(b, 7, 24);
      const w = Bd.where(x, g + 6, z) || (K.solid(x, g + 6, z) && (Bd.blast(b.clone().setY(g + 6), 8, 26, UP), Bd.where(x, g + 6, z)));
      if (w) Fw.wound(w.B, V3(x, g + 6, z), 6, 0.6);
      if (Math.random() < 0.4) Snd.at?.('crunch', b, G.cam.position, 0.8, 0.9);
      if (o.me) {
        if (!o.hit && Bo.live && Math.hypot(Bo.p.x - x, Bo.p.z - z) < 11 && Bo.p.y - g < 60) (o.hit = 1), Bo.hit(26, o.n.clone().setY(0.8).normalize(), 150);
      } else if (!o.hit && Math.hypot(tp.x - x, tp.z - z) < 8 && tp.y - g < 34) (o.hit = 1), strike(0.55, 70), Hr.v.setY(70);
      if (o.l > o.L) RF.splice(i, 1);
    }
  };
  /* his words. One sees and hears them; there is time to get out of the plane that is drawn in the air at the end */
  const WORD = [
    ['天不留痕', 'No trace in the sky'],
    ['地不留影', 'No shadow on the ground'],
    ['星月皆可斩', 'Moon and stars can be cut'],
    ['万物同一线', 'All things along one line'],
    ['断', 'PART'],
  ];
  const WORD2 = [
    ['天为经，地为纬', 'Sky the warp, earth the weft'],
    ['千丝万缕，尽入我手', 'Every thread runs through my hand'],
    ['飞鸟不出，流光不过', 'No bird gets out, no light gets through'],
    ['四方已合，无处可逃', 'All sides are closed, there is no way out'],
    ['天罗地网', 'THE NET OF HEAVEN'],
  ];
  const WORD3 = [
    ['千刃成轮', 'A thousand blades make a wheel'],
    ['天地在其中转', 'Heaven and earth turn inside it'],
    ['进者断，退者断', 'Step in: cut. Step back: cut'],
    ['轮心只有你', 'And at its hub there is only you'],
    ['万刃轮', 'THE WHEEL OF BLADES'],
  ];
  /* a black sun stands up behind him: a wheel of blades turns round it, and with the last word it is cut in two */
  const WQ = [];
  let sun = null,
    sunT = -9;
  const sunMake = () => {
    sun = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
        uniforms: { uT: G.u.uT, uK: { value: 0 }, uP: { value: 1 }, uR: { value: 60 }, uA: { value: 0 } },
        vertexShader: 'varying vec2 vP;uniform float uR;void main(){vP=position.xy*4.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=vP*uR;gl_Position=projectionMatrix*p;}',
        /* uK how far his words are, uA the slant of the cut */
        fragmentShader: `uniform float uT,uK,uP,uA;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.3+7.)*.14+n(p*9.1+2.)*.06;}
/* m blades in a wheel: long thin wedges, all leaning one way */
float wheel(float an,float r,float m,float r0,float r1,float lean){float u=clamp((r-r0)/(r1-r0),0.,1.),x=(an+lean*u)/6.2831853*m,f=abs(fract(x)-.5),w=.34*(1.-u)*smoothstep(0.,.08,u);return smoothstep(w+.03,w,f)*step(r0,r)*step(r,r1);}
void main(){float cs=cos(uA),sn=sin(uA);vec2 q=vec2(cs*vP.x+sn*vP.y,-sn*vP.x+cs*vP.y);/* the two halves slip along the cut */float sl=smoothstep(.9,1.,uK);q.x+=sign(q.y)*sl*.34;float gap=sl*.1;float dy=abs(q.y);vec2 p=vec2(q.x,sign(q.y)*max(dy-gap,0.));
 float r=length(p),an=atan(p.y,p.x);if(length(vP)>3.98)discard;float in1=smoothstep(0.,.16,uK),in2=smoothstep(.2,.36,uK),in3=smoothstep(.4,.56,uK),in4=smoothstep(.6,.76,uK);
 float ed=1.+.035*(fb(vec2(an*5.,uT*.5))-.5)*2.;float disc=smoothstep(ed+.012,ed-.012,r)*in1;vec3 c=vec3(0.);float al=disc;
 /* its burning edge and the fire that is torn off it */
 float fl=fb(vec2(an*3.+uT*.2,r*2.2-uT*1.1))*.6+fb(vec2(an*11.-uT*.3,r*4.-uT*2.4))*.4;c+=vec3(8.,1.7,.6)*exp(-pow((r-ed)*26.,2.))*in1+vec3(5.,.5,.16)*pow(smoothstep(.34,.85,fl),1.6)*exp(-max(r-ed,0.)*(2.6-1.3*uK))*step(ed,r)*in1;
 c+=vec3(.95,.05,.03)*exp(-max(r-ed,0.)*1.5)*step(ed,r)*(.3+.5*uK);
 /* faint threads inside: it is not empty */
 c+=vec3(1.5,.08,.05)*smoothstep(.05,.0,abs(fb(p*2.6+uT*.12)-.5))*.35*disc;
 float w1=wheel(an+uT*.35,r,24.,1.16,1.72,.5)*in2,w2=wheel(-an+uT*.22,r,40.,1.86,2.32,.42)*in3,w3=wheel(an+uT*.12,r,16.,2.42,3.5,.3)*in4;float W=max(max(w1,w2),w3);
 float e1=wheel(an+uT*.35,r,24.,1.13,1.78,.5)*in2,e2=wheel(-an+uT*.22,r,40.,1.83,2.37,.42)*in3,e3=wheel(an+uT*.12,r,16.,2.38,3.58,.3)*in4;
 /* black steel with a glowing edge */
 c=mix(c,vec3(.02,.004,.004),W*.92);al=max(al,W*.92);c+=vec3(6.,.8,.35)*max(max(e1*(1.-w1)*.5,e2*(1.-w2)*.4),e3*(1.-w3)*.35);
 c+=vec3(4.6,.7,.35)*(exp(-pow((r-1.79)*60.,2.))*in3+exp(-pow((r-2.36)*70.,2.))*in4*.7);
 /* the cut */
 c+=(vec3(14.,9.,8.)*exp(-pow((dy-gap*.5)/(.006+.035*sl),2.))+vec3(6.,.8,.4)*exp(-dy*(16.-9.*sl)))*sl*smoothstep(4.,1.2,abs(q.x));c+=vec3(9.,6.,5.)*exp(-dy*190.)*smoothstep(.8,.92,uK)*(1.-sl)*smoothstep(4.,.0,abs(q.x));
 float o=smoothstep(3.95,2.9,length(vP));gl_FragColor=vec4(c*uP*o,clamp(al*min(uP,1.)*o,0.,1.));}`,
      }),
    );
    sun.frustumCulled = sun.visible = false;
    sun.userData.fz = 1;
    sun.renderOrder = 5;
    G.scene.add(sun);
  };
  const halo = (k, roll, o = Bo.p, up = 26, out = 90) => {
    const u = sun.material.uniforms;
    sunT = G.t;
    sun.visible = true;
    a.copy(o).sub(G.cam.position).normalize();
    sun.position.copy(o).addScaledVector(a, out);
    sun.position.y += up;
    u.uK.value = k;
    u.uA.value = roll;
    u.uR.value = mix(26, 62, ss(0, 0.5, k));
    u.uP.value = 1 / Math.max(0.35, G.expo ** 0.5);
  };
  /* the wheel: twelve great blades stand up in a ring round Zero, turn, and close on him all at once. Three times, each ring tilted another way, the last one with its blades crossed: one gets out between two of them while they are still far apart.
     It takes very much, but like the net it does not kill (only the cut does) */
  const wheel = () => {
    const E0 = [V3(rn() * 0.5, 1, rn() * 0.5).normalize(), null, null];
    for (let r = 0; r < 3; r++)
      later(0.02 + r * 1.15, () => {
        if (!Bo.live || Hr.dead) return;
        /* the axle: first upright, then lying, then slanting */
        const ax = r === 0 ? E0[0] : r === 1 ? V3(rn(), 0.15, rn()).normalize() : V3(rn(), 0.8 + 0.4 * Math.random(), rn()).normalize(),
          x = V3().crossVectors(Math.abs(ax.y) > 0.9 ? V3(1, 0, 0) : UP, ax).normalize(),
          y = V3().crossVectors(ax, x),
          o = tp.clone().addScaledVector(tv, 0.3),
          R0 = 210;
        for (let i = 0; i < 12; i++) {
          const t = (i / 12) * TAU,
            d0 = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)),
            u = ax.clone().applyAxisAngle(d0, r < 2 ? 0 : i % 2 ? 0.6 : -0.6),
            n = d0.clone().negate(),
            q = blade(o.clone().addScaledVector(d0, R0), n, 0, 150, 430, 1);
          q.u.copy(u);
          q.cg = 1;
          /* it stands and turns before it comes */
          q.w8 = 0.85;
          q.ax = ax;
          q.o = o;
          for (const m of [q.m, q.m2]) if (m) {
              const e = m === q.m ? n : V3().crossVectors(u, n).normalize();
              m.quaternion.setFromRotationMatrix(m4.makeBasis(u, e, V3().crossVectors(u, e)));
            }
        }
        K.wave(o, R0 * 1.3, 0.8, [4, 0.8, 0.5], -1.8);
        for (const [n1, v1, e1] of [['tear', 1.3, 0.5 + 0.12 * r], ['impact', 1, 0.6]]) Snd.play(n1, v1, e1);
        later(0.85, () => {
          for (const [n1, v1, e1] of [['tear', 1.5, 0.8], ['boom', 1.2, 0.6]]) Snd.play(n1, v1, e1);
          Bl.shake = S.shake = 1.6;
        });
        later(1.28, () => {
          K.wave(o, 260, 0.6, [6, 3, 2.4], 2);
          Fx.emit({ p: o.clone(), s: 60, type: 4, life: 0.16, a: 1, c: [1.6, 0.7, 0.6], drag: 0 });
          for (let i = 0; i < 90; i++) Fx.emit({ p: o.clone(), v: V3(rn(), rn(), rn()).normalize().multiplyScalar(rnd(60, 260)), s: 0.12, type: 2, life: rnd(0.3, 0.9), a: 2, c: [2.2, 1.4, 1.2], drag: 1.2 });
          Gs.shock?.(o, 160);
          Bl.shake = 2;
        });
      });
  };
  /* what is to happen a moment later */
  const MQ = [],
    later = (t, f) => MQ.unshift({ t, f });
  const wake = (dt) => {
    /* it goes out when he is done, or when he has been stopped */
    if (sun?.visible && G.t > sunT + 0.02) {
      const q = 1 - (G.t - sunT) / 0.9;
      sun.material.uniforms.uK.value = Math.min(1, sun.material.uniforms.uK.value + dt);
      sun.material.uniforms.uP.value = Math.max(0, q) / Math.max(0.35, G.expo ** 0.5);
      if (q <= 0) sun.visible = false;
    }
    /* whoever falls to a blow in one of these three lists empties them all (hide): then there is nothing left to go through */
    for (let i = MQ.length - 1; i >= 0 && i < MQ.length; i--) if ((MQ[i].t -= dt) <= 0) MQ.splice(i, 1)[0].f();
    for (let i = WQ.length - 1; i >= 0; i--) {
      const o = WQ[i];
      if ((o.t -= dt) > 0) continue;
      WQ.splice(i, 1);
      Rx.blast(o.p.clone(), V3(0, 6, 0), 13);
      Gs.shock?.(o.p, 90);
      Bd.blast(o.p.clone().setY(o.p.y + 10), 20, 40, o.n);
      Gt.burst('chunk', o.p, V3(o.n.x * 20, 40, o.n.z * 20), 90, 26, { r: 9, s: 1.2 });
      Gt.burst('stone', o.p, V3(o.n.x * 20, 34, o.n.z * 20), 180, 30, { r: 9 });
      Snd.at?.('boom', o.p, G.cam.position, 1.3, 0.4);
      Bl.shake = Math.max(Bl.shake || 0, 1.5 * ss(900, 80, o.p.distanceTo(G.cam.position)));
    }
  };
  Bo.calm = () => {
    WQ.length = MQ.length = RG.length = RF.length = 0;
    Bo.sq = null;
    Hr.wd = null;
    if (sun) sun.visible = false;
  };
  const chant = (A, w, dt, D) => {
    A.roll ??= (Math.random() < 0.5 ? 1 : -1) * rnd(0.12, 1.25);
    const k = A.t / w,
      i = Math.min(4, Math.floor(k * 5));
    if (A.i !== i) {
      A.i = i;
      const wo = [WORD, WORD2, WORD3][A.net || 0];
      Bo.sub = { t: 0, z: wo[i][0], e: wo[i][1], last: i === 4 };
      if (!i && !A.me) Bo.cz = 0;
      /* with every line the sky is cut from one end to the other, and houses round about simply come apart */
      for (let j = 0; j < 2 + i; j++) {
        const an = Math.random() * TAU,
          q = V3(A.o.x + Math.cos(an) * rnd(200, 700), 260 + Math.random() * 420, A.o.z + Math.sin(an) * rnd(200, 700)),
          e = Math.random() * TAU,
          u = V3(Math.cos(e), rn() * 0.5, Math.sin(e)).normalize();
        mesh(q, V3().crossVectors(u, UP).normalize().addScaledVector(UP, rn()).normalize(), u, 1500, 5 + i, 0.5 + 0.12 * i, 0);
      }
      for (let j = 0, m = 0; j < 40 && m < 3 + i; j++) {
        const an = Math.random() * TAU,
          r = rnd(40, 260),
          x = A.o.x + Math.cos(an) * r,
          z = A.o.z + Math.sin(an) * r,
          h = City.top(x, z) - K.gnd(x, z);
        if (h < 12) continue;
        m++;
        const q = V3(x, K.gnd(x, z) + h * rnd(0.35, 0.8), z);
        slash(q, 46);
        const w = Bd.where(q.x, q.y, q.z);
        if (w) Fw.wound(w.B, q, 11, 0.8);
      }
      K.boomS(0.9 + 0.12 * i, 0.32 + 0.04 * i);
      Snd.play('impact', 0.8 + 0.15 * i, 0.5 + 0.12 * i);
      Snd.play('tear', 0.5, 0.35 + 0.15 * i);
      K.wave(A.o, 90 + 50 * i, 0.7, [3.2, 0.7, 0.5], -1.3);
    }
    if (!A.me) Bo.glow = 1 + 1.6 * k;
    Bl.shake = Math.max(Bl.shake || 0, 0.25 + 0.7 * k * k);
    halo(k, A.roll, A.o, A.me ? 74 : 26, A.me ? 170 : 90);
    /* what lies on the streets rises, burning */
    if (k < 0.93)
      for (let j = 0; j < 4; j++) {
        const an = Math.random() * TAU,
          r = rnd(20, 240),
          x = A.o.x + Math.cos(an) * r,
          z = A.o.z + Math.sin(an) * r;
        Fx.emit({ p: V3(x, K.gnd(x, z) + 1, z), v: V3(rn() * 8, 26 + 60 * k + Math.random() * 30, rn() * 8), s: 0.16, type: 2, life: 1.2, a: 1.7, c: j % 3 ? [2.4, 0.35, 0.16] : [2.4, 1.3, 0.7], drag: 0.2, streak: 0.05 });
      }
    if ((A.dp = (A.dp || 0) - dt) < 0 && k < 0.93) {
      A.dp = mix(1, 0.24, k);
      Snd.play('boom', 0.55 + 0.6 * k, 0.24 + 0.1 * k);
      Du.push(V3(A.o.x, K.gnd(A.o.x, A.o.z) + 8, A.o.z), 130, 10 + 12 * k, 0.4);
    }
    /* and then, just before, nothing at all */
    if (k > 0.93) return;
    /* rings of edges turn round him, closer and faster */
    if ((A.h = (A.h || 0) - dt) < 0) {
      A.h = 0.075;
      const e = A.t * (3 + 5 * k),
        r = 12 - 7 * k;
      for (const q of [0, Math.PI]) {
        a.set(Math.cos(e + q), 0.45 * Math.sin(e * 0.7 + q), Math.sin(e + q));
        mesh(A.o.clone().addScaledVector(a, r), a.clone().normalize(), V3(-a.z, 0.2, a.x).normalize(), 5 + 3 * k, 1.2, 0.3, 0.3);
      }
      for (let q = 0; q < 5; q++) {
        a.set(rn(), rn(), rn()).normalize();
        const l = rnd(20, 90);
        Fx.emit({ p: A.o.clone().addScaledVector(a, l), v: a.clone().multiplyScalar(-l * 2.2), s: 0.06, type: 2, life: 0.44, a: 1.6, c: q % 2 ? [2.2, 0.4, 0.25] : [2, 1.5, 1.2], drag: 0, streak: 0.05 });
      }
    }
    /* where it will go: a hair of light through him and far beyond */
    if (k > 0.76) {
      a.copy(A.tg).addScaledVector(A.tv, Math.min(0.35, D / 560)).sub(A.o).normalize();
      const u = V3().crossVectors(a, UP).normalize().applyAxisAngle(a, A.roll);
      if ((A.g = (A.g || 0) - dt) < 0) {
        A.g = 0.05;
        A.net || (mesh(A.tg.clone(), a.clone(), u, 1100, 0.6, 0.09, 0), mesh(A.tg.clone(), a.clone(), V3().crossVectors(a, u), 1100, 0.3, 0.09, 0));
        /* or the net, drawn in the air as fine as hair */
        const e = V3().crossVectors(a, UP).normalize().applyAxisAngle(a, A.roll + 0.4),
          h = V3().crossVectors(a, e);
        if (A.net === 2) {
          /* the wheel: where its blades will stand, as fine as hair */
          for (let i = 0; i < 12; i++) {
            const t = (i / 12) * TAU + A.t * 0.5;
            mesh(V3(A.tg.x + Math.cos(t) * 230, A.tg.y, A.tg.z + Math.sin(t) * 230), V3(-Math.cos(t), 0, -Math.sin(t)), UP.clone(), 40 + 90 * ss(0, 6, A.t), 0.5, 0.09, 0);
          }
        }
        if (A.net === 1)
          for (let i = -2; i <= 2; i++) {
            mesh(A.tg.clone().addScaledVector(h, i * GAP), a.clone(), e, 140, 0.25, 0.09, 0);
            mesh(A.tg.clone().addScaledVector(e, i * GAP), a.clone(), h, 140, 0.25, 0.09, 0);
          }
      }
    }
  };
  /* DAWN and DUSK become one. The day goes out of the sky, a black sun rises over his crossed blades, and everything that is loose falls up into it. Then he brings it down.
     It follows Zero, eats its way through the town, and ends in the bomb. To get away: far off, more than six hundred metres from where it goes out */
  const WORD4 = [
    ['晨与昏，本是一把刀', 'Dawn and dusk were one blade once'],
    ['白昼到此为止', 'Here the day ends'],
    ['日月沉入我掌心', 'Sun and moon sink into my hand'],
    ['这座城，不再有明天', 'This city has no tomorrow'],
    ['晨昏归一', 'DAWN AND DUSK, ONE'],
  ];
  const putSun = (p, R1, k) => {
    halo(k, 0.4, p, 0, 0);
    sun.position.copy(p);
    sun.material.uniforms.uR.value = R1;
  };
  const sunrise = (A, w, dt) => {
    const k = A.t / w,
      i = Math.min(4, Math.floor(k * 5));
    A.sp ??= V3();
    const R2 = 4 + 82 * ss(0.12, 0.95, k),
      sp = A.sp.copy(Bo.p).setY(Bo.p.y + 14 + R2 * 1.7);
    if (A.i !== i) {
      A.i = i;
      Bo.sub = { t: 0, z: WORD4[i][0], e: WORD4[i][1], last: i === 4 };
      if (!i) Bo.cz = 0;
      K.boomS(1 + 0.12 * i, 0.3 + 0.03 * i);
      Snd.play('impact', 0.9 + 0.15 * i, 0.42 + 0.06 * i);
      K.wave(sp, 260 + 160 * i, 0.9, [4, 0.9, 0.4], -1.6);
      Gs.shock?.(Bo.p, 160 + 40 * i);
      /* houses near by come loose at the roots */
      for (let j = 0, m = 0; j < 40 && m < 2 + i; j++) {
        const an = Math.random() * TAU,
          r = rnd(40, 280),
          x = Bo.p.x + Math.cos(an) * r,
          z = Bo.p.z + Math.sin(an) * r,
          h = City.top(x, z) - K.gnd(x, z);
        if (h < 12) continue;
        m++;
        const q = V3(x, K.gnd(x, z) + h * rnd(0.3, 0.7), z),
          w2 = Bd.where(q.x, q.y, q.z);
        slash(q, 40);
        if (w2) Fw.wound(w2.B, q, 11, 0.8);
      }
    }
    Bo.glow = 1 + 1.6 * k;
    Bl.shake = Math.max(Bl.shake || 0, 0.3 + 0.8 * k * k);
    putSun(sp, R2, Math.min(0.88, 0.1 + k));
    K.lampOn(sp, 900, 1 + 3.4 * k, 0.3 + 0.5 * k, 0.12);
    Bd.pull(sp, 150 + 150 * k, 200, dt, 10);
    /* what lies on the streets, and the light itself, streams up into it */
    for (let j = 0; j < 7; j++) {
      const an = Math.random() * TAU,
        r = rnd(30, 300),
        x = Bo.p.x + Math.cos(an) * r,
        z = Bo.p.z + Math.sin(an) * r;
      a.set(x, K.gnd(x, z) + 1, z);
      Fx.emit({ p: a.clone(), v: sp.clone().sub(a).multiplyScalar(0.75), s: j & 1 ? 0.3 : 0.16, type: 2, life: 1.25, a: 1.8, c: j % 3 ? [2.6, 0.4, 0.16] : [2.8, 1.8, 0.7], drag: 0, streak: 0.05 });
    }
    if ((A.dp = (A.dp || 0) - dt) < 0) {
      A.dp = mix(0.95, 0.22, k);
      Snd.play('boom', 0.6 + 0.6 * k, 0.22 + 0.1 * k);
      K.wave(sp, R2 * 5, 0.5, [3, 0.6, 0.3], -1.2);
      Du.push(V3(Bo.p.x, K.gnd(Bo.p.x, Bo.p.z) + 8, Bo.p.z), 160, 10 + 14 * k, 0.4);
    }
    /* light runs along both blades and up into it */
    for (const h of ['faR', 'faL']) {
      d.set(0, -1.2, -0.3).applyMatrix4(R.M[h].matrixWorld);
      if (Math.random() < 0.5) mesh(d.clone().lerp(sp, 0.5), V3(1, 0, 0), sp.clone().sub(d).normalize(), d.distanceTo(sp) * 0.5, 0.5 + k, 0.07, 0);
    }
  };
  /* the great net: three hundred metres of it, each edge of it the last cut. Holes of forty metres, nothing else */
  const GAP = 58;
  const cage = (o, n, e, N) => {
    const u = V3().crossVectors(n, UP).normalize(),
      v = V3().crossVectors(u, n),
      L = (N + 0.45) * GAP;
    u.applyAxisAngle(n, e);
    v.applyAxisAngle(n, e);
    for (let i = -N; i <= N; i++)
      for (const s of [0, 1]) {
        const q = blade(o.clone().addScaledVector(n, 4).addScaledVector(s ? u : v, i * GAP), n.clone(), e + (s * Math.PI) / 2, L, 520, 1);
        q.cg = 1;
      }
    for (const [r1, t1, c1, p1] of [[90, 0.25, [7, 5, 4.6], 2.4], [420, 0.8, [5, 2.4, 2], 2.1]]) K.wave(o, r1, t1, c1, p1);
    for (const [n1, v1, e1] of [['tear', 1.5, 0.5], ['impact', 1.5, 0.42], ['boom', 1.4, 0.42], ['glass', 0.8, 0.5]]) Snd.play(n1, v1, e1);
    Bl.shake = S.shake = 2;
    Gs.shock?.(o, 220);
  };
  /* the last cut leaves him */
  const letGo = (o, n, roll, me) => {
    const u = V3().crossVectors(n, UP).normalize().applyAxisAngle(n, roll);
    const q = blade(o.clone().addScaledVector(n, me ? 9 : 4), n.clone(), roll, 1100, 640, 1);
    q.me = me;
    for (const [r1, t1, c1, p1] of [[90, 0.25, [7, 5, 4.6], 2.4], [340, 0.7, [5, 3, 2.6], 2.2], [900, 1.7, [2.6, 0.5, 0.35], 1.5]]) K.wave(o, r1, t1, c1, p1);
    for (const [n1, v1, e1] of [['tear', 1.5, 0.42], ['impact', 1.5, 0.38], ['boom', 1.5, 0.4], ['rubble', 1.1, 0.55]]) Snd.play(n1, v1, e1);
    Bl.shake = S.shake = 2.4;
    Bl.flash = Math.max(Bl.flash || 0, 0.1);
    Gs.shock?.(o, 260);
    /* the air stays parted for a while where it went, and along its way the ground bursts a breath later */
    for (let i = 0; i < 6; i++) {
      const l = 90 + i * 170,
        p = o.clone().addScaledVector(n, l);
      mesh(p, n, u, 1100, 2.2, 1.5 + i * 0.16, 0);
      const x = p.x + rn() * 60,
        z = p.z + rn() * 60;
      WQ.push({ t: 0.42 + l / 620, p: V3(x, K.gnd(x, z) + 2, z), n });
    }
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
      if (w && Math.random() < 0.3) Fw.wound(w.B, p, 5, 0.6);
    }
    if (p.y < K.gnd(p.x, p.z) + 5) Bl.mark(p.clone().setY(K.gnd(p.x, p.z)), 2.5);
  };
  /* ================= One in the hands of the player ================= */
  Bo.arms = (dt) => blades(dt);
  Bo.mine = {
    /* three cuts, one after the other, wherever he looks */
    cuts(p, n, k = 1) {
      for (let i = 0; i < 3; i++)
        later(0.02 + 0.13 * i, () => {
          const d0 = n();
          const q = blade(p.clone().copy(S.pos).addScaledVector(d0, 5), d0.clone(), [0.75, -0.75, 0.05][i], 30 * k, 330);
          q.me = 1;
          q.dm = 17;
          Snd.play('tear', 0.9, 1.7 + 0.2 * i);
          Snd.play('impact', 0.5, 1.6);
          Bl.shake = Math.max(Bl.shake || 0, 0.5);
        });
    },
    net(p, n) {
      const u = V3().crossVectors(n, UP).normalize(),
        v = V3().crossVectors(u, n),
        o = p.clone().addScaledVector(n, 6);
      for (let i = -2; i <= 2; i++)
        for (const [q, r] of [[v, 0], [u, Math.PI / 2]]) {
          const e = blade(o.clone().addScaledVector(q, i * 15), n.clone(), r, 38, 250, 0, 0);
          e.me = 1;
          e.dm = 9;
        }
      Snd.play('tear', 1.2, 1.1);
      Snd.play('impact', 1, 1);
      K.wave(p, 90, 0.4, [4, 1, 0.7], 1.6);
      Bl.shake = Math.max(Bl.shake || 0, 1);
    },
    rift(p, n) {
      a.copy(n).setY(0);
      if (a.lengthSq() < 0.01) a.set(0, 0, -1);
      a.normalize();
      for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) rift(p, a.clone().applyAxisAngle(UP, e), 1);
      Snd.play('boom', 1.2, 0.7);
      Snd.play('crunch', 1.1, 0.7);
      K.wave(p, 110, 0.5, [4, 1.2, 0.8], 1.6);
      Bl.shake = Math.max(Bl.shake || 0, 1.3);
    },
    arrow(p, n) {
      Bo.sq = { p: p.clone().addScaledVector(n, 5), v: n.clone().multiplyScalar(560), t: 0 };
      Snd.play('boom', 1.1, 0.9);
      Snd.play('tear', 1, 0.9);
      K.wave(p, 60, 0.35, [5, 2, 0.6], 1.8);
    },
    /* he is on all sides of him at once */
    chain() {
      const N = 11,
        at = Bo.live ? null : S.pos.clone().addScaledVector(S.F, 60);
      Hr.inv = 2;
      for (let i = 0; i < N; i++)
        later(0.05 + 0.11 * i, () => {
          const T = at || Bo.eyeOn().clone(),
            last = i === N - 1;
          vanish(S.pos);
          a.set(rn(), rn() * 0.7 + 0.1, rn()).normalize();
          const w = a.clone();
          if (!at) S.pos.copy(T).addScaledVector(w, last ? 7 : 9), Hr.v.set(0, 0, 0), vanish(S.pos);
          for (let q = 0; q < 2; q++) slash(T.clone().add(V3(rn() * 5, rn() * 5, rn() * 5)), 16 + 14 * Math.random());
          if (at) Bd.blast(T.clone().add(V3(rn() * 40, rn() * 40, rn() * 40)), 12, 30, w);
          if (Bo.live) Bo.hit(last ? 30 : 8.5, w.clone().negate(), last ? 260 : 0);
          if (last) Hr.dark(T, w.clone().negate(), 60, 0);
          Snd.play('tear', 0.9, 1.4 + Math.random() * 0.8);
          Snd.play('impact', 0.7, 1 + Math.random() * 0.5);
          Bl.shake = Math.max(Bl.shake || 0, last ? 1.8 : 0.6);
        });
    },
    slash,
    letGo,
    chant,
    sky,
  };
  const blades = (dt) => {
    wake(dt);
    for (const o of SL) {
      const s = o.userData.sl;
      if (!o.visible || !s || s.T > 9) continue;
      s.t += dt;
      o.material.uniforms.uL.value = 1 - s.t / s.T;
      if (s.t >= s.T) o.visible = false;
    }
    for (let i = BL.length - 1; i >= 0; i--) {
      const q = BL[i];
      if (!q) break;
      if (q.w8 > 0) {
        /* one blade of the wheel, still standing in the ring */
        q.w8 -= dt;
        const g = dt * 1.1;
        for (const v of [q.u, q.n]) v.applyAxisAngle(q.ax, g);
        q.p.sub(q.o).applyAxisAngle(q.ax, g).add(q.o);
        for (const m of [q.m, q.m2]) {
          if (!m) continue;
          m.position.copy(q.p);
          m.quaternion.premultiply(q2.setFromAxisAngle(q.ax, g));
          m.scale.set(q.L * Math.min(1, (0.85 - q.w8) * 4), m === q.m ? 13 : 9, 1);
        }
        continue;
      }
      q.t += dt;
      const V = q.v * dt;
      q.l += V;
      q.p.addScaledVector(q.n, V);
      const wd = Math.min(1, 0.5 + q.t * 3);
      q.m.position.copy(q.p);
      q.m.scale.set(q.L * wd, q.cg ? 14 : q.kill ? 26 : q.lite ? 3 : 5 + 3 * wd, 1);
      if (q.m2) q.m2.position.copy(q.p), q.m2.scale.set(q.L * wd, (q.cg ? 6 : 13) + 5 * Math.sin(G.t * 61), 1);
      if (q.kill && (!q.cg || Math.random() < 0.15)) {
        Bl.shake = Math.max(Bl.shake || 0, 1.4 * ss(600, 60, q.p.distanceTo(G.cam.position)));
        for (let i = 0; i < 5; i++) {
          const x = rnd(-1, 1) * q.L * wd;
          Fx.emit({ p: q.p.clone().addScaledVector(q.u, x), v: q.n.clone().multiplyScalar(q.v * 0.3).add(V3(rn() * 50, rn() * 50, rn() * 50)), s: 0.09, type: 2, life: 0.35, a: 2, c: [2.2, 1.4, 1.2], drag: 1.4, streak: 0.04 });
        }
      }
      /* Zero: how far is he from the edge that has just gone by */
      a.copy(q.me ? Bo.p || tp : tp).sub(q.p);
      const al = a.dot(q.n),
        x = a.dot(q.u);
      if (q.me) {
        if (!q.hit && Bo.live && al < 5 && al > -V - 4 && Math.abs(x) < q.L * wd + 2 && a.addScaledVector(q.n, -al).addScaledVector(q.u, -x).length() < (q.kill ? 9 : 5)) {
          q.hit = 1;
          if (q.kill) for (let i = 2; i--; ) Bo.bar(q.n.clone());
          else Bo.hit(q.dm || 15, q.n.clone(), 60), Snd.play('impact', 0.9, 1.3);
        }
        if (Bo.live && !q.hg && Tn.up() && Tn.gap(q.p) < q.L * 0.8 + 6) (q.hg = 1), Tn.hurt(q.kill ? 700 : q.dm || 15, q.n);
      } else if (!q.hit && !q.T && (!Bo.rp || Bo.ra) && al < 3 && al > -V - 2 && Math.abs(x) < q.L * wd && a.addScaledVector(q.n, -al).addScaledVector(q.u, -x).length() < (q.kill ? 13 : 1.7)) {
        q.hit = 1;
        if (q.kill && !Bo.rp) {
          /* it parts everything, and the space round him as well */
          if (!(Hr.inv > 0)) {
            Hr.inf = 0;
            /* only the cut itself kills at once. An edge of the great net leaves him with next to nothing, but alive */
            if (!q.cg) Hr.hurt(99, null, 1);
            else if (G.t - (Bo.ch || -9) > 0.3) {
              Bo.ch = G.t;
              if (Hr.hp > 5) Hr.hurt(Math.min(65, Hr.hp - 5) / 15, null, 1);
              /* nearly gone: two seconds to get away, or the next small thing would finish him */
              if (Hr.hp < 8) Hr.inv = Math.max(Hr.inv || 0, 2);
            }
          }
          Snd.play('impact', 1.4, 0.6);
          continue;
        }
        if (q.nt || q.one) {
          /* a net, or one long cut: a third of his life and more, but never all of it at one go, and two edges of the same net count once */
          if (G.t - (Bo.nh || -9) > 0.3) (Bo.nh = G.t), sting(Bo.rp ? 0.6 * Bo.w.k : Math.min(1.45 * Bo.w.k, Hr.hp > 12 ? (Hr.hp - 4) / 15 : 9), null);
        } else if (q.sm) {
          /* one of many: they do not add up within a quarter of a second */
          if (G.t - (Bo.nh || -9) > 0.24) (Bo.nh = G.t), sting(0.42 * Bo.w.k, null), q.dr && !(Hr.inf > 0) && drink();
        } else sting(0.6 * Bo.w.k, null);
        if (!Bo.rp) Hr.v.addScaledVector(q.n, 25);
        slash(b.copy(tp), 5);
        Snd.play('impact', 0.9, 1.4);
      }
      /* every six metres of its way it looks along its whole edge what it meets */
      if (q.l > (q.sm ? 13 : 6)) {
        q.l = 0;
        let m = 0;
        const st = q.kill ? 24 : 5.5,
          mm = q.cg ? 3 : q.kill ? 15 : q.lite ? 1 : 5;
        for (let s = -q.L * wd + Math.random() * st; s < q.L * wd && m < mm; s += st) {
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
              if (q.kill) Fw.fell(w.B, b.y, lx / l, lz / l, 0.75, 1.1);
              else Fw.wound(w.B, b, 9, 0.8);
            } else if (q.kill) Hr.owe(w.B, b.y, q.n, 1);
            Snd.at?.('crunch', b, G.cam.position, 0.9, 0.7);
          }
        }
        if (m && !q.kill) q.v *= 0.95;
      }
      if (q.t > (q.T || (q.lite ? 1.6 : 2.2)) || q.v < 90) {
        q.m.userData.sl = { t: 0, T: q.kill ? 0.5 : 0.12 };
        if (q.m2) q.m2.userData.sl = { t: 0, T: 0.4 };
        BL.splice(i, 1);
      }
    }
    arrows(dt);
    rifts(dt);
    moons(dt);
    Bo.bf = G.t;
    for (const key of ['sp', 'sq']) {
      const o = Bo[key],
        me = key === 'sq';
      if (!o) continue;
      o.t += dt;
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if ((me ? Bo.live && Bo.gap(o.p) < 6 : o.p.distanceToSquared(tp) < 16) || K.solid(o.p.x, o.p.y, o.p.z) || o.p.y < K.gnd(o.p.x, o.p.z)) hit = 1;
      }
      a.copy(o.v).normalize();
      for (let i = 0; i < 5; i++) Fx.emit({ p: o.p.clone().addScaledVector(a, -i * 1.9), v: V3(rn() * 9, rn() * 9 + 2, rn() * 9), s: 1.5 - i * 0.16, gs: 2.4, type: 1, life: 0.32, a: 0.9, c: [1, 0.5, 0.16], drag: 1 });
      if (hit || o.t > 3) {
        Bo[key] = null;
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
          ruin(p, Bo.rp ? 140 : 85, Bo.rp ? 15 : 7);
          if (me && Bo.live) {
            const l = Bo.gap(p);
            if (l < 60) Bo.hit(16 + 62 * ss(60, 8, l), a.copy(Bo.p).sub(p).normalize().clone(), 240);
          }
          const l = p.distanceTo(tp);
          if (!me && l < 60) strike(2.4 * ss(62, 8, l) + 0.2, 170);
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
  /* a turn that begins and ends softly */
  const turnTo = (o, y, w, dt) => {
    const h = Math.min(dt, 0.05) / 2;
    for (let i = 0; i < 2; i++) {
      const e = Math.atan2(Math.sin(y - o.yaw), Math.cos(y - o.yaw));
      o.yv = (o.yv || 0) + (e * w * w - 2 * w * (o.yv || 0)) * h;
      o.yaw += o.yv * h;
    }
  };
  const show = (dt) => {
    const V = Bo.v.length(),
      A = Bo.a,
      hd = Bo.st === 'held',
      k = Bo.st === 'thrown' || Bo.st === 'dazed' || Bo.on === 3,
      go = Mv.raw ? (k ? 0 : ss(60, 200, V)) : (Bo.go = (Bo.go || 0) + ((k ? 0 : ss(60, 200, V)) - (Bo.go || 0)) * (1 - Math.exp(-dt * 11)));
    const mv = Mv.one(Bo, A, Bo.st, go, K.POSE, dt);
    void hd;
    /* a blow that hurt goes through his whole body */
    if (Bo.h0 - Bo.hp > 0.4) Mv.kick(R.now, Math.min(1.3, 0.3 + (Bo.h0 - Bo.hp) * 0.08));
    Bo.h0 = Bo.hp;
    Mv.sway(R.now, Bo.v, R.g.quaternion, dt, A?.m ? 0.3 : 0.8);
    {
      /* his speed in his own axes */
      const cy = Math.cos(Bo.yaw),
        sn = Math.sin(Bo.yaw);
      K.pose(Mv.air(R.now, mv.P, Bo.v.x * cy - Bo.v.z * sn, Bo.v.y, -Bo.v.x * sn - Bo.v.z * cy, Bo.yv || 0, dt, k ? 0.2 : A ? 0.45 : 1 - 0.45 * go), dt, mv.k, R.now, R.M);
    }
    /* he looks at Zero; when he flies he lies along his way */
    a.copy(tp).sub(Bo.p);
    if (go > 0.5) a.lerp(b.copy(Bo.v), 0.85);
    const y = Math.atan2(-a.x, -a.z);
    turnTo(Bo, y, 11, dt);
    const lie = A?.k === 'dance' || A?.k === 'rev' ? go * 0.25 : go,
      pi = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -1.3, 1.3);
    Bo.pi = (Bo.pi || 0) + (pi * (0.35 + 0.65 * lie) - (Bo.pi || 0)) * (1 - Math.exp(-dt * 10));
    Bo.tilt += ((Bo.st === 'dazed' ? -0.35 : k ? -1.9 : -1.38 * lie) - Bo.tilt) * (1 - Math.exp(-dt * 8));
    /* he leans into his curves, and some moves begin with a turn of the whole body */
    b.set(Math.cos(Bo.yaw), 0, -Math.sin(Bo.yaw));
    Bo.rl = (Bo.rl || 0) + ((k ? Math.sin(G.t * 7) * 0.4 : clamp(-Bo.v.dot(b) * 0.011, -0.5, 0.5)) - (Bo.rl || 0)) * (1 - Math.exp(-dt * 5));
    let sy = null,
      sx = null;
    if (A && !k) {
      const u = A.t / (A.wd || 1);
      if (A.k === 'cut' && A.s && A.i % 3 === 0 && A.N > 0) sy = TAU * ss(0.1, 0.85, 1 - A.h / (0.52 - 0.05 * Bo.ph));
      else if (A.k === 'dance' && !A.m && A.w1 > 0 && A.i % 4 === 1) sy = -TAU * ss(0, 0.95, 1 - A.w1 / (0.3 - 0.03 * Bo.ph));
      else if (A.k === 'crown' && A.s && A.N >= 0) sy = TAU * ss(0.3, 0.95, 1 - A.h / 0.5);
      else if (A.k === 'whirl' && A.s) sy = -2 * TAU * ss(0, 0.62, A.t);
      else if (A.k === 'fan' && !A.s) sy = -TAU * ss(0.2, 0.9, u);
      else if (A.k === 'line' && !A.s) sx = -TAU * ss(0.2, 0.88, u);
      else if (A.k === 'fall' && !A.s) sy = 2 * TAU * ss(0.05, 0.95, u);
      else if (A.k === 'web' && !A.s) sy = TAU * ss(0.15, 0.9, u);
    }
    const ease = (o, v) => (v !== null ? v : ((o -= TAU * Math.round((o || 0) / TAU)), Math.abs(o) < 1e-3 ? 0 : o * Math.exp(-dt * 11)));
    Bo.sy = ease(Bo.sy || 0, sy);
    Bo.sx = ease(Bo.sx || 0, sx);
    E.set(Bo.pi + Bo.sx, Bo.yaw + Bo.sy, Bo.rl, 'YXZ');
    q0.setFromEuler(E);
    q1.setFromAxisAngle(c.set(1, 0, 0), Bo.tilt);
    R.g.quaternion.copy(q0).multiply(q1);
    R.g.position.copy(Bo.st === 'held' ? Bo.p : Mv.glide(Bo, Bo.p, dt, 24, 2.2));
    if (!k && Bo.st !== 'held') R.g.position.y += (0.13 * Math.sin(G.t * 1.35) + 0.05 * Math.sin(G.t * 2.3)) * (1 - go);
    R.g.updateMatrixWorld(true);
    if (R === R1) {
      const c1 = capes.one;
      if (!c1.on || G.t - c1.on > 0.4 || G.t < c1.on) c1.reset();
      c1.on = G.t;
      c1.step(dt);
      c1.set();
    }
    /* bands of light behind his hands and feet, images of him where he was a moment ago, sparks drawn into his hands */
    const cu = !k && (A || Bo.fo) ? 1 : 0;
    arcs[0].step(R.M.faR, Bo.p, dt, cu, 18, 44);
    arcs[1].step(R.M.faL, Bo.p, dt, cu * 0.6, 20, 46);
    arcs[2].step(R.M.shR, Bo.p, dt, A?.m && A.i % 4 === 1 ? 1 : 0, 9, 26);
    ghost.step(dt, !k && !!A && (A.k === 'rush' ? !!A.s : A.k === 'dance' || A.k === 'rev' ? !!A.m : (A.k === 'fall' || A.k === 'slam') && !!A.s), 0.028);
    if (mv.hot > 0.25 && !k)
      for (const q of ['faR', 'faL']) {
        d.set(0, -0.36, 0).applyMatrix4(R.M[q].matrixWorld);
        for (let i = 0; i < 2; i++) {
          a.set(rn(), rn(), rn()).normalize();
          const l = rnd(0.8, 2.6) * (0.6 + mv.hot);
          Fx.emit({ p: d.clone().addScaledVector(a, l), v: a.clone().multiplyScalar(-l * 4.6).add(Bo.v), s: 0.022, type: 2, life: 0.2, a: 1.6 * mv.hot, c: Bo.tf ? [3, 0.9, 0.25] : i ? [2.8, 0.35, 0.7] : [2.4, 1.2, 1.1], drag: 0, streak: 0.035 });
        }
      }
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
    const z = Bo.tf || 0;
    if (Bo.w.z) R.CORE.color.setRGB(1.2 * u, (3 + 2 * z) * u, 7 * u), R.HOT.color.setRGB(6 + 9 * Bo.glow, 1.6 + 2 * Bo.glow, 0.5);
    else R.CORE.color.setRGB(6 * u, (0.34 + 1.6 * z) * u, (0.26 + 0.3 * z) * u);
    if (!Bo.w.z) R.HOT.color.setRGB(6 + 9 * Bo.glow, 0.5 + 2 * Bo.glow + 1.6 * z, 0.35 + 0.8 * Bo.glow);
    hold2(dt);
    steels(dt);
    if (wing.visible) {
      const k1 = wing.userData.k * (0.85 + 0.15 * Math.sin(G.t * 1.7)) * (A?.k === 'world' ? 1.25 : k ? 0.4 : 1);
      for (const o of wing.children) {
        const { s: s1, q } = o.userData;
        o.position.set(s1 * (0.09 + 0.03 * q), 0.36 + 0.03 * q, 0.21 + 0.02 * q);
        o.rotation.set(0.45 - 0.5 * go, 0, -s1 * (0.35 + 0.52 * q) * k1 * (1 - 0.55 * go));
        o.scale.setScalar(Math.max(0.01, wing.userData.k) * (1.15 - 0.07 * q));
      }
      /* black fire runs off him */
      if (Math.random() < dt * 40) Fx.emit({ p: Bo.p.clone().add(V3(rn() * 1.6, rn() * 2.6, rn() * 1.6)), v: V3(rn() * 3, 5 + 4 * Math.random(), rn() * 3), s: 0.7, gs: 1.6, type: 0, life: 0.8, a: 0.4, c: [0.05, 0.012, 0.012], drag: 0.6 });
      if (Math.random() < dt * 30) Fx.emit({ p: Bo.p.clone().add(V3(rn() * 1.6, rn() * 2.6, rn() * 1.6)), v: V3(rn() * 8, 9, rn() * 8), s: 0.03, type: 2, life: 0.6, a: 1.7, c: [2, 0.5, 0.15], drag: 0.6, streak: 0.02 });
    }
    if (V > 120 && !k) {
      tr ??= Rx.trail(1, { life: 1.6, w: 0.26, gr: 0.6, a: 0.36, step: 5, swirl: 0.6, thin: 0.9 });
      Rx.lay(tr, Bo.p, ss(120, 330, V), null);
    } else if (tr) (tr.live = 0), (tr = null);
  };

  /* ================= the great one =================
     when half of his life is gone he calls it: a dummy as high as an eight-storey house. While it stands nobody gets at him.
     It learns: what has hurt it a good deal hurts it hardly at all the next time (slabs of armour rise round its chest). So the blows have to change.
     p: between its feet; hp of 100; ad: what each kind of blow has done, no: the kinds it knows by now */
  const TS = 13.4,
    TH = 9.5,
    KIND = { jab: ['拳', 'fists'], fist: ['重拳', 'heavy fist'], ram: ['冲撞', 'ramming'], laser: ['热视线', 'heat ray'], q: ['苍', 'Blue'], r: ['赫', 'Red'], f: ['Murasaki', 'Murasaki'], g: ['气爆', 'shock wave'], 3: ['陨落', 'starfall'], 4: ['奇点', 'singularity'], e: ['抓车', 'cars'], v: ['零域', 'Zero domain'], 2: ['无下限', 'Infinity'] };
  const Tn = { TH, on: 0, p: V3(), v: V3(), ad: {}, no: [], slow: 0 };
  const T0 = V3(),
    T1 = V3();
  Bo.giant = Tn;
  let TB = null,
    slabs = [];
  Tn.make = () => {
    TB = By.asura({});
    capes.asura = By.cape({ ...By.WEAR.asura, M: TB.M, sc: TS, sl: 2.1, at: () => TB.g.position, vel: () => Tn.gl0?.v || Tn.v });
    follow(capes.asura.m, TB.g);
    TB.now = { sl: 0.5, lf: 0.8 };
    TB.arc = Mv.arc([3.4, 1.9, 0.5], -0.5, -1.27, 0.34);
    TB.g.scale.setScalar(TS);
    TB.HOT.color.setRGB(12, 6, 1);
    TB.CORE.color.setRGB(9, 4, 0.6);
    /* shields that rise round it, one for every kind of blow it has learnt to bear */
    const SHD = (() => {
      const S = By.loft([[2.7, 7.2, 7.2, 7.2, 0, 7.2], [0.6, 7.2, 7.2, 7.2, 0, 7.2], [-2.9, 7.2, 7.2, 7.2, 0, 7.2]]),
        h = new Hd.Hard(),
        E1 = [0.62, 0.4, 0.13, 0.26, 1],
        out = (w, t) => (a, b) => [(a - 0.5) * w * (1 - 0.8 * Math.max(0, b - 0.6) ** 1.4 * 2.2) * (1 - 0.25 * (1 - Math.min(1, b * 6))), 0.03 + t + (0.94 - 2 * t) * b];
      By.shell(h, S, [0.17, 0.105, 0.058, 0.36, 0.92], { map: out(0.088, 0), off: 0.0, th: 0.34, bv: 0.16, rim: 0.14, rm: E1, nu: 8, nv: 12, up: (a, b) => 0.22 * Math.exp(-(((a - 0.5) * 7) ** 2)) });
      By.shell(h, S, [0.27, 0.022, 0.016, 0.3, 0.25], { map: (a, b) => [(a - 0.5) * 0.036 * (1 - Math.abs(b - 0.4) * 1.3), 0.2 + 0.5 * b], off: 0.42, th: 0.16, bv: 0.07, rim: 0.05, rm: E1, nu: 5, nv: 7 });
      const g = new Hd.Hard();
      By.shell(g, S, [1, 1, 1, 0.5, 0], { map: (a, b) => [(a - 0.5) * 0.009 * (1 - Math.abs(b - 0.4) * 1.2), 0.27 + 0.36 * b], off: 0.62, th: 0.05, bv: 0.02, nu: 2, nv: 6 });
      return [h.geo(false), g.geo(false)];
    })();
    SHD[1].deleteAttribute('color');
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(SHD[0], Hd.mat()),
        l = new THREE.Mesh(SHD[1], TB.HOT);
      m.castShadow = true;
      m.add(l);
      for (const o of [m, l]) (o.userData.fz = 1), (o.frustumCulled = false);
      m.visible = false;
      G.scene.add(m);
      m.userData.lit = l;
      slabs.push(m);
    }
    /* the blade that is part of its right arm: longer than a bus, single edged, with a row of teeth of light along its back */
    {
      const h = new Hd.Hard(),
        N = 11;
      let p0 = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          y = -0.24 - 1.02 * t,
          z = -0.16 * t * t,
          w = 0.062 * (1 - t * t * 0.55) * (i === N ? 0.12 : 1),
          q = { e: [0, y, z - w * 1.5], b: [0, y, z + w * 0.55], l: [-0.013 * (1 - t * 0.6), y, z], r: [0.013 * (1 - t * 0.6), y, z] };
        if (p0) {
          h.mat([0.66, 0.63, 0.57, 0.2, 0.95]);
          h.face([p0.e, q.e, q.r, p0.r]).face([p0.l, q.l, q.e, p0.e]);
          h.mat([0.2, 0.15, 0.1, 0.42, 0.7]);
          h.face([p0.r, q.r, q.b, p0.b]).face([p0.b, q.b, q.l, p0.l]);
        }
        p0 = q;
      }
      h.mat([0.42, 0.24, 0.06, 0.3, 0.9]);
      for (let i = 0; i < 3; i++) h.block([0, -0.2 - i * 0.045, 0.004], [0.05 - i * 0.008, 0, 0], [0, 0.014, 0], [0, 0, 0.06 - i * 0.008], 0.2);
      const m = new THREE.Mesh(h.geo(false), Hd.mat());
      m.castShadow = true;
      m.frustumCulled = false;
      m.userData.fz = 1;
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.6) / 8,
          o = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.07, 0.006), TB.HOT);
        o.position.set(0, -0.24 - 1.02 * t, -0.16 * t * t + 0.03 * (1 - t * 0.5));
        o.rotation.x = 0.32 * t;
        o.userData.fz = 1;
        o.frustumCulled = false;
        m.add(o);
      }
      TB.M.faR.add(m);
    }
    /* what it tears out of the street and throws */
    for (let i = 0; i < 3; i++) {
      const g = new THREE.IcosahedronGeometry(1, 3),
        P = g.attributes.position,
        s = i * 7.3;
      for (let j = 0; j < P.count; j++) {
        T0.fromBufferAttribute(P, j);
        const k = 0.8 + 0.22 * Math.sin(T0.x * 3.1 + s) * Math.cos(T0.y * 2.7 + s) + 0.13 * Math.sin(T0.z * 7.1 + s * 2) + 0.07 * Math.sin((T0.x + T0.y) * 15 + s);
        P.setXYZ(j, T0.x * k * 1.15, T0.y * k * 0.74, T0.z * k);
      }
      const g1 = g.index ? g.toNonIndexed() : g;
      g1.computeVertexNormals();
      const m = new THREE.Mesh(g1, new THREE.MeshStandardMaterial({ color: [0x6f6a63, 0x7d766c, 0x5d5a57][i], roughness: 0.96, metalness: 0 }));
      m.castShadow = true;
      m.frustumCulled = m.visible = false;
      m.userData.fz = 1;
      G.scene.add(m);
      lump.push({ m, on: 0, p: V3(), v: V3(), t: 0, r: 4.2 });
    }
  };
  const lump = [];
  const lumps = (dt) => {
    for (const o of lump) {
      if (!o.on) continue;
      o.t += dt;
      if (o.t < 0) {
        if (o.vq) {
          /* the next one of a volley: it is not in the hand yet */
          if (!(o.m.visible = o.t > -0.34)) continue;
        }
        if (o.by) {
          /* they hang round ONE; when he is struck meanwhile they fall */
          if (Bo.a?.k !== 'hurl') (o.t = 0), o.v.set(rn() * 6, -4, rn() * 6);
          else {
            const e = (o.i / 3) * TAU + G.t * 1.6;
            a.set(Bo.p.x + Math.cos(e) * 9, Bo.p.y + 3.5 + 1.2 * Math.sin(G.t * 2 + o.i * 2), Bo.p.z + Math.sin(e) * 9);
            o.p.lerp(a, 1 - Math.exp(-dt * 5));
          }
          o.m.position.copy(o.p);
          o.m.rotation.y += dt * 1.8;
          continue;
        }
        /* still in its hand */
        at('faL', o.p, -0.42);
        o.m.position.copy(o.p);
        continue;
      }
      if (!o.v.lengthSq()) {
        /* thrown at where he will be */
        const l = o.p.distanceTo(tp),
          T = clamp(l / 175, 0.15, 1.6);
        o.v.copy(tp).addScaledVector(tv, T * 0.6).sub(o.p).divideScalar(T);
        o.v.y += 11 * T;
        Snd.at?.('boom', o.p, G.cam.position, 1.1, 0.7);
      }
      o.v.y -= 22 * dt;
      const n = Math.max(1, Math.ceil((o.v.length() * dt) / 3.5));
      let hit = 0;
      for (let j = 0; j < n && !hit; j++) {
        o.p.addScaledVector(o.v, dt / n);
        if (o.p.distanceToSquared(tp) < (o.r + 2.4) ** 2) hit = 2;
        else if (o.t > 0.1 && (K.solid(o.p.x, o.p.y, o.p.z) || o.p.y < K.gnd(o.p.x, o.p.z) + 1)) hit = 1;
      }
      o.m.position.copy(o.p);
      o.m.rotation.x += dt * 5;
      o.m.rotation.z += dt * 3.1;
      if (Math.random() < dt * 40) Gt.burst('stone', o.p, o.v.clone().multiplyScalar(0.3), 3, 4, { r: 2 });
      if (!hit && o.t < 6) continue;
      o.on = 0;
      o.m.visible = false;
      if (!hit) continue;
      a.copy(o.v).normalize();
      Gt.burst('stone', o.p, a.clone().multiplyScalar(14), 160, 22, { r: 3 });
      Gt.burst('chunk', o.p, a.clone().multiplyScalar(18), 90, 20, { r: 3, s: 1.2 });
      Ash.roll?.(o.p.x, o.p.z, 6, 8, 14, 0.7);
      Snd.at?.('boom', o.p, G.cam.position, 1.3, 0.55);
      Snd.at?.('rubble', o.p, G.cam.position, 1, 0.7);
      if (hit === 1) {
        Bd.blast(o.p, 15, 46, a.clone());
        Bd.poke(o.p.clone(), a.clone().multiplyScalar(150), 300, 4, 1);
        const w = Bd.where(o.p.x + a.x * 3, o.p.y, o.p.z + a.z * 3);
        if (w) Fw.wound(w.B, o.p, 12, 0.8);
        Str.strike(o.p.clone(), 14, 1);
        Cars.blast?.(o.p, 16, 20);
      }
      const l = o.p.distanceTo(tp);
      if (hit === 2) o.by ? strike(0.5, 150) : Tn.pass() ? strike2(0.85, 210) : 0;
      else if (l < 14) sting((o.by ? 0.2 : 0.45) * ss(14, 3, l), o.p, !o.by && Tn.no.includes('2'));
    }
  };
  /* its ring turns by one notch, with a clank that goes through the whole street */
  const notch = (n = 1, k = 1) => {
    Tn.ra = (Tn.ra || 0) + (n * TAU) / 6;
    Tn.gl = Math.max(Tn.gl || 0, k);
    T0.copy(Tn.p).setY(Tn.p.y + 17);
    Snd.at?.('crunch', T0, G.cam.position, 1.5 * k, 0.4);
    Snd.at?.('impact', T0, G.cam.position, 1.3 * k, 0.5);
  };
  /* it knows this one now: it hardly hurts any more, and the wounds close */
  const learn = (k) => {
    Tn.no.push(k);
    if (Hr.on) Hl.ev('修罗适应了「' + (KIND[k]?.[0] || k) + '」');
    if (Tn.no.length > 4) Tn.no.shift();
    Tn.nw = 2.6;
    Tn.hp = Math.min(100, Tn.hp + 7);
    notch(1, 1);
    steam(40);
    K.wave(T0.copy(Tn.p).setY(Tn.p.y + 17), 60, 0.5, [3, 1.7, 0.4], -1.4);
  };
  const steam = (n) => {
    for (let i = 0; i < n; i++) {
      const e = rnd(0, TAU),
        r = rnd(1.5, 4);
      Fx.emit({ p: V3(Tn.p.x + Math.cos(e) * r, Tn.p.y + rnd(3, 24), Tn.p.z + Math.sin(e) * r), v: V3(Math.cos(e) * 5, rnd(5, 13), Math.sin(e) * 5), s: rnd(0.8, 1.6), gs: 3.2, type: 0, life: rnd(0.7, 1.4), a: 0.32, c: [0.86, 0.84, 0.8], drag: 1.2 });
    }
  };
  /* does its blow get through? Nothing touches him while he keeps the infinity up, but the third time it has learnt that as well */
  Tn.pass = () => {
    if (!(Hr.inf > 0) || Hr.dead) return 1;
    if (Tn.no.includes('2')) {
      Hr.inf = 0;
      K.wave(S.pos.clone(), 40, 0.35, [1.2, 1.9, 4], 1.6);
      Snd.play('tear', 0.8, 1.8);
      return 1;
    }
    if (++Tn.ki >= 3) (Tn.ki = 0), learn('2');
    else notch(0.5, 0.6);
    Hr.touch(Tn.p.clone().setY(S.pos.y));
    return 0;
  };
  /* can it be hit */
  Tn.up = () => Tn.on && Tn.st !== 'in' && Tn.st !== 'die';
  Tn.gap = (p) => Math.max(0, Math.hypot(p.x - Tn.p.x, p.z - Tn.p.z, p.y - clamp(p.y, Tn.p.y + 2, Tn.p.y + 23)) - 3.6);
  /* the place on it that is nearest to p */
  Tn.near = (p, o) => {
    o.set(p.x - Tn.p.x, 0, p.z - Tn.p.z);
    const l = o.length() || 1;
    return o.multiplyScalar(2.6 / l).add(Tn.p).setY(clamp(p.y, Tn.p.y + 3, Tn.p.y + 22));
  };
  Tn.off = () => {
    Tn.on = 0;
    Tn.hold = 0;
    if (TB) (TB.g.visible = false), TB.arc.off();
    for (const o of lump) (o.on = 0), (o.m.visible = false);
    for (const m of slabs) m.visible = false;
  };
  /* it walks on feet that stand still while they carry it. Each foot stays where it was put until the body has gone too far past it, then it is lifted, swings forward and is put down
     where the body will be; the legs are bent so that they reach (before, they only swung like two pendulums and slid over the street) */
  const FT = [1, -1].map((s) => ({ s, p: V3(), a: V3(), t: 1, n: s > 0 ? 'R' : 'L' })),
    f1 = V3(),
    f2 = V3(),
    f3 = V3(),
    fw = V3(),
    fr = V3(),
    qf = new THREE.Quaternion();
  const gait = (dt) => {
    const on = Tn.st === 'free' || Tn.st === 'run' ? 1 : 0,
      B = TB.g.position,
      v = Tn.gl0?.v || Tn.v,
      V = Math.hypot(v.x, v.z);
    if (on && !(Tn.gw > 0.02)) {
      /* it has just come down: both feet under it, and the knees give way */
      Tn.gw = 0.03;
      if (Tn.gs === 'air') Tn.gbv = -30;
      for (const q of FT) q.t = 1, (q.new = 1);
    }
    Tn.gs = Tn.st;
    Tn.gw = clamp((Tn.gw || 0) + (on ? dt * 5 : -dt * 7), 0, 1);
    if (!Tn.gw) return (Tn.gb = Tn.gbv = 0);
    fr.set(Math.cos(Tn.yaw), 0, -Math.sin(Tn.yaw));
    fw.set(v.x, 0, v.z);
    V > 0.5 ? fw.divideScalar(V) : fw.set(-Math.sin(Tn.yaw), 0, -Math.cos(Tn.yaw));
    const reach = 1.3 + Math.min(7.2, V * 0.17),
      Ts = clamp(0.62 - V * 0.0052, 0.22, 0.62);
    let drop = 0;
    for (const q of FT) {
      const o = FT[q.s > 0 ? 1 : 0];
      f1.set(B.x, 0, B.z).addScaledVector(fr, q.s * 2.1);
      if (q.new || Math.hypot(q.p.x - f1.x, q.p.z - f1.z) > 34) (q.new = 0), (q.t = 1), q.p.copy(f1), (q.p.y = K.gnd(q.p.x, q.p.z));
      if (q.t >= 1) {
        f2.copy(q.p).sub(f1).setY(0);
        const al = f2.dot(fw),
          la = Math.sqrt(Math.max(0, f2.lengthSq() - al * al));
        if ((al < -reach || al > reach + 3 || la > 1.9) && (o.t >= 1 || (V > 26 && o.t > 0.45))) (q.t = 0), q.a.copy(q.p);
      } else {
        q.t += dt / Ts;
        /* it is put down ahead of where the body will be by then */
        f3.copy(f1).addScaledVector(fw, V * Ts * Math.max(0, 1 - q.t) + (V > 2 ? reach * 0.92 : 0));
        f3.y = K.gnd(f3.x, f3.z);
        const u = Math.min(1, q.t),
          e = u * u * (3 - 2 * u);
        q.p.lerpVectors(q.a, f3, e);
        q.p.y += Math.sin(Math.PI * u) * (1.3 + Math.min(4.2, V * 0.06));
        if (q.t >= 1) {
          q.p.copy(f3);
          if (V > 4) (Tn.sid = q.s), (Tn.dn = 1);
          Tn.gbv = (Tn.gbv || 0) - Math.min(9, 2 + V * 0.1);
        }
      }
      if (q.t >= 1) {
        const h = Math.hypot(q.p.x - f1.x, q.p.z - f1.z);
        drop = Math.min(drop, Math.sqrt(Math.max(16, 11.7 * 11.7 - h * h)) - 11.35);
      }
    }
    /* the hips: on a spring, low enough that the leg behind still reaches */
    const hb = Math.min(drop, 0) - 0.25 - 0.02 * Math.min(40, V),
      w = 13;
    Tn.gbv = (Tn.gbv || 0) + ((Math.max(-5, hb) - (Tn.gb || 0)) * w * w - 2 * 0.62 * w * (Tn.gbv || 0)) * dt;
    Tn.gb = clamp((Tn.gb || 0) + Tn.gbv * dt, -6.5, 0.6);
    f2.copy(FT[0].p).sub(FT[1].p);
    Tn.sw = (Tn.sw || 0) + (clamp(f2.dot(fw) / (2 * reach), -1.2, 1.2) * Math.min(1, V / 5) - (Tn.sw || 0)) * (1 - Math.exp(-dt * 16));
  };
  const legs = () => {
    if (!Tn.gw) return;
    const pel = TB.M.pel;
    pel.getWorldQuaternion(qf).invert();
    for (const q of FT) {
      /* the right knee goes up for the stamp */
      const w = Tn.gw * (Tn.a?.k === 'stomp' && q.s > 0 ? 0 : 1);
      if (!w) continue;
      f1.set(q.s * 0.108, -0.09, 0).applyMatrix4(pel.matrixWorld);
      f2.copy(q.p);
      f2.y += 0.25;
      f2.sub(f1).applyQuaternion(qf).divideScalar(TS);
      const D = clamp(f2.length(), 0.3, 0.8815),
        L1 = 0.44,
        L2 = 0.442;
      f2.normalize();
      const c1 = Math.asin(clamp(f2.x, -0.9, 0.9)),
        a1 = Math.atan2(-f2.z, -f2.y) + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)),
        k1 = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)) - Math.PI,
        t = TB.M['th' + q.n].rotation,
        s = TB.M['sh' + q.n].rotation;
      t.x += (a1 - t.x) * w;
      t.y *= 1 - w;
      t.z += (c1 - t.z) * w;
      s.x += (k1 - s.x) * w;
      s.y *= 1 - w;
      s.z *= 1 - w;
    }
  };
  const tshow = (dt, P, k = 6) => {
    gait(dt);
    if (Tn.h0 - Tn.hp > 0.6 && Tn.st !== 'die') Mv.kick(TB.now, Math.min(0.7, (Tn.h0 - Tn.hp) * 0.06));
    Tn.h0 = Tn.hp;
    K.pose(P, dt, k, TB.now, TB.M);
    a.copy(tp).sub(Tn.p);
    const y = Math.atan2(-a.x, -a.z);
    if (Tn.st !== 'die') turnTo(Tn, y, Tn.a ? 8 : 4.2, dt);
    Tn.lx = (Tn.lx || 0) + ((Tn.st === 'air' ? 0.12 : Tn.st === 'run' ? -0.34 : Tn.st === 'free' ? Tn.tx || 0 : 0) - (Tn.lx || 0)) * (1 - Math.exp(-dt * 6));
    const wv = Tn.st === 'free' && !Tn.a ? Math.min(1, Math.hypot(Tn.v.x, Tn.v.z) / 24) : 0;
    Tn.lz = (Tn.lz || 0) + (0.05 * wv * (Tn.sw || 0) + (Tn.st === 'free' ? Tn.tz || 0 : 0) - (Tn.lz || 0)) * (1 - Math.exp(-dt * 9));
    E.set(Tn.st === 'die' ? -Math.min(1.5, (Tn.t / 2.2) ** 3 * 1.5) : Tn.lx, Tn.yaw, Tn.lz, 'YXZ');
    TB.g.quaternion.setFromEuler(E);
    T0.set(0, 0.945 * TS + (Tn.bob || 0) + (Tn.gb || 0) * (Tn.gw || 0), 0);
    if (Tn.st === 'die') T0.applyQuaternion(TB.g.quaternion);
    TB.g.position.copy(Tn.st === 'die' || Tn.st === 'in' ? Tn.p : Mv.glide(Tn, Tn.p, dt, 13, 5)).add(T0);
    TB.g.updateMatrixWorld(true);
    legs();
    TB.g.updateMatrixWorld(true);
    if (Tn.dn) (Tn.dn = 0), foot(0);
    {
      const c1 = capes.asura;
      if (!c1.on || G.t - c1.on > 0.4 || G.t < c1.on) c1.reset();
      c1.on = G.t;
      c1.step(dt);
      c1.set();
    }
    TB.arc.step(TB.M.faR, TB.g.position, dt, Tn.a || Tn.st === 'run' || Tn.st === 'air' ? 1 : 0, 45, 120);
    Tn.gl = (Tn.gl || 0) * Math.exp(-dt * 3);
    const u = 0.8 + 0.2 * Math.sin(G.t * 2) + 3 * Tn.gl;
    TB.CORE.color.setRGB(9 * u, 4 * u, 0.6 * u);
    const n = Tn.no.length;
    Tn.rr = (Tn.rr || 0) + ((Tn.ra || 0) - (Tn.rr || 0)) * (1 - Math.exp(-dt * 13));
    slabs.forEach((m, i) => {
      const w = (m.userData.w = clamp((m.userData.w || 0) + (i < n && Tn.st !== 'die' && Tn.st !== 'in' ? dt * 1.6 : -dt * 2), 0, 1));
      m.visible = w > 0.01;
      if (!m.visible) return;
      m.userData.lit.visible = i < n || Tn.gl > 0.5;
      const e = Tn.rr + (i / 6) * TAU,
        r = 7.2;
      m.position.set(Tn.p.x + Math.cos(e) * r, Tn.p.y + 17.5 + Math.sin(G.t * 1.3 + i) * 0.7, Tn.p.z + Math.sin(e) * r);
      m.rotation.set(0.12, Math.PI / 2 - e + Math.PI, 0);
      m.scale.setScalar(w);
    });
  };
  /* its fist, its foot */
  const at = (n, out, y = -0.33) => {
    TB.M[n].updateWorldMatrix(true, false);
    return out.set(0, y, 0).applyMatrix4(TB.M[n].matrixWorld);
  };
  Tn.come = () => {
    if (Hr.on) Hl.stage('召出修罗');
    Tn.on = 1;
    Tn.tm = {};
    Tn.duo = null;
    Tn.wh = null;
    Tn.qk = Tn.us = 0;
    Bo.gt = Bo.sel = 0;
    Object.assign(Tn, { hp: 100, sh: 100, st: 'in', t: 0, a: null, cd: 1.6, ad: {}, no: [], ph: 0, bob: 0, sid: 1, slow: 0, dz: 0, stp: 0, ki: 0, hd: 0, hold: 0, ra: 0, rr: 0, run: 0, pn: 0 });
    Bo.a = null;
    Bo.st = 'free';
    Bo.cd = 3.4;
    Bo.dzn = 0;
    Bo.dm = null;
    for (const m of beams) m.visible = false;
    c.copy(S.F).setY(0).normalize();
    for (let i = 0; i < 24; i++) {
      const t = Math.atan2(c.z, c.x) + (i & 1 ? 1 : -1) * i * 0.26,
        q = 62 + i * 2;
      Tn.p.set(S.pos.x + Math.cos(t) * q, 0, S.pos.z + Math.sin(t) * q);
      if (City.cls(Tn.p.x, Tn.p.z) > 0) break;
    }
    Tn.g = K.gnd(Tn.p.x, Tn.p.z);
    Tn.yaw = Math.atan2(-(S.pos.x - Tn.p.x), -(S.pos.z - Tn.p.z));
    Tn.v.set(0, 0, 0);
    Bo.sub = { t: 0, z: '出来吧，「修罗」', e: 'Come forth, ASURA', last: 1 };
    tell('t', `「${Bo.w.zh}」召出巨型实验体 [[「修罗」]]，它会适应攻击方式`, `${Bo.w.en} calls the giant [[ASURA]]. It adapts to every attack`);
    Snd.play('tear', 1, 0.3);
    K.boomS(1.1, 0.4);
    K.wave(Tn.p.clone().setY(Tn.g + 2), 120, 1, [3, 1.6, 0.4], -1.6);
    TB.g.visible = true;
    Tn.p.y = Tn.g - 30;
  };
  Tn.hurt = (n, dir, all) => {
    if (Tn.st === 'in' || Tn.st === 'die') return;
    const k = Hr.act?.k === 'jab' ? 'jab' : Hr.act?.k === 'punch' ? 'fist' : Hr.lz && !(Hr.act && Hr.act.k !== 'throw') ? 'laser' : Hr.v.length() > 250 && G.t - (Bo.ram || -9) < 0.1 ? 'ram' : Hr.last || 'jab';
    n *= 1 + 0.004 * Math.min(100, Hr.ch || 0);
    if (Hr.up > 0) n *= 1.6;
    if (Hr.stop > 0) n *= 0.45;
    if (Tn.st === 'knee') n *= 1.5;
    if (!all) {
      if (Tn.no.includes(k)) n *= 0.14;
      else if ((Tn.ad[k] = (Tn.ad[k] || 0) + n) > 125) {
        /* now it knows that one */
        Tn.ad[k] = 0;
        learn(k);
      } else if (Tn.ad[k] > 62 && Tn.ad[k] - n <= 62) notch(0.5, 0.6);
    }
    Tn.hp -= n / TH;
    if (Hr.on) Hl.dealt('修罗', n, k === 'ram' ? 'sprint' : k);
    Tn.dz += n;
    if (Tn.st === 'heal') Tn.hq += n;
    if (n > 3) {
      Hr.ch++;
      Hr.chT = 3;
      Hr.chk = 1;
      Tn.gl = Math.max(Tn.gl, 0.5);
      T0.copy(S.pos).sub(Tn.p).setY(0).normalize().multiplyScalar(3.4).add(Tn.p).setY(clamp(S.pos.y, Tn.p.y + 3, Tn.p.y + 23));
      spark(T0, dir, 20, [2, 1.3, 0.5]);
      Gt.burst('chunk', T0, V3(rn() * 12, 6, rn() * 12), 12, 10, { r: 1.5 });
    }
    if (!(Hr.stop > 0)) Hr.ult = Math.min(100, Hr.ult + Math.min(6, n * 0.1));
    if (Tn.hp < 38 && Tn.hp > 0 && !Tn.hd && Tn.st === 'free') (Tn.hd = 1), (Tn.st = 'heal'), (Tn.t = Tn.hq = Tn.stp = 0), (Tn.a = null), Hr.on && Hl.ev('修罗停下来自愈');
    if (Tn.dz > 210 && Tn.st === 'free') (Tn.dz = 0), (Tn.st = 'knee'), (Tn.t = 0), (Tn.a = null), Snd.play('crunch', 1.1, 0.5);
    if (Tn.hp <= 0) {
      Tn.hp = 0;
      Tn.st = 'die';
      Tn.t = 0;
      Tn.a = null;
      Hr.zoom = 1;
      Snd.play('tear', 1, 0.4);
      K.wave(T0.copy(Tn.p).setY(Tn.p.y + 15), 260, 1, [3.4, 1.9, 0.5], 1.9);
    }
  };
  /* what so great a body touches gives way */
  const tread = (x, y, z, r, n) => {
    if (!K.solid(x, y, z)) return 0;
    T1.set(x, y, z);
    Bd.blast(T1, r, 40, n);
    Bd.poke(T1.clone(), n.clone().multiplyScalar(130), 300, 4, 1);
    for (const o of Br.near(x, z, 3)) if (Br.at(x, y, z)) Br.hit(o, T1.clone(), 5, n.clone().multiplyScalar(60), 1.6);
    const w = Bd.where(x, y, z);
    /* once his foot goes through it, one with his whole weight behind it several times: that is too much for any house */
    if (w) (Fw.wound(w.B, T1, r, 0.8), (w.B.trod = (w.B.trod || 0) + 1) > 3) && Hr.owe(w.B, y, n, 1);
    Snd.at?.('crunch', T1, G.cam.position, 1, 0.55);
    return 1;
  };
  const foot = (big) => {
    at(Tn.sid > 0 ? 'shR' : 'shL', T1, -0.45);
    T1.y = K.gnd(T1.x, T1.z);
    Gs.shock?.(T1, big ? 130 : 42);
    Gd.crater(T1.clone(), big ? 11 : 5, big ? 2.6 : 0.9);
    Gt.burst('stone', T1, V3(0, big ? 20 : 8, 0), big ? 200 : 50, big ? 26 : 12, { r: big ? 7 : 3 });
    Ash.roll?.(T1.x, T1.z, big ? 9 : 5, big ? 16 : 4, big ? 26 : 10, 0.8);
    Str.strike(T1.clone(), big ? 34 : 7, 1);
    Cars.blast?.(T1, big ? 34 : 8, big ? 34 : 16);
    Snd.at?.('boom', T1, G.cam.position, big ? 1.4 : 0.8, big ? 0.45 : 0.6);
    Bl.shake = Math.max(Bl.shake || 0, (big ? 1.8 : 0.7) * ss(260, 20, T1.distanceTo(S.pos)));
  };
  const POS = {
    stand: { tor: [-0.05, 0, 0], head: [0.12, 0, 0], uaR: [0.12, 0, 0.32], uaL: [0.12, 0, -0.32], faR: [0.5, 0, 0], faL: [0.5, 0, 0], thR: [0.12, 0, 0.1], thL: [0.12, 0, -0.1], shR: [-0.2, 0, 0], shL: [-0.2, 0, 0] },
    raise: { tor: [0.22, -0.55, 0], head: [0, 0.45, 0], uaR: [2.7, 0, 0.5], uaL: [0.4, 0, -0.6], faR: [0.8, 0, 0], faL: [0.9, 0, 0], thR: [-0.2, 0, 0.16], thL: [0.4, 0, -0.16], shR: [-0.2, 0, 0], shL: [-0.4, 0, 0] },
    swing: { tor: [-0.45, 0.75, 0.05], head: [0.4, -0.55, 0], uaR: [0.9, 0, -0.5], uaL: [-0.4, 0, -0.5], faR: [0.1, 0, 0], faL: [0.6, 0, 0], thR: [0.3, 0, 0.16], thL: [-0.2, 0, -0.16], shR: [-0.4, 0, 0], shL: [-0.1, 0, 0] },
    knee: { tor: [-0.5, 0, 0], head: [0.5, 0, 0], uaR: [0.7, 0, 0.3], uaL: [0.7, 0, -0.3], faR: [0.3, 0, 0], faL: [0.3, 0, 0], thR: [1.3, 0, 0.1], thL: [-0.1, 0, -0.1], shR: [-1.4, 0, 0], shL: [-1.4, 0, 0] },
    up: { tor: [-0.15, 0, 0], head: [-0.2, 0, 0], uaR: [2.7, 0, 0.35], uaL: [2.7, 0, -0.35], faR: [0.4, 0, 0], faL: [0.4, 0, 0], thR: [0.7, 0, 0.12], thL: [0.5, 0, -0.12], shR: [-1.2, 0, 0], shL: [-1, 0, 0] },
  };
  Object.assign(POS, {
    /* a leap: pushed off with a stretched leg; coming down, the blade far behind the head and the feet reaching for the ground */
    push: { tor: [-0.42, 0.2, 0], head: [0.1, -0.1, 0], uaR: [-0.7, 0, 0.55], uaL: [1.3, 0, -0.45], faR: [0.35, 0, 0], faL: [0.9, 0, 0], thR: [-0.5, 0, 0.1], thL: [0.95, 0, -0.1], shR: [-0.15, 0, 0], shL: [-1.35, 0, 0] },
    drop: { tor: [0.36, -0.4, 0], head: [-0.35, 0.3, 0], uaR: [3.0, 0, 0.3], uaL: [1.45, 0, -0.55], faR: [1.25, 0, 0], faL: [0.5, 0, 0], thR: [0.6, 0, 0.14], thL: [0.12, 0, -0.14], shR: [-0.55, 0, 0], shL: [-0.3, 0, 0] },
    smash: { tor: [-0.72, 0.4, 0], head: [0.6, -0.3, 0], uaR: [1.0, 0, -0.15], uaL: [-0.75, 0, -0.75], faR: [0.1, 0, 0], faL: [0.55, 0, 0], thR: [0.5, 0, 0.16], thL: [0.2, 0, -0.16], shR: [-0.7, 0, 0], shL: [-0.4, 0, 0] },
    lunge: { tor: [-0.35, 0.3, 0], head: [0.35, -0.2, 0], uaR: [-1.1, 0, 0.55], uaL: [0.9, 0, -0.4], faR: [0.3, 0, 0], faL: [1.2, 0, 0], thR: [0.9, 0, 0.1], thL: [-0.7, 0, -0.1], shR: [-0.7, 0, 0], shL: [-0.5, 0, 0] },
    wide: { tor: [0.05, -0.9, 0], head: [0, 0.8, 0], uaR: [1.2, 0, 1.25], uaL: [0.5, 0, -0.7], faR: [0.35, 0, 0], faL: [1, 0, 0], thR: [-0.3, 0, 0.18], thL: [0.5, 0, -0.18], shR: [-0.25, 0, 0], shL: [-0.45, 0, 0] },
    back: { tor: [-0.2, 0.95, 0.05], head: [0.2, -0.75, 0], uaR: [1.45, 0, -0.75], uaL: [-0.3, 0, -0.7], faR: [0.1, 0, 0], faL: [0.6, 0, 0], thR: [0.5, 0, 0.18], thL: [-0.35, 0, -0.18], shR: [-0.45, 0, 0], shL: [-0.2, 0, 0] },
    lift: { tor: [0.2, 0.5, 0], head: [-0.05, -0.4, 0], uaR: [0.3, 0, 0.6], uaL: [2.7, 0, -0.35], faR: [0.6, 0, 0], faL: [0.7, 0, 0], thR: [0.3, 0, 0.16], thL: [-0.25, 0, -0.16], shR: [-0.4, 0, 0], shL: [-0.2, 0, 0] },
    tossed: { tor: [-0.45, -0.7, 0], head: [0.2, 0.5, 0], uaR: [-0.5, 0, 0.6], uaL: [1, 0, 0.3], faR: [0.6, 0, 0], faL: [0.1, 0, 0], thR: [-0.3, 0, 0.16], thL: [0.6, 0, -0.16], shR: [-0.2, 0, 0], shL: [-0.6, 0, 0] },
    reach: { tor: [-0.3, -0.5, 0], head: [0.1, 0.4, 0], uaR: [-0.4, 0, 0.7], uaL: [1.75, 0, 0.1], faR: [0.7, 0, 0], faL: [0.1, 0, 0], thR: [-0.4, 0, 0.16], thL: [0.6, 0, -0.16], shR: [-0.2, 0, 0], shL: [-0.5, 0, 0] },
  });
  /* the blade goes through everything in front of it */
  const cutArm = (D, up) => {
    at('faR', T0, -0.8);
    f.copy(tp).sub(Tn.p).setY(0).normalize();
    const y = Tn.p.y + clamp(up, 4, 22);
    blade(Tn.p.clone().setY(y).addScaledVector(f, 5), f.clone(), rnd(-0.45, 0.45), 40, 210, 0, 0, 0.16).m.material.uniforms.uG.value = 1;
    for (let i = -2; i < 3; i++) tread(Tn.p.x + f.x * 14 - f.z * i * 6, y + rn() * 5, Tn.p.z + f.z * 14 + f.x * i * 6, 12, f.clone());
    Snd.at?.('tear', T0, G.cam.position, 1.3, 0.8);
    Snd.at?.('boom', T0, G.cam.position, 0.8, 1.3);
    if (Hr.dead || Tn.gap(S.pos) > 19 || !Tn.pass()) return;
    if (Math.random() < 0.25 && Tn.gap(S.pos) < 9) seize();
    else strike2(0.95, 220);
  };
  const pounce = (D, up, f) => {
    /* no leap is longer than this, and it does not fly on past him (it did: each leap from far away went several times too far, the next one started further off still) */
    D = Math.min(D, 420);
    Tn.far = D + 25;
    Tn.from = Tn.p.clone();
    const T = clamp(Math.hypot(D, up) / 170, 0.5, 1.5),
      u = clamp(up - 15, 0, 260);
    a.copy(tv).setY(0).multiplyScalar(T * 0.5).clampLength(0, 120);
    Tn.v.set((f.x * Math.max(0, D - 5) + a.x) / T, (u + 31 * T * T) / T, (f.z * Math.max(0, D - 5) + a.z) / T);
    Tn.st = 'air';
    Tn.a = null;
    Tn.pn = 1;
    foot(1);
  };
  /* it has him in its left hand; then it throws him through the town */
  const seize = () => {
    Tn.hold = 0.95;
    Hr.act = null;
    if (Hr.on) Hl.ev('被修罗抓住');
    Snd.play('crunch', 1.1, 0.6);
  };
  const grip = (dt, f) => {
    Tn.hold -= dt;
    if (Hr.dead) return void (Tn.hold = 0);
    at('faL', T1, -0.42);
    S.pos.lerp(T1, 1 - Math.exp(-dt * 16));
    Hr.v.set(0, 0, 0);
    Hr.act = null;
    if (Tn.a && Tn.a.k !== 'grab') Tn.a = null;
    Tn.a ??= { k: 'grab', t: 0.1, s: 1, i: 0 };
    Tn.a.t = 0.1;
    if (Tn.hold > 0) return;
    Tn.hold = 0;
    Tn.a = null;
    /* towards the house that stands nearest in front of it */
    a.copy(f).applyAxisAngle(UP, rn() * 1.4).setY(rnd(-0.12, 0.1)).normalize();
    const q = Bo.p.clone();
    Bo.p.copy(S.pos).addScaledVector(a, -3);
    strike(0.85, 420);
    Bo.p.copy(q);
    foot(0);
  };
  /* everything of its own shines like hot gold */
  const gold = (...q) => {
    const o = mesh(...q);
    o.material.uniforms.uG.value = 2;
    return o;
  };
  const gbl = (...q) => {
    const o = blade(...q);
    o.sm = 1;
    o.m.material.uniforms.uG.value = 2;
    return o;
  };
  /* thorns of stone: a few great splinters that wait below the street. Up in a tenth of a second, they stand for a moment and fall to pieces */
  const TH0 = [];
  const thornMake = () => {
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    for (let i = 0; i < 7; i++) {
      const g0 = new THREE.ConeGeometry(6.4, 1, 34, 46, true).translate(0, 0.5, 0),
        P = g0.attributes.position,
        s = i * 5.7,
        /* ridges: sharp where two slopes meet, as in broken rock */
        rg = (x) => 1 - Math.abs(Math.sin(x)),
        C = new Float32Array(P.count * 3);
      for (let j = 0; j < P.count; j++) {
        T0.fromBufferAttribute(P, j);
        const e = Math.atan2(T0.z, T0.x),
          y = T0.y * 130,
          q1 = rg(e * 2 + s + 0.05 * y + 0.8 * Math.sin(y * 0.07 + s)),
          q2 = rg(e * 4 - 0.11 * y + s * 2 + Math.sin(e * 3 + y * 0.13)),
          q3 = rg(e * 9 + y * 0.42 + s) * rg(y * 0.31 + e * 3),
          k = 0.62 + 0.42 * q1 + 0.24 * q2 + 0.16 * q3 + 0.07 * Math.sin(y * 1.7 + e * 13) + 0.05 * Math.sin(y * 3.1 - e * 21),
          w = 0.55 + 0.5 * k * k - 0.22 * (1 - q3) + 0.1 * Math.sin(y * 0.5 + e);
        P.setXYZ(j, T0.x * k + 2.4 * Math.sin(T0.y * 3.1 + s) * T0.y, T0.y + 0.008 * Math.sin(e * 7 + s), T0.z * k + 2.4 * Math.cos(T0.y * 2.6 + s) * T0.y);
        C[j * 3] = 0.235 * w;
        C[j * 3 + 1] = 0.215 * w;
        C[j * 3 + 2] = 0.19 * w;
      }
      g0.setAttribute('color', new THREE.BufferAttribute(C, 3));
      const g1 = g0.toNonIndexed();
      g1.computeVertexNormals();
      const m = new THREE.Mesh(g1, mt);
      m.castShadow = true;
      m.frustumCulled = m.visible = false;
      m.userData.fz = 1;
      G.scene.add(m);
      TH0.push({ m, t: 9, h: 0, p: V3() });
    }
  };
  const thorns = (dt) => {
    for (const o of TH0) {
      if (o.t > 8) continue;
      o.t += dt;
      const u = Math.min(1, o.t / 0.13);
      o.m.position.y = o.p.y - o.h * (1 - (1 - (1 - u) ** 3));
      if (o.t < 1.15) continue;
      o.t = 9;
      o.m.visible = false;
      for (const y of [0.1, 0.32, 0.58, 0.8]) b.copy(o.p).setY(o.p.y + o.h * y), Gt.burst(y < 0.5 ? 'chunk' : 'stone', b, V3(0, 4, 0), y < 0.5 ? 34 : 70, 10, { r: 7 * (1 - y), s: 1.4 });
      Snd.at?.('rubble', o.p, G.cam.position, 0.9, 0.7);
    }
  };
  const since = (k, s) => G.t - (Tn.tm?.[k] ?? -99) > s;
  /* great blows: they take nearly everything and break Infinity, but kill nobody by themselves (only the last cut of ONE does) */
  const heavy = (m, push) => {
    if (Hr.dead || Hr.inv > 0) return;
    Hr.shatter();
    if (Hr.hp > 5) Hr.hurt(Math.min(m, Hr.hp - 5) / 15, null, 1);
    Hr.act = null;
    Hr.v.addScaledVector(a.copy(S.pos).sub(Tn.p).setY(0).normalize(), push).add(V3(0, push * 0.3, 0));
    Hr.inv = Math.max(Hr.inv || 0, 1.6);
    Bl.shake = S.shake = 2.2;
    Snd.play('impact', 1.4, 0.55);
  };
  /* its blade as a wheel: it flies through whatever stands there, bends after him, and comes back into the hand */
  const disc = (dt) => {
    const w = Tn.wh;
    w.t += dt;
    w.s += dt * 26;
    const back = w.t > 1.35;
    if (back) at('faR', T0, -0.6);
    a.copy(back ? T0 : tp).sub(w.p);
    const l = a.length();
    if ((back && l < 9) || w.t > 4 || !Tn.up()) return void (Tn.wh = null);
    const V = back ? 230 : 170;
    w.v.lerp(a.multiplyScalar(V / (l || 1)), 1 - Math.exp(-dt * (back ? 7 : 1.7))).setLength(V);
    w.p.addScaledVector(w.v, dt);
    if ((w.h -= dt) < 0) {
      w.h = 0.03;
      const n0 = V3(-w.v.z, 0, w.v.x).normalize(),
        x = V3().crossVectors(UP, n0);
      for (let i = 0; i < 4; i++) {
        const e = w.s + (i / 4) * TAU,
          u = x.clone().multiplyScalar(Math.cos(e)).addScaledVector(UP, Math.sin(e));
        gold(w.p.clone().addScaledVector(u, 6.5), V3().crossVectors(n0, u), u, 7, 3, 0.08, 0.3);
      }
      Fx.emit({ p: w.p.clone(), s: 13, type: 4, life: 0.05, a: 0.5, c: [1, 0.6, 0.2], drag: 0 });
    }
    if ((w.x -= dt) < 0) {
      w.x = 0.06;
      tread(w.p.x, w.p.y, w.p.z, 13, a.copy(w.v).normalize().clone());
      if (Math.random() < 0.4) Snd.at?.('tear', w.p, G.cam.position, 0.7, 1.2);
    }
    if ((w.w -= dt) < 0 && w.p.distanceTo(tp) < 12 && !Hr.dead) (w.w = 0.7), Tn.pass() && (sting(0.7, null), Hr.v.addScaledVector(a.copy(w.v).normalize(), 90));
  };
  /* where it comes down from the sky the street stands up in rings, one after the other, three hundred metres far */
  const quake = (p) => {
    Bl.boom(p.clone(), 40, {});
    Gd.crater(p.clone(), 30, 8);
    ruin(p.clone(), 170, 6);
    for (const [r1, t1, c1, p1] of [[120, 0.3, [7, 4, 1.6], 2.6], [330, 0.9, [4, 2.2, 0.8], 2.1], [520, 1.5, [2, 1, 0.4], 1.5]]) K.wave(p, r1, t1, c1, p1);
    for (const [n1, v1, e1] of [['boom', 1.7, 0.3], ['rubble', 1.4, 0.4], ['impact', 1.3, 0.4]]) Snd.play(n1, v1, e1);
    Gs.shock?.(p, 330);
    Bl.shake = S.shake = 2.6 * ss(700, 60, p.distanceTo(S.pos)) + 0.4;
    let hit = 0;
    for (let i = 0; i < 9; i++)
      later(i * 0.12, () => {
        const r = 24 + i * 30,
          m = 6 + i;
        for (let j = 0; j < m; j++) {
          const e = ((j + Math.random() * 0.6) / m) * TAU,
            x = p.x + Math.cos(e) * r,
            z = p.z + Math.sin(e) * r,
            q = V3(x, K.gnd(x, z) + 1, z);
          Gt.burst(j & 1 ? 'chunk' : 'stone', q, V3(Math.cos(e) * 12, 34 - i * 2, Math.sin(e) * 12), j & 1 ? 12 : 22, 14, { r: 6, s: 1.2 });
          if (!(j % 3)) Ash.roll?.(x, z, 9, 7, 18, 0.7);
          if (j < 2) tread(x, q.y + 5, z, 14, V3(Math.cos(e), 0.2, Math.sin(e)));
        }
        const l = Math.hypot(S.pos.x - p.x, S.pos.z - p.z),
          h = S.pos.y - K.gnd(S.pos.x, S.pos.z);
        /* the ring reaches forty metres up: in the air it goes by under him */
        if (!hit && Math.abs(l - r) < 20 && h < (i < 2 ? 55 : 38)) (hit = 1), heavy(i < 2 ? 60 : 40, 170);
      });
  };
  /* the last thing it has. It kneels, the ring behind it goes round notch by notch, and out of its fists a blade of fire grows, higher than any tower. It falls once: a line half a kilometre long, and nothing is left on it.
     One gets away sideways; the line lies fixed for the last three quarters of a second */
  const WORD5 = [
    ['劫火起', 'The fire of the last age is lit'],
    ['山河尽焚', 'Mountains and rivers burn'],
    ['一刀开天', 'One cut opens the sky'],
    ['劫火·开天', 'KALPA'],
  ];
  const kalpa = (dt, f) => {
    const W = 6.4,
      u = Tn.t,
      lg = (Tn.lg ??= Mv.blank()),
      hand = T0.copy(Tn.p).setY(Tn.p.y + 21).clone();
    Tn.v.set(0, 0, 0);
    if (u < W - 0.75) Tn.ud.copy(f);
    const n = V3(-Tn.ud.z, 0, Tn.ud.x);
    if (u < W) {
      const i = Math.min(3, Math.floor((u / W) * 4)),
        H = 470 * ss(1.7, 5.2, u);
      if (Tn.ui !== i) {
        Tn.ui = i;
        Bo.sub = { t: 0, z: WORD5[i][0], e: WORD5[i][1], last: i === 3 };
        notch(1, 1);
        K.wave(hand, 160 + 90 * i, 0.8, [5, 2.2, 0.5], -1.7);
        for (const [n1, v1, e1] of [['boom', 1 + 0.15 * i, 0.3], ['tear', 0.8, 0.3 + 0.08 * i]]) Snd.play(n1, v1, e1);
        Gs.shock?.(Tn.p, 130 + 40 * i);
      }
      Tn.gl = 1.2 + u * 0.3;
      Tn.bob += ((u < 1.7 ? -4.6 : 0) - Tn.bob) * (1 - Math.exp(-dt * 5));
      Bl.shake = Math.max(Bl.shake || 0, 0.25 + 0.1 * u);
      K.lampOn(hand, 500, 1.2 + 0.8 * u, 0.5 + 0.32 * u, 0.12);
      for (let j = 0; j < 6; j++) {
        const e = Math.random() * TAU,
          r = rnd(20, 150),
          x = Tn.p.x + Math.cos(e) * r,
          z = Tn.p.z + Math.sin(e) * r;
        a.set(x, K.gnd(x, z) + 1, z);
        Fx.emit({ p: a.clone(), v: hand.clone().sub(a).multiplyScalar(1.1), s: 0.2, type: 2, life: 0.85, a: 1.8, c: j & 1 ? [2.8, 1.1, 0.25] : [2.6, 0.5, 0.12], drag: 0, streak: 0.05 });
      }
      if ((Tn.ug -= dt) < 0) {
        Tn.ug = 0.05;
        if (H > 6) {
          const p = hand.clone().setY(hand.y + H / 2),
            w = 9 + 26 * ss(1.7, 5.2, u) + 3 * Math.sin(G.t * 31);
          gold(p, n, UP.clone(), H / 2, w, 0.09, 0);
          gold(p, Tn.ud.clone(), UP.clone(), H / 2, w, 0.09, 0);
          gold(p, V3(1, 0, 1).normalize(), UP.clone(), H / 2, w * 0.6, 0.09, 0);
          for (let j = 0; j < 12; j++) Fx.emit({ p: hand.clone().setY(hand.y + Math.random() * H).add(V3(rn() * 12, 0, rn() * 12)), v: V3(rn() * 60, 70, rn() * 60), s: 0.3, type: 2, life: 0.5, a: 2, c: j & 1 ? [3, 1.4, 0.3] : [2.8, 0.6, 0.12], drag: 1, streak: 0.06 });
        }
        if (u > W - 1.6) {
          const q = V3(Tn.p.x + Tn.ud.x * 245, Tn.p.y + 4, Tn.p.z + Tn.ud.z * 245);
          gold(q, n, Tn.ud.clone(), 245, u > W - 0.75 ? 2.4 : 0.9, 0.09, 0);
          gold(q.clone().setY(S.pos.y), n, Tn.ud.clone(), 245, 0.6, 0.09, 0);
        }
      }
      return [Mv.seq(lg, u, [0, POS.knee, 1.6, POS.knee, 2.3, POS.up, 4.9, POS.up, 5.7, POS.raise, W, POS.raise]), 7];
    }
    const k = (u - W) / 0.3;
    if (k < 1) {
      const e = (k * k * Math.PI) / 2,
        u1 = UP.clone().multiplyScalar(Math.cos(e)).addScaledVector(Tn.ud, Math.sin(e)),
        n1 = Tn.ud.clone().multiplyScalar(Math.cos(e)).addScaledVector(UP, -Math.sin(e));
      gold(hand.clone().addScaledVector(u1, 240), n1, u1, 240, 34, 0.16, 0);
      gold(hand.clone().addScaledVector(u1, 240), n, u1, 240, 14, 0.12, 0);
    } else if (!Tn.us) {
      Tn.us = 1;
      Bo.sub = null;
      const p0 = Tn.p.clone(),
        q = Tn.ud.clone();
      for (const [r1, t1, c1, p1] of [[200, 0.3, [9, 4, 1], 2.6], [620, 1.2, [5, 2, 0.5], 2]]) K.wave(p0.clone().addScaledVector(q, 120), r1, t1, c1, p1);
      for (const [n1, v1, e1] of [['tear', 1.6, 0.35], ['boom', 1.7, 0.3], ['impact', 1.5, 0.38], ['rubble', 1.3, 0.45]]) Snd.play(n1, v1, e1);
      Bl.shake = S.shake = 2.8;
      Bl.flash = Math.max(Bl.flash || 0, 0.12);
      for (let i = 0; i < 11; i++)
        later(0.02 + i * 0.05, () => {
          const l = 22 + i * 45,
            x = p0.x + q.x * l,
            z = p0.z + q.z * l,
            g = K.gnd(x, z);
          b.set(x, g + 1, z);
          Gd.crater(b.clone(), 15, 5);
          if (i % 2) Bl.boom(b.clone(), 30, {});
          Gt.burst('chunk', b, V3(q.x * 14, 30, q.z * 14), 28, 18, { r: 7, s: 1.2 });
          const h = City.top(x, z) - g;
          for (const y of h > 10 ? [0.15, 0.5, 0.85] : [0.4]) tread(x, g + Math.max(4, h * y), z, 17, V3(q.x, 0, q.z));
          Str.strike(b.clone(), 26, 1);
          gold(V3(x, g + 45, z), n, UP.clone(), 50, 8, 0.5, 0);
        });
      a.copy(S.pos).sub(p0);
      const al = a.dot(q),
        off = Math.abs(a.dot(n));
      if (al > -6 && al < 500 && off < 17) heavy(75, 190);
      else if (al > -6 && al < 500 && off < 44) sting(0.45, null), Hr.v.addScaledVector(n, 130 * Math.sign(a.dot(n)));
    }
    Tn.bob += (-3.5 - Tn.bob) * (1 - Math.exp(-dt * 8));
    if (u > W + 1.9) (Tn.st = 'free'), (Tn.a = null), (Tn.cd = 1.6), (Tn.t = 0);
    return [POS.smash, 16];
  };
  const WK = JSON.parse(JSON.stringify(POS.stand));
  Tn.step = (dt0) => {
    const dt = Tn.slow > 0 ? ((Tn.slow -= dt0), dt0 * 0.25) : dt0;
    Tn.t += dt;
    Tn.nw = Math.max(0, (Tn.nw || 0) - dt);
    Tn.dz = Math.max(0, Tn.dz - dt * 6);
    let P = POS.stand,
      kp = 6;
    f.copy(tp).sub(Tn.p);
    const up = f.y;
    f.y = 0;
    const D = f.length() || 1;
    f.divideScalar(D);
    /* left behind for good: it goes into the ground there and comes up again near him */
    Tn.lost = D > 850 ? (Tn.lost || 0) + dt0 : 0;
    if ((Tn.lost > 1.2 || !isFinite(Tn.p.x + Tn.p.y + Tn.p.z)) && Tn.st !== 'in' && Tn.st !== 'die' && !(Tn.hold > 0) && !Hr.dead) {
      c.copy(S.F).setY(0).normalize();
      for (let i = 0; i < 24; i++) {
        const t = Math.atan2(c.z, c.x) + (i & 1 ? 1 : -1) * i * 0.26,
          q = 170 + i * 3;
        Tn.p.set(S.pos.x + Math.cos(t) * q, 0, S.pos.z + Math.sin(t) * q);
        if (City.cls(Tn.p.x, Tn.p.z) > 0) break;
      }
      Tn.p.y = Tn.g = K.gnd(Tn.p.x, Tn.p.z);
      Tn.v.set(0, 0, 0);
      Tn.a = null;
      Tn.lost = Tn.t = 0;
      Tn.st = 'free';
      Tn.cd = 1;
      K.wave(T1.copy(Tn.p).setY(Tn.g + 2), 160, 0.8, [3, 1.7, 0.5], 1.8);
      foot(1);
      Bo.bp?.copy(Tn.p).setY(Tn.g + 46);
      return;
    }
    lumps(dt0);
    if (Tn.wh) disc(dt0);
    thorns(dt0);
    if (Tn.hold > 0) grip(dt0, f);
    if (Tn.st === 'in') {
      /* it climbs out of the ground */
      const t = clamp(Tn.t / 2.3, 0, 1);
      Tn.p.y = Tn.g - 30 * (1 - ss(0, 1, t));
      P = t < 0.85 ? POS.up : POS.stand;
      if ((Tn.stp -= dt) < 0) {
        Tn.stp = 0.13;
        T1.set(Tn.p.x + rn() * 16, Tn.g, Tn.p.z + rn() * 16);
        Gt.burst('stone', T1, V3(0, 20, 0), 70, 18, { r: 5 });
        Gt.burst('chunk', T1, V3(0, 18, 0), 30, 14, { r: 5 });
        Ash.roll?.(Tn.p.x, Tn.p.z, 12, 3, 18, 0.8);
        Snd.at?.('rubble', T1, G.cam.position, 1.1, 0.5);
        for (let i = 0; i < 3; i++) tread(Tn.p.x + rn() * 14, Tn.g + rnd(2, 24) * t, Tn.p.z + rn() * 14, 12, UP);
      }
      Bl.shake = Math.max(Bl.shake || 0, 0.9);
      if (t >= 1) {
        Tn.st = 'free';
        Tn.t = 0;
        Gd.crater(Tn.p.clone().setY(Tn.g), 16, 4);
        Bo.card = 4.2;
        Bo.cn = ['修罗', 'ASURA', '它会适应你的每一招', 'It learns every blow you land'];
        K.wave(Tn.p.clone().setY(Tn.p.y + 14), 240, 0.9, [3, 1.7, 0.5], 1.8);
        for (const [n1, v1, e1] of [['boom', 1.4, 0.4], ['tear', 0.9, 0.3]]) Snd.play(n1, v1, e1);
      }
    } else if (Tn.st === 'die') {
      P = POS.knee;
      kp = 3;
      if ((Tn.stp -= dt) < 0) {
        Tn.stp = 0.14;
        T1.set(Tn.p.x + rn() * 7, Tn.p.y + rnd(4, 22), Tn.p.z + rn() * 7);
        Rx.blast(T1, V3(), 6);
        Gt.burst('plate', T1, V3(rn() * 20, 8, rn() * 20), 24, 16, { r: 2 });
      }
      if (Tn.t > 2.3) {
        T1.copy(Tn.p).setY(Tn.p.y + 6);
        Bl.big(T1.clone(), V3(0, 6, 0), 3);
        K.wave(T1, 340, 1.2, [3.4, 1.9, 0.6], 2);
        Gs.shock?.(T1, 190);
        for (let i = 0; i < 6; i++) Gt.burst(i & 1 ? 'chunk' : 'plate', T0.copy(T1).add(V3(rn() * 18, rnd(0, 10), rn() * 18)), V3(rn() * 30, 24, rn() * 30), 90, 26, { r: 4, s: 1.3 });
        for (const [n1, v1, e1] of [['boom', 1.5, 0.42], ['rubble', 1.2, 0.5]]) Snd.play(n1, v1, e1);
        Bl.shake = 2.4;
        ruin(T1.clone(), 70, 4);
        Tn.off();
        tell('u', '[[「修罗」倒下]]，「' + Bo.w.zh + '」失去保护', '[[ASURA has fallen]]. ' + Bo.w.en + ' stands alone');
        Hr.hp = Math.min(100, Hr.hp + 45);
        Bo.gt = Bo.sel = 0;
        if (Bo.lock) {
          /* nobody left to hide behind: now he shows what he is */
          Bo.lock = 0;
          Bo.hp = 25;
          Bo.ph = 3;
          if (Hr.on) Hl.stage('修罗倒下，显原身');
          turn();
        } else if (Bo.st !== 'held') (Bo.st = 'dazed'), (Bo.th = 2.2), (Bo.a = null), beams.forEach((m) => (m.visible = false));
        return;
      }
    } else if (Tn.st === 'knee') {
      P = POS.knee;
      Tn.bob += (-5.4 - Tn.bob) * (1 - Math.exp(-dt * 6));
      if (Tn.t > 2.6) (Tn.st = 'free'), (Tn.cd = 0.4);
    } else if (Tn.st === 'heal') {
      /* once, badly hurt, it stands still and mends itself, notch by notch. Whoever hits it hard enough meanwhile stops that */
      P = POS.knee;
      Tn.bob += (-3 - Tn.bob) * (1 - Math.exp(-dt * 6));
      Tn.hp = Math.min(100, Tn.hp + dt * 11);
      if ((Tn.stp -= dt) < 0) (Tn.stp = 0.62), notch(1, 0.8);
      if (Math.random() < dt * 60) steam(1);
      if (Tn.hq > 130) (Tn.st = 'knee'), (Tn.t = 0), (Tn.dz = 0), K.wave(T0.copy(Tn.p).setY(Tn.p.y + 15), 90, 0.4, [3, 1.8, 0.7], 1.5), Snd.play('crunch', 1.2, 0.5);
      else if (Tn.t > 3.1) (Tn.st = 'free'), (Tn.cd = 0.1);
    } else if (Tn.st === 'ult') {
      [P, kp] = kalpa(dt, f);
    } else if (Tn.st === 'run') {
      /* it runs at him, straight through whatever stands there */
      /* bent forward, the blade held back, the other arm pumps */
      P = Mv.mix((Tn.lg ??= Mv.blank()), POS.lunge, POS.lunge, 0);
      P.tor[1] += 0.3 * (Tn.sw || 0);
      P.head[1] -= 0.24 * (Tn.sw || 0);
      P.uaL[0] += 0.9 * (Tn.sw || 0);
      P.uaR[0] -= 0.35 * (Tn.sw || 0);
      kp = 12;
      Tn.bob += (-1.6 - Tn.bob) * (1 - Math.exp(-dt * 8));
      const V = Math.min(150, 60 + Tn.t * 260);
      if (Tn.t < 0.9) Tn.d.lerp(f, 1 - Math.exp(-dt * 3.2)).normalize();
      Tn.p.addScaledVector(Tn.d, V * dt);
      Tn.p.y += (K.gnd(Tn.p.x, Tn.p.z) - Tn.p.y) * Math.min(1, dt * 9);
      Tn.v.copy(Tn.d).multiplyScalar(V);
      if ((Tn.stp -= dt) < 0) {
        Tn.stp = 0.055;
        for (let i = 0; i < 2; i++) tread(Tn.p.x + Tn.d.x * 7 + rn() * 7, Tn.p.y + rnd(1.5, 23), Tn.p.z + Tn.d.z * 7 + rn() * 7, 13, Tn.d.clone());
      }
      const g = Tn.gap(S.pos);
      if (g < 8 && !Hr.dead) (Tn.st = 'free'), (Tn.a = { k: 'combo', t: 0.18, s: 0, i: 0 }), (Tn.cd = 0.8);
      else if (Tn.t > 0.35 && D < 55 && up > 30) pounce(D, up, f);
      else if (Tn.t > 1.7 || City.cls(Tn.p.x, Tn.p.z) <= 0) (Tn.st = 'free'), (Tn.cd = 0.5);
    } else if (Tn.st === 'air') {
      /* a leap: where it comes down no street is left */
      P = Mv.seq((Tn.lg ??= Mv.blank()), 0.5 - clamp(Tn.v.y / 120, -0.5, 0.5), [0, POS.push, 0.16, POS.push, 0.4, POS.up, 0.64, POS.raise, 1, POS.drop]);
      Tn.v.y -= (Tn.qk ? (Tn.v.y > 0 ? 62 : 150) : 62) * dt;
      if (Tn.qk) {
        /* it hangs over him and follows him till the last moment; the street below shows where it will strike */
        const g0 = K.gnd(Tn.p.x, Tn.p.z),
          h = Tn.p.y - g0;
        if (Tn.v.y > -120) {
          a.set(tp.x + tv.x * 0.3 - Tn.p.x, 0, tp.z + tv.z * 0.3 - Tn.p.z).multiplyScalar(1.7).clampLength(0, 130);
          Tn.v.x += (a.x - Tn.v.x) * (1 - Math.exp(-dt * 4));
          Tn.v.z += (a.z - Tn.v.z) * (1 - Math.exp(-dt * 4));
        } else (Tn.v.x *= Math.exp(-dt * 6)), (Tn.v.z *= Math.exp(-dt * 6));
        if (Tn.v.y < 40 && (Tn.ug = (Tn.ug || 0) - dt) < 0) {
          Tn.ug = 0.05;
          const r = 70;
          for (let i = 0; i < 12; i++) {
            const e = (i / 12) * TAU + G.t;
            gold(V3(Tn.p.x + Math.cos(e) * r, g0 + 2.5, Tn.p.z + Math.sin(e) * r), V3(Math.cos(e), 0, Math.sin(e)), V3(-Math.sin(e), 0, Math.cos(e)), 19, 1.6, 0.07, 0);
          }
          if (h > 30) gold(V3(Tn.p.x, g0 + h / 2, Tn.p.z), V3(1, 0, 0), UP.clone(), h / 2, 0.7, 0.07, 0);
        }
      }
      if (Tn.from && Math.hypot(Tn.p.x - Tn.from.x, Tn.p.z - Tn.from.z) > Tn.far) (Tn.v.x *= Math.exp(-dt * 5)), (Tn.v.z *= Math.exp(-dt * 5));
      Tn.p.addScaledVector(Tn.v, dt);
      if ((Tn.stp -= dt) < 0) (Tn.stp = 0.07), tread(Tn.p.x + rn() * 6, Tn.p.y + rnd(1, 22), Tn.p.z + rn() * 6, 13, f);
      if (Tn.pn && !Hr.dead && Tn.gap(S.pos) < 7) {
        /* it has come up to him */
        Tn.pn = 0;
        Tn.v.multiplyScalar(0.35);
        cutArm(D, up);
      }
      const g = K.gnd(Tn.p.x, Tn.p.z);
      if (Tn.p.y <= g && Tn.v.y < 0) {
        Tn.pn = 0;
        Tn.p.y = g;
        Tn.st = 'free';
        Tn.cd = 1;
        Tn.ld = 0;
        foot(1);
        T1.copy(Tn.p).setY(g + 1);
        K.wave(T1, 160, 0.7, [2.8, 1.8, 0.8], 1.7);
        ruin(T1.clone(), 80, 5);
        if (Tn.qk) (Tn.qk = 0), quake(T1.clone());
        if (D < 75 && up < 34) strike2(1.1 * ss(80, 14, D) + 0.35, 140);
        /* what flies near it as it comes down is swept away */
      }
    } else {
      const A = Tn.a;
      if (!A) Tn.bt = Tn.tx = Tn.tz = 0;
      Tn.bob += ((Tn.bt || 0) - Tn.bob) * (1 - Math.exp(-dt * (A && !A.s ? 13 : 7)));
      if (!A) {
        const go = D > 22 ? clamp((D - 16) * 1.1, 8, 58) : 0;
        Tn.v.lerp(T0.copy(f).multiplyScalar(go), 1 - Math.exp(-dt * 3));
        Tn.p.x += Tn.v.x * dt;
        Tn.p.z += Tn.v.z * dt;
        if (City.cls(Tn.p.x, Tn.p.z) <= 0) (Tn.p.x -= Tn.v.x * dt), (Tn.p.z -= Tn.v.z * dt);
        Tn.p.y += (K.gnd(Tn.p.x, Tn.p.z) - Tn.p.y) * Math.min(1, dt * 5);
        const V = Math.hypot(Tn.v.x, Tn.v.z);
        const s1 = Tn.sw || 0,
          k = Math.min(1.35, V / 14);
        WK.tor[0] = -0.05 - 0.3 * ss(14, 50, V);
        WK.tor[2] = 0.05 * s1 * k;
        WK.head[0] = 0.12 + 0.25 * ss(14, 50, V);
        WK.thR[0] = 0.12 + 0.62 * s1 * k;
        WK.thL[0] = 0.12 - 0.62 * s1 * k;
        WK.uaR[0] = 0.12 - 0.5 * s1 * k;
        WK.uaL[0] = 0.12 + 0.5 * s1 * k;
        WK.tor[1] = 0.26 * s1 * k;
        WK.head[1] = -0.2 * s1 * k;
        WK.faR[0] = 0.5 + 0.35 * Math.max(0, -s1) * k;
        WK.faL[0] = 0.5 + 0.35 * Math.max(0, s1) * k;
        {
          /* waiting it does not turn to stone: it breathes, shifts its weight from one foot to the other, and the blade comes up and sinks again */
          const id = 1 - ss(2, 11, V),
            t = G.t,
            br = Math.sin(t * 1.25),
            sh = Math.sin(t * 0.55),
            u = ss(-0.2, 0.9, Math.sin(t * 0.8 + 1));
          WK.tor[0] += id * (0.055 * br - 0.1);
          WK.tor[1] += id * 0.17 * sh;
          WK.tor[2] += id * 0.05 * sh;
          WK.head[0] += id * (0.1 - 0.05 * br);
          WK.head[1] -= id * (0.15 * sh - 0.07 * Math.sin(t * 0.9));
          WK.uaR[0] += id * (0.5 * u + 0.05 * br);
          WK.uaR[2] = 0.32 + id * (0.22 * u + 0.05 * br);
          WK.faR[0] += id * 0.35 * u;
          WK.uaL[0] += id * (0.2 - 0.12 * sh);
          WK.uaL[2] = -0.32 - id * (0.12 + 0.06 * br);
          WK.faL[0] += id * (0.45 + 0.2 * Math.sin(t * 0.8 - 1));
          Tn.bt = id * (-0.75 + 0.3 * br);
          Tn.tz = id * 0.028 * sh;
        }
        P = WK;
        kp = 14;
        if (Tn.ld < 0.95) {
          /* come down from a leap: the blade goes on into the ground with all the weight, then it gets up */
          const u = 1 - ss(0.35, 0.95, (Tn.ld += dt));
          P = Mv.seq((Tn.lg ??= Mv.blank()), Tn.ld, [0, POS.smash, 0.34, POS.smash, 0.95, WK]);
          kp = 16 - 6 * ss(0.1, 0.4, Tn.ld);
          Tn.bt -= 3.6 * u;
        }
        if (V > 3 && (Tn.stp -= dt) < 0) {
          Tn.stp = 0.1;
          for (let i = 0; i < 2; i++) tread(Tn.p.x + f.x * 5 + rn() * 7, Tn.p.y + rnd(1.5, 22), Tn.p.z + f.z * 5 + rn() * 7, 11, f.clone());
        }
        if (!Hr.dead && (Tn.cd -= dt) <= 0) {
          const L = [];
          /* it needs no spells: it runs, leaps, cuts, takes hold and throws. Only when it has learnt something does the cut itself fly */
          if (up > 32) L.push('pounce', 'pounce', 'pounce', 'toss', 'toss');
          else if (D > 40) L.push('run', 'run', 'run', 'pounce', 'toss');
          if (D > 130) L.push('leap');
          if (D < 45 && up < 34) L.push('combo', 'combo', 'combo', 'grab', 'grab');
          if (Tn.no.length) L.push('swipe', 'swipe');
          if (Tn.no.length > 1) L.push('swipe');
          if (up < 34 && D < 90) L.push('stomp');
          /* five more of its own: a turn with the long blade, a roar, the flying wheel, thorns of stone, three lumps one after the other */
          if (D < 75) L.push('sweep', 'sweep');
          if (D < 170 && since('roar', 11)) L.push('roar', 'roar');
          if (D > 28 && D < 330 && !Tn.wh) L.push('wheel', 'wheel');
          if (D < 340 && since('spikes', 7)) L.push('spikes', 'spikes');
          if (D > 45 && lump.every((o) => !o.on)) L.push('volley', 'volley');
          let k1 = L[(Math.random() * L.length) | 0];
          if (k1 === Tn.last) k1 = L[(Math.random() * L.length) | 0];
          /* two great ones, and the last thing it has */
          if (Tn.hp < 62 && since('kalpa', 50) && D < 420) k1 = 'kalpa';
          else if (since('quake', 30) && D < 330 && Math.random() < 0.4) k1 = 'quake';
          else if (since('arms', 21) && D < 280 && Math.random() < 0.4) k1 = 'arms';
          Tn.tm[k1] = G.t;
          Tn.last = k1;
          Tn.a = { k: k1, t: 0, s: 0, i: 0 };
          Tn.gl = 1.2;
          if (k1 === 'toss') {
            /* the left hand goes into the ground and comes out with a piece of it */
            const o = lump.find((o) => !o.on);
            if (o) {
              Object.assign(o, { on: 1, by: 0, vq: 0, t: -0.95, r: 4.2 });
              o.v.set(0, 0, 0);
              o.m.visible = true;
              o.m.scale.setScalar(o.r);
              T1.set(Tn.p.x + f.x * 6, Tn.g, Tn.p.z + f.z * 6);
              T1.y = K.gnd(T1.x, T1.z);
              Gd.crater(T1.clone(), 7, 2);
              Gt.burst('stone', T1, V3(0, 16, 0), 90, 14, { r: 4 });
            } else Tn.a.k = 'pounce';
          }
          if (k1 === 'volley') {
            let i = 0;
            for (const o of lump) {
              Object.assign(o, { on: 1, by: 0, vq: 1, t: -0.95 - 0.42 * i++, r: 3.4 });
              o.v.set(0, 0, 0);
              o.m.visible = false;
              o.m.scale.setScalar(o.r);
            }
            T1.set(Tn.p.x + f.x * 6, 0, Tn.p.z + f.z * 6);
            T1.y = K.gnd(T1.x, T1.z);
            Gd.crater(T1.clone(), 9, 2.4);
            Gt.burst('stone', T1, V3(0, 18, 0), 120, 16, { r: 5 });
          }
          if (k1 === 'kalpa') (Tn.a = null), (Tn.st = 'ult'), (Tn.t = 0), (Tn.us = 0), (Tn.ui = -1), (Tn.ug = 0), (Tn.ud ??= V3()).copy(f);
          Snd.at?.('tear', Bo.p, G.cam.position, 1, 0.4);
        }
      } else {
        A.t += dt;
        kp = 9;
        const w = { swipe: 0.7, toss: 0.95, leap: 0.6, combo: 0.42, stomp: 0.85, run: 0.4, pounce: 0.42, grab: 0.4, sweep: 0.55, roar: 0.8, wheel: 0.5, spikes: 0.62, volley: 0.95, quake: 0.95, arms: 0.3 }[A.k] * (Tn.hp < 50 ? 0.82 : 1);
{
          const g = Mv.great(A, w, POS);
          P = g.P;
          kp = g.k;
          Tn.bt = g.bob;
          Tn.tx = g.lx;
          Tn.tz = g.lz;
        }
        /* while it cuts it keeps coming */
        if (A.k === 'combo' || A.k === 'grab') {
          const go = clamp((D - 10) * 3, 0, 46);
          Tn.p.x += f.x * go * dt;
          Tn.p.z += f.z * go * dt;
          Tn.p.y += (K.gnd(Tn.p.x, Tn.p.z) - Tn.p.y) * Math.min(1, dt * 6);
        }
        if (!A.s) Tn.gl = Math.max(Tn.gl, 0.8);
        if (!A.s && A.t > w) {
          A.s = 1;
          A.t = 0;
          if (A.k === 'swipe') {
            at('faR', T0);
            a.copy(tp).addScaledVector(tv, 0.22).sub(T0).normalize();
            blade(T0.clone(), a.clone(), rnd(-0.5, 0.5) + (Math.random() < 0.35 ? Math.PI / 2 : 0), 34, 185).m.material.uniforms.uG.value = 1;
            Snd.at?.('tear', T0, G.cam.position, 1.3, 1.1);
            for (let i = 0; i < 4; i++) tread(Tn.p.x + f.x * (8 + 4 * i) + rn() * 9, Tn.p.y + rnd(5, 22), Tn.p.z + f.z * (8 + 4 * i) + rn() * 9, 13, f.clone());
          } else if (A.k === 'run') {
            (Tn.d ??= V3()).copy(f);
            Tn.st = 'run';
            Tn.t = Tn.stp = 0;
            Tn.a = null;
            foot(1);
          } else if (A.k === 'pounce') pounce(D, up, f);
          else if (A.k === 'grab') {
            if (Tn.gap(S.pos) < 9 && !Hr.dead && Tn.pass()) seize();
          } else if (A.k === 'stomp') {
            Tn.sid = 1;
            foot(1);
            for (const e of [-0.7, -0.25, 0.25, 0.7]) rift(Tn.p, f.clone().applyAxisAngle(UP, e));
          } else if (A.k === 'leap') {
            const T = clamp(0.9 + D / 210, 1.1, 2.2),
              L = Math.min(D - 6, 330);
            Tn.v.set((f.x * L) / T, 31 * T, (f.z * L) / T);
            Tn.st = 'air';
            Tn.from = null;
            Tn.a = null;
            foot(1);
          } else if (A.k === 'combo') cutArm(D, up);
          else if (A.k === 'sweep') {
            /* round once with the long blade: a ring of edges runs out from it, and a second one the other way up */
            const y = Tn.p.y + clamp(up, 3, 24);
            for (const r of [0, 1])
              later(r * 0.24, () => {
                if (!Tn.up() || Hr.dead) return;
                for (let i = 0; i < 9; i++) {
                  const e = ((i + 0.5 * r) / 9) * TAU,
                    n = V3(Math.cos(e), 0, Math.sin(e));
                  gbl(Tn.p.clone().setY(y + (r ? 5 : -2)).addScaledVector(n, 9), n, r ? 0.22 : -0.16, 11, 165, 0, 1);
                }
                for (let i = 0; i < 5; i++) tread(Tn.p.x + rn() * 44, y + rn() * 8, Tn.p.z + rn() * 44, 12, f.clone());
                Snd.at?.('tear', Tn.p, G.cam.position, 1.4, 0.7 + 0.2 * r);
              });
          } else if (A.k === 'roar') {
            /* a roar: one sees it in the air. Whoever stands before it is blown away and loses what he was about to do */
            T1.copy(Tn.p).setY(Tn.p.y + 21);
            const p0 = T1.clone(),
              n = tp.clone().sub(p0).normalize();
            for (let i = 0; i < 5; i++) later(i * 0.09, () => K.wave(p0.clone().addScaledVector(n, 8 + i * 14), 46 + 26 * i, 0.5, [3.2, 1.8, 0.6], 1.7));
            for (let i = 0; i < 70; i++) a.copy(n).add(V3(rn() * 0.9, rn() * 0.9, rn() * 0.9)).normalize(), Fx.emit({ p: p0.clone(), v: a.clone().multiplyScalar(rnd(90, 260)), s: 0.07, type: 2, life: 0.6, a: 1.7, c: [2.4, 1.3, 0.4], drag: 1, streak: 0.05 });
            for (const [n1, v1, e1] of [['boom', 1.3, 0.28], ['tear', 1.4, 0.24], ['rubble', 0.9, 0.4]]) Snd.at?.(n1, p0, G.cam.position, v1, e1);
            Du.push(p0, 120, 60, 0.8);
            Gs.shock?.(Tn.p, 150);
            Cars.blast?.(p0, 60, 30);
            Bl.shake = Math.max(Bl.shake || 0, 1.8 * ss(320, 40, D));
            for (let i = 1; i < 5; i++) tread(Tn.p.x + f.x * i * 16 + rn() * 12, Tn.p.y + rnd(4, 22), Tn.p.z + f.z * i * 16 + rn() * 12, 14, f.clone());
            if (D < 170 && !Hr.dead && Tn.pass()) (Hr.act = null), Hr.v.addScaledVector(n, 230), sting(0.3, null);
          } else if (A.k === 'wheel') {
            at('faR', T0, -0.8);
            Tn.wh = { p: T0.clone(), v: tp.clone().addScaledVector(tv, 0.3).sub(T0).normalize().multiplyScalar(170), t: 0, h: 0, s: 0, w: 0, x: 0 };
            Snd.at?.('tear', T0, G.cam.position, 1.4, 0.6);
          } else if (A.k === 'spikes') {
            foot(1);
            for (let i = 0; i < 6; i++)
              later(i * 0.26, () => {
                if (!Tn.up() || Hr.dead) return;
                const x = tp.x + tv.x * 0.42 + rn() * 7,
                  z = tp.z + tv.z * 0.42 + rn() * 7,
                  g = K.gnd(x, z);
                gold(V3(x, g + 65, z), V3(1, 0, 0), UP.clone(), 65, 0.7, 0.5, 0);
                Gt.burst('stone', V3(x, g + 0.5, z), V3(0, 7, 0), 20, 6, { r: 4 });
                later(0.5, () => {
                  /* stone that shoots up out of the ground as high as a tower */
                  const o = TH0.find((o) => o.t > 8) || TH0[0];
                  o.t = 0;
                  o.h = rnd(120, 150);
                  o.p.set(x, g - 1, z);
                  o.m.position.set(x, g - o.h, z);
                  o.m.scale.set(rnd(0.9, 1.25), o.h, rnd(0.9, 1.25));
                  o.m.rotation.set(rn() * 0.12, Math.random() * TAU, rn() * 0.12);
                  o.m.visible = true;
                  b.set(x, g + 1, z);
                  Gd.crater(b.clone(), 9, 3);
                  Gt.burst('chunk', b, V3(0, 62, 0), 60, 16, { r: 4, s: 1.3 });
                  Gt.burst('stone', b, V3(0, 70, 0), 130, 20, { r: 4 });
                  Ash.roll?.(x, z, 6, 6, 14, 0.8);
                  tread(x, g + 6, z, 13, UP);
                  Snd.at?.('boom', b, G.cam.position, 1.1, 0.7);
                  Snd.at?.('crunch', b, G.cam.position, 1, 0.5);
                  if (Math.hypot(S.pos.x - x, S.pos.z - z) < 10 && S.pos.y < g + 152 && !Hr.dead && Tn.pass()) sting(0.62, null), (Hr.v.y += 110);
                });
              });
          } else if (A.k === 'quake') {
            /* up out of sight, and down on the place where he is */
            Tn.v.set(0, 168, 0);
            Tn.st = 'air';
            Tn.from = null;
            Tn.qk = 1;
            Tn.pn = 0;
            Tn.a = null;
            foot(1);
            K.wave(T1.copy(Tn.p).setY(Tn.p.y + 2), 190, 0.7, [3.2, 1.8, 0.6], 2);
          } else if (A.k === 'arms') {
            /* a thousand arms: two edges with every cut, from all over its body, without a pause */
            for (let i = 0; i < 2; i++) {
              const s1 = rnd(-1, 1),
                o = V3(Tn.p.x + f.x * 6 - f.z * 17 * s1, Tn.p.y + rnd(5, 27), Tn.p.z + f.z * 6 + f.x * 17 * s1);
              gbl(o, a.copy(tp).addScaledVector(tv, Math.min(0.5, D / 420)).sub(o).normalize().clone(), rnd(-1.5, 1.5), 21, 235, 0, 1);
            }
            Snd.at?.('tear', Tn.p, G.cam.position, 1, 0.9 + 0.04 * A.i);
          }
          if (Tn.a) Tn.cd = rnd(0.7, 1.5) * (Tn.hp < 50 ? 0.7 : 1);
        } else if (A.s && A.k === 'arms' && A.t > 0.07 && A.i < 13 && !Hr.dead) (A.i++), (A.s = 0), (A.t = 0.19);
        else if (A.s && A.k === 'combo' && A.t > 0.2 && A.i < 2 && !Hr.dead) (A.i++), (A.s = 0), (A.t = 0.16);
        else if (A.s && A.t > 0.45) Tn.a = null;
      }
    }
    tshow(dt, P, kp);
  };
  const strike2 = (n, push) => {
    if (!Tn.pass()) return;
    a.copy(S.pos).sub(Tn.p).setY(0).normalize();
    const q = Bo.p.clone();
    Bo.p.copy(S.pos).addScaledVector(a, -3);
    strike(n, push);
    Bo.p.copy(q);
  };
  const duo = (dt) => {
    const U = Tn.duo;
    U.t += dt;
    if (Hr.dead || !Tn.up() || (Tn.st === 'knee' && U.s === 0)) return void (Tn.duo = null);
    if (U.s === 0) {
      at('faL', T1, -0.42);
      Bo.bp.lerp(T1, 1 - Math.exp(-dt * 9));
      Bo.glow = 1 + U.t;
      Tn.cd = 1;
      if (U.t < 0.98) return;
      U.s = 1;
      U.t = 0;
      U.n = tp.clone().addScaledVector(tv, 0.2).sub(Bo.bp);
      U.L = U.n.length() + 75;
      U.n.normalize();
      K.wave(Bo.bp, 90, 0.4, [4, 1.6, 0.6], 2);
      for (const [n1, v1, e1] of [['boom', 1.2, 0.9], ['tear', 1.2, 0.8]]) Snd.play(n1, v1, e1);
    }
    if (U.s === 1) {
      const V = 430;
      Bo.v.copy(U.n).multiplyScalar(V);
      for (let i = 0; i < 3; i++) {
        Bo.bp.addScaledVector(U.n, (V * dt) / 3);
        if (!U.b && Bo.bp.distanceTo(S.pos) < 8.5) (U.b = 1), Tn.pass() && (sting(0.8, null), slash(S.pos.clone(), 9), Hr.v.addScaledVector(U.n, 60));
      }
      Bo.p.copy(Bo.bp);
      Bo.glow = 2;
      U.l += V * dt;
      if ((U.h -= dt) < 0) {
        U.h = 0.03;
        mesh(Bo.bp.clone().addScaledVector(U.n, -14), V3().crossVectors(U.n, UP).normalize(), U.n.clone(), 18, 3.4, 0.3, 0);
        tread(Bo.bp.x, Bo.bp.y, Bo.bp.z, 12, U.n.clone());
      }
      if (U.l < U.L) return;
      U.s = 2;
      U.t = 0;
      U.i = 0;
      Bo.sub = { t: 0, z: '双绝', e: 'TWO AS ONE', last: 1 };
      if (Tn.st === 'free') Tn.a = { k: 'combo', t: 0, s: 0, i: 0 };
    }
    /* he from there, it from here: the edges meet in Zero */
    Bo.glow = 2;
    if (U.t > 0.34 + 0.42 * U.i && U.i < 3) {
      U.i++;
      const o1 = Tn.p.clone().setY(Tn.p.y + 16),
        r1 = rnd(0.3, 1.2);
      for (const [o, r] of [[Bo.bp.clone(), r1], [o1, -r1]]) {
        blade(o, tp.clone().addScaledVector(tv, 0.15).sub(o).normalize(), r, 46, 290, 0, 1)[U.i > 1 ? 'sm' : 'one'] = 1;
        K.wave(o, 70, 0.4, [4, 1.4, 0.6], 1.6);
      }
      later(0.3, () => K.wave(tp.clone(), 90, 0.35, [6, 3, 1.4], 2));
      Snd.play('tear', 1.2, 0.8 + 0.2 * U.i);
      Bl.shake = Math.max(Bl.shake || 0, 1.3);
    }
    if (U.t > 1.9) Tn.duo = null;
  };
  /* he himself meanwhile: above it all, arms spread, and now and then a blade from up there */
  const above = (dt) => {
    a.copy(S.pos).sub(Tn.p).setY(0);
    const l = a.length() || 1;
    T0.set(Tn.p.x - (a.x / l) * 34 + 9 * Math.sin(G.t * 0.5), Math.max(Tn.g + 46, City.top(Tn.p.x, Tn.p.z) + 12) + 3 * Math.sin(G.t * 0.9), Tn.p.z - (a.z / l) * 34 + 9 * Math.cos(G.t * 0.5));
    if (!Tn.duo) Bo.bp.lerp(T0, 1 - Math.exp(-dt * 1.6));
    Bo.p.copy(Bo.bp);
    Bo.v.set(0, 0, 0);
    /* the two of them together: it throws him, he goes through Zero like a comet, and then both cut from two sides at once */
    if (!Tn.duo && Tn.st === 'free' && !Tn.a && !Hr.dead && since('duo', 23) && Tn.hp < 90 && l < 260 && l > 14) (Tn.tm.duo = G.t), (Tn.duo = { t: 0, s: 0, l: 0, h: 0 }), (Tn.a = { k: 'toss', t: 0, s: 0, i: 0 }), (Bo.sub = { t: 0, z: '修罗，抛我', e: 'Asura, throw me', last: 1 });
    if (Tn.duo) duo(dt);
    if (Math.random() < dt * 16) {
      /* a shield of light round him, fed by the great one */
      const e = rnd(0, TAU);
      c.set(Math.cos(e) * 2.4, rn() * 3.4, Math.sin(e) * 2.4).add(Bo.p);
      Fx.emit({ p: c.clone(), v: V3(0, 1, 0), s: 0.06, type: 2, life: 0.5, a: 1.6, c: [2, 1.2, 0.4], drag: 0, streak: 0.06 });
    }
    if (Tn.st !== 'die' && Tn.st !== 'in' && !Hr.dead && (Bo.cd -= dt) < 0) {
      Bo.cd = rnd(3.2, 5);
      a.copy(tp).addScaledVector(tv, 0.3).sub(Bo.p).normalize();
      blade(Bo.p.clone().addScaledVector(a, 3), a.clone(), rnd(-1.2, 1.2), 15, 190);
      Bo.glow = 1;
      Snd.at?.('tear', Bo.p, G.cam.position, 1, 2);
    }
    show(dt);
  };

  /* ================= every step ================= */
  const shell = (dt) => {
    const A = Bo.a,
      on = Bo.live && A?.k === 'rain';
    Bo.dk = clamp((Bo.dk || 0) + (on ? dt * 1.7 : -dt * 4), 0, 1);
    if (Bo.dk <= 0.01) return void (dome.visible = dome.userData.floor.visible = false);
    const R0 = RAIN * 1.08 * (1 - (1 - Bo.dk) ** 3);
    if (Bo.dm) Bo.dm.R = R0;
    {
      /* the seam between the two spaces runs across the whole sky, towards the one who loses */
      const u = dome.userData.u,
        c1 = G.cam,
        his = Hr.dom && Hr.dom.m !== dome && A?.vs ? (Bo.dm ? (Hr.dom.vs > 0 ? 45 - 175 * (1 - Hr.dom.vs / 1.3) : -999) : 150 - 105 * Math.min(1, A.t / 0.8)) : null,
        mine = Hr.dom && Hr.dom.m !== dome && Bo.dm?.vs > 0 ? -130 + 280 * (1 - Bo.dm.vs / 1.1) : null,
        k = his ?? mine;
      if (k === null) u.uSw.value = 0;
      else {
        if (!u.uSw.value) {
          a.copy(Bo.p).sub(c1.position).setY(0).normalize();
          b.set(1, 0, 0).applyQuaternion(c1.quaternion);
          u.uSp.value.copy(a).addScaledVector(b, a.dot(b) < 0 ? -1.3 : 1.3).add(V3(0, 0.25, 0)).normalize();
        }
        u.uSw.value = 1;
        u.uSo.value = u.uSp.value.dot(c1.position) + k;
      }
    }
    Hr.space(dome, on ? (dome.userData.c ??= V3()).copy(Bo.dm?.p || Bo.p) : dome.userData.c, R0, on ? Math.min(1, Bo.dk * 1.7) : Bo.dk * (1 + (1 - Bo.dk) * 3));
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
        ruin(b, Bo.rp ? 190 : 110, Bo.rp ? 16 : 5);
        Bo.st = 'free';
        Bo.live = 1;
        if (Hr.on) Hl.stage('「' + Bo.w.zh + '」落地');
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
    if (!Bo.rp && !Hr.dead && Hr.v.length() > 260 && Hr.act?.k !== 'punch' && G.t - (Bo.ram || -9) > 0.9 && Bo.st !== 'thrown' && Bo.st !== 'held' && Hr.act?.k !== 'seize' && Hr.act?.k !== 'jab' && Bo.a?.k !== 'rush' && Bo.gap(S.pos) < 6) {
      Bo.ram = G.t;
      a.copy(Hr.v).normalize();
      Bo.hurt(Hr.act?.k === 'dash' ? 20 : 12, a.clone(), 260);
      K.wave(Bo.p, 60, 0.4, [1.2, 1.1, 1], 1.3);
      K.boomS(1, 0.8);
      Bl.shake = Math.max(Bl.shake || 0, 1.2);
      Hr.v.multiplyScalar(0.55);
    }
    aim(dt);
    /* left alone for five seconds, his wounds close: up to the bar he is in, never a lost one */
    if (!Bo.rp && !Bo.lock && G.t - (Bo.lh || 0) > 5) {
      const top = Math.min(100, Math.ceil(Bo.hp / 25 - 1e-6) * 25);
      if (Bo.hp < top) {
        Bo.hp = Math.min(top, Bo.hp + dt * 1.3);
        if (Math.random() < dt * 14) Fx.emit({ p: Bo.p.clone().add(V3(rn() * 0.8, rn() * 1.6, rn() * 0.8)), v: V3(rn(), 3, rn()), s: 0.35, gs: 1.4, type: 0, life: 0.7, a: 0.3, c: [0.9, 0.86, 0.84], drag: 1 });
      }
    }
    if (Bo.sub && (Bo.sub.t += dt) > (Bo.sub.last ? 1.6 : 1.4)) Bo.sub = null;
    if (Tn.on) Tn.step(dt);
    else lumps(dt);
    if (Bo.lock) return above(dt), shots(dt), blades(dt);
    fight(dt);
    if (!Bo.live) return;
    if (!isFinite(Bo.p.x + Bo.p.y + Bo.p.z)) Bo.p.copy(S.pos).add(V3(40, 20, 0)), Bo.v.set(0, 0, 0), (Bo.st = 'free'), (Bo.a = null);
    /* and one does not lose him either */
    if (Bo.on === 2 && Bo.live && !(Tn.up() && Bo.lock) && Bo.st === 'free' && !Bo.a && !Hr.dead && Bo.p.distanceTo(S.pos) > 2600) {
      Bo.p.copy(S.F).setY(0).normalize().multiplyScalar(420).add(S.pos);
      Bo.p.y = Math.max(S.pos.y, K.gnd(Bo.p.x, Bo.p.z) + 12);
      Bo.v.set(0, 0, 0);
      K.wave(Bo.p, 60, 0.3, [3, 0.7, 0.5], 1.6);
    }
    shots(dt);
    blades(dt);
    show(dt);
  };

  /* ================= on the glass: his name when he comes, his strength while he lives ================= */
  Bo.draw = (g, W, H, cm, k, zh) => {
    const serif = zh ? '"Songti SC","STSong","SimSun","Noto Serif SC",serif' : 'Barlow,sans-serif',
      sans = 'Barlow,"Microsoft YaHei",sans-serif';
    if (Bo.on === 2 && Bo.live) {
      const w = Math.min(600 * k, W * 0.46),
        x = (W - w) / 2,
        y = 96 * k,
        T = Tn.on && Tn.st !== 'in' ? Tn : null,
        LK = Bo.lock,
        gap = 5 * k,
        sw = (w - 3 * gap) / 4,
        sl = 5 * k;
      /* a bar with slanting ends */
      const bar = (x0, y0, w0, h0, q, col) => {
        if (q <= 0) return;
        const w1 = w0 * q;
        g.beginPath();
        g.moveTo(x0 + sl * (h0 / (9 * k)), y0);
        g.lineTo(x0 + w1 + sl * (h0 / (9 * k)), y0);
        g.lineTo(x0 + w1, y0 + h0);
        g.lineTo(x0, y0 + h0);
        g.closePath();
        g.fillStyle = col;
        g.fill();
      };
      Bo.sh = Bo.sh === undefined || Bo.sh < Bo.hp ? Bo.hp : Bo.sh + (Bo.hp - Bo.sh) * 0.06;
      Bo.crk = Math.max(0, (Bo.crk || 0) - 0.03);
      g.save();
      g.shadowColor = 'rgba(0,0,0,.65)';
      g.shadowBlur = 7;
      g.textAlign = 'left';
      g.fillStyle = 'rgba(255,255,255,.96)';
      g.font = `900 ${Math.round(23 * k)}px ${serif}`;
      const nm = zh ? `「${Bo.w.zh}」` : Bo.w.en;
      g.fillText(nm, x - (zh ? 8 * k : 0), y - 10 * k);
      const nw = g.measureText(nm).width;
      g.font = `500 ${Math.round(12 * k)}px ${sans}`;
      g.fillStyle = 'rgba(255,255,255,.72)';
      g.fillText(LK ? (zh ? '先打倒修罗，才打得到他' : 'out of reach until Asura has fallen') : Bo.tf ? (zh ? '原身' : 'true form') : Bo.dm ? (zh ? '领域展开：打破墙壁才能出去' : 'domain: break the wall to get out') : '', x + nw + 2 * k, y - 11 * k);
      g.shadowBlur = 0;
      const col = Bo.ph > 2 ? ['#ff6a3c', '#ff2a2a'] : Bo.ph > 1 ? ['#ff6aa8', '#e8317c'] : ['#e98ad0', '#c9449c'],
        gr = g.createLinearGradient(0, y, 0, y + 9 * k);
      gr.addColorStop(0, col[0]);
      gr.addColorStop(1, col[1]);
      g.globalAlpha = LK ? 0.45 : 1;
      for (let i = 0; i < 4; i++) {
        const x0 = x + i * (sw + gap),
          q = clamp((Bo.hp - i * 25) / 25, 0, 1),
          q1 = clamp((Bo.sh - i * 25) / 25, 0, 1);
        bar(x0, y, sw, 9 * k, 1, 'rgba(8,10,16,.66)');
        bar(x0, y, sw, 9 * k, q1, 'rgba(255,240,235,.9)');
        bar(x0, y, sw, 9 * k, q, gr);
        if (Bo.crk > 0 && Bo.hp <= i * 25 + 0.01 && Bo.hp > (i - 1) * 25) bar(x0, y - 2 * k, sw, 13 * k, 1, `rgba(255,255,255,${0.85 * Bo.crk})`);
      }
      g.globalAlpha = 1;
      if (Bo.ph > 2 && !Bo.rp && (Bo.ar > 0 || Bo.ab > 0)) {
        /* the armour: a second bar under the first, as wide as all four; when it breaks it flies apart */
        const y1 = y + 15 * k,
          h1 = 7 * k,
          g1 = g.createLinearGradient(0, y1, 0, y1 + h1);
        g1.addColorStop(0, '#fff1c9');
        g1.addColorStop(0.5, '#d9a441');
        g1.addColorStop(1, '#8a5a18');
        Bo.as = Bo.as === undefined || Bo.as < Bo.ar ? Bo.ar : Bo.as + (Bo.ar - Bo.as) * 0.06;
        if (Bo.ar > 0) {
          bar(x, y1, w, h1, 1, 'rgba(8,10,16,.66)');
          bar(x, y1, w, h1, clamp(Bo.as, 0, 1), 'rgba(255,255,255,.9)');
          bar(x, y1, w, h1, clamp(Bo.ar, 0, 1), g1);
          g.fillStyle = 'rgba(8,10,16,.75)';
          for (let i = 1; i < 16; i++) if (i / 16 < Bo.ar) g.fillRect(x + (w * i) / 16, y1, 1.6 * k, h1);
          g.font = `600 ${Math.round(11.5 * k)}px ${sans}`;
          g.fillStyle = 'rgba(255,232,180,.95)';
          g.fillText(zh ? '护甲：先打碎它' : 'armour: break it first', x, y1 + h1 + 14 * k);
        } else {
          const q = 1 - Bo.ab;
          Bo.ab = Math.max(0, Bo.ab - 0.012);
          g.globalAlpha = Bo.ab;
          for (let i = 0; i < 16; i++) {
            g.save();
            g.translate(x + (w * (i + 0.5)) / 16 + (i - 7.5) * 16 * k * q, y1 + (30 + 40 * hashI(i, 3, 5)) * k * q * q);
            g.rotate((hashI(i, 4, 5) - 0.5) * 5 * q);
            g.fillStyle = g1;
            g.fillRect(-w / 34, -h1 / 2, w / 17, h1);
            g.restore();
          }
          g.globalAlpha = 1;
          g.textAlign = 'center';
          g.font = `900 ${Math.round((34 + 20 * (1 - ss(0, 0.2, q))) * k)}px ${serif}`;
          g.fillStyle = `rgba(255,226,160,${Math.min(1, Bo.ab * 2)})`;
          g.fillText(zh ? '破甲' : 'ARMOUR BROKEN', x + w / 2, y1 + 46 * k);
          g.textAlign = 'left';
        }
      }
      if (T) {
        /* the one that has to go first */
        const y1 = y + 40 * k,
          g1 = g.createLinearGradient(0, y1, 0, y1 + 12 * k);
        T.sh += (T.hp - T.sh) * 0.06;
        g1.addColorStop(0, '#ffd98a');
        g1.addColorStop(1, '#e08a1e');
        g.shadowBlur = 7;
        g.font = `900 ${Math.round(18 * k)}px ${serif}`;
        g.fillStyle = '#ffe9c4';
        g.fillText(zh ? '修罗' : 'ASURA', x, y1 - 7 * k);
        g.textAlign = 'right';
        g.font = `600 ${Math.round(12 * k)}px ${sans}`;
        g.fillStyle = T.nw > 0 ? '#fff' : 'rgba(255,225,170,.9)';
        if (T.no.length) g.fillText((zh ? '已适应：' : 'adapted to: ') + T.no.map((q) => (KIND[q] || [q, q])[zh ? 0 : 1]).join(zh ? '、' : ', '), x + w, y1 - 7 * k);
        g.shadowBlur = 0;
        bar(x, y1, w, 12 * k, 1, 'rgba(8,10,16,.66)');
        bar(x, y1, w, 12 * k, clamp(T.sh / 100, 0, 1), 'rgba(255,250,235,.9)');
        bar(x, y1, w, 12 * k, clamp(T.hp / 100, 0, 1), g1);
      }
      g.restore();
    }
    /* his words */
    const s0 = Bo.sub;
    if (s0) {
      const q = ss(0, 0.12, s0.t) * ss(s0.last ? 1.6 : 1.4, s0.last ? 1.1 : 1, s0.t),
        z = zh ? s0.z : s0.e;
      g.save();
      g.globalAlpha = q;
      g.textAlign = 'center';
      g.shadowColor = 'rgba(120,0,0,.9)';
      g.shadowBlur = 22 * k;
      g.fillStyle = s0.last ? '#ffd9cf' : '#fff';
      g.font = `900 ${Math.round((s0.last ? 74 : 46) * (1 + 0.18 * (1 - ss(0, 0.25, s0.t))) * k)}px ${serif}`;
      g.fillText(z, W / 2, H * 0.67);
      g.restore();
    }
    if (Bo.card > 0) {
      const t = 4.2 - Bo.card,
        q = ss(0, 0.35, t) * ss(0, 0.8, Bo.card),
        N = Bo.cn || (Bo.tf ? [Bo.w.zh, Bo.w.en, '原身', 'What he really is'] : [Bo.w.zh, Bo.w.en, ...Bo.w.sub]);
      g.save();
      g.globalAlpha = q;
      g.textAlign = 'center';
      g.shadowColor = 'rgba(0,0,0,.7)';
      g.shadowBlur = 18 * k;
      g.fillStyle = '#fff';
      g.font = `900 ${Math.round(((zh ? 128 : 104) + 26 * (1 - ss(0, 0.5, t))) * k)}px ${serif}`;
      g.fillText(zh ? `「${N[0]}」` : N[1], W / 2, H * 0.36);
      g.font = `500 ${Math.round(19 * k)}px ${sans}`;
      g.fillStyle = 'rgba(255,225,215,.95)';
      g.fillText(N[zh ? 2 : 3], W / 2, H * 0.36 + 46 * k);
      g.restore();
    } else Bo.cn = null;
    g.textAlign = 'left';
    /* where they are: one has to find them behind the houses as well */
    if (Bo.on === 2 && Bo.live && !Hr.dead) {
      const tag = (x, y, z, n, col, near) => {
        const D = Math.hypot(x - S.pos.x, y - S.pos.y, z - S.pos.z);
        if (D < near) return;
        b.set(x, y, z).project(cm);
        const bh = b.z > 1;
        let X = b.x * (bh ? -1 : 1),
          Y = b.y * (bh ? -1 : 1);
        const l = Math.max(Math.abs(X) / 0.9, Math.abs(Y) / 0.7),
          off = bh || l > 1;
        if (off) (X /= l || 1), (Y /= l || 1);
        const px = ((X + 1) / 2) * W,
          py = ((1 - Y) / 2) * H,
          s = 6.5 * k;
        g.save();
        g.shadowColor = 'rgba(0,0,0,.8)';
        g.shadowBlur = 5;
        g.fillStyle = col;
        g.translate(px, py);
        if (off) g.rotate(Math.atan2(-Y * H, X * W) - Math.PI / 2);
        g.beginPath();
        g.moveTo(-s, -s * 1.1);
        g.lineTo(0, -s * 0.5);
        g.lineTo(s, -s * 1.1);
        g.lineTo(0, s * 0.9);
        g.closePath();
        g.fill();
        if (off) g.rotate(Math.PI / 2 - Math.atan2(-Y * H, X * W));
        g.textAlign = X > 0.8 ? 'right' : X < -0.8 ? 'left' : 'center';
        g.fillStyle = 'rgba(255,255,255,.95)';
        g.font = `700 ${Math.round(13 * k)}px ${sans}`;
        g.fillText(n + '  ' + (D > 950 ? (D / 1000).toFixed(1) + ' km' : Math.round(D) + ' m'), 0, (off && Y > 0.5 ? 24 : -14) * k);
        g.restore();
      };
      if (Tn.on && Tn.st !== 'in' && Tn.st !== 'die') tag(Tn.p.x, Tn.p.y + 29, Tn.p.z, zh ? '修罗' : 'ASURA', '#ffb23e', 0);
      if (!(Bo.lock && Tn.on)) tag(Bo.p.x, Bo.p.y + 3.4, Bo.p.z, zh ? `「${Bo.w.zh}」` : Bo.w.en, '#ff3d6e', 34);
    }
  };
}
