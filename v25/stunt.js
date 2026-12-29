/* The fun of flying it: near misses, tricks and chains, a boost that they fill,
   and a street that notices when a jumbo passes just overhead. */
const Sk = { bo: 0, bst: 0.6, n: 0, mul: 1, sum: 0, t: 0, tot: 0, best: 0 };
{
  const tip = V3(),
    out = V3(),
    v1 = V3(),
    v2 = V3(),
    q1 = new THREE.Quaternion();
  let hurt = 0,
    pr = 0,
    near = null,
    both = 0,
    ra = 0,
    pa = 0,
    inv = 0,
    low = 0,
    und = 0,
    $b,
    lab,
    chn,
    bar,
    deck = null,
    zh = () => document.documentElement.lang !== 'en';
  const TX = {
    near: ['擦身而过', 'Near miss'],
    gap: ['穿过楼缝', 'Threaded the gap'],
    brg: ['钻桥', 'Under the bridge'],
    roll: ['桶滚', 'Barrel roll'],
    loop: ['筋斗', 'Loop'],
    inv: ['倒着飞', 'Inverted'],
    low: ['贴地飞行', 'Low pass'],
    gate: ['过门', 'Gate'],
  };
  Sk.reset = () => {
    Sk.bo = 0;
    Sk.bst = 0.6;
    Sk.mul = 1;
    Sk.sum = 0;
    Sk.t = 0;
    Sk.tot = 0;
    Sk.n = 0;
    near = null;
    ra = pa = inv = low = und = both = 0;
    if ($b) {
      $b.hidden = !0;
      lab.textContent = chn.textContent = '';
    }
  };
  const give = (k, p, x = '') => {
    if (Sk.t > 0) Sk.mul = Math.min(10, Sk.mul + 1);
    else {
      Sk.mul = 1;
      Sk.sum = 0;
    }
    p = Math.round(p / 10) * 10;
    Sk.sum += p * Sk.mul;
    Sk.t = 6;
    Sk.n++;
    Sk.last = k;
    Sk.bst = Math.min(1, Sk.bst + 0.16 + p * 0.0004);
    lab.textContent = TX[k][zh() ? 0 : 1] + (x ? ' ' + x : '') + '  +' + p;
    lab.style.animation = 'none';
    void lab.offsetWidth;
    lab.style.animation = '';
    Snd.tick?.(Math.min(10, Sk.mul));
  };
  Sk.give = give;
  const bank = () => {
    if (!Sk.sum) return;
    Sk.tot += Sk.sum;
    const b = +G.load('tk-chain', 0) || 0;
    Sk.best = Math.max(b, Sk.sum);
    if (Sk.sum > b) G.save('tk-chain', Sk.sum);
    Sk.sum = 0;
    Sk.mul = 1;
  };
  Sk.rows = () => {
    bank();
    return Sk.tot ? [[zh() ? '特技分' : 'Stunts', Sk.tot.toLocaleString()]] : [];
  };
  /* how far a wall is from a wing tip, looking outward */
  const side = (s) => {
    tip
      .set(s * 31, 0.6, 6)
      .applyQuaternion(S.q)
      .add(S.pos);
    out.copy(S.R).multiplyScalar(s);
    for (let d = 1; d < 46; d += 5) {
      v1.copy(tip).addScaledVector(out, d);
      if (City.hit(v1.x, v1.y, v1.z)) return d;
    }
    return 99;
  };
  const decks = () => {
    deck = new Map();
    for (const W of City.ways || [])
      W.p.forEach((p, i) => {
        if (W.y[i] < 30) return;
        const k = ((p[0] / 40) | 0) * 4096 + ((p[1] / 40) | 0);
        (deck.get(k) || deck.set(k, []).get(k)).push([p[0], p[1], W.y[i]]);
      });
  };
  const under = () => {
    if (!deck) decks();
    const a = (S.pos.x / 40) | 0,
      b = (S.pos.z / 40) | 0;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const p of deck.get((a + i) * 4096 + b + j) || [])
          if (Math.hypot(p[0] - S.pos.x, p[1] - S.pos.z) < 26 && p[2] > S.pos.y + 5 && p[2] < S.pos.y + 80) return !0;
    return !1;
  };
  Sk.step = (dt, K, on, D) => {
    if (!$b) return;
    const V = S.V;
    $b.hidden = !on || !S.alive || !!S.bad;
    {
      /* touching something ends the chain */ let n = 0;
      for (const p in Jet.parts) if (!Jet.parts[p].userData.on) n++;
      if (n > hurt) {
        near = null;
        Sk.mul = 1;
      }
      hurt = n;
    }
    if (!on || !S.alive || S.bad) {
      Sk.bo = 0;
      return;
    }
    /* boost: burns while shift is held, comes back slowly, faster with every trick */
    const go = S.gta && (K.e || K.Shift) && Sk.bst > 0.01 && !S.gnd ? 1 : 0;
    Sk.bo += (go - Sk.bo) * Math.min(1, dt * (go ? 5 : 2.5));
    if (go) {
      Sk.bst = Math.max(0, Sk.bst - dt * 0.17);
      S.thr = 1;
    } else Sk.bst = Math.min(1, Sk.bst + dt * 0.022);
    bar.style.transform = 'scaleX(' + Sk.bst.toFixed(3) + ')';
    bar.parentNode.classList.toggle('on', !!go);
    bar.parentNode.hidden = !S.gta;
    if (!S.gnd && V > 55) {
      pr -= dt;
      if (pr < 0) {
        pr = 0.06;
        const agl = D.ra;
        if (S.pos.y < 620) {
          const l = side(-1),
            r = side(1),
            m = Math.min(l, r);
          if (m < 30) {
            if (!near) near = { m: 99, t: 0, b: 0 };
            near.m = Math.min(near.m, m);
            near.t = 0;
            if (l < 46 && r < 46) near.b = 1;
            if (!near.w && m < 24) {
              near.w = 1;
              Snd.whoosh?.(clamp(1.25 - m / 40, 0.4, 1.1), l < r ? -0.7 : 0.7);
            }
          }
          if (under()) {
            if (!und) {
              und = 1;
              give('brg', 500);
              Snd.whoosh?.(1.1, 0);
            }
          } else und = 0;
        }
        if (near && (near.t += 0.06) > 0.3) {
          Sk.m = near.m;
          give(
            near.b ? 'gap' : 'near',
            (near.b ? 260 : 90) + ((30 - near.m) * 8 * V) / 120,
            Math.max(1, Math.round(near.m)) + (zh() ? ' 米' : ' m'),
          );
          near = null;
        }
        if (agl < 42 && V > 75 && S.vel.y > -14) {
          low += 0.06;
          if (low > 2) {
            low = 0;
            give('low', 120 + (42 - agl) * 3, Math.max(1, Math.round(agl)) + (zh() ? ' 米' : ' m'));
          }
        } else low = 0;
        if (S.U.y < -0.75) {
          inv += 0.06;
          if (inv > 2.2) {
            inv = 0;
            give('inv', 300);
          }
        } else inv = 0;
        if (agl < 95) street(agl);
      }
      const w = S.w;
      if (Math.abs(w.z) > 0.14) ra += w.z * dt;
      else ra *= Math.exp(-dt * 3);
      if (Math.abs(ra) > 5.9) {
        ra = 0;
        give('roll', 400);
      }
      if (Math.abs(w.x) > 0.06) pa += w.x * dt;
      else pa *= Math.exp(-dt * 2);
      if (Math.abs(pa) > 5.7) {
        pa = 0;
        give('loop', 600);
      }
    }
    if (Sk.t > 0 && (Sk.t -= dt) <= 0) bank();
    chn.textContent = Sk.sum ? Sk.sum.toLocaleString() + (Sk.mul > 1 ? '  ×' + Sk.mul : '') : '';
    if (!Sk.sum && Sk.t <= 0) lab.textContent = '';
  };
  /* ---------- the street below a low pass ---------- */
  let lf = 0;
  const street = (agl) => {
    const p = S.pos,
      k = 1 - agl / 95,
      wet = City.ground(p.x, p.z) < 1;
    if (wet) {
      if (agl < 30)
        for (let i = 0; i < 3; i++) {
          const s = (Math.random() - 0.5) * 50;
          v1.set(s, -3, 8 + Math.random() * 20)
            .applyQuaternion(S.q)
            .add(p);
          Fx.emit({
            p: V3(v1.x, 0.5, v1.z),
            v: V3(
              S.vel.x * 0.12 + (Math.random() - 0.5) * 9,
              3 + Math.random() * 7,
              S.vel.z * 0.12 + (Math.random() - 0.5) * 9,
            ),
            s: 1.6,
            gs: 7,
            type: 0,
            life: 1.6 + Math.random(),
            a: 0.38,
            c: [0.85, 0.9, 0.93],
            drag: 0.8,
            buoy: -7,
          });
        }
      return;
    }
    for (const c of Rf.cars) {
      if (c[4] > G.t) continue;
      const d = Math.hypot(c[0] - p.x, c[1] - p.z);
      if (d < 55 + 60 * k && Math.random() < 0.05 * k) {
        c[4] = G.t + 6 + Math.random() * 7;
        c[5] = 0;
      }
    }
    if ((lf -= 0.06) < 0 && agl < 70) {
      lf = 0.12;
      for (const t of Str.near?.() || []) {
        const dx = t[0] - p.x,
          dz = t[1] - p.z;
        if (dx * dx + dz * dz > 2400 || Math.random() < 0.6) continue;
        for (let i = 0; i < 4; i++)
          Sh.add(
            'leaf',
            {
              x: t[0] + (Math.random() - 0.5) * t[3] * 2,
              y: GY + t[2] * (0.5 + Math.random() * 0.5),
              z: t[1] + (Math.random() - 0.5) * t[3] * 2,
            },
            {
              x: S.vel.x * 0.09 + (Math.random() - 0.5) * 6,
              y: 1 + Math.random() * 4,
              z: S.vel.z * 0.09 + (Math.random() - 0.5) * 6,
            },
            { s: 0.8, w: 12, c: LF[(Math.random() * 3) | 0] },
          );
      }
    }
  };
  const LF = ['#4b6a1f', '#5f7d2a', '#b5721c'].map(COL);
  let al = 0;
  /* car alarms: lamps by the traffic code, the noise here */
  Sk.alarm = (dt) => {
    if ((al -= dt) > 0) return;
    al = 0.42;
    let n = null,
      d = 140;
    const c = G.cam.position;
    for (const q of Rf.cars)
      if (q[4] > G.t) {
        const e = Math.hypot(q[0] - c.x, q[1] - c.z, c.y - GY);
        if (e < d) {
          d = e;
          n = q;
        }
      }
    if (n) {
      n[5] = (n[5] || 0) + 1;
      Snd.horn?.(clamp(0.16 * (1 - d / 140), 0, 0.13), n[3] * 120, n[5] & 1);
    }
  };
  Sk.init = () => {
    $b = document.createElement('div');
    $b.id = 'sk';
    $b.hidden = !0;
    $b.innerHTML = '<b></b><span></span><i><u></u></i>';
    document.body.append($b);
    [lab, chn, bar] = [$b.children[0], $b.children[1], $b.querySelector('u')];
  };
}
