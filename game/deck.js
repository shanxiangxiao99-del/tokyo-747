/* The flight deck: what lies about in it, the two dummies who fly it, daylight that comes in by the windows, and what happens to all of it in a crash. */
const Dk = { on: 0, t: 0, L: [], sh: [], alarm: 0, tti: 99 };
{
  const rn = () => Math.random() - 0.5,
    X = 0.53,
    Y1 = V3(0, 1, 0),
    t0 = V3(),
    t1 = V3(),
    t2 = V3(),
    t3 = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4();
  const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
    new THREE.Matrix4().compose(
      V3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      V3(sx, sy, sz),
    );
  /* ---------- many small shapes in one mesh, coloured at their corners ---------- */
  class Gb {
    constructor() {
      this.p = [];
      this.n = [];
      this.u = [];
      this.c = [];
      this.I = [];
    }
    add(g, col, m = null) {
      const P = g.attributes.position,
        N = g.attributes.normal,
        T = g.attributes.uv,
        o = this.p.length / 3,
        c = col.isColor ? col : COL(col),
        nm = m && new THREE.Matrix3().getNormalMatrix(m),
        v = V3(),
        fl = m && m.determinant() < 0;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        if (m) v.applyMatrix4(m);
        this.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i);
        if (m) v.applyMatrix3(nm).normalize();
        this.n.push(v.x, v.y, v.z);
        this.u.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0);
        this.c.push(c.r, c.g, c.b);
      }
      const J = g.index ? g.index.array : null,
        n = J ? J.length : P.count;
      for (let i = 0; i < n; i += 3) {
        const a = J ? J[i] : i,
          b = J ? J[i + 1] : i + 1,
          d = J ? J[i + 2] : i + 2;
        fl ? this.I.push(o + a, o + d, o + b) : this.I.push(o + a, o + b, o + d);
      }
      return this;
    }
    geo() {
      const g = new THREE.BufferGeometry(),
        f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
      f('position', this.p, 3);
      f('normal', this.n, 3);
      f('uv', this.u, 2);
      f('color', this.c, 3);
      g.setIndex(this.I);
      return g;
    }
    mesh(mt, p) {
      const o = new THREE.Mesh(this.geo(), mt);
      o.castShadow = o.receiveShadow = !0;
      p?.add(o);
      return o;
    }
  }
  Dk.Gb = Gb;
  /* a box with every edge rounded */
  const rb = (w, h, d, r, k = 3) => {
    if (k < 2) return new THREE.BoxGeometry(w, h, d);
    const g = new THREE.BoxGeometry(2, 2, 2, k, k, k),
      P = g.attributes.position,
      N = g.attributes.normal,
      U2 = g.attributes.uv,
      th = 1 / k,
      E = [w / 2 - r, h / 2 - r, d / 2 - r],
      c = [0, 0, 0],
      e = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
      c[0] = P.getX(i);
      c[1] = P.getY(i);
      c[2] = P.getZ(i);
      let l = 0;
      for (let j = 0; j < 3; j++) {
        const a = Math.abs(c[j]);
        e[j] = a > th + 1e-4 ? ((a - th) / (1 - th)) * Math.sign(c[j]) : 0;
        l += e[j] * e[j];
      }
      l = Math.sqrt(l) || 1;
      for (let j = 0; j < 3; j++) {
        e[j] /= l;
        c[j] = clamp(c[j] / th, -1, 1) * E[j] + e[j] * r;
      }
      P.setXYZ(i, ...c);
      N.setXYZ(i, ...e);
      /* the grain of leather and wool keeps its size on every side */
      const f = (i / (P.count / 6)) | 0;
      U2.setXY(i, (f < 2 ? c[2] : c[0]) * 4, (f === 2 || f === 3 ? c[2] : c[1]) * 4);
    }
    return g;
  };
  /* rings stacked along y: [y, half width, half depth, x, z, squareness] */
  const loft = (S, n = 20) => {
    const p = [],
      u = [],
      I = [];
    S.forEach(([y, a, b, x = 0, z = 0, k = 2], j) => {
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * TAU,
          c = Math.cos(t),
          s = Math.sin(t);
        p.push(
          x + Math.sign(c) * Math.pow(Math.abs(c), 2 / k) * a,
          y,
          z + Math.sign(s) * Math.pow(Math.abs(s), 2 / k) * b,
        );
        u.push(i / n, j / (S.length - 1));
      }
    });
    const w = n + 1;
    for (let j = 0; j < S.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const o = j * w + i;
        I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    /* close the seam */ const N = g.attributes.normal;
    for (let j = 0; j < S.length; j++) {
      const a = j * w,
        b = a + n,
        v = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
      N.setXYZ(a, v.x, v.y, v.z);
      N.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  };
  const cap = (a, b, r, k = 8) => {
      const g = new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, k);
      g.applyMatrix4(
        new THREE.Matrix4().compose(
          a.clone().add(b).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(Y1, b.clone().sub(a).normalize()),
          V3(1, 1, 1),
        ),
      );
      return g;
    },
    cyl = (r0, r1, h, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n),
    tube = (P, r, n = 24, k = 8) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((a) => V3(...a))), n, r, k);
  Object.assign(Dk, { at, rb, loft, tube, cyl });
  /* ---------- the light: six windows are what lights a flight deck. Every point gets what it can see of them ---------- */
  const U = (Dk.U = {
    uRt: { value: new THREE.Matrix3() },
    uVR: { value: new THREE.Matrix3() },
    uCr: { value: V4(-9, 0, 3, 0) },
    uWc: { value: [] },
    uWn: { value: [] },
    uDu: { value: V4(0.5, 0.45, 0.4, 0) },
  });
  const VX = `uniform mat3 uRt;uniform vec4 uCr;varying vec3 vRl;varying float vCk;
float dh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* uCr: how far the crash has come in (z), how much everything rattles loose, seed, on. What it reaches is folded up in front of it */
vec3 crush(vec3 r){vCk=0.;if(uCr.w<.5)return r;float n=dn(vec3(r.xy*2.3,uCr.z)),zf=uCr.x+(n-.5)*.55,d=zf-r.z;vec3 q=r;
 q+=(vec3(dn(r*6.+uCr.z),dn(r*6.+3.1+uCr.z),dn(r*6.+8.7+uCr.z))-.5)*.16*smoothstep(-.6,.05,d)*uCr.y;
 if(d>0.){float m=min(d,1.2),f=abs(fract(d*3.4+n)*2.-1.)-.5;q.z=zf-.05*m+(dn(r*9.)-.5)*.13*min(1.,d*6.);q.xy+=(r.xy-vec2(.53,-.3))*(.16*f*min(1.,d*4.)+.1*m);q.y+=(dn(r*4.+20.)-.6)*.2*m;vCk=min(1.,d*7.);}
 return q;}
`,
    FX = `uniform mat3 uVR;uniform vec3 uWc[8];uniform vec4 uWn[8];uniform vec4 uDu;varying vec3 vRl;varying float vCk;
float winl(vec3 p,vec3 n){float s=0.;for(int i=0;i<8;i++){vec3 d=uWc[i]-p;float l=dot(d,d);d*=inversesqrt(l);float A=uWn[i].w;s+=A*max(dot(n,d)*.88+.12,0.)*max(-dot(uWn[i].xyz,d),0.)/(3.1416*l+A);}return s;}
`;
  /* lit: takes part in the lighting; otherwise only its corners move */
  Dk.dress = (m, lit = !0) => {
    if (m.userData.dk) return m;
    m.userData.dk = 1;
    const o = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      o?.call(m, s, r);
      Object.assign(s.uniforms, U);
      s.vertexShader =
        VX +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `vec4 wP=vec4(transformed,1.);
#ifdef USE_INSTANCING
wP=instanceMatrix*wP;
#endif
wP=modelMatrix*wP;vRl=transpose(uRt)*wP.xyz;wP.xyz=uRt*crush(vRl);vec4 mvPosition=viewMatrix*wP;gl_Position=projectionMatrix*mvPosition;`,
        );
      if (lit)
        s.fragmentShader =
          FX +
          s.fragmentShader
            .replace(
              '#include <normal_fragment_maps>',
              `#include <normal_fragment_maps>
if(vCk>.02){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fN,vCk));}`,
            )
            .replace(
              '#include <lights_fragment_maps>',
              `#include <lights_fragment_maps>
{float wk=.1+winl(vRl,normalize(uVR*normal))*3.1;irradiance*=wk;iblIrradiance*=wk;radiance*=clamp(wk,.06,1.);}`,
            )
            .replace(
              '#include <opaque_fragment>',
              `outgoingLight=mix(outgoingLight,uDu.rgb,1.-exp(-uDu.w*length(vViewPosition)));
#include <opaque_fragment>`,
            );
    };
    const k = m.customProgramCacheKey?.() || '';
    m.customProgramCacheKey = () => k + 'dk' + (lit ? 1 : 0);
    return m;
  };
  /* a flat strap along a curve in the y-z plane */
  const strap = (P, w, th = 0.003, n = 24) => {
    const cu = new THREE.CatmullRomCurve3(P.map((a) => V3(...a))),
      p = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const c = cu.getPoint(i / n),
        t = cu.getTangent(i / n),
        s = V3(1, 0, 0).addScaledVector(t, -t.x).normalize(),
        m = t.clone().cross(s).normalize();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const v = c.clone().addScaledVector(s, (a * w) / 2).addScaledVector(m, (b * th) / 2);
        p.push(v.x, v.y, v.z);
      }
      if (i)
        for (let k = 0; k < 4; k++) {
          const a = (i - 1) * 4 + k,
            b = (i - 1) * 4 + ((k + 1) % 4);
          I.push(a, b, a + 4, b, b + 4, a + 4);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(I);
    const q = g.toNonIndexed();
    q.computeVertexNormals();
    return q;
  };
  /* ---------- colours ---------- */
  const SK = '#c48d49',
    JT = '#1c1f22',
    NV = '#141b2b',
    GO = '#d2a53c',
    WH = '#e6e6e1',
    BK = '#141517',
    GR = '#7d776c',
    G3 = '#5c5344',
    AL = '#a9adb0',
    RE = '#a3211b';
  /* ---------- a dummy's hand closed round a grip. y: along the grip to the thumb, x: palm side, -z: where the fingers go round ---------- */
  const hand = (s) => {
    const b = new Gb(),
      R = 0.0165,
      M = at(0, 0, 0, 0, 0, 0, s, 1, 1),
      P = (f, y, r) => V3(Math.cos(f) * r, y, -Math.sin(f) * r);
    b.add(rb(0.026, 0.084, 0.064, 0.0125, 5), SK, M.clone().multiply(at(R + 0.0185, -0.002, 0.012, 0, 0.12, 0)));
    b.add(rb(0.03, 0.06, 0.03, 0.013, 5), SK, M.clone().multiply(at(R + 0.024, -0.006, 0.048, 0, 0.3, 0)));
    for (let j = 0; j < 4; j++) {
      const y = (1.5 - j) * 0.0208,
        r = [0.0092, 0.0097, 0.0093, 0.0081][j],
        A = [P(0.5, y, R + 0.023), P(1.62, y * 0.98, R + 0.0135), P(2.85, y * 0.95, R + 0.0118), P(3.85, y * 0.93, R + 0.0105)];
      for (let i = 0; i < 3; i++) b.add(cap(A[i], A[i + 1], r * (1 - i * 0.07), 10), SK, M);
      for (let i = 0; i < 3; i++)
        b.add(new THREE.SphereGeometry(r * (1.1 - i * 0.07), 10, 8), i ? JT : SK, M.clone().multiply(at(A[i].x, A[i].y, A[i].z)));
    }
    const T = [P(-0.75, 0.02, R + 0.026), P(-1.05, 0.049, R + 0.0165), P(-1.75, 0.069, R + 0.0125)];
    b.add(cap(T[0], T[1], 0.0125, 10), SK, M);
    b.add(cap(T[1], T[2], 0.0105, 10), SK, M);
    b.add(new THREE.SphereGeometry(0.0128, 10, 8), JT, M.clone().multiply(at(T[1].x, T[1].y, T[1].z)));
    /* the wrist joint */ b.add(new THREE.SphereGeometry(0.0215, 14, 10), JT, M.clone().multiply(at(0.052, -0.012, 0.07)));
    return b;
  };
  const WR = V3(0.055, -0.013, 0.075);
  /* a limb along y, from 0 to 1 */
  const limb = (S, col, n = 16) => new Gb().add(loft(S, n), col);
  const sleeve = (bars) => {
    /* from the elbow (0) to the wrist (1): jacket, gold bands, a white cuff */
    const L = 0.29,
      g = new Gb(),
      r = (u) => mix(0.053, 0.037, u);
    g.add(
      loft(
        [
          [0, 0.03, 0.03],
          [0.01, 0.047, 0.047],
          [0.05, 0.054, 0.052],
          [0.12, 0.052, 0.048],
          [0.2, 0.045, 0.041],
          [L - 0.02, 0.0385, 0.035],
          [L - 0.0185, 0.034, 0.031],
        ],
        20,
      ),
      NV,
    );
    for (let i = 0; i < bars; i++) {
      const y = L - 0.036 - i * 0.0165,
        k = r(y / L);
      g.add(
        loft(
          [
            [y - 0.0046, k + 0.0008, k - 0.0025],
            [y - 0.0044, k + 0.003, k - 0.0002],
            [y + 0.0044, k + 0.0026, k - 0.0006],
            [y + 0.0046, k + 0.0004, k - 0.0029],
          ],
          20,
        ),
        GO,
      );
    }
    g.add(
      loft(
        [
          [L - 0.03, 0.033, 0.03],
          [L - 0.006, 0.0325, 0.0295],
          [L - 0.004, 0.028, 0.025],
        ],
        18,
      ),
      WH,
    );
    g.add(loft([[L - 0.02, 0.021, 0.021], [L + 0.012, 0.0195, 0.0195]], 12), SK);
    return g;
  };
  /* ---------- a person: 0 the captain (seen from his own eyes), 1 the first officer ---------- */
  const crew = (x, me, bars, M) => {
    const C = { x, me, a: [], sw: V3(), sv: V3(), hy: 0, hp: 0, b: 0, br: 0, up: 0 },
      T = new THREE.Group(),
      b = new Gb(),
      put = (g, c, m) => b.add(g, c, m);
    T.position.set(x, -0.86, 0.17);
    /* everything in the trunk turns about the hips */ const o = (y, z = 0) => [y + 0.86, z - 0.17];
    const S = (a) => a.map(([y, w, d, z, k]) => [y + 0.86, w, d, 0, z - 0.17, k]);
    put(
      loft(
        S([
          [-0.9, 0.12, 0.09, 0.19, 2.3],
          [-0.87, 0.165, 0.125, 0.19, 2.4],
          [-0.78, 0.17, 0.13, 0.185, 2.4],
          [-0.72, 0.16, 0.122, 0.178, 2.3],
        ]),
        24,
      ),
      NV,
    );
    put(
      loft(
        S([
          [-0.735, 0.163, 0.125, 0.178, 2.3],
          [-0.64, 0.158, 0.118, 0.17, 2.3],
          [-0.52, 0.176, 0.124, 0.152, 2.4],
          [-0.4, 0.197, 0.126, 0.138, 2.5],
          [-0.31, 0.2, 0.112, 0.132, 2.5],
          [-0.255, 0.17, 0.094, 0.13, 2.4],
          [-0.215, 0.098, 0.072, 0.125, 2.2],
          [-0.195, 0.06, 0.058, 0.118, 2],
        ]),
        28,
      ),
      NV,
    );
    /* the shirt shows in a V between the lapels */
    {
      const v = new THREE.Shape();
      v.moveTo(-0.062, 0);
      v.lineTo(0.062, 0);
      v.lineTo(0.03, -0.2);
      v.lineTo(0, -0.3);
      v.lineTo(-0.03, -0.2);
      v.closePath();
      const g = new THREE.ShapeGeometry(v, 3).toNonIndexed(),
        q = new THREE.PlaneGeometry(0.13, 0.3, 6, 14);
      void g;
      const P = q.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const u = clamp((0.15 - P.getY(i)) / 0.3, 0, 1),
          w = mix(0.066, 0.004, Math.pow(u, 1.25)),
          x = (P.getX(i) / 0.065) * w,
          y = -0.215 - u * 0.3,
          zf = mix(0.05, 0.012, Math.min(1, u * 2.2)) + Math.max(0, u - 0.45) * 0.03;
        P.setXYZ(i, x, y + 0.86, zf + x * x * 3.4 - 0.004 - 0.17);
      }
      q.computeVertexNormals();
      put(q, WH, at(0, 0, 0, 0, 0, 0, 1, 1, 1));
      for (const s of [-1, 1])
        put(tube([[s * 0.075, 0.66, 0.075 - 0.17], [s * 0.066, 0.61, 0.028 - 0.17], [s * 0.042, 0.5, 0.004 - 0.17], [s * 0.012, 0.35, 0.02 - 0.17]].map((p) => [p[0], p[1], p[2]]), 0.0135, 20, 8), '#1a2236');
    }
    /* belt, tie, collar, wings, straps */
    put(loft(S([[-0.745, 0.166, 0.128, 0.18, 2.3], [-0.744, 0.171, 0.133, 0.18, 2.3], [-0.712, 0.167, 0.129, 0.178, 2.3], [-0.711, 0.162, 0.124, 0.178, 2.3]]), 24), BK);
    const tie = (y0, y1, w0, w1, z0, z1) =>
      put(rb(1, 1, 0.012, 0.004, 3), '#20242c', at(0, (y0 + y1) / 2 + 0.86, (z0 + z1) / 2 - 0.17, Math.atan2(z1 - z0, y1 - y0) * 1, 0, 0, Math.max(w0, w1), Math.abs(y1 - y0), 1));
    tie(-0.225, -0.34, 0.038, 0.05, 0.047, 0.012);
    tie(-0.33, -0.5, 0.05, 0.066, 0.014, 0.02);
    tie(-0.49, -0.66, 0.066, 0.07, 0.02, 0.05);
    put(rb(0.036, 0.034, 0.024, 0.009, 3), '#20242c', at(0, -0.212 + 0.86, 0.045 - 0.17, 0.4));
    for (const s of [-1, 1]) {
      put(rb(0.075, 0.012, 0.05, 0.005, 3), WH, at(s * 0.045, -0.2 + 0.86, 0.078 - 0.17, 0.5, s * 0.5, s * -0.55));
      /* epaulettes */ put(rb(0.11, 0.012, 0.055, 0.005, 3), NV, at(s * 0.135, -0.243 + 0.86, 0.13 - 0.17, 0, 0, s * -0.36));
      for (let i = 0; i < bars; i++)
        put(rb(0.009, 0.004, 0.056, 0.0015, 1), GO, at(s * (0.117 + i * 0.0165), -0.2305 + 0.86 - i * 0.0061, 0.13 - 0.17, 0, 0, s * -0.36));
      /* harness */ put(strap([[s * 0.075, 0.61, 0.17], [s * 0.08, 0.655, 0.03], [s * 0.09, 0.638, -0.075], [s * 0.1, 0.56, -0.138], [s * 0.098, 0.44, -0.163], [s * 0.075, 0.3, -0.142], [s * 0.03, 0.2, -0.128]], 0.046), '#4b5154');
      put(strap([[s * 0.175, 0.07, 0.05], [s * 0.172, 0.1, -0.03], [s * 0.12, 0.15, -0.1], [s * 0.03, 0.185, -0.128]], 0.046), '#4b5154');
      /* shoulders */ put(new THREE.SphereGeometry(0.066, 18, 12), NV, at(s * 0.197, -0.3 + 0.86, 0.132 - 0.17, 0, 0, 0, 1, 0.95, 0.95));
    }
    put(cyl(0.03, 0.03, 0.02, 22), '#33383b', at(0, 0.19, -0.142, Math.PI / 2 - 0.2));
    put(cyl(0.014, 0.014, 0.024, 16), RE, at(0, 0.19, -0.146, Math.PI / 2 - 0.2));
    put(rb(0.05, 0.016, 0.004, 0.0015, 1), GO, at(-0.085, -0.4 + 0.86, 0.011 - 0.17));
    put(rb(0.055, 0.016, 0.004, 0.0015, 1), '#15181c', at(0.085, -0.4 + 0.86, 0.011 - 0.17));
    C.T = T;
    b.mesh(M.cl, T);
    /* legs: fixed to the seat */
    {
      const l = new Gb();
      for (const s of [-1, 1]) {
        const h = V3(x + s * 0.085, -0.835, 0.15),
          k = V3(x + s * 0.14, -0.795, -0.31),
          a = V3(x + s * 0.13, -1.225, -0.53),
          seg = (A, B, S2, c) =>
            l.add(
              loft(S2.map(([u, r, r2]) => [u * A.distanceTo(B), r, r2 ?? r]), 18),
              c,
              new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(Y1, B.clone().sub(A).normalize()), V3(1, 1, 1)),
            );
        seg(h, k, [[-0.05, 0.05], [0, 0.083, 0.078], [0.3, 0.083, 0.078], [0.75, 0.066], [1, 0.06], [1.08, 0.045], [1.12, 0.01]], NV);
        seg(k, a, [[-0.1, 0.02], [-0.06, 0.05], [0.05, 0.06], [0.3, 0.056], [0.8, 0.045], [1, 0.047], [1.01, 0.03]], NV);
        l.add(rb(0.085, 0.075, 0.25, 0.032, 5), '#0d0e10', at(x + s * 0.13, -1.265, -0.6, 0.28));
        l.add(rb(0.09, 0.02, 0.26, 0.008, 3), '#070707', at(x + s * 0.13, -1.297, -0.6, 0.28));
      }
      C.legs = l.mesh(M.cl, M.R);
    }
    /* the head */
    if (!me) {
      const H = new THREE.Group(),
        h = new Gb(),
        hd = (y, w, d, z, k) => [y + 0.13, w, d, 0, z - 0.09, k];
      H.position.set(0, -0.13 + 0.86, 0.09 - 0.17);
      h.add(
        loft(
          [
            hd(-0.225, 0.05, 0.05, 0.108),
            hd(-0.13, 0.043, 0.046, 0.095),
            hd(-0.105, 0.042, 0.052, 0.085),
          ],
          18,
        ),
        JT,
      );
      h.add(
        loft(
          [
            hd(-0.134, 0.012, 0.02, 0.03),
            hd(-0.132, 0.036, 0.042, 0.042),
            hd(-0.118, 0.047, 0.056, 0.046),
            hd(-0.085, 0.058, 0.077, 0.056, 2.1),
            hd(-0.05, 0.065, 0.089, 0.064, 2.1),
            hd(-0.015, 0.0695, 0.093, 0.072, 2.1),
            hd(0.02, 0.073, 0.099, 0.077, 2.1),
            hd(0.06, 0.0735, 0.0995, 0.081, 2.05),
            hd(0.095, 0.064, 0.087, 0.083),
            hd(0.118, 0.044, 0.061, 0.083),
            hd(0.128, 0.02, 0.028, 0.083),
            hd(0.13, 0.001, 0.001, 0.083),
          ],
          30,
        ),
        SK,
      );
      /* nose, brow, a slit where the mouth would be, the seam of the skull cap */
      h.add(loft([[0, 0.014, 0.014], [0.018, 0.0125, 0.016], [0.045, 0.0075, 0.0085], [0.055, 0.003, 0.003]], 12), SK, at(0, -0.045 + 0.13, -0.026 - 0.09, 0.16));
      h.add(rb(0.1, 0.012, 0.02, 0.005, 3), SK, at(0, 0.024 + 0.13, -0.0165 - 0.09, 0.2));
      for (const s of [-1, 1]) h.add(rb(0.03, 0.006, 0.006, 0.0025, 3), JT, at(s * 0.027, 0.007 + 0.13, -0.0225 - 0.09));
      h.add(rb(0.04, 0.0035, 0.004, 0.0015, 1), JT, at(0, -0.083 + 0.13, -0.0205 - 0.09));
      h.add(new THREE.TorusGeometry(0.0885, 0.0014, 6, 40), JT, at(0, 0.052 + 0.13, 0.079 - 0.09, Math.PI / 2, 0, 0, 0.835, 1.13, 1));
      /* the marks a camera follows */
      const mark = (mx, my, mz, ry, rx = 0) => {
        for (let i = 0; i < 4; i++) {
          const c = new THREE.CircleGeometry(0.0165, 8, (i * Math.PI) / 2, Math.PI / 2);
          h.add(c, i % 2 ? '#f0c22c' : '#0c0d0e', at(mx, my + 0.13, mz - 0.09, rx, ry, 0));
        }
      };
      mark(0.0755, 0.05, 0.06, Math.PI / 2);
      mark(-0.0755, 0.05, 0.06, -Math.PI / 2);
      mark(0, 0.067, -0.0165, Math.PI, 0.1);
      /* headset */
      h.add(new THREE.TorusGeometry(0.0935, 0.0065, 8, 30, Math.PI), BK, at(0, 0.03 + 0.13, 0.085 - 0.09, 0, 0, 0, 0.93, 1.13, 1.7));
      for (const s of [-1, 1]) {
        h.add(cyl(0.034, 0.034, 0.022, 22), '#1d2023', at(s * 0.088, -0.005 + 0.13, 0.08 - 0.09, 0, 0, Math.PI / 2));
        h.add(cyl(0.028, 0.034, 0.012, 22), '#2a4d38', at(s * 0.103, -0.005 + 0.13, 0.08 - 0.09, 0, 0, s * -Math.PI / 2));
      }
      h.add(tube([[-0.092, -0.02, 0.07], [-0.08, -0.055, 0.02], [-0.05, -0.078, -0.022], [-0.022, -0.08, -0.034]].map((p) => [p[0], p[1] + 0.13, p[2] - 0.09]), 0.0028, 16, 6), BK);
      h.add(new THREE.SphereGeometry(0.009, 10, 8), BK, at(-0.02, -0.08 + 0.13, -0.036 - 0.09));
      h.mesh(M.sk, H);
      T.add(H);
      C.H = H;
    }
    /* arms: shoulder, elbow, wrist, hand */
    for (const s of [-1, 1]) {
      const A = { s, sh: V3(s * 0.2, -0.3 + 0.86, 0.13 - 0.17), p: V3(), q: new THREE.Quaternion(), pv: V3() };
      A.up = limb(
        [
          [0, 0.03],
          [0.012, 0.055, 0.052],
          [0.07, 0.061, 0.057],
          [0.2, 0.054, 0.051],
          [0.29, 0.05, 0.048],
          [0.315, 0.044, 0.042],
          [0.33, 0.01],
        ].map(([y, a, c]) => [y, a, c ?? a]),
        NV,
        18,
      ).mesh(M.cl, M.R);
      A.fo = sleeve(bars).mesh(M.cl, M.R);
      A.el = new Gb().add(new THREE.SphereGeometry(0.0505, 16, 12), NV).mesh(M.cl, M.R);
      A.ha = hand(s).mesh(M.sk, M.R);
      C.a.push(A);
    }
    void o;
    M.R.add(T);
    return C;
  };
  /* two bones from a to c, the elbow pushed toward pole */
  const ik = (A, sh, wr, pole, L1 = 0.315, L2 = 0.29) => {
    t0.copy(wr).sub(sh);
    let d = t0.length();
    t0.divideScalar(d);
    const k = Math.max(1, d / (L1 + L2 - 0.012));
    const a = L1 * k,
      b = L2 * k;
    d = Math.max(d, Math.abs(a - b) + 0.03);
    const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1),
      s = Math.sqrt(1 - c * c);
    t1.copy(pole).addScaledVector(t0, -pole.dot(t0)).normalize();
    t2.copy(sh)
      .addScaledVector(t0, a * c)
      .addScaledVector(t1, a * s);
    A.up.position.copy(sh);
    A.up.quaternion.setFromUnitVectors(Y1, t3.copy(t2).sub(sh).normalize());
    A.up.scale.set(1, k, 1);
    A.el.position.copy(t2);
    A.fo.position.copy(t2);
    A.fo.quaternion.setFromUnitVectors(Y1, t3.copy(wr).sub(t2).normalize());
    A.fo.scale.set(1, k, 1);
  };
  /* the two bodies come from files; without them the simple ones take over */
  Dk.load = async () => {
    try {
      const [, t] = await Promise.all([Hm.load('crew'), new THREE.TextureLoader().loadAsync('crew.jpg')]);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      Dk.map = t;
    } catch {}
  };
  /* ---------- making it ---------- */
  Dk.make = (K) => {
    const { m, R, leather, panel, canvas } = K,
      cl = Dk.dress(new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.92, bumpMap: leather, bumpScale: 0.06 })),
      sk = Dk.dress(new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.46 })),
      pl = Dk.dress(new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.6, bumpMap: leather, bumpScale: 0.1 })),
      mt = Dk.dress(new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.32, metalness: 0.85 }));
    const M = (Dk.M = { cl, sk, pl, mt, R });
    /* windows as lamps */
    for (const P of Pit.pn) {
      const p = P.map((a) => V3(...a)),
        n = p[1].clone().sub(p[0]).cross(p[3].clone().sub(p[0])).normalize(),
        w = p[1].distanceTo(p[0]) > 1.05 ? 2 : 1,
        ar = (p[1].clone().sub(p[0]).cross(p[3].clone().sub(p[0])).length() * 0.78) / w;
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w,
          a = p[0].clone().lerp(p[1], u),
          b = p[3].clone().lerp(p[2], u);
        U.uWc.value.push(a.lerp(b, 0.5));
        U.uWn.value.push(V4(n.x, n.y, n.z, ar));
      }
    }
    while (U.uWc.value.length < 8) {
      U.uWc.value.push(V3(0, -90, 0));
      U.uWn.value.push(V4(0, 1, 0, 0));
    }
    furnish(K, M, panel, canvas, m);
    if (typeof Hm !== 'undefined' && Hm.D.crew && Dk.map) {
      const cloth = new THREE.MeshStandardMaterial({ map: Dk.map, roughness: 0.92, side: THREE.DoubleSide }),
        vinyl = new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.42 }),
        mk = (x, me, bars) => {
          const h = new Hm.Crew(R, { bars, head: !me, cloth, vinyl });
          h.g.position.x = x;
          return { x, me, hm: h, sw: V3(), sv: V3(), hy: 0, hp: 0, b: 0, br: 0, lp: 0, a: [{ s: -1 }, { s: 1 }] };
        };
      Dk.C = [mk(0, 1, 4), mk(X * 2, 0, 3)];
    } else Dk.C = [crew(0, 1, 4, M), crew(X * 2, 0, 3, M)];
    Dk.glass(R);
    Dk.things(R);
    Dk.bits(R);
    R.traverse((o) => {
      if (o.isMesh && o.material && !o.material.userData.dk) {
        const q = o.material;
        Dk.dress(q, !!q.isMeshStandardMaterial);
        o.frustumCulled = !1;
      }
    });
  };
  /* ---------- side consoles, wall panels, ceiling, back wall ---------- */
  const furnish = (K, M, panel, canvas, m) => {
    const { R } = K,
      b = new Gb(),
      c = new Gb(),
      e = new Gb();
    for (const s of [-1, 1]) {
      const W = (x) => X + s * x,
        A = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz) => at(W(x), y, z, rx, s * ry, s * rz, sx, sy, sz);
      /* the shelf beside the seat */
      b.add(rb(0.56, 0.05, 1.9, 0.018, 5), G3, A(1.27, -0.6, 0.06));
      b.add(rb(0.05, 0.78, 1.86, 0.018, 3), '#4d4538', A(1.03, -1.0, 0.06));
      b.add(rb(0.44, 0.012, 0.62, 0.005, 3), '#191a1b', A(1.24, -0.573, -0.42));
      b.add(rb(0.44, 0.012, 0.5, 0.005, 3), '#191a1b', A(1.24, -0.573, 0.72));
      for (const z of [-0.62, -0.2, 0.24, 0.68]) {
        b.add(rb(0.008, 0.5, 0.36, 0.003, 1), '#5a5142', A(1.003, -1.0, z));
        c.add(rb(0.012, 0.02, 0.07, 0.004, 3), '#8c8f92', A(0.998, -0.8, z));
      }
      /* armoured wall panels with their seams and an air outlet */
      for (const z of [-0.62, -0.02, 0.58]) b.add(rb(0.006, 0.29, 0.54, 0.002, 1), '#5f5647', A(1.487 + (z + 0.3) * 0.075, -0.415, z, 0, -0.1));
      c.add(cyl(0.032, 0.036, 0.02, 24), '#2a2c2e', A(1.4, -0.43, -0.8, 0, 0.35, 1.35));
      c.add(cyl(0.02, 0.02, 0.026, 20), '#0c0d0e', A(1.397, -0.43, -0.8, 0, 0.35, 1.35));
      /* the steering tiller */
      {
        const P = [1.12, -0.5, -0.62];
        c.add(cyl(0.028, 0.034, 0.05, 22), '#2b2d30', A(P[0], P[1] - 0.05, P[2]));
        c.add(cyl(0.012, 0.012, 0.05, 14), AL, A(P[0], P[1] - 0.012, P[2]));
        b.add(new THREE.TorusGeometry(0.056, 0.0085, 10, 34), '#191a1c', A(P[0], P[1] + 0.012, P[2], Math.PI / 2 - 0.12));
        b.add(rb(0.105, 0.01, 0.016, 0.004, 3), '#191a1c', A(P[0], P[1] + 0.012, P[2], -0.12));
        b.add(cyl(0.012, 0.01, 0.038, 14), '#0e0f10', A(P[0] - 0.045, P[1] + 0.034, P[2] + 0.02));
      }
      /* oxygen mask box: two doors, red grips, the hose inside */
      b.add(rb(0.21, 0.15, 0.27, 0.014, 3), '#8d897f', A(1.3, -0.5, 0.2));
      for (const q of [-1, 1]) b.add(rb(0.094, 0.006, 0.23, 0.002, 1), '#a4a096', A(1.3 + q * 0.0485, -0.4235, 0.2));
      for (const q of [-1, 1]) b.add(rb(0.02, 0.018, 0.045, 0.006, 3), RE, A(1.3 + q * 0.018, -0.418, 0.1));
      c.add(cyl(0.013, 0.013, 0.006, 18), '#e8d23a', A(1.23, -0.422, 0.31));
      /* cup holder */
      c.add(new THREE.TorusGeometry(0.039, 0.0045, 8, 28), '#1b1c1e', A(1.12, -0.535, -0.28, Math.PI / 2));
      c.add(cyl(0.037, 0.034, 0.03, 24), '#101112', A(1.12, -0.558, -0.28));
      /* reading lamp on a bendy neck */
      b.add(tube([[1.47, -0.23, 0.3], [1.44, -0.12, 0.27], [1.36, -0.04, 0.2], [1.26, -0.03, 0.12]].map((p) => [W(p[0]), p[1], p[2]]), 0.0062, 22, 8), '#17181a');
      b.add(cyl(0.014, 0.024, 0.045, 18), '#17181a', A(1.245, -0.037, 0.105, 0.5, 0, 0.9));
      /* handles over the windows, visor rail, speaker */
      const hh = (x, y, z, l, ry) => {
        b.add(tube([[-l / 2, 0, 0], [-l / 2 + 0.012, -0.034, 0.006], [0, -0.041, 0.01], [l / 2 - 0.012, -0.034, 0.006], [l / 2, 0, 0]], 0.0085, 26, 10), '#1c1d1f', A(x, y, z, 0, ry));
        for (const q of [-1, 1]) b.add(cyl(0.016, 0.016, 0.01, 16), '#1c1d1f', A(x + (Math.cos(ry) * q * l) / 2, y + 0.001, z - (Math.sin(ry) * q * l) / 2));
      };
      hh(0.5, 0.507, -0.868, 0.17, -0.29);
      hh(1.0, 0.532, 0.06, 0.2, -1.47);
      b.add(tube([[0.95, 0.445, -0.76], [1.14, 0.452, -0.48], [1.27, 0.455, -0.22], [1.33, 0.452, 0.2], [1.36, 0.45, 0.56]].map((p) => [W(p[0]), p[1], p[2]]), 0.0055, 40, 8), '#303236');
      b.add(cyl(0.075, 0.075, 0.012, 30), '#4e4a43', A(0.86, 0.684, 0.2, 0, 0, 0.02));
      for (let i = 0; i < 37; i++) {
        const r = i ? (i < 7 ? 0.021 : i < 19 ? 0.041 : 0.06) : 0,
          a = i < 7 ? i * 1.047 : i < 19 ? i * 0.5236 : i * 0.349;
        c.add(cyl(0.0052, 0.0052, 0.014, 8), '#050505', A(0.86 + Math.cos(a) * r, 0.6835, 0.2 + Math.sin(a) * r));
      }
      /* gaspers */
      for (const z of [-0.38, 0.02]) {
        c.add(cyl(0.026, 0.03, 0.022, 22), '#595c5e', A(0.74, 0.662, z, 0, 0, 0.1));
        c.add(new THREE.SphereGeometry(0.018, 14, 10), '#111213', A(0.742, 0.652, z));
      }
      /* pedals */
      for (const q of [-0.11, 0.11]) {
        c.add(rb(0.1, 0.15, 0.018, 0.006, 3), '#85898c', A(0.53 + q * s, -1.2, -0.79, -0.5));
        for (let i = 0; i < 4; i++) c.add(rb(0.09, 0.006, 0.006, 0.002, 1), '#4a4d50', A(0.53 + q * s, -1.245 + i * 0.03, -0.775 - i * 0.0165, -0.5));
        c.add(cyl(0.012, 0.012, 0.2, 10), '#5a5d60', A(0.53 + q * s, -1.18, -0.9, 1.2));
      }
      /* seat rails */ for (const q of [-0.16, 0.16]) c.add(rb(0.03, 0.02, 1.4, 0.004, 1), '#707376', A(0.53 + q, -1.34, 0.25));
      /* the seat's lower part and its levers */
      b.add(rb(0.4, 0.26, 0.36, 0.03, 3), '#1f2123', A(0.53, -1.17, 0.2));
      for (const q of [-1, 1]) b.add(rb(0.012, 0.09, 0.02, 0.004, 3), '#8b1d18', A(0.53 + q * 0.27, -0.93, 0.02, 0.4));
      /* a headset cable, a book pocket on the back wall with its manuals */
      b.add(tube([[0.98, -0.56, 0.45], [0.9, -0.75, 0.5], [0.82, -0.6, 0.47], [0.72, -0.35, 0.4]].map((p) => [W(p[0]), p[1], p[2]]), 0.0032, 26, 6), '#0f1011');
      b.add(rb(0.44, 0.2, 0.09, 0.012, 3), '#3c362c', A(1.22, -0.75, 1.27));
      ['#2c4a76', '#7d2320', '#d9d6cb', '#2e5a3b', '#23262a', '#c9b26a'].forEach((q, i) => b.add(rb(0.05 + (i % 3) * 0.008, 0.27 - (i % 2) * 0.03, 0.055, 0.004, 1), q, A(1.05 + i * 0.066, -0.67, 1.262, 0.03, 0, ((i * 7) % 5) * 0.012 - 0.02)));
      /* life vest bags, extinguisher, axe */
      b.add(rb(0.2, 0.12, 0.06, 0.02, 3), '#c86a1b', A(0.62, -1.12, 1.27));
      if (s > 0) {
        c.add(new THREE.CapsuleGeometry(0.055, 0.26, 6, 20), '#a81d18', A(0.5, -0.74, 1.24));
        c.add(cyl(0.02, 0.024, 0.05, 14), '#1c1d1f', A(0.5, -0.53, 1.24));
        b.add(rb(0.09, 0.016, 0.02, 0.005, 3), '#1c1d1f', A(0.52, -0.5, 1.23, 0, 0, 0.3));
        b.add(tube([[0.52, -0.52, 1.22], [0.57, -0.6, 1.2], [0.57, -0.76, 1.2]].map((p) => [W(p[0]), p[1], p[2]]), 0.008, 16, 8), '#101112');
      } else {
        b.add(rb(0.022, 0.36, 0.022, 0.006, 3), '#c1201b', A(0.48, -0.72, 1.28));
        c.add(rb(0.14, 0.06, 0.014, 0.004, 3), '#c9cdd0', A(0.51, -0.55, 1.28));
      }
    }
    /* ceiling: seams, dome lamps, the escape hatch with its handle */
    for (const z of [0.36, 0.86]) b.add(rb(1.3, 0.004, 0.008, 0.001, 1), '#3b372f', at(X, 0.698 + z * 0.012, z));
    b.add(rb(0.62, 0.014, 0.46, 0.006, 3), '#867f72', at(X, 0.7, 0.62));
    b.add(rb(0.16, 0.02, 0.03, 0.007, 3), RE, at(X + 0.1, 0.688, 0.47));
    b.add(rb(0.07, 0.018, 0.07, 0.006, 3), '#1b1c1d', at(X - 0.18, 0.69, 0.48));
    /* the door */
    b.add(rb(0.68, 1.86, 0.05, 0.02, 3), '#7c766a', at(X, -0.42, 1.31));
    b.add(rb(0.56, 1.7, 0.03, 0.02, 3), '#8b8578', at(X, -0.42, 1.285));
    b.add(rb(0.44, 0.42, 0.012, 0.01, 3), '#6d675b', at(X, -0.98, 1.268));
    c.add(cyl(0.03, 0.03, 0.03, 20), '#a9adb0', at(X + 0.2, -0.42, 1.26, Math.PI / 2));
    c.add(rb(0.11, 0.02, 0.018, 0.007, 3), '#c4c8cb', at(X + 0.16, -0.42, 1.235));
    c.add(cyl(0.011, 0.011, 0.02, 14), '#0b0c0d', at(X, 0.06, 1.262, Math.PI / 2));
    b.mesh(M.pl, R);
    c.mesh(M.mt, R);
    void e;
    /* breaker panels: hundreds of little black collars */
    {
      const t = panel(1024, 1024, '#554b3d', (P) => {
        const g = P.g;
        for (let j = 0; j < 6; j++) {
          P.mod(8, 8 + j * 169, 1008, 163);
          for (let r = 0; r < 4; r++)
            for (let i = 0; i < 27; i++) {
              if ((i * 7 + r * 3 + j) % 11 === 0) continue;
              const x = 40 + i * 36.2,
                y = 34 + j * 169 + r * 36;
              g.fillStyle = '#0c0c0c';
              g.beginPath();
              g.arc(x, y + 2, 10, 0, TAU);
              g.fill();
              g.fillStyle = '#2d2e30';
              g.beginPath();
              g.arc(x, y, 8.4, 0, TAU);
              g.fill();
              g.fillStyle = '#d9d6cc';
              g.font = '700 7px Arial';
              g.textAlign = 'center';
              g.fillText([5, 3, 10, 15, 7][(i + r) % 5], x, y + 2.6);
              g.fillStyle = '#d9d6cc90';
              g.fillRect(x - 11, y + 13, 22, 1.6);
            }
        }
      });
      const mm = m('#fff', 0.7, 0, { map: t, side: THREE.FrontSide });
      for (const s of [-1, 1]) {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), mm);
        o.position.set(X + s * 0.76, 0.02, 1.318);
        o.rotation.y = Math.PI;
        R.add(o);
      }
    }
    /* carpet */
    {
      const q = canvas(256, 256),
        g = q.getContext('2d');
      g.fillStyle = '#1f2226';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const v = 22 + Math.random() * 34;
        g.fillStyle = `rgb(${v | 0},${(v * 1.02) | 0},${(v * 1.1) | 0})`;
        g.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
      }
      const t = new THREE.CanvasTexture(q);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 5);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3), m('#fff', 0.98, 0, { map: t }));
      o.rotation.x = -Math.PI / 2;
      o.position.set(X, -1.345, -0.1);
      o.receiveShadow = !0;
      R.add(o);
    }
  };
  /* ---------- every frame ---------- */
  const yk = (i, s, p, q) => {
    /* where a hand sits on the wheel */ const [g, h] = Pit.yoke[i];
    q1.setFromEuler(g.rotation);
    q2.setFromEuler(h.rotation);
    p.set(s * 0.1685, 0.078, 0.019).applyQuaternion(q2).add(h.position).applyQuaternion(q1).add(g.position);
    q.copy(q1).multiply(q2).multiply(q0.setFromEuler(new THREE.Euler(0.1, s * 0.12, s * 0.1)));
  };
  const EU = new THREE.Euler(),
    pA = V3(),
    qA = new THREE.Quaternion(),
    pB = V3(),
    qB = new THREE.Quaternion(),
    wr = V3(),
    shd = V3(),
    pol = V3();
  const ez = (a) => a * a * (3 - 2 * a);
  Dk.pose = (s, dt) => {
    U.uRt.value.setFromMatrix4(m4.makeRotationFromQuaternion(Pit.root.quaternion));
    U.uVR.value.setFromMatrix4(m4.makeRotationFromQuaternion(q0.copy(Pit.root.quaternion).invert().multiply(Pit.cam.quaternion)));
    const al = Dk.alarm,
      T = Dk.tti,
      f = Dk.f || (Dk.f = V3(0, 9.81, 0));
    for (const C of Dk.C) {
      const me = C.me;
      /* both hands on the wheel when it gets serious; the arms come up at the very end */
      const w2 = al > 2 || Math.abs(s.ele) > 0.6 || Math.abs(s.ail) > 0.75 || T < 5 ? 1 : 0;
      C.b += (w2 - C.b) * (1 - Math.exp(-dt * (w2 ? 7 : 1.6)));
      const gone = Dk.on && Dk.t > (me ? 0.5 : 0.22),
        bt = !gone && T < (me ? 0.42 : 0.8) ? 1 : 0;
      C.br += (bt - C.br) * (1 - Math.exp(-dt * (gone ? 5 : 11)));
      /* after the blow the arms simply drop */
      C.lp = (C.lp || 0) + ((gone ? 1 : 0) - (C.lp || 0)) * (1 - Math.exp(-dt * 4.5));
      /* the trunk hangs in its straps */
      const ax = clamp(f.x, -40, 40) * 0.0032,
        az = clamp(f.z, -40, 40) * 0.0045,
        k = 60,
        c = 9;
      C.sv.x += ((-ax - C.sw.x) * k - C.sv.x * c) * dt;
      C.sv.z += ((az - C.sw.z) * k - C.sv.z * c) * dt;
      C.sw.x += C.sv.x * dt;
      C.sw.z += C.sv.z * dt;
      C.sw.x = clamp(C.sw.x, -0.3, 0.3);
      C.sw.z = clamp(C.sw.z, -0.2, 0.75);
      if (C.T) {
        C.T.rotation.set(-C.sw.z, 0, C.sw.x);
        C.T.updateMatrix();
      } else C.hm.trunk(C.sw.z + 0.02 + C.lp * (me ? 0.1 : 0.42), -C.sw.x + C.lp * (me ? 0 : 0.12));
      if (C.H || (C.hm && !me)) {
        /* he looks about: ahead, at the screens, out of the side, over to the captain */
        C.lt = (C.lt || 0) - dt;
        if (C.lt <= 0) {
          const r = Math.random();
          if (al > 2 || T < 6) {
            C.ty = r < 0.45 ? 0.95 : rn() * 0.4;
            C.tp = r < 0.45 ? 0 : 0.06;
            C.lt = 0.35 + Math.random() * 0.8;
          } else {
            C.ty = r < 0.4 ? 0 : r < 0.6 ? -0.9 : r < 0.8 ? 0.35 : 0.8;
            C.tp = r < 0.4 ? 0.03 : r < 0.6 ? 0.1 : r < 0.8 ? -0.42 : -0.1;
            C.lt = 1.4 + Math.random() * 3.6;
          }
        }
        const kh = 1 - Math.exp(-dt * (al > 2 ? 11 : 4.5));
        C.hy += ((C.ty || 0) - C.hy) * kh;
        C.hp += ((C.tp || 0) - C.hp) * kh;
        if (C.H) C.H.rotation.set(C.hp - C.sw.z * 0.7 - C.br * 0.35, C.hy * (1 - C.br), -C.sw.x * 0.8, 'YXZ');
        else C.hm.look(C.hy * (1 - C.br) * (1 - C.lp), C.hp * (1 - C.lp) - C.sw.z * 0.7 - C.br * 0.35 - C.lp * 0.62, C.sw.x * 0.8 + C.lp * 0.2);
      }
      for (const A of C.a) {
        const sd = A.s;
        if (C.T) shd.copy(A.sh).applyMatrix4(C.T.matrix);
        yk(me ? 0 : 1, sd, pA, qA);
        let u = 1,
          fa = 'grip',
          fb = 'grip',
          fm = 0;
        if (me && sd > 0) {
          /* the right hand rests on the thrust levers */
          const a = Pit.thr[1].rotation.x;
          pB.set(X - 0.012, -0.84 + 0.244 * Math.cos(a), -0.52 + 0.244 * Math.sin(a));
          qB.setFromEuler(EU.set(-0.25 + a * 0.5, 0.25, Math.PI / 2, 'YXZ'));
          u = ez(clamp(C.b, 0, 1));
          fa = 'lever';
          fm = u;
        } else if (!me) {
          /* hands in his lap */
          pB.set(C.x + sd * 0.115, -0.7, -0.12);
          qB.setFromEuler(EU.set(-0.15, sd * 0.35, sd * -1.45 + (sd > 0 ? 0 : 0), 'YXZ'));
          if (sd < 0) qB.setFromEuler(EU.set(-0.15, -0.35, -Math.PI / 2 + 0.1, 'YXZ'));
          else qB.setFromEuler(EU.set(-0.15, 0.35, Math.PI / 2 - 0.1, 'YXZ'));
          if (C.hm) {
            C.hm.lap(sd, pB, qB);
            pB.x += C.x;
          }
          u = ez(clamp(C.b, 0, 1));
          fa = 'rest';
          fm = u;
        }
        if (u < 1) {
          pA.lerp(pB, 1 - u);
          qA.slerp(qB, 1 - u);
          pA.y += Math.sin(u * Math.PI) * 0.07;
        }
        if (C.br > 0.003) {
          /* forearms in front of the face */
          const v = ez(clamp(C.br, 0, 1));
          if (me) pB.set(sd * 0.165, -0.135 + sd * 0.02, -0.42);
          else pB.set(C.x - sd * 0.035, 0.05 + sd * 0.04, -0.2 - sd * 0.03);
          qB.setFromEuler(me ? EU.set(0.55, sd * -0.35, sd * 0.35, 'YXZ') : EU.set(0.2, sd * -0.6, sd * 1.05, 'YXZ'));
          pA.lerp(pB, v);
          qA.slerp(qB, v);
          fa = 'grip';
          fb = 'open';
          fm = v;
        }
        if (C.hm) {
          if (C.lp > 0.003) {
            const v = ez(clamp(C.lp, 0, 1));
            C.hm.lap(sd, pB, qB);
            pB.x += C.x + sd * 0.1;
            pB.y -= 0.02;
            pA.lerp(pB, v);
            qA.slerp(qB, v);
            fa = fb;
            fb = 'rest';
            fm = v;
          }
          pA.x -= C.x;
          pol.set(sd * 0.75, -1, 0.15);
          if (C.br > 0.003) pol.lerp(t3.set(sd, -0.75, 0), C.br);
          C.hm.hold(sd, pA, qA, fa, fb, fm, pol);
          continue;
        }
        if (A.off) {
          /* thrown off whatever it held */
          pA.add(A.p);
          qA.multiply(A.q);
        }
        A.ha.position.copy(pA);
        A.ha.quaternion.copy(qA);
        wr.copy(WR);
        wr.x *= sd;
        wr.applyQuaternion(qA).add(pA);
        pol.set(sd * 0.75, -1, 0.25);
        if (C.br > 0.003) pol.lerp(t3.set(sd * 1, -0.75, 0), C.br);
        ik(A, shd, wr, pol);
      }
      C.hm?.solve();
    }
  };
}
