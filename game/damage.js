/* Every spot of the airframe can be hurt by itself. What is torn open, dented, scraped or burnt is kept in one map of its whole surface, under two centimetres to the dot.
   The paint, the bare metal, the lining, the wreck and the pieces that fly off all read the same map, so a hole stays the hole it was. */
const Dm = { HL: [], hA: 0, J: [], n: 0, open: 0, U: {}, in: null };
{
  const K = G.level ? 1 : 0.5,
    W = 4096 * K,
    H = 2048 * K,
    LEN = 70.3,
    Z0 = -33,
    TS = 128,
    TX = W / TS,
    TY = H / TS;
  let A = null,
    tex = null;
  const dirty = new Uint8Array(TX * TY),
    used = new Uint8Array(TX * TY);
  let any = 0;
  const lib = () => Jet.lib;
  const yc = (s) => (lib().cub(lib().TM, s) + lib().cub(lib().TB, s)) / 2;
  /* where every part lies in the map (in dots at full size): x, y, dots per metre along and across */
  const LE = (x) => (x < 2.4 ? -10.7 - (2.4 - x) * 0.6 : lib().lin(Math.min(x, 31.6), 1) + Math.max(0, x - 31.6) * 1.9);
  const RG = {
    hull: { x: 0, y: 0, w: 4096, h: 1024 },
    wL: { x: 0, y: 1024, w: 2048, h: 512 },
    wR: { x: 2048, y: 1024, w: 2048, h: 512 },
    sL: { x: 0, y: 1536, w: 1024, h: 256 },
    sR: { x: 1024, y: 1536, w: 1024, h: 256 },
    fin: { x: 2048, y: 1536, w: 1024, h: 512 },
    e1: { x: 3072, y: 1536, w: 256, h: 512 },
    e2: { x: 3328, y: 1536, w: 256, h: 512 },
    e3: { x: 3584, y: 1536, w: 256, h: 512 },
    e4: { x: 3840, y: 1536, w: 256, h: 512 },
  };
  /* aircraft axes -> region, dots, metres on the skin */
  const Q = { k: '', px: 0, py: 0, mx: 0, my: 0, sx: 1, sy: 1 };
  const loc = (k, x, y, z, q = Q) => {
    q.k = k;
    const r = RG[k];
    if (k === 'hull') {
      const s = clamp(z - Z0, 0, LEN),
        c = yc(s);
      let t = Math.atan2(x, y - c);
      if (t < 0) t += TAU;
      const R = Math.max(0.35, Math.hypot(x, y - c));
      q.s = s;
      q.t = t;
      q.R = R;
      q.sx = 4096 / LEN;
      q.sy = 1020 / (TAU * R);
      q.px = s * q.sx;
      q.py = 2 + (1 - t / TAU) * 1020;
      q.mx = s;
      q.my = t * 3.3;
    } else if (k[0] === 'w') {
      const X = Math.abs(x);
      q.sx = 2048 / 34;
      q.sy = 512 / 16.6;
      q.mx = X;
      q.my = z - LE(X);
      q.px = r.x + X * q.sx;
      q.py = r.y + (q.my + 0.4) * q.sy;
    } else if (k[0] === 's') {
      q.sx = 1024 / 12;
      q.sy = 256 / 13;
      q.mx = Math.abs(x);
      q.my = z - 26;
      q.px = r.x + q.mx * q.sx;
      q.py = r.y + q.my * q.sy;
    } else if (k === 'fin') {
      q.sx = 1024 / 20;
      q.sy = 512 / 13;
      q.mx = z - 20;
      q.my = y - 2;
      q.px = r.x + q.mx * q.sx;
      q.py = r.y + q.my * q.sy;
    } else {
      const e = Jet.eng[+k[1] - 1];
      let t = Math.atan2(x - e.x, y - e.y);
      if (t < 0) t += TAU;
      q.sx = 256 / (TAU * 1.35);
      q.sy = 512 / 8.4;
      q.mx = t * 1.35;
      q.my = z - e.z + 4.2;
      q.px = r.x + q.mx * q.sx;
      q.py = r.y + q.my * q.sy;
    }
    return q;
  };
  /* back again: a place on the skin in aircraft axes */
  const back = (k, mx, my, o) => {
    if (k === 'hull') {
      const p = Jet.sect(clamp(mx, 0.02, LEN - 0.02), my / 3.3);
      return o.set(p[0], p[1], mx + Z0);
    }
    if (k[0] === 'w') return o.set((k === 'wL' ? -1 : 1) * mx, lib().wy(mx), LE(mx) + my);
    if (k[0] === 's') return o.set((k === 'sL' ? -1 : 1) * mx, 2 + mx * 0.12, my + 26);
    if (k === 'fin') return o.set(0, my + 2, mx + 20);
    const e = Jet.eng[+k[1] - 1],
      t = mx / 1.35;
    return o.set(e.x + Math.sin(t) * 1.4, e.y + Math.cos(t) * 1.4, e.z - 4.2 + my);
  };
  const norm = (k, mx, my, o) => {
    if (k === 'hull') {
      const t = my / 3.3;
      return o.set(Math.sin(t), Math.cos(t), 0).normalize();
    }
    if (k === 'fin') return o.set(Math.random() < 0.5 ? -1 : 1, 0, 0);
    if (k[0] === 'e') return o.set(Math.sin(mx / 1.35), Math.cos(mx / 1.35), 0);
    return o.set(0, Math.random() < 0.6 ? 1 : -1, 0);
  };
  Object.assign(Dm, { loc, back, norm, RG });
  /* which region a part of the aircraft belongs to */
  Dm.key = (k, x = 0) =>
    k.startsWith('fus') || /^f\d/.test(k)
      ? 'hull'
      : k.startsWith('fin')
        ? 'fin'
        : k[0] === 'w'
          ? k[1] === 'L' || k[2] === 'L' || x < 0
            ? 'wL'
            : 'wR'
          : k[0] === 's'
            ? x < 0 || k[2] === 'L' || k[1] === 'L'
              ? 'sL'
              : 'sR'
            : /^e[1-4]$/.test(k)
              ? k
              : null;
  /* ---------- the corners of every mesh learn their place in the map ---------- */
  const v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    v3 = V3(),
    v4 = V3(),
    m4 = new THREE.Matrix4(),
    q0 = new THREE.Quaternion();
  Dm.tag = (g, k, M = null) => {
    if (!k || g.attributes.aDm) return g;
    const P = g.attributes.position,
      U = g.attributes.uv,
      o = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      v0.fromBufferAttribute(P, i);
      if (M) v0.applyMatrix4(M);
      const q = loc(k, v0.x, v0.y, v0.z);
      let px = q.px,
        py = q.py,
        my = q.my;
      if (k === 'hull' && U && M === null) {
        px = U.getX(i) * 4096;
        py = 2 + U.getY(i) * 1020;
        my = (1 - U.getY(i)) * TAU * 3.3;
      }
      const r = RG[k];
      o[i * 4] = clamp(px, r.x + 0.5, r.x + r.w - 0.5) / 4096;
      o[i * 4 + 1] = clamp(py, r.y + 0.5, r.y + r.h - 0.5) / 2048;
      o[i * 4 + 2] = q.mx;
      o[i * 4 + 3] = my;
    }
    g.setAttribute('aDm', new THREE.BufferAttribute(o, 4));
    if (k[0] !== 'e') face(g);
    return g;
  };
  /* outside is outside: some shapes were wound the wrong way round, which nobody saw as long as they were whole */
  const face = (g) => {
    const P = g.attributes.position,
      I = g.index,
      n = I ? I.count : P.count,
      at = (i) => (I ? I.getX(i) : i);
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(V3());
    let vol = 0;
    for (let i = 0; i < n; i += 3) {
      v1.fromBufferAttribute(P, at(i)).sub(c);
      v2.fromBufferAttribute(P, at(i + 1)).sub(c);
      v3.fromBufferAttribute(P, at(i + 2)).sub(c);
      vol += v1.dot(v2.cross(v3));
    }
    const old = vol < 0 && !g.userData.ok;
    if (old) turn(g);
    /* and the light must fall on it from outside: until now the hull was lit as if the sun shone from below */
    const N = g.attributes.normal;
    if (!N) return;
    let d = 0;
    for (let i = 0; i < n; i += 3) {
      v1.fromBufferAttribute(P, at(i));
      v2.fromBufferAttribute(P, at(i + 1)).sub(v1);
      v3.fromBufferAttribute(P, at(i + 2)).sub(v1);
      d += v2.cross(v3).dot(v4.fromBufferAttribute(N, at(i)));
    }
    if (d < 0) for (let i = 0; i < N.array.length; i++) N.array[i] = -N.array[i];
  };
  const turn = (g) => {
    const I = g.index,
      n = I ? I.count : g.attributes.position.count;
    if (I)
      for (let i = 0; i < n; i += 3) {
        const a = I.getX(i);
        I.setX(i, I.getX(i + 1));
        I.setX(i + 1, a);
      }
    else
      for (const q in g.attributes) {
        const A = g.attributes[q],
          s = A.itemSize;
        for (let i = 0; i < n; i += 3)
          for (let j = 0; j < s; j++) {
            const a = A.array[i * s + j];
            A.array[i * s + j] = A.array[(i + 1) * s + j];
            A.array[(i + 1) * s + j] = a;
          }
      }
  };
  /* the lining and the frames stay inside the skin, and what lies close behind it is torn with it */
  Dm.lin = (g) => {
    const P = g.attributes.position,
      o = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      v0.fromBufferAttribute(P, i);
      const s = clamp(v0.z - Z0, 0.05, 70),
        c = yc(s),
        t = Math.atan2(v0.x, v0.y - c),
        p = Jet.sect(s, t),
        R = Math.hypot(p[0], p[1] - c),
        r = Math.hypot(v0.x, v0.y - c),
        f = r / R;
      if (f > 0.978) {
        P.setXYZ(i, (v0.x / r) * R * 0.978, c + ((v0.y - c) / r) * R * 0.978, v0.z);
      }
      if (f > 0.88) {
        const q = loc('hull', v0.x, v0.y, v0.z);
        o.set([q.px / 4096, q.py / 2048, q.mx, q.my], i * 4);
      }
    }
    /* only small faces near the skin; floors and boxes that run across have nothing to look up */
    for (let i = 0; i + 3 < P.count; i += 4) {
      let bad = 0;
      v0.fromBufferAttribute(P, i);
      for (let j = 0; j < 4; j++) {
        v1.fromBufferAttribute(P, i + j);
        if (!o[(i + j) * 4] || v1.distanceTo(v0) > 1.5 || Math.abs(o[(i + j) * 4 + 1] - o[i * 4 + 1]) > 0.1) bad = 1;
      }
      if (bad) o.fill(0, i * 4, i * 4 + 16);
    }
    P.needsUpdate = !0;
    g.setAttribute('aDm', new THREE.BufferAttribute(o, 4));
  };
  Dm.flat = (g) => {
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = lib().wy(clamp(Math.abs(P.getX(i)), 0, 31.6));
      P.setY(i, y + (P.getY(i) - y) * 0.5);
    }
    P.needsUpdate = !0;
  };
  /* all of the flying aircraft, then all of the wreck */
  Dm.tagJet = () => {
    Jet.root.updateMatrixWorld(!0);
    const inv = new THREE.Matrix4().copy(Jet.root.matrixWorld).invert();
    for (const n in Jet.parts)
      Jet.parts[n].traverse((o) => {
        if (!o.isMesh || !o.material.userData?.dm) return;
        const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld),
          B = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M),
          x = (B.min.x + B.max.x) / 2,
          e = M.elements,
          id = Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) < 1e-4;
        /* the same shape used in two places needs a copy of its own */
        if (o.geometry.attributes.aDm) o.geometry = o.geometry.clone().deleteAttribute('aDm');
        Dm.tag(o.geometry, Dm.key(n, x), o.material === Jet.M.skin && id ? null : M);
      });
  };
  Dm.tagWreck = () => {
    for (const b of Wr.B)
      for (const o of b.meshes || [])
        if (o.material.userData?.dm || o === b.meshes[0]) Dm.tag(o.geometry, Dm.key(b.k, b.c.x));
    for (const b of Wr.B) if (b.inn) b.hull ? Dm.lin(b.inn.geometry) : b.wi !== undefined && Dm.flat(b.inn.geometry);
  };
  /* ---------- what the paint does with it ---------- */
  Dm.VH = `#ifndef USE_INSTANCING
attribute vec4 aDm;
#endif
varying vec4 vDm;varying vec3 vDp;varying float vDu;uniform sampler2D tDm;uniform vec4 uTl;
`;
  Dm.V = `#ifdef USE_INSTANCING
vDm=vec4(-1.);vDp=vec3(0.);vDu=0.;
#else
vDm=aDm;vDp=position;vDu=normal.y;
#ifndef FRG
{float dg=textureLod(tDm,aDm.xy,1.).g;transformed-=normal*dg*dg*.42;}
/* elevators and rudder turn about their hinges. uTl: elevator left, right, rudder */
if(aDm.y>=.75&&aDm.x<.75&&dot(uTl,uTl)>1e-7){float d,a;vec3 k;
 if(aDm.x<.5){float x=aDm.z;d=x>2.115&&x<10.715&&abs(x-6.115)>.018?aDm.w-1.4-(x-2.)*.8-.7*(7.8-(x-2.)*.567):0.;a=position.x<0.?uTl.x:uTl.y;k=vec3(0.,1.,0.);}
 else{float y=aDm.w+2.,z=aDm.z+20.;d=y>4.375&&y<13.095&&abs(y-8.615)>.018?z-(23.5+(y-4.2)*1.18)-.7*(11.36-(y-4.2)*.767):0.;a=uTl.z;k=vec3(1.,0.,0.);}
 if(d>0.){transformed+=k*sin(a)*d;transformed.z-=(1.-cos(a))*d;
#ifdef STANDARD
 vNormal=normalize(vNormal+normalMatrix*vec3(0.,0.,-sin(a)*sign(dot(normal,k))));
#endif
}}
#endif
#endif`;
  Dm.FH = `varying vec4 vDm;varying vec3 vDp;varying float vDu;uniform sampler2D tDm;uniform float uWt,uTw,uVw,uNl;uniform vec4 uBq;vec3 pl(vec3 n,vec3 q,vec3 c){vec3 d=q-vDp;float r=dot(d,d);return c*(.06+.94*max(dot(n,d)*inversesqrt(r),0.))/(r+.35);}
float dRim=0.,dScf=0.,dHgt=0.;
float dmh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dmn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dmh(i),dmh(i+vec2(1,0)),f.x),mix(dmh(i+vec2(0,1)),dmh(i+vec2(1,1)),f.x),f.y);}
vec3 dmb(vec3 N,vec3 P,float h){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);return normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));}
`;
  /* sk: paint (1) or something under it (0) */
  Dm.F =
    `if(vDm.y>=.75&&vDm.x>0.&&vDm.x<.75){/* tail: bare metal along the front edge, the gap at the hinge, the joints between the halves, a dark rubber lip in front of it, black wicks at the end */
 float c0,l,sp,s0,s1,sm;if(vDm.x<.5){sp=vDm.z;c0=7.8-(sp-2.)*.567;l=vDm.w-1.4-(sp-2.)*.8;s0=2.115;s1=10.715;sm=6.115;}else{sp=vDm.w+2.;c0=11.36-(sp-4.2)*.767;l=vDm.z-3.5-(sp-4.2)*1.18;s0=4.375;s1=13.095;sm=8.615;}
 float d=l-.7*c0,aw=fwidth(d)+.002,as=fwidth(sp)+.002,in1=step(s0-.03,sp)*step(sp,s1+.03);
 float ln=(1.-smoothstep(.014,.014+aw,abs(d)))*in1;ln=max(ln,step(-.01,d)*(1.-smoothstep(.012,.012+as,min(min(abs(sp-s0),abs(sp-s1)),abs(sp-sm)))));
 float rb=smoothstep(-.09-aw,-.09,d)*step(d,0.)*in1;diffuseColor.rgb*=1.-.3*rb;
 /* covers of the actuators and ribs of the surface, only just there */float rr=abs(fract((sp-s0)/1.075)-.5)*1.075;diffuseColor.rgb*=1.-.22*(1.-smoothstep(.006,.006+as,rr))*step(.02,d)*in1;
 diffuseColor.rgb*=1.-.86*ln;
 float le=1.-smoothstep(.3,.3+fwidth(l)+.004,l+.02*c0);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.575,.59),le*.9*step(s0-1.6,sp));
 if(l>c0+.012)diffuseColor.rgb=vec3(.03);}` +
    Gr.cut +
    Jx.cut +
    '/*J0*/' +
    Jx.F +
    '/*J1*/' +
    `if(vDm.x>0.){vec4 dm=texture2D(tDm,vDm.xy);if(dm.r+dm.g+dm.b+dm.a>.006){vec2 q=vDm.zw;float n1=dmn(q*6.3),n2=dmn(q*21.),n3=dmn(q*67.),e=dm.r+((n1-.5)*.4+(n2-.5)*.27+(n3-.5)*.11)*smoothstep(.03,.4,dm.r);
 if(dm.r>.1&&e>.5)discard;
 dRim=smoothstep(.2,.44,e)*step(.1,dm.r);dScf=smoothstep(.3,.72,dm.b*(.5+dmn(q*vec2(2.6,38.))*.9+.25*(n3-.5)));
 vec3 al=vec3(.5,.51,.52)*(.66+.6*n2),pr=vec3(.34,.38,.16)*(.75+.5*n2);
 diffuseColor.rgb=mix(diffuseColor.rgb,pr,smoothstep(.1,.24,e)*step(.08,dm.r)*(1.-dRim)*.75);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,dm.b*.35*n1);
 diffuseColor.rgb=mix(diffuseColor.rgb,al,clamp(max(dRim,dScf*.85),0.,1.));
 float so=clamp(dm.a*(.5+.8*n1),0.,1.);diffuseColor.rgb*=1.-.94*so;dRim*=1.-so;
 float dg=texture2D(tDm,vDm.xy,2.).g;dg*=dg;dHgt=-dg*.42+min(dg*3.,.5)*(.035*(n1-.5)+.012*(n2-.5))+dRim*.03*(n2-.3)+dScf*.0025*n3;}}
 #ifndef SKIN
 if(!gl_FrontFacing&&vDm.x>0.&&vDm.y<.499){/* from inside one looks out of the windows */float s=vDp.z+33.,y=vDp.y;vec2 w=vec2(9.);if(abs(y-.42)<.3&&s>4.7&&s<61.){float c=4.9+floor((s-4.9)/.508+.5)*.508;if(min(min(abs(c-8.6),abs(c-17.8)),min(min(abs(c-28.4),abs(c-41.8)),abs(c-57.2)))>.95)w=vec2(s-c,y-.42);}else if(abs(y-3.12)<.3&&s>8.2&&s<22.6){float c=8.4+floor((s-8.4)/.508+.5)*.508;if(abs(c-14.8)>.9)w=vec2(s-c,y-3.12);}vec2 q=abs(w)/vec2(.128,.188);if(pow(q.x,3.2)+pow(q.y,3.2)<1.)discard;}
 #endif
 if(!gl_FrontFacing&&vDm.x>0.){vec2 g=vDm.zw;float fr=smoothstep(.45,.49,abs(fract(g.x/.508)-.5)),st=smoothstep(.43,.49,abs(fract(g.y/.24)-.5));vec3 pr=mix(vec3(.12,.142,.072),vec3(.175,.2,.105),dmn(g*2.));diffuseColor.rgb=mix(pr,vec3(.06,.07,.038),max(fr,st*.7));}`;
  Dm.N = `if(uWt>0.){/* water that the wind drives aft in threads, and drops that stand between them */float k=vDp.z,s=vDu>.5?vDp.x:atan(vDp.x,vDp.y)*3.3;float l=s*2.3,i=floor(l),f=fract(l)-.5+.22*sin(k*1.7+i*3.)+.12*sin(k*5.1+i);float r=fract(sin(i*91.7)*437.6),w=fract(k*.22-uTw*(.5+r)*uVw+r*9.),q=smoothstep(.0,.08,w)*smoothstep(1.,.25,w);float th=smoothstep(.13,.02,abs(f))*q*step(.35,r);vec2 g=vec2(s,k)*7.,c=floor(g);float b=fract(sin(dot(c,vec2(12.9,78.2))+floor(uTw*3.+dmn(c)*9.))*43758.5);float dr=smoothstep(.42,.1,length(fract(g)-.5))*step(.72,b);dHgt+=(th*.011+dr*.006)*uWt*smoothstep(90.,14.,length(vViewPosition));}
dHgt+=jxH;if(dHgt!=0.)normal=dmb(normal,-vViewPosition,dHgt);`;
  /* the lining behind the skin: torn a little wider, with white insulation at the rim */
  Dm.FL = `if(vDm.x>0.){vec4 dm=texture2D(tDm,vDm.xy);if(dm.r+dm.a>.006){vec2 q=vDm.zw;float n1=dmn(q*4.7+9.),n2=dmn(q*17.),e=dm.r+((n1-.5)*.6+(n2-.5)*.3)*smoothstep(.03,.4,dm.r);if(dm.r>.1&&e>.56)discard;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.74,.62)*(.7+.5*n2),smoothstep(.22,.42,e)*step(.1,dm.r));diffuseColor.rgb*=1.-.9*clamp(dm.a*(.5+.8*n1),0.,1.);}}`;
  /* the skin of a wreck has its own cracks, folds and soot. With the seams, the water film and the lamps of the whole aircraft on top it
     grew into a program so large that it brought down the driver of some cards at the very moment of the crash */
  Dm.wire = (s, lin, lite) => {
    s.uniforms.tDm = Dm.U.tDm;
    s.uniforms.uTl = Dm.U.uTl;
    s.uniforms.uWt = Dm.U.uWt;
    s.uniforms.uTw = Dm.U.uTw;
    s.uniforms.uVw = Dm.U.uVw;
    s.uniforms.uNl = Dm.U.uNl;
    s.uniforms.uBq = Dm.U.uBq;
    s.vertexShader = Dm.VH + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + Dm.V);
    if (lin) {
      s.uniforms.uLit = Dm.U.uLit;
      s.fragmentShader =
        Dm.FH +
        s.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + Dm.FL)
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit;',
          )
          .replace('void main() {', 'uniform float uLit;\nvoid main() {');
      return;
    }
    s.fragmentShader =
      Dm.FH +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (lite ? Dm.F.replace(/\/\*J0\*\/[^]*\/\*J1\*\//, 'float jxH=0.,jxR=0.;') : Dm.F))
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\n{float k=max(dRim,dScf);metalnessFactor=mix(metalnessFactor,.82,k);roughnessFactor=mix(roughnessFactor,.4,k);roughnessFactor=clamp(roughnessFactor+jxR,.05,1.);if(uWt>0.){/* a film of water */roughnessFactor=mix(roughnessFactor,.11,uWt*.8);}}',
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (lite ? 'if(dHgt!=0.)normal=dmb(normal,-vViewPosition,dHgt);' : Dm.N))
        /* at night the cabin shines out of its windows, the lamps in the tailplane light the fin */
        .replace(
          lite ? '/**/' : '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
if(uNl>.02&&vDm.x>0.&&gl_FrontFacing){/* what the lamps of the aircraft light on the aircraft itself */vec3 n=normalize(cross(dFdx(vDp),dFdy(vDp))),e=vec3(0.),R=vec3(1.,.05,.03);float sx=vDp.x<0.?-1.:1.;
 if(uBq.x>.001&&abs(vDp.x)<16.)e+=pl(n,vec3(0.,6.1,-8.),R*uBq.x)+pl(n,vec3(0.,-5.2,2.),R*uBq.x);
 if(abs(vDp.x)>14.){e+=pl(n,vec3(sx*33.1,1.9,18.1),(sx<0.?vec3(1.,.07,.04):vec3(.05,1.,.32))*uBq.z);if(uBq.y>0.)e+=pl(n,vec3(sx*33.1,2.1,19.),vec3(.9,.95,1.)*uBq.y);}
 else if(uBq.w>.001&&vDp.z<14.)e+=pl(n,vec3(sx*4.6,-1.5,-11.),vec3(1.,.93,.82)*uBq.w);
 totalEmissiveRadiance+=diffuseColor.rgb*e;}
if(uNl>.02&&vDm.x>0.&&gl_FrontFacing&&abs(vDp.x)<3.5&&vDp.y>0.){float s=vDp.z+33.,y=vDp.y;vec2 w=vec2(9.);float id=0.;if(abs(y-.42)<.3&&s>4.7&&s<61.&&abs(vDp.x)>2.){id=floor((s-4.9)/.508+.5);float c=4.9+id*.508;if(min(min(abs(c-8.6),abs(c-17.8)),min(min(abs(c-28.4),abs(c-41.8)),abs(c-57.2)))>.95)w=vec2(s-c,y-.42);}else if(abs(y-3.12)<.3&&s>8.2&&s<22.6){id=floor((s-8.4)/.508+.5)+200.;float c=8.4+(id-200.)*.508;if(abs(c-14.8)>.9)w=vec2(s-c,y-3.12);}
 vec2 q=abs(w)/vec2(.118,.176);float in1=smoothstep(1.12,.85,pow(q.x,3.2)+pow(q.y,3.2)),h=fract(sin(id*12.99+sign(vDp.x)*7.)*437.5),shd=h<.24?step(w.y,-.05-.12*fract(h*31.)):1.;totalEmissiveRadiance+=vec3(1.,.72,.42)*in1*shd*(.5+.7*fract(h*17.))*uNl;}`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-max(dRim,dScf);\n#endif',
        );
  };
  /* ---------- the map ---------- */
  Dm.init = () => {
    A = Dm.A = new Uint8Array(W * H * 4);
    tex = new THREE.DataTexture(A, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = G.level ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    tex.generateMipmaps = !!G.level;
    tex.anisotropy = G.level ? 8 : 1;
    tex.needsUpdate = !0;
    Dm.U.tDm.value = tex;
  };
  Dm.U.tDm = { value: null };
  Dm.U.uTl = { value: V4() };
  Dm.U.uWt = { value: 0 };
  Dm.U.uTw = { value: 0 };
  Dm.U.uVw = { value: 1 };
  Dm.U.uNl = { value: 0 };
  Dm.U.uBq = { value: new THREE.Vector4() };
  Dm.U.uLit = { value: 0 };
  /* only the squares that changed go to the graphics card */
  Dm.flush = (R) => {
    if (WQ.length) paint();
    if (!any || !tex) return;
    const gl = R.getContext(),
      p = R.properties.get(tex);
    if (!p.__webglTexture) return;
    any = 0;
    R.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W);
    for (let y = 0; y < TY; y++)
      for (let x = 0; x < TX; x++) {
        if (!dirty[y * TX + x]) continue;
        let n = 1;
        while (x + n < TX && dirty[y * TX + x + n]) n++;
        for (let i = 0; i < n; i++) dirty[y * TX + x + i] = 0;
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x * TS);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y * TS);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x * TS, y * TS, n * TS, TS, gl.RGBA, gl.UNSIGNED_BYTE, A);
        x += n - 1;
      }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    if (tex.generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  };
  /* noise from a table: this runs for every dot of every wound */
  const NT = new Float32Array(65536);
  {
    const R = RNG(77);
    const g = Array.from({ length: 4 }, (_, o) => {
      const n = 8 << o,
        a = new Float32Array(n * n);
      for (let i = 0; i < a.length; i++) a[i] = R();
      return [n, a];
    });
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        let v = 0,
          w = 0;
        g.forEach(([n, a], o) => {
          const u = (x / 256) * n,
            t = (y / 256) * n,
            i = Math.floor(u),
            j = Math.floor(t),
            f = u - i,
            h = t - j,
            s = (q) => q * q * (3 - 2 * q),
            p = (i, j) => a[(j % n) * n + (i % n)],
            k = 1 / (1 + o * 0.55);
          v += k * mix(mix(p(i, j), p(i + 1, j), s(f)), mix(p(i, j + 1), p(i + 1, j + 1), s(f)), s(h));
          w += k;
        });
        NT[y * 256 + x] = v / w;
      }
  }
  /* ---------- how much is left: rings of the hull, the box of the wings ---------- */
  const HC = new Float32Array(141 * 24),
    WC = [new Float32Array(68), new Float32Array(68)];
  Dm.ring = (s) => {
    const i = clamp(Math.floor(s * 2), 0, 140) * 24;
    let a = 0;
    for (let k = 0; k < 24; k++) a += Math.min(HC[i + k], 0.43);
    return a / (24 * 0.43);
  };
  Dm.box = (i, x) => clamp(WC[i][clamp(Math.floor(x * 2), 0, 67)], 0, 1);
  Dm.worst = () => {
    let s = -1,
      m = 0;
    for (let i = 6; i < 130; i++) {
      const r = (Dm.ring(i / 2) + Dm.ring(i / 2 + 0.5)) / 2;
      if (r > m) {
        m = r;
        s = i / 2 + 0.25;
      }
    }
    return [s, m];
  };
  /* ---------- one wound ----------
     q: from loc(). r: metres. h: torn open (0..1), d: dent depth (m), b: scraped, a: burnt, ex,ey: drawn out by so much (m on the skin), sd: seed */
  /* sin(pi u) for u from 0 to 1, as a series around the middle: exact to 1e-15 */
  const arch = (u) => {
      const x = (u - 0.5) * Math.PI,
        z = x * x;
      return 1 - z * (1 / 2 - z * (1 / 24 - z * (1 / 720 - z * (1 / 40320 - z * (1 / 3628800 - z * (1 / 479001600 - z * (1 / 87178291200 - z * (1 / 20922789888000 - z / 6402373705728000))))))));
    },
    /* exp(-x) for x from 0 to 10, a series for the 32nd part, squared five times: exact to 1e-10 */
    fade = (x) => {
      const u = x / 32;
      let y = 1 - u * (1 - u * (1 / 2 - u * (1 / 6 - u * (1 / 24 - u * (1 / 120 - u * (1 / 720 - u * (1 / 5040 - u * (1 / 40320 - u / 362880))))))));
      y *= y;
      y *= y;
      y *= y;
      y *= y;
      return y * y;
    };
  const PK = [];
  /* what a wound looks like round its hole (bent, scraped, burnt) is only paint. Ten may open in one picture: the holes are cut at once,
     the paint follows in the next pictures, a millisecond or two each. A big one goes on row by row in the next picture where this one stopped */
  const WQ = [];
  let wq = 0;
  const paint = () => {
    const t = performance.now(),
      lim = Math.min(8, 1.5 + (WQ.length - wq) * 0.02);
    do {
      const w = WQ[wq];
      if ((w[3] = wound(w[0], w[1], w[2], 2, w[3])) < 0) wq++;
    } while (wq < WQ.length && performance.now() - t < lim);
    if (wq >= WQ.length) WQ.length = wq = 0;
    else if (wq > 200) WQ.splice(0, wq), (wq = 0);
  };
  /* part: 0 all of it, 1 only the hole and what is counted, 2 only the paint round it: some rows from row at on, answers where to go on or -1 */
  const wound = (q, r, o, part = 0, at = 0) => {
    const h = part === 2 ? 0 : o.h || 0,
      d = part === 1 ? 0 : Math.min(1, (o.d || 0) / 0.42),
      b = part === 1 ? 0 : o.b || 0,
      a = part === 1 ? 0 : o.a || 0,
      ex = o.ex || 0,
      ey = o.ey || 0,
      L2 = ex * ex + ey * ey,
      sd = o.sd | 0,
      rg = RG[q.k],
      m = r * (o.a > 0.3 ? 3.1 : o.b || o.d ? 2.3 : 1.6),
      sx = q.sx * K,
      sy = q.sy * K,
      px = q.px * K,
      py = q.py * K,
      x0 = Math.max(rg.x * K, Math.floor(px + Math.min(0, ex) * sx - m * sx)),
      x1 = Math.min((rg.x + rg.w) * K - 1, Math.ceil(px + Math.max(0, ex) * sx + m * sx)),
      hull = q.k === 'hull',
      Y0 = Math.floor(py + Math.min(0, ey) * sy - m * sy) + at,
      Yz = Math.ceil(py + Math.max(0, ey) * sy + m * sy),
      Y1 = part === 2 ? Math.min(Yz, Y0 + Math.ceil(4000 / Math.max(1, x1 - x0))) : Yz,
      yb = rg.y * K,
      yh = rg.h * K,
      ar = 1 / (sx * sy);
    let cnt = 0,
      hs = 0;
    PK.length = 0;
    const wi = q.k === 'wL' ? 0 : q.k === 'wR' ? 1 : -1;
    /* a big wound is a hundred thousand dots, and ten of them may open in one picture. So what is the same for a whole row, or for a whole
       plate, is worked out once, and sine and power are written out: the same dots to the last digit that a map of bytes can hold */
    const m2 = m * m * (1 + 1e-12),
      s37 = sd * 37,
      s59 = sd * 59,
      s17 = sd * 17,
      s23 = sd * 23,
      kR = 3.3 / Math.max(1, q.R);
    for (let y = Y0; y <= Y1; y++) {
      let yy = y - yb;
      if (yy < 0 || yy >= yh) {
        if (!hull) continue;
        yy = ((yy % yh) + yh) % yh;
      }
      const Y = (y + 0.5 - py) / sy,
        /* on the hull the map runs the other way round */ my = q.my + (hull ? -Y : Y),
        r1 = ((my * 41 + s37) | 0) & 255,
        r2 = ((my * 113 + s17) | 0) & 255,
        jy = Math.floor(my / 0.24),
        Yy = Y * ey,
        row = (yy + yb) * W;
      let lc = NaN,
        c = 0;
      for (let x = x0; x <= x1; x++) {
        const X = (x + 0.5 - px) / sx,
          t = L2 > 1e-6 ? clamp((X * ex + Yy) / L2, 0, 1) : 0,
          dx = X - t * ex,
          dy = Y - t * ey,
          ds = dx * dx + dy * dy;
        if (ds > m2) continue;
        const di = Math.sqrt(ds);
        if (di > m) continue;
        const mx = q.mx + X,
          n = NT[(r1 << 8) + (((mx * 41 + s59) | 0) & 255)],
          n2 = NT[(r2 << 8) + (((mx * 113 + s23) | 0) & 255)],
          cx = Math.floor(mx / 0.508);
        /* it tears along frames and stringers */
        if (cx !== lc) c = hashI((lc = cx), jy, sd);
        const e = di / (r * (0.46 + 0.62 * n + 0.22 * n2 + 0.32 * c) * (L2 > 0 ? 0.6 + 0.8 * arch(clamp(t * 0.86 + 0.07, 0, 1)) : 1)),
          i = (row + x) * 4;
        if (h) {
          const v = clamp((1.3 - e) / 0.6, 0, 1) * 255 * h;
          if (v > A[i]) {
            if (A[i] < 128 && v >= 128) {
              cnt++;
              if (PK.length < 72) PK.push(mx, my);
              else if (Math.random() < 36 / cnt) {
                const w = ((Math.random() * 36) | 0) * 2;
                PK[w] = mx;
                PK[w + 1] = my;
              }
              if (hull) {
                hs += ar * kR;
                HC[clamp(Math.floor(mx * 2), 0, 140) * 24 + ((((((my / 3.3 / TAU) * 24) | 0) % 24) + 24) % 24)] += ar * kR;
              } else if (wi >= 0) {
                const C = lib().lin(clamp(mx, 2.4, 31.6), 2),
                  u = my / C;
                if (u > 0.12 && u < 0.66) WC[wi][clamp(Math.floor(mx * 2), 0, 67)] += ar / (0.5 * 0.54 * C);
              }
            }
            A[i] = v;
          }
        }
        if (d) {
          const w = di / r,
            z = 1 - di / m,
            v = Math.sqrt(d * fade(w * w * 0.95) * (0.82 + 0.36 * n) * z * z * (3 - 2 * z)) * 255 + Math.random() - 0.5;
          if (v > A[i + 1]) A[i + 1] = v;
        }
        if (b) {
          const v = b * clamp((2 - e) / 1.3, 0, 1) * (0.45 + 0.75 * n2) * 255;
          if (v > A[i + 2]) A[i + 2] = v;
        }
        if (a) {
          const v = a * clamp((2.9 - e) / 2.3, 0, 1) * 255;
          if (v > A[i + 3]) A[i + 3] = v;
        }
      }
    }
    /* cracks run on from the edge, along the rows of rivets */
    if (h > 0.5 && r > 0.14) {
      const n = 2 + ((hashI(sd, 1, 9) * 5) | 0);
      for (let k = 0; k < n; k++) {
        const u = hashI(sd, k, 21),
          al = hashI(sd, k, 22) < 0.5,
          sg = hashI(sd, k, 23) < 0.5 ? -1 : 1,
          l = r * (0.7 + 2.1 * hashI(sd, k, 24)),
          gx = px + (ex * u + (al ? sg * r * 0.7 : (u - 0.5) * r)) * sx,
          gy = py + (ey * u + (al ? (u - 0.5) * r : sg * r * 0.7)) * sy,
          st = Math.ceil(l * (al ? sx : sy));
        let j = 0;
        for (let s = 0; s < st; s++) {
          if (((s + k * 7) & 7) === 0) j += (hashI(sd + k, s, 25) - 0.5) * 3;
          const x = Math.round(al ? gx + sg * s : gx + j),
            y = Math.round(al ? gy + j : gy + sg * s);
          let yy = y - yb;
          if (yy < 0 || yy >= yh) {
            if (!hull) continue;
            yy = ((yy % yh) + yh) % yh;
          }
          if (x < rg.x * K || x >= (rg.x + rg.w) * K) continue;
          const i = ((yy + yb) * W + x) * 4,
            v = 168 * (1 - s / st) + 70;
          if (v > A[i]) A[i] = v;
          mark(x, yy + yb, x, yy + yb);
        }
      }
    }
    if (hs > 0.002) {
      Dm.hA = (Dm.hA || 0) + hs;
      Dm.HL.push([q.mx + ex / 2, q.my - ey / 2, hs]);
      if (Dm.HL.length > 24) {
        Dm.HL.sort((a, b) => b[2] - a[2]);
        Dm.HL.length = 16;
      }
    }
    if (hull && (Y0 < yb || Y1 >= yb + yh)) mark(x0, yb, x1, yb + yh - 1);
    else mark(x0, Math.max(Y0, yb), x1, Math.min(Y1, yb + yh - 1));
    if (part === 2) return Y1 < Yz ? at + Y1 - Y0 + 1 : -1;
    return cnt * ar;
  };
  const mark = (x0, y0, x1, y1) => {
    for (let y = Math.floor(y0 / TS); y <= Math.floor(y1 / TS); y++)
      for (let x = Math.floor(x0 / TS); x <= Math.floor(x1 / TS); x++) dirty[y * TX + x] = used[y * TX + x] = 1;
    any = 1;
  };
  /* ---------- flaps of skin that stay hanging at the edge of a hole ---------- */
  const NP = 640,
    PT = [];
  let pm = null,
    pi = 0;
  const petals = () => {
    const g = new THREE.PlaneGeometry(1, 1, 3, 5),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i) + 0.5,
        w = 1 - 0.72 * Math.pow(v, 1.4) + Math.sin(v * 9 + u * 5) * 0.08,
        a = v * v * 1.5;
      p.setXYZ(i, u * w + v * 0.12, Math.sin(a) / 1.5, -(1 - Math.cos(a)) / 1.5 + Math.sin(u * 7 + v * 4) * 0.035);
    }
    g.computeVertexNormals();
    const h = g.toNonIndexed();
    h.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(new Float32Array(h.attributes.position.count * 3).fill(1), 3),
    );
    h.setAttribute('iU', new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4));
    pm = new THREE.InstancedMesh(h, Sh.k.s0.m.material, NP);
    pm.setColorAt(0, COL('#ffffff'));
    pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pm.frustumCulled = !1;
    pm.castShadow = pm.receiveShadow = !0;
    pm.count = 0;
    G.scene.add(pm);
  };
  const GR = COL('#aeb4b8'),
    WT = COL('#ffffff');
  const petal = (q, r, o) => {
    if (!pm || r < 0.16) return;
    const n = Math.round(clamp(r * 24, 4, 20)),
      ex = o.ex || 0,
      ey = q.k === 'hull' ? -(o.ey || 0) : o.ey || 0;
    for (let i = 0; i < n; i++) {
      const a = ((i + Math.random() * 0.8) / n) * TAU,
        t = Math.random(),
        rr = r * (0.8 + Math.random() * 0.3),
        kx = Math.cos(a) * rr + ex * t,
        ky = Math.sin(a) * rr + ey * t;
      back(q.k, q.mx + kx, q.my + ky * (q.k === 'hull' ? 3.3 / q.R : 1), v0);
      back(q.k, q.mx + ex * t, q.my + ey * t, v1);
      norm(q.k, q.mx + kx, q.my + ky, v2);
      v3.copy(v1).sub(v0);
      v3.addScaledVector(v2, -v3.dot(v2)).normalize();
      /* the flap lies across the edge and is bent in (now and then out) */
      const b = (Math.random() < 0.72 ? -1 : 1) * (0.5 + Math.random() * 0.9);
      v4.copy(v3).multiplyScalar(Math.cos(b)).addScaledVector(v2, Math.sin(b)).normalize();
      v3.crossVectors(v4, v2).normalize();
      v2.crossVectors(v3, v4);
      const l = r * (0.22 + Math.random() * 0.4),
        w = r * (0.24 + Math.random() * 0.34),
        P = PT[pi] || (PT[pi] = { m: new THREE.Matrix4() });
      P.m
        .makeBasis(v3, v4, v2)
        .scale(v1.set(w, l, l))
        .setPosition(v0);
      P.k = q.k;
      P.x = q.mx + kx;
      P.y = q.my;
      const U = pm.geometry.attributes.iU,
        hu = q.k === 'hull';
      U.setXYZW(pi, hu ? P.x / LEN : 0.3, hu ? 1 - (q.my + ky) / 3.3 / TAU : 0.9, w, 0);
      U.needsUpdate = !0;
      pm.setColorAt(pi, hu ? WT : GR);
      pm.instanceColor.needsUpdate = !0;
      P.b = null;
      pi = (pi + 1) % NP;
      pm.count = Math.max(pm.count, PT.length);
    }
  };
  /* which piece of the wreck a place belongs to */
  const bodyOf = (k, x) => {
    if (k === 'hull') {
      const F = Wr.fus;
      for (let i = F.length - 1; i >= 0; i--) if (x + Z0 >= F[i].z0) return F[i];
      return F[0];
    }
    if (k[0] === 'w') {
      const X = [9.2, 16.4, 22.2, 27.4, 99],
        i = X.findIndex((v) => x < v);
      return Wr.by('w' + k[1] + i);
    }
    if (k[0] === 's') return Wr.by('st' + k[1]) || Wr.by('s' + k[1]) || null;
    if (k === 'fin') return Wr.by('finL');
    return Wr.by(k);
  };
  /* ---------- the wound with all that comes of it ----------
     k: region, p: place in aircraft axes, r: size, o: as for wound, plus v: the skin's speed, c: body it sits on (null: the flying aircraft), q: no pieces */
  let sdN = 1;
  Dm.hit = (k, p, r, o = {}) => {
    /* in the fighter and as Zero there is no 747: what blows up near him used to hole the hull that nobody sees, and its whole cabin came out (24.47) */
    if (!A || !k || Fj.on) return 0;
    const q = loc(k, p.x, p.y, p.z);
    o.sd ??= sdN = (sdN * 48271 + 11) % 65521;
    Dm.J.length = Dm.n;
    Dm.J.push([k, p.x, p.y, p.z, r, { h: o.h, d: o.d, b: o.b, a: o.a, ex: o.ex, ey: o.ey, sd: o.sd }]);
    Dm.n++;
    const now = !(o.d || o.b || o.a),
      ar = o.h || now ? wound(q, r, o, now ? 0 : 1) : 0;
    if (!now) WQ.push([{ ...q }, r, { d: o.d, b: o.b, a: o.a, ex: o.ex, ey: o.ey, sd: o.sd }, 0]);
    if (o.h > 0.5) {
      Dm.open++;
      if (k === 'hull') Dm.hole = 1;
      petal(q, r, o);
    }
    if (ar > 0.004 && !o.q) fly(q, ar, o);
    return ar;
  };
  /* the skin that was there: pieces with the very paint of the place, stuffing, ribs, crumbs */
  const toW = (c, l, o) =>
    c ? o.copy(l).sub(c.c).applyQuaternion(c.q).add(c.p) : o.copy(l).applyQuaternion(S.q).add(S.pos);
  const fly = (q, ar, o) => {
    const c = o.c,
      n = Math.min(PK.length / 2, Math.ceil(ar * 5 + Math.random() * 1.4), 22),
      hu = q.k === 'hull',
      vel = o.v || (c ? c.v : S.vel),
      kv = o.k ?? 6;
    for (let i = 0; i < n; i++) {
      const j = ((Math.random() * PK.length) / 2) | 0,
        mx = PK[j * 2],
        my = PK[j * 2 + 1];
      back(q.k, mx, my, v0);
      norm(q.k, mx, my, v1).applyQuaternion(c ? c.q : S.q);
      toW(c, v0, v2);
      const u = 0.55 + Math.random() * 0.45,
        s = Math.sqrt(ar / n) * (0.5 + Math.random() * 0.9);
      Sh.add(
        's' + ((Math.random() * 6) | 0),
        { x: v2.x + v1.x * 0.3, y: v2.y + v1.y * 0.3, z: v2.z + v1.z * 0.3 },
        {
          x: vel.x * u + v1.x * kv * (0.4 + Math.random()) + (Math.random() - 0.5) * kv,
          y: vel.y * u + v1.y * kv * (0.4 + Math.random()) + (Math.random() - 0.2) * kv * 0.7,
          z: vel.z * u + v1.z * kv * (0.4 + Math.random()) + (Math.random() - 0.5) * kv,
        },
        { s: clamp(s, 0.12, 1.5), c: hu ? undefined : GR, w: 14, uv: hu ? [mx / LEN, 1 - my / 3.3 / TAU] : null },
      );
      if (i === 0) {
        v3.copy(vel).multiplyScalar(0.7).addScaledVector(v1, 4);
        Gt.burst('skin', v2, v3, Math.min(260, 14 + ar * 90), 5 + kv, { r: 0.4 + Math.sqrt(ar) * 0.5 });
        if (hu && ar > 0.15) {
          Sh.bits('insul', v2, v3, Math.min(5, 1 + ar * 1.6) | 0, kv, { r: 0.6 });
          if (Math.random() < 0.6) Sh.bits('rib', v2, v3, 1 + (ar > 1 ? 1 : 0), kv, { r: 0.6 });
        }
        Sh.bits('cable', v2, v3, Math.random() < ar ? 1 : 0, kv, { r: 0.5 });
      }
    }
  };
  /* splinters from something that blew up beside it. at: aircraft axes, R: how far they reach, n: how many */
  Dm.pepper = (at, R, n, o = {}) => {
    let c = 0;
    for (let i = 0; i < n * 3 && c < n; i++) {
      v0.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      /* walk outwards until it meets the skin */
      const st = 0.5;
      for (let d = 0.6; d < R; d += st) {
        const x = at.x + v0.x * d,
          y = at.y + v0.y * d,
          z = at.z + v0.z * d,
          s = z - Z0;
        let k = null;
        if (s > 1 && s < 69 && Math.abs(x) < 3.4) {
          const t = Math.atan2(x, y - yc(s)),
            p = Jet.sect(s, t);
          if (Math.hypot(x, y - yc(s)) < Math.hypot(p[0], p[1] - yc(s))) k = 'hull';
        }
        const X = Math.abs(x);
        if (!k && X > 3.2 && X < 31) {
          const L = LE(X),
            C = lib().lin(X, 2);
          if (z > L && z < L + C && Math.abs(y - lib().wy(X)) < 0.6) k = x < 0 ? 'wL' : 'wR';
        }
        if (!k) continue;
        const a = Math.pow(Math.random(), 2.4);
        Dm.hit(k, v1.set(x, y, z), 0.05 + a * (o.r || 0.3), {
          h: 1,
          d: 0.04 + a * 0.12,
          b: 0.5,
          a: o.a ?? 0.35,
          k: 4,
          v: o.v,
        });
        c++;
        break;
      }
    }
    return c;
  };
  /* ---------- feelers all over the flying aircraft: whatever touches something is torn just there ---------- */
  let FS = null;
  const feel = () => {
    FS = [];
    const add = (k, pk, x, y, z) => FS.push({ k, pk, p: V3(x, y, z), t: -9, e: 0 });
    for (let s = 0.6; s < 69.5; s += s < 8 ? 1.4 : 2.6)
      for (let i = 0; i < 12; i++) {
        const p = Jet.sect(s, (i / 12) * TAU);
        add('hull', s < 24 ? 'fusF' : s < 48 ? 'fusM' : 'fusA', p[0], p[1], s + Z0);
      }
    for (const g of [-1, 1])
      for (let x = 3.6; x < 33.1; x += 1.05) {
        const c = lib().lin(Math.min(x, 31.6), 2),
          pk = (x < 16.4 ? 'wi' : 'wo') + (g < 0 ? 'L' : 'R');
        for (const u of [0, 0.3, 0.65, 1])
          add(
            g < 0 ? 'wL' : 'wR',
            pk,
            g * x,
            lib().wy(x) + Math.max(0, x - 31.6) * 1.2,
            LE(x) + u * c * (x > 31.6 ? 0.5 : 1),
          );
      }
    for (const g of [-1, 1])
      for (let x = 1.5; x < 11; x += 1.3)
        for (const u of [0.05, 0.5, 0.95])
          add(g < 0 ? 'sL' : 'sR', g < 0 ? 'stL' : 'stR', g * x, 2 + x * 0.12, 27.4 + x * 0.62 + u * (8 - x * 0.45));
    for (let y = 4; y < 14; y += 1.25)
      for (const u of [0.05, 0.5, 0.95]) add('fin', 'fin', 0, y, 23 + (y - 3) * 0.92 + u * (11.5 - (y - 3) * 0.7));
    Jet.eng.forEach((e, i) => {
      for (const z of [-3, 0])
        for (let a = 0; a < 6; a++)
          add(
            'e' + (i + 1),
            'e' + (i + 1),
            e.x + Math.sin(a * 1.047) * 1.45,
            e.y + Math.cos(a * 1.047) * 1.45,
            e.z + z,
          );
    });
  };
  let nT = 0;
  Dm.feel = (dt) => {
    if (!FS) feel();
    if (!(dt > 0) || S.pos.y > 1250) return;
    /* anything near at all? */
    if ((nT -= dt) > 0) return;
    let nr = 0;
    for (const [x, z] of [
      [0, 0],
      [0, -32],
      [0, 34],
      [-30, 14],
      [30, 14],
      [-15, 0],
      [15, 0],
    ]) {
      v0.set(x, 0, z).applyQuaternion(S.q).add(S.pos);
      if (City.top(v0.x, v0.z) > v0.y - 14) nr = 1;
    }
    if (!nr) {
      nT = 0.08;
      return;
    }
    const e = m4.makeRotationFromQuaternion(S.q).elements,
      iq = q0.copy(S.q).invert();
    /* the wind of the wall over the skin, in aircraft axes */
    const rel = v3.copy(S.vel).negate().applyQuaternion(iq);
    let c = 0;
    for (const f of FS) {
      if (c > 9 || G.t - f.t < 0.05) continue;
      const P = Jet.parts[f.pk].userData;
      if (!P.on) continue;
      const p = f.p;
      if (f.k[0] === 'w' && Math.abs(p.x) > S.cut[p.x < 0 ? 0 : 1]) continue;
      const fy = p.x && f.k[0] === 'w' ? S.fx * Math.pow(Math.max(0, Math.abs(p.x) - 3.2) / 29, 2) : 0,
        x = S.pos.x + e[0] * p.x + e[4] * (p.y + fy) + e[8] * p.z,
        y = S.pos.y + e[1] * p.x + e[5] * (p.y + fy) + e[9] * p.z,
        z = S.pos.z + e[2] * p.x + e[6] * (p.y + fy) + e[10] * p.z;
      if (y < GY + 0.2) continue;
      const h = City.hit(x, y, z) || (Bd.L.length && Bd.hitAt(x, y, z));
      if (!h) continue;
      f.t = G.t;
      f.e++;
      c++;
      const sp = clamp(S.V / 120, 0.25, 1.6),
        r = (0.2 + Math.random() * 0.32 + Math.min(0.5, f.e * 0.07)) * sp;
      let ex = 0,
        ey = 0;
      /* drawn out the way the wall runs past */
      const l = (0.6 + Math.random() * 1.7) * sp;
      if (f.k === 'hull') {
        ex = clamp(rel.z / 120, -1, 1) * l;
        ey =
          -clamp(
            (rel.x * Math.cos(Math.atan2(p.x, p.y + 0.25)) - rel.y * Math.sin(Math.atan2(p.x, p.y + 0.25))) / 120,
            -1,
            1,
          ) * l;
      } else if (f.k[0] === 'w' || f.k[0] === 's') ey = clamp(rel.z / 120, -1, 1) * l * 0.7;
      else if (f.k === 'fin') ex = clamp(rel.z / 120, -1, 1) * l;
      Dm.hit(f.k, p, r, { h: Math.random() < 0.82 ? 1 : 0, d: 0.12 + 0.3 * Math.random() * sp, b: 0.95, ex, ey, k: 9 });
    }
    if (c) {
      S.touchT = G.t;
      Dm.judge();
    }
  };
  /* does what is left still hold? */
  Dm.judge = () => {
    if (!S.alive || G.t - (Dm.jt || -1) < 0.1) return;
    Dm.jt = G.t;
    const g = clamp(Math.abs(S.g || 1), 0.8, 6);
    for (const i of [0, 1]) {
      const kO = i ? 'woR' : 'woL',
        kI = i ? 'wiR' : 'wiL';
      for (let x = 30; x > 3; x -= 0.5) {
        if (x > S.cut[i] - 0.4) continue;
        const on = Jet.parts[x < 16.4 ? kI : kO].userData.on;
        if (!on) continue;
        const b = Dm.box(i, x),
          /* the nearer the root, the more it has to carry */ need = 0.86 - 0.16 * (g - 1) * (1 - x / 40);
        if (b > Math.max(0.35, need)) {
          const pt = V3((i ? 1 : -1) * x, lib().wy(x), LE(x) + 3)
            .applyQuaternion(S.q)
            .add(S.pos);
          if (x > 17.2) S.clip(i, x, pt, V3(0, 1, 0));
          else S.lose?.(x < 16.4 ? kI : kO, pt, V3(0, 1, 0), S.vel);
          break;
        }
      }
    }
    const [s, m] = Dm.worst();
    if (m > 0.78 - 0.07 * (g - 1) && s > 7 && s < 62) S.snap2?.(s);
  };
  /* ---------- the wreck: whatever slides, strikes or is struck loses its skin right there ---------- */
  let bud = 0;
  Dm.rub = (b, l, n, vn, sp, h) => {
    if (bud > 7) return;
    const k = b.dk || (b.dk = Dm.key(b.k, b.c.x));
    if (!k) return;
    b.dE = (b.dE || 0) + (Math.max(0, -vn) * 2.2 + sp * 0.13) * h;
    if (b.dE < 0.16) return;
    const E = Math.min(1.6, b.dE);
    b.dE = 0;
    bud++;
    v1.copy(l);
    /* contacts are only felt at a few corners; the skin between them touches just as well */
    if (b.hull) {
      v1.z = b.z0 + (0.03 + 0.94 * Math.random()) * b.L;
      const c = yc(v1.z - Z0);
      let a;
      if (Math.abs(l.x) + Math.abs(l.y - c) < 0.5) a = Math.random() * TAU;
      else a = Math.atan2(l.x, l.y - c) + (Math.random() - 0.5) * 1.1;
      const p = Jet.sect(clamp(v1.z - Z0, 0.05, 70), a);
      v1.x = p[0];
      v1.y = p[1];
    } else if (b.wi !== undefined) {
      const X = clamp(Math.abs(l.x) + (Math.random() - 0.5) * b.x[0] * 1.6, 2.6, 33);
      v1.x = Math.sign(b.c.x) * X;
      v1.z = LE(X) + Math.random() * lib().lin(Math.min(X, 31.6), 2);
    } else v1.set(l.x + (Math.random() - 0.5) * 2, l.y + (Math.random() - 0.5), l.z + (Math.random() - 0.5) * 3);
    q0.copy(b.q).invert();
    v2.copy(b.v).applyQuaternion(q0);
    const hard = clamp(-vn / 26, 0, 1),
      L = clamp(sp / 90, 0, 1.4) * (0.5 + Math.random() * 1.6);
    let ex = 0,
      ey = 0;
    if (k === 'hull') {
      ex = -clamp(v2.z / 80, -1, 1) * L;
      ey = (Math.random() - 0.5) * 0.3 * L;
    } else if (k[0] === 'w' || k[0] === 's') ey = -clamp(v2.z / 80, -1, 1) * L * 0.6;
    Dm.hit(k, v1, 0.12 + (0.16 + 0.5 * hard) * Math.random() * E + 0.1 * hard, {
      h: Math.random() < 0.4 + 0.5 * hard ? 1 : 0,
      d: 0.08 + 0.3 * hard * Math.random(),
      b: 0.9,
      a: b.burn > 0.2 ? 0.6 : 0,
      ex,
      ey,
      c: b,
      k: 3 + sp * 0.05,
    });
  };
  /* a place that is hit hard by something: shrapnel, a beam, a pole */
  Dm.gash = (k, p, r, o = {}) => Dm.hit(k, p, r, { h: 1, d: 0.25, b: 0.9, ...o });
  /* ---------- every frame ---------- */
  const ma = new THREE.Matrix4();
  Dm.step = (dt) => {
    bud = Math.max(0, bud - (dt > 0 ? 3 : 0));
  };
  Dm.draw = (R) => {
    Dm.flush(R);
    if (pm && pm.count) {
      const a = pm.instanceMatrix.array,
        fl = S.alive,
        V = fl ? !Dm.hide : Wr.on;
      pm.visible = V;
      if (V) {
        for (let i = 0; i < PT.length; i++) {
          const P = PT[i];
          let M = null;
          if (fl) {
            const k = P.k,
              n =
                k === 'hull'
                  ? P.x < 24
                    ? 'fusF'
                    : P.x < 48
                      ? 'fusM'
                      : 'fusA'
                  : k[0] === 'w'
                    ? (P.x < 16.4 ? 'wi' : 'wo') + k[1]
                    : k[0] === 's'
                      ? 'st' + k[1]
                      : k,
              p = Jet.parts[n];
            if (p && p.userData.on && p.visible && !(k[0] === 'w' && P.x > S.cut[k === 'wL' ? 0 : 1])) {
              M = Jet.root.matrixWorld;
              if (k[0] === 'w') {
                ma.copy(P.m);
                ma.elements[13] +=
                  (S.fx + (k === 'wL' ? -1 : 1) * (S.fa || 0)) * Math.pow(Math.max(P.x - 3.2, 0) / 29, 2);
                ma.premultiply(M).toArray(a, i * 16);
                continue;
              }
            }
          } else {
            const b = P.b || (P.b = bodyOf(P.k, P.x));
            if (b && b.on && !b.shat && !b.pul && Math.abs(b.cr || 0) < 0.25) M = b.g.matrixWorld;
          }
          if (M) ma.multiplyMatrices(M, P.m).toArray(a, i * 16);
          else a.fill(0, i * 16, i * 16 + 16);
        }
        pm.instanceMatrix.clearUpdateRanges?.();
        pm.instanceMatrix.needsUpdate = !0;
      }
    }
    inner();
  };
  /* ---------- through a hole one sees what is behind it ---------- */
  Dm.make = () => {
    Dm.init();
    petals();
  };
  let inn = null;
  Dm.prep = () => {
    inner(1);
    if (inn) inn.visible = !1;
  };
  const inner = (pre) => {
    const on = pre === 1 || S.alive && (Dm.open > 0 || Wk.on) && !Ct.on && !Wr.on;
    if (!on) {
      if (inn) inn.visible = !1;
      return;
    }
    if (!inn) {
      inn = new THREE.Group();
      Jet.root.add(inn);
      const fm = Jet.lib.patch(
        new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide }),
        !0,
      );
      for (const b of Wr.B) {
        if (!b.inn || !(b.hull || b.wi !== undefined)) continue;
        const o = new THREE.Mesh(b.inn.geometry, b.hull ? b.inn.material : fm);
        o.frustumCulled = !1;
        o.receiveShadow = !0;
        o.userData.b = b;
        inn.add(o);
      }
    }
    inn.visible = !0;
    for (const o of inn.children) {
      const b = o.userData.b,
        k = b.hull ? (b.F < 6 ? 'fusF' : b.F < 13 ? 'fusM' : 'fusA') : (b.wi < 2 ? 'wi' : 'wo') + b.k[1];
      o.visible = Jet.parts[k].userData.on && (b.hull ? !!(Dm.hole || Wk.on) : !0) && !(k === 'fusF' && Dm.pit);
    }
  };
  /* ---------- back to new, or back to how it was at a certain moment ---------- */
  const clean = () => {
    WQ.length = wq = 0;
    if (!A) return;
    for (let y = 0; y < TY; y++)
      for (let x = 0; x < TX; x++) {
        const t = y * TX + x;
        if (!used[t]) continue;
        used[t] = 0;
        dirty[t] = 1;
        any = 1;
        for (let r = 0; r < TS; r++) A.fill(0, ((y * TS + r) * W + x * TS) * 4, ((y * TS + r) * W + (x + 1) * TS) * 4);
      }
    HC.fill(0);
    WC[0].fill(0);
    WC[1].fill(0);
    PT.length = 0;
    pi = 0;
    if (pm) pm.count = 0;
    Dm.open = Dm.hole = Dm.hA = 0;
    Dm.wh = [0, 0];
    Dm.HL.length = 0;
    if (FS)
      for (const f of FS) {
        f.t = -9;
        f.e = 0;
      }
  };
  Dm.reset = () => {
    clean();
    Dm.J.length = 0;
    Dm.n = 0;
  };
  Dm.to = (n) => {
    n = Math.max(0, Math.min(Dm.J.length, Math.trunc(n) || 0));
    if (n === Dm.n) return;
    let i = Dm.n;
    if (n < i) {
      clean();
      i = 0;
    }
    for (; i < n && i < Dm.J.length; i++) {
      const j = Dm.J[i],
        q = loc(j[0], j[1], j[2], j[3]);
      wound(q, j[4], j[5]);
      if (j[5].h > 0.5) {
        Dm.open++;
        if (j[0] === 'hull') Dm.hole = 1;
        petal(q, j[4], j[5]);
      }
    }
    Dm.n = n;
  };
}
