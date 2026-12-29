/* Those in the streets: crash-test dummies in clothes of many colours. They move as people do: the skeletons and movements come from pack street.json
   (MakeHuman, CC0, made by tools/people); the bodies are those of dummy.js, a hard limb on every bone. Two builds, three grades of detail.
   Every frame each visible person gets a pose of 26 joints, mixed from recorded walking, running, standing and gestures; the joints of all
   of them travel in one small table to the card, which bends the bodies. Three grades of detail; colours of the clothes by the person's number. */
const Fk = { n: 0, on: 0 };
{
  let H, NJ, TW, MAX, D, tab, tex;
  const DY = 8, /* colours per person after the joints; then place, attitude, other */
    M = [], /* [figure][detail] -> mesh */
    CH = [],
    WN = 32,
    RN = 24,
    AK = [];
  const lerp = (a, b, k) => a + (b - a) * k,
    fr = (x) => x - Math.floor(x);
  Fk.load = () => Hm.load('street').then((h) => (H = h));
  Fk.load();
  /* top, trousers, shirt or scarf, hair, shoes, skin (a correction), bag: each takes one of a few by his number */
  const HB = ['#141210', '#17130f', '#1d1713', '#2a1c14'],
    LK = {
      sato: [['#2b3140', '#33363c', '#4a4e57', '#3a3329', '#1d2430'], 0, ['#e8e8ea', '#c9d6e6', '#efe6e2'], HB, ['#222'], ['#fff', '#f4e6d8'], ['#7a5434', '#4a4e55', '#8a6a48']],
      ken: [['#4a5a3c', '#3a4152', '#7b3b32', '#8b7a58', '#2d3033', '#51606b'], ['#37496b', '#4a4d52', '#7d705a', '#2a2f3b'], ['#d8d4cc', '#aab4bd', '#5b5f66'], HB, ['#ddd', '#b9c4cc'], ['#fff'], ['#3a4a63', '#454a4e', '#7a3f36']],
      mai: [['#c9553f', '#e8e2d6', '#7a94ad', '#d9a441', '#5b6f5a', '#9a6a86'], ['#33456a', '#3a3d44', '#8a7f6c', '#d0c8b8'], ['#fff'], ['#2a1c14', '#1a1410', '#3b271b'], ['#eee', '#d6a8a0'], ['#fff'], ['#c08a5a', '#c9bfae', '#8d4a4a']],
      aoi: [['#3a3d46', '#5a5f6b', '#8b8276', '#2a3348', '#6a4a50'], 0, ['#f0ece4', '#e6d3d3', '#c9d6e6'], HB, ['#222'], ['#fff'], ['#8a5a3c', '#5d5a55', '#c9b8a0']],
      rin: [['#b8956a', '#8a8d92', '#5d3a44', '#33405a', '#d2c7b4', '#5b6650'], ['#23252c', '#33363c'], ['#7d2a30', '#d8d2c6', '#3d5a6e', '#c79a3c'], HB, ['#2a1a14', '#1c1c1e'], ['#fff'], ['#6b4030', '#3c3c40', '#b59a78']],
      taro: [['#262c3b', '#3f4147', '#6b5f4e', '#1c1d20'], ['#2a2b30', '#3a3d46'], ['#eeeeee', '#c9d6e6'], HB, ['#222'], ['#fff', '#f4e6d8'], ['#54402f', '#3d4045']],
      goro: [['#c2cad2', '#c9b89a', '#9fae98', '#b98d80'], ['#6a5f4c', '#4b4e55', '#7d7668'], ['#fff'], ['#a8a6a2', '#8b8986'], ['#8a5a3c', '#5a5048'], ['#dce8f2'], ['#fff']],
      ume: [['#6b3f4c', '#4f5a4c', '#7a6a58', '#46506a'], ['#2b2b30', '#4a4540'], ['#cfc6b4', '#a8b4bd', '#b88a8a'], ['#9a9793', '#bdbab5'], ['#222', '#4a3a30'], ['#eef2f6'], ['#d8cdb8', '#a9b7a0', '#c98a7a']],
      dan: [['#7a4b2c', '#3f5a6b', '#5b6148', '#8a8d92'], ['#5d6470', '#37496b', '#7d705a'], ['#fff'], ['#6b4527', '#3a2a1c', '#9a7440'], ['#8a5a34', '#444'], ['#fff'], ['#3d4a3c', '#4a4e55']],
      eva: [['#c7a14a', '#6b7f8d', '#9c4a40', '#5a6048'], ['#2e3f63', '#3a3d44'], ['#ece6da', '#c9d6e6'], ['#a5743e', '#6b4527', '#c79a5c'], ['#eee'], ['#fff'], ['#d8cdb8', '#c0a070']],
      sam: [['#e6e2d8', '#5a7a94', '#c98a3c', '#4a4e55'], ['#2b2e35', '#37496b', '#7d705a'], ['#fff'], ['#0c0a09'], ['#ddd', '#c44a3a'], ['#fff'], ['#fff']],
      jun: [['#5d7fa3', '#7d8a72', '#8d8a80'], 0, ['#f2f2ee', '#c9ccd0', '#d9c27a'], HB, ['#4a3524'], ['#fff'], ['#fff']],
      fire: [['#6b5232'], 0, ['#fff'], HB, ['#222'], ['#fff'], ['#fff']],
      medic: [['#a9bccb'], ['#4a5f7a'], ['#fff'], HB, ['#222'], ['#fff'], ['#fff']],
      police: [['#1f2942'], ['#1b2338'], ['#fff'], HB, ['#111'], ['#fff'], ['#fff']],
    };
  /* how often each is met */
  const OFT = [13, 11, 11, 10, 10, 12, 7, 8, 4, 4, 3, 7];
  let sum = 0;
  const CUM = OFT.map((v) => (sum += v));
  /* who somebody is, by his number; 2.. fire, 3.. ambulance, 4.. police */
  Fk.who = (sd) => {
    if (sd >= 2) return 10 + Math.min(4, Math.floor(sd));
    const r = fr(sd * 91.73) * sum;
    let i = 0;
    while (CUM[i] <= r && i < 11) i++;
    return i;
  };
  Fk.bag = (sd) => {
    const c = CH[Fk.who(sd)];
    return c && c.bag ? (c.bag === 2 || fr(sd * 23.1) < 0.72 ? c.bag : 0) : 0;
  };
  let Q, P, NP; /* turns and hip places of all poses, both sexes */
  const FI = {};
  let MU = [];
  /* a dummy on the bones of this skeleton, standing as the skeleton stands. s: sides of every limb */
  const body = (J, s) => {
    const p = [],
      n = [],
      col = [],
      dye = [],
      bj = [],
      bw = [],
      ix = [],
      at = (i) => V3(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]),
      W = Du.C.c,
      z0 = V3(0, 0, -1);
    /* piece k: its point y=0 at A, its y along Y, stretched by sy (sx across); bone: which bone carries a height; own: another place for some of it */
    const add = (k, A, Y, sy, sx, dy, bone, own) => {
      const g = Du.geo(k, s),
        P = g.attributes.position.array,
        N = g.attributes.normal.array,
        C = g.attributes.color.array,
        o = p.length / 3,
        X = V3().crossVectors(Y, z0).normalize(),
        Z = V3().crossVectors(X, Y);
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i] * sx,
          y = P[i + 1],
          z = P[i + 2] * sx,
          q = own?.(P[i], y, P[i + 2]);
        if (q) p.push(...q);
        else p.push(A.x + X.x * x + Y.x * y * sy + Z.x * z, A.y + X.y * x + Y.y * y * sy + Z.y * z, A.z + X.z * x + Y.z * y * sy + Z.z * z);
        for (const e of ['x', 'y', 'z']) n.push(X[e] * N[i] + Y[e] * N[i + 1] + Z[e] * N[i + 2]);
        col.push(C[i], C[i + 1], C[i + 2]);
        dye.push(dy && C[i] === W.r && C[i + 1] === W.g && C[i + 2] === W.b ? dy : 0);
        bj.push(bone(y), 0, 0);
        bw.push(255, 0, 0);
      }
      for (const i of g.index.array) ix.push(o + i);
      g.dispose();
    };
    const hip = at(0),
      sh = at(6),
      up = V3(0, 1, 0),
      k = (sh.y - hip.y) / 0.47;
    add('torso', V3(0, hip.y, hip.z + 0.012), up, k, 0.98, 1, (y) => (y < 0.07 ? 0 : y < 0.125 ? 1 : 2));
    add('head', V3(0, hip.y + 0.575 * k, at(3).z + 0.02), up, 0.94, 1, 0, () => 4);
    for (const [u, f, h, t, l, a] of [
      [6, 8, 10, 17, 18, 19],
      [12, 14, 16, 21, 22, 23],
    ]) {
      const S0 = at(u),
        E0 = at(f),
        Ha = at(h),
        T0 = at(t),
        K0 = at(l),
        A0 = at(a),
        d1 = E0.clone().sub(S0),
        d2 = Ha.clone().sub(E0),
        d3 = K0.clone().sub(T0),
        d4 = A0.clone().sub(K0),
        l1 = d1.length(),
        l2 = d2.length(),
        l3 = d3.length(),
        l4 = d4.length();
      add('uarm', S0, d1.divideScalar(l1), l1 / 0.29, 0.95, 1, () => u + 1);
      add('farm', E0, d2.divideScalar(l2), l2 / 0.25, 0.95, 0, (y) => (y > 0.262 ? h : f));
      add('thigh', T0, d3.divideScalar(l3), l3 / 0.42, 0.95, 2, () => t);
      /* the shoe stands flat on the ground, whatever the shin does above it */
      add('shin', K0, d4.divideScalar(l4), l4 / 0.42, 0.95, 0, (y) => (y > 0.4 ? a : l), (x, y, z) => (y > 0.4 ? [A0.x + x, Math.max(0, A0.y * (1 - (y - 0.42) / 0.06)), A0.z - z] : null));
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('g', new THREE.BufferAttribute(new Uint8Array(dye), 1));
    g.setAttribute('bj', new THREE.BufferAttribute(new Uint8Array(bj), 3));
    g.setAttribute('bw', new THREE.BufferAttribute(new Uint8Array(bw), 3, !0));
    g.setIndex(ix);
    return g;
  };
  /* what this one wears: top, trousers */
  Fk.wear = (sd) => {
    const L = CH[Fk.who(sd)]?.L;
    if (!L) return [];
    const q = (k) => {
      const a = L[k] || L[0];
      return a[Math.floor(fr(sd * (k === 1 && !L[1] ? 53.31 : 53.31 + k * 18.77)) * a.length)];
    };
    return [q(0), q(1)];
  };
  Fk.init = (max) => {
    if (!H) return;
    MAX = max;
    NJ = H.bones.length;
    TW = NJ * 2 + DY + 3;
    const q = new Int16Array(H.b, H.o + H.q, H.nq[0] * H.nq[1] * NJ * 4);
    NP = H.nq[1];
    Q = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) Q[i] = q[i] / 32767;
    P = new Float32Array(H.b, H.o + H.hp, H.nq[0] * NP * 3);
    H.clip.forEach((k, i) => (FI[k] ??= i));
    H.ch.forEach((c0, i) => {
      const e = H.ch.find((q) => q.f === c0.f),
        c = { ...c0, J: e.J, K: e.K, bag: 0 },
        L = LK[c.n],
        J = new Float32Array(c.J.flat()),
        K = new Float32Array(c.K.flat()),
        /* joint offsets from the parent, foot and hand offsets: the same subtractions solve() used to redo for every person every frame.
           Float64 keeps each difference bit-for-bit the double the subtraction produced */
        DJ = new Float64Array(75),
        FJ = new Float64Array(12),
        HJ = new Float64Array([J[75] - J[30], J[76] - J[31], J[77] - J[32]]);
      for (let j = 0; j < 25; j++) {
        const p = H.par[j];
        if (p >= 0) for (let k = 0; k < 3; k++) DJ[j * 3 + k] = J[j * 3 + k] - J[p * 3 + k];
      }
      for (let k = 0; k < 4; k++) {
        const f = k < 2 ? 19 : 23;
        for (let j = 0; j < 3; j++) FJ[k * 3 + j] = K[k * 3 + j] - J[f * 3 + j];
      }
      CH.push({
        ...c,
        i,
        J,
        K,
        DJ,
        FJ,
        HJ,
        L: L.map((a) => a && a.map((h) => COL(h))),
        bk: CH.find((q) => q.f === c.f)?.bk || [],
      });
    });
    D = new Float32Array(TW * MAX * 4);
    tex = new THREE.DataTexture(D, TW, MAX, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = !0;
    const U = { tFk: { value: tex }, tFm: { value: Hm.map } },
      SK = `attribute vec3 color;attribute float g,row;attribute vec3 bj,bw;uniform highp sampler2D tFk;
vec4 F(int c){return texelFetch(tFk,ivec2(c,int(row+.5)),0);}
vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
/* o: place, attitude, (size, dust, bag, phone) */
void body(out vec3 p,out vec3 n,out vec4 iB){vec4 iP=F(${TW - 3}),iQ=F(${TW - 2});iB=F(${TW - 1});p=n=vec3(0.);for(int i=0;i<3;i++){if(bw[i]<.004)continue;int b=int(bj[i]+.5)*2;vec4 q=F(b);p+=bw[i]*(rq(position,q)+F(b+1).xyz);n+=bw[i]*rq(normal,q);}if(g>6.5&&g<7.5&&iB.z<.5||g>7.5&&iB.w<.5)p=vec3(0.,-4.,0.);p=iP.xyz+rq(p*iB.x,iQ);n=rq(normalize(n),iQ);}
`;
    const vs = (t) =>
        City.shaders.VCOM +
        SK +
        `varying vec3 vC;varying vec3 vL;flat varying vec2 vS;varying float vG;${t ? 'varying vec2 vU;' : ''}
void main(){vec3 p,n;vec4 b;body(p,n,b);vP=p;vN=n;vL=position;vS=vec2(b.y,F(${TW - 3}).w);vG=g;${t ? 'vU=uv;' : ''}int d=int(g+.5);vec3 dy=d==0||d==8?vec3(1.):F(${NJ * 2}+d-1).rgb;vC=color*dy;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fs = (t) =>
        City.shaders.VCOM +
        `varying vec3 vC,vL;flat varying vec2 vS;varying float vG;${t ? 'varying vec2 vU;uniform sampler2D tFm;' : ''}
void main(){vec3 a=vC;${t ? 'vec4 m=texture2D(tFm,vU);if(m.a<.42)discard;a*=m.rgb;' : ''}
 vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>.15)n=-n;
 a=mix(a,vec3(.34,.32,.29),vS.x*.6*(.5+.7*vn(vL.xy*7.+vS.y*3.)));
 float ao=skyAO(vP,n)*mix(.6,1.,smoothstep(0.,.9,vL.y)),sv=sunVis(vP,n);vec3 c=litv(a,vP,n,ao,sv);
 bool sk=vG>5.5&&vG<6.5;float f=1.+dot(n,V);
 if(sk)c+=a*uSunC*sv*vec3(.055,.018,.008)*(1.-abs(dot(n,uSun)));/* light creeps round the edge of skin */
 c+=uSunC*sv*(sk?.012:.006)*pow(max(dot(reflect(V,n),uSun),0.),sk?14.:9.);c+=skyL(vec3(n.x,abs(n.y),n.z))*a*.05*f*f*ao;
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
    const mt = [G.mat(vs(1), fs(1), { side: THREE.DoubleSide, u: U }), G.mat(vs(0), fs(0), { side: THREE.DoubleSide, u: U })],
      dp = new THREE.ShaderMaterial({
        vertexShader: SK + 'void main(){vec3 p,n;vec4 b;body(p,n,b);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
        fragmentShader: '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',
        uniforms: { tFk: U.tFk },
        side: THREE.DoubleSide,
      });
    CH.forEach((c, i) => {
      /* one body for each build: all others of that build share it, only colours and size differ */
      const b0 = CH.findIndex((e) => e.f === c.f);
      if (b0 < i) return void (M[i] = M[b0]);
      M[i] = [];
      for (let l = 0; l < 3; l++) {
        const g = body(c.J, [11, 7, 4][l]);
        const r = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
        r.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('row', r);
        g.instanceCount = 0;
        const m = new THREE.Mesh(g, mt[1]);
        m.frustumCulled = !1;
        m.visible = !1;
        if (l < 2) {
          m.castShadow = !0;
          m.customDepthMaterial = dp;
        }
        G.scene.add(m);
        M[i][l] = { m, g, r, n: 0 };
      }
    });
    MU = [...new Set(M)];
    Fk.on = 1;
    Fk.M = M;
    Fk.CH = CH;
  };
  /* ---------- poses ---------- */
  const C = new Float32Array(26 * 4),
    CP = new Float32Array(3),
    X = new Float32Array(26 * 4),
    GQ = new Float32Array(26 * 4),
    GP = new Float32Array(26 * 3);
  /* mix the turns i0..i1 of pose b (offset into B) into C */
  const mixQ = (B, o, i0, i1, k) => {
    for (let i = i0 * 4; i < i1 * 4; i += 4) {
      const a0 = C[i], a1 = C[i + 1], a2 = C[i + 2], a3 = C[i + 3];
      let b0 = B[o + i], b1 = B[o + i + 1], b2 = B[o + i + 2], b3 = B[o + i + 3];
      const s = a0 * b0 + a1 * b1 + a2 * b2 + a3 * b3 < 0 ? -k : k,
        j = 1 - k;
      b0 = a0 * j + b0 * s;
      b1 = a1 * j + b1 * s;
      b2 = a2 * j + b2 * s;
      b3 = a3 * j + b3 * s;
      const l = 1 / Math.sqrt(b0 * b0 + b1 * b1 + b2 * b2 + b3 * b3);
      C[i] = b0 * l;
      C[i + 1] = b1 * l;
      C[i + 2] = b2 * l;
      C[i + 3] = b3 * l;
    }
  };
  const mixP = (o, k) => {
    for (let i = 0; i < 3; i++) CP[i] += (P[o + i] - CP[i]) * k;
  };
  const NQ = 26 * 4;
  /* a moment of a cycle of n frames starting at s */
  const cyc = (sx, s, n, ph, k) => {
    const t = fr(ph) * n,
      a = Math.floor(t) % n,
      b = (a + 1) % n,
      f = t - Math.floor(t),
      O = sx * NP;
    if (k >= 1) {
      C.set(Q.subarray((O + s + a) * NQ, (O + s + a + 1) * NQ));
      for (let i = 0; i < 3; i++) CP[i] = P[(O + s + a) * 3 + i];
      mixQ(Q, (O + s + b) * NQ, 0, 26, f);
      mixP((O + s + b) * 3, f);
    } else {
      const c = O + s + (f < 0.5 ? a : b);
      mixQ(Q, c * NQ, 0, 26, k);
      mixP(c * 3, k);
    }
  };
  const pose = (sx, n, k, i0 = 0, i1 = 26, hip = 1) => {
    const o = sx * NP + n;
    mixQ(Q, o * NQ, i0, i1, k);
    if (hip) mixP(o * 3, k);
  };
  /* turn joint i further, in its parent's axes: about x by a, about y by b */
  const turn = (i, a, b) => {
    const sa = Math.sin(a / 2), ca = Math.cos(a / 2), sb = Math.sin(b / 2), cb = Math.cos(b / 2),
      w = cb * ca, x = cb * sa, y = sb * ca, z = -sb * sa,
      o = i * 4,
      W = C[o], x2 = C[o + 1], y2 = C[o + 2], z2 = C[o + 3];
    C[o] = w * W - x * x2 - y * y2 - z * z2;
    C[o + 1] = w * x2 + x * W + y * z2 - z * y2;
    C[o + 2] = w * y2 - x * z2 + y * W + z * x2;
    C[o + 3] = w * z2 + x * y2 - y * x2 + z * W;
  };
  const rot = (A, o, x, y, z, B, p) => {
    const w = A[o], a = A[o + 1], b = A[o + 2], c = A[o + 3],
      tx = b * z - c * y + w * x,
      ty = c * x - a * z + w * y,
      tz = a * y - b * x + w * z;
    B[p] = x + 2 * (b * tz - c * ty);
    B[p + 1] = y + 2 * (c * tx - a * tz);
    B[p + 2] = z + 2 * (a * ty - b * tx);
  };
  const T3 = new Float32Array(3);
  /* the joints of C on figure c, written as turn and shift into O from o on; stick: how firmly the feet belong on the ground */
  const solve = (c, stick, O, o) => {
    const J = c.J,
      R = H.par,
      hy = J[1];
    for (let i = 0; i < 25; i++) {
      const p = R[i],
        a = i * 4,
        b = i * 3;
      if (p < 0) {
        GQ.set(C.subarray(0, 4), 0);
        for (let k = 0; k < 3; k++) GP[k] = CP[k] * hy;
        continue;
      }
      const e = p * 4,
        w = GQ[e], x = GQ[e + 1], y = GQ[e + 2], z = GQ[e + 3],
        W = C[a], x2 = C[a + 1], y2 = C[a + 2], z2 = C[a + 3];
      GQ[a] = w * W - x * x2 - y * y2 - z * z2;
      GQ[a + 1] = w * x2 + x * W + y * z2 - z * y2;
      GQ[a + 2] = w * y2 - x * z2 + y * W + z * x2;
      GQ[a + 3] = w * z2 + x * y2 - y * x2 + z * W;
      rot(GQ, e, c.DJ[b], c.DJ[b + 1], c.DJ[b + 2], GP, b);
      GP[b] += GP[p * 3];
      GP[b + 1] += GP[p * 3 + 1];
      GP[b + 2] += GP[p * 3 + 2];
    }
    /* what he carries hangs from the hand and stays level, turned with the hips */
    {
      const h = 10;
      GQ[100] = C[0];
      GQ[101] = 0;
      GQ[102] = C[2];
      GQ[103] = 0;
      const l = Math.hypot(C[0], C[2]) || 1;
      GQ[100] /= l;
      GQ[102] /= l;
      rot(GQ, h * 4, c.HJ[0], c.HJ[1], c.HJ[2], T3, 0);
      for (let k = 0; k < 3; k++) GP[75 + k] = GP[30 + k] + T3[k];
    }
    let lo = 1e9;
    for (let k = 0; k < 4; k++) {
      const f = k < 2 ? 19 : 23,
        q = k * 3;
      rot(GQ, f * 4, c.FJ[q], c.FJ[q + 1], c.FJ[q + 2], T3, 0);
      lo = Math.min(lo, GP[f * 3 + 1] + T3[1]);
    }
    const up = lo < 0 ? -lo * Math.min(1, stick * 4) : -lo * stick;
    for (let i = 0; i < 26; i++) {
      const a = i * 4,
        b = i * 3,
        e = o + i * 8;
      rot(GQ, a, J[b], J[b + 1], J[b + 2], T3, 0);
      O[e] = GQ[a + 1];
      O[e + 1] = GQ[a + 2];
      O[e + 2] = GQ[a + 3];
      O[e + 3] = GQ[a];
      O[e + 4] = GP[b] - T3[0];
      O[e + 5] = GP[b + 1] - T3[1] + up;
      O[e + 6] = GP[b + 2] - T3[2];
      O[e + 7] = 0;
    }
  };
  /* gestures: name, whether only the right arm takes part, how much the head joins in */
  const G1 = {
    film: [0, 1], shade: [1, 1], cover: [0, 1], call: [1, 0.6], read: [1, 0.8], umb: [1, 0], point: [1, 0.7], mouth: [0, 0.8], pocket: [0, 0.5],
    talk1: [1, 1], talk2: [0, 1], cross: [0, 1], carry: [0, 0], head: [1, 0.8], wave1: [0, 1], wave2: [0, 1],
  };
  const ge = (sx, k, w, mv) => {
    const g = G1[k];
    if (!g || w <= 0.01) return;
    if (g[0]) pose(sx, FI[k], w, 11, 17, 0);
    else pose(sx, FI[k], w, 5, 17, 0);
    if (g[1]) {
      pose(sx, FI[k], w * g[1], 3, 5, 0);
      pose(sx, FI[k], w * g[1] * (1 - mv * 0.8), 1, 3, 0);
    }
  };
  Fk.stride = (sd, g) => {
    const c = CH[Fk.who(sd)];
    if (!c) return 1.4;
    const L = (c.J[17 * 3 + 1] / 0.86) * c.sc;
    return (g <= 1 ? lerp(1.12, 1.4, clamp(g, 0, 1)) : lerp(1.4, 2.75, Math.min(1, g - 1))) * L;
  };
  Fk.begin = () => {
    Fk.n = 0;
    for (const a of MU) for (const o of a) o.n = 0;
  };
  /* one person. ph: how many cycles he has walked; g: 0 stands, 1 walks, 2 runs; arm: name of a gesture and its strength; cr crouches; hy, hp: head;
     lm: 0..1 on the way to lying in the pose lp.lp (from lp.lq by lp.lk); d: distance as it looks */
  Fk.put = (x, y, z, q, sd, ph, g, arm, aw, cr, hy, hp, lm, lp, du, d, t) => {
    const n = Fk.n;
    if (!Fk.on || n >= MAX) return;
    const ci = Fk.who(sd),
      c = CH[ci],
      l = d < 26 ? 0 : d < 75 ? 1 : 2,
      e = M[ci][l],
      o = n * TW * 4;
    Fk.n++;
    e.r.array[e.n++] = n;
    const sx = c.f,
      /* Fk.bag(sd) worked out who he is a second time; c is already that figure */
      bag = lm < 0.5 ? (c.bag ? (c.bag === 2 || fr(sd * 23.1) < 0.72 ? c.bag : 0) : 0) : !1,
      plain = l && (g === 1 || g === 2) && !cr && !lm && (l > 1 || Math.abs(hy) + Math.abs(hp) < 0.05) && (!arm || (l > 1 && aw < 0.5));
    if (plain) {
      /* far away and simply on his way: ready-made moments */
      const N = g === 2 ? RN : WN,
        i = Math.floor(fr(ph) * N) % N,
        k = (g === 2 ? WN : 0) + i;
      let b = c.bk[k];
      if (!b) {
        cyc(sx, g === 2 ? WN : 0, N, i / N, 1);
        solve(c, g === 2 ? 0 : 1, (b = c.bk[k] = new Float32Array(NJ * 8)), 0);
      }
      D.set(b, o);
    } else {
      const mv = Math.min(1, g),
        run = clamp(g - 1, 0, 1),
        sB = fr(sd * 7.7) < 0.5 ? 'standA' : 'standB';
      if (mv > 0.01) {
        cyc(sx, 0, WN, ph, 1);
        if (run > 0.01) {
          if (run > 0.99) cyc(sx, WN, RN, ph, 1);
          else cyc(sx, WN, RN, ph, run);
        }
        if (mv < 0.99) pose(sx, FI[sB], 1 - mv);
      } else {
        const a = (sx * NP + FI[sB]) * NQ;
        C.set(Q.subarray(a, a + NQ));
        for (let i = 0; i < 3; i++) CP[i] = P[(sx * NP + FI[sB]) * 3 + i];
      }
      /* nobody stands like a post: breathing, weight going from one leg to the other */
      if (mv < 0.9) {
        const k = 1 - mv,
          s = Math.sin(t * 0.43 + sd * 60),
          w = 0.5 + 0.5 * Math.sin(t * 0.21 + sd * 97);
        pose(sx, FI[sB === 'standA' ? 'standB' : 'standA'], k * clamp(w * 3 - 1.7, 0, 1));
        turn(2, 0.012 * Math.sin(t * 1.6 + sd * 40) * k, 0.03 * s * k);
        turn(4, 0.03 * Math.sin(t * 0.37 + sd * 31) * k, 0.16 * s * Math.abs(s) * k);
      }
      if (bag === 1 && run < 0.5) pose(sx, FI.carry, 0.55 * mv + 0.95 * (1 - mv), 5, 11, 0);
      if (arm === 'talk') {
        const a = 0.5 + 0.5 * Math.sin(t * 1.9 + sd * 50),
          b = clamp(Math.sin(t * 0.7 + sd * 80) * 2, 0, 1);
        ge(sx, b > 0.5 || bag ? 'talk1' : 'talk2', aw * Math.min(1, Math.abs(b - 0.5) * 4) * (0.45 + 0.55 * a), mv);
      } else if (arm === 'wave') {
        ge(sx, 'wave1', aw, mv);
        ge(sx, 'wave2', aw * (0.5 + 0.5 * Math.sin(t * 6)), mv);
      } else if (arm) ge(sx, arm, aw, mv);
      if (cr > 0.01) pose(sx, FI.crouch, cr);
      if (lm > 0.01) {
        /* knees give way first, then he is down */
        const k = lm * lm * (3 - 2 * lm);
        pose(sx, FI.crouch, Math.sin(Math.PI * Math.min(1, lm * 1.25)) * 0.55 * (lm < 0.8 ? 1 : 0));
        const f = lp;
        if (f.lq && f.lk < 1) {
          pose(sx, FI[f.lq], k);
          pose(sx, FI[f.lp], k * f.lk * f.lk * (3 - 2 * f.lk));
        } else pose(sx, FI[f.lp], k);
      }
      if (hy || hp) {
        turn(3, hp * 0.4, hy * 0.35);
        turn(4, hp * 0.6, hy * 0.65);
        if (hp < -0.3) turn(2, (hp + 0.3) * 0.3, 0);
      }
      solve(c, (1 - run) * (lm > 0 ? clamp(1 - lm * 1.3, 0, 1) : 1), D, o);
    }
    let i = o + NJ * 8;
    const L = c.L;
    for (let k = 0; k < 7; k++) {
      const a = L[k] || L[0],
        b = a[Math.floor(fr(sd * (k === 1 && !L[1] ? 53.31 : 53.31 + k * 18.77)) * a.length)];
      D[i++] = b.r;
      D[i++] = b.g;
      D[i++] = b.b;
      D[i++] = 1;
    }
    i += 4;
    D[i++] = x;
    D[i++] = y;
    D[i++] = z;
    D[i++] = sd;
    D[i++] = q.x;
    D[i++] = q.y;
    D[i++] = q.z;
    D[i++] = q.w;
    D[i++] = c.sc * (0.965 + 0.07 * fr(sd * 11.9));
    D[i++] = du;
    D[i++] = bag ? 1 : 0;
    D[i++] = aw > 0.5 && lm < 0.3 && (arm === 'film' || arm === 'read' || arm === 'call') ? 1 : 0;
  };
  Fk.end = () => {
    if (!Fk.on) return;
    /* nobody this frame and nobody last frame: every mesh was already put away by the end that emptied it */
    if (!Fk.n && !Fk.was) return;
    if (Fk.n || Fk.was) tex.needsUpdate = !0;
    Fk.was = Fk.n;
    for (const a of MU)
      for (const o of a) {
        o.m.visible = o.n > 0;
        o.g.instanceCount = o.n;
        if (o.n) {
          o.r._updateRange.count = o.n;
          o.r.needsUpdate = !0;
        }
      }
  };
}
