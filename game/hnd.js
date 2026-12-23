/* Tokyo Haneda, where it really is: a along runway 34, b to the right of it, a = 0 abeam the beginning of 34L, b = 0 half way between
   the two long runways. Terminals 1 and 2 face each other over the car parks, terminal 3 looks at them from the river. Runway 05/23
   lies on an island of its own whose south-western part is a steel pier, so that the river can flow out under it. */
{
  const A1c = -1029;
  Ax.bay('hnd2h', {
    d: 54,
    H: 19,
    roof: 'vault',
    wall: '#c9cdcd',
    frame: '#eef0ef',
    skin: '#dfe3e4',
    tint: '#6f8d99',
    seat: '#28506e',
    soffit: '#ece9e1',
  });
  Ax.bay('hnd2p', { d: 34, H: 13.6, kind: 'pier', roof: 'wing', wall: '#c4c8c8', tint: '#6f8d99', seat: '#28506e' });
  Ax.bay('hnd1h', {
    d: 54,
    H: 17.5,
    roof: 'fan',
    wall: '#b9b7b0',
    frame: '#d8dad8',
    skin: '#cfd1cf',
    tint: '#87989b',
    seat: '#5b2f33',
    soffit: '#e2ddd0',
    seed: 9,
  });
  Ax.bay('hnd1p', {
    d: 34,
    H: 13,
    kind: 'pier',
    roof: 'fan',
    wall: '#b5b3ac',
    frame: '#cdd0ce',
    tint: '#87989b',
    seat: '#5b2f33',
    seed: 8,
  });
  Ax.bay('hnd3h', {
    d: 60,
    H: 23,
    roof: 'wave',
    wall: '#d6d4cc',
    frame: '#f3f4f2',
    skin: '#e9ebea',
    tint: '#7a969b',
    seat: '#3d4a3a',
    soffit: '#d9c7a6',
    seed: 12,
  });
  Ax.bay('hnd3p', {
    d: 34,
    H: 14,
    kind: 'pier',
    roof: 'vault',
    wall: '#cfcdc6',
    tint: '#7a969b',
    seat: '#3d4a3a',
    soffit: '#d9c7a6',
    seed: 13,
  });
  Ax.plan({
    code: 'HND',
    name: 'Tokyo Haneda',
    word: 'TOKYO',
    o: [2153.7, 9936.7],
    h: 329.93,
    /* the first is where the player starts; the first end of each is the one in use */
    runways: [
      { n: '34R', m: '16L', a: [3182, 10019], b: [1499, 7112], w: 1, con: 1, app: [22, 16] },
      { n: '34L', m: '16R', a: [1419, 10362], b: [-84, 7767], w: 1, app: [20, 12] },
      { n: '04', m: '22', a: [-790, 8984], b: [644, 6938], w: 1, long: 0, app: [14, 14], wall: 0 },
      { n: '05', m: '23', a: [3030, 11759], b: [4720, 9918], w: 1, long: 0, app: [14, 14], wall: 0 },
    ],
    use: { arr: [1, 0], dep: [0, 1] },
    occ: { 1: 0.6, 2: 0.6, 3: 0.55, K: 0.45, R: 0.35 },
    glow: [
      [560, 1840, -540, 540],
      [1060, 2060, -1800, -1560],
      [240, 1000, -1260, -1030],
      [2240, 2620, 60, 720],
    ],
    core: [500, 2000, -1850, 600],
    /* no blue lamps between the terminals */
    dark: (a, b) => a > 560 && a < 1800 && b > -200 && b < 120,
    flights: 11,
    T1: { h: -142, p: -186, a0: 860, n: 26, p0: 680, m: 36 },
    draw(K) {
      const { tw, tl, ent, ret, ap, stand, rd, pt, lamp, mast, wearOf, svc, svcLine, APRON, rp, palm, thing } = K,
        E = 675,
        D = 575,
        B = -675,
        C = -575,
        A1 = -1029;
      void rp;
      void palm;
      /* ---- beside the runways ---- */
      tw('E', [
        [-568, E],
        [2755, E],
      ]);
      tw('D', [
        [-568, D],
        [2755, D],
      ]);
      tw('B', [
        [18, B],
        [2742, B],
      ]);
      tw('C', [
        [18, C],
        [2742, C],
      ]);
      tw('A', [
        [18, A1],
        [2600, A1],
      ]);
      ent('E1', 0, 18, D - 848.8, 0);
      ent('E2', 0, 150, D - 848.8, 0);
      ent('E13', 0, 3341, D - 848.8, 1);
      ent('E12', 0, 3210, D - 848.8, 1);
      ent('B1', 1, 18, C + 849, 0);
      ent('B2', 1, 150, C + 849, 0);
      ent('B12', 1, 2742, C + 849, 1);
      ent('A1', 1, 18, A1 + 849, 0);
      ent('A9', 1, 2600, A1 + 849, 1);
      for (const [n, s, f] of [
        ['E4', 1560, 1],
        ['E6', 1980, 1],
        ['E8', 2480, 1],
        ['E5', 1700, -1],
        ['E7', 2150, -1],
        ['E3', 1080, -1],
      ])
        ret(n, 0, s, f, E - 848.8);
      for (const [n, s, f] of [
        ['B5', 1480, 1],
        ['B7', 1960, 1],
        ['B9', 2360, 1],
        ['B4', 1380, -1],
        ['B3', 860, -1],
      ])
        ret(n, 1, s, f, B + 849);
      ret('A5', 1, 1620, 1, A1 + 849);
      ret('A7', 1, 2060, 1, A1 + 849);
      ret('A4', 1, 1500, -1, A1 + 849);
      /* ---- across the field, south and north of the terminals ---- */
      for (const [n, a] of [
        ['R', 330],
        ['P', 430],
        ['S', 1930],
        ['T', 2030],
      ])
        tw(n, [
          [a, C],
          [a, D],
        ]);
      for (const a of [120, 900, 1500, 2300]) {
        tw(
          'E',
          [
            [a, D],
            [a, E],
          ],
          {},
        );
        tw(
          'B',
          [
            [a, C],
            [a, B],
          ],
          {},
        );
      }
      /* to terminal 3, across 34L */
      tw('L', [
        [1010, B],
        [1010, -1636],
      ]);
      tw('M', [
        [2110, B],
        [2110, -1636],
      ]);
      /* ---- runway 04/22: from the west, and round its northern end ---- */
      ent('F1', 2, 18, 180, 0);
      ent('F8', 2, 2480, 180, 1);
      {
        const q = rp(2, 18, 180),
          e = rp(2, 2480, 180);
        tw('F', [[2110, -1500], [q[0] - 60, -1500], q], { R: 60 });
        tw('G', [e, [e[0] - 30, D], [2755, D]], { R: 60 });
        ret('F5', 2, 1500, 1, 180);
        const x = rp(2, 1500 + 180 / Math.tan(Math.PI / 6) + 81, 180);
        tw('F', [x, [x[0] + 160 * 0.4212, x[1] + 160 * 0.907]]);
        tw('F', [[x[0] + 160 * 0.4212, x[1] + 160 * 0.907], e]);
      }
      /* ---- runway 05/23 on its island ---- */
      ent('H1', 3, 18, -180, 0);
      ent('H7', 3, 2482, -180, 1);
      tw('H', [rp(3, 18, -180), rp(3, 2482, -180)]);
      ret('H4', 3, 1500, 1, -180);
      ret('H3', 3, 1300, -1, -180);
      {
        const x = rp(3, 640, -180);
        tw('H', [[-568, D], [-800, D], [-1080, 350], [x[0] + 40, 350], x], { R: 60 });
      }
      /* ---- aprons ---- */
      ap(500, 1900, 118, D - 12);
      ap(500, 1900, C + 12, -198);
      ap(1020, 2100, -1780, -1560);
      ap(250, 1000, A1 - 140, A1 - 14);
      ap(2180, 2300, 40, D - 12);
      tl('L2', [
        [430, 262],
        [1930, 262],
      ]);
      tl('L1', [
        [430, -342],
        [1930, -342],
      ]);
      tl('L3', [
        [1010, -1636],
        [2110, -1636],
      ]);
      tl('L4', [
        [2110, 300],
        [2030, 300],
      ]);
      tl('L4', [
        [2030, 300],
        [2260, 300],
      ]);
      /* ---- stands: terminal 2 (51 up), terminal 1 (1 up), terminal 3 (105 up), cargo, and those in the open ---- */
      let k = 51;
      for (let a = 720; a < 1700; a += 76) stand('' + k++, a, 137, 0, -1, 1, { lane: 'L2', pier: '2', gap: 14 });
      k = 1;
      for (let i = 0, a = 706; a < 1716; i++) {
        const w = i % 5 < 2 ? 1 : 0;
        a += w ? 38 : 22;
        stand('' + k++, a, -217, 0, 1, w, { lane: 'L1', pier: '1', gap: 14 });
        a += w ? 38 : 22;
      }
      k = 105;
      for (let a = 1210; a < 1900; a += 76) stand('' + k++, a, -1755, 0, -1, 1, { lane: 'L3', pier: '3', gap: 14 });
      for (let i = 0; i < 9; i++)
        stand('' + (201 + i), 300 + i * 80, A1 - 118, 0, -1, 1, { lane: 'A', pier: 'K', cargo: 1 });
      for (let i = 0; i < 12; i++) {
        stand('' + (301 + i), 690 + i * 78, 430, 0, -1, i % 3 ? 1 : 0, { lane: 'D', pier: 'R' });
        stand('' + (401 + i), 690 + i * 78, -440, 0, 1, i % 3 === 1 ? 0 : 1, { lane: 'C', pier: 'R' });
      }
      K.mineAt('57');
      /* ---- the road between the terminals, car parks on both sides of it ---- */
      pt(500, 1810, -113, 33, [2]);
      rd(
        [
          [-430, -40],
          [560, -40],
        ],
        0,
        13,
        [1, 3, 1.5],
      );
      for (const s of [-1, 1]) {
        rd(
          [
            [520, -40 + s * 10],
            [600, -40 + s * 58],
            [1720, -40 + s * 58],
          ],
          60,
          7,
          [2, 3],
        );
        for (let a = 640; a < 1730; a += 42) lamp(a, -40 + s * 48, 11, Math.PI / 2, 1);
      }
      rd(
        [
          [1720, 18],
          [1790, 18],
          [1790, -98],
          [1720, -98],
        ],
        40,
        7,
        [2, 3],
      );
      for (let a = -400; a < 560; a += 50) lamp(a, -40, 11, Math.PI / 2, 1);
      /* down to the tunnel under the taxiways */
      pt(-460, 540, -66, -14, [3]);
      rd(
        [
          [-430, -40],
          [560, -40],
        ],
        0,
        13,
        [1, 3, 1.5],
      );
      /* terminal 3: its forecourt by the river */
      pt(1140, 1960, -1950, -1858, [2]);
      rd(
        [
          [620, -1700],
          [980, -1900],
          [1960, -1900],
          [2160, -2050],
        ],
        [80, 80],
        7.5,
        [2, 3],
      );
      for (let a = 1160; a < 1960; a += 44) lamp(a, -1889, 11, Math.PI / 2, 1);
      K.lot(700, 960, -1560, -1380);
      /* ---- service roads ---- */
      for (const [b, a0, a1] of [
        [214, 520, 1880],
        [388, 520, 1880],
        [-294, 520, 1880],
        [-398, 520, 1880],
        [-1684, 1040, 2080],
        [A1 - 40, 290, 980],
      ]) {
        rd(
          [
            [a0, b],
            [a1, b],
          ],
          0,
          4.2,
          [3],
        );
        svcLine(a0 + 10, b, a1 - 10, b, 8, APRON, 8);
      }
      for (const b of [-1, 1])
        for (let a = 560; a < 1800; a += 160) K.seg('ht', a, b > 0 ? 209 : -299, a, b > 0 ? 219 : -289, 2.2, [0]);
      /* cars round the car parks */
      svc(
        [
          [610, 16],
          [1720, 16],
          [1788, 16],
          [1788, -96],
          [1720, -96],
          [610, -96],
          [540, -44],
          [-420, -44],
          [-420, -36],
          [540, -36],
          [605, 14],
        ],
        [5, 38, 38, 5, 40, 60, 3, 3, 60, 5],
        11,
        ['car', 'car', 'car', 'van', 'bus'],
        44,
        1,
      );
      svc(
        [
          [640, -1706],
          [984, -1897],
          [1950, -1897],
          [1950, -1903],
          [980, -1903],
          [636, -1712],
          [639, -1707],
        ],
        [70, 3, 3, 70, 3, 3],
        11,
        ['car', 'car', 'car', 'van', 'bus'],
        22,
        1,
      );
      /* ---- floodlights ---- */
      for (let a = 700; a < 1760; a += 88) {
        mast(a, 120, 13, 14, 0, 1, 104);
        mast(a, -200, 13, 14, 0, -1, 104);
        mast(a + 40, 520, 0, 28, 0, -1, 100, 0.8);
        mast(a + 40, -520, 0, 28, 0, 1, 100, 0.8);
      }
      for (let a = 1200; a < 1960; a += 88) mast(a, -1772, 13, 14, 0, 1, 104);
      for (let i = 0; i < 8; i++) mast(340 + i * 96, A1 - 138, 0, 26, 0, 1, 100, 0.9);
      for (const b of [130, 290, 450, 610]) mast(2290, b, 0, 30, -1, 0, 112, 0.9);
      wearOf([
        [
          [60, E],
          [2600, E],
        ],
        [
          [60, D],
          [2600, D],
        ],
        [
          [60, B],
          [2600, B],
        ],
        [
          [60, C],
          [2600, C],
        ],
        [
          [60, A1],
          [2400, A1],
        ],
      ]);
      for (let i = 0; i < 9; i++) thing(i % 3 ? 'van' : 'tug', 2200 + (i % 3) * 8, 90 + i * 11, 0.2);
      thing('fire', 1862, -40, 0);
      thing('fire', 1862, -30, 0.05);
      thing('fire', 1862, -50, -0.04);
      /* the names over the doors */
      const { sign } = K;
      for (const a of [980, 1250, 1520]) {
        sign('TERMINAL 2', a, 33.5, 0, -1, 3.4, 9, 13.6);
        sign('TERMINAL 1', a, -113.5, 0, 1, 3.4, 9, 12.4);
        if (a < 1500) sign('TERMINAL 3', a + 370, -1861.5, 0, -1, 3.8, 9, 16.5);
      }
    },
    land(K, d, m, N) {
      const A = K.A;
      /* all outlines of the field, as they are on the map */
      A.rings = d.airport.slice(0, 3);
      A.piers = [];
      for (const r of A.rings) Ax.fill(r[0], m, N, 3);
    },
    halls(K) {
      const { add, seed } = K,
        WHITE = () => seed([0.02, 0.3], 0, 0, [0.32, 1]),
        GLASS = () => seed([0.46, 0.63], [0.53, 0.71], 0, [0.35, 1]);
      /* offices, hotels at both ends of the terminals, police, catering, the power house */
      add(1745, 66, 62, 44, 36, GLASS(), 4);
      add(1745, -146, 58, 44, 30, WHITE(), 3);
      add(770, 62, 40, 40, 41, WHITE(), 2);
      add(745, -142, 40, 40, 33, GLASS(), 4);
      add(2010, -1830, 70, 50, 44, GLASS(), 4);
      add(1100, -1840, 64, 46, 33, WHITE(), 3);
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 2; k++)
          add(330 + i * 250 + k * 100, A1c - 164, 99.5, 58, 14, seed([0.42 + i * 0.05, 0.6], 0, 0, [0.2, 1]), 6);
      for (let i = 0; i < 3; i++) add(330 + i * 250 + 185, A1c - 168, 40, 40, 18.5, WHITE(), 3);
      add(1905, -40, 60, 74, 8, seed([0, 0.3], 0, 0, [0.2, 1]), 6);
      add(560, -300, 50, 60, 11, WHITE(), 2);
      add(560, 220, 50, 60, 9, WHITE(), 6);
    },
    *build(K) {
      const { A, box, bar, lt, grp, part, spin, bay, hangar, tank, radar, parking, deck, cabin, goods, soft, P2, rp } =
          K,
        PI2 = Math.PI;
      /* ---- the terminals ---- */
      for (let i = 0; i < 26; i++) bay('hnd2h', 875 + i * 30, 62, 0);
      for (let i = 0; i < 36; i++) bay('hnd2p', 695 + i * 30, 106, 0);
      for (let i = 0; i < 26; i++) bay('hnd1h', 875 + i * 30, -142, PI2);
      for (let i = 0; i < 36; i++) bay('hnd1p', 695 + i * 30, -186, PI2);
      for (let i = 0; i < 21; i++) bay('hnd3h', 1245 + i * 30, -1832, 0);
      for (let i = 0; i < 25; i++) bay('hnd3p', 1185 + i * 30, -1786, 0);
      yield;
      /* ends of the buildings */
      grp('ends');
      for (const [a0, a1, b, d, h] of [
        [860, 1640, 62, 54, 19],
        [680, 1760, 106, 34, 13.6],
        [860, 1640, -142, 54, 17.5],
        [680, 1760, -186, 34, 13],
        [1230, 1860, -1832, 60, 23],
        [1170, 1920, -1786, 34, 14],
      ])
        for (const [a, s] of [
          [a0, -1],
          [a1, 1],
        ]) {
          for (let k = 0; k < d / 6; k++) box(a + s * 0.3, b - d / 2 + 3 + k * 6, 0.35, 6, h - 5.6, '#8fa3aa', 5.6, 3);
          box(a + s * 0.3, b, 0.4, d, 5.6, '#c4c8c8', 0, 7);
        }
      part({ near: 5000 });
      /* a canopy along the kerb upstairs, glass on white arms */
      for (const [s, b0] of [
        [1, 35],
        [-1, -115],
      ]) {
        for (let i = 0; i < 52; i++) {
          const a = 867 + i * 15;
          if (i % 6 === 0) grp('k' + s + i);
          bar(a, b0, 16.4, a, b0 - s * 17, 14.8, 0.35, '#eef0ef', 0, 0.8);
          if (i < 51) {
            bar(a + 7.5, b0 - s * 0.5, 16.7, a + 7.5, b0 - s * 17.4, 15.1, 14.6, '#c3d3d8', 3, 0.14);
            box(a + 7.5, b0 - s * 5, 9, 0.3, 0.12, '#fff1d6', 15.5, 4);
          }
          if (i % 6 === 3) for (const e of [-1, 1]) lt(a, b0 - s * (8 + e * 4), 14.6, '#ffe9c8', 14, 1.1);
        }
        part({ near: 3500 });
        yield;
      }
      /* ---- the upper road, both kerbs, and the car parks inside it ---- */
      deck(
        [
          [640, 18],
          [1716, 18],
          [1716, -98],
          [640, -98],
        ],
        [50, 50],
        { half: 9, ramp: 150 },
      );
      part({ near: 6000 });
      yield;
      for (let i = 0; i < 6; i++) {
        parking(i, 690 + i * 168, 690 + i * 168 + 142, -40, 74);
        part({ near: 7000 });
        yield;
      }
      /* ---- the tower: a slim white shaft, a hundred metres to the cab ---- */
      spin(1810, -40, 0.26, () => {
        const H = 101;
        grp('tower');
        K.shell(3.7, H - 12, '#eceeec', '#e2e5e3', 0);
        for (let i = 0; i < 12; i++) {
          const y = (i * (H - 12)) / 12,
            h = (H - 12) / 12;
          /* the lift behind a strip of glass, vents on the other side */
          box(3.75, 0, 0.35, 1.9, h - 0.4, '#6f8a98', y + 0.2, 3);
          box(-3.72, 0, 0.3, 1.2, h * 0.5, '#9aa3a6', y + 0.6, 5);
          if (i % 3 === 2)
            for (let k = 0; k < 4; k++)
              lt(Math.cos(k * P2 + 0.8) * 5.6, Math.sin(k * P2 + 0.8) * 5.6, y, '#fff2dc', 5, 0.9);
        }
        /* the neck opens into the rooms under the cab */
        for (let i = 0; i < 12; i++) {
          const t = (i * 2 * PI2) / 12;
          bar(
            Math.cos(t) * 3.6,
            Math.sin(t) * 3.6,
            H - 20,
            Math.cos(t) * 7.4,
            Math.sin(t) * 7.4,
            H - 9,
            3.4,
            '#f1f3f2',
            0,
            0.5,
          );
        }
        cabin(H);
        /* feet and a low block round it */
        for (let k = 0; k < 4; k++)
          bar(
            Math.cos(k * P2) * 9,
            Math.sin(k * P2) * 9,
            0,
            Math.cos(k * P2) * 3.4,
            Math.sin(k * P2) * 3.4,
            22,
            1.6,
            '#e6e9e7',
            2,
            1.1,
          );
        box(0, 0, 22, 22, 6, '#d5d7d3', 0, 7);
        soft(0, 0, 8, 8, H);
      });
      part({ near: 12000 });
      yield;
      /* the old tower still stands at the other end */
      grp('old');
      spin(596, -40, 0, () => K.shell(4.5, 57.6, '#c9c4b8', '#d3cec2'));
      box(596, -40, 14, 14, 3.4, '#7f98a4', 57.6, 3);
      box(596, -40, 16, 16, 1, '#dcdcd6', 61, 0);
      for (const e of [-1, 1]) box(596 + e * 3, -40, 0.2, 0.2, 9, '#d8431c', 62);
      lt(596, -40, 71.5, '#ff2a14', 5, 1.6, 1);
      soft(596, -40, 10, 10, 61);
      part();
      /* ---- hangars in the north, wide enough for four each ---- */
      [
        [160, 176, '#16305c', 'JP HANGAR'],
        [352, 176, '#7d1428', 'M1'],
        [544, 176, '#1d5a4c', 'M2'],
      ].forEach(([b, wd, band], i) => {
        spin(2316, b, 0, () => hangar(i, wd, { band, ht: 34, dp: 104, wall: ['#9aa6ad', '#a4a9a4', '#93a5ad'][i] }));
        part({ near: 9000 });
      });
      yield;
      /* ---- fuel, radar, sheds ---- */
      for (let i = 0; i < 6; i++) tank(i, 330 + ((i / 2) | 0) * 66, -1420 - (i % 2) * 70, 21, 15);
      for (let i = 0; i < 3; i++) spin(330 + i * 250, A1c - 193, 0, () => goods(i, -46, 154));
      radar(420, 60);
      part();
      yield;
      /* ---- the monorail: a beam on slender columns along the river, a station in front of terminal 3 ---- */
      {
        const L = K.walk(
            [
              [2380, -2190],
              [2160, -1990],
              [1960, -1932],
              [900, -1932],
              [560, -1720],
              [250, -1560],
              [90, -1545],
            ],
            [160, 160, 160, 160, 160],
            7,
          ).ab,
          p = [];
        let s = 0;
        for (let i = 1; i < L.length; i++) {
          const n = Math.max(1, Math.round((L[i][2] - L[i - 1][2]) / 24));
          for (let k = 0; k < n; k++)
            p.push([
              K.lerp ? 0 : L[i - 1][0] + ((L[i][0] - L[i - 1][0]) * k) / n,
              L[i - 1][1] + ((L[i][1] - L[i - 1][1]) * k) / n,
            ]);
        }
        void s;
        p.push(L.at(-1).slice(0, 2));
        K.plan.beam = p;
        const Y = 11.5;
        for (let i = 0; i < p.length - 1; i++) {
          const [a, b] = [p[i], p[i + 1]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            nx = -(b[1] - a[1]) / l,
            ny = (b[0] - a[0]) / l,
            t = Math.atan2(b[1] - a[1], b[0] - a[0]);
          if (i % 8 === 0) grp('m' + i);
          for (const e of [-2.1, 2.1]) {
            bar(a[0] + nx * e, a[1] + ny * e, Y, b[0] + nx * e, b[1] + ny * e, Y, 0.85, '#b9b6ac', 2, 1.5);
            bar(
              a[0] + nx * (e + 0.5),
              a[1] + ny * (e + 0.5),
              Y + 0.2,
              b[0] + nx * (e + 0.5),
              b[1] + ny * (e + 0.5),
              Y + 0.2,
              0.12,
              '#54595c',
              0,
              0.2,
            );
          }
          if (i % 2 === 0 || l > 18) {
            box(a[0], a[1], 1.3, 1.6, Y - 1.6, '#aeaaa0', 0, 2, t);
            box(a[0], a[1], 1.4, 6, 1, '#a8a49a', Y - 1.7, 2, t);
          }
          if (!(i & 15)) {
            part({ near: 6000 });
            yield;
          }
        }
        /* the station */
        grp('stn');
        for (let k = 0; k < 8; k++) {
          const a = 1440 + k * 16;
          for (const e of [-1, 1]) {
            box(a, -1932 + e * 7, 16, 6, 0.6, '#b5b1a8', Y - 0.4, 2);
            box(a, -1932 + e * 9.8, 0.5, 0.5, 5.4, '#e6e9e8', Y + 0.2);
            box(a, -1932 + e * 9.9, 15.6, 0.12, 2.4, '#9fb3ba', Y + 0.6, 3);
            box(a, -1932 + e * 7, 0.9, 0.9, Y - 0.4, '#aeaaa0', 0, 2);
            bar(a, -1932, Y + 7.4, a, -1932 + e * 11, Y + 5.4, 15.7, '#dfe3e3', 6, 0.3);
            bar(a, -1932, Y + 7, a, -1932 + e * 11, Y + 5, 0.4, '#c4cacc', 0, 0.6);
          }
          box(a, -1932 + 4.4, 12, 0.25, 0.12, '#fff1d6', Y + 5.4, 4);
          if (k % 2) lt(a, -1932, Y + 5, '#fff0d8', 16, 1.4);
        }
        for (let k = 0; k < 3; k++) box(1470 + k * 40, -1905, 4.5, 34, 0.5, '#b5b1a8', Y - 0.5, 2);
        part({ near: 5000 });
      }
      yield;
      /* ---- runway 05/23: legs of the steel pier, its edge, and the lattice under it ---- */
      {
        const S0 = -375,
          S1 = 880,
          T0 = -228,
          T1 = 168;
        let n = 0;
        for (let s = S0 + 8; s <= S1; s += 45) {
          for (let t = T0 + 8; t <= T1; t += 45) {
            const p = rp(3, s, t),
              q = rp(3, s + 45, t),
              r = rp(3, s, t + 45),
              edge = s < S0 + 60 || t < T0 + 60 || t > T1 - 60;
            if (n++ % 6 === 0) grp('u' + n);
            box(p[0], p[1], 1.7, 1.7, 9.5, '#6d7377', -9.8, 0);
            if (!edge) continue;
            if (s + 45 <= S1) bar(p[0], p[1], -1, q[0], q[1], -5.2, 0.7, '#5d6468');
            if (t + 45 <= T1) bar(p[0], p[1], -5.2, r[0], r[1], -1, 0.7, '#5d6468');
          }
          if (s % 180 < 45) {
            part({ near: 6000 });
            yield;
          }
        }
        const rim = [rp(3, S1, T0), rp(3, S0, T0), rp(3, S0, T1), rp(3, S1, T1)];
        for (let k = 0; k < 3; k++) {
          const [a, b] = [rim[k], rim[k + 1]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            m = Math.ceil(l / 30);
          for (let i = 0; i < m; i++) {
            if (i % 6 === 0) grp('U' + k + i);
            const f = (v) => [a[0] + ((b[0] - a[0]) * v) / m, a[1] + ((b[1] - a[1]) * v) / m],
              p = f(i),
              q = f(i + 1);
            bar(p[0], p[1], -1.05, q[0], q[1], -1.05, 1.2, '#7b8387', 1, 2.1);
            bar(p[0], p[1], 0.5, q[0], q[1], 0.5, 0.25, '#c9cdce', 0, 0.9);
          }
        }
        part({ near: 9000 });
      }
      void A;
    },
    /* trains of the monorail */
    fine(K) {
      const g = new THREE.BoxGeometry(1, 1, 1),
        n = 3 * 6 * 3,
        m = new THREE.InstancedMesh(g, K.boxMat(), n),
        c = ['#e8eaea', '#1f6f5a', '#1b2328'];
      g.setAttribute(
        'aM',
        new THREE.InstancedBufferAttribute(
          Float32Array.from({ length: n }, (_, i) => (i % 3 === 2 ? 3 : 0)),
          1,
        ),
      );
      for (let i = 0; i < n; i++) m.setColorAt(i, COL(c[i % 3]));
      m.frustumCulled = !1;
      this.tr = K.put(m);
      const p = this.beam.map(([a, b]) => K.W(a, b)),
        s = [0];
      for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      this.line = { p, s, L: s.at(-1) };
      this.pos = [0.1, 0.55, 0.8];
    },
    step(K, dt, d) {
      const m = this.tr;
      if (!m || !m.parent || (m.visible = d < 6000) === !1) return;
      const { p, s, L } = this.line,
        M = (this.M ??= new THREE.Matrix4());
      for (let t = 0; t < 3; t++) {
        /* up one beam, back on the other; a halt at the station */
        let q = this.pos[t];
        const dn = q > 1,
          u = dn ? 2 - q : q,
          near = Math.abs(u * L - this.stop(L)) < 130 ? 0.35 : 1;
        q = this.pos[t] = (q + (dt * 17 * near) / L) % 2;
        for (let k = 0; k < 6; k++) {
          const f = clamp((dn ? 2 - q : q) * L + (dn ? 1 : -1) * k * 14.6, 1, L - 1);
          let i = 1;
          while (i < s.length - 1 && s[i] < f) i++;
          const w = (f - s[i - 1]) / (s[i] - s[i - 1]),
            x = mix(p[i - 1][0], p[i][0], w),
            z = mix(p[i - 1][1], p[i][1], w),
            l = s[i] - s[i - 1],
            c = (p[i][0] - p[i - 1][0]) / l,
            e = (p[i][1] - p[i - 1][1]) / l,
            o = dn ? 2.1 : -2.1,
            X = x - e * o,
            Z = z + c * o,
            y = GY + 11.5 + 0.75;
          const put = (j, lx, ly, lz, yy) => {
            M.set(c * lx, 0, -e * lz, X, 0, ly, 0, y + yy, e * lx, 0, c * lz, Z, 0, 0, 0, 1);
            m.setMatrixAt((t * 6 + k) * 3 + j, M);
          };
          put(0, 14, 3.3, 2.9, 1.7);
          put(1, 14.05, 0.7, 2.96, 0.4);
          put(2, 12.8, 1.1, 2.98, 2.2);
        }
      }
      m.instanceMatrix.needsUpdate = !0;
    },
    stop: (L) => L * 0.36,
  });
}
