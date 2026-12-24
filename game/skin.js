/* The outside of the 747 seen from close by: panel joints, rivets, hatches (drawn by the paint itself, in metres, so they stay sharp and fade away with distance),
   and the small things that stand on it: probes, aerials, wicks, drains, vortex generators, latches, fan blades. */
const Jx = {};
{
  const { sub, add, mul, crs, len, nrm, lp } = Hd.v;
  /* ---------- what the paint knows ---------- */
  Jx.F = `
float jxH=0.,jxR=0.;if(vDm.x>0.){vec2 q=vDm.zw,fq=fwidth(q);float fw=max(fq.x,fq.y);if(fw<.12){
 float L=0.,V=0.,cd=1.,fr=smoothstep(.011,.0025,fw),fl=smoothstep(.12,.03,fw);vec2 cell=vec2(0.);
#define JL(d,w) ((1.-smoothstep(w,w+fw*1.2,d))*min(1.,w*2./fw))
#define JR(a,b,s,r) (smoothstep(r,r*.55,length(vec2(a,(fract((b)/s)-.5)*s))))
 if(vDm.y<.499){/* hull */float s=q.x,t=q.y;float a=(s-3.)/2.54,c=(t-1.03)/2.073,da=abs(fract(a+.5)-.5)*2.54,dc=abs(fract(c+.5)-.5)*2.073;float in1=step(5.,s)*step(s,66.);
  if(s>1.7){L=max(JL(da,.0035),JL(dc,.0035)*in1);cell=vec2(floor(a),floor(c));
   float fa=abs(fract(s/.508)-.5)*.508,sr=abs(fract(t/.2303)-.5)*.2303;
   V=max(max(JR(da-.028,t,.032,.0065),JR(da-.056,t,.032,.0065)),max(JR(dc-.026,s,.032,.0065),JR(dc-.05,s,.032,.0065))*in1);V=max(V,.55*max(JR(fa,t,.046,.005),JR(sr,s,.05,.005)*in1));
   /* hatches in the belly and in the nose */float h=dmh(cell+7.1);if(h<.34&&t>5.2&&t<15.6&&s>5.){vec2 o=vec2(fract(a),fract(c))*vec2(2.54,2.073)-vec2(.75+h*2.6,.55+dmh(cell+3.3)*.9),z=vec2(.18+.3*dmh(cell+1.7),.14+.22*dmh(cell+5.9));vec2 d=abs(o)-z+.05;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-.05;L=max(L,JL(abs(e),.003));V=max(V,step(e,0.)*max(JR(abs(o.x)-z.x+.02,o.y,.07,.007),JR(abs(o.y)-z.y+.02,o.x,.07,.007)));}
  }}
 else if(vDm.y<.75){/* wings: ribs across, planks along; ovals over the tanks on the lower side */float x=q.x,C=x<12.2?mix(15.,9.7,(x-2.4)/9.8):x<22.?mix(9.7,6.7,(x-12.2)/9.8):mix(6.7,4.,(x-22.)/9.6),u=q.y/C;
  if(x<31.7){float a=x/2.1,da=abs(fract(a+.5)-.5)*2.1,m=9.;m=min(m,abs(u-.145));m=min(m,abs(u-.62));m=min(m,abs(u-.75));if(vDu>0.){m=min(m,abs(u-.27));m=min(m,abs(u-.39));m=min(m,abs(u-.505));}else{m=min(m,abs(u-.33));m=min(m,abs(u-.48));}m*=C;
   float box=step(.145,u)*step(u,.62);L=max(JL(da,.0035)*(1.-box*.75),JL(m,.0035));cell=vec2(floor(a)+40.,floor(u*8.)+step(0.,vDu)*20.);
   float rb=abs(fract(x/.7)-.5)*.7;V=max(max(JR(da-.026,q.y,.034,.0065),JR(m-.026,x,.034,.0065)),.6*max(JR(rb,q.y,.05,.0055),0.));
   if(vDu<=0.&&u>.17&&u<.6){float b=x/.7,k=u<.33?.25:u<.48?.405:.55;vec2 o=vec2((fract(b)-.5)*.7,(u-k)*C);float e=length(o*vec2(1.,.55))-.13;L=max(L,JL(abs(e),.0035));float n=atan(o.x,o.y*.55);V=max(V,step(abs(e+.018),.012)*smoothstep(.0,.35,cos(n*18.)));}
  }}
 else if(vDm.x<.5){/* tailplane */float x=q.x,LE=x<2.?mix(.4,1.4,(x-.6)/1.4):1.4+(x-2.)*.8,C=7.8-(x-2.)*.567,u=(q.y-LE)/C;float a=x/1.5,da=abs(fract(a+.5)-.5)*1.5,m=min(min(abs(u-.12),abs(u-.4)),9.)*C,el=abs(u-.7)*C;L=max(max(JL(da,.003),JL(m,.003)),JL(el,.012)*1.4);V=max(JR(da-.026,q.y,.034,.0065),JR(m-.026,x,.034,.0065));cell=vec2(floor(a)+80.,floor(u*4.));}
 else if(vDm.x<.75){/* fin with rudder, split in two */float y=q.y+2.,z=q.x+20.,LE=y<4.2?mix(20.6,23.6,(y-2.6)/1.6):mix(23.6,33.6,(y-4.2)/9.2),C=y<4.2?mix(14.6,11.7,(y-2.6)/1.6):mix(11.7,4.6,(y-4.2)/9.2),u=(z-LE)/C;float a=y/1.55,da=abs(fract(a+.5)-.5)*1.55,m=min(abs(u-.1),abs(u-.38))*C,el=abs(u-.69)*C;L=max(max(JL(da,.003)*step(u,.69),JL(m,.003)),max(JL(el,.012),JL(abs(y-8.),.012)*step(.69,u))*1.4);V=max(JR(da-.026,z,.034,.0065)*step(u,.69),JR(m-.026,y,.034,.0065));cell=vec2(floor(a)+120.,floor(u*4.));}
 else{/* cowlings: inlet, fan doors, reverser; hinges on top, latches below */float t=q.x,z=q.y,m=min(min(abs(z-1.62),abs(z-3.1)),abs(z-4.78)),b=min(abs(t-4.24),min(abs(t-.18),abs(t-8.3)))+step(z,1.62)*9.;L=max(JL(m,.0045),JL(b,.0045));V=max(JR(m-.03,t,.036,.0065),JR(b-.03,z,.036,.0065));
  {vec2 o=vec2(t-4.24,(fract(z/.52)-.5)*.52);float e=max(abs(o.x)-.075,abs(o.y)-.035);if(z>1.75&&z<4.7){L=max(L,JL(abs(e),.003));if(e<0.)jxR-=.12;}}
  {vec2 o=abs(vec2(t-2.6,z-2.5))-vec2(.16,.12);float e=max(o.x,o.y);L=max(L,JL(abs(e),.003));}cell=vec2(floor(z*.6)+160.,floor(t));}
 /* every sheet takes the paint a little differently */cd=dmh(cell+.5);float dt=dmn(q*vec2(1.3,2.1)+cell);
 diffuseColor.rgb*=1.+(cd-.5)*.045*fl;diffuseColor.rgb*=1.-.055*smoothstep(.45,.9,dt)*fl;jxR+=((cd-.5)*.09+(dt-.5)*.1)*fl;
 L=min(L,1.);V*=fr*(1.-L);diffuseColor.rgb*=1.-.52*L;diffuseColor.rgb*=1.-.13*V;jxR+=.25*L;
 float fh=smoothstep(.02,.004,fw);jxH=-L*.0032*fh+V*.0011*fr;}}
`;
  /* ---------- things standing on the skin ---------- */
  /* place on the hull at s metres from the nose, t radians from the top; and which way is out */
  const on = (s, t) => {
    const p = Jet.sect(s, t),
      a = Jet.sect(s, t - 0.01),
      b = Jet.sect(s, t + 0.01),
      c = Jet.sect(s - 0.05, t),
      d = Jet.sect(s + 0.05, t),
      n = nrm(crs([b[0] - a[0], b[1] - a[1], 0], [d[0] - c[0], d[1] - c[1], 0.1]));
    const P = [p[0], p[1], s - 33],
      o = n[0] * p[0] + n[1] * (p[1] + 0.2) < 0 ? mul(n, -1) : n;
    return [P, o];
  };
  const tAt = (s, y) => {
    let a = 0,
      b = Math.PI;
    for (let i = 0; i < 22; i++) {
      const m = (a + b) / 2;
      Jet.sect(s, m)[1] > y ? (a = m) : (b = m);
    }
    return (a + b) / 2;
  };
  /* blade aerial: swept fin of height l */
  const blade = (h, p, n, l, c = 'white') => {
    const z = [0, 0, 1],
      x = nrm(crs(n, z)),
      A = [
        [0, -0.02],
        [0.36 * l + 0.1, -0.02],
        [0.62 * l + 0.1, l],
        [0.42 * l + 0.04, l],
      ],
      f = (q, w) => add(add(add(p, z, q[0] - 0.15), n, q[1]), x, w);
    h.mat(c);
    for (const s of [-1, 1]) {
      const m = [(A[0][0] + A[1][0]) * 0.42, -0.02],
        k = [(A[2][0] + A[3][0]) / 2, l],
        F = [f(A[0], 0), f(m, s * 0.022), f(k, s * 0.008), f(A[3], 0)],
        B = [f(m, s * 0.022), f(A[1], 0), f(A[2], 0), f(k, s * 0.008)];
      for (const q of [F, B]) h.face(s > 0 ? q : q.reverse());
    }
    h.mat('grey').block(add(p, z, 0.18 * l), mul(z, 0.24 * l + 0.09), mul(x, 0.045), mul(n, 0.008));
  };
  const wick = (h, p, d, l = 0.24) => {
    h.mat('alu').block(add(p, d, 0.02), mul(d, 0.035), [0.012, 0, 0], [0, 0.005, 0]);
    h.mat('black').tube([p, add(p, d, l * 0.5), add(add(p, d, l), [0, -0.006, 0])], 0.0042, 3);
  };
  const dome = (h, p, n, r, c, k = 0.7) => {
    h.mat('alu').rev(
      add(p, n, -0.01),
      add(p, n, 1),
      [
        [0, r * 1.25],
        [0.022, r * 1.2],
        [0.024, r],
      ],
      14,
    );
    h.mat(c).rev(
      add(p, n, 0.01),
      add(p, n, 1),
      [
        [0, r],
        [r * k * 0.5, r * 0.92],
        [r * k * 0.85, r * 0.6],
        [r * k, 0],
      ],
      14,
      { smooth: true },
    );
  };
  const probe = (h, p, n, sd) => {
    /* pitot: plate, mast, tube looking ahead */
    const z = [0, 0, -1],
      a = add(p, n, 0.13);
    h.mat('alu').rev(
      add(p, n, -0.004),
      add(p, n, 1),
      [
        [0, 0.07],
        [0.008, 0.066],
        [0.009, 0],
      ],
      14,
    );
    h.block(add(p, n, 0.065), mul(n, 0.068), mul(z, 0.035), mul(nrm(crs(n, z)), 0.009));
    h.mat('steel').rev(
      add(a, z, -0.05),
      add(a, z, 0.3),
      [
        [0, 0],
        [0.02, 0.014],
        [0.2, 0.014],
        [0.3, 0.009],
        [0.3, 0.006],
        [0.27, 0.005],
      ],
      9,
      { smooth: 0.8 },
    );
    void sd;
  };
  const hull = (h, k) => {
    const G2 = (s, t, f) => {
      const [p, n] = on(s, t);
      f(p, n);
    };
    if (k === 0) {
      for (const s of [1, -1]) {
        for (const [q, y] of [
          [3.2, 0.15],
          [3.42, -0.3],
        ])
          G2(q, s > 0 ? tAt(q, y) : TAU - tAt(q, y), (p, n) => probe(h, p, n, s));
        /* vane that feels the angle of the air */
        G2(4.1, s > 0 ? tAt(4.1, -0.55) : TAU - tAt(4.1, -0.55), (p, n) => {
          h.mat('alu').rev(
            add(p, n, -0.004),
            add(p, n, 1),
            [
              [0, 0.075],
              [0.008, 0.07],
              [0.009, 0],
            ],
            14,
          );
          h.mat('steel').cyl(p, add(p, n, 0.04), 0.012, 7);
          h.block(add(add(p, n, 0.06), [0, 0, 1], 0.05), mul(n, 0.035), [0, 0, 0.07], [0.0, 0.004, 0]);
        });
        G2(6.8, s > 0 ? tAt(6.8, -0.9) : TAU - tAt(6.8, -0.9), (p, n) => {
          h.mat('alu').rev(
            add(p, n, -0.004),
            add(p, n, 1),
            [
              [0, 0.14],
              [0.006, 0.135],
              [0.007, 0],
            ],
            20,
          );
          h.word(13, add(add(p, n, 0.006), [0, 0.2, 0]), [0, 0, -s], [0, 1, 0], 0.22);
        });
      }
      G2(3.9, 1.16, (p, n) => {
        h.mat('steel').cyl(p, add(p, n, 0.09), 0.02, 8);
        h.rev(
          add(add(p, n, 0.1), [0, 0, -1], 0.05),
          add(add(p, n, 0.1), [0, 0, 1], 0.05),
          [
            [0, 0.022],
            [0.0, 0.03],
            [0.1, 0.03],
            [0.1, 0.022],
          ],
          10,
        );
      });
      /* lightning strips on the radome */
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * TAU,
          P = [];
        for (let j = 0; j <= 7; j++) {
          const [p, n] = on(mix(0.35, 1.55, j / 7), t);
          P.push(add(p, n, 0.002));
        }
        h.mat('steel', 0.8).tube(P, 0.006, 4);
      }
      /* wipers: arm and blade lying on the front panes */
      for (const s of [1, -1]) {
        const f = (q, x) => {
          let a = 0,
            b = 1.3;
          for (let i = 0; i < 20; i++) {
            const m = (a + b) / 2;
            Jet.sect(q, m)[0] < x ? (a = m) : (b = m);
          }
          const [p, n] = on(q, a);
          return add([p[0] * s, p[1], p[2]], [n[0] * s, n[1], n[2]], 0.03);
        };
        h.mat('black').tube([f(3.72, 0.5), f(3.95, 0.36), f(4.2, 0.24)], 0.011, 5);
        h.tube([f(3.92, 0.12), f(4.2, 0.24), f(4.5, 0.38)], 0.008, 4);
        h.mat('dark').cyl(f(3.7, 0.5), add(f(3.7, 0.5), [0, 0.03, -0.02]), 0.03, 8);
      }
      G2(12.4, 0.0, (p, n) => blade(h, p, n, 0.42));
      G2(19.2, 0.0, (p, n) => blade(h, p, n, 0.32));
      for (const o of [-0.16, 0.16]) G2(16, o * 1.2, (p, n) => dome(h, p, n, 0.09, 'white', 0.25));
      G2(11, Math.PI, (p, n) => blade(h, p, n, 0.36, 'grey'));
      G2(14.6, Math.PI + 0.12, (p, n) => mast(h, p, n));
    } else if (k === 1) {
      G2(25, 0, (p, n) => dome(h, p, n, 0.11, 'red'));
      for (const s of [30, 37.5]) G2(s, 0, (p, n) => blade(h, p, n, 0.38));
      for (const o of [-1, 1])
        G2(33.6, o * 0.42, (p, n) => {
          h.mat('white').rev(
            add(p, [0, 0, -0.9]),
            add(p, [0, 0, 0.9]),
            [
              [0, 0],
              [0.12, 0.04],
              [0.5, 0.075],
              [1.3, 0.075],
              [1.68, 0.04],
              [1.8, 0],
            ],
            12,
            { smooth: true },
          );
          void n;
        });
      /* red light under the belly, inlets and outlets of the air packs in the fairing */
      const b = (x, z) => [x, Gr.under(x, z), z];
      dome(h, b(0, 5.2), [0, -1, 0], 0.11, 'red');
      for (const s of [-1, 1]) {
        for (const z of [-8.6, -7.2]) {
          const p = b(s * 1.25, z);
          h.mat('black').block(add(p, [0, 0.03, 0]), [0.26, 0, 0], [0, 0.034, 0], [0, 0, 0.42]);
          h.mat('belly');
          h.block(add(p, [0, -0.035, 0.36]), [0.3, 0, 0], [0, 0.045, 0], [0, 0, 0.2]);
          for (const e of [-1, 1]) h.block(add(p, [e * 0.28, -0.012, 0]), [0.02, 0, 0], [0, 0.02, 0], [0, 0, 0.5]);
        }
        const q = b(s * 1.5, -5.2);
        h.mat('dark').block(q, [0.36, 0, 0], [0, 0.012, 0], [0, 0, 0.44]);
        for (let i = 0; i < 9; i++)
          h.mat('belly', 0.9).block(
            add(q, [0, -0.018, -0.38 + i * 0.095]),
            [0.34, 0, 0],
            [0, 0.012, 0.018],
            [0, 0.004, -0.004],
            0,
          );
      }
      dome(h, b(1.1, 8.6), [0, -1, 0], 0.07, 'glass', 0.5);
      blade(h, b(0, 7.2), [0, -1, 0], 0.34, 'grey');
      mast(h, b(0.4, 9.6), [0, -1, 0]);
    } else {
      G2(51, 0, (p, n) => blade(h, p, n, 0.36));
      G2(50.5, Math.PI, (p, n) => blade(h, p, n, 0.3, 'grey'));
      G2(52.6, Math.PI + 0.14, (p, n) => mast(h, p, n));
      /* valves that let the cabin air out: slats in a frame */
      for (const o of [-0.26, 0.26])
        G2(54.4, Math.PI + o, (p, n) => {
          const x = nrm(crs(n, [0, 0, 1]));
          h.mat('dark').block(p, mul(x, 0.2), [0, 0, 0.28], mul(n, 0.012));
          h.mat('alu');
          for (let i = 0; i < 5; i++)
            h.block(add(add(p, [0, 0, 1], -0.22 + i * 0.11), n, 0.016), mul(x, 0.19), [0, 0, 0.022], mul(n, 0.006), 0);
        });
      /* exhaust of the small turbine in the tail with its inlet door, tail lamp */
      h.mat('hot').rev(
        [0, 1.55, 37.05],
        [0, 1.55, 37.75],
        [
          [0, 0.24],
          [0.3, 0.26],
          [0.62, 0.23],
          [0.64, 0.2],
          [0.5, 0.18],
          [0.1, 0.17],
        ],
        22,
        { smooth: 0.8 },
      );
      h.mat('black').rev(
        [0, 1.55, 37.3],
        [0, 1.55, 38],
        [
          [0, 0.17],
          [0, 0],
        ],
        16,
      );
      G2(66.2, 1.0, (p, n) => {
        const x = nrm(crs(n, [0, 0, 1]));
        h.mat('dark').block(p, mul(x, 0.18), [0, 0, 0.24], mul(n, 0.01));
        h.mat('white').block(
          add(add(p, n, 0.07), [0, 0, 0.1]),
          mul(x, 0.17),
          add([0, 0, 0.17], n, 0.06),
          mul(n, 0.008),
        );
      });
      dome(h, [0, 1.86, 37.2], [0, 0.4, 0.92], 0.05, 'glass', 0.8);
      G2(62, Math.PI, (p, n) => {
        h.mat('dark').block(add(p, n, 0.05), [0.11, 0, 0], [0, 0.07, 0.03], [0, -0.02, 0.4]);
      });
    }
    /* doors: sill, handle, hinges, a small light above each */
    for (const d of [8.6, 17.8, 28.4, 41.8, 57.2]) {
      if ((d < 24 ? 0 : d < 48 ? 1 : 2) !== k) continue;
      for (const s of [1, -1]) {
        const a = (y, dz) => {
          const t = tAt(d + dz, y),
            [p, n] = on(d + dz, s > 0 ? t : TAU - t);
          return [p, n];
        };
        const [p, n] = a(0.02, 0.3);
        h.mat('dark').block(p, [0, 0, 0.12], mul(nrm(crs(n, [0, 0, 1])), 0.035), mul(n, 0.004), 0);
        h.mat('steel').block(add(p, n, 0.008), [0, 0, 0.09], mul(nrm(crs(n, [0, 0, 1])), 0.012), mul(n, 0.007), 0);
        for (const y of [0.55, -0.35]) {
          const [q, m] = a(y, -0.6);
          h.mat('white', 0.85).block(add(q, m, 0.012), [0, 0, 0.09], mul(nrm(crs(m, [0, 0, 1])), 0.05), mul(m, 0.016));
        }
        const [r, o] = a(-0.93, 0);
        h.mat('steel').block(add(r, o, 0.006), [0, 0, 0.54], mul(nrm(crs(o, [0, 0, 1])), 0.012), mul(o, 0.012), 0);
      }
    }
  };
  const mast = (h, p, n) => {
    h.mat('alu').block(add(p, n, 0.13), mul(n, 0.14), [0, 0, 0.06], [0.014, 0, 0]);
    h.mat('steel').cyl(add(add(p, n, 0.26), [0, 0, -0.02]), add(add(p, n, 0.27), [0, 0, 0.13]), 0.02, 8);
  };
  /* right wing, x from a to b */
  const wing = (h, a, b, k) => {
    const { lin, wy } = Jet.lib,
      TE = (x) => [x, wy(x) - 0.75 * lin(x, 2) * Math.tan(mix(2.5, -1.5, x / 32) * DEG) - 0.02, lin(x, 1) + lin(x, 2)];
    for (let x = 23; x < 31.4; x += 0.95) if (x > a && x < b) wick(h, TE(x), nrm([0.25, 0, 1]));
    if (k) {
      for (let i = 0; i < 3; i++) wick(h, [32.2 + i * 0.36, 1.56 + i * 0.72, 19.15 + i * 0.42], [0, 0, 1], 0.2);
      /* lamps in the tip */
      const y = wy(31.6);
      h.mat('glass').rev(
        [31.75, y + 0.05, 15.18],
        [31.95, y + 0.1, 15.9],
        [
          [0, 0],
          [0.04, 0.07],
          [0.2, 0.1],
          [0.6, 0.06],
          [0.74, 0],
        ],
        12,
        { smooth: true },
      );
      /* nozzle that dumps fuel */
      h.mat('alu').rev(
        [28.6, wy(28.6) - 0.12, lin(28.6, 1) + lin(28.6, 2) - 0.5],
        [28.6, wy(28.6) - 0.16, lin(28.6, 1) + lin(28.6, 2) + 0.35],
        [
          [0, 0],
          [0.1, 0.05],
          [0.8, 0.05],
          [0.8, 0.038],
          [0.6, 0.036],
        ],
        12,
      );
    } else {
      /* landing lights behind glass in the root */
      for (const x of [3.95, 4.35]) {
        const z = lin(x, 1) - 0.02,
          p = [x, wy(x) - 0.12, z + 0.09];
        h.mat('chrome').rev(
          add(p, [0, 0, 0.1]),
          add(p, [0, 0, -1]),
          [
            [0, 0.02],
            [0.03, 0.09],
            [0.12, 0.13],
          ],
          16,
          { smooth: true },
        );
        h.mat('lamp').ball(add(p, [0, 0, 0.03]), 0.03, 8);
        h.mat('glass').rev(
          add(p, [0, 0, -0.05]),
          add(p, [0, 0, -1]),
          [
            [0, 0.15],
            [0.05, 0.1],
            [0.07, 0],
          ],
          16,
          { smooth: true },
        );
      }
    }
    /* little vanes in a row that stir up the air ahead of the ailerons */
    for (let x = 17.2; x < 30.6; x += 0.42) {
      if (x < a || x > b) continue;
      const z = lin(x, 1) + lin(x, 2) * 0.3,
        y = Gr.wsk(x, z, 1),
        d = nrm([0.36, 0, 0.93]);
      h.mat('wingP').block([x, y + 0.028, z], mul(d, 0.055), [0, 0.032, 0], mul(crs([0, 1, 0], d), 0.0025), 0);
    }
    /* fairing where the pylon meets the wing */
    for (const e of [11.9, 21.2]) {
      if (e < a || e > b) continue;
      const z = lin(e, 1);
      h.mat('white').rev(
        [e, wy(e) + 0.24, z - 0.6],
        [e, wy(e) + 0.3, z + 2.2],
        [
          [0, 0],
          [0.3, 0.13],
          [0.9, 0.22],
          [1.7, 0.18],
          [2.8, 0],
        ],
        16,
        { smooth: true },
      );
    }
  };
  /* ---------- flaps in three parts with slots between, the hollows they come out of, the wells under the spoilers ---------- */
  const FLAPS = (Jx.FLAPS = [
      [3.5, 11.5, 0.745],
      [13.5, 16.3, 0.755],
      [16.5, 21.7, 0.755],
    ]),
    AILS = [
      [22.4, 30.4, 0.77],
      [11.65, 13.35, 0.76],
    ],
    SPOIL = (Jx.SPOIL = [
      [3.9, 6.3, 0.62, 0.735],
      [6.45, 8.9, 0.61, 0.735],
      [13.6, 14.9, 0.6, 0.745],
      [15.02, 16.3, 0.6, 0.745],
      [16.5, 18.9, 0.59, 0.745],
      [19.05, 21.5, 0.58, 0.745],
    ]);
  const f3 = (v) => v.toFixed(4);
  /* where the wing has no skin of its own because a flap, an aileron or a spoiler closes it */
  Jx.cut = `
#ifdef WNG
{float x=vDm.z,C=x<12.2?mix(15.,9.7,(x-2.4)/9.8):x<22.?mix(9.7,6.7,(x-12.2)/9.8):mix(6.7,4.,(x-22.)/9.6),u=vDm.w/C;if(u>.57){
 if(${FLAPS.map(([a, b, c]) => `(x>${f3(a)}&&x<${f3(b)}&&u>(vDu>0.?.885:${f3(c + 0.004)}))`).join('||')})discard;
 if(${AILS.map(([a, b, c]) => `(x>${f3(a)}&&x<${f3(b)}&&u>${f3(c + 0.004)})`).join('||')})discard;
 if(vDu>0.&&(${SPOIL.map(([a, b, c, d]) => `(x>${f3(a + 0.012)}&&x<${f3(b - 0.012)}&&u>${f3(c + 0.0015)}&&u<${f3(d - 0.0015)})`).join('||')}))discard;}}
#endif
`;
  const sk = (x, u, up) => {
    const { lin } = Jet.lib,
      z = lin(x, 1) + u * lin(x, 2);
    return [x, Gr.wsk(x, z, up), z];
  };
  /* k: side, o: where the group stands. Returns three meshes that can move against each other */
  Jx.flap = (k, x0, x1, c0, o, ail) => {
    const { lin } = Jet.lib,
      R = ail ? [[0, 1, 1]] : [
        [0, 0.24, 0.5],
        [0.21, 0.74, 0.9],
        [0.71, 1, 1],
      ],
      out = [],
      n = Math.max(3, Math.round((x1 - x0) / 1.1));
    for (const [a, b] of R) {
      const h = new Hd.Hard(k),
        rows = [],
        ch = 1 - c0,
        /* outline of the section: upper side back to front, round nose, lower side front to back */ P = [];
      for (let i = 0; i <= 5; i++) P.push([mix(b, a + 0.03, i / 5), 1, 1]);
      P.push([a + 0.006, 0.72, 0], [a, 0.5, 0], [a + 0.006, 0.28, 0]);
      for (let i = 0; i <= 5; i++) P.push([mix(a + 0.03, b, i / 5), 0, 1]);
      for (let i = 0; i <= n; i++) {
        const x = mix(x0, x1, i / n),
          r = [];
        for (const [q, t] of P) {
          const u = c0 + q * ch,
            U = sk(x, Math.min(u, 0.999), 1),
            D = sk(x, Math.min(u, 0.999), 0);
          /* the part under the lip of the wing lies a little lower */
          const lip = !ail && Math.max(0, 0.885 - u) > 0 ? 0.014 : -0.004,
            thin = q === b && b < 1 ? 0.5 : 1;
          const y = mix(D[1] - 0.004, U[1] - lip, 0.5 + (t - 0.5) * thin);
          r.push([x - o.x * k, y - o.y, U[2] - o.z]);
        }
        rows.push(r);
      }
      const m = P.length,
        nn = (i, j) => {
          const A = rows[i][Math.max(0, j - 1)],
            B = rows[i][Math.min(m - 1, j + 1)],
            C = rows[Math.min(n, i + 1)][j],
            D = rows[Math.max(0, i - 1)][j];
          return nrm(crs(sub(C, D), sub(B, A)));
        };
      h.mat('wingP').k = 6;
      const s = nn(0, 2)[1] > 0 ? 1 : -1,
        id = rows.map((r, i) => r.map((p, j) => h.v(p, mul(nn(i, j), s), p[0], p[2])));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m - 1; j++)
          s < 0
            ? h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j])
            : h.q(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
      h.mat('alu', 0.85).k = 0;
      for (const e of [0, n]) {
        const r = rows[e];
        for (let j = 0; j < (m >> 1) - 1; j++) h.face([r[j], r[j + 1], r[m - 2 - j], r[m - 1 - j]]);
      }
      /* carriage and links on the underside of the main part */
      if (a > 0.2 && a < 0.5)
        for (const x of [6.2, 9.8, 15, 19.6]) {
          if (x < x0 || x > x1) continue;
          const p = sk(x, c0 + 0.3 * ch, 0),
            q = [x - o.x * k, p[1] - o.y - 0.08, p[2] - o.z];
          h.mat('strut').plate(
            q,
            [0, 0, 1],
            [0, 1, 0],
            [
              [-0.3, 0.1],
              [-0.34, -0.1],
              [-0.1, -0.16],
              [0.5, 0.0],
              [0.5, 0.08],
            ],
            [
              [
                [-0.22, 0.02],
                [-0.2, -0.06],
                [0.0, -0.06],
                [0.1, 0.02],
              ],
            ],
            0.07,
          );
          for (const w of [-0.24, 0.0])
            h.mat('steel').cyl([q[0] - 0.07, q[1] - 0.1, q[2] + w], [q[0] + 0.07, q[1] - 0.1, q[2] + w], 0.045, 10);
        }
      if (ail) {
        /* trailing edge strip, the trim plate, hinge arms that reach into the wing, the rods that move it, wicks */
        for (let i = 0; i < n; i++) {
          const A = rows[i][0],
            B = rows[i + 1][0];
          h.mat('steel').block(
            lp(A, B, 0.5),
            [(B[0] - A[0]) / 2, (B[1] - A[1]) / 2, (B[2] - A[2]) / 2],
            [0, 0.007, 0],
            [0, 0, 0.03],
            0,
          );
        }
        const hg = Math.max(2, Math.round((x1 - x0) / 1.9));
        for (let i = 0; i <= hg; i++) {
          const x = mix(x0 + 0.12, x1 - 0.12, i / hg),
            q = sk(x, c0, 0),
            c = [x - o.x * k, q[1] - o.y + 0.07, q[2] - o.z];
          h.mat('strut').plate(
            c,
            [0, 0, 1],
            [0, 1, 0],
            [
              [-0.2, -0.05],
              [-0.2, 0.05],
              [0.1, 0.06],
              [0.1, -0.06],
            ],
            [],
            0.035,
          );
          h.mat('steel').cyl(add(c, [-0.05, 0, -0.03]), add(c, [0.05, 0, -0.03]), 0.022, 10);
        }
        for (const f of x1 - x0 > 4 ? [0.42, 0.56] : [0.5]) {
          const x = mix(x0, x1, f),
            q = sk(x, c0 + 0.02, 0),
            c = [x - o.x * k, q[1] - o.y - 0.02, q[2] - o.z];
          h.mat('grey').cyl(add(c, [0, 0.06, -0.34]), add(c, [0, 0.01, -0.02]), 0.042, 10);
          h.mat('chrome').cyl(add(c, [0, 0.01, -0.03]), add(c, [0, -0.05, 0.3]), 0.02, 8);
          h.mat('alu').rev(
            add(c, [0, -0.02, -0.5]),
            add(c, [0, -0.02, 0.5]),
            [
              [0, 0],
              [0.18, 0.055],
              [0.45, 0.085],
              [0.75, 0.07],
              [1.0, 0],
            ],
            14,
            { smooth: true },
          );
        }
      }
      const g = Hd.static(h.geo()),
        H = sk((x0 + x1) / 2, c0 + a * ch, 0);
      g.userData.h = V3(0, H[1] - o.y + 0.08, H[2] - o.z);
      out.push(g);
    }
    return out;
  };
  /* a spoiler: skin on top, a thin box of ribs and spars below it, three hinges in front, a rubber lip behind, the lug its ram takes hold of */
  Jx.spoil = (k, x0, x1, c0, c1, o) => {
    const h = new Hd.Hard(k),
      n = Math.max(4, Math.round((x1 - x0) / 0.4)),
      m = 5,
      e = 0.014,
      X0 = x0 + e,
      X1 = x1 - e,
      cm = (c0 + c1) / 2,
      th = (v) => mix(0.05, 0.012, v),
      T = (x, v, d = 0) => {
        const a = sk(x, mix(c0 + 0.001, c1 - 0.001, v), 1);
        return [x - o.x * k, a[1] - o.y + 0.004 - d, a[2] - o.z];
      },
      U = (x, v) => T(x, v, th(v));
    h.mat('wingP').k = 6;
    const id = [];
    for (let i = 0; i <= n; i++) {
      const x = mix(X0, X1, i / n),
        r = [];
      for (let j = 0; j <= m; j++) {
        const v = j / m,
          N = nrm(
            crs(sub(T(x, Math.min(1, v + 0.1)), T(x, Math.max(0, v - 0.1))), sub(T(x + 0.1, v), T(x - 0.1, v))),
          ),
          p = T(x, v);
        r.push(h.v(p, N[1] < 0 ? mul(N, -1) : N, p[0], p[2]));
      }
      id.push(r);
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]);
    h.k = 0;
    /* the four edges */
    h.mat('alu', 0.92);
    for (let j = 0; j < m; j++) {
      const a = j / m,
        b = (j + 1) / m;
      h.face([T(X0, a), U(X0, a), U(X0, b), T(X0, b)]);
      h.face([T(X1, b), U(X1, b), U(X1, a), T(X1, a)]);
    }
    for (let i = 0; i < n; i++) {
      const a = mix(X0, X1, i / n),
        b = mix(X0, X1, (i + 1) / n);
      h.face([T(a, 0), T(b, 0), U(b, 0), U(a, 0)]);
      h.face([T(b, 1), T(a, 1), U(a, 1), U(b, 1)]);
      /* inner skin, a sheet with its rivets */
      h.mat('white', 0.86).sheet(U(a, 0), U(b, 0), U(b, 1), U(a, 1));
      h.mat('alu', 0.92);
      /* the rubber lip */
      const p = lp(U(a, 1), T(b, 1), 0.5);
      h.mat('rubber').block(add(p, [0, 0, 0.012]), mul(sub(T(b, 1), T(a, 1)), 0.5), [0, 0.007, 0], [0, 0, 0.022], 0);
      h.mat('alu', 0.92);
    }
    /* ribs fore and aft, thinning towards the back, with holes; two spars across */
    for (let i = 0; i <= n; i++) {
      const x = mix(X0 + 0.03, X1 - 0.03, i / n),
        a = U(x, 0.06),
        b = U(x, 0.94),
        d = nrm(sub(b, a)),
        L = len(sub(b, a)),
        up = nrm(sub([0, 1, 0], mul(d, d[1])));
      h.mat('alu', 0.85).plate(
        a,
        d,
        up,
        [
          [0, 0],
          [L, 0],
          [L, -0.012],
          [L * 0.55, -0.05],
          [0.05, -0.075],
          [0, -0.05],
        ],
        L > 0.7
          ? [0.2, 0.42].map((f) =>
              Array.from({ length: 8 }, (_, q) => [
                L * f + Math.cos((q * TAU) / 8) * 0.045,
                -0.03 + Math.sin((q * TAU) / 8) * 0.015,
              ]),
            )
          : [],
        0.008,
      );
    }
    for (const [v, t] of [
      [0.08, 0.07],
      [0.5, 0.05],
    ])
      h.mat('grey', 0.75).ext(Gr.IB(0.05, t), add(U(X0 + 0.02, v), [0, -t / 2, 0]), add(U(X1 - 0.02, v), [0, -t / 2, 0]), [0, 1, 0], { cap: 1 });
    /* three hinges */
    for (const f of [0.08, 0.5, 0.92]) {
      const p = add(U(mix(X0, X1, f), 0.02), [0, -0.02, 0]);
      for (const s of [-0.035, 0.035]) h.mat('strut').box(p[0] + s, p[1] - 0.01, p[2] + 0.03, 0.016, 0.09, 0.15, 0.2);
      h.mat('steel').cyl(add(p, [-0.07, -0.02, 0]), add(p, [0.07, -0.02, 0]), 0.018, 10);
    }
    /* the lug */
    const xm = mix(X0, X1, 0.5),
      l = add(U(xm, 0.5), [0, -0.075, 0]);
    for (const s of [-0.045, 0.045]) h.mat('strut').box(l[0] + s, l[1] + 0.02, l[2], 0.02, 0.12, 0.13, 0.25);
    h.mat('steel').cyl(add(l, [-0.08, -0.01, 0]), add(l, [0.08, -0.01, 0]), 0.024, 12);
    /* wires bonded to the frame, a line of red paint on the edge that sticks up */
    h.mat('steel', 0.85).tube([U(xm - 0.12, 0.04), add(U(xm - 0.12, 0.25), [0, -0.05, 0]), add(U(xm - 0.1, 0.44), [0, -0.06, 0])], 0.009, 6);
    h.mat('white').word(0, add(T((X0 + X1) / 2, 0.16), [0, 0.003, 0]), [1, 0, 0], nrm(sub(T(X0, 0), T(X0, 0.3))), 0.42);
    const g = Hd.static(h.geo());
    g.userData.lug = V3(l[0] * k, l[1] - 0.01, l[2]);
    /* where the foot of the ram stands in the wing */
    const u = mix(c0, c1, 0.08),
      t = sk(xm, u, 1),
      deep = Math.min(0.3, (t[1] - sk(xm, u, 0)[1]) * 0.62);
    g.userData.foot = V3(xm * k, t[1] - deep * 0.72, t[2]);
    void cm;
    return g;
  };
  /* its ram in two pieces that slide in each other; both point along +z */
  const ramG = {};
  Jx.ram = () => {
    if (!ramG.a) {
      const a = new Hd.Hard(1),
        b = new Hd.Hard(1),
        z = (v) => [0, 0, v];
      a.mat('steel').cyl([-0.06, 0, 0], [0.06, 0, 0], 0.03, 12);
      a.mat('grey').rev(
        z(-0.04),
        z(0.6),
        [
          [0, 0],
          [0, 0.045],
          [0.05, 0.06],
          [0.44, 0.06],
          [0.45, 0.068],
          [0.5, 0.068],
          [0.51, 0.04],
          [0.52, 0],
        ],
        16,
      );
      a.mat('alu').box(0, 0.07, 0.2, 0.09, 0.06, 0.2, 0.2);
      a.mat('steel').tube([[0.03, 0.09, 0.12], [0.07, 0.1, 0.0], [0.09, 0.05, -0.12]], 0.011, 6);
      a.mat('steel', 0.8).tube([[-0.03, 0.09, 0.12], [-0.07, 0.1, 0.0], [-0.09, 0.05, -0.12]], 0.011, 6);
      a.mat('wireB').tube([[0, 0.1, 0.28], [0.04, 0.12, 0.1], [0.05, 0.08, -0.14]], 0.007, 5);
      b.mat('chrome').cyl(z(-0.62), z(-0.05), 0.026, 14);
      b.mat('steel').rev(
        z(-0.1),
        z(0.1),
        [
          [0, 0.026],
          [0.02, 0.038],
          [0.06, 0.038],
          [0.07, 0],
        ],
        12,
      );
      b.mat('steel').cyl([-0.03, 0, 0], [0.03, 0, 0], 0.045, 16);
      ramG.a = a.geo();
      ramG.b = b.geo();
    }
    return [ramG.a, ramG.b].map((g) => {
      const o = Hd.static(g);
      o.castShadow = false;
      return o;
    });
  };
  const rA = V3(),
    rB = V3(),
    rZ = new THREE.Vector3(0, 0, 1);
  /* g: the panel, already turned; dy: how far the wing has bent there */
  Jx.ramSet = (g, dy) => {
    const u = g.userData;
    rA.copy(u.foot);
    rA.y += dy;
    rB.copy(u.lug).applyQuaternion(g.quaternion).add(g.position);
    u.ram[0].position.copy(rA);
    u.ram[1].position.copy(rB);
    rB.sub(rA).normalize();
    u.ram[0].quaternion.setFromUnitVectors(rZ, rB);
    u.ram[1].quaternion.copy(u.ram[0].quaternion);
  };
  /* f: how far out; c: chord of the wing there */
  const q0 = V3();
  Jx.slots = (E, f, c, ax) => {
    for (let i = 0; i < 3; i += 2) {
      const m = E[i],
        h = m.userData.h,
        a = (i ? 0.5 : -0.2) * f;
      m.quaternion.setFromAxisAngle(ax, a);
      m.position.copy(h).sub(q0.copy(h).applyQuaternion(m.quaternion));
      m.position.z += (i ? 0.04 : -0.042) * c * f;
      m.position.y += (i ? -0.006 : 0.003) * c * f;
    }
  };
  /* what lies open when the flaps are out: rear spar, ribs, drive shaft with gearboxes and screws, pipes, looms */
  const cove = (h, [x0, x1, c0]) => {
    const n = Math.round((x1 - x0) / 0.8),
      L = (x, u, t) => {
        const a = sk(x, u, 0),
          b = sk(x, u, 1);
        return [x, mix(a[1] + 0.012, b[1] - 0.012, t), a[2]];
      };
    h.fx = (p, q) => [q[2] > 0.5 ? 0.6 : 0.42, 0];
    for (let i = 0; i < n; i++) {
      const a = mix(x0, x1, i / n),
        b = mix(x0, x1, (i + 1) / n);
      h.mat('grey', 0.68).sheet(L(a, c0 - 0.004, 0), L(b, c0 - 0.004, 0), L(b, c0 - 0.004, 1), L(a, c0 - 0.004, 1));
      h.mat('grey', 0.55).ext(Gr.Z7, L(a, c0 - 0.003, 0), L(a, c0 - 0.003, 1), [0, 0, 1], {});
      /* rib that carries the lip */
      const p = L(a, c0, 0.15),
        q = L(a, c0, 1),
        r = L(a, 0.878, 1);
      h.mat('grey', 0.6).face([p, r, q]);
      h.face([p, q, r]);
    }
    const run = (t, u) => {
      const P = [];
      for (let i = 0; i <= n; i++) P.push(L(mix(x0 + 0.05, x1 - 0.05, i / n), c0 + u, t));
      return P;
    };
    h.mat('steel').tube(run(0.42, 0.012), 0.022, 8);
    h.mat('steel', 0.8).tube(run(0.62, 0.006), 0.011, 6);
    h.mat('steel').tube(run(0.7, 0.006), 0.011, 6);
    h.mat('steel').tube(run(0.78, 0.006), 0.009, 6);
    h.loom(
      run(0.26, 0.007).map((p, i) => [p[0], p[1] + (i % 2) * 0.012, p[2]]),
      0.018,
      5,
      { k: 2, n: 3 },
    );
    for (let i = 1; i < n; i++) {
      const p = L(mix(x0, x1, i / n) + 0.06, c0 + 0.004, 0.55);
      h.mat('blue').box(p[0], p[1], p[2], 0.02, 0.16, 0.05);
    }
    for (const x of [6.2, 9.8, 15, 19.6]) {
      if (x < x0 || x > x1) continue;
      const p = L(x, c0 + 0.014, 0.42);
      h.mat('aluD').box(p[0], p[1], p[2], 0.2, 0.15, 0.16, 0.1);
      h.mat('steel').cyl(add(p, [0.07, 0, 0.05]), add(p, [0.07, -0.16, 0.75]), 0.024, 8);
      h.mat('strut').ext(Gr.IB(0.09, 0.2), add(p, [0, -0.2, -0.05]), add(p, [0, -0.42, 1.25]), [0, 1, 0], { cap: 1 });
    }
    h.fx = null;
  };
  /* under a spoiler: a shallow well with ribs, two rams, pipes */
  Jx.well = (k, [x0, x1, c0, c1]) => {
    const h = new Hd.Hard(k),
      n = Math.max(2, Math.round((x1 - x0) / 0.6)),
      th = (x, u) => Math.min(0.3, (sk(x, u, 1)[1] - sk(x, u, 0)[1]) * 0.62),
      L = (x, u, t) => {
        const a = sk(x, u, 1);
        return [x, a[1] - 0.006 - th(x, u) * (1 - t), a[2]];
      };
    h.fx = (p, q) => [q[1] > 0.6 ? 0.5 : 0.62, 0];
    const S = (a, b, c, d) => h.mat('grey', 0.68).sheet(a, b, c, d);
    for (let i = 0; i < n; i++) {
      const a = mix(x0, x1, i / n),
        b = mix(x0, x1, (i + 1) / n);
      S(L(a, c1, 0), L(b, c1, 0), L(b, c0, 0), L(a, c0, 0));
      S(L(b, c0, 0), L(a, c0, 0), L(a, c0, 1), L(b, c0, 1));
      S(L(a, c1, 0), L(b, c1, 0), L(b, c1, 1), L(a, c1, 1));
      if (i) h.mat('grey', 0.55).ext(Gr.IB(0.045, 0.07), L(a, c0, 0), L(a, c1, 0), [0, 1, 0], {});
    }
    S(L(x0, c1, 0), L(x0, c0, 0), L(x0, c0, 1), L(x0, c1, 1));
    S(L(x1, c0, 0), L(x1, c1, 0), L(x1, c1, 1), L(x1, c0, 1));
    const m = (u, t) => [0.03, 0.35, 0.65, 0.97].map((f) => L(mix(x0, x1, f), mix(c0, c1, u), t));
    h.mat('steel', 0.8).tube(m(0.24, 0.24), 0.012, 6);
    h.mat('steel').tube(m(0.3, 0.24), 0.012, 6);
    h.loom(m(0.4, 0.22), 0.015, 5, { k: 4, n: 3 });
    for (const f of [0.5]) {
      const a = L(mix(x0, x1, f), mix(c0, c1, 0.08), 0.28);
      for (const s of [-0.075, 0.075]) h.mat('strut').box(a[0] + s, a[1] - 0.02, a[2], 0.024, 0.14, 0.16, 0.2);
      h.mat('aluD').box(a[0] + 0.32, a[1] - 0.02, a[2] + 0.12, 0.2, 0.09, 0.16, 0.15);
      h.mat('steel').word(1, [a[0] + 0.32, a[1] + 0.028, a[2] + 0.12], [1, 0, 0], [0, 0, -1], 0.12);
      h.pipe(
        [add(a, [0.05, 0.03, 0.1]), add(a, [0.12, 0.05, 0.12]), L(a[0] + 0.14, mix(c0, c1, 0.25), 0.24)],
        0.009,
        'steel',
        { n: 5 },
      );
    }
    const o = Hd.static(h.geo());
    o.material = Hd.mat(1);
    o.castShadow = false;
    return o;
  };
  /* rails a slat runs out on, with the hot air pipe behind it: they move with it and slide back into the wing */
  Jx.track = (k, a, b) => {
    const { lin, wy } = Jet.lib,
      h = new Hd.Hard(k);
    for (let x = a + 0.5; x < b - 0.2; x += 1.3) {
      const z = lin(x, 1);
      h.mat('alu', 0.8).ext(Gr.IB(0.05, 0.1), [x, wy(x) + 0.0, z + 0.04], [x, wy(x) + 0.12, z + 0.75], [0, 1, 0], {
        cap: 1,
      });
      h.mat('steel').cyl([x - 0.05, wy(x) + 0.05, z + 0.3], [x + 0.05, wy(x) + 0.05, z + 0.3], 0.025, 8);
    }
    h.mat('foil').cyl(
      [a + 0.3, wy(a + 0.3) - 0.01, lin(a + 0.3, 1) + 0.1],
      [b - 0.3, wy(b - 0.3) - 0.01, lin(b - 0.3, 1) + 0.1],
      0.035,
      7,
    );
    const o = Hd.static(h.geo());
    o.material = Hd.mat(1);
    o.castShadow = false;
    Jx.O.near.push(o);
    return o;
  };
  /* what carries the flaps, in its long pointed shell */
  /* rear: the half that hangs on the flap and goes down with it; o: where the flap stands */
  Jx.canoe = (k, x, rear, o) => {
    const { lin, wy } = Jet.lib,
      n = 14,
      m = 18,
      p = [],
      I = [],
      z0 = lin(x, 1) + lin(x, 2) * 0.5,
      l = lin(x, 2) * 0.24 + 3.3;
    for (let i = 0; i <= n; i++) {
      const t = rear ? mix(0.5, 1, i / n) : mix(0, 0.52, i / n),
        f = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.62) * (1 - 0.1 * t),
        z = z0 + t * l,
        zz = Math.min(z, lin(x, 1) + lin(x, 2) * 0.985),
        y = Gr.wsk(x, zz, 0) - Math.max(0, z - zz) * 0.1;
      for (let j = 0; j <= m; j++) {
        const a = (j / m) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          q = Math.pow(Math.abs(c), 0.8) * Math.sign(c);
        p.push(k * (x + s * 0.27 * f), y - 0.24 * f * (t > 0.86 ? 0.8 : 1) + q * 0.36 * f + 0.06, z);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const o = i * (m + 1) + j,
          q = [o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1];
        I.push(...(k > 0 ? q : q.reverse()));
      }
    if (o) for (let i = 0; i < p.length; i += 3) ((p[i] -= o.x), (p[i + 1] -= o.y), (p[i + 2] -= o.z));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  /* ---------- engines ---------- */
  const spiral = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#2b3034';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.fillStyle = '#eef0f0';
    g.beginPath();
    for (let a = 0; a < 4.7; a += 0.05) g.lineTo(Math.cos(a) * (6 + a * 23), Math.sin(a) * (6 + a * 23));
    for (let a = 4.7; a > 0; a -= 0.05)
      g.lineTo(Math.cos(a) * (6 + a * 23 - 4 - a * 4.4), Math.sin(a) * (6 + a * 23 - 4 - a * 4.4));
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  /* one blade: thin, wide in the middle, twisted from root to tip. r0..r1, chord, twist */
  const vane = (h, a, r0, r1, z, c0, c1, t0, t1, n = 6, m = 2, th = 0.014) => {
    for (const s of [1, -1]) {
      const id = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          r = mix(r0, r1, u),
          c = mix(c0, c1, u) * (1 + 0.22 * Math.sin(u * Math.PI)),
          t = mix(t0, t1, u),
          row = [];
        for (let j = 0; j <= m; j++) {
          const v = j / m - 0.5,
            b = Math.sin((j / m) * Math.PI) * th * (1 - 0.6 * u),
            /* along the chord: round (x) and back (z) */ x = Math.sin(t) * v * c + s * b * Math.cos(t),
            w = Math.cos(t) * v * c - s * b * Math.sin(t) + 0.05 * u * u,
            A = a + x / r;
          row.push(
            h.v(
              [Math.sin(A) * r, Math.cos(A) * r, z + w],
              nrm([Math.cos(A) * Math.cos(t) * s, -Math.sin(A) * Math.cos(t) * s, -Math.sin(t) * s]),
            ),
          );
        }
        id.push(row);
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          s > 0
            ? h.q(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j])
            : h.q(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
    }
  };
  Jx.vane = vane;
  Jx.fan = () => {
    const h = new Hd.Hard(),
      N = 34;
    h.k = 6;
    h.fx = (p) => [mix(1, 0.22, ss(-0.09, 0.12, p[2])) * mix(0.55, 1, ss(0.35, 0.8, Math.hypot(p[0], p[1]))), 0];
    for (let i = 0; i < N; i++) {
      h.mat('ti', 0.86 + (i % 3) * 0.1);
      vane(h, (i / N) * TAU, 0.34, 1.155, 0, 0.19, 0.27, 0.35, 1.0);
      /* the snubber that keeps the blades apart */
      const a = ((i + 0.5) / N) * TAU;
      h.block(
        [Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0],
        [Math.cos(a) * 0.076, -Math.sin(a) * 0.076, 0],
        [Math.sin(a) * 0.008, Math.cos(a) * 0.008, 0],
        [0, 0, 0.03],
        0,
      );
    }
    h.mat('dark').rev(
      [0, 0, -0.1],
      [0, 0, 0.3],
      [
        [0, 0.33],
        [0.3, 0.38],
      ],
      26,
    );
    return h.geo();
  };
  /* what stands behind the fan and under the cowls: guide vanes, casing with rings, gearbox, pipes, looms. Engine axes */
  const guide = (h) => {
    for (let i = 0; i < 30; i++) {
      h.mat('aluD', 0.8);
      vane(h, (i / 30) * TAU, 0.6, 1.17, 0.85, 0.24, 0.26, -0.35, -0.2, 2, 1, 0.004);
    }
    h.mat('dark', 0.6).rev(
      [0, 0, 0.5],
      [0, 0, 1],
      [
        [0, 0],
        [0, 0.6],
        [0.4, 0.66],
      ],
      28,
    );
    /* first stage of the compressor behind it */
    for (let i = 0; i < 26; i++)
      (h.mat('ti', 0.6), vane(h, (i / 26) * TAU, 0.36, 0.6, 0.42, 0.1, 0.12, 0.7, 0.9, 1, 1, 0.003));
  };
  const core = (h) => {
    const R = RNG(12);
    h.mat('aluD').rev(
      [0, 0, 0.6],
      [0, 0, 4],
      [
        [0, 0.62],
        [0.3, 0.66],
        [0.32, 0.72],
        [0.38, 0.72],
        [0.4, 0.62],
        [0.8, 0.56],
        [0.82, 0.64],
        [0.88, 0.64],
        [0.9, 0.55],
        [1.3, 0.6],
        [1.32, 0.68],
        [1.4, 0.68],
        [1.42, 0.62],
        [1.9, 0.66],
      ],
      18,
    );
    /* ring of the fan case */
    h.mat('alu').rev(
      [0, 0, -2.1],
      [0, 0, 1],
      [
        [0, 1.215],
        [0.02, 1.29],
        [0.06, 1.29],
        [0.08, 1.225],
        [0.7, 1.225],
        [0.72, 1.3],
        [0.77, 1.3],
        [0.8, 1.225],
        [1.5, 1.215],
      ],
      26,
    );
    for (const z of [-2.06, -1.36])
      for (let i = 0; i < 14; i++)
        h.mat('steel').bolt(
          [Math.sin((i / 14) * TAU) * 1.262, Math.cos((i / 14) * TAU) * 1.262, z - 0.02],
          [0, 0, -1],
          0.012,
        );
    /* gearbox below with starter, pumps, generator */
    h.mat('alu').box(0, -1.24, -1.0, 0.75, 0.13, 0.32, 0.1);
    for (const [x, r, l, c] of [
      [-0.28, 0.075, 0.26, 'aluD'],
      [-0.08, 0.06, 0.2, 'ti'],
      [0.12, 0.085, 0.3, 'grey'],
      [0.31, 0.055, 0.18, 'cad'],
    ])
      h.mat(c).rev(
        [x, -1.27, -0.85],
        [x, -1.27, 1],
        [
          [0, r * 0.8],
          [0.03, r],
          [l * 0.6, r],
          [l * 0.62, r * 0.8],
          [l, r * 0.75],
          [l, 0],
        ],
        12,
      );
    const co = ['steel', 'hydB', 'steel', 'hydY', 'brass', 'steel', 'hydG'];
    for (let i = 0; i < 11; i++) {
      const a = R() * TAU,
        b = a + (R() - 0.5) * 1.6,
        f = (t, r, z) => [Math.sin(t) * r, Math.cos(t) * r, z];
      h.pipe(
        [
          f(a, 1.24, -1.9 + R() * 0.3),
          f(a, 1.26, -1.2),
          f(mix(a, b, 0.5), 1.26, -0.95),
          f(b, 1.25, -0.7),
          f(b, 1.2, -0.2),
        ],
        0.01 + R() * 0.012,
        co[i % 7],
        { band: ['yellow', 'red', 'hydB'][i % 3], n: 5 },
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = R() * TAU,
        b = a + (R() - 0.5) * 1.2,
        f = (t, r, z) => [Math.sin(t) * r, Math.cos(t) * r, z];
      h.pipe(
        [f(a, 0.68, 0.7), f(a, 0.72, 1.2), f(b, 0.74, 1.6), f(b, 0.7, 2.3)],
        0.012 + R() * 0.014,
        co[(i * 3) % 7],
        { n: 5 },
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.6 + i * 1.2,
        P = [];
      for (let j = 0; j <= 5; j++)
        P.push([Math.sin(a + j * 0.12) * 1.25, Math.cos(a + j * 0.12) * 1.25, -1.9 + j * 0.34]);
      h.loom(P, 0.022, 7, { k: 3, n: 3 });
    }
    /* burners */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      h.mat('hot').cyl(
        [Math.sin(a) * 0.6, Math.cos(a) * 0.6, 1.62],
        [Math.sin(a) * 0.76, Math.cos(a) * 0.76, 1.56],
        0.03,
        7,
      );
      h.mat('steel').tube(
        [
          [Math.sin(a) * 0.76, Math.cos(a) * 0.76, 1.56],
          [Math.sin(a + 0.12) * 0.8, Math.cos(a + 0.12) * 0.8, 1.5],
          [Math.sin(a + 0.26) * 0.76, Math.cos(a + 0.26) * 0.76, 1.56],
        ],
        0.007,
        4,
      );
    }
  };
  const pod = (h, inr) => {
    /* strake on the shoulder, probes in the mouth, latches, drain, slots of the reverser */
    const f = (t, r, z) => [Math.sin(t) * r, Math.cos(t) * r, z],
      a = inr ? 0.95 : -0.95;
    h.mat('white').plate(
      f(a, 1.43, -1.9),
      [0, 0, 1],
      [Math.sin(a), Math.cos(a), 0],
      [
        [0, 0],
        [1.1, 0.02],
        [1.0, 0.2],
        [0.72, 0.21],
      ],
      [],
      0.014,
    );
    h.mat('steel').cyl(f(0.3, 1.2, -2.3), f(0.3, 1.08, -2.32), 0.014, 7);
    h.cyl(f(-0.5, 1.2, -2.2), f(-0.5, 1.1, -2.2), 0.012, 7);
    for (let i = 0; i < 5; i++)
      h.mat('steel').block(
        f(Math.PI, 1.487 - i * 0.004, -2.0 + i * 0.52),
        [0.055, 0, 0],
        [0, 0.008, 0],
        [0, 0, 0.024],
        0,
      );
    h.mat('dark').cyl(f(Math.PI, 1.38, 0.3), f(Math.PI, 1.55, 0.42), 0.018, 7);
    h.mat('black', 1.5).rev(
      [0, 0, 0.47],
      [0, 0, 1],
      [
        [0, 1.432],
        [0.0, 1.41],
        [0.02, 1.41],
        [0.02, 1.43],
      ],
      40,
    );
    h.word(10, f(Math.PI - 0.5, 1.488, -1.4), [Math.cos(Math.PI - 0.5), -Math.sin(Math.PI - 0.5), 0], [0, 0, 1], 0.24);
    h.word(15, f(Math.PI + 0.7, 1.486, -1.3), [-Math.cos(0.7), Math.sin(Math.PI + 0.7) * -1, 0], [0, 0, 1], 0.2);
    /* nozzle: rings, plug seams */
    h.mat('hot', 0.8).rev(
      [0, 0, 2.95],
      [0, 0, 4],
      [
        [0, 0.64],
        [0.02, 0.665],
        [0.06, 0.655],
        [0.1, 0.615],
      ],
      32,
    );
    for (let i = 0; i < 8; i++)
      h.mat('hot', 0.55).block(
        f((i / 8) * TAU, 0.49, 2.62),
        [Math.cos((i / 8) * TAU) * 0.007, -Math.sin((i / 8) * TAU) * 0.007, 0],
        [Math.sin((i / 8) * TAU) * 0.07, Math.cos((i / 8) * TAU) * 0.07, 0],
        [0, 0, 0.16],
        0,
      );
  };
  /* fan, vanes, core and fittings of one engine. p: its part, f: what turns */
  Jx.engine = (p, f, x, y, z, i) => {
    Jx.gF ??= Jx.fan();
    Jx.gS ??= (() => {
      const g = new THREE.LatheGeometry(
          [
            [0.345, 0.02],
            [0.33, -0.08],
            [0.26, -0.26],
            [0.15, -0.41],
            [0.06, -0.49],
            [0, -0.51],
          ].map((a) => new THREE.Vector2(...a)),
          32,
        ).rotateX(Math.PI / 2),
        P = g.attributes.position,
        U = g.attributes.uv;
      for (let k = 0; k < P.count; k++) U.setXY(k, 0.5 + P.getX(k) / 0.7, 0.5 + P.getY(k) / 0.7);
      return Jet.lib.white(g);
    })();
    const M = Jet.M;
    M.spin ??= Jet.lib.patch(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        map: spiral(),
        roughness: 0.35,
        metalness: 0.2,
        clearcoat: 0.5,
        side: THREE.DoubleSide,
      }),
    );
    const fan = Hd.static(Jx.gF),
      sp = new THREE.Mesh(Jx.gS, M.spin);
    sp.castShadow = sp.receiveShadow = true;
    sp.userData.fz = 1;
    fan.castShadow = false;
    fan.rotation.z = sp.rotation.z = i * 1.7;
    f.add(fan, sp);
    /* the rest does not turn */
    const at = (g, k) => {
      const o = Hd.static(g);
      o.position.set(x, y, z);
      o.castShadow = false;
      p.add(o);
      (Jx.O[k] ??= []).push(o);
      return o;
    };
    if (!Jx.gG) {
      let h = new Hd.Hard();
      guide(h);
      h.mat('dark', 0.3).rev(
        [0, 0, 1.15],
        [0, 0, 2],
        [
          [0, 1.2],
          [0, 0],
        ],
        24,
      );
      Jx.gG = h.geo();
      h = new Hd.Hard();
      core(h);
      Jx.gC = h.geo();
      for (const q of [0, 1]) {
        h = new Hd.Hard();
        pod(h, q);
        Jx['gP' + q] = h.geo();
      }
    }
    at(Jx.gG, 'near').position.z = z - 2.05;
    const c = at(Jx.gC, 'deep');
    c.userData.deep = 1;
    at(Jx['gP' + (x > 0 ? 0 : 1)], 'near');
  };
  Jx.O = { near: [], deep: [] };
  /* ---------- put on ---------- */
  Jx.make = (P) => {
    let nt = 0;
    const put = (k, h, fx) => {
      nt += h.tris;
      const o = Hd.static(h.geo());
      if (fx) o.material = Hd.mat(1);
      o.castShadow = false;
      P[k].add(o);
      Jx.O.near.push(o);
    };
    ['fusF', 'fusM', 'fusA'].forEach((k, i) => {
      const h = new Hd.Hard();
      hull(h, i);
      put(k, h);
    });
    for (const [s, k] of [
      ['L', -1],
      ['R', 1],
    ]) {
      let h = new Hd.Hard(k);
      wing(h, 3.6, 16.4, 0);
      for (const f of [0, 1]) cove(h, FLAPS[f]);
      put('wi' + s, h, 1);
      h = new Hd.Hard(k);
      cove(h, FLAPS[2]);
      wing(h, 16.4, 31.6, 1);
      put('wo' + s, h, 1);
      /* tail: wicks and hinge covers of the elevator */
      h = new Hd.Hard(k);
      for (let x = 4; x < 11; x += 0.9) wick(h, [x, 1.55 + x * 0.12, 35.2 + (x - 2) * 0.233], [0, 0, 1], 0.2);
      for (const x of [3.2, 5.6, 8])
        h.mat('wingP').rev(
          [x, 1.38 + x * 0.12, 27.4 + (x - 2) * 0.8 + (7.8 - (x - 2) * 0.567) * 0.55],
          [x, 1.42 + x * 0.12, 27.4 + (x - 2) * 0.8 + (7.8 - (x - 2) * 0.567) * 0.93],
          [
            [0, 0],
            [0.3, 0.07],
            [0.9, 0.085],
            [1.8, 0],
          ],
          10,
          { smooth: true },
        );
      put('st' + s, h);
    }
    const h = new Hd.Hard();
    for (let y = 6; y < 13.4; y += 1) wick(h, [0, y, 35.3 + (y - 4.2) * 0.315], [0, 0, 1], 0.2);
    put('fin', h);
    Jx.tris = nt;
  };
  /* every picture: what is too small to be seen from there is left out */
  Jx.pose = (d) => {
    const n = d < 140,
      dp = d < 260 && Dm.open > 0;
    if (Jx.v === n + dp * 2) return;
    Jx.v = n + dp * 2;
    for (const o of Jx.O.near) o.visible = n;
    for (const o of Jx.O.deep) o.visible = dp;
  };
  void len;
  void lp;
}
