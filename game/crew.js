/* Life in the cabin while the aircraft flies: crash-test dummies in uniform push the drinks trolley down one aisle, carry the coffee pot down the
   other and look after the upper deck; tables are down, coffee steams on them, and everything on them answers to what the aircraft does. */
const Cw = { L: [], on: 0 };
{
  const F1 = -0.62,
    F2 = 2.55,
    Z0 = -33,
    NC = 170,
    NS = 26;
  const v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    ex = V3(),
    ey = V3(),
    ez = V3(),
    m4 = new THREE.Matrix4(),
    q0 = new THREE.Quaternion(),
    e0 = new THREE.Euler(),
    one = V3(1, 1, 1);
  let g = null,
    tab,
    cup,
    cof,
    stm,
    cart;
  const lit = (o) => {
    const m = new THREE.MeshStandardMaterial(o);
    m.onBeforeCompile = (s) => {
      s.uniforms.uLit = Dm.U.uLit;
      s.fragmentShader = 'uniform float uLit;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit*.8;');
    };
    m.customProgramCacheKey = () => 'cw';
    return m;
  };
  /* boxes and turned shapes gathered into one coloured mesh */
  const Kit = () => {
    const P = [],
      N = [],
      C = [],
      I = [];
    const add = (geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      m4.compose(v0.set(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), one);
      geo.applyMatrix4(m4);
      const o = P.length / 3,
        k = COL(col),
        p = geo.attributes.position,
        n = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        C.push(k.r, k.g, k.b);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(o + geo.index.getX(i));
      else for (let i = 0; i < p.count; i++) I.push(o + i);
      return K;
    };
    const K = {
      add,
      box: (c, w, h, d, x, y, z, rx, ry, rz) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz),
      cyl: (c, a, b, h, x, y, z, n = 14, rx = 0, rz = 0) => add(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z, rx, 0, rz),
      turn: (c, p, x, y, z, n = 16) => add(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), n), c, x, y, z),
      geo: () => {
        const o = new THREE.BufferGeometry();
        o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        o.setIndex(I);
        return o;
      },
    };
    return K;
  };
  const CUP = [[0.0, 0.0], [0.024, 0.0], [0.027, 0.004], [0.036, 0.085], [0.0385, 0.087], [0.0385, 0.09], [0.0345, 0.09], [0.026, 0.008], [0, 0.007]];
  const POT = [[0, 0], [0.055, 0], [0.062, 0.02], [0.062, 0.13], [0.05, 0.18], [0.036, 0.2], [0.04, 0.215], [0.036, 0.225], [0.012, 0.235], [0.012, 0.25], [0, 0.252]];
  const trolley = () => {
    const k = Kit(),
      al = '#b9bec2',
      dk = '#6f767c';
    k.box(al, 0.29, 0.86, 0.76, 0, 0.53, 0);
    for (const e of [-1, 1]) {
      /* end doors with a latch and a badge, rubber bumper, handle */
      k.box('#c9cdd0', 0.27, 0.78, 0.012, 0, 0.53, e * 0.386);
      k.box('#8e2436', 0.2, 0.1, 0.006, 0, 0.78, e * 0.395);
      k.box(dk, 0.12, 0.028, 0.02, 0, 0.9, e * 0.396);
      k.box('#c0392b', 0.03, 0.05, 0.022, 0.07, 0.62, e * 0.396);
      for (let i = 0; i < 6; i++) k.box(dk, 0.2, 0.006, 0.004, 0, 0.24 + i * 0.045, e * 0.394);
      k.box('#23282c', 0.31, 0.035, 0.03, 0, 0.12, e * 0.385);
      k.cyl(dk, 0.011, 0.011, 0.26, 0, 1.0, e * 0.43, 10, 0, Math.PI / 2);
      for (const x of [-0.12, 0.12]) {
        k.cyl(dk, 0.009, 0.009, 0.07, x, 1.0, e * 0.4, 8, Math.PI / 2);
        k.cyl('#1b1e21', 0.045, 0.045, 0.026, x, 0.045, e * 0.31, 14, 0, Math.PI / 2);
        k.box(dk, 0.035, 0.05, 0.06, x, 0.085, e * 0.31);
      }
      k.box(dk, 0.012, 0.8, 0.012, 0.15, 0.53, e * 0.38);
      k.box(dk, 0.012, 0.8, 0.012, -0.15, 0.53, e * 0.38);
    }
    k.box('#5c6369', 0.08, 0.03, 0.04, 0, 0.11, 0.43);
    /* the top: a tray with a rim, pots, cans, juice, a tower of cups, napkins */
    k.box('#e8e6df', 0.28, 0.012, 0.72, 0, 0.972, 0);
    for (const x of [-0.142, 0.142]) k.box('#e8e6df', 0.008, 0.045, 0.74, x, 0.988, 0);
    for (const z of [-0.366, 0.366]) k.box('#e8e6df', 0.29, 0.045, 0.008, 0, 0.988, z);
    k.box('#dfe3e4', 0.25, 0.1, 0.3, 0, 1.03, 0.17);
    for (let i = 0; i < 6; i++) {
      const x = -0.08 + (i % 3) * 0.08,
        z = 0.09 + ((i / 3) | 0) * 0.16;
      k.cyl(['#d8a82c', '#b43b32', '#e07b2a', '#3f7d4e', '#e9e6df', '#b43b32'][i], 0.033, 0.033, i % 2 ? 0.2 : 0.13, x, i % 2 ? 1.14 : 1.1, z, 14);
      k.cyl(i % 2 ? '#f1efe8' : '#c9cdd0', i % 2 ? 0.018 : 0.028, i % 2 ? 0.026 : 0.031, 0.025, x, i % 2 ? 1.25 : 1.175, z, 12);
    }
    k.turn('#c9ced2', POT, -0.06, 0.98, -0.12);
    k.turn('#c9ced2', POT, 0.065, 0.98, -0.16);
    for (const x of [-0.06, 0.065]) {
      k.box('#1d2023', 0.014, 0.12, 0.02, x, 1.09, x < 0 ? -0.04 : -0.08);
      k.box('#1d2023', 0.014, 0.014, 0.05, x, 1.145, x < 0 ? -0.055 : -0.095);
      k.cyl('#c9ced2', 0.007, 0.012, 0.06, x, 1.14, (x < 0 ? -0.12 : -0.16) - 0.068, 8, -0.7);
    }
    for (let c = 0; c < 3; c++) for (let i = 0; i < 11 - c * 2; i++) k.turn(i & 1 ? '#f7f5ef' : '#e8e5dc', CUP, -0.085 + c * 0.085, 0.98 + i * 0.014, -0.3, 12);
    k.box('#f4f2ec', 0.09, 0.04, 0.09, 0.09, 1.0, -0.02);
    return k.geo();
  };
  /* ---------- the crew: the jointed dummy, dressed ---------- */
  const LIMB = ['uarm', 'farm', 'uarm', 'farm', 'thigh', 'shin', 'thigh', 'shin'];
  const member = (sex) => {
    const o = { M: {}, p: V3(), yaw: 0, g: new THREE.Group(), sex, w: 0, ph: 0, a: 0, st: 0, t: 0, look: 0, pot: null };
    const mk = (k, c) => {
        const m = new THREE.Mesh(Du.GEO_[k], lit({ vertexColors: !0, roughness: 0.55, side: THREE.DoubleSide, color: COL(c || '#ffffff') }));
        m.castShadow = m.receiveShadow = !0;
        m.matrixAutoUpdate = !1;
        o.g.add(m);
        return m;
      },
      nv = sex ? '#26345c' : '#2a2f3a';
    o.torso = mk('torso', nv);
    o.head = mk('head');
    o.l = LIMB.map((k) => mk(k, k === 'uarm' ? nv : k === 'thigh' ? (sex ? '#c99a5a' : '#262a33') : 0));
    const k = Kit();
    if (sex) {
      /* skirt, belt, scarf with a knot, a bun and a small hat */
      k.turn('#26345c', [[0.15, 0.1], [0.165, 0.02], [0.175, -0.1], [0.165, -0.3], [0.158, -0.46], [0.15, -0.46], [0.15, 0.1]], 0, 0, 0, 20);
      k.turn('#8e2436', [[0.158, 0.06], [0.164, 0.075], [0.158, 0.09]], 0, 0, 0, 20);
    } else {
      k.turn('#262a33', [[0.15, 0.1], [0.168, 0.0], [0.165, -0.1], [0.14, -0.14]], 0, 0, 0, 20);
      k.box('#8e2436', 0.045, 0.3, 0.012, 0, 0.33, -0.137, 0.04);
    }
    k.turn(sex ? '#b8323f' : '#f4f2ec', [[0.06, 0.5], [0.082, 0.52], [0.07, 0.555], [0.05, 0.56]], 0, 0, 0, 16);
    if (sex) {
      k.box('#b8323f', 0.09, 0.045, 0.03, 0.045, 0.52, -0.075, 0, 0.4, 0.3);
      k.box('#d9b34a', 0.05, 0.012, 0.006, -0.09, 0.4, -0.137);
    }
    for (const s of [-1, 1]) k.box('#1c2744', 0.07, 0.2, 0.01, s * 0.045, 0.4, -0.133, 0.05, 0, s * 0.28);
    o.dress = new THREE.Mesh(k.geo(), lit({ vertexColors: !0, roughness: 0.75, side: THREE.DoubleSide }));
    o.dress.matrixAutoUpdate = !1;
    o.g.add(o.dress);
    const h = Kit();
    if (sex) {
      h.add(new THREE.SphereGeometry(0.108, 16, 10, 0, 6.3, 0, 1.5), '#2a1a12', 0, 0.21, 0.012, 0.35).add(new THREE.SphereGeometry(0.05, 12, 8), '#24160f', 0, 0.2, 0.125);
      h.turn('#26345c', [[0.062, 0], [0.066, 0.035], [0.05, 0.05], [0, 0.052]], 0.02, 0.3, 0.0, 16).turn('#8e2436', [[0.064, 0.0], [0.068, 0.01], [0.064, 0.016]], 0.02, 0.3, 0.0, 16);
    } else h.add(new THREE.SphereGeometry(0.106, 16, 10, 0, 6.3, 0, 1.25), '#1d1612', 0, 0.215, 0.01, 0.3);
    o.hat = new THREE.Mesh(h.geo(), lit({ vertexColors: !0, roughness: 0.8, side: THREE.DoubleSide }));
    o.hat.matrixAutoUpdate = !1;
    o.g.add(o.hat);
    const p = Kit();
    p.turn('#c9ced2', POT, 0, -0.13, 0).box('#1d2023', 0.014, 0.13, 0.022, 0, -0.02, 0.08).cyl('#c9ced2', 0.007, 0.012, 0.07, 0, 0.04, -0.07, 8, -0.7);
    o.pot = new THREE.Mesh(p.geo(), lit({ vertexColors: !0, roughness: 0.25, metalness: 0.7 }));
    o.pot.matrixAutoUpdate = !1;
    o.g.add(o.pot);
    g.add(o.g);
    return o;
  };
  /* a limb from a to b; f: which way its front looks */
  const span = (m, a, b, f) => {
    ey.copy(b).sub(a).normalize();
    ez.copy(f).negate();
    ex.crossVectors(ey, ez).normalize();
    ez.crossVectors(ex, ey);
    m.matrix.makeBasis(ex, ey, ez).setPosition(a);
  };
  /* two bones of length l0, l1 from a to about c, bending towards n; returns the joint and the end */
  const J1 = V3(),
    J2 = V3();
  const reach = (a, c, l0, l1, n) => {
    v0.copy(c).sub(a);
    const d = Math.min(v0.length(), (l0 + l1) * 0.999),
      x = (l0 * l0 - l1 * l1 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, l0 * l0 - x * x));
    v0.normalize();
    v1.copy(n).addScaledVector(v0, -n.dot(v0)).normalize();
    J1.copy(a).addScaledVector(v0, x).addScaledVector(v1, h);
    J2.copy(a).addScaledVector(v0, d);
  };
  const A = V3(),
    B = V3(),
    FW = V3(0, 0, -1),
    BK = V3(0, 0, 1),
    DN = V3(),
    T1 = V3(),
    LN = V3();
  const pose = (o, dt) => {
    const w = o.w,
      ph = o.ph,
      hip = 0.95 + 0.012 * Math.cos(ph * 2) * w;
    o.g.position.copy(o.p);
    o.g.rotation.set(-(Cw.lz || 0), o.yaw, Cw.lx || 0, 'YXZ');
    const sw = Math.sin(ph) * w,
      ben = o.lean || 0;
    /* body, bending from the hips */
    q0.setFromEuler(e0.set(-ben, sw * 0.06, Math.sin(ph) * 0.02 * w));
    o.torso.matrix.compose(v2.set(0, hip, 0), q0, one);
    o.dress.matrix.copy(o.torso.matrix);
    if (o.sex) {
      /* the skirt hangs straight */
    }
    T1.set(0, 0.56, 0).applyMatrix4(o.torso.matrix);
    q0.setFromEuler(e0.set(-(o.nod || 0), o.look, 0, 'YXZ'));
    o.head.matrix.compose(T1, q0, one);
    o.hat.matrix.copy(o.head.matrix);
    /* legs */
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        c = Math.sin(ph + (i ? Math.PI : 0)),
        up = Math.max(0, Math.cos(ph + (i ? Math.PI : 0))) * 0.07 * w;
      A.set(s * 0.09, hip - 0.05, 0);
      B.set(s * 0.085, 0.5 - 0.41 + up, -c * 0.24 * w);
      reach(A, B, 0.42, 0.46, FW);
      span(o.l[4 + i * 2], A, J1, FW);
      span(o.l[5 + i * 2], J1, J2, FW);
    }
    /* arms: each hand wants to be somewhere */
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      A.set(s * 0.2, 0.45, 0).applyMatrix4(o.torso.matrix);
      const h = o.h[i];
      B.copy(h);
      if (h.y < 0.01) B.set(s * 0.25, hip - 0.02, -0.06 + s * Math.sin(ph) * 0.2 * w * -1);
      LN.set(s * 0.45, -0.7, 0.5);
      reach(A, B, 0.29, 0.34, LN);
      span(o.l[i * 2], A, J1, FW);
      span(o.l[1 + i * 2], J1, J2, FW);
      if (i && o.pot.visible) {
        q0.setFromEuler(e0.set(o.pour * -0.95, 0, 0));
        o.pot.matrix.compose(v2.copy(J2).add(DN.set(0, -0.06, -0.07)), q0, one);
      }
    }
  };
  Cw.make = () => {
    if (g || !Wr.seats || !Dm.U.uLit) return;
    g = new THREE.Group();
    g.visible = !1;
    Du.GEO_ = {};
    for (const k in Du.GEO) Du.GEO_[k] = Du.GEO[k]();
    const im = (geo, m, n) => {
      const o = new THREE.InstancedMesh(geo, m, n);
      o.frustumCulled = !1;
      o.count = 0;
      o.receiveShadow = !0;
      g.add(o);
      return o;
    };
    const t = Kit();
    t.box('#d9d5ca', 0.41, 0.016, 0.25, 0, 0, 0).box('#c4c0b5', 0.41, 0.01, 0.012, 0, 0.011, -0.12).box('#b9b5ab', 0.012, 0.05, 0.3, -0.21, -0.02, -0.04).box('#b9b5ab', 0.012, 0.05, 0.3, 0.21, -0.02, -0.04);
    t.box('#f6f4ee', 0.11, 0.003, 0.11, 0.09, 0.0095, 0.02, 0, 0.3);
    tab = im(t.geo(), lit({ vertexColors: !0, roughness: 0.6 }), NC);
    const c = Kit();
    c.turn('#f4f1e8', CUP, 0, 0, 0, 18).turn('#8e2436', [[0.0302, 0.03], [0.0336, 0.056], [0.0335, 0.057]], 0, 0.001, 0, 18);
    c.add(new THREE.TorusGeometry(0.017, 0.0038, 6, 12), '#f4f1e8', 0.045, 0.05, 0);
    cup = im(c.geo(), lit({ vertexColors: !0, roughness: 0.4 }), NC);
    const k = Kit();
    k.add(new THREE.CircleGeometry(0.0335, 18), '#2a1509', 0, 0.079, 0, -Math.PI / 2);
    cof = im(k.geo(), lit({ vertexColors: !0, roughness: 0.08 }), NC);
    /* steam: soft wisps that climb and twist */
    stm = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, 0.5, 0),
      new THREE.ShaderMaterial({
        transparent: !0,
        depthWrite: !1,
        side: THREE.DoubleSide,
        uniforms: { uT: G.u.uT, uLit: Dm.U.uLit, uK: { value: 1 } },
        vertexShader:
          'uniform float uT;varying vec2 vU;varying float vS;void main(){vU=uv;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=fract(dot(instanceMatrix[3].xyz,vec3(7.3,3.1,5.7)));vS=s;vec4 e=viewMatrix*o;vec3 up=normalize((viewMatrix*modelMatrix*vec4(0.,1.,0.,0.)).xyz);float w=.02+.05*uv.y;vec2 q=vec2(up.y,-up.x);e.xy+=q*(position.x*w*2.+sin(uv.y*7.-uT*1.7+s*40.)*.012*uv.y)+up.xy*uv.y*.17;gl_Position=projectionMatrix*e;}',
        fragmentShader:
          'uniform float uT,uLit,uK;varying vec2 vU;varying float vS;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=abs(vU.x-.5)*2.,a=smoothstep(1.,.1,x)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.25,vU.y)*smoothstep(.3,.85,n(vec2(vU.x*3.+vS*20.,vU.y*4.-uT*1.1))*.7+n(vec2(vU.x*7.,vU.y*9.-uT*2.)+vS*9.)*.4);gl_FragColor=vec4(vec3(uLit*1.1+.02),a*.34*uK);}',
      }),
      NS,
    );
    stm.frustumCulled = !1;
    stm.count = 0;
    g.add(stm);
    cart = new THREE.Mesh(trolley(), lit({ vertexColors: !0, roughness: 0.42, metalness: 0.15 }));
    cart.castShadow = cart.receiveShadow = !0;
    g.add(cart);
    Cw.L = [member(1), member(1), member(0)];
    Cw.L.forEach((o, i) => {
      o.h = [V3(), V3()];
      o.pour = 0;
      o.x = [1.24, -1.24, 0][i];
      o.y = i === 2 ? F2 : F1;
      o.z = [-2, 7, -14][i];
      o.dir = i === 1 ? 1 : -1;
      o.t = 2 + i;
      o.lo = i === 2 ? 9.6 : 11;
      o.hi = i === 2 ? 21.4 : 55;
      o.pot.visible = i > 0;
      o.g.traverse((m) => (m.frustumCulled = !1));
    });
    Jet.root.add(g);
    /* who has something on the table */
    Wr.seats.forEach((s, i) => (s.cup = hashI(i, 23, 5) < 0.42 ? hashI(i, 29, 7) * 0.9 + 0.1 : 0));
  };
  const say = ['咖啡还是茶？', '小心烫。', '请系好安全带。', '机长，您出来走走？'],
    sayE = ['Coffee or tea?', 'Careful, it is hot.', 'Please keep your seat belt fastened.', 'Captain, stretching your legs?'];
  let told = -9;
  Cw.step = (dt, look) => {
    if (!Wk.on || !S.alive || Wr.on) {
      if (g) g.visible = !1;
      Cw.on = 0;
      return;
    }
    Cw.make();
    if (!g) return;
    g.visible = !0;
    const c = Wk.p;
    if (!Cw.on) {
      Cw.on = 1;
      /* they are somewhere near, whichever deck one comes out on */
      Cw.rough = 0;
    }
    /* how rough it is: tables, trolley and crew react */
    const bank = Math.atan2(2 * (S.q.w * S.q.z + S.q.x * S.q.y), 1 - 2 * (S.q.x * S.q.x + S.q.z * S.q.z)),
      bad = Math.min(1, Math.max(0, Math.abs((S.g ?? 1) - 1) * 1.2 - 0.25) + Math.max(0, Math.abs(bank) - 0.7) * 0.5 + (Pr.on ? 1 : 0));
    Cw.rough = Math.max(bad, (Cw.rough || 0) - dt * 0.25);
    Cw.lx = mix(Cw.lx || 0, clamp(-bank * 0.25, -0.2, 0.2), 1 - Math.exp(-dt * 3));
    Cw.lz = 0;
    const rough = Cw.rough > 0.45;
    if (dt > 0)
      for (let i = 0; i < 3; i++) {
        const o = Cw.L[i],
          near = Math.abs(c.y - o.y) < 1 && Math.abs(c.x - o.x) < 0.5,
          ahead = (c.z - o.z) * o.dir,
          wait = near && ahead > -0.2 && ahead < (i ? 1.0 : 1.9);
        o.t -= dt;
        /* 0 walks on, 1 serves the row, 2 holds on */
        if (rough) o.st = 2;
        else if (o.st === 2) o.st = 0;
        if (o.st === 0 && o.t < 0 && !wait) {
          o.st = 1;
          o.t = 3.4 + Math.random() * 3;
          o.sd = Math.random() < 0.5 ? -1 : 1;
        } else if (o.st === 1 && o.t < 0) {
          o.st = 0;
          o.t = 1.6 + Math.random() * 2.4;
        }
        const go = o.st === 0 && !wait ? 1 : 0;
        o.v = mix(o.v || 0, go * (i ? 0.75 : 0.42), 1 - Math.exp(-dt * 5));
        o.w = clamp(o.v / 0.75, 0, 1) * (i ? 1 : 0.8);
        o.ph += dt * (o.v > 0.02 ? 3.2 + o.v * 4 : 0);
        o.z += o.dir * o.v * dt;
        const s = o.z - Z0;
        if (s > o.hi || s < o.lo) {
          o.z = clamp(s, o.lo, o.hi) + Z0;
          o.dir = s > o.hi ? -1 : 1;
        }
        const ty = o.dir < 0 ? 0 : Math.PI,
          serve = o.st === 1 ? ss(0, 0.6, o.t) : 0;
        let d = ty + (serve ? -o.sd * (o.dir < 0 ? 1 : -1) * 0.75 : 0) - o.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        o.yaw += d * (1 - Math.exp(-dt * 3.5));
        o.p.set(o.x, o.y, o.z);
        const sv = (o.sv = mix(o.sv || 0, o.st === 1 ? 1 : 0, 1 - Math.exp(-dt * 4)));
        o.lean = 0.22 * sv + (i ? 0 : 0.07) + (rough ? 0.25 : 0);
        o.nod = 0.3 * sv + 0.05;
        o.pour = i ? sv * (0.6 + 0.4 * Math.sin(G.t * 1.4 + i)) : 0;
        /* looks at whoever stands close */
        let a = 0;
        if (Math.abs(c.y - o.y) < 1 && Math.hypot(c.x - o.x, c.z - o.z) < 3 && !sv) {
          a = Math.atan2(-(c.x - o.x), -(c.z - o.z)) - o.yaw;
          a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
          if (G.t - told > 14) {
            told = G.t;
            const n = (Math.random() * say.length) | 0;
            Wk.say?.((i === 0 ? '空乘' : i === 1 ? '空乘' : '乘务长') && (Wk.lang?.() === 'en' ? sayE[n] : say[n]), 2.4);
          }
        }
        o.look = mix(o.look, a, 1 - Math.exp(-dt * 4));
        if (i === 0) {
          /* both hands on the bar, one of them giving something out while she serves */
          o.h[0].set(-0.1, 1.02, -0.36);
          o.h[1].set(mix(0.1, 0.16, sv), mix(1.02, 1.12 + 0.05 * Math.sin(G.t * 2), sv), mix(-0.36, -0.5, sv));
        } else {
          o.h[0].set(rough ? -0.3 : -0.12, rough ? 1.25 : mix(0.001, 1.02, sv), -0.3);
          o.h[1].set(0.17, mix(1.12, 1.2, sv), mix(-0.3, -0.48, sv));
        }
      }
    for (const o of Cw.L) pose(o, dt);
    /* the trolley in front of her, brakes on when it gets rough */
    {
      const o = Cw.L[0];
      Cw.cv = (Cw.cv || 0) + ((o.dir < 0 ? 0 : Math.PI) - (Cw.cv || 0)) * (1 - Math.exp(-dt * 2.5));
      const j = Cw.rough * 0.006;
      cart.position.set(o.x + Math.sin(G.t * 31) * j, o.y, o.z + o.dir * 0.82 + Math.sin(G.t * 23) * j);
      cart.rotation.set(0, Cw.cv, Math.sin(G.t * 19) * j * 1.2);
      if (dt > 0 && Cw.rough > 0.3 && Math.random() < dt * 5 * Cw.rough && Math.abs(c.y - o.y) < 1) Snd.clink?.(clamp(1 - Math.abs(c.z - o.z) / 14, 0, 1) * Cw.rough);
    }
    /* tables and cups near the eye */
    let n = 0,
      ns = 0;
    const hl = Cw.rough > 0.9;
    for (const s of Wr.seats) {
      if (!s.cup || s.out || s.gone || n >= NC) continue;
      const dx = s.x - c.x,
        dz = s.z - c.z,
        dy = s.y - (c.y - 0);
      if (Math.abs(dy) > 1.2 || dx * dx + dz * dz > 170) continue;
      const y = s.y + 0.715,
        z = s.z - 0.6;
      m4.makeTranslation(s.x, y, z);
      tab.setMatrixAt(n, m4);
      const k = s.cup,
        sl = Cw.rough * Math.sin(G.t * (17 + k * 9) + k * 50) * 0.008;
      q0.setFromEuler(e0.set(hl ? 1.4 * k : sl * 3, k * 6, hl ? 1.5 : 0));
      m4.compose(v2.set(s.x - 0.11 + k * 0.05 + sl, y + (hl ? 0.045 : 0.008), z + 0.02 + sl), q0, one);
      cup.setMatrixAt(n, m4);
      if (hl) m4.makeScale(0, 0, 0);
      cof.setMatrixAt(n, m4);
      if (ns < NS && !hl && dx * dx + dz * dz < 14 && k > 0.35) {
        m4.makeTranslation(s.x - 0.11 + k * 0.05, y + 0.075, z + 0.02);
        stm.setMatrixAt(ns++, m4);
      }
      n++;
    }
    for (const o of [tab, cup, cof]) {
      o.count = n;
      o.instanceMatrix.needsUpdate = !0;
    }
    stm.count = ns;
    stm.instanceMatrix.needsUpdate = !0;
  };
}
