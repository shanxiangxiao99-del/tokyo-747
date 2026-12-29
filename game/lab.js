/* The test laboratory: index.html?lab=1 (add &q=0, 1 or 2 for low, high, ultra).
   A window beside the game that records everything by itself, runs tests, and packs all of it into one file for whoever analyses it.
   For programs: window.LAB (LAB.help()), title LAB READY / LAB BUSY / LAB DONE. index.html?lab=1&run=all does everything alone and ends with LAB DONE.
   Loaded only when asked for: the game itself never carries it. */
{
  const T = G.test,
    P = new URLSearchParams(location.search),
    clock = performance.now.bind(performance),
    now = () => clock(),
    r1 = (x) => Math.round(x * 10) / 10,
    r2 = (x) => Math.round(x * 100) / 100,
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    pct = (s, q) => s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0,
    el = (t, css, txt, par) => {
      const e = document.createElement(t);
      if (css) e.style.cssText = css;
      if (txt !== undefined) e.textContent = txt;
      par?.append(e);
      return e;
    };
  /* counted step by step nobody can wait for the other cores: all is worked out here, the same way every time */
  const raw = T.tick;
  T.tick = (...q) => {
    Fw.sync = 1;
    try {
      return raw(...q);
    } finally {
      Fw.sync = 0;
    }
  };
  const D = { about: {}, columns: ['tMs', 'frameMs', 'jsMs', 'drawCalls', 'triangles', 'housePieces', 'brokenHouses', 'grit', 'particles', 'heapMB', 'x', 'y', 'z', 'kmh', 'hidden'], frames: [], events: [], stops: [], tests: [], gpu: [], errors: [], late: [], pictures: {} };
  const T0 = now();
  const ev = (what, more) => D.events.push({ tMs: Math.round(now() - T0), what, ...(more || {}) });
  addEventListener('error', (e) => D.errors.push({ tMs: Math.round(now() - T0), error: String(e.message), at: (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno, stack: String(e.error?.stack || '').slice(0, 600) }));
  addEventListener('unhandledrejection', (e) => D.errors.push({ tMs: Math.round(now() - T0), error: 'promise ' + (e.reason?.message || e.reason) }));
  for (const k of ['warn', 'error']) {
    const f = console[k];
    console[k] = (...a) => (D.errors.length < 300 && D.errors.push({ tMs: Math.round(now() - T0), console: k, error: a.map(String).join(' ').slice(0, 300) }), f.apply(console, a));
  }
  document.addEventListener('visibilitychange', () => ev(document.hidden ? 'window hidden' : 'window back'));

  /* ================= who uses the processor: every function of every part of the game, timed from outside ================= */
  const parts = {};
  const reg = (n, f) => {
    try {
      const o = f();
      if (o && typeof o === 'object') parts[n] = o;
    } catch {}
  };
  reg('Bd', () => Bd); reg('Fw', () => Fw); reg('Br', () => Br); reg('Wr', () => Wr); reg('Dm', () => Dm); reg('Sh', () => Sh); reg('Gt', () => Gt); reg('Gs', () => Gs);
  reg('Fx', () => Fx); reg('Fg', () => Fg); reg('Du', () => Du); reg('City', () => City); reg('Snd', () => Snd); reg('Nw', () => Nw); reg('Atc', () => Atc); reg('Jet', () => Jet);
  reg('Bl', () => Bl); reg('Of', () => Of); reg('Ash', () => Ash); reg('Cars', () => Cars); reg('Fl', () => Fl); reg('Str', () => Str); reg('Lv', () => Lv); reg('Ic', () => Ic);
  reg('Hud', () => Hud); reg('Fj', () => Fj); reg('Rx', () => Rx); reg('Rp', () => Rp); reg('Ft', () => Ft); reg('Po', () => Po); reg('Cab', () => Cab); reg('Cw', () => Cw);
  reg('Pit', () => Pit); reg('Rn', () => Rn); reg('Wd', () => Wd); reg('Nk', () => Nk); reg('Vs', () => Vs); reg('Ld', () => Ld); reg('Rs', () => Rs); reg('Bk', () => Bk); reg('Dg', () => Dg); reg('St', () => St); reg('Tw', () => Tw);
  const prof = { on: 0, un: [], now: {}, sum: {}, frames: 0, stack: [] };
  const profile = (on) => {
    if (on === !!prof.on) return;
    prof.on = on ? 1 : 0;
    for (const f of prof.un) f();
    prof.un.length = 0;
    prof.stack.length = 0;
    if (!on) return;
    for (const n in parts)
      for (const k of Object.keys(parts[n])) {
        const d = Object.getOwnPropertyDescriptor(parts[n], k),
          f = d?.value;
        if (typeof f !== 'function' || !d.writable || /^class/.test(Function.prototype.toString.call(f).slice(0, 6))) continue;
        const id = n + '.' + k,
          st = prof.stack;
        let depth = 0;
        const w = function (...a) {
          const outer = depth++ === 0,
            t = now();
          st.push(0);
          try {
            return f.apply(this, a);
          } finally {
            const all = now() - t,
              kids = st.pop() || 0;
            if (st.length) st[st.length - 1] += all;
            const e = prof.now[id] || (prof.now[id] = [0, 0, 0]);
            depth--;
            /* Inclusive time covers recursive calls once; self and call count
               still include every invocation. */
            if (outer) e[0] += all;
            e[1] += all - kids;
            e[2]++;
          }
        };
        Object.assign(w, f);
        parts[n][k] = w;
        prof.un.push(() => parts[n][k] === w && (parts[n][k] = f));
      }
  };
  const top = (o, n, i = 1) => Object.entries(o).sort((a, b) => b[1][i] - a[1][i]).slice(0, n);

  /* ================= every single frame ================= */
  let last = 0,
    was = null /* what the picture before had to do: the time from picture to picture belongs to that one */,
    hid = 0,
    stepping = 0,
    live = [];
  document.addEventListener('visibilitychange', () => (hid = 1));
  const each = (t) => {
    requestAnimationFrame(each);
    const js = now() - t;
    if (last && was) {
      const dt = t - last,
        m = performance.memory;
      const row = [Math.round(t - T0), r1(dt), r1(was.js), Fx.calls | 0, Fx.tris | 0, Bd.m?.[0]?.geometry.instanceCount | 0, Bd.L.length, Gt.n | 0, Fx.parts?.length | 0, m ? Math.round(m.usedJSHeapSize / 1e6) : 0, Math.round(S.pos.x), Math.round(S.pos.y), Math.round(S.pos.z), Math.round(S.V * 3.6), hid];
      if (D.frames.length < 40000) D.frames.push(row);
      live.push([dt, was.js]);
      if (live.length > 420) live.shift();
      if (dt > 40 && !hid && D.stops.length < 400)
        D.stops.push({ tMs: row[0], ms: r1(dt), jsMs: r1(was.js), slowest: prof.on ? top(was.f, 10).map(([k, v]) => `${k} self ${r1(v[1])} ms, all ${r1(v[0])} ms, ${v[2]}x`) : 'profile is off', pieces: row[5], houses: row[6], heapMB: row[9], wreck: !!S.wreck });
      hid = 0;
    }
    last = t;
    was = { js, f: prof.now };
    if (prof.on && !stepping) {
      prof.frames++;
      for (const k in prof.now) {
        const v = prof.now[k],
          s = prof.sum[k] || (prof.sum[k] = [0, 0, 0, 0]);
        s[0] += v[0];
        s[1] += v[1];
        s[2] += v[2];
        s[3] = Math.max(s[3], v[1]);
      }
      prof.now = {};
    }
  };
  requestAnimationFrame(each);
  setInterval(() => {
    const g = Fx.gpu || {};
    if (Object.keys(g).length && D.gpu.length < 4000) D.gpu.push({ tMs: Math.round(now() - T0), ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k, r2(+v)])) });
  }, 1000);

  /* ================= looks into the engine ================= */
  /* everything the next picture draws, largest first */
  const draws = () => {
    const R = T.R,
      raw = R.renderBufferDirect,
      by = new Map();
    R.renderBufferDirect = (c, s, g, m, o, gr) => {
      const a = R.info.render.triangles,
        b = now();
      raw(c, s, g, m, o, gr);
      const d = R.info.render.triangles - a;
      let p = o,
        n = o.name;
      while (!n && p.parent) (p = p.parent), (n = p.name);
      const k = [n || o.type, m.name || m.type, Object.keys(g.attributes).join(',')].join(' | '),
        e = by.get(k) || { what: k, triangles: 0, calls: 0, instances: 0, cpuMs: 0 };
      e.triangles += d;
      e.calls++;
      e.instances += g.isInstancedBufferGeometry ? g.instanceCount : o.count || 1;
      e.cpuMs += now() - b;
      by.set(k, e);
    };
    try {
      T.render(0.001);
    } finally {
      R.renderBufferDirect = raw;
    }
    return [...by.values()].sort((a, b) => b.triangles - a.triangles).map((e) => ({ ...e, cpuMs: r2(e.cpuMs) }));
  };
  const memory = () => {
    const seen = new Set(),
      by = {},
      tex = new Map();
    let geo = 0;
    G.scene.traverse((o) => {
      const g = o.geometry;
      if (g && !seen.has(g)) {
        seen.add(g);
        let n = g.index?.array?.byteLength || 0;
        for (const k in g.attributes) {
          const a = (g.attributes[k].data || g.attributes[k]).array;
          if (a && !seen.has(a)) seen.add(a), (n += a.byteLength);
        }
        geo += n;
        const k = o.name || o.parent?.name || o.type;
        by[k] = (by[k] || 0) + n;
      }
      for (const m of [].concat(o.material || []))
        for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map((u) => u?.value)])
          if (v?.isTexture && !tex.has(v)) tex.set(v, [v.image?.width | 0, v.image?.height | 0, v.name || (v.image?.src || '').split('/').pop() || '', !!v.generateMipmaps]);
    });
    const t = [...tex.values()].map(([w, h, n, m]) => ({ name: n, w, h, mips: m, aboutMB: r1((w * h * 4 * (m ? 1.33 : 1)) / 1e6) })).sort((a, b) => b.aboutMB - a.aboutMB);
    return { heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null, geometryMB: r1(geo / 1e6), geometryTop: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => ({ name: k, MB: r1(v / 1e6) })), texturesMB: r1(t.reduce((a, b) => a + b.aboutMB, 0)), texturesTop: t.slice(0, 25), three: { ...T.R.info.memory, programs: T.R.info.programs.length } };
  };
  const cv = document.createElement('canvas');
  const grab = (w, q) => {
    const v = T.R.domElement;
    cv.width = w;
    cv.height = Math.round((w * v.height) / v.width);
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(v, 0, 0, cv.width, cv.height);
    return q ? cv.toDataURL('image/jpeg', q) : c.getImageData(0, 0, cv.width, cv.height).data;
  };
  const shot = (name) => {
    T.render(0.001);
    return (D.pictures[name || 'picture ' + (Object.keys(D.pictures).length + 1)] = grab(1280, 0.85));
  };
  /* does the picture tremble? The world stands, the camera stands or glides, and picture is compared with picture */
  const flicker = async (name = 'flicker', slide = 0) => {
    const c = G.cam,
      p = c.position.clone(),
      d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion),
      side = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion),
      fix = G.fix,
      N = 24,
      ch = [];
    let a = null,
      heat = null;
    for (let i = 0; i < N + 20; i++) {
      const q = p.clone().addScaledVector(side, slide * i);
      G.fix = [q.x, q.y, q.z, q.x + d.x * 100, q.y + d.y * 100, q.z + d.z * 100, c.fov, c.near];
      await new Promise((r) =>
        requestAnimationFrame(() => {
          T.render(1 / 60);
          if (i >= 20) {
            const b = grab(960);
            if (a) {
              heat ??= new Uint16Array(b.length / 4);
              let n = 0;
              for (let k = 0; k < b.length; k += 4) {
                const e = Math.max(Math.abs(b[k] - a[k]), Math.abs(b[k + 1] - a[k + 1]), Math.abs(b[k + 2] - a[k + 2]));
                if (e > 12) n++, (heat[k / 4] += e);
              }
              ch.push(n);
            }
            a = b;
          }
          r();
        }),
      );
    }
    G.fix = fix;
    const x = cv.getContext('2d'),
      im = x.createImageData(cv.width, cv.height);
    for (let k = 0; k < heat.length; k++) (im.data[k * 4] = Math.min(255, heat[k])), (im.data[k * 4 + 1] = Math.min(255, heat[k] / 6)), (im.data[k * 4 + 3] = 255);
    x.putImageData(im, 0, 0);
    D.pictures[name + ' heat map'] = cv.toDataURL('image/jpeg', 0.8);
    const o = { name, kind: 'flicker', slideMetresPerFrame: slide, comparedPictures: ch.length, changedPixelsPerPicture: Math.round(ch.reduce((a, b) => a + b, 0) / ch.length), ofPixels: heat.length, percent: r2((100 * ch.reduce((a, b) => a + b, 0)) / ch.length / heat.length), note: 'cars, people and water move too: compare the same place before and after, never one number alone' };
    D.tests.push(o);
    return o;
  };

  /* ================= tests ================= */
  const stat = (name, a, b, more) => {
    const F = D.frames.slice(a, b).filter((f) => !f[14]),
      s = F.map((f) => f[1]).sort((x, y) => x - y),
      j = F.map((f) => f[2]).sort((x, y) => x - y),
      sum = s.reduce((x, y) => x + y, 0);
    const o = { name, kind: 'frames', fromMs: F[0]?.[0], toMs: F[F.length - 1]?.[0], frames: F.length, fps: r1((F.length * 1000) / (sum || 1)), frameMs: { median: pct(s, 0.5), p95: pct(s, 0.95), p99: pct(s, 0.99), worst: s[s.length - 1] }, jsMs: { median: pct(j, 0.5), p95: pct(j, 0.95), p99: pct(j, 0.99), worst: j[j.length - 1] }, over33: s.filter((x) => x > 33).length, over50: s.filter((x) => x > 50).length, drawCallsMax: Math.max(0, ...F.map((f) => f[3])), trianglesMax: Math.max(0, ...F.map((f) => f[4])), brokenHouses: Bd.L.length, heapMB: F[F.length - 1]?.[9], gpuPasses: D.gpu[D.gpu.length - 1] || 'no graphics clock in this browser', ...more };
    D.tests.push(o);
    return o;
  };
  const watch = async (name, sec, more) => {
    /* the list holds 40000 pictures, about nine minutes. Once it was full, every further test waited for pictures that never came: the oldest make room */
    const over = D.frames.length + Math.ceil(sec * 200) - 40000;
    if (over > 0) D.frames.splice(0, over);
    const a = D.frames.length;
    ev('start ' + name);
    prof.sum = {};
    prof.frames = 0;
    const t = now();
    while (now() - t < sec * 1000 || D.frames.length - a < 5) await wait(100);
    const o = stat(name, a, D.frames.length, more?.());
    if (prof.on && prof.frames) o.functions = top(prof.sum, 30).map(([k, v]) => ({ name: k, selfMsPerFrame: r2(v[1] / prof.frames), allMsPerFrame: r2(v[0] / prof.frames), callsPerFrame: r1(v[2] / prof.frames), worstSelfMs: r1(v[3]) }));
    ev('end ' + name);
    return o;
  };
  const place = { x: 3479.9, y: 227.7, z: -7102.5, hdg: 336, kmh: 864, dive: 22 };
  const crash = async (o = {}, sec = 12, name = 'crash') => {
    const c = { ...place, ...o };
    T.begin('free');
    await wait(1500);
    const put = () => {
      S.set(c.x, c.y, c.z, c.hdg, c.kmh / 3.6, { thr: 1, gear: 0, pitch: -c.dive, path: -c.dive });
      return S.pos.clone();
    };
    const p = put();
    await wait(250);
    if (S.pos.distanceTo(p) > 400) put();
    const r = await watch(name, sec, () => ({ start: c, hit: targetHit(c), wreck: !!S.wreck, why: S.why || '', hitKmh: Math.round((S.hitV || 0) * 3.6) }));
    r.drawnNow = draws().slice(0, 20);
    shot(name);
    return r;
  };
  /* while a test counts, the game itself stands still, and chance is no chance: the same start gives the same crash, or a comparison would compare luck */
  const rafN = window.requestAnimationFrame.bind(window),
    rndN = Math.random,
    held = [];
  let hold = false,
    fairT = 0;
  window.requestAnimationFrame = (f) => (hold ? (held.push(f), 0) : rafN(f));
  const still = async (on, fair) => {
    if (on) {
      hold = true;
      await new Promise((q) => rafN(() => rafN(q)));
      /* the game spends less where time is short. In a comparison its clock stands still inside a step: the same work both times, however busy the computer is */
      if (fair) {
        fairT = clock();
        performance.now = () => fairT;
      }
      let a = 747;
      Math.random = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    } else {
      Math.random = rndN;
      delete performance.now;
      hold = false;
      last = 0;
      for (const f of held.splice(0)) rafN(f);
    }
  };
  /* did it hit the target, not just wreck somewhere or smash houses on the way past?
     S.wreck alone said NOTHING for twins rounds with houses 68 (clipped houses behind
     the gap, never wrecked) and said hit for rounds that threaded the gap and wrecked
     hundreds of metres beyond it (houses 68, no marker). The target counts as hit when
     the wreck impact point lands within r of the aim point, or a smashed building's
     centre stands within r of it (a clipped target that never wrecked the aircraft).
     No aim point (plain steps/crash): the old S.wreck meaning, unchanged. */
  const targetHit = (c) => {
    if (!c?.at) return !!S.wreck;
    const pt = S.impact?.pt;
    /* house targets carry the building's identity (its city set and
       index, the same pair Bd.smash records as B.r/B.k): the target
       counts only if that building itself was taken over, or the
       wreck impact point lands in its own footprint. The old radius
       rule also counted a neighbour smashed within 90 m, or a wreck
       80 m past a 20 m house, as hitting it. Landmarks have no city
       tuple to identify, so they keep the radius rule below. */
    if (c.id) {
      if (Bd.L.some((B) => B.r === c.id.set && B.k === c.id.idx)) return true;
      if (S.wreck && pt) {
        const [bx, bz, w, d, ang, tp, y0] = c.id.box,
          dx = pt.x - bx,
          dz = pt.z - bz,
          co = Math.cos(ang),
          si = Math.sin(ang);
        if (
          Math.abs(co * dx + si * dz) <= w / 2 + 2 &&
          Math.abs(-si * dx + co * dz) <= d / 2 + 2 &&
          pt.y <= tp + 2 &&
          pt.y >= y0 - 2
        )
          return true;
      }
      return false;
    }
    const R = c.r || 90;
    if (S.wreck && pt && Math.hypot(pt.x - c.at[0], pt.z - c.at[1]) <= R) return true;
    return Bd.L.some((B) => Math.hypot(B.x - c.at[0], B.z - c.at[1]) <= R);
  };
  /* the same crash in 300 equal steps, worked out without drawing: tells which function is slow on any computer, with or without a graphics card */
  const steps = async (o = {}, n = 300, name = 'steps without drawing', fair = false) => {
    const c = { ...place, ...o },
      L = [],
      worst = [];
    await still(true, fair);
    try {
    /* free flight never starts twice running at the same place: begun twice, every run that counts starts at the same one */
    if (fair) {
      T.begin('free');
      await wait(60);
    }
    T.begin('free');
    await wait(60);
    S.set(c.x, c.y, c.z, c.hdg, c.kmh / 3.6, { thr: 1, gear: 0, pitch: -c.dive, path: -c.dive });
    if (fair) {
      /* whatever the run before has left behind in clocks and counters */
      G.t = 1000;
      G.rdt = 0.0167;
      G.phys = 0;
      Wr.ms = 0;
      S.sn = 1;
    }
    prof.sum = {};
    stepping = 1;
    for (let i = 0; i < n; i++) {
      prof.now = {};
      fairT += 16.7;
      const a = now();
      if (fair) (G.phys = 0), (G.rdt = 0.0167);
      T.tick(1 / 60, 1 / 60);
      const d = now() - a;
      L.push(d);
      if (prof.on) {
        worst.push([d, i, prof.now]);
        worst.sort((a, b) => b[0] - a[0]);
        worst.length = Math.min(worst.length, 5);
        for (const k in prof.now) {
          const v = prof.now[k],
            s = prof.sum[k] || (prof.sum[k] = [0, 0, 0, 0]);
          for (let q = 0; q < 3; q++) s[q] += v[q];
          s[3] = Math.max(s[3], v[1]);
        }
      }
      if (i === 5) T.render(1 / 60);
      if (i % 60 === 59) await wait(0);
    }
    } finally {
      stepping = 0;
      await still(false);
    }
    const s = [...L].sort((a, b) => a - b);
    const r = { name, kind: 'steps', start: c, steps: n, stepMs: { median: r1(pct(s, 0.5)), p95: r1(pct(s, 0.95)), p99: r1(pct(s, 0.99)), worst: r1(s[n - 1]) }, sumMs: Math.round(L.reduce((a, b) => a + b, 0)), hit: targetHit(c), wreck: !!S.wreck, impactM: c.at && S.impact?.pt ? Math.round(Math.hypot(S.impact.pt.x - c.at[0], S.impact.pt.z - c.at[1])) : null, brokenHouses: Bd.L.length, everyStepMs: L.map(r1) };
    if (prof.on) {
      r.functions = top(prof.sum, 40).map(([k, v]) => ({ name: k, selfMsPerStep: r2(v[1] / n), allMsPerStep: r2(v[0] / n), callsPerStep: r1(v[2] / n), worstSelfMs: r1(v[3]) }));
      r.worstSteps = worst.map(([d, i, f]) => ({ step: i, ms: r1(d), functions: top(f, 10).map(([k, v]) => `${k} self ${r1(v[1])} ms, all ${r1(v[0])} ms, ${v[2]}x`) }));
    }
    prof.now = {};
    prof.sum = {};
    prof.frames = 0;
    D.tests.push(r);
    return r;
  };
  /* Zero, worked out without drawing: always the same way, the same keys at the same moments. Three seconds of sprint through the houses, the singularity, his domain, the starfall,
     then the dust settles. Tells which function is slow while a whole quarter breaks. Every part has a line of its own */
  const heroSteps = async (name = 'Zero without drawing') => {
    const PART = [['sprint', 0, 180], ['singularity F', 180, 420], ['domain V', 420, 800], ['starfall X', 800, 1160], ['after', 1160, 1400]],
      key = (t, k) => dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })),
      R0 = Math.random;
    let sd = 7;
    await still(true, true);
    const out = [];
    try {
      Math.random = () => {
        sd = (sd + 0x6d2b79f5) | 0;
        let t = Math.imul(sd ^ (sd >>> 15), 1 | sd);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      T.begin('hero');
      await wait(60);
      S.pos.set(-2600, 70, -900);
      Hr.yaw = -2.5;
      Hr.pit = -0.02;
      stepping = 1;
      for (const [part, i0, i1] of PART) {
        const L = [],
          worst = [];
        prof.sum = {};
        for (let i = i0; i < i1; i++) {
          if (i === 5) key('keydown', 'Shift');
          if (i === 178) key('keyup', 'Shift');
          for (const [n, k] of [[185, '4'], [425, 'v'], [805, '3']]) {
            if (i === n) (Hr.ult = Hr.ult2 = 100), (Hr.cd = {}), (Hr.pit = -0.12), key('keydown', k);
            if (i === n + 4) key('keyup', k);
          }
          Hr.hp = 100;
          prof.now = {};
          fairT += 16.7;
          G.phys = 0;
          const t = now();
          T.tick(1 / 60, 1 / 60);
          const d = now() - t;
          L.push(d);
          worst.push([d, i, prof.now]);
          worst.sort((x, y) => y[0] - x[0]);
          worst.length = Math.min(worst.length, 3);
          for (const k in prof.now) {
            const v = prof.now[k],
              s = prof.sum[k] || (prof.sum[k] = [0, 0, 0, 0]);
            for (let q = 0; q < 3; q++) s[q] += v[q];
            s[3] = Math.max(s[3], v[1]);
          }
          if (i % 40 === 39) await wait(0);
        }
        const n = L.length,
          s = [...L].sort((x, y) => x - y);
        const r = { name: name + ': ' + part, kind: 'steps', steps: n, stepMs: { median: r1(pct(s, 0.5)), p95: r1(pct(s, 0.95)), worst: r1(s[n - 1]) }, sumMs: Math.round(L.reduce((x, y) => x + y, 0)), brokenHouses: Bd.L.length, pieces: Sh.live };
        r.functions = top(prof.sum, 40).map(([k, v]) => ({ name: k, selfMsPerStep: r2(v[1] / n), allMsPerStep: r2(v[0] / n), callsPerStep: r1(v[2] / n), worstSelfMs: r1(v[3]) }));
        r.worstSteps = worst.map(([d, i, f]) => ({ step: i, ms: r1(d), functions: top(f, 10).map(([k, v]) => `${k} self ${r1(v[1])} ms, all ${r1(v[0])} ms, ${v[2]}x`) }));
        D.tests.push(r);
        out.push(r);
      }
    } finally {
      Math.random = R0;
      stepping = 0;
      prof.now = {};
      prof.sum = {};
      prof.frames = 0;
      await still(false);
    }
    return out;
  };
  /* ================= many different targets: landmarks, and houses of every kind picked from the town itself ================= */
  const targets = () => {
    const L = [{ name: 'the usual tower', ...place }];
    const aim = (name, x, z, h, w, id) => {
      /* from the side with the freest way in, at two thirds of its height, level.
         The 28 m floor must not put a low house's aim above its own roof: house style 8 low
         (h < 28) was overflown 3/3 in buildingsteps, wrecking on something else with houses 0. */
      const y = Math.min(Math.max(28, h * 0.66), Math.max(8, h - 6));
      let best = null;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU,
          dx = Math.sin(a),
          dz = -Math.cos(a);
        let hi = 0;
        for (let q = w * 0.7 + 60; q < 760; q += 28) hi = Math.max(hi, City.top(x - dx * q, z - dz * q, 0) || 0);
        if (!best || hi < best.hi) best = { hi, a, dx, dz };
      }
      const free = best.hi < y - 12;
      /* where something stands in the way it comes over it, in a dive */
      const up = free ? 0 : best.hi + 40 - y,
        far = 700,
        dive = free ? 0 : Math.atan2(up, far) * 57.3;
      L.push({ name, x: Math.round(x - best.dx * far), y: Math.round(y + (free ? 0 : up)), z: Math.round(z - best.dz * far), hdg: Math.round((best.a * 57.29578 + 360) % 360), kmh: 800, dive: Math.round(dive * 10) / 10, height: Math.round(h), at: [Math.round(x), Math.round(z)], r: Math.max(90, w), id });
    };
    try {
      /* landmarks whose middle is air: p[4] is the clear-circle radius, not the height, so aiming at the
         centre at two thirds of it flies between the twin towers, through the ring's hole, and between
         the iron tower's legs (3/3 NOTHING WAS HIT in buildingsteps). Aim at solid parts instead:
         twins one tower's centre (towers stand +-52 m along 0.5 rad, radius ~32 m at that height),
         ring the annulus material (hole radius ~81 m, outer ~153 m, hole centre ~134 m up),
         eiffel the shaft (soft proxy y ~193-336, half width ~28 m). Lab only; game collision untouched. */
      const SOLID = {
        twins: [Math.cos(0.5) * 52, Math.sin(0.5) * 52, 260],
        ring: [102, 56, 206],
        eiffel: [0, 0, 330],
      };
      for (const k in Vs.P0) {
        const p = Vs.P0[k];
        if (!(p[4] > 50)) continue;
        const s = SOLID[k];
        if (s) aim('landmark ' + k, p[0] + s[0], p[1] + s[1], s[2], 40);
        /* the wide, low ones are met near the ground, the others at two thirds */
        else aim('landmark ' + k, p[0], p[1], ['castle', 'tiananmen', 'opera'].includes(k) ? 36 : p[4], 40);
      }
      aim('landmark tokyoTower', Pl.TOWER[0], Pl.TOWER[1], 220, 40);
      aim('landmark skyTree', Pl.TREE[0], Pl.TREE[1], 400, 40);
    } catch {}
    /* one of each: style of the wall and size */
    const got = {};
    for (let i = 0; i < 2600; i++) {
      const x = -9000 + ((i * 7919) % 18000),
        z = -9000 + ((i * 104729) % 18000);
      for (const b of City.near(x, z) || []) {
        const [bx, bz, w, d, tp, , y0, set, idx] = b;
        if (y0 > GY + 3 || !set || Math.min(w, d) < 12) continue;
        const st = Math.floor(set.B?.[idx * 4 + 3] ?? 0),
          h = tp - y0,
          size = h > 180 ? 'very high' : h > 90 ? 'high' : h > 35 ? 'middle' : 'low',
          k = `style ${st} ${size}`;
        if (h < 14 || got[k]) continue;
        got[k] = 1;
        aim('house ' + k, bx, bz, h, Math.max(w, d), { set, idx, box: [bx, bz, w, d, b[5], tp, y0] });
      }
      if (Object.keys(got).length > 26) break;
    }
    return L;
  };
  /* through all of them: draw = true with real pictures, otherwise in equal steps without drawing */
  const buildings = async (draw, n = 40, sec = 8) => {
    const L = targets().slice(0, n),
      out = [];
    for (const c of L) {
      if (stopAll) break;
      const name = 'target: ' + c.name;
      aimed = c.name;
      const t = draw ? await crash(c, sec, name) : await steps(c, sec * 60, name);
      t.target = c.name;
      /* what a look at the result can tell */
      t.checks = checks(c);
      out.push(t);
    }
    return out;
  };
  /* mistakes that can be found by counting */
  let aimed = '';
  const checks = (c = null) => {
    const bad = [];
    if (![S.pos.x, S.pos.y, S.pos.z, S.V].every(isFinite)) bad.push('the aircraft has a position that is not a number');
    const I = Bd.I || {};
    let hang = 0,
      under = 0,
      nan = 0,
      nanFirst = -1;
    const at = Bd.at?.iP?.array,
      dd = Bd.at?.iD?.array,
      n = Bd.m?.[0]?.geometry.instanceCount | 0;
    if (at)
      for (let i = 0; i < n; i++) {
        /* an empty place still holds where its last piece lay (found by Dot) */
        if (dd?.[i * 4] === 0) continue;
        const x = at[i * 4],
          y = at[i * 4 + 1],
          z = at[i * 4 + 2];
        if (!isFinite(x + y + z)) {
          nan++;
          if (nanFirst < 0) nanFirst = i;
        }
        /* dead pieces are parked at y=-9999 (bldg.js hide); anything else below -60 is buried,
           including below the old -400 floor, which the deepest tunnelled pieces fell past uncounted.
           Shallow burial is judged against the support under the piece, not absolute y:
           more than 3 m under the heap surface, or under the ground/crater floor, counts.
           Water (floor -3, no heap, no crater) does not: pieces sink there on purpose.
           A bridge deck floor is capped at GY, so pieces under a bridge are not "buried".
           The heap caps at GY+15, so only pieces below GY+12 can be shallow-buried. */
        else if (y > -9000 && y < GY + 12) {
          if (y < -60) under++;
          else {
            const pile = Bd.pile(x, z);
            if (pile > GY + 0.02) {
              if (y < pile - 3) under++;
            } else if (y < GY - 3) {
              const fl = Sh.floor(x, z);
              if ((fl >= 0 || pile < GY - 0.02) && y < Math.min(fl, GY) - 3) under++;
            }
          }
        }
      }
    if (nan)
      bad.push(
        nan +
          ' pieces of houses have a position that is not a number' +
          /* which piece, so the next sighting says where it came from:
             state 1 standing (written by fall.js rooms), 2 flying, 3 rest, 4 riding */
          (nanFirst >= 0 ? ` (first #${nanFirst}, state ${Bd.ST?.[nanFirst]}, type ${Bd.at?.iD?.array[nanFirst * 4 + 3]})` : ''),
      );
    if (under) bad.push(under + ' pieces lie under the ground');
    void hang, I;
    /* same targetHit() as the NOTHING marker, so the two cannot disagree:
       wrecked beyond the target and clipped houses behind it both read as a miss */
    if (!targetHit(c)) bad.push(S.wreck && c?.at ? 'the aircraft wrecked, but not on the target' : 'the aircraft did not hit anything');
    else if (
      (!Bd.L.length || (c?.id && !Bd.L.some((B) => B.r === c.id.set && B.k === c.id.idx))) &&
      !/landmark/.test(c?.name ?? aimed)
    )
      bad.push('a hit, but no house was damaged');
    return bad.length ? bad : ['nothing wrong found by counting: look at the picture as well'];
  };

  /* ================= try a change in the running game, and measure whether it helps ================= */
  /* change: a function that changes something and returns the function that undoes it. Runs before, after, before, after, so that a busy computer does not decide */
  const compare = async (name, change, { pairs = 4, start = {}, n = 300 } = {}) => {
    const A = [],
      B = [],
      was0 = !!prof.on;
    profile(false);
    let ref = null,
      odd = 0;
    const once = async (L, tag) => {
      /* a crash goes one of a few ways, by a hair. Like is compared with like: one that went differently is flown again */
      for (let k = 0; k < 7; k++) {
        const t = await steps(start, n, name + ' ' + tag, true);
        if (ref === null || Math.abs(t.brokenHouses - ref) <= ref * 0.06 + 1) return void L.push(t);
        t.name += ' (went differently, not counted)';
        odd++;
      }
      throw new Error('LAB.compare: seven crashes in a row went differently, try another start');
    };
    await once([], 'warm-up, not counted');
    const W = [];
    await once(W, 'warm-up 2, not counted');
    ref = W[0].brokenHouses;
    for (let i = 0; i < pairs; i++) {
      await once(A, 'before ' + (i + 1));
      const undo = await change();
      try {
        await once(B, 'after ' + (i + 1));
      } finally {
        if (typeof undo === 'function') await undo();
        else D.errors.push({ tMs: Math.round(now() - T0), error: 'LAB.compare: the change gave back no undo function, the second half is not reliable' });
      }
    }
    profile(was0);
    const med = (L, f) => L.map(f).sort((x, y) => x - y)[L.length >> 1],
      line = (f) => {
        const a = med(A, f),
          b = med(B, f),
          lo = Math.min(...A.map(f)),
          hi = Math.max(...A.map(f));
        return { before: a, after: b, percent: r1((100 * (b - a)) / (a || 1)), spreadBefore: [lo, hi], clear: ![...A, ...B].every((t) => t.hit && t.brokenHouses > 0) ? 'NOT VALID: not every run hit a building' : !alike ? 'NOT COMPARABLE: the crashes were too different, see brokenHouses' : b < lo && b < a * 0.93 ? 'better' : b > hi && b > a * 1.07 ? 'worse' : 'no clear difference' };
      };
    /* flown past everything: then nothing was compared */
    const valid = [...A, ...B].every((t) => t.hit && t.brokenHouses > 0);
    const bh = [...A, ...B].map((t) => t.brokenHouses),
      same = new Set(bh).size === 1,
      alike = Math.max(...bh) <= Math.min(...bh) * 1.12 + 1;
    const o = { name, kind: 'compare', valid: valid && alike, pairs, sameCrashEveryTime: same, flownAgain: odd, brokenHouses: [...A, ...B].map((t) => t.brokenHouses), change: String(change).slice(0, 4000), medianMs: line((t) => t.stepMs.median), p95Ms: line((t) => t.stepMs.p95), worstMs: line((t) => t.stepMs.worst), sumMs: line((t) => t.sumMs), errorsNow: D.errors.length };
    D.tests.push(o);
    return o;
  };
  /* swaps one function of the game: LAB.compare('mine', () => LAB.swap(Bd, 'step', (old) => function (dt) { return old.call(this, dt); })) */
  const swap = (o, k, make) => {
    const old = o[k];
    o[k] = make(old);
    return () => (o[k] = old);
  };
  let stopAll = false;
  const MODES = { free: '自由飞行', tour: '起飞', land: '进场', fire: '发动机起火', jet: 'F-22' };
  const mode = async (m, sec = 8) => {
    T.begin(m);
    await wait(1500);
    const r = await watch(m, sec);
    r.drawnNow = draws().slice(0, 20);
    return r;
  };
  const JOBS = {
    modes: ['五个模式', async () => { for (const m in MODES) await mode(m); }],
    crash: ['撞楼 1 次', () => crash({}, 14, 'crash')],
    crash3: ['撞楼 3 次', async () => { for (let i = 1; i < 4; i++) await crash({}, 12, 'crash ' + i); }],
    again: ['连撞同一座塔 6 次', async () => { for (let i = 1; i < 7; i++) await crash({}, 7, 'same tower ' + i); }],
    steps: ['只算不画（没有显卡也准）', async () => { await steps({}, 300, 'steps without drawing 1'); await steps({}, 300, 'steps without drawing 2'); }],
    buildings: ['轮流撞各种楼（有画面）', () => buildings(true, 47, 8)],
    hero: ['超人：冲刺、奇点、零域、陨落（只算）', async () => { await heroSteps(); }],
    buildingsteps: ['轮流撞各种楼（只算）', () => buildings(false, 47, 6)],
    flicker: ['画面闪烁', async () => {
      T.begin('free');
      await wait(3000);
      shot('before flicker');
      await flicker('camera still', 0);
      await flicker('camera gliding slowly', 0.15);
      await flicker('camera gliding fast', 2);
    }],
    soak: ['连续飞 3 分钟', async () => { T.begin('free'); await wait(1500); await watch('three minutes', 180); }],
  };
  let busy = '';
  const run = async (k) => {
    if (busy) return 'busy: ' + busy;
    const L = k === 'all' ? (D.about.softwareDrawing ? ['steps'] : ['modes', 'steps', 'crash3', 'flicker']) : [k];
    for (const j of L) {
      if (!JOBS[j]) return 'unknown test, there are: all, ' + Object.keys(JOBS).join(', ');
      busy = j;
      document.title = 'LAB BUSY ' + j;
      try {
        await JOBS[j][1]();
      } catch (e) {
        D.errors.push({ tMs: Math.round(now() - T0), error: 'test ' + j + ': ' + (e.stack || e) });
      }
    }
    busy = '';
    stopAll = false;
    document.title = 'LAB DONE';
    draw();
    return D.tests.slice(-L.length * 5);
  };
  const about = () => {
    const gl = T.R.getContext(),
      x = gl.getExtension('WEBGL_debug_renderer_info'),
      /* asked once: the page has to wait for the card's answer, 2 to 23 ms, and the panel asked again once or twice a second while it was measuring */
      gpu = (about.gpu ??= String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    return (D.about = { game: document.querySelector('#new b')?.textContent, made: new Date().toISOString(), page: location.href, gpu, softwareDrawing: /SwiftShader|llvmpipe|Basic Render/i.test(gpu), quality: ['low', 'high', 'ultra'][G.level], picture: Fx.W + 'x' + Fx.H, window: innerWidth + 'x' + innerHeight, pixelRatio: devicePixelRatio, cores: navigator.hardwareConcurrency, browser: navigator.userAgent, loading: G.loaded, rehearsal: G.dry, sky: G.skyP?.k, settings: { ...(typeof Gx !== 'undefined' ? Gx.v : {}), fpsLimit: G.cap || 0 }, profileOn: !!prof.on, howToRead: 'frames: one row per picture, see columns. jsMs is the time of the main thread in that picture, frameMs from picture to picture: frameMs much longer than jsMs means the graphics card or the browser. stops: every picture over 40 ms with the slowest functions (self = without what it calls). The profile itself costs some time: compare only runs with the same setting. tests: results. gpu: milliseconds of the graphics card per step, once a second. If softwareDrawing is true the frame rates say nothing about the game.' });
  };
  const bundle = () => {
    about();
    D.late = (Fx.late || []).map((q) => q.slice(0, 5));
    D.memory = memory();
    try {
      D.diagnosis = Dg.lines(true).join('\n').slice(0, 20000);
    } catch {}
    return D;
  };
  const summary = () => {
    const a = about(),
      L = [`TOKYO 747 LAB  ${a.game}  ${a.quality}  ${a.picture}`, a.gpu + (a.softwareDrawing ? '  !! no real graphics card: frame rates do not count' : ''), `load: ${a.loading}`, ''];
    for (const t of D.tests) L.push(t.kind === 'flicker' ? `${t.name}: ${t.changedPixelsPerPicture} pixels change per picture (${t.percent} %)` : t.kind === 'compare' ? `${t.name}: median ${t.medianMs.before} -> ${t.medianMs.after} ms (${t.medianMs.clear}), p95 ${t.p95Ms.before} -> ${t.p95Ms.after} (${t.p95Ms.clear}), worst ${t.worstMs.before} -> ${t.worstMs.after} (${t.worstMs.clear})` : t.kind === 'steps' ? `${t.name}: per step ${t.stepMs.median}/${t.stepMs.p95}/${t.stepMs.worst} ms (median/p95/worst), sum ${t.sumMs} ms, houses ${t.brokenHouses}${t.hit ? '' : '  !! NOTHING WAS HIT, does not count'}${t.functions ? '\n    most time: ' + t.functions.slice(0, 8).map((f) => f.name + ' ' + f.selfMsPerStep).join(', ') + '\n    worst step: ' + t.worstSteps[0].functions.slice(0, 4).join('; ') : ''}` : `${t.name}: ${t.fps} fps, frame ${t.frameMs.median}/${t.frameMs.p99}/${t.frameMs.worst} ms (median/p99/worst), JS ${t.jsMs.median}/${t.jsMs.p99}/${t.jsMs.worst} ms, >33ms ${t.over33}, >50ms ${t.over50}, triangles ${r1(t.trianglesMax / 1e6)}M, houses ${t.brokenHouses}${t.hit === false ? '  !! NOTHING WAS HIT, does not count' : ''}, heap ${t.heapMB} MB${t.functions ? '\n    most time: ' + t.functions.slice(0, 6).map((f) => f.name + ' ' + f.selfMsPerFrame).join(', ') : ''}`);
    const bad = D.tests.filter((t) => t.checks && !/^nothing/.test(t.checks[0]));
    if (bad.length) L.push('', 'found by counting:');
    for (const t of bad) L.push('  ' + t.target + ': ' + t.checks.join('; '));
    const s = [...D.stops].sort((x, y) => y.ms - x.ms).slice(0, 12);
    if (s.length) L.push('', 'longest stops:');
    for (const q of s) L.push(`  ${q.ms} ms (JS ${q.jsMs}) at ${q.tMs} ms: ${[].concat(q.slowest).slice(0, 3).join('; ')}`);
    L.push('', 'errors: ' + (D.errors.length ? D.errors.slice(0, 10).map((e) => e.error).join('\n') : 'none'));
    return L.join('\n');
  };
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ summary: summary(), ...bundle() })], { type: 'application/json' }));
    a.download = `tokyo747-lab-${(D.about.game || '').replace(/[^\d.]/g, '')}-${D.about.quality}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  /* ================= the window ================= */
  const st = el('style', '', `#lab{position:fixed;top:0;right:0;bottom:0;width:min(430px,46vw);z-index:99999;background:#0a0e13f2;color:#d5dee6;font:12px/1.5 ui-monospace,Consolas,monospace;border-left:1px solid #2a3642;display:flex;flex-direction:column;user-select:text}
