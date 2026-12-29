/* The green of the city, as one sees it from the air: rows along every avenue, trees in the lawns, squares and yards of the blocks.
   Positions follow the street plan (City.plan) and the pattern of the ground shader in city.js, houses are left free.
   Far away a tree is one quad that always faces the camera. */
const Gn = { n: 0 };
{
  /* all that the trees need. This function is also sent to other cores as text, so it may use nothing from outside but what comes in E */
  const grow = (E) => {
    const { bins, thin, top, plan, cls, bare, clear, clamp, SN, HX, HS, CH, CN } = E;
    const fr = (v) => v - Math.floor(v);
    /* h1 of the shaders */
    const h1 = (x, y) => {
      let a = fr(x * 0.1031),
        b = fr(y * 0.1031),
        c = fr(x * 0.1031);
      const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
      a += d;
      b += d;
      c += d;
      return fr((a + b) * c);
    };
    /* only for what is worked out here; whole numbers are five times as quick as a sine */
    const hs = (a, b) => {
      let h = Math.imul((a * 64) | 0, 0x9e3779b1) ^ Math.imul((b * 64) | 0, 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
      h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const boxed = (x, z, m) => {
      const i0 = ((x - 45 - HX) / CH) | 0,
        i1 = ((x + 45 - HX) / CH) | 0,
        j0 = ((z - 45 - HX) / CH) | 0,
        j1 = ((z + 45 - HX) / CH) | 0;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const B = bins[j * CN + i];
          if (!B) continue;
          for (let k = 0; k < B.length; k += 9) {
            const dx = x - B[k],
              dz = z - B[k + 1];
            if (dx > 90 || dx < -90 || dz > 90 || dz < -90) continue;
            /* out of reach whichever way it stands */
            const far = (B[k + 2] + B[k + 3]) / 2 + m * 1.5;
            if (dx > far || dx < -far || dz > far || dz < -far) continue;
            const c = Math.cos(B[k + 5]),
              s = Math.sin(B[k + 5]);
            if (Math.abs(c * dx + s * dz) < B[k + 2] / 2 + m && Math.abs(-s * dx + c * dz) < B[k + 3] / 2 + m)
              return true;
          }
        }
      return false;
    };
    const free = (x, z) => cls(x, z) === 1 && !bare?.(x, z, 3) && !clear(x, z);
    /* the trees of the districts in rows j0 to j1, always in the same order. add(x, z, height, radius, seed) */
    const rows = (j0, j1, add) => {
      let n = 0;
      for (let sj = j0; sj < j1; sj++) {
        for (let si = 0; si < SN; si++) {
          const g = plan(si, sj);
          if (!g) continue;
          const { X, Z, r, bw, bd } = g,
            key = sj * SN + si;
          /* along the avenues: the same places as in street.js */
          for (const e of g.nb) {
            const dx = e[1],
              dz = -e[0],
              el = 11.5,
              ox = X + e[0] * (e[2] - el),
              oz = Z + e[1] * (e[2] - el);
            let t0 = -1e9,
              t1 = 1e9;
            for (const f of g.nb) {
              if (f === e) continue;
              const c = f[2] - el - ((ox - X) * f[0] + (oz - Z) * f[1]),
                k = dx * f[0] + dz * f[1];
              if (Math.abs(k) < 1e-6) {
                if (c < 0) t1 = -1e9;
                continue;
              }
              const t = c / k;
              k > 0 ? (t1 = Math.min(t1, t)) : (t0 = Math.max(t0, t));
            }
            if (t1 - t0 < 20) continue;
            /* at the edge of the map an avenue may have no neighbour to end at. It is followed where the map is and no further: nothing is planted
               beyond it, and two such avenues were followed for a million kilometres each, two thirds of the time this whole function took */
            let lo = -1e9;
            for (const [p, d] of [
              [ox, dx],
              [oz, dz],
            ]) {
              if (!d) continue;
              const a = (HX - 99 - p) / d,
                b = (HX + HS + 99 - p) / d;
              lo = Math.max(lo, Math.min(a, b));
              t1 = Math.min(t1, Math.max(a, b));
            }
            /* not every avenue has trees */
            if (hs(Math.round((X + e[0] * e[2]) / 30) + 9, Math.round((Z + e[1] * e[2]) / 30)) > (g.lvl ? 0.85 : 0.5))
              continue;
            /* one avenue in five is planted with cherries */
            const ch = hs(Math.round((X + e[0] * e[2]) / 30), Math.round((Z + e[1] * e[2]) / 30)) < 0.18;
            let i = t0 === -1e9 ? Math.max(0, Math.ceil((lo - t0 - 9) / 8)) : 0;
            for (let t = t0 + 9 + i * 8; t < t1 - 6; t += 8, i++) {
              if (i % 4 === 0 || hs(key + i, e[2]) > 0.74 * thin + 0.05) continue;
              const x = ox + dx * t,
                z = oz + dz * t;
              if (!free(x, z)) continue;
              add(
                x,
                z,
                (ch ? 5 : 6.2) + hs(i, key) * 3.4,
                (ch ? 2.7 : 2.4) + hs(i, key + 4) * 1.2,
                (ch ? 2 : 0) + hs(i * 3.1, key) * 0.99,
              );
              n++;
            }
          }
          /* and in the blocks */
          const Mu = Math.ceil(700 / bw),
            Mv = Math.ceil(700 / bd),
            leafy = 0.55 + 0.75 * hs(si * 1.7, sj * 2.3);
          for (let q = -Mv; q < Mv; q++)
            for (let p = -Mu; p < Mu; p++) {
              const m = g.warp((p + 0.5) * bw, (q + 0.5) * bd);
              if (g.edge(m[0], m[1]) < 8 || cls(X + m[0], Z + m[1]) !== 1) continue;
              const bh = h1(p + Math.floor(r * 613), q + Math.floor(r * 613)),
                put = (u, v, h, R, sd) => {
                  const w = g.warp(u, v),
                    x = X + w[0],
                    z = Z + w[1];
                  if (g.edge(w[0], w[1]) < 16 || !free(x, z) || boxed(x, z, R * 0.55)) return;
                  add(x, z, h, R, sd);
                  n++;
                },
                s = key * 7 + p * 31 + q * 57;
              const bl = h1(p * 1.7 + Math.floor(r * 419), q * 1.7 + Math.floor(r * 419));
              if (bh > top[g.lvl] && bl < 0.4) {
                /* a paved square: one in each round bed */
                for (let a = Math.floor((p * bw) / 26); a <= Math.ceil(((p + 1) * bw) / 26); a++)
                  for (let b = Math.floor((q * bd) / 22); b <= Math.ceil(((q + 1) * bd) / 22); b++) {
                    const u = (a + 0.5) * 26,
                      v = (b + 0.5) * 22;
                    if (u < p * bw + 7 || u > (p + 1) * bw - 7 || v < q * bd + 7 || v > (q + 1) * bd - 7) continue;
                    if (hs(a * 5, b * 3) > 0.7) continue;
                    put(u, v, 7 + 3 * hs(a, b), 3.6 + 1.2 * hs(b, a), hs(a * 3, b) * 0.9);
                  }
                continue;
              }
              if (bh > top[g.lvl]) {
                /* long planters */
                if (bl < 0.74)
                  for (let b = Math.floor((q * bd) / 19); b <= Math.ceil(((q + 1) * bd) / 19); b++)
                    for (let u = p * bw + 11; u < (p + 1) * bw - 9; u += 9.5) {
                      const v = (b + 0.5) * 19;
                      if (v < q * bd + 8 || v > (q + 1) * bd - 8 || fr(u / 34) > 0.68 || hs(u, b) > 0.62) continue;
                      put(u, v, 5 + 2.5 * hs(u, b + 3), 2.3 + hs(u, b + 5), hs(u, b + 7) * 0.9);
                    }
                continue;
              }
              /* hedgerows of the lots, then groups on the lawn */
              const N = Math.round(((bw * bd) / (bh < 0.3 ? 1500 : 820)) * leafy * thin);
              const sak = hs(s, 3) < 0.13;
              for (let i = 0; i < N; i++) {
                const rim = hs(s + i, 11) < 0.55,
                  a = hs(s + i, 5),
                  b = hs(s + i, 7);
                let u = a,
                  v = b;
                if (rim) {
                  const w = hs(s + i, 13);
                  if (w < 0.3) u = 6.5 / bw;
                  else if (w < 0.6) u = 1 - 6.5 / bw;
                  else if (w < 0.8) v = 6.5 / bd;
                  else v = 1 - 6.5 / bd;
                }
                const big = hs(s + i, 17);
                put(
                  (p + clamp(u, 0.06, 0.94)) * bw,
                  (q + clamp(v, 0.08, 0.92)) * bd,
                  sak ? 5.5 + big * 3 : 5 + big * 6.5,
                  sak ? 3 + big * 1.8 : 2.4 + big * 2.6,
                  (sak ? 2 : 0) + hs(s + i, 19) * 0.99,
                );
              }
            }
        }
      }
      return n;
    };
    return { hs, boxed, free, rows };
  };
  /* ---------- the trees are planted by other cores ----------
     The same functions with the same numbers, two rows of districts at a time, put together in the old order, while the page goes on with the
     landmarks. Wherever this can't be had (a page that may not start workers, few cores, an error, 10 s without a word) nothing has been
     planted yet, and the page does it. */
  const far = function (T) {
    let rows, HX, CH, CN;
    self.onmessage = ({ data: d }) => {
      try {
        if (d.mask) {
          ({ HX, CH, CN } = d);
          Math.hypot = T.hypot(Math.hypot);
          const cls = T.cls(HX, d.HS, d.MN, d.mask);
          rows = T.grow({ ...d, bins: T.sorted(d), cls, clamp: T.clamp, plan: T.plan(d.seeds, d.SN, { cls }, T.ss(T.clamp)), clear: T.clear({ P0: d.P0 }), bare: T.bareOf(...d.site) }).rows;
          return;
        }
        const L = [],
          out = [],
          n = rows(d.j0, d.j1, (x, z, h, r, sd) => (L[(((z - HX) / CH) | 0) * CN + (((x - HX) / CH) | 0)] ??= []).push(x, z, h, r, sd));
        L.forEach((a, k) => out.push([k, Float32Array.from(a)]));
        self.postMessage({ j0: d.j0, n, out }, out.map((q) => q[1].buffer));
      } catch (e) {
        self.postMessage({ err: String(e?.stack || e).slice(0, 300) });
      }
    };
  };
  /* all houses as they stand now, in one list, and where each chunk begins */
  const listed = (bins, CN) => {
    const at = new Int32Array(CN * CN + 1);
    for (let k = 0; k < CN * CN; k++) at[k + 1] = at[k] + (bins[k]?.length || 0);
    const houses = new Float64Array(at[CN * CN]);
    bins.forEach((b, k) => houses.set(b, at[k]));
    return { houses, at };
  };
  Gn.list = listed;
  const sorted = ({ houses, at }) => {
    const bins = [];
    for (let k = 0; k < at.length - 1; k++) if (at[k + 1] > at[k]) bins[k] = houses.subarray(at[k], at[k + 1]);
    return bins;
  };
  const hands = (E, put) =>
    new Promise((done) => {
      const nc = navigator.hardwareConcurrency || 2,
        { SN, CN } = E,
        W = [],
        got = [];
      if (nc < 4 || typeof Worker === 'undefined' || !City.bareOf || /[?&]nohands/.test(location.search)) return done(null);
      let url = null,
        dog = 0,
        next = 0,
        left = 0,
        over = !1;
      const end = (v, e) => {
          if (over) return;
          over = !0;
          clearTimeout(dog);
          for (const w of W) w.terminate();
          if (url) URL.revokeObjectURL(url);
          if (e) console.warn('trees: planted in the page', e?.message || e);
          done(v);
        },
        stop = (e) => end(null, e || 'error'),
        wait = () => {
          clearTimeout(dog);
          dog = setTimeout(stop, 10000, 'no word');
        };
      try {
        /* what the functions take from round them comes in as names */
        const T = `{grow:${grow},sorted:${sorted},clamp:${clamp},ss:(clamp)=>(${ss}),hypot:(slow)=>(${Math.hypot}),cls:(HX,HS,MN,mask)=>(${City.cls}),plan:(seeds,SN,City,ss)=>(${City.plan}),clear:(Vs)=>(${Vs.clear}),bareOf:${City.bareOf}}`;
        url = URL.createObjectURL(new Blob([`'use strict';(${far})(${T})`], { type: 'text/javascript' }));
        const job = { mask: City.mask, MN: City.MN, seeds: City.seeds, houses: E.houses, at: E.at, thin: E.thin, top: E.top, SN, HX, HS, CH, CN, P0: { ...Vs.P0 }, site: City.site },
          STEP = 2,
          jobs = Math.ceil(SN / STEP);
        left = jobs;
        const give = (w) => {
          if (next < jobs) w.postMessage({ j0: next * STEP, j1: Math.min(SN, ++next * STEP) });
        };
        for (let i = 0; i < Math.min(6, nc >> 1); i++) {
          const w = new Worker(url);
          W.push(w);
          w.onerror = (e) => {
            e.preventDefault?.();
            stop(e);
          };
          w.onmessageerror = stop;
          w.onmessage = ({ data: d }) => {
            if (over) return;
            if (d.err) return stop(d.err);
            wait();
            got[d.j0 / STEP] = d;
            give(w);
            if (--left) return;
            let n = 0;
            for (const g of got) {
              n += g.n;
              for (const [k, a] of g.out) put(k, a);
            }
            end(n);
          };
          w.postMessage(job);
          give(w);
          give(w);
        }
        wait();
      } catch (e) {
        stop(e);
      }
    });
  /* bins: the houses by chunk, nine numbers each. add(x, z, height, radius, seed) */
  /* above this number a block is paved; the ground shader has the same table */
  Gn.top = [0.66, 0.5, 0.4, 0.34];
  Gn.make = async (bins, add, breathe, put) => {
    const SN = 58,
      thin = G.level > 1 ? 1 : G.level ? 0.8 : 0.3,
      E = { bins, thin, top: Gn.top, plan: City.plan, cls: City.cls, bare: City.bare, clear: Vs.clear, clamp, SN, HX, HS, CH, CN },
      { hs, boxed, free } = grow(E);
    /* the core of a town has no lawns between its towers: shops, offices and small blocks of flats line the streets, the rest is paved */
    let nb = 0;
    const lots = (g, key, p, q) => {
      const { X, Z, bw, bd, r } = g,
        s = key * 11 + p * 37 + q * 53;
      for (const sv of [-1, 1]) {
        let u = -bw / 2 + 6 + 5 * hs(s, sv + 2),
          i = 0;
        while (u < bw / 2 - 14) {
          const o = s + sv * 101 + i++ * 7,
            w = 12 + 15 * hs(o, 1),
            d = 11 + 11 * hs(o, 2);
          if (u + w > bw / 2 - 5.5) break;
          const cu = (p + 0.5) * bw + u + w / 2,
            cv = (q + 0.5) * bd + sv * (bd / 2 - 6.6 - d / 2);
          u += w + (hs(o, 3) < 0.3 ? 5 + 8 * hs(o, 4) : 0.4);
          if (hs(o, 5) > [0, 0.42, 0.62, 0.72][g.lvl]) continue;
          const a = g.warp(cu, cv),
            x = X + a[0],
            z = Z + a[1],
            an = g.A + a[2];
          if (g.edge(a[0], a[1]) < 17 + w * 0.6 || !free(x, z)) continue;
          const c = Math.cos(an),
            t = Math.sin(an);
          let ok = 1;
          for (let k = 0; k < 16 && ok; k++) {
            const e = ((k & 3) / 3 - 0.5) * w,
              f = ((k >> 2) / 3 - 0.5) * d,
              xx = x + c * e - t * f,
              zz = z + t * e + c * f;
            if (City.cls(xx, zz) !== 1 || boxed(xx, zz, 1.6)) ok = 0;
          }
          if (!ok) continue;
          for (const k of City.keep) if ((x - k[0]) ** 2 + (z - k[1]) ** 2 < (k[2] + 8) ** 2) ok = 0;
          if (!ok) continue;
          const v = hs(o, 6),
            h = [0, 9, 12, 14][g.lvl] + v * v * [0, 16, 28, 44][g.lvl],
            m = hs(o, 8);
          City.add(x, z, w, d, h, an, hs(o, 9), m < 0.3 ? 1 : m < 0.62 ? 2 : m < 0.86 ? 3 : 4);
          nb++;
          if (h > 16 && hs(o, 10) < 0.6) City.add(x + c * w * 0.2, z + t * w * 0.2, 4.4, 3.6, 3, an, 0.4, 7, GY + h);
        }
      }
    };
    for (let sj = 0; sj < SN; sj++) {
      if (sj % 8 === 0) await breathe();
      for (let si = 0; si < SN; si++) {
        const g = City.plan(si, sj);
        if (!g || !g.lvl) continue;
        const Mu = Math.ceil(620 / g.bw),
          Mv = Math.ceil(620 / g.bd);
        for (let q = -Mv; q < Mv; q++)
          for (let p = -Mu; p < Mu; p++) {
            if (!g.ns && p >= -1 && p < 1 && q >= -1 && q < 1) continue;
            const m = g.warp((p + 0.5) * g.bw, (q + 0.5) * g.bd);
            if (g.edge(m[0], m[1]) > 12) lots(g, sj * SN + si, p, q);
          }
      }
    }
    Gn.nb = nb;
    Object.assign(E, listed(bins, CN));
    /* City.build waits for this (main.js) */
    Gn.ready = hands(E, put).then(async (m) => {
      Gn.n = m ?? 0;
      if (m !== null) return;
      const { rows } = grow({ ...E, bins: sorted(E) });
      for (let sj = 0; sj < SN; sj += 6) {
        await breathe();
        Gn.n += rows(sj, Math.min(sj + 6, SN), add);
      }
    });
  };
  /* the far trees */
  Gn.far = () => {
    const VC = City.shaders.VCOM;
    return G.mat(
      `${VC}attribute vec4 iA;attribute float iS;varying vec3 vC;varying vec2 vQ;varying float vR;uniform vec4 uTr,uNk,uNk2;uniform vec4 uNkB[4];vec4 nkP(vec2 p){if(uNkB[0].w<.5)return uNk;float a=distance(p,uNk.xy),m=uNk2.y*1.15;vec4 r=uNk;for(int i=0;i<4;i++){if(uNkB[i].w<.5)break;float b=distance(p,uNkB[i].xy);if(b<m){m=b;r=uNkB[i];}}return uNk.w>.5&&uNk.z-a>560.&&a<m?uNk:r;}uniform float uNr0,uFr0;
void main(){vec4 uNk=nkP(iA.xy);vec3 b=vec3(iA.x,max(isl4(iA.xy).r,4.),iA.y);float D=distance(b,uCam),f=fract(iS*7.31+iA.x*.013);
 /* they thin out with the distance, those that stay grow a little */float k=smoothstep(uFr0,uNr0*1.2,D);if(D<uNr0||D>uFr0||f>.35+.65*k||uNk.w>.5&&uNk.z>distance(iA.xy,uNk.xy)&&distance(iA.xy,uNk.xy)<uNk2.y*1.05){gl_Position=vec4(2.,2.,2.,1.);return;}
 float h=iA.z*.54,w=iA.w*(1.12+.45*(1.-k)),r=h1(vec2(iS*91.,3.));vec3 e=normalize(b-uCam),s=normalize(vec3(-e.z,0.,e.x)),u=normalize(cross(s,e));if(u.y<0.)u=-u;
 vC=iS>1.5?mix(vec3(.62,.36,.43),vec3(.78,.6,.64),r):r<.55?vec3(.082,.122,.032):r<.8?vec3(.118,.145,.042):r<.93?vec3(.05,.088,.038):vec3(.3,.15,.032);
 vQ=position.xy;vR=f;vec3 c=b+vec3(0.,iA.z*.62,0.);vP=c+s*position.x*w+u*position.y*mix(h,w,min(1.,abs(e.y)*1.2));vN=normalize(s*position.x*.75+u*position.y*.75-e*.55);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `${VC}varying vec3 vC;varying vec2 vQ;varying float vR;void main(){float a=atan(vQ.y,vQ.x),r=length(vQ);if(r>.8+.13*sin(a*5.+vR*40.)+.07*sin(a*11.+vR*90.))discard;vec3 n=normalize(vN);
 float sv=sunVis(vP,vec3(0.,1.,0.)),ao=(.42+.58*smoothstep(-.9,.7,vQ.y))*skyAO(vP,vec3(0.,1.,0.));vec3 al=vC*(.72+.5*vn(vP.xz*.9+vP.y));vec3 c=litv(al,vP,n,ao,sv*(.55+.45*smoothstep(-.8,.4,vQ.y)));c+=al*vec3(1.1,1.2,.45)*uSunC*sv*.04;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, u: { uNr0: { value: 0 }, uFr0: { value: 1 } } },
    );
  };
}
