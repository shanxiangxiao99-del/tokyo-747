/* When Zero is nearly done for, a song starts by itself, and it plays to its end whatever happens then.
   Nothing of it is ever seen: no player, no button. The song is his own file, dropped on the page once; it is kept in this browser alone and sent nowhere.
   To try it: with ?low=1 Zero is held at 25 for thirty seconds, from three seconds after he has begun, and nothing can kill him in that time
   No song that belongs to somebody may be put into the game or into the repository */
const Sng = { on: 0 };
{
  let own = null,
    held = 0,
    low = 0,
    weak = /[?&]low=1/.test(location.search) ? 33 : 0,
    t0 = performance.now();
  /* it has to be heard above falling houses */
  const loud = () => (Snd.on ? Math.min(1, Snd.v * 1.8) : 0);
  const done = () => {
    if (own) own.pause(), (own.currentTime = 0);
    Sng.on = 0;
  };
  Sng.stop = done;
  const poll = () => {
    const m = G.mode(),
      p = m === 'pause',
      dt = (performance.now() - t0) / 1000;
    t0 += dt * 1000;
    if (weak > 0 && m === 'fly' && Hr.on && !Hr.dead) {
      weak -= Math.min(dt, 0.5);
      if (weak < 30) (Hr.hp = 25), (Hr.inv = 0.5);
    }
    if (!own) return;
    if (m === 'menu') return void (Sng.on && done());
    /* a hard blow takes him from forty to nothing at once: then it begins there */
    if (Hr.on && Hr.hp <= 30) {
      if (!low && !Sng.on) (Sng.on = 1), (own.volume = loud()), own.play().catch(() => (Sng.on = low = 0));
      low = 1;
    } else if (Hr.hp > 40) low = 0;
    if (!Sng.on) return;
    own.volume = loud();
    if (p !== !!held) (held = p ? 1 : 0), p ? own.pause() : own.play().catch(() => {});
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
    own.onended = done;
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
