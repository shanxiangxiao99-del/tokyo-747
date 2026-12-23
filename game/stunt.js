/* The fun of flying it: near misses, tricks and chains, a boost that they fill, a race through the city,
   vapour ribbons off the wing tips, and a street that notices when a jumbo passes just overhead. */
const Sk = { bo: 0, bst: 0.6, n: 0, mul: 1, sum: 0, t: 0, tot: 0, best: 0, race: null };
{
  const tip = V3(),
    out = V3(),
    v1 = V3(),
    v2 = V3(),
    q1 = new THREE.Quaternion();
  let hurt = 0,
    pr = 0,
    near = null,
    both = 0,
    ra = 0,
    pa = 0,
    inv = 0,
    low = 0,
    und = 0,
    $b,
    lab,
    chn,
    bar,
    deck = null,
    zh = () => document.documentElement.lang !== 'en';
  const TX = {
    near: ['擦身而过', 'Near miss'],
    gap: ['穿过楼缝', 'Threaded the gap'],
    brg: ['钻桥', 'Under the bridge'],
    roll: ['桶滚', 'Barrel roll'],
    loop: ['筋斗', 'Loop'],
    inv: ['倒着飞', 'Inverted'],
    low: ['贴地飞行', 'Low pass'],
    gate: ['过门', 'Gate'],
  };
  Sk.reset = () => {
    Sk.bo = 0;
    Sk.bst = 0.6;
    Sk.mul = 1;
    Sk.sum = 0;
    Sk.t = 0;
    Sk.tot = 0;
    Sk.n = 0;
    near = null;
    ra = pa = inv = low = und = both = 0;
    for (const r of rib) r.n = 0;
    if ($b) {
      $b.hidden = !0;
      lab.textContent = chn.textContent = '';
    }
  };
  const give = (k, p, x = '') => {
    if (Sk.t > 0) Sk.mul = Math.min(10, Sk.mul + 1);
    else {
      Sk.mul = 1;
      Sk.sum = 0;
    }
    p = Math.round(p / 10) * 10;
    Sk.sum += p * Sk.mul;
    Sk.t = 6;
    Sk.n++;
    Sk.last = k;
    Sk.bst = Math.min(1, Sk.bst + 0.16 + p * 0.0004);
    lab.textContent = TX[k][zh() ? 0 : 1] + (x ? ' ' + x : '') + '  +' + p;
    lab.style.animation = 'none';
    void lab.offsetWidth;
    lab.style.animation = '';
    Snd.tick?.(Math.min(10, Sk.mul));
  };
  Sk.give = give;
  const bank = () => {
    if (!Sk.sum) return;
    Sk.tot += Sk.sum;
    const b = +G.load('tk-chain', 0) || 0;
    Sk.best = Math.max(b, Sk.sum);
    if (Sk.sum > b) G.save('tk-chain', Sk.sum);
    Sk.sum = 0;
    Sk.mul = 1;
  };
  Sk.rows = () => {
    bank();
    return Sk.tot ? [[zh() ? '特技分' : 'Stunts', Sk.tot.toLocaleString()]] : [];
  };
  /* how far a wall is from a wing tip, looking outward */
  const side = (s) => {
    tip
      .set(s * 31, 0.6, 6)
      .applyQuaternion(S.q)
      .add(S.pos);
    out.copy(S.R).multiplyScalar(s);
    for (let d = 1; d < 46; d += 5) {
      v1.copy(tip).addScaledVector(out, d);
      if (City.hit(v1.x, v1.y, v1.z)) return d;
    }
    return 99;
  };
  const decks = () => {
    deck = new Map();
    for (const W of City.ways || [])
      W.p.forEach((p, i) => {
        if (W.y[i] < 30) return;
        const k = ((p[0] / 40) | 0) * 4096 + ((p[1] / 40) | 0);
        (deck.get(k) || deck.set(k, []).get(k)).push([p[0], p[1], W.y[i]]);
      });
  };
  const under = () => {
    if (!deck) decks();
    const a = (S.pos.x / 40) | 0,
      b = (S.pos.z / 40) | 0;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const p of deck.get((a + i) * 4096 + b + j) || [])
          if (Math.hypot(p[0] - S.pos.x, p[1] - S.pos.z) < 26 && p[2] > S.pos.y + 5 && p[2] < S.pos.y + 80) return !0;
    return !1;
  };
  Sk.step = (dt, K, on, D) => {
    if (!$b) return;
    const V = S.V;
    $b.hidden = !on || !S.alive || !!S.bad;
    {
      /* touching something ends the chain */ let n = 0;
      for (const p in Jet.parts) if (!Jet.parts[p].userData.on) n++;
      if (n > hurt) {
        near = null;
        Sk.mul = 1;
      }
      hurt = n;
    }
    if (!on || !S.alive || S.bad) {
      Sk.bo = 0;
      ribbons(dt, !1);
      return;
    }
    /* boost: burns while shift is held, comes back slowly, faster with every trick */
    const go = S.gta && (K.e || K.Shift) && Sk.bst > 0.01 && !S.gnd ? 1 : 0;
    Sk.bo += (go - Sk.bo) * Math.min(1, dt * (go ? 5 : 2.5));
    if (go) {
      Sk.bst = Math.max(0, Sk.bst - dt * 0.17);
      S.thr = 1;
    } else Sk.bst = Math.min(1, Sk.bst + dt * 0.022);
    bar.style.transform = 'scaleX(' + Sk.bst.toFixed(3) + ')';
    bar.parentNode.classList.toggle('on', !!go);
    bar.parentNode.hidden = !S.gta;
    if (!S.gnd && V > 55) {
      pr -= dt;
      if (pr < 0) {
        pr = 0.06;
        const agl = D.ra;
        if (S.pos.y < 620) {
          const l = side(-1),
            r = side(1),
            m = Math.min(l, r);
          if (m < 30) {
            if (!near) near = { m: 99, t: 0, b: 0 };
            near.m = Math.min(near.m, m);
            near.t = 0;
            if (l < 46 && r < 46) near.b = 1;
            if (!near.w && m < 24) {
              near.w = 1;
              Snd.whoosh?.(clamp(1.25 - m / 40, 0.4, 1.1), l < r ? -0.7 : 0.7);
            }
          }
          if (under()) {
            if (!und) {
              und = 1;
              give('brg', 500);
              Snd.whoosh?.(1.1, 0);
            }
          } else und = 0;
        }
        if (near && (near.t += 0.06) > 0.3) {
          Sk.m = near.m;
          give(
            near.b ? 'gap' : 'near',
            (near.b ? 260 : 90) + ((30 - near.m) * 8 * V) / 120,
            Math.max(1, Math.round(near.m)) + (zh() ? ' 米' : ' m'),
          );
          near = null;
        }
        if (agl < 42 && V > 75 && S.vel.y > -14) {
          low += 0.06;
          if (low > 2) {
            low = 0;
            give('low', 120 + (42 - agl) * 3, Math.max(1, Math.round(agl)) + (zh() ? ' 米' : ' m'));
          }
        } else low = 0;
        if (S.U.y < -0.75) {
          inv += 0.06;
          if (inv > 2.2) {
            inv = 0;
            give('inv', 300);
          }
        } else inv = 0;
        if (agl < 95) street(agl);
      }
      const w = S.w;
      if (Math.abs(w.z) > 0.14) ra += w.z * dt;
      else ra *= Math.exp(-dt * 3);
      if (Math.abs(ra) > 5.9) {
        ra = 0;
        give('roll', 400);
      }
      if (Math.abs(w.x) > 0.06) pa += w.x * dt;
      else pa *= Math.exp(-dt * 2);
      if (Math.abs(pa) > 5.7) {
        pa = 0;
        give('loop', 600);
      }
    }
    if (Sk.t > 0 && (Sk.t -= dt) <= 0) bank();
    chn.textContent = Sk.sum ? Sk.sum.toLocaleString() + (Sk.mul > 1 ? '  ×' + Sk.mul : '') : '';
    if (!Sk.sum && Sk.t <= 0) lab.textContent = '';
    ribbons(dt, !0);
    race(dt, D);
  };
  /* ---------- the street below a low pass ---------- */
  let lf = 0;
  const street = (agl) => {
    const p = S.pos,
      k = 1 - agl / 95,
      wet = City.ground(p.x, p.z) < 1;
    if (wet) {
      if (agl < 30)
        for (let i = 0; i < 3; i++) {
          const s = (Math.random() - 0.5) * 50;
          v1.set(s, -3, 8 + Math.random() * 20)
            .applyQuaternion(S.q)
            .add(p);
          Fx.emit({
            p: V3(v1.x, 0.5, v1.z),
            v: V3(
              S.vel.x * 0.12 + (Math.random() - 0.5) * 9,
              3 + Math.random() * 7,
              S.vel.z * 0.12 + (Math.random() - 0.5) * 9,
            ),
            s: 1.6,
            gs: 7,
            type: 0,
            life: 1.6 + Math.random(),
            a: 0.38,
            c: [0.85, 0.9, 0.93],
            drag: 0.8,
            buoy: -7,
          });
        }
      return;
    }
    for (const c of Rf.cars) {
      if (c[4] > G.t) continue;
      const d = Math.hypot(c[0] - p.x, c[1] - p.z);
      if (d < 55 + 60 * k && Math.random() < 0.05 * k) {
        c[4] = G.t + 6 + Math.random() * 7;
        c[5] = 0;
      }
    }
    if ((lf -= 0.06) < 0 && agl < 70) {
      lf = 0.12;
      for (const t of Str.near?.() || []) {
        const dx = t[0] - p.x,
          dz = t[1] - p.z;
        if (dx * dx + dz * dz > 2400 || Math.random() < 0.6) continue;
        for (let i = 0; i < 4; i++)
          Sh.add(
            'leaf',
            {
              x: t[0] + (Math.random() - 0.5) * t[3] * 2,
              y: GY + t[2] * (0.5 + Math.random() * 0.5),
              z: t[1] + (Math.random() - 0.5) * t[3] * 2,
            },
            {
              x: S.vel.x * 0.09 + (Math.random() - 0.5) * 6,
              y: 1 + Math.random() * 4,
              z: S.vel.z * 0.09 + (Math.random() - 0.5) * 6,
            },
            { s: 0.8, w: 12, c: LF[(Math.random() * 3) | 0] },
          );
      }
    }
  };
  const LF = ['#4b6a1f', '#5f7d2a', '#b5721c'].map(COL);
  let al = 0;
  /* car alarms: lamps by the traffic code, the noise here */
  Sk.alarm = (dt) => {
    if ((al -= dt) > 0) return;
    al = 0.42;
    let n = null,
      d = 140;
    const c = G.cam.position;
    for (const q of Rf.cars)
      if (q[4] > G.t) {
        const e = Math.hypot(q[0] - c.x, q[1] - c.z, c.y - GY);
        if (e < d) {
          d = e;
          n = q;
        }
      }
    if (n) {
      n[5] = (n[5] || 0) + 1;
      Snd.horn?.(clamp(0.16 * (1 - d / 140), 0, 0.13), n[3] * 120, n[5] & 1);
    }
  };
  /* ---------- ribbons ---------- */
  const N = 110,
    rib = [];
  let rm;
  const ribbons = (dt, on) => {
    if (!rm) return;
    let any = 0;
    rib.forEach((r, i) => {
      r.t -= dt;
      const act = on && !S.gnd && S.V > 70 && Jet.parts[i ? 'woR' : 'woL'].userData.on;
      if (act && r.t <= 0) {
        r.t = 0.028;
        tip
          .set(i ? 32.9 : -32.9, 2.3 + S.fx, 19)
          .applyQuaternion(S.q)
          .add(S.pos);
        r.h = (r.h + 1) % N;
        r.n = Math.min(N, r.n + 1);
        const o = r.h * 4;
        r.d[o] = tip.x;
        r.d[o + 1] = tip.y;
        r.d[o + 2] = tip.z;
        r.d[o + 3] = clamp((S.g - 1.18) * 0.62, 0, 0.62) + Sk.bo * 0.12;
        r.a[r.h] = 0;
      }
      for (let k = 0; k < r.n; k++) {
        const j = (r.h - k + N) % N;
        r.a[j] += dt;
      }
      while (r.n && r.a[(r.h - r.n + 1 + N) % N] > 3.1) r.n--;
      const P = r.g.attributes.position.array,
        A = r.g.attributes.aA.array;
      let vis = 0;
      for (let k = 0; k < N; k++) {
        const c = Math.min(k, Math.max(0, r.n - 1)),
          j = (r.h - c + N) % N,
          j2 = (r.h - Math.min(c + 1, Math.max(0, r.n - 1)) + N) % N,
          o = j * 4,
          p = j2 * 4,
          e = k * 2;
        let x = r.d[o],
          y = r.d[o + 1],
          z = r.d[o + 2];
        if (k === 0 && act) {
          tip
            .set(i ? 32.9 : -32.9, 2.3 + S.fx, 19)
            .applyQuaternion(S.q)
            .add(S.pos);
          x = tip.x;
          y = tip.y;
          z = tip.z;
        }
        const age = r.a[j],
          w = 0.12 + age * 0.55,
          al2 = r.n > 1 ? r.d[o + 3] * (1 - age / 3.1) * (1 - age / 3.1) : 0;
        if (al2 > 0.004) vis = 1;
        v1.set(x - r.d[p], y - r.d[p + 1], z - r.d[p + 2]);
        v2.set(G.cam.position.x - x, G.cam.position.y - y, G.cam.position.z - z);
        v1.cross(v2).normalize().multiplyScalar(w);
        for (const s of [0, 1]) {
          const b = (e + s) * 3,
            q = s ? 1 : -1;
          P[b] = x + v1.x * q;
          P[b + 1] = y + v1.y * q;
          P[b + 2] = z + v1.z * q;
          A[(e + s) * 2] = al2;
          A[(e + s) * 2 + 1] = q;
        }
      }
      r.m.visible = !!vis;
      if (vis) {
        r.g.attributes.position.needsUpdate = r.g.attributes.aA.needsUpdate = !0;
        any = 1;
      }
    });
    return any;
  };
  const mkRib = () => {
    rm = G.mat(
      City.shaders.VCOM +
        `attribute vec2 aA;varying vec2 vA;void main(){vA=aA;vP=position;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      City.shaders.VCOM +
        `varying vec2 vA;void main(){float e=1.-vA.y*vA.y;vec3 c=vec3(.8)/PI*(uAmb*1.4+uSide*1.2+uSunC*.42*sunVis(vP,vec3(0.,1.,0.)));gl_FragColor=vec4(aerial(c,uCam,vP),clamp(vA.x*e*(.75+.5*vn(vP.xz*.9+vP.y*.7)),0.,1.));}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide },
    );
    for (let i = 0; i < 2; i++) {
      const g = new THREE.BufferGeometry(),
        I = [];
      g.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage),
      );
      g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage));
      for (let k = 0; k < N - 1; k++) {
        const o = k * 2;
        I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
      g.setIndex(I);
      const m = new THREE.Mesh(g, rm);
      m.frustumCulled = !1;
      m.renderOrder = 8;
      m.visible = !1;
      G.scene.add(m);
      rib.push({ g, m, d: new Float32Array(N * 4), a: new Float32Array(N), h: 0, n: 0, t: 0 });
    }
  };
  /* ---------- the race: over the bay, under the bridge, between the towers and back along the river ---------- */
  const GT = [
    [1321, 88, 3024, -2.089],
    [1078, 118, 2532, -1.969],
    [897, 128, 2016, -1.776],
    [857, 108, 1468, -1.893],
    [566, 140, 1024, -2.283],
    [169, 104, 672, -2.271],
    [-116, 74, 214, -2.077],
    [-375, 44, -269, -2.111],
    [-680, 26, -727, -2.15],
    [-976, 97, -1189, -2.072],
    [-1206, 179, -1688, -1.968],
    [-1382, 261, -2207, -1.942],
    [-1603, 345, -2709, -2.028],
    [-1865, 310, -3189, -2.093],
    [-2150, 237, -3659, -2.077],
    [-2393, 194, -4141, -1.885],
    [-2484, 193, -4687, -1.581],
    [-2404, 201, -5239, -1.334],
    [-2225, 185, -5762, -1.305],
    [-2116, 113, -6301, -1.264],
    [-1900, 88, -6787, -0.82],
    [-1432, 168, -7034, -0.329],
    [-889, 143, -7132, -0.006],
    [-344, 157, -7040, 0.213],
    [190, 169, -6898, 0.132],
    [742, 192, -6896, 0.141],
    [1260, 203, -6747, 0.595],
    [1614, 113, -6306, 1.167],
    [1691, 129, -5739, 1.336],
    [1874, 87, -5220, 1.119],
    [2172, 86, -4748, 1.02],
    [2451, 95, -4279, 1.122],
    [2645, 145, -3767, 1.107],
    [2950, 168, -3283, 1.433],
    [2788, 138, -2741, 1.899],
    [2589, 181, -2222, 1.813],
    [2526, 102, -1679, 1.686],
  ];
  let rings, dots, gU;
  const RAD = 46;
  Sk.gates = GT;
  const mkRings = () => {
    const g = new THREE.TorusGeometry(1, 0.028, 10, 72);
    gU = { uK: { value: 0 }, uPu: { value: 0 } };
    const mt = (vs, k) =>
      G.mat(
        City.shaders.VCOM +
          `varying float vI;varying vec3 vL;void main(){vI=instanceColor.r;vL=position;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vP=p.xyz;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*p;}`,
        City.shaders.VCOM +
          `varying float vI;varying vec3 vL;uniform float uK,uPu;void main(){if(vI<.01)discard;float a=atan(vL.y,vL.x);vec3 c=vI>.75?mix(vec3(1.,.62,.08),vec3(1.,.88,.5),.5+.5*sin(a*10.-uT*7.)):vI>.45?vec3(1.,.2,.32):vec3(.16,.5,1.);float L=vI>.75?1.7+.5*uPu:vI>.45?.75:.34;gl_FragColor=vec4(c*L*uK,vI>.45?.96:.55);}`,
        { tr: !0, side: THREE.DoubleSide, u: gU },
      );
    rings = new THREE.InstancedMesh(g, mt(), GT.length);
    dots = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), mt(), 240);
    for (const m of [rings, dots]) {
      m.frustumCulled = !1;
      m.visible = !1;
      m.renderOrder = 9;
      m.setColorAt(0, COL('#fff'));
      G.scene.add(m);
    }
    const M = new THREE.Matrix4(),
      Y = V3(0, 1, 0),
      s = V3();
    GT.forEach((q, i) => {
      q1.setFromAxisAngle(Y, -q[3] + Math.PI / 2);
      M.compose(v1.set(q[0], q[1], q[2]), q1, s.set(RAD, i === 8 ? 21 : RAD, RAD));
      rings.setMatrixAt(i, M);
    });
    rings.instanceMatrix.needsUpdate = !0;
    /* a string of small markers along the curve through the gates */ const cu = new THREE.CatmullRomCurve3(
        GT.map((q) => V3(q[0], q[1], q[2])),
        !1,
        'centripetal',
      ),
      n = GT.length - 1;
    Sk.dl = [];
    for (let i = 0; i < 240; i++) {
      const t = i / 239,
        p = cu.getPoint(t);
      Sk.dl.push(t * n);
      M.compose(p, q1.identity(), s.setScalar(1.1));
      dots.setMatrixAt(i, M);
    }
    dots.instanceMatrix.needsUpdate = !0;
  };
  const paint = () => {
    const R = Sk.race;
    const C = rings.instanceColor.array,
      E = dots.instanceColor.array;
    for (let i = 0; i < GT.length; i++)
      C[i * 3] = i < R.i ? 0 : i === R.i ? 1 : i === R.i + 1 ? 0.6 : i < R.i + 6 ? 0.3 : 0;
    for (let i = 0; i < 240; i++) {
      const t = Sk.dl[i];
      E[i * 3] = t < R.i - 1.2 || t > R.i + 3 || Math.abs(t - Math.round(t)) < 0.07 ? 0 : 0.3;
    }
    rings.instanceColor.needsUpdate = dots.instanceColor.needsUpdate = !0;
  };
  const fmt = (t) => ((t / 60) | 0) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);
  Sk.fmt = fmt;
  Sk.begin = () => {
    const q = GT[0],
      ux = Math.cos(q[3]),
      uz = Math.sin(q[3]);
    S.set(q[0] - ux * 1150, GY + 92, q[2] - uz * 1150, (Math.atan2(ux, -uz) / DEG + 360) % 360, 128, {
      thr: 1,
      gear: 0,
      pitch: 1.5,
    });
    Sk.race = { i: 0, t: 0, go: 0, miss: 0, px: null, sp: [], best: JSON.parse(G.load('tk-race', 'null') || 'null') };
    rings.visible = dots.visible = !0;
    paint();
  };
  /* once it has crashed they would only be in the way of the view */ Sk.hide = () => {
    if (rings) rings.visible = dots.visible = !1;
  };
  Sk.end = () => {
    Sk.race = null;
    if (rings) rings.visible = dots.visible = !1;
  };
  const race = (dt, D) => {
    const R = Sk.race;
    if (!R) return;
    gU.uK.value = (1 / G.expo) * 0.5;
    gU.uPu.value = Math.sin(G.t * 6);
    if (R.i >= GT.length) return;
    if (R.go) R.t += dt;
    const q = GT[R.i],
      ux = Math.cos(q[3]),
      uz = Math.sin(q[3]),
      dx = S.pos.x - q[0],
      dz = S.pos.z - q[2],
      a = dx * ux + dz * uz;
    Sk.mark = [
      q[0],
      q[1] + (R.i === 8 ? 24 : RAD + 4),
      q[2],
      (zh() ? '第 ' : 'Gate ') + (R.i + 1) + (zh() ? ' 门' : ''),
      Math.hypot(dx, dz),
    ];
    const l = -dx * uz + dz * ux,
      h = S.pos.y - q[1];
    if (a >= 0 && R.a < 0 && Math.hypot(l, h) < 900) {
      const ok = Math.hypot(l, h) < (R.i === 8 ? 52 : RAD + 14);
      if (!R.go) R.go = 1;
      if (ok) {
        give('gate', 60);
        Snd.chime2?.(R.i);
      } else {
        R.t += 5;
        R.miss++;
        Sk.toast?.(zh() ? '漏了一个门，加 5 秒' : 'Missed a gate, +5 s');
      }
      R.sp.push(R.t);
      R.i++;
      R.a = -1;
      paint();
      if (R.i === GT.length) Sk.finish?.();
    } else R.a = a;
    /* turned round or far past it: carry on with the next */
  };
  Sk.task = () => {
    const R = Sk.race;
    if (!R) return '';
    const b = R.best?.sp?.[R.i - 1],
      z = zh();
    let s =
      (z ? '第 ' : 'Gate ') + Math.min(R.i + 1, GT.length) + ' / ' + GT.length + (z ? ' 门' : '') + '　' + fmt(R.t);
    if (b !== undefined && R.i) {
      const d = R.sp[R.i - 1] - b;
      s +=
        '　' +
        (d <= 0 ? (z ? '领先 ' : 'ahead ') : z ? '落后 ' : 'behind ') +
        Math.abs(d).toFixed(1) +
        (z ? ' 秒' : ' s');
    }
    if (!R.go)
      s = z ? '穿过第一个金色圆环开始计时，按住 E 加力' : 'Fly through the first golden ring to start. Hold E to boost';
    return s;
  };
  Sk.medal = (t) => (t < 148 ? 0 : t < 166 ? 1 : t < 190 ? 2 : 3);
  Sk.init = () => {
    $b = document.createElement('div');
    $b.id = 'sk';
    $b.hidden = !0;
    $b.innerHTML = '<b></b><span></span><i><u></u></i>';
    document.body.append($b);
    [lab, chn, bar] = [$b.children[0], $b.children[1], $b.querySelector('u')];
    mkRib();
    mkRings();
  };
}
