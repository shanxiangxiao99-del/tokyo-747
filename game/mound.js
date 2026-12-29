/* The heap itself. What a house leaves is mostly broken stone and dust: this surface follows the height of the rubble and closes the gaps between the big pieces. */
const Md = {};
{
  const TQ = 32,
    CNT = 25;
  let tex,
    mesh,
    aT,
    n = 0,
    data;
  Md.init = () => {
    const { PG, PN } = Bd.I;
    data = new Float32Array(PN * PN).fill(0);
    tex = new THREE.DataTexture(data, PN, PN, THREE.RedFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = !0;
    const g = new THREE.InstancedBufferGeometry(),
      P = [],
      I = [];
    for (let j = 0; j <= TQ; j++) for (let i = 0; i <= TQ; i++) P.push(i, 0, j);
    for (let j = 0; j < TQ; j++)
      for (let i = 0; i < TQ; i++) {
        const a = j * (TQ + 1) + i,
          b = a + 1,
          c = a + TQ + 1,
          d = c + 1;
        (i + j) & 1 ? I.push(a, c, b, b, c, d) : I.push(a, c, d, a, d, b);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    aT = new THREE.InstancedBufferAttribute(new Float32Array(CNT * CNT * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aT', aT);
    g.instanceCount = 0;
    Md.u = { tPg: { value: tex }, uPg: { value: V3() } };
    const m = G.mat(
      `attribute vec2 aT;uniform sampler2D tPg;uniform vec3 uPg;varying vec3 vP;varying float vHh;
float H(ivec2 p){return texelFetch(tPg,clamp(p,ivec2(0),ivec2(799)),0).r;}
void main(){ivec2 p=ivec2(aT*32.+position.xz+.5);float h=H(p);
 /* the raw heights are lumpy: a little smoothing, then stones of its own */
 float s=(H(p+ivec2(1,0))+H(p-ivec2(1,0))+H(p+ivec2(0,1))+H(p-ivec2(0,1)))*.25;h=mix(h,s,.5);vHh=h;
 vec3 w=vec3(uPg.x+float(p.x)*uPg.z,4.,uPg.y+float(p.y)*uPg.z);
 float k=smoothstep(.05,.9,h);w.xz+=(vec2(h1(vec2(p)),h1(vec2(p)+7.))-.5)*2.*k;w.y+=h*.86+(h1(vec2(p)+3.)-.45)*min(h*.5,1.1)-.12*(1.-k)-.02;
 vP=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying vec3 vP;varying float vHh;
/* broken stone: every cell is one lump with its own tilt and colour */
void lumps(vec2 p,out vec3 n,out float id,out float e){vec2 c=floor(p),f=p-c;float a=9.,b=9.;vec2 q=vec2(0.);for(int y=-1+uZ;y<=1;y++)for(int x=-1+uZ;x<=1;x++){vec2 o=vec2(x,y),r=vec2(h1(c+o),h1(c+o+19.7)),d=o+r-f;float l=dot(d,d);if(l<a){b=a;a=l;q=c+o;}else if(l<b)b=l;}id=h1(q+3.1);e=sqrt(b)-sqrt(a);n=vec3(h1(q+5.)-.5,.75,h1(q+11.)-.5);}
void main(){if(vHh<.1)discard;vec3 V=normalize(vP-uCam),g=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(g,V)>0.)g=-g;float D=length(vP-uCam),px=D*.0011;
 vec3 ag=abs(g);vec2 p=ag.y>.55?vP.xz:ag.x>ag.z?vP.zy*vec2(1.,1.15)+31.:vP.xy*vec2(1.,1.15)+57.;vec3 n1,n2,n3;float i1,i2,i3,e1,e2,e3;p+=vec2(VN(p,.9),VN(p+31.,.9))*.7;lumps(p*.9,n1,i1,e1);lumps(p*2.9+7.,n2,i2,e2);lumps(p*9.7+31.,n3,i3,e3);
 float f2=smoothstep(.5,.12,px),f3=smoothstep(.16,.03,px);
 vec3 n=normalize(g*1.3+n1*.45+n2*.8*f2+n3*.9*f3);
 float id=mix(i1,i2,.5);vec3 a=mix(vec3(.36,.345,.32),vec3(.54,.52,.48),fract(i2*5.3+i1));a=mix(a,vec3(.36,.2,.14),step(.9,i2)*f2);a=mix(a,vec3(.13,.13,.14),step(.93,fract(i2*9.1))*f2);a=mix(a,vec3(.6,.57,.5),step(.88,fract(i3*7.7))*f3*.7);
 a*=.86+.14*smoothstep(0.,.3,e1);a*=mix(1.,.68+.32*smoothstep(0.,.25,e2),f2);a*=mix(1.,.62+.38*smoothstep(0.,.22,e3),f3);a*=.86+.28*fract(i3*3.3+id);
 /* fine dust lies on top */a=mix(a,vec3(.43,.41,.375),.34*smoothstep(.3,.9,n.y)*(.6+.4*VN(vP.xz,.7)));
 if(uWet>0.)a*=1.-.4*uWet;a*=1.-.8*burnt(vP);
 float sv=sunVis(vP,n),ao=skyAO(vP,vec3(0.,1.,0.));vec3 c=litv(a,vP,n,mix(.8,1.,smoothstep(0.,.3,e1))*mix(1.,ao,.6),sv);
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { u: Md.u, side: THREE.DoubleSide },
    );
    mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = !1;
    G.scene.add(mesh);
  };
  /* rubble does not stand in cliffs: steeper than about 35 degrees it runs down */
  const slide = (PG, PN, r) => {
    const x0 = Math.max(1, r.x0 - 2),
      x1 = Math.min(PN - 2, r.x1 + 2),
      z0 = Math.max(1, r.z0 - 2),
      z1 = Math.min(PN - 2, r.z1 + 2);
    if ((x1 - x0) * (z1 - z0) > 90000) return;
    let mv = 0;
    for (let q = 0; q < 3; q++)
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const o = z * PN + x,
            h = PG[o];
          if (h < GY + 1.6) continue;
          for (const k of [1, -1, PN, -PN]) {
            const e = PG[o] - PG[o + k] - 1.7;
            if (e > 0) {
              PG[o] -= e * 0.24;
              PG[o + k] += e * 0.24;
              mv = 1;
            }
          }
        }
    if (mv) {
      r.x0 = Math.min(r.x0, x0);
      r.x1 = Math.max(r.x1, x1);
      r.z0 = Math.min(r.z0, z0);
      r.z1 = Math.max(r.z1, z1);
      Md.more = 6;
    }
  };
  let t = 0;
  Md.step = (dt) => {
    const I = Bd.I,
      r = I.pd;
    t -= dt;
    if (r.x1 < r.x0 || t > 0) return;
    t = 0.12;
    const { PG, PN } = I;
    I.where0(Md.u.uPg.value);
    slide(PG, PN, r);
    /* only what changed goes to the graphics card */
    const x0 = Math.max(0, r.x0),
      x1 = Math.min(PN - 1, r.x1),
      z0 = Math.max(0, r.z0),
      z1 = Math.min(PN - 1, r.z1),
      A = aT.array;
    for (let z = z0; z <= z1; z++) for (let x = x0, o = z * PN + x0; x <= x1; x++, o++) data[o] = PG[o] - GY;
    const R = G.test.R,
      w = x1 - x0 + 1,
      h = z1 - z0 + 1;
    if (!Md.up || w * h > 60000) tex.needsUpdate = !0;
    else {
      const b = new Float32Array(w * h);
      for (let z = 0; z < h; z++) b.set(data.subarray((z + z0) * PN + x0, (z + z0) * PN + x0 + w), z * w);
      const s = new THREE.DataTexture(b, w, h, THREE.RedFormat, THREE.FloatType);
      R.copyTextureToTexture(new THREE.Vector2(x0, z0), s, tex);
      s.dispose();
    }
    Md.up = 1;
    Md.on ??= new Set();
    for (let b = Math.floor((z0 - 1) / TQ); b <= Math.floor((z1 + 1) / TQ); b++) for (let a = Math.floor((x0 - 1) / TQ); a <= Math.floor((x1 + 1) / TQ); a++) if (a >= 0 && b >= 0 && a < CNT && b < CNT) Md.on.add(b * CNT + a);
    if (Md.on.size !== n) {
      let i = 0;
      for (const k of Md.on) {
        A[i++] = k % CNT;
        A[i++] = (k / CNT) | 0;
      }
      n = Md.on.size;
      mesh.geometry.instanceCount = n;
      aT.needsUpdate = !0;
    }
    if (Md.more > 0) Md.more--;
    else {
      r.x0 = r.z0 = 1e9;
      r.x1 = r.z1 = -1;
    }
  };
  /* the window has moved (Bd.follow): all of it anew */
  Md.moved = (on) => {
    const { PG, PN } = Bd.I;
    for (let i = 0; i < PN * PN; i++) data[i] = PG[i] - GY;
    tex.needsUpdate = !0;
    Bd.I.where0(Md.u.uPg.value);
    Md.on = new Set(on);
    const A = aT.array;
    let i = 0;
    for (const k of on) {
      A[i++] = k % CNT;
      A[i++] = (k / CNT) | 0;
    }
    n = on.length;
    mesh.geometry.instanceCount = n;
    aT.needsUpdate = !0;
  };
  Md.reset = () => {
    if (!n) return;
    n = 0;
    Md.on.clear();
    mesh.geometry.instanceCount = 0;
    data.fill(0);
    tex.needsUpdate = !0;
  };
}
