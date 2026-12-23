/* What a flight feels like near the ground. Rd.step: the seat, the noises, the spray and the blast on every take-off and landing.
   Rd.gate: from the stand to the runway, pushed back by the tug, engines started one by one, rolling out by itself while one looks round. */
const Rd = { on: 0, fov: 0, L: {} };
{
  const v0 = V3(),
    v1 = V3(),
    q0 = new THREE.Quaternion(),
    e0 = new THREE.Euler(0, 0, 0, 'YXZ');
  let ac = null,
    mas = null,
    nz = null,
    snd = null;
  const bus = () => {
    const b = Snd.bus?.();
    if (!b) return null;
    ac = b.ac;
    mas = b.mas;
    if (!nz) {
      const n = ac.sampleRate * 2.5,
        a = (nz = ac.createBuffer(1, n, ac.sampleRate)).getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        l = l * 0.35 + w * 0.65;
        a[i] = l;
      }
    }
    return ac;
  };
  /* a blow in the structure: low body, short crack */
  const knock = (v, f = 62, d = 0) => {
    if (!bus() || v < 0.01) return;
    const t = ac.currentTime + d,
      o = ac.createOscillator(),
      g = ac.createGain(),
      s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      h = ac.createGain();
    o.frequency.setValueAtTime(f * 1.9, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v * 0.9, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.42);
    o.connect(g).connect(mas);
    o.start(t);
    o.stop(t + 0.5);
    s.buffer = nz;
    b.type = 'bandpass';
    b.frequency.value = f * 13;
    b.Q.value = 0.8;
    h.gain.setValueAtTime(v * 0.5, t);
    h.gain.exponentialRampToValueAtTime(0.0004, t + 0.13);
    s.connect(b).connect(h).connect(mas);
    s.start(t, Math.random() * 2, 0.2);
  };
  /* lasting tones that follow a value: hydraulic pump, flap screws, rubble of the runway, crowd */
  const hum = (k, make) => (Rd.L[k] ??= make());
  const tone = (type, f, lp, q = 0.7) => {
    const o = type === 'n' ? ac.createBufferSource() : ac.createOscillator(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    if (type === 'n') {
      o.buffer = nz;
      o.loop = !0;
    } else {
      o.type = type;
      o.frequency.value = f;
    }
    b.type = type === 'n' ? 'bandpass' : 'lowpass';
    b.frequency.value = lp;
    b.Q.value = q;
    g.gain.value = 0;
    o.connect(b).connect(g).connect(mas);
    o.start();
    return { f: o.frequency, b: b.frequency, g: g.gain };
  };
  const to = (p, v, t = 0.08) => p?.setTargetAtTime(v, ac.currentTime, t);
  /* hands clapping, each its own; n how many, v how loud */
  const clap = (n, v) => {
    if (!bus()) return;
    for (let i = 0; i < n; i++) {
      const p = 0.19 + Math.random() * 0.09,
        s0 = Math.random() * 1.2,
        l = 2.4 + Math.random() * 3,
        f = 900 + Math.random() * 1500,
        a = (0.25 + Math.random()) * v * 0.055;
      const b = ac.createBiquadFilter(),
        pn = ac.createStereoPanner();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = 1.1;
      pn.pan.value = Math.random() * 1.6 - 0.8;
      b.connect(pn).connect(mas);
      for (let t = s0; t < s0 + l; t += p * (0.92 + Math.random() * 0.16)) {
        const s = ac.createBufferSource(),
          g = ac.createGain(),
          T = ac.currentTime + t,
          e = a * Math.min(1, (t - s0) * 2 + 0.3) * Math.min(1, (s0 + l - t) * 1.2);
        s.buffer = nz;
        g.gain.setValueAtTime(e, T);
        g.gain.exponentialRampToValueAtTime(0.0002, T + 0.035);
        s.connect(g).connect(b);
        s.start(T, Math.random() * 2, 0.04);
      }
    }
  };
  let gr = 1,
    fl = 0,
    gT = 0,
    rat = 0,
    jn = 0,
    was = 0,
    cl = 0,
    sp = 0,
    bl = 0,
    rvv = 0,
    lift = 0;
  Rd.reset = () => {
    gr = S.gear;
    fl = S.flap;
    Rd.fov = gT = rat = jn = cl = sp = bl = rvv = lift = 0;
    was = S.gnd;
    Rd.on = 0;
    Rd.w = null;
    if (ac) for (const k in Rd.L) to(Rd.L[k].g, 0, 0.02);
  };
  const at = (x, y, z) => v0.set(x, y, z).applyQuaternion(S.q).add(S.pos);
  const puff = (p, vx, vy, vz, s, gs, life, a, c = 0.8, drag = 1.2) =>
    Fx.emit({ p: p.clone(), v: V3(vx, vy, vz), s, gs, type: 0, life, a, c: [c, c, c + 0.03], drag });
  Rd.step = (dt, inn, live) => {
    const V = S.V,
      on = live && S.alive;
    if (!bus()) return;
    const cam = G.cam.position.distanceTo(S.pos),
      near = inn ? 1 : clamp(70 / (cam + 40), 0, 0.8);
    if (!on || dt <= 0) {
      for (const k in Rd.L) to(Rd.L[k].g, 0, 0.03);
      Rd.fov *= Math.exp(-dt * 4);
      if (!S.alive) was = 0;
      return;
    }
    /* ---- on the runway: the faster, the harder everything shakes; then the wheels leave and it is suddenly quiet ---- */
    const run = S.gnd ? clamp(V / 78, 0, 1.15) : 0,
      n1 = Jet.eng.reduce((a, e) => a + e.n1, 0) / 4;
    {
      const h = hum('seat', () => tone('n', 0, 95, 0.9)),
        r = hum('rattle', () => tone('n', 0, 2300, 2.4));
      const beat = 0.75 + 0.25 * Math.sin(G.t * (9 + V * 0.35)) * Math.sin(G.t * 3.1);
      to(h.g, near * run * run * 0.75 * beat, 0.05);
      to(h.b, 60 + V * 1.1);
      to(r.g, inn ? run * run * 0.022 * beat + Math.max(0, n1 - 0.8) * (S.gnd ? 0.03 : 0.012) : 0, 0.05);
      Rd.fov += (((inn ? 7 : 5) * clamp((V - 8) / 70, 0, 1) * (S.gnd ? 1 : Math.max(0, 1 - (S.pos.y - GY - 6) / 160))) - Rd.fov) * (1 - Math.exp(-dt * 1.6));
    }
    if (inn && run > 0.25) {
      rat -= dt * run * run * 5;
      if (rat < 0) {
        rat = 0.3 + Math.random();
        Snd.clink?.(0.12 + 0.3 * run * Math.random());
      }
    }
    if (was && !S.gnd && V > 55) {
      /* off: the struts fall out to their stops */
      knock(0.35 * near, 46, 0.12);
      knock(0.22 * near, 58, 0.3);
      lift = 1;
    }
    if (!was && S.gnd) cl = S.down ? 5.2 : 0;
    was = S.gnd;
    /* ---- wheels up and down: valve, pump, doors, legs against the locks ---- */
    {
      const d = S.gear - gr,
        mv = Math.abs(d) > 1e-6,
        up = S.gearSet < 0.5,
        k = 1 - S.gear;
      gT = mv ? Math.min(1, gT + dt * 3) : Math.max(0, gT - dt * 4);
      const p = hum('pump', () => tone('sawtooth', 168, 620)),
        p2 = hum('pump2', () => tone('triangle', 505, 1500)),
        a = hum('bay', () => tone('n', 0, 240, 0.6)),
        open = clamp(Math.min(S.gear, k) * 7, 0, 1);
      to(p.g, gT * (inn ? 0.034 : 0.012 * near));
      to(p.f, 150 + 26 * Math.sin(k * 5) + (mv ? 22 : 0));
      to(p2.g, gT * (inn ? 0.012 : 0.004 * near));
      to(p2.f, 480 + 70 * k);
      to(a.g, (open * 0.5 + S.gear * 0.12) * near * clamp(V / 110, 0, 1.3) ** 2, 0.15);
      if (mv)
        for (const [m, v, f] of [[0.05, 0.42, 58], [0.2, 0.3, 70], [0.78, 0.5, 44], [0.86, 0.55, 40], [0.985, 0.6, 52]]) {
          const m0 = up ? 1 - m : m;
          if ((gr - m0) * (S.gear - m0) < 0) {
            knock(v * near * (inn ? 1 : 1.3), f);
            Bl.shake = Math.max(Bl.shake || 0, v * 0.22);
          }
        }
      gr = S.gear;
    }
    /* flap screws: a long whine under the floor */
    {
      const mv = Math.abs(S.flap - fl) > 1e-6,
        h = hum('flap', () => tone('sawtooth', 210, 900));
      to(h.g, mv && inn ? 0.02 : mv ? 0.006 * near : 0, 0.12);
      to(h.f, 196 + 40 * S.flap);
      fl = S.flap;
    }
    /* ---- reversers: sleeves back, a wall of noise, spray and dust rolled forward ---- */
    {
      const h = hum('rev', () => tone('n', 0, 310, 0.55)),
        r = S.rev > 0.3 ? S.rev * clamp((n1 - 0.3) * 2, 0.15, 1) : 0;
      if (S.rev > 0.35 && rvv < 0.35) {
        knock(0.4 * near, 66);
        knock(0.3 * near, 74, 0.09);
      }
      rvv = S.rev;
      to(h.g, r * near * 1.05, 0.12);
      to(h.b, 230 + 160 * r);
      if (r > 0.1) {
        Bl.shake = Math.max(Bl.shake || 0, r * 0.16);
        bl += dt * r * (Rn.on ? 70 : 26);
        while (bl > 1) {
          bl--;
          const e = Jet.eng[(Math.random() * 4) | 0],
            s = Math.random() < 0.5 ? -1 : 1,
            p = at(e.x + s * 1.6, e.y - 0.8, e.z - 1),
            k = 0.35 + Math.random() * 0.5;
          p.y = Math.max(GY + 0.4, p.y);
          puff(p, S.vel.x * (1 + k * 0.35) + s * S.R.x * 9, 1.5 + Math.random() * 3, S.vel.z * (1 + k * 0.35) + s * S.R.z * 9, 1.1, 9, 1.1 + Math.random() * 0.9, Rn.on ? 0.3 : 0.1, Rn.on ? 0.8 : 0.74, 1.7);
        }
      }
    }
    /* ---- wet runway: every bogie throws up a fan of water ---- */
    if (S.gnd && Rn.on && V > 12) {
      sp += dt * clamp(V / 60, 0, 1.2) * (G.level > 1 ? 150 : 90);
      while (sp > 1) {
        sp--;
        const k = (Math.random() * 5) | 0,
          x = [0, -1.9, 1.9, -5.5, 5.5][k],
          s = Math.random() < 0.5 ? -1 : 1,
          p = at(x + s * 0.8, -5.7, k ? 2.5 : -24.4);
        p.y = GY + 0.2;
        const u = 0.35 + Math.random() * 0.45,
          sd = s * (3 + Math.random() * 11);
        puff(p, S.vel.x * u + S.R.x * sd, 2.5 + Math.random() * 7 * clamp(V / 70, 0.3, 1), S.vel.z * u + S.R.z * sd, 0.5, 6.5, 0.7 + Math.random() * 0.8, 0.34, 0.84, 1.5);
      }
    }
    /* full thrust standing or rolling slowly: the air behind the engines picks up what lies there */
    if (S.gnd && n1 > 0.72 && V < 45 && S.rev < 0.1) {
      jn += dt * (n1 - 0.6) * 60 * (1 - V / 50);
      while (jn > 1) {
        jn--;
        const e = Jet.eng[(Math.random() * 4) | 0],
          b = 28 + Math.random() * 40,
          p = at(e.x + (Math.random() - 0.5) * 5, 0, e.z + b);
        p.y = GY + 0.4;
        puff(p, -S.F.x * (24 + Math.random() * 22), 0.8 + Math.random() * 2, -S.F.z * (24 + Math.random() * 22), 1.4, 8, 1.3 + Math.random(), Rn.on ? 0.24 : 0.07, 0.76, 0.9);
      }
    }
    /* a landing that went well: they clap */
    if (cl > 0 && (cl -= dt) <= 0 && S.down && S.gnd) {
      const g = S.down.fpm;
      if (g < 430) {
        clap(g < 200 ? 34 : 18, (inn ? 1 : 0) * (g < 200 ? 1 : 0.7));
      }
    }
    lift = Math.max(0, lift - dt * 0.4);
  };
  /* ================= from the stand to the runway ================= */
  /* airports in the order of Ax.all: which runway one leaves from */
  Rd.DEP = { HND: '34R', LAX: '25R', YYZ: '23' };
  Rd.ARR = { HND: '16L', LAX: '24R', YYZ: '24R' };
  Rd.BACK = { HND: '22', LAX: '24R', YYZ: '24R' };
  const P0 = {},
    P1 = {};
  const put = (nx, nz, h, pit = 0) => {
    /* the nose wheel stands at nx, nz */
    const a = h * DEG,
      fx = Math.sin(a),
      fz = -Math.cos(a);
    S.pos.set(nx - fx * 25.2, GY + 5.74, nz - fz * 25.2);
    S.q.setFromEuler(e0.set(pit, -a, 0));
    S.basis();
  };
  Rd.can = (n) => !!(Ax.taxi?.push?.[n] && Ax.taxi?.out?.[n] && Ax.hold[n]);
  /* n: name of the runway, g: rw() of it */
  Rd.gate = (n, g) => {
    if (!Rd.can(n)) return !1;
    const T = Ax.taxi,
      h = Ax.hold[n];
    Rd.w = { n, g, push: T.push[n], out: T.out[n], h };
    Rd.on = 1;
    Rd.t = 0;
    Rd.s = 0;
    Rd.v = 0;
    Rd.k = 'board';
    const p = Ax.at(Rd.w.push, 0, P0);
    put(p.x, p.z, Rd.w.push.h);
    S.V = 0;
    S.vel.set(0, 0, 0);
    S.gnd = !0;
    S.nose = !0;
    S.air = !1;
    S.thr = 0;
    for (const e of Jet.eng) e.n1 = 0;
    Rd.eng = 0;
    Rd.said = {};
    /* where the line meets the runway, and forty wingspans of nothing: turn on to the centre line */
    const L = h.line,
      dx = L[0] - h.x,
      dz = L[1] - h.z,
      l = Math.hypot(dx, dz);
    Rd.line = { a: [h.x, h.z], b: L, c: [L[0] + g.ux * 96, L[1] + g.uz * 96], l: l * 0.92 + 70 };
    return !0;
  };
  /* follow: nose wheel at s on way w, main wheels cut the corner */
  const bz = (t, i) => {
    const q = Rd.line,
      u = 1 - t;
    return u * u * q.a[i] + 2 * u * t * q.b[i] + t * t * q.c[i];
  };
  let hdg = 0;
  const hdgOf = () => Math.atan2(S.F.x, -S.F.z) / DEG;
  const steer = (nx, nz, dt, v) => {
    /* the tail follows the nose like a cart follows the horse */
    const b = 27,
      mx = S.pos.x - S.F.x * (b - 25.2),
      mz = S.pos.z - S.F.z * (b - 25.2);
    const dx = nx - mx,
      dz = nz - mz,
      h = Math.atan2(dx, -dz) / DEG;
    put(nx, nz, h, -0.0006 * v);
    hdg = h;
  };
  Rd.skip = () => {
    if (!Rd.on) return;
    Rd.k = 'ready';
    Rd.on = 0;
    Snd.hush();
  };
  /* one picture of it; returns what to show the player, or null when the aircraft is his */
  Rd.drive = (dt) => {
    const W = Rd.w;
    Rd.t += dt;
    const zh = Rd.zh,
      tell = (k, z, e, d) => {
        if (Rd.said[k]) return;
        Rd.said[k] = 1;
        Rd.say?.(zh ? z : e, d || 3);
      };
    let want = 0,
      acc = 0.55,
      txt = '';
    const eng = (i, on = 1) => {
      const e = Jet.eng[i];
      const tg = on ? 0.27 : 0;
      e.n1 += (tg - e.n1) * (1 - Math.exp(-dt * 0.35));
    };
    for (let i = 0; i < 4; i++) if (i < Rd.eng) eng([3, 2, 1, 0][i]);
    if (Rd.k === 'board') {
      txt = zh ? '舱门关闭，廊桥撤离，准备推出' : 'Doors closed, bridge moving away, ready for pushback';
      if (Rd.t > 1 && !Rd.said.ch) {
        Rd.said.ch = 1;
        Snd.chime();
        knock(0.5, 80);
        knock(0.45, 74, 0.7);
      }
      if (Rd.t > 5) {
        Rd.k = 'push';
        Rd.t = 0;
        knock(0.5, 52);
        Bl.shake = Math.max(Bl.shake || 0, 0.25);
      }
    } else if (Rd.k === 'push') {
      const L = W.push.L,
        end = L - Rd.s;
      want = Math.min(2.8, 0.25 + Math.sqrt(Math.max(0, end) * 0.35));
      acc = 0.35;
      Rd.s = Math.min(L, Rd.s + Rd.v * dt);
      const a = Ax.at(W.push, Rd.s, P0),
        b = Ax.at(W.push, Math.min(L, Rd.s + 27), P1);
      /* the tail leads */
      let h = Math.atan2(a.x - b.x, -(a.z - b.z)) / DEG;
      if (Rd.s + 27 > L) {
        const k = 27 - (L - Rd.s),
          c = Ax.at(W.push, L, P1),
          c0 = Ax.at(W.push, L - 3, {}),
          l = Math.hypot(c.x - c0.x, c.z - c0.z) || 1;
        h = Math.atan2(a.x - (c.x + ((c.x - c0.x) / l) * k), -(a.z - (c.z + ((c.z - c0.z) / l) * k))) / DEG;
      }
      put(a.x, a.z, h);
      Ax.tug?.(a.x + S.F.x * 6.5, a.z + S.F.z * 6.5, h + 180);
      Rd.eng = Math.min(4, Math.max(Rd.eng, 1 + ((Rd.t / 9) | 0)));
      txt = zh ? `拖车正在推出，启动 ${Rd.eng} 号发动机` : `Pushback, starting engine ${Rd.eng}`;
      if (end < 0.3) {
        Rd.k = 'wait';
        Rd.t = 0;
        Rd.v = 0;
        Rd.eng = 4;
        knock(0.4, 60);
      }
    } else if (Rd.k === 'wait') {
      txt = zh ? '拖车离开，四台发动机都转起来了' : 'Tug away, all four engines running';
      {
        const k = 6.5 + Math.max(0, Rd.t - 1.2) * 3.4;
        Ax.tug?.(S.pos.x + S.F.x * (25.2 + k) + S.R.x * Math.max(0, k - 14) * 0.9, S.pos.z + S.F.z * (25.2 + k) + S.R.z * Math.max(0, k - 14) * 0.9, hdgOf() + (k > 14 ? 42 : 0));
      }
      if (Rd.t > 6) {
        Rd.k = 'out';
        /* the nose wheel stands somewhere on the way out already */
        let bs = 0,
          bd = 1e9;
        const nx = S.pos.x + S.F.x * 25.2,
          nz = S.pos.z + S.F.z * 25.2;
        for (let s = 0; s < Math.min(260, W.out.L); s += 1.5) {
          const p = Ax.at(W.out, s, P0),
            d = Math.hypot(p.x - nx, p.z - nz);
          if (d < bd) ((bd = d), (bs = s));
        }
        Rd.s = bs;
        Rd.t = 0;
      }
    } else if (Rd.k === 'out') {
      const L = W.out.L,
        end = L - Rd.s,
        p = Ax.at(W.out, Rd.s, P0);
      let v = Math.min(16.5, p.v || 8);
      for (const d of [20, 45, 80]) v = Math.min(v, Math.sqrt((Ax.at(W.out, Math.min(L, Rd.s + d), P1).v || 8) ** 2 + 2 * 0.7 * d));
      want = Math.min(v, Math.sqrt(Math.max(0, end - 1) * 1.1));
      Rd.s = Math.min(L, Rd.s + Rd.v * dt);
      const a = Ax.at(W.out, Rd.s, P0);
      steer(a.x, a.z, dt, Rd.v);
      txt = (zh ? `滑行去 ${W.n} 跑道，还有 ` : `Taxiing to runway ${W.n}, `) + (end > 950 ? (end / 1000).toFixed(1) + ' km' : Math.round(end / 10) * 10 + ' m') + (zh ? '' : ' to go');
      if (end < 400) tell('cab', '客舱准备起飞', 'Cabin crew, seats for take-off', 3);
      if (end < 1.6) {
        Rd.k = 'hold';
        Rd.t = 0;
        Rd.v = 0;
      }
    } else if (Rd.k === 'hold') {
      txt = zh ? `在 ${W.n} 跑道外等待，看一眼五边` : `Holding short of ${W.n}`;
      /* nobody on the runway or close to it */
      const bz2 = Ax.busy?.(W.h.r);
      if (Rd.t > 4 && (!bz2 || Rd.t > 22)) {
        Rd.k = 'line';
        Rd.s = 0;
        Rd.t = 0;
      }
    } else if (Rd.k === 'line') {
      const q = Rd.line,
        end = q.l - Rd.s;
      want = Math.min(7.5, 0.4 + Math.sqrt(Math.max(0, end) * 0.9));
      Rd.s = Math.min(q.l, Rd.s + Rd.v * dt);
      const t = Rd.s / q.l;
      steer(bz(t, 0), bz(t, 1), dt, Rd.v);
      txt = zh ? `进入 ${W.n} 跑道` : `Lining up ${W.n}`;
      if (end < 0.4) {
        Rd.k = 'ready';
        Rd.on = 0;
        Rd.at = [S.pos.x, S.pos.z];
      }
    }
    Rd.v += clamp(want - Rd.v, -dt * 1.25, dt * acc);
    const rv = Rd.k === 'push' ? -Rd.v : Rd.v;
    if (Rd.on) {
      S.V = Rd.v;
      S.vel.copy(S.F).multiplyScalar(rv);
      S.wheel = rv / 0.62;
      S.gnd = S.nose = !0;
      S.flapSet = Rd.k === 'out' || Rd.k === 'hold' || Rd.k === 'line' ? 0.33 : 0;
      S.flap += clamp(S.flapSet - S.flap, -dt * 0.12, dt * 0.12);
      S.g = 1;
      S.fx += (-0.35 + Math.sin(G.t * 2.1) * 0.03 * Rd.v - S.fx) * Math.min(1, dt * 3);
      S.rud = 0;
    }
    return txt;
  };
}
