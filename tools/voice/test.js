/* Tries out atc.js and warn.js without the game:  node tools/voice/test.js
   A flat world with a city, a mountain, water and the runways; the aircraft is put where it is needed, time runs in steps of 1/60 s,
   sounds are only counted. Every alarm must come when it should, and not when it should not. */
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  G0 = path.join(__dirname, '../../game/');
const g = globalThis;
g.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
g.mix = (a, b, t) => a + (b - a) * t;
g.ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
g.DEG = Math.PI / 180;
g.TAU = Math.PI * 2;
g.GY = 4;
const el = () => ({
  hidden: !0,
  style: { setProperty() {} },
  classList: { add() {}, remove() {}, toggle() {}, contains: () => !1 },
  setAttribute() {},
  append() {},
  getClientRects: () => [],
  offsetHeight: 20,
});
const els = {};
g.document = {
  documentElement: { lang: 'en' },
  getElementById: (k) => (k === 'warn' ? (els[k] ??= el()) : null),
  createElement: el,
  head: el(),
  body: el(),
};
g.innerHeight = 900;
let AC = 0; /* audio clock */
const par = () => ({
  value: 0,
  setTargetAtTime() {},
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
});
const nodeA = () => ({
  connect: (x) => x,
  gain: par(),
  frequency: par(),
  Q: par(),
  playbackRate: par(),
  start() {},
  stop() {},
});
const ac = {
  sampleRate: 100,
  get currentTime() {
    return AC;
  },
  createGain: nodeA,
  createBufferSource: nodeA,
  createOscillator: nodeA,
  createBuffer: (c, n) => ({ duration: n / 100, getChannelData: () => new Float32Array(n) }),
  decodeAudioData: async (b) => ({ duration: b.byteLength / 3000 }),
};
const store = {};
g.G = {
  t: 0,
  load: (k, d) => store[k] ?? d,
  save: () => {},
  D: { hdg: 0, ra: 0, kt: 0, alt: 0, bank: 0, gear: 0, msg: [] },
  skyP: { k: 'noon', rain: 0 },
};
/* the warning voice, as in snd.js, with real lengths */
const vox = {
  ...JSON.parse(fs.readFileSync(G0 + 'vox.json')),
  ...(fs.existsSync(G0 + 'vox2.json') ? JSON.parse(fs.readFileSync(G0 + 'vox2.json')) : {}),
};
let vEnd = 0,
  vPri = 0,
  vKey = '';
