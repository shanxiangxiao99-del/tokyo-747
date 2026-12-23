/* The tanks: left wing, belly, right wing. What the engines burn, what a torn wing loses, and what happens when nothing is left. */
const Fu = { q: [0.6, 0.6, 0.6], leak: [0, 0, 0] };
{
  /* share of the whole load each tank can hold */
  const C = [0.36, 0.28, 0.36],
    zh = () => document.documentElement.lang[0] === 'z',
    say = (a, b) => Ld.say?.([a, b], 1);
  let low = 0,
    sp = [0, 0, 0, 0];
  /* 0 empty .. 1 full */
  Fu.level = () => Fu.q[0] * C[0] + Fu.q[1] * C[1] + Fu.q[2] * C[2];
  Fu.keep = () => ({ q: Fu.q.slice(), l: Fu.leak.slice() });
  Fu.set = (o) => {
    Fu.q = o.q.slice();
    Fu.leak = o.l.slice();
  };
  Fu.reset = (v) => {
    v ??= 0.55 + Math.random() * 0.3;
    Fu.q = [v, v * 0.9, v];
    Fu.leak = [0, 0, 0];
    low = 0;
    sp = [0, 0, 0, 0];
    Fu.dry = 0;
    Fu.rate = 0;
  };
  /* how long it still lasts at this rate, in seconds */
  Fu.left = () => (Fu.rate > 1e-7 ? Fu.level() / Fu.rate : 1e9);
  Fu.step = (dt) => {
    if (!S.alive || !(dt > 0)) return;
    const q = Fu.q,
      was = Fu.level();
    /* leaks: a wing tip loses a little, half a wing a lot */
    for (const i of [0, 1]) {
      const k = i ? 2 : 0,
        s = i ? 'R' : 'L';
      Fu.leak[k] = !Jet.parts['wi' + s].userData.on ? 9 : !Jet.parts['wo' + s].userData.on ? 0.034 : S.cut[i] < 31 ? 0.007 : 0;
      q[k] = Math.max(0, q[k] - Fu.leak[k] * dt);
    }
    /* about 25 minutes at full power, the boost drinks double; the belly tank goes first */
    Jet.eng.forEach((e, i) => {
      if (!e.on || !e.p.userData.on) return;
      const p = clamp((e.n1 - 0.25) / 0.75, 0, 1),
        use = dt * (0.00002 + 0.00015 * p * p) * (S.gta ? 1 + (S.bo || 0) * 1.6 : 0.7) * (e.fire > 0 ? 1.6 : 1),
        own = i < 2 ? 0 : 2,
        t = q[1] > 0.001 ? 1 : q[own] > 0.001 ? own : q[2 - own] > 0.001 ? 2 - own : -1;
      if (t < 0) {
        /* it coughs, catches once more, and is still */
        sp[i] += dt * (1 + i * 0.35);
        e.n1 *= 1 - Math.min(0.5, dt * (1.4 + Math.sin(sp[i] * 9)));
        if (sp[i] > 2.4 + (i % 3) * 0.8) {
          e.on = !1;
          e.out = !0;
          Snd.play('thud', 0.4, 0.8);
          if (!Fu.dry) {
            Fu.dry = 1;
            say('油用完了，发动机停了，只能滑翔', 'Out of fuel. The engines have stopped, you are gliding');
          }
        }
        return;
      }
      q[t] = Math.max(0, q[t] - use / C[t]);
    });
    const now = Fu.level();
    Fu.rate = mix(Fu.rate || 0, (was - now) / dt, Math.min(1, dt * 0.8));
    const l = now < 0.05 ? 3 : now < 0.12 ? 2 : now < 0.22 ? 1 : 0;
    if (l > low) {
      low = l;
      Snd.chime?.();
      if (l < 3) say(`油量低，还剩 ${Math.round(now * 100)}%`, `Low fuel, ${Math.round(now * 100)}% left`);
      else say('油快没了，马上找地方降落', 'Almost out of fuel. Land now');
    }
    void zh;
  };
}
