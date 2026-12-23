/* Sights of the new map: the great orange suspension bridge across the harbour mouth, and the snow-capped volcano in the west.
   The bridge is made of the same members as every other steel structure, so it tears, sags and falls like one. */
const Vs = {};
{
  /* ---------- the bridge: 1540 m from shore to shore, 1040 m between the towers, room for a jumbo underneath ---------- */
  Vs.A = [600, 4420];
  Vs.B = [2350, 4250];
  Vs.keep = () => {
    const [ax, az] = Vs.A,
      dx = Vs.B[0] - ax,
      dz = Vs.B[1] - az,
      l = Math.hypot(dx, dz);
    for (let t = -760; t < 2380; t += 26) if (t < 120 || t > 1490) City.keep.push([ax + (dx / l) * t, az + (dz / l) * t, t > -90 && t < 120 ? 46 : t > 1490 && t < 1650 ? 46 : 24]);
  };
  Vs.gate = () => {
    const S = City.Solid,
      LT = Pl.LT,
      A = V3(Vs.A[0], 0, Vs.A[1]),
      d = V3(Vs.B[0], 0, Vs.B[1]).sub(A).normalize(),
      s = V3(-d.z, 0, d.x),
      an = Math.atan2(d.z, d.x),
      T = [290, 1330],
      E = [40, 1580],
      mid = 810,
      HW = 13.6,
      TOP = 190,
      red = '#b23a26',
      red2 = '#a33322',
      red3 = '#c24a33',
      con = '#b6afa2',
      con2 = '#a19a8d',
      P = (t, y, q = 0) => A.clone().addScaledVector(d, t).addScaledVector(s, q).setY(y),
      /* deck: a flat arch over the water, then six in a hundred down to the streets */
      yd = (t) => (t < E[0] ? Math.max(7.2, 59 - (E[0] - t) * 0.062) : t > E[1] ? Math.max(7.2, 59 - (t - E[1]) * 0.062) : 59 + 11 * (1 - ((t - mid) / 770) ** 2)),
      cy = (t) => {
        const a = Math.abs(t - mid);
        if (a <= 520) return yd(mid) + 5 + (TOP - yd(mid) - 5) * (a / 520) ** 2;
        const u = (a - 520) / 250;
        return mix(TOP, 60, u) - 26 * u * (1 - u);
      };
    const o = new S().grp('gate');
    const bx = (t, y, q, l, h, w, c) => {
      const p = P(t, y, q);
      o.box(p.x, y, p.z, l, h, w, an, c);
    };
    for (const t of T) {
      /* stepped legs, slimmer above every cross beam */
      const tier = [
        [8, 34, 11.4, 9.2],
        [34, 59, 11, 8.8],
        [59, 82, 10.2, 8],
        [82, 98, 10.2, 8],
        [98, 114, 9.2, 7.3],
        [114, 129, 9.2, 7.3],
        [129, 144, 8.2, 6.6],
        [144, 159, 8.2, 6.6],
        [159, 173, 7.3, 6],
        [173, 188, 7.3, 6],
      ];
      for (const sd of [-1, 1]) {
        const q = sd * (HW + 2.2);
        for (const [y0, y1, l, w] of tier) {
          const y = (y0 + y1) / 2,
            h = y1 - y0;
          bx(t, y, q, l, h, w * 0.62, red);
          bx(t, y, q, l * 0.8, h, w * 0.82, red2);
          bx(t, y, q, l * 0.56, h, w, red);
          /* flutes catch the light */
          for (const e of [-0.21, 0.21]) bx(t + l * e, y, q, 0.7, h, w + 0.5, red3);
        }
        bx(t, 189.2, q, 6.2, 2.4, 5, red2);
        bx(t, 191.2, q, 4.4, 1.8, 3.6, red);
        const p = P(t, 193.6, q);
        LT(p.x, p.y, p.z, '#ff2a14', 5, 2, 1, sd * 0.2 + 0.3);
      }
      /* cross beams: a box, a brow and upright ribs, brackets in the corners */
      for (const [y, h, w] of [
        [90, 11.5, 6.4],
        [121, 10.5, 5.8],
        [151, 9.5, 5.2],
        [180.5, 9, 4.8],
      ]) {
        bx(t, y, 0, w * 0.62, h, HW * 2 - 2.6, red2);
        bx(t, y + h / 2 - 0.8, 0, w * 0.9, 1.6, HW * 2 - 2.6, red);
        bx(t, y - h / 2 + 0.6, 0, w * 0.82, 1.2, HW * 2 - 2.6, red);
        for (let i = -5; i <= 5; i++) bx(t, y - 0.2, i * 2.05, w * 0.78, h - 2.6, 0.75, red3);
        for (const sd of [-1, 1])
          for (let k = 0; k < 3; k++) bx(t, y - h / 2 - 1 - k * 2, sd * (HW - 2.8 + k * 0.85), w * 0.66, 2, 3.4 - k * 1.1, red);
      }
      /* below the road: crossed braces */
      for (const [a, b] of [
        [9, 32],
        [32, 55],
      ])
        for (const e of [-3.2, 3.2]) {
          o.beam(P(t + e, a, -HW), P(t + e, b, HW), 1.9, red2);
          o.beam(P(t + e, a, HW), P(t + e, b, -HW), 1.9, red2);
          o.beam(P(t + e, b, -HW), P(t + e, b, HW), 1.7, red);
        }
      o.grp(null);
      const p = P(t, 0);
      o.box(p.x, 1, p.z, 26, 15, 50, an, con);
      o.box(p.x, 3.2, p.z, 21, 13, 45, an, con2);
      o.box(p.x, -2, p.z, 34, 8, 60, an, con2);
      /* the ring that keeps ships off */
      for (let k = 0; k < 20; k++) {
        const a0 = (k / 20) * TAU,
          a1 = ((k + 1) / 20) * TAU,
          f = (a) => P(t + Math.cos(a) * 30, 0, Math.sin(a) * 46),
          u = f(a0),
          v = f(a1);
        o.box((u.x + v.x) / 2, 0.4, (u.z + v.z) / 2, u.distanceTo(v) + 1.2, 9, 4.4, Math.atan2(v.z - u.z, v.x - u.x), k & 1 ? con : con2);
      }
      o.grp('gate');
      City.proxy(p.x, p.z, 36, 64, 6, an, 0);
    }
    /* anchorages with their pylons */
    o.grp(null);
    for (const [t, g] of [
      [E[0], -1],
      [E[1], 1],
    ]) {
      const p = P(t + g * 16, 0);
      o.box(p.x, 24, p.z, 58, 58, 36, an, con);
      o.box(p.x, 14, p.z, 64, 38, 42, an, con2);
      City.proxy(p.x, p.z, 64, 42, 50, an, 0);
      for (const q of [-1, 1]) {
        const w = P(t - g * 8, 0, q * (HW + 5.4));
        o.box(w.x, 33, w.z, 13, 74, 10.5, an, con);
        o.box(w.x, 73, w.z, 11, 9, 8.6, an, con2);
        o.box(w.x, 80, w.z, 8.4, 7, 6.4, an, con);
        for (const e of [-3.6, 0, 3.6]) {
          const v = P(t - g * 8 + e, 0, q * (HW + 5.4));
          o.box(v.x, 44, v.z, 1.5, 50, 11.3, an, con2);
        }
      }
    }
    o.grp('gate');
    /* stiffening truss, floor beams, wind bracing */
    const st = 15.4,
      n = Math.round((E[1] - E[0]) / st);
    for (let i = 0; i < n; i++) {
      const t = E[0] + i * st,
        u = t + st;
      for (const q of [-HW, HW]) {
        o.beam(P(t, yd(t) - 0.9, q), P(u, yd(u) - 0.9, q), 1.15, red);
        o.beam(P(t, yd(t) - 8.3, q), P(u, yd(u) - 8.3, q), 1.05, red2);
        o.beam(P(t, yd(t) - 8.3, q), P(t, yd(t) - 0.9, q), 0.62, red2);
        i & 1 ? o.beam(P(t, yd(t) - 0.9, q), P(u, yd(u) - 8.3, q), 0.66, red) : o.beam(P(t, yd(t) - 8.3, q), P(u, yd(u) - 0.9, q), 0.66, red);
      }
      o.beam(P(t, yd(t) - 2.2, -HW), P(t, yd(t) - 2.2, HW), 0.9, red2, 1.7);
      o.beam(P(t, yd(t) - 8.3, -HW), P(t, yd(t) - 8.3, HW), 0.6, red2);
      i & 1 ? o.beam(P(t, yd(t) - 8.3, -HW), P(u, yd(u) - 8.3, HW), 0.5, red2) : o.beam(P(t, yd(t) - 8.3, HW), P(u, yd(u) - 8.3, -HW), 0.5, red2);
      /* rail and lamp posts */
      for (const q of [-12.6, 12.6]) o.beam(P(t, yd(t) + 1.25, q), P(u, yd(u) + 1.25, q), 0.16, red3, 0.9);
      if (i % 3 === 1)
        for (const q of [-1, 1]) {
          const y = yd(t);
          o.beam(P(t, y, q * 12.3), P(t, y + 9, q * 12.3), 0.3, red2);
          o.beam(P(t, y + 9, q * 12.3), P(t, y + 9.3, q * 9.8), 0.24, red2);
          const p = P(t, y + 9, q * 9.7);
          LT(p.x, p.y, p.z, '#ffb566', 4.4, 1.3);
        }
    }
    /* main cables and hangers */
    for (let i = 0; i < n * 2; i++) {
      const t = E[0] + (i * st) / 2,
        u = t + st / 2;
      for (const q of [-HW, HW]) o.beam(P(t, cy(t), q), P(u, cy(u), q), 1.25, red);
    }
    for (let i = 1; i < n; i++) {
      const t = E[0] + i * st;
      if (T.some((k) => Math.abs(k - t) < 9)) continue;
      for (const q of [-HW, HW]) {
        for (const e of [-0.45, 0.45]) o.beam(P(t + e, cy(t), q), P(t + e, yd(t) - 0.4, q), 0.17, red2);
        if (i % 3 === 0) {
          const p = P(t, cy(t) + 1, q);
          LT(p.x, p.y, p.z, '#ffd2a0', 0.8, 0.6);
        }
      }
    }
    /* the road over it, down to the streets on both shores */
    const p = [],
      sd = [],
      y = [];
    for (let t = -740; t <= 2360; t += st) {
      const v = P(t, 0);
      p.push([v.x, v.z]);
      sd.push(t + 740);
      y.push(yd(t));
    }
    const way = { p, s: sd, y };
    City.ways.push(way);
    const yf = (x, z) => yd((x - A.x) * d.x + (z - A.z) * d.z),
      rm = City.roadMesh(City.ribbon(p, 12.4, yf, 1.7)),
      cut = [0],
      pl = new S(),
      ref = {};
    for (let i = 3; i < p.length - 2; i++) {
      const t = sd[i] - 740,
        hang = t > E[0] - 40 && t < E[1] + 40;
      if (hang ? i % 2 : i % 3) continue;
      cut.push(i);
      if (hang || y[i] < 8.6) continue;
      pl.grp(0);
      for (const q of [-7.4, 7.4]) {
        const v = P(t, 0, q);
        pl.box(v.x, y[i] / 2 - 1.4, v.z, 3, y[i] + 0.4, 3.6, an, con2);
      }
      const v = P(t, 0);
      pl.box(v.x, y[i] - 2.4, v.z, 3.2, 2.2, 24, an, con);
    }
    cut.push(p.length - 1);
    ref.W = St.way(rm, p, sd, y, 12.4, cut, { road: 1, way, gate: 1 });
    St.reg(pl.build(), () => ({ kind: 'pier', W: ref.W }));
    const u = (c) => (c.x - A.x) * d.x + (c.z - A.z) * d.z,
      sq = (c) => Math.abs((c.x - A.x) * s.x + (c.z - A.z) * s.z);
    St.reg(o.build('#ffb98a', 0, 0.1), {
      towers: T.map((t) => ({ f: (c) => Math.abs(u(c) - t) < 9 })),
      prog: {
        u,
        d: d.clone(),
        ch: st * 2,
        v: 26,
        reg: [
          [E[0], T[0]],
          [T[0], T[1]],
          [T[1], E[1]],
        ],
        fixed: (c) => T.some((t) => Math.abs(u(c) - t) < 9),
        ways: (W) => W.gate,
        at: (c) => sq(c) < 30,
      },
    });
    /* the legs count as height, the deck does not: rays along the water have to pass under it */
    for (const t of T)
      for (const q of [-1, 1]) City.soft(P(t, 0, q * (HW + 2.2)).x, P(t, 0, q * (HW + 2.2)).z, 11, 9, TOP, an, -2);
    Vs.P = P;
    Vs.yd = yd;
  };
  /* ---------- the volcano: nearer and higher than the real one, so that it rules the skyline the way it does in pictures ---------- */
  Vs.F = [-57200, 17400];
  Vs.fuji = () => {
    const { VCOM } = City.shaders,
      [X, Z] = Vs.F,
      H = 5350,
      R0 = 27000,
      na = G.level > 1 ? 420 : 240,
      nr = G.level > 1 ? 130 : 80,
      P = [],
      Q = [],
      I = [];
    const n1 = (x, k) => {
      const i = Math.floor(x),
        u = ss(0, 1, x - i);
      return mix(hashI(i, k, 3), hashI(i + 1, k, 3), u);
    };
    for (let j = 0; j <= nr; j++) {
      const v = j / nr,
        r = 60 + (R0 - 60) * Math.pow(v, 1.9);
      for (let i = 0; i <= na; i++) {
        const a = ((i % na) / na) * TAU,
          /* profile: steep under the rim, running out long and flat */
          q = r / 10300,
          b = H * Math.exp(-Math.pow(q, 0.93) * 1.32),
          rim = 520 + 90 * Math.sin(a * 2 + 1) + 40 * Math.sin(a * 5);
        let h = b;
        if (r < rim) h = H * Math.exp(-Math.pow(rim / 10300, 0.93) * 1.32) - 260 * (1 - r / rim) + 34 * Math.sin(a * 3) + 26 * Math.sin(a * 7 + 2);
        else h += (34 * Math.sin(a * 3) + 26 * Math.sin(a * 7 + 2)) * ss(2200, 600, r);
        /* gullies: they start below the rim, join and widen on the way down */
        const w = (c, k, l) => {
          const x = (a / TAU) * c,
            m = c;
          const i0 = Math.floor(x),
            u = x - i0,
            p0 = hashI(((i0 % m) + m) % m, k, 7),
            p1 = hashI((((i0 + 1) % m) + m) % m, k, 7);
          return (1 - Math.abs(u * 2 - 1)) * mix(p0, p1, ss(0, 1, u)) * l;
        };
        const g = w(64, 1, 150) * ss(500, 2600, r) + w(150, 2, 80) * ss(600, 1800, r) + w(26, 3, 330) * ss(1800, 7000, r);
        h -= g * ss(23000, 9000, r);
        /* the old side crater on the south-east flank */
        const cx = Math.cos(a) * r - 2350,
          cz = Math.sin(a) * r - 1750,
          c = Math.hypot(cx, cz);
        h += 150 * Math.exp(-(((c - 780) / 260) ** 2)) - 420 * Math.exp(-((c / 620) ** 2));
        h += (n1(r / 900 + a * 9, 5) - 0.5) * 260 * ss(9000, 17000, r);
        h = Math.max(h - 330 * ss(8000, 24000, r), -60);
        const x = X + Math.cos(a) * r,
          z = Z + Math.sin(a) * r;
        P.push(x, h - ((x * x + z * z) / 12742e3) * 0.86, z);
        Q.push(h, r, g);
      }
    }
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < na; i++) {
        const o = j * (na + 1) + i;
        I.push(o, o + 1, o + na + 1, o + 1, o + na + 2, o + na + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      G.mat(
        VCOM +
          `attribute vec3 aQ;varying vec3 vQ;void main(){vP=position;vN=normal;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        VCOM +
          `varying vec3 vQ;uniform vec2 uCt;void main(){vec3 n=normalize(vN);vec2 d=vP.xz-uCt;float r=vQ.y,h=vQ.x,a=atan(d.y,d.x);
 vec2 e=d/max(r,1.);float s1=vn(vec2(e.x*23.+e.y*9.,e.y*23.-e.x*7.)+r*.00025),s2=vn(vec2(e.x*61.-e.y*21.,e.y*63.+e.x*17.)+r*.0005),s3=fb(d*.0021);
 float line=3050.+(s1-.5)*1500.+(s2-.5)*900.-vQ.z*3.2+(s3-.5)*500.;float sn=smoothstep(line-90.,line+210.,h);
 /* bare ribs show through the snow */sn*=1.-.75*smoothstep(.62,.8,s2)*smoothstep(4700.,3300.,h);
 vec3 rock=mix(vec3(.085,.062,.055),vec3(.16,.115,.1),s2)*(.75+.5*s3),wood=mix(vec3(.022,.04,.02),vec3(.05,.07,.032),s3);vec3 a0=mix(wood,rock,smoothstep(1500.,2500.,h+(s1-.5)*900.));a0=mix(a0,vec3(.84,.87,.92),sn);
 float nl=max(dot(n,uSun),0.);vec3 c=a0/PI*(uSunC*nl+uAmb*(.75+.5*n.y)+uSide*.6+bounce()*.15);c+=a0*sn*uAmb*.05;
 /* seen as through clear winter air, only its foot drowns in the haze over the plain */gl_FragColor=vec4(aerial(c,uCam,mix(uCam,vP,mix(1.15,.46,smoothstep(-40.,1500.,h)))),1.);}`,
        { side: THREE.DoubleSide, u: { uCt: { value: new THREE.Vector2(X, Z) } } },
      ),
    );
    m.frustumCulled = !1;
    City.group.add(m);
  };
}
