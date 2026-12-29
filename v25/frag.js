/* Real pieces. Every part of the airframe is cut in advance into ragged plates that keep their own paint, windows, frames and floor.
   While it is whole they are not drawn; when a part bursts each plate flies on by itself, turns over in the wind, strikes and comes to rest. */
const Fg = { L: [], NP: 26, lit: 0 };
{
  const HI = G.level > 0 && G.vu >= 1000,
    NP = (Fg.NP = HI ? 48 : 26),
    rn = () => Math.random() - 0.5,
    q1 = new THREE.Quaternion(),
    t0 = V3(),
    t1 = V3(),
    t2 = V3(),
    ax = V3(),
    cn = V3(),
    cv = V3(),
    im = V3(),
    ONE = V3(1, 1, 1);
  /* smooth noise in space, to make the lines along which it tears uneven */
  const nz = (x, y, z, s) => {
    const X = Math.floor(x),
      Y = Math.floor(y),
      Z = Math.floor(z),
      f = (t) => t * t * (3 - 2 * t),
      a = f(x - X),
      b = f(y - Y),
      c = f(z - Z),
      h = (i, j, k) => hashI(X + i + s * 131, Y + j, Z + k);
    return mix(
      mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b),
      mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b),
      c,
    );
  };
  /* long thin triangles would tear into long thin spikes: split them until no side is longer than L */
  const fine = (g, L) => {
    const K = ['position', 'normal', 'uv', 'color', 'aE', 'aDm'].filter((k) => g.attributes[k]),
      A = K.map((k) => ({ k, s: g.attributes[k].itemSize, a: Array.from(g.attributes[k].array) })),
      P = A[0].a,
      st = [],
      out = [],
      mid = new Map();
    let n = g.attributes.position.count;
    const I = g.index ? g.index.array : null,
      m = I ? I.length : n,
      L2 = L * L,
      d2 = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2,
      half = (a, b) => {
        const k = a < b ? a * 4194304 + b : b * 4194304 + a;
        let j = mid.get(k);
        if (j !== undefined) return j;
        j = n++;
        for (const q of A) for (let i = 0; i < q.s; i++) q.a.push((q.a[a * q.s + i] + q.a[b * q.s + i]) / 2);
        mid.set(k, j);
        return j;
      };
    for (let i = 0; i < m; i++) st.push(I ? I[i] : i);
    while (st.length) {
      const c = st.pop(),
        b = st.pop(),
        a = st.pop(),
        x = d2(a, b),
        y = d2(b, c),
        z = d2(c, a);
      if (Math.max(x, y, z) <= L2) out.push(a, b, c);
      else if (x >= y && x >= z) {
        const q = half(a, b);
        st.push(a, q, c, q, b, c);
      } else if (y >= z) {
        const q = half(b, c);
        st.push(a, b, q, a, q, c);
      } else {
        const q = half(c, a);
        st.push(a, b, q, q, b, c);
      }
    }
    const o = new THREE.BufferGeometry();
    for (const q of A) o.setAttribute(q.k, new THREE.Float32BufferAttribute(q.a, q.s));
    o.setIndex(out);
    return o;
  };
  /* g: a mesh in the aircraft's own frame. S: seeds [x,y,z,skin]. W: how much each direction counts. Every triangle goes to the nearest seed */
  const cutUp = (g, S, W, sk, T, bend) => {
    if (sk) g = fine(g, HI ? 0.5 : 0.9);
    const P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv,
      C = g.attributes.color,
      E = g.attributes.aE,
      Dq = g.attributes.aDm,
      I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i),
      n = I.length / 3,
      own = new Uint8Array(n),
      /* the same place can be several corners */ ky = new Map(),
      kid = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const k = ((Math.round(P.getX(i) * 50) + 4096) * 8192 + Math.round(P.getY(i) * 50) + 4096) * 8192 + Math.round(P.getZ(i) * 50) + 4096;
      let j = ky.get(k);
      if (j === undefined) ky.set(k, (j = ky.size));
      kid[i] = j;
    }
    const kb = new Uint8Array(ky.size),
      kf = new Int16Array(ky.size).fill(-1),
      dd = new Float32Array(S.length);
    for (let t = 0; t < n; t++) {
      const a = I[t * 3],
        b = I[t * 3 + 1],
        c = I[t * 3 + 2];
      if (!sk && t && I[t * 3 - 3] === a) {
        /* the other half of the same face goes with the first */
        const o = (own[t] = own[t - 1]);
        for (const v of [b, c]) {
          const q = kid[v];
          if (kf[q] < 0) kf[q] = o;
          else if (kf[q] !== o) kb[q] = 1;
        }
        continue;
      }
      const x = (P.getX(a) + P.getX(b) + P.getX(c)) / 3,
        y = (P.getY(a) + P.getY(b) + P.getY(c)) / 3,
        z = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
      let m = 1e9,
        o = 0;
      let m0 = 1e9;
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if (sk && !s[3]) {
          dd[i] = 1e9;
          continue;
        }
        const dx = (x - s[0]) * W[0],
          dy = (y - s[1]) * W[1],
          dz = (z - s[2]) * W[2];
        dd[i] = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dd[i] < m0) m0 = dd[i];
      }
      for (let i = 0; i < S.length; i++) {
        /* only the nearest few can win */ if (dd[i] > m0 * 1.95) continue;
        const s = S[i],
          d =
            dd[i] *
              (1 + 0.34 * (nz(x * 1.1, y * 1.1, z * 1.1, i) - 0.5) + 0.3 * (nz(x * 3.3, y * 3.3, z * 3.3, i + 40) - 0.5)) +
            (s[4] || 0);
        if (d < m) {
          m = d;
          o = i;
        }
      }
      own[t] = o;
      for (const v of [a, b, c]) {
        const q = kid[v];
        if (kf[q] < 0) kf[q] = o;
        else if (kf[q] !== o) kb[q] = 1;
      }
    }
    const map = new Map(),
      p = [],
      nn = [],
      u = [],
      cc = [],
      e = [],
      dq = [],
      F = [],
      J = [],
      ix = [];
    for (let t = 0; t < n; t++) {
      const o = own[t],
        q = T[o],
        v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
      for (const i of v) {
        const k = i * NP + o;
        let j = map.get(k);
        if (j === undefined) {
          map.set(k, (j = F.length));
          const x = P.getX(i),
            y = P.getY(i),
            z = P.getZ(i),
            nx = N ? N.getX(i) : 0,
            ny = N ? N.getY(i) : 1,
            nzz = N ? N.getZ(i) : 0,
            ed = kb[kid[i]];
          p.push(x, y, z);
          nn.push(nx, ny, nzz);
          u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
          if (C) cc.push(C.getX(i), C.getY(i), C.getZ(i));
          else cc.push(1, 1, 1);
          if (E) e.push(E.getX(i), E.getY(i), E.getZ(i));
          if (Dq) dq.push(Dq.getX(i), Dq.getY(i), Dq.getZ(i), Dq.getW(i));
          F.push(o);
          /* edges curl, the middle is dented */ const h = hashI(kid[i], o, 5),
            c = (ed ? (h - 0.32) * 0.3 : 0) + (nz(x * 0.9, y * 0.9, z * 0.9, 70 + o) - 0.5) * 0.24;
          J.push(
            (nx * c + (ed ? (hashI(kid[i], o, 6) - 0.5) * 0.14 : 0)) * bend,
            (ny * c + (ed ? (hashI(kid[i], o, 7) - 0.5) * 0.14 : 0)) * bend,
            (nzz * c + (ed ? (hashI(kid[i], o, 8) - 0.5) * 0.14 : 0)) * bend,
            ed,
          );
        }
        ix.push(j);
      }
      t0.set(P.getX(v[0]), P.getY(v[0]), P.getZ(v[0]));
      t1.set(P.getX(v[1]), P.getY(v[1]), P.getZ(v[1])).sub(t0);
      t2.set(P.getX(v[2]), P.getY(v[2]), P.getZ(v[2])).sub(t0);
      t1.cross(t2);
      const A = t1.length() / 2;
      if (sk) {
        q.A += A;
        q.n.add(t1.multiplyScalar(0.5));
      } else q.a += A;
      for (const i of v) q.V.push(P.getX(i), P.getY(i), P.getZ(i), A);
    }
    const o = new THREE.BufferGeometry(),
      f = (k, a, s) => o.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    f('position', p, 3);
    f('normal', nn, 3);
    f('uv', u, 2);
    f('color', cc, 3);
    if (E) f('aE', e, 3);
    if (Dq) f('aDm', dq, 4);
    f('aF', F, 1);
    f('aJ', J, 4);
    /* the faces in the order of the plates, so that those that are gone can be left out later */
    const M = S.length,
      cn2 = new Int32Array(M + 1),
      so = new Uint32Array(ix.length);
    for (let t = 0; t < n; t++) cn2[own[t] + 1] += 3;
    for (let i = 0; i < M; i++) cn2[i + 1] += cn2[i];
    const at = cn2.slice();
    for (let t = 0; t < n; t++) {
      const w = at[own[t]];
      so[w] = ix[t * 3];
      so[w + 1] = ix[t * 3 + 1];
      so[w + 2] = ix[t * 3 + 2];
      at[own[t]] += 3;
    }
    o.setIndex(new THREE.BufferAttribute(so, 1));
    o.userData.full = so.slice();
    o.userData.at = cn2;
    return o;
  };
  /* leave out what has gone to pieces: one part of the aircraft at a time */
  const pack = (b) => {
    const F = b.fg;
    let n = 0;
    for (const P of F.all) if (P.gone) n++;
    if (n === F.pk || (n < F.all.length && n - (F.pk || 0) < 5)) return false;
    F.pk = n;
    if (n === F.all.length) {
      F.g.visible = !1;
      return true;
    }
    for (const m of F.g.children) {
      const g = m.geometry,
        { full, at } = g.userData,
        I = g.index;
      let w = 0;
      for (const P of F.all) {
        if (P.gone) continue;
        I.array.set(full.subarray(at[P.i], at[P.i + 1]), w);
        w += at[P.i + 1] - at[P.i];
      }
      I.addUpdateRange(0, w);
      I.needsUpdate = !0;
      g.setDrawRange(0, w);
    }
    return true;
  };
  const seedsOf = (b) => {
    const { Z0, lin, wy } = Jet.lib,
      R = RNG(b.i * 17 + 3),
      S = [],
      j = (a) => (R() - 0.5) * a;
    if (b.hull) {
      const n = HI ? (b.L > 3 ? 3 : 2) : b.L > 3 ? 2 : 1,
        m = HI ? (b.k === 'f0' ? 8 : 11) : b.k === 'f0' ? 5 : b.L > 3 ? 7 : 6;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < m; k++) {
          const s = clamp(b.z0 - Z0 + b.L * ((i + 0.5) / n + j(0.24)), 0.2, 69.9),
            t = ((k + (i % 2) * 0.5 + j(0.5)) / m) * TAU,
            q = Jet.sect(s, t);
          S.push([q[0], q[1], s + Z0, 1]);
        }
      const z = b.z0 + b.L / 2;
      if (b.F > 0 && b.F < 19)
        for (const [x, y] of [
          [-1.5, -0.3],
          [1.5, -0.3],
          [0, 1.6],
          [0, -2.4],
          ...(b.F < 9 ? [[0, 3]] : []),
        ])
          for (const k of b.L > 3 ? (HI ? [-0.34, 0.02, 0.35] : [-0.24, 0.26]) : [0]) S.push([x + j(0.9), y + j(0.4), z + b.L * k + j(0.4), 0]);
      return [S.slice(0, NP), [1, 1, 1]];
    }
    if (b.wi !== undefined) {
      const X = [2.4, 9.2, 16.4, 22.2, 27.4, 31.6],
        x0 = X[b.wi],
        x1 = X[b.wi + 1],
        n = HI ? [7, 6, 5, 4, 4][b.wi] : b.wi < 2 ? 3 : 2;
      for (let i = 0; i < n; i++)
        for (const [u, d] of [
          [0.05, 0],
          [0.27, 1],
          [0.3, -1],
          [0.56, 1],
          [0.53, -1],
          [0.88, 0],
        ]) {
          const x = mix(x0, x1, (i + 0.5) / n) + j(((x1 - x0) / n) * 0.45),
            c = lin(x, 2);
          S.push([b.sg * x, wy(x) + d * c * 0.05, lin(x, 1) + (u + j(0.09)) * c, 1]);
        }
      return [S, [1, 4, 1]];
    }
    if (b.k[0] === 'e') {
      const { x, y, z } = b.eng;
      for (let k = 0; k < (HI ? 9 : 6); k++) {
        const a = ((k + j(0.4)) / (HI ? 9 : 6)) * TAU;
        S.push([x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, z - 1.7 + (HI ? (k % 2 ? 0.55 : -0.45) : 0), 1]);
      }
      for (let k = 0; k < (HI ? 8 : 5); k++) {
        const a = ((k + 0.4 + j(0.4)) / (HI ? 8 : 5)) * TAU;
        S.push([x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, z + 0.9, 1]);
      }
      S.push([x, y, z + 2.6, 1], [x, y, z - 2, 1], [x, y + 1.6, z + 3.4, 1]);
      if (HI) S.push([x, y, z - 0.6, 1], [x, y, z + 0.8, 1], [x, y + 1.9, z + 1.6, 1], [x, y + 1.7, z + 5, 1]);
      return [S, [1, 1, 1]];
    }
    /* tail surfaces */
    const e = b.x,
      f = b.k.startsWith('fin'),
      a = b.pts.map((p) => (f ? p.y : Math.abs(p.x))),
      l0 = Math.min(...a),
      l1 = Math.max(...a),
      sg = b.k[1] === 'L' ? -1 : 1;
    const n2 = HI ? 4 : 2;
    for (let i = 0; i < n2; i++)
      for (let k = 0; k < 3; k++) {
        const s = mix(l0, l1, (i + 0.5) / n2) + j(0.8),
          z = b.c.z + (k - 1) * e[2] * 0.62 + j(0.8);
        S.push(f ? [0, s, z, 1] : [sg * s, b.c.y, z, 1]);
      }
    return [S, [1, 1, 1]];
  };
  /* everything small that rides on a part (flaps, slats, cowlings, pylons) in one mesh, painted by its corners */
  const riders = (b) => {
    const p = [],
      n = [],
      c = [],
      I = [],
      m = new THREE.Matrix3(),
      v = V3(),
      root = new THREE.Matrix4().copy(Jet.root.matrixWorld).invert(),
      M = new THREE.Matrix4();
    for (const r of Wr.ride) {
      if (r.b !== b) continue;
      const g = r.c.geometry,
        P = g.attributes.position,
        N = g.attributes.normal,
        /* only the corners this part uses */ mp2 = new Int32Array(P.count).fill(-1),
        k = r.o.material.color || ONE,
        mp = r.o.material.map ? 0.5 : 1,
        /* fittings carry their colour at the corners, kept as its root */
        vc = r.o.userData.hd ? g.attributes.color : null;
      if (r.o.userData.lite) continue;
      r.o.updateWorldMatrix(!0, !1);
      M.multiplyMatrices(root, r.o.matrixWorld);
      m.setFromMatrix4(M);
      const use = (i) => {
        if (mp2[i] >= 0) return mp2[i];
        mp2[i] = p.length / 3;
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(m).normalize();
        n.push(v.x, v.y, v.z);
        if (vc) c.push(vc.getX(i) ** 2, vc.getY(i) ** 2, vc.getZ(i) ** 2);
        else c.push((k.r ?? 1) * mp, (k.g ?? 1) * mp, (k.b ?? 1) * mp);
        return mp2[i];
      };
      const x = g.index;
      if (x) for (let i = 0; i < x.count; i++) I.push(use(x.getX(i)));
      else for (let i = 0; i < P.count; i++) I.push(use(i));
    }
    if (!I.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(I);
    return g;
  };
  /* how it falls apart is the same every time (the seeds are): the plates are kept in the browser. The key holds every corner of the parts that are cut */
  Fg.early = () => (Fg.kept ??= Kp.get('frag'));
  const boxed = (g) => ({ a: Object.fromEntries(Object.entries(g.attributes).map(([k, q]) => [k, [q.array, q.itemSize]])), i: g.index.array, f: g.userData.full, t: g.userData.at }),
    unbox = (k) => {
      const g = new THREE.BufferGeometry();
      for (const n in k.a) g.setAttribute(n, new THREE.BufferAttribute(...k.a[n]));
      g.setIndex(new THREE.BufferAttribute(k.i, 1));
      g.userData.full = k.f;
      g.userData.at = k.t;
      return g;
    };
  Fg.make = async () => {
    Jet.root.updateMatrixWorld(!0);
    const met = Jet.lib.patch(
      new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.42, metalness: 0.4, side: THREE.DoubleSide }),
    );
    met.customProgramCacheKey = () => 'j0';
    Fg.grp = new THREE.Group();
    G.scene.add(Fg.grp);
    /* shadows of the pieces: the same folding and flying in the light's own picture */
    const dep = (b) => {
      const m = Wr.patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), b, !1, !1, NP);
      return m;
    };
    void dep;
    Fg.tm = {};
    const IN = new Map(),
      raw = (g) => g && { i: g.index?.array || 0, ...Object.fromEntries(['position', 'normal', 'uv', 'color', 'aE', 'aDm'].map((k) => [k, g.attributes[k]?.array || 0])) };
    for (const b of Wr.B) if (b.gear === undefined) IN.set(b, { sd: seedsOf(b), rd: riders(b) });
    const key = await Kp.key(Kp.src('frag'), Kp.src('base'), NP, [...IN].map(([b, q]) => [b.k, q.sd, (b.meshes || []).slice(0, 2).map((m) => raw(m?.geometry)), raw(q.rd)])),
      was = await Fg.early(),
      kv = key && was?.key === key ? was.v : null,
      out = {};
    Fg.kept = null;
    G.frag = kv ? 1 : 0;
    for (const b of Wr.B) {
      if (b.gear !== undefined) continue;
      const T0 = performance.now();
      const kb = kv?.[b.k],
        sv = (out[b.k] = { G: [], T: null });
      let gi0 = 0;
      const cut = (...q) => {
        if (kb) return unbox(kb.G[gi0++]);
        const g = cutUp(...q);
        sv.G.push(boxed(g));
        return g;
      };
      const [S, W] = IN.get(b).sd,
        T = S.map(() => ({ A: 0, a: 0, n: V3(), V: [] }));
      b.u.uB = { value: Array.from({ length: NP }, () => new THREE.Matrix4()) };
      const g = new THREE.Group(),
        put = (geo, mat, skin) => {
          const o = new THREE.Mesh(geo, Wr.patch(mat, b, skin, !1, NP));
          o.frustumCulled = !1;
          o.receiveShadow = !0;
          o.castShadow = !1;
          g.add(o);
        };
      const mm = b.meshes || [];
      if (b.hull) {
        put(cut(mm[0].geometry, S, W, 1, T, 1), Jet.M.skin, !0);
        put(cut(mm[1].geometry, S, W, 0, T, 0.5), Jet.M.inn, !1);
      } else {
        const sm = b.k.startsWith('fin') ? Jet.M.fin : Jet.M.wing;
        if (mm[0]) put(cut(mm[0].geometry, S, W, 1, T, 0.7), sm, !0);
        if (mm[1]) put(cut(mm[1].geometry, S, W, 0, T, 0.5), Jet.M.inn, !1);
      }
      const rd = IN.get(b).rd;
      if (rd) put(cut(rd, S, W, b.k[0] === 'e' ? 1 : 0, T, 0.5), met, !1);
      g.visible = !1;
      Fg.grp.add(g);
      const P = [];
      T.forEach((t, i) => {
        if (kb) {
          const q = kb.T?.[i];
          if (!q) return void P.push(null);
          t.A = q.A;
          t.a = q.a;
          t.n.fromArray(q.n);
        } else if (!t.V.length) {
          P.push(null);
          return;
        }
        const c = V3();
        let w = 0;
        for (let k = 0; k < t.V.length; k += 4) {
          const a = t.V[k + 3] + 1e-6;
          c.x += t.V[k] * a;
          c.y += t.V[k + 1] * a;
          c.z += t.V[k + 2] * a;
          w += a;
        }
        if (kb) c.fromArray(kb.T[i].c);
        else c.divideScalar(w);
        /* the corners that will touch first */
        const D = [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ],
          pt = D.map(() => [-9, 0, 0, 0]);
        let r2 = 0;
        for (let k = 0; k < t.V.length; k += 4) {
          const x = t.V[k] - c.x,
            y = t.V[k + 1] - c.y,
            z = t.V[k + 2] - c.z;
          r2 = Math.max(r2, x * x + y * y + z * z);
          D.forEach((d, j) => {
            const q = d[0] * x + d[1] * y + d[2] * z;
            if (q > pt[j][0]) pt[j] = [q, x, y, z];
          });
        }
        if (kb) kb.T[i].pt.forEach((q, j) => (pt[j] = q)), (r2 = kb.T[i].r2);
        else (sv.T ??= [])[i] = { A: t.A, a: t.a, n: t.n.toArray(), c: c.toArray(), pt, r2 };
        const A = t.A + t.a * 0.12,
          nl = t.n.length(),
          m = Math.max(12, t.A * (b.hull ? 17 : b.k[0] === 'e' ? 60 : 34) + t.a * (b.hull ? 2.4 : 6));
        P.push({
          i,
          b,
          c,
          pt: pt.map((q) => V3(q[1], q[2], q[3])),
          r: Math.sqrt(r2),
          m,
          A,
          /* how much it is a plate: 1 flat, 0 a box or a ring */ fl: t.A ? nl / t.A : 0,
          n: nl > 1e-3 ? t.n.clone().divideScalar(nl) : V3(0, 1, 0),
          p: V3(),
          q: new THREE.Quaternion(),
          v: V3(),
          w: V3(),
          z: 9,
          gi: undefined, gone: undefined, att: undefined, ch: undefined, ld: undefined, sp: undefined, pk: undefined, top: undefined, g0: undefined,
          sb: undefined, rk: undefined, c1: undefined, t: undefined, h: undefined, cr: undefined, ka: undefined, kd: undefined, fire: undefined,
          oil: undefined, sk: undefined, ts: undefined, dq: undefined, old: undefined, big: undefined,
        });
        t.V = null;
      });
      /* neighbours that come away together at first and part company in the air */
      const fr = P.filter(Boolean);
      let gi = 0;
      for (const p of fr) p.gi = -1;
      for (const p of fr) {
        if (p.gi >= 0) continue;
        p.gi = gi;
        const want = HI ? [0, 0, 1, 1, 2, 3, 4][(Math.random() * 7) | 0] : (Math.random() * 2) | 0,
          near = fr.filter((o) => o.gi < 0).sort((a, c) => a.c.distanceToSquared(p.c) - c.c.distanceToSquared(p.c));
        for (let k = 0; k < want && k < near.length; k++) if (near[k].c.distanceTo(p.c) < 2.6) near[k].gi = gi;
        gi++;
      }
      Fg.tm[b.k] = Math.round(performance.now() - T0);
      b.fg = { P, all: fr, g, on: 0, U: b.u.uB.value, pa: [0, 0], op: [0, 0], sp: [1, 1], left: 0 };
    }
    if (!kv && key) void Kp.put('frag', key, out);
  };
  /* where a point of a folded or flattened barrel really is */
  const fold = (b, p) => {
    if (!b.hull) return p;
    const a = Math.abs(b.cr);
    if (b.fl > 0) {
      const q = p.x * b.fd[0] + p.y * b.fd[1] - (b.fr - b.fl);
      if (q > 0) {
        p.x -= b.fd[0] * q;
        p.y -= b.fd[1] * q;
      }
    }
    if (a > 0.001) {
      let t = (p.z - b.z0) / b.L,
        s = b.cr > 0 ? t : 1 - t;
      const m = Math.min(a / 0.8, 1.25);
      if (s < m) s = m - 0.2 * (m - s);
      t = b.cr > 0 ? s : 1 - s;
      p.z = b.z0 + t * b.L;
    }
    return p;
  };
  const tk = V3(),
    kU = V3();
  /* before every crash: some stretches of hull, wing and tail are chosen that hold. They tumble away as one large piece, frames, windows and floor still in it,
     while everything between them goes to small pieces as before */
  let SG = 1e6;
  Fg.slabs = (b) => {
    const F = b.fg;
    if (!F) return;
    for (const P of F.all) {
      P.g0 ??= P.gi;
      P.gi = P.g0;
      P.sb = 0;
    }
    if (Ct.on) return;
    const take = (f, need) => {
      const L = F.all.filter((P) => !P.sb && f(P));
      if (L.length < need) return 0;
      SG++;
      for (const P of L) {
        P.gi = SG;
        P.sb = 1;
      }
      return 1;
    };
    if (b.hull) {
      const n = b.L > 7 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const l = Math.min(b.L * 0.6, 3.6 + Math.random() * 4.4),
          z = b.z0 + ((i + 0.15 + Math.random() * 0.7) / n) * b.L,
          a = Math.random() * TAU,
          w = 0.95 + Math.random() * 1.15;
        take((P) => {
          if (Math.abs(P.c.z - z) > l * 0.5 + Math.sin(P.c.x * 2.1 + P.c.y * 1.7) * 0.5) return !1;
          let d = Math.atan2(P.c.y - b.c.y, P.c.x - b.c.x) - a;
          d -= Math.round(d / TAU) * TAU;
          return Math.abs(d) < w;
        }, 5);
      }
    } else if (b.wi !== undefined || b.k[0] === 't' || b.k[0] === 'f') {
      const v = b.k[0] === 'f' ? 'y' : 'x',
        e = v === 'y' ? 1 : 0,
        lo = b.c[v] - b.x[e],
        H = 2 * b.x[e],
        n = H > 11 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const l = Math.min(H * 0.8, 4 + Math.random() * 4.5),
          m = lo + ((i + 0.2 + Math.random() * 0.6) / n) * H;
        take((P) => Math.abs(P.c[v] - m) < l * 0.5 + Math.sin(P.c.z * 1.9) * 0.45, 4);
      }
    } else if (Math.random() < 0.75) take(() => !0, 3);
  };
  /* the leader of such a piece gets its true size, weight and corners */
  const slab = (b, L) => {
    const A = [L, ...(L.ch || [])],
      c = V3(),
      f = V3();
    let m = 0,
      ar = 0,
      r = 0;
    for (const P of A) {
      c.add(P.c);
      f.add(P.c1);
      m += P.m;
      ar += P.A * P.fl;
    }
    c.divideScalar(A.length);
    f.divideScalar(A.length);
    const X = [];
    for (const [k, s] of [
      ['x', 1],
      ['x', -1],
      ['y', 1],
      ['y', -1],
      ['z', 1],
      ['z', -1],
    ]) {
      let q = A[0];
      for (const P of A) if (P.c[k] * s > q.c[k] * s) q = P;
      const o = q.c.clone().sub(c);
      o[k] += s * Math.min(0.8, q.r * 0.6);
      X.push(o);
      r = Math.max(r, o.length());
    }
    L.old = { pt: L.pt, r: L.r, m: L.m, A: L.A };
    L.pt = X;
    L.r = Math.min(4.5, r * 0.75);
    L.m = m;
    L.A = Math.min(40, ar * 0.5);
    L.ka = (1.225 * 1.1 * L.A) / (2 * m);
    L.kd = (1.225 * 0.35 * L.A) / (2 * m);
    t0.copy(f).sub(b.c).applyQuaternion(b.q);
    L.p.copy(b.p).add(t0);
    L.c1.copy(c);
    L.w.multiplyScalar(0.35);
    L.cr = 99;
    L.oil = 0;
    L.big = 1;
    L.fire = Math.random() < 0.62 ? 9 + Math.random() * 14 : 0;
    if (L.ch) for (const P of L.ch) ((P.ts = 1e9), (P.cr = 99), (P.oil = 0), (P.fire = 0));
  };
  /* a blow takes a few plates off its rim, never all of it */
  const chip = (L, k, q) => {
    let n = Math.min(14, Math.ceil(L.ch.length * q));
    while (n-- > 0 && L.ch.length > 3) {
      const P = L.ch[(Math.random() * L.ch.length) | 0];
      if (P.ld !== L) {
        L.ch.splice(L.ch.indexOf(P), 1);
        continue;
      }
      part(P, k);
    }
  };
  /* one clump comes away: the first of it leads, the others ride along until the wind or a blow parts them */
  const free = (b, gi, o) => {
    const F = b.fg,
      at = o.at || b.p,
      k = o.k ?? 9;
    let L = null,
      c = 0;
    /* one clump in three stays together: a whole length of hull or wing that tumbles on as one */
    const big = Math.random() < (o.big ?? 0.36) ? 3.2 + Math.random() * 3 : 1;
    for (const P of F.all) {
      if (P.gi !== gi || !P.att) continue;
      P.att = 0;
      F.left--;
      c++;
      P.c1 = fold(b, P.c1 ? P.c1.copy(P.c) : P.c.clone());
      P.z = 0;
      P.t = 0;
      P.h = 0;
      P.ch = null;
      P.gone = 0;
      /* how long this plate holds before it goes to pieces itself: the bigger, the shorter */
      P.cr = P.r > 0.62 && (big === 1 || Math.random() < 0.3) ? (0.1 + Math.random() * Math.random() * 2.4) * clamp(1.9 / P.r, 0.5, 2.2) : 99;
      P.ka = (1.225 * 1.25 * P.A * P.fl) / (2 * P.m);
      P.kd = (1.225 * (0.1 + 0.55 * (1 - P.fl)) * Math.min(P.A, P.r * P.r * 2)) / (2 * P.m);
      /* some carry burning fuel along, most do not */
      P.fire = P.r > 0.45 && Fg.lit < 26 && Math.random() < Math.max(o.fire || 0, Wr.on ? 0.16 : 0) ? 2.5 + Math.random() * 6.5 : 0;
      if (P.fire) Fg.lit++;
      /* here and there a rest of fuel sits in it and goes off on the way down or when it strikes */
      P.oil = Wr.on && !Ct.on && P.r > 0.55 && Math.random() < (b.fuel0 || b.wi !== undefined ? 0.3 : 0.12) ? 0.35 + Math.random() * 3.4 : 0;
      Fg.L.push(P);
      if (L) {
        P.ld = L;
        (L.ch ??= []).push(P);
        P.ts = (o.sp ?? 1) * big * (0.12 + Math.random() * Math.random() * 1.9);
        continue;
      }
      L = P;
      P.ld = null;
      t0.copy(P.c1).sub(b.c).applyQuaternion(b.q);
      P.p.copy(b.p).add(t0);
      P.q.copy(b.q);
      const m = o.keep ? o.keep * (0.75 + Math.random() * 0.4) : 1;
      P.v.copy(b.w).cross(t0).add(b.v).multiplyScalar(m);
      t1.copy(P.p).sub(at);
      t1.divideScalar(t1.length() || 1).multiplyScalar(1.1);
      t2.copy(P.n)
        .applyQuaternion(b.q)
        .multiplyScalar(P.fl * 0.8);
      t1.add(t2).add(t2.set(rn(), rn() + 0.15, rn()).multiplyScalar(1.3));
      if (o.n) t1.addScaledVector(o.n, 0.7);
      const e = k * (0.35 + Math.pow(Math.random(), 2) * 1.9);
      P.v.addScaledVector(t1, e);
      P.w.copy(b.w).add(t2.set(rn(), rn(), rn()).multiplyScalar(4 + (e * 1.6) / Math.max(0.8, P.r)));
    }
    if (L && L.sb && L.ch) slab(b, L);
    if (L) {
      mat(L);
      if (L.ch) for (const P of L.ch) F.U[P.i].copy(F.U[L.i]);
    }
    return c ? L : null;
  };
  /* a rider goes its own way: it takes the speed of the place where it sat */
  const part = (P, k) => {
    const L = P.ld;
    if (!L) return;
    P.ld = null;
    kU.copy(P.c1).sub(L.c1).applyQuaternion(L.q);
    P.p.copy(L.p).add(kU);
    P.q.copy(L.q);
    P.v.copy(L.w).cross(kU).add(L.v);
    P.w.copy(L.w);
    kU.normalize();
    P.v.addScaledVector(kU, k * (0.4 + Math.random()));
    L.v.addScaledVector(kU, -k * 0.3);
    P.w.add(tk.set(rn(), rn(), rn()).multiplyScalar(5 + k));
    P.top = L.top;
    P.z = 0;
    P.t = L.t;
    L.ch.splice(L.ch.indexOf(P), 1);
    /* threads of insulation, rivets and wire where it gave */
    if (Gt.n !== undefined) {
      Gt.burst('skin', P.p, P.v, 17, 5, { r: P.r });
      if (P.a0) Gt.burst('fluff', P.p, P.v, 8, 3, { r: P.r });
    }
  };
  const scatter = (P, k) => {
    if (P.big) {
      if (P.ch?.length > 3) chip(P, k, k > 5 ? 0.16 : 0.07);
      return;
    }
    for (let n = P.ch ? P.ch.length : 0; n > 0 && P.ch.length; n--)
      if (P.ch[0].ld === P) part(P.ch[0], k);
      else P.ch.shift();
  };
  /* the part begins to come apart but still flies as one: from now on it is drawn from its pieces. e: 0 from the front (or inner) end, 1 from the rear (outer) end */
  Fg.open = (b, e) => {
    const F = b.fg;
    if (!F || F.on === 1 || F.on === 2) return;
    if (!F.on) {
      F.on = 3;
      F.g.visible = !0;
      F.left = F.all.length;
      F.pa[0] = F.pa[1] = F.op[0] = F.op[1] = 0;
      for (const P of F.all) {
        P.att = 1;
        P.ld = P.ch = null;
        /* how far in from each end it sits, unevenly: the skin goes first, frames, floor and bins a moment later */
        P.rk = Math.random();
      }
      for (const m of b.g.children) if (!b.keep?.includes(m)) m.visible = !1;
      hold(b);
    }
    F.op[e] = 1;
  };
  /* what is still on moves with the part */
  const hold = (b) => {
    const F = b.fg;
    M4.compose(b.p, b.q, ONE);
    N4.makeTranslation(-b.c.x, -b.c.y, -b.c.z);
    M4.multiply(N4);
    for (const P of F.all) if (P.att) F.U[P.i].copy(M4);
  };
  Fg.hold = hold;
  const inn = (b, P) => {
    /* metres from the inner end, and from the outer */
    if (b.hull) return [P.c.z - b.z0, b.z0 + b.L - P.c.z];
    if (b.wi !== undefined || b.k[0] === 't') {
      const x = Math.abs(P.c.x) - (Math.abs(b.c.x) - b.x[0]);
      return [x, 2 * b.x[0] - x];
    }
    if (b.k[0] === 'f') {
      const y = P.c.y - (b.c.y - b.x[1]);
      return [y, 2 * b.x[1] - y];
    }
    return [P.rk * 5, P.rk * 5];
  };
  /* the wind works its way in from every open end */
  Fg.tear = (b, dt) => {
    const F = b.fg,
      V = b.v.length();
    let go = Math.pow(clamp((V - 9) / 120, 0, 1.5), 1.2) + (b.hit !== undefined && V > 12 ? 0.12 : 0) + (Wr.hard && Wr.t0 !== undefined ? 0.3 : 0);
    if (go <= 0.001) return;
    if (b.tough) go *= 0.09;
    if (b.relic && F.left < F.all.length * 0.62) return;
    F.tm = (F.tm || 0) - dt;
    if (F.tm <= 0) {
      /* it goes in jerks */
      F.tm = 0.05 + Math.random() * 0.22;
      F.sp[0] = Math.random() * Math.random() * 3.2;
      F.sp[1] = Math.random() * Math.random() * 3.2;
      /* a panel far from the edge is sucked off by itself */
      if (Math.random() < 0.3 * go) {
        const P = F.all[(Math.random() * F.all.length) | 0];
        if (P.att && P.A > 0.5) away(b, P);
      }
    }
    for (let e = 0; e < 2; e++)
      if (F.op[e]) {
        F.pa[e] += dt * go * (b.hull ? 9 : 11) * F.sp[e];
        /* the rags at the edge go with the first plates */
        if (F.pa[e] > 0.8 && b.tat?.[e]) b.tat[e].visible = b.hang[e].visible = !1;
      }
    for (const P of F.all) {
      if (!P.att) continue;
      const d = (P.dq ??= inn(b, P)),
        lag = P.A > 0.5 ? P.rk * 0.9 : 0.7 + P.rk * 1.3;
      if ((F.op[0] && F.pa[0] > d[0] + lag) || (F.op[1] && F.pa[1] > d[1] + lag)) away(b, P);
    }
    if (F.left < F.all.length * 0.3) {
      /* what is left cannot hold: the last frames go, and the next part along is open now */
      Wr.lose(b);
      Fg.burst(b, { k: 5, keep: 0.98, at: b.p });
    }
  };
  const away = (b, P) => {
    const L = free(b, P.gi, { k: 3 + b.v.length() * 0.035, keep: 0.97, fire: b.lit ? 0.35 : 0.02, sp: 0.8 });
    if (!L) return;
    Wr.ev('strip', L.p, L.v, b, L);
  };
  /* only what sits round the point p comes off, n clumps at most, and never more than leaves `rest` plates on */
  Fg.strip = (b, p, rest, n, o) => {
    const F = b.fg;
    kU.copy(p).sub(b.p).applyQuaternion(q1.copy(b.q).invert()).add(b.c);
    let c = 0;
    for (let i = Math.ceil(n); i-- > 0 && F.left > rest; ) {
      let q = null,
        d = 1e9;
      for (const P of F.all) {
        if (!P.att) continue;
        const e = P.c.distanceToSquared(kU) * (0.6 + 0.8 * Math.random());
        if (e < d) ((d = e), (q = P));
      }
      if (!q) break;
      free(b, q.gi, o);
      c++;
    }
    return c;
  };
  /* at: where it was struck, k: how hard the pieces are flung apart, v: extra speed, n: direction they are thrown, part: share of the pieces' own speed that is left */
  Fg.burst = (b, o = {}) => {
    const F = b.fg;
    if (!F || F.on === 1 || F.on === 2) return 0;
    if (!F.on) {
      F.left = F.all.length;
      for (const P of F.all) {
        P.att = 1;
        P.ld = P.ch = null;
      }
    }
    F.on = 1;
    F.g.visible = !0;
    b.g.visible = !1;
    b.on = !1;
    b.shat = 1;
    let c = 0;
    for (const P of F.all)
      if (P.att) {
        free(b, P.gi, o);
        c++;
      }
    return c;
  };
  const M4 = new THREE.Matrix4(),
    N4 = new THREE.Matrix4();
  const mat = (P) => {
    const U = P.b.fg.U[P.i];
    M4.compose(P.p, P.q, ONE);
    N4.makeTranslation(-P.c1.x, -P.c1.y, -P.c1.z);
    U.multiplyMatrices(M4, N4);
    /* tells the shader that it is loose: only then its rim is torn and bent */
    U.elements[3] = Math.min(1, 0.3 + P.t * 6);
  };
  let fr = 0,
    kp = 0,
    sT = 0;
  const R2 = (P) => Math.max(0.12, P.r * P.r * 0.32);
  Fg.step = (dt) => {
    if (!Fg.L.length || !(dt > 0)) return;
    fr++;
    const n = Math.max(1, Math.min(4, Math.ceil(dt / 0.017))),
      h = dt / n;
    let live = 0,
      lit = 0;
    for (let i = 0; i < Fg.L.length; i++) {
      const P = Fg.L[i];
      if (P.fire > 0) {
        P.fire -= dt;
        lit++;
        /* a thread of smoke, no more */
        if (!P.ld && !P.gone && (P.sk = (P.sk || 0) - dt) < 0) {
          P.sk = P.z > 1 ? 0.34 + Math.random() * 0.3 : 0.12 + Math.random() * 0.12;
          Fx.emit({
            p: P.p,
            v: { x: P.v.x * 0.2 - 1.2, y: 2.6 + Math.random() * 1.4, z: P.v.z * 0.2 - 0.8 },
            s: 0.35 + P.r * 0.25,
            gs: 0.8,
            type: 1,
            life: 1.8 + Math.random() * 1.6,
            a: 0.2,
            c: [0.13, 0.125, 0.12],
            drag: 0.6,
            buoy: 1.4,
          });
        }
      }
      if (P.z > 1) {
        /* it came to rest on something that has come down since: then it comes down as well */
        if ((i + fr) % 24 || P.z > 2 || P.gone || P.ld || P.p.y < GY + 5) continue;
        const { x, y, z } = P.p,
          g = Math.max(Sh.floor(x, z), Sh.pile ? Sh.pile(x, z) : 0),
          q = P.r + 1.2;
        if (y < g + q || Bd.where(x, y - q, z) || City.hit(x, y - q, z) || Br.at(x, y - q, z) || Bd.where(x + 2, y - 0.5, z) || Bd.where(x - 2, y - 0.5, z)) continue;
        P.z = P.top = P.t = 0;
      }
      if (P.oil && !P.ld && P.t > P.oil && Bl.pop(P.p, P.v, clamp(0.45 + P.r * 0.4, 0.5, 1.25))) {
        P.oil = 0;
        P.fire = Math.max(P.fire, 2 + Math.random() * 4);
        if (P.r > 0.9 && Math.random() < 0.5) P.cr = 0;
      }
      if (P.ld) {
        /* riding on another */
        P.t += dt;
        if ((P.ts -= dt * (0.4 + P.ld.v.length() * 0.012)) < 0) part(P, 3);
        else continue;
      }
      live++;
      P.t += dt;
      if (P.t > P.cr && P.v.lengthSq() > 40) {
        scatter(P, 4);
        Lo.crumble(P, 3 + P.v.length() * 0.03);
        continue;
      }
      for (let s = 0; s < n; s++) {
        const sp = P.v.length();
        P.v.y -= 9.81 * h;
        if (P.p.y > GY + 0.5 && sp > 1) {
          /* a plate is stopped by the air when it lies across it and slips through when it stands on edge; that is what makes it swing and turn over */
          t0.copy(P.n).applyQuaternion(P.q);
          const vn = P.v.dot(t0),
            f = Math.min(0.45, P.ka * sp * h);
          P.v.addScaledVector(t0, -vn * f);
          P.v.multiplyScalar(1 - Math.min(0.2, P.kd * sp * h));
          t1.copy(t0).cross(P.v);
          P.w.addScaledVector(t1, (clamp(vn, -60, 60) * 0.012 * P.fl * h * 60) / (3 + sp));
          P.w.multiplyScalar(1 - h * 0.35);
        }
        const wl = P.w.length();
        if (wl > 16) P.w.multiplyScalar(16 / wl);
        P.p.addScaledVector(P.v, h);
        if (wl > 1e-3) P.q.premultiply(q1.setFromAxisAngle(ax.copy(P.w).normalize(), Math.min(wl, 16) * h)).normalize();
        /* buildings */
        if (sp > 3 && P.p.y > GY + 1.5 && (fr + i + s) % 3 === 0) {
          const q = City.hit(P.p.x, P.p.y, P.p.z) || (Bd.L.length && Bd.where(P.p.x, P.p.y, P.p.z)) || (Vs.nb && Br.at(P.p.x, P.p.y, P.p.z));
          if (q) {
            const top = q.b ? q.b[4] - P.p.y : 9;
            if (sp > 26 && P.m > 30 && !P.pk) {
              P.pk = 1;
              if (P.r > 0.55 && !P.big) P.cr = Math.min(P.cr, P.t + Math.random() * 0.12);
              if (P.ch?.length) scatter(P, 6);
              Bd.poke(P.p, P.v, sp, 0.9 + P.r * 0.4);
              Gt.burst('glass', P.p, t1.copy(P.v).multiplyScalar(-0.12), 60, 7, { r: 2 });
            }
            if (top < 2.5 && P.v.y < 0) {
              P.p.y += top;
              P.v.y *= -0.15;
              P.v.x *= 0.6;
              P.v.z *= 0.6;
              P.w.multiplyScalar(0.6);
              P.top = q.b[4];
            } else {
              P.p.addScaledVector(P.v, -h * 3);
              P.v.multiplyScalar(-0.16);
              P.v.x += rn() * 4;
              P.v.z += rn() * 4;
            }
          }
        }
        if (P.p.y > GY + P.r + 1 && !(P.top && P.p.y < P.top + P.r + 0.5)) continue;
        /* ground, roofs, water */
        let tc = 0,
          hv = 0;
        for (let j = 0; j < 6; j++) {
          cn.copy(P.pt[j]).applyQuaternion(P.q);
          const x = P.p.x + cn.x,
            y = P.p.y + cn.y,
            z = P.p.z + cn.z;
          let g = P.top && P.p.y > P.top - 1.5 ? P.top : Sh.floor(x, z);
          if (g < 0) {
            if (y < 0) {
              P.v.multiplyScalar(1 - h * 1.4);
              P.w.multiplyScalar(1 - h * 1.5);
              P.v.y += h * (P.t > 9 ? 1.2 : 2.6);
              if (!P.sp && P.v.y < -5) {
                P.sp = 1;
                for (let a = 0; a < 5; a++)
                  Fx.emit({
                    p: { x: P.p.x, y: 0.4, z: P.p.z },
                    v: V3(rn() * 9, 5 + Math.random() * 9, rn() * 9),
                    s: 0.8,
                    gs: 3,
                    type: 0,
                    life: 1.3 + Math.random() * 0.6,
                    a: 0.5,
                    c: [0.85, 0.9, 0.93],
                    drag: 0.7,
                    buoy: -9,
                  });
              }
              if (P.p.y < -14) P.z = 2;
            }
            continue;
          }
          if (Sh.pile) g = Math.max(g, Sh.pile(x, z));
          const pen = g + 0.03 - y;
          if (pen <= 0) continue;
          tc++;
          cv.copy(P.w).cross(cn).add(P.v);
          P.p.y += Math.min(pen * 0.35, 0.3);
          if (cv.y >= 0) continue;
          hv = Math.max(hv, -cv.y);
          const r2 = R2(P),
            jn = (-(1 + (cv.y < -5 ? 0.16 : 0)) * cv.y) / (1 + (cn.x * cn.x + cn.z * cn.z) / r2),
            tl = Math.hypot(cv.x, cv.z) || 1,
            f = Math.min(jn * 0.55, tl * 0.35);
          im.set((-cv.x / tl) * f, jn, (-cv.z / tl) * f);
          P.v.addScaledVector(im, 0.72);
          P.w.addScaledVector(ax.copy(cn).cross(im), 0.72 / r2);
        }
        if (tc) {
          const k = Math.exp(-h * (0.8 + tc * 0.5));
          P.v.x *= k;
          P.v.z *= k;
          P.w.multiplyScalar(Math.exp(-h * (1.2 + tc)));
          if (hv > 7 && P.t - P.h > 0.2) {
            P.h = P.t;
            if (P.oil && Bl.pop(P.p, P.v, clamp(0.45 + P.r * 0.4, 0.5, 1.25))) P.oil = 0;
            if (P.ch?.length && hv > 5) scatter(P, 2 + hv * 0.25);
            if (P.r > 0.55 && hv > 8 && !P.big && Math.random() < hv * 0.05) P.cr = 0;
            const a = Math.min(70, P.A * hv * 0.5);
            Gt.burst('skin', P.p, t1.copy(P.v).multiplyScalar(0.5), a, 3 + hv * 0.22, { r: P.r });
            if (P.r > 1.1) Sh.skin(P.p, t1, 1 + (hv > 20 ? 3 : 0), 3 + hv * 0.16, 0.6, { r: P.r });
            if (G.t - sT > 0.05) {
              sT = G.t;
              Snd.at('crunch', P.p, G.cam.position, clamp((hv * P.r) / 90, 0.06, 0.6), 0.9 + Math.random() * 0.8);
            }
          }
          if (P.v.lengthSq() < 0.5 && P.w.lengthSq() < 0.25) {
            P.z += h;
            if (P.z > 0.5) {
              P.z = 2;
              /* what comes down burning goes on burning where it lies, on a roof as well as in the street */
              if (P.fire > 0) P.fire = (P.big ? 22 : 9) + Math.random() * (P.big ? 26 : 16);
              /* what comes to rest standing up, or is still as big as a car, falls apart there; a few flat sheets stay */
              if (P.r > 0.95 && !Ct.on && !P.big && (Math.random() < 0.72 || Math.abs(t0.copy(P.n).applyQuaternion(P.q).y) < 0.75)) {
                scatter(P, 1);
                Lo.crumble(P, 1.2);
                break;
              }
              if (P.ch) for (const C of P.ch) C.z = 2;
            }
          } else P.z = 0;
          if (P.t > 40) P.z = 2;
        }
      }
      if (P.gone) continue;
      mat(P);
      if (P.ch) for (const C of P.ch) C.b.fg.U[C.i].copy(P.b.fg.U[P.i]);
    }
    Fg.lit = lit;
    Fg.live = live;
    if (fr % 3 === 0)
      for (let i = 0; i < 6; i++) {
        const b = Wr.B[(kp = (kp + 1) % Wr.B.length)];
        if (b.fg && b.fg.on && b.fg.g.visible && pack(b)) break;
      }
    /* where a shattered barrel is now, for the camera */
    for (const b of Wr.B) {
      if (!b.shat || b.on || !b.hull || (fr + b.i) % 4) continue;
      let k = 0;
      t0.set(0, 0, 0);
      for (const P of b.fg.P)
        /* one that rides on another has no place of its own yet: counted in, it drew the picture away to the middle of the map */
        if (P && !P.ld && !P.att && P.p.lengthSq() > 1) {
          t0.add(P.p);
          k++;
        }
      if (k) b.p.copy(t0.divideScalar(k));
    }
  };
  Fg.reset = () => {
    Fg.L.length = 0;
    Fg.live = Fg.lit = 0;
    for (const b of Wr.B)
      if (b.fg) {
        b.fg.on = 0;
        b.fg.g.visible = !1;
        if (b.fg.pk) {
          b.fg.pk = 0;
          for (const m of b.fg.g.children) {
            const g = m.geometry;
            g.index.array.set(g.userData.full);
            g.index.needsUpdate = !0;
            g.setDrawRange(0, 1 / 0);
          }
        }
        b.shat = 0;
        for (const m of b.meshes || []) m.visible = !0;
        if (b.keep) for (const m of b.keep) m.visible = !1;
        for (const P of b.fg.P)
          if (P) {
            P.z = 9;
            P.att = P.gone = 0;
            P.ld = P.ch = null;
            P.top = P.pk = P.sp = 0;
            if (P.old) {
              Object.assign(P, P.old);
              P.old = null;
              P.big = 0;
            }
          }
      }
  };
  Fx.flSrc.push(() => {
    let n = 0;
    for (const P of Fg.L)
      if (P.fire > 0 && !P.gone && !P.ld && n < 26) {
        n++;
        const k = Math.min(1, P.fire * 0.7);
        if (P.big) {
          /* a large piece burns in several places along its torn edge */
          for (let j = 0; j < 6; j += 2) {
            kU.copy(P.pt[(j + P.i) % 6]).multiplyScalar(0.72).applyQuaternion(P.q).add(P.p);
            const s = 0.75 + 0.35 * Math.sin(P.i * 1.7 + j);
            Fx.fire(kU.x, kU.y + 0.2, kU.z, 0.75 * s, (1.8 + P.r * 0.5) * s * k, 0.4 + 0.5 * k, P.i * 0.37 + j, P.v.x, P.v.y, P.v.z);
          }
          continue;
        }
        Fx.fire(P.p.x, P.p.y + 0.2, P.p.z, 0.3 + P.r * 0.22, 0.9 + P.r * 0.85 * k, 0.35 + 0.55 * k, P.i * 0.37, P.v.x, P.v.y, P.v.z);
      }
  });
}
