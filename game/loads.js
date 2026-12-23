/* The living aircraft: what the air does to it. Loads, flutter, panels that shake loose and tear away, servo noises, vapour, birds. */
const Ld = { P: [], fl: 0, ov: 0 };
{
  const rn = () => Math.random() - 0.5,
    q1 = new THREE.Quaternion(),
    v1 = V3(),
    v2 = V3(),
    ax = V3();
  /* ---------- panels that can come off ---------- */
  const items = () => {
    const A = Jet.anim,
      o = [];
    for (const k of ['flap', 'slat', 'spoil', 'ail']) for (const g of A[k] || []) o.push({ k, g });
    return o;
  };
  let IT = null;
  const DM = { fL: 0, fR: 0, sL: 0, sR: 0 };
  Ld.reset = () => {
    IT ??= items();
    for (const i of IT) {
      i.g.visible = !0;
      i.off = 0;
      i.g.userData.sh = 0;
      if (i.g.userData.bay) i.g.userData.bay.visible = !1;
    }
    for (const p of Ld.P) G.scene.remove(p.h);
    Ld.P.length = 0;
    S.asy = S.dra = 0;
    S.crk = 0;
    S.fa = S.fav = S.fxv = 0;
    Ld.ov = Ld.hot = 0;
    Ld.gs = undefined;
    Bd2.clear();
    S.flu = 0;
    $c && ($c.hidden = !0);
    S.tr = 0;
  };
  const flat = (g, o) => {
    const h = new THREE.Group();
    g.updateWorldMatrix(!0, !0);
    const bx = new THREE.Box3().setFromObject(g),
      c = bx.getCenter(V3());
    h.position.copy(c);
    G.scene.add(h);
    g.traverse((m) => {
      if (!m.isMesh) return;
      const n = new THREE.Mesh(m.geometry, m.material);
      n.castShadow = !0;
      n.applyMatrix4(m.matrixWorld);
      n.position.sub(c);
      h.add(n);
    });
    return h;
  };
  Ld.shed = (i, why) => {
    if (i.off || !i.g.visible) return;
    i.off = 1;
    const h = flat(i.g);
    i.g.visible = !1;
    const u = i.g.userData;
    if (u.bay) u.bay.visible = !0;
    const sd = (u.k ?? Math.sign(h.position.clone().sub(S.pos).dot(S.R))) || 1,
      X = Math.abs(u.x || 15);
    const v = S.vel
      .clone()
      .multiplyScalar(0.93)
      .addScaledVector(S.U, 3 + Math.random() * 9)
      .add(V3(rn() * 8, rn() * 5, rn() * 8));
    Ld.P.push({
      h,
      p: h.position,
      q: h.quaternion,
      v,
      w: V3(rn() * 16, rn() * 9, rn() * 16),
      t: 0,
      s: i.k === 'flap' ? 3 : 1.6,
    });
    if (Ld.P.length > 26) {
      const p = Ld.P.shift();
      G.scene.remove(p.h);
    }
    /* the wing that lost it lifts less and drags more */ S.asy +=
      (((i.k === 'flap' ? 0.016 * (0.3 + S.flap) : i.k === 'slat' ? 0.006 : i.k === 'ail' ? 0.007 : 0.003) * X) / 16) *
      -sd;
    S.dra += i.k === 'flap' ? 0.0022 : 0.0011;
    Snd.play('tear', 0.8, 1 + Math.random() * 0.4);
    Snd.play('thud', 0.5, 1.3, 0.03);
    S.fxv -= 1.5;
    S.fav += sd * 2.2;
    Bl.shake = Math.max(Bl.shake || 0, 0.35);
    for (let k = 0; k < 9; k++) Sh.skin(h.position, S.vel.clone().multiplyScalar(0.9), 1, 9, 0.35);
    Ld.say?.(
      {
        flap: ['襟翼被撕掉一块', 'Flap panel gone'],
        slat: ['缝翼脱落', 'Slat gone'],
        spoil: ['减速板脱落', 'Spoiler gone'],
        ail: ['副翼脱落，操纵变差', 'Aileron gone'],
      }[i.k],
    );
    return h;
  };
  const drop = (dt) => {
    for (const p of Ld.P) {
      if (p.done) continue;
      p.t += dt;
      const sp = p.v.length(),
        d = Math.min(0.6, dt * sp * 0.009 * p.s);
      p.v.multiplyScalar(1 - d);
      p.v.y -= 9.81 * dt;
      p.v.x += Math.sin(p.t * 5 + p.s) * dt * 9;
      p.v.z += Math.cos(p.t * 4) * dt * 9;
      p.p.addScaledVector(p.v, dt);
      const w = p.w.length();
      if (w > 0.01) p.q.premultiply(q1.setFromAxisAngle(ax.copy(p.w).divideScalar(w), w * dt)).normalize();
      const g = Math.max(City.top(p.p.x, p.p.z), 0) + 0.3;
      if (p.p.y < g) {
        p.p.y = g;
        p.done = 1;
        Snd.at('thud', p.p, G.cam.position, 0.5, 1.2);
      }
      if (p.t > 45) p.done = 1;
    }
  };
  /* ---------- servo noise: gear and flaps ---------- */
  let sv = null;
  Ld.servo = (d, f, v) => Snd.servo?.(d, f, v);
  /* ---------- loads ---------- */
  let cT = 0,
    vT = 0;
  Ld.step = (dt, rdt) => {
    IT ??= items();
    drop(dt);
    Bd2.step(dt);
    hurt(dt);
    if (!S.alive || Ld.off) return;
    const V = S.V,
      gt = S.gta;
    /* sounds of things that move */ if (Ld.gs === undefined) {
      Ld.gs = S.gearSet;
      Ld.fs = S.flapSet;
    }
    if (S.gearSet !== Ld.gs) {
      Ld.gs = S.gearSet;
      Snd.play('thud', 0.35, 1.5);
      Snd.servo?.(4.3, 150, 0.05);
      Ld.gc = 4.4;
    }
    if (Ld.gc > 0 && (Ld.gc -= dt) <= 0) {
      Snd.play('thud', 0.6, 0.85);
      S.fxv -= 0.5;
      Bl.shake = Math.max(Bl.shake || 0, 0.18);
    }
    if (Math.abs(S.flapSet - Ld.fs) > 0.02) {
      Ld.fs = S.flapSet;
      Snd.servo?.(Math.min(6, Math.abs(S.flapSet - S.flap) / 0.12), 310, 0.028);
    }
    if (S.gnd) {
      Ld.ov = 0;
      S.flu *= 1 - Math.min(1, dt * 3);
      for (const i of IT) i.g.userData.sh = 0;
      return;
    }
    /* too fast for the airframe: it hums, then flutters, then sheds */ const lim = gt ? 338 : 226,
      o = clamp((V - lim) / 34, 0, 1.6);
    S.flu += (o - S.flu) * Math.min(1, dt * 1.4);
    Ld.ov = o > 0.12 ? Ld.ov + dt * o : Math.max(0, Ld.ov - dt);
    const fo = S.flap > 0.12 ? clamp((V - (gt ? mix(205, 172, S.flap) : mix(142, 112, S.flap))) / 22, 0, 1.4) : 0,
      go = S.spd > 0.3 ? clamp((V - (gt ? 320 : 215)) / 30, 0, 1) : 0,
      gl = clamp((Math.abs(S.g - 1) - (gt ? 6 : 2.3)) / (gt ? 2.2 : 1.3), 0, 1.4);
    for (const i of IT) {
      if (i.off) continue;
      const u = i.g.userData,
        b =
          (i.k === 'flap' ? fo : i.k === 'spoil' ? go * 0.9 : 0) +
          Math.max(0, S.flu - 0.15) * 0.8 +
          (S.buf || 0) * 0.45 +
          gl * 0.3;
      u.sh = (u.sh || 0) + (b - (u.sh || 0)) * Math.min(1, dt * 4);
    }
    const rate = (k, x) => {
      if (x > 0.02 && Math.random() < dt * x) {
        const L = IT.filter(
          (i) =>
            !i.off &&
            (!k || i.k === k) &&
            (Jet.parts[
              Math.abs(i.g.userData.x || 10) < 16.4
                ? i.g.position.x < 0 || i.g.userData.k < 0
                  ? 'wiL'
                  : 'wiR'
                : i.g.userData.k < 0
                  ? 'woL'
                  : 'woR'
            ]?.userData.on ??
              !0),
        );
        if (L.length) Ld.shed(L[(Math.random() * L.length) | 0]);
      }
    };
    rate('flap', fo > 0.35 ? fo * 0.42 : 0);
    rate('spoil', go > 0.5 ? go * 0.4 : 0);
    rate(null, Ld.ov > 2.2 ? 0.18 + 0.35 * o : 0);
    rate(null, gl > 0.35 ? gl * 0.8 : 0);
    if (o > 0.25 && Math.random() < dt * o * 3) {
      const sd = Math.random() < 0.5 ? -1 : 1,
        p = v1
          .set(sd * (4 + Math.random() * 24), 0.6, -6 + Math.random() * 16)
          .applyQuaternion(S.q)
          .add(S.pos);
      Sh.skin(p, S.vel.clone().multiplyScalar(0.92), 2, 8, 0.4);
    }
    /* the outer wing goes when it is really overloaded */ if (
      (Ld.ov > 9 && o > 0.6 && Math.random() < dt * 0.35) ||
      (gl > 0.95 && Math.random() < dt * 2.2)
    ) {
      const k = S.fa > 0 || Math.random() < 0.5 ? 'woR' : 'woL';
      if (Jet.parts[k].userData.on) {
        const p = Jet.parts[k].userData.c.clone().applyQuaternion(S.q).add(S.pos);
        S.lose(k, p, S.U.clone(), S.vel, !1);
        Snd.play('tear', 1.1, 0.7);
        Snd.play('impact', 0.7, 1.2);
        S.fxv += 5;
        Bl.shake = 1;
      }
    }
    /* creaks */ cT -= dt;
    if (cT < 0 && (gl > 0.02 || S.flu > 0.2 || S.g > (gt ? 2.6 : 1.9))) {
      cT = 0.7 + Math.random() * 1.6;
      Snd.play('crush', 0.12 + gl * 0.2, 0.45 + Math.random() * 0.2, 0, 900);
    }
    /* vapour over the wings and off the tips when it pulls hard */ const vp =
      clamp((S.g - 1.75) / 1.5, 0, 1) * ss(90, 130, V) + (S.buf || 0) * 0.5;
    if (vp > 0.05) {
      vT += dt * (40 + 90 * vp);
      while (vT > 1) {
        vT--;
        const tip = Math.random() < 0.4,
          sd = Math.random() < 0.5 ? -1 : 1,
          x = tip ? 32.8 : 4 + Math.random() * 24,
          z = tip ? 19 : Jet.wing.LE(x) + Jet.wing.C(x) * (0.25 + 0.4 * Math.random());
        v1.set(sd * x, Jet.wing.Y(x) + (tip ? 1.6 : 1.1) + S.fx * ((x - 3.2) / 29) ** 2, z)
          .applyQuaternion(S.q)
          .add(S.pos)
          .addScaledVector(S.vel, -Math.random() * dt);
        Fx.emit({
          p: v1,
          v: v2.copy(S.vel).multiplyScalar(tip ? 0.05 : 0.8),
          s: tip ? 0.35 : 0.8,
          gs: tip ? 0.5 : 3,
          type: 0,
          life: tip ? 1.3 : 0.2 + Math.random() * 0.22,
          a: (tip ? 0.35 : 0.32) * vp,
          c: [0.92, 0.95, 0.97],
          drag: 0.3,
        });
      }
    }
  };
  /* ---------- a wing that has been torn: fuel pours out and burns, skin and ribs keep coming off in the wind ---------- */
  const end = (i, o) => {
    const wi = Jet.parts[i ? 'wiR' : 'wiL'].userData.on,
      wo = Jet.parts[i ? 'woR' : 'woL'].userData.on,
      x = !wi ? 3.6 : !wo ? 16.6 : Math.min(S.cut[i], 31.5),
      sg = i ? 1 : -1,
      u = Math.random();
    return o
      .set(
        sg * x,
        Jet.wing.Y(x) + 0.1 + (S.fx + sg * (S.fa || 0)) * Math.max(0, (x - 3.2) / 29) ** 2,
        Jet.wing.LE(x) + Jet.wing.C(x) * (0.15 + 0.6 * u),
      )
      .applyQuaternion(S.q)
      .add(S.pos);
  };
  let hT = 0,
    hS = 0;
  const hurt = (dt) => {
    if (!S.alive || !S.bad || S.V < 20) return;
    for (const i of [0, 1]) {
      const gone = !Jet.parts[i ? 'woR' : 'woL'].userData.on,
        tip = S.cut[i] < 31;
      if (!gone && !tip) continue;
      const f = S.hot[i] > 0 ? 1 : 0;
      hT += dt * (f ? 60 : 26);
      while (hT > 1) {
        hT--;
        end(i, v1).addScaledVector(S.vel, -Math.random() * dt);
        /* a white veil of fuel, and drops of fire in it */
        Fx.emit({
          p: v1,
          v: v2.copy(S.vel).multiplyScalar(0.55 + 0.3 * Math.random()),
          s: 0.6,
          gs: 5,
          type: 0,
          life: 1.1 + Math.random() * 1.2,
          a: f ? 0.16 : 0.3,
          c: [0.86, 0.87, 0.88],
          drag: 1,
        });
        if (f && Math.random() < 0.55)
          Fx.emit({
            p: v1,
            v: v2.set(rn() * 16, rn() * 12, rn() * 16).addScaledVector(S.vel, 0.6 + 0.3 * Math.random()),
            s: 0.05 + Math.random() * 0.07,
            type: 2,
            life: 0.5 + Math.random() * 1.3,
            a: 1.5,
            c: [1, 0.55, 0.16],
            drag: 0.4,
            streak: 0.03,
          });
      }
      /* pieces keep leaving */
      hS -= dt;
      if (hS < 0) {
        hS = 0.05 + Math.random() * (S.fail > 0 ? 0.08 : 0.22);
        end(i, v1);
        v2.copy(S.vel).multiplyScalar(0.94);
        Sh.skin(v1, v2, 1 + ((Math.random() * 2) | 0), 7, 0.55, { r: 2 });
        Gt.burst('skin', v1, v2, 34, 6, { r: 2.4 });
        if (Math.random() < 0.3) Sh.bits(Math.random() < 0.5 ? 'rib' : 'cable', v1, v2, 1, 6, { r: 2 });
        if (Math.random() < 0.1) Sh.bits('flapp', v1, v2, 1, 6, { r: 2, w: 9 });
        if (Math.random() < 0.16) {
          Snd.play('tear', 0.35 + Math.random() * 0.4, 0.7 + Math.random() * 0.7);
          Bl.shake = Math.max(Bl.shake || 0, 0.22);
        }
      }
    }
  };
  Fx.flSrc.push(() => {
    if (!S.alive || S.wreck || !S.bad) return;
    const q = S.q;
    for (const i of [0, 1]) {
      if (!(S.hot[i] > 0) || !Jet.parts[i ? 'wiR' : 'wiL'].userData.on) continue;
      const x = Jet.parts[i ? 'woR' : 'woL'].userData.on ? S.cut[i] : 16.4,
        sg = i ? 1 : -1,
        k = Math.min(1, S.hot[i] * 1.4),
        fl = 0.86 + 0.14 * Math.sin(G.t * 21 + i) * Math.sin(G.t * 8.3);
      for (const [u, r, l] of [
        [0.3, 1.15, 12],
        [0.62, 0.9, 9],
      ]) {
        v1.set(
          sg * (x + 0.2),
          Jet.wing.Y(x) + (S.fx + sg * (S.fa || 0)) * Math.max(0, (x - 3.2) / 29) ** 2,
          Jet.wing.LE(x) + Jet.wing.C(x) * u,
        )
          .applyQuaternion(q)
          .add(S.pos);
        Fx.flame(v1.x, v1.y, v1.z, q.x, q.y, q.z, q.w, r * k, l * k * fl, k, 0.2 + u + i * 0.3, (Math.max(16, S.V * 0.55) / r) * 0.052);
      }
    }
  });
  /* ---------- birds ---------- */
  const Bd2 = (() => {
    const N = 46,
      L = [];
    let me,
      nx = 22,
      on = !1;
    const init = () => {
      const P = [],
        W = [],
        I = [],
        q = (a, b, c, d, w) => {
          const o = P.length / 3;
          for (const v of [a, b, c, d]) P.push(...v);
          W.push(...w);
          I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        };
      /* body from two crossed diamonds, tail, wings in two joints */ q(
        [0, 0.05, -0.34],
        [0.075, 0, -0.05],
        [0, 0.07, 0.26],
        [-0.075, 0, -0.05],
        [0, 0, 0, 0],
      );
      q([0, -0.06, -0.2], [0.075, 0, -0.05], [0, 0.0, 0.3], [-0.075, 0, -0.05], [0, 0, 0, 0]);
      q([0, 0.05, -0.34], [0.075, 0, -0.05], [0, -0.06, -0.2], [-0.075, 0, -0.05], [0, 0, 0, 0]);
      q([-0.03, 0.02, 0.22], [0.03, 0.02, 0.22], [0.09, 0.02, 0.42], [-0.09, 0.02, 0.42], [0, 0, 0, 0]);
      for (const s of [-1, 1]) {
        q(
          [s * 0.05, 0.03, -0.13],
          [s * 0.36, 0.03, -0.17],
          [s * 0.34, 0.02, 0.03],
          [s * 0.05, 0.02, 0.1],
          [0.05 * s, 0.36 * s, 0.34 * s, 0.05 * s],
        );
        q(
          [s * 0.36, 0.03, -0.17],
          [s * 0.78, 0.03, 0.0],
          [s * 0.66, 0.02, 0.05],
          [s * 0.34, 0.02, 0.03],
          [0.36 * s, 0.78 * s, 0.66 * s, 0.34 * s],
        );
      }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1));
      g.setIndex(I);
      g.computeVertexNormals();
      for (const k of ['iP', 'iA'])
        g.setAttribute(
          k,
          new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage),
        );
      g.instanceCount = 0;
      me = new THREE.Mesh(
        g,
        G.mat(
          City.shaders.VCOM +
            `attribute float aW;attribute vec4 iP,iA;varying float vW,vK;void main(){vec3 p=position,n=normal;float a=abs(aW),f=sin(iA.y)*iA.w+.18;float h1a=f*.75,h2a=f*.75+sin(iA.y-.9)*.65*iA.w;if(a>.04){float x=sign(aW);float r=abs(p.x)-.05,s1=min(r,.31),s2=max(r-.31,0.);p.x=x*(.05+s1*cos(h1a)+s2*cos(h2a));p.y+=s1*sin(h1a)+s2*sin(h2a);n=normalize(vec3(-x*sin(h1a),1.,0.));}p*=iA.z;float b=iP.w;p.xy=vec2(cos(b)*p.x-sin(b)*p.y,sin(b)*p.x+cos(b)*p.y);float c=cos(iA.x),s=sin(iA.x);vW=a;vK=fract(iA.z*37.);vP=iP.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          City.shaders.VCOM +
            `varying float vW,vK;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=mix(vec3(.62,.63,.64),vec3(.04),smoothstep(.6,.66,vW));if(vK<.35)a=vec3(.03,.03,.035);gl_FragColor=vec4(aerial(lit(a,vP,n,1.),uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
      me.frustumCulled = !1;
      G.scene.add(me);
    };
    const spawn = () => {
      const V = Math.max(S.V, 60),
        d = V * (5 + Math.random() * 3),
        n = (9 + Math.random() * 24) | 0,
        near = Math.random() < 0.3,
        off = (Math.random() < 0.5 ? -1 : 1) * (near ? Math.random() * 22 : 28 + Math.random() * 90),
        f = v1.copy(S.vel).normalize(),
        r = v2.set(-f.z, 0, f.x).normalize();
      const c = S.pos.clone().addScaledVector(f, d).addScaledVector(r, off);
      c.y = Math.max(c.y + rn() * (near ? 14 : 44), City.top(c.x, c.z) + 14);
      const h = Math.random() * TAU,
        sp = 11 + Math.random() * 4;
      L.length = 0;
      for (let i = 0; i < Math.min(n, N); i++) {
        const k = ((i + 1) >> 1) * (i % 2 ? 1 : -1);
        L.push({
          x: c.x + Math.cos(h) * k * 2.6 + rn() * 5,
          y: c.y + rn() * 5 - Math.abs(k) * 0.2,
          z: c.z - Math.sin(h) * k * 2.6 + Math.abs(k) * 1.6 + rn() * 5,
          vx: -Math.sin(h) * sp,
          vy: 0,
          vz: -Math.cos(h) * sp,
          ph: Math.random() * 6,
          s: 1.25 + Math.random() * 0.5,
          f: 0,
          b: 0,
        });
      }
    };
    const hit = (b, i, where) => {
      L.splice(i, 1);
      for (let k = 0; k < 14; k++)
        Sh.add(
          'leaf',
          { x: b.x + rn(), y: b.y + rn(), z: b.z + rn() },
          { x: S.vel.x * 0.75 + rn() * 14, y: S.vel.y + rn() * 9, z: S.vel.z * 0.75 + rn() * 14 },
          { s: 0.5, w: 14, c: FE },
        );
      Snd.play('thud', 0.9, 1.7);
      S.fxv += rn();
      if (where >= 0) {
        const e = Jet.eng[where],
          zh = document.documentElement.lang[0] === 'z';
        if (Tb.on && Math.random() < 0.5 && e.on) {
          e.fire = Math.max(e.fire, 0.75);
          Snd.play('boom', 0.5, 1.5);
          const p = V3(e.x, e.y, e.z + 3)
            .applyQuaternion(S.q)
            .add(S.pos);
          Bl.shake = Math.max(Bl.shake || 0, 0.5);
          for (let k = 0; k < 20; k++)
            Fx.emit({
              p,
              v: S.vel
                .clone()
                .multiplyScalar(0.6)
                .add(V3(rn() * 18, rn() * 14, rn() * 18)),
              s: 0.07,
              type: 2,
              life: 0.5 + Math.random(),
              a: 1.5,
              c: [1, 0.6, 0.2],
              drag: 0.5,
              streak: 0.03,
            });
        } else {
          e.srg = 2.5;
        }
        Ld.say?.([`鸟撞！${where + 1} 号发动机受损`, `Bird strike, engine ${where + 1}`], 1);
        void zh;
      } else if (where === -1) {
        S.crk = Math.min(3, (S.crk || 0) + 1);
        crack();
        Snd.play('glass', 0.6, 1.4);
        Ld.say?.(['鸟撞！风挡裂了', 'Bird strike, windshield cracked'], 1);
      } else {
        const lp = v1.set(b.x, b.y, b.z).sub(S.pos).applyQuaternion(q1.copy(S.q).invert()).clone();
        Jet.dent(lp, V3(0, 0, 1), 1.1, 0.16, 0.35);
        Ld.say?.(['鸟撞机身', 'Bird strike'], 1);
      }
    };
    const FE = COL('#e9e8e4');
    return {
      L,
      clear() {
        L.length = 0;
        nx = 16 + Math.random() * 30;
        if (me) me.geometry.instanceCount = 0;
      },
      spawn,
      step(dt) {
        if (!me) init();
        if (S.alive && !S.gnd && Ld.fly && S.pos.y < 900) {
          nx -= dt;
          if (nx < 0 && !L.length) {
            spawn();
            nx = 90 + Math.random() * 140;
          }
        }
        if (!L.length) {
          me.geometry.instanceCount = 0;
          return;
        }
        q1.copy(S.q).invert();
        const g = me.geometry.attributes;
        let far = 1e9;
        for (let i = L.length - 1; i >= 0; i--) {
          const b = L[i],
            dx = b.x - S.pos.x,
            dy = b.y - S.pos.y,
            dz = b.z - S.pos.z,
            D = Math.hypot(dx, dy, dz);
          far = Math.min(far, D);
          if (S.alive && D < 230) {
            /* they see it coming and scatter */ b.f = Math.min(1, b.f + dt * 2.5);
            const u = v1.copy(S.vel).normalize(),
              al = dx * u.x + dy * u.y + dz * u.z,
              px = dx - u.x * al,
              py = dy - u.y * al,
              pz = dz - u.z * al,
              l = Math.hypot(px, py, pz) || 1;
            b.vx += ((px / l) * 17 - b.vx) * dt * 1.5;
            b.vy += ((py / l) * 9 + rn() * 10 - b.vy) * dt * 1.5;
            b.vz += ((pz / l) * 17 - b.vz) * dt * 1.5;
          } else b.vy *= 1 - dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.ph += dt * (13 + b.f * 13);
          if (S.alive && D < 46) {
            v2.set(dx, dy, dz).applyQuaternion(q1);
            const z = v2.z,
              r = S.V * dt + 1.2;
            let w = -9;
            Jet.eng.forEach((e, k) => {
              if (e.p.userData.on && Math.hypot(v2.x - e.x, v2.y - e.y) < 1.55 && Math.abs(z - (e.z - 2.6)) < r) w = k;
            });
            if (w < 0) {
              if (Math.abs(v2.x) < 1.9 && v2.y > 2.6 && v2.y < 5.6 && Math.abs(z + 28) < r) w = -1;
              else if (Math.hypot(v2.x, v2.y) < 3.4 && z > -34 && z < -20 + r) w = -2;
              else if (Math.abs(v2.x) < 32 && Math.abs(v2.x) > 3) {
                const x = Math.abs(v2.x);
                if (
                  Math.abs(v2.y - Jet.wing.Y(x) - S.fx * ((x - 3.2) / 29) ** 2) < 0.9 &&
                  Math.abs(z - Jet.wing.LE(x)) < r
                )
                  w = -2;
              }
            }
            if (w > -9) {
              hit(b, i, w);
              continue;
            }
          }
          if (D > 1700) L.splice(i, 1);
        }
        let n = 0;
        for (const b of L) {
          const o = n++ * 4;
          g.iP.array[o] = b.x;
          g.iP.array[o + 1] = b.y;
          g.iP.array[o + 2] = b.z;
          g.iP.array[o + 3] = clamp(b.f * Math.sin(b.ph * 0.2) * 0.5, -0.6, 0.6);
          g.iA.array[o] = Math.atan2(-b.vx, -b.vz);
          g.iA.array[o + 1] = b.ph;
          g.iA.array[o + 2] = b.s;
          g.iA.array[o + 3] = 0.55 + 0.3 * b.f;
        }
        me.geometry.instanceCount = n;
        g.iP.needsUpdate = g.iA.needsUpdate = !0;
      },
    };
  })();
  Ld.birds = Bd2;
  /* ---------- cracked windshield ---------- */
  let $c = null;
  const crack = () => {
    if (!$c) {
      $c = document.createElement('canvas');
      $c.id = 'crk';
      $c.width = 1024;
      $c.height = 576;
      $c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:.8';
      document.getElementById('hud').before($c);
      $c.hidden = !0;
    }
    const g = $c.getContext('2d');
    if (S.crk <= 1) g.clearRect(0, 0, 1024, 576);
    const cx = 330 + Math.random() * 340,
      cy = 120 + Math.random() * 170;
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      let a = (i / 26) * TAU + rn() * 0.2,
        x = cx,
        y = cy;
      g.beginPath();
      g.moveTo(x, y);
      const n = 3 + Math.random() * 4;
      for (let k = 0; k < n; k++) {
        a += rn() * 0.35;
        const l = 8 + Math.random() * 13;
        x += Math.cos(a) * l;
        y += Math.sin(a) * l;
        g.lineTo(x, y);
      }
      g.strokeStyle = `rgba(240,248,250,${0.25 + Math.random() * 0.4})`;
      g.lineWidth = 0.5 + Math.random() * 1.1;
      g.stroke();
    }
    for (let r = 9; r < 62; r += 11 + Math.random() * 8) {
      g.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * TAU,
          q = r * (1 + rn() * 0.3);
        i ? g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) : g.moveTo(cx + q, cy);
      }
      g.strokeStyle = 'rgba(235,245,248,.3)';
      g.lineWidth = 0.8;
      g.stroke();
    }
    const q = g.createRadialGradient(cx, cy, 0, cx, cy, 24);
    q.addColorStop(0, 'rgba(245,250,252,.75)');
    q.addColorStop(1, 'rgba(245,250,252,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(cx, cy, 24, 0, TAU);
    g.fill();
  };
  Ld.view = (ck) => {
    if ($c) $c.hidden = !(ck && S.crk && S.alive);
  };
}
