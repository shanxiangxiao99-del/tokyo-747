/* The air itself: what one would see and feel of it. Motes and haze that stream past, vortices that wind up behind the tips and the flaps,
   the white veil that stands over a wing pulled hard through damp air, the shock cone near the speed of sound, and the gusts that shake it all. */
const Ar = { gust: 0, sway: 0, k: 0 };
{
  const v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    q0 = new THREE.Quaternion(),
    LV = G.level;
  /* ---------- 1. motes: a box of points that stand still in the world while we rush through them ---------- */
  const NM = LV > 1 ? 520 : LV ? 260 : 90,
    BX = V3(130, 90, 130);
  let mo = null,
    U1;
  const mkMotes = () => {
    const g = new THREE.InstancedBufferGeometry(),
      p = new Float32Array(NM * 4),
      r = RNG(4242);
    for (let i = 0; i < p.length; i++) p[i] = r();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, -1, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4));
    g.instanceCount = NM;
    U1 = { uOf: { value: V3() }, uBx: { value: BX }, uRv: { value: V3() }, uK: { value: 0 }, uPxR: City.pix, uJp: { value: V3() }, uJm: { value: new THREE.Matrix3() } };
    mo = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 aP;uniform vec3 uOf,uBx,uRv,uJp;uniform mat3 uJm;uniform float uK,uPxR;varying vec2 vU;varying float vA;
