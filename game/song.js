/* When Zero is nearly done for, a song starts by itself, and it plays to its end whatever happens then.
   Nothing of it is ever seen: no player, no button. For everybody it is bgm.mp3, written for this game. Whoever has dropped a file of his own on the page once
   hears that instead; it is kept in his browser alone and sent nowhere.
   To try it: ?bgm=1 plays bgm.mp3 in any case and takes Zero down to 28 a few seconds after he has begun
   No song that belongs to somebody may be put into the game or into the repository */
const Sng = { on: 0 };
{
  let own = null,
    held = 0,
    low = 0,
    wait = /[?&]bgm=1/.test(location.search) ? 28 : 0;
  const trial = wait > 0;
  /* it has to be heard above falling houses */
  const loud = () => (Snd.on ? Math.min(1, Snd.v * 1.8) : 0);
  const done = () => {
    if (own) own.pause(), (own.currentTime = 0);
    Sng.on = 0;
  };
  Sng.stop = done;
  const poll = () => {
    if (!own) return;
    const m = G.mode(),
      p = m === 'pause';
    if (m === 'menu') return void (Sng.on && done());
    if (wait && Hr.on && !Hr.dead && !p && !--wait) Hr.hp = 28;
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
  db(0).then((f) => (f && !trial ? mine(f) : fetch('bgm.mp3').then((r) => (r.ok ? r.blob() : null)).then(mine).catch(() => {})));
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    Sng.take([...(e.dataTransfer?.files || [])].find((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|ogg|wav|flac)$/i.test(f.name)));
  });
}
