/* Toronto Pearson, laid out like the real one but in the flat north-east of this map: three runways towards the south-west, two across
   them, the crescent of terminal 1 with its round pier, terminal 3, the infield with cargo, concourse, tower and the great de-icing pads.
   a runs north-east along runway 05, b south-east along 15: every runway is parallel to an axis. */
{
  const PI2 = Math.PI,
    P2 = PI2 / 2;
  const grand = {
      wall: '#c9c8c2',
      frame: '#f3f4f2',
      skin: '#d3d8d9',
      tint: '#7d9ba4',
      seat: '#2c3338',
      soffit: '#eceae4',
    },
    brick = {
      wall: '#b9a48e',
      frame: '#e9e7e0',
      skin: '#cdd0cc',
      tint: '#6e8c8c',
      seat: '#3c2f45',
      soffit: '#e8dfcd',
    };
  /* terminal 1: the crescent under one long arch, what lies behind it, straight piers, the round one */
  Ax.bay('yyzA', { ...grand, d: 66, H: 16.5, roof: 'arc', arch: 1, sky: 2, bend: 254, seed: 41, plant: 0 });
  Ax.bay('yyzL', { ...grand, d: 60, H: 13.6, kind: 'pier', bend: 317, seed: 42 });
  Ax.bay('yyzP', { ...grand, d: 38, H: 13, kind: 'pier', roof: 'vault', seed: 43, plant: 0 });
  Ax.bay('yyzH', { ...grand, d: 40, H: 14, kind: 'pier', roof: 'vault', bend: 127, sky: 2, seed: 44, plant: 0 });
  /* terminal 3 */
  Ax.bay('yyzT', { ...brick, d: 54, H: 17, roof: 'vault', arch: 1, sky: 2, seed: 45, plant: 0 });
  Ax.bay('yyzQ', { ...brick, d: 30, H: 12, kind: 'pier', seed: 46 });
  Ax.bay('yyzR', { ...brick, d: 34, H: 13.4, kind: 'pier', roof: 'fan', bend: 240 / TAU, seed: 47, plant: 0 });
  /* the infield concourse: plain, low, clad in sheet */
  Ax.bay('yyzI', {
    ...grand,
    d: 32,
    H: 11.4,
    kind: 'pier',
    wall: '#aeb6ba',
    skin: '#c3cacd',
    seat: '#7a2a22',
    seed: 48,
  });

  const C1 = [1585, 558] /* centre of the crescent */,
    KERB = 221 /* its front */,
    U = [-Math.SQRT1_2, Math.SQRT1_2] /* the way the long pier goes */,
    H1 = [C1[0] + 659 * U[0], C1[1] + 659 * U[1]] /* centre of the round pier */,
    R3 = [1022, 142] /* the round end of terminal 3 */,
    D3 = [-0.8573, 0.5148] /* the way to it */,
    S3 = [1213, 27],
    PAD = [732, 840, 959, 1075, 1186, 1299],
    HOTEL = [
      /* a, b, along a, along b, floors, style */
      [2160, 440, 66, 26, 13, 3],
      [2262, 340, 30, 46, 16, 4],
      [2350, 236, 60, 24, 12, 2],
      [2352, 410, 34, 34, 15, 4],
      [2070, 872, 74, 24, 10, 5],
      [2186, 838, 34, 40, 14, 3],
      [2300, 806, 70, 24, 12, 2],
      [2362, 960, 30, 44, 17, 4],
    ],
    NM = ['LAKESHORE', 'MAPLE HOUSE', 'NORTHWAY', 'THE GATE', 'BIRCHWOOD', 'AVIA', 'HARBOURFRONT', 'KING STREET'],
    /* the elevated trains: between the terminals and the far car park, and the one to the city */
    LINK = [
      [1448, 612],
      [1448, 250],
      [1452, 70],
      [1330, -60],
      [1303, -200],
      [1345, -345],
      [1500, -372],
      [1795, -236],
    ],
    LINKR = [600, 160, 160, 130, 80, 160],
    CITYL = [
      [1462, 560],
      [1462, 210],
      [1560, 130],
      [1810, 60],
      [2080, -120],
      [2520, -330],
    ],
    CITYR = [130, 200, 300, 400],
    FALL = ['#a5301a', '#b8451a', '#8f2416', '#c26a1c', '#7c2a1a', '#b98a26'];
  const on = (c, r, t) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r];
  /* ---------- things of its own that move or wave ---------- */
  const own = {
    /* a leaf with eleven points, drawn for this airport: right half from the tip down */
    *leaf() {
      const h = [
          [0, 0.98],
          [0.13, 0.7],
          [0.27, 0.77],
          [0.21, 0.38],
          [0.45, 0.62],
          [0.5, 0.49],
          [0.78, 0.55],
          [0.68, 0.32],
          [0.86, 0.2],
          [0.44, -0.12],
          [0.52, -0.3],
          [0.06, -0.22],
          [0.05, -0.72],
        ],
        r = [];
      for (const [x, y] of h) r.push(x, y);
      for (const [x, y] of h.slice().reverse()) r.push(-x, y);
      const n = 128,
        D = new Uint8Array(n * n);
      for (let j = 0; j < n; j++) {
        if (j % 8 === 0) yield;
        for (let i = 0; i < n; i++) {
          let c = 0;
          for (let k = 0; k < 16; k++)
            c += Ax.inRing(r, ((i + (k & 3) / 4 + 0.125) / n) * 2 - 1, ((j + (k >> 2) / 4 + 0.125) / n) * 2 - 1)
              ? 1
              : 0;
          D[j * n + i] = (c * 255) / 16;
        }
      }
      const t = new THREE.DataTexture(D, n, n, THREE.RedFormat);
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = !0;
      t.unpackAlignment = 1;
      t.needsUpdate = !0;
      return t;
    },
    flag(K, a, b, top, l) {
      const g = new THREE.PlaneGeometry(l, l / 2, 40, 14);
      g.translate(l / 2 + 0.4, -l / 4, 0);
      const p = K.W(a, b),
        V = City.shaders.VCOM,
        m = new THREE.Mesh(
          g,
          (this.fm ??= G.mat(
            V +
              `uniform vec3 uO;varying vec2 vU;void main(){vU=uv;vec3 q=position;float k=smoothstep(0.,.35,uv.x),t=uT*3.1;float w=k*(sin(q.x*.55-t)*.85+sin(q.x*.9+q.y*.35-t*1.37)*.35),d=k*(cos(q.x*.55-t)*.47+cos(q.x*.9+q.y*.35-t*1.37)*.31);
 q.y-=uv.x*uv.x*1.3;vP=uO+vec3(q.x*.93+w*.3,q.y,q.x*.36+w);vN=normalize(vec3(-d,0.,1.));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
            V +
              `uniform sampler2D tLeaf;varying vec2 vU;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float w=fwidth(vU.x),r=1.-smoothstep(.25-w,.25+w,.5-abs(vU.x-.5));vec2 q=vec2((vU.x-.5)*2.*1.12,(vU.y-.48)*1.12)+.5;if(abs(q.x-.5)<.5&&abs(q.y-.5)<.5)r=max(r,texture2D(tLeaf,q).r);
 vec3 a=mix(vec3(.76,.75,.73),vec3(.58,.018,.022),r);a*=.95+.05*sin(vU.x*900.)*sin(vU.y*500.);float sv=sunVis(vP,vec3(0.));vec3 c=litv(a,vP,n,1.,sv);c+=a*uSunC*sv*max(dot(-n,uSun),0.)*.35;c+=a*vec3(1.,.94,.82)*uNt*uNt*.55;gl_FragColor=vec4(aerial(c*(1.-burnt(vP)),uCam,vP),1.);}`,
            { side: THREE.DoubleSide, u: { uO: { value: V3() }, tLeaf: { value: this.lf } } },
          )),
        );
      m.material.uniforms.uO.value.set(p[0], GY + top, p[1]);
      m.frustumCulled = !1;
      return K.put(m);
    },
    /* snow thrown up beside the taxiways: long low heaps, grey towards the pavement */
    *banks(K, L) {
      const P = [],
        N = [],
        I = [],
        R = RNG(909),
        S = [
          [-2.6, 0],
          [-1.7, 0.55],
          [-0.5, 1],
          [0.6, 0.86],
          [1.8, 0.4],
          [3, 0],
        ];
      for (const [a0, b0, a1, b1, k = 1] of L) {
        yield;
        const l = Math.hypot(a1 - a0, b1 - b0),
          u = [(a1 - a0) / l, (b1 - b0) / l],
          n = Math.max(3, Math.round(l / 3.2)),
          o = P.length / 3,
          y = (i, j) => {
            const s = i / n,
              e = Math.min(1, Math.min(s, 1 - s) * n * 0.22),
              h =
                (0.55 +
                  0.5 * Math.sin(i * 0.37 + a0) * Math.sin(i * 0.113 + b0) +
                  0.13 * hashI(i, j, a0 | 0) +
                  0.22 * hashI(i >> 1, a0 | 0)) *
                e *
                k;
            return S[j][1] * Math.max(0, h) * 1.5 - 0.04;
          };
        for (let i = 0; i <= n; i++)
          for (let j = 0; j < S.length; j++) {
            const s = (i / n) * l,
              t = S[j][0] * (0.85 + 0.3 * hashI(i, 3, b0 | 0)) + Math.sin(i * 0.21) * 0.6,
              w = K.W(a0 + u[0] * s - u[1] * t, b0 + u[1] * s + u[0] * t);
            P.push(w[0], GY + y(i, j), w[1]);
            const dj = (y(i, Math.min(5, j + 1)) - y(i, Math.max(0, j - 1))) / 2.2,
              di = (y(Math.min(n, i + 1), j) - y(Math.max(0, i - 1), j)) / 6.4,
              na = -u[0] * di + u[1] * dj,
              nb = -u[1] * di - u[0] * dj,
              q = Math.hypot(na, 1, nb);
            N.push((K.ux * na + K.rx * nb) / q, 1 / q, (K.uz * na + K.rz * nb) / q);
            if (i && j) {
              const e = o + i * 6 + j;
              I.push(e - 7, e - 6, e - 1, e - 1, e - 6, e);
            }
          }
      }
      void R;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setIndex(I);
      g.computeBoundingSphere();
      const V = City.shaders.VCOM,
        m = new THREE.Mesh(
          g,
          (this.sm ??= G.mat(
            V + 'void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
            V +
              `void main(){float px=max(length(fwidth(vP)),1e-3);vec2 p=vP.xz;float g=VN(p,1.9),h=VN(p,6.1),f=smoothstep(.7,.08,px);vec3 n=normalize(normalize(vN)+vec3(VN(p+vec2(.2,0.),2.6)-VN(p-vec2(.2,0.),2.6),0.,VN(p+vec2(0.,.2),2.6)-VN(p-vec2(0.,.2),2.6))*.9*f);
 float y=vP.y-4.;vec3 a=mix(vec3(.3,.29,.275),vec3(.7,.72,.755),smoothstep(-.05,.5,y+(g-.5)*.45));a*=.86+.2*h*f+.08*g;a=mix(a,vec3(.2,.185,.16),smoothstep(.72,.86,FB(p+5.,.5))*.5);a*=1.-.9*burnt(vP);float sv=sunVis(vP+vec3(0.,.3,0.),n);vec3 c=litv(a,vP,n,mix(.7,1.,smoothstep(0.,.6,y)),sv);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
            { side: THREE.DoubleSide },
          )),
        );
      K.put(m);
      m.frustumCulled = !0;
    },
    /* the trains: every car a place on its line; they wait at the stations */
    T: [],
    trains(K) {
      const link = K.model(({ b }) => {
          b(0, 0.25, 0, 7.6, 0.55, 2.2, '#30363a', 5);
          b(0, 0.8, 0, 8.7, 1.05, 2.75, '#ffffff', 50);
          b(0, 1.85, 0, 8.62, 1.35, 2.68, '#18222a', 3, { tz: 0.96, tx: 0.98 });
          b(0, 3.2, 0, 8.4, 0.34, 2.56, '#ffffff', 50, { tz: 0.86 });
          for (const x of [-2.1, 2.1]) for (const s of [-1, 1]) b(x, 0.9, s * 1.37, 1.5, 2.25, 0.05, '#c9d0d2', 0);
          b(0, 3.5, 0, 2.6, 0.24, 1.7, '#9aa2a6', 5);
          for (const x of [-4.36, 4.36]) for (const s of [-0.95, 0.95]) b(x, 1.05, s, 0.06, 0.2, 0.36, '#fff4dc', 4);
        }),
        city = K.model(({ b }) => {
          b(0, 0.2, 0, 21, 0.7, 2.4, '#24282b', 5);
          b(0, 0.9, 0, 25.4, 1.2, 2.95, '#ffffff', 50);
          b(0, 2.1, 0, 25.3, 1.05, 2.9, '#141b20', 3);
          b(0, 3.15, 0, 25.2, 0.75, 2.85, '#ffffff', 50, { tz: 0.78 });
          b(0, 1.2, 1.49, 25, 0.22, 0.03, '#c9571c', 0);
          b(0, 1.2, -1.49, 25, 0.22, 0.03, '#c9571c', 0);
          for (const x of [-7, 7]) for (const s of [-1, 1]) b(x, 1, s * 1.49, 1.5, 2.1, 0.04, '#8d979c', 0);
          b(0, 3.9, 0, 9, 0.35, 1.7, '#8f979b', 5);
        });
      this.T.length = 0;
      const add = (g, n, len, col, line, side, y, stops, v, s0) => {
        const m = new THREE.InstancedMesh(g, K.thingMat(), n);
        for (let i = 0; i < n; i++) m.setColorAt(i, COL(col));
        m.frustumCulled = !1;
        K.put(m);
        this.T.push({
          m,
          n,
          len,
          w: line.w,
          k: line.k,
          side,
          y,
          stops,
          v0: v,
          s: s0,
          v: 0,
          to: 1,
          wait: 2,
          c: Array.from({ length: n }, () => ({ f: 0, dy: 0, vy: 0, r: 0 })),
        });
      };
      const L = this.L;
      add(link, 6, 9.1, '#e9ecec', L.link, -2.3, L.link.y, [34, L.link.at3, L.link.w.L - 34], 12, 60);
      add(link, 6, 9.1, '#e9ecec', L.link, 2.3, L.link.y, [34, L.link.at3, L.link.w.L - 34], 12, L.link.w.L - 60);
      add(city, 3, 26, '#d9dcda', L.city, 0, L.city.y, [48, L.city.w.L - 45], 17, 48);
    },
    /* point of a line of [a, b, s] at s */
    at(w, s, o) {
      const q = w.ab;
      let i = 0,
        j = q.length - 1;
      while (j - i > 1) {
        const k = (i + j) >> 1;
        q[k][2] > s ? (j = k) : (i = k);
      }
      const t = (s - q[i][2]) / (q[j][2] - q[i][2] || 1),
        d = q[j][2] - q[i][2] || 1;
      o.a = mix(q[i][0], q[j][0], t);
      o.b = mix(q[i][1], q[j][1], t);
      o.x = (q[j][0] - q[i][0]) / d;
      o.y = (q[j][1] - q[i][1]) / d;
      return o;
    },
    q: { a: 0, b: 0, x: 0, y: 0 },
    chk: 0,
    step(K, dt, d) {
      if (!this.T.length || K.A.on < 2) return;
      const on = d < 6500;
      const look = (this.chk -= dt) < 0;
      if (look) this.chk = 0.3;
      for (const t of this.T) {
        t.m.visible = on;
        if (!on) continue;
        /* to the next stop, a wait there, back again at the end of the line */
        const goal = t.stops[t.to],
          left = goal - t.s,
          broken = t.c.some((c) => c.f);
        if (broken) t.v = 0;
        else if (t.wait > 0) t.wait -= dt;
        else {
          const v = Math.min(t.v0, Math.sqrt(1.6 * Math.abs(left)) + 0.05);
          t.v += clamp(v - t.v, -1.4 * dt, 0.9 * dt);
          t.s += Math.sign(left) * Math.min(t.v * dt, Math.abs(left));
          if (Math.abs(left) < 0.06) {
            t.v = 0;
            t.wait = 14;
            t.dir = t.to === t.stops.length - 1 ? -1 : t.to === 0 ? 1 : (t.dir ?? 1);
            t.to += t.dir;
          }
        }
        for (let i = 0; i < t.n; i++) {
          const c = t.c[i],
            s = clamp(t.s + (i - (t.n - 1) / 2) * t.len, 0.1, t.w.L - 0.1),
            q = this.at(t.w, s, this.q),
            /* the outer cars of the link stand on straight track at the ends */
            p = K.W(q.a - q.y * t.side, q.b + q.x * t.side);
          if (look) {
            const gone = K.lost(t.k + Math.min(t.w.n9 - 1, (s / t.w.d9) | 0)),
              near = S.alive && Math.abs(S.pos.y - GY - t.y - 1) < 9 && Math.hypot(S.pos.x - p[0], S.pos.z - p[1]) < 24;
            if (!c.f && (gone || near)) {
              c.f = 1;
              c.vy = 0;
              c.w = (hashI(i, 5) - 0.5) * 1.6;
              Sh.bits?.('cbit', V3(p[0], GY + t.y + 1.5, p[1]), V3(0, 2, 0), 14, 7, { r: 3 });
              Sh.bits?.('glass', V3(p[0], GY + t.y + 2, p[1]), V3(0, 2, 0), 22, 8, { r: 3 });
            } else if (c.f && !gone && !near && S.alive && !S.wreck) c.f = c.dy = c.r = 0;
          }
          if (c.f && dt > 0) {
            c.vy -= 9.81 * dt;
            c.dy = Math.max(-t.y + 0.2, c.dy + c.vy * dt);
            if (c.dy > -t.y + 0.25) c.r += c.w * dt;
          }
          const h = Math.atan2(q.y, q.x) + K.ang;
          this.M.makeRotationY(-h);
          if (c.r) this.M.multiply(this.M2.makeRotationX(c.r));
          this.M.setPosition(p[0], GY + t.y + c.dy, p[1]);
          t.m.setMatrixAt(i, this.M);
        }
        t.m.instanceMatrix.needsUpdate = !0;
      }
      if (look && this.F) this.F.visible = !K.lost('mastF');
    },
    M: new THREE.Matrix4(),
    M2: new THREE.Matrix4(),
  };
  /* where snow lies in heaps: filled by draw */
  const HEAP = [];
  Ax.plan({
    code: 'YYZ',
    name: 'Toronto Pearson',
    word: 'TORONTO',
    snow: 1,
    seed: 78,
    o: [18800, -15500],
    h: 46.46,
    hd: 90,
    runways: [
      { n: '23', m: '05', a: [1199, -1612], b: [-2190, -1612], W: 61, app: [16, 16], gs: -118, wall: 0 },
      { n: '24R', m: '06L', a: [2136, 1699], b: [-820, 1699], W: 61, app: [16, 16], gs: 118, wall: 0 },
      { n: '24L', m: '06R', a: [1800, 2004], b: [-943, 2004], W: 61, app: [16, 14], gs: -118, wall: 0 },
      { n: '33R', m: '15L', a: [450, 1404], b: [450, -1964], W: 61, app: [14, 14], gs: -118, wall: 0 },
      { n: '33L', m: '15R', a: [-616, 828], b: [-616, -1942], W: 61, app: [14, 14], gs: -118, wall: 0 },
    ],
    /* they land on 23 and on the outer one of the two in the south, and leave from 23 and from the inner one */
    use: { arr: [2, 0], dep: [1, 0] },
    occ: { F: 0.85, D: 0.85, E: 0.75, C: 0.9, A: 0.8, B: 0.75, N: 0.8, S: 0.72, K: 0.7, I: 0.7 },
    flights: 11,
    glow: [
      [815, 1262, -600, 660],
      [840, 2280, 640, 1350],
      [-300, 170, -725, 660],
      [-40, 215, 690, 1350],
    ],
    core: [-300, 2100, -950, 1350],
    dark: (a, b) => (a > 850 && b > -620 && b < 1290) || (a > -320 && a < 175 && b > -730 && b < 660),
    /* two on the pads, one before its hangar */
    guests: [
      { a: 150, b: PAD[1], da: 1, db: 0, w: 1, liv: 1 },
      { a: 150, b: PAD[3], da: 1, db: 0, w: 0, liv: 4 },
      { a: 1105, b: -690, da: 1, db: 0, w: 1, liv: 2 },
    ],
    draw(K) {
      const {
          tw,
          tl,
          ent,
          ret,
          ap,
          stand,
          rd,
          pt,
          lamp,
          mast,
          disc,
          wearOf,
          svc,
          svcLine,
          APRON,
          maple,
          thing,
          sign,
          pool,
        } = K,
        F = -436,
        E = 267,
        B = 640,
        A = 728,
        L = 815,
        C = 1518,
        D = 1436,
        DD = 1852,
        M = 1340,
        /* one of the three lines beside the terminals to the next */
        x = (n, b, a0, a1, dir) =>
          tw(
            n,
            [
              [a0, b],
              [a1, b],
            ],
            { dir },
          );
      /* ---- the long lines ---- */
      /* H beside 23: west of F only those who have landed, back again on the line south of it */
      x('H', -1390, -2171, F, 0);
      x('H', -1390, F, E, 0);
      x('H', -1390, E, 1181, 1);
      tw(
        'H4',
        [
          [-1720, -1390],
          [-1720, -1296],
          [F, -1296],
        ],
        { dir: 1, R: 46 },
      );
      x('J', -1796, -2171, -760, 0);
      tw('F', [
        [F, -1922],
        [F, -1390],
      ]);
      tw(
        'F',
        [
          [F, -1390],
          [F, 840],
        ],
        { dir: 1 },
      );
      tw('F', [
        [F, 840],
        [F, C],
      ]);
      tw('E', [
        [E, -1390],
        [E, C],
      ]);
      tw('B', [
        [B, -1946],
        [B, -1390],
      ]);
      tw(
        'B',
        [
          [B, C],
          [B, -1390],
        ],
        { dir: 1 },
      );
      tw(
        'A',
        [
          [A, -1390],
          [A, D],
        ],
        { dir: 1 },
      );
      tw(
        'L',
        [
          [L, 1130],
          [L, -1390],
        ],
        { dir: 1 },
      );
      tw(
        'M',
        [
          [L, 1130],
          [L + 210, M],
          [2140, M],
        ],
        { dir: 1, R: 120 },
      );
      x('C', C, -802, B, 1);
      x('C', C, B, 2118, 1);
      x('D', D, B, 2118, 1);
      x('W', DD, -925, 1782, 0);
      /* ---- across ---- */
      for (const [n, b, a0, dir] of [
        ['N', -1010, F, 1],
        ['R', -410, F, 1],
        ['S', -83, E, 1],
        ['T', 840, E, 1],
      ])
        x(n, b, a0, L, dir);
      for (const [n, b, d] of [
        ['AK', 372, 1],
        ['AG', -700, -1],
        ['AJ', -240, -1],
        ['AL', 160, -1],
        ['AM', 620, -1],
        ['AN', 1060, -1],
      ])
        d > 0 ? x(n, b, B, L, 1) : x(n, b, L, B, 1);
      x('T', 840, F, -83, 0);
      tw('P', [
        [-83, PAD[0]],
        [-83, PAD[5]],
      ]);
      tl('5', [
        [-83, 840],
        [E, 840],
      ]);
      PAD.forEach((b, i) => {
        if (i !== 1)
          tl('' + (6 - i), [
            [-83, b],
            [E, b],
          ]);
      });
      for (const [n, a] of [
        ['D1', 1094],
        ['D2', 1642],
        ['D3', 1960],
      ]) {
        tw(
          n,
          [
            [a, M],
            [a, D],
          ],
          { dir: 1 },
        );
        tw(n, [
          [a, D],
          [a, C],
        ]);
      }
      for (const [n, a] of [
        ['D8', -760],
        ['D4', -229],
        ['D2', E],
        ['D1', 709],
        ['D3', 1094],
        ['D5', 1642],
      ])
        tw(n, [
          [a, C],
          [a, DD],
        ]);
      /* ---- onto the runways and off them ---- */
      ent('H1', 0, 18, -222, 0);
      ent('Q', 0, 150, -222, 0);
      ent('H8', 0, 3371, -222, 1);
      tw('J1', [
        [-2171, -1612],
        [-2171, -1796],
      ]);
      ent('C7', 1, 18, 263, 0);
      ent('C5', 1, 140, 263, 0);
      ent('C8', 1, 2938, 181, 1);
      ent('W1', 2, 18, 152, 0);
      ent('W9', 2, 2725, 152, 1);
      ent('B5', 3, 18, B - 450, 0);
      ent('B1', 3, 3350, B - 450, 1);
      ent('F8', 4, 18, F + 616, 0);
      ent('F1', 4, 2752, F + 616, 1);
      for (const [n, s, f] of [
        ['H3', 1740, 1],
        ['H5', 2080, 1],
        ['H2', 2420, 1],
        ['H6', 1960, -1],
      ])
        ret(n, 0, s, f, -222);
      for (const [n, s, f] of [
        ['C3', 1455, 1],
        ['C2', 1980, 1],
        ['C1', 1500, -1],
      ])
        ret(n, 1, s, f, 181);
      for (const [n, s, f] of [
        ['D6', 1480, 1],
        ['D7', 1960, 1],
        ['D9', 1400, -1],
      ])
        ret(n, 2, s, f, 152);
      ret('B4', 3, 1700, 1, B - 450);
      ret('B2', 3, 1800, -1, B - 450);
      ret('F3', 4, 1450, 1, F + 616);
      ret('F2', 4, 1350, -1, F + 616);
      /* ---- aprons ---- */
      ap(L + 12, 1262, -600, 700);
      ap(L + 12, 1420, 690, 1010);
      ap(L + 30, 2080, 900, M);
      ap(2070, 2290, 1050, M + 18);
      ap(L + 12, 1182, -1070, -590);
      ap(-195, 175, -255, -19);
      ap(-305, 175, -728, -455);
      ap(8, 175, 290, 660);
      ap(-38, 222, 690, 1362);
      ap(-1292, -972, -2064, -1866);
      /* ---- lanes ---- */
      tl('1', [
        [L, -410],
        [1190, -410],
      ]);
      tl('3', [
        [L, -83],
        [1130, -83],
      ]);
      tl(
        '5A',
        [
          [L, 372],
          [1080, 372],
          [1302, 190],
        ],
        { R: 60 },
      );
      tl('7', [
        [L, 790],
        [1212, 790],
      ]);
      tl('10', [
        [1350, 950],
        [1350, M],
      ]);
      tl('11', [
        [1630, 960],
        [1630, M],
      ]);
      tl('EB', [
        [E, -137],
        [-190, -137],
      ]);
      tl(
        'FA',
        [
          [F, -640],
          [-262, -640],
          [-262, -712],
          [150, -712],
          [150, -620],
          [E, -620],
        ],
        { R: 40 },
      );
      tl('EA', [
        [E, 533],
        [80, 533],
      ]);
      tl('EA', [
        [80, 320],
        [80, 640],
      ]);
      tl(
        'JF',
        [
          [-1265, -1796],
          [-1265, -1962],
          [-992, -1962],
          [-992, -1796],
        ],
        { R: 34 },
      );
      /* ---- terminal 1: straight pier D, the small one C, the long one F with its round head, pier E ---- */
      [982, 1060, 1138].forEach((a, i) =>
        stand('D' + (32 + i * 2), a, 554, 0, 1, 1, { lane: '5A', pier: 'D', gap: 12.5 }),
      );
      [980, 1022, 1064, 1106, 1148].forEach((a, i) =>
        stand('D' + (33 + i * 2), a, 615, 0, -1, 0, { lane: '7', pier: 'D', gap: 12 }),
      );
      [322, 364, 406, 448, 490].forEach((b, i) =>
        stand('C' + (1 + i * 2), 1304, b, -1, 0, 0, {
          pier: 'C',
          gap: 12,
          nohome: 1,
          from: [
            [1360, b],
            [1304, b],
          ],
        }),
      );
      const side = (d, s, w = 32) => [C1[0] + U[0] * d + s * w * Math.SQRT1_2, C1[1] + U[1] * d + s * w * Math.SQRT1_2];
      [456, 534].forEach((d, i) =>
        stand('F' + (57 + i * 2), ...side(d, -1), Math.SQRT1_2, Math.SQRT1_2, 1, { lane: '7', pier: 'F', gap: 13 }),
      );
      [470, 548, 626].forEach((d, i) =>
        stand('F' + (60 + i * 2), ...side(d, 1), -Math.SQRT1_2, -Math.SQRT1_2, 1, { lane: '10', pier: 'F', gap: 13 }),
      );
      [182, 158.5, 135, 111.5, 88].forEach((g, i) => {
        const t = g * DEG,
          p = on(H1, 161, t);
        stand('F' + (71 + i), ...p, -Math.cos(t), -Math.sin(t), 1, {
          lane: i < 2 ? 'L' : 'M',
          /* a push back from here would block the way of everybody bound for the south side */
          nohome: i > 1,
          pier: 'F',
          gap: 14,
        });
      });
      for (let i = 0; i < 5; i++) {
        stand('E' + (68 + i * 2), 1463, 962 + i * 42.5, 1, 0, 0, { lane: '10', pier: 'E', gap: 12 });
        stand('E' + (69 + i * 2), 1525, 962 + i * 42.5, -1, 0, 0, { lane: '11', pier: 'E', gap: 12 });
      }
      /* those in the open */
      for (let i = 0; i < 4; i++) stand('H' + (1 + i), 1758, 976 + i * 76, 1, 0, 1, { lane: '11', pier: 'S' });
      for (let i = 0; i < 6; i++) stand('H' + (10 + i), 1892 + i * 44, 1206, 0, -1, 0, { lane: 'M', pier: 'S' });
      /* ---- terminal 3 ---- */
      for (let i = 0; i < 5; i++) {
        stand('B' + (10 + i), 992 + i * 42.5, -276, 0, 1, 0, { lane: '1', pier: 'B', gap: 12 });
        if (i < 4) stand('B' + (20 + i), 992 + i * 42.5, -221, 0, -1, 0, { lane: '3', pier: 'B', gap: 12 });
        stand('A' + (1 + i), 905 + i * 43, -538, 0, -1, 0, { lane: '1', pier: 'A', gap: 12 });
      }
      const s3 = (d, s) => [S3[0] + D3[0] * d - s * D3[1] * 28, S3[1] + D3[1] * d + s * D3[0] * 28];
      [44, 88].forEach((d, i) => {
        stand('C' + (24 + i), ...s3(d, 1), D3[1], -D3[0], 0, { lane: '3', pier: 'N', gap: 12 });
        stand('C' + (38 + i), ...s3(d, -1), -D3[1], D3[0], 0, { lane: '5A', pier: 'N', gap: 12 });
      });
      for (const [n, g, w, l] of [
        ['C29', 264, 1, '3'],
        ['C31', 222, 0, '3'],
        ['C32', 180, 1, 'L'],
        ['C33', 138, 0, 'L'],
        ['C34', 96, 1, '5A'],
      ]) {
        const t = g * DEG;
        stand(n, ...on(R3, w ? 69 : 67, t), -Math.cos(t), -Math.sin(t), w, { lane: l, pier: 'N', gap: w ? 14 : 12 });
      }
      /* ---- cargo, the infield concourse, the freight apron in the north-west ---- */
      for (let i = 0; i < 4; i++) {
        stand('' + (501 + i * 2), 130 - i * 80, -228, 0, -1, 1, { lane: 'EB', pier: 'K', cargo: 1, hw: 34 });
        stand('' + (500 + i * 2), 130 - i * 80, -46, 0, 1, 1, { lane: 'EB', pier: 'K', cargo: 1, hw: 34 });
        stand('' + (601 + i), -1016 - i * 78, -2048, 0, -1, 1, { lane: 'JF', pier: 'K', cargo: 1 });
      }
      [-150, -75, 0].forEach((a, i) =>
        stand('' + (523 + i * 2), a, -616, 0, 1, 1, { lane: 'FA', pier: 'I', gap: 14, nohome: 1 }),
      );
      K.mineAt('F73');
      /* ---- the pads: what was sprayed and what ran off ---- */
      const RN = RNG(515);
      PAD.forEach((b, i) => {
        for (let k = 0; k < 7; k++)
          disc(20 + RN() * 165, b + (RN() - 0.5) * 46, 9 + RN() * 13, k % 3 === (i & 1) ? 6 : 5);
        for (let k = 0; k < 2; k++) disc(-10 + RN() * 210, b + 50 + RN() * 8, 7 + RN() * 7, 7);
        for (const v of [-36, 36])
          K.ln(
            [
              [-20, b + v],
              [205, b + v],
            ],
            0,
            [2],
          );
        sign('' + (6 - i), 228, b - 27, 1, 0, 1.6, 4);
        for (const s of [-1, 1]) mast(-30 + 126 * (s + 1), b + 57, 0, 26, -s, 0, 88, 0.8);
      });
      /* old snow in the corners of the aprons */
      for (let i = 0; i < 60; i++) {
        const q = [
          [850, 1240, -596, -580],
          [2075, 2285, 1056, 1075],
          [15, 170, 640, 655],
          [-300, 170, -725, -716],
          [1200, 1255, -470, -340],
          [830, 1180, -1066, -1050],
        ][i % 6];
        disc(mix(q[0], q[1], RN()), mix(q[2], q[3], RN()), 6 + RN() * 8, 7);
      }
      /* ---- the landside of terminal 1: the road under the arch of the hall, the garden, the garage ---- */
      const kerb = [
          [2420, 40],
          [2060, 330],
          [1377, 330],
          [1377, 766],
          [2010, 766],
          [2420, 560],
        ],
        t3 = [
          [2420, -395],
          [1287, -395],
          [1287, 96],
          [1580, 96],
          [1720, -40],
          [2420, -130],
        ];
      K.arc('pt', C1[0], C1[1], 207, 135 * DEG, 207 * 1.66, 1, 17, [2]);
      pt(1362, 1392, 312, 560, [2]);
      pt(1585, 1700, 750, 784, [2]);
      pt(1455, 1675, 404, 424, [2]);
      pt(1262, 1372, -440, 110, [2]);
      rd(kerb, [160, 60, 208, 208, 160], 8.4, [2, 4]);
      rd(t3, [60, 50, 60, 70], 7, [2, 3]);
      /* round the garage */
      rd(
        [
          [1700, 340],
          [1700, 400],
          [1452, 400],
          [1452, 700],
          [1700, 700],
          [1700, 400],
        ],
        [24, 24, 90, 90],
        4.2,
        [0],
      );
      rd(
        [
          [1540, 96],
          [1540, -330],
          [1770, -330],
          [1770, -120],
          [1700, -60],
        ],
        [30, 40, 40],
        4.4,
        [0],
      );
      /* the motorway in the east, its loops, the ways between */
      rd(
        [
          [2456, -430],
          [2456, 1300],
          [2280, 1700],
          [2280, 2240],
        ],
        [500, 500],
        19,
        [1, 4, 3],
      );
      for (const b of [-60, 600]) {
        rd(
          [
            [2437, b + 76],
            [2280, b + 76],
            [2280, b - 76],
            [2434, b - 76],
          ],
          [75, 75],
          4.6,
          [2, 1],
        );
      }
      rd(
        [
          [2437, 1010],
          [1985, 1010],
          [1985, 766],
        ],
        [40],
        5.4,
        [0],
      );
      rd(
        [
          [2080, 330],
          [2110, 510],
          [2400, 510],
        ],
        [40],
        5,
        [0],
      );
      for (const q of [
        [1556, 1754, -300, -60],
        [1990, 2240, -350, -190],
        [1990, 2240, 80, 180],
      ])
        K.lot(...q);
      for (const [a, b, la, lb] of HOTEL) pt(a - la / 2 - 16, a + la / 2 + 16, b - lb / 2 - 26, b + lb / 2 + 14, [2]);
      /* ---- service roads and what drives on them ---- */
      const sr = (a0, b0, a1, b1, v, kinds, n) => {
        rd(
          [
            [a0, b0],
            [a1, b1],
          ],
          0,
          4.2,
          [3],
        );
        svcLine(a0, b0, a1, b1, v, kinds, n);
      };
      sr(858, -505, 1180, -505, 8, APRON, 7);
      sr(980, -330, 1180, -330, 8, APRON, 4);
      sr(960, 505, 1230, 505, 8, APRON, 5);
      sr(945, 668, 1200, 668, 8, APRON, 6);
      sr(1410, 940, 1410, 1300, 8, APRON, 6);
      sr(1580, 930, 1580, 1300, 8, APRON, 6);
      sr(1870, 1150, 2140, 1150, 8, APRON, 5);
      sr(-185, -176, 170, -176, 8, APRON, 5);
      sr(-185, -98, 170, -98, 8, ['dolly', 'tug', 'load', 'van'], 5);
      sr(-235, -560, -235, -470, 7, APRON, 2);
      sr(148, 300, 148, 650, 8, ['fuel', 'van', 'tug'], 4);
      sr(230, 700, 230, 1350, 9, ['fuel', 'van', 'van', 'follow'], 5);
      sr(-55, 700, -55, 1350, 8, ['fuel', 'van'], 3);
      /* the public: right-hand traffic, the terminals always on its right */
      for (const [n, o, v] of [
        [34, 1.9, 11],
        [26, -1.8, 13],
      ])
        svc(
          [
            [2418, 40 + o * 1.2],
            [2060 + o, 330 + o],
            [1377 + o, 330 + o],
            [1377 + o, 766 - o],
            [2010, 766 - o],
            [2418, 560 - o],
            [2419, 40 + o * 1.2 + 1],
          ],
          [160, 60, 208 - o, 208 - o, 160, 4],
          v,
          ['car', 'car', 'car', 'car', 'van', 'bus'],
          n,
          1,
        );
      svc(
        [
          [2418, -395],
          [1287, -395],
          [1287, 96],
          [1580, 96],
          [1720, -40],
          [2418, -130],
          [2419, -394],
        ],
        [60, 50, 60, 70, 4],
        11,
        ['car', 'car', 'car', 'van', 'bus'],
        38,
        1,
      );
      for (const [o, n, v] of [
        [6.2, 24, 24],
        [10, 22, 27],
        [14, 18, 22],
      ])
        svc(
          [
            [2456 + o, 1290],
            [2456 + o, -425],
            [2456 - o, -425],
            [2456 - o, 1290],
            [2456 + o * 0.98, 1291],
          ],
          [3, 3, 3],
          v,
          ['car', 'car', 'car', 'car', 'van', 'van'],
          n,
          1,
        );
      /* cars that set somebody down on the upper road */
      for (let t = 95; t < 178; t += 1.95)
        if (hashI(t * 10, 4) < 0.62) {
          const p = on(C1, KERB - 6.2, t * DEG);
          thing('car', p[0], p[1], (t - 90) * DEG, undefined, 6.3);
        }
      for (let b = -320; b < 40; b += 7.2)
        if (hashI(b | 0, 9) < 0.55) thing(hashI(b | 0, 3) < 0.2 ? 'van' : 'car', 1279, b, P2);
      /* ---- light ---- */
      for (let a = 1400; a < 2060; a += 46) lamp(a, 319, 11, P2, 0);
      for (let a = 1600; a < 2000; a += 46) lamp(a, 777, 11, -P2, 0);
      for (let b = -380; b < 100; b += 46) lamp(1297, b, 10, PI2, 0);
      for (let a = 1320; a < 2400; a += 52) lamp(a, -385, 11, -P2, 0);
      for (let b = -410; b < 1300; b += 56) lamp(2456, b, 14, 0);
      for (const [a0, a1, b0, b1] of K.A.LOTS)
        for (let a = a0 + 40; a < a1; a += 78) for (const b of [mix(b0, b1, 0.27), mix(b0, b1, 0.75)]) lamp(a, b, 12);
      for (let t = 95; t < 180; t += 11) pool(...on(C1, 206, t * DEG), 32);
      for (const a of [1000, 1080, 1160]) {
        mast(a, 571, 13, 13, 0, -1, 104);
        mast(a, 599, 13, 13, 0, 1, 100);
        mast(a - 10, -257, 12, 13, 0, -1, 100);
        mast(a - 10, -240, 12, 13, 0, 1, 100);
      }
      for (const d of [420, 495, 575, 650]) {
        mast(...side(d, -1, 15), 13, 13, -1, -1, 104);
        mast(...side(d, 1, 15), 13, 13, 1, 1, 104);
      }
      for (let g = 88; g <= 184; g += 23.7) {
        const t = (g - 12) * DEG;
        mast(...on(H1, 143, t), 14, 13, Math.cos(t), Math.sin(t), 108);
      }
      for (let g = 80; g < 300; g += 42)
        mast(...on(R3, 52, g * DEG), 13, 12, Math.cos(g * DEG), Math.sin(g * DEG), 104);
      for (const b of [985, 1060, 1135]) {
        mast(1478, b, 13, 13, -1, 0, 100);
        mast(1510, b, 13, 13, 1, 0, 100);
      }
      for (const b of [1010, 1085, 1160, 1235]) mast(1800, b, 0, 30, -1, 0, 108, 0.9);
      for (const a of [1900, 1990, 2080, 2170]) mast(a, 1188, 0, 28, 0, 1, 104, 0.9);
      for (const a of [900, 1000, 1100]) mast(a, -552, 0, 28, 0, 1, 104, 0.9);
      for (const a of [-140, -60, 20, 100, 160]) {
        mast(a, -252, 0, 26, 0, 1, 98, 0.9);
        mast(a, -22, 0, 26, 0, -1, 98, 0.9);
      }
      for (const a of [-190, -112, -36, 40]) mast(a, -598, 11, 13, 0, -1, 104);
      for (const b of [330, 450, 570]) mast(12, b, 0, 26, 1, 0, 100, 0.8);
      for (const a of [-1010, -1100, -1190, -1270]) mast(a, -2060, 0, 26, 0, 1, 100, 0.8);
      for (const b of [-1000, -880, -760, -640]) mast(1178, b, 0, 27, -1, 0, 104, 0.8);
      wearOf(
        [
          [
            [F, -1200],
            [F, 1400],
          ],
          [
            [E, -1300],
            [E, 1400],
          ],
          [
            [B, -1300],
            [B, 1400],
          ],
          [
            [A, -1300],
            [A, 1400],
          ],
          [
            [L, -1300],
            [L, 1000],
          ],
          [
            [-1900, -1390],
            [1100, -1390],
          ],
          [
            [-700, C],
            [2000, C],
          ],
          [
            [700, D],
            [2000, D],
          ],
        ],
        120,
      );
      /* ---- maples: the garden before the hall, the hotels, along the roads and in the loops ---- */
      let n = 0;
      const tree = (a, b, s = 1) =>
        maple(a, b, s * (0.95 + 0.4 * hashI(n, 1)), FALL[(hashI(n++, 2) * FALL.length) | 0]);
      for (let t = 92; t < 182; t += 3.2) tree(...on(C1, 176 + 6 * hashI(t | 0, 8), t * DEG));
      for (let i = 0; i < 26; i++) {
        /* a small wood on the lawn round the garage */
        const p = on(C1, mix(142, 186, hashI(i, 51)), (100 + 92 * hashI(i, 52)) * DEG);
        if (Math.abs(p[0] - 1450) > 9 && Math.abs(p[0] - 1462) > 8) tree(...p, 0.95);
      }
      for (let a = 1500; a < 1790; a += 15) if (Math.abs(a - 1700) > 9) tree(a, 356 + 8 * hashI(a | 0, 4));
      for (let b = 380; b < 740; b += 15) tree(1770 + 9 * hashI(b, 4), b, 1.1);
      for (let a = 1830; a < 2050; a += 17) {
        tree(a, 312);
        tree(a, 784, 1.1);
      }
      for (let a = 1330; a < 1980; a += 17) tree(a, -412, 1.05);
      for (const b0 of [-60, 600])
        for (let i = 0; i < 15; i++) tree(...on([2356, b0], 58 * Math.sqrt(hashI(i, b0, 3)), i * 2.4), 1.15);
      for (const [a, b, la, lb] of HOTEL)
        for (let k = 0; k < 7; k++) {
          tree(a - la / 2 - 8 + ((la + 16) * k) / 6, b - lb / 2 - 20);
          if (k % 2) tree(a - la / 2 - 10, b - lb / 2 + (lb * k) / 6);
        }
      for (let b = 640; b < 1290; b += 21) if (Math.abs(b - 1010) > 14 && (b < 690 || b > 740)) tree(2425, b, 1.1);
      for (let a = 1560; a < 1760; a += 19) for (const b of [-316, -44]) tree(a, b, 0.9);
      /* woods and hedges between the houses */
      for (const [a0, a1, b0, b1, m] of [
        [1830, 2050, 520, 640, 34],
        [1510, 1700, 110, 200, 20],
        [1980, 2070, 180, 300, 14],
        [1760, 2000, 50, 160, 22],
        [2020, 2400, 1170, 1290, 0],
        [2310, 2420, 1080, 1320, 20],
        [2140, 2260, 1480, 1700, 24],
        [2040, 2240, 1760, 1900, 26],
        [1420, 1900, 2100, 2160, 24],
        [2130, 2390, 470, 505, 14],
        [1830, 2000, -160, -60, 16],
      ])
        for (let i = 0; i < m; i++) tree(mix(a0, a1, hashI(i, a0, 21)), mix(b0, b1, hashI(i, b0, 22)), 1.1);
      for (let i = 0; i < 22; i++) tree(-165 + 60 * hashI(i, 31), 170 + 14 * hashI(i, 32) + (i % 2) * 120);
      /* ---- words ---- */
      for (const t of [104, 135, 166]) {
        const d = t * DEG;
        sign('TERMINAL 1', ...on(C1, KERB - 0.9, d), -Math.cos(d), -Math.sin(d), 3.6, 9, 12.9);
      }
      for (const t of [97, 116, 125, 145, 154, 174]) {
        const d = t * DEG;
        sign(
          '' + (t < 120 ? 'E' : t < 150 ? 'F' : 'D'),
          ...on(C1, KERB - 13, d),
          Math.sin(d),
          -Math.cos(d),
          2.6,
          5,
          12.4,
        );
      }
      for (const b of [-270, -40]) sign('TERMINAL 3', 1262.9, b, 1, 0, 3.6, 9, 13.4);
      HOTEL.forEach(([a, b, la, lb, fl, st], i) => {
        const h = 7.4 + fl * (st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1),
          c = st === 4 ? 8 : 9;
        sign(NM[i], a, b - lb / 2 - 0.7, 0, -1, 3.2, c, h - 4.6);
        sign(NM[i], a - la / 2 - 0.7, b, -1, 0, 2.6, c, h - 4.2);
        for (let k = 0; k < 9; k++)
          if (hashI(i, k, 3) < 0.55) thing('car', a - la / 2 + (la * k) / 8, b - lb / 2 - 11, P2);
      });
      ['DAILY PARK', 'LONG STAY', 'RENT A CAR'].forEach((t, i) => {
        const q = K.A.LOTS[i];
        sign(t, q[0] + 30, q[2] - 5, 0, -1, 2.2, 6, 5);
      });
      /* over the road: which way to which terminal */
      sign('TERMINAL 1  \u2196', 2040, 318, 1, 0, 2.2, 5, 7.4);
      sign('TERMINAL 3  \u2191', 1900, -404, 1, 0, 2.2, 5, 7.4);
      for (let i = 0; i < 7; i++) thing(i % 3 ? 'van' : 'tug', 1190 + (i % 2) * 9, -560 + i * 8, 0.1);
      for (let i = 0; i < 4; i++) thing('fire', -140 + i * 9, 206, -P2);
      /* the ploughs wait beside the pads */
      for (let i = 0; i < 6; i++) thing('fuel', 200, 712 + i * 5, PI2, '#e0a21a');
      /* ---- the heaps of snow ---- */
      const heap = (a0, b0, a1, b1, k) => HEAP.push([a0, b0, a1, b1, k]);
      for (const [a, s, l] of [
        [
          F,
          1,
          [
            [-1230, -1060],
            [-960, -470],
            [-360, 780],
            [890, 1450],
          ],
        ],
        [
          F,
          -1,
          [
            [-1230, -200],
            [-100, 700],
            [890, 1450],
          ],
        ],
        [
          E,
          -1,
          [
            [-1330, -760],
            [-560, -290],
            [0, 260],
          ],
        ],
        [
          E,
          1,
          [
            [-1330, -1060],
            [-960, -460],
            [-360, -130],
            [-30, 790],
            [890, 1450],
          ],
        ],
        [
          B,
          -1,
          [
            [-1330, -1060],
            [-960, -460],
            [-360, -130],
            [-30, 790],
            [890, 1370],
          ],
        ],
      ])
        for (const [b0, b1] of l) heap(a + s * 31, b0, a + s * 31, b1);
      for (const [b, l] of [
        [
          -1390 + 31,
          [
            [-1240, -500],
            [-380, 210],
            [320, 420],
            [480, 590],
          ],
        ],
        [
          -1390 - 31,
          [
            [330, 410],
            [490, 590],
          ],
        ],
        [
          C + 31,
          [
            [-700, -290],
            [-170, 210],
            [330, 650],
            [770, 1040],
            [1150, 1590],
            [1700, 2060],
          ],
        ],
        [
          -1010 + 31,
          [
            [-380, 210],
            [320, 340],
          ],
        ],
        [
          -410 - 31,
          [
            [-380, -310],
            [320, 340],
          ],
        ],
        [840 + 31, [[320, 340]]],
        [
          DD - 31,
          [
            [-700, -290],
            [-170, 210],
            [330, 650],
            [770, 1040],
            [1150, 1590],
          ],
        ],
      ])
        for (const [a0, a1] of l) heap(a0, b, a1, b);
      for (let i = 0; i < 9; i++) heap(-1240 + i * 30, -1858, -1222 + i * 30, -1857, 2.2);
      heap(860, -590, 1180, -590, 1.8);
      heap(2284, 1080, 2284, 1330, 1.7);
      heap(20, 664, 160, 664, 1.6);
      heap(-300, -734, 100, -734, 1.7);
      heap(222, 705, 222, 1350, 1.5);
    },
    land(K, d, m, N) {
      const { W, A } = K,
        r = [];
      for (const [a, b] of [
        [-2420, -1230],
        [-2440, -1960],
        [-1500, -2230],
        [-700, -2290],
        [900, -2290],
        [1400, -1760],
        [1420, -1120],
        [1400, -470],
        [2520, -470],
        [2520, 1330],
        [2350, 1720],
        [2380, 2260],
        [-1230, 2260],
        [-1230, 1460],
        [-880, 1120],
        [-880, -1230],
      ])
        r.push(...W(a, b));
      A.rings = [[r]];
      d.airport.push([r]);
      Ax.fill(r, m, N, 3);
      /* the lights of the approaches stand among the houses */
      for (const q of A.RW)
        for (const [p, s] of [
          [q.a, -1],
          [q.b, 1],
        ])
          for (let k = 60; k < 560; k += 50) City.keep.push([p[0] + q.ux * s * k, p[1] + q.uz * s * k, 40]);
    },
    halls(K) {
      const { add, seed } = K,
        GLASS = () => seed([0.46, 0.63], [0.53, 0.71], 0, [0.35, 1]),
        BLUE = () => seed([0.46, 0.63], [0.02, 0.33], 0, [0.35, 1]),
        GREEN = () => seed([0.46, 0.63], [0.35, 0.51], 0, [0.35, 1]),
        WHITE = () => seed([0.02, 0.3], 0, 0, [0.32, 1]),
        RIB = () => seed([0.45, 0.59], [0.5, 1], 0, [0.32, 1]),
        SHED = (i) => seed([0.02 + (i % 3) * 0.05, 0.2 + (i % 3) * 0.05], 0, 0, [0.2, 1]);
      HOTEL.forEach(([a, b, la, lb, fl, st], i) => {
        const sd =
            st === 4
              ? [GLASS, BLUE, GREEN][i % 3]()
              : st === 5
                ? RIB()
                : seed([0, i % 2 ? 0.28 : 0.6], 0, 0, [0.32, 1]),
          h = fl * (st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1);
        add(a, b, la + 14, lb + 16, 7.4, sd, st === 4 ? 4 : 3, 0);
        add(a, b, la, lb, h, sd, st, 7.4);
        add(a, b, la * 0.5, lb * 0.5, 4, sd, 7, 7.4 + h);
      });
      /* the hotel over the road of terminal 3, bent like the garage behind it */
      const G3 = GLASS();
      for (const [a, b, l] of [
        [1350, -196, 66],
        [1356, -130, 64],
        [1376, -68, 60],
      ])
        add(a, b, 19, l, 34, G3, 4, 0);
      /* cargo: three sheds on the infield, freight in the north-west */
      for (const [a, b, la, lb, h, k] of [
        [-88, 52, 254, 100, 15, 0],
        [-250, -335, 138, 76, 13, 1],
        [2, -330, 252, 92, 16, 2],
        [-1130, -2150, 300, 108, 14, 1],
        [-1496, -1985, 250, 180, 13, 0],
      ])
        add(a, b, la, lb, h, SHED(k), 6);
      add(105, 70, 40, 130, 11, WHITE(), 3);
      add(80, 246, 150, 86, 13, SHED(2), 6);
      add(-258, 386, 100, 166, 12, SHED(0), 6);
      add(-222, 654, 92, 66, 17, WHITE(), 3);
      /* under the tower, fire halls, the house of those who spray */
      add(-80, 241, 46, 42, 9, WHITE(), 3);
      add(-150, 216, 40, 24, 8, seed([0.42, 0.56], 0, 0, [0.35, 1]), 3);
      add(-190, 1020, 40, 26, 9, WHITE(), 3);
      add(-196, 1108, 22, 40, 6, SHED(1), 6);
      add(-200, 1220, 34, 30, 7, SHED(2), 6);
      /* offices, a school of pilots, car hire: the town of the airport */
      for (const [a, b, la, lb, h, k] of [
        [1935, 690, 78, 30, 15, 1],
        [1865, 700, 28, 52, 24, 2],
        [2040, 570, 40, 60, 27, 3],
        [1660, 240, 90, 34, 13, 4],
        [1790, 232, 70, 40, 17, 1],
        [1900, 200, 50, 50, 22, 0],
        [1610, 60, 60, 60, 12, 5],
        [1900, 20, 84, 44, 14, 5],
        [2120, -30, 60, 60, 20, 3],
        [2230, -60, 40, 50, 26, 0],
        [2060, 660, 50, 70, 18, 4],
        [2150, 1110, 90, 60, 12, 5],
        [2280, 1120, 70, 90, 15, 1],
        [1480, -434, 80, 34, 14, 4],
        [1640, -440, 90, 30, 11, 5],
        [2240, 1420, 80, 80, 13, 5],
        [2300, 1560, 50, 60, 17, 2],
      ]) {
        const sd = [GLASS, WHITE, RIB, BLUE, GREEN, () => SHED(2)][k]();
        add(a, b, la, lb, h, sd, [4, 3, 5, 4, 4, 6][k]);
        if (k !== 5) add(a, b, la * 0.5, lb * 0.45, 3, sd, 7, h);
      }
      /* what stands behind the stands of terminal 3 */
      add(1010, -608, 100, 90, 12, WHITE(), 3);
      add(1200, -480, 60, 44, 10, WHITE(), 3);
      /* private aircraft in the north */
      for (const [a, b, la, lb, h] of [
        [-170, -2110, 130, 60, 11],
        [50, -2120, 120, 60, 12],
        [-150, -2200, 130, 50, 10],
        [120, -2205, 80, 60, 11],
        [300, -2110, 90, 60, 10],
      ])
        add(a, b, la, lb, h, SHED((a + 900) | 0), 6);
      /* the airport's own houses, kitchens, police, the power house */
      add(1000, -1250, 76, 200, 12, SHED(0), 6);
      add(1130, -1130, 120, 56, 10, SHED(1), 6);
      add(1290, -1200, 60, 100, 15, WHITE(), 2);
      add(2200, 1650, 90, 60, 12, SHED(2), 6);
      add(2060, 1960, 110, 70, 13, SHED(1), 6);
      add(1100, 2190, 120, 70, 16, SHED(0), 6);
      add(1300, 2180, 90, 60, 12, WHITE(), 3);
      add(1560, 2190, 150, 50, 11, SHED(2), 6);
    },
    *build(K) {
      const {
          box,
          bar,
          lt,
          grp,
          part,
          spin,
          bay,
          hangar,
          tank,
          radar,
          parking,
          deck,
          letters,
          goods,
          shell,
          cabin,
          soft,
          walk,
        } = K,
        WH = '#eef0ef',
        CO = '#b4b0a6',
        ST = '#8d9599',
        /* a row of bays: along t from a, b */
        row = (n, a, b, t, k) => {
          for (let i = 0; i < k; i++) bay(n, a + Math.cos(t) * (i + 0.5) * 30, b + Math.sin(t) * (i + 0.5) * 30, t);
        },
        ring = (n, c, r, mid, k) => {
          const w = 30 / r;
          for (let i = 0; i < k; i++) {
            const t = mid + (i - (k - 1) / 2) * w;
            bay(n, ...on(c, r, t), t - P2);
          }
          return ((k / 2) * 30) / r;
        },
        /* the open end of a building d deep and H high: glass over a wall. t: the way it looks */
        end = (a, b, t, d, H) =>
          spin(a, b, t, () => {
            const n = Math.round(d / 5);
            for (let k = 0; k < n; k++) {
              box(0.2, -d / 2 + ((k + 0.5) * d) / n, 0.3, d / n - 0.12, H - 6.2, '#8fa3aa', 5.6, 3);
              box(0.3, -d / 2 + (k * d) / n, 0.34, 0.16, H - 5.8, WH, 5.4);
            }
            box(0.1, 0, 0.45, d, 5.6, '#c4c2ba', 0, 7);
            box(0.2, 0, 0.6, d + 0.6, 0.9, WH, H - 0.8);
          });
      /* ================= terminal 1 ================= */
      const M = 135 * DEG,
        h1 = ring('yyzA', C1, 254, M, 14),
        h2 = ring('yyzL', C1, 317, M, 17),
        h3 = ring('yyzH', H1, 127, M, 7);
      row('yyzP', 1240, 585, PI2, 10);
      row('yyzP', 1273, 540, -P2, 8);
      row('yyzP', C1[0] + U[0] * 344, C1[1] + U[1] * 344, M, 14);
      row('yyzP', 1494, 900, P2, 9);
      yield;
      grp('e1');
      end(940, 585, PI2, 38, 13);
      end(1273, 300, -P2, 38, 13);
      end(1494, 1170, P2, 38, 13);
      grp('e2');
      for (const s of [-1, 1]) {
        end(...on(C1, 254, M + s * h1), M + s * h1 + s * P2, 66, 16.5);
        end(...on(C1, 317, M + s * h2), M + s * h2 + s * P2, 60, 13.6);
        end(...on(H1, 127, M + s * h3), M + s * h3 + s * P2, 40, 14);
        /* the gable under the arch */
        const t = M + s * h1;
        for (let k = 0; k < 11; k++) {
          const z = (k + 0.5) / 5.5 - 1,
            y = 9.3 - 0.85 * z - 8.15 * z * z;
          box(...on(C1, 254 + z * 33, t), 0.3, 5.9, y, k % 3 ? '#8fa3aa' : '#cfd4d5', 16.5, k % 3 ? 3 : 1, t + P2);
        }
      }
      part({ near: 9000 });
      yield;
      /* the front: raking white masts, a canopy of glass hung between them, blades of light */
      for (let i = 0; i < 28; i++) {
        const t = M + (i - 13.5) * ((h1 * 2) / 28) * 0.985,
          f = (r, v = 0) => [on(C1, r, t)[0] - Math.sin(t) * v, on(C1, r, t)[1] + Math.cos(t) * v];
        if (i % 4 === 0) grp('k' + (i >> 2));
        const p = f(KERB - 1.2),
          q = f(KERB - 14.5),
          o = f(KERB + 3);
        bar(p[0], p[1], 6.4, o[0], o[1], 21.4, 0.55, WH, 0, 0.8);
        bar(p[0], p[1], 12.6, q[0], q[1], 13.8, 0.36, WH, 0, 0.7);
        bar(o[0], o[1], 20.4, q[0], q[1], 14.1, 0.12, '#c9d0d2');
        const m = f(KERB - 7.6, (KERB * h1) / 28);
        if (i < 27) {
          box(m[0], m[1], 12.4, (2 * h1 * (KERB - 7)) / 28 - 0.8, 0.14, '#c9dade', 13.5, 3, t);
          box(...f(KERB - 1.5, (KERB * h1) / 28), 0.3, 9.4, 0.14, '#fff1d6', 12.3, 4, t);
        }
        if (i % 2) lt(...f(KERB - 6), 12.2, '#ffe9c8', 13, 1);
      }
      part({ near: 6000 });
      yield;
      /* doors at the kerb, bollards, trolleys in rows */
      for (let i = 0; i < 14; i++) {
        const t = M + (i - 6.5) * (30 / 254),
          e = (r, v) => [on(C1, r, t)[0] - Math.sin(t) * v, on(C1, r, t)[1] + Math.cos(t) * v];
        grp('d1' + i);
        box(...e(KERB - 0.8, 0), 3, 7, 3.4, '#9fb4bb', 6.3, 3, t);
        box(...e(KERB - 0.8, 0), 3.3, 7.4, 0.35, '#2f3b42', 9.7, 0, t);
        box(...e(KERB - 2.6, 0), 0.1, 6, 0.5, '#d49a12', 9.75, 8, t);
        for (const v of [-6.5, 6.5, -10.5, 10.5]) box(...e(KERB - 4.6, v), 0.22, 0.22, 1, '#c9a227', 6.3, 0, t);
        for (let k = 0; k < 5; k++) box(...e(KERB - 1.6 - k * 0.42, 9), 0.5, 0.7, 0.95, '#aab3b6', 6.3, 5, t);
        box(...e(KERB - 3.4, -8.5), 0.6, 2.4, 0.5, '#6b4d33', 6.3, 0, t);
      }
      part({ near: 1500, fine: 1 });
      yield;
      /* the tower of the apron: a round shaft between the piers, higher than the roofs, its cab leaning out */
      spin(...on(C1, 361, 157 * DEG), 157 * DEG, () => {
        grp('atc');
        shell(5, 57.6, '#c9c7bf', '#d2d0c8', 2);
        for (let k = 0; k < 4; k++)
          box(
            Math.cos(k * P2 + 0.785) * 5.1,
            Math.sin(k * P2 + 0.785) * 5.1,
            0.5,
            1.3,
            57,
            '#dfe1dd',
            0.5,
            0,
            k * P2 + 0.785,
          );
        const rg = (r, y, h, c, m, w, tilt = 0) => {
          for (let i = 0; i < 16; i++) {
            const t = (i * TAU) / 16,
              l = 2 * (r + Math.max(0, tilt)) * Math.tan(PI2 / 16) * 1.02,
              c1 = Math.cos(t),
              s1 = Math.sin(t);
            tilt
              ? bar(c1 * r, s1 * r, y, c1 * (r + tilt), s1 * (r + tilt), y + h, l, c, m, w)
              : box(c1 * (r - w / 2), s1 * (r - w / 2), w, l, h, c, y, m, t);
          }
        };
        rg(5, 53, 4.6, '#dfe1dd', 0, 0.5, 2.6);
        rg(7.8, 57.6, 0.6, WH, 0, 7.6);
        rg(7.5, 58.2, 1, '#cfd4d5', 0, 0.3);
        rg(7.5, 59.2, 3.3, '#5f7c88', 3, 0.16, 1.2);
        rg(9.8, 62.5, 0.7, WH, 0, 9.6);
        rg(6, 63.2, 1.4, '#c9cfd0', 1, 6);
        rg(9.9, 57.5, 0.16, '#9aa1a4', 0, 1.9);
        for (let i = 0; i < 16; i++) {
          const t = ((i + 0.5) * TAU) / 16;
          box(Math.cos(t) * 9.8, Math.sin(t) * 9.8, 0.07, 0.07, 1.1, '#d8dcdc', 57.7);
        }
        for (let i = 0; i < 8; i++) {
          const t = (i * TAU) / 8;
          box(Math.cos(t) * 6.4, Math.sin(t) * 6.4, 0.9, 2.6, 0.8, '#41494f', 58.2, 0, t);
          bar(
            Math.cos(t) * 6.6,
            Math.sin(t) * 6.6,
            59,
            Math.cos(t) * 6.8,
            Math.sin(t) * 6.8,
            59.55,
            1.5,
            '#0c1013',
            8,
            0.06,
          );
        }
        box(0, 0, 0.3, 0.3, 7, '#d8dcdc', 64.6);
        box(2.4, 1.6, 0.14, 0.14, 4.6, '#d8dcdc', 64.6);
        lt(0, 0, 72, '#ff2a14', 5, 1.8, 1);
        for (let i = 0; i < 4; i++) lt(Math.cos(i * P2) * 8.6, Math.sin(i * P2) * 8.6, 57, '#fff0d8', 5, 0.9);
        soft(0, 0, 11, 11, 64);
      });
      part({ near: 14000 });
      yield;
      /* ---- the garage: square towards the road, round towards the hall, a spiral ramp at either side ---- */
      const deckB = (i, y, top) => {
          const cb = 589,
            r = 98;
          grp('p9' + i);
          for (let k = 0; k < 4; k++)
            box(1467 + 24.5 + k * 49, 505, 49, 168, 0.45, k % 2 ? '#aeb0ad' : '#b7b3a9', y, top ? 12 : 2);
          for (let k = 0; k < 7; k++) {
            const b0 = cb + k * 14,
              w = 2 * Math.sqrt(Math.max(0, r * r - (k * 14 + 7) ** 2));
            box(1565, b0 + 7, w, 14, 0.45, k % 2 ? '#aeb0ad' : '#b7b3a9', y, top ? 12 : 2);
          }
          /* the skin: a white band at every floor, thin fins below it */
          const n = 18;
          for (let k = 0; k < n; k++) {
            const t = ((k + 0.5) * PI2) / n;
            box(1565 + Math.cos(t) * r, cb + Math.sin(t) * r, 0.3, (PI2 * r) / n + 0.3, 1.5, '#d9dcda', y - 0.2, 0, t);
          }
          for (const s of [-1, 1])
            for (let k = 0; k < 7; k++) box(1565 + s * 98, 421 + 12 + k * 24, 0.3, 24, 1.5, '#d9dcda', y - 0.2);
          for (let k = 0; k < 8; k++) box(1467 + 12.25 + k * 24.5, 421, 24.5, 0.3, 1.5, '#d9dcda', y - 0.2);
        },
        LV = 7,
        FH = 3.25;
      for (let l = 1; l <= LV; l++) {
        deckB(l, l * FH - 0.45, l === LV);
        if (l % 3 === 0) {
          part({ near: 7000 });
          yield;
        }
      }
      K.dry() || (K.A.PARK ??= []).push([1469, 1661, 505, 168, 'p9' + LV, LV * FH + 0.02]);
      grp('p99');
      for (let u = 0; u < 9; u++)
        for (let v = 0; v < 11; v++) {
          const a = 1475 + u * 22.5,
            b = 426 + v * 25.4;
          if (b > 589 && Math.hypot(a - 1565, b - 589) > 94) continue;
          box(a, b, 0.75, 0.75, LV * FH - 0.4, CO, 0, 2);
        }
      for (const [a, b] of [
        [1510, 418],
        [1620, 418],
        [1565, 690],
      ]) {
        box(a, b, 9, 7, LV * FH + 4, '#cfcdc5', 0, 2);
        box(a, b + (b < 500 ? -3.6 : 3.6), 5.5, 0.2, LV * FH + 1, '#7f98a4', 1.4, 3);
      }
      for (const [a, b] of [
        [1500, 470],
        [1565, 470],
        [1630, 470],
        [1500, 550],
        [1565, 550],
        [1630, 550],
        [1565, 630],
      ]) {
        box(a, b, 0.3, 0.3, 7, ST, LV * FH);
        box(a, b, 0.5, 2.4, 0.2, '#fff0d8', LV * FH + 7, 4);
        lt(a, b, LV * FH + 6.8, '#ffe6c0', 9, 1.2);
      }
      soft(1565, 505, 196, 168, LV * FH);
      soft(1565, 632, 150, 86, LV * FH);
      part({ near: 7000 });
      yield;
      [
        [1686, 470],
        [1686, 556],
      ].forEach(([ca, cb], j) => {
        /* one turn climbs one floor; the way up outside, a hollow core inside */
        const n = 20,
          r = 14.2,
          y = (i) => 0.1 + (i / n) * FH;
        for (let i = 0; i < n * LV; i++) {
          if (i % n === 0) grp('u' + j + ((i / n) | 0));
          const s = j ? -1 : 1,
            t0 = (s * i * TAU) / n + PI2,
            t1 = (s * (i + 1) * TAU) / n + PI2,
            p = on([ca, cb], r, t0),
            q = on([ca, cb], r, t1);
          bar(p[0], p[1], y(i), q[0], q[1], y(i + 1), 9.4, i % 2 ? '#a9a79f' : '#b0aea6', 2, 0.4);
          const o0 = on([ca, cb], r + 4.9, t0),
            o1 = on([ca, cb], r + 4.9, t1);
          bar(o0[0], o0[1], y(i) + 0.55, o1[0], o1[1], y(i + 1) + 0.55, 0.28, '#e2e4e1', 0, 1.35);
          if (i % 2 === 0) {
            const e0 = on([ca, cb], r - 4.9, t0),
              e1 = on([ca, cb], r - 4.9, t1 + (s * TAU) / n);
            bar(e0[0], e0[1], y(i) + 0.5, e1[0], e1[1], y(i + 2) + 0.5, 0.25, '#cfd1cd', 0, 1.2);
          }
        }
        grp('u' + j + '9');
        for (let k = 0; k < 10; k++) {
          const t = (k * TAU) / 10;
          for (let l = 0; l < LV; l++) {
            const p = on([ca, cb], 9.2, t);
            box(p[0], p[1], 0.7, 0.7, FH, CO, l * FH, 2, t);
          }
        }
        for (let l = 2; l <= LV; l++) box(ca - 17.5, cb, 10, 8, 0.4, '#a9a79f', l * FH - 0.4, 2);
        soft(ca, cb, 30, 30, LV * FH);
        lt(ca, cb, LV * FH + 2, '#ffe6c0', 8, 1.1);
        part({ near: 7000 });
      });
      yield;
      deck(
        [
          [1960, 330],
          [1377, 330],
          [1377, 766],
          [2000, 766],
        ],
        [60, 208],
        { half: 12.6 },
      );
      part({ near: 7000 });
      yield;
      /* ================= terminal 3 ================= */
      row('yyzT', 1235, 30, -P2, 12);
      row('yyzQ', 1208, -248, PI2, 8);
      row('yyzQ', S3[0], S3[1], Math.atan2(D3[1], D3[0]), 6);
      ring('yyzR', R3, 240 / TAU, 0, 8);
      grp('e3');
      end(1235, 30, P2, 54, 17);
      end(1235, -330, -P2, 54, 17);
      end(968, -248, PI2, 30, 12);
      for (const s of [30.2, -330.2])
        for (let k = 0; k < 9; k++) {
          const z = (k + 0.5) / 4.5 - 1;
          box(1235 + z * 27, s, 6, 0.3, 3.6 * (1 - z * z) + 0.3, k % 2 ? '#8fa3aa' : '#cdc8bb', 17, k % 2 ? 3 : 1);
        }
      part({ near: 9000 });
      yield;
      grp('k3t');
      for (let k = 0; k < 12; k++) {
        const b = -322 + k * 31.3;
        box(1264.4, b, 0.6, 0.6, 9.4, WH, 0);
        bar(1262.6, b, 9.6, 1281.5, b, 11.4, 0.4, WH, 0, 0.8);
        bar(1263, b, 16.4, 1279, b, 11.4, 0.12, '#c9d0d2');
        if (k < 11) {
          bar(1263.4, b + 15.6, 9.9, 1281, b + 15.6, 11.6, 30, '#cfdcdf', 3, 0.14);
          box(1263, b + 15.6, 0.3, 26, 0.14, '#fff1d6', 9.4, 4);
        }
        if (k % 2) lt(1270, b, 9.2, '#ffe9c8', 13, 1);
      }
      /* the round end: a lantern of glass over its court, a mast on it */
      grp('e4');
      for (let k = 0; k < 16; k++) {
        const t = (k * TAU) / 16,
          p = on(R3, 21.5, t),
          q = on(R3, 11, t),
          c = on(R3, 0.6, t);
        bar(p[0], p[1], 14.4, q[0], q[1], 19.6, 8, k % 2 ? '#c9d2d3' : '#d6dcdc', 6, 0.35);
        bar(q[0], q[1], 19.7, c[0], c[1], 25.4, 3.2, '#8fb0b8', 3, 0.16);
        bar(q[0], q[1], 19.8, c[0], c[1], 25.6, 0.22, WH, 0, 0.3);
      }
      box(R3[0], R3[1], 0.6, 0.6, 13, '#d8dcdc', 25);
      lt(R3[0], R3[1], 38.4, '#ff2a14', 4, 1.5, 1);
      lt(R3[0], R3[1], 20, '#ffe9c8', 22, 3);
      soft(R3[0], R3[1], 44, 44, 20);
      part({ near: 9000 });
      yield;
      parking(1, 1400, 1492, -118, 250);
      part({ near: 7000 });
      yield;
      parking(2, 1812, 1968, -236, 170);
      part({ near: 7000 });
      yield;
      /* ================= the trains on stilts ================= */
      const guide = (key, pts, R, y, wd, len) => {
        const w = walk(pts, R, 6),
          n = Math.round(w.L / len),
          l = w.L / n,
          q = { a: 0, b: 0, x: 0, y: 0 },
          c = 7;
        w.n9 = n;
        w.d9 = l;
        for (let i = 0; i < n; i++) {
          grp(key + i);
          own.at(w, (i + 0.5) * l, q);
          const t = Math.atan2(q.y, q.x);
          box(q.a, q.b, 1.5, 1.9, y - 2.7, '#aeaba2', 0, 2, t);
          box(q.a, q.b, 1.7, wd * 0.8, 1.1, '#a7a49b', y - 2.8, 2, t);
          for (let j = 0; j < c; j++) {
            const p = own.at(w, Math.max(0.01, (i + j / c) * l), {}),
              e = own.at(w, Math.min(w.L - 0.01, (i + (j + 1) / c) * l), {});
            bar(p.a, p.b, y - 0.75, e.a, e.b, y - 0.75, wd * 0.62, '#b3b0a7', 2, 1.5);
            bar(p.a, p.b, y - 0.12, e.a, e.b, y - 0.12, wd, '#bab7ae', 2, 0.3);
            for (const s of [-1, 1])
              bar(
                p.a - p.y * s * (wd / 2),
                p.b + p.x * s * (wd / 2),
                y + 0.4,
                e.a - e.y * s * (wd / 2),
                e.b + e.x * s * (wd / 2),
                y + 0.4,
                0.22,
                '#c9c7bf',
                0,
                1,
              );
          }
        }
        return w;
      };
      const wl = guide('gA', LINK, LINKR, 9.6, 10.2, 31),
        wc = guide('gB', CITYL, CITYR, 15.4, 6.4, 34);
      /* metres along the line where terminal 3 is */
      let at3 = 0,
        best = 1e9;
      for (const [a, b, s] of wl.ab) {
        const d = Math.hypot(a - 1303, b + 170);
        if (d < best) ((best = d), (at3 = s));
      }
      own.L = { link: { w: wl, k: 'gA', y: 9.6, at3 }, city: { w: wc, k: 'gB', y: 15.4 } };
      part({ near: 9000 });
      yield;
      const station = (k, w, s, y, wd, l, name) => {
        const q = own.at(w, s, { a: 0, b: 0, x: 0, y: 0 });
        spin(q.a, q.b, Math.atan2(q.y, q.x), () => {
          grp('st' + k);
          for (const e of [-1, 1]) {
            box(0, e * (wd / 2 + 2.1), l, 4, 0.5, '#b9b6ad', y + 0.55, 2);
            for (let i = 0; i < l / 6; i++) {
              const x = -l / 2 + 3 + i * 6;
              box(x, e * (wd / 2 + 4.1), 5.8, 0.12, 3.3, '#8fa9b2', y + 1.05, 3);
              box(x - 3, e * (wd / 2 + 4.1), 0.2, 0.26, 4.4, WH, y + 0.6);
            }
            for (let i = 0; i < 3; i++)
              box(-l / 3 + (i * l) / 3, e * (wd / 2 + 2.6), 1.1, 1.1, y + 0.5, '#aeaba2', 0, 2);
          }
          for (let i = 0; i < l / 6; i++) {
            const x = -l / 2 + 3 + i * 6;
            for (const e of [-1, 1])
              bar(
                x,
                0,
                y + 6.7,
                x,
                e * (wd / 2 + 5.2),
                y + 5.2,
                5.9,
                i % 3 === 1 ? '#a9c0c9' : '#dfe3e3',
                i % 3 === 1 ? 3 : 6,
                0.25,
              );
            box(x, 0, 0.3, 1.6, 0.12, '#fff1d6', y + 6.2, 4);
          }
          box(0, -wd / 2 - 7.2, 9, 6, y + 6.4, '#cfcdc5', 0, 2);
          box(0, -wd / 2 - 10.3, 5, 0.2, y + 3, '#7f98a4', 1.5, 3);
          for (const x of [-l / 3, 0, l / 3]) lt(x, 0, y + 5.6, '#fff1d6', 9, 1.1);
          soft(0, 0, l, wd + 10, 2, y + 4.6);
        });
        void name;
      };
      station(1, wl, 34, 9.6, 10.2, 60, 'T1');
      station(3, wl, at3, 9.6, 10.2, 60, 'T3');
      station(5, wl, wl.L - 34, 9.6, 10.2, 60, 'V');
      station(7, wc, 46, 15.4, 6.4, 78, 'CITY');
      part({ near: 7000 });
      yield;
      /* ================= the infield ================= */
      row('yyzI', 30, -569, PI2, 7);
      row('yyzI', -164, -553, P2, 2);
      row('yyzI', 14, -553, P2, 2);
      grp('e5');
      end(-180, -569, PI2, 32, 11.4);
      end(30, -569, 0, 32, 11.4);
      end(-164, -493, P2, 32, 11.4);
      end(14, -493, P2, 32, 11.4);
      part({ near: 6000 });
      yield;
      /* the tower: a square-shouldered shaft of concrete with ribs of steel */
      spin(-80, 196, 0.2, () => {
        grp('tower');
        shell(4.6, 61.5, '#c4c1b7', '#bcb9af', 2);
        for (let k = 0; k < 4; k++) {
          const t = k * P2 + 0.785;
          for (let i = 0; i < 5; i++)
            box(Math.cos(t) * 5.6, Math.sin(t) * 5.6, 1.5, 1.1, 12.3, i % 2 ? '#dadcd8' : '#d3d5d1', i * 12.3, 0, t);
          box(Math.cos(k * P2) * 4.75, Math.sin(k * P2) * 4.75, 0.2, 1.6, 57, '#6f8a98', 1.5, 3, k * P2);
        }
        cabin(68);
      });
      part({ near: 14000 });
      yield;
      [
        [430, '#8a1f1f', '#aab0b3'],
        [517, '#274a63', '#b0aca2'],
        [604, '#4a4f53', '#a3adb2'],
      ].forEach(([b, band, wall], i) => spin(4, b, PI2, () => hangar(i, 85, { dp: 104, ht: 24, band, wall })));
      part({ near: 7000 });
      yield;
      [
        [-690, '#a3241c', '#c9ced0'],
        [-868, '#2b3338', '#b4bbbe'],
      ].forEach(([b, band, wall], i) => {
        spin(1196, b, 0, () => hangar(i + 3, 164, { band, wall }));
      });
      part({ near: 9000 });
      yield;
      spin(2, -276, 0, () => goods(0, -120, 120));
      spin(-88, 2, PI2, () => goods(1, -120, 120));
      spin(-1130, -2098, 0, () => goods(2, -140, 140));
      part({ near: 4000 });
      yield;
      /* ---- the pads: lorries with a cabin on a long arm, tanks for what they spray and what comes back ---- */
      const spray = (i, a, b, t, up, col) =>
        spin(a, b, t, () => {
          grp('c9' + i);
          box(0, 0, 9.4, 2.4, 0.5, '#24282b', 0.75);
          for (const x of [-3.2, -1.9, 3.1])
            for (const s of [-1, 1]) box(x, s * 1.05, 1.05, 0.36, 1.05, '#15171a', 0, 5);
          box(3.6, 0, 2, 2.4, 1.15, '#eceeec', 1.2);
          box(3.55, 0, 1.75, 2.3, 0.95, '#1a2228', 2.35, 3);
          box(3.4, 0, 1.6, 2.35, 0.16, '#eceeec', 3.3);
          box(-1.3, 0, 6.2, 2.3, 1.9, col, 1.25);
          box(-1.3, 0, 6.25, 2.34, 0.3, '#e2a516', 1.7);
          for (const x of [-3.6, -0.6]) box(x, 0, 1.1, 1.1, 0.25, '#8d9599', 3.15, 5);
          box(1.2, 0, 1.1, 1.1, 0.9, '#d8a51c', 3.15);
          const h = 3.9 + up,
            x1 = 7.6 - up * 0.1;
          bar(1.2, 0, 3.8, -3.4, 0, 3.8 + up * 0.55, 0.5, '#dfe2e0', 0, 0.5);
          bar(-3.4, 0.05, 3.8 + up * 0.55, x1, 0.05, h + 0.4, 0.36, '#dfe2e0', 0, 0.4);
          box(x1 + 0.7, 0, 1.4, 1.5, 0.9, '#e2a516', h - 0.4);
          box(x1 + 0.7, 0, 1.3, 1.4, 1.1, '#3d5058', h + 0.5, 3);
          box(x1 + 0.7, 0, 1.45, 1.55, 0.12, '#eceeec', h + 1.6);
          bar(x1 + 1.3, 0.5, h + 0.2, x1 + 3.4, 0.5, h + 0.7, 0.09, '#30363a');
          box(x1 + 1.1, -0.4, 0.2, 0.3, 0.3, '#fff4e2', h + 1.7, 4);
          lt(3.4, 0, 3.6, '#ffb02a', 5, 0.6, 1, i * 0.37);
          lt(x1 + 1.1, 0, h + 1.7, '#fff4e2', 8, 0.8);
        });
      let c = 0;
      /* four at work round the big one, two round the small one, the others in a row */
      for (const [a, b, t, up] of [
        [118, PAD[1] - 17, 1.9, 8.5],
        [118, PAD[1] + 17, -1.9, 7.5],
        [80, PAD[1] - 28, 1.2, 6],
        [80, PAD[1] + 28, -1.3, 6.6],
        [130, PAD[3] - 13, 2, 5.5],
        [122, PAD[3] + 14, -1.7, 5],
      ])
        spray(c++, a, b, t, up, '#eceeec');
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1])
          spray(c++, 60 + s * 46, PAD[i] + 54, s > 0 ? 0 : PI2, 0.6, i % 2 ? '#e6e8e6' : '#d9d2bd');
      part({ near: 3200 });
      yield;
      for (let i = 0; i < 6; i++) {
        /* tanks in a row: orange for the first wash, green for what keeps the ice away */
        const a = -190 + (i % 3) * 17,
          b = 880 + ((i / 3) | 0) * 18,
          col = i % 2 ? '#4e8a4a' : '#c9702a';
        grp('w' + i);
        for (let k = 0; k < 10; k++) {
          const t = (k * TAU) / 10;
          box(a + Math.cos(t) * 6, b + Math.sin(t) * 6, 0.25, 4, 9, k % 5 ? '#e3e6e4' : col, 0, 0, t);
        }
        for (let k = 0; k < 5; k++) box(a, b, 12.2, 4, 0.3, '#d8dcda', 9 + k * 0.02, 0, (k * PI2) / 5);
        soft(a, b, 11, 11, 9);
      }
      /* the ice house: a glass cab from which they are called to the pads */
      spin(-120, 1020, 0, () => {
        grp('ice');
        shell(3, 21.6, '#c9cfd1', '#bfc6c9', 1);
        for (let i = 0; i < 8; i++) {
          const t = (i * PI2) / 4;
          box(Math.cos(t) * 4.6, Math.sin(t) * 4.6, 0.3, 4, 1, WH, 21.6, 0, t);
          bar(
            Math.cos(t) * 4.6,
            Math.sin(t) * 4.6,
            22.6,
            Math.cos(t) * 5.3,
            Math.sin(t) * 5.3,
            25.4,
            4.3,
            '#5f7c88',
            3,
            0.14,
          );
        }
        for (let k = 0; k < 4; k++) box(0, 0, 10.8, 4.5, 0.35, WH, 25.4 + k * 0.02, 0, (k * PI2) / 4);
        box(0, 0, 8.6, 8.6, 0.3, '#a9a69d', 21.4, 2);
        lt(0, 0, 28, '#ff2a14', 4, 1.4, 1);
        soft(0, 0, 9, 9, 25);
      });
      part({ near: 5000 });
      yield;
      for (let i = 0; i < 8; i++) tank(i, 2268 + ((i / 2) | 0) * 46, -392 + (i % 2) * 46 + 1, 14, 13);
      part({ near: 7000 });
      yield;
      radar(-300, 990);
      part({ near: 6000 });
      /* the word in the garden, the great flag beside it */
      spin(1838, 484, PI2, () => letters('TORONTO', { H: 10 }));
      grp('mastF');
      for (let i = 0; i < 6; i++) box(1846, 372, 1.15 - i * 0.13, 1.15 - i * 0.13, 11.6, '#e9ebea', i * 11.5, 0);
      box(1846, 372, 1, 1, 0.8, '#d9b23a', 69.2);
      box(1846, 372, 7, 7, 0.9, '#b7b2a6', 0, 2);
      for (const [u, v] of [
        [-9, 0],
        [9, 0],
        [0, 9],
      ])
        lt(1846 + u, 372 + v, 1, '#fff4e0', 16, 1);
      part({ near: 9000 });
      yield;
      /* gantries over the motorway and the road in */
      for (const [a, b, l, t] of [
        [2456, 330, 46, 0],
        [2456, 930, 46, 0],
        [1900, -395, 26, P2],
        [2045, 332, 28, P2],
      ])
        spin(a, b, t, () => {
          grp('y9' + a + b);
          for (const s of [-1, 1]) box((s * l) / 2, 0, 0.6, 0.6, 7.6, '#8d9599', 0);
          for (const y of [6.6, 7.6]) bar(-l / 2, 0, y, l / 2, 0, y, 0.24, '#8d9599');
          for (let i = 0; i < l / 2; i++)
            bar(-l / 2 + i * 2, 0, i % 2 ? 6.6 : 7.6, -l / 2 + i * 2 + 2, 0, i % 2 ? 7.6 : 6.6, 0.1, '#8d9599');
        });
      part({ near: 4000 });
    },
    /* in slices, as the rest of the airport: these took 74 ms in one picture (Node) */
    *fine(K) {
      own.trains(K);
      yield* own.banks(K, HEAP);
      own.lf ??= yield* own.leaf();
      yield;
      own.F = own.flag(K, 1846, 372, 68.6, 26);
    },
    step: (K, dt, d) => own.step(K, dt, d),
  });
}
