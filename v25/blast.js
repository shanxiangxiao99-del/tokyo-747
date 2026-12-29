/* Fireballs, shock light, sparks, smoke, scorch marks, skid gouges, flying scrap. */
const Bl = { fires: [] };
{
  let vi = 0,
    li = 0,
    ii = 0;
  const rn = () => Math.random() - 0.5;
  Bl.clear = () => {
    PP.length = 0;
    Bl.pn = 0;
    Bl.next = [];
    Bl.burn = [];
    Sh.clear();
    Gt.clear();
    Bl.nb = 0;
    for (const b of Wr.B) b.lit = b.src = b.lt = 0;
    Bl.sw = null;
    Bl.flash = 0;
    Fx.vol.forEach((v) => v.p.set(0, -9999, 0, 1));
    G.u.uL.value.forEach((l) => l.set(0, -9999, 0, 1));
    G.u.uLc.value.forEach((l) => l.set(0, 0, 0));
    G.u.uImp.value.forEach((l) => l.set(0, -9999, 0, 1));
    ii = 0;
    Gs.clear();
    G.u.uImpN.value = 0;
    Fx.parts.length = 0;
    Fx.du1 = Fx.du2 = 0;
    Bl.fires.length = 0;
    Bl.L = [];
    Bl.V = [];
    nD = 0;
    if (dm) dm.geometry.instanceCount = 0;
    scrap.length = 0;
    if (sm) sm.count = 0;
  };
  Bl.L = [];
  Bl.V = [];
  Bl.mark = (p, r) => {
    const q = G.u.uImp.value[ii % 10];
    G.u.uImT.value[ii++ % 10] = G.t;
    q.set(p.x, p.y, p.z, r);
    Gs.shock(p, r * 3.4);
    G.u.uImpN.value = Math.min(10, ii);
  };
  Bl.boom = (p, s, o = {}) => {
    Str.strike(p, s * 1.2, 0.9);
    const wet = o.wet,
      cam = G.cam.position;
    if (wet || G.smk > 0.5) {
      const v = Fx.vol[vi++ % 4];
      v.p.set(p.x, p.y + s * 0.35, p.z, s * 0.35);
      v.a.set(0, wet ? 1.1 : 2.2 + s * 0.052, 0, Math.random() * 9);
      Bl.V.push({ v, s, x: p.x, y: p.y + s * 0.35, z: p.z, wet });
    } else {
      if (!Fl.on) Fl.begin(p, (o.v || V3()).clone().setY(0).normalize());
      if (Fl.has(p))
        Fl.add({ p: p.clone(), r: 3 + s * 0.09, v: V3(0, 8, 0), x: 8 + s * 0.3, T: 3, s: 0, d: 0, f: 6, l: 0.2 });
    }
    const l = li++ % 3;
    G.u.uL.value[l].set(p.x, p.y + s * 0.6, p.z, s * 0.7);
    Bl.L = Bl.L.filter((q) => q.l !== l);
    Bl.L.push({ l, s, t: 0, k: wet ? 0.5 : 1 });
    if (!wet) Bl.mark(p, s * 0.95);
    const e = Fx.emit;
    e({ p, s: s * 1.7, type: 4, life: 0.11, a: 1.1, c: [1, 0.74, 0.42], drag: 0 });
    if (!wet) Bl.light?.(p, Math.min(9, s * 0.3) | 0, s * 0.35, 20);
    for (let i = 0; i < Math.min(80, s * 1.6); i++) {
      const a = Math.random() * TAU,
        u = Math.random(),
        q = 18 + Math.random() * s * 1.5;
      e({
        p,
        v: V3(Math.cos(a) * q * Math.sqrt(1 - u * u), u * q * 1.05 + 4, Math.sin(a) * q * Math.sqrt(1 - u * u)),
        s: 0.05 + Math.random() * 0.09,
        type: 2,
        life: 1.2 + Math.random() * 2.8,
        a: 1.6,
        c: [1, 0.5 + Math.random() * 0.25, 0.16],
        drag: 0.35,
        streak: 0.03,
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU,
        q = s * (0.5 + Math.random() * 0.9);
      e({
        p: V3(p.x + rn() * s * 0.5, p.y + Math.random() * s * 0.3, p.z + rn() * s * 0.5),
        v: V3(Math.cos(a) * q, s * (0.25 + Math.random() * 0.8), Math.sin(a) * q),
        s: s * 0.16,
        gs: s * 0.14,
        type: 1,
        life: 1.8 + Math.random() * 2,
        a: 0.95,
        c: [0.05, 0.045, 0.04],
        drag: 1.5,
        buoy: 5,
      });
    }
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + rn() * 0.2,
        q = s * (1.3 + Math.random() * 1.1);
      e({
        p: V3(p.x + Math.cos(a) * s * 0.25, Math.max(p.y, GY) + 1, p.z + Math.sin(a) * s * 0.25),
        v: V3(Math.cos(a) * q, 1 + Math.random() * 5, Math.sin(a) * q),
        s: s * 0.07,
        gs: s * 0.13,
        type: 0,
        life: 3 + Math.random() * 4,
        a: 0.3,
        c: wet ? [0.8, 0.85, 0.88] : [0.3, 0.27, 0.23],
        drag: 1.6,
      });
    }
    if (wet)
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * TAU,
          q = s * (0.1 + Math.random() * 0.5);
        e({
          p,
          v: V3(Math.cos(a) * q, s * (0.6 + Math.random() * 1.3), Math.sin(a) * q),
          s: s * 0.1,
          gs: s * 0.09,
          type: 0,
          life: 2.5 + Math.random() * 2,
          a: 0.6,
          c: [0.85, 0.9, 0.93],
          drag: 0.5,
          buoy: -14,
        });
      }
    if (!wet) Bl.fires.push({ p: p.clone(), s: s * 0.32, t: 0, l: 38 + s * 0.5, n: 0 });
    Bl.scrap(p, o.v || V3(), Math.min(70, s * 1.3), s);
    Snd.at('boom', p, cam, 0.35 + s / 38, clamp(1.25 - s * 0.006, 0.75, 1.3));
    if (wet) Snd.at('splash', p, cam, 1.1, 0.7);
    if (s > 30) {
      Snd.at('crunch', p, cam, 1);
      setTimeout(() => Snd.at('crunch', p, G.cam.position, 0.6, 0.7), 900);
    }
    const d = p.distanceTo(cam);
    Bl.shake = Math.max(Bl.shake || 0, clamp((s * 3.2) / (d + 60), 0, 2));
    if (!Bl.sw || Bl.sw.s <= s) Bl.sw = { p: p.clone(), t: 0, s };
    Bl.flash = Math.max(Bl.flash || 0, clamp((s * 0.7) / (d + 80), 0, 0.13));
  };
  /* scorched streaks on the ground */
  let nD = 0,
    dm;
  const DN = 700;
  Bl.init = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(DN * 2), 2));
    g.instanceCount = 0;
    dm = new THREE.Mesh(
      g,
      G.mat(
        `varying vec3 vP;varying vec2 vQ;varying float vS;attribute vec4 iA;attribute vec2 iB;void main(){vQ=position.xz;vS=iB.y;float c=cos(iA.z),s=sin(iA.z);vec2 q=position.xz*vec2(iA.w,iB.x);vP=vec3(iA.x+c*q.y+s*q.x,4.16,iA.y+s*q.y-c*q.x);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        `uniform sampler2D tGd;varying vec3 vP;varying vec2 vQ;varying float vS;void main(){DUG(vP.xz)float n=fb(vec2(vQ.x*4.+vS*9.,vQ.y*1.5+vS*30.)),m=fb(vP.xz*2.3);if(vS>2.){/* rubber left by a tyre */float gr=smoothstep(.1,.2,abs(abs(abs(vQ.x)-.36)-.18)),ra=smoothstep(1.,.86,abs(vQ.x))*(.45+.55*gr)*(.5+.5*smoothstep(.25,.6,fb(vec2(vQ.x*9.+vS,vP.x*.31+vP.z*.27))))*fract(vS);gl_FragColor=vec4(aerial(lit(vec3(.012),vP,vec3(0,1,0),1.),uCam,vP),ra);return;}float a=smoothstep(1.,.35,abs(vQ.x)+(n-.5)*.7)*smoothstep(1.,.8,abs(vQ.y))*smoothstep(.2,.55,m+.2);vec3 c=mix(vec3(.03,.028,.026),vec3(.13,.1,.075),step(.62,m)*.8);gl_FragColor=vec4(aerial(lit(c,vP,vec3(0,1,0),1.),uCam,vP),a*.88);}`,
        { tr: !0, dw: !1, po: -8, side: THREE.DoubleSide },
      ),
    );
    dm.frustumCulled = !1;
    dm.renderOrder = 5;
    G.scene.add(dm);
    const sg = new THREE.BoxGeometry(1, 0.12, 0.7, 2, 1, 2),
      sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setY(i, sp.getY(i) + Math.sin(sp.getX(i) * 5 + sp.getZ(i) * 3) * 0.14);
    sg.computeVertexNormals();
    sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sp.count * 3).fill(1), 3));
    sm = new THREE.InstancedMesh(sg, Jet.M.raw, 240);
    sm.frustumCulled = !1;
    sm.count = 0;
    sm.castShadow = !1;
    for (let i = 0; i < 240; i++) sm.setColorAt(i, COL(['#e8e8e6', '#8b9094', '#2a2b2c', '#b3203c', '#5b5f61'][i % 5]));
    G.scene.add(sm);
  };
  Bl.gouge = (p, v, w) => {
    const last = Bl.lg;
    if (last && last.distanceTo(p) < w * 1.4) return;
    Bl.lg = p.clone();
    const h = Math.hypot(v.x, v.z);
    if (h < 1) return;
    const i = nD++ % DN,
      A = dm.geometry.attributes.iA,
      B = dm.geometry.attributes.iB;
    A.setXYZW(i, p.x, p.z, Math.atan2(v.z, v.x), w);
    B.setXY(i, w * 1.6, Math.random());
    A.addUpdateRange(i * 4, 4);
    B.addUpdateRange(i * 2, 2);
    A.needsUpdate = B.needsUpdate = !0;
    dm.geometry.instanceCount = Math.min(nD, DN);
  };
  /* a black mark from a to b, k how black (0 to 1) */
  Bl.rubber = (ax, az, bx, bz, w, k) => {
    const i = nD++ % DN,
      A = dm.geometry.attributes.iA,
      B = dm.geometry.attributes.iB,
      l = Math.hypot(bx - ax, bz - az);
    A.setXYZW(i, (ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), w);
    B.setXY(i, l / 2 + 0.05, 3 + clamp(k, 0.02, 0.96));
    A.addUpdateRange(i * 4, 4);
    B.addUpdateRange(i * 2, 2);
    A.needsUpdate = B.needsUpdate = !0;
    dm.geometry.instanceCount = Math.min(nD, DN);
  };
  let sm, ckOff = 0;
  const scrap = [],
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler();
  Bl.scrap = (p, v, n, s) => {
    for (let i = 0; i < n; i++) {
      if (scrap.length >= 240) scrap.shift();
      const a = Math.random() * TAU,
        q = 4 + Math.random() * s * 0.8;
      scrap.push({
        p: p.clone().add(V3(rn() * 4, 1 + Math.random() * 4, rn() * 4)),
        v: V3(Math.cos(a) * q, 6 + Math.random() * s * 0.7, Math.sin(a) * q).addScaledVector(
          v,
          0.3 + Math.random() * 0.4,
        ),
        r: V3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: V3(rn() * 14, rn() * 14, rn() * 14),
        s: 0.25 + Math.pow(Math.random(), 2.4) * 3.2,
        t: 0,
        /* support-recheck phase staggered at birth (16 phases over
           the 0.25 s cycle, deterministic, no random drawn): a
           whole batch used to share ck=0.25 and come due the same
           frame -- 240 pile+top query pairs in one step */
        ck: ((scrap.length * 37) % 16) / 64,
        f: Math.random() < 0.16,
      });
    }
  };
  Bl.step = (dt) => {
    if (Bl.next?.length) {
      for (const n of Bl.next) n[1] -= dt;
      /* partition in place (was two filters a frame); due entries
         keep their order, Bl.big may queue fresh ones after */
      const go = [];
      let nn = 0;
      for (let ni = 0; ni < Bl.next.length; ni++) {
        const n = Bl.next[ni];
        if (n[1] <= 0) go.push(n);
        else Bl.next[nn++] = n;
      }
      Bl.next.length = nn;
      for (const n of go) Bl.big(n[0], V3(0, 4, 0), 0.62);
    }
    for (const q of Bl.V) {
      const a = (q.v.a.x += dt);
      const g = 1 - Math.exp(-a * 2.6);
      q.v.p.set(
        q.x - 3 * a * ss(1, 6, a),
        q.y + q.s * 0.75 * g + a * 4.6 * (1 - ss(6, 22, a) * 0.5),
        q.z - 2 * a * ss(1, 6, a),
        q.s * (0.34 + 0.72 * g) + a * 2.6,
      );
    }
    {
      let vn = 0;
      for (let vi = 0; vi < Bl.V.length; vi++) {
        const q = Bl.V[vi];
        if (q.v.a.x < (q.wet ? 7 : q.v.a.y * 5)) Bl.V[vn++] = q;
        else q.v.p.y = -9999;
      }
      Bl.V.length = vn;
    }
    Bl.feed();
    Bl.burnStep(dt);
    for (const q of Bl.L) {
      if (q.p) G.u.uL.value[q.l].set(q.p.x, q.p.y + q.s * 0.3, q.p.z, q.s * 0.6);
      q.t += dt;
      const f =
          (Math.exp(-q.t * 7) * 2.2 + Math.exp(-q.t * 1.5) * 0.8) *
          (0.82 + 0.18 * Math.sin(q.t * 37) * Math.sin(q.t * 23)),
        I = (q.s * q.s * (q.p ? 1.5 : 5) * q.k * f) / G.expo;
      G.u.uLc.value[q.l].set(I, I * 0.5, I * 0.16);
      if (q.t > 7) {
        G.u.uL.value[q.l].y = -9999;
        q.dead = 1;
      }
    }
    {
      let ln = 0;
      for (let li = 0; li < Bl.L.length; li++) if (!Bl.L[li].dead) Bl.L[ln++] = Bl.L[li];
      Bl.L.length = ln;
    }
    for (const f of Bl.fires) {
      f.t += dt;
      /* what burned there is gone: the fire falls with it and goes on burning on the heap */
      if ((f.ck = (f.ck ?? Math.random() * 0.3) - dt) < 0) {
        f.ck = 0.25;
        const { x, y, z } = f.p,
          g = Math.max(GY, Bd.pile(x, z));
        f.vy ??= 0;
        f.air = y > g + 2.5 && !Bd.where(x, y - 1.5, z) && !Bd.where(x + 3, y - 1, z) && !Bd.where(x - 3, y - 1, z) && !City.hit(x, y - 1.5, z) && !Br.at(x, y - 1.5, z);
        f.g = g;
      }
      if (f.air) {
        f.vy -= 9.81 * dt;
        f.p.y += f.vy * dt;
        if (f.p.y < f.g + 0.6) (f.p.y = f.g + 0.6), (f.air = false), (f.vy = 0);
      } else f.vy = 0;
      f.n += dt * Math.min(16, 5 + f.s * 0.5) * (1 - ss(f.l * 0.6, f.l, f.t));
      while (f.n > 1) {
        f.n--;
        const o = () => rn() * f.s * 1.5,
          p = V3(f.p.x + o(), f.p.y + Math.random() * 2, f.p.z + o());
        if (Math.random() < 0.4)
          Fx.emit({
            p,
            v: V3(rn() * 5, 4 + Math.random() * 9, rn() * 5),
            s: 0.06 + Math.random() * 0.05,
            type: 2,
            life: 1 + Math.random() * 1.4,
            a: 1.2,
            c: [1, 0.5, 0.14],
            drag: 0.6,
          });
        Fx.emit({
          p: V3(p.x, p.y + f.s * 0.7, p.z),
          v: V3(rn() * 2, 6 + Math.random() * 4, rn() * 2),
          s: f.s * 0.42,
          gs: f.s * 0.46,
          type: 0,
          life: 9 + Math.random() * 7,
          a: 0.6,
          c: [0.045, 0.042, 0.04],
          drag: 0.22,
          buoy: 1.2,
        });
      }
    }
    /* in-place, same order/predicate as the old filter */
    {
      let fn = 0;
      for (let fi = 0; fi < Bl.fires.length; fi++) {
        const f = Bl.fires[fi];
        if (f.t < f.l) Bl.fires[fn++] = f;
      }
      Bl.fires.length = fn;
    }
    /* support rechecks budgeted at 32 a frame on top of the birth
       stagger; a deferred piece keeps ck <= 0 and is due again next
       frame, and the loop start rotates after any deferral frame
       so the same first 32 cannot starve the rest when dt > 0.25
       makes everything due every frame. Normal frames run in the
       old order (ckOff 0), random consumption unchanged. */
    const n = scrap.length;
    let ckB = 32,
      deferred = 0;
    for (let q = 0; q < n; q++) {
      const idx = (q + ckOff) % n,
        c = scrap[idx];
      c.t += dt;
      if (c.z && c.s > 0 && c.p.y > GY + 2.5 && ((c.ck = (c.ck ?? 0.25) - dt) < 0)) {
        if (ckB > 0) {
          ckB--;
          /* resting on a roof or heap that has since come down: wake
             and fall, instead of lying in the air where the roof was */
          c.ck = 0.25;
          if (Math.max(Bd.pile(c.p.x, c.p.z), City.top(c.p.x, c.p.z)) + 0.15 < c.p.y - 1.2) {
            c.z = 0;
            c.v.y = 0;
          }
        } else deferred++;
      }
      if (!c.z) {
        const py = c.p.y;
        c.v.y -= 9.81 * dt;
        c.v.multiplyScalar(1 - dt * 0.25);
        c.p.addScaledVector(c.v, dt);
        c.r.addScaledVector(c.w, dt);
        const wat = City.cls(c.p.x, c.p.z) === 0;
        /* rest on the rubble heap, not sunk into it (same ground line
           the fires use); flat ground is GY, unchanged. A roof crossed
           from above this step is a landing too: scrap used to fall
           through every roof to the street inside the building. Only a
           crossing from above counts, so scrap thrown inside a building
           still lands on its floor, never teleports to the roof. */
        let gy = Math.max(GY, Bd.pile(c.p.x, c.p.z)) + 0.15;
        if (!wat && c.v.y < 0 && py > gy + 2 && c.p.y < py) {
          const roof = City.top(c.p.x, c.p.z) + 0.15;
          if (roof > gy && py >= roof && c.p.y < roof) gy = roof;
        }
        if (c.p.y < (wat ? -2 : gy)) {
          if (wat) {
            c.z = 1;
            c.s = 0;
          } else {
            c.p.y = gy;
            c.v.y = Math.abs(c.v.y) * 0.34;
            c.v.x *= 0.55;
            c.v.z *= 0.55;
            c.w.multiplyScalar(0.5);
            if (c.v.lengthSq() < 1.5) c.z = 1;
          }
        }
        if (c.f && Math.random() < dt * 9)
          Fx.emit({
            p: c.p,
            v: c.v.clone().multiplyScalar(0.15),
            s: c.s * 0.7,
            gs: 2.4,
            type: 0,
            life: 1.6,
            a: 0.5,
            c: [0.06, 0.055, 0.05],
            drag: 1,
          });
      }
      sm.setMatrixAt(idx, M.compose(c.p, Q.setFromEuler(E.set(c.r.x, c.r.y, c.r.z)), V3(c.s, c.s, c.s)));
    }
    if (deferred && n) ckOff = (ckOff + 32) % n;
    if (sm) {
      sm.count = n;
      sm.instanceMatrix.needsUpdate = !0;
    }
    for (const b of S.bodies) {
      if (b.fire > 0 && !b.wet && !Fl.on) {
        b.fire -= dt;
        b.e = (b.e || 0) + dt * (b.rest > 1 ? 7 : 22);
        while (b.e > 1) {
          b.e--;
          const p = b.p.clone().add(V3(rn(), rn(), rn()).multiplyScalar(b.x[2] * 0.9));
          Fx.emit({
            p,
            v: b.v
              .clone()
              .multiplyScalar(0.25)
              .add(V3(0, 3, 0)),
            s: 2.4 + b.m * 0.01,
            gs: 4.6,
            type: 0,
            life: 5 + Math.random() * 4,
            a: 0.5,
            c: [0.05, 0.047, 0.045],
            drag: 0.8,
            buoy: 1.5,
          });
        }
      }
    }
    Bl.shake = Math.max(0, (Bl.shake || 0) - dt * 0.9);
    Bl.flash = Math.max(0, (Bl.flash || 0) * Math.exp(-dt * 16) - dt * 0.02);
  };
  /* a tank bursts: atomised fuel keeps the speed of the wreck, lights off, and the flash lights the surroundings */
  Bl.big = (p, v, k = 1, o = {}) => {
    if (p.y < GY + 7 * k) Gd.crater(p, 5.5 * k, 1.1 * k, v);
    const s = k;
    if (!Fl.on) Fl.begin(p, v.clone().setY(0).normalize());
    const P = p.clone(),
      W = v.clone();
    if (!Fl.has(p)) return Bl.boom(p, 26 * k, { v });
    const m = G.smk;
    Fl.add({
      p: P,
      r: mix(4 + 3 * s, 7 + 5.5 * s, m),
      v: W,
      x: 10 + 16 * s,
      T: mix(3.6, 4.6, m),
      s: 0.1 * m,
      d: 0.05 * m,
      f: mix(4.6, 15, m),
      l: mix(0.13 + 0.07 * s, 0.2 + 0.16 * s, m),
      fn: (q, dt) => {
        P.addScaledVector(W, dt * 0.8);
        W.multiplyScalar(Math.exp(-dt * 3.2));
        W.y += dt * 6;
        if (P.y < GY + 3) P.y = GY + 3;
        q.r += dt * mix(8 + 9 * s, 16 + 18 * s, m);
      },
    });
    Bl.glow(P, 46 * s, 3);
    Bl.sw = { p: p.clone(), t: 0, s: 30 * s };
    Bl.flash = Math.max(Bl.flash || 0, clamp((18 * s) / (p.distanceTo(G.cam.position) + 80), 0, 0.12));
    Bl.shake = Math.max(Bl.shake || 0, clamp((150 * s) / (p.distanceTo(G.cam.position) + 60), 0, 1.8));
    Bl.mark(p, 30 * s);
    const e = Fx.emit;
    for (let i = 0; i < 160 * s; i++) {
      const a = Math.random() * TAU,
        u = Math.random(),
        q = 20 + Math.random() * 70 * s;
      e({
        p,
        v: V3(
          Math.cos(a) * q * Math.sqrt(1 - u * u) + v.x * 0.4,
          u * q + 6 + v.y * 0.3,
          Math.sin(a) * q * Math.sqrt(1 - u * u) + v.z * 0.4,
        ),
        s: 0.05 + Math.random() * 0.08,
        type: 2,
        life: 1.2 + Math.random() * 2.6,
        a: 1.6,
        c: [1, 0.5 + Math.random() * 0.25, 0.16],
        drag: 0.4,
        streak: 0.03,
      });
    }
    Snd.at('boom', p, G.cam.position, 0.9 + s * 0.4, 0.8 + Math.random() * 0.3);
    Bd.blast(p, 15 + 13 * s, 34 + 18 * s, v.lengthSq() > 400 ? v.clone().normalize() : null);
    Bl.light(p, (3 + 6 * s) | 0, 8 + 7 * s, 26);
  };
  /* a rest of fuel in a torn piece goes off: a quick small ball of fire, sparks, a crack. s about 0.5 to 1.2 */
  Bl.pn = 0;
  const PP = [];
  Bl.pop = (p, v, s = 0.8) => {
    if (G.t - (Bl.pt ?? -9) > 14 || G.t < (Bl.pt ?? 0)) Bl.pn = 0;
    if (G.t - (Bl.pt ?? -9) < 0.09 && G.t >= (Bl.pt ?? 0)) return !1;
    if (Bl.pn > 22) return !1;
    Bl.pt = G.t;
    Bl.pn++;
    const P = p.clone(),
      W = v.clone().multiplyScalar(0.55);
    W.y += 3;
    if (Fl.on && Fl.has(P))
      Fl.add({
        p: P,
        r: 1.2 + 0.9 * s,
        v: W,
        x: 6 + 4 * s,
        T: 3.4,
        s: 0.04,
        d: 0.02,
        f: 5.5,
        l: 0.1 + 0.05 * s,
        fn: (q, dt) => {
          P.addScaledVector(W, dt);
          W.multiplyScalar(Math.exp(-dt * 3));
          q.r += dt * (4 + 4 * s);
        },
      });
    const e = Fx.emit;
    PP.push({ P, W, s, t: 0, k: Math.random() * 9 });
    for (let i = 0; i < 12 * s; i++) {
      const a = Math.random() * TAU,
        u = Math.random() * 1.6 - 0.6,
        q = 5 + Math.random() * Math.random() * 30 * s;
      e({
        p,
        v: V3(Math.cos(a) * q + W.x, u * q + 4 + W.y, Math.sin(a) * q + W.z),
        s: 0.03 + Math.random() * 0.05,
        type: 2,
        life: 0.4 + Math.random() * 1.2,
        a: 1.1,
        c: [1, 0.5 + Math.random() * 0.2, 0.18],
        drag: 0.9,
        streak: 0.026,
      });
    }
    Bl.glow(P, 9 * s, 1.3);
    Snd.at('boom', P, G.cam.position, 0.42 * s, 1.35 + Math.random() * 0.5);
    return !0;
  };
  let gi = 0;
  Bl.glow = (p, s, l = 3) => {
    const i = gi++ % 3;
    G.u.uL.value[i].set(p.x, p.y + s * 0.3, p.z, s * 0.6);
    Bl.L = Bl.L.filter((q) => q.l !== i);
    Bl.L.push({ l: i, s: s * 0.8, t: 0, k: 1, p });
  };
  Bl.fuel = (p, v, b, dt) => {
    b.lt = (b.lt || 0) + dt;
    if (!b.lit && b.lt > (b.ig ??= 0.05)) {
      b.lit = 1;
      const k = clamp(b.fuel0 / 9, 0.12, 1);
      b.fuel0 = 0;
      b.fire = 30;
      /* one fireball that is felt, then ever smaller ones: a dozen full ones on top of each other hid the crash behind a wall of fire */
      const q = G.t - (Bl.nt ?? -99) > 12 ? (Bl.nb = 0) : Bl.nb;
      Bl.nt = G.t;
      Bl.nb = q + 1;
      Bl.big(p.clone(), v.clone(), mix(0.45, 1.15, k) * Math.max(0.16, 0.9 * Math.pow(0.62, q)));
    }
  };
  /* floors and rubble that go on burning after the fireball: each fire looks for something to stand on */
  Bl.burn = [];
  const lightUp = (p, n, r, life) => {
    n = Math.ceil(n * 0.45);
    life *= 0.7;
    for (let i = 0; i < n * 3 && n > 0; i++) {
      const a = Math.random() * TAU,
        q = Math.sqrt(Math.random()) * r,
        x = p.x + Math.cos(a) * q,
        z = p.z + Math.sin(a) * q,
        y0 = p.y + (Math.random() - 0.35) * r * 0.8,
        f = Bd.floor(x, y0, z),
        g = City.ground(x, z) || GY,
        y = f > GY && y0 - f < 4.5 ? f : p.y - g < 9 ? Math.max(g, Sh.pile?.(x, z) || GY) : -99;
      if (y < 0 || (City.cls(x, z) < 1 && y <= GY)) continue;
      n--;
      if (Bl.burn.length > 46) Bl.burn.shift();
      Bl.burn.push({
        x,
        y,
        z,
        r: 0.6 + Math.random() * 0.9,
        t: 0,
        l: life * (0.5 + Math.random() * 0.8),
        sd: Math.random(),
        n: Math.random() * 0.5,
        up: y > GY + 1,
      });
    }
  };
  Bl.light = lightUp;
  Bl.burnStep = (dt) => {
    for (const b of Bl.burn) {
      b.t += dt;
      b.n -= dt;
      if (b.n < 0) {
        b.n = 0.3 + Math.random() * 0.2;
        if (b.up || b.y > GY + 0.5) {
          const f = Bd.floor(b.x, b.y + 0.8, b.z);
          if (!(f > b.y - 1.2) && !b.vy) {
            const g = Math.max(GY, Sh.pile?.(b.x, b.z) || GY);
            b.vy = 0.01;
            b.g = f > g ? f : g;
          }
        }
        if (Math.random() < 0.35)
          Fx.emit({
            p: { x: b.x + rn() * b.r, y: b.y + b.r, z: b.z + rn() * b.r },
            v: V3(rn() * 3, 3 + Math.random() * 6, rn() * 3),
            s: 0.04 + Math.random() * 0.05,
            type: 2,
            life: 0.8 + Math.random() * 1.3,
            a: 1.2,
            c: [1, 0.5, 0.14],
            drag: 0.7,
          });
      }
      if (b.vy) {
        b.vy -= 9.8 * dt;
        b.y += b.vy * dt;
        if (b.y < b.g) {
          b.y = b.g;
          b.vy = 0;
          b.up = b.g > GY + 1;
        }
      }
    }
    {
      let bn = 0;
      for (let bi = 0; bi < Bl.burn.length; bi++) if (Bl.burn[bi].t < Bl.burn[bi].l) Bl.burn[bn++] = Bl.burn[bi];
      Bl.burn.length = bn;
    }
  };
  Fx.flSrc.push(() => {
    const c = G.cam.position;
    for (const b of Bl.burn) {
      const f = ss(0, 0.8, b.t) * (1 - ss(b.l * 0.65, b.l, b.t));
      Fx.fire(b.x, b.y + 0.15, b.z, b.r * (0.55 + 0.45 * f), b.r * (1.6 + 2 * f), 0.35 + 0.65 * f, b.sd);
    }
    for (const f of Bl.fires) {
      const k = ss(0, 0.6, f.t) * (1 - ss(f.l * 0.6, f.l, f.t)),
        s = Math.min(5, f.s * 0.24);
      if (k > 0.02)
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + f.p.x;
          Fx.fire(
            f.p.x + Math.cos(a) * f.s * 0.5,
            f.p.y,
            f.p.z + Math.sin(a) * f.s * 0.5,
            s * (0.5 + 0.5 * k) * (1 - 0.18 * i),
            s * (1.6 + 1.8 * k),
            0.3 + 0.7 * k,
            i * 0.37 + f.p.z * 0.013,
          );
        }
    }
    /* burning wreckage */ if (Wr.on)
      for (const b of Wr.B)
        if (b.on && b.fire > 0 && !b.wet) {
          const r = 0.6 + Math.cbrt(b.m) * 0.055,
            n = b.hull || b.wing ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const o = tv
              .set((i ? -0.5 : 0.45) * b.x[0] * (b.wing ? 1.2 : 0.3), b.x[1] * 0.35, (i ? -0.55 : 0.4) * b.x[2])
              .applyQuaternion(b.q);
            Fx.fire(
              b.p.x + o.x,
              b.p.y + o.y,
              b.p.z + o.z,
              r,
              r * 3.1,
              Math.min(1, 0.35 + b.fire * 0.05),
              b.i * 0.317 + i * 0.41,
              b.v.x,
              b.v.y,
              b.v.z,
            );
          }
        }
    for (let i = PP.length - 1; i >= 0; i--) {
      const q = PP[i],
        dt = clamp(G.t - (q.g ?? G.t), 0, 0.1),
        f = q.t / 0.55;
      q.g = G.t;
      q.t += dt;
      if (f >= 1 || q.t < 0) {
        PP.splice(i, 1);
        continue;
      }
      if (!Fl.on) q.P.addScaledVector(q.W, dt * 0.6);
      const r = q.s * (0.9 + 1.9 * Math.sqrt(f)),
        a = Math.min(1, (1 - f) * 1.6);
      for (let n = 0; n < 3; n++) Fx.fire(q.P.x + Math.cos(q.k + n * 2.1) * r * 0.4, q.P.y - r * 0.4, q.P.z + Math.sin(q.k + n * 2.1) * r * 0.4, r * 0.8, r * 1.7, a, q.k + n * 0.37, q.W.x, q.W.y, q.W.z);
    }
    /* scraps that fly burning */ for (const q of scrap)
      if (q.f && q.s && q.t < 9)
        Fx.fire(
          q.p.x,
          q.p.y,
          q.p.z,
          0.16 + q.s * 0.3,
          0.5 + q.s * 1.3,
          0.8 * (1 - q.t / 9),
          q.r.x * 0.1,
          q.v.x,
          q.v.y,
          q.v.z,
        );
    for (const b of S.bodies)
      if (b.fire > 0 && !b.wet) {
        const r = 0.5 + Math.cbrt(b.m) * 0.05;
        Fx.fire(b.p.x, b.p.y, b.p.z, r, r * 3, 0.8, b.m * 0.13, b.v.x, b.v.y, b.v.z);
      }
  });
  const tv = V3();
  /* burning wreckage keeps feeding the simulation */
  Bl.feed = () => {
    if (!Fl.on || !Wr.on) return;
    for (const b of Wr.B)
      if (b.on && b.fire > 0 && !b.wet && !b.src && Fl.has(b.p)) {
        b.src = 1;
        const P = b.p;
        Fl.add({
          p: P,
          r: 3 + Math.cbrt(b.m) * 0.13,
          v: V3(0, 4, 0),
          x: 2,
          T: 1.6,
          s: 0.12 * G.smk,
          d: 0,
          f: 1.5,
          l: 22,
          fn: (q) => {
            q.v.copy(b.v).multiplyScalar(0.6);
            q.v.y += 5;
          },
        });
      }
  };
  Bd.onDust = (x, y, z, n, s) => {
    if (!Fl.on) Fl.begin(V3(x, y, z), V3());
    const p = V3(x, y, z);
    if (Fl.has(p))
      Fl.add({
        p,
        r: mix(5, 7, G.smk) + Math.min(9, n * 0.35) * mix(0.5, 1, G.smk),
        v: V3(rn() * 6, -s * 0.25, rn() * 6),
        x: 6 + s * 0.5,
        T: 0,
        s: 0,
        d: mix(0.16, 1.9, G.smk),
        f: 0,
        l: 0.2,
      });
  };
  /* what the breaking airframe throws out. Rates are per metre crushed or per joint, so slow motion shows the same number of pieces */
  {
    let gT = 0,
      cT = 0,
      rT = 0,
      bT = 0;
    const AL = COL('#c4c9cc'),
      dust = (p, v, n, s, c, a = 0.5) => {
        for (let i = 0; i < n; i++)
          Fx.emit({
            p: V3(p.x + rn() * 3, p.y + rn() * 3, p.z + rn() * 3),
            v: V3(v.x + rn() * 18, v.y + rn() * 14 + 2, v.z + rn() * 18),
            s,
            gs: s * 2.2,
            type: 0,
            life: 2.4 + Math.random() * 2,
            /* a veil, not a wall: one has to see what tears */
            a: a * 0.35,
            c,
            drag: 1.6,
          });
      };
    const spark = (p, v, n, k = 1) => {
      for (let i = 0; i < n; i++)
        Fx.emit({
          p: V3(p.x + rn(), p.y + rn(), p.z + rn()),
          v: V3(
            v.x * (0.2 + Math.random() * 0.6) + rn() * 46 * k,
            v.y * 0.4 + (Math.random() - 0.2) * 34 * k,
            v.z * (0.2 + Math.random() * 0.6) + rn() * 46 * k,
          ),
          s: 0.05 + Math.random() * 0.06,
          type: 2,
          life: 0.4 + Math.random() * 1.1,
          a: 1.5,
          c: [1, 0.72, 0.36],
          drag: 0.6,
          streak: 0.035,
          bounce: 1,
        });
    };
    let acc = {};
    const per = (k, x) => {
      const a = (acc[k] = (acc[k] || 0) + x),
        n = Math.floor(a);
      acc[k] = a - n;
      return n;
    };
    Wr.ev = (k, p, v, b, x, n) => {
      const cam = G.cam.position;
      if (k === 'crush') {
        if (n.y > 0.6) Gd.dig(p.x, p.z, v, 3.3, clamp(-v.y * 0.035, 0.7, 3) * (City.cls(p.x, p.z) === 1 ? 0.7 : 1));
        const side = V3(-n.z, 0, n.x),
          up = V3(0, 1, 0);
        const out = () => {
          const a = Math.random() * TAU,
            q = 16 + Math.random() * 34;
          return V3()
            .addScaledVector(side, Math.cos(a) * q)
            .addScaledVector(Math.abs(n.y) > 0.6 ? V3(0, 0, 1) : up, Math.sin(a) * q + 4)
            .addScaledVector(n, 2 + Math.random() * 16);
        };
        if (b.hull && Math.random() < x * 1.6) Sh.big(p, out(), 0.5, 6);
        let c = per('cl', x * 26);
        while (c-- > 0) Lo.mix(b.hull ? 'hull' : 'wing', p, out(), 1, 5, { r: 3.6, u: b.hull ? (b.c.z + 33) / 70.3 : undefined });
        c = per('cs', x * 30);
        while (c-- > 0) Sh.skin(p, out(), 1, 5, 0.8, { r: 4.5, fire: 0.05 });
        c = per('cb', x * 17);
        while (c-- > 0) {
          const q = Math.random();
          Sh.bits(
            q < 0.3 ? 'beam' : q < 0.52 ? 'rib' : q < 0.68 ? 'liner' : q < 0.8 ? 'insul' : q < 0.9 ? 'cable' : 'seat',
            p,
            out(),
            1,
            5,
            { r: 3.4 },
          );
        }
        c = per('cg', x * 9);
        while (c-- > 0)
          Math.random() < 0.24
            ? Sh.bits('bag', p, out(), 1, 6, { r: 3 })
            : Sh.bits('glass', p, out(), 1, 6, { r: 3, s: 0.16 + Math.random() * 0.22 });
        c = per('cd', x * 3.2);
        while (c-- > 0) dust(p, out().multiplyScalar(0.45), 1, 2.4, [0.5, 0.49, 0.47], 0.42);
        c = per('ck', x * 9);
        while (c-- > 0) spark(p, out(), 1);
        if (G.t - cT > 0.045) {
          cT = G.t;
          Snd.at('crunch', p, cam, 0.55 + Math.random() * 0.3, 0.7 + Math.random() * 0.7);
          Bl.shake = Math.max(Bl.shake || 0, 0.5);
        }
      } else if (k === 'snap') {
        const s = b.cut ? 1 : b.span || b.root ? 1 : 0.6;
        if (b.cut) Sh.big(p, v, 1);
        else if (b.pylon) Sh.bits('cowlp', p, v, 3, 9, { r: 2.5 });
        else if (b.gear) Sh.bits('tyre', p, v, 4, 9, { r: 2 });
        else Sh.bits('flapp', p, v, b.root ? 4 : 2, 9, { r: 4 });
        Lo.mix(b.cut ? 'hull' : b.pylon ? 'eng' : b.gear ? 'gear' : 'wing', p, v, (s * 46) | 0, 9, { r: b.cut ? 3.6 : 2.4 });
        Sh.skin(p, v, (s * 52) | 0, 11, 0.75, { r: b.cut ? 5 : 3 });
        Sh.bits('beam', p, v, (s * 16) | 0, 9, { r: 4 });
        if (b.cut) {
          Sh.bits('rib', p, v, 14, 8, { r: 4 });
          Sh.bits('liner', p, v, 14, 8, { r: 4 });
          Sh.bits('insul', p, v, 16, 7, { r: 4 });
          Sh.bits('cable', p, v, 10, 7, { r: 4 });
          Sh.bits('seat', p, v, 9, 7, { r: 4 });
          Sh.bits('bag', p, v, 7, 8, { r: 3 });
          for (let i = 0; i < 9; i++)
            Fx.emit({
              p: V3(p.x + rn() * 4, p.y + rn() * 4, p.z + rn() * 4),
              v: V3(v.x * 0.5 + rn() * 8, v.y * 0.4 + rn() * 8, v.z * 0.5 + rn() * 8),
              s: 0.8,
              gs: 2.6,
              type: 0,
              life: 2.4,
              a: 0.4,
              c: [0.75, 0.72, 0.62],
              drag: 1.4,
            });
        }
        spark(p, v, (s * 34) | 0, 0.7);
        Snd.at('crunch', p, cam, 0.7 + s * 0.5, 0.55 + Math.random() * 0.5);
        Snd.at('tear', p, cam, 0.8, 0.8 + Math.random() * 0.4);
      } else if (k === 'strip') {
        /* one clump of the hull has just been torn off: what was behind it follows */
        const s = clamp(x.r, 0.6, 2.4);
        Gt.burst('skin', p, v, 26 * s, 6, { r: s });
        if (b.hull) {
          Gt.burst('fluff', p, v, 22 * s, 5, { r: s });
          Gt.burst('dark', p, v, 9 * s, 6, { r: s });
          const q = Math.random();
          if (q < 0.5) Sh.bits(q < 0.12 ? 'liner' : q < 0.24 ? 'insul' : q < 0.36 ? 'cable' : q < 0.44 ? 'rib' : 'bag', p, v, 1 + ((Math.random() * 3) | 0), 6, { r: 1.5 });
          if (x.a && Math.random() < 0.3) Sh.big(p, v, 0.12, 6);
          if (Math.random() < 0.4)
            for (const t of Cab.rip(p, 2.4, 3)) {
              Sh.add('seat', t.p, { x: v.x * 0.95 + rn() * 9, y: v.y * 0.95 + rn() * 9, z: v.z * 0.95 + rn() * 9 }, { w: 9 });
              if (!t.out && Math.random() < 0.55) Du.add(t.p, b.q, v, { k: 7, w: 10, br: 0.05 });
            }
        } else {
          Gt.burst('dark', p, v, 8 * s, 6, { r: s });
          if (Math.random() < 0.3) Sh.bits(Math.random() < 0.6 ? 'beam' : 'cable', p, v, 2, 6, { r: 1.5 });
        }
        if (Math.random() < 0.22) spark(p, v, 6, 0.4);
        if (G.t - rT > 0.07) {
          rT = G.t;
          Snd.at(Math.random() < 0.7 ? 'tear' : 'crunch', p, cam, 0.35 + Math.random() * 0.35, 0.75 + Math.random() * 0.7);
        }
      } else if (k === 'pulp') {
        if (b.hull) Sh.big(p, v.clone().multiplyScalar(0.3), 2.6, 14);
        if (x?.y > 0.6) Gd.crater(p, 4.5, 1.5, v);
        const w = v.clone().multiplyScalar(0.25);
        Lo.mix(b.hull ? 'hull' : b.k[0] === 'e' ? 'eng' : 'wing', p, w, 90, 17, { r: 4, u: b.hull ? (b.c.z + 33) / 70.3 : undefined });
        Sh.skin(p, w, 90, 20, 0.85, { r: 5.5, fire: 0.08 });
        Sh.bits('beam', p, w, 24, 18, { r: 5 });
        Sh.bits('rib', p, w, 22, 16, { r: 5 });
        Sh.bits('liner', p, w, 20, 14, { r: 5 });
        Sh.bits('insul', p, w, 18, 12, { r: 5 });
        Sh.bits('cable', p, w, 12, 12, { r: 4 });
        Sh.bits('seat', p, w, 16, 14, { r: 4 });
        Sh.bits('bag', p, w, 9, 12, { r: 4 });
        Sh.bits('glass', p, w, 30, 16, { r: 4, s: 0.25 });
        dust(p, V3(), 5, 3.2, [0.42, 0.41, 0.39], 0.5);
      } else if (k === 'crack') {
        Snd.at('tear', p, cam, 0.5, 0.9 + Math.random() * 0.5);
        spark(p, v, 8, 0.4);
      } else if (k === 'grind') {
        if (n.y > 0.6) {
          let c = per('gs', Math.min(3, x * 0.03));
          while (c-- > 0) spark(p, v, 2, 0.35);
          if (b.hull || b.wing || b.k[0] === 'e') {
            Bl.gouge(p, v, b.hull ? 3.4 : 1.5);
            Gd.plough(b, p, v, 0);
          }
          c = per('gd', x * 0.004);
          while (c-- > 0)
            dust(
              p,
              V3(v.x * 0.4, 2, v.z * 0.4),
              1,
              2.2,
              City.cls(p.x, p.z) === 3 ? [0.3, 0.24, 0.16] : [0.36, 0.34, 0.31],
              0.42,
            );
          S.scr = clamp(x / 60, 0.2, 1);
        } else {
          const c = per('gw', 0.4);
          if (c) spark(p, v, 2, 0.4);
        }
      } else if (k === 'bang') {
        if (n.y > 0.6) Gd.plough(b, p, v, x * 2);
        if (G.t - bT > 0.05 && x > 9) {
          bT = G.t;
          Snd.at('crunch', p, cam, clamp(x / 60, 0.1, 0.8), 0.6 + Math.random() * 0.8);
          const c = Math.min(6, (x * 0.08) | 0);
          Sh.skin(p, v.clone().multiplyScalar(0.3), c * 3, 8, 0.6);
          if (b.k[0] === 'e' && x > 14) Sh.bits('blade', p, v.clone().multiplyScalar(0.4), 5, 16, { r: 1.5 });
          spark(p, v, c * 4, 0.5);
          if (n.y > 0.6) dust(p, V3(rn() * 4, 3, rn() * 4), 2, 2.6, [0.34, 0.31, 0.27], 0.45);
        }
      } else if (k === 'spray') {
        const c = per('sp', 0.12);
        if (c)
          Fx.emit({
            p: V3(p.x, 0.4, p.z),
            v: V3(v.x * 0.4 + rn() * x * 0.3, x * (0.12 + Math.random() * 0.22), v.z * 0.4 + rn() * x * 0.3),
            s: 1.8,
            gs: 8,
            type: 0,
            life: 2 + Math.random(),
            a: 0.55,
            c: [0.85, 0.9, 0.93],
            drag: 0.7,
            buoy: -9,
          });
      } else if (k === 'fuel') Bl.fuel?.(p, v, b, x);
    };
  }
  /* events from the physics */
  S.ev = {
    mark: (p, r) => {
      Bl.mark(p, r);
      Sh.rubble(p, S.vel.clone().multiplyScalar(-0.05), 24, 14, 1);
      Sh.bits('glass', p, S.vel.clone().multiplyScalar(-0.05), 40, 16, { s: 0.35 });
      for (let i = 0; i < 22; i++)
        Fx.emit({
          p,
          v: V3(rn() * 26, rn() * 18 + 4, rn() * 26).addScaledVector(S.vel, 0.18),
          s: 3,
          gs: 7,
          type: 0,
          life: 3 + Math.random() * 2,
          a: 0.2,
          c: [0.42, 0.4, 0.37],
          drag: 1.3,
        });
      for (let i = 0; i < 50; i++)
        Fx.emit({
          p,
          v: V3(rn() * 50, rn() * 40 + 8, rn() * 50).addScaledVector(S.vel, 0.3),
          s: 0.09,
          type: 2,
          life: 0.6 + Math.random(),
          a: 1.2,
          c: [1, 0.75, 0.4],
          drag: 0.6,
        });
    },
    crunch: (p, v) => {
      Snd.at('crunch', p, G.cam.position, v, 1.1);
      Bl.shake = Math.max(Bl.shake || 0, v * 0.7);
    },
    splash: (p, v) => {
      Snd.at('splash', p, G.cam.position, v);
    },
    clang: (p, v, b) => {
      Snd.at('crunch', p, G.cam.position, clamp(v / 30, 0.08, 0.7), 0.7 + Math.random() * 0.7);
      if (b.m > 50) {
        Bl.gouge(p, b.v, 3);
        for (let i = 0; i < 8; i++)
          Fx.emit({
            p,
            v: V3(rn() * 14, 3 + Math.random() * 7, rn() * 14),
            s: 2.5,
            gs: 6,
            type: 0,
            life: 3,
            a: 0.45,
            c: [0.32, 0.29, 0.25],
            drag: 1.2,
          });
      }
    },
    slide: (p, v, b, t) => {
      if (Math.random() < 0.35) {
        Bl.gouge(p, v, 1.4);
        for (let i = 0; i < 3; i++)
          Fx.emit({
            p,
            v: V3(v.x * 0.4 + rn() * 9, 2 + Math.random() * 7, v.z * 0.4 + rn() * 9),
            s: 0.08,
            type: 2,
            life: 0.4 + Math.random() * 0.7,
            a: 1.1,
            c: [1, 0.66, 0.3],
            drag: 0.5,
            bounce: 1,
          });
        if (Math.random() < 0.25)
          Fx.emit({
            p,
            v: V3(v.x * 0.2, 2, v.z * 0.2),
            s: 2,
            gs: 5,
            type: 0,
            life: 2.6,
            a: 0.4,
            c: [0.3, 0.27, 0.23],
            drag: 1,
          });
      }
    },
    sparks: (p, v, h, k) => {
      for (let i = 0; i < 4; i++)
        Fx.emit({
          p: V3(p.x + rn() * 2, p.y + 0.3, p.z + rn() * 2),
          v: V3(
            v.x * (0.4 + Math.random() * 0.4) + rn() * 12,
            1 + Math.random() * 8,
            v.z * (0.4 + Math.random() * 0.4) + rn() * 12,
          ),
          s: 0.07 + Math.random() * 0.06,
          type: 2,
          life: 0.4 + Math.random() * 0.9,
          a: 1.4,
          c: [1, 0.7, 0.35],
          drag: 0.5,
          streak: 0.05,
          bounce: 1,
        });
      if (Math.random() < 0.4)
        Fx.emit({
          p,
          v: V3(v.x * 0.3, 2.5, v.z * 0.3),
          s: 1.6,
          gs: 5,
          type: 0,
          life: 2.6,
          a: 0.42,
          c: [0.2, 0.19, 0.18],
          drag: 0.8,
        });
    },
    spray: (p, v, h) => {
      for (let i = 0; i < 3; i++)
        Fx.emit({
          p: V3(p.x + rn() * 4, 0.3, p.z + rn() * 4),
          v: V3(v.x * 0.45 + rn() * h * 0.3, h * (0.1 + Math.random() * 0.16), v.z * 0.45 + rn() * h * 0.3),
          s: 1.4,
          gs: 6,
          type: 0,
          life: 1.6 + Math.random(),
          a: 0.5,
          c: [0.85, 0.9, 0.93],
          drag: 0.7,
          buoy: -9,
        });
    },
    gouge: (p, v, w) => Bl.gouge(p, v, w),
    lost: (k, p, fire) => {
      const v = S.vel.clone().multiplyScalar(0.93),
        e = k[0] === 'e',
        w = k[0] === 'w' || k[0] === 't';
      Snd.at('crunch', p, G.cam.position, 1);
      Snd.at('tear', p, G.cam.position, 1.1, 0.75);
      setTimeout(() => Snd.at('tear', p, G.cam.position, 0.7, 1.1), 140);
      setTimeout(() => Snd.at('crunch', p, G.cam.position, 0.6, 1.3), 260);
      Bl.shake = Math.max(Bl.shake || 0, 1);
      /* everything that was inside comes out with it */
      if (e) Po.off(p, v);
      Lo.mix(e ? 'eng' : w ? 'wing' : 'tail', p, v, e ? 60 : 90, 12, { r: e ? 1.6 : 6 });
      Sh.skin(p, v, e ? 26 : 64, 13, 0.85, { r: e ? 3 : 8 });
      Sh.bits('rib', p, v, e ? 4 : 18, 12, { r: e ? 2 : 8 });
      Sh.bits('beam', p, v, e ? 6 : 18, 12, { r: e ? 2 : 8 });
      Sh.bits('cable', p, v, e ? 6 : 14, 10, { r: e ? 2 : 6 });
      if (e) Sh.bits('blade', p, v, 34, 22, { r: 1.6, w: 26 });
      else Sh.bits('flapp', p, v, 5, 11, { r: 8, w: 8 });
      Gt.burst('skin', p, v, e ? 700 : 1700, 15, { r: e ? 3 : 9 });
      Gt.burst('dark', p, v, e ? 500 : 600, 14, { r: e ? 3 : 7 });
      for (let i = 0; i < 40; i++)
        Fx.emit({
          p: V3(p.x + rn() * 4, p.y + rn() * 3, p.z + rn() * 4),
          v: V3(v.x * 0.8 + rn() * 40, v.y * 0.8 + rn() * 34, v.z * 0.8 + rn() * 40),
          s: 0.05 + Math.random() * 0.06,
          type: 2,
          life: 0.5 + Math.random() * 1.2,
          a: 1.5,
          c: [1, 0.72, 0.36],
          drag: 0.5,
          streak: 0.014,
        });
      if (fire && (e || w) && S.alive) Bl.boom(p, e ? 4 : 6, { v: v.clone() });
    },
    wreck: (p, n, E, why) => {
      const c = G.cam.position;
      Snd.at('impact', p, c, clamp(0.75 + S.hitV * 0.004, 0.8, 1.3), 0.94 + Math.random() * 0.12);
      if (why === 'bld') {
        Snd.at('glass', p, c, 0.75);
        setTimeout(() => Snd.at('glass', p, G.cam.position, 0.45, 0.85), 700);
      }
      if (why === 'sea') Snd.at('splash', p, c, 1.2, 0.6);
      setTimeout(() => Snd.at('debris', p, G.cam.position, 0.6), 1500);
      G.onWreck?.(why);
    },
    touch: (...a) => G.onTouch?.(...a),
  };
}
/* a heavy scrap flying into a building does its own damage */
Sh.onHit = (b, h, sp) => {
  if (sp < 22 || b.s < 0.8) return;
  const p = { x: b.x, y: b.y, z: b.z },
    v = { x: -b.vx * 0.12, y: 2, z: -b.vz * 0.12 };
  Sh.bits('glass', p, v, 5, 5, { r: 1.5, s: 0.22 });
  Sh.rubble(p, v, 2, 4, 0.5, { r: 1 });
  if (b.s > 1.1 && sp > 30) Bd.poke(p, { x: b.vx, y: b.vy, z: b.vz }, sp, 0.9 + b.s * 0.3);
};
