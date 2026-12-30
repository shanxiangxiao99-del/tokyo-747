/* Shared settings, maths, GLSL and the physically based sky. */
const G = { q: {}, u: {}, t: 0 };
/* where these files came from: the landmarks are made on other cores with the same files (Vs.early in sights.js) */
G.src = { three: document.currentScript?.previousElementSibling?.src, base: document.currentScript?.src };
/* a file that does not arrive (the server was busy for a moment) is asked for again, three times at most */
G.again = (f, n = 0) =>
  f().catch((e) => {
    if (n > 2) throw e;
    return new Promise((r) => setTimeout(r, 700 + n * 1500)).then(() => G.again(f, n + 1));
  });
G.get = (u) =>
  G.again(async () => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u + ' ' + r.status);
    return r;
  });
/* What takes seconds to work out and is the same every time is kept in the browser: the second time the game opens it is read back.
   Each thing is kept under one name together with a key made of everything it was made from (the text of the files, the numbers that went in): if any of that
   changes the key is another one, it is worked out anew and written over the old one. Where a browser keeps nothing, all goes on as before */
const Kp = {};
{
  let db = null;
  const open = () =>
      (db ??= new Promise((r) => {
        try {
          const q = indexedDB.open('tk-kept', 1);
          q.onupgradeneeded = () => q.result.createObjectStore('k');
          q.onsuccess = () => r(q.result);
          q.onerror = q.onblocked = () => r(null);
          setTimeout(() => r(null), 4000);
        } catch {
          r(null);
        }
      })),
    hex = (b) => Array.from(new Uint8Array(b).subarray(0, 12), (v) => v.toString(16).padStart(2, '0')).join(''),
    sum = (b) => crypto.subtle.digest('SHA-256', b).then(hex);
  Kp.off = /[?&]nokeep/.test(self.location?.search || '');
  /* the key of a row of things: 'url:...' the text behind it, numbers in rows, words, plain objects (rows of numbers inside them count as well) */
  Kp.key = async (...L) => {
    try {
      if (Kp.off || !self.crypto?.subtle || !self.indexedDB) return null;
      const o = await Promise.all(
        L.map(async (v) => {
          if (typeof v === 'string' && v.startsWith('url:')) return sum(await (await fetch(v.slice(4), { cache: 'force-cache' })).arrayBuffer());
          if (ArrayBuffer.isView(v)) return sum(v);
          if (v && typeof v === 'object') {
            const B = [],
              t = JSON.stringify(v, (k, w) => (ArrayBuffer.isView(w) ? (B.push(w), '#' + w.constructor.name + w.length) : typeof w === 'function' ? 'f' : w));
            return sum(await new Blob([t, ...B]).arrayBuffer());
          }
          return String(v);
        }),
      );
      return o.join(' ');
    } catch {
      return null;
    }
  };
  const tell = (w, f) =>
    open().then(
      (d) =>
        d &&
        new Promise((r) => {
          try {
            const t = d.transaction('k', w ? 'readwrite' : 'readonly'),
              q = f(t.objectStore('k'));
            q.onsuccess = () => r(q.result);
            q.onerror = t.onabort = () => r(null);
          } catch {
            r(null);
          }
        }),
    );
  Kp.get = (n) => (Kp.off ? Promise.resolve(null) : tell(0, (s) => s.get(n)).catch(() => null));
  Kp.put = (n, key, v) => (Kp.off || !key ? Promise.resolve(null) : tell(1, (s) => s.put({ key, v }, n)).catch(() => null));
  /* where a script of this page came from, with its version */
  Kp.src = (n) => 'url:' + ([...document.scripts].find((s) => new RegExp('/' + n + '\\.js').test(s.src))?.src || n + '.js');
}
/* the browser's own Math.hypot is slow and leaves an array behind on every call, tens of thousands of times in a picture of a crash.
   The same sum in the same order, so every bit of the result is the same */
{
  const slow = Math.hypot;
  /* no use of "arguments": with it the browser can't build this into the place it is called from, and every call leaves 43 bytes behind */
  const fast = function (x, y, z, w, v, u) {
    if (w !== undefined || y === undefined)
      return u !== undefined ? slow(x, y, z, w, v, u) : v !== undefined ? slow(x, y, z, w, v) : w !== undefined ? slow(x, y, z, w) : x === undefined ? 0 : slow(x);
    if (z !== undefined) {
      const a = Math.abs(x),
        b = Math.abs(y),
        c = Math.abs(z),
        m = a > b ? (a > c ? a : c) : b > c ? b : c;
      if (!(m > 0 && m < Infinity)) return a === 0 && b === 0 && c === 0 ? 0 : slow(x, y, z);
      const d = a / m,
        e = b / m,
        f = c / m,
        s = d * d,
        q = e * e,
        p = s + q;
      const r = Math.sqrt(p + (f * f - (p - s - q))) * m;
      return r === r ? r : slow(x, y, z);
    }
    const a = Math.abs(x),
      b = Math.abs(y),
      m = a > b ? a : b;
    if (!(m > 0 && m < Infinity)) return a === 0 && b === 0 ? 0 : slow(x, y);
    const d = a / m,
      e = b / m;
    return Math.sqrt(d * d + e * e) * m;
  };
  /* only where this browser adds up the same way */
  let ok = 1;
  for (let i = 1; i < 400 && ok; i++) {
    const x = Math.sin(i) * i,
      y = Math.cos(i * 7) * 3,
      z = Math.sin(i * 3) / i;
    if (fast(x, y, z) !== slow(x, y, z) || fast(x, z) !== slow(x, z)) ok = 0;
  }
  if (ok) Math.hypot = fast;
}
{
  const qs = new URLSearchParams(location.search);
  const LV = [
    {
      n: 'test',
      hm: 2048,
      lod: 3200,
      rad: 7500,
      cloud: 0.33,
      cs: 30,
      trees: 1100,
      ftree: 4500,
      msaa: 0,
      dpr: 1,
      bl: 5,
    },
    {
      n: 'high',
      hm: 4096,
      lod: 7000,
      rad: 20000,
      cloud: 0.4,
      cs: 44,
      trees: 2300,
      ftree: 9500,
      msaa: 2,
      dpr: 1.25,
      bl: 6,
    },
    {
      n: 'ultra',
      hm: 8192,
      lod: 11000,
      rad: 23500,
      cloud: 0.5,
      cs: 64,
      trees: 4000,
      ftree: 15000,
      msaa: 4,
      dpr: 2,
      bl: 7,
    },
  ];
  // Cards with a lot of memory start at the very best picture, everything else at High: Ultra alone needs more than 8 GB. Explicit presets and saved choices win.
  let lv = 2;
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      x = g?.getExtension('WEBGL_debug_renderer_info'),
      n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : '';
    G.vu = g ? g.getParameter(g.MAX_VERTEX_UNIFORM_VECTORS) : 256;
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    if (
      !/RTX (3080|3090|40[789]0|50[789]0|[456]000)|RX (6[89]|7[789]|90)\d\d|M\d+ (Max|Ultra)|SwiftShader|llvmpipe/.test(
        n,
      ) ||
      /(4070|5070|4080|5080) Laptop/.test(n)
    )
      lv = 1;
    /* version 24.0 lowered the picture by itself after a crash. Never again, and what it took is given back once */
    if (!localStorage.getItem('tk-241')) {
      localStorage.setItem('tk-241', '1');
      localStorage.removeItem('tk-q2');
      localStorage.removeItem('tk-lost');
    }
    const kept = localStorage.getItem('tk-q2');
    if (kept !== null) lv = +kept;
  } catch {}
  if (qs.has('q')) lv = +qs.get('q');
  G.level = LV[lv] ? lv : 2;
  G.q = LV[G.level];
  G.enhanced = G.level > 0 && qs.get('look') !== 'original';
  /* how much smoke and dust: 0 almost none, 1 little, 2 as in real life */
  G.SMK = [0.04, 0.14, 0.4];
  G.smkI = 0;
  try {
    /* he asked for less smoke: everybody starts again at almost none */
    if (!localStorage.getItem('tk-245')) {
      localStorage.setItem('tk-245', '1');
      localStorage.removeItem('tk-smk');
    }
    G.smkI = Math.min(2, +(localStorage.getItem('tk-smk') ?? 0) || 0);
  } catch {}
  G.smk = G.SMK[G.smkI];
  // An unfinished graphics-initialization attempt is evidence for this tab
  // only. Confirmed diagnostics and user preferences remain origin-wide.
  const storageFor = (k) => k === 'tk-try1' || k === 'tk-try2' ? sessionStorage : localStorage;
  G.save = (k, v) => {
    try {
      storageFor(k).setItem(k, v);
    } catch {}
  };
  G.phys = 0;
  G.load = (k, d) => {
    try {
      return storageFor(k).getItem(k) ?? d;
    } catch {
      return d;
    }
  };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  DEG = Math.PI / 180,
  TAU = Math.PI * 2;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w),
  COL = (c) => new THREE.Color().setStyle(c, THREE.SRGBColorSpace);
