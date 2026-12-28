/* The airframe as a breakable structure: about 45 rigid pieces held by joints that bend, tear and snap,
   with fuselage barrels that fold up from the end that hits. */
const Wr = { on: !1, B: [], J: [], U: { uWT: { value: 0 }, uCut: { value: new THREE.Vector4() } } };
{
  const LIB = () => Jet.lib,
    rn = () => Math.random() - 0.5,
    H = 1 / 900;
  /* ---------- shader patch: folding, flattening, ragged holes, bare structure on the inside ---------- */
  const VS = `#ifdef FRG
/* which piece a corner belongs to, how the torn edge is bent (w: 1 on the edge), where every piece has got to */
attribute float aF;attribute vec4 aJ;uniform mat4 uB[NPC];varying float vEd;
#endif
#ifdef DUM
attribute vec4 aP;uniform vec4 uDm;
#endif
uniform vec4 uC0,uC1,uK0,uK1;varying vec3 vRt;varying float vFold;
#ifdef SKIN
attribute vec3 aE;varying vec3 vE;
#endif
float wh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
/* uC0: front z, length, crush (+ from the front, - from the back), seed. uC1: flattening direction, plane, amount */
void wreck(inout vec3 p){
#ifdef DUM
 if(aP.z>.5){float a=uDm.x*(.72+.5*aP.w);if(aP.z>1.5){vec2 o=vec2(aP.x+.61,aP.y-.02),q=p.yz-o;float b=uDm.x*.6,c=cos(b),s=sin(b);p.yz=o+vec2(c*q.x+s*q.y,c*q.y-s*q.x);}vec2 q=p.yz-aP.xy;float c=cos(a),s=sin(a);p.yz=aP.xy+vec2(c*q.x+s*q.y,c*q.y-s*q.x);p.x+=uDm.y*(p.y-aP.x);}
#endif
 vRt=p;vFold=0.;float a=abs(uC0.z);
#ifdef SKIN
 vE=aE;{/* skin buckles beside a growing crack, most on the side being squeezed */float b0=uK0.x*exp(-aE.x*1.1)*(.4+abs(fract(aE.z-uK0.y+.5)-.5)*1.6),b1=uK1.x*exp(-aE.y*1.1)*(.4+abs(fract(aE.z-uK1.y+.5)-.5)*1.6);float w=b0*sin(aE.x*6.+wn(vec2(aE.z*22.,uC0.w))*5.)+b1*sin(aE.y*6.+wn(vec2(aE.z*22.,uC0.w+9.))*5.);p+=normalize(vec3(normal.xy+1e-5,0.))*w*.17;vFold=min(.6,(b0+b1)*.7);}
#endif
 if(uC1.w>.001){float q=dot(p.xy,uC1.xy)-uC1.z;if(q>0.){vec2 e=vec2(-uC1.y,uC1.x);float k=wn(vec2(p.z*1.7+uC0.w,atan(p.y,p.x)*4.));p.xy-=uC1.xy*q*(.86+.3*k);p.xy+=e*sign(dot(p.xy,e))*q*(.22+.3*k);p.z+=(k-.5)*q*.5;vFold=max(vFold,min(q*.6,.75));}}
 if(a>.001){float t=clamp((p.z-uC0.x)/uC0.y,-.3,1.3),s=uC0.z>0.?t:1.-t;const float R=.2;float m=min(a/(1.-R),1.25);
  if(s<m){float th=atan(p.x,p.y-.2),z=smoothstep(m,m-.22,s),f=s*uC0.y/.95+.4*sin(th*5.+uC0.w)+1.3*wn(vec2(th*2.6+uC0.w,s*uC0.y*.7));float tr=abs(fract(f)*2.-1.)*2.-1.;vec2 c=vec2(0.,.2),d=normalize(p.xy-c+1e-4);float r=length(p.xy-c);
   p.xy+=d*(tr*.5+.18+.5*(wn(vec2(th*4.,f*1.7+uC0.w))-.5))*z*min(1.,r*.6);s=m-R*(m-s);t=uC0.z>0.?s:1.-s;p.z=uC0.x+t*uC0.y+(wn(vec2(th*3.,uC0.w+f))-.5)*.5*z;vFold=max(vFold,z);}}
}
`;
  Wr.VS = VS;
  const FS = `#ifdef FRG
varying float vEd;
#endif
uniform vec4 uCut;varying vec3 vRt;varying float vFold;uniform vec4 uC0,uC1,uC2,uK0,uK1;
#ifdef SKIN
varying vec3 vE;
#endif
float fh2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh2(i),fh2(i+vec2(1,0)),f.x),mix(fh2(i+vec2(0,1)),fh2(i+vec2(1,1)),f.x),f.y);}
/* k: how far round the crack has run, where it began. Returns metres to the open gap, 9 = no crack here */
float crk(float d,float ph,vec4 k){if(k.x<=0.)return 9.;float a=abs(fract(ph-k.y+.5)-.5)*2.,tip=k.x*1.1-a-(fn2(vec2(ph*46.,uC0.w))-.5)*.07;if(tip<=0.)return 9.;return d-(.01+.13*k.x)*smoothstep(0.,.45,tip)*(.6+.8*fn2(vec2(ph*120.,3.)));}
vec3 bmp(vec3 N,vec3 P,float h){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);return normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));}
`;
  /* uC2: tear level, burn, wing(1) or hull(0) */
  const patch = (Wr.patch = (m, b, skin, dum, frg) => {
    const c = m.clone();
    c.side = THREE.DoubleSide;
    const old = m.onBeforeCompile,
      k = m.customProgramCacheKey?.() || '';
    c.onBeforeCompile = (s, r) => {
      m.userData.lite = 1;
      old?.call(m, s, r);
      m.userData.lite = 0;
      if (s.uniforms.uClip) s.uniforms.uClip = { value: new THREE.Vector2(99, 99) };
      s.uniforms.uCut = Wr.U.uCut;
      s.uniforms.uDm = b.u.uDm;
      s.uniforms.uC0 = b.u.uC0;
      s.uniforms.uC1 = b.u.uC1;
      s.uniforms.uC2 = b.u.uC2;
      s.uniforms.uK0 = b.u.uK0;
      s.uniforms.uK1 = b.u.uK1;
      if (frg) s.uniforms.uB = b.u.uB;
      s.vertexShader =
        VS +
        s.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>\n#ifdef FRG\nobjectNormal=mat3(uB[int(aF+.5)])*objectNormal;\n#endif',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nwreck(transformed);\n#ifdef FRG\n{mat4 fm=uB[int(aF+.5)];float lo=fm[0][3];vEd=aJ.w*lo;transformed=(fm*vec4(transformed+aJ.xyz*lo,1.)).xyz;}\n#endif',
          );
      s.fragmentShader =
        FS +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
    if(vFold>.02){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fN,min(1.,vFold*1.2)));}${skin ? `{vec2 g=uC2.z>.5?vRt.xz:vec2(atan(vRt.x,vRt.y-.2)*3.2,vRt.z);float am=min(1.,uK0.x*exp(-vE.x*.7)+uK1.x*exp(-vE.y*.7)+uC2.x+abs(uC0.z)*.5+uC1.w*.6+uC2.w);normal=bmp(normal,-vViewPosition,am*(.11*fn2(g*2.3+uC0.w)+.045*fn2(g*7.)));}` : ''}`,
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
    if(uCut.w>.5&&uC2.z<.5&&vRt.x*uCut.x>uCut.y)discard;
    ${
      skin
        ? `if(!gl_FrontFacing&&uC2.z<.5){/* from inside one looks out of the windows */float s=vRt.z-(${LIB().Z0.toFixed(4)}),y=vRt.y;vec2 w=vec2(9.);if(abs(y-.42)<.3&&s>4.7&&s<61.){float c=4.9+floor((s-4.9)/.508+.5)*.508;if(min(min(abs(c-8.6),abs(c-17.8)),min(min(abs(c-28.4),abs(c-41.8)),abs(c-57.2)))>.95)w=vec2(s-c,y-.42);}else if(abs(y-3.12)<.3&&s>8.2&&s<22.6){float c=8.4+floor((s-8.4)/.508+.5)*.508;if(abs(c-14.8)>.9)w=vec2(s-c,y-3.12);}vec2 q=abs(w)/vec2(.128,.188);if(pow(q.x,3.2)+pow(q.y,3.2)<1.)discard;}
    {vec2 g=uC2.z>.5?vRt.xz:vec2(atan(vRt.x,vRt.y-.2)*3.2,vRt.z);float n=fn2(g*1.1+uC0.w)*.6+fn2(g*3.7)*.28+fn2(g*11.)*.12;float lv=uC2.x+vFold*(.1+.36*clamp(abs(uC0.z)*1.4+uC1.w*.4,0.,1.));if(n<lv-.02)discard;float c0=crk(vE.x,vE.z,uK0),c1=crk(vE.y,vE.z,uK1),ck=min(c0,c1);if(ck<0.)discard;float kn=max(uK0.x*exp(-vE.x*.8)*step(c0,8.),uK1.x*exp(-vE.y*.8)*step(c1,8.)),hair=smoothstep(.02*kn,.004*kn,abs(fn2(g*vec2(2.1,1.5)+uC0.w*1.7)-.5))*step(.03,kn);float ed=max(1.-smoothstep(0.,.05,n-lv),1.-smoothstep(0.,.035,ck));diffuseColor.rgb*=1.-.85*hair;
     float br=uC2.y*(.6+.7*fn2(g*.7+9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.44),clamp(ed*step(.02,max(lv,max(uK0.x,uK1.x)))+vFold*.3*fn2(g*6.),0.,1.));
     if(!gl_FrontFacing){float fr=smoothstep(.46,.5,abs(fract(g.y/.52)-.5)),st=smoothstep(.44,.5,abs(fract(g.x/.24)-.5));vec3 pr=mix(vec3(.12,.142,.072),vec3(.175,.2,.105),fn2(g*2.));pr=mix(pr,vec3(.06,.07,.038),max(fr,st*.7));pr=mix(pr,vec3(.42,.42,.4)*(.75+.5*fn2(g*5.)),step(.62,fn2(g*.55+4.))*(1.-uC2.z)*.8);diffuseColor.rgb=pr;}
     /* soot lies in patches: a burnt wreck is grey and brown and in places still white, never one black thing */
     br*=.12+.88*smoothstep(.36,.7,fn2(g*.42+uC0.w*3.)*.7+fn2(g*1.9)*.3);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*clamp(uC2.y,0.,1.)),vec3(.05,.045,.041),.88*clamp(br,0.,1.));}`
        : `{float sb=clamp(uC2.y*.9,0.,1.)*(.2+.8*smoothstep(.36,.7,fn2(vRt.xz*.9+vRt.y*.7)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.045,.041),.86*sb);}`
    }
#ifdef FRG
    {float tj=fn2(vRt.xz*6.3+vRt.y*4.1)*.62+fn2(vRt.xz*19.+vRt.y*13.)*.38;if(uC2.z>-.5&&vEd>.62+.75*tj)discard;float e=smoothstep(.55,.97,vEd+(fn2(vRt.xz*5.+vRt.y*3.)-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.51,.52)*(.5+.6*fn2(vRt.xz*9.)),e*.85);}
#endif`,
          );
    };
    if (skin) c.defines = { ...c.defines, SKIN: 1 };
    if (dum) c.defines = { ...c.defines, DUM: 1 };
    if (frg) c.defines = { ...c.defines, FRG: 1, NPC: frg };
    c.customProgramCacheKey = () => k + 'w' + (skin ? 1 : dum ? 2 : 0) + (frg ? 'f' : '');
    return c;
  });
  /* ---------- geometry ---------- */
  let N = 96,
    CUT = [
      0, 2.4, 5.6, 9, 12.5, 16, 19.6, 23.2, 26.8, 30.4, 34, 37.6, 41.2, 44.8, 48.4, 52, 55.6, 59.2, 62.8, 66.6, 70.3,
    ];
  const jag = []; /* the ragged line each barrel tears along */
  const jline = (k) => {
    if (jag[k]) return jag[k];
    const R = RNG(k * 77 + 5),
      a = new Float32Array(N + 1);
    if (k > 0 && k < CUT.length - 1) {
      let i = 0;
      while (i < N) {
        const n = 2 + ((R() * 6) | 0),
          o = (R() - 0.5) * (R() < 0.3 ? 2 : 1.05),
          sl = (R() - 0.5) * 0.5;
        for (let j = 0; j < n && i < N; j++, i++) a[i] = o + sl * (j / n) + (R() - 0.5) * 0.22;
      }
      a[N] = a[0];
    }
    return (jag[k] = a);
  };
  const geoOf = (p, n, uv, c, I, normals = !0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    n ? g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)) : 0;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv || new Float32Array((p.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c || new Float32Array(p.length).fill(1), 3));
    g.setIndex(I);
    if (!n && normals) g.computeVertexNormals();
    return g;
  };
  const barrel = (k) => {
    const { LEN, Z0 } = LIB(),
      a = CUT[k],
      b = CUT[k + 1],
      ja = jline(k),
      jb = jline(k + 1),
      M = k === 0 ? 14 : 12,
      E = [],
      p = [],
      n = [],
      uv = [],
      I = [],
      sec = Jet.sect;
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const s = clamp(mix(a + ja[i], b + jb[i], j / M), 0, LEN),
          t = (i / N) * TAU,
          q = sec(s, t);
        p.push(q[0], q[1], s + Z0);
        uv.push(s / LEN, 1 - i / N);
        E.push(k ? s - a - ja[i] : 9, k < CUT.length - 2 ? b + jb[i] - s : 9, i / N);
        const e = 0.004,
          A = sec(s, t - e),
          B = sec(s, t + e),
          s0 = Math.max(0, s - 0.05),
          s1 = Math.min(LEN, s + 0.05),
          C = sec(s0, t),
          D = sec(s1, t),
          T = V3(B[0] - A[0], B[1] - A[1], 0),
          L = V3(D[0] - C[0], D[1] - C[1], s1 - s0),
          v = T.cross(L).normalize();
        if (s < 0.001) v.set(0, 0, -1);
        n.push(v.x, v.y, v.z);
      }
    const w = N + 1;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const o = j * w + i;
        I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1);
      }
    const G2 = geoOf(p, n, uv, null, I);
    G2.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3));
    return G2;
  };
  /* merged box/strip builder for the inside of a barrel */
  class Mesh2 {
    constructor() {
      this.p = [];
      this.c = [];
      this.I = [];
    }
    quad(a, b, c, d, col) {
      const o = this.p.length / 3;
      for (const v of [a, b, c, d]) {
        this.p.push(...v);
        this.c.push(col.r, col.g, col.b);
      }
      this.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    box(x, y, z, w, h, d, col, tz = 0) {
      const X = [x - w / 2, x + w / 2],
        Y = [y - h / 2, y + h / 2],
        Z = [z - d / 2, z + d / 2],
        f = (i, j, k) => [X[i], Y[j], Z[k] + (j ? tz : 0)],
        q = (a, b, c, e) => this.quad(f(...a), f(...b), f(...c), f(...e), col);
      q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]);
      q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]);
      q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]);
      q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]);
      q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]);
      q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]);
    }
    cyl(x, y, z, r, h, n, col, ax = 'z', r2 = r) {
      const f = (a, s, q) => {
        const u = Math.cos(a) * q,
          v = Math.sin(a) * q,
          w = (s * h) / 2;
        return ax === 'z' ? [x + u, y + v, z + w] : ax === 'y' ? [x + v, y + w, z + u] : [x + w, y + u, z + v];
      };
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          b = ((i + 1) / n) * Math.PI * 2;
        this.quad(f(a, -1, r), f(b, -1, r), f(b, 1, r2), f(a, 1, r2), col);
        this.quad(f(0, 1, 0), f(a, 1, r2), f(b, 1, r2), f(0, 1, 0), col);
        this.quad(f(0, -1, 0), f(b, -1, r), f(a, -1, r), f(0, -1, 0), col);
      }
    }
    geo() {
      return geoOf(this.p, null, null, this.c, this.I);
    }
    /* one normal for every face */
    flatGeo() {
      const g = geoOf(this.p, null, null, this.c, this.I, !1).toNonIndexed();
      g.computeVertexNormals();
      return g;
    }
  }
  Wr.Mesh2 = Mesh2;
  Wr.seats = [];
  const DOORS = [8.6, 17.8, 28.4, 41.8, 57.2],
    F1 = -0.62,
    F2 = 2.2;
  const inside = (k) => {
    const { Z0 } = LIB(),
      m = new Mesh2(),
      a = CUT[k],
      b = CUT[k + 1],
      sec = Jet.sect,
      R = RNG(k * 31 + 7);
    const pr = COL('#8d9560'),
      al = COL('#9aa0a3'),
      fl = COL('#6f7478'),
      wl = COL('#dfe0dc'),
      bn = COL('#cfd1ce'),
      st = COL('#24406f'),
      hd = COL('#e9e6e0'),
      rd = COL('#a52742'),
      dk = COL('#33383c');
    const ring = (s, r0, r1, col, w = 0) => {
      const n = 44;
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * TAU,
          t1 = ((i + 1) / n) * TAU,
          p = sec(s, t0),
          q = sec(s, t1),
          f = (v, r, dz) => [v[0] * r, 0.2 + (v[1] - 0.2) * r, s + Z0 + dz];
        m.quad(f(p, r0, 0), f(q, r0, 0), f(q, r1, 0), f(p, r1, 0), col);
        if (w) m.quad(f(p, r1, 0), f(q, r1, 0), f(q, r1, w), f(p, r1, w), col);
      }
    };
    for (let s = Math.ceil(a / 1.02) * 1.02; s < b; s += 1.02) if (s > 1.2) ring(s, 0.99, k > 1 && s > 7 && s < 60 ? 0.982 : 0.97, pr, 0.07);
    if (k > 0 && k < 19) {
      const wd = (s, y) => {
        let lo = 0,
          hi = Math.PI;
        for (let i = 0; i < 14; i++) {
          const t = (lo + hi) / 2;
          sec(s, t)[1] > y ? (lo = t) : (hi = t);
        }
        return Math.max(0.3, sec(s, (lo + hi) / 2)[0]) * 0.955;
      };
      const deck = (y, s0, s1, t, col) => {
        s0 = Math.max(s0, a);
        s1 = Math.min(s1, b);
        if (s1 - s0 < 0.3) return;
        const n = 3;
        for (let i = 0; i < n; i++) {
          const u = mix(s0, s1, i / n),
            v = mix(s0, s1, (i + 1) / n),
            w0 = wd(u, y),
            w1 = wd(v, y);
          m.quad([-w0, y, u + Z0], [-w1, y, v + Z0], [w1, y, v + Z0], [w0, y, u + Z0], col);
          m.quad([-w0, y - t, u + Z0], [w0, y - t, u + Z0], [w1, y - t, v + Z0], [-w1, y - t, v + Z0], al);
          m.quad([-w0, y - t, u + Z0], [-w0, y, u + Z0], [w0, y, u + Z0], [w0, y - t, u + Z0], al);
        }
        for (let s = Math.ceil(s0 / 0.51) * 0.51; s < s1; s += 1.02)
          /* upstairs they are low: the ceiling of the main deck hangs right below */
          m.box(0, y - t - (y > 1 ? 0.04 : 0.09), s + Z0, wd(s, y) * 1.96, y > 1 ? 0.08 : 0.18, 0.06, pr);
      };
      deck(F1, 2.6, 60.5, 0.09, COL('#59606a'));
      deck(F2, 3.2, 31, 0.08, COL('#59606a'));
      /* the hold, not through the wells of the gear */
      deck(-2.75, 9, 29.5, 0.05, al);
      deck(-2.75, 37.5, 50, 0.05, al);
      /* lining, windows, bins, lamps, galleys; the seats and who sits in them are drawn by the cabin module */
      Cab.inside(k, m, a, b, sec, Z0);
      const seat = (x, y, z) => Wr.seats.push({ k, x, y, z });
      for (let s = 9.9; s < 57.5; s += 0.88) {
        if (s < a || s >= b || DOORS.some((d) => Math.abs(d - s) < 1.15)) continue;
        const lim = Math.min(wd(s, F1 + 0.9), wd(s, F1 + 0.2)) - 0.22;
        for (const x of [-2.72, -2.24, -1.76, -0.72, -0.24, 0.24, 0.72, 1.76, 2.24, 2.72])
          if (Math.abs(x) < lim) seat(x, F1, s + Z0);
      }
      for (let s = 9.6; s < 22.5; s += 0.92) {
        if (s < a || s >= b || Math.abs(s - 14.8) < 0.8) continue;
        const lim = wd(s, F2 + 1) - 0.22;
        for (const x of [-1.5, -1.02, -0.54, 0.54, 1.02, 1.5]) if (Math.abs(x) < lim) seat(x, F2, s + Z0);
      }
    }
    Gi.inside(k, m, a, b, sec, Z0);
    return Cab.crease(m.geo());
  };
  /* torn metal, insulation and wiring along a break */
  const tatters = (k, dir) => {
    const m = new Mesh2();
    Gi.tatters(k, dir, m, jline(k), N, Jet.sect, LIB().Z0, CUT[k]);
    return m.geo();
  };
  /* wing boxes: skin with torn ends, two spars, ribs */
  const wingSeg = (k, x0, x1, sg, cutA, cutB) => {
    const { surf, lin, wy, wt, foil, xs, NP } = LIB(),
      n = 8;
    const st = Array.from({ length: n + 1 }, (_, i) => {
      const x = mix(x0, x1, i / n);
      return { x, z: lin(x, 1), c: lin(x, 2), y: wy(x), t: wt(x), a: mix(2.5, -1.5, x / 32) };
    });
    if (x0 < 2.5) st.unshift({ ...st[0], x: 1.2, z: -11.2, c: 15.8, y: -2 });
    const g = surf(st, sg, mix(0, 1, (x0 - 2.4) / 29.2), mix(0, 1, (x1 - 2.4) / 29.2)),
      p = g.attributes.position,
      w = NP * 2,
      R = (k2) => hashI(k2, Math.round(x0 * 10), 3) - 0.5;
    const J = (e, i) => {
      const kk = Math.min(i, w - 1 - i);
      return (hashI(kk >> 1, Math.round(e * 10), 5) - 0.5) * 1.5 + (hashI(kk, Math.round(e * 10), 6) - 0.5) * 0.5;
    };
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        q = i % w;
      if (cutA && Math.abs(x - x0) < 0.02) p.setX(i, p.getX(i) + sg * J(x0, q));
      if (cutB && Math.abs(x - x1) < 0.02) p.setX(i, p.getX(i) + sg * J(x1, q));
    }
    {
      const E = [];
      for (let i = 0; i < p.count; i++) {
        const q = i % w,
          x = Math.abs(p.getX(i));
        E.push(cutA ? Math.max(0, x - x0 - sg * sg * J(x0, q)) : 9, cutB ? Math.max(0, x1 + J(x1, q) - x) : 9, q / w);
      }
      g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3));
    }
    const drop = [];
    {
      /* open the closed ends that will be torn */ const I = [...g.index.array],
        vn = st.length * w,
        o = [];
      for (let i = 0; i < I.length; i += 3) {
        const a = I[i];
        if (a >= vn) {
          const first = a < vn + w;
          if ((first && cutA) || (!first && cutB)) continue;
        }
        o.push(I[i], I[i + 1], I[i + 2]);
      }
      g.setIndex(o);
    }
    g.computeVertexNormals();
    void drop;
    void R;
    const m = new Mesh2(),
      al = COL('#9aa19f'),
      pr = COL('#8d9560');
    const at = (x, u, up) => {
      const c = lin(x, 2),
        h =
          foil(u, wt(x)) * c * (up ? 1 : -0.82) +
          Math.sin(u * Math.PI) * c * 0.012 -
          (u - 0.25) * c * Math.tan(mix(2.5, -1.5, x / 32) * DEG);
      return [sg * x, wy(x) + h * 0.96, lin(x, 1) + u * c];
    };
    for (const u of [0.14, 0.62])
      for (let i = 0; i < 6; i++) {
        const a = mix(x0, x1, i / 6),
          b = mix(x0, x1, (i + 1) / 6);
        m.quad(at(a, u, 1), at(b, u, 1), at(b, u, 0), at(a, u, 0), pr);
      }
    Gi.wing(m, x0, x1, at, k);
    /* stringers and pipes left hanging */
    const Q = RNG(Math.round(x0 * 7) + (sg > 0 ? 1 : 0));
    for (const [e, d, on] of [
      [x0, -1, cutA],
      [x1, 1, cutB],
    ])
      if (on)
        for (let i = 0; i < 16; i++) {
          const u = 0.1 + Q() * 0.6,
            q = at(e, u, Q() < 0.5),
            l = 0.3 + Q() * 1.5;
          m.box(q[0] + sg * d * l * 0.4, q[1] - 0.05, q[2], l, 0.05, 0.08, Q() < 0.5 ? al : pr);
        }
    /* without its own colour the paint comes out black */
    return [LIB().white(g), m.geo()];
  };
  /* ---------- bodies ---------- */
  const body = (k, c, mass, ext, o = {}) => {
    const b = {
      k,
      i: Wr.B.length,
      c: V3(...c),
      m: mass,
      x: ext,
      g: new THREE.Group(),
      p: V3(),
      q: new THREE.Quaternion(),
      v: V3(),
      w: V3(),
      cr: 0,
      fl: 0,
      fd: [0, -1],
      pul: !1,
      rest: 0,
      fuel: o.fuel || 0,
      L: o.L || ext[2] * 2,
      z0: o.z0 ?? c[2] - ext[2],
      hull: !!o.hull,
      wing: !!o.wing,
      burn: 0,
      fire: 0,
      pk: 0,
      gx: V3(),
      wet: !1,
      u: {
        uC0: { value: V4(o.z0 ?? c[2] - ext[2], o.L || ext[2] * 2, 0, Wr.B.length * 3.7 + 1) },
        uC1: { value: V4(0, -1, 99, 0) },
        uC2: { value: V4(0, 0, o.wing ? 1 : 0, 0) },
        uK0: { value: V4() },
        uK1: { value: V4() },
        uDm: { value: V4() },
      },
      I: undefined, im: undefined, ii: undefined, pts: undefined, F: undefined, meshes: undefined, inn: undefined, tat: undefined, hang: undefined,
      keep: undefined, fg: undefined, dum: undefined, th: undefined, lt: undefined, src: undefined, lit: undefined, shat: undefined, on: undefined,
      hot: undefined, op: undefined, hit: undefined, fuel0: undefined, leak: undefined, a: undefined, gp: undefined, inb: undefined, lv: undefined,
      tear: undefined, tough: undefined, flame: undefined, ig: undefined, relic: undefined, so: undefined, cl: undefined, as: undefined,
      rs: undefined, dk: undefined, dE: undefined, fr: undefined, lp: undefined, sg: undefined, wi: undefined, eng: undefined, gear: undefined,
    };
    b.I = V3(
      (mass * (ext[1] ** 2 + ext[2] ** 2)) / 3,
      (mass * (ext[0] ** 2 + ext[2] ** 2)) / 3,
      (mass * (ext[0] ** 2 + ext[1] ** 2)) / 3,
    );
    b.im = 1 / mass;
    b.ii = 1 / ((b.I.x + b.I.y + b.I.z) / 3);
    b.pts = o.pts.map((q) => V3(...q));
    b.g.matrixAutoUpdate = !0;
    b.g.visible = !1;
    Wr.B.push(b);
    return b;
  };
  const joint = (a, b, p, F, M, o = {}) => {
    Wr.J.push({
      a, b, p: V3(...p), F: o.F ?? F, M: o.M ?? M, on: !0, d: 0, yl: 0, root: o.root, span: o.span, pylon: o.pylon, gear: o.gear, cut: o.cut, q0: new THREE.Quaternion(), t: null,
      F0: undefined, M0: undefined, hold: undefined, wk: undefined, la: undefined, aa: undefined, ph: undefined, sn: undefined, st: undefined,
      wr: undefined, ra: undefined, rb: undefined, x: undefined, e: undefined, k: undefined, ki: undefined, sf: undefined, sm: undefined,
      dvl: undefined, dwl: undefined,
    });
  };
  Wr.make = () => {
    const M = Jet.M,
      P = Jet.parts,
      { lin, wy, Z0 } = LIB(),
      add = (b, g, m, skin) => {
        const o = new THREE.Mesh(g, patch(m, b, skin));
        o.frustumCulled = !1;
        o.castShadow = o.receiveShadow = !0;
        b.g.add(o);
        (b.meshes ??= []).push(o);
        return o;
      };
    Wr.group = new THREE.Group();
    Wr.dress = (b, g) => {
      const o = new THREE.Mesh(g, patch(inM, b, !1, !0));
      o.frustumCulled = !1;
      o.castShadow = o.receiveShadow = !0;
      b.g.add(o);
      return o;
    };
    const fus = [];
    const inM = (Jet.M.inn = LIB().patch(
      new THREE.MeshStandardMaterial({ vertexColors: !0, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide }),
      !1,
      2,
    ));
    inM.userData = {};
    inM.customProgramCacheKey = () => 'j0i';
    const nk = CUT.length - 1;
    for (let k = 0; k < nk; k++) {
      const a = CUT[k],
        b = CUT[k + 1],
        L = b - a,
        s = (a + b) / 2,
        box = k >= 6 && k <= 10,
        r = Math.max(0.8, Jet.sect(s, Math.PI / 2)[0]),
        yc = (LIB().cub(LIB().TM, s) + LIB().cub(LIB().TB, s)) / 2,
        hy = (LIB().cub(LIB().TM, s) - LIB().cub(LIB().TB, s)) / 2;
      const mass = box ? 14500 : k < 2 ? 3400 : k > 16 ? 2100 : 5200;
      const pts = [];
      for (const z of [a, b])
        for (let i = 0; i < 8; i++) {
          const q = Jet.sect(clamp(z, 0.4, 69.9), (i / 8) * TAU);
          pts.push([q[0], q[1], z + Z0]);
        }
      pts.push([0, yc, (k ? a : 0) + Z0]);
      const f = body('f' + k, [0, yc, s + Z0], mass, [r, hy, L / 2], {
        hull: !0,
        L,
        z0: a + Z0,
        pts,
        fuel: box ? 9 : 0,
      });
      f.F = k;
      add(f, barrel(k), M.skin, !0);
      f.inn = add(f, inside(k), inM, !1);
      f.tat = [];
      if (k > 0) {
        const t = add(f, tatters(k, -1), inM, !1);
        t.visible = !1;
        f.tat[0] = t;
      }
      if (k < nk - 1) {
        const t = add(f, tatters(k + 1, 1), inM, !1);
        t.visible = !1;
        f.tat[1] = t;
      }
      f.hang = [null, null];
      for (const e of [0, 1])
        if (f.tat[e]) {
          f.hang[e] = Gi.hull(k + e, e ? 1 : -1, Jet.sect, Z0, CUT[k + e]);
          f.g.add(f.hang[e]);
        }
      f.keep = [...f.tat, ...f.hang].filter(Boolean);
      fus.push(f);
      if (k)
        joint(
          fus[k - 1],
          f,
          [0, (fus[k - 1].c.y + yc) / 2, a + Z0],
          box || k === 11 ? 6.5e7 : 3.6e7,
          box ? 9.5e7 : k < 4 ? 1.7e7 : k < 6 ? 3.4e7 : k < 13 ? 5.2e7 : k < 17 ? 2.6e7 : 1.2e7,
          { cut: k },
        );
    }
    Wr.fus = fus;
    const WX = [2.4, 9.2, 16.4, 22.2, 27.4, 31.6];
    for (const [s, sg] of [
      ['L', -1],
      ['R', 1],
    ]) {
      let prev = null;
      for (let i = 0; i < 5; i++) {
        const x0 = WX[i],
          x1 = WX[i + 1],
          xm = (x0 + x1) / 2,
          z = lin(xm, 1) + lin(xm, 2) * 0.45,
          cz = lin(xm, 2) * 0.5,
          pt = [];
        for (const x of [x0, xm, x1])
          for (const u of [0, 0.45, 1])
            pt.push([sg * x, wy(x) - (u === 0.45 ? lin(x, 2) * 0.05 : 0), lin(x, 1) + u * lin(x, 2)]);
        if (i === 4) pt.push([sg * 33.1, wy(31.6) + 1.9, 18.9]);
        const b = body(
          'w' + s + i,
          [sg * xm, wy(xm), z],
          [15500, 9200, 4300, 2300, 1300][i],
          [(x1 - x0) / 2, 0.55, cz],
          { wing: !0, fuel: [9, 8, 5, 2.5, 1][i], pts: pt },
        );
        const [g, h] = wingSeg(i, x0, x1, sg, i > 0, i < 4);
        add(b, g, M.wing, !0);
        b.inn = add(b, h, inM, !1);
        b.inn.material.side = THREE.DoubleSide;
        if (i === 0) {
          joint(fus[7], b, [sg * 2.6, wy(2.4), -7], 3.2e7, 7.5e7, { root: 1 });
          joint(fus[9], b, [sg * 2.6, wy(2.4), 0.5], 3.2e7, 7.5e7, { root: 1 });
        } else
          joint(
            prev,
            b,
            [sg * x0, wy(x0), lin(x0, 1) + lin(x0, 2) * 0.4],
            [0, 1.9e7, 1.1e7, 6e6, 3.2e6][i],
            [0, 3.6e7, 1.7e7, 8e6, 3.4e6][i],
            { span: x0 },
          );
        prev = b;
        b.sg = sg;
        b.wi = i;
      }
    }
    const by = (k) => Wr.B.find((b) => b.k === k);
    Wr.by = by;
    Jet.eng.forEach((e, i) => {
      const sg = Math.sign(e.x),
        ax = Math.abs(e.x),
        pt = [];
      for (const z of [-2.8, 1.6])
        for (let a = 0; a < 6; a++)
          pt.push([e.x + Math.cos(a * 1.047) * 1.45, e.y + Math.sin(a * 1.047) * 1.45, e.z + z]);
      const b = body('e' + (i + 1), [e.x, e.y, e.z], 5400, [1.4, 1.4, 3.2], { pts: pt, fuel: 0.6 });
      joint(by('w' + (sg < 0 ? 'L' : 'R') + (ax < 16 ? 1 : 2)), b, [e.x, e.y + 1.6, e.z + 2], 1.25e6, 2.6e6, {
        pylon: 1,
      });
      b.eng = e;
    });
    {
      const pt = [
        [0, 3, -10 + 32],
        [0, 3, 36],
        [0, 8, 29],
        [0, 8, 37],
      ].map((q) => [q[0], q[1], q[2]]);
      const lo = body('finL', [0, 5.4, 31], 1500, [0.35, 2.7, 5.6], { pts: pt, wing: !0 }),
        hi = body('finU', [0, 10.7, 34], 1000, [0.3, 2.7, 3.6], {
          pts: [
            [0, 8, 29],
            [0, 8, 37],
            [0, 13.8, 35],
            [0, 13.8, 38.8],
          ],
          wing: !0,
        });
      joint(fus[17], lo, [0, 3, 30], 5e6, 9e6);
      joint(lo, hi, [0, 8, 33], 2.2e6, 3.2e6);
      const fs = (q, m) => {
        const g = LIB().surf(
            q.map((q) => ({ x: 0, y: q[0], z: q[1], c: q[2], t: 0.1, v: 1 })),
            1,
          ),
          p = g.attributes.position,
          u = g.attributes.uv,
          E = [];
        for (let i = 0; i < p.count; i++) {
          u.setXY(i, clamp((p.getZ(i) - 22) / 16.5, 0, 1), clamp((p.getY(i) - 3) / 10.9, 0, 1));
          E.push(m ? p.getY(i) - 8 : 9, m ? 9 : 8 - p.getY(i), (i % 34) / 34);
        }
        g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3));
        return LIB().white(g);
      };
      add(
        lo,
        fs(
          [
            [2.9, 19.4, 14.94],
            [3.45, 20.6, 13.97],
            [3.62, 21.65, 12.99],
            [3.85, 22.6, 12.13],
            [4.2, 23.5, 11.36],
            [8, 27.98, 8.45],
          ],
          0,
        ),
        M.fin,
        !0,
      );
      add(
        hi,
        fs(
          [
            [8, 27.98, 8.45],
            [13.9, 34.95, 3.92],
          ],
          1,
        ),
        M.fin,
        !0,
      );
    }
    for (const [s, sg] of [
      ['L', -1],
      ['R', 1],
    ]) {
      const a = body('t' + s + '0', [sg * 3.4, 1.95, 32.4], 1500, [2.9, 0.35, 3.6], {
          wing: !0,
          pts: [
            [sg * 1, 1.7, 27],
            [sg * 6, 2.2, 31],
            [sg * 6, 2.2, 36],
            [sg * 1, 1.7, 35],
          ],
        }),
        b = body('t' + s + '1', [sg * 8.5, 2.55, 35], 800, [2.6, 0.3, 2.2], {
          wing: !0,
          pts: [
            [sg * 6, 2.2, 31],
            [sg * 11, 2.9, 34.8],
            [sg * 11, 2.9, 37.2],
            [sg * 6, 2.2, 36],
          ],
        });
      joint(fus[17], a, [sg * 1, 1.7, 31.5], 4e6, 7e6);
      joint(a, b, [sg * 6, 2.2, 33], 1.6e6, 2.4e6);
      const ts = (q, m) => {
        const g = LIB().surf(
            q.map((q) => ({ x: q[0], z: q[1], c: q[2], y: 1.95 + q[0] * 0.133, t: 0.1 })),
            sg,
          ),
          p = g.attributes.position,
          E = [];
        for (let i = 0; i < p.count; i++) {
          const x = Math.abs(p.getX(i));
          E.push(m ? x - 6 : 9, m ? 9 : 6 - x, (i % 34) / 34);
        }
        g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3));
        return LIB().white(g);
      };
      const wm = M.wing;
      add(
        a,
        ts(
          [
            [0.6, 26.4, 8.6],
            [2, 27.4, 7.8],
            [6, 30.6, 5.53],
          ],
          0,
        ),
        wm,
        !0,
      );
      add(
        b,
        ts(
          [
            [6, 30.6, 5.53],
            [11, 34.6, 2.7],
          ],
          1,
        ),
        wm,
        !0,
      );
    }
    Jet.gear.forEach((g, i) => {
      const p = g.g.position;
      const b = body('g' + i, [p.x, (p.y - 5.35) / 2, p.z], i ? 2200 : 900, [0.8, 1.4, 0.9], {
        pts: [
          [p.x, -5.35, p.z - 0.7],
          [p.x, -5.35, p.z + 0.7],
        ],
      });
      b.gear = i;
      const par = i === 0 ? fus[2] : i < 3 ? fus[10] : by(i === 3 ? 'wL0' : 'wR0');
      joint(par, b, [p.x, p.y, p.z], 2.4e6, 1.6e6, { gear: 1 });
    });
    for (const b of Wr.B) Wr.group.add(b.g);
    /* everything else keeps its own mesh and rides on the nearest body */
    Wr.ride = [];
    /* fittings that reach over several barrels are shared out among them */
    const split = (o) => {
      const g = o.geometry,
        P = g.attributes.position,
        I = g.index.array,
        T = fus.map(() => []);
      for (let i = 0; i < I.length; i += 3) {
        const z = (P.getZ(I[i]) + P.getZ(I[i + 1]) + P.getZ(I[i + 2])) / 3;
        let k = 0;
        while (k < fus.length - 1 && z > fus[k + 1].z0) k++;
        T[k].push(I[i], I[i + 1], I[i + 2]);
      }
      T.forEach((t, k) => {
        if (!t.length) return;
        const q = new THREE.BufferGeometry();
        for (const a in g.attributes) q.setAttribute(a, g.attributes[a]);
        q.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(t) : new Uint16Array(t), 1));
        own(o, fus[k], q);
      });
    };
    const own = (o, b, g = o.geometry) => {
      const c = o.isSkinnedMesh ? o.skeleton.mesh(g, o.material, [0, 0, 0], 1) : new THREE.Mesh(g, o.material);
      c.matrixAutoUpdate = !1;
      c.castShadow = c.receiveShadow = !0;
      c.frustumCulled = !1;
      b.g.add(c);
      Wr.ride.push({ o, c, b, cx: cc.x, belly: o.material === M.skinB });
    };
    const wb = (x) => {
      const a = Math.abs(x);
      let i = 0;
      while (i < 4 && a > WX[i + 1]) i++;
      return by('w' + (x < 0 ? 'L' : 'R') + i);
    };
    const skins = new Set();
    for (const k of ['fusF', 'fusM', 'fusA'])
      P[k].children.forEach((o) => {
        if (o.isMesh && o.material === M.skin) skins.add(o);
      });
    for (const k of ['wiL', 'wiR', 'woL', 'woR'])
      P[k].children.forEach((o) => {
        if (o.isMesh && o.material === M.wing) skins.add(o);
      });
    for (const k of ['fin', 'stL', 'stR'])
      P[k].children.forEach((o) => {
        if (o.isMesh && !o.geometry.type.startsWith('Cyl')) skins.add(o);
      });
    const bb = new THREE.Box3(),
      cc = V3(),
      inv = new THREE.Matrix4();
    Jet.root.updateMatrixWorld(!0);
    inv.copy(Jet.root.matrixWorld).invert();
    const T = new Set();
    for (const k in P) P[k].userData.tears?.forEach((t) => t.traverse((o) => T.add(o)));
    Jet.root.traverse((o) => {
      if (!o.isMesh || skins.has(o) || T.has(o)) return;
      let n = '',
        a = o;
      while (a && a !== Jet.root) {
        if (P[a.name]) n = a.name;
        a = a.parent;
      }
      bb.setFromBufferAttribute(o.geometry.attributes.position)
        .applyMatrix4(o.matrixWorld)
        .applyMatrix4(inv)
        .getCenter(cc);
      let b;
      const gi = Jet.gear.findIndex((g) => {
        let q = o;
        while (q) {
          if (q === g.g) return !0;
          q = q.parent;
        }
      });
      if (gi >= 0) b = by('g' + gi);
      else if (n[0] === 'e') b = by(n);
      else if (/^w/.test(n)) b = wb(cc.x);
      else if (n === 'fin') b = by('finL');
      else if (n === 'stL') b = by('tL0');
      else if (n === 'stR') b = by('tR0');
      else if (o.material === M.skinB) b = fus[9];
      else b = fus.reduce((p, q) => (Math.abs(q.c.z - cc.z) < Math.abs(p.c.z - cc.z) ? q : p));
      if (b && b.hull && o.userData.hd && !o.isSkinnedMesh) split(o);
      else if (b) own(o, b);
    });
    G.scene.add(Wr.group);
    Wr.group.visible = !1;
  };

  /* ---------- start: take over from the flying aircraft ---------- */
  const t0 = V3(),
    t1 = V3(),
    t2 = V3(),
    t3 = V3(),
    ra = V3(),
    rb = V3(),
    dv = V3(),
    im = V3(),
    ex = V3(),
    dw = V3(),
    ql = new THREE.Quaternion(),
    qm = new THREE.Quaternion(),
    qn = new THREE.Quaternion(),
    M4 = new THREE.Matrix4();
  const PART = {
    wL0: 'wiL',
    wL1: 'wiL',
    wL2: 'woL',
    wL3: 'woL',
    wL4: 'woL',
    wR0: 'wiR',
    wR1: 'wiR',
    wR2: 'woR',
    wR3: 'woR',
    wR4: 'woR',
    e1: 'e1',
    e2: 'e2',
    e3: 'e3',
    e4: 'e4',
    finL: 'fin',
    finU: 'fin',
    tL0: 'stL',
    tL1: 'stL',
    tR0: 'stR',
    tR1: 'stR',
  };
  Wr.PART = PART;
  /* one body takes over from the flying aircraft; returns whether that part was still on */
  const place1 = (b, ww) => {
    b.q.copy(S.q);
    t0.copy(b.c).applyQuaternion(S.q);
    b.p.copy(S.pos).add(t0);
    b.v.copy(ww).cross(t0).add(S.vel);
    b.w.copy(ww);
    b.cr = b.fl = 0;
    b.pul = !1;
    b.rest = 0;
    b.burn = 0;
    b.fire = 0;
    b.wet = !1;
    b.tear = 0;
    b.u.uC0.value.z = 0;
    b.u.uC1.value.set(0, -1, 99, 0);
    b.u.uC2.value.x = b.u.uC2.value.y = b.u.uC2.value.w = 0;
    b.u.uK0.value.set(0, 0, 0, 0);
    b.u.uK1.value.set(0, 0, 0, 0);
  };
  /* parts torn off in flight: they burst into their own pieces while the rest flies on. from: only what lies outside this distance from the middle */
  Wr.shed = (k, at, o = {}) => {
    const ww = S.w.clone().applyQuaternion(S.q);
    let n = 0;
    for (const b of Wr.B) {
      if (PART[b.k] !== k || !b.fg || (b.fg.on && b.fg.on < 3)) continue;
      if (o.from && Math.abs(b.c.x) < o.from) continue;
      place1(b, ww);
      n += Fg.burst(b, { at, ...o });
    }
    return n;
  };
  /* after the fastest crash one still finds what every investigator finds: the tail with its fin, a length of hull with its windows, a piece of
     wing, the engines. Which ones, and how long they are, is different every time. Everything between them goes to small pieces */
  const relics = (on) => {
    for (const b of Wr.B) b.relic = 0;
    if (!on) return;
    const R = Math.random,
      f = (n) => Wr.B.find((b) => b.k === n);
    let g = 0;
    const set = (...L) => {
      g++;
      for (const n of L) {
        const b = f(n);
        if (b && b.on && b.fg && !b.fg.on && !b.relic) {
          b.relic = g;
          b.tough = 1;
          b.rs = -9;
          for (const P of b.fg.all) {
            P.gi = P.g0 ?? P.gi;
            P.sb = 0;
          }
        }
      }
    };
    const run = (a, n) => Array.from({ length: n }, (_, i) => 'f' + (a + i));
    if (R() < 0.88) set(...(R() < 0.6 ? ['f16'] : []), 'f17', 'f18', 'f19', 'finL', 'finU', ...(R() < 0.6 ? ['tL0', 'tL1'] : []), ...(R() < 0.5 ? ['tR0'] : []));
    else set('finL', 'finU');
    set(...run(11 + ((R() * 2) | 0), 3 + ((R() * 2) | 0)));
    if (R() < 0.62) set(...run(1 + ((R() * 3) | 0), 3));
    const e = R() < 0.5 ? 'L' : 'R',
      q = e === 'L' ? 'R' : 'L';
    set('w' + e + '1', 'w' + e + '2', ...(R() < 0.5 ? ['w' + e + '3'] : []));
    if (R() < 0.6) set('w' + q + '3', 'w' + q + '4');
    for (const n of ['e1', 'e2', 'e3', 'e4']) if (R() < 0.66) set(n);
  };
  /* a blow on one of them: it loses the plates round the place that was struck and goes on as one piece */
  const scar = (b, p, n, v) => {
    if (Wr.t - b.rs < 0.16) return;
    b.rs = Wr.t;
    const F = b.fg,
      s = v.length();
    if (!F || F.on === 1 || F.on === 2) return;
    if (!F.on) Fg.open(b, Math.random() < 0.5 ? 0 : 1);
    Fg.strip(b, p, F.all.length * 0.64, clamp(2 + s * 0.012, 1, 5), { k: clamp(4 + s * 0.09, 5, 18), n, at: p, fire: b.fire > 0 ? 0.5 : 0.1 });
    Gt.burst('skin', p, b.v, 160 + s * 2, 7 + s * 0.1, { r: b.hull ? 3 : 2, n });
    Sh.skin(p, b.v, 5, 7 + s * 0.08, 0.55, { r: 2.5 });
  };
  const VT = { f: 115, w: 62, e: 130, t: 48, g: 95 };
  Wr.start = () => {
    Wr.on = !0;
    Cab.reset();
    Wr.t = 0;
    Wr.t0 = undefined;
    /* a hard blow at flying speed: nothing big is left whole */
    Wr.hard = !Ct.on && S.vel.length() > 48;
    asT = -1;
    Wr.broken = 0;
    Wr.E0 = 0;
    Wr.calm = 0;
    Wr.maxG = 0;
    Wr.hist.length = 0;
    Jet.root.updateMatrixWorld(!0);
    M4.copy(Jet.root.matrixWorld).invert();
    const ww = S.w.clone().applyQuaternion(S.q);
    for (const b of Wr.B) {
      if (b.fg?.on) {
        /* torn off before, already in pieces */ b.on = !1;
        b.g.visible = !1;
        continue;
      }
      const k = PART[b.k];
      b.on = k ? Jet.parts[k].userData.on : b.gear === undefined || S.gear > 0.4;
      b.g.visible = b.on;
      b.q.copy(S.q);
      t0.copy(b.c).applyQuaternion(S.q);
      b.p.copy(S.pos).add(t0);
      b.v.copy(ww).cross(t0).add(S.vel);
      b.w.copy(ww);
      b.cr = b.fl = 0;
      b.pul = !1;
      b.rest = 0;
      b.burn = 0;
      b.fire = 0;
      b.wet = !1;
      b.hot = 0;
      b.op = 0;
      b.hit = undefined;
      b.lit = b.src = b.lt = 0;
      b.fuel0 = b.fuel;
      b.leak = 0;
      b.a = V3();
      b.gp = 0;
      b.inb = undefined;
      b.lv = b.v.clone();
      b.tear = 0;
      b.u.uC0.value.z = 0;
      b.u.uC1.value.set(0, -1, 99, 0);
      b.u.uC2.value.x = b.u.uC2.value.y = b.u.uC2.value.w = 0;
      b.u.uK0.value.set(0, 0, 0, 0);
      b.u.uK1.value.set(0, 0, 0, 0);
      Fg.slabs(b);
      b.keep?.forEach((t) => (t.visible = !1));
      if (b.on) Wr.E0 += 0.5 * b.m * b.v.lengthSq();
    }
    /* no two aircraft break the same way */ const vr = typeof Ct === 'undefined' || !Ct.on,
      wk = vr
        ? [(Math.random() * Wr.J.length) | 0, (Math.random() * Wr.J.length) | 0, (Math.random() * Wr.J.length) | 0]
        : [];
    for (const b of Wr.B) {
      b.u.uC0.value.w = b.i * 3.7 + 1 + (vr ? Math.random() * 40 : 0);
      /* some lengths of hull, a wing, the tail hold and fall as what they are; and some of them trail fire */
      b.tough = vr && Math.random() < (b.hull ? 0.4 : 0.5) ? 1 : 0;
      b.flame = vr && Math.random() < (b.wi !== undefined ? 0.7 : 0.4) ? 1 : 0;
      b.ig = vr && Math.random() < 0.3 ? 0.5 + Math.random() * 2.6 : 0.05 + Math.random() * 0.12;
      /* the fuller the tanks, the bigger the fire */ if (vr)
        b.fuel0 = b.fuel * (0.35 + Math.random() * 0.9) * clamp(0.25 + Fu.level() * 1.2, 0.12, 1.4);
    }
    relics(vr && Wr.hard);
    Wr.J.forEach((j, i) => {
      j.F0 ??= j.F;
      j.M0 ??= j.M;
      const k = vr ? (0.62 + Math.random() * 0.72) * (wk.includes(i) ? 0.4 : 1) : 1;
      /* inside a stretch that holds, the joints are as strong as the frames themselves */
      j.hold = j.a.relic && j.a.relic === j.b.relic ? 1 : 0;
      j.F = j.F0 * (j.hold ? 6 : k);
      j.M = j.M0 * (j.hold ? 7 : k);
    });
    for (const j of Wr.J) {
      j.on = j.a.on && j.b.on;
      j.d = 0;
      j.wk = undefined;
      j.la = V3();
      j.aa = V3();
      j.q0.identity();
      j.ph = null;
      j.sn = 0;
      j.st = 0;
      j.wr = 0.25 + Math.random() * Math.random() * 1.9;
    }
    for (const r of Wr.ride) {
      r.c.matrix.multiplyMatrices(M4, r.o.matrixWorld);
      let v = !0,
        a = r.o;
      while (a && a !== Jet.root) {
        if (!a.visible && !Jet.parts[a.name] && !a.userData.deep) v = !1;
        a = a.parent;
      }
      r.c.visible = v;
    }
    Jet.root.visible = !1;
    Wr.group.visible = !0;
    Dm.U.uTl.value.set(0, 0, 0, 0);
    Wr.sync();
  };
  /* wounds from before: where a wing or the tail is missing the hull is already open */
  Wr.open0 = () => {
    if (Ct.on) return;
    for (const j of Wr.J) {
      if (j.on || !j.a.on || !j.a.fg) continue;
      if (j.root) Fg.open(j.a, Math.random() < 0.5 ? 0 : 1);
      else if (j.span) Fg.open(j.a, 1);
    }
  };
  Wr.stop = () => {
    Wr.on = !1;
    Wr.sled = Wr.air = !1;
    Fg.reset();
    Lo.clear();
    Du.reset();
    Wr.group.visible = !1;
    for (const b of Wr.B) b.g.visible = !1;
  };
  Wr.hist = [];
  Wr.sync = () => {
    for (const b of Wr.B) {
      if (!b.on) continue;
      b.g.quaternion.copy(b.q);
      b.g.position.copy(b.p).sub(t0.copy(b.c).applyQuaternion(b.q));
      b.u.uC0.value.z = b.cr;
      b.u.uC1.value.set(b.fd[0], b.fd[1], b.fl > 0 ? b.fr - b.fl : 99, b.fl > 0 ? 1 : 0);
      b.u.uC2.value.x = b.tear;
      b.u.uC2.value.y = b.burn;
      if (b.fg?.on === 3) Fg.hold(b);
    }
  };
  /* the middle of what is left, for the camera */
  Wr.focus = (o) => {
    let m = 0;
    o.set(0, 0, 0);
    for (const b of Wr.B)
      if (b.hull && (b.on || (b.shat && !Wr.air))) {
        const k = b.on ? b.m : b.m * 0.35;
        o.addScaledVector(b.p, k);
        m += k;
      }
    return m ? o.divideScalar(m) : o.copy(S.pos);
  };
  /* ---------- joints ---------- */
  const push = (b, r, j, s) => {
    b.v.addScaledVector(j, s * b.im);
    b.w.addScaledVector(t3.copy(r).cross(j), s * b.ii);
  };
  const crackAt = (j, ph) => {
    const u = j.a.u,
      v = j.b.u;
    if (j.cut) {
      u.uK1.value.x = v.uK0.value.x = Math.min(1, j.d);
      u.uK1.value.y = v.uK0.value.y = ph;
    } else if (j.span || j.b.k === 'finU' || (/1$/.test(j.b.k) && j.b.k[0] === 't')) {
      u.uK1.value.x = v.uK0.value.x = Math.min(1, j.d);
      u.uK1.value.y = v.uK0.value.y = ph;
    }
  };
  const snap = (j) => {
    if (!j.on) return;
    j.on = !1;
    Wr.broken++;
    const { a, b } = j;
    t0.copy(j.p).sub(b.c).applyQuaternion(b.q).add(b.p);
    const p = t0.clone(),
      v = a.v.clone().add(b.v).multiplyScalar(0.5);
    if (j.cut) {
      a.op = b.op = 1;
      a.tat[1].visible = b.tat[0].visible = a.hang[1].visible = b.hang[0].visible = !0;
      a.u.uK1.value.x = b.u.uK0.value.x = 0;
      a.tear = Math.max(a.tear, 0.05);
      b.tear = Math.max(b.tear, 0.05);
    } else if (j.span) {
      a.u.uK1.value.x = b.u.uK0.value.x = 0;
    }
    if (j.cut) Ct.spill(p, v, 4);
    Wr.ev('snap', p, v, j);
    if (Wr.hard)
      for (const c of [a, b])
        if (c.flame) {
          c.flame = 0;
          c.fire = Math.max(c.fire, 7 + Math.random() * 15);
        }
    /* the wind gets in at every break */
    if ((v.lengthSq() > 900 || (Wr.hard && Wr.t0 !== undefined)) && !Ct.on) {
      if (j.cut) {
        Fg.open(a, 1);
        Fg.open(b, 0);
      } else if (j.span) {
        Fg.open(a, 1);
        Fg.open(b, 0);
      } else if (j.root) {
        Fg.open(b, 0);
        Fg.open(a, 0);
        if (Wr.air) Fg.open(a, 1);
      } else if (j.pylon) Fg.open(b, 0);
      else if (b.fg) {
        Fg.open(b, 0);
      }
    }
    if (a.fuel > 0 && (j.span || j.root)) spill(a, p, v);
    if (b.fuel > 0 && (j.span || j.root)) spill(b, p, v);
  };
  /* where the skin is gone the frame has less to hold on to */
  Wr.weak = () => {
    for (const j of Wr.J) {
      if (!j.on || j.hold) continue;
      if (j.cut) j.d = Math.max(j.d, Math.min(0.97, Dm.ring(CUT[j.cut]) * 1.15));
      else if (j.span) j.d = Math.max(j.d, Math.min(0.97, Dm.box(j.b.sg < 0 ? 0 : 1, j.span) * 1.1));
    }
  };
  Wr.cutAt = (s) => {
    let q = null;
    for (const j of Wr.J) if (j.cut && j.on && (!q || Math.abs(CUT[j.cut] - s) < Math.abs(CUT[q.cut] - s))) q = j;
    if (q) snap(q);
  };
  const spill = (b, p, v) => {
    if (b.fuel0 <= 0 || b.leak > 0) return;
    b.leak = 1e-3;
    b.lp = p.clone();
    void v;
  };
  /* the joints that hold, packed: 25 numbers for each, and speed and spin of the bodies, 6 for each. Only plain numbers inside the eight rounds */
  const SJ = [];
  let SC = new Float64Array(64 * 25),
    SV = new Float64Array(64 * 6);
  const solveAll = (h, m) => {
    const B = Wr.B;
    let n = 0;
    if (SV.length < B.length * 6) SV = new Float64Array(B.length * 12);
    if (SC.length < Wr.J.length * 25) SC = new Float64Array(Wr.J.length * 50);
    const V = SV,
      C = SC,
      q = 0.16 / h;
    for (let i = 0, o = 0; i < B.length; i++, o += 6) {
      const { v, w } = B[i];
      B[i].so = o;
      V[o] = v.x;
      V[o + 1] = v.y;
      V[o + 2] = v.z;
      V[o + 3] = w.x;
      V[o + 4] = w.y;
      V[o + 5] = w.z;
    }
    for (const j of Wr.J) {
      if (!j.on) continue;
      const { a, b, ra, rb, x, e, la, aa } = j,
        c = n * 25;
      SJ[n++] = j;
      C[c] = ra.x;
      C[c + 1] = ra.y;
      C[c + 2] = ra.z;
      C[c + 3] = rb.x;
      C[c + 4] = rb.y;
      C[c + 5] = rb.z;
      C[c + 6] = x.x * q;
      C[c + 7] = x.y * q;
      C[c + 8] = x.z * q;
      C[c + 9] = e.x * q;
      C[c + 10] = e.y * q;
      C[c + 11] = e.z * q;
      C[c + 12] = la.x;
      C[c + 13] = la.y;
      C[c + 14] = la.z;
      C[c + 15] = aa.x;
      C[c + 16] = aa.y;
      C[c + 17] = aa.z;
      C[c + 18] = -j.k;
      C[c + 19] = -j.ki;
      C[c + 20] = j.F * (1 - 0.72 * j.d) * h;
      C[c + 21] = j.M * (1 - 0.72 * j.d) * h;
      C[c + 22] = a.im;
      C[c + 23] = b.im;
      C[c + 24] = 0;
    }
    if (!n) return;
    for (let r = 0; r < m; r++) {
      const back = r & 1,
        last = r === m - 1;
      for (let y = 0; y < n; y++) {
        const i = back ? n - 1 - y : y,
          c = i * 25,
          j = SJ[i],
          A = j.a.so,
          D = j.b.so,
          ai = C[c + 22],
          bi = C[c + 23],
          aw = j.a.ii,
          bw = j.b.ii,
          ax = C[c],
          ay = C[c + 1],
          az = C[c + 2],
          bx = C[c + 3],
          by = C[c + 4],
          bz = C[c + 5];
        let px = V[A + 3],
          py = V[A + 4],
          pz = V[A + 5],
          qx = V[D + 3],
          qy = V[D + 4],
          qz = V[D + 5];
        /* pull the two halves together */
        const dx = qy * bz - qz * by + V[D] - (py * az - pz * ay) - V[A],
          dy = qz * bx - qx * bz + V[D + 1] - (pz * ax - px * az) - V[A + 1],
          dz = qx * by - qy * bx + V[D + 2] - (px * ay - py * ax) - V[A + 2],
          k = C[c + 18],
          lx = C[c + 12],
          ly = C[c + 13],
          lz = C[c + 14],
          F = C[c + 20];
        let x = lx + (dx + C[c + 6]) * k,
          Y = ly + (dy + C[c + 7]) * k,
          z = lz + (dz + C[c + 8]) * k;
        const l = Math.sqrt(x * x + Y * Y + z * z);
        if (l > F) {
          const f = F / l;
          x *= f;
          Y *= f;
          z *= f;
        }
        C[c + 12] = x;
        C[c + 13] = Y;
        C[c + 14] = z;
        x -= lx;
        Y -= ly;
        z -= lz;
        V[D] += x * bi;
        V[D + 1] += Y * bi;
        V[D + 2] += z * bi;
        qx += (by * z - bz * Y) * bw;
        qy += (bz * x - bx * z) * bw;
        qz += (bx * Y - by * x) * bw;
        V[A] += x * -ai;
        V[A + 1] += Y * -ai;
        V[A + 2] += z * -ai;
        px += (ay * z - az * Y) * -aw;
        py += (az * x - ax * z) * -aw;
        pz += (ax * Y - ay * x) * -aw;
        /* and turn them back into line */
        const ex = qx - px,
          ey = qy - py,
          ez = qz - pz,
          g = C[c + 19],
          mx = C[c + 15],
          my = C[c + 16],
          mz = C[c + 17],
          M = C[c + 21];
        x = mx + (ex + C[c + 9]) * g;
        Y = my + (ey + C[c + 10]) * g;
        z = mz + (ez + C[c + 11]) * g;
        const t = Math.sqrt(x * x + Y * Y + z * z);
        if (t > M) {
          const f = M / t;
          x *= f;
          Y *= f;
          z *= f;
        }
        C[c + 15] = x;
        C[c + 16] = Y;
        C[c + 17] = z;
        x -= mx;
        Y -= my;
        z -= mz;
        V[D + 3] = qx + x * bw;
        V[D + 4] = qy + Y * bw;
        V[D + 5] = qz + z * bw;
        V[A + 3] = px + x * -aw;
        V[A + 4] = py + Y * -aw;
        V[A + 5] = pz + z * -aw;
        if (last) {
          /* what the yielding below asks for */
          j.la.set(C[c + 12], C[c + 13], C[c + 14]);
          j.aa.set(C[c + 15], C[c + 16], C[c + 17]);
          j.sf = l / F;
          j.sm = t / M;
          j.dvl = Math.sqrt(dx * dx + dy * dy + dz * dz);
          j.dwl = Math.sqrt(ex * ex + ey * ey + ez * ez);
          /* probe() still reads the last one */
          if (y === n - 1) dv.set(dx, dy, dz);
        }
      }
    }
    for (let i = 0, o = 0; i < B.length; i++, o += 6) {
      B[i].v.set(V[o], V[o + 1], V[o + 2]);
      B[i].w.set(V[o + 3], V[o + 4], V[o + 5]);
    }
  };
  /* ---------- contact ---------- */
  const hitR = { n: V3(), r: V3(), v: V3(), pen: 0, wet: !1, soft: 1, pulp: !1 };
  Wr.wall = null;
  Wr.solid = null;
  const probe = (p, b) => {
    hitR.wet = !1;
    hitR.sd = 0;
    hitR.soft = 1;
    hitR.cell = null;
    const W = Wr.wall;
    if (W) {
      const dx = p.x - W.x,
        dz = p.z - W.z,
        d = dx * W.nx + dz * W.nz,
        s = -dx * W.nz + dz * W.nx;
      if (d < 0 && d > -W.t && Math.abs(s) < W.w && p.y < W.h) {
        hitR.n.set(W.nx, 0, W.nz);
        hitR.pen = -d;
        hitR.wall = 1;
        return !0;
      }
    }
    hitR.wall = 0;
    if (Vs.nb && Vs.strike(p, b, hitR)) return !0;
    if (p.y > GY + 0.2) {
      if (Bd.strike(p, b, hitR)) return !0;
      if (hitR.pulp) {
        hitR.pulp = !1;
        pulp(b, p.clone(), hitR.n.clone(), hitR.v.clone());
        return !1;
      }
    }
    /* above everything that is not a mountain: no ground here */
    if (p.y > GY + 0.3 && !Vs.on(p.x, p.z)) return !1;
    const c = City.cls(p.x, p.z);
    if (c === 0 || c < 0) {
      if (p.y < 0) {
        hitR.n.set(0, 1, 0);
        hitR.pen = -p.y;
        hitR.wet = !0;
        return !0;
      }
      return !1;
    }
    {
      const g = c === 6 ? Vs.h(p.x, p.z) : GY - (Gd.on ? clamp(Gd.at(p.x, p.z), -0.3, 3) : 0);
      if (p.y < g) {
        c === 6 ? Vs.nrm(p.x, p.z, hitR.n) : hitR.n.set(0, 1, 0);
        hitR.pen = g - p.y;
        hitR.sd = Gd.on ? clamp(Gd.depth(p.x, p.z), 0, 1.2) * 0.34 : 0;
        return !0;
      }
    }
    return !1;
  };
  const lateral = (b, n, pen) => {
    /* flatten a barrel from the side */ t1.copy(n).negate().applyQuaternion(qm.copy(b.q).invert());
    const l = Math.hypot(t1.x, t1.y) || 1,
      x = t1.x / l,
      y = t1.y / l;
    if (b.fl <= 0) {
      b.fd = [x, y];
      let m = -9;
      for (const q of b.pts) m = Math.max(m, q.x * x + q.y * y);
      b.fr = m;
    } else if (b.fd[0] * x + b.fd[1] * y < 0.5) return !1;
    if (b.relic && b.fl > b.x[1] * 0.42) return !1;
    b.fl = Math.min(b.fl + pen, b.x[1] * 1.25);
    return !0;
  };
  const contact = (b, l, h) => {
    const crF = b.cr > 0 ? b.cr * b.L : 0,
      crB = b.cr < 0 ? -b.cr * b.L : 0;
    let x = l.x,
      y = l.y,
      z = l.z;
    if (b.hull) {
      const q0 = z - b.z0;
      if (q0 < crF) z = b.z0 + crF;
      if (q0 > b.L - crB) z = b.z0 + b.L - crB;
      if (b.fl > 0) {
        const q = x * b.fd[0] + y * b.fd[1] - (b.fr - b.fl);
        if (q > 0) {
          x -= b.fd[0] * q;
          y -= b.fd[1] * q;
        }
      }
    }
    {
      const { x: X, y: Y, z: Z, w: W } = b.q,
        c = b.c,
        u = x - c.x,
        v = y - c.y,
        w = z - c.z,
        i = 2 * (Y * w - Z * v),
        j = 2 * (Z * u - X * w),
        k = 2 * (X * v - Y * u);
      rb.set(u + W * i + Y * k - Z * j, v + W * j + Z * i - X * k, w + W * k + X * j - Y * i);
      t1.set(rb.x + b.p.x, rb.y + b.p.y, rb.z + b.p.z);
    }
    if (!probe(t1, b)) return;
    const n = t2.copy(hitR.n),
      P = t1.clone();
    dv.copy(b.w).cross(rb).add(b.v);
    const vn = dv.dot(n),
      sp = dv.length();
    let pen = hitR.pen;
    if (hitR.wet) {
      /* water: heavy drag, hard at speed */ b.wet = !0;
      const q = Math.min(0.5, h * (1.2 + sp * 0.055));
      im.copy(dv).multiplyScalar(((-b.m * q) / b.pts.length) * 1.6);
      im.y += ((b.m * h * Math.min(1.4, pen * 0.6) * 9.81 * 1.25) / b.pts.length) * 2.2;
      push(b, rb, im, 1);
      if (b.hull && vn < -22) {
        lateral(b, n, -vn * h * 0.35);
        b.tear = Math.min(0.62, b.tear + h * -vn * 0.05);
      }
      if (sp > 14) Wr.ev('spray', P, dv, b, sp);
      return;
    }
    const eng = b.k[0] === 'e',
      fast = vn < -7;
    b.hit = Wr.t;
    if (b.gear === undefined) Wr.t0 ??= Wr.t;
    Dm.rub(b, l, n, vn, sp, h);
    if (b.hull && fast && !b.pul) {
      t3.set(0, 0, 1).applyQuaternion(b.q);
      const an = t3.dot(n);
      if (Math.abs(an) > 0.42 && !(b.relic && Math.abs(b.cr) > 0.3)) {
        /* end on: the barrel folds up */ const front = an > 0;
        let c = front ? crF : crB;
        const g = pen / Math.abs(an) / b.L;
        if (b.cr >= 0 === front || Math.abs(b.cr) < 0.05) {
          const old = Math.abs(b.cr);
          b.cr = (front ? 1 : -1) * Math.min(1, old + g);
          const Fc = b.F >= 6 && b.F <= 10 ? 2.6e7 : b.F < 2 ? 5e6 : 1.15e7;
          im.copy(n).multiplyScalar(Math.min(Fc * h * 0.35, b.m * -vn * 0.2));
          push(b, rb, im, 1);
          Wr.ev('crush', P, dv, b, g * b.L, n);
          b.tear = Math.min(0.5, b.tear + g * 0.28);
          if (Math.abs(b.cr) > 0.93) pulp(b, P, n, dv);
          void c;
          return;
        }
      }
      const F0 = b.F >= 6 && b.F <= 10 ? 1.5e7 : 5.5e6;
      const want = b.m * 0.5 * -vn,
        mx = F0 * h;
      if (want > mx && lateral(b, n, Math.max(pen * 0.8, -vn * h * 0.5))) {
        im.copy(n).multiplyScalar(mx);
        push(b, rb, im, 1);
        b.tear = Math.min(0.5, b.tear + h * -vn * 0.02);
        const vt = t3.copy(dv).addScaledVector(n, -vn),
          tl = vt.length();
        if (tl > 1) push(b, rb, im.copy(vt).multiplyScalar(-Math.min(0.42 * mx, b.m * 0.2 * tl) / tl), 1);
        Wr.ev('grind', P, dv, b, sp, n);
        return;
      }
    }
    /* solid contact with friction */
    const kk = 1 / (b.im + rb.lengthSq() * b.ii * 0.7);
    let jn = -kk * (vn * (1 + (vn < -9 && !b.relic ? 0.12 : 0)) - Math.min((pen * 0.18) / h, b.relic ? 1.4 : 3));
    if (b.relic) {
      /* torn metal digs in: it does not roll and hop like a ball */
      b.w.multiplyScalar(1 - Math.min(0.2, h * 5));
      b.v.multiplyScalar(1 - Math.min(0.1, h * 0.9));
    }
    if (jn <= 0) return;
    const cap = (eng ? 9e6 : b.wing ? 2.6e6 : 1.1e7) * h;
    if (jn > cap && !b.hull) {
      b.tear = Math.min(b.wing ? 0.62 : 0.5, b.tear + -vn * h * (eng ? 0.05 : 0.35));
      if (b.wing) b.u.uC2.value.w = Math.min(1, b.u.uC2.value.w + -vn * h * 0.6);
      if (b.fuel0 > 0 && b.leak === 0 && vn < -14) spill(b, P, dv);
    }
    if (b.relic && -vn > 16) scar(b, P, n, dv);
    jn = Math.min(jn, cap * (hitR.wall || b.relic ? 6 : 2.5));
    im.copy(n).multiplyScalar(jn);
    push(b, rb, im, 1);
    t3.copy(dv).addScaledVector(n, -vn);
    const tl = t3.length();
    if (tl > 0.05) push(b, rb, im.copy(t3).multiplyScalar(-Math.min((0.46 + hitR.sd) * jn, kk * 0.8 * tl) / tl), 1);
    if (tl > 6) Wr.ev('grind', P, dv, b, tl, n);
    if (-vn > 6) Wr.ev('bang', P, dv, b, -vn, n);
    if (!b.hull && !b.relic && b.gear === undefined && -vn > (eng ? 34 : 21)) {
      Wr.shatter(b, P, n, dv);
      return;
    }
    if (b.gear !== undefined && (-vn > 15 || (Wr.t > 0.2 && sp > 34 && Math.random() < h * 5)) && !Ct.on) {
      Lo.gear(b, P, dv.clone(), n.clone());
      return;
    }
    if (pen > 0.4) {
      b.p.addScaledVector(n, Math.min(pen * 0.12, 0.3));
    }
  };
  /* a barrel that has been folded to nothing: it stops being structure and becomes wreckage */
  const pulp = (b, p, n, v) => {
    if (b.pul) return;
    if (b.relic) {
      scar(b, p, n, v);
      const s = b.v.length();
      b.v.multiplyScalar(0.94).addScaledVector(n, Math.max(0, -b.v.dot(n)) * 0.5 + 0.02 * s);
      b.cr = clamp(b.cr, -0.3, 0.3);
      return;
    }
    b.pul = !0;
    for (const j of Wr.J) if (j.on && (j.a === b || j.b === b)) snap(j);
    b.tear = Math.max(b.tear, 0.46);
    if (b.hull) Ct.spill(p, b.v, 5);
    Wr.ev('pulp', p, v, b, n);
    const s = b.v.length(),
      ins = (b.inb !== undefined && Wr.t - b.inb < 0.12) || n.y > 0.6;
    /* inside a building the remains are carried along; against ground or a wall they stop */ b.v
      .multiplyScalar(ins ? 0.8 : 0.12)
      .addScaledVector(n, ins ? 0 : 1 + s * 0.05)
      .add(V3(rn() * s * 0.16, Math.random() * s * 0.12, rn() * s * 0.16));
    b.w.set(rn() * 3, rn() * 2, rn() * 3);
    if (b.fuel0 > 0) spill(b, p, v);
    apart(b, p, n, v, ins);
  };
  /* nothing is left that could hold it together: it flies off as the plates and frames it was made of */
  const apart = (b, p, n, v, ins) => {
    if (!b.fg || b.fg.on === 1 || b.fg.on === 2) return;
    const s = v.length(),
      vn = v.dot(n);
    if (!ins) b.v.copy(v).addScaledVector(n, -vn * 1.12).multiplyScalar(0.62);
    if (b.fuel0 > 0) {
      b.ig = 0;
      Wr.ev('fuel', p.clone(), b.v.clone(), b, 1);
    }
    Fg.burst(b, { at: p, k: clamp(4 + s * 0.13, 5, 24), n: ins ? null : n, fire: b.lit || b.fire > 0 ? 0.5 : 0.14, big: b.tough ? 0.75 : 0.36 });
    Sh.skin(p, b.v, 14, 7 + s * 0.08, 0.55, { r: b.hull ? 4 : 2.5 });
    Gt.burst('skin', p, b.v, 620, 7 + s * 0.12, { r: b.hull ? 5 : 3, n: ins ? null : n });
    Gt.burst(b.hull ? 'fluff' : 'dark', p, b.v, b.hull ? 260 : 120, 6 + s * 0.08, { r: 4 });
  };
  /* a part that has been torn away bit by bit lets go of its neighbours */
  Wr.lose = (b) => {
    for (const j of Wr.J) if (j.on && (j.a === b || j.b === b)) snap(j);
  };
  Wr.shatter = (b, p, n, v) => {
    if (b.relic && b.on) return scar(b, p.clone(), n.clone(), v.clone());
    if (!b.on || !b.fg || b.fg.on === 1 || b.fg.on === 2) return;
    for (const j of Wr.J) if (j.on && (j.a === b || j.b === b)) snap(j);
    apart(b, p.clone(), n.clone(), v.clone(), !1);
  };
  /* mass of everything still joined to a body */
  let asT = -1;
  Wr.asm = (b) => {
    if (asT !== Wr.t) {
      asT = Wr.t;
      let k = 0;
      const S2 = [];
      Wr.am = [];
      for (const q of Wr.B) q.as = -1;
      for (const q of Wr.B) {
        if (!q.on || q.as >= 0) continue;
        let m = 0;
        S2.push(q);
        q.as = k;
        while (S2.length) {
          const x = S2.pop();
          m += x.m;
          for (const j of Wr.J)
            if (j.on && (j.a === x || j.b === x)) {
              const y = j.a === x ? j.b : j.a;
              if (y.on && y.as < 0) {
                y.as = k;
                S2.push(y);
              }
            }
        }
        Wr.am[k++] = m;
      }
    }
    return Wr.am[b.as] || b.m;
  };
  /* ---------- the air: every surface carries its own lift and drag, barrels only drag. Whatever is stronger than a joint breaks it ---------- */
  const vl = V3(),
    fo = V3(),
    AREA = {
      wL0: 92,
      wL1: 74,
      wL2: 45,
      wL3: 32,
      wL4: 21,
      finL: 46,
      finU: 28,
      tL0: 38,
      tL1: 17,
    };
  const wind = (b, h) => {
    vl.copy(b.v).applyQuaternion(qm.copy(b.q).invert());
    const rho = 0.6125 * Math.exp(-Math.max(0, b.p.y) / 9000),
      V = vl.length();
    if (V < 2) return;
    if (b.wing) {
      const A = AREA[b.k.replace('R', 'L')] || 20,
        fin = b.k[0] === 'f',
        up = fin ? vl.x : vl.y,
        a = Math.atan2(-up, -vl.z) + (b.wi !== undefined ? 0.045 : 0),
        q = rho * (up * up + vl.z * vl.z) * A,
        t = ss(0.24, 0.4, Math.abs(a)),
        cl = mix(4.7 * a, 1.05 * Math.sin(2 * a), t),
        cd = 0.02 + mix(0.05 * cl * cl, 1.7 * Math.sin(a) ** 2, t),
        l = Math.hypot(up, vl.z) || 1,
        y = (cl * -vl.z - cd * up) / l,
        z = (cl * up - cd * vl.z) / l;
      fo.set(fin ? y * q : -vl.x * Math.abs(vl.x) * rho * 3, fin ? -vl.y * Math.abs(vl.y) * rho * 3 : y * q, z * q);
      /* the lift acts ahead of the middle of a torn-off wing: it goes head over heels */
      t0.set(0, 0, -b.x[2] * 0.42).cross(fo).applyQuaternion(b.q);
      b.w.addScaledVector(t0, b.ii * h);
    } else if (b.hull) {
      const c = Math.hypot(vl.x, vl.y),
        k = -rho * 0.95 * b.x[0] * 2 * b.L * c;
      fo.set(vl.x * k, vl.y * k, -vl.z * Math.abs(vl.z) * rho * (b.op ? 24 : 1.6));
    } else fo.copy(vl).multiplyScalar(-rho * V * (b.k[0] === 'e' ? 3.4 : 2.2));
    const m = fo.length(),
      mx = (b.m * V * 0.4) / h;
    if (m > mx) fo.multiplyScalar(mx / m);
    fo.applyQuaternion(b.q);
    b.v.addScaledVector(fo, b.im * h);
    b.w.multiplyScalar(1 - h * 0.12);
  };
  /* ---------- step ---------- */
  Wr.ev = () => {};
  const sub = (h) => {
    Wr.t += h;
    for (const b of Wr.B) {
      if (!b.on || b.rest > 1.4) continue;
      b.v.y -= 9.81 * h;
      if (Wr.air && b.hit === undefined) {
        wind(b, h);
        continue;
      }
      const s = b.v.length(),
        vt = VT[b.k[0]] || 80;
      b.v.multiplyScalar(1 - Math.min(0.2, ((9.81 * s) / (vt * vt)) * h));
      b.w.multiplyScalar(1 - h * 0.25);
      if (b.pul) b.w.multiplyScalar(1 - h * 2);
    }
    for (const j of Wr.J) {
      if (!j.on) continue;
      const { a, b } = j;
      j.ra = (j.ra || V3()).copy(j.p).sub(a.c);
      if (a.cr < 0) {
        /* anchor follows the folded end */ const z = a.z0 + a.L * (1 + a.cr);
        if (j.p.z > z) j.ra.z = z - a.c.z;
      }
      if (a.cr > 0) {
        const z = a.z0 + a.L * a.cr;
        if (j.p.z < z) j.ra.z = z - a.c.z;
      }
      j.ra.applyQuaternion(a.q);
      j.rb = (j.rb || V3()).copy(j.p).sub(b.c);
      if (b.cr > 0) {
        const z = b.z0 + b.L * b.cr;
        if (j.p.z < z) j.rb.z = z - b.c.z;
      }
      if (b.cr < 0) {
        const z = b.z0 + b.L * (1 + b.cr);
        if (j.p.z > z) j.rb.z = z - b.c.z;
      }
      j.rb.applyQuaternion(b.q);
      j.x = (j.x || V3()).copy(b.p).add(j.rb).sub(a.p).sub(j.ra);
      qm.copy(a.q).multiply(j.q0).invert();
      qn.copy(b.q).multiply(qm);
      const sg = qn.w < 0 ? -2 : 2;
      j.e = (j.e || V3()).set(qn.x * sg, qn.y * sg, qn.z * sg);
      if (j.k === undefined || 1) {
        j.k = 1 / (a.im + b.im + j.ra.lengthSq() * a.ii * 0.67 + j.rb.lengthSq() * b.ii * 0.67);
        j.ki = 1 / (a.ii + b.ii);
      }
      j.la.multiplyScalar(0.85);
      j.aa.multiplyScalar(0.85);
      push(b, j.rb, j.la, 1);
      push(a, j.ra, j.la, -1);
      b.w.addScaledVector(j.aa, b.ii);
      a.w.addScaledVector(j.aa, -a.ii);
    }
    solveAll(h, Wr.t > 0.9 ? 6 : 8);
    /* yielding and cracking */
    for (const j of Wr.J) {
      if (!j.on) continue;
      if ((j.cut || j.root || j.span) && (j.b.hit === undefined || Wr.t - j.b.hit > 0.2) && (Wr.air ? Wr.t > 0.25 : Wr.t > 1.3 && j.b.p.y > GY + 12) && !Ct.on) {
        /* out of control: the air stream beats on a hull that was made to meet it head on */
        const B2 = j.b,
          V2 = B2.v.lengthSq();
        if (V2 > 2500 && !j.hold) {
          t1.set(0, 0, 1).applyQuaternion(B2.q);
          const c = t1.dot(B2.v),
            sl = Math.min(1, Math.max(0, 1 - (c * c) / V2) * 1.6);
          j.d += h * (V2 / 19600) * (0.22 + sl * 2.4) * j.wr;
        }
      }
      /* once it has struck, the blow runs on through the frame: joint after joint gives way as long as it still moves fast */
      if (Wr.t0 !== undefined && !j.hold && !Ct.on && (j.cut || j.root || j.span || j.pylon)) {
        const v = j.b.v.length();
        if (Wr.t - Wr.t0 > 0.12 * j.wr)
          j.d += h * (0.25 + j.wr * 0.75) * Math.max(v > 16 ? Math.min(1.6, (v - 10) / 55) : 0, Wr.hard && Wr.t - Wr.t0 < 5 ? 0.7 : 0);
      }
      const s = Math.max(j.sf, j.sm);
      j.st = Math.max(j.st * 0.98, Math.min(s, 1.5));
      if (s > (j.hold ? 1.6 : 0.97)) {
        const ov = 1.2 + Math.min(26, j.dvl * 1.5 + j.dwl * 9 + j.x.length() * 26 + j.e.length() * 22);
        j.d += h * ov * (j.cut || j.span || j.root ? 1 : 1.8);
        if (j.ph === null) {
          /* cracks start on the side in tension */ qm.copy(j.b.q).invert();
          t1.copy(j.aa).applyQuaternion(qm);
          if (j.cut) {
            const m = Math.hypot(t1.x, t1.y);
            const a = m > 1e-3 ? Math.atan2(-t1.y, t1.x) + (Math.random() - 0.5) * 0.5 : Math.random() * TAU;
            j.ph = (((a / TAU) % 1) + 1) % 1;
          } else j.ph = (t1.z * (j.b.sg || 1) > 0 ? 0.2 : 0.75) + rn() * 0.12;
          Wr.ev('crack', t2.copy(j.p).sub(j.b.c).applyQuaternion(j.b.q).add(j.b.p).clone(), j.b.v, j);
        }
        const el = j.e.length();
        if (el > 0.02) {
          /* metal bends before it lets go */ qm.copy(j.a.q).invert().multiply(j.b.q);
          j.q0.slerp(qm, Math.min(1, h * 24));
        }
        crackAt(j, j.ph);
      }
      if (j.d >= 1 || j.x.length() > (j.hold ? 2.2 : 1.1)) snap(j);
    }
    for (const b of Wr.B) {
      if (!b.on || b.rest > 1.4) continue;
      /* high in the air there is nothing to touch: looked at every few hundredths of a second */
      if ((b.cl = (b.cl || 0) - h) > 0) continue;
      const R = Math.max(b.x[0], b.x[1], b.x[2]) * 1.8 + 2,
        T = 0.05,
        q = R + b.v.length() * T;
      if (b.p.y - q > GY + 340 && !Vs.nb && !Wr.wall) {
        b.cl = T;
        continue;
      }
      for (const l of b.pts) contact(b, l, h);
    }
    for (const b of Wr.B) {
      if (!b.on || b.rest > 1.4) continue;
      const wl = b.w.length();
      if (wl > 14) b.w.multiplyScalar(14 / wl);
      b.p.addScaledVector(b.v, h);
      const l = b.w.length();
      if (l > 1e-5) b.q.premultiply(ql.setFromAxisAngle(t1.copy(b.w).divideScalar(l), l * h)).normalize();
      /* what a sensor on this frame would read */ const g = t1
        .copy(b.v)
        .sub(b.lv)
        .divideScalar(h * 9.81);
      b.lv.copy(b.v);
      b.a.lerp(g, 0.06);
      b.gp = Math.max(b.gp, b.a.length());
    }
  };
  /* held rigid on rails before a test */
  Wr.place = () => {
    for (const b of Wr.B) {
      if (!b.on) continue;
      b.q.copy(S.q);
      b.p.copy(b.c).applyQuaternion(S.q).add(S.pos);
      b.v.copy(S.vel);
      b.w.set(0, 0, 0);
      b.lv.copy(S.vel);
      b.gp = 0;
      b.a.set(0, 0, 0);
    }
    Wr.sync();
  };
  Wr.step = (dt) => {
    if (!Wr.on || Wr.sled || !(dt > 0)) return;
    /* finer steps only while there is time for them */
    let n = Math.max(1, Math.min(26, Math.ceil(dt / (/* the blow itself needs the finest steps, what tumbles about afterwards does not */ Wr.t > 2.2 ? 1 / 240 : Wr.t > 0.9 ? 1 / 340 : (G.rdt || 0.016) > 0.022 || Wr.ms > 3 ? 1 / 480 : H))));
    const h = dt / n,
      T0 = performance.now();
    for (let i = 0; i < n; i++) sub(h);
    Wr.ms = Math.max(performance.now() - T0, (Wr.ms || 0) * 0.97);
    let e = 0;
    for (const b of Wr.B) {
      if (!b.on) continue;
      const s = b.v.lengthSq();
      e += 0.5 * b.m * s;
      if (s < 0.6 && b.w.lengthSq() < 0.08 && Wr.t > 1.5) b.rest += dt;
      else if (b.rest < 1.4) b.rest = 0;
      if (b.wing && !b.tough && b.tear > 0.47 && s > 500) {
        Wr.shatter(b, t0.copy(b.p), t1.copy(b.v).normalize().negate(), b.v);
        continue;
      }
      if (b.leak > 0) {
        b.leak += dt;
        if (b.leak < 2.2) Wr.ev('fuel', b.p, b.v, b, dt);
      }
      if (b.fire > 0) b.burn = Math.min(1, b.burn + dt * 0.35);
      if (b.fg?.on === 3) Fg.tear(b, dt);
    }
    Wr.E = e;
    if ((Wr.wk = (Wr.wk || 0) + 1) % 6 === 1) Wr.weak();
    Wr.sync();
  };
}
