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
      rain: [lid({ k: 'rain', rain: 1.9, fog: 72, expo: 0.52, nt: 0.55 }), lid({ k: 'storm', rain: 2.1, fog: 46, expo: 4, nt: 1 })],
      snow: [lid({ k: 'snow', day: 1, fog: 118, expo: 0.27, nt: 0.35, cov: 0.88 }), lid({ k: 'snowN', fog: 84, expo: 3.1, nt: 1, cov: 0.88 })],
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
    Rn.fade?.(mix(fd.a.on, fd.b.on, ss(0.45, 1, fd.t)));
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
      s = (p, v) => p.setTargetAtTime(v, t, 0.25);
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
float fun(float h){return uTo.z*(11.+20.*pow(h/520.,1.7)+90.*smoothstep(760.,1330.,h)+9.*exp(-h/26.));}`;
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
void main(){float ty=floor(fract(iR.w*37.7)*${NT}.);vC=color;if(ty>2.5&&ty<3.5)vC=mix(color,color.brg,step(.5,iR.x));vL=0.;vP=vec3(0.);vN=vec3(0.,1.,0.);gl_Position=vec4(2.,2.,2.,1.);if(abs(aT-ty)>.5||iR.y*.999>uK)return;
 vec3 o,ax=normalize(iR.xyz-.45+vec3(.01,.02,.03));float an=uT*(2.+7.*fract(iR.w*5.3))+iR.x*40.,sz=.8+.9*fract(iR.w*11.3);
 if(uMd<.5){/* driven past by the wind */vec3 bx=vec3(190.,64.,190.),q=iR.xyz*bx+uOf*(.72+.5*fract(iR.w*7.3));q.y+=sin(uT*(.7+iR.x)+iR.z*30.)*5.;o=mod(q-uCam,bx)-.5*bx+uCam;if(uCam.y<44.)o.y=4.4+pow(iR.y*.99,1.5)*46.+sin(uT*(1.+iR.x)+iR.z*30.)*2.4;o.y=max(o.y,4.3+.3*iR.x);if(o.y>420.)return;}
 else if(uMd<1.5){/* carried round the funnel */float h=pow(fract(iR.y*7.7+uT*(.018+.03*iR.x)),1.35)*430.+3.,R=fun(h)*(1.02+.9*iR.x*iR.x)+4.+24.*exp(-h/40.)*iR.x;float w=62./(R+14.);float a=iR.z*6.2832-uT*w*(.8+.4*fract(iR.w*3.1));vec2 c=axs(h);o=vec3(c.x+cos(a)*R,4.+h,c.y+sin(a)*R);sz*=1.5+2.4*step(.8,iR.x)+1.2*iR.w;}
 else{/* afloat behind the front */float s=pow(iR.x,1.7)*760.+2.,W=520.,u=mod(iR.z*W*2.+uFlow.x*(.2+.3*iR.w),W*2.)-W+uFw2.y;vec2 p=uFw.xy*(uFw.z-s-uFw2.z*fract(iR.w*3.7)*0.)+vec2(-uFw.y,uFw.x)*u;vec2 f=flood(p);if(f.x<.7)return;bool land=cdd(p).g>12.;o=vec3(p.x,(land?4.:0.)+f.x*.98-.1+.25*sin(uT*1.7+iR.z*50.),p.y);ax=normalize(vec3(.3*sin(uT*.9+iR.x*9.),1.,.3*cos(uT*.8+iR.z*9.)));an=uT*.25*(iR.w-.5)+iR.x*40.;sz*=1.3+1.6*step(.85,iR.w);if(ty>2.5&&ty<4.5)return;}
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
    const n = LV > 1 ? 15000 : LV ? 8000 : 1800,
      g = card4(),
      a = new Float32Array(n * 4),
      r = RNG(78);
    for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    const m = G.mat(
      `attribute vec4 aP;uniform vec3 uOf,uBx,uRv;uniform float uPxR,uK;uniform sampler2D tHm;varying vec2 vU;varying float vA,vR;varying vec4 vS;varying vec3 vP;
