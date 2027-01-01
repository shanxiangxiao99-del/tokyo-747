/* Sound: recorded-style effects, live engine synthesis, cockpit warnings with priorities. */
const Snd = { on: G.load('tk-snd', '1') === '1', v: clamp(+G.load('tk-vol', '.5') || 0, 0, 1), buf: {}, loops: {} };
{
  let ac,
    mas,
    ext,
    dz,
    ring,
    bang,
    eng = {},
    vox,
    vEnd = 0,
    vPri = 0,
    vKey = '',
    vSrc;
  Snd.init = async () => {
    if (ac) {
      ac.resume?.();
      return;
    }
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
    mas = ac.createGain();
    mas.gain.value = Snd.on ? 0.95 * Snd.v * Snd.v : 0;
    const cp = ac.createDynamicsCompressor();
    cp.threshold.value = -10;
    cp.ratio.value = 6;
    cp.attack.value = 0.004;
    cp.release.value = 0.22;
    dz = ac.createBiquadFilter();
    dz.type = 'lowpass';
    dz.frequency.value = 20000;
    mas.connect(dz).connect(cp).connect(ac.destination);
    ext = ac.createBiquadFilter();
    ext.type = 'lowpass';
    ext.frequency.value = 16000;
    ext.connect(mas);
    bang = ac.createGain();
    bang.connect(mas);
    const nb = ac.createBuffer(2, ac.sampleRate * 4, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = nb.getChannelData(c);
      let b = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        b = (b + 0.03 * w) / 1.03;
        d[i] = c ? w : b * 5;
      }
    }
    const nz = (ch, type, f, q) => {
      const s = ac.createBufferSource();
      s.buffer = nb;
      s.loop = !0;
      const sp = ac.createChannelSplitter(2),
        fl = ac.createBiquadFilter(),
        g = ac.createGain();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      g.gain.value = 0;
      s.connect(sp);
      sp.connect(fl, ch);
      /* from the side the wind comes from */
      const pn = ac.createStereoPanner ? ac.createStereoPanner() : null;
      pn ? fl.connect(g).connect(pn).connect(ext) : fl.connect(g).connect(ext);
      s.start(0, Math.random() * 3);
      return { f: fl.frequency, g: g.gain, s, p: pn && pn.pan };
    };
    const os = (type, f) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = 0;
      o.connect(g).connect(ext);
      o.start();
      return { f: o.frequency, g: g.gain };
    };
    eng = {
      rum: nz(0, 'lowpass', 160, 0.6),
      roar: nz(1, 'bandpass', 420, 0.5),
      jet: nz(1, 'bandpass', 1700, 0.8),
      wind: nz(1, 'bandpass', 900, 0.35),
      roll: nz(0, 'lowpass', 90, 0.8),
      /* the air: a deep unsteady push, the rush itself, a hiss on top, and the whistle of whatever sticks out */
      a1: nz(0, 'lowpass', 110, 0.9),
      a2: nz(1, 'bandpass', 520, 0.55),
      a3: nz(1, 'highpass', 3200, 0.3),
      a4: nz(1, 'bandpass', 820, 11),
      w1: os('sine', 900),
      w2: os('sine', 1790),
      bz: os('sawtooth', 55),
      fire: nz(0, 'bandpass', 300, 0.4),
      rn1: nz(1, 'highpass', 2600, 0.4),
      rn2: nz(1, 'bandpass', 620, 0.5),
    };
    const get = async (n) => {
      const r = await fetch(n);
      Snd.buf[n.split('.')[0]] = await ac.decodeAudioData(await r.arrayBuffer());
    };
    await Promise.all([
      ...[
        'vox.mp3',
        'vox2.mp3',
        'impact1.mp3',
        'impact2.mp3',
        'boom1.mp3',
        'boom2.mp3',
        'boom3.mp3',
        'crush1.mp3',
        'crush2.mp3',
        'crush3.mp3',
        'crush4.mp3',
        'tear1.mp3',
        'tear2.mp3',
        'tear3.mp3',
        'thud1.mp3',
        'thud2.mp3',
        'thud3.mp3',
        'rubble1.mp3',
        'rubble2.mp3',
        'glass1.mp3',
        'glass2.mp3',
        'debris.mp3',
        'splash.mp3',
        'touch.mp3',
        'bell.wav',
        'clack.wav',
        'shaker.wav',
        'siren.wav',
        'scrape.wav',
      ].map((n) => get(n).catch(() => {})),
      /* where each word begins, how long it is, in which of the two recordings */
      ...['vox', 'vox2'].map((n) =>
        fetch(n + '.json')
          .then((r) => r.json())
          .then((j) => {
            vox ??= {};
            for (const k in j) vox[k] = [...j[k], n];
          })
          .catch(() => {}),
      ),
    ]);
    for (const n of ['bell', 'clack', 'shaker', 'siren', 'scrape'])
      if (Snd.buf[n]) {
        const s = ac.createBufferSource(),
          g = ac.createGain();
        s.buffer = Snd.buf[n];
        s.loop = !0;
        g.gain.value = 0;
        s.connect(g).connect(n === 'scrape' ? ext : mas);
        s.start();
        Snd.loops[n] = g.gain;
      }
  };
  Snd.set = (v) => {
    Snd.on = v;
    G.save('tk-snd', v ? 1 : 0);
    if (ac) mas.gain.setTargetAtTime(v ? 0.95 * Snd.v * Snd.v : 0, ac.currentTime, 0.05);
  };
  /* 0 to 1; squared, because that is how loudness is heard */ Snd.vol = (v) => {
    Snd.v = clamp(v, 0, 1);
    G.save('tk-vol', Snd.v.toFixed(2));
    if (!Snd.on && v > 0) {
      Snd.on = !0;
      G.save('tk-snd', 1);
    }
    Snd.set(Snd.on);
  };
  const VAR = { impact: 2, boom: 3, crush: 4, crunch: 4, tear: 3, thud: 3, rubble: 2, glass: 2 },
    lastV = {},
    LV = new Set();
  let live = 0;
  Snd.ts = 1;
  Snd.play = (n, v = 1, rate = 1, delay = 0, lp = 0) => {
    if (Snd.skip) return;
    if (!ac) return;
    if (VAR[n]) {
      let i = 1 + ((Math.random() * VAR[n]) | 0);
      if (i === lastV[n]) i = 1 + (i % VAR[n]);
      lastV[n] = i;
      n = (n === 'crunch' ? 'crush' : n) + i;
    }
    if (!Snd.buf[n] || live > 30) return;
    live++;
    rate *= mix(0.62, 1, Math.pow(clamp(Snd.ts, 0, 1), 0.45));
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = Snd.buf[n];
    s.playbackRate.value = rate;
    g.gain.value = v;
    let o = s;
    if (lp) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      s.connect(f);
      o = f;
    }
    o.connect(g).connect(bang);
    LV.add(s);
    s.onended = () => {
      live--;
      LV.delete(s);
    };
    s.start(ac.currentTime + delay);
  };
  /* a bang heard from far away arrives late and dull */
  Snd.at = (n, p, cam, v = 1, rate = 1) => {
    if (Snd.skip) return;
    const d = p.distanceTo(cam);
    if (!isFinite(d * v * rate)) return;
    Snd.play(n, v * Math.min(1.25, 190 / (d + 90)), rate, Math.min(d / 343, 6), clamp(16000 - d * 8, 420, 16000));
  };
  /* one voice at a time: a more important one (pri) interrupts, a less important one is refused */
  Snd.say = (k, pri = 1, vol = 1) => {
    if (!ac || !vox?.[k] || !Snd.buf[vox[k][2]]) return !1;
    const t = ac.currentTime;
    if (t < vEnd && pri <= vPri) return !1;
    try {
      vSrc?.stop();
    } catch {}
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = Snd.buf[vox[k][2]];
    g.gain.value = 1.15 * vol;
    s.connect(g).connect(mas);
    s.start(t, vox[k][0] - 0.01, vox[k][1] + 0.05);
    vSrc = s;
    vEnd = t + vox[k][1] + 0.12;
    vPri = pri;
    vKey = k;
    return !0;
  };
  /* what the aircraft is saying just now */
  Snd.voice = () => (ac && ac.currentTime < vEnd ? vKey : '');
  /* the ears after a blow: 1 dull and ringing, slowly clearing; 2 only the ringing is left; 0 as usual */
  Snd.daze = (k) => {
    if (!ac) return;
    const t = ac.currentTime;
    dz.frequency.cancelScheduledValues(t);
    if (!ring) {
      const o = ac.createOscillator(),
        o2 = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = 3150;
      o2.frequency.value = 4730;
      g.gain.value = 0;
      o.connect(g);
      o2.connect(g);
      g.connect(cpr());
      o.start();
      o2.start();
      ring = g.gain;
    }
    ring.cancelScheduledValues(t);
    const v = Snd.on ? Snd.v * Snd.v : 0;
    if (!k) {
      dz.frequency.setTargetAtTime(20000, t, 0.12);
      ring.setTargetAtTime(0, t, 0.15);
    } else if (k === 1) {
      dz.frequency.setTargetAtTime(700, t + 0.1, 0.06);
      dz.frequency.setTargetAtTime(9000, t + 1.4, 1.6);
      ring.setTargetAtTime(0.022 * v, t + 0.08, 0.05);
      ring.setTargetAtTime(0, t + 1.2, 1.6);
    } else {
      dz.frequency.setTargetAtTime(120, t, 0.02);
      ring.setTargetAtTime(0.03 * v, t, 0.02);
      ring.setTargetAtTime(0, t + 0.5, 0.9);
    }
  };
  const cpr = () => {
    /* past the dull filter, but still under the master volume the ringing was worked out with */ const g =
      ac.createGain();
    g.connect(ac.destination);
    return g;
  };
  /* lub-dub, felt more than heard */
  Snd.heart = (v) => {
    if (!ac || v < 0.01) return;
    const t = ac.currentTime + 0.01;
    for (const [d, f, k] of [
      [0, 62, 1],
      [0.17, 50, 0.7],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.setValueAtTime(f, t + d);
      o.frequency.exponentialRampToValueAtTime(f * 0.55, t + d + 0.13);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(v * k, t + d + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.17);
      o.connect(g).connect(mas);
      o.start(t + d);
      o.stop(t + d + 0.2);
      LV.add(o);
      o.onended = () => LV.delete(o);
    }
  };
  /* a breath inside a headset: in is higher and shorter than out */
  Snd.breath = (v, in_, d) => {
    if (!ac || v < 0.004) return;
    const t = ac.currentTime + 0.01,
      s = noise(),
      f = ac.createBiquadFilter(),
      f2 = ac.createBiquadFilter(),
      g = ac.createGain();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(in_ ? 900 : 820, t);
    f.frequency.linearRampToValueAtTime(in_ ? 1700 : 430, t + d);
    f2.type = 'lowpass';
    f2.frequency.value = 3400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + d * (in_ ? 0.55 : 0.25));
    g.gain.linearRampToValueAtTime(0.0001, t + d * 0.95);
    s.connect(f).connect(f2).connect(g).connect(mas);
    s.start(t, Math.random());
    s.stop(t + d);
    LV.add(s);
    s.onended = () => LV.delete(s);
  };
  Snd.busy = () => ac && ac.currentTime < vEnd;
  /* where other sounds can be plugged in: before the volume control, after everything has been set up */
  Snd.bus = () => (ac && mas ? { ac, mas } : null);
  Snd.loop = (n, v) => {
    if (ac && Snd.loops[n]) Snd.loops[n].setTargetAtTime(v, ac.currentTime, 0.03);
  };
  Snd.click = () => {
    if (!ac) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.frequency.value = 1900;
    o.type = 'square';
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    o.connect(g).connect(mas);
    o.start(t);
    o.stop(t + 0.04);
  };
  /* electric and hydraulic drives: a whine that runs up, works, and runs down */
  Snd.servo = (d, f, v) => {
    if (!ac || !Number.isFinite(d) || d <= 0) return;
    // A small flap correction can finish before the normal 0.35 s attack.
    const ramp = Math.min(1, d / 0.7);
    const t = ac.currentTime,
      o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      g = ac.createGain(),
      l = ac.createBiquadFilter(),
      n = ac.createBufferSource(),
      ng = ac.createGain();
    o.type = 'sawtooth';
    o2.type = 'triangle';
    l.type = 'bandpass';
    l.frequency.value = f * 4;
    l.Q.value = 0.8;
    for (const [q, k] of [
      [o, 1],
      [o2, 2.02],
    ]) {
      q.frequency.setValueAtTime(f * k * 0.6, t);
      q.frequency.exponentialRampToValueAtTime(f * k, t + 0.35 * ramp);
      q.frequency.setValueAtTime(f * k, t + d - 0.3 * ramp);
      q.frequency.exponentialRampToValueAtTime(f * k * 0.55, t + d);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.25 * ramp);
    g.gain.setValueAtTime(v, t + d - 0.25 * ramp);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(l);
    o2.connect(l);
    l.connect(g).connect(mas);
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
      c = b.getChannelData(0);
    let y = 0;
    for (let i = 0; i < c.length; i++) {
      y = y * 0.9 + (Math.random() * 2 - 1) * 0.1;
      c[i] = y * 3;
    }
    n.buffer = b;
    n.loop = !0;
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(v * 2.4, t + 0.2 * ramp);
    ng.gain.linearRampToValueAtTime(0.0001, t + d);
    n.connect(ng).connect(mas);
    for (const q of [o, o2, n]) {
      q.start(t);
      q.stop(t + d + 0.05);
      LV.add(q);
      q.onended = () => LV.delete(q);
    }
  };
  let nzb;
  const noise = () => {
    if (!nzb) {
      nzb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = nzb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource();
    s.buffer = nzb;
    s.loop = !0;
    return s;
  };
  /* air squeezed between a wing and a wall */
  Snd.whoosh = (v, pan = 0) => {
    if (!ac || !(v > 0.002)) return;
    const t = ac.currentTime,
      s = noise(),
      f = ac.createBiquadFilter(),
      f2 = ac.createBiquadFilter(),
      g = ac.createGain(),
      p = ac.createStereoPanner?.();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(260, t);
    f.frequency.exponentialRampToValueAtTime(1500, t + 0.24);
    f.frequency.exponentialRampToValueAtTime(190, t + 0.95);
    f2.type = 'lowpass';
    f2.frequency.value = 2600;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v * 1.5, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 1);
    s.connect(f).connect(f2).connect(g);
    if (p) {
      p.pan.setValueAtTime(pan * 0.4, t);
      p.pan.linearRampToValueAtTime(pan, t + 0.4);
      g.connect(p).connect(bang);
    } else g.connect(bang);
    s.start(t, Math.random());
    s.stop(t + 1.05);
  };
  /* the two shocks of an aircraft through the sound barrier, nose and tail: a double blow, then the rolling echo from the city */
  Snd.sonic = () => {
    if (!ac) return;
    for (const [at, v] of [
      [0, 1.15],
      [0.17, 1],
    ]) {
      Snd.play('boom', v * 0.9, 0.62, at, 420);
      Snd.play('impact', v * 0.55, 0.55, at, 900);
      const t = ac.currentTime + at,
        o = ac.createOscillator(),
        g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(74, t);
      o.frequency.exponentialRampToValueAtTime(24, t + 0.32);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * 0.95, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
      o.connect(g).connect(bang);
      o.start(t);
      o.stop(t + 0.45);
    }
    for (let i = 0; i < 3; i++) Snd.play('boom', 0.2 - i * 0.05, 0.45, 0.9 + i * 0.8 + Math.random() * 0.4, 230 - i * 50);
  };
  /* short noises made by people and loose things: filtered noise, or a voice built from a gliding saw */
  const puff = (f0, f1, v, d, q = 1.2, at = 0) => {
    if (!ac) return;
    const t = ac.currentTime + at,
      s = noise(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + d * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(mas);
    s.start(t, Math.random());
    s.stop(t + d + 0.05);
  };
  Snd.breath = (v) => {
    puff(900, 1500, v, 0.5);
    puff(1100, 520, v * 0.8, 0.6, 1, 0.62);
  };
  Snd.beat = (v) => {
    note(58, v, 0.14, 'sine');
    note(46, v * 0.8, 0.16, 'sine', 0.17);
  };
  Snd.clink = (v) => {
    const f = 1700 + Math.random() * 2600;
    note(f, v, 0.09, 'triangle');
    note(f * 1.52, v * 0.5, 0.06, 'triangle', 0.02 + Math.random() * 0.05);
    if (Math.random() < 0.3) puff(240, 160, v * 2.4, 0.16, 0.8);
  };
  /* the whole cabin draws its breath or cries out, heard through a bulkhead */
  Snd.gasp = (v) => {
    if (!ac) return;
    const lp = ac.createBiquadFilter(),
      t0 = ac.currentTime;
    lp.type = 'lowpass';
    lp.frequency.value = 1150;
    lp.connect(mas);
    for (let i = 0; i < 9; i++) {
      const t = t0 + Math.random() * 0.45,
        d = 0.7 + Math.random() * 0.9,
        o = ac.createOscillator(),
        f = ac.createBiquadFilter(),
        g = ac.createGain(),
        p = 230 + Math.random() * 380;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(p * 0.8, t);
      o.frequency.linearRampToValueAtTime(p * 1.45, t + d * 0.3);
      o.frequency.linearRampToValueAtTime(p * 0.95, t + d);
      f.type = 'bandpass';
      f.Q.value = 3;
      f.frequency.value = 800 + Math.random() * 500;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * (0.3 + Math.random() * 0.5), t + 0.09);
      g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(f).connect(g).connect(lp);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  };
  const note = (f, v, d, ty = 'triangle', at = 0) => {
    if (!ac) return;
    const t = ac.currentTime + at,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = ty;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0004, t + d);
    o.connect(g).connect(mas);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  Snd.tick = (n) => {
    const f = 520 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, n)] / 12);
    note(f, 0.07, 0.18);
    note(f * 1.5, 0.045, 0.22, 'sine', 0.06);
  };
  Snd.chime2 = (i) => {
    const f = 587 * Math.pow(2, [0, 2, 4, 7, 9][i % 5] / 12);
    note(f, 0.09, 0.3, 'sine');
    note(f * 2, 0.04, 0.36, 'sine', 0.03);
  };
  Snd.horn = (v, k, hi) => {
    if (v < 0.004) return;
    const f = (k % 3 < 1 ? 430 : k % 3 < 2 ? 520 : 640) * (hi ? 1 : 0.8);
    note(f, v, 0.3, 'square');
    note(f * 1.26, v * 0.7, 0.3, 'square');
  };
  /* sirens: a fire engine howls up and down, an ambulance goes pee-poo, a police car wails; pitch follows its speed toward you */
  const SI = [];
  Snd.sirens = (L) => {
    if (!ac) return;
    const t = ac.currentTime;
    for (let i = 0; i < 3; i++) {
      const s = L[i];
      let o = SI[i];
      if (!o) {
        if (!s) continue;
        const a = ac.createOscillator(),
          g = ac.createGain(),
          f = ac.createBiquadFilter();
        a.type = 'sawtooth';
        f.type = 'bandpass';
        f.Q.value = 0.7;
        f.frequency.value = 900;
        g.gain.value = 0;
        a.connect(f).connect(g).connect(ext);
        a.start();
        o = SI[i] = { a, g, f };
      }
      if (!s || !Snd.on) {
        o.g.gain.setTargetAtTime(0, t, 0.25);
        continue;
      }
      const p = t + s.n * 1.3,
        dp = 1 / (1 - clamp(s.v, -40, 40) / 340),
        hz =
          s.k === 7
            ? 430 + 400 * (0.5 - 0.5 * Math.cos(p * 1.25))
            : s.k === 11
              ? p % 1.3 < 0.65
                ? 960
                : 770
              : 520 + 390 * Math.abs(((p * 0.27) % 1) * 2 - 1);
      o.a.frequency.setTargetAtTime(hz * dp, t, s.k === 11 ? 0.012 : 0.05);
      o.g.gain.setTargetAtTime(0.3 / (1 + (s.d / 45) ** 1.7), t, 0.12);
    }
  };
  /* the slap of a rotor, louder as it comes closer */
  let rot;
  Snd.rotor = (v) => {
    if (!ac) return;
    if (!rot) {
      if (v < 0.02) return;
      const s = noise(),
        f = ac.createBiquadFilter(),
        a = ac.createGain(),
        g = ac.createGain(),
        o = ac.createOscillator(),
        d = ac.createGain();
      f.type = 'lowpass';
      f.frequency.value = 420;
      a.gain.value = 0.5;
      o.type = 'sawtooth';
      o.frequency.value = 21;
      d.gain.value = 0.5;
      o.connect(d).connect(a.gain);
      g.gain.value = 0;
      s.connect(f).connect(a).connect(g).connect(ext);
      s.start();
      o.start();
      rot = g.gain;
    }
    rot.setTargetAtTime(Snd.on ? Math.min(0.5, v * 0.7) : 0, ac.currentTime, 0.15);
  };
  Snd.chime = () => {
    if (!ac) return;
    const t = ac.currentTime;
    for (const [f, d] of [
      [784, 0],
      [622, 0.32],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(0.16, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.9);
      o.connect(g).connect(mas);
      o.start(t + d);
      o.stop(t + d + 1);
    }
  };
  /* n average fan speed, V airspeed, inside, dist to camera, dop pitch factor */
  /* a parameter that is to stay where it is needs no new order: forty of them in every picture cost a millisecond */
  Snd.to = (p, v, t, k) => {
    const l = p.wish;
    if (l !== undefined && Math.abs(l - v) <= Math.abs(l) * 0.004 + 1e-5) return;
    p.wish = v;
    p.setTargetAtTime(v, t, k);
  };
  Snd.engine = (o) => {
    if (!ac) return;
    const t = ac.currentTime,
      s = (p, v) => Snd.to(p, v, t, 0.07),
      k = o.on ? 1 : 0,
      n = o.n,
      p = clamp((n - 0.25) / 0.75, 0, 1),
      a = k * (o.inside ? 0.5 : clamp(95 / (o.dist + 20), 0, 1.15)),
      d = o.dop;
    s(ext.frequency, o.inside ? 1100 : clamp(17000 - o.dist * 7, 700, 17000));
    s(eng.rum.f, (90 + p * 260) * d);
    s(eng.rum.g, a * (0.16 + p * 0.95));
    s(eng.roar.f, (260 + p * 620) * d);
    s(eng.roar.g, a * (0.02 + p * p * 0.42));
    s(eng.jet.f, (900 + p * 2100) * d);
    s(eng.jet.g, a * (0.01 + p * 0.07));
    const bp = 2090 * n;
    s(eng.w1.f, bp * 0.62 * d);
    s(eng.w2.f, bp * 1.24 * d);
    s(eng.w1.g, a * (0.012 + 0.018 * p) * (o.front ? 1 : 0.45));
    s(eng.w2.g, a * 0.007 * (o.front ? 1 : 0.4));
    s(eng.bz.f, 52 * n * 2 * d);
    s(eng.bz.g, a * ss(0.7, 0.98, n) * 0.035);
    s(eng.wind.f, 500 + o.V * 7);
    s(eng.wind.g, k * clamp(o.V / 150, 0, 1.4) ** 2 * (o.inside ? 0.42 : 0.1) * (1 + o.drag * 1.6));
    {
      const v = clamp(o.V / 160, 0, 2.2),
        e = v * v,
        w = o.w || {},
        gu = w.gust ?? 0.5,
        be = Math.abs(w.be || 0),
        ld = clamp((w.g || 1) - 1, 0, 4),
        out = o.inside ? 0.62 : clamp(1.25 - o.dist / 420, 0.12, 1),
        q = k * (o.air ? 1 : 0.25),
        s2 = (p, x) => Snd.to(p, x, t, 0.045);
      /* a hard turn tears at the flow: deeper, louder, rougher */
      s2(eng.a1.f, 60 + 70 * v + 60 * ld * 0.3);
      s2(
        eng.a1.g,
        q * out * Math.min(1.3, e * (0.32 + 0.5 * gu) + (0.3 * ld + 1.6 * be) * Math.min(1, e) * (0.5 + gu)),
      );
      s2(eng.a2.f, 260 + 430 * v + 260 * gu * v + 120 * ld);
      s2(eng.a2.g, q * out * Math.min(0.85, e * (0.14 + 0.13 * gu) * (1 + 1.4 * o.drag + 0.35 * ld + 3 * be)));
      s2(eng.a3.f, 2400 + 1500 * v);
      s2(eng.a3.g, q * out * Math.min(0.3, e * v * 0.05 * (0.7 + 0.6 * gu)));
      s2(eng.a4.f, 420 + 420 * v + 500 * be + 60 * Math.sin(t * 2.3));
      s2(eng.a4.g, q * out * Math.min(0.5, v * (0.9 * be + 0.16 * (w.gear || 0) + 0.12 * (w.hole || 0))));
      const pan = clamp((w.be || 0) * 5 + (w.roll || 0) * 0.35, -0.75, 0.75);
      for (const n of ['a1', 'a2', 'a3', 'a4', 'wind'])
        if (eng[n].p) Snd.to(eng[n].p, n === 'a1' ? pan * 0.4 : pan, t, 0.12);
    }
    s(eng.roll.g, k * o.roll * (o.inside ? 1.3 : 0.6));
    s(eng.fire.g, k * o.fire * 0.6);
    const r = o.rain || 0;
    Snd.rain(r, o.inside, o.V);
    s(eng.rn1.g, r * (o.inside ? 0.022 + Math.min(0.07, o.V * 0.0005) : 0.05));
    s(eng.rn2.g, r * (o.inside ? 0.05 + Math.min(0.14, o.V * 0.001) : 0.035));
  };
  /* rain: every drop is its own small knock. One loop of single fat drops, one of fine patter, one of drumming on the metal roof; how loud each is depends on where you sit and how fast you fly */
  let rn3 = null;
  const drops = (n, sec, fn) => {
    const r = ac.sampleRate,
      N = (r * sec) | 0,
      b = ac.createBuffer(2, N, r),
      L = b.getChannelData(0),
      Q = b.getChannelData(1);
    for (let k = 0; k < n; k++) {
      const o = fn(),
        at = (Math.random() * N) | 0,
        p = Math.random(),
        l = Math.sqrt(1 - p),
        q = Math.sqrt(p),
        m = Math.min(N, (o.len * r) | 0),
        f = (o.f * TAU) / r,
        f2 = (o.f2 * TAU) / r,
        d = Math.exp(-1 / (o.t * r)),
        d2 = Math.exp(-1 / (o.t2 * r)),
        dn = Math.exp(-1 / (0.0007 * r));
      let e = o.a,
        e2 = o.a * o.k,
        en = o.a * o.n;
      for (let i = 0; i < m; i++) {
        const v = Math.sin(i * f) * e + Math.sin(i * f2) * e2 + (Math.random() * 2 - 1) * en,
          j = (at + i) % N;
        L[j] += v * l;
        Q[j] += v * q;
        e *= d;
        e2 *= d2;
        en *= dn;
      }
    }
    return b;
  };
  Snd.rain = (k, in_, v) => {
    if (!ac) return;
    if (!rn3) {
      if (!k) return;
      const R = Math.random,
        mk = (b, hp, lp) => {
          const s = ac.createBufferSource(),
            h = ac.createBiquadFilter(),
            l = ac.createBiquadFilter(),
            g = ac.createGain();
          s.buffer = b;
          s.loop = !0;
          h.type = 'highpass';
          h.frequency.value = hp;
          l.type = 'lowpass';
          l.frequency.value = lp;
          g.gain.value = 0;
          s.connect(h).connect(l).connect(g).connect(mas);
          s.start(0, R() * 3);
          return { g: g.gain, l: l.frequency, r: s.playbackRate };
        };
      rn3 = {
        /* pat, pat, pat on the pane */ a: mk(
          drops(430, 6.1, () => ({
            a: 0.05 + 0.5 * Math.pow(R(), 4),
            f: 900 + R() * 2400,
            t: 0.0016 + R() * 0.003,
            f2: 190 + R() * 240,
            t2: 0.006 + R() * 0.01,
            k: 0.55,
            n: 0.7,
            len: 0.06,
          })),
          160,
          7500,
        ),
        b: mk(
          drops(5200, 5.3, () => ({
            a: 0.02 + 0.11 * Math.pow(R(), 3),
            f: 1500 + R() * 4200,
            t: 0.0008 + R() * 0.0014,
            f2: 420 + R() * 500,
            t2: 0.003,
            k: 0.3,
            n: 0.8,
            len: 0.02,
          })),
          500,
          9000,
        ),
        c: mk(
          drops(2600, 7.3, () => ({
            a: 0.03 + 0.12 * R(),
            f: 150 + R() * 260,
            t: 0.008 + R() * 0.012,
            f2: 70 + R() * 60,
            t2: 0.02,
            k: 0.8,
            n: 0.12,
            len: 0.09,
          })),
          60,
          900,
        ),
      };
    }
    const t = ac.currentTime,
      s = (p, x) => p.setTargetAtTime(x, t, 0.12),
      w = clamp(v / 90, 0, 1.6),
      gs = 0.82 + 0.18 * Math.sin(G.t * 0.7) * Math.sin(G.t * 0.31 + 1);
    s(rn3.a.g, k * gs * (in_ ? 0.62 + 0.5 * w : 0.09));
    s(rn3.b.g, k * gs * (in_ ? 0.42 + 0.85 * w : 0.16));
    s(rn3.c.g, k * (in_ ? 0.55 + 0.55 * w : 0.02));
    s(rn3.a.r, 1 + 0.12 * w);
    s(rn3.b.r, 1 + 0.22 * w);
  };
  Snd.wipe = (d) => {
    if (!ac) return;
    const t = ac.currentTime,
      s = noise(),
      f = ac.createBiquadFilter(),
      g = ac.createGain(),
      o = ac.createOscillator(),
      m = ac.createGain();
    f.type = 'bandpass';
    f.Q.value = 3.2;
    f.frequency.setValueAtTime(d ? 620 : 820, t);
    f.frequency.linearRampToValueAtTime(d ? 1150 : 560, t + 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.12);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.56);
    o.frequency.value = 34;
    m.gain.value = 0.02;
    o.connect(m).connect(g.gain);
    s.connect(f).connect(g).connect(mas);
    s.start(t, Math.random());
    s.stop(t + 0.58);
    o.start(t);
    o.stop(t + 0.58);
  };
  /* pausing the game stops every sound at once; starting over cuts off what is still ringing */
  let fz = 0;
  Snd.freeze = (v) => {
    fz = v ? 1 : 0;
    if (!ac) return;
    v ? ac.suspend?.() : ac.resume?.();
  };
  /* While the sound stands still (paused, or the browser has not let it start yet) its clock does too, and every wish for a new loudness is put behind all the others of that same moment and
     none is ever carried out: some thirty in every picture. After a few minutes that alone took three milliseconds of each. Of one moment only the last wish counts */
  if (window.AudioParam) {
    const P = AudioParam.prototype,
      f = P.setTargetAtTime,
      last = new WeakMap();
    P.setTargetAtTime = function (v, t, k) {
      if (last.get(this) === t) this.cancelScheduledValues(t);
      else last.set(this, t);
      return f.call(this, v, t, k);
    };
  }
  /* and when the browser held it back at first, the next click or key lets it go */
  for (const e of ['pointerdown', 'keydown'])
    addEventListener(e, () => ac && !fz && ac.state === 'suspended' && ac.resume().catch(() => {}), !0);
  Snd.hush = () => {
    for (const s of LV)
      try {
        s.stop();
      } catch {}
    LV.clear();
  };
  Snd.mute = () => {
    try {
      vSrc?.stop();
    } catch {}
    vEnd = 0;
    for (const k in Snd.loops) Snd.loop(k, 0);
  };
}