/* local metres: x east, z south, origin 139.770E 35.630N */
const LL = (lon, lat) => [(lon - 139.77) * 90562, (35.63 - lat) * 110940];
const HX = -25076,
  HS = 49152,
  GY = 4; /* height-map corner, size; land level */
const hashI = (i, j, k = 0) => {
  let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 974634777);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const RNG = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- sky: single scattering + simple multiple scattering, solved on the CPU ---------- */
G.sky = {
  presets: [
    {
      k: 'gold',
      el: 8.4,
      az: 247,
      haze: 5.8,
      fog: 15,
      expo: 0.27,
      cov: 0.36,
      nt: 0.16,
      lo: [0.9, 0.985, 1.13],
      hi: [1.085, 1.0, 0.86],
      sat: 0.1,
      con: 0.1,
    },
    {
      k: 'noon',
      el: 39,
      az: 214,
      haze: 4.8,
      fog: 11,
      expo: 0.128,
      cov: 0.4,
      nt: 0,
      lo: [0.9, 0.99, 1.1],
      hi: [1.055, 1.012, 0.93],
      sat: 0.11,
      con: 0.12,
    },
    {
      k: 'blue',
      el: -3.2,
      az: 250,
      haze: 4.5,
      fog: 17,
      expo: 2.5,
      cov: 0.33,
      nt: 0.9,
      lo: [0.86, 0.98, 1.17],
      hi: [1.07, 1.0, 0.9],
      sat: 0.1,
      con: 0.08,
    },
    {
      k: 'night',
      el: 36,
      az: 150,
      haze: 4,
      fog: 24,
      expo: 4.2,
      cov: 0.3,
      nt: 1,
      moon: 0.0024,
      lo: [0.8, 0.97, 1.26],
      hi: [1.06, 1.0, 0.89],
      sat: 0.12,
      con: 0.06,
    },
    {
      k: 'rain',
      rain: 1,
      el: 48,
      az: 205,
      haze: 9,
      fog: 46,
      expo: 0.4,
      cov: 0.87,
      nt: 0.45,
      lo: [0.88, 0.99, 1.11],
      hi: [1.02, 1.0, 0.97],
      sat: 0.08,
      con: 0.2,
    },
    {
      k: 'storm',
      rain: 1.4,
      el: 48,
      az: 150,
      haze: 9,
      fog: 58,
      expo: 4,
      cov: 0.9,
      nt: 1,
      lo: [0.78, 0.96, 1.26],
      hi: [1.06, 1.0, 0.9],
      sat: 0.1,
      con: 0.1,
    },
  ],
  W: 128,
  H: 96,
};
{
  const S = G.sky,
    Re = 6371e3,
    Ra = 6471e3,
    bR = [5.802e-6, 13.558e-6, 33.1e-6],
    oz = [0.65e-6, 1.881e-6, 0.085e-6],
    scatter = [0.92, 0.96, 1];
  const sph = (r, mu, R) => {
    const b = r * mu,
      c = r * r - R * R,
      d = b * b - c;
    return d < 0 ? -1 : -b + Math.sqrt(d);
  };
  const dens = (h, out) => {
      out[0] = Math.exp(-h / 8000);
      out[1] = Math.exp(-h / 1200);
      out[2] = Math.max(0, 1 - Math.abs(h - 25000) / 15000);
      return out;
    },
    TH = 40,
    TM = 96;
  let atmosphere;
  /* Density integrals depend on altitude and view angle, not on the weather
     preset. Retain their original double precision and operation order. */
  const airColumns = () => {
    if (atmosphere) return atmosphere;
    const tab = new Float64Array(TH * TM * 4), D = [0, 0, 0];
    // The fixed table's angular and quadrature samples do not depend on
    // altitude. Keep their double precision and the original multiply order.
    const mus = new Float64Array(TM), ts = new Float64Array(32), dts = new Float64Array(32);
    for (let j = 0; j < TM; j++) mus[j] = -0.22 + 1.22 * (j / (TM - 1)) ** 1.6;
    for (let k = 0; k < 32; k++) {
      ts[k] = ((k + 0.5) / 32) ** 2;
      dts[k] = (2 * (k + 0.5)) / 32;
    }
    for (let i = 0; i < TH; i++) {
      const h = (i / (TH - 1)) ** 2 * 99e3,
        r = Re + h + 1,
        hor = -Math.sqrt(Math.max(0, 1 - (Re / r) ** 2));
      for (let j = 0; j < TM; j++) {
        const mu = mus[j], o = (i * TM + j) * 4;
        if (mu < hor - 0.004) {
          tab[o + 3] = -1;
          continue;
        }
        const L = sph(r, mu, Ra);
        let a = 0,
          b = 0,
          c = 0;
        for (let k = 0; k < 32; k++) {
          const t = ts[k] * L,
            dt = (L * dts[k]) / 32,
            hh = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - Re),
            d = dens(hh, D);
          a += d[0] * dt;
          b += d[1] * dt;
          c += d[2] * dt;
        }
        tab[o] = a;
        tab[o + 1] = b;
        tab[o + 2] = c;
        tab[o + 3] = ss(hor - 0.004, hor + 0.004, mu);
      }
    }
    return (atmosphere = tab);
  };
  S.compute = (p) => {
    const mE = 4.4e-6 * p.haze * 0.5,
      mS = 4.0e-6 * p.haze * 0.5,
      W = S.W,
      H = S.H,
      overcast = p.rain || p.lid,
      M = 32,
      skySteps = overcast ? 0 : M;
    const sampleT = new Float64Array(skySteps),
      sampleDt = new Float64Array(skySteps);
    for (let k = 0; k < skySteps; k++) {
      sampleT[k] = ((k + 0.5) / M) ** 2.4;
      sampleDt[k] = ((k + 0.5) / M) ** 1.4;
    }
    const D = overcast ? null : [0, 0, 0];
    const columns = airColumns(),
      tab = new Float32Array(TH * TM * 3);
    for (let i = 0; i < TH * TM; i++) {
      const p = i * 4, o = i * 3,
        a = columns[p], b = columns[p + 1], c = columns[p + 2], ed = columns[p + 3];
      if (ed < 0) continue;
      for (let q = 0; q < 3; q++) tab[o + q] = Math.exp(-(bR[q] * a + mE * b + oz[q] * c)) * ed;
    }
    const Tr = (h, mu, out) => {
      const y = clamp(Math.sqrt(clamp(h, 0, 99e3) / 99e3) * (TH - 1), 0, TH - 1.001),
        x = clamp(Math.pow(clamp((mu + 0.22) / 1.22, 0, 1), 1 / 1.6) * (TM - 1), 0, TM - 1.001),
        i = y | 0,
        j = x | 0,
        f = y - i,
        g = x - j;
      for (let q = 0; q < 3; q++) {
        const A = (i * TM + j) * 3 + q,
          B = A + TM * 3;
        out[q] = mix(mix(tab[A], tab[A + 3], g), mix(tab[B], tab[B + 3], g), f);
      }
      return out;
    };
    const E = 20 * (p.moon || 1),
      el = p.el * DEG,
      sy = Math.sin(el),
      sx = Math.cos(el),
      d = overcast ? null : new Float32Array(W * H * 4),
      h16 = new Uint16Array(W * H * 4),
      T = [0, 0, 0],
      r0 = Re + 150;
    // Exact double-precision angle and ray factors are shared by all
    // azimuths/elevations that originally evaluated the same expression.
    const azCos = overcast ? null : new Float64Array(W), azSin = overcast ? null : new Float64Array(W),
      rayT = overcast ? null : new Float64Array(skySteps), rayDt = overcast ? null : new Float64Array(skySteps);
    if (!overcast) for (let i = 0; i < W; i++) {
      const az = (i / (W - 1)) * Math.PI;
      azCos[i] = Math.cos(az);
      azSin[i] = Math.sin(az);
    }
    const amb = [0, 0, 0],
      side = [0, 0, 0];
    for (let j = 0; j < H; j++) {
      const e = ((j / (H - 1)) ** 2 * Math.PI) / 2 + 0.0006,
        vy = Math.sin(e), ce = Math.cos(e);
      if (!overcast) {
        const L = sph(r0, vy, Ra);
        for (let k = 0; k < skySteps; k++) {
          rayT[k] = sampleT[k] * L;
          rayDt[k] = (L * 2.4 * sampleDt[k]) / M;
        }
      }
      // Closed-lid radiance is independent of azimuth. Share it across
      // the row, but keep the original per-pixel ambient summation order.
      let lid, lidR, lidG, lidB;
      if (overcast) {
        const v = Math.exp(-vy * 4.5);
        if (p.k === 'rain' || p.day) {
          const l = 0.62 * (0.5 + 0.5 * vy) + 0.3 * v;
          lid = [l * 0.88, l * 0.95, l * 1.04];
        } else {
          const w = Math.exp(-vy * 15);
          lid = [0.0023 + 0.0042 * v + 0.0105 * w, 0.0033 + 0.0046 * v + 0.0068 * w, 0.0061 + 0.0062 * v + 0.0032 * w];
        }
        if (p.tint) lid = lid.map((q, i) => q * mix(p.tint[i], p.glow[i], v * v));
        // Match the old Float32 staging and half rounding, once per row.
        const half = THREE.DataUtils.toHalfFloat;
        lidR = half(Math.min(Math.fround(lid[0]), 6e4));
        lidG = half(Math.min(Math.fround(lid[1]), 6e4));
        lidB = half(Math.min(Math.fround(lid[2]), 6e4));
      }
      for (let i = 0; i < W; i++) {
        let R = lid;
        if (!overcast) {
          const vx = ce * azCos[i], vz = ce * azSin[i],
            nu = vx * sx + vy * sy;
          const pr = 0.0597 * (1 + nu * nu),
            g = 0.76,
            pm = (0.1194 * (1 - g * g) * (1 + nu * nu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * nu, 1.5));
          let a = 0, b = 0, c = 0;
          R = [0, 0, 0];
          /* Only clear skies need this directional radiance integral. */
          for (let k = 0; k < skySteps; k++) {
            const t = rayT[k],
              dt = rayDt[k],
              x = vx * t,
              y = r0 + vy * t,
              z = vz * t,
              r = Math.sqrt(x * x + y * y + z * z),
              h = Math.max(0, r - Re),
              density = dens(h, D);
            a += density[0] * dt * 0.5;
            b += density[1] * dt * 0.5;
            c += density[2] * dt * 0.5;
            const ms = (x * sx + y * sy) / r;
            Tr(h, ms, T);
            const mf = 0.05 * ss(-0.16, 0.25, ms) * (1 + 0.6 * ss(0, 0.5, ms));
            for (let q = 0; q < 3; q++) {
              const tv = Math.exp(-(bR[q] * a + mE * b + oz[q] * c));
              R[q] +=
                tv *
                dt *
                E *
                (T[q] * (bR[q] * density[0] * pr + mS * density[1] * pm) +
                  mf * scatter[q] * (bR[q] * density[0] + mS * density[1]) * (T[q] * 0.6 + 0.4));
            }
            a += density[0] * dt * 0.5;
            b += density[1] * dt * 0.5;
            c += density[2] * dt * 0.5;
          }
          if (p.k === 'night') {
            const v = Math.exp(-vy * 4.5),
              v2 = Math.exp(-vy * 14);
            R[0] = R[0] * 0.5 + 0.0028 * v + 0.0118 * v2 + 0.0006;
            R[1] = R[1] * 0.75 + 0.0027 * v + 0.0071 * v2 + 0.0011;
            R[2] = R[2] * 1.1 + 0.0042 * v + 0.0036 * v2 + 0.0027;
          } else if (p.k === 'blue') {
            const v = Math.exp(-vy * 16);
            R[0] += 0.003 * v;
            R[1] += 0.002 * v;
            R[2] += 0.0012 * v;
          }
        }
        const o = (j * W + i) * 4;
        if (overcast) {
          h16[o] = lidR;
          h16[o + 1] = lidG;
          h16[o + 2] = lidB;
          h16[o + 3] = 15360; // half-float 1
        } else {
          d[o] = R[0];
          d[o + 1] = R[1];
          d[o + 2] = R[2];
          d[o + 3] = 1;
        }
        const dw =
          (((i === 0 || i === W - 1 ? 0.5 : 1) * 2 * Math.PI) / (W - 1)) *
          ce *
          ((((2 * (j / (H - 1))) / (H - 1)) * Math.PI) / 2);
        for (let q = 0; q < 3; q++) {
          amb[q] += R[q] * dw * vy;
          side[q] += R[q] * dw * ce * 0.32;
        }
      }
    }
    if (d) for (let i = 0; i < d.length; i++) h16[i] = THREE.DataUtils.toHalfFloat(Math.min(d[i], 6e4));
    Tr(150, sy, T);
    const sun = T.map((v) => v * E * (p.k === 'blue' || p.rain || p.lid ? 0 : 1));
    return { h16, sun, amb, side };
  };
  S.tex = new THREE.DataTexture(new Uint16Array(S.W * S.H * 4), S.W, S.H, THREE.RGBAFormat, THREE.HalfFloatType);
  S.tex.magFilter = S.tex.minFilter = THREE.LinearFilter;
  S.tex.needsUpdate = !0;
}
/* tiling 2D noise: r value noise (128 cells), g another, b four-octave fbm (64 cells), a value noise at 256 cells */
G.noise2 = () => {
  const n = 1024,
    d = new Uint16Array(n * n * 4),
    H = THREE.DataUtils.toHalfFloat,
    lat = (m, s) => {
      const a = new Float32Array(m * m);
      for (let i = 0; i < m * m; i++) a[i] = hashI(i % m, (i / m) | 0, s);
      return a;
    };
  const oct = function* (m, s) {
    const L = lat(m, s),
      o = new Float32Array(n),
      k = n / m;
    const w = new Float32Array(k);
    for (let i = 0; i < k; i++) {
      const f = i / k;
      w[i] = f * f * (3 - 2 * f);
    }
    /* Reuse adjacent horizontally interpolated lattice rows. Keep double
       precision intermediates so the final Float32 write is unchanged. */
    let p = new Float64Array(n),
      q = new Float64Array(n);
    const row = (j, dst) => {
      const a = j * m;
      for (let i = 0, x = 0; i < m; i++) {
        const lo = L[a + i],
          d = L[a + (i + 1) % m] - lo;
        for (let t = 0; t < k; t++) dst[x++] = lo + d * w[t];
      }
    };
    row(0, p);
    for (let j = 0; j < m; j++) {
      row((j + 1) % m, q);
      for (let t = 0; t < k; t++) {
        const fy = w[t];
        for (let x = 0; x < n; x++) o[x] = p[x] + (q[x] - p[x]) * fy;
        yield o;
      }
      const tmp = p;
      p = q;
      q = tmp;
    }
  };
  const A = oct(128, 1),
    B = oct(128, 2),
    C = [oct(64, 3), oct(128, 4), oct(256, 5), oct(512, 6)],
    D = oct(256, 7);
  // Consume one row from every octave at a time. Each row retains the
  // original Float32 rounding; the final channel blending order is unchanged.
  for (let y = 0; y < n; y++) {
    const a = A.next().value, b = B.next().value, c0 = C[0].next().value, c1 = C[1].next().value,
      c2 = C[2].next().value, c3 = C[3].next().value, e = D.next().value, o = y * n * 4;
    for (let i = 0; i < n; i++) {
      d[o + i * 4] = H(a[i]);
      d[o + i * 4 + 1] = H(b[i]);
      d[o + i * 4 + 2] = H(c0[i] * 0.5 + c1[i] * 0.27 + c2[i] * 0.15 + c3[i] * 0.08);
      d[o + i * 4 + 3] = H(e[i]);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = !0;
  t.needsUpdate = !0;
  return t;
};
/* uniforms every world shader shares */
Object.assign(G.u, {
  uSky: { value: G.sky.tex },
  uSun: { value: V3(0, 1, 0) },
  uSunC: { value: V3(1, 1, 1) },
  uAmb: { value: V3() },
  uSide: { value: V3() },
  uHaze: { value: 4 },
  uNt: { value: 0 },
  uT: { value: 0 },
  uTT: { value: 0 },
  uTr: { value: V4(0, 0, -1, 0) },
  uNr: { value: V4(0, 0, -1, 0) },
  uCr: { value: Array.from({ length: 12 }, () => V4(0, 0, -1, 0)) },
  uCam: { value: V3() },
  uCov: { value: 0.5 },
  tHm: { value: null },
  tSh: { value: null },
  tMask: { value: null },
  /* metres to the water line + 128, and how natural that line is (shore.js) */
  tBk: { value: null },
  tIs: { value: null },
  uIs: { value: new THREE.Vector4(1e7, 1e7, 1, 0) },
  uIs2: { value: new THREE.Vector4(1e7, 1e7, 1, 0) },
  tSeed: { value: null },
  tN3: { value: null },
  tN2: { value: G.noise2() },
  uZ: { value: 0 },
  uImpN: { value: 0 },
  uWet: { value: 0 },
  /* where the burning air stands (fluid.js), lowest and highest corner; w: is there any */ uHb0: { value: V4() },
  uHb1: { value: V4() },
  uBolt: { value: V4(0, 0, 0, 3000) } /* lightning inside the clouds: x, z, strength, reach */,
  tPs: { value: null },
  uPsM: { value: new THREE.Matrix4() },
  uPsOn: { value: 0 },
  /* the bomb: middle, how far its wave has run, 1 while there is one; the radii within which nothing and within which half of the houses stand; its light */
  uNk: { value: V4(0, 0, 0, 0) },
  /* and an earlier one, where the fighter has dropped two */
  uNkB: { value: [V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0)] },
  uNk2: { value: V4(2100, 5200, 130, 0) },
  uNb: { value: V4(0, -9999, 0, 0) },
  uNbc: { value: V3() },
  uL: { value: Array.from({ length: 4 }, () => V4(0, -9999, 0, 1)) },
  uLc: { value: Array.from({ length: 4 }, () => V3()) },
  /* the landing lights (beam.js): where they are and how strong, which way they shine */
  uSp: { value: V4(0, 0, 0, 0) },
  uSd: { value: V4(0, 0, -1, 0) },
  /* where the aircraft is, 1 while it flies */
  uJt: { value: V4(0, 9e5, 0, 0) },
  /* the player's own picture settings (gfx.js): traffic, reflections, clouds, contact shadows; bloom, brightness, colour, haze */
  uOp: { value: V4(1, 1, 1, 1) },
  uOq: { value: V4(1, 1, 1, 1) },
  uImp: { value: Array.from({ length: 10 }, () => V4(0, -9999, 0, 1)) },
  uImT: { value: new Float32Array(10).fill(-1e4) },
  uSpare: { value: 0 },
  uSee: { value: V4() },
  uRf: { value: V3() },
  tGd: { value: null },
  uGd: { value: V4() },
  /* extreme weather (wild.js): snow that lies, power cuts, -, earthquake. Wind: way it blows (x, z), strength. Earthquake: way of the waves (x, z), its own time */
  uWx: { value: V4() },
  uWv: { value: V4(1, 0, 0, 0) },
  uQk: { value: V4(1, 0, 0, 0) },
});
const skyCache = new Map();
G.skyOf = (p) => {
  let r = skyCache.get(p);
  if (!r) skyCache.set(p, (r = G.sky.compute(p)));
  return r;
};
G.setSky = (i) => {
  const p = G.sky.presets[i],
    r = G.skyOf(p),
    u = G.u;
  G.skyI = i;
  G.skyP = p;
  G.sky.tex.image.data.set(r.h16);
  G.sky.tex.needsUpdate = !0;
  const el = Math.max(p.el, p.k === 'blue' ? 2 : p.el) * DEG,
    az = p.az * DEG;
  u.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  G.sunEl = p.el;
  u.uSunC.value.set(...r.sun);
  {
    const k = p.k === 'night' ? 1.3 : 1.75,
      w = p.k === 'noon' ? 0.5 : p.k === 'gold' ? 0.3 : 0.2,
      gr = (c) => {
        const l = c[0] * 0.27 + c[1] * 0.6 + c[2] * 0.13;
        return [mix(c[0], l * 1.03, w), mix(c[1], l, w), mix(c[2], l * 0.97, w)];
      };
    /* light that has bounced about a city loses most of its blue */ u.uAmb.value.set(...gr(r.amb)).multiplyScalar(k);
    u.uSide.value.set(...gr(r.side)).multiplyScalar(k);
  }
  u.uHaze.value = (p.fog || p.haze) * 0.5;
  // Keep the distance cue, but let mid-distance buildings stand out in clear air.
  if (G.enhanced && !p.rain && !p.lid && p.el > 0 && p.nt < 1) u.uHaze.value *= 0.81;
  u.uNt.value = p.nt;
  u.uCov.value = p.cov;
  G.expo = p.expo;
  if (typeof Fx !== 'undefined' && Fx.uLo) {
    const n = p.nt > 0.8;
    Fx.uLo.value.set(...(p.lo || (n ? [0.82, 0.97, 1.22] : [0.92, 0.99, 1.08])));
    Fx.uHi.value.set(...(p.hi || (n ? [1.05, 1, 0.9] : [1.03, 1, 0.95])));
    Fx.uSc.value.set(p.sat ?? 0.08, p.con ?? 0.08);
  }
  G.shDirty = !0;
};
G.glsl = `
#define PI 3.14159265
uniform sampler2D uSky,tHm,tSh,tMask,tSeed,tIs,tBk;uniform vec4 uIs,uIs2;uniform sampler2D tPs;uniform highp sampler3D tN3;
uniform vec3 uSun,uSunC,uAmb,uSide,uCam;uniform vec4 uNr,uCr[12];uniform float uTT;uniform float uHaze,uNt,uT,uCov,uPsOn;uniform mat4 uPsM;
uniform sampler2D tN2;uniform int uZ,uImpN;uniform float uWet;uniform vec4 uBolt;uniform vec4 uHb0,uHb1;
uniform vec3 uRf;uniform vec4 uGd,uWx,uWv,uQk;
float PWR=1.;/* 0 where the lamps are out */
#define GDT .008
#define DUG(p) if(uGd.w>.5){vec2 gq=((p)-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.){vec4 gk=textureLod(tGd,gq,0.);if(max(gk.r,gk.g)>GDT)discard;}}
uniform vec4 uNk,uNk2,uNb;uniform vec4 uNkB[4];vec4 nkP(vec2 p){if(uNkB[0].w<.5)return uNk;float a=distance(p,uNk.xy),m=uNk2.y*1.15;vec4 r=uNk;for(int i=0;i<4;i++){if(uNkB[i].w<.5)break;float b=distance(p,uNkB[i].xy);if(b<m){m=b;r=uNkB[i];}}return uNk.w>.5&&uNk.z-a>560.&&a<m?uNk:r;}uniform vec3 uNbc;uniform vec4 uL[4],uSp,uSd,uJt,uOp,uOq;uniform vec3 uLc[4];uniform vec4 uImp[10];uniform float uImT[10];
#define T3(p) textureLod(tN3,p,0.)
#define TSK(p) textureLod(uSky,p,0.)
#define TSH(p) textureLod(tSh,p,0.)
#define TMK(p) textureLod(tMask,p,0.)
#define TPS(p) textureLod(tPs,p,0.)
const vec2 HX=vec2(-25076.);const float HS=49152.;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gL=-9.; /* log2 of metres per pixel: keeps noise from shimmering far away */
float vn(vec2 p){return textureLod(tN2,p*.0078125,0.).r;}
float fb(vec2 p){return textureLod(tN2,p*.015625,0.).b;}
float VN(vec2 p,float f){return textureLod(tN2,p*(f*.0078125),max(gL+log2(f*8.),0.)).r;}
float FB(vec2 p,float f){return textureLod(tN2,p*(f*.015625),max(gL+log2(f*16.),0.)).b;}
/* scorching from impacts: 0 clean .. 1 black */
/* rings where drops hit a puddle */
vec2 rip(vec2 p){vec2 o=vec2(0.);for(int k=uZ;k<2;k++){vec2 g=p*(k==0?2.3:3.7)+float(k)*5.3,i=floor(g),f=fract(g)-.5;vec2 r=h2(i);float t=fract(uT*(.9+.5*r.x)+r.y);vec2 d=f-(r-.5)*.5;float l=length(d),e=l-t*.42;o+=d/max(l,.02)*sin(clamp(e*46.,-3.14,3.14))*exp(-e*e*260.)*(1.-t);}return o;}
float burnt(vec3 p){float k=-9.,nk=0.;vec4 uNk=nkP(p.xz);if(uNk.w>.5){float D=distance(p.xz,uNk.xy);if(D<uNk.z&&D<uNk2.y*1.15)nk=.86*smoothstep(uNk2.y*1.15,uNk2.x*.7,D)*smoothstep(0.,420.,uNk.z-D)*(.3+.7*smoothstep(.3,.62,fb(p.xz*.045)*.6+fb(p.xz*.31)*.4));}for(int i=uZ;i<uImpN;i++)k=max(k,1.-length(p-uImp[i].xyz)/uImp[i].w-1.9*(1.-smoothstep(.6,15.,uT-uImT[i])));if(k<-.55)return nk;float q=fb(p.xz*.3+p.y*.4),r=fb(p.xz*1.3+p.y*1.1+7.);return max(nk,(1.-smoothstep(.1,1.15,1.-k+(q-.5)*1.5+(r-.5)*.5))*(.62+.38*r));}
vec2 huv(vec2 p){return(p-HX)/HS;}
vec2 bank(vec2 p){vec2 t=textureLod(tBk,huv(p),0.).rg;return vec2(t.x*255.-128.,min(t.y*2.,1.));}
float beachK(vec2 p){return smoothstep(.52,.9,textureLod(tBk,huv(p),0.).g);}
/* the mountain island: height above the sea, forest, village, cliffs; -99 outside of its square */
vec4 isl4(vec2 p){vec4 r=vec4(-99.,0.,0.,0.);vec2 u=(p-uIs.xy)/uIs.z,v=(p-uIs2.xy)/uIs2.z;if(uIs.w>.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)r=textureLod(tIs,vec2(u.x*.5,u.y),0.);else if(uIs2.w>.5&&v.x>0.&&v.y>0.&&v.x<1.&&v.y<1.)r=textureLod(tIs,vec2(v.x*.5+.5,v.y),0.);return r;}
vec3 skyL(vec3 d){float hz=length(d.xz)+1e-5;float a=acos(clamp(dot(d.xz/hz,normalize(uSun.xz)),-1.,1.))/PI;float e=sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.));vec3 c=TSK(vec2(a*(127./128.)+.5/128.,e*(95./96.)+.5/96.)).rgb;
  if(uNt>.3){/* the light of the town hangs in the air above it: warm and low, strongest over the towers */vec2 q=vec2(-900.,-3600.)-uCam.xz;float l=length(q),z=dot(d.xz/hz,q/max(l,1.)),y=max(d.y,0.),b=.38+.62*mix(1.,smoothstep(-.35,1.,z),smoothstep(1500.,9000.,l));c+=uNt*uNt*b*(vec3(.0047,.0043,.0034)*exp(-y*13.)+vec3(.0008,.0012,.0021)*exp(-y*3.4));}return c;}
float odens(float a,float b,float H){float d=b-a;return abs(d)<4.?exp(-max(a,0.)/H):H*(exp(-max(a,0.)/H)-exp(-max(b,0.)/H))/d;}
vec3 airT(vec3 ro,vec3 p){float L=length(p-ro);return exp(-L*(vec3(5.802,13.558,33.1)*1e-6*odens(ro.y,p.y,8000.)+4.4e-6*uHaze*uOq.w*odens(ro.y,p.y,1200.)));}
vec3 aerial(vec3 c,vec3 ro,vec3 p){vec3 d=p-ro;float L=length(d);vec3 T=airT(ro,p);d/=L;vec3 S=skyL(normalize(vec3(d.x,max(d.y,.003),d.z)));
  /* by night the first kilometres of air are blue-grey, only the far ones take the glow of the horizon */if(uNt>.3)S=mix(S,vec3(.0046,.0062,.0104)*(uNt*uNt),.72*exp(-3.2*(1.-T.g)));
  /* what is far loses colour before it is gone */float f=1.-T.g;c=mix(c,vec3(dot(c,vec3(.27,.6,.13))),.45*f*f);return c*T+S*(1.-T);}
float cloudSh(vec3 p){float t=(1700.-p.y)/max(uSun.y,.16);vec2 q=p.xz+uSun.xz*min(t,9000.)+vec2(uT*6.,0.);float b=T3(vec3(q/22000.,.37)).b,c=T3(vec3(q/4200.,.4)).r;return 1.-.6*smoothstep(.02,.22,c*.8+b*.5-(1.18-uCov));}
/* how much of the way from the eye to w leads through the burning air: only then can that hide what is at w. The clouds of the sky lie behind it all and hide no dust */
float hidB(vec3 w){if(uHb0.w<=0.)return 0.;vec3 d=w-uCam;d+=vec3(lessThan(abs(d),vec3(1e-3)))*2e-3;vec3 a=(uHb0.xyz-uCam)/d,b=(uHb1.xyz-uCam)/d,n=min(a,b),m=max(a,b);return smoothstep(0.,.03,min(min(m.x,m.y),min(m.z,1.))-max(max(n.x,n.y),max(n.z,0.)));}
/* without the shadows of the clouds, which change so slowly that dust can take them at its corners */
float sunSh(vec3 p,vec3 n){
  if(uSunC.g<1e-6)return 0.;
  vec2 u=huv(p.xz+n.xz*6.5);float s=1.;
  if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)s=smoothstep(-1.2,2.,p.y-TSH(u).r+.6*n.y);
  if(uPsOn>.5){vec4 q=uPsM*vec4(p+n*.35,1.);q.xyz/=q.w;if(all(greaterThan(q.xyz,vec3(.002)))&&all(lessThan(q.xyz,vec3(.998)))){float a=0.;for(int i=uZ;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)/1400.;vec4 d=TPS(q.xy+o);float z=dot(d,vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.));a+=step(q.z-.0006,z);}s*=a*.25;}}
  return s;}
float sunVis(vec3 p,vec3 n){float s=sunSh(p,n);return s<=0.?0.:s*cloudSh(p);}
float skyAO(vec3 p,vec3 n){vec2 u=huv(p.xz+n.xz*7.);float a=textureLod(tHm,u,2.5).r,b=textureLod(tHm,u,4.).r,c=textureLod(tHm,u,6.).r;
  /* even at the foot of tall towers some sky and a lot of light off the opposite walls arrives */return .46+.54/(1.+max(0.,a-p.y)/20.+max(0.,b-p.y)/38.+max(0.,c-p.y)/100.);}
vec3 dynL(vec3 p,vec3 n){vec3 s=vec3(0.);
 if(uNb.w>0.){vec3 d=uNb.xyz-p;float r=dot(d,d);s+=uNbc*(.12+.88*max(dot(n,d)*inversesqrt(r+1.),0.))*uNb.w/(r+uNb.w);}
 if(uSp.w>0.){vec3 d=p-uSp.xyz;float z=dot(d,uSd.xyz);if(z>0.){float r2=dot(d,d),r=sqrt(r2),q=1.-z/r;if(q<.2)s+=vec3(1.,.95,.86)*uSp.w*(exp(-q*78.)+.045*exp(-q*13.))*(.22+.78*max(-dot(n,d)/r,0.))/(r2+7000.)*exp(-r*.00045);}}
 for(int i=uZ;i<4;i++){vec3 d=uL[i].xyz-p;float r=dot(d,d);s+=uLc[i]*(.25+.75*max(dot(n,d)*inversesqrt(r+1.),0.))/(r+uL[i].w*uL[i].w);}return s;}
vec3 bounce(){return .16*(uSunC*max(uSun.y,0.)+uAmb);}
/* fresh snow: lies on whatever looks up and has nothing above it */
float SNK=1.;
vec3 snowA(vec3 a,vec3 p,vec3 n,float ao){float k=uWx.x*SNK;if(k<=0.||n.y<.12)return a;float q=vn(p.xz*.37)*.45+vn(p.xz*2.3+p.y*.7)*.3+vn(p.zx*7.1+p.y)*.25;
 float c=smoothstep(1.02,.55,q+1.05-k*1.1)*smoothstep(.18,.62,n.y+(q-.5)*.5)*smoothstep(.3,.5,ao);if(c<=0.)return a;{float hm=textureLod(tHm,huv(p.xz),0.).r;if(p.y<hm-1.2){hm=min(hm,min(min(textureLod(tHm,huv(p.xz+vec2(8.,0.)),0.).r,textureLod(tHm,huv(p.xz-vec2(8.,0.)),0.).r),min(textureLod(tHm,huv(p.xz+vec2(0.,8.)),0.).r,textureLod(tHm,huv(p.xz-vec2(0.,8.)),0.).r)));c*=smoothstep(-3.6,-1.2,p.y-hm);}}return mix(a,vec3(.8,.83,.88)*(.9+.14*q),c);}
/* blocks go dark one by one, with a flicker */
float pwr(vec2 p){float h=h1(floor(p/240.)+3.),k=uWx.y*1.12-h;return k<=0.?1.:k<.07?step(.55,h1(vec2(floor(uT*13.),h*91.))):0.;}
/* light a matte surface */
vec3 litv(vec3 alb,vec3 p,vec3 n,float ao,float v){if(uWx.x>0.)alb=snowA(alb,p,n,ao);vec3 a=mix(uSide*1.5,uAmb,n.y*.5+.5)*ao+bounce()*(.5-.5*n.y)*.8*ao;
  a+=uSunC*vec3(1.05,.97,.84)*(.03+.035*(1.-abs(n.y)))*ao*smoothstep(.02,.35,uSun.y+.1);vec3 st=vec3(1.,.6,.28)*.062*uNt*uNt*PWR*exp(-max(p.y-4.,0.)/13.)*(1.-n.y*.4);/* and the glow of the whole city on every wall, also high up */st+=vec3(.5,.72,1.)*.0145*uNt*uNt*mix(.35,1.,PWR)*(.5+.5*exp(-max(p.y,0.)/170.))*(.8-.3*n.y)*ao;
  return alb/PI*(uSunC*max(dot(n,uSun),0.)*v+a+bounce()*.25*ao+dynL(p,n))+alb*st;}
vec3 lit(vec3 alb,vec3 p,vec3 n,float ao){return litv(alb,p,n,ao,sunVis(p,n));}
/* march a ray through the city height field: distance to the first building, or -1 */
float traceCity(vec3 ro,vec3 rd,float mx,int N){float t=9.,pt=0.;for(int i=uZ;i<N;i++){vec3 p=ro+rd*t;if(p.y>640.||t>mx)return-1.;vec2 u=huv(p.xz);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return-1.;float h=textureLod(tHm,u,0.).r;if(h>5.&&p.y<h){for(int k=uZ;k<4;k++){float m=.5*(pt+t);vec3 q=ro+rd*m;if(q.y<textureLod(tHm,huv(q.xz),0.).r)t=m;else pt=m;}return t;}pt=t;t+=N<20?max(8.,t*.23):max(5.,t*.055);}return-1.;}
vec3 cityHit(vec3 p,vec3 rd){vec2 c=floor(p.xz/26.);float a=h1(c);float s=uSunC.g<1e-6?0.:smoothstep(-2.,6.,p.y-TSH(huv(p.xz-rd.xz*8.)).r);
  {vec4 q=isl4(p.xz);if(q.r>4.5&&p.y<q.r+30.)return mix(mix(vec3(.1,.13,.04),vec3(.04,.065,.02),q.g),vec3(.2,.17,.14),max(q.a,0.)*.8)/PI*(uSunC*s*.55+uSide*1.6);}
  float f=clamp(dot(-normalize(rd.xz+1e-4),normalize(uSun.xz)),0.,1.);vec3 alb=mix(vec3(.2,.22,.25),vec3(.5,.47,.43),a);
  float w=step(.5,fract(p.y/3.6))*step(.35,fract((p.x+p.z)/4.));float li=step(1.-.42*uNt,h1(floor(vec2((p.x+p.z)/4.,p.y/3.6))+c));
  return alb*(1.-.45*w)/PI*(uSunC*f*s*.9+uSide*1.6)+vec3(1.,.74,.46)*w*li*.05*uNt*uNt;}
`;
const VG =
  G.glsl.slice(G.glsl.indexOf('float h1('), G.glsl.indexOf('float gL=-9.')) +
  `float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`;
/* the same light for a vertex shader: what G.mat puts before it has uCam, uT, uNt, uHaze, uWx and the noise already */
G.vlit =
  `uniform sampler2D uSky,tHm,tSh,tPs;uniform highp sampler3D tN3;uniform vec3 uSun,uSunC,uNbc,uLc[4];uniform float uCov,uPsOn;uniform mat4 uPsM;uniform vec4 uHb0,uHb1,uNb,uL[4],uSp,uSd,uOp,uOq;uniform int uZ;
#define PI 3.14159265
#define T3(p) textureLod(tN3,p,0.)
#define TSK(p) textureLod(uSky,p,0.)
#define TSH(p) textureLod(tSh,p,0.)
#define TPS(p) textureLod(tPs,p,0.)
const vec2 HX=vec2(-25076.);const float HS=49152.;
vec2 huv(vec2 p){return(p-HX)/HS;}
` + G.glsl.slice(G.glsl.indexOf('vec3 skyL('), G.glsl.indexOf('vec3 bounce('));
/* the free camera looks at uSee.xyz: whatever stands in between is cut off below the line of sight. Returns the greatest height allowed at p; r: half the width of the thing */
const VH =
  'uniform vec3 uCam;uniform float uT,uNt,uHaze;uniform vec4 uSee,uWx,uWv,uQk;\n' +
  VG +
  `float pwr(vec2 p){float h=h1(floor(p/240.)+3.),k=uWx.y*1.12-h;return k<=0.?1.:k<.07?step(.55,h1(vec2(floor(uT*13.),h*91.))):0.;}
/* the earth shakes: everything swings, the higher the wider, and towers next to each other not together */
vec3 qk(vec3 p){float h=p.y-4.;if(uWx.w<=0.||h<=.3)return p;h=min(h,460.);float t=uQk.z,ph=p.x*.0031+p.z*.0023,f=mix(5.2,1.75,smoothstep(12.,190.,h));p.xz+=uWx.w*(uQk.xy*sin(t*f+ph*2.)*h*h/(h+110.)*.0125+vec2(-uQk.y,uQk.x)*sin(t*f*.83+ph*3.+1.)*h*h/(h+110.)*.0065+uQk.xy*.07*sin(t*11.+ph*9.)*min(h*.2,1.));return p;}
` +
  `uniform sampler2D tIs;uniform vec4 uIs,uIs2;
vec4 isl4(vec2 p){vec4 r=vec4(-99.,0.,0.,0.);vec2 u=(p-uIs.xy)/uIs.z,v=(p-uIs2.xy)/uIs2.z;if(uIs.w>.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)r=textureLod(tIs,vec2(u.x*.5,u.y),0.);else if(uIs2.w>.5&&v.x>0.&&v.y>0.&&v.x<1.&&v.y<1.)r=textureLod(tIs,vec2(v.x*.5+.5,v.y),0.);return r;}
` +
  `float seeY(vec2 p,float r,float m){if(uSee.w<.001)return 1e5;vec2 d=uSee.xz-uCam.xz;float L=max(length(d),1.);d/=L;vec2 q=p-uCam.xz;float t=dot(q,d),s=abs(q.x*d.y-q.y*d.x),E=L-m,u=clamp((t+r)/L,0.,1.),rc=mix(3.,34.,u),y=mix(uCam.y,uSee.y,u)-rc*.55,k=max(smoothstep(rc+r,rc+r+30.,s),max(smoothstep(E-r-14.,E-r+10.,t),smoothstep(-r,-r-20.,t)));return max(y,7.)+(k+1.-uSee.w)*700.;}
`;
/* tells the graphics card that n numbers from lo on have changed in this list: only those are sent, in at most eight pieces, not the whole list of twenty thousand pieces in every picture */
const part8 = (a, lo, n, gap = 512) => {
  const L = a.updateRanges,
    r = L[L.length - 1];
  /* a short list in one go: eight parcels of a few hundred bytes cost the card more than the whole of it once (four hundred parcels in every picture of a fight) */
  if (a.array.length <= 12288) gap = 1e9;
  a._updateRange.count = -1;
  if (r && ((lo <= r.start + r.count + gap && lo + n >= r.start - gap) || L.length > 7)) {
    const e = Math.max(r.start + r.count, lo + n);
    r.start = Math.min(r.start, lo);
    r.count = e - r.start;
  } else L.push({ start: lo, count: n });
  a.needsUpdate = true;
};
const MATS = [];
G.mat = (vs, fs, o = {}) => {
  /* whatever stands on the ground shakes with it (qk) and hangs on the mains (PWR). still: 1 for what flies */
  const VC = 'varying vec3 vP,vN;',
    fly = o.still || o.d?.PAINT;
  if (!fly && vs.includes(VC))
    vs = vs
      .replace(/viewMatrix\*vec4\((vP|p|position),1\.\)/g, 'viewMatrix*vec4(qk($1),1.)')
      .replace(/viewMatrix\*p;/g, 'viewMatrix*vec4(qk(p.xyz),1.);');
  if (!fly && fs.includes(VC))
    fs = fs.replace(/\buNt\b/g, '(uNt*PWR)').replace('void main(){', 'void main(){if(uWx.y>0.)PWR=pwr(vP.xz);');
  const m = new THREE.ShaderMaterial({
    vertexShader: VH + vs,
    fragmentShader: 'precision highp float;precision highp int;\n' + G.glsl + fs,
    uniforms: { ...G.u, ...(o.u || {}) },
    side: o.side ?? THREE.FrontSide,
    defines: o.d || {},
    transparent: !!o.tr,
    depthWrite: o.dw ?? !0,
    polygonOffset: !!o.po,
    polygonOffsetFactor: o.po || 0,
    polygonOffsetUnits: (o.po || 0) * 4,
    vertexColors: !!o.vc,
  });
  MATS.push(m);
  return m;
};
