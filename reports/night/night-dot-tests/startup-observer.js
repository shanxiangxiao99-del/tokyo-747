/* Optional diagnostic script for a temporary, menu-only copy of index.html.
   Load immediately before main.js, after its dependencies. No gameplay,
   shader edits, quality changes, network uploads or extra rendering.
   In DevTools: DOT_STARTUP_TRACE.snapshot(); DOT_STARTUP_TRACE.stop().
   All times share performance.now()'s origin. Inclusive wall intervals
   overlap; entryMs is only the synchronous portion before return. */
(function () {
  'use strict';
  function createObserver(env, probes) {
    const { performance: perf, document: doc } = env;
    const calls = [], milestones = [], longTasks = [], visibility = [], restores = [], absent = [];
    let next = 0, dropped = 0, stopped = false, observer = null, nativeLongTaskDropped = null, stoppedAt = null;
    const add = (list, row) => {
      if (list.length < 4000) list.push(row);
      else dropped++;
    };
    const heap = () => {
      try { return Number.isFinite(perf.memory?.usedJSHeapSize) ? perf.memory.usedJSHeapSize : null; }
      catch { return null; }
    };
    const now = () => perf.now();
    const mark = (name, value) => add(milestones, { name, value, at: now(), jsHeapBytes: heap() });
    const visible = () => add(visibility, { at: now(), state: doc?.visibilityState ?? 'unavailable' });
    visible();
    doc?.addEventListener?.('visibilitychange', visible);
    const tasks = entries => { if (stopped) return; for (const e of entries) add(longTasks, { start: e.startTime, duration: e.duration }); };
    try {
      if (env.PerformanceObserver?.supportedEntryTypes?.includes('longtask')) {
        observer = new env.PerformanceObserver((l, _observer, options) => {
          const n = options?.droppedEntriesCount;
          if (Number.isFinite(n) && n >= 0) nativeLongTaskDropped = n; // Reported total, not a per-callback delta.
          tasks(l.getEntries());
        });
        observer.observe({ type: 'longtask', buffered: true });
      }
    } catch { observer = null; }
    for (const [label, owner, key, progressIndex] of probes) {
      if (typeof owner?.[key] !== 'function') { absent.push(label); continue; }
      const original = owner[key];
      function wrapped(...args) {
        if (stopped) return Reflect.apply(original, this, args);
        let row = { id: ++next, name: label, start: now(), startHeapBytes: heap(), entryMs: null, end: null, endHeapBytes: null, status: 'pending' };
        add(calls, row);
        if (progressIndex != null && typeof args[progressIndex] === 'function') {
          const originalProgress = args[progressIndex];
          args[progressIndex] = function (...p) {
            if (!stopped && Number.isFinite(p[0])) mark(label + '.progress', p[0]);
            return Reflect.apply(originalProgress, this, p);
          };
        }
        const finish = status => {
          if (stopped) return;
          row.end = now(); row.endHeapBytes = heap(); row.status = status;
        };
        let result;
        try {
          result = Reflect.apply(original, this, args);
          row.entryMs = now() - row.start;
        } catch (err) {
          row.entryMs = now() - row.start;
          finish('thrown');
          throw err;
        }
        if (result && typeof result.then === 'function') {
          // Observe but return exactly the original promise, not a replacement.
          result.then(() => finish('resolved'), () => finish('rejected'));
        } else finish('returned');
        return result;
      }
      owner[key] = wrapped;
      restores.push([label, owner, key, original, wrapped]);
    }
    function resources() {
      const rows = [];
      try {
        for (const e of perf.getEntriesByType('resource')) {
          const u = new URL(e.name, env.location?.href);
          if (u.origin !== env.location?.origin) continue;
          rows.push({ path: u.pathname, initiator: e.initiatorType,
            start: e.startTime, end: e.responseEnd, duration: e.duration,
            transferBytes: e.transferSize, encodedBytes: e.encodedBodySize, decodedBytes: e.decodedBodySize });
        }
      } catch {}
      return rows;
    }
    function snapshot() {
      if (observer) tasks(observer.takeRecords());
      return {
        version: 1, timeOrigin: Number.isFinite(perf.timeOrigin) ? perf.timeOrigin : null, capturedAt: stopped ? stoppedAt : now(), stopped, missingProbes: absent.slice(), dropped, nativeLongTaskDropped,
        calls: calls.map(r => ({ ...r, wallMs: r.end == null ? null : r.end - r.start })),
        milestones: milestones.slice(), longTasks: longTasks.slice(), longTaskSupported: !!observer,
        visibility: visibility.slice(), jsHeapBytes: heap(), resources: resources(),
        appProgress: env.readAppProgress?.() ?? [],
        note: 'Wall intervals overlap; entryMs is not total CPU time. JS heap is optional and not VRAM. No FPS or GPU time measured.'
      };
    }
    function stop() {
      if (!stopped) {
        if (observer) { tasks(observer.takeRecords()); observer.disconnect(); }
        doc?.removeEventListener?.('visibilitychange', visible);
        for (const [, owner, key, original, wrapped] of restores) if (owner[key] === wrapped) owner[key] = original;
        stoppedAt = now();
        stopped = true;
      }
      return snapshot();
    }
    return { snapshot, stop };
  }
  if (typeof module === 'object' && module.exports) module.exports = { createObserver };
  else {
    if (globalThis.DOT_STARTUP_TRACE) return;
    const probes = [
      ['G.setSky', typeof G !== 'undefined' ? G : null, 'setSky'],
      ['City.load', typeof City !== 'undefined' ? City : null, 'load', 0],
      ['So.make', typeof So !== 'undefined' ? So : null, 'make'],
      ['Gn.make', typeof Gn !== 'undefined' ? Gn : null, 'make'],
      ['Surfaces.load', typeof Surfaces !== 'undefined' ? Surfaces : null, 'load'],
      ['Lm.ready', typeof Lm !== 'undefined' ? Lm : null, 'ready'],
      ['Vs.load', typeof Vs !== 'undefined' ? Vs : null, 'load'],
      ['City.build', typeof City !== 'undefined' ? City : null, 'build'],
      ['Tw.make', typeof Tw !== 'undefined' ? Tw : null, 'make'],
      ['Dk.load', typeof Dk !== 'undefined' ? Dk : null, 'load'],
      ['Fx.init', typeof Fx !== 'undefined' ? Fx : null, 'init'],
      ['Fx.size', typeof Fx !== 'undefined' ? Fx : null, 'size'],
      ['Fx.warm', typeof Fx !== 'undefined' ? Fx : null, 'warm', 1],
    ];
    globalThis.DOT_STARTUP_TRACE = createObserver({
      performance: globalThis.performance,
      document: globalThis.document,
      location: globalThis.location,
      PerformanceObserver: globalThis.PerformanceObserver,
      readAppProgress: () => typeof G !== 'undefined' ? G.loadLog?.slice() ?? [] : []
    }, probes);
  }
})();
