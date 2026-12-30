/* A long city beach on the new district's ocean side: a hundred metres of sand, a path for bicycles, rows of palms, blue lifeguard huts, umbrellas,
   sunbathers, and a wooden pier with a wheel and a roller coaster on it. The sand itself is drawn by the ground shader (city.js) and by the bank (shore.js). */
const Bc = {};
{
  /* the water line it follows */
  const L = [9870, 2030, 9640, 2360, 9500, 2720, 9400, 3080, 9230, 3440, 8960, 3760, 8600, 3990, 8200, 4110];
  Bc.L = L;
  Bc.W = 112; /* metres of sand */
  Bc.d = (x, z) => {
    let b = 1e9;
    for (let i = 0; i + 3 < L.length; i += 2) {
      const dx = L[i + 2] - L[i],
        dz = L[i + 3] - L[i + 1],
        t = clamp(((x - L[i]) * dx + (z - L[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1);
      b = Math.min(b, Math.hypot(x - L[i] - dx * t, z - L[i + 1] - dz * t));
    }
    return b;
  };
  /* 1 on the beach, easing off at its ends */
  Bc.k = (x, z) => (x < 7900 || x > 10400 || z < 1700 || z > 4600 ? 0 : 1 - ss(230, 330, Bc.d(x, z)));
  Bc.on = (x, z) => City.cls(x, z) === 3 && Bc.k(x, z) > 0.4;
  /* a place on it: u from 0 to 1 along the water, s metres inland */
  const spot = (u, s) => {
    const n = L.length / 2 - 1,
      f = clamp(u, 0, 0.9999) * n,
      i = Math.floor(f),
      t = f - i,
      dx = L[i * 2 + 2] - L[i * 2],
      dz = L[i * 2 + 3] - L[i * 2 + 1],
      l = Math.hypot(dx, dz),
      nx = -dz / l,
      nz = dx / l;
    let x = L[i * 2] + dx * t,
      z = L[i * 2 + 1] + dz * t;
    /* the coast was bent: walk to the real water line */
    for (let k = 0; k < 6; k++) {
      const e = So.sd(x, z) - s;
      x -= nx * e;
      z -= nz * e;
      if (Math.abs(e) < 0.7) break;
    }
    return [x, z, nx, nz];
  };
  Bc.spot = spot;
  let cars = null,
    rail = null;
  const R = RNG(90210);
  Bc.steel = (LT) => {
    const o = new City.Solid(),
      W = '#e8e6df';
    /* ---- lifeguard huts ---- */
    for (let i = 0; i < 8; i++) {
      const [x, z, nx, nz] = spot((i + 0.6) / 8.4, 34),
        a = Math.atan2(nz, nx),
        at = (u, v, y) => V3(x + nx * u - nz * v, GY + y, z + nz * u + nx * v),
        B = '#5fa8d6',
        bx = (u, v, y, w, h, d, c) => {
          const p = at(u, v, y + h / 2);
          o.box(p.x, p.y, p.z, w, h, d, a, c);
        };
      o.grp('lg' + i);
      for (const u of [-1.7, 1.7]) for (const v of [-1.5, 1.5]) bx(u, v, -0.4, 0.22, 2, 0.22, '#7d8f9a');
      bx(0, 0, 1.5, 5, 0.18, 4.4, '#8a7a62');
      bx(0.5, 0, 1.68, 2.9, 2.3, 2.9, B);
      bx(-0.99, 0, 2.5, 0.1, 1.1, 2.3, '#223642');
      bx(0.5, 1.47, 2.6, 1.8, 0.9, 0.08, '#223642');
      bx(0.5, -1.47, 2.6, 1.8, 0.9, 0.08, '#223642');
      bx(0.3, 0, 3.98, 4, 0.16, 3.7, '#4a90c0');
      o.beam(at(2.5, -1.2, 1.5), at(6.4, -1.2, 0), 0.9, '#8a7a62', 0.12);
      for (const v of [-2.1, 2.1]) o.beam(at(-2.4, v, 2.5), at(2.4, v, 2.5), 0.07, W);
      for (const u of [-2.4, 0, 2.4]) for (const v of [-2.1, 2.1]) o.beam(at(u, v, 1.6), at(u, v, 2.5), 0.07, W);
      o.beam(at(1.6, 1.3, 4), at(1.6, 1.3, 7.4), 0.08, '#cfd4d6');
      bx(1.1, 1.3, 6.6, 0.9, 0.6, 0.04, i % 3 ? '#e8c33a' : '#cf3a2c');
    }
    /* nets for beach volleyball */
    for (let i = 0; i < 9; i++) {
      const [x, z, nx, nz] = spot(0.12 + (i % 3) * 0.018 + Math.floor(i / 3) * 0.3, 62),
        p = (v, y) => V3(x - nz * v, GY + y, z + nx * v);
      o.grp('vn' + i);
      for (const v of [-4.6, 4.6]) o.beam(p(v, -0.2), p(v, 2.5), 0.12, '#d8b04a');
      for (let y = 1.5; y < 2.5; y += 0.24) o.beam(p(-4.6, y), p(4.6, y), 0.03, W);
    }
    /* ---- the pier ---- */
    const [px, pz, nx, nz] = spot(0.4, 78),
      ux = -nx,
      uz = -nz,
      an = Math.atan2(uz, ux),
      f = (u, v, y) => V3(px + ux * u - uz * v, GY + y, pz + uz * u + ux * v),
      Y = (u) => mix(0.25, 4.6, ss(4, 70, u)),
      box = (u, v, y, w, h, d, c) => {
        const p = f(u, v, y + h / 2);
        o.box(p.x, p.y, p.z, w, h, d, an, c);
      },
      WD = ['#8d7557', '#97805f', '#836b4e', '#9c8767'];
    Bc.pier = { x: px, z: pz, f, an };
    const END = 470,
      wide = (u) => (u > 318 ? [-34, 52] : [-11, 11]);
    let g = 0;
    for (let u = 0; u < END; u += 11.75) {
      const [v0, v1] = wide(u + 6),
        n = Math.round((v1 - v0) / 7.4),
        y = Y(u + 6);
      o.grp('pr' + g++);
      for (let i = 0; i < n; i++)
        box(u + 5.87, mix(v0, v1, (i + 0.5) / n), y - 0.42, 11.6, 0.42, (v1 - v0) / n - 0.06, WD[(g * 3 + i * 7) & 3]);
      for (let i = 0; i <= n; i += u > 318 ? 2 : 1) {
        const v = mix(v0 + 0.8, v1 - 0.8, i / n);
        o.beam(f(u + 1, v, -9), f(u + 1, v, y - 0.4), 0.55, '#5c4a36');
      }
      o.beam(f(u + 1, v0, y - 0.85), f(u + 1, v1, y - 0.85), 0.5, '#6b573f');
      if (u > 20)
        for (const s of [0, 1])
          o.beam(f(u + 1, s ? v1 - 0.8 : v0 + 0.8, -3), f(u + 12.5, s ? v1 - 0.8 : v0 + 0.8, y - 1), 0.28, '#5c4a36');
      for (const v of [v0 + 0.25, v1 - 0.25]) {
        for (const h of [0.55, 1.1]) o.beam(f(u, v, y + h), f(u + 11.75, v, y + h), 0.09, W);
        for (let q = 0; q < 4; q++) o.beam(f(u + q * 2.94, v, y), f(u + q * 2.94, v, y + 1.12), 0.1, W);
        if (g % 2) {
          o.beam(f(u + 6, v, y), f(u + 6, v, y + 5.2), 0.16, '#41525c');
          LT(...f(u + 6, v, y + 5.35).toArray(), '#ffd9a0', 9, 1.6, 9);
        }
      }
    }
    for (let v = -34; v <= 52; v += 7) LT(...f(END, v, 5.6).toArray(), '#ffcf90', 4, 1.2, 9);
    /* the gate at its land end: a blue arch with bulbs, no name on it */
    o.grp('gate');
    for (const s of [-1, 1]) o.beam(f(3, s * 10.5, 0), f(3, s * 10.5, 7.2), 0.8, '#2f6fae');
    for (let i = 0; i < 12; i++) {
      const p = (k) => f(3, -10.5 + 21 * k, 7.2 + 3.2 * Math.sin(Math.PI * k));
      o.beam(p(i / 12), p((i + 1) / 12), 0.7, '#2f6fae');
      o.beam(p(i / 12).setY(p(i / 12).y - 1.5), p((i + 1) / 12).setY(p((i + 1) / 12).y - 1.5), 0.4, '#f0e9d8');
      LT(...p((i + 0.5) / 12).toArray(), '#ffe2a8', 5, 0.9, 9);
    }
    /* booths and a long arcade hall */
    const CC = ['#d8574a', '#e9b23c', '#3f9f9a', '#e6e0d0', '#4a7fc0', '#d98cae'];
    for (let i = 0; i < 9; i++) {
      const u = 96 + i * 23,
        v = i % 2 ? 6.4 : -6.4;
      o.grp('bt' + i);
      box(u, v, Y(u), 9, 3.1, 5.4, CC[i % 6]);
      box(u, v + (v < 0 ? 2.75 : -2.75), Y(u) + 0.9, 7.6, 1.5, 0.12, '#ffe9c0');
      for (let q = 0; q < 5; q++)
        box(
          u - 3.8 + q * 1.9,
          v + (v < 0 ? 3.6 : -3.6),
          Y(u) + 2.75,
          0.95,
          0.09,
          1.9,
          q % 2 ? '#f4f0e6' : CC[(i + 2) % 6],
        );
      box(u, v, Y(u) + 3.1, 9.6, 0.35, 6, '#f1ece0');
      LT(...f(u, v + (v < 0 ? 3.4 : -3.4), Y(u) + 2.4).toArray(), '#ffdca0', 8, 1.8, 9);
    }
    o.grp('hall');
    box(346, -22, 4.6, 40, 7.5, 18, '#e9dfc8');
    box(346, -22, 12.1, 42, 0.5, 20, '#b8503e');
    for (let i = 0; i < 8; i++) {
      box(329 + i * 4.9, -12.9, 5.2, 3.4, 4.2, 0.2, '#2a3c46');
      LT(...f(329 + i * 4.9, -12.4, 10).toArray(), CC[i % 6], 7, 1.2, 9);
    }
    for (const s of [-1, 1]) {
      box(346 + s * 19, -12.5, 4.6, 3.6, 12, 3.6, '#4a7fc0');
      box(346 + s * 19, -12.5, 16.6, 4.4, 1.6, 4.4, '#e9b23c');
    }
    /* the wheel */
    {
      o.grp('bwh');
      const cu = 440,
        cv = 26,
        H = 28,
        r = 23,
        n = 20,
        w = (a, q, v) => f(cu + Math.cos(a) * q, cv + v, 4.6 + H + Math.sin(a) * q);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1) / n) * TAU,
          c = ['#d2382f', '#f0c92c', '#2a7fc4', '#f4f0e6'][i & 3];
        for (const v of [-1.5, 1.5]) {
          o.beam(w(a, r, v), w(b, r, v), 0.34, W);
          o.beam(w(a, r * 0.62, v), w(b, r * 0.62, v), 0.2, W);
          o.beam(w(a, 1.2, v), w(a, r, v), 0.2, W);
          LT(...w((a + b) / 2, r, v).toArray(), '#ffffff', 5, 1.1, 11, i / n);
          LT(...w(a, r * 0.8, v).toArray(), '#ffffff', 4, 0.9, 11, i / n + 0.12);
          LT(...w(a, r * 0.42, v).toArray(), '#ffffff', 4, 0.8, 11, i / n + 0.3);
        }
        const p = w(a, r + 0.2, 0);
        o.box(p.x, p.y - 1.4, p.z, 1.9, 1.2, 1.9, an, c);
        o.box(p.x, p.y + 0.5, p.z, 2.3, 0.14, 2.3, an, c);
        o.beam(V3(p.x, p.y - 1, p.z), V3(p.x, p.y + 0.6, p.z), 0.1, W);
      }
      o.beam(w(0, 0, -5), w(0, 0, 5), 1.4, '#c4c9cc');
      for (const v of [-1, 1])
        for (const e of [-1, 1]) o.beam(f(cu + e * 11, cv + v * 7.5, 4.5), w(0, 0, v * 4.4), 0.9, '#2f6fae');
    }
    /* the coaster: a closed line over the platform */
    {
      const n = 132,
        c = (t) => {
          const a = t * TAU;
          return f(
            396 + 62 * Math.cos(a) + 7 * Math.cos(3 * a),
            8 + 30 * Math.sin(a) + 9 * Math.sin(2 * a),
            4.6 + 9.5 + 6.5 * Math.sin(2 * a + 0.6) + 4.6 * Math.sin(3 * a + 2.1),
          );
        };
      rail = c;
      const L = [];
      for (let i = 0; i < n; i++) L.push(c(i / n));
      for (let i = 0; i < n; i++) {
        const a = L[i],
          b = L[(i + 1) % n],
          d = b.clone().sub(a),
          s = V3(-d.z, 0, d.x).normalize().multiplyScalar(0.62);
        if (i % 11 === 0) o.grp('rc' + i / 11);
        for (const e of [-1, 1])
          o.beam(a.clone().addScaledVector(s, e), b.clone().addScaledVector(s, e), 0.2, '#e9b23c');
        o.beam(a.clone().sub(s), a.clone().add(s), 0.14, '#e9b23c');
        const q = a.clone();
        q.y -= 0.55;
        const h = b.clone();
        h.y -= 0.55;
        o.beam(q, h, 0.28, '#d9a02e');
        if (i % 3 === 0) {
          const ft = a.clone();
          ft.y = GY + 4.5;
          const s2 = s.clone().multiplyScalar(1.6 + (a.y - ft.y) * 0.09);
          for (const e of [-1, 1])
            o.beam(ft.clone().addScaledVector(s2, e), a.clone().addScaledVector(s, e * 0.6), 0.22, W);
          if (a.y - ft.y > 7)
            o.beam(
              ft.clone().lerp(a, 0.5).addScaledVector(s2, 0.5),
              ft.clone().lerp(a, 0.5).addScaledVector(s2, -0.5),
              0.14,
              W,
            );
          LT(a.x, a.y - 0.3, a.z, '#ffd070', 4, 0.9, 9);
        }
      }
    }
    St.reg(o.build('#ffdcb0', 0, 0.12), () => ({ kind: 'steel', towers: [{ k: 0.6 }] }));
    /* its train */
    const g1 = new THREE.BoxGeometry(2.3, 1, 1.5);
    g1.translate(0, 0.75, 0);
    cars = [];
    for (let i = 0; i < 5; i++) {
      const m = City.solidMesh(g1, i ? '#c8342a' : '#2a7fc4');
      m.frustumCulled = !1;
      City.group.add(m);
      cars.push(m);
    }
    things();
  };
  /* ================= palms, umbrellas, towels and those who lie on them ================= */
  const VC = 'varying vec3 vP,vN;';
  let palm = null,
    lay = null;
  const things = () => {
    {
      const P = [],
        N = [],
        U = [],
        I = [];
      /* trunk: ringed, a little bent */
      const K = 6,
        S = 6;
      for (let i = 0; i <= S; i++)
        for (let j = 0; j <= K; j++) {
          const t = i / S,
            a = (j / K) * TAU,
            r = mix(0.021, 0.0125, t) * (i ? 1 : 1.5);
          P.push(Math.cos(a) * r + 0.05 * t * t, t * 0.9, Math.sin(a) * r);
          N.push(Math.cos(a), 0, Math.sin(a));
          U.push(j / K, t, 0);
        }
      for (let i = 0; i < S; i++)
        for (let j = 0; j < K; j++) {
          const p = i * (K + 1) + j;
          I.push(p, p + K + 1, p + 1, p + 1, p + K + 1, p + K + 2);
        }
      /* fronds: each a bent blade folded along its rib; old ones hang */
      for (let q = 0; q < 26; q++) {
        const a = q * 2.399,
          up = 1 - q / 26,
          l = 0.23 + 0.07 * R(),
          M = 5,
          wd = 0.034 + 0.01 * R(),
          o = P.length / 3,
          c = Math.cos(a),
          s = Math.sin(a);
        for (let i = 0; i <= M; i++) {
          const t = i / M,
            h = t * l,
            y = 0.9 + h * mix(-0.35, 1.25, up) - t * t * l * mix(0.95, 1.35, up),
            r = h * mix(0.72, 0.8, up),
            w = wd * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)) ** 0.6;
          for (const e of [-1, 0, 1]) {
            P.push(0.05 + c * r - s * w * e, y - Math.abs(e) * w * 0.55, s * r + c * w * e);
            N.push(c * 0.25 - s * e * 0.5, 0.85, s * 0.25 + c * e * 0.5);
            U.push(e, t, 1 + up);
          }
        }
        for (let i = 0; i < M; i++)
          for (let e = 0; e < 2; e++) {
            const p = o + i * 3 + e;
            I.push(p, p + 3, p + 1, p + 1, p + 3, p + 4);
          }
      }
      const g = new THREE.InstancedBufferGeometry(),
        A = [];
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3));
      g.setIndex(I);
      for (let u = 0.012; u < 0.99; u += 0.0052)
        for (const s of [Bc.W - 4, Bc.W + 9, Bc.W + 24]) {
          if (R() < 0.14) continue;
          const [x, z] = spot(u + (s % 3) * 0.0008, s + R() * 1.5);
          const cl = City.cls(x, z);
          if (cl !== 1 && cl !== 3) continue;
          if (City.hit?.(x, GY + 3, z)) continue;
          A.push(x, z, 13 + 9 * R(), R());
        }
      for (let i = 0; i < 46; i++) {
        const [x, z] = spot(R(), 44 + 50 * R());
        if (City.cls(x, z) === 3) for (let q = 0; q < 3; q++) A.push(x + R() * 7, z + R() * 7, 9 + 9 * R(), R());
      }
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
      g.instanceCount = A.length / 4;
      palm = new THREE.Mesh(
        g,
        G.mat(
          `${VC}attribute vec3 aU;attribute vec4 iA;varying vec3 vU;varying float vS;void main(){vec3 p=position*iA.z,n=normal;float a=iA.w*6.283,c=cos(a),s=sin(a);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);
 float gu=.6+.4*sin(uT*.43+iA.x*.013+iA.y*.009),h=position.y;vec2 b=vec2(sin(uT*.95+iA.x*.05),cos(uT*.8+iA.y*.05))*h*h*iA.z*.018*gu+uWv.xy*uWv.z*h*h*iA.z*.2;p.xz+=b;if(aU.z>.5){float t=aU.y;p.y+=t*t*iA.z*.02*gu*sin(uT*2.3+position.x*30.+iA.w*40.);p.xz+=t*t*iA.z*.012*gu*vec2(sin(uT*3.1+position.z*40.),cos(uT*2.7+position.x*40.))+uWv.xy*uWv.z*t*t*iA.z*.12;}
 vU=aU;vS=iA.w;vP=vec3(iA.x,GY0+max(isl4(iA.xy).r,0.)*0.,iA.y)+p;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(distance(iA.xy,uCam.xz)>7000.)gl_Position=vec4(2.,2.,2.,1.);}`.replace(
            'GY0',
            '4.',
          ),
          `${VC}varying vec3 vU;varying float vS;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),a;float ao=1.,tr=0.;if(vU.z<.5){a=mix(vec3(.2,.165,.125),vec3(.34,.3,.24),step(.35,fract(vU.y*34.)))*(.8+.4*vn(vP.xy*4.));}
 else{float px=max(fwidth(vU.y),1e-3),e=abs(vU.x),lf=abs(fract(vU.y*26.+e*2.2)-.5);if(e>.1&&lf>mix(.36,.5,smoothstep(.012,.05,px)))discard;float old=smoothstep(1.3,1.05,vU.z);a=mix(mix(vec3(.05,.095,.022),vec3(.115,.165,.045),vU.y),vec3(.26,.19,.1),old*.75);a*=.8+.4*vS;if(!gl_FrontFacing)n=-n;n.y=abs(n.y);ao=mix(.55,1.,vU.y);tr=1.;}
 float sv=sunVis(vP,vec3(0.,1.,0.));vec3 c=litv(a*(1.-.9*burnt(vP)),vP,n,ao*skyAO(vP,vec3(0.,1.,0.)),sv);c+=tr*a*vec3(1.1,1.2,.45)*uSunC*sv*(.12+.3*pow(max(dot(V,uSun),0.),3.))*.4;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
      palm.frustumCulled = !1;
      City.group.add(palm);
      Bc.palms = A.length / 4;
    }
    {
      /* one place in the sand: umbrella, towel, somebody on it; which of them there are says the seed */
      const P = [],
        T = [];
      const tri = (...v) => {
        for (const p of v) P.push(...p);
      };
      const part = (t, f) => {
        const o = P.length / 3;
        f();
        for (let i = o; i < P.length / 3; i++) T.push(t);
      };
      const bx = (x, y, z, w, h, d) => {
        const q = (i, j, k) => [x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2],
          F = (a, b, c, e) => {
            tri(a, b, c);
            tri(a, c, e);
          };
        F(q(-1, 1, -1), q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1));
        F(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1));
        F(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1));
        F(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1));
        F(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1));
      };
      for (let i = 0; i < 8; i++)
        part(i & 1 ? 1 : 0, () => {
          const a = (i / 8) * TAU,
            b = ((i + 1) / 8) * TAU;
          tri(
            [0, 2.35, 0],
            [Math.cos(b) * 1.35, 1.92, Math.sin(b) * 1.35],
            [Math.cos(a) * 1.35, 1.92, Math.sin(a) * 1.35],
          );
        });
      part(2, () => bx(0, 1.05, 0, 0.05, 2.3, 0.05));
      part(3, () => bx(1.35, 0.03, 0.2, 0.95, 0.04, 2));
      /* a body: tapered tubes, a head, trunks and a top */
      const tub = (a, b, r0, r1, sy = 1, K = 7) => {
        const A = V3(...a),
          B = V3(...b),
          d = B.clone().sub(A).normalize(),
          x = V3(0, 1, 0).cross(d).normalize(),
          y = V3().crossVectors(d, x),
          at = (c, r, t) => [
            c.x + x.x * Math.cos(t) * r + y.x * Math.sin(t) * r * sy,
            c.y + x.y * Math.cos(t) * r + y.y * Math.sin(t) * r * sy,
            c.z + x.z * Math.cos(t) * r + y.z * Math.sin(t) * r * sy,
          ];
        for (let i = 0; i < K; i++) {
          const u = (i / K) * TAU,
            v = ((i + 1) / K) * TAU;
          tri(at(A, r0, u), at(B, r1, u), at(B, r1, v));
          tri(at(A, r0, u), at(B, r1, v), at(A, r0, v));
          tri([A.x, A.y, A.z], at(A, r0, u), at(A, r0, v));
          tri([B.x, B.y, B.z], at(B, r1, v), at(B, r1, u));
        }
      };
      part(4, () => {
        tub([1.35, 0.17, -0.36], [1.35, 0.16, 0.02], 0.2, 0.15, 0.6);
        tub([1.35, 0.17, -0.5], [1.35, 0.17, -0.34], 0.06, 0.07);
        tub([1.24, 0.13, 0.3], [1.19, 0.2, 0.72], 0.085, 0.06);
        tub([1.19, 0.2, 0.72], [1.2, 0.1, 1.12], 0.06, 0.04);
        tub([1.46, 0.13, 0.3], [1.49, 0.12, 0.74], 0.085, 0.06);
        tub([1.49, 0.12, 0.74], [1.5, 0.09, 1.16], 0.06, 0.04);
        tub([1.15, 0.17, -0.3], [1.04, 0.1, 0], 0.05, 0.042);
        tub([1.04, 0.1, 0], [1.1, 0.12, 0.26], 0.042, 0.032);
        tub([1.55, 0.17, -0.3], [1.7, 0.12, -0.52], 0.05, 0.042);
        tub([1.7, 0.12, -0.52], [1.46, 0.12, -0.68], 0.042, 0.032);
      });
      part(4, () => tub([1.35, 0.2, -0.72], [1.35, 0.2, -0.5], 0.085, 0.095, 1.05, 8));
      part(5, () => tub([1.35, 0.17, -0.77], [1.35, 0.19, -0.6], 0.09, 0.112, 1, 8));
      part(6, () => tub([1.35, 0.155, 0], [1.35, 0.15, 0.32], 0.165, 0.185, 0.62));
      const g = new THREE.InstancedBufferGeometry(),
        A = [];
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1));
      const n = G.level > 1 ? 1500 : G.level ? 1000 : 300;
      for (let i = 0; i < n; i++) {
        const c = Math.floor(R() * 14) / 14 + 0.035,
          [x, z] = spot(clamp(c + (R() - 0.5) * 0.085, 0.01, 0.99), 9 + 58 * R() * R() + 6 * R());
        if (City.cls(x, z) !== 3 || Math.hypot(x - Bc.pier.x, z - Bc.pier.z) < 14) continue;
        A.push(x, z, R() * 6.28, R());
      }
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
      g.instanceCount = A.length / 4;
      lay = new THREE.Mesh(
        g,
        G.mat(
          `${VC}attribute float aT;attribute vec4 iA;flat varying vec2 vK;void main(){vec3 p=position;float k=fract(iA.w*7.13),q=fract(iA.w*31.7);if(aT<2.5&&k>.62||aT>3.5&&q>.72){gl_Position=vec4(2.,2.,2.,1.);return;}if(aT<1.5)p.y+=.03*sin(uT*2.+iA.w*50.+p.x*2.);float c=cos(iA.z),s=sin(iA.z);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);vK=vec2(aT,iA.w);vP=vec3(iA.x,4.,iA.y)+p;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(distance(iA.xy,uCam.xz)>2600.)gl_Position=vec4(2.,2.,2.,1.);}`,
          `${VC}flat varying vec2 vK;vec3 pal(float h){return h<.16?vec3(.72,.1,.08):h<.32?vec3(.9,.62,.08):h<.48?vec3(.05,.32,.6):h<.62?vec3(.06,.45,.4):h<.76?vec3(.85,.3,.42):h<.88?vec3(.85,.83,.78):vec3(.9,.42,.1);}
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),a;if(dot(n,vP-uCam)>0.)n=-n;float t=vK.x,s=vK.y;a=t<.5?pal(fract(s*3.3)):t<1.5?vec3(.86,.84,.8):t<2.5?vec3(.6):t<3.5?mix(pal(fract(s*9.1)),vec3(.85),.25*step(.5,fract(vP.x*3.+vP.z*2.))):t<4.5?mix(vec3(.62,.4,.27),vec3(.28,.15,.09),fract(s*5.9)):t<5.5?mix(vec3(.05,.035,.03),vec3(.35,.22,.1),fract(s*17.)):pal(fract(s*13.7));
 float sv=sunVis(vP,n);vec3 c=litv(a*(1.-.9*burnt(vP)),vP,n,1.,sv);if(t<1.5)c+=a*uSunC*sv*.1*max(-n.y,0.);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
      lay.frustumCulled = !1;
      City.group.add(lay);
    }
  };
  const m4 = new THREE.Matrix4(),
    q = V3(),
    e = V3(),
    up = V3(0, 1, 0);
  let T = 0;
  Bc.step = (dt) => {
    if (!cars || !(dt > 0)) return;
    const c = G.cam.position,
      d = Math.hypot(c.x - Bc.pier.x, c.z - Bc.pier.z);
    for (const m of [palm, lay]) m.visible = d < (m === palm ? 9000 : 4500);
    if (d > 5000) return;
    const y = rail(T).y;
    T = (T + (dt * Math.sqrt(Math.max(9, 2 * 9.81 * (GY + 30 - y) * 0.62))) / 420) % 1;
    cars.forEach((m, i) => {
      const t = T - i * 0.0068;
      q.copy(rail(t));
      e.copy(rail(t + 0.004));
      m4.lookAt(e, q, up);
      m.quaternion.setFromRotationMatrix(m4).multiply(TURN);
      m.position.copy(q);
      m.updateMatrixWorld();
    });
  };
  const TURN = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI / 2);
}
