/* Bodies made from the free MakeHuman figures (CC0). A pack is one file: a JSON head and quantised arrays, made by tools/people. */
const Hm = { D: {}, P: {} };
{
  const Y1 = V3(0, 1, 0);
  /* ---------- packs ---------- */
  Hm.load = (n) => {
    if (Hm.P[n] != null) return Hm.P[n];
    const p = fetch(n + '.json')
      .then((r) => {
        if (!r.ok) throw new Error(n + '.json ' + r.status);
        return r.json();
      })
      .then((j) => {
        /* the numbers travel as text: some web hosts hand out nothing but text and pictures */
        const x = atob(j.d),
          a = new Uint8Array(x.length);
        for (let i = 0; i < a.length; i++) a[i] = x.charCodeAt(i);
        const b = a.buffer;
        const l = new DataView(b).getUint32(4, !0),
          h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l)));
        h.b = b;
        h.o = 8 + l;
        return (Hm.D[n] = h);
      })
      .catch((e) => {
        // A failed request is not a successful cached asset. Preserve any
        // replacement request and allow the original failure to be retried.
        if (Hm.P[n] === p) delete Hm.P[n];
        throw e;
      });
    return (Hm.P[n] = p);
  };
  /* one mesh of a pack as a geometry: p,n,uv,c and, for bodies with bones, si,sw */
  Hm.geo = (h, k) => {
    const d = h.m[k],
      n = d.nv,
      g = new THREE.BufferGeometry(),
      A = (T, o, c) => new T(h.b, h.o + o, c),
      f = (nm, a, s, z = !1) => g.setAttribute(nm, new THREE.BufferAttribute(a, s, z)),
      q = A(Uint16Array, d.p, n * 3),
      p = new Float32Array(n * 3),
      o8 = A(Int8Array, d.n, n * 2),
      nn = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = d.lo[i % 3] + (q[i] / 65535) * d.sz[i % 3];
    for (let i = 0; i < n; i++) {
      let x = o8[i * 2] / 127,
        y = o8[i * 2 + 1] / 127;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) {
        const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
        y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1);
        x = a;
      }
      const l = Math.hypot(x, y, z) || 1;
      nn[i * 3] = x / l;
      nn[i * 3 + 1] = y / l;
      nn[i * 3 + 2] = z / l;
    }
    f('position', p, 3);
    f('normal', nn, 3);
    if (d.uv !== undefined) f('uv', A(Uint16Array, d.uv, n * 2), 2, !0);
    if (d.c !== undefined) {
      const c = A(Uint8Array, d.c, n * 3),
        l = new Float32Array(n * 3);
      for (let i = 0; i < l.length; i++) l[i] = (c[i] / 255) ** 2;
      f('color', l, 3);
    }
    if (d.si !== undefined) {
      f('skinIndex', A(Uint8Array, d.si, n * 4), 4);
      f('skinWeight', A(Uint8Array, d.sw, n * 4), 4, !0);
    }
    g.setIndex(new THREE.BufferAttribute(A(Uint16Array, d.i, d.ni), 1));
    return g;
  };
  /* ---------- a jointed body: every bone has a turn and a place of its own, measured from the pose the mesh was made in ---------- */
  const m4 = new THREE.Matrix4(),
    ma = new THREE.Matrix4(),
    ex = V3(),
    ey = V3(),
    ez = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    qI = new THREE.Quaternion(),
    E = new THREE.Euler();
  /* the attitude of something that runs along u and bends about n */
  const fr = (u, n, q) => {
    ex.copy(u).normalize();
    ey.copy(n).addScaledVector(ex, -n.dot(ex)).normalize();
    ez.crossVectors(ex, ey);
    return q.setFromRotationMatrix(m4.makeBasis(ex, ey, ez));
  };
  class Body {
    constructor(h) {
      this.D = h;
      const B = h.bones,
        n = (this.n = B.length);
      this.i = {};
      B.forEach((b, i) => (this.i[b[0]] = i));
      this.par = B.map((b) => b[1]);
      this.h = B.map((b) => V3(...b[2]));
      this.t = B.map((b) => V3(...b[3]));
      this.q = B.map(() => new THREE.Quaternion());
      this.p = this.h.map((v) => v.clone());
      this.k = new Float32Array(n).fill(1);
      const sk = (this.sk = new THREE.Skeleton(
        B.map(() => new THREE.Bone()),
        B.map(() => new THREE.Matrix4()),
      ));
      sk.update = () => {};
      sk.computeBoneTexture();
      this.M = [];
    }
    mesh(k, mt, p) {
      const o = new THREE.SkinnedMesh(Hm.geo(this.D, k), mt);
      o.bindMode = 'detached';
      o.bind(this.sk, new THREE.Matrix4());
      o.frustumCulled = !1;
      o.castShadow = o.receiveShadow = !0;
      p.add(o);
      this.M.push(o);
      return o;
    }
    /* where bone i goes if it simply hangs on its parent */
    hang(i) {
      const a = this.par[i];
      return this.p[i].copy(this.h[i]).sub(this.h[a]).applyQuaternion(this.q[a]).add(this.p[a]);
    }
    write() {
      const o = this.sk.boneMatrices;
      for (let i = 0; i < this.n; i++) {
        ma.makeRotationFromQuaternion(this.q[i]);
        const k = this.k[i];
        if (k !== 1) {
          /* a limb that has to reach a little farther than it can */
          const u = ex.copy(this.t[i]).sub(this.h[i]).normalize(),
            z = k - 1;
          m4.set(
            1 + z * u.x * u.x, z * u.x * u.y, z * u.x * u.z, 0,
            z * u.x * u.y, 1 + z * u.y * u.y, z * u.y * u.z, 0,
            z * u.x * u.z, z * u.y * u.z, 1 + z * u.z * u.z, 0,
            0, 0, 0, 1,
          );
          ma.multiply(m4);
        }
        ey.copy(this.h[i]).applyMatrix4(ma);
        ma.setPosition(this.p[i].x - ey.x, this.p[i].y - ey.y, this.p[i].z - ey.z);
        ma.toArray(o, i * 16);
      }
      if (this.sk.boneTexture) this.sk.boneTexture.needsUpdate = !0;
    }
  }
  Hm.Body = Body;
  /* ---------- the two dummies who fly it. Origin: his eyes. x right, y up, z back ----------
     bars: 4 captain, 3 first officer; head: false for the one whose eyes the player has; cloth, vinyl: materials */
  const FN = [];
  for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) FN.push('f' + i + j);
  class Crew extends Body {
    constructor(p, o = {}) {
      super(Hm.D.crew);
      const g = (this.g = new THREE.Group());
      p.add(g);
      this.mesh('suit', o.cloth, g);
      this.mesh('body', o.vinyl, g);
      this.mesh(o.bars === 3 ? 'bars3' : 'bars4', o.vinyl, g);
      this.hd = this.mesh('head', o.vinyl, g);
      this.hd.visible = o.head !== !1;
      this.tr = new THREE.Quaternion();
      this.lk = new THREE.Quaternion();
      this.A = {};
      for (const s of [-1, 1]) {
        const c = s < 0 ? 'L' : 'R',
          a = this.D.arm[c],
          i = (k) => this.i[k + c],
          A = (this.A[s] = {
            c,
            cl: i('clav'),
            u: i('uarm'),
            l: i('larm'),
            w: i('ltw'),
            h: i('hand'),
            f: FN.map((k) => i(k)),
            gp: V3(...a.gp),
            gq: new THREE.Quaternion(a.gq[1], a.gq[2], a.gq[3], a.gq[0]).invert(),
            N: V3(...a.N),
            F: {},
            p: V3(),
            q: new THREE.Quaternion(),
            pole: V3(s * 0.75, -1, 0.15),
            a: 'grip',
            b: 'grip',
            m: 0,
          });
        for (const k in a.f) A.F[k] = a.f[k].map((q) => new THREE.Quaternion(q[1], q[2], q[3], q[0]));
        A.U0 = this.h[A.l].clone().sub(this.h[A.u]);
        A.F0 = this.h[A.h].clone().sub(this.h[A.l]);
        A.L1 = A.U0.length();
        A.L2 = A.F0.length();
        A.iu = fr(A.U0, A.N, new THREE.Quaternion()).invert();
        A.il = fr(A.F0, A.N, new THREE.Quaternion()).invert();
        A.p.copy(A.gp);
        A.q.copy(A.gq).invert();
      }
      this.solve();
    }
    /* lean forward (radians), and to the right */
    trunk(f, r = 0) {
      this.tr.setFromEuler(E.set(-f, 0, -r));
    }
    /* turn the head: left, up, tilt */
    look(y, p, r = 0) {
      this.lk.setFromEuler(E.set(p, y, r, 'YXZ'));
      E.order = 'XYZ';
    }
    /* s: -1 left, 1 right. p,q: place and attitude of what the hand holds (y along it to the thumb, x to the palm's side on the right hand, fingers round -z) */
    hold(s, p, q, a = 'grip', b = a, m = 0, pole = null) {
      const A = this.A[s];
      A.p.copy(p);
      A.q.copy(q);
      A.a = a;
      A.b = b;
      A.m = m;
      if (pole) A.pole.copy(pole);
      else A.pole.set(s * 0.75, -1, 0.15);
    }
    /* a hand lying on his thigh */
    lap(s, p, q) {
      const l = this.D.lap[s < 0 ? 'L' : 'R'];
      p.set(l[0], l[1] - 0.004, l[2]);
      ex.set(0, s, -0.1 * s).normalize();
      ey.set(-s, 0, -0.32).addScaledVector(ex, 0).normalize();
      ey.addScaledVector(ex, -ey.dot(ex)).normalize();
      ez.crossVectors(ex, ey);
      q.setFromRotationMatrix(m4.makeBasis(ex, ey, ez));
    }
    solve() {
      const { i, q, p, h, k } = this,
        T = this.tr;
      q[i.hips].identity();
      p[i.hips].copy(h[i.hips]);
      q[i.spine].copy(qI).slerp(T, 0.45);
      this.hang(i.spine);
      q[i.chest].copy(T);
      this.hang(i.chest);
      /* the head stays more upright than the trunk */
      q0.copy(T).slerp(qI, 0.55);
      q[i.head].copy(q0).multiply(this.lk);
      q[i.neck].copy(T).slerp(q[i.head], 0.5);
      this.hang(i.neck);
      this.hang(i.head);
      for (const s of [-1, 1]) {
        const A = this.A[s],
          { cl, u, l, w, h: hn } = A;
        q[cl].copy(T);
        this.hang(cl);
        q[u].copy(T);
        const S = this.hang(u);
        /* the hand first: it is where it holds on */
        q[hn].copy(A.q).multiply(A.gq);
        const W = p[hn].copy(h[hn]).sub(A.gp).applyQuaternion(q[hn]).add(A.p);
        const d = (A.d ??= V3()).copy(W).sub(S);
        let L = d.length();
        const R = A.L1 + A.L2;
        /* reaching brings the shoulder along */
        const o = Math.min(Math.max(0, L - R * 0.97), 0.085),
          up = clamp((d.y / L) * 0.05 + 0.012, 0, 0.045);
        d.divideScalar(L);
        S.addScaledVector(d, o);
        S.y += up;
        d.copy(W).sub(S);
        L = d.length();
        d.divideScalar(L);
        const z = Math.max(1, L / (R * 0.995)),
          a = A.L1 * z,
          b = A.L2 * z,
          c = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1),
          e = (A.e ??= V3()).copy(A.pole).addScaledVector(d, -A.pole.dot(d)).normalize(),
          N = (A.n ??= V3()).crossVectors(e, d).normalize();
        /* the collar bone follows the shoulder */
        q1.setFromUnitVectors(
          ex.copy(h[u]).sub(h[cl]).applyQuaternion(T).normalize(),
          ey.copy(S).sub(p[cl]).normalize(),
        );
        q[cl].copy(q1).multiply(T);
        const El = p[l].copy(S).addScaledVector(d, a * c).addScaledVector(e, a * Math.sqrt(Math.max(0, 1 - c * c)));
        const U = (A.Uu ??= V3()).copy(El).sub(S),
          F = (A.Ff ??= V3()).copy(W).sub(El);
        fr(U, N, q[u]).multiply(A.iu);
        fr(F, N, q[l]).multiply(A.il);
        k[u] = k[l] = k[w] = z;
        /* the forearm turns with the hand */
        q0.copy(q[hn]).multiply(q1.copy(q[l]).invert());
        F.normalize();
        const tw = q0.x * F.x + q0.y * F.y + q0.z * F.z;
        q1.set(F.x * tw, F.y * tw, F.z * tw, q0.w);
        if (q1.lengthSq() < 1e-6) q1.identity();
        else q1.normalize();
        if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w);
        q[w].copy(qI).slerp(q1, 0.62).multiply(q[l]);
        p[w].copy(h[w]).sub(h[l]).multiplyScalar(z).applyQuaternion(q[l]).add(El);
        const X = A.F[A.a],
          Y = A.F[A.b];
        A.f.forEach((j, n) => {
          q[j].copy(q[hn]).multiply(q0.copy(X[n]).slerp(Y[n], A.m));
        });
        for (const j of A.f) this.hang(j);
      }
      for (const n of ['ulegL', 'ulegR', 'llegL', 'llegR', 'footL', 'footR']) this.hang(i[n]);
      this.write();
    }
  }
  Hm.Crew = Crew;
}
