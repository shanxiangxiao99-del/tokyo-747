/* The flight recorder keeps its last six text reports on this device. Nothing is sent automatically; use Z to share a diagnosis by hand. */
const Bk = {};
{
  const VER = '24.47-dot',
    sid = Math.random().toString(36).slice(2, 7);
  let n = 0,
    out = [];
  try {
    const saved = JSON.parse(G.load('tk-out', '[]'));
    if (Array.isArray(saved)) out = saved.filter((r) => r && !r.pic && r.kind !== 'pic').slice(-6);
  } catch {}
  const keep = () => G.save('tk-out', JSON.stringify(out));
  const text = (all) => {
    try {
      return Dg.lines(all).join('\n').slice(0, 6000);
    } catch (e) {
      return 'x ' + e.message;
    }
  };
  Bk.put = (kind, o = {}) => {
    if (kind === 'pic' || o.pic) return;
    const t = new Date();
    out.push({ id: t.toISOString().replace(/[:.]/g, '-') + '-' + sid + n++, at: t.toLocaleString('en-US'), ver: VER, kind, ...o });
    if (out.length > 6) out.splice(0, out.length - 6);
    keep();
  };
  /* called while everything is already lost: only write it down locally */
  Bk.dead = (why, live) => Bk.put('crash', { why, text: live ? text(!1) : G.load('tk-snap', '') });
  /* a small picture goes with it: what looks wrong cannot be read from numbers */
  Bk.shot = () => {
    const c = document.createElement('canvas'),
      v = G.test.R.domElement,
      w = 640,
      h = Math.round((w * v.height) / v.width);
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    const s = c.toDataURL('image/jpeg', 0.6);
    return s.length < 150000 ? s : '';
  };
  /* no pictures by itself any more: reading one back makes the card stop and wait, in the very seconds of the crash */
  let last = 0,
    t0 = 0,
    hit = null,
    perf = 0;
  Bk.frame = (ms) => {
    const now = performance.now(),
      w = S.wreck;
    if (w && !hit) hit = { t: now, f: [], at: S.why || '', p: S.impact ? S.impact.pt.toArray().map(Math.round) : 0, v: Math.round(S.hitV || S.V || 0), done: 0 };
    if (!w) {
      hit = null;
    }
    if (hit && !hit.done) {
      hit.f.push(ms);
      if (now - hit.t > 9000) {
        hit.done = 1;
        const f = hit.f,
          s = [...f].sort((a, b) => b - a);
        Bk.put('hit', {
          why: hit.at,
          p: hit.p,
          v: hit.v,
          fps: Math.round((f.length * 1000) / f.reduce((a, b) => a + b, 0)),
          worst: s.slice(0, 8).map((x) => Math.round(x)),
          first: f.slice(0, 24).map((x) => Math.round(x)),
          text: text(!1),
        });
      }
    }
    /* a copy of the diagnosis on the disk, more often right after a hit: it is all that is left when the page itself dies */
    if (now - last > (hit && now - hit.t < 9000 ? 2000 : 6000)) {
      last = now;
      G.save('tk-snap', text(!1));
    }
    t0 += ms;
    if (t0 > (perf ? 180000 : 45000) && !w && S.alive) {
      t0 = 0;
      perf++;
      Bk.put('perf', { text: text(!1) });
    }
  };
  Bk.flush = keep;
  Bk.out = () => out;
}
