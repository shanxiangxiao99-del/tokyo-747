/* The flight recorder sends its notes by itself: what killed the graphics process or the page, how every crash into something ran,
   and now and then how fast the game is. Nothing about the person, only about the game and the graphics card. Claude reads the notes. */
const Bk = {};
{
  const VER = '24.13',
    sid = Math.random().toString(36).slice(2, 7);
  let db = null,
    asked = 0,
    busy = 0,
    sent = 0,
    n = 0,
    out = [];
  try {
    out = JSON.parse(G.load('tk-out', '[]')) || [];
  } catch {}
  const keep = () => G.save('tk-out', JSON.stringify(out.filter((r) => !r.pic).slice(-6)));
  const flush = async () => {
    if (busy || !out.length || sent > 60) return;
    busy = 1;
    try {
      if (!db && asked < 3 && window.claude?.use) {
        asked++;
        db = await claude.use('db');
      }
      while (db && out.length) {
        const r = out[0];
        await db.doc('reports/' + r.id).set(r);
        out.shift();
        sent++;
        keep();
        Bk.ok = r.kind;
      }
    } catch (e) {
      Bk.err = String(e).slice(0, 120);
    }
    busy = 0;
  };
  const text = (all) => {
    try {
      return Dg.lines(all).join('\n').slice(0, 6000);
    } catch (e) {
      return 'x ' + e.message;
    }
  };
  Bk.put = (kind, o = {}) => {
    const t = new Date();
    out.push({ id: t.toISOString().replace(/[:.]/g, '-') + '-' + sid + n++, at: t.toLocaleString('en-US'), ver: VER, kind, ...o });
    keep();
    flush();
  };
  /* called while everything is already lost: only write it down, it is sent after the restart */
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
  let want = 0;
  Bk.drawn = () => {
    if (!hit || want > 2) return;
    const t = performance.now() - hit.t;
    if (t < [900, 3500, 8000][want]) return;
    want++;
    try {
      (hit.pic ??= []).push(Bk.shot());
    } catch {}
  };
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
      want = 0;
    }
    if (hit && !hit.done) {
      hit.f.push(ms);
      if (now - hit.t > 9000) {
        hit.done = 1;
        const f = hit.f,
          s = [...f].sort((a, b) => b - a);
        (hit.pic || []).slice(0, 3).forEach((pic, k) => Bk.put('pic', { k, pic }));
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
    if (now - last > (hit && now - hit.t < 4000 ? 350 : 6000)) {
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
  setInterval(flush, 5000);
  Bk.flush = flush;
  Bk.out = () => out;
}
