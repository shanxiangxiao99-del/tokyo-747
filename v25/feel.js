/* What the body notices in flight: weight on the chest, the head that lags behind, the passengers, the stick that shakes in the hands. */
const Fe = { x: 0, y: 0, z: 0, r: 0, yw: 0, g: 1, o: 0, red: 0 };
{
  let el = null,
    hb = 0,
    br = 0,
    cry = 0,
    rat = 0,
    pad = 0,
    sig = '',
    v0 = 0;
  const lv = V3(),
    q = new THREE.Quaternion();
  /* on: the player is really flying; ck: he sits in the cockpit */
  Fe.step = (dt, rdt, on, ck) => {
    el ??= document.getElementById('gv');
    const g = on && !S.gnd ? S.g || 1 : 1;
    if (dt > 0) {
      const k = 1 - Math.exp(-dt * 1.1);
      Fe.g += (g - Fe.g) * k;
      /* long pulls: the edge of the picture goes grey, then dark; pushed over, it turns red */
      Fe.o += (ss(4.2, 7.5, Fe.g) - Fe.o) * (1 - Math.exp(-dt * 2));
      Fe.red += (ss(-0.9, -2.6, Fe.g) - Fe.red) * (1 - Math.exp(-dt * 2));
    }
    /* no red ring round the picture: only the greying of a long hard pull is left, and that faint */
    const s = on ? Fe.o.toFixed(2) : '';
    if (el && s !== sig) {
      sig = s;
      el.style.opacity = on ? Math.min(0.6, Fe.o * 0.6).toFixed(2) : 0;
      el.style.setProperty('--r', (62 - 34 * Fe.o).toFixed(0) + '%');
    }
    if (!on || !(dt > 0)) {
      Fe.x = Fe.y = Fe.z = Fe.r = Fe.yw = 0;
      v0 = S.V;
      return;
    }
    /* the head hangs behind every change of speed and leans into the turn */
    const ax = clamp((S.V - v0) / dt, -8, 8);
    v0 = S.V;
    q.copy(S.q).invert();
    lv.set(0, 1, 0).applyQuaternion(q);
    const roll = Math.atan2(-lv.x, lv.y),
      e = 1 - Math.exp(-dt * 2.6);
    Fe.z += (clamp(ax * 0.012, -0.06, 0.08) - Fe.z) * e;
    Fe.x += (clamp(S.w.z * 0.09, -0.05, 0.05) - Fe.x) * e;
    Fe.y += (clamp((1 - g) * 0.035, -0.11, 0.07) - Fe.y) * e;
    Fe.r += (clamp(-roll * 0.09, -0.07, 0.07) - Fe.r) * e * 0.7;
    Fe.yw += (clamp(roll * 0.16, -0.17, 0.17) * ss(0.12, 0.5, Math.abs(roll)) - Fe.yw) * e * 0.5;
    /* heart and breath when it gets heavy */
    const st = Math.max(ss(3, 6, Fe.g), Fe.red);
    if (st > 0.05) {
      if ((br -= dt) < 0) {
        br = 1.5 - 0.6 * st;
        Snd.breath?.(0.16 * st + 0.03);
      }
      if ((hb -= dt) < 0) {
        hb = 0.82 - 0.34 * st;
        Snd.beat?.(0.35 * st);
      }
    }
    /* cups, trolleys and bin lids; then the people */
    const wild = Math.max(ss(1.05, 2.1, Math.abs(roll)), ss(2.4, 4, g), ss(0.2, -0.8, g), S.buf || 0);
    if (wild > 0.2 && (rat -= dt) < 0) {
      rat = 0.12 + Math.random() * 0.5 * (1.3 - wild);
      Snd.clink?.(0.05 + 0.1 * wild * (ck ? 1 : 0.4));
    }
    cry = Math.max(0, cry - dt);
    if (wild > 0.62 && !cry) {
      cry = 2.6 + Math.random() * 3.5;
      Snd.gasp?.((ck ? 0.2 : 0.09) * wild);
    }
    /* a gamepad shakes with the airframe */
    if ((pad -= rdt) < 0) {
      pad = 0.12;
      const a = clamp((S.buf || 0) * 0.8 + (S.gnd ? S.V / 260 : 0) + (S.shake || 0) * 0.7 + ss(2.4, 5, g) * 0.3, 0, 1);
      if (a > 0.04)
        try {
          for (const p of navigator.getGamepads?.() || []) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 150, strongMagnitude: a, weakMagnitude: a * 0.6 })?.catch?.(() => 0);
        } catch {
          pad = 1e9;
        }
    }
  };
  Fe.cam = (c) => {
    c.rotateY(-Fe.yw);
    c.rotateZ(Fe.r);
  };
}
