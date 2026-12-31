/* Extreme weather for the GTA mode: downpour, snow, typhoon, tornado, earthquake, tsunami, and the end of the world.
   Wd.go('quake') starts one, Wd.go('') ends it, Wd.reset() clears everything at once. The panel at the top right of the flying screen
   and the key J pick one; 'surprises' lets them come by themselves. What the shaders know of it: uWx (snow, power cuts, open ground,
   shaking), uWv (wind), uQk (the way the shaking runs), City.crack (cracks in the ground). In the realistic mode nothing of it exists. */
const Wd = { on: '', t: 0, auto: 0, dead: 0 };
{
  const rn = () => Math.random() - 0.5,
    v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    q0 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    LV = G.level,
    UX = G.u.uWx.value,
    UV = G.u.uWv.value,
    UQ = G.u.uQk.value,
    zh = () => document.documentElement.lang[0] === 'z',
    say = (a, b, k = 2) => Ld.say?.([a, b], k),
    news = (k, o) => typeof Nw !== 'undefined' && Nw.ev(k, o);
  /* ================= skies: every weather has a day and a night ================= */
  const PS = G.sky.presets,
    P0 = PS.length,
    lid = (o) => ({ el: 48, az: 205, haze: 9, cov: 0.9, lid: 1, ...o }),
    SKY = {
      rain: [lid({ k: 'rain', rain: 1.9, fog: 150, expo: 0.56, nt: 0.55 }), lid({ k: 'storm', rain: 2.1, fog: 46, expo: 4, nt: 1 })],
      snow: [lid({ k: 'snow', day: 1, fog: 210, expo: 0.36, nt: 0.3, cov: 0.85, tint: [1.12, 1.12, 1.1], glow: [1.12, 1.12, 1.1] }), lid({ k: 'snowN', fog: 84, expo: 3.1, nt: 1, cov: 0.88 })],
      typhoon: [
        lid({ k: 'typhoon', day: 1, rain: 1.7, fog: 92, expo: 0.62, nt: 0.6, cov: 0.94, tint: [0.7, 0.76, 0.74], glow: [0.92, 0.97, 0.9] }),
        lid({ k: 'storm', rain: 1.9, fog: 64, expo: 4, nt: 1, cov: 0.94 }),
      ],
      tornado: [
        lid({ k: 'tornado', day: 1, fog: 40, expo: 0.55, nt: 0.45, cov: 0.93, tint: [0.42, 0.5, 0.47], glow: [1.12, 1.06, 0.84] }),
        lid({ k: 'tornadoN', fog: 34, expo: 3.7, nt: 1, cov: 0.93 }),
      ],
      doom: [
        lid({ k: 'doom', day: 1, fog: 58, expo: 0.62, nt: 0.62, cov: 0.95, tint: [0.36, 0.2, 0.15], glow: [1.5, 0.66, 0.27] }),
        lid({ k: 'doomN', fog: 46, expo: 2.7, nt: 1, cov: 0.95, day: 1, tint: [0.05, 0.022, 0.016], glow: [0.24, 0.075, 0.024] }),
      ],
    };
  for (const k in SKY) SKY[k] = SKY[k].map((p) => (PS.push(p), PS.length - 1));
  let base = -1 /* the sky the player had chosen */,
    fd = null;
  const COLD = () => PS[base < 0 ? G.skyI : base].nt > 0.85;
  /* the lid closes, or opens again, within a few seconds. Half floats are mixed as they are: that is nearly a mixture in stops */
  const fade = (to, l = 7) => {
    if (to === G.skyI && !fd) return;
    const p = PS[to],
      now = { h: G.sky.tex.image.data.slice() },
      u = G.u;
    for (const k of ['uSunC', 'uAmb', 'uSide']) now[k] = u[k].value.clone();
    Object.assign(now, { haze: u.uHaze.value, nt: u.uNt.value, cov: u.uCov.value, ex: G.expo, on: Rn.on, wet: u.uWet.value });
    /* what it will be: set once, read, and put back */
    const i0 = G.skyI;
    G.setSky(to);
    const then = { h: G.sky.tex.image.data.slice() };
    for (const k of ['uSunC', 'uAmb', 'uSide']) then[k] = u[k].value.clone();
    Object.assign(then, { haze: u.uHaze.value, nt: u.uNt.value, cov: u.uCov.value, ex: G.expo, on: Rn.on, wet: u.uWet.value });
    /* the sun moves while nobody can see it */
    const late = p.lid ? u.uSun.value.clone() : null;
    if (late) {
      const el = Math.max(PS[i0].el, PS[i0].k === 'blue' ? 2 : PS[i0].el) * DEG,
        az = PS[i0].az * DEG;
      if (!PS[i0].lid) u.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
      G.shDirty = !1;
    }
    Rn.fade(now.on);
    fd = { a: now, b: then, t: 0, l, to, late, n: 0 };
    mixSky(0);
  };
  const mixSky = (t) => {
    const { a, b } = fd,
      u = G.u,
      d = G.sky.tex.image.data,
      k = (t * 256) | 0;
    for (let i = 0; i < d.length; i++) d[i] = a.h[i] + (((b.h[i] - a.h[i]) * k) >> 8);
    G.sky.tex.needsUpdate = !0;
    for (const q of ['uSunC', 'uAmb', 'uSide']) u[q].value.lerpVectors(a[q], b[q], t);
    u.uHaze.value = mix(a.haze, b.haze, t);
    u.uNt.value = mix(a.nt, b.nt, t);
    u.uCov.value = mix(a.cov, b.cov, t);
    G.expo = Math.exp(mix(Math.log(a.ex), Math.log(b.ex), t));
    u.uWet.value = mix(a.wet, b.wet, t);
  };
  const skyStep = (dt) => {
    if (!fd) return;
    fd.t = Math.min(1, fd.t + dt / fd.l);
    if (fd.t >= 1) {
      const to = fd.to;
      fd = null;
      G.setSky(to);
      return;
    }
    if (fd.n++ % 4 === 0) mixSky(fd.t * fd.t * (3 - 2 * fd.t));
    /* rain begins when the lid is half closed */
    Rn.fade(mix(fd.a.on, fd.b.on, ss(0.45, 1, fd.t)));
  };
  /* the key L: another time of day under the same weather */
  Wd.sky = (i) => {
    if (!Wd.on || !SKY[Wd.on]) return;
    base = i;
    fd = null;
    G.setSky(SKY[Wd.on][COLD() ? 1 : 0]);
  };
  /* ================= sound of its own ================= */
  const Au = { n: null };
  const audio = () => {
    const b = Snd.bus?.();
    if (!b || Au.n) return Au.n;
    const { ac, mas } = b,
      buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate),
      d = buf.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      l = l * 0.97 + rn() * 0.06;
      d[i] = l * 3.2 + rn() * 0.22;
    }
    const ch = (type, f, q) => {
      const s = ac.createBufferSource(),
        g = ac.createGain(),
        w = ac.createBiquadFilter();
      s.buffer = buf;
      s.loop = !0;
      w.type = type;
      w.frequency.value = f;
      w.Q.value = q;
      g.gain.value = 0;
      s.connect(w).connect(g).connect(mas);
      s.start(0, Math.random() * 3);
      return { g: g.gain, f: w.frequency };
    };
    return (Au.n = { ac, mas, howl: ch('bandpass', 420, 2.6), roar: ch('lowpass', 260, 0.7), deep: ch('lowpass', 62, 1.4), hiss: ch('highpass', 2400, 0.4) });
  };
  const hum = (howl, roar, deep, hiss, f = 420) => {
    const n = howl + roar + deep + hiss > 0.002 ? audio() : Au.n;
    if (!n) return;
    const t = n.ac.currentTime,
      s = (p, v) => p.setTargetAtTime(v || 0, t, 0.25);
    s(n.howl.g, howl);
    s(n.howl.f, f);
    s(n.roar.g, roar);
    s(n.deep.g, deep);
    s(n.hiss.g, hiss);
  };
  /* the wail of the sirens on their masts along the coast */
  const wail = (v = 0.09, l = 7) => {
    const n = audio();
    if (!n) return;
    const { ac, mas } = n,
      t = ac.currentTime + 0.05;
    for (const [f, d] of [
      [398, 0],
      [402, 0.23],
      [597, 0.4],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        w = ac.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 0.45, t + d);
      o.frequency.exponentialRampToValueAtTime(f, t + d + 1.9);
      o.frequency.setValueAtTime(f, t + d + l - 2.6);
      o.frequency.exponentialRampToValueAtTime(f * 0.42, t + d + l);
      w.type = 'lowpass';
      w.frequency.value = 900;
      g.gain.setValueAtTime(0, t + d);
      g.gain.linearRampToValueAtTime(v * (f > 500 ? 0.3 : 0.6), t + d + 0.8);
      g.gain.setValueAtTime(v * (f > 500 ? 0.3 : 0.6), t + d + l - 1.6);
      g.gain.linearRampToValueAtTime(0, t + d + l);
      o.connect(w).connect(g).connect(mas);
      o.start(t + d);
      o.stop(t + d + l + 0.1);
    }
  };
  /* a car alarm somewhere in the street: three tunes, fifteen seconds */
  const alarm = (p) => {
    const n = audio(),
      d = p.distanceTo(G.cam.position);
    if (!n || d > 900) return;
    const { ac, mas } = n,
      t = ac.currentTime + 0.05,
      o = ac.createOscillator(),
      g = ac.createGain(),
      w = ac.createBiquadFilter(),
      v = 0.11 / (1 + (d / 90) ** 1.5),
      k = (Math.random() * 3) | 0,
      l = 9 + Math.random() * 7,
      f = 620 + Math.random() * 240;
    o.type = k ? 'square' : 'sawtooth';
    for (let i = 0; i < l * 2; i++) {
      const a = t + i * 0.5;
      if (k === 0) {
        o.frequency.setValueAtTime(f, a);
        o.frequency.linearRampToValueAtTime(f * 1.9, a + 0.46);
      } else if (k === 1) o.frequency.setValueAtTime(i & 1 ? f * 1.33 : f, a);
      else o.frequency.setValueAtTime(f, a);
      g.gain.setValueAtTime(v, a);
      if (k === 2) g.gain.setValueAtTime(0, a + 0.26);
    }
    w.type = 'lowpass';
    w.frequency.value = clamp(4200 - d * 5, 500, 4200);
    o.connect(w).connect(g).connect(mas);
    o.start(t);
    o.stop(t + l);
  };
  /* ================= what flies in the wind ================= */
  /* small models in one mesh; every copy shows only one of them */
  const NT = 9;
  const junk = () => {
    const P = [],
      N = [],
      C = [],
      T = [],
      A = V3(),
      B = V3(),
      n = V3();
    const tri = (a, b, c, col, t) => {
        n.copy(A.subVectors(b, a)).cross(B.subVectors(c, a)).normalize();
        for (const p of [a, b, c]) {
          P.push(p.x, p.y, p.z);
          N.push(n.x, n.y, n.z);
          C.push(...col);
          T.push(t);
        }
      },
      quad = (a, b, c, d, col, t) => (tri(a, b, c, col, t), tri(a, c, d, col, t)),
      box = (x, y, z, w, h, d, col, t, r = 0) => {
        const e = [];
        for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) e.push(V3((i * w) / 2, (j * h) / 2, (k * d) / 2).applyAxisAngle(V3(0, 0, 1), r).add(V3(x, y, z)));
        for (const f of [
          [0, 1, 3, 2],
          [4, 6, 7, 5],
          [0, 4, 5, 1],
          [2, 3, 7, 6],
          [0, 2, 6, 4],
          [1, 5, 7, 3],
        ])
          quad(e[f[0]], e[f[1]], e[f[2]], e[f[3]], col, t);
      },
      rod = (a, b, r, col, t) => {
        const d = b.clone().sub(a),
          s = V3(d.z, d.x, d.y).cross(d).normalize().multiplyScalar(r),
          u = s.clone().cross(d).normalize().multiplyScalar(r);
        for (const [p, q] of [
          [s, u],
          [u, s.clone().negate()],
          [s.clone().negate(), u.clone().negate()],
          [u.clone().negate(), s],
        ])
          quad(a.clone().add(p), a.clone().add(q), b.clone().add(q).multiplyScalar(1), b.clone().add(p), col, t);
      },
      R = RNG(41),
      LF = [
        [0.07, 0.13, 0.03],
        [0.1, 0.16, 0.04],
        [0.05, 0.1, 0.03],
        [0.17, 0.17, 0.05],
      ];
    /* 0, 1: broken boughs with their leaves */
    for (const t of [0, 1]) {
      const br = [0.13, 0.09, 0.06],
        L = t ? 2.6 : 1.5;
      rod(V3(-L / 2, 0, 0), V3(L * 0.12, 0.12, 0.05), 0.035 + 0.02 * t, br, t);
      rod(V3(L * 0.12, 0.12, 0.05), V3(L / 2, 0.02, 0.2), 0.022 + 0.01 * t, br, t);
      for (let i = 0; i < 6 + 5 * t; i++) {
        const u = -0.2 + 0.7 * R(),
          a = V3(u * L, 0.08, 0.03),
          b = a.clone().add(V3(0.2 + R() * 0.45, rn() * 0.9, rn() * 0.9).multiplyScalar(0.6 + 0.5 * t));
        rod(a, b, 0.012, br, t);
        for (let k = 0; k < 7; k++) {
          const p = a.clone().lerp(b, 0.35 + 0.7 * R()),
            s = 0.07 + 0.09 * R(),
            d = V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
            e = V3(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize();
          quad(p, p.clone().addScaledVector(d, s).addScaledVector(e, s * 0.4), p.clone().addScaledVector(d, s * 2.1), p.clone().addScaledVector(d, s).addScaledVector(e, -s * 0.4), LF[(R() * 4) | 0], t);
        }
      }
    }
    /* 2: a sheet of corrugated roofing, bent. 3: a tarpaulin. 4: newspaper */
    const sheet = (t, w, h, nx, ny, f, col) => {
      const g = (i, j) => {
        const u = i / nx - 0.5,
          v = j / ny - 0.5;
        return V3(u * w, f(u, v), v * h);
      };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) quad(g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j), col(i, j), t);
    };
    sheet(2, 0.95, 2.3, 14, 5, (u, v) => 0.04 * Math.sin(u * 44) + 0.7 * v * v + 0.35 * u * v, (i, j) => (j > 3 && i > 8 ? [0.3, 0.14, 0.07] : [0.42, 0.44, 0.45]));
    sheet(3, 2.6, 2.1, 8, 7, (u, v) => 0.34 * Math.sin(u * 7 + v * 4) + 0.25 * Math.sin(v * 9 - u * 3), () => [0.05, 0.17, 0.42]);
    sheet(4, 0.55, 0.78, 4, 4, (u, v) => 0.2 * u * u * 3 + 0.12 * Math.sin(v * 8), (i, j) => ((i + j * 3) % 4 ? [0.62, 0.6, 0.55] : [0.4, 0.39, 0.36]));
    /* 5: a shop sign out of its frame, 6: a light box on a stub of its pole */
    box(0, 0, 0, 2.1, 0.62, 0.1, [0.1, 0.1, 0.11], 5);
    for (const s of [-1, 1]) {
      box(0, 0, s * 0.056, 2, 0.52, 0.012, [0.62, 0.07, 0.05], 5);
      for (let i = 0; i < 4; i++) {
        const x = -0.72 + i * 0.48;
        box(x, 0.12, s * 0.066, 0.3, 0.05, 0.012, [0.85, 0.83, 0.75], 5);
        box(x, -0.04, s * 0.066, 0.3, 0.05, 0.012, [0.85, 0.83, 0.75], 5);
        box(x + 0.02 * i, 0, s * 0.066, 0.05, 0.38, 0.012, [0.85, 0.83, 0.75], 5);
        if (i % 2) box(x - 0.1, -0.12, s * 0.066, 0.05, 0.2, 0.012, [0.85, 0.83, 0.75], 5, 0.6);
      }
    }
    rod(V3(-1.05, 0.2, 0), V3(-1.5, 0.45, 0.1), 0.025, [0.35, 0.36, 0.37], 5);
    box(0, 0, 0, 0.62, 1.5, 0.22, [0.75, 0.74, 0.7], 6);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(0, 0.45 - i * 0.45, s * 0.12, 0.42, 0.3, 0.02, [[0.05, 0.25, 0.5], [0.7, 0.3, 0.03], [0.04, 0.3, 0.16]][i], 6);
    rod(V3(0, -0.75, 0), V3(0.12, -1.5, 0), 0.04, [0.4, 0.41, 0.42], 6);
    /* 7: planks nailed together, 8: a plastic crate */
    for (let i = 0; i < 4; i++) box(0, 0, -0.36 + i * 0.24, 1.7 - 0.2 * (i % 2), 0.035, 0.18, [0.3 - 0.03 * i, 0.2, 0.11], 7, 0.02 * i);
    for (const x of [-0.55, 0.5]) box(x, 0.045, 0, 0.12, 0.05, 1, [0.24, 0.16, 0.09], 7);
    for (const [x, z, w, d] of [
      [0, 0.2, 0.55, 0.03],
      [0, -0.2, 0.55, 0.03],
      [0.27, 0, 0.03, 0.4],
      [-0.27, 0, 0.03, 0.4],
    ])
      box(x, 0, z, w, 0.3, d, [0.62, 0.42, 0.04], 8);
    box(0, -0.14, 0, 0.55, 0.02, 0.4, [0.5, 0.34, 0.04], 8);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1));
    return g;
  };
  /* the axis and the width of the funnel, for the card and for the processor alike */
  const AX = `uniform vec4 uTo;
vec2 axs(float h){return uTo.xy+vec2(sin(h*.0043+uTo.w*.31)*h*.05+sin(h*.012-uTo.w*.7)*h*.013,cos(h*.0037-uTo.w*.27)*h*.05+sin(h*.0105+uTo.w*.5)*h*.012);}
float fun(float h){return uTo.z*(15.+24.*pow(h/520.,1.6)+90.*smoothstep(760.,1330.,h)+9.*exp(-h/26.));}`;
  const TO = V4(0, 0, 0, 0);
  const axis = (h, o) => {
    const t = TO.w;
    o.x = TO.x + Math.sin(h * 0.0043 + t * 0.31) * h * 0.05 + Math.sin(h * 0.012 - t * 0.7) * h * 0.013;
    o.z = TO.y + Math.cos(h * 0.0037 - t * 0.27) * h * 0.05 + Math.sin(h * 0.0105 + t * 0.5) * h * 0.012;
    return o;
  };
  /* the wave: a front that runs along uFw.xy, at uFw.z, water uFw.w high */
  const FW = `uniform vec4 uFw,uFw2;uniform sampler2D tCd;uniform vec4 uCd;
vec2 cdd(vec2 p){vec2 u=(p-uCd.xy)*uCd.z;return textureLod(tCd,clamp(u,.002,.998),0.).rg*4080.;}
/* x: height of the water above its bed, y: metres behind the front */
vec2 flood(vec2 p){float u=dot(p,vec2(-uFw.y,uFw.x)),d=uFw.z+(vn(vec2(u/170.,3.))-.5)*70.+(vn(vec2(u/43.,8.))-.5)*16.-dot(p,uFw.xy);
 float A=uFw.w*mix(1.,.34,smoothstep(0.,1900.,cdd(p).g)),b=uFw2.x;
 float h=A*smoothstep(-3.,8.,d)*(.66+.5*exp(-max(d,0.)/55.)*(1.-smoothstep(-3.,1.,-d))+.06*sin(d*.11+vn(p*.03)*6.)*smoothstep(8.,40.,d)*exp(-d/900.));
 return vec2(h*b,d);}`;
  const M = {};
  const mkJunk = () => {
    const g = junk(),
      n = LV > 1 ? 620 : LV ? 380 : 120,
      a = new Float32Array(n * 4),
      r = RNG(9);
    for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    M.jn = n;
    M.jm = G.mat(
      City.shaders.VCOM +
        `attribute vec4 iR;attribute float aT;attribute vec3 color;varying vec3 vC;varying float vL;uniform vec3 uOf;uniform float uMd,uK;uniform sampler2D tHm;uniform vec2 uFlow;
${AX}
uniform sampler2D tN2;
float vnS(vec2 p){return textureLod(tN2,p*.0078125,0.).r;}
${FW.replace(/\bvn\(/g, 'vnS(')}
vec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){vec3 bx=vec3(1100.,230.,1100.),q0=iR.xyz*bx+uOf*(.8+.35*fract(iR.w*7.3)),wc=floor((q0-uCam)/bx+.5);float ky=uMd<.5?fract(sin(dot(wc,vec3(12.99,78.23,37.72))+iR.w*431.7)*4375.8):fract(iR.w*37.7),ty=floor(fract(ky*7.13+iR.w*37.7)*${NT}.);vC=color;if(ty>2.5&&ty<3.5)vC=iR.x<.4?color:iR.x<.6?vec3(.16,.2,.1):iR.x<.8?vec3(.4,.41,.4):vec3(.45,.22,.05);vL=0.;vP=vec3(0.);vN=vec3(0.,1.,0.);gl_Position=vec4(2.,2.,2.,1.);if(abs(aT-ty)>.5||iR.y*.999>uK)return;
 vec3 o,ax=normalize(iR.xyz-.45+vec3(.01,.02,.03));float an=uT*(2.+7.*fract(iR.w*5.3))+iR.x*40.,sz=.8+.9*fract(iR.w*11.3);
 if(uMd<.5){/* driven past by the wind: another thing at another height every time round, most of them far off and low, hardly ever one close to the eye */if(ky>.34)return;vec3 q=q0;q.y+=sin(uT*(.5+iR.x)+iR.z*30.)*9.;o=mod(q-uCam+.5*bx,bx)-.5*bx+uCam;float hg=4.4+pow(fract(ky*31.7+iR.y),2.6)*(30.+.8*max(uCam.y,60.))+sin(uT*(.6+iR.x)+iR.z*30.)*4.;o.y=hg;sz*=.75+.8*fract(ky*53.1);float nr=length(o-uCam);if(nr<34.&&fract(ky*97.3)>.12)return;an*=.55+.5*fract(ky*17.9);o.y=max(o.y,4.3+.3*iR.x);if(o.y>420.)return;}
 else if(uMd<1.5){/* carried round the funnel */float h=pow(fract(iR.y*7.7+uT*(.018+.03*iR.x)),1.35)*430.+3.,R=fun(h)*(1.02+.9*iR.x*iR.x)+4.+24.*exp(-h/40.)*iR.x;float w=62./(R+14.);float a=iR.z*6.2832-uT*w*(.8+.4*fract(iR.w*3.1));vec2 c=axs(h);o=vec3(c.x+cos(a)*R,4.+h,c.y+sin(a)*R);sz*=1.5+2.4*step(.8,iR.x)+1.2*iR.w;}
 else{/* afloat behind the front */float s=pow(iR.x,1.7)*560.+2.,W=330.,u=mod(iR.z*W*2.+uFlow.x*(.2+.3*iR.w),W*2.)-W+uFw2.y;vec2 p=uFw.xy*(uFw.z-s-uFw2.z*fract(iR.w*3.7)*0.)+vec2(-uFw.y,uFw.x)*u;vec2 f=flood(p);if(f.x<.7)return;bool land=cdd(p).g>12.;o=vec3(p.x,(land?4.:0.)+f.x*.98-.1+.25*sin(uT*1.7+iR.z*50.),p.y);ax=normalize(vec3(.3*sin(uT*.9+iR.x*9.),1.,.3*cos(uT*.8+iR.z*9.)));an=uT*.25*(iR.w-.5)+iR.x*40.;sz*=1.3+1.6*step(.85,iR.w);if(ty>2.5&&ty<4.5)return;}
 float hh=textureLod(tHm,(o.xz+25076.)/49152.,0.).r;if(uMd<1.5&&o.y<hh-.5)return;
 vP=o+rot(position*sz,ax,an);vN=rot(normal,ax,an);vL=length(o-uCam);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      City.shaders.VCOM +
        `varying vec3 vC;varying float vL;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=vC*(.8+.3*vn(vP.xz*3.+vP.y*2.));float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,1.,sv);if(uWet>0.){vec3 R=reflect(V,n);c+=skyL(vec3(R.x,max(R.y,.02),R.z))*uWet*(.03+.4*pow(1.-max(dot(-V,n),0.),5.));}gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      {
        side: THREE.DoubleSide,
        still: 1,
        u: { uOf: { value: V3() }, uMd: { value: 0 }, uK: { value: 0 }, tHm: G.u.tHm, uFlow: { value: new THREE.Vector2() }, uTo: { value: TO }, ...FU },
      },
    );
    M.j = new THREE.Mesh(g, M.jm);
    M.j.frustumCulled = !1;
    M.j.visible = !1;
    G.scene.add(M.j);
  };
  const FU = {
    uFw: { value: V4(1, 0, -1e5, 0) },
    uFw2: { value: V4(1, 0, 0, 0) },
    uCd: { value: V4(0, 0, 1 / 8192, 0) },
    tCd: { value: null },
  };
  const over = (m) => {
    m.depthTest = !1;
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
  };
  const card4 = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const DZ = `uniform sampler2D tZ;uniform vec2 uNF;float dz(vec4 s){vec2 u=s.xy/s.w*.5+.5;float z=textureLod(tZ,u,0.).r;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x))-s.w;}`;
  /* ---------- flakes: a box of them that belongs to the world and is wrapped round the camera, as with the drops ---------- */
  const mkSnow = () => {
    const n = LV > 1 ? 26000 : LV ? 15000 : 2500,
      g = card4(),
      a = new Float32Array(n * 4),
      r = RNG(78);
    for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    const m = G.mat(
      `attribute vec4 aP;uniform vec3 uOf,uBx,uRv;uniform float uPxR,uK;uniform sampler2D tHm;varying vec2 vU;varying float vA,vR;varying vec4 vS;varying vec3 vP;
void main(){vec3 c=uCam,o=aP.xyz*uBx+uOf;float ph=aP.w*40.;o.xz+=vec2(sin(uT*1.3+ph),cos(uT*1.07+ph*1.7))*(.22+.3*aP.w);o.y+=.2*sin(uT*1.9+ph*3.);vec3 p=mod(o-c,uBx)-.5*uBx+c,e=p-c;float D=length(e);
 float L=length(uRv)*.019,w=.0095+.017*aP.w*aP.w,ws=max(w,D*uPxR*.8);vR=aP.w;vA=min(1.,w*w/(ws*ws)*3.4)*smoothstep(.5*uBx.x,.33*uBx.x,D)*smoothstep(.5,1.3,D)*uK/(1.+L*2.2);
 float h=textureLod(tHm,(p.xz+25076.)/49152.,0.).r;if(p.y<h||p.y<0.)vA=0.;
 vec3 d=normalize(uRv+vec3(0.,-1e-3,0.)),z=e/max(D,.01),s=normalize(cross(d,z)+1e-5),u=normalize(cross(z,s));vec3 q=p+s*position.x*ws+(L>ws?d:u)*position.y*(ws+L*.5);
 vU=position.xy;vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);vS=gl_Position;if(vA<.006)gl_Position=vec4(2.,2.,2.,1.);}`,
      `uniform float uTi;varying vec2 vU;varying float vA,vR;varying vec4 vS;varying vec3 vP;${DZ}void main(){if(dz(vS)<0.)discard;float r=length(vU);float a=smoothstep(1.,.25,r)*vA*.92;if(a<.004)discard;vec3 c=uAmb*.26+uSide*.3+vec3(1.,.74,.45)*.034*uNt*uNt*exp(-max(vP.y-8.,0.)/18.)+dynL(vP,vec3(0.,1.,0.))*.3;c=mix(c,(uAmb*.26+uSide*.3)*mix(vec3(.16,.14,.13),vec3(.42,.38,.35),vR),uTi);gl_FragColor=vec4(c*a,a);}`,
      {
        tr: !0,
        dw: !1,
        side: THREE.DoubleSide,
        u: { uOf: { value: V3() }, uBx: { value: V3(64, 38, 64) }, uRv: { value: V3(0, -1, 0) }, uPxR: City.pix, uK: { value: 0 }, uTi: { value: 0 }, tHm: G.u.tHm, tZ: Fx.U.tZ, uNF: Fx.U.uNF },
      },
    );
    over(m);
    M.s = new THREE.Mesh(g, m);
    M.s.frustumCulled = !1;
    M.s.renderOrder = 6;
    M.s.visible = !1;
    Fx.pScene.add(M.s);
    (Fx.extra ??= []).push(m);
  };
  /* ---------- the funnel: marched at the size of the clouds and smoothed over time with them ---------- */
  const mkTor = () => {
    M.t = Fx.pass(
      Fx.REC +
        AX +
        `uniform vec4 uTq;
/* density: a wall of cloud that turns, thinner inside, and the dust it tears from the ground */
float skR(float h){return (30.+74.*uTo.z)*(1.+h*.011);}
float skH(){return 30.+20.*uTo.z;}
float den(vec3 p,out float cloud){float h=p.y-4.;vec2 d=p.xz-axs(h);float r=length(d),R=fun(h);cloud=0.;if(h<0.)return 0.;
 float a=atan(d.y,d.x)/6.28318,sp=uTo.w*(9./(R*.09+3.)*.16+.04);
 /* strands that wind up the wall, lumps that travel round it */vec4 n=T3(vec3(a*2.+sp+h*.0021,h/330.-uTo.w*.075,r/150.)),m=T3(vec3(a*5.+sp*2.6+h*.0085,h/105.-uTo.w*.2,r/52.)),o=T3(vec3(a*11.+sp*6.+h*.021,h/47.-uTo.w*.33,r/27.));float k=n.b*.5+m.g*.32+o.g*.18;
 float w=3.+R*.36,s=1.-abs(r-R*(.8+1.25*(k-.47)))/w,f=smoothstep(.05,.7,s+(m.g-.5)*1.1+(o.g-.5)*.7)*(.18+1.7*smoothstep(.3,.68,k));f=max(f,smoothstep(R*.9,R*.3,r)*.14);
 f*=mix(1.,.7,smoothstep(500.,1200.,h))*smoothstep(1345.,1150.,h+190.*(n.b-.5));cloud=f;
 /* what it tears from the ground: thrown outwards low down, in curtains */float Rs=skR(h),H=skH()*(.55+.95*n.b),x=r/Rs,q=smoothstep(1.,.35,x+(m.g-.5)*.8)*exp(-h*h/(H*H));if(q>.004){vec4 u=T3(vec3(d*mat2(cos(sp*4.),sin(sp*4.),-sin(sp*4.),cos(sp*4.))/150.,h/80.-uTo.w*.25));q*=smoothstep(.34,.66,u.r*.45+m.g*.3+o.g*.25);}
 return f+q*.75;}
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=FAR)D=1e9;if(rd.y<0.)D=min(D,-(ro.y-2.)/rd.y);
 /* a wide cylinder round it */vec2 o=ro.xz-uTo.xy;float RB=300.,A=dot(rd.xz,rd.xz),B=dot(o,rd.xz),C2=dot(o,o)-RB*RB,q=B*B-A*C2;if(q<=0.)discard;q=sqrt(q);float t0=max((-B-q)/A,0.),t1=min((-B+q)/A,D);
 if(abs(rd.y)>1e-4){float a=(4.-ro.y)/rd.y,b=(1350.-ro.y)/rd.y;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}if(t1<=t0)discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.,t=t0;bool first=true;
 for(int i=uZ;i<TS;i++){vec3 p=ro+rd*t;float h=p.y-4.;vec2 d=p.xz-axs(h);float r=length(d),R=fun(h),out1=max(r-R*1.35-3.,0.),sk=max(r-skR(h),0.);float gap=min(out1,max(sk,(h-skH()*2.6)*.8));
  if(gap>4.){t+=max(gap*.62,4.)+(first?j*4.:0.);first=false;if(t>t1)break;continue;}
  float dt=clamp(max(R*.13,out1*.45),2.4,22.);if(first){t+=dt*j;first=false;p=ro+rd*t;}
  float cl,e=den(p,cl);if(e>.01){float a=1.-exp(-e*dt*mix(.2,.06,smoothstep(24.,80.,R)));vec3 n=vec3(d/max(r,1.),0.).xzy;/* one side takes the light of the open horizon, the other lies in its own shade */
    float li=.17+.83*pow(smoothstep(-.9,1.,dot(n.xz,uTq.xy)),1.4)*(.45+.55*e/(e+.6));vec3 al=mix(vec3(.21,.165,.12),vec3(.27,.285,.295),clamp(cl/max(e,.01),0.,1.)*smoothstep(10.,300.,h)*.8+.1);
    vec3 S=al*(uSide*.62+uAmb*.2)*li*mix(.55,1.,smoothstep(0.,240.,h))+uNt*uNt*vec3(.0085,.0062,.0045)*exp(-h/160.);if(uBolt.z>0.){vec2 bq=p.xz-uBolt.xy;S+=vec3(.6,.72,1.)*uBolt.z*.4*exp(-dot(bq,bq)/(uBolt.w*uBolt.w));}
    C+=T*a*S;T*=1.-a;if(T<.02)break;}
  t+=dt;if(t>t1)break;}
 if(T>.997)discard;vec3 at=airT(ro,ro+rd*min(t,t1));vec3 hz=skyL(normalize(vec3(rd.x,max(rd.y,.003),rd.z)));C=C*at+hz*(1.-at)*(1.-T);gl_FragColor=vec4(min(C,vec3(6e3)),T);}`,
      { ...Fx.U, uTo: { value: TO }, uTq: { value: V4(0.6, 0.8, 0, 0) } },
      { g: !0, d: { TS: LV > 1 ? 72 : LV ? 52 : 30 } },
    );
    Fx.over(M.t);
    const old = Fx.wild;
    Fx.wild = (C) => {
      old?.(C);
      if (TO.z < 0.02) return;
      Fx.run(M.t, C);
      /* the picture remembers it at its own distance */
      if (!Fl.on) {
        Fx.U.uFl0.value.set(TO.x - 80 * TO.z - 20, 4, TO.y - 80 * TO.z - 20, 1);
        Fx.U.uFl1.value.set(TO.x + 80 * TO.z + 20, 1300, TO.y + 80 * TO.z + 20, 0.6);
      }
    };
  };
  /* ---------- the wave: a net that is fine at the front and near the camera ---------- */
  const mkWave = () => {
    const nx = LV > 1 ? 220 : LV ? 150 : 70,
      ny = LV > 1 ? 150 : LV ? 100 : 50,
      P = [],
      I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push((i / nx) * 2 - 1, j / ny, 0);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const o = j * (nx + 1) + i;
        I.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const m = G.mat(
      City.shaders.VCOM +
        `uniform sampler2D tN2,tHm;float vnS(vec2 p){return textureLod(tN2,p*.0078125,0.).r;}
${FW.replace(/\bvn\(/g, 'vnS(')}
varying vec4 vF;
float bed(vec2 p){return mix(0.,4.,smoothstep(2.,22.,cdd(p).g));}
void main(){float u=sign(position.x)*pow(abs(position.x),2.3)*uFw2.w+uFw2.y,s=-34.+uFw2.z*pow(position.y,2.6);vec2 p=uFw.xy*(uFw.z-s)+vec2(-uFw.y,uFw.x)*u;vec2 f=flood(p);float b=bed(p),y=b+f.x;
 /* water that meets a house climbs it, and lies lower behind it */
 float hA=textureLod(tHm,(p+uFw.xy*9.+25076.)/49152.,0.).r,hB=textureLod(tHm,(p-uFw.xy*13.+25076.)/49152.,0.).r;float up=smoothstep(2.,-1.,y-hA)*exp(-max(f.y,0.)/140.),lo=smoothstep(2.,-1.,y-hB);y+=f.x*(.5*up-.3*lo);
 /* swell further out, and the crest that falls forward */
 y+=f.x*.09*sin(dot(p,uFw.xy)*.052+uT*1.1+vnS(p*.02)*5.)*smoothstep(20.,90.,f.y);
 float cr=smoothstep(.45,1.,f.x/max(uFw.w*uFw2.x,.1))*exp(-max(f.y-6.,0.)/9.)*smoothstep(-3.,3.,f.y);p+=uFw.xy*cr*f.x*.62;y-=cr*cr*f.x*.1;
 vF=vec4(f,up+lo*.6,cr);vP=vec3(p.x,y,p.y);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      City.shaders.VCOM +
        `${FW}
varying vec4 vF;
void main(){vec2 p=vP.xz;float D=length(vP-uCam),px=max(D*.0009,.02),h=vF.x;if(h<.09+.25*vn(p*.4+uT*.3))discard;vec2 u=(p-uCd.xy)*uCd.z;if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)discard;gL=log2(px);
 vec3 V=(vP-uCam)/D,g=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(g,V)>0.)g=-g;if(g.y<0.)g=-g;
 vec2 w=uFw.xy,q=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));/* the pattern runs with the water */q.x-=uT*(6.+7.*exp(-max(vF.y,0.)/200.));
 float e=max(.35,px*1.5);vec2 q1=q*vec2(.11,.075);float n0=FB(q,.11),a1=FB(q+vec2(e*2.,0.),.11),a2=FB(q+vec2(0.,e*2.),.11),b0=VN(q,.55),b1=VN(q+vec2(e,0.),.55),b2=VN(q+vec2(0.,e),.55);
 float near=smoothstep(900.,90.,D);vec2 sl=(vec2(a1,a2)-n0)/(e*2.)*2.2+(vec2(b1,b2)-b0)/e*.34*near;vec3 n=normalize(g+vec3(w.x*-sl.x+w.y*sl.y,0.,w.y*-sl.x-w.x*sl.y)*1.1);
 float land=smoothstep(4.,60.,cdd(p).g),mud=max(land,smoothstep(700.,0.,cdd(p).r)*.7);
 vec3 al=mix(vec3(.016,.045,.048),vec3(.115,.085,.056),mud)*(.75+.5*n0);
 /* foam: the broken front, streaks that it leaves, collars round the houses */
 float f1=FB(q,.19),f2=FB(q+f1*3.,.61);vec2 qw=q+(vec2(f1,f2)-.5)*5.;float l1=abs(VN(qw,.42)-.5),l2=abs(VN(qw.yx+9.,1.05)-.5),l3=abs(VN(qw+31.,2.7)-.5),d1=smoothstep(700.,90.,D),d2=smoothstep(170.,20.,D);
 float lace=max(1.-smoothstep(.0,.1,l1),max((1.-smoothstep(.0,.13,l2))*.85*d1,(1.-smoothstep(.0,.16,l3))*.6*d2));lace=mix(.42,lace,smoothstep(1500.,260.,D));
 float fr=smoothstep(30.,3.,vF.y+(f1-.5)*26.)*.95+vF.w*.6,st=exp(-max(vF.y,0.)/190.)*.62+.14,co=vF.z*.75;float F0=clamp(max(fr,max(st*(.35+1.3*f1),co)),0.,1.);
 float fo=clamp(smoothstep(.55,1.,F0+(f2-.5)*.5)+lace*F0*(.45+.9*f1),0.,1.)*mix(1.,.86,mud);float f2b=f2,net=.35+.65*mix(f2,VN(q,3.1),.45*d2);n=normalize(n+vec3(f2-.5,0.,VN(q,1.9)-.5)*fo*1.1);
 float sv=sunVis(vP,vec3(0.,1.,0.));vec3 li=(uSunC*max(dot(n,uSun),0.)*sv+mix(uSide*1.3,uAmb,n.y*.5+.5))/PI;
 vec3 R=reflect(V,n);R.y=abs(R.y)+.02;float nv=max(dot(-V,n),.02),Fr=.02+.98*pow(1.-nv,5.)*.7;vec3 body=al*li*1.4+dynL(vP,n)*al;/* light comes through the thin lip of the crest */body+=mix(vec3(.05,.13,.11),vec3(.16,.12,.07),mud)*li*vF.w*smoothstep(.2,.9,h/max(uFw.w,1.))*1.6;
 vec3 c=mix(body,skyL(normalize(R))*mix(1.,.8,mud),Fr*(1.-fo))+uSunC*sv*pow(max(dot(normalize(R),uSun),0.),180.)*.5*(1.-fo);
 vec3 fc=mix(vec3(.78),vec3(.62,.55,.46),mud*.75)*(.72+.42*f2b);c=mix(c,fc*li*(.72+.5*net)+dynL(vP,n)*fc,fo);c+=al*vec3(1.,.72,.44)*uNt*uNt*.05;
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, still: 1, u: { ...FU, tHm: G.u.tHm } },
    );
    M.w = new THREE.Mesh(g, m);
    M.w.frustumCulled = !1;
    M.w.visible = !1;
    G.scene.add(M.w);
    /* what the sea leaves behind when it draws back */
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    b.setIndex([0, 2, 1, 0, 3, 2]);
    M.b = new THREE.Mesh(
      b,
      G.mat(
        City.shaders.VCOM + `uniform vec4 uCd;varying float vX;void main(){vec2 c=uCd.xy+.5/uCd.z;vP=vec3(c.x+position.x*.5/uCd.z,.42,c.y+position.z*.5/uCd.z);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        City.shaders.VCOM +
          `${FW}uniform float uDr;void main(){vec2 p=vP.xz,u=(p-uCd.xy)*uCd.z;if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)discard;if(TMK(huv(p)).r*255.>.5)discard;float D=length(vP-uCam);gL=log2(max(D*.0009,.02));
 float s=cdd(p).r,wob=(FB(p,.004)-.5)*260.+(FB(p,.021)-.5)*70.+(VN(p,.11)-.5)*12.,e=uDr-s-wob*smoothstep(20.,240.,uDr);if(e<0.||dot(p,uFw.xy)<uFw.z-6.)discard;
 vec3 V=(vP-uCam)/D;float n1=FB(p,.045),n2=FB(p,.31),n3=VN(p,2.3);/* ripples left by the water run along the shore */float rp=sin((s+n1*30.)*2.1+n2*5.)*smoothstep(140.,30.,D);
 vec3 a=mix(vec3(.105,.09,.066),vec3(.2,.172,.13),n2*.7+.3*n3);a*=.8+.45*FB(p,.0095);a=mix(a,vec3(.06,.068,.036),smoothstep(.54,.74,FB(p+90.,.013)*.7+n2*.3)*.6);a=mix(a,vec3(.07,.068,.066),smoothstep(.7,.8,n3*.6+n2*.4)*.7);
 /* pools and gullies that still hold water */float gu=abs(FB(p+300.,.011)-.5),n0=FB(p+500.,.0062),pool=max(smoothstep(.47,.37,n0+(n1-.5)*.28),smoothstep(.03,.006,gu+(n2-.5)*.012));pool=max(pool,smoothstep(26.,0.,e));
 vec3 n=normalize(vec3(n2-.5+rp*.12,2.4,n3-.5));a*=1.-.35*pool;float sv=sunVis(vP,vec3(0.,1.,0.));vec3 c=litv(a*(.9+.12*rp),vP,n,1.,sv);vec3 N=mix(n,vec3(0.,1.,0.),pool),R=reflect(V,N);R.y=abs(R.y)+.01;float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);c=mix(c,skyL(normalize(R)),F*mix(.35,1.,pool));c+=uSunC*sv*pow(max(dot(normalize(R),uSun),0.),240.)*3.*pool;
 float fo=smoothstep(9.,0.,e)*smoothstep(.45,.62,FB(p,.4)*.6+n3*.4);c=mix(c,vec3(.7)*(uSunC*max(uSun.y,0.)*sv+uAmb)/PI,fo);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { side: THREE.DoubleSide, still: 1, u: { ...FU, uDr: { value: 0 } } },
      ),
    );
    M.b.frustumCulled = !1;
    M.b.visible = !1;
    G.scene.add(M.b);
  };
  /* ---------- meteors: the stone, and the long torn trail behind it ---------- */
  const NM = 24;
  const mkMet = () => {
    const g0 = new THREE.IcosahedronGeometry(1, 3),
      p = g0.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v0.fromBufferAttribute(p, i);
      const k = 0.82 + 0.3 * Math.sin(v0.x * 3.1 + v0.y * 2.3) * Math.sin(v0.z * 2.7 + 1) + 0.13 * Math.sin(v0.x * 9 + v0.z * 7) * Math.sin(v0.y * 8);
      p.setXYZ(i, v0.x * k, v0.y * k, v0.z * k);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', p);
    g.setAttribute('normal', g0.attributes.normal);
    if (g0.index) g.setIndex(g0.index);
    M.ma = new THREE.InstancedBufferAttribute(new Float32Array(NM * 4), 4).setUsage(THREE.DynamicDrawUsage);
    M.mb = new THREE.InstancedBufferAttribute(new Float32Array(NM * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', M.ma);
    g.setAttribute('iB', M.mb);
    g.instanceCount = 0;
    M.m = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 iA,iB;varying vec3 vL;void main(){float a=uT*(1.5+iB.w*2.),c=cos(a),s=sin(a);vec3 q=position,n=normal;q.xz=vec2(c*q.x-s*q.z,s*q.x+c*q.z);n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z);vL=position+iB.w*9.;vP=iA.xyz+q*iA.w;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        City.shaders.VCOM +
          `varying vec3 vL;uniform float uFire;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float k=T3(vL*.31).b,m=T3(vL*.93).g;float cr=smoothstep(.06,.0,abs(k-.5)-.02*m);vec3 c=litv(vec3(.05,.045,.042),vP,n,1.,1.);c+=mix(vec3(1.,.2,.03),vec3(1.,.62,.25),cr)*uFire*(cr*1.6+.22*pow(1.-max(dot(-V,n),0.),2.)+.1*m);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
        { still: 1, u: { uFire: Fx.U.uFire } },
      ),
    );
    M.m.frustumCulled = !1;
    M.m.visible = !1;
    G.scene.add(M.m);
    const t = card4();
    t.setAttribute('iA', M.ma);
    t.setAttribute('iB', M.mb);
    t.instanceCount = 0;
    const mt = G.mat(
      `attribute vec4 iA,iB;varying vec2 vU;varying vec4 vS;varying vec3 vP;flat varying vec4 vI;void main(){vec3 d=iB.xyz;float L=length(d),r=iA.w;d/=max(L,1e-3);vec3 a=iA.xyz;float l=mix(-5.,L/r,position.y*.5+.5),w=4.4+max(l,0.)*.062;vec3 c=a-d*l*r,s=normalize(cross(d,c-uCam)+1e-4);vP=c+s*position.x*w*r;vU=vec2(position.x*w,l);vI=vec4(L/r,r,iB.w,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);vS=gl_Position;}`,
      `varying vec2 vU;varying vec4 vS;varying vec3 vP;flat varying vec4 vI;uniform float uFire;${DZ}void main(){float z=dz(vS);if(z<0.)discard;/* all lengths in radii of the stone: x across, l behind it */float x=vU.x,l=vU.y,y=clamp(l/vI.x,0.,1.),sd=vI.z*7.;
 float tm=uT*1.7;vec3 q=vec3(x*.055+sd,l*.021-tm*.16,sd*.7+uT*.05);vec4 n0=T3(q),n1=T3(vec3(x*.15+n0.r*.5+sd,l*.052-tm*.42,uT*.11)),n2=T3(vec3(x*.42+n1.g*.4,l*.15-tm*1.1,sd));float n=n0.b*.42+n1.g*.36+n2.g*.22;
 /* the air it pushes aside: round in front, then torn wider and wider */float wd=1.35*sqrt(max(l+1.5,0.)/(l*.35+1.8))+max(l,0.)*.043,X=x+(n0.r-.5)*max(l,0.)*.05,e=1.-abs(X)/max(wd,.01);
 float d=smoothstep(-.05,.6,e+(n-.5)*1.7)*step(-1.5,l)*smoothstep(1.,.5,y+(n-.5)*.4);
 float hot=clamp(1.15-l*.02+(n-.5)*1.7+min(e,.6)*.5-.25,0.,1.);vec3 f=mix(mix(vec3(1.,.1,.01),vec3(1.,.34,.05),smoothstep(0.,.55,hot)),vec3(1.,.78,.42),smoothstep(.6,1.,hot))*pow(hot,2.2)*1.9;
 float rr=length(vec2(x,l*.8)),head=exp(-rr*rr*.42)+.22*exp(-rr*.9)*smoothstep(4.4,2.6,length(vec2(x,min(l+.6,0.))));
 float a=d*mix(.92,.4,y)*(.5+.5*n1.g+.2);float sh=.35+1.1*smoothstep(.35,.7,n);vec3 sm=vec3(.075,.066,.06)*(uAmb*.55+uSide*.5+uSunC*.1)*sh+vec3(1.,.26,.06)*uFire*.05*exp(-l*.018)*sh;
 a=clamp(a*clamp(z*.2,0.,1.),0.,1.);if(a+head<.004)discard;vec3 T=airT(uCam,vP);vec3 hz=skyL(normalize(vec3(vP.x-uCam.x,max(vP.y-uCam.y,.01),vP.z-uCam.z)));gl_FragColor=vec4((sm*(1.-hot*.8)*T+hz*(1.-T))*a+(f*d+vec3(1.,.66,.34)*head*.75)*uFire*T,a);}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide, u: { uFire: Fx.U.uFire, tZ: Fx.U.tZ, uNF: Fx.U.uNF } },
    );
    over(mt);
    M.mt = new THREE.Mesh(t, mt);
    M.mt.frustumCulled = !1;
    M.mt.visible = !1;
    M.mt.renderOrder = 3;
    Fx.pScene.add(M.mt);
    Fx.extra.push(mt);
  };
  /* ---------- the walls of a crack ---------- */
  const mkRift = () => {
    M.rm = G.mat(
      City.shaders.VCOM + `attribute vec2 aD;varying vec2 vD;void main(){vP=position;vN=normal;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      City.shaders.VCOM +
        `varying vec2 vD;uniform float uHot,uFire;void main(){float d=4.-vP.y;vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;gL=log2(max(length(vP-uCam)*.0009,.02));
 vec2 q=vec2(vD.x,vP.y);float n1=FB(q,.13),n2=VN(q,.9),n3=VN(q,3.1);float n4=T3(vP*.041).b,n5=T3(vP*.16).g;float ly=d+n1*3.-1.5+(n4-.5)*7.;
 vec3 a=ly<.7?vec3(.12,.12,.122):ly<1.5?vec3(.4,.38,.35):ly<9.?mix(vec3(.2,.13,.075),vec3(.3,.2,.12),n2):ly<17.?mix(vec3(.31,.28,.23),vec3(.22,.2,.17),n2):mix(vec3(.12,.115,.11),vec3(.2,.19,.18),n2);a*=(.45+.7*n5)*(.7+.6*n3);a*=1.-.22*smoothstep(.3,.7,vn(vec2(ly*1.3,n4*4.)))*step(1.5,ly);
 n=normalize(n+(vec3(n2,n3,n1)-.5)*.6+(T3(vP*.12+.3).grb-.5)*1.5);float ao=exp(-d*.075);float sv=sunVis(vec3(vP.x,max(vP.y,4.2),vP.z),vec3(0.,1.,0.))*smoothstep(9.,2.,d);vec3 c=litv(a,vP,n,ao*.8,sv);
 float g=smoothstep(26.,60.,d+(n1-.5)*16.);float vein=smoothstep(.07,.0,abs(FB(q+uT*.12,.09)-.5));c+=uHot*uFire*(vec3(1.,.16,.02)*g*(.10+.3*n2)+vec3(1.,.5,.12)*vein*g*.9+vec3(1.,.2,.04)*.018*smoothstep(4.,40.,d));gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, still: 1, u: { uHot: { value: 0 }, uFire: Fx.U.uFire } },
    );
    /* one tiny piece, so that it is compiled behind the loading picture */
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -500, 0, 0.1, -500, 0, 0, -500, 0.1], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('aD', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    M.r = new THREE.Mesh(g, M.rm);
    M.r.frustumCulled = !1;
    G.scene.add(M.r);
  };
  /* ================= houses near a place ================= */
  const houses = (x, z, R, h0, h1, out = []) => {
    const N = HS / 1024;
    for (let j = Math.floor((z - R - HX) / 1024); j <= Math.floor((z + R - HX) / 1024); j++)
      for (let i = Math.floor((x - R - HX) / 1024); i <= Math.floor((x + R - HX) / 1024); i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        for (const r of City.grid[j * N + i] || [])
          for (let k = 0; k < r.n; k++) {
            const o = k * 4;
            if (r.A[o + 2] < 3 || r.Y[k] > GY + 0.5 || r.B[o] < h0 || r.B[o] > h1 || r.B[o + 3] > 6.4) continue;
            const dx = r.A[o] - x,
              dz = r.A[o + 1] - z,
              d = dx * dx + dz * dz;
            if (d < R * R) out.push({ r, k, x: r.A[o], z: r.A[o + 1], w: r.A[o + 2], d: r.A[o + 3], h: r.B[o], a: r.B[o + 1], q: Math.sqrt(d) });
          }
      }
    return out;
  };
  let fellN = 0;
  /* a house comes down. dx, dz: the side it gives way on */
  const fell = (c, dx, dz, k = 0.6, push = 0, y = GY + 2) => {
    if (Bd.L.length > Bd.I.LIM * 0.8 || Bd.room() < (LV > 1 ? 5200 : 2200) || c.r.A[c.k * 4 + 2] < 0.1) return 0;
    const p = V3(c.x + dx * c.w * 0.4, y, c.z + dz * c.d * 0.4),
      B = Bd.smash([c.x, c.z, c.w, c.d, GY + c.h, c.a, -9, c.r, c.k], p);
    if (!B) return 0;
    if (Fw.can(B) && !B.hou) Fw.fell(B, y, dx, dz, k, push);
    else Bd.blast(V3(c.x, GY + 2.5, c.z), Math.max(7, Math.hypot(c.w, c.d) * 0.55), 9 + push, V3(dx, 0.2, dz));
    fellN++;
    return B;
  };
  Wd.fell = fell;
  Wd.houses = houses;
  const sort = (L, f) => L.map((c) => ((c.v = f(c)), c)).sort((a, b) => a.v - b.v);
  /* where everybody is looking */
  const foc = (o = V3()) => (S.alive ? o.copy(S.pos) : S.impact ? o.copy(S.impact.pt) : o.copy(G.cam.position));
  const seen = (x, z) => {
    const c = G.cam.position;
    G.cam.getWorldDirection(v2);
    const dx = x - c.x,
      dz = z - c.z,
      l = Math.hypot(dx, dz) || 1,
      f = Math.hypot(v2.x, v2.z) || 1;
    return (dx * v2.x + dz * v2.z) / (l * f);
  };
  /* the same value noise as on the card */
  const vn = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const h = (a, b) => hashI(a & 127, b & 127, 1);
    return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
  };
  /* ================= the ground splits ================= */
  const CK = { L: [], P: [], n: 0, p: 0, w: 0, v: 0, hot: 0 };
  const solid = (x, z) => {
    const c = City.cls(x, z);
    return (c === 1 || c === 2 || c === 3 || c === 5) && !Vs.clear(x, z, 25) && !City.bare?.(x, z, 12);
  };
  const crack = (x, z, a, n, l) => {
    const N = [[x, z]];
    let b = 0;
    for (let i = 0; i < n && CK.L.length < 40; i++) {
      b += rn() * 0.5;
      b *= 0.8;
      a += b * 0.55;
      const X = x + Math.cos(a) * l,
        Z = z + Math.sin(a) * l;
      if (!solid(X, Z)) break;
      CK.L.push([x, z, X, Z]);
      N.push([X, Z]);
      x = X;
      z = Z;
    }
    if (N.length > 1) CK.P.push(N);
    return N.length - 1;
  };
  /* walls that go down and nearly meet */
  const dress = (w, hot, dp) => {
    CK.w = w;
    CK.hot = hot;
    const P = [],
      N = [],
      D = [],
      I = [],
      Y = [3.7, 0.5, -5, -14, -30, -54].map((y) => 4 - (4 - y) * dp),
      W = [6.6, 4.4, 2.6, 1.2, 0.4, 0],
      SC = [1, 1, 0.92, 0.72, 0.42, 0],
      R = RNG(CK.L.length + 3);
    CK.ix = [];
    for (const L of CK.P)
      for (let i = 0; i < L.length - 1; i++) {
        const [x0, z0] = L[i],
          [x1, z1] = L[i + 1],
          l = Math.hypot(x1 - x0, z1 - z0),
          nm = (k) => {
            const a = L[Math.max(0, k - 1)],
              b = L[Math.min(L.length - 1, k + 1)],
              q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [-(b[1] - a[1]) / q, (b[0] - a[0]) / q];
          },
          n0 = nm(i),
          n1 = nm(i + 1),
          m = Math.max(2, Math.round(l / 4));
        for (const s of [-1, 1]) {
          const o = P.length / 3;
          for (let j = 0; j <= m; j++) {
            const t = j / m,
              nx = mix(n0[0], n1[0], t) * s,
              nz = mix(n0[1], n1[1], t) * s,
              x = mix(x0, x1, t),
              z = mix(z0, z1, t);
            for (let k = 0; k < 6; k++) {
              const g = (hashI((x * 3) | 0, k, s + 5) - 0.5) * (k ? 1.7 : 0.4) * (k < 5 ? 1 : 0),
                e = w * SC[k] + W[k] * (hot ? 1 : 0.9) + g;
              P.push(x + nx * e, Y[k] + (k && k < 5 ? (R() - 0.5) * 1.6 * dp : 0), z + nz * e);
              N.push(-nx, 0.1, -nz);
              D.push(x * 0.7 + z * 0.71, s);
            }
          }
          for (let j = 0; j < m; j++)
            for (let k = 0; k < 5; k++) {
              const a = o + j * 6 + k;
              I.push(a, a + 1, a + 6, a + 1, a + 7, a + 6);
            }
        }
        CK.ix.push(I.length);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2));
    g.setIndex(I);
    g.setDrawRange(0, 0);
    M.r.geometry.dispose();
    M.r.geometry = g;
    M.rm.uniforms.uHot.value = hot;
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const s of CK.L)
      for (const o of [0, 2]) {
        x0 = Math.min(x0, s[o]);
        x1 = Math.max(x1, s[o]);
        z0 = Math.min(z0, s[o + 1]);
        z1 = Math.max(z1, s[o + 1]);
      }
    City.crack.uFb.value.set((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + w + 30, 0);
  };
  const crackOff = () => {
    CK.L.length = CK.P.length = CK.p = 0;
    City.crack.uFn.value = 0;
    City.crack.uFb.value.set(0, 0, 0, 0);
    UX.z = 0;
    if (M.r) M.r.visible = !1;
  };
  const sd = (s, x, z) => {
    const ex = s[2] - s[0],
      ez = s[3] - s[1],
      t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez), 0, 1);
    return Math.hypot(x - s[0] - ex * t, z - s[1] - ez * t);
  };
  Wd.hole = (x, z) => {
    if (!CK.p) return !1;
    const b = City.crack.uFb.value;
    if (Math.hypot(x - b.x, z - b.y) > b.z) return !1;
    for (let i = 0; i < Math.min(CK.L.length, CK.p); i++) if (sd(CK.L[i], x, z) < CK.v) return !0;
    return !1;
  };
  /* it runs along its line at v lengths a second, and opens as it goes */
  const crackStep = (dt, v) => {
    if (!CK.L.length) return;
    const was = Math.ceil(CK.p),
      n0 = CK.L.length;
    CK.p = Math.min(n0, CK.p + dt * v);
    CK.v += (CK.w - CK.v) * Math.min(1, dt * 0.5);
    const n = Math.ceil(CK.p),
      U = City.crack.uFa.value;
    for (let i = 0; i < n; i++) {
      const s = CK.L[i],
        t = i === n - 1 ? clamp(CK.p - i, 0.02, 1) : 1;
      U[i].set(s[0], s[1], mix(s[0], s[2], t), mix(s[1], s[3], t));
    }
    City.crack.uFn.value = n;
    City.crack.uFb.value.w = CK.v;
    UX.z = 1;
    M.r.visible = !0;
    M.r.geometry.setDrawRange(0, CK.ix[Math.max(0, n - 1)] || 0);
    if (n > was) {
      const s = CK.L[n - 1],
        x = (s[0] + s[2]) / 2,
        z = (s[1] + s[3]) / 2,
        p = V3(x, GY, z),
        d = p.distanceTo(G.cam.position);
      Snd.at(Math.random() < 0.5 ? 'crunch' : 'rubble', p, G.cam.position, 1, 0.3 + 0.2 * Math.random());
      if (d < 1500) {
        const big = CK.w > 2;
        for (let i = 0; i < (big ? 3 : 2); i++) {
          v0.set(mix(s[0], s[2], Math.random()), GY + 0.4, mix(s[1], s[3], Math.random()));
          Gt.burst('stone', v0, { x: 0, y: big ? 11 : 4, z: 0 }, big ? 90 : 34, big ? 7 : 3, { r: CK.w + 1 });
          Gt.burst('chunk', v0, { x: 0, y: big ? 13 : 4, z: 0 }, big ? 40 : 12, big ? 8 : 3, { r: CK.w + 1 });
          if (big) Sh.rubble(v0, { x: 0, y: 9, z: 0 }, 9, 8, 1.3, { r: CK.w });
        }
        Bl.shake = Math.max(Bl.shake || 0, clamp(90 / (d + 60), 0, 0.9));
      }
      /* houses that stand over it lose the ground under their feet */
      if (CK.w > 2)
        for (const c of sort(houses(x, z, 60, 0, 500), (c) => sd(s, c.x, c.z) - Math.min(c.w, c.d) * 0.5).slice(0, 3))
          if (c.v < CK.w + 2) {
            const l = Math.hypot(x - c.x, z - c.z) || 1;
            fell(c, (x - c.x) / l, (z - c.z) / l, 0.75, 3);
          }
    }
    for (const c of Cars.D)
      if (!c.dead && c.mode !== 1 && Wd.hole(c.x, c.z)) {
        c.mode = 1;
        c.sl = 0;
        c.vx = c.dx * c.sp;
        c.vz = c.dz * c.sp;
        c.wx += rn() * 2;
        c.wz += rn() * 2;
      }
  };
  {
    const f0 = Sh.floor;
    Sh.floor = (x, z) => (CK.p && Wd.hole(x, z) ? -60 : f0(x, z));
  }
  /* ================= stones from the sky ================= */
  const MT = [];
  const stone = (T, r, t = 7) => {
    if (MT.length >= NM) return;
    const a = 2.1 + rn() * 0.7,
      v = 230 + Math.random() * 90,
      e = 0.62 + Math.random() * 0.35,
      d = V3(Math.cos(a) * Math.cos(e), -Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(v);
    MT.push({ p: T.clone().addScaledVector(d, -t), v: d, r, t: 0, s: Math.random() });
  };
  const land = (m) => {
    const p = m.p.clone(),
      wet = City.cls(p.x, p.z) === 0 && p.y < 6,
      d = p.distanceTo(G.cam.position),
      k = clamp(m.r / 6, 0.45, 1.5);
    if (wet) Bl.boom(V3(p.x, 1, p.z), 30 * k, { wet: 1 });
    else {
      if (p.y < GY + 14) {
        p.y = GY + 1.5;
        Gd.crater(p, 9 * k, 3.4 * k, m.v);
      }
      Bl.big(p, v0.copy(m.v).multiplyScalar(0.1), 1.25 * k);
      Gt.burst('stone', p, { x: 0, y: 24, z: 0 }, 220 * k, 26, { r: 4 });
      Gt.burst('chunk', p, { x: 0, y: 26, z: 0 }, 120 * k, 24, { r: 4 });
      Sh.rubble(p, { x: m.v.x * 0.05, y: 19, z: m.v.z * 0.05 }, 26 * k, 22, 1.4, { r: 4 });
      const L = sort(houses(p.x, p.z, 46, 0, 500), (c) => c.q);
      if (L[0] && L[0].q < Math.max(L[0].w, L[0].d) * 0.6 + 9) fell(L[0], -m.v.x / 300, -m.v.z / 300, 0.8, 8, Math.max(GY + 2, p.y - 8));
    }
    Bl.shake = Math.max(Bl.shake || 0, clamp((260 * k) / (d + 90), 0, 1.6));
    Wd.hits = (Wd.hits || 0) + 1;
  };
  const stones = (dt) => {
    let n = 0;
    for (let i = MT.length - 1; i >= 0; i--) {
      const m = MT[i];
      m.t += dt;
      m.p.addScaledVector(m.v, dt);
      const x = m.p.x,
        y = m.p.y,
        z = m.p.z;
      if (S.alive && !Fj.on && !S.gnd && m.p.distanceTo(S.pos) < 16 + m.r) {
        S.wreckNow(m.p.clone(), v0.copy(m.v).normalize().negate().clone(), S.V * 0.6, 'air');
        MT.splice(i, 1);
        continue;
      }
      if (y < GY + 1 || (y < 560 && y < City.top(x, z))) {
        land(m);
        MT.splice(i, 1);
      }
    }
    for (const m of MT) {
      const L = Math.min(1050, m.v.length() * m.t * 0.9 + 40),
        l = m.v.length();
      M.ma.setXYZW(n, m.p.x, m.p.y, m.p.z, m.r);
      M.mb.setXYZW(n, (m.v.x / l) * L, (m.v.y / l) * L, (m.v.z / l) * L, m.s);
      n++;
    }
    M.m.visible = M.mt.visible = n > 0;
    M.m.geometry.instanceCount = M.mt.geometry.instanceCount = n;
    if (n) M.ma.needsUpdate = M.mb.needsUpdate = !0;
  };
  /* ================= the sea ================= */
  const SE = { on: 0, f: 0, x: 0, z: 0 };
  const near = (x, z, R) => {
    let b = null;
    for (let r = 60; r < R && !b; r += 90)
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU,
          c = Math.cos(a),
          s = Math.sin(a);
        if (City.cls(x + c * r, z + s * r) !== 0) continue;
        /* open water, not a river: another 900 m of it */
        let o = 0;
        for (let k = 1; k < 10; k++) if (City.cls(x + c * (r + k * 100), z + s * (r + k * 100)) === 0) o++;
        if (o > 7) {
          b = [x + c * r, z + s * r];
          break;
        }
      }
    return b;
  };
  /* how far it is to the shore, on both sides of it: 8 km square */
  const shore = (X, Z) => {
    const N = 1024,
      x0 = X - 4096,
      z0 = Z - 4096,
      D = [new Uint16Array(N * N).fill(60000), new Uint16Array(N * N).fill(60000)],
      T = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const w = City.cls(x0 + (i + 0.5) * 8, z0 + (j + 0.5) * 8) === 0;
        D[w ? 1 : 0][j * N + i] = 0;
      }
    for (const d of D) {
      for (let o = N + 1; o < N * N; o++) d[o] = Math.min(d[o], d[o - 1] + 3, d[o - N] + 3, d[o - N - 1] + 4, d[o - N + 1] + 4);
      for (let o = N * N - N - 2; o >= 0; o--) d[o] = Math.min(d[o], d[o + 1] + 3, d[o + N] + 3, d[o + N + 1] + 4, d[o + N - 1] + 4);
    }
    /* D[0]: metres out to sea, D[1]: metres inland, in thirds of a cell */
    for (let o = 0; o < N * N; o++) {
      T[o * 4] = Math.min(255, (D[0][o] * 8) / 3 / 16);
      T[o * 4 + 1] = Math.min(255, (D[1][o] * 8) / 3 / 16);
      T[o * 4 + 3] = 255;
    }
    if (!FU.tCd.value) {
      const t = new THREE.DataTexture(T, N, N, THREE.RGBAFormat);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      FU.tCd.value = t;
    } else FU.tCd.value.image.data = T;
    FU.tCd.value.needsUpdate = !0;
    FU.uCd.value.set(x0, z0, 1 / 8192, 0);
    SE.T = T;
  };
  const cdd = (x, z, k) => {
    const c = FU.uCd.value,
      i = ((x - c.x) / 8) | 0,
      j = ((z - c.y) / 8) | 0;
    return !SE.T || i < 0 || j < 0 || i > 1023 || j > 1023 ? -1 : SE.T[(j * 1024 + i) * 4 + k] * 16;
  };
  const fl = { h: 0, d: 0, y: 0 };
  /* height of the flood at a place: h over its bed, d metres behind the front, y in the world */
  Wd.flood = (x, z) => {
    fl.h = 0;
    fl.d = -1e4;
    if (!SE.on || cdd(x, z, 0) < 0) return fl;
    const W = FU.uFw.value,
      u = -x * W.y + z * W.x,
      d = W.z + (vn(u / 170, 3) - 0.5) * 70 + (vn(u / 43, 8) - 0.5) * 16 - (x * W.x + z * W.y),
      g = cdd(x, z, 1),
      A = W.w * mix(1, 0.34, ss(0, 1900, g));
    fl.d = d;
    fl.h = A * ss(-3, 8, d) * (0.66 + 0.5 * Math.exp(-Math.max(d, 0) / 55)) * FU.uFw2.value.x;
    fl.y = (g > 12 ? GY : 0) + fl.h;
    return fl;
  };
  const seaGo = () => {
    foc(v0);
    const q = near(v0.x + (S.alive ? S.vel.x * 9 : 0), v0.z + (S.alive ? S.vel.z * 9 : 0), 9000) || near(1200, 2600, 9000);
    if (!q) return 0;
    const [X, Z] = q;
    shore(X, Z);
    /* which way is inland */
    let lx = 0,
      lz = 0;
    for (let i = 0; i < 900; i++) {
      const a = i * 2.39996,
        r = 1500 * Math.sqrt((i + 0.5) / 900),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        w = City.cls(X + x, Z + z) === 0 ? -1 : 1;
      lx += (x / 1500) * w;
      lz += (z / 1500) * w;
    }
    const l = Math.hypot(lx, lz) || 1;
    lx /= l;
    lz /= l;
    Object.assign(SE, { on: 1, t: 0, X, Z, s0: X * lx + Z * lz, dr: 0, b: 1, hold: 0, c: 0 });
    FU.uFw.value.set(lx, lz, SE.s0 - 2900, 3);
    FU.uFw2.value.set(1, 0, 3900, 4200);
    for (const k of ['w', 'b', 'j']) M[k].visible = !0;
    M.jm.uniforms.uMd.value = 2;
    M.jm.uniforms.uK.value = 1;
    return 1;
  };
  const seaOff = () => {
    SE.on = 0;
    if (!M.w) return;
    M.w.visible = M.b.visible = !1;
    M.b.material.uniforms.uDr.value = 0;
    FU.uFw.value.set(1, 0, -1e5, 0);
    for (const b of Lv.B)
      if (b.ov) {
        b.ov = null;
        b.on = 0;
      }
  };
  const boats = (dt) => {
    const W = FU.uFw.value;
    for (const b of Lv.B) {
      if (!b.on || b.sk) continue;
      const f = Wd.flood(b.x, b.z),
        t = Lv.T[b.k];
      let o = b.ov;
      if (f.d > -6 && f.h > 0.4) {
        if (!o) o = b.ov = { y: 0, ro: 0, pi: 0, w: 1, v: 0, s: rn() * 0.5 };
        const g = cdd(b.x, b.z, 1) > 12,
          v = f.h > t.h * 0.12 + 0.7 ? clamp(9 + f.h * 0.9, 0, 21) * Math.exp(-Math.max(0, f.d - 60) / 700) : 0;
        o.v += (v - o.v) * Math.min(1, dt * 1.2);
        const nx = b.x + W.x * o.v * dt,
          nz = b.z + W.y * o.v * dt,
          hit = o.v > 4 && City.hit(nx + W.x * t.L * 0.3, GY + 4, nz + W.y * t.L * 0.3);
        if (hit) {
          Bd.poke(V3(nx + W.x * t.L * 0.35, GY + 4, nz + W.y * t.L * 0.35), V3(W.x * o.v, 0, W.y * o.v), o.v, 3, t.big ? 1 : 0);
          Snd.at('crunch', V3(nx, 5, nz), G.cam.position, 1, 0.6);
          o.v *= 0.25;
          o.s += rn() * 0.8;
        } else {
          b.x = nx;
          b.z = nz;
        }
        /* turns broadside, rolls, rides up the front */
        b.a += o.s * dt * clamp(o.v / 10, 0, 1);
        const e = Math.min(1, dt * 1.6);
        o.y += (Math.max(f.y - 0.3, g ? GY + t.h * 0.05 : -0.5) - o.y) * Math.min(1, dt * 2.4);
        const fr = Math.exp(-Math.max(0, f.d) / 40);
        o.ro += ((g && !v ? Math.sign(o.s) * 0.32 : fr * 0.55 * Math.sin(b.s * 9 + G.t * 0.9)) - o.ro) * e;
        o.pi += (fr * 0.34 * Math.cos(Math.atan2(W.y, W.x) - b.a) - o.pi) * e;
        o.w = v ? 1.6 : 0;
      } else if (SE.dr > 30 && cdd(b.x, b.z, 0) >= 0 && cdd(b.x, b.z, 0) < SE.dr - 40) {
        /* left on the mud */
        if (!o) o = b.ov = { y: 0, ro: 0, pi: 0, w: 1, v: 0, s: rn() * 0.5 };
        const e = Math.min(1, dt * 0.6);
        o.y += (0.35 - t.h * 0.02 - o.y) * e;
        o.ro += (Math.sign(o.s) * 0.26 - o.ro) * e;
        o.w += (0 - o.w) * e;
      }
    }
  };
  /* cars that the water reaches: lifted, turned over, carried off */
  const carsIn = (dt, W, V) => {
    for (const c of Cars.D) {
      if (c.dead) continue;
      const f = Wd.flood(c.x, c.z);
      if (f.h < 0.5) continue;
      if (c.mode !== 1) {
        if (!c.mode) {
          c.vx = c.dx * c.sp;
          c.vz = c.dz * c.sp;
        }
        c.mode = 1;
        c.wx += rn() * 3;
        c.wz += rn() * 3;
        c.wy += rn() * 2;
        Cars.hurt(c, 3, 0.2 + 0.4 * Math.random(), rn() > 0 ? 1 : -1);
      }
      c.sl = 0;
      const v = V * Math.exp(-Math.max(0, f.d - 40) / 500),
        k = Math.min(1, dt * 1.7);
      c.vx += (W.x * v - c.vx) * k;
      c.vz += (W.y * v - c.vz) * k;
      const dy = f.y - 0.95 - 0.5 * ((c.q * 7) % 1) - c.y;
      if (dy > -0.6) {
        c.vy += clamp(dy * 7, -4, 22) * dt + 9.81 * dt * clamp(dy + 0.6, 0, 1);
        c.vy *= 1 - Math.min(0.5, dt * 2.4);
        c.wx *= 1 - dt * 0.9;
        c.wz *= 1 - dt * 0.9;
      }
    }
  };
  const seaStep = (dt) => {
    if (!SE.on) return;
    const W = FU.uFw.value,
      U = FU.uFw2.value,
      c = G.cam.position;
    SE.t += dt;
    const run = W.z - SE.s0 /* how far the front has come inland */,
      V = run < -200 ? 62 : run < 0 ? 40 : clamp(33 - run * 0.0125, 7, 33);
    U.y = -c.x * W.y + c.z * W.x;
    /* first the water goes */
    SE.dr = 430 * ss(0, 17, SE.t);
    M.b.material.uniforms.uDr.value = SE.dr;
    if (SE.t > 9 && run < 1950) W.z += V * dt;
    W.w = mix(3, 15.5, ss(-2400, -120, run));
    M.b.visible = run < 500;
    if (run >= 1950 || SE.end) {
      SE.hold += dt;
      if (SE.hold > 16 || SE.end) {
        U.x = Math.max(0, U.x - dt / (SE.end ? 7 : 30));
        if (U.x <= 0.01) {
          SE.end = 0;
          seaOff();
          M.j.visible = !1;
          return;
        }
      }
    }
    M.jm.uniforms.uFlow.value.x += dt * 3;
    /* near the front */
    const dc = Math.abs(c.x * W.x + c.z * W.y - W.z);
    if (run > -400 && run < 1950 && dc < 2600) {
      const at = (u) => {
          const d = W.z + (vn(u / 170, 3) - 0.5) * 70;
          return v0.set(W.x * d - W.y * u, 0, W.y * d + W.x * u);
        },
        w = clamp(dc * 0.7 + 150, 150, 700);
      /* spray off the crest */
      let n = Math.min(9, dt * 210);
      while (n > 0 && Math.random() < n) {
        n--;
        at(U.y + rn() * 2 * w);
        const g = cdd(v0.x, v0.z, 1),
          h = W.w * mix(1, 0.34, ss(0, 1900, g));
        v0.y = (g > 12 ? GY : 0) + h * (0.55 + 0.5 * Math.random());
        const s = 1.4 + Math.random() * 1.6;
        Fx.emit({ p: v0, v: V3(W.x * (V * 1.05 + 4) + rn() * 7, 3 + Math.random() * 7, W.y * (V * 1.05 + 4) + rn() * 7), s, gs: 5.5, type: 0, life: 1.1 + Math.random() * 1.2, a: 0.5, c: [0.83, 0.86, 0.87], drag: 0.7, buoy: -9 });
      }
      if ((SE.c -= dt) < 0) {
        SE.c = 0.16;
        at(U.y + rn() * 2 * Math.min(w, 420));
        const g = cdd(v0.x, v0.z, 1),
          p = v0.clone();
        if (g > 12 && g < 1500) {
          const L = sort(houses(p.x + W.x * 14, p.z + W.y * 14, 42, 0, 400), (q) => q.q),
            q = L[0];
          if (q) {
            const E = 1 - ss(300, 1500, g);
            if (q.h < 13) Math.random() < 0.35 + 0.6 * E && fell(q, -W.x, -W.y, 1, 9);
            else if (q.h < 40 && Math.random() < 0.3 * E) fell(q, -W.x, -W.y, 0.8, 8);
            else {
              /* the lower floors are gutted, the frame stands */
              const x = q.x - W.x * (Math.min(q.w, q.d) * 0.5 + 1),
                z = q.z - W.y * (Math.min(q.w, q.d) * 0.5 + 1);
              if (Math.random() < 0.4 && Bd.L.length < Bd.I.LIM * 0.7 && Bd.room() > 6000) Bd.poke(V3(x + W.x * 3, GY + 3, z + W.y * 3), V3(W.x * V, 0, W.y * V), V, 4);
              Gt.burst('glass', V3(x, GY + 4, z), { x: W.x * 9, y: 4, z: W.y * 9 }, 70, 7, { r: 6 });
            }
            for (let i = 0; i < 9; i++)
              Fx.emit({ p: V3(q.x - W.x * q.w * 0.5 + rn() * q.w, GY + 5, q.z - W.y * q.d * 0.5 + rn() * q.d), v: V3(rn() * 8, 11 + Math.random() * 12, rn() * 8), s: 2, gs: 6, type: 0, life: 1.6 + Math.random(), a: 0.5, c: [0.83, 0.85, 0.85], drag: 0.6, buoy: -11 });
          }
          Lo.mix?.('hull', V3(p.x, GY + 5, p.z), V3(W.x * V, 5, W.y * V), 5, 6, { r: 6, u: 0.3 });
          G.folk?.blast(V3(p.x, GY + 1, p.z), 16, 26);
          if (Math.random() < 0.3) {
            for (const s of St.S) {
              if (Math.abs(s.x - p.x) > 60 || Math.abs(s.z - p.z) > 60 || s.kind === 'pier' || s.y0 > GY + 6) continue;
              St.hit(s, V3(s.x - W.x * s.rx * 0.6, GY + 3, s.z - W.y * s.rz * 0.6), 5, V3(W.x * V, 0, W.y * V), 0.5);
              break;
            }
          }
        }
        /* the traffic near it becomes loose */
        if (g > 0 && dc < 900) carsHere(p.x + W.x * 90, p.z + W.y * 90, 190);
      }
      Bl.shake = Math.max(Bl.shake || 0, clamp(60 / (dc + 90) - c.y * 0.0006, 0, 0.34));
    }
    boats(dt);
    carsIn(dt, W, Math.max(6, V * 0.75));
    if (S.alive) {
      const f = Wd.flood(S.pos.x, S.pos.z);
      if (f.h > 1.2 && S.pos.y - 4.6 < f.y) S.wreckNow(V3(S.pos.x - W.x * 6, f.y - 1, S.pos.z - W.y * 6), V3(-W.x, 0.35, -W.y).normalize(), Math.max(S.V * 0.7, 26), 'sea');
    } else if (Wr.on)
      for (const b of Wr.B) {
        if (!b.on) continue;
        const f = Wd.flood(b.p.x, b.p.z);
        if (f.h < 0.8 || b.p.y > f.y + 1) continue;
        b.rest = 0;
        b.v.x += (W.x * V * 0.6 - b.v.x) * Math.min(1, dt * 0.8);
        b.v.z += (W.y * V * 0.6 - b.v.z) * Math.min(1, dt * 0.8);
        b.v.y += (f.y - b.p.y > 0 ? 13 : 0) * dt;
      }
  };
  /* ---------- cars of a place become things with weight; only so many places at once ---------- */
  const carsHere = (x, z, R) => {
    if (Cars.C.length >= 9 || G.cam.position.y > 700) return;
    for (const c of Cars.C) if (Math.hypot(c.x - x, c.z - z) < c.R * 0.9 + R * 0.35) return;
    if (Math.hypot(x - G.cam.position.x, z - G.cam.position.z) > 1200) return;
    Cars.region(x, z, R);
  };
  /* ================= the aircraft in it ================= */
  const GU = { t: 1, d: 0, l: 0, r: 0, p: 0, y: 0, s: 0, x: 0, z: 0 };
  const push = (h) => {
    const w = S.w,
      T = G.t;
    if (UV.z > 0.02 && Wd.on !== 'tornado') {
      const k = UV.z * (S.gnd ? 0.3 : 1);
      /* a gust takes hold for a second, from one side, and lets go */
      GU.t -= h;
      if (GU.t < 0) {
        GU.t = 1 + Math.random() * 2.6;
        GU.l = GU.d = 0.5 + Math.random() * 0.8;
        GU.r = (Math.random() < 0.5 ? -1 : 1) * (0.35 + 0.75 * Math.random());
        GU.p = rn() * 0.34;
        GU.y = rn() * 0.3;
        GU.s = rn() * 22;
        GU.x = UV.x * 13 + rn() * 9;
        GU.z = UV.y * 13 + rn() * 9;
        if (k > 0.4) {
          S.shake = Math.max(S.shake, 0.5 + 0.5 * k);
          Snd.whoosh?.(0.2 * k, GU.r > 0 ? 0.6 : -0.6);
        }
      }
      let e = 0;
      if (GU.d > 0) {
        GU.d -= h;
        e = Math.sin(Math.PI * clamp(1 - GU.d / GU.l, 0, 1));
      }
      const n = Math.sin(T * 2.3) * 0.5 + Math.sin(T * 5.1 + 1) * 0.3 + Math.sin(T * 9.7 + 2) * 0.2;
      if (S.gnd) {
        S.vel.x += S.R.x * n * k * 0.8 * h;
        S.vel.z += S.R.z * n * k * 0.8 * h;
        w.y += GU.y * e * k * 0.25 * h;
        return;
      }
      w.z += (GU.r * e * 1.25 + n * 0.22) * k * h;
      w.x += (GU.p * e + n * 0.05) * k * h;
      w.y += GU.y * e * 0.7 * k * h;
      S.vel.x += (GU.x * e + UV.x * 1.2) * k * h;
      S.vel.z += (GU.z * e + UV.y * 1.2) * k * h;
      S.vel.y += (GU.s * e + n * 4) * k * h;
    }
    if (TO.z > 0.05) {
      const y = S.pos.y - GY;
      axis(clamp(y, 0, 1300), v0);
      const dx = S.pos.x - v0.x,
        dz = S.pos.z - v0.z,
        d = Math.hypot(dx, dz) || 1,
        R = TO.z * (15 + 24 * Math.pow(clamp(y, 0, 1300) / 520, 1.6)) + 6;
      if (d < 900 && y < 1350) {
        const k = TO.z * Math.min(1, Math.pow(R / Math.max(d, R * 0.6), 0.9) * 1.5) * ss(900, 420, d),
          tx = -dz / d,
          tz = dx / d;
        /* round and round, inwards and up */
        S.vel.x += (tx * 27 - (dx / d) * 13) * k * h;
        S.vel.z += (tz * 27 - (dz / d) * 13) * k * h;
        S.vel.y += (15 + 9 * Math.sin(T * 3.1)) * k * h;
        w.z += (Math.sin(T * 2.7) * 1.1 + (tx * S.R.x + tz * S.R.z) * 0.9) * k * h;
        w.x += Math.sin(T * 3.9 + 1) * 0.5 * k * h;
        w.y += Math.sin(T * 1.9) * 0.4 * k * h;
        S.shake = Math.max(S.shake, k * 1.1);
        if (d < R + 22 && Math.random() < h * 0.55 * TO.z) {
          const L = ['woL', 'woR', 'e1', 'e4', 'e2', 'e3', 'fin', 'stL', 'stR'].filter((q) => Jet.parts[q]?.userData.on),
            q = L[(Math.random() * L.length) | 0];
          if (q) S.lose(q, S.pos.clone().addScaledVector(S.R, q.at(-1) === 'L' || q === 'e1' || q === 'e2' ? -18 : 18), V3(tx, 0.4, tz).normalize(), S.vel.clone());
        }
      }
    }
    if (UX.w > 0.05 && S.gnd) {
      S.vel.x += Math.sin(T * 17) * 2.6 * UX.w * h;
      S.vel.z += Math.cos(T * 14.3) * 2.6 * UX.w * h;
      w.z += Math.sin(T * 12) * 0.12 * UX.w * h;
      S.shake = Math.max(S.shake, 0.5 * UX.w);
    }
  };
  {
    const s0 = S.step;
    S.step = (h) => {
      s0(h);
      if (Wd.on && S.alive && !Rd.on) push(h);
    };
  }
  /* ================= the funnel at work ================= */
  let ct = 0,
    at = 0;
  const torStep = (dt, k) => {
    TO.w += dt;
    const W = Wd.W;
    TO.z += clamp(W.size * k - TO.z, -dt * 0.35, dt * 0.22);
    if (TO.z < 0.02) return;
    foc(v0);
    /* it drifts, wavers, and is drawn towards whoever flies there */
    let gx = v0.x + (S.alive ? S.vel.x * 5 : 0) - TO.x,
      gz = v0.z + (S.alive ? S.vel.z * 5 : 0) - TO.y;
    const l = Math.hypot(gx, gz) || 1,
      a = Math.sin(TO.w * 0.13) * 0.9 + Math.sin(TO.w * 0.041 + 2) * 0.7,
      c = Math.cos(a),
      s = Math.sin(a),
      v = 17 * ss(20, 160, l);
    gx /= l;
    gz /= l;
    TO.x += (gx * c - gz * s) * v * dt;
    TO.y += (gx * s + gz * c) * v * dt;
    /* left behind: it goes, and another one comes down ahead */
    if (l > 3800 && S.alive) {
      W.lost = (W.lost || 0) + dt;
      if (W.lost > 3) {
        W.lost = 0;
        torPut();
      }
    } else W.lost = 0;
    axis(4, v1);
    const x = v1.x,
      z = v1.z,
      cp = G.cam.position,
      d = Math.hypot(x - cp.x, z - cp.z);
    Bl.shake = Math.max(Bl.shake || 0, clamp((90 * TO.z) / (d + 80) - 0.12, 0, 0.6));
    const R = 24 + 46 * TO.z;
    if ((ct -= dt) < 0) {
      ct = 0.2;
      if (d < 1000) carsHere(x + gx * 60, z + gz * 60, 170);
      const L = houses(x, z, R + 20, 0, 400);
      if (L.length) {
        const q = L[(Math.random() * L.length) | 0],
          e = Math.hypot(q.x - x, q.z - z) || 1,
          tx = -(q.z - z) / e,
          tz = (q.x - x) / e;
        if (q.h < 15 && e < R) fell(q, tx, tz, 1, 12);
        else if (q.h < 45 && e < R * 0.6 && Math.random() < 0.2) fell(q, tx, tz, 0.8, 9);
        else if (Bd.L.length < Bd.I.LIM * 0.7 && Bd.room() > 5000 && Math.random() < 0.5) {
          const y = GY + 3 + Math.random() * Math.max(4, q.h - 5),
            p = V3(q.x - (tx * q.w) / 2 + tx * 2, Math.min(y, GY + q.h - 1), q.z - (tz * q.d) / 2 + tz * 2);
          Bd.poke(p, V3(tx * 40, 14, tz * 40), 40, 3.4);
        }
        const p = V3(q.x, GY + Math.min(q.h, 14), q.z),
          u = V3(tx * 26 - ((q.x - x) / e) * 10, 22 + Math.random() * 16, tz * 26 - ((q.z - z) / e) * 10);
        if (d < 1300) {
          Gt.burst('plate', p, u, 40, 9, { r: 5 });
          Gt.burst('chunk', p, u, 26, 9, { r: 5 });
          Sh.bits('duct', p, u, 2, 9, { r: 4 });
          Sh.bits('glass', p, u, 8, 9, { r: 5, s: 0.3 });
        }
        /* a transformer goes: blue-green light in the dust */
        if (Math.random() < 0.09) {
          p.y = GY + 9;
          Fx.emit({ p, s: 26, type: 4, life: 0.16, a: 0.9, c: [0.35, 1, 0.85], drag: 0 });
          Bl.glow?.(p, 22, 0.25);
          Snd.at('impact', p, cp, 0.6, 1.6);
        }
      }
      for (const q of St.S) {
        if (Math.abs(q.x - x) > R + q.rx || Math.abs(q.z - z) > R + q.rz || q.kind === 'pier' || q.y0 > GY + 6 || Math.random() < 0.8) continue;
        St.hit(q, V3(q.x, GY + 4 + Math.random() * (q.h - GY) * 0.6, q.z), 6, V3(rn() * 50, 22, rn() * 50), 0.6);
      }
      G.folk?.blast(V3(x, GY + 1, z), R * 0.7, 20);
    }
    for (const q of Cars.D) {
      if (q.dead) continue;
      const dx = q.x - x,
        dz = q.z - z,
        e = Math.hypot(dx, dz) || 1;
      if (e > R * 1.5 || q.y > 260) continue;
      const f = ss(R * 1.5, R * 0.5, e) * TO.z;
      if (q.mode !== 1) {
        if (f < 0.12) continue;
        q.mode = 1;
        q.vx = q.dx * q.sp;
        q.vz = q.dz * q.sp;
        q.wx += rn() * 5;
        q.wz += rn() * 5;
      }
      q.sl = 0;
      const m = Math.sqrt(1500 / q.m);
      q.vx += ((-dz / e) * 44 - (dx / e) * 26) * f * m * dt;
      q.vz += ((dx / e) * 44 - (dz / e) * 26) * f * m * dt;
      q.vy += (9.8 + 15 * Math.random()) * f * m * dt * (q.y < 130 ? 1 : 0.4);
      q.wx += rn() * 9 * f * dt;
      q.wy += 3 * f * dt;
    }
  };
  const torPut = () => {
    foc(v0);
    const f = S.alive ? Math.atan2(S.vel.z, S.vel.x) : Math.random() * TAU,
      r = S.alive && !S.gnd ? 1900 : 1100,
      a = f + rn() * 0.7;
    let x = v0.x + Math.cos(a) * r,
      z = v0.z + Math.sin(a) * r;
    /* over the city rather than over the sea */
    for (let i = 0; i < 14 && City.cls(x, z) !== 1; i++) {
      const b = f + rn() * (0.8 + i * 0.3);
      x = v0.x + Math.cos(b) * r;
      z = v0.z + Math.sin(b) * r;
    }
    TO.set(x, z, 0.03, Math.random() * 60);
  };
  /* ================= the earth shakes ================= */
  const ramp = (t, a, b, c) => ss(0, a, t) * (1 - ss(b, c, t));
  const quakeFx = (dt, A, rate) => {
    const W = Wd.W,
      cp = G.cam.position;
    UX.w = A;
    UQ.z += dt * (0.4 + 0.6 * Math.min(1, A));
    const low = 1 - ss(60, 900, cp.y - GY);
    Bl.shake = Math.max(Bl.shake || 0, A * (0.09 + 0.4 * low));
    W.f = (W.f ?? 1.5) - dt * rate * (A > 0.35 ? 1 : 0);
    if (W.f < 0) {
      W.f = 0.7 + Math.random();
      foc(v0);
      const F = S.alive ? S.vel : v1.set(0, 0, 0);
      const L = houses(v0.x + F.x * 3, v0.z + F.z * 3, 780, W.h0 ?? 12, 400).filter((c) => c.q > 90 && !Vs.clear(c.x, c.z, 10));
      if (L.length) {
        const c = sort(L, (c) => -seen(c.x, c.z) * 1.1 - Math.min(c.h, 150) / 190 + Math.abs(c.q - 330) / 900 + Math.random() * 0.5)[0],
          a = Math.random() * TAU;
        fell(c, Math.cos(a), Math.sin(a), 0.5 + 0.35 * Math.random(), 4);
      }
    }
    /* panes and plaster rain down on the pavements, alarms go off */
    W.g = (W.g ?? 0) - dt * A;
    if (W.g < 0) {
      W.g = 0.12;
      const L = houses(cp.x, cp.z, 230, 8, 400);
      if (L.length && low > 0.1) {
        const c = L[(Math.random() * L.length) | 0],
          s = Math.random() < 0.5 ? -1 : 1,
          ca = Math.cos(c.a),
          sa = Math.sin(c.a),
          k = Math.random() < 0.5,
          u = k ? (s * c.w) / 2 + s * 0.4 : rn() * c.w,
          v = k ? rn() * c.d : (s * c.d) / 2 + s * 0.4,
          p = V3(c.x + ca * u - sa * v, GY + 3 + Math.random() * (c.h - 3), c.z + sa * u + ca * v);
        Gt.burst('glass', p, { x: 0, y: -1, z: 0 }, 34, 2, { r: 2.4 });
        Gt.burst('stone', p, { x: 0, y: -1, z: 0 }, 12, 2, { r: 2 });
        if (Math.random() < 0.25) Snd.at('glass', p, cp, 0.4, 0.8 + Math.random() * 0.4);
      }
      if (low > 0.2) carsHere(cp.x, cp.z, 220);
      for (const c of Cars.D) if (!c.mode && !c.dead) c.re = Math.min(c.re, 0.1);
    }
    W.a = (W.a ?? 2) - dt * A;
    if (W.a < 0) {
      W.a = 0.7 + Math.random() * 1.8;
      const a = Math.random() * TAU,
        r = 30 + Math.random() * 260;
      alarm(v0.set(cp.x + Math.cos(a) * r, GY + 1, cp.z + Math.sin(a) * r));
    }
    /* cranes, masts and gantries: long, thin, and never meant for this */
    W.c = (W.c ?? 6) - dt * A;
    if (W.c < 0) {
      W.c = 5 + Math.random() * 5;
      foc(v0);
      const L = St.S.filter((s) => s.kind === 'steel' && !s.pl && s.h > GY + 26 && s.rx < 70 && Math.hypot(s.x - v0.x, s.z - v0.z) < 1500 && !s.mem);
      const s = L[(Math.random() * L.length) | 0];
      if (s) St.hit(s, V3(s.x, GY + (s.h - GY) * (0.15 + 0.4 * Math.random()), s.z), 5, V3(rn() * 24, -4, rn() * 24), 0.5);
    }
  };
  const TG = { sn: 0, wi: 0, pw: 0, hw: 0, ro: 0, de: 0, hi: 0, as: 0 /* ash that falls like snow */ };
  let wh = 0;
  /* ================= the seven ================= */
  const K = {
    rain: {
      n: ['特大暴雨', 'Cloudburst'],
      l: 150,
      go() {
        TG.wi = 0.16;
        TG.hi = 0.05;
        TG.ro = 0.05;
      },
    },
    snow: {
      n: ['大雪', 'Heavy snow'],
      l: 200,
      go() {
        TG.sn = 1;
        TG.wi = 0.07;
        TG.hw = 0.03;
      },
    },
    typhoon: {
      n: ['超强台风', 'Typhoon'],
      l: 170,
      go() {
        TG.wi = 1;
        TG.pw = 0.34;
        TG.hw = 0.15;
        TG.ro = 0.4;
        TG.hi = 0.1;
        wh = Math.random() * TAU;
      },
      step(dt, W) {
        const cp = G.cam.position;
        W.f = (W.f ?? 5) - dt * UV.z;
        if (W.f < 0) {
          W.f = 3.5 + Math.random() * 5;
          foc(v0);
          /* cranes first, then a roof somewhere */
          const L = St.S.filter((s) => s.kind === 'steel' && !s.pl && s.h > GY + 22 && s.rx < 70 && Math.hypot(s.x - v0.x, s.z - v0.z) < 1400 && !s.mem),
            s = L[(Math.random() * L.length) | 0];
          if (s && Math.random() < 0.6) St.hit(s, V3(s.x, GY + (s.h - GY) * (0.12 + 0.5 * Math.random()), s.z), 5, V3(UV.x * 34, 0, UV.y * 34), 0.6);
          else {
            const H = houses(v0.x + (S.alive ? S.vel.x * 2.5 : 0), v0.z + (S.alive ? S.vel.z * 2.5 : 0), 420, 6, 60);
            const c = H[(Math.random() * H.length) | 0];
            if (c && Bd.L.length < Bd.I.LIM * 0.6 && Bd.room() > 6000)
              for (let i = 0; i < 3; i++) Bd.poke(V3(c.x + rn() * c.w * 0.7, GY + c.h - 1, c.z + rn() * c.d * 0.7), V3(UV.x * 46, 14, UV.y * 46), 46, 3.6);
          }
        }
        /* trees near the camera go over */
        W.tr = (W.tr ?? 1) - dt * UV.z;
        if (W.tr < 0) {
          W.tr = 0.5 + Math.random();
          if (cp.y < 220) {
            const a = Math.random() * TAU,
              r = 20 + Math.random() * 130,
              p = V3(cp.x + Math.cos(a) * r, GY + 4, cp.z + Math.sin(a) * r);
            G.folk?.thud(p, 34, 500, 2);
          }
        }
      },
    },
    tornado: {
      n: ['龙卷风', 'Tornado'],
      l: 130,
      go(W) {
        W.size = 1.15 + Math.random() * 0.8;
        torPut();
        TG.wi = 0.3;
        TG.pw = 0.12;
        TG.hw = 0.05;
        M.jm.uniforms.uMd.value = 1;
        M.j.visible = !0;
      },
      step(dt, W) {
        torStep(dt, 1 - ss(W.l - 12, W.l, W.t));
        const d = Math.hypot(TO.x - G.cam.position.x, TO.y - G.cam.position.z);
        TG.ro = 0.16 + (0.9 * TO.z) / (1 + d / 260);
        TG.de = (0.7 * TO.z) / (1 + d / 330);
      },
      sky: 1,
    },
    quake: {
      n: ['大地震', 'Earthquake'],
      l: 46,
      go(W) {
        const a = Math.random() * TAU;
        UQ.set(Math.cos(a), Math.sin(a), 0, 0);
        TG.pw = 0.62;
        foc(v0);
        const f = S.alive ? Math.atan2(S.vel.z, S.vel.x) : a,
          sp = S.alive ? Math.min(S.V, 160) : 0;
        crackOff();
        for (let i = 0; i < 4 && CK.L.length < 34; i++)
          for (let k = 0; k < 12; k++) {
            const x = v0.x + Math.cos(f) * (sp * 5 + 60) + rn() * (260 + k * 60),
              z = v0.z + Math.sin(f) * (sp * 5 + 60) + rn() * (260 + k * 60);
            if (solid(x, z) && crack(x, z, f + rn() * 2.4, 11, 24) > 3) break;
          }
        if (CK.L.length) {
          CK.v = 0.05;
          dress(0.55, 0, 0.34);
        }
        W.h0 = 10;
      },
      step(dt, W) {
        const A = 0.16 * ramp(W.t, 1, 3, 6) + ramp(Math.max(0, W.t - 3.5), 4, 23, 39);
        quakeFx(dt, A, 0.75);
        if (W.t > 6) crackStep(dt, 2.2);
        TG.de = 1.1 * A;
        TG.ro = 0.5 * A;
        if (W.t > 30) TG.pw = 0.4;
      },
    },
    tsunami: {
      n: ['海啸', 'Tsunami'],
      l: 260,
      go(W) {
        if (!seaGo()) W.l = 0;
        W.s = 0;
      },
      step(dt, W) {
        if ((W.s -= dt) < 0 && W.t < 70) {
          W.s = 9.5;
          wail();
        }
        seaStep(dt);
        const c = G.cam.position,
          u = FU.uFw.value,
          d = Math.abs(c.x * u.x + c.z * u.y - u.z);
        TG.ro = SE.on ? (0.75 * ss(-2600, -300, u.z - SE.s0)) / (1 + d / 420) : 0;
        TG.de = TG.ro * 0.8;
        TG.pw = u.z - SE.s0 > 100 ? 0.5 : 0;
        if (!SE.on) W.t = Math.max(W.t, W.l);
      },
      end() {
        SE.end = 1;
      },
    },
    doom: {
      n: ['世界末日', 'End of the world'],
      l: 330,
      go(W) {
        const f = S.alive ? Math.atan2(S.vel.z, S.vel.x) : Math.random() * TAU;
        UQ.set(Math.cos(f), Math.sin(f), 0, 0);
        TG.pw = 0.55;
        TG.wi = 0.22;
        W.h0 = 34;
        W.m = 9;
        W.k = 7;
        crackOff();
      },
      step(dt, W) {
        const t = W.t,
          A = Math.min(1.25, ss(1, 9, t) * (0.72 + 0.38 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.61 + 1))) * (1 - ss(W.l - 40, W.l - 5, t));
        quakeFx(dt, Math.max(0, A), 0.35);
        const fly = S.alive && !S.gnd;
        /* the ground opens ahead and runs along under the aircraft */
        if ((W.k -= dt) < 0) {
          W.k = 1e9;
          foc(v0);
          const f = S.alive && S.V > 20 ? Math.atan2(S.vel.z, S.vel.x) : Math.random() * TAU,
            sp = S.alive ? Math.min(S.V, 170) : 0;
          crackOff();
          for (const [o, n] of [
            [0, 26],
            [1, 14],
          ])
            for (let k = 0; k < 16; k++) {
              const r = (fly ? sp * 6 : 120) + o * 420 + k * 40,
                x = v0.x + Math.cos(f) * r + rn() * (120 + k * 70),
                z = v0.z + Math.sin(f) * r + rn() * (120 + k * 70);
              if (solid(x, z) && crack(x, z, f + (o ? (Math.random() < 0.5 ? 1 : -1) * 0.9 : rn() * 0.5), n, 44) > 5) break;
            }
          if (CK.L.length) {
            CK.v = 0.4;
            dress(7.5, 1, 1);
            W.cr = 1;
          } else W.k = 6;
        }
        if (W.cr) crackStep(dt, 2.4);
        /* towers go down one after another on both sides of the way, the last one always just behind */
        W.d = (W.d ?? 6) - dt;
        if (W.d < 0) {
          W.d = 1.15 + Math.random() * 1.1;
          foc(v0);
          const vx = S.alive ? S.F.x : v1.x,
            vz = S.alive ? S.F.z : v1.z;
          if (!S.alive) {
            G.cam.getWorldDirection(v1);
          }
          const L = houses(v0.x + vx * 330, v0.z + vz * 330, 900, 52, 460).filter((c) => !Vs.clear(c.x, c.z, 10));
          const c = sort(L, (c) => {
            const dx = c.x - v0.x,
              dz = c.z - v0.z,
              a = dx * vx + dz * vz,
              s = Math.abs(dx * vz - dz * vx);
            return Math.abs(a - 260) / 420 + Math.abs(s - 150) / 260 - c.h / 260 + Math.random() * 0.4;
          })[0];
          if (c) {
            const s = Math.sign((c.x - v0.x) * vz - (c.z - v0.z) * vx) || 1,
              a = rn() * 1.4;
            fell(c, -vz * s * Math.cos(a) + vx * Math.sin(a), vx * s * Math.cos(a) + vz * Math.sin(a), 0.72, 9, GY + 2 + Math.random() * c.h * 0.2);
          }
        }
        /* stones */
        W.m -= dt;
        if (W.m < 0) {
          W.m = 0.9 + Math.random() * 2.3;
          foc(v0);
          G.cam.getWorldDirection(v1);
          const a = Math.atan2(v1.z, v1.x) + rn() * 1.5,
            r = (fly ? S.V * 6 : 140) + Math.random() * 900,
            x = v0.x + Math.cos(a) * r,
            z = v0.z + Math.sin(a) * r,
            H = houses(x, z, 170, 70, 460),
            q = H[(Math.random() * H.length) | 0],
            T = q && Math.random() < 0.5 ? V3(q.x, GY + q.h * (0.5 + 0.45 * Math.random()), q.z) : V3(x, GY, z);
          stone(T, 2.6 + Math.random() * Math.random() * 7, 6 + Math.random() * 3);
          /* and far away, only to be seen */
          if (Math.random() < 0.6) stone(V3(v0.x + Math.cos(a + rn()) * 5200, 0, v0.z + Math.sin(a + rn()) * 5200), 8, 9);
        }
        /* at last the sea */
        if (t > 62 && !W.sea) {
          W.sea = 1;
          if (seaGo()) {
            SE.t = 8;
            wail(0.07, 9);
            news('tsunami');
          }
        }
        if (W.sea) seaStep(dt);
        TG.de = 1.2 * A;
        TG.ro = 0.55;
        TG.hw = 0.06;
      },
      end() {
        SE.end = 1;
      },
    },
  };
  Wd.K = K;
  Wd.SKY = SKY;
  Wd.PS = PS;
  Wd.TG = TG;
  Wd.wind = (a) => (wh = a);
  Wd.quakeFx = quakeFx;
  Wd.MT = MT;
  Wd.wail = wail;
  Wd.alarm = alarm;
  Wd.audio = audio;
  Wd.carsHere = carsHere;
  Wd.fade = fade;
  Wd.cold = COLD;
  Wd.foc = foc;
  /* ================= on and off ================= */
  const rest = () => {
    Wd.was = 0;
    for (const k in TG) TG[k] = 0;
  };
  Wd.go = (k, l) => {
    if (!M.s || Wd.on === k) return;
    Wd.shut?.();
    const was = Wd.on;
    if (was) K[was].end?.(Wd.W);
    Wd.on = '';
    rest();
    if (k && !K[k]) k = '';
    if (was === 'tornado' || k) {
      if (k !== 'tornado' && M.jm.uniforms.uMd.value === 1) M.j.visible = !1;
      TO.z = 0;
      Fx.U.uFl0.value.w = 0;
    }
    if (k === 'tsunami' || k === 'doom' || k === 'quake') if (SE.on) seaOff();
    if (k) {
      if (base < 0) base = G.skyI;
      Wd.on = k;
      Wd.t = 0;
      Wd.W = { t: 0, l: l || (k === 'rain' || k === 'snow' || k === 'typhoon' ? 1e9 : K[k].l) };
      if (SKY[k]) fade(SKY[k][COLD() ? 1 : 0], k === 'doom' ? 10 : 6);
      else if (PS[G.skyI].lid) fade(base, 5);
      K[k].go(Wd.W);
      news(k);
      const n = K[k].n;
      Wd.toast?.(zh() ? n[0] : n[1]);
    } else if (base >= 0) {
      if (G.skyI !== base || fd) fade(base, 6);
      base = -1;
      news('clear', { was });
    }
    ui();
  };
  /* everything as it was, at once */
  Wd.reset = () => {
    if (!M.s) return;
    Wd.on = '';
    Wd.t = 0;
    rest();
    fd = null;
    if (base >= 0 && G.skyI !== base) {
      G.setSky(base);
      Fx.bakeShadow?.();
      Fx.envStep?.(S.pos, !0);
    }
    base = -1;
    UX.set(0, 0, 0, 0);
    UV.set(1, 0, 0, 0);
    UQ.set(1, 0, 0, 0);
    Fx.wx = Fx.wz = Rn.wx = Rn.wz = 0;
    Cars.sl = 1;
    G.damp = 0;
    MT.length = 0;
    stones(0);
    crackOff();
    seaOff();
    SE.end = 0;
    TO.set(0, 0, 0, 0);
    Fx.U.uFl0.value.w = 0;
    M.s.visible = M.j.visible = !1;
    hum(0, 0, 0, 0);
    Wd.wait = 0;
    Wd.hits = 0;
    ui();
  };
  Wd.TO = TO;
  Wd.SE = SE;
  Wd.CK = CK;
  Wd.stone = stone;
  Wd.busy = () => !!Wd.on;
  /* what the weather is worth in news and score */
  Wd.felled = () => fellN;
  Wd.init = () => {
    mkJunk();
    mkSnow();
    mkTor();
    mkWave();
    mkMet();
    mkRift();
    /* all of it is drawn once behind the loading picture */
    M.s.visible = M.j.visible = M.w.visible = M.b.visible = M.m.visible = M.mt.visible = M.r.visible = !0;
    FU.tCd.value = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    FU.tCd.value.needsUpdate = !0;
    Wd.shut = () => {
      Wd.shut = null;
      FU.tCd.value.dispose();
      FU.tCd.value = null;
      Wd.reset();
    };
    build();
  };
  /* ================= every picture ================= */
  Wd.step = (dt, fly, rep) => {
    if (!M.s) return;
    Wd.shut?.();
    skyStep(dt);
    if (Wd.on && !S.gta && !(Wd.on === 'nuke' && Nk.own)) Wd.go('');
    if (Wd.on) {
      const W = Wd.W;
      /* while a crash is shown again the weather stays as it is */
      if (!rep) {
        W.t += dt;
        Wd.t = W.t;
        K[Wd.on].step?.(dt, W);
        if (W.t >= W.l) Wd.go('');
      }
    } else {
      if (SE.on) seaStep(dt);
      if (TO.z > 0.02) TO.z = 0;
      if (UX.w > 0) UX.w = Math.max(0, UX.w - dt * 0.5);
      if (fly && Wd.auto && S.gta && S.alive && !S.gnd && !Rd.on) {
        Wd.wait ||= 200 + Math.random() * 260;
        if ((Wd.wait -= dt) <= 0) {
          Wd.wait = 0;
          const L = ['rain', 'snow', 'typhoon', 'tornado', 'quake', 'tsunami', 'sand', 'fire'].filter((k) => k !== Wd.last),
            k = (Wd.last = L[(Math.random() * L.length) | 0]);
          Wd.go(k, K[k].l);
        }
      }
    }
    if (MT.length || M.m.visible) stones(dt);
    const e = (v, t, r) => v + clamp(t - v, -dt * r * 1.6, dt * r);
    /* snow picked as the time of day: it has been falling for hours */
    if (!Wd.on && !Wd.pick !== !Wd.was) {
      Wd.was = Wd.pick;
      TG.sn = Wd.pick ? 1 : 0;
      TG.wi = Wd.pick ? 0.07 : 0;
      TG.hw = Wd.pick ? 0.03 : 0;
      if (Wd.pick) UX.x = Math.max(UX.x, 0.88);
    }
    UX.x = e(UX.x, TG.sn, TG.sn ? 0.022 : 0.03);
    UX.y = e(UX.y, TG.pw, 0.09);
    UV.z = e(UV.z, TG.wi, 0.14);
    if (UV.z > 0.001) {
      const a = wh + Math.sin(G.t * 0.043) * 0.5;
      UV.x = Math.cos(a);
      UV.y = Math.sin(a);
    }
    const w = UV.z * (0.78 + 0.22 * Math.sin(G.t * 1.3) * Math.sin(G.t * 0.47 + 1) + 0.12 * Math.sin(G.t * 3.7));
    Rn.wx = UV.x * w * 30;
    Rn.wz = UV.y * w * 30;
    Fx.wx = UV.x * w * 22;
    Fx.wz = UV.y * w * 22;
    Cars.sl = 1 - 0.55 * UX.x - 0.6 * clamp(UX.w, 0, 1) - 0.4 * UV.z;
    /* flakes */
    const s = M.s.material.uniforms,
      kS = Math.max(ss(0, 0.06, TG.sn ? UX.x + 0.02 : 0) * TG.sn, TG.as);
    if (kS > 0) s.uTi.value = e(s.uTi.value, TG.as > 0 ? 1 : 0, 0.5);
    s.uK.value = e(s.uK.value, kS, 0.16);
    M.s.visible = s.uK.value > 0.01;
    Fx.air = M.s.visible || MT.length > 0;
    if (M.s.visible) {
      const B = s.uBx.value,
        o = s.uOf.value,
        fx = -1.6 + Rn.wx * 0.5,
        fz = -0.9 + Rn.wz * 0.5;
      o.x = (o.x + fx * dt) % B.x;
      o.y = (o.y - 1.5 * dt) % B.y;
      o.z = (o.z + fz * dt) % B.z;
      s.uRv.value.set(fx, -1.5, fz);
      if (Wd.cv) s.uRv.value.sub(Wd.cv);
    }
    /* things in the wind */
    const j = M.jm.uniforms;
    if (Wd.on === 'tornado') j.uK.value = TO.z * 0.9;
    else if (!SE.on) {
      j.uMd.value = 0;
      j.uK.value = Wd.on === 'typhoon' || Wd.on === 'sand' ? ss(0.35, 0.95, UV.z) : 0;
      M.j.visible = j.uK.value > 0.01;
      const o = j.uOf.value;
      o.x += UV.x * w * 44 * dt;
      o.z += UV.y * w * 44 * dt;
      o.y -= 1.2 * dt;
    }
    /* whoever flies high hears less of what goes on below */
    const hi = Math.exp(-Math.max(0, G.cam.position.y - 150) / 900);
    hum(TG.hw * UV.z * (0.7 + 0.5 * w) + TG.hw * 0.4, TG.ro * 0.5 * hi, TG.de * 0.8 * hi, TG.hi * UV.z * 1.5, 330 + 260 * w);
  };
  /* before the picture is drawn: how fast the camera moves, for the streaks */
  Wd.view = (dt) => {
    ui();
    if (!M.s || !M.s.visible) {
      Wd.lc = null;
      return;
    }
    const c = G.cam.position;
    Wd.cv ??= V3();
    if (Wd.lc && dt > 0) {
      v0.copy(c).sub(Wd.lc).divideScalar(Math.max(dt, 0.004));
      if (v0.lengthSq() > 9e4) v0.set(0, 0, 0);
      Wd.cv.lerp(v0, 0.3);
    }
    (Wd.lc ??= V3()).copy(c);
  };
  /* ================= the panel ================= */
  const IC = {
      rain: 'M6 12a4 4 0 1 1 1-7.9A5 5 0 0 1 16.6 6 3.2 3.2 0 0 1 16 12M8 15l-1.4 4M12 15l-1.4 4M16 15l-1.4 4',
      snow: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2',
      typhoon: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6M15 12c0-5 2-8 6-8-6-2.4-15 .5-15 8M9 12c0 5-2 8-6 8 6 2.4 15-.5 15-8',
      tornado: 'M4 4h16M6 8h13M8 12h8M10 16h5M12 20h1.5',
      quake: 'M2 13h4l2-7 3.4 13L14.6 4l2.6 12 1.6-3H22',
      tsunami: 'M2 20c4 0 5-2 6-6 1.400-6 5-9 11-8-3 .6-4.300 2.600-4 5 .4 3 3 5 7 5M2 20h20',
      one: 'M12 3a2.6 2.6 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200M12 8.200V15M12 10 5 7M12 10l7-3M12 15l-4 6M12 15l4 6',
      doom: 'M14 10a5 5 0 1 0 0 10 5 5 0 0 0 0-10M16.500 11.500 21 3M12.500 9.500 15 4M18.500 14 22 9.500',
    },
    svg = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`,
    ALL = 'M7 13a4 4 0 1 1 1-7.900A5 5 0 0 1 17.600 7 3.200 3.200 0 0 1 17 13H7M10 16l-2 4h3l-1 3';
  let btn = null,
    box = null,
    open = !1,
    sig = '';
  const build = () => {
    if (btn || !document.getElementById('bar3')) return;
    const st = document.createElement('style');
    /* colours, fades and slides go through properties of their own: Chrome hands a change of background, opacity or transform to its compositor, and while another program uses the graphics card the whole page can stop for 0.3 s when one begins */
    st.textContent = `@property --wb{syntax:'<color>';inherits:false;initial-value:transparent}@property --wo{syntax:'<number>';inherits:false;initial-value:1}@property --ws{syntax:'<number>';inherits:false;initial-value:1}@property --wy{syntax:'<length>';inherits:false;initial-value:0px}@property --wt{syntax:'<length>';inherits:false;initial-value:0px}#wxb{display:flex;align-items:center;gap:8px;padding:0 13px;--wb:#0a1218b8;transition:--wb .15s}#bar3>#wxb{background:var(--wb)}#wxb:hover{--wb:#24394a}#wxb.on{--wb:var(--red);font-weight:700}
