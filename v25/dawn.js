/* Dawn Base: the airfield of the two that come up to look at you. An island of its own in the bay, one runway pointing at the city, shelters under
   concrete, two of them with the doors open all day. When they are sent they really start here: out of the shelter, onto the runway, up on two flames.
   Our own design; names, numbers and badges belong to nobody. a runs along runway 32, b to the right of it. */
const Db = { P: [], on: 0 };
{
  const P2 = Math.PI / 2,
    QRA = [-1130, -1062],
    HAS = [
      [560, 300, 0], [640, 300, 1], [720, 300, 0], [800, 300, 1], [880, 300, 0], [960, 300, 1],
      [600, 470, 1], [680, 470, 0], [760, 470, 1], [840, 470, 0], [920, 470, 1],
    ],
    RING = [
      [-1560, -150], [-1500, -210], [-620, -230], [-520, -330], [-180, -340], [-60, -230], [1500, -210], [1580, -140], [1580, 210], [1480, 560], [1180, 640], [520, 640], [380, 560], [-620, 560], [-760, 470], [-980, 440], [-1500, 390], [-1580, 250],
    ];
  /* a shelter: a vault of thick concrete, two leaves of steel before it. The door looks along -a, its middle is the origin */
  const shelter = (K, i, open) => {
    const { box, bar, grp, soft, lt } = K,
      W = 25,
      H = 9.6,
      L = 40,
      n = 9,
      R = (t) => [(-W / 2) * Math.cos(t * Math.PI), 0.2 + H * Math.pow(Math.sin(t * Math.PI), 0.78)];
    grp('h' + (20 + i));
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < n; j++) {
        const p = R(j / n),
          q = R((j + 1) / n),
          a = ((k + 0.5) * L) / 5;
        if (j === 0 || j === n - 1) box(a, ((p[0] + q[0]) / 2) * 1.02, L / 5 - 0.12, 1.2, Math.max(p[1], q[1]) + 0.35, (j + k) % 3 ? '#8f8d83' : '#86857b', 0, 2);
        else bar(a, p[0], p[1], a, q[0], q[1], L / 5 - 0.12, (j + k) % 3 ? '#8f8d83' : '#86857b', 2, 1.1);
      }
    /* moss-green paint in broad strokes, as somebody thought would hide it */
    for (let k = 0; k < 4; k++) {
      const j = 2 + ((i * 3 + k * 2) % 5),
        p = R(j / n),
        q = R((j + 1) / n);
      bar(5 + k * 10, p[0] * 1.045, p[1] + 0.62, 5 + k * 10, q[0] * 1.045, q[1] + 0.62, 6, '#5d6650', 0, 0.1);
    }
    for (let j = 0; j < 6; j++) box(L, -W / 2 + ((j + 0.5) * W) / 6, 1, W / 6, j === 0 || j === 5 ? 5.2 : 8.4, '#87857a', 0, 2);
    box(L + 3, 0, 5, 7, 5, '#7c7b72', 0, 2);
    for (const e of [-1, 1]) {
      box(-1.1, e * (open ? W * 0.76 : W * 0.25), 0.8, W * 0.5, 8.6, i % 2 ? '#6f766c' : '#747a70', 0, 9);
      box(-1.1, e * W * 0.75, 0.5, W * 0.52, 0.5, '#5c625b', 8.7, 5);
      box(-1.7, e * (open ? W * 0.76 : W * 0.25), 0.2, 1.8, 1.8, '#d8d4c4', 4.6, 0);
    }
    for (let k = 0; k < 4; k++) box(6 + k * 9, 0, 1.2, 5, 0.25, '#fff2dc', 8.6, 4);
    lt(-2, 0, 9.4, open ? '#ffe2b4' : '#ffb27a', 9, 1.1, 9);
    soft(L / 2, 0, L, W * 0.86, H * 0.9);
  };
  /* four tubes on a truck, looking up */
  const battery = (K, i) => {
    const { box, bar, grp, soft } = K;
    grp('c' + i);
    box(0, 0, 11, 2.9, 1.1, '#59604e', 0.9, 0);
    box(4.6, 0, 2.6, 2.8, 2, '#616855', 1.6, 0);
    for (const x of [-4, -2, 1.4, 4.2]) for (const e of [-1.2, 1.2]) box(x, e, 1.2, 0.5, 1.2, '#17191b', 0, 5);
    for (const e of [-1, 1]) for (const y of [0, 1]) bar(-3.6 + y * -0.7, e * 0.75, 2.2 + y * 1.25, 1.2 + y * -0.7, e * 0.75, 7.4 + y * 1.25, 1.15, y ? '#6a715b' : '#646b56', 0, 1.15);
    for (const e of [-2.6, 2.6]) box(-1, e, 0.4, 2.2, 0.3, '#4c5244', 0.2, 5);
    soft(0, 0, 9, 3, 7);
  };
  const dome = (K, i, r, y) => {
    const { bar, box, grp } = K;
    grp('t' + (60 + i));
    const N = 12,
      M = 5,
      p = (j, k) => {
        const e = (k / M) * Math.PI * 0.62 - 0.38,
          t = (j / N) * TAU;
        return [Math.cos(t) * Math.cos(e) * r, Math.sin(t) * Math.cos(e) * r, y + r * 0.4 + Math.sin(e) * r];
      };
    for (let k = 0; k < M; k++)
      for (let j = 0; j < N; j++) {
        const a = p(j + 0.5, k),
          b = p(j + 0.5, k + 1),
          w = 2 * Math.sin(Math.PI / N) * r * Math.max(Math.cos(((k + 0.4) / M) * Math.PI * 0.62 - 0.38), 0.12) * 1.03;
        if (k < 2) {
          const t = ((j + 0.5) / N) * TAU,
            q = (Math.hypot(a[0], a[1]) + Math.hypot(b[0], b[1])) / 2;
          box(Math.cos(t) * q, Math.sin(t) * q, 0.3, 2 * Math.sin(Math.PI / N) * r * 1.03, b[2] - a[2] + 0.05, (j + k) % 2 ? '#e9ebe8' : '#e1e4e1', a[2], 0, t);
        } else bar(a[0], a[1], a[2], b[0], b[1], b[2], w, (j + k) % 2 ? '#e9ebe8' : '#e1e4e1', 0, 0.3);
      }
  };
  Ax.plan({
    code: 'DWN',
    name: 'Dawn Base',
    word: 'DAWN',
    mil: 1,
    seed: 41,
    o: [7300, 8200],
    h: 320,
    hd: 75,
    runways: [{ n: '32', m: '14', a: [-1350, 0], b: [1350, 0], W: 46, app: [10, 10], gs: -90, wall: 0 }],
    use: { arr: [0, 0], dep: [0, 0] },
    occ: {},
    flights: 0,
    glow: [
      [-420, 420, 200, 480],
      [500, 1020, 240, 560],
    ],
    core: [-1300, 1100, 150, 600],
    dark: (a, b) => (a > 480 && a < 1020 && b > 230 && b < 540) || (a > -430 && a < 430 && b > 200 && b < 400),
    guests: [],
    draw(K) {
      const { tw, tl, ent, ret, ap, rd, pt, lamp, mast, wearOf, thing, sign, pool, palm, disc } = K;
      tw('A', [
        [-1332, 175],
        [1332, 175],
      ]);
      ent('A1', 0, 18, 175, 0);
      ent('A2', 0, 420, 175, 0);
      ent('A8', 0, 2682, 175, 1);
      ret('A4', 0, 1300, 1, 175);
      ret('A5', 0, 1500, -1, 175);
      /* the main apron, before three hangars */
      ap(-420, 420, 188, 372);
      tl('B', [
        [-380, 262],
        [380, 262],
      ]);
      for (const a of [-380, 0, 380])
        tl('B', [
          [a, 175],
          [a, 262],
        ]);
      /* the loop between the shelters */
      tw('S', [[500, 175], [500, 385], [1010, 385], [1010, 175]], { R: 45 });
      for (const [a, b] of HAS) {
        ap(a - 13, a + 13, b === 300 ? 320 : 400, b === 300 ? 372 : 452);
      }
      /* those two who sit there with their boots on */
      for (const a of QRA) {
        ap(a - 13, a + 13, 188, 262);
        tl('Q', [
          [a, 175],
          [a, 250],
        ]);
      }
      /* roads, the parade ground, car park */
      rd([[-1200, 330], [-700, 330], [-560, 520], [330, 520], [440, 600], [1100, 600], [1250, 470], [1250, 250]], 40, 5, [2, 2]);
      pt(-330, 330, 486, 508, [2]);
      pt(-760, -470, 250, 330, [2]);
      K.lot(-740, -500, 340, 420);
      for (let a = -1150; a < -650; a += 60) lamp(a, 322, 9, P2, 1);
      for (let a = -540; a < 330; a += 60) lamp(a, 512, 9, -P2, 1);
      for (const a of [-410, -140, 140, 410]) mast(a, 366, 24, 24, 0, -1, 80, 1);
      wearOf([
        [
          [-1332, 175],
          [1332, 175],
        ],
      ]);
      /* round pads for the launchers */
      for (const [a, b] of [[-440, -285], [-350, -300], [-260, -285], [1330, 330], [1400, 260]]) disc(a, b, 13, 2);
      for (let i = 0; i < 5; i++) thing('fuel', -300 + i * 14, 356, P2, '#59604e');
      for (let i = 0; i < 6; i++) thing(i % 2 ? 'van' : 'tug', 150 + i * 11, 358, P2, '#5f6653');
      for (const a of QRA) thing('tug', a + 17, 236, P2, '#5f6653');
      thing('fire', 40, 352, -P2);
      thing('fire', 50, 352, -P2);
      sign('DAWN BASE', 0, 371, 0, -1, 4, 9, 21);
      sign('ALERT', -1096, 262, 0, -1, 1.6, 4, 11.4);
      void pool;
      void palm;
    },
    land(K, d, m, N) {
      const r = [];
      for (const [a, b] of RING) r.push(...K.W(a, b));
      K.A.rings = [[r]];
      d.airport.push([r]);
      d.land.push([r]);
      Ax.fill(r, m, N, 3);
    },
    halls(K) {
      const { add, seed } = K,
        WALL = () => seed([0.02, 0.3], 0, 0, [0.32, 1]),
        SHED = () => seed([0.1, 0.25], 0, 0, [0.2, 1]);
      /* barracks, the mess, the staff building, stores */
      for (let i = 0; i < 5; i++) add(-700 + i * 62, 470, 48, 15, 13, WALL(), 3);
      for (let i = 0; i < 3; i++) add(-250 + i * 120, 550, 84, 16, 16, WALL(), 3);
      add(-600, 290, 64, 30, 17, WALL(), 2);
      add(-600, 290, 26, 16, 4, WALL(), 7, 17);
      add(-880, 300, 50, 30, 8, SHED(), 6);
      add(-960, 380, 70, 34, 9, SHED(), 6);
      add(470, 560, 60, 40, 9, SHED(), 6);
      add(1130, 520, 80, 40, 10, SHED(), 6);
      add(1140, 440, 60, 30, 8, SHED(), 6);
      add(-1096, 330, 60, 18, 7.5, WALL(), 3);
    },
    *build(K) {
      const { box, grp, part, spin, hangar, tank, radar, cabin, shell, soft, lt } = K;
      [-265, 0, 265].forEach((a, i) => {
        spin(a, 384, P2, () => hangar(i, 124, { dp: 84, ht: 21, band: ['#39463b', '#2c3a48', '#5a3a2c'][i], wall: '#8d9488' }));
        part({ near: 8000 });
      });
      yield;
      HAS.forEach(([a, b, open], i) => {
        spin(a, b === 300 ? 318 : 454, b === 300 ? -P2 : P2, () => shelter(K, i, open));
        part({ near: 6000 });
      });
      yield;
      QRA.forEach((a, i) => {
        spin(a, 264, P2, () => shelter(K, 20 + i, 1));
        part({ near: 7000 });
      });
      yield;
      /* the tower: short, broad, green glass */
      spin(-470, 250, 0.5, () => {
        const H = 42;
        grp('tower');
        shell(4.2, H - 12, '#b9bbb0', '#a9ab9f', 0);
        cabin(H);
        box(0, 0, 26, 20, 7, '#a6a89c', 0, 7);
        lt(0, 0, H + 9, '#ff2a14', 5, 1.6, 1);
        soft(0, 0, 9, 9, H);
      });
      part({ near: 10000 });
      for (let i = 0; i < 4; i++) tank(i, 1330 + (i % 2) * 52, 440 + ((i / 2) | 0) * 52, 17, 11);
      radar(-1250, 320);
      spin(-350, -262, 0, () => dome(K, 0, 9, 7));
      grp('cc9');
      box(-350, -262, 13, 13, 7.4, '#9a9c90', 0, 7);
      spin(1420, 380, 0, () => dome(K, 1, 7, 5));
      grp('cc8');
      box(1420, 380, 10, 10, 5.4, '#9a9c90', 0, 7);
      part({ near: 8000 });
      yield;
      [[-440, -285, 0.3], [-350, -302, 0], [-260, -285, -0.3], [1330, 330, 1.2], [1400, 260, 1.7]].forEach(([a, b, t], i) => {
        spin(a, b, Math.PI * 0.5 + t, () => battery(K, i));
      });
      part({ near: 4000 });
    },
  });
  /* ================= those who live there ================= */
  const A = (Db.A = Ax.all.at(-1)),
    v = V3(),
    f = V3(),
    r = V3(),
    u = V3(0, 1, 0),
    M = new THREE.Matrix4();
  Db.at = (a, b) => A.W(a, b);
  Db.hd = 320 * DEG;
  /* a parked one: place, nose heading in the frame of the field (0 along the runway), canopy */
  const face = (q, h) => {
    const t = Db.hd + h;
    f.set(Math.sin(t), 0, -Math.cos(t));
    r.crossVectors(f, u);
    M.makeBasis(r, u, v.copy(f).negate());
    q.setFromRotationMatrix(M);
  };
  Db.face = face;
  /* how high the model stands on its wheels */
  Db.up = 1.98;
  const SPOTS = [
    [-300, 330, -P2, 0], [-240, 330, -P2, 1], [210, 330, -P2, 0], [640, 300, P2, 0], [800, 300, P2, 1], [600, 474, -P2, 0], [760, 474, -P2, 1], [QRA[0], 283, -P2, 1], [QRA[1], 283, -P2, 1],
  ];
  const make = () => {
    for (const [a, b, h, c] of SPOTS) {
      const w = A.W(a, b),
        s = { ac: Rp.make(), p: V3(w[0], GY + Db.up, w[1]), q: new THREE.Quaternion(), dead: 0, a, b, home: 0 };
      s.ac.ms = {};
      face(s.q, h);
      s.ac.g.position.copy(s.p);
      s.ac.g.quaternion.copy(s.q);
      s.ac.g.updateMatrixWorld();
      Rp.whole(s.ac);
      Rp.pose(s.ac, { gear: 1, canopy: c, open: 0.5, bay: a === 640 ? 1 : 0, look: 0 }, 0);
      G.scene.add(s.ac.g);
      Db.P.push(s);
    }
  };
  /* one of them is hit: by the big one falling on it, by a bomb, by a neighbour that goes up */
  Db.burst = (s, w) => {
    if (s.dead) return;
    s.dead = G.t || 1;
    s.ac.g.visible = false;
    Bl.pop?.(s.p, v.set(0, 3, 0), 1.6);
    Rx.blast?.(s.p, v.set(0, 2, 0), 11);
    Sh.skin?.(s.p, w || v.set(0, 5, 0), 24, 16, 0.6, { r: 4 });
    Sh.bits?.('rib', s.p, w || v, 12, 14, { r: 3 });
    Snd.at('boom', s.p, G.cam.position, 1, 0.9 + Math.random() * 0.3);
    for (const q of Db.P) if (q !== s && !q.dead && q.p.distanceTo(s.p) < 26) q.fuse = G.t + 0.35 + Math.random() * 0.8;
  };
  Db.blast = (p, R) => {
    for (const s of Db.P) if (!s.dead && !s.out && s.p.distanceTo(p) < R + 9) Db.burst(s);
  };
  Db.reset = () => {
    for (const s of Db.P) (s.dead = 0), (s.fuse = 0), (s.out = 0);
    Db.k = 0;
    Db.t = 0;
    Db.sam = 5;
    Db.n = 0;
    Db.hurt = 0;
  };
  /* what they say to somebody over their heads, and what they do about it when he has made everybody angry */
  const PADS = [[-440, -285, 0.3], [-350, -302, 0], [-260, -285, -0.3], [1330, 330, 1.2], [1400, 260, 1.7]];
  const say = (L, o) => !Fj.hero && Atc.talk?.(Array.isArray(L) ? L : [L], { pri: 6, wait: 10, ...o });
  const guard = (dt) => {
    const D = Db.near(),
      mood = Atc.mood || 'normal';
    if (!S.alive) {
      if (S.wreck && !Db.hurt && S.impact && Math.hypot(S.impact.pt.x - 7300, S.impact.pt.z - 8200) < 1900) {
        Db.hurt = 1;
        say(['dD2'], { pri: 9, delay: 2.5 });
        say(['dD3', 'dD4'], { pri: 5, delay: 9, wait: 20 });
      }
      return;
    }
    if (D > 6500 || S.gnd) return;
    if (D < 2700 && S.pos.y < 1500 && !Db.k) {
      Db.k = 1;
      Db.t = 0;
      if (mood === 'calm') say(Math.random() < 0.5 ? 'dC1' : 'dC2');
      else if (mood !== 'mad' && !Fj.on) say(['dC3', 'dC5', 'dC6'], { wait: 16 });
    }
    if (Db.k) Db.t += dt;
    if (Db.k === 1 && Db.t > 17 && D < 2400 && mood === 'normal') {
      Db.k = 2;
      say('dC4', { pri: 7 });
    }
    if (D < 1700 && S.pos.y < 320 && S.vel.y < -16 && Db.k !== 9) {
      Db.k = 9;
      say('dD1', { pri: 9 });
    }
    if (mood !== 'mad') return;
    /* the launchers: a quarter of a minute between two of them, never more than two on their way */
    Db.sam = (Db.sam ?? 5) - dt;
    if (D < 5200 && S.pos.y > 70) Ic.chirp = Math.max(Ic.chirp || 0, 0.6);
    if (Db.sam > 0 || D < 700 || S.pos.y < 70 || Rx.M.filter((m) => m.own === 'sam').length > 1) return;
    if (!Db.n) {
      Db.n = 1;
      Db.sam = 3.2;
      return say('dC7', { pri: 8 });
    }
    Db.n++;
    Db.sam = 12 + Math.random() * 7;
    let b = null,
      m = 1e9;
    for (const q of PADS) {
      const w = A.W(q[0], q[1]),
        d = Math.hypot(w[0] - S.pos.x, w[1] - S.pos.z) * (0.7 + Math.random() * 0.6);
      if (d < m) ((m = d), (b = q));
    }
    const w = A.W(b[0], b[1]),
      p = V3(w[0], GY + 8, w[1]),
      q = new THREE.Quaternion(),
      dir = V3(S.pos.x - p.x, 0, S.pos.z - p.z).normalize().multiplyScalar(0.62).setY(0.78);
    q.setFromUnitVectors(v.set(0, 0, -1), dir);
    const s = Rx.fire({ k: 0, p: p.addScaledVector(dir, 3), v: dir.clone().multiplyScalar(46), q, own: 'sam', tgt: Ic.me, hit: Ic.me.hit, burn: 8 });
    if (s) s.fall = 0.02;
    Bd.dust?.(p.x, GY + 1, p.z, 5, 12);
    Snd.at('boom', p, G.cam.position, 0.9, 1.2);
    say(Db.n === 2 ? ['dC8', 'dC9'] : Math.random() < 0.5 ? 'dC10' : 'dC8', { pri: 8 });
  };
  Db.step = (dt, playing) => {
    if (playing && dt > 0) guard(dt);
    const c = G.cam.position,
      D = Math.hypot(c.x - 7300, c.z - 8200);
    if (!Db.P.length) {
      if (D > 7000 || typeof Rp === 'undefined') return;
      make();
    }
    for (const s of Db.P) {
      if (s.fuse && G.t > s.fuse) (s.fuse = 0), Db.burst(s);
      const l = s.p.distanceTo(c),
        g = s.ac;
      g.g.visible = !s.dead && !s.out && l < 6500;
      g.near.visible = l < 260;
      g.far.visible = !g.near.visible;
      g.glass.visible = l < 900;
    }
    if (S.wreck && S.impact && dt > 0 && D < 9000) {
      for (const b of Wr.B)
        if (b.on && b.p.y < GY + 14 && b.v.lengthSq() > 90)
          for (const s of Db.P) if (!s.dead && !s.out && Math.hypot(b.p.x - s.p.x, b.p.z - s.p.z) < 13) Db.burst(s, b.v);
    }
  };

  /* ================= the scramble ================= */
  const WAY = (k) => [
    [QRA[k], 283], [QRA[k], 205], [QRA[k] - 26, 178], [-1290 + k * 26, 175], [-1324 + k * 18, 150], [-1328 + k * 60, k ? 13 : -9], [-1290 + k * 60, k ? 11 : -11], [1350, k ? 11 : -11],
  ];
  Db.near = () => Math.hypot(S.pos.x - 7300, S.pos.z - 8200);
  /* k: 0 the leader, 1 his wingman. fast: they are already on the runway */
  Db.start = (k, fast) => {
    const w = WAY(k),
      i = fast ? 6 : 0,
      p = A.W(...w[i]),
      s = Ic.born(k, p[0], GY + Db.up, p[1], v.set(1, 0, 1));
    s.roll = { w, i: i + 1, v: 0, t: fast ? k * -1.6 : k * -3.5, h: fast ? 0 : -P2, vy: 0, go: 0 };
    face(s.q, s.roll.h);
    s.st.gear = 1;
    s.st.canopy = 0;
    s.V = 0;
    s.v.set(0, 0, 0);
    const q = Db.P.find((q) => q.a === QRA[k] && q.b === 283);
    if (q) q.out = 1;
    return s;
  };
  /* on its wheels: along the yellow line, onto the runway, then both flames */
  Db.roll = (s, dt) => {
    const R = s.roll;
    R.t += dt;
    if (R.t < 0) return;
    const run = R.i >= 7,
      e = R.w[R.i],
      q = A.L(s.p.x, s.p.z);
    let da = e[0] - q[0],
      db = e[1] - q[1];
    const l = Math.hypot(da, db);
    if (!run && l < Math.max(7, R.v * 0.7)) {
      R.i++;
      if (R.i === 7) R.hold = s.n ? 2.4 : 0.7;
      return;
    }
    /* turn towards it, no faster than the nose wheel likes */
    let h = Math.atan2(db, da) - R.h;
    h -= Math.round(h / TAU) * TAU;
    if (run) (h = Math.atan2(e[1] - q[1], 500) - R.h), (h -= Math.round(h / TAU) * TAU);
    R.h += clamp(h * 1.8, -0.55, 0.55) * dt;
    if (run) {
      if ((R.hold -= dt) > 0 || (!R.go && Math.abs(h) > 0.05 && R.v < 6)) {
        R.v = Math.max(0, R.v - 5 * dt) || (Math.abs(h) > 0.05 ? 4 : 0);
      } else {
        if (!R.go) {
          R.go = 1;
          s.pop = 1;
          Snd.at('boom', s.p, G.cam.position, 0.8, 1.3);
          Atc.talk?.([s.n ? 'dB6' : 'dB5'], { pri: 7, wait: 8 });
        }
        R.v += (R.v < 90 ? 13.5 : 10.5) * dt;
      }
    } else {
      const want = Math.abs(h) > 0.3 ? 9 : 24;
      R.v += clamp(want - R.v, -7 * dt, 5 * dt);
    }
    const t = Db.hd + R.h;
    f.set(Math.sin(t), 0, -Math.cos(t));
    const up = run ? ss(78, 98, R.v) : 0;
    R.vy = R.v > 90 ? Math.min(R.v * 0.42, R.vy + (8 + 5 * up) * dt) : 0;
    s.p.addScaledVector(f, R.v * dt);
    s.p.y = R.vy ? s.p.y + R.vy * dt : GY + Db.up;
    s.v.copy(f).multiplyScalar(R.v).setY(R.vy);
    s.V = s.v.length();
    s.thr = R.go ? 1 : 0.35;
    s.ab = clamp(s.ab + (R.go ? dt / 0.7 : -dt), 0, 1);
    const T = s.st,
      pt = up * 0.2 * (R.vy ? 1 : 1) + Math.atan2(R.vy, Math.max(R.v, 1)) * 0.9;
    T.gear = R.vy > 6 ? Math.max(0, (T.gear ?? 1) - dt / 1.9) : 1;
    T.flap = R.v < 130 ? 0.8 : 0;
    T.open = R.go ? 1 : 0.5;
    T.wheel = (T.wheel || 0) + (R.v * dt) / 0.45;
    T.ele = up && !R.vy ? 0.6 : 0.1;
    r.crossVectors(f, u);
    v.copy(f).multiplyScalar(Math.cos(pt)).addScaledVector(u, Math.sin(pt));
    f.crossVectors(r, v);
    M.makeBasis(r, f, v.negate());
    s.q.setFromRotationMatrix(M);
    if (s.p.y > GY + 55 && R.v > 120) {
      s.roll = null;
      T.gear = 0;
      s.burn = 1;
      s.V = s.v.length();
    }
  };
}
