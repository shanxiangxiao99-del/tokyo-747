/* Opt-in, generic browser timing probe. Run on an otherwise idle visual page.
   No rendering hooks, gameplay inputs, quality changes or network transmission.
   DOT_RUNTIME_GAPS.snapshot()/stop(); startRuntimeGapObserver() to repeat.
   A missed animation callback is not a measurement of GPU execution time. */
(function () {
  'use strict';
  function createRuntimeGapObserver(env, options = {}) {
    const perf = env.performance, doc = env.document;
    const threshold = Math.max(50, Number(options.threshold) || 200);
    const capacity = Math.max(16, Math.min(4096, Math.floor(Number(options.capacity) || 256)));
    const sampleEvery = Math.max(1000, Number(options.sampleEvery) || 5000);
    const bucket = () => ({ rows: [], dropped: 0 });
    const gaps = bucket(), states = bucket(), heap = bucket(), entries = bucket();
    const observers = [], supported = [];
    let stopped = false, raf = null, prev = null, sampled = -Infinity;
    const now = () => perf.now();
    function add(b, row) {
      if (b.rows.length === capacity) { b.rows.shift(); b.dropped++; }
      b.rows.push(row);
    }
    const current = () => ({
      visibility: doc?.visibilityState ?? 'unknown',
      focused: typeof doc?.hasFocus === 'function' ? doc.hasFocus() : null
    });
    function state(event) { if (!stopped) add(states, { at: now(), event, ...current() }); }
    const visibilityChange = () => state('visibilitychange');
    const focus = () => state('focus');
    const blur = () => state('blur');
    state('start');
    doc?.addEventListener?.('visibilitychange', visibilityChange);
    env.addEventListener?.('focus', focus);
    env.addEventListener?.('blur', blur);
    function sample(t) {
      if (t - sampled < sampleEvery) return;
      sampled = t;
      let bytes = null;
      try { if (Number.isFinite(perf.memory?.usedJSHeapSize)) bytes = perf.memory.usedJSHeapSize; } catch {}
      add(heap, { at: t, jsHeapBytes: bytes });
    }
    function ingest(type, list) {
      if (stopped) return;
      for (const e of list) {
        if (!Number.isFinite(e.startTime) || !Number.isFinite(e.duration) || e.duration < 0) continue;
        const row = { type, start: e.startTime, duration: e.duration };
        if (type === 'long-animation-frame') {
          for (const k of ['blockingDuration', 'renderStart', 'styleAndLayoutStart']) {
            row[k] = Number.isFinite(e[k]) ? e[k] : null;
          }
        }
        add(entries, row);
      }
    }
    for (const type of ['longtask', 'long-animation-frame']) {
      if (!env.PerformanceObserver?.supportedEntryTypes?.includes(type)) continue;
      let ob;
      try {
        ob = new env.PerformanceObserver(list => ingest(type, list.getEntries()));
        // No buffered history from before this observation.
        ob.observe({ type });
        supported.push(type);
        observers.push([type, ob]);
      } catch { ob?.disconnect(); }
    }
    function frame(stamp) {
      if (stopped) return;
      const at = now(), status = current();
      if (prev !== null && stamp - prev.stamp >= threshold) {
        add(gaps, { from: prev.stamp, to: stamp, ms: stamp - prev.stamp,
          callbackFrom: prev.at, callbackTo: at, callbackGapMs: at - prev.at,
          startState: prev.status, endState: status });
      }
      prev = { stamp, at, status };
      sample(at);
      raf = env.requestAnimationFrame(frame);
    }
    raf = env.requestAnimationFrame(frame);
    function drain() { for (const [type, ob] of observers) ingest(type, ob.takeRecords()); }
    function snapshot() {
      if (!stopped) drain();
      const rows = gaps.rows.map(g => {
        // Use callback timestamps for observed page-state and performance entry overlap.
        // rAF frame timestamps may precede actual execution of the callback.
        const during = states.rows.filter(s => s.at >= g.callbackFrom && s.at <= g.callbackTo);
        const historyIncomplete = states.dropped > 0 && g.callbackFrom < states.rows[0].at;
        const hiddenOrUnfocused = [g.startState, g.endState, ...during].some(s => s.visibility === 'hidden' || s.focused === false);
        const unknownVisibility = [g.startState, g.endState, ...during].some(s => s.visibility !== 'visible' || s.focused !== true);
        const overlap = entries.rows.filter(e => e.start < g.callbackTo && e.start + e.duration > g.callbackFrom);
        return { ...g, startState: {...g.startState}, endState: {...g.endState}, stateEvents: during.map(s => ({ ...s })), historyIncomplete,
          stateClassification: hiddenOrUnfocused ? 'hidden-or-unfocused' :
            historyIncomplete || unknownVisibility ? 'unknown' : 'visible-and-focused-observed',
          overlappingEntries: overlap.map(e => ({ ...e })) };
      });
      return { version: 1, capturedAt: now(), stopped, thresholdMs: threshold, sampleEveryMs: sampleEvery,
        supported: supported.slice(), gaps: rows, stateEvents: states.rows.map(s=>({...s})), heapSamples: heap.rows.map(s=>({...s})),
        performanceEntries: entries.rows.map(e=>({...e})),
        dropped: { gaps: gaps.dropped, states: states.dropped, heap: heap.dropped, entries: entries.dropped },
        note: 'Observed timing/visibility and overlapping entries only. No attribution to GPU, GC or browser scheduling; heap is optional JS heap, not VRAM. Missing entries do not prove absence of work.' };
    }
    function stop() {
      if (!stopped) {
        drain();
        stopped = true;
        env.cancelAnimationFrame(raf);
        for (const [, ob] of observers) ob.disconnect();
        doc?.removeEventListener?.('visibilitychange', visibilityChange);
        env.removeEventListener?.('focus', focus);
        env.removeEventListener?.('blur', blur);
      }
      return snapshot();
    }
    return { snapshot, stop };
  }
  if (typeof module === 'object' && module.exports) module.exports = { createRuntimeGapObserver };
  else if (!globalThis.startRuntimeGapObserver) {
    globalThis.startRuntimeGapObserver = options => {
      if (globalThis.DOT_RUNTIME_GAPS && !globalThis.DOT_RUNTIME_GAPS.snapshot().stopped) return globalThis.DOT_RUNTIME_GAPS;
      return globalThis.DOT_RUNTIME_GAPS = createRuntimeGapObserver(globalThis, options);
    };
    globalThis.startRuntimeGapObserver();
  }
})();
