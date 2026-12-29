/* Shared low-health music with optional local override. */
const Sng = { on: 0 };
{
  let own = null,
    low = 0,
    gone = 0,
    lim = 45 /* health at which it starts (30 until 26.5: since missiles hurt less he hardly ever got there); once it has been heard to the end, 20 */,
    weak = /[?&]low=1/.test(location.search) ? 33 : 0,
    t0 = performance.now();
  const box = document.getElementById('esc'); /* the question asked by Esc holds the game as well */
  /* it has to be heard above falling houses */
  const loud = () => (Snd.on ? Math.min(1, Snd.v * 1.8) : 0);
  const done = () => {
    if (own) own.pause(), (own.currentTime = 0);
    Sng.on = 0;
  };
  Sng.stop = () => { if (own?.ended) done(); };
  const poll = () => {
    const m = G.mode(),
      p = m === 'pause' || !box.hidden,
      dt = (performance.now() - t0) / 1000;
    t0 += dt * 1000;
    if (weak > 0 && m === 'fly' && Hr.on && !Hr.dead) {
      weak -= Math.min(dt, 0.5);
      if (weak < 30) (Hr.hp = 25), (Hr.inv = 0.5);
    }
    if (m === 'menu') lim = 45;
    if (!own) return;
    const below = Hr.on && Hr.hp < lim + (lim < 45 ? 0.01 : 0);
    if (Sng.on) {
      /* dead, back in the menu, or in another aircraft: silence. Paused: it waits, and goes on from there */
      gone = m === 'menu' || !Hr.on ? gone + dt : 0;
      if (m === 'menu' || gone > 1 || Hr.dead) return (gone = 0), (low = below ? 1 : 0), done();
      if (p !== own.paused && !own.ended) p ? own.pause() : own.play().catch(() => {});
      own.volume = loud();
      low = below ? 1 : 0;
      return;
    }
    if (!below) { low = 0; return; }
    if (low || p || m === 'menu' || Hr.dead) return;
    low = Sng.on = 1;
    own.volume = loud();
    own.play().catch(() => { Sng.on = low = 0; });
  };
  setInterval(poll, 180);
  const db = (w, f) =>
    new Promise((r) => {
      try {
        const q = indexedDB.open('tk-song', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('s');
        q.onerror = () => r(null);
        q.onsuccess = () => {
          const t = q.result.transaction('s', w ? 'readwrite' : 'readonly').objectStore('s'),
            k = w ? t.put(f, 'one') : t.get('one');
          k.onsuccess = () => r(w ? 1 : k.result || null);
          k.onerror = () => r(null);
        };
      } catch {
        r(null);
      }
    });
  const mine = (f) => {
    if (!f) return;
    own = new Audio(URL.createObjectURL(f));
    own.preload = 'auto';
    own.onended = () => (done(), (lim = 20));
  };
  Sng.take = (f) => {
    if (!f || Sng.on) return;
    mine(f);
    return db(1, f);
  };
  Sng.has = () => !!own;
  db(0).then((f) => (f ? mine(f) : fetch('bgm.mp3').then((r) => (r.ok ? r.blob() : null)).then(mine).catch(() => {})));
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    Sng.take([...(e.dataTransfer?.files || [])].find((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|ogg|wav|flac)$/i.test(f.name)));
  });
}
