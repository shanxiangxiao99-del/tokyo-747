/* When Zero is nearly done for, a song starts, and it plays to its end whatever happens then.
   The song he asked for belongs to somebody: it is not in the game, YouTube plays it, in YouTube's own small player, just as it is, and only for who has asked for that player. Or he picks his own file: then that one is played, and nothing is to be seen */
const Sng = { on: 0, how: '' };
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
    own = null,
    kind = 'y';
  try {
    /* nothing chosen yet: it starts by itself, in YouTube's player */
    kind = localStorage.getItem('tk-song') ?? 'y';
  } catch {}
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
    if (s === 1) Sng.run = 1;
    if (s === 0 && Sng.on && Sng.run) done();
  });
  /* got ready while he still has some strength left, so that it is there at once */
  const ready = () => {
    if (fr || no) return;
    box = document.createElement('div');
    box.id = 'song';
    box.style.cssText = 'position:fixed;right:18px;bottom:112px;width:214px;height:200px;z-index:2;border-radius:10px;overflow:hidden;box-shadow:0 6px 24px #0009;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .5s';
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
    if (own) own.a.pause(), (own.a.currentTime = 0);
    Sng.on = Sng.run = 0;
    away();
  };
  Sng.stop = done;
  const start = () => {
    Sng.on = 1;
    Sng.run = 0;
    Sng.t = performance.now();
    if (own && kind !== 'y') {
      Sng.how = 'o';
      own.a.volume = loud() ** 2;
      own.a.play().catch(() => {});
      return;
    }
    ready();
    Sng.how = 'y';
    box && (box.style.visibility = 'visible');
    say('playVideo');
  };
  const poll = () => {
    const m = G.mode ? G.mode() : 'menu',
      p = m === 'pause';
    if (m === 'menu') {
      label();
      if (Sng.on || fr) done();
      return;
    }
    const inIt = typeof Hr !== 'undefined' && Hr.on && !Hr.dead;
    label();
    if (inIt && Hr.hp < 65 && kind === 'y') ready();
    if (inIt && Hr.hp > 0 && Hr.hp < 30) {
      if (!low && !Sng.on) (kind === 'y' ? !no : kind === 'o' && own) ? start() : 0;
      low = 1;
    } else if (Hr.hp > 40) low = 0;
    if (!Sng.on) return;
    if (Sng.how === 'y') {
      if (!Sng.run && !p) {
        say('playVideo');
        /* the player does not come, or may not play here: then it stays quiet */
        if (no || performance.now() - Math.max(t0, Sng.t) > 9000) return (no = ok ? 0 : 1), done();
      }
      if (box && Sng.run && box.style.opacity !== '1') (box.style.visibility = 'visible'), (box.style.opacity = '1');
      const v = Math.round(100 * loud());
      if (ok && v !== vol) (vol = v), say(v ? 'unMute' : 'mute'), say('setVolume', v);
    } else if (own) own.a.volume = loud() ** 2;
    if (p !== !!held) {
      held = p ? 1 : 0;
      if (Sng.how === 'o') p ? own?.a.pause() : own.a.play().catch(() => {});
      else if (Sng.run) say(p ? 'pauseVideo' : 'playVideo');
    }
  };
  setInterval(poll, 180);
  /* the button in the menu: his own file, YouTube's player, or no song at all */
  let btn = null,
    pick = null,
    txt = '';
  const label = () => {
    if (!btn) {
      const at = document.getElementById('oSnd');
      if (!at) return;
      btn = document.createElement('button');
      btn.id = 'oSong';
      at.after(btn);
      pick = document.createElement('input');
      pick.type = 'file';
      pick.accept = 'audio/*,.mp3,.m4a,.ogg,.wav,.flac';
      pick.hidden = true;
      document.body.append(pick);
      pick.onchange = () => take(pick.files[0]);
      /* no file chosen: then YouTube's player, and the button says so. One more click and it is off */
      pick.oncancel = () => own || set('y');
      btn.onclick = () => {
        if (kind === 'o') set('y');
        else if (kind === 'y') set('');
        else if (own) set('o');
        else (pick.value = ''), pick.click();
      };
    }
    const zh = document.documentElement.lang !== 'en',
      t = kind === 'o' && own ? (zh ? '残血音乐：你的歌' : 'Low-health song: yours') : kind === 'y' ? (zh ? '残血音乐：自动' : 'Low-health song: automatic') : own ? (zh ? '残血音乐：关' : 'Low-health song: off') : zh ? '残血音乐：选你的歌' : 'Low-health song: pick a file';
    if (t !== txt) btn.textContent = txt = t;
  };
  const set = (k) => {
    kind = k;
    try {
      localStorage.setItem('tk-song', k);
    } catch {}
    label();
  };
  const take = (f) => {
    if (!f || Sng.on) return;
    mine(f);
    db(1, f);
    set('o');
  };

  /* his own copy of a song, from his own computer: dropped on the page once, kept in this browser alone, sent nowhere */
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
    const a = new Audio(URL.createObjectURL(f));
    a.preload = 'auto';
    a.onended = () => Sng.on && done();
    own = { a };
  };
  db(0).then(mine);
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    const f = [...(e.dataTransfer?.files || [])].find((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|ogg|wav|flac)$/i.test(f.name));
    if (!f || Sng.on) return;
    take(f);
    G.toast?.('♪ ' + f.name.slice(0, 40));
  });
}
