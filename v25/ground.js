/* Ground that gives way: ploughed trenches, banks of earth, craters. A one-metre height map laid over the crash site;
   the city's ground shader leaves a hole where it has been dug and a mesh of its own fills it in. */
const Gd = { on: !1 };
{
  const N = 1024,
    CK = 64,
    NC = N / CK,
    TL = 32,
    NT = N / TL,
    MX = 4,
    D = new Float32Array(N * N),
    B = new Float32Array(N * N),
    F = new Uint8Array(N * N * 4),
    dirty = new Set(),
    used = new Set(),
    tiles = [],
    tOn = new Uint8Array(NT * NT);
  let x0 = 0,
    z0 = 0,
    tex,
    src,
    mesh,
    R3,
    ta;
  const U = G.u.uGd.value;
  const vs =
    City.shaders.VCOM +
    `attribute vec2 aT;uniform sampler2D tGd;uniform vec4 uGd;varying float vD;void main(){vec2 p=aT+position.xz*32.;vec4 k=textureLod(tGd,(p-uGd.xy)*uGd.z,0.);float h=(k.g-k.r)*4.;vD=-h;vP=vec3(p.x,4.+h,p.y);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const fs =
    City.shaders.VCOM +
    `uniform sampler2D tGd;varying float vD;
float H(vec2 p){vec4 k=textureLod(tGd,(p-uGd.xy)*uGd.z,0.);return(k.g-k.r)*4.;}
float C(vec2 p){return FB(p,1.1)*.34+VN(p,2.9)*.13+VN(p.yx+7.,7.3)*.05;}
/* distance to the nearest crack, its plate */
vec4 vor(vec2 p){vec2 i=floor(p),f=fract(p),b=vec2(0.);float a=9.,c=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h1(i+g+.5),h1(i+g+31.7));float d=length(g+o-f);if(d<a){c=a;a=d;b=i+g;}else if(d<c)c=d;}return vec4((c-a)*.5,a,b);}
void main(){vec2 p=vP.xz,g=(p-uGd.xy)*uGd.z;vec4 k=textureLod(tGd,g,0.);if(max(k.r,k.g)<=GDT)discard;float px=max(length(fwidth(p))*.7,1e-3);gL=log2(px);
 float e=max(.09,px),am=smoothstep(.02,.1,max(k.r,k.g)),c0=C(p);vec3 n=normalize(vec3(H(p-vec2(.7,0.))-H(p+vec2(.7,0.)),1.4,H(p-vec2(0.,.7))-H(p+vec2(0.,.7))));n=normalize(n+vec3(c0-C(p+vec2(e,0.)),0.,c0-C(p+vec2(0.,e)))/e*am*.85);
 float n1=FB(p,.42),n2=VN(p,3.1),d=vD+(n1-.5)*.24;vec3 soil=mix(vec3(.075,.05,.032),vec3(.2,.145,.092),n1*.65+n2*.35);soil=mix(soil,vec3(.045,.032,.022),smoothstep(.5,1.6,d)*.6);vec3 a=soil;
 if(k.a>.3){/* street: the asphalt is cracked into plates that tip into the hole, under it a hand of crushed stone, then earth */
  vec2 w=p+vec2(VN(p,.55),VN(p.yx+9.,.55))*1.5;vec4 v1=vor(w*.72),v2=vor(w*2.3+17.);
  float rim=smoothstep(.62,.12,d+(VN(p,1.7)-.5)*.3),pb=VN(p,9.),pb2=vor(p*7.).x;
  vec3 st=mix(vec3(.235,.22,.195),vec3(.43,.41,.375),n2*.5+pb*.5)*(.55+.45*smoothstep(.02,.16,pb2));
  a=mix(st,soil,smoothstep(.45,.95,d+(n2-.5)*.4));
  /* lumps of the broken surface lie in the earth */float lm=step(.8,h1(v2.zw+3.))*smoothstep(.05,.1,v2.x);vec3 as=mix(vec3(.105,.105,.108),vec3(.165,.163,.158),n1*.6+pb*.4);
  a=mix(a,as*(.8+.5*h1(v2.zw)),lm*(1.-rim));
  /* cracks get finer away from the hole */float wd=mix(.012,.07,smoothstep(.0,.35,max(k.r,k.g)*4.))+px*.4,ck=smoothstep(wd,wd*.25,v1.x)*.85,c2=smoothstep(.02+px,.004,v2.x)*.45*smoothstep(.03,.2,max(k.r,k.g)*4.);
  float pl=rim*step(.1,h1(v1.zw+1.));a=mix(a,mix(as*(.9+.2*h1(v1.zw+7.)),vec3(.05,.045,.04),max(ck,c2)),pl);
  n=normalize(mix(n,normalize(n+vec3(h1(v1.zw+5.)-.5,.5,h1(v1.zw+9.)-.5)*.55*smoothstep(.02,.25,max(k.r,k.g)*4.)),pl));
  n=normalize(n+vec3(pb-.5,0.,VN(p.yx,9.)-.5)*.35*(1.-pl));}
 else{float gr=smoothstep(.12,.0,vD+.05+(n2-.5)*.2)*smoothstep(.55,.35,k.g*4.);a=mix(a,mix(vec3(.05,.075,.022),vec3(.11,.14,.045),n2),gr*.7);}
 {float bu=burnt(vP);a=mix(a,mix(vec3(.022,.02,.019),vec3(.16,.155,.15),smoothstep(.55,.85,VN(p,1.3)*.6+n1*.4)),bu*.82);}float ao=skyAO(vP,vec3(0.,1.,0.))*mix(1.,.42,smoothstep(.1,1.5,d))*(.7+.6*c0);vec3 col=lit(a,vP,n,ao);if(uWet>0.){vec3 V=normalize(vP-uCam);col*=1.-.4*uWet;vec3 R=reflect(V,n);col+=skyL(vec3(R.x,max(R.y,.01),R.z))*.05*uWet;}gl_FragColor=vec4(aerial(col,uCam,vP),1.);}`;
  Gd.init = (r) => {
    R3 = r;
    tex = new THREE.DataTexture(F, N, N, THREE.RGBAFormat);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = !0;
    G.u.tGd.value = tex;
    src = new THREE.DataTexture(new Uint8Array(CK * CK * 4), CK, CK, THREE.RGBAFormat);
    src.needsUpdate = !0;
    const n = G.level > 1 ? 56 : 36,
      g = new THREE.InstancedBufferGeometry(),
      P = [],
      I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i / n, 0, j / n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const o = j * (n + 1) + i;
        I.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    ta = new THREE.InstancedBufferAttribute(new Float32Array(NT * NT * 2), 2);
    g.setAttribute('aT', ta);
    g.instanceCount = 0;
    mesh = new THREE.Mesh(g, G.mat(vs, fs));
    mesh.frustumCulled = !1;
    mesh.renderOrder = -1;
    G.scene.add(mesh);
  };
  const anchor = (x, z, v) => {
    const l = Math.hypot(v.x, v.z) || 1,
      a = Math.min(360, l * 5);
    x0 = Math.floor(x - N / 2 + (v.x / l) * a);
    z0 = Math.floor(z - N / 2 + (v.z / l) * a);
    U.set(x0, z0, 1 / N, 1);
    Gd.on = !0;
  };
  const mark = (i, j) => {
    const c = ((j / CK) | 0) * NC + ((i / CK) | 0);
    dirty.add(c);
    used.add(c);
    const t = ((j / TL) | 0) * NT + ((i / TL) | 0);
    if (!tOn[t]) {
      tOn[t] = 1;
      ta.setXY(tiles.length, x0 + ((i / TL) | 0) * TL, z0 + ((j / TL) | 0) * TL);
      tiles.push(t);
      ta.needsUpdate = !0;
      mesh.geometry.instanceCount = tiles.length;
    }
  };
  const hard = (c) => c === 1 || c === 5;
  /* press a hollow of radius w and depth d into the ground; what comes out piles up beside it, more of it ahead */
  Gd.dig = (x, z, v, w, d, berm = 1) => {
    const c = City.cls(x, z);
    if (c <= 0 || c === 6) return 0;
    if (!Gd.on) anchor(x, z, v);
    const u = x - x0,
      q = z - z0;
    if (u < 12 || q < 12 || u > N - 13 || q > N - 13) return 0;
    const o = (q | 0) * N + (u | 0);
    if (D[o] >= d * 0.9) return 0;
    const l = Math.hypot(v.x, v.z),
      ux = l > 1 ? v.x / l : 0,
      uz = l > 1 ? v.z / l : 0,
      R = w * 2.1 + 1,
      /* a large crater near the edge of the map piece must not run over to the other side of it */
      i0 = Math.max(0, Math.ceil(u - R)),
      i1 = Math.min(N - 1, Math.floor(u + R)),
      j0 = Math.max(0, Math.ceil(q - R)),
      j1 = Math.min(N - 1, Math.floor(q + R)),
      h = hard(c) ? 255 : 0;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = i + 0.5 - u,
          dz = j + 0.5 - q,
          a = dx * ux + dz * uz,
          s = Math.hypot(dx, dz),
          nz = 0.82 + 0.36 * hashI(i + x0, j + z0, 5),
          k = j * N + i;
        if (s < w * 1.25) {
          const e = 1 - (s / (w * 1.12)) ** 2;
          if (e > 0) {
            const y = d * Math.pow(e, 0.7) * nz;
            if (y > D[k]) D[k] = y;
          }
        }
        if (s > w * 0.72 && D[k] < d * 0.32) {
          const e = 1 - Math.abs(s - w * 1.32) / (w * 0.72);
          if (e > 0) {
            const y = d * 0.52 * berm * e * (0.55 + 0.9 * hashI(i + x0, j + z0, 9)) * (1 + 0.35 * Math.max(0, a / s));
            if (y > B[k]) B[k] = y;
          }
        }
        const f = k * 4,
          t = Math.min(1, Math.max(0, 1 - s / R)) * 255 * nz;
        if (D[k] > 0.02 && B[k] > 0 && s < w * 0.9) B[k] *= 0.4;
        F[f] = Math.min(255, (D[k] / MX) * 255);
        F[f + 1] = Math.min(255, (B[k] / MX) * 255);
        F[f + 2] = Math.min(255, Math.max(F[f + 2], t));
        F[f + 3] = h;
        mark(i, j);
      }
    return 1;
  };
  Gd.at = (x, z) => {
    if (!Gd.on) return 0;
    const i = (x - x0) | 0,
      j = (z - z0) | 0;
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return 0;
    const k = j * N + i;
    return D[k] - B[k];
  };
  Gd.depth = (x, z) => {
    if (!Gd.on) return 0;
    const i = (x - x0) | 0,
      j = (z - z0) | 0;
    return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? 0 : D[j * N + i];
  };
  /* how far a piece of the aircraft digs in: soft soil more than streets, runways hardly at all */
  const K = (c) => (c === 2 || c === 3 ? 1 : c === 4 ? 0.7 : 0.42);
  Gd.plough = (b, p, v, vn) => {
    const s = Math.hypot(v.x, v.z) + Math.abs(vn || 0);
    if (s < 5 || Pl.onRunway?.(p.x, p.z)) return;
    const c = City.cls(p.x, p.z);
    if (c <= 0 || c === 6) return;
    const k = K(c) * clamp(s / 70, 0.25, 1),
      e = b.k[0] === 'e',
      w = b.hull ? 2.5 : e ? 1.35 : b.wing ? 1.05 : 0.8,
      d = (b.hull ? 1.25 : e ? 1.1 : b.wing ? 0.42 : 0.4) * k;
    if (Gd.dig(p.x, p.z, v, w, d) && typeof Sh.k.soil === 'object') {
      const n = b.hull ? 3 : 2,
        sp = 0.12 * s;
      for (let i = 0; i < n; i++) {
        if (Math.random() < 0.5) continue;
        const side = Math.random() < 0.5 ? -1 : 1,
          l = Math.hypot(v.x, v.z) || 1,
          q = side * (3 + Math.random() * 6);
        Sh.add(
          hard(c) && Math.random() < 0.6 ? 'c' + ((Math.random() * 3) | 0) : 'soil',
          { x: p.x + (Math.random() - 0.5) * w * 2, y: GY + 0.3, z: p.z + (Math.random() - 0.5) * w * 2 },
          {
            x: v.x * 0.25 * Math.random() - (v.z / l) * q,
            y: 1.5 + Math.random() * sp + Math.random() * 3,
            z: v.z * 0.25 * Math.random() + (v.x / l) * q,
          },
          { s: hard(c) ? 0.35 + Math.random() * 0.9 : 1 + Math.random() * 2.6, w: 7, c: hard(c) ? AS : undefined },
        );
      }
    }
  };
  const AS = COL('#4a4b4e');
  Gd.crater = (p, r, d, v = V3()) => {
    if (p.y > GY + r * 1.3 || Pl.onRunway?.(p.x, p.z)) return;
    const c = City.cls(p.x, p.z);
    if (c <= 0 || c === 6) return;
    Gd.dig(p.x, p.z, v, r, d * (0.45 + 0.55 * K(c)), 0.8);
  };
  Gd.step = () => {
    if (!dirty.size || !tex) return;
    let n = 0;
    const a = src.image.data;
    for (const c of dirty) {
      if (n++ >= (Gd.now ? 999 : 5)) break;
      dirty.delete(c);
      const cx = (c % NC) * CK,
        cz = ((c / NC) | 0) * CK;
      for (let j = 0; j < CK; j++) a.set(F.subarray(((cz + j) * N + cx) * 4, ((cz + j) * N + cx + CK) * 4), j * CK * 4);
      R3.copyTextureToTexture({ x: cx, y: cz }, src, tex);
    }
  };
  Gd.reset = () => {
    if (!Gd.on) return;
    for (const c of used) {
      const cx = (c % NC) * CK,
        cz = ((c / NC) | 0) * CK;
      for (let j = 0; j < CK; j++) {
        const o = (cz + j) * N + cx;
        D.fill(0, o, o + CK);
        B.fill(0, o, o + CK);
        F.fill(0, o * 4, (o + CK) * 4);
      }
    }
    const l = [...used];
    used.clear();
    dirty.clear();
    for (const c of l) dirty.add(c);
    const s = Gd.now;
    Gd.now = 1;
    Gd.step();
    Gd.now = s;
    tiles.length = 0;
    tOn.fill(0);
    mesh.geometry.instanceCount = 0;
    Gd.on = !1;
    U.w = 0;
  };
}
