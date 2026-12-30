/* Everything that is made of pieces and can break: landmarks, other aircraft, helicopters, ships.
   Br.kit(pieces, o) works out once per model what touches what, how heavy it is and what it rests on. Br.add(kit, {...}) puts one
   into the world: whole, it is one draw call. A blow (Br.hit) tears pieces out; what no longer hangs on anything that stands on
   the ground falls as one rigid lump, leaning over its last edge first, and is crushed, cracked and scattered where it strikes. */
G.src.break = document.currentScript?.src;
const Br = { L: [], C: [], n: 0, ev: null },
  /* whoever is inside: guests.js */ Gu = {};
{
  const MS = G.level > 1 ? 3000 : G.level ? 1800 : 700 /* single pieces on the move at once */,
    MC = G.level > 1 ? 48 : 28 /* lumps */,
    GR = 9.81,
    rn = () => Math.random() - 0.5;
  /* number in the shader, kg/m3 as modelled, crushing strength in Pa, m/s2 that cracks ten metres of it, m/s at which a piece shatters,
     fine debris, bounce, friction, sound */
  const KD = {
    stone: [0, 2300, 7e5, 34, 10, 'stone', 0.1, 0.75, 'crush'],
    tile: [1, 1700, 3e5, 26, 7, 'brick', 0.12, 0.7, 'crush'],
    wood: [2, 550, 9e5, 60, 19, 'wood', 0.22, 0.6, 'crunch'],
    metal: [3, 2600, 2.4e6, 120, 70, 'dark', 0.24, 0.45, 'crunch'],
    steel: [4, 1500, 3e6, 150, 90, 'dark', 0.24, 0.45, 'crunch'],
    copper: [5, 700, 9e5, 85, 48, 'skin', 0.2, 0.5, 'crunch'],
    gold: [6, 1200, 9e5, 90, 48, 'skin', 0.2, 0.5, 'crunch'],
    glass: [7, 1500, 8e4, 12, 4, 'glass', 0.05, 0.4, 'glass'],
    skin: [8, 260, 1.5e6, 120, 62, 'skin', 0.2, 0.42, 'tear'],
    paint: [9, 260, 1.5e6, 120, 62, 'skin', 0.2, 0.42, 'tear'],
    rubber: [10, 900, 2e6, 250, 200, 'dark', 0.55, 0.8, 'crunch'],
    cable: [11, 2000, 3e6, 200, 200, 'dark', 0.1, 0.6, 'crunch'],
    earth: [12, 1700, 2e5, 12, 5, 'stone', 0.02, 0.9, 'crush'],
    cloth: [13, 70, 3e5, 90, 90, 'fluff', 0.15, 0.7, 'crunch'],
    dark: [14, 2200, 2.4e6, 130, 80, 'dark', 0.2, 0.45, 'crunch'],
    plaster: [15, 1300, 3e5, 22, 6, 'stone', 0.08, 0.75, 'crush'],
    lamp: [16, 600, 1e5, 14, 4, 'glass', 0.08, 0.6, 'glass'],
    opal: [17, 1500, 8e4, 12, 4, 'glass', 0.05, 0.4, 'glass'],
    led: [18, 1500, 8e4, 12, 4, 'glass', 0.05, 0.4, 'glass'],
    concrete: [19, 2300, 1.6e6, 40, 10, 'stone', 0.1, 0.75, 'crush'],
  };
  const KL = Object.values(KD),
    /* joules to break a square metre of joint */
    TG = KL.map((k) =>
      k[0] === 7
        ? 1.5e3
        : k[0] === 1
          ? 1.6e4
          : k[0] === 0
            ? 4e4
            : k[0] === 19
              ? 6e4
              : k[0] > 14
                ? 1.2e4
                : k[0] === 2
                  ? 5e4
                  : k[0] === 12
                    ? 1e4
                    : 1.3e5,
    );
  Br.KD = KD;
  /* ---------- turning a vector by a quaternion without making anything ---------- */
  let rx = 0,
    ry = 0,
    rz = 0;
  const rot = (x, y, z, a, b, c, d) => {
    const tx = 2 * (b * z - c * y),
      ty = 2 * (c * x - a * z),
      tz = 2 * (a * y - b * x);
    rx = x + d * tx + b * tz - c * ty;
    ry = y + d * ty + c * tx - a * tz;
    rz = z + d * tz + a * ty - b * tx;
  };
  /* spread of a cloud of points: three sizes, largest first, and the direction it is flattest in */
  let e1 = 0,
    e2 = 0,
    e3 = 0,
    ex = 0,
    ey = 1,
    ez = 0;
  const eig = (a, b, c, d, e, f) => {
    const q = (a + b + c) / 3,
      p1 = d * d + e * e + f * f,
      p = Math.sqrt(((a - q) ** 2 + (b - q) ** 2 + (c - q) ** 2 + 2 * p1) / 6);
    if (p < 1e-9) {
      e1 = e2 = e3 = q;
      ex = ez = 0;
      ey = 1;
      return;
    }
    const A = (a - q) / p,
      B = (b - q) / p,
      C = (c - q) / p,
      D = d / p,
      E = e / p,
      F = f / p,
      r = clamp((A * (B * C - F * F) - D * (D * C - F * E) + E * (D * F - B * E)) / 2, -1, 1),
      h = Math.acos(r) / 3;
    e1 = q + 2 * p * Math.cos(h);
    e3 = q + 2 * p * Math.cos(h + 2.0943951);
    e2 = 3 * q - e1 - e3;
    const R = [a - e3, d, e, d, b - e3, f, e, f, c - e3];
    let m = 0;
    for (const [i, j] of [
      [0, 3],
      [0, 6],
      [3, 6],
    ]) {
      const x = R[i + 1] * R[j + 2] - R[i + 2] * R[j + 1],
        y = R[i + 2] * R[j] - R[i] * R[j + 2],
        z = R[i] * R[j + 1] - R[i + 1] * R[j],
        l = Math.sqrt(x * x + y * y + z * z);
      if (l > m) {
        m = l;
        ex = x / l;
        ey = y / l;
        ez = z / l;
      }
    }
  };
  /* ---------- scratch, as large as the largest model ---------- */
  let ds,
    hpD,
    hpI,
    ord,
    rk,
    uf,
    uV,
    mark,
    que,
    sg,
    ids,
    cap0 = 0,
    capB = 0;
  const room = (n, nb) => {
    if (n > cap0) {
      cap0 = n + 200;
      ds = new Float32Array(cap0);
      ord = new Int32Array(cap0);
      rk = new Int32Array(cap0);
      uf = new Int32Array(cap0);
      uV = new Float64Array(cap0 * 13);
      mark = new Int32Array(cap0);
      que = new Int32Array(cap0);
      sg = new Float32Array(cap0);
      ids = new Int32Array(cap0);
    }
    if (nb * 2 + n > capB) {
      capB = nb * 2 + n + 400;
      hpD = new Float32Array(capB);
      hpI = new Int32Array(capB);
    }
  };
  /* ================= the model, once ================= */
  Br.kit = (P, o) => {
    const j = Br.kitJob(P, o);
    for (;;) {
      const r = j.next();
      if (r.done) return r.value;
    }
  };
  /* the corners in small numbers, as they lie on the graphics card */
  const small = (g) => {
    const p = g.attributes.position.array,
      ix = g.attributes.aI.array,
      V = p.length / 3,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < V * 3; i += 3)
      for (let j = 0; j < 3; j++) {
        const v = p[i + j];
        if (v < lo[j]) lo[j] = v;
        if (v > hi[j]) hi[j] = v;
      }
    const s = lo.map((v, j) => Math.max(1e-4, hi[j] - v) / 65535),
      a = new Uint16Array(V * 4);
    for (let i = 0; i < V; i++) {
      for (let j = 0; j < 3; j++) a[i * 4 + j] = Math.round((p[i * 3 + j] - lo[j]) / s[j]);
      a[i * 4 + 3] = ix[i * 2];
    }
    return { V, lo, s, a };
  };
  /* a kit made on another core travels as plain arrays, and is put together again here */
  Br.ship = (K) => {
    const k = { ...K, o: null, pre: small(K.geo) };
    for (const n of ['geo', 'geoG', 'farG']) {
      const g = K[n];
      if (!g) continue;
      k[n] = { a: {}, i: g.index && g.index.array, g: g.groups };
      if (n !== 'geoG') for (const a in g.attributes) if (n !== 'farG' || a !== 'position') k[n].a[a] = [g.attributes[a].array, g.attributes[a].itemSize, g.attributes[a].normalized];
    }
    return k;
  };
  Br.unship = (K, o) => {
    K.o = o;
    for (const n of ['geo', 'geoG', 'farG']) {
      const k = K[n];
      if (!k) continue;
      const g = (K[n] = new THREE.BufferGeometry());
      if (n === 'geoG') for (const a in K.geo.attributes) g.setAttribute(a, K.geo.attributes[a]);
      else if (n === 'farG') g.setAttribute('position', new THREE.BufferAttribute(o.far.p, 3));
      if (n !== 'geoG') for (const a in k.a) g.setAttribute(a, new THREE.BufferAttribute(...k.a[a]));
      if (k.i) g.setIndex(new THREE.BufferAttribute(k.i, 1));
      for (const q of k.g) g.addGroup(q.start, q.count, q.materialIndex);
    }
    K.geo.boundingSphere = new THREE.Sphere(V3(...K.mid), K.rad);
    if (K.geoG) K.geoG.boundingSphere = K.geo.boundingSphere;
    K.farG?.computeBoundingSphere();
    room(K.n, K.nb);
    return K;
  };
  let dueT = 0;
  const due = (s) => {
    const t = performance.now();
    if (!s && t < dueT) return false;
    dueT = t + 1.8;
    return true;
  };
  Br.due = due;
  /* the same in slices, for things that are needed soon but not now: next() until done */
  Br.kitJob = function* (P, o = {}) {
    const t0 = performance.now(),
      n = P.length;
    due(1);
    let T = 0;
    for (const m of P) T += m.p.length / 9;
    const f = (k = 1) => new Float32Array(n * k),
      V = T * 3,
      K = {
        n,
        T,
        o,
        name: o.name || '',
        c: f(3),
        h: f(3),
        r: f(),
        m: f(),
        k2: f(),
        ar: f(3) /* seen from the side, from above, from the front */,
        vol: f(),
        kd: new Uint8Array(n),
        fix: new Uint8Array(n),
        ex: new Uint8Array(n),
        lf: f(),
        pt: f(24),
        col: f(3),
        nm: P.map((m) => m.name || ''),
        P0: o.keep ? P : null,
      },
      pos = new Float32Array(V * 3),
      nk = new Int8Array(V * 4),
      cl = new Uint8Array(V * 4),
      ix = new Uint16Array(V * 2),
      ts = new Int32Array(n + 1) /* first triangle of each piece */,
      us = new Int32Array(n + 1) /* first corner of each piece */,
      te = new Int32Array(n); /* end of those that bear */
    /* corners, each once per piece */
    let big = 0;
    for (const m of P) big = Math.max(big, m.p.length / 3);
    let LS = 1024;
    while (LS < big * 1.1) LS *= 2;
    const lh = new Int32Array(LS),
      lt = new Int32Array(LS).fill(-1),
      qx = new Int32Array(V),
      qy = new Int32Array(V),
      qz = new Int32Array(V),
      ux = new Float32Array(V),
      uy = new Float32Array(V),
      uz = new Float32Array(V);
    let nu = 0;
    /* what two pieces have in common: number of points, sums, squares */
    const pm = new Map();
    let pn = 0,
      ps = new Float64Array(n * 80),
      pa = [];
    const meet = (i, j, x, y, z) => {
      const k = i < j ? i * 65536 + j : j * 65536 + i;
      let q = pm.get(k);
      if (q === undefined) {
        q = pn++;
        pm.set(k, q);
        pa.push(k);
        if (pn * 10 > ps.length) {
          const b = new Float64Array(ps.length * 2);
          b.set(ps);
          ps = b;
        }
      }
      q *= 10;
      ps[q]++;
      ps[q + 1] += x;
      ps[q + 2] += y;
      ps[q + 3] += z;
      ps[q + 4] += x * x;
      ps[q + 5] += y * y;
      ps[q + 6] += z * z;
      ps[q + 7] += x * y;
      ps[q + 8] += x * z;
      ps[q + 9] += y * z;
    };
    /* the piece a corner belongs to */
    const owner = (u) => {
      let a = 0,
        b = n;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (us[m] <= u) a = m;
        else b = m;
      }
      return a;
    };
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    let t = 0;
    for (let i = 0; i < n; i++) {
      if (due()) yield due(1);
      const m = P[i],
        p = m.p,
        N = m.n,
        C = m.c,
        L = p.length,
        kd = KD[m.kind] || KD.stone,
        aux = m.x || null,
        kv = m.k || null; /* a piece may show several materials: numbers per corner */
      ts[i] = t;
      us[i] = nu;
      pos.set(p, t * 9);
      K.kd[i] = kd[0];
      K.fix[i] = m.fix ? 1 : 0;
      K.ex[i] = m.ex === undefined || m.ex ? 1 : 0;
      K.lf[i] = m.lf || 0;
      let x0 = 1e9,
        y0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        z1 = -1e9,
        vo = 0,
        gx = 0,
        gy = 0,
        gz = 0,
        ax = 0,
        ay = 0,
        az = 0,
        A = 0,
        r = 0,
        g = 0,
        b = 0;
      const ox = p[0],
        oy = p[1],
        oz = p[2];
      /* what only stands on the piece (its last triangles, from corner m.deco on) is drawn, but bears and joins nothing */
      const Ls = m.deco === undefined ? L : m.deco * 3;
      te[i] = t + Ls / 9;
      for (let j = 0, v = t * 12, w = t * 6; j < L; j += 3, v += 4, w += 2) {
        nk[v] = N[j] * 127;
        nk[v + 1] = N[j + 1] * 127;
        nk[v + 2] = N[j + 2] * 127;
        const kn = kv ? kv[j / 3] : kd[0];
        nk[v + 3] = kn;
        /* paint finds its own colour: there the corner carries where on the surface it is */
        cl[v] = (kn === 9 ? C[j] : Math.sqrt(C[j])) * 255;
        cl[v + 1] = (kn === 9 ? C[j + 1] : Math.sqrt(C[j + 1])) * 255;
        cl[v + 2] = (kn === 9 ? C[j + 2] : Math.sqrt(C[j + 2])) * 255;
        cl[v + 3] = m.ao ? m.ao[j / 3] * 255 : 255;
        ix[w] = i;
        ix[w + 1] = aux ? aux[j / 3] : 0;
        if (j >= Ls) continue;
        const x = p[j],
          y = p[j + 1],
          z = p[j + 2];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
        const a = Math.round(x * 100),
          c = Math.round(y * 100),
          d = Math.round(z * 100);
        let h = Math.imul(a, 73856093) ^ Math.imul(c, 19349663) ^ Math.imul(d, 83492791);
        h = (h ^ (h >>> 15)) & (LS - 1);
        let own = false;
        for (; lt[h] === i; h = (h + 1) & (LS - 1)) {
          const e = lh[h];
          if (qx[e] === a && qy[e] === c && qz[e] === d) {
            own = true;
            break;
          }
        }
        if (own) continue;
        lt[h] = i;
        lh[h] = nu;
        qx[nu] = a;
        qy[nu] = c;
        qz[nu] = d;
        ux[nu] = x;
        uy[nu] = y;
        uz[nu++] = z;
      }
      for (let j = 0; j < Ls; j += 9) {
        const bx = p[j + 3] - p[j],
          by = p[j + 4] - p[j + 1],
          bz = p[j + 5] - p[j + 2],
          cx = p[j + 6] - p[j],
          cy = p[j + 7] - p[j + 1],
          cz = p[j + 8] - p[j + 2],
          nx = by * cz - bz * cy,
          ny = bz * cx - bx * cz,
          nz = bx * cy - by * cx,
          px = p[j] - ox,
          py = p[j + 1] - oy,
          pz = p[j + 2] - oz,
          d = px * nx + py * ny + pz * nz,
          l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        vo += d;
        gx += d * (px * 3 + bx + cx);
        gy += d * (py * 3 + by + cy);
        gz += d * (pz * 3 + bz + cz);
        ax += Math.abs(nx);
        ay += Math.abs(ny);
        az += Math.abs(nz);
        A += l;
        r += C[j] * l;
        g += C[j + 1] * l;
        b += C[j + 2] * l;
      }
      t += L / 9;
      const q = i * 3,
        hx = (x1 - x0) / 2,
        hy = (y1 - y0) / 2,
        hz = (z1 - z0) / 2,
        bv = 8 * hx * hy * hz;
      let X = (x0 + x1) / 2,
        Y = (y0 + y1) / 2,
        Z = (z0 + z1) / 2,
        vm = vo / 6;
      if (vm > bv * 0.004 && vm < bv * 1.02) {
        X = clamp(ox + gx / (4 * vo), x0, x1);
        Y = clamp(oy + gy / (4 * vo), y0, y1);
        Z = clamp(oz + gz / (4 * vo), z0, z1);
      } else vm = Math.max(1e-4, (A / 4) * 0.03);
      K.c[q] = X;
      K.c[q + 1] = Y;
      K.c[q + 2] = Z;
      K.h[q] = Math.max(x1 - X, X - x0, 0.01);
      K.h[q + 1] = Math.max(y1 - Y, Y - y0, 0.01);
      K.h[q + 2] = Math.max(z1 - Z, Z - z0, 0.01);
      K.r[i] = Math.hypot(K.h[q], K.h[q + 1], K.h[q + 2]);
      K.vol[i] = vm;
      K.m[i] = m.m || Math.max(1, vm * kd[1]);
      /* half the sum of both sides, and no more than its box shows */
      K.ar[q] = Math.min(ax / 4, 4 * hy * hz);
      K.ar[q + 1] = Math.min(ay / 4, 4 * hx * hz);
      K.ar[q + 2] = Math.min(az / 4, 4 * hx * hy);
      K.k2[i] = Math.max(0.01, (hx * hx + hy * hy + hz * hz) * 0.24);
      K.col[q] = r / (A || 1);
      K.col[q + 1] = g / (A || 1);
      K.col[q + 2] = b / (A || 1);
      lo[0] = Math.min(lo[0], x0);
      lo[1] = Math.min(lo[1], y0);
      lo[2] = Math.min(lo[2], z0);
      hi[0] = Math.max(hi[0], x1);
      hi[1] = Math.max(hi[1], y1);
      hi[2] = Math.max(hi[2], z1);
      /* eight corners to stand on */
      const D = K.pt,
        far = [-1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9],
        sx = 1 / (hx + 0.02),
        sy = 1 / (hy + 0.02),
        sz = 1 / (hz + 0.02);
      for (let u = us[i]; u < nu; u++) {
        const a = (ux[u] - X) * sx,
          c = (uy[u] - Y) * sy,
          d = (uz[u] - Z) * sz;
        for (let k = 0; k < 8; k++) {
          const w = (k & 1 ? a : -a) + (k & 2 ? c : -c) + (k & 4 ? d : -d);
          if (w > far[k]) {
            far[k] = w;
            const e = i * 24 + k * 3;
            D[e] = ux[u] - X;
            D[e + 1] = uy[u] - Y;
            D[e + 2] = uz[u] - Z;
          }
        }
      }
    }
    ts[n] = t;
    us[n] = nu;
    K.ts = ts;
    /* the same corner in two pieces: there they touch */
    {
      let HS = 1024;
      while (HS < nu * 1.7) HS *= 2;
      const H = new Int32Array(HS).fill(-1),
        nx = new Int32Array(nu);
      for (let i = 0; i < n; i++) {
        if (due()) yield due(1);
        for (let u = us[i]; u < us[i + 1]; u++) {
          const a = qx[u],
            c = qy[u],
            d = qz[u];
          let h = Math.imul(a, 73856093) ^ Math.imul(c, 19349663) ^ Math.imul(d, 83492791);
          h = (h ^ (h >>> 15)) & (HS - 1);
          /* one entry per place, the pieces that share it in a chain */
          for (let e; (e = H[h]) >= 0; h = (h + 1) & (HS - 1)) if (qx[e] === a && qy[e] === c && qz[e] === d) break;
          nx[u] = H[h];
          for (let e = H[h]; e >= 0; e = nx[e]) meet(owner(e), i, ux[u], uy[u], uz[u]);
          H[h] = u;
        }
      }
    }
    if (o.mass) {
      let s = 0;
      for (let i = 0; i < n; i++) s += K.m[i];
      for (let i = 0; i < n; i++) K.m[i] *= o.mass / s;
    }
    const t1 = performance.now();
    /* pieces that touch without sharing corners: posts on floors, roofs on walls, a skin on its frame */
    const { c: Kc, h: Kh } = K,
      lean = new Set(),
      gap = o.gap || 0.1,
      sel = new Int32Array(65536),
      cs = new Int32Array(44),
      tn = new Float32Array(65536 * 4);
    const probe = (i, j, bx) => {
      /* corners of i against the faces of j */
      const cn = us[i + 1] - us[i];
      let s = 0,
        nc = 0;
      for (let k = 0, u = 0; k < cn && nc < 44; k++) {
        /* in no order, so that a few of them already cover the place */
        u = us[i] + ((k * 7919) % cn);
        if (ux[u] < bx[0] || ux[u] > bx[3] || uy[u] < bx[1] || uy[u] > bx[4] || uz[u] < bx[2] || uz[u] > bx[5])
          continue;
        cs[nc++] = u;
      }
      if (!nc) return 0;
      for (let q = ts[j]; q < te[j] && s < 65536; q++) {
        const a = q * 9;
        if (
          Math.min(pos[a], pos[a + 3], pos[a + 6]) > bx[3] ||
          Math.max(pos[a], pos[a + 3], pos[a + 6]) < bx[0] ||
          Math.min(pos[a + 1], pos[a + 4], pos[a + 7]) > bx[4] ||
          Math.max(pos[a + 1], pos[a + 4], pos[a + 7]) < bx[1] ||
          Math.min(pos[a + 2], pos[a + 5], pos[a + 8]) > bx[5] ||
          Math.max(pos[a + 2], pos[a + 5], pos[a + 8]) < bx[2]
        )
          continue;
        const lx = pos[a + 3] - pos[a],
          ly = pos[a + 4] - pos[a + 1],
          lz = pos[a + 5] - pos[a + 2],
          vx = pos[a + 6] - pos[a],
          vy = pos[a + 7] - pos[a + 1],
          vz = pos[a + 8] - pos[a + 2],
          nx = ly * vz - lz * vy,
          ny = lz * vx - lx * vz,
          nz = lx * vy - ly * vx,
          l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (l < 1e-7) continue;
        tn[s * 4] = nx / l;
        tn[s * 4 + 1] = ny / l;
        tn[s * 4 + 2] = nz / l;
        tn[s * 4 + 3] = (nx * pos[a] + ny * pos[a + 1] + nz * pos[a + 2]) / l;
        sel[s++] = a;
      }
      if (!s) return 0;
      let got = 0;
      for (let c = 0; c < nc && got < 12; c++) {
        const u = cs[c],
          x = ux[u],
          y = uy[u],
          z = uz[u];
        for (let k = 0; k < s; k++) {
          const nx = tn[k * 4],
            ny = tn[k * 4 + 1],
            nz = tn[k * 4 + 2];
          if (Math.abs(nx * x + ny * y + nz * z - tn[k * 4 + 3]) > gap) continue;
          const a = sel[k];
          let ok = 1;
          for (let e = 0; e < 3 && ok; e++) {
            const p = a + e * 3,
              q = a + ((e + 1) % 3) * 3,
              dx = pos[q] - pos[p],
              dy = pos[q + 1] - pos[p + 1],
              dz = pos[q + 2] - pos[p + 2],
              wx = x - pos[p],
              wy = y - pos[p + 1],
              wz = z - pos[p + 2];
            if (
              (dy * wz - dz * wy) * nx + (dz * wx - dx * wz) * ny + (dx * wy - dy * wx) * nz <
              -gap * Math.sqrt(dx * dx + dy * dy + dz * dz)
            )
              ok = 0;
          }
          if (ok) {
            meet(i, j, x, y, z);
            got++;
            break;
          }
        }
      }
      return got;
    };
    const bx = [0, 0, 0, 0, 0, 0],
      far = (i, j) => {
        const a = i * 3,
          b = j * 3,
          x = Math.abs(Kc[a] - Kc[b]) - Kh[a] - Kh[b],
          y = Math.abs(Kc[a + 1] - Kc[b + 1]) - Kh[a + 1] - Kh[b + 1],
          z = Math.abs(Kc[a + 2] - Kc[b + 2]) - Kh[a + 2] - Kh[b + 2];
        return x > y ? (x > z ? x : z) : y > z ? y : z;
      };
    let tried = 0;
    for (let i = 0; i < n; i++) {
      if (due()) yield due(1);
      for (let j = i + 1; j < n; j++) {
        if (far(i, j) > gap) continue;
        const a = i * 3,
          b = j * 3,
          q = pm.get(i * 65536 + j);
        if (q !== undefined && ps[q * 10] > 2.5) continue;
        for (let e = 0; e < 3; e++) {
          bx[e] = Math.max(Kc[a + e] - Kh[a + e], Kc[b + e] - Kh[b + e]) - gap;
          bx[e + 3] = Math.min(Kc[a + e] + Kh[a + e], Kc[b + e] + Kh[b + e]) + gap;
        }
        tried++;
        const got = probe(i, j, bx);
        if ((got > 7 ? got : got + probe(j, i, bx)) > 0) lean.add(i * 65536 + j);
      }
    }
    yield;
    /* the bonds */
    const B = [],
      add = (i, j, x, y, z, nx, ny, nz, A) => B.push([i, j, x, y, z, nx, ny, nz, A]);
    for (let q = 0; q < pn; q++) {
      if (!(q & 31) && due()) yield due(1);
      const c = ps[q * 10];
      if (c < 1.5 && !lean.has(pa[q])) continue;
      const i = Math.floor(pa[q] / 65536),
        j = pa[q] % 65536,
        s = 1 / c,
        x = ps[q * 10 + 1] * s,
        y = ps[q * 10 + 2] * s,
        z = ps[q * 10 + 3] * s;
      eig(
        ps[q * 10 + 4] * s - x * x,
        ps[q * 10 + 5] * s - y * y,
        ps[q * 10 + 6] * s - z * z,
        ps[q * 10 + 7] * s - x * y,
        ps[q * 10 + 8] * s - x * z,
        ps[q * 10 + 9] * s - y * z,
      );
      let nx = ex,
        ny = ey,
        nz = ez;
      const dx = Kc[j * 3] - Kc[i * 3],
        dy = Kc[j * 3 + 1] - Kc[i * 3 + 1],
        dz = Kc[j * 3 + 2] - Kc[i * 3 + 2],
        l = Math.hypot(dx, dy, dz) || 1;
      if (c < 4 || e2 < 1e-4) {
        nx = dx / l;
        ny = dy / l;
        nz = dz / l;
      } else if (nx * dx + ny * dy + nz * dz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const top = (i) => Math.max(K.ar[i * 3], K.ar[i * 3 + 1], K.ar[i * 3 + 2]);
      let A = 7 * Math.sqrt(Math.max(e1, 9e-4) * Math.max(e2, 9e-4));
      if (lean.has(pa[q])) {
        /* a few points say where, not how much: as large as their boxes allow */
        const d = [0, 1, 2]
          .map((e) =>
            Math.max(
              0.05,
              Math.min(Kc[i * 3 + e] + Kh[i * 3 + e], Kc[j * 3 + e] + Kh[j * 3 + e]) -
                Math.max(Kc[i * 3 + e] - Kh[i * 3 + e], Kc[j * 3 + e] - Kh[j * 3 + e]),
            ),
          )
          .sort((a, b) => b - a);
        A = Math.max(A, d[0] * d[1] * 0.3);
      }
      add(i, j, x, y, z, nx, ny, nz, clamp(A, 0.02, Math.max(0.03, Math.min(top(i), top(j)))));
    }
    /* nothing may float: what has no contact yet is tied to its nearest neighbour */
    {
      const u = new Int32Array(n).map((_, i) => i),
        find = (i) => {
          while (u[i] !== i) i = u[i] = u[u[i]];
          return i;
        },
        g = new Uint8Array(n);
      for (const b of B) u[find(b[0])] = find(b[1]);
      let any = 0;
      for (let i = 0; i < n; i++) if (K.fix[i]) any = 1;
      if (any) for (let i = 0; i < n; i++) if (K.fix[i]) g[find(i)] = 1;
      K.fixed = any;
      const Q = [],
        r0 = find(0);
      let tied = 0;
      for (let i = 0; i < n; i++) {
        const a = find(i);
        if (any ? g[a] : a === r0) continue;
        for (let j = 0; j < n; j++) {
          if (find(j) === a) continue;
          const d = far(i, j);
          if (d < 4)
            Q.push([
              Math.max(0, d) +
                0.02 * Math.hypot(Kc[i * 3] - Kc[j * 3], Kc[i * 3 + 1] - Kc[j * 3 + 1], Kc[i * 3 + 2] - Kc[j * 3 + 2]),
              i,
              j,
            ]);
        }
      }
      Q.sort((a, b) => a[0] - b[0]);
      for (const [, i, j] of Q) {
        const a = find(i),
          b = find(j);
        if (a === b || (g[a] && g[b])) continue;
        const G2 = g[a] | g[b];
        u[a] = b;
        g[b] = G2;
        tied++;
        const x = [0, 0, 0];
        for (let e = 0; e < 3; e++)
          x[e] =
            (Math.max(Kc[i * 3 + e] - Kh[i * 3 + e], Kc[j * 3 + e] - Kh[j * 3 + e]) +
              Math.min(Kc[i * 3 + e] + Kh[i * 3 + e], Kc[j * 3 + e] + Kh[j * 3 + e])) /
            2;
        const dx = Kc[j * 3] - Kc[i * 3],
          dy = Kc[j * 3 + 1] - Kc[i * 3 + 1],
          dz = Kc[j * 3 + 2] - Kc[i * 3 + 2],
          l = Math.hypot(dx, dy, dz) || 1;
        add(i, j, x[0], x[1], x[2], dx / l, dy / l, dz / l, 0.12);
      }
      K.tied = tied;
    }
    yield due(1);
    const nb = (K.nb = B.length);
    room(n, nb);
    K.ba = new Uint16Array(nb);
    K.bb = new Uint16Array(nb);
    K.bc = new Float32Array(nb * 3);
    K.bn = new Float32Array(nb * 3);
    K.bA = new Float32Array(nb);
    K.bw = new Float32Array(nb);
    K.bl = new Float32Array(nb);
    K.as = new Int32Array(n + 1);
    K.al = new Int32Array(nb * 2);
    K.ca = f();
    B.forEach((b, e) => {
      K.ba[e] = b[0];
      K.bb[e] = b[1];
      K.bA[e] = b[8];
      K.ca[b[0]] += b[8];
      K.ca[b[1]] += b[8];
      K.as[b[0] + 1]++;
      K.as[b[1] + 1]++;
      for (let k = 0; k < 3; k++) {
        K.bc[e * 3 + k] = b[2 + k];
        K.bn[e * 3 + k] = b[5 + k];
      }
      const l = (i) => Math.hypot(b[2] - Kc[i * 3], b[3] - Kc[i * 3 + 1], b[4] - Kc[i * 3 + 2]);
      K.bl[e] = (l(b[0]) + l(b[1])) * (1 + 0.12 / (b[8] + 0.1)) + 0.2 / (b[8] + 0.05);
    });
    for (let i = 0; i < n; i++) K.as[i + 1] += K.as[i];
    {
      const w = K.as.slice();
      for (let e = 0; e < nb; e++) {
        K.al[w[K.ba[e]]++] = e;
        K.al[w[K.bb[e]]++] = e;
      }
      const s = K.bA.slice().sort();
      K.mA = s[s.length >> 1] || 1;
    }
    /* where it likes to break: big blocks, small blocks within them, and no two joints alike */
    {
      const R = RNG(o.seed || 7),
        groups = (k) => {
          const g = new Int32Array(n),
            d = new Float32Array(n).fill(1e9);
          let s = Math.floor(R() * n);
          for (let q = 0; q < k; q++) {
            let w = 0;
            for (let i = 0; i < n; i++) {
              const l = Math.hypot(Kc[i * 3] - Kc[s * 3], Kc[i * 3 + 1] - Kc[s * 3 + 1], Kc[i * 3 + 2] - Kc[s * 3 + 2]);
              if (l < d[i]) {
                d[i] = l;
                g[i] = q;
              }
              if (d[i] > d[w]) w = i;
            }
            s = w;
          }
          return g;
        },
        g1 = P[0].g === undefined ? groups(Math.max(2, Math.round(n / 26))) : P.map((m) => m.g),
        g2 = groups(Math.max(2, Math.round(n / 6)));
      K.g = g1;
      for (let e = 0; e < nb; e++) {
        const i = K.ba[e],
          j = K.bb[e];
        K.bw[e] =
          (g1[i] !== g1[j] ? 0.5 : g2[i] !== g2[j] ? 0.85 : 1.35) *
          (K.kd[i] !== K.kd[j] ? 0.8 : 1) *
          (0.72 + 0.56 * R());
      }
    }
    const t2 = performance.now();
    K.lo = lo;
    K.hi = hi;
    yield;
    yield* grid(K, pos, ts, te);
    if (o.ao !== 0) openness(K, pos, nk, cl);
    yield;
    const t3 = performance.now();
    /* the load every joint carries while all is well: weight runs down to the ground, most of it through broad level joints.
       Whatever way the thing is cut later, the joints of the cut together carried all that lay beyond */
    K.fl = new Float32Array(nb);
    K.fd = new Uint8Array(nb);
    K.cp = new Float32Array(nb);
    if (K.fixed) {
      const no = path(K, null, null),
        W = Float64Array.from(K.m);
      for (let a = no - 1; a >= 0; a--) {
        const i = ord[a];
        if (K.fix[i]) continue;
        let t = 0;
        for (let p = 0; p < 2; p++)
          for (let q = K.as[i]; q < K.as[i + 1]; q++) {
            const e = K.al[q],
              j = K.ba[e] ^ K.bb[e] ^ i;
            if (rk[j] <= rk[i]) continue;
            const w = K.bA[e] * Math.min(KL[K.kd[i]][2], KL[K.kd[j]][2]) * (0.2 + K.bn[e * 3 + 1] ** 2);
            if (!p) t += w;
            else {
              K.fl[e] = (W[i] * w) / t;
              K.fd[e] = K.ba[e] === i ? 0 : 1;
              W[j] += K.fl[e];
            }
          }
      }
      for (let e = 0; e < nb; e++)
        K.cp[e] = 1.9 * K.fl[e] + 3.5e-3 * K.bA[e] * Math.min(KL[K.kd[K.ba[e]]][2], KL[K.kd[K.bb[e]]][2]);
    }
    /* drawing */
    const gm = (K.geo = new THREE.BufferGeometry());
    gm.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gm.setAttribute('aN', new THREE.BufferAttribute(nk, 4, true));
    gm.setAttribute('aC', new THREE.BufferAttribute(cl, 4, true));
    gm.setAttribute('aI', new THREE.BufferAttribute(ix, 2));
    /* the panes are drawn by themselves, so that one sees through them */
    if (!o.paint && o.glass !== 0 && o.clear === undefined) {
      let c = 0;
      for (let q = 0; q < T; q++) if (nk[q * 12 + 3] === 7) c++;
      if (c) {
        const I = new Uint32Array(c * 3);
        c = 0;
        for (let q = 0; q < T; q++)
          if (nk[q * 12 + 3] === 7) {
            I[c++] = q * 3;
            I[c++] = q * 3 + 1;
            I[c++] = q * 3 + 2;
          }
        const g = (K.geoG = new THREE.BufferGeometry());
        for (const k in gm.attributes) g.setAttribute(k, gm.attributes[k]);
        g.setIndex(new THREE.BufferAttribute(I, 1));
      }
    }
    /* pieces from number o.clear on are panes one looks through: drawn last */
    if (o.clear !== undefined) {
      gm.addGroup(0, ts[o.clear] * 3, 0);
      gm.addGroup(ts[o.clear] * 3, (T - ts[o.clear]) * 3, 1);
    }
    K.mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    K.rad = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    gm.boundingSphere = new THREE.Sphere(V3(...K.mid), K.rad);
    if (K.geoG) K.geoG.boundingSphere = gm.boundingSphere;
    if (o.far) K.farG = Br.plain(o.far, o.farKind);
    K.info = {
      ms: Math.round(performance.now() - t0),
      part: [t1 - t0, t2 - t1, t3 - t2, performance.now() - t3].map(Math.round),
      n,
      T,
      nb,
      tied: K.tied,
      tried,
    };
    return K;
  };
  /* one lump of triangles that never breaks: the view from far away */
  Br.plain = (m, kind = 'stone') => {
    const V = m.p.length / 3,
      nk = new Int8Array(V * 4),
      cl = new Uint8Array(V * 4),
      k = (KD[m.kind || kind] || KD.stone)[0];
    for (let i = 0; i < V; i++) {
      for (let j = 0; j < 3; j++) {
        nk[i * 4 + j] = m.n[i * 3 + j] * 127;
        cl[i * 4 + j] = Math.sqrt(m.c[i * 3 + j]) * 255;
      }
      nk[i * 4 + 3] = m.k && m.k[i] < 128 ? m.k[i] : k;
      cl[i * 4 + 3] = m.a ? m.a[i] * 255 : 255;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.p, 3));
    g.setAttribute('aN', new THREE.BufferAttribute(nk, 4, true));
    g.setAttribute('aC', new THREE.BufferAttribute(cl, 4, true));
    g.setAttribute('aI', new THREE.BufferAttribute(new Uint16Array(V * 2), 2));
    g.computeBoundingSphere();
    return g;
  };
  /* ---------- cells: which pieces show in this cubic metre, where, and which way they face ---------- */
  const grid = function* (K, pos, ts, te) {
    const { n, lo, hi, c, h, vol } = K,
      sz = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]],
      g = (K.gs = clamp(Math.cbrt((sz[0] * sz[1] * sz[2]) / 240000), 0.8, 2.2)),
      N = (K.gn = sz.map((v) => Math.max(1, Math.ceil(v / g + 0.02)))),
      hd = (K.gh = new Int32Array(N[0] * N[1] * N[2]).fill(-1));
    let cp = 1 << 15,
      ne = 0,
      nx = new Int32Array(cp),
      pi = new Uint16Array(cp),
      D = new Float32Array(cp * 11);
    const put = (x, y, z, a, b, d, A, i) => {
      const X = clamp(((x - lo[0]) / g) | 0, 0, N[0] - 1),
        Y = clamp(((y - lo[1]) / g) | 0, 0, N[1] - 1),
        Z = clamp(((z - lo[2]) / g) | 0, 0, N[2] - 1),
        k = (Y * N[2] + Z) * N[0] + X;
      let e = hd[k];
      if (e < 0 || pi[e] !== i) {
        if (ne === cp) {
          cp *= 2;
          const q = new Int32Array(cp),
            r = new Uint16Array(cp),
            s = new Float32Array(cp * 11);
          q.set(nx);
          r.set(pi);
          s.set(D);
          nx = q;
          pi = r;
          D = s;
        }
        nx[ne] = e;
        pi[ne] = i;
        hd[k] = e = ne++;
        const o = e * 11;
        D[o + 7] = a;
        D[o + 8] = b;
        D[o + 9] = d;
      }
      const o = e * 11,
        s = a * D[o + 7] + b * D[o + 8] + d * D[o + 9] < 0 ? -A : A;
      D[o] += x * A;
      D[o + 1] += y * A;
      D[o + 2] += z * A;
      D[o + 3] += A;
      D[o + 4] += a * A;
      D[o + 5] += b * A;
      D[o + 6] += d * A;
      /* the same, regardless of which side is out */
      D[o + 7] += a * s * 1e3;
      D[o + 8] += b * s * 1e3;
      D[o + 9] += d * s * 1e3;
    };
    for (let i = 0; i < n; i++) {
      if (due()) yield due(1);
      for (let t = ts[i]; t < te[i]; t++) {
        const o = t * 9,
          ax = pos[o],
          ay = pos[o + 1],
          az = pos[o + 2],
          bx = pos[o + 3] - ax,
          by = pos[o + 4] - ay,
          bz = pos[o + 5] - az,
          cx = pos[o + 6] - ax,
          cy = pos[o + 7] - ay,
          cz = pos[o + 8] - az;
        let nx = by * cz - bz * cy,
          ny = bz * cx - bx * cz,
          nz = bx * cy - by * cx;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (l < 1e-9) continue;
        nx /= l;
        ny /= l;
        nz /= l;
        const m = Math.max(
            bx * bx + by * by + bz * bz,
            cx * cx + cy * cy + cz * cz,
            (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2,
          ),
          k = Math.min(40, Math.ceil(Math.sqrt(m) / (g * 0.8))),
          A = l / 2 / (k * k);
        for (let u = 0; u < k; u++)
          for (let v = 0; v < k - u; v++)
            for (let w = 0; w < (u + v < k - 1 ? 2 : 1); w++) {
              const p = (u + (w ? 0.6667 : 0.3333)) / k,
                q = (v + (w ? 0.6667 : 0.3333)) / k;
              put(ax + bx * p + cx * q, ay + by * p + cy * q, az + bz * p + cz * q, nx, ny, nz, A, i);
            }
      }
      /* the inside of a solid block */
      const q = i * 3;
      if (vol[i] > 4.4 * h[q] * h[q + 1] * h[q + 2] && Math.min(h[q], h[q + 1], h[q + 2]) > g * 0.7)
        for (let x = c[q] - h[q] + g * 0.6; x < c[q] + h[q] - g * 0.5; x += g * 0.9)
          for (let y = c[q + 1] - h[q + 1] + g * 0.6; y < c[q + 1] + h[q + 1] - g * 0.5; y += g * 0.9)
            for (let z = c[q + 2] - h[q + 2] + g * 0.6; z < c[q + 2] + h[q + 2] - g * 0.5; z += g * 0.9)
              put(x, y, z, 0, 1e-4, 0, 1e-5, i);
    }
    const E = (K.ge = new Float32Array(ne * 7));
    yield due(1);
    for (let e = 0; e < ne; e++) {
      if (!(e & 2047) && due()) yield due(1);
      const a = e * 11,
        b = e * 7,
        A = D[a + 3],
        l = Math.sqrt(D[a + 4] ** 2 + D[a + 5] ** 2 + D[a + 6] ** 2),
        so = l > A * 0.34,
        k = so ? a + 4 : a + 7,
        m = Math.sqrt(D[k] ** 2 + D[k + 1] ** 2 + D[k + 2] ** 2) || 1;
      E[b] = D[a] / A;
      E[b + 1] = D[a + 1] / A;
      E[b + 2] = D[a + 2] / A;
      E[b + 3] = D[k] / m;
      E[b + 4] = D[k + 1] / m;
      E[b + 5] = D[k + 2] / m;
      E[b + 6] = A < 2e-4 ? 2 : so ? 0 : 1; /* a face, a thin sheet, or the inside */
    }
    K.gx = nx.slice(0, ne);
    K.gp = pi.slice(0, ne);
  };
  /* how much of the sky each corner sees: a soft shade in every niche */
  const openness = (K, pos, nk, cl) => {
    const { gs: g, gn: N, gh, lo } = K,
      W = N[0] + 3,
      Hh = N[1] + 3,
      D = N[2] + 3,
      F = new Float32Array(W * Hh * D).fill(-1),
      dir = [],
      ST = [1.2, 2.2, 3.4, 5, 7.2, 10];
    for (let i = 0; i < 14; i++) {
      const y = 1 - (i + 0.5) / 9.5,
        a = i * 2.39996,
        s = Math.sqrt(1 - y * y);
      dir.push(Math.cos(a) * s, y, Math.sin(a) * s);
    }
    const full = (x, y, z) =>
        x >= 0 &&
        y >= 0 &&
        z >= 0 &&
        x < N[0] &&
        y < N[1] &&
        z < N[2] &&
        gh[(((y | 0) * N[2] + (z | 0)) * N[0] + (x | 0)) | 0] >= 0,
      at = (i, j, k) => {
        const q = (j * D + k) * W + i;
        let v = F[q];
        if (v >= 0) return v;
        v = 0;
        let w = 0;
        for (let d = 0; d < dir.length; d += 3) {
          let f = 1;
          for (const s of ST)
            if (full(i - 1 + dir[d] * s, j - 1 + dir[d + 1] * s, k - 1 + dir[d + 2] * s)) {
              f = s < 1.5 ? 0.25 : 0;
              break;
            }
          const c = 0.5 + 0.5 * dir[d + 1];
          v += f * c;
          w += c;
        }
        return (F[q] = v / w);
      };
    const V = pos.length / 3;
    for (let i = 0; i < V; i++) {
      const o = i * 3,
        q = i * 4,
        px = pos[o],
        py = pos[o + 1],
        pz = pos[o + 2];
      /* the second half of a square has two corners of the first */
      let same = 0;
      for (let k = 2; k < 6 && k <= i; k++)
        if (
          pos[o - k * 3] === px &&
          pos[o - k * 3 + 1] === py &&
          pos[o - k * 3 + 2] === pz &&
          nk[q - k * 4] === nk[q] &&
          nk[q - k * 4 + 1] === nk[q + 1] &&
          nk[q - k * 4 + 2] === nk[q + 2]
        ) {
          same = k;
          break;
        }
      if (same) cl[q + 3] = cl[q - same * 4 + 3];
      else {
        const x = clamp((px - lo[0]) / g + (nk[q] / 127) * 0.9 + 1, 0, W - 1.01),
          y = clamp((py - lo[1]) / g + (nk[q + 1] / 127) * 0.9 + 1, 0, Hh - 1.01),
          z = clamp((pz - lo[2]) / g + (nk[q + 2] / 127) * 0.9 + 1, 0, D - 1.01),
          a = x | 0,
          b = y | 0,
          c = z | 0,
          u = x - a,
          v = y - b,
          w = z - c;
        const e = mix(
          mix(mix(at(a, b, c), at(a + 1, b, c), u), mix(at(a, b, c + 1), at(a + 1, b, c + 1), u), w),
          mix(mix(at(a, b + 1, c), at(a + 1, b + 1, c), u), mix(at(a, b + 1, c + 1), at(a + 1, b + 1, c + 1), u), w),
          v,
        );
        cl[q + 3] = 255 * clamp(0.36 + e * 0.8, 0.4, 1);
      }
    }
  };
  /* ================= standing: what carries what ================= */
  const find = (i) => {
    while (uf[i] !== i) i = uf[i] = uf[uf[i]];
    return i;
  };
  /* distances to the ground along the joints that hold: ds, the pieces in that order: ord, and their place in it from the far end: rk */
  const path = (K, st, bh) => {
    const { n, ba, bb, bl, as, al, fix } = K;
    let hn = 0,
      no = 0;
    const push = (i, d) => {
      let k = hn++;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (hpD[p] <= d) break;
        hpD[k] = hpD[p];
        hpI[k] = hpI[p];
        k = p;
      }
      hpD[k] = d;
      hpI[k] = i;
    };
    for (let i = 0; i < n; i++) {
      ds[i] = fix[i] && (!st || st[i] === 0) ? 0 : 1e9;
      rk[i] = 0;
      if (ds[i] === 0) push(i, 0);
    }
    while (hn) {
      const i = hpI[0],
        d = hpD[0];
      if (--hn) {
        const D = hpD[hn],
          I = hpI[hn];
        let k = 0;
        for (;;) {
          let q = 2 * k + 1;
          if (q >= hn) break;
          if (q + 1 < hn && hpD[q + 1] < hpD[q]) q++;
          if (hpD[q] >= D) break;
          hpD[k] = hpD[q];
          hpI[k] = hpI[q];
          k = q;
        }
        hpD[k] = D;
        hpI[k] = I;
      }
      if (d > ds[i]) continue;
      ord[no++] = i;
      for (let a = as[i]; a < as[i + 1]; a++) {
        const e = al[a];
        if (bh && bh[e] <= 0) continue;
        const j = ba[e] ^ bb[e] ^ i;
        if (st && st[j]) continue;
        const q = d + bl[e];
        if (q < ds[j] && hn < capB) {
          ds[j] = q;
          push(j, q);
        }
      }
    }
    for (let a = 0; a < no; a++) rk[ord[a]] = no - a;
    return no;
  };
  /* everything from the farthest inwards: for each part that has nothing further out, what the joints it still hangs on can bear
     against its weight, and how far their middle has moved from where the load used to go. Result per piece in sg: above 1 it gives way */
  const sweep = (K, st, bh) => {
    const no = path(K, st, bh),
      { ba, bb, bc, as, al, m, c, fix, fl, fd, cp } = K,
      W = 13;
    for (let a = no - 1; a >= 0; a--) {
      const i = ord[a];
      sg[i] = 0;
      if (fix[i]) continue;
      uf[i] = i;
      const o = i * W,
        M = m[i];
      uV[o] = M;
      for (let k = 1; k < W; k++) uV[o + k] = 0;
      for (let b = as[i]; b < as[i + 1]; b++) {
        const e = al[b],
          j = ba[e] ^ bb[e] ^ i,
          up = st[j] === 0 && bh[e] > 0,
          x = bc[e * 3],
          y = bc[e * 3 + 1],
          z = bc[e * 3 + 2];
        let g = 1;
        if (st[j] === 0 && !fix[j] && rk[j] && rk[j] < rk[i]) {
          /* already part of it: this joint lies inside now */
          if (up) {
            const r = find(i),
              s = find(j);
            if (s !== r) {
              uf[s] = r;
              for (let k = 0; k < W; k++) uV[r * W + k] += uV[s * W + k];
            }
          }
          if (find(j) !== find(i)) continue;
          g = -1;
        }
        const q = find(i) * W,
          out = (fd[e] ? bb[e] : ba[e]) === (g < 0 ? j : i);
        if (up) {
          const w = g * cp[e] * (0.3 + 0.7 * bh[e]);
          uV[q + 4] += w;
          uV[q + 5] += w * x;
          uV[q + 6] += w * y;
          uV[q + 7] += w * z;
          uV[q + 8] += w * (x * x + y * y + z * z);
        }
        /* where its load went when it was whole */
        if (g > 0 ? out : out) {
          const w = g * fl[e];
          uV[q + 9] += w;
          uV[q + 10] += w * x;
          uV[q + 11] += w * y;
          uV[q + 12] += w * z;
        }
      }
      const q = find(i) * W,
        A = uV[q + 4],
        B = uV[q + 9];
      if (A < 1e-3) {
        sg[i] = 99;
        continue;
      }
      const X = uV[q + 5] / A,
        Y = uV[q + 6] / A,
        Z = uV[q + 7] / A,
        g = Math.sqrt(Math.max(0, uV[q + 8] / A - X * X - Y * Y - Z * Z)),
        d = B > 1e-3 ? Math.hypot(uV[q + 10] / B - X, uV[q + 11] / B - Y, uV[q + 12] / B - Z) : 0;
      sg[i] = (uV[q] / A) * (1 + (1.5 * d) / (g + 0.3));
    }
    void c;
    return no;
  };
  /* ================= in the world ================= */
  const newSt = (o) => {
    const { n, nb } = o.K;
    o.st = new Uint8Array(n); /* 0 stands, 1 part of a lump, 2 on its own, 3 lies, 4 gone */
    o.ow = new Int32Array(n);
    o.bh = new Float32Array(nb).fill(1);
    o.hu = new Uint8Array(n);
    o.TW = 128;
    o.TH = Math.max(1, Math.ceil((n * 2) / 128));
    o.D = new Float32Array(o.TW * o.TH * 4);
    o.tex = new THREE.DataTexture(o.D, o.TW, o.TH, THREE.RGBAFormat, THREE.FloatType);
    o.tex.needsUpdate = true;
  };
  let uid = 1;
  const res = { o: null, i: 0, kind: 'stone', nx: 0, ny: 1, nz: 0 },
    nr = [];
  Br.add = (K, a) => {
    const o = {
      K,
      id: a.id ?? 'o' + uid,
      k: uid++,
      x: a.x || 0,
      y: a.y || 0,
      z: a.z || 0,
      s: a.s || 1,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
      hit: 0,
      ext: 0,
      tmp: a.tmp ? 1 : 0 /* goes with the next reset */,
      chk: 0,
      vis: 1,
    };
    if (a.q) {
      o.qx = a.q.x;
      o.qy = a.q.y;
      o.qz = a.q.z;
      o.qw = a.q.w;
    } else {
      /* turned like everything else on the map: a from x towards z */
      o.qy = -Math.sin((a.a || 0) / 2);
      o.qw = Math.cos((a.a || 0) / 2);
    }
    newSt(o);
    if (dress) dress(o, a);
    Br.L.push(o);
    place(o);
    return o;
  };
  const place = (o) => {
    rot(o.K.mid[0] * o.s, o.K.mid[1] * o.s, o.K.mid[2] * o.s, o.qx, o.qy, o.qz, o.qw);
    o.cx = o.x + rx;
    o.cy = o.y + ry;
    o.cz = o.z + rz;
    o.cr = o.K.rad * o.s;
    hook(o);
  };
  /* who stands in which square of 128 m: thousands of splinters ask every picture what is there, and only the few that are near need to answer */
  const GM = new Map(),
    gk = (i, k) => (i + 4096) * 8192 + k + 4096,
    unhook = (o) => {
      if (!o.gc) return;
      for (const c of o.gc) {
        const L = GM.get(c),
          i = L ? L.indexOf(o) : -1;
        if (i >= 0) L.splice(i, 1);
        if (L && !L.length) GM.delete(c);
      }
      o.gc = null;
    },
    hook = (o) => {
      const R = o.cr + 0.5,
        a = Math.floor((o.cx - R) / 128),
        b = Math.floor((o.cx + R) / 128),
        c = Math.floor((o.cz - R) / 128),
        d = Math.floor((o.cz + R) / 128);
      if (o.gc && o.ga === a && o.gb === b && o.gd === c && o.ge === d) return;
      unhook(o);
      o.ga = a;
      o.gb = b;
      o.gd = c;
      o.ge = d;
      o.gc = [];
      for (let i = a; i <= b; i++)
        for (let k = c; k <= d; k++) {
          const q = gk(i, k);
          let L = GM.get(q);
          if (!L) GM.set(q, (L = []));
          L.push(o);
          o.gc.push(q);
        }
    };
  Br.move = (o, x, y, z, q) => {
    o.x = x;
    o.y = y;
    o.z = z;
    if (q) {
      o.qx = q.x;
      o.qy = q.y;
      o.qz = q.z;
      o.qw = q.w;
    }
    place(o);
  };
  Br.drop = (o) => {
    const i = Br.L.indexOf(o);
    if (i < 0) return;
    Br.L.splice(i, 1);
    unhook(o);
    Br.C = Br.C.filter((c) => c.o !== o);
    for (let k = nS; k--;) if (SO[k] === o) kill(k);
    if (o.me) {
      G.scene.remove(o.me);
      if (o.fm) G.scene.remove(o.fm);
      if (o.gm) G.scene.remove(o.gm);
      for (const m of [].concat(o.me.material, o.me.customDepthMaterial, o.fm?.material || [], o.gm?.material || [])) {
        if (!m) continue;
        m.dispose();
        const k = MATS.indexOf(m);
        if (k >= 0) MATS.splice(k, 1);
      }
      Bu.drop(o);
    }
    o.tex.dispose();
  };
  /* what is there at this point of the world? Only what still stands counts */
  Br.at = (x, y, z) => {
    const L = GM.get(gk(Math.floor(x / 128), Math.floor(z / 128)));
    if (!L) return null;
    for (let k = 0; k < L.length; k++) {
      const o = L[k],
        dx = x - o.cx,
        dy = y - o.cy,
        dz = z - o.cz,
        R = o.cr + 0.5;
      if (dx > R || dx < -R || dz > R || dz < -R || dy > R || dy < -R || o.air) continue;
      if (inside(o, x, y, z)) return res;
    }
    return null;
  };
  const inside = (o, x, y, z) => {
    const K = o.K,
      { gs: g, gn: N, lo, gh, gx, gp, ge } = K;
    rot(x - o.x, y - o.y, z - o.z, -o.qx, -o.qy, -o.qz, o.qw);
    const X = rx / o.s,
      Y = ry / o.s,
      Z = rz / o.s,
      i = Math.floor((X - lo[0]) / g),
      j = Math.floor((Y - lo[1]) / g),
      k = Math.floor((Z - lo[2]) / g);
    if (i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2]) return false;
    for (let e = gh[(j * N[2] + k) * N[0] + i]; e >= 0; e = gx[e]) {
      const p = gp[e];
      if (o.st[p]) continue;
      const b = e * 7,
        t = ge[b + 6],
        d = (X - ge[b]) * ge[b + 3] + (Y - ge[b + 1]) * ge[b + 4] + (Z - ge[b + 2]) * ge[b + 5];
      if (t === 0 ? d > 0.18 : t === 1 ? d > 0.35 || d < -0.35 : 0) continue;
      const q = p * 3;
      if (
        Math.abs(X - K.c[q]) > K.h[q] + 0.15 ||
        Math.abs(Y - K.c[q + 1]) > K.h[q + 1] + 0.15 ||
        Math.abs(Z - K.c[q + 2]) > K.h[q + 2] + 0.15
      )
        continue;
      if (t === 2) rot(X - K.c[q], Y - K.c[q + 1] + 0.1, Z - K.c[q + 2], o.qx, o.qy, o.qz, o.qw);
      else rot(ge[b + 3], ge[b + 4], ge[b + 5], o.qx, o.qy, o.qz, o.qw);
      const l = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      res.o = o;
      res.i = p;
      res.kind = K.kd[p];
      res.nx = rx / l;
      res.ny = ry / l;
      res.nz = rz / l;
      res.th = t;
      return true;
    }
    return false;
  };
  /* the floor under x, y, z (in the axes of the model): highest upward face not above y + up, down to dn below. Gives the piece, and fy */
  const O3 = [0, 0, 0],
    I3 = [1, 1, 1];
  Br.fy = 0;
  Br.under = (o, x, y, z, up = 0.25, dn = 1) => {
    const K = o.K,
      { gs: g, gn: N, lo, gh, gx, gp, ts, pk } = K;
    if (pk && !pk.a) return -1;
    const P = pk ? pk.a : K.geo.attributes.position.array,
      W = pk ? 4 : 3,
      [ox, oy, oz] = pk ? pk.o : O3,
      [sx, sy, sz] = pk ? pk.s : I3,
      i = Math.floor((x - lo[0]) / g),
      k = Math.floor((z - lo[2]) / g);
    if (i < 0 || k < 0 || i >= N[0] || k >= N[2]) return -1;
    let best = y - dn,
      r = -1;
    const m = seen();
    for (
      let j = Math.min(N[1] - 1, Math.floor((y + up - lo[1]) / g)), j1 = Math.max(0, Math.floor((y - dn - lo[1]) / g));
      j >= j1;
      j--
    )
      for (let e = gh[(j * N[2] + k) * N[0] + i]; e >= 0; e = gx[e]) {
        const p = gp[e];
        if (mark[p] === m || o.st[p]) continue;
        mark[p] = m;
        if (Math.abs(x - K.c[p * 3]) > K.h[p * 3] || Math.abs(z - K.c[p * 3 + 2]) > K.h[p * 3 + 2]) continue;
        for (let t = ts[p] * 3 * W, t1 = ts[p + 1] * 3 * W; t < t1; t += 3 * W) {
          const ax = P[t] * sx + ox - x,
            az = P[t + 2] * sz + oz - z,
            bx = P[t + W] * sx + ox - x,
            bz = P[t + W + 2] * sz + oz - z,
            cx = P[t + W * 2] * sx + ox - x,
            cz = P[t + W * 2 + 2] * sz + oz - z,
            u = bz * cx - bx * cz,
            v = cz * ax - cx * az,
            w = az * bx - ax * bz;
          /* faces that look up go round this way when seen from above */
          if (u < 0 || v < 0 || w < 0) continue;
          const s = u + v + w;
          if (s < 1e-9) continue;
          const Y = ((P[t + 1] * u + P[t + W + 1] * v + P[t + W * 2 + 1] * w) / s) * sy + oy;
          if (Y > best && Y <= y + up) {
            best = Y;
            r = p;
          }
        }
      }
    Br.fy = best;
    return r;
  };
  /* standing objects round a point; the list is used again by the next call */
  const BH = { b: [0, 0, 0, 0, 0] };
  Br.near = (x, z, r) => {
    nr.length = 0;
    for (const o of Br.L) if (!o.air && (o.cx - x) ** 2 + (o.cz - z) ** 2 < (o.cr + r) ** 2) nr.push(o);
    return nr;
  };
  const BQ = [];
  Br.reset = () => {
    hung.length = 0;
    Br.C.length = 0;
    BQ.length = 0;
    Bu.reset();
    Gu.reset?.();
    nS = 0;
    hk.fill(-1);
    for (let i = Br.L.length; i--;) if (Br.L[i].tmp) Br.drop(Br.L[i]);
    for (const o of Br.L) {
      o.air = 0;
      if (!o.hit) continue;
      o.hit = o.chk = o.ext = o.bay = 0;
      o.hz = null;
      o.st.fill(0);
      o.ow.fill(0);
      o.bh.fill(1);
      o.hu.fill(0);
      o.D.fill(0);
      o.dirty = 1;
      place(o);
    }
  };
  /* ---------- noise and dust, kept in bounds ---------- */
  const sT = {},
    P0 = V3(),
    P1 = V3(),
    P2 = V3(),
    C0 = new THREE.Color();
  const say = (k, x, y, z, v, r, gap = 0.09) => {
    const t = G.t;
    if (t - (sT[k] ?? -9) < gap && t >= (sT[k] ?? 0)) return;
    sT[k] = t;
    Snd.at?.(k, P2.set(x, y, z), G.cam.position, v, r);
  };
  Br.dust = (x, y, z, s, n) => {
    for (let i = 0; i < n; i++)
      Fx.emit?.({
        p: P2.set(x + rn() * s, y + rn() * s * 0.5, z + rn() * s),
        v: P1.set(rn() * 5, 1 + Math.random() * 2, rn() * 5),
        s: s * 0.45,
        gs: s * 0.5,
        type: 0,
        life: 2.5 + Math.random() * 2.5,
        a: 0.34,
        c: [0.5, 0.475, 0.43],
        drag: 1.1,
      });
  };
  /* a piece goes to crumbs; the lump keeps going, only this is left of it */
  const grit = (o, i, x, y, z, vx, vy, vz, e = 1) => {
    const K = o.K,
      k = KL[K.kd[i]],
      vol = K.vol[i] * o.s ** 3,
      r = K.r[i] * o.s;
    {
      const D = o.D,
        j = i * 8,
        q = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1,
        m = clamp(10 + vol * 10 + r * 10, 10, 120) * (nS > MS * 0.6 ? 0.6 : 1);
      if (D[j + 4] ** 2 + D[j + 5] ** 2 + D[j + 6] ** 2 + D[j + 7] ** 2 > 0.5)
        Bu.chips(
          o,
          i,
          m,
          D[j],
          D[j + 1],
          D[j + 2],
          D[j + 4],
          D[j + 5],
          D[j + 6],
          D[j + 7],
          vx / q,
          vy / q,
          vz / q,
          q * 0.7,
          0.3 + 3 / (q + 4),
        );
      else Bu.chips(o, i, m, o.x, o.y, o.z, o.qx, o.qy, o.qz, o.qw, vx / q, vy / q, vz / q, q * 0.7, 0.3 + 3 / (q + 4));
    }
    if (K.fixed) mound(x, z, vol * 0.75, y);
    P0.set(x, y, z);
    P1.set(vx * 0.5, vy * 0.35, vz * 0.5);
    const sp = 2 + Math.sqrt(vx * vx + vy * vy + vz * vz) * 0.16 * e,
      b = G.t !== bT ? ((bT = G.t), (bN = 0)) : bN;
    bN++;
    if (b < 26)
      Gt.burst?.(k[5], P0, P1, clamp(20 + vol * 60, 14, 220), sp, { r: r * 1.1, s: clamp(0.7 + r * 0.25, 0.7, 2.4) });
    if (b < 14 && r > 0.6) {
      C0.setRGB(K.col[i * 3], K.col[i * 3 + 1], K.col[i * 3 + 2]);
      if (k[0] < 2 || k[0] === 12)
        Sh.rubble?.(P0, P1, clamp(Math.round(vol * 1.5), 1, 7), sp * 0.6, clamp(r * 0.42, 0.35, 1.5), { r, c: C0 });
      else if (k[5] === 'skin')
        Sh.skin?.(P0, P1, clamp(Math.round(r * 1.4), 1, 5), sp, clamp(r * 0.4, 0.4, 1.2), { r, c: C0 });
    }
  };
  let bT = -1,
    bN = 0;
  /* ================= the heap that builds up under it ================= */
  const HC = 1.5,
    HN = 512,
    hv = new Float32Array(HN * HN),
    hk = new Int32Array(HN * HN).fill(-1);
  const heap = (x, z) => {
      const i = Math.floor(x / HC),
        k = Math.floor(z / HC),
        q = (k & 511) * HN + (i & 511);
      return hk[q] === (((i & 0xffff) << 16) | (k & 0xffff)) ? hv[q] : -99;
    },
    pour = (i, k, dh, f) => {
      const q = (k & 511) * HN + (i & 511),
        key = ((i & 0xffff) << 16) | (k & 0xffff);
      if (hk[q] !== key) {
        hk[q] = key;
        hv[q] = f;
      }
      hv[q] = Math.min(hv[q] + dh, f + 16);
    };
  /* what one sees of it: broken stone takes nearly twice the room of whole stone, and it spreads the wider the higher it came from */
  const mound = (x, z, vol, y = GY) => {
    if (vol < 0.4 || typeof Bd === 'undefined' || !Bd.I) return;
    const q = 3 + Math.min(16, Math.max(0, y - GY) * 0.07),
      n = vol > 60 ? 4 : vol > 15 ? 2 : 1;
    Bd.I.grid0(x, z);
    for (let k = 0; k < n; k++) {
      const X = x + (Math.random() + Math.random() - 1) * q,
        Z = z + (Math.random() + Math.random() - 1) * q;
      if (Sh.floor(X, Z) >= 0) Bd.I.heap(X, Z, 2, (vol * 1.8) / n, 17);
    }
  };
  const pile = (x, z, vol, r) => {
    const f = Sh.floor(x, z);
    if (f < 0) return;
    mound(x, z, vol * 0.8);
    const c = r > 2.2 ? 2 : r > 0.75 ? 1 : 0,
      i = Math.floor(x / HC),
      k = Math.floor(z / HC),
      m = (2 * c + 1) ** 2,
      dh = (vol * 1.15) / (HC * HC) / m;
    for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) pour(i + a, k + b, dh, f);
  };
  let fw = 0; /* is the floor water */
  const floor = (x, z) => {
    const f = Sh.floor(x, z);
    fw = f < 0 ? 1 : 0;
    let h = heap(x, z);
    if (fw) return h > f ? h : f;
    const p = Sh.pile ? Sh.pile(x, z) : f;
    if (p > f) h = Math.max(h, p);
    return h > f ? h : f;
  };
  Br.heap = heap;
  /* ================= single pieces ================= */
  const F64 = () => new Float64Array(MS);
  const SX = F64(),
    SY = F64(),
    SZ = F64(),
    VX = F64(),
    VY = F64(),
    VZ = F64(),
    QX = F64(),
    QY = F64(),
    QZ = F64(),
    QW = F64(),
    WX = F64(),
    WY = F64(),
    WZ = F64(),
    ST = F64() /* age */,
    SR = F64() /* how long it has been still */,
    SF = F64() /* floor below */,
    SI = new Int32Array(MS),
    SO = new Array(MS).fill(null);
  let nS = 0,
    fr = 0;
  const kill = (k) => {
    const l = --nS;
    if (k !== l) {
      for (const A of [SX, SY, SZ, VX, VY, VZ, QX, QY, QZ, QW, WX, WY, WZ, ST, SR, SF]) A[k] = A[l];
      SI[k] = SI[l];
      SO[k] = SO[l];
    }
    SO[l] = null;
  };
  /* where a piece is drawn: turned about the origin of the model */
  const put = (o, i, X, Y, Z, a, b, c, d) => {
    const K = o.K,
      D = o.D,
      j = i * 8;
    rot(K.c[i * 3] * o.s, K.c[i * 3 + 1] * o.s, K.c[i * 3 + 2] * o.s, a, b, c, d);
    D[j] = X - rx;
    D[j + 1] = Y - ry;
    D[j + 2] = Z - rz;
    D[j + 3] = 1;
    D[j + 4] = a;
    D[j + 5] = b;
    D[j + 6] = c;
    D[j + 7] = d;
    o.dirty = 1;
    const e = (X - o.cx) ** 2 + (Y - o.cy) ** 2 + (Z - o.cz) ** 2;
    if (e > o.ext) o.ext = e;
  };
  const gone = (o, i) => {
    o.st[i] = 4;
    o.D[i * 8 + 3] = 2;
    o.dirty = 1;
  };
  /* let go of piece i, whose frame is T, q (of the ground or of a lump) */
  const loose = (o, i, tx, ty, tz, a, b, c, d, vx, vy, vz, w) => {
    const K = o.K;
    rot(K.c[i * 3] * o.s, K.c[i * 3 + 1] * o.s, K.c[i * 3 + 2] * o.s, a, b, c, d);
    const X = tx + rx,
      Y = ty + ry,
      Z = tz + rz;
    o.hit = 1;
    if (nS >= MS || (K.r[i] * o.s < 0.3 && nS > MS * 0.7)) {
      gone(o, i);
      grit(o, i, X, Y, Z, vx, vy, vz);
      return -1;
    }
    const k = nS++,
      q = w / Math.max(0.6, K.r[i] * o.s);
    SX[k] = X;
    SY[k] = Y;
    SZ[k] = Z;
    VX[k] = vx;
    VY[k] = vy;
    VZ[k] = vz;
    QX[k] = a;
    QY[k] = b;
    QZ[k] = c;
    QW[k] = d;
    WX[k] = rn() * q;
    WY[k] = rn() * q;
    WZ[k] = rn() * q;
    ST[k] = SR[k] = 0;
    SF[k] = -99;
    SI[k] = i;
    SO[k] = o;
    o.st[i] = 2;
    put(o, i, X, Y, Z, a, b, c, d);
    return k;
  };
  const stepS = (dt) => {
    for (let k = nS; k--;) {
      const o = SO[k],
        i = SI[k],
        K = o.K,
        kd = KL[K.kd[i]],
        s = o.s,
        r = K.r[i] * s,
        m = K.m[i] * s * s * s,
        q3 = i * 3;
      ST[k] += dt;
      if (r > 3.4 && !o.air && K.fixed && ST[k] > 0.12 + 1.3 * h01(i * 3 + 1) && h01(i * 5 + 2) < 0.75) {
        /* nothing this large stays in one piece for long */
        grit(o, i, SX[k], SY[k], SZ[k], VX[k], VY[k], VZ[k], 1);
        gone(o, i);
        kill(k);
        continue;
      }
      let vx = VX[k],
        vy = VY[k] - GR * dt,
        vz = VZ[k];
      const sp = Math.sqrt(vx * vx + vy * vy + vz * vz),
        /* plates are slowed by their face, lumps hardly at all */
        A = (K.ar[q3] + K.ar[q3 + 1] + K.ar[q3 + 2]) * 0.33 * s * s,
        dr = 1 / (1 + ((0.62 * A) / m) * sp * dt);
      vx *= dr;
      vy *= dr;
      vz *= dr;
      const ox = SX[k],
        oy = SY[k],
        oz = SZ[k];
      let x = ox + vx * dt,
        y = oy + vy * dt,
        z = oz + vz * dt;
      let wx = WX[k],
        wy = WY[k],
        wz = WZ[k];
      {
        /* turn */
        const w2 = wx * wx + wy * wy + wz * wz,
          mx = 16 / (0.6 + r);
        if (w2 > mx * mx) {
          const f = mx / Math.sqrt(w2);
          wx *= f;
          wy *= f;
          wz *= f;
        }
        const h = dt * 0.5,
          a = QX[k],
          b = QY[k],
          c = QZ[k],
          d = QW[k];
        let na = a + h * (wx * d + wy * c - wz * b),
          nb = b + h * (wy * d + wz * a - wx * c),
          nc = c + h * (wz * d + wx * b - wy * a),
          nd = d - h * (wx * a + wy * b + wz * c);
        const l = 1 / Math.sqrt(na * na + nb * nb + nc * nc + nd * nd);
        QX[k] = na * l;
        QY[k] = nb * l;
        QZ[k] = nc * l;
        QW[k] = nd * l;
      }
      const n8 = (k + fr) & 7,
        fast = sp * dt * 8 > r;
      if (n8 === 0 || fast || SF[k] < -98) SF[k] = floor(x, z);
      let g = SF[k];
      /* a building or something else that still stands in the way */
      if (sp > 2.5 && (k + fr) % (sp > 30 ? 2 : 5) === 0 && y < 700) {
        const h = Br.at(x, y, z);
        if (h && ST[k] > 0.12) {
          const vn = vx * h.nx + vy * h.ny + vz * h.nz;
          if (vn < 0 || h.th) {
            const c = Math.abs(vn),
              f = vn < 0 ? 1.25 * vn : 0;
            if (c > 5) knock(h.o, h.i, 0.5 * m * c * c, m, vx, vy, vz);
            vx -= f * h.nx;
            vy -= f * h.ny;
            vz -= f * h.nz;
            vx *= 0.8;
            vz *= 0.8;
            x = ox;
            y = oy;
            z = oz;
            wx += rn() * c * 0.5;
            wz += rn() * c * 0.5;
          }
        } else {
          const c = City.hit(x, y, z);
          if (c) {
            if (c.b[4] - y < 1.7 && vy <= 0) {
              g = SF[k] = c.b[4];
              fw = 0;
            } else {
              if (sp > 14 && m > 400) Bd.poke?.(P0.set(x, y, z), P1.set(vx, vy, vz), sp, 0.9 + r * 0.4);
              x = ox;
              y = oy;
              z = oz;
              vx *= -0.22;
              vz *= -0.22;
            }
          }
        }
      }
      if (g < -1) {
        /* water */
        if (y < 0) {
          if (oy >= 0 && sp > 8 && r > 0.7) splash(x, z, r);
          const f = Math.exp(-dt * 3);
          vx *= f;
          vz *= f;
          vy = Math.max(vy, -2.2 - r * 0.4) * 1;
          if (y < -3 - r * 2) {
            gone(o, i);
            kill(k);
            continue;
          }
        }
      } else if (y - r < g) {
        const a = QX[k],
          b = QY[k],
          c = QZ[k],
          d = QW[k],
          k2 = K.k2[i] * s * s,
          e0 = i * 24;
        let hits = 0,
          deep = 0,
          top = 0;
        for (let e = 0; e < 8; e++) {
          rot(K.pt[e0 + e * 3] * s, K.pt[e0 + e * 3 + 1] * s, K.pt[e0 + e * 3 + 2] * s, a, b, c, d);
          const px = rx,
            py = ry,
            pz = rz,
            pen = g - y - py;
          if (pen <= 0) continue;
          if (pen > deep) deep = pen;
          const ux = vx + wy * pz - wz * py,
            uy = vy + wz * px - wx * pz,
            uz = vz + wx * py - wy * px;
          if (uy >= 0) {
            hits++;
            continue;
          }
          if (-uy > top) top = -uy;
          hits++;
          const re = uy < -3 ? kd[6] : 0,
            j = (-(1 + re) * uy) / (1 + (px * px + pz * pz) / k2),
            tl = Math.sqrt(ux * ux + uz * uz) + 1e-6,
            jt = Math.min(j * kd[7], tl / (1 + (py * py) / k2)),
            jx = (-ux / tl) * jt,
            jz = (-uz / tl) * jt;
          vx += jx;
          vy += j;
          vz += jz;
          wx += (py * jz - pz * j) / k2;
          wy += (pz * jx - px * jz) / k2;
          wz += (px * j - py * jx) / k2;
        }
        if (hits) {
          y += Math.min(deep, Math.max(0.02, deep * 0.35));
          if (top > 5) {
            /* cars, people and the airport feel it */
            if (m > 250 && thud-- > 0) G.onThud?.(P0.set(x, y, z), top, m, clamp(r, 0.5, 4));
            /* about half burst, the others stay blocks: a heap needs both */
            const h = h01(i + o.k * 7),
              sh = kd[4] * (h < 0.58 ? 3.4 : 0.3 + h);
            if (top > kd[4] * 0.8 && top < sh && r > 0.8) {
              P0.set(x, g + 0.2, z);
              P1.set(vx * 0.4, top * 0.12, vz * 0.4);
              if (G.t !== dT) Gt.burst?.(kd[5], P0, P1, 40, 3 + top * 0.12, { r });
            }
            if (top > sh && r > 0.35) {
              /* it bursts */
              grit(o, i, x, y, z, vx, top * 0.2, vz, 1.2);
              if (r > 1) say(kd[8], x, y, z, clamp(r * 0.14, 0.15, 0.7), 1 + Math.random() * 0.3);
              if (G.t !== dT && r > 0.9) Br.dust(x, y, z, r * 1.5, 1);
              dT = G.t;
              pile(x, z, K.vol[i] * s ** 3 * 0.6, r);
              gone(o, i);
              kill(k);
              continue;
            }
            if (r > 0.8)
              say(
                r > 1.6 ? kd[8] : 'rubble',
                x,
                y,
                z,
                clamp(top * r * 0.012, 0.08, 0.6),
                0.9 + Math.random() * 0.4,
                0.14,
              );
          }
          /* the more corners it lies on, the sooner it is quiet */
          const v2 = vx * vx + vy * vy + vz * vz,
            w2 = (wx * wx + wy * wy + wz * wz) * r * r,
            f = Math.exp(-dt * (hits > 2 ? (v2 + w2 < 5 ? 16 : 7) : 2.5));
          wx *= f;
          wy *= f;
          wz *= f;
          if (hits > 2 && v2 < 3) {
            vx *= f;
            vz *= f;
          }
          if ((v2 < 0.5 && w2 < 0.6 && hits > 2) || ST[k] > 12) SR[k] += dt;
          else SR[k] = Math.max(0, SR[k] - dt);
          if (SR[k] > 0.22) {
            o.st[i] = 3;
            pile(x, z, K.vol[i] * s ** 3, r);
            put(o, i, x, y, z, QX[k], QY[k], QZ[k], QW[k]);
            if (g > GY + 6) hung.push(o, i, x, g, z);
            kill(k);
            continue;
          }
        }
      }
      SX[k] = x;
      SY[k] = y;
      SZ[k] = z;
      VX[k] = vx;
      VY[k] = vy;
      VZ[k] = vz;
      WX[k] = wx;
      WY[k] = wy;
      WZ[k] = wz;
      put(o, i, x, y, z, QX[k], QY[k], QZ[k], QW[k]);
    }
  };
  let dT = -1;
  const h01 = (i) => {
    const v = Math.sin(i * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  const splash = (x, z, r) => {
    if (G.t - (sT.sp || -9) < 0.05) return;
    sT.sp = G.t;
    Lv.stamp?.(x, z, 5 + r * 5, 3, 1, 0.8);
    P0.set(x, 0.3, z);
    for (let i = 0; i < 6; i++)
      Fx.emit?.({
        p: P0,
        v: P1.set(rn() * 6, 6 + Math.random() * 5 * Math.min(3, r), rn() * 6),
        s: 0.6 + r * 0.3,
        gs: 1.6,
        type: 0,
        life: 1.4,
        a: 0.6,
        c: [0.85, 0.9, 0.93],
        drag: 0.7,
        buoy: -9,
      });
    if (r > 1.2) say('splash', x, 0, z, clamp(r * 0.2, 0.2, 0.9), 1.1, 0.2);
  };
  /* what came to rest high up on something else falls again when that goes */
  const hung = [];
  let hq = 0;
  const hang = () => {
    for (let c = 0; c < 6 && hung.length; c++) {
      hq = (hq + 5) % hung.length;
      hq -= hq % 5;
      const o = hung[hq],
        i = hung[hq + 1],
        x = hung[hq + 2],
        g = hung[hq + 3],
        z = hung[hq + 4];
      if (o.st[i] === 3 && Br.L.includes(o)) {
        if (Math.max(floor(x, z), City.top(x, z)) > g - 1 || Br.at(x, g - 0.4, z) || Br.at(x, g - 1.5, z)) continue;
        const D = o.D,
          j = i * 8;
        loose(o, i, D[j], D[j + 1], D[j + 2], D[j + 4], D[j + 5], D[j + 6], D[j + 7], rn(), -0.5, rn(), 1);
      }
      hung.splice(hq, 5);
    }
  };
  /* ================= lumps: many pieces that still hold together ================= */
  const props = (c) => {
    const { K, id, n } = c,
      s = c.o.s;
    let M = 0,
      X = 0,
      Y = 0,
      Z = 0;
    for (let a = 0; a < n; a++) {
      const i = id[a],
        m = K.m[i];
      M += m;
      X += m * K.c[i * 3];
      Y += m * K.c[i * 3 + 1];
      Z += m * K.c[i * 3 + 2];
    }
    X /= M;
    Y /= M;
    Z /= M;
    /* the new centre moves with what the lump was doing */
    if (c.m) {
      rot((X - c.lx) * s, (Y - c.ly) * s, (Z - c.lz) * s, c.a, c.b, c.c, c.d);
      c.vx += c.wy * rz - c.wz * ry;
      c.vy += c.wz * rx - c.wx * rz;
      c.vz += c.wx * ry - c.wy * rx;
      c.x += rx;
      c.y += ry;
      c.z += rz;
    }
    c.lx = X;
    c.ly = Y;
    c.lz = Z;
    let xx = 0,
      yy = 0,
      zz = 0,
      xy = 0,
      xz = 0,
      yz = 0,
      R = 0,
      L = 0,
      la = 0,
      lb = 0,
      lc = 0;
    const A = c.A;
    A.fill(0);
    for (let a = 0; a < n; a++) {
      const i = id[a],
        m = K.m[i],
        x = K.c[i * 3] - X,
        y = K.c[i * 3 + 1] - Y,
        z = K.c[i * 3 + 2] - Z,
        k = K.k2[i] * m * 0.7,
        q = Math.sqrt(x * x + y * y + z * z) + K.r[i];
      if (q > R) R = q;
      xx += m * (y * y + z * z) + k;
      yy += m * (x * x + z * z) + k;
      zz += m * (x * x + y * y) + k;
      xy -= m * x * y;
      xz -= m * x * z;
      yz -= m * y * z;
      if (K.ex[i])
        for (let e = 0; e < 3; e++) {
          const w = K.ar[i * 3 + e];
          A[e * 4] += w;
          A[e * 4 + 1] += w * x;
          A[e * 4 + 2] += w * y;
          A[e * 4 + 3] += w * z;
        }
      if (K.lf[i]) {
        L += K.lf[i];
        la += K.lf[i] * x;
        lb += K.lf[i] * y;
        lc += K.lf[i] * z;
      }
    }
    for (let e = 0; e < 3; e++) if (A[e * 4] > 0) for (let k = 1; k < 4; k++) A[e * 4 + k] *= s / A[e * 4];
    c.L = L;
    c.la = L ? (la / L) * s : 0;
    c.lb = L ? (lb / L) * s : 0;
    c.lc = L ? (lc / L) * s : 0;
    const s5 = s ** 5,
      a1 = yy * zz - yz * yz,
      a2 = xz * yz - xy * zz,
      a3 = xy * yz - xz * yy,
      det = (xx * a1 + xy * a2 + xz * a3) * s5;
    c.m = M * s ** 3;
    c.i1 = a1 / det;
    c.i2 = (xx * zz - xz * xz) / det;
    c.i3 = (xx * yy - xy * xy) / det;
    c.i4 = a2 / det;
    c.i5 = a3 / det;
    c.i6 = (xy * xz - xx * yz) / det;
    c.R = R * s;
    c.chg = 0;
  };
  let cid = 1;
  /* pieces list[0..n) become one lump in frame T, q */
  const lump = (o, list, n, tx, ty, tz, a, b, c0, d, vx, vy, vz, wx, wy, wz) => {
    const K = o.K;
    if (n < 2 || (n < 4 && Br.C.length > MC * 0.6) || Br.C.length >= MC) {
      for (let k = 0; k < n; k++) loose(o, list[k], tx, ty, tz, a, b, c0, d, vx + rn(), vy, vz + rn(), 1.5);
      return null;
    }
    const c = {
      o,
      K,
      id: list.slice(0, n),
      n,
      k: cid++,
      a,
      b,
      c: c0,
      d,
      m: 0,
      vx,
      vy,
      vz,
      wx,
      wy,
      wz,
      t: 0,
      rest: 0,
      sh: 0,
      ct: 0,
      hx: 0,
      hy: 0,
      hz: 0,
      A: new Float64Array(12),
      pin: 0,
      chg: 0,
      brk: 0,
      air: o.air ? 1 : 0,
      pl: 0.05,
      nb: 0.25 + Math.random() * 0.5,
      fb: 0.07 + Math.random() * 0.12,
      /* no broken end is even: the air turns each section its own way */
      ta: rn() * 1.1,
      tb: rn() * 0.8,
      tc: rn() * 1.5,
    };
    for (let k = 0; k < n; k++) {
      o.st[c.id[k]] = 1;
      o.ow[c.id[k]] = c.k;
    }
    props(c);
    rot(c.lx * o.s, c.ly * o.s, c.lz * o.s, a, b, c0, d);
    c.x = tx + rx;
    c.y = ty + ry;
    c.z = tz + rz;
    o.hit = 1;
    Br.C.push(c);
    show(c);
    return c;
  };
  /* frame of a lump, for its pieces */
  let fx = 0,
    fy = 0,
    fz = 0;
  const frame = (c) => {
    const s = c.o.s;
    rot(c.lx * s, c.ly * s, c.lz * s, c.a, c.b, c.c, c.d);
    fx = c.x - rx;
    fy = c.y - ry;
    fz = c.z - rz;
  };
  const show = (c) => {
    frame(c);
    const D = c.o.D;
    for (let k = 0; k < c.n; k++) {
      const j = c.id[k] * 8;
      D[j] = fx;
      D[j + 1] = fy;
      D[j + 2] = fz;
      D[j + 3] = 1;
      D[j + 4] = c.a;
      D[j + 5] = c.b;
      D[j + 6] = c.c;
      D[j + 7] = c.d;
    }
    const o = c.o,
      e = (Math.hypot(c.x - o.cx, c.y - o.cy, c.z - o.cz) + c.R) ** 2;
    if (e > o.ext) o.ext = e;
    o.dirty = 1;
  };
  /* piece at place k of the lump comes off with the speed it had there */
  const shed = (c, k, f, up, w) => {
    const o = c.o,
      i = c.id[k],
      K = c.K;
    frame(c);
    rot((K.c[i * 3] - c.lx) * o.s, (K.c[i * 3 + 1] - c.ly) * o.s, (K.c[i * 3 + 2] - c.lz) * o.s, c.a, c.b, c.c, c.d);
    const vx = c.vx + c.wy * rz - c.wz * ry,
      vy = c.vy + c.wz * rx - c.wx * rz,
      vz = c.vz + c.wx * ry - c.wy * rx,
      s = up * 0.5;
    c.id[k] = c.id[--c.n];
    c.chg = 1;
    o.ow[i] = 0;
    for (let a = K.as[i]; a < K.as[i + 1]; a++) o.bh[K.al[a]] = 0;
    return loose(
      o,
      i,
      fx,
      fy,
      fz,
      c.a,
      c.b,
      c.c,
      c.d,
      vx * f + rn() * s,
      vy * f + Math.random() * up,
      vz * f + rn() * s,
      w,
    );
  };
  const seen = () => {
    if (++sN > 1e9) {
      sN = 1;
      mark.fill(0);
    }
    return sN;
  };
  let sN = 0;
  /* does it still hang together? Parts that do not become lumps of their own */
  const split = (c) => {
    const { o, K } = c,
      { as, al, ba, bb } = K,
      m = seen();
    let best = 0,
      from = 0;
    const parts = [];
    for (let k = 0; k < c.n; k++) {
      const s = c.id[k];
      if (mark[s] === m) continue;
      let a = 0,
        z = 0;
      que[z++] = s;
      mark[s] = m;
      while (a < z) {
        const i = que[a++];
        for (let q = as[i]; q < as[i + 1]; q++) {
          const e = al[q];
          if (o.bh[e] <= 0) continue;
          const j = ba[e] ^ bb[e] ^ i;
          if (o.ow[j] !== c.k || mark[j] === m) continue;
          mark[j] = m;
          que[z++] = j;
        }
      }
      if (z === c.n) return false;
      parts.push(que.slice(0, z));
      if (z > best) {
        best = z;
        from = parts.length - 1;
      }
    }
    frame(c);
    if (c.pin) {
      /* the part that still stands on the edge stays there, the others are free */
      let e = 1e9;
      parts.forEach((p, q) => {
        if (p.length < 2) return;
        for (const i of p) {
          rot(K.c[i * 3] * o.s, K.c[i * 3 + 1] * o.s, K.c[i * 3 + 2] * o.s, c.a, c.b, c.c, c.d);
          const l = (fx + rx - c.px) ** 2 + (fy + ry - c.py) ** 2 + (fz + rz - c.pz) ** 2;
          if (l < e) {
            e = l;
            from = q;
          }
        }
      });
      best = parts[from].length;
      if (e > (c.pr + 5) ** 2) {
        c.pin = 0;
        c.t = 0.3;
      }
    }
    const { a, b, c: cc, d } = c,
      tx = fx,
      ty = fy,
      tz = fz,
      ox = c.x,
      oy = c.y,
      oz = c.z,
      { vx, vy, vz, wx, wy, wz } = c;
    parts.forEach((p, q) => {
      if (q === from) {
        c.id.set(p);
        c.n = best;
        props(c);
        return;
      }
      /* speed of its own centre */
      let M = 0,
        X = 0,
        Y = 0,
        Z = 0;
      for (const i of p) {
        M += K.m[i];
        X += K.m[i] * K.c[i * 3];
        Y += K.m[i] * K.c[i * 3 + 1];
        Z += K.m[i] * K.c[i * 3 + 2];
      }
      rot((X / M) * o.s, (Y / M) * o.s, (Z / M) * o.s, a, b, cc, d);
      const dx = tx + rx - ox,
        dy = ty + ry - oy,
        dz = tz + rz - oz,
        j = 0.4;
      for (const i of p) o.ow[i] = 0;
      const e = lump(
        o,
        p,
        p.length,
        tx,
        ty,
        tz,
        a,
        b,
        cc,
        d,
        vx + wy * dz - wz * dy + rn() * j,
        vy + wz * dx - wx * dz,
        vz + wx * dy - wy * dx + rn() * j,
        wx + rn() * 0.12,
        wy + rn() * 0.12,
        wz + rn() * 0.12,
      );
      if (e) {
        e.sh = c.sh * 0.6;
        e.hurt = (c.hurt || 0) * 0.7;
        e.t = c.t;
        e.gr = c.gr;
        if (c.pdx !== undefined && c.t < 6) {
          e.pdx = c.pdx;
          e.pdz = c.pdz;
        }
        if (c.pin) {
          /* it goes the way it was leaning, a little ahead of the rest */
          e.wx += c.pdz * (0.1 + 0.2 * Math.random());
          e.wz -= c.pdx * (0.1 + 0.2 * Math.random());
          e.vx += c.pdx * (0.4 + Math.random());
          e.vz += c.pdz * (0.4 + Math.random());
          e.t = 0.2;
        }
      }
    });
    if (c.n < 2) {
      c.chg = 0;
      shed(c, 0, 1, 0, 1);
      c.dead = 1;
    }
    return true;
  };
  /* ---------- contacts of one lump ---------- */
  const NC = 72,
    kP = new Int32Array(NC),
    kX = new Float64Array(NC),
    kY = new Float64Array(NC),
    kZ = new Float64Array(NC),
    kA = new Float64Array(NC),
    kB = new Float64Array(NC),
    kC = new Float64Array(NC) /* normal */,
    kD = new Float64Array(NC) /* depth */,
    kM = new Float64Array(NC) /* most it can push */,
    kJ = new Float64Array(NC),
    kU = new Float64Array(NC),
    kV = new Float64Array(NC),
    kW = new Float64Array(NC),
    kK = new Float64Array(NC),
    kE = new Float64Array(NC) /* speed it came with */,
    kO = new Array(NC).fill(null),
    kI = new Int32Array(NC),
    lose = new Int32Array(NC);
  let nk = 0;
  const touch = (i, x, y, z, a, b, c, d, m, o = null, j = -1) => {
    let k = nk;
    if (k === NC) {
      /* full: the shallowest makes room */
      k = 0;
      for (let q = 1; q < NC; q++) if (kD[q] < kD[k]) k = q;
      if (kD[k] > d) return;
    } else nk++;
    kP[k] = i;
    kX[k] = x;
    kY[k] = y;
    kZ[k] = z;
    kA[k] = a;
    kB[k] = b;
    kC[k] = c;
    kD[k] = d;
    kM[k] = m;
    kO[k] = o;
    kI[k] = j;
    kJ[k] = 0;
  };
  const stepL = (c, dt) => {
    const { o, K, id } = c,
      s = o.s;
    c.t += dt;
    let { vx, vy, vz, wx, wy, wz } = c;
    const im = 1 / c.m;
    /* turn */
    {
      const w = Math.sqrt(wx * wx + wy * wy + wz * wz),
        mx = 90 / (c.R + 4);
      if (w > mx) {
        wx *= mx / w;
        wy *= mx / w;
        wz *= mx / w;
      }
    }
    const { a, b, c: cc, d } = c,
      r00 = 1 - 2 * (b * b + cc * cc),
      r01 = 2 * (a * b - cc * d),
      r02 = 2 * (a * cc + b * d),
      r10 = 2 * (a * b + cc * d),
      r11 = 1 - 2 * (a * a + cc * cc),
      r12 = 2 * (b * cc - a * d),
      r20 = 2 * (a * cc - b * d),
      r21 = 2 * (b * cc + a * d),
      r22 = 1 - 2 * (a * a + b * b);
    /* how it resists turning, in the world */
    const { i1, i2, i3, i4, i5, i6 } = c,
      t00 = r00 * i1 + r01 * i4 + r02 * i5,
      t01 = r00 * i4 + r01 * i2 + r02 * i6,
      t02 = r00 * i5 + r01 * i6 + r02 * i3,
      t10 = r10 * i1 + r11 * i4 + r12 * i5,
      t11 = r10 * i4 + r11 * i2 + r12 * i6,
      t12 = r10 * i5 + r11 * i6 + r12 * i3,
      t20 = r20 * i1 + r21 * i4 + r22 * i5,
      t21 = r20 * i4 + r21 * i2 + r22 * i6,
      t22 = r20 * i5 + r21 * i6 + r22 * i3,
      w00 = t00 * r00 + t01 * r01 + t02 * r02,
      w01 = t00 * r10 + t01 * r11 + t02 * r12,
      w02 = t00 * r20 + t01 * r21 + t02 * r22,
      w11 = t10 * r10 + t11 * r11 + t12 * r12,
      w12 = t10 * r20 + t11 * r21 + t12 * r22,
      w22 = t20 * r20 + t21 * r21 + t22 * r22;
    if (c.pin) {
      /* it still stands on its last edge: a hinge that gives way slowly at first */
      const px = c.x - c.px,
        py = c.y - c.py,
        pz = c.z - c.pz,
        q = clamp(c.t / c.pin, 0, 1),
        k = (0.04 + 0.96 * q * q) * GR * (c.kk || 1),
        /* torque of its weight about the edge over its inertia about the edge, taken along the axis it falls about */
        l2 = px * px + py * py + pz * pz,
        ax = pz,
        az = -px,
        l = Math.sqrt(ax * ax + az * az) || 1,
        ux = ax / l,
        uz = az / l,
        iw = 1 / Math.max(1e-12, ux * (w00 * ux + w02 * uz) + uz * (w02 * ux + w22 * uz)),
        al = (c.m * k * l) / (iw + c.m * l2);
      wx += ux * al * dt;
      wz += uz * al * dt;
      const f = Math.exp(-dt * (1 - q) * 2.5);
      wx *= f;
      wy *= f;
      wz *= f;
      vx = wy * pz - wz * py;
      vy = wz * px - wx * pz - 0.1 * (1 - q) - (c.sk || 0) * q;
      vz = wx * py - wy * px;
      c.py -= (0.1 * (1 - q) + (c.sk || 0) * q) * dt;
      c.tilt += Math.sqrt(wx * wx + wz * wz) * dt;
      if (Math.random() < dt * 9) {
        P0.set(c.px + rn() * c.pr, c.py, c.pz + rn() * c.pr);
        P1.set(c.pdx * 2, -1, c.pdz * 2);
        Gt.burst?.(KL[c.pk][5], P0, P1, 26, 2.5, { r: c.pr * 0.8 });
      }
      if (c.t < c.pin && Math.random() < dt * 3)
        say(c.pk > 1 ? 'tear' : 'crush', c.px, c.py, c.pz, 0.5, 0.5 + Math.random() * 0.25, 0.3);
      if (c.t > (c.gn || 0)) {
        /* the edge it turns on is crushed bit by bit */
        c.gn = c.t + 0.1 + Math.random() * 0.12;
        /* it settles into the hole: what it comes down on and its own lowest pieces grind each other to bits */
        if (c.sk > 0.3)
          for (let t = 0, m = 0; t < 60 && m < 5 && c.n > 12; t++) {
            const k = (Math.random() * c.n) | 0,
              i = id[k];
            rot((K.c[i * 3] - c.lx) * s, (K.c[i * 3 + 1] - c.ly) * s, (K.c[i * 3 + 2] - c.lz) * s, c.a, c.b, c.c, c.d);
            const X = c.x + rx,
              Y = c.y + ry,
              Z = c.z + rz;
            if (Y > c.py + 9 || !inside(o, X, Y - K.h[i * 3 + 1] * s * 0.8, Z)) continue;
            m++;
            const h = res.i,
              ax = c.pdx * 6 + (X - c.px) * 0.25,
              az = c.pdz * 6 + (Z - c.pz) * 0.25;
            if (Math.random() < 0.6) knock(o, h, 0.4 * K.m[h] * 900, K.m[i] * 9, ax, 2, az);
            const j = shed(c, k, 0.3, 2.5, 2);
            if (j < 0) continue;
            VX[j] += ax * 0.6;
            VZ[j] += az * 0.6;
            if (Math.random() < 0.6) {
              grit(o, i, SX[j], SY[j], SZ[j], ax, 2, az);
              gone(o, i);
              kill(j);
            }
          }
        for (let k = c.n, m = 0; k-- && m < 2 && c.n > 8;) {
          const i = id[k];
          if (Math.abs(K.c[i * 3 + 1] - c.ly) * s > c.R) continue;
          rot((K.c[i * 3] - c.lx) * s, (K.c[i * 3 + 1] - c.ly) * s, (K.c[i * 3 + 2] - c.lz) * s, c.a, c.b, c.c, c.d);
          if (
            (c.x + rx - c.px) ** 2 + (c.y + ry - c.py) ** 2 + (c.z + rz - c.pz) ** 2 >
              (c.pr + 0.6 + K.r[i] * s * 0.5) ** 2 ||
            Math.random() < 0.6
          )
            continue;
          const j = shed(c, k, 0.4, 2, 2);
          m++;
          if (j >= 0 && Math.random() < 0.6) {
            grit(o, i, SX[j], SY[j], SZ[j], c.pdx * 5, -1, c.pdz * 5);
            gone(o, i);
            kill(j);
          }
        }
      }
      if (c.pb >= 0 && o.st[c.pb]) {
        /* the edge gives under it: it drops a little and goes on leaning over the next one */
        c.pb = -1;
        c.py -= 0.35;
        c.y -= 0.35;
        c.wx *= 0.7;
        c.wz *= 0.7;
        G.onThud?.(P0.set(c.px, c.py, c.pz), 3, c.m * 0.02, c.pr);
      }
      if (c.tilt > c.pa || c.t > c.pin + 6) {
        c.pin = 0;
        c.t = 0.3;
        if (c.pb >= 0) bite(c, c.px, c.py, c.pz, c.pr * 0.5 + 0.8);
      }
    } else {
      vy -= GR * dt;
      /* a whole tower does not fall like a stone: floors, cables and air hold it back */
      if (K.fixed && c.R > 16 && vy < 0) vy += GR * dt * Math.min(1, (vy * vy) / 2100);
      const sp = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (sp > 3) {
        /* air: every side of it is pushed back by itself, at its own centre: broad things weathercock and tumble */
        const A = c.A,
          bx = r00 * vx + r10 * vy + r20 * vz,
          by = r01 * vx + r11 * vy + r21 * vz,
          bz = r02 * vx + r12 * vy + r22 * vz,
          q = 0.6 * sp * s * s,
          lim = (c.m * 60) / sp; /* never more than about 6 g */
        let X = 0,
          Y = 0,
          Z = 0,
          tx = 0,
          ty = 0,
          tz = 0;
        for (let e = 0; e < 3; e++) {
          const u = e === 0 ? bx : e === 1 ? by : bz,
            /* a wing bites hard at small angles */ f = c.air && e < 2 ? 4.2 / (1 + (3.2 * Math.abs(u)) / sp) : 0.55,
            F = -Math.min(q * A[e * 4] * f, lim) * u,
            px = A[e * 4 + 1],
            py = A[e * 4 + 2],
            pz = A[e * 4 + 3];
          if (e === 0) {
            X += F;
            ty += pz * F;
            tz -= py * F;
          } else if (e === 1) {
            Y += F;
            tx -= pz * F;
            tz += px * F;
          } else {
            Z += F;
            tx += py * F;
            ty -= px * F;
          }
        }
        if (c.L && c.air && o.v0) {
          /* what is left of the wing goes on lifting */
          const F = c.L * o.w0 * clamp((bz * Math.abs(bz)) / (-o.v0 * o.v0), 0, 1.5);
          Y += F;
          tx -= c.lc * F;
          tz += c.la * F;
        }
        const h = dt * im;
        vx += (r00 * X + r01 * Y + r02 * Z) * h;
        vy += (r10 * X + r11 * Y + r12 * Z) * h;
        vz += (r20 * X + r21 * Y + r22 * Z) * h;
        const ux = (r00 * tx + r01 * ty + r02 * tz) * dt,
          uy = (r10 * tx + r11 * ty + r12 * tz) * dt,
          uz = (r20 * tx + r21 * ty + r22 * tz) * dt;
        wx += w00 * ux + w01 * uy + w02 * uz;
        wy += w01 * ux + w11 * uy + w12 * uz;
        wz += w02 * ux + w12 * uy + w22 * uz;
        if (c.air) {
          const g = dt * Math.min(1.5, sp / 70);
          wx += (r00 * c.ta + r01 * c.tb + r02 * c.tc) * g;
          wy += (r10 * c.ta + r11 * c.tb + r12 * c.tc) * g;
          wz += (r20 * c.ta + r21 * c.tb + r22 * c.tc) * g;
        }
        const f = Math.exp(-dt * (c.air ? 0.55 : 0.08) * Math.min(2, sp / 60));
        wx *= f;
        wy *= f;
        wz *= f;
      }
    }
    c.x += vx * dt;
    c.y += vy * dt;
    c.z += vz * dt;
    {
      const h = dt * 0.5;
      let na = a + h * (wx * d + wy * cc - wz * b),
        nb = b + h * (wy * d + wz * a - wx * cc),
        nc = cc + h * (wz * d + wx * b - wy * a),
        nd = d - h * (wx * a + wy * b + wz * cc);
      const l = 1 / Math.sqrt(na * na + nb * nb + nc * nc + nd * nd);
      c.a = na * l;
      c.b = nb * l;
      c.c = nc * l;
      c.d = nd * l;
    }
    /* ---------- who touches what ---------- */
    nk = 0;
    const sp = Math.sqrt(vx * vx + vy * vy + vz * vz) + Math.sqrt(wx * wx + wy * wy + wz * wz) * c.R * 0.6,
      /* on the mountain the ground is higher */ hill =
        typeof Vs !== 'undefined' && Vs.on?.(c.x, c.z) ? Vs.h(c.x, c.z) + c.R * 0.8 + 20 : 0,
      low = c.y - c.R < Math.max(hill, GY + 26),
      free = c.t > 0.45 && !c.pin;
    let mate = null;
    if (free && !c.air) {
      /* the stump it came from, or anything else that stands here */
      for (const q of Br.L)
        if (!q.air && (q.cx - c.x) ** 2 + (q.cy - c.y) ** 2 + (q.cz - c.z) ** 2 < (q.cr + c.R) ** 2) mate = q;
    }
    let wet = 0,
      nm = 0,
      nk0 = 0,
      mX = 0,
      mY = 0,
      mZ = 0;
    for (let k = 0; k < c.n; k++) {
      const i = id[k],
        q = i * 3,
        x = (K.c[q] - c.lx) * s,
        y = (K.c[q + 1] - c.ly) * s,
        z = (K.c[q + 2] - c.lz) * s,
        hy = (Math.abs(r10) * K.h[q] + Math.abs(r11) * K.h[q + 1] + Math.abs(r12) * K.h[q + 2]) * s,
        Y = c.y + r10 * x + r11 * y + r12 * z;
      const X = c.x + r00 * x + r01 * y + r02 * z,
        Z = c.z + r20 * x + r21 * y + r22 * z,
        turn = (k + fr) % 6 === 0;
      if (low && Y - hy < Math.max(hill, GY + 14)) {
        const g = floor(X, Z);
        if (fw) {
          if (Y < 0) wet++;
        } else if (Y - hy < g) {
          const e0 = i * 24,
            Jm = KL[K.kd[i]][2] * Math.min(K.ca[i], 6) * s * s * dt * 0.6;
          let p1 = -1,
            d1 = 0,
            p2 = -1,
            d2 = 0;
          for (let e = 0; e < 8; e++) {
            const u = K.pt[e0 + e * 3] * s + x,
              v = K.pt[e0 + e * 3 + 1] * s + y,
              w = K.pt[e0 + e * 3 + 2] * s + z,
              pen = g - (c.y + r10 * u + r11 * v + r12 * w);
            if (pen > d1) {
              d2 = d1;
              p2 = p1;
              d1 = pen;
              p1 = e;
            } else if (pen > d2) {
              d2 = pen;
              p2 = e;
            }
          }
          for (let f = 0; f < 2; f++) {
            const e = f ? p2 : p1;
            if (e < 0) continue;
            const u = K.pt[e0 + e * 3] * s + x,
              v = K.pt[e0 + e * 3 + 1] * s + y,
              w = K.pt[e0 + e * 3 + 2] * s + z;
            touch(
              i,
              r00 * u + r01 * v + r02 * w,
              r10 * u + r11 * v + r12 * w,
              r20 * u + r21 * v + r22 * w,
              0,
              1,
              0,
              f ? d2 : d1,
              Jm,
            );
          }
        }
      }
      if (sp < 2 || !turn || c.pin) continue;
      if (mate) {
        const h = inside(mate, X, Y, Z) || inside(mate, X, Y - hy * 0.7, Z);
        if (h) {
          const j = res.i;
          if (mate === o && c.R > 16 && K.fixed) {
            /* it comes down on its own stump: both are ground up where they meet, storey after storey, and that is what holds it back */
            nm++;
            mX += X - c.x;
            mY += Y - c.y;
            mZ += Z - c.z;
            if (nk0++ < 26) {
              const dx = X - o.cx,
                dz = Z - o.cz,
                l = Math.hypot(dx, dz) || 1,
                e = 4 + Math.min(14, sp * 0.22);
              if (o.st[j] === 0 && Math.random() < 0.75) knock(o, j, 9e9, c.m * 0.01, (dx / l) * e + rn() * 4, 1 + rn() * 4 - sp * 0.12, (dz / l) * e + rn() * 4);
              if (Y < c.y && Math.random() < 0.4 && nl < NC) lose[nl++] = i;
            }
            continue;
          }
          touch(
            i,
            X - c.x,
            Y - hy * 0.5 - c.y,
            Z - c.z,
            res.nx * 0.6,
            res.ny * 0.6 + 0.55,
            res.nz * 0.6,
            0.25,
            /* looked at every sixth time, so six times as hard */
            6 *
              Math.min(KL[K.kd[i]][2] * Math.min(K.ca[i], 6), KL[mate.K.kd[j]][2] * Math.min(mate.K.ca[j], 6)) *
              s *
              s *
              dt *
              0.6,
            mate,
            j,
          );
        }
      }
      if (Y - hy < 640 && c.t > 0.2) {
        /* a house that has been touched before is no longer one of the city's, but one that breaks room by room: it is just as much in the way */
        let h = City.hit(X, Y - hy * 0.6, Z);
        if (!h && Bd.L.length) {
          const w = Bd.where(X, Y - hy * 0.6, Z);
          if (w) {
            BH.b[4] = w.B.y0 + w.B.ys[((w.c / (w.B.nx * w.B.nz)) | 0) + 1];
            h = BH;
          }
        }
        if (h) {
          /* many tons in one piece: that is not one room, that is a corner of the house */
          if (sp > 7 && c.m > 3e4 && G.t - (c.bt ?? -9) > 0.1) {
            c.bt = G.t;
            const l = Math.hypot(vx, vy, vz) || 1;
            Bd.blast(P0.set(X, Y, Z).clone(), clamp(4 + c.R * 0.3, 5, 14), 7 + sp * 0.45, V3(vx / l, vy / l, vz / l));
          }
          const mm = sp > 6 ? Bd.poke?.(P0.set(X, Y, Z), P1.set(vx, vy, vz), sp, 1.7, c.m > 8e4 ? 1 : 0) || 0 : 0;
          if (h.b[4] - Y < 3 && vy < 0 && !mm)
            touch(
              i,
              X - c.x,
              Y - hy - c.y,
              Z - c.z,
              0,
              1,
              0,
              0.2,
              6 * KL[K.kd[i]][2] * Math.min(K.ca[i], 6) * s * s * dt * 0.6,
            );
          else {
            const f = mm ? Math.min(0.06, mm / (mm + c.m)) : 0.05;
            vx *= 1 - f;
            vy *= 1 - f * 0.6;
            vz *= 1 - f;
          }
          /* and the wall takes this piece off */
          if (sp > 12 && nl < NC) lose[nl++] = i;
        }
      }
    }
    if (nm) {
      c.lm = c.t;
      c.rs = 1;
      c.nm = nm;
      c.mx = mX / nm;
      c.my = mY / nm;
      c.mz = mZ / nm;
    }
    if (c.rs > 0.05) {
      /* what the crushed storeys take: more than half of its weight, and all of what is above some thirty metres a second. Between two storeys it goes on */
      c.rs *= Math.exp(-dt * 3.2);
      nm = c.nm;
      mX = c.mx * nm;
      mY = c.my * nm;
      mZ = c.mz * nm;
      const v = Math.max(0, -vy),
        J = c.m * dt * c.rs * (GR * Math.min(0.95, 0.6 + nm * 0.03) + Math.max(0, v - 24) * 1.5) * (vy < 0 ? 1 : 0),
        x = mX / nm,
        z = mZ / nm,
        /* off its middle it is tipped further by that */
        tx = -z * J * 0.8,
        tz = x * J * 0.8;
      vy += J * im;
      wx += w00 * tx + w02 * tz;
      wy += (w01 * tx + w12 * tz) * 0.3;
      wz += w02 * tx + w22 * tz;
      if (G.t - (c.mt || -9) > 0.16) {
        c.mt = G.t;
        P0.set(c.x + x, c.y + mY / nm, c.z + z);
        Br.dust(P0.x, P0.y, P0.z, 3 + Math.min(9, nm * 0.6), 2);
        if (K.fixed && c.R > 9) {
          /* the air between the storeys is pressed out, and what reaches the street rolls away over it */
          Bd.dust?.(P0.x, P0.y, P0.z, clamp(nm * 0.4, 2, 7), 9);
          if (v > 5) Ash.skirt(c.x + x, c.z + z, 10 + c.R * 0.35, clamp(2 + c.R * 0.06, 2, 8), 9 + v * 0.3);
        }
        say('crush', P0.x, P0.y, P0.z, clamp(0.3 + nm * 0.05, 0.3, 1), 0.45 + Math.random() * 0.25, 0.12);
        Bl.shake = Math.max(Bl.shake || 0, clamp(130 / (P0.distanceTo(G.cam.position) + 90), 0, 0.6));
      }
    }
    if (wet) {
      const f = wet / c.n;
      if (!c.wet) {
        c.wet = 1;
        if (vy < -4)
          for (let k = 0; k < 4; k++)
            (splash(c.x + rn() * c.R, c.z + rn() * c.R, Math.min(6, c.R * 0.3)), (sT.sp = -9));
      }
      const k = Math.exp(-dt * 2.2 * f);
      vx *= k;
      vz *= k;
      wx *= k;
      wy *= k;
      wz *= k;
      vy = vy < -5 ? vy * k : vy + dt * 7 * f;
      c.sh = Math.max(c.sh, Math.abs(sp) * f * 4);
      c.uw = (c.uw || 0) + dt * f;
      if (c.y < -c.R - 2) c.dead = 1;
    }
    /* ---------- they push back, no harder than they can bear ---------- */
    let hard = 0,
      jx = 0,
      jy = 0,
      jz = 0;
    if (nk) {
      for (let k = 0; k < nk; k++) {
        const x = kX[k],
          y = kY[k],
          z = kZ[k],
          nl = 1 / Math.sqrt(kA[k] ** 2 + kB[k] ** 2 + kC[k] ** 2),
          na = (kA[k] *= nl),
          nb = (kB[k] *= nl),
          nc = (kC[k] *= nl),
          tx = y * nc - z * nb,
          ty = z * na - x * nc,
          tz = x * nb - y * na,
          u = (kU[k] = w00 * tx + w01 * ty + w02 * tz),
          v = (kV[k] = w01 * tx + w11 * ty + w12 * tz),
          w = (kW[k] = w02 * tx + w12 * ty + w22 * tz);
        kK[k] = 1 / (im + tx * u + ty * v + tz * w);
        kE[k] = -((vx + wy * z - wz * y) * na + (vy + wz * x - wx * z) * nb + (vz + wx * y - wy * x) * nc);
        if (kE[k] > hard) hard = kE[k];
      }
      const bvx = vx,
        bvy = vy,
        bvz = vz;
      for (let it = 0; it < 5; it++)
        for (let k = 0; k < nk; k++) {
          const x = kX[k],
            y = kY[k],
            z = kZ[k],
            na = kA[k],
            nb = kB[k],
            nc = kC[k];
          let ux = vx + wy * z - wz * y,
            uy = vy + wz * x - wx * z,
            uz = vz + wx * y - wy * x;
          const vn = ux * na + uy * nb + uz * nc,
            bias = kD[k] > 0.06 && hard < 4 ? Math.min((kD[k] - 0.06) * 5, 1.2) : 0,
            old = kJ[k],
            J = (kJ[k] = clamp(old + (bias - vn) * kK[k], 0, kM[k])),
            dj = J - old;
          vx += na * dj * im;
          vy += nb * dj * im;
          vz += nc * dj * im;
          wx += kU[k] * dj;
          wy += kV[k] * dj;
          wz += kW[k] * dj;
          /* rubbing */
          ux -= vn * na;
          uy -= vn * nb;
          uz -= vn * nc;
          const tl = Math.sqrt(ux * ux + uy * uy + uz * uz);
          if (tl > 0.01) {
            const jt = Math.min(J * 0.12, (tl * kK[k]) / nk),
              fx = (-ux / tl) * jt,
              fy = (-uy / tl) * jt,
              fz = (-uz / tl) * jt,
              tx = y * fz - z * fy,
              ty = z * fx - x * fz,
              tz = x * fy - y * fx;
            vx += fx * im;
            vy += fy * im;
            vz += fz * im;
            wx += w00 * tx + w01 * ty + w02 * tz;
            wy += w01 * tx + w11 * ty + w12 * tz;
            wz += w02 * tx + w12 * ty + w22 * tz;
          }
        }
      const g = Math.sqrt((vx - bvx) ** 2 + (vy - bvy) ** 2 + (vz - bvz) ** 2) / dt;
      if (g > c.sh) {
        c.sh += (g - c.sh) * Math.min(1, dt * 22);
      }
      let J = 0;
      for (let k = 0; k < nk; k++) {
        const w = kJ[k] + 1e-9;
        J += w;
        jx += kX[k] * w;
        jy += kY[k] * w;
        jz += kZ[k] * w;
        /* pushed deeper than it can stand */
        if (kJ[k] > kM[k] * 0.98 && kE[k] > 2.5 && nl < NC) {
          const h = Math.min(K.r[kP[k]] * s, 2.4);
          if (kD[k] > 0.12 + h * 0.3 || kO[k]) lose[nl++] = kP[k];
          /* work done on what it struck: the force it could bear over the depth of a piece */
          if (kO[k] && kE[k] > 3 && kO[k].st[kI[k]] === 0)
            knock(
              kO[k],
              kI[k],
              Math.min((kM[k] / (6 * dt)) * h * 0.8, 0.5 * c.m * kE[k] ** 2),
              Math.min(c.m, K.m[kP[k]] * 12),
              vx,
              vy,
              vz,
            );
        }
      }
      c.hx = jx / J;
      c.hy = jy / J;
      c.hz = jz / J;
      if (!c.gr) c.gr = c.t;
      if (hard > 4) {
        const X = c.x + c.hx,
          Y = c.y + c.hy,
          Z = c.z + c.hz,
          e = clamp(Math.cbrt(c.m * hard * hard) / 340, 0, 1.2);
        if (e > 0.06) say(KL[K.kd[id[0]]][8], X, Y, Z, e, 0.55 + Math.random() * 0.4, 0.1);
        if (e > 0.2 && !(c.ct > c.t)) {
          c.ct = c.t + 0.2;
          G.onThud?.(P0.set(X, Y, Z), hard, c.m * 0.1, clamp(c.R * 0.25, 2, 9));
          Br.dust(X, Y + 1, Z, 3 + c.R * 0.3, 2);
          if (K.fixed && c.R > 6) Bd.dust?.(X, Y, Z, clamp(c.R * 0.3, 3, 9), 6 + hard * 0.4);
          if (K.fixed && c.R > 12 && Y < GY + 30) Ash.skirt(X, Z, c.R * 0.6, clamp(c.R * 0.25, 4, 14), 8 + hard * 0.5);
          Bl.shake = Math.max(
            Bl.shake || 0,
            clamp((c.m * hard * 2.4e-7 * 260) / (P0.distanceTo(G.cam.position) + 60), 0, 0.7),
          );
          Br.ev?.('land', P0, hard, o, kP[0]);
          if (hard > 9 && c.m > 3e4 && pits-- > 0) {
            /* it breaks the street, and a bridge that it comes down on */
            if (typeof Gd !== 'undefined' && Gd.crater && Y < GY + 4)
              Gd.crater(
                P0.set(X, GY + 0.5, Z),
                clamp(c.R * 0.22, 1.2, 5),
                clamp(hard * 0.022, 0.2, 0.9),
                P1.set(vx * 0.2, 0, vz * 0.2),
              );
            if (typeof St !== 'undefined' && St.near)
              St.near(X, Z, c.R * 0.5, (q) =>
                St.hit(q, V3(X, Y, Z), clamp(c.R * 0.25, 1.2, 4), V3(vx, -hard, vz), 0.6),
              );
          }
        }
      }
      const f = Math.exp(-dt * (0.5 + Math.min(3, nk * 0.1)));
      wx *= f;
      wy *= f;
      wz *= f;
      if (hard < 1.5) {
        vx *= f;
        vz *= f;
      }
    }
    c.sh *= Math.exp(-dt * 9);
    c.vx = vx;
    c.vy = vy;
    c.vz = vz;
    c.wx = wx;
    c.wy = wy;
    c.wz = wz;
    /* ---------- what that does to it ---------- */
    for (let k = 0; k < nl; k++) {
      const i = lose[k];
      if (o.ow[i] !== c.k || c.n < 2) continue;
      let q = 0;
      while (q < c.n && id[q] !== i) q++;
      if (q === c.n) continue;
      const v = Math.min(hard || sp * 0.3, 40),
        j = shed(c, q, 0.35 + Math.random() * 0.4, v * 0.22, v * 0.5);
      /* the fastest go to crumbs at once */
      if (j >= 0 && Math.random() < 0.34 && v > KL[K.kd[i]][4] * (0.8 + Math.random() * 1.2)) {
        grit(o, i, SX[j], SY[j], SZ[j], c.vx * 0.5, 2 + v * 0.12, c.vz * 0.5);
        pile(SX[j], SZ[j], K.vol[i] * s ** 3 * 0.55, K.r[i] * s);
        gone(o, i);
        kill(j);
      }
    }
    nl = 0;
    if (c.sh > 14 && c.t > c.brk) {
      c.brk = c.t + 0.045;
      crack(c);
    } else if (c.air && !c.pin && c.t > c.brk) {
      c.brk = c.t + 0.1 + Math.random() * 0.14;
      strain(c, sp);
      if (c.hurt) c.hurt *= 0.93;
    }
    /* a part of a building breaks up on its way down, stage by stage */
    if (!c.air && K.fixed && !c.dead) {
      const v = Math.sqrt(vx * vx + vy * vy + vz * vz) + Math.sqrt(wx * wx + wy * wy + wz * wz) * c.R;
      /* nothing breaks because it is in the air: only where it strikes, and a long thing that has tipped over bends under its own weight */
      const met = nk > 0 || c.sh > 1.5;
      if (met) c.lm = c.t;
      const rec = c.t - (c.lm ?? -9) < 0.5,
        big = c.R > 14;
      if (v > 1.2 && c.t > c.pl) {
        c.pl = c.t + (rec || !big ? 0.09 + Math.random() * 0.16 : 0.45 + Math.random() * 0.5);
        peel(c, rec ? Math.min(4, 1 + ((c.n / 60) | 0)) : 1);
      }
      if (c.pin ? c.tilt > c.fb : c.t > c.nb && v > 2) {
        c.fb = c.tilt + (big ? 0.3 + Math.random() * 0.4 : 0.12 + Math.random() * 0.2);
        const up = Math.abs(r11);
        if (!big || rec || c.pin || (c.R > 38 && up < 0.93)) {
          c.nb = c.t + (big ? (rec ? 0.9 + 1.1 * Math.random() : 2.2 + 2.6 * Math.random()) * clamp(c.R / 60, 0.7, 1.6) : (0.3 + 0.6 * Math.random()) * clamp(c.R / 9, 0.7, 1.8));
          if (c.n > 9) bend(c);
        } else c.nb = c.t + 0.15;
      }
    }
    if (c.chg) {
      if (c.n < 2) {
        if (c.n) shed(c, 0, 1, 0, 1);
        c.dead = 1;
      } else if (!split(c)) props(c);
      if (c.dead) return;
    }
    /* does it lie still? */
    const v2 = c.vx * c.vx + c.vy * c.vy + c.vz * c.vz;
    if (nk && v2 < 0.35 && (c.wx ** 2 + c.wy ** 2 + c.wz ** 2) * c.R * c.R < 0.5) c.rest += dt;
    else if (nk && c.gr && c.t - c.gr > 12) c.rest += dt;
    else c.rest = 0;
    show(c);
    if (c.rest > 0.45) {
      for (let k = 0; k < c.n; k++) {
        const i = id[k];
        o.st[i] = 3;
        rot(K.c[i * 3] * s, K.c[i * 3 + 1] * s, K.c[i * 3 + 2] * s, c.a, c.b, c.c, c.d);
        if (fy + ry < GY + 12) pile(fx + rx, fz + rz, K.vol[i] * s ** 3 * 0.8, K.r[i] * s);
        /* what found a hold high up comes down when that goes */
        if (fy + ry > GY + 5) hung.push(o, i, fx + rx, fy + ry - K.r[i] * s * 0.6, fz + rz);
      }
      Br.ev?.('rest', P0.set(c.x, c.y, c.z), 0, o, id[0]);
      c.dead = 1;
    }
  };
  let nl = 0;
  /* a jolt runs through it: joints that are weak for the size of the thing let go, near the place that was struck first */
  const crack = (c) => {
    const { o, K, id } = c,
      { as, al, ba, bb, bA, bw, bc, kd, mA } = K,
      s = o.s,
      L = Math.pow(12 / (c.R + 3), 0.6);
    let any = 0;
    rot(c.hx, c.hy, c.hz, -c.a, -c.b, -c.c, c.d);
    const X = rx / s + c.lx,
      Y = ry / s + c.ly,
      Z = rz / s + c.lz,
      R = 1 / ((c.R / s) * 0.9 + 1);
    for (let k = 0; k < c.n; k++) {
      const i = id[k];
      for (let q = as[i]; q < as[i + 1]; q++) {
        const e = al[q],
          j = ba[e] ^ bb[e] ^ i;
        if (j < i || o.bh[e] <= 0) continue;
        const f = Math.exp(-Math.sqrt((bc[e * 3] - X) ** 2 + (bc[e * 3 + 1] - Y) ** 2 + (bc[e * 3 + 2] - Z) ** 2) * R),
          th = Math.min(KL[kd[i]][3], KL[kd[j]][3]) * L * bw[e] * clamp(bA[e] / mA, 0.5, 1.6) * 1.15,
          u = (c.sh * (0.35 + 1.1 * f)) / th;
        if (u < 0.6) continue;
        o.bh[e] -= u > 1 ? 1 : (u - 0.6) * 0.8;
        if (o.bh[e] <= 0) any = c.chg = 1;
      }
    }
    if (any) c.sh *= 0.55;
  };
  /* flying sideways or tumbling at speed, the air takes it apart: a whole section opens where two big parts meet */
  const strain = (c, sp) => {
    const { o, K, id } = c,
      w2 = c.wx ** 2 + c.wy ** 2 + c.wz ** 2;
    if (c.n < 4) return;
    rot(c.vx, c.vy, c.vz, -c.a, -c.b, -c.c, c.d);
    const q = (Math.sqrt(rx * rx + ry * ry) / 80) * (sp / 90) + w2 * c.R * 0.0035 + (c.hurt || 0);
    if (q < 0.15) return;
    /* the weakest of a few joints, preferably one across the length of hull or wing */
    let e0 = -1,
      best = 9;
    for (let k = 0; k < 7; k++) {
      const i = id[(Math.random() * c.n) | 0],
        a = K.as[i] + ((Math.random() * (K.as[i + 1] - K.as[i])) | 0),
        e = K.al[a];
      if (e === undefined || o.bh[e] <= 0) continue;
      const v = K.bw[e] + (Math.abs(K.bn[e * 3 + 1]) > 0.6 ? 0.6 : 0) - 0.2 * (1 - o.bh[e]);
      if (v < best) {
        best = v;
        e0 = e;
      }
    }
    if (e0 < 0) return;
    const X = K.bc[e0 * 3],
      Y = K.bc[e0 * 3 + 1],
      Z = K.bc[e0 * 3 + 2],
      nx = K.bn[e0 * 3],
      ny = K.bn[e0 * 3 + 1],
      nz = K.bn[e0 * 3 + 2],
      W = (K.o.sec || 7) ** 2;
    for (let k = 0; k < c.n; k++) {
      const i = id[k];
      for (let a = K.as[i]; a < K.as[i + 1]; a++) {
        const e = K.al[a],
          j = K.ba[e] ^ K.bb[e] ^ i;
        if (j < i || o.bh[e] <= 0) continue;
        const dx = K.bc[e * 3] - X,
          dy = K.bc[e * 3 + 1] - Y,
          dz = K.bc[e * 3 + 2] - Z,
          d = Math.abs(dx * nx + dy * ny + dz * nz);
        if (d > 0.9 || dx * dx + dy * dy + dz * dz > W) continue;
        o.bh[e] -= ((q * 1.5) / (0.35 + K.bw[e])) * (1 - d * 0.6) * (0.5 + Math.random());
        if (o.bh[e] <= 0) c.chg = 1;
      }
    }
  };
  /* a building in the air has nothing to hold it together: it opens across its length at the weakest place near the middle, the joint
     crumbles, and both parts go on by themselves. axis: how it lies, u: where along it */
  const bend = (c) => {
    const { o, K, id } = c,
      s = o.s;
    let lo0 = 1e9,
      lo1 = 1e9,
      lo2 = 1e9,
      hi0 = -1e9,
      hi1 = -1e9,
      hi2 = -1e9;
    for (let k = 0; k < c.n; k++) {
      const q = id[k] * 3,
        C = K.c;
      if (C[q] < lo0) lo0 = C[q];
      if (C[q] > hi0) hi0 = C[q];
      if (C[q + 1] < lo1) lo1 = C[q + 1];
      if (C[q + 1] > hi1) hi1 = C[q + 1];
      if (C[q + 2] < lo2) lo2 = C[q + 2];
      if (C[q + 2] > hi2) hi2 = C[q + 2];
    }
    const e0 = hi0 - lo0,
      e1 = (hi1 - lo1) * 1.15,
      e2 = hi2 - lo2;
    let x = e0 > e1 && e0 > e2 ? 0 : e1 > e2 ? 1 : 2;
    if (Math.random() < 0.2) x = (x + 1 + ((Math.random() * 2) | 0)) % 3;
    const L = x === 0 ? e0 : x === 1 ? hi1 - lo1 : e2,
      A = x === 0 ? lo0 : x === 1 ? lo1 : lo2;
    if (L * s < 2) return 0;
    /* the plane is never quite level, nor even */
    const t1 = rn() * 0.7,
      t2 = rn() * 0.7,
      a1 = (x + 1) % 3,
      a2 = (x + 2) % 3,
      p1 = Math.random() * 6,
      side = (i, u) => {
        const q = i * 3,
          v = K.c[q + a1] - (a1 === 0 ? c.lx : a1 === 1 ? c.ly : c.lz),
          w = K.c[q + a2] - (a2 === 0 ? c.lx : a2 === 1 ? c.ly : c.lz);
        return K.c[q + x] - u - v * t1 - w * t2 - Math.sin(v * 0.7 + p1) * 0.9 - Math.sin(w * 0.9 + p1 * 2) * 0.7;
      };
    let best = 1e18,
      at = 0;
    for (let t = 0; t < 4; t++) {
      const u = A + L * (0.24 + 0.52 * Math.random());
      let w = 0,
        m = 0;
      for (let k = 0; k < c.n; k += c.n > 160 ? 3 : 1) {
        const i = id[k];
        const si = side(i, u);
        if (si > 0) m++;
        for (let q = K.as[i]; q < K.as[i + 1]; q++) {
          const e = K.al[q],
            j = K.ba[e] ^ K.bb[e] ^ i;
          if (j > i && o.bh[e] > 0 && si > 0 !== side(j, u) > 0) w += K.bA[e] * K.bw[e] * o.bh[e];
        }
      }
      if (m && w < best) {
        best = w;
        at = u;
      }
    }
    if (best > 1e17) return 0;
    const rag = [];
    let X = 0,
      Y = 0,
      Z = 0,
      n = 0;
    for (let k = 0; k < c.n; k++) {
      const i = id[k],
        si = side(i, at) > 0;
      let cut = 0;
      for (let q = K.as[i]; q < K.as[i + 1]; q++) {
        const e = K.al[q],
          j = K.ba[e] ^ K.bb[e] ^ i;
        if (o.bh[e] <= 0 || side(j, at) > 0 === si) continue;
        cut = 1;
        o.bh[e] = 0;
        o.hu[i] = o.hu[j] = 1;
        if (Math.random() < 0.5) Bu.torn(o, e, Math.random() < 0.5 ? i : j);
        X += K.bc[e * 3];
        Y += K.bc[e * 3 + 1];
        Z += K.bc[e * 3 + 2];
        n++;
      }
      if (cut && Math.random() < 0.34) rag.push(i);
    }
    if (!n) return 0;
    c.chg = 1;
    /* the seam itself falls apart */
    for (const i of rag) {
      if (c.n < 4 || o.ow[i] !== c.k) continue;
      let k = 0;
      while (k < c.n && id[k] !== i) k++;
      if (k === c.n) continue;
      const j = shed(c, k, 0.95, 1.6, 2.5);
      if (j >= 0 && Math.random() < 0.5) {
        grit(o, i, SX[j], SY[j], SZ[j], c.vx, c.vy, c.vz, 1);
        gone(o, i);
        kill(j);
      }
    }
    frame(c);
    rot((X / n) * s, (Y / n) * s, (Z / n) * s, c.a, c.b, c.c, c.d);
    X = fx + rx;
    Y = fy + ry;
    Z = fz + rz;
    Br.dust(X, Y, Z, 1.5 + Math.min(6, c.R * 0.25), 1);
    say(KL[K.kd[id[0]]][8], X, Y, Z, clamp(c.R * 0.05, 0.2, 0.9), 0.6 + Math.random() * 0.4, 0.12);
    return 1;
  };
  /* bits come off its skin all the time it moves */
  const peel = (c, m) => {
    const { o, K, id } = c;
    for (let t = 0; t < m && c.n > 6; t++) {
      const k = (Math.random() * c.n) | 0,
        i = id[k];
      let b = 0;
      for (let q = K.as[i]; q < K.as[i + 1]; q++) if (o.bh[K.al[q]] > 0) b++;
      /* what hangs on by few joints goes first */
      if (b > 5 && Math.random() < 0.75) continue;
      shed(c, k, 0.9, 1, 3);
    }
  };
  /* crumble the pieces of a lump round a point */
  const bite = (c, x, y, z, r) => {
    const { o, K } = c;
    for (let k = c.n; k-- && c.n > 3;) {
      const i = c.id[k];
      rot((K.c[i * 3] - c.lx) * o.s, (K.c[i * 3 + 1] - c.ly) * o.s, (K.c[i * 3 + 2] - c.lz) * o.s, c.a, c.b, c.c, c.d);
      if ((c.x + rx - x) ** 2 + (c.y + ry - y) ** 2 + (c.z + rz - z) ** 2 < (r + K.r[i] * o.s * 0.4) ** 2)
        shed(c, k, 0.7, 1.5, 2);
    }
  };
  /* ================= blows ================= */
  /* pieces of o (standing, or of lump c) within r of a point come off, joints further out crack. k: how hard */
  let lastM = 0; /* what the last blow tore out */
  const blow = (o, c, x, y, z, r, vx, vy, vz, k, by = -1) => {
    const K = o.K,
      s = o.s,
      { n, h, as, al, ba, bb, bc, bw, kd } = K;
    let tx = o.x,
      ty = o.y,
      tz = o.z,
      a = o.qx,
      b = o.qy,
      cc = o.qz,
      d = o.qw;
    if (c) {
      frame(c);
      tx = fx;
      ty = fy;
      tz = fz;
      a = c.a;
      b = c.b;
      cc = c.c;
      d = c.d;
    }
    rot(x - tx, y - ty, z - tz, -a, -b, -cc, d);
    const X = rx / s,
      Y = ry / s,
      Z = rz / s,
      R = r / s,
      sp = Math.sqrt(vx * vx + vy * vy + vz * vz),
      far = R * (1 + 1.7 * Math.min(1.6, k)) + 0.8;
    let got = 0,
      M = 0,
      nT = 0;
    o.hit = 1;
    /* joints first */
    for (let i = 0; i < n; i++) {
      if (c ? o.ow[i] !== c.k : o.st[i] !== 0) continue;
      const q = i * 3,
        dx = Math.max(0, Math.abs(K.c[q] - X) - h[q] * 0.8),
        dy = Math.max(0, Math.abs(K.c[q + 1] - Y) - h[q + 1] * 0.8),
        dz = Math.max(0, Math.abs(K.c[q + 2] - Z) - h[q + 2] * 0.8),
        l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (l > far) continue;
      for (let e0 = as[i]; e0 < as[i + 1]; e0++) {
        const e = al[e0],
          j = ba[e] ^ bb[e] ^ i;
        if (o.bh[e] <= 0) continue;
        const g = Math.sqrt((bc[e * 3] - X) ** 2 + (bc[e * 3 + 1] - Y) ** 2 + (bc[e * 3 + 2] - Z) ** 2),
          /* brittle things crack far, tough ones only near */ tf = KL[kd[i]][3] > 70 ? 0.6 : 1;
        if (g < R * 0.95) {
          /* a few hold: the torn part leaves in handfuls, not as single stones */
          if (bw[e] < 1.32 || g < R * 0.5) o.bh[e] = 0;
          else o.bh[e] = Math.min(o.bh[e], 0.4);
        } else {
          const u = 1 - (g - R) / Math.max(0.1, far - R);
          if (u > 0) o.bh[e] -= ((k * u * u * tf) / bw[e]) * clamp(0.25 + sp / 90, 0.3, 1.3) * 0.75;
        }
        if (o.bh[e] <= 0) {
          o.bh[e] = 0;
          o.hu[i] = o.hu[j] = 1;
          if (c) c.chg = 1;
        }
      }
      if (l < R) ids[nT++] = i;
    }
    /* then what lies within: all its joints to the outside go */
    const m = seen();
    for (let t = 0; t < nT; t++) mark[ids[t]] = m;
    for (let t = 0; t < nT; t++) {
      const i = ids[t];
      M += K.m[i];
      for (let e0 = as[i]; e0 < as[i + 1]; e0++) {
        const e = al[e0],
          j = ba[e] ^ bb[e] ^ i;
        if (mark[j] !== m) {
          o.bh[e] = 0;
          o.hu[j] = 1;
        }
      }
    }
    const list = ids.slice(0, nT),
      /* a fast heavy blow: what lies in its way goes to pieces at once */
      fast = sp > 26 && k > 0.5,
      ix = sp > 0.1 ? vx / sp : 0,
      iy = sp > 0.1 ? vy / sp : 0,
      iz = sp > 0.1 ? vz / sp : 0;
    lastM = M * s ** 3;
    /* a wide house: only what stands near a blow is asked whether it still holds */
    if (K.o.span && !c && nT) {
      o.hz ??= [];
      if (o.hz.length < 240) o.hz.push(X, Z);
    }
    for (let t = 0; t < nT; t++) {
      /* rods, pipes and splinters stick out of what is left all round */
      const i = ids[t];
      for (let e0 = as[i]; e0 < as[i + 1]; e0++) {
        const e = al[e0],
          j = ba[e] ^ bb[e] ^ i;
        if (o.st[j] < 2 && mark[j] !== m && (!c || o.ow[j] === c.k)) Bu.torn(o, e, j, vx, vy, vz);
      }
    }
    for (const s0 of list) {
      if (mark[s0] !== m) continue;
      if (fast) {
        const l = Math.hypot(
            Math.max(0, Math.abs(K.c[s0 * 3] - X) - h[s0 * 3] * 0.5),
            Math.max(0, Math.abs(K.c[s0 * 3 + 1] - Y) - h[s0 * 3 + 1] * 0.5),
            Math.max(0, Math.abs(K.c[s0 * 3 + 2] - Z) - h[s0 * 3 + 2] * 0.5),
          ),
          vol = K.vol[s0] * s ** 3,
          tough = KL[kd[s0]][3] > 70 ? 0.55 : 1;
        if (Math.random() < (l < R * 0.6 || K.r[s0] * s > 4 ? 0.94 : 0.5) * tough) {
          mark[s0] = 0;
          const n = clamp(14 + vol * 12 + K.r[s0] * 7, 18, 135);
          Bu.chips(o, s0, n, tx, ty, tz, a, b, cc, d, ix, iy, iz, sp * (0.55 + 0.4 * Math.random()), 0.42);
          if (c) {
            let w = 0;
            while (c.id[w] !== s0) w++;
            c.id[w] = c.id[--c.n];
            o.ow[s0] = 0;
            c.chg = 1;
          }
          gone(o, s0);
          if (got++ < 9) {
            rot(K.c[s0 * 3] * s, K.c[s0 * 3 + 1] * s, K.c[s0 * 3 + 2] * s, a, b, cc, d);
            P0.set(tx + rx, ty + ry, tz + rz);
            P1.set(vx * 0.45, vy * 0.45, vz * 0.45);
            Gt.burst?.(KL[kd[s0]][5], P0, P1, clamp(16 + vol * 12, 16, 110), 4 + sp * 0.13, { r: K.r[s0] * s, s: 0.8 });
          }
          continue;
        }
        /* the others lose a corner or two */
        if (K.r[s0] * s > 0.7)
          Bu.chips(o, s0, clamp(5 + vol * 3, 5, 24), tx, ty, tz, a, b, cc, d, ix, iy, iz, sp * 0.6, 0.5);
      }
      /* one handful */
      let u = 0,
        z0 = 0,
        near = 1e9,
        mm = 0;
      que[z0++] = s0;
      mark[s0] = 0;
      while (u < z0) {
        const i = que[u++],
          l = Math.hypot(K.c[i * 3] - X, K.c[i * 3 + 1] - Y, K.c[i * 3 + 2] - Z);
        mm += K.m[i];
        if (l < near) near = l;
        for (let e0 = as[i]; e0 < as[i + 1]; e0++) {
          const e = al[e0],
            j = ba[e] ^ bb[e] ^ i;
          if (o.bh[e] <= 0 || mark[j] !== m || z0 > (fast ? 1 : 5)) continue;
          mark[j] = 0;
          que[z0++] = j;
        }
      }
      const f =
          (0.22 + 0.62 * clamp(1 - near / (R + 0.5), 0, 1)) *
          (0.7 + Math.random() * 0.5) *
          clamp(3e4 / (mm * s ** 3 + 3e4) + 0.25, 0.25, 1),
        i = que[0],
        j = sp * 0.13;
      /* outwards a little, from the middle of the blow */
      rot(K.c[i * 3] - X, K.c[i * 3 + 1] - Y, K.c[i * 3 + 2] - Z, a, b, cc, d);
      const l = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1,
        g = sp * 0.12,
        ux = (rx / l) * g + rn() * j,
        uy = (ry / l) * g + rn() * j,
        uz = (rz / l) * g + rn() * j;
      let bx = 0,
        by2 = 0,
        bz = 0;
      if (c) {
        rot((K.c[i * 3] - c.lx) * s, (K.c[i * 3 + 1] - c.ly) * s, (K.c[i * 3 + 2] - c.lz) * s, a, b, cc, d);
        bx = c.vx + c.wy * rz - c.wz * ry;
        by2 = c.vy + c.wz * rx - c.wx * rz;
        bz = c.vz + c.wx * ry - c.wy * rx;
        for (let q = 0; q < z0; q++) {
          let w = 0;
          while (c.id[w] !== que[q]) w++;
          c.id[w] = c.id[--c.n];
          o.ow[que[q]] = 0;
          c.chg = 1;
        }
      }
      /* v is the speed of what struck; a standing thing is at rest, a flying one takes part of the difference */
      const px = c ? bx + (vx - bx) * f : vx * f,
        py = c ? by2 + (vy - by2) * f : vy * f,
        pz = c ? bz + (vz - bz) * f : vz * f;
      if (z0 > 1)
        lump(o, que.slice(0, z0), z0, tx, ty, tz, a, b, cc, d, px + ux, py + uy, pz + uz, rn() * 2, rn() * 2, rn() * 2);
      else loose(o, i, tx, ty, tz, a, b, cc, d, px + ux, py + uy, pz + uz, 2 + sp * 0.08);
      got++;
    }
    if (!c) {
      o.chk = Math.max(o.chk, 1);
      o.wx = x;
      o.wy = y;
      o.wz = z;
      o.jx = vx;
      o.jy = vy;
      o.jz = vz;
      o.jm = Math.max(o.jm || 0, M);
      /* the first moment is felt all through it */
      if (nT) {
        P0.set(x, y, z);
        P1.set(vx * 0.3, vy * 0.3 + 1, vz * 0.3);
        const q = KL[kd[list[0]]];
        Gt.burst?.(q[5], P0, P1, clamp(40 * r * r, 30, 700), 3 + sp * 0.14, { r: r * 1.4 });
        if (by < 0 || r > 1.4) say(q[8], x, y, z, clamp(0.25 + r * 0.16, 0.2, 1.2), 0.8 + Math.random() * 0.4, 0.07);
      }
    }
    if (nT) {
      Br.ev?.('hit', P0.set(x, y, z), P1.set(vx, vy, vz), o, list[0]);
      Gu.scare?.(o, x, y, z, r, vx, vy, vz);
    }
    return nT;
  };
  /* something heavy strikes piece i of a thing that stands: E joules go into its joints, and if they are not enough it stays */
  const knock = (o, i, E, mh, vx, vy, vz) => {
    const K = o.K,
      { as, al, ba, bb, bA, bw, kd } = K;
    let left = E,
      any = 0,
      held = 0;
    o.hit = 1;
    for (let q = as[i]; q < as[i + 1] && left > 0; q++) {
      const e = al[q],
        j = ba[e] ^ bb[e] ^ i;
      if (o.bh[e] <= 0) continue;
      const need = bA[e] * o.s * o.s * Math.min(TG[kd[i]], TG[kd[j]]) * (0.5 + bw[e]);
      const u = Math.min(o.bh[e], (E / Math.max(1, as[i + 1] - as[i]) / need) * (0.6 + Math.random() * 1.6));
      o.bh[e] -= u;
      left -= u * need;
      if (o.bh[e] <= 1e-3) {
        o.bh[e] = 0;
        o.hu[i] = o.hu[j] = 1;
        any = 1;
      }
    }
    if (!any) return;
    for (let q = as[i]; q < as[i + 1]; q++) if (o.bh[al[q]] > 0 && !o.st[ba[al[q]] ^ bb[al[q]] ^ i]) held = 1;
    if (!held && !K.fix[i]) {
      const f = mh / (mh + K.m[i] * o.s ** 3);
      loose(
        o,
        i,
        o.x,
        o.y,
        o.z,
        o.qx,
        o.qy,
        o.qz,
        o.qw,
        vx * f * 0.6 + rn(),
        Math.max(vy * f * 0.6, -4),
        vz * f * 0.6 + rn(),
        1.5,
      );
      Br.ev?.('hit', P0.set(o.cx, o.cy, o.cz), 0, o, i);
    }
    o.chk = Math.max(o.chk, 1);
  };
  /* a blow at world point p: pieces inside r go with part of v, joints around weaken. Returns how many pieces came off */
  Br.hit = (o, p, r, v, k = 1) => {
    let t = 0;
    if (!o.air) t = blow(o, null, p.x, p.y, p.z, r, v.x, v.y, v.z, k);
    for (let q = Br.C.length; q--;) {
      const c = Br.C[q];
      if (c.o === o && !c.dead && (c.x - p.x) ** 2 + (c.y - p.y) ** 2 + (c.z - p.z) ** 2 < (c.R + r) ** 2) {
        t += blow(o, c, p.x, p.y, p.z, r, v.x, v.y, v.z, k);
        if (c.chg && c.n > 1 && !split(c)) props(c);
        else if (c.n < 2) c.chg = 1;
      }
    }
    /* what lies there is thrown up again */
    for (let i = 0; i < o.K.n; i++) {
      if (o.st[i] !== 3) continue;
      const j = i * 8,
        D = o.D;
      rot(o.K.c[i * 3] * o.s, o.K.c[i * 3 + 1] * o.s, o.K.c[i * 3 + 2] * o.s, D[j + 4], D[j + 5], D[j + 6], D[j + 7]);
      if ((D[j] + rx - p.x) ** 2 + (D[j + 1] + ry - p.y) ** 2 + (D[j + 2] + rz - p.z) ** 2 > r * r) continue;
      loose(
        o,
        i,
        D[j],
        D[j + 1],
        D[j + 2],
        D[j + 4],
        D[j + 5],
        D[j + 6],
        D[j + 7],
        v.x * 0.3 + rn() * 4,
        Math.abs(v.y) * 0.2 + Math.random() * 5,
        v.z * 0.3 + rn() * 4,
        3,
      );
      t++;
    }
    if (o.K.o.span) o.bay = Math.min(4, (o.bay || 0) + t * 0.05);
    return t;
  };
  const unjoin = (o, i) => {
    const { as, al, ba, bb } = o.K;
    for (let q = as[i]; q < as[i + 1]; q++) {
      const e = al[q];
      if (o.bh[e] <= 0) continue;
      o.bh[e] = 0;
      o.hu[ba[e] ^ bb[e] ^ i] = 1;
    }
    o.hit = 1;
    o.chk = Math.max(o.chk, 1);
  };
  /* piece i of a thing that stands bursts where it is: n chunks go the way (ux, uy, uz) at sp m/s */
  Br.shatter = (o, i, ux, uy, uz, sp, n, cone = 0.6, big = 1) => {
    if (o.st[i] || o.air) return 0;
    unjoin(o, i);
    /* twice as many since 24.45 */
    n *= 2;
    /* a part of it only drops where it was */
    if (n > 20)
      Bu.chips(
        o,
        i,
        (n *= 0.62) * 0.6,
        o.x,
        o.y,
        o.z,
        o.qx,
        o.qy,
        o.qz,
        o.qw,
        ux,
        uy * 0.3,
        uz,
        Math.min(sp, 5),
        1,
        0,
        0,
        0,
        big,
      );
    Bu.chips(o, i, n, o.x, o.y, o.z, o.qx, o.qy, o.qz, o.qw, ux, uy, uz, sp, cone, 0, 0, 0, big);
    gone(o, i);
    return 1;
  };
  /* or it is thrown out whole, w: how fast it tumbles */
  Br.fling = (o, i, vx, vy, vz, w = 2) => {
    if (o.st[i] || o.air) return 0;
    unjoin(o, i);
    loose(o, i, o.x, o.y, o.z, o.qx, o.qy, o.qz, o.qw, vx, vy, vz, w);
    return 1;
  };
  /* the aircraft goes on through it: one blow after the other along its way, each a little later and weaker, until it is spent or out */
  Br.bore = (o, p, v, r, M) => {
    const sp = v.length();
    if (sp < 25 || BQ.length > 5) return;
    BQ.push({
      o,
      x: p.x,
      y: p.y,
      z: p.z,
      ux: v.x / sp,
      uy: v.y / sp,
      uz: v.z / sp,
      v0: sp,
      v: sp,
      r,
      M,
      m: 0,
      s: 0,
      n: 0,
      em: 0,
      in: 1,
    });
  };
  const bore = (dt) => {
    for (let q = BQ.length; q--;) {
      const b = BQ[q];
      b.s += b.v * dt;
      let g = 0;
      while (b.n * 2.3 < b.s && g++ < 5) {
        b.n++;
        const d = b.n * 2.3,
          x = b.x + b.ux * d,
          y = b.y + b.uy * d,
          z = b.z + b.uz * d,
          r = b.r * (0.62 + 0.38 * (b.v / b.v0)) * (0.85 + 0.3 * Math.random()),
          /* a house of several models: it goes on in the next one */
          nx = b.em > 1 && b.o.K.o.span ? Br.at(x, y, z)?.o : null;
        if (nx && nx !== b.o && nx.K.o.span) b.o = nx;
        const k = b.o.air
          ? 0
          : blow(
              b.o,
              null,
              x + rn() * 1.4,
              y + rn() * 1.4,
              z + rn() * 1.4,
              r,
              b.ux * b.v,
              b.uy * b.v,
              b.uz * b.v,
              0.75,
              1,
            );
        if (k) {
          /* most of what is in the way is thrown aside or ground up, only part of it is carried along */
          b.m += lastM * 0.22;
          b.v = b.v0 * (b.M / (b.M + b.m));
          b.em = 0;
          b.in = 1;
        } else b.em++;
        if (y < GY - 2 || b.v < 22 || b.em > 14 || b.n > 80) {
          BQ.splice(q, 1);
          break;
        }
      }
    }
  };
  /* something went off */
  Br.blast = (p, r, k = 1) => {
    for (const o of [...Br.near(p.x, p.z, r)]) {
      const d = Math.max(0, Math.hypot(o.cx - p.x, o.cy - p.y, o.cz - p.z) - o.cr);
      if (d > r) continue;
      P1.set(o.cx - p.x, Math.max(0, o.cy - p.y) * 0.5 + 6, o.cz - p.z)
        .normalize()
        .multiplyScalar(34);
      Br.hit(o, V3(p.x, p.y, p.z), r * 0.4, V3(P1.x, P1.y, P1.z), k);
    }
  };
  /* piece i is not part of this one (wheels that are up, say) */
  Br.hide = (o, i) => gone(o, i);
  /* the whole thing is in the air: one lump with all joints alive */
  Br.free = (o, v, w) => {
    o.air = 1;
    let n = 0,
      s = 0;
    for (let i = 0; i < o.K.n; i++)
      if (!o.st[i]) {
        ids[n++] = i;
        s += o.K.m[i];
      }
    o.w0 = s * o.s ** 3 * GR;
    o.v0 = Math.max(40, v.length());
    return lump(
      o,
      ids.slice(0, n),
      n,
      o.x,
      o.y,
      o.z,
      o.qx,
      o.qy,
      o.qz,
      o.qw,
      v.x,
      v.y,
      v.z,
      w?.x || 0,
      w?.y || 0,
      w?.z || 0,
    );
  };
  /* torn open at p: k 1 a wing tip, 3 cut in two */
  Br.tear = (o, p, k = 1) => {
    let b = null,
      e = 1e9;
    for (const c of Br.C)
      if (c.o === o && !c.dead) {
        const d = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) - c.R;
        if (d < e) {
          e = d;
          b = c;
        }
      }
    if (!b) return 0;
    P1.set(b.vx, b.vy, b.vz);
    const t = blow(
      o,
      b,
      p.x,
      p.y,
      p.z,
      0.7 + k * 0.9,
      P1.x + rn() * 12 * k,
      P1.y + rn() * 12 * k,
      P1.z + rn() * 12 * k,
      0.5 + k * 0.4,
    );
    if (b.chg && b.n > 1 && !split(b)) props(b);
    return t;
  };
  /* the joints across the plane z = at (in its own axes) go, k: how many of them, rag: how far the tear wanders (m).
     The parts lie as they lay */
  Br.cut = (o, at, k = 1, rag = 0) => {
    const { nb, ba, bb, c } = o.K,
      p = Math.random() * 6.3,
      side = (i) =>
        c[i * 3 + 2] - at - rag * (Math.sin(c[i * 3] * 1.1 + p) + Math.sin(c[i * 3 + 1] * 1.5 + p * 2)) * 0.5;
    for (let e = 0; e < nb; e++) {
      if (o.bh[e] <= 0 || side(ba[e]) * side(bb[e]) > 0) continue;
      o.bh[e] = Math.random() < k ? 0 : o.bh[e] * 0.35;
      o.hu[ba[e]] = o.hu[bb[e]] = 1;
    }
    for (const q of Br.C) if (q.o === o) q.chg = 1;
    if (!o.air) o.chk = Math.max(o.chk, 1);
  };
  /* piece i hangs on nothing any more */
  Br.cutOff = (o, i) => {
    for (let q = o.K.as[i]; q < o.K.as[i + 1]; q++) o.bh[o.K.al[q]] = 0;
    for (const q of Br.C) if (q.o === o) q.chg = 1;
    if (!o.air) o.chk = Math.max(o.chk, 1);
  };
  /* ================= does it still stand? ================= */
  const check = (o) => {
    const K = o.K,
      { n, as, al, ba, bb, fix } = K,
      m = seen();
    let a = 0,
      z = 0;
    for (let i = 0; i < n; i++)
      if (fix[i] && !o.st[i]) {
        mark[i] = m;
        que[z++] = i;
      }
    while (a < z) {
      const i = que[a++];
      for (let q = as[i]; q < as[i + 1]; q++) {
        const e = al[q],
          j = ba[e] ^ bb[e] ^ i;
        if (o.bh[e] <= 0 || o.st[j] || mark[j] === m) continue;
        mark[j] = m;
        que[z++] = j;
      }
    }
    /* cut off: it goes as it is, with a push from the blow */
    let cut = 0;
    for (let s = 0; s < n; s++) {
      if (o.st[s] || mark[s] === m) continue;
      let u = 0,
        w = 0,
        M = 0;
      que[w++] = s;
      mark[s] = m;
      while (u < w) {
        const i = que[u++];
        M += K.m[i];
        for (let q = as[i]; q < as[i + 1]; q++) {
          const e = al[q],
            j = ba[e] ^ bb[e] ^ i;
          if (o.bh[e] <= 0 || o.st[j] || mark[j] === m) continue;
          mark[j] = m;
          que[w++] = j;
        }
      }
      cut++;
      const f = 0.32 * clamp((o.jm || 0) / (M + (o.jm || 1)), 0.01, 0.8),
        c = lump(
          o,
          que.slice(0, w),
          w,
          o.x,
          o.y,
          o.z,
          o.qx,
          o.qy,
          o.qz,
          o.qw,
          (o.jx || 0) * f,
          (o.jy || 0) * f * 0.5,
          (o.jz || 0) * f,
          0,
          0,
          0,
        );
      if (c) {
        /* struck off its centre it turns as well */
        const x = o.wx - c.x,
          y = o.wy - c.y,
          z0 = o.wz - c.z,
          q = 1.4 / (c.R * c.R * 0.4 + 1);
        c.wx = clamp((y * c.vz - z0 * c.vy) * q, -1.5, 1.5);
        c.wy = clamp((z0 * c.vx - x * c.vz) * q, -1.5, 1.5);
        c.wz = clamp((x * c.vy - y * c.vx) * q, -1.5, 1.5);
        if (K.fixed && c.R > 16) {
          /* the part above the wound leans the way the blow went and goes over that way, slowly at first: the taller, the slower */
          const l = Math.hypot(o.jx || 0, o.jz || 0),
            d = l > 1 ? 0 : Math.random() * 6.283,
            ux = l > 1 ? o.jx / l : Math.cos(d),
            uz = l > 1 ? o.jz / l : Math.sin(d),
            om = (l > 1 ? 0.11 : 0.05) * (0.7 + 0.6 * Math.random()) * clamp(60 / c.R, 0.45, 1.6);
          c.wx = uz * om;
          c.wz = -ux * om;
          c.wy *= 0.3;
          c.vx = clamp(c.vx, -4, 4);
          c.vz = clamp(c.vz, -4, 4);
          c.nb = 1.6 + Math.random();
        }
        Br.ev?.('fall', P0.set(c.x, c.y, c.z), c.m, o, c.id[0]);
      }
    }
    o.jm = 0;
    if (!K.fixed) return cut;
    /* and is what holds still enough? */
    let s0 = null;
    if (K.o.span) {
      if (!K.sg0) {
        sweep(K, new Uint8Array(n), new Float32Array(K.nb).fill(1));
        K.sg0 = sg.slice(0, n);
      }
      s0 = K.sg0;
    }
    const no = sweep(K, o.st, o.bh);
    let b = -1,
      /* a frame of many bays finds other ways for its load */
      u = K.o.span ? 2.4 : 1;
    for (let k = 0; k < no; k++) {
      const i = ord[k];
      if (!fix[i] && sg[i] > u) {
        /* what looked overloaded while the house was whole is only drawn that way; far from the blows nothing gives */
        if (s0 && (sg[i] < s0[i] * 1.7 + 1 || !close(o, K.c[i * 3], K.c[i * 3 + 2]))) continue;
        u = sg[i];
        b = i;
      }
    }
    o.ut = u;
    /* the harder it was struck, the more bays follow; what hangs on nothing always does */
    if (K.o.span && b >= 0 && u < 40) {
      if (!(o.bay >= 1)) b = -1;
      else o.bay--;
    }
    if (b >= 0) {
      give(o, b, u);
      cut++;
    }
    return cut;
  };
  const close = (o, x, z) => {
    const L = o.hz;
    if (L) for (let k = 0; k < L.length; k += 2) if ((L[k] - x) ** 2 + (L[k + 1] - z) ** 2 < 400) return true;
    return false;
  };
  /* the part beyond piece b is too heavy for the joints it has left: they open on the far side and it leans over the near edge */
  const give = (o, b, u) => {
    const K = o.K,
      { as, al, ba, bb, bc, bn, bA, c: C, m: Km } = K,
      m = seen(),
      cut = [];
    let a = 0,
      z = 0,
      M = 0,
      X = 0,
      Y = 0,
      Z = 0;
    que[z++] = b;
    mark[b] = m;
    while (a < z) {
      const i = que[a++];
      M += Km[i];
      X += Km[i] * C[i * 3];
      Y += Km[i] * C[i * 3 + 1];
      Z += Km[i] * C[i * 3 + 2];
      for (let q = as[i]; q < as[i + 1]; q++) {
        const e = al[q],
          j = ba[e] ^ bb[e] ^ i;
        if (o.bh[e] <= 0 || o.st[j]) continue;
        if (rk[j] > rk[b] || K.fix[j]) {
          cut.push(e, i, j);
          continue;
        }
        if (mark[j] === m) continue;
        /* a wide low house does not lose its whole roof at once: only the bays round the weak one go */
        if (
          K.o.span &&
          Math.hypot(C[j * 3] - C[b * 3], C[j * 3 + 2] - C[b * 3 + 2]) > K.o.span * (0.75 + 0.5 * h01(j))
        ) {
          o.bh[e] = 0;
          o.hu[i] = o.hu[j] = 1;
          continue;
        }
        mark[j] = m;
        que[z++] = j;
      }
    }
    const list = que.slice(0, z);
    X /= M;
    Y /= M;
    Z /= M;
    /* middle and mean direction of what it still stands on */
    let A = 0,
      sx = 0,
      sy = 0,
      sz = 0,
      nx = 0,
      ny = 0,
      nz = 0;
    for (let k = 0; k < cut.length; k += 3) {
      const e = cut[k],
        w = bA[e],
        g = ba[e] === cut[k + 1] ? -w : w;
      A += w;
      sx += bc[e * 3] * w;
      sy += bc[e * 3 + 1] * w;
      sz += bc[e * 3 + 2] * w;
      nx += bn[e * 3] * g;
      ny += bn[e * 3 + 1] * g;
      nz += bn[e * 3 + 2] * g;
    }
    if (!A) A = 1;
    sx /= A;
    sy /= A;
    sz /= A;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    let dx = X - sx,
      dz = Z - sz,
      l = Math.hypot(dx, dz);
    if (l < 0.25) {
      /* evenly cut: it goes the way it was pushed */
      rot(o.jx || rn(), 0, o.jz || rn(), -o.qx, -o.qy, -o.qz, o.qw);
      dx += rx * 0.05;
      dz += rz * 0.05;
      l = Math.hypot(dx, dz) || 1;
    }
    dx /= l;
    dz /= l;
    /* the edge it turns on: outermost in this direction for a level cut, lowest for an upright one */
    const gx = dx * ny,
      gy = -(dx * nx + dz * nz),
      gz = dz * ny;
    let far = -1e9,
      lo = 1e9;
    for (let k = 0; k < cut.length; k += 3) {
      const e = cut[k] * 3,
        q = bc[e] * gx + bc[e + 1] * gy + bc[e + 2] * gz;
      if (q > far) far = q;
      if (q < lo) lo = q;
    }
    let px = 0,
      py = 0,
      pz = 0,
      w = 0,
      pb = -1,
      pw = 0,
      pr = 0;
    for (let k = 0; k < cut.length; k += 3) {
      const e = cut[k] * 3,
        q = bc[e] * gx + bc[e + 1] * gy + bc[e + 2] * gz;
      if (q < far - (far - lo) * 0.3 - 0.05) continue;
      const v = bA[cut[k]];
      px += bc[e] * v;
      py += bc[e + 1] * v;
      pz += bc[e + 2] * v;
      w += v;
      if (v > pw) {
        pw = v;
        pb = cut[k + 2];
      }
    }
    if (w) {
      px /= w;
      py /= w;
      pz /= w;
      for (let k = 0; k < cut.length; k += 3) {
        const e = cut[k] * 3;
        if (bc[e] * gx + bc[e + 1] * gy + bc[e + 2] * gz >= far - (far - lo) * 0.3 - 0.05)
          pr = Math.max(pr, Math.hypot(bc[e] - px, bc[e + 2] - pz));
      }
    } else {
      px = sx;
      py = sy;
      pz = sz;
    }
    /* its weight has to lie beyond the edge, or it would not fall */
    const hh = Math.hypot(X - px, Y - py, Z - pz),
      over = (X - px) * dx + (Z - pz) * dz,
      need = 0.05 * hh;
    if (over < need) {
      px += dx * (over - need);
      pz += dz * (over - need);
    }
    for (let k = 0; k < cut.length; k += 3) {
      o.bh[cut[k]] = 0;
      o.hu[cut[k + 1]] = o.hu[cut[k + 2]] = 1;
    }
    for (const i of list) o.hu[i] = 1;
    const c = lump(o, list, z, o.x, o.y, o.z, o.qx, o.qy, o.qz, o.qw, 0, 0, 0, 0, 0, 0);
    if (!c) return;
    rot(px * o.s, py * o.s, pz * o.s, o.qx, o.qy, o.qz, o.qw);
    c.px = o.x + rx;
    c.py = o.y + ry;
    c.pz = o.z + rz;
    c.pb = pb;
    c.pr = clamp(pr * o.s, 0.5, 6);
    c.pk = K.kd[pb >= 0 ? pb : list[0]];
    rot(dx, 0, dz, o.qx, o.qy, o.qz, o.qw);
    c.pdx = rx;
    c.pdz = rz;
    c.tilt = 0;
    /* what stands on almost nothing settles at once, and tall things are given a hand, or they would hang there for seconds */
    c.sk = clamp((u - 1.3) * 0.55, 0, 5.5) * clamp(c.R / 14, 0.3, 1);
    c.kk = clamp(Math.sqrt((hh * o.s) / 16), 1, 3.4);
    /* tall things lean a long way before the last edge crumbles, squat ones slide off early */
    c.pa =
      clamp(0.3 + (0.5 * hh * o.s) / (c.pr * 3 + 4), 0.4, 1.05) * (0.85 + Math.random() * 0.3) +
      (Math.abs(ny) < 0.5 ? 0.4 : 0);
    /* the more it is asked to carry, the sooner it goes */
    c.pin = clamp(1.5 / u, 0.16, 1.1) * (0.6 + Math.min(1, c.R / 14)) + 0.05;
    say(c.pk > 1 ? 'tear' : 'crunch', c.px, c.py, c.pz, 0.9, 0.55, 0.05);
    P0.set(c.px, c.py, c.pz);
    P1.set(rx * 2, 0, rz * 2);
    Gt.burst?.(KL[c.pk][5], P0, P1, 160, 4, { r: c.pr });
    Br.dust(c.px, c.py, c.pz, 2 + c.pr, 2);
    Br.ev?.('crack', P0, u, o, b);
    Gu.scare?.(o, c.px, c.py, c.pz, 0.5, 0, 0, 0);
  };
  /* ================= every frame ================= */
  let thud = 0,
    pits = 0;
  Br.step = (dt) => {
    if (!(dt > 0)) return;
    fr++;
    thud = 6;
    pits = 2;
    const n = Math.min(4, Math.ceil(dt / (G.phys > 9 && Br.C.length > 30 ? 0.034 : 0.0205))),
      h = dt / n;
    for (let q = 0; q < n; q++) {
      const Tq = performance.now();
      for (const o of Br.L)
        if (o.chk > 0 && (o.chk -= h * 9) <= 0) {
          o.chk = 0;
          /* one thing after the other */
          if (check(o)) o.chk = 1 + Math.random();
        }
      const T0 = performance.now();
      if (BQ.length) bore(h);
      const T1 = performance.now();
      if (nS) stepS(h);
      const T2 = performance.now();
      Br.tt ??= { ck: 0, bo: 0, s: 0, l: 0, at: 0, n: 0 };
      Br.tt.ck += T0 - Tq;
      Br.tt.bo += T1 - T0;
      Br.tt.s += T2 - T1;
      Br.tt.n++;
      if (Br.C.length) {
        for (let k = 0, m = Br.C.length; k < m; k++) if (!Br.C[k].dead) stepL(Br.C[k], h);
        let k = 0;
        for (const c of Br.C)
          if (!c.dead) Br.C[k++] = c;
          else if (c.wet)
            for (let j = 0; j < c.n; j++) if (c.o.ow[c.id[j]] === c.k && c.o.st[c.id[j]] === 1) gone(c.o, c.id[j]);
        Br.C.length = k;
      }
      Br.tt.l += performance.now() - T2;
    }
    if (hung.length) hang();
    Br.n = nS;
    Bu.step(dt);
  };
  Br.fin = () => ({ S: nS, C: Br.C.length, SX, SY, SZ, VX, VY, VZ });
  /* ================= what it looks like ================= */
  const VCOM = 'varying vec3 vP,vN;',
    /* corner of a piece in the world: where the model stands, or where this piece has got to */
    PV = `attribute vec4 aN,aC;attribute vec2 aI;uniform highp sampler2D tB;uniform vec4 uO,uQ;
vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
bool piece(out vec3 p,out vec3 n,out float mv){int k=int(aI.x+.5)*2;ivec2 c=ivec2(k&127,k>>7);vec4 t=texelFetch(tB,c,0),q=uQ;vec3 o=uO.xyz;mv=0.;if(t.w>.5){o=t.xyz;q=texelFetch(tB,c+ivec2(1,0),0);mv=1.;}p=o+rq(position*uO.w,q);n=rq(aN.xyz,q);return t.w<1.5;}
`,
    VO = 'varying vec3 vC,vL,vM;varying float vA;flat varying vec4 vK;\n',
    /* the same for a model whose corners are packed: place in its box and number of the piece in four times sixteen bits */
    PVQ = PV.replace(
      'attribute vec2 aI;',
      'attribute vec4 aP;uniform vec3 uBo,uBs;\n#define aI vec2(floor(aP.w*65535.+.5),0.)\n#define position (uBo+aP.xyz*uBs)\n',
    );
  /* sun, with the shadow of the city beyond its own foot, the shadow round the aircraft, and its own */
  const SUN = `uniform vec4 uRb;uniform sampler2D tSs;uniform mat4 uSs;uniform float uSk;
float sunB(vec3 p,vec3 n){if(uSunC.g<1e-6)return 0.;float s=1.;vec3 q=p;
 if(uRb.z>0.){vec2 d=normalize(uSun.xz),r=p.xz-uRb.xy;float b=dot(r,d),k=b*b-dot(r,r)+uRb.z*uRb.z;if(k>0.){float t=max(sqrt(k)-b,0.);q.xz+=d*t;q.y+=t*uSun.y/max(length(uSun.xz),.02);}}
 vec2 u=huv(q.xz);if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)s=smoothstep(-1.2,2.,q.y-TSH(u).r+.6*n.y);
 if(uPsOn>.5){vec4 w=uPsM*vec4(p+n*.12,1.);w.xyz/=w.w;if(all(greaterThan(w.xyz,vec3(.002)))&&all(lessThan(w.xyz,vec3(.998)))){float a=0.;for(int i=uZ;i<4;i++){vec4 d=TPS(w.xy+vec2(float(i%2)-.5,float(i/2)-.5)/1400.);a+=step(w.z-.0004,dot(d,vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.)));}s*=a*.25;}}
#ifdef OWN
 if(uSk>0.){vec3 w=(uSs*vec4(p+n*uSk,1.)).xyz;if(all(greaterThan(w,vec3(.001)))&&all(lessThan(w,vec3(.999)))){float a=0.;for(int i=uZ;i<5;i++){vec2 o=i>3?vec2(0.):(vec2(float(i%2),float(i/2))*2.-1.)*.8/2048.;a+=step(w.z-.0006,textureLod(tSs,w.xy+o,0.).r);}s*=a*.2;}}
#endif
 return s*cloudSh(p);}
`;
  /* one look for everything that breaks; paint(...) dresses the outside of aircraft */
  /* what the ball of lights shows (land.js, orb) */
  const ORB = `/* the great screen: d looks out from the middle of the ball, c is that middle. It shows one thing after another, and when an aircraft comes close it is frightened */
vec3 orbC(vec3 d,vec3 c,float px){float t=uT/11.,i=mod(floor(t),7.),f=fract(t);vec3 F=uCam-c;F.y=clamp(F.y,-.2*length(F.xz),.45*length(F.xz));F=normalize(F);vec3 X=normalize(cross(vec3(0.,1.,0.),F)),Y=cross(F,X);vec2 p=vec2(dot(d,X),dot(d,Y));float z=dot(d,F),fear=smoothstep(1500.,700.,length(uJt.xyz-c))*uJt.w;
 vec3 o=vec3(0.);float la=asin(clamp(d.y,-1.,1.)),lo=atan(d.z,d.x);
 if(fear>.02)i=7.;
 if(i<.5){/* an eye that looks about */vec2 g=vec2(.34*sin(floor(uT*.7)*2.4),.16*cos(floor(uT*.7)*3.1));float r=length(p-g),a=atan(p.y-g.y,p.x-g.x);o=vec3(.86,.84,.82)*(1.-.35*smoothstep(.3,1.,length(p)));float v=smoothstep(.5,.62,VN(vec2(a*9.,r*3.)*3.,1.))*smoothstep(.45,.95,r);o=mix(o,vec3(.75,.16,.12),v*.6);
  float ir=smoothstep(.47,.44,r);vec3 ic=mix(vec3(.04,.3,.42),vec3(.35,.75,.55),smoothstep(.42,.18,r))*(.6+.8*VN(vec2(a*14.,r*1.4)*3.,1.));ic*=smoothstep(.47,.4,r);o=mix(o,ic,ir);o*=smoothstep(.17+.03*sin(uT),.2+.03*sin(uT),r);o+=smoothstep(.09,.05,length(p-g-vec2(-.13,.15)))*.9;float b=smoothstep(.93,1.,sin(uT*1.15))*1.3,ld=abs(p.y)-(1.-b)*(1.05-p.x*p.x*.55);o=mix(o,vec3(.62,.32,.22)*(.7+.3*p.y),smoothstep(0.,.03,ld));if(z<0.)o=vec3(.5,.24,.16);}
 else if(i<1.5){/* the moon */vec3 q=d*1.7;float n=T3(q*.11).b,m=T3(q*.35+.2).g,k=T3(q*.9).g;o=vec3(.78,.77,.72)*(.35+.75*smoothstep(.36,.62,n))*(.75+.5*m)*(.85+.3*k);o*=.25+.85*smoothstep(-.35,.6,dot(d,normalize(X*.5+Y*.35+F)));}
 else if(i<2.5){/* the earth turns */float a=uT*.12;vec3 q=vec3(cos(a)*d.x-sin(a)*d.z,d.y,sin(a)*d.x+cos(a)*d.z);float n=T3(q*.17+.13).b*.7+T3(q*.5+.4).b*.3,w=T3(q*.3+vec3(uT*.0016,.6,.2)).b*.6+T3(q*.9+.1).b*.4;o=mix(vec3(.01,.09,.32),vec3(.02,.3,.5),smoothstep(.36,.5,n));o=mix(o,mix(vec3(.08,.28,.06),vec3(.5,.42,.2),smoothstep(.55,.66,n)),smoothstep(.5,.52,n));o=mix(o,vec3(.9),smoothstep(.82,.9,abs(d.y)+.1*(n-.5)));o=mix(o,vec3(.95),smoothstep(.52,.66,w)*.9);}
 else if(i<3.5){/* petals in the wind */o=mix(vec3(.22,.03,.2),vec3(.04,.02,.16),smoothstep(-.5,.9,d.y));for(int k=0;k<4;k++){float s=5.+float(k)*2.5;vec2 g=vec2(lo*s+uT*(.35+.1*float(k))+sin(la*4.+uT*.6)*.5,la*s+uT*(.55-.07*float(k)))+float(k)*7.3,j=floor(g),q=fract(g)-.5;vec2 h=h2(j);q-=(h-.5)*.5;float a=h.x*6.28+uT*(h.y-.3)*1.6;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.y*=1.7;float r=length(q)*(1.+.35*abs(q.x)*4.);o=mix(o,mix(vec3(1.,.45,.62),vec3(1.,.82,.88),h.y),smoothstep(.24,.2,r)*step(.3,h.x+h.y*.4));}}
 else if(i<4.5){/* the sea seen from below */vec2 q=vec2(lo*3.,la*4.);float n=abs(VN(q*2.+uT*.35,1.)-VN(q*2.6-uT*.3+9.,1.)),m=pow(1.-min(n*2.2,1.),6.);o=mix(vec3(0.,.05,.16),vec3(.02,.4,.55),smoothstep(-.6,1.,d.y+.15*sin(lo*3.+uT*.5)))+vec3(.5,.95,1.)*m*(.15+.75*smoothstep(-.3,.9,d.y));}
 else if(i<5.5){/* fire */float n=T3(vec3(d.x*.9,d.y*.7-uT*.085,d.z*.9)*.45).b,m=T3(vec3(d.x*2.,d.y*1.4-uT*.21,d.z*2.)*.5+.3).b,h=n*.65+m*.45-(d.y+.6)*.16;o=vec3(1.6,.42,.05)*smoothstep(.36,.58,h)+vec3(1.,.75,.25)*smoothstep(.52,.68,h);}
 else{/* a round yellow face; it winks at whoever looks, or sees what comes */bool sc=fear>.02;vec3 yl=mix(vec3(1.,.56,.03),vec3(1.,.8,.12),smoothstep(-.8,.7,p.y));if(sc)yl=mix(yl,mix(vec3(.12,.3,.95),vec3(1.,.8,.12),smoothstep(.75,-.1,p.y)),.8*fear);o=yl;if(z>0.){float wk=sc?0.:step(.86,sin(uT*.9));vec2 L=p-vec2(-.3,.22),R=p-vec2(.3,.22);if(sc){vec3 J=normalize(uJt.xyz-c);vec2 g=vec2(dot(J,X),dot(J,Y))*.07;float e=min(length(L),length(R));o=mix(o,vec3(1.),smoothstep(.2,.185,e));o=mix(o,vec3(.03),smoothstep(.075,.06,min(length(L-g),length(R-g))));float mo=length((p-vec2(.012*sin(uT*37.),-.38))*vec2(1.,.8));o=mix(o,vec3(.2,.03,.02),smoothstep(.21,.195,mo));o=mix(o,vec3(.95),smoothstep(.02,.0,abs(p.y+.24)-.02)*smoothstep(.13,.12,abs(p.x)));}
   else{L.y*=.62;float e=length(L),e2=mix(length(R*vec2(1.,.62)),abs(length(R*vec2(.9,1.2)-vec2(0.,-.03))-.11)+step(R.y,-.02),wk);o=mix(o,vec3(.1,.04,.0),max(smoothstep(.095,.08,e),smoothstep(mix(.095,.035,wk),mix(.08,.025,wk),e2)));float r=length(p-vec2(0.,.05));o=mix(o,vec3(.22,.05,.0),smoothstep(.035,.022,abs(r-.52))*smoothstep(-.12,-.18,p.y+.02));}}}
 /* wiped away from one side to the other */if(i<6.5){float w=smoothstep(.94,1.,f)-smoothstep(.06,0.,f);o*=1.-smoothstep(.0,.9,abs(w))*step(.3,VN(vec2(lo*9.,la*9.)+uT,1.));}
 /* rows of lights, close by */float fd=smoothstep(.12,.02,px);if(fd>0.){vec2 g=abs(fract(vec2(lo*cos(la),la)*150.)-.5);o*=mix(1.,smoothstep(.45,.2,length(g))*2.1,fd);}
 return o;}
`;
  Br.frag = (paint = '') => `${VCOM}${VO}${SUN}uniform vec4 uFl;vec3 gx,gy;
${paint ? '' : ORB}${paint}
void main(){gx=dFdx(vL);gy=dFdy(vL);vec3 n=normalize(vN),V=vP-uCam,a=vC,em=vec3(0.),q=vL;float D=length(V);V/=D;
#ifdef TWO
 if(!gl_FrontFacing)n=-n;
#endif
 float k=vK.x,px=max(length(gx)+length(gy),1e-4)*.6,ro=.9,mt=0.,gl=0.,f1=smoothstep(1.6,.3,px),f2=smoothstep(.28,.05,px),f3=smoothstep(.05,.012,px),up=vM.y;
 vec4 t0=T3(q*.023),t1=T3(q*.13+.31),t2=f2>0.?T3(q*.7+.63):vec4(.5),t3=f3>0.?T3(q*3.1+.17):vec4(.5);float hv=vK.y-.5;
 if(k<.5||k>11.5&&k<12.5){ /* stone, earth */
  a*=1.+.12*hv+.55*(t0.b-.5)+.6*(t1.b-.5)*f1+.42*(t2.g-.55)*f2+.4*(t3.g-.55)*f3;float s=T3(vec3(q.x*.31,q.y*.02,q.z*.31)).b;a*=1.-.22*smoothstep(.5,.72,s)*(1.-abs(up))*f1*smoothstep(.5,.72,vA);a=mix(a,a*vec3(1.06,1.,.9),t1.r);
  n=normalize(n+(vec3(t2.g,t2.r,t2.b)-vec3(.55,.4,.5))*.3*f2+(t3.grb-.5)*.26*f3);gl=.25;ro=.86;}
 else if(k<1.5){a*=1.+.2*hv+.5*(t1.b-.5)*f1+.35*(t2.g-.55)*f2;gl=.7;ro=.5;n=normalize(n+(t2.grb-.5)*.09*f2);}
 else if(k<2.5){vec4 g=T3(q*vec3(1.9,.23,1.9));a*=1.+.16*hv+(.5*(g.g-.55)+.3*(g.b-.5))*f1;a*=1.-.3*smoothstep(.55,.75,t0.b);gl=.3;ro=.74;}
 else if(k<3.5){a*=1.+.4*(t1.b-.5)*f1+.2*(t2.g-.55)*f2;mt=.55;gl=.5;ro=.42+.3*(t2.g-.5)*f2;}
 else if(k<4.5){float r=smoothstep(.52,.68,t1.b+.3*(t2.g-.5)*f2);a*=1.+.3*(t2.g-.55)*f2;a=mix(a,vec3(.16,.07,.035),r*.5);mt=.4*(1.-r);gl=.4;ro=.55;}
 else if(k<5.5){ /* sheet copper gone green, run down by a hundred years of rain */
  float s=T3(vec3(q.x*.43,q.y*.03,q.z*.43)).b,w=T3(vec3(q.x*1.3,q.y*.09,q.z*1.3)+.4).b;a*=1.+.14*hv+.55*(t0.b-.5)+.7*(t1.b-.5)*f1+.3*(t2.g-.55)*f2;float dk=smoothstep(.5,.7,s)*.5+smoothstep(.54,.7,w)*.35*f1;a=mix(a,a*vec3(.42,.42,.36),dk*(1.-.6*abs(up)));a=mix(a,a*vec3(1.22,1.24,1.2),smoothstep(.56,.72,t1.g*.5+t0.b*.5)*.5);
  n=normalize(n+(vec3(t2.g,t2.r,t2.b)-vec3(.55,.4,.5))*.12*f2+(t3.grb-.5)*.07*f3);mt=.12;gl=.55;ro=.56+.2*(t1.b-.5);}
 else if(k<6.5){a*=1.+.25*(t1.b-.5)*f1;mt=1.;gl=1.;ro=.26+.18*t1.g;n=normalize(n+(t1.grb-.5)*.06*f1+(t2.grb-.5)*.05*f2);}
 else if(k<7.5){a*=.5;gl=1.;ro=.04;
  /* at night one looks into the storeys behind the glass: rooms with their lamps under the ceiling, some dark, some still at work */
  if(uNt>.05&&vK.w<.9&&abs(n.y)<.55&&q.y>3.){vec2 t=normalize(vec2(-n.z,n.x)+1e-5);float h=dot(q.xz,t),fy=q.y/4.8,fl=floor(fy),y=fract(fy)*4.8,of=floor(h/7.2+h1(vec2(fl,3.))*4.),r=h1(vec2(of+fl*17.3,fl*3.1+floor(n.x*5.+.5)*7.7)),lit=step(.4,r);
   vec3 d=vec3(dot(V.xz,t),V.y,max(-dot(V,n),.06));float tc=(d.y>0.?4.35-y:-y)/(abs(d.y)<1e-3?1e-3:d.y),tb=6.5/d.z,T=min(max(tc,0.),tb);vec3 p=vec3(h,y,0.)+d*T;float w=h1(vec2(of*3.7,fl)),al=smoothstep(.12,.5,px*.5);
   float lamp=tc<tb?(d.y>0.?.55+2.6*(smoothstep(.42,.3,abs(fract(p.z/2.4)-.5))*smoothstep(.46,.4,abs(fract(p.x/1.8)-.5))):.3):.42+.38*step(.35,h1(floor(vec2(p.x/1.3,of))))*smoothstep(4.6,1.,p.y);
   lamp=mix(lamp,.72,al)*(.5+.75*w);float cells=mix(lit,.6,smoothstep(1.2,4.,px));vec3 tone=mix(vec3(1.,.76,.5),vec3(.86,.93,1.),step(.62,h1(vec2(fl,of*1.3))));em+=tone*lamp*cells*(1.-vK.w)*uNt*uNt*.085;}
  n=normalize(n+(t0.grb-.5)*.012);}
 else if(k<8.5){float s=T3(vec3(q.x*.9,q.y*.9,q.z*7.)).g;a*=1.+.25*(t1.b-.5)*f1+.22*(s-.55)*f2;mt=.45;gl=.6;ro=.42;}
 else if(k<9.5){gl=.92;ro=.13;
#ifdef PAINT
  paint(q,vM,vK.zw,px,D,a,ro,mt,gl,n,em);
#endif
 }
 else if(k<10.5){a*=1.+.4*(t2.g-.55)*f2;gl=.12;ro=.8;}
 else if(k<11.5){a*=.8+.4*step(.5,fract((q.x+q.y+q.z)*7.))*f3;mt=.3;gl=.4;ro=.5;}
 else if(k<13.5){a*=1.+.3*(t2.g-.55)*f2+.4*(t3.g-.5)*f3;ro=1.;}
 else if(k<14.5){a*=1.+.4*(t2.g-.55)*f2;mt=.6;gl=.6;ro=.38;}
 else if(k<15.5){a*=1.+.05*hv+.1*(t1.b-.5)*f1+.12*(t2.g-.55)*f2;gl=.1;ro=.9;}
 else if(k<16.5)em=a*(1.-vK.w)*(uAmb*.55+uNt*.4);
 else if(k>18.5&&k<19.5){/* poured concrete: rings of formwork, holes of the anchors, thin runs of water */
  float y=q.y/2.1,h=h1(vec2(floor(y),7.)),s=T3(vec3(q.x*.5,q.y*.012,q.z*.5)).b,e=min(fract(y),1.-fract(y))*2.1;a*=.96+.08*h+.22*(t0.b-.5)+.24*(t1.b-.5)*f1+.3*(t2.g-.55)*f2+.3*(t3.g-.55)*f3;a*=1.-.16*smoothstep(.52,.74,s)*(1.-abs(up))*f1*smoothstep(.5,.72,vA);
  a*=1.-.22*smoothstep(.045,.0,e-px)*smoothstep(.5,.05,px)*(1.-abs(up));gl=.2;ro=.88;n=normalize(n+(vec3(t2.g,t2.r,t2.b)-vec3(.55,.4,.5))*.14*f2+(t3.grb-.5)*.16*f3);}
 else if(k>17.5&&k<18.5){/* bands of light whose colour changes and climbs */a*=.3;gl=.5;ro=.3;em=(.5+.5*cos(6.2832*(vL.y*.003-uT*.045+vec3(0.,.33,.67))))*(1.-vK.w)*uNt*uNt*.75;}
 else if(k<17.5){/* milky glass, lit from behind at night */gl=.9;ro=.12;em=a*(1.-vK.w)*uNt*uNt*.16;}
 else{a*=1.+.4*(t2.g-.55)*f2;mt=.6;gl=.6;ro=.38;}
 if(k>24.5){${paint ? '' : `vec3 c=vP-vL+vec3(0.,41.,0.),d=normalize(vL-vec3(0.,41.,0.));vec3 o=orbC(d,c,px);float fl=vK.w>.5?step(.55,h1(vec2(floor(uT*17.),vK.y*91.)))*.5:1.;a=vec3(.04);mt=0.;gl=0.;em=o*fl*PWR*mix(1.35*dot(uAmb+uSunC*.12,vec3(.33)),.3,uNt);`}}
 else if(k>19.5){mt=0.;gl=.3;ro=.5;if(k<20.5){em+=vC*(uNt*uNt*.9+.3);}else if(k>22.5){/* 23 polished stone in tiles, 24 a wall clad in stone */float cl=step(23.5,k);vec2 ts=mix(vec2(.9),vec2(1.6,.8),cl),g=(abs(vM.y)>.6?q.xz:abs(vM.x)>.6?q.zy:q.xy)/ts;g.x+=cl*.5*mod(floor(g.y),2.);vec2 e=(.5-abs(fract(g)-.5))*ts;float fd=smoothstep(.4,.05,px);a=vC*(1.+fd*(h1(floor(g))-.5)*.12+.16*(t1.b-.5)*f1+.12*(t2.g-.55)*f2);a*=1.-.32*fd*smoothstep(.007+px,.002,min(e.x,e.y));gl=.9;ro=.17+.1*t1.g;if(cl>.5){gl=.2;ro=.72;a*=1.-.1*smoothstep(.55,.75,T3(vec3(q.x*.4,q.y*.03,q.z*.4)).b);}else em+=a*(vec3(1.,.9,.74)*dot(uAmb,vec3(.3))+vec3(1.,.8,.55)*uNt*uNt*.13)*smoothstep(1.02,.6,vA);}else if(k>21.5){a=vC*(1.+.1*(t1.b-.5)*f1+.08*(t2.g-.55)*f2);gl=.35;ro=.45;}else{vec2 g=abs(vM.y)>.6?q.xz:abs(vM.x)>.6?q.zy:q.xy;float ln=step(.3,fract(g.y*7.))*step(.28,h1(floor(g*vec2(4.,7.))));a=vC*.3;em+=vC*(.18+.5*ln*step(.5,abs(vM.x)+abs(vM.z)))*(.35+uNt*.3);}}
 /* rooms have their own light */{float in0=smoothstep(.62,.42,vA)*(1.-vK.w)*step(.5,abs(k-9.))*step(k,19.5)*step(uRb.w,.5)*(k>15.5&&k<18.5?0.:1.);em+=a*in0*(uAmb*.11+vec3(1.,.8,.55)*uNt*uNt*.07);if(uRb.w>.2)em+=a*in0*(vec3(1.,.9,.76)*dot(uAmb,vec3(.5))+vec3(1.,.8,.55)*uNt*uNt*.17);}
 float so=burnt(vP);a*=1.-.92*so;mt*=1.-so;gl*=1.-so;em*=1.-so;if(uWet>0.){a*=1.-.3*uWet*(1.-mt);gl=mix(gl,1.,uWet*.5);ro=mix(ro,.22,uWet*.45*max(up,.3));}
 float ao=vA,sv=sunB(vP,n),ins=0.;
 /* the inside of a hall: no sun, but lamps */if(uRb.w>.5){ins=1.-smoothstep(.55,.7,vA);sv*=1.-ins;em+=a*ins*(uFl.rgb*(uNt*uNt*.085+.02)+uAmb*.12+uSunC*.012);}
#ifdef PAINT
 sv*=sf;
#endif
vec3 c=litv(a*(1.-mt*.85),vP,n,ao,sv);
 if(gl>.01){vec3 R=reflect(V,n);float nv=max(dot(-V,n),0.);vec3 F0=mix(vec3(.04),a,mt),F=F0+(max(vec3(1.-ro*.7),F0)-F0)*pow(1.-nv,5.);R=normalize(mix(R,n,ro*ro*.55));
  vec3 sk=skyL(vec3(R.x,max(R.y,.012),R.z)),e=mix(bounce()*1.1+uAmb*.06,sk,smoothstep(-.03-.6*ro,.03+.6*ro,R.y))*mix(ao,1.,.25);c=c*(1.-F*gl*(1.-mt))+e*F*gl;
  float s=max(dot(reflect(V,n),uSun),0.),pw=min(2./(ro*ro*ro*ro+1e-4),2600.);c+=uSunC*sv*F*gl*pow(s,pw)*(pw+2.)*.13;}

#ifdef PAINT
 em+=apron(a,n);
#endif
 /* lit from its foot at night */if(uFl.w>0.)em+=a*uFl.rgb*uNt*uNt*(.35+.65*exp(-max(vP.y-uFl.w,0.)*.03))*(.6-.4*n.y)*ao*(1.-vK.w)*(uRb.w>.5?.12*(1.-ins):1.);
#ifdef GLS
 {/* what is behind shows, less so the flatter one looks and the farther it is */float nv=max(dot(-V,n),0.),F=.13+.87*pow(1.-nv,5.),op=mix(.42,1.,smoothstep(60.,460.,D));op=max(op,so);op*=1.-.5*step(.5,vK.w)*step(op,.99);
 vec3 R=reflect(V,n),e=skyL(vec3(R.x,max(R.y,.012),R.z)),b=mix(litv(a,vP,n,ao,sv)+em,c,smoothstep(.6,1.,op));float s=pow(max(dot(R,uSun),0.),900.);vec3 q=mix(b*op*(1.-F)+e*F+uSunC*sv*s*18.*F,b,smoothstep(.85,1.,op));float al=op+(1.-op)*F;vec3 T=airT(uCam,vP);
 gl_FragColor=vec4(q*T+skyL(normalize(vec3(V.x,max(V.y,.003),V.z)))*(1.-T)*al,al);return;}
#endif
 gl_FragColor=vec4(aerial(c+em,uCam,vP),1.);}`;
  const DP = '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}';
  /* paint: { d: defines, glsl, u } from whoever paints this kind of thing */
  let one = null;
  const looks = (o, a) => {
    const p = a.paint || o.K.o.paint,
      g = !p && o.K.geoG,
      R = o.K.fixed ? o.K.rad * o.s : 0,
      u = (o.u = {
        tB: { value: o.tex },
        uO: { value: V4() },
        uQ: { value: V4() },
        uRb: { value: V4(0, 0, R, o.K.o.clear !== undefined ? 1 : o.K.o.lit || 0) },
        tSs: { value: null },
        uSs: { value: new THREE.Matrix4() },
        uSk: { value: 0 },
        uFl: { value: a.flood ? V4(a.flood.r, a.flood.g, a.flood.b, o.y + 6) : V4() },
        ...(o.K.o.store ? { uBo: { value: V3() }, uBs: { value: V3(1, 1, 1) } } : {}),
        ...(p ? p.u(a) : {}),
      });
    return {
      m: G.mat(
        `${VCOM}${VO}${PV}${p ? p.vd : ''}void main(){vec3 p,n;float w;if(!piece(p,n,w)${g ? '||abs(aN.w*127.-7.)<.5' : ''}){gl_Position=vec4(2.,2.,2.,1.);return;}${p ? p.vx : ''}vP=p;vN=n;vL=position;vM=aN.xyz;vC=aN.w*127.>8.5&&aN.w*127.<9.5?aC.rgb:aC.rgb*aC.rgb;vA=${p ? 'aC.a' : 'mix(aC.a,.93,w*.8)'};vK=vec4(floor(aN.w*127.+.5),h1(vec2(aI.x,3.)),aI.y,w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        Br.frag(p ? p.glsl : ''),
        { u, d: p ? { OWN: 1, PAINT: 1, ...p.d } : { OWN: 1 } },
      ),
      d: new THREE.ShaderMaterial({
        vertexShader: `${PV}void main(){vec3 p,n;float w;if(!piece(p,n,w)${g || o.K.o.clear !== undefined ? '||abs(aN.w*127.-7.)<.5' : ''}){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: DP,
        uniforms: { tB: u.tB, uO: u.uO, uQ: u.uQ, ...(o.K.o.store ? { uBo: u.uBo, uBs: u.uBs } : {}) },
        side: THREE.DoubleSide,
      }),
      u,
    };
  };
  let dress = null;
  /* clear panes: the sky in them, and what lies behind */
  const pane = (l) =>
    G.mat(
      l.m.vertexShader.slice(l.m.vertexShader.indexOf(VCOM)),
      `${VCOM}${VO}${SUN}void main(){vec3 n=normalize(vN),V=vP-uCam;V=normalize(V);if(dot(n,V)>0.)n=-n;vec3 R=reflect(V,normalize(n+(vec3(vK.y,fract(vK.y*7.),fract(vK.y*13.))-.5)*.012));float nv=max(dot(-V,n),0.),F=.07+.93*pow(1.-nv,5.);
 vec3 r=skyL(vec3(R.x,max(R.y,.012),R.z));r=mix(bounce()*1.1,r,smoothstep(-.05,.02,R.y))*F+uSunC*pow(max(dot(R,uSun),0.),1400.)*3.*F;float so=burnt(vP),al=clamp(.2+.75*F+.4*so,0.,1.);vec3 c=(r*(1.-so)+vC*(uAmb*.05+uSunC*.006))/al;gl_FragColor=vec4(aerial(c,uCam,vP),al);}`,
      { u: l.u, tr: !0, dw: !1 },
    );
  const dress0 = (o, a) => {
    const l = looks(o, a),
      VS = l.m.vertexShader.slice(l.m.vertexShader.indexOf(VCOM)),
      pq = (v) => (o.K.o.store ? v.replace(PV, PVQ) : v),
      m = (o.me = new THREE.Mesh(o.K.geo, l.m));
    l.m.vertexShader = pq(l.m.vertexShader);
    l.d.vertexShader = pq(l.d.vertexShader);
    if (o.K.o.clear !== undefined) m.material = [l.m, pane(l)];
    m.customDepthMaterial = l.d;
    m.castShadow = true;
    m.matrixAutoUpdate = false;
    m.boundingSphere = new THREE.Sphere(V3(), 1);
    if (o.K.geoG && !(a.paint || o.K.o.paint)) {
      const v = pq(VS.replace('||abs(aN.w*127.-7.)<.5', '')),
        g = (o.gm = new THREE.Mesh(
          o.K.geoG,
          G.mat(v, Br.frag(''), { u: l.u, d: { OWN: 1, GLS: 1 }, tr: true, dw: false }),
        ));
      g.material.blending = THREE.CustomBlending;
      g.material.blendSrc = THREE.OneFactor;
      g.material.blendDst = THREE.OneMinusSrcAlphaFactor;
      g.matrixAutoUpdate = false;
      g.renderOrder = 6;
      g.boundingSphere = m.boundingSphere;
      G.scene.add(g);
    }
    if (o.K.farG) {
      const f = (o.fm = new THREE.Mesh(
        o.K.farG,
        G.mat(
          VS.replace('||abs(aN.w*127.-7.)<.5', ''),
          Br.frag(''),
          { u: { ...l.u, tB: { value: one } }, d: { FARV: 1 } },
        ),
      ));
      f.matrixAutoUpdate = false;
      f.boundingSphere = m.boundingSphere;
      G.scene.add(f);
    }
    G.scene.add(m);
  };
  /* ---------- a landmark has millions of corners. They are packed into sixteen bytes each, lie on the graphics card only while one is within
     a few kilometres, and between two visits not even in the memory of the page: the browser keeps them in a Blob ---------- */
  const COME = 4600,
    GO = 6800,
    NIL = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)),
    FQ = [];
  let safe = false;
  Br.blobs = async () => {
    try {
      const a = new Uint8Array(await new Blob([new Uint8Array([7, 4, 7])]).slice(1, 3).arrayBuffer());
      safe = a.length === 2 && a[0] === 4 && a[1] === 7;
    } catch (e) {
      safe = false;
    }
  };
  /* geometry from the packed arrays */
  const wear = (o) => {
    const K = o.K,
      k = K.pk,
      g = (K.geo = new THREE.BufferGeometry()),
      P = new THREE.BufferAttribute(k.a, 4, true);
    g.setAttribute('position', P);
    g.setAttribute('aP', P);
    g.setAttribute('aN', new THREE.BufferAttribute(k.nk, 4, true));
    g.setAttribute('aC', new THREE.BufferAttribute(k.cl, 4, true));
    g.boundingSphere = new THREE.Sphere(V3(...K.mid), K.rad);
    o.me.geometry = g;
    FQ.push([o, P], [o, g.attributes.aN], [o, g.attributes.aC]);
    if (o.gm) {
      const nk = k.nk,
        T = k.V / 3;
      let c = 0;
      for (let q = 3; q < T * 12; q += 12) if (nk[q] === 7) c++;
      const I = new Uint32Array(c * 3);
      c = 0;
      for (let q = 0; q < T; q++)
        if (nk[q * 12 + 3] === 7) {
          I[c++] = q * 3;
          I[c++] = q * 3 + 1;
          I[c++] = q * 3 + 2;
        }
      const G2 = (K.geoG = new THREE.BufferGeometry());
      for (const n in g.attributes) G2.setAttribute(n, g.attributes[n]);
      G2.setIndex(new THREE.BufferAttribute(I, 1));
      G2.boundingSphere = g.boundingSphere;
      o.gm.geometry = G2;
      FQ.push([o, P, G2.index]);
    }
    k.on = 1;
  };
  const off = (o) => {
    const K = o.K;
    /* what was sent ahead and never drawn is only known to the graphics card by the shape it was sent with */
    if (K.fed) for (const g of K.fed) g.dispose();
    K.fed = null;
    K.geo?.dispose();
    K.geoG?.dispose();
    K.geo = K.geoG = null;
    o.me.geometry = NIL;
    if (o.gm) o.gm.geometry = NIL;
    for (let i = FQ.length; i--;) if (FQ[i][0] === o) FQ.splice(i, 1);
  };
  Br.pack = (o) => {
    const K = o.K,
      A = K.geo.attributes,
      { V, lo, s, a } = K.pre || small(K.geo);
    K.pre = null;
    K.pk = { V, o: lo, s, a, nk: A.aN.array, cl: A.aC.array, b: null, on: 0, busy: 0 };
    o.u.uBo.value.set(lo[0], lo[1], lo[2]);
    o.u.uBs.value.set(s[0] * 65535, s[1] * 65535, s[2] * 65535);
    off(o);
    wear(o);
  };
  const KEPT = [],
    KEEP = 192e6;
  Br.stow = (o, drop) => {
    const k = o.K.pk;
    off(o);
    k.on = 0;
    if (!safe) return;
    k.b ??= new Blob([k.a, k.nk, k.cl]);
    if (drop) k.a = k.nk = k.cl = null;
    else {
      /* the ones put away last stay in memory. A new start put away four to six of them and fetched the same ones again at once: 100 to 200 MB that
         were rubbish the next time, and after five or six starts the browser cleared more than 1 GB away in the middle of a crash (one picture of 83 ms) */
      KEPT.push(k);
      let n = 0;
      for (let i = KEPT.length; i--;)
        if ((n += KEPT[i].V * 16) > KEEP) {
          const q = KEPT.splice(i, 1)[0];
          q.a = q.nk = q.cl = null;
        }
    }
  };
  const bring = async (o) => {
    const k = o.K.pk;
    if (k.on || k.busy) return;
    k.busy = 1;
    const at = KEPT.indexOf(k);
    if (at >= 0) KEPT.splice(at, 1);
    try {
      if (!k.a) {
        const n = k.V * 16,
          B = new Uint8Array(n),
          C = 6 << 20;
        for (let i = 0; i < n; i += C) B.set(new Uint8Array(await k.b.slice(i, Math.min(n, i + C)).arrayBuffer()), i);
        k.a = new Uint16Array(B.buffer, 0, k.V * 4);
        k.nk = new Int8Array(B.buffer, k.V * 8, k.V * 4);
        k.cl = new Uint8Array(B.buffer, k.V * 12, k.V * 4);
      }
      wear(o);
    } catch (e) {
      console.warn('landmark', o.id, e);
      k.bad = (k.bad || 0) + 1;
    }
    k.busy = 0;
  };
  /* all that should be near is there (for tests) */
  Br.calm = () => !FQ.length && !Br.L.some((o) => o.K.pk?.busy);
  /* one array per picture goes to the card, long before it is needed: all of them at once would be felt */
  let fd = null;
  const feed = () => {
    const f = FQ.shift(),
      R = Fx.R;
    if (!f || !R || !sun.t) return;
    if (!fd) {
      const m = new THREE.Mesh(
        NIL,
        new THREE.ShaderMaterial({
          vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}',
          fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
        }),
      );
      m.frustumCulled = false;
      fd = { m, s: new THREE.Scene(), c: new THREE.Camera() };
      fd.s.add(m);
    }
    const g = new THREE.BufferGeometry(),
      t = R.getRenderTarget();
    g.setAttribute('position', f[1]);
    if (f[2]) g.setIndex(f[2]);
    g.setDrawRange(0, 3);
    /* or three.js would go through millions of corners to find one */
    g.boundingSphere = new THREE.Sphere();
    fd.m.geometry = g;
    R.setRenderTarget(sun.t);
    R.render(fd.s, fd.c);
    R.setRenderTarget(t);
    fd.m.geometry = NIL;
    (f[0].K.fed ??= []).push(g);
  };
  /* everything has to be drawn once behind the loading picture: one tiny thing of each look */
  Br.init = (paints = []) => {
    dress = dress0;
    one = new THREE.DataTexture(new Float32Array(16), 2, 2, THREE.RGBAFormat, THREE.FloatType);
    one.needsUpdate = true;
    const T = (x) => ({
        p: new Float32Array([
          x,
          0,
          0,
          x + 0.1,
          0,
          0,
          x,
          0.1,
          0,
          x,
          0,
          0,
          x,
          0.1,
          0,
          x,
          0,
          0.1,
          x,
          0,
          0,
          x,
          0,
          0.1,
          x + 0.1,
          0,
          0,
          x + 0.1,
          0,
          0,
          x,
          0,
          0.1,
          x,
          0.1,
          0,
        ]),
        n: new Float32Array(36).fill(0.577),
        c: new Float32Array(36).fill(0.5),
        kind: 'stone',
        fix: true,
      }),
      P = [T(0), T(0.1)],
      Q = [...P, { ...T(0.2), kind: 'glass' }];
    Br.D = [null, 0, 1, ...paints].map((paint) => {
      const store = paint === 1 ? 1 : 0;
      if (store) paint = 0;
      const o = Br.add(Br.kit(paint === 0 ? Q : P, { far: P[0], paint, store }), { x: 0, y: -900, z: 0, paint });
      if (store) Br.pack(o);
      o.me.frustumCulled = false;
      if (o.fm) o.fm.frustumCulled = false;
      if (o.gm) o.gm.frustumCulled = false;
      unhook(Br.L.pop());
      return o;
    });
    sun.t = new THREE.WebGLRenderTarget(SZ2, SZ2, {
      depthTexture: new THREE.DepthTexture(SZ2, SZ2, THREE.UnsignedIntType),
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });
    for (const o of Br.D) o.u.tSs.value = sun.t.depthTexture;
    Bu.init();
  };
  /* ---------- the shadow it throws on itself: one map for whichever stands nearest ---------- */
  const SZ2 = G.level > 0 ? 2048 : 512,
    sun = { t: null, o: null, s: V3(), c: null, sc: null, v: 0 },
    M4 = new THREE.Matrix4(),
    HB = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const shade = (o) => {
    const R = Fx.R;
    if (!R || !sun.t) return;
    const S = G.u.uSun.value;
    if (o === sun.o && !o.lit && sun.s.distanceToSquared(S) < 1e-6) return;
    if (sun.o && sun.o !== o) sun.o.u.uSk.value = 0;
    sun.o = o;
    sun.s.copy(S);
    o.lit = 0;
    if (G.u.uSunC.value.y < 1e-6) {
      o.u.uSk.value = 0;
      return;
    }
    sun.c ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1000);
    sun.sc ??= new THREE.Scene();
    const r = o.cr * 1.02,
      c = sun.c;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.near = 1;
    c.far = r * 3 + 1;
    c.position.set(o.cx + S.x * r * 1.6, o.cy + S.y * r * 1.6, o.cz + S.z * r * 1.6);
    c.up.set(0, 1, 0);
    c.lookAt(o.cx, o.cy, o.cz);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const m = o.me,
      mt = m.material,
      par = m.parent,
      sh = R.shadowMap.autoUpdate,
      vis = m.visible,
      t = R.getRenderTarget();
    m.material = m.customDepthMaterial;
    m.visible = true;
    sun.sc.add(m);
    R.shadowMap.autoUpdate = false;
    R.setRenderTarget(sun.t);
    R.setClearColor(0xffffff, 1);
    R.clear();
    R.render(sun.sc, c);
    R.setRenderTarget(t);
    R.shadowMap.autoUpdate = sh;
    m.material = mt;
    m.visible = vis;
    par.add(m);
    o.u.tSs.value = sun.t.depthTexture;
    o.u.uSs.value.copy(HB).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    o.u.uSk.value = 0.05 + (r / SZ2) * 1.5;
    void M4;
  };
  /* before the picture: which model to draw, where the pieces are, how large the whole now is */
  Br.draw = () => {
    Bu.draw();
    if (FQ.length) feed();
    if (Br.D) {
      if (Br.D[0].me.visible && G.t > 0)
        for (const o of Br.D) {
          o.me.visible = o.fm.visible = false;
          if (o.gm) o.gm.visible = false;
        }
    }
    const c = G.cam.position;
    let b = null,
      e = 1e9;
    for (const o of Br.L) {
      if (!o.me) continue;
      const d = Math.hypot(o.cx - c.x, o.cy - c.y, o.cz - c.z) - o.cr,
        k = o.K.pk;
      if (k) {
        const q = o.hit ? 0 : Math.min(d, Math.hypot(o.cx - S.pos.x, o.cy - S.pos.y, o.cz - S.pos.z) - o.cr);
        if (!k.on) {
          if (q < COME && !(k.bad > 3)) bring(o);
        } else if (q > GO) Br.stow(o);
      }
      const near = (!k || k.on) && (o.hit || !o.fm || d < (o.K.o.lod || 900));
      o.me.visible = !!(near && o.vis);
      if (o.gm) o.gm.visible = o.me.visible;
      if (o.fm) o.fm.visible = !!(!near && o.vis);
      o.u.uO.value.set(o.x, o.y, o.z, o.s);
      o.u.uQ.value.set(o.qx, o.qy, o.qz, o.qw);
      o.me.boundingSphere.center.set(o.cx, o.cy, o.cz);
      o.me.boundingSphere.radius = Math.max(o.cr, Math.sqrt(o.ext) + 12);
      if (o.dirty) {
        o.tex.needsUpdate = true;
        o.dirty = 0;
        o.lit = 1;
      }
      if (near && o.vis && d < e && !o.air) {
        e = d;
        b = o;
      }
    }
    if (b && e < 1500) shade(b);
  };
}