g.heard = [];
g.loops = {};
g.Snd = {
  on: !0,
  loops: {},
  hush() {},
  init: async () => {},
  bus: () => ({ ac, mas: nodeA() }),
  say(k, p = 1) {
    if (!vox[k]) return (heard.push('NO WORD ' + k), !1);
    if (AC < vEnd && p <= vPri) return !1;
    vEnd = AC + vox[k][1] + 0.12;
    vPri = p;
    vKey = k;
    heard.push(k);
    return !0;
  },
  voice: () => (AC < vEnd ? vKey : ''),
  busy: () => AC < vEnd,
  loop: (k, v) => {
    if (v > 0.05) loops[k] = Math.max(loops[k] || 0, v);
  },
  tone: (k) => heard.push('tone ' + k),
  play() {},
  mute() {},
};
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
const P = () => ({ userData: { on: 1 } });
g.Jet = { parts: {}, eng: [0, 1, 2, 3].map(() => ({ on: !0, fire: 0, n1: 0.7, p: P() })) };
for (const k of ['wiL', 'wiR', 'woL', 'woR', 'fin', 'stL', 'stR']) Jet.parts[k] = P();
/* west of x = -2000 a city, houses 40 m high in it at z < -3000; east of 8000 water; a mountain at 0, -9000 */
g.City = {
  ground: (x, z) => (x > 8000 ? 0 : Math.hypot(x, z + 9000) < 1500 ? 700 : 4),
  top: (x, z) => Math.max(City.ground(x, z), g.TOWERS?.(x, z) || 0),
  cls: (x) => (x > 8000 ? 0 : 2),
};
const rw = (n, m, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz);
  return {
    n,
    m,
    a,
    b,
    L,
    W: 60,
    ux: dx / L,
    uz: dz / L,
    cx: (a[0] + b[0]) / 2,
    cz: (a[1] + b[1]) / 2,
    h: (Math.atan2(dx, -dz) / DEG + 360) % 360,
  };
};
const FIELD = {
  HND: [rw('34R', '16L', [3182, 10019], [1027, 6297]), rw('34L', '16R', [1419, 10362], [-735, 6640])],
  LAX: [rw('24R', '6L', [5000, 8000], [1300, 9000]), rw('25R', '7L', [5000, 9400], [1300, 10400])],
  YYZ: [rw('24R', '6L', [5000, 8000], [1300, 9000]), rw('23', '05', [5000, 6000], [2500, 8000])],
};
g.Pl = {
  RW: FIELD.HND,
  TOWER: [-6000, -2000],
  TREE: [-4000, 3000],
  RB: [
    [-3000, 1000],
    [-2400, 1200],
  ],
  onRunway(x, z) {
    for (const r of Pl.RW) {
      const s = (x - r.cx) * r.ux + (z - r.cz) * r.uz,
        t = -(x - r.cx) * r.uz + (z - r.cz) * r.ux;
      if (Math.abs(s) < r.L / 2 + 60 && Math.abs(t) < 33) return { r, s, t };
    }
    return null;
  },
};
g.Vs = {
  P0: { liberty: [2950, 5750], castle: [-1500, -6100], towerbridge: [1540, -4825] },
  A: [600, 4420],
  B: [2350, 4250],
};
g.Ax = { P: [], tower: { x: 1500, y: 84, z: 8000 } };
g.Lv = { P: [], H: [] };
g.Fu = { q: [0.6, 0.6, 0.6], leak: [0, 0, 0], dry: 0, level: () => Fu.q[1] };
g.Tb = { cur: null, h: 1 };
g.Dm = { n: 0, J: [], hole: 0 };
g.Pr = { on: 0, t: 0 };
g.Rn = { fl: 0 };
g.Sk = { n: 0, last: '', m: 99, bo: 0 };
g.Bl = { shake: 0 };
g.Bd = {};
g.Wr = {};
g.S = {
  pos: v3(),
  vel: v3(),
  F: v3(0, 0, -1),
  V: 0,
  g: 1,
  al: 0,
  st: 0,
  flap: 0,
  flapSet: 0,
  gear: 0,
  gearSet: 0,
  spd: 0,
  thr: 0.6,
  brk: 0,
  cut: [32, 32],
  fail: 0,
  scr: 0,
  shake: 0,
  alive: !0,
  assist: !0,
  gta: !1,
  gnd: !1,
  down: null,
  belly: 0,
  bad: 0,
  bank: 0,
  hdg: () => (Math.atan2(S.F.x, -S.F.z) / DEG + 360) % 360,
  ahead() {
    for (let s = 1; s < 15; s += 0.45)
      if (City.top(S.pos.x + S.vel.x * s, S.pos.z + S.vel.z * s) > Math.max(12, S.pos.y + S.vel.y * s - 9)) return s;
    return 99;
  },
};
for (const f of ['atc.js', 'lines.js', 'warn.js'])
  vm.runInThisContext(fs.readFileSync(G0 + f, 'utf8').replace(/^const (Atc|Warn) =/m, 'var $1 ='), f);
