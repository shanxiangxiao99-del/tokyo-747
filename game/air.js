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
  const NM = LV > 1 ? 420 : LV ? 220 : 80,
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
 float sp=length(uRv);vec3 d=uRv/max(sp,.1);float L=clamp(sp*.0075,.12,2.)*(.5+aP.w);vec3 e=p-uCam;float D=length(e);vec3 sd=normalize(cross(d,e/max(D,.01))+1e-5);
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
  /* ---------- 3. the air made visible: a small volume that flies with the aircraft and is marched through like a cloud.
     Water comes out where the pressure drops: over a wing pulled hard, in the disc behind the shock near the speed of sound; thin haze shows how the stream parts round the hull and winds up behind the tips ---------- */
  let am = null,
    fm = null,
    cm2 = null,
    T0,
    T1,
    T2,
    T3t,
    UA;
  const mkVol = () => {
    const W = Jet.wing;
    UA = {
      uJI: { value: new THREE.Matrix4() },
      uAk: { value: V4() },
      uAt: { value: V4() },
      uBl: { value: V3() },
      uBh: { value: V3() },
      uWg: { value: [0, 8, 16, 24, 32.2].map((x) => V3(W.LE(Math.max(2.8, x)), W.C(Math.max(2.8, x)), W.Y(Math.max(2.8, x)))) },
    };
    am = Fx.pass(
      Fx.REC +
        `uniform mat4 uJI;uniform vec4 uAk,uAt;uniform vec3 uBl,uBh,uWg[5];
vec3 wg(float x){float f=clamp(x/8.,0.,3.999);int i=int(f);return mix(uWg[i],uWg[i+1],f-float(i));}
float wet(vec3 q){float d=0.,x=abs(q.x),K=q.x<0.?uAk.x:uAk.y;
 if(K>.01&&x>2.7&&x<33.){vec3 w=wg(x);float u=(q.z-w.x)/w.y;if(u>-.04&&u<2.){float t=max(x-3.2,0.)/29.,c=clamp(u,0.,1.);
  float h=q.y-w.z-uAt.z*t*t-w.y*(.2*c*(1.-c)+.01)+max(u-1.,0.)*w.y*.1;
  float H=w.y*(.035+.17*K)*smoothstep(-.03,.3,u)*(1.-.75*smoothstep(.5+.4*K,1.+.9*K,u))+.12;
  if(h>-.5&&h<H*1.7){vec3 p=vec3(q.x*.075,q.y*.11,(q.z-uAt.x*.4)*.03);float n=T3(p).r*.55+T3(p*vec3(3.1,3.3,3.7)+.31).g*.45;
   float pf=.45+1.1*T3(vec3(q.x*.03+3.,uAt.y*.23,.3)).b;
   d+=K*pf*smoothstep(-.25,.12,h)*smoothstep(1.05,.2,h/H+(n-.5)*1.5)*smoothstep(-.02,.12,u-.05*n)*smoothstep(1.+.95*K,.45+.3*K,u+(n-.5)*.7)*smoothstep(33.,29.5,x)*smoothstep(2.7,4.6,x)*1.5;}}}
 if(uAk.z>.01){float r=length(vec2(q.x,(q.y-.2)*1.06));if(r>2.6&&r<30.){vec2 e=q.xy/r;
  /* the same mist as over the wing, only wrapped round: soft folds that stream aft, thick near the wing, fraying outwards, gone at once behind the shock */
  vec3 p=vec3(e*.62+r*.03,(q.z-uAt.x*.4)*.026);float n=T3(p).r*.55+T3(p*vec3(2.6,2.6,3.4)+.31).g*.45,m=T3(vec3(e*.21+4.,uAt.y*.19)).b;
  float zr=11.-r*r*.0075+(n-.5)*1.6,zf=-8.+r*.62+(m-.5)*7.,R=17.+9.*m,a=q.z-zf,b=zr-q.z;
  if(a>0.&&b>0.)d+=uAk.z*(.45+1.1*m)*smoothstep(0.,6.,a)*smoothstep(0.,.9,b)*(.16+.84*exp(-b*.27))*smoothstep(1.05,.15,(r-3.)/(R-3.)+(n-.5)*1.5)*smoothstep(2.8,4.6,r)*.72;}}
 return d;}
/* the haze, asked where it would be had the aircraft not come: pushed out round the hull, turned round the two cores behind the tips */
float flow(vec3 q){float hz=smoothstep(-37.,-29.,q.z)*smoothstep(44.,27.,q.z);vec2 p=q.xy-vec2(0.,.4);float r=length(p),bh=smoothstep(6.,34.,q.z);
 p*=sqrt(max(r*r-11.5*hz,0.))/max(r,.1);
 float sg=q.x<0.?-1.:1.;vec2 c=vec2(sg*(30.5-.02*max(q.z,0.)),1.4+uAt.z*.9-.022*max(q.z-18.,0.)),k=q.xy-c;float r2=dot(k,k),an=sg*bh*(q.z-6.)*.42*uAt.w/(r2*.22+1.6),cs=cos(an),sn=sin(an);
 vec2 k2=vec2(cs*k.x-sn*k.y,sn*k.x+cs*k.y);p=mix(p,c+k2-vec2(0.,.4),bh*smoothstep(16.,5.,sqrt(r2)));
 float z=q.z-uAt.x;float a=T3(vec3(p*.052,z*.0052)).r*.55+T3(vec3(p*.19+.4,z*.011)).g*.45;
 /* close to the aircraft only: along the hull and in the cores behind the tips */float w=exp(-max(r-3.6,0.)*.24)*.7+bh*exp(-r2*.12)*1.2;
 return smoothstep(.56,.9,a)*w*smoothstep(uBl.z,uBl.z+12.,q.z)*smoothstep(uBh.z,uBh.z-30.,q.z);}
void main(){float z=TZ(vUv).r;vec3 rw=uCam,w=wpos(vUv,z);float D=length(w-rw);vec3 dw=(w-rw)/D;if(z>=FAR)D=1e9;if(dw.y<0.)D=min(D,-rw.y/dw.y);
 vec3 ro=(uJI*vec4(rw,1.)).xyz,rd=mat3(uJI)*dw,sd=mat3(uJI)*uSun;vec3 iv=1./(rd+vec3(1e-6));
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))));vec3 C=vec3(0.);float T=1.;
 float mu=max(dot(dw,uSun),0.),fw=.42+1.35*pow(mu,5.);vec3 sky=(uAmb*1.35+uSide*1.05)*.9/PI,sn=uSunC*fw*.9/PI;
 if(uAk.w>.004){vec3 a=(uBl-ro)*iv,b=(uBh-ro)*iv,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,1.5)),t1=min(min(mx.x,min(mx.y,mx.z)),D);
  if(t1>t0){float dt=(t1-t0)/float(HST),t=t0+dt*j,s=0.;for(int i=uZ;i<HST;i++){s+=flow(ro+rd*t)*smoothstep(2.,16.,t);t+=dt;}float k=1.-exp(-s*dt*uAk.w*.05);C+=k*(sky+sn*.75);T*=1.-k;}}
 if(uAk.x+uAk.y+uAk.z>.02){vec3 lo=uAk.z>.01?vec3(-34.,-25.,-10.):vec3(-33.5,-3.5,-11.),hi=uAk.z>.01?vec3(34.,25.,34.):vec3(33.5,7.5+uAt.z,37.);vec3 a=(lo-ro)*iv,b=(hi-ro)*iv,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,.5)),t1=min(min(mx.x,min(mx.y,mx.z)),D);
  if(t1>t0){float dt=max((t1-t0)/float(VS),.22),t=t0+dt*j;for(int i=uZ;i<VS;i++){if(t>t1)break;vec3 p=ro+rd*t;float d=wet(p);if(d>.004){float o=wet(p+sd*.7)*.9+wet(p+sd*2.4)*1.8,k=1.-exp(-d*dt*.75);C+=T*k*(sky*(.55+.45*exp(-d*.5))+sn*(exp(-o*.8)*.92+.08));T*=1.-k;if(T<.02)break;}t+=dt;}}}
 if(T>.997)discard;gl_FragColor=vec4(aerial(C/max(1.-T,1e-3),uCam,uCam+dw*min(D,90.))*(1.-T),T);}`,
      { ...Fx.U, ...UA },
      { g: !0, d: { VS: LV > 1 ? 42 : LV ? 30 : 18, HST: LV > 1 ? 18 : 12 } },
    );
    /* the grain is taken out by the neighbours at the same distance, then by the picture before: the air flies with us, so it stands still on the screen */
    fm = Fx.pass(
      Fx.REC +
        `uniform sampler2D tR,tH;uniform float uKeep;
void main(){vec2 e=1./vec2(textureSize(tR,0));float l0=lz(min(TZ(vUv).r,.99999)),ws=0.;vec4 a=vec4(0.),lo=vec4(1e9),hi=vec4(-1e9);
 for(int q=uZ;q<25;q++){vec2 o=vec2(q%5-2,q/5-2),u=vUv+o*e;float l=lz(min(TZ(u).r,.99999)),g=exp(-dot(o,o)*.2)/(.03+min(abs(l-l0)/min(l,l0),4.));vec4 s=textureLod(tR,u,0.);if(max(abs(o.x),abs(o.y))<1.5){lo=min(lo,s);hi=max(hi,s);}a+=s*g;ws+=g;}
 a/=ws;vec4 h=clamp(textureLod(tH,vUv,0.),lo,hi);gl_FragColor=mix(a,h,uKeep);}`,
      { ...Fx.U, tR: { value: null }, tH: { value: null }, uKeep: { value: 0 } },
      { g: !0 },
    );
    cm2 = Fx.pass(`uniform sampler2D tR,tH;void main(){vec4 c=textureLod(tR,vUv,0.),a=textureLod(tH,vUv,0.);gl_FragColor=vec4(c.rgb*a.a+a.rgb,c.a*a.a);}`, {
      tR: { value: null },
      tH: { value: null },
    });
  };
  /* c: the clouds as they are; gives back what is to be laid over the picture */
  let keep = 0;
  Ar.U = () => UA;
  Ar.draw = (R, c, cut) => {
    const k = UA.uAk.value;
    if (!am || k.x + k.y + k.z + k.w < 0.008 || G.airOff) {
      keep = 0;
      return c;
    }
    const w = c.image.width,
      h = c.image.height;
    if (!T0 || T0.width !== w || T0.height !== h) {
      for (const t of [T0, T1, T2, T3t]) t?.dispose();
      T0 = Fx.rt(w, h);
      T1 = Fx.rt(w, h);
      T2 = Fx.rt(w, h);
      T3t = Fx.rt(w, h);
      keep = 0;
    }
    if (cut) keep = 0;
    R.setRenderTarget(T0);
    R.setClearColor(0, 1);
    R.clear();
    R.setClearColor(0, 0);
    Fx.run(am, T0);
    fm.uniforms.tR.value = T0.texture;
    fm.uniforms.tH.value = T2.texture;
    fm.uniforms.uKeep.value = keep;
    Fx.run(fm, T1);
    const t = T1;
    T1 = T2;
    T2 = t;
    keep = 0.62;
    cm2.uniforms.tR.value = c;
    cm2.uniforms.tH.value = T2.texture;
    Fx.run(cm2, T3t);
    return T3t.texture;
  };
  Ar.init = () => {
    mkMotes();
    mkRib();
    mkVol();
  };
  /* ---------- every picture ---------- */
  const lp = V3(),
    cv = V3();
  let lt = 0,
    kL = 0,
    kR = 0,
    kc = 0,
    dz = 0,
    was = 0,
    kh = 0,
    bang = 0,
    thru = 0;
  const M0 = new THREE.Matrix4();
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
    const lo = (S.gta ? clamp((g - 2.1) / 2.3, 0, 1) * ss(85, 140, V) : clamp((g - 1.22) / 1.25, 0, 1) * ss(66, 115, V)) * hum + (S.buf || 0) * 0.4,
      as = clamp((S.w.z || 0) * 0.35, -0.4, 0.4),
      a = 1 - Math.exp(-dt * 9);
    kL += ((air && Jet.parts.wiL.userData.on ? clamp(lo * (1 + as), 0, 1) : 0) - kL) * a;
    kR += ((air && Jet.parts.wiR.userData.on ? clamp(lo * (1 - as), 0, 1) : 0) - kR) * a;
    dz = (dz + V * dt) % 40000;
    const kk = air ? ss(284, 312, V) * (1 - ss(340, 358, V)) * (0.6 + 0.5 * Ar.gust) * clamp(hum, 0.55, 1) : 0;
    kc += (kk + bang * 0.8 - kc) * (1 - Math.exp(-dt * (kk > kc ? 5 : 9)));
    bang = Math.max(0, bang - dt * 1.6);
    /* through the wall: one hard blow, the cloud bursts open and is gone */
    if (air && V > 339 && !thru) {
      thru = 1;
      bang = 1;
      Ar.boom = G.t;
      Bl.shake = Math.max(Bl.shake || 0, 0.9);
      Snd.sonic?.();
    }
    if (V < 318) thru = 0;
    kh += ((alive && LV > 0 ? ss(70, 170, V) * (0.12 + 0.13 * hum + 0.45 * clamp((g - 1.3) / 2, 0, 1) + 0.6 * (Sk.bo || 0) + 0.12 * (Rn.on || 0)) : 0) - kh) * (1 - Math.exp(-dt * 2.5));
    UA.uAk.value.set(Math.min(1, kL + kc * 0.7), Math.min(1, kR + kc * 0.7), kc, Ar.in ? 0 : kh);
    if (alive) {
      M0.compose(S.pos, S.q, v0.set(1, 1, 1));
      UA.uJI.value.copy(M0).invert();
      UA.uAt.value.set(dz, t % 1000, S.fx || 0, 0.35 + clamp((g - 0.6) * 0.8, 0, 1.6));
      UA.uBl.value.set(-44, -13, -46);
      UA.uBh.value.set(44, 15, 66);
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
    U1.uK.value = ss(60, 230, sp) * (0.1 + 0.18 * low + 0.3 * (Sk.bo || 0) + 0.12 * clamp((g - 1.5) / 3, 0, 1) + (Rn.on ? -0.1 : 0)) * inside * (alive || Wr.on ? 1 : 0);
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
    kL = kR = kc = kh = bang = 0;
    cv.set(0, 0, 0);
  };
}
