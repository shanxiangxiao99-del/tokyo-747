/* How a building really comes down. Every corner of every room is a point with weight; columns, beams, floors and bracing hold them together.
   Loads are followed from the roof to the ground all the time. A storey that carries more than it can gives way room by room, its neighbours take over
   the load or follow, floors sag, the part above leans to the side that lost its columns, and whatever comes down crushes what is below.
   Nothing here is scripted: where it falls depends only on where it was hit. */
const Fw = { L: [], on: 0 };
{
  const { X, Q, ST, TY, act, kill, loosen, spill, mid, mCell, wake, heap, piece } = Bd.I,
    rn = () => Math.random() - 0.5,
    hs = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    LV = G.level;
  /* column, bracing, beam, floor: how stiff, how much they stretch and shorten before they break */
  const p0 = V3(),
    p1 = V3(),
    v0 = V3(),
    v1 = V3(),
    q0 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4();
  Fw.can = (B) => LV > 0 && !B.hou && B.st < 6.6 && B.ny > 1 && B.nx * B.nz * B.ny < 9000;
  /* first non-finite value seen anywhere in the fall data flow, kept for
     diagnosis (lab/console: Fw.nanFirst()). Guards below only ever fire on
     values that are already broken; finite physics is untouched. The one
     observed case (house style 2 low, 1 piece) never reproduced, so the
     record names the birth place instead of guessing: solve weight/node,
     weigh (u/w), loads eccentricity, balance (centroid/inertia),
     bodyStep state, pose, foot. */
  let nanFirst = null;
  Fw.nanFirst = () => nanFirst;
  const noteNan = (where, F, extra) => {
    if (!nanFirst) nanFirst = { where, x: F?.B?.x, z: F?.B?.z, t: G.t, ...extra };
  };
  /* ---------- the skeleton ---------- */
  let born = 0;
  const make = (B) => {
    const { nx, nz, ny, su, sv, ys } = B,
      a = nx + 1,
      b = nz + 1,
      M = a * b,
      N = nx * nz,
      n = M * (ny + 1),
      F = {
        B,
        a,
        b,
        M,
        N,
        n,
        nx,
        nz,
        ny,
        /* 64 bits: some kilometres from the middle of the map 32 are half a millimetre coarse, and h later that looks like half a metre a second: nothing ever came to rest */
        P: new Float64Array(n * 3),
        O: new Float64Array(n * 3),
        R: new Float64Array(n * 3),
        w: new Float32Array(n),
        m: new Float32Array(n),
        s: new Float32Array(n).fill(1),
        sT: new Float32Array(n).fill(1),
        bk: new Uint8Array(N * ny),
        mv: new Uint8Array(N * ny),
        dm: new Float32Array(N * ny),
        cp: new Float32Array(N * ny),
        col: new Int32Array(n).fill(-1),
        t: 0,
        /* houses struck in the same picture do not all count in the same picture ever after (Muse) */
        at: 0.0125 * (++born % 4),
        sk: born % 3,
        k9: born % 4,
        quiet: 0,
        up: 1,
        h: 1 / 480,
        dirty: 1,
        fall: 0,
        ev: 0,
        big: 0,
        base: B.on ? 1 : 0,
        j0: 0,
        lo: 0,
        wv: undefined, wob: undefined, live: undefined, own: undefined, gl: undefined, wk: undefined, crit: undefined, go: undefined, nb: undefined,
        sA: undefined, sC: undefined, sn: undefined, sv: undefined, sj: undefined, cx: undefined, cz: undefined, mx: undefined, sp: undefined,
        hit: undefined, gw: undefined, fo: undefined, dk: undefined, mi: undefined, rid: undefined, ash: undefined, asb: undefined,
        tp: undefined, bp: undefined, pn: undefined, free: undefined, dt: undefined, asr: undefined, asg: undefined, arm: undefined, rn: undefined,
        lean: undefined, hold: undefined, gn: undefined, done: undefined, tlt: undefined, tick: undefined, slow: undefined, sag: undefined,
        fy: undefined, cut: undefined, bad: undefined, fly: 0, got: 0, tk: 0, id: undefined, buf: null, S0: undefined, wk1: undefined, sd: 0, br: 0, lim: 0, gr: 0, lt: 0,
      },
      { P, O, R } = F;
    for (let j = 0, i3 = 0; j <= ny; j++)
      for (let l = 0; l <= nz; l++)
        for (let i = 0; i <= nx; i++, i3 += 3) {
          const u = -B.w / 2 + i * su,
            v = -B.d / 2 + l * sv;
          P[i3] = O[i3] = R[i3] = B.x + B.c * u - B.s * v;
          P[i3 + 1] = O[i3 + 1] = R[i3 + 1] = B.y0 + ys[j];
          P[i3 + 2] = O[i3 + 2] = R[i3 + 2] = B.z + B.s * u + B.c * v;
        }
    /* the parts that carry, storey by storey from the ground up */
    const nc = ny * (M + 2 * (nx * b + a * nz) + N),
      A = (F.A = new Int32Array(nc)),
      E = (F.E = new Int32Array(nc)),
      T = (F.T = new Uint8Array(nc)),
      L0 = (F.L0 = new Float32Array(nc)),
      LM = (F.LM = new Float32Array(nc)),
      C4 = (F.C4 = new Int32Array(nc * 4).fill(-1));
    F.ON = new Uint8Array(nc).fill(1);
    let k = 0;
    const cell = (i, l, j) => (i < 0 || l < 0 || j < 0 || i >= nx || l >= nz || j >= ny ? -1 : (j * nz + l) * nx + i),
      add = (t, p, q, c) => {
        A[k] = p;
        E[k] = q;
        T[k] = t;
        L0[k] = Math.hypot(R[q * 3] - R[p * 3], R[q * 3 + 1] - R[p * 3 + 1], R[q * 3 + 2] - R[p * 3 + 2]);
        LM[k] = 0.75 + 0.55 * hs(k, B.sd * 977);
        for (let i = 0; i < c.length; i++) C4[k * 4 + i] = c[i];
        k++;
      };
    for (let j = 0; j < ny; j++) {
      const lo = j * M,
        hi = lo + M;
      for (let l = 0; l <= nz; l++)
        for (let i = 0; i <= nx; i++) {
          const q = l * a + i;
          F.col[hi + q] = k;
          add(0, lo + q, hi + q, [cell(i - 1, l - 1, j), cell(i, l - 1, j), cell(i - 1, l, j), cell(i, l, j)]);
        }
      for (let l = 0; l <= nz; l++)
        for (let i = 0; i < nx; i++) {
          const q = l * a + i,
            f = (i + j + l) & 1;
          add(1, lo + q + f, hi + q + 1 - f, [cell(i, l - 1, j), cell(i, l, j)]);
        }
      for (let l = 0; l < nz; l++)
        for (let i = 0; i <= nx; i++) {
          const q = l * a + i,
            f = (i + j + l) & 1;
          add(1, lo + q + f * a, hi + q + (1 - f) * a, [cell(i - 1, l, j), cell(i, l, j)]);
        }
      for (let l = 0; l <= nz; l++)
        for (let i = 0; i < nx; i++) {
          const q = hi + l * a + i;
          add(2, q, q + 1, [cell(i, l - 1, j), cell(i, l, j), cell(i, l - 1, j + 1), cell(i, l, j + 1)]);
        }
      for (let l = 0; l < nz; l++)
        for (let i = 0; i <= nx; i++) {
          const q = hi + l * a + i;
          add(2, q, q + a, [cell(i - 1, l, j), cell(i, l, j), cell(i - 1, l, j + 1), cell(i, l, j + 1)]);
        }
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          const q = hi + l * a + i,
            f = (i + j + l) & 1;
          add(3, q + f, q + a + 1 - f, [cell(i, l, j), cell(i, l, j + 1)]);
        }
    }
    F.nc = k;
    F.lim = Math.min(su, sv) * 0.72;
    F.gr = GY + 0.4;
    F.per = k / ny;
    F.W = new Float32Array(ny);
    /* what every room has to carry when all is well, and how much more it can take */
    const sf = [1.75, 1.95, 3, 2.25][B.tp ?? 1] * (B.st > 5.5 ? 1.25 : 1);
    F.sf = sf;
    /* what a struck house can bear beyond that: beams and floors hang on to what still stands (real frames lose a third of a storey and stay up). A deadly blow (fell) takes it away */
    F.rs = 2.2;
    let above = tierW(B);
    for (let j = ny - 1; j >= 0; j--) {
      let c = 0;
      for (let i = 0; i < N; i++) if (B.id[j * N + i] >= 0 || B.cs[j * N + i]) c++;
      const wt = mCell(B, j * N);
      F.W[j] = wt;
      above += wt * c;
      for (let i = 0; i < N; i++) F.cp[j * N + i] = (sf * above * (0.8 + 0.4 * hs(j * N + i, B.sd * 331))) / Math.max(1, c);
    }
    weigh(F);
    B.F = F;
    Fw.L.push(F);
    Fw.L.sort((p, q) => p.B.y0 - q.B.y0);
    return F;
  };
  const tiers = (B) => (B.grp.length > 1 ? B.grp.filter((T) => T.on === B && T.left) : []);
  const tierW = (B) => {
    let m = 0;
    for (const T of tiers(B)) m += T.left * mCell(T, 0) + tierW(T);
    return m;
  };
  /* mass of every corner; one that has lost all its rooms drops out */
  const weigh = (F) => {
    const { B, m, w, N, M, a, nx, nz, ny } = F;
    m.fill(0);
    for (let j = 0, c = 0; j < ny; j++) {
      const q1 = F.W[j] / 8 || mCell(B, j * N) / 8;
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++, c++) {
          if (!B.cs[c]) continue;
          const p = j * M + l * a + i;
          const q = B.cs[c] === 3 ? q1 * 0.4 : q1;
          m[p] += q;
          m[p + 1] += q;
          m[p + a] += q;
          m[p + a + 1] += q;
          m[p + M] += q;
          m[p + M + 1] += q;
          m[p + M + a] += q;
          m[p + M + a + 1] += q;
        }
    }
    let u = F.W[0] || 1;
    if (!isFinite(u)) {
      noteNan('weigh-u', F, { u });
      u = 1;
    }
    for (let i = 0; i < F.n; i++) {
      const wi = m[i] > 0 && (i >= M || F.free?.[i]) ? u / m[i] : 0;
      /* a subnormal corner mass makes wi Infinity, which solve's
         !(ws > 0) gate passes and turns into NaN corrections */
      if (!isFinite(wi)) noteNan('weigh-w', F, { i, m: m[i], u });
      w[i] = isFinite(wi) ? wi : 0;
    }
    if (F.tp) for (let i = F.tp.j * M; i < F.n; i++) w[i] = 0;
    F.wv = (F.wv || 0) + 1;
  };
  /* a part holds only as long as one of the rooms beside it is there; columns and bracing only beside a room that still carries */
  const refresh = (F) => {
    const { ON, T, C4, nc, bk } = F,
      cs = F.B.cs;
    for (let k = 0; k < nc; k++) {
      if (!ON[k]) continue;
      let ok = 0;
      for (let i = k * 4, e = i + 4; i < e; i++) {
        const c = C4[i];
        if (c >= 0 && cs[c] && (T[k] > 1 || !bk[c])) {
          ok = 1;
          break;
        }
      }
      if (!ok) ON[k] = 0;
    }
    weigh(F);
    F.dirty = 0;
  };
  Fw.touch = (B) => {
    const F = B.F || (Fw.can(B) ? make(B) : null);
    if (!F) return null;
    F.up = 1;
    F.quiet = 0;
    F.dirty = 1;
    return F;
  };
  /* the blow of the aircraft: the whole tower takes it up and sways */
  Fw.push = (B, p, dv, got) => {
    const F = Fw.touch(B);
    if (!F) return;
    const { P, O, w, m, n } = F;
    let sm = 0;
    const L = [];
    for (let i = F.M; i < n; i++) {
      if (!w[i]) continue;
      const dx = P[i * 3] - p.x,
        dy = P[i * 3 + 1] - p.y,
        dz = P[i * 3 + 2] - p.z,
        e = Math.exp(-(dx * dx + dy * dy * 0.7 + dz * dz) / 150);
      if (e < 0.03) continue;
      sm += e * m[i];
      L.push(i, e);
    }
    if (!sm) return;
    F.wob = 6;
    F.live = 1;
    F.lo = 0;
    const k = (Math.min(0.16 * got, sm * 0.012) / sm) * F.h;
    for (let q = 0; q < L.length; q += 2) {
      const i = L[q] * 3,
        e = L[q + 1] * k;
      O[i] -= dv.x * e;
      O[i + 1] -= dv.y * e * 0.4;
      O[i + 2] -= dv.z * e;
    }
  };
  /* ---------- who carries what ---------- */
  const up = new Float32Array(4096),
    q = new Float32Array(4096),
    al = new Uint8Array(4096),
    cS = new Float32Array(4096);
  const loads = (F, dt) => {
    const { B, N, nx, nz, ny, M, a, bk, dm, cp, P, O, w } = F,
      cs = B.cs;
    up.fill(0, 0, N);
    /* what stands on its roof */
    for (const T of F.tp ? [] : tiers(B)) {
      const fp = (T.fp ??= under(B, T)),
        W = T.left * mCell(T, 0) + tierW(T),
        L = fp.filter((c) => cs[c]);
      for (const c of L) up[c % N] += W / L.length;
    }
    let crit = 0,
      worst = 0,
      wj = -1;
    for (let j = ny - 1; j >= 0; j--) {
      /* a part that goes over as one carries itself */
      if (F.tp && j >= F.tp.j - 1) continue;
      const wt = F.W[j],
        o = j * N;
      let n = 0,
        tot = 0,
        lost = 0,
        lx = 0,
        lz = 0,
        sx = 0,
        sz = 0;
      for (let i = 0; i < N; i++) {
        q[i] = 0;
        al[i] = cs[o + i] && !bk[o + i] ? 1 : 0;
        if (al[i]) {
          n++;
          sx += i % nx;
          sz += (i / nx) | 0;
        }
      }
      for (let i = 0; i < N; i++) {
        const L = up[i] + (cs[o + i] ? (cs[o + i] === 3 ? wt * 0.4 : wt) : 0);
        if (!L) continue;
        const u = i % nx,
          v = (i / nx) | 0;
        tot += L;
        lx += L * u;
        lz += L * v;
        if (al[i]) {
          q[i] += L;
          continue;
        }
        /* the rooms next to a gap take over, the nearest most. Rings to 7,
           not 3: load over a wider gap used to vanish outright (not
           redistributed, not crushing anything), so a storey with a big
           hole under-read its own load and buckled late or never. The
           search still stops at the first ring that has support, so the
           common case costs the same; only wide gaps scan further.
           Wider still (no support within 7 cells) the load is not
           dropped either: it is pooled below and shared over the
           storey's surviving supports in proportion to what they
           already carry -- the floor diaphragm spanning the hole --
           instead of widening the ring search without bound, whose
           cost grows with the square of the hole width per gap cell. */
        let s = 0;
        for (let r = 1; r < 8 && !s; r++) {
          for (let pass = 0; pass < 2; pass++)
            for (let dv = -r; dv <= r; dv++)
              /* only the ring itself, in the same order, not the whole square each time */
              for (let du = -r, st = dv === -r || dv === r ? 1 : 2 * r; du <= r; du += st) {
                const uu = u + du,
                  vv = v + dv;
                if (uu < 0 || vv < 0 || uu >= nx || vv >= nz) continue;
                const k = vv * nx + uu;
                if (!al[k]) continue;
                const e = du && dv ? 0.5 : 1;
                if (!pass) s += e;
                else q[k] += (L * e) / s;
              }
        }
        if (!s) lost += L;
      }
      if (lost > 0 && n > 0) {
        let base = 0;
        for (let i = 0; i < N; i++) if (al[i]) base += q[i];
        for (let i = 0; i < N; i++)
          if (al[i]) q[i] += base > 0 ? (lost * q[i]) / base : lost / n;
      }
      if (!n) {
        if (!F.tp && tot > 0 && ny - j > 4) (worst = 99), (wj = j);
        up.fill(0, 0, N);
        continue;
      }
      /* off centre: the far edge is relieved, the near edge pressed */
      sx /= n;
      sz /= n;
      /* tot 0 (a weightless storey: zero height or zero plan) made ex/ez
         0/0=NaN, and up[] then carried NaN to every storey below */
      let ex = tot > 0 ? lx / tot - sx : 0,
        ez = tot > 0 ? lz / tot - sz : 0;
      /* tot/lx overflow makes ex NaN: recording it was not enough,
         k below turned NaN and up[] carried it to every storey */
      if (!isFinite(ex + ez)) {
        noteNan('loads-eccentricity', F, { j, tot, n });
        ex = ez = 0;
      }
      let ix = 0,
        iz = 0;
      for (let i = 0; i < N; i++)
        if (al[i]) {
          ix += ((i % nx) - sx) ** 2;
          iz += (((i / nx) | 0) - sz) ** 2;
        }
      ix = Math.max(ix / n, 0.4);
      iz = Math.max(iz / n, 0.4);
      const av = tot / n;
      /* not one room but the whole storey: what is above comes down as one */
      if (!F.tp && ny - j > 4) {
        let cap = 0;
        for (let i = 0; i < N; i++)
          if (al[i]) {
            const c = o + i,
              E = cs[c] === 2 ? B.el.get(c) : null;
            cap += cp[c] * (cs[c] === 2 ? (E ? 0.2 + 0.8 * Math.min(1, E.e.length / Math.max(1, E.n0)) : 0.2) : 1);
          }
        cap *= F.rs;
        if (tot > cap * 1.03 && tot / (cap + 1) > worst) {
          worst = tot / (cap + 1);
          wj = j;
        }
      }
      for (let i = 0; i < N; i++) {
        if (!al[i]) {
          up[i] = 0;
          continue;
        }
        const k = clamp(1 + (ex * ((i % nx) - sx)) / ix + (ez * (((i / nx) | 0) - sz)) / iz, 0, 5),
          L = 0.5 * q[i] + 0.5 * av * k,
          c = o + i;
        up[i] = L;
        /* weight that comes down fast counts many times */
        const t = (o / N + 1) * M + ((i / nx) | 0) * a + (i % nx),
          b0 = (t - M) * 3 + 1,
          b1 = b0 + (a + 1) * 3,
          vy = (P[t * 3 + 1] - O[t * 3 + 1] + P[(t + a + 1) * 3 + 1] - O[(t + a + 1) * 3 + 1] - (P[b0] - O[b0] + P[b1] - O[b1])) / (2 * F.h),
          dy = w[t] ? 1 + Math.max(0, -vy - 0.35) * 1.1 : 1;
        let cc = cp[c] * F.rs;
        if (cs[c] === 2) {
          const E = B.el.get(c);
          cc *= E ? 0.2 + 0.8 * Math.min(1, E.e.length / Math.max(1, E.n0)) : 0.2;
        }
        /* cc can be 0 when the capacity sum above is 0: L*dy/0 is
           Infinity (overload, buckles) but 0/0 is NaN, which would
           poison dm[c] forever (NaN > 1 is false, never buckles,
           never recovers). Keep the overload, drop the NaN. */
        const r = cc > 0 ? (L * dy) / cc : L > 0 ? Infinity : 0;
        if (r > 1) {
          dm[c] += dt * Math.min(14, 0.35 + (r - 1) * 1.7) * (0.6 + 0.8 * Math.random());
          crit = Math.max(crit, dm[c]);
          if (dm[c] > 1) buckle(F, c);
        }
      }
    }
    F.crit = crit;
    if (wj >= 0) {
      /* it groans for a moment, then it goes */
      F.go = (F.go || 0) + dt * (worst > 3 ? 4 : 1);
      /* and one sees it: panes burst and plaster trickles out of the storey that is about to give way */
      if ((F.gn = (F.gn || 0) - dt) < 0) {
        F.gn = 0.12;
        const c = wj * F.N + ((Math.random() * F.N) | 0);
        if (cs[c] && cs[c] !== 3 && edge(F, c)) {
          const p = where(F, c, p0).clone();
          if (isFinite(p.x + p.y + p.z) && Bd.near(p.x, p.y, p.z) < 500) {
            const w = { x: ((p.x - B.x) / (B.w || 1)) * 5, y: 0.5, z: ((p.z - B.z) / (B.d || 1)) * 5 };
            Gt.burst('glass', p, w, 18, 2.4, { r: B.su });
            Gt.burst('stone', p, w, 8, 1.6, { r: B.su });
          }
        }
      }
      if (F.go > (F.gw ??= 0.25 + 0.5 * Math.random())) {
        const S = joined(F, wj);
        if (S) release(F, wj, S);
        else if (F.go > F.gw + 3.5) release(F, wj);
      }
    } else F.go = 0;
    if (F.dirty) refresh(F);
    /* what each corner still stands on: straight down, or held by the floor beside it for a room or two */
    const { sT } = F;
    if (!F.base) for (let i = 0; i < M; i++) sT[i] = 1;
    for (let j = 0; j < ny; j++) {
      const o = j * N;
      for (let i = 0; i < N; i++) {
        const p = j * M + ((i / nx) | 0) * a + (i % nx);
        cS[i] = cs[o + i] && cs[o + i] !== 3 && !bk[o + i] ? (sT[p] + sT[p + 1] + sT[p + a] + sT[p + a + 1]) / 4 : 0;
      }
      for (let pass = 0; pass < 2; pass++)
        for (let i = 0; i < N; i++) {
          if (!cs[o + i] || cs[o + i] === 3) continue;
          const u = i % nx;
          let e = 0;
          if (u && cs[o + i - 1]) e = cS[i - 1];
          if (u < nx - 1 && cs[o + i + 1]) e = Math.max(e, cS[i + 1]);
          if (i >= nx && cs[o + i - nx]) e = Math.max(e, cS[i - nx]);
          if (i < N - nx && cs[o + i + nx]) e = Math.max(e, cS[i + nx]);
          if (e - 0.38 > cS[i]) cS[i] = e - 0.38;
        }
      for (let l = 0; l <= nz; l++)
        for (let i = 0; i <= nx; i++) {
          let e = 0;
          if (i && l) e = cS[(l - 1) * nx + i - 1];
          if (i < nx && l) e = Math.max(e, cS[(l - 1) * nx + i]);
          if (i && l < nz) e = Math.max(e, cS[l * nx + i - 1]);
          if (i < nx && l < nz) e = Math.max(e, cS[l * nx + i]);
          sT[(j + 1) * M + l * a + i] = e > 0.93 ? 1 : e;
        }
    }
  };
  /* rooms of B's top storey that lie under T */
  const under = (B, T) => {
    const L = [],
      o = (B.ny - 1) * B.nx * B.nz;
    for (let c = 0; c < B.nx * B.nz; c++) {
      mid(B, o + c, p0);
      const dx = p0.x - T.x,
        dz = p0.z - T.z;
      if (Math.abs(T.c * dx + T.s * dz) < T.w / 2 + 1 && Math.abs(-T.s * dx + T.c * dz) < T.d / 2 + 1) L.push(o + c);
    }
    if (!L.length) for (let c = 0; c < B.nx * B.nz; c++) L.push(o + c);
    return L;
  };
  /* ---------- what one sees and hears when something gives way ---------- */
  const where = (F, c, o) => {
    const { P, M, a, nx, N } = F,
      j = (c / N) | 0,
      i = c % N,
      p = j * M + ((i / nx) | 0) * a + (i % nx);
    let x = 0,
      y = 0,
      z = 0;
    for (const k of [p, p + 1, p + a, p + a + 1, p + M, p + M + 1, p + M + a, p + M + a + 1]) {
      x += P[k * 3];
      y += P[k * 3 + 1];
      z += P[k * 3 + 2];
    }
    return o.set(x / 8, y / 8, z / 8);
  };
  const speed = (F, c, o) => {
    const { P, O, M, a, nx, N } = F,
      j = (c / N) | 0,
      i = c % N,
      p = j * M + ((i / nx) | 0) * a + (i % nx);
    let x = 0,
      y = 0,
      z = 0;
    for (const k of [p, p + a + 1, p + M + 1, p + M + a]) {
      x += P[k * 3] - O[k * 3];
      y += P[k * 3 + 1] - O[k * 3 + 1];
      z += P[k * 3 + 2] - O[k * 3 + 2];
    }
    return o.set(x, y, z).multiplyScalar(1 / (4 * F.h));
  };
  const edge = (F, c) => {
    const i = c % F.N,
      u = i % F.nx,
      v = (i / F.nx) | 0;
    return u === 0 || v === 0 || u === F.nx - 1 || v === F.nz - 1;
  };
  let sndT = 0;
  const noise = (k, p, v, r, gap = 0.05) => {
    if (G.t - sndT < gap && G.t >= sndT) return;
    sndT = G.t;
    Snd.at(k, p, G.cam.position, v, r);
  };
  const buckle = (F, c) => {
    if (F.bk[c]) return;
    F.bk[c] = 1;
    F.dirty = 1;
    F.quiet = 0;
    F.ev++;
    const B = F.B,
      p = where(F, c, p0),
      e = edge(F, c);
    /* columns burst, panes jump out of their frames */
    const n = B.cs[c] === 1 ? B.id[c] : -1;
    if (n >= 0) {
      Bd.at.iP.array[n * 4 + 3] = Math.max(Bd.at.iP.array[n * 4 + 3], 0.7 + 0.25 * Math.random());
      Bd.mk[n >> 6] |= 2;
      Bd.fresh = 1;
    }
    const ox = p.x - B.x,
      oz = p.z - B.z,
      l = Math.hypot(ox, oz) || 1,
      v = { x: (ox / l) * 5, y: -0.5, z: (oz / l) * 5 };
    Gt.burst('chunk', p, v, 12, 5, { r: B.su });
    Gt.burst('stone', p, v, 40, 6, { r: B.su });
    if (e) {
      Gt.burst('glass', { x: p.x + (ox / l) * B.su * 0.5, y: p.y, z: p.z + (oz / l) * B.sv * 0.5 }, v, 90, 5, { r: B.su });
      Sh.bits('glass', p, v, 5, 4, { r: B.su, s: 0.32 });
      if (Math.random() < 0.3)
        Fx.emit({ p: p.clone(), v: V3(v.x * 0.8, -0.6, v.z * 0.8), s: 1.6, gs: 3, type: 0, life: 2.6, a: 0.3, c: [0.5, 0.475, 0.43], drag: 1.3 });
    }
    noise(Math.random() < 0.6 ? 'crunch' : 'tear', p, 0.5 + 0.4 * Math.random(), 0.4 + Math.random() * 0.35);
  };
  /* an earthquake, a wave, whatever takes the ground floor: the columns of the storeys around y give way from the side (dx, dz) inwards,
     and the building gets a shove. k: how much of the plan goes at once */
  Fw.fell = (B, y, dx, dz, k = 0.6, push = 0) => {
    const F = Fw.touch(B);
    if (!F) return 0;
    F.rs = 1;
    const { N, nx, nz } = F,
      L = [];
    let j0 = 0;
    while (j0 < F.ny - 1 && B.y0 + B.ys[j0 + 1] < y) j0++;
    for (let j = j0; j < Math.min(F.ny, j0 + 2); j++)
      for (let i = 0; i < N; i++) {
        const c = j * N + i;
        if (!B.cs[c] || F.bk[c]) continue;
        const u = ((i % nx) + 0.5) / nx - 0.5,
          v = (((i / nx) | 0) + 0.5) / nz - 0.5,
          w = u * (B.c * dx + B.s * dz) + v * (-B.s * dx + B.c * dz);
        L.push([w + rn() * 0.25, c]);
      }
    L.sort((p, q) => q[0] - p[0]);
    const n = Math.min(L.length, Math.ceil(L.length * k));
    for (let i = 0; i < n; i++) buckle(F, L[i][1]);
    if (push) {
      const { P, O, w } = F;
      for (let i = F.M; i < F.n; i++)
        if (w[i]) {
          const q = push * F.h * Math.min(1, (P[i * 3 + 1] - B.y0) / 40);
          O[i * 3] -= dx * q;
          O[i * 3 + 2] -= dz * q;
        }
    }
    F.wob = 6;
    F.live = 1;
    F.lo = 0;
    F.dirty = 1;
    B.chk = 1;
    return n;
  };
  /* a wound: only what stands within r of p loses its columns, in the storeys it reaches. Whether the house bears that, its loads say (see loads), nobody else */
  Fw.wound = (B, p, r, k = 0.7) => {
    if (!B || !Fw.can(B)) return 0;
    const F = Fw.touch(B);
    if (!F) return 0;
    const { N, nx } = F,
      dx = p.x - B.x,
      dz = p.z - B.z,
      u0 = B.c * dx + B.s * dz + B.w / 2,
      v0 = -B.s * dx + B.c * dz + B.d / 2,
      y0 = p.y - B.y0;
    let n = 0;
    for (let j = 0; j < F.ny; j++) {
      const h = Math.max(0, B.ys[j] - y0, y0 - B.ys[j + 1]);
      if (h >= r * 0.6) continue;
      for (let i = 0; i < N; i++) {
        const c = j * N + i;
        if (!B.cs[c] || F.bk[c]) continue;
        const u = ((i % nx) + 0.5) * B.su - u0,
          v = (((i / nx) | 0) + 0.5) * B.sv - v0,
          d = Math.hypot(Math.max(0, Math.abs(u) - B.su / 2), Math.max(0, Math.abs(v) - B.sv / 2), h);
        if (d < r && Math.random() < k * (1 - (0.7 * d) / r)) buckle(F, c), n++;
      }
    }
    F.dirty = 1;
    B.chk = 1;
    return n;
  };
  /* ---------- the part above a storey that gives way: one body, not a cloud of rooms.
     It rests on the rooms below it like a heavy table on brittle legs. Every room under its edge pushes back: at first with all the strength its columns have, then, once they
     have buckled, with a quarter of it, until it is squeezed flat and the next one is reached. Where the legs are gone nothing pushes back, so it tips to that side by itself; the
     storeys are crushed one after the other from the cut downwards, a slim one goes over the edge, a broad one comes down nearly upright, and a long one breaks in two on the way.
     The ground, the houses beside it and its own stump push back in the same way, and are crushed in the same way. ---------- */
  const TPL = [],
    r0 = V3(),
    r1 = V3(),
    pp = V3(),
    pv = V3(),
    fF = V3(),
    fT = V3(),
    fu = V3(),
    fc = V3(),
    qd = new THREE.Quaternion();
  const PEAK = 0.045,
    HOLD = 0.15,
    SOFT = 0.32,
    LEFT = 0.46;
  /* where a room stands in the untouched house: middle of its floor */
  const home = (F, c, o, up = 0) => {
    const { R, M, N, a, nx } = F,
      j = (c / N) | 0,
      i = c % N,
      p = (j * M + ((i / nx) | 0) * a + (i % nx)) * 3,
      q = p + (a + 1) * 3;
    o.set((R[p] + R[q]) / 2, R[p + 1], (R[p + 2] + R[q + 2]) / 2);
    if (up) o.y += (R[p + M * 3 + 1] - R[p + 1]) * up;
    return o;
  };
  /* weight, middle and unwieldiness, anew whenever rooms are lost */
  const balance = (g, first) => {
    let m = 0,
      n = 0,
      x = 0,
      y = 0,
      z = 0,
      y0 = 1e9,
      y1 = -1e9;
    const it = (fn) => {
      for (const s of g.L)
        for (let j = s.a; j < s.b; j++) {
          const w = s.F.W[j];
          for (let i = 0, c = j * s.F.N; i < s.F.N; i++, c++) {
            const k = s.F.B.cs[c];
            if (k) fn(home(s.F, c, r0, 0.5), k === 3 ? w * 0.4 : w, k);
          }
        }
      for (const f of g.R) fn(r0.copy(f.c), f.m, 1);
    };
    it((r, w, k) => {
      m += w;
      if (k !== 3) n++;
      x += r.x * w;
      y += r.y * w;
      z += r.z * w;
      if (r.y < y0) y0 = r.y;
      if (r.y > y1) y1 = r.y;
    });
    g.n = n;
    if (!(m > 0)) return;
    x /= m;
    y /= m;
    z /= m;
    /* centroid overflow: g.c would go NaN and pose() -- whose
       guard did not look at g.c -- wrote NaN into every node with
       no first-anomaly record. Keep the previous body state. */
    if (!isFinite(x + y + z)) {
      noteNan('balance-centroid', g.L[0]?.F, { m, x, y, z, n });
      return;
    }
    let a = 0,
      b = 0;
    it((r, w) => {
      const h = (r.x - x) ** 2 + (r.z - z) ** 2;
      a += w * ((r.y - y) ** 2 + h / 2 + 4);
      b += w * (h + 8);
    });
    g.m = m;
    g.H = y1 - y0 + 4;
    g.y0 = y0;
    /* bodyStep divides by It/Ia/m: a degenerate body (all weight in one
       room still gives a,b > 0 from the +4/+8 terms) must not hand it 0/NaN */
    if (!(a > 0) || !(b > 0) || !isFinite(a + b)) noteNan('balance-inertia', g.L[0]?.F, { m, a, b, n });
    g.It = a > 0 && isFinite(a) ? a : Math.max(g.It || 1, 1e-6);
    g.Ia = b > 0 && isFinite(b) ? b : Math.max(g.Ia || 1, 1e-6);
    if (first) g.c.set(x, y, z);
    else {
      r1.set(x, y, z).sub(g.c);
      g.c.add(r1);
      r1.applyQuaternion(g.q);
      g.p.add(r1);
      g.v.add(r1.cross(pv.copy(g.w).negate()));
    }
  };
  const mine = (g, F, c) => {
    for (const s of g.L) if (s.F === F && c >= s.a * F.N && c < s.b * F.N) return 1;
    return 0;
  };
  const span = (F) => {
    /* which storeys of this house belong to a body now */
    const L = TPL.flatMap((g) => g.L.filter((s) => s.F === F).map((s) => ((s.g = g), s)));
    F.tp = L.length ? { j: Math.min(...L.map((s) => s.a)), L } : null;
    F.dirty = 1;
    weigh(F);
  };
  const body = (L, R) => ({ L, R, c: V3(), p: V3(), v: V3(), q: new THREE.Quaternion(), w: V3(), t: 0, tb: 0, ma: 0, m: 1, n: 0, H: 1, It: 1, Ia: 1, brk: 0.26 + 0.3 * Math.random(), W: 20, qt: 0, sl: 0, ck: 0 });
  /* storey j of F cannot carry what is above it any more */
  /* a tower is often several shafts side by side: does the rest of it still hold this one? 0: it holds, else all that goes along */
  const joined = (F, j) => {
    const B = F.B,
      y = B.y0 + B.ys[j + 1],
      S = [];
    let cap = 0,
      load = 0;
    const add = (K, a) => {
      const N = K.N,
        T = K.B;
      for (let c = a * N; c < N * K.ny; c++) if (T.cs[c]) load += K.W[(c / N) | 0];
      load += tierW(T);
      for (let c = (a - 1) * N; c < a * N; c++) if (T.cs[c] && T.cs[c] !== 3 && !K.bk[c]) cap += K.cp[c] * (T.cs[c] === 2 ? 0.5 : 1);
    };
    add(F, j + 1);
    for (const T of B.grp) {
      if (T === B || !T.left || T.F?.tp || !Fw.can(T) || T.y0 > y - 1 || T.y0 + T.h < y + 3) continue;
      const dx = T.x - B.x,
        dz = T.z - B.z,
        r = Math.max(T.w, T.d) / 2 + 1.6;
      if (Math.abs(B.c * dx + B.s * dz) > B.w / 2 + r || Math.abs(-B.s * dx + B.c * dz) > B.d / 2 + r) continue;
      const K = Fw.touch(T),
        a = Bd.I.layer(T, y - T.y0);
      if (!K || a < 1) continue;
      S.push([K, a]);
      add(K, a);
    }
    return cap > load * 1.12 ? 0 : S;
  };
  const release = (F, j, S) => {
    const B = F.B,
      y = B.y0 + B.ys[j + 1],
      L = [],
      R = [],
      up = (K, a) => {
        if (K.tp || a >= K.ny) return;
        L.push({ F: K, a, b: K.ny, lo: new Int16Array(K.N).fill(a) });
        for (const T of tiers(K.B)) {
          const Q = Fw.can(T) ? Fw.touch(T) : null;
          if (Q) up(Q, 0);
          else if (T.left) {
            /* a lift house, a mast: rides along as it is */
            const all = [];
            for (let c = 0; c < T.cs.length; c++) if (T.cs[c]) all.push(c);
            const f = all.length && Bd.I.group(T, all, null);
            if (f) {
              f.rd = 1;
              R.push(f);
            }
          }
        }
      };
    up(F, j + 1);
    if (!L.length) return null;
    if (S) for (const [K, a] of S) up(K, a);
    const g = body(L, R);
    balance(g, 1);
    if (g.n < 8) {
      for (const f of R) f.rd = 0;
      return null;
    }
    /* it begins with the way the skeleton was already moving */
    let k = 0;
    for (const s of L) {
      const { P, O, R: Q, M, h, w } = s.F;
      for (let i = (s.a + 1) * M; i < s.F.n; i += 3) {
        if (!w[i]) continue;
        const o = i * 3;
        g.p.x += P[o] - Q[o];
        g.p.y += P[o + 1] - Q[o + 1];
        g.p.z += P[o + 2] - Q[o + 2];
        g.v.x += (P[o] - O[o]) / h;
        g.v.y += (P[o + 1] - O[o + 1]) / h;
        g.v.z += (P[o + 2] - O[o + 2]) / h;
        k++;
      }
    }
    if (k) (g.p.divideScalar(k), g.v.divideScalar(k).clampLength(0, 4));
    if (g.p.length() > 6) g.p.setLength(6);
    g.p.add(g.c);
    g.W = Math.min(B.w, B.d);
    /* the blow of the aircraft is still in it, whichever of its shafts took it */
    let h = F.hit;
    for (const T of B.grp) if (T.F?.hit && (!h || T.F.hit.om * Math.exp(-(G.t - T.F.hit.t) / 2.5) > h.om * Math.exp(-(G.t - h.t) / 2.5))) h = T.F.hit;
    if (h && G.t - h.t < 8) g.w.set(h.dz, 0, -h.dx).multiplyScalar(h.om * Math.min(1, 60 / g.H + 0.25));
    TPL.push(g);
    /* the rooms were bent, a body is straight: how far each of them stands from its place in it. It is seen to go there in half a second, not in one picture */
    for (const s of L) {
      const K = s.F,
        d = (s.dv = new Float32Array((s.b - s.a) * K.N * 3));
      for (let c = s.a * K.N, q = 0; q < d.length; c++, q += 3) {
        if (!K.B.cs[c]) continue;
        where(K, c, p0).sub(home(K, c, r0, 0.5)).add(g.c).sub(g.p);
        d[q] = p0.x || 0;
        d[q + 1] = p0.y || 0;
        d[q + 2] = p0.z || 0;
      }
    }
    for (const s of L) {
      s.F.up = s.F.live = 1;
      span(s.F);
      if (!s.F.fall) begin(s.F);
      Bd.dark(s.F.B, y - 4);
    }
    return g;
  };
  Fw.bodies = TPL;
  /* blows add up with decay: the latest, weighted by strength, wins */
  Fw.noteHit = (F, dx, dz, om) => {
    const h = F.hit,
      k = h ? Math.exp(-(G.t - h.t) / 2.5) : 0;
    let x = dx * om + (h ? h.dx * h.om * k : 0),
      z = dz * om + (h ? h.dz * h.om * k : 0);
    const m = Math.hypot(x, z);
    F.hit = m > 1e-6 ? { t: G.t, dx: x / m, dz: z / m, om: Math.min(0.13, m) } : { t: G.t, dx, dz, om: 0 };
  };
  Fw.release = release;
  /* what is at this place: 0 nothing, 1 the ground, 2 a room of a house (pT, pC) */
  let pT = null,
    pC = 0,
    pY = 0;
  const probe = (g, x, y, z, look) => {
    if (y < GY) {
      pY = GY;
      pT = null;
      return 1;
    }
    let w = Bd.where(x, y, z);
    if (w && w.B.F && mine(g, w.B.F, w.c)) w = null;
    if (!w && look && y < 700) {
      const h = City.hit(x, y, z);
      if (h?.b?.[7] && h.b[7] !== City.px && Bd.L.length < Bd.I.LIM) {
        const T = Bd.smash(h.b, { x, y, z });
        if (T) T.chk = 1;
        w = Bd.where(x, y, z);
      }
    }
    if (!w) return 0;
    pT = w.B;
    pC = w.c;
    pY = pT.y0 + pT.ys[((pC / (pT.nx * pT.nz)) | 0) + 1];
    return 2;
  };
  const force = (x, y, z) => {
    fF.x += x;
    fF.y += y;
    fF.z += z;
    fT.x += r1.y * z - r1.z * y;
    fT.y += r1.z * x - r1.x * z;
    fT.z += r1.x * y - r1.y * x;
  };
  /* a room of what it lands on is squeezed flat; part of its weight goes along from now on */
  const squash = (g, T, c, e) => {
    const m = mCell(T, c) * 0.45;
    if (T.F || Fw.can(T)) {
      const K = Fw.touch(T);
      if (K.tp && c >= K.tp.j * K.N) burst(K, c, e);
      else flat(K, c, e);
    } else Bd.I.crush(T, c, g.v.y, g.v.x, g.v.z);
    const k = g.m / (g.m + m);
    g.ma += m;
    g.m += m;
    g.v.multiplyScalar(k);
  };
  const contact = (g, h, first) => {
    let N = 0;
    for (const s of g.L) {
      const { F, a, b, lo } = s,
        { N: n, cp, bk } = F,
        B = F.B,
        cs = B.cs;
      for (let i = 0; i < n; i++) {
        let j = lo[i];
        while (j < b && (!cs[j * n + i] || cs[j * n + i] === 3)) j++;
        lo[i] = j;
        if (j >= b) continue;
        const c = j * n + i;
        home(F, c, r1);
        r1.sub(g.c).applyQuaternion(g.q);
        pp.copy(r1).add(g.p);
        const k = probe(g, pp.x, pp.y, pp.z, first && (first + i) % 3 === 0);
        if (!k) continue;
        const h0 = B.ys[j + 1] - B.ys[j],
          T = pT,
          tc = pC,
          x = (pY - pp.y) / (k === 2 ? T.ys[((tc / (T.nx * T.nz)) | 0) + 1] - T.ys[(tc / (T.nx * T.nz)) | 0] : h0);
        let cap = cp[c] * (cs[c] === 2 ? 0.5 : 1),
          w = bk[c] ? 1 : 0;
        if (k === 2) {
          const q = T.F ? T.F.cp[tc] * (T.cs[tc] === 2 ? 0.45 : 1) : cap;
          if (T.F?.bk[tc]) w = 1;
          cap = Math.min(cap, q);
        }
        /* deep-crush residual capped below self-weight, else strong
           towers hover on their own safety factor and never reach crush */
        const lf = Math.min(LEFT, 0.92 / (F.sf || 2)),
          f = w ? lf * 0.6 : x < PEAK ? x / PEAK : x < HOLD ? 1 : x < SOFT ? mix(1, lf, (x - HOLD) / (SOFT - HOLD)) : lf;
        pv.copy(g.w).cross(r1).add(g.v);
        let q = cap * 9.81 * f;
        /* it does not spring back */
        if (pv.y > 0.03) q *= 0.12;
        const vh = Math.sqrt(pv.x * pv.x + pv.z * pv.z),
          mu = (0.55 * q) / (vh + 0.25);
        force(-pv.x * mu, q, -pv.z * mu);
        N += q;
        g.ct++;
        if (x > 0.64 && g.ev < 46) {
          g.ev++;
          const e = clamp(2 - pv.y * 0.32, 2.5, 12);
          if (k === 2 && Math.random() < 0.68) squash(g, T, tc, e);
          else burst(F, c, e);
        }
      }
    }
    return N;
  };
  /* the sides: only what sticks into the ground or into another house, a few at a time */
  const sides = (g, dt) => {
    const st = 5;
    g.ck = (g.ck + 1) % st;
    for (const s of g.L) {
      const { F, a, b, lo } = s,
        { N: n, cp } = F,
        B = F.B,
        cs = B.cs;
      for (let c = a * n + ((g.ck + a) % st); c < b * n; c += st) {
        if (!cs[c] || cs[c] === 3 || !edge(F, c) || ((c / n) | 0) === lo[c % n]) continue;
        home(F, c, r1, 0.5);
        r1.sub(g.c).applyQuaternion(g.q);
        pp.copy(r1).add(g.p);
        if (pp.y > 520) continue;
        const k = probe(g, pp.x, pp.y - 1.2, pp.z, 1);
        if (!k) continue;
        const T = pT,
          tc = pC;
        pv.copy(g.w).cross(r1).add(g.v);
        const sp = pv.length();
        if (sp < 0.05) continue;
        const q = Math.min(cp[c] * 9.81 * 0.45 * st, (g.m * sp) / dt / 60) / sp;
        force(-pv.x * q, -pv.y * q + (k === 1 ? cp[c] * 2 : 0), -pv.z * q);
        g.ct++;
        const pr = Math.min(1, ((sp * dt * st) / 4) * 0.85),
          e = clamp(2.5 + sp * 0.3, 3, 14);
        if (k === 2 && Math.random() < pr) squash(g, T, tc, e);
        if (Math.random() < pr * (k === 1 ? 1 : 0.55) && g.ev < 60) {
          g.ev++;
          burst(F, c, e);
        }
        if (sp > 6 && G.t - (g.bt ?? -9) > 0.14 && k === 2) {
          g.bt = G.t;
          Bd.blast(pp.clone(), 7 + Math.min(8, sp * 0.22), 8 + sp * 0.7, pv.clone().multiplyScalar(1 / sp));
        }
      }
    }
  };
  /* nothing of concrete comes down in one piece. The frame was never made to be moved: from the first metre on it works loose, first round the place where it is
     being crushed and along the outside, then everywhere, the faster it goes the quicker. What reaches the street is rubble, not a storey */
  const crumble = (g, dt) => {
    const sp = g.v.length() + g.w.length() * g.H * 0.4;
    if (sp < 1.2 && g.t > 0.4) return;
    const k = ss(0.25, 2.6, g.t) * clamp(0.25 + sp / 16, 0.25, 1.7) * (1 + 1.6 * ss(0.12, 0.7, g.an || 0));
    let n = Math.min(g.n * 0.085 * k, G.phys > 14 ? 5 : G.phys > 8 ? 9 : 16) * (dt / 0.12);
    n = (n | 0) + (Math.random() < n % 1 ? 1 : 0);
    for (let q = 0, t = 0; q < n && t < n * 9; t++) {
      const s = g.L[(Math.random() * g.L.length) | 0],
        F = s.F,
        N = F.N,
        i = (Math.random() * N) | 0,
        /* mostly low down, where it is being ground up */
        j = Math.min(s.b - 1, Math.max(s.lo[i], s.a) + ((Math.pow(Math.random(), mix(3.2, 1.3, ss(1, 5, g.t))) * (s.b - s.a)) | 0)),
        c = j * N + i;
      if (!F.B.cs[c] || F.B.cs[c] === 3 || (!edge(F, c) && Math.random() < 0.55)) continue;
      q++;
      burst(F, c, 2 + Math.min(7, sp * 0.22));
      /* and the wall it held goes with it */
      if (Math.random() < 0.5 && j + 1 < s.b && F.B.cs[c + N] === 1) (q++, burst(F, c + N, 2.4));
    }
    /* and at the foot it rolls away through the streets */
    if (sp > 7 && g.t - (g.dk ?? -9) > 1.1 && g.y0 - 20 < 400) {
      g.dk = g.t;
      Ash.skirt(g.p.x, g.p.z, g.W * 0.7 + 8, clamp(2 + g.n * 0.008, 3, 8), 7 + sp * 0.25);
    }
    /* dust is pressed out between the storeys, along all four sides */
    if (n && Math.random() < 0.5) {
      const s = g.L[(Math.random() * g.L.length) | 0],
        i = (Math.random() * s.F.N) | 0,
        c = Math.min(s.b - 1, s.lo[i]) * s.F.N + i;
      where(s.F, c, p1);
      Bd.dust(p1.x, p1.y, p1.z, clamp(sp * 0.16, 1.6, 4.5), 7);
    }
  };
  /* a long one breaks where it bends most */
  const snap = (g) => {
    const y = g.y0 + g.H * (0.38 + 0.24 * Math.random()),
      lo = [],
      hi = [];
    for (const s of g.L) {
      const B = s.F.B;
      let k = s.a;
      while (k < s.b && B.y0 + B.ys[k + 1] < y) k++;
      if (k <= s.a + 1) hi.push(s);
      else if (k >= s.b - 2) lo.push(s);
      else {
        const N = s.F.N;
        for (let i = 0; i < N; i++) if (B.cs[k * N + i]) burst(s.F, k * N + i, 5);
        lo.push({ F: s.F, a: s.a, b: k, lo: s.lo });
        hi.push({ F: s.F, a: k + 1, b: s.b, lo: new Int16Array(N).fill(k + 1) });
      }
    }
    if (!lo.length || !hi.length) return;
    TPL.splice(TPL.indexOf(g), 1);
    for (const [L, k] of [[lo, 1.12], [hi, 0.72]]) {
      const n = body(L, k < 1 ? g.R : []);
      balance(n, 1);
      if (!n.n) continue;
      n.q.copy(g.q);
      r1.copy(n.c).sub(g.c).applyQuaternion(g.q);
      n.p.copy(g.p).add(r1);
      n.v.copy(g.w).cross(r1).add(g.v);
      n.w.copy(g.w).multiplyScalar(k);
      n.W = g.W;
      n.t = 1;
      n.brk = n.H > n.W * 2.4 ? 0.5 + 0.5 * Math.random() : 9;
      TPL.push(n);
    }
    for (const s of g.L) span(s.F);
    noise('tear', pp.copy(g.p), 1.2, 0.4, 0);
    noise('rubble', g.p, 1, 0.7, 0);
  };
  const bodyStep = (g, dt) => {
    /* a body whose state is already non-finite would write it into every
       node through pose(); freeze it here and keep the record instead */
    if (!isFinite(g.m + g.It + g.Ia + g.c.x + g.c.y + g.c.z + g.p.x + g.p.y + g.p.z + g.v.x + g.v.y + g.v.z + g.w.x + g.w.y + g.w.z + g.q.x + g.q.y + g.q.z + g.q.w) || !(g.m > 0)) {
      noteNan('bodyStep-state', g.L[0]?.F, { m: g.m, It: g.It, Ia: g.Ia, n: g.n });
      g.sl = 1;
      g.v.set(0, 0, 0);
      g.w.set(0, 0, 0);
      return;
    }
    if (g.sl) {
      if (!g.L.some((s) => s.F.wk)) return;
      g.sl = 0;
      g.qt = 0;
    }
    for (const s of g.L) s.F.wk = 0;
    g.t += dt;
    if ((g.tb -= dt) < 0) {
      /* keep the remainder: resetting to 0.12 quantised the period
         up to the frame grid (0.133 s at 60 fps), so crumble ran
         ~10% slow against its own dt/0.12 count scaling */
      g.tb = Math.max(g.tb + 0.12, 0.01);
      const ma = g.ma;
      crumble(g, 0.12);
      balance(g);
      if (g.n < 14) {
        /* only crumbs left */
        for (const s of g.L) for (let c = s.a * s.F.N; c < s.b * s.F.N; c++) if (s.F.B.cs[c] && s.F.B.cs[c] !== 3) burst(s.F, c, 3);
        for (const f of g.R) ((f.rd = 0), f.v.copy(g.v), f.w.copy(g.w));
        TPL.splice(TPL.indexOf(g), 1);
        for (const s of g.L) span(s.F);
        return;
      }
      g.m += ma;
    }
    const ns = Math.max(1, Math.ceil(dt * 110)),
      h = dt / ns;
    g.ev = 0;
    g.ct = 0;
    let push = 0;
    for (let q = 0; q < ns; q++) {
      fF.set(0, -g.m * 9.81, 0);
      fT.set(0, 0, 0);
      push += contact(g, h, q ? 0 : 1 + ((G.t * 60) | 0));
      if (!q) {
        /* what the sides meet acts the whole step */
        const x = fF.clone(),
          y = fT.clone();
        fF.set(0, 0, 0);
        fT.set(0, 0, 0);
        sides(g, dt);
        (g.sF ??= V3()).copy(fF);
        (g.sT ??= V3()).copy(fT);
        fF.copy(x);
        fT.copy(y);
      }
      fF.add(g.sF);
      fT.add(g.sT);
      g.v.addScaledVector(fF, h / g.m);
      /* air and dust have to get out of the way, storey after storey */
      g.v.multiplyScalar(1 - Math.min(0.2, g.v.length() * 0.0042 * h));
      fu.set(0, 1, 0).applyQuaternion(g.q);
      const tu = fT.dot(fu);
      g.w.addScaledVector(fT, (h * 1.7) / g.It);
      g.w.addScaledVector(fu, tu * h * (1 / g.Ia - 1.7 / g.It));
      g.w.multiplyScalar(1 - 0.12 * h);
      const wu = g.w.dot(fu);
      g.w.addScaledVector(fu, -wu * Math.min(1, h * 1.5));
      if (g.w.lengthSq() > 1.7) g.w.setLength(1.3);
      if (g.v.lengthSq() > 4900) g.v.setLength(70);
      g.p.addScaledVector(g.v, h);
      const l = g.w.length();
      if (l > 1e-7) g.q.premultiply(qd.setFromAxisAngle(fc.copy(g.w).divideScalar(l), l * h)).normalize();
    }
    const an = Math.acos(clamp(fu.y, -1, 1));
    g.an = an;
    if (an > g.brk && g.H > g.W * 2.6 && g.n > 260) return snap(g);
    /* it lies, or it still stands crooked: then it stays like that */
    g.qt = g.ct && g.v.lengthSq() < 0.05 && g.w.lengthSq() < 0.0004 ? g.qt + dt : 0;
    if (g.qt > 1.1) {
      g.sl = 1;
      g.v.set(0, 0, 0);
      g.w.set(0, 0, 0);
    }
  };
  /* the corners of its rooms go where it goes */
  const M3 = new THREE.Matrix4();
  const pose = (F) => {
    const { P, O, R, M } = F;
    for (const s of F.tp.L) {
      const g = s.g;
      if (!isFinite(g.c.x + g.c.y + g.c.z + g.p.x + g.p.y + g.p.z + g.q.x + g.q.y + g.q.z + g.q.w + g.v.x + g.v.y + g.v.z + g.w.x + g.w.y + g.w.z)) {
        noteNan('pose', F, { n: g.n });
        continue;
      }
      const e = M3.makeRotationFromQuaternion(g.q).elements,
        { x: cx, y: cy, z: cz } = g.c,
        { x: px, y: py, z: pz } = g.p,
        { x: wx, y: wy, z: wz } = g.w,
        { x: vx, y: vy, z: vz } = g.v,
        h = F.h;
      for (let i = s.a * M, m = (s.b + 1) * M; i < m; i++) {
        const o = i * 3,
          x = R[o] - cx,
          y = R[o + 1] - cy,
          z = R[o + 2] - cz,
          a = e[0] * x + e[4] * y + e[8] * z,
          b = e[1] * x + e[5] * y + e[9] * z,
          c = e[2] * x + e[6] * y + e[10] * z;
        P[o] = px + a;
        P[o + 1] = py + b;
        P[o + 2] = pz + c;
        O[o] = P[o] - (vx + wy * c - wz * b) * h;
        O[o + 1] = P[o + 1] - (vy + wz * a - wx * c) * h;
        O[o + 2] = P[o + 2] - (vz + wx * b - wy * a) * h;
      }
    }
  };
  /* lift houses and masts on its roof */
  const riders = (g) => {
    for (const f of g.R) {
      if (!f.rd) continue;
      r1.copy(f.c).sub(g.c).applyQuaternion(g.q);
      f.p.copy(g.p).add(r1);
      f.q.copy(g.q);
      f.v.copy(g.w).cross(r1).add(g.v);
      f.w.copy(g.w);
      Bd.I.pin(f);
      if (f.p.y < GY + 6 || g.an > 1.2 || (g.sl && g.t > 1 && g.an > 0.4)) {
        f.rd = 0;
        f.t = 1;
      }
    }
  };
  /* a room comes apart into its floors, walls, columns and what stood in it */
  const burst = (Fw.burst = (F, c, e = 3) => {
    const B = F.B;
    if (!B.cs[c] || B.cs[c] === 3) return;
    const p = where(F, c, p0).clone(),
      v = speed(F, c, v0);
    /* same guard as rooms(): pieces freed from a non-finite place/speed
       would be born non-finite (panel pieces below copy p into X) */
    if (!isFinite(p.x + p.y + p.z + v.x + v.y + v.z)) return;
    const far = Bd.near(p.x, p.y, p.z),
      ld = act.length / Bd.act,
      ox = p.x - (F.cx ?? B.x) /* not known before its rooms have been drawn once: that gave NaN */,
      oz = p.z - (F.cz ?? B.z),
      l = Math.hypot(ox, oz) || 1,
      k = e * (0.35 + 0.9 * Math.random()),
      vx = v.x + (ox / l) * k + rn() * 2,
      vy = v.y * 0.92 + Math.random() * 1.5,
      vz = v.z + (oz / l) * k + rn() * 2,
      cpu = far < 620 && Math.random() < (far < 260 ? 1.25 : 0.8) - ld;
    F.dirty = 1;
    F.quiet = 0;
    F.big++;
    if (cpu) {
      if (B.cs[c] === 1) {
        Bd.free(B.id[c], vx, vy, vz, 0.55, { sp: 1.5 + e * 0.4, lite: far > 170 || ld > 0.45, quiet: 1 });
      } else {
        const E = B.el.get(c);
        B.cs[c] = 0;
        B.left--;
        B.el.delete(c);
        if (E) {
          for (const n of E.e)
            if (ST[n] === 1) {
              const o = Bd.I.OWN[n];
              if (o) o[1] = -1;
              loosen(n, vx + rn() * (1 + e * 0.4), vy + rn() * 1.5, vz + rn() * (1 + e * 0.4), 0.6);
            }
          spill(E, B, vx, vy, vz, 2 + e * 0.3);
        }
      }
    } else {
      if (B.cs[c] === 1) kill(B.id[c]);
      else {
        const E = B.el.get(c);
        if (E) {
          for (const n of E.e) if (ST[n] === 1) kill(n);
          spill(E, B, vx, vy, vz, 3);
          B.el.delete(c);
        }
      }
      B.cs[c] = 0;
      B.id[c] = -1;
      B.left--;
      heap(p.x + rn() * 9, p.z + rn() * 9, 1, (mCell(B, c) / 95) * 0.17, 15);
    }
    B.chk = 1;
    B.fell = 1;
    Bd.dirty = 1;
    wake(B);
    /* the rooms next door now show their floors, columns and furniture */ if (far < 420 && !F.mv[c]) Bd.I.around(B, c);
    const w = { x: vx, y: vy, z: vz },
      q = LV > 1 ? 1 : 0.5;
    Gt.burst('chunk', p, w, (cpu ? 22 : 80) * q, 2.5 + e * 0.7, { r: B.su });
    Gt.burst('plate', p, w, (cpu ? 14 : 46) * q, 2.5 + e * 0.7, { r: B.su });
    Gt.burst('stone', p, w, 46 * q, 3 + e * 0.8, { r: B.su });
    Gt.burst('bar', p, w, 5 * q, 2 + e * 0.6, { r: B.su });
    if (edge(F, c)) Gt.burst('glass', p, w, 60 * q, 3 + e, { r: B.su });
  });
  /* a crushed storey: walls and columns burst out, the floor stays whole, hangs on its neighbours and comes to lie on the one below */
  const flat = (F, c, e) => {
    const B = F.B,
      N = F.N,
      j = (c / N) | 0,
      i = c % F.nx,
      l = ((c % N) / F.nx) | 0,
      p = where(F, c, p0).clone(),
      v = speed(F, c, v0),
      far = Bd.near(p.x, p.y, p.z),
      ld = act.length / Bd.act,
      ox = p.x - (F.cx ?? B.x) /* not known before its rooms have been drawn once: that gave NaN */,
      oz = p.z - (F.cz ?? B.z),
      r = Math.hypot(ox, oz) || 1,
      ed = edge(F, c),
      k = e * (0.4 + 0.8 * Math.random()),
      vx = v.x * 0.6 + (ox / r) * k,
      vy = v.y * 0.5 + Math.random(),
      vz = v.z * 0.6 + (oz / r) * k;
    const was = B.cs[c];
    if (was === 1) kill(B.id[c]);
    else {
      const E = B.el.get(c);
      if (E) {
        for (const n of E.e) {
          if (ST[n] !== 1) continue;
          if (TY[n] === 2 || TY[n] === 3 || Math.random() < 0.25 + ld * 0.6) {
            kill(n);
            continue;
          }
          const o = Bd.I.OWN[n];
          if (o) o[1] = -1;
          loosen(n, vx + rn() * 3, vy + rn() * 2, vz + rn() * 3, 0.7);
        }
        spill(E, B, vx, vy, vz, 3);
        B.el.delete(c);
      }
    }
    B.left--;
    B.fell = 1;
    F.pn = (F.pn || 0) + 1;
    F.bk[c] = 1;
    F.mv[c] = 1;
    F.dirty = 1;
    F.quiet = 0;
    F.big += 0.6;
    Bd.dirty = 1;
    wake(B);
    const n = piece(B, 2, -B.w / 2 + i * B.su, B.ys[j], -B.d / 2 + l * B.sv, B.su, 0.3, B.sv, 620, 1, c);
    B.cs[c] = n >= 0 ? 3 : 0;
    B.id[c] = n;
    if (n >= 0) Bd.at.iP.array[n * 4 + 1] = -99;
    heap(p.x + rn() * 9, p.z + rn() * 9, 1, B.su * B.sv * 0.34, 15);
    const w = { x: vx, y: vy, z: vz },
      q = (LV > 1 ? 1 : 0.5) * (far < 500 ? 1 : 0.5);
    if (ed && was === 1 && far < 520 && ld < 0.95) {
      /* the outside wall is pushed out as a panel */
      const nx = F.nx,
        nz = F.nz,
        T = 0.24,
        h = Math.min(B.fh, B.ys[j + 1] - B.ys[j]) * 0.92,
        L = [];
      if (i === 0) L.push([-B.w / 2, l * B.sv - B.d / 2, T, B.sv]);
      if (i === nx - 1) L.push([B.w / 2 - T, l * B.sv - B.d / 2, T, B.sv]);
      if (l === 0) L.push([i * B.su - B.w / 2, -B.d / 2, B.su, T]);
      if (l === nz - 1) L.push([i * B.su - B.w / 2, B.d / 2 - T, B.su, T]);
      for (const [u, z, a, b] of L) {
        const m = piece(B, 4, u, B.ys[j], z, a, h, b, 420, 2, -1);
        if (m < 0) continue;
        const o = m * 3,
          iP = Bd.at.iP.array;
        X[o] = p.x + (ox / r) * B.su * 0.5;
        X[o + 1] = p.y;
        X[o + 2] = p.z + (oz / r) * B.sv * 0.5;
        iP[m * 4 + 3] = 0.9;
        Bd.I.V[o] = vx * 1.2 + rn() * 2;
        Bd.I.V[o + 1] = vy * 0.6;
        Bd.I.V[o + 2] = vz * 1.2 + rn() * 2;
        Bd.I.W[o] = rn() * 1.4;
        Bd.I.W[o + 2] = rn() * 1.4;
        act.push(m);
      }
    }
    Gt.burst('chunk', p, w, 34 * q, 2 + e * 0.6, { r: B.su });
    Gt.burst('plate', p, w, 16 * q, 2 + e * 0.6, { r: B.su });
    Gt.burst('stone', p, w, 60 * q, 3 + e * 0.8, { r: B.su });
    Gt.burst('bar', p, w, 5 * q, 2 + e * 0.5, { r: B.su });
    if (ed) Gt.burst('glass', p, w, 60 * q, 3 + e, { r: B.su });
  };
  /* ---------- motion ---------- */
  /* The skeleton itself: nothing in here but numbers in rows, no word of the rest of the game. So the same text runs here
     and, sent over as it stands, on the other cores of the processor (24.52). Nothing from outside may be used in it */
  const core = () => {
  const REL = [0.96, 0.62, 0.85, 0.5],
    TEN = [0.03, 0.05, 0.045, 0.07],
    CMP = [0.022, 0.05, 0.05, 0.07],
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  /* the parts that still hold and can still move, packed one behind the other: rebuilt only when weigh() or the fixed storeys changed */
  const pack = (F) => {
    const { A, E, T, L0, LM, ON, w, nc } = F,
      fix = F.j0 ? (F.j0 + 1) * F.M : 0;
    F.sA ??= new Int32Array(nc * 3);
    F.sC ??= new Float64Array(nc * 4);
    const I = F.sA,
      C = F.sC;
    let n = 0;
    for (let k = F.j0 * F.per; k < nc; k++) {
      if (!ON[k]) continue;
      const i = A[k],
        j = E[k],
        t = T[k],
        wa = i < fix ? 0 : t === 0 ? w[i] * 0.4 : w[i],
        wb = j < fix ? 0 : w[j],
        ws = wa + wb;
      if (!(ws > 0)) continue;
      const o = n * 3,
        c = n * 4;
      I[o] = i * 3;
      I[o + 1] = j * 3;
      I[o + 2] = k;
      C[c] = (REL[t] * wa) / ws;
      C[c + 1] = (REL[t] * wb) / ws;
      C[c + 2] = L0[k];
      C[c + 3] = LM[k];
      n++;
    }
    F.sn = n;
    F.sv = F.wv;
    F.sj = F.j0;
  };
  const solve = (F, first) => {
    if (F.sv !== F.wv || F.sj !== F.j0) pack(F);
    const { P, T, ON, L0, sA: I, sC: C } = F,
      n = F.sn;
    let br = 0;
    for (let y = 0, o = 0, c = 0; y < n; y++, o += 3, c += 4) {
      const a = I[o],
        b = I[o + 1],
        dx = P[b] - P[a],
        dy = P[b + 1] - P[a + 1],
        dz = P[b + 2] - P[a + 2],
        l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
        l0 = C[c + 2],
        d = l - l0;
      /* one non-finite node must not take its partner with it. Check dx/dy/dz
         themselves: sqrt(NaN) is NaN but NaN || 1e-6 above washes l to 1e-6,
         so l and d look finite while dx still poisons both ends through g */
      if (!isFinite(dx + dy + dz)) {
        F.bad ??= ['solve-node', { a, b, l0 }];
        continue;
      }
      if (d < 1e-5 && d > -1e-5) continue;
      if (first) {
        const m = l0 * C[c + 3];
        /* the smallest limit of all is 0.0099 (0.022 x 0.45), a little below it to be safe: most parts are far below it */
        if (d > 0.0098 * m || d < -0.0098 * m) {
          const k = I[o + 2],
            t = T[k],
            s = d / m;
          if (s > TEN[t] || s < -CMP[t]) {
            ON[k] = 0;
            br++;
            if (F.nb < 6) {
              F.nb++;
              F.bp = a / 3;
            }
            continue;
          }
          /* bent steel stays bent */
          if (s > TEN[t] * 0.45 || s < -CMP[t] * 0.45) {
            L0[k] += d * 0.02;
            C[c + 2] = L0[k];
          }
        }
      }
      const g = d / l,
        ga = g * C[c],
        gb = g * C[c + 1];
      P[a] += dx * ga;
      P[a + 1] += dy * ga;
      P[a + 2] += dz * ga;
      P[b] -= dx * gb;
      P[b + 1] -= dy * gb;
      P[b + 2] -= dz * gb;
    }
    /* what broke leaves the list */
    if (br) F.sv = -1;
    return br;
  };
  /* ns steps of the skeleton; two: a second pass over all parts in each */
  const run = (F, dt, ns, two) => {
    const { P, O, w, s, sT, n, M, col, ON, L0 } = F,
      i0 = F.j0 ? (F.j0 + 1) * M : 0,
      h = dt / ns,
      r = h / F.h,
      fil = Math.min(1, dt * 11);
    if (Math.abs(r - 1) > 1e-3) for (let i = 0; i < n * 3; i++) O[i] = P[i] - (P[i] - O[i]) * r;
    F.h = h;
    for (let i = i0; i < n; i++) {
      s[i] += (sT[i] - s[i]) * fil;
      /* not down to the smallest number there is: the processor is slow with those */
      if (s[i] < 1e-20) s[i] = 0;
    }
    F.nb = 0;
    let br = 0;
    const gr = F.gr,
      lim2 = F.lim * F.lim,
      hh = h * h * 9.81,
      vm = 34 * h,
      cA = 1 - 0.16 * h,
      cB = 1 - 0.75 * h;
    for (let q = 0; q < ns; q++) {
      for (let i = i0; i < n; i++) {
        if (!(w[i] > 0)) {
          if (!isFinite(w[i])) F.bad ??= ['move-w', { i }];
          continue;
        }
        const o = i * 3,
          e = isFinite(s[i]) ? 1 - s[i] : ((F.bad ??= ['move-s', { i, s: s[i] }]), 0),
          c = e > 0.5 ? cA : cB,
          vx = clamp((P[o] - O[o]) * c, -vm, vm),
          vy = clamp((P[o + 1] - O[o + 1]) * c - e * hh, -vm * 1.6, vm * 0.5),
          vz = clamp((P[o + 2] - O[o + 2]) * c, -vm, vm);
        O[o] = P[o];
        O[o + 1] = P[o + 1];
        O[o + 2] = P[o + 2];
        P[o] += vx;
        P[o + 1] += vy;
        P[o + 2] += vz;
      }
      br += solve(F, 1);
      if (two || (F.tick = (F.tick || 0) + 1) & 1) solve(F, 0);
      /* storeys that have lost their columns land on each other */
      for (let i = Math.max(M, i0); i < n; i++) {
        const k = col[i];
        if (k < 0 || !w[i] || (ON[k] && s[i] > 0.9)) continue;
        const o = i * 3,
          b = (i - M) * 3;
        if (!ON[k]) {
          const dx = P[o] - P[b],
            dz = P[o + 2] - P[b + 2],
            dy = P[o + 1] - P[b + 1],
            l0 = L0[k];
          if (dy < l0 && dx * dx + dz * dz < lim2) {
            /* storey landing on storey: braking grows with compression,
               so floors pancake one onto the next instead of free-falling
               to the 13% hard stop */
            const xc = clamp(1 - dy / l0, 0, 1),
              rel = (P[o + 1] - O[o + 1]) - (P[b + 1] - O[b + 1]);
            if (rel < 0) O[o + 1] += rel * (1 - Math.exp(-(1.2 + 3.8 * xc) * h)); /* damp approach speed only, not shared fall */
            const g = l0 * 0.13 - dy;
            /* more than a storey below it: it has gone by, and is not pulled back up through it */
            if (g > 0 && dy > -l0) {
              const wa = w[i - M],
                wb = w[i],
                t = g / (wa + wb);
              P[o + 1] += t * wb;
              P[b + 1] -= t * wa;
              /* the push must not fling them apart: two storeys that meet stay together */
              const v = P[o + 1] - O[o + 1] - (P[b + 1] - O[b + 1]);
              if (v > 0) {
                const z = v / (wa + wb);
                O[o + 1] += z * wb;
                O[b + 1] -= z * wa;
              }
            }
          }
        }
        if (P[o + 1] < gr) {
          P[o + 1] = gr;
          O[o] += (P[o] - O[o]) * 0.5;
          O[o + 2] += (P[o + 2] - O[o + 2]) * 0.5;
        }
      }
    }
    return br;
  };
  return run;
  };
  const run = core(),
    note = (F) => {
      if (F.bad) noteNan(F.bad[0], F, F.bad[1]), (F.bad = null);
    };
  const move = (F, dt) => {
    /* many towers at once: a little coarser rather than a stutter */
    const ns = clamp(Math.ceil(dt * Math.min(F.nc > 5000 ? 300 : 400, G.phys > 12 ? 130 : G.phys > 7 ? 190 : G.phys > 4 ? 260 : 400)), 1, 7),
      br = run(F, dt, ns, G.phys < 11);
    note(F);
    return br;
  };
  /* ---------- the other cores ---------- */
  /* What a house looks like goes over once; then in every picture where its corners are, and back comes where they are now.
     What the game has done to it meanwhile (a blow, a room gone) is added to that, so nothing gets lost */
  const farm = () => {
    const make = (core) => {
      const run = core(),
        H = new Map();
      onmessage = (e) => {
        const d = e.data;
        if (d.clear) return void H.clear();
        if (d.off) return void H.delete(d.off);
        if (d.ping) return void postMessage({ pong: 1 });
        const t0 = performance.now(),
          out = [],
          back = [];
        for (const q of d.b) {
          if (q.top) H.set(q.id, { ...q.top, sv: -1 });
          const F = H.get(q.id);
          if (!F) continue;
          const { n, nc } = F,
            g = new Float64Array(q.buf, 0, 6 * n),
            f = new Float32Array(q.buf, 48 * n, 3 * n + nc);
          F.P = g.subarray(0, 3 * n);
          F.O = g.subarray(3 * n);
          F.w = f.subarray(0, n);
          F.s = f.subarray(n, 2 * n);
          F.sT = f.subarray(2 * n, 3 * n);
          F.L0 = f.subarray(3 * n);
          F.ON = new Uint8Array(q.buf, 60 * n + 4 * nc, nc);
          F.wv = q.wv;
          F.j0 = q.j0;
          F.h = q.h;
          F.bad = null;
          const br = run(F, q.dt, q.ns, true);
          out.push({ id: q.id, tk: q.tk, buf: q.buf, br, nb: F.nb, bp: F.bp, h: F.h, bad: F.bad });
          back.push(q.buf);
        }
        postMessage({ b: out, ms: performance.now() - t0 }, back);
      };
    };
    const n = Math.min(6, Math.floor(((navigator.hardwareConcurrency || 2) - 1) / 2));
    if (n < 1 || typeof Worker === 'undefined') return;
    try {
      const url = URL.createObjectURL(new Blob([`(${make})(${core})`], { type: 'text/javascript' }));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url),
          W = { w, q: [], tr: [], ok: 0, ms: 0, load: 0, out: 0 };
        w.onmessage = (e) => {
          const d = e.data;
          if (d.pong) return void (W.ok = 1);
          W.ms += (d.ms - W.ms) * 0.2;
          W.out--;
          for (const m of d.b) home1(m);
        };
        /* a page that does not allow it, or something gone wrong over there: all of it is done here again */
        w.onerror = (e) => {
          e.preventDefault?.();
          Fw.bad = String(e.message || 'worker');
          for (const v of WK) (v.ok = 0), v.w.terminate();
          WK.length = 0;
          for (const F of Fw.L) lose(F);
        };
        w.postMessage({ ping: 1 });
        WK.push(W);
      }
    } catch (e) {
      WK.length = 0;
    }
  };
  const WK = (Fw.WK = []),
    ID = new Map();
  let ids = 0;
  const lose = (F) => {
    if (!F.fly) return;
    F.fly = 0;
    F.tk++;
    F.buf = null;
  };
  const home1 = (m) => {
    const F = ID.get(m.id);
    if (!F || F.tk !== m.tk || !F.fly) return;
    const { n, nc, P, O, s, L0, ON, S0 } = F,
      g = new Float64Array(m.buf, 0, 6 * n),
      f = new Float32Array(m.buf, 48 * n, 3 * n + nc),
      on = new Uint8Array(m.buf, 60 * n + 4 * nc, nc),
      k = 3 * n;
    for (let i = 0; i < k; i++) {
      P[i] = g[i] + (P[i] - S0[i]);
      O[i] = g[k + i] + (O[i] - S0[k + i]);
    }
    for (let i = 0; i < n; i++) s[i] = f[n + i];
    for (let i = 0; i < nc; i++) L0[i] = f[k + i];
    if (m.br) for (let i = 0; i < nc; i++) if (!on[i]) ON[i] = 0;
    F.fly = 0;
    F.buf = m.buf;
    F.h = m.h;
    F.nb = m.nb;
    F.bp = m.bp;
    F.br = m.br;
    F.got = 1;
    F.bad = m.bad;
    note(F);
  };
  const send = (F, dt) => {
    const { n, nc } = F;
    let top;
    if (!F.wk1) {
      F.wk1 = WK.reduce((a, b) => (b.load < a.load ? b : a));
      F.id ??= ++ids;
      ID.set(F.id, F);
      F.tk ??= 0;
      F.S0 = new Float64Array(6 * n);
      top = { n, nc, M: F.M, ny: F.ny, per: F.per, A: F.A, E: F.E, T: F.T, LM: F.LM, col: F.col, lim: F.lim, gr: F.gr };
    }
    const W = F.wk1,
      buf = F.buf || new ArrayBuffer(60 * n + 5 * nc),
      g = new Float64Array(buf, 0, 6 * n),
      f = new Float32Array(buf, 48 * n, 3 * n + nc);
    W.load += nc;
    g.set(F.P, 0);
    g.set(F.O, 3 * n);
    f.set(F.w, 0);
    f.set(F.s, n);
    f.set(F.sT, 2 * n);
    f.set(F.L0, 3 * n);
    new Uint8Array(buf, 60 * n + 4 * nc, nc).set(F.ON);
    F.S0.set(F.P, 0);
    F.S0.set(F.O, 3 * n);
    const rate = W.ms > 14 ? 190 : W.ms > 8 ? 280 : 400;
    W.q.push({ id: F.id, tk: F.tk, buf, wv: F.wv, j0: F.j0, h: F.h, dt, ns: clamp(Math.ceil(dt * (nc > 5000 ? Math.min(300, rate) : rate)), 1, 14), top });
    W.tr.push(buf);
    F.buf = null;
    F.fly = 1;
    F.sd = dt;
  };
  farm();
  /* the foot of an upper tier goes where the roof below it goes */
  const foot = (F) => {
    const T = F.B,
      B = T.on,
      K = B?.F;
    if (!B) return;
    const { P, O, R, M, sT } = F;
    F.free ??= new Uint8Array(M);
    let ch = 0;
    for (let i = 0; i < M; i++) {
      const o = i * 3,
        dx = R[o] - B.x,
        dz = R[o + 2] - B.z,
        u = clamp(((B.c * dx + B.s * dz) / B.w + 0.5) * B.nx, 0, B.nx - 1e-3),
        v = clamp(((-B.s * dx + B.c * dz) / B.d + 0.5) * B.nz, 0, B.nz - 1e-3),
        iu = u | 0,
        iv = v | 0,
        c = ((B.ny - 1) * B.nz + iv) * B.nx + iu,
        gone = !B.left || !B.cs[c];
      if (gone) {
        sT[i] = 0;
        if (!F.free[i]) {
          F.free[i] = 1;
          ch = 1;
        }
        continue;
      }
      if (F.free[i]) continue;
      if (!K) {
        sT[i] = 1;
        continue;
      }
      const fu = u - iu,
        fv = v - iv,
        p = K.M * K.ny + iv * K.a + iu;
      let x = 0,
        y = 0,
        z = 0,
        s = 0;
      /* no lists here: this runs for every foot of every house in every picture, and what is thrown away has to be swept up */
      for (let k = 0; k < 4; k++) {
        const q = p + (k & 1) + (k & 2 ? K.a : 0),
          e = (k & 1 ? fu : 1 - fu) * (k & 2 ? fv : 1 - fv);
        x += e * (K.P[q * 3] - K.R[q * 3]);
        y += e * (K.P[q * 3 + 1] - K.R[q * 3 + 1]);
        z += e * (K.P[q * 3 + 2] - K.R[q * 3 + 2]);
        s += e * K.s[q];
      }
      if (!isFinite(x + y + z + s)) {
        noteNan('foot', F, { i });
        continue;
      }
      P[o] = O[o] = R[o] + x;
      P[o + 1] = O[o + 1] = R[o + 1] + y;
      P[o + 2] = O[o + 2] = R[o + 2] + z;
      sT[i] = s;
      if (K.up && Math.abs(x) + Math.abs(y) + Math.abs(z) > 0.02) F.quiet = 0;
    }
    if (ch) weigh(F);
  };
  /* how each room sits now, what it loses, and when it goes to pieces */
  const UX = V3(),
    UY = V3(),
    UZ = V3();
  const quatOf = (B, out) => {
    /* turn from how it stood to how it is: axes of the room against the axes of the house */
    UY.normalize();
    UX.addScaledVector(UY, -UX.dot(UY)).normalize();
    UZ.crossVectors(UX, UY);
    const c = B.c,
      s = B.s;
    /* columns: where x, y, z of the untouched house point now */
    m4.set(
      UX.x * c - UZ.x * s, UY.x, UX.x * s + UZ.x * c, 0,
      UX.y * c - UZ.y * s, UY.y, UX.y * s + UZ.y * c, 0,
      UX.z * c - UZ.z * s, UY.z, UX.z * s + UZ.z * c, 0,
      0, 0, 0, 1,
    );
    return out.setFromRotationMatrix(m4);
  };
  const rooms = (F, dt) => {
    /* (almost) no room of it is left, only bare floors: after a moment they are pieces like all others. Before 24.52 they stayed hung in the skeleton, which then never came to rest */
    if (F.fall && F.pn && F.B.left <= F.B.cs.length * 0.03) F.lt = (F.lt || 0) + dt;
    const { B, P, O, R, N, M, a, nx, nz, ny, mv, bk } = F,
      cs = B.cs,
      iP = Bd.at.iP.array,
      iQ = Bd.at.iQ.array,
      iC = Bd.at.iC.array,
      iD = Bd.at.iD.array,
      ih = 1 / F.h;
    let low = ny,
      mx = 0,
      sp = 0,
      cx = 0,
      cz = 0,
      cn = 0,
      wr = 0;
    /* only for the eye (see release): what is worked out stays in its place */
    const dL = F.tp && F.tp.L.some((s) => s.dv) ? F.tp.L : null;
    let dj = -1,
      ds = null,
      dk = 0,
      ex = 0,
      ey = 0,
      ez = 0;
    for (let c = F.j0 * N; c < N * ny; c++) {
      if (!cs[c]) continue;
      const j = (c / N) | 0,
        i = c % N,
        l = (i / nx) | 0,
        u = i % nx,
        p = (j * M + l * a + u) * 3,
        A = a * 3,
        U = M * 3,
        n0 = p,
        n1 = p + 3,
        n2 = p + A,
        n3 = p + A + 3,
        n4 = p + U,
        n5 = n4 + 3,
        n6 = n4 + A,
        n7 = n6 + 3;
      /* centre of its floor and of its ceiling */
      const bx = (P[n0] + P[n1] + P[n2] + P[n3]) / 4,
        by = (P[n0 + 1] + P[n1 + 1] + P[n2 + 1] + P[n3 + 1]) / 4,
        bz = (P[n0 + 2] + P[n1 + 2] + P[n2 + 2] + P[n3 + 2]) / 4,
        tx = (P[n4] + P[n5] + P[n6] + P[n7]) / 4,
        ty = (P[n4 + 1] + P[n5 + 1] + P[n6 + 1] + P[n7 + 1]) / 4,
        tz = (P[n4 + 2] + P[n5 + 2] + P[n6 + 2] + P[n7 + 2]) / 4;
      /* one non-finite node would write a non-finite place into every
         piece of this cell below (and poison F.cx/cz): leave the pieces
         at their last finite place this step. Finite cells are untouched. */
      if (!isFinite(bx + by + bz + tx + ty + tz)) {
        noteNan('rooms-cell', F, { c, j });
        continue;
      }
      const rx = (R[n0] + R[n3]) / 2,
        ry = R[n0 + 1],
        rz = (R[n0 + 2] + R[n3 + 2]) / 2,
        h0 = B.ys[j + 1] - B.ys[j],
        d = Math.max(Math.abs(bx - rx), Math.abs(by - ry), Math.abs(bz - rz), Math.abs(tx - rx), Math.abs(ty - ry - h0), Math.abs(tz - rz)),
        vy = (P[n4 + 1] - O[n4 + 1] + P[n7 + 1] - O[n7 + 1]) * 0.5 * ih,
        vh = (Math.abs(P[n4] - O[n4]) + Math.abs(P[n4 + 2] - O[n4 + 2])) * ih;
      cx += bx;
      cz += bz;
      cn++;
      mx = Math.max(mx, d);
      sp = Math.max(sp, Math.abs(vy), vh);
      if (j < low && (d > 0.003 || vh > 0.02 || bk[c] || F.dm[c] > 0 || cs[c] === 2)) low = j;
      if (d < 0.004 && F.dm[c] < 0.3) continue; /* overloaded-but-undeformed rooms must still crack */
      wr = 1;
      if (dL) {
        if (j !== dj) {
          dj = j;
          ds = null;
          for (const s of dL)
            if (s.dv && j >= s.a && j < s.b) {
              const t = s.g.t / 0.5;
              if (t < 1) (ds = s), (dk = 1 - t * t * (3 - 2 * t));
              else s.dv = null;
            }
        }
        if (ds) {
          const q = (c - ds.a * N) * 3;
          ex = ds.dv[q] * dk;
          ey = ds.dv[q + 1] * dk;
          ez = ds.dv[q + 2] * dk;
        } else ex = ey = ez = 0;
      }
      const hy = ty - by,
        shx = tx - bx,
        shz = tz - bz,
        sh = Math.sqrt(shx * shx + shz * shz) / h0;
      if (d > 0.7 && !mv[c]) {
        mv[c] = 1;
        if (!F.fall) begin(F);
        /* one more thing that nobody stands on any more */ wake(B);
      }
      /* crushed, or torn out of shape */
      const hr = hy / h0,
        /* its four edges, reckoned here and not in a call: every number handed over was put in a box of its own first, half a megabyte of boxes in every picture of a street coming down */
        e1x = P[n5] - P[n4], e1y = P[n5 + 1] - P[n4 + 1], e1z = P[n5 + 2] - P[n4 + 2],
        e2x = P[n6] - P[n4], e2y = P[n6 + 1] - P[n4 + 1], e2z = P[n6 + 2] - P[n4 + 2],
        e3x = P[n1] - P[n0], e3y = P[n1 + 1] - P[n0 + 1], e3z = P[n1 + 2] - P[n0 + 2],
        e4x = P[n2] - P[n0], e4y = P[n2 + 1] - P[n0 + 1], e4z = P[n2 + 2] - P[n0 + 2],
        w0 = Math.sqrt(e3x * e3x + e3y * e3y + e3z * e3z) / B.su,
        w1 = Math.sqrt(e4x * e4x + e4y * e4y + e4z * e4z) / B.sv,
        wide = Math.max(
          Math.abs(Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z) / B.su - 1),
          Math.abs(Math.sqrt(e2x * e2x + e2y * e2y + e2z * e2z) / B.sv - 1),
          Math.abs(w0 - 1),
          Math.abs(w1 - 1),
        );
      if (cs[c] !== 3) {
        if (!(F.tp && j >= F.tp.j - 1) && (hr < 0.62 || (mv[c] && by < GY + 1.2 && vy < -2.5))) {
          const e = clamp(2 - vy * 0.42, 2, 13);
          if (Math.random() < 0.82 && wide < 0.4) flat(F, c, e);
          else burst(F, c, e);
          continue;
        }
        if (!(F.tp && j >= F.tp.j) && (wide > (F.tp && j === F.tp.j - 1 ? 0.6 : 0.3) || (sh > (F.tp && j === F.tp.j - 1 ? 1.1 : 0.75) && hr < 0.85))) {
          burst(F, c, clamp(2 - vy * 0.42, 2, 15));
          continue;
        }
        /* it has come down a good way and slows: it does not stay a box */
        if (d > 2.4 && mv[c] && !(F.tp && j >= F.tp.j)) {
          const q = Math.abs(vy) + vh;
          if (Math.random() < dt * (q < 2.5 ? 5 : q < 6 ? 0.9 : 0.05)) {
            if (Math.random() < 0.7) flat(F, c, 2.5);
            else burst(F, c, 3);
            continue;
          }
        }
      } else {
        /* a floor on its own: goes where its four corners go */
        const alone = !((u && cs[c - 1]) || (u < nx - 1 && cs[c + 1]) || (l && cs[c - nx]) || (l < nz - 1 && cs[c + nx]));
        if (Math.abs(w0 - 1) > 0.32 || Math.abs(w1 - 1) > 0.32 || (alone && Math.random() < dt * 3) || d > 60 || (F.lt > 1.5 && Math.random() < dt * 4) || (mv[c] && F.fo && (by < GY + 1.2 || F.fo.t > 6) && Math.random() < dt * 1.5)) {
          const n = B.id[c];
          cs[c] = 0;
          F.pn--;
          F.dirty = 1;
          if (n >= 0 && ST[n] === 1) {
            const o = Bd.I.OWN[n];
            if (o) o[1] = -1;
            loosen(n, (P[n0] - O[n0]) * ih, vy, (P[n0 + 2] - O[n0 + 2]) * ih, 0.5);
          }
          continue;
        }
        UX.x = e3x + P[n3] - P[n2];
        UX.y = e3y + P[n3 + 1] - P[n2 + 1];
        UX.z = e3z + P[n3 + 2] - P[n2 + 2];
        UX.normalize();
        UZ.x = e4x + P[n3] - P[n1];
        UZ.y = e4y + P[n3 + 1] - P[n1 + 1];
        UZ.z = e4z + P[n3 + 2] - P[n1 + 2];
        UZ.normalize();
        UY.crossVectors(UZ, UX);
        if (UY.lengthSq() < 0.05) UY.set(0, 1, 0);
        quatOf(B, q0);
        const n = B.id[c],
          o = n * 3,
          e = n * 4;
        Bd.mk[n >> 6] |= 2;
        iP[e] = (X[o] = bx) + ex;
        iP[e + 1] = (X[o + 1] = by + 0.15) + ey;
        iP[e + 2] = (X[o + 2] = bz) + ez;
        Q[e] = iQ[e] = q0.x;
        Q[e + 1] = iQ[e + 1] = q0.y;
        Q[e + 2] = iQ[e + 2] = q0.z;
        Q[e + 3] = iQ[e + 3] = q0.w;
        continue;
      }
      /* what has lost its neighbours does not fly on as a box */
      if (mv[c] && (vy < -1.2 || vh > 1.2) && !(F.tp && j >= F.tp.j)) {
        const nb =
          (u && cs[c - 1] ? 1 : 0) +
          (u < nx - 1 && cs[c + 1] ? 1 : 0) +
          (l && cs[c - nx] ? 1 : 0) +
          (l < nz - 1 && cs[c + nx] ? 1 : 0) +
          (j && cs[c - N] ? 1 : 0) +
          (j < ny - 1 && cs[c + N] ? 1 : 0);
        if (Math.random() < dt * (nb < 2 ? 12 : nb < 3 ? 5 : nb < 4 ? 1.5 : nb < 5 ? 0.3 : 0.02)) {
          burst(F, c, 2 + Math.min(5, Math.abs(vy) * 0.18));
          continue;
        }
      }
      /* skin and corners come off while it moves */
      if (mv[c] && Math.random() < dt * (0.004 + 0.0045 * Math.min(22, Math.abs(vy) + vh) + Math.max(0, wide - 0.06) * 2.4) * (edge(F, c) ? 1 : 0.3) * (F.tp && j >= F.tp.j ? 0.05 : 1)) {
        burst(F, c, 2.5 + Math.min(5, Math.abs(vy) * 0.2));
        continue;
      }
      UX.x = e3x + P[n3] - P[n2] + e1x + P[n7] - P[n6];
      UX.y = e3y + P[n3 + 1] - P[n2 + 1] + e1y + P[n7 + 1] - P[n6 + 1];
      UX.z = e3z + P[n3 + 2] - P[n2 + 2] + e1z + P[n7 + 2] - P[n6 + 2];
      UY.x = shx;
      UY.y = hy;
      UY.z = shz;
      quatOf(B, q0);
      const mxx = (bx + tx) / 2,
        myy = (by + ty) / 2,
        mzz = (bz + tz) / 2;
      /* panes crack with the strain of the frame round them */
      let cr = Math.min(1, wide * 7 + sh * 5 + (1 - Math.min(1, hr)) * 2.2 + (bk[c] ? 0.5 : 0) + F.dm[c] * 0.85); /* overloaded rooms crack before they buckle */
      if (F.tp && j >= F.tp.j) {
        /* it turns without being bent: only near the crushed end the panes go, and some here and there */
        cr = 0;
        for (const s of F.tp.L) if (j >= s.a && j < s.b) cr = clamp(0.95 - (j - s.lo[i]) * 0.16 - 0.35 * hs(c, 7), 0, 1);
      }
      if (cs[c] === 1) {
        const n = B.id[c];
        if (n < 0) continue;
        const o = n * 3,
          e = n * 4;
        Bd.mk[n >> 6] |= 2;
        iP[e] = (X[o] = mxx) + ex;
        iP[e + 1] = (X[o + 1] = myy) + ey;
        iP[e + 2] = (X[o + 2] = mzz) + ez;
        Q[e] = iQ[e] = q0.x;
        Q[e + 1] = iQ[e + 1] = q0.y;
        Q[e + 2] = iQ[e + 2] = q0.z;
        Q[e + 3] = iQ[e + 3] = q0.w;
        if (cr > iP[e + 3] + 0.12 && cr > 0.25) {
          iP[e + 3] = cr;
          if (edge(F, c) && F.gl-- > 0) {
            const ox = mxx - F.cx,
              oz = mzz - F.cz,
              q = Math.hypot(ox, oz) || 1;
            Gt.burst('glass', { x: mxx + (ox / q) * B.su * 0.5, y: myy, z: mzz + (oz / q) * B.sv * 0.5 }, { x: (ox / q) * 3, y: vy * 0.6, z: (oz / q) * 3 }, 26, 2.6, { r: B.su });
          }
        }
        continue;
      }
      const E = B.el.get(c);
      if (!E) continue;
      const u0 = -B.w / 2 + u * B.su,
        v0 = -B.d / 2 + l * B.sv,
        y0 = B.ys[j];
      /* the eight corners are read once for the room, not once for every piece of it */
      const p0x = P[n0], p0y = P[n0 + 1], p0z = P[n0 + 2],
        p1x = P[n1], p1y = P[n1 + 1], p1z = P[n1 + 2],
        p2x = P[n2], p2y = P[n2 + 1], p2z = P[n2 + 2],
        p3x = P[n3], p3y = P[n3 + 1], p3z = P[n3 + 2],
        p4x = P[n4], p4y = P[n4 + 1], p4z = P[n4 + 2],
        p5x = P[n5], p5y = P[n5 + 1], p5z = P[n5 + 2],
        p6x = P[n6], p6y = P[n6 + 1], p6z = P[n6 + 2],
        p7x = P[n7], p7y = P[n7 + 1], p7z = P[n7 + 2];
      for (const n of E.e) {
        if (ST[n] !== 1) continue;
        const e = n * 4,
          o = n * 3,
          fu = Math.min(1.1, Math.max(-0.1, (iC[e] + iD[e] * 0.5 - u0) / B.su)),
          fy = Math.min(1.05, Math.max(-0.05, (iC[e + 1] + iD[e + 1] * 0.5 - y0) / h0)),
          fv = Math.min(1.1, Math.max(-0.1, (iC[e + 2] + iD[e + 2] * 0.5 - v0) / B.sv)),
          gu = 1 - fu,
          gv = 1 - fv;
        let lo, hi;
        lo = (p0x * gu + p1x * fu) * gv + (p2x * gu + p3x * fu) * fv;
        hi = (p4x * gu + p5x * fu) * gv + (p6x * gu + p7x * fu) * fv;
        Bd.mk[n >> 6] |= 2;
        iP[e] = (X[o] = lo + (hi - lo) * fy) + ex;
        lo = (p0y * gu + p1y * fu) * gv + (p2y * gu + p3y * fu) * fv;
        hi = (p4y * gu + p5y * fu) * gv + (p6y * gu + p7y * fu) * fv;
        iP[e + 1] = (X[o + 1] = lo + (hi - lo) * fy) + ey;
        lo = (p0z * gu + p1z * fu) * gv + (p2z * gu + p3z * fu) * fv;
        hi = (p4z * gu + p5z * fu) * gv + (p6z * gu + p7z * fu) * fv;
        iP[e + 2] = (X[o + 2] = lo + (hi - lo) * fy) + ez;
        Q[e] = iQ[e] = q0.x;
        Q[e + 1] = iQ[e + 1] = q0.y;
        Q[e + 2] = iQ[e + 2] = q0.z;
        Q[e + 3] = iQ[e + 3] = q0.w;
        if (TY[n] === 4 && cr > iP[e + 3] && iP[e + 3] < 1) iP[e + 3] = Math.min(0.99, cr);
      }
      /* the furniture stands on that floor: it goes along, and slides off when the floor tips */
      if (E.it.length) {
        const tilt = 1 - q0.x * q0.x * 2 - q0.z * q0.z * 2;
        if (tilt < 0.988 || (vy < -3 && Math.random() < dt * 6)) spill(E, B, (P[n0] - O[n0]) * ih, vy, (P[n0 + 2] - O[n0 + 2]) * ih, 1.2 + (1 - tilt) * 12);
        else {
          const gx = bx - rx,
            gy = by - ry,
            gz = bz - rz,
            L = (E.d ??= [0, 0, 0]);
          if (Math.abs(gx - L[0]) + Math.abs(gy - L[1]) + Math.abs(gz - L[2]) > 0.03) {
            for (let i = 0; i < E.it.length; i += 2) {
              const b = E.it[i + 1];
              if (b.own !== B || b.z0 !== 3) continue;
              b.x += gx - L[0];
              b.y += gy - L[1];
              b.z += gz - L[2];
              Sh.k[E.it[i]].d = !0;
            }
            L[0] = gx;
            L[1] = gy;
            L[2] = gz;
          }
        }
      }
    }
    if (cn) {
      F.cx = cx / cn;
      F.cz = cz / cn;
    }
    F.mx = mx;
    F.sp = sp;
    F.lo = low;
    if (wr) Bd.fin = 1;
  };
  /* a house whose turn does not come in this picture goes on as fast as it was going: only its rooms are pushed along, nothing is worked out, and its next turn puts
     them exactly where they belong. Without it, with a whole street coming down, each house stood still for two pictures out of three and then jumped */
  const glide = (F, dt) => {
    const { B, P, O, N, M, a, nx, nz, ny, mv } = F,
      cs = B.cs,
      id = B.id,
      iP = Bd.at.iP.array,
      k = (dt / F.h) * 0.5,
      E3 = (M + a + 1) * 3;
    for (let j = F.j0; j < ny; j++)
      for (let l = 0; l < nz; l++)
        for (let u = 0, c = (j * nz + l) * nx, p = (j * M + l * a) * 3; u < nx; u++, c++, p += 3) {
          const w = cs[c];
          if (!w || !mv[c]) continue;
          /* a whole room with whole rooms on all sides of it: nobody sees it */
          if (w === 1 && u && l && u < nx - 1 && l < nz - 1 && j < ny - 1 && cs[c - 1] === 1 && cs[c + 1] === 1 && cs[c - nx] === 1 && cs[c + nx] === 1 && cs[c + N] === 1) continue;
          const q = p + E3,
            x = (P[p] - O[p] + P[q] - O[q]) * k,
            y = (P[p + 1] - O[p + 1] + P[q + 1] - O[q + 1]) * k,
            z = (P[p + 2] - O[p + 2] + P[q + 2] - O[q + 2]) * k;
          /* what has nearly reached the street waits for its turn */
          if (!(Math.abs(x) + Math.abs(y) + Math.abs(z) < 3) || P[p + 1] < GY + 1.5) continue;
          if (w === 2) {
            const E = B.el.get(c);
            if (!E) continue;
            const L = E.e;
            for (let i = 0; i < L.length; i++) {
              const n = L[i];
              if (ST[n] !== 1) continue;
              const e = n * 4,
                o = n * 3;
              Bd.mk[n >> 6] |= 2;
              X[o] = iP[e] += x;
              X[o + 1] = iP[e + 1] += y;
              X[o + 2] = iP[e + 2] += z;
            }
          } else if (id[c] >= 0) {
            const e = id[c] * 4,
              o = id[c] * 3;
            Bd.mk[id[c] >> 6] |= 2;
            X[o] = iP[e] += x;
            X[o + 1] = iP[e + 1] += y;
            X[o + 2] = iP[e + 2] += z;
          }
        }
    Bd.fin = 1;
  };
  /* from here on it is coming down */
  const begin = (F) => {
    F.fall = 1;
    const B = F.B;
    B.fell = 1;
    B.falls.push((F.fo = { fw: 1, done: !1, L: [], t: 0, hold: 0, p: V3(B.x, B.y0 + B.h * 0.6, B.z) }));
    Snd.at('rubble', F.fo.p, G.cam.position, 1.3, 0.62);
    Snd.at('tear', F.fo.p, G.cam.position, 1.1, 0.5);
    G.onFall?.(B, F);
  };
  /* what comes down hits what still stands: other houses, and its own lower storeys when it has moved aside */
  const meet = (F, dt) => {
    const { P, O, w, n, M, s } = F,
      ih = 1 / F.h;
    let left = 26;
    const st = 7;
    F.mi = ((F.mi || 0) + 1) % st;
    for (let i = M + F.mi; i < n && left > 0; i += st) {
      if (!w[i] || s[i] > 0.5) continue;
      const o = i * 3,
        vx = (P[o] - O[o]) * ih,
        vy = (P[o + 1] - O[o + 1]) * ih,
        vz = (P[o + 2] - O[o + 2]) * ih;
      if (vx * vx + vy * vy + vz * vz < 9) continue;
      left--;
      const x = P[o],
        y = P[o + 1] - 0.6,
        z = P[o + 2];
      let r = Bd.where(x, y, z);
      if (!r) {
        const c = City.hit(x, y, z);
        if (c?.b?.[7] && c.b[7] !== City.px && Bd.L.length < Bd.I.LIM) {
          const T = Bd.smash(c.b, { x, y, z });
          if (T) T.chk = 1;
          r = Bd.where(x, y, z);
        }
      }
      if (!r) continue;
      const T = r.B,
        c = r.c;
      if (T === F.B && !F.fall) continue;
      if (T.F || Fw.can(T)) {
        const K = T.F?.up ? ((T.F.quiet = 0), T.F) : Fw.touch(T);
        K.dm[c] += 0.7;
        if (K.dm[c] > 1) burst(K, c, clamp(3 - vy * 0.35, 3, 12));
      } else Bd.I.crush(T, c, vy, vx, vz);
      for (let g = 0; g < 3; g++) O[o + g] += (P[o + g] - O[o + g]) * 0.3;
    }
    void dt;
  };
  /* the other shafts of the same tower hang on this one: they are torn along the joint */
  const tear = (F) => {
    const B = F.B;
    for (const T of B.grp) {
      if (T === B || T.on === B || B.on === T || !T.left || !Fw.can(T)) continue;
      const dx = T.x - B.x,
        dz = T.z - B.z,
        r = Math.max(T.w, T.d) / 2 + 1.6;
      if (Math.abs(B.c * dx + B.s * dz) > B.w / 2 + r || Math.abs(-B.s * dx + B.c * dz) > B.d / 2 + r) continue;
      /* one that is moving already only stays awake: its parts have not changed by this */
      const K = T.F?.up ? ((T.F.quiet = 0), T.F) : Fw.touch(T);
      for (let q = 0; q < 14; q++) {
        const c = (Math.random() * T.cs.length) | 0;
        if (!T.cs[c]) continue;
        mid(T, c, p0);
        const ux = p0.x - B.x,
          uz = p0.z - B.z,
          j = Bd.I.layer(B, p0.y - B.y0);
        if (j < 0) continue;
        if (Math.abs(B.c * ux + B.s * uz) < B.w / 2 + T.su * 1.2 && Math.abs(-B.s * ux + B.c * uz) < B.d / 2 + T.sv * 1.2) {
          let g = 0;
          for (let i = 0; i < F.N; i += 3) if (F.mv[j * F.N + i] || !B.cs[j * F.N + i]) g = 1;
          if (g) K.dm[c] += 0.35 + 0.5 * Math.random();
        }
      }
    }
  };
  const rest = (F) => {
    F.up = 0;
    F.O.set(F.P);
    if (F.fo) {
      F.fo.done = !0;
      Bd.dirty = 1;
    }
    F.fall = 0;
    F.fo = null;
    F.rid = 0;
  };
  /* what follows from where the skeleton has gone */
  const after = (F, dt, br) => {
    const B = F.B;
    if (F.tp) pose(F);
    if (br && F.nb) {
      const o = F.bp * 3;
      if (Math.random() < 0.6) Gt.burst('stone', { x: F.P[o], y: F.P[o + 1], z: F.P[o + 2] }, { x: 0, y: -1, z: 0 }, Math.min(60, br * 9), 4, { r: 2.5 });
      noise(Math.random() < 0.5 ? 'tear' : 'crunch', V3(F.P[o], F.P[o + 1], F.P[o + 2]), clamp(0.25 + br * 0.03, 0.25, 0.9), 0.35 + Math.random() * 0.3, 0.09);
    }
    F.big = 0;
    F.cx ??= B.x;
    F.cz ??= B.z;
    rooms(F, dt);
    if (F.fall) {
      if (!F.dk) {
        F.dk = 1;
        Bd.dark(B, B.y0 + B.ys[clamp(F.lo ?? 0, 0, F.ny - 1)]);
      }
      F.fo.t += dt;
      F.fo.p.set(F.cx, Math.max(GY + 4, F.fo.p.y), F.cz);
      meet(F, dt);
      if (F.sp > 2.5 && !F.rid) {
        F.rid = 1;
        /* whatever lies loose on its floors flies with it */
        let y = 1e9;
        for (let c = 0; c < F.mv.length; c++)
          if (F.mv[c]) {
            y = B.y0 + B.ys[(c / F.N) | 0];
            break;
          }
        const L = [];
        Sh.ride(B, y, L);
        Sh.drop(L, V3(0, -1, 0));
      }
    }
    if (F.big > 2) {
      const p = V3(F.cx + rn() * B.w * 0.6, GY + 3, F.cz + rn() * B.d * 0.6),
        d = p.distanceTo(G.cam.position);
      F.dt = (F.dt || 0) - dt;
      if (F.dt <= 0) {
        F.dt = 0.22;
        Bd.dust(p.x, p.y, p.z, Math.min(4, F.big * 0.3), 6);
      }
      Bl.shake = Math.max(Bl.shake || 0, clamp((F.big * 0.05) / (1 + d * 0.006), 0, 0.7));
      noise('thud', p, clamp(0.35 + F.big * 0.03, 0.35, 1), 0.42 + Math.random() * 0.25, 0.13);
    }
    /* at rest again */
    F.quiet = F.sp < 0.05 && !(F.crit > 0.02 && F.crit < 1) && !F.dirty ? F.quiet + dt : 0;
    if (F.quiet > (G.phys > 9 ? 0.6 : 1.2)) rest(F);
  };
  /* ---------- every picture ---------- */
  /* shn: which picture; gT: what the gliding cost in the last one, taken from the share of the others, so that the whole costs no more than before */
  let shn = 0,
    gT = 0;
  const turn = (F, dt) => {
    F.shn = shn;
    F.gGap = (F.gWait || 0) + dt;
    F.gWait = F.gGone = 0;
  };
  Fw.step = (dt) => {
    if (!Fw.L.length || !(dt > 0)) return;
    shn++;
    dt = Math.min(dt, 0.034);
    for (const g of [...TPL]) bodyStep(g, dt);
    for (const g of TPL) riders(g);
    /* did: houses touched in this picture, also those that turned out to be at rest: they cost as much */
    let work = 0,
      did = 0;
    /* the test bench counts step by step without waiting for anyone: there all is done here */
    const far = WK.length > 0 && !Fw.sync && WK.every((w) => w.ok);
    for (const W of WK) W.load = 0;
    for (const F of Fw.L) if (F.up && F.wk1) F.wk1.load += F.nc;
    /* a fixed share of every picture, whatever comes down: who had to wait goes first next time, with the time he missed */
    const T0 = performance.now(),
      Q = Fw.L.length > 1 ? [...Fw.L].sort((a, b) => (b.own || 0) - (a.own || 0)) : Fw.L;
    for (const F of Q) {
      const B = F.B;
      if (!B.left && !F.pn) {
        if (F.up) {
          F.up = 0;
          if (F.fo) F.fo.done = !0;
        }
        continue;
      }
      if (F.base && B.on?.F?.up) F.up = 1;
      if (!F.up) continue;
      if (F.fly) {
        /* still being worked on over there */
        if (far) {
          F.own = Math.min(0.1, (F.own || 0) + dt);
          continue;
        }
        lose(F);
      }
      /* a house that only creaks is asked every third picture when there is much to do: the time goes to those that are falling */
      if (G.phys > 6 && F.live && !F.fall && F.sp < 0.6 && !F.dirty && (F.sk = (F.sk || 0) + 1) % 3) {
        F.own = Math.min(0.1, (F.own || 0) + dt);
        F.at -= dt;
        continue;
      }
      if ((work || did) && performance.now() - T0 + gT > ((F.own || 0) < 0.026 ? (G.phys > 7 ? 2.8 : 4.5) : G.phys > 9 ? 4.2 : 7)) {
        /* too much at once: the farther ones wait their turn */ F.own = (F.own || 0) + dt;
        continue;
      }
      did++;
      const dt0 = dt;
      if (F.got) {
        /* what came back from the other core: now it shows */
        F.got = 0;
        turn(F, dt);
        after(F, F.sd, F.br);
        if (!F.up) continue;
      }
      /* what does not fit into this step is not lost: or a house that had to wait falls in slow motion */
      const want = dt + (F.own || 0);
      dt = Math.min(far ? 0.05 : 0.034, want);
      F.own = Math.min(0.1, want - dt);
      F.t += dt;
      F.gl = 10;
      if (F.base && !(F.tp && !F.tp.j)) foot(F);
      if (F.dirty) {
        F.wk = 1;
        refresh(F);
      }
      F.at -= dt;
      if (F.at <= 0) {
        const e = Math.min(0.1, 0.05 + Math.max(0, -F.at));
        loads(F, Math.max(e, dt));
        /* keep the remainder: resetting to e quantised the period
           up to the frame grid (4 frames = 0.067 s at 60/30 fps),
           so dm/release timing ran ~25% slow against the 0.05 dt
           loads is called with. dt here is capped at 0.034 < e, so
           the accumulator can never fall a whole period behind. */
        F.at = Math.max(F.at + e, 0.01);
        /* only while it moves: two that lie side by side kept each other awake for good */
        if (F.fall && F.sp > 0.05 && (F.k9 = (F.k9 || 0) + 1) % 4 === 0) tear(F);
        if (F.sp > 0.05 || F.mx > 0.01) for (const T of tiers(B)) if (!T.F?.up) Fw.touch(T);
        /* does anything hang, move or creak at all? */
        let a = F.sp > 0.03 || F.crit > 0.02 ? 1 : 0;
        for (let i = F.M; i < F.n && !a; i++) if (F.w[i] && F.sT[i] < 1) a = 1;
        F.live = a || F.tp?.L.some((s) => !s.g.sl) ? 1 : 0;
      }
      if (!F.live && !F.wob) {
        F.quiet += dt;
        if (F.quiet > 0.4) rest(F);
        dt = dt0;
        continue;
      }
      F.j0 = F.base ? 0 : Math.max(0, Math.min(F.lo, F.ny - 1) - 3);
      work += F.nc - F.j0 * F.per;
      if (F.wob > 0) F.wob = Math.max(0, F.wob - dt);
      if (far) {
        send(F, dt);
        dt = dt0;
        continue;
      }
      turn(F, dt0);
      F.sd = dt;
      after(F, dt, move(F, dt));
      dt = dt0;
    }
    /* those that did not get their turn. Not those behind him or far off */
    const T1 = performance.now(),
      cp = G.cam.position,
      ce = G.cam.matrixWorld.elements;
    for (const F of Q) {
      if (!F.up || !F.fall || F.sp < 0.6 || F.shn === undefined || F.shn === shn) continue;
      const B = F.B,
        x = B.x - cp.x,
        z = B.z - cp.z;
      F.gWait += dt;
      const y = B.y0 + B.h / 2 - cp.y,
        q = x * x + y * y + z * z;
      if (q > 1.44e6 || x * ce[8] + y * ce[9] + z * ce[10] > B.h + B.w + B.d) continue;
      /* never further than its next turn will bring it, and evenly over as many pictures as it waited the last time: or it would have to go back a little */
      const d = Math.min(F.gWait * Math.min(1, F.sd / F.gGap), F.sd) - F.gGone;
      /* and only once it would be seen: a point of a 4K picture is 0.44 thousandths of the distance */
      if (!(d > 1e-4) || (F.sp * d) ** 2 < q * 1.9e-7) continue;
      F.gGone += d;
      glide(F, d);
    }
    gT = performance.now() - T1;
    for (const W of WK) if (W.q.length) {
      W.w.postMessage({ b: W.q }, W.tr);
      W.q = [];
      W.tr = [];
      W.out++;
    }
    Fw.on = work;
  };
  /* a house that is far behind: its skeleton is forgotten */
  Fw.drop = (B) => {
    const F = B.F;
    if (!F) return;
    lose(F);
    if (F.wk1 && F.id !== undefined) F.wk1.w.postMessage({ off: F.id });
    ID.delete(F.id);
    const i = Fw.L.indexOf(F);
    if (i >= 0) Fw.L.splice(i, 1);
    for (let q = TPL.length - 1; q >= 0; q--) if (TPL[q].L.some((s) => s.F === F)) TPL.splice(q, 1);
    B.F = undefined;
  };
  Fw.reset = () => {
    TPL.length = 0;
    born = 0;
    for (const F of Fw.L) (F.B.F = null), lose(F);
    ID.clear();
    for (const W of WK) W.w.postMessage({ clear: 1 });
    Fw.L.length = 0;
    Fw.on = 0;
  };
}