Snd.tone = (k) => heard.push('tone ' + k);
g.fetch = async (n) => {
  const b = fs.readFileSync(G0 + n);
  return {
    ok: !0,
    json: async () => JSON.parse(b),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  };
};
const D = G.D;
const S0 = JSON.stringify({ ...S, pos: 0, vel: 0, F: 0 });
/* put it somewhere: x, y above the ground, z, heading, speed m/s, sink m/s */
g.put = (o = {}) => {
  Object.assign(S, JSON.parse(S0), { rw: null, down: null }, o.S);
  const h = (o.h ?? 270) * DEG,
    v = o.v ?? 110;
  S.pos = v3(o.x ?? 6000, (o.y ?? 900) + 9.9, o.z ?? 0);
  S.F = v3(Math.sin(h), 0, -Math.cos(h));
  S.vel = v3(S.F.x * v, -(o.sink || 0), S.F.z * v);
  S.V = Math.hypot(v, o.sink || 0);
};
g.TOWERS = null;
const world = () => {
  Fu.q = [0.6, 0.6, 0.6];
  Fu.leak = [0, 0, 0];
  Fu.dry = 0;
  Tb.cur = null;
  Dm.n = Dm.hole = 0;
  Dm.J = [];
  Pr.on = 0;
  Lv.P = [];
  Lv.H = [];
  g.TOWERS = null;
  for (const e of Jet.eng) {
    e.on = !0;
    e.fire = e.srg = e.out = 0;
    e.p.userData.on = 1;
  }
  for (const k in Jet.parts) Jet.parts[k].userData.on = 1;
  G.skyP = { k: 'noon', rain: 0 };
  Warn.open = {};
  Sk.n = 0;
};
const tick = async (sec, f, o = {}) => {
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) {
    const dt = o.pause ? 0 : 1 / 60;
    G.t += dt;
    AC += dt;
    S.pos.x += S.vel.x * dt;
    S.pos.y += S.vel.y * dt;
    S.pos.z += S.vel.z * dt;
    f?.(i / 60);
    S.rw = Pl.onRunway(S.pos.x, S.pos.z);
    D.kt = S.V * 1.9438;
    D.alt = (S.pos.y - 6) * 3.281;
    D.ra = Math.max(0, S.pos.y - 5.9 - City.top(S.pos.x, S.pos.z));
    D.bank = S.bank;
    D.hdg = S.hdg();
    D.x = S.pos.x;
    D.z = S.pos.z;
    Warn.step();
    if (o.talk) Atc.step(dt, { mode: 'fly', game: o.game || 'free', wp: 0 });
    for (const p of Lv.P) {
      p.x += p.vx * dt;
      p.y += (p.vy || 0) * dt;
      p.z += p.vz * dt;
    }
    if (i % 30 === 0) await null;
  }
};
const begin = (gm = '') => {
  heard.length = 0;
  g.loops = {};
  D.msg = [];
  Warn.reset();
  vEnd = 0;
  Atc.reset(gm);
  G.t += 60;
  AC += 60;
  Warn.log.length = 0;
};
module.exports = { tick, begin, world, FIELD, D };
if (require.main !== module) return;
/* node tools/voice/test.js talk: a few flights, and what is said on them */
const flights = async () => {
  const fly = async (name, code, gm, o, sec, step, prep) => {
    world();
    Ax.code = code;
    Pl.RW = FIELD[code || 'HND'];
    put(o);
    begin(gm);
    Atc.log.length = 0;
    prep?.();
    await tick(2, null, {});
    for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 1));
    let over = 0,
      was = 0;
    const t0 = G.t;
    await tick(
      sec,
      (t) => {
        step?.(t);
        const v = Snd.voice();
        if (Atc.busy() && v && !Warn.soft(v) && !Atc.hot()) over++;
      },
      { talk: 1, game: gm },
    );
    console.log('\n== ' + name + ' (' + sec + ' s)' + (over ? '  steps with a voice over an alarm: ' + over : ''));
    const first = Atc.log[0]?.[0] || 0;
    for (const l of Atc.log)
      console.log(
        String(Math.round(l[0] - first)).padStart(5) +
          ' ' +
          l[1].padEnd(14) +
          Atc.T[l[1].split('+')[0]][0] +
          '  ' +
          l[2],
      );
    const m = {};
    let dup = 0;
    for (const l of Atc.log) {
      if (l[1].length > 2 && m[l[1]] !== undefined && l[0] - m[l[1]] < 60) dup++;
      m[l[1]] = l[0];
    }
    console.log('lines', Atc.log.length, 'again within a minute', dup, 'alarms', [...new Set(heard)].join(' '));
  };
  const trick = (k, m = 9) => {
    Sk.last = k;
    Sk.m = m;
    Sk.n++;
  };
  const P2 = Math.PI * 2;
  await fly(
    'arcade, all sorts of things, Haneda',
    '',
    'free',
    { x: 7000, y: 700, v: 125, S: { gta: !0, thr: 0.8 } },
    420,
    (t) => {
      const at = (a) => t >= a && t < a + 1 / 60;
      if (at(20)) trick('brg');
      if (at(45)) trick('roll');
      if (at(70)) trick('inv');
      if (at(95)) trick('loop');
      if (at(120)) trick('gap');
      if (at(130)) S.pos.y = 90;
      if (at(215)) {
        S.vel.y = 12;
      }
      if (at(240)) S.vel.y = 0;
      if (at(250)) S.pos.x = 5000;
      if (at(300)) Jet.eng[1].fire = 1;
      if (at(330)) {
        Jet.eng[1].fire = 0.2;
        Jet.eng[1].on = !1;
        Jet.eng[1].out = 1;
      }
    },
  );
  await fly(
    'calm flight at night, Los Angeles',
    'LAX',
    'free',
    { x: 7000, y: 900, v: 20, S: { gear: 0 } },
    400,
    (t) => {
      S.V = 120;
    },
    () => (G.skyP = { k: 'night', rain: 0 }),
  );
  await fly(
    'landing, Los Angeles',
    'LAX',
    'free',
    {
      x: 5000 + 9000 * 0.965,
      z: 8000 - 9000 * 0.261,
      h: 254.87,
      y: 560,
      v: 77,
      sink: 4,
      S: { flap: 0.67, gear: 1, gearSet: 1, thr: 0.3 },
    },
    160,
    (t) => {
      if (S.pos.y < 10 && !S.gnd) {
        S.gnd = !0;
        S.vel.y = 0;
        S.down = { fpm: 170 };
      }
      if (S.gnd) {
        S.V = Math.max(0, S.V - 2.2 / 60);
        const k = S.V;
        S.vel.x = S.F.x * k;
        S.vel.z = S.F.z * k;
      }
    },
  );
  /* from the gate, as ride.js does it */
  g.Rd = { on: 1, k: 'board', s: 0, w: { out: { L: 1500 }, h: { r: 0 } } };
  await fly(
    'from the gate, Toronto',
    'YYZ',
    'tour',
    { x: 3000, z: 6500, y: -4, v: 0, S: { gnd: !0, thr: 0 } },
    150,
    (t) => {
      Rd.k = t < 8 ? 'board' : t < 45 ? 'push' : t < 52 ? 'wait' : t < 100 ? 'out' : t < 108 ? 'hold' : 'line';
      Rd.s = clamp((t - 52) * 31, 0, 1500);
      if (t > 120 && Rd.on) ((Rd.on = 0), (S.pos.x = 4950), (S.pos.z = 6040));
    },
  );
  await fly(
    'take-off, Toronto',
    'YYZ',
    'tour',
    { x: 4950, z: 6040, h: 231.3, y: -4, v: 0, S: { gnd: !0, flap: 0.33, gear: 1, gearSet: 1, thr: 0 } },
    90,
    (t) => {
      if (t > 30) {
        S.thr = 0.95;
        if (S.gnd) {
          S.V += 2.4 / 60;
          S.vel.x = S.F.x * S.V;
          S.vel.z = S.F.z * S.V;
        }
        if (S.V > 82) {
          S.gnd = !1;
          S.vel.y = 9;
          S.gear = 0;
        }
      }
    },
  );
};
(async () => {
  if (process.argv[2] === 'talk') return flights();
  let bad = 0;
  /* name, how the aircraft is put, seconds, what must be heard / sound / be on the list, what must not */
  const T = async (name, o, sec, yes, no = [], step, prep) => {
    world();
    put(o);
    begin();
    prep?.();
    const msg = new Set();
    await tick(sec, (t) => {
      step?.(t);
      for (const m of D.msg) msg.add(m[0]);
      if (els.warn && !els.warn.hidden) msg.add('#' + els.warn.textContent);
    });
    const all = [...heard, ...Object.keys(loops), ...msg],
      miss = yes.filter((k) => !all.includes(k)),
      extra = no.filter((k) => all.includes(k));
    if (miss.length || extra.length) bad++;
    console.log(
      (miss.length || extra.length ? 'WRONG ' : 'ok    ') +
        name +
        ' | ' +
        [...new Set(heard)].join(', ') +
        (Object.keys(loops).length ? ' | loops ' + Object.keys(loops) : '') +
        ' | ' +
        [...msg].join(', ') +
        (miss.length ? ' | MISSING ' + miss : '') +
        (extra.length ? ' | TOO MUCH ' + extra : ''),
    );
  };
  const land = { flap: 0.67, flapSet: 0.67, gear: 1, gearSet: 1, thr: 0.3 },
    ALL = [
      'pullup',
      'sink',
      'gear',
      'flaps',
      'tooterr',
      'bank',
      'stall',
      'dont',
      'gs',
      'cterr',
      'cobst',
      'bell',
      'clack',
      'shaker',
      'siren',
      'cabin',
      'apd',
      'traffic',
    ];
  await T('level flight at 3000 ft: silence', { y: 900 }, 20, [], ALL);
  await T(
    'ordinary approach: only heights',
    { y: 420, sink: 3.6, v: 76, S: land },
    116.5,
    ['a1000', 'a500', 'appmin', 'min', 'a200', 'a100', 'a50', 'a10'],
    ALL,
  );
  await T('from 2600 ft', { y: 800, sink: 6 }, 10, ['a2500'], ALL);
  await T('sink rate', { y: 600, sink: 21 }, 5, ['sink', 'SINK RATE'], ['pullup']);
  await T('dive: pull up', { y: 600, sink: 45 }, 5, ['pullup', 'PULL UP', '#PULL UP']);
  await T(
    'mountain ahead',
    { x: 0, z: -4000, y: 300, h: 0, v: 130 },
    23,
    ['cterr', 'terpull', 'pullup', 'TERRAIN'],
    ['cobst'],
  );
  await T(
    'building ahead',
    { y: 200, v: 120 },
    17,
    ['cobst', 'obspull', 'pullup', 'OBSTACLE'],
    ['cterr'],
    null,
    () => (g.TOWERS = (x) => (x < 3800 && x > 3700 ? 300 : 0)),
  );
  await T('too low, gear', { y: 200, sink: 3, v: 85, S: { flap: 0.67 } }, 30, ['gear', 'TOO LOW GEAR']);
  await T(
    'too low, flaps',
    { y: 110, sink: 3, v: 78, S: { flap: 0.33, gear: 1, gearSet: 1 } },
    25,
    ['flaps', 'TOO LOW FLAPS'],
    ['gear'],
  );
  await T('too low, terrain', { y: 250, v: 128 }, 4, ['tooterr'], ['gear']);
  await T(
    "take-off, then sinking: don't sink",
    { y: 0, v: 85, S: { gnd: !0, flap: 0.33, flapSet: 0.33, gear: 1, gearSet: 1, thr: 0.95 } },
    22,
    ['dont'],
    ['gear', 'tooterr', 'siren'],
    (t) => {
      if (t > 1) {
        S.gnd = !1;
        S.vel.y = t < 9 ? 9 : -4;
        S.gear = t > 4 ? 0 : 1;
        S.gearSet = 0;
      }
    },
  );
  await T('bank angle', { y: 900, S: { bank: 0.7 } }, 3, ['bank'], []);
  await T('bank 30 degrees: silence', { y: 900, S: { bank: 0.52 } }, 3, [], ['bank']);
  await T('below the glide slope', { y: 200, sink: 3, v: 78, S: land }, 8, ['gs'], [], () => (D.ils = { gs: 1.8 }));
  D.ils = null;
  await T('stall', { y: 900, v: 60, S: { al: 0.3 } }, 4, ['stall', 'shaker', 'STALL']);
  await T('overspeed', { y: 900, v: 200 }, 4, ['clack', 'OVERSPEED']);
  await T('too fast for the flaps', { y: 900, v: 110, S: { flap: 1 } }, 4, ['clack']);
  await T('engine fire', { y: 900 }, 4, ['bell', 'FIRE ENG 2'], [], null, () => (Jet.eng[1].fire = 1));
  await T('engine fails', { y: 900 }, 4, ['tone caut', 'ENG 3 FAIL'], [], null, () => (Jet.eng[2].on = !1));
  await T(
    'engine fails on the take-off run',
    { y: 0, v: 50, S: { gnd: !0, flap: 0.33, gear: 1, thr: 0.9 } },
    4,
    ['engfail'],
    [],
    null,
    () => (Jet.eng[2].on = !1),
  );
  await T(
    'hole at 14000 ft: cabin altitude',
    { y: 4300 },
    9,
    ['cabin', 'CABIN ALTITUDE'],
    [],
    null,
    () => (Dm.hole = Pr.on = 1),
  );
  await T(
    'hole at 3000 ft: no horn',
    { y: 900 },
    9,
    ['CABIN PRESS LOSS'],
    ['cabin'],
    null,
    () => (Dm.hole = Pr.on = 1),
  );
  await T(
    'hydraulics leak',
    { y: 900 },
    6,
    ['tone caut', 'HYD QTY LOW 3', 'HYD PRESS SYS 3'],
    [],
    (t) => (Tb.h = 1 - t * 0.1),
    () => (Tb.cur = 'hyd'),
  );
  await T(
    'tail torn off',
    { y: 900 },
    4,
    ['tone warn', 'RUDDER FAIL', 'HYD PRESS SYS 2', 'AUTOPILOT DISC', 'apd'],
    [],
    null,
    () => ((Jet.parts.fin.userData.on = 0), (S.bad = 1)),
  );
  await T('fuel low', { y: 900 }, 4, ['tone caut', 'FUEL QTY LOW'], [], null, () => (Fu.q = [0.1, 0.1, 0.1]));
  await T('all engines off', { y: 900 }, 4, ['ELEC AC BUS 1-4', 'FUEL PRESS 1-4'], [], null, () => {
    Fu.dry = 1;
    for (const e of Jet.eng) e.on = !1;
  });
  await T('take-off without flaps', { y: 0, v: 5, S: { gnd: !0, gear: 1, thr: 0.9 } }, 3, ['siren', 'CONFIG FLAPS']);
  await T('take-off with spoilers', { y: 0, v: 5, S: { gnd: !0, gear: 1, flap: 0.33, thr: 0.9, spd: 1 } }, 3, [
    'siren',
    'CONFIG SPOILERS',
  ]);
  await T('take-off as it should be', { y: 0, v: 5, S: { gnd: !0, gear: 1, flap: 0.33, thr: 0.9 } }, 3, [], ALL);
  await T('landing flaps, gear up', { y: 400, v: 80, S: { flap: 1 } }, 3, ['siren', 'CONFIG GEAR']);
  await T('wind shear', { y: 300 }, 5, ['windshear', 'WINDSHEAR'], [], null, () => (Tb.cur = 'wind'));
  await T('door', { y: 900 }, 4, ['tone caut', 'DOOR ENTRY L2'], [], null, () => {
    Dm.J = [['hull', -3.2, 0.5, -15.2, 1, { h: 1 }]];
    Dm.n = 1;
  });
  await T(
    'door opened by the game',
    { y: 0, v: 0, S: { gnd: !0, thr: 0 } },
    4,
    ['DOOR ENTRY L1'],
    [],
    null,
    () => (Warn.open = { L1: 1 }),
  );
  const plane = (dy, vx = 110, x = 2000, vy = 0) =>
    (Lv.P = [{ x, y: S.pos.y + dy, z: 0, vx, vz: 0, vy, w: 0, o: null }]);
  await T('traffic, 200 m higher', { y: 900 }, 16, ['traffic', 'TRAFFIC'], ['climb', 'desc'], null, () => plane(210));
  await T(
    'collision course: climb',
    { y: 900 },
    30,
    ['traffic', 'climb', 'clear', 'TCAS CLIMB'],
    ['desc'],
    (t) => (S.vel.y = t > 9 && t < 16 ? 9 : 0),
    () => plane(-15),
  );
  await T(
    'collision course: descend',
    { y: 900 },
    30,
    ['desc', 'incdesc', 'clear'],
    ['climb'],
    (t) => (S.vel.y = t > 15 && t < 18 ? -10 : 0),
    () => plane(25),
  );
  await T('traffic passes far away', { y: 900 }, 25, [], ['traffic', 'climb'], null, () => {
    plane(20);
    Lv.P[0].z = 1500;
  });
  await T(
    'priority: pull up over everything',
    { y: 500, sink: 60, S: { bank: 1, al: 0 } },
    3,
    ['pullup'],
    ['bank', 'sink'],
  );
  await T(
    'arcade mode, 60 m over the city',
    { y: 60, v: 130, S: { gta: !0 } },
    40,
    [],
    ['pullup', 'gear', 'bell', 'cabin', 'siren'],
  );
  /* paused: nothing at all */
  world();
  put({ y: 600, sink: 45 });
  begin();
  await tick(2, null, { pause: 1 });
  console.log(heard.length < 2 ? 'ok    paused: silent' : (bad++, 'WRONG paused: ' + heard));
  /* every key that atc.js names must exist */
  const src = fs.readFileSync(G0 + 'atc.js', 'utf8').split('WHO = {')[1],
    keys = new Set([...src.matchAll(/'([a-z]{1,2}[A-Za-z]?\d{0,2}[A-Za-z]?)'/g)].map((m) => m[1]));
  const odd = [...keys].filter((k) => !Atc.T[k] && /\d/.test(k));
  console.log('names in atc.js without a line:', odd.join(' ') || 'none');
  const used =
    src +
    ' ' +
    Object.keys(Atc.T)
      .filter((k) => /r$|[LYHW]$|t$|p$/.test(k))
      .join(' ');
  console.log(
    'lines never named:',
    Object.keys(Atc.T)
      .filter(
        (k) =>
          !src.includes("'" + k + "'") &&
          !/^([RKM]\d|c\d|b\d|z[HLY]|w\d|x\d|(ho|hi|wl)[HLY])/.test(k) &&
          !(/[rt2LYW]$/.test(k) && src.includes("'" + k.replace(/([LY]r|[rtLYW])$/, '') + "'")),
      )
      .join(' ') || 'none',
  );
  console.log(bad ? bad + ' WRONG' : 'all alarms right');
  void used;
})();
