/* Help is on its way: fire engines, police cars and ambulances come down the streets to a crash, other cars pull over,
   crews get out, hoses play on the flames until they are out, medics go to whoever is lying in the street. */
const Rs = { L: [], t: 0, on: 0 };
{
  const rn = () => Math.random() - 0.5,
    P = V3(),
    v0 = V3(),
    v1 = V3(),
    Y = V3(0, 1, 0);
  let left = [],
    sq = 0,
    seq = 0;
  const FIRE = 7,
    AMB = 11,
    POL = 14,
    ORDER = [FIRE, POL, FIRE, AMB, POL, FIRE, AMB, FIRE, AMB, POL],
    MS = { 7: 9500, 11: 2900, 14: 1700 };
  Rs.reset = () => {
    Rs.L.length = 0;
    Rs.t = 0;
    Rs.on = 0;
    left = [];
    Snd.sirens?.([]);
  };
  const add = (r) => {
    const k = ORDER[seq++ % ORDER.length],
      t = Cars.T[k],
      yaw = Math.atan2(r.dx, r.dz),
      q = Math.random();
    if (Cars.D.length >= 370) {
      const i = Cars.D.findIndex((c) => c.mode === 0 && !c.em && Math.hypot(c.x - P.x, c.z - P.z) > 150);
      if (i < 0) return;
      Cars.D.splice(i, 1);
    }
    const c = {
      k,
      q,
      t,
      x: r.x,
      y: GY,
      z: r.z,
      dx: r.dx,
      dz: r.dz,
      yaw,
      qx: 0,
      qy: Math.sin(yaw / 2),
      qz: 0,
      qw: Math.cos(yaw / 2),
      vx: 0,
      vy: 0,
      vz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      sp: 14,
      mode: 0,
      re: 1e9,
      ro: 0,
      cr: [0, 0, 0, 0],
      fl: 0,
      gl: 0,
      hz: 0,
      bn: 0,
      m: MS[k],
      hx: t.W / 2,
      hy: t.H / 2,
      hl: t.L / 2,
      sl: 0,
      wl: 15,
      id: -2,
      em: { ...r, lat: 0, s: 0, st: 0, t: 0, w: 0, n: seq },
    };
    Cars.D.push(c);
    Rs.L.push(c);
  };
  /* ways in: along the lanes that pass the crash, or straight over open ground at the airport */
  const plan = () => {
    const R = 430,
      out = [],
      L = Cars.lanesNear(P.x, P.z, R).filter((l) => !l.w && l.el < 2);
    for (const l of L) {
      const tc = (P.x - l.ox) * l.dx + (P.z - l.oz) * l.dz,
        dist = Math.abs(-(P.x - l.ox) * l.dz + (P.z - l.oz) * l.dx),
        t = clamp(tc, l.t0, l.t1),
        dd = Math.hypot(l.ox + l.dx * t - P.x, l.oz + l.dz * t - P.z);
      if (dd > 130) continue;
      const Rs0 = 62,
        te = t - Math.sqrt(Math.max(0, Rs0 * Rs0 - dist * dist)),
        ts = Math.max(l.t0 + 6, te - 330);
      if (te - ts < 55) continue;
      let ok = 1;
      for (let q = ts; q < te; q += 16) {
        const x = l.ox + l.dx * q,
          z = l.oz + l.dz * q;
        if (City.cls(x, z) < 1 || City.hit(x, GY + 1.5, z)) {
          ok = 0;
          break;
        }
      }
      if (ok)
        out.push({
          x: l.ox + l.dx * ts,
          z: l.oz + l.dz * ts,
          dx: l.dx,
          dz: l.dz,
          L: te - ts,
          dd,
          far: te - ts,
          road: 1,
        });
    }
    out.sort((a, b) => a.dd - b.dd - (a.far - b.far) * 0.1);
    if (out.length < 2) {
      const a0 = Math.random() * TAU;
      for (let i = 0; i < 20 && out.length < 6; i++) {
        const a = a0 + i * 2.4,
          c = Math.cos(a),
          s = Math.sin(a);
        let ok = 1,
          r = 60;
        for (; r < 390; r += 11) {
          const x = P.x + c * r,
            z = P.z + s * r;
          if (City.cls(x, z) < 1 || City.hit(x, GY + 1.5, z) || City.hit(x - s * 3, GY + 1.5, z + c * 3)) {
            ok = r > 190;
            break;
          }
        }
        if (!ok) continue;
        r = Math.min(r - 14, 380);
        out.push({ x: P.x + c * r, z: P.z + s * r, dx: -c, dz: -s, L: r - 52, dd: 0, far: r, road: 0 });
      }
    }
    if (!out.length) return [];
    const n = Math.min(9, out.length * 3),
      o = [];
    for (let i = 0; i < n; i++) {
      const r = out[i % out.length],
        j = (i / out.length) | 0;
      o.push({ ...r, L: r.L - j * 13, at: i * 1.7 + Math.random() * 1.5 + (i ? 1 : 0) });
    }
    return o;
  };
  Rs.start = (p) => {
    if (Rs.on || !Cars.T || G.level < 1) return;
    Rs.on = 1;
    P.copy(p);
    if (City.cls(P.x, P.z) < 1) {
      /* in the bay: from the nearest shore */ let b = null;
      for (let r = 20; r < 240 && !b; r += 20)
        for (let i = 0; i < 16; i++) {
          const x = p.x + Math.cos((i / 16) * TAU) * r,
            z = p.z + Math.sin((i / 16) * TAU) * r;
          if (City.cls(x, z) > 0) {
            b = [x, z];
            break;
          }
        }
      if (!b) return;
      P.set(b[0], GY, b[1]);
    }
    left = plan();
    seq = 0;
  };
  /* one vehicle: down the middle of the road if the lanes are full */
  Rs.drive = (c, dt) => {
    const e = c.em,
      ex = -c.dz,
      ez = c.dx;
    let go = e.L - e.s,
      stop = 0;
    e.t += dt;
    if (e.road) {
      let want = 1.75;
      /* others pull over */ for (const o of Cars.D) {
        if (o === c || o.dead) continue;
        const dx = o.x - c.x,
          dz = o.z - c.z,
          f = dx * c.dx + dz * c.dz;
        if (f < -4 || f > 46) continue;
        const l = dx * ex + dz * ez + e.lat - 1.75,
          al = Math.abs(l);
        if (al > 4.4) continue;
        const g = c.hl + o.hl;
        if (o.em) {
          if (f > 0 && al < 2.6 && f < g + 7) stop = 1;
          continue;
        }
        if (o.mode === 1 && al < 2.6 && f > 0 && f < g + 3) stop = 1;
        else if (o.mode !== 1 && al < 3.2) {
          const s = l >= 0 ? 1 : -1,
            m = dt * 1.5;
          o.x += ex * s * m;
          o.z += ez * s * m;
          if (o.mode === 2 && f > 0 && f < g + 2 && al < 2.2) stop = 1;
        }
      }
      const d = clamp(want - e.lat, -dt * 1.1, dt * 1.1) * Math.min(1, c.sp / 5);
      e.lat += d;
      c.x += ex * d;
      c.z += ez * d;
    } else
      for (const o of Rs.L)
        if (o !== c) {
          const dx = o.x - c.x,
            dz = o.z - c.z,
            f = dx * c.dx + dz * c.dz;
          if (f > 0 && f < c.hl + o.hl + 6 && Math.abs(dx * ex + dz * ez) < 3.4) stop = 1;
        }
    const nx = c.x + c.dx * (c.hl + 3),
      nz = c.z + c.dz * (c.hl + 3);
    if (Bd.pile(nx, nz) > GY + 0.5 || City.hit(nx, GY + 1, nz)) stop = 1;
    for (const b of Wr.B)
      if (b.on && Wr.on && Math.hypot(b.p.x - nx, b.p.z - nz) < Math.max(b.x[0], b.x[2]) + 4) stop = 1;
    const v = stop ? 0 : Math.min(17, Math.sqrt(Math.max(0, go - 1) * 2 * 3.2));
    c.sp += clamp(v - c.sp, -dt * (stop ? 11 : 6), dt * 3);
    c.x += c.dx * c.sp * dt;
    c.z += c.dz * c.sp * dt;
    e.s += c.sp * dt;
    c.ro += (c.sp * dt) / c.t.r;
    c.vx = c.dx * c.sp;
    c.vz = c.dz * c.sp;
    if (c.sp < 0.15 && (go < 4 || stop)) {
      e.w += dt;
      if (!e.st && e.w > 0.8) {
        e.st = 1;
        e.w = 0;
        e.t = 0;
        crew(c);
      }
    } else if (!e.st) e.w = 0;
  };
  /* they climb out: two at the hose, one looks after the pump; medics to the nearest who is lying down */
  const crew = (c) => {
    if (!Str.crew) return;
    const e = c.em,
      ex = -c.dz,
      ez = c.dx,
      n = c.k === FIRE ? 3 : 2,
      kd = c.k === FIRE ? 2 : c.k === AMB ? 3 : 4,
      D = Math.hypot(P.x - c.x, P.z - c.z) || 1,
      ux = (P.x - c.x) / D,
      uz = (P.z - c.z) / D;
    for (let i = 0; i < n; i++) {
      const s = i & 1 ? 1 : -1,
        x = c.x + ex * s * (c.hx + 0.7) + c.dx * (1 - i),
        z = c.z + ez * s * (c.hx + 0.7) + c.dz * (1 - i);
      let tx, tz;
      if (kd === 2) {
        const f = i < 2 ? Math.min(D * 0.32, 20) + i * 1.6 : 3;
        tx = c.x + ux * (f + c.hl) - uz * (i ? 1.2 : -1.4);
        tz = c.z + uz * (f + c.hl) + ux * (i ? 1.2 : -1.4);
      } else if (kd === 3) {
        const h = Str.F.filter((f) => f.inj > 0 && f.st === 4 && !f.md).sort(
          (a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z),
        )[0];
        if (h && Math.hypot(h.x - c.x, h.z - c.z) < 110) {
          h.md = 1;
          tx = h.x + 0.7 * s;
          tz = h.z + 0.5;
          Str.crew(x, z, c.yaw, kd, tx, tz, h.x, h.z, 1);
          continue;
        }
        tx = c.x + ux * 9 + rn() * 5;
        tz = c.z + uz * 9 + rn() * 5;
      } else {
        tx = c.x - c.dx * (9 + i * 2) + ex * s * 4;
        tz = c.z - c.dz * (9 + i * 2) + ez * s * 4;
      }
      const f = Str.crew(
        x,
        z,
        c.yaw,
        kd,
        tx,
        tz,
        kd === 4 ? c.x - c.dx * 60 : P.x,
        kd === 4 ? c.z - c.dz * 60 : P.z,
        0,
      );
      if (kd === 2 && i === 0) e.nz = f;
    }
  };
  /* ---------- water ---------- */
  const flames = () => {
    const L = [];
    for (const b of Bl.burn) if (b.t < b.l) L.push([b.x, b.y, b.z, b, 0]);
    for (const f of Bl.fires) if (f.t < f.l * 0.8) L.push([f.p.x, f.p.y, f.p.z, f, 1]);
    return L;
  };
  const jet = (o, q, dt, big) => {
    const n = dt * (big ? 95 : 62);
    for (let k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); k--;) {
      v0.set(q[0] - o.x + rn() * 2.4, q[1] + 1 - o.y, q[2] - o.z + rn() * 2.4);
      const d = v0.length(),
        T = (d / (big ? 26 : 21)) * (1 + rn() * 0.07);
      v1.set(v0.x / T, v0.y / T + 4.905 * T, v0.z / T);
      const a = Math.random() * dt;
      Fx.emit({
        p: { x: o.x + v1.x * a, y: o.y + v1.y * a, z: o.z + v1.z * a },
        v: v1,
        s: 0.16,
        gs: (big ? 1.5 : 1) / T,
        type: 0,
        life: T * 1.04,
        a: 0.62,
        c: [0.82, 0.88, 0.92],
        drag: 0,
        buoy: -9.81,
      });
    }
    if (Math.random() < dt * 7)
      Fx.emit({
        p: { x: q[0] + rn() * 3, y: q[1] + 1, z: q[2] + rn() * 3 },
        v: V3(rn() * 2, 3 + Math.random() * 2, rn() * 2),
        s: 1,
        gs: 2.6,
        type: 0,
        life: 2.6,
        a: 0.34,
        c: [0.86, 0.88, 0.9],
        drag: 0.6,
        buoy: 1.4,
      });
  };
  let fT = 0,
    F = [];
  Rs.step = (dt) => {
    /* called a few seconds after it has come to rest, also for a belly landing */ if (!Rs.on) {
      const hot = (S.wreck && S.impact && Wr.on) || (S.alive && S.belly && S.V < 3);
      Rs.t = hot ? Rs.t + dt : 0;
      if (Rs.t > (S.wreck ? 5 : 3)) {
        if (S.wreck) {
          Wr.focus(v0);
          if (v0.y > GY + 200) return;
          Rs.start(v0.clone());
        } else Rs.start(S.pos.clone());
      }
      return;
    }
    for (let i = left.length; i--;) {
      const r = left[i];
      if ((r.at -= dt) < 0) {
        left.splice(i, 1);
        add(r);
      }
    }
    if ((fT -= dt) < 0) {
      fT = 0.4;
      F = flames();
    }
    let nj = 0;
    for (const c of Rs.L) {
      const e = c.em;
      if (c.dead || c.mode || !e.st) continue;
      e.t += 0;
      if (c.k !== FIRE) continue;
      const w = e.t > 3;
      if (!w || nj > 4) continue; /* monitor on the roof, and the hose */
      if (!e.q || e.q[3].t >= e.q[3].l * (e.q[4] ? 0.8 : 1) || (e.qt -= dt) < 0) {
        e.qt = 3;
        let b = null,
          bd = 95;
        for (const q of F) {
          const d = Math.hypot(q[0] - c.x, q[2] - c.z) * (0.7 + 0.6 * Math.random());
          if (d < bd && q[1] < GY + 60) {
            bd = d;
            b = q;
          }
        }
        e.q = b;
      }
      const q = e.q;
      if (!q) continue;
      nj++;
      jet(P1.set(c.x - c.dx * 1.2, c.y + 3.3, c.z - c.dz * 1.2), q, dt, 1);
      const h = e.nz;
      if (h && h.st === 8 && h.rd && Math.hypot(q[0] - h.x, q[2] - h.z) < 45) {
        nj += 0.5;
        jet(P1.set(h.x + Math.sin(h.yaw) * 0.6, h.y + 1.15, h.z + Math.cos(h.yaw) * 0.6), q, dt, 0);
      }
      if (e.t > 4.5)
        for (const f of F) {
          const d = Math.hypot(f[0] - q[0], f[1] - q[1], f[2] - q[2]);
          if (d < 7) f[3].t += dt * (f[4] ? 0.35 : 0.5) * (1 - d / 8);
        }
    }
    /* sirens: the three nearest that are still driving */ if ((sq -= dt) < 0) {
      sq = 0.1;
      const c = G.cam.position;
      Snd.sirens?.(
        Rs.L.filter((o) => !o.dead && !o.mode && (!o.em.st || o.em.t < 4))
          .map((o) => {
            const dx = c.x - o.x,
              dz = c.z - o.z,
              d = Math.hypot(dx, c.y - GY, dz) || 1;
            return { k: o.k, d, v: (dx * o.vx + dz * o.vz) / d, n: o.em.n };
          })
          .sort((a, b) => a.d - b.d)
          .slice(0, 3),
      );
    }
  };
  const P1 = V3();
  /* flashing lamps, for the light points of live.js */
  Rs.lamps = (f) => {
    for (const c of Rs.L) {
      if (c.dead || c.mode) continue;
      const h = c.t.H + 0.1,
        z = c.k === FIRE ? 2.6 : c.k === AMB ? 1 : -0.2;
      for (const s of [-1, 1])
        if (Math.sin(G.t * 11 + c.em.n * 2 + (s > 0 ? Math.PI : 0)) > 0.1)
          f(c.x + c.dx * z - c.dz * s * 0.6, c.y + h, c.z + c.dz * z + c.dx * s * 0.6);
    }
  };
}