#lab[hidden]{display:none}#lab header{display:flex;gap:10px;align-items:baseline;padding:12px 14px;border-bottom:1px solid #1d2731}#lab header b{font-size:14px;color:#fff}#lab header i{font-style:normal;color:#7f909f;flex:1}
#lab .bd{overflow:auto;padding:12px 14px;flex:1}#lab h4{margin:16px 0 6px;font:600 11px ui-monospace,Consolas,monospace;color:#7f909f}#lab h4:first-child{margin-top:0}
#lab button{font:inherit;color:#d5dee6;background:#18222c;border:1px solid #2f3e4c;padding:5px 9px;cursor:pointer;margin:0 5px 5px 0;border-radius:3px}#lab button:hover{background:#22303d}#lab button.on{background:#1d4f7a;border-color:#3b82bd;color:#fff}#lab button:disabled{opacity:.45;cursor:default}
#lab .big{background:#e6eef5;color:#0a0e13;border-color:#e6eef5;font-weight:600}#lab .big:hover{background:#fff}#lab canvas{width:100%;height:96px;display:block;background:#0f151c}#lab table{width:100%;border-collapse:collapse}#lab td{padding:1px 0;vertical-align:top}#lab td+td{text-align:right;font-variant-numeric:tabular-nums}
#lab input{width:62px;font:inherit;color:#d5dee6;background:#0f151c;border:1px solid #2f3e4c;padding:3px 5px}#lab label{display:inline-block;margin:0 8px 6px 0;color:#7f909f}#lab pre{margin:0;white-space:pre-wrap;word-break:break-word}#labo{position:fixed;right:10px;top:50%;z-index:99999}`);
  document.head.append(st);
  const box = el('div');
  box.id = 'lab';
  for (const k of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'wheel', 'click']) box.addEventListener(k, (e) => e.stopPropagation());
  const hd = el('header', '', undefined, box);
  el('b', '', '测试实验室', hd);
  const sub = el('i', '', '', hd);
  const hide = el('button', 'margin:0', '收起', hd);
  const bd = el('div', '', undefined, box);
  bd.className = 'bd';
  const sect = (t) => (el('h4', '', t, bd), el('div', '', undefined, bd));
  const pack = sect('打包');
  const b1 = el('button', '', '下载全部数据', pack);
  b1.className = 'big';
  b1.onclick = save;
  const b2 = el('button', '', '复制摘要', pack);
  b2.onclick = async () => {
    try {
      await navigator.clipboard.writeText(summary());
      b2.textContent = '已复制';
    } catch {
      b2.textContent = '复制不了，请从下面选取';
    }
    setTimeout(() => (b2.textContent = '复制摘要'), 1800);
  };
  const b3 = el('button', '', '加一张截图', pack);
  b3.onclick = () => (shot(), (b3.textContent = '已加入 ' + Object.keys(D.pictures).length + ' 张'));
  const gr = sect('现在：每帧用时');
  const cg = el('canvas', '', undefined, gr);
  cg.width = 840;
  cg.height = 192;
  const lt = el('table', 'margin-top:6px', undefined, gr);
  const tb = sect('自动测试');
  const bt = [];
  for (const [k, n] of [['all', '全部（约 3 分钟）'], ...Object.entries(JOBS).map(([k, v]) => [k, v[0]])]) {
    const b = el('button', '', n, tb);
    b.dataset.run = k;
    b.onclick = () => (b.blur(), run(k));
    bt.push(b);
  }
  const bs = el('button', '', '停', tb);
  bs.onclick = () => (stopAll = true);
  const fl = sect('自己飞');
  for (const m in MODES) {
    const b = el('button', '', MODES[m], fl);
    b.dataset.mode = m;
    b.onclick = () => (b.blur(), T.begin(m), ev('mode ' + m));
  }
  const b5 = el('button', '', '记录 10 秒', fl);
  b5.onclick = () => (b5.blur(), watch('own flight', 10).then(draw));
  const cu = sect('自己定怎么撞');
  const IN = {};
  for (const [k, n] of [['x', '东'], ['y', '高'], ['z', '南'], ['hdg', '航向'], ['kmh', '公里/时'], ['dive', '俯冲°']]) {
    const l = el('label', '', n + ' ', cu),
      i = el('input', '', undefined, l);
    i.type = 'number';
    i.value = place[k];
    i.name = k;
    IN[k] = i;
  }
  const b6 = el('button', '', '现在的位置', cu);
  b6.onclick = () => {
    const v = { x: S.pos.x, y: S.pos.y, z: S.pos.z, hdg: S.hdg(), kmh: S.V * 3.6, dive: -S.pitch() * 57.3 };
    for (const k in v) IN[k].value = Math.round(v[k]);
  };
  const b7 = el('button', '', '撞', cu);
  b7.onclick = async () => {
    if (busy) return;
    busy = 'own crash';
    await crash(Object.fromEntries(Object.entries(IN).map(([k, i]) => [k, +i.value])), 12, 'own crash');
    busy = '';
    draw();
  };
  const pr = sect('谁最费处理器（每帧毫秒，自己 / 连同里面）');
  const pb = el('button', '', '', pr);
  pb.onclick = () => (profile(!prof.on), (prof.sum = {}), (prof.frames = 0), draw());
  const pt = el('table', '', undefined, pr);
  const gp = sect('显卡每一步（毫秒）'),
    gt = el('table', '', undefined, gp);
  const sm = sect('摘要'),
    so = el('pre', '', '', sm);
  so.id = 'report';
  const op = el('button', '', '实验室', document.body);
  op.id = 'labo';
  op.hidden = true;
  op.style.cssText = 'padding:8px 12px;background:#0a0e13;color:#fff;border:1px solid #2f3e4c;font:12px monospace;cursor:pointer';
  hide.onclick = () => ((box.hidden = true), (op.hidden = false));
  op.onclick = () => ((box.hidden = false), (op.hidden = true));
  document.body.append(box);
  const rows = (t, L) => {
    t.textContent = '';
    for (const [a, b] of L) {
      const r = el('tr', '', undefined, t);
      el('td', '', a, r);
      el('td', '', b, r);
    }
  };
  const draw = () => {
    if (box.hidden) return;
    sub.textContent = `${D.about.game || ''} ${D.about.quality || ''}${busy ? '  正在测：' + busy : ''}`;
    for (const b of bt) b.disabled = !!busy;
    const c = cg.getContext('2d'),
      H = cg.height,
      y = (ms) => H - (Math.min(ms, 60) / 60) * H;
    c.clearRect(0, 0, cg.width, H);
    c.font = '18px monospace';
    for (const ms of [8.3, 16.7, 33.3]) {
      c.fillStyle = '#26323d';
      c.fillRect(0, y(ms), cg.width, 1);
      c.fillStyle = '#5f7080';
      c.fillText(ms + ' ms', 4, y(ms) - 4);
    }
    live.forEach(([d, j], i) => {
      c.fillStyle = d > 33 ? '#ff6b57' : '#6f8aa3';
      c.fillRect(i * 2, y(d), 2, H - y(d));
      c.fillStyle = '#ffd166';
      c.fillRect(i * 2, y(j), 2, H - y(j));
    });
    const f = D.frames[D.frames.length - 1],
      s = live.slice(-90);
    if (f)
      rows(lt, [
        ['帧数', r1((s.length * 1000) / s.reduce((a, b) => a + b[0], 0))],
        ['一帧 / 其中处理器（黄）', `${f[1]} / ${f[2]} ms`],
        ['绘制次数 / 三角形', `${f[3]} / ${r1(f[4] / 1e6)}M`],
        ['楼的碎件 / 坏的楼 / 细屑', `${f[5]} / ${f[6]} / ${f[7]}`],
        ['粒子 / 内存', `${f[8]} / ${f[9]} MB`],
        ['已记录', `${D.frames.length} 帧，${D.stops.length} 次停顿，${D.errors.length} 个报错`],
      ]);
    pb.textContent = prof.on ? '计时开着' : '计时关着';
    pb.classList.toggle('on', !!prof.on);
    rows(pt, prof.on && prof.frames ? top(prof.sum, 14).map(([k, v]) => [k, `${r2(v[1] / prof.frames)} / ${r2(v[0] / prof.frames)}`]) : []);
    const g = Object.entries(Fx.gpu || {}).sort((a, b) => b[1] - a[1]);
    rows(gt, g.length ? [['合计', r1(g.reduce((a, b) => a + +b[1], 0))], ...g.map(([k, v]) => [k, r2(+v)])] : [['这个浏览器没有显卡计时', '']]);
    so.textContent = summary();
  };
  setInterval(draw, 700);

  let measuring25 = false;
  // For live encounters capture the current world, without spawning actors.
  async function duet25(scene='shift', detail=true, live=false) {
    const sizes={shift:1800,fuse:2400,red:480,f:360,v:720,asura:600,world:600};
    if (!Object.hasOwn(sizes,scene) || measuring25 || busy || hold || stepping || document.hidden || G.level!==2)
      throw Error('Check scene, idle LAB, foreground and q=2');
    const runId=crypto.randomUUID();
    let n=sizes[scene];
    const ms=new Float64Array(n), prior=!!prof.on,
      key=(k,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true})),
      events={shift:[[0,'Shift']],fuse:[[5,'q'],[65,'r']],red:[[5,'q'],[65,'r']],f:[[5,'f']],v:[[5,'v']],asura:[],world:[]}[scene],
      down=new Set(), seen={}, oldRandom=Math.random;
    const encounter=scene==='asura'||scene==='world';
    if(live && (encounter || scene==='fuse')) throw Error('Use a fresh encounter');
    const hidden=()=>{if(document.hidden) interrupted=true;};
    let interrupted=false;
    document.addEventListener('visibilitychange',hidden);
    measuring25=true; busy='duet25';
    let worst=-1,index=-1,functions={}, changes=0, vio=false;
    try {
      await still(true,true);
      let sd=7;
      Math.random=()=>{
        sd=(sd+0x6d2b79f5)|0;
        let t=Math.imul(sd^(sd>>>15),1|sd);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296;
      };
      if (!live) {
        T.begin('hero'); await wait(60);
        S.pos.set(-2600,70,-900); Hr.yaw=-2.5; Hr.pit=scene==='shift'?-0.02:-0.12;
        Hr.ult=Hr.ult2=100; Hr.cd={};
      }
      stepping=1;
      profile(false); reg('Hr',()=>Hr); reg('Bo',()=>Bo);
      let attack, dir;
      if(encounter){
        Hr.sin=1e6;
        for(let j=0;!Bo.live && j<1200;j++){
          if(interrupted || Hr.dead) throw Error('Invalid setup');
          Hr.hp=100; fairT+=16.7; G.phys=0; LAB.tick(1);
          if(j%40===39) await wait(0);
        }
        if(!Bo.live || Bo.giant.on) throw Error('Boss setup failed');
        if(scene==='asura'){
          dir=V3(1,0,0);
          Bo.bar(dir);
          for(let j=0;j<80;j++){
            Hr.hp=100; fairT+=16.7; G.phys=0; LAB.tick(1);
            if(j%40===39) await wait(0);
          }
          if(!Bo.live || Bo.giant.on || Hr.dead) throw Error('Invalid second bar');
        }
      }
      profile(detail);
      // Keep the worst step untouched. Recycle the other table outside the timer.
      let work={}, houses=Bd.L.length;
      const startAim=[Hr.yaw,Hr.pit], initialHouses=houses;
      const priorPulse=Hr.pu, priorDomain=Hr.dom;
      const shard=detail?new Float64Array(n):null;
      const checkpoints=[],inputMs=new Float64Array(n),tickMs=new Float64Array(n);
      for(let i=0;i<n;i+=60) checkpoints.push([0,0,0,0]);
      const start=S.pos.toArray();
      for(let i=0;i<n;i++){
        if(interrupted || document.hidden || Hr.dead) throw Error('Invalid run: hidden or dead');
        if(!live) Hr.hp=100;
        fairT+=16.7; G.phys=0;
        if(detail) for(const id in work) work[id].fill(0);
        prof.now=work;
        const t=now();
        for(let j=0;j<events.length;j++){
          const at=events[j][0],k=events[j][1];
          if(i===at){down.add(k);key(k,true);}
          if(i===at+4 && k!=='Shift'){key(k,false);down.delete(k);}
        }
        if(!i && encounter){
          if(dir) Bo.bar(dir);
          else {
            Bo.st='free';
            attack=Bo.a={k:'world',t:0,s:0};
          }
        }
        const split=now();
        LAB.tick(1);
        const endTime=now();
        inputMs[i]=split-t;
        tickMs[i]=endTime-split;
        const d=ms[i]=endTime-t;
        if(shard) shard[i]=work['Sh.step']?.[0]??0;
        if(d>worst){worst=d;index=i;const spare=functions;functions=work;work=spare;prof.now=work;}
        if(i%60===59){
          const row=checkpoints[(i-59)/60];
          row[0]=S.pos.x;row[1]=S.pos.y;row[2]=S.pos.z;row[3]=Bd.L.length;
        }
        if(Bd.L.length>houses) changes+=Bd.L.length-houses;
        houses=Bd.L.length;
        if(i>=65 && Hr.vb) seen.orbit??=i;
        if(scene==='fuse'){
          if(seen.orbit!=null && Hr.vc) seen.last??=i;
          if(Nk.vio===1 && !vio && seen.last!=null && seen.burst==null){
            seen.burst=i;
            n=i+601;
            if(n>ms.length) throw Error('Insufficient post-burst window');
          }
          vio=Nk.vio===1;
        }
        if(i>=5 && Hr.pu && Hr.pu!==priorPulse) seen.pulse??=i;
        if(i>=5 && Hr.dom && Hr.dom!==priorDomain) seen.domain??=i;
        if(dir && Bo.giant.on) seen.asura??=i;
        if(attack?.s===1) seen.world??=i;
        // A lethal strike can end the run on the release step.
        if(attack && Hr.dead && seen.world!=null){ n=i+1; break; }
        if(i%40===39) await wait(0);
      }
      if(interrupted || document.hidden || (Hr.dead && seen.world==null)) throw Error('Interrupted');
      const signal={shift:changes>=2,red:seen.orbit!=null,fuse:seen.burst!=null && n===seen.burst+601,f:seen.pulse!=null,v:seen.domain!=null,world:seen.world!=null,asura:seen.asura===0}[scene];
      checkpoints.length=Math.floor(n/60);
      const a=ms.slice(0,n).sort(),tail=a.slice(-Math.ceil(n/100));
      const result={schema:10,dead:!!Hr.dead,inputMs:Array.from(inputMs.subarray(0,n)),tickMs:Array.from(tickMs.subarray(0,n)),runId,startAim,initialHouses,checkpoints,scene,signal,build:D.about?.game,picture:Fx.W+"x"+Fx.H,detail,live,seed:7,n,start,end:S.pos.toArray(),changes,seen,
        verify:'Confirm effect and route separately before accepting',median:(a[(n-1)>>1]+a[n>>1])/2,
        p99:a[Math.ceil(.99*n)-1],tailMean:tail.reduce((s,x)=>s+x,0)/tail.length,
        over16:a.filter(x=>x>16).length,over50:a.filter(x=>x>50).length,worst,index,
        top5:top(functions,5).filter(([,v])=>v[2]>0).map(([name,[total,self,calls]])=>({name,self,total,calls})),ms:Array.from(ms.subarray(0,n))};
      if(shard){
        const samples=shard.slice(0,n), sorted=samples.slice().sort(), peak=sorted[n-1];
        result.shards={mean:samples.reduce((a,b)=>a+b,0)/n,p99:sorted[Math.ceil(.99*n)-1],
          peak,index:samples.indexOf(peak),atWorst:samples[index],ms:Array.from(samples)};
      }
      (D.duet25??=[]).push(result); return result;
    } finally {
      document.removeEventListener('visibilitychange',hidden);
      busy='';
      for(const k of down) key(k,false);
      profile(prior); stepping=0; prof.now={}; prof.sum={}; prof.frames=0;
      await still(false); Math.random=oldRandom; measuring25=false;
    }
  }
  window.LAB = {
    duet25,
    help: () => 'LAB.run("all"|"' + Object.keys(JOBS).join('"|"') + '")  LAB.mode("free|tour|land|fire|jet",seconds)  LAB.crash({x,y,z,hdg,kmh,dive},seconds,"name")  LAB.steps({x,y,z,hdg,kmh,dive},300,"name")  LAB.go(x,y,z,hdg,kmh,dive)  LAB.key("w",seconds)  LAB.watch("name",seconds)  LAB.targets()  LAB.buildings(true|false,howMany,seconds)  LAB.compare("name",()=>LAB.swap(Bd,"step",(old)=>function(dt){return old.call(this,dt)}))  LAB.checks()  LAB.flicker("name",metresPerFrame)  LAB.draws()  LAB.memory()  LAB.shot("name")  LAB.profile(true|false)  LAB.state()  LAB.summary()  LAB.bundle()  LAB.save()  LAB.data. All tests return promises.',
    data: D, run, mode, crash, steps, targets, buildings, compare, swap, checks, stop: () => (stopAll = true), watch, flicker, draws, memory, shot, profile, summary, bundle, save,
    /* n equal steps, without drawing: the whole fight in a few seconds, on any computer */
    /* one step as in the game: what the other cores work out comes in between */
    one: (dt = 1 / 60) => raw(dt, dt),
    tick: (n = 60, dt = 1 / 60) => {
      for (let i = 0; i < n; i++) T.tick(dt, dt);
    },
    go: (x, y, z, h = 0, kmh = 600, dive = 0) => S.set(x, y, z, h, kmh / 3.6, { thr: 0.8, gear: 0, pitch: -dive, path: -dive }),
    key: async (k, sec = 1) => {
      dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      await wait(sec * 1000);
      dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
    },
    state: () => ({ busy, x: Math.round(S.pos.x), y: Math.round(S.pos.y), z: Math.round(S.pos.z), kmh: Math.round(S.V * 3.6), heading: r1(S.hdg()), wreck: !!S.wreck, why: S.why || '', brokenHouses: Bd.L.length, frames: D.frames.length, stops: D.stops.length, errors: D.errors.length }),
  };
  profile(P.get('profile') !== '0');
  about();
  ev('laboratory open');
  document.title = 'LAB READY';
  draw();
  if (P.get('run')) run(P.get('run'));
}
