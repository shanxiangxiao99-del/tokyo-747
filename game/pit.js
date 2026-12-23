/* The shell of the flight deck: windows and their frames, lining, seats, control wheels, the light, and everything that moves in it.
   Metres, the captain's eyes at the origin, the centre line of the aircraft at x = .53. The panels are in panel.js, aisle.js and over.js,
   their parts in kit.js, the pictures on the screens in efis.js. */
const Pit = {};
{
  const X = 0.53;
  const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  /* the glass of a screen: its picture, a trace of glow, and the side windows mirrored in it */
  const glass = (tex) => {
    const m = new THREE.MeshStandardMaterial({
      color: '#020203',
      roughness: 0.12,
      metalness: 0,
      emissive: '#fff',
      emissiveMap: tex,
      envMapIntensity: 0.12,
    });
    m.onBeforeCompile = (s) => {
      s.uniforms.uEy = Dk.E ? Dk.E.uEy : { value: V3() };
      s.uniforms.uAc = G.u.uAmb;
      s.uniforms.uZ = G.u.uZ;
      s.fragmentShader =
        'uniform vec3 uEy,uAc;uniform int uZ;\n' +
        Kt.NZ +
        s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `{vec2 gu=vEmissiveMapUv;float ok=step(0.,gu.x)*step(gu.x,1.)*step(0.,gu.y)*step(gu.y,1.);vec2 gc=clamp(gu,.01,.99);
 totalEmissiveRadiance*=texture2D(emissiveMap,gu,-.4).rgb*ok+(textureLod(emissiveMap,gc,2.6).rgb+textureLod(emissiveMap,gc,4.4).rgb)*.05;
 vec3 nR=normalize(uVR*normal),vd=normalize(vRl-uEy),r=reflect(vd,nR);float F=.018+.6*pow(1.-max(dot(-vd,nR),0.),5.),sm=kn(vRl*vec3(43.,31.,43.))*kn(vRl*vec3(170.,120.,170.)+4.);vec3 rc=vec3(0.);
 for(int i=uZ;i<8;i++){vec3 w=uWn[i].xyz,d=uWc[i]-vRl;float q=dot(r,w),t=dot(d,w)/(abs(q)<.02?.02:q);if(t>.05){vec3 h=r*t-d;float a=sqrt(uWn[i].w);rc+=uAc*smoothstep(1.15,.85,max(abs(h.y)/(a*.36),length(h.xz)/(a*.8)));}}
 /* behind the crew: a light ceiling, a door, two dark seats */
 {float t=(1.3-vRl.z)/max(r.z,.05);vec3 h=vRl+r*t;float sx=min(abs(h.x),abs(h.x-1.06)),c=mix(.16,.62,smoothstep(-.7,.5,h.y));c=mix(c,.95,(1.-smoothstep(.3,.36,abs(h.x-.53)))*.5);c*=1.-.75*(1.-smoothstep(.2,.32,sx))*(1.-smoothstep(-.05,.18,h.y));rc+=uAc*c*.42;}
 totalEmissiveRadiance+=(rc*F*(.75+1.6*sm)+uAc*(.0016+.016*sm*sm))*.32;}`,
        );
    };
    m.customProgramCacheKey = () => 'scr';
    return m;
  };
  Pit.make = () => {
    const sc = (Pit.scene = new THREE.Scene()),
      R = (Pit.root = new THREE.Group());
    sc.add(R);
    Kt.open();
    Pd.live0();
    const { at, ink } = Kt,
      I = Kt.I,
      FR = ink('#665b50', 0.6, 0, 0.5) /* window frames */,
      G1 = ink('#a89e90', 0.82, 0, 0.7) /* lining */,
      G2 = ink('#6a5f54', 0.7, 0, 0.5),
      RU = ink('#0d0e0f', 0.5),
      KN = ink('#232426', 0.5),
      YK = I.yk,
      LE = ink('#40362d', 0.55, 0, 0.8);
    const quad = (p, k) => {
      const g = new THREE.BufferGeometry(),
        n = 7,
        P = [],
        J = [];
      /* bent a little finer than its four corners, so that shade can lie on it */
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++)
          for (let q = 0; q < 3; q++) P.push(mix(mix(p[0][q], p[1][q], i / n), mix(p[3][q], p[2][q], i / n), j / n));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = j * (n + 1) + i;
          J.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
        }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(J);
      g.computeVertexNormals();
      /* the side that faces the crew is the right one */
      const N = g.attributes.normal,
        c = V3(X, -0.2, 0.1),
        v = V3(P[0], P[1], P[2]).lerp(V3(P[P.length - 3], P[P.length - 2], P[P.length - 1]), 0.5);
      if (c.sub(v).dot(V3(N.getX(0), N.getY(0), N.getZ(0))) < 0) {
        for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
        for (let i = 0; i < J.length; i += 3) [J[i + 1], J[i + 2]] = [J[i + 2], J[i + 1]];
        g.setIndex(J);
      }
      Kt.put(g, k);
    };
    /* one window: a solid frame with a rounded opening */
    Pit.pn = [];
    Pit.scr = [];
    Pit.jn = [];
    const pane = (P, bd, mt, ex = 0.05) => {
      Pit.pn.push(P);
      const p = P.map((a) => V3(...a)),
        ux = p[1].clone().sub(p[0]).normalize(),
        n = ux.clone().cross(p[3].clone().sub(p[0])).normalize(),
        uy = n.clone().cross(ux),
        q = p.map((a) => {
          const d = a.clone().sub(p[0]);
          return new THREE.Vector2(d.dot(ux), d.dot(uy));
        });
      const off = (d) =>
        q.map((_, i) => {
          const a = q[(i + 3) % 4],
            b = q[i],
            e = q[(i + 1) % 4],
            u = b.clone().sub(a).normalize(),
            v = e.clone().sub(b).normalize(),
            nu = new THREE.Vector2(-u.y, u.x),
            nv = new THREE.Vector2(-v.y, v.x),
            k = 1 / (1 + nu.dot(nv));
          return b.clone().add(nu.add(nv).multiplyScalar(d * k));
        });
      const O = off(-ex),
        I = off(bd),
        s = new THREE.Shape(O),
        h = new THREE.Path(),
        r = 0.085;
      for (let i = 0; i < 4; i++) {
        const a = I[(i + 3) % 4],
          b = I[i],
          e = I[(i + 1) % 4],
          s1 = b.clone().add(a.clone().sub(b).setLength(r)),
          s2 = b.clone().add(e.clone().sub(b).setLength(r));
        i ? h.lineTo(s1.x, s1.y) : h.moveTo(s1.x, s1.y);
        h.quadraticCurveTo(b.x, b.y, s2.x, s2.y);
      }
      h.closePath();
      s.holes.push(h);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.045,
        bevelEnabled: !0,
        bevelSize: 0.012,
        bevelThickness: 0.016,
        bevelSegments: 5,
        curveSegments: 14,
      });
      const B4 = new THREE.Matrix4().makeBasis(ux, uy, n).setPosition(p[0]);
      Kt.put(Kt.soft(g), mt, B4);
      /* the rubber lip the glass sits in, and the screws that hold the frame */
      const H = h.getPoints(14),
        q3 = [];
      for (const a of H)
        if (!q3.length || q3.at(-1).distanceTo(V3(a.x, a.y, 0.05)) > 0.012) q3.push(V3(a.x, a.y, 0.05));
      if (q3[0].distanceTo(q3.at(-1)) < 0.02) q3.pop();
      const lip = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q3, !0, 'catmullrom', 0.3), 110, 0.0085, 6, !0);
      Kt.put(lip, RU, B4);
      const cn = q3.reduce((a, b) => a.add(b), V3()).divideScalar(q3.length);
      let run = 0.05;
      for (let i = 0; i < q3.length; i++) {
        const a = q3[i],
          b = q3[(i + 1) % q3.length],
          l = a.distanceTo(b),
          d = b.clone().sub(a).normalize(),
          o = V3(d.y, -d.x, 0);
        if (o.dot(a.clone().sub(cn)) < 0) o.negate();
        while (run < l) {
          Pit.scr.push(a.clone().addScaledVector(d, run).addScaledVector(o, 0.027).setZ(0.0625).applyMatrix4(B4), n);
          run += 0.085;
        }
        run -= l;
      }
    };
    const bar3 = (a, b, t, mt) => {
      const A = V3(...a),
        B = V3(...b);
      Kt.put(
        Dk.rb(t, A.distanceTo(B), t, t * 0.3, 3),
        mt,
        new THREE.Matrix4().compose(
          A.clone().add(B).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()),
          V3(1, 1, 1),
        ),
      );
    };
    const mir = (P, s) => {
      const q = P.map((a) => [X + s * a[0], a[1], a[2]]);
      return s > 0 ? q : [q[1], q[0], q[3], q[2]];
    };
    const a = [0, -0.2, -1.47],
      b = [1.12, -0.2, -1.13],
      /* the corners are chosen so that every pane is flat and the frames meet along the posts */
      c = [1.0601, 0.4, -0.7731],
      d = [0, 0.4, -1.0949],
      e = [1.48, -0.19, -0.3],
      f = [1.29, 0.41, -0.24],
      g0 = [1.58, -0.18, 0.62],
      h0 = [1.3821, 0.41, 0.58];
    Pit.wc = { c, f, h: h0 };
    for (const s of [-1, 1]) {
      pane(mir([a, b, c, d], s), 0.034, FR);
      pane(mir([b, e, f, c], s), 0.04, FR);
      pane(mir([e, g0, h0, f], s), 0.045, FR);
      const M = (p) => [X + s * p[0], p[1], p[2]],
        U = (p) => [X + s * p[0], p[1] + 0.016, p[2]],
        up = [
          [0.0, 0.6, -0.98],
          [0.5, 0.62, -0.72],
          [0.62, 0.66, -0.2],
          [0.62, 0.68, 0.7],
        ];
      quad([M(d), M(c), M(up[1]), M(up[0])], G1);
      quad([M(c), M(f), M(up[2]), M(up[1])], G1);
      quad([M(f), M(h0), M(up[3]), M(up[2])], G1);
      quad([M(up[0]), M(up[1]), M(up[2]), M(up[3])], G1);
      const lo = (p, k = 1.03, y = 1.22) => [p[0] * k, p[1] - y, p[2]];
      quad([M(b), M(e), M(lo(e)), M(lo(b))], G2);
      quad([M(e), M(g0), M(lo(g0)), M(lo(e))], G2);
      Kt.put(Dk.rb(0.12, 0.09, 0.85, 0.03, 4), LE, at(X + s * 1.44, -0.3, 0.12));
      /* behind the last window: the side lining runs on to the back wall, and closes against the ceiling and the floor */ const E = 1.34,
        gb = [1.6, -0.17, E],
        hb = [1.4, 0.42, E],
        ub = [0.62, 0.72, E],
        lb = [1.64, -1.42, E];
      quad([M(g0), M(gb), M(hb), M(h0)], G1);
      quad([M(h0), M(hb), M(ub), M(up[3])], G1);
      quad([M(g0), M(gb), M(lb), M(lo(g0))], G2);
      quad([M([0.0, 0.72, E]), M(ub), M(up[3]), M([0.0, 0.7, 0.7])], G1);
      /* the seams between the panes and the lining are covered by a strip */ bar3(M(g0), M(h0), 0.06, FR);
      bar3(U(h0), U(f), 0.034, FR);
      bar3(U(f), U(c), 0.034, FR);
      bar3(U(c), U(d), 0.034, FR);
      /* a cover strip on each post, over the line where two frames meet */
      for (const [i, j, u, v] of [
        [0, 1, b, c],
        [1, 2, e, f],
      ]) {
        const [n1, n2] = [i, j].map((k) => {
            const P = Pit.pn[Pit.pn.length - 3 + k].map((t) => V3(...t));
            return P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize();
          }),
          A = V3(...M(u)),
          y = V3(...M(v)).sub(A),
          l = y.length(),
          z = n1.clone().add(n2).normalize(),
          m = A.addScaledVector(y, 0.5).addScaledVector(z, 0.0612 / z.dot(n1)),
          x = y.normalize().clone().cross(z).normalize(),
          T = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(m);
        Pit.jn.push([T.clone().invert(), l]);
        Kt.put(Dk.rb(0.05, l + 0.09, 0.016, 0.0065, 4), FR, T);
        for (let k = -3; k <= 3; k++)
          Kt.turn(
            T.clone().multiply(at(0, (k / 3) * (l / 2 - 0.03), 0.0078)),
            [
              [0.0046, -0.001],
              [0.0044, 0.0009],
              [0.0036, 0.0014],
              [0, 0.0014],
            ],
            9,
            ink('#5d574d', 0.42, 0.6),
          );
      }
      bar3(M(b), M(e), 0.05, G2);
      bar3(M(e), M(g0), 0.05, G2);
      bar3(M(a), M(b), 0.045, I.lt);
      quad([M(b), M(lo(b)), [X + s * 1.75, -1.45, -1.7], [X + s * 1.75, -0.42, -1.7]], I.gap);
    }
    {
      /* the screws that hold the window frames */
      const q = new THREE.Quaternion(),
        k = ink('#5d574d', 0.42, 0.6);
      for (let i = 0; i < Pit.scr.length; i += 2) {
        /* none under the strips on the posts */
        if (
          Pit.jn.some(([T, l]) => {
            const p = Pit.scr[i].clone().applyMatrix4(T);
            return Math.abs(p.x) < 0.03 && Math.abs(p.y) < l / 2 + 0.05 && Math.abs(p.z) < 0.05;
          })
        )
          continue;
        const M = new THREE.Matrix4().compose(
          Pit.scr[i],
          q.setFromUnitVectors(V3(0, 0, 1), Pit.scr[i + 1]),
          V3(1, 1, 1),
        );
        Kt.turn(
          M,
          [
            [0.0046, -0.001],
            [0.0044, 0.0009],
            [0.0036, 0.0014],
            [0, 0.0014],
          ],
          9,
          k,
        );
      }
    }
    quad(
      [
        [X - 0.7, 0.66, -1.0],
        [X + 0.7, 0.66, -1.0],
        [X + 0.7, 0.74, 1.3],
        [X - 0.7, 0.74, 1.3],
      ],
      G1,
    );
    quad(
      [
        [X - 1.75, -1.42, 1.33],
        [X + 1.75, -1.42, 1.33],
        [X + 1.75, 0.85, 1.33],
        [X - 1.75, 0.85, 1.33],
      ],
      G2,
    );
    Kt.quad(at(X, -1.35, -0.1, -Math.PI / 2), -1.7, -1.5, 1.7, 1.5, 0, ink('#1b1d21', 0.97, 0, 1), null, 0.12);
    /* what stands behind the main panel */
    Kt.quad(at(X, -1.05, -0.985), -1.3, -0.34, 1.3, 0.42, 0, I.gap, null, 0.1);
    /* the pictures on the screens */
    const tx = (c) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const TX = { p: tx(Pit.pfd), n: tx(Pit.nd), e: tx(Pit.eic), l: tx(Pit.low) };
    Pit.tex = Object.entries(TX);
    /* the engine page and the page under it take turns */
    Pit.tx = {
      p: TX.p,
      n: TX.n,
      e: {
        set needsUpdate(v) {
          if (Pit.eL < 2) (Pit.eL ? TX.l : TX.e).needsUpdate = v;
        },
      },
    };
    Pit.lit = [];
    Pit.off = [];
    Pd.main(R);
    Pd.screens(R, (k) => {
      const m = glass(TX[k]);
      Pit.lit.push(m);
      return m;
    });
    Pd.glare(R);
    Pd.aux(R);
    Pd.stand(R);
    Pd.over(R);
    Pd.phone(R);
    const bone = (o, f) => {
      const b = Kt.b;
      Kt.b = Kt.bone(o);
      f();
      Kt.b = b;
    };
    /* ---------- control columns ---------- */
    const cl = new Kt.Pic(80, 146, 4.4);
    Kt.clip(cl, (g) => {
      cl.flood('#ece4c4', 0.5, 0.5);
      const w = Kt.word,
        C = '#24221d';
      g.fillStyle = '#d8cfac';
      g.fillRect(0, 0, 80, 9);
      w(g, 'BOEING 747-400', 40, 5, 3, { c: C, w: 15 });
      let y = 14;
      for (const [t, L] of [
        [
          'BEFORE TAKEOFF',
          [
            ['FLIGHT CONTROLS', 'CHECKED'],
            ['FLAPS', '20  GREEN'],
            ['STAB TRIM', 'SET'],
          ],
        ],
        [
          'AFTER TAKEOFF',
          [
            ['LANDING GEAR', 'UP'],
            ['FLAPS', 'UP'],
            ['ALTIMETERS', 'SET'],
          ],
        ],
        [
          'DESCENT',
          [
            ['RECALL', 'CHECKED'],
            ['AUTOBRAKE', 'SET'],
            ['LANDING DATA', 'VREF'],
          ],
        ],
        ['APPROACH', [['ALTIMETERS', 'SET']]],
        [
          'LANDING',
          [
            ['SPEEDBRAKE', 'ARMED'],
            ['LANDING GEAR', 'DOWN'],
            ['FLAPS', '30  GREEN'],
          ],
        ],
      ]) {
        g.fillStyle = 'rgba(0,0,0,.08)';
        g.fillRect(2, y - 2.6, 76, 5.4);
        w(g, t, 40, y, 3.1, { c: C, w: 17 });
        y += 6.6;
        for (const [a, b] of L) {
          w(g, a, 4, y, 2.3, { c: C, a: 'l', w: 12, k: 0.84 });
          w(g, b, 76, y, 2.3, { c: C, a: 'r', w: 14, k: 0.84 });
          g.fillStyle = '#6c675a';
          const x0 = 6 + Kt.wide(a) * 0.0193,
            x1 = 74 - Kt.wide(b) * 0.0193;
          for (let x = x0; x < x1; x += 1.4) g.fillRect(x, y + 0.8, 0.35, 0.35);
          y += 5;
        }
        y += 3.4;
      }
    });
    Pit.yoke = [];
    for (const x of [0, X * 2]) {
      const g = new THREE.Group();
      g.position.set(x, -1.25, -0.6);
      R.add(g);
      const h = new THREE.Group();
      h.position.set(0, 0.65, 0.035);
      g.add(h);
      for (let i = 0; i < 5; i++)
        Kt.put(
          new THREE.TorusGeometry(0.105 - i * 0.0135, 0.0105, 8, 34).rotateX(Math.PI / 2),
          KN,
          at(x, -1.338 + i * 0.0145, -0.6),
        );
      bone(g, () => {
        Kt.put(new THREE.CylinderGeometry(0.031, 0.0375, 0.62, 28, 1), YK, at(0, 0.31, 0));
        Kt.put(new THREE.CylinderGeometry(0.0365, 0.0365, 0.045, 28), KN, at(0, 0.3, 0));
        Kt.put(Dk.rb(0.07, 0.09, 0.075, 0.02, 5), YK, at(0, 0.61, 0.004));
        Kt.turn(
          at(0, 0.635, 0.036),
          [
            [0.03, 0],
            [0.03, 0.006],
            [0.026, 0.009],
          ],
          28,
          I.dm,
        );
      });
      bone(h, () => {
        Kt.put(Dk.rb(0.15, 0.078, 0.05, 0.022, 6), YK);
        /* the clip with the checklist, a hinge on top */
        Kt.put(Dk.rb(0.092, 0.166, 0.018, 0.006, 4), ink('#33251d', 0.45, 0, 0.2), at(0, 0.052, 0.019));
        Kt.quad(at(0, 0.054, 0.0286, -0.012), -0.04, -0.073, 0.04, 0.073, 0, { ...I.pap, c: [1, 1, 1] }, cl.uv(), 0.03);
        Kt.put(Dk.rb(0.09, 0.017, 0.013, 0.004, 3), ink('#5a4a3b', 0.42, 0.3), at(0, 0.128, 0.032));
        for (const s of [-1, 1])
          Kt.turn(
            at(s * 0.036, 0.128, 0.0382),
            [
              [0.0034, 0],
              [0.003, 0.001],
              [0, 0.0012],
            ],
            12,
            I.ch,
          );
        Kt.put(Dk.rb(0.006, 0.146, 0.012, 0.002, 1), I.ch, at(0.0445, 0.054, 0.03));
        Kt.turn(
          at(0, -0.024, 0.025),
          [
            [0.019, 0],
            [0.019, 0.004],
            [0.017, 0.0056],
            [0, 0.0056],
          ],
          28,
          ink('#3a2a22', 0.35),
        );
        const lg =
          Pit.lgo ||
          (Pit.lgo = (() => {
            const p = new Kt.Pic(34, 34, 5);
            Kt.clip(p, (g) => {
              g.fillStyle = '#2a1c16';
              g.fillRect(-1, -1, 36, 36);
              g.strokeStyle = '#c9c2b2';
              g.lineWidth = 0.7;
              g.beginPath();
              g.arc(17, 17, 14.6, 0, TAU);
              g.stroke();
              Kt.word(g, '747', 17, 15.4, 8.6, { c: '#e8e2d2', w: 17 });
              Kt.word(g, 'BOEING', 17, 23, 3, { c: '#e8e2d2', w: 13 });
            });
            return p;
          })());
        Kt.disc(at(0, -0.024, 0.025), 0.0168, 0.0058, { ...I.dial, r: 0.35, e: 0 }, lg.uv(), 28);
        for (const s of [-1, 1]) {
          const cu = new THREE.CatmullRomCurve3(
            [
              [0.05, -0.005, 0],
              [0.1, -0.03, 0.004],
              [0.145, -0.018, 0.01],
              [0.166, 0.03, 0.016],
              [0.17, 0.085, 0.018],
              [0.156, 0.14, 0.014],
              [0.135, 0.165, 0.008],
            ].map((p) => V3(s * p[0], p[1], p[2])),
          );
          Kt.put(new THREE.TubeGeometry(cu, 48, 0.0162, 16), YK);
          const e = cu.getPoint(1);
          /* the horn: trim switches on its face, the red button that takes the autopilot out at the side */
          Kt.put(Dk.rb(0.042, 0.054, 0.038, 0.014, 6), YK, at(e.x, e.y + 0.004, e.z, 0, 0, s * 0.35));
          const T = at(e.x - s * 0.001, e.y + 0.009, e.z + 0.0185);
          Kt.plate(T, -0.0125, -0.0155, 0.0125, 0.0155, 0, 0.0016, I.dm);
          for (const q of [-1, 1]) {
            Kt.put(Dk.rb(0.009, 0.0235, 0.0075, 0.0022, 3), I.bk, T.clone().multiply(at(q * 0.0056, 0, 0.0042)));
            for (let i = -2; i < 3; i++)
              Kt.quad(
                T,
                q * 0.0056 - 0.0036,
                i * 0.004 - 0.0003,
                q * 0.0056 + 0.0036,
                i * 0.004 + 0.0003,
                0.0081,
                I.st,
              );
          }
          Kt.turn(
            at(e.x + s * 0.0205, e.y + 0.012, e.z + 0.002, 0, (s * Math.PI) / 2, 0),
            [
              [0.0066, 0],
              [0.0066, 0.003],
              [0.0052, 0.005],
              [0, 0.0054],
            ],
            16,
            I.red,
          );
          /* the talk switch on the back, a seam round the grip */
          Kt.put(Dk.rb(0.0115, 0.02, 0.012, 0.004, 3), I.bk, at(s * 0.166, 0.118, -0.0002));
          for (const u of [0.52, 0.83]) {
            const p = cu.getPoint(u),
              t = cu.getTangent(u);
            Kt.put(
              new THREE.TorusGeometry(0.0162, 0.0008, 6, 24),
              I.bk,
              new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), t), V3(1, 1, 1)),
            );
          }
        }
      });
      Pit.yoke.push([g, h]);
    }
    /* ---------- seats ---------- */
    const wool = (() => {
      const c = cv(256, 256),
        g = c.getContext('2d'),
        RN = RNG(4);
      g.fillStyle = '#9a9a9a';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const v = (118 + RN() * 92) | 0,
          x = RN() * 256,
          y = RN() * 256,
          a = RN() * 6.3;
        g.strokeStyle = `rgba(${v},${v},${v},.42)`;
        g.lineWidth = 1 + RN() * 1.4;
        g.beginPath();
        g.arc(x, y, 1.2 + RN() * 2.6, a, a + 3.6);
        g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    })();
    const wl = new Dk.Gb();
    for (const x of [-0.02, X * 2 + 0.02]) {
      const M = (a, b, c, rx) => at(a, b, c, rx);
      wl.add(Dk.rb(0.52, 0.13, 0.52, 0.055, 7), '#fff', M(x, -0.932, 0.05, 0.03));
      wl.add(Dk.rb(0.48, 0.78, 0.12, 0.055, 7), '#fff', M(x, -0.47, 0.29, -0.14));
      for (const s of [-1, 1]) wl.add(Dk.rb(0.07, 0.7, 0.15, 0.03, 7), '#fff', M(x + s * 0.235, -0.48, 0.275, -0.14));
      Kt.put(Dk.rb(0.54, 0.86, 0.05, 0.022, 5), ink('#6e6452', 0.6, 0, 0.5), M(x, -0.46, 0.362, -0.14));
      const hr = new THREE.Group();
      hr.position.set(x, 0.03, 0.31);
      hr.rotation.x = -0.14;
      R.add(hr);
      Pit.off.push(hr);
      bone(hr, () => {
        Kt.put(Dk.rb(0.3, 0.21, 0.1, 0.045, 7), LE);
        /* piping round both faces, and a stitched seam down the front */
        for (const z of [-0.0368, 0.0368]) {
          const q = [];
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 5; j++) {
              const a = ((i + j / 4) * Math.PI) / 2,
                u = i === 0 || i === 3 ? 1 : -1,
                w = i < 2 ? 1 : -1;
              q.push(V3(u * 0.105 + Math.cos(a) * 0.0322, w * 0.06 + Math.sin(a) * 0.0322, z));
            }
          Kt.put(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q, !0, 'centripetal'), 72, 0.0023, 5, !0),
            ink('#2f231a', 0.5, 0, 0.4),
          );
        }
        for (const s of [-1, 1])
          Kt.put(new THREE.BoxGeometry(0.0016, 0.15, 0.0012), ink('#2f231a', 0.6), at(s * 0.062, 0, -0.0502));
      });
      for (const s of [-1, 1]) {
        Kt.put(Dk.rb(0.06, 0.05, 0.36, 0.022, 6), LE, M(x + s * 0.295, -0.665, 0.14));
        Kt.put(Dk.rb(0.02, 0.2, 0.05, 0.008, 3), KN, M(x + s * 0.3, -0.77, 0.26));
      }
    }
    wl.mesh(
      new THREE.MeshStandardMaterial({ color: '#8f8b83', roughness: 1, map: wool, bumpMap: wool, bumpScale: 2.2 }),
      R,
    );
    /* ---------- the magnetic compass under the middle post: a card that swims in its bowl ---------- */
    {
      const g = new THREE.Group();
      g.position.set(X, 0.342, -1.03);
      R.add(g);
      Pit.off.push(g);
      const p = new Kt.Pic(150, 13, 5);
      Kt.clip(p, (c) => {
        c.fillStyle = '#0c0d0e';
        c.fillRect(-1, -1, 152, 15);
        for (let i = 0; i < 72; i++) {
          c.fillStyle = '#e9f2e6';
          c.fillRect((i / 72) * 150 - 0.16, 9.4, 0.32, i % 2 ? 1.7 : 3);
          if (i % 6 === 0)
            Kt.word(
              c,
              ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'][i / 6],
              ((i / 72) * 150 + 0.001) % 150,
              5,
              5.2,
              { c: '#e9f2e6', w: 15 },
            );
        }
      });
      bone(g, () => {
        Kt.put(Dk.rb(0.066, 0.056, 0.058, 0.014, 6), I.bk, at(0, 0, -0.012));
        Kt.put(Dk.rb(0.03, 0.05, 0.03, 0.006, 3), I.bk, at(0, 0.045, -0.018));
        Kt.plate(at(0, 0, 0.0172), -0.0285, -0.0205, 0.0285, 0.0205, 0, 0.0016, I.bm, null, 0.001);
        Kt.quad(at(0, 0.001, 0.0192), -0.0245, -0.0125, 0.0245, 0.0125, 0, I.gap);
        Kt.quad(at(0, 0.001, 0.0235), -0.0004, -0.0125, 0.0004, 0.0125, 0, ink('#ffb648', 0.5, 0, 0, 1));
      });
      const k = (Pit.card = new THREE.Group());
      k.position.set(0, 0.001, -0.0025);
      g.add(k);
      const uv = p.uv();
      Kt.l = 30;
      bone(k, () =>
        Kt.sheet(
          (u, v) => {
            const a = (u - 0.5) * TAU;
            return [Math.sin(a) * 0.0238, (v - 0.5) * 0.0118, Math.cos(a) * 0.0238];
          },
          48,
          1,
          I.dial,
          uv,
        ),
      );
      Kt.l = 0;
    }
    /* the card that says how far the compass is out, on the post below it */
    {
      const p = new Kt.Pic(62, 48, 5);
      Kt.clip(p, (g) => {
        p.flood('#e4dfcd', 0.5, 0.5);
        const C = { c: '#25221d', w: 14 };
        Kt.word(g, 'COMPASS CORRECTION', 31, 5, 2.7, C);
        g.strokeStyle = '#25221d';
        g.lineWidth = 0.3;
        for (let i = 0; i < 7; i++) {
          g.beginPath();
          g.moveTo(3, 9 + i * 6);
          g.lineTo(59, 9 + i * 6);
          g.stroke();
        }
        for (const x of [3, 17, 31, 45, 59]) {
          g.beginPath();
          g.moveTo(x, 9);
          g.lineTo(x, 45);
          g.stroke();
        }
        ['FOR', 'STEER', 'FOR', 'STEER'].forEach((s, i) => Kt.word(g, s, 10 + i * 14, 12, 2.3, C));
        [
          'N',
          '001',
          'S',
          '181',
          '030',
          '030',
          '210',
          '209',
          '060',
          '058',
          '240',
          '241',
          'E',
          '089',
          'W',
          '271',
          '120',
          '121',
          '300',
          '299',
        ].forEach((s, i) =>
          Kt.word(g, s, 10 + (i % 4) * 14, 18 + ((i / 4) | 0) * 6, 2.8, i % 2 ? { c: '#24408c', w: 13 } : C),
        );
      });
      Kt.plate(
        at(X, 0.1915, -1.1345, 0.565),
        -0.031,
        -0.024,
        0.031,
        0.024,
        0,
        0.0016,
        { ...I.pap, c: [1, 1, 1] },
        p.uv(),
        0.0004,
        0,
        I.pap,
      );
    }
    /* ---------- light ---------- */
    const hemi = (Pit.hemi = new THREE.HemisphereLight('#fff', '#888', 1)),
      sun = (Pit.sun = new THREE.DirectionalLight('#fff', 1));
    sun.castShadow = !0;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: 0.1, far: 14 });
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.012;
    sc.add(hemi, sun, sun.target);
    Pit.fl = [
      [X, 0.2, 0.42, '#ffe2ba'],
      [0, -0.33, -0.76, '#ffcf96'],
      [X, -0.33, -0.76, '#ffcf96'],
      [X * 2, -0.33, -0.76, '#ffcf96'],
    ].map((q, i) => {
      const l = new THREE.PointLight(q[3], 0, i ? 1.1 : 3.5, 1.8);
      l.position.set(q[0], q[1], q[2]);
      R.add(l);
      return l;
    });
    Pit.red = [0, X * 2].map((x) => {
      const l = new THREE.PointLight('#ff2a14', 0, 1.6, 1.8);
      l.position.set(x, -0.26, -0.66);
      R.add(l);
      return l;
    });
    Pit.fsh = new THREE.PointLight('#cfe2ff', 0, 3, 1.6);
    Pit.fsh.position.set(X, -0.45, -0.75);
    R.add(Pit.fsh);
    Pit.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 20);
    Dk.make({ R, canvas: cv });
  };
  /* ---------- every frame ---------- */
  const N = { t: -9 },
    go = (k, v, dt, r) => (N[k] = N[k] === undefined || dt > 1 ? v : N[k] + (v - N[k]) * (1 - Math.exp(-dt * r)));
  const D0 = { msg: [], eng: [], hdg: 0, x: 0, z: 0, kt: 0, alt: 0, vs: 0 };
  Pit.pose = (s) => {
    Rn.wipe(G.rdt || 0.016);
    const D = G.D || D0,
      dt = Math.min(0.1, Pit.dt || 0);
    Pit.yoke.forEach(([g, h]) => {
      g.rotation.x = 0.02 + s.ele * 0.13;
      h.rotation.z = -s.ail * 0.95;
    });
    const rv = go('rev', D.rev ? 1 : 0, dt, 9);
    Pit.thr.forEach((g, i) => {
      g.rotation.x = 0.52 - (D.rev ? 0 : s.thr) * 1.0;
      Pd.rev[i].rotation.x = rv * 1.15;
    });
    Pit.flL.rotation.x = -0.45 + s.flap * 0.95;
    Pit.spL.rotation.x = -0.42 + s.spd * 0.9;
    Pit.gearL.rotation.x = go('gl', s.gear > 0.5 ? 1 : -1, dt, 11) * 0.42;
    Pit.move(D, s, dt);
    Dk.pose(s, Math.min(0.05, Pit.dt || 0));
    const e = 1 / G.expo,
      u = G.u,
      nt = u.uNt.value;
    const lu = Dk.lum ?? 1,
      dk = Dk.k ?? 1;
    Pit.lit.forEach(
      (m, i) =>
        (m.emissiveIntensity =
          0.74 *
          e *
          (Dk.on && Dk.pw < 0.9 ? (hashI(i, (G.t * 24) | 0, 3) < Dk.pw * 1.2 ? 0.4 + 0.6 * lu : 0.004) : lu)),
    );
    /* lettering and little lamps: by day one hardly sees that they are lit, at night one sees nothing else */
    Kt.uK.value = (0.03 + 0.72 * nt) * e * lu;
    Kt.uF.value.set(1, 0.72, 0.42).multiplyScalar((0.05 + 0.3 * nt) * e * lu);
    Kt.uG.value = (0.5 + 0.06 * nt) * e * lu;
    const L = Kt.lamp,
      al = Dk.alarm,
      b = (G.t * 2.6) % 1 < 0.58 ? 1 : 0.06,
      on = (1.5 - 0.5 * nt) * e * lu,
      md = Pit.modes(D);
    L[1] = al > 2 ? b * 2.2 * e * lu : 0;
    L[2] = al > 1 ? b * 2.2 * e * lu : 0;
    L[3] = md.roll === 'LNAV' ? on : 0;
    L[4] = md.pitch === 'VNAV ALT' ? on : 0;
    L[5] = md.pitch === 'FLCH SPD' ? on : 0;
    L[6] = md.roll === 'HDG HOLD' ? on : 0;
    L[7] = 0;
    L[8] = md.pitch === 'ALT' ? on : 0;
    L[9] = D.brkw ? on : 0;
    L[10] = md.at === 'SPD' ? on : 0;
    L[11] = md.roll === 'LOC' ? on : 0;
    L[12] = md.roll === 'LOC' ? on : 0;
    L[13] = L[14] = L[15] = 0;
    for (let i = 0; i < 4; i++) {
      const q = D.eng[i];
      L[16 + i] = q && q.fire ? 2.6 * e * lu : 0;
      L[20 + i] = q && q.fire ? 6 * e * lu : 0;
      L[24 + i] = q && (!q.on || q.lost) ? on * 1.1 : 0;
    }
    L[29] = 0.12 * nt * e * lu;
    L[30] = (0.05 + 0.22 * nt) * e * lu;
    Pit.red.forEach((l) => (l.intensity = (al > 2 ? b * 0.05 : 0) * e * lu));
    Pit.fsh.intensity = (Dk.fls || 0) * 0.5 * e;
    {
      /* light bounces around a brown cabin: warmer than the sky outside */ const a = u.uAmb.value,
        b = u.uSide.value,
        l = a.x * 0.3 + a.y * 0.55 + a.z * 0.15,
        q = b.x * 0.3 + b.y * 0.55 + b.z * 0.15,
        h = 0.72;
      Pit.hemi.color.setRGB(mix(a.x, l * 1.1, h), mix(a.y, l, h), mix(a.z, l * 0.84, h));
      Pit.hemi.groundColor.setRGB(mix(b.x, q * 1.16, h), mix(b.y, q, h), mix(b.z, q * 0.78, h));
    }
    Pit.hemi.intensity = 6.4 * dk;
    Pit.sun.color.setRGB(...u.uSunC.value.toArray()).multiplyScalar(dk);
    Pit.sun.position.copy(u.uSun.value).multiplyScalar(6);
    Pit.fl.forEach((l, i) => (l.intensity = (i ? 0.018 + 0.095 * nt : 0.03 + 0.19 * nt) * e * lu));
    Kt.sync(Pit.root);
  };
  /* needles, cards and pointers */
  const qx = new THREE.Quaternion(),
    qy = new THREE.Quaternion(),
    ax = V3(1, 0, 0),
    az = V3(0, 0, 1);
  Pit.move = (D, s, dt) => {
    const T = Pd.turnTo,
      alt = Math.max(0, D.alt || 0);
    T(Pd.asi, Pd.spA(go('as', Math.max(0, D.kt || 0), dt, 5)) * DEG);
    T(Pd.alt, ((go('al', alt, dt, 7) % 1000) / 1000) * TAU);
    T(Pd.brk, (-140 + 70 * go('br', 3 + (D.brk ? -0.35 : 0), dt, 3)) * DEG);
    for (const o of Pd.sec) T(o, ((G.t % 60) / 60) * TAU);
    const h = (D.hdg || 0) * DEG;
    for (const o of Pd.rmi) T(o, -h);
    let br = h;
    if (D.wp) br = Math.atan2(D.wp[0] - D.x, -(D.wp[1] - D.z));
    let q = br - h - (N.rm ?? 0);
    q -= Math.round(q / TAU) * TAU;
    N.rm = (N.rm ?? 0) + q * (1 - Math.exp(-dt * 2.4));
    for (const o of Pd.rmj) T(o, N.rm);
    Pit.card.rotation.y = -h + Math.sin(G.t * 1.3) * 0.012 - (s.ail || 0) * 0.05;
    Pit.card.rotation.z = clamp(D.bank || 0, -0.25, 0.25);
    /* the little horizon lags a moment behind the big one */
    qx.setFromAxisAngle(ax, clamp(go('pt', D.pitch || 0, dt, 9), -1.2, 1.2));
    qy.setFromAxisAngle(az, go('bk', D.bank || 0, dt, 9));
    Pd.ball.quaternion.copy(Pd.ball.userData.q).multiply(qy).multiply(qx);
    const st = go('st', clamp((s.trm ?? -(s.ele || 0) * 0.25) + (D.flap || 0) * 0.2, -1, 1), dt, 0.6);
    for (const o of Pd.stab) o.position.z = o.userData.z + st * 0.034;
    Pd.rtr.position.x = Pd.rtr.userData.x0 + go('rt', clamp(s.rtrim || 0, -1, 1), dt, 1) * 0.036;
    for (let i = 0; i < 4; i++) {
      const e = D.eng[i],
        a = go('fc' + i, e && !e.on && !e.lost ? 1 : 0, dt, 10);
      Pd.fcs[i].quaternion.copy(Pd.fcs[i].userData.q).multiply(qx.setFromAxisAngle(ax, mix(-0.42, 0.42, a)));
    }
  };
}