#wx{position:fixed;right:20px;top:62px;z-index:6;width:216px;max-height:calc(100vh - 82px);overflow-y:auto;overscroll-behavior:contain;padding:6px;border-radius:12px;background:#0a1218e0;box-shadow:0 12px 36px #0009;font-size:14.500px;transform-origin:100% 0;opacity:var(--wo);transform:scale(var(--ws)) translateY(var(--wy));transition:--wo .16s,--ws .16s,--wy .16s}#wx[hidden]{display:block!important;visibility:hidden;--wo:0;--ws:.96;--wy:-6px;pointer-events:none}
#wx button{display:grid;grid-template-columns:20px 1fr auto;align-items:center;gap:11px;width:100%;min-height:38px;padding:0 11px;border-radius:8px;background:var(--wb);text-align:start;transition:--wb .12s}#wx button:hover{--wb:#ffffff1c}#wx button[aria-pressed=true]{--wb:var(--red);font-weight:700}#wx i{font:400 11.500px/1 B612,sans-serif;opacity:.5}
#wx hr{height:1px;margin:5px 8px;border:0;background:#ffffff1f}#wx .au u{width:30px;height:17px;border-radius:9px;--wb:#ffffff2b;background:var(--wb);position:relative;transition:--wb .15s}#wx .au u::after{content:"";position:absolute;left:2px;top:2px;width:13px;height:13px;border-radius:50%;background:#f3f6f7;transform:translateX(var(--wt));transition:--wt .15s}#wx .au[aria-pressed=true]{--wb:transparent;font-weight:400}#wx .au[aria-pressed=true] u{--wb:var(--red)}#wx .au[aria-pressed=true] u::after{--wt:13px}
@media(prefers-reduced-motion:reduce){#wx{transition:none}}`;
    document.head.append(st);
    btn = document.createElement('button');
    btn.id = 'wxb';
    btn.hidden = !0;
    btn.onclick = () => {
      btn.blur();
      flip(!open);
    };
    document.getElementById('bar3').prepend(btn);
    box = document.createElement('div');
    box.id = 'wx';
    box.hidden = !0;
    box.setAttribute('role', 'group');
    document.body.append(box);
    Wd.auto = G.load('tk-wx', '1') === '1';
    addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || btn.hidden) return;
        const k = e.key.toLowerCase(),
          c = G.ctx?.();
        if (k === 'j' && !c?.esc) flip(!open);
        else if (open && '1234567890-='.includes(k) && k && Object.keys(K)['1234567890-='.indexOf(k)]) pick(Object.keys(K)['1234567890-='.indexOf(k)]);
        else if (open && k === 'escape') flip(!1);
        else return;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      !0,
    );
  };
  const pick = (k) => {
    Wd.go(Wd.on === k ? '' : k);
    Snd.click?.();
    flip(!1);
  };
  const flip = (v) => {
    open = v;
    /* as Zero the mouse is a sight: here it has to be a mouse again */
    if (v && Fj.on && Fj.hero && document.pointerLockElement) (Hr.let = 1), document.exitPointerLock();
    ui();
    if (v) {
      /* the skies are worked out while one is still choosing */
      const L = Object.values(SKY).map((a) => PS[a[COLD() ? 1 : 0]]);
      const f = () => {
        const p = L.pop();
        if (!p) return;
        G.skyOf(p);
        setTimeout(f, 90);
      };
      setTimeout(f, 200);
    }
  };
  const ui = () => {
    if (!btn) return;
    const c = G.ctx?.() || {},
      vis = !!(S.gta && !c.hide && (c.mode === 'fly' || c.mode === 'over') && c.game !== 'test'),
      z = zh(),
      one = Bo.on > 0 && (Bo.rp || Hr.on),
      n = [vis, open, Wd.on, z, Wd.auto, one, Fj.on && Fj.hero].join();
    if (n === sig) return;
    sig = n;
    btn.hidden = !vis;
    if (!vis) open = !1;
    btn.classList.toggle('on', !!Wd.on || one);
    btn.innerHTML = svg(Wd.on ? IC[Wd.on] : one ? IC.one : ALL) + `<span>${Wd.on ? K[Wd.on].n[z ? 0 : 1] : one ? (z ? '「一」' : 'ONE') : (z ? '天气' : 'Weather') + (Fj.on && Fj.hero ? '　J' : '')}</span>`;
    btn.setAttribute('aria-expanded', open);
    btn.title = 'J';
    box.hidden = !open;
    box.setAttribute('aria-label', z ? '极端天气' : 'Extreme weather');
    box.innerHTML =
      Object.keys(K)
        .map((k, i) => `<button data-w="${k}" aria-pressed="${Wd.on === k}">${svg(IC[k])}<span>${K[k].n[z ? 0 : 1]}</span><i>${'1234567890-='[i]}</i></button>`)
        .join('') +
      `<hr><button class="one" aria-pressed="${one}">${svg(IC.one)}<span>${z ? '放出「一」' : 'Let ONE loose'}</span></button><hr><button data-w="" ${Wd.on ? '' : 'style="opacity:.55"'}>${svg('M6 6l12 12M18 6 6 18')}<span>${z ? '恢复正常' : 'Clear'}</span></button><button class="au" aria-pressed="${Wd.auto}">${svg('M4 8h3c5 0 5 8 10 8h3M4 16h3c5 0 5-8 10-8h3M17.500 5.500 20 8l-2.500 2.500M17.500 13.500 20 16l-2.500 2.500')}<span>${z ? '随机灾害' : 'Surprises'}</span><u></u></button>`;
    for (const b of box.querySelectorAll('button'))
      b.onclick = () => {
        b.blur();
        if (b.classList.contains('one')) {
          Bo.loose(!(Bo.on > 0));
          Snd.click?.();
          flip(!1);
        } else if (b.classList.contains('au')) {
          Wd.auto = !Wd.auto;
          G.save('tk-wx', Wd.auto ? 1 : 0);
          ui();
        } else if (b.dataset.w) pick(b.dataset.w);
        else {
          Wd.go('');
          flip(!1);
        }
      };
  };
  Wd.ui = ui;
  Wd.IC = IC;
}
