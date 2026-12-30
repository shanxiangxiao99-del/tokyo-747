/* The dummies in the landmarks: they sit at desks and tables, look at things, talk, walk to and fro. land.js says where (Lm.K[k].people:
   x, y of the floor, z, way they look, what they do, how far they walk). Drawn from the limbs of dummy.js, only the nearest ones.
   When something strikes they duck, then run from it; whose floor breaks is thrown out and goes on in dummy.js, joints and all.
   Gu.add(object of Br, people), Gu.scare(o, x, y, z, r, vx, vy, vz): something broke there. (The object itself is made in break.js.) */
{
  const LV = G.level,
    MAX = LV > 1 ? 220 : LV ? 130 : 24 /* drawn at once */,
    FAR = LV > 1 ? 300 : LV ? 220 : 90,
    NEAR = 26,
    /* so many may fly at once */ FLY = LV > 1 ? 70 : LV ? 40 : 10,
    L = (Gu.L = []) /* one entry per landmark */,
    rn = () => Math.random() - 0.5,
    P3 = Math.PI / 180;
  /* a pose: height of the hips, lean, nod, then arms (raise forwards, outwards, elbow) left and right, legs (thigh, outwards, knee) */
  const NP = 15,
    PO = (a) => Float32Array.from(a, (v, i) => (i ? v * P3 : v)),
    POSE = {
      sit: PO([0.545, 4, 6, 28, 6, 40, 24, 8, 52, 86, 5, 84, 88, 5, 88]),
      type: PO([0.545, 9, 10, 34, 8, 74, 38, 8, 70, 84, 6, 78, 90, 6, 92]),
      eat: PO([0.545, 12, 12, 42, 10, 62, 40, 9, 76, 86, 6, 86, 88, 6, 82]),
      stand: PO([0.99, 1, 4, 2, 7, 14, 3, 7, 12, 1, 3, 3, -2, 3, 2]),
      look: PO([0.99, -1, -8, 24, 12, 96, 4, 8, 16, 3, 4, 5, -3, 4, 1]),
      talk: PO([0.99, 2, 5, 34, 14, 78, 6, 9, 24, 2, 4, 4, -2, 4, 2]),
      walk: PO([0.975, 4, 2, 0, 7, 20, 0, 7, 20, 0, 1, 8, 0, 1, 8]),
      run: PO([0.94, 17, -8, 0, 9, 92, 0, 9, 92, 0, 1, 30, 0, 1, 30]),
      duck: PO([0.44, 46, 30, 142, 24, 128, 138, 26, 124, 118, 10, 140, 96, 12, 128]),
      sitduck: PO([0.53, 58, 34, 140, 22, 126, 136, 24, 130, 88, 7, 96, 90, 7, 92]),
      /* lies flat on the floor and covers his head */
      brace: PO([0.52, 34, 40, 128, 30, 134, 134, 30, 130, 104, 12, 126, 60, 14, 104]),
    };
  const CALM = ['sit', 'look', 'walk', 'type', 'talk', 'eat'];
  /* sides: neck, shoulders, hips; lengths */
  const UA = 0.3,
    TH = 0.43;
  let M = null;
  const KIND = ['torso', 'head', 'uarm', 'farm', 'thigh', 'shin'],
    PER = { torso: 1, head: 1, uarm: 2, farm: 2, thigh: 2, shin: 2 };
  Gu.init = () => {
    if (M || !Du.geo) return;
    const { VCOM } = City.shaders,
      mt = G.mat(
        `${VCOM}varying vec3 vC;void main(){vC=color;
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
        `${VCOM}varying vec3 vC;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>.2)n=-n;float ao=max(skyAO(vP,n),.3),sv=sunVis(vP,n);
 /* under a roof: the light of the room */float in0=smoothstep(1.5,-3.,vP.y-textureLod(tHm,huv(vP.xz),0.).r);ao=mix(ao,.5,in0);
 vec3 c=litv(vC,vP,n,ao,sv)+vC*in0*(uAmb*.12+vec3(1.,.82,.6)*uNt*uNt*.09),R=reflect(V,n);float f=pow(1.-max(dot(-V,n),0.),5.);
 c+=(skyL(vec3(R.x,max(R.y,.02),R.z))*ao*.6+uSunC*sv*pow(max(dot(R,uSun),0.),40.)*.5)*(.04+.5*f);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { vc: !0, side: THREE.DoubleSide },
      );
    M = {};
    for (const k of KIND)
      M[k] = [LV > 1 ? 14 : 10, 6].map((s, l) => {
        const o = new THREE.InstancedMesh(Du.geo(k, s), mt, (l ? MAX : 40) * PER[k]);
        o.count = 0;
        o.frustumCulled = !1;
        o.castShadow = !l;
        o.setColorAt(0, new THREE.Color(1, 1, 1));
        o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        o.setMatrixAt(0, m4.makeTranslation(0, -900, 0));
        o.count = 1;
        G.scene.add(o);
        return o;
      });
    Gu.M = M;
  };
  const v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    q0 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    X = V3(),
    Y = V3(),
    Z = V3(),
    WHITE = new THREE.Color(1, 1, 1),
    UP = V3(0, 1, 0);
  let TOP = null,
    BOT = null;
  const loc = (o, x, y, z) =>
      v0
        .set(x - o.x, y - o.y, z - o.z)
        .applyQuaternion(q0.set(-o.qx, -o.qy, -o.qz, o.qw))
        .multiplyScalar(1 / o.s),
    wld = (o, x, y, z, v = v0) => {
      v.set(x * o.s, y * o.s, z * o.s).applyQuaternion(q0.set(o.qx, o.qy, o.qz, o.qw));
      v.x += o.x;
      v.y += o.y;
      v.z += o.z;
      return v;
    };
  Gu.add = (o, P) => {
    if (!P || !P.length) return;
    TOP ??= Cab.TOP.map((c) => COL(c));
    BOT ??= Cab.BOT.map((c) => COL(c));
    const e = { o, G: [], hurt: 0 },
      R = RNG(P.length + 5);
    for (const [x, y, z, a, k, l] of P) {
      const i = Br.under(o, x, y, z, 0.22, 0.9);
      if (i < 0) continue;
      const fy = Br.fy;
      /* something in the way of who stands? */
      if (k === 1 || k === 2 || k === 4) {
        const t = Br.under(o, x, fy + 1.7, z, 0.1, 1.55);
        if (t >= 0 && Br.fy > fy + 0.25) continue;
      }
      e.G.push({
        /* place in the axes of the model, home, piece he stands on */
        x,
        y: fy,
        z,
        a,
        hx: x,
        hy: fy,
        hz: z,
        ha: a,
        hi: i,
        i,
        k,
        l: l || 0,
        sd: R(),
        st: 0 /* 0 calm, 1 ducks, 2 runs, 3 cowers, 4 rides on a piece that moves, 9 gone */,
        t: 0,
        wt: 0,
        v: 0,
        c: null /* pose now */,
        tx: 0,
        tz: 0,
        px: 0,
        py: 0,
        pz: 0,
      });
    }
    L.push(e);
    return e.G.length;
  };
  Gu.clear = () => {
    L.length = 0;
  };
  Gu.reset = () => {
    for (const e of L) {
      if (!e.hurt) continue;
      e.hurt = 0;
      for (const g of e.G) {
        g.x = g.hx;
        g.y = g.hy;
        g.z = g.hz;
        g.a = g.ha;
        g.i = g.hi;
        g.st = g.t = g.v = g.wt = 0;
        g.c = null;
      }
    }
  };
  /* he leaves the place he stood on */
  let fly = 0;
  const toss = (e, g, vx, vy, vz, br, k) => {
    const o = e.o;
    if (g.st === 4) v2.set(g.px, g.py, g.pz);
    else wld(o, g.x, g.y, g.z, v2);
    g.st = 9;
    const c = G.cam.position,
      d = v2.distanceTo(c);
    if (fly >= FLY || d > 520) return;
    fly++;
    v2.y += g.k === 0 || g.k === 3 || g.k === 5 ? 0.6 : 0.95;
    const w = way(o, g.a);
    Du.add(v2, q0.setFromAxisAngle(UP, w), v1.set(vx, vy, vz), { k, w: 5 + k * 1.6, br });
  };
  /* the model of a dummy looks along -z */
  const way = (o, a) => Math.atan2(-Math.cos(a), -Math.sin(a)) + 2 * Math.atan2(o.qy, o.qw);
  Gu.scare = (o, x, y, z, r, vx, vy, vz) => {
    const e = L.find((q) => q.o === o);
    if (!e) return;
    e.hurt = 1;
    loc(o, x, y, z);
    const lx = v0.x,
      ly = v0.y,
      lz = v0.z,
      sp = Math.hypot(vx, vy, vz);
    for (const g of e.G) {
      if (g.st === 9) continue;
      const dx = g.x - lx,
        dy = g.y + 0.9 - ly,
        dz = g.z - lz,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 70) continue;
      if (sp > 8 && d < r * 1.05 + 0.4) {
        /* in the way of it */
        const f = 0.18 + 0.5 * Math.random();
        toss(
          e,
          g,
          vx * f + rn() * sp * 0.2,
          vy * f + (rn() + 0.3) * sp * 0.16,
          vz * f + rn() * sp * 0.2,
          clamp(0.1 + sp / 380, 0.1, 0.5),
          5 + sp * 0.05,
        );
        continue;
      }
      g.fx = lx;
      g.fz = lz;
      if (g.st === 0) {
        g.st = 1;
        /* the news travels, and nobody is as quick as the next */
        g.wt = d / 90 + Math.random() * 0.25;
        g.t = 0;
        g.du = 0.7 + Math.random() * 1.5 + d * 0.012;
      } else if (g.st === 3 && Math.random() < 0.3) g.st = 2;
    }
  };
  /* one step of running: is there a floor, is the way clear? */
  const ahead = (o, g, d) => {
    const x = g.x + Math.cos(g.a) * d,
      z = g.z + Math.sin(g.a) * d,
      i = Br.under(o, x, g.y, z, 0.45, 0.7);
    if (i < 0) return 0;
    const fy = Br.fy,
      t = Br.under(o, x, fy + 1.5, z, 0.1, 1.2);
    return t < 0 || Br.fy < fy + 0.3 ? 1 : 0;
  };
  let fr = 0;
  Gu.step = (dt) => {
    if (!(dt > 0)) return;
    fr++;
    /* the slots of those who lie still are free again */
    fly = Math.min(fly, Du.live || 0);
    const cp = G.cam.position,
      /* much is falling: those who run look ahead half as often and twice as far */
      rare = G.phys > 6,
      T0 = performance.now();
    let asked = 0,
      late = 0;
    for (const e of L) {
      const o = e.o,
        far = Math.hypot(o.cx - cp.x, o.cy - cp.y, o.cz - cp.z) - o.cr > 900;
      if (!e.hurt) continue;
      /* who had to wait for his look ahead is the first one in the next picture */
      const N0 = e.G.length,
        n0 = (e.n0 || 0) % (N0 || 1);
      for (let nn = 0; nn < N0; nn++) {
        const n = (nn + n0) % N0,
          g = e.G[n];
        if (g.st === 9) continue;
        const s = o.st[g.i];
        if (s) {
          if (far || s === 4) {
            /* ground to pieces under his feet */
            toss(e, g, (o.jx || 0) * 0.12 + rn() * 5, Math.random() * 3, (o.jz || 0) * 0.12 + rn() * 5, 0.12, 4);
            continue;
          }
          /* it moves: he goes along until it tilts, drops or throws him */
          const D = o.D,
            j = g.i * 8;
          q0.set(D[j + 4], D[j + 5], D[j + 6], D[j + 7]);
          v0.set(g.x * o.s, g.y * o.s, g.z * o.s).applyQuaternion(q0);
          const x = D[j] + v0.x,
            y = D[j + 1] + v0.y,
            z = D[j + 2] + v0.z;
          if (g.st !== 4) {
            g.st = 4;
            wld(o, g.x, g.y, g.z, v1);
            g.px = v1.x;
            g.py = v1.y;
            g.pz = v1.z;
            g.t = 0;
            g.lim = 0.86 + Math.random() * 0.12;
          }
          g.t += dt;
          const vx = (x - g.px) / dt,
            vy = (y - g.py) / dt,
            vz = (z - g.pz) / dt;
          g.px = x;
          g.py = y;
          g.pz = z;
          v1.set(0, 1, 0)
            .applyQuaternion(q0)
            .applyQuaternion(q0.set(-o.qx, -o.qy, -o.qz, o.qw));
          if (s > 1 || v1.y < g.lim || vy < -3.5) {
            const k = clamp(Math.hypot(vx, vy, vz) * 0.12, 1, 7);
            toss(
              e,
              g,
              clamp(vx, -60, 60) + rn() * 3,
              clamp(vy, -30, 30) + Math.random() * 1.5,
              clamp(vz, -60, 60) + rn() * 3,
              0.05,
              k,
            );
          }
          continue;
        }
        if (!g.st) continue;
        g.t += dt;
        if (g.st === 1) {
          if (g.t > g.wt + g.du) {
            /* up and away from it, on whatever floor there is */
            g.st = 2;
            g.t = 0;
            g.a = Math.atan2(g.z - g.fz, g.x - g.fx) + rn() * 1.2;
            g.go = 2.5 + Math.random() * 5;
          }
        } else if (g.st === 2) {
          if ((n + fr) % (rare ? 8 : 4) === 0) g.due = 1;
          /* hundreds running at once took seven milliseconds: a fixed share of every picture, the rest look a picture later */
          if (g.due && asked && performance.now() - T0 > 1.3) {
            if (!late) (late = 1), (e.n0 = n);
          } else if (g.due) {
            g.due = 0;
            asked++;
            let ok = ahead(o, g, rare ? 1.6 : 0.9);
            for (let q = 0; q < 3 && !ok; q++) {
              g.a += (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.2);
              ok = ahead(o, g, rare ? 1.6 : 0.9);
            }
            if (!ok) {
              g.st = 3;
              g.v = 0;
              continue;
            }
            const i = Br.under(o, g.x, g.y, g.z, 0.45, 0.7);
            if (i >= 0) {
              g.i = i;
              g.y = Br.fy;
            }
          }
          g.v = Math.min(4.6 + g.sd, g.v + dt * 7);
          g.x += Math.cos(g.a) * g.v * dt;
          g.z += Math.sin(g.a) * g.v * dt;
          if (g.t > g.go) {
            g.st = 3;
            g.v = 0;
          }
        }
      }
    }
  };
  /* ---------- pictures ---------- */
  const cur = new Float32Array(NP),
    N = {},
    DU = [3, 9, 16, 26, 40, 60, 90, 130, 190, 300].map((v) => v * v),
    cnt = new Int32Array(DU.length + 1);
  const limb = (k, l, ox, oy, oz, c) => {
    /* Y: along the limb, Z: roughly backwards */
    const o = M[k][l],
      n = N[k][l];
    if (n >= o.instanceMatrix.count) return;
    N[k][l]++;
    Z.addScaledVector(Y, -Z.dot(Y));
    if (Z.lengthSq() < 1e-4) Z.set(Y.y, Y.z, Y.x).addScaledVector(Y, -(Y.y * Y.x + Y.z * Y.y + Y.x * Y.z));
    Z.normalize();
    X.crossVectors(Y, Z);
    const e = o.instanceMatrix.array,
      j = n * 16;
    e[j] = X.x;
    e[j + 1] = X.y;
    e[j + 2] = X.z;
    e[j + 3] = 0;
    e[j + 4] = Y.x;
    e[j + 5] = Y.y;
    e[j + 6] = Y.z;
    e[j + 7] = 0;
    e[j + 8] = Z.x;
    e[j + 9] = Z.y;
    e[j + 10] = Z.z;
    e[j + 11] = 0;
    e[j + 12] = ox;
    e[j + 13] = oy;
    e[j + 14] = oz;
    e[j + 15] = 1;
    const q = o.instanceColor.array;
    q[n * 3] = c.r;
    q[n * 3 + 1] = c.g;
    q[n * 3 + 2] = c.b;
  };
  let cw = 1,
    sw = 0,
    bx = 0,
    by = 0,
    bz = 0;
  /* from the frame of the figure to the world */
  const dir = (x, y, z, v) => v.set(cw * x + sw * z, y, -sw * x + cw * z);
  const figure = (g, l, x, y, z, yaw) => {
    cw = Math.cos(yaw);
    sw = Math.sin(yaw);
    const [h, ln, nd] = cur,
      cl = Math.cos(ln),
      sl = Math.sin(ln),
      t = TOP[((g.sd * 97) % 12) | 0],
      b = BOT[((g.sd * 53) % 8) | 0];
    bx = x;
    by = y + h;
    bz = z;
    /* trunk: up and forwards */
    dir(0, cl, -sl, Y);
    dir(0, sl, cl, Z);
    limb('torso', l, bx, by, bz, t);
    dir(0, 0.55 * cl, -0.55 * sl, v1);
    const c2 = Math.cos(ln * 0.6 + nd),
      s2 = Math.sin(ln * 0.6 + nd);
    dir(0, c2, -s2, Y);
    dir(0, s2, c2, Z);
    limb('head', l, bx + v1.x, by + v1.y, bz + v1.z, WHITE);
    for (let s = 0; s < 2; s++) {
      const e = s ? 1 : -1,
        o = 3 + s * 3,
        /* arms are raised against the trunk */ p = cur[o] + ln * 0.35,
        u = cur[o + 1],
        q = p + cur[o + 2];
      dir(e * 0.23, 0.46 * cl, -0.46 * sl, v1);
      let sx = bx + v1.x,
        sy = by + v1.y,
        sz = bz + v1.z;
      dir(e * Math.sin(u), -Math.cos(p) * Math.cos(u), -Math.sin(p) * Math.cos(u), Y);
      dir(0, 0, 1, Z);
      if (Math.abs(Y.y) < 0.3) Z.set(0, 1, 0);
      const ex = sx + Y.x * UA,
        ey = sy + Y.y * UA,
        ez = sz + Y.z * UA;
      limb('uarm', l, sx, sy, sz, t);
      dir(-e * 0.3 * Math.sin(cur[o + 2]), -Math.cos(q), -Math.sin(q), Y).normalize();
      dir(0, 0, 1, Z);
      if (Math.abs(Y.y) < 0.3) Z.set(0, 1, 0);
      limb('farm', l, ex, ey, ez, WHITE);
      const r = 9 + s * 3,
        a = cur[r],
        w = cur[r + 1],
        k = a - cur[r + 2];
      dir(e * 0.1, -0.05, 0, v1);
      sx = bx + v1.x;
      sy = by + v1.y;
      sz = bz + v1.z;
      dir(e * Math.sin(w), -Math.cos(a) * Math.cos(w), -Math.sin(a) * Math.cos(w), Y);
      dir(0, 0, 1, Z);
      if (Math.abs(Y.y) < 0.4) Z.set(0, 1, 0);
      const kx = sx + Y.x * TH,
        ky = sy + Y.y * TH,
        kz = sz + Y.z * TH;
      limb('thigh', l, sx, sy, sz, b);
      dir(0, -Math.cos(k), -Math.sin(k), Y);
      dir(0, 0, 1, Z);
      limb('shin', l, kx, ky, kz, WHITE);
    }
  };
  let last = 0;
  Gu.draw = () => {
    if (!M || !(G.t > 0)) return;
    for (const k of KIND) N[k] = [0, 0];
    const cp = G.cam.position,
      T = G.t,
      dt = clamp(T - last, 0, 0.1);
    last = T;
    let near = 0;
    for (const e of L) {
      const o = e.o;
      e.on = o.vis && Math.hypot(o.cx - cp.x, o.cy - cp.y, o.cz - cp.z) - o.cr < FAR;
      if (e.on) near = 1;
    }
    if (near) {
      /* how far out may we go, so that not more than MAX are drawn? */
      cnt.fill(0);
      for (const e of L) {
        if (!e.on) continue;
        const o = e.o;
        loc(o, cp.x, cp.y, cp.z);
        const x = v0.x,
          y = v0.y,
          z = v0.z,
          s2 = o.s * o.s;
        for (const g of e.G) {
          if (g.st === 9) continue;
          const d = (g.d = ((g.x - x) ** 2 + (g.y + 0.9 - y) ** 2 + (g.z - z) ** 2) * s2);
          let q = 0;
          while (q < DU.length && d > DU[q]) q++;
          cnt[q]++;
        }
      }
      let lim = FAR * FAR,
        lo = lim,
        c = 0;
      for (let q = 0; q < DU.length; q++) {
        c += cnt[q];
        if (c > MAX) {
          lim = Math.min(lim, DU[q]);
          lo = q ? DU[q - 1] : 0;
          break;
        }
      }
      let left = MAX;
      /* the near ones first, then as many of the last ring as there is room for */
      for (let w = 0; w < (lo < lim ? 2 : 1); w++)
        for (const e of L) {
          if (!e.on) continue;
          const o = e.o;
          for (const g of e.G) {
            if (g.st === 9 || left <= 0 || (w ? g.d <= lo || g.d > lim : g.d > lo)) continue;
            left--;
            let x, y, z;
            let a = g.a,
              nm = CALM[g.k],
              ph = 0,
              am = 0;
            const seat = g.k === 0 || g.k === 3 || g.k === 5,
              t = T + g.sd * 40;
            if (g.st === 0) {
              if (g.k === 2 && g.l) {
                /* to and fro, turning at the ends */
                const p = (t * 1.25) / g.l,
                  f = Math.floor(p),
                  u = p - f,
                  w = f & 1 ? 1 - u : u;
                wld(o, g.x + Math.cos(a) * (w - 0.5) * g.l, g.y, g.z + Math.sin(a) * (w - 0.5) * g.l);
                if (f & 1) a += Math.PI;
                a += Math.PI * ss(0.94, 1, u);
                ph = t * 5.4;
                am = 25 * P3;
              } else wld(o, g.x, g.y, g.z);
            } else if (g.st === 4) {
              v0.set(g.px, g.py, g.pz);
              nm = 'brace';
            } else {
              wld(o, g.x, g.y, g.z);
              if (g.st === 1) nm = g.t < g.wt ? nm : seat ? 'sitduck' : 'duck';
              else if (g.st === 2) {
                nm = 'run';
                ph = t * 11;
                am = 46 * P3 * clamp(g.v / 4, 0, 1);
              } else nm = 'brace';
            }
            x = v0.x;
            y = v0.y;
            z = v0.z;
            const P = POSE[nm],
              C = (g.c ??= Float32Array.from(P)),
              k = Math.min(1, dt * (g.st ? 9 : 4));
            for (let i = 0; i < NP; i++) {
              C[i] += (P[i] - C[i]) * k;
              cur[i] = C[i];
            }
            /* little movements */
            if (am) {
              const s = Math.sin(ph),
                c = Math.cos(ph),
                r = am > 0.5 ? 1 : 0;
              cur[0] += Math.abs(c) * 0.035 * (1 + r) - 0.02;
              cur[9] += s * am + r * 0.25;
              cur[12] += -s * am + r * 0.25;
              cur[11] += Math.max(0, c) * am * 1.5;
              cur[14] += Math.max(0, -c) * am * 1.5;
              cur[3] -= s * am * 0.9;
              cur[6] += s * am * 0.9;
            } else if (!g.st || g.t < g.wt) {
              const s = Math.sin(t * 0.7),
                w = Math.sin(t * 2.3 + g.sd * 9);
              cur[1] += s * 0.03;
              cur[2] += Math.sin(t * 0.43 + g.sd * 5) * 0.12;
              if (g.k === 3) {
                cur[5] += Math.sin(t * 13) * 0.05;
                cur[8] += Math.sin(t * 11 + 1) * 0.05;
              } else if (g.k === 4) {
                cur[3] += w * 0.22;
                cur[5] += w * 0.35;
              } else if (g.k === 5 && Math.sin(t * 0.5) > 0.4) {
                const u = ss(0.4, 0.8, Math.sin(t * 0.5));
                cur[6] += u * 0.35;
                cur[8] += u * 0.95;
              } else a += s * 0.06;
            } else {
              cur[1] += Math.sin(t * 17) * 0.012;
              cur[0] += Math.sin(t * 15) * 0.004;
            }
            figure(g, g.d < NEAR * NEAR && N.torso[0] < 40 ? 0 : 1, x, y, z, way(o, a));
          }
        }
    }
    for (const k of KIND)
      for (let l = 0; l < 2; l++) {
        const m = M[k][l],
          n = N[k][l];
        m.count = n;
        m.visible = n > 0;
        if (n) {
          m.instanceMatrix.addUpdateRange(0, n * 16);
          m.instanceColor.addUpdateRange(0, n * 3);
          m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = !0;
        }
      }
    Gu.n = N.torso[0] + N.torso[1];
  };
}
