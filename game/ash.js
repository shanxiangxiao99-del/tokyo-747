/* The grey dust of a building that comes down: every storey that is crushed pushes its air out through the windows, and what strikes the street
   rolls away over the ground and settles. Kept thin on purpose: one must go on seeing how it breaks. */
const Ash = { n: 0 };
{
  const rn = () => Math.random() - 0.5,
    C = [
      [0.43, 0.42, 0.4],
      [0.49, 0.47, 0.43],
      [0.38, 0.37, 0.355],
    ],
    MAX = G.level > 1 ? 420 : G.level ? 320 : 160;
  /* top: what matters now is not turned away because old dust still hangs about */
  const puff = (x, y, z, vx, vy, vz, s, gs, life, a, drag, buoy = 0.25, top = 0) => {
    if (Ash.n >= MAX * (top ? 1.6 : 1)) return;
    Ash.n++;
    Fx.emit({
      p: { x, y, z },
      v: { x: vx, y: vy, z: vz },
      s,
      gs,
      life: life * 0.8,
      /* thin: the more of it hangs there, the thinner every new one, or it closes up into a wall */
      a: a * 0.4 * (top ? 1 : 1 - 0.55 * Math.min(1, Ash.n / MAX)),
      drag,
      buoy,
      type: 0,
      c: C[(Math.random() * 3) | 0],
      du: 1,
    });
  };
  Ash.puff = puff;
  /* out over the street from x,z: w and d are the sides of what fell */
  Ash.roll = (x, z, r, n, sp, k = 1) => {
    const g = Math.max(City.ground(x, z), 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        v = sp * (0.55 + Math.random() * 0.75),
        px = x + c * r * (0.7 + Math.random() * 0.4),
        pz = z + s * r * (0.7 + Math.random() * 0.4);
      if (City.top(px, pz) > g + 12 && !Bd.L.length) continue;
      puff(
        px,
        g + 1.5 + Math.random() * 3,
        pz,
        c * v,
        Math.random() * 1.6,
        s * v,
        4 + Math.random() * 4,
        6.2,
        5 + Math.random() * 5,
        0.32 * k,
        0.85,
        0.18,
      );
    }
  };
  /* the foot of something enormous: a low ring that runs out over the street and slowly settles. One still sees through it */
  Ash.skirt = (x, z, r, n, sp) => {
    const g = Math.max(City.ground(x, z), 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        v = sp * (0.5 + Math.random() * 0.8),
        q = r * (0.5 + Math.random() * 0.6);
      puff(x + c * q, g + 3 + Math.random() * 7, z + s * q, c * v, 0.5 + Math.random() * 2.4, s * v, 9 + Math.random() * 7, 8, 9 + Math.random() * 7, 0.5, 0.5, 0.12);
    }
  };
  /* a piece has come loose at x,y,z: a little dust there, and again where it will strike the street */
  const Q = [];
  let due = 0;
  Ash.cell = (x, y, z, vx, vz) => {
    if (Math.random() < 0.55)
      puff(
        x,
        y,
        z,
        vx * 0.25 + rn() * 7,
        rn() * 2 - 1,
        vz * 0.25 + rn() * 7,
        4.5 + Math.random() * 4,
        5.5,
        2.8 + Math.random() * 2.6,
        0.36,
        1.2,
        0.05,
      );
    if (Math.random() < 0.34 && Q.length < 400 && y > GY + 6)
      Q.push([G.t + Math.sqrt((y - GY) / 4.9) * 1.06, x + vx * 1.2, z + vz * 1.2, y]);
  };
  Ash.clear = () => {
    Q.length = 0;
  };
  Ash.step = (dt) => {
    let n = 0;
    for (const p of Fx.parts) if (p.du === 1) n++;
    Ash.n = n;
    if (!(dt > 0)) return;
    due -= dt;
    if (Q.length && due <= 0) {
      due = 0.03;
      for (let i = Q.length - 1, m = 0; i >= 0 && m < 5; i--)
        if (Q[i][0] < G.t) {
          const q = Q[i];
          Q[i] = Q[Q.length - 1];
          Q.pop();
          if (q[0] > G.t - 1.5) Ash.roll(q[1], q[2], 4, 2, 7 + Math.min(9, q[3] * 0.06));
          m++;
        }
    }
    for (const F of Fw.L) {
      if (!F.up || !F.fall || !(F.sp > 1.5)) continue;
      const B = F.B,
        D = Math.hypot(B.x - G.cam.position.x, B.z - G.cam.position.z);
      if (D > 2600) continue;
      const k = Math.min(1.4, (B.w + B.d) / 80) * (D > 900 ? 0.5 : 1);
      F.ash = (F.ash || 0) + dt * Math.min(46, 7 + F.sp * 3.2) * k;
      const j = clamp(F.lo ?? 0, 0, B.ny - 1),
        y0 = B.y0 + B.ys[j],
        ex = F.cx ?? B.x,
        ez = F.cz ?? B.z;
      while (F.ash > 1) {
        F.ash--;
        /* through the front that is just being crushed, on any of the four sides */
        const s = Math.random() < B.w / (B.w + B.d) ? 0 : 1,
          e = Math.random() < 0.5 ? -1 : 1,
          u = s ? e * B.w * 0.5 : rn() * B.w,
          v = s ? rn() * B.d : e * B.d * 0.5,
          nx = s ? e * B.c : -e * B.s,
          nz = s ? e * B.s : e * B.c,
          q = 3 + Math.min(16, F.sp * 0.75) * (0.5 + Math.random() * 0.7),
          y = Math.max(GY + 2, y0 + (Math.random() * 1.4 - 0.35) * 9 - F.sp * 0.2);
        puff(
          ex + u * B.c - v * B.s,
          y,
          ez + u * B.s + v * B.c,
          nx * q,
          -F.sp * 0.25 + rn() * 2,
          nz * q,
          3 + Math.random() * 3,
          5.4,
          3 + Math.random() * 3.4,
          0.33,
          1.3,
          0.1,
        );
      }
      if (F.big > 2) {
        F.asg = (F.asg || 0) - dt;
        if (F.asg <= 0) {
          F.asg = 0.16;
          Ash.roll(ex, ez, Math.max(B.w, B.d) * 0.55, Math.min(14, 5 + F.big * 0.5), 11 + Math.min(17, F.big * 1.2), k * 1.25);
        }
      }
    }
  };
}
