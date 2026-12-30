/* Steel and concrete that is not a building: towers, cranes, bridges, elevated roads, rail, ships, hangars.
   Each one is a set of members joined where they touch. Members that are hit come away; what is no longer held up falls as a rigid
   piece and breaks further where it strikes the ground. */
const St = { S: [], B: [], D: [] };
{
  const rn = () => Math.random() - 0.5,
    q0 = new THREE.Quaternion(),
    v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    v3 = V3(),
    ax = V3(),
    im = V3(),
    cv = V3(),
    cn = V3(),
    M0 = new THREE.Matrix4(),
    MZ = new THREE.Matrix4().makeScale(0, 0, 0);
  /* ---------- registration ---------- */
  let sid = 0;
  const GC = 160,
    grid = new Map(),
    gk = (i, j) => (j + 500) * 1000 + i + 500;
  const put = (s, x0, x1, z0, z1) => {
    for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++)
      for (let j = Math.floor(z0 / GC); j <= Math.floor(z1 / GC); j++) {
        const k = gk(i, j);
        let l = grid.get(k);
        if (!l) grid.set(k, (l = []));
        l.push(s);
      }
  };
  /* o: instanced mesh, ix: its instances. opt: kind, towers, prog, fix(i), anc(m), objs, soft proxies ... */
  St.add = (o, ix, opt = {}) => {
    const A = o.instanceMatrix.array,
      s = { id: sid++, o, ix, mem: null, kind: 'steel', objs: [], ...opt };
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9,
      h = -1e9,
      y0 = 1e9;
    for (const q of s.objs) {
      q.updateMatrixWorld(!0);
      const b = new THREE.Box3().setFromObject(q);
      x0 = Math.min(x0, b.min.x);
      x1 = Math.max(x1, b.max.x);
      z0 = Math.min(z0, b.min.z);
      z1 = Math.max(z1, b.max.z);
      h = Math.max(h, b.max.y);
      y0 = Math.min(y0, b.min.y);
    }
    for (const i of ix) {
      const k = i * 16,
        ex = (Math.abs(A[k]) + Math.abs(A[k + 4]) + Math.abs(A[k + 8])) / 2,
        ey = (Math.abs(A[k + 1]) + Math.abs(A[k + 5]) + Math.abs(A[k + 9])) / 2,
        ez = (Math.abs(A[k + 2]) + Math.abs(A[k + 6]) + Math.abs(A[k + 10])) / 2;
      x0 = Math.min(x0, A[k + 12] - ex);
      x1 = Math.max(x1, A[k + 12] + ex);
      z0 = Math.min(z0, A[k + 14] - ez);
      z1 = Math.max(z1, A[k + 14] + ez);
      h = Math.max(h, A[k + 13] + ey);
      y0 = Math.min(y0, A[k + 13] - ey);
    }
    Object.assign(s, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2, h, y0 });
    St.S.push(s);
    put(s, x0 - 4, x1 + 4, z0 - 4, z1 + 4);
    for (const q of [o, ...(s.ex || []).map((e) => e[0])]) if (!RS.has(q)) RS.set(q, q.instanceMatrix.array.slice());
    return s;
  };
  /* a structure that brings its own bounds and is opened into members only when needed (s.open) */
  St.place = (s) => {
    s.id = sid++;
    s.mem = null;
    St.S.push(s);
    put(s, s.x - s.rx - 4, s.x + s.rx + 4, s.z - s.rz - 4, s.z + s.rz + 4);
    return s;
  };
  /* every group of a batch becomes a structure of its own */
  St.reg = (o, opt = {}) => {
    const G2 = new Map(),
      k = o.userData.g || [];
    k.forEach((g, i) => {
      if (g == null) return;
      let l = G2.get(g);
      if (!l) G2.set(g, (l = []));
      l.push(i);
    });
    const r = new Map();
    for (const [g, l] of G2) r.set(g, St.add(o, l, typeof opt === 'function' ? opt(g) : opt));
    return r;
  };
  const RS = new Map();
  /* a big one that is being taken apart ahead of time, a little in every picture */
  let ahead = null;
  const members = (s) => {
    if (s.mem) return s.mem;
    if (ahead?.s === s) {
      /* wanted now: the rest at once */
      const g = ahead.g;
      ahead = null;
      while (!g.next().done);
      return s.mem;
    }
    if (s.open && !s.ix.length) {
      if (s.no > G.t && s.no < G.t + 2) return [];
      s.open(s);
      if (!s.ix.length) {
        s.no = G.t + 0.7;
        return [];
      }
    }
    for (const _ of taken(s)) void _;
    return s.mem;
  };
  const taken = function* (s) {
    const L = [];
    let q = 0;
    const all = s.ix.map((i) => [s.o, i, 0]).concat((s.ex || []).map((e) => [e[0], e[1], 1]));
    for (const [oo, i, ex] of all) {
      if ((L.length & 63) === 63) yield;
      const A = oo.instanceMatrix.array,
        k = i * 16,
        E = [V3(A[k], A[k + 1], A[k + 2]), V3(A[k + 4], A[k + 5], A[k + 6]), V3(A[k + 8], A[k + 9], A[k + 10])],
        c = V3(A[k + 12], A[k + 13], A[k + 14]),
        l = E.map((e) => e.length());
      /* also when its place in the list has been given away: there is nothing to break */
      if (!(Math.min(...l) >= 0.004)) continue;
      const j = l.indexOf(Math.max(...l)),
        t = l.filter((_, n) => n !== j).sort((a, b) => a - b),
        a = c.clone().addScaledVector(E[j], -0.5),
        b = c.clone().addScaledVector(E[j], 0.5),
        vol = l[0] * l[1] * l[2];
      const m = {
        i,
        o: oo,
        m0: A.slice(k, k + 16),
        c,
        a,
        b,
        E: E.map((e, n) => e.clone().divideScalar(l[n])),
        H: l.map((x) => x / 2),
        t: t[1] / 2,
        t0: t[0] / 2,
        w: t[0],
        wd: t[1],
        len: l[j],
        /* axis-prescreen reach parts for St.plane/St.wreck, exact
           values of len*0.5 and t*1.5 (len/t never change after
           build); kept separate so cr+r1+r2 rounds exactly like
           cr+len*0.5+t*1.5 did */
        r1: l[j] * 0.5,
        r2: (t[1] / 2) * 1.5,
        m: clamp(vol * (t[0] > 2.5 ? 110 : t[1] > 4 ? 260 : 600), 60, 3e5),
        st: 0,
        fl: c.y - (Math.abs(E[0].y) + Math.abs(E[1].y) + Math.abs(E[2].y)) / 2,
        tp: c.y + (Math.abs(E[0].y) + Math.abs(E[1].y) + Math.abs(E[2].y)) / 2,
        k: q,
      };
      m.up = Math.abs(E[j].y) / l[j] > 0.55 || s.kind === 'pier';
      m.fix = ex || (s.fix ? s.fix(q, m) : 0);
      q++;
      L.push(m);
    }
    for (const o of s.objs) {
      yield;
      o.updateMatrix();
      const bx = new THREE.Box3().setFromObject(o),
        c = bx.getCenter(V3()),
        d = bx.getSize(V3());
      L.push({
        ob: o,
        o: null,
        m0: Float32Array.from(o.matrix.elements),
        c,
        a: V3(c.x - d.x * 0.4, c.y, c.z),
        b: V3(c.x + d.x * 0.4, c.y, c.z),
        E: [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)],
        H: [d.x * 0.38, d.y / 2, d.z * 0.38],
        t: d.y / 2,
        t0: 1,
        w: 3,
        wd: d.y,
        len: d.x,
        r1: d.x * 0.5,
        r2: (d.y / 2) * 1.5,
        m: 1.6e5,
        st: 0,
        up: 1,
        fl: bx.min.y,
        tp: bx.max.y,
        k: q++,
      });
    }
    /* joints: members whose boxes touch */ const n = L.length,
      E = L.map(() => []);
    const R = L.map((m) => Math.hypot(m.H[0], m.H[1], m.H[2]));
    for (let i = 0; i < n; i++) {
      yield;
      const p = L[i];
      for (let j = i + 1; j < n; j++) {
        const q = L[j],
          r = R[i] + R[j] + 0.6,
          dx = p.c.x - q.c.x;
        if (dx > r || dx < -r) continue;
        const dy = p.c.y - q.c.y;
        if (dy > r || dy < -r) continue;
        const dz = p.c.z - q.c.z;
        if (dz > r || dz < -r || dx * dx + dy * dy + dz * dz > r * r) continue;
        const g = p.t0 + 0.55,
          g2 = q.t0 + 0.55;
        if (near(q, p.a, p.b) < g || near(p, q.a, q.b) < g2) {
          E[i].push(j);
          E[j].push(i);
        }
      }
    }
    let k = 0;
    for (const m of L) {
      m.an = s.anc ? (s.anc(m) ? 1 : 0) : m.fl < s.y0 + 2.4 ? 1 : 0;
      k += m.an;
    }
    s.mem = L;
    s.E = E;
    s.n0 = s.nan = k;
    s.vis = new Int32Array(n);
    s.vs = 0;
  };
  /* shortest way from a segment to a member's box; v3 is left on the box */
  const pa = [0, 0, 0],
    pb = [0, 0, 0];
  const near = (m, a, b) => {
    /* a-m.c / b-m.c and pb-pa hoisted: every subtraction below is
       the same operands in the same order as recomputing them per
       axis and per f() call, so pa/pb, the golden-section path,
       v3 and the return are bitwise what they were */
    const ax = a.x - m.c.x,
      ay = a.y - m.c.y,
      az = a.z - m.c.z,
      bx = b.x - m.c.x,
      by = b.y - m.c.y,
      bz = b.z - m.c.z;
    for (let i = 0; i < 3; i++) {
      const e = m.E[i];
      pa[i] = ax * e.x + ay * e.y + az * e.z;
      pb[i] = bx * e.x + by * e.y + bz * e.z;
    }
    const d0 = pb[0] - pa[0],
      d1 = pb[1] - pa[1],
      d2 = pb[2] - pa[2],
      h0 = m.H[0],
      h1 = m.H[1],
      h2 = m.H[2];
    const f = (t) => {
      let s = 0,
        d = Math.abs(pa[0] + d0 * t) - h0;
      if (d > 0) s += d * d;
      d = Math.abs(pa[1] + d1 * t) - h1;
      if (d > 0) s += d * d;
      d = Math.abs(pa[2] + d2 * t) - h2;
      if (d > 0) s += d * d;
      return s;
    };
    let lo = 0,
      hi = 1;
    if (a !== b)
      for (let k = 0; k < 13; k++) {
        const u = lo + (hi - lo) * 0.382,
          w = lo + (hi - lo) * 0.618;
        if (f(u) <= f(w)) hi = w;
        else lo = u;
      }
    const t = a === b ? 0 : (lo + hi) / 2;
    v3.copy(m.c);
    v3.addScaledVector(m.E[0], clamp(pa[0] + d0 * t, -h0, h0));
    v3.addScaledVector(m.E[1], clamp(pa[1] + d1 * t, -h1, h1));
    v3.addScaledVector(m.E[2], clamp(pa[2] + d2 * t, -h2, h2));
    return Math.sqrt(f(t));
  };
  /* ---------- rigid pieces ---------- */
  const BMAX = 230;
  const body = (s, L, v, w) => {
    let m = 0;
    const c = V3();
    for (const e of L) {
      m += e.m;
      c.addScaledVector(e.c, e.m);
    }
    c.divideScalar(m);
    let R2 = 0,
      rad = 0;
    const P = [];
    for (const e of L) {
      e.st = 1;
      R2 += e.m * (e.c.distanceToSquared(c) + (e.H[0] ** 2 + e.H[1] ** 2 + e.H[2] ** 2) / 3);
      if (e.wd > 2.4 || (L.length === 1 && e.wd > 0.8))
        for (let i = 0; i < 8; i++) {
          const p = e.c.clone();
          for (let j = 0; j < 3; j++) p.addScaledVector(e.E[j], ((i >> j) & 1 ? 1 : -1) * e.H[j]);
          P.push({ l: p.sub(c), e, t: 0 });
        }
      else for (const p of [e.a, e.b]) P.push({ l: p.clone().sub(c), e, t: e.t0 });
    }
    R2 = Math.max(R2 / m, 0.3);
    let pts = P;
    if (P.length > 40) {
      P.sort((a, b) => b.l.lengthSq() - a.l.lengthSq());
      pts = P.slice(0, 22);
      const r = P.slice(22).sort((a, b) => a.l.y - b.l.y);
      pts = pts.concat(r.slice(0, 12));
      for (let i = 0; i < 8; i++) pts.push(r[12 + (((r.length - 12) * Math.random()) | 0)]);
    }
    for (const p of P) rad = Math.max(rad, p.l.lengthSq());
    const b = {
      s,
      L,
      m,
      c0: c.clone(),
      p: c.clone(),
      q: new THREE.Quaternion(),
      v: v ? v.clone() : V3(),
      w: w ? w.clone() : V3(),
      R2,
      pts: pts.filter(Boolean),
      rad: Math.sqrt(rad),
      t: 0,
      rest: 0,
      nc: 0,
      mv: 1,
    };
    St.B.push(b);
    if (St.B.length > BMAX) {
      let k = St.B.findIndex((q) => q.rest > 1);
      if (k < 0) k = St.B.findIndex((q) => q.L.length === 1 && q.t > 2.5);
      if (k >= 0) St.B.splice(k, 1);
    }
    return b;
  };
  const comps = (s, L) => {
    /* connected groups among the given members */ const V = s.vis,
      a = (s.vs += 2),
      o = [];
    if (s.vs > 2e9) {
      V.fill(0);
      s.vs = 2;
    }
    for (const m of L) V[m.k] = a;
    for (const m of L) {
      if (V[m.k] !== a) continue;
      const g = [],
        q = [m];
      V[m.k] = a + 1;
      while (q.length) {
        const n = q.pop();
        g.push(n);
        for (const j of s.E[n.k])
          if (V[j] === a) {
            V[j] = a + 1;
            q.push(s.mem[j]);
          }
      }
      o.push(g);
    }
    return o;
  };
  const sparks = (p, v, n) => {
    for (let i = 0; i < n; i++)
      Fx.emit({
        p: { x: p.x + rn() * 2, y: p.y + rn() * 2, z: p.z + rn() * 2 },
        v: V3(v.x * 0.4 + rn() * 34, v.y * 0.3 + rn() * 26 + 4, v.z * 0.4 + rn() * 34),
        s: 0.05 + Math.random() * 0.06,
        type: 2,
        life: 0.5 + Math.random() * 1.1,
        a: 1.5,
        c: [1, 0.74, 0.38],
        drag: 0.5,
        streak: 0.035,
        bounce: 1,
      });
  };
  const HOT = new Set();
  /* something heavy strikes at p: members within r come off, the rest is checked */
  St.hit = (s, p, r, v, k = 1) => {
    if (!isFinite(p.x + p.y + p.z + v.x + v.y + v.z)) return 0;
    const shed = s.kind === 'shed';
    if (shed) r = Math.max(r * 1.5, 6.5);
    const L = members(s),
      off = [],
      sp = v.length();
    /* coarse sphere first: a member whose centre is farther than r plus
       its own bounding radius cannot be within r of p, so near() would
       only confirm that. H never changes after members() builds it, so
       the radius is cached on the member. The 1e-6 keeps the reject
       clear of float rounding at the exact boundary. */
    for (const m of L) {
      if (m.st || m.fix) continue;
      const dx = m.c.x - p.x,
        dy = m.c.y - p.y,
        dz = m.c.z - p.z,
        rr = r + (m.br ??= Math.hypot(m.H[0], m.H[1], m.H[2])) + 1e-6;
      if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
      if (near(m, p, p) < r) off.push(m);
    }
    if (!off.length) return 0;
    let mass = 0;
    HOT.add(s);
    St.used = 1;
    const lo = V3();
    for (const m of off) {
      m.st = 1;
      mass += m.m;
      if (m.an) s.nan--;
      lo.add(m.c);
      const b = body(
        s,
        [m],
        v0
          .copy(v)
          .multiplyScalar(k * (0.2 + 0.45 * Math.random()) * clamp(9e3 / m.m, 0.12, 1))
          .add(v1.set(rn(), rn() * 0.7, rn()).multiplyScalar(sp * 0.22)),
        v2.set(rn() * 5, rn() * 5, rn() * 5),
      );
      b.nc = 0.22;
    }
    lo.divideScalar(off.length);
    s.hurt?.(s, p, v, off);
    sparks(p, v, Math.min(46, 8 + off.length * 6));
    if (s.kind === 'pier' || s.kind === 'wall') {
      Sh.rubble(p, v0.copy(v).multiplyScalar(0.3), 18, 8, 1, { r: 3 });
      Sh.bits('bar', p, v0, 6, 6, { r: 2 });
      Bd.dust(p.x, p.y, p.z, 4, 8);
    }
    if (shed) {
      Sh.bits('duct', p, v0.copy(v).multiplyScalar(0.5), 16, 14, { r: 6 });
      Sh.bits('bar', p, v0, 10, 12, { r: 6 });
      Sh.bits('glass', p, v0, 14, 10, { r: 6 });
    }
    if (G.t - (St.sn || 0) > 0.08) {
      St.sn = G.t;
      Snd.at('crunch', p, G.cam.position, 1, 0.5 + Math.random() * 0.3);
      Snd.at('tear', p, G.cam.position, 0.7, 0.55 + Math.random() * 0.3);
    }
    after(s, p, lo, v);
    return mass;
  };
  /* what still stands? */
  const after = (s, p, lo, v) => {
    for (const T of s.towers || []) {
      if (T.f && !T.f(lo)) continue;
      level(s, T, clamp(p.y, s.y0 + 1, s.h - 1), lo);
    }
    if (s.prog) {
      const u = s.prog.u(lo);
      if (!s.prog.fixed?.(lo)) fall(s, u);
      return;
    }
    if (s.kind === 'ship') return;
    if (s.kind === 'shed') sag(s, p);
    const L = s.mem.filter((m) => !m.st);
    if (!L.length) return;
    for (const g of comps(s, L)) {
      let a = 0;
      for (const m of g) a += m.an;
      if (a && (a >= s.n0 * 0.55 || s.towers)) continue;
      drop(s, g, v, p, a);
    }
  };
  /* roof sheets with nothing upright left near them come down, the ones above the hole first */
  const sag = (s, p) => {
    const up = s.mem.filter((m) => !m.st && m.up && m.an);
    for (const m of s.mem) {
      if (m.st || m.an || m.fq) continue;
      let k = 0;
      for (const u of up) if (Math.hypot(u.c.x - m.c.x, u.c.z - m.c.z) < m.t + (m.up ? 9 : 15) && ++k > 1) break;
      if (k > (m.up ? 0 : 1)) continue;
      m.fq = 1;
      (St.Q ??= []).push([
        () => {
          if (m.st) return;
          m.st = 1;
          body(s, [m], V3(rn() * 2, -1, rn() * 2), V3(rn() * 1.6, rn() * 0.6, rn() * 1.6));
          St.rs = s;
        },
        0,
        0.15 + Math.hypot(m.c.x - p.x, m.c.z - p.z) * 0.018 + Math.random() * 0.3,
      ]);
    }
  };
  const drop = (s, g, v, p, a) => {
    for (const m of g) if (m.an) s.nan--;
    const c = V3();
    for (const m of g) c.add(m.c);
    c.divideScalar(g.length);
    const b = body(s, g, v ? v0.copy(v).multiplyScalar(a ? 0.01 : 0.04 + 0.1 / Math.sqrt(g.length)) : null);
    if (p && v && !a) b.w.set(v.z, 0, -v.x).multiplyScalar((0.0018 * (p.y > c.y ? 1 : -1)) / (1 + b.rad * 0.03));
    Snd.at('tear', c, G.cam.position, 1.1, 0.42);
    return b;
  };
  /* a tower whose section at one level is cut by more than a quarter goes over to that side */
  const level = (s, T, y, lo) => {
    if (T.dn && y >= T.dn - 14) return;
    let w0 = 0,
      w1 = 0;
    const c = V3();
    for (const m of s.mem) {
      if (m.fl > y || m.tp < y || !m.up || m.fix || (T.f && !T.f(m.c))) continue;
      const a = m.w * m.wd;
      w0 += a;
      if (!m.st) {
        w1 += a;
        c.addScaledVector(m.c, a);
      }
    }
    if (!w0 || w1 / w0 > (T.k || 0.72)) return;
    (s.fq ??= []).push({
      T,
      y,
      t: 0.35 + 0.9 * (w1 / w0) + Math.random() * 0.3,
      c: w1 ? c.divideScalar(w1).setY(y) : null,
      lo: lo.clone(),
    });
    T.dn = y;
    St.fs = St.fs || [];
    St.fs.push(s);
    if (w1) Snd.at('tear', V3(s.x, y, s.z), G.cam.position, 1.3, 0.32);
  };
  const topple = (s, f) => {
    const L = s.mem.filter((m) => !m.st && !m.fix && m.c.y > f.y && (!f.T.f || f.T.f(m.c)));
    if (!L.length) return;
    const G2 = comps(s, L).sort((a, b) => b.length - a.length);
    G2.forEach((g, i) => {
      const b = body(s, g);
      for (const m of g) if (m.an) s.nan--;
      if (!i && f.c && g.length > 3) {
        b.pin = f.c.clone();
        b.pl = f.c.clone().sub(b.c0);
        const d = v1.copy(f.lo).sub(f.c).setY(0);
        if (d.lengthSq() < 0.01) d.set(rn(), 0, rn());
        d.normalize();
        b.w.set(d.z, 0, -d.x).multiplyScalar(0.13);
      }
    });
    St.dark(s.x, s.z, Math.max(s.rx, 30), f.y);
    const p = V3(s.x, f.y, s.z);
    Snd.at('tear', p, G.cam.position, 1.4, 0.38);
    Snd.at('crunch', p, G.cam.position, 1, 0.4);
    sparks(f.lo, V3(), 26);
    if (s.prog) fall(s, s.prog.u(f.lo), 1);
  };
  /* lamps go out with what carried them */
  const OFF = [];
  St.dark = (x, z, r, y) => {
    const p = Pl.lpos,
      q = Pl.lq;
    if (!p) return;
    let n = 0;
    for (let i = 14; i < q.length / 4; i++)
      if (q[i * 4] && Math.abs(p[i * 3] - x) < r && Math.abs(p[i * 3 + 2] - z) < r && p[i * 3 + 1] >= y) {
        OFF.push([i * 4, q[i * 4]]);
        q[i * 4] = 0;
        n++;
      }
    if (n) Pl.points.geometry.attributes.aQ.needsUpdate = !0;
  };
  /* a suspended span comes down section by section, away from the cut */
  const fall = (s, u, all) => {
    const P = s.prog;
    for (const R of P.reg)
      if (u >= R[0] - (all ? P.ch : 1) && u <= R[1] + (all ? P.ch : 1) && !(s.pr ??= []).some((q) => q.R === R)) {
        s.pr.push({ R, u: clamp(u, R[0], R[1]), f: 0, v: P.v || 34, dn: new Set() });
        HOT.add(s);
      }
  };
  const front = (s, dt) => {
    const P = s.prog;
    for (const q of s.pr) {
      if (q.end) continue;
      q.f += q.v * dt;
      q.v += 30 * dt;
      const a = Math.floor(q.R[0] / P.ch),
        b = Math.floor((q.R[1] - 0.01) / P.ch);
      let left = 0;
      for (let c = a; c <= b; c++) {
        if (q.dn.has(c)) continue;
        const m = (c + 0.5) * P.ch;
        if (Math.abs(m - q.u) > q.f + P.ch * 0.5) {
          left++;
          continue;
        }
        q.dn.add(c);
        const L = s.mem.filter((e) => {
          if (e.st || e.fix || P.fixed?.(e.c)) return !1;
          const u = P.u(e.c);
          return u > q.R[0] - 4 && u < q.R[1] + 4 && Math.floor(clamp(u, q.R[0], q.R[1] - 0.01) / P.ch) === c;
        });
        if (L.length) {
          const d = v1.copy(P.d).multiplyScalar(m > q.u ? 1 : -1);
          const bb = body(s, L, v0.set(rn(), -0.5, rn()), v2.set(d.z, 0, -d.x).multiplyScalar(-0.12));
          bb.w.x += rn() * 0.1;
          bb.w.z += rn() * 0.1;
          const c2 = bb.c0;
          St.dark(c2.x, c2.z, P.ch * 0.6, -9);
          if (c % 2 === 0) {
            Snd.at('tear', c2, G.cam.position, 0.9, 0.45 + Math.random() * 0.2);
            sparks(c2, V3(), 10);
          }
        }
        for (const W of St.D) {
          if (!P.ways?.(W)) continue;
          W.sp.forEach((k, i) => {
            if (k.st) return;
            v0.copy(k.a).lerp(k.b, 0.5);
            if (P.at && !P.at(v0)) return;
            const t = P.u(v0);
            if (t >= q.R[0] - 3 && t <= q.R[1] + 3 && Math.abs(t - m) <= P.ch * 0.75)
              St.span(W, i, v2.set(0, 0, 0), null, 0);
          });
        }
      }
      if (!left) q.end = 1;
    }
  };
  /* ---------- decks: spans of road or rail between piers ---------- */
  let dk,
    DKN = 0,
    dkDrawn = -1;
  const DMAX = 420,
    DK = (St.DK = []);
  /* cut: section numbers where a pier stands */
  St.way = (o, p, s, y, half, cut, opt = {}) => {
    const W = { o, p, s, y, half, sp: [], n: 0, ...opt };
    for (let k = 0; k < cut.length - 1; k++) {
      const i = cut[k],
        j = cut[k + 1];
      if (j <= i) continue;
      W.sp.push({ i, j, k: W.sp.length, st: 0, a: V3(p[i][0], y[i], p[i][1]), b: V3(p[j][0], y[j], p[j][1]), W });
    }
    W.sp.forEach((q, k) => {
      q.k = k;
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9;
      for (let i = q.i; i <= q.j; i++) {
        x0 = Math.min(x0, p[i][0]);
        x1 = Math.max(x1, p[i][0]);
        z0 = Math.min(z0, p[i][1]);
        z1 = Math.max(z1, p[i][1]);
      }
      const e = half + 3;
      /* a span never moves once built: its length and direction are worked out here, not on every deckHit */
      q.l = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z) || 1;
      q.ux = (q.b.x - q.a.x) / q.l;
      q.uz = (q.b.z - q.a.z) / q.l;
      q.dy = q.b.y - q.a.y;
      q.deck = 1;
      put(q, x0 - e, x1 + e, z0 - e, z1 + e);
    });
    St.D.push(W);
    return W;
  };
  const deckG = (rail) => {
    const P = [],
      C = [],
      I = [],
      box = (x, y, w, h, z0, z1, c, ct) => {
        const X = [x - w / 2, x + w / 2],
          H = [y - h / 2, y + h / 2],
          Z = [z0, z1],
          f = (a, b, d, e, k) => {
            const q = P.length / 3;
            for (const v of [a, b, d, e]) {
              P.push(X[v[0]], H[v[1]], Z[v[2]]);
              C.push(k.r, k.g, k.b);
            }
            I.push(q, q + 1, q + 2, q, q + 2, q + 3);
          };
        f([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], ct || c);
        f([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], c);
        f([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], c);
        f([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], c);
        f([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], c);
        f([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], c);
      };
    /* unit deck: half width 1, one long; asphalt above, girders below, a parapet along each side */ const con =
        COL('#a19d94'),
      asp = COL('#4a4b4e'),
      wh = COL('#cfcdc6'),
      bar = COL('#7a4f34');
    box(0, -0.055, 2, 0.05, -0.5, 0.5, con, con);
    const bal = COL('#7d7165'),
      st2 = COL('#9a9ca0'),
      wd = COL('#8f8980');
    box(0, -0.02, 1.92, 0.022, -0.492, 0.488, rail ? bal : asp, rail ? bal : asp);
    if (rail)
      for (const t of [-0.42, 0.42]) {
        for (let i = 0; i < 20; i++) box(t, -0.006, 0.34, 0.008, -0.485 + i * 0.05, -0.468 + i * 0.05, wd);
        for (const r of [-0.085, 0.085]) box(t + r, 0.004, 0.012, 0.012, -0.55, 0.53, st2);
      }
    for (let i = -2; i <= 2; i++) box(i * 0.36, -0.13, 0.055, 0.1, -0.5, 0.5, con);
    for (const z of [-0.3, 0, 0.3]) box(0, -0.12, 1.6, 0.07, z - 0.01, z + 0.01, con);
    for (const s of [-1, 1]) {
      box(s * 0.982, 0.035, 0.032, 0.11, -0.5, 0.5, con);
      if (!rail) box(s * 0.87, -0.008, 0.012, 0.004, -0.49, 0.485, wh);
    }
    if (!rail)
      for (let i = 0; i < 2; i++)
        for (const s of [-0.45, 0.45]) box(s, -0.008, 0.012, 0.004, -0.4 + i * 0.45, -0.22 + i * 0.45, wh);
    for (let i = 0; i < 13; i++)
      for (const e of [-1, 1])
        box(
          -0.9 + i * 0.15,
          -0.05 + (i % 3) * 0.012,
          0.006,
          0.006,
          e > 0 ? 0.49 : -0.53 - ((i * 7) % 5) * 0.006,
          e > 0 ? 0.53 + ((i * 5) % 7) * 0.006 : -0.49,
          bar,
        );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  St.init = () => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: !0,
      roughness: 0.92,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    m.customProgramCacheKey = () => 'sh2';
    dk = St.dk = [0, 1].map((r) => {
      const d = new THREE.InstancedMesh(deckG(r), m, DMAX);
      d.count = 0;
      d.frustumCulled = !1;
      d.castShadow = d.receiveShadow = !0;
      d.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      G.scene.add(d);
      return d;
    });
  };
  const cutIdx = (W, i) => {
    /* one stretch between two cross-sections: 24 indices */ const a = W.o.geometry.index,
      k = i * 24;
    if (!W.bk) W.bk = a.array.slice();
    a.array.fill(0, k, k + 24);
    a._updateRange.offset = 0;
    a._updateRange.count = -1;
    a.needsUpdate = !0;
  };
  const slab = (c, Q, l, hw, rl) => {
    if (DKN >= DMAX) return null;
    const e = {
      c: c.clone(),
      p: c.clone(),
      q: Q.clone(),
      v: V3(),
      w: V3(),
      L: l,
      hw,
      m: l * hw * 1500,
      t: 0,
      rest: 0,
      i: DKN++,
      hit: 0,
      rl,
    };
    DK.push(e);
    return e;
  };
  /* a span lets go: it breaks into slabs; an end that still rests on a pier hinges there for a moment */
  St.span = (W, k, v, p, hard) => {
    const q = W.sp[k];
    if (!q || q.st) return 0;
    q.st = 1;
    W.n++;
    St.used = 1;
    Cars.drop?.(W, q, v, p);
    for (const s of q.on || [])
      if (!s.dn) {
        s.dn = 1;
        const L = members(s).filter((m) => !m.st);
        HOT.add(s);
        if (L.length)
          body(s, L, v0.copy(v).multiplyScalar(p ? 0.05 : 0), v1.set(rn() * 0.6, rn() * 0.2, rn() * 0.6)).nc = 0.3;
      }
    W.rail && Pl.derail?.(W.rail, W.s[q.i], W.s[q.j], v, p);
    const zz = V3(0, 0, 1);
    for (let i = q.i; i < q.j; i++) {
      cutIdx(W, i);
      const a = V3(W.p[i][0], W.y[i], W.p[i][1]),
        b = V3(W.p[i + 1][0], W.y[i + 1], W.p[i + 1][1]),
        l = a.distanceTo(b);
      if (l < 0.5) continue;
      const n = l > 13 ? 2 : 1,
        d = b.clone().sub(a).normalize(),
        Q = new THREE.Quaternion().setFromUnitVectors(zz, d);
      for (let h = 0; h < n; h++) {
        const c = a.clone().lerp(b, (h + 0.5) / n),
          e = slab(c, Q, (l / n) * 0.995, W.half, W.rail ? 1 : 0);
        if (!e) break;
        const nr = p ? Math.exp(-c.distanceTo(p) / 15) : 0;
        e.v.set(rn(), -0.4, rn()).addScaledVector(v, nr * (hard ? 0.3 : 0.1));
        e.w.set(rn() * 0.25, rn() * 0.12, rn() * 0.25);
        if (nr > 0.25) e.w.add(v1.set(rn() * 2, rn(), rn() * 2).multiplyScalar(nr * 1.6));
        const end = i + (h + 0.5) / n <= (q.i + q.j) / 2 ? 0 : 1,
          o = W.sp[k + (end ? 1 : -1)],
          edge = end ? i === q.j - 1 && h === n - 1 : i === q.i && !h;
        if (edge && nr < 0.4 && o && !o.st && Math.random() < 0.8) {
          e.pin = (end ? b : a).clone();
          e.pl = e.pin.clone().sub(e.c).applyQuaternion(Q.clone().invert());
        }
        e.w.addScaledVector(v1.set(d.z, 0, -d.x), (end ? -1 : 1) * 0.12);
      }
    }
    const c = q.a.clone().lerp(q.b, 0.5);
    Snd.at('rubble', c, G.cam.position, 1.1, 0.7 + Math.random() * 0.2);
    Sh.rubble(p || c, V3(0, -3, 0), 16, 7, 1.1, { r: 9 });
    Sh.bits('bar', p || c, V3(0, -2, 0), 9, 6, { r: 7 });
    Bd.dust(c.x, c.y, c.z, 6, 8);
    Bl.shake = Math.max(Bl.shake || 0, clamp(60 / (c.distanceTo(G.cam.position) + 60), 0, 0.35));
    /* the pier under a violent hit goes too */ if (hard && p)
      each(p.x, p.z, 10, (s) => {
        if (s.kind === 'pier' && !s.gone && Math.hypot(s.x - p.x, s.z - p.z) < 9)
          (St.Q ??= []).push([null, s, 0.05, p.clone(), v.clone()]);
      });
    return 1;
  };
  const pierGone = (s) => {
    if (s.gone) return;
    s.gone = 1;
    each(
      s.x,
      s.z,
      12,
      (q) => {
        if (q.st || (s.W && q.W !== s.W)) return;
        if (Math.hypot(q.a.x - s.x, q.a.z - s.z) < 6 || Math.hypot(q.b.x - s.x, q.b.z - s.z) < 6)
          (St.Q ??= []).push([q.W, q.k, 0.1 + Math.random() * 0.45]);
      },
      1,
    );
  };
  /* ---------- what is near: structures or deck spans ---------- */
  let stamp = 0;
  const each = (x, z, r, fn, deck = 0) => {
    const t = ++stamp,
      i0 = Math.floor((x - r) / GC),
      i1 = Math.floor((x + r) / GC),
      j0 = Math.floor((z - r) / GC),
      j1 = Math.floor((z + r) / GC);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const l = grid.get(gk(i, j));
        if (l)
          for (const s of l) {
            if (s.tk === t || !!s.deck !== !!deck) continue;
            s.tk = t;
            fn(s);
          }
      }
  };
  const nearS = (x, z, r, fn) =>
    each(x, z, r, (s) => {
      if (Math.abs(s.x - x) < s.rx + r && Math.abs(s.z - z) < s.rz + r) fn(s);
    });
  St.near = nearS;
  /* capsules of the whole aircraft in its own frame */
  const CAP = [
    [[0, 0, -33], [0, 0.4, 14], 3.1, 'f'],
    [[0, 0.8, 14], [0, 2, 36], 2.1, 'f'],
    [[-3, -1.9, -2], [-16, -0.6, 5], 1, 'wiL'],
    [[3, -1.9, -2], [16, -0.6, 5], 1, 'wiR'],
    [[-16, -0.6, 5], [-32, 1.2, 16], 0.6, 'woL'],
    [[16, -0.6, 5], [32, 1.2, 16], 0.6, 'woR'],
    [[0, 3, 30], [0, 13, 37], 0.7, 'fin'],
    [[-2, 1.7, 33], [-10.5, 2.7, 36], 0.5, 'stL'],
    [[2, 1.7, 33], [10.5, 2.7, 36], 0.5, 'stR'],
    [[-21.2, -3.6, -1], [-21.2, -3.6, 4], 1.4, 'e1'],
    [[21.2, -3.6, -1], [21.2, -3.6, 4], 1.4, 'e4'],
    [[-11.9, -4.6, -7], [-11.9, -4.6, -1], 1.4, 'e2'],
    [[11.9, -4.6, -7], [11.9, -4.6, -1], 1.4, 'e3'],
  ].map((c) => ({ a: V3(...c[0]), b: V3(...c[1]), r: c[2], k: c[3] }));
  const ca = V3(),
    cb = V3();
  const deckHit = (a, b, r, fn) => {
    const mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2,
      rr = Math.hypot(a.x - b.x, a.z - b.z) / 2 + r + 2,
      /* a and b cannot change before a hit: fn runs only with dn already set, and every later span returns on dn.
         So the sample count is worked out once here, not once per span */
      n = a.distanceTo(b) > 12 ? 9 : 4,
      abx = b.x - a.x,
      aby = b.y - a.y,
      abz = b.z - a.z;
    let dn = 0;
    each(
      mx,
      mz,
      rr,
      (q) => {
        if (q.st || dn) return;
        const l = q.l,
          ux = q.ux,
          uz = q.uz;
        for (let i = 0; i <= n; i++) {
          const f = i / n,
            x = a.x + abx * f,
            y = a.y + aby * f,
            z = a.z + abz * f,
            dx = x - q.a.x,
            dz = z - q.a.z,
            s = dx * ux + dz * uz,
            t = Math.abs(-dx * uz + dz * ux);
          if (s < -r || s > l + r || t > q.W.half + r * 0.6) continue;
          const yy = q.a.y + q.dy * clamp(s / l, 0, 1) - 0.7;
          if (Math.abs(y - yy) < r + 1) {
            dn = 1;
            fn(q.W, q.k, V3(x, yy, z));
            return;
          }
        }
      },
      1,
    );
  };
  const isF = (k) => k === 'f' || k === 'wiL' || k === 'wiR';
  St.plane = (dt) => {
    if (Fj.on || Rd.on || (S.gnd && S.V < 2)) return;
    if (!S.alive || S.pos.y > GY + 720) return;
    const n = Math.max(1, Math.ceil((S.V * dt) / 2.6));
    let done = 0;
    const nx = v0.copy(S.vel).normalize().negate().clone();
    nearS(S.pos.x, S.pos.z, 44, (s) => {
      if (done || S.pos.y - 20 > s.h || S.pos.y + 20 < s.y0) return;
      if (s.shut?.(S.pos.x, S.pos.y - 14, S.pos.z, 34)) return;
      const L = members(s);
      for (let i = n - 1; i >= 0 && !done; i--)
        for (const c of CAP) {
          if (done) return;
          if (c.k !== 'f' && !Jet.parts[c.k].userData.on) continue;
          ca.copy(c.a)
            .applyQuaternion(S.q)
            .add(S.pos)
            .addScaledVector(S.vel, (-dt * i) / n);
          cb.copy(c.b)
            .applyQuaternion(S.q)
            .add(S.pos)
            .addScaledVector(S.vel, (-dt * i) / n);
          const cx = (ca.x + cb.x) / 2,
            cy = (ca.y + cb.y) / 2,
            cz = (ca.z + cb.z) / 2,
            cr = ca.distanceTo(cb) / 2 + c.r;
          for (const m of L) {
            if (m.st) continue;
            const R = cr + m.r1 + m.r2;
            if (Math.abs(m.c.x - cx) > R || Math.abs(m.c.y - cy) > R || Math.abs(m.c.z - cz) > R) continue;
            if (near(m, ca, cb) > c.r) continue;
            const pt = v3.clone();
            if (m.fix) {
              if (s.kind === 'ship') St.flood(s, pt);
              if (c.k === 'f') {
                S.wreckNow(pt, nx, S.V, 'bld');
                done = 1;
              } else S.lose(c.k, pt, nx, S.vel.clone());
              break;
            }
            if (m.w < 0.45 && m.wd < 1) {
              /* a cable or a thin rod parts */ St.hit(s, pt, 0.6, S.vel, 0.3);
              S.fav += rn() * 4;
              Bl.shake = Math.max(Bl.shake || 0, 0.4);
              break;
            }
            St.hit(s, pt, c.k === 'f' ? 4.2 : 2.4, S.vel.clone(), 0.7);
            const H = c.k === 'f' ? Jet.parts.fusF.userData : null;
            if (H && s.kind !== 'ship' && m.m < 9000 && H.hp > 0.25) {
              /* a mast or a jib gives way before the hull does */ H.hp -= 0.12 + m.m * 1.6e-5;
              S.vel.multiplyScalar(0.985);
              S.shake = 1;
              S.graze(pt, nx, S.vel, S.V, 0);
            } else if (c.k[0] === 'w' && c.k[1] === 'i') {
              S.lose(c.k, pt, nx, S.vel.clone());
              S.w.y += c.a.x < 0 ? 0.35 : -0.35;
              S.vel.multiplyScalar(0.93);
              S.shake = 1.2;
            } else if (isF(c.k)) {
              if (s.kind === 'shed')
                (Bl.next ??= []).push(
                  [pt.clone().addScaledVector(S.vel, 0.12), 0.14],
                  [
                    pt
                      .clone()
                      .addScaledVector(S.vel, 0.4)
                      .add(V3(rn() * 20, 2, rn() * 20)),
                    0.5,
                  ],
                );
              S.wreckNow(pt, nx, S.V, 'bld');
              done = 1;
            } else {
              S.lose(c.k, pt, nx, S.vel.clone());
              S.w.y += clamp(-c.a.x / 30, -1, 1) * -0.25;
              S.shake = 1;
            }
            break;
          }
        }
    });
    if (done) return;
    for (const c of CAP) {
      if (!S.alive) return;
      if (c.k !== 'f' && !Jet.parts[c.k].userData.on) continue;
      ca.copy(c.a).applyQuaternion(S.q).add(S.pos);
      cb.copy(c.b).applyQuaternion(S.q).add(S.pos);
      deckHit(ca, cb, c.r, (W, k, pt) => {
        St.span(W, k, S.vel, pt, 1);
        if (c.k === 'f') S.wreckNow(pt, nx, S.V, 'bld');
        else S.lose(c.k, pt, nx, S.vel.clone());
      });
    }
  };
  /* the pieces of the wreck do the same */
  /* someone small and very fast on his way from a to b: what he meets of bridges, masts, cranes, halls, piers and ships breaks; r how wide, v his speed */
  St.ram = (a, b, r, v, k = 0.7) => {
    let n = 0;
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2,
      R = a.distanceTo(b) / 2;
    nearS(x, z, R + r, (s) => {
      if (Math.min(a.y, b.y) - r > s.h || Math.max(a.y, b.y) + r < s.y0) return;
      for (const m of members(s)) {
        if (m.st || (s.fl && m.fix)) continue;
        const Q = R + r + m.r1 + m.r2;
        if (Math.abs(m.c.x - x) > Q || Math.abs(m.c.z - z) > Q || Math.abs(m.c.y - (a.y + b.y) / 2) > Q) continue;
        if (near(m, a, b) > r) continue;
        const p = v3.clone();
        n++;
        if (m.fix) {
          if (s.kind === 'ship') St.flood(s, p);
          continue;
        }
        St.hit(s, p, Math.max(r, m.w < 0.45 && m.wd < 1 ? 0.6 : r * 1.4), v.clone(), k);
        break;
      }
    });
    deckHit(a, b, r, (W, q, p) => {
      n++;
      St.span(W, q, v.clone(), p, 1);
    });
    return n;
  };
  St.wreck = (dt) => {
    if (!Wr.on) return;
    for (const b of Wr.B) {
      if (!b.on || b.rest > 0.8) continue;
      const sp = b.v.length();
      if (sp < 6) continue;
      const R = Math.max(b.x[0], b.x[1], b.x[2]),
        j = b.x.indexOf(R);
      ax.set(j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0)
        .applyQuaternion(b.q)
        .multiplyScalar(R * 0.85);
      ca.copy(b.p).sub(ax);
      cb.copy(b.p).add(ax);
      const x = b.x,
        r = (x[0] + x[1] + x[2] - R - Math.min(x[0], x[1], x[2])) * 0.8 + 0.3,
        rs = r + sp * dt * 0.5;
      nearS(b.p.x, b.p.z, R + 3, (s) => {
        if (b.p.y - R > s.h || b.p.y + R < s.y0 || s.shut?.(b.p.x, b.p.y - R, b.p.z, R + 1)) return;
        for (const m of members(s)) {
          if (m.st || (s.fl && m.fix)) continue;
          const Q = R + rs + m.r1 + m.r2;
          if (Math.abs(m.c.x - b.p.x) > Q || Math.abs(m.c.y - b.p.y) > Q || Math.abs(m.c.z - b.p.z) > Q) continue;
          if (near(m, ca, cb) > rs) continue;
          const pt = v3.clone();
          if (m.fix) {
            if (s.kind === 'ship' && sp > 25) St.flood(s, pt);
            continue;
          }
          const ms = St.hit(s, pt, b.hull ? 3.4 : 1.7, b.v.clone(), 0.6);
          if (!ms) continue;
          const M = Wr.asm(b),
            k = Math.min(0.42, (ms * 0.5) / (ms + M));
          for (const q of Wr.B) if (q.on && q.as === b.as) q.v.multiplyScalar(1 - k * 0.6);
          b.w.add(v0.set(rn(), rn(), rn()).multiplyScalar(sp * 0.03));
          if (b.hull) b.tear = Math.min(0.6, b.tear + 0.08);
          for (const q of Wr.J) if (q.on && (q.a === b || q.b === b) && Math.random() < 0.4) q.d += 0.12 + sp * 0.0012;
          break;
        }
      });
      deckHit(ca, cb, r, (W, k, p) => {
        St.span(W, k, b.v.clone(), p, 1);
        b.v.multiplyScalar(0.9);
        b.v.y += 1.2;
        b.w.add(v0.set(rn(), rn(), rn()).multiplyScalar(sp * 0.02));
      });
    }
  };
  St.blast = (p, r, pw) => {
    nearS(p.x, p.z, r, (s) => {
      if (p.y - r > s.h || (s.kind === 'pier' && r < 16) || s.shut?.(p.x, p.y - r * 0.6, p.z, r * 0.6)) return;
      let q = null,
        bd = r * 0.6;
      for (const m of members(s)) {
        if (m.st || m.fix || m.w > 2.8) continue;
        const d = near(m, p, p);
        if (d < bd) {
          bd = d;
          q = v3.clone();
        }
      }
      if (q)
        St.hit(
          s,
          q,
          clamp(r * 0.2, 1.2, 4.5),
          v1
            .copy(q)
            .sub(p)
            .normalize()
            .multiplyScalar(Math.min(40, pw * 0.5))
            .clone(),
          0.6,
        );
    });
    if (r > 10) deckHit(p, p, r * 0.45, (W, k, q) => St.span(W, k, V3(rn() * 9, 6, rn() * 9), q, 0));
  };
  /* ---------- motion ---------- */
  const splash = (x, z, k) => {
    for (let i = 0; i < 16 * k; i++)
      Fx.emit({
        p: { x: x + rn() * 8 * k, y: 0.5, z: z + rn() * 8 * k },
        v: V3(rn() * 13, 8 + Math.random() * 15 * Math.sqrt(k), rn() * 13),
        s: 1.6 * k,
        gs: 6,
        type: 0,
        life: 1.8 + Math.random(),
        a: 0.55,
        c: [0.85, 0.9, 0.93],
        drag: 0.7,
        buoy: -9,
      });
    if (G.t - (St.ts || 0) > 0.12) {
      St.ts = G.t;
      Snd.at('splash', v0.set(x, 0, z), G.cam.position, 0.9, 0.8 - 0.1 * k);
    }
  };
  const hinge = (b, R2, h, beta) => {
    for (let i = 0; i < 4; i++) {
      cn.copy(b.pl).applyQuaternion(b.q);
      cv.copy(b.w).cross(cn).add(b.v);
      if (!i) cv.addScaledVector(v0.copy(b.p).add(cn).sub(b.pin), beta);
      const l2 = cn.lengthSq();
      /* along the arm the full mass answers, across it only part */ const al = l2 > 1e-6 ? cv.dot(cn) / l2 : 0;
      im.copy(cn).multiplyScalar(al);
      v1.copy(cv)
        .sub(im)
        .multiplyScalar(1 / (1 + l2 / R2))
        .add(im)
        .negate();
      b.v.add(v1);
      b.w.addScaledVector(ax.copy(cn).cross(v1), 1 / R2);
    }
    void h;
  };
  const stepB = (b, h) => {
    b.t += h;
    b.v.y -= 9.81 * h;
    const sp = b.v.length();
    b.v.multiplyScalar(1 - Math.min(0.2, h * sp * (b.L.length > 3 ? 0.0006 : 0.0025)));
    if (b.pin) {
      hinge(b, b.R2, h, 2.4);
      cv.set(0, 1, 0).applyQuaternion(b.q);
      if (b.t > 14 || cv.y < 0.5) b.pin = null;
    }
    const wl = b.w.length(),
      wm = b.rad > 30 ? 1.6 : 8;
    if (wl > wm) b.w.multiplyScalar(wm / wl);
    b.p.addScaledVector(b.v, h);
    const w2 = Math.min(wl, wm);
    if (w2 > 1e-4) b.q.premultiply(q0.setFromAxisAngle(ax.copy(b.w).normalize(), w2 * h)).normalize();
    let tc = 0,
      hard = null,
      hv = 0,
      wn = 0;
    if (b.nc > 0) b.nc -= h;
    const big = b.L.length > 1;
    b.f = (b.f || 0) + 1;
    for (let n = 0; n < b.pts.length; n++) {
      const P = b.pts[n];
      cn.copy(P.l).applyQuaternion(b.q);
      const x = b.p.x + cn.x,
        y = b.p.y + cn.y,
        z = b.p.z + cn.z;
      if (y > GY + 8 && (b.f + n) % 5) continue;
      let g = Sh.floor(x, z);
      if (g < 0) {
        if (y < 0) {
          wn++;
          if (!b.sp && b.v.y < -6) {
            b.sp = 1;
            splash(x, z, clamp(b.rad * 0.09, 0.5, 2.2));
          }
          if (y < -24) b.sunk = (b.sunk || 0) + (1 / b.pts.length) * 0.02;
        }
        continue;
      }
      g = Math.max(g, Bd.pile(x, z));
      const pen = g + P.t * 0.8 - y;
      if (pen <= 0) {
        if (b.nc > 0 || b.t < 0.3 || sp < 4 || (b.f + n) % (big ? 5 : 9)) continue;
        const q = Bd.where(x, y, z) || City.hit(x, y, z);
        if (!q) continue;
        /* a building in the way */ if (b.m > 2e4 && sp > 8) {
          const mm = Bd.poke(v0.set(x, y, z), v2.copy(b.w).cross(cn).add(b.v), sp, 1.6, b.m > 8e4 ? 1 : 0);
          if (mm) {
            const k = Math.min(0.1, mm / (mm + b.m));
            b.v.multiplyScalar(1 - k);
            b.w.multiplyScalar(1 - k);
          }
        } else {
          b.v.multiplyScalar(0.8);
          b.v.x += rn() * 2;
          b.v.z += rn() * 2;
        }
        continue;
      }
      tc++;
      cv.copy(b.w).cross(cn).add(b.v);
      const vn = cv.y;
      b.p.y += Math.min(pen * 0.22, 0.28);
      if (vn >= 0) continue;
      if (-vn > hv) {
        hv = -vn;
        hard = P;
      }
      const j = (-(1 + (vn < -5 ? 0.1 : 0)) * vn) / (1 + (cn.lengthSq() - cn.y * cn.y) / b.R2),
        tl = Math.hypot(cv.x, cv.z) || 1,
        fr = Math.min(j * 0.6, tl * 0.35);
      im.set((-cv.x / tl) * fr, j, (-cv.z / tl) * fr);
      b.v.addScaledVector(im, 0.7);
      b.w.addScaledVector(ax.copy(cn).cross(im), 0.7 / b.R2);
    }
    if (wn) {
      const f = wn / b.pts.length;
      b.v.multiplyScalar(1 - h * 1.5 * f);
      b.w.multiplyScalar(1 - h * 1.8 * f);
      b.v.y += h * 6.5 * f;
    }
    if (tc) {
      const k = Math.exp(-h * (1.1 + tc * 0.1));
      b.v.x *= k;
      b.v.z *= k;
      b.w.multiplyScalar(Math.exp(-h * 1.7));
      if (b.v.lengthSq() < 0.7 && b.w.lengthSq() < 0.02) b.rest += h;
      else b.rest = Math.max(0, b.rest - h);
    }
    if (hard && hv > 5) {
      const p = v0.copy(hard.l).applyQuaternion(b.q).add(b.p).clone();
      if (G.t - (St.tn || 0) > 0.09) {
        St.tn = G.t;
        Snd.at(
          b.m > 4e4 ? 'crunch' : 'thud',
          p,
          G.cam.position,
          clamp((hv * 0.05 * Math.cbrt(b.m)) / 30, 0.12, 1.2),
          0.5 + Math.random() * 0.4,
        );
        sparks(p, v1.set(b.v.x, 2, b.v.z), 5);
      }
      if (b.m > 1.5e4 && !(b.th > b.t)) {
        b.th = b.t + 0.25;
        G.onThud?.(p, hv, b.m * 0.1, clamp(b.rad * 0.2, 2, 9));
        Bd.dust(p.x, GY + 2, p.z, clamp(b.m * 4e-5, 1, 7), hv * 0.6);
        Bl.shake = Math.max(
          Bl.shake || 0,
          clamp(b.m * hv * 2.4e-7 * clamp(260 / (p.distanceTo(G.cam.position) + 60), 0, 1), 0, 0.7),
        );
      }
      if (hv > 7 && b.L.length > 3 && b.t > 0.12) {
        buckle(b, p, hv);
        return 1;
      }
    }
    return 0;
  };
  /* it folds up where it strikes: that part becomes pieces of its own */
  const buckle = (b, p, hv) => {
    const s = b.s,
      R = clamp(b.rad * 0.16 + hv * 0.12, 4, 17),
      lp = v1.copy(p).sub(b.p).applyQuaternion(q0.copy(b.q).invert()).add(b.c0).clone(),
      off = [],
      rest = [];
    for (const m of b.L) (near(m, lp, lp) < R ? off : rest).push(m);
    if (!rest.length && b.L.length < 9)
      rest.push(...off.splice(0, off.length - 1)); /* the far end of a long piece breaks off by itself */
    b.pin = null;
    const V = [];
    if (rest.length > 40 && b.rad > 45 && hv > 12) {
      v2.copy(b.c0).sub(lp).normalize();
      const c = b.rad * (0.55 + 0.4 * Math.random()),
        a = [],
        z = [];
      for (const m of rest) (v0.copy(m.c).sub(lp).dot(v2) < c ? a : z).push(m);
      V.push(a, z);
    } else V.push(rest);
    const loose = off.filter(() => Math.random() < (off.length > 30 ? 0.22 : 0.5)),
      fold = off.filter((m) => !loose.includes(m));
    const mk = (L, k) => {
      if (!L.length) return;
      for (const m of L) bake(b, m);
      const c = V3();
      let ms = 0;
      for (const m of L) {
        c.addScaledVector(m.c, m.m);
        ms += m.m;
      }
      c.divideScalar(ms);
      const n = body(s, L, v0.copy(b.w).cross(v2.copy(c).sub(b.p)).add(b.v), b.w);
      n.t = b.t;
      if (k) {
        n.v.multiplyScalar(0.75);
        n.v.add(v0.set(rn() * hv * 0.5, Math.random() * hv * 0.22, rn() * hv * 0.5));
        n.w.add(v0.set(rn(), rn(), rn()).multiplyScalar(k * 2.4));
      }
      return n;
    };
    for (const m of loose) mk([m], 1);
    for (const g of comps(s, fold)) mk(g, 0.35);
    for (const v of V) for (const g of comps(s, v)) mk(g, 0);
    b.dead = 1;
  };
  /* write the present attitude of a member into its rest position */
  const TMP = new Float32Array(16);
  const world = (b, m, T, o) => {
    /* rotate about the body's centre, then move */ const q = b.q,
      x = q.x,
      y = q.y,
      z = q.z,
      w = q.w,
      x2 = x + x,
      y2 = y + y,
      z2 = z + z,
      xx = x * x2,
      xy = x * y2,
      xz = x * z2,
      yy = y * y2,
      yz = y * z2,
      zz = z * z2,
      wx = w * x2,
      wy = w * y2,
      wz = w * z2,
      a = 1 - yy - zz,
      b0 = xy - wz,
      c = xz + wy,
      d = xy + wz,
      e = 1 - xx - zz,
      f = yz - wx,
      g = xz - wy,
      h = yz + wx,
      i = 1 - xx - yy,
      M = m.m0;
    for (let k = 0; k < 3; k++) {
      const p = k * 4,
        X = M[p],
        Y = M[p + 1],
        Z = M[p + 2];
      T[o + p] = a * X + b0 * Y + c * Z;
      T[o + p + 1] = d * X + e * Y + f * Z;
      T[o + p + 2] = g * X + h * Y + i * Z;
      T[o + p + 3] = 0;
    }
    const X = M[12] - b.c0.x,
      Y = M[13] - b.c0.y,
      Z = M[14] - b.c0.z;
    T[o + 12] = a * X + b0 * Y + c * Z + b.p.x;
    T[o + 13] = d * X + e * Y + f * Z + b.p.y;
    T[o + 14] = g * X + h * Y + i * Z + b.p.z;
    T[o + 15] = 1;
  };
  const bake = (b, m) => {
    world(b, m, TMP, 0);
    m.m0 = TMP.slice();
    for (const p of [m.a, m.b, m.c]) p.sub(b.c0).applyQuaternion(b.q).add(b.p);
    m.E = m.E.map((e) => e.clone().applyQuaternion(b.q));
  };
  const DR = new Map(),
    mark = (o, i) => {
      let d = DR.get(o);
      if (!d) DR.set(o, (d = [1e9, -1]));
      if (i < d[0]) d[0] = i;
      if (i > d[1]) d[1] = i;
      o.userData.mv = 1;
    };
  /* what has changed since the last upload, so that nothing is lost when several steps share a frame */
  const up = (o, a, b) => {
    const u = o.userData,
      m = o.instanceMatrix;
    if (!u.cb) {
      u.cb = 1;
      m.onUploadCallback = () => {
        u.pd = null;
      };
    }
    if (u.pd) {
      a = Math.min(a, u.pd[0]);
      b = Math.max(b, u.pd[1]);
    }
    u.pd = [a, b];
    m._updateRange.offset = a * 16;
    m._updateRange.count = (b - a + 1) * 16;
    m.needsUpdate = !0;
  };
  const draw = () => {
    for (const b of St.B) {
      if (b.rest > 1.1 && !b.mv) continue;
      b.mv = b.rest <= 1.1;
      for (const m of b.L) {
        if (m.ob) {
          m.ob.matrixAutoUpdate = !1;
          world(b, m, TMP, 0);
          m.ob.matrix.fromArray(TMP);
          m.ob.matrixWorldNeedsUpdate = !0;
          m.ob.userData.mv = 1;
        } else {
          world(b, m, m.o.instanceMatrix.array, m.i * 16);
          mark(m.o, m.i);
        }
      }
    }
    for (const [o, d] of DR) up(o, d[0], d[1]);
    DR.clear();
    if (DK.length) {
      /* settled slabs keep their matrices: re-uploading both instance
         buffers every frame (2 x DMAX x 16 floats) bought nothing.
         A new slab starts at rest 0, so it is drawn (dirty) on its
         first frame; DKN changing is kept as a second guard. */
      let dirty = DKN !== dkDrawn;
      for (const e of DK) {
        if (e.rest > 1.4 && !e.nw) continue;
        e.nw = 0;
        dirty = 1;
        M0.compose(e.p, e.q, v0.set(e.hw, 9.2 * 1.15, e.L));
        dk[e.rl].setMatrixAt(e.i, M0);
        dk[1 - e.rl].setMatrixAt(e.i, MZ);
      }
      for (const d of dk) {
        d.count = DKN;
        if (dirty) d.instanceMatrix.needsUpdate = !0;
      }
      dkDrawn = DKN;
    }
  };
  const stepD = (e, h) => {
    if (e.rest > 1.3) return;
    e.t += h;
    e.f = (e.f || 0) + 1;
    e.v.y -= 9.81 * h;
    e.v.multiplyScalar(1 - Math.min(0.1, h * e.v.length() * 0.001));
    const R2 = (e.L * e.L + e.hw * e.hw * 4) / 12;
    if (e.pin) {
      hinge(e, R2, h, 3);
      cv.set(0, 1, 0).applyQuaternion(e.q);
      if (e.t > 3.4 || cv.y < 0.7) e.pin = null;
    }
    e.p.addScaledVector(e.v, h);
    let wl = e.w.length();
    if (wl > 5) {
      e.w.multiplyScalar(5 / wl);
      wl = 5;
    }
    if (wl > 1e-4) e.q.premultiply(q0.setFromAxisAngle(ax.copy(e.w).divideScalar(wl), wl * h)).normalize();
    let tc = 0,
      hv = 0,
      hp = 0;
    for (let i = 0; i < 8; i++) {
      cn.set((i & 1 ? 1 : -1) * e.hw * 0.95, i & 4 ? 0.9 : -1.7, (i & 2 ? 1 : -1) * e.L * 0.48).applyQuaternion(e.q);
      const x = e.p.x + cn.x,
        y = e.p.y + cn.y,
        z = e.p.z + cn.z;
      let g = Sh.floor(x, z);
      if (g < 0) {
        if (y < 0) {
          e.v.multiplyScalar(1 - h * 0.35);
          e.w.multiplyScalar(1 - h * 0.35);
          if (!e.sp) {
            e.sp = 1;
            splash(x, z, 1.7);
          }
          if (e.p.y < -13) e.rest = 2;
        }
        continue;
      }
      g = Math.max(g, Bd.pile(x, z));
      const pen = g - y;
      if (pen <= 0) {
        if ((i + e.f) % 6 === 0 && e.v.lengthSq() > 16) {
          const q = City.hit(x, y, z);
          if (q && Bd.poke(v0.set(x, y, z), e.v, e.v.length(), 2, 1)) e.v.multiplyScalar(0.93);
        }
        continue;
      }
      tc++;
      cv.copy(e.w).cross(cn).add(e.v);
      e.p.y += Math.min(0.22, pen * 0.25);
      if (cv.y >= 0) continue;
      if (-cv.y > hv) {
        hv = -cv.y;
        hp = i;
      }
      const j = (-1.04 * cv.y) / (1 + (cn.x * cn.x + cn.z * cn.z) / R2),
        tl = Math.hypot(cv.x, cv.z) || 1,
        f = Math.min(j * 0.7, tl * 0.4);
      im.set((-cv.x / tl) * f, j, (-cv.z / tl) * f);
      e.v.addScaledVector(im, 0.6);
      e.w.addScaledVector(ax.copy(cn).cross(im), 0.6 / R2);
    }
    if (hv > 4 && !e.hit) {
      e.hit = 1;
      const p = e.p;
      Snd.at('impact', p, G.cam.position, 0.7, 0.6);
      Snd.at('rubble', p, G.cam.position, 0.9, 0.8);
      Sh.rubble(p, v1.set(0, 3, 0), 24, 9, 1.2, { r: e.hw });
      Sh.bits('bar', p, v1, 8, 7, { r: e.hw });
      Bd.dust(p.x, GY + 2, p.z, 8, hv);
      Bl.shake = Math.max(Bl.shake || 0, clamp(110 / (p.distanceTo(G.cam.position) + 60), 0, 0.6));
      G.onThud?.(p.clone(), hv, 3e4, e.hw);
      /* it cracks across the middle */ if (e.L > 7 && hv > 7 && DKN < DMAX - 4) {
        const d = v2.set(0, 0, 1).applyQuaternion(e.q),
          s = e.L / 4,
          n = slab(v0.copy(e.p).addScaledVector(d, s), e.q, e.L / 2, e.hw, e.rl);
        if (n) {
          n.hit = 1;
          n.t = e.t;
          n.v.copy(e.v);
          n.w.copy(e.w);
          e.p.addScaledVector(d, -s);
          e.L /= 2;
          ax.set(1, 0, 0).applyQuaternion(e.q);
          const k = (hp & 2 ? 1 : -1) * clamp(hv * 0.035, 0.15, 0.8);
          n.w.addScaledVector(ax, -k);
          e.w.addScaledVector(ax, k);
          e.pin = null;
        }
      }
    }
    if (tc) {
      const k = Math.exp(-h * 1.5);
      e.v.x *= k;
      e.v.z *= k;
      e.w.multiplyScalar(Math.exp(-h * 2.2));
      if (e.v.lengthSq() < 0.5 && e.w.lengthSq() < 0.02) e.rest += h;
      else e.rest = 0;
    }
    if (e.rest > 1.3) e.nw = 1;
  };
  /* a loose rigid thing made of instances of other batches (rail cars) */
  St.loose = (L, v, w) => {
    const s = { mem: [], E: L.map((_, i) => L.map((_, j) => j).filter((j) => j !== i)), kind: 'train', o: L[0][0] };
    L.forEach(([o, i], k) => {
      const q = { o, ix: [i], objs: [], y0: 0, kind: 'x' },
        m = members(q)[0];
      m.k = k;
      s.mem.push(m);
    });
    s.vis = new Int32Array(L.length);
    s.vs = 0;
    const b = body(s, s.mem, v, w);
    b.m = 3.2e4;
    St.used = 1;
    return b;
  };
  /* ships: a holed hull takes on water, leans to that side and goes down slowly */
  const SHP = [];
  St.flood = (s, p) => {
    if (s.fl || s.kind !== 'ship') return;
    members(s);
    HOT.add(s);
    const c = Math.cos(s.ang),
      q = Math.sin(s.ang);
    s.fl = {
      c: V3(s.x, 0, s.z),
      t: 0,
      a: s.ang,
      sd: Math.sign(-(p.x - s.x) * q + (p.z - s.z) * c) || 1,
      en: clamp(((p.x - s.x) * c + (p.z - s.z) * q) / (s.len * 0.5), -1, 1),
      h: s.len * 0.05,
      q: new THREE.Quaternion(),
      p: V3(),
    };
    SHP.push(s);
    St.used = 1;
    St.dark(s.x, s.z, s.len * 0.5, -9);
    Snd.at('tear', p, G.cam.position, 1.3, 0.4);
  };
  const stepS = (s, dt) => {
    const f = s.fl;
    f.t += dt;
    if (f.done) return;
    const T = s.len * 0.2 + 14,
      k = ss(0, T, f.t);
    if (f.t > T + 1) f.done = 1;
    const roll = f.sd * (0.13 * ss(0, 6, f.t) + 0.4 * k),
      pitch = f.en * 0.1 * k;
    q0.setFromAxisAngle(ax.set(Math.cos(f.a), 0, Math.sin(f.a)), roll);
    f.q.setFromAxisAngle(ax.set(-Math.sin(f.a), 0, Math.cos(f.a)), -pitch).multiply(q0);
    f.p.set(f.c.x, -f.h * k * 1.5 + Math.sin(G.t * 0.7) * 0.12 * (1 - k), f.c.z);
    const B = { q: f.q, p: f.p, c0: f.c };
    for (const m of s.mem) {
      if (m.st) continue;
      world(B, m, m.o.instanceMatrix.array, m.i * 16);
      mark(m.o, m.i);
    }
    /* deck cargo slides off as she heels */ if (Math.abs(roll) > 0.24 && Math.random() < dt * 3.2) {
      const L = s.mem.filter((m) => !m.st && !m.fix && m.c.y > s.dk && m.wd < 4);
      if (L.length) {
        const m = L[(Math.random() * L.length) | 0];
        bake(B, m);
        const b = body(
          s,
          [m],
          v0.set(-Math.sin(f.a) * f.sd * 2.5, -1, Math.cos(f.a) * f.sd * 2.5),
          v1.set(Math.cos(f.a) * f.sd * 0.8, 0, Math.sin(f.a) * f.sd * 0.8),
        );
        b.nc = 0.6;
      }
    }
    if (!f.px && k > 0.2) {
      f.px = 1;
      St.unprox?.(s);
    }
  };
  /* ---------- every frame ---------- */
  let pre = 0,
    wkB = 0,
    wkD = 0;
  /* A rested body/slab is skipped forever (rest>1.1 / >1.3), but its
     support can vanish under it: a crater digs the floor down, the heap
     it lay on is dug away. It only ever rested on ground/pile contact
     (rest grows only on tc), so recheck that same support, a few per
     frame round-robin: wake only if every contact point now hangs more
     than a metre above the support. Pinned and in-water pieces are
     left alone. */
  const wakeCheck = () => {
    for (let k = 0; k < 4 && St.B.length; k++) {
      const b = St.B[wkB++ % St.B.length];
      if (!b || b.dead || b.rest <= 1.1 || b.pin || b.sunk > 1 || !b.pts?.length) continue;
      let held = 0;
      for (const P of b.pts) {
        cn.copy(P.l).applyQuaternion(b.q);
        const x = b.p.x + cn.x,
          z = b.p.z + cn.z;
        let g = Sh.floor(x, z);
        if (g < 0) {
          held = 1;
          break;
        }
        g = Math.max(g, Bd.pile(x, z));
        if (g + P.t * 0.8 - (b.p.y + cn.y) >= -1) {
          held = 1;
          break;
        }
      }
      if (!held) b.rest = 0;
    }
    for (let k = 0; k < 4 && DK.length; k++) {
      const e = DK[wkD++ % DK.length];
      if (!e || e.rest <= 1.3 || e.pin) continue;
      let held = 0;
      for (let i = 0; i < 8 && !held; i++) {
        cn.set((i & 1 ? 1 : -1) * e.hw * 0.95, i & 4 ? 0.9 : -1.7, (i & 2 ? 1 : -1) * e.L * 0.48).applyQuaternion(e.q);
        const x = e.p.x + cn.x,
          z = e.p.z + cn.z;
        let g = Sh.floor(x, z);
        if (g < 0) held = 1;
        else if (Math.max(g, Bd.pile(x, z)) - (e.p.y + cn.y) >= -1) held = 1;
      }
      if (!held) {
        e.rest = 0;
        e.nw = 1;
      }
    }
  };
  const goQ = [];
  St.step = (dt) => {
    City.sk = S.wreck;
    if (!dt) return;
    St.plane(dt);
    St.wreck(dt);
    if (ahead) {
      const t = performance.now();
      do {
        if (ahead.g.next().done) {
          ahead = null;
          break;
        }
      } while (performance.now() - t < 1.5);
    }
    /* prepare what the aircraft is heading for */
    if (!ahead && S.alive && (pre = (pre + 1) % 6) === 0 && S.pos.y < GY + 760) {
      let q = null;
      nearS(S.pos.x + S.vel.x * 4, S.pos.z + S.vel.z * 4, 420, (s) => {
        if (!s.mem && !q && !s.open) q = s;
      });
      if (q?.ix.length > 150) ahead = { s: q, g: taken(q) };
      else if (q) members(q);
    }
    if (St.Q?.length) {
      /* in-place compaction, same order and timer order as the old
         filter; expired entries run after the scan, and anything
         they push appends after the survivors, as before */
      goQ.length = 0;
      let w = 0;
      for (let i = 0; i < St.Q.length; i++) {
        const q = St.Q[i];
        if ((q[2] -= dt) > 0) St.Q[w++] = q;
        else goQ.push(q);
      }
      St.Q.length = w;
      for (const q of goQ)
        if (typeof q[0] === 'function') q[0]();
        else if (q[0]) St.span(q[0], q[1], V3(), null, 0);
        else St.hit(q[1], v0.set(q[1].x, Math.min(q[3].y, q[1].h) - 2, q[1].z).clone(), 4, q[4], 0.2);
      goQ.length = 0;
    }
    if (St.fs?.length) {
      for (const s of St.fs) if (s.fq) s.fq = s.fq.filter((f) => (f.t -= dt) > 0 || (topple(s, f), 0));
      St.fs = St.fs.filter((s) => s.fq?.length);
    }
    for (const s of HOT) {
      if (s.pr) front(s, dt);
      if (s.kind === 'pier' && !s.gone && s.mem.some((m) => m.st)) pierGone(s);
    }
    if (St.B.length || DK.length || SHP.length) {
      wakeCheck();
      const n = Math.max(1, Math.min(5, Math.ceil(dt / 0.0112))),
        h = dt / n;
      for (let i = 0; i < n; i++) {
        const L = St.B.length;
        for (let k = 0; k < L; k++) {
          const b = St.B[k];
          if (!b || b.dead || b.rest > 1.1 || b.sunk > 1) continue;
          stepB(b, h);
        }
        /* in-place dead compaction (was a fresh filter array every
           substep, up to 5 a frame); bodies pushed during the step
           loop sit past L and are kept in order, as the filter did */
        {
          let w = 0;
          for (let i = 0; i < St.B.length; i++) if (!St.B[i].dead) St.B[w++] = St.B[i];
          St.B.length = w;
        }
        for (let k = DK.length; k--;) stepD(DK[k], h);
      }
      for (const s of SHP) stepS(s, dt);
      draw();
    }
  };
  St.reset = () => {
    City.sk = 0;
    ahead = null;
    St.B.length = 0;
    DK.length = 0;
    DKN = 0;
    SHP.length = 0;
    St.Q = [];
    St.fs = [];
    if (dk) for (const d of dk) d.count = 0;
    if (!St.used) return;
    St.used = 0;
    if (OFF.length) {
      for (const [i, v] of OFF) Pl.lq[i] = v;
      OFF.length = 0;
      Pl.points.geometry.attributes.aQ.needsUpdate = !0;
    }
    for (const s of HOT) {
      if (s.mem)
        for (const m of s.mem)
          if (m.ob) {
            m.ob.matrixAutoUpdate = !0;
            m.ob.updateMatrix();
          }
      s.mem = null;
      s.gone = s.dn = 0;
      s.fl = null;
      s.pr = null;
      s.fq = null;
      for (const T of s.towers || []) T.dn = 0;
    }
    HOT.clear();
    for (const [o, a] of RS)
      if (o.userData.mv) {
        o.instanceMatrix.array.set(a);
        up(o, 0, a.length / 16 - 1);
        o.userData.mv = 0;
      }
    for (const W of St.D)
      if (W.n) {
        W.o.geometry.index.array.set(W.bk);
        W.o.geometry.index.needsUpdate = !0;
        W.n = 0;
        for (const q of W.sp) q.st = 0;
      }
    for (const r of City.ways || []) r.cut = null;
    Pl.rerail?.();
    St.reprox?.();
  };
  /* everything that was registered of these meshes goes: their airport is far away */
  St.drop = (...list) => {
    const M = new Set(list),
      go = (s) => M.has(s.o) || (s.W && M.has(s.W.o));
    for (const s of St.S) if (M.has(s.o)) s.off = 1;
    St.S = St.S.filter((s) => !go(s));
    St.D = St.D.filter((W) => !M.has(W.o));
    St.B = St.B.filter((b) => !go(b.s));
    for (const s of [...HOT]) if (go(s)) HOT.delete(s);
    if (St.Q) St.Q = St.Q.filter((q) => typeof q[0] !== 'function' && !M.has(q[0]?.o) && !M.has(q[1]?.o));
    if (St.fs) St.fs = St.fs.filter((s) => !go(s));
    for (const [k, l] of grid) {
      if (!l.some(go)) continue;
      const n = l.filter((s) => !go(s));
      if (n.length !== l.length) n.length ? grid.set(k, n) : grid.delete(k);
    }
    for (const o of M) RS.delete(o);
  };
  St.members = members;
}
