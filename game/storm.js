/* Four more bad days, with the cloud and the wall of nuke.js: Mount Fuji erupts, a wall of sand crosses the bay, the city burns, stars fall.
   Everything that rises, rolls or burns is a volume marched in the shader. */
const Vk = { q: 0 };
{
  const K = Wd.K,
    U = G.u,
    LV = G.level,
    TG = Wd.TG,
    rn = () => Math.random() - 0.5,
    v0 = V3(),
    v1 = V3(),
    { say, tell } = Nk,
    ex = () => 1 / Math.max(0.05, G.expo),
    line = (L, t, w) => {
      while (w.k < L.length && t >= L[w.k][0]) L[w.k++][1]();
    },
    talk = (k, o) => () => S.alive && say(k, { pri: 7, wait: 14, ...o });
  let mt = null /* the plume */,
    sd = null /* the sand */,
    fr = null /* the burning city */;
  const VK = { on: 0, q: { value: V4() }, s: { value: V4() }, g: { value: V4() }, h: { value: V4() }, l: { value: V4() } },
    SD = { on: 0, q: { value: V4() }, f: { value: 0 } },
    FR = { on: 0, q: { value: V4() }, f: { value: 0 } };
  /* burning stones on the town: where one sees them, and far away */
  const stones = (dt, w, gap) => {
    if ((w.m = (w.m ?? 0) - dt) > 0) return;
    w.m = gap * (0.5 + Math.random());
    Wd.foc(v0);
    G.cam.getWorldDirection(v1);
    const fly = S.alive && !S.gnd,
      a = Math.atan2(v1.z, v1.x) + rn() * 1.5,
      r = (fly ? S.V * 6 : 140) + Math.random() * 1100,
      x = v0.x + Math.cos(a) * r,
      z = v0.z + Math.sin(a) * r,
      H = Wd.houses(x, z, 170, 70, 460),
      q = H[(Math.random() * H.length) | 0],
      T = q && Math.random() < 0.5 ? V3(q.x, GY + q.h * (0.5 + 0.45 * Math.random()), q.z) : V3(x, GY, z);
    Wd.stone(T, 2.4 + Math.random() * Math.random() * 7, 6 + Math.random() * 3);
    if (Math.random() < 0.7) Wd.stone(V3(v0.x + Math.cos(a + rn()) * 5200, 0, v0.z + Math.sin(a + rn()) * 5200), 8, 9);
  };
  /* ================= Mount Fuji ================= */
  K.fuji = {
    n: ['富士山喷发', 'Mount Fuji erupts'],
    l: 250,
    go(w) {
      w.k = 0;
      w.fl = 2;
      VK.on = 1;
      Wd.shutK = 'fuji';
    },
    step(dt, w) {
      const t = w.t,
        T = t - 3.5,
        end = 1 - ss(w.l - 25, w.l, t),
        E = ex();
      line(
        [
          [0.2, () => tell('v1', '气象厅：[[富士山地下震动急剧增强]]，请立即远离山区', 'Weather agency: [[tremors under Mount Fuji are rising fast]]. Leave the mountain at once')],
          [4.5, talk(['vF1', 'vF2'], { pri: 9 })],
          [8, () => tell('v2', '[[富士山喷发]]，火山灰柱已升至一万米', '[[Mount Fuji is erupting]]. The column of ash has passed ten thousand metres')],
          [17, talk(['vF4'], { pri: 9, wait: 5 })],
          [40, talk(['vF3', 'vF5'])],
          [44, () => tell('v3', '火山碎屑流正沿山坡下冲，时速超过三百公里', 'Clouds of hot ash are racing down the slopes at more than 300 km/h')],
          [58, talk(['vF6'], { pri: 9 })],
          [95, () => tell('v4', '东京开始落灰，[[请戴好口罩，不要开车]]', 'Ash is falling on Tokyo. [[Wear a mask, do not drive]]')],
        ],
        t,
        w,
      );
      /* the ground speaks first */
      const A = 0.42 * ss(0, 1.5, t) * ss(13, 6, t) + 0.6 * ss(27.6, 28, t) * ss(33, 29, t);
      Wd.quakeFx(dt, A, 0.3);
      TG.de = 0.25 + 0.9 * A;
      TG.ro = 0.22 + 0.4 * A;
      if (T < 0) return;
      const e1 = 1 - Math.exp(-T / 60),
        up = 1700 + 1300 * (1 - Math.exp(-T / 2.5)) + 13500 * (1 - Math.exp(-T / 52));
      VK.q.value.set(Vs.F[0], Vs.F[1], T, 1);
      VK.s.value.set(up, 700 + 12500 * (1 - Math.exp(-Math.max(0, T - 10) / 62)), 1100 + 800 * (1 - Math.exp(-T / 3)) + 1500 * e1, 760 + 500 * (1 - Math.exp(-T / 4)) + 1250 * e1);
      VK.g.value.set(-T * 0.045, T * 150, 1 + 9800 * (1 - Math.exp(-Math.max(0, T - 24) / 42)), ss(0, 2.5, T) * end);
      VK.h.value.set(0, (6.5 * Math.exp(-T / 45) + 2.6 + 0.8 * Math.sin(T * 1.7) * Math.sin(T * 0.63)) * end, 0, E * 0.9);
      /* fire on the mountain */
      Vs.vo.set(700 + 8200 * (1 - Math.exp(-T / 80)), E * 2.6 * ss(0, 2, T) * end, ss(0, 0.6, T), 0);
      /* lightning lives in the ash */
      if ((w.fl -= dt) < 0) {
        w.fl = Math.random() < 0.45 ? 0.07 : 0.5 + Math.random() * 2.6;
        const h = up * (0.15 + 0.8 * Math.random());
        VK.l.value.set(rn() * 1700 + 0.12 * h, h, rn() * 1700, E * (4 + 7 * Math.random()));
      }
      VK.l.value.w *= Math.exp(-dt * 9);
      /* the sound needs its time, then it is a blow */
      if (t > 27.8 && !w.hit) {
        w.hit = 1;
        Nk.thunder(0.75);
        Bl.shake = Math.max(Bl.shake || 0, 1.1);
        if (S.alive && !S.gnd) {
          v0.set(S.pos.x - Vs.F[0], 0, S.pos.z - Vs.F[1]).normalize();
          S.vel.addScaledVector(v0, 14);
          S.w.z += (rn() > 0 ? 1 : -1) * 0.55;
          S.w.x += 0.25;
          S.shake = Math.max(S.shake, 1);
        }
        const c = G.cam.position;
        for (const q of Wd.houses(c.x, c.z, 420, 9, 420).slice(0, 14))
          Gt.burst?.('glass', v0.set(q.x, GY + 3 + Math.random() * q.h * 0.8, q.z), { x: 9, y: 2, z: rn() * 8 }, 60, 7, { r: 9 });
      }
      if (t > 54 && t < w.l - 45) stones(dt, w, 3.4);
      if (t > 62 && !w.sky) {
        w.sky = 1;
        Wd.fade(Wd.SKY.ash[Wd.cold() ? 1 : 0], 40);
      }
      TG.as = 0.85 * ss(70, 110, t) * end;
      TG.wi = 0.1 * ss(60, 90, t);
    },
    end() {
      off();
    },
  };
  /* ================= the wall of sand ================= */
  K.sand = {
    n: ['沙尘暴', 'Sand storm'],
    l: 170,
    go(w) {
      w.k = 0;
      Wd.foc(v0);
      /* it comes to meet you */
      const a = S.alive && S.V > 30 ? Math.atan2(S.vel.z, S.vel.x) + rn() * 0.5 : Math.atan2(G.cam.getWorldDirection(v1).z, v1.x);
      w.R = 26000;
      w.d0 = 9500;
      SD.q.value.set(v0.x + Math.cos(a) * (w.R + w.d0), v0.z + Math.sin(a) * (w.R + w.d0), 0, 1);
      SD.f.value = w.R;
      sd.uniforms.uTg.value.set(0, w.R / 6.5, Math.cos(a + Math.PI), Math.sin(a + Math.PI));
      SD.on = 1;
      Wd.wind(a + Math.PI);
    },
    step(dt, w) {
      const t = w.t,
        c = Wd.foc(v0),
        d = Math.hypot(c.x - SD.q.value.x, c.z - SD.q.value.y) - SD.f.value;
      line(
        [
          [1, () => tell('s1', '[[沙尘暴红色警报]]：沙墙高度超过一千米，正穿过海湾', '[[Red alert for a sand storm]]: a wall more than a thousand metres high is crossing the bay')],
          [3, talk(['vS1', 'vS2'], { pri: 9 })],
        ],
        t,
        w,
      );
      /* never slower than you, so that it does arrive */
      SD.f.value += dt * (w.in ? 60 : 95 + 70 * ss(4000, 9000, d));
      SD.q.value.z += dt;
      const inn = ss(200, -500, d);
      sd.uniforms.uNh.value.set(0, 0, 0, ss(0, 5, t) * (1 - ss(w.l - 30, w.l - 6, t)));
      if (d < 900 && !w.in) {
        w.in = 1;
        Wd.fade(Wd.SKY.sandy[Wd.cold() ? 1 : 0], 5);
        tell('s2', '市区能见度降至几十米，[[所有航班停飞]]，已经在天上的除外', 'Visibility in the city is down to a few dozen metres. [[All flights are grounded]], except those already up');
        talk(['vS3', 'vS4', 'vS5'])();
      }
      const k = Math.max(0.12, inn) * (1 - ss(w.l - 25, w.l, t));
      TG.wi = 0.85 * k;
      TG.hw = 0.14 * k;
      TG.ro = 0.3 * k + 0.35 * ss(3000, 200, d) * (1 - inn);
      TG.hi = 0.2 * k;
      TG.pw = 0.2 * k;
      if (w.in && S.alive && !S.gnd) {
        const T = G.t;
        S.w.z += Math.sin(T * 4.9 + 2 * Math.sin(T * 1.9)) * 0.55 * k * dt;
        S.vel.y += Math.sin(T * 2.7) * 5 * k * dt;
        S.shake = Math.max(S.shake, 0.22 * k);
      }
    },
    end() {
      off();
    },
  };
  /* ================= the city burns ================= */
  K.fire = {
    n: ['全城大火', 'City on fire'],
    l: 220,
    go(w) {
      w.k = 0;
      Wd.foc(v0);
      const a = S.alive && S.V > 30 ? Math.atan2(S.vel.z, S.vel.x) : Math.atan2(G.cam.getWorldDirection(v1).z, v1.x);
      let b = null,
        m = -1;
      for (let i = 0; i < 50; i++) {
        const q = a + rn() * 1.8,
          r = 4200 + Math.random() * 3200,
          x = v0.x + Math.cos(q) * r,
          z = v0.z + Math.sin(q) * r;
        let n = Math.abs(x) > 17000 || Math.abs(z) > 15000 ? -20 : 0;
        for (let k = 0; k < 10; k++) if (City.cls(x + rn() * 3000, z + rn() * 3000) === 1) n++;
        if (n > m) (m = n), (b = [x, z]);
      }
      Object.assign(w, { x: b[0], z: b[1], R: 700, bk: 6, d: 2 });
      FR.on = 1;
      FR.q.value.set(w.x, w.z, 0, 1);
      U.uNk.value.set(w.x, w.z, 0, 1);
      /* not every house falls: more and more of them the longer it burns */
      U.uNk2.value.set(-900, 5200, 22, 0);
      City.sunk = Nk.sunk;
    },
    step(dt, w) {
      const t = w.t,
        end = 1 - ss(w.l - 30, w.l - 2, t),
        k = ss(1, 22, t) * end;
      line(
        [
          [1, () => tell('f1', '[[市区发生大火]]，强风助长火势，消防队全部出动', '[[A great fire has broken out in the city]]. Strong wind is feeding it, every fire engine is out')],
          [5, talk(['vB1', 'vB2'], { pri: 8 })],
          [42, talk(['vB3', 'vB4'])],
          [60, () => tell('f2', '火线正以每分钟几个街区的速度推进，[[请逆风撤离]]', 'The fire is taking several blocks a minute. [[Leave against the wind]]')],
          [84, talk(['vB5'], { pri: 6 })],
        ],
        t,
        w,
      );
      if (t < w.l - 40) w.R += dt * 24 * ss(0, 10, t);
      FR.q.value.z += dt;
      FR.f.value = w.R + 900;
      U.uNk.value.z = w.R - 200;
      const u = fr.uniforms;
      u.uExI.value = 1.5 * G.expo;
      u.uNh.value.set(3.6 * k * ex(), w.R, 0, 0);
      /* its light on everything round it */
      U.uNb.value.set(w.x, 260, w.z, (w.R * 0.9) ** 2);
      const li = 5 * k * ex() * (0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
      U.uNbc.value.set(li, li * 0.36, li * 0.07);
      if ((w.bk -= dt) < 0) {
        w.bk = 3;
        City.fresh?.();
      }
      const P = S.pos,
        d = Math.hypot(P.x - w.x, P.z - w.z);
      /* the hot air over it */
      if (S.alive && !S.gnd && d < w.R * 1.15) {
        const h = Math.exp(-Math.max(0, P.y - 200) / 900) * k,
          T = G.t;
        S.vel.y += (5 + 11 * Math.sin(T * 2.2 + Math.sin(T * 0.9) * 2)) * h * dt;
        S.w.z += Math.sin(T * 4.1 + 1) * 0.7 * h * dt;
        S.shake = Math.max(S.shake, 0.3 * h);
      }
      /* houses near you give way one by one */
      if ((w.d -= dt) < 0) {
        w.d = 2.2 + Math.random() * 2;
        Wd.foc(v0);
        const L = Wd.houses(v0.x + (S.alive ? S.vel.x * 3 : 0), v0.z + (S.alive ? S.vel.z * 3 : 0), 600, 12, 300).filter((c) => Math.hypot(c.x - w.x, c.z - w.z) < w.R),
          c = L[(Math.random() * L.length) | 0],
          a = Math.random() * TAU;
        if (c) Wd.fell(c, Math.cos(a), Math.sin(a), 0.4, 2);
      }
      if (t > 25 && !w.sky) {
        w.sky = 1;
        Wd.fade(Wd.SKY.smoke[Wd.cold() ? 1 : 0], 30);
      }
      TG.ro = 0.35 * k * Math.exp(-Math.max(0, d - w.R) / 1500);
      TG.wi = 0.25 * k;
      TG.hw = 0.05 * k;
      TG.pw = 0.25 * k;
      TG.as = 0.35 * k * ss(w.R + 2500, w.R, d);
    },
    end() {
      off();
    },
  };
  /* ================= stars fall ================= */
  K.stars = {
    n: ['陨石雨', 'Falling stars'],
    l: 120,
    go(w) {
      w.k = 0;
      w.m = 5;
    },
    step(dt, w) {
      line(
        [
          [0.5, () => tell('m1', '天文台：[[大量陨石正进入大气层]]，落点无法预测', 'Observatory: [[a swarm of meteorites is entering the atmosphere]]. Nobody can say where they will land')],
          [2, talk(['vM1', 'vM2'], { pri: 9 })],
          [30, talk(['vM4', 'vM3'])],
        ],
        w.t,
        w,
      );
      if (w.t < w.l - 12) stones(dt, w, mix(2.6, 0.75, ss(5, 50, w.t)));
      TG.ro = 0.12;
      TG.de = 0.1;
    },
  };
  /* everything as it was */
  const off = () => {
    if (VK.on) {
      VK.on = 0;
      VK.q.value.w = 0;
      Vs.vo?.set(0, 0, 0, 0);
    }
    if (SD.on) SD.on = SD.q.value.w = 0;
    if (FR.on) {
      FR.on = FR.q.value.w = 0;
      const w = U.uNk.value;
      const x = w.x,
        z = w.y;
      w.set(0, 0, 0, 0);
      U.uNk2.value.set(2100, 5200, 130, 0);
      U.uNb.value.w = 0;
      U.uNbc.value.set(0, 0, 0);
      City.sunk = null;
      City.fresh?.();
      Fx.rebake?.(x - 5600, z - 5600, x + 5600, z + 5600);
    }
  };
  const r0 = Wd.reset;
  Wd.reset = () => {
    off();
    r0();
  };
  const i0 = Wd.init;
  Wd.init = () => {
    i0();
    mt = Nk.mkCloud({ uNq: VK.q, uNs: VK.s, uNg: VK.g, uNh: VK.h, uVl: VK.l, uVk: { value: V4(5290 * Math.exp(-Math.pow(520 / 10300, 0.93) * 1.32) - 900, -0.45, 0.16, 0.2) } }, { VK: 1 });
    sd = Nk.mkWall({ uNq: SD.q, uF: SD.f, uSc: { value: 6.5 }, uA0: { value: V3(0.3, 0.185, 0.1) }, uA1: { value: V3(0.62, 0.44, 0.27) } });
    fr = Nk.mkWall({ uNq: FR.q, uF: FR.f, uSc: { value: 2 }, uTg: { value: V4(0.14, 0, 1, 0) } });
    Object.assign(Vk, { mt, sd, fr, VK, SD, FR });
    const old = Fx.wild;
    Fx.wild = (C) => {
      if (VK.q.value.w) Fx.run(mt, C);
      if (SD.q.value.w && sd.uniforms.uNh.value.w > 0.01) Fx.run(sd, C);
      if (FR.q.value.w) Fx.run(fr, C);
      old?.(C);
      if (FR.q.value.w && !Fl.on) {
        const w = U.uNk.value,
          r = w.z + 400;
        Fx.U.uFl0.value.set(w.x - r, 4, w.y - r, 1);
        Fx.U.uFl1.value.set(w.x + r, 1240, w.y + r, 0.6);
      }
    };
    const lid = (o) => ({ el: 48, az: 205, haze: 9, lid: 1, ...o }),
      put = (k, a, b) => (Wd.SKY[k] = [lid({ k, day: 1, ...a }), lid({ k: k + 'N', day: 1, nt: 1, ...b })].map((p) => (Wd.PS.push(p), Wd.PS.length - 1)));
    put('ash', { fog: 46, expo: 0.62, nt: 0.6, cov: 0.95, tint: [0.36, 0.33, 0.32], glow: [1.0, 0.62, 0.42] }, { fog: 40, expo: 2.7, cov: 0.95, tint: [0.05, 0.035, 0.03], glow: [0.2, 0.08, 0.04] });
    /* `sand` and `fire` are names of days too: their skies come by themselves, so these have names of their own */
    put('sandy', { fog: 900, expo: 0.5, nt: 0.4, cov: 0.98, tint: [0.92, 0.62, 0.34], glow: [1.3, 0.86, 0.46] }, { fog: 800, expo: 2.9, cov: 0.98, tint: [0.09, 0.05, 0.026], glow: [0.2, 0.11, 0.055] });
    put('smoke', { fog: 52, expo: 0.6, nt: 0.6, cov: 0.94, tint: [0.4, 0.3, 0.24], glow: [1.4, 0.66, 0.28] }, { fog: 46, expo: 2.7, cov: 0.94, tint: [0.055, 0.03, 0.022], glow: [0.28, 0.1, 0.035] });
    Object.assign(Wd.IC, {
      fuji: 'M3 20l6-10h6l6 10M9.500 10c0-2-2-2.500-1-4.500S11 4.500 11.500 3M12.500 10c0-2.500 2.500-2 2-4.500M8 15l2-1.500 2 1.500 2-1.500 2 1.500',
      sand: 'M3 7h11a2.500 2.500 0 1 0-2.500-2.500M3 11h15a2.500 2.500 0 1 1-2.500 2.500M3 15h8a2.500 2.500 0 1 1-2.500 2.500M4 19h2',
      fire: 'M12 21a6 6 0 0 1-6-6c0-4 4-5 4-10 3 1 4 4 4 6 1-.5 1.500-1.500 1.500-2.500C17.500 10.500 18 13 18 15a6 6 0 0 1-6 6M12 21a2.500 2.500 0 0 1-2.500-2.700c0-1.600 1.500-2.300 2.500-4 1 1.700 2.500 2.400 2.500 4A2.500 2.500 0 0 1 12 21',
      stars: 'M9 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6M11.500 15.500 20 4M8 14l3-8M13 18l7-6',
    });
  };
}
