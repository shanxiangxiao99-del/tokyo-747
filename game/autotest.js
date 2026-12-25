/* The self test: index.html?test=1 (add &q=0, 1 or 2 for low, high, ultra). No click, no key: it flies every mode, hits a tower twice, measures, and
   index.html?test=crash does only the two crashes. An own crash: ?test=crash&from=3479,228,-7102&hdg=336&kmh=860&dive=22
   index.html?test=free goes straight into free flight, to fly about and look for faults: buttons on the page, or the functions of window.AI in the console.
   (from: metres x east, y up, z south; hdg compass degrees; dive degrees below level; sec: how long to measure).
   writes a report on the page (pre#report), into window.TEST_REPORT and into the title (TEST DONE). Loaded only when asked for. */
{
  const T = G.test,
    P = new URLSearchParams(location.search),
    quick = P.get('test') === 'crash',
    out = { version: '', at: new Date().toISOString(), runs: [], errors: [] },
    box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99999;max-width:min(760px,96vw);max-height:92vh;overflow:auto;background:#0b0f14ee;color:#dfe8f0;font:13px/1.5 monospace;padding:12px';
  const pre = document.createElement('pre');
  pre.id = 'report';
  pre.style.cssText = 'margin:0;white-space:pre-wrap;user-select:text';
  box.append(pre);
  document.body.append(box);
  const lines = [],
    say = (s) => {
      lines.push(s);
      pre.textContent = lines.join('\n');
    },
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    r1 = (x) => Math.round(x * 10) / 10;
  addEventListener('error', (e) => out.errors.push(String(e.message) + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', (e) => out.errors.push('promise ' + (e.reason?.message || e.reason)));
  /* another window in front, or another tab: the browser draws nothing at all then. That gap is nobody's fault and is not counted */
  let gone = document.hidden ? 1 : 0;
  document.addEventListener('visibilitychange', () => gone++);
  /* who made a long stop: the browser itself names file and function (Chrome 123 and later) */
  const LF = [];
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.duration > 50) LF.push(e);
    }).observe({ type: 'long-animation-frame' });
  } catch {}
  const blame = (t0, late0) => {
    for (const e of LF.filter((e) => e.startTime + e.duration > t0).sort((a, b) => b.duration - a.duration).slice(0, 3)) {
      const js = (e.scripts || []).map((q) => `${(q.sourceURL || '').split('/').pop()} ${q.sourceFunctionName || q.invoker} ${Math.round(q.duration)} ms`);
      const known = (e.scripts || []).reduce((a, q) => a + q.duration, 0),
        m = { ms: Math.round(e.duration), atSec: r1((e.startTime - t0) / 1000), blocked: Math.round(e.blockingDuration || 0), js, notJs: Math.round(e.duration - known) };
      (out.stops ??= []).push(m);
      say(`   stop ${m.ms} ms at ${m.atSec} s: JS [${js.join('; ') || 'none'}], not JS (browser, graphics driver, memory clean-up) ${m.notJs} ms`);
    }
    const n = Fx.late.slice(late0);
    if (n.length) {
      (out.late ??= []).push(...n.map((q) => q.slice(0, 5)));
      say(`   graphics programs first needed now: ${n.length}: ${n.slice(0, 12).map((q) => q[2] + '/' + q[3]).join(', ')}`);
    }
  };
  /* the real frames, as the player gets them */
  const measure = (name, sec) =>
    new Promise((done) => {
      const L = [],
        js = [],
        dr = [],
        t0 = performance.now(),
        late0 = Fx.late.length;
      let last = 0,
        g0 = gone,
        away = 0;
      const f = (now) => {
        if (last && gone !== g0) {
          g0 = gone;
          away += now - last;
        } else if (last) {
          L.push(now - last);
          js.push(G.cpuT || 0);
          dr.push(G.cpuR || 0);
        }
        last = now;
        if (performance.now() - t0 - away < sec * 1000 || L.length < 5) return requestAnimationFrame(f);
        const s = [...L].sort((a, b) => a - b),
          sum = L.reduce((a, b) => a + b, 0),
          at = L.indexOf(s[s.length - 1]),
          av = (q) => q.reduce((a, b) => a + b, 0) / q.length;
        const o = {
          name,
          fps: r1((L.length * 1000) / sum),
          median: r1(s[s.length >> 1]),
          p99: r1(s[Math.floor(s.length * 0.99)]),
          worst: r1(s[s.length - 1]),
          worstAtSec: r1(L.slice(0, at).reduce((a, b) => a + b, 0) / 1000),
          over33: L.filter((x) => x > 33).length,
          over50: L.filter((x) => x > 50).length,
          js: r1(av(js)),
          draw: r1(av(dr)),
          drawCalls: Fx.calls,
          triangles: Fx.tris,
          heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null,
          brokenHouses: Bd.L.length,
          wreck: !!S.wreck,
          awaySec: r1(away / 1000),
          ok: isFinite(S.pos.x + S.pos.y + S.pos.z + S.V),
        };
        out.runs.push(o);
        say(`${name}: ${o.fps} fps, median ${o.median} ms, p99 ${o.p99}, worst ${o.worst} ms (at ${o.worstAtSec} s), >33ms ${o.over33}, >50ms ${o.over50}, JS ${o.js}+${o.draw}, draws ${o.drawCalls}, tris ${r1(o.triangles / 1e6)}M, heap ${o.heapMB} MB, broken houses ${o.brokenHouses}${o.ok ? '' : '  !! POSITION NOT A NUMBER'}`);
        if (away) say(`   (the window was hidden for ${o.awaySec} s: taken out of the figures)`);
        /* the browser reports a long frame a little later */
        setTimeout(() => (blame(t0, late0), done(o)), 300);
      };
      requestAnimationFrame(f);
    });
  const crash = async (name) => {
    T.begin('free');
    await wait(1500);
    const put = () => {
    if (P.has('from')) {
      const [x, y, z] = P.get('from').split(',').map(Number);
      S.set(x, y, z, +(P.get('hdg') || 0), +(P.get('kmh') || 860) / 3.6, { thr: 1, gear: 0, pitch: -(+(P.get('dive') || 0)), path: -(+(P.get('dive') || 0)) });
    } else {
      S.set(3479.9, 227.7, -7102.5, 336, 240, { thr: 1, gear: 0 });
      S.vel.set(-93.65, -88, -206.7);
      S.q.set(0.1368, -0.1892, 0.052, -0.971).normalize();
    }
    return S.pos.clone();
    };
    /* what begin() clears away afterwards may put the aircraft back: then once more */
    let p = put();
    await wait(250);
    if (S.pos.distanceTo(p) > 400) p = put();
    const o = await measure(name, +(P.get('sec') || 12));
    if (!o.wreck) o.fps < 15 ? say('   (too few frames to reach the tower: look at the JS only lines instead)') : out.errors.push(name + ': the aircraft did not hit anything');
  };
  /* for whoever wants to look around for himself: buttons, and the same as functions */
  const AI = (window.AI = {
    help: () => 'AI.mode("free|tour|land|fire|jet") AI.go(x,y,z,heading,kmh,dive) AI.key("w",seconds) AI.measure(seconds) AI.crash() AI.steps("name") AI.state() AI.shot() AI.report()',
    mode: async (m = 'free') => (T.begin(m), await wait(1200), AI.state()),
    go: (x, y, z, h = 0, kmh = 600, dive = 0) => (S.set(x, y, z, h, kmh / 3.6, { thr: 0.8, gear: 0, pitch: -dive, path: -dive }), AI.state()),
    key: async (k, sec = 1) => {
      const o = { key: k, bubbles: true };
      dispatchEvent(new KeyboardEvent('keydown', o));
      await wait(sec * 1000);
      dispatchEvent(new KeyboardEvent('keyup', o));
      return AI.state();
    },
    measure: (sec = 5) => measure('measured', sec),
    crash: () => crash('tower crash'),
    state: () => ({ x: Math.round(S.pos.x), y: Math.round(S.pos.y), z: Math.round(S.pos.z), kmh: Math.round(S.V * 3.6), heading: Math.round((S.hdg?.() ?? 0) * 10) / 10, wreck: !!S.wreck, why: S.why || '', brokenHouses: Bd.L.length, errors: out.errors.slice(-5) }),
    shot: () => (T.render(0.001), T.R.domElement.toDataURL('image/jpeg', 0.8)),
    report: () => out,
  });
  const tools = () => {
    const d = document.createElement('div');
    for (const [n, f] of [
      ['Free flight', () => AI.mode('free')],
      ['F-22', () => AI.mode('jet')],
      ['Crash a tower', AI.crash],
      ['Measure 5 s', () => AI.measure(5)],
      ['State', () => say(JSON.stringify(AI.state()))],
      ['Hide', () => (box.hidden = true)],
    ]) {
      const b = document.createElement('button');
      b.textContent = n;
      b.style.cssText = 'margin:8px 6px 0 0;padding:6px 10px;font:inherit;color:inherit;background:#22303c;border:1px solid #46596a;cursor:pointer';
      b.onclick = () => (b.blur(), f());
      d.append(b);
    }
    box.append(d);
  };
  /* the same crash in 300 equal steps, worked out without drawing: comparable on every computer, with or without a graphics card, as long as it is the same computer before and after */
  const steps = async (name) => {
    T.begin('free');
    await wait(1200);
    S.set(3479.9, 227.7, -7102.5, 336, 240, { thr: 1, gear: 0 });
    S.vel.set(-93.65, -88, -206.7);
    S.q.set(0.1368, -0.1892, 0.052, -0.971).normalize();
    const L = [];
    for (let i = 0; i < 300; i++) {
      const a = performance.now();
      T.tick(1 / 60, 1 / 60);
      L.push(performance.now() - a);
      if (i === 5) T.render(1 / 60);
    }
    const s = [...L].sort((a, b) => a - b),
      o = { name, jsMedian: r1(s[150]), jsP95: r1(s[285]), jsWorst: r1(s[299]), worstStep: L.indexOf(s[299]), jsSum: Math.round(L.reduce((a, b) => a + b, 0)), brokenHouses: Bd.L.length };
    out.runs.push(o);
    say(`${name}: JS per step median ${o.jsMedian} ms, p95 ${o.jsP95}, worst ${o.jsWorst} (step ${o.worstStep}), sum ${o.jsSum} ms, broken houses ${o.brokenHouses}`);
  };
  AI.steps = steps;
  (async () => {
    out.version = document.querySelector('#new b')?.textContent || '';
    const gl = T.R.getContext(),
      x = gl.getExtension('WEBGL_debug_renderer_info');
    out.gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    out.quality = ['low', 'high', 'ultra'][G.level];
    out.size = Fx.W + 'x' + Fx.H;
    out.loaded = G.loaded;
    out.rehearsed = G.dry;
    out.soft = /SwiftShader|llvmpipe|Basic Render/i.test(out.gpu);
    say(`TOKYO 747 SELF TEST   ${out.version}\nGPU ${out.gpu}\nquality ${out.quality}, picture ${out.size}\nload: ${out.loaded}, crash rehearsal ${JSON.stringify(out.rehearsed)}`);
    if (out.soft) say('!! No real graphics card here (software drawing). The frame rates below say NOTHING about the game; only errors and JS times count.');
    say('');
    Snd.skip = 1;
    if (P.get('test') === 'free') {
      await AI.mode('free');
      say('FREE TEST READY\n' + AI.help());
      tools();
      window.TEST_REPORT = out;
      document.title = 'TEST READY';
      return;
    }
    try {
      await measure('menu', 3);
      for (const [m, n] of quick ? [] : [['free', 'free flight'], ['tour', 'take-off tour'], ['land', 'approach'], ['fire', 'engine fire'], ['jet', 'F-22']]) {
        T.begin(m);
        await wait(1200);
        await measure(n, 6);
      }
      await steps('crash, JS only, first');
      await steps('crash, JS only, second');
      await crash('first tower crash');
      await crash('second tower crash');
      if (!quick) dispatchEvent(new KeyboardEvent('keydown', { key: 'p', code: 'KeyP' }));
      if (!quick) {
        await wait(2500);
        const y = S.pos.clone();
        await measure('paused', 3);
        if (S.pos.distanceTo(y) > 1) say('   (it was NOT paused: this line does not count)');
      }
    } catch (e) {
      out.errors.push(e.stack || String(e));
    }
    say('\nerrors: ' + (out.errors.length ? '\n' + [...new Set(out.errors)].slice(0, 20).join('\n') : 'none'));
    say('\nTEST DONE');
    say('\nJSON:\n' + JSON.stringify(out));
    window.TEST_REPORT = out;
    document.title = 'TEST DONE';
    tools();
  })();
}
