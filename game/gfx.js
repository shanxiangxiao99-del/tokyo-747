/* The picture settings of the player, all in one place: every slider here ends in one number that a shader or the level of detail reads.
   Kept in localStorage under tk-gx. Presets: low, medium, high, ultra. G.level (0 to 2) needs a new start, the rest works at once. */
const Gx = { v: {} };
{
  const T = {
    view: ['看多远', 'View distance', 0.5, 1.6],
    haze: ['空气雾', 'Haze', 0, 2],
    bloom: ['泛光', 'Bloom', 0, 2.5],
    expo: ['亮度', 'Brightness', 0.6, 1.6],
    sat: ['色彩', 'Colour', 0.5, 1.5],
    cars: ['车流', 'Traffic', 0, 1.5],
    refl: ['水面反射', 'Reflections', 0, 1],
    cloud: ['云的质量', 'Clouds', 0.3, 1],
    ao: ['接触阴影', 'Contact shadows', 0, 1.5],
    res: ['清晰度', 'Resolution', 0.5, 1],
    shp: ['锐化', 'Sharpening', 0, 1],
  };
  const DEF = { view: 1, haze: 1, bloom: 1, expo: 1, sat: 1, cars: 1, refl: 1, cloud: 1, ao: 1, res: 1, shp: 0.4 };
  /* level, and what is lowered with it */
  const PRE = [
    [0, { view: 0.8, refl: 0.6, cloud: 0.6, ao: 0, res: 0.85 }, '低', 'Low'],
    [1, { view: 0.7, refl: 0.7, cloud: 0.7, ao: 0.8, res: 0.85 }, '中', 'Medium'],
    [1, {}, '高', 'High'],
    [2, {}, '极致', 'Ultra'],
  ];
  Object.assign(Gx.v, DEF);
  try {
    const o = JSON.parse(localStorage.getItem('tk-gx') || '{}');
    for (const k in DEF) {
      const x = o?.[k];
      // A corrupt null, boolean or empty value is not a selected quality.
      // Keep defaults for those values; still accept prior numeric strings.
      if ((typeof x === 'number' || (typeof x === 'string' && x.trim())) && Number.isFinite(+x))
        Gx.v[k] = clamp(+x, T[k][2], T[k][3]);
    }
  } catch {}
  const base = {};
  Gx.apply = () => {
    const v = Gx.v;
    G.u.uOp.value.set(v.cars, v.refl, v.cloud, v.ao);
    G.u.uOq.value.set(v.bloom, v.expo, v.sat, v.haze);
    (G.u.uShp ??= { value: 0.4 }).value = v.shp;
    for (const k of ['lod', 'trees', 'ftree']) {
      base[k] ??= G.q[k];
      G.q[k] = base[k] * v.view;
    }
  };
  const keep = () => {
    try {
      localStorage.setItem('tk-gx', JSON.stringify(Gx.v));
    } catch {}
  };
  /* a new size means new buffers of hundreds of megabytes: only once the slider has come to rest */
  let tm = 0;
  const later = () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      tm = 0;
      Gx.size?.();
    }, 450);
  };
  // A preset/reset already applies the current resolution immediately.
  // Do not rebuild the render targets again when an older slider timer fires.
  const resizeNow = () => {
    if (!Gx.size) return;
    clearTimeout(tm);
    tm = 0;
    Gx.size();
  };
  // Both menu and pause panels can exist. Replace only the callbacks
  // belonging to the panel that is rebuilt, releasing its detached controls.
  const panels = new Map();
  const draw = () => {
    for (const boxes of panels.values()) for (const b of boxes) b();
  };
  /* fills el with the presets and the sliders */
  Gx.panel = (el, en) => {
    el.textContent = '';
    const boxes = [];
    panels.set(el, boxes);
    const p = document.createElement('div');
    p.className = 'pr';
    PRE.forEach(([l, d, zh, e]) => {
      const b = document.createElement('button');
      b.textContent = en ? e : zh;
      b.onclick = () => {
        Object.assign(Gx.v, { view: 1, refl: 1, cloud: 1, ao: 1, res: 1 }, d);
        keep();
        Gx.apply();
        resizeNow();
        draw();
        if (l !== G.level) Gx.level?.(l);
      };
      p.append(b);
      boxes.push(() =>
        b.classList.toggle(
          'on',
          l === G.level && ['view', 'refl', 'cloud', 'ao', 'res'].every((k) => Math.abs(Gx.v[k] - (d[k] ?? 1)) < 0.01),
        ),
      );
    });
    el.append(p);
    for (const k in T) {
      const l = document.createElement('label'),
        s = document.createElement('span'),
        i = document.createElement('input'),
        b = document.createElement('b');
      s.textContent = T[k][en ? 1 : 0];
      Object.assign(i, { type: 'range', min: T[k][2] * 100, max: T[k][3] * 100, step: 5 });
      i.setAttribute('aria-label', s.textContent);
      i.oninput = () => {
        Gx.v[k] = i.value / 100;
        keep();
        Gx.apply();
        if (k === 'res') later();
        draw();
      };
      l.append(s, i, b);
      el.append(l);
      boxes.push(() => {
        i.value = Math.round(Gx.v[k] * 100);
        b.textContent = Math.round(Gx.v[k] * 100) + '%';
      });
    }
    /* how many pictures a second at most: on a very fast screen an even step looks calmer than one that jumps */
    const f = document.createElement('div');
    f.className = 'pr';
    for (const n of [0, 180, 144, 120, 90, 60]) {
      const b = document.createElement('button');
      b.textContent = n ? n + (en ? ' fps' : ' 帧') : en ? 'No limit' : '帧率不限';
      b.onclick = () => {
        G.cap = n;
        G.save('tk-cap', n);
        draw();
      };
      f.append(b);
      boxes.push(() => b.classList.toggle('on', (G.cap || 0) === n));
    }
    el.append(f);
    const r = document.createElement('button');
    r.className = 'rs';
    r.textContent = en ? 'Back to the start values' : '恢复默认';
    r.onclick = () => {
      Object.assign(Gx.v, DEF);
      keep();
      Gx.apply();
      resizeNow();
      draw();
    };
    el.append(r);
    draw();
  };
  try {
    G.cap = +localStorage.getItem('tk-cap') || 0;
  } catch {}
  Gx.apply();
}
