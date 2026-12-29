/* What an aircraft falls into: thousands of small, different, recognisable things. Skin with its stringers and frames, window belts, ribs, floor, ducts, looms, pipes, blankets,
   wheels, brakes, rams, discs with blades, cowling. Each flies along a path that is known in advance (weight and drag), so the card moves them all and the processor does nothing after the throw. */
const Lo = { k: {}, live: 0, U: { uLt: { value: 0 } }, n: 0 };
{
  const { add, mul, crs, nrm, lp, sub } = Hd.v,
    rn = () => Math.random() - 0.5;
  /* ---------- how it moves: iA place and moment of the throw, iB speed and size, iC axis and rate of the spin, iD floor, fall speed, moment of landing, own number (seed in 1/512 steps, low 3 bits: slide brake 0..7) ---------- */
  const GL = `attribute vec4 iA,iB,iC,iD,iT;uniform float uLt;varying vec4 vTi;varying vec4 vUl;uniform float uLr;
vec4 lq;vec3 lp0;float lseed;float lbrake;
vec3 lrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void loose(){lseed=floor(iD.w*512.)/512.;lbrake=fract(iD.w*512.)*8.;float t=max(uLt-iA.w,0.),k=9.81/iD.y,tl=iD.z,a=min(t,tl);vec3 vt=vec3(0.,-iD.y,0.),d=iB.xyz-vt;float e=exp(-k*a);lp0=iA.xyz+vt*a+d*(1.-e)/k;
 float ang=iC.w*a;float s=t-tl;vec4 q2=vec4(0.,sin(lseed*3.1416),0.,cos(lseed*3.1416));if(fract(lseed*7.)>.5)q2=vec4(q2.w,0.,-q2.y,0.);
 if(s>0.){vec3 vl=vt+d*e;float u=min(-vl.y,22.)*.26,tb=u/4.905,h=0.;if(s<tb)h=u*s-4.905*s*s;else{float r=s-tb,w=u*.4;if(r<w/4.905)h=w*r-4.905*r*r;}
  float sl=(1.-exp(-2.6*s))/2.6;lp0.xz+=vl.xz*sl*.62*(1.-lbrake/7.);lp0.y=iD.x+max(h,0.);ang+=iC.w*(1.-exp(-3.5*s))/3.5;}
 vec4 q1=vec4(iC.xyz*sin(ang*.5),cos(ang*.5));float f=s>0.?smoothstep(0.,.75,s):0.;if(dot(q1,q2)<0.)q2=-q2;lq=normalize(mix(q1,q2,f));lp0.y+=uLr*iB.w*(s>0.?1.:0.);}
`;
  const VN = '#include <beginnormal_vertex>\nloose();objectNormal=lrot(lq,objectNormal);',
    VB = '#include <begin_vertex>\nvTi=iT;vUl=vec4(iT.xy,iB.w,lseed);transformed=lp0+lrot(lq,transformed*iB.w);';
  const mat = (r) => {
    const base = Hd.mat(2),
      m = base.clone();
    m.onBeforeCompile = (s, R) => {
      base.onBeforeCompile(s, R);
      s.uniforms.uLt = Lo.U.uLt;
      s.uniforms.uLr = { value: r };
      s.uniforms.tLv = Lo.U.tLv;
      s.vertexShader =
        GL + s.vertexShader.replace('#include <beginnormal_vertex>', VN).replace('#include <begin_vertex>', VB);
      s.fragmentShader =
        'varying vec4 vTi;varying vec4 vUl;uniform sampler2D tLv;\n' +
        s.fragmentShader.replace(
          '#include <alphamap_fragment>',
          /* painted side: the very paint of the place it came from (kind 7). z of the tint: 0 hull paint, else grey; w: how burnt */
          `if(vHk.z>6.5){vec3 pc=vTi.z>.5?vec3(.38,.41,.43):texture2D(tLv,vUl.xy+vHk.xy*vec2(.01422,.0488)*vUl.z).rgb;float sc=hdn(vHp*vec3(3.,3.,17.)+vUl.w*40.),b=hdn(vHp*2.3+vUl.w*90.);pc=mix(pc,vec3(.45,.46,.47),smoothstep(.6,.78,sc)*.8);diffuseColor.rgb=mix(pc,vec3(.34,.38,.16),smoothstep(.66,.74,b)*.55);}
if(vTi.z>1.5)diffuseColor.rgb*=.17+.13*cos(6.283*(vUl.w*5.1+vec3(0.,.12,.3)))+.2*step(.8,fract(vUl.w*23.));
{float g=diffuseColor.g-diffuseColor.b;if(g>.04&&diffuseColor.r<diffuseColor.g*1.02&&vHk.z<6.5){float y=dot(diffuseColor.rgb,vec3(.3,.5,.2));float r=fract(vUl.w*13.7);if(r<.55)diffuseColor.rgb=mix(vec3(y*1.75,y*1.8,y*1.86),diffuseColor.rgb,smoothstep(.45,.55,r));}}
diffuseColor.rgb*=1.-vTi.w*(.75+.25*hdn(vHp*4.+vUl.w*7.));
#include <alphamap_fragment>`,
        );
    };
    m.customProgramCacheKey = () => 'hdl';
    m.shadowSide = THREE.DoubleSide;
    return m;
  };
  const dep = (r) => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uLt = Lo.U.uLt;
      s.uniforms.uLr = { value: r };
      s.vertexShader =
        GL +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nloose();vTi=iT;vUl=vec4(0.);transformed=lp0+lrot(lq,transformed*iB.w);',
        );
    };
    m.customProgramCacheKey = () => 'hdld';
    return m;
  };
  /* ---------- shapes. Every one lies flat on x,z when it has come to rest ---------- */
  /* ragged sheet: grid with a torn outline, bent; f(u,v): height. Upper side c1 (kind k), under side c2 */
  const sheet = (h, w, l, n, m, f, sd, c1, k1, c2, th = 0.004) => {
    const R = RNG(sd),
      ed = (i) => (hashI(i, sd, 1) - 0.35) * 0.34,
      G2 = [];
    for (let i = 0; i <= n; i++) {
      const r = [];
      for (let j = 0; j <= m; j++) {
        let u = i / n - 0.5,
          v = j / m - 0.5;
        if (i === 0) u += ed(j) * 0.7;
        if (i === n) u -= ed(j + 40) * 0.7;
        if (j === 0) v += ed(i + 80) * 0.7;
        if (j === m) v -= ed(i + 120) * 0.7;
        const x = u * w,
          z = v * l,
          rim = i === 0 || j === 0 || i === n || j === m ? (R() - 0.5) * 0.12 : (R() - 0.5) * 0.025;
        r.push([x, f(u, v) + rim, z]);
      }
      G2.push(r);
    }
    const no = (i, j) =>
      nrm(
        crs(
          sub(G2[i][Math.min(m, j + 1)], G2[i][Math.max(0, j - 1)]),
          sub(G2[Math.min(n, i + 1)][j], G2[Math.max(0, i - 1)][j]),
        ),
      );
    for (const s of [1, -1]) {
      h.mat(s > 0 ? c1 : c2).k = s > 0 ? k1 : 1;
      const id = G2.map((r, i) =>
        r.map((p, j) => {
          const q = no(i, j);
          return h.v(
            s > 0 ? p : add(p, q, -th),
            mul(q, s),
            k1 === 7 && s > 0 ? p[2] : p[0],
            k1 === 7 && s > 0 ? p[0] : p[2],
          );
        }),
      );
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          s > 0
            ? h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j])
            : h.q(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
    }
    h.k = 0;
    /* bare metal round the rim */
    h.mat('alu');
    const L = [];
    for (let i = 0; i < n; i++) L.push(G2[i][0]);
    for (let j = 0; j < m; j++) L.push(G2[n][j]);
    for (let i = n; i > 0; i--) L.push(G2[i][m]);
    for (let j = m; j > 0; j--) L.push(G2[0][j]);
    for (let i = 0; i < L.length; i++) {
      const a = L[i],
        b = L[(i + 1) % L.length];
      h.face([a, b, add(b, [0, -0.014, 0]), add(a, [0, -0.014, 0])]);
    }
    return G2;
  };
  const Z7 = () => Gr.Z7;
  const KIND = {
    /* hull skin with stringers and pieces of frame on its back: four shapes */
    sk0: [600, 21, 0.09, 1, (h) => panel(h, 0.95, 1.25, 5, 0.3, 1)],
    sk1: [700, 19, 0.08, 0, (h) => panel(h, 0.62, 0.9, 11, -0.22, 0)],
    sk2: [700, 17, 0.07, 0, (h) => panel(h, 0.5, 0.42, 23, 0.4, 0)],
    sk3: [400, 24, 0.12, 1, (h) => panel(h, 1.35, 0.8, 31, 0.5, 1)],
    /* window belt */
    win: [
      160,
      26,
      0.09,
      0,
      (h) => {
        const f = (u) => -0.35 * u * u;
        const G2 = [];
        void G2;
        for (let w = 0; w < 3; w++) {
          const z = (w - 1) * 0.508,
            n = 9,
            O = (t, k) => {
              const c = Math.cos(t),
                s = Math.sin(t),
                g = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(s), 3.2), -1 / 3.2);
              return k
                ? [s * g * 0.188 * k, c * g * 0.128 * k]
                : [
                    clamp((s / Math.max(Math.abs(c), Math.abs(s))) * 0.42, -0.42 + 0.05 * hashI(w, 1), 0.42),
                    (c / Math.max(Math.abs(c), Math.abs(s))) * 0.254,
                  ];
            };
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU,
              b = ((i + 1) / n) * TAU,
              p = (q, d = 0) => [q[0], f(q[0]) + d, z + q[1]];
            const A = O(a, 0),
              B = O(b, 0),
              C = O(b, 1.16),
              D = O(a, 1.16),
              E = O(b, 1),
              F = O(a, 1);
            h.mat('white').k = 7;
            const q = [p(A), p(B), p(C), p(D)],
              id = q.map((v) => h.v(v, [0, 1, 0], v[2], v[0]));
            h.q(id[0], id[1], id[2], id[3]);
            h.k = 0;
            h.mat('green').face([p(D, -0.005), p(C, -0.005), p(B, -0.005), p(A, -0.005)]);
            h.mat('alu').face([p(D, 0.004), p(C, 0.004), p(E, -0.05), p(F, -0.05)]);
          }
          if (w !== 1)
            h.mat('glass').face([
              [-0.17, f(0.17) - 0.03, z - 0.11],
              [-0.17, f(0.17) - 0.03, z + 0.11],
              [0.17, f(0.17) - 0.03, z + 0.11],
              [0.17, f(0.17) - 0.03, z - 0.11],
            ]);
        }
        for (const z of [-0.76, -0.254, 0.254, 0.76])
          h.mat('green', 0.9).ext(
            [
              [0, 0],
              [0, 0.07],
              [0.035, 0.07],
            ],
            [-0.48, f(0.48) - 0.01, z],
            [0.44, f(0.44) - 0.01, z],
            [0, -1, 0],
            { open: 1 },
          );
      },
    ],
    frm: [
      420,
      38,
      0.08,
      1,
      (h) => {
        /* a stretch of hoop: web with holes, both flanges, clips; one end torn off, twisted */
        const n = 7,
          r = 1.9,
          tw = (t) => (t > 0.3 ? (t - 0.3) * 0.9 : 0),
          f = (t, q, z) => {
            const a = t * 0.5;
            return [Math.sin(a) * q * 1.6, z + tw(t) * (q - r) * 1.5, Math.cos(a) * q * 1.6 - r * 1.6 + 0.12];
          };
        for (let i = 0; i < n; i++) {
          const a = -1 + (i / n) * 2,
            b = -1 + ((i + 1) / n) * 2;
          h.mat('green', 0.9 + 0.1 * (i & 1));
          if (i % 3 !== 1) h.face([f(a, r, 0), f(b, r, 0), f(b, r - 0.09, 0), f(a, r - 0.09, 0)]);
          else {
            h.face([f(a, r, 0), f(b, r, 0), f(b, r - 0.025, 0), f(a, r - 0.025, 0)]);
            h.face([f(a, r - 0.07, 0), f(b, r - 0.07, 0), f(b, r - 0.09, 0), f(a, r - 0.09, 0)]);
          }
          h.face([f(a, r, 0), f(b, r, 0), f(b, r, -0.05), f(a, r, -0.05)]);
          h.face([f(a, r - 0.09, 0), f(b, r - 0.09, 0), f(b, r - 0.09, 0.05), f(a, r - 0.09, 0.05)]);
          if (i & 1) h.mat('greenD').block(f(a, r - 0.02, 0.01), [0.03, 0, 0], [0, 0.03, 0], [0, 0, 0.012], 0);
        }
      },
    ],
    str: [
      560,
      34,
      0.05,
      0,
      (h) => {
        for (const [x, l, b, s] of [
          [0, 1.5, 0.3, 1],
          [0.16, 0.9, -0.22, 0.8],
        ]) {
          const P = [];
          for (let i = 0; i <= 4; i++) {
            const t = i / 4 - 0.5;
            P.push([x + b * t * t * 2, 0.03 + 0.25 * b * Math.pow(Math.max(0, t), 2), t * l]);
          }
          h.mat('green', s);
          for (let i = 0; i < 4; i++)
            h.ext(
              [
                [-0.035, 0],
                [-0.018, 0],
                [-0.012, 0.032],
                [0.012, 0.032],
                [0.018, 0],
                [0.035, 0],
              ],
              P[i],
              P[i + 1],
              [0, 1, 0],
              { open: 1 },
            );
        }
      },
    ],
    bem: [
      260,
      44,
      0.1,
      1,
      (h) => {
        const H = [];
        for (let k = 0; k < 4; k++) {
          const c = [];
          for (let i = 0; i < 6; i++)
            c.push([-0.62 + k * 0.4 + Math.cos((i / 6) * TAU) * 0.066, Math.sin((i / 6) * TAU) * 0.066]);
          H.push(c);
        }
        h.mat('green').plate(
          [0, 0.03, 0],
          [1, 0, 0],
          [0, 0.12, 1],
          [
            [-0.85, -0.1],
            [0.9, -0.1],
            [0.82, 0.02],
            [0.93, 0.1],
            [-0.8, 0.1],
            [-0.74, 0.0],
          ],
          H,
          0.004,
          { k: 1, thin: 1 },
        );
        for (const s of [-1, 1])
          h.mat('greenD').block([0.02, 0.03 + s * 0.012, s * 0.1], [0.84, 0, 0], [0, 0.03, 0], [0, 0, 0.004], 0);
      },
    ],
    flo: [
      240,
      24,
      0.05,
      1,
      (h) => {
        sheet(h, 1.05, 0.95, 4, 4, (u, v) => 0.14 * u * u + 0.05 * v, 77, 'grey', 1, 'honey', 0.026);
        h.mat('alu').ext(Gr.IB(0.06, 0.04), [-0.2, 0.03, -0.62], [-0.2, 0.03, 0.55], [0, 1, 0], {});
      },
    ],
    bla: [
      460,
      10,
      0.05,
      0,
      (h) => {
        h.mat('quilt');
        const G2 = [],
          n = 5;
        for (let i = 0; i <= n; i++) {
          const r = [];
          for (let j = 0; j <= n; j++)
            r.push([
              (i / n - 0.5) * 0.62 + 0.06 * hashI(i, j, 2),
              0.09 * Math.sin(i * 1.3 + j) + 0.12 * Math.pow(Math.abs(j / n - 0.5) * 2, 2),
              (j / n - 0.5) * 0.5 + 0.06 * hashI(i, j, 4),
            ]);
          G2.push(r);
        }
        h.k = 5;
        for (const s of [1, -1]) {
          h.mat(s > 0 ? 'quilt' : 'foil');
          const id = G2.map((r) => r.map((p) => h.v([p[0], p[1] + s * 0.018, p[2]], [0, s, 0], p[0], p[2])));
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++)
              s > 0
                ? h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j])
                : h.q(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
        }
        h.k = 0;
      },
    ],
    duc: [
      180,
      22,
      0.14,
      0,
      (h) => {
        /* crushed pipe of the air conditioning, with its clamp ring */
        const P = [];
        h.mat('white');
        for (let i = 0; i <= 6; i++) P.push([0.1 * Math.sin(i * 0.8), 0.02 * i, (i / 6 - 0.5) * 1.1]);
        const n = 10,
          id = P.map((p, i) => {
            const r = [],
              q = 1 - 0.55 * Math.pow(Math.max(0, Math.sin(i * 0.9)), 2);
            for (let k = 0; k <= n; k++) {
              const t = (k / n) * TAU,
                v = [Math.cos(t), Math.sin(t) * q, 0];
              r.push(h.v(add(p, v, 0.14 * (1 + 0.12 * hashI(i, k % n, 8))), nrm(v), k / n, p[2]));
            }
            return r;
          });
        for (let i = 0; i < 6; i++)
          for (let k = 0; k < n; k++) h.q(id[i][k], id[i][k + 1], id[i + 1][k + 1], id[i + 1][k]);
        h.mat('steel').rev(
          [0, 0, -0.5],
          [0, 0, 1],
          [
            [0, 0.15],
            [0, 0.17],
            [0.04, 0.17],
            [0.04, 0.15],
          ],
          12,
        );
      },
    ],
    pip: [
      320,
      40,
      0.05,
      0,
      (h) => {
        ['steel', 'hydB', 'hydY', 'hydG'].forEach((c, i) => {
          const o = i * 0.045 - 0.09,
            r = [0.012, 0.016, 0.01][i % 3],
            k = hashI(i, 3, 1);
          h.mat(c).tube(
            [
              [-0.6 + k * 0.4, 0.02 + 0.1 * k, o],
              [-0.2, 0.02, o],
              [0.15, 0.02, o],
              [0.3 + 0.2 * k, 0.1 + 0.2 * k, o + (k - 0.5) * 0.5],
              [0.55, 0.05 + 0.3 * k * k, o + (k - 0.5) * 0.8],
            ],
            r,
            4,
            { cap: 1 },
          );
        });
        h.mat('blue').box(-0.05, 0.02, 0, 0.03, 0.05, 0.25);
      },
    ],
    loo: [
      380,
      26,
      0.05,
      0,
      (h) => {
        /* loom: bound in the middle, frayed at the ends, a plug on one */
        const R = RNG(9),
          cl = ['wire', 'wireL', 'wireR', 'wireY', 'wireG', 'wireB', 'wire', 'wire'];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU,
            o = [Math.cos(a) * 0.016, Math.sin(a) * 0.016],
            e = () => (R() - 0.5) * 0.34;
          h.mat(cl[i % 8]).tube(
            Hd.curve(
              [
                [e() * 1.4, 0.03 + Math.abs(e()) * 0.5, -0.62 - R() * 0.2],
                [0.05 + o[0], 0.03 + o[1], -0.32],
                [-0.05 + o[0], 0.03 + o[1], 0],
                [0.08 + o[0], 0.04 + o[1], 0.3],
                [0.1 + e() * 1.2, 0.05 + Math.abs(e()) * 0.5, 0.6 + R() * 0.2],
              ],
              1,
            ),
            0.009,
            3,
          );
        }
        h.mat('cream');
        for (const z of [-0.26, 0, 0.22])
          h.rev(
            [0, 0.03, z],
            [0, 0.03, z + 1],
            [
              [0, 0.018],
              [0, 0.028],
              [0.016, 0.028],
            ],
            5,
          );
        h.mat('cad').cyl([0.1, 0.04, 0.3], [0.13, 0.05, 0.4], 0.03, 8);
      },
    ],
    rib: [
      220,
      32,
      0.06,
      1,
      (h) => {
        const H = [];
        for (const [x, y, r] of [
          [-0.52, 0.0, 0.11],
          [-0.12, 0.02, 0.15],
          [0.34, 0.01, 0.12],
        ]) {
          const c = [];
          for (let i = 0; i < 10; i++) c.push([x + Math.cos((i / 10) * TAU) * r, y + Math.sin((i / 10) * TAU) * r]);
          H.push(c);
        }
        h.mat('green').plate(
          [0, 0.02, 0],
          [1, 0.05, 0],
          [0, 0, 1],
          [
            [-0.86, -0.13],
            [-0.4, -0.25],
            [0.1, -0.27],
            [0.62, -0.2],
            [0.55, -0.02],
            [0.7, 0.16],
            [0.1, 0.26],
            [-0.5, 0.21],
            [-0.8, 0.1],
          ],
          H,
          0.005,
          { k: 1 },
        );
        for (const x of [-0.32, 0.12, 0.52])
          h.mat('greenD').block([x, 0.045, 0], [0.004, 0, 0], [0, 0.028, 0], [0, 0, 0.2], 0);
        h.block([-0.1, 0.03, -0.262], [0.5, 0, 0.0], [0, 0.035, 0], [0, 0, 0.004], 0);
      },
    ],
    wpn: [
      520,
      24,
      0.1,
      1,
      (h) => {
        /* plank of the wing: grey outside, stringers inside, a hole for the tank hatch */
        sheet(
          h,
          0.8,
          1.5,
          4,
          7,
          (u, v) => 0.2 * v * v * (v > 0 ? 1.6 : 0.5) + 0.05 * u,
          41,
          'wingP',
          7,
          'green',
          0.012,
        );
        for (const x of [-0.24, 0, 0.24]) h.mat('green', 0.9).ext(Z7(), [x, 0.0, -0.66], [x, 0.0, 0.3], [0, -1, 0], {});
      },
    ],
    spa: [
      110,
      52,
      0.14,
      1,
      (h) => {
        h.mat('green').plate(
          [0, 0.06, 0],
          [0, 0, 1],
          [1, 0.1, 0],
          [
            [-0.9, -0.2],
            [0.7, -0.22],
            [0.95, -0.05],
            [0.78, 0.24],
            [-0.7, 0.22],
            [-0.82, 0.05],
          ],
          [],
          0.014,
          { k: 1 },
        );
        for (const s of [-1, 1])
          h.mat('greenD').ext(
            [
              [-0.05, -0.05],
              [0.05, -0.05],
              [0.05, -0.035],
              [-0.035, -0.035],
              [-0.035, 0.05],
              [-0.05, 0.05],
            ],
            [s * 0.2, 0.07, -0.75],
            [s * 0.2, 0.07, 0.72],
            [0, 1, 0],
            { cap: 1 },
          );
        for (let i = 0; i < 4; i++)
          h.mat('green', 0.85).block([0, 0.1, -0.6 + i * 0.4], [0.19, 0, 0], [0, 0.035, 0], [0, 0, 0.005], 0);
      },
    ],
    whl: [24, 82, 0.215, 1, (h) => Gr.wheelAt(h, 1)],
    tyr: [20, 60, 0.18, 1, (h) => Gr.wheelAt(h, 2)],
    brk: [48, 80, 0.1, 0, (h) => Gr.brakeAt(h)],
    stt: [
      24,
      92,
      0.17,
      1,
      (h) => {
        h.mat('strut').rev(
          [0, 0, -0.75],
          [0, 0, 1],
          [
            [0, 0.15],
            [0.02, 0.19],
            [0.12, 0.21],
            [0.2, 0.18],
            [0.8, 0.18],
            [0.82, 0.21],
            [0.93, 0.21],
            [0.95, 0.13],
          ],
          16,
        );
        h.mat('chrome').rev(
          [0, 0, 0.18],
          [0, 0, 2],
          [
            [0, 0.115],
            [0.62, 0.115],
            [0.64, 0.09],
            [0.6, 0.0],
          ],
          16,
        );
        h.mat('hydB').tube(
          [
            [0.2, 0.05, -0.6],
            [0.21, 0.04, 0.1],
            [0.32, 0.1, 0.4],
          ],
          0.013,
          5,
        );
        h.mat('hydY').tube(
          [
            [0.19, 0.09, -0.6],
            [0.2, 0.09, 0.05],
            [0.26, 0.22, 0.3],
          ],
          0.013,
          5,
        );
      },
    ],
    lnk: [
      44,
      70,
      0.04,
      0,
      (h) => {
        h.mat('strut').plate(
          [0, 0.03, 0],
          [1, 0, 0],
          [0, 0, 1],
          [
            [-0.2, -0.3],
            [0.2, -0.3],
            [0.06, 0.32],
            [-0.06, 0.32],
          ],
          [
            [
              [-0.11, -0.2],
              [0.11, -0.2],
              [0.02, 0.14],
              [-0.02, 0.14],
            ],
          ],
          0.05,
        );
        Gr.lug(h, [0.18, 0.03, -0.3], [1, 0, 0], 0.05, 0.08);
        Gr.lug(h, [-0.18, 0.03, -0.3], [1, 0, 0], 0.05, 0.08);
        Gr.lug(h, [0, 0.03, 0.32], [1, 0, 0], 0.05, 0.13);
      },
    ],
    ram: [
      130,
      68,
      0.07,
      0,
      (h) => {
        h.mat('grey').rev(
          [0, 0, -0.45],
          [0, 0, 1],
          [
            [0, 0],
            [0, 0.06],
            [0.05, 0.07],
            [0.5, 0.07],
            [0.51, 0.08],
            [0.57, 0.08],
            [0.58, 0.03],
          ],
          12,
        );
        h.mat('chrome').cyl([0, 0, 0.1], [0, 0, 0.5], 0.03, 9);
        h.mat('steel').rev(
          [-0.04, 0, 0.53],
          [0.04, 0, 0.53],
          [
            [0, 0.025],
            [0, 0.055],
            [0.08, 0.055],
            [0.08, 0.025],
          ],
          10,
        );
        h.pipe(
          [
            [0, 0.07, -0.35],
            [0, 0.1, -0.3],
            [0.05, 0.1, 0.05],
            [0.18, 0.16, 0.2],
          ],
          0.01,
          'hydB',
          { n: 5, bare: 1 },
        );
      },
    ],
    dsc: [
      34,
      84,
      0.08,
      0,
      (h) => {
        h.mat('hot').rev(
          [0, 0.09, 0],
          [0, -1, 0],
          [
            [0, 0.07],
            [0, 0.12],
            [0.05, 0.14],
            [0.06, 0.3],
            [0.12, 0.3],
            [0.13, 0.14],
            [0.18, 0.12],
            [0.18, 0.07],
          ],
          22,
        );
        for (let i = 0; i < 30; i++) {
          if (hashI(i, 5) < 0.3) continue;
          const a = (i / 30) * TAU,
            r = 0.38 + 0.09 * hashI(i, 6),
            q = 0.05;
          h.mat('hot', 0.8 + 0.4 * hashI(i, 7)).face([
            [Math.cos(a - q) * 0.3, 0.05, Math.sin(a - q) * 0.3],
            [Math.cos(a + q) * 0.3, -0.04, Math.sin(a + q) * 0.3],
            [Math.cos(a + q * 1.4) * r, -0.04, Math.sin(a + q * 1.4) * r],
            [Math.cos(a) * r, 0.05, Math.sin(a) * r],
          ]);
        }
      },
    ],
    bld: [
      280,
      58,
      0.03,
      0,
      (h) => {
        const q = h.v;
        /* blade of the fan, laid down */
        const F = new Hd.Hard();
        F.mat('ti').k = 6;
        Jx.vane(F, 0, 0.34, 1.1, 0, 0.2, 0.28, 0.35, 1.0, 5, 2);
        void q;
        for (let i = 0; i < F.p.length; i += 3)
          h.v([F.p[i], F.p[i + 2] + 0.02, -(F.p[i + 1] - 0.72)], [F.n[i], F.n[i + 2], -F.n[i + 1]]);
        for (let i = 0; i < h.c.length; i += 3)
          ((h.c[i] = Hd.C.ti[0]), (h.c[i + 1] = Hd.C.ti[1]), (h.c[i + 2] = Hd.C.ti[2]));
        for (let i = 0; i < h.m.length; i += 4) ((h.m[i] = 0.35), (h.m[i + 1] = 0.9));
        h.i.push(...F.i);
      },
    ],
    cas: [
      70,
      60,
      0.2,
      0,
      (h) => {
        h.mat('aluD').rev(
          [0, -0.2, -0.45],
          [0, -0.2, 1],
          [
            [0, 0.55],
            [0, 0.63],
            [0.04, 0.63],
            [0.05, 0.56],
            [0.4, 0.53],
            [0.41, 0.6],
            [0.46, 0.6],
            [0.47, 0.52],
            [0.9, 0.5],
          ],
          9,
          { arc: 0.3, a0: 0.62, x: [1, 0, 0] },
        );
        h.pipe(
          [
            [-0.3, 0.35, -0.4],
            [-0.1, 0.42, -0.1],
            [0.12, 0.4, 0.2],
            [0.3, 0.32, 0.4],
          ],
          0.018,
          'steel',
          { n: 6, r: 0.08 },
        );
        h.pipe(
          [
            [0.3, 0.32, -0.4],
            [0.2, 0.4, 0.0],
            [-0.1, 0.42, 0.35],
          ],
          0.013,
          'brass',
          { n: 5, r: 0.08 },
        );
        h.mat('ti').box(0.05, 0.42, -0.25, 0.16, 0.1, 0.14, 0.1);
      },
    ],
    cow: [
      120,
      20,
      0.14,
      1,
      (h) => {
        sheet(h, 1.1, 1.3, 6, 5, (u, v) => -0.5 * u * u + 0.06 * v, 57, 'white', 6, 'aluD', 0.03);
        for (const z of [-0.4, 0, 0.4])
          for (let i = 0; i < 4; i++)
            h.mat('alu').ext(
              [
                [-0.02, 0],
                [0.02, 0],
                [0.02, 0.05],
                [-0.02, 0.05],
              ],
              [-0.44 + i * 0.22, -0.5 * (-0.4 + i * 0.2) ** 2 - 0.03, z],
              [-0.22 + i * 0.22, -0.5 * (-0.2 + i * 0.2) ** 2 - 0.03, z],
              [0, -1, 0],
              {},
            );
      },
    ],
    pmp: [
      90,
      70,
      0.1,
      0,
      (h) => {
        h.mat('alu').box(0, 0, 0, 0.26, 0.2, 0.2, 0.14);
        h.mat('aluD').rev(
          [0.12, 0, 0],
          [1, 0, 0],
          [
            [0, 0.07],
            [0.02, 0.085],
            [0.2, 0.085],
            [0.22, 0.06],
            [0.3, 0.055],
            [0.3, 0],
          ],
          12,
        );
        h.mat('steel').cyl([-0.13, 0, 0], [-0.24, 0, 0], 0.03, 8);
        h.mat('cad').cyl([0.02, 0.1, 0.03], [0.02, 0.19, 0.03], 0.03, 8);
        h.pipe(
          [
            [0.02, 0.18, 0.03],
            [0.04, 0.26, 0.05],
            [0.2, 0.24, 0.16],
            [0.34, 0.1, 0.3],
          ],
          0.011,
          'hydG',
          { n: 5, bare: 1 },
        );
      },
    ],
    bot: [
      50,
      62,
      0.11,
      0,
      (h) => {
        h.mat('green').rev(
          [0, 0, -0.4],
          [0, 0, 1],
          [
            [0, 0],
            [0.02, 0.06],
            [0.08, 0.1],
            [0.62, 0.1],
            [0.7, 0.07],
            [0.74, 0.03],
            [0.82, 0.03],
            [0.82, 0],
          ],
          14,
          { smooth: true },
        );
        h.mat('steel').cyl([-0.04, 0, 0.42], [0.05, 0, 0.42], 0.02, 7);
      },
    ],
    uld: [
      120,
      26,
      0.05,
      1,
      (h) => {
        sheet(h, 1.0, 1.1, 5, 5, (u, v) => 0.1 * Math.sin(u * 5) + 0.12 * v * v, 63, 'grey', 0, 'alu', 0.006);
        for (const z of [-0.4, 0.05, 0.42])
          h.mat('aluD').block([0, 0.03, z], [0.42, 0.02, 0], [0, 0.022, 0], [0, 0, 0.03], 0);
      },
    ],
    box: [
      130,
      56,
      0.11,
      0,
      (h) => {
        h.mat('dark').box(0, 0, 0, 0.3, 0.2, 0.42, 0.04);
        h.mat('grey').box(0, 0, 0.215, 0.28, 0.18, 0.012);
        for (let i = 0; i < 4; i++)
          h.mat('cad').cyl([-0.09 + i * 0.06, 0.03, 0.22], [-0.09 + i * 0.06, 0.03, 0.26], 0.02, 7);
        for (let i = 0; i < 4; i++)
          h.mat(['wireR', 'wire', 'wireL', 'wireY'][i]).tube(
            [
              [-0.09 + i * 0.06, 0.03, 0.25],
              [-0.06 + i * 0.05, 0.02, 0.38],
              [-0.12 + i * 0.09, -0.06, 0.5 + 0.05 * i],
            ],
            0.006,
            3,
          );
        h.word(11, [0, -0.04, 0.222], [1, 0, 0], [0, 1, 0], 0.14);
      },
    ],
    lin: [
      260,
      16,
      0.06,
      0,
      (h) => {
        /* cabin wall with the frame of a window */
        sheet(h, 0.95, 0.52, 3, 2, (u) => -0.35 * u * u, 93, 'cream', 0, 'honey', 0.006);
        const n = 10,
          P = (t, a, b, y) => [Math.cos(t) * a, y - 0.35 * Math.cos(t) ** 2 * a * a, Math.sin(t) * b];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU;
          h.mat('white').face([
            P(b, 0.25, 0.18, 0.012),
            P(a, 0.25, 0.18, 0.012),
            P(a, 0.17, 0.12, -0.03),
            P(b, 0.17, 0.12, -0.03),
          ]);
        }
      },
    ],
    bin: [
      150,
      26,
      0.16,
      1,
      (h) => {
        const S2 = [
          [-0.34, -0.14],
          [0.02, -0.17],
          [0.27, -0.1],
          [0.34, 0.04],
          [0.24, 0.17],
          [-0.1, 0.2],
        ];
        h.mat('cream').ext(S2, [0, 0, -0.55], [0.02, 0.04, 0.5], [0, 1, 0], { open: 1 });
        h.mat('grey').plate([0, 0, -0.4], [1, 0, 0], [0, 1, 0], S2, [], 0.012, { thin: 1 });
        h.mat('dark').box(0.31, -0.02, 0, 0.03, 0.05, 0.18, 0);
      },
    ],
    sea: [
      190,
      40,
      0.3,
      1,
      (h) => {
        const R = 0.055;
        h.mat('seat').block([0, 0, 0], [0.22, 0, 0], [0, R, 0], [0, 0.01, 0.23]);
        h.block([0, 0.31, 0.27], [0.215, 0, 0], [0, 0.33, 0.09], [0, -0.012, 0.045]);
        h.mat('cream').block([0, 0.57, 0.3], [0.13, 0, 0], [0, 0.08, 0.02], [0, -0.012, 0.055]);
        h.mat('dark');
        for (const e of [-1, 1]) {
          h.box(e * 0.245, 0.17, 0.08, 0.045, 0.045, 0.36, 0);
          h.box(e * 0.17, -0.17, -0.1, 0.03, 0.28, 0.035, 0);
          h.box(e * 0.17, -0.17, 0.16, 0.03, 0.28, 0.035, 0);
        }
        h.mat('grey').block([0, 0.33, 0.33], [0.2, 0, 0], [0, 0.3, 0.085], [0, -0.004, 0.014], 0);
      },
    ],
    bag: [
      260,
      38,
      0.12,
      1,
      (h) => {
        h.mat('white', 0.9).box(0, 0, 0, 0.42, 0.22, 0.6, 0.16);
        h.mat('grey', 0.8);
        for (const x of [-0.12, 0, 0.12]) h.box(x, 0.112, 0, 0.025, 0.012, 0.52, 0);
        h.mat('dark').box(0, 0, -0.32, 0.18, 0.03, 0.05, 0);
        for (const x of [-0.15, 0.15]) h.box(x, -0.08, 0.31, 0.04, 0.06, 0.05, 0);
      },
    ],
    flb: [
      90,
      30,
      0.1,
      1,
      (h) => {
        h.mat('wingP').k = 6;
        const S2 = [
          [-0.42, 0.02],
          [-0.36, 0.09],
          [-0.1, 0.12],
          [0.45, 0.02],
          [-0.1, -0.03],
          [-0.38, -0.02],
        ];
        h.ext(S2, [0, 0, -0.75], [0, 0.03, 0.6], [0, 1, 0], { cap: 1 });
        h.k = 0;
        h.mat('green').plate(
          [0, 0.03, 0.66],
          [1, 0, 0],
          [0, 1, 0],
          [
            [-0.36, -0.01],
            [0.3, -0.01],
            [0.1, 0.07],
            [-0.34, 0.06],
          ],
          [],
          0.006,
        );
        h.mat('steel').cyl([-0.1, 0.03, 0.55], [-0.14, 0.05, 0.95], 0.022, 7);
      },
    ],
  };
  const panel = (h, w, l, sd, b, fr) => {
    /* w round the hull, l along it. The outside looks up */
    const f = (u, v) =>
      -b * w * w * u * u * 0.9 +
      0.09 * Math.sin(v * 5 + sd) * Math.abs(v) +
      (v > 0.2 ? (v - 0.2) * 0.4 * (sd & 1 ? 1 : -1) : 0);
    sheet(
      h,
      w,
      l,
      Math.max(2, Math.round(w / 0.32)),
      Math.max(2, Math.round(l / 0.32)),
      f,
      sd,
      'white',
      7,
      'green',
      0.004,
    );
    const n = Math.max(1, Math.round(w / 0.34));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5,
        q = hashI(i, sd, 3) * 0.3;
      let p = null;
      for (let j = 0; j <= 3; j++) {
        const v = mix(-0.48 + q * 0.4, 0.42 - q * 0.3, j / 3) + (j === 3 ? 0.12 * hashI(i, sd, 4) : 0),
          a = [u * w, f(u, Math.min(v, 0.5)) - 0.006, v * l];
        if (p)
          h.mat(i & 1 ? 'green' : 'greenD').ext(
            [
              [-0.022, 0],
              [-0.012, 0.032],
              [0.012, 0.032],
              [0.022, 0],
            ],
            p,
            a,
            [0, -1, 0],
            { open: 1 },
          );
        p = a;
      }
    }
    if (fr)
      for (const v of l > 1 ? [-0.22, 0.2] : [0.02]) {
        let p = null;
        for (let i = 0; i <= 3; i++) {
          const u = -0.46 + i * 0.307,
            a = [u * w * 1.06, f(u, v) - 0.03, v * l];
          if (p)
            h.mat('green', 0.85).ext(
              [
                [0, 0],
                [0, 0.09],
                [0.04, 0.092],
              ],
              p,
              a,
              [0, -1, 0],
              { open: 1 },
            );
          p = a;
        }
      }
  };
  /* what each part of the aircraft is made of: kind, weight */
  const MIX = {
    hull: [
      ['sk0', 9],
      ['sk1', 12],
      ['sk2', 13],
      ['sk3', 6],
      ['win', 5],
      ['frm', 7],
      ['str', 7],
      ['bem', 5],
      ['flo', 5],
      ['bla', 9],
      ['duc', 3],
      ['pip', 5],
      ['loo', 8],
      ['uld', 2],
      ['box', 2],
      ['bot', 1],
      ['ram', 1],
      ['lin', 9],
      ['bin', 5],
      ['sea', 6],
      ['bag', 8],
    ],
    wing: [
      ['wpn', 22],
      ['rib', 12],
      ['str', 10],
      ['spa', 6],
      ['pip', 9],
      ['loo', 8],
      ['ram', 4],
      ['flb', 5],
      ['pmp', 3],
      ['sk2', 3],
    ],
    tail: [
      ['wpn', 18],
      ['rib', 10],
      ['str', 8],
      ['spa', 3],
      ['pip', 3],
      ['loo', 4],
      ['ram', 2],
    ],
    eng: [
      ['cow', 12],
      ['bld', 16],
      ['cas', 10],
      ['dsc', 5],
      ['pip', 14],
      ['loo', 8],
      ['pmp', 9],
      ['str', 3],
      ['ram', 3],
    ],
    gear: [
      ['pip', 6],
      ['loo', 5],
      ['lnk', 3],
      ['ram', 4],
      ['brk', 2],
    ],
  };
  const pick = (M) => {
    let r = Math.random() * (M.w ??= M.reduce((a, b) => a + b[1], 0));
    for (const q of M) if ((r -= q[1]) < 0) return q[0];
    return M[0][0];
  };
  Lo.make = () => {
    Lo.U.tLv = { value: Jet.M.skin.map };
    const f = G.level > 1 ? 0.6 : G.level ? 0.4 : 0.22;
    Lo.grp = new THREE.Group();
    Lo.grp.visible = false;
    let nt = 0;
    for (const k in KIND) {
      const [n0, vt, r, sh, fn] = KIND[k],
        n = Math.ceil(n0 * f),
        h = new Hd.Hard();
      fn(h);
      const t = h.tris,
        g0 = h.geo(),
        g = new THREE.InstancedBufferGeometry();
      nt += t;
      g.setIndex(g0.index);
      for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]);
      const A = {};
      for (const a of ['iA', 'iB', 'iC', 'iD', 'iT']) {
        A[a] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
        A[a].setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(a, A[a]);
      }
      g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat(r));
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.castShadow = !!sh;
      m.customDepthMaterial = dep(r);
      m.userData.fz = 1;
      Lo.grp.add(m);
      Lo.k[k] = { m, g, n, vt, r, A, w: 0, c: 0, lo: 1e9, hi: -1, t };
    }
    Lo.tris = nt;
    G.scene.add(Lo.grp);
  };
  Lo.clear = () => {
    for (const k in Lo.k) {
      const K = Lo.k[k];
      K.w = K.c = K.g.instanceCount = 0;
      K.lo = 1e9;
      K.hi = -1;
    }
    Lo.U.uLt.value = 0;
    Q.length = W.length = R.length = 0;
    Lo.n = Lo.live = Lo.end = 0;
    if (Lo.grp) Lo.grp.visible = false;
  };
  /* ---------- throwing ---------- */
  const Q = [] /* thrown a little later, so that one picture never has to bear them all */,
    W = [], /* will strike a wall at a known moment */
    R = []; /* came to rest on a raised support: asked again later */
  let rAt = 0,
    rW = 0,
    LMQ = 600,
    LM = null,
    LMsrc = null;
  const fl = (x, z) => {
    const g = Sh.floor(x, z);
    return g < 0 ? -1.1 : Math.max(g, Sh.pile ? Sh.pile(x, z) : g);
  };
  /* highest landmark face under ceilY at x,z: City.top knows no
     landmarks (they stand as Br pieces, yaw only). Each Br.under ask
     counts against a per-frame budget; bounding-circle and whole-top
     rejects are free. Smashed pieces are skipped inside Br.under, so
     a landmark that has come down stops answering. */
  const lmTop = (x, z, ceilY, skipBelow) => {
    if (Vs.O !== LMsrc) {
      LMsrc = Vs.O;
      LM = LMsrc ? Object.values(LMsrc) : null;
    }
    let best = -Infinity;
    if (!LM) return best;
    for (const o of LM) {
      const dx = x - o.cx,
        dz = z - o.cz,
        rr = o.cr + 1;
      if (dx * dx + dz * dz > rr * rr) continue;
      if (o.y + o.K.hi[1] * o.s <= Math.max(best, skipBelow)) continue;
      if (LMQ <= 0) break;
      LMQ--;
      const ca = o.qw * o.qw - o.qy * o.qy,
        sa = -2 * o.qy * o.qw,
        mx = (ca * (x - o.x) + sa * (z - o.z)) / o.s,
        mz = (-sa * (x - o.x) + ca * (z - o.z)) / o.s,
        my = (ceilY - o.y) / o.s;
      if (Br.under(o, mx, my, mz, 0, my - (GY - o.y) / o.s + 2) >= 0) {
        const lt = o.y + Br.fy * o.s;
        if (lt < ceilY && lt > best) best = lt;
      }
    }
    return best;
  };
  const place = (k, p, v, o, re) => {
    const K = Lo.k[k];
    if (!K) return;
    const s = o.s,
      vt = K.vt * (0.8 + 0.4 * o.sd),
      kk = 9.81 / vt,
      T = Lo.U.uLt.value;
    let i = re;
    if (i === undefined) {
      i = K.w;
      K.w = (K.w + 1) % K.n;
      K.c = Math.min(K.n, K.c + 1);
      Lo.n++;
    }
    /* when does it come down, and does a wall stand in its way? */
    const at = (t, a) => {
      const e = (1 - Math.exp(-kk * t)) / kk;
      a.x = p.x + v.x * e;
      a.y = p.y - vt * t + (v.y + vt) * e;
      a.z = p.z + v.z * e;
      return a;
    };
    let g = GY,
      tl = 20,
      brake = 0,
      a = 0,
      b = 0,
      hit = 0,
      restX = null,
      restZ = 0;
    const P = pT;
    const st = clamp(0.35 + 6 / (4 + Math.hypot(v.x, v.y, v.z)), 0.12, 0.5);
    let w0 = null;
    /* landmark side faces: City.hit knows no landmarks and lmTop
       only answers upward faces, so a piece thrown at a landmark's
       side used to pass through it. Br.at says what piece of a
       landmark stands at a point, with its face normal: a side or
       underside face (|ny| <= 0.7) is a wall, a top face is the
       roof branch's business. Thrown from inside a landmark (its
       own debris) never counts as entering it. */
    const lmSide = (x, y, z) => {
        const r = Br.at(x, y, z);
        return r && Math.abs(r.ny) <= 0.7 ? r : null;
      },
      inLm0 = !!Br.at(p.x, p.y, p.z);
    /* a piece falling onto a landmark roof is inside the piece,
       under its top skin, at the first sample that sees it, and
       that piece's face normal need not point up: without this
       check it would bounce off the roof it was landing on. Same
       segment test as city roofs: crossing the top plane inside
       the footprint is a roof entry, left to the roof branch. */
    let lmRoof = 0;
    const lmFromAbove = (tEnd, P) => {
      /* samples are seconds apart, so the previous sample may
         already be below the top and outside the footprint: walk
         the whole analytic path for where it crosses the top
         plane going down, and ask whether that crossing stands
         over the landmark. Only asked on a landmark-inside sample,
         so the 32-step walk is rare. */
      const ceil = Math.max(p.y, P.y) + 0.5,
        top = lmTop(P.x, P.z, ceil, GY);
      if (!(top > GY)) return false;
      let t0 = -1,
        t1 = -1,
        yPrev = at(0, pV).y;
      for (let e = 1; e <= 32; e++) {
        const t = (tEnd * e) / 32,
          y = at(t, pV).y;
        if (yPrev >= top && y < top) {
          t0 = (tEnd * (e - 1)) / 32;
          t1 = t;
          break;
        }
        yPrev = y;
      }
      if (t1 < 0) return false;
      for (let e = 0; e < 8; e++) {
        const c = (t0 + t1) / 2;
        at(c, pV).y >= top ? (t0 = c) : (t1 = c);
      }
      at(t1, pV);
      return Math.abs(lmTop(pV.x, pV.z, ceil, GY) - top) < 0.01;
    };
    for (let j = 1; j < 60; j++) {
      b = j * st * (1 + j * 0.05);
      at(b, P);
      const f = fl(P.x, P.z);
      if (P.y <= f + 0.02) {
        /* the samples get sparser as it flies (b grows with j), so the
           crossing sample can be metres past a heap or floor edge and g
           was the floor over there, not where it comes down: quarter the
           last interval and take the first sub-crossing's floor */
        let pa = a;
        for (let e = 1; e <= 4; e++) {
          const c = a + ((b - a) * e) / 4;
          at(c, P);
          const fc = fl(P.x, P.z);
          if (P.y <= fc + 0.02) {
            g = fc;
            b = c;
            break;
          }
          pa = c;
        }
        a = pa;
        break;
      }
      if (P.y < GY + 340 && j < 24 && j & 1) {
        const h = City.hit(P.x, P.y, P.z);
        if (h) {
          const top = h.b?.[4] ?? P.y;
          /* entered through the roof or through the wall? The samples
             are seconds apart at speed, so a falling piece can be
             metres inside before a sample sees it: the old test
             (within 2.5 m under the top) called that a wall and
             bounced it off a roof it had already fallen through.
             Judge by the segment: if it crosses the roof plane
             inside this building's footprint, it lands on the roof;
             a segment that crosses the plane outside the footprint
             came through the wall and keeps the wall bounce. */
          const pv = at(a, pU);
          if (P.y < pv.y && pv.y >= top - 0.02) {
            const t = pv.y > P.y ? (pv.y - top) / (pv.y - P.y) : 0,
              cx = pv.x + (P.x - pv.x) * t,
              cz = pv.z + (P.z - pv.z) * t;
            if (City.hit(cx, top - 0.01, cz)?.b === h.b) {
              g = top;
              break;
            }
          }
          if (!w0) w0 = b;
          hit = 1;
          break;
        } else if (!inLm0 && !lmRoof && lmSide(P.x, P.y, P.z)) {
          if (lmFromAbove(b, P)) lmRoof = 1;
          else {
            if (!w0) w0 = b;
            hit = 1;
            break;
          }
        }
      }
      a = b;
    }
    if (hit) {
      /* half way between the last free place and the one inside the wall */
      const t = Math.max(0, a);
      tl = 60;
      if (t < 0.02) {
        /* thrown out where there is a wall already: it drops beside it */
        v.x *= -0.15;
        v.z *= -0.15;
        hit = 0;
        tl = Math.sqrt((2 * Math.max(0.2, p.y - fl(p.x, p.z))) / 9.81) * 1.15;
        g = fl(p.x, p.z);
      } else W.push({ k, i, t: T + t, s, sd: Math.floor(o.sd * 512) / 512, n: (o.n || 0) + 1, vt });
    } else {
      /* the wall/roof samples above run every other sample and stop at
         j=24, seconds apart at speed: a piece can cross a whole roof
         between samples and the ground sample then lands it inside
         the building. One look at what stands over the ground landing
         point catches that: if a roof is there and the throw started
         above it, find where the path crosses that roof plane going
         down and check the crossing is inside the footprint (a path
         that crosses the plane outside it came through the wall and
         keeps its old landing). */
      if (p.y > g + 6 && b > 0.3) {
        at(b, P);
        /* a fast shallow throw can cross a whole roof and land beyond
           it, where the landing point has no roof over it: sample the
           roof along the second half of the path too. The crossing
           check below still has to land inside that footprint, so a
           taller neighbour beside the path cannot claim it. */
        /* City.top knows no landmarks: a piece thrown over one used
           to fall through its roof to the street inside, however
           fast or slow. lmTop asks the landmark faces under the
           throw height, budgeted per frame like grit's roof asks. */
        let top = Math.max(City.top(P.x, P.z), lmTop(P.x, P.z, p.y, g + 2));
        if (Math.hypot(v.x, v.z) > 15)
          /* landmark roofs can be narrow against a fast path: four
             samples for them, the old two for city roofs */
          for (const f of [0.35, 0.5, 0.65, 0.8]) {
            at(b * f, pU);
            top = Math.max(top, lmTop(pU.x, pU.z, p.y, g + 2));
            if (f === 0.5 || f === 0.8) top = Math.max(top, City.top(pU.x, pU.z));
          }
        if (top > g + 2 && top < p.y) {
          let t0 = -1,
            t1 = -1,
            yPrev = at(0, pU).y;
          for (let e = 1; e <= 32; e++) {
            const t = (b * e) / 32,
              y = at(t, pU).y;
            if (yPrev >= top && y < top) {
              t0 = (b * (e - 1)) / 32;
              t1 = t;
            }
            yPrev = y;
          }
          if (t1 > 0) {
            for (let e = 0; e < 8; e++) {
              const c = (t0 + t1) / 2;
              at(c, pU).y >= top ? (t0 = c) : (t1 = c);
            }
            at(t1, pU);
            const h = City.hit(pU.x, top - 0.01, pU.z);
            if (
              (h && Math.abs(h.b[4] - top) < 0.01) ||
              Math.abs(lmTop(pU.x, pU.z, p.y, g + 2) - top) < 0.01
            ) {
              g = top;
              a = t0;
              b = t1;
            }
          }
        }
      }
      /* side entry the wall samples missed (they run every other
         sample and stop at j=24, so a fast piece can be through the
         wall between samples, or past the last sample): it used to
         land on the street inside the building, or pass clean
         through and land beyond -- slow pieces too: at 0.35-15 m/s
         the wall samples are metres apart and a thin building fits
         between them (a long fall at 2-3 m/s sideways travels
         6-20 m under drag, through a 4-8 m building and out). If
         the landing point is inside a building, or the throw moves
         sideways at over 0.35 m/s, walk the path once for the first
         entry. At or under 0.35 m/s the whole sideways travel is
         bounded by v*vt/9.81 <= 3.94 m (vt <= 110.4: kind max 92,
         size factor under 1.2), so a piece starting outside cannot
         cross a 4 m building and land beyond it; landing inside
         still scans at any speed. An entry through a wall (previous
         sample outside, roof plane crossed outside the footprint)
         goes to the same wall-bounce queue the samples use. An
         entry through the roof plane inside the footprint is a
         roof landing the roof branch missed -- it only samples the
         top at the landing point and, over 15 m/s, along the path,
         so a slow piece could cross the roof, exit the side and
         land beyond: land it on that roof instead. Thrown from
         inside, the first sample is already in and nothing
         changes. */
      for (let j = 0; j < 9; j++) {
        const c = (a + b) / 2;
        at(c, P).y > g ? (a = c) : (b = c);
      }
      tl = b;
      if (g <= GY + 3) {
        at(tl, P);
        const hIn = City.hit(P.x, g + 0.5, P.z);
        if ((hIn && hIn.b[4] > g + 2) || Math.hypot(v.x, v.z) > 0.35) {
          let tPrev = 0,
            prevIn = !!City.hit(p.x, p.y, p.z) || inLm0;
          const startIn = prevIn;
          for (let e = 1; e <= 32; e++) {
            const t = (tl * e) / 32;
            at(t, pU);
            const hE = City.hit(pU.x, pU.y, pU.z),
              rLm = hE || inLm0 ? null : Br.at(pU.x, pU.y, pU.z),
              lmE = rLm && Math.abs(rLm.ny) <= 0.7 ? rLm : null;
            if ((hE || lmE) && !prevIn) {
              at(t, pV);
              const yPrev = at(tPrev, pU).y;
              if (hE && yPrev >= hE.b[4] - 0.02 && tPrev >= 0.02) {
                const top = hE.b[4],
                  f = Math.min(1, Math.max(0, (yPrev - top) / Math.max(1e-6, yPrev - pV.y))),
                  cx = pU.x + (pV.x - pU.x) * f,
                  cz = pU.z + (pV.z - pU.z) * f;
                if (City.hit(cx, top - 0.01, cz)?.b === hE.b) {
                  g = top;
                  a = tPrev;
                  b = t;
                  tl = tPrev + (t - tPrev) * f;
                  break;
                }
              }
              if ((hE || !lmFromAbove(t, pV)) && tPrev >= 0.02) {
                let lo = tPrev,
                  hi = t;
                for (let q = 0; q < 6; q++) {
                  const c = (lo + hi) / 2;
                  at(c, pU);
                  City.hit(pU.x, pU.y, pU.z) || (!inLm0 && lmSide(pU.x, pU.y, pU.z)) ? (hi = c) : (lo = c);
                }
                a = lo;
                hit = 1;
                tl = 60;
                W.push({ k, i, t: T + a, s, sd: Math.floor(o.sd * 512) / 512, n: (o.n || 0) + 1, vt });
              }
              break;
            }
            prevIn = !!hE || !!rLm;
            tPrev = t;
          }
          /* landmark corner clip: city footprints get the analytic
             slab test below, landmark pieces have no candidate
             enumeration to intersect, so a short chord through a
             landmark corner can fall between the 32 samples. On
             long paths (sample spacing over ~0.75 m) walk the
             offset phase -- the 32 midpoints -- asking Br.at only:
             a chord longer than half a step is then always seen.
             Br.at is a 128 m grid lookup, empty cells return at
             once; place cap 420 bounds the worst frame. */
          if (!hit && g <= GY + 3 && !startIn && !inLm0) {
            at(tl, pU);
            if (Math.hypot(pU.x - p.x, pU.z - p.z) > 24) {
              let tPrevO = 0,
                prevInO = false;
              for (let e = 0; e < 32 && !hit; e++) {
                const t = (tl * (e + 0.5)) / 32;
                at(t, pU);
                const inO = !!lmSide(pU.x, pU.y, pU.z);
                if (inO && !prevInO && (e === 0 || tPrevO >= 0.02)) {
                  at(t, pV);
                  if (!lmFromAbove(t, pV)) {
                    let lo = tPrevO,
                      hi = t;
                    for (let q = 0; q < 6; q++) {
                      const c = (lo + hi) / 2;
                      at(c, pU);
                      lmSide(pU.x, pU.y, pU.z) ? (hi = c) : (lo = c);
                    }
                    a = lo;
                    hit = 1;
                    tl = 60;
                    W.push({ k, i, t: T + a, s, sd: Math.floor(o.sd * 512) / 512, n: (o.n || 0) + 1, vt });
                  }
                }
                prevInO = inO;
                tPrevO = t;
              }
            }
          }
          /* corner clip the 32 samples can jump: the inside chord
             at a roof corner is shorter than one sample step, both
             neighbouring samples outside, so the piece crossed the
             corner and landed beyond (item 72 grid: 1 in 5040).
             The analytic path is a straight xz segment in
             e=(1-exp(-kk t))/kk, so intersect it exactly with each
             candidate footprint (slab test in building-local u/v).
             Entry below the roof plane is a wall entry for the
             same bounce queue; entry above it that exits below it
             crossed the roof plane inside the footprint and lands
             on that roof. Only when the sample walk found nothing
             and the landing is still street level; normal roof
             landings (g raised) never reach here. Landmark corners
             rely on the Br.at samples plus the offset phase above. */
          if (!hit && g <= GY + 3 && !startIn) {
            const eTl = (1 - Math.exp(-kk * tl)) / kk,
              seen = new Set();
            let best = null;
            for (const f of [0, 0.5, 1]) {
              at(tl * f, pU);
              for (const b of City.near(pU.x, pU.z) || []) {
                if (seen.has(b) || b[12] || b[4] <= g + 2) continue;
                seen.add(b);
                const dx = p.x - b[0],
                  dz = p.z - b[1],
                  u0 = b[9] * dx + b[10] * dz,
                  v0 = -b[10] * dx + b[9] * dz,
                  du = b[9] * v.x + b[10] * v.z,
                  dv = -b[10] * v.x + b[9] * v.z;
                let eIn = 0,
                  eOut = eTl;
                for (const [o0, d0, hw] of [
                  [u0, du, b[13]],
                  [v0, dv, b[14]],
                ]) {
                  if (Math.abs(d0) < 1e-9) {
                    if (Math.abs(o0) >= hw) eIn = Infinity;
                  } else {
                    const e1 = (-hw - o0) / d0,
                      e2 = (hw - o0) / d0;
                    eIn = Math.max(eIn, Math.min(e1, e2));
                    eOut = Math.min(eOut, Math.max(e1, e2));
                  }
                }
                if (!(eIn > 0) || eIn >= eOut || eIn >= eTl) continue;
                const tIn = -Math.log(1 - kk * eIn) / kk,
                  tOut = eOut >= eTl ? tl : -Math.log(1 - kk * eOut) / kk;
                if (tIn < 0.02 || tIn > tl) continue;
                const yIn = at(tIn, pU).y;
                if (yIn < b[4] - 0.02) {
                  if (yIn > b[6] + 0.1 && (!best || tIn < best.t)) best = { t: tIn, roof: 0 };
                } else if (at(tOut, pU).y < b[4]) {
                  let lo = tIn,
                    hi = tOut;
                  for (let q = 0; q < 8; q++) {
                    const c = (lo + hi) / 2;
                    at(c, pU).y > b[4] ? (lo = c) : (hi = c);
                  }
                  if (!best || hi < best.t) best = { t: hi, roof: b[4], tIn, tOut };
                }
              }
            }
            if (best && best.roof) {
              g = best.roof;
              a = best.tIn;
              b = best.tOut;
              tl = best.t;
            } else if (best) {
              a = best.t;
              hit = 1;
              tl = 60;
              W.push({ k, i, t: T + a, s, sd: Math.floor(o.sd * 512) / 512, n: (o.n || 0) + 1, vt });
            }
          }
        }
      }
      if (!hit) {
      /* after landing the shader slides it vl.xz * 0.62/2.6 further (metres
         at speed): if that slide ends on a heap, rest on the heap, not
         buried in it. Sliding off an edge keeps the old g (it floats
         there as before -- lowering g would snap it down at tl). */
      at(tl, P);
      const e2 = Math.exp(-kk * tl),
        gEnd = fl(P.x + v.x * e2 * 0.2385, P.z + v.z * e2 * 0.2385);
      if (gEnd > g) g = gEnd;
      /* the slide after landing runs vl.xz * 0.62/2.6 further: on a roof or
         heap that can carry it off the edge (then it floats at roof height
         over the street) or into a higher heap. Sample the floor ahead and
         brake the slide in the shader (low bits of iD.w) to stop short.
         Flat street landings never sample and never brake. */
      const sdx = v.x * e2 * 0.2385,
        sdz = v.z * e2 * 0.2385;
      if (g > GY + 3 && sdx * sdx + sdz * sdz > 4) {
        const g0 = fl(P.x, P.z);
        for (let e = 1; e <= 8; e++) {
          const f = e / 8,
            gf = fl(P.x + sdx * f, P.z + sdz * f);
          if (gf < g0 - 3 || gf > g + 3) {
            brake = [7, 7, 6, 5, 4, 3, 2, 1][e - 1];
            break;
          }
        }
        if (brake) {
          /* rest at the floor where the braked slide actually stops, not at
             the heap height it no longer reaches (never below landing level) */
          const f = (7 - brake) / 7,
            gf = fl(P.x + sdx * f, P.z + sdz * f);
          if (gf < g && gf >= g0 - 3) g = gf;
        }
      }
      restX = P.x + sdx * (1 - brake / 7);
      restZ = P.z + sdz * (1 - brake / 7);
      }
    }
    const A = K.A,
      wr = (o.w ?? 7) / Math.max(0.6, s);
    A.iA.setXYZW(i, p.x, p.y, p.z, T);
    A.iB.setXYZW(i, v.x, v.y, v.z, s);
    pT.set(rn(), rn(), rn()).normalize();
    A.iC.setXYZW(i, pT.x, pT.y, pT.z, wr * (0.3 + Math.random() * 1.4));
    A.iD.setXYZW(i, g, vt, tl, Math.floor(o.sd * 512) / 512 + brake / 4096);
    if (restX !== null && g > GY + 3) {
      /* raised rest: remember it, so if the roof or heap under it is
         smashed later it can be dropped instead of hovering at the
         old height for good (the flight is analytic in the shader).
         Bounded ring of the most recent 2048 (doubled from 1024 with the recheck rate, cycle unchanged); identity is the exact
         iD.w written here, so a reused slot is never woken. */
      const e = { k, i, sd: o.sd, idw: A.iD.getW(i), x: restX, z: restZ, y: g, t: T + tl, s };
      /* overflow eviction by worth (height minus capped camera
         distance), victim over 25 s old always replaceable --
         same policy as grit's RT ring; identity unchanged */
      const cp = G.cam?.position;
      e.sc = e.y - Math.min(cp ? Math.hypot(e.x - cp.x, e.z - cp.z) : 500, 1000) * 0.05;
      if (R.length < 2048) R.push(e);
      else {
        const v = R[rW % 2048];
        /* victim score refreshed against the camera now, as in
           grit's RT ring: stale near-camera scores must not squat */
        if (cp && v.x !== undefined) v.sc = v.y - Math.min(Math.hypot(v.x - cp.x, v.z - cp.z), 1000) * 0.05;
        if (e.sc >= (v.sc ?? -1e9) || T - v.t > 25 || v.t > 1e17) R[rW % 2048] = e; /* v.t=1e18: spent entry, already re-placed */
      }
      rW++;
    }
    if (re === undefined) A.iT.setXYZW(i, o.u ?? 0.3, o.v ?? 0.9, +o.g || 0, o.burn ?? 0);
    K.lo = Math.min(K.lo, i);
    K.hi = Math.max(K.hi, i);
    Lo.end = Math.max(Lo.end || 0, T + Math.min(tl, 30) + 3);
  };
  const pT = V3(),
    pU = V3(),
    pV = V3();
  /* one piece. p, v: vectors (copied). o: s size, w spin, u,v place in the paint, g grey, burn */
  Lo.put = (k, p, v, o = {}) => {
    Q.push({
      k,
      t: Lo.U.uLt.value,
      x: p.x,
      y: p.y,
      z: p.z,
      a: v.x,
      b: v.y,
      c: v.z,
      o: {
        s: o.s ?? 0.75 + Math.random() * 0.6,
        sd: Math.random(),
        w: o.w,
        u: o.u,
        v: o.v,
        g: o.g,
        burn: o.burn ?? (Math.random() < 0.18 ? Math.random() * 0.75 : 0),
      },
    });
    if (Q.length > 9000) Q.splice(0, 2000);
  };
  /* n pieces of what this part is made of. r: how far round p they start, sp: how fast they part, dir: which way most of them go */
  Lo.mix = (set, p, v, n, sp, o = {}) => {
    if (!Lo.grp) return;
    const M = MIX[set] || MIX.hull,
      r = o.r ?? 1.5;
    for (let i = 0; i < n; i++) {
      pT.set(rn(), rn(), rn()).normalize();
      const e = Math.pow(Math.random(), 0.6),
        q = sp * (0.35 + Math.pow(Math.random(), 1.8) * 1.7),
        k = pick(M),
        d = 0.72 + Math.random() * 0.34;
      pU.set(p.x + pT.x * r * e, Math.max(p.y + pT.y * r * e, 0.3), p.z + pT.z * r * e);
      pV.set(v.x * d + pT.x * q, v.y * d + pT.y * q + sp * 0.15, v.z * d + pT.z * q);
      if (o.dir) pV.addScaledVector(o.dir, q * 0.7);
      Lo.put(k, pU, pV, {
        u: o.u !== undefined ? o.u + rn() * 0.03 : Math.random() * 0.9 + 0.05,
        v: o.v !== undefined ? o.v + rn() * 0.08 : Math.random(),
        g: k === 'bag' ? 2 : set !== 'hull' ? 1 : 0,
        s: o.s ? o.s * (0.75 + Math.random() * 0.6) : undefined,
        burn: o.burn,
      });
    }
  };
  /* a plate of frag.js that has flown or struck for long enough: it goes to pieces where it is */
  const m4 = new THREE.Matrix4();
  Lo.crumble = (P, sp = 4) => {
    const b = P.b,
      set = b.hull ? 'hull' : b.k[0] === 'e' ? 'eng' : b.k[0] === 'w' ? 'wing' : 'tail',
      n = clamp(Math.round(P.A * 1.5 + P.r * 1.6), 3, 15);
    let u, v;
    if (b.hull) {
      const q = Dm.loc('hull', P.c.x, P.c.y, P.c.z);
      u = q.mx / 70.3;
      v = 1 - q.my / 3.3 / TAU;
    }
    Lo.mix(set, P.p, P.v, n, sp + P.w.length() * P.r * 0.35, { r: P.r * 0.75, u, v });
    Gt.burst('skin', P.p, P.v, 16 + P.A * 6, sp + 2, { r: P.r });
    P.gone = 1;
    P.z = 9;
    m4.makeScale(0, 0, 0);
    m4.elements[13] = -999;
    b.fg.U[P.i].copy(m4);
  };
  /* a leg of the gear breaks up: wheels go their own way, then brakes, struts, links, rams and pipes */
  Lo.gear = (b, p, v, n) => {
    if (!b.on) return;
    b.on = false;
    b.g.visible = false;
    Wr.lose(b);
    const nw = b.gear ? 4 : 2,
      q = V3(),
      w = V3(),
      out = (l, k, sp, o) => {
        q.copy(l).sub(b.c).applyQuaternion(b.q);
        w.copy(b.w)
          .cross(q)
          .add(b.v)
          .multiplyScalar(0.8 + Math.random() * 0.2);
        w.x += rn() * sp * 2;
        w.y += (Math.random() - 0.15) * sp;
        w.z += rn() * sp * 2;
        if (n) w.addScaledVector(n, sp * Math.random());
        q.add(b.p);
        q.y = Math.max(q.y, GY + 0.4);
        Lo.put(k, q, w, o);
      },
      L = V3(),
      T = Gr.LEG[b.gear].T;
    for (let i = 0; i < nw; i++)
      out(
        L.set(T[0] + (i & 1 ? 0.55 : -0.55), -4.75, T[2] + (i < 2 ? -0.7 : 0.7) * (b.gear ? 1 : 0)),
        Math.random() < 0.75 ? 'whl' : 'tyr',
        11,
        { s: 1, w: 16, burn: 0 },
      );
    for (let i = 0; i < nw; i++) out(L.set(T[0] + rn(), -4.65, T[2] + rn()), 'brk', 9, { s: 1, w: 9, burn: 0 });
    for (let i = 0; i < 2; i++) out(L.set(T[0], -2.85 - i, T[2]), 'stt', 6, { s: 0.9 + 0.3 * i, w: 5, burn: 0 });
    for (let i = 0; i < 2; i++) out(L.set(T[0], -4.05, T[2] + 0.3), 'lnk', 8, { s: 1, w: 9, burn: 0 });
    for (let i = 0; i < 3; i++)
      out(L.set(T[0] + rn(), -3 - i * 0.4, T[2] + rn()), 'ram', 8, { s: 1 + Math.random() * 0.5, w: 8, burn: 0 });
    Lo.mix('gear', p, v, 12, 9, { r: 1.2 });
  };
  /* what waits to be thrown, until the clock says `end` (3 ms after the step began): those near the camera first, the rest in the next pictures.
     Nobody waits for ever: after 0.4 s a piece goes to the front. 8 are served in any case, or a slow computer would never be through */
  let ord = new Int32Array(1024),
    bkt = new Uint8Array(1024);
  const cnt = new Int32Array(42);
  const serve = (T, end) => {
    const n = Q.length,
      c = G.cam.position;
    if (ord.length < n) {
      ord = new Int32Array(n * 2);
      bkt = new Uint8Array(n * 2);
    }
    cnt.fill(0);
    for (let i = 0; i < n; i++) {
      const q = Q[i],
        d = (q.x - c.x) ** 2 + (q.y - c.y) ** 2 + (q.z - c.z) ** 2,
        b = T - q.t > 0.4 ? 0 : d < 1e10 ? 1 + ((Math.log2(d + 1) * 1.17) | 0) : 40;
      bkt[i] = b;
      cnt[b + 1]++;
    }
    for (let b = 1; b < 42; b++) cnt[b] += cnt[b - 1];
    for (let i = 0; i < n; i++) ord[cnt[bkt[i]]++] = i;
    let m = 0;
    while (m < n && m < 600) {
      const q = Q[ord[m]];
      Q[ord[m++]] = null;
      pU.set(q.x, q.y, q.z);
      pV.set(q.a, q.b, q.c);
      place(q.k, pU, pV, q.o);
      if (m >= 8 && performance.now() > end) break;
    }
    let w = 0;
    for (let i = 0; i < Q.length; i++) if (Q[i]) Q[w++] = Q[i];
    Q.length = w;
  };
  Lo.step = (dt) => {
    if (!Lo.grp) return;
    LMQ = 600;
    const T = (Lo.U.uLt.value += dt);
    const t0 = performance.now();
    /* those that reach a wall now bounce off it */
    for (let j = W.length - 1; j >= 0; j--) {
      const w = W[j];
      if (T < w.t) continue;
      W[j] = W[W.length - 1];
      W.pop();
      const K = Lo.k[w.k],
        A = K.A;
      if (Math.abs(A.iD.getW(w.i) - w.sd) > 1e-6) continue;
      const kk = 9.81 / w.vt,
        t = T - A.iA.getW(w.i),
        e = Math.exp(-kk * t),
        f = (1 - e) / kk;
      pU.set(
        A.iA.getX(w.i) + A.iB.getX(w.i) * f,
        A.iA.getY(w.i) - w.vt * t + (A.iB.getY(w.i) + w.vt) * f,
        A.iA.getZ(w.i) + A.iB.getZ(w.i) * f,
      );
      pV.set(
        A.iB.getX(w.i) * e * -0.22 + rn() * 2,
        Math.min(0, -w.vt + (A.iB.getY(w.i) + w.vt) * e) * 0.6,
        A.iB.getZ(w.i) * e * -0.22 + rn() * 2,
      );
      if (w.n > 2) pV.x = pV.z = 0;
      place(w.k, pU, pV, { s: w.s, sd: w.sd, n: w.n }, w.i);
    }
    /* raised rests whose support has since been smashed: drop them.
       A few dozen checks a frame round the ring (2048 at 96 a frame
       is a full cycle in about a third of a second at 60 fps); each
       check is a floor/top query plus landmark asks inside their
       bounding circles only. Re-placing from rest with no speed
       lands it on whatever is under it now -- lower roof, heap or
       street -- through the same landing rules as a fresh throw. */
    if (R.length) {
      const checks = Math.min(96, R.length);
      for (let c = 0; c < checks; c++) {
        const e = R[rAt % R.length];
        rAt++;
        if (T < e.t + 0.05) continue;
        const K = Lo.k[e.k];
        if (!K || Math.abs(K.A.iD.getW(e.i) - e.idw) > 1e-9) continue;
        let sup = Math.max(fl(e.x, e.z), City.top(e.x, e.z));
        const lt = lmTop(e.x, e.z, e.y + 0.5, e.y - 1.2);
        if (lt > sup) sup = lt;
        if (sup >= e.y - 1.2) continue;
        e.t = 1e18;
        pU.set(e.x, e.y, e.z);
        pV.set(0, 0, 0);
        place(e.k, pU, pV, { s: e.s, sd: e.sd }, e.i);
      }
    }
    if (Q.length) serve(T, t0 + 3);
    let any = 0;
    for (const k in Lo.k) {
      const K = Lo.k[k];
      any += K.c;
      if (K.hi < 0) continue;
      K.g.instanceCount = K.c;
      K.m.visible = K.c > 0;
      for (const a in K.A) {
        const B = K.A[a];
        B.addUpdateRange(K.lo * 4, (K.hi - K.lo + 1) * 4);
        B.needsUpdate = true;
      }
      K.lo = 1e9;
      K.hi = -1;
    }
    Lo.grp.visible = any > 0;
    Lo.live = any;
  };
  void lp;
}
