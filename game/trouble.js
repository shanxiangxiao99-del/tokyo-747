/* Things that go wrong in the air: a surging engine, a fire, jammed flaps, gear that will not come down, a hydraulic leak, a downdraught, lightning. */
/* nothing goes wrong by itself unless the player has asked for it in the menu */
const Tb = { on: G.load('tk-trb2', '0') === '1', cur: null, t: 0 };
{
  const zh = () => document.documentElement.lang[0] === 'z',
    say = (a, b, k = 1) => Ld.say?.([a, b], k),
    rn = () => Math.random() - 0.5,
    v0 = V3();
  let next = 0,
    last = '',
    hold = 0;
  /* a surge: the flow reverses, flame out of both ends, a bang you feel in the seat */
  const bang = (Tb.bang = (e) => {
    v0.set(e.x, e.y, e.z - 3.4)
      .applyQuaternion(S.q)
      .add(S.pos);
    const f = S.F;
    for (const s of [1, -1]) {
      const p =
        s > 0
          ? v0.clone()
          : V3(e.x, e.y, e.z + 3.6)
              .applyQuaternion(S.q)
              .add(S.pos);
      for (let i = 0; i < 12; i++)
        Fx.emit({
          p,
          v: S.vel
            .clone()
            .multiplyScalar(0.85)
            .add(V3(rn() * 30, rn() * 24, rn() * 30)),
          s: 0.06,
          type: 2,
          life: 0.4 + Math.random() * 0.5,
          a: 1.4,
          c: [1, 0.6, 0.2],
          drag: 0.6,
        });
    }
    Tb.fl = { e, t: 0, s: Math.random() * 9, l: 7 + Math.random() * 6 };
    Bl.flash = Math.max(Bl.flash || 0, 0.025);
    Snd.at('boom', v0, G.cam.position, 0.9, 1.5 + Math.random() * 0.3);
    Snd.play('thud', 0.5, 1.1);
    Bl.shake = Math.max(Bl.shake || 0, 0.55);
    S.w.y += Math.sign(e.x) * -0.022;
    S.fxv += rn() * 2;
    e.n1 *= 0.55;
  });
  /* a tongue of flame out of the tailpipe and a short one out of the intake, gone in a third of a second */
  Fx.flSrc.push(() => {
    const f = Tb.fl;
    if (!f || !S.alive) return;
    const k = f.t / 0.34;
    if (k >= 1) {
      Tb.fl = null;
      return;
    }
    const e = f.e,
      u = Math.sin(Math.min(1, k * 2.4) * 1.57) * (1 - Math.max(0, k - 0.45) * 1.6);
    if (u < 0.03) return;
    v0.set(e.x, e.y, e.z + 3.1)
      .applyQuaternion(S.q)
      .add(S.pos);
    Fx.flame(v0.x, v0.y, v0.z, S.q.x, S.q.y, S.q.z, S.q.w, 0.62 + 0.3 * u, f.l * u, 0.75 * u + 0.2, f.s, 3.4);
    v0.set(e.x, e.y, e.z - 3.2)
      .applyQuaternion(S.q)
      .add(S.pos);
    Fx.flame(v0.x, v0.y, v0.z, S.q.x, S.q.y, S.q.z, S.q.w, 0.95 * u + 0.1, 3.2 * u, 0.5 * u, f.s + 0.5, 3);
  });
  const T = {
    surge: {
      go() {
        const L = Jet.eng.filter((e) => e.on && !e.fire && e.p.userData.on);
        if (!L.length) return 0;
        const e = L[(Math.random() * L.length) | 0],
          k = Jet.eng.indexOf(e) + 1;
        Tb.e = e;
        Tb.n = 0;
        Tb.b = 0;
        Tb.ok = 0;
        say(`${k} 号发动机喘振，收油门`, `Engine ${k} is surging. Pull the throttle back`);
        return 1;
      },
      step(dt) {
        const e = Tb.e;
        Tb.b -= dt;
        if (!e.p.userData.on || !e.on) return 0;
        if (S.thr > 0.62) {
          Tb.ok = 0;
          if (Tb.b < 0) {
            Tb.b = 0.55 + Math.random() * 1.3;
            Tb.n++;
            bang(e);
            if (Tb.n > 8) {
              e.on = !1;
              e.fire = Math.random() < 0.45 ? 1 : 0;
              say('发动机坏了，用剩下三台飞', 'That engine is gone. Fly on three');
              return 0;
            }
          }
        } else {
          Tb.ok += dt;
          if (Tb.b < 0 && Tb.ok < 1.4) {
            Tb.b = 0.7;
            bang(e);
          }
          if (Tb.ok > 3.4) {
            say('发动机恢复正常', 'The engine has recovered');
            return 0;
          }
        }
        return 1;
      },
    },
    fire: {
      go() {
        const L = Jet.eng.filter((e) => e.on && !e.fire && e.p.userData.on);
        if (!L.length) return 0;
        const e = L[(Math.random() * L.length) | 0],
          k = Jet.eng.indexOf(e) + 1;
        e.fire = 1;
        e.lo = 0;
        Bl.boom(V3(e.x, e.y, e.z).applyQuaternion(S.q).add(S.pos), 7, { v: S.vel.clone() });
        Bl.shake = 0.8;
        Bl.fires.length = 0;
        say(`${k} 号发动机起火，按 X 灭火`, `Engine ${k} is on fire. Press X`);
        return 0;
      },
      step() {
        return 0;
      },
    },
    flap: {
      ok: () => S.flap > 0.1 || S.V < 120,
      go() {
        Tb.f = S.flapSet = Math.round(S.flap * 30) / 30;
        Snd.play('crunch', 0.35, 0.7);
        Snd.servo?.(1.4, 120, 0.05);
        S.fxv += rn() * 3;
        Bl.shake = 0.35;
        const d = Math.round(S.flap * 30);
        say(
          d < 4 ? '襟翼卡住，放不下来。降落速度要快 40 节' : `襟翼卡在 ${d} 度`,
          d < 4 ? 'Flaps are jammed up. Land 40 knots faster' : `Flaps are stuck at ${d}`,
        );
        return 1;
      },
      step() {
        S.flapSet = Tb.f;
        return S.down && S.V < 20 ? 0 : 1;
      },
    },
    gear: {
      ok: () => S.gear < 0.05 && !S.gnd,
      go() {
        Tb.g = 0;
        Tb.said = 0;
        hold = 0;
        return 1;
      },
      step(dt, K) {
        if (Tb.g) return 0;
        if (S.gearSet > 0.5 || K.g) {
          if (!Tb.said) {
            Tb.said = 1;
            Snd.play('crunch', 0.4, 0.6);
            Snd.servo?.(2.2, 110, 0.06);
            say('起落架放不下来，按住 G 用重力放', 'The gear is stuck. Hold G to let it fall');
            Tb.tm = 0;
          }
          hold = K.g ? hold + dt : 0;
          Tb.tm += dt;
          if (hold > 1.6) {
            Tb.g = 1;
            S.gearSet = 1;
            Snd.play('thud', 0.8, 0.7);
            S.fxv -= 1.2;
            Bl.shake = 0.4;
            say('起落架放下并锁好', 'Gear is down and locked');
            return 0;
          }
          S.gearSet = 0;
          S.gear = Math.min(S.gear, 0.12);
        }
        return 1;
      },
    },
    hyd: {
      go() {
        Snd.servo?.(2.6, 90, 0.06);
        say('液压漏了，操纵会变得又重又慢', 'Hydraulic leak. The controls will be heavy and slow');
        Tb.h = 1;
        return 1;
      },
      step(dt) {
        Tb.h = Math.max(0.42, Tb.h - dt * 0.09);
        S.ail *= 1 - (1 - Tb.h) * Math.min(1, dt * 9);
        S.ele *= 1 - (1 - Tb.h) * Math.min(1, dt * 7);
        const e = Jet.eng[2];
        if (e.p.userData.on && Math.random() < dt * 22)
          Fx.emit({
            p: V3(4, -2.2, 4).applyQuaternion(S.q).add(S.pos),
            v: S.vel.clone().multiplyScalar(0.6),
            s: 0.35,
            gs: 2.2,
            type: 0,
            life: 1.6,
            a: 0.32,
            c: [0.72, 0.6, 0.62],
            drag: 1.1,
          });
        return S.down && S.V < 20 ? 0 : 1;
      },
    },
    wind: {
      ok: () => S.pos.y < 760 && S.pos.y > GY + 130,
      go() {
        Tb.w = 0;
        say('下冲气流，加满油门，抬头', 'Downdraught! Full power, nose up');
        Snd.play('thud', 0.6, 0.6);
        return 1;
      },
      step(dt) {
        Tb.w += dt;
        const k = Math.sin(Math.min(1, Tb.w / 6.5) * Math.PI);
        S.vel.y -= k * 6.6 * dt;
        S.vel.addScaledVector(S.F, -k * 2.2 * dt);
        S.w.x += rn() * dt * k * 0.5;
        S.w.z += rn() * dt * k * 1.1;
        S.fxv += rn() * dt * 60 * k;
        Bl.shake = Math.max(Bl.shake || 0, 0.12 * k);
        return Tb.w < 6.5 ? 1 : 0;
      },
    },
    bolt: {
      ok: () => Rn.on,
      go() {
        const p = V3(rn() * 20, 3, -30)
          .applyQuaternion(S.q)
          .add(S.pos);
        Rn.strike(!0, p);
        Snd.play('impact', 0.8, 1.5);
        Bl.shake = 0.9;
        S.fxv += 4;
        S.shake = 0.5;
        Tb.z = 1.6;
        say('被雷击中，飞机没事', 'Struck by lightning. She is fine');
        return 1;
      },
      step(dt) {
        Tb.z -= dt;
        const f = Math.random() < 0.5;
        $hud(f && Tb.z > 0.3);
        return Tb.z > 0 ? 1 : ($hud(!1), 0);
      },
    },
  };
  const $hud = (v) => {
    const e = document.getElementById('pfd');
    if (e) e.style.opacity = v ? 0.15 : '';
  };
  const W = () =>
    S.gta
      ? ['surge', 'surge', 'fire', 'wind', 'bolt', 'bolt']
      : ['surge', 'surge', 'fire', 'flap', 'gear', 'gear', 'hyd', 'wind', 'bolt'];
  Tb.reset = () => {
    Tb.cur = null;
    last = '';
    next = 55 + Math.random() * 60;
    hold = 0;
    $hud(!1);
  };
  Tb.start = (k) => {
    const t = T[k];
    if (!t || (t.ok && !t.ok())) return 0;
    Tb.cur = null;
    last = k;
    if (t.go()) Tb.cur = k;
    return 1;
  };
  Tb.step = (dt, K, on) => {
    if (Tb.fl) Tb.fl.t += dt;
    if (!on || !S.alive) {
      return;
    }
    if (Tb.cur) {
      if (!T[Tb.cur].step(dt, K)) Tb.cur = null;
      return;
    }
    if (!Tb.on || S.gnd || S.pos.y < GY + 90 || S.belly) return;
    next -= dt;
    if (next > 0) return;
    next = 70 + Math.random() * 90;
    const L = W().filter((k) => k !== last && (!T[k].ok || T[k].ok()));
    if (L.length) Tb.start(L[(Math.random() * L.length) | 0]);
  };
}
