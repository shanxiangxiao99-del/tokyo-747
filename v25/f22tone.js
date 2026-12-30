'use strict';
/* What one hears when radars look at each other. Rw: the warning receiver, for the 747 and for the player's own F-22: somebody is searching, somebody has locked on, a missile is on
   its way, and how near it is. Sk: the seeker of the player's own missiles: the growl of the short one, which gets brighter the better it sees its target and sings when it has it;
   the pulses of the long one, which run together into a steady tone. All of it is written as short loops once, so that every beep sits exactly in time however fast the pictures come. */
const Tn = { th: 0, near: 0, sk: 0, kind: 0 };
{
  let N = null;
  const build = () => {
    const bus = Snd.bus();
    if (!bus) return null;
    const { ac: A, mas } = bus,
      R = A.sampleRate,
      T2 = Math.PI * 2;
    /* a loop from a list of sounds: [start, length, frequency at the beginning, at the end, loudness, colour 0 pure .. 1 hard] */
    const seq = (sec, L) => {
      const n = Math.round(sec * R),
        bf = A.createBuffer(1, n, R),
        q = bf.getChannelData(0);
      for (const [t0, len, f0, f1, v, col] of L) {
        let ph = 0;
        const i0 = Math.round(t0 * R),
          m = Math.round(len * R);
        for (let i = 0; i < m; i++) {
          const u = i / m;
          ph += (T2 * (f0 + (f1 - f0) * u)) / R;
          const s = Math.sin(ph) * (1 - 0.45 * col) + col * (0.42 * Math.sin(3 * ph) + 0.22 * Math.sin(5 * ph) + 0.12 * Math.sin(7 * ph)),
            e = Math.min(1, i / (0.0022 * R), (m - i) / (0.004 * R));
          q[(i0 + i) % n] += s * v * e;
        }
      }
      return bf;
    };
    const raw = (sec, fn) => {
      const n = Math.round(sec * R),
        bf = A.createBuffer(1, n, R);
      fn(bf.getChannelData(0), n);
      return bf;
    };
    const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
    const B = {
      /* a radar sweeps over you: two soft pips every second and a half */
      search: seq(1.5, [
        [0, 0.055, 1040, 1040, 0.5, 0.15],
        [0.09, 0.055, 1040, 1040, 0.35, 0.15],
      ]),
      /* it has stopped sweeping and stares: two notes, up and down, without a pause */
      lock: seq(0.5, rep(8, (i) => [i * 0.0625, 0.0615, i % 2 ? 1210 : 930, i % 2 ? 1210 : 930, 0.55, 0.55])),
      /* a missile: three falling notes, very fast and hard */
      launch: seq(0.42, rep(6, (i) => [i * 0.07, 0.066, [2250, 1780, 1390][i % 3], [2150, 1700, 1330][i % 3], 0.62, 0.9])),
      /* the last seconds: one note that cuts through everything */
      last: seq(0.3, rep(6, (i) => [i * 0.05, 0.036, 2620, 2560, 0.62, 0.8])),
      /* the short missile looks for heat: a rough, uneven growl */
      growl: raw(2.4, (q, n) => {
        let p1 = 0,
          p2 = 0,
          l = 0;
        for (let i = 0; i < n; i++) {
          const t = i / R,
            w = 1 + 0.035 * Math.sin((T2 * 5 * t) / 2.4) + 0.02 * Math.sin((T2 * 17 * t) / 2.4);
          p1 += (T2 * 412.5 * w) / R;
          p2 += (T2 * 29.166 * w) / R;
          l = l * 0.92 + (Math.random() * 2 - 1) * 0.5;
          const am = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(p2), 2);
          q[i] = Math.tanh(1.6 * (Math.sin(p1) + 0.5 * Math.sin(2.01 * p1) + 0.35 * Math.sin(3 * p1) + l * 0.7)) * am * 0.55;
        }
        for (let i = 0; i < 400; i++) q[i] *= i / 400, (q[n - 1 - i] *= i / 400);
      }),
      /* and sings when it has it */
      sing: raw(1, (q, n) => {
        for (let i = 0; i < n; i++) {
          const t = i / R,
            m = 2.2 * Math.sin(T2 * 23 * t);
          q[i] = (0.55 * Math.sin(T2 * 1180 * t + m) + 0.3 * Math.sin(T2 * 2360 * t + 2 * m) + 0.14 * Math.sin(T2 * 3540 * t + m)) * (0.86 + 0.14 * Math.sin(T2 * 46 * t));
        }
      }),
      /* the long one: pulses while it is still working it out */
      pip: seq(0.25, [[0, 0.05, 1560, 1560, 0.5, 0.1]]),
      /* a steady double note: shoot */
      shoot: seq(0.4, [
        [0, 0.4, 1560, 1560, 0.42, 0.1],
        [0, 0.4, 2080, 2080, 0.22, 0],
      ]),
    };
    const out = A.createGain(),
      cut = A.createBiquadFilter();
    /* through the headset: neither deep nor airy */
    cut.type = 'bandpass';
    cut.frequency.value = 1500;
    cut.Q.value = 0.32;
    out.gain.value = 1;
    out.connect(cut).connect(mas);
    const L = {};
    for (const k in B) L[k] = { b: B[k], g: 0, s: null, n: null };
    const run = (k, v, rate = 1) => {
      const l = L[k],
        t = A.currentTime;
      if (v <= 0) {
        if (l.s) {
          l.n.gain.setTargetAtTime(0, t, 0.012);
          l.s.stop(t + 0.08);
          l.s = null;
        }
        return;
      }
      if (!l.s) {
        /* always from its beginning */
        l.s = A.createBufferSource();
        l.s.buffer = l.b;
        l.s.loop = true;
        l.n = A.createGain();
        l.n.gain.value = 0;
        l.s.connect(l.n).connect(out);
        l.s.start(t + 0.005);
      }
      l.n.gain.setTargetAtTime(v, t, 0.012);
      l.s.playbackRate.setTargetAtTime(rate, t, 0.05);
    };
    return { A, L, run };
  };
  /* th: 0 nothing, 1 searched, 2 locked, 3 missile. near: 0..1 how near the missile is. sk: 0..1 how well the own missile sees, -1 off. kind: 1 short, 0 long */
  Tn.step = (dt, quiet) => {
    /* and no warning receiver either */
    if (Fj.hero) (Tn.th = Tn.near = Tn.vt = 0), (Tn.sk = -1);
    const any = Tn.th || Tn.sk >= 0;
    if (!any && !N) return;
    N ??= build();
    if (!N) return;
    const on = quiet ? 1 : 0,
      th = on * Tn.th,
      { run } = N;
    run('search', th === 1 ? 0.1 : 0);
    run('lock', th === 2 ? 0.105 : 0);
    run('launch', th === 3 && Tn.near < 0.8 ? 0.13 : 0, mix(0.92, 1.25, Tn.near));
    run('last', th === 3 && Tn.near >= 0.8 ? 0.16 : 0);
    /* the own seeker stays below the warning */
    const dk = th >= 2 ? 0.5 : 1,
      s = on ? Tn.sk : -1;
    run('growl', s >= 0 && s < 1 && Tn.kind ? 0.15 * dk * mix(0.55, 1, s) : 0, mix(0.8, 1.5, s));
    run('sing', s >= 1 && Tn.kind ? 0.095 * dk : 0);
    run('pip', s >= 0 && s < 1 && !Tn.kind ? 0.085 * dk : 0, mix(0.8, 2.2, s));
    run('shoot', s >= 1 && !Tn.kind ? 0.075 * dk : 0);
    /* the words */
    Tn.vt = (Tn.vt || 0) - dt;
    /* one word when it comes, one more when it is time to do something: whoever flies hears the tone, he need not be told the same thing every three seconds */
    if (th !== Tn.o) {
      if (th === 3 && Tn.vt < 0) Snd.say('msl', 9.5), (Tn.vt = 14);
      else if (th === 2 && Tn.o < 2 && Tn.vt < 0) Snd.say('locked', 8.6), (Tn.vt = 9);
      if (th === 3) Tn.bk = 0;
      Tn.o = th;
    } else if (th === 3 && Tn.near > 0.5 && !Tn.bk && Ic.fl > 0) {
      Tn.bk = 1;
      Snd.say('brk', 9.5);
    }
    if (s >= 1 && !Tn.os) Tn.os = 1, Tn.st = 0.35;
    if (s < 1) Tn.os = 0;
    if (Tn.st > 0 && (Tn.st -= dt) <= 0 && th < 3) Snd.say('shoot', 6);
  };
  Tn.off = () => {
    Tn.th = Tn.near = 0;
    Tn.sk = -1;
    if (N) Tn.step(0.016, 0);
  };
  Tn.sk = -1;
  Tn.o = 0;
}
