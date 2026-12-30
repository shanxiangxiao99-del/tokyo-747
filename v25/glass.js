/* Glass: the shape and look of every shard, and which panes let go when something bursts nearby.
   A shard has no fixed model. The graphics card works its outline out of a number, so no two are alike:
   long curved splinters, triangles, ragged plates, and little dice where the glass was tempered. */
const Gs = { q: [], done: new Set() };
{
  /* rim corner, side (+1/-1), and for the cut edge which edge it belongs to (-1: a face) */
  Gs.verts = () => {
    const P = [],
      I = [];
    for (const s of [1, -1]) {
      const o = P.length / 3;
      for (let i = 0; i < 6; i++) P.push(i, s, -1);
      for (const [a, b, c] of [[0, 1, 5], [1, 2, 5], [2, 4, 5], [2, 3, 4]]) s > 0 ? I.push(o + a, o + c, o + b) : I.push(o + a, o + b, o + c);
    }
    for (let e = 0; e < 6; e++) {
      const o = P.length / 3,
        f = (e + 1) % 6;
      P.push(e, 1, e, f, 1, e, f, -1, e, e, -1, e);
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return [P, I];
  };
  Gs.vert = `
vec2 rimP(float i,float s,float dc){vec2 r;float k=h1(vec2(s,11.)),a=h1(vec2(s,i*1.7+3.)),e=h1(vec2(s,i*2.3+31.));
 if(dc>.5){float t=(i+(a-.5)*.7)*1.0472;r=vec2(cos(t),sin(t)*.86)*(.72+.34*e);}
 else if(k<.42){float x=i<.5?-1.:i<1.5?-.42+.4*(e-.5):i<2.5?.34+.4*(e-.5):i<3.5?1.:i<4.5?.3+.4*(e-.5):-.36+.4*(e-.5),y=i<.5||i>2.5&&i<3.5?0.:(i<2.5?-1.:1.)*(.035+.15*a*a);r=vec2(x,y+(h1(vec2(s,12.))-.5)*.62*(x*x-.35));}
 else if(k<.76){float j=floor(i*.5);if(i-2.*j>.5){float j2=mod(j+1.,3.);float t0=(j+(h1(vec2(s,j*3.4+3.))-.5)*.62)*2.0944,t1=(j2+(h1(vec2(s,j2*3.4+3.))-.5)*.62)*2.0944;vec2 p=vec2(cos(t0),sin(t0)*.7)*(.35+.75*h1(vec2(s,j*4.6+31.))),q=vec2(cos(t1),sin(t1)*.7)*(.35+.75*h1(vec2(s,j2*4.6+31.)));vec2 d=q-p;r=mix(p,q,.35+.3*a)+vec2(d.y,-d.x)*(e-.4)*.16;}
  else{float t=(j+(a-.5)*.62)*2.0944;r=vec2(cos(t),sin(t)*.7)*(.35+.75*e);}}
 else{float t=(i+(a-.5)*.8)*1.0472;r=vec2(cos(t),sin(t)*.66)*(.42+.6*e);}
 return r;}
/* q: corner as above, s: its number, sz: half its length, dc: a die of tempered glass */
void shard(vec3 q,float s,float sz,float dc,out vec3 v,out vec3 n){vec2 p=rimP(q.x,s,dc);float th=dc>.5?sz*(.5+.3*h1(vec2(s,41.))):min(.0045+.0035*h1(vec2(s,42.)),sz*.12);
 v=vec3(p.x*sz,q.y*th,p.y*sz);if(dc>.5&&q.y>0.)v.xz*=.8+.2*h1(vec2(s,q.x+50.));
 if(q.z<0.)n=vec3(0.,q.y,0.);else{vec2 d=rimP(mod(q.z+1.,6.),s,dc)-rimP(q.z,s,dc);n=normalize(vec3(d.y,0.,-d.x)+1e-4);}}
`;
  /* vK: 1 on the cut edge, its number, how small it is on the picture, 1 for dice */
  Gs.frag = `varying vec3 vP,vN;varying vec4 vK;
void main(){vec3 V=vP-uCam;float D=length(V);V/=D;vec3 n=normalize(vN+(1.-vK.x)*.05*vec3(sin(vP.z*23.+vK.y*50.),0.,sin(vP.x*19.+vK.y*70.)));if(dot(n,V)>0.)n=-n;
 vec3 R=reflect(V,n);float nv=max(dot(-V,n),0.),F=.045+.955*pow(1.-nv,5.);F=2.*F/(1.+F);float sv=sunVis(vP,vec3(0.)),rs=max(dot(R,uSun),0.);
 vec3 E=(uAmb*.6+uSide*.9)/PI+bounce()*.35+dynL(vP,n)*.3,env=R.y>0.?skyL(vec3(R.x,max(R.y,.01),R.z)):mix(skyL(normalize(vec3(R.x,.01,R.z)))*.45,bounce()*.8,smoothstep(0.,-.25,R.y));
 vec3 Vt=normalize(V+n*.35*(vK.y-.3));float th=pow(max(dot(Vt,uSun),0.),24.);
 float al;vec3 c;
 /* conchoidal ripples on a break: parts of it catch the light, parts stay dark */
 float rp=.5+.5*sin(dot(vP,vec3(61.,83.,47.))+vK.y*40.+4.*sin(dot(vP,vec3(-29.,17.,37.))));
 if(vK.x>.5&&vK.w<.5){/* the cut edge gathers light from the whole sheet */float g=.25+.75*rp*rp;al=.42+.4*g;vec3 gr=mix(vec3(.1,.42,.31),vec3(.42,.78,.66),g*vK.y);
  c=(E*(.35+.75*g)+uSunC*sv*(.02+.13*g*max(dot(n,uSun),0.)+.05*vK.y))*gr+env*F*.7+uSunC*sv*(pow(rs,60.)*3.*g+th*.35);}
 else{float cr=max(vK.z*.8,vK.w*(.3+.5*rp));/* crumbs are full of tiny cracks and look paler */float a0=mix(.09,.4,cr);al=F+a0*(1.-F);
  c=env*F+(E+uSunC*sv*.08)*mix(vec3(.22,.46,.4),vec3(.55,.76,.7),cr)*a0+uSunC*sv*(pow(rs,700.)*26.+pow(rs,50.)*.35+th*.1*cr);}
 vec3 T=airT(uCam,vP);gl_FragColor=vec4(c*T+skyL(normalize(vec3(V.x,max(V.y,.003),V.z)))*(1.-T)*al,al);}`;
  Gs.mat = (vs) => {
    const m = G.mat(vs, Gs.frag, { tr: !0, dw: !1, side: THREE.DoubleSide, u: { uGp: Gt.u } });
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    return m;
  };
  /* the big shards that bounce about (shards.js) */
  Gs.body = () => {
    const g = new THREE.BufferGeometry(),
      [P, I] = Gs.verts();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    return [
      g,
      Gs.mat(
        `varying vec3 vP,vN;varying vec4 vK;${Gs.vert}
void main(){float s=fract(float(gl_InstanceID)*.61803)*97.+3.,sz=length(instanceMatrix[0].xyz);if(sz<1e-4){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 v,n;shard(position,s,sz,0.,v,n);mat3 M=mat3(instanceMatrix)/sz;
 vP=instanceMatrix[3].xyz+M*v;vN=M*n;vK=vec4(step(0.,position.z),h1(vec2(s,7.)),0.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      ),
    ];
  };
  /* ---------- panes ---------- */
  /* the same sums as in the facade shader (city.js), so the pieces come out of the panes that are seen to break */
  const f32 = Math.fround,
    fr = (x) => x - Math.floor(x),
    h1 = (x, y) => {
      let a = fr(f32(x) * 0.1031),
        b = fr(f32(y) * 0.1031);
      const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
      return fr((a + d + b + d) * (a + d));
    };
  const CAP = G.level > 1 ? 1100 : G.level ? 460 : 90,
    PF = G.level > 1 ? 90 : G.level ? 40 : 10;
  const facade = (sd0, st) => {
    const sd = sd0 * 977,
      r2 = h1(sd, 2),
      r3 = h1(sd, 3),
      r4 = h1(sd, 4);
    if (st < 0.5) return { sd, fh: 2.9, bw: 2.4 + r2 * 1.5, ww: 0.5 + 0.18 * r2, wh: 0.4 + 0.12 * r4, keep: 0.75 };
    if (st < 1.5) return { sd, fh: 3, bw: 6 + r2, ww: 0.985, wh: 0.56, keep: 1 };
    if (st < 2.5) return { sd, fh: 3.7, bw: 2.2 + r2 * 1.5, ww: 0.55 + 0.2 * r3, wh: 0.48 + 0.12 * r4, keep: 1 };
    if (st < 3.5) return { sd, fh: 3.8, bw: 1.5 + r2 * 0.6, ww: 0.95, wh: 0.46 + 0.1 * r3, keep: 1 };
    if (st < 4.5) return { sd, fh: 4.1, bw: r4 < 0.5 ? 1.5 : 1.8, ww: 0.965, wh: r3 < 0.4 ? 0.965 : 0.9, keep: 1 };
    if (st < 5.5) return { sd, fh: 4.1, bw: 3.1, ww: 0.66, wh: 0.94, keep: 1 };
    return null;
  };
  Gs.clear = () => {
    Gs.q.length = 0;
    Gs.done.clear();
  };
  /* a blast at p breaks windows as far as R: list the panes, nearest first */
  Gs.shock = (p, R) => {
    if (!City.near) return;
    const seen = new Set(),
      L = [],
      cam = G.cam.position;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const q of City.near(p.x + a * R * 0.7, p.z + b * R * 0.7)) {
          const r = q[7],
            k = q[8];
          if (!r?.B || r === City.px) continue;
          const id = r.id ? r.id : (r.id = ++uid),
            key = id * 1e5 + k;
          if (seen.has(key)) continue;
          seen.add(key);
          one({ x: q[0], z: q[1], w: q[2], d: q[3], a: q[5], y0: r.Y[k], h: r.B[k * 4], sd: r.B[k * 4 + 2], st: r.B[k * 4 + 3], key }, p, R, L, cam);
        }
    for (const B of Bd.L) {
      if (!B.left || Math.hypot(B.x - p.x, B.z - p.z) > R + Math.hypot(B.w, B.d) / 2) continue;
      const id = B.r.id ? B.r.id : (B.r.id = ++uid),
        key = id * 1e5 + B.k;
      if (seen.has(key)) continue;
      seen.add(key);
      one({ x: B.x, z: B.z, w: B.w, d: B.d, a: B.a, y0: B.y0, h: B.h, sd: B.sd, st: B.st, key }, p, R, L, cam);
    }
    /* too many to follow: those near the blow and near the eye count most */
    if (L.length > CAP) {
      L.sort((a, b) => a.o - b.o);
      L.length = CAP;
    }
    for (const e of L) {
      Gs.done.add(e.key);
      Gs.q.push(e);
    }
    Gs.q.sort((a, b) => a.t - b.t);
  };
  let uid = 0;
  const one = (B, p, R, L, cam) => {
    const F = facade(B.sd, B.st);
    if (!F) return;
    const c = Math.cos(B.a),
      s = Math.sin(B.a),
      dx = p.x - B.x,
      dz = p.z - B.z,
      pu = c * dx + s * dz,
      pv = -s * dx + c * dz,
      off = (1 - F.wh) * 0.62;
    if (Math.abs(pu) > B.w / 2 + R || Math.abs(pv) > B.d / 2 + R) return;
    const j0 = Math.max(0, Math.floor((p.y - R - B.y0) / F.fh)),
      j1 = Math.min(Math.floor((B.h - 1.2) / F.fh), Math.floor((p.y + R - B.y0) / F.fh));
    for (let f = 0; f < 4; f++) {
      const zf = f < 2,
        W = zf ? B.w : B.d,
        o = (zf ? B.d : B.w) / 2,
        sg = f === 0 || f === 2 ? 1 : -1,
        /* the outward normal in the building's own axes */ nu = zf ? 0 : sg,
        nv = zf ? sg : 0,
        dn = (zf ? pv * sg : pu * sg) - o;
      if (Math.abs(dn) > R || (!zf && B.st < 0.5)) continue;
      const along = (zf ? pu : pv) + W / 2,
        i0 = Math.max(0, Math.floor((along - R) / F.bw)),
        i1 = Math.min(Math.floor((W - 0.7) / F.bw), Math.floor((along + R) / F.bw));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const a = (i + 0.5) * F.bw,
            y = B.y0 + (j + off + F.wh / 2) * F.fh,
            d = Math.hypot(a - along, y - p.y, dn),
            k = 1 - d / R;
          if (k <= 0) continue;
          const hb = h1(i + F.sd + 61, j + F.sd + 61);
          if (hb > k * k * 1.9 || (F.keep < 1 && h1(i + F.sd + 77, j + F.sd + 77) > F.keep)) continue;
          const key = B.key + ':' + f + ':' + i + ':' + j;
          if (Gs.done.has(key)) continue;
          const l = a - W / 2,
            u = zf ? l : sg * o,
            v = zf ? sg * o : l,
            x = B.x + c * u - s * v,
            z = B.z + s * u + c * v,
            dc = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
          L.push({
            key,
            x,
            y,
            z,
            nx: c * nu - s * nv,
            nz: s * nu + c * nv,
            tx: zf ? c : -s,
            tz: zf ? s : c,
            hu: (F.ww * F.bw) / 2,
            hv: (F.wh * F.fh) / 2,
            k,
            ki: h1(h1(i + F.sd + 71, j + F.sd + 71) * 97, 11.3),
            t: G.t + d * 0.0072 + 0.05 * hb,
            dc,
            o: dc * 0.4 + d,
          });
        }
    }
  };
  const p0 = { x: 0, y: 0, z: 0 },
    v0 = { x: 0, y: 0, z: 0 },
    fo = { r: 0, T: 0, th: 0 };
  /* a few panes every picture; the pieces are thrown with a time to start in the future, so nothing comes late */
  Gs.step = () => {
    const Q = Gs.q;
    if (!Q.length) return;
    let n = 0;
    while (Q.length && n < PF && Q[0].t < G.t + 0.06) {
      const e = Q.shift();
      n++;
      if (Bd.L.length && !standing(e)) continue;
      const tmp = e.ki < 0.16,
        lam = !tmp && e.ki < 0.3,
        A = e.hu * e.hv * 4,
        fr2 = Math.min(1, tmp ? 1 : e.k * (lam ? 0.18 : 0.75)),
        m = Math.round(clamp(60 / Math.max(e.dc, 12), 0.25, 1.7) * A * fr2 * (tmp ? 34 : 11));
      /* pieces leave from the middle outwards, over about half a second */
      for (let q = 0; q < 4; q++) {
        const u = (q + 0.5) / 4,
          a = Math.random() * TAU,
          r = u * Math.min(1, 0.4 + e.k),
          cu = Math.cos(a) * r * e.hu * 0.8,
          cv = Math.sin(a) * r * e.hv * 0.8;
        p0.x = e.x + e.tx * cu + e.nx * 0.05;
        p0.y = e.y + cv;
        p0.z = e.z + e.tz * cu + e.nz * 0.05;
        const w = 0.5 + 2.6 * e.k * e.k * Math.random();
        v0.x = e.nx * w;
        v0.y = 0;
        v0.z = e.nz * w;
        fo.r = Math.min(e.hu, e.hv) * 0.9;
        fo.T = Math.max(0, e.t - G.t) + 0.12 + u * 0.5 + Math.random() * 0.1;
        fo.s = tmp ? 1 : 1.5;
        Gt.burst(tmp ? 'dice' : 'glass', p0, v0, Math.ceil(m / 2.4), tmp ? 0.7 : 0.55, fo);
        if (!tmp && e.dc < 260) {
          fo.s = 4.6;
          Gt.burst('glass', p0, v0, 4 + 9 * e.k, 0.25, fo);
        }
      }
    }
  };
  /* is the wall this pane sat in still there? */
  const standing = (e) => {
    if (!City.hit(e.x - e.nx * 0.5, e.y, e.z - e.nz * 0.5)) return !!Bd.where(e.x - e.nx * 0.5, e.y, e.z - e.nz * 0.5);
    return !0;
  };
}
