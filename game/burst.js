/* What flies out when something that is made of pieces breaks: thousands of small chunks of the very stuff they come from (stone with
   its fresh inside, tiles, boards, bent sheet, rods, pipes), and what sticks out of a torn edge afterwards: reinforcing bars, pipes,
   cables, splintered timber. One draw call each. break.js calls Bu.chips and Bu.torn; Bu.step moves them, Bu.reset clears all.
   Chunks bounce off what still stands and hurt what they fall on: walls (Bd.poke), cars and people (G.onThud). */
const Bu = { n: 0, live: 0 };
{
  const LV = G.level,
    MX = LV > 1 ? 16000 : LV ? 9000 : 900 /* chunks */,
    PF = LV > 1 ? 4500 : LV ? 2600 : 260 /* new ones per picture */,
    MR = LV > 1 ? 3600 : LV ? 2200 : 300 /* rods */,
    GR = 9.81,
    rn = () => Math.random() - 0.5,
    f32 = (n) => new Float32Array(n);
  /* place and turn, axis and how flat it lies, half sizes and material, colour and shape */
  const A0 = f32(MX * 4),
    A1 = f32(MX * 4),
    A2 = f32(MX * 4),
    A3 = f32(MX * 4),
    VX = f32(MX),
    VY = f32(MX),
    VZ = f32(MX),
    WW = f32(MX),
    TT = f32(MX),
    FL = f32(MX),
    DR = f32(MX),
    ST = new Uint8Array(MX) /* 0 free or at rest, 1 flies, 2 settles */,
    act = new Int32Array(MX),
    P0 = V3(),
    P1 = V3();
  let na = 0,
    w = 0,
    top = 0,
    bud = PF,
    fr = 0,
    lo = 1e9,
    hi = -1,
    nlo = 1e9,
    nhi = -1,
    /* those that are just lying down */
    lo1 = 1e9,
    hi1 = -1,
    msh = null,
    rod = null,
    at = null,
    thuds = 0,
    pokes = 0;
  /* what each material leaves: shape, share. 0 block, 1 thin plate, 2 long and thin, 3 board or bent sheet */
  const pick = (k) => {
    const r = Math.random();
    if (k === 0 || k === 19) return r < 0.74 ? 0 : r < 0.86 ? 1 : r < 0.95 ? 2 : 3;
    if (k === 1) return r < 0.72 ? 1 : 0;
    if (k === 2) return r < 0.5 ? 2 : 3;
    if (k === 7) return r < 0.82 ? 1 : 2;
    if (k === 15 || k === 16) return r < 0.7 ? 1 : r < 0.85 ? 0 : 2;
    if (k === 13) return r < 0.7 ? 3 : 0;
    if (k === 12) return 0;
    if (k === 11) return 2;
    return r < 0.38 ? 2 : r < 0.9 ? 3 : 0;
  };
  /* a slot for one more */
  const slot = () => {
    let k = w;
    w = (w + 1) % MX;
    /* the oldest go first, but not those still in the air if a few steps on there is one at rest */
    for (let i = 0; i < 6 && ST[k] === 1 && TT[k] < 3; i++) {
      k = w;
      w = (w + 1) % MX;
    }
    if (!ST[k]) act[na++] = k;
    if (k >= top) top = k + 1;
    ST[k] = 1;
    TT[k] = 0;
    HS[k] = 0;
    FL[k] = -99;
    if (k < nlo) nlo = k;
    if (k > nhi) nhi = k;
    return k;
  };
  /* n chunks of piece i of o. X, Y, Z: where the piece hangs (its frame) and how it is turned; u: way of the blow, sp: its speed,
     cone: how far they scatter, 0..1; bx: speed the piece had anyway */
  let rx = 0,
    ry = 0,
    rz = 0;
  const rot = (x, y, z, a, b, c, d) => {
    const tx = 2 * (b * z - c * y),
      ty = 2 * (c * x - a * z),
      tz = 2 * (a * y - b * x);
    rx = x + d * tx + b * tz - c * ty;
    ry = y + d * ty + c * tx - a * tz;
    rz = z + d * tz + a * ty - b * tx;
  };
  const RAW = [0.47, 0.45, 0.42],
    RUST = [0.17, 0.085, 0.05];
  Bu.chips = (o, i, n, X, Y, Z, a, b, c, d, ux, uy, uz, sp, cone = 0.35, bx = 0, by = 0, bz = 0, big = 1) => {
    const K = o.K;
    /* what stood in it or hung from it flies out too (the goods of a shop) */
    K.o.spill?.(o, i, X, Y, Z, a, b, c, d, ux, uy, uz, sp);
    if (!at || !K.ts) return 0;
    n = Math.min(n * (LV ? 1 : 0.25), bud) | 0;
    if (n < 1) return 0;
    bud -= n;
    const pk = K.pk;
    if (pk && !pk.a) return 0;
    const pos = pk ? pk.a : K.geo.attributes.position.array,
      col = pk ? pk.cl : K.geo.attributes.aC.array,
      kn = pk ? pk.nk : K.geo.attributes.aN.array,
      W = pk ? 4 : 3,
      O = pk ? pk.o : [0, 0, 0],
      Q = pk ? pk.s : [1, 1, 1],
      t0 = K.ts[i],
      nt = K.ts[i + 1] - t0,
      s = o.s,
      q = i * 3,
      /* as large as the piece allows */
      th = Math.min(K.h[q], K.h[q + 1], K.h[q + 2]) * s,
      r = K.r[i] * s,
      sz = clamp(r * 0.15, 0.08, 0.5) * big;
    for (let m = 0; m < n; m++) {
      const k = slot(),
        j = k * 4,
        tr = t0 + ((Math.random() * nt) | 0),
        t = tr * 3 * W,
        e = Math.random(),
        g = Math.random() * (1 - e),
        f = 1 - e - g,
        dp = Math.random() ** 2 * 0.7;
      let x = (pos[t] * e + pos[t + W] * g + pos[t + W * 2] * f) * Q[0] + O[0],
        y = (pos[t + 1] * e + pos[t + W + 1] * g + pos[t + W * 2 + 1] * f) * Q[1] + O[1],
        z = (pos[t + 2] * e + pos[t + W + 2] * g + pos[t + W * 2 + 2] * f) * Q[2] + O[2];
      x += (K.c[q] - x) * dp;
      y += (K.c[q + 1] - y) * dp;
      z += (K.c[q + 2] - z) * dp;
      rot(x * s, y * s, z * s, a, b, c, d);
      A0[j] = X + rx;
      A0[j + 1] = Y + ry;
      A0[j + 2] = Z + rz;
      A0[j + 3] = Math.random() * 6;
      const l = 1 / (Math.sqrt(3) * 0.4),
        ax = rn(),
        ay = rn(),
        az = rn(),
        al = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || l);
      A1[j] = ax * al;
      A1[j + 1] = ay * al;
      A1[j + 2] = az * al;
      A1[j + 3] = 0;
      const v = tr * 12;
      let kd = kn[v + 3];
      if (kd === 9) kd = 8;
      const pnt = kn[v + 3] === 9;
      let sh = pick(kd);
      /* sizes: most are small, a few are large */
      const u = sz * (0.35 + 2.3 * Math.random() ** 2.6);
      let R = (col[v] / 255) ** 2,
        Gc = (col[v + 1] / 255) ** 2,
        Bc = (col[v + 2] / 255) ** 2,
        hx,
        hy,
        hz;
      if (pnt) {
        /* painted skin keeps its place in its colour bytes, not its colour */
        R = Math.random() < 0.3 ? 0.3 : 0.72;
        Gc = R * 1.01;
        Bc = R * 1.02;
      }
      if (sh === 0) {
        hx = u;
        hy = Math.min(u * (0.45 + 0.5 * Math.random()), th * 1.1 + 0.04);
        hz = u * (0.55 + 0.45 * Math.random());
      } else if (sh === 1) {
        hx = u * 1.35;
        hy = kd === 7 ? 0.012 : Math.min(0.03 + 0.05 * Math.random(), th + 0.02);
        hz = u * (0.7 + 0.5 * Math.random());
      } else if (sh === 2) {
        const pipe =
          kd === 2
            ? 0.035 + 0.05 * Math.random()
            : Math.random() < 0.2
              ? 0.05 + 0.05 * Math.random()
              : 0.022 + 0.02 * Math.random();
        hx = hz = pipe;
        hy = clamp(u * 3.2, 0.35, 2.2);
        if ((kd === 0 || kd === 15 || kd === 19) && pipe > 0.05) {
          kd = 3;
          R = Gc = Bc = 0.34 + 0.2 * Math.random();
        } else if (kd === 0 || kd === 15 || kd === 19) {
          /* steel out of the concrete */
          kd = 4;
          R = RUST[0];
          Gc = RUST[1];
          Bc = RUST[2];
        } else if (kd === 7) {
          kd = 3;
          R = Gc = Bc = 0.5;
        }
      } else {
        hx = u * 1.5;
        hy = kd === 13 ? u * 0.4 : 0.018 + 0.03 * Math.random();
        hz = u * (0.35 + 0.4 * Math.random());
        if (kd === 0 || kd === 19) {
          kd = 15;
          R = R * 0.4 + RAW[0] * 0.6;
          Gc = Gc * 0.4 + RAW[1] * 0.6;
          Bc = Bc * 0.4 + RAW[2] * 0.6;
        }
      }
      A2[j] = hx;
      A2[j + 1] = hy;
      A2[j + 2] = hz;
      A2[j + 3] = kd;
      const tn = 0.85 + 0.3 * Math.random();
      A3[j] = R * tn;
      A3[j + 1] = Gc * tn;
      A3[j + 2] = Bc * tn;
      A3[j + 3] = sh + Math.random() * 0.98;
      /* most go with the blow, faster the smaller; a few are thrown back or to the side */
      const back = Math.random() < 0.1 ? -0.35 : 1,
        fs = back * sp * (0.12 + 0.78 * Math.random() ** 1.25),
        cs = sp * cone * (0.25 + 0.75 * Math.random());
      VX[k] = bx + ux * fs + rn() * cs;
      VY[k] = by + uy * fs + (rn() + 0.12) * cs;
      VZ[k] = bz + uz * fs + rn() * cs;
      WW[k] = (rn() * 26) / (0.4 + Math.max(hx, hy));
      /* plates are slowed by their face */
      DR[k] = clamp(
        (sh === 0 ? 0.00034 : sh === 1 ? 0.0011 : sh === 2 ? 0.0008 : 0.0028) / Math.max(sh ? hy : hx, 0.02),
        0.0006,
        0.09,
      );
    }
    return n;
  };
  /* ---------- torn edges ---------- */
  const R0 = f32(MR * 4),
    R1 = f32(MR * 4),
    R2 = f32(MR * 4),
    R3 = f32(MR * 4),
    RL = f32(MR * 9) /* place, way and bend in the axes of the model */,
    RO = new Array(MR).fill(null),
    RI = new Int32Array(MR),
    RM = new Uint8Array(MR);
  let rw = 0,
    rtop = 0,
    rbud = 420,
    rd = 0;
  const OLD = { castle: 1, tiananmen: 1, torii: 1, arch: 1 },
    WIRE = [
      [0.02, 0.02, 0.02],
      [0.45, 0.04, 0.03],
      [0.03, 0.09, 0.32],
      [0.5, 0.38, 0.04],
      [0.03, 0.02, 0.02],
    ];
  const putR = (k) => {
    const o = RO[k],
      i = RI[k],
      j = k * 4,
      l = k * 9,
      D = o.D,
      e = i * 8,
      s = o.s;
    let x = o.x,
      y = o.y,
      z = o.z,
      a = o.qx,
      b = o.qy,
      c = o.qz,
      d = o.qw;
    if (D[e + 3] > 1.5) {
      R0[j + 3] = 0;
      RO[k] = null;
      rd = 1;
      return;
    }
    if (D[e + 3] > 0.5) {
      x = D[e];
      y = D[e + 1];
      z = D[e + 2];
      a = D[e + 4];
      b = D[e + 5];
      c = D[e + 6];
      d = D[e + 7];
    }
    rot(RL[l] * s, RL[l + 1] * s, RL[l + 2] * s, a, b, c, d);
    R0[j] = x + rx;
    R0[j + 1] = y + ry;
    R0[j + 2] = z + rz;
    rot(RL[l + 3], RL[l + 4], RL[l + 5], a, b, c, d);
    R1[j] = rx;
    R1[j + 1] = ry;
    R1[j + 2] = rz;
    rot(RL[l + 6], RL[l + 7], RL[l + 8], a, b, c, d);
    R2[j] = rx;
    R2[j + 1] = ry;
    R2[j + 2] = rz;
    /* cables hang */
    if (R3[j + 3] >= 3) {
      R2[j] *= 0.3;
      R2[j + 1] = -0.75 * R0[j + 3];
      R2[j + 2] *= 0.3;
    }
    rd = 1;
  };
  /* joint e of o has gone, piece j is what is left on this side of it. vx..: way of the blow, for the bend */
  Bu.torn = (o, e, j, vx = 0, vy = 0, vz = 0) => {
    if (!rod || rbud <= 0) return;
    const K = o.K,
      A = K.bA[e] * o.s * o.s,
      kd = K.kd[j];
    if (A < 0.12 || kd === 7 || kd === 12 || kd === 13 || kd === 9 || kd === 10) return;
    const old = OLD[K.name],
      n = clamp(
        Math.round(A * (kd < 2 || kd === 15 || kd === 19 ? 1.1 : 0.7) * (0.4 + Math.random())),
        Math.random() < 0.75 ? 1 : 0,
        9,
      ),
      sg = K.ba[e] === j ? 1 : -1,
      e3 = e * 3,
      nx = K.bn[e3] * sg,
      ny = K.bn[e3 + 1] * sg,
      nz = K.bn[e3 + 2] * sg,
      w0 = Math.sqrt(A / o.s / o.s) * 0.5;
    rot(vx, vy, vz, -o.qx, -o.qy, -o.qz, o.qw);
    const bx = rx * 0.006,
      by = ry * 0.006,
      bz = rz * 0.006;
    for (let m = 0; m < n && rbud > 0; m++) {
      rbud--;
      const k = rw;
      rw = (rw + 1) % MR;
      if (k >= rtop) rtop = k + 1;
      const l = k * 9,
        q = k * 4;
      let ox = rn(),
        oy = rn(),
        oz = rn();
      const dt = ox * nx + oy * ny + oz * nz;
      ox -= nx * dt;
      oy -= ny * dt;
      oz -= nz * dt;
      let ty = 0,
        L,
        R,
        mt,
        c;
      const u = Math.random();
      if (kd === 2 || (old && u < 0.75)) {
        /* wood splinters along its grain */ ty = 1;
        L = 0.4 + 1.3 * Math.random() ** 1.6;
        R = 0.05 + 0.09 * Math.random();
        mt = 2;
        const s = 0.8 + 0.5 * Math.random();
        c = [0.36 * s, 0.24 * s, 0.13 * s];
      } else if (kd === 0 || kd === 1 || kd > 14) {
        if (u < 0.68 || old) {
          L = 0.5 + 1.9 * Math.random() ** 1.5;
          R = 0.026 + 0.02 * Math.random();
          mt = 4;
          c = [0.17, 0.085, 0.05];
        } else if (u < 0.84) {
          L = 0.7 + 1.8 * Math.random();
          R = 0.07 + 0.08 * Math.random();
          mt = 3;
          c = Math.random() < 0.4 ? [0.42, 0.18, 0.09] : Math.random() < 0.5 ? [0.5, 0.52, 0.53] : [0.36, 0.37, 0.36];
        } else {
          ty = 3;
          L = 1.2 + 2.6 * Math.random();
          R = 0.018 + 0.02 * Math.random();
          mt = 10;
          c = WIRE[(Math.random() * 5) | 0];
        }
      } else {
        /* metal tears into strips */ ty = u < 0.7 ? 2 : 0;
        L = 0.4 + 1.1 * Math.random();
        R = ty ? 0.1 + 0.16 * Math.random() : 0.04 + 0.04 * Math.random();
        mt = kd;
        c = [K.col[j * 3] * 1.1, K.col[j * 3 + 1] * 1.1, K.col[j * 3 + 2] * 1.1];
      }
      const jt = ty === 1 ? 0.35 : 0.55;
      let dx = nx + rn() * jt,
        dy = ny + rn() * jt,
        dz = nz + rn() * jt;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= il;
      dy *= il;
      dz *= il;
      RL[l] = K.bc[e3] + ox * w0 * 2 - nx * 0.25;
      RL[l + 1] = K.bc[e3 + 1] + oy * w0 * 2 - ny * 0.25;
      RL[l + 2] = K.bc[e3 + 2] + oz * w0 * 2 - nz * 0.25;
      RL[l + 3] = dx;
      RL[l + 4] = dy;
      RL[l + 5] = dz;
      const bd = ty === 1 ? 0.08 : ty === 2 ? 1 : 0.55;
      RL[l + 6] = (bx + rn() * 0.9) * L * bd;
      RL[l + 7] = (by + rn() * 0.9 - 0.15) * L * bd;
      RL[l + 8] = (bz + rn() * 0.9) * L * bd;
      R0[q + 3] = L;
      R1[q + 3] = R;
      R2[q + 3] = mt;
      R3[q] = c[0];
      R3[q + 1] = c[1];
      R3[q + 2] = c[2];
      R3[q + 3] = ty + Math.random() * 0.98;
      RO[k] = o;
      RI[k] = j;
      RM[k] = 0;
      putR(k);
    }
  };
  /* ---------- pictures ---------- */
  Bu.init = () => {
    if (at) return;
    const VC = 'varying vec3 vP,vN,vC,vL,vM;varying float vA;flat varying vec4 vK;\n',
      R3D =
        'uniform float uGp;\nmat3 rt(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}\n',
      /* a broken block: two uneven faces with six corners each; plates and boards are the same made flat, bars the same made long */
      CV = `attribute vec4 a0,a1,a2,a3;${R3D}
vec3 cr(float i,float s,float h,float sd){i=mod(i,6.);float a=h1(vec2(sd*91.,i*1.7+3.)),e=h1(vec2(sd*57.,i*2.3+s*9.));
 if(h>1.5&&h<2.5){float t=i*1.0472;return vec3(cos(t),s,sin(t));}
 float t=(i+(a-.5)*.75)*1.0472;vec3 p=vec3(cos(t),s,sin(t))*vec3(.74+.36*e,1.,.74+.36*e);
 if(h>2.5){p.xz=clamp(p.xz*1.7,-1.,1.);p.x*=1.-.25*h1(vec2(sd*13.,i))*step(.6,abs(p.x));p.y+=(p.x*p.x-.4)*(h1(vec2(sd,4.))-.5)*7.;}
 else if(h<.5){p.y*=.4+.8*h1(vec2(sd*23.,i+s*7.));p.xz*=1.-.42*h1(vec2(sd*31.,s))*step(.3,h1(vec2(sd*37.,s)));p.xz+=vec2(h1(vec2(sd,5.))-.5,h1(vec2(sd,6.))-.5)*s*.5;}return p;}
void chunk(out vec3 p,out vec3 n,out vec3 l,out float side){float h=floor(a3.w),sd=fract(a3.w)*1.02+a2.x;vec3 S=a2.xyz;vec3 c=cr(position.x,position.y,h,sd)*S,u,v;
 side=step(0.,position.z);
 if(side>.5){vec3 A=cr(position.z,-1.,h,sd)*S,B=cr(position.z+1.,-1.,h,sd)*S,C=cr(position.z,1.,h,sd)*S;n=normalize(cross(C-A,B-A));}
 else{float q=-1.-position.z;vec3 d=q<.5?vec3(0.,1.,2.):q<1.5?vec3(2.,3.,4.):q<2.5?vec3(4.,5.,0.):vec3(0.,2.,4.),A=cr(d.x,position.y,h,sd)*S,B=cr(d.y,position.y,h,sd)*S,C=cr(d.z,position.y,h,sd)*S;n=normalize(cross(C-A,B-A))*position.y;if(n.y*position.y<0.)n=-n;}
 float D=distance(a0.xyz,uCam),q=max(S.x,S.y)*uGp/D;if(q<.55)c*=min(.55/q,4.);
 l=c+sd*9.;mat3 M=rt(a1.xyz,a0.w);
 if(a1.w>0.){float t=sd*40.,cs=cos(t),sn=sin(t);mat3 L=h>1.5&&h<2.5?mat3(-sn,0.,cs,cs,0.,sn,0.,1.,0.):mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs);if(h<.5){/* a block comes to lie on any of its sides */float b=floor(h1(vec2(sd,8.))*5.)*1.25+(h1(vec2(sd,9.))-.5)*.7,cb=cos(b),sb=sin(b);L=L*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb);}else if(h<1.5||h>2.5){float b=(h1(vec2(sd,9.))-.5)*.5,cb=cos(b),sb=sin(b);L=L*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb);}M[0]=mix(M[0],L[0],a1.w);M[1]=mix(M[1],L[1],a1.w);M[2]=mix(M[2],L[2],a1.w);}
 p=a0.xyz+M*c;n=normalize(M*n+1e-5);}
`,
      u0 = () => ({
        uGp: Gt.u || { value: 800 },
        uRb: { value: V4() },
        tSs: { value: null },
        uSs: { value: new THREE.Matrix4() },
        uSk: { value: 0 },
        uFl: { value: V4() },
      }),
      P = [],
      I = [];
    for (const s of [1, -1]) {
      [
        [0, 1, 2],
        [2, 3, 4],
        [4, 5, 0],
        [0, 2, 4],
      ].forEach((t, q) => {
        const o = P.length / 3;
        for (const i of t) P.push(i, s, -1 - q);
        s > 0 ? I.push(o, o + 2, o + 1) : I.push(o, o + 1, o + 2);
      });
    }
    for (let i = 0; i < 6; i++) {
      const o = P.length / 3;
      P.push(i, -1, i, i + 1, -1, i, i + 1, 1, i, i, 1, i);
      I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    at = [A0, A1, A2, A3].map((a, i) => {
      const b = new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('a' + i, b);
      return b;
    });
    g.instanceCount = 1;
    A0[1] = -900;
    const U = u0(),
      DP = '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',
      H1 =
        'uniform vec3 uCam;float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n';
    msh = new THREE.Mesh(
      g,
      G.mat(
        `${VC}${CV}void main(){vec3 p,n,l;float s;chunk(p,n,l,s);vP=p;vN=n;vL=l;vM=n;float k=a2.w;vec3 c=a3.rgb;
 /* the fresh inside is paler and has no dirt */if(k<1.5||k>14.5)c=mix(c,mix(vec3(dot(c,vec3(.33))),vec3(.5,.47,.43),.45),s*.62);else if(k<2.5)c=mix(c,vec3(.42,.28,.15),s*.6);
 vC=c;vA=.92;vK=vec4(k,fract(a3.w*7.),0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        Br.frag(''),
        { side: THREE.DoubleSide, d: { TWO: 1 }, u: U },
      ),
    );
    msh.customDepthMaterial = new THREE.ShaderMaterial({
      vertexShader:
        H1 + CV + 'void main(){vec3 p,n,l;float s;chunk(p,n,l,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: DP,
      uniforms: { uGp: U.uGp, uCam: G.u.uCam },
      side: THREE.DoubleSide,
    });
    /* ---- rods: a bent bar of five lengths ---- */
    const Q = [],
      J = [];
    for (let i = 0; i <= 5; i++) for (let k = 0; k < 5; k++) Q.push(i / 5, k, 0);
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 5; k++) {
        const a = i * 5 + k,
          b = i * 5 + ((k + 1) % 5);
        J.push(a, a + 5, b, b, a + 5, b + 5);
      }
    const h = new THREE.InstancedBufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
    h.setIndex(J);
    rod = [R0, R1, R2, R3].map((a, i) => {
      const b = new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
      h.setAttribute('a' + i, b);
      return b;
    });
    h.instanceCount = 1;
    const RV = `attribute vec4 a0,a1,a2,a3;uniform float uGp;
void bar(out vec3 p,out vec3 n){float t=position.x,ty=floor(a3.w),sd=fract(a3.w);vec3 d=a1.xyz,x=normalize(cross(d,abs(d.y)>.8?vec3(1.,0.,0.):vec3(0.,1.,0.))),z=cross(d,x);float a=position.y*1.2566+sd*6.,r=a1.w;
 vec3 b=a2.xyz;p=a0.xyz+d*a0.w*t*(1.-.22*t*step(.3,length(b)))+b*t*t;if(ty<.5)p+=x*sin(t*7.+sd*9.)*a0.w*.03;vec3 e=normalize(d*a0.w+2.*b*t);x=normalize(x-e*dot(x,e));z=cross(e,x);
 vec2 q=vec2(cos(a),sin(a));n=normalize(x*q.x+z*q.y);if(ty>.5&&ty<1.5)r*=(1.-t*.96)*(.8+.4*fract(sin(position.y*17.+sd*40.)*43.));
 float D=distance(p,uCam),m=r*uGp/D;if(m<.45&&a0.w>0.)r*=min(.45/max(m,.01),6.)*step(.09,m);
 if(ty>1.5&&ty<2.5){q*=vec2(1.,.1);q.x*=1.-t*.6*sd;n=normalize(x*q.x*.2+z*sign(sin(a)));}p+=(x*q.x+z*q.y)*r;if(a0.w<=0.)p=vec3(0.,-900.,0.);}
`;
    const o = (Bu.rm = new THREE.Mesh(
      h,
      G.mat(
        `${VC}${RV}void main(){vec3 p,n;bar(p,n);vP=p;vN=n;vL=p;vM=n;vC=a3.rgb;vA=.85;vK=vec4(a2.w,fract(a3.w*7.),0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        Br.frag(''),
        { side: THREE.DoubleSide, d: { TWO: 1 }, u: U },
      ),
    ));
    o.customDepthMaterial = new THREE.ShaderMaterial({
      vertexShader:
        'uniform vec3 uCam;' +
        RV +
        'void main(){vec3 p,n;bar(p,n);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: DP,
      uniforms: { uGp: U.uGp, uCam: G.u.uCam },
      side: THREE.DoubleSide,
    });
    for (const m of [msh, o]) {
      m.frustumCulled = false;
      m.castShadow = true;
      G.scene.add(m);
    }
    Bu.m = msh;
  };
  /* something of m kg comes down at speed v */
  const thud = (k, v) => {
    const j = k * 4,
      m = 8 * A2[j] * A2[j + 1] * A2[j + 2] * 1800;
    if (m < 60 || thuds-- <= 0) return;
    G.onThud?.(P0.set(A0[j], A0[j + 1], A0[j + 2]), v, m * 3, A2[j]);
  };
  let near = 0;
  Bu.step = (dt) => {
    /* when every slot is in the air a new one only takes the place of one that is still flying: then few of them, and those that fly go on flying */
    bud = na > MX * 0.85 ? Math.min(PF, 700) : PF;
    rbud = LV > 1 ? 420 : LV ? 260 : 50;
    thuds = 5;
    pokes = 3;
    fr++;
    /* rods follow the pieces they stick in */
    for (let k = 0; k < rtop; k++) {
      const o = RO[k];
      if (!o) continue;
      const s = o.st[RI[k]];
      if (!s && !o.moved) {
        if (RM[k]) {
          RM[k] = 0;
          putR(k);
        }
        continue;
      }
      /* what lies still needs no more work */
      if (s === 3) {
        if (RM[k] === 3) continue;
        RM[k] = 3;
      } else RM[k] = 1;
      putR(k);
    }
    if (!na || !(dt > 0)) return;
    const n = dt > (G.phys > 9 ? 0.07 : 0.024) ? 2 : 1;
    for (let q = 0; q < n; q++) go(dt / n, q, dt);
  };
  /* all of them move in every picture. What pulls and stops them is worked out in every picture only near the eye, farther off in every second or fourth
     one: sixteen thousand of them cost ten milliseconds after a great blast */
  const go = (dt1, q, dt0) => {
    let i = na;
    const cp = G.cam.position,
      cx = cp.x,
      cz = cp.z,
      R1 = G.phys > 6 ? 6400 : 25600,
      R2 = G.phys > 6 ? 40000 : 160000;
    while (i--) {
      const k = act[i],
        j = k * 4;
      if (k < lo) lo = k;
      if (k > hi) hi = k;
      if (ST[k] === 2) {
        A1[j + 3] = Math.min(1, A1[j + 3] + dt1 * 6);
        if (k < lo1) lo1 = k;
        if (k > hi1) hi1 = k;
        if (A1[j + 3] >= 1) {
          ST[k] = 0;
          act[i] = act[--na];
        }
        continue;
      }
      const dx = A0[j] - cx,
        dz = A0[j + 2] - cz,
        sz = A2[j] * 2.5,
        /* how large it looks counts: a chip as long as a finger is far off sooner than a block */
        d2 = (dx * dx + dz * dz) / (sz > 0.3 ? (sz < 1 ? sz * sz : 1) : 0.09);
      let dt = dt1,
        hv = dt1,
        far = 0;
      if (d2 > R1) {
        /* one step for the whole picture */
        if (q) continue;
        dt = dt0;
        far = d2 > R2 ? 3 : 1;
        if ((k + fr) & far) {
          A0[j] += VX[k] * dt;
          A0[j + 1] += VY[k] * dt;
          A0[j + 2] += VZ[k] * dt;
          A0[j + 3] += WW[k] * dt;
          TT[k] += dt;
          continue;
        }
        hv = dt * (far + 1);
      }
      TT[k] += dt;
      let vx = VX[k],
        vy = VY[k] - GR * hv,
        vz = VZ[k];
      const sp = Math.sqrt(vx * vx + vy * vy + vz * vz),
        f = 1 / (1 + DR[k] * sp * hv);
      vx *= f;
      vy *= f;
      vz *= f;
      const x0 = A0[j],
        y0 = A0[j + 1],
        z0 = A0[j + 2];
      let x = x0 + vx * dt,
        y = y0 + vy * dt,
        z = z0 + vz * dt;
      A0[j + 3] += WW[k] * dt;
      if (((k + fr) & (far > 1 ? 7 : 3)) === 0 && TT[k] > 0.05 && (sp > 3 || y > FL[k] + 2)) {
        let h = Br.at(x, y, z),
          yb = y0;
        if (!h && vy < -4 && (h = Br.at(x, y - vy * dt * 2, z))) yb = y - vy * dt * 2;
        if (h) {
          const vn = vx * h.nx + vy * h.ny + vz * h.nz;
          /* a hole has loose edges: some slip through */
          if (vn < 0 && Math.random() < 0.85) {
            const e = 1.3 * vn;
            vx = (vx - e * h.nx) * 0.7;
            vy = (vy - e * h.ny) * 0.7;
            vz = (vz - e * h.nz) * 0.7;
            x = x0;
            y = yb;
            z = z0;
            WW[k] *= 0.6;
            if (sp < 2.5 && h.ny > 0.7) {
              /* it stays on this floor as long as the floor does */
              held.push(k, h.o, h.i);
              HS[k] = h.i + 1;
              ST[k] = 2;
              VX[k] = VY[k] = VZ[k] = 0;
              continue;
            }
          }
        } else if (((k + fr) & (far > 1 ? 15 : 7)) === 0 && y < 660) {
          const c = City.hit(x, y, z);
          if (c) {
            if (c.b[4] - y < 1.6 && vy <= 0) FL[k] = c.b[4];
            else {
              if (sp > 15 && A2[j] > 0.3 && pokes-- > 0)
                Bd.poke?.(P0.set(x, y, z), P1.set(vx, vy, vz), sp, 0.6 + A2[j]);
              x = x0;
              y = y0;
              z = z0;
              vx *= -0.2;
              vz *= -0.2;
            }
          }
        }
      }
      if (FL[k] < -98 || (((k + fr) & 7) === 0 && y < FL[k] + 60 && FL[k] < GY + 20)) {
        const c = Sh.floor(x, z),
          h = c < -1 ? c : Math.max(Br.heap(x, z), Sh.pile ? Sh.pile(x, z) : c);
        FL[k] = h > c ? h : c;
      }
      const g = FL[k],
        sh = A3[j + 3] | 0,
        r = sh === 2 ? A2[j] : Math.min(A2[j + 1], A2[j]) * 0.7;
      if (g < -1) {
        if (y < 0) {
          vx *= 0.94;
          vz *= 0.94;
          vy = Math.max(vy, -1.8);
          if (y < -2.6) {
            A0[j + 1] = -900;
            ST[k] = 0;
            act[i] = act[--na];
            continue;
          }
        }
      } else if (y < g + r) {
        y = g + r;
        if (sp > 7) thud(k, sp);
        if (vy < -2.2) vy *= -0.26 - 0.12 * Math.random();
        else vy = 0;
        vx *= 0.6;
        vz *= 0.6;
        WW[k] *= 0.5;
        if (vx * vx + vy * vy + vz * vz < 1.1 || TT[k] > 14) {
          ST[k] = 2;
          y = g + r + 0.01;
        }
      }
      A0[j] = x;
      A0[j + 1] = y;
      A0[j + 2] = z;
      VX[k] = vx;
      VY[k] = vy;
      VZ[k] = vz;
    }
    /* what lies on a floor falls with it: a hundred of them are looked at in turn */
    for (let c = 0; c < 100 && held.length; c++) {
      near = (near + 3) % held.length;
      const k = held[near],
        o = held[near + 1];
      if (ST[k] === 1 || HS[k] !== held[near + 2] + 1) {
        /* the slot belongs to another by now */
        drop3(near);
        continue;
      }
      if (!o.st[held[near + 2]]) continue;
      if (!ST[k]) act[na++] = k;
      ST[k] = 1;
      TT[k] = 0.1;
      A1[k * 4 + 3] = 0;
      if (k < lo1) lo1 = k;
      if (k > hi1) hi1 = k;
      FL[k] = -99;
      drop3(near);
    }
  };
  /* piece a chunk lies on, plus one; 0: the ground */
  const HS = new Uint16Array(MX),
    drop3 = (i) => {
      const n = held.length - 3;
      held[i] = held[n];
      held[i + 1] = held[n + 1];
      held[i + 2] = held[n + 2];
      held.length = n;
    };
  const held = [];
  Bu.draw = () => {
    /* before the first picture everything stays in sight, so that its shader is made */
    if (!at || !(G.t > 0)) return;
    Bu.n = top;
    Bu.live = na;
    const up = (b, a, z) => {
      if (z < a) return;
      b.addUpdateRange(a * 4, (z - a + 1) * 4);
      b.needsUpdate = true;
    };
    lo = Math.min(lo, nlo);
    hi = Math.max(hi, nhi);
    up(at[0], lo, hi);
    up(at[1], Math.min(lo1, nlo), Math.max(hi1, nhi));
    for (let i = 2; i < 4; i++) up(at[i], nlo, nhi);
    lo = nlo = lo1 = 1e9;
    hi = nhi = hi1 = -1;
    msh.geometry.instanceCount = top;
    msh.visible = top > 0;
    if (rd) {
      for (const b of rod) up(b, 0, rtop - 1);
      rd = 0;
    }
    Bu.rm.geometry.instanceCount = rtop;
    Bu.rm.visible = rtop > 0;
  };
  Bu.reset = () => {
    na = w = top = rw = rtop = near = 0;
    ST.fill(0);
    RO.fill(null);
    held.length = 0;
  };
  /* everything of one object goes */
  Bu.drop = (o) => {
    for (let k = 0; k < rtop; k++)
      if (RO[k] === o) {
        RO[k] = null;
        R0[k * 4 + 3] = 0;
        rd = 1;
      }
  };
}
