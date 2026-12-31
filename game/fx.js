/* Frame pipeline: height-field shadows, HDR scene, ray-marched clouds and fireballs (accumulated over time), water, particles, bloom, final grade. */
const Fx = {};
{
  const cam0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    qs = new THREE.Scene(),
    qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  qm.frustumCulled = !1;
  qs.add(qm);
  const QV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const passes = (Fx.passes = []);
  Fx.pass = (...a) => pass(...a);
  Fx.run = (...a) => run(...a);
  Fx.rt = (...a) => rt(...a);
  const pass = (fs, u, o = {}) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: QV,
      fragmentShader:
        'precision highp float;precision highp int;varying vec2 vUv;\n' + (o.g ? G.glsl : 'uniform int uZ;\n') + fs,
      uniforms: { ...(o.g ? G.u : { uZ: G.u.uZ }), ...u },
      depthTest: !1,
      depthWrite: !1,
      defines: o.d || {},
    });
    passes.push(m);
    return m;
  };
  let R;
  const run = (m, t, l) => {
    qm.material = m;
    R.setRenderTarget(t || null, l ?? 0);
    R.render(qs, cam0);
  };
  const rt = (w, h, o = {}) =>
    new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: !1,
      ...o,
    });
  Fx.init = (r) => {
    Fx.R = r;
    R = r;
    R.autoClear = !1;
    R.info.autoReset = !1;
    R.outputColorSpace = THREE.LinearSRGBColorSpace;
    Fx.noise();
    Fx.waves();
    const o = {
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: !0,
      /* the highest thing wins by blending: no depth needed, a quarter of a gigabyte less at the best quality */
      depthBuffer: !1,
      format: THREE.RedFormat,
    };
    Fx.hm = rt(G.q.hm, G.q.hm, o);
    Fx.sh = rt(G.q.hm, G.q.hm, { format: THREE.RedFormat });
    G.u.tHm.value = Fx.hm.texture;
    G.u.tSh.value = Fx.sh.texture;
  };
  /* tiling 3D noise: r billowy cloud base, g fine erosion, b soft fbm */
  Fx.noise = () => {
    const n = G.level ? 96 : 48,
      t = new THREE.WebGL3DRenderTarget(n, n, n);
    t.texture.format = THREE.RGBAFormat;
    t.texture.type = THREE.UnsignedByteType;
    t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter;
    t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = THREE.RepeatWrapping;
    t.depthBuffer = !1;
    t.texture.generateMipmaps = !1;
    const m = pass(
      `uniform float z;
  vec3 h3(vec3 p,float n){p=mod(p,n);vec3 q=fract(p*vec3(.1031,.1030,.0973)+.071);q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
  float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float d=9.;for(int q=uZ;q<27;q++){vec3 g=vec3(q%3-1,(q/3)%3-1,q/9-1),o=g+h3(i+g,n)-f;d=min(d,dot(o,o));}return 1.-min(sqrt(d),1.);}
  float gn(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int q=uZ;q<8;q++){vec3 g=vec3(q&1,(q>>1)&1,q>>2);vec3 w=mix(1.-u,u,g);r+=w.x*w.y*w.z*dot(h3(i+g,n)*2.-1.,f-g);}return r;}
  void main(){vec3 p=vec3(vUv,z);float pf=0.,a=1.;float q=4.;for(int i=uZ;i<5;i++){pf+=a*gn(p,q);a*=.55;q*=2.;}pf=clamp(pf*.62+.5,0.,1.);
   float w8=wo(p,8.),w16=wo(p,16.);float w1=wo(p,4.)*.625+w8*.25+w16*.125,w2=w8*.5+w16*.32+wo(p,32.)*.18;
   float pw=clamp((pf-(w1-1.))/(1.-(w1-1.)),0.,1.);pw=mix(pf,w1,.55)*.5+pw*.5;gl_FragColor=vec4(clamp((pw-.35)*2.,0.,1.),w2,pf,1.);}`,
      { z: { value: 0 } },
    );
    for (let i = 0; i < n; i++) {
      m.uniforms.z.value = (i + 0.5) / n;
      run(m, t, i);
    }
    G.u.tN3.value = t.texture;
    R.setRenderTarget(null);
  };
  /* tiling wave slopes */
  Fx.waves = () => {
    const n = 512,
      a = new Float32Array(n * n * 2),
      r = RNG(3);
    const L = [];
    for (let i = 0; i < 64; i++) {
      const k = 2 + Math.pow(r(), 1.45) * 58,
        th = (r() + r() - 1) * 1.7 + 0.6,
        x = Math.round(Math.cos(th) * k),
        y = Math.round(Math.sin(th) * k),
        q = Math.hypot(x, y) || 1;
      L.push([(x / n) * TAU, (y / n) * TAU, r() * TAU, (Math.pow(q, -0.36) * x) / q, (Math.pow(q, -0.36) * y) / q]);
    }
    for (const l of L)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const c = Math.cos(i * l[0] + j * l[1] + l[2]),
            o = (j * n + i) * 2;
          a[o] += c * l[3];
          a[o + 1] += c * l[4];
        }
    let v = 0;
    for (const q of a) v += q * q;
    v = Math.sqrt(v / a.length);
    const d = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      d[i * 4] = clamp((a[i * 2] / v) * 36 + 128, 0, 255);
      d[i * 4 + 1] = clamp((a[i * 2 + 1] / v) * 36 + 128, 0, 255);
      d[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(d, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = !0;
    t.anisotropy = 8;
    t.needsUpdate = !0;
    Fx.tW = t;
  };
  const top = () => {
    for (const o of City.hScene.children) {
      const m = o.material;
      if (m._top) continue;
      m._top = !0;
      m.depthTest = m.depthWrite = !1;
      m.blending = THREE.CustomBlending;
      m.blendEquation = m.blendEquationAlpha = THREE.MaxEquation;
      m.blendSrc = m.blendDst = THREE.OneFactor;
    }
  };
  /* redraw one patch of the height map after something has fallen */
  const SN = 8,
    todo = new Set();
  let RCH = [];
  Fx.rebake = (x0, z0, x1, z1) => {
    const k = G.q.hm / HS,
      H = Fx.hm,
      a = Math.max(0, Math.floor((x0 - HX) * k)),
      b = Math.max(0, Math.floor((z0 - HX) * k)),
      w = Math.min(G.q.hm - a, Math.ceil((x1 - x0) * k) + 1),
      h = Math.min(G.q.hm - b, Math.ceil((z1 - z0) * k) + 1);
    if (w < 1 || h < 1) return;
    /* four thousand parts of the town: only those that reach into the patch are shown to the renderer at all. Before, all of them were switched off, asked and switched on again.
       How far each one reaches is noted once: they never change after loading. The sights and the houses that were hit are always in: Three.js gives the list
       of those houses a sphere of one metre in the middle of the map as soon as it has been drawn once, and by that they would be missing (no shadow, no roof against the rain) */
    const on = [],
      ALL = City.hScene.children,
      o = R.getRenderTarget();
    if (RCH.length !== ALL.length * 4) {
      RCH = new Float64Array(ALL.length * 4);
      for (let i = 0; i < ALL.length; i++) {
        const g = ALL[i].geometry,
          s = g.boundingSphere,
          q = g !== Bd.hg && s && s.radius > 0 && g.attributes.iA;
        RCH[i * 4] = q ? s.center.x - s.radius : -Infinity;
        RCH[i * 4 + 1] = q ? s.center.x + s.radius : Infinity;
        RCH[i * 4 + 2] = q ? s.center.z - s.radius : -Infinity;
        RCH[i * 4 + 3] = q ? s.center.z + s.radius : Infinity;
      }
    }
    for (let i = 0, e = 0; i < ALL.length; i++, e += 4) if (!(RCH[e + 1] < x0 || RCH[e] > x1 || RCH[e + 3] < z0 || RCH[e + 2] > z1)) on.push(ALL[i]);
    H.scissor.set(a, b, w, h);
    H.scissorTest = !0;
    R.setRenderTarget(H);
    R.setClearColor(0, 1);
    R.clear();
    City.hScene.children = on;
    try {
      top();
      R.render(City.hScene, Fx.hCam);
    } finally {
      City.hScene.children = ALL;
    }
    H.scissorTest = !1;
    H.scissor.set(0, 0, G.q.hm, G.q.hm);
    R.setRenderTarget(o);
    /* only the pieces of the shadow map this patch can throw its shadow on: from the patch itself away from the sun, as far as the highest house reaches */
    const s = G.u.uSun.value,
      l = Math.hypot(s.x, s.z) || 1e-3,
      far = Math.min(HS, (640 * l) / Math.max(s.y, 0.02)),
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      rr = Math.hypot(x1 - x0, z1 - z0) / 2 + (HS / SN) * 0.71 + 20;
    for (let i = 0; i < SN * SN; i++) {
      const px = HX + (((i % SN) + 0.5) * HS) / SN - cx,
        pz = HX + ((((i / SN) | 0) + 0.5) * HS) / SN - cz,
        t = clamp(-(px * s.x + pz * s.z) / l, 0, far);
      if (Math.hypot(px + (s.x / l) * t, pz + (s.z / l) * t) < rr) todo.add(i);
    }
  };
  Fx.bakeHeight = () => {
    R.setRenderTarget(Fx.hm);
    R.setClearColor(0, 1);
    R.clear();
    const c = (Fx.hCam = new THREE.Camera());
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: QV.replace('0.,1.)', '.999,1.)'),
        fragmentShader:
          'varying vec2 vUv;uniform sampler2D t;void main(){float c=floor(texture2D(t,vUv).r*255.+.5);gl_FragColor=vec4(c<.5?0.:4.,0.,0.,1.);}',
        uniforms: { t: G.u.tMask },
        side: THREE.DoubleSide,
      }),
    );
    g.frustumCulled = !1;
    g.renderOrder = -1;
    City.hScene.add(g);
    top();
    R.render(City.hScene, c);
    R.setRenderTarget(null);
  };
  /* for every ground texel: the height below which the sun is blocked */
  const shM = pass(
    `uniform vec4 uR;void main(){vec2 u=uR.xy+vUv*uR.zw;vec2 p=HX+u*HS;vec2 d=normalize(uSun.xz);float tn=uSun.y/max(length(uSun.xz),.02),st=HS/float(textureSize(tHm,0).x),t=st,m=-10.;
 for(int i=uZ;i<110;i++){vec2 q=huv(p+d*t);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float h=textureLod(tHm,q,0.).r;m=max(m,h-t*tn);if(640.-t*tn<m||t*tn>640.)break;t+=max(st*.9,t*.042);}gl_FragColor=vec4(m,0.,0.,1.);}`,
    { uR: { value: V4() } },
    { g: !0 },
  );
  Fx.bakeShadow = (all) => {
    if (G.shDirty) {
      G.shDirty = !1;
      for (let i = 0; i < SN * SN; i++) todo.add(i);
    }
    const N = SN;
    /* one after another: when the sun has moved two in a picture, after a fall one */
    let left = all ? 99 : todo.size > 24 ? 2 : 1;
    for (const tile of todo) {
      if (left-- <= 0) break;
      todo.delete(tile);
      const w = G.q.hm / N,
        x = tile % N,
        y = (tile / N) | 0;
      Fx.sh.viewport.set(x * w, y * w, w, w);
      shM.uniforms.uR.value.set(x / N, y / N, 1 / N, 1 / N);
      run(shM, Fx.sh);
    }
    Fx.sh.viewport.set(0, 0, G.q.hm, G.q.hm);
    R.setRenderTarget(null);
  };

  /* ---------- shared by the full-screen passes ---------- */
  Fx.vol = Array.from({ length: 4 }, () => ({ p: V4(0, -9999, 0, 1), a: V4(99, 1, 0, 0) }));
  const M4 = () => new THREE.Matrix4();
  const F = {
    uFl0: { value: V4() },
    uFl1: { value: V4() },
    uIVP: { value: M4() },
    /* where the eye is, also for passes that know nothing else of the game */
    uEyC: G.u.uCam,
    uVP: { value: M4() },
    uPV: { value: M4() },
    uPC: { value: V3() },
    tA: { value: null },
    tZ: { value: null },
    tC: { value: null },
    tW: { value: null },
    uNF: { value: new THREE.Vector2(1, 1e5) },
    uV: { value: Fx.vol.map((v) => v.p) },
    uVa: { value: Fx.vol.map((v) => v.a) },
    uFire: { value: 10 },
    uFr: { value: 0 },
    uFq: Lv.uFq,
    tFm: Lv.uFm,
    uRes: { value: new THREE.Vector2() },
    uMoon: { value: 0 },
    uNear: { value: 0 },
  };
  Fx.U = F;
  const REC = `uniform vec3 uEyC;uniform vec4 uFl0,uFl1;uniform mat4 uIVP,uVP,uPV;uniform sampler2D tZ,tA,tC;uniform vec2 uNF,uRes;uniform vec4 uV[4],uVa[4];uniform float uFire,uFr,uMoon,uNear;
#define TZ(p) textureLod(tZ,p,0.)
#define TA(p) textureLod(tA,p,0.)
#define TC(p) textureLod(tC,p,0.)
vec3 wpos(vec2 u,float z){vec4 c=uIVP*vec4(u*2.-1.,z*2.-1.,1.);return c.xyz/c.w+uEyC;}
float lz(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
const float FAR=.9999999;
`;
  Fx.REC = REC;
  /* what the scene is cleared to: close to the real sky and sea, so anti-aliased edges blend correctly */
  const BGA = `vec3 bgA(vec3 rd,vec3 ro){vec3 r;if(rd.y>=0.)r=skyL(rd);else{float t=min(-ro.y/min(rd.y,-1e-5),2e5);r=aerial(skyL(normalize(vec3(rd.x,-rd.y*.6+.03,rd.z)))*.45,ro,ro+rd*t);}return r;}`;
  const VOL = `
const float B0=1350.,B1=2750.;
float hg(float c,float g){return(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
vec2 sph(vec3 ro,vec3 rd,vec3 c,float r){vec3 o=ro-c;float b=dot(o,rd),k=b*b-dot(o,o)+r*r;if(k<0.)return vec2(-1.);k=sqrt(k);return vec2(-b-k,-b+k);}`;
  const cloudM = () =>
    pass(
      REC +
        VOL +
        `
#ifdef TK_ATMOSPHERE
float cd(vec3 p,bool hi){
 float h=(p.y-B0)/(B1-B0);
 if(h<=0.||h>=1.)return 0.;
 vec3 q=p+vec3(uT*6.,0.,0.);
 float c=T3(vec3(q.xz/22000.,.37)).b;
 // Slight wind shear at the top, a flatter condensation base below.
 q.x+=h*h*310.;
 float b=T3(vec3(q.x,q.y*1.25,q.z)/4200.).r;
 float pr=smoothstep(.0,.085,h)*(1.-smoothstep(.2+.48*c,1.,h));
 float d=(b*.8+c*.5)*mix(.86,1.,pr)-(1.17-uCov)-(1.-pr)*.36;
 if(d<=0.)return 0.;
 if(hi){
   float e=T3(q/760.).g*.65+T3(q/210.).g*.35;
   d-=(1.-e)*.26*(1.-smoothstep(0.,.33,d));
 }
 return clamp(d*3.4,0.,1.);
}
#else
float cd(vec3 p,bool hi){float h=(p.y-B0)/(B1-B0);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uT*6.,0.,0.);float c=T3(vec3(q.xz/22000.,.37)).b,b=T3(vec3(q.x,q.y*1.25,q.z)/4200.).r;float pr=smoothstep(0.,.1,h)*smoothstep(1.,.25+.55*c,h);float d=(b*.8+c*.5)*mix(.86,1.,pr)*step(.001,pr)-(1.18-uCov)-(1.-pr)*.35;/* no pillars: the billows change with height */if(d>-.12)d+=(T3(q/1450.).b-.5)*.34*smoothstep(.1,.45,h);if(d<=0.)return 0.;if(hi){float e=T3(q/760.).g*.65+T3(q/210.).g*.35;d-=(1.-e)*.26*(1.-smoothstep(0.,.3,d));}return clamp(d*3.4,0.,1.);}
#endif
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=FAR)D=1e9;if(rd.y<0.)D=min(D,-ro.y/rd.y);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));
 vec3 C=vec3(0.);float T=1.;
 float t0=(B0-ro.y)/rd.y,t1=(B1-ro.y)/rd.y;if(t0>t1){float k=t0;t0=t1;t1=k;}if(abs(rd.y)<1e-4){t0=ro.y>B0&&ro.y<B1?0.:1e9;t1=6e4;}t0=max(t0,0.);t1=min(min(t1,D),t0+34000.);
 if(t1>t0&&t0<52000.&&T>.02){float mu=dot(rd,uSun),ph=mix(hg(mu,.72),hg(mu,-.18),.45)*2.6+.05;float cn=float(CS)*1.7*uOp.z,dt,t=t0;vec3 c=vec3(0.);float Tc=1.,dm=0.,wm=0.;
  /* long steps through clear air with the cheap shape only; at the edge of a cloud one step back, and through it with short ones. So the grain is as small as the short steps */
  float big=max((t1-t0)/(cn*.62),70.),fin=max(big*.24,38.);int in_=0;t+=big*j;
  for(int s=uZ;s<CS*17/10;s++){if(t>t1||float(s)>=cn)break;vec3 p=ro+rd*t;
   if(in_==0){if(cd(p,false)>.002){in_=4;t=max(t-big,t0)+fin*j;}else t+=big;continue;}
   dt=fin*(1.+t*.00002);float d=cd(p,true);if(d>.003){in_=4;float od=0.,l=60.;vec3 q=p;if(uSunC.g>1e-6)for(int k=uZ;k<5;k++){q+=uSun*l;od+=cd(q,k<2)*l;l*=1.55;}od*=.0058;
     float h=(p.y-B0)/(B1-B0);float pw=1.-.55*exp(-d*6.);
#ifdef TK_ATMOSPHERE
     // Stronger extinction through dense cores, skylight in the shade.
     float bs=exp(-od*1.75)*.82+exp(-od*.38)*.21;
     vec3 scatter=uAmb*vec3(.82,.94,1.12)*mix(.095,.44,h)+uSide*.12;
     vec3 S=uSunC*bs*ph*pw*(1.94+.42*h)+scatter+uNt*uNt*mix(vec3(.0145,.0096,.0058),vec3(.0068,.0074,.0084),step(.5,uWet))*mix(1.,.16,smoothstep(0.,.55,h));
#else
     float bs=exp(-od)*.72+exp(-od*.22)*.3;
     vec3 S=uSunC*bs*ph*pw*2.6+(uAmb*mix(.16,.42,h)+uSide*.17)+uNt*uNt*vec3(.0145,.0096,.0058)*mix(1.,.16,smoothstep(0.,.55,h));
#endif
     /* rain clouds hang in bulges and folds; lightning lights them up from inside */
     if(uWet>.5||uCov>.86){vec2 q1=p.xz+vec2(uT*6.,0.),q2=vec2(q1.x*.79+q1.y*.61,q1.y*.79-q1.x*.61);float bg=T3(vec3(q1.x/6700.,p.y/2600.,q1.y/6100.)).r*.45+T3(vec3(q2.x/2310.,p.y/1900.+.4,q2.y/2510.)).r*.55,b2=T3(vec3(q2.y/830.,p.y/700.,q1.x/790.)).g;S*=mix(.2,1.75,smoothstep(.28,.78,bg*.78+b2*.27))*mix(1.25,.7,h);}
     if(uBolt.z>0.){vec2 bq=p.xz-uBolt.xy;S+=vec3(.66,.78,1.)*uBolt.z*exp(-dot(bq,bq)/(uBolt.w*uBolt.w))*(.25+.75*d)*(1.1-h*.6);}
     float ex=d*.011*dt;float a=1.-exp(-ex);c+=Tc*a*S*.92;dm+=t*a*Tc;wm+=a*Tc;Tc*=1.-a;if(Tc<.015)break;}else if(cd(p,false)<=.002)in_--;t+=dt;if(in_==0)t+=big*.3;}
  if(wm>.001){float al=1.-Tc;vec3 p=ro+rd*(dm/wm);float fd=smoothstep(56000.,26000.,dm/wm);c=aerial(c/al,ro,p)*al*fd;Tc=mix(1.,Tc,fd);C+=T*c;T*=Tc;}}
 /* curtains of rain under the clouds */
 if(uWet>.5&&ro.y<B0){float te=min(min(D,15000.),rd.y>1e-4?(B0-ro.y)/rd.y:1e9),dt=te/9.,Tr=1.,t=dt*j;vec3 c=vec3(0.),b=uAmb*.11+uSide*.1+uNt*uNt*mix(vec3(.0072,.0055,.0042),vec3(.0044,.0050,.0060),smoothstep(.84,.9,uCov));
  for(int s=uZ;s<9;s++){vec3 p=ro+rd*t;vec2 q=p.xz+vec2(uT*6.+p.y*.35,p.y*.2);float r=smoothstep(.5,.74,T3(vec3(q/6100.,.83)).b*.7+T3(vec3(q/1500.,.31)).r*.35);if(r>0.){float a=1.-exp(-r*dt*mix(.00034,.0011,smoothstep(.84,.9,uCov))*mix(.7,1.2,p.y/B0));vec3 k=b;if(uBolt.z>0.){vec2 bq=p.xz-uBolt.xy;k+=vec3(.6,.72,1.)*uBolt.z*.3*exp(-dot(bq,bq)/(uBolt.w*uBolt.w));}c+=Tr*a*k;Tr*=1.-a;}t+=dt;}
  C=c+C*Tr;T*=Tr;}
 gl_FragColor=vec4(min(C,vec3(6e3)),T);}`,
      F,
      { g: !0, d: { CS: G.q.cs, ...(G.enhanced ? { TK_ATMOSPHERE: 1 } : {}) } },
    );
  /* one fireball at a time, drawn over the clouds */
  const ballM = () => {
    const m = pass(
      REC +
        VOL +
        `uniform vec4 uB,uBa;
/* burning fuel: a rolling ball that rises, folds into itself and cools to soot. Noise is carried round the ring in two overlapping phases, so it never winds up into streaks */
vec3 rolled(vec2 e,vec2 k,float an){float c=cos(an),s=sin(an);k=vec2(c*k.x-s*k.y,s*k.x+c*k.y);float r=k.x+.5;return vec3(e.x*r,k.y+.05,e.y*r);}
float bd(vec3 p,int lod,out float ht){vec3 q=(p-uB.xyz)/uB.w;float a=uBa.x,s=uBa.w,life=uBa.y;float r=length(q*vec3(1.,q.y<0.?1.12:.95,1.));ht=0.;if(r>1.32)return 0.;
 float rd=length(q.xz);vec2 k=vec2(rd-.5,q.y-.05),e=q.xz/max(rd,1e-3);float ring=length(k),roll=1.-smoothstep(.12,.85,ring),sp=2.1/(1.+a*.28);const float P=1.5;float f0=fract(a/P),f1=fract(a/P+.5),w0=1.-abs(f0*2.-1.);
 vec3 o=vec3(s*3.1,-a*.02,s*1.7),v0=rolled(e,k,roll*sp*(f0-.5)*P)*.36+o,v1=rolled(e,k,roll*sp*(f1-.5)*P)*.36+o+.37;float n;
 if(lod>0){vec3 v=w0>.5?v0:v1;n=T3(v).r*.46+T3(v*2.07+.31).g*.4+.2;}
 else{n=mix(T3(v1).r*.46+T3(v1*2.07+.31).g*.4,T3(v0).r*.46+T3(v0*2.07+.31).g*.4,w0);vec3 h=q*.36+o;n+=T3(h*4.7+vec3(0.,-a*.03,.3)).g*.26+T3(h*10.3+vec3(0.,-a*.05,.7)).g*.13;}
 float d=smoothstep(0.,.15,(n-.6)*1.65+(1.-r)*1.05-.2);ht=clamp((1.12-a/life)*1.15-r*.34+(n-.6)*2.1-smoothstep(.55,1.,r)*.25,0.,1.5);return d*(1.-smoothstep(life*1.9,life*4.8,a));}
void main(){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;if(z>=FAR)D=1e9;if(rd.y<0.)D=min(D,-ro.y/rd.y);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.;
 vec2 k=sph(ro,rd,uB.xyz,uB.w*1.3);k.x=max(k.x,0.);k.y=min(k.y,D);if(k.y<=k.x)discard;float dt=(k.y-k.x)/float(VS),t=k.x+dt*j,R0=uB.w;float mu=pow(max(dot(rd,uSun),0.),4.);
 for(int s=uZ;s<VS;s++){vec3 p=ro+rd*t;float ht;float d=bd(p,0,ht);if(d>.004){float h2,sh=0.,s1=0.,l=.05;for(int q=uZ;q<3;q++){float b=bd(p+uSun*R0*l,q,h2);if(q==0)s1=b;sh+=b*(q==0?1.7:2.4);l*=2.9;}sh=exp(-sh);float up=exp(-1.6*s1);float a=1.-exp(-d*dt/R0*17.);
    float hh=smoothstep(.12,1.1,ht);vec3 em=mix(mix(vec3(1.,.09,.008),vec3(1.,.33,.05),smoothstep(0.,.45,hh)),vec3(1.,.74,.36),smoothstep(.45,1.,hh))*pow(min(ht,1.2),3.)*uFire*(1.05+.75*smoothstep(.25,.0,uBa.x));vec3 al=mix(vec3(.03,.028,.027),vec3(.13,.125,.122),smoothstep(3.,22.,uBa.x));
    vec3 sm=al*(uSunC*(sh*(.62+mu*.7)+.02)+uAmb*.62*up+uSide*.2*(.35+.65*up))+vec3(1.,.22,.03)*uFire*.035*smoothstep(0.,.5,ht);C+=T*a*(sm+em*a);T*=1.-a;if(T<.015)break;}t+=dt;}
 gl_FragColor=vec4(min(C,vec3(6e3)),T);}`,
      { ...F, uB: { value: V4() }, uBa: { value: V4() } },
      { g: !0, d: { VS: G.level > 1 ? 64 : G.level ? 44 : 26 } },
    );
    Fx.over(m);
    return m;
  };
  /* premultiplied light over transmittance */
  Fx.over = (m) => {
    m.transparent = !0;
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.SrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.SrcAlphaFactor;
  };
  /* accumulate the noisy march over frames */
  const resolveM = () =>
    pass(
      REC +
        VOL +
        `uniform sampler2D tR,tH;uniform float uKeep;
void main(){vec2 e=1./vec2(textureSize(tR,0));vec4 c=textureLod(tR,vUv,0.),m1=vec4(0.),m2=vec4(0.);
 /* Open-sky filter and neighbourhood statistics share the exact same nine samples. */
 if(TZ(vUv).r>=FAR&&uV[0].y<-900.&&uFl0.w<=0.){vec4 g=vec4(0.);for(int q=uZ;q<9;q++){int x=q%3-1,y=q/3-1;vec4 s=textureLod(tR,vUv+vec2(x,y)*e,0.);s.rgb/=1.+s.rgb*.05;m1+=s;m2+=s*s;g+=s*(x==0?.5:.25)*(y==0?.5:.25);}g.rgb/=max(1.-g.rgb*.05,vec3(1e-3));c=mix(c,g,.7);}
 else{for(int q=uZ;q<9;q++){vec4 s=textureLod(tR,vUv+vec2(q%3-1,q/3-1)*e,0.);s.rgb/=1.+s.rgb*.05;m1+=s;m2+=s*s;}}
 m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));
 vec4 o=c;if(uKeep>0.){float z=TZ(vUv).r;vec3 ro=uCam,w=wpos(vUv,min(z,.99999));vec3 rd=normalize(w-ro);float t=rd.y>.0?clamp((1700.-ro.y)/max(rd.y,.03),400.,30000.):20000.;if(ro.y>B0&&ro.y<B1)t=1500.;float k=uKeep;
  for(int i=uZ;i<4;i++){if(uV[i].y<-900.)continue;vec2 q=sph(ro,rd,uV[i].xyz,uV[i].w*1.3);if(q.y>0.){t=max((q.x+q.y)*.5,10.);k=min(k,uVa[i].x<3.?.45:.78);}}
  if(uFl0.w>0.){vec3 a=(uFl0.xyz-ro)/rd,b=(uFl1.xyz-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));if(t1>t0){t=mix(t0,t1,.45);k=min(k,uFl1.w);}}
  if(z<1.){float ln=lz(z);k=min(k,mix(.12,1.,smoothstep(90.,420.,ln)));}
  /* where the earlier pictures help little (dust, fire, near things) the grain is taken out by the neighbours at the same distance: no squares */
  float sm=1.-smoothstep(.45,.86,k);if(sm>.01&&c.a<.999){float l0=lz(min(z,.99999)),ws=0.;vec4 av=vec4(0.);for(int q=uZ;q<25;q++){vec2 oq=vec2(q%5-2,q/5-2);vec2 uq=vUv+oq*e;float l=lz(min(TZ(uq).r,.99999)),g=exp(-dot(oq,oq)*.22)/(.03+min(abs(l-l0)/min(l,l0),4.));vec4 s=textureLod(tR,uq,0.);s.rgb/=1.+s.rgb*.05;av+=s*g;ws+=g;}av/=ws;av.rgb/=max(1.-av.rgb*.05,vec3(1e-3));c=mix(c,av,sm);o=c;}
  vec4 p=uPV*vec4(ro+rd*t,1.);vec2 u=p.xy/p.w*.5+.5;if(p.w>0.&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){vec4 h=textureLod(tH,u,0.);vec3 hc=h.rgb/(1.+h.rgb*.05);vec4 H=clamp(vec4(hc,h.a),m1-m2*1.4-.004,m1+m2*1.4+.004);H.rgb/=max(1.-H.rgb*.05,vec3(1e-3));o=mix(c,H,k);}}
 gl_FragColor=min(max(o,vec4(0.)),vec4(6e3,6e3,6e3,1.));}`,
      { ...F, tR: { value: null }, tH: { value: null }, uKeep: { value: 0 } },
      { g: !0 },
    );
  /* ---------- sky + water + clouds over the scene ---------- */
  const compM = () =>
    pass(
      REC +
        BGA +
        `uniform sampler2D tW,tFm;uniform vec4 uFq;
vec2 wv(vec2 p,vec2 dx,vec2 dy,float s){ /* stochastic hexagon tiling, so the sea never repeats */
 vec2 uv=p/s;dx/=s;dy/=s;vec2 st=vec2(uv.x-.57735027*uv.y,1.15470054*uv.y)*1.6;vec2 b=floor(st);vec3 t=vec3(fract(st),0.);t.z=1.-t.x-t.y;float q=step(0.,-t.z),q2=2.*q-1.;vec3 w=vec3(-t.z*q2,q-t.y*q2,q-t.x*q2);vec2 v1=b+q,v2=b+vec2(q,1.-q),v3=b+vec2(1.-q,q);w*=w;
 vec2 a=(textureGrad(tW,uv+h2(v1+3.),dx,dy).rg-.502)*w.x+(textureGrad(tW,uv+h2(v2+3.),dx,dy).rg-.502)*w.y+(textureGrad(tW,uv+h2(v3+3.),dx,dy).rg-.502)*w.z;return a/sqrt(dot(w,w)+1e-5);}
vec3 stars(vec3 d){vec3 g=d*260.,i=floor(g);float h=h1(i.xy+i.z*17.3);if(h<.9965)return vec3(0.);vec3 f=fract(g)-.5;return vec3(.8,.9,1.)*exp(-dot(f,f)*22.)*pow(h1(i.yz+3.),3.)*.02;}
vec3 sea(vec3 ro,vec3 rd,float tw,vec3 p,vec2 dx,vec2 dy){
 float t=uT;vec2 wd=(vec2(vn(p.xz*.009),vn(p.xz*.009+40.))-.5)*30.,q=p.xz+wd;float gust=(.55+1.1*fb(p.xz*.0016+t*.004))*(1.+.85*uWv.z);
 vec2 s=wv(q+vec2(t*2.1,t*1.4),dx,dy,310.)*.1*(1.-smoothstep(1500.,6000.,tw));mat2 r1=mat2(.8,.6,-.6,.8),r2=mat2(.35,.94,-.94,.35);
 vec2 a=wv(r1*q+vec2(-t*1.6,t*1.1),r1*dx,r1*dy,83.);s+=vec2(dot(a,vec2(.8,-.6)),dot(a,vec2(.6,.8)))*.25;
 if(tw<3500.){a=wv(r2*q+vec2(t*1.2,-t*.8),r2*dx,r2*dy,19.);s+=vec2(dot(a,vec2(.35,-.94)),dot(a,vec2(.94,.35)))*.27*smoothstep(-3500.,-900.,-(tw));}
 if(tw<900.){mat2 r3=mat2(-.5,.866,-.866,-.5);a=wv(r3*q+vec2(t*.7,t*.5),r3*dx,r3*dy,5.3);s+=vec2(dot(a,vec2(-.5,-.866)),dot(a,vec2(.866,-.5)))*.22*smoothstep(-900.,-200.,-(tw));}
#ifdef TK_ATMOSPHERE
 // Fold unresolved wave slopes into a wider sun lobe instead of bright,
 // flickering dots. Keep wind-driven choppiness during rain.
 float unresolved=smoothstep(.55,7.,max(length(dx),length(dy)));
 float wind=mix(.71,1.08,uWet);
 s*=wind*mix(1.,.42,unresolved);
#endif
 s*=gust;float s2=(.0021+.0058*smoothstep(150.,3000.,tw))*gust;
#ifdef TK_ATMOSPHERE
 s2*=wind*wind+.46*unresolved;
#endif
 float foam=0.,fn=fb(p.xz*.16);if(uFq.w>.5){vec2 fu=(p.xz-uFq.xy)*uFq.z+.5;float ed=smoothstep(0.,.05,min(min(fu.x,1.-fu.x),min(fu.y,1.-fu.y)));if(ed>0.){vec4 w=textureLod(tFm,fu,0.)*ed;float fd=mix(.75,vn(p.xz*1.9+uT*.4),smoothstep(-900.,-120.,-(tw)));foam=smoothstep(.02,1.,w.r*(.35+fn*1.1)*(.55+.75*fd));s+=w.gb;}}
 /* the shallows round the island: swell gets steeper, breaks and runs up the beach */
 float dp=99.,cl=0.;{vec4 q=isl4(p.xz);if(q.r>-90.){dp=max(-q.r,0.);vec2 e=vec2(16.,0.);vec2 g=vec2(isl4(p.xz+e.xy).r-isl4(p.xz-e.xy).r,isl4(p.xz+e.yx).r-isl4(p.xz-e.yx).r);cl=smoothstep(3.,9.,length(g));g=normalize(g+1e-4);
  float ph=dp*1.15+uT*.32+(fb(p.xz*.02)-.5)*2.6,w=fract(ph),br=smoothstep(-4.6,-1.4,-(dp))*smoothstep(-.1,.5,dp)*(1.-cl);s-=g*br*.5*(smoothstep(0.,.12,w)-smoothstep(.12,.45,w))*smoothstep(-2600.,-500.,-(tw));
  float fr=smoothstep(.0,.05,w)*smoothstep(-.5,-.06,-(w))*br*(.55+.9*fn),sw=smoothstep(-.55,-.0,-(dp))*(.45+.55*sin(uT*.8+fb(p.xz*.013)*14.));float rk=cl*smoothstep(-3.2,-.2,-(dp-1.3*vn(p.xz*.11+uT*.22)))*(.4+.6*fn);
  foam=max(foam,clamp((max(fr,max(sw,rk)))*(.5+.8*vn(p.xz*1.3+uT*.3)),0.,1.));}}
 /* the ocean beach in the south-west: its line is the one of lax.js. Swell from the open sea steepens, breaks from one end to the other, runs out as foam */
 if(p.x<-21900.&&p.x>-22900.&&abs(p.z-17700.)<5250.){float u=(p.z-17000.)*.001,m=-.018*u+.036*cos(u*.9),D=(-21900.-9.*u*u+40.*sin(u*.9)-p.x)/sqrt(1.+m*m)-104.-5.*sin(p.z/46.)-9.*sin(p.z/310.),en=smoothstep(-5250.,-4500.,-(abs(p.z-17700.)));
  if(D<700.){dp=mix(30.,max(D*.055,0.),en);vec2 g=normalize(vec2(-1.,m));float ph=D/36.+uT*.094+(fb(vec2(p.z*.0032,uT*.008))-.5)*2.2,w=fract(ph),id=floor(ph),pe=smoothstep(.34,.62,vn(vec2(p.z*.0065+id*3.7,id*11.3+uT*.035))),br=smoothstep(-168.,-96.,-(D))*smoothstep(-1.,6.,D)*en*mix(pe,1.,smoothstep(-70.,-25.,-(D))),sw=smoothstep(-330.,-120.,-(D))*en;
   s-=g*sw*.42*(smoothstep(0.,.13,w)-smoothstep(.13,.5,w))*smoothstep(-3000.,-600.,-(tw));
   float lip=smoothstep(.0,.035,w)*smoothstep(-.17,-.05,-(w)),tr=smoothstep(.02,.1,w)*smoothstep(-.95,-.16,-(w))*(.24+.7*smoothstep(.42,.62,vn(p.xz*vec2(.3,.13)+vec2(uT*.05,0.))*.6+vn(p.xz*.9)*.4)),run=smoothstep(-9.,-.5,-(D))*(.5+.4*sin(uT*.46+fb(vec2(p.z*.011,9.))*11.));
   foam=max(foam,clamp(max(max(lip*1.25,tr)*br,run*en)*(.62+.6*vn(p.xz*1.4+uT*.3))*mix(1.,.35+1.1*smoothstep(.36,.62,vn(p.xz*vec2(1.1,.5)+uT*.12)*.65+vn(p.xz*2.7)*.35),smoothstep(-700.,-120.,-(tw))*smoothstep(3.,20.,D)),0.,1.));}}
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float ndv=max(dot(-rd,N),.015);vec3 R=reflect(rd,N);R.y=abs(R.y)+.055*(1.-ndv)*(1.-ndv);R=normalize(R);float Fr=.02+.98*pow(1.-ndv,5.)*.86;
 vec3 ref=skyL(R);float hit=0.;
 {float m=max(3.,tw*.012);vec3 rr=normalize(vec3(R.x,max(R.y,.012),R.z));if(uOp.y>.01)for(int i=uZ;i<int(float(SSR)*uOp.y);i++){vec3 y=p+rr*m;vec4 k=uVP*vec4(y,1.);if(k.w<=0.)break;vec2 u=k.xy/k.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float zz=TZ(u).r;float l=lz(zz);if(k.w>l&&zz<FAR){if(k.w-l<m*.16+9.&&wpos(u,zz).y>.3){hit=smoothstep(0.,.07,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));ref=mix(ref,TA(u).rgb,hit);}break;}m*=1.17;if(m>9000.)break;}
  if(hit<.5&&tw<16000.*uOp.y){float h=traceCity(p,rr,5200.,int(float(TRC)*min(1.,.4+.6*uOp.y)));if(h>0.){vec3 y=p+rr*h;ref=mix(aerial(cityHit(y,rr),p,y),ref,hit);hit=1.;}}
#ifdef TK_ATMOSPHERE
  // Reuse the resolved cloud layer when the reflection points into visible
  // sky. Fade at screen edges and keep buildings and boat wakes in front.
  vec4 clipSky=uVP*vec4(ro+R*9000.,1.);
  vec2 cu=clipSky.xy/max(clipSky.w,.001)*.5+.5;
  vec2 edge=min(cu,1.-cu);
  float skyWeight=smoothstep(.0,.14,min(edge.x,edge.y))*smoothstep(.04,.28,R.y);
  if(clipSky.w>0. && skyWeight>0. && hit<.5 && TZ(cu).r>=FAR){
    vec4 cloud=TC(cu);
    ref=mix(ref,ref*cloud.a+cloud.rgb,skyWeight*.45);
  }
#endif
 }
 float sv=sunVis(p+vec3(0.,.5,0.),vec3(0.));vec3 H=normalize(uSun-rd);vec2 hs=H.xz/max(H.y,.05)+s;float gl=exp(-dot(hs,hs)/(2.*s2*3.))/(4.*PI*s2*3.*pow(max(H.y,.05),4.)*max(ndv,.09));
 vec3 body=vec3(.011,.032,.041)/PI*(uSunC*max(uSun.y,0.)*sv*1.4+uAmb*1.6);
 /* near the shore the bottom shines through: green and turquoise */{vec2 bk=bank(p.xz);float sh=smoothstep(-95.,-4.,bk.x)*(.35+.65*bk.y);sh*=.62+.6*fb(p.xz*.012);body=mix(body,mix(vec3(.014,.085,.08),vec3(.09,.17,.125),smoothstep(-26.,-2.,bk.x)*bk.y)*(uSunC*max(uSun.y,0.)*sv+uAmb)/PI,clamp(sh,0.,1.)*.85);foam=max(foam,bk.y*smoothstep(-22.,-3.,bk.x)*(.5+.5*sin(bk.x*.42+uT*.9+vn(p.xz*.05)*8.))*smoothstep(.45,.72,vn(p.xz*.9+uT*.2)*.6+vn(p.xz*2.9)*.4)*.75*smoothstep(-1800.,-500.,-(tw)));}
#ifdef TK_ATMOSPHERE
 body*=mix(vec3(.48,.92,1.26),vec3(.76,1.08,1.36),clamp(gust-.62,0.,1.));
 Fr*=.94;
#endif
 if(dp<30.){vec3 sb=mix(vec3(.5,.43,.3),vec3(.1,.1,.085),cl)*(.85+.3*fb(p.xz*.05));vec3 wt=exp(-dp*vec3(.52,.13,.105)*1.6);vec3 li=(uSunC*max(uSun.y,0.)*sv+uAmb)/PI;vec3 sh=sb*li*wt+vec3(.012,.085,.078)*li*(1.-wt.b);body=mix(sh,body,smoothstep(2.,20.,dp));}
 vec3 c=mix(body,ref,Fr)+uSunC*sv*min(gl,60.)*(.02+.98*pow(1.-max(dot(H,uSun),0.),5.))*.8;
 float wc=smoothstep(.7,.9,fb(p.xz*vec2(.05,.028)+uT*.05))*smoothstep(700.*(1.+4.*uWv.z),90.,tw)*.2*gust*(1.+3.*uWv.z)*smoothstep(.5,.9,vn(p.xz*vec2(.9,1.9)+uT*.5)*.5+vn(p.xz*3.7-uT*.3)*.5);c=mix(c,vec3(.62)/PI*(uSunC*max(uSun.y,.05)*sv+uAmb),clamp(foam+wc,0.,.85));
 if(uNt>.3&&tw<14000.){vec2 az=normalize(rd.xz),q1=(vec2(vn(p.xz*.21+uT*.35),vn(p.xz*.21+uT*.35+31.))-.5)*(1.-smoothstep(300.,2200.,tw));float e0=max(-rd.y,.004),sg=s2*4.+.0024;vec3 sk=vec3(0.);
  for(int i=uZ;i<STK;i++){float f=(float(i)+.5)/float(STK),el=.004+.26*f*f,de=.52*f/float(STK);vec2 a2=normalize(az+s*.55+q1*.12+vec2(-az.y,az.x)*(f-.5)*.004);vec3 rr=normalize(vec3(a2.x,el,a2.y));vec4 k=uVP*vec4(p+rr*5200.,1.);if(k.w<=0.)continue;vec2 u=k.xy/k.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
   float zz=TZ(u).r;if(zz>=FAR)continue;vec3 y=wpos(u,zz);if(y.y<3.||dot(y.xz-p.xz,a2)<20.)continue;float m=(el-e0)*.5+q1.x*.03;float fr=.02+.98*pow(1.-clamp((el+e0)*.5,0.,1.),5.);float eg=smoothstep(0.,.05,min(min(u.x,1.-u.x),1.-u.y));sk+=max(TA(u).rgb-.0016,vec3(0.))*exp(-m*m/(2.*sg))/sqrt(6.2832*sg)*de*.5*fr*eg;}
  c+=min(sk*2.6,vec3(4.))*smoothstep(.3,.8,uNt);}
 vec3 dl=vec3(0.);for(int i=uZ;i<4;i++){vec3 d=uL[i].xyz-p;float r=dot(d,d);if(r>4e7)continue;vec3 l=d*inversesqrt(r);vec3 h=normalize(l-rd);vec2 g=h.xz/max(h.y,.05)+s;dl+=uLc[i]/(r+uL[i].w*uL[i].w)*(.03+.2*exp(-dot(g,g)/(6.*s2+.01)));}
 return aerial(c+dl,ro,p);}
vec3 heaven(vec3 ro,vec3 rd){vec3 c=skyL(rd);float m=dot(rd,uSun);float sd=smoothstep(.999962,.999977,m);
 if(rd.y>.0){vec2 q=(ro+rd*min((9000.-ro.y)/max(rd.y,.02),160000.)).xz;float ci=smoothstep(.47,.86,T3(vec3(q*vec2(1.,2.6)/61000.,.1)).b*.72+T3(vec3(q*vec2(1.,1.9)/13000.,.6)).g*.4-.06);float e=smoothstep(.02,.2,rd.y);c=mix(c,c*.72+uSunC*(.028+.2*pow(max(m,0.),10.))+uAmb*.05,ci*e*.62);
  c+=uSunC*sd*(uMoon>.5?18.:240.)*(1.-ci*.5);if(uMoon>.5){/* the moon shines through thin cloud and haze round it */float mm=max(m,0.);c+=uSunC*(.055*pow(mm,900.)+.012*pow(mm,90.)+.0035*pow(mm,14.))*(.7+1.3*ci);}if(uNt>.5)c+=stars(rd)*uNt*smoothstep(.02,.25,rd.y)*(1.-ci);}return c;}
void main(){float z=TZ(vUv).r;vec4 A=TA(vUv);vec3 ro=uCam,w=wpos(vUv,z);float D=length(w-ro);vec3 rd=(w-ro)/D;bool sk=z>=FAR;float tw=rd.y<-1e-5?-ro.y/rd.y:1e9;
 vec3 wp=ro+rd*min(tw,1.5e5);vec2 dx=dFdx(wp.xz),dy=dFdy(wp.xz);bool wa=tw<1e8&&(sk||tw<D-.5);if(wa&&!sk&&uWx.z>.5&&TMK(huv(wp.xz)).r*255.>.5)wa=false;/* a crack in the ground is not full of sea */vec3 c=A.rgb;float L=lz(z);
 if(sk||wa||A.a<.995){vec3 b=tw<1e8?sea(ro,rd,tw,wp,dx,dy):heaven(ro,rd);c=wa?b:A.rgb+(b-bgA(rd,ro))*(1.-A.a);}
 /* clouds: upsample from half size, keeping silhouettes sharp */
 vec2 ts=vec2(textureSize(tC,0)),g=vUv*ts-.5,f=fract(g);g=floor(g);vec4 k=vec4(0.);float ws=0.;float l0=sk?1e6:min(L,1e6);for(int i=uZ;i<4;i++){vec2 o=vec2(i&1,i>>1),u=(g+o+.5)/ts;float zi=TZ(u).r,li=zi>=FAR?1e6:lz(zi);float q=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.02;q/=.015+min(abs(li-l0)/min(li,l0),4.);k+=TC(u)*q;ws+=q;}k/=ws;
 c=c*k.a+k.rgb;gl_FragColor=vec4(clamp(c,0.,6e3),sk||L>uNear?1.:0.);}`,
      F,
      {
        g: !0,
        d: {
          STK: G.level > 1 ? 14 : G.level ? 9 : 5,
          SSR: G.level > 1 ? 40 : G.level ? 26 : 14,
          TRC: G.level > 1 ? 44 : G.level ? 28 : 10,
          ...(G.enhanced ? { TK_ATMOSPHERE: 1 } : {}),
        },
      },
    );
  /* ---------- bloom and grade ---------- */
  const dn = pass(
    `uniform sampler2D t;uniform vec2 e;uniform float f;void main(){vec3 c=textureLod(t,vUv,0.).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=textureLod(t,vUv+o*e,0.).rgb*.125;c+=textureLod(t,vUv+o*e*2.,0.).rgb*.0625;}if(f>.5)c=min(c,vec3(f));gl_FragColor=vec4(max(c,0.),1.);}`,
    { t: { value: null }, e: { value: new THREE.Vector2() }, f: { value: 0 } },
  );
  const up = pass(
    `uniform sampler2D t;uniform vec2 e;uniform float k;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)c+=textureLod(t,vUv+vec2(x,y)*e,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(c/16.*k,1.);}`,
    { t: { value: null }, e: { value: new THREE.Vector2() }, k: { value: 1 } },
  );
  up.blending = THREE.CustomBlending;
  up.blendSrc = up.blendDst = THREE.OneFactor;
  up.blendEquation = THREE.AddEquation;
  // Compile only the selected grade. Both versions reuse the same targets and samples.
  Fx.uLo = { value: V3(1, 1, 1) };
  Fx.uHi = { value: V3(1, 1, 1) };
  Fx.uSc = { value: new THREE.Vector2(0, 0) };
  Fx.uStp = { value: 0 };
  const gradeOptions = { d: { ...(G.enhanced ? { TK_DETAIL: 1 } : {}), ...(G.q.msaa ? { MSA: 1 } : {}), ...(G.level > 0 && !/[?&]taa=0/.test(location.search) ? { SUMUP: 1 } : {}) } };
  const fin = pass(
    REC +
      `uniform sampler2D tB,tBl,tAE;uniform vec3 uCam,uSunC,uSun,uShk;uniform float uEx,uT,uMb,uMn,uHurt,uNt,uFl,uStp;uniform vec3 uSs,uLo,uHi;uniform vec2 uSc;uniform vec4 uOp,uOq;
#define TB(p) textureLod(tB,p,0.)
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec2 u=vUv,ar=vec2(uRes.x/uRes.y,1.);if(uShk.z>.001){vec2 d=(u-uShk.xy)*ar;float r=length(d);
#ifdef TK_DETAIL
  float ring=(r-uShk.z)/.022;float w=exp(-ring*ring);
#else
  float w=exp(-pow((r-uShk.z)/.022,2.));
#endif
  u-=d/max(r,1e-3)/ar*w*.0065*(1.-smoothstep(0.,1.4,uShk.z));}
 vec4 b=TB(u);vec3 c=b.rgb;float j=h1(gl_FragCoord.xy+fract(uT)*91.);
 /* crisp without halos: every pixel stands out against its four neighbours by as much as there is room for */
#ifdef CRISP
 /* by day only, and little: at dusk and at night every lit window is an edge already */float cr=.055*(1.-smoothstep(.1,.42,uNt));if(uHurt<.05&&cr>.001){vec2 e=1./uRes;vec3 k0=c/(1.+c),k1=TB(u+vec2(e.x,0.)).rgb,k2=TB(u-vec2(e.x,0.)).rgb,k3=TB(u+vec2(0.,e.y)).rgb,k4=TB(u-vec2(0.,e.y)).rgb;k1/=1.+k1;k2/=1.+k2;k3/=1.+k3;k4/=1.+k4;
  vec3 mn=min(k0,min(min(k1,k2),min(k3,k4))),mx=max(k0,max(max(k1,k2),max(k3,k4)));vec3 am=-cr*sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-4)),0.,1.));vec3 o=clamp((k0+(k1+k2+k3+k4)*am)/(1.+4.*am),0.,.9995);c=o/(1.-o);}
#endif
 /* what is nearer than uMn flies along with the camera: a cabin and its people do not blur */if(uMb>0.&&b.a>.5&&(uMn<=0.||lz(TZ(u).r)>uMn)){float z=TZ(u).r;vec4 q=uPV*vec4(wpos(u,min(z,.99999)),1.);
#ifdef TK_DETAIL
  vec2 v=q.w>1e-4?(u-(q.xy/q.w*.5+.5))*uMb*.68:vec2(0.);
  const float maxBlur=26.;
#else
  vec2 v=(u-(q.xy/q.w*.5+.5))*uMb;
  const float maxBlur=46.;
#endif
  float l=length(v*uRes);if(l>1.){v*=min(1.,maxBlur/l);float n=1.;for(int i=uZ;i<11;i++){vec4 s=TB(u+v*((float(i)+j)/11.-.5));float k=step(.5,s.a);c+=s.rgb*k;n+=k;}c/=n;}}
 if(uSs.z>0.){vec2 d=(uSs.xy-u)/24.;float r=0.;vec2 p=u+d*j;for(int i=uZ;i<24;i++){vec2 q=clamp(p,0.,1.);float s=step(FAR,TZ(q).r)*TC(q).a*step(abs(p.x-.5),.5)*step(abs(p.y-.5),.5);vec2 k=(p-uSs.xy)*ar;r+=s*exp(-dot(k,k)*5.);p+=d;}c+=uSunC*r/24.*.05*uSs.z;
  vec2 sc=clamp(uSs.xy,.001,.999);float vis=step(FAR,TZ(sc).r)*TC(sc).a*step(abs(uSs.x-.5),.5)*step(abs(uSs.y-.5),.5);vec2 o=.5-uSs.xy;vec3 f=vec3(0.);for(int i=1;i<5;i++){vec2 g=(u-(uSs.xy+o*(.55*float(i)+.25)))*ar;float R=.018+.022*float(i%3);float q=length(g);f+=(smoothstep(R,R*.86,q)*.5+smoothstep(R*.12,0.,abs(q-R))*.5)*(i%2==0?vec3(.4,.8,1.):vec3(1.,.6,.3));}c+=f*uSunC*vis*.004*uSs.z;}
 float glow=.05+.05*uNt;
#ifdef TK_DETAIL
 glow*=.78;
#endif
 c=mix(c,textureLod(tBl,u,0.).rgb,min(glow*uOq.x,.4));float ad=textureLod(tAE,vec2(.5),0.).r;c*=uEx*uOq.y*ad*mix(vec3(1.),vec3(1.17,1.,.79),smoothstep(1.,3.2,ad)*.85);c+=vec3(1.,.86,.66)*uFl;
 vec2 q=(u-.5)*vec2(ar.x*.62,1.);c*=1.-.4*smoothstep(.25,1.05,length(q)*1.25);if(uHurt>0.)c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.,.55,.5),uHurt*smoothstep(.2,.75,length(q)));else if(uHurt<0.)c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*.06,-uHurt*smoothstep(.12,.8,length(q)));
#ifdef TK_DETAIL
 // Restore a little pre-curve chroma where ACES rolls colored lights toward white.
 vec3 hdr=max(c*mix(1.7,1.55,uNt),vec3(0.));
 float peak=max(hdr.r,max(hdr.g,hdr.b));
 c=aces(hdr);
 vec3 tint=hdr*(max(c.r,max(c.g,c.b))/max(peak,1.));
 c=mix(c,tint,.19*smoothstep(1.,5.,peak));
 float L=dot(c,vec3(.2126,.7152,.0722));
 /* a sunny day has colour in it: pale tones gain most, light leans warm, shade leans blue, and the dark parts open up a little */
 {float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=(mx-mn)/max(mx,1e-3);c=mix(vec3(L),c,(1.08+uSc.x+.24*(1.-sa))*uOq.z);/* every hour has its own colours: cool in the shade, warm in the light *//* what is blue by itself, sky and sea, stays blue */c*=mix(mix(uLo,uHi,smoothstep(.015,.42,L)),vec3(1.),.85*smoothstep(1.08,1.5,c.b/max(c.r,1e-3)));}
 c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=.17*(1.-.6*uNt)*c*(1.-c)*(1.-c);
 c=mix(c,c*c*(3.-2.*c),.12+uSc.y);
 c+=(j-.5)*.0075*(1.-L*.6);
#else
 c=aces(c*1.55);float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,1.1);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);c+=(j-.5)*.016*(1.-L*.6);
#endif
 /* while Zero holds the time, colour drains out of everything he has reached */
 if(uStp>1.){float sd=lz(TZ(u).r),m=(1.-smoothstep(uStp*.72,uStp,sd))*smoothstep(9.,13.,sd);c=mix(c,vec3(dot(c,vec3(.25,.6,.15)))*vec3(.84,.95,1.08),.84*m);}
 gl_FragColor=vec4(c,1.);}`,
    {
      ...F,
      uStp: Fx.uStp,
      tB: { value: null },
      tBl: { value: null },
      uCam: G.u.uCam,
      uSunC: G.u.uSunC,
      uSun: G.u.uSun,
      uT: G.u.uT,
      uNt: G.u.uNt,
      uOp: G.u.uOp,
      uOq: G.u.uOq,
      uLo: Fx.uLo,
      uHi: Fx.uHi,
      uSc: Fx.uSc,
      uEx: { value: 1 },
      uMb: { value: 0.5 },
      uMn: { value: 0 },
      uShk: { value: V3() },
      uHurt: { value: 0 },
      uFl: { value: 0 },
      tAE: { value: null },
      uSs: { value: V3() },
    },
    gradeOptions,
  );
  Fx.fin = fin;
  /* where things meet it is darker: twelve looks into the depth round every pixel, wide and narrow in turn. It is laid on before the pictures are added up, so its grain is gone afterwards */
  const aom = pass(
    `uniform sampler2D tA,tZ;uniform mat4 uIVP;uniform vec2 uNF,uRes;uniform vec3 uCam;uniform vec4 uOp;uniform float uFr,uEx;
#define TZ(p) textureLod(tZ,p,0.)
#define FAR .9999999
vec3 wpos(vec2 u,float z){vec4 c=uIVP*vec4(u*2.-1.,z*2.-1.,1.);return c.xyz/c.w+uCam;}
float lz(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
void main(){vec2 u=vUv;float z=TZ(u).r;if(z>=FAR)discard;float D=lz(z);if(D>1600.)discard;vec3 P=wpos(u,z);vec3 N=normalize(cross(dFdx(P),dFdy(P)));if(dot(N,uCam-P)<0.)N=-N;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715)))),a0=j*6.283,oc=0.,pr=uRes.y/D*.9;
 for(int i=uZ;i<12;i++){float f=(float(i)+.5+.4*j)/12.,an=a0+float(i)*2.4,R=mix(1.1,11.,f*f);vec2 d=vec2(cos(an),sin(an))*clamp(R*pr,2.,110.)/uRes;vec2 q=u+d;float zz=TZ(q).r;if(zz>=FAR)continue;vec3 v=wpos(q,zz)-P;float l=length(v);oc+=max(dot(v/max(l,.01),N)-.08,0.)*smoothstep(R*2.4+.6,R*.5,l);}
 float ao=1.-clamp(oc/12.*1.9*uOp.w,0.,.72),lm=dot(textureLod(tA,u,0.).rgb,vec3(.27,.6,.13))*uEx;gl_FragColor=vec4(vec3(mix(1.,ao,smoothstep(1600.,600.,D)*mix(1.,.15,smoothstep(.6,2.2,lm)))),1.);}`,
    { tA: F.tA, tZ: F.tZ, uIVP: F.uIVP, uNF: F.uNF, uRes: F.uRes, uCam: G.u.uCam, uOp: G.u.uOp, uFr: F.uFr, uEx: { value: 1 } },
  );
  aom.transparent = !0;
  aom.blending = THREE.CustomBlending;
  aom.blendSrc = THREE.ZeroFactor;
  aom.blendDst = THREE.SrcColorFactor;
  aom.blendSrcAlpha = THREE.ZeroFactor;
  aom.blendDstAlpha = THREE.OneFactor;
  aom.blendEquation = THREE.AddEquation;
  /* ---------- many pictures make one: every picture is taken a fraction of a pixel to the side, and what the last ones showed at the same place of the world is carried along.
     A window or a lamp smaller than a pixel then has its true share of it in every picture, instead of flashing up in one and missing in the next ---------- */
  const taa = pass(
    `uniform vec3 uCam;uniform sampler2D tB,tQ,tZ;uniform mat4 uIVP,uPV,uJp,uJi,uEp[2],uEi[2];uniform vec2 uEn;uniform vec2 uRes,uNF;uniform float uK,uEx,uOn,uHz,uSt;uniform vec4 uAct;
#define TZ(p) textureLod(tZ,p,0.).r
#define FAR .9999999
vec3 wpos(vec2 u,float z){vec4 c=uIVP*vec4(u*2.-1.,z*2.-1.,1.);return c.xyz/c.w+uCam;}
float lz(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
/* weighed as the eye will see it, so that one glaring point does not outshine all others */
vec3 tm(vec3 c){c=max(c,vec3(0.))*uEx;return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 im(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),2e-3)/uEx;}
/* a sharp look into the last picture: five taps for a cubic, nothing gets softer by being moved */
vec4 old(vec2 u){vec2 p=u*uRes,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w3=.5*f3-.5*f2,w2=1.-w0-w1-w3,w12=w1+w2,t0=(c-1.)/uRes,t3=(c+2.)/uRes,t12=(c+w2/w12)/uRes;
 vec4 r=textureLod(tQ,t12,0.)*w12.x*w12.y+textureLod(tQ,vec2(t0.x,t12.y),0.)*w0.x*w12.y+textureLod(tQ,vec2(t3.x,t12.y),0.)*w3.x*w12.y+textureLod(tQ,vec2(t12.x,t0.y),0.)*w12.x*w0.y+textureLod(tQ,vec2(t12.x,t3.y),0.)*w12.x*w3.y;
 float s=w12.x*w12.y+(w0.x+w3.x)*w12.y+w12.x*(w0.y+w3.y);return max(r/s,vec4(0.));}
void main(){vec2 e=1./uRes;vec3 c=tm(textureLod(tB,vUv,0.).rgb),m1=c,m2=c*c,mn=c,mx=c;float nb=0.;
 float z=TZ(vUv);vec2 o=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec2 d=vec2(float(x),float(y))*e;vec3 q=tm(textureLod(tB,vUv+d,0.).rgb);m1+=q;m2+=q*q;mn=min(mn,q);mx=max(mx,q);nb=max(nb,max(q.r,max(q.g,q.b)));if(x*y==0){float zz=TZ(vUv+d);if(zz<z){z=zz;o=d;}}}
 /* one lone dot far brighter than all eight round it is a lamp that only this picture happened to meet */{float t=max(c.r,max(c.g,c.b)),l=nb*2.6+.06;if(t>l&&lz(z)>250.)c*=l/t;}
 m1/=9.;m2=sqrt(max(m2/9.-m1*m1,vec3(0.)));
 float L=lz(z);if(uK<.5){c=mix(c,m1,uK*.12);gl_FragColor=vec4(min(c,vec3(.998)),z>=FAR?uNF.y:L);return;}vec2 uc=vUv+o;vec3 w=wpos(uc,min(z,.9999999));vec4 p=uPV*vec4(w,1.);vec2 h=vUv+(p.xy/p.w*.5+.5-uc);
 vec4 H=old(h);float want=p.w;bool jet=false;
 /* the aircraft and what is in it fly along: they were elsewhere in the world a moment ago */
 if(uOn>.5&&L<400.){vec3 l=(uJi*vec4(w,1.)).xyz;if(abs(l.x)<36.&&l.y>-7.&&l.y<16.&&abs(l.z)<42.){vec4 pj=uJp*vec4(l,1.);vec2 hj=vUv+(pj.xy/pj.w*.5+.5-uc);vec4 G2=old(hj);if(abs(G2.a-pj.w)/pj.w+dot(abs(G2.rgb-m1),vec3(.5))<abs(H.a-want)/want+dot(abs(H.rgb-m1),vec3(.5))){H=G2;h=hj;want=pj.w;jet=true;}}}
#define ESC(i,on) if(on>.5&&L<900.&&!jet){vec3 l=(uEi[i]*vec4(w,1.)).xyz;if(abs(l.x)<7.6&&abs(l.y-.8)<4.2&&abs(l.z)<11.5){vec4 pj=uEp[i]*vec4(l,1.);vec2 hj=vUv+(pj.xy/pj.w*.5+.5-uc);H=old(hj);h=hj;want=pj.w;jet=true;}}
 /* and so do the two fighters */
 ESC(0,uEn.x)
 ESC(1,uEn.y)
 vec3 hc=H.rgb;/* where things are breaking nothing is where it was */float ac=uAct.w>0.&&z<FAR?smoothstep(uAct.w,uAct.w*.8,length(w-uAct.xyz)):0.;
 /* did the very same thing stand at this spot a moment ago, at the distance it should have? If not, it moves by itself (a piece in the air, a falling storey, a car close by), or it is so fine that only every other picture meets it: a twig, a mast, a rail.
    Of the first only this picture should count, the second would then flash. So the past is not thrown away there but held tightly to what lies round it, and the new picture weighs more. Only what stood right in front is dropped at once */
 float ha=textureLod(tQ,(floor(h*uRes)+.5)/uRes,0.).a,df=abs(log(max(ha,.2)/max(want,.2))),lm=min(L<900.?.3:9.,ac>.02?mix(.3,.06,ac):9.),mis=z<FAR?smoothstep(lm,lm*1.6,df):0.;
 float ok=(want>0.?1.:0.)*step(0.,h.x)*step(0.,h.y)*step(h.x,1.)*step(h.y,1.)*step(.001,H.a);if(z<FAR&&(H.a<want*.72-2.||ha<want*.6-2.))ok=0.;
 if(z>=FAR&&(H.a<uNF.y*.5||(ac<=0.&&ha<uNF.y*.5)))ok=0.;
 /* it must lie within what is round here now; far off, where single lamps and leaves come and go, it is trusted more */
 float far=jet?0.:smoothstep(180.,700.,L)*(1.-.35*ac)*(1.-mis),g=mix(1.15,1.7,far)*(1.-.25*mis);vec3 a=max(m1-m2*g,mn-far*.02),b=min(m1+m2*g,mx+far*.02);vec3 k=clamp(hc,a,b);float mv=length((h-vUv)*uRes);hc=mix(k,hc,far*.62*smoothstep(-26.,-5.,-mv));
 float /* what moves across the picture is looked up anew each time and would get softer each time: there the newest one counts for more *//* and what stands still is the mean of the last twenty: its edges then stand still, too */al=mix(uHz*.42,max(uHz*1.5,.27),smoothstep(.5,8.,mv)*(1.-far*.2));al=mix(al,max(al,.3),mis);
 /* what rushes across the picture (a sprint, the camera thrown about by a blast) leaves no trail: there only this picture counts, and the eye sees no grain in it */al=mix(al,.86,smoothstep(20.,85.,mv)*(jet?0.:1.));
 /* the world has been stopped and nobody moves the camera: every picture adds to the last ones and nothing is thrown away. It gets sharper and sharper, and nothing trembles */
 if(uSt>0.&&uK>.5){vec4 q=textureLod(tQ,vUv,0.);if(q.a>0.){gl_FragColor=vec4(min(mix(q.rgb,c,uSt),vec3(.998)),z>=FAR?uNF.y:L);return;}}
 if(ok<.5||uK<.5){al=1.;/* nothing to go by yet: the neighbours lend a hand */c=mix(c,m1,uK*.12);}
 vec3 r=mix(hc,c,al);{/* the cubic may overshoot: never brighter than the brightest thing here */float t=max(max(mx.r,max(mx.g,mx.b)),max(c.r,max(c.g,c.b))),u2=max(r.r,max(r.g,r.b));if(u2>t)r*=t/max(u2,1e-4);}gl_FragColor=vec4(min(r,vec3(.998)),z>=FAR?uNF.y:L);}`,
    { tB: { value: null }, tQ: { value: null }, tZ: F.tZ, uCam: G.u.uCam, uIVP: F.uIVP, uPV: F.uPV, uJp: { value: M4() }, uJi: { value: M4() }, uEp: { value: [M4(), M4()] }, uEi: { value: [M4(), M4()] }, uEn: { value: new THREE.Vector2() }, uRes: F.uRes, uNF: F.uNF, uK: { value: 0 }, uEx: { value: 1 }, uOn: { value: 0 }, uHz: { value: 0.09 }, uSt: { value: 0 }, uAct: { value: V4() } },
  );
  Fx.taaM = taa;
  /* back into the picture, light as it was; what the picture keeps in its fourth channel stays */
  const tab = pass(
    `uniform sampler2D tQ;uniform float uEx,uShp,uNt;uniform vec2 uRes;void main(){vec3 c=textureLod(tQ,vUv,0.).rgb;
 /* what the sum has softened is given back: never beyond what lies round it, so nothing gets a rim */
 float sh=1.-smoothstep(.1,.42,uNt);vec3 k=c;
 if(sh!=0.&&uShp!=0.){vec2 e=1./uRes;vec3 a=textureLod(tQ,vUv+vec2(e.x,0.),0.).rgb,b=textureLod(tQ,vUv-vec2(e.x,0.),0.).rgb,d=textureLod(tQ,vUv+vec2(0.,e.y),0.).rgb,f=textureLod(tQ,vUv-vec2(0.,e.y),0.).rgb;
 vec3 mn=min(min(a,b),min(d,f)),mx=max(max(a,b),max(d,f));k=c+(c-(a+b+d+f)*.25)*.85*uShp*sh;vec3 pad=(mx-mn)*.12;k=clamp(k,min(mn,c)-pad,max(mx,c)+pad);}
 /* near white a small step in this scale is a huge one in light: there nothing may be added, or a fire turns into a flash that swallows the picture */
 float M0=max(c.r,max(c.g,c.b)),M1=max(k.r,max(k.g,k.b)),lm=min(M0+(1.-M0)*.12*(1.-M0),.995);if(M1>lm)k*=max(lm,1e-4)/M1;c=max(k,vec3(0.));
 gl_FragColor=vec4(c/max(1.-max(c.r,max(c.g,c.b)),2e-3)/uEx,1.);}`,
    { tQ: { value: null }, uEx: taa.uniforms.uEx, uRes: F.uRes, uNt: G.u.uNt, uShp: (G.u.uShp ??= { value: 0.5 }) },
  );
  tab.transparent = !0;
  tab.blending = THREE.CustomBlending;
  tab.blendSrc = THREE.OneFactor;
  tab.blendDst = THREE.ZeroFactor;
  tab.blendSrcAlpha = THREE.ZeroFactor;
  tab.blendDstAlpha = THREE.OneFactor;
  tab.blendEquation = THREE.AddEquation;
  Fx.taa = G.level > 0 && !/[?&]taa=0/.test(location.search);
  /* automatic exposure, all on the graphics card: one pixel remembers how far the eye has opened. It looks at the ground and the middle of the picture more than at the sky */
  const ae = pass(
    `uniform sampler2D t,tP;uniform float uEx,uK,uMx,uKey;void main(){float s=0.,w=0.;for(int j=uZ;j<9;j++)for(int i=uZ;i<12;i++){vec2 u=(vec2(float(i),float(j))+.5)/vec2(12.,9.);float l=dot(min(max(textureLod(t,u,0.).rgb,vec3(0.)),vec3(1e4)),vec3(.25,.62,.13))*uEx;float k=mix(1.,.16,smoothstep(.45,.8,u.y))*(1.-.45*abs(u.x-.5)*2.);s+=log(clamp(l,.004,3.))*k;w+=k;}float a=exp(s/w),m=clamp(pow(uKey/a,.72),.82,uMx),p=min(max(textureLod(tP,vec2(.5),0.).r,0.),30.);m=min(max(m,.05),20.);if(p<.04||p>22.||uK>=1.)p=m;gl_FragColor=vec4(min(max(mix(p,m,min(1.,uK*(m<p?1.8:1.))),.05),20.),a,0.,1.);}`,
    {
      t: { value: null },
      tP: { value: null },
      uEx: { value: 1 },
      uK: { value: 1 },
      uMx: { value: 5 },
      uKey: { value: 0.15 },
    },
  );
  let AE0, AE1;
  Fx.ae = () => AE0;
  const fxaa = pass(
    `uniform sampler2D t,tZ;uniform vec2 e,uNF;uniform float uShp,uNt;
#define TT(p) textureLod(t,p,0.).rgb
float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
float lz(vec2 p){float z=textureLod(tZ,p,0.).r;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
void main(){vec3 m=TT(vUv),o=m;vec4 d=vec4(lz(vUv+vec2(-1,-1)*e),lz(vUv+vec2(1,-1)*e),lz(vUv+vec2(-1,1)*e),lz(vUv+e));float mn=min(min(d.x,d.y),min(d.z,d.w)),mx=max(max(d.x,d.y),max(d.z,d.w));
 if(mx>mn*1.03){float a=l(TT(vUv+vec2(-1,-1)*e)),b=l(TT(vUv+vec2(1,-1)*e)),c=l(TT(vUv+vec2(-1,1)*e)),f=l(TT(vUv+e)),M=l(m);float mi=min(M,min(min(a,b),min(c,f))),ma=max(M,max(max(a,b),max(c,f)));vec2 q=vec2(-((a+b)-(c+f)),(a+c)-(b+f));float r=max((a+b+c+f)*.03125,.0078);float k=1./(min(abs(q.x),abs(q.y))+r);q=clamp(q*k,-6.,6.)*e;vec3 A=.5*(TT(vUv+q*(-.16667))+TT(vUv+q*.16667)),B=A*.5+.25*(TT(vUv-q*.5)+TT(vUv+q*.5));float x=l(B);o=x<mi||x>ma?A:B;
#ifdef MSA
 /* the card has already smoothed the edges: far off, where every pixel is an edge, more of it would only blur the town */

#ifdef SUMUP
 /* the pictures added up have done it; this is only for what moved too fast for that */o=mix(m,o,mix(.4,.0,smoothstep(120.,500.,mn)));
#else
 o=mix(m,o,mix(.55,mix(.14,.5,smoothstep(.1,.45,uNt)),smoothstep(150.,900.,mn)));
#endif
#endif
 }
#ifdef TK_DETAIL
 // Sharpen luminance, backing off at silhouettes and strong light/dark transitions.
 vec2 dx=vec2(e.x,0.),dy=vec2(0.,e.y);
 vec4 nearY=vec4(l(TT(vUv+dx)),l(TT(vUv-dx)),l(TT(vUv+dy)),l(TT(vUv-dy)));
 float y=l(o);
 float lo=min(y,min(min(nearY.x,nearY.y),min(nearY.z,nearY.w)));
 float hi=max(y,max(max(nearY.x,nearY.y),max(nearY.z,nearY.w)));
 float span=hi-lo;
 float gain=smoothstep(.005,.026,span)*(1.-smoothstep(.15,.52,span));
 gain*=${Fx.taa ? '0.' : 'uShp'}*(mx>mn*1.03?.1:.34)*(1.-smoothstep(.1,.42,uNt));
 float detail=(y-dot(nearY,vec4(.25)))*gain;
 // Bound overshoot at extrema and preserve the color ratio in dark pixels.
 float lift=clamp(detail,lo-y-.006,hi-y+.006);
 o*=1.+clamp(lift/max(y,.055),-.12,.12);
#else
 vec3 n=(TT(vUv+vec2(1,0)*e)+TT(vUv-vec2(1,0)*e)+TT(vUv+vec2(0,1)*e)+TT(vUv-vec2(0,1)*e))*.25;vec3 h=o-n;o+=h*.26/(1.+abs(h)*6.);
#endif
 gl_FragColor=vec4(o,1.);}`,
    { t: { value: null }, tZ: F.tZ, uNF: F.uNF, uNt: G.u.uNt, uShp: (G.u.uShp ??= { value: 0.4 }), e: { value: new THREE.Vector2() } },
    gradeOptions,
  );
  const over = pass(`uniform sampler2D t;void main(){gl_FragColor=textureLod(t,vUv,0.);}`, { t: { value: null } });
  over.transparent = !0;
  over.blending = THREE.CustomBlending;
  over.blendSrc = THREE.OneFactor;
  over.blendDst = THREE.OneMinusSrcAlphaFactor;
  over.blendSrcAlpha = THREE.ZeroFactor;
  over.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  over.blendEquation = THREE.AddEquation;

  /* ---------- particles ---------- */
  const PM = 4200,
    pp = {
      p: new Float32Array(PM * 4),
      c: new Float32Array(PM * 4),
      m: new Float32Array(PM * 4),
      v: new Float32Array(PM * 4),
    };
  const pg = new THREE.InstancedBufferGeometry();
  /* four by four fields: firelight, haze and the shadows of clouds are worked out at the corners and run evenly between them. A thousand great puffs one over the other did that for
     every pixel of every one of them: five milliseconds of the card's fourteen after a crash. The shadows of the houses stay as fine as they were */
  {
    const n = 4,
      P = [],
      I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push((i / n) * 2 - 1, (j / n) * 2 - 1, 0);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
      }
    pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    pg.setIndex(I);
  }
  const at = {};
  for (const k in pp) {
    at[k] = new THREE.InstancedBufferAttribute(pp[k], 4);
    at[k].setUsage(THREE.DynamicDrawUsage);
    pg.setAttribute('i' + k.toUpperCase(), at[k]);
  }
  let pm;
  const mkP = () => {
    pm = G.mat(
      G.vlit +
        `uniform float uHid;attribute vec4 iP,iC,iM,iV;varying vec4 vC;varying vec4 vM;varying vec2 vQ;varying vec3 vP;varying vec4 vS;varying vec4 vL;varying vec3 vT,vA,vD;varying float vH;flat varying float vN;
 void main(){vQ=position.xy;vC=iC;vM=iM;/* in the middle of a cloud of dust one sees more than a brown sheet: the puffs right in front of the eye are thin, from outside they are as thick as ever */if(iM.w<.5)vC.a*=mix(.22,1.,smoothstep(.75,2.6,length(iP.xyz-uCam)/max(iP.w,1.)));vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec2 q=position.xy;
  if(iM.w>1.5&&iM.w<2.5){vec3 d=iV.xyz;float l=length(d)+1e-4;d/=l;vec3 s=normalize(cross(d,iP.xyz-uCam));float w=max(iP.w,length(iP.xyz-uCam)*.0007);vP=iP.xyz+s*q.x*w+d*q.y*(w+l*iV.w);}
  else{float c=cos(iM.x),s=sin(iM.x);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);vP=iP.xyz+(r*q.x+u*q.y)*iP.w;}
  vL=vec4(1.,0.,0.,0.);vT=vec3(1.);vA=vec3(0.);vH=uHid*hidB(vP);vN=0.;
  vD=vec3(0.);if(iM.w<1.5){vL.x=cloudSh(vP);/* a flame smaller than the puff it stands in, or a searchlight: too fine for the corners, every pixel asks for itself */if(uSp.w>0.||uNb.w>0.)vN=1.;for(int i=0;i<4;i++)if(uL[i].w<iP.w*.4&&dot(uLc[i],vec3(1.))>0.){vec3 e=uL[i].xyz-iP.xyz;float m=iP.w*1.5;if(dot(e,e)<m*m)vN=1.;}/* the colour of all lamps together, and from where most of it comes: which side of the billow it falls on is for the pixel */if(vN<.5){float m=1e-6;for(int i=0;i<4;i++){vec3 d=uL[i].xyz-vP;float r=dot(d,d);vec3 k=uLc[i]*.3/(r+uL[i].w*uL[i].w);float g=dot(k,vec3(.27,.6,.13));vL.yzw+=k;vD+=d*inversesqrt(r+1.)*g;m+=g;}vD/=m;}vT=airT(uCam,vP);vA=aerial(vec3(0.),uCam,vP);}
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);vS=gl_Position;}`,
      `varying vec4 vL;varying vec3 vT,vA,vD;varying float vH;flat varying float vN;varying vec4 vC,vM,vS;varying vec2 vQ;varying vec3 vP;uniform sampler2D tZ,tC;uniform float uHid;uniform vec2 uNF;uniform float uFire;
 void main(){vec2 u=vS.xy/vS.w*.5+.5;float hid=mix(1.,textureLod(tC,u,0.).a,vH);float z=textureLod(tZ,u,0.).r;float l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));float r=length(vQ);float ty=vM.w;if(r>1.&&(ty<1.5||ty>2.5))discard;
  if(ty>1.5&&ty<2.5){/* a glowing crumb: a bright head, a tail that gets thin and red, and it cools as it flies */float y=vQ.y*.5+.5,wd=mix(.16,1.,y*y),a=smoothstep(wd,wd*.15,abs(vQ.x))*smoothstep(0.,.75,y)*smoothstep(1.,.9,y),ht=clamp(vC.a*(.35+.65*y),0.,1.);if(l<vS.w)discard;vec3 k=vC.rgb*mix(vec3(1.,.42,.12),vec3(1.,.92,.8),ht*ht);gl_FragColor=vec4(k*uFire*vC.a*a*(.35+.65*ht)*mix(1.,.62,uNt)*mix(1.,hid,.6),0.);return;}
  if(ty>3.5){float a=exp(-r*r*5.)-.0067;if(l<vS.w-6.)discard;gl_FragColor=vec4(vC.rgb*uFire*vC.a*max(a,0.),0.);return;}
  vec3 q=vec3(vQ*.32+vM.y*7.,vM.y*3.+vM.z*.22);float n=T3(q).r*.55+T3(q*2.7).g*.4+T3(q*6.1).g*.18;float d=smoothstep(0.,.45,(1.-r)*1.15+(n-.66)*1.45)*smoothstep(1.,.62,r+(T3(q*1.7+.4).g-.5)*.62);float a=vC.a*d*(length(dFdx(vP))<1.6*length(dFdx(vQ))?smoothstep(-.3,.05,l-vS.w):clamp((l-vS.w)/12.+.3,0.,1.))*hid;if(a<.003)discard;
  vec3 V=normalize(vP-uCam),rt=normalize(cross(V,vec3(0,1,0))),up=cross(rt,V),N=normalize(rt*vQ.x*.8+up*vQ.y*.8-V*sqrt(max(1.-r*r,0.))+vec3(0.,(n-.6)*1.1,0.));
  float sv=sunSh(vP,vec3(0.))*vL.x;vec3 c=vC.rgb*(uSunC*sv*(.1+.19*max(dot(N,uSun)*.5+.5,0.)+.25*pow(max(dot(V,uSun),0.),6.)*(1.-a*.6))+(uAmb*(.13+.1*N.y)+uSide*.15)+(vN>.5?dynL(vP,N)*.3:vL.yzw*(.25+.75*max(dot(N,vD),0.)))+uNt*uNt*vec3(.021,.0155,.0105));
  if(ty>.5&&ty<1.5){float h=clamp((1.-vM.z*1.35)*(.25+.75*smoothstep(.42,.8,T3(q*3.3-.2).r*.6+n*.45))+(n-.6)*2.1-r*.45,0.,1.3);c+=mix(vec3(1.,.11,.01),vec3(1.,.62,.22),smoothstep(.3,1.,h))*pow(h,2.8)*uFire*1.8;}
  c*=mix(.5,1.35,smoothstep(.45,.9,n))*(.72+.4*smoothstep(-.8,.8,N.y));/* aerial(), with the two halves of it from the corners */{float f=1.-vT.g;c=mix(c,vec3(dot(c,vec3(.27,.6,.13))),.45*f*f);c=c*vT+vA;}gl_FragColor=vec4(c*a,a);}`,
      { tr: !0, dw: !1, u: { tZ: F.tZ, tC: F.tC, uHid: (Fx.uHid = { value: 0 }), uNF: F.uNF, uFire: F.uFire } },
    );
    pm.depthTest = !1;
    pm.blending = THREE.CustomBlending;
    pm.blendSrc = THREE.OneFactor;
    pm.blendDst = THREE.OneMinusSrcAlphaFactor;
    pm.blendSrcAlpha = THREE.ZeroFactor;
    pm.blendDstAlpha = THREE.OneFactor;
    pm.blendEquation = THREE.AddEquation;
    pm.side = THREE.DoubleSide;
    const m = new THREE.Mesh(pg, pm);
    m.frustumCulled = !1;
    Fx.pScene = new THREE.Scene();
    Fx.pScene.add(m);
  };
  Fx.parts = [];
  /* type 0 smoke 1 fire 2 spark 4 glow; s size, gs growth, life, drag, buoy */
  Fx.emit = (o) => {
    if (o.du) o = { ...o, a: o.a * (0.8 + 0.35 * G.smkI) };
    else if (!o.type && !(o.c && o.c[0] > 0.7)) {
      const k = G.smk;
      if (k < 1) {
        if (Math.random() > k * 1.7 + 0.02) return;
        o = {
          ...o,
          a: (o.a ?? 0.6) * (0.4 + 0.6 * k),
          s: (o.s || 3) * (0.55 + 0.45 * k),
          gs: (o.gs || 0) * (0.5 + 0.5 * k),
          life: (o.life || 3) * (0.35 + 0.65 * k),
        };
      }
    }
    if (Fx.parts.length >= PM - 8) {
      Fx.parts.splice(0, 60);
    }
    Fx.parts.push({
      x: o.p.x,
      y: o.p.y,
      z: o.p.z,
      vx: o.v?.x || 0,
      vy: o.v?.y || 0,
      vz: o.v?.z || 0,
      s: o.s || 3,
      gs: o.gs || 0,
      t: 0,
      l: o.life || 3,
      k: o.type || 0,
      c: o.c || [0.2, 0.2, 0.2],
      a: o.a ?? 0.6,
      d: o.drag ?? 0.5,
      b: o.buoy || 0,
      r: Math.random() * 6.28,
      w: (Math.random() - 0.5) * 0.5,
      q: Math.random(),
      g: !!o.bounce,
      st: o.streak || 0.03,
      du: o.du,
      fl: undefined,
    });
  };
  Fx.stepParts = (dt) => {
    const L = Fx.parts;
    let n = 0;
    const wx = -3 + (Fx.wx || 0),
      wz = -2 + (Fx.wz || 0);
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.l) continue;
      const f = Math.exp(-p.d * dt);
      if (p.k !== 2) {
        p.vx = wx + (p.vx - wx) * f;
        p.vz = wz + (p.vz - wz) * f;
        p.vy = p.vy * f + p.b * dt;
      } else {
        p.vx *= f;
        p.vz *= f;
        p.vy = p.vy * f - 9.8 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < GY + 0.2 && (p.k === 2 || p.g)) {
        p.y = GY + 0.2;
        p.vy = Math.abs(p.vy) * 0.35;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      if (p.du && p.b >= 0 && p.vy < 0) {
        /* collapse dust (rain spray has buoy -3) reaching the street:
           floor follows the ground under the dust; only falling dust is
           clamped, by at most one frame of penetration */
        p.fl = Math.max(City.ground(p.x, p.z), 0) + Math.min(p.s * 0.35, 4);
        if (p.y < p.fl) {
          /* it does not jump up to its height, it is lifted there */
          p.y += (p.fl - p.y) * Math.min(1, dt * 5);
          /* sideways, away from where it came from. The wind is not a direction of its own: all of it ran off downwind */
          const ux = p.vx - wx,
            uz = p.vz - wz,
            sp = Math.hypot(ux, uz),
            push = -p.vy * 0.55;
          if (sp > 1.5) {
            p.vx += (ux / sp) * push;
            p.vz += (uz / sp) * push;
          } else {
            p.vx += Math.cos(p.r) * push;
            p.vz += Math.sin(p.r) * push;
          }
          p.vy = 0;
          p.d = Math.max(0.3, p.d * 0.45);
        }
      }
      p.s += (p.gs * dt) / (1 + p.t * 0.35);
      p.r += p.w * dt;
      L[n++] = p;
    }
    L.length = n;
  };
  Fx.fillParts = (cam) => {
    const L = Fx.parts;
    for (const p of L) p.o = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2;
    L.sort((a, b) => b.o - a.o);
    for (let i = 0; i < L.length; i++) {
      const p = L[i],
        k = p.t / p.l,
        o = i * 4;
      const a =
        p.k === 2 || p.k === 4
          ? p.a * (1 - k)
          : p.a * Math.min(1, p.t * (p.k === 1 ? 14 : 4)) * (1 - k) * (1 - k * 0.4);
      pp.p[o] = p.x;
      pp.p[o + 1] = p.y;
      pp.p[o + 2] = p.z;
      pp.p[o + 3] = p.s;
      pp.c[o] = p.c[0];
      pp.c[o + 1] = p.c[1];
      pp.c[o + 2] = p.c[2];
      pp.c[o + 3] = a;
      pp.m[o] = p.r;
      pp.m[o + 1] = p.q;
      pp.m[o + 2] = k;
      pp.m[o + 3] = p.k;
      pp.v[o] = p.vx;
      pp.v[o + 1] = p.vy;
      pp.v[o + 2] = p.vz;
      pp.v[o + 3] = p.st;
    }
    pg.instanceCount = L.length;
    for (const k in at) {
      at[k]._updateRange.count = L.length * 4;
      at[k].needsUpdate = !0;
    }
  };

  /* ---------- flames: small volumes of fire that hang on an engine, a wreck, a car, a burning floor ---------- */
  const FM = G.level > 1 ? 80 : G.level ? 48 : 20,
    fa = { p: new Float32Array(FM * 4), q: new Float32Array(FM * 4), s: new Float32Array(FM * 4) },
    fgm = new THREE.InstancedBufferGeometry(),
    fat = {};
  fgm.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1],
      3,
    ),
  );
  fgm.setIndex([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3,
  ]);
  for (const k in fa) {
    fat[k] = new THREE.InstancedBufferAttribute(fa[k], 4);
    fat[k].setUsage(THREE.DynamicDrawUsage);
    fgm.setAttribute('f' + k.toUpperCase(), fat[k]);
  }
  /* fP: base, radius. fQ: turns +z into the way the flame leans. fS: length, strength, seed, how fast the pattern runs */
  const mkF = () => {
    const m = G.mat(
      `attribute vec4 fP,fQ,fS;flat varying vec4 vA,vB,vD;varying vec3 vW;varying vec4 vS;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 void main(){vA=fP;vB=fQ;vD=fS;vec3 p=vec3(position.xy*fP.w*1.8,mix(-fP.w*1.1,fS.x*1.15,position.z));vW=fP.xyz+rq(p,fQ);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);vS=gl_Position;}`,
      `flat varying vec4 vA,vB,vD;varying vec3 vW;varying vec4 vS;uniform sampler2D tZ,tC;uniform vec2 uNF;uniform float uHid,uFire;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 void main(){vec2 u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));vec3 d=vW-uCam;float D=length(d);d/=D;vec4 iq=vec4(-vB.xyz,vB.w);vec3 ro=rq(uCam-vA.xyz,iq),rd=rq(d,iq);float R=vA.w,L=vD.x,F=vD.y,sd=vD.z;
  vec3 a=(vec3(-1.8*R,-1.8*R,-1.1*R)-ro)/rd,b=(vec3(1.8*R,1.8*R,1.15*L)-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,l*D/vS.w));if(t1<=t0)discard;
  float dt=(t1-t0)/float(FS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(uT*60.)*5.588,vec2(.06711056,.00583715)))),al=0.,sm=smoothstep(2.3,.6,R);vec3 c=vec3(0.);
  for(int i=uZ;i<FS;i++){vec3 p=ro+rd*(t0+(float(i)+j)*dt);float s=clamp(p.z/L,0.,1.2),ru=uT*vD.w;
   vec4 n=T3(vec3(p.xy/R*.1+sd*3.7,p.z/R*.052-ru+sd));p.xy+=(vec2(n.b,n.r)-vec2(.57,.55))*R*(.12+2.5*s);
   float e=1.-length(p.xy)/(R*mix(mix(1.12,.98,sm),mix(.8,.5,sm),s));vec4 m=T3(vec3(p.xy/R*.21+sd*5.1,p.z/R*.085-ru*1.7)),k=T3(vec3(p.xy/R*.55-sd,p.z/R*.21-ru*3.1));
   vec4 k2=T3(vec3(p.xy/R*.86+sd*2.3,p.z/R*.3-ru*4.3));
   /* tongues: broad folds, torn by finer ones, the finest only at the rim. What is thin and far up is soot, not light */
   float q=e*1.2+.06+(m.b-.47)*mix(3.05,2.05,sm)+(k.g-.48)*mix(2.15,1.75,sm)+(k2.g-.48)*1.-s*s*.92-s*.1+.12*F+mix(.3,.2,sm)*smoothstep(.34,.0,s)-smoothstep(0.,R,-p.z)*1.7,f=smoothstep(.03,.36,q);if(f<=0.)continue;
   float T=clamp((q-.07)*1.12*(1.24-s*.86),0.,1.3),w=dt/R*smoothstep(.15,1.4,(t0+(float(i)+j)*dt)/R);/* the eye in the middle of a great flame: what burns right before it is let through. Smoke is drawn after the flames; it hid their glow everywhere but on what stood near, and that looked like cut out of orange paper */vec3 g=mix(vec3(.5,.03,.002),vec3(1.,.17,.014),smoothstep(.08,.46,T));g=mix(g,vec3(1.,.36,.06),smoothstep(.45,.86,T));g=mix(g,vec3(1.,.62,.24),smoothstep(.9,1.25,T));
   c+=(1.-al)*g*T*T*(.3+1.5*T)*w*1.3;al+=(1.-al)*(1.-exp(-f*w*(.5+1.1*smoothstep(.45,.05,T))));}
  c*=1.35/(1.+dot(c,vec3(.45,.6,.3))*.8);float h=mix(1.,textureLod(tC,u,0.).a,uHid*hidB(vW));gl_FragColor=vec4(c*uFire*(.2+.24*F)*mix(1.,.6,uNt)*h,al*.7*h);}`,
      {
        tr: !0,
        dw: !1,
        side: THREE.BackSide,
        d: { FS: G.level > 1 ? 30 : G.level ? 22 : 12 },
        u: { tZ: F.tZ, tC: F.tC, uHid: Fx.uHid, uNF: F.uNF, uFire: F.uFire },
      },
    );
    m.depthTest = !1;
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    const q = new THREE.Mesh(fgm, m);
    q.frustumCulled = !1;
    q.renderOrder = -1;
    /* flames are soft: they are drawn before the pictures are added up, which takes the grain out of them */
    Fx.fScene = new THREE.Scene();
    Fx.fScene.add(q);
    Fx.flM = m;
  };
  /* shreds of cloud that rush past while one flies through it: they stand still in the air, the aircraft does not */
  const mkS = () => {
    const n = G.level > 1 ? 150 : G.level ? 90 : 36,
      g = new THREE.InstancedBufferGeometry(),
      a = new Float32Array(n * 4),
      r = RNG(515);
    for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    const m = G.mat(
      `uniform highp sampler3D tN3;uniform float uCov;
#define T3(p) textureLod(tN3,p,0.)
attribute vec4 aP;uniform vec3 uSv;varying vec2 vU;varying float vA,vR;varying vec4 vS;
float cq(vec3 p){float h=(p.y-1350.)/1400.;if(h<=0.||h>=1.)return 0.;vec3 q=p+vec3(uT*6.,0.,0.);float c=T3(vec3(q.xz/22000.,.37)).b;q.x+=h*h*310.;float b=T3(vec3(q.x,q.y*1.25,q.z)/4200.).r;float pr=smoothstep(.0,.085,h)*(1.-smoothstep(.2+.48*c,1.,h));return clamp(((b*.8+c*.5)*mix(.86,1.,pr)-(1.17-uCov)-(1.-pr)*.36)*3.4,0.,1.);}
void main(){vec3 bx=vec3(330.,150.,330.),p=mod(aP.xyz*bx-uCam,bx)-.5*bx+uCam;vec3 e=p-uCam;float D=length(e),d=cq(p);vR=aP.w;vU=position.xy;vA=smoothstep(.0,.5,d)*smoothstep(165.,95.,D)*smoothstep(7.,34.,D)*(.35+.65*fract(aP.w*7.7));
 /* drawn out along the way they are passed */
 vec3 v=uSv,z=e/max(D,1.);float sp=length(v);vec3 u=sp>5.?v-z*dot(v,z):vec3(0.,1.,0.);float l=length(u);u=l>.01?u/l:vec3(0.,1.,0.);vec3 s=normalize(cross(u,z));float R=9.+20.*aP.w;
 vec3 q=p+s*position.x*R*.62+u*position.y*R*(1.+clamp(l*.012,0.,1.7));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);vS=gl_Position;if(vA<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
      `varying vec2 vU;varying float vA,vR;varying vec4 vS;uniform sampler2D tZ;uniform vec2 uNF;
void main(){vec2 u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));float r=length(vU);if(r>=1.)discard;float n=T3(vec3(vU*.19+vR*7.,vR*3.)).r*.62+T3(vec3(vU*.55+vR*3.,vR*5.)).g*.42;float a=smoothstep(1.,.15,r)*smoothstep(.36,.78,n)*vA*clamp((l-vS.w)*.12,0.,1.)*.42;
 vec3 c=uSunC*(uWet>.5?.02:.17)+uAmb*.3+uSide*.12+uNt*uNt*vec3(.0145,.0096,.0058)*.5+vec3(.6,.72,1.)*uBolt.z*.25;gl_FragColor=vec4(c*a,a);}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide, u: { tZ: F.tZ, uNF: F.uNF, uSv: { value: V3() } } },
    );
    m.depthTest = !1;
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.ZeroFactor;
    m.blendDstAlpha = THREE.OneFactor;
    m.blendEquation = THREE.AddEquation;
    const q = new THREE.Mesh(g, m);
    q.frustumCulled = !1;
    q.renderOrder = 4;
    Fx.pScene.add(q);
    Fx.scud = q;
    (Fx.extra ??= []).push(m);
  };
  /* every frame the things that burn say where their flames are */
  Fx.flSrc = [];
  const FL = [],
    LT = new Map();
  let filling = 0,
    lateUsed = 0,
    lateT = 0;
  Fx.flame = (x, y, z, qx, qy, qz, qw, r, l, f, sd, rt) => {
    if (!(f > 0.01)) return;
    const q = [x, y, z, qx, qy, qz, qw, r, l, f, sd - Math.floor(sd), rt, 0];
    if (filling) return void FL.push(q);
    /* asked for in a step, between two pictures: kept for the next one. (Before 24.45 these were thrown away unseen: a fighter that was "on fire" had no fire.)
       The same flame asked for again in a later step of the same picture replaces the first */
    if (lateUsed) LT.clear(), (lateUsed = 0);
    LT.set(q[10].toFixed(3), q);
    lateT = G.t;
  };
  /* a flame that rises, leaning with the wind and away from its own movement */
  Fx.fire = (x, y, z, r, l, f, sd, vx = 0, vy = 0, vz = 0) => {
    let dx = -1.2 - vx,
      dy = 6.5 - vy * 0.7,
      dz = -0.8 - vz;
    const q = Math.hypot(dx, dy, dz) || 1,
      sp = Math.min(60, q);
    dx /= q;
    dy /= q;
    dz /= q;
    let a = -dy,
      b = dx,
      w = 1 + dz;
    if (w < 0.01) {
      a = 1;
      b = 0;
      w = 0;
    }
    const n = Math.hypot(a, b, w),
      /* on something that falls or flies the wind pulls the flame out thin and long */
      wd = clamp((q - 9) / 38, 0, 1);
    r *= 1 - 0.5 * wd;
    f *= 1 - 0.3 * wd;
    Fx.flame(x, y, z, a / n, b / n, 0, w / n, r, l * (1 + 1.5 * wd), f, sd, (sp / r) * 0.052);
  };
  const fillF = (cam) => {
    FL.length = 0;
    filling = 1;
    for (const f of Fx.flSrc) f();
    filling = 0;
    if (Math.abs(G.t - lateT) > 0.15) LT.clear();
    for (const q of LT.values()) FL.push(q);
    lateUsed = 1;
    for (const q of FL) q[12] = (q[0] - cam.x) ** 2 + (q[1] - cam.y) ** 2 + (q[2] - cam.z) ** 2;
    if (FL.length > FM) {
      FL.sort((a, b) => a[12] / (a[7] * a[8]) - b[12] / (b[7] * b[8]));
      FL.length = FM;
    }
    FL.sort((a, b) => b[12] - a[12]);
    let i = 0;
    for (const q of FL) {
      const o = i++ * 4;
      fa.p.set([q[0], q[1], q[2], q[7]], o);
      fa.q.set([q[3], q[4], q[5], q[6]], o);
      fa.s.set([q[8], q[9], q[10], q[11]], o);
    }
    fgm.instanceCount = FL.length;
    for (const k in fat) {
      fat[k]._updateRange.count = Math.max(4, FL.length * 4);
      fat[k].needsUpdate = !0;
    }
    return FL.length;
  };
  Fx.flN = () => FL.length;

  /* ---------- frame ---------- */
  let A,
    B,
    C,
    H0,
    H1,
    E,
    D,
    Q0,
    Q1,
    BL = [],
    cM,
    bM,
    wM,
    rM,
    fr = 0;
  Fx.size = (w, h, dpr) => {
    for (const t of [A, B, C, H0, H1, E, D, Q0, Q1, ...BL])
      if (t) {
        t.depthTexture?.dispose();
        t.dispose();
      }
    const W = Math.max(2, Math.round(w * dpr)),
      H = Math.max(2, Math.round(h * dpr));
    Fx.W = W;
    Fx.H = H;
    R.setPixelRatio(1);
    R.setSize(W, H, !1);
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    A = rt(W, H, { samples: G.q.msaa, depthBuffer: !0, depthTexture: dt });
    B = rt(W, H);
    const cw = W * G.q.cloud,
      ch = H * G.q.cloud;
    C = rt(cw, ch);
    H0 = rt(cw, ch);
    H1 = rt(cw, ch);
    E = rt(W, H, { type: THREE.UnsignedByteType });
    /* only the cockpit needs it: made when somebody sits down there */
    D = null;
    Q0 = Fx.taa ? rt(W, H) : null;
    Q1 = Fx.taa ? rt(W, H) : null;
    BL = [];
    let a = W,
      b = H;
    for (let i = 0; i < G.q.bl && a > 8 && b > 8; i++) {
      a >>= 1;
      b >>= 1;
      BL.push(rt(a, b));
    }
    F.tA.value = A.texture;
    F.tZ.value = dt;
    F.tW.value = Fx.tW;
    F.uRes.value.set(W, H);
    cM ??= cloudM();
    bM ??= ballM();
    rM ??= resolveM();
    wM ??= compM();
    if (!pm) {
      mkP();
      mkF();
      mkS();
    }
    first = !0;
  };
  /* the backdrop drawn into the scene buffer */
  Fx.addBg = (scene) => {
    const m = G.mat(
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}',
      `varying vec2 vUv;uniform mat4 uIVP;${BGA}void main(){vec4 c=uIVP*vec4(vUv*2.-1.,.99,1.);gl_FragColor=vec4(bgA(normalize(c.xyz/c.w),uCam),0.);}`,
      { u: { uIVP: F.uIVP } },
    );
    m.depthTest = !1;
    m.depthWrite = !1;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    q.frustumCulled = !1;
    q.renderOrder = -1e7;
    scene.add(q);
  };
  /* build every GPU program up front. Nothing is drawn with a program until the driver reports it finished: a blocked draw is what makes Windows restart the graphics process */
  /* which programs, on which card */
  Fx.sign = () => {
    let h = 5381;
    const gl = R.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info'),
      t = (e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '') + navigator.userAgent + G.level + [...new Set(R.info.programs.map((p) => p.name + p.cacheKey.length))].sort().join();
    for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0;
    return (document.querySelector('#new b')?.textContent || '') + h.toString(36);
  };
  Fx.warm = async (sets, say) => {
    const s = new THREE.Scene();
    for (const m of [...passes, ...(Fx.extra || []), pm, Fx.flM]) {
      const q = new THREE.Mesh(
        m.isPt
          ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3))
          : qm.geometry,
        m,
      );
      q.frustumCulled = !1;
      s.add(q);
    }
    const all = [[s, cam0], ...sets],
      P = R.info.programs,
      wait = (t) => new Promise((r) => setTimeout(r, t));
    for (const [a, b] of all) {
      R.compile(a, b);
      await wait(0);
    }
    const t0 = performance.now();
    let left = 1,
      n = P.length;
    while (left) {
      left = 0;
      for (const p of P) if (p.isReady && !p.isReady()) left++;
      n = P.length;
      say(1 - left / n, (performance.now() - t0) / 1e3);
      if (left) await wait(60);
    }
    /* one small draw each. The next one starts when the card is through with this one:
       many new programs at once keep it busy for so long that Windows takes it for dead, and that is what must never happen when a house is hit */
    const T = rt(8, 8, { depthBuffer: !0 }),
      gl = R.getContext(),
      ch = new MessageChannel(),
      turn = () =>
        new Promise((r) => {
          ch.port1.onmessage = r;
          ch.port2.postMessage(0);
        }),
      frame = async () => {
        const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const t = performance.now();
        for (let i = 0; performance.now() - t < 20000; i++) {
          if (i < 8) await turn();
          else await wait(3);
          /* it is dead: stay here, so that the recorder names the right one */
          if (gl.isContextLost()) await new Promise(() => {});
          if (!f || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break;
        }
        gl.deleteSync(f);
      };
    R.setRenderTarget(T);
    for (const q of s.children) {
      Fx.box.at = '开场第一轮 ' + s.children.indexOf(q) + ' ' + idOf(q.material, '') + ' ' + (q.material.fragmentShader || '').length;
      run(q.material, T);
      await frame();
    }
    /* the driver finishes a program for good when it is first used, once for every way its corners are stored. So everything there is gets drawn here,
       what is still hidden too: the first look into the cabin or the first broken wing must not cost a third of a second */
    const how = (o) => {
      const A = o.geometry.attributes;
      let s = o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : '';
      for (const k in A) s += k + (A[k].data || A[k]).array?.constructor.name + A[k].itemSize + (A[k].normalized ? 'n' : '');
      return s;
    };
    /* the last time all of them went through on this card, with these very programs: now six at a time are handed to it, and the recorder writes once for each six */
    const sg = Fx.sign(),
      sure = G.load('tk-warm', '') === sg;
    Fx.sure = sure;
    G.save('tk-warm', '');
    let six = 0,
      ms = 0;
    for (const [sc, cam] of sets) {
      const L = [],
        P = [],
        M = new Map();
      sc.traverse((o) => {
        if (o.isMesh || o.isPoints || o.isLine) {
          L.push(o, o.visible);
          if ((o.geometry.index || o.geometry.attributes.position)?.count)
            for (const m of [...[].concat(o.material), o.customDepthMaterial]) {
              if (!m) continue;
              /* the same program with corners stored the same way: once is enough */
              const h = '~' + how(o),
                k = (R.properties.get(m).currentProgram?.id ?? m.uuid) + '|' + m.side + h;
              if (!M.has(k)) M.set(k, [o, m, h]);
            }
          o.visible = !1;
        } else if (!o.isLight) P.push(o, o.visible);
      });
      /* one thing is drawn at a time, so only the groups above it need to be looked through, not the whole town each time. The groups with lamps in them stay:
         without a lamp the same material would be another program */
      const lit = new Set();
      sc.traverse((o) => {
        if (o.isLight) for (let p = o.parent; p; p = p.parent) lit.add(p);
      });
      for (let i = 0; i < P.length; i += 2) P[i].visible = P[i] === sc || lit.has(P[i]);
      sc.updateMatrixWorld();
      const au = sc.matrixWorldAutoUpdate;
      sc.matrixWorldAutoUpdate = !1;
      Fx.list = (Fx.list || []).concat([...M].map(([k, [o, m]]) => [o, m, idOf(m, k)]));
      let n = 0;
      for (const [key, [o, m, hw]] of M) {
        n++;
        /* what killed the graphics process last time is not touched again */
        const id = idOf(m, hw);
        if (BAD.has(id)) {
          SKIP.add(m);
          continue;
        }
        /* what is hidden and very large would fill the memory for nothing */
        if (!L[L.indexOf(o) + 1] && bytes(o.geometry) > 6e6) continue;
        Fx.box.id = id;
        const t1 = performance.now();
        if (!sure || !six) G.save('tk-try2', id);
        const gp = Array.isArray(o.material) ? o.geometry.groups.find((q) => o.material[q.materialIndex] === m) : null,
          ds = o.geometry.drawRange.start,
          dc = o.geometry.drawRange.count;
        const fc = o.frustumCulled,
          c = o.count,
          om = o.material,
          g = o.geometry,
          ic = g.instanceCount;
        const up = [];
        for (let p = o.parent; p; p = p.parent)
          if (!p.visible && !(p.isMesh || p.isPoints || p.isLine)) {
            up.push(p);
            p.visible = !0;
          }
        o.visible = !0;
        o.frustumCulled = !1;
        /* one triangle is enough */
        g.setDrawRange(gp ? gp.start : ds, o.isPoints ? 1 : 3);
        if (m === o.customDepthMaterial) o.material = m;
        if (c === 0) o.count = 1;
        /* a crowd with no places yet: three.js would measure how large it is from a matrix that isn't there. One matrix that ever held "nothing"
           makes the browser keep the numbers of all matrices the slow way, new memory for each one written. What it came to is given instead */
        if (o.isInstancedMesh && o.boundingSphere === null && o.instanceMatrix.array.length < 16)
          o.boundingSphere = new THREE.Sphere(new THREE.Vector3(NaN, NaN, NaN), NaN);
        if (ic === 0) g.instanceCount = 1;
        Fx.box.at = '开场第二轮 ' + n + '/' + M.size + ' ' + id + ' ' + (bytes(g) / 1e6).toFixed(1) + 'MB ' + (m.name || m.type) + ' ' + ((g.index || g.attributes.position).count / 1e3).toFixed(0) + 'k×' + (o.count ?? ic ?? 1);
        if (!sure || !six) Fx.pen?.(Fx.box.at, 2);
        R.setRenderTarget(T);
        try {
          R.render(sc, cam);
        } catch (e) {
          Dg.ev?.('warm ' + e.message);
        }
        for (const p of up) p.visible = !1;
        o.visible = !1;
        o.frustumCulled = fc;
        g.setDrawRange(ds, dc);
        o.material = om;
        if (c === 0) o.count = 0;
        if (ic === 0) g.instanceCount = 0;
        ms += performance.now() - t1;
        if (sure && ++six < 6 && ms < 12 && n < M.size) continue;
        six = ms = 0;
        await frame();
        say(1 + n / M.size, 9);
      }
      for (let i = 0; i < L.length; i += 2) {
        L[i].visible = L[i + 1];
        for (const m of [].concat(L[i].material)) know(L[i], L[i].geometry, m, sc);
        if (L[i].customDepthMaterial) know(L[i], L[i].geometry, L[i].customDepthMaterial, sc);
      }
      for (let i = 0; i < P.length; i += 2) P[i].visible = P[i + 1];
      sc.matrixWorldAutoUpdate = au;
    }
    R.setRenderTarget(null);
    T.dispose();
    Fx.box.id = '';
    G.save('tk-try2', '');
    G.save('tk-warm', sg);
    Fx.box.at = '开场做完';
    learn = 0;
  };
  /* sends shapes to the graphics card before they are first needed. One triangle of each is drawn outside a tiny picture: three.js sends the whole shape for that */
  Fx.send = async (roots, want) => {
    const L = [],
      seen = new Set(),
      T = rt(8, 8, {}),
      s = new THREE.Scene(),
      c = new THREE.Camera(),
      m = new THREE.ShaderMaterial({
        vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}',
        fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
      });
    for (const r of roots)
      r?.traverse((o) => {
        const g = o.geometry;
        if (g?.attributes.position && !seen.has(g) && (!want || want(o, bytes(g)))) {
          seen.add(g);
          L.push(g);
        }
      });
    try {
      while (L.length) {
        /* a few at a time, so that the card is never handed everything at once */
        const D = [],
          was = R.getRenderTarget();
        try {
          for (let b = 0; L.length && b < 1.2e7; ) {
            const g = L.pop(),
              q = new THREE.Mesh(g, m);
            q.frustumCulled = !1;
            D.push([g, g.drawRange.start, g.drawRange.count]);
            g.setDrawRange(0, 3);
            s.add(q);
            b += bytes(g);
          }
          R.setRenderTarget(T);
          R.render(s, c);
        } finally {
          /* whatever happens: every shape is drawn whole again, and to where it was drawn before */
          R.setRenderTarget(was);
          for (const [g, a, n] of D) g.setDrawRange(a, n);
          s.clear();
        }
        await new Promise((r) => setTimeout(r, 0));
      }
    } finally {
      m.dispose();
      T.dispose();
    }
    return seen.size;
  };
  /* A program that is built in the middle of the game stops everything until the driver is through with it, and Windows ends a graphics process that
     stops for too long. So a thing that needs a new one is left out of the picture until the driver reports it finished: it comes a moment later, and nothing stops */
  const KN = new WeakMap(),
    ASK = [],
    NONE = [],
    empty = new THREE.Scene();
  let learn = 1;
  const SKIP = new Set(),
    BAD = new Set((G.load('tk-bad2', '') || '').split(',').filter(Boolean)),
    idOf = (m, how) => {
      let h = 5381;
      const t = (m.vertexShader || m.type) + (m.fragmentShader || m.customProgramCacheKey?.()) + JSON.stringify(m.defines || {}) + how + m.side + m.transparent;
      for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0;
      return h.toString(36);
    };
  Fx.bad = () => [...BAD];
  {
    /* the whole page died while it was busy with this one */
    const t = G.load('tk-try2', '');
    /* once is no proof: the window was closed while it loaded, or a new version came. The same one twice running is */
    if (!G.load('tk-b33', '')) {
      G.save('tk-b33', '1');
      BAD.clear();
      G.save('tk-bad2', '');
    }
    const t1 = G.load('tk-try1', '');
    G.save('tk-try1', t);
    if (t) {
      if (t === t1) BAD.add(t);
      G.save('tk-bad2', [...BAD].slice(-12).join(','));
      G.save('tk-try2', '');
    }
  }
  const bytes = (g) => {
    let n = g.index?.array?.byteLength || 0;
    for (const k in g.attributes) n += (g.attributes[k].data || g.attributes[k]).array?.byteLength || 0;
    return n;
  };
  Fx.late = [];
  const kind = (o, g, m, s) =>
      (o.isInstancedMesh ? (o.instanceColor ? 3 : 1) : 0) |
      (o.isSkinnedMesh ? 4 : 0) |
      (g.attributes.color?.itemSize === 4 ? 8 : 0) |
      (g.attributes.tangent ? 16 : 0) |
      (g.morphAttributes.position ? 32 : 0) |
      (s && s.isScene ? 64 : 0) |
      ((m.version & 0xffff) << 7),
    know = (o, g, m, s) => {
      let M = KN.get(m);
      if (!M) KN.set(m, (M = new Map()));
      M.set(kind(o, g, m, s), 2);
    },
    known = (o, g, m, s) => {
      let M = KN.get(m);
      if (!M) KN.set(m, (M = new Map()));
      const k = kind(o, g, m, s),
        v = M.get(k);
      if (v === 2) return !0;
      if (v === undefined) {
        M.set(k, 1);
        ASK.push([o, m, s, M, k]);
        return !1;
      }
      if (v !== 1 && v.isReady()) {
        M.set(k, 2);
        return !0;
      }
      return !1;
    };
  Fx.arm = () => {
    const raw = R.renderBufferDirect;
    R.renderBufferDirect = (c, s, g, m, o, gr) => {
      if (SKIP.size && SKIP.has(m)) return;
      if (TQ.deep) deep(m);
      if (learn) know(o, g, m, s);
      else if (o._km !== m || o._kv !== m.version || o._kc !== o.instanceColor) {
        if (!known(o, g, m, s)) return;
        o._km = m;
        o._kv = m.version;
        o._kc = o.instanceColor;
      }
      /* pools with nothing in them today: once such a one has gone the whole way, so that its program is there, it needs none of the numbers and switches that come before a drawing of nothing */
      if (!learn && (o.isInstancedMesh ? o.count === 0 : g.isInstancedBufferGeometry && g.instanceCount === 0)) {
        const e = (o._ke ??= new Map());
        if (e.get(m) === m.version) return;
        e.set(m, m.version);
      }
      raw(c, s, g, m, o, gr);
    };
  };
  const build = (cam) => {
    /* two in a picture, the others in the next ones: many at once is a stop one sees */
    for (let q = 0; q < 2 && ASK.length; q++) {
      const [o, m, s, M, k] = ASK.pop(),
        om = o.material,
        ch = o.children;
      o.material = m;
      o.children = NONE;
      try {
        R.compile(o, cam, s && s.isScene ? s : empty);
      } catch (e) {
        Dg.ev?.('build ' + e.message);
      }
      o.material = om;
      o.children = ch;
      const p = R.properties.get(m).currentProgram,
        r = !p || p.isReady();
      M.set(k, r ? 2 : p);
      if (Fx.late.length < 40) Fx.late.push([G.t, r ? 1 : 0, m.name || m.type, o.name || o.parent?.name || o.type, k, G.dbg ? [o.id, Object.keys(o.geometry.attributes).join(), m.customProgramCacheKey?.().slice(0, 60), m.version, m.uuid.slice(0, 6), o.geometry.instanceCount, bytes(o.geometry)] : 0]);
    }
  };
  const VP = M4(),
    PVP = M4(),
    PJ = M4(),
    JT = M4(),
    EW = [],
    JW = { m: M4(), on: !1 },
    hal = (i, b) => {
      let f = 1,
        r = 0;
      while (i > 0) {
        f /= b;
        r += f * (i % b);
        i = (i / b) | 0;
      }
      return r;
    };
  let first = !0;
  const v0 = V3();
  /* wipe everything that remembers earlier pictures */
  Fx.heal = () => {
    first = !0;
    const o = R.getRenderTarget();
    for (const t of [H0, H1, C, AE0, AE1, Q0, Q1, ...BL])
      if (t) {
        R.setRenderTarget(t);
        R.setClearColor(0, 0);
        R.clear();
      }
    R.setRenderTarget(o);
  };
  /* how long the graphics card itself works on each part of a picture: one picture in twelve is measured, the diagnosis shows it */
  const TQ = { x: 0, n: 0, on: 0, cur: 0, w: [] };
  Fx.gpu = {};
  /* the flight recorder: what the card has been told to do and what it has finished. If the graphics process dies, the first thing not finished is what it died of */
  const FQ = [];
  Fx.box = { done: '', at: '', log: [], slow: [0, ''], hit: 0 };
  Fx.mark = (name) => {
    const gl = R.getContext();
    Fx.box.at = name;
    if (FQ.length > 60 || gl.isContextLost()) return;
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (f) FQ.push([name, f, performance.now()]);
  };
  Fx.poll = () => {
    const gl = R.getContext();
    while (FQ.length && !gl.isContextLost() && gl.getSyncParameter(FQ[0][1], gl.SYNC_STATUS) === gl.SIGNALED) {
      const [n, f, t] = FQ.shift(),
        ms = performance.now() - t;
      gl.deleteSync(f);
      Fx.box.done = n;
      if (ms > Fx.box.slow[0]) Fx.box.slow = [ms, n];
    }
  };
  Fx.boxText = (why) => {
    const b = Fx.box,
      t = performance.now();
    return `${why || '没有说明'}｜没画完：${FQ.slice(0, 5).map((e) => e[0] + ' ' + ((t - e[2]) | 0) + 'ms').join('、') || '无'}｜画完的最后一步：${b.done}｜最慢 ${b.slow[1]} ${b.slow[0] | 0}ms｜最近 ${b.log.slice(-6).join(' ')}`;
  };
  const tq = (name) => {
      if (name && name[0] !== '=') Fx.mark(name + '#' + (TQ.n % 1000));
      if (!TQ.on) return;
      const gl = R.getContext(),
        X = TQ.x.TIME_ELAPSED_EXT;
      if (TQ.cur) gl.endQuery(X);
      TQ.cur = 0;
      if (!name) return;
      TQ.cur = gl.createQuery();
      gl.beginQuery(X, TQ.cur);
      TQ.w.push([name, TQ.cur]);
    },
    tqs = () => {
      const gl = R.getContext();
      if (!TQ.x) TQ.x = gl.getExtension('EXT_disjoint_timer_query_webgl2') || { no: 1 };
      TQ.n++;
      TQ.on = !TQ.x.no && TQ.n % 12 === 0 && TQ.w.length < 30;
      if (TQ.x.no || TQ.n % 4 || !TQ.w.length || !gl.getQueryParameter(TQ.w.at(-1)[1], gl.QUERY_RESULT_AVAILABLE)) return;
      const bad = gl.getParameter(TQ.x.GPU_DISJOINT_EXT),
        sum = {};
      while (TQ.w.length && gl.getQueryParameter(TQ.w[0][1], gl.QUERY_RESULT_AVAILABLE)) {
        const [k, q] = TQ.w.shift(),
          ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        if (k[0] === '=') {
          if (!bad && ms < 500) sum[k] = (sum[k] || 0) + ms;
        } else if (!bad && ms < 2000) Fx.gpu[k] = Fx.gpu[k] === undefined ? ms : mix(Fx.gpu[k], ms, 0.15);
        gl.deleteQuery(q);
      }
      for (const k in sum) Fx.dear[k.slice(1)] = Fx.dear[k.slice(1)] === undefined ? sum[k] : mix(Fx.dear[k.slice(1)], sum[k], 0.3);
    };
  /* and once in a while every kind of thing in the main picture by itself: only this tells what is worth making cheaper on a real card */
  Fx.dear = {};
  let dm = null;
  const deep = (m) => {
    if (m === dm) return;
    dm = m;
    const i = MATS.indexOf(m);
    tq('=' + (i < 0 ? m.type.slice(4, 8) + (m.name || m.id) : i));
  };
  Fx.dearText = () => {
    const l = Object.entries(Fx.dear).sort((a, b) => b[1] - a[1]);
    return l.length ? '分项 ' + l.slice(0, 14).map((e) => e[0] + ':' + e[1].toFixed(2)).join(' ') : '';
  };
  Fx.gpuText = () => {
    const l = Object.entries(Fx.gpu);
    return l.length ? '显卡 ' + l.reduce((a, e) => a + e[1], 0).toFixed(1) + 'ms = ' + l.map((e) => e[0] + ' ' + e[1].toFixed(2)).join('  ') : '';
  };
  let nS = 0;
  let town = -1,
    townN = 0;
  const RV = new THREE.Matrix4();
  const OWN = THREE.Object3D.prototype.updateMatrixWorld;
  const seenOnly = (o, f) => {
    if (!o.visible) return void (o.matrixWorldNeedsUpdate = true);
    if (o.updateMatrixWorld !== OWN) return void o.updateMatrixWorld(f);
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.matrixWorldNeedsUpdate || f) {
      if (o.matrixWorldAutoUpdate !== false) o.parent ? o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix) : o.matrixWorld.copy(o.matrix);
      o.matrixWorldNeedsUpdate = false;
      f = true;
    }
    const L = o.children;
    for (let i = 0; i < L.length; i++) seenOnly(L[i], f);
  };
  /* Inside a closed space (his domain, Zero's V) nothing of the world outside can be seen: from within, its wall hides everything. All the same the whole town, the woods, the sights
     and the roads were drawn behind it, and those were the slowest pictures of a fight. While the wall is shut and the eye is inside, what lies wholly outside is left out.
     Not from the shadow map: what stands outside still throws its shadow in */
  const SHUT = (Fx.shut = { on: 0, in: 0, p: V3(), r: 0 });
  {
    const see = THREE.Frustum.prototype.intersectsSphere;
    THREE.Frustum.prototype.intersectsSphere = function (s) {
      if (SHUT.in && !this.shade) {
        const q = SHUT.r + s.radius;
        if (s.center.distanceToSquared(SHUT.p) > q * q) return false;
      }
      return see.call(this, s);
    };
  }
  const shut = (scene, cam) => {
    SHUT.on = 0;
    for (const m of Fx.domes || []) {
      const u = m.userData.u,
        R = m.scale.x;
      /* a wall one can't see through anywhere: whole, not fading, not torn by another space */
      if (!m.visible || !m.parent || !m.material.depthWrite || !(u.uP.value >= 1) || u.uSw.value > 0 || R < 20) continue;
      if (m.position.distanceTo(cam.position) > R * 0.985 - 2 || (SHUT.on && SHUT.r <= R)) continue;
      SHUT.on = 1;
      SHUT.p.copy(m.position);
      SHUT.r = R;
    }
    if (SHUT.on) for (const l of scene.children) if (l.isLight && l.shadow) l.shadow._frustum.shade = 1;
  };
  let cut0 = 1;
  const NO = { L: [], C: [], E: new Set(), n: -1, c: -1, t: 0, k: 0 },
    heaps = (o, L) => {
      if (o.isMesh && (o.isInstancedMesh || o.geometry.isInstancedBufferGeometry)) L.push(o);
      for (const c of o.children) if (c !== City.group) heaps(c, L);
      return L;
    },
    hollow = (m) => {
      const no = (m.isInstancedMesh ? m.count : m.geometry.instanceCount) === 0;
      if (no === !!m.userData.no) return no;
      if (no) (m.userData.lm = m.layers.mask), (m.layers.mask = 0);
      else m.layers.mask = m.userData.lm;
      return (m.userData.no = no);
    };
  Fx.frame = (scene, cam, o) => {
    cut0 = first || o.cut;
    Sh.flush();
    Fx.poll();
    if (ASK.length) build(cam);
    Fx.calls = R.info.render.calls;
    Fx.tris = R.info.render.triangles;
    R.info.reset();
    tqs();
    tq('准备');
    Lv.water(R);
    const u = G.u;
    /* where everything stands is worked out once for this picture, not again for the shadows and again for the view */
    if (Fj.on && !cut0) {
      /* six thousand things, four and a half thousand of them put away (the airliner's inside, the tours, who is not here): those are not asked. When one comes out again it is worked out in that picture */
      for (const c of scene.children) seenOnly(c, false);
    } else {
      scene.matrixWorldAutoUpdate = true;
      scene.updateMatrixWorld();
    }
    scene.matrixWorldAutoUpdate = false;
    /* a heap with nothing in it is not drawn, but it cost as much as a full one: a hundred of them in an ordinary fight. They step aside till something lies in them */
    if (NO.n !== scene.children.length || (++NO.t & 63) === 0) {
      NO.n = scene.children.length;
      NO.L.length = 0;
      heaps(scene, NO.L);
    }
    for (const m of NO.L) hollow(m);
    /* the town holds nine tenths of them (4,786 of 5,276) and hardly one of those is ever empty. They are asked one time in 64, and only those found empty then in every picture, so
       that nothing is missing when something lies in them again */
    for (const m of NO.E) if (!hollow(m)) NO.E.delete(m);
    if ((NO.k++ & 63) === 0) {
      if (NO.c !== City.group.children.length || (NO.k & 1023) === 1) (NO.c = City.group.children.length), (NO.C = heaps(City.group, []));
      for (const m of NO.C) if (hollow(m)) NO.E.add(m);
    }
    Fx.bakeShadow();
    cam.updateMatrixWorld();
    shut(scene, cam);
    Gt.see(cam);
    /* the town: four thousand things that never move. Nobody has to ask each of them in every picture where it stands. Only when something new has come, and now and then to be sure */
    {
      const g = City.group;
      if (g.children.length !== town) {
        town = g.children.length;
        THREE.Object3D.prototype.updateMatrixWorld.call(g, true);
        g.updateMatrixWorld = () => {};
      } else {
        /* to be sure: each of them once in 256 pictures, a few in every picture and not all five thousand in one */
        const n = Math.ceil(town / 256),
          e = Math.min(town, (townN = townN * n < town ? townN : 0) * n + n);
        for (let i = townN++ * n; i < e; i++) g.children[i].updateMatrixWorld(true);
      }
    }
    VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const cut = first || o.cut;
    if (cut) {
      PVP.copy(VP);
      first = !1;
    }
    fr = (fr + 1) % 64;
    /* how many pictures in a row show the very same thing */
    {
      let d = 0;
      for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(VP.elements[i] - PVP.elements[i]) / (1 + Math.abs(VP.elements[i])));
      nS = o.still && !cut && d < 1e-6 ? nS + 1 : 0;
    }
    Fx.R = R;
    u.uCam.value.copy(cam.position);
    /* a fraction of a pixel to the side, another one each time; the last picture is looked at with the same shift, so what stands still stays exactly where it is */
    const jt = Fx.taa && Q0;
    PJ.copy(cam.projectionMatrix);
    if (jt) {
      const k = (fr % 16) + 1,
        jx = (hal(k, 2) - 0.5) * 2 / Fx.W,
        jy = (hal(k, 3) - 0.5) * 2 / Fx.H;
      JT.makeTranslation(jx, jy, 0);
      cam.projectionMatrix.premultiply(JT);
      F.uVP.value.multiplyMatrices(JT, VP);
      F.uPV.value.multiplyMatrices(JT, PVP);
    } else {
      F.uVP.value.copy(VP);
      F.uPV.value.copy(PVP);
    }
    /* from the picture back into the town, counted from the eye (wpos adds where the eye is). Counted from the middle of the map, 32 bits are not enough when the
       picture begins 14 cm from the eye, as with Zero and in the cockpits: everything far away was looked up a pixel or two beside its place, another one each time, and ran into stripes */
    RV.copy(cam.matrixWorldInverse).setPosition(0, 0, 0);
    F.uIVP.value.multiplyMatrices(cam.projectionMatrix, RV).invert();
    F.uNF.value.set(cam.near, cam.far);
    F.uFire.value = 1.5 / G.expo;
    F.uFr.value = fr;
    F.uMoon.value = G.skyP.k === 'night' ? 1 : 0;
    F.uNear.value = o.near || 0;
    City.pix.value = (2 * Math.tan((cam.fov * DEG) / 2)) / Fx.H;
    tq('主画面');
    TQ.deep = TQ.x && !TQ.x.no && TQ.n % 240 === 7 && !TQ.w.length;
    if (TQ.deep) TQ.on = 1;
    R.setRenderTarget(A);
    R.setClearColor(0, 0);
    R.clear();
    if (SHUT.on) (SHUT.in = 1), City.shut(SHUT.p, SHUT.r);
    R.render(scene, cam);
    if (SHUT.on) (SHUT.in = 0), City.open();
    if (TQ.deep) {
      TQ.deep = TQ.on = 0;
      const gl = R.getContext();
      if (TQ.cur) gl.endQuery(TQ.x.TIME_ELAPSED_EXT);
      TQ.cur = 0;
      dm = null;
    }
    tq('云');
    run(cM, C);
    for (const v of Fx.vol)
      if (v.p.y > -900) {
        bM.uniforms.uB.value.copy(v.p);
        bM.uniforms.uBa.value.copy(v.a);
        run(bM, C);
      }
    Fx.fluid?.draw(C);
    Fx.wild?.(C);
    rM.uniforms.tR.value = C.texture;
    rM.uniforms.tH.value = H0.texture;
    /* turned quickly, the clouds and the dust of the last picture lie in the wrong place: they are not smeared across this one */
    {
      const q = cam.quaternion,
        w = Math.min(1, Math.abs(q.dot(Fx.cq ??= q.clone())));
      Fx.cw = 2 * Math.acos(w);
      Fx.cq.copy(q);
    }
    rM.uniforms.uKeep.value = cut ? 0 : nS ? 1 - 1 / Math.min(nS + 10, 90) : (Fx.keep || 0.9) * (1 - 0.7 * ss(0.012, 0.06, Fx.cw));
    run(rM, H1);
    {
      const t = H0;
      H0 = H1;
      H1 = t;
    }
    F.tC.value = Ar.draw(R, H0.texture, cut);
    tq('水和合成');
    run(wM, B);
    if (G.enhanced && G.level && u.uOp.value.w > 0.01 && !(o.mn > 0)) {
      aom.uniforms.uEx.value = G.expo * (o.ex || 1);
      run(aom, B);
    }
    tq('灯和粒子');
    if (Pl.points) {
      const q = Pl.points.material.uniforms;
      q.tD.value = F.tZ.value;
      q.uPx.value = Fx.H / (2 * Math.tan((cam.fov * DEG) / 2));
      q.uNF.value.copy(F.uNF.value);
      R.setRenderTarget(B);
      R.render(
        (Fx.lScene ??= (() => {
          const s = new THREE.Scene();
          s.add(Pl.points);
          return s;
        })()),
        cam,
      );
    }
    const nf = fillF(cam.position);
    if (nf || Fx.vN) {
      R.setRenderTarget(B);
      R.render(Fx.fScene, cam);
    }
    if (jt) {
      const q = taa.uniforms,
        J = Jet.root,
        on = S.alive && (J.visible || (Fj.on && !Fj.dead && !Fj.hero));
      q.tB.value = B.texture;
      q.tQ.value = Q0.texture;
      q.uK.value = cut ? 0 : 1;
      {
        /* the ball in which something is falling or flying at this moment */
        const a = q.uAct.value;
        let n = 0,
          x = 0,
          y = 0,
          z = 0;
        for (const f of Fw.L)
          if (f.up && f.B.left && (f.fall || f.live)) {
            n++;
            x += f.B.x;
            y += f.B.y0 + f.B.h * 0.5;
            z += f.B.z;
          }
        const hit = S.wreck && S.impact && Wr.t < 25;
        if (hit) {
          const p = Wr.t < 6 ? S.impact.pt : S.impact.pt;
          n += 2;
          x += p.x * 2;
          y += p.y * 2;
          z += p.z * 2;
        }
        let r = 0;
        if (n) {
          x /= n;
          y /= n;
          z /= n;
          r = hit ? 260 + Math.min(500, Wr.t * 110) : 0;
          for (const f of Fw.L) if (f.up && f.B.left && (f.fall || f.live)) r = Math.max(r, Math.hypot(f.B.x - x, f.B.z - z) + f.B.h * 0.6 + 130);
          r = Math.min(r, 1500);
        }
        if (n) a.set(x, y, z, r);
        else a.w = Math.max(0, a.w - (G.rdt || 0.016) * 400);
      }
      q.uEx.value = G.expo * (o.ex || 1);
      /* the same span of time at every frame rate: about a tenth of a second */
      q.uHz.value = clamp((G.rdt || 0.016) * 13, 0.065, 0.14);
      q.uSt.value = nS ? 1 / Math.min(nS + 6, 80) : 0;
      if (on) {
        if (!JW.on || cut) JW.m.copy(J.matrixWorld);
        q.uJi.value.copy(J.matrixWorld).invert();
        q.uJp.value.multiplyMatrices(F.uPV.value, JW.m);
        JW.m.copy(J.matrixWorld);
      }
      for (const i of [0, 1]) {
        const e = Fx.esc?.[i],
          k = i ? 'y' : 'x';
        if (e) {
          EW[i] ??= M4();
          if (!EW[i].on || cut) EW[i].copy(e);
          q.uEi.value[i].copy(e).invert();
          q.uEp.value[i].multiplyMatrices(F.uPV.value, EW[i]);
          EW[i].copy(e);
          q.uEn.value[k] = EW[i].on ? 1 : 0;
          EW[i].on = 1;
        } else {
          q.uEn.value[k] = 0;
          if (EW[i]) EW[i].on = 0;
        }
      }
      q.uOn.value = on && JW.on ? 1 : 0;
      JW.on = on;
      run(taa, Q1);
      const t = Q0;
      Q0 = Q1;
      Q1 = t;
      tab.uniforms.tQ.value = Q0.texture;
      run(tab, B);
      /* sparks, rain and the cockpit are drawn on top of it, as they are at this moment */
      cam.projectionMatrix.copy(PJ);
    }
    Fx.uHid.value = Fl.on ? 0.93 : 0;
    G.u.uHb0.value.set(Fl.on ? Fl.o.x : 0, Fl.on ? Fl.o.y : 0, Fl.on ? Fl.o.z : 0, Fl.on ? 1 : 0);
    if (Fl.on) G.u.uHb1.value.set(Fl.o.x + Fl.L, Fl.o.y + Fl.H, Fl.o.z + Fl.L, 0);
    {
      if (Fx.parts.length || Rn.on || Fx.air || Rx.tm.visible) {
        Fx.fillParts(cam.position);
        R.setRenderTarget(B);
        R.render(Fx.pScene, cam);
      }
    }
    if (o.win) B = Rn.window(B, cam, o.win);
    if (o.pit) {
      B = Rn.glass(B, cam);
      D ??= rt(Fx.W, Fx.H, { samples: G.q.msaa ? 4 : 0, depthBuffer: !0 });
      R.setRenderTarget(D);
      R.setClearColor(0, 0);
      R.clear();
      R.render(o.pit, o.pitCam);
      over.uniforms.t.value = D.texture;
      run(over, B);
    }
    tq('光晕');
    let s = B;
    for (let i = 0; i < BL.length; i++) {
      dn.uniforms.t.value = s.texture;
      dn.uniforms.e.value.set(1 / s.width, 1 / s.height);
      dn.uniforms.f.value = i ? 0 : 28 / G.expo;
      run(dn, BL[i]);
      s = BL[i];
    }
    {
      AE0 ??= rt(1, 1);
      AE1 ??= rt(1, 1);
      const q = ae.uniforms;
      q.t.value = BL.at(-1).texture;
      q.tP.value = AE0.texture;
      q.uEx.value = G.expo * (o.ex || 1);
      q.uK.value = cut ? 1 : 1 - Math.exp(-(G.rdt || 0.016) * 2.2);
      const nt = G.u.uNt.value;
      q.uMx.value = mix(o.pit ? 1.5 : 5.5, 1.25, nt);
      q.uKey.value = mix(0.15, 0.05, nt);
      run(ae, AE1);
      const t = AE0;
      AE0 = AE1;
      AE1 = t;
      fin.uniforms.tAE.value = AE0.texture;
    }
    for (let i = BL.length - 1; i > 0; i--) {
      up.uniforms.t.value = BL[i].texture;
      up.uniforms.e.value.set(1 / BL[i].width, 1 / BL[i].height);
      up.uniforms.k.value = 0.85;
      run(up, BL[i - 1]);
    }
    const f = fin.uniforms;
    f.tB.value = B.texture;
    f.tBl.value = BL[0].texture;
    f.uEx.value = G.expo * (o.ex || 1);
    f.uMb.value = cut ? 0 : (o.mb ?? 0.45);
    f.uMn.value = o.mn || 0;
    f.uHurt.value = o.hurt || 0;
    f.uFl.value = o.flash || 0;
    if (o.shock) {
      v0.copy(o.shock.p).project(cam);
      const r = o.shock.r / Math.max(1, o.shock.p.distanceTo(cam.position)) / (2 * Math.tan((cam.fov * DEG) / 2));
      f.uShk.value.set(v0.x * 0.5 + 0.5, v0.y * 0.5 + 0.5, v0.z < 1 ? r : 0);
    } else f.uShk.value.z = 0;
    const sp = v0.copy(u.uSun.value).multiplyScalar(1e5).add(cam.position).project(cam),
      sx = sp.x * 0.5 + 0.5,
      sy = sp.y * 0.5 + 0.5,
      fw = V3();
    cam.getWorldDirection(fw);
    const dt = fw.dot(u.uSun.value);
    f.uSs.value.set(
      sx,
      sy,
      dt > 0.2 && !o.win && !G.skyP.rain && G.skyP.k !== 'night' && G.skyP.k !== 'blue' ? ss(0.2, 0.6, dt) : 0,
    );
    tq('调色');
    run(fin, E);
    fxaa.uniforms.t.value = E.texture;
    fxaa.uniforms.e.value.set(1 / Fx.W, 1 / Fx.H);
    run(fxaa, null);
    tq();
    PVP.copy(VP);
  };
}