void main(){vec3 c=uCam,o=aP.xyz*uBx+uOf;float ph=aP.w*40.;o.xz+=vec2(sin(uT*1.3+ph),cos(uT*1.07+ph*1.7))*(.22+.3*aP.w);o.y+=.2*sin(uT*1.9+ph*3.);vec3 p=mod(o-c,uBx)-.5*uBx+c,e=p-c;float D=length(e);
 float L=length(uRv)*.019,w=.0075+.0115*aP.w*aP.w,ws=max(w,D*uPxR*.62);vR=aP.w;vA=min(1.,w*w/(ws*ws)*1.9)*smoothstep(.5*uBx.x,.33*uBx.x,D)*smoothstep(.5,1.3,D)*uK/(1.+L*2.2);
 float h=textureLod(tHm,(p.xz+25076.)/49152.,0.).r;if(p.y<h||p.y<0.)vA=0.;
 vec3 d=normalize(uRv+vec3(0.,-1e-3,0.)),z=e/max(D,.01),s=normalize(cross(d,z)+1e-5),u=normalize(cross(z,s));vec3 q=p+s*position.x*ws+(L>ws?d:u)*position.y*(ws+L*.5);
 vU=position.xy;vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);vS=gl_Position;if(vA<.006)gl_Position=vec4(2.,2.,2.,1.);}`,
      `varying vec2 vU;varying float vA,vR;varying vec4 vS;varying vec3 vP;${DZ}void main(){if(dz(vS)<0.)discard;float r=length(vU);float a=smoothstep(1.,.25,r)*vA*.92;if(a<.004)discard;vec3 c=uAmb*.26+uSide*.3+vec3(1.,.74,.45)*.034*uNt*uNt*exp(-max(vP.y-8.,0.)/18.)+dynL(vP,vec3(0.,1.,0.))*.3;gl_FragColor=vec4(c*a,a);}`,
      {
        tr: !0,
        dw: !1,
        side: THREE.DoubleSide,
        u: { uOf: { value: V3() }, uBx: { value: V3(64, 38, 64) }, uRv: { value: V3(0, -1, 0) }, uPxR: City.pix, uK: { value: 0 }, tHm: G.u.tHm, tZ: Fx.U.tZ, uNF: Fx.U.uNF },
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
float den(vec3 p,out float cloud){float h=p.y-4.;vec2 d=p.xz-axs(h);float r=length(d),R=fun(h);cloud=0.;if(h<0.)return 0.;
 float a=atan(d.y,d.x)/6.28318,sp=uTo.w*(9./(R*.09+3.)*.16+.04);
 vec4 n=T3(vec3(a*2.+sp+h*.0011,h/310.-uTo.w*.075,r/150.)),m=T3(vec3(a*6.+sp*3.+h*.003,h/120.-uTo.w*.2,r/52.));float k=n.b*.62+m.g*.38;
 float w=3.+R*.34,s=1.-abs(r-R*(.78+.5*(k-.45)))/w,f=smoothstep(.0,.55,s+(m.g-.5)*.9)*(.55+.9*k);f=max(f,smoothstep(R*.9,R*.3,r)*.12);
 f*=mix(1.,.72,smoothstep(500.,1200.,h))*smoothstep(1345.,1180.,h);cloud=f;
 /* skirt */float Rs=(26.+92.*uTo.z)*(1.+h*.006),q=smoothstep(1.,.25,r/Rs)*exp(-h/(30.+44.*uTo.z))*smoothstep(.3,.72,T3(vec3(d*mat2(cos(sp*5.),sin(sp*5.),-sin(sp*5.),cos(sp*5.))/170.,h/90.-uTo.w*.3)).r*.6+m.g*.45);
 return f+q*1.25;}
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=FAR)D=1e9;if(rd.y<0.)D=min(D,-(ro.y-2.)/rd.y);
 /* a wide cylinder round it */vec2 o=ro.xz-uTo.xy;float RB=300.,A=dot(rd.xz,rd.xz),B=dot(o,rd.xz),C2=dot(o,o)-RB*RB,q=B*B-A*C2;if(q<=0.)discard;q=sqrt(q);float t0=max((-B-q)/A,0.),t1=min((-B+q)/A,D);
 if(abs(rd.y)>1e-4){float a=(4.-ro.y)/rd.y,b=(1350.-ro.y)/rd.y;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}if(t1<=t0)discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.,t=t0;bool first=true;
 for(int i=uZ;i<TS;i++){vec3 p=ro+rd*t;float h=p.y-4.;vec2 d=p.xz-axs(h);float r=length(d),R=fun(h),out1=max(r-R*1.35-3.,0.),sk=max(r-(26.+92.*uTo.z)*(1.+h*.006),0.);float gap=min(out1,max(sk,(h-150.)*.7));
  if(gap>4.){t+=max(gap*.62,4.)+(first?j*4.:0.);first=false;if(t>t1)break;continue;}
  float dt=clamp(R*.13,2.2,16.);if(first){t+=dt*j;first=false;p=ro+rd*t;}
  float cl,e=den(p,cl);if(e>.01){float a=1.-exp(-e*dt*mix(.085,.03,smoothstep(20.,60.,R)));vec3 n=vec3(d/max(r,1.),0.).xzy;/* one side takes the light of the open horizon, the other lies in its own shade */
    float li=.34+.66*smoothstep(-.8,.9,dot(n.xz,uTq.xy))*(.55+.45*e/(e+.6));vec3 al=mix(vec3(.235,.19,.14),vec3(.42,.44,.46),clamp(cl/max(e,.01),0.,1.)*smoothstep(10.,300.,h)*.8+.1);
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
 float f1=FB(q,.23),f2=VN(q,1.7),f3=VN(q.yx+7.,4.3),net=f1*.45+mix(.5,f2,smoothstep(500.,60.,D))*.33+mix(.5,f3,smoothstep(160.,25.,D))*.22;
 float fr=smoothstep(34.,2.,vF.y)*.62+vF.w*.5,st=exp(-max(vF.y,0.)/170.)*.34+.1,co=vF.z*.5;float F0=clamp(fr+st+co,0.,1.);float fo=smoothstep(1.-F0-.1,1.-F0+.16,net+.1);fo*=mix(1.,.82,mud);
 float sv=sunVis(vP,vec3(0.,1.,0.));vec3 li=(uSunC*max(dot(n,uSun),0.)*sv+mix(uSide*1.3,uAmb,n.y*.5+.5))/PI;
 vec3 R=reflect(V,n);R.y=abs(R.y)+.02;float nv=max(dot(-V,n),.02),Fr=.02+.98*pow(1.-nv,5.)*.7;vec3 body=al*li*1.4+dynL(vP,n)*al;/* light comes through the thin lip of the crest */body+=mix(vec3(.05,.13,.11),vec3(.16,.12,.07),mud)*li*vF.w*smoothstep(.2,.9,h/max(uFw.w,1.))*1.6;
 vec3 c=mix(body,skyL(normalize(R))*mix(1.,.8,mud),Fr*(1.-fo))+uSunC*sv*pow(max(dot(normalize(R),uSun),0.),180.)*.5*(1.-fo);
 vec3 fc=mix(vec3(.78),vec3(.62,.55,.46),mud*.75)*(.62+.5*f2);c=mix(c,fc*li*(.75+.35*net)+dynL(vP,n)*fc,fo);c+=al*vec3(1.,.72,.44)*uNt*uNt*.05;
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
 vec3 a=mix(vec3(.105,.09,.066),vec3(.2,.172,.13),n2*.7+.3*n3);a=mix(a,vec3(.05,.058,.03),smoothstep(.56,.68,FB(p+90.,.06))*.8);a=mix(a,vec3(.07,.068,.066),smoothstep(.72,.78,n3*.6+n2*.4));
 /* pools and gullies that still hold water */float gu=abs(FB(p+300.,.011)-.5),pool=max(smoothstep(.535,.5,n1),smoothstep(.028,.012,gu));pool=max(pool,smoothstep(26.,0.,e));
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
      `attribute vec4 iA,iB;varying vec2 vU;varying vec4 vS;varying vec3 vP;flat varying vec4 vI;void main(){vec3 d=iB.xyz;float L=length(d);d/=max(L,1e-3);vec3 a=iA.xyz,e=a-uCam;float y=position.y*.5+.5;vec3 c=a-d*(y*L-iA.w*1.6);vec3 s=normalize(cross(d,c-uCam)+1e-4);float w=iA.w*(2.1+y*7.5);vP=c+s*position.x*w;vU=vec2(position.x,y);vI=vec4(L,iA.w,iB.w,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);vS=gl_Position;}`,
      `varying vec2 vU;varying vec4 vS;varying vec3 vP;flat varying vec4 vI;uniform float uFire;${DZ}void main(){float z=dz(vS);if(z<0.)discard;float y=vU.y,x=vU.x,L=vI.x/vI.y;
 vec3 q=vec3(x*(.35+y*.9)*.42+vI.z*5.,y*L*.021-uT*.9*(1.-y*.8)+vI.z,vI.z*3.);float n=T3(q).b*.55+T3(q*2.6+.3).g*.45,m=T3(q*vec3(6.,4.,1.)).g;
 float wd=mix(.52,.9,y),e=1.-abs(x)/wd;float d=smoothstep(0.,.55,e+(n-.5)*1.5-.05)*smoothstep(1.,.55,y+(n-.5)*.5)*smoothstep(0.,.012,y);
 float hot=clamp(1.25-y*3.4+(n-.5)*1.3+e*.5-.35,0.,1.);vec3 f=mix(mix(vec3(1.,.1,.01),vec3(1.,.36,.06),smoothstep(0.,.5,hot)),vec3(1.,.8,.45),smoothstep(.5,1.,hot))*pow(hot,1.7)*2.2;
 float head=exp(-dot(vec2(x*2.6,y*L*.24),vec2(x*2.6,y*L*.24)));f+=vec3(1.,.72,.4)*head*1.6;
 float a=d*mix(.85,.5,y)*(.55+.45*m);vec3 sm=vec3(.09,.08,.075)*(uAmb*.5+uSide*.5+uSunC*.1)*(.6+.8*m)+vec3(1.,.3,.08)*uFire*.03*(1.-y);
 a=max(a,min(head,1.));a*=clamp(z*.2,0.,1.);if(a<.004)discard;vec3 T=airT(uCam,vP);vec3 hz=skyL(normalize(vec3(vP.x-uCam.x,max(vP.y-uCam.y,.01),vP.z-uCam.z)));gl_FragColor=vec4((sm*(1.-hot)*T+hz*(1.-T))*a+f*uFire*d*T+vec3(1.,.72,.4)*head*uFire*1.3*T,a);}`,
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
 vec2 q=vec2(vD.x,vP.y);float n1=FB(q,.13),n2=VN(q,.9),n3=VN(q,3.1);float ly=d+n1*3.-1.5;
 vec3 a=ly<.7?vec3(.12,.12,.122):ly<1.5?vec3(.4,.38,.35):ly<9.?mix(vec3(.2,.13,.075),vec3(.3,.2,.12),n2):ly<17.?mix(vec3(.31,.28,.23),vec3(.22,.2,.17),n2):mix(vec3(.12,.115,.11),vec3(.2,.19,.18),n2);a*=.6+.8*n3;a*=1.-.3*step(.5,fract(ly*.8+n1*2.))*step(1.5,ly);
 n=normalize(n+(vec3(n2,n3,n1)-.5)*.9);float ao=exp(-d*.075);float sv=sunVis(vec3(vP.x,max(vP.y,4.2),vP.z),vec3(0.,1.,0.))*smoothstep(9.,2.,d);vec3 c=litv(a,vP,n,ao*.8,sv);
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
  /*<parts>*/
}
