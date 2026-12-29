/* When Zero is nearly done for, a song starts, and it plays to its end whatever happens then.
   The song he asked for belongs to somebody: it is not in the game, YouTube plays it, in YouTube's own small player. Where a page may not show that player, the game plays a piece of its own */
const Sg = { on: 0, how: '' };
{
  const ID = 'rxujUNqNUSU',
    HOST = 'https://www.youtube-nocookie.com';
  let box = null,
    fr = null,
    ok = 0,
    no = 0,
    t0 = 0,
    vol = -1,
    held = 0,
    low = 0,
    own = null;
  const loud = () => (Snd.on ? Snd.v : 0);
  const say = (func, ...args) => fr?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  addEventListener('securitypolicyviolation', (e) => {
    if (/youtube/.test(e.blockedURI || '')) no = 1;
  });
  addEventListener('message', (e) => {
    if (!fr || e.source !== fr.contentWindow || typeof e.data !== 'string') return;
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    ok = 1;
    if (m.event === 'onError') no = 1;
    const s = m.event === 'onStateChange' ? m.info : m.info?.playerState;
    if (s === 1) Sg.run = 1;
    if (s === 0 && Sg.on && Sg.run) done();
  });
  /* got ready while he still has some strength left, so that it is there at once */
  const ready = () => {
    if (fr || no) return;
    box = document.createElement('div');
    box.id = 'song';
    box.style.cssText = 'position:fixed;right:18px;bottom:64px;width:214px;height:200px;z-index:2;border-radius:10px;overflow:hidden;box-shadow:0 6px 24px #0009;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .5s';
    fr = document.createElement('iframe');
    fr.tabIndex = -1;
    fr.title = 'YouTube';
    fr.allow = 'autoplay; encrypted-media';
    fr.referrerPolicy = 'strict-origin-when-cross-origin';
    fr.style.cssText = 'width:100%;height:100%;border:0;display:block';
    fr.onload = () => {
      const hi = () => fr && !ok && (fr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'), setTimeout(hi, 250));
      hi();
    };
    fr.src = `${HOST}/embed/${ID}?enablejsapi=1&playsinline=1&rel=0&controls=0&disablekb=1&fs=0${/^http/.test(location.origin) ? '&origin=' + encodeURIComponent(location.origin) : ''}`;
    box.append(fr);
    document.body.append(box);
    t0 = performance.now();
  };
  const away = () => {
    box?.remove();
    box = fr = null;
    ok = 0;
    vol = -1;
  };
  const done = () => {
    own?.stop();
    own = null;
    Sg.on = Sg.run = 0;
    away();
  };
  Sg.stop = done;
  const start = () => {
    Sg.on = 1;
    Sg.run = 0;
    Sg.t = performance.now();
    ready();
    Sg.how = 'y';
    say('playVideo');
  };
  const poll = () => {
    const m = G.mode ? G.mode() : 'menu',
      p = m === 'pause';
    if (m === 'menu') {
      if (Sg.on || fr) done();
      return;
    }
    const inIt = typeof Hr !== 'undefined' && Hr.on && !Hr.dead;
    if (inIt && Hr.hp < 65) ready();
    if (inIt && Hr.hp > 0 && Hr.hp < 30) {
      if (!low && !Sg.on) start();
      low = 1;
    } else if (Hr.hp > 40) low = 0;
    if (!Sg.on) return;
    if (Sg.how === 'y') {
      if (!Sg.run && !p) {
        say('playVideo');
        /* the player does not come, or may not play here */
        if (no || performance.now() - Math.max(t0, Sg.t) > 4500) {
          away();
          Sg.how = 'o';
          own = piece();
        }
      }
      if (box && Sg.run && box.style.opacity !== '1') (box.style.visibility = 'visible'), (box.style.opacity = '1');
      const v = Math.round(100 * loud());
      if (ok && v !== vol) (vol = v), say(v ? 'unMute' : 'mute'), say('setVolume', v);
    } else own?.vol(loud());
    if (p !== !!held) {
      held = p ? 1 : 0;
      if (own) own.hold(p);
      else if (Sg.run) say(p ? 'pauseVideo' : 'playVideo');
    }
  };
  setInterval(poll, 180);

  /* ================= the game's own piece: a fast dance in D minor, a minute and three quarters ================= */
  const piece = () => {
    let ac;
    try {
      ac = new AudioContext();
    } catch {
      return null;
    }
    const out = ac.createGain(),
      cp = ac.createDynamicsCompressor(),
      mus = ac.createGain(),
      S16 = 60 / 142 / 4,
      BARS = 62;
    mus.connect(cp);
    out.connect(cp);
    cp.connect(ac.destination);
    cp.threshold.value = -14;
    const nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
      nd = nz.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    /* room */
    const dl = ac.createDelay(1),
      fb = ac.createGain(),
      wet = ac.createGain();
    dl.delayTime.value = S16 * 3;
    fb.gain.value = 0.38;
    wet.gain.value = 0.3;
    dl.connect(fb).connect(dl);
    dl.connect(wet).connect(mus);
    const hz = (n) => 440 * 2 ** ((n - 69) / 12);
    const tone = (t, n, l, g, type, cut, det = 0, send = 0) => {
      const f = ac.createBiquadFilter(),
        a = ac.createGain();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cut, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.35), t + l);
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(g, t + 0.006);
      a.gain.setValueAtTime(g, t + l * 0.6);
      a.gain.linearRampToValueAtTime(0, t + l);
      for (const d of det ? [-det, 0, det] : [0]) {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = hz(n);
        o.detune.value = d;
        o.connect(f);
        o.start(t);
        o.stop(t + l + 0.02);
      }
      f.connect(a).connect(mus);
      if (send) a.connect(dl);
    };
    const hiss = (t, l, g, hp) => {
      const s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        a = ac.createGain();
      s.buffer = nz;
      f.type = 'highpass';
      f.frequency.value = hp;
      a.gain.setValueAtTime(g, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + l);
      s.connect(f).connect(a).connect(out);
      s.start(t, Math.random() * 0.5, l + 0.02);
    };
    const kick = (t, g) => {
      const o = ac.createOscillator(),
        a = ac.createGain();
      o.frequency.setValueAtTime(170, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
      a.gain.setValueAtTime(g, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(a).connect(out);
      o.start(t);
      o.stop(t + 0.28);
      /* everything else makes room for it */
      mus.gain.setValueAtTime(0.35, t);
      mus.gain.linearRampToValueAtTime(1, t + S16 * 3);
    };
    const CH = [[50, 57, 62, 65], [46, 58, 62, 65], [43, 55, 58, 62], [45, 57, 61, 64], [50, 57, 62, 65], [41, 57, 60, 65], [46, 58, 62, 65], [45, 57, 61, 67]],
      /* the tune: [step of sixteen, note, length] for eight bars */
      TU = [
        [[0, 74, 3], [3, 77, 3], [6, 76, 2], [8, 74, 4], [12, 81, 4]],
        [[0, 79, 6], [6, 77, 2], [8, 74, 6], [14, 70, 2]],
        [[0, 70, 3], [3, 74, 3], [6, 79, 4], [10, 77, 2], [12, 74, 4]],
        [[0, 76, 6], [6, 73, 2], [8, 69, 8]],
        [[0, 74, 3], [3, 77, 3], [6, 81, 2], [8, 86, 6], [14, 84, 2]],
        [[0, 81, 6], [6, 77, 2], [8, 84, 4], [12, 81, 4]],
        [[0, 82, 3], [3, 81, 3], [6, 77, 2], [8, 74, 4], [12, 77, 4]],
        [[0, 76, 4], [4, 73, 4], [8, 81, 8]],
      ];
    let bar = 0,
      T = ac.currentTime + 0.12;
    const put = () => {
      const c = CH[bar % 8],
        a = bar < 4,
        b = bar >= 4 && bar < 8,
        br = bar >= 40 && bar < 48,
        end = bar >= BARS - 1,
        full = !a && !b && !br && !end;
      for (let s = 0; s < 16; s++) {
        const t = T + s * S16;
        /* a heart, then the drum */
        if (a || br) s === 0 || s === 3 ? kick(t, 0.8) : 0;
        else if (b) (bar < 6 ? s % 4 === 0 : bar < 7 ? s % 2 === 0 : 1) && kick(t, 0.5);
        else if (full && s % 4 === 0) kick(t, 0.95);
        if (full && s % 4 === 2) hiss(t, 0.09, 0.22, 7500), tone(t, c[0] - 12, S16 * 1.8, 0.34, 'sawtooth', 700);
        if (full && s % 8 === 4) hiss(t, 0.18, 0.4, 1600);
        if (full && s % 2) hiss(t, 0.03, 0.08, 9500);
        if (!a && !end) tone(t, c[1 + ((s * 3 + (s >> 2)) % 3)] + 12, S16 * 0.9, br ? 0.05 : 0.075, 'square', br ? 1400 : 2600, 0, 1);
      }
      if (a || br) for (const n of c) tone(T, n, S16 * 16, 0.05, 'sawtooth', 900, 9);
      if (full && bar >= 16) for (const n of c.slice(1)) for (const s of [0, 3, 6, 10, 13]) tone(T + s * S16, n + 12, S16 * 1.6, 0.045, 'sawtooth', 4200, 14);
      if (full || br) for (const [s, n, l] of TU[bar % 8]) tone(T + s * S16, n, l * S16 * 0.95, br ? 0.09 : 0.12, br ? 'triangle' : 'sawtooth', br ? 3000 : 5200, br ? 0 : 11, 1);
      if (bar === 7 || bar === 47) for (let i = 0; i < 16; i++) hiss(T + i * S16, S16, 0.03 + 0.02 * i, 900 + 380 * i);
      if (bar === 8 || bar === 48) hiss(T, 1.6, 0.5, 3000);
      if (end) kick(T, 1), hiss(T, 2.4, 0.4, 2400), [38, 50, 57, 62, 65, 74].forEach((n) => tone(T, n, 2.6, 0.08, 'sawtooth', 3600, 10, 1));
      T += 16 * S16;
      bar++;
    };
    const o = {
      vol: (v) => cp.gain0 !== v && ((cp.gain0 = v), g.gain.setTargetAtTime(0.62 * v * v, ac.currentTime, 0.05)),
      hold: (p) => (p ? ac.suspend() : ac.resume()),
      stop: () => (clearInterval(iv), ac.close().catch(() => {})),
    };
    const g = ac.createGain();
    g.gain.value = 0;
    cp.disconnect();
    cp.connect(g).connect(ac.destination);
    const iv = setInterval(() => {
      while (bar < BARS && T < ac.currentTime + 2.2) put();
      if (bar >= BARS && ac.currentTime > T + 1.6 && Sg.on) done();
    }, 120);
    put();
    return o;
  };
  Sg.piece = piece;
}
