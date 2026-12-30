/* The bodies of ONE and of ASURA, and their capes. Own designs.
   Hd (hard.js) is made for struts and boxes. A body is round: so here every part first is a skin (By.loft: cross sections one above the other, smoothly joined), and the armour is
   cut out of that same skin (By.shell), lifted off it, with thickness, rounded edges and a rim of another metal. That is why the plates lie on the body as if they were made for it.
   The joints sit where those of Zero sit: every pose and every move fits all of them */
const By = { q: 1 };
{
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
    TAU = Math.PI * 2,
    sup = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e),
    ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
    add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    nrm = (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

  /* rows: [y, half width, depth in front, depth behind, middle x, middle z, squareness 1 round .. 0.6 square]. u: 0 in front (-z), .25 at +x, .5 behind. v: 0 first row, 1 last */
  const loft = (By.loft = (T, bump) => {
    const n = T.length - 1,
      R = (v, k, df) => {
        const x = Math.min(0.99999, Math.max(0, v)) * n,
          i = x | 0,
          f = (j) => T[Math.min(n, Math.max(0, j))][k] ?? df;
        return cr(f(i - 1), f(i), f(i + 1), f(i + 2), x - i);
      };
    const S = (u, v) => {
      const t = u * TAU,
        s = Math.sin(t),
        c = Math.cos(t),
        e = R(v, 6, 1),
        b = bump ? bump(((u % 1) + 1) % 1, v) : 0,
        rx = R(v, 1, 0) + b,
        rz = (c > 0 ? R(v, 2, 0) : R(v, 3, 0)) + b;
      return [R(v, 4, 0) + rx * sup(s, e), R(v, 0, 0), R(v, 5, 0) - rz * sup(c, e)];
    };
    S.mid = (v) => [R(v, 4, 0), R(v, 0, 0), R(v, 5, 0)];
    return S;
  });
  /* a tapering limb or horn along a bent line. w, t: half width and half thickness at v; up: where the width points */
  By.horn = (P, w, t, up = [1, 0, 0]) => {
    const n = P.length - 1,
      at = (v) => {
        const x = Math.min(0.99999, Math.max(0, v)) * n,
          i = x | 0,
          f = (j, k) => P[Math.min(n, Math.max(0, j))][k];
        return [0, 1, 2].map((k) => cr(f(i - 1, k), f(i, k), f(i + 1, k), f(i + 2, k), x - i));
      };
    const S = (u, v) => {
      const p = at(v),
        d = nrm(sub(at(Math.min(1, v + 0.01)), at(Math.max(0, v - 0.01)))),
        x = nrm(sub(up, [0, 1, 2].map((k) => d[k] * dot(up, d)))),
        y = crs(d, x),
        a = u * TAU;
      return add(add(p, x, Math.cos(a) * w(v)), y, Math.sin(a) * t(v));
    };
    S.mid = at;
    return S;
  };
  const norm = (S, u, v) => {
    const e = 0.004,
      a = sub(S(u + e, v), S(u - e, v)),
      b = sub(S(u, Math.min(1, v + e)), S(u, Math.max(0, v - e))),
      n = nrm(crs(a, b)),
      p = S(u, v);
    return dot(n, sub(p, S.mid(v))) < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  /* a field of points with their normals becomes triangles that look outwards. mt(i, j): which stuff a cell is made of */
  const weave = (h, P, N, mt) => {
    const J = P.length,
      I = P[0].length,
      id = new Map();
    const at = (i, j, m) => {
      const k = `${i},${j},${m}`;
      let o = id.get(k);
      if (o === undefined) h.mat(m), id.set(k, (o = h.v(P[j][i], N[j][i], i / I, j / J)));
      return o;
    };
    for (let j = 0; j < J - 1; j++)
      for (let i = 0; i < I - 1; i++) {
        const m = mt(i, j),
          q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
          n = crs(sub(q[2], q[0]), sub(q[3], q[1])),
          f = dot(n, add(N[j][i], N[j + 1][i + 1])) > 0,
          a = at(i, j, m),
          b = at(i + 1, j, m),
          c = at(i + 1, j + 1, m),
          d = at(i, j + 1, m);
        f ? h.q(a, b, c, d) : h.q(a, d, c, b);
      }
  };
  /* the whole skin, closed at both ends */
  const skin = (By.skin = (h, S, m, nu = 28, nv = 14, cap = 3) => {
    if (By.q < 1) (nu = Math.max(5, Math.round(nu * By.q))), (nv = Math.max(2, Math.round(nv * By.q)));
    const P = [],
      N = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv,
        p = [],
        n = [];
      for (let i = 0; i <= nu; i++) p.push(S(i / nu, v)), n.push(norm(S, i / nu, v));
      P.push(p);
      N.push(n);
    }
    weave(h, P, N, () => m);
    h.mat(m);
    for (const e of [0, 1]) {
      if (!(cap & (1 << e))) continue;
      const r = P[e ? nv : 0],
        c = S.mid(e),
        d = nrm(sub(c, S.mid(e ? 0.96 : 0.04))),
        o = h.v(c, d),
        q = r.map((x) => h.v(x, d));
      for (let i = 0; i < nu; i++) {
        const n = crs(sub(r[i], c), sub(r[i + 1], c));
        dot(n, d) > 0 ? h.t(o, q[i], q[i + 1]) : h.t(o, q[i + 1], q[i]);
      }
    }
    return h;
  });
  /* a plate of armour cut out of a skin.
     o: u, v [from, to]; map(s, t) -> [u, v] for other outlines; off: how far it stands off, th: how thick, bv: width of the rounded edge (m), rim: width of the border and rm its stuff,
     up(s, t): what rises on it */
  const shell = (By.shell = (h, S, m, o) => {
    const { off = 0.006, th = 0.012, bv = 0.008, rm = m } = o,
      rim = By.q < 1 ? 0 : o.rim || 0,
      nu = Math.ceil((o.nu || 10) * By.q),
      nv = Math.ceil((o.nv || 8) * By.q),
      u = o.u || [0, 1],
      v = o.v || [0, 1],
      map = o.map || ((s, t) => [u[0] + (u[1] - u[0]) * s, v[0] + (v[1] - v[0]) * t]),
      A = S(...map(0, 0.5)),
      B = S(...map(0.5, 0.5)),
      C = S(...map(1, 0.5)),
      wu = Math.hypot(...sub(B, A)) + Math.hypot(...sub(C, B)) || 0.1,
      wv = Math.hypot(...sub(S(...map(0.5, 1)), S(...map(0.5, 0)))) || 0.1,
      grid = (w, n) => {
        const b = Math.min(0.22, bv / w),
          r = Math.min(0.34, (bv + rim) / w),
          g = By.q < 1 ? [0, b] : o.lo ? [0, b * 0.3, b] : [0, b * 0.12, b * 0.45, b];
        if (rim) g.push(r, r + 0.35 * b);
        const e = g.at(-1),
          k = Math.max(2, n);
        for (let i = 1; i < k; i++) g.push(e + ((1 - 2 * e) * i) / k);
        const l = By.q < 1 ? [1, 1 - b] : o.lo ? [1, 1 - b * 0.3, 1 - b] : [1, 1 - b * 0.12, 1 - b * 0.45, 1 - b];
        if (rim) l.push(1 - r, 1 - r - 0.35 * b);
        return [...g, ...l.reverse()];
      },
      gu = grid(wu, nu),
      gv = grid(wv, nv),
      hgt = (s, t) => {
        const d = Math.min(Math.min(s, 1 - s) * wu, Math.min(t, 1 - t) * wv),
          k = d < bv ? Math.sqrt(Math.max(0, 1 - (1 - d / bv) ** 2)) : 1,
          q = rim && d > bv + rim ? 1 - 0.3 * Math.min(1, (d - bv - rim) / (0.35 * bv)) : 1;
        return th * k * q + (o.up ? o.up(s, t) * ss(0, bv * 2 + rim, d) : 0);
      },
      P = [],
      N = [];
    for (const t of gv) {
      const p = [];
      for (const s of gu) {
        const [a, b] = map(s, t);
        p.push(add(S(a, b), norm(S, a, b), off + hgt(s, t)));
      }
      P.push(p);
    }
    const I = gu.length,
      J = gv.length;
    for (let j = 0; j < J; j++) {
      const n = [];
      for (let i = 0; i < I; i++) {
        const a = sub(P[j][Math.min(I - 1, i + 1)], P[j][Math.max(0, i - 1)]),
          b = sub(P[Math.min(J - 1, j + 1)][i], P[Math.max(0, j - 1)][i]);
        let q = nrm(crs(a, b));
        const [x, y] = map(gu[i], gv[j]);
        if (dot(q, norm(S, x, y)) < 0) q = [-q[0], -q[1], -q[2]];
        n.push(q);
      }
      N.push(n);
    }
    const e = rim ? (o.lo ? 3 : 4) : 0;
    weave(h, P, N, (i, j) => (e && (i < e || j < e || i >= I - 1 - e || j >= J - 1 - e) ? rm : m));
    /* its edge goes down to the body all round */
    const R = [];
    for (let i = 0; i < I; i++) R.push([0, i]);
    for (let j = 1; j < J; j++) R.push([j, I - 1]);
    for (let i = I - 2; i >= 0; i--) R.push([J - 1, i]);
    for (let j = J - 2; j >= 0; j--) R.push([j, 0]);
    h.mat(rm);
    const mid = P[J >> 1][I >> 1];
    for (let k = 0; k < R.length - 1; k++) {
      const [j0, i0] = R[k],
        [j1, i1] = R[k + 1],
        a = P[j0][i0],
        b = P[j1][i1],
        na = norm(S, ...map(gu[i0], gv[j0])),
        nb = norm(S, ...map(gu[i1], gv[j1])),
        c = add(b, nb, -off - 0.004),
        d = add(a, na, -off - 0.004);
      let n = nrm(crs(sub(b, a), sub(d, a)));
      if (dot(n, sub(a, mid)) < 0) n = [-n[0], -n[1], -n[2]];
      const q = [a, b, c, d].map((x) => h.v(x, n));
      dot(crs(sub(b, a), sub(c, a)), n) > 0 ? h.q(...q) : h.q(q[0], q[3], q[2], q[1]);
    }
    return h;
  });
  const mirror = (S, s) => {
    const o = (u, v) => {
      const p = S(u, v);
      return [p[0] * s, p[1], p[2]];
    };
    o.mid = (v) => {
      const p = S.mid(v);
      return [p[0] * s, p[1], p[2]];
    };
    return o;
  };

  /* a frame of ten joints, the same for both */
  const frame = (C) => {
    const M = {},
      g = new THREE.Group(),
      mat = Hd.mat(),
      HOT = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 2.2, 0.5) }),
      CORE = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 5, 8) });
    const part = (name, parent, p, fn) => {
      const o = new THREE.Group();
      o.position.set(...p);
      (parent || g).add(o);
      const h = new Hd.Hard();
      fn(h);
      const m = new THREE.Mesh(h.geo(false), mat);
      m.castShadow = m.receiveShadow = true;
      m.userData.fz = 1;
      m.frustumCulled = false;
      o.add(m);
      M[name] = o;
      return o;
    };
    /* what shines: cut out of a skin as well */
    const lit = (o, S, q, k = HOT) => {
      const h = new Hd.Hard();
      shell(h, S, [1, 1, 1, 0.5, 0], { bv: 0.003, th: 0.004, ...q });
      const x = h.geo(false),
        m = new THREE.Mesh(x, k);
      x.deleteAttribute('color');
      m.frustumCulled = false;
      m.userData.fz = 1;
      o.add(m);
      return m;
    };
    g.visible = false;
    G.scene.add(g);
    return { M, g, HOT, CORE, part, lit, out: { g, M, HOT, CORE, now: {} } };
  };
  /* a hand, half open: four fingers of three links, a thumb. s: side, k: how big, c: how far closed */
  const hand = (h, s, k, c, SU, PL, ED) => {
    const y0 = -0.262;
    skin(h, loft([[y0 + 0.02, 0.022 * k, 0.03 * k, 0.03 * k, 0, 0], [y0 - 0.02, 0.022 * k, 0.041 * k, 0.038 * k, 0, 0, 0.8], [y0 - 0.055 * k, 0.02 * k, 0.043 * k, 0.04 * k, 0, 0, 0.75], [y0 - 0.082 * k, 0.015 * k, 0.04 * k, 0.038 * k, 0, 0, 0.75]]), SU, 16, 6);
    const B = loft([[y0 - 0.0, 0.023 * k, 0.04 * k, 0.036 * k, 0, 0, 0.8], [y0 - 0.04 * k, 0.022 * k, 0.043 * k, 0.04 * k, 0, 0, 0.75], [y0 - 0.076 * k, 0.017 * k, 0.041 * k, 0.038 * k, 0, 0, 0.75]]);
    shell(h, mirror(B, s), PL, { u: [0.08, 0.42], v: [0.05, 0.98], off: 0.001, th: 0.006, bv: 0.004, rim: 0.004, rm: ED, nu: 6, nv: 4 });
    for (let i = 0; i < 4; i++) {
      const z = (-0.03 + i * 0.0202) * k,
        l = [0.92, 1.04, 1, 0.82][i] * k;
      let p = [0, y0 - 0.078 * k, z],
        a = 0.25 + c * 0.5;
      for (let j = 0; j < 3; j++) {
        const L = [0.034, 0.026, 0.024][j] * l,
          d = [-s * Math.sin(a), -Math.cos(a), 0.05 * (i - 1.5)],
          q = add(p, d, L),
          r = [0.0098, 0.0088, 0.0076][j] * k;
        skin(h, By.horn([p, add(p, d, L * 0.5), q], (v) => r * (1 - 0.12 * v), () => r, [0, 0, 1]), SU, 8, 2);
        shell(h, By.horn([p, add(p, d, L * 0.5), q], (v) => r * 1.05, () => r * 1.05, [0, 0, 1]), j === 2 ? ED : PL, { u: s > 0 ? [0.05, 0.45] : [0.55, 0.95], v: [0.06, j === 2 ? 1 : 0.92], off: 0, th: 0.003, bv: 0.002, nu: 3, nv: 2, lo: 1 });
        p = q;
        a += 0.35 + c * 0.55;
      }
    }
    let p = [-s * 0.008 * k, y0 - 0.02 * k, -0.036 * k],
      d = nrm([-s * 0.45, -0.75, -0.6]);
    for (let j = 0; j < 2; j++) {
      const q = add(p, d, 0.036 * k);
      skin(h, By.horn([p, add(p, d, 0.018 * k), q], (v) => 0.011 * k * (1 - 0.2 * v - 0.1 * j), (v) => 0.011 * k * (1 - 0.2 * v - 0.1 * j), [0, 0, 1]), j ? PL : SU, 8, 2);
      p = q;
      d = nrm([-s * 0.75, -0.75, -0.2]);
    }
  };

  By.I = { loft, skin, shell, horn: By.horn, frame, mirror, hand };

  /* a cape never comes round in front of the body it hangs on. Before the plane of his back only the two sides are free, and there only a little.
     P: the cloth (measure of a man, from his hips), k from..to. The more he lies flat, the less it counts: then his back is above, and the cloth lies on it */
  const bc = V3();
  By.back = (P, O, from, to, M, hip, sc) => {
    const e = M.tor.matrixWorld.elements,
      l = Math.hypot(e[8], e[10]) || 1,
      n = Math.hypot(e[8], e[9], e[10]) || 1,
      wt = ss(0.35, 0.8, l / n);
    if (wt < 0.01) return;
    const X = e[8] / l,
      Z = e[10] / l;
    bc.setFromMatrixPosition(M.tor.matrixWorld).sub(hip).divideScalar(sc);
    const c0 = bc.x * X + bc.z * Z;
    for (let k = from; k < to; k += 3) {
      const d = P[k] * X + P[k + 2] * Z - c0,
        sd = Math.abs((P[k] - bc.x) * Z - (P[k + 2] - bc.z) * X),
        lim = 0.07 - 0.42 * ss(0.26, 0.75, sd);
      if (d >= lim) continue;
      const q = (lim - d) * 0.5 * wt;
      P[k] += X * q;
      P[k + 2] += Z * q;
      /* pushed, not thrown */
      O[k] += X * q * 0.8;
      O[k + 2] += Z * q * 0.8;
    }
  };

  /* flying backwards his own body keeps the wind off the cape: without this it was pressed into a bundle at his shoulder */
  By.lee = (w, M) => {
    const e = M.tor.matrixWorld.elements,
      l = Math.hypot(e[8], e[10]) || 1,
      n = Math.hypot(e[8], e[9], e[10]) || 1,
      q = Math.max(0, -(w.x * e[8] + w.z * e[10]) / l) * 0.82 * ss(0.35, 0.8, l / n);
    w.x += (e[8] / l) * q;
    w.z += (e[10] / l) * q;
  };

  /* ================= capes =================
     the same cloth as Zero's (hero.js), but it hangs on whoever is given to it. It is worked out in the measure of a man; sc: how much bigger the wearer is, sl: how much slower his time goes
     (cloth as big as a house swings slowly). o: M joints, at() where his hips are, vel() how he flies, an: [half width, height, depth, bow] of the seam, w: [width above, below], len, col */
  By.cape = (o) => {
    const U = o.U || 13,
      V = o.V || 22,
      n = U * V,
      LN = o.len,
      { M, sc, sl } = o,
      [sw, sy, sz, sb] = o.an,
      P = new Float64Array(n * 3),
      O = new Float64Array(n * 3),
      a = V3(),
      b = V3(),
      id = (i, j) => j * U + i,
      L = [],
      I = [],
      uv = new Float32Array(n * 2),
      rest = (i, j, out) => {
        const u = i / (U - 1) - 0.5,
          v = j / (V - 1);
        return out.set(u * (o.w[0] + (o.w[1] - o.w[0]) * v ** 0.75), -v * LN * (1 - 0.07 * v * Math.cos(u * 9)), 0);
      };
    for (let j = 0; j < V; j++)
      for (let i = 0; i < U; i++) {
        uv[id(i, j) * 2] = i / (U - 1);
        uv[id(i, j) * 2 + 1] = j / (V - 1);
        const link = (i2, j2, k) => {
          if (i2 < 0 || i2 >= U || j2 >= V) return;
          L.push([id(i, j) * 3, id(i2, j2) * 3, rest(i, j, a).distanceTo(rest(i2, j2, b)), k]);
        };
        link(i + 1, j, 1), link(i, j + 1, 1), link(i + 1, j + 1, 0.5), link(i - 1, j + 1, 0.5), link(i + 2, j, 0.14), link(i, j + 2, 0.14);
        if (i < U - 1 && j < V - 1) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
      }
    /* threads between two points of the collar never move: they are left out. How much each end gives is worked out once, not in every pass */
    for (let q = L.length; q--;) if (L[q][0] < U * 3 && L[q][1] < U * 3) L.splice(q, 1);
    const nl = L.length,
      EA = Float64Array.from(L, (q) => (q[0] < U * 3 ? 0 : q[1] < U * 3 ? q[3] : q[3] / 2)),
      EB = Float64Array.from(L, (q) => (q[1] < U * 3 ? 0 : q[0] < U * 3 ? q[3] : q[3] / 2)),
      LA = Int32Array.from(L, (q) => q[0]),
      LB = Int32Array.from(L, (q) => q[1]),
      L0 = Float64Array.from(L, (q) => q[2]),
      LK = Float64Array.from(L, (q) => q[3]),
      geo = new THREE.BufferGeometry(),
      pa = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
      na = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    pa.setUsage(THREE.DynamicDrawUsage);
    na.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pa);
    geo.setAttribute('normal', na);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(I);
    const mt = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide, color: 0xffffff }),
      c3 = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`;
    mt.onBeforeCompile = (s) => {
      s.vertexShader = 'varying vec2 vCu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu=uv;');
      /* outside, inside, two lines of border, a row of signs above the hem; the hem itself is torn into strips */
      s.fragmentShader =
        'varying vec2 vCu;float cH(float x){return fract(sin(x*127.1)*43758.5453);}\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
{float x=vCu.x,y=vCu.y,q=x*${o.strips.toFixed(1)},c=floor(q),f=fract(q);float cut=${(1 - o.torn).toFixed(3)}+${o.torn.toFixed(3)}*(.35+.65*cH(c+3.))*(1.-pow(abs(f*2.-1.),1.6)*(.5+.5*cH(c+9.)))+.012*sin(x*210.)*step(.8,y);if(y>cut)discard;
float sl=smoothstep(${(1 - o.torn * 2.2).toFixed(3)},1.,y);if(abs(f-.5)>.5-.045*sl*step(.45,cH(c+21.)+.2))discard;
float we=mix(.5+.5*sin(x*1100.)*sin(y*1900.),.62,smoothstep(.2,.9,fwidth(y)*1900.*.3)),e=min(x,1.-x);float bd=smoothstep(.046,.042,e)*step(.012,e),b2=smoothstep(.066,.063,e)*step(.055,e);
float hy=${o.band.toFixed(3)};float h1=step(hy,y)*step(y,hy+.007)+step(hy+.075,y)*step(y,hy+.082);
vec2 g=vec2(fract(x*${o.signs.toFixed(1)})-.5,(y-hy-.0385)/.0345);float r=abs(g.x)*2.+abs(g.y);float sg=step(abs(g.y),1.)*(step(r,.92)-step(r,.62)+step(r,.32));
vec3 ou=${c3(o.col[0])},nn=${c3(o.col[1])},ed=${c3(o.col[2])};float m=clamp(max(max(bd,b2),max(h1,sg)),0.,1.);
vec3 k=gl_FrontFacing?mix(ou,ed,m):mix(nn,nn*.35,max(bd,h1));k*=(.74+.46*we)*(1.-.35*smoothstep(${(o.band + 0.09).toFixed(3)},1.,y));diffuseColor.rgb=k;vMe=gl_FrontFacing?m*${o.gold.toFixed(2)}:0.;}`,
          )
          .replace('void main() {', 'float vMe=0.;\nvoid main() {')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(gl_FrontFacing?.74:.55,.32,vMe);')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vMe;');
    };
    mt.customProgramCacheKey = () => 'cape' + o.name;
    const m = new THREE.Mesh(geo, mt);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.fz = 1;
    m.visible = false;
    m.scale.setScalar(sc);
    G.scene.add(m);
    const A = Array.from({ length: U }, () => V3()),
      BL = o.balls,
      QB = new Float64Array(BL.length * 4),
      w = V3(),
      v0 = V3(),
      ac = V3(),
      wv = V3(),
      C = { m, P };
    const anchors = () => {
      M.tor.updateWorldMatrix(true, true);
      const p = o.at();
      for (let i = 0; i < U; i++) {
        const u = (i / (U - 1)) * 2 - 1;
        A[i].set(u * sw, sy - Math.abs(u) ** 1.5 * (o.drop ?? 0.03), sz - sb * u * u).applyMatrix4(M.tor.matrixWorld).sub(p).divideScalar(sc);
      }
      BL.forEach(([k, x, y, z, R], i) => {
        b.set(x, y, z).applyMatrix4(M[k].matrixWorld).sub(p).divideScalar(sc).toArray(QB, i * 4);
        QB[i * 4 + 3] = R;
      });
    };
    C.reset = () => {
      anchors();
      const c = V3(0, 0, 1).transformDirection(M.tor.matrixWorld);
      for (let j = 0; j < V; j++)
        for (let i = 0; i < U; i++) {
          rest(i, j, a);
          const k = id(i, j) * 3;
          P[k] = O[k] = A[i].x + c.x * 0.05 * j / V;
          P[k + 1] = O[k + 1] = A[i].y + a.y;
          P[k + 2] = O[k + 2] = A[i].z + c.z * 0.05 * j / V;
        }
      v0.copy(o.vel()).multiplyScalar(sl / sc);
    };
    const SI = new Float64Array(U);
    let half = 0;
    C.step = (dt0) => {
      if (!(dt0 > 0)) return;
      /* far from the eye every second picture is enough for cloth: between them it simply goes with him */
      if (half) (dt0 += half), (half = 0);
      else if (G.cam && G.cam.position.distanceTo(o.at()) > 34 * sc) return void (half = dt0);
      const dt = Math.min(dt0, 0.05) / sl;
      anchors();
      const N = Math.max(1, Math.min(G.rdt > 0.022 ? 2 : 3, Math.ceil(dt * 110))),
        h = dt / N,
        U3 = U * 3;
      wv.copy(o.vel()).multiplyScalar(sl / sc);
      w.copy(wv).multiplyScalar(-1);
      w.x += (-3 + (Fx.wx || 0) * 0.3) * 0.8;
      w.z += (-2 + (Fx.wz || 0) * 0.3) * 0.8;
      const l = w.length(),
        k0 = l > 1 ? (Math.min(l, 24) + 9 * Math.log(1 + Math.max(0, l - 24) / 40)) / l : 1;
      w.multiplyScalar(k0);
      By.lee(w, M);
      const wl = w.length();
      ac.copy(v0).sub(wv).multiplyScalar(1 / dt);
      if (ac.length() > 60) ac.setLength(60);
      v0.copy(wv);
      for (let q = 0; q < N; q++) {
        const T = (G.t + q * h * sl) / sl,
          dr = Math.exp(-h * 1.5),
          NA = na.array;
        for (let i = 0; i < U; i++) SI[i] = Math.sin(i * 0.9 + T * 2.3);
        for (let j = 1; j < V; j++)
          for (let i = 0; i < U; i++) {
            const k = id(i, j) * 3,
              t = j / V,
              f = Math.sin(T * (5 + wl * 0.75) - j * 0.62 + SI[i]) * (0.18 + 0.34 * t),
              g2 = Math.sin(T * (3.1 + wl * 0.4) + i * 1.1 - j * 0.4) * 0.24,
              nx = NA[k],
              ny = NA[k + 1],
              nz = NA[k + 2],
              X = P[k],
              Y = P[k + 1],
              Z = P[k + 2],
              dx = X - O[k],
              dy = Y - O[k + 1],
              dz = Z - O[k + 2],
              rx = w.x - dx / h,
              ry = w.y - dy / h,
              rz = w.z - dz / h,
              e = 4.2 * (rx * nx + ry * ny + rz * nz + wl * (f + g2 * 0.6)),
              tg = 0.9;
            P[k] += dx * dr + (nx * e + rx * tg + ac.x * 0.35) * h * h;
            P[k + 1] += dy * dr + (ny * e + ry * tg - 9.81 + ac.y * 0.35) * h * h;
            P[k + 2] += dz * dr + (nz * e + rz * tg + ac.z * 0.35) * h * h;
            O[k] = X;
            O[k + 1] = Y;
            O[k + 2] = Z;
          }
        for (let i = 0; i < U; i++) A[i].toArray(P, i * 3), A[i].toArray(O, i * 3);
        for (let it = 0; it < 6; it++) {
          for (let q = 0; q < nl; q++) {
            const x = LA[q],
              y = LB[q],
              dx = P[y] - P[x],
              dy = P[y + 1] - P[x + 1],
              dz = P[y + 2] - P[x + 2],
              l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
              e = (l - L0[q]) / l,
              ea = e * EA[q],
              eb = e * EB[q];
            P[x] += dx * ea;
            P[x + 1] += dy * ea;
            P[x + 2] += dz * ea;
            P[y] -= dx * eb;
            P[y + 1] -= dy * eb;
            P[y + 2] -= dz * eb;
          }
          if (it % 3 !== 2) continue;
          for (let k = U3; k < n * 3; k += 3)
            for (let s = 0; s < QB.length; s += 4) {
              const dx = P[k] - QB[s],
                dy = P[k + 1] - QB[s + 1],
                dz = P[k + 2] - QB[s + 2],
                R = QB[s + 3],
                d2 = dx * dx + dy * dy + dz * dz;
              if (d2 >= R * R || d2 < 1e-9) continue;
              const e = R / Math.sqrt(d2);
              P[k] = QB[s] + dx * e;
              P[k + 1] = QB[s + 1] + dy * e;
              P[k + 2] = QB[s + 2] + dz * e;
            }
          By.back(P, O, U3, n * 3, M, o.at(), sc);
        }
        const z = P[(n - 1) * 3];
        if (!isFinite(z) || Math.abs(z) > 8) return C.reset();
      }
      const NA = na.array;
      NA.fill(0);
      for (let t = 0; t < I.length; t += 3) {
        const x = I[t] * 3,
          y = I[t + 1] * 3,
          z = I[t + 2] * 3,
          ax = P[y] - P[x],
          ay = P[y + 1] - P[x + 1],
          az = P[y + 2] - P[x + 2],
          bx = P[z] - P[x],
          by = P[z + 1] - P[x + 1],
          bz = P[z + 2] - P[x + 2],
          X = ay * bz - az * by,
          Y = az * bx - ax * bz,
          Z = ax * by - ay * bx;
        for (const q of [x, y, z]) (NA[q] += X), (NA[q + 1] += Y), (NA[q + 2] += Z);
      }
      for (let i = 0; i < n * 3; i += 3) {
        const l = Math.sqrt(NA[i] * NA[i] + NA[i + 1] * NA[i + 1] + NA[i + 2] * NA[i + 2]) || 1;
        NA[i] /= l;
        NA[i + 1] /= l;
        NA[i + 2] /= l;
      }
      pa.array.set(P);
      pa.needsUpdate = na.needsUpdate = true;
    };
    C.set = () => m.position.copy(o.at());
    return C;
  };
  const LEGS = (k) => [['thR', 0, -0.14, 0, 0.115 * k], ['thR', 0, -0.32, 0, 0.1 * k], ['thL', 0, -0.14, 0, 0.115 * k], ['thL', 0, -0.32, 0, 0.1 * k], ['shR', 0, -0.12, 0, 0.095 * k], ['shR', 0, -0.3, 0, 0.085 * k], ['shL', 0, -0.12, 0, 0.095 * k], ['shL', 0, -0.3, 0, 0.085 * k]];
  By.WEAR = {
    /* long and white, blood red inside, a thin golden border */
    one: { name: 'one', len: 1.62, w: [0.44, 1.2], an: [0.215, 0.5, 0.155, 0.075], drop: 0.02, strips: 11, torn: 0.13, band: 0.79, signs: 26, gold: 0.9, col: [[0.6, 0.585, 0.555], [0.3, 0.012, 0.018], [0.46, 0.32, 0.13]], balls: [['tor', 0, 0.36, 0.03, 0.2], ['tor', 0, 0.16, 0, 0.17], ['pel', 0, 0.02, 0.01, 0.2], ['pel', 0, -0.14, 0.02, 0.215], ...LEGS(1.02)] },
    /* a heavy banner of dark red with gold */
    asura: { name: 'asura', len: 1.5, w: [0.6, 1.36], an: [0.3, 0.49, 0.2, 0.09], drop: 0.02, strips: 9, torn: 0.16, band: 0.74, signs: 17, gold: 1, col: [[0.16, 0.012, 0.012], [0.045, 0.03, 0.026], [0.52, 0.33, 0.1]], balls: [['tor', 0, 0.36, 0.02, 0.25], ['tor', 0, 0.16, 0, 0.21], ['pel', 0, 0.02, 0.01, 0.24], ['pel', 0, -0.16, 0.02, 0.265], ...LEGS(1.35)] },
  };

  /* ================= ZERO =================
     the same dummy as ever: black suit, yellow head, the four-part mark, one half mended in steel. But made like ONE: every plate cut out of the skin it lies on.
     Where ONE is horns and wings, he is round, broad and smooth: domes on the shoulders, a ring for a heart, nothing that stands out but the low crest on his head */
  By.zero = (C) => {
    const F = frame(C),
      { M, part, lit, HOT, CORE } = F,
      SU = [0.017, 0.018, 0.021, 0.52, 0.3],
      RU = [0.03, 0.031, 0.034, 0.62, 0.25],
      PL = [0.1, 0.106, 0.118, 0.27, 0.8],
      P2 = [0.045, 0.047, 0.054, 0.33, 0.7],
      ST = [0.42, 0.43, 0.45, 0.26, 1],
      YE = [0.63, 0.4, 0.028, 0.34, 0.03],
      BK = [0.012, 0.012, 0.013, 0.4, 0.1];
    /* a round thing on a skin. u, v its middle, ru, rv its radii, a0..a1 which part of the turn, r0 where it begins */
    const disc = (h, S, m, u, v, ru, rv, o = {}) => {
      const { a0 = 0, a1 = 1, r0 = 0.02 } = o;
      shell(h, S, m, { nu: Math.max(5, Math.round(26 * (a1 - a0))), nv: 3, ...o, map: (a, b) => {
        const t = (a0 + (a1 - a0) * a) * TAU,
          r = r0 + (1 - r0) * b;
        return [u + Math.cos(t) * ru * r, v + Math.sin(t) * rv * r];
      } });
    };
    /* the mark that every dummy wears */
    const mark = (h, S, u, v, ru, rv, off) => {
      disc(h, S, ST, u, v, ru * 1.2, rv * 1.2, { r0: 0.8, off, th: 0.006, bv: 0.002, nu: 28, nv: 1 });
      for (let i = 0; i < 4; i++) disc(h, S, i & 1 ? BK : YE, u, v, ru, rv, { a0: i / 4 + 0.004, a1: (i + 1) / 4 - 0.004, off, th: 0.003, bv: 0.0012, nu: 7, nv: 3 });
    };
    const pel = part('pel', null, [0, 0, 0], (h) => {
      const H = loft([[0.15, 0.127, 0.1, 0.098, 0, 0], [0.09, 0.142, 0.107, 0.112, 0, 0], [0.02, 0.16, 0.115, 0.136, 0, 0.004], [-0.05, 0.15, 0.104, 0.132, 0, 0.006], [-0.11, 0.09, 0.076, 0.092, 0, 0], [-0.15, 0.032, 0.038, 0.042, 0, 0]]);
      skin(h, H, SU, 34, 14);
      /* belt, clasp */
      shell(h, H, P2, { u: [0.5, 1.5], v: [0.08, 0.23], off: 0.004, th: 0.011, bv: 0.006, rim: 0.004, rm: ST, nu: 40, nv: 2 });
      shell(h, H, YE, { map: (a, b) => [(a - 0.5) * 0.085, 0.095 + 0.12 * b], off: 0.014, th: 0.008, bv: 0.005, rim: 0.004, rm: ST, nu: 6, nv: 4 });
      for (const s of [1, -1]) {
        const Z = mirror(H, s);
        for (let i = 0; i < 2; i++) shell(h, Z, RU, { map: (a, b) => [0.13 + i * 0.1 + 0.07 * a, 0.06 + 0.19 * b], off: 0.012, th: 0.013, bv: 0.007, nu: 4, nv: 4 });
        /* the groin: plates that run down to the inside of the leg */
        shell(h, Z, PL, { map: (a, b) => [0.018 + (0.15 - 0.1 * b) * a, 0.27 + 0.42 * b + 0.07 * a * (1 - b)], off: 0.004, th: 0.01, bv: 0.007, rim: 0.004, rm: ST, nu: 8, nv: 7 });
        /* hips: two short plates, one over the other */
        const K = mirror(loft([[0.1, 0.152, 0.122, 0.126, 0, 0], [0.03, 0.178, 0.136, 0.148, 0, 0.002], [-0.05, 0.192, 0.146, 0.16, 0, 0.004], [-0.14, 0.194, 0.148, 0.162, 0, 0.005]]), s);
        shell(h, K, P2, { map: (a, b) => [0.16 + 0.22 * a, 0.12 + (0.86 - 0.3 * Math.abs(a - 0.5)) * b], off: 0.0, th: 0.01, bv: 0.007, rim: 0.004, rm: ST, nu: 9, nv: 8 });
        shell(h, K, PL, { map: (a, b) => [0.18 + 0.17 * a, 0.04 + (0.62 - 0.36 * Math.abs(a - 0.5)) * b], off: 0.012, th: 0.012, bv: 0.009, rim: 0.004, rm: YE, nu: 9, nv: 7, up: (a, b) => 0.005 * Math.sin(Math.PI * a) });
        /* behind */
        shell(h, Z, PL, { map: (a, b) => [0.34 + 0.145 * a, 0.27 + 0.4 * b - 0.05 * a], off: 0.004, th: 0.01, bv: 0.008, rim: 0.004, rm: ST, nu: 8, nv: 6 });
      }
    });
    const T = loft(
      [[-0.03, 0.123, 0.096, 0.098, 0, 0], [0.05, 0.122, 0.098, 0.097, 0, -0.003], [0.13, 0.135, 0.107, 0.103, 0, -0.006], [0.22, 0.162, 0.124, 0.12, 0, -0.006], [0.31, 0.187, 0.142, 0.137, 0, -0.004, 0.93], [0.39, 0.196, 0.145, 0.142, 0, 0.0, 0.9], [0.455, 0.178, 0.118, 0.128, 0, 0.006, 0.94], [0.505, 0.12, 0.082, 0.094, 0, 0.012], [0.545, 0.064, 0.058, 0.062, 0, 0.014]],
      (u, v) => {
        const f = Math.min(u, 1 - u),
          lo = 1 - ss(0.34, 0.46, v);
        return -0.007 * Math.exp(-((f / 0.018) ** 2)) * lo - 0.0045 * lo * (1 - ss(0.1, 0.16, f)) * Math.max(0, Math.cos(v * 46)) ** 6 - 0.006 * Math.exp(-(((f - 0.5) / 0.03) ** 2)) + 0.006 * Math.exp(-(((f - 0.1) / 0.06) ** 2) - ((v - 0.68) / 0.1) ** 2);
      },
    );
    const tor = part('tor', pel, [0, 0.12, 0], (h) => {
      skin(h, T, SU, 42, 28);
      for (const s of [1, -1]) {
        const Z = mirror(T, s);
        /* belly: four pairs, closely one over the other */
        for (let i = 0; i < 4; i++) shell(h, Z, P2, { map: (a, b) => [0.01 + (0.112 - i * 0.003) * a, 0.1 + i * 0.086 + 0.076 * b + 0.02 * a * a], off: 0.002, th: 0.0095, bv: 0.007, nu: 7, nv: 4, up: (a, b) => 0.003 * Math.sin(Math.PI * a) });
        /* flank: two long plates that follow the ribs */
        for (let i = 0; i < 2; i++) shell(h, Z, PL, { map: (a, b) => [0.14 + 0.19 * a, 0.17 + i * 0.145 + 0.12 * b + 0.09 * a], off: 0.003, th: 0.01, bv: 0.008, rim: 0.004, rm: ST, nu: 9, nv: 5 });
        /* the breast: one smooth, full plate each side */
        shell(h, Z, PL, { map: (a, b) => [0.055 * (1 - ss(0.25, 0.75, b)) * (1 - a) + 0.014 + (0.225 - 0.04 * b) * a, 0.505 + 0.345 * b - (0.055 * Math.sin(a * 2.5) - 0.06 * a) * (1 - b)], off: 0.006, th: 0.017, bv: 0.015, rim: 0.005, rm: ST, nu: 16, nv: 13, up: (a, b) => 0.007 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b) });
        /* a yellow line that runs from the middle up over the shoulder */
        shell(h, Z, YE, { map: (a, b) => [0.066 + 0.085 * a, 0.762 + 0.05 * a + 0.02 * b], off: 0.0225, th: 0.004, bv: 0.002, nu: 9, nv: 1 });
        shell(h, Z, P2, { map: (a, b) => [0.03 + 0.2 * a, 0.437 + 0.06 * b - 0.05 * Math.sin(a * 2.5) + 0.06 * a], off: 0.004, th: 0.01, bv: 0.006, nu: 10, nv: 3 });
        /* the back */
        shell(h, Z, PL, { map: (a, b) => [0.32 + 0.155 * a, 0.5 + 0.36 * b - 0.11 * (1 - a) * (1 - b)], off: 0.005, th: 0.015, bv: 0.012, rim: 0.005, rm: ST, nu: 11, nv: 10, up: (a, b) => 0.007 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b) });
        for (let i = 0; i < 3; i++) shell(h, Z, P2, { map: (a, b) => [0.37 + 0.105 * a, 0.15 + i * 0.112 + 0.095 * b - 0.05 * (1 - a)], off: 0.002, th: 0.0095, bv: 0.007, nu: 6, nv: 4 });
        /* on top */
        shell(h, Z, P2, { map: (a, b) => [0.1 + 0.28 * a, 0.86 + 0.08 * b], off: 0.003, th: 0.01, bv: 0.007, rim: 0.004, rm: ST, nu: 10, nv: 3 });
      }
      for (let i = 0; i < 11; i++) shell(h, T, i & 1 ? RU : ST, { map: (a, b) => [0.5 + (a - 0.5) * 0.052, 0.06 + i * 0.073 + 0.06 * b], off: 0.004, th: 0.014, bv: 0.007, nu: 4, nv: 3 });
      /* a ring round the foot of the neck */
      shell(h, T, PL, { u: [0.5, 1.5], v: [0.905, 0.985], off: 0.003, th: 0.015, bv: 0.008, rim: 0.004, rm: YE, nu: 36, nv: 3 });
      /* the breastbone: one narrow plate from the heart to the belly */
      shell(h, T, PL, { map: (a, b) => [(a - 0.5) * (0.034 + 0.05 * b), 0.462 + 0.13 * b], off: 0.005, th: 0.012, bv: 0.007, rim: 0.004, rm: ST, nu: 5, nv: 6 });
      /* the ring round his heart */
      disc(h, T, ST, 0, 0.655, 0.056, 0.092, { r0: 0.72, off: 0.012, th: 0.015, bv: 0.005, nu: 34, nv: 2 });
      disc(h, T, BK, 0, 0.655, 0.042, 0.069, { r0: 0.6, off: 0.012, th: 0.007, bv: 0.002, nu: 34, nv: 1 });
      for (const i of [1, 3]) disc(h, T, YE, 0, 0.655, 0.0265, 0.0435, { r0: 0.12, a0: (i + 0.08) / 4, a1: (i + 0.92) / 4, off: 0.013, th: 0.005, bv: 0.0015, nu: 9, nv: 4 });
      for (let i = 0; i < 12; i++) disc(h, T, ST, 0, 0.655, 0.0395, 0.065, { r0: 0.8, a0: i / 12 + 0.02, a1: i / 12 + 0.055, off: 0.017, th: 0.004, bv: 0.0012, nu: 2, nv: 1 });
    });
    /* his heart is the mark as well: two quarters of it shine */
    for (const q of [0, 2]) lit(tor, T, { map: (a, b) => { const t = ((q + 0.08 + 0.84 * a) / 4) * TAU, r = 0.12 + 0.88 * b; return [Math.cos(t) * 0.0265 * r, 0.655 + Math.sin(t) * 0.0435 * r]; }, off: 0.014, th: 0.005, bv: 0.0015, nu: 9, nv: 4 }, CORE);
    for (const s of [1, -1]) {
      const Z = mirror(T, s);
      lit(tor, Z, { map: (a, b) => [0.05 + 0.15 * a, 0.488 + 0.007 * b - 0.053 * Math.sin(a * 2.5) + 0.06 * a], off: 0.0165, nu: 9, nv: 1 }, CORE);
      lit(tor, Z, { map: (a, b) => [0.462 + 0.006 * b, 0.55 + 0.27 * a], off: 0.012, nu: 6, nv: 1 }, CORE);
    }
    const SK = loft([[0.0, 0.05, 0.05, 0.05, 0, 0.0], [0.05, 0.05, 0.052, 0.05, 0, -0.004], [0.085, 0.056, 0.066, 0.064, 0, -0.008], [0.13, 0.073, 0.082, 0.09, 0, -0.004], [0.18, 0.085, 0.092, 0.104, 0, 0], [0.22, 0.084, 0.092, 0.104, 0, 0.003], [0.255, 0.069, 0.077, 0.088, 0, 0.006], [0.28, 0.04, 0.046, 0.052, 0, 0.008], [0.289, 0.006, 0.006, 0.008, 0, 0.009]]);
    /* the face of a dummy, but a good one: brow, straight nose, cheeks, a closed mouth, a firm chin */
    const gs = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
    const FA = loft([[0.034, 0.03, 0.082, 0.05, 0, -0.012], [0.056, 0.05, 0.094, 0.05, 0, -0.01], [0.09, 0.064, 0.098, 0.05, 0, -0.008], [0.13, 0.073, 0.101, 0.05, 0, -0.006], [0.165, 0.081, 0.1, 0.05, 0, -0.003], [0.195, 0.086, 0.1, 0.05, 0, 0], [0.225, 0.082, 0.094, 0.05, 0, 0.003], [0.255, 0.066, 0.076, 0.05, 0, 0.006], [0.276, 0.044, 0.05, 0.05, 0, 0.008]], (u, v) => {
      const f = Math.min(u, 1 - u);
      return (
        0.0135 * gs(f, 0, 0.017) * ss(0.3, 0.36, v) * (1 - ss(0.36, 0.6, v) * 0.72) * (1 - ss(0.6, 0.72, v)) +
        0.003 * gs(f, 0.026, 0.012) * gs(v, 0.345, 0.035) -
        0.0115 * gs(f, 0.078, 0.042) * gs(v, 0.535, 0.055) +
        0.0055 * gs(f, 0.07, 0.07) * gs(v, 0.645, 0.045) +
        0.0045 * gs(f, 0.115, 0.045) * gs(v, 0.42, 0.07) -
        0.005 * gs(f, 0.12, 0.035) * gs(v, 0.24, 0.09) +
        0.0055 * gs(f, 0, 0.055) * gs(v, 0.262, 0.022) +
        0.0052 * gs(f, 0, 0.045) * gs(v, 0.205, 0.022) -
        0.004 * gs(f, 0, 0.06) * gs(v, 0.234, 0.008) +
        0.006 * gs(f, 0, 0.05) * gs(v, 0.08, 0.06)
      );
    });
    const head = part('head', tor, [0, 0.55, 0.008], (h) => {
      skin(h, SK, BK, 32, 22);
      for (let i = 0; i < 4; i++) shell(h, SK, i & 1 ? ST : RU, { u: [0.5, 1.5], v: [0.0 + i * 0.036, 0.03 + i * 0.036], off: 0.001, th: 0.007, bv: 0.003, nu: 24, nv: 1 });
      /* the yellow: face, skull */
      shell(h, FA, YE, { map: (a, b) => [(a - 0.5) * 0.54, 0.02 + 0.96 * b], off: 0.002, th: 0.006, bv: 0.004, nu: 60, nv: 52 });
      for (const s of [1, -1]) {
        const Z = mirror(SK, s),
          Y = mirror(FA, s);
        shell(h, Z, YE, { map: (a, b) => [0.262 + 0.225 * a, 0.33 + 0.62 * b], off: 0.004, th: 0.008, bv: 0.004, nu: 12, nv: 14 });
        shell(h, Z, YE, { map: (a, b) => [0.03 + 0.225 * a, 0.86 + 0.09 * b], off: 0.006, th: 0.006, bv: 0.003, nu: 8, nv: 3 });
        /* a dark band over the eyes, drawn out to the temples */
        shell(h, Y, BK, { map: (a, b) => [0.018 + 0.21 * a, 0.535 + 0.05 * a + (b - 0.5) * (0.075 + 0.075 * Math.sin(Math.PI * Math.min(1, 0.1 + a * 0.75)))], off: 0.0075, th: 0.004, bv: 0.003, nu: 14, nv: 5 });
        /* the ears: a ring, the mark in it */
        const E = loft([[0.105, 0.02, 0.03, 0.03, 0.066, 0.004], [0.125, 0.026, 0.036, 0.036, 0.068, 0.004], [0.16, 0.03, 0.041, 0.041, 0.07, 0.004], [0.195, 0.027, 0.037, 0.037, 0.07, 0.004], [0.215, 0.018, 0.028, 0.028, 0.068, 0.004]]);
        const EE = mirror(E, s);
        shell(h, EE, PL, { map: (a, b) => [0.03 + 0.44 * a, 0.04 + 0.92 * b], off: 0, th: 0.008, bv: 0.006, rim: 0.004, rm: ST, nu: 10, nv: 8 });
        disc(h, EE, ST, 0.25, 0.5, 0.13, 0.27, { r0: 0.7, off: 0.008, th: 0.005, bv: 0.002, nu: 24, nv: 1 });
        disc(h, EE, BK, 0.25, 0.5, 0.09, 0.19, { off: 0.008, th: 0.003, bv: 0.002, nu: 20, nv: 2 });
      }
      /* the jaw is steel, and so is the left side of his forehead: that is where he was mended */
      shell(h, FA, PL, { map: (a, b) => [(a - 0.5) * (0.5 - 0.17 * b), 0.0 + (0.175 + 0.24 * ss(0.12, 0.5, Math.abs(a - 0.5))) * b], off: 0.0115, th: 0.006, bv: 0.004, rim: 0.003, rm: ST, nu: 44, nv: 16 });
      shell(h, mirror(FA, -1), ST, { map: (a, b) => [0.045 + 0.16 * a, 0.665 + 0.06 * a + (0.25 - 0.09 * a) * b], off: 0.0075, th: 0.0035, bv: 0.002, nu: 8, nv: 6 });
      for (const [u, v] of [[0.062, 0.7], [0.062, 0.88], [0.185, 0.755], [0.185, 0.885]]) disc(h, mirror(FA, -1), BK, u, v, 0.008, 0.017, { off: 0.0105, th: 0.002, bv: 0.0006, nu: 10, nv: 1 });
      mark(h, mirror(FA, 1), 0.075, 0.79, 0.026, 0.056, 0.0075);
      /* the crest: low links from the brow to the neck */
      for (let i = 0; i < 8; i++) {
        const v0 = 0.7 + i * 0.075;
        const m = v0 < 0.955 ? 0 : 1;
        const S = SK;
        if (!m) shell(h, S, i & 1 ? RU : ST, { map: (a, b) => [(a - 0.5) * 0.045 * (1 + 0.6 * ss(0.8, 0.95, v0)), v0 + 0.062 * b], off: 0.008, th: 0.013, bv: 0.005, nu: 3, nv: 3 });
      }
      for (let i = 0; i < 7; i++) shell(h, SK, i & 1 ? RU : ST, { map: (a, b) => [0.5 + (a - 0.5) * 0.05, 0.93 - i * 0.082 - 0.068 * (1 - b)], off: 0.007, th: 0.014, bv: 0.006, nu: 3, nv: 3 });
    });
    M.head.scale.setScalar(1.05);
    for (const s of [1, -1]) lit(head, mirror(FA, s), { map: (a, b) => [0.04 + 0.095 * a, 0.532 + 0.055 * a + (b - 0.5) * 0.062 * Math.sin(Math.PI * Math.min(1, 0.16 + a * 0.84)) ** 0.7], off: 0.013, th: 0.003, bv: 0.0014, nu: 12, nv: 4 });
    for (const [n, s] of [['R', 1], ['L', -1]]) {
      const U = mirror(loft([[0.045, 0.03, 0.04, 0.04, 0.0, 0], [0.01, 0.054, 0.058, 0.058, 0.004, 0], [-0.05, 0.057, 0.061, 0.06, 0.008, 0], [-0.12, 0.049, 0.058, 0.053, 0.006, -0.002], [-0.19, 0.042, 0.05, 0.045, 0.002, 0], [-0.25, 0.037, 0.04, 0.039, 0, 0], [-0.29, 0.035, 0.037, 0.037, 0, 0]]), s);
      const up = part('ua' + n, tor, [s * 0.215, 0.465, 0.004], (h) => {
        skin(h, U, SU, 24, 16);
        /* the shoulder: a full round dome over a dark one, with the mark on its outside */
        const D = mirror(loft([[0.084, 0.024, 0.03, 0.03, -0.024, 0], [0.072, 0.066, 0.072, 0.072, -0.008, 0], [0.036, 0.09, 0.094, 0.093, 0.004, 0], [-0.02, 0.098, 0.099, 0.097, 0.01, 0], [-0.08, 0.09, 0.09, 0.088, 0.011, 0], [-0.135, 0.074, 0.075, 0.073, 0.009, 0]]), s);
        shell(h, D, P2, { map: (a, b) => [-0.01 + 0.52 * a, 0.45 + (0.53 - 0.14 * Math.abs(a - 0.5)) * b], off: -0.012, th: 0.011, bv: 0.008, rim: 0.005, rm: YE, nu: 18, nv: 7 });
        shell(h, D, PL, { map: (a, b) => [-0.035 + 0.57 * a, 0.07 + (0.645 - 0.12 * Math.abs(a - 0.5)) * b], off: 0.0, th: 0.014, bv: 0.011, rim: 0.006, rm: ST, nu: 22, nv: 13 });
        mark(h, D, 0.25, 0.4, 0.066, 0.17, 0.0115);
        /* upper arm */
        shell(h, U, PL, { map: (a, b) => [0.03 + 0.44 * a, 0.52 + 0.32 * b], off: 0.004, th: 0.01, bv: 0.008, rim: 0.004, rm: ST, nu: 11, nv: 7, up: (a, b) => 0.004 * Math.sin(Math.PI * a) });
        for (let i = 0; i < 3; i++) shell(h, U, RU, { u: [0.53, 0.97], v: [0.5 + i * 0.12, 0.6 + i * 0.12], off: 0.001, th: 0.007, bv: 0.005, nu: 8, nv: 2 });
      });
      const L = mirror(loft([[0.03, 0.034, 0.037, 0.037, 0, 0], [-0.03, 0.044, 0.048, 0.046, 0.002, 0], [-0.08, 0.048, 0.052, 0.048, 0.002, 0], [-0.14, 0.041, 0.045, 0.041, 0, 0], [-0.2, 0.032, 0.036, 0.033, 0, 0], [-0.25, 0.027, 0.033, 0.031, 0, 0]]), s);
      const lo = part('fa' + n, up, [0, -0.29, 0], (h) => {
        skin(h, L, SU, 24, 14);
        const E = loft([[0.052, 0.012, 0.012, 0.012, 0, 0.018], [0.036, 0.037, 0.037, 0.045, 0, 0.012], [0.0, 0.048, 0.046, 0.058, 0, 0.008], [-0.036, 0.042, 0.04, 0.049, 0, 0.008], [-0.052, 0.016, 0.014, 0.018, 0, 0.012]]);
        shell(h, E, PL, { map: (a, b) => [0.5 + (a - 0.5) * 0.6, 0.06 + 0.88 * b], off: 0, th: 0.01, bv: 0.008, rim: 0.004, rm: ST, nu: 12, nv: 8 });
        /* a full bracer in two halves, a yellow band at the wrist, three ribs outside */
        shell(h, L, PL, { map: (a, b) => [-0.01 + 0.52 * a, 0.25 + 0.55 * b - 0.05 * Math.sin(Math.PI * a) * (1 - b)], off: 0.005, th: 0.013, bv: 0.01, rim: 0.005, rm: ST, nu: 14, nv: 11, up: (a, b) => 0.005 * Math.sin(Math.PI * a) * (1 - b) });
        shell(h, L, P2, { map: (a, b) => [0.53 + 0.44 * a, 0.29 + 0.5 * b], off: 0.004, th: 0.009, bv: 0.007, rim: 0.004, rm: ST, nu: 10, nv: 8 });
        for (let i = 0; i < 3; i++) shell(h, L, ST, { map: (a, b) => [0.205 + 0.09 * a, 0.335 + i * 0.06 + 0.036 * b], off: 0.021, th: 0.005, bv: 0.003, nu: 4, nv: 2 });
        shell(h, L, YE, { u: [0.5, 1.5], v: [0.825, 0.885], off: 0.004, th: 0.009, bv: 0.004, nu: 24, nv: 1 });
        shell(h, L, P2, { u: [0.5, 1.5], v: [0.905, 0.99], off: 0.003, th: 0.009, bv: 0.004, nu: 24, nv: 2 });
        hand(h, s, 1.03, 0.5, SU, P2, ST);
      });
      lit(lo, L, { map: (a, b) => [0.245 + 0.014 * a, 0.545 + 0.21 * b], off: 0.0185, th: 0.0025, nu: 1, nv: 5 }, CORE);
      const H = mirror(loft([[0.05, 0.05, 0.07, 0.07, -0.01, 0], [0.0, 0.079, 0.091, 0.093, 0, 0.002], [-0.08, 0.087, 0.098, 0.096, 0.004, 0], [-0.17, 0.082, 0.095, 0.085, 0.004, -0.002], [-0.27, 0.068, 0.078, 0.07, 0.002, 0], [-0.36, 0.056, 0.061, 0.059, 0, 0], [-0.44, 0.051, 0.054, 0.054, 0, 0.002]]), s);
      const th = part('th' + n, pel, [s * 0.092, -0.09, 0], (h) => {
        skin(h, H, SU, 28, 18);
        shell(h, H, PL, { map: (a, b) => [-0.14 + 0.325 * a, 0.27 + 0.54 * b - 0.06 * Math.abs(a - 0.45)], off: 0.005, th: 0.013, bv: 0.012, rim: 0.005, rm: ST, nu: 14, nv: 13, up: (a, b) => 0.006 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b) });
        shell(h, H, P2, { map: (a, b) => [0.222 + 0.2 * a, 0.24 + 0.5 * b + 0.05 * a], off: 0.004, th: 0.011, bv: 0.009, rim: 0.004, rm: ST, nu: 10, nv: 11 });
        shell(h, H, YE, { map: (a, b) => [0.285 + 0.018 * a, 0.36 + 0.27 * b], off: 0.0145, th: 0.004, bv: 0.002, nu: 1, nv: 7 });
        for (let i = 0; i < 4; i++) shell(h, H, RU, { u: [0.45, 0.84], v: [0.34 + i * 0.11, 0.43 + i * 0.11], off: 0.001, th: 0.007, bv: 0.005, nu: 9, nv: 2 });
      });
      const B = mirror(loft([[0.02, 0.049, 0.052, 0.052, 0, 0.002], [-0.05, 0.054, 0.053, 0.063, 0.002, 0.004], [-0.12, 0.057, 0.053, 0.071, 0.002, 0.008], [-0.2, 0.049, 0.048, 0.059, 0.001, 0.008], [-0.29, 0.038, 0.04, 0.043, 0, 0.004], [-0.37, 0.034, 0.038, 0.04, 0, 0.002], [-0.41, 0.036, 0.041, 0.045, 0, 0.002]]), s);
      const sh = part('sh' + n, th, [0, -0.44, 0], (h) => {
        skin(h, B, SU, 26, 16);
        /* the knee: round, with a yellow line across */
        const E = loft([[0.078, 0.02, 0.026, 0.02, 0, -0.014], [0.055, 0.044, 0.05, 0.034, 0, -0.01], [0.01, 0.055, 0.061, 0.042, 0, -0.005], [-0.035, 0.05, 0.056, 0.04, 0, -0.002], [-0.062, 0.028, 0.036, 0.028, 0, 0]]);
        shell(h, E, PL, { map: (a, b) => [(a - 0.5) * 0.54, 0.13 + 0.8 * b], off: 0.002, th: 0.012, bv: 0.01, rim: 0.004, rm: ST, nu: 14, nv: 11 });
        shell(h, E, YE, { map: (a, b) => [(a - 0.5) * 0.3, 0.44 + 0.1 * b], off: 0.0125, th: 0.004, bv: 0.002, nu: 8, nv: 1 });
        /* shin and calf */
        shell(h, B, PL, { map: (a, b) => [(a - 0.5) * 0.56, 0.23 + 0.62 * b + 0.05 * Math.abs(a - 0.5) * (1 - b)], off: 0.005, th: 0.013, bv: 0.011, rim: 0.005, rm: ST, nu: 14, nv: 14, up: (a, b) => 0.007 * Math.sin(Math.PI * a) * (1 - 0.5 * b) });
        shell(h, B, P2, { map: (a, b) => [0.31 + 0.38 * a, 0.18 + 0.56 * b], off: 0.004, th: 0.012, bv: 0.01, rim: 0.004, rm: ST, nu: 11, nv: 11, up: (a, b) => 0.004 * Math.sin(Math.PI * a) });
        for (let i = 0; i < 2; i++) shell(h, B, i ? ST : RU, { u: [0.5, 1.5], v: [0.885 + i * 0.055, 0.93 + i * 0.055], off: 0.004, th: 0.009, bv: 0.004, nu: 24, nv: 1 });
        /* the boot: a sole, an upper of four plates, a strong toe */
        const Z = By.horn([[0, -0.425, 0.07], [0, -0.415, 0.015], [0, -0.427, -0.055], [0, -0.443, -0.12], [0, -0.448, -0.178]], (v) => 0.043 * (1 - 0.08 * Math.sin(v * 5) - 0.5 * ss(0.8, 1, v) ** 2) * (0.25 + 0.75 * ss(-0.02, 0.14, v)), (v) => 0.039 * (1 - 0.45 * ss(0.2, 0.9, v)) * (0.3 + 0.7 * ss(-0.02, 0.14, v)) * (1 - 0.35 * ss(0.85, 1, v)) + 0.002, [1, 0, 0]);
        skin(h, Z, RU, 22, 18);
        const top = Z(0.25, 0.4)[1] > Z(0.75, 0.4)[1] ? 0 : 0.5;
        for (let i = 0; i < 3; i++) shell(h, Z, i === 1 ? P2 : PL, { u: [0.01 + top, 0.49 + top], v: [0.3 + i * 0.165, 0.49 + i * 0.175], off: 0.002 + 0.002 * (2 - i), th: 0.008, bv: 0.005, rim: 0.003, rm: ST, nu: 10, nv: 4 });
        shell(h, Z, YE, { u: [0.02 + top, 0.48 + top], v: [0.83, 0.985], off: 0.002, th: 0.008, bv: 0.006, nu: 10, nv: 5 });
        shell(h, Z, PL, { u: [0.02 + top, 0.48 + top], v: [0.03, 0.2], off: 0.002, th: 0.009, bv: 0.006, rim: 0.003, rm: ST, nu: 10, nv: 4 });
      });
      lit(sh, B, { map: (a, b) => [0.232 + 0.012 * a, 0.34 + 0.4 * b], off: 0.0135, th: 0.003, nu: 1, nv: 7 }, CORE);
    }
    return By.bind(F.out);
  };

  /* one figure, three orders to the card instead of thirty: all plates, all red lights, all blue lights, each in one piece, and every corner knows which joint it hangs on
     (the picture of matrices is Hd.Rig, as for the landing gear). The parts themselves stay where they are, with their joints: weapons hang on them, ghosts are made of them.
     They only are not drawn any more (layers 0) */
  const BD = new THREE.Matrix4(),
    joined = new Map();
  By.bind = (B) => {
    if (By.q < 1) return B;
    const g = B.g,
      BN = [],
      Q = new Map([[Hd.mat(), []], [B.HOT, []], [B.CORE, []]]);
    for (const k in B.M) {
      const i = BN.push(B.M[k]) - 1;
      for (const o of B.M[k].children) if (o.isMesh && Q.has(o.material)) Q.get(o.material).push([o, i]);
    }
    const rig = new Hd.Rig(Math.max(16, BN.length)),
      A = rig.a,
      T = [];
    for (let i = 0; i < BN.length; i++) rig.bone();
    for (const [mt, L] of Q) {
      if (!L.length) continue;
      /* the twin has the same shapes */
      const key = L.map(([o]) => o.geometry.uuid).join();
      let q = joined.get(key);
      if (!q) {
        q = new THREE.BufferGeometry();
        const n = L.reduce((s, [o]) => s + o.geometry.attributes.position.count, 0),
          m = L.reduce((s, [o]) => s + o.geometry.index.count, 0),
          I = new Uint32Array(m),
          si = new Uint8Array(n * 4),
          sw = new Uint8Array(n * 4);
        for (const k in L[0][0].geometry.attributes) {
          const a = L[0][0].geometry.attributes[k],
            d = new a.array.constructor(n * a.itemSize);
          let w = 0;
          for (const [o] of L) d.set(o.geometry.attributes[k].array, w), (w += o.geometry.attributes[k].array.length);
          q.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
        }
        let v = 0,
          w = 0;
        for (const [o, i] of L) {
          const x = o.geometry.index.array,
            c = o.geometry.attributes.position.count;
          for (let j = 0; j < x.length; j++) I[w++] = x[j] + v;
          for (let j = v; j < v + c; j++) (si[j * 4] = i), (sw[j * 4] = 255);
          v += c;
        }
        q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
        q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
        q.setIndex(new THREE.BufferAttribute(I, 1));
        joined.set(key, q);
      }
      const o = rig.mesh(q, mt, [0, 0, 0], 3);
      o.castShadow = o.receiveShadow = L[0][0].castShadow;
      o.frustumCulled = false;
      o.userData.fz = 1;
      o.name = 'bound';
      o.matrixAutoUpdate = false;
      Object.defineProperty(o, 'visible', { get: () => g.visible, set() {} });
      const first = !T.length;
      /* asked once in every picture, after the joints (they were hung up earlier). Counted from his hips: far out on the map a small number is not exact enough */
      o.updateMatrixWorld = () => {
        const e = g.matrixWorld.elements,
          x = e[12],
          y = e[13],
          z = e[14];
        o.matrixWorld.makeTranslation(x, y, z);
        if (!first) return;
        for (let i = 0; i < BN.length; i++) {
          BD.copy(BN[i].matrixWorld);
          BD.elements[12] -= x;
          BD.elements[13] -= y;
          BD.elements[14] -= z;
          BD.toArray(A, i * 16);
        }
        rig.dirty = true;
      };
      T.push(o);
      G.scene.add(o);
      for (const [p] of L) p.layers.mask = 0;
    }
    B.bound = T;
    return B;
  };
  /* the same body once more: its own joints and lights, the shapes shared */
  By.twin = (B) => {
    const g = B.g.clone(true),
      A = [],
      Z = [],
      M = {},
      HOT = B.HOT.clone(),
      CORE = B.CORE.clone();
    B.g.traverse((o) => A.push(o));
    g.traverse((o) => {
      Z.push(o);
      if (o.material === B.HOT) o.material = HOT;
      if (o.material === B.CORE) o.material = CORE;
    });
    for (const k in B.M) M[k] = Z[A.indexOf(B.M[k])];
    g.visible = false;
    G.scene.add(g);
    return By.bind({ g, M, HOT, CORE, now: {} });
  };

  /* ================= ONE =================
     slender, white like china over black; every plate has a thin border of dull gold. A closed mask with two narrow eyes, six horns swept back like a crown, wings on the shoulders */
  By.one = (C) => {
    const F = frame(C),
      { M, part, lit, HOT, CORE } = F,
      SU = [0.022, 0.022, 0.026, 0.5, 0.35],
      RU = [0.05, 0.05, 0.056, 0.36, 0.6],
      PL = [0.7, 0.69, 0.665, 0.2, 0.06],
      P2 = [0.045, 0.045, 0.05, 0.2, 0.75],
      ED = [0.47, 0.34, 0.16, 0.24, 1],
      RE = [0.33, 0.014, 0.022, 0.26, 0.35];
    const pel = part('pel', null, [0, 0, 0], (h) => {
      const H = loft([[0.15, 0.127, 0.098, 0.096, 0, 0], [0.09, 0.139, 0.104, 0.108, 0, 0], [0.02, 0.158, 0.112, 0.13, 0, 0.004], [-0.05, 0.15, 0.1, 0.128, 0, 0.006], [-0.11, 0.09, 0.074, 0.09, 0, 0], [-0.145, 0.03, 0.035, 0.04, 0, 0]]);
      skin(h, H, SU, 32, 14);
      /* belt in two bands, clasp */
      shell(h, H, P2, { u: [0, 1], v: [0.06, 0.2], off: 0.004, th: 0.01, bv: 0.005, nu: 40, nv: 2 });
      shell(h, H, ED, { u: [0, 1], v: [0.11, 0.15], off: 0.013, th: 0.005, bv: 0.003, nu: 40, nv: 1 });
      /* the skirt: plates one over the other, open in front and behind the legs */
      const K = loft([[0.105, 0.148, 0.118, 0.12, 0, 0], [0.02, 0.18, 0.136, 0.15, 0, 0.002], [-0.08, 0.203, 0.15, 0.172, 0, 0.004], [-0.2, 0.214, 0.158, 0.188, 0, 0.006], [-0.3, 0.216, 0.16, 0.196, 0, 0.008]]);
      for (const s of [1, -1]) {
        const Z = mirror(K, s);
        const T = (u0, u1, v1, d, m) => shell(h, Z, m, { map: (a, b) => [u0 + (u1 - u0) * (0.5 + (a - 0.5) * (1 - 0.34 * b * b)), 0.02 + (v1 - 0.02) * b * (1 - 0.16 * Math.abs(a - 0.5) * 2)], off: d, th: 0.009, bv: 0.006, rim: 0.006, rm: ED, nu: 6, nv: 7, up: (a, b) => 0.006 * Math.exp(-(((a - 0.5) * 7) ** 2)) });
        T(0.2, 0.34, 0.78, 0.002, P2);
        T(0.05, 0.19, 0.62, 0.004, PL);
        T(0.15, 0.27, 0.86, 0.012, PL);
        T(0.33, 0.46, 0.7, 0.008, PL);
      }
      /* a long narrow plate in the middle, before and behind */
      for (const [u, v1] of [[0, 0.72], [0.5, 0.8]]) shell(h, K, RE, { map: (a, b) => [u + (a - 0.5) * 0.09 * (1 - 0.75 * ss(0.6, 1, b)), 0.03 + (v1 - 0.03) * b], off: 0.006, th: 0.008, bv: 0.005, rim: 0.005, rm: ED, nu: 5, nv: 9, up: (a) => 0.006 * (1 - Math.abs(a - 0.5) * 2) });
      shell(h, H, ED, { map: (a, b) => [(a - 0.5) * 0.16 * (1 - Math.abs(b - 0.5) * 1.6), 0.02 + 0.24 * b], off: 0.014, th: 0.012, bv: 0.006, nu: 6, nv: 6, up: (a, b) => 0.008 * (1 - Math.abs(a - 0.5) * 2) * (1 - Math.abs(b - 0.5) * 2) });
    });
    const T = loft(
      [[-0.03, 0.121, 0.094, 0.096, 0, 0], [0.05, 0.12, 0.096, 0.095, 0, -0.003], [0.13, 0.131, 0.104, 0.1, 0, -0.006], [0.22, 0.155, 0.12, 0.116, 0, -0.006], [0.31, 0.178, 0.137, 0.132, 0, -0.004, 0.94], [0.39, 0.186, 0.138, 0.136, 0, 0.0, 0.92], [0.455, 0.168, 0.112, 0.122, 0, 0.006, 0.95], [0.505, 0.112, 0.078, 0.09, 0, 0.012], [0.545, 0.062, 0.056, 0.06, 0, 0.014]],
      (u, v) => {
        /* the line down the middle, belly in steps, the bow of the ribs */
        const f = Math.min(u, 1 - u),
          lo = 1 - ss(0.34, 0.46, v);
        return -0.006 * Math.exp(-((f / 0.018) ** 2)) * lo - 0.004 * lo * (1 - ss(0.1, 0.16, f)) * Math.max(0, Math.cos(v * 46)) ** 6 - 0.006 * Math.exp(-(((f - 0.5) / 0.03) ** 2));
      },
    );
    const tor = part('tor', pel, [0, 0.12, 0], (h) => {
      skin(h, T, SU, 40, 26);
      for (const s of [1, -1]) {
        const Z = mirror(T, s);
        /* belly: three pairs of narrow plates, dark, like the shell of an insect */
        for (let i = 0; i < 3; i++) shell(h, Z, P2, { map: (a, b) => [0.012 + (0.115 - i * 0.004) * a, 0.13 + i * 0.105 + 0.088 * b + 0.028 * a * a], off: 0.002, th: 0.009, bv: 0.006, nu: 5, nv: 3 });
        /* flank: long plates that sweep up to the arm */
        for (let i = 0; i < 3; i++) shell(h, Z, PL, { map: (a, b) => [0.15 + 0.17 * a, 0.2 + i * 0.1 + 0.075 * b + 0.085 * a], off: 0.003, th: 0.009, bv: 0.005, rim: 0.004, rm: ED, nu: 7, nv: 3 });
        /* the breast: one great plate each side, its lower edge a bow, a keel towards the shoulder */
        shell(h, Z, PL, { map: (a, b) => [0.026 + 0.2 * a, 0.52 + 0.33 * b - (0.06 * Math.sin(a * 2.6) - 0.05 * a) * (1 - b)], off: 0.006, th: 0.016, bv: 0.012, rim: 0.007, rm: ED, nu: 12, nv: 9, up: (a, b) => 0.012 * Math.exp(-(((a - 0.35 - 0.35 * b) * 4.2) ** 2)) * Math.sin(Math.PI * Math.min(1, b * 1.2)) });
        shell(h, Z, P2, { map: (a, b) => [0.03 + 0.17 * a, 0.445 + 0.065 * b - 0.05 * Math.sin(a * 2.6) + 0.05 * a], off: 0.004, th: 0.01, bv: 0.005, nu: 9, nv: 2 });
        /* shoulder blades and back */
        shell(h, Z, PL, { map: (a, b) => [0.33 + 0.145 * a, 0.5 + 0.36 * b - 0.1 * (1 - a) * (1 - b)], off: 0.005, th: 0.014, bv: 0.01, rim: 0.006, rm: ED, nu: 9, nv: 8, up: (a, b) => 0.008 * Math.exp(-(((a - 0.5) * 4) ** 2)) * b });
        for (let i = 0; i < 3; i++) shell(h, Z, P2, { map: (a, b) => [0.375 + 0.1 * a, 0.16 + i * 0.11 + 0.09 * b - 0.05 * (1 - a)], off: 0.002, th: 0.009, bv: 0.006, nu: 5, nv: 3 });
        /* on top, from the neck to the shoulder */
        shell(h, Z, PL, { map: (a, b) => [0.12 + 0.24 * a, 0.845 + 0.085 * b], off: 0.004, th: 0.01, bv: 0.006, rim: 0.004, rm: ED, nu: 8, nv: 3 });
      }
      /* the spine */
      for (let i = 0; i < 10; i++) shell(h, T, i & 1 ? P2 : ED, { map: (a, b) => [0.5 + (a - 0.5) * 0.05, 0.07 + i * 0.079 + 0.062 * b], off: 0.004, th: 0.015, bv: 0.007, nu: 3, nv: 2 });
      /* the collar: stands up behind and at the sides, open in front */
      const K = loft([[0.475, 0.12, 0.09, 0.104, 0, 0.012], [0.53, 0.116, 0.092, 0.108, 0, 0.012], [0.59, 0.132, 0.11, 0.128, 0, 0.014], [0.66, 0.158, 0.14, 0.16, 0, 0.018]]);
      for (const s of [1, -1]) {
        const Z = mirror(K, s);
        shell(h, Z, PL, { map: (a, b) => [0.075 + 0.4 * a, 0.04 + b * (0.34 + 0.6 * ss(0.1, 0.8, a))], off: 0, th: 0.007, bv: 0.004, rim: 0.005, rm: ED, nu: 14, nv: 6 });
        /* and its inner side */
        const Y = (u, v) => {
          const p = Z(u, v),
            q = Z.mid(v);
          return [p[0] + (q[0] - p[0]) * 0.045, p[1], p[2] + (q[2] - p[2]) * 0.045];
        };
        Y.mid = (v) => {
          const q = Z.mid(v);
          return [q[0], q[1], q[2]];
        };
        const P = [],
          N = [];
        for (let j = 0; j <= 5; j++) {
          const p = [],
            n = [];
          for (let i = 0; i <= 14; i++) {
            const a = i / 14,
              u = 0.075 + 0.4 * a,
              v = 0.04 + (j / 5) * (0.34 + 0.6 * ss(0.1, 0.8, a)),
              e = norm(Z, u, v);
            p.push(Y(u, v));
            n.push([-e[0], -e[1], -e[2]]);
          }
          P.push(p);
          N.push(n);
        }
        weave(h, P, N, () => RE);
      }
      /* setting of the stone in his chest */
      shell(h, T, ED, { map: (a, b) => [(a - 0.5) * 0.075 * (1 - Math.abs(b - 0.42) * 1.5), 0.5 + 0.27 * b], off: 0.012, th: 0.014, bv: 0.006, nu: 6, nv: 7 });
    });
    lit(tor, T, { map: (a, b) => [(a - 0.5) * 0.045 * (1 - Math.abs(b - 0.42) * 1.6), 0.535 + 0.2 * b], off: 0.026, th: 0.007, bv: 0.004, nu: 5, nv: 6 }, CORE);
    /* thin lines of light under the breast plates and along the spine */
    for (const s of [1, -1]) lit(tor, mirror(T, s), { map: (a, b) => [0.045 + 0.13 * a, 0.512 + 0.008 * b - 0.06 * Math.sin(a * 2.6) + 0.05 * a], off: 0.011, nu: 8, nv: 1 }, CORE);
    const SK = loft([[0.0, 0.05, 0.05, 0.05, 0, 0.0], [0.05, 0.05, 0.052, 0.05, 0, -0.004], [0.085, 0.056, 0.066, 0.066, 0, -0.008], [0.13, 0.072, 0.082, 0.09, 0, -0.004], [0.18, 0.083, 0.09, 0.102, 0, 0], [0.22, 0.081, 0.088, 0.1, 0, 0.004], [0.25, 0.065, 0.072, 0.082, 0, 0.008], [0.272, 0.036, 0.04, 0.046, 0, 0.01], [0.28, 0.006, 0.006, 0.008, 0, 0.012]]);
    /* the mask: a chin that runs to a point, hollow cheeks, a brow */
    const FA = loft([[0.036, 0.026, 0.084, 0.05, 0, -0.012], [0.062, 0.05, 0.096, 0.05, 0, -0.01], [0.1, 0.066, 0.102, 0.05, 0, -0.008], [0.14, 0.074, 0.107, 0.05, 0, -0.006], [0.172, 0.082, 0.104, 0.05, 0, -0.003], [0.2, 0.084, 0.104, 0.05, 0, 0], [0.23, 0.074, 0.09, 0.05, 0, 0.004], [0.258, 0.052, 0.064, 0.05, 0, 0.008]], (u, v) => {
      const f = Math.min(u, 1 - u);
      return 0.0075 * Math.exp(-((f / 0.02) ** 2)) * ss(0.3, 0.5, v) * (1 - 0.4 * ss(0.5, 0.7, v)) - 0.011 * Math.exp(-(((f - 0.105) / 0.04) ** 2) - ((v - 0.31) / 0.13) ** 2) - 0.012 * Math.exp(-(((f - 0.085) / 0.055) ** 2) - ((v - 0.535 - 0.55 * (f - 0.085)) / 0.042) ** 2) + 0.009 * Math.exp(-(((f - 0.09) / 0.075) ** 2) - ((v - 0.63 - 0.35 * (f - 0.085)) / 0.05) ** 2) + 0.005 * Math.exp(-(((f - 0.12) / 0.03) ** 2) - ((v - 0.43) / 0.04) ** 2);
    });
    const head = part('head', tor, [0, 0.55, 0.008], (h) => {
      skin(h, SK, SU, 30, 20);
      for (let i = 0; i < 3; i++) shell(h, SK, i & 1 ? ED : P2, { u: [0, 1], v: [0.0 + i * 0.045, 0.035 + i * 0.045], off: 0.001, th: 0.006, bv: 0.003, nu: 22, nv: 1 });
      const cut = (a) => 0.2 + 0.16 * Math.exp(-(((a - 0.5) / 0.09) ** 2)) - 0.17 * ss(0.2, 0.5, Math.abs(a - 0.5)) - 0.03;
      shell(h, FA, PL, { map: (a, b) => [(a - 0.5) * 0.48, cut(a) + (0.975 - cut(a)) * b], off: 0.003, th: 0.007, bv: 0.004, rim: 0.003, rm: ED, nu: 38, nv: 26 });
      shell(h, FA, P2, { map: (a, b) => [(a - 0.5) * 0.4 * (0.75 + 0.25 * b), 0.36 * b], off: 0.0005, th: 0.004, bv: 0.004, nu: 22, nv: 8 });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) shell(h, mirror(FA, s), ED, { map: (a, b) => [0.012 + i * 0.034 + 0.018 * a + 0.008 * b, 0.05 + 0.2 * b - i * 0.012], off: 0.003, th: 0.005, bv: 0.002, nu: 1, nv: 4 });
      /* the eyes lie in dark hollows */
      for (const s of [1, -1]) {
        const Z = mirror(FA, s);
        shell(h, Z, P2, { map: (a, b) => [0.022 + 0.14 * a, 0.5 + 0.1 * a + (b - 0.5) * (0.03 + 0.1 * Math.sin(Math.PI * Math.min(1, 0.1 + a * 0.9)))], off: 0.0045, th: 0.0045, bv: 0.003, nu: 9, nv: 3 });
        /* cheek guard */
        shell(h, mirror(SK, s), P2, { map: (a, b) => [0.19 + 0.13 * a, 0.24 + 0.34 * b + 0.05 * a], off: 0.004, th: 0.01, bv: 0.006, rim: 0.004, rm: ED, nu: 6, nv: 7 });
        /* the horns: three on each side, one behind the other, out of the temple and back over the head */
        for (let i = 0; i < 3; i++) {
          const L = [0.23, 0.29, 0.2][i],
            y = [0.195, 0.222, 0.165][i],
            z = [-0.05, -0.012, 0.03][i],
            x = [0.07, 0.066, 0.085][i],
            o = [0.05, 0.03, 0.055][i],
            up = [0.075, 0.13, 0.02][i];
          const H = By.horn([[s * x, y, z], [s * (x + o * 0.75), y + up * 0.35, z + L * 0.25], [s * (x + o), y + up * 0.75, z + L * 0.6], [s * (x + o * 0.75), y + up * 1.2, z + L]], (v) => 0.017 * (1 - v) ** 0.7 + 0.0008, (v) => 0.0095 * (1 - v) ** 0.8 + 0.0006, [0, 1, -0.4]);
          skin(h, H, i === 1 ? PL : P2, 12, 14);
          shell(h, H, ED, { u: [0, 1], v: [0.0, 0.07], off: 0, th: 0.005, bv: 0.003, nu: 12, nv: 1 });
          if (i === 1) shell(h, H, ED, { u: [0, 1], v: [0.22, 0.25], off: 0, th: 0.002, bv: 0.001, nu: 12, nv: 1 });
        }
      }
      /* over the brow a tall blade, with two shorter ones beside it */
      for (const [x, l, m] of [[0, 0.215, RE], [0.017, 0.15, ED], [-0.017, 0.15, ED]]) {
        const H = By.horn([[x, 0.183, -0.098], [x * 2.2, 0.183 + l * 0.3, -0.112], [x * 3.6, 0.183 + l * 0.7, -0.1], [x * 4.6, 0.183 + l, -0.068]], (v) => (x ? 0.0085 : 0.0135) * Math.sin(Math.PI * Math.min(1, 0.3 + v * 0.7)) ** 0.8 + 0.0008, (v) => 0.0065 * (1 - v) + 0.0008, [1, 0, 0]);
        skin(h, H, m, 10, 12);
        shell(h, H, ED, { u: [0, 1], v: [0.0, 0.1], off: 0, th: 0.004, bv: 0.002, nu: 10, nv: 1 });
      }
      /* the ridge from the brow over the skull */
      shell(h, SK, PL, { map: (a, b) => [(a - 0.5) * 0.05, 0.66 + 0.3 * b], off: 0.004, th: 0.013, bv: 0.007, rim: 0.003, rm: ED, nu: 3, nv: 8 });
      shell(h, SK, PL, { map: (a, b) => [0.5 + (a - 0.5) * 0.2 * (0.6 + 0.4 * b), 0.42 + 0.5 * b], off: 0.003, th: 0.01, bv: 0.007, rim: 0.004, rm: ED, nu: 7, nv: 8 });
    });
    for (const s of [1, -1]) lit(head, mirror(FA, s), { map: (a, b) => [0.034 + 0.115 * a, 0.507 + 0.093 * a + (b - 0.5) * 0.055 * Math.sin(Math.PI * Math.min(1, 0.14 + a * 0.86)) ** 0.8], off: 0.0085, th: 0.0025, bv: 0.0012, nu: 8, nv: 2 });
    for (const [n, s] of [['R', 1], ['L', -1]]) {
      const U = mirror(loft([[0.045, 0.03, 0.04, 0.04, 0.0, 0], [0.01, 0.052, 0.056, 0.056, 0.004, 0], [-0.05, 0.054, 0.058, 0.057, 0.008, 0], [-0.12, 0.044, 0.053, 0.049, 0.005, -0.002], [-0.19, 0.039, 0.046, 0.042, 0.002, 0], [-0.25, 0.035, 0.038, 0.037, 0, 0], [-0.29, 0.034, 0.036, 0.036, 0, 0]]), s);
      const up = part('ua' + n, tor, [s * 0.215, 0.465, 0.004], (h) => {
        skin(h, U, SU, 22, 14);
        /* the shoulder: three shells one over the other; the top one runs out into a wing */
        const W = [[0.078, 0.026, 0.034, 0.034, -0.028, 0], [0.066, 0.072, 0.078, 0.078, -0.008, 0], [0.03, 0.09, 0.094, 0.092, 0.006, 0], [-0.03, 0.092, 0.092, 0.09, 0.012, 0], [-0.095, 0.083, 0.082, 0.08, 0.012, 0], [-0.15, 0.072, 0.072, 0.07, 0.01, 0]],
          D = mirror(loft(W), s);
        shell(h, D, P2, { map: (a, b) => [0.02 + 0.46 * a, 0.5 + 0.44 * b - 0.1 * Math.abs(a - 0.5)], off: -0.012, th: 0.009, bv: 0.006, rim: 0.005, rm: ED, nu: 14, nv: 5 });
        shell(h, D, PL, { map: (a, b) => [-0.01 + 0.52 * a, 0.32 + 0.4 * b - 0.1 * Math.abs(a - 0.5)], off: -0.003, th: 0.01, bv: 0.007, rim: 0.006, rm: ED, nu: 16, nv: 5 });
        shell(h, D, PL, { map: (a, b) => [-0.035 + 0.57 * a, 0.03 + 0.42 * b - 0.09 * Math.abs(a - 0.5) * b], off: 0.008, th: 0.013, bv: 0.009, rim: 0.007, rm: ED, nu: 18, nv: 8, up: (a, b) => 0.014 * Math.exp(-(((a - 0.5) * 6) ** 2)) * ss(0, 0.7, b) });
        for (let i = 0; i < 4; i++) {
          const L = [0.3, 0.27, 0.22, 0.16][i],
            e = 0.95 - i * 0.3,
            z0 = -0.01 + i * 0.022,
            x0 = 0.052 + i * 0.012,
            y0 = 0.062 - i * 0.026,
            dx = Math.cos(e),
            dy = Math.sin(e);
          const H = By.horn([[s * x0, y0, z0], [s * (x0 + dx * L * 0.36), y0 + dy * L * 0.3, z0 + L * 0.1], [s * (x0 + dx * L * 0.62), y0 + dy * L * 0.68, z0 + L * 0.34], [s * (x0 + dx * L * 0.66), y0 + dy * L * 1.05, z0 + L * 0.7]], (v) => 0.031 * Math.min(1, (0.35 + v * 1.6) * (1 - v) ** 0.9) + 0.0006, (v) => 0.0068 * (1 - v * 0.85), [s * dy, -dx, 0]);
          skin(h, H, i & 1 ? P2 : PL, 12, 14);
          shell(h, H, ED, { u: [0, 1], v: [0.2, 0.235], off: 0, th: 0.0025, bv: 0.0012, nu: 12, nv: 1 });
        }
        /* upper arm */
        shell(h, U, PL, { map: (a, b) => [0.04 + 0.42 * a, 0.5 + 0.34 * b], off: 0.004, th: 0.009, bv: 0.006, rim: 0.005, rm: ED, nu: 9, nv: 6 });
        shell(h, U, P2, { u: [0.55, 0.95], v: [0.55, 0.82], off: 0.003, th: 0.007, bv: 0.005, nu: 7, nv: 4 });
      });
      const L = mirror(loft([[0.03, 0.033, 0.036, 0.036, 0, 0], [-0.03, 0.041, 0.045, 0.043, 0.002, 0], [-0.08, 0.044, 0.048, 0.044, 0.002, 0], [-0.14, 0.037, 0.041, 0.037, 0, 0], [-0.2, 0.029, 0.033, 0.03, 0, 0], [-0.25, 0.025, 0.031, 0.029, 0, 0]]), s);
      const lo = part('fa' + n, up, [0, -0.29, 0], (h) => {
        skin(h, L, SU, 22, 12);
        /* elbow */
        const E = loft([[0.052, 0.012, 0.012, 0.012, 0, 0.018], [0.036, 0.036, 0.036, 0.044, 0, 0.012], [0.0, 0.046, 0.044, 0.056, 0, 0.008], [-0.036, 0.04, 0.038, 0.047, 0, 0.008], [-0.052, 0.016, 0.014, 0.018, 0, 0.012]]);
        shell(h, E, PL, { map: (a, b) => [0.5 + (a - 0.5) * 0.62, 0.06 + 0.88 * b], off: 0, th: 0.009, bv: 0.006, rim: 0.005, rm: ED, nu: 10, nv: 6, up: (a) => 0.012 * Math.exp(-(((a - 0.5) * 7) ** 2)) });
        /* forearm: closed bracer, a dark band, a fin like a blade along the outside */
        shell(h, L, PL, { map: (a, b) => [0.0 + 0.5 * a, 0.27 + 0.62 * b - 0.07 * Math.sin(Math.PI * a) * (1 - b)], off: 0.005, th: 0.011, bv: 0.007, rim: 0.006, rm: ED, nu: 12, nv: 9 });
        shell(h, L, P2, { map: (a, b) => [0.52 + 0.46 * a, 0.32 + 0.55 * b], off: 0.004, th: 0.008, bv: 0.005, rim: 0.004, rm: ED, nu: 9, nv: 7 });
        const H = By.horn([[s * 0.046, -0.215, -0.002], [s * 0.062, -0.13, 0.004], [s * 0.074, -0.03, 0.02], [s * 0.07, 0.085, 0.05]], (v) => 0.02 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) + 0.001, (v) => 0.005 * (1 - v) + 0.0006, [0, 0, 1]);
        skin(h, H, P2, 12, 14);
        shell(h, L, ED, { u: [0, 1], v: [0.93, 0.99], off: 0.003, th: 0.007, bv: 0.003, nu: 20, nv: 1 });
        hand(h, s, 1, 0.45, SU, P2, ED);
      });
      lit(lo, L, { map: (a, b) => [0.24 + 0.02 * a, 0.36 + 0.46 * b], off: 0.0165, th: 0.002, nu: 1, nv: 6 }, CORE);
      const H = mirror(loft([[0.05, 0.05, 0.07, 0.07, -0.01, 0], [0.0, 0.076, 0.088, 0.09, 0, 0.002], [-0.08, 0.083, 0.094, 0.092, 0.004, 0], [-0.17, 0.077, 0.09, 0.08, 0.004, -0.002], [-0.27, 0.064, 0.073, 0.066, 0.002, 0], [-0.36, 0.053, 0.058, 0.056, 0, 0], [-0.44, 0.049, 0.052, 0.052, 0, 0.002]]), s);
      const th = part('th' + n, pel, [s * 0.092, -0.09, 0], (h) => {
        skin(h, H, SU, 26, 16);
        shell(h, H, PL, { map: (a, b) => [-0.13 + 0.34 * a, 0.3 + 0.5 * b - 0.09 * Math.abs(a - 0.45)], off: 0.005, th: 0.012, bv: 0.009, rim: 0.006, rm: ED, nu: 12, nv: 10, up: (a, b) => 0.01 * Math.exp(-(((a - 0.42) * 6) ** 2)) * (1 - 0.6 * b) });
        shell(h, H, P2, { map: (a, b) => [0.225 + 0.2 * a, 0.26 + 0.5 * b + 0.06 * a], off: 0.004, th: 0.01, bv: 0.007, rim: 0.005, rm: ED, nu: 8, nv: 9 });
        for (let i = 0; i < 3; i++) shell(h, H, RU, { u: [0.46, 0.84], v: [0.4 + i * 0.12, 0.49 + i * 0.12], off: 0.001, th: 0.006, bv: 0.004, nu: 8, nv: 2 });
      });
      const B = mirror(loft([[0.02, 0.047, 0.05, 0.05, 0, 0.002], [-0.05, 0.051, 0.05, 0.06, 0.002, 0.004], [-0.12, 0.053, 0.05, 0.067, 0.002, 0.008], [-0.2, 0.045, 0.045, 0.055, 0.001, 0.008], [-0.29, 0.034, 0.037, 0.039, 0, 0.004], [-0.37, 0.031, 0.035, 0.037, 0, 0.002], [-0.41, 0.033, 0.038, 0.042, 0, 0.002]]), s);
      const sh = part('sh' + n, th, [0, -0.44, 0], (h) => {
        skin(h, B, SU, 24, 14);
        /* knee: a shield that comes to a point above */
        const E = loft([[0.105, 0.006, 0.01, 0.01, 0, -0.022], [0.07, 0.03, 0.036, 0.03, 0, -0.014], [0.02, 0.05, 0.056, 0.04, 0, -0.006], [-0.03, 0.05, 0.055, 0.04, 0, -0.002], [-0.075, 0.03, 0.04, 0.03, 0, 0]]);
        shell(h, E, PL, { map: (a, b) => [(a - 0.5) * 0.52, 0.02 + 0.96 * b], off: 0.002, th: 0.01, bv: 0.007, rim: 0.005, rm: ED, nu: 10, nv: 9, up: (a) => 0.011 * Math.exp(-(((a - 0.5) * 8) ** 2)) });
        shell(h, B, PL, { map: (a, b) => [(a - 0.5) * 0.56, 0.25 + 0.66 * b + 0.08 * Math.abs(a - 0.5) * (1 - b)], off: 0.005, th: 0.012, bv: 0.008, rim: 0.006, rm: ED, nu: 12, nv: 12, up: (a, b) => 0.012 * Math.exp(-(((a - 0.5) * 8) ** 2)) * (1 - 0.4 * b) });
        shell(h, B, P2, { map: (a, b) => [0.31 + 0.38 * a, 0.2 + 0.56 * b], off: 0.004, th: 0.01, bv: 0.008, rim: 0.005, rm: ED, nu: 9, nv: 9 });
        /* a fin at the calf */
        const f = By.horn([[s * 0.05, -0.2, 0.028], [s * 0.068, -0.11, 0.05], [s * 0.075, -0.02, 0.09], [s * 0.066, 0.07, 0.14]], (v) => 0.021 * Math.sin(Math.PI * Math.min(1, 0.14 + v * 0.86)) + 0.001, (v) => 0.005 * (1 - v) + 0.0006, [0, 0.3, 1]);
        skin(h, f, P2, 12, 12);
        shell(h, B, ED, { u: [0, 1], v: [0.9, 0.96], off: 0.004, th: 0.007, bv: 0.003, nu: 20, nv: 1 });
        /* the shoe: a sole, three plates over the instep, a point */
        const Z = By.horn([[0, -0.425, 0.062], [0, -0.418, 0.01], [0, -0.43, -0.06], [0, -0.447, -0.125], [0, -0.455, -0.19]], (v) => 0.039 * (1 - 0.1 * Math.sin(v * 5) - 0.72 * ss(0.62, 1, v)) * (0.25 + 0.75 * ss(-0.02, 0.14, v)), (v) => 0.036 * (1 - 0.66 * ss(0.2, 1, v)) * (0.3 + 0.7 * ss(-0.02, 0.14, v)) + 0.002, [1, 0, 0]);
        skin(h, Z, P2, 20, 14);
        for (let i = 0; i < 3; i++) shell(h, Z, PL, { u: [0.0, 0.5].map((x) => x + (Z(0.25, 0.4)[1] > Z(0.75, 0.4)[1] ? 0 : 0.5)), v: [0.34 + i * 0.2, 0.52 + i * 0.22], off: 0.001 + 0.002 * (2 - i), th: 0.007, bv: 0.004, rim: 0.004, rm: ED, nu: 8, nv: 3 });
      });
      lit(sh, B, { map: (a, b) => [0.215 + 0.018 * a, 0.36 + 0.42 * b], off: 0.012, th: 0.003, nu: 1, nv: 7 }, CORE);
    }
    return By.bind(F.out);
  };
}
{
  /* ================= ASURA =================
     as high as a house. A warrior of the old stories, made of bronze and stone by people who were afraid of him: three faces under one crown of flames, armour in rows of small plates,
     a rope as thick as a tree round his hips, two great horns */
  const { loft, skin, shell, horn, frame, mirror, hand } = By.I,
    ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
    TAU = Math.PI * 2;
  By.asura = (C) => {
    const F = frame(C),
      { part, lit, CORE } = F,
      SU = [0.05, 0.043, 0.036, 0.56, 0.5],
      PL = [0.17, 0.105, 0.058, 0.36, 0.92],
      P2 = [0.055, 0.047, 0.042, 0.42, 0.75],
      ST = [0.3, 0.262, 0.21, 0.6, 0.05],
      S2 = [0.13, 0.112, 0.092, 0.6, 0.15],
      ED = [0.62, 0.4, 0.13, 0.26, 1],
      RE = [0.27, 0.022, 0.016, 0.3, 0.25],
      RO = [0.5, 0.41, 0.26, 0.85, 0];
    const G1 = { rim: 0.007, rm: ED };
    /* rows of small plates, each row over the one below: the armour of old. S, from u0 to u1, v0 (above) to v1 */
    const rows = (h, S, u0, u1, v0, v1, n, m, q = {}) => {
      for (let i = n - 1; i >= 0; i--) {
        const a = v0 + ((v1 - v0) * i) / n,
          b = v0 + ((v1 - v0) * (i + 1.28)) / n,
          N = m;
        for (let j = 0; j < N; j++) {
          const x = u0 + ((u1 - u0) * j) / N,
            y = u0 + ((u1 - u0) * (j + 0.94)) / N;
          shell(h, S, (q.c || ((i, j) => ((i + j) % 2 ? PL : P2)))(i, j), { map: (s, t) => [x + (y - x) * s, a + (b - a) * t * (1 - 0.18 * (2 * s - 1) ** 2)], off: (q.off || 0.004) + 0.0035 * (n - i), th: 0.008, bv: 0.005, nu: 2, nv: 2, lo: 1 });
        }
        shell(h, S, ED, { u: [u0 - 0.004, u1 + 0.004], v: [a, a + ((v1 - v0) / n) * 0.16], off: (q.off || 0.004) + 0.0035 * (n - i) + 0.006, th: 0.006, bv: 0.003, nu: Math.round(28 * Math.abs(u1 - u0)) + 4, nv: 1 });
      }
    };
    const pel = part('pel', null, [0, 0, 0], (h) => {
      const H = loft([[0.17, 0.165, 0.125, 0.125, 0, 0], [0.09, 0.178, 0.134, 0.138, 0, 0], [0.01, 0.185, 0.136, 0.15, 0, 0.004], [-0.07, 0.17, 0.12, 0.14, 0, 0.004], [-0.13, 0.1, 0.09, 0.1, 0, 0], [-0.165, 0.035, 0.04, 0.045, 0, 0]]);
      skin(h, H, SU, 32, 12);
      const K = loft([[0.11, 0.186, 0.146, 0.15, 0, 0], [0.02, 0.225, 0.172, 0.182, 0, 0.002], [-0.1, 0.255, 0.196, 0.21, 0, 0.004], [-0.22, 0.27, 0.205, 0.228, 0, 0.006], [-0.33, 0.276, 0.21, 0.236, 0, 0.008]]);
      for (const s of [1, -1]) {
        const Z = mirror(K, s);
        rows(h, Z, 0.055, 0.2, 0.02, 0.74, 4, 4);
        rows(h, Z, 0.225, 0.355, 0.02, 0.9, 5, 4);
        rows(h, Z, 0.375, 0.475, 0.02, 0.76, 4, 3);
      }
      /* the apron: lacquer with a golden border and a mask on the belt */
      shell(h, K, RE, { map: (a, b) => [(a - 0.5) * 0.105 * (1 + 0.25 * b), 0.02 + (0.97 - 0.12 * Math.abs(a - 0.5) * 2) * b], off: 0.018, th: 0.01, bv: 0.006, rim: 0.01, rm: ED, nu: 6, nv: 9 });
      shell(h, K, RE, { map: (a, b) => [0.5 + (a - 0.5) * 0.12 * (1 + 0.2 * b), 0.02 + 0.93 * b], off: 0.018, th: 0.01, bv: 0.006, rim: 0.01, rm: ED, nu: 6, nv: 9 });
      /* the rope: three strands that turn round each other, a knot behind, tassels */
      const R = loft([[0.15, 0.176, 0.136, 0.138, 0, 0], [0.06, 0.196, 0.152, 0.158, 0, 0]]);
      for (let k = 0; k < 3; k++) {
        const n = 90,
          P = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            a = u * TAU * 11 + (k * TAU) / 3,
            p = R(u, 0.5 + 0.18 * Math.sin(a)),
            q = R.mid(0.5),
            l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1,
            e = 0.021 + 0.017 * Math.cos(a);
          P.push([p[0] + ((p[0] - q[0]) / l) * e, p[1], p[2] + ((p[2] - q[2]) / l) * e]);
        }
        h.mat(RO).tube(P, 0.0225, By.q < 1 ? 4 : 7);
      }
      for (const x of [-0.12, -0.055, 0.055, 0.12]) {
        const u = Math.atan2(x, 0.15) / TAU,
          p = R(u, 0.8);
        skin(h, horn([[p[0], p[1], p[2] - 0.035], [p[0] * 1.03, p[1] - 0.05, p[2] - 0.05], [p[0] * 1.05, p[1] - 0.13, p[2] - 0.052]], (v) => 0.012 + 0.014 * v, (v) => 0.012 + 0.014 * v), RO, 9, 5);
        shell(h, horn([[p[0], p[1], p[2] - 0.035], [p[0] * 1.03, p[1] - 0.05, p[2] - 0.05], [p[0] * 1.05, p[1] - 0.13, p[2] - 0.052]], (v) => 0.012 + 0.014 * v, (v) => 0.012 + 0.014 * v), ED, { u: [0, 1], v: [0.28, 0.42], off: 0, th: 0.004, bv: 0.002, nu: 9, nv: 1 });
      }
    });
    const T = loft(
      [[-0.03, 0.158, 0.118, 0.12, 0, 0], [0.05, 0.162, 0.13, 0.122, 0, -0.004], [0.13, 0.18, 0.146, 0.132, 0, -0.008], [0.22, 0.215, 0.166, 0.152, 0, -0.008, 0.95], [0.31, 0.245, 0.18, 0.174, 0, -0.004, 0.9], [0.4, 0.258, 0.176, 0.184, 0, 0.004, 0.88], [0.475, 0.235, 0.142, 0.172, 0, 0.014, 0.92], [0.53, 0.155, 0.1, 0.13, 0, 0.022], [0.57, 0.085, 0.08, 0.085, 0, 0.02]],
      (u, v) => {
        const f = Math.min(u, 1 - u),
          lo = 1 - ss(0.32, 0.44, v);
        return -0.011 * Math.exp(-((f / 0.02) ** 2)) * lo - 0.008 * lo * (1 - ss(0.12, 0.18, f)) * Math.max(0, Math.cos(v * 40)) ** 5 - 0.012 * Math.exp(-(((f - 0.5) / 0.035) ** 2));
      },
    );
    const tor = part('tor', pel, [0, 0.12, 0], (h) => {
      skin(h, T, SU, 40, 24);
      for (const s of [1, -1]) {
        const Z = mirror(T, s);
        for (let i = 0; i < 3; i++) shell(h, Z, S2, { map: (a, b) => [0.014 + 0.12 * a, 0.09 + i * 0.105 + 0.092 * b + 0.022 * a * a], off: 0.002, th: 0.013, bv: 0.011, nu: 5, nv: 4 });
        rows(h, Z, 0.15, 0.4, 0.44, 0.1, 4, 6, { off: 0.003 });
        /* breast: two plates like the wings of a beetle */
        shell(h, Z, PL, { map: (a, b) => [0.02 + 0.215 * a, 0.455 + 0.4 * b - 0.06 * Math.sin(a * 2.8) * (1 - b)], off: 0.01, th: 0.026, bv: 0.02, rim: 0.011, rm: ED, nu: 13, nv: 11 });
        shell(h, Z, RE, { map: (a, b) => [0.055 + 0.13 * a, 0.56 + 0.2 * b + 0.06 * a], off: 0.03, th: 0.014, bv: 0.008, rim: 0.006, rm: ED, nu: 7, nv: 5 });
        shell(h, Z, PL, { map: (a, b) => [0.31 + 0.165 * a, 0.43 + 0.43 * b - 0.08 * (1 - a) * (1 - b)], off: 0.008, th: 0.022, bv: 0.016, rim: 0.01, rm: ED, nu: 10, nv: 10 });
        for (let i = 0; i < 3; i++) shell(h, Z, S2, { map: (a, b) => [0.385 + 0.095 * a, 0.1 + i * 0.105 + 0.09 * b], off: 0.002, th: 0.012, bv: 0.01, nu: 4, nv: 4 });
      }
      for (let i = 0; i < 9; i++) shell(h, T, i & 1 ? P2 : ED, { map: (a, b) => [0.5 + (a - 0.5) * (0.055 + 0.02 * Math.sin(i * 0.4)), 0.05 + i * 0.09 + 0.07 * b], off: 0.008, th: 0.028, bv: 0.014, nu: 3, nv: 3 });
      {
        const D = (a, b) => [a * 0.05 * Math.sin(b * TAU), 0.645 + 0.1 * a * Math.cos(b * TAU)];
        shell(h, T, P2, { map: (a, b) => D(0.02 + a, b), off: 0.03, th: 0.016, bv: 0.004, nu: 4, nv: 26 });
        for (const [x, y] of [[0.44, 0.54], [0.92, 1.06]]) shell(h, T, ED, { map: (a, b) => D(x + (y - x) * a, b), off: 0.034, th: 0.02, bv: 0.005, nu: 1, nv: 26 });
      }
      /* the neck guard, three rows, open in front */
      const K = loft([[0.5, 0.17, 0.12, 0.15, 0, 0.02], [0.55, 0.2, 0.15, 0.18, 0, 0.022], [0.62, 0.21, 0.17, 0.2, 0, 0.026]]);
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) shell(h, mirror(K, s), i ? RE : PL, { map: (a, b) => [0.1 + 0.4 * a, i * 0.34 + b * 0.62 * (0.4 + 0.6 * ss(0, 0.6, a))], off: 0.012 * (1 - i), th: 0.014, bv: 0.008, rim: 0.008, rm: ED, nu: 14, nv: 5 });
      /* beads as big as cannon balls round the neck */
      const B = loft([[0.5, 0.2, 0.2, 0.17, 0, 0.0], [0.4, 0.2, 0.2, 0.17, 0, 0.0]]);
      for (let i = 0; i < 17; i++) {
        const u = -0.21 + (0.42 * i) / 16,
          f = 1 - Math.abs(i - 8) / 8,
          p = [Math.sin(u * TAU) * 0.2, 0.52 - 0.2 * f ** 0.75, -Math.cos(u * TAU) * (0.13 + 0.075 * f)],
          r = 0.016 + 0.008 * (i === 8 ? 1 : i % 4 ? 0 : 0.4);
        h.mat(i % 4 ? P2 : ED).ball(p, r, By.q < 1 ? 6 : 10);
      }
      void B;
    });
    /* the heart: a small sun in a ring of twelve rays */
    const disc = (r0, r1, a0 = 0, a1 = TAU) => (a, b) => {
      const t = a0 + (a1 - a0) * b,
        r = r0 + (r1 - r0) * a;
      return [r * 0.05 * Math.sin(t), 0.645 + 0.1 * r * Math.cos(t)];
    };
    lit(tor, T, { map: disc(0.0, 0.42), off: 0.05, th: 0.006, bv: 0.001, nu: 2, nv: 18 }, CORE);
    for (let i = 0; i < 12; i++) lit(tor, T, { map: disc(0.6, 0.86, (i / 12) * TAU - 0.09, (i / 12) * TAU + 0.09), off: 0.05, th: 0.004, bv: 0.001, nu: 1, nv: 1 }, CORE);
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) lit(tor, mirror(T, s), { map: (a, b) => [0.05 + 0.13 * a, 0.45 - i * 0.03 + 0.01 * b - 0.06 * Math.sin(a * 2.8)], off: 0.014, nu: 8, nv: 1 }, CORE);
    /* one face. k: how big, w: angry mouth open */
    const FA = loft([[0.028, 0.03, 0.098, 0.05, 0, -0.012], [0.06, 0.056, 0.112, 0.05, 0, -0.01], [0.095, 0.072, 0.114, 0.05, 0, -0.008], [0.135, 0.084, 0.112, 0.05, 0, -0.005], [0.17, 0.09, 0.108, 0.05, 0, -0.002], [0.205, 0.092, 0.112, 0.05, 0, 0], [0.24, 0.084, 0.098, 0.05, 0, 0.004], [0.27, 0.06, 0.07, 0.05, 0, 0.008]], (u, v) => {
      const f = Math.min(u, 1 - u);
      return (
        0.02 * Math.exp(-((f / 0.026) ** 2)) * ss(0.28, 0.42, v) * (1 - 0.5 * ss(0.55, 0.62, v)) - 0.017 * Math.exp(-(((f - 0.09) / 0.05) ** 2) - ((v - 0.555 - 0.6 * (f - 0.09)) / 0.04) ** 2) + 0.02 * Math.exp(-(((f - 0.1) / 0.085) ** 2) - ((v - 0.655 - 0.7 * (f - 0.09)) / 0.05) ** 2) + 0.013 * Math.exp(-(((f - 0.115) / 0.045) ** 2) - ((v - 0.42) / 0.07) ** 2) - 0.012 * Math.exp(-(((f - 0.13) / 0.04) ** 2) - ((v - 0.2) / 0.09) ** 2) - 0.016 * Math.exp(-((f / 0.075) ** 4) - ((v - 0.19 + 0.5 * f) / 0.045) ** 2) + 0.007 * Math.exp(-((f / 0.08) ** 4) - ((v - 0.285 + 0.55 * f) / 0.025) ** 2) + 0.01 * Math.exp(-((f / 0.05) ** 2) - ((v - 0.05) / 0.06) ** 2)
      );
    });
    const SK = loft([[-0.02, 0.075, 0.07, 0.075, 0, 0.0], [0.05, 0.076, 0.075, 0.08, 0, 0], [0.1, 0.085, 0.09, 0.1, 0, 0], [0.16, 0.098, 0.1, 0.112, 0, 0.002], [0.215, 0.098, 0.102, 0.112, 0, 0.004], [0.255, 0.082, 0.086, 0.094, 0, 0.006], [0.285, 0.05, 0.052, 0.058, 0, 0.008], [0.297, 0.008, 0.008, 0.01, 0, 0.01]]);
    const turned = (S, a, k, x, y, z) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        f = (p) => [x + (p[0] * c - p[2] * s) * k, y + p[1] * k, z + (p[0] * s + p[2] * c) * k],
        o = (u, v) => f(S(u, v));
      o.mid = (v) => f(S.mid(v));
      return o;
    };
    const FS = [FA, turned(FA, -1.75, 0.82, 0.018, 0.022, 0.012), turned(FA, 1.75, 0.82, -0.018, 0.022, 0.012)];
    const head = part('head', tor, [0, 0.56, 0.0], (h) => {
      skin(h, SK, SU, 30, 16);
      FS.forEach((Z, n) => {
        shell(h, Z, n ? ST : PL, { map: (a, b) => [(a - 0.5) * (0.3 + 0.2 * ss(0, 0.5, b)), 0.98 * b], off: 0.002, th: 0.007, bv: 0.005, rim: 0.004, rm: ED, nu: n ? 24 : 36, nv: n ? 22 : 34 });
        for (const s of [1, -1]) {
          /* dark hollows of the eyes, golden brows like flames, tusks */
          const e = (a) => (s > 0 ? a : -a);
          shell(h, Z, P2, { map: (a, b) => [e(0.03 + 0.13 * a), 0.515 + 0.1 * a + (b - 0.5) * (0.03 + 0.09 * Math.sin(Math.PI * Math.min(1, 0.12 + a * 0.88)))], off: 0.005, th: 0.004, bv: 0.003, nu: 8, nv: 3 });
          for (let i = 0; i < 2; i++) shell(h, Z, ED, { map: (a, b) => [e(0.02 + 0.16 * a), 0.615 + i * 0.055 + 0.1 * a + 0.09 * a * a + (0.05 - 0.04 * a) * b], off: 0.006, th: 0.01, bv: 0.005, nu: 9, nv: 2 });
          const p = Z(e(0.062), 0.2),
            q = Z.mid(0.2),
            o = [p[0] - q[0], 0, p[2] - q[2]],
            l = Math.hypot(o[0], o[2]);
          skin(h, horn([[p[0] - (o[0] / l) * 0.008, p[1] - 0.012, p[2] - (o[2] / l) * 0.008], [p[0] + (o[0] / l) * 0.012, p[1] + 0.006, p[2] + (o[2] / l) * 0.012], [p[0] + (o[0] / l) * 0.016, p[1] + 0.036, p[2] + (o[2] / l) * 0.016]], (v) => 0.0068 * (1 - v) + 0.0004, (v) => 0.0068 * (1 - v) + 0.0004), ST, 8, 5);
        }
        /* teeth */
        shell(h, Z, P2, { map: (a, b) => [(a - 0.5) * 0.12, 0.165 + 0.05 * b - 0.4 * Math.abs(a - 0.5) * 0.12], off: 0.0045, th: 0.003, bv: 0.002, nu: 8, nv: 1 });
      });
      /* the crown: a band, and flames that stand up out of it all round */
      shell(h, SK, RE, { u: [0, 1], v: [0.6, 0.7], off: 0.012, th: 0.012, bv: 0.006, rim: 0.004, rm: ED, nu: 30, nv: 2 });
      for (let i = 0; i < 13; i++) {
        const u = -0.36 + (0.72 * i) / 12,
          a = u * TAU,
          l = 0.1 + 0.11 * Math.cos(u * 3.4) ** 2 * (i & 1 ? 0.62 : 1) + (i === 6 ? 0.045 : 0),
          x = Math.sin(a),
          z = -Math.cos(a),
          p = [x * 0.106, 0.19, 0.004 + z * 0.112],
          w = i & 1 ? 0.017 : 0.025;
        const H = horn([p, [p[0] + x * 0.028, p[1] + l * 0.32, p[2] + z * 0.026], [p[0] + x * 0.022 + z * 0.012, p[1] + l * 0.7, p[2] + z * 0.02 + 0.012], [p[0] + x * 0.004, p[1] + l, p[2] + z * 0.0 + 0.03]], (v) => w * Math.sin(Math.PI * Math.min(1, 0.34 + v * 0.66)) ** 0.8 + 0.0006, (v) => 0.007 * (1 - v) + 0.0008, [Math.cos(a), 0, Math.sin(a)]);
        skin(h, H, i & 1 ? RE : ED, 10, 12);
      }
      /* what hangs down behind from the crown to the shoulders */
      const NK = loft([[0.215, 0.104, 0.108, 0.118, 0, 0.004], [0.13, 0.122, 0.12, 0.138, 0, 0.006], [0.05, 0.142, 0.13, 0.16, 0, 0.01], [-0.02, 0.166, 0.14, 0.188, 0, 0.014]]);
      rows(h, NK, 0.375, 0.625, 0.04, 0.95, 5, 6, { off: 0 });
      /* two great horns */
      for (const s of [1, -1]) {
        const H = horn([[s * 0.088, 0.205, -0.03], [s * 0.165, 0.225, -0.05], [s * 0.235, 0.3, -0.045], [s * 0.245, 0.41, 0.0], [s * 0.19, 0.5, 0.05]], (v) => 0.031 * (1 - v) ** 0.75 + 0.001 + 0.0018 * Math.sin(v * 90) * (1 - v), (v) => 0.027 * (1 - v) ** 0.75 + 0.001 + 0.0018 * Math.sin(v * 90) * (1 - v), [0, 1, 0]);
        skin(h, H, ST, 16, 44);
        shell(h, H, ED, { u: [0, 1], v: [0, 0.07], off: 0.001, th: 0.009, bv: 0.004, nu: 16, nv: 1 });
        shell(h, H, ED, { u: [0, 1], v: [0.4, 0.45], off: 0.001, th: 0.005, bv: 0.002, nu: 16, nv: 1 });
      }
    });
    FS.forEach((Z) => {
      for (const s of [1, -1]) {
        const e = (a) => (s > 0 ? a : -a);
        lit(head, Z, { map: (a, b) => [e(0.042 + 0.1 * a), 0.523 + 0.092 * a + (b - 0.5) * 0.05 * Math.sin(Math.PI * Math.min(1, 0.14 + a * 0.86)) ** 0.8], off: 0.009, th: 0.0025, bv: 0.0012, nu: 7, nv: 2 });
      }
    });
    for (const [n, s] of [['R', 1], ['L', -1]]) {
      const U = mirror(loft([[0.05, 0.045, 0.055, 0.055, 0.0, 0], [0.0, 0.078, 0.082, 0.082, 0.01, 0], [-0.06, 0.082, 0.086, 0.082, 0.014, 0], [-0.13, 0.066, 0.078, 0.072, 0.01, -0.002], [-0.2, 0.058, 0.066, 0.06, 0.004, 0], [-0.26, 0.052, 0.054, 0.053, 0, 0], [-0.3, 0.05, 0.052, 0.052, 0, 0]]), s);
      const up = part('ua' + n, tor, [s * 0.27, 0.455, 0.006], (h) => {
        skin(h, U, SU, 22, 12);
        /* the shoulder: a great curved board of small plates that hangs down over the arm, a demon's head on top */
        const D = mirror(loft([[0.115, 0.03, 0.05, 0.05, -0.03, 0], [0.1, 0.095, 0.105, 0.105, 0.0, 0], [0.04, 0.125, 0.128, 0.128, 0.016, 0], [-0.05, 0.13, 0.13, 0.13, 0.026, 0], [-0.15, 0.128, 0.126, 0.126, 0.036, 0], [-0.24, 0.124, 0.12, 0.12, 0.046, 0]]), s);
        rows(h, D, 0.045, 0.455, 0.34, 0.97, 4, 7, { off: 0.0 });
        shell(h, D, PL, { map: (a, b) => [0.0 + 0.5 * a, 0.05 + 0.36 * b - 0.08 * Math.abs(a - 0.5) * b], off: 0.018, th: 0.02, bv: 0.014, rim: 0.01, rm: ED, nu: 17, nv: 8, up: (a, b) => 0.012 * Math.max(0, Math.cos((a - 0.5) * 26)) * b });
        for (let i = 0; i < 3; i++) {
          const a = 0.25 + (i - 1) * 0.085,
            p = D(a, 0.24),
            q = D.mid(0.24),
            x = p[0] - q[0],
            z = p[2] - q[2],
            l = Math.hypot(x, z) || 1,
            L = i === 1 ? 0.17 : 0.115;
          const H = horn([[p[0] - (x / l) * 0.01, p[1], p[2] - (z / l) * 0.01], [p[0] + (x / l) * L * 0.4, p[1] + L * 0.14, p[2] + (z / l) * L * 0.4], [p[0] + (x / l) * L * 0.72, p[1] + L * 0.5, p[2] + (z / l) * L * 0.72], [p[0] + (x / l) * L * 0.8, p[1] + L, p[2] + (z / l) * L * 0.8]], (v) => (i === 1 ? 0.03 : 0.023) * (1 - v) ** 0.8 + 0.001, (v) => (i === 1 ? 0.03 : 0.023) * (1 - v) ** 0.8 + 0.001, [0, 0, 1]);
          skin(h, H, ST, 14, 12);
          shell(h, H, ED, { u: [0, 1], v: [0.05, 0.17], off: 0.001, th: 0.008, bv: 0.004, nu: 14, nv: 1 });
        }
        rows(h, U, 0.55, 0.95, 0.45, 0.9, 3, 4, { off: 0.002 });
        shell(h, U, ED, { u: [0, 1], v: [0.88, 0.94], off: 0.004, th: 0.012, bv: 0.005, nu: 20, nv: 1 });
      });
      const L = mirror(loft([[0.035, 0.05, 0.053, 0.053, 0, 0], [-0.03, 0.062, 0.067, 0.064, 0.003, 0], [-0.09, 0.066, 0.071, 0.067, 0.003, 0], [-0.15, 0.057, 0.062, 0.058, 0, 0], [-0.21, 0.046, 0.051, 0.048, 0, 0], [-0.26, 0.041, 0.047, 0.044, 0, 0]]), s);
      const lo = part('fa' + n, up, [0, -0.29, 0], (h) => {
        skin(h, L, SU, 22, 12);
        const E = loft([[0.068, 0.014, 0.014, 0.014, 0, 0.03], [0.046, 0.052, 0.05, 0.062, 0, 0.018], [0.0, 0.066, 0.062, 0.08, 0, 0.01], [-0.046, 0.056, 0.052, 0.066, 0, 0.01], [-0.066, 0.02, 0.018, 0.022, 0, 0.018]]);
        shell(h, E, PL, { map: (a, b) => [0.5 + (a - 0.5) * 0.66, 0.05 + 0.9 * b], off: 0, th: 0.014, bv: 0.01, rim: 0.008, rm: ED, nu: 10, nv: 7 });
        skin(h, horn([[0, 0.0, 0.082], [0, 0.026, 0.125], [0, 0.085, 0.15]], (v) => 0.024 * (1 - v) + 0.001, (v) => 0.024 * (1 - v) + 0.001), ST, 12, 8);
        /* bracers: long splints side by side, held by golden bands */
        for (let i = 0; i < 9; i++) shell(h, L, i & 1 ? P2 : PL, { u: [i / 9 + 0.006, (i + 1) / 9 - 0.006], v: [0.25, 0.9], off: 0.004, th: 0.015, bv: 0.009, nu: 2, nv: 4, lo: 1 });
        for (const v of [0.24, 0.55, 0.86]) shell(h, L, ED, { u: [0, 1], v: [v, v + 0.065], off: 0.014, th: 0.012, bv: 0.005, nu: 22, nv: 1 });
        hand(h, s, 1.5, 0.5, SU, PL, ED);
      });
      lit(lo, L, { map: (a, b) => [0.25 + 0.024 * (a - 0.5), 0.33 + 0.2 * b], off: 0.022, th: 0.004, nu: 1, nv: 4 }, CORE);
      const H = mirror(loft([[0.05, 0.07, 0.09, 0.09, -0.01, 0], [0.0, 0.1, 0.112, 0.114, 0, 0.002], [-0.08, 0.11, 0.122, 0.118, 0.008, 0], [-0.17, 0.104, 0.116, 0.106, 0.008, -0.002], [-0.27, 0.088, 0.098, 0.09, 0.004, 0], [-0.36, 0.074, 0.08, 0.078, 0, 0], [-0.44, 0.068, 0.072, 0.072, 0, 0.002]]), s);
      const th = part('th' + n, pel, [s * 0.108, -0.09, 0], (h) => {
        skin(h, H, SU, 26, 14);
        rows(h, H, -0.14, 0.3, 0.36, 0.86, 4, 6, { off: 0.003 });
        for (let i = 0; i < 4; i++) shell(h, H, P2, { u: [0.36, 0.82], v: [0.4 + i * 0.115, 0.49 + i * 0.115], off: 0.001, th: 0.01, bv: 0.007, nu: 8, nv: 2 });
      });
      const B = mirror(loft([[0.02, 0.066, 0.07, 0.07, 0, 0.002], [-0.05, 0.074, 0.072, 0.086, 0.003, 0.004], [-0.12, 0.078, 0.073, 0.097, 0.003, 0.01], [-0.2, 0.068, 0.067, 0.083, 0.002, 0.01], [-0.29, 0.054, 0.056, 0.06, 0, 0.005], [-0.37, 0.05, 0.054, 0.057, 0, 0.002], [-0.41, 0.054, 0.06, 0.066, 0, 0.002]]), s);
      const sh = part('sh' + n, th, [0, -0.44, 0], (h) => {
        skin(h, B, SU, 24, 12);
        /* the knee: a face of its own */
        const E = loft([[0.12, 0.01, 0.014, 0.012, 0, -0.03], [0.08, 0.05, 0.056, 0.05, 0, -0.02], [0.02, 0.076, 0.083, 0.06, 0, -0.01], [-0.04, 0.074, 0.08, 0.06, 0, -0.004], [-0.09, 0.044, 0.056, 0.04, 0, 0]]);
        shell(h, E, PL, { map: (a, b) => [(a - 0.5) * 0.54, 0.02 + 0.96 * b], off: 0.002, th: 0.016, bv: 0.012, rim: 0.008, rm: ED, nu: 10, nv: 9 });
        skin(h, horn([[0, 0.02, -0.088], [0, 0.05, -0.13], [0, 0.11, -0.145]], (v) => 0.021 * (1 - v) + 0.001, (v) => 0.021 * (1 - v) + 0.001), ST, 12, 8);
        for (let i = 0; i < 9; i++) shell(h, B, i & 1 ? P2 : PL, { u: [-0.29 + i * 0.0645 + 0.004, -0.29 + (i + 1) * 0.0645 - 0.004], v: [0.22, 0.9], off: 0.005, th: 0.018, bv: 0.01, nu: 2, nv: 5, lo: 1 });
        shell(h, B, P2, { map: (a, b) => [0.32 + 0.36 * a, 0.18 + 0.6 * b], off: 0.003, th: 0.014, bv: 0.011, rim: 0.006, rm: ED, nu: 9, nv: 8 });
        for (const v of [0.25, 0.56, 0.84]) shell(h, B, ED, { u: [0, 1], v: [v, v + 0.055], off: 0.018, th: 0.012, bv: 0.005, nu: 24, nv: 1 });
        /* the foot: broad, three claws and one behind */
        const Z = horn([[0, -0.422, 0.09], [0, -0.41, 0.02], [0, -0.42, -0.06], [0, -0.437, -0.14]], (v) => 0.062 * (0.35 + 0.65 * ss(-0.02, 0.2, v)) * (1 + 0.18 * v), (v) => 0.044 * (0.4 + 0.6 * ss(-0.02, 0.2, v)) * (1 - 0.42 * v), [1, 0, 0]);
        skin(h, Z, P2, 20, 10);
        const up0 = Z(0.25, 0.5)[1] > Z(0.75, 0.5)[1] ? 0 : 0.5;
        for (let i = 0; i < 3; i++) shell(h, Z, PL, { u: [up0, up0 + 0.5], v: [0.3 + i * 0.2, 0.52 + i * 0.22], off: 0.002 + 0.003 * (2 - i), th: 0.012, bv: 0.007, rim: 0.006, rm: ED, nu: 8, nv: 3 });
        for (let i = -1; i < 2; i++) skin(h, horn([[i * 0.043, -0.43, -0.125], [i * 0.05, -0.424, -0.18], [i * 0.053, -0.452, -0.225]], (v) => 0.021 * (1 - v) ** 0.7 + 0.001, (v) => 0.019 * (1 - v) ** 0.7 + 0.001), ST, 10, 8);
        skin(h, horn([[0, -0.43, 0.09], [0, -0.42, 0.135], [0, -0.45, 0.17]], (v) => 0.021 * (1 - v) ** 0.7 + 0.001, (v) => 0.019 * (1 - v) ** 0.7 + 0.001), ST, 10, 6);
      });
      lit(sh, B, { map: (a, b) => [(a - 0.5) * 0.03, 0.36 + 0.16 * b], off: 0.026, th: 0.004, nu: 1, nv: 4 }, CORE);
    }
    return By.bind(F.out);
  };
}
