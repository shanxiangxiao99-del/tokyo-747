/* The lamps the aircraft carries, as lamps: what matters is what they light.
   The spot of base.js (uSp, uSd) lights every wall, roof and road in its way; here are the shafts one sees in haze and rain,
   and the numbers for the skin: beacons that turn it red, strobes at the wing tips, the spill of the landing lights on the wing roots. */
const Bm = { on: 0 };
{
  const L = 620,
    HA = 0.3 /* half the angle of the cone drawn */,
    o = [],
    p0 = V3(),
    d0 = V3(),
    q0 = new THREE.Quaternion(),
    Z = V3(0, 0, -1);
  let U = null;
  const make = () => {
    const r = Math.tan(HA) * L * 1.04,
      g = new THREE.ConeGeometry(r, L, 20, 1, false);
    /* apex in the origin, opens towards -z */
    g.translate(0, -L / 2, 0);
    g.rotateX(Math.PI / 2);
    U = { uK: { value: 0 }, uFr2: { value: 0 }, tZ: Fx.U.tZ, uNF: Fx.U.uNF };
    for (let i = 0; i < 3; i++) {
      const u = { ...U, uA: { value: V3() }, uD: { value: V3(0, 0, -1) }, uI: { value: 0 } },
        m = G.mat(
          'varying vec4 vS;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;vS=gl_Position;}'.replace(
            'varying vec4 vS;',
            'varying vec4 vS;varying vec3 vP;',
          ),
          `varying vec4 vS;varying vec3 vP;uniform vec3 uA,uD;uniform float uI,uK,uFr2;uniform sampler2D tZ;uniform vec2 uNF;
void main(){vec2 s=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,s,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));
 vec3 e=vP-uCam;float t1=length(e);vec3 rd=e/t1;t1=min(t1,t1*l/vS.w);
 /* where the ray comes into the cone */
 vec3 c=uCam-uA;float C2=${(Math.cos(HA) ** 2).toFixed(5)},dv=dot(rd,uD),cv=dot(c,uD),a=dv*dv-C2,b=2.*(dv*cv-dot(rd,c)*C2),q=cv*cv-dot(c,c)*C2,t0=0.;
 if(q<0.||cv<0.){float h=b*b-4.*a*q;if(h<=0.)discard;h=sqrt(h);float x=(-b-h)/(2.*a),y=(-b+h)/(2.*a),m=min(x,y),n=max(x,y);t0=m>0.&&cv+m*dv>0.?m:n;if(t0<0.||cv+t0*dv<0.)discard;}
 if(t0>=t1)discard;
 float sum=0.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+uFr2));
 for(int i=uZ;i<14;i++){float f=(float(i)+j)/14.,t=mix(t0,t1,f);vec3 w=c+rd*t;float r2=dot(w,w),k=dot(w,uD)*inversesqrt(r2);k=exp((k-1.)*210.)+.03*exp((k-1.)*34.);
  vec3 W=uCam+rd*t;float n=T3(W*.021+vec3(uT*.05,0.,0.)).r;sum+=k/(r2+26.)*(.55+.9*n)*smoothstep(${L}.,${L * 0.45}.,sqrt(r2));}
 float ph=.35+1.9*pow(max(dot(-rd,uD),0.),5.)+.25*max(dot(rd,uD),0.);
 float v=sum/14.*(t1-t0)*uI*uK*ph;gl_FragColor=vec4(vec3(1.,.95,.86)*v,0.);}`,
          { tr: !0, dw: !1, side: THREE.BackSide, u },
        );
      m.depthTest = !1;
      m.blending = THREE.CustomBlending;
      m.blendSrc = m.blendDst = THREE.OneFactor;
      m.blendEquation = THREE.AddEquation;
      const k = new THREE.Mesh(g, m);
      k.frustumCulled = !1;
      k.visible = !1;
      k.renderOrder = 4;
      Fx.pScene.add(k);
      (Fx.extra ??= []).push(m);
      o.push(k);
    }
  };
  const LP = [
    [-4.2, -1.7, -9.6, 'wiL'],
    [4.2, -1.7, -9.6, 'wiR'],
    [0, -4.4, -25.8, 'fusF'],
  ];
  /* on: the aircraft flies and the lamps burn; ra: height over the ground */
  Bm.step = (dt, on, ra) => {
    const u = G.u,
      nt = u.uNt.value,
      wet = u.uWet.value,
      SP = u.uSp.value,
      SD = u.uSd.value;
    /* below 3000 m the crew has them on; by day one hardly sees what they light */
    const want = on ? 1 : 0;
    Bm.on += (want - Bm.on) * Math.min(1, dt * 6);
    const lampOn = (i) => (Jet.parts[LP[i][3]].userData.on !== !1 && (i < 2 || S.gear > 0.9) ? 1 : 0),
      n = lampOn(0) + lampOn(1) + lampOn(2) * 0.4,
      k = Bm.on * mix(0.12, 1, ss(0.05, 0.7, nt));
    if (!on || k * n < 0.01) SP.w = 0;
    else {
      /* straight ahead and a little down, more so on the ground */
      d0.set(0, S.gnd ? -0.035 : -0.075, -1)
        .normalize()
        .applyQuaternion(S.q);
      p0.set(lampOn(0) && lampOn(1) ? 0 : lampOn(0) ? -4.2 : 4.2, -1.9, -11)
        .applyQuaternion(S.q)
        .add(S.pos);
      SP.set(p0.x, p0.y, p0.z, (62000 / G.expo) * k * (n / 2.4));
      SD.set(d0.x, d0.y, d0.z, 0);
    }
    if (!o.length) {
      if (!SP.w || !Fx.pScene) return;
      make();
    }
    /* clean air shows little, haze more, rain most */
    U.uK.value =
      (0.00016 + 0.0005 * Math.min(1, wet) + 0.0002 * clamp((u.uHaze.value - 1) / 4, 0, 1)) * ss(0.2, 0.9, nt);
    U.uFr2.value = (U.uFr2.value + 0.618) % 1;
    o.forEach((m, i) => {
      m.visible = SP.w > 0 && !!lampOn(i) && U.uK.value > 1e-5;
      if (!m.visible) return;
      p0.set(LP[i][0], LP[i][1], LP[i][2]).applyQuaternion(S.q).add(S.pos);
      m.position.copy(p0);
      m.quaternion.copy(q0.setFromUnitVectors(Z, d0));
      m.updateMatrixWorld();
      const w = m.material.uniforms;
      w.uA.value.copy(p0);
      w.uD.value.copy(d0);
      w.uI.value = SP.w * (i === 2 ? 0.25 : 0.5);
    });
  };
  /* how bright the beacon and the strobes are right now: the same clock as the points of places.js */
  Bm.pulse = (T) => {
    const f = ((T * 0.95) % 1) - 0.12;
    return [Math.exp(-f * f * 260), (T * 0.7) % 1 > 0.94 ? 1 : 0];
  };
}
