/* Where the land meets the water. The outlines in tokyo.json are straight lines; here they are bent into bays and points, the hard walls become
   banks of grass, sand and rock that run down into the sea, and every texel near the coast learns how far it is from the water.
   Airports, harbours, rivers, bridges and landmarks keep their shape. Sh1.w(x, z): how natural the coast is there, 0 to 1. */
const So = {};
{
  const C = 64,
    N = HS / C;
  let W = null,
    W2 = null; /* the same for the wide coves: they need more room to die away */
  /* the corners of the noise are kept: the coast asks for the same few again and again */
  // All callers use nonnegative integer seeds. Index the sparse tables
  // directly rather than hashing the same small set of seeds per pixel.
  const LT = [],
    LN = 860;
  const n2 = (x, z, s) => {
    const i = Math.floor(x),
      j = Math.floor(z),
      u = x - i,
      v = z - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    const p = i + 420,
      q = j + 420;
    if (p < 0 || q < 0 || p > LN - 2 || q > LN - 2)
      return mix(mix(hashI(i, j, s), hashI(i + 1, j, s), a), mix(hashI(i, j + 1, s), hashI(i + 1, j + 1, s), a), b) * 2 - 1;
    /* Most noise scales only touch a small fraction of the table. Allocate
       rows on demand, preserving the Float32 store and first-miss expression. */
    let T = LT[s];
    if (!T) LT[s] = T = new Array(LN);
    const row = T[q] ?? (T[q] = new Float32Array(LN).fill(-1)),
      next = T[q + 1] ?? (T[q + 1] = new Float32Array(LN).fill(-1));
    let A = row[p],
      B = row[p + 1],
      C2 = next[p],
      D2 = next[p + 1];
    if (A < 0) A = row[p] = hashI(i, j, s);
    if (B < 0) B = row[p + 1] = hashI(i + 1, j, s);
    if (C2 < 0) C2 = next[p] = hashI(i, j + 1, s);
    if (D2 < 0) D2 = next[p + 1] = hashI(i + 1, j + 1, s);
    const m0 = A + (B - A) * a;
    return (m0 + (C2 + (D2 - C2) * a - m0) * b) * 2 - 1;
  };
  So.w = (x, z, W3) => {
    const A = W3 ? W2 : W;
    if (!A) return 0;
    const u = clamp((x - HX) / C - 0.5, 0, N - 1.01),
      v = clamp((z - HX) / C - 0.5, 0, N - 1.01),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      o = j * N + i;
    return mix(mix(A[o], A[o + 1], a), mix(A[o + N], A[o + N + 1], a), b);
  };
  const D = [0, 0],
    off = (x, z) => {
      const w = So.w(x, z);
      if (w < 0.004) {
        D[0] = D[1] = 0;
        return D;
      }
      /* wide coves and points, so that nothing looks cut with a knife from the air */
      const v = So.w(x, z, 1);
      D[0] = w * (74 * n2(x / 610, z / 610, 71) + 30 * n2(x / 205, z / 205, 72) + 9 * n2(x / 62, z / 62, 73)) + v * (230 * n2(x / 1500, z / 1500, 91) + 105 * n2(x / 760, z / 760, 92));
      D[1] = w * (74 * n2(x / 610, z / 610, 74) + 30 * n2(x / 205, z / 205, 75) + 9 * n2(x / 62, z / 62, 76)) + v * (230 * n2(x / 1500, z / 1500, 93) + 105 * n2(x / 760, z / 760, 94));
      /* capes and coves drawn by hand where the maps show a wall: place, how the shore moves, how far that reaches */
      if (x > -2500 && x < 7000 && z > -2000 && z < 6500)
        for (const c of CP_GRID[Math.floor((z + 2000) / CP_STEP) * CP_NX + Math.floor((x + 2500) / CP_STEP)]) {
          const q = ((x - c[0]) ** 2 + (z - c[1]) ** 2) / (c[4] * c[4]);
          if (q > 6) continue;
          const e = Math.exp(-q) * Math.min(1, w * 1.5);
          D[0] += c[2] * e;
          D[1] += c[3] * e;
        }
      return D;
    };
  const CP = [
    [-930, -250, -170, 20, 330],
    [-930, 420, 250, 40, 400],
    [-940, 1120, -190, 0, 340],
    [-250, 3020, 270, -90, 400],
    [60, 3520, -230, 60, 330],
    [420, 4150, 210, 60, 380],
    [-60, 1250, -190, 60, 340],
    [560, 1880, 170, -110, 300],
    [2650, 2350, -150, -190, 420],
    [3700, 2050, 60, 190, 360],
    [4900, 2900, 190, -90, 400],
    [5250, 3750, -170, 60, 340],
    [3400, 4800, -40, -210, 380],
    [6550, 400, 190, 0, 420],
    [6400, 1500, -160, 0, 330],
    [7500, 4000, -60, -150, 380],
  ];

  // The exponent loop ignores q > 6. A 3-radius bounding square
  // conservatively contains its support, retaining CP order in each cell.
  const CP_STEP = 512,
    CP_NX = Math.ceil(9500 / CP_STEP),
    CP_NZ = Math.ceil(8500 / CP_STEP),
    CP_GRID = Array.from({ length: CP_NX * CP_NZ }, (_, i) => {
      const x = -2500 + (i % CP_NX) * CP_STEP,
        z = -2000 + ((i / CP_NX) | 0) * CP_STEP;
      return CP.filter((c) => {
        const r = c[4] * 3;
        return x <= c[0] + r && x + CP_STEP >= c[0] - r && z <= c[1] + r && z + CP_STEP >= c[1] - r;
      });
    });
  So.free = () => {
    LT.length = 0;
  };
  /* A 15 by 15 bitwise OR is separable. Count both bits in sliding
     windows, then apply the original width gate to the same interior cells. */
  const nearMask = (kind, W, N) => {
    const near = new Uint8Array(N * N);
    if (N < 15) return near;
    const rows = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) {
      const base = j * N;
      let water = 0, land = 0;
      for (let i = 0; i < 15; i++) {
        const k = kind[base + i];
        water += k & 1;
        land += k >> 1;
      }
      for (let i = 7; i < N - 7; i++) {
        rows[base + i] = (water > 0 ? 1 : 0) | (land > 0 ? 2 : 0);
        if (i + 8 >= N) break;
        const a = kind[base + i - 7], b = kind[base + i + 8];
        water += (b & 1) - (a & 1);
        land += (b >> 1) - (a >> 1);
      }
    }
    for (let i = 7; i < N - 7; i++) {
      let water = 0, land = 0;
      for (let j = 0; j < 15; j++) {
        const k = rows[j * N + i];
        water += k & 1;
        land += k >> 1;
      }
      for (let j = 7; j < N - 7; j++) {
        const o = j * N + i;
        if (!(W[o] < 0.004) && water > 0 && land > 0) near[o] = 1;
        if (j + 8 >= N) break;
        const a = rows[o - 7 * N], b = rows[o + 8 * N];
        water += (b & 1) - (a & 1);
        land += (b >> 1) - (a >> 1);
      }
    }
    return near;
  };
  So.make = (d, mask, MN) => {
    const st = HS / MN,
      per = Math.round(C / st);
    /* ---- what has to stay ---- */
    const hard = new Uint8Array(N * N),
      kind = new Uint8Array(N * N); /* 1 all water, 2 all land, 3 both */
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        let w = 0,
          l = 0,
          h = 0;
        for (let b = 0; b < per; b += 2)
          for (let a = 0; a < per; a += 2) {
            const c = mask[(j * per + b) * MN + i * per + a];
            if (c === 0) w = 1;
            else l = 1;
            if (c === 3 || c === 6) h = 1;
          }
        kind[j * N + i] = w | (l << 1);
        if (h) hard[j * N + i] = 1;
      }
    const cir = (x, z, r) => {
      const n = Math.ceil(r / C),
        i0 = Math.floor((x - HX) / C),
        j0 = Math.floor((z - HX) / C);
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const a = i0 + i,
            b = j0 + j;
          if (a >= 0 && b >= 0 && a < N && b < N && i * i + j * j <= (r / C) ** 2) hard[b * N + a] = 1;
        }
    };
    const line = (L, r) => {
      for (let i = 0; i + 3 < L.length; i += 2) {
        const l = Math.hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]),
          n = Math.max(1, Math.ceil(l / 100));
        for (let k = 0; k <= n; k++) cir(mix(L[i], L[i + 2], k / n), mix(L[i + 1], L[i + 3], k / n), r);
      }
    };
    /* quays with cranes, airports */
    for (const [a, b, c, e] of Pl.ROWS) line([...LL(a, b), ...LL(c, e)], 130);
    for (const k in d.rivers) line(d.rivers[k].flat(3), 260);
    for (const k in Vs.P0) cir(Vs.P0[k][0], Vs.P0[k][1], (Vs.P0[k][4] || 200) * 0.8);
    line([...Vs.A, ...Vs.B], 220);
    for (const p of [Vs.A, Vs.B]) cir(p[0], p[1], 190);
    for (const p of Pl.RB) cir(p[0], p[1], 300);
    line([Vs.P0.towerbridge[0] - 320, Vs.P0.towerbridge[1], Vs.P0.towerbridge[0] + 320, Vs.P0.towerbridge[1]], 220);
    line([Vs.LK[0][0], Vs.LK[1][0], Vs.LK[0][1], Vs.LK[1][1]], 200);
    cir(1590, 2880, 220);
    /* roads and railways over the water rest on their old banks */
    const over = (L) => {
      for (let i = 0; i + 3 < L.length; i += 2) {
        const l = Math.hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]),
          n = Math.max(1, Math.ceil(l / 40));
        for (let k = 0; k <= n; k++) {
          const x = mix(L[i], L[i + 2], k / n),
            z = mix(L[i + 1], L[i + 3], k / n),
            a = Math.floor((x - HX) / C),
            b = Math.floor((z - HX) / C);
          if (a >= 0 && b >= 0 && a < N && b < N && kind[b * N + a] === 3) cir(x, z, 150);
        }
      }
    };
    for (const L of [...d.rail, ...d.roads]) {
      const l = (L.p || L).flat(3);
      over(l.length % 2 ? l.slice(1) : l);
    }
    /* the seam of the outlines at 20 km */
    for (let i = 0; i < N; i++)
      for (const s of [-20000, 20000]) {
        const a = Math.floor((s - HX) / C);
        for (let k = -4; k <= 4; k++) hard[(a + k) * N + i] = hard[i * N + a + k] = 1;
      }
    /* ---- distance to all that, eased ---- */
    const F = new Float32Array(N * N).fill(99);
    for (let i = 0; i < N * N; i++) if (hard[i]) F[i] = 0;
    const sweep = (F, N) => {
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const o = j * N + i;
          let v = F[o];
          /* Distances and every edge cost are nonnegative. A seed at zero cannot decrease. */
          if (v === 0) continue;
          if (i) v = Math.min(v, F[o - 1] + 1);
          if (j) {
            v = Math.min(v, F[o - N] + 1);
            if (i) v = Math.min(v, F[o - N - 1] + 1.414);
            if (i < N - 1) v = Math.min(v, F[o - N + 1] + 1.414);
          }
          F[o] = v;
        }
      for (let j = N - 1; j >= 0; j--)
        for (let i = N - 1; i >= 0; i--) {
          const o = j * N + i;
          let v = F[o];
          if (v === 0) continue;
          if (i < N - 1) v = Math.min(v, F[o + 1] + 1);
          if (j < N - 1) {
            v = Math.min(v, F[o + N] + 1);
            if (i) v = Math.min(v, F[o + N - 1] + 1.414);
            if (i < N - 1) v = Math.min(v, F[o + N + 1] + 1.414);
          }
          F[o] = v;
        }
    };
    sweep(F, N);
    W = F;
    W2 = F.map((v) => ss(1.5, 13, v));
    for (let i = 0; i < N * N; i++) {
      const x = HX + ((i % N) + 0.5) * C,
        z = HX + (((i / N) | 0) + 0.5) * C;
      const bk = Bc.k(x, z);
      W[i] = Math.max(ss(0.4, 3.2, W[i]), bk * 0.45);
      W2[i] *= 1 - bk;
    }
    /* ---- the port: basins cut into the long wall, so that ships lie between the sheds. x, z near the wall, width, length ---- */
    So.dock = [];
    for (const [x, z, w, L] of [
      [-470, 2660, 104, 760],
      [-560, 2010, 84, 430],
    ]) {
      let best = null;
      for (const g of d.land)
        for (const r of g)
          for (let i = 0; i < r.length; i += 2) {
            const j = (i + 2) % r.length,
              ux = r[j] - r[i],
              uz = r[j + 1] - r[i + 1],
              l2 = ux * ux + uz * uz;
            if (!l2) continue;
            const t = clamp(((x - r[i]) * ux + (z - r[i + 1]) * uz) / l2, 0, 1),
              px = r[i] + ux * t,
              pz = r[i + 1] + uz * t,
              D = Math.hypot(px - x, pz - z);
            if (!best || D < best.D) best = { D, r, i, px, pz, tx: ux / Math.sqrt(l2), tz: uz / Math.sqrt(l2) };
          }
      if (!best || best.D > 260) continue;
      const { r, px, pz, tx, tz } = best;
      let nx = -tz,
        nz = tx;
      if (City.cls(px + nx * 70, pz + nz * 70) <= 0) ((nx = -nx), (nz = -nz));
      /* the outline: everything in the mouth goes, the basin comes in its place */
      const h = w / 2,
        P = (a, b) => [px + tx * a + nx * b, pz + tz * a + nz * b],
        n = r.length / 2,
        off2 = (k) => (r[k * 2] - px) * tx + (r[k * 2 + 1] - pz) * tz,
        dep = (k) => (r[k * 2] - px) * nx + (r[k * 2 + 1] - pz) * nz,
        o = [],
        i0 = best.i / 2;
      for (let q = 1; q <= n; q++) {
        const k = (i0 + q) % n;
        if (Math.abs(off2(k)) < h + 8 && Math.abs(dep(k)) < 90) continue;
        o.push(r[k * 2], r[k * 2 + 1]);
      }
      o.push(...P(-h, 0), ...P(-h, L - 16), ...P(-h + 16, L), ...P(h - 16, L), ...P(h, L - 16), ...P(h, 0));
      r.length = 0;
      r.push(...o);
      for (let b = -60; b < L; b += st / 2)
        for (let a = -h; a <= h; a += st / 2) {
          const [X, Z] = P(a, b);
          mask[(((Z - HX) / st) | 0) * MN + (((X - HX) / st) | 0)] = 0;
        }
      So.dock.push({ x: px, z: pz, nx, nz, w, L });
    }
    /* ---- the outlines ---- */
    for (const g of d.land)
      for (let k = 0; k < g.length; k++) {
        const r = g[k],
          o = [];
        for (let i = 0; i < r.length; i += 2) {
          const x0 = r[i],
            z0 = r[i + 1],
            x1 = r[(i + 2) % r.length],
            z1 = r[(i + 3) % r.length],
            l = Math.hypot(x1 - x0, z1 - z0),
            far = Math.max(Math.abs(x0), Math.abs(z0), Math.abs(x1), Math.abs(z1)) > 26000,
            n = far ? 1 : Math.max(1, Math.ceil(l / 24));
          for (let q = 0; q < n; q++) {
            const x = mix(x0, x1, q / n),
              z = mix(z0, z1, q / n);
            /* the terrace of the ball */
            const bx = x - Vs.P0.orb[0],
              bz = z - Vs.P0.orb[1],
              br = Math.hypot(bx, bz);
            if (br < 330 && bz > -60) {
              const f = mix(br, 172 + 5 * Math.sin(Math.atan2(bz, bx) * 3), ss(-60, -10, bz)) / br;
              o.push(Vs.P0.orb[0] + bx * f, Vs.P0.orb[1] + bz * f);
              continue;
            }
            /* straight parts that do not move need no points */
            if (q && So.w(x, z) < 0.004) continue;
            const e = off(x, z);
            o.push(x + e[0], z + e[1]);
          }
        }
        g[k] = o;
      }
    /* ---- the map: land and water follow, what the land is made of stays ---- */
    let old = mask.slice();
    const near = nearMask(kind, W, N);
    const at = (x, z) => old[clamp(((z - HX) / st) | 0, 0, MN - 1) * MN + clamp(((x - HX) / st) | 0, 0, MN - 1)];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        if (!near[j * N + i]) continue;
        for (let b = 0; b < per; b++)
          for (let a = 0; a < per; a++) {
            const o = (j * per + b) * MN + i * per + a,
              x = HX + (i * per + a + 0.5) * st,
              z = HX + (j * per + b + 0.5) * st;
            let e = off(x, z);
            for (let q = 0; q < 5; q++) e = off(x - e[0], z - e[1]);
            const c = at(x - e[0], z - e[1]);
            mask[o] = c === 0 ? 0 : old[o] || c;
          }
      }
    /* the quay of the great ball is a round terrace, not the corner of a wall */
    {
      const [cx, cz] = Vs.P0.orb,
        i0 = ((cx - HX) / st) | 0,
        j0 = ((cz - HX) / st) | 0,
        n = Math.ceil(420 / st);
      for (let b = -n; b <= n; b++)
        for (let a = -n; a <= n; a++) {
          const x = a * st,
            z = b * st,
            r = Math.hypot(x, z);
          if (z > -12 && r < 330) mask[(j0 + b) * MN + i0 + a] = r < 172 + 5 * Math.sin(Math.atan2(z, x) * 3) ? mask[(j0 + b) * MN + i0 + a] || 1 : 0;
        }
    }
    /* ---- metres to the water line, inland positive ---- */
    const M = MN >> 1,
      A = new Float32Array(M * M).fill(99),
      // The old mask was a private Uint8Array copy. Its samples are no
      // longer needed, and its backing buffer fits the half-size float grid.
      B = new Float32Array(old.buffer, old.byteOffset, M * M).fill(99),
      T = new Uint8Array(M * M * 2);
    old = null;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const c = mask[j * 2 * MN + i * 2] === 0;
        (c ? A : B)[j * M + i] = 0;
      }
    sweep(A, M);
    sweep(B, M);
    const m2 = st * 2;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const o = j * M + i,
          v = A[o] > 0 ? (A[o] - 0.5) * m2 : -(B[o] - 0.5) * m2;
        T[o * 2] = clamp(Math.round(128 + v), 0, 255);
        /* the city beach: sand as far as it reaches, and the upper half of the second channel says so */
        // Offshore/inland texels already have zero in the new texture’s second channel.
        if (!(Math.abs(v) < 130)) continue;
        const bx = HX + (i + 0.5) * m2,
          bz = HX + (j + 0.5) * m2,
          bk = Bc.k(bx, bz);
        if (bk > 0.4 && v > 0 && v < Bc.W)
          for (const q of [0, 1, MN, MN + 1]) if (mask[j * 2 * MN + i * 2 + q] === 1) mask[j * 2 * MN + i * 2 + q] = 3;
        T[o * 2 + 1] = Math.round(bk > 0.02 ? 127 + 128 * bk : 127 * So.w(bx, bz));
      }
    const t = new THREE.DataTexture(T, M, M, THREE.RGFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = !0;
    G.u.tBk.value = t;
    So.sd = (x, z) => {
      const u = clamp((x - HX) / m2 - 0.5, 0, M - 1.01),
        v = clamp((z - HX) / m2 - 0.5, 0, M - 1.01),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        o = (j * M + i) * 2;
      return mix(mix(T[o], T[o + 2], a), mix(T[o + M * 2], T[o + M * 2 + 2], a), b) - 128;
    };
  };
  /* ---- the bank itself: from the edge of the land down under the water; edges: [ax, az, cx, cz, ...] with the land to the left ---- */
  So.bank = (rings) => {
    let count = 0, o = 0;
    // Each visible segment emits two profiles. Cache the same width test
    // and write final attributes without transient growable vertex arrays.
    const elig = rings.map((r) => {
      const n = r.length,
        ok = r.map((p) => So.w(p.x, p.y) > 0.3);
      for (let i = 0; i < n; i++) if (ok[i] && ok[(i + 1) % n]) count++;
      return ok;
    });
    const prof = [
        [0, 4],
        [0.1, 3.75],
        [0.3, 2.75],
        [0.52, 1.35],
        [0.72, 0.3],
        [1, -2.2],
      ],
      P = new Float32Array(count * prof.length * 6),
      U = new Float32Array(count * prof.length * 4),
      I = [],
      RK = [];
    for (let k0 = 0; k0 < rings.length; k0++) {
      const r = rings[k0],
        n = r.length,
        ok = elig[k0],
        nx = new Float64Array(n * 2),
        wd = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const a = r[(i + n - 1) % n],
          b = r[(i + 1) % n],
          l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        nx[i * 2] = (b.y - a.y) / l;
        nx[i * 2 + 1] = -(b.x - a.x) / l;
        wd[i] = Bc.k(r[i].x, r[i].y) * 34 +
          9 +
          25 * clamp(0.5 + 0.75 * n2(r[i].x / 150, r[i].y / 150, 81), 0, 1) +
          5 * n2(r[i].x / 34, r[i].y / 34, 82);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (!ok[i] || !ok[j]) continue;
        const start = o;
        for (const k of [i, j]) {
          const w = Math.max(6, wd[k]);
          for (const [f, y] of prof) {
            const p = o * 3,
              u = o * 2;
            P[p] = r[k].x + nx[k * 2] * f * w;
            P[p + 1] = y;
            P[p + 2] = r[k].y + nx[k * 2 + 1] * f * w;
            U[u] = f;
            U[u + 1] = w;
            o++;
          }
        }
        const K = prof.length;
        for (let q = 0; q < K - 1; q++) I.push(start + q, start + q + 1, start + K + q + 1, start + q, start + K + q + 1, start + K + q);
        /* rocks where it is steep */
        if (wd[i] < 22 && !Bc.k(r[i].x, r[i].y)) {
          const m = hashI(r[i].x | 0, r[i].y | 0, 5) < 0.75 ? 2 + ((3 * hashI(r[i].x | 0, r[i].y | 0, 6)) | 0) : 0;
          for (let q = 0; q < m; q++) {
            const t = hashI(r[i].x | 0, r[i].y | 0, 11 + q),
              f = 0.35 + 0.5 * hashI(r[i].x | 0, r[i].y | 0, 21 + q),
              s = 0.8 + 2.3 * hashI(r[i].x | 0, r[i].y | 0, 31 + q) ** 2;
            RK.push(mix(r[i].x, r[j].x, t) + nx[i * 2] * f * wd[i], mix(r[i].y, r[j].y, t) + nx[i * 2 + 1] * f * wd[i], s, t);
          }
        }
      }
    }
    if (!P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(I);
    const VC = 'varying vec3 vP,vN;',
      SH = `${VC}varying vec2 vU;
void main(){vec2 p=vP.xz;float D=length(vP-uCam),px=max(length(fwidth(p))*.7,1e-3);gL=log2(px);vec3 dx=dFdx(vP),dy=dFdy(vP),n=normalize(cross(dy,dx));if(n.y<0.)n=-n;
 float n1=FB(p,.31),n2=VN(p,2.1),big=FB(p+77.,.011),h=vP.y+(n1-.5)*1.5+(n2-.5)*.5,bch=smoothstep(33.,42.,vU.y),rk=smoothstep(26.,13.,vU.y+(big-.5)*16.);
 vec3 gr=mix(vec3(.06,.09,.032),vec3(.13,.155,.062),n1)*(.7+.5*n2),sa=mix(vec3(.4,.33,.225),vec3(.52,.445,.32),n1)*(.88+.2*n2),st=mix(vec3(.1,.098,.092),vec3(.27,.255,.23),FB(p,.9))*(.6+.75*n2);
 vec3 lo=mix(sa,st,rk),a=mix(lo,gr,smoothstep(2.3,3.35,h)*(1.-bch));/* earth where the turf breaks off */a=mix(a,mix(vec3(.16,.115,.075),vec3(.27,.21,.145),n2),smoothstep(.55,.0,abs(h-2.55))*.75*(1.-bch));
 /* weed and wet at the water line, swash that comes and goes */float wv=.35+.28*sin(uT*.55+vn(p*.03)*9.)+(n1-.5)*.5,wet=smoothstep(wv+1.1,wv+.1,vP.y);a*=1.-.52*wet;a=mix(a,vec3(.05,.065,.03),rk*smoothstep(.9,.3,abs(vP.y-.6))*.5);
 float fo=smoothstep(.34,.05,abs(vP.y-wv))*smoothstep(.42,.62,vn(p*1.3+uT*.25)*.6+vn(p*3.7)*.4+.12);
 vec3 bp=(vec3(VN(p,1.3+rk*.9),0.,VN(p+31.,1.3+rk*.9))-vec3(.5,0.,.5))*smoothstep(1.4,.2,px)*mix(.7,2.2,rk);n=normalize(n+bp);
 float ao=skyAO(vP,vec3(0.,1.,0.))*mix(1.,.62+.6*n2,rk),sv=sunVis(vP,vec3(0.,1.,0.));a*=1.-.9*burnt(vP);if(uWet>0.)a*=1.-.3*uWet;
 vec3 c=litv(a,vP,n,ao,sv);vec3 V=normalize(vP-uCam),R=reflect(V,n);c+=wet*(.04+.6*pow(1.-max(-V.y,0.),4.))*skyL(vec3(R.x,abs(R.y)+.02,R.z))*.6;c=mix(c,vec3(.75)/PI*(uSunC*max(uSun.y,0.)*sv+uAmb),fo*.7);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
    const m = new THREE.Mesh(
      g,
      G.mat(
        `${VC}varying vec2 vU;void main(){vP=position;vU=uv;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        SH,
        {
          side: THREE.DoubleSide,
        },
      ),
    );
    m.frustumCulled = !1;
    City.group.add(m);
    So.mesh = m;
    if (RK.length) {
      const q = new THREE.InstancedBufferGeometry(),
        b = new THREE.IcosahedronGeometry(1, G.level > 1 ? 1 : 0);
      q.setAttribute('position', b.attributes.position);
      q.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(RK), 4));
      q.instanceCount = RK.length / 4;
      const o = new THREE.Mesh(
        q,
        G.mat(
          `${VC}attribute vec4 iA;varying float vR;void main(){vec3 d=position;float D=distance(uCam.xz,iA.xy);if(D>2600.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=.72+.5*h1(floor(d.xy*9.+iA.w*77.)+floor(d.z*9.));vec3 p=d*k*vec3(1.25,.72,1.);float a=iA.w*40.,c=cos(a),s=sin(a);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);vP=vec3(iA.x,.55+.5*sin(iA.w*50.),iA.y)+p*iA.z;vR=iA.w;vN=d;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          `${VC}${Surfaces.mat}varying float vR;void main(){vec3 dx=dFdx(vP),dy=dFdy(vP),n=normalize(cross(dx,dy));if(dot(n,vP-uCam)>0.)n=-n;float px=max(length(fwidth(vP.xz)),1e-3);gL=log2(px);vec3 q=vP*.7;float a1=T3(q*.31).g,b1=T3(q*1.1).b;vec3 a=mix(vec3(.11,.105,.098),vec3(.3,.285,.26),a1*.6+b1*.4)*(.8+.4*vR);a=mix(a,vec3(.05,.06,.035),smoothstep(1.,.2,vP.y)*.7);
#ifdef TK_MAT
 {vec3 w=abs(n),kc,kn;vec2 uv=w.y>max(w.x,w.z)?vP.xz:w.x>w.z?vP.zy:vP.xy;kn=scan(6.,uv+vR*9.,2.6,px,kc);a*=mix(vec3(1.),kc,.7)*1.25;n=normalize(n+(w.y>max(w.x,w.z)?vec3(kn.x,0.,-kn.y):w.x>w.z?vec3(0.,kn.y,kn.x):vec3(kn.x,kn.y,0.))*1.1);}
#else
 n=normalize(n+(vec3(a1,b1,T3(q*1.7).r)-.5)*.7);
#endif
 float ao=skyAO(vP,vec3(0.,1.,0.))*(.55+.45*smoothstep(-.2,1.6,vP.y)),sv=sunVis(vP,n);vec3 c=litv(a,vP,n,ao,sv);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
      o.frustumCulled = !1;
      City.group.add(o);
      So.rocks = RK.length / 4;
    }
  };
}
