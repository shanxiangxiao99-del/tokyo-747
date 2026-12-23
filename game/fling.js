/* Somebody's eyes, thrown out of where they were: the captain out of the torn nose, a person out of the office that was hit.
   A small body that is swept along by the wreck, bursts through what is left of the rooms, comes out on the far side, falls, rolls and lies still. */
const Fy = { on: 0, t: 0, rest: 0, who: '', p: V3(), v: V3(), w: V3(), q: new THREE.Quaternion(), n: 0, sh: 0, out: 0 };
{
  const a = V3(),
    b = V3(),
    f = V3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    up = V3(0, 1, 0),
    rn = () => Math.random() - 0.5;
  const inside = (p) => Bd.L.length && Bd.where(p.x, p.y, p.z);
  Fy.go = (who, p, v, q) => {
    Fy.on = 1;
    Fy.who = who;
    Fy.t = Fy.rest = Fy.n = Fy.pk = Fy.out = 0;
    Fy.air = 0;
    Fy.end = 0;
    Fy.p.copy(p);
    Fy.v.copy(v);
    Fy.q.copy(q);
    Fy.sp0 = v.length();
    /* he goes over once or so, and to one side */
    Fy.w.set(rn() * 5, rn() * 4, (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5));
    Fy.sh = 1;
  };
  Fy.stop = () => {
    Fy.on = 0;
  };
  /* what is under him, as far as he can fall */
  const under = (p) => {
    let g = Math.max(City.ground(p.x, p.z), 0);
    if (p.y < 600) {
      const t = City.top(p.x, p.z);
      if (t > g && p.y > t - 1.2) g = t;
    }
    return g;
  };
  const blow = (k, s = 1) => {
    Fy.n++;
    Fy.sh = Math.max(Fy.sh, Math.min(1, k / 14));
    Fy.w.set(rn() * k * 0.5, rn() * k * 0.4, rn() * k * 0.5).clampLength(0, 7);
    if (k > 1.5) Snd.play('thud', Math.min(1, 0.25 + k * 0.03) * s, 0.7 + Math.random() * 0.4);
  };
  Fy.step = (dt) => {
    if (!Fy.on || !(dt > 0)) return;
    Fy.t += dt;
    Fy.sh *= Math.exp(-dt * 4);
    const n = Math.min(10, Math.max(1, Math.ceil(dt / 0.006))),
      h = dt / n,
      p = Fy.p,
      v = Fy.v;
    /* the wreck takes him along while it is close and faster than he is */
    let wb = null,
      wd = 9;
    if (Fy.t < 2.5)
      for (const B of Wr.B) {
        if (!B.on || !B.hull) continue;
        const d = B.p.distanceTo(p) - 4;
        if (d < wd) {
          wd = d;
          wb = B;
        }
      }
    if (wb) {
      const s = v.length(),
        w = wb.v.length();
      if (w > s) v.lerp(wb.v, 1 - Math.exp(-dt * 7 * clamp(1 - wd / 9, 0, 1)));
    }
    if (Fy.who === 'cap' && Fy.t < 1.1) {
      /* he left through the nose: what is left of the hull comes behind him, never past him */
      f.copy(v).normalize();
      for (let k = 0; k < Wr.fus.length; k++) {
        const B = Wr.fus[k];
        if (!B?.on || B.shat) continue;
        a.copy(p).sub(B.p);
        const d = a.dot(f),
          r = Math.sqrt(Math.max(0, a.lengthSq() - d * d)),
          m = B.x[2] + 3.2;
        if (r < 4.6 && d < m && d > -m) {
          p.addScaledVector(f, m - d);
          const s = B.v.dot(f) * 1.04 - v.dot(f);
          if (s > 0) v.addScaledVector(f, s);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const sp = v.length(),
        c = inside(p);
      if (!Fy.rest) v.y -= 9.81 * h;
      if (c) {
        /* through the rooms: desks, boards and glass slow him, floors and ceilings keep him in the storey */
        const { B } = c,
          y0 = B.y0 + Math.floor((p.y - B.y0) / B.fh) * B.fh;
        v.multiplyScalar(Math.exp(-h * (0.35 + 9 / (sp + 6)) * (Fy.who === 'cap' && Fy.t < 0.8 ? 0.3 : 1)));
        if (p.y < y0 + 0.42 && v.y < 0) {
          const k = -v.y;
          p.y = y0 + 0.42;
          v.y *= -0.22;
          v.x *= 0.992;
          v.z *= 0.992;
          if (k > 2.5) blow(k * 0.7, 0.6);
        }
        if (p.y > y0 + B.fh - 0.5 && v.y > 0) {
          p.y = y0 + B.fh - 0.5;
          v.y *= -0.3;
        }
        Fy.out = 0;
      } else {
        const k = (9.81 / 3000) * sp;
        v.multiplyScalar(Math.max(0, 1 - k * h));
        Fy.out += h;
      }
      if ((Fy.pk -= h) <= 0 && sp > 7 && p.y > GY + 0.5) {
        /* everything in his way goes with him */
        a.copy(p).addScaledVector(v, Math.min(2.6, 0.05 * sp + 0.6) / sp);
        const o = City.hit(a.x, a.y, a.z) || inside(a);
        if (o) {
          Fy.pk = 1.7 / sp;
          Bd.poke(a, v, Math.min(sp, 30), 1.25, 0);
          if (!c) blow(sp * 0.35);
        } else Fy.pk = 0.02;
      }
      p.addScaledVector(v, h);
      const g = under(p) + 0.34;
      if (p.y < g && !(c && p.y > GY + 2.5)) {
        const k = -v.y;
        p.y = g;
        if (k > 0) {
          v.y = k > 2.2 ? k * 0.2 : 0;
          if (k > 1.2) blow(k);
          const m = k > 6 ? 0.45 : 0.9;
          v.x *= m;
          v.z *= m;
        }
        const s = Math.hypot(v.x, v.z),
          l = Math.max(0, s - 7 * h) / (s || 1);
        v.x *= l;
        v.z *= l;
      }
      const slow = v.lengthSq() < 0.5;
      if (slow) Fy.rest += h;
      else if (Fy.rest < 0.3) Fy.rest = 0;
    }
    if (Fy.rest > 0.3) v.set(0, 0, 0);
    Fy.air = p.y - under(p);
    /* where he looks: along his way in the rooms, back at the hole while he falls, at the wreck when he lies there */
    const sp = v.length();
    if (Fy.rest > 0.1 || (Fy.out > 0.35 && Fy.air > 3)) Fy.see ? b.copy(Fy.see) : Wr.focus(b);
    else b.copy(p).addScaledVector(v, 1);
    if (b.distanceToSquared(p) < 9)
      b.copy(p)
        .addScaledVector(v, 1)
        .add(a.set(0.01, 0, 0.3));
    m4.lookAt(p, b, up);
    q1.setFromRotationMatrix(m4);
    /* lying on his side */
    if (Fy.rest > 0.1) q1.multiply(q0.setFromAxisAngle(f.set(0, 0, 1), 0.62));
    const wl = Fy.w.length();
    if (wl > 1e-3) Fy.q.multiply(q0.setFromAxisAngle(f.copy(Fy.w).divideScalar(wl), wl * dt));
    Fy.w.multiplyScalar(Math.exp(-dt * (Fy.rest ? 6 : 1.7)));
    Fy.q.slerp(q1, 1 - Math.exp(-dt * (Fy.rest ? 2.6 : 0.5 + 2.4 * ss(0.15, 1.4, Fy.t)))).normalize();
    if (sp > 12) Snd.loop('wind', Math.min(0.5, sp / 90));
    else Snd.loop('wind', 0);
    if (Fy.rest > (Fy.who === 'cap' ? 1.5 : 3) || Fy.t > 16) Fy.end = 1;
  };
  /* the blow almost stands still, the flight through the rooms is slow, the fall runs as it was, the ground comes slowly */
  Fy.rate = () => {
    if (!Fy.on) return null;
    const t = Fy.t;
    if (Fy.rest) return 1;
    if (t < 0.25) return mix(0.07, 0.16, t / 0.25);
    if (!(Fy.out > 0.5)) return mix(0.16, 0.6, ss(0.25, 2, t));
    if (Fy.v.y < -8 && Fy.air < 14) return 0.4;
    return mix(0.45, 1, ss(0.5, 1.4, Fy.out));
  };
  Fy.cam = (c) => {
    c.position.copy(Fy.p);
    c.position.y += 0.05;
    c.quaternion.copy(Fy.q);
    const k = Fy.sh;
    if (k > 0.01) {
      c.rotateX(rn() * 0.09 * k);
      c.rotateZ(rn() * 0.09 * k);
    }
  };
}
