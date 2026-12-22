/* The crash laboratory: a concrete wall across a closed runway, a 747 full of test dummies, and instruments. */
const Ct = { on: !1, ph: 'set', kind: 0, v: 300, cut: 1, fuel: 0, cam: 0 };
{
  const NOSE = 33.05,
    DIST = 60,
    rn = () => Math.random() - 0.5,
    DK = '#20262b',
    YE = '#e0a92a';
  let g = null,
    W = null,
    wall,
    wallM,
    pole,
    tex,
    sit;
  /* site axes: s along the runway toward the wall face, t to the right of it */
  const site = () => {
    const r = Pl.RW[0],
      a = Math.atan2(r.uz, r.ux);
    return { x: r.cx, z: r.cz, ux: r.ux, uz: r.uz, rx: -r.uz, rz: r.ux, a, h: r.h };
  };
  const at = (s, t, y = 0) => V3(sit.x + sit.ux * s + sit.rx * t, GY + y, sit.z + sit.uz * s + sit.rz * t);
  /* ---------- the dummies: one merged mesh per barrel, so they fold, tear and burn with it ---------- */
  const figure = (m, x, y, z, sd, P) => {
    const sk = COL('#c08a45'),
      jt = COL('#23282c'),
      sh = COL(sd < 0.33 ? '#2c4a72' : sd < 0.66 ? '#b2451f' : '#3f4a50'),
      wt = COL('#f0ead8'),
      n0 = () => m.p.length / 3,
      tag = (w, f) => {
        const a = n0();
        f();
        for (let i = a; i < n0(); i++) P.push(y + 0.6, z + 0.12, w, sd);
      };
    tag(0, () => {
      m.box(x, y + 0.6, z + 0.08, 0.34, 0.2, 0.3, sh);
      for (const e of [-1, 1]) {
        m.box(x + e * 0.1, y + 0.585, z - 0.18, 0.14, 0.13, 0.44, sk);
        m.box(x + e * 0.1, y + 0.57, z - 0.4, 0.12, 0.12, 0.1, jt);
        m.box(x + e * 0.1, y + 0.31, z - 0.42, 0.105, 0.42, 0.11, sk);
        m.box(x + e * 0.1, y + 0.055, z - 0.47, 0.095, 0.09, 0.25, jt);
      }
    });
    tag(1, () => {
      m.box(x, y + 0.93, z + 0.1, 0.37, 0.5, 0.22, sh);
      m.box(x, y + 0.95, z - 0.016, 0.05, 0.5, 0.012, wt);
      m.box(x, y + 0.72, z - 0.014, 0.37, 0.045, 0.012, wt);
      for (const e of [-1, 1]) {
        m.box(x + e * 0.235, y + 0.98, z + 0.08, 0.095, 0.36, 0.11, sk);
        m.box(x + e * 0.235, y + 0.8, z + 0.03, 0.1, 0.09, 0.12, jt);
        m.box(x + e * 0.225, y + 0.77, z - 0.14, 0.08, 0.085, 0.32, sk);
        m.box(x + e * 0.22, y + 0.77, z - 0.33, 0.07, 0.05, 0.12, jt);
      }
      m.box(x, y + 1.21, z + 0.1, 0.11, 0.08, 0.11, jt);
    });
    tag(2, () => {
      {
        const R = [
            [0.05, 1.24],
            [0.082, 1.27],
            [0.094, 1.33],
            [0.1, 1.4],
            [0.092, 1.47],
            [0.062, 1.515],
            [0.0, 1.53],
          ],
          n = 11,
          q = (r, h, i) => {
            const a = (i / n) * TAU,
              c = Math.cos(a);
            return [x + Math.sin(a) * r * 0.88, y + h, z + 0.07 - c * r * (c > 0 && h < 1.36 ? 1.12 : 1.04)];
          };
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < n; i++)
            m.quad(
              q(R[j][0], R[j][1], i + 1),
              q(R[j][0], R[j][1], i),
              q(R[j + 1][0], R[j + 1][1], i),
              q(R[j + 1][0], R[j + 1][1], i + 1),
              sk,
            );
        m.box(x, y + 1.365, z - 0.04, 0.028, 0.05, 0.03, sk);
        m.box(x, y + 1.405, z - 0.025, 0.12, 0.022, 0.012, jt);
      }
      for (const e of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const a = i & 1 ? 0.03 : -0.03,
            b = i & 2 ? 0.03 : -0.03;
          m.box(
            x + e * 0.087,
            y + 1.4 + b * 0.8,
            z + 0.07 + a * 0.8,
            0.01,
            0.045,
            0.045,
            i === 0 || i === 3 ? jt : COL('#ece7d2'),
          );
        }
    });
  };
  const people = () => {
    const by = [];
    for (const s of Wr.seats) (by[s.k] ??= []).push(s);
    by.forEach((l, k) => {
      const m = new Wr.Mesh2(),
        P = [];
      l.forEach((s, i) => {
        s.sd = hashI(k, i, 7);
        figure(m, s.x, s.y, s.z, s.sd, P);
      });
      const o = m.geo();
      o.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4));
      const f = Wr.fus[k];
      f.dum = Wr.dress(f, o);
      f.dum.visible = !1;
      f.th = [0, 0, 0, 0];
    });
    const m = new Wr.Mesh2();
    figure(m, 0, -0.75, 0, 0.2, []);
    Sh.reg(
      'dum',
      m.geo(),
      new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.6, side: THREE.DoubleSide }),
      70,
      { sh: 1, vt: 46, r: 0.25 },
    );
  };
  /* ---------- the site ---------- */
  const VS = () =>
    City.shaders.VCOM +
    `varying vec3 vC,vL;varying vec2 vU;void main(){vC=color;vU=uv;vL=position;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`;
  const FS = () =>
    City.shaders.VCOM +
    `varying vec3 vC,vL;varying vec2 vU;uniform sampler2D tT;uniform float uTx;void main(){vec3 n=normalize(vN),a=vC;float px=max(length(fwidth(vP))*.6,1e-3);gL=log2(px);vec3 an=abs(n);vec2 q=an.y>.6?vL.xz:an.x>an.z?vL.zy:vL.xy;
  a*=.72+.34*FB(q,.21)+.16*VN(q,1.9);if(an.y<.6){a*=1.-.2*smoothstep(.5,.85,VN(vec2(q.x*1.6,q.y*.06),1.));vec2 j=abs(fract(q/vec2(3.,1.5))-.5)*vec2(3.,1.5);float jl=max(smoothstep(1.5-.02-px,1.5-.012,j.x),smoothstep(.75-.02-px,.75-.012,j.y));a*=1.-.4*jl*smoothstep(.4,.05,px);vec2 h=(fract(q/vec2(1.5,.75))-.5)*vec2(1.5,.75);a*=1.-.55*smoothstep(.045,.03,length(h))*smoothstep(.06,.015,px);}
  if(uTx>.5){vec4 t=texture2D(tT,vU);a=mix(a,t.rgb*t.rgb*(.8+.25*FB(q,.4)),t.a);}
  a*=1.-.94*burnt(vP);gl_FragColor=vec4(aerial(lit(a,vP,n,skyAO(vP,n)),uCam,vP),1.);}`;
  const mesh = (geo, c, t) => {
    const n = geo.attributes.position.count,
      k = COL(c),
      A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) A.set([k.r, k.g, k.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(A, 3));
    const m = new THREE.Mesh(
      geo,
      G.mat(VS(), FS(), { vc: !0, u: { tT: { value: t || tex }, uTx: { value: t ? 1 : 0 } } }),
    );
    m.castShadow = m.receiveShadow = !0;
    return m;
  };
  const face = () => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 728;
    const x = c.getContext('2d'),
      M = 2048 / 90,
      Y = (h) => 728 - h * M,
      X = (t) => 1024 + t * M;
    /* ruler */ x.fillStyle = '#e9e4d2';
    x.font = '700 26px Arial';
    x.textBaseline = 'middle';
    for (let h = 1; h < 32; h++) {
      const l = h % 5 ? 0.7 : 1.8;
      for (const e of [-1, 1]) {
        x.fillRect(X(e * 43) - (e > 0 ? l * M : 0), Y(h) - 2, l * M, h % 5 ? 3 : 6);
        if (h % 5 === 0) {
          x.textAlign = e > 0 ? 'right' : 'left';
          x.fillText(h + ' m', X(e * (43 - 2.2)), Y(h));
        }
      }
    }
    for (let t = -40; t <= 40; t += 5) {
      x.fillRect(X(t) - 2, Y(1.6), 4, 1.6 * M);
    }
    const cross = (t, h, r) => {
      for (let i = 0; i < 4; i++) {
        x.fillStyle = i % 2 ? '#f2c21c' : '#14181b';
        x.beginPath();
        x.moveTo(X(t), Y(h));
        x.arc(X(t), Y(h), r * M, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
        x.fill();
      }
      x.strokeStyle = '#f3efe2';
      x.lineWidth = 5;
      x.beginPath();
      x.arc(X(t), Y(h), r * M + 5, 0, 7);
      x.stroke();
    };
    cross(0, 6.2, 2.6);
    for (const t of [-21, -11.9, 11.9, 21]) cross(t, 4.6, 1.3);
    for (const t of [-31, 31]) cross(t, 20, 1.3);
    cross(0, 22, 1.6);
    /* warning stripes along the foot and the top */ for (const [h0, h1] of [
      [0, 1.3],
      [30.7, 32],
    ]) {
      x.save();
      x.beginPath();
      x.rect(0, Y(h1), 2048, (h1 - h0) * M);
      x.clip();
      x.fillStyle = '#f2c21c';
      x.fillRect(0, Y(h1), 2048, (h1 - h0) * M);
      x.fillStyle = '#14181b';
      for (let i = -4; i < 90; i++) {
        x.beginPath();
        x.moveTo(i * 52, Y(h0));
        x.lineTo(i * 52 + 26, Y(h0));
        x.lineTo(i * 52 + 26 + 34, Y(h1));
        x.lineTo(i * 52 + 34, Y(h1));
        x.fill();
      }
      x.restore();
    }
    x.fillStyle = '#e9e4d2';
    x.textAlign = 'center';
    x.font = '700 58px Arial';
    x.fillText('IMPACT TEST  747', X(0), Y(27));
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  const build = () => {
    sit = site();
    g = new THREE.Group();
    G.scene.add(g);
    const T = face();
    const bl = document.createElement('canvas');
    bl.width = bl.height = 2;
    tex = new THREE.CanvasTexture(bl);
    /* wall: a slab with buttresses, turned about the point the nose will hit */
    wall = new THREE.Group();
    wall.position.copy(at(0, 0));
    g.add(wall);
    const slab = new THREE.BoxGeometry(14, 32, 90);
    slab.translate(7, 16, 0);
    {
      const u = slab.attributes.uv,
        nn = slab.attributes.normal,
        p = slab.attributes.position;
      for (let i = 0; i < u.count; i++)
        nn.getX(i) < -0.5 ? u.setXY(i, p.getZ(i) / 90 + 0.5, p.getY(i) / 32) : u.setXY(i, 0, 0.5);
    }
    wallM = mesh(slab, '#a9a69c', T);
    wall.add(wallM);
    for (let i = -3; i <= 3; i++) {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(22, 0);
      s.lineTo(0, 26);
      const e = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: !1 });
      e.translate(14, 0, i * 13 - 1.5);
      wall.add(mesh(e, '#97948b'));
    }
    const ped = new THREE.BoxGeometry(18, 0.5, 96);
    ped.translate(8, 0.25, 0);
    wall.add(mesh(ped, '#8a877f'));
    /* steel column */
    pole = new THREE.Group();
    pole.position.copy(at(0, 0));
    g.add(pole);
    for (let i = 0; i < 9; i++) {
      const c = new THREE.CylinderGeometry(1.3, 1.3, 2.8, 28);
      c.translate(1.3, 1.4 + i * 2.8, 0);
      pole.add(mesh(c, i % 2 ? '#d8d5ca' : '#b5261f'));
    }
    {
      const b = new THREE.BoxGeometry(7, 1, 7);
      b.translate(1.3, 0.5, 0);
      pole.add(mesh(b, '#8a877f'));
    }
    /* ruler on the ground: black and white metre squares, a number every ten metres */
    const S = new City.Solid(),
      B = (s, t, y, w, h, d, c) => {
        const p = at(s, t);
        S.box(p.x, GY + y, p.z, w, h, d, sit.a, c);
      };
    for (const t of [-41, 41])
      for (let s = -150; s < 0; s++) {
        B(s + 0.5, t + 0.5, 0.14, 1, 0.1, 1, s & 1 ? '#e6e3d8' : '#15181a');
        B(s + 0.5, t - 0.5, 0.14, 1, 0.1, 1, s & 1 ? '#15181a' : '#e6e3d8');
      }
    for (const t of [-2.5, 2.5]) B(-75, t, 0.09, 150, 0.12, 0.22, '#6d7479');
    for (let s = -148; s < 0; s += 4) B(s, 0, 0.05, 0.5, 0.07, 6, '#4b5054');
    /* lamp masts, camera towers, bunker */
    for (const s of [-108, -64, -20]) {
      B(s, 58, 7, 0.5, 14, 0.5, '#7d858a');
      B(s, 57.6, 13.6, 3.6, 2, 0.4, '#dfe3e4');
      B(s, 57.3, 13.6, 3.3, 1.7, 0.1, '#fbfbf2');
    }
    for (const [s, t] of [
      [-26, 52],
      [8, -54],
      [-86, 52],
    ]) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) B(s + a * 1.2, t + b * 1.2, 3.2, 0.16, 6.4, 0.16, YE);
      for (const y of [1.6, 3.2, 4.8, 6.4]) B(s, t, y, 2.7, 0.1, 2.7, y > 6 ? '#5d656a' : '#7a6a34');
      B(s, t - Math.sign(t) * 0.9, 7, 0.7, 0.5, 1, DK);
    }
    B(-60, 78, 1.6, 14, 3.2, 7, '#8f8c83');
    B(-60, 74.45, 2, 10, 0.7, 0.12, '#101a22');
    B(-60, 78, 3.35, 15, 0.3, 8, '#77746c');
    for (let i = 0; i < 9; i++) B(-125 + i * 13, 66, 0.45, 3.6, 0.9, 0.6, i % 2 ? '#c9c5ba' : '#b83a24');
    const sm = S.build();
    City.group.remove(sm);
    g.add(sm);
    for (let s = 10; s <= 90; s += 10) {
      const c = document.createElement('canvas');
      c.width = 192;
      c.height = 96;
      const x = c.getContext('2d');
      x.fillStyle = '#f0ecdf';
      x.font = '700 84px Arial';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(s, 96, 52);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 8;
      for (const e of [-1, 1]) {
        const q = new THREE.PlaneGeometry(7, 3.5);
        q.rotateX(-Math.PI / 2);
        if (e < 0) q.rotateY(Math.PI);
        const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial());
        m.material.dispose();
        const n = q.attributes.position.count;
        q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0.2), 3));
        m.material = G.mat(
          VS(),
          City.shaders.VCOM +
            `varying vec3 vC,vL;varying vec2 vU;uniform sampler2D tT;void main(){vec4 t=texture2D(tT,vU);if(t.a<.5)discard;gl_FragColor=vec4(aerial(lit(vec3(.62),vP,vec3(0.,1.,0.),1.),uCam,vP),1.);}`,
          { vc: !0, po: -6, u: { tT: { value: t } } },
        );
        const p = at(-s, e * 46);
        m.position.set(p.x, GY + 0.12, p.z);
        m.rotation.y = -sit.a;
        g.add(m);
      }
    }
    g.visible = !1;
  };
  Ct.init = () => {
    build();
    people();
    ui();
  };
  /* ---------- a run ---------- */
  const KV = [
    [50, 900, 10, 300],
    [50, 900, 10, 300],
    [50, 900, 10, 250],
    [10, 110, 5, 40],
  ];
  const pose = () => {
    Jet.root.position.copy(S.pos);
    Jet.root.quaternion.copy(S.q);
    Jet.pose({ flap: 0, gear: S.gear, spoil: 0, ail: 0, ele: 0, rud: 0, fx: 0, wheel: 0 }, 0);
  };
  const look = () => {
    wall.visible = Ct.kind < 2;
    pole.visible = Ct.kind === 2;
    wall.rotation.y = -sit.a + (Ct.kind === 1 ? -35 * DEG : 0);
    pole.rotation.y = -sit.a;
    for (const m of wall.children) m.updateMatrixWorld(!0);
  };
  const setup = () => {
    if (!g) return;
    Ct.ph = 'set';
    Ct.tr = [[], [], []];
    Ct.res = null;
    Ct.t = 0;
    look();
    const drop = Ct.kind === 3,
      v = Ct.v / 3.6,
      h = drop ? Math.max(0.4, (v * v) / 19.62) : 0,
      p = at(drop ? -46 : -NOSE - DIST, 0);
    S.wreck = !1;
    S.alive = !0;
    S.set(p.x, GY + (drop ? 3.6 + h : 5.92), p.z, sit.h, 0, { gear: drop ? 0 : 1, thr: 0, pitch: 0 });
    S.vel.set(0, 0, 0);
    S.fx = 0;
    S.basis();
    for (const e of Jet.eng) e.n1 = 0.25;
    Jet.root.visible = !0;
    pose();
    Wr.start();
    Wr.sled = !0;
    for (const b of Wr.B) {
      if (!Ct.fuel) b.fuel0 = 0;
      b.gp = 0;
    }
    for (const f of Wr.fus)
      if (f.dum) {
        f.dum.visible = !0;
        f.th.fill(0);
        f.u.uDm.value.set(0, 0, 0, 0);
      }
    Wr.wall = null;
    draw();
  };
  Ct.begin = () => {
    Ct.on = !0;
    g.visible = !0;
    $c.hidden = !1;
    Ct.cam = Ct.cam || 0;
    setup();
    cutaway();
  };
  Ct.end = () => {
    if (!Ct.on) return;
    Ct.on = !1;
    Wr.sled = !1;
    Wr.wall = null;
    g.visible = !1;
    $c.hidden = !0;
    Wr.U.uCut.value.w = 0;
    for (const f of Wr.fus) if (f.dum) f.dum.visible = !1;
    for (const r of Wr.ride)
      if (r.hid) {
        r.hid = 0;
        r.c.visible = !0;
      }
  };
  const cutaway = () => {
    const on = Ct.cut && Ct.cam !== 2 && Ct.on;
    Wr.U.uCut.value.set(-1, 0.12, 0, on ? 1 : 0);
    for (const r of Wr.ride) {
      const h = on && r.b.hull && (r.cx < -0.15 || r.belly);
      if (h) {
        if (r.c.visible) {
          r.hid = 1;
          r.c.visible = !1;
        }
      } else if (r.hid) {
        r.hid = 0;
        r.c.visible = !0;
      }
    }
  };
  Ct.go = () => {
    if (Ct.ph !== 'set') return;
    Ct.ph = 'run';
    const v = Ct.v / 3.6;
    if (Ct.kind < 3) S.vel.set(sit.ux * v, 0, sit.uz * v);
    else S.vel.set(0, 0, 0);
    Snd.click();
    draw();
  };
  const hit = () => {
    Wr.sled = !1;
    const k = Ct.kind,
      p = at(0, 0);
    if (k < 3) {
      const a = k === 1 ? -35 * DEG : 0,
        nx = -(sit.ux * Math.cos(a) - sit.rx * Math.sin(a)),
        nz = -(sit.uz * Math.cos(a) - sit.rz * Math.sin(a));
      Wr.wall =
        k === 2
          ? { x: p.x, z: p.z, nx: -sit.ux, nz: -sit.uz, t: 2.6, w: 1.3, h: GY + 25 }
          : { x: p.x, z: p.z, nx, nz, t: 14, w: 45, h: GY + 32 };
    }
    pose();
    const sp = S.vel.length();
    S.w.set(0, 0, 0);
    S.wreckNow(
      k < 3 ? p.clone().setY(GY + 6) : S.pos.clone().setY(GY),
      k < 3 ? V3(-sit.ux, 0, -sit.uz) : V3(0, 1, 0),
      sp,
      k < 3 ? 'bld' : 'gnd',
    );
    S.impact.v = sp;
    for (const b of Wr.B) if (!Ct.fuel) b.fuel0 = 0;
    for (const f of Wr.fus) if (f.dum) f.dum.visible = !0;
    Ct.ph = 'hit';
    Ct.t = 0;
    Ct.p0 = Wr.fus[17].p.clone();
    for (const r of Wr.ride) r.hid = 0;
    cutaway();
    draw();
  };
  /* while it is on the rails; true contact hands it to the wreck solver */
  Ct.step = (dt) => {
    if (Ct.ph !== 'run') {
      Wr.place();
      return;
    }
    if (Ct.kind === 3) {
      S.vel.y -= 9.81 * dt;
      S.pos.addScaledVector(S.vel, dt);
      if (S.pos.y <= GY + 3.35) {
        S.pos.y = GY + 3.35;
        hit();
        return;
      }
    } else {
      S.pos.addScaledVector(S.vel, dt);
      const s = (S.pos.x - sit.x) * sit.ux + (S.pos.z - sit.z) * sit.uz;
      if (s + NOSE >= -0.35) {
        hit();
        return;
      }
    }
    S.V = S.vel.length();
    Wr.place();
  };
  /* ---------- instruments ---------- */
  const lz = V3(),
    q1 = new THREE.Quaternion();
  let smp = 0,
    dr = 0;
  Ct.after = (dt) => {
    if (!Ct.on) return;
    if (Ct.ph === 'hit' && dt > 0) {
      Ct.t += dt;
      for (const f of Wr.fus) {
        if (!f.dum) continue;
        /* belted bodies swing with what the frame does */ lz.copy(f.a || lz.set(0, 0, 0)).applyQuaternion(
          q1.copy(f.q).invert(),
        );
        const h = f.th;
        let n = Math.ceil(dt / 0.004);
        const d = dt / n;
        while (n--) {
          h[1] += (clamp(lz.z, -60, 120) * 7 + Math.max(0, lz.y) * 2.2 - h[0] * 160 - h[1] * 11) * d;
          h[0] += h[1] * d;
          if (h[0] > 1.42) {
            h[0] = 1.42;
            h[1] *= -0.2;
          }
          if (h[0] < -0.2) {
            h[0] = -0.2;
            h[1] *= -0.2;
          }
          h[3] += (clamp(-lz.x, -60, 60) * 4 - h[2] * 160 - h[3] * 11) * d;
          h[2] = clamp(h[2] + h[3] * d, -0.7, 0.7);
        }
        f.u.uDm.value.set(h[0], h[2], 0, 0);
      }
      smp -= dt;
      if (smp <= 0 && Ct.t < 4) {
        smp = 0.004;
        [3, 9, 14].forEach((k, i) => {
          const f = Wr.fus[k];
          Ct.tr[i].push(Ct.t, f.pul ? 0 : f.a.length());
        });
      }
    }
    if ((dr -= G.rdt || 0.016) < 0) {
      dr = 0.12;
      if (Ct.ph === 'hit') {
        judge();
        draw();
      }
    }
  };
  /* what each seat went through. 0 fine, 1 minor, 2 severe, 3 not survivable */
  const judge = () => {
    const c = [0, 0, 0, 0];
    for (const s of Wr.seats) {
      const f = Wr.fus[s.k];
      let l = 0;
      const u = (s.z - f.z0) / f.L,
        cr = Math.abs(f.cr),
        t = f.cr >= 0 ? u : 1 - u;
      const pk = f.gp * (0.82 + 0.36 * s.sd);
      if (f.pul || (cr > 0.04 && t < Math.min(1, cr / 0.8) + 0.1)) l = 3;
      else {
        l = pk < 16 ? 0 : pk < 34 ? 1 : pk < 70 ? 2 : 3;
        if (f.fl > 0) {
          const q = s.x * f.fd[0] + (s.y + 0.8) * f.fd[1] - (f.fr - f.fl);
          if (q > -0.35) l = 3;
        }
        if (f.tear > 0.35) l = Math.max(l, 2);
      }
      s.l = Math.max(l, Ct.res ? s.l || 0 : 0);
      c[s.l]++;
    }
    Ct.res = c;
    return c;
  };
  Ct.rows = () => {
    const c = Ct.res || judge(),
      z = Ct.zh(),
      m = [3, 9, 14].map((k) => Math.round(Wr.fus[k].gp)),
      cr = Wr.fus.reduce((a, f) => a + Math.min(1, Math.abs(f.cr)) * f.L * 0.8, 0),
      u = z ? ' 米' : ' m';
    return [
      [z ? '撞击速度' : 'Impact speed', Math.round(S.impact.v * 3.6) + (z ? ' 公里/时' : ' km/h')],
      [z ? '机身压短' : 'Hull crushed', cr.toFixed(1) + u],
      [z ? '峰值 前 / 中 / 后' : 'Peak front / mid / rear', m.join(' / ') + ' G'],
      [z ? '安全' : 'Unhurt', c[0]],
      [z ? '轻伤' : 'Minor', c[1]],
      [z ? '重伤' : 'Severe', c[2]],
      [z ? '致命' : 'Fatal', c[3]],
    ];
  };
  /* ---------- cameras ---------- */
  const cp = V3(),
    cf = V3(),
    fo = V3(),
    of = V3();
  Ct.camera = (c, dt, cut, lk, zoom) => {
    const s = (S.pos.x - sit.x) * sit.ux + (S.pos.z - sit.z) * sit.uz,
      k = 1 - Math.exp(-dt * 3);
    c.up.set(0, 1, 0);
    let fov = 46,
      near = 1;
    const orbit = (f, a, e, r) => {
      if (cut) fo.copy(f);
      else fo.lerp(f, 1 - Math.exp(-dt * 5));
      const A = a + lk.x,
        E = clamp(e + lk.y * 1.1, 0.015, 1.5),
        R = r * zoom;
      cp.set(
        fo.x + Math.cos(A) * Math.cos(E) * R,
        Math.max(GY + 1.2, fo.y + Math.sin(E) * R),
        fo.z + Math.sin(A) * Math.cos(E) * R,
      );
      c.position.copy(cp);
      c.lookAt(fo);
    };
    void k;
    const right = Math.atan2(-sit.rz, -sit.rx);
    if (Ct.cam === 0) {
      const m = S.wreck ? -26 : clamp(s + 22, -66, -26);
      cf.copy(at(m, 0, 7));
      orbit(cf, right + 0.2, 0.2, S.wreck ? 88 : mix(88, 108, clamp((-26 - m) / 40, 0, 1)));
    } else if (Ct.cam === 1) {
      if (S.wreck) {
        Wr.focus(cf);
        cf.y = Math.max(cf.y, GY + 5);
      } else cf.copy(S.pos);
      orbit(cf, right + 0.7, 0.24, 74);
    } else if (Ct.cam === 2) {
      let i = 11;
      while (i < 16 && Wr.fus[i].pul) i++;
      const b = Wr.fus[i];
      of.set(0.0, 0.98, b.z0 + b.L * 0.55)
        .sub(b.c)
        .applyQuaternion(b.q);
      c.position.copy(b.p).add(of);
      c.quaternion.copy(b.q);
      c.rotateY(-lk.x);
      c.rotateX(-0.06 - lk.y);
      fov = 70;
      near = 0.12;
    } else if (Ct.cam === 3) {
      cf.copy(at(S.wreck ? -30 : clamp(s, -60, -30), 0, 0));
      orbit(cf, right, 1.45, 118);
    } else {
      cp.copy(at(-12, -46, 4.5));
      cf.copy(S.wreck ? at(-10, 0, 6) : S.pos);
      if (cut) fo.copy(cf);
      else fo.lerp(cf, 1 - Math.exp(-dt * 5));
      c.position.copy(cp);
      c.lookAt(fo);
      c.rotateY(-lk.x);
      c.rotateX(-lk.y);
      fov = clamp(52 * zoom, 18, 75);
    }
    if (c.near !== near || Math.abs(c.fov - fov) > 0.02) {
      c.near = near;
      c.fov = fov;
      c.updateProjectionMatrix();
    }
  };
  Ct.next = () => {
    Ct.cam = (Ct.cam + 1) % 5;
    cutaway();
    draw();
  };
  Ct.key = (k, e) => {
    if (k === 'c') {
      if (!e.repeat) Ct.next();
      return 1;
    }
    if (k === 'x') {
      if (!e.repeat) {
        Ct.cut ^= 1;
        cutaway();
        draw();
      }
      return 1;
    }
    if (Ct.ph === 'set') {
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (!e.repeat) Ct.go();
        return 1;
      }
      if (k.startsWith('Arrow')) {
        e.preventDefault();
        const r = KV[Ct.kind],
          d = (k === 'ArrowUp' || k === 'ArrowRight' ? 1 : -1) * r[2];
        Ct.v = clamp(Ct.v + d, r[0], r[1]);
        setup();
        return 1;
      }
    } else if (k === ' ') {
      e.preventDefault();
      return 1;
    }
    return 0;
  };
  /* ---------- panel ---------- */
  let $c,
    cv,
    x,
    els = {};
  Ct.zh = () => document.documentElement.lang !== 'en';
  const el = (t, c, p, tx) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (tx !== undefined) e.textContent = tx;
    p?.append(e);
    return e;
  };
  const ui = () => {
    $c = el('div', '', document.body);
    $c.id = 'ct';
    $c.hidden = !0;
    const a = el('div', 'cta', $c);
    els.seg = el('div', 'seg', a);
    for (let i = 0; i < 4; i++) {
      const b = el('button', '', els.seg);
      b.onclick = () => {
        Ct.kind = i;
        Ct.v = KV[i][3];
        setup();
        b.blur();
      };
    }
    const r = el('label', 'rg', a);
    els.vl = el('span', '', r);
    els.vi = el('input', '', r);
    els.vi.type = 'range';
    els.vb = el('b', '', r);
    els.vi.oninput = () => {
      Ct.v = +els.vi.value;
      setup();
    };
    els.vi.onchange = () => els.vi.blur();
    const o = el('div', 'tg', a);
    els.cut = el('button', '', o);
    els.fu = el('button', '', o);
    els.cam = el('button', '', o);
    els.cut.onclick = () => {
      Ct.cut ^= 1;
      cutaway();
      draw();
      els.cut.blur();
    };
    els.fu.onclick = () => {
      Ct.fuel ^= 1;
      setup();
      els.fu.blur();
    };
    els.cam.onclick = () => {
      Ct.next();
      Ct.jump = 1;
      els.cam.blur();
    };
    els.go = el('button', 'go2', a);
    els.go.onclick = () => {
      els.go.blur();
      Ct.go();
    };
    els.set = [els.seg, r, els.fu, els.go];
    cv = el('canvas', '', $c);
    cv.width = 640;
    cv.height = 520;
    x = cv.getContext('2d');
  };
  const CO = ['#4fbf6b', '#ecc52f', '#ee7d22', '#e2342f'];
  const draw = () => {
    if (!$c) return;
    const z = Ct.zh(),
      r = KV[Ct.kind],
      set = Ct.ph === 'set';
    for (const e of els.set) e.hidden = !set;
    [...els.seg.children].forEach((b, i) => {
      b.textContent = (
        z ? ['正面撞墙', '斜着撞墙', '撞钢柱', '平摔'] : ['Head-on wall', 'Angled wall', 'Steel column', 'Flat drop']
      )[i];
      b.setAttribute('aria-pressed', i === Ct.kind);
    });
    els.vl.textContent = Ct.kind === 3 ? (z ? '落地速度' : 'Sink speed') : z ? '速度' : 'Speed';
    els.vi.min = r[0];
    els.vi.max = r[1];
    els.vi.step = r[2];
    els.vi.value = Ct.v;
    els.vb.textContent = Ct.v + (z ? ' 公里/时' : ' km/h');
    els.cut.textContent = (z ? '剖面 X：' : 'Cutaway X: ') + (Ct.cut ? (z ? '开' : 'on') : z ? '关' : 'off');
    els.fu.textContent = (z ? '油箱：' : 'Tanks: ') + (Ct.fuel ? (z ? '加满' : 'full') : z ? '空的' : 'empty');
    els.cam.textContent =
      (z ? '镜头 C：' : 'Camera C: ') +
      (z ? ['侧面', '跟着飞机', '客舱里', '正上方', '墙边'] : ['Side', 'Follow', 'Cabin', 'Overhead', 'By the wall'])[
        Ct.cam
      ];
    els.go.textContent = z ? '撞（空格）' : 'Launch (space)';
    const w = cv.width,
      hh = cv.height;
    x.clearRect(0, 0, w, hh);
    x.fillStyle = '#0b1720d9';
    x.fillRect(0, 0, w, hh);
    const f = (s, b) => {
      x.font = (b ? '700 ' : '') + s + 'px B612,"PingFang SC","Microsoft YaHei",sans-serif';
    };
    x.textBaseline = 'middle';
    /* seat map: nose to the left, main deck and upper deck */
    f(20, 1);
    x.fillStyle = '#f3f6f7';
    x.textAlign = 'left';
    x.fillText(z ? '假人状态' : 'Dummies', 20, 26);
    f(16);
    const Z0 = -32,
      sc = 600 / 66,
      X = (v) => 24 + (v - Z0) * sc;
    const deck = (y0, lo, up) => {
      x.strokeStyle = '#ffffff40';
      x.lineWidth = 2;
      x.beginPath();
      const a = X(up ? -29 : -32),
        b = X(up ? -10 : 36),
        h = up ? 30 : 43;
      x.moveTo(a + h * 1.5, y0 - h);
      x.lineTo(b - (up ? 6 : 120), y0 - h);
      x.quadraticCurveTo(b, y0 - h * 0.5, b, y0);
      x.quadraticCurveTo(b, y0 + h * 0.5, b - (up ? 6 : 120), y0 + h);
      x.lineTo(a + h * 1.5, y0 + h);
      x.quadraticCurveTo(a, y0 + h, a, y0);
      x.quadraticCurveTo(a, y0 - h, a + h * 1.5, y0 - h);
      x.stroke();
      void lo;
    };
    deck(78, 0, 1);
    deck(170, 0, 0);
    for (const s of Wr.seats) {
      const up = s.y > 1,
        cx = X(s.z),
        cy = (up ? 78 : 170) + s.x * 13.5;
      x.fillStyle = Ct.res ? CO[s.l || 0] : '#8fa1ad';
      x.fillRect(cx - 3.2, cy - 2.9, 6.2, 5.8);
    }
    const c = Ct.res || [Wr.seats.length, 0, 0, 0],
      nm = z ? ['安全', '轻伤', '重伤', '致命'] : ['Unhurt', 'Minor', 'Severe', 'Fatal'];
    f(18);
    for (let i = 0; i < 4; i++) {
      const xx = 24 + i * 150;
      x.fillStyle = Ct.res ? CO[i] : '#8fa1ad';
      x.fillRect(xx, 234, 14, 14);
      x.fillStyle = '#f3f6f7';
      x.fillText(nm[i] + '  ' + (Ct.res ? c[i] : i ? 0 : c[0]), xx + 22, 242);
    }
    /* load traces */
    const gx = 64,
      gy = 294,
      gw = w - gx - 24,
      gh = 176;
    f(20, 1);
    x.fillStyle = '#f3f6f7';
    x.fillText(z ? '座舱过载（G）' : 'Cabin load (G)', 20, 274);
    let mx = 20,
      tm = 0.5;
    for (const t of Ct.tr || [])
      for (let i = 0; i < t.length; i += 2) {
        mx = Math.max(mx, t[i + 1]);
        if (t[i + 1] > 1.5) tm = Math.max(tm, t[i] + 0.1);
      }
    tm = Math.min(tm, 4);
    const st = mx > 160 ? 100 : mx > 80 ? 50 : mx > 40 ? 20 : 10;
    mx = Math.ceil(mx / st) * st;
    f(15);
    x.textAlign = 'right';
    for (let v = 0; v <= mx; v += st) {
      const y = gy + gh - (gh * v) / mx;
      x.strokeStyle = '#ffffff22';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(gx, y);
      x.lineTo(gx + gw, y);
      x.stroke();
      x.fillStyle = '#b9c6ce';
      x.fillText(v, gx - 8, y);
    }
    x.textAlign = 'center';
    const ts = tm > 2 ? 0.5 : tm > 1 ? 0.25 : 0.1;
    for (let t = 0; t <= tm + 1e-6; t += ts)
      x.fillText(t.toFixed(ts < 0.2 ? 1 : 2) + (z ? ' 秒' : ' s'), gx + (gw * t) / tm, gy + gh + 16);
    const TC = ['#ff6b57', '#ffd05a', '#5cc4ff'],
      tn = z ? ['前舱', '中舱', '后舱'] : ['Front', 'Middle', 'Rear'];
    x.textAlign = 'left';
    (Ct.tr || []).forEach((t, i) => {
      x.strokeStyle = TC[i];
      x.lineWidth = 2.5;
      x.beginPath();
      for (let j = 0; j < t.length && t[j] <= tm; j += 2) {
        const a = gx + (gw * t[j]) / tm,
          b = gy + gh - gh * Math.min(1, t[j + 1] / mx);
        j ? x.lineTo(a, b) : x.moveTo(a, b);
      }
      x.stroke();
      x.fillStyle = TC[i];
      x.fillRect(250 + i * 130, 268, 22, 5);
      x.fillStyle = '#f3f6f7';
      f(17);
      x.fillText(tn[i], 278 + i * 130, 273);
    });
  };
  Ct.draw = draw;
  /* seats and dummies that come out where the hull parts */
  Ct.spill = (p, v, n) => {
    if (!Ct.on) return;
    for (let i = 0; i < n; i++)
      Sh.add(
        'dum',
        { x: p.x + rn() * 5, y: Math.max(GY + 0.6, p.y + rn() * 3), z: p.z + rn() * 5 },
        {
          x: v.x * (0.3 + Math.random() * 0.6) + rn() * 12,
          y: Math.max(0, v.y * 0.4) + 2 + Math.random() * 7,
          z: v.z * (0.3 + Math.random() * 0.6) + rn() * 12,
        },
        { s: 1, w: 7 },
      );
  };
}