void main(){vec3 p=mod(aP.xyz*uBx+uOf,uBx)-.5*uBx+uCam;
 /* the flow goes round the aircraft: pushed aside by the hull, swept down behind the wing and rolled up at the tips */
 vec3 j=uJm*(p-uJp);float hz=smoothstep(-44.,-30.,j.z)*smoothstep(150.,36.,j.z);float rr=length(j.xy);p+=transpose(uJm)*vec3(j.xy/max(rr,.5)*3.6*exp(-rr*.14),0.)*hz;
 float bh=smoothstep(4.,40.,j.z)*smoothstep(260.,60.,j.z),sg=sign(j.x);vec2 tp=vec2(j.x-sg*27.,j.y-1.+j.z*.03);float tr=length(tp),an=bh*sg*34./(tr*tr*.35+16.)*(j.z*.03);float c=cos(an),s=sin(an);vec2 nt=vec2(c*tp.x-s*tp.y,s*tp.x+c*tp.y)-tp;p+=transpose(uJm)*vec3(nt*smoothstep(26.,4.,tr),0.);
 float sp=length(uRv);vec3 d=uRv/max(sp,.1);float L=clamp(sp*.021,.2,7.)*(.5+aP.w);vec3 e=p-uCam;float D=length(e);vec3 sd=normalize(cross(d,e/max(D,.01))+1e-5);
 float w=.014+.04*aP.w*aP.w,mw=D*uPxR*.7,f=min(1.,w/mw);w=max(w,mw);vec3 bf=abs(e)/(.5*uBx);float ed=max(bf.x,max(bf.y,bf.z));
 vA=uK*f*smoothstep(1.,.72,ed)*smoothstep(2.,9.,D)*(.35+.65*aP.w);if(p.y<5.||abs(j.z)<37.&&rr<4.4)vA=0.;
 vU=position.xy;vP=p+sd*position.x*w+d*position.y*L;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(vA<.003)gl_Position=vec4(2.,2.,2.,1.);}`,
        City.shaders.VCOM +
          `varying vec2 vU;varying float vA;void main(){float e=(1.-vU.x*vU.x)*(1.-4.*vU.y*vU.y);vec3 V=normalize(vP-uCam);float fw=pow(max(dot(V,uSun),0.),6.);gl_FragColor=vec4(vec3(.85)/PI*(uAmb*1.3+uSide+uSunC*(.3+1.6*fw)),vA*e);}`,
        { tr: !0, dw: !1, side: THREE.DoubleSide, u: U1 },
      ),
    );
    mo.frustumCulled = !1;
    mo.renderOrder = 8;
    mo.visible = !1;
    G.scene.add(mo);
  };
  /* ---------- 2. vortices: two threads of mist wound round a clear core. Seen only where the air is damp and the wing works hard; they drift, widen, wave and fray ---------- */
  const N = 132,
    rib = [];
  let rm;
  const mkRib = () => {
    rm = G.mat(
      City.shaders.VCOM +
        `attribute vec4 aA;varying vec4 vA;void main(){vA=aA;vP=position;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      City.shaders.VCOM +
        `varying vec4 vA;/* strength, across, metres along, age */
void main(){float e=vA.y,th=asin(clamp(e,-1.,1.)),s=vA.z,ag=vA.w;float tw=s*mix(.62,.2,smoothstep(0.,1.6,ag)),n1=vn(vec2(s*.31,e*1.7+3.)),n2=vn(vec2(s*1.15+7.,e*3.+ag));
 float d=0.;for(int i=0;i<2;i++){float o=float(i)*PI+(n1-.5)*1.6;d+=pow(.5+.5*cos(th-tw+o),7.)+.6*pow(.5+.5*cos(PI-th-tw+o),7.);}
 float core=exp(-e*e*14.)*smoothstep(.35,.0,ag)*.9,sh=(1.-e*e);d=mix(d*.75,.55*sh,smoothstep(.4,2.2,ag));
 float pt=smoothstep(.28,.62,vn(vec2(s*.021,1.7))*.65+vn(vec2(s*.09,4.))*.35);
 float a=vA.x*(d*sh*(.35+.9*n2)+core)*mix(1.,pt,smoothstep(.02,.5,ag))*smoothstep(0.,.05,ag);
 vec3 V=normalize(vP-uCam);float fw=pow(max(dot(V,uSun),0.),5.);vec3 c=vec3(.86)/PI*(uAmb*1.4+uSide*1.2+uSunC*(.4+1.2*fw)*sunVis(vP,vec3(0.,1.,0.)));gl_FragColor=vec4(aerial(c,uCam,vP),clamp(a,0.,.8));if(gl_FragColor.a<.004)discard;}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide },
    );
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BufferGeometry(),
        I = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(N * 8), 4).setUsage(THREE.DynamicDrawUsage));
      for (let k = 0; k < N - 1; k++) {
        const o = k * 2;
        I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
      g.setIndex(I);
      const m = new THREE.Mesh(g, rm);
      m.frustumCulled = !1;
      m.renderOrder = 8;
      m.visible = !1;
      G.scene.add(m);
      /* position, strength, metres, age, own drift */
      rib.push({ g, m, d: new Float32Array(N * 9), h: 0, n: 0, t: 0, s: 0 });
    }
  };
  /* tips (0,1) and flap ends (2,3), in the aircraft's own frame */
  const spot = (i, o) => {
    const s = i & 1 ? 1 : -1;
    if (i < 2) o.set(s * 32.7, 1.5 + S.fx + s * (S.fa || 0), 19.4);
    else o.set(s * 21.5, Jet.wing.Y(21.5) - 0.9 + S.fx * 0.4, Jet.wing.LE(21.5) + Jet.wing.C(21.5) * 1.12);
    return o.applyQuaternion(S.q).add(S.pos);
  };
  const LIFE = 2.6;
  const ribbons = (dt, on, st) => {
    for (let i = 0; i < 4; i++) {
      const r = rib[i],
        k9 = i < 2 ? st.tip : st.flap,
        act = on && k9 > 0.01 && Jet.parts[i & 1 ? 'woR' : 'woL'].userData.on;
      r.t -= dt;
      if (act && r.t <= 0) {
        r.t = 0.02;
        spot(i, v0);
        r.h = (r.h + 1) % N;
        r.n = Math.min(N, r.n + 1);
        const o = r.h * 9,
          p = ((r.h - 1 + N) % N) * 9;
        if (r.n > 1) r.s += Math.hypot(v0.x - r.d[p], v0.y - r.d[p + 1], v0.z - r.d[p + 2]);
        r.d[o] = v0.x;
        r.d[o + 1] = v0.y;
        r.d[o + 2] = v0.z;
        r.d[o + 3] = k9;
        r.d[o + 4] = r.s;
        r.d[o + 5] = 0;
        const w = r.s * 0.045 + i * 2;
        /* each stretch is carried off by its own small eddy, and both sink */
        r.d[o + 6] = Math.sin(w) * 0.7 + Math.sin(w * 2.7 + 1) * 0.45 + (Math.random() - 0.5) * 0.25;
        r.d[o + 7] = -1.5 + Math.sin(w * 1.3 + 2) * 0.6 + (Math.random() - 0.5) * 0.25;
        r.d[o + 8] = Math.cos(w * 1.1) * 0.7 + (Math.random() - 0.5) * 0.25;
      }
      for (let k = 0; k < r.n; k++) {
        const o = ((r.h - k + N) % N) * 9,
          a = (r.d[o + 5] += dt),
          g = dt * Math.min(1.6, 0.25 + a);
        r.d[o] += r.d[o + 6] * g;
        r.d[o + 1] += r.d[o + 7] * g;
        r.d[o + 2] += r.d[o + 8] * g;
      }
      while (r.n && r.d[((r.h - r.n + 1 + N) % N) * 9 + 5] > LIFE) r.n--;
      const P = r.g.attributes.position.array,
        A = r.g.attributes.aA.array;
      let vis = 0;
      for (let k = 0; k < N; k++) {
        const L = Math.max(0, r.n - 1),
          c = Math.min(k, L),
          o = ((r.h - c + N) % N) * 9,
          p = ((r.h - Math.min(c + 1, L) + N) % N) * 9;
        let x = r.d[o],
          y = r.d[o + 1],
          z = r.d[o + 2],
          s = r.d[o + 4];
        if (k === 0 && act) {
          spot(i, v0);
          s += Math.hypot(v0.x - x, v0.y - y, v0.z - z);
          x = v0.x;
          y = v0.y;
          z = v0.z;
        }
        const ag = k === 0 && act ? 0 : r.d[o + 5],
          w = (i < 2 ? 0.16 : 0.24) + 0.62 * Math.pow(ag, 0.72),
          f = 1 - ag / LIFE,
          al = r.n > 1 ? r.d[o + 3] * f * f : 0;
        if (al > 0.004) vis = 1;
        v1.set(x - r.d[p], y - r.d[p + 1], z - r.d[p + 2]);
        v2.set(G.cam.position.x - x, G.cam.position.y - y, G.cam.position.z - z);
        v1.cross(v2);
        const l = v1.length();
        l > 1e-6 ? v1.multiplyScalar(w / l) : v1.set(0, 0, 0);
        for (const b of [0, 1]) {
          const q = b ? 1 : -1,
            e = (k * 2 + b) * 3,
            j = (k * 2 + b) * 4;
          P[e] = x + v1.x * q;
          P[e + 1] = y + v1.y * q;
          P[e + 2] = z + v1.z * q;
          A[j] = al;
          A[j + 1] = q;
          A[j + 2] = s;
          A[j + 3] = ag;
        }
      }
      r.m.visible = !!vis;
      if (vis) r.g.attributes.position.needsUpdate = r.g.attributes.aA.needsUpdate = !0;
    }
  };
  /* ---------- 3. the veil over the wing: some thin sheets of cloud that live only in the low pressure above it ---------- */
  let ve = null,
    U3;
  const mkVeil = () => {
    const { lin, wy, foil, wt } = Jet.lib2 || {},
      W = Jet.wing,
      p = [],
      a = [],
      I = [],
      nx = 26,
      nz = 14,
      nl = LV > 1 ? 5 : 3;
    void lin;
    void wy;
    void foil;
    void wt;
    for (const sg of [-1, 1])
      for (let l = 0; l < nl; l++) {
        const o = p.length / 3;
        for (let i = 0; i <= nx; i++)
          for (let j = 0; j <= nz; j++) {
            const x = mix(3.4, 32.2, i / nx),
              u = mix(0.02, 1.5, j / nz),
              c = W.C(x),
              /* bulging most over the front third, thinning behind the wing */ h = 0.16 + (0.1 + 0.95 * (l / Math.max(1, nl - 1))) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.8) * (0.35 + 0.075 * c);
            p.push(sg * x, W.Y(x) + 0.06 * c * Math.max(0, 1 - u) + h - 0.35 * Math.max(0, u - 1) * c * 0.2, W.LE(x) + u * c);
            a.push(u, i / nx, l / Math.max(1, nl - 1), c);
          }
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const q = o + i * (nz + 1) + j;
            I.push(q, q + nz + 1, q + 1, q + 1, q + nz + 1, q + nz + 2);
          }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aV', new THREE.Float32BufferAttribute(a, 4));
    g.setIndex(I);
    U3 = { uK3: { value: V4() }, uFx: { value: 0 }, uFa: { value: 0 }, uSz: { value: 0 } };
    ve = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec4 aV;uniform float uFx,uFa;varying vec4 vV;varying float vS;void main(){vV=aV;vS=sign(position.x);vec3 q=position;float t=max(0.,(abs(q.x)-3.2)/29.);q.y+=(uFx+vS*uFa)*t*t;vec4 p=modelMatrix*vec4(q,1.);vP=p.xyz;vN=mat3(modelMatrix)*vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*p;}`,
        City.shaders.VCOM +
          `varying vec4 vV;varying float vS;uniform vec4 uK3;uniform float uSz;/* left, right, clock, how much of the span */
void main(){float K=vS<0.?uK3.x:uK3.y;if(K<.01)discard;float u=vV.x,x=vV.y,xm=x*29.,zm=u*vV.w;
 float n=vn(vec2(xm*.55+vV.z*3.,(zm-uSz)*.16+vS*9.))*.6+vn(vec2(xm*1.9,(zm-uSz)*.5+vV.z*7.))*.4,pu=.6+.55*vn(vec2(uK3.z*7.+vS*3.,x*3.));
 float pr=smoothstep(.0,.1,u-.06*vn(vec2(xm*.8,uK3.z*5.)))*smoothstep(mix(.7,1.45,K),mix(.25,.6,K),u);
 float a=K*pr*pu*smoothstep(.32-.3*K,.8-.25*K,n)*smoothstep(1.,.86,x)*smoothstep(0.,.05,x)*(1.-.5*vV.z);
 vec3 V=normalize(vP-uCam);float fw=pow(max(dot(V,uSun),0.),4.);vec3 c=vec3(.9)/PI*(uAmb*1.5+uSide*1.2+uSunC*(.55+1.1*fw)*sunVis(vP,vN));gl_FragColor=vec4(aerial(c,uCam,vP),clamp(a*.34*(.35+.9*pow(1.-abs(dot(V,normalize(vN))),1.3)),0.,.62));if(gl_FragColor.a<.005)discard;}`,
        { tr: !0, dw: !1, side: THREE.DoubleSide, u: U3 },
      ),
    );
    ve.frustumCulled = !1;
    ve.renderOrder = 7;
    ve.visible = !1;
    G.scene.add(ve);
  };
  /* ---------- 4. close to the speed of sound: the disc of cloud that opens behind the shock ---------- */
  let co = null,
    U4;
  const mkCone = () => {
    const p = [],
      a = [],
      I = [],
      n = 72,
      m = 12,
      nl = 3;
    for (let l = 0; l < nl; l++) {
      const o = p.length / 3;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const t = (i / n) * TAU,
            u = j / m,
            r = 3.3 + u * (21 + l * 2.5),
            z = -4 + l * 0.8 + Math.pow(u, 1.35) * (15 + l * 2);
          p.push(Math.sin(t) * r, 0.3 + Math.cos(t) * r * 0.92, z);
          a.push(u, i / n, l / 2);
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const q = o + i * (m + 1) + j;
          I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aV', new THREE.Float32BufferAttribute(a, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    U4 = { uK4: { value: 0 } };
    co = new THREE.Mesh(
      g,
      G.mat(
        City.shaders.VCOM +
          `attribute vec3 aV;varying vec3 vV;void main(){vV=aV;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
        City.shaders.VCOM +
          `varying vec3 vV;uniform float uK4;
/* water that the shock squeezes out of the air. A thin shell: seen flat it is hardly there, seen along its skin it is white. It ends as if cut off, where the shock stands */
void main(){float t=vV.y*6.28318,u=vV.x;vec3 V=normalize(vP-uCam),N=normalize(vN);float gz=pow(1.-abs(dot(V,N)),1.6);
 float tk=floor(uT*24.),fl=.7+.3*h1(vec2(tk,3.)),n=vn(vec2(cos(t)*3.1+vV.z*7.,sin(t)*3.1+uT*5.))*.5+vn(vec2(cos(t)*11.+u*3.,sin(t)*11.-uT*17.))*.3+vn(vec2(t*26.,u*1.6-uT*9.))*.2;
 float ed=.8+.1*(vn(vec2(cos(t)*4.+uT*6.,sin(t)*4.))-.5)*2.;float a=smoothstep(.06,.62,u)*(1.-smoothstep(ed-.015,ed+.02,u));a*=.25+.75*smoothstep(ed-.4,ed,u);
 a*=uK4*fl*smoothstep(.22,.72,n)*(.06+1.1*gz)*(.75+.25*cos(t));float fw=pow(max(dot(V,uSun),0.),5.);vec3 c=vec3(.9)/PI*(uAmb*1.4+uSide*1.1+uSunC*(.45+1.3*fw));gl_FragColor=vec4(aerial(c,uCam,vP),clamp(a,0.,.7));if(gl_FragColor.a<.004)discard;}`,
        { tr: !0, dw: !1, side: THREE.DoubleSide, u: U4 },
      ),
    );
    co.frustumCulled = !1;
    co.renderOrder = 7;
    co.visible = !1;
    G.scene.add(co);
  };
  Ar.init = () => {
    mkMotes();
    mkRib();
    mkVeil();
    mkCone();
  };
  /* ---------- every picture ---------- */
  const lp = V3(),
    cv = V3();
  let lt = 0,
    kL = 0,
    kR = 0,
    kc = 0,
    dz = 0,
    was = 0;
  Ar.step = (dt, on) => {
    if (!mo) return;
    const alive = S.alive && Jet.root.visible,
      V = S.V,
      g = Math.abs(S.g || 1),
      /* how damp it is: rain, low cloud, the air over water in the morning */
      hum = clamp(0.62 + (Rn.on ? 0.5 : 0) + ss(700, 1500, S.pos.y) * 0.35 + (G.damp || 0), 0, 1.4),
      air = alive && !S.gnd && on;
    /* the gusts everything shares: sound, shake, veil */
    const t = G.t;
    Ar.gust = 0.5 + 0.28 * Math.sin(t * 1.7) * Math.sin(t * 0.61 + 1) + 0.2 * Math.sin(t * 4.3 + 2) * Math.sin(t * 2.9) + 0.12 * Math.sin(t * 11.1);
    const st = {
      tip: air ? clamp((g - 1.75) * 0.24, 0, 0.62) * hum * ss(75, 120, V) + clamp((S.al || 0) - 0.13, 0, 0.12) * 2.2 * ss(60, 90, V) * hum : 0,
      flap: air ? ss(0.5, 0.9, S.flap) * clamp((g - 1.15) * 0.4 + ((S.al || 0) - 0.05) * 1.6, 0, 0.32) * hum : 0,
    };
    ribbons(dt, air, st);
    /* veil: each wing by its own load */
    const lo = clamp((g - 2.1) / 2.3, 0, 1) * ss(85, 140, V) * hum + (S.buf || 0) * 0.4,
      as = clamp((S.w.z || 0) * 0.35, -0.4, 0.4),
      a = 1 - Math.exp(-dt * 9);
    kL += ((air && Jet.parts.wiL.userData.on ? clamp(lo * (1 + as), 0, 1) : 0) - kL) * a;
    kR += ((air && Jet.parts.wiR.userData.on ? clamp(lo * (1 - as), 0, 1) : 0) - kR) * a;
    dz = (dz + V * dt * 0.8) % 4096;
    ve.visible = (kL > 0.015 || kR > 0.015) && alive;
    if (ve.visible) {
      ve.position.copy(S.pos);
      ve.quaternion.copy(S.q);
      U3.uK3.value.set(kL, kR, t % 1000, 0);
      U3.uFx.value = S.fx;
      U3.uFa.value = S.fa || 0;
      U3.uSz.value = dz;
    }
    const kk = air ? ss(286, 312, V) * (1 - ss(338, 356, V)) * (0.55 + 0.6 * Ar.gust) * clamp(hum, 0.5, 1) : 0;
    kc += (kk - kc) * (1 - Math.exp(-dt * 7));
    co.visible = kc > 0.02;
    if (co.visible) {
      co.position.copy(S.pos);
      co.quaternion.copy(S.q);
      U4.uK4.value = kc;
    }
    /* motes: they stand in the world, we move */
    const c = G.cam.position;
    if (dt > 0) {
      if (was) cv.copy(c).sub(lp).divideScalar(dt);
      if (cv.lengthSq() > 640000) cv.set(0, 0, 0);
      lp.copy(c);
      was = 1;
    }
    const sp = cv.length(),
      inside = Ar.in ? 0 : 1;
    U1.uRv.value.lerp(cv, dt > 0 ? 0.4 : 0);
    U1.uOf.value.set(-(c.x % BX.x), -(c.y % BX.y), -(c.z % BX.z));
    const low = 1 - ss(250, 900, c.y);
    U1.uK.value = ss(60, 230, sp) * (0.2 + 0.26 * low + 0.3 * (Sk.bo || 0) + 0.12 * clamp((g - 1.5) / 3, 0, 1) + (Rn.on ? -0.1 : 0)) * inside * (alive || Wr.on ? 1 : 0);
    U1.uJp.value.copy(S.pos);
    q0.copy(S.q).invert();
    U1.uJm.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q0));
    mo.visible = U1.uK.value > 0.004;
    void lt;
    Ar.k = st.tip;
  };
  Ar.reset = () => {
    for (const r of rib) r.n = 0;
    was = 0;
    kL = kR = kc = 0;
    cv.set(0, 0, 0);
  };
}
