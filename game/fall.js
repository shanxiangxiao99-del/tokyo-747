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
  const REL = [0.96, 0.62, 0.85, 0.5],
    TEN = [0.03, 0.05, 0.045, 0.07],
    CMP = [0.022, 0.05, 0.05, 0.07];
  const p0 = V3(),
    p1 = V3(),
    v0 = V3(),
    v1 = V3(),
    q0 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4();
  Fw.can = (B) => LV > 0 && !B.hou && B.st < 6.6 && B.ny > 1 && B.nx * B.nz * B.ny < 9000;
  /* ---------- the skeleton ---------- */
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
        P: new Float32Array(n * 3),
        O: new Float32Array(n * 3),
        R: new Float32Array(n * 3),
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
        at: 0,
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
    F.per = k / ny;
    F.W = new Float32Array(ny);
    /* what every room has to carry when all is well, and how much more it can take */
    const sf = [1.75, 1.95, 3, 2.25][B.tp ?? 1] * (B.st > 5.5 ? 1.25 : 1);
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
    const u = F.W[0] || 1;
    for (let i = 0; i < F.n; i++) w[i] = m[i] > 0 && (i >= M || F.free?.[i]) ? u / m[i] : 0;
    if (F.tp) for (let i = F.tp.j * M; i < F.n; i++) w[i] = 0;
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
    let crit = 0;
    for (let j = ny - 1; j >= 0; j--) {
      /* a part that goes over as one carries itself */
      if (F.tp && j >= F.tp.j - 1) continue;
      const wt = F.W[j],
        o = j * N;
      let n = 0,
        tot = 0,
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
        /* the rooms next to a gap take over, the nearest most */
        let s = 0;
        for (let r = 1; r < 4 && !s; r++) {
          for (let pass = 0; pass < 2; pass++)
            for (let dv = -r; dv <= r; dv++)
              for (let du = -r; du <= r; du++) {
                if (Math.max(Math.abs(du), Math.abs(dv)) !== r) continue;
                const uu = u + du,
                  vv = v + dv;
                if (uu < 0 || vv < 0 || uu >= nx || vv >= nz) continue;
                const k = vv * nx + uu;
                if (!al[k]) continue;
                const e = du && dv ? 0.5 : 1;
                if (!pass) s += e;
                else q[k] += (L * e) / s;
              }
          if (!s) continue;
        }
      }
      if (!n) {
        up.fill(0, 0, N);
        continue;
      }
      /* off centre: the far edge is relieved, the near edge pressed */
      sx /= n;
      sz /= n;
      const ex = lx / tot - sx,
        ez = lz / tot - sz;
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
        let cc = cp[c];
        if (cs[c] === 2) {
          const E = B.el.get(c);
          cc *= E ? 0.2 + 0.8 * Math.min(1, E.e.length / Math.max(1, E.n0)) : 0.2;
        }
        const r = (L * dy) / cc;
        if (r > 1) {
          dm[c] += dt * Math.min(14, 0.35 + (r - 1) * 1.7) * (0.6 + 0.8 * Math.random());
          crit = Math.max(crit, dm[c]);
          if (dm[c] > 1) buckle(F, c);
        }
      }
    }
    F.crit = crit;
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
    const n = Math.ceil(L.length * k);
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
  /* ---------- a tower that is cut through goes over: everything above the cut turns as one body about the edge it still leans on, faster and faster,
     slips off, and is ground up from the side that strikes first ---------- */
  const TPL = [];
  Fw.topple = (B, y, dx, dz, om) => {
    const F = Fw.touch(B);
    if (!F || F.tp || F.ny < 6) return 0;
    let j0 = 0;
    while (j0 < F.ny - 1 && B.y0 + B.ys[j0 + 1] < y + 1) j0++;
    j0 = clamp(j0 + 1, 1, F.ny - 3);
    const hy = B.y0 + B.ys[j0],
      /* how far the edge on the falling side is from the middle */
      r = Math.abs(B.c * dx + B.s * dz) * B.w * 0.5 + Math.abs(-B.s * dx + B.c * dz) * B.d * 0.5,
      g = { L: [], H: V3(B.x + dx * r * 0.55, hy, B.z + dz * r * 0.55), dx, dz, a: 0, w: om, v: V3(), t: 0, slip: 0, hh: 0, ld: 0 },
      take = (K, j) => {
        K.tp = { j, g, R: K.P.slice(j * K.M * 3) };
        K.up = 1;
        K.live = 1;
        K.dirty = 1;
        weigh(K);
        g.L.push(K);
        g.hh = Math.max(g.hh, K.B.y0 + K.B.h - hy);
        for (const T of tiers(K.B)) {
          const Q = Fw.touch(T);
          if (Q && !Q.tp) take(Q, 0);
        }
      };
    take(F, j0);
    /* the storey of the cut: open where the blow came in, crushed where the weight now rests */
    for (let i = 0; i < F.N; i++) {
      const c = (j0 - 1) * F.N + i;
      if (!B.cs[c]) continue;
      const u = ((i % F.nx) + 0.5) / F.nx - 0.5,
        v = (((i / F.nx) | 0) + 0.5) / F.nz - 0.5,
        q = u * (B.c * dx + B.s * dz) * 2 + v * (-B.s * dx + B.c * dz) * 2;
      if (q < -0.1) burst(F, c, 6);
      else buckle(F, c);
    }
    Bd.dark(B, hy - 4);
    TPL.push(g);
    return 1;
  };
  const lean = (g, dt) => {
    g.t += dt;
    const H2 = Math.max(18, g.hh);
    if (!g.slip) {
      /* a rod on its edge; the crushed storey gives way under it all the while */
      g.w += ((1.5 * 9.81) / H2) * Math.sin(Math.min(1.5, g.a + 0.035)) * dt;
      g.a += g.w * dt;
      if (g.sk === undefined) g.sk = 0;
      if (g.sk < 3.4) {
        const d = Math.min(3.4 - g.sk, dt * Math.min(6, 0.6 + g.t * 3));
        g.sk += d;
        g.H.y -= d;
      }
      if (g.a > 0.62 + 0.25 * Math.min(1, H2 / 90)) {
        /* the edge breaks: from here it falls, still turning */
        g.slip = 1;
        g.v.set(g.dx, 0, g.dz).multiplyScalar(g.w * H2 * 0.12);
      }
    } else {
      g.v.y -= 9.81 * dt * 0.92;
      g.a += g.w * dt;
      g.H.addScaledVector(g.v, dt);
    }
    if (g.t > 26) g.end = 1;
    if (g.end || !g.L.some((F) => F.B.left > 0 && F.tp)) {
      for (const F of g.L) if (F.tp) loose(F);
      TPL.splice(TPL.indexOf(g), 1);
    }
  };
  /* the body lets go of a house: what is left of it goes on by itself with the speed it had */
  const loose = (F) => {
    F.tp = null;
    F.dirty = 1;
    weigh(F);
    F.sT.fill(0, F.M);
    if (F.free) F.free.fill(1);
  };
  const stiff = (F, dt) => {
    const { P, O, M } = F,
      { j, g, R } = F.tp,
      cs = Math.cos(g.a),
      sn = Math.sin(g.a),
      /* where it was one small step ago, so that everything thrown off has its true speed */
      a1 = g.a - g.w * F.h,
      c1 = Math.cos(a1),
      s1 = Math.sin(a1),
      { x: hx, y: hy, z: hz } = g.H,
      ox = g.H0 ? 0 : 0;
    g.H0 ??= V3(hx, hy + (g.sk || 0), hz);
    void ox;
    const { x: x0, y: y0, z: z0 } = g.H0;
    for (let i = j * M, k = 0; i < F.n; i++, k += 3) {
      const rx = R[k] - x0,
        ry = R[k + 1] - y0,
        rz = R[k + 2] - z0,
        a = rx * g.dx + rz * g.dz,
        qa = a * cs + ry * sn - a,
        qb = a * c1 + ry * s1 - a,
        o = i * 3;
      P[o] = hx + rx + g.dx * qa;
      P[o + 1] = hy + ry * cs - a * sn;
      P[o + 2] = hz + rz + g.dz * qa;
      O[o] = hx + rx + g.dx * qb - g.v.x * F.h;
      O[o + 1] = hy + ry * c1 - a * s1 - g.v.y * F.h;
      O[o + 2] = hz + rz + g.dz * qb - g.v.z * F.h;
    }
    grind(F, dt);
  };
  /* what of it touches the ground or another house is ground up there; the house takes the blow */
  const grind = (F, dt) => {
    const { B, N, ny } = F,
      g = F.tp.g,
      cs = B.cs,
      st = 3;
    F.gi = ((F.gi || 0) + 1) % st;
    let n = 0,
      any = 0;
    for (let c = F.tp.j * N + F.gi; c < N * ny; c += st) {
      if (!cs[c]) continue;
      any = 1;
      const p = where(F, c, p1);
      let hit = p.y < GY + 2.4;
      if (!hit && edge(F, c) && p.y < 260) {
        const q = City.hit(p.x, p.y, p.z);
        if (q) {
          hit = true;
          g.ld -= 1;
          if (G.t - (g.bt ?? -9) > 0.09) {
            g.bt = G.t;
            const v = speed(F, c, v0),
              l = v.length() || 1;
            Bd.blast(p.clone(), 9 + Math.min(9, l * 0.25), 12 + l * 0.9, v.clone().multiplyScalar(1 / l));
          }
        } else if (Bd.L.length) {
          const w = Bd.where(p.x, p.y, p.z);
          if (w && w.B !== B && !g.L.includes(w.B.F)) {
            hit = true;
            if (G.t - (g.bt ?? -9) > 0.12) {
              g.bt = G.t;
              const v = speed(F, c, v0),
                l = v.length() || 1;
              Bd.blast(p.clone(), 8 + Math.min(8, l * 0.2), 10 + l * 0.7, v.clone().multiplyScalar(1 / l));
            }
          }
        }
      }
      if (hit) {
        const e = clamp(3 + speed(F, c, v0).length() * 0.3, 3, 16);
        if (n++ > 34) break;
        if (Math.random() < 0.6) flat(F, c, e);
        else burst(F, c, e);
      }
    }
    if (n) {
      F.big += n;
      /* every blow takes some of the fall out of it; lying down, it stops */
      g.w *= Math.exp(-n * 0.0016);
      g.v.multiplyScalar(Math.exp(-n * 0.004));
      if (g.H.y < GY && g.slip) g.H.y = Math.max(g.H.y, GY - B.h);
      if (g.a > 1.45) {
        g.a = Math.min(g.a, 1.62);
        g.lie = (g.lie || 0) + dt;
        if (g.lie > 1.2) g.end = 1;
      }
    }
    if (!any && F.tp) F.tp.none = 1;
  };
  /* a room comes apart into its floors, walls, columns and what stood in it */
  const burst = (Fw.burst = (F, c, e = 3) => {
    const B = F.B;
    if (!B.cs[c] || B.cs[c] === 3) return;
    const p = where(F, c, p0).clone(),
      v = speed(F, c, v0),
      far = Bd.near(p.x, p.y, p.z),
      ld = act.length / Bd.act,
      ox = p.x - F.cx,
      oz = p.z - F.cz,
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
      heap(p.x, p.z, 1, (mCell(B, c) / 95) * 0.15, 15);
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
      ox = p.x - F.cx,
      oz = p.z - F.cz,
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
    heap(p.x, p.z, 1, B.su * B.sv * 0.2, 13);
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
  const solve = (F, first) => {
    const { P, w, A, E, L0, T, ON, LM, nc } = F,
      fix = F.j0 * F.M;
    let br = 0;
    /* only what still holds: broken ones leave the list */
    let K = F.lk;
    if (!K || F.j0 < F.lj) {
      K = F.lk ??= new Int32Array(nc);
      F.ln = 0;
      F.lj = F.j0;
      for (let k = F.j0 * F.per; k < nc; k++) if (ON[k]) K[F.ln++] = k;
    }
    let keep = 0;
    const n0 = F.ln;
    for (let y = 0; y < n0; y++) {
      const k = K[y];
      if (!ON[k]) continue;
      K[keep++] = k;
      const i = A[k],
        j = E[k],
        t = T[k];
      let wa = i < fix + F.M && F.j0 ? 0 : w[i];
      const wb = j < fix + F.M && F.j0 ? 0 : w[j];
      if (t === 0) wa *= 0.4;
      const ws = wa + wb;
      if (ws <= 0) continue;
      const a = i * 3,
        b = j * 3,
        dx = P[b] - P[a],
        dy = P[b + 1] - P[a + 1],
        dz = P[b + 2] - P[a + 2],
        l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
        l0 = L0[k],
        d = l - l0;
      if (d < 1e-5 && d > -1e-5) continue;
      if (first) {
        const s = d / (l0 * LM[k]);
        if (s > TEN[t] || s < -CMP[t]) {
          ON[k] = 0;
          br++;
          if (F.nb < 6) {
            F.nb++;
            F.bp = i;
          }
          continue;
        }
        /* bent steel stays bent */
        if (s > TEN[t] * 0.45 || s < -CMP[t] * 0.45) L0[k] += d * 0.02;
      }
      const g = (REL[t] * d) / (l * ws),
        ga = g * wa,
        gb = g * wb;
      P[a] += dx * ga;
      P[a + 1] += dy * ga;
      P[a + 2] += dz * ga;
      P[b] -= dx * gb;
      P[b + 1] -= dy * gb;
      P[b + 2] -= dz * gb;
    }
    F.ln = keep;
    return br;
  };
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
      for (const [q, e] of [
        [p, (1 - fu) * (1 - fv)],
        [p + 1, fu * (1 - fv)],
        [p + K.a, (1 - fu) * fv],
        [p + K.a + 1, fu * fv],
      ]) {
        x += e * (K.P[q * 3] - K.R[q * 3]);
        y += e * (K.P[q * 3 + 1] - K.R[q * 3 + 1]);
        z += e * (K.P[q * 3 + 2] - K.R[q * 3 + 2]);
        s += e * K.s[q];
      }
      P[o] = O[o] = R[o] + x;
      P[o + 1] = O[o + 1] = R[o + 1] + y;
      P[o + 2] = O[o + 2] = R[o + 2] + z;
      sT[i] = s;
      if (K.up && Math.abs(x) + Math.abs(y) + Math.abs(z) > 0.02) F.quiet = 0;
    }
    if (ch) weigh(F);
  };
  const move = (F, dt) => {
    const { P, O, w, s, sT, n, M, col, ON, B, L0, A } = F,
      /* many towers at once: a little coarser rather than a stutter */
      ns = clamp(Math.ceil(dt * Math.min(F.nc > 5000 ? 300 : 400, G.phys > 12 ? 130 : G.phys > 7 ? 190 : G.phys > 4 ? 260 : 400)), 1, 7),
      i0 = F.j0 ? (F.j0 + 1) * M : 0,
      h = dt / ns,
      r = h / F.h,
      fil = Math.min(1, dt * 11);
    if (Math.abs(r - 1) > 1e-3) for (let i = 0; i < n * 3; i++) O[i] = P[i] - (P[i] - O[i]) * r;
    F.h = h;
    for (let i = i0; i < n; i++) s[i] += (sT[i] - s[i]) * fil;
    F.nb = 0;
    let br = 0;
    const gr = GY + 0.4,
      lim = Math.min(B.su, B.sv) * 0.72,
      lim2 = lim * lim,
      hh = h * h * 9.81,
      vm = 34 * h,
      cA = 1 - 0.16 * h,
      cB = 1 - 0.75 * h;
    for (let q = 0; q < ns; q++) {
      for (let i = i0; i < n; i++) {
        if (!w[i]) continue;
        const o = i * 3,
          e = 1 - s[i],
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
      if (G.phys < 11 || (F.tick = (F.tick || 0) + 1) & 1) solve(F, 0);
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
            /* what is left of walls and stumps brakes a little on the way down */
            const y = O[o + 1] + (P[o + 1] - O[o + 1]) * 0.0022;
            O[o + 1] = y;
            const g = l0 * 0.13 - dy;
            if (g > 0) {
              const wa = w[i - M],
                wb = w[i],
                t = g / (wa + wb);
              P[o + 1] += t * wb;
              P[b + 1] -= t * wa;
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
    void A;
    return br;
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
        tz = (P[n4 + 2] + P[n5 + 2] + P[n6 + 2] + P[n7 + 2]) / 4,
        rx = (R[n0] + R[n3]) / 2,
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
      if (d < 0.004) continue;
      wr = 1;
      const hy = ty - by,
        shx = tx - bx,
        shz = tz - bz,
        sh = Math.hypot(shx, shz) / h0;
      if (d > 0.7 && !mv[c]) {
        mv[c] = 1;
        if (!F.fall) begin(F);
        /* one more thing that nobody stands on any more */ wake(B);
      }
      /* crushed, or torn out of shape */
      const hr = hy / h0,
        wide = Math.max(
          Math.abs(Math.hypot(P[n5] - P[n4], P[n5 + 1] - P[n4 + 1], P[n5 + 2] - P[n4 + 2]) / B.su - 1),
          Math.abs(Math.hypot(P[n6] - P[n4], P[n6 + 1] - P[n4 + 1], P[n6 + 2] - P[n4 + 2]) / B.sv - 1),
          Math.abs(Math.hypot(P[n1] - P[n0], P[n1 + 1] - P[n0 + 1], P[n1 + 2] - P[n0 + 2]) / B.su - 1),
          Math.abs(Math.hypot(P[n2] - P[n0], P[n2 + 1] - P[n0 + 1], P[n2 + 2] - P[n0 + 2]) / B.sv - 1),
        );
      if (cs[c] !== 3) {
        if (hr < 0.62 || (mv[c] && by < GY + 1.2 && vy < -2.5)) {
          const e = clamp(2 - vy * 0.42, 2, 13);
          if (Math.random() < 0.82 && wide < 0.4) flat(F, c, e);
          else burst(F, c, e);
          continue;
        }
        if (wide > 0.3 || (sh > 0.75 && hr < 0.85)) {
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
        const w0 = Math.hypot(P[n1] - P[n0], P[n1 + 1] - P[n0 + 1], P[n1 + 2] - P[n0 + 2]) / B.su,
          w1 = Math.hypot(P[n2] - P[n0], P[n2 + 1] - P[n0 + 1], P[n2 + 2] - P[n0 + 2]) / B.sv,
          alone = !((u && cs[c - 1]) || (u < nx - 1 && cs[c + 1]) || (l && cs[c - nx]) || (l < nz - 1 && cs[c + nx]));
        if (Math.abs(w0 - 1) > 0.32 || Math.abs(w1 - 1) > 0.32 || (alone && Math.random() < dt * 3)) {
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
        UX.set(P[n1] - P[n0] + P[n3] - P[n2], P[n1 + 1] - P[n0 + 1] + P[n3 + 1] - P[n2 + 1], P[n1 + 2] - P[n0 + 2] + P[n3 + 2] - P[n2 + 2]).normalize();
        UZ.set(P[n2] - P[n0] + P[n3] - P[n1], P[n2 + 1] - P[n0 + 1] + P[n3 + 1] - P[n1 + 1], P[n2 + 2] - P[n0 + 2] + P[n3 + 2] - P[n1 + 2]).normalize();
        UY.crossVectors(UZ, UX);
        if (UY.lengthSq() < 0.05) UY.set(0, 1, 0);
        quatOf(B, q0);
        const n = B.id[c],
          o = n * 3,
          e = n * 4;
        X[o] = iP[e] = bx;
        X[o + 1] = iP[e + 1] = by + 0.15;
        X[o + 2] = iP[e + 2] = bz;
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
      if (mv[c] && Math.random() < dt * (0.004 + 0.0045 * Math.min(22, Math.abs(vy) + vh) + Math.max(0, wide - 0.06) * 2.4) * (edge(F, c) ? 1 : 0.3) * (F.tp && j >= F.tp.j ? 0.22 : 1)) {
        burst(F, c, 2.5 + Math.min(5, Math.abs(vy) * 0.2));
        continue;
      }
      UX.set(P[n1] - P[n0] + P[n3] - P[n2] + P[n5] - P[n4] + P[n7] - P[n6], P[n1 + 1] - P[n0 + 1] + P[n3 + 1] - P[n2 + 1] + P[n5 + 1] - P[n4 + 1] + P[n7 + 1] - P[n6 + 1], P[n1 + 2] - P[n0 + 2] + P[n3 + 2] - P[n2 + 2] + P[n5 + 2] - P[n4 + 2] + P[n7 + 2] - P[n6 + 2]).normalize();
      UY.set(shx, hy, shz);
      quatOf(B, q0);
      const mxx = (bx + tx) / 2,
        myy = (by + ty) / 2,
        mzz = (bz + tz) / 2;
      /* panes crack with the strain of the frame round them */
      const cr = Math.min(1, wide * 7 + sh * 5 + (1 - Math.min(1, hr)) * 2.2 + (bk[c] ? 0.5 : 0));
      if (cs[c] === 1) {
        const n = B.id[c];
        if (n < 0) continue;
        const o = n * 3,
          e = n * 4;
        X[o] = iP[e] = mxx;
        X[o + 1] = iP[e + 1] = myy;
        X[o + 2] = iP[e + 2] = mzz;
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
        w0 = -B.d / 2 + l * B.sv,
        y0 = B.ys[j];
      for (const n of E.e) {
        if (ST[n] !== 1) continue;
        const e = n * 4,
          o = n * 3,
          fu = clamp((iC[e] + iD[e] * 0.5 - u0) / B.su, -0.1, 1.1),
          fy = clamp((iC[e + 1] + iD[e + 1] * 0.5 - y0) / h0, -0.05, 1.05),
          fv = clamp((iC[e + 2] + iD[e + 2] * 0.5 - w0) / B.sv, -0.1, 1.1);
        for (let g = 0; g < 3; g++) {
          const lo = (P[n0 + g] * (1 - fu) + P[n1 + g] * fu) * (1 - fv) + (P[n2 + g] * (1 - fu) + P[n3 + g] * fu) * fv,
            hi = (P[n4 + g] * (1 - fu) + P[n5 + g] * fu) * (1 - fv) + (P[n6 + g] * (1 - fu) + P[n7 + g] * fu) * fv;
          X[o + g] = iP[e + g] = lo + (hi - lo) * fy;
        }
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
        const K = Fw.touch(T);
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
      const K = Fw.touch(T);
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
  /* ---------- every picture ---------- */
  Fw.step = (dt) => {
    if (!Fw.L.length || !(dt > 0)) return;
    dt = Math.min(dt, 0.034);
    for (const g of TPL) lean(g, dt);
    let work = 0;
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
      if (work && (F.own || 0) < 0.026 && performance.now() - T0 > 4.5) {
        /* too much at once: the farther ones wait their turn */ F.own = (F.own || 0) + dt;
        continue;
      }
      const dt0 = dt;
      dt = Math.min(0.034, dt + (F.own || 0));
      F.own = 0;
      F.t += dt;
      F.gl = 10;
      if (F.base && !(F.tp && !F.tp.j)) foot(F);
      if (F.dirty) refresh(F);
      F.at -= dt;
      if (F.at <= 0) {
        const e = 0.05;
        loads(F, Math.max(e, dt));
        F.at = e;
        if (F.fall && (F.k9 = (F.k9 || 0) + 1) % 4 === 0) tear(F);
        if (F.sp > 0.05 || F.mx > 0.01) for (const T of tiers(B)) if (!T.F?.up) Fw.touch(T);
        /* does anything hang, move or creak at all? */
        let a = F.sp > 0.03 || F.crit > 0.02 ? 1 : 0;
        for (let i = F.M; i < F.n && !a; i++) if (F.w[i] && F.sT[i] < 1) a = 1;
        F.live = a || F.tp ? 1 : 0;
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
      const br = move(F, dt);
      if (F.tp) stiff(F, dt);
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
      if (F.quiet > 1.2) rest(F);
      dt = dt0;
    }
    Fw.on = work;
  };
  Fw.reset = () => {
    TPL.length = 0;
    for (const F of Fw.L) F.B.F = null;
    Fw.L.length = 0;
    Fw.on = 0;
  };
}
