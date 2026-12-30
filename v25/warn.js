/* Everything that warns in the cockpit: ground proximity (all modes of the real computer), traffic (TCAS), stall, overspeed, fire, configuration,
   and the list of messages on the engine display. Heights and speeds are those of the real 747-400.
   Two rules: one voice at a time, the more important one interrupts (PR); and nothing sounds while the game stands still or after a crash. */
const Warn = {
  cd: {},
  lastRA: 0,
  l0: 0,
  loud: !1 /* a bell, horn or clacker is sounding: the radio waits */,
  open: {} /* doors opened by other parts of the game: Warn.open.L1 = 1 */,
  log: [] /* for tests: [time, what] */,
};
{
  /* the big line on the screen, Chinese and English */
  const TX = {
    pull: ['拉起来', 'PULL UP'],
    wind: ['风切变！加满油门', 'WINDSHEAR, FULL POWER'],
    stall: ['失速！松开 ↓，加满油门', 'STALL! RELEASE ↓, FULL THRUST'],
    terr: ['前面是山', 'TERRAIN AHEAD'],
    obst: ['前方障碍物', 'OBSTACLE AHEAD'],
    climb: ['有飞机靠近，爬升', 'TRAFFIC: CLIMB'],
    desc: ['有飞机靠近，下降', 'TRAFFIC: DESCEND'],
    low: ['离地太近', 'TOO LOW, TERRAIN'],
    gear: ['没放起落架', 'TOO LOW, GEAR'],
    flaps: ['襟翼不够', 'TOO LOW, FLAPS'],
    sink: ['下沉太快', 'SINK RATE'],
    dont: ['刚起飞，不要掉高度', "DON'T SINK"],
    gs: ['低于下滑道', 'BELOW GLIDESLOPE'],
    fire: ['发动机起火，按 X', 'ENGINE FIRE, PRESS X'],
    cabin: ['客舱失压，下降', 'CABIN ALTITUDE, DESCEND'],
    cfgF: ['襟翼没放好，不能起飞', 'CONFIG FLAPS'],
    cfgS: ['减速板没收', 'CONFIG SPOILERS'],
    cfgB: ['刹车没松', 'CONFIG PARKING BRAKE'],
    cfgG: ['起落架没放', 'CONFIG GEAR'],
    ap: ['自动驾驶断开', 'AUTOPILOT DISCONNECTED'],
    over: ['超速', 'OVERSPEED'],
    bank: ['坡度太大', 'BANK ANGLE'],
    traf: ['附近有飞机', 'TRAFFIC'],
    lock: ['被锁定', 'RADAR LOCK'],
    msl: ['导弹！按 F', 'MISSILE, PRESS F'],
  };
  /* who may interrupt whom, in the order of the real warning computer */
  const PR = {
    windshear: 9.6,
    pullup: 9.4,
    msl: 9.5,
    brk: 9.5,
    locked: 8.6,
    shoot: 6,
    terpull: 9.3,
    obspull: 9.2,
    stall: 9,
    engfail: 8.2,
    terrain: 7.9,
    obstacle: 7.8,
    min: 7.6,
    cterr: 7.4,
    cobst: 7.3,
    tooterr: 7,
    call: 6.8,
    gear: 6.6,
    flaps: 6.5,
    sink: 6.4,
    dont: 6.3,
    gs: 6.2,
    appmin: 6.1,
    bank: 6,
    climb: 5.8,
    desc: 5.8,
    incclimb: 5.9,
    incdesc: 5.9,
    leveloff: 5.7,
    clear: 5.6,
    traffic: 5.5,
  };
  /* these are only read out; a radio call gets quiet for them, but goes on */
  Warn.soft = (k) => /^(a\d|min|appmin|clear|traffic|bank|gs|k80|v1|rot|pos)/.test(k || '');
  const LOOPS = ['bell', 'clack', 'shaker', 'siren', 'scrape', 'apd', 'cabin'],
    FT = 3.281,
    zh = () => document.documentElement.lang[0] === 'z';
  let W = {},
    E = {},
    tc = { st: 0 };
  Warn.reset = () => {
    Warn.cd = {};
    Warn.lastRA = 0;
    Warn.loud = !1;
    Warn.w0 = '';
    Warn.l0 = 0;
    Warn.t = -99;
    W = { t: 0, tk: 0, mx: 0, old: '', bell: 0, fires: [], beep: 0, ca: 0, ov: 0, dn: -1, doors: [] };
    E = {};
    tc = { st: 0 };
    const D = G.D;
    if (D) D.pull = D.stall = D.shear = !1;
    if (D) D.tcas = '';
    for (const k of LOOPS) Snd.loop(k, 0);
    const e = document.getElementById('warn');
    if (e) e.hidden = !0;
  };
  const note = (k) => {
    Warn.log.push([+G.t.toFixed(1), k]);
    if (Warn.log.length > 300) Warn.log.shift();
  };
  /* says it, unless something more important is speaking or the captain is shouting to brace; g: at least so long until the same again */
  const say = (k, g = 0, v = 1) => {
    if ((Warn.cd[k] || 0) > G.t || Atc.hot?.()) return !1;
    if (!Snd.say(k, PR[k] ?? PR.call, v)) return !1;
    Warn.cd[k] = G.t + g;
    note(k);
    return !0;
  };
  /* says it when it begins, and again only when it has become clearly worse (b: how bad), as the real computer does. g: pause in between */
  const esc = (k, on, b, f = 1.25, g = 2.5) => {
    const e = (E[k] ??= { b: 0, t: 0 });
    if (!on) {
      if (e.b && G.t - e.t > 1.5) e.b = 0;
      return;
    }
    e.t = G.t;
    if (!(e.b && b < e.b * f) && say(k, g)) e.b = b;
  };
  /* mountain or building: what the flight path will hit */
  const isTerrain = (s) => {
    const x = S.pos.x + S.vel.x * s,
      z = S.pos.z + S.vel.z * s,
      w = (8 + s * 3) / Math.max(S.V, 1);
    for (const o of [0, -w, w]) if (City.ground(x - S.vel.z * o, z + S.vel.x * o) > GY + 25) return !0;
    return !1;
  };
  /* ================= traffic: everybody else with a transponder ================= */
  const tcas = (ra) => {
    let bT = 99,
      bR = 99,
      hit = null;
    const p = S.pos,
      v = S.vel;
    const one = (x, y, z, vx, vy, vz) => {
      const dx = x - p.x,
        dy = y - p.y,
        dz = z - p.z,
        r = Math.hypot(dx, dz);
      if (r > 9000 || Math.abs(dy) > 900) return;
      const ux = vx - v.x,
        uz = vz - v.z,
        c = -(ux * dx + uz * dz) / Math.max(r, 1),
        hm = Math.abs(dx * uz - dz * ux) / Math.max(Math.hypot(ux, uz), 1);
      /* seconds until it is there, counted from a safe distance on */
      const tau = (d) => (r < d ? (c > -5 ? 0 : 99) : c > 2 ? (r - (d * d) / r) / c : 99),
        a = tau(555),
        b = tau(370),
        yc = (t) => dy + (vy - v.y) * Math.min(t, 20);
      if (a < 25 && hm < 900 && Math.min(Math.abs(yc(a)), Math.abs(dy)) < 260) bT = Math.min(bT, a);
      if (b < 15 && hm < 560 && Math.abs(yc(b)) < 185 && b < bR) {
        bR = b;
        hit = { dy, yc: yc(b), t: b };
      }
    };
    for (const h of Lv.H || []) if (h.on && !h.fall) one(h.x, h.y, h.z, Math.cos(h.a) * h.v, 0, Math.sin(h.a) * h.v);
    for (const q of Ax.P || [])
      if (q.on && !q.hit && q.y > GY + 60) one(q.x, q.y, q.z, q.vx || 0, q.vy || 0, q.vz || 0);
    for (const q of Lv.P || [])
      if (!(q.w > 0) && !q.o && q.y > GY + 60) one(q.x, q.y, q.z, q.vx || 0, q.vy || 0, q.vz || 0);
    const t = G.t;
    /* close to the ground it gives no orders, very close it says nothing */
    if (hit && ra > 300 && !S.bad) {
      tc.lt = t;
      if (tc.st < 2) {
        tc.st = 2;
        tc.t = t;
        tc.inc = 0;
        tc.ok = 0;
        /* away from it; downward only with room below */
        tc.up = hit.yc > 0 ? (ra > 520 ? 0 : 1) : 1;
        tc.said = 0;
        Atc.ev?.('ra');
      }
    } else if (bT < 99 && tc.st < 1 && !S.bad) {
      tc.st = 1;
      tc.t = t;
      tc.said = 0;
    }
    if (bT < 99) tc.la = t;
    if (tc.st === 2) {
      const k = tc.up ? 'climb' : 'desc';
      if (!tc.said) tc.said = say(k, 6) ? 1 : 0;
      else if (!tc.inc && t - tc.t > 4 && (tc.up ? S.vel.y < 5 : S.vel.y > -5))
        tc.inc = say(tc.up ? 'incclimb' : 'incdesc', 6) ? 1 : 0;
      if (tc.said && !tc.ok && t - tc.lt > 1 && t - tc.t > 3) tc.ok = say('leveloff', 6) ? 1 : 0;
      if (t - tc.lt > 3.5 && t - tc.t > 5) {
        tc.st = 0;
        tc.wait = t + 12;
        if (ra > 150) say('clear');
        Atc.ev?.('clear');
      }
    } else if (tc.st === 1) {
      if (!tc.said && ra > 150 && !(tc.wait > t)) tc.said = say('traffic', 20) ? 1 : 0;
      if (t - (tc.la || 0) > 5) tc.st = 0;
    }
    return tc.st;
  };
  Warn.tcas = () => tc;
  /* ================= doors: torn open by a hit, or opened by the game ================= */
  const DOOR = [8.6, 17.8, 28.4, 41.8, 57.2];
  const doors = () => {
    if (W.dn !== Dm.n) {
      W.dn = Dm.n;
      const L = (W.doors = []);
      for (let i = 0; i < Dm.n; i++) {
        const j = Dm.J?.[i];
        if (!j || j[0] !== 'hull' || !(j[5].h > 0.5) || j[2] > 3.2 || j[2] < -1.6) continue;
        DOOR.forEach((s, n) => {
          const k = (j[1] < 0 ? 'L' : 'R') + (n + 1);
          if (Math.abs(j[3] + 33 - s) < 0.9 + j[4] && Math.abs(j[1]) > 1.5 && !L.includes(k)) L.push(k);
        });
      }
    }
    return W.doors;
  };
  /* what the aircraft may fly at most: flaps, gear, sound */
  const limit = () => {
    const f = S.flap,
      a = 340.3 * Math.sqrt(1 - 2.2558e-5 * clamp(S.pos.y, 0, 11000));
    let v = Math.min(365, 0.92 * a * 1.9438);
    v = Math.min(v, f > 0.8 ? 180 : f > 0.5 ? 230 : f > 0.25 ? 240 : f > 0.08 ? 260 : f > 0.02 ? 280 : 999);
    if (S.gear > 0.02) v = Math.min(v, S.gear > 0.97 ? 320 : 275);
    return v;
  };
  const CALLS = [
    [2500, 'a2500'],
    [1000, 'a1000'],
    [500, 'a500'],
    [400, 'a400'],
    [320, 'appmin'],
    [300, 'a300'],
    [235, 'min'],
    [200, 'a200'],
    [100, 'a100'],
    [50, 'a50'],
    [40, 'a40'],
    [30, 'a30'],
    [20, 'a20'],
    [10, 'a10'],
  ];
  /* ================= twenty times a second ================= */
  Warn.step = () => {
    const D = G.D;
    if (!(G.t - (Warn.t ?? -99) >= 0.045)) return; /* also: the game is paused */
    /* pushed back and rolling out by itself (ride.js): nothing to warn of */
    if (typeof Rd !== 'undefined' && Rd.on) {
      Warn.t = G.t;
      D.msg = [];
      return;
    }
    const dt = Math.min(0.2, G.t - Warn.t);
    Warn.t = G.t;
    W.t ??= 0;
    W.t += dt;
    const ra = D.ra,
      rf = ra * FT,
      vs = S.vel.y,
      fpm = -vs * 196.85,
      kt = D.kt,
      air = !S.gnd,
      gta = S.gta,
      fly = air && kt > 60,
      up = S.gear < 0.9,
      land = !up && S.flap > 0.55;
    let w = '',
      lv = 0;
    const set = (k, l) => {
        if (l > lv) {
          lv = l;
          w = k;
        }
      },
      M = [];
    /* ---------- somebody aims at her: the sounds come from f22tone.js ---------- */
    if (Fj.hero);
    else if (Ic.th === 3) set('msl', 3.5);
    else if (Ic.th === 2) set('lock', 2);
    /* ---------- stall: the stick shakes before the wing lets go ---------- */
    D.stall = air && (S.al > mix(0.205, 0.225, S.flap) || S.st > 0.3) && kt > 60;
    Snd.loop('shaker', D.stall ? 0.75 : 0);
    if (D.stall) {
      set('stall', 3);
      if (ra > 25) say('stall', 2.8);
    }
    /* ---------- wind shear: once, with its siren, above everything else ---------- */
    D.shear = Tb.cur === 'wind' && air && ra < 460;
    if (D.shear) {
      set('wind', 4);
      say('windshear', 9);
    }
    /* ---------- ground proximity ---------- */
    if (S.gnd) {
      W.tk = 1;
      W.mx = S.pos.y;
      W.low = 0;
    } else {
      if (land && rf < 245) W.low = 1;
      /* going around counts as a take-off */
      if (W.low && vs > 2 && (up || S.thr > 0.75)) {
        W.tk = 1;
        W.low = 0;
        W.mx = S.pos.y;
      }
      if (rf > 1500) W.tk = W.low = 0;
    }
    D.pull = !1;
    let ah = 99;
    if (fly) {
      const rw = land && Atc.lined();
      /* the last stretch before a runway: masts and hangars beside it are no reason to shout */
      if ((W.n = (W.n || 0) + 1) & 1 || W.ah === undefined) W.ah = rw && rw.al < 3000 ? 99 : S.ahead();
      ah = D.ah = W.ah;
      /* how fast one may sink at this height, first and second line (feet, feet a minute). The arcade aircraft turns a dive round much faster */
      const k = gta ? 1.7 : 1,
        l1 = Math.max(964, (rf + 572) / 0.6035) * k,
        l2 = Math.max(1482, rf < 284 ? (rf + 1620) / 1.1133 : (rf + 400) / 0.4) * k,
        near = gta ? 3.4 : 8,
        far = gta ? 6.5 : 14,
        hard = rf < 2450 && rf > 8 && fpm > l2;
      if (ah < near || hard) {
        D.pull = !0;
        set('pull', 4);
        /* says once what is in the way, then only the order */
        const g = isTerrain(ah < 30 ? ah : ra / Math.max(1, -vs)),
          o = g ? 'terpull' : 'obspull';
        if (ah < near && ah > near * 0.35 && (Warn.cd[o] || 0) < G.t) say(o, 20);
        else say('pullup', gta ? 1.1 : 0.25);
      } else if (ah < far) {
        const g = isTerrain(ah);
        set(g ? 'terr' : 'obst', 3);
        esc(g ? 'cterr' : 'cobst', !0, 1 / ah, 2.2, 7);
      } else {
        const toga = W.tk,
          loss = toga ? (W.mx = Math.max(W.mx, S.pos.y)) - S.pos.y : 0,
          kg = gta ? 14 : 3;
        let q = '';
        /* 4: too low for the way she is set up */
        if (!toga && !(rw && land)) {
          const hi = clamp((kt - 190) / 60, 0, 1) * 500 + 500,
            h2 = clamp((kt - 159) / 91, 0, 1) * 755 + 245;
          if (up && rf < hi) q = kt < 190 ? 'gear' : 'low';
          else if (!up && S.flap < 0.55 && rf < h2) q = kt < 159 ? 'flaps' : 'low';
        }
        /* 3: losing height right after the take-off */
        if (!q && toga && rf > 30 && loss > 1.65 + 0.092 * ra && vs < -0.5) q = 'dont';
        /* 1: sinking too fast */
        if (rf < 2450 && rf > 8 && fpm > l1) q = q === 'low' ? q : 'sink';
        /* 5: below the beam */
        const gd = D.ils && !up && !toga && rf < 1000 && rf > 30 && vs < 2 ? D.ils.gs : 0;
        if (!q && gd > 1.3) q = 'gs';
        esc('tooterr', q === 'low', 1 / rf, 1.25, kg * 1.5);
        esc('gear', q === 'gear', 1 / rf, 1.25, kg);
        esc('flaps', q === 'flaps', 1 / rf, 1.25, kg);
        esc('dont', q === 'dont', loss, 1.2, kg);
        if (q === 'sink') say('sink', gta ? 4 : 1.7);
        /* flying low for fun: the line on the screen goes away again after a few seconds */
        if (q === 'low' && gta) W.lo = (W.lo || 0) + dt;
        else W.lo = 0;
        if (q && W.lo < 4) set(q, q === 'gs' ? 1 : 2);
        if (q === 'gs')
          say('gs', gd > 2 && rf < 300 ? 1.8 : clamp(6 - gd * 1.4, 2.2, 5), gd > 2 && rf < 300 ? 1 : 0.42);
      }
      /* 6: bank angle, less and less of it close to the ground */
      const b = Math.abs(D.bank) / DEG,
        bl = (rf > 130 ? 35 : rf > 30 ? 10 + ((rf - 30) / 100) * 25 : 10) * (gta ? 1.4 : 1);
      if (b > bl) set('bank', 2);
      esc('bank', b > bl, b / bl, 1.2, gta ? 9 : 2);
      const t = tcas(ra);
      D.tcas = t > 1 ? (tc.up ? 'CLIMB' : 'DESCEND') : t ? 'TRAFFIC' : '';
      if (t > 1) set(tc.up ? 'climb' : 'desc', 3);
      else if (t) set('traf', 1);
      if (t) M.push(t > 1 ? ['TCAS ' + D.tcas, 2, 1] : ['TRAFFIC', 1, 1]);
    } else {
      D.tcas = '';
      tc.st = 0;
    }
    /* ---------- heights, read out on the way down ---------- */
    if (air && vs < 0 && !D.pull)
      for (const [f, k] of CALLS)
        if (Warn.lastRA * FT > f && rf <= f) {
          if ((k[0] === 'a' && k[1] !== 'p') || land) if (S.gear > 0.5 || f > 900) W.co = [k, G.t];
          break;
        }
    if (W.co) {
      if (G.t - W.co[1] > 0.7 || say(W.co[0])) W.co = null;
    }
    Warn.lastRA = ra;
    /* ---------- too fast ---------- */
    const vm = (D.vmo = limit()),
      ov = kt > vm + 5;
    D.vs1 = mix(172, 112, Math.min(1, S.flap * 1.25)) * Math.sqrt(Math.max(1, Math.min(1.6, Math.abs(S.g) || 1)));
    W.ov = ov ? W.ov + dt : 0;
    if (ov) set('over', 2);
    /* in the arcade mode one flies like that all the time: after a few seconds it only ticks quietly */
    const clk = ov ? (gta ? mix(0.55, 0.07, ss(3, 6, W.ov)) : 0.6) : 0;
    Snd.loop('clack', clk);
    /* ---------- fire: the bell rings for each new one until it is silenced ---------- */
    let fire = 0,
      dead = 0;
    Jet.eng.forEach((e, i) => {
      const n = i + 1,
        gone = !e.p.userData.on;
      if (e.fire > 0.5 && !gone) {
        fire++;
        if (!W.fires[i]) {
          W.fires[i] = 1;
          W.bell = G.t + 9;
          note('bell');
        }
        M.push(['FIRE ENG ' + n, 2, 1]);
      } else {
        W.fires[i] = 0;
        if (e.fire > 0 && !gone) M.push(['ENG ' + n + ' OVHT', 1]);
      }
      if (gone || !e.on) {
        dead++;
        M.push(gone ? ['ENG ' + n + ' LOST', 2] : ['ENG ' + n + (e.out ? ' SHUTDOWN' : ' FAIL'), 1]);
        /* on the take-off run it is called out, up to the decision speed */
        if (S.gnd && !S.down && kt > 65 && kt < 136) esc('engfail', !0, dead, 1.01, 5);
      } else if (e.srg > 0) M.push(['ENG ' + n + ' EGT', 1]);
    });
    const bell = fire && W.bell > G.t ? (Snd.busy() ? 0.1 : 0.36) : 0;
    if (fire) set('fire', 2);
    Snd.loop('bell', bell);
    /* ---------- autopilot: thrown out by the first real damage ---------- */
    if (S.bad && !W.bad) {
      W.bad = 1;
      W.ap = G.t + 2.8;
      note('apd');
    } else if (!S.bad) W.bad = W.ap = 0;
    const apd = W.ap > G.t;
    Snd.loop('apd', apd ? 0.26 : 0);
    if (W.ap + 6 > G.t && W.ap) M.push(['AUTOPILOT DISC', 2, 1]);
    if (apd) set('ap', 1);
    /* ---------- the air in the cabin: with a hole it soon is as thin as outside. The horn at ten thousand feet ---------- */
    const hole = Pr.on || Dm.hole;
    W.ca += ((hole ? D.alt : Math.max(0, D.alt * 0.178)) - W.ca) * (1 - Math.exp(-dt * (hole ? 0.7 : 0.05)));
    D.cab = W.ca;
    const ca = air && W.ca > 10000;
    if (ca && !W.cab) {
      W.cab = G.t + 14;
      note('cabin');
    } else if (!ca) W.cab = 0;
    const horn = ca && W.cab > G.t;
    Snd.loop('cabin', horn ? 0.13 : 0);
    if (ca) {
      set('cabin', 3);
      M.push(['CABIN ALTITUDE', 2, 1]);
    } else if (hole && air) M.push(['CABIN PRESS LOSS', 1]);
    /* ---------- she is not set up for what he is doing: the wailer ---------- */
    let cfg = '';
    if (S.gnd && !S.down && !S.belly && S.thr > 0.6 && kt < 130) {
      if (S.flap < 0.25 || S.flap > 0.8) cfg = 'F';
      else if (S.spd > 0.1) cfg = 'S';
      else if (S.brk > 0.3) cfg = 'B';
      W.cT = cfg ? (W.cT || 0) + dt : 0;
      if (W.cT < 0.6) cfg = '';
    } else if (
      fly &&
      S.gear < 0.97 &&
      S.gearSet < 0.5 &&
      !W.tk &&
      kt < 230 &&
      ((S.flap > 0.8 && !rwUp()) || (rf < 800 && S.thr < 0.08 && vs < 0))
    )
      cfg = 'G';
    if (cfg) {
      set('cfg' + cfg, 2);
      M.push(['CONFIG ' + { F: 'FLAPS', S: 'SPOILERS', B: 'PARK BRK', G: 'GEAR' }[cfg], 2, 1]);
      if (W.cfg !== cfg) note('config ' + cfg);
    }
    W.cfg = cfg;
    Snd.loop('siren', cfg ? (Snd.busy() ? 0.06 : 0.3) : 0);
    Snd.loop('scrape', S.scr * 0.8);
    if (ov) M.push(['OVERSPEED', 2, 1]);
    /* ---------- the rest of the list ---------- */
    const P = Jet.parts,
      off = (k) => !P[k].userData.on;
    if (off('woL') || off('wiL')) M.push(['L WING DAMAGE', 2]);
    if (off('woR') || off('wiR')) M.push(['R WING DAMAGE', 2]);
    if (off('fin')) M.push(['RUDDER FAIL', 2]);
    if (off('stL')) M.push(['L ELEV FAIL', 2]);
    if (off('stR')) M.push(['R ELEV FAIL', 2]);
    /* the four hydraulic systems: 1 and 4 lose their pipes with the wings, 2 and 3 with the tail, 3 when it leaks by itself */
    const leak = Tb.cur === 'hyd',
      hy = [off('wiL') || off('woL'), off('fin'), off('fin') || (leak && Tb.h < 0.7), off('wiR') || off('woR')];
    if (leak) M.push(['HYD QTY LOW 3', 1]);
    hy.forEach((v, i) => v && M.push(['HYD PRESS SYS ' + (i + 1), 1]));
    if (Fu.dry) M.push(['FUEL PRESS 1-4', 1]);
    else if (Fu.level() < 0.12) M.push(['FUEL QTY LOW', 1]);
    if (Math.abs(Fu.q[0] - Fu.q[2]) > 0.12) M.push(['FUEL IMBALANCE', 1]);
    if (dead === 4) M.push(['ELEC AC BUS 1-4', 1], ['BAT DISCH MAIN', 1]);
    if (Tb.cur === 'flap') M.push(['FLAPS DRIVE', 1]);
    if (Tb.cur === 'gear' && Tb.said) M.push(['GEAR DISAGREE', 1]);
    if (S.crk) M.push(['WINDOW DAMAGE', 1]);
    for (const k of doors()) M.push(['DOOR ENTRY ' + k, 1]);
    for (const k in Warn.open) if (Warn.open[k]) M.push(['DOOR ENTRY ' + k, 1]);
    if (S.spd > 0.05) {
      const bad = air && (rf < 800 || S.flap > 0.6 || S.thr > 0.35);
      M.push(['SPEEDBRAKES EXT', 1, bad ? 0 : 1]);
    }
    if (!S.assist) M.push(['FLT CTRL DIRECT', 1, 1]);
    /* something new: four quick beeps, or the two-tone siren when it is red. What has its own sound (third number) stays quiet here */
    {
      let n = 0,
        a = '|';
      for (const m of M) {
        if (m[2]) continue;
        a += m[0] + '|';
        if (!W.old.includes('|' + m[0] + '|')) n = Math.max(n, m[1]);
      }
      /* while something louder is going on it waits, and beeps then */
      if (!n) W.old = a;
      else if (G.t > W.beep && !Snd.busy()) {
        W.old = a;
        W.beep = G.t + 2.5;
        Snd.tone(n > 1 ? 'warn' : 'caut');
        note(n > 1 ? 'warn tone' : 'beeper');
      }
    }
    /* altitude alert: a chord before the height the controller gave */
    if (Atc.alt && !W.alt && vs > 1 && Atc.alt - D.alt < 900) {
      W.alt = 1;
      Snd.tone('alt');
    }
    /* what the ground computer shouts stands on top of the list as well */
    const G1 = {
      pull: 'PULL UP',
      wind: 'WINDSHEAR',
      stall: 'STALL',
      terr: 'TERRAIN',
      obst: 'OBSTACLE',
      low: 'TOO LOW TERRAIN',
      gear: 'TOO LOW GEAR',
      flaps: 'TOO LOW FLAPS',
      sink: 'SINK RATE',
      dont: 'DONT SINK',
      gs: 'GLIDESLOPE',
      bank: 'BANK ANGLE',
    }[w];
    if (G1) M.unshift([G1, lv > 2 ? 2 : 1, 1]);
    M.sort((a, b) => b[1] - a[1]);
    D.msg = M;
    Warn.loud = bell > 0.2 || apd || horn || cfg !== '' || clk > 0.3 || D.stall;
    if (lv !== Warn.l0 || w !== Warn.w0) {
      Warn.l0 = lv;
      Warn.w0 = w;
      const e = document.getElementById('warn');
      e.hidden = !lv;
      e.textContent = w ? TX[w][zh() ? 0 : 1] : '';
      e.className = 'v' + Math.min(lv, 4);
    }
  };
  /* flaps for landing already out while she climbs away again */
  const rwUp = () => S.vel.y > 1;
  Warn.TX = TX;
  Warn.PR = PR;
}
