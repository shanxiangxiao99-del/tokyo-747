/* The little tanks inside an engine: oil, hydraulic fluid, the fuel left in the feed pipe and the burners. When an engine is hit they go one
   after another - a crack, a lick of flame, a handful of blades and casing. Never a fireball. */
const Po = { L: [], F: [], n: 0 };
{
  const rn = () => Math.random() - 0.5,
    a = V3(),
    v0 = V3(),
    d = V3();
  Po.clear = () => {
    Po.L.length = Po.F.length = 0;
    Po.w = null;
  };
  /* p where, v how fast it was moving, s about 1: size */
  Po.bang = (p, v, s = 1, air = 0) => {
    const cam = G.cam.position,
      l = p.distanceTo(cam),
      e = Fx.emit;
    Po.n++;
    e({ p, s: 2.6 * s, type: 4, life: 0.06, a: 0.9, c: [1, 0.8, 0.52], drag: 0 });
    /* licks of flame that shoot out of the casing and are gone */
    const n = 5 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++) {
      d.set(rn(), rn() * 0.8 + 0.22, rn()).normalize();
      const q = (7 + Math.random() * 13) * s;
      Po.F.push({
        p: p.clone().addScaledVector(d, 0.5 * s),
        v: d.clone().multiplyScalar(q).addScaledVector(v, 0.92),
        t: 0,
        l: 0.22 + Math.random() * 0.4,
        r: (0.28 + Math.random() * 0.4) * s,
        sd: Math.random(),
      });
    }
    if (l < 2600) {
      for (let i = 0; i < 22; i++) {
        d.set(rn(), rn() + 0.15, rn()).normalize();
        const q = 9 + 34 * Math.pow(Math.random(), 1.6);
        e({
          p,
          v: d.clone().multiplyScalar(q).addScaledVector(v, 0.8),
          s: 0.03 + Math.random() * 0.04,
          type: 2,
          life: 0.5 + Math.random() * 1.3,
          a: 1.5,
          c: [1, 0.4 + Math.random() * 0.16, 0.13],
          drag: 0.6,
          streak: 0.028,
        });
      }
      for (let i = 0; i < 3; i++)
        e({
          p: a.set(p.x + rn() * s, p.y + rn() * s, p.z + rn() * s).clone(),
          v: d
            .set(rn() * 5, 2 + Math.random() * 3, rn() * 5)
            .clone()
            .addScaledVector(v, 0.5),
          s: 0.7 * s,
          gs: 2 * s,
          type: 0,
          life: 1 + Math.random() * 0.8,
          a: 0.26,
          c: [0.12, 0.11, 0.1],
          drag: 1.7,
          buoy: 2,
        });
      const k = l < 900 ? 1 : 0.4;
      Lo.mix('eng', p, v, Math.ceil(15 * s * k), 13, { r: 0.9 * s, burn: 0.5 });
      Sh.bits('blade', p, v, Math.ceil(9 * k), 21, { r: 1 });
      Sh.skin?.(p, v, Math.ceil(7 * k), 15, 0.4, { r: 1.2, fire: 0.25 });
    }
    Bl.glow(p, 3.4 * s);
    Snd.at('boom', p, cam, 0.34 * s, 1.75 + Math.random() * 0.5);
    Snd.at('crunch', p, cam, 0.4 * s, 1.5 + Math.random() * 0.4);
    Bl.shake = Math.max(Bl.shake || 0, clamp((5 * s) / (l + 12), 0, 0.35));
    /* what is right beside it is torn too */
    if (!air && Bd.L.length && Bd.where(p.x, p.y, p.z)) Bd.poke(p, a.set(rn() * 10, 4, rn() * 10), 12, 1.6 * s, 0);
  };
  /* a series for one engine: thick at first, then stragglers */
  const plan = () => {
    const T = [0.03 + Math.random() * 0.06];
    const n = 5 + ((Math.random() * 4) | 0);
    for (let i = 1; i < n; i++) T.push(T[i - 1] + (0.07 + Math.random() * 0.3) * (1 + i * 0.35));
    return T;
  };
  const start = (o) => {
    o.T = plan();
    o.t = 0;
    o.k = 0;
    Po.L.push(o);
  };
  /* an engine that has come off in flight */
  Po.off = (p, v) => start({ p: p.clone(), v: v.clone(), f: 1 });
  Po.step = (dt) => {
    if (!(dt > 0)) return;
    if (Wr.on && !Wr.sled) {
      if (Po.w !== Wr.B) {
        Po.w = Wr.B;
        Po.E = Wr.B.filter((b) => b.eng).map((b) => ({ b, s: 0, v: b.v.clone() }));
      }
      for (const E of Po.E) {
        const b = E.b;
        if (!E.s) {
          /* it has struck something, been squeezed, or been torn to pieces */
          const j = v0.copy(b.v).sub(E.v).length();
          if (Wr.t > 0.02 && (j > 9 || b.shat || b.tear > 0.16 || (b.on && b.gp > 40))) {
            E.s = 1;
            start({ b, p: b.p.clone(), v: b.v.clone(), f: 0 });
          }
          E.v.copy(b.v);
        }
      }
    } else if (Po.w) {
      Po.w = null;
      Po.E = [];
    }
    for (let i = Po.L.length - 1; i >= 0; i--) {
      const o = Po.L[i];
      o.t += dt;
      if (o.b && o.b.on) {
        o.p.copy(o.b.p);
        o.v.copy(o.b.v);
      } else {
        /* its pieces travel on together for a while */
        o.v.y -= 9.81 * dt;
        o.v.multiplyScalar(Math.exp(-dt * 0.35));
        o.p.addScaledVector(o.v, dt);
        const g = Math.max(City.ground(o.p.x, o.p.z), 0) + 0.7;
        if (o.p.y < g) {
          o.p.y = g;
          o.v.y = 0;
          o.v.multiplyScalar(Math.exp(-dt * 3));
        }
      }
      if (o.p.y < 0.9 && City.ground(o.p.x, o.p.z) < 1) {
        Po.L.splice(i, 1);
        continue;
      }
      if (o.t > o.T[o.k]) {
        const s = o.k ? 0.55 + Math.random() * 0.5 : 1.15,
          p = V3(o.p.x + rn() * 1.8, o.p.y + rn() * 1.4, o.p.z + rn() * 1.8);
        Po.bang(p, o.v, s, o.f);
        if (o.b?.on) {
          o.b.v.add(a.set(rn() * 3, Math.random() * 2.5, rn() * 3).multiplyScalar(s));
          o.b.w.add(a.set(rn() * 2.4, rn() * 2.4, rn() * 2.4).multiplyScalar(s));
          o.b.rest = 0;
          if (o.k > 1 && !(o.b.fire > 0) && !o.b.wet) o.b.fire = 14;
        }
        if (++o.k >= o.T.length) Po.L.splice(i, 1);
      }
    }
    for (const f of Po.F) {
      f.t += dt;
      f.v.multiplyScalar(Math.exp(-dt * 5));
      f.p.addScaledVector(f.v, dt);
    }
    if (Po.F.length) Po.F = Po.F.filter((f) => f.t < f.l);
  };
  Po.init = () =>
    Fx.flSrc.push(() => {
      for (const f of Po.F) {
        const k = 1 - f.t / f.l;
        Fx.fire(
          f.p.x,
          f.p.y,
          f.p.z,
          f.r * (0.5 + 0.7 * k),
          f.r * (2.2 + 3.4 * k),
          Math.min(1, 0.25 + k),
          f.sd,
          f.v.x,
          f.v.y,
          f.v.z,
        );
      }
    });
}
