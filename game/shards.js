/* Loose bits by the thousand: torn skin, ribs, seats, bags, glass, broken concrete. Cheap ballistic bodies that bounce and settle. */
const Sh = { k: {}, L: [] };
{
  /* the numbers of a piece stand side by side in one long list, not as twenty separate things in memory: thousands of them are gone through in every picture.
     To the rest of the game a piece is still an object with x, y, z ... */
  const NF = 20;
  let slots = 0,
    PD = new Float64Array(0);
  const room = (n) => {
    const o = slots;
    slots += n;
    const D = new Float64Array(slots * NF);
    D.set(PD);
    PD = D;
    return o;
  };
  class Piece {
    constructor(i) {
      this.o = i * NF;
      this.st = 1;
      this.z0 = this.el = this.oi = this.own = 0;
      this.on = null;
      this.wi = -1;
      this.pt = this.ak = 0;
      this.rh = -99;
      this.sg = NaN;
    }
    get x() {
      return PD[this.o + 0];
    }
    set x(v) {
      PD[this.o + 0] = v;
    }
    get y() {
      return PD[this.o + 1];
    }
    set y(v) {
      PD[this.o + 1] = v;
    }
    get z() {
      return PD[this.o + 2];
    }
    set z(v) {
      PD[this.o + 2] = v;
    }
    get vx() {
      return PD[this.o + 3];
    }
    set vx(v) {
      PD[this.o + 3] = v;
    }
    get vy() {
      return PD[this.o + 4];
    }
    set vy(v) {
      PD[this.o + 4] = v;
    }
    get vz() {
      return PD[this.o + 5];
    }
    set vz(v) {
      PD[this.o + 5] = v;
    }
    get a() {
      return PD[this.o + 6];
    }
    set a(v) {
      PD[this.o + 6] = v;
    }
    get b() {
      return PD[this.o + 7];
    }
    set b(v) {
      PD[this.o + 7] = v;
    }
    get c() {
      return PD[this.o + 8];
    }
    set c(v) {
      PD[this.o + 8] = v;
    }
    get wa() {
      return PD[this.o + 9];
    }
    set wa(v) {
      PD[this.o + 9] = v;
    }
    get wb() {
      return PD[this.o + 10];
    }
    set wb(v) {
      PD[this.o + 10] = v;
    }
    get wc() {
      return PD[this.o + 11];
    }
    set wc(v) {
      PD[this.o + 11] = v;
    }
    get s() {
      return PD[this.o + 12];
    }
    set s(v) {
      PD[this.o + 12] = v;
    }
    get t() {
      return PD[this.o + 13];
    }
    set t(v) {
      PD[this.o + 13] = v;
    }
    get g0() {
      return PD[this.o + 14];
    }
    set g0(v) {
      PD[this.o + 14] = v;
    }
    get fl() {
      return PD[this.o + 15];
    }
    set fl(v) {
      PD[this.o + 15] = v;
    }
    get f() {
      return PD[this.o + 16];
    }
    set f(v) {
      PD[this.o + 16] = v;
    }
    get gy() {
      return PD[this.o + 17];
    }
    set gy(v) {
      PD[this.o + 17] = v;
    }
    get sg() {
      return PD[this.o + 18];
    }
    set sg(v) {
      PD[this.o + 18] = v;
    }
  }
  const MAX = 3400,
    rn = () => Math.random() - 0.5,
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    sc = V3(),
    c0 = new THREE.Color();
  const sheet = (seed) => {
    const R = RNG(seed),
      n = 9,
      p = [],
      I = [],
      P = [],
      C = [];
    const kx = (R() - 0.5) * 1.6,
      kz = (R() - 0.5) * 1.3,
      H = (x, z) => kx * x * x * 0.6 + kz * z * z * 0.6 + 0.07 * Math.sin(x * 7 + seed) + 0.06 * Math.sin(z * 8);
    for (let i = 0; i < n; i++) {
      const a = ((i + R() * 0.7) / n) * TAU,
        r = 0.32 + R() * 0.42;
      P.push([Math.cos(a) * r, Math.sin(a) * r * 0.75]);
    }
    p.push(0, H(0, 0), 0);
    for (const f of [0.5, 1])
      for (const v of P) p.push(v[0] * f, H(v[0] * f, v[1] * f) + (f === 1 ? (R() - 0.5) * 0.16 : 0), v[1] * f);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      I.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + i, 1 + j, 1 + n + j, 1 + n + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        p.filter((_, i) => i % 3 !== 1),
        2,
      ),
    );
    g.setIndex(I);
    const h = g.toNonIndexed();
    h.computeVertexNormals();
    h.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(new Float32Array(h.attributes.position.count * 3).fill(1), 3),
    );
    void C;
    return h;
  };
  /* broken concrete: a piece of slab with a ragged outline, torn sides and bent reinforcement; 0 a plate, 1 a thick block, 2 a lump */
  const rock = (seed, kind) => {
    const R = RNG(seed),
      n = kind === 2 ? 9 : 11,
      T = [0.24, 0.52, 0.7][kind] * (0.9 + R() * 0.2),
      rows = [0, 0.34, 0.68, 1],
      P = [],
      pos = [],
      col = [],
      out = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + (R() - 0.5) * 0.62) / n) * TAU,
        r = (kind === 2 ? 0.42 : 0.5) * (0.62 + R() * 0.52);
      out.push([Math.cos(a) * r * 1.16, Math.sin(a) * r * 0.86]);
    }
    for (const u of rows)
      for (let i = 0; i < n; i++) {
        const e = u === 0 || u === 1 ? (kind === 2 ? 0.8 : 0.97) : 1.04,
          k = e + (R() - 0.5) * (kind === 2 ? 0.34 : 0.2);
        P.push([
          out[i][0] * k + (R() - 0.5) * 0.05,
          (u - 0.5) * T + (u === 1 && kind < 2 ? 0 : (R() - 0.5) * (kind === 2 ? 0.2 : 0.055)),
          out[i][1] * k + (R() - 0.5) * 0.05,
        ]);
      }
    const tri = (a, c, d, v) => {
      for (const q of [a, c, d]) pos.push(...q);
      for (let i = 0; i < 3; i++) col.push(v[0], v[1], v[2]);
    };
    const g = (v) => [v, v * 0.985, v * 0.955];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          A = P[j * n + i],
          B = P[j * n + k],
          C = P[(j + 1) * n + i],
          D = P[(j + 1) * n + k];
        if (R() < 0.5) {
          tri(A, C, B, g(0.62 + R() * 0.36));
          tri(B, C, D, g(0.62 + R() * 0.36));
        } else {
          tri(A, C, D, g(0.62 + R() * 0.36));
          tri(A, D, B, g(0.62 + R() * 0.36));
        }
      }
    const m0 = [0, -T / 2 - (R() - 0.3) * 0.06, 0],
      m1 = [0.03, T / 2 + (kind === 2 ? 0.05 : 0), 0.02];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri(m0, P[i], P[k], g(0.7 + R() * 0.2));
      tri(m1, P[3 * n + k], P[3 * n + i], kind === 2 ? g(0.7 + R() * 0.3) : g(1.12));
    }
    /* reinforcement: thin, rusty, bent where it pulled out */
    const rod = (y, z, l, r, bend) => {
      const q = [];
      for (let i = 0; i <= 5; i++) {
        const u = i / 5,
          x = (u - 0.5) * l,
          o = Math.max(0, Math.abs(x) - 0.46);
        q.push([x, y + bend * o * o * 3.2, z + bend * 0.7 * o * o * 2.4]);
      }
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU,
            c = ((k + 1) / 3) * TAU,
            f = (v, t) => [v[0], v[1] + Math.cos(t) * r, v[2] + Math.sin(t) * r],
            v = [0.42 + R() * 0.12, 0.24, 0.15];
          tri(f(q[i], a), f(q[i + 1], a), f(q[i + 1], c), v);
          tri(f(q[i], a), f(q[i + 1], c), f(q[i], c), v);
        }
    };
    if (kind < 2)
      for (let i = 0; i < (kind ? 2 : 3); i++) rod((R() - 0.5) * T * 0.4, -0.26 + i * (kind ? 0.36 : 0.25) + R() * 0.06, 1.15 + R() * 0.6, 0.013, (R() - 0.5) * 2.4);
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    h.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    h.computeVertexNormals();
    return h;
  };
  const merge = (...b) => {
    const m = new Wr.Mesh2();
    for (const a of b) m.box(...a);
    const g = m.geo().toNonIndexed();
    g.computeVertexNormals();
    return g;
  };
  Sh.init = () => {
    const back = (c) => {
      const m = new THREE.MeshStandardMaterial({
        vertexColors: !0,
        roughness: 0.4,
        metalness: 0.35,
        side: THREE.DoubleSide,
        ...c,
      });
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.2,.22,.1)*(.4+diffuseColor.r);',
          )
          .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.;');
      };
      m.customProgramCacheKey = () => 'sh';
      return m;
    };
    const skin = (() => {
        const m = new THREE.MeshStandardMaterial({
          vertexColors: !0,
          map: Jet.M.skin.map,
          roughness: 0.36,
          metalness: 0.2,
          side: THREE.DoubleSide,
        });
        m.onBeforeCompile = (s) => {
          s.vertexShader =
            'attribute vec4 iU;varying float vBu;\n' +
            s.vertexShader.replace(
              '#include <uv_vertex>',
              '#include <uv_vertex>\nvMapUv=uv*vec2(.01422,.0488)*iU.z+iU.xy;vBu=iU.w;',
            );
          s.fragmentShader =
            'varying float vBu;\n' +
            s.fragmentShader
              .replace(
                '#include <color_fragment>',
                '#include <color_fragment>\nif(!gl_FrontFacing){vec2 g=vMapUv*vec2(70.3,20.5);float fr=smoothstep(.42,.48,abs(fract(g.x/.52)-.5)),st=smoothstep(.4,.48,abs(fract(g.y/.24)-.5));diffuseColor.rgb=mix(vec3(.27,.3,.14),vec3(.11,.13,.05),max(fr,st*.7));}diffuseColor.rgb*=1.-vBu;',
              )
              .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.;');
        };
        m.customProgramCacheKey = () => 'shs';
        return m;
      })(),
      solid = back({ roughness: 0.8, metalness: 0.05 }),
      con = back({ roughness: 0.95, metalness: 0 });
    for (const m of [solid, con]) {
      const c = m === con;
      m.onBeforeCompile = (s) => {
        if (c) {
          /* sand, gravel and pores, the same size on every piece */
          s.vertexShader =
            'varying vec3 vLp;\n' +
            s.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nvLp=position;\n#ifdef USE_INSTANCING\nvLp*=length(instanceMatrix[0].xyz);vLp+=float(gl_InstanceID%64)*3.7;\n#endif',
            );
          s.fragmentShader =
            'varying vec3 vLp;float ch(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
            s.fragmentShader.replace(
              '#include <color_fragment>',
              '#include <color_fragment>\n{float fw=length(fwidth(vLp)),a=cn(vLp*4.),b=cn(vLp*17.),d=cn(vLp*46.);float k=.7+.34*a+.26*(b-.5)*smoothstep(.12,.02,fw)+.3*(d-.5)*smoothstep(.04,.008,fw);k*=1.-.32*smoothstep(.72,.8,cn(vLp*92.+a*3.))*smoothstep(.016,.004,fw);k*=.9+.2*smoothstep(.35,.65,cn(vLp*vec3(2.1,7.,2.3)+9.));diffuseColor.rgb*=k;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.99,.9),a);}',
            );
        }
        s.fragmentShader = s.fragmentShader.replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\ngl_FragColor.a=1.;',
        );
      };
      m.customProgramCacheKey = () => (c ? 'sh3' : 'sh2');
    }
    const al = COL('#c4c9cc'),
      pr = COL('#8d9560'),
      bl = COL('#24406f'),
      w = COL('#ffffff'),
      dk = COL('#33383c'),
      hd = COL('#e9e6e0');
    const add = (Sh.reg = (k, g, m, n, o) => {
      const a = new THREE.InstancedMesh(g, m, n);
      a.count = 0;
      a.frustumCulled = !1;
      a.castShadow = !!o?.sh;
      a.receiveShadow = !0;
      a.setColorAt(0, w);
      a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      G.scene.add(a);
      Sh.k[k] = { m: a, n, L: [], d: !0, o0: room(n), sh: undefined, u: undefined, flat: undefined, flut: undefined, base: undefined, w: undefined, cd: undefined, ...o };
    });
    for (let i = 0; i < 6; i++) {
      const g = sheet(11 + i * 7),
        n = G.level ? 950 : 300;
      g.setAttribute('iU', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      add('s' + i, g, skin, n, { sh: 1, vt: i < 4 ? 24 : 18, r: 0.1, u: g.attributes.iU });
    }
    Sh.uv = [];
    const R0 = RNG(3),
      th = (s, y) => {
        let a = 0,
          b = Math.PI;
        for (let i = 0; i < 18; i++) {
          const m = (a + b) / 2;
          Jet.sect(s, m)[1] > y ? (a = m) : (b = m);
        }
        return (a + b) / 2;
      };
    for (let i = 0; i < 400; i++) {
      const s = 5 + R0() * 60,
        q = R0();
      let t =
        q < 0.42
          ? th(s, 0.42 + (R0() - 0.5) * 0.8)
          : q < 0.52 && s < 24
            ? th(s, 3.5)
            : q < 0.62
              ? th(clamp(s, 20, 34), 1.9 + (R0() - 0.5))
              : R0() * Math.PI;
      if (R0() < 0.5) t = TAU - t;
      Sh.uv.push([s / 70.3, 1 - t / TAU]);
    }
    add(
      'beam',
      merge([0, 0, 0, 0.09, 0.16, 1.6, pr], [0, 0.09, 0, 0.2, 0.02, 1.6, pr], [0, -0.09, 0, 0.2, 0.02, 1.3, al]),
      solid,
      900,
      { sh: 1, vt: 45, r: 0.12 },
    );
    add(
      'rib',
      (() => {
        const m = new Wr.Mesh2(),
          n = 8;
        for (let i = 0; i < n; i++) {
          const a = -0.45 + (i / n) * 0.9,
            b = -0.45 + ((i + 1) / n) * 0.9,
            r = 1.9,
            f = (t, q, z) => [Math.sin(t) * q, Math.cos(t) * q - r, z];
          m.quad(f(a, r, 0), f(b, r, 0), f(b, r - 0.13, 0), f(a, r - 0.13, 0), pr);
          m.quad(f(a, r - 0.13, 0), f(b, r - 0.13, 0), f(b, r - 0.13, 0.07), f(a, r - 0.13, 0.07), pr);
          m.quad(f(a, r, 0), f(b, r, 0), f(b, r, -0.05), f(a, r, -0.05), al);
        }
        const g = m.geo().toNonIndexed();
        g.computeVertexNormals();
        return g;
      })(),
      solid,
      700,
      { sh: 1, vt: 36, r: 0.12 },
    );
    add(
      'liner',
      (() => {
        const g = new THREE.CylinderGeometry(1.6, 1.6, 0.9, 5, 1, !0, 0, 0.62).toNonIndexed();
        g.translate(-0.48, 0, -1.5);
        g.rotateX(1.2);
        g.computeVertexNormals();
        g.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
        );
        return g;
      })(),
      solid,
      620,
      { sh: 1, vt: 18, r: 0.12 },
    );
    add('insul', sheet(91), solid, 520, { vt: 9, r: 0.08 });
    add(
      'blade',
      (() => {
        const g = new THREE.BoxGeometry(0.26, 0.02, 1.05, 1, 1, 6),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const z = p.getZ(i),
            a = z * 0.9,
            x = p.getX(i),
            y = p.getY(i);
          p.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
        }
        const h = g.toNonIndexed();
        h.computeVertexNormals();
        h.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(new Float32Array(h.attributes.position.count * 3).fill(1), 3),
        );
        return h;
      })(),
      back({ roughness: 0.25, metalness: 0.9 }),
      260,
      { vt: 60, r: 0.05 },
    );
    add(
      'cable',
      (() => {
        const c = new THREE.CatmullRomCurve3(
            [
              [0, 0, -1],
              [0.25, 0.1, -0.5],
              [-0.1, 0.2, 0],
              [0.2, 0, 0.5],
              [0, 0.15, 1.1],
            ].map((a) => V3(...a)),
          ),
          g = new THREE.TubeGeometry(c, 14, 0.022, 4).toNonIndexed();
        g.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
        );
        return g;
      })(),
      solid,
      420,
      { vt: 26, r: 0.06 },
    );
    add(
      'seat',
      merge(
        [0, -0.1, 0, 0.47, 0.13, 0.48, bl],
        [0, 0.3, 0.22, 0.45, 0.72, 0.11, bl],
        [0, 0.66, 0.24, 0.3, 0.16, 0.08, hd],
        [0, -0.3, 0.05, 0.36, 0.3, 0.06, dk],
      ),
      solid,
      480,
      { sh: 1, vt: 38, r: 0.35 },
    );
    add('bag', merge([0, 0, 0, 0.42, 0.62, 0.26, w]), solid, 360, { sh: 1, vt: 36, r: 0.25 });
    {
      const [g, m] = Gs.body();
      add('glass', g, m, G.level ? 2800 : 700, { vt: 15, r: 0.02, flat: 1 });
      Sh.k.glass.m.renderOrder = 8;
      Sh.k.glass.m.receiveShadow = !1;
    }
    for (let i = 0; i < 3; i++) add('c' + i, rock(40 + i * 9, i), con, G.level ? 1500 : 400, { sh: 1, vt: 60, r: 0.4 });
    add(
      'bar',
      merge(
        [0, 0, 0, 0.03, 0.03, 1.8, COL('#7a4a30')],
        [0.12, 0.02, 0.1, 0.03, 0.03, 1.5, COL('#6b4028')],
        [-0.13, -0.02, -0.1, 0.03, 0.03, 1.6, COL('#7a4a30')],
        [0, 0.03, 0.4, 0.4, 0.025, 0.025, COL('#6b4028')],
        [0, 0.03, -0.3, 0.4, 0.025, 0.025, COL('#6b4028')],
      ),
      solid,
      620,
      { vt: 40, r: 0.1 },
    );
  };
  /* whole recognisable parts: a piece of cabin wall with its windows, a row of seats, a cargo container, a wheel */
  Sh.parts = () => {
    const m0 = new THREE.MeshStandardMaterial({
      vertexColors: !0,
      roughness: 0.5,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    m0.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
    };
    m0.customProgramCacheKey = () => 'sh2';
    const C = COL,
      mk = (f) => {
        const m = new Wr.Mesh2();
        f(m);
        const g = m.geo().toNonIndexed();
        g.computeVertexNormals();
        return g;
      },
      f1 = G.level > 1 ? 1 : 0.5,
      reg = (k, n, f, o) => Sh.reg(k, mk(f), m0, Math.ceil(n * f1), { sh: 1, ...o });
    const wh = C('#e3e4e1'),
      gr = C('#a9afb2'),
      pr = C('#8d9560'),
      pd = C('#5f673c'),
      dk = C('#1b1f22'),
      al = C('#b9bfc2'),
      bl = C('#24406f'),
      hd = C('#e9e6e0');
    /* curved shell: r radius, a0..a1 arc, L length, holes: function(i,j) says skip */
    const shell = (m, r, a0, a1, L, na, nz, out, inn, sd, skip) => {
      const R = RNG(sd),
        ja = [],
        jb = [];
      for (let i = 0; i <= nz; i++) {
        ja.push(a0 + (R() - 0.3) * 0.05 * (R() < 0.4 ? 2.4 : 1));
        jb.push(a1 - (R() - 0.3) * 0.05 * (R() < 0.4 ? 2.4 : 1));
      }
      const jz = [...Array(na + 1)].map(() => [(R() - 0.4) * 0.22, (R() - 0.4) * 0.22]);
      const P = (i, j, q) => {
        const t = mix(ja[j], jb[j], i / na),
          z = mix(-L / 2 + jz[i][0], L / 2 - jz[i][1], j / nz),
          w = 0.035 * Math.sin(i * 2.1 + j * 1.7 + sd);
        return [Math.sin(t) * (q + w), Math.cos(t) * (q + w) - r * Math.cos((a0 + a1) / 2), z];
      };
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < na; i++) {
          if (skip?.(i, j)) continue;
          m.quad(P(i, j + 1, r), P(i + 1, j + 1, r), P(i + 1, j, r), P(i, j, r), out);
          m.quad(P(i, j, r - 0.025), P(i + 1, j, r - 0.025), P(i + 1, j + 1, r - 0.025), P(i, j + 1, r - 0.025), inn);
        }
      return P;
    };
    const frames = (m, r, a0, a1, L, n, zs, c) => {
      for (const z of zs)
        for (let i = 0; i < n; i++) {
          const s = mix(a0, a1, i / n),
            t = mix(a0, a1, (i + 1) / n),
            y = r * Math.cos((a0 + a1) / 2),
            f = (a, q) => [Math.sin(a) * q, Math.cos(a) * q - y, z];
          m.quad(f(s, r - 0.03), f(t, r - 0.03), f(t, r - 0.15), f(s, r - 0.15), c);
        }
      void L;
    };
    for (const v of [0, 1])
      reg(
        'wallp' + v,
        90,
        (m) => {
          const nz = v ? 12 : 16,
            L = v ? 1.55 : 2.06,
            win = (i, j) => i >= 4 && i <= 5 && j % 4 >= 1 && j % 4 <= 2;
          shell(m, 3.25, 0.95, 1.72, L, 9, nz, wh, pr, 5 + v * 7, win);
          frames(m, 3.25, 0.97, 1.7, L, 8, v ? [-0.52, 0, 0.52] : [-1, -0.51, 0, 0.51, 1], pd);
          for (let j = 0; j < (v ? 3 : 4); j++) {
            const z = -L / 2 + ((j + 0.5) * L) / (v ? 3 : 4);
            for (const [y, h] of [
              [0.33, 0.03],
              [-0.33, 0.03],
            ])
              (void y, h);
            const t = 1.335,
              y0 = 3.25 * Math.cos(1.335);
            const p = [Math.sin(t) * 3.24, Math.cos(t) * 3.24 - y0];
            m.box(p[0] - 0.01, p[1] + 0.19, z, 0.05, 0.035, 0.3, gr);
            m.box(p[0] - 0.01, p[1] - 0.2, z, 0.05, 0.035, 0.3, gr);
          }
          for (const a of [1.05, 1.16, 1.52, 1.63])
            m.box(Math.sin(a) * 3.2, Math.cos(a) * 3.2 - 3.25 * Math.cos(1.335), 0, 0.05, 0.03, L * 0.9, pd);
        },
        { vt: 26, r: 0.18, flat: 1 },
      );
    Sh.reg(
      'row3',
      Cab.row(),
      Jet.lib.patch(new THREE.MeshStandardMaterial({ map: Hm.map, vertexColors: !0, roughness: 0.8, side: THREE.DoubleSide })),
      Math.ceil(150 * f1),
      { sh: 1, vt: 42, r: 0.38 },
    );
    reg(
      'uld',
      44,
      (m) => {
        const a = C('#c3c8ca'),
          e = C('#7d858a'),
          q = (p, c) => m.quad(...p, c),
          w = 1.56,
          h = 1.6,
          d = 1.5,
          o = [
            [-0.78, -0.8],
            [0.42, -0.8],
            [0.95, -0.2],
            [0.95, 0.8],
            [-0.78, 0.8],
          ];
        for (let i = 0; i < 5; i++) {
          const A = o[i],
            B = o[(i + 1) % 5];
          q(
            [
              [A[0], A[1], -d / 2],
              [B[0], B[1], -d / 2],
              [B[0], B[1], d / 2],
              [A[0], A[1], d / 2],
            ],
            i === 2 ? C('#b7bcbf') : a,
          );
          m.box(
            (A[0] + B[0]) / 2,
            (A[1] + B[1]) / 2,
            d / 2,
            Math.abs(A[0] - B[0]) + 0.07,
            Math.abs(A[1] - B[1]) * 0.0 + 0.07,
            0.07,
            e,
          );
          m.box(A[0], A[1], 0, 0.08, 0.08, d, e);
        }
        for (const z of [-d / 2, d / 2]) {
          q(
            [
              [o[0][0], o[0][1], z],
              [o[1][0], o[1][1], z],
              [o[2][0], o[2][1], z],
              [o[3][0], o[3][1], z],
            ],
            z > 0 ? C('#3f6d9e') : a,
          );
          q(
            [
              [o[0][0], o[0][1], z],
              [o[3][0], o[3][1], z],
              [o[4][0], o[4][1], z],
              [o[0][0], o[0][1], z],
            ],
            z > 0 ? C('#3f6d9e') : a,
          );
        }
        for (let i = 0; i < 4; i++) m.box(-0.6 + i * 0.42, 0.1, d / 2 + 0.03, 0.04, 1.35, 0.03, e);
        void w;
        void h;
      },
      { vt: 48, r: 0.62 },
    );
    reg(
      'cart',
      46,
      (m) => {
        m.box(0, 0.02, 0, 0.3, 0.98, 0.8, al);
        m.box(0, 0.55, 0, 0.31, 0.05, 0.82, C('#8d9498'));
        m.box(0, 0.02, 0.41, 0.26, 0.86, 0.02, C('#b03036'));
        m.box(0, 0.42, 0.43, 0.18, 0.04, 0.03, dk);
        for (const x of [-0.11, 0.11]) for (const z of [-0.33, 0.33]) m.cyl(x, -0.52, z, 0.05, 0.03, 8, dk, 'x');
      },
      { vt: 52, r: 0.3 },
    );
    reg(
      'tyre',
      40,
      (m) => {
        const n = 18,
          pr2 = [
            [0.34, -0.2],
            [0.52, -0.23],
            [0.61, -0.17],
            [0.62, 0],
            [0.61, 0.17],
            [0.52, 0.23],
            [0.34, 0.2],
          ];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU,
            f = (t, p) => [p[1], Math.sin(t) * p[0], Math.cos(t) * p[0]];
          for (let k = 0; k < 6; k++)
            m.quad(
              f(a, pr2[k]),
              f(b, pr2[k]),
              f(b, pr2[k + 1]),
              f(a, pr2[k + 1]),
              k === 2 || k === 3 ? C('#1c1d1e') : C('#17181a'),
            );
        }
        m.cyl(0, 0, 0, 0.34, 0.34, 14, C('#a5abae'), 'x', 0.34);
        m.cyl(0, 0, 0, 0.13, 0.44, 10, C('#6d7377'), 'x', 0.13);
      },
      { vt: 62, r: 0.24 },
    );
    reg(
      'bin',
      110,
      (m) => {
        const c = C('#d6d8d5'),
          n = 5,
          P = (i, z) => {
            const a = -0.4 + (i / n) * 1.9;
            return [Math.cos(a) * 0.42, Math.sin(a) * 0.32, z];
          };
        for (let i = 0; i < n; i++) m.quad(P(i, -0.75), P(i + 1, -0.75), P(i + 1, 0.75), P(i, 0.75), c);
        m.quad([-0.35, -0.22, -0.75], [0.39, -0.13, -0.75], [0.39, -0.13, 0.75], [-0.35, -0.22, 0.75], C('#b9bdbb'));
        m.quad([-0.35, -0.22, -0.75], [-0.35, 0.3, -0.75], [-0.35, 0.3, 0.75], [-0.35, -0.22, 0.75], pd);
        m.box(0.42, -0.05, 0, 0.03, 0.05, 0.16, dk);
        for (const z of [-0.74, 0, 0.74]) m.box(0, 0.02, z, 0.7, 0.42, 0.03, C('#aeb3b1'));
      },
      { vt: 26, r: 0.3 },
    );
    reg(
      'floorp',
      130,
      (m) => {
        const R = RNG(8);
        m.box(0, 0, 0, 1.5, 0.05, 1.1, C('#59606a'));
        m.box(0, -0.035, 0, 1.46, 0.03, 1.06, C('#c4b27a'));
        for (const x of [-0.45, 0.45]) m.box(x, 0.035, 0, 0.07, 0.03, 1.16, al);
        m.box(0, -0.12, -0.3, 1.7, 0.16, 0.06, pr);
        if (R() < 2) m.box(0.2, -0.12, 0.3, 1.3, 0.16, 0.06, pr);
      },
      { vt: 30, r: 0.14, flat: 1 },
    );
    reg(
      'cowlp',
      34,
      (m) => {
        shell(m, 1.55, -0.7, 0.75, 2.5, 8, 6, wh, al, 21);
        for (const z of [-1, 0, 1])
          for (let i = 0; i < 8; i++) {
            const a = -0.66 + (i / 8) * 1.36,
              b = -0.66 + ((i + 1) / 8) * 1.36,
              f = (t, q) => [Math.sin(t) * q, Math.cos(t) * q - 1.55, z];
            m.quad(f(a, 1.52), f(b, 1.52), f(b, 1.42), f(a, 1.42), C('#8c9296'));
          }
      },
      { vt: 30, r: 0.3, flat: 1 },
    );
    reg(
      'flapp',
      46,
      (m) => {
        const P = [
          [-0.55, -0.02],
          [-0.4, 0.09],
          [0, 0.12],
          [0.55, 0.01],
          [0, -0.06],
        ];
        for (let i = 0; i < 5; i++) {
          const A = P[i],
            B = P[(i + 1) % 5];
          m.quad([-1.5, A[1], A[0]], [-1.5, B[1], B[0]], [1.4, B[1], B[0]], [1.4, A[1], A[0]], i < 3 ? wh : gr);
        }
        for (const x of [-1.1, -0.3, 0.5, 1.2]) m.box(x, 0.03, 0, 0.03, 0.12, 0.9, pr);
        m.box(1.5, 0.02, -0.1, 0.3, 0.05, 0.06, al);
        m.box(-1.6, 0, 0.1, 0.35, 0.05, 0.05, al);
      },
      { vt: 34, r: 0.14, flat: 1 },
    );
    /* whole parts burst out where the cabin opens */
    Sh.big = (p, v, a, sp = 9) => {
      if (Sh.live > Bd.shm * 1.1) return;
      const go = (k, n) => {
        const c = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
        if (c) Sh.bits(k, p, v, c, sp, { r: 4, w: 6 });
      };
      go('wallp0', a * 1.6);
      go('wallp1', a * 1.7);
      go('row3', a * 2.2);
      go('bin', a * 1.6);
      go('floorp', a * 2);
      go('uld', a * 0.5);
      go('cart', a * 0.45);
    };
  };
  /* A hundred and thirty kinds of small things were a hundred and thirty orders to the card, more than all the rest of a picture together (and again as many for the shadows).
     All kinds of one material become one mesh here: their corners one after the other, each with the number of its kind's first place (kd); where the things are stands in one
     picture (tMI, four points each: the matrix, and in its three empty corners the colour); one order draws them all (WEBGL_multi_draw). Browsers without it go on as before */
  const FU = { L: [], t: null, D: null, w: 256, row: null };
  Sh.fuse = (R) => {
    const gl = R.getContext(),
      mx = gl.getExtension('WEBGL_multi_draw'),
      by = new Map();
    if (!mx || !mx.multiDrawArraysInstancedWEBGL || window.noFuse) return;
    for (const k in Sh.k) {
      const K = Sh.k[k],
        g = K.m.geometry,
        mt = K.m.material,
        A = g.attributes;
      if (K.u || Array.isArray(mt) || mt.transparent || !A.color || A.color.itemSize !== 3 || A.position.isInterleavedBufferAttribute || Object.keys(A).some((q) => !['position', 'normal', 'color', 'uv'].includes(q)))
        continue;
      const id = mt.uuid + (K.m.castShadow ? 1 : 0) + (A.uv && mt.map ? 'u' : '');
      by.has(id) ? by.get(id).push(K) : by.set(id, [K]);
    }
    let N = 0;
    for (const [id, L] of by) {
      if (L.length < 3) {
        by.delete(id);
        continue;
      }
      for (const K of L) (K.b0 = N), (N += K.n);
    }
    if (!N) return;
    const PER = FU.w / 4,
      H = Math.ceil(N / PER),
      D = (FU.D = new Float32Array(FU.w * H * 4)),
      t = (FU.t = new THREE.DataTexture(D, FU.w, H, THREE.RGBAFormat, THREE.FloatType));
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = !1;
    t.needsUpdate = !0;
    R.initTexture(t);
    FU.gl = gl;
    FU.R = R;
    FU.row = new Uint8Array(H);
    const put = (m) => {
      const f = m.onBeforeCompile,
        key = m.customProgramCacheKey.bind(m);
      return [
        (s, r) => {
          f.call(m, s, r);
          s.uniforms.tMI = { value: t };
          s.vertexShader =
            '#define USE_INSTANCING\n#define USE_INSTANCING_COLOR\nuniform highp sampler2D tMI;attribute float kd;mat4 instanceMatrix;vec3 instanceColor;\n' +
            s.vertexShader.replace(
              /void\s+main\s*\(\s*\)\s*\{/,
              (q) =>
                q +
                `{int mk=int(kd+.5)+gl_InstanceID;ivec2 mc=ivec2((mk%${PER})*4,mk/${PER});vec4 m0=texelFetch(tMI,mc,0),m1=texelFetch(tMI,mc+ivec2(1,0),0),m2=texelFetch(tMI,mc+ivec2(2,0),0),m3=texelFetch(tMI,mc+ivec2(3,0),0);instanceColor=vec3(m0.w,m1.w,m2.w);m0.w=m1.w=m2.w=0.;instanceMatrix=mat4(m0,m1,m2,m3);}`,
            );
        },
        () => 'fu' + key(),
      ];
    };
    for (const L of by.values()) {
      const m0 = L[0].m.material,
        uv = !!(L[0].m.geometry.attributes.uv && m0.map),
        G0 = L.map((K) => (K.m.geometry.index ? K.m.geometry.toNonIndexed() : K.m.geometry)),
        n = G0.reduce((a, g) => a + g.attributes.position.count, 0),
        P = new Float32Array(n * 3),
        Q = new Float32Array(n * 3),
        C = new Float32Array(n * 3),
        U = uv ? new Float32Array(n * 2) : null,
        B = new Float32Array(n),
        first = [],
        cnt = [];
      let o = 0;
      L.forEach((K, i) => {
        const A = G0[i].attributes,
          c = A.position.count;
        for (let j = 0; j < c; j++) {
          const q = (o + j) * 3;
          for (const [a, T] of [[A.position, P], [A.normal, Q], [A.color, C]]) (T[q] = a.getX(j)), (T[q + 1] = a.getY(j)), (T[q + 2] = a.getZ(j));
          if (U) (U[(o + j) * 2] = A.uv.getX(j)), (U[(o + j) * 2 + 1] = A.uv.getY(j));
          B[o + j] = K.b0;
        }
        first.push(o);
        cnt.push(c);
        o += c;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setAttribute('kd', new THREE.BufferAttribute(B, 1));
      const m = m0.clone();
      if (m0.uniforms) m.uniforms = m0.uniforms;
      [m.onBeforeCompile, m.customProgramCacheKey] = put(m0);
      const M = new THREE.Mesh(g, m);
      M.frustumCulled = !1;
      M.castShadow = L[0].m.castShadow;
      M.receiveShadow = !0;
      if (M.castShadow) {
        const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        [d.onBeforeCompile, d.customProgramCacheKey] = put(d);
        M.customDepthMaterial = d;
      }
      M.isMI = !0;
      M.mx = mx;
      M.mf = new Int32Array(L.length);
      M.mc = new Int32Array(L.length);
      M.mi = new Int32Array(L.length);
      M.mn = 0;
      G.scene.add(M);
      L.forEach((K, i) => {
        const old = K.m,
          f = { count: 0, geometry: old.geometry, material: m0, castShadow: old.castShadow };
        f.instanceMatrix = { array: D.subarray(K.b0 * 16, (K.b0 + K.n) * 16), updateRanges: [], _updateRange: { count: -1 }, needsUpdate: !1 };
        G.scene.remove(old);
        old.dispose();
        K.m = f;
        K.fu = M;
      });
      FU.L.push({ M, L, first, cnt });
    }
  };
  /* before a picture: what has moved goes over, and how many there are of each */
  Sh.flush = () => {
    if (!FU.t) return;
    const row = FU.row,
      PER = FU.w / 4;
    let any = 0;
    for (const { M, L, first, cnt } of FU.L) {
      let n = 0;
      for (let i = 0; i < L.length; i++) {
        const K = L[i],
          I = K.m.instanceMatrix;
        if (K.m.count > 0) {
          M.mf[n] = first[i];
          M.mc[n] = cnt[i];
          M.mi[n++] = K.m.count;
        }
        if (!I.needsUpdate) continue;
        I.needsUpdate = !1;
        any = 1;
        for (const r of I.updateRanges) row.fill(1, ((K.b0 + r.start / 16) / PER) | 0, (((K.b0 + (r.start + r.count - 1) / 16) / PER) | 0) + 1);
        I.updateRanges.length = 0;
      }
      M.mn = n;
      M.visible = n > 0;
    }
    if (!any) return;
    const gl = FU.gl,
      w = FU.w;
    FU.R.state.bindTexture(gl.TEXTURE_2D, FU.R.properties.get(FU.t).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (let y = 0; y < row.length; y++) {
      if (!row[y]) continue;
      let e = y + 1;
      /* two rows that have not changed in between are cheaper sent than a new order */
      while (e < row.length && (row[e] || row[e + 1] || row[e + 2])) e++;
      row.fill(0, y, e);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, e - y, gl.RGBA, gl.FLOAT, FU.D, y * w * 4);
      y = e - 1;
    }
  };
  Sh.clear = () => {
    for (const k in Sh.k) {
      Sh.k[k].L.length = 0;
      Sh.k[k].m.count = 0;
      Sh.k[k].w = 0;
      Sh.k[k].cd?.fill(0);
    }
  };
  /* p, v: where and how fast; o: size, spread, colour, burning, spin */
  const DUM = {},
    GR = { glass: 'glass', paper: 'fluff', cloth: 'fluff', curt: 'fluff', insul: 'fluff', tile: 'stone', wallp0: 'stone', wallp1: 'stone', liner: 'fluff' };
  Sh.nw = 0;
  Sh.add = (k, p, v, o = {}) => {
    const K = Sh.k[k];
    if (!K) return;
    const L = K.L;
    let b;
    /* more than this nobody can take in, and the machine neither: what is small then flies as a grain, worked out by the graphics card */
    if (!o.park && !o.fire) {
      const cap = G.level > 1 ? (G.phys > 6 ? 5200 : 9000) : G.level ? 3600 : 1800,
        f = (Sh.live + Sh.nw) / cap;
      if (f > 0.55 && Math.random() < (f - 0.55) * (o.s > 1.6 ? 0.9 : 2.2)) {
        if (Math.random() < 0.5) Gt.burst(GR[k] || (k[0] === 'c' ? 'stone' : k[0] === 's' ? 'skin' : 'dark'), p, v, 2, 1.5, { r: 0.6 });
        return DUM;
      }
      Sh.nw++;
    }
    if (L.length < K.n) {
      b = new Piece(K.o0 + L.length);
      L.push(b);
    } else {
      K.w = ((K.w || 0) + 1) % K.n;
      b = L[K.w];
    }
    /* cloth that is torn out is a bundle, not a board */
    const s = (o.s || 1) * (o.park ? 1 : k === 'curt' || k === 'rug' ? 0.6 : k === 'cloth' ? 0.8 : 1);
    b.x = p.x;
    b.y = p.y;
    b.z = p.z;
    b.vx = v.x;
    b.vy = v.y;
    b.vz = v.z;
    b.a = Math.random() * 6.28;
    b.b = Math.random() * 6.28;
    b.c = Math.random() * 6.28;
    const w = (o.w ?? 9) / Math.max(0.5, Math.sqrt(s));
    b.wa = rn() * w * 2;
    b.wb = rn() * w * 2;
    b.wc = rn() * w * 2;
    b.s = s;
    b.st = o.st || 1;
    b.z0 = o.park ? 3 : 0;
    b.t = b.pt = b.ak = 0;
    b.rh = -99;
    b.g0 = GY;
    b.fl = -99;
    b.f = o.fire || 0;
    b.gy = 0;
    b.el = 0;
    b.own = o.park || 0;
    b.on = null;
    if (o.park) {
      b.a = o.ax || 0;
      b.b = o.turn || 0;
      b.c = 0;
    }
    const i = K.w !== undefined && L.length >= K.n && L[K.w] === b ? K.w : L.length - 1;
    if (K.u) {
      const u = Sh.uv[(Math.random() * Sh.uv.length) | 0];
      K.u.setXYZW(
        i,
        o.uv ? o.uv[0] : u[0],
        o.uv ? o.uv[1] : u[1],
        s,
        o.burn ?? (Math.random() < 0.2 ? Math.random() * 0.8 : Math.random() * 0.12),
      );
      part8(K.u, i * 4, 4);
    }
    c0.copy(o.c || c0.setRGB(1, 1, 1));
    if (K.fu) {
      const IM = K.m.instanceMatrix,
        A = IM.array,
        q = i * 16;
      A[q + 3] = c0.r;
      A[q + 7] = c0.g;
      A[q + 11] = c0.b;
      part8(IM, q, 16);
    } else {
      K.m.setColorAt(i, c0);
      part8(K.m.instanceColor, i * 3, 3);
    }
    K.d = !0;
    (K.cd ??= new Uint8Array(K.n))[i] = 0;
    return b;
  };
  const SK = ['#ffffff', '#ffffff', '#f2f2f2'].map(COL),
    BG = ['#24324a', '#5a2230', '#2f2f31', '#7a6a4c', '#3c5a48', '#8a8d90', '#9a3b22'].map(COL),
    IN = ['#d9cfa8', '#c9c19c', '#e0dbc4'].map(COL),
    CB = ['#d8d4c8', '#8a3a20', '#23292e', '#c9a23a', '#2f5c8a'].map(COL),
    LI = ['#e4e4df', '#d5d6d2', '#c9ccd0'].map(COL),
    CO = ['#a8a39a', '#989389', '#b7b1a5', '#8b8880', '#c2b9a8'].map(COL);
  Sh.skin = (p, v, n, spread, size = 1, o = {}) => {
    if (n > 1) {
      Gt.burst('skin', p, v, n * 7, spread * 1.15, { r: o.r || 2.5 });
      Gt.burst('dark', p, v, n * 8, spread * 1.25, { r: o.r || 2.5 });
      Gt.burst('dark', p, v, n * 2, spread * 1.05, { r: o.r || 2.5, s: 3.4 });
    }
    n = Math.ceil(n * 2.2);
    for (let i = 0; i < n; i++) {
      const t = Math.random(),
        s = size * (0.35 + Math.pow(Math.random(), 2.2) * 2.6);
      Sh.add(
        's' + ((Math.random() * 6) | 0),
        {
          x: p.x + rn() * (o.r || 2.5),
          y: Math.max(p.y + rn() * (o.r || 2.5), GY + 0.2),
          z: p.z + rn() * (o.r || 2.5),
        },
        {
          x: v.x * (0.2 + t * 0.75) + rn() * spread * 2,
          y: v.y * (0.2 + t * 0.6) + (Math.random() * 0.9 - 0.2) * spread,
          z: v.z * (0.2 + t * 0.75) + rn() * spread * 2,
        },
        { s, c: o.c || SK[(Math.random() * SK.length) | 0], fire: Math.random() < (o.fire || 0) ? 1 : 0, w: 14 },
      );
    }
  };
  /* what only aircraft are made of: of these there is far more since 24.46 */
  const AIR = new Set(['insul', 'liner', 'beam', 'rib', 'cable', 'seat', 'bag', 'cowlp', 'flapp', 'blade']);
  const FINE = { glass: ['glass', 12], insul: ['fluff', 12], liner: ['fluff', 5], beam: ['dark', 5], rib: ['skin', 4], cable: ['dark', 6], bar: ['stone', 8], seat: ['fluff', 5], duct: ['skin', 6] };
  Sh.bits = (k, p, v, n, spread, o = {}) => {
    const fi = FINE[k],
      air = AIR.has(k);
    if (fi) Gt.burst(fi[0], p, v, n * fi[1] * (air && fi[0] !== 'skin' ? 5 : 1), spread * 1.15, { r: o.r || 2.5 });
    if (air) n = Math.ceil(n * 2.2);
    if (Sh.live > Bd.shm * (air ? 1.5 : 1)) n = Math.random() < 0.4 ? Math.ceil(n * 0.3) : 0;
    const cs = o.c ? null : k === 'bag' ? BG : k === 'insul' ? IN : k === 'cable' ? CB : k === 'liner' ? LI : null;
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      Sh.add(
        k,
        {
          x: p.x + rn() * (o.r || 2.5),
          y: Math.max(p.y + rn() * (o.r || 2.5), GY + 0.2),
          z: p.z + rn() * (o.r || 2.5),
        },
        {
          x: v.x * (0.2 + t * 0.75) + rn() * spread * 2,
          y: v.y * (0.2 + t * 0.6) + (Math.random() * 0.9 - 0.15) * spread,
          z: v.z * (0.2 + t * 0.75) + rn() * spread * 2,
        },
        {
          s: (o.s || 1) * (0.7 + Math.random() * 0.6),
          c: o.c || (cs ? cs[(Math.random() * cs.length) | 0] : undefined),
          fire: o.fire && Math.random() < o.fire ? 1 : 0,
          w: o.w,
        },
      );
    }
  };
  Sh.rubble = (p, v, n, spread, size = 1, o = {}) => {
    Gt.burst('stone', p, v, n * 11, spread * 1.2, { r: o.r || 4, s: 0.8 + size * 0.5 });
    if (Sh.live > Bd.shm) n = Math.random() < 0.35 ? Math.ceil(n * 0.3) : 0;
    for (let i = 0; i < n; i++) {
      const t = Math.random(),
        s = size * (0.18 + Math.pow(Math.random(), 2.6) * 2.2);
      Sh.add(
        'c' + ((Math.random() * 3) | 0),
        { x: p.x + rn() * (o.r || 4), y: Math.max(p.y + rn() * (o.r || 4), GY + 0.2), z: p.z + rn() * (o.r || 4) },
        {
          x: v.x * (0.15 + t * 0.7) + rn() * spread * 2,
          y: v.y * (0.15 + t * 0.6) + (Math.random() - 0.25) * spread,
          z: v.z * (0.15 + t * 0.7) + rn() * spread * 2,
        },
        { s, c: o.c || CO[(Math.random() * 5) | 0], w: 6 },
      );
    }
  };
  Sh.floor = (x, z) => {
    const c = City.cls(x, z);
    return c === 0 || c < 0 ? -3 : c === 6 ? Vs.h(x, z) : Gd.on ? GY - Gd.at(x, z) : GY;
  };
  let fr = 0;
  Sh.live = 0;
  /* 3, 7 and 11 are not touched: nought, or the colour (fuse) */
  const wm = (a, o, b) => {
    const c1 = Math.cos(b.a),
      s1 = Math.sin(b.a),
      c2 = Math.cos(b.b),
      s2 = Math.sin(b.b),
      c3 = Math.cos(b.c),
      s3 = Math.sin(b.c),
      s = b.s;
    a[o] = c2 * c3 * s;
    a[o + 1] = (c1 * s3 + s1 * c3 * s2) * s;
    a[o + 2] = (s1 * s3 - c1 * c3 * s2) * s;
    a[o + 4] = -c2 * s3 * s;
    a[o + 5] = (c1 * c3 - s1 * s3 * s2) * s;
    a[o + 6] = (s1 * c3 + c1 * s3 * s2) * s;
    a[o + 8] = s2 * s;
    a[o + 9] = -s1 * c2 * s;
    a[o + 10] = c1 * c2 * s;
    a[o + 12] = b.x;
    a[o + 13] = b.y;
    a[o + 14] = b.z;
    a[o + 15] = 1;
  };
  Sh.hot = [];
  /* what a thing at rest lies on, and the buildings that lost something in this picture */
  const held = (b) =>
    (b.el === 2 && Bd.pile(b.x, b.z) > b.gy - 1.2) || (b.on && !b.on.st[b.oi]) || Bd.holds(b.x, b.gy, b.z) || !!City.hit(b.x, b.gy - 0.2, b.z) || Bd.pile(b.x, b.z) > b.gy - 1.2;
  let wk = null;
  const near = (b) => {
    for (const B of wk) if (Math.abs(b.x - B.x) < B.wr && Math.abs(b.z - B.z) < B.wr) return !0;
    return !1;
  };
  /* everything lying in the part that is about to come down goes with it when it starts to move */
  Sh.ride = (T, y0, rid) => {
    const r = Math.hypot(T.w, T.d) / 2 + 1;
    for (const k in Sh.k) {
      const L = Sh.k[k].L,
        cd = Sh.k[k].cd;
      for (let i = 0; i < L.length; i++) {
        const b = L[i];
        if (cd[i] !== 1 && b.z0 === 2 && b.el === 1 && b.gy > y0 - 1 && Math.abs(b.x - T.x) < r && Math.abs(b.z - T.z) < r) {
          b.z0 = 5;
          b.own = rid;
          cd[i] = 0;
          rid.push(k, b);
        }
      }
    }
  };
  Sh.drop = (rid, v) => {
    for (let i = 0; i < rid.length; i += 2) {
      const b = rid[i + 1];
      if (b.own !== rid || b.z0 !== 5) continue;
      b.z0 = b.el = b.own = 0;
      b.t = b.pt = 0;
      b.fl = b.rh = -99;
      b.vx = v.x * 0.6 + rn() * 2.4;
      b.vy = v.y * 0.8 - Math.random();
      b.vz = v.z * 0.6 + rn() * 2.4;
      b.wa = rn() * 5;
      b.wb = rn() * 5;
      b.wc = rn() * 5;
      Sh.k[rid[i]].d = !0;
    }
    rid.length = 0;
  };
  Sh.step = (dt0) => {
    wk = Bd.wk?.size ? Bd.wk : null;
    let lv = 0;
    /* how hard the breaking is for this machine right now */
    const busy = G.phys > 9 ? 2 : G.phys > 5 ? 1 : 0;
    Sh.hot.length = 0;
    fr++;
    /* eight thousand things in the air at once: those that fit into these milliseconds are worked out, the others glide on and come first next time (never longer than a tenth of a
       second; each keeps count of the time it was not asked, so none falls slower than the rest) */
    const T0 = performance.now(),
      room = Fw.sync ? 1e9 : 3,
      many = Sh.live > 2000;
    let late = 0,
      ask = 0;
    const cx = G.cam.position.x,
      cz = G.cam.position.z,
      W = Wr.wall,
      bl = Bd.L.length > 0;
    for (const k in Sh.k) {
      const K = Sh.k[k],
        L = K.L;
      if (!L.length) continue;
      const IM = K.m.instanceMatrix,
        A = IM.array,
        all = K.d;
      const vt = K.vt,
        flat =
          K.flat ||
          ((k[0] === 's' || k === 'liner' || k === 'insul' || k === 'chood' || k === 'cdoor') &&
            k !== 'seat' &&
            k !== 'shelf' &&
            k !== 'sofa' &&
            k !== 'stack' &&
            k !== 'screen');
      /* cd: 1 lies still on the ground, drawn where it is and no longer glowing, nothing to ask it for; 2 the same up in a building, where it is only asked in its turn */
      const cd = K.cd,
        turn = wk ? 3 : 15;
      for (let i = 0; i < L.length; i++) {
        if (cd[i] && (cd[i] === 1 || (i + fr) & turn)) continue;
        const b = L[i];
        if (b.z0 > 1) {
          /* lies on a floor or a roof: is that still there? */
          if (b.el && b.z0 === 2 && ((i + fr) & (wk && near(b) ? 3 : 15)) === 0 && !held(b)) {
            b.z0 = b.el = 0;
            cd[i] = 0;
            b.t = b.pt = 0;
            b.on = null;
            /* the roof it remembers has gone with the house: or it lay down in the air again, at the height where that roof had been */
            b.fl = b.rh = -99;
            b.vx = rn() * 1.6;
            b.vy = -0.4;
            b.vz = rn() * 1.6;
            b.wa = rn() * 5;
            b.wc = rn() * 5;
          }
          if (b.f > 0 && b.s > 0) {
            b.f -= dt0 * 0.12;
            if (Sh.hot.length < 60) Sh.hot.push(b);
          }
          if (all) {
            /* lies as it lay, where it lay: nothing to write */
            const sg = b.x + b.y * 3.1 + b.z * 7.3 + b.a + b.c * 5.7 + b.s * 11.9;
            if (b.sg !== sg || b.wi !== i) {
              wm(A, i * 16, b);
              part8(IM, i * 16, 16);
              b.sg = sg;
              b.wi = i;
            }
            if (b.z0 === 2 && !(b.f > 0)) cd[i] = b.el ? 2 : 1;
          }
          continue;
        }
        lv++;
        const dt = (b.pt += dt0);
        if (b.t > 0.3 && dt < 0.18) {
          const dx = b.x - cx,
            dz = b.z - cz;
          /* what is further off is worked out every second or fourth time, and glides on in between, so that nothing is seen to step */
          const q = dx * dx + dz * dz;
          if ((dt < 0.1 || (many && q > 90000)) && (late || ((q > 3600 || busy) && (i + fr) & (many && q > 90000 ? 7 : q > 25600 || (many && q > 2500) || (busy > 1 && q > 900) ? 3 : 1)))) {
            const o = i * 16 + 12;
            if (b.wi === i) {
              A[o] += b.vx * dt0;
              A[o + 1] += b.vy * dt0;
              A[o + 2] += b.vz * dt0;
            } else {
              wm(A, i * 16, b);
              b.wi = i;
            }
            /* told to the card in both cases. The gliding ones only got there when a neighbour was worked out: alone they stood still for up to three pictures and then jumped */
            part8(IM, i * 16, 16);
            if (b.f > 0 && Sh.hot.length < 60) Sh.hot.push(b);
            continue;
          }
        }
        b.pt = 0;
        if ((++ask & 63) === 0 && performance.now() - T0 > room) late = 1;
        b.t += dt;
        const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz),
          d = 1 - Math.min(0.3, ((9.81 * sp) / (vt * vt)) * dt);
        b.vy -= 9.81 * dt;
        b.vx *= d;
        b.vy *= d;
        b.vz *= d;
        if (K.flut) {
          b.vx += Math.sin(b.t * 3.1 + b.a) * dt * 9 - 3 * dt;
          b.vz += Math.cos(b.t * 2.7 + b.c) * dt * 9 - 2 * dt;
          b.wa += Math.sin(b.t * 4 + i) * dt * 30;
          b.wc += Math.cos(b.t * 3 + i) * dt * 30;
          b.wa *= 1 - dt * 2;
          b.wc *= 1 - dt * 2;
        }
        const ox = b.x,
          oz = b.z;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.a += b.wa * dt;
        b.b += b.wb * dt;
        b.c += b.wc * dt;
        let g = GY,
          rf = -99;
        if (b.y < GY + 70 || bl) {
          if (W && b.y < W.h) {
            const u = (b.x - W.x) * W.nx + (b.z - W.z) * W.nz;
            if (u < 0.1 && u > -W.t && Math.abs(-(b.x - W.x) * W.nz + (b.z - W.z) * W.nx) < W.w) {
              const vn = b.vx * W.nx + b.vz * W.nz;
              if (vn < 0) {
                b.vx -= W.nx * vn * 1.25;
                b.vz -= W.nz * vn * 1.25;
              }
              b.x += W.nx * (0.1 - u);
              b.z += W.nz * (0.1 - u);
            }
          }
          /* asked in every eighth picture. But whoever glided in just those was never asked, and fell through roofs: after a third of a second he asks now (ak: how long ago it was) */
          const ak = (b.ak += dt),
            ask8 = (i + fr) % 8 === 0 || ak > 0.3;
          if (ask8) (b.ak = 0), (b.g0 = Sh.floor(b.x, b.z));
          if (b.y > GY + 0.6 && sp > 2 && ask8) {
            const h = City.hit(b.x, b.y, b.z);
            if (h) {
              Sh.onHit?.(b, h, sp);
              const top = h.b[4] - b.y;
              /* or it was still above this very roof when it was last asked */
              if (b.vy <= 0 && (top < 1.6 || (top < 0.5 - b.vy * ak && City.hit(b.x - b.vx * ak, h.b[4] - 0.2, b.z - b.vz * ak)?.b === h.b))) {
                g = rf = b.rh = h.b[4];
              } else {
                b.rh = -99;
                b.x = ox;
                b.z = oz;
                b.vx *= -0.25;
                b.vz *= -0.25;
              }
            } else if ((b.rh = -99) && Vs.nb) {
              let q = Br.at(b.x, b.y, b.z);
              /* it may have gone through since the last look */
              for (let e = 3; !q && e < 8 && b.vy < -2; e += 3) if ((q = Br.at(b.x, b.y - b.vy * dt * e, b.z))) b.y -= b.vy * dt * e;
              if (q && q.ny > 0.7 && b.vy <= 0 && b.y > GY + 2) {
                /* it stays on this floor as long as the floor does */
                g = rf = b.y - K.r * Math.min(b.s, 1.6) + 0.02;
                b.on = q.o;
                b.oi = q.i;
                b.vx *= 0.4;
                b.vz *= 0.4;
                b.vy = 0;
                b.t = 10;
              } else if (q) {
                b.x = ox;
                b.z = oz;
                b.vx *= -0.25;
                b.vz *= -0.25;
              }
            }
          }
          /* the roof it has come down on is there in between as well, until it has left it (rh): or it sank into it from one look to the next */
          if (rf === -99 && b.rh > 0 && b.y > b.rh - 1.8) g = rf = b.rh;
          if (g === GY) g = b.g0 ?? GY;
          /* over water there is no street to lie on: it sinks */
          if (b.y < GY + 22 && Sh.pile && (b.g0 ?? GY) >= 0) g = Math.max(g, Sh.pile(b.x, b.z));
          if (bl && b.y > GY + 2.5) {
            if (ask8 || (i + fr) % 6 === 0) b.fl = Bd.floor(b.x, b.y, b.z);
            if (b.fl > g && b.y > b.fl - 1.2) g = b.fl;
          }
          const r = K.r * Math.min(b.s, 1.6);
          if (b.y < g + r) {
            if (g < 0) {
              b.vx *= 0.9;
              b.vz *= 0.9;
              b.vy = Math.max(b.vy, -1.4);
              if (b.y < -2.8) {
                b.z0 = 2;
                b.s = 0;
              }
            } else {
              b.y = g + r;
              if (b.vy < -1.2) b.vy *= -0.26;
              else b.vy = 0;
              b.vx *= 0.62;
              b.vz *= 0.62;
              b.wa *= 0.45;
              b.wb *= 0.45;
              b.wc *= 0.45;
              if (K.base) {
                if (Math.abs(b.vy) + sp < 3) {
                  const t = (Math.round(b.a / (Math.PI / 2)) * Math.PI) / 2,
                    u = (Math.round(b.c / (Math.PI / 2)) * Math.PI) / 2;
                  b.a += (t - b.a) * 0.4;
                  b.c += (u - b.c) * 0.4;
                }
              } else if (flat) {
                b.a += (Math.round(b.a / Math.PI) * Math.PI - b.a) * 0.4;
                b.c += (Math.round(b.c / Math.PI) * Math.PI - b.c) * 0.4;
              }
              if (Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) < 0.6 || b.t > 9) {
                b.z0 = 2;
                b.gy = g;
                /* 1 a floor or a roof, 2 the heap: that slumps, and what lay on it comes down with it */
                b.el = g > GY + 2.4 ? (g === b.fl || g === rf ? 1 : 2) : 0;
              }
            }
          }
        }
        if (b.f > 0) {
          b.f -= dt * 0.12;
          if (b.f > 0 && Sh.hot.length < 60) Sh.hot.push(b);
        }
        wm(A, i * 16, b);
        part8(IM, i * 16, 16);
        b.wi = i;
        b.sg = NaN;
        if (b.z0 === 2 && !(b.f > 0)) cd[i] = b.el ? 2 : 1;
      }
      K.m.count = L.length;
      K.d = !1;
    }
    Sh.live = lv;
    Sh.nw = 0;
    if (wk) for (const B of wk) if (--B.wt < 0) wk.delete(B);
  };
  const V1 = V3();
  Fx.flSrc.push(() => {
    for (const b of Sh.hot)
      if (b.f > 0) {
        const k = Math.min(1, b.f * 2.2);
        Fx.fire(
          b.x,
          b.y,
          b.z,
          0.13 + b.s * 0.2,
          0.45 + b.s * 0.95 * k,
          0.35 + 0.65 * k,
          b.a * 0.13 + b.s,
          b.vx,
          b.vy,
          b.vz,
        );
      }
  });
}
