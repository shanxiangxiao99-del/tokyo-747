/* The 747: lofted airframe split into parts that can bend, burn and come off, plus a glass cockpit. */
const Jet = {
  parts: {},
  anim: {},
  U: { uFx: { value: 0 }, uFa: { value: 0 }, uClip: { value: new THREE.Vector2(33, 33) } },
};
{
  const cub = (T, x) => {
    let i = 0;
    while (i < T.length - 2 && x > T[i + 1][0]) i++;
    const a = T[Math.max(0, i - 1)],
      b = T[i],
      c = T[i + 1],
      d = T[Math.min(T.length - 1, i + 2)],
      h = c[0] - b[0],
      t = clamp((x - b[0]) / h, 0, 1);
    const dl = i ? (b[1] - a[1]) / (b[0] - a[0]) : 0,
      dm = (c[1] - b[1]) / h,
      dr = d === c ? dm : (d[1] - c[1]) / (d[0] - c[0]);
    const lim = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q));
    const m0 = i ? lim(dl, dm) : dm * 1.5,
      m1 = lim(dm, dr),
      t2 = t * t,
      t3 = t2 * t;
    return b[1] * (2 * t3 - 3 * t2 + 1) + m0 * h * (t3 - 2 * t2 + t) + c[1] * (3 * t2 - 2 * t3) + m1 * h * (t3 - t2);
  };
  /* outline taken from three-view drawings of the 747-400: crown, hump, keel, half width, radius of the upper lobe */
  const TM = [
      [0, 0.2140],
      [0.003, 0.2750],
      [0.01, 0.3254],
      [0.03, 0.4069],
      [0.07, 0.5086],
      [0.13, 0.6155],
      [0.21, 0.7243],
      [0.32, 0.8439],
      [0.6, 1.09],
      [0.95, 1.348],
      [1.5, 1.7],
      [2.35, 2.118],
      [3.36, 2.523],
      [4.5, 2.9],
      [6, 3.2],
      [8, 3.42],
      [10, 3.49],
      [12, 3.495],
      [53.7, 3.495],
      [57.7, 3.4],
      [61.4, 3.46],
      [65.2, 3.68],
      [67.7, 3.8],
      [69, 3.8],
      [69.7, 3.62],
      [70.15, 3.2],
      [70.3, 2.75],
    ],
    TU = [
      [0, 0.2100],
      [0.003, 0.2698],
      [0.01, 0.3191],
      [0.03, 0.3990],
      [0.07, 0.4987],
      [0.13, 0.6035],
      [0.21, 0.7101],
      [0.32, 0.8273],
      [0.6, 1.08],
      [0.95, 1.345],
      [1.5, 1.7],
      [2.35, 2.118],
      [3.36, 2.523],
      [4.3, 2.84],
      [4.55, 2.94],
      [4.8, 3.19],
      [5.1, 3.5],
      [5.4, 3.8],
      [5.8, 4.06],
      [6.3, 4.23],
      [7, 4.366],
      [8.2, 4.437],
      [9.6, 4.457],
      [21.7, 4.457],
      [23.8, 4.305],
      [25.85, 4.04],
      [27.87, 3.76],
      [29.9, 3.556],
      [31.5, 3.45],
    ],
    TB = [
      [0, 0.2140],
      [0.003, 0.1542],
      [0.01, 0.1049],
      [0.03, 0.0250],
      [0.07, -0.0747],
      [0.13, -0.1795],
      [0.21, -0.2861],
      [0.32, -0.4033],
      [0.6, -0.64],
      [0.95, -0.84],
      [1.5, -1.12],
      [2.35, -1.49],
      [4.4, -2.095],
      [6.4, -2.56],
      [8.4, -2.926],
      [10.45, -3.15],
      [12.3, -3.26],
      [13.7, -3.3],
      [43.4, -3.3],
      [46.5, -3.15],
      [49.7, -2.6],
      [51.4, -2.27],
      [60.9, -0.3],
      [68.9, 1.38],
      [69.7, 1.68],
      [70.15, 2.1],
      [70.3, 2.6],
    ],
    TW = [
      [0, 0.0120],
      [0.003, 0.0721],
      [0.01, 0.1217],
      [0.03, 0.2020],
      [0.07, 0.3022],
      [0.13, 0.4075],
      [0.21, 0.5146],
      [0.32, 0.6325],
      [0.6, 0.86],
      [0.95, 1.06],
      [1.5, 1.35],
      [2.35, 1.72],
      [3.3, 2.02],
      [4.4, 2.27],
      [6.4, 2.64],
      [8.95, 2.99],
      [10.05, 3.09],
      [12, 3.2],
      [13.7, 3.25],
      [48, 3.25],
      [51, 3.17],
      [54.5, 2.95],
      [57.5, 2.62],
      [60.3, 2.24],
      [64, 1.6],
      [67.5, 0.95],
      [69, 0.62],
      [69.9, 0.36],
      [70.3, 0.08],
    ],
    TR = [
      [0, 0.02],
      [0.95, 1],
      [2.35, 1.25],
      [3.36, 1.3],
      [4.5, 1.32],
      [5.5, 1.34],
      [6.5, 1.45],
      [7.5, 1.72],
      [8.4, 1.98],
      [9.6, 2.18],
      [12, 2.28],
      [22, 2.28],
      [27, 2.05],
      [31.5, 1.4],
    ];
  const LEN = 70.3,
    Z0 = -33;
  /* the outline is mostly asked for many angles at the same place: what depends on the place alone is kept from the last call */
  let sS = NaN,
    sT = 0,
    sB = 0,
    sW = 0,
    sU = 0,
    sR = 0;
  const sect = (s, th) => {
    if (s !== sS) {
      sS = s;
      sT = cub(TM, s);
      sB = cub(TB, s);
      sW = cub(TW, s);
      sU = NaN;
    }
    const t = sT,
      b = sB,
      w = sW,
      yc = (t + b) / 2,
      hh = (t - b) / 2,
      sn = Math.sin(th),
      cs = Math.cos(th);
    let r = 1 / Math.sqrt((sn / w) ** 2 + (cs / hh) ** 2);
    if (s > 0.02 && s < 31.5 && cs > -0.2) {
      if (sU !== sU) {
        sU = cub(TU, s);
        sR = cub(TR, s);
      }
      const tu = sU,
        ru = Math.min(sR, w * 0.98),
        c = tu - ru - yc,
        q = ru * ru - c * c * sn * sn;
      if (tu > t && q > 0) {
        const r2 = c * cs + Math.sqrt(q);
        /* the brow under the windscreen starts from nothing */
        const k = s < 24 ? 0.02 + 1.2 * ss(4.4, 8.6, s) : mix(1.22, 0.4, clamp((s - 24) / 6, 0, 1)),
          h = clamp(0.5 + (0.5 * (r2 - r)) / k, 0, 1);
        r = mix(r, r2, h) + k * h * (1 - h);
      }
    }
    return [r * sn, yc + r * cs];
  };
  Jet.sect = sect;
  /* ---------- textures ---------- */
  const cvs = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  };
  const tex = (c, srgb = !0) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  const livery = () => {
    const W = G.level > 1 ? 8192 : 4096,
      H = W / 4,
      [c, g] = cvs(W, H),
      px = W / LEN;
    const X = (s) => s * px;
    const thAt = (s, y) => {
      let a = 0,
        b = Math.PI;
      for (let i = 0; i < 24; i++) {
        const m = (a + b) / 2;
        sect(s, m)[1] > y ? (a = m) : (b = m);
      }
      return (a + b) / 2;
    };
    const Y = (s, y, sd) => {
      const t = (thAt(s, y) / TAU) * H;
      return sd > 0 ? t : H - t;
    };
    g.fillStyle = '#f4f5f5';
    g.fillRect(0, 0, W, H);
    const band = (y0, y1, col, s0 = 0, s1 = LEN) => {
      for (const sd of [1, -1]) {
        g.fillStyle = col;
        g.beginPath();
        for (let s = s0; s <= s1; s += 0.5) g.lineTo(X(s), Y(s, y0, sd));
        for (let s = s1; s >= s0; s -= 0.5) g.lineTo(X(s), Y(s, y1, sd));
        g.fill();
      }
    };
    {
      const by = (s) =>
        s < 9
          ? mix(-1.5, -1.62, Math.sin((clamp((s - 2.4) / 6.6, 0, 1) * Math.PI) / 2))
          : s > 47
            ? mix(-1.62, 1.75, Math.pow((s - 47) / 23, 1.3))
            : -1.62;
      for (const sd of [1, -1]) {
        g.fillStyle = '#aeb4b8';
        g.beginPath();
        for (let s = 2.4; s <= LEN; s += 0.4) g.lineTo(X(s), Y(s, Math.max(by(s), cub(TB, s) + 0.01), sd));
        g.lineTo(X(LEN), H / 2);
        g.lineTo(X(2.4), H / 2);
        g.fill();
        g.strokeStyle = '#6a757e';
        g.lineWidth = px * 0.07;
        g.beginPath();
        for (let s = 2.6; s <= LEN - 1; s += 0.4) g.lineTo(X(s), Y(s, Math.max(by(s), cub(TB, s) + 0.02) + 0.04, sd));
        g.stroke();
      }
    }
    /* panel seams, rivets, grime */
    /* radome joint and its lightning strips, nose gear doors, access panels */
    {
      g.strokeStyle = 'rgba(70,78,86,.55)';
      g.lineWidth = Math.max(1, px * 0.018);
      g.beginPath();
      g.moveTo(X(0.98), 0);
      g.lineTo(X(0.98), H);
      g.stroke();
      g.strokeStyle = 'rgba(90,98,104,.35)';
      g.lineWidth = Math.max(1, px * 0.012);
      for (let i = 0; i < 8; i++) {
        const y = ((i + 0.5) / 8) * H;
        g.beginPath();
        g.moveTo(X(0.22), y);
        g.lineTo(X(0.92), y);
        g.stroke();
      }
    }
    const R = RNG(6);
    for (let i = 0; i < 900; i++) {
      const s = 8 + R() * 56,
        l = 0.4 + R() * 3.2;
      g.fillStyle = `rgba(70,66,60,${0.012 + R() * 0.03})`;
      const y = H / 2 + (R() - 0.5) * H * 0.34;
      g.fillRect(X(s), y, X(l), 1 + R() * px * 0.05);
    }
    const rr = (x, y, w, h, r) => {
      g.beginPath();
      g.roundRect(x - w / 2, y - h / 2, w, h, r);
    };
    const win = (s, y) => {
      for (const sd of [1, -1]) {
        const cy = Y(s, y, sd);
        g.fillStyle = '#c9ced1';
        rr(X(s), cy, px * 0.36, px * 0.5, px * 0.15);
        g.fill();
        g.fillStyle = '#10171d';
        rr(X(s), cy, px * 0.25, px * 0.37, px * 0.11);
        g.fill();
      }
    };
    const doors = [8.6, 17.8, 28.4, 41.8, 57.2];
    for (let s = 4.9; s < 61; s += 0.508) if (!doors.some((d) => Math.abs(d - s) < 0.95)) win(s, 0.42);
    for (let s = 8.4; s < 22.6; s += 0.508) if (Math.abs(s - 14.8) > 0.9) win(s, 3.12);
    g.lineWidth = px * 0.035;
    g.strokeStyle = '#8b949a';
    for (const d of doors)
      for (const sd of [1, -1]) {
        rr(X(d), Y(d, 0.1, sd), px * 1.1, px * 1.95, px * 0.18);
        g.stroke();
        g.fillStyle = '#10171d';
        rr(X(d), Y(d, 0.45, sd), px * 0.22, px * 0.3, px * 0.08);
        g.fill();
      }
    for (const sd of [1, -1]) {
      rr(X(14.8), Y(14.8, 3.0, sd), px * 1.05, px * 1.55, px * 0.16);
      g.stroke();
      for (const [d, w] of [
        [13, 2.7],
        [49.2, 2.7],
      ]) {
        rr(X(d), Y(d, -1.75, sd), px * w, px * 1.55, px * 0.1);
        g.stroke();
      }
    }
    /* cockpit glass */
    const thX = (q, x) => {
      let a = 0,
        b = 1.25;
      for (let i = 0; i < 22; i++) {
        const m = (a + b) / 2;
        sect(q, m)[0] < x ? (a = m) : (b = m);
      }
      return (a + b) / 2;
    };
    /* where the ridge of the nose reaches this height */
    const sAt = (y) => {
      let a = 4,
        b = 6;
      for (let i = 0; i < 24; i++) {
        const m = (a + b) / 2;
        sect(m, 0)[1] < y ? (a = m) : (b = m);
      }
      return b;
    };
    const Q = (p) => {
      for (const sd of [1, -1]) {
        /* many points along the lower and the upper edge: both run level on a round nose */
        const P = [];
        for (const [a, b] of [
          [p[0], p[1]],
          [p[2], p[3]],
        ])
          for (let i = 0; i <= 10; i++) {
            /* close together where the edge runs across the ridge */
            const e = a === p[2] ? 1 - (1 - i / 10) ** 2 : (i / 10) ** 2,
              q = mix(a[0], b[0], p[0][1] > 2.9 ? e : i / 10);
            P.push([X(q), (Math.max(thX(q, 0.035), thAt(q, mix(a[1], b[1], (q - a[0]) / (b[0] - a[0])))) / TAU) * H]);
          }
        const dr = () => {
          g.beginPath();
          P.forEach(([a, b]) => g.lineTo(a, sd > 0 ? b : H - b));
          g.closePath();
        };
        g.lineJoin = 'round';
        g.fillStyle = '#59626a';
        g.strokeStyle = '#59626a';
        g.lineWidth = px * 0.13;
        dr();
        g.stroke();
        g.fillStyle = '#090e13';
        dr();
        g.fill();
        const gr = g.createLinearGradient(P[0][0], 0, P[11][0], 0);
        gr.addColorStop(0, 'rgba(120,150,170,.0)');
        gr.addColorStop(1, 'rgba(140,170,190,.22)');
        g.fillStyle = gr;
        g.fill();
      }
    };
    /* six panes: two in front, two on each side, the last ones slide open. Seen from ahead they are one level band:
       so their corners are given as metres from the nose and metres up */
    Q([
      [sAt(2.93), 2.93],
      [5.36, 2.86],
      [5.62, 3.47],
      [sAt(3.47), 3.47],
    ]);
    Q([
      [5.46, 2.86],
      [6.1, 2.85],
      [6.15, 3.47],
      [5.73, 3.47],
    ]);
    Q([
      [6.2, 2.85],
      [6.6, 2.84],
      [6.62, 3.47],
      [6.25, 3.47],
    ]);
    g.strokeStyle = '#22282d';
    g.lineWidth = px * 0.03;
    for (const sd of [1, -1])
      for (const [a, b] of [
        [
          [4.5, 0.5],
          [4.9, 0.12],
        ],
        [
          [4.86, 0.92],
          [5.3, 0.62],
        ],
      ]) {
        const y = (q) => (sd > 0 ? (thX(q[0], q[1]) / TAU) * H : H - (thX(q[0], q[1]) / TAU) * H);
        g.beginPath();
        g.moveTo(X(a[0]), y(a));
        g.lineTo(X(b[0]), y(b));
        g.stroke();
      }
    /* title */
    g.fillStyle = '#39424b';
    for (const sd of [1, -1]) {
      g.save();
      g.translate(X(24.5), Y(24.5, 1.62, sd));
      g.scale(sd > 0 ? -1 : 1, sd > 0 ? 1 : -1);
      g.font = `600 ${px * 1.05}px "Helvetica Neue",Arial,sans-serif`;
      g.letterSpacing = `${px * 0.22}px`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('SAKURA AIR', 0, 0);
      g.restore();
      g.save();
      g.translate(X(53), Y(53, 1.9, sd));
      g.scale(sd > 0 ? -1 : 1, sd > 0 ? 1 : -1);
      g.font = `700 ${px * 0.72}px Arial`;
      g.fillStyle = '#3a4148';
      g.textAlign = 'center';
      g.fillText('JA747S', 0, 0);
      g.restore();
      g.fillStyle = '#39424b';
    }
    return tex(c);
  };
  const finTex = () => {
    const [c, g] = cvs(1024, 1024);
    const q = g.createLinearGradient(0, 1024, 1024, 0);
    q.addColorStop(0, '#5e1022');
    q.addColorStop(0.55, '#7c1a30');
    q.addColorStop(1, '#4c0c1b');
    g.fillStyle = q;
    g.fillRect(0, 0, 1024, 1024);
    const pet = (x, y, r, a, col) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = col;
      for (let i = 0; i < 5; i++) {
        g.save();
        g.rotate((i * TAU) / 5);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.42, -r * 0.98, -r * 0.1, -r);
        g.lineTo(0, -r * 0.86);
        g.lineTo(r * 0.1, -r);
        g.bezierCurveTo(r * 0.42, -r * 0.98, r * 0.62, -r * 0.35, 0, 0);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#7c1a30';
      g.beginPath();
      g.arc(0, 0, r * 0.12, 0, TAU);
      g.fill();
      g.restore();
    };
    pet(560, 430, 150, 0.2, '#f3e9ea');
    g.strokeStyle = 'rgba(255,255,255,.12)';
    g.lineWidth = 2;
    for (let i = 1; i < 7; i++) {
      g.beginPath();
      g.moveTo(0, i * 150);
      g.lineTo(1024, i * 150);
      g.stroke();
    }
    return tex(c);
  };
  const wingTex = () => {
    const [c, g] = cvs(2048, 1024);
    g.fillStyle = '#b9bfc3';
    g.fillRect(0, 0, 2048, 1024);
    const R = RNG(8);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '70,78,84' : '215,220,224'},${R() * 0.09})`;
      g.fillRect(R() * 2048, R() * 1024, 40 + R() * 300, 10 + R() * 120);
    }
    for (let i = 0; i < 120; i++) {
      const x = R() * 2048;
      const q = g.createLinearGradient(0, 0, 0, 200);
      g.fillStyle = `rgba(60,55,48,${R() * 0.07})`;
      g.fillRect(x, 300 + R() * 100, 3 + R() * 16, 200);
    }
    return tex(c);
  };
  /* ---------- materials ---------- */
  const patch = (m, flex, dm) => {
    if (dm) m.userData.dm = 1;
    m.onBeforeCompile = (s) => {
      if (flex) {
        s.uniforms.uFx = Jet.U.uFx;
        s.uniforms.uFa = Jet.U.uFa;
        s.uniforms.uClip = Jet.U.uClip;
        s.vertexShader =
          'uniform float uFx,uFa;varying vec2 vCx;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvCx=position.xz;transformed.y+=(uFx+sign(position.x)*uFa)*pow(max(abs(position.x)-3.2,0.)/29.,2.);',
          );
      }
      s.fragmentShader = s.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a=1.;',
      );
      if (flex)
        s.fragmentShader =
          'uniform vec2 uClip;varying vec2 vCx;\n' +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n{float l=vCx.x<0.?uClip.x:uClip.y;if(l<31.){float j=(fract(sin(floor(vCx.y*2.3)*12.99)*437.5)-.5)*1.5+(fract(sin(floor(vCx.y*8.)*7.3)*171.3)-.5)*.5,d=l+j-abs(vCx.x);if(d<0.)discard;diffuseColor.rgb=mix(vec3(.42,.43,.43),diffuseColor.rgb,smoothstep(.0,.22,d));}}',
          );
      if (dm) Dm.wire(s, dm === 2, m.userData.lite);
    };
    m.customProgramCacheKey = () => 'j' + (flex ? 1 : 0) + (dm ? 'd' : '') + (m.defines?.WNG ? 'w' : '') + (m.userData.lite ? 'l' : '');
    return m;
  };
  const PM = (o, f, d) => patch(new THREE.MeshPhysicalMaterial({ vertexColors: !0, ...o }), f, d),
    SM = (o, f, d) => patch(new THREE.MeshStandardMaterial({ vertexColors: !0, ...o }), f, d);
  const white = (g) => {
    if (!g.attributes.color)
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    return g;
  };
  Jet.make = () => {
    const M = (Jet.M = {
      skin: PM(
        {
          map: livery(),
          ...Surfaces.paint?.(12, 4, 0.15),
          roughness: Surfaces.paint ? 0.47 : 0.42,
          metalness: 0.0,
          clearcoat: Surfaces.paint ? 0.46 : 0.38,
          clearcoatRoughness: 0.16,
          envMapIntensity: 1.1,
          side: THREE.DoubleSide,
          shadowSide: THREE.BackSide,
        },
        !1,
        1,
      ),
      fin: PM(
        {
          map: finTex(),
          roughness: 0.4,
          clearcoat: 0.5,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.1,
          side: THREE.DoubleSide,
          shadowSide: THREE.BackSide,
        },
        !1,
        1,
      ),
      wing: PM(
        {
          map: wingTex(),
          ...Surfaces.paint?.(7, 3, 0.26),
          roughness: Surfaces.paint ? 0.5 : 0.45,
          metalness: Surfaces.paint ? 0.39 : 0.3,
          clearcoat: Surfaces.paint ? 0.38 : 0.25,
          clearcoatRoughness: 0.2,
          envMapIntensity: 1.3,
          side: THREE.DoubleSide,
          shadowSide: THREE.BackSide,
        },
        !0,
        1,
      ),
      wingS: SM(
        {
          map: null,
          color: '#aeb5ba',
          roughness: 0.45,
          metalness: 0.45,
          side: THREE.DoubleSide,
          shadowSide: THREE.BackSide,
        },
        !0,
        1,
      ),
      canoe: SM({ color: '#aeb5ba', roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }),
      nac: PM(
        { color: '#eceeee', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.06, side: THREE.DoubleSide },
        !1,
        1,
      ),
      chrome: SM({ color: '#dfe4e8', roughness: 0.12, metalness: 1, side: THREE.DoubleSide }),
      hot: SM({ color: '#55504a', roughness: 0.42, metalness: 0.9, side: THREE.DoubleSide }),
      dark: SM({ color: '#14181b', roughness: 0.75, metalness: 0.2, side: THREE.DoubleSide }),
      tyre: SM({ color: '#16181a', roughness: 0.92 }),
      strut: SM({ color: '#c9cdd0', roughness: 0.35, metalness: 0.7 }),
      raw: SM({ color: '#8a8d8c', roughness: 0.55, metalness: 0.75, side: THREE.DoubleSide }),
    });
    M.wing.defines = { ...M.wing.defines, WNG: 1 };
    const root = (Jet.root = new THREE.Group()),
      P = Jet.parts,
      part = (n, c) => {
        const g = new THREE.Group();
        g.name = n;
        g.userData = { c: V3(...c), on: !0, hp: 1 };
        root.add(g);
        return (P[n] = g);
      };
    const add = (p, g, m, x, y, z) => {
      const o = new THREE.Mesh(white(g), m);
      if (x !== undefined) o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = !0;
      p.add(o);
      return o;
    };
    part('fusF', [0, 0, -21]);
    part('fusM', [0, -0.3, 2]);
    part('fusA', [0, 0.3, 25]);
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? -1 : 1;
      part('wi' + s, [k * 9.5, -1.2, 1]);
      part('wo' + s, [k * 24, 0.4, 11]);
      part('st' + s, [k * 6, 2, 33]);
    }
    part('fin', [0, 8, 31]);
    /* fuselage */
    {
      const S = [0, 0.003, 0.01, 0.022, 0.04, 0.07, 0.11, 0.16, 0.23, 0.32, 0.43, 0.57, 0.76];
      for (let s = 1; s < 8; s += 0.25) S.push(s);
      for (let s = 8; s < LEN; s += 0.85) S.push(s);
      S.push(LEN);
      const cut = [0, 24.15, 47.95, LEN],
        nx = (v) => {
          let b = S[0];
          for (const q of S) if (Math.abs(q - v) < Math.abs(b - v)) b = q;
          return S.indexOf(b);
        },
        K = [0, nx(24), nx(48), S.length - 1],
        N = 112;
      const pos = [],
        uv = [],
        nor = [];
      S.forEach((s) => {
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * TAU,
            p = sect(s, t);
          pos.push(p[0], p[1], s + Z0);
          uv.push(s / LEN, 1 - i / N);
          const e = 0.004,
            a = sect(s, t - e),
            b = sect(s, t + e),
            ds = 0.05,
            c = sect(Math.max(0, s - ds), t),
            d = sect(Math.min(LEN, s + ds), t);
          const T = V3(b[0] - a[0], b[1] - a[1], 0),
            L = V3(d[0] - c[0], d[1] - c[1], Math.min(LEN, s + ds) - Math.max(0, s - ds));
          const n = T.cross(L).normalize();
          if (s < 0.001) n.set(0, 0, -1);
          nor.push(n.x, n.y, n.z);
        }
      });
      ['fusF', 'fusM', 'fusA'].forEach((n, k) => {
        const a = K[k],
          b = K[k + 1],
          w = N + 1,
          g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(a * w * 3, (b + 1) * w * 3), 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.slice(a * w * 3, (b + 1) * w * 3), 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.slice(a * w * 2, (b + 1) * w * 2), 2));
        const I = [];
        for (let j = 0; j < b - a; j++)
          for (let i = 0; i < N; i++) {
            const o = j * w + i;
            I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1);
          }
        g.setIndex(I);
        add(P[n], g, M.skin);
        /* torn frames, only seen once a section has broken away */
        const tear = (s, dir) => {
          const G2 = new THREE.Group(),
            sh = new THREE.Shape(sect2(s - dir * 0.6).map((p) => new THREE.Vector2(...p)));
          const m = add(G2, new THREE.ShapeGeometry(sh), M.dark, 0, 0, s + Z0 - dir * 0.6);
          for (const y of [-1.35, 0.9 * 0 - 0.35, 2.35]) {
            add(G2, new THREE.BoxGeometry(5.6, 0.12, 1.2), M.raw, 0, y, s + Z0 - dir * 0.35);
          }
          const R = RNG((s * 10) | 0);
          for (let i = 0; i < 34; i++) {
            const t = (i / 34) * TAU,
              p = sect(s, t),
              q = add(
                G2,
                new THREE.ConeGeometry(0.16 + R() * 0.2, 0.6 + R() * 1.7, 3),
                M.raw,
                p[0] * 0.985,
                p[1] * 0.985,
                s + Z0 + dir * 0.3,
              );
            q.rotation.set(dir * (1.57 + (R() - 0.5) * 0.9), 0, R() * 3);
          }
          G2.visible = !1;
          P[n].add(G2);
          (P[n].userData.tears ??= []).push(G2);
        };
        if (k > 0) tear(S[a], -1);
        if (k < 2) tear(S[b], 1);
      });
      function sect2(s) {
        return Array.from({ length: 40 }, (_, i) => sect(s, (i / 40) * TAU));
      }
      const apu = add(
        P.fusA,
        new THREE.CylinderGeometry(0.18, 0.26, 0.6, 16).rotateX(Math.PI / 2),
        M.hot,
        0,
        2.72,
        LEN + Z0 - 0.2,
      );
    }
    /* wings */
    const foil = (x, t) =>
        5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4),
      NP = 17,
      xs = Array.from({ length: NP }, (_, i) => 0.5 - 0.5 * Math.cos((i / (NP - 1)) * Math.PI));
    const XS = xs,
      /* the same, with a sharp fold where a surface behind it turns */
      XH = [...xs.filter((x) => Math.abs(x - 0.7) > 0.03), 0.692, 0.7, 0.708].sort((a, b) => a - b),
      /* thin rods that let static electricity go, along the rear edge: part of the skin, so they turn with it */
      wicks = (g, P0) => {
        const p = [...g.attributes.position.array],
          u = [...g.attributes.uv.array],
          I = [...g.index.array],
          r = 0.011;
        for (const [x, y, z] of P0) {
          const o = p.length / 3;
          for (const [e, q] of [
            [0, 1],
            [0.26, 0.45],
          ])
            for (let i = 0; i < 4; i++) {
              p.push(x + (i === 0 || i === 3 ? -r : r) * q, y + (i < 2 ? -r : r) * q, z - 0.03 + e);
              u.push(0.5, 0.5);
            }
          for (let i = 0; i < 4; i++) {
            const n = (i + 1) % 4;
            I.push(o + i, o + n, o + 4 + n, o + i, o + 4 + n, o + 4 + i);
          }
          I.push(o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
        }
        const w = g.userData.w;
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.setIndex(I);
        /* the old list of normals is too short for the rods: read past its end it gives "nothing", and one vector that ever held "nothing"
           makes the browser keep the numbers of every vector in the game the slow way, a new bit of memory for each one written */
        g.deleteAttribute('normal');
        g.computeVertexNormals();
        g.userData.w = w;
        return g;
      },
      /* rows between given ones: enough for the surface to bend along its hinge, and a cut at both of its ends */
      rows = (st, k, at) =>
        [...new Set([...st.map((q) => q[0]), ...at])]
          .sort((a, b) => a - b)
          .map((v) => {
            let i = 0;
            while (i < st.length - 2 && st[i + 1][0] < v) i++;
            const a = st[i],
              b = st[i + 1],
              t = (v - a[0]) / (b[0] - a[0]);
            return a.map((q, n) => mix(q, b[n], t));
          });
    const surf = (st, sg, v0 = 0, v1 = 1, xs = XS) => {
      const NP = xs.length,
        p = [],
        u = [],
        I = [],
        n = st.length,
        w = NP * 2;
      st.forEach((q) => {
        for (let k = 0; k < w; k++) {
          const up = k < NP,
            i = up ? NP - 1 - k : k - NP,
            x = xs[i],
            h =
              foil(x, q.t) * q.c * (up ? 1 : q.v ? -1 : -0.82) +
              (q.v ? 0 : Math.sin(x * Math.PI) * q.c * 0.012) -
              (x - 0.25) * q.c * Math.tan((q.a || 0) * DEG);
          if (q.v) {
            p.push(sg * q.x + h * q.v, q.y, q.z + x * q.c);
          } else p.push(sg * q.x, q.y + h, q.z + x * q.c);
          u.push(
            mix(
              v0,
              v1,
              (q.x - st[0].x) / (st.at(-1).x - st[0].x || 1) || (q.y - st[0].y) / (st.at(-1).y - st[0].y || 1),
            ),
            up ? 1 - x * 0.5 : 0.5 - x * 0.0 + x * 0.5 - 0.5 * 0,
          );
        }
      });
      for (let j = 0; j < n - 1; j++)
        for (let k = 0; k < w - 1; k++) {
          const o = j * w + k;
          const a = [o, o + 1, o + w, o + 1, o + w + 1, o + w];
          if (sg > 0 !== !!st[0].v) a.reverse();
          I.push(...a);
        }
      for (const j of [0, n - 1]) {
        const o = p.length / 3;
        for (let k = 0; k < w; k++) {
          p.push(...p.slice((j * w + k) * 3, (j * w + k) * 3 + 3));
          u.push(u[(j * w + k) * 2], u[(j * w + k) * 2 + 1]);
        }
        for (let k = 0; k < NP - 1; k++) {
          const a = o + k,
            b = o + w - 1 - k,
            c = a + 1,
            d = b - 1,
            q = [a, b, c, c, b, d];
          if ((j === 0) === (sg > 0 !== !!st[0].v)) q.reverse();
          I.push(...q);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      g.userData.w = n * w;
      /* wound the right way by hand: nothing to turn round later */
      g.userData.ok = 1;
      return g;
    };
    const weld = (...gs) => {
      const m = new Map(),
        V = [];
      for (const g of gs) {
        const a = g.attributes.position,
          n = g.attributes.normal,
          w = g.userData.w;
        for (let i = 0; i < w; i++) {
          const k = [a.getX(i), a.getY(i), a.getZ(i)].map((v) => Math.round(v * 500)).join();
          let e = m.get(k);
          if (!e) m.set(k, (e = V3()));
          e.x += n.getX(i);
          e.y += n.getY(i);
          e.z += n.getZ(i);
          V.push([n, i, e]);
        }
      }
      for (const [n, i, e] of V) {
        const l = e.length() || 1;
        n.setXYZ(i, e.x / l, e.y / l, e.z / l);
      }
    };
    Jet.lib = { surf, foil, xs, NP, weld, white, cub, TM, TB, LEN, Z0, patch, RNG, cvs, tex };
    const WS = [
        [2.4, -10.7, 15.0],
        [12.2, -1.86, 9.7],
        [22, 6.7, 6.7],
        [31.6, 15.1, 4.0],
      ],
      lin = (x, k) => {
        let i = 0;
        while (i < 2 && x > WS[i + 1][0]) i++;
        const a = WS[i],
          b = WS[i + 1];
        return mix(a[k], b[k], (x - a[0]) / (b[0] - a[0]));
      },
      wy = (x) => -1.95 + (x - 2.4) * 0.105,
      wt = (x) => mix(0.135, 0.085, clamp((x - 2) / 20, 0, 1));
    Object.assign(Jet.lib, { lin, wy, wt });
    Jet.wing = { LE: (x) => lin(x, 1), C: (x) => lin(x, 2), Y: wy };
    /* where the wing goes through: one long fairing with a flat bottom, meeting the hull at both ends */
    {
      const n = 58,
        m = 56,
        p = [],
        uv = [],
        I = [];
      for (let j = 0; j <= n; j++) {
        const z = mix(-13.9, 13.9, j / n);
        for (let i = 0; i <= m; i++) {
          const q = Gr.belly(z, mix(0.52, 1.48, i / m) * Math.PI);
          p.push(q[0] * 1.0015, q[1] - 0.004, z);
          uv.push((z + 33) / LEN, 1 - mix(0.52, 1.48, i / m) / 2);
        }
      }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < m; i++) {
          const o = j * (m + 1) + i;
          I.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      add(
        P.fusM,
        g,
        (M.skinB = PM(
          {
            /* the same paint as the hull, at the same places: in one grey it stood on the white side like a plate that had been stuck on */
            map: M.skin.map,
            ...Surfaces.paint?.(12, 4, 0.15),
            roughness: Surfaces.paint ? 0.47 : 0.42,
            clearcoat: Surfaces.paint ? 0.46 : 0.38,
            clearcoatRoughness: 0.16,
            envMapIntensity: 1.1,
            side: THREE.DoubleSide,
            shadowSide: THREE.BackSide,
          },
          !1,
          1,
        )),
      );
    }
    for (const [s, k] of [
      ['L', -1],
      ['R', 1],
    ]) {
      const st = (a, b, n) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const x = mix(a, b, i / n);
          return { x, z: lin(x, 1), c: lin(x, 2), y: wy(x), t: wt(x), a: mix(2.5, -1.5, x / 32) };
        });
      const I = P['wi' + s],
        O = P['wo' + s],
        gI = surf([{ ...st(1.2, 2.4, 1)[0], z: -11.2, c: 15.8, y: -2 }, ...st(2.4, 16.4, 16)], k, 0, 0.5),
        gO = surf(st(16.4, 31.6, 16), k, 0.5, 1);
      weld(gI, gO);
      add(I, gI, M.wing);
      add(O, gO, M.wing);
      {
        const q = st(31.6, 31.6, 1)[0];
        add(
          O,
          surf(
            [
              { ...q },
{ x: 31.68, z: 16.05, c: 3.02, y: q.y + 0.1, t: 0.085 },
              { x: 31.84, z: 16.75, c: 2.5, y: q.y + 0.4, t: 0.08 },
              { x: 32.18, z: 18.05, c: 2.03, y: q.y + 1.27, t: 0.08 },
              { x: 32.52, z: 19.32, c: 1.5, y: q.y + 2.12, t: 0.075 },
            ],
            k,
          ),
          M.wingS,
        );
      }
      /* flaps, slats, spoilers, ailerons */
      const at = (x, u, up) => {
        const c = lin(x, 2),
          h =
            foil(clamp(u, 0.001, 1), wt(x)) * c * (up ? 1 : -0.82) +
            Math.sin(u * Math.PI) * c * 0.012 -
            (u - 0.25) * c * Math.tan(mix(2.5, -1.5, x / 32) * DEG);
        return V3(k * x, wy(x) + h, lin(x, 1) + u * c);
      };
      const hinge = (pt, x0, x1, c0, c1, th, kind) => {
        const g = new THREE.Group(),
          top = kind === 'spoil',
          xm = (x0 + x1) / 2,
          H0 = at(x0, c0, !0),
          H1 = at(x1, c0, !0),
          O0 = at(xm, c0, !0),
          ax = H1.clone().sub(H0).normalize(),
          n = 6,
          m = 5,
          p = [],
          I2 = [],
          uv = [];
        if (k < 0) ax.negate();
        const v = (x, u, q) => {
          const a = at(x, u, !0),
            b = top ? a.clone().add(V3(0, -0.055, 0)) : at(x, u, !1);
          return q ? a.add(V3(0, top ? 0.018 : 0.004, 0)) : b.add(V3(0, top ? 0 : -0.004, 0));
        };
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= m; j++)
            for (const q of [1, 0]) {
              const a = v(mix(x0, x1, i / n), mix(c0, c1, j / m), q).sub(O0);
              p.push(a.x, a.y, a.z);
              uv.push(i / n, j / m);
            }
        const id = (i, j, q) => (i * (m + 1) + j) * 2 + (q ? 0 : 1),
          qd = (a, b, c, d) => {
            k > 0 ? I2.push(a, b, c, a, c, d) : I2.push(a, c, b, a, d, c);
          };
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            qd(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1));
            qd(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0));
          }
        for (let i = 0; i < n; i++) {
          qd(id(i, m, 1), id(i, m, 0), id(i + 1, m, 0), id(i + 1, m, 1));
          qd(id(i, 0, 1), id(i + 1, 0, 1), id(i + 1, 0, 0), id(i, 0, 0));
        }
        for (let j = 0; j < m; j++) {
          qd(id(0, j, 1), id(0, j, 0), id(0, j + 1, 0), id(0, j + 1, 1));
          qd(id(n, j, 1), id(n, j + 1, 1), id(n, j + 1, 0), id(n, j, 0));
        }
        const ge = new THREE.BufferGeometry();
        ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        ge.setIndex(I2);
        if (kind === 'flap') {
          g.userData.el = Jx.flap(k, x0, x1, c0, O0);
          g.add(...g.userData.el);
        } else if (kind === 'ail') g.add(...Jx.flap(k, x0, x1, c0, O0, 1));
        else if (top) {
          const o = Jx.spoil(k, x0, x1, c0, c1, O0);
          g.add(o);
          Object.assign(g.userData, { lug: o.userData.lug, foot: o.userData.foot });
        } else {
          const g2 = ge.toNonIndexed();
          g2.computeVertexNormals();
          add(
            g,
            g2,
            top
              ? (M.spoil ??= SM({ color: '#c3c8cb', roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }))
              : (M.flap ??= SM({ color: '#b4babe', roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide })),
          );
        }
        if (top) {
          /* the bay it uncovers, and the ram that lifts it */
          const w = new THREE.Group();
          w.add(Jx.well(k, [x0, x1, c0, c1]));
          pt.add(w);
          g.userData.bay = w;
          g.userData.ram = Jx.ram();
          pt.add(...g.userData.ram);
        }
        g.position.copy(O0);
        Object.assign(g.userData, {
          y: O0.y,
          z: O0.z,
          x: xm,
          xa: x0,
          xb: x1,
          c: lin(xm, 2),
          k,
          kind,
          ax,
          dn: V3(0, 1, 0).cross(ax).normalize(),
          i: (Jet.anim[kind] || []).length,
        });
        pt.add(g);
        (Jet.anim[kind] ??= []).push(g);
        return g;
      };
      hinge(I, 3.5, 11.5, 0.745, 1, 0, 'flap');
      hinge(I, 13.5, 16.3, 0.755, 1, 0, 'flap');
      hinge(O, 16.5, 21.7, 0.755, 1, 0, 'flap');
      for (const [p, a, b, c, d] of [
        [I, 3.9, 6.3, 0.62, 0.735],
        [I, 6.45, 8.9, 0.61, 0.735],
        [I, 13.6, 14.9, 0.6, 0.745],
        [I, 15.02, 16.3, 0.6, 0.745],
        [O, 16.5, 18.9, 0.59, 0.745],
        [O, 19.05, 21.5, 0.58, 0.745],
      ])
        hinge(p, a, b, c, d, 0, 'spoil');
      hinge(O, 22.4, 30.4, 0.77, 1, 0, 'ail');
      hinge(I, 11.65, 13.35, 0.76, 1, 0, 'ail');
      for (const [p, a, b] of [
        [I, 4.8, 10.3],
        [I, 12.8, 16.2],
        [O, 16.6, 20.2],
        [O, 21.9, 30.8],
      ]) {
        const g = new THREE.Group(),
          xm = (a + b) / 2,
          g1 = surf(
            Array.from({ length: 6 }, (_, i) => {
              const x = mix(a, b, i / 5);
              return { x, z: lin(x, 1) - 0.12, c: lin(x, 2) * 0.13, y: wy(x), t: 0.55 };
            }),
            k,
          );
        add(g, g1, M.wingS);
        g.add(Jx.track(k, a, b));
        p.add(g);
        (Jet.anim.slat ??= []).push(g);
      }
      for (const x of [6.1, 8.9, 14.2, 17.7]) {
        add(x < 16.4 ? I : O, Jx.canoe(k, x, 0), M.wingS);
        const g = Jet.anim.flap.at(x < 11.5 ? -3 : x < 16.4 ? -2 : -1);
        add(g, Jx.canoe(k, x, 1, g.position), M.canoe);
      }
      /* tail */
      add(
        P['st' + s],
        wicks(surf(
          rows(
            [
              [0.6, -6.8 + 33.6 - 0.4, 8.6],
              [2, 27.4, 7.8],
              [11, 34.6, 2.7],
            ],
            0,
            [2.1, 2.13, 3.5, 4.8, 6.08, 6.1, 6.13, 6.15, 7.4, 8.6, 9.6, 10.7, 10.73],
          ).map((q) => ({ x: q[0], z: q[1], c: q[2], y: 1.95 + q[0] * 0.133, t: 0.1 })),
          k,
          0,
          1,
          XH,
        ), [3, 4, 5, 7, 8, 9, 10].map((x) => [k * x, 1.95 + x * 0.133, 27.4 + (x - 2) * 0.8 + 7.8 - (x - 2) * 0.567])),
        M.wingS,
      );
      const e = new THREE.Group();
      e.position.set(k * 2.2, 2.24, 33);
      P['st' + s].add(e);
    }
    add(
      P.fin,
      (() => {
        const g = wicks(surf(
          rows(
            [
              /* the fillet in front of it runs into the crown */
              [2.9, 19.4, 14.94],
              [3.45, 20.6, 13.97],
              [3.62, 21.65, 12.99],
              [3.85, 22.6, 12.13],
              [4.2, 23.5, 11.36],
              [13.9, 34.95, 3.92],
            ],
            0,
            [4.36, 4.39, 6, 7.4, 8.58, 8.6, 8.63, 8.65, 10, 11.6, 13.08, 13.11, 13.5],
          ).map((q) => ({ x: 0, y: q[0], z: q[1], c: q[2], t: 0.1, v: 1 })),
          1,
          0,
          1,
          XH,
        ), [5.5, 6.5, 7.5, 9.5, 10.5, 11.5, 12.5].map((y) => [0, y, 23.5 + (y - 4.2) * 1.18 + 11.36 - (y - 4.2) * 0.767]));
        const p = g.attributes.position,
          u = g.attributes.uv;
        for (let i = 0; i < p.count; i++)
          u.setXY(i, clamp((p.getZ(i) - 22) / 16.5, 0, 1), clamp((p.getY(i) - 3) / 10.9, 0, 1));
        return g;
      })(),
      M.fin,
    );
    M.fin.side = THREE.DoubleSide;
    /* engines */
    Jet.eng = [];
    /* the pods as they are: 2.78 m wide, a short fan cowl, a long bare core behind it. Every part of them goes through the same measure */
    const zc = (z) => (z < 1.75 ? -2.9 + (z + 2.9) * 0.78 : z < 3.05 ? 0.727 + (z - 1.75) * 1.7 : 2.937 + (z - 3.05) * 0.86);
    Jet.podZ = zc;
    Jet.pod = (g, z0 = 0) => {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * 0.93, a.getY(i) * 0.93, zc(a.getZ(i) + z0) - z0);
      a.needsUpdate = !0;
      return g;
    };
    [[-21.2], [-11.9], [11.9], [21.2]].forEach(([x], i) => {
      const ax = Math.abs(x),
        inr = ax < 16,
        z = lin(ax, 1) - 1.75,
        y = wy(ax) - (inr ? 1.95 : 1.88),
        p = part('e' + (i + 1), [x, y, z]);
      p.userData.fx = ax;
      const L = (pr, m) =>
        add(
          p,
          Jet.pod(
            new THREE.LatheGeometry(
              pr.map((a) => new THREE.Vector2(a[0], a[1])),
              64,
            ).rotateX(Math.PI / 2),
          ),
          m,
          x,
          y,
          z,
        );
      L(
        [
          [1.335, -2.86],
          [1.42, -2.55],
          [1.485, -1.7],
          [1.49, -0.6],
          [1.42, 0.5],
          [1.22, 1.75],
          [1.18, 1.75],
          [1.2, 0.6],
        ],
        M.nac,
      );
      L(
        [
          [1.18, -2.35],
          [1.2, -2.72],
          [1.255, -2.9],
          [1.335, -2.86],
          [1.385, -2.68],
          [1.42, -2.55],
        ],
        M.chrome,
      );
      L(
        [
          [1.2, 0.7],
          [1.16, -1],
          [1.17, -1.9],
          [1.18, -2.35],
        ],
        M.dark,
      );
      L(
        [
          [1.0, 0.4],
          [0.93, 1.6],
          [0.72, 2.75],
          [0.6, 3.05],
        ],
        M.hot,
      );
      L(
        [
          [0.6, 3.05],
          [0.55, 2.7],
          [0.42, 2.6],
        ],
        M.dark,
      );
      L(
        [
          [0.42, 2.5],
          [0.36, 3.1],
          [0.18, 3.8],
          [0.02, 4.1],
        ],
        M.hot,
      );
      const f = new THREE.Group();
      f.position.set(x, y, z + zc(-1.95));
      f.scale.set(0.93, 0.93, 0.93);
      p.add(f);
      Jx.engine(p, f, x, y, z, i);
      const top = wy(ax),
        zl = lin(ax, 1);
      const v = [
          [z - 1.75, y + 1.31],
          [z + 0.4, y + 1.24],
          [z + 2.7, y + 0.72],
          [zl + 5.4, top - 0.25],
          [zl + 1.2, top - 0.05],
          [zl - 0.25, top + 0.05],
        ],
        sh = new THREE.Shape(v.map((a) => new THREE.Vector2(a[0], a[1]))),
        py = new THREE.ExtrudeGeometry(sh, {
          depth: 0.42,
          bevelEnabled: !0,
          bevelSize: 0.05,
          bevelThickness: 0.08,
          bevelSegments: 2,
        }).rotateY(-Math.PI / 2);
      add(p, py, M.nac, x + 0.21, 0, 0);
      Jet.eng.push({ p, f, x, y, z, n1: 0.25, fire: 0, on: !0, out: !1 });
    });
    Gr.make(P);
    Jx.make(P);
    /* lamps */
    Jet.lamps = [
      [-31.95, 1.35, 16.3, '#ff2a1a', 0],
      [31.95, 1.35, 16.3, '#21ff70', 0],
      [0, 2.6, 37.5, '#ffffff', 0],
      [-32, 1.4, 16.5, '#ffffff', 2],
      [32, 1.4, 16.5, '#ffffff', 2],
      [0, 4.62, -8, '#ff2a1a', 1],
      [0, -3.86, 2, '#ff2a1a', 1],
      [-4.2, -1.7, -9.6, '#fff4dc', 3],
      [4.2, -1.7, -9.6, '#fff4dc', 3],
      [0, -3.85, -25.8, '#fff4dc', 3],
    ];
    return root;
  };
  /* what is left standing where a wing has gone: torn skin, two spars, stringers, pipes and wires. o: outside the inner engine, i: at the body */
  Jet.mkStumps = () => {
    const { lin, wy, wt, foil } = Jet.lib,
      m0 = patch(
        new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }),
        !0,
      ),
      sk = COL('#b9bfc3'),
      al = COL('#8f9698'),
      pr = COL('#7d8656'),
      dk = COL('#0e1113'),
      so = COL('#23211f'),
      wire = ['#d8d4c8', '#7a3a24', '#c9a23a', '#2f5c8a'].map(COL);
    Jet.stumps = {};
    for (const [n, x0, k, len] of [
      ['oL', 16.5, -1, 1],
      ['oR', 16.5, 1, 1],
      ['iL', 3.76, -1, 1.5],
      ['iR', 3.76, 1, 1.5],
    ]) {
      const m = new Wr.Mesh2(),
        R = RNG(n.charCodeAt(0) * 7 + k + 9),
        c = lin(x0, 2),
        at = (x, u, up) => {
          const h =
            foil(clamp(u, 0.002, 1), wt(x0)) * c * (up ? 1 : -0.82) +
            Math.sin(u * Math.PI) * c * 0.012 -
            (u - 0.25) * c * Math.tan(mix(2.5, -1.5, x0 / 32) * DEG);
          return [k * x, wy(x) + h, lin(x, 1) + u * c];
        },
        N = 26,
        /* at the body the hollow ends at the fairing */ bk = n[0] === 'i' ? 0.06 : 0.35;
      for (let i = 0; i < N; i++) {
        const u0 = i / N,
          u1 = (i + 1) / N;
        /* dark inside */ m.quad(
          at(x0 - bk, u0, 1),
          at(x0 - bk, u1, 1),
          at(x0 - bk, u1, 0),
          at(x0 - bk, u0, 0),
          bk < 0.1 ? COL(['#5a643c', '#4d5633', '#657046'][i % 3]) : dk,
        );
        for (const up of [1, 0]) {
          /* strips of skin, bent up or down, some short, some long */
          for (let j = 0; j < 2; j++) {
            const a = mix(u0, u1, j / 2),
              b = mix(u0, u1, (j + 1) / 2),
              l = len * (0.12 + R() * R() * 1.5),
              cu = (R() - 0.35) * l * 0.8 * (up ? 1 : -1),
              A = at(x0 - 0.05, a, up),
              B = at(x0 - 0.05, b, up),
              C = at(x0 + l, mix(a, b, 0.55 + R() * 0.5), up),
              D = at(x0 + l * (0.5 + R() * 0.5), mix(a, b, R() * 0.45), up);
            C[1] += cu;
            D[1] += cu * 0.7;
            m.quad(A, B, C, D, R() < 0.24 ? so : R() < 0.6 ? sk : R() < 0.75 ? pr : al);
          }
        }
      }
      /* spars: webs torn into tongues of different length, with their stiffeners and the flanges above and below */
      for (const u of [0.13, 0.36, 0.61]) {
        const n = 7,
          X = (x, t, d = 0) => {
            const a = at(x, u, 1),
              b = at(x, u, 0);
            return [a[0], mix(b[1], a[1], t), a[2] + d];
          };
        for (let q = 0; q < n; q++) {
          const l = len * (0.12 + R() * R() * 0.95),
            b = (R() - 0.5) * 0.55 * l,
            l2 = l * (0.55 + R() * 0.4),
            c0 = R() < 0.6 ? pr : R() < 0.5 ? al : COL('#6d7549'),
            A = X(x0 - 0.2, q / n),
            B = X(x0 - 0.2, (q + 1) / n),
            C = X(x0 + l * 0.5, (q + 0.96) / n, b * 0.25),
            D = X(x0 + l * 0.5, (q + 0.04) / n, b * 0.25);
          m.quad(A, B, C, D, c0);
          m.quad(D, C, X(x0 + l, (q + 0.7) / n, b), X(x0 + l2, (q + 0.2) / n, b * 0.8), c0);
        }
        for (const t of [0.03, 0.97]) {
          const l = len * (0.35 + R() * 0.8),
            p = X(x0 + l * 0.4, t);
          m.box(p[0], p[1], p[2], l, 0.05, 0.16, al, 0);
        }
      }
      for (let i = 0; i < 22; i++) {
        const u = 0.06 + R() * 0.75,
          q = at(x0, u, R() < 0.5),
          l = len * (0.3 + R() * 1.4);
        m.box(q[0] + k * l * 0.45, q[1] * 1 - 0.06, q[2], l, 0.05, 0.07, R() < 0.5 ? al : pr);
      }
      for (let i = 0; i < 26; i++) {
        const u = 0.08 + R() * 0.6;
        let q = at(x0 - 0.1, u, 1),
          dy = (R() - 0.7) * 0.12,
          dz = (R() - 0.3) * 0.2;
        q[1] -= R() * 0.5;
        const w = 0.012 + R() * 0.022,
          cl = wire[(R() * 4) | 0],
          L = (len * (0.5 + R() * 1.6)) / 6;
        for (let j = 0; j < 6; j++) {
          const e = [q[0] + k * L, q[1] + dy, q[2] + dz];
          m.quad([q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [e[0], e[1] + w, e[2]], [e[0], e[1] - w, e[2]], cl);
          m.quad([q[0], q[1], q[2] - w], [q[0], q[1], q[2] + w], [e[0], e[1], e[2] + w], [e[0], e[1], e[2] - w], cl);
          q = e;
          dy -= 0.03 * R();
          dz += 0.05 * R();
        }
      }
      const o = new THREE.Mesh(m.geo(), m0);
      o.visible = !1;
      o.castShadow = o.receiveShadow = !0;
      o.frustumCulled = !1;
      Jet.root.add(o);
      Jet.stumps[n] = o;
      o.add((o.userData.hang = Gi.stump(x0, k, len)));
      o.userData.hang.visible = !0;
    }
  };
  const AX = V3(0, 0, 1),
    qH = new THREE.Quaternion(),
    FT = { quaternion: new THREE.Quaternion(), position: V3() };
  Jet.pose = (s, dt) => {
    /* s: flap 0..1, gear 0..1 (1 down), spoil, ail, ele, rud, fx */
    Jet.U.uFx.value = s.fx;
    const fa = s.fa || 0;
    Jet.U.uFa.value = fa;
    const fy = (x) => (s.fx + Math.sign(x) * fa) * Math.pow(Math.max(Math.abs(x) - 3.2, 0) / 29, 2),
      sk = (g, a) =>
        g.userData.sh > 0.01 ? Math.sin(G.t * (31 + g.userData.i * 3.7) + g.userData.i * 2) * g.userData.sh * a : 0;
    for (const e of Jet.eng) {
      if (e.p.userData.on) {
        e.p.position.y = fy(e.x);
        /* the pods swing on their pylons */ e.p.position.x = clamp(
          (S.fxv || 0) * 0.006 * Math.sign(e.x) + (S.fav || 0) * 0.009,
          -0.12,
          0.12,
        );
      }
      if (e.srg > 0) {
        e.srg -= dt;
        e.n1 = Math.max(0.2, e.n1 - dt * 1.1 * (1 + Math.sin(G.t * 30)));
      }
      e.f.rotation.z += dt * (e.n1 * 62) * (e.p.userData.on ? 1 : 0);
    }
    const A = Jet.anim,
      /* the wing bends: every panel sits on the bent wing, tilted with it, or its ends would stand out above and below */
      seat = (g) => {
        const u = g.userData,
          a = fy(u.k * u.xa),
          b = fy(u.k * u.xb);
        u.tz = Math.atan((b - a) / (u.k * (u.xb - u.xa)));
        return (u.dy = (fy(u.k * u.x) * 2 + (a + b) * 0.5) / 3);
      },
      hq = (g, a) => g.quaternion.setFromAxisAngle(AX, g.userData.tz).multiply(qH.setFromAxisAngle(g.userData.ax, a));
    for (const g of A.flap) {
      const u = g.userData,
        /* on its rails: first out to the rear, then down; the slots open towards the end. The screws of the inner pair run a little behind */
        f = clamp(s.flap * 1.04 - (u.x < 12 ? 0.04 : 0) * (1 - s.flap), 0, 1),
        out = 1 - Math.pow(1 - f, 1.7),
        dn = f * (0.42 + 0.58 * f),
        air = f * clamp((S.V || 0) / 90, 0, 1.4);
      g.position
        .set(u.k * u.x, u.y + seat(g) - (out * 0.4 + dn * 0.6) * 0.05 * u.c, u.z)
        .addScaledVector(u.dn, -(out * 0.35 + dn * 0.65) * 0.12 * u.c);
      g.position.z = u.z + out * 0.12 * u.c;
      /* the air shakes them a little, each at its own beat */
      hq(g, dn * 0.66 + sk(g, 0.09) + Math.sin(G.t * (17 + u.i * 2.3) + u.i * 1.7) * 0.0035 * air);
      Jx.slots(u.el, dn, u.c, u.ax);
    }
    for (const g of A.spoil) {
      const u = g.userData,
        /* as the wheel is turned, so they rise, on the inner wing alone, and go down with it again: soft at both ends, never on their own */
        /* as on the real one: five panels of each wing help to roll and to slow down, up to 45 degrees; the one next to the body opens on the ground alone */
        gs = u.x < 6,
        want = gs ? (S.gnd ? s.spoil : 0) : clamp(s.spoil + Math.max(0, s.ail * u.k), 0, 1);
      u.q = (u.q || 0) + (want - (u.q || 0)) * (1 - Math.exp(-dt * (13 + (u.x % 3))));
      if (Math.abs(want - u.q) < 0.002) u.q = want;
      const q = u.q,
        e = q * q * (3 - 2 * q) + (s.spoil > 0.3 ? Math.sin(G.t * (23 + u.i * 3.1) + u.i * 2.2) * 0.006 * clamp((S.V || 0) / 130, 0, 1.5) : 0);
      g.position.y = u.y + seat(g);
      hq(g, -e * 0.785 - Math.abs(sk(g, 0.13)));
      {
        const c = Math.cos(u.tz),
          n = Math.sin(u.tz),
          x = u.k * u.x;
        /* the bay bends by itself, in its shader; only the foot of the ram has to be told */
        FT.quaternion.setFromAxisAngle(AX, u.tz);
        FT.position.set(x - x * c + u.y * n, u.y - x * n - u.y * c + u.dy, 0);
      }
      u.bay.visible = q > 0.01 || !g.visible;
      const on = q > 0.01 && g.visible && !g.userData.off;
      if (on) Jx.ramSet(g, FT);
      u.ram[0].visible = u.ram[1].visible = on;
    }
    for (const g of A.ail) {
      const u = g.userData;
      g.position.y = u.y + seat(g);
      hq(g, s.ail * u.k * -0.4 + s.flap * 0.12 + sk(g, 0.07));
    }
    {
      /* the tail: elevators up when he pulls or holds a turn, the rudder leading into it. They follow the hands, but never jump */
      const T = Dm.U.uTl.value,
        gt = clamp(((S.g || 1) - 1) * 0.11, -0.12, 0.2) * (S.gnd ? 0 : 1),
        e = clamp((s.ele || 0) * 0.27 + gt * 0.6, -0.26, 0.32),
        w = clamp((s.ail || 0) * 0.05, -0.05, 0.05),
        m = Math.max(dt, 0) * 1.7,
        to = (a, b) => a + clamp(b - a, -m, m);
      T.set(to(T.x, e - w), to(T.y, e + w), to(T.z, clamp((s.rud || 0) * 0.27, -0.27, 0.27)), 0);
    }
    for (const g of A.slat) {
      g.position.set(0, -Math.min(1, s.flap * 2.2) * 0.42, -Math.min(1, s.flap * 2.2) * 0.5);
    }
    Gr.pose(s, dt);
  };
  /* smallest and largest x, y, z of every 256 corners. Good for as long as nobody else has changed the corners */
  const round = (B, P, k, n) => {
      let x0 = 1e9,
        y0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        z1 = -1e9;
      for (let i = k * 768, e = Math.min(n * 3, i + 768); i < e; i += 3) {
        const x = P[i],
          y = P[i + 1],
          z = P[i + 2];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      const b = k * 6;
      B[b] = x0;
      B[b + 1] = y0;
      B[b + 2] = z0;
      B[b + 3] = x1;
      B[b + 4] = y1;
      B[b + 5] = z1;
    },
    boxes = (g, a) => {
      if (a.isInterleavedBufferAttribute || a.itemSize !== 3 || a.normalized || !(a.array instanceof Float32Array)) return null;
      let D = g.userData.dt;
      if (!D) D = g.userData.dt = { B: new Float64Array(Math.ceil(a.count / 256) * 6), v: -1 };
      if (D.v !== a.version) {
        for (let k = 0; k * 256 < a.count; k++) round(D.B, a.array, k, a.count);
        D.v = a.version;
      }
      return D.B;
    },
    /* after a dent: only the boxes it reached */
    box = (g, a, pt, ox, oy, oz, far) => {
      const D = g.userData.dt,
        B = D.B;
      for (let k = 0, b = 0; b < B.length; k++, b += 6)
        if (
          B[b] + ox - pt.x <= far &&
          B[b + 1] + oy - pt.y <= far &&
          B[b + 2] + oz - pt.z <= far &&
          B[b + 3] + ox - pt.x >= -far &&
          B[b + 4] + oy - pt.y >= -far &&
          B[b + 5] + oz - pt.z >= -far
        )
          round(B, a.array, k, a.count);
      D.v = a.version;
    };
  /* push the skin in around an impact and char it */
  Jet.dent = (pt, n, rad, dep, char = 0.8) => {
    const far = rad * (1 + 1e-9) + 1e-9;
    for (const k in Jet.parts) {
      const p = Jet.parts[k];
      if (!p.userData.on) continue;
      p.traverse((o) => {
        if (!o.isMesh || o.userData.fz || !o.geometry.attributes.color) return;
        const g = o.geometry,
          a = g.attributes.position,
          c = g.attributes.color,
          nm = g.attributes.normal;
        const ox = o.position.x + (o.parent === p ? 0 : o.parent.position.x),
          oy = o.position.y + (o.parent === p ? 0 : o.parent.position.y),
          oz = o.position.z + (o.parent === p ? 0 : o.parent.position.z);
        let h = !1;
        /* most of the aircraft is nowhere near */
        if (!g.boundingSphere) g.computeBoundingSphere();
        const bs = g.boundingSphere;
        if (Math.hypot(bs.center.x + ox - pt.x, bs.center.y + oy - pt.y, bs.center.z + oz - pt.z) > bs.radius + rad + 1) return;
        /* half a million corners, and a dent takes a few hundred: a box round every 256 of them tells where to look */
        const X0 = boxes(g, a),
          P0 = a.array;
        for (let i = 0; i < a.count; i++) {
          if (X0) {
            if (!(i & 255)) {
              const b = (i >> 8) * 6;
              if (
                X0[b] + ox - pt.x > far ||
                X0[b + 1] + oy - pt.y > far ||
                X0[b + 2] + oz - pt.z > far ||
                X0[b + 3] + ox - pt.x < -far ||
                X0[b + 4] + oy - pt.y < -far ||
                X0[b + 5] + oz - pt.z < -far
              ) {
                i += 255;
                continue;
              }
            }
            const u = P0[i * 3] + ox - pt.x,
              v = P0[i * 3 + 1] + oy - pt.y,
              w = P0[i * 3 + 2] + oz - pt.z;
            if (u * u + v * v + w * w > far * far) continue;
          }
          const x = a.getX(i) + ox - pt.x,
            y = a.getY(i) + oy - pt.y,
            z = a.getZ(i) + oz - pt.z,
            d = Math.sqrt(x * x + y * y + z * z);
          if (d > rad) continue;
          h = !0;
          const f = Math.pow(1 - d / rad, 1.4),
            r = hashI(a.getX(i) * 9, a.getY(i) * 9, a.getZ(i) * 9) - 0.5,
            q = dep * f * (1 + r * 1.1);
          a.setXYZ(
            i,
            a.getX(i) + n.x * q + r * dep * f * 0.5,
            a.getY(i) + n.y * q + r * dep * f * 0.4,
            a.getZ(i) + n.z * q,
          );
          const v = 1 - char * Math.min(1, f * 1.7) * (0.7 + r * 0.6);
          c.setXYZ(i, Math.min(c.getX(i), v), Math.min(c.getY(i), v * 0.97), Math.min(c.getZ(i), v * 0.94));
          /* only what was bent looks another way: the whole hull anew would cost a picture */
          if (nm) {
            const e = f * 0.9,
              X = nm.getX(i) + (hashI(i, 3, 1) - 0.5) * e,
              Y = nm.getY(i) + (hashI(i, 5, 2) - 0.5) * e,
              Z = nm.getZ(i) + (hashI(i, 7, 3) - 0.5) * e,
              l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
            nm.setXYZ(i, X / l, Y / l, Z / l);
          }
        }
        if (h) {
          a.needsUpdate = c.needsUpdate = !0;
          if (nm) nm.needsUpdate = !0;
          if (X0) box(g, a, pt, ox, oy, oz, far);
        }
      });
    }
  };
  Jet.save = () => {
    Jet.orig = [];
    Jet.root.traverse((o) => {
      if (o.isMesh && !o.userData.fz && o.geometry.attributes.color)
        Jet.orig.push([
          o.geometry,
          o.geometry.attributes.position.array.slice(),
          o.geometry.attributes.normal.array.slice(),
          boxes(o.geometry, o.geometry.attributes.position)?.slice(),
        ]);
    });
  };
  Jet.reset = () => {
    for (const [g, p, n, b] of Jet.orig) {
      g.attributes.position.array.set(p);
      g.attributes.normal.array.set(n);
      g.attributes.color.array.fill(1);
      for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = !0;
      if (b) {
        g.userData.dt.B.set(b);
        g.userData.dt.v = g.attributes.position.version;
      }
    }
    for (const k in Jet.parts) {
      const p = Jet.parts[k];
      Jet.root.add(p);
      p.position.set(0, 0, 0);
      p.quaternion.identity();
      p.visible = !0;
      p.userData.on = !0;
      p.userData.hp = 1;
      p.userData.ht = p.userData.first = 0;
      p.userData.tears?.forEach((t) => (t.visible = !1));
    }
    for (const q in Jet.stumps || {}) Jet.stumps[q].visible = !1;
    Jet.U.uClip.value.set(33, 33);
    for (const e of Jet.eng) {
      e.fire = 0;
      e.lo = 0;
      e.ch = 0;
      e.on = !0;
      e.out = !1;
    }
  };
  /* parked aircraft share the same shapes */
  Jet.park = (st, scene) => {
    const O = Jet.root;
    O.position.set(0, 0, 0);
    O.quaternion.identity();
    O.updateMatrixWorld(!0);
    const T = st.map((s) => new THREE.Matrix4().makeRotationY(-s[2] - Math.PI * 0).setPosition(s[0], GY + 5.35, s[1]));
    const l = [];
    O.traverse((o) => {
      if (!o.isMesh) return;
      let v = !0;
      o.traverseAncestors((a) => {
        if (!a.visible) v = !1;
      });
      if (v && o.visible) l.push(o);
    });
    for (const o of l) {
      const m = new THREE.InstancedMesh(o.geometry.clone(), o.material, T.length);
      T.forEach((t, i) => m.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(t, o.matrixWorld)));
      m.frustumCulled = !1;
      scene.add(m);
    }
    for (const s of st) {
      City.proxy(s[0], s[1], 60, 7, 8, s[2] - Math.PI / 2);
      City.proxy(s[0] - Math.sin(s[2]) * 3, s[1] + Math.cos(s[2]) * 3, 9, 50, 5, s[2] - Math.PI / 2);
    }
  };
}
