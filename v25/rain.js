/* Rain: falling drops, water on the cockpit glass with working wipers, lightning and thunder, umbrellas, spray from the wheels. */
const Rn = { on: 0, fl: 0, a: 0 };
{
  const rn = () => Math.random() - 0.5,
    v0 = V3(),
    v1 = V3(),
    v2 = V3(),
    q0 = new THREE.Quaternion(),
    NS = G.level > 1 ? 26000 : G.level ? 13000 : 2400 /* all of them only in a cloudburst */,
    BOX = V3(76, 40, 76),
    m4 = new THREE.Matrix4();
  let st,
    fl,
    gl,
    wn,
    ln,
    bolt,
    umb,
    G2 = null,
    nT = 9,
    fq = [],
    base = null,
    sh = { n: 1, f: 0, x: 0, z: 0, r: 2000, q: [], a: 1 },
    sp0 = V3(),
    wp = 0,
    wk = 0;
  Rn.init = () => {
    /* ---- streaks: a box of drops that belongs to the world and is wrapped around the camera ---- */
    {
      const g = new THREE.InstancedBufferGeometry(),
        p = new Float32Array(NS * 4),
        r = RNG(77);
      for (let i = 0; i < p.length; i++) p[i] = r();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4));
      g.instanceCount = NS;
      const m = G.mat(
        `attribute vec4 aP;uniform vec3 uOf,uBx,uRv;uniform float uPxR,uEx,uK,uJk;uniform vec3 uJp;uniform mat3 uJm;uniform sampler2D tHm;varying vec2 vU;varying float vA;varying vec4 vS;varying vec3 vP;
    void main(){vec3 c=uCam,p0=aP.xyz*uBx+uOf-c,n=floor(p0/uBx);
     /* every time a drop leaves the box and comes in again on the other side it is another drop in another place: nothing ever plays twice */
     p0+=vec3(fract(sin(dot(n.yz,vec2(12.99,78.23))+aP.w*91.7)*43758.5),fract(sin(dot(n.xz,vec2(39.35,11.13))+aP.w*57.3)*24634.6),fract(sin(dot(n.xy,vec2(73.16,52.23))+aP.w*31.1)*35791.1))*uBx;
     vec3 p=mod(p0,uBx)-.5*uBx+c;vec3 rv=uRv;float sp=length(rv);vec3 d=rv/max(sp,.1);float L=clamp(sp*uEx,.1,1.5)*(.6+.8*fract(aP.w*7.3));vec3 e=p-c;float D=length(e);vec3 s=normalize(cross(d,e/max(D,.01))+1e-5);float w0=.0011+.0024*aP.w*aP.w*aP.w,w=max(w0,D*uPxR*.5);/* right before the eye it is out of focus */float bl=.018*smoothstep(7.,1.,D);w+=bl;
     /* it comes in sheets, thick and thin, and is lost in its own mist further off */float sh=smoothstep(.2,.8,vn(p.xz*.027+vec2(uT*.11,-uT*.07)));vA=min(1.,w0/w*2.6)*smoothstep(.5*uBx.x,.22*uBx.x,D)*smoothstep(.8,3.,D)*uK*(.35+1.1*sh);
     vec2 u=(p.xz-vec2(-25076.))/49152.;float h=textureLod(tHm,u,0.).r;if(p.y<h||p.y<0.)vA=0.;
     /* nothing falls inside the cabin, and standing still nothing falls under the wings and the belly */
     vec3 j=uJm*(p-uJp);if(uJk>0.&&abs(j.z)<37.){float r=j.x*j.x/13.7+(j.y-.4)*(j.y-.4)/21.;if(r<1.)vA=0.;float ax=abs(j.x),top=ax<3.4?0.:-1.9+(ax-3.4)*.1;if(uJk>1.&&j.y<top&&(ax<3.3||ax<31.&&j.z>-9.5+ax*.78&&j.z<8.5+ax*.36))vA=0.;}
     vec3 q=p+s*position.x*w+d*(position.y-.5)*L;vU=vec2(position.x,position.y);vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);vS=gl_Position;if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
        `varying vec2 vU;varying float vA;varying vec4 vS;varying vec3 vP;uniform sampler2D tZ;uniform vec2 uNF;void main(){vec2 u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));if(l<vS.w)discard;vec3 d=normalize(vP-uCam);vec3 c=skyL(normalize(vec3(d.x,.35+abs(d.y),d.z)))*1.25+dynL(vP,vec3(0.,1.,0.))*.18+vec3(1.,.72,.42)*.02*uNt*uNt*exp(-max(vP.y-8.,0.)/16.);float a=vA*(1.-vU.x*vU.x)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y)*.5;gl_FragColor=vec4(c*a,a*.3);}`,
        {
          tr: !0,
          dw: !1,
          side: THREE.DoubleSide,
          u: {
            uOf: { value: V3() },
            uBx: { value: BOX },
            uRv: { value: V3(0, -9, 0) },
            uPxR: City.pix,
            uEx: { value: 0.02 },
            uK: { value: 0 },
            uJk: { value: 0 },
            uJp: { value: V3() },
            uJm: { value: new THREE.Matrix3() },
            tZ: Fx.U.tZ,
            uNF: Fx.U.uNF,
            tHm: G.u.tHm,
          },
        },
      );
      m.depthTest = !1;
      m.blending = THREE.CustomBlending;
      m.blendSrc = THREE.OneFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
      m.blendSrcAlpha = THREE.ZeroFactor;
      m.blendDstAlpha = THREE.OneFactor;
      m.blendEquation = THREE.AddEquation;
      st = new THREE.Mesh(g, m);
      st.frustumCulled = !1;
      st.renderOrder = 5;
      st.visible = !1;
      Fx.pScene.add(st);
      /* ---- rain in flight: the drops lie on tubes round the way one flies, near ones and far ones. A drop draws the line it covers while the eye is open,
         so all of them run together where one is heading, as they do in truth. Every square of a tube has its own dice: nothing comes round again ---- */
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      const f = G.mat(
        'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        `varying vec2 vU;uniform sampler2D tZ;uniform mat4 uIVP;uniform vec3 uRv;uniform float uPxR,uK,uAd,uEx;
void main(){float z=textureLod(tZ,vU,0.).r;vec4 h4=uIVP*vec4(vU*2.-1.,z*2.-1.,1.);vec3 e=h4.xyz/h4.w;float D=length(e);vec3 rd=e/D;if(z>=.9999999)D=1e9;
 float V=length(uRv);vec3 ax=-uRv/max(V,.1),s1=normalize(abs(ax.y)<.9?cross(ax,vec3(0.,1.,0.)):cross(ax,vec3(1.,0.,0.))),s2=cross(ax,s1);
 float ca=dot(rd,ax),sa=sqrt(max(1.-ca*ca,1e-5)),ph=atan(dot(rd,s2),dot(rd,s1))/6.2831853+.5,L=clamp(V*uEx,.12,1.7),A=0.,M=0.;vec2 cs=vec2(dot(rd,s1),dot(rd,s2))/sa;
 for(int i=uZ;i<LY;i++){float f=float(i),R=1.05*pow(1.62,f),d=R/sa;if(d>D||d>130.)continue;float zz=R*ca/sa+uAd,n=floor(70.+34.*f),Lc=L*(2.1+.35*f);
  float u=ph*n,ci=floor(u),h0=h1(vec2(ci,f*7.3+1.)),v=zz/Lc+h0*17.,r=floor(v);vec2 c=vec2(ci+f*131.,mod(r,4096.));float q=h1(c+.37);
  float gs=T3(vec3(cs*.23+f*.31,zz*.0045)).b;if(q<uK*(.16+.75*gs)){float q2=h1(c+5.1),q3=h1(c+9.7),fx=(fract(u)-.2-.6*q2)*6.2831853*R/n,fy=(fract(v)-.5)*Lc/L;
   float w0=.0009+.0019*q3*q3,px=d*uPxR,w=max(w0,px*.55)+.0035*smoothstep(4.,1.2,d);
   float a=min(1.,w0/w*1.9)*exp(-fx*fx/(w*w))*smoothstep(.5,.28,abs(fy))*smoothstep(130.,50.,d)*(.35+.65*q3);A+=a;}
  /* the finest of it is only a breath that streams along */
  if(i>2)M+=smoothstep(.42,.9,T3(vec3(cs*.5+f*.17,zz*.011+f*.3)).r*.55+T3(vec3(cs*1.7,zz*.034)).g*.45)*.016*smoothstep(130.,40.,d);}
 vec3 p=uCam+rd*min(D,7.);vec2 uh=(p.xz-vec2(-25076.))/49152.;if(p.y<textureLod(tHm,uh,0.).r)A=M=0.;
 float al=clamp(A*.55,0.,.7)+M*uK;if(al<.002)discard;vec3 c=skyL(normalize(vec3(rd.x,.35+abs(rd.y),rd.z)))*1.15+dynL(p,vec3(0.,1.,0.))*.12+vec3(1.,.72,.42)*.012*uNt*uNt;gl_FragColor=vec4(c*al,al*.45);}`,
        {
          tr: !0,
          dw: !1,
          d: { LY: G.level > 1 ? 10 : G.level ? 8 : 6 },
          u: { tZ: Fx.U.tZ, uIVP: Fx.U.uIVP, uRv: m.uniforms.uRv, uPxR: City.pix, uK: { value: 0 }, uAd: { value: 0 }, uEx: { value: 0.0105 } },
        },
      );
      for (const k of ['depthTest', 'blending', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha', 'blendEquation']) f[k] = m[k];
      fl = new THREE.Mesh(q, f);
      fl.frustumCulled = !1;
      fl.renderOrder = 5;
      fl.visible = !1;
      Fx.pScene.add(fl);
      (Fx.extra ??= []).push(m, f);
    }
    /* ---- lightning: a ribbon with branches, built anew for every stroke ---- */
    {
      const n = 420,
        g = new THREE.BufferGeometry();
      for (const k of ['position', 'aD', 'aI'])
        g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const I = [];
      for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      g.setIndex(I);
      g.setDrawRange(0, 0);
      const m = G.mat(
        'attribute vec3 aD,aI;varying float vX,vI;varying vec4 vS;uniform float uPxR;void main(){vec3 e=position-uCam;float D=length(e);vec3 s=normalize(cross(aD,e));float w=max(aI.y,D*uPxR*1.05);vX=aI.x;vI=aI.z;vec3 p=position+s*aI.x*w*3.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vS=gl_Position;}',
        'varying float vX,vI;varying vec4 vS;uniform float uF;uniform sampler2D tZ;uniform vec2 uNF;void main(){vec2 u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));if(l<vS.w)discard;float a=exp(-vX*vX*30.)+.05*exp(-vX*vX*3.5);gl_FragColor=vec4(vec3(.72,.8,1.)*a*uF*vI,0.);}',
        { tr: !0, dw: !1, side: THREE.DoubleSide, u: { uF: { value: 0 }, uPxR: City.pix, tZ: Fx.U.tZ, uNF: Fx.U.uNF } },
      );
      m.depthTest = !1;
      m.blending = THREE.CustomBlending;
      m.blendSrc = m.blendDst = THREE.OneFactor;
      m.blendEquation = THREE.AddEquation;
      bolt = new THREE.Mesh(g, m);
      bolt.frustumCulled = !1;
      bolt.visible = !1;
      Fx.pScene.add(bolt);
      Fx.extra.push(m);
    }
    /* ---- umbrellas over the people on the pavement ---- */
    if (Str.folk) {
      const f = Str.folk.geometry,
        g = new THREE.InstancedBufferGeometry(),
        P = [],
        K = [],
        I = [],
        n = 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1) / n) * TAU,
          R0 = [0, 0.3, 0.52],
          H = [0.0, -0.045, -0.17];
        for (let j = 0; j < 2; j++) {
          const o = P.length / 3;
          for (const [r, h, t] of [
            [R0[j], H[j], a],
            [R0[j + 1], H[j + 1], a],
            [R0[j + 1], H[j + 1], b],
            [R0[j], H[j], b],
          ]) {
            P.push(Math.cos(t) * r, h, Math.sin(t) * r);
            K.push(0);
          }
          I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
      }
      for (const [x, z] of [
        [0.012, 0],
        [0, 0.012],
      ]) {
        const o = P.length / 3;
        for (const [s, h] of [
          [-1, 0.05],
          [1, 0.05],
          [1, -0.95],
          [-1, -0.95],
        ]) {
          P.push(s * x, h, s * z);
          K.push(1);
        }
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aK2', new THREE.Float32BufferAttribute(K, 1));
      g.setIndex(I);
      for (const k of ['iP', 'iQ', 'iB']) g.setAttribute(k, f.attributes[k]);
      g.instanceCount = 0;
      umb = new THREE.Mesh(
        g,
        G.mat(
          City.shaders.VCOM +
            `attribute vec4 iP,iQ,iB;attribute float aK2;varying float vK;flat varying float vD;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){float sd=iP.w;vK=aK2;vD=sd;vec3 p=position;p.y+=2.03+.06*fract(sd*17.);p.x-=.115;p.z+=.255;p.z-=(p.y-1.2)*.10;vP=iP.xyz+rq(p,iQ);vN=rq(normalize(vec3(position.x*1.4,.7,position.z*1.4)),iQ);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(fract(sd*37.7)>.86||iB.z>.25)gl_Position=vec4(2.,2.,2.,1.);}`,
          City.shaders.VCOM +
            `varying float vK;flat varying float vD;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.&&vK<.5)n=-n;float r=fract(vD*91.3),q=fract(vD*23.1);vec3 a=r<.34?vec3(.62,.66,.68):r<.6?vec3(.02):r<.7?vec3(.05,.08,.2):r<.78?vec3(.45,.05,.05):r<.86?vec3(.55,.42,.08):r<.93?vec3(.1,.3,.28):vec3(.5,.3,.4);a*=.85+.3*q;if(vK>.5)a=vec3(.35);vec3 c=lit(a,vP,n,skyAO(vP,n));c+=skyL(reflect(V,vec3(0.,1.,0.)))*.06;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
          { side: THREE.DoubleSide },
        ),
      );
      umb.frustumCulled = !1;
      umb.visible = !1;
      G.scene.add(umb);
    }
    /* ---- the glass of the flight deck: beads, runs pushed up by the wind, and what the blades leave ---- */
    const WAT = `uniform float uT,uV;
   float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
   float cr(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
   /* xy: slope of the water, z: how much there is */
   vec3 water(vec2 p,vec2 fd,float am,float sd){vec3 o=vec3(0.);
    float dry=1.-.72*smoothstep(.1,.45,uV);/* at speed the wind has carried off the big ones */
    for(int k=0;k<3;k++){float s=k==0?.024:k==1?.0125:.0062;vec2 g=p/s+sd+float(k)*3.7,i=floor(g),f=fract(g);vec2 r=h2(i+float(k)*37.);float ph=fract(uT*(.02+.05*r.x)+r.y*7.1),R=(.1+.33*r.x*r.x)*smoothstep(0.,.06,ph)*smoothstep(1.,.8,ph)*step(fract(r.y*13.7),am*(k==0?.34*dry:k==1?.6*dry:.8));if(R<.03)continue;vec2 d=f-.5-(vec2(fract(r.x*7.7),fract(r.y*3.3))-.5)*(1.-2.*R)*.9;vec2 e=vec2(dot(d,vec2(-fd.y,fd.x)),dot(d,fd));float an=atan(e.y,e.x);float l=length(e*vec2(1.1,.9))*(1.+.13*sin(an*2.+r.x*40.)+.08*sin(an*3.+r.y*70.));if(l<R){o=vec3(d/R,1.);}}
    vec2 a=vec2(dot(p,vec2(-fd.y,fd.x)),dot(p,fd));for(int k=0;k<2;k++){float w=k==0?.034:.021;float id=floor(a.x/w),r=h1(vec2(id,sd+float(k)*9.)),wy=.0055*sin(a.y*(38.+30.*r)+r*40.)+.003*sin(a.y*97.+r*9.);float x=(fract(a.x/w)-.5)*w+wy-(r-.5)*w*.35;float L=.2+.25*r,sp=(.05+.5*uV)*(.5+r),y=a.y/L-uT*sp/L*.55+r*7.,cy=floor(y),f=fract(y),q=h1(vec2(id*3.1+cy,sd));if(q>am*.95)continue;
      float hd=.0028+.0022*q,yy=(f-.82)*L;float l=length(vec2(x,yy*.62));if(l<hd){o=vec3(vec2(-fd.y,fd.x)*x/hd+fd*yy*.62/hd,1.);}else if(f<.82&&f>.1){float tw=hd*.5*smoothstep(.1,.8,f)*(.6+.5*sin(a.y*210.+q*30.));if(abs(x)<tw){o.xy+=vec2(-fd.y,fd.x)*x/tw*.75;o.z=max(o.z,.45);}}}
    /* a drop strikes: a ring that jumps outward with a crown of small beads, then it is gone */
    for(int k=0;k<2;k++){float s=k==0?.05:.031;vec2 g=p/s+sd*3.1+float(k)*11.3,i=floor(g);vec2 r0=h2(i+7.7);float tt=uT*(k==0?2.1:3.3)+r0.x*9.,ph=fract(tt);if(ph>.3)continue;vec2 r=h2(i+floor(tt)*3.17+float(k)*5.);if(r.y>am*.55)continue;vec2 d=(fract(g)-.5-(vec2(fract(r.x*7.3),fract(r.y*91.7))-.5)*.5)*s;float l=length(d),q=ph/.3,R=.0016+(.0085+.004*r.x)*sqrt(q),fa=(1.-q)*(1.-q);
      float ring=smoothstep(.0017,.0,abs(l-R)),an=atan(d.y,d.x),bd=smoothstep(.35,.0,abs(fract(an/6.2832*(7.+floor(r.x*5.)))-.5))*smoothstep(.0021,.0,abs(l-R*1.45))*step(q,.7);float co=smoothstep(R*.8,0.,l)*(1.-q);o.xy+=d/max(l,1e-4)*(ring*1.1+bd*1.3)*fa;o.z=max(o.z,max(max(ring,bd)*fa,co*.55));}
    return o;}`;
    gl = Rn.gl = Fx.pass(
      WAT +
        `uniform sampler2D tB;uniform mat3 uLr,uVw;uniform vec3 uEy,uP0[6],uAx[6],uAy[6],uNn[6];uniform vec4 uQa[6],uQb[6];uniform vec2 uTn;uniform float uWs,uAm,uCl,uFlh;uniform vec4 uWp[2];
   void main(){vec2 n2=vUv*2.-1.;vec3 vd=normalize(vec3(n2*uTn,-1.)),rd=uLr*vd;vec3 c=textureLod(tB,vUv,0.).rgb;float bt=9.;int pi=-1;vec2 uv=vec2(0.);
    for(int i=0;i<6;i++){float dn=dot(rd,uNn[i]);float t=dot(uP0[i]-uEy,uNn[i])/dn;if(t<.05||t>bt)continue;vec3 q=uEy+rd*t-uP0[i];vec2 p=vec2(dot(q,uAx[i]),dot(q,uAy[i]));vec2 b=uQa[i].xy,d=uQa[i].zw,e=uQb[i].xy;if(cr(b,p)<-.03||cr(d-b,p-b)<-.03||cr(e-d,p-d)<-.03||cr(-e,p-e)<-.03)continue;bt=t;pi=i;uv=p;}
    if(pi<0){gl_FragColor=vec4(c,textureLod(tB,vUv,0.).a);return;}
    bool fr=pi==0||pi==3;float sg=pi<3?-1.:1.,am=uAm,sw=0.;if(fr){vec4 w=uWp[pi==0?0:1];vec2 d=uv-w.xy;d.x*=sg;float r=length(d),an=atan(d.y,d.x);const float A0=.12,A1=1.62,TT=1.18;if(r>.07&&r<.55&&an>A0-.03&&an<A1+.05){float x=clamp((an-A0)/(A1-A0),0.,1.),t1=acos(1.-2.*x)/6.2832*TT,a1=mod(uWs-t1,TT),a2=mod(uWs-(TT-t1),TT),since=min(a1,a2);am*=mix(1.,smoothstep(.02,1.25,since),uCl);sw=uCl*smoothstep(.16,.0,since)*step(.55,fract(r*19.+.3*sin(an*9.)));}}
    vec2 fd=fr?normalize(mix(vec2(.05*sg,-1.),vec2(.55*sg,1.),smoothstep(.12,.42,uV))):normalize(mix(vec2(0.,-1.),vec2(sg,.22),smoothstep(.12,.42,uV)));
    vec3 w=water(uv,fd,am,float(pi)*5.);vec3 ax=uVw*uAx[pi],ay=uVw*uAy[pi];vec2 o=-(ax.xy*w.x+ay.xy*w.y)*(.03+.12*w.z*w.z)*w.z;o+=ax.xy*sw*.006;float bl=.0018*am+.004*step(.01,w.z);
    vec3 s=vec3(0.);for(int k=0;k<5;k++){float a=float(k)*1.2566+uT*0.;vec2 e=vec2(cos(a),sin(a))*bl;s+=textureLod(tB,clamp(vUv+o+e,.002,.998),0.).rgb;}s*=.2;float ed=w.z>.01?smoothstep(1.06,.8,length(w.xy)):1.;s*=mix(.5,1.06,ed);s+=vec3(.75,.85,1.)*uFlh*w.z*.05;gl_FragColor=vec4(s,textureLod(tB,vUv,0.).a);}`,
      {
        tB: { value: null },
        uLr: { value: new THREE.Matrix3() },
        uVw: { value: new THREE.Matrix3() },
        uEy: { value: V3() },
        uP0: { value: [] },
        uAx: { value: [] },
        uAy: { value: [] },
        uNn: { value: [] },
        uQa: { value: [] },
        uQb: { value: [] },
        uTn: { value: new THREE.Vector2() },
        uT: G.u.uT,
        uWs: { value: 0 },
        uAm: { value: 1 },
        uV: { value: 0 },
        uCl: { value: 1 },
        uFlh: { value: 0 },
        uWp: { value: [V4(), V4()] },
      },
    );
    /* ---- a seat by the window: the moulded lining, the deep reveal, two panes and what runs over them. a: aft, b: up, o: outward ---- */
    wn = Rn.wn = Fx.pass(
      WAT +
        `uniform sampler2D tB;uniform mat3 uLr,uVw,uJw;uniform vec3 uEy;uniform vec2 uTn;uniform float uAm,uSd,uFlh,uIn,uFr,uNt,uExI;uniform vec3 uAmb,uSunC,uSun;
   float VN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
   float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
   const float D0=.118,PT=.508;
   float hole(vec2 p,float o){float k=1.-clamp(o/D0,0.,1.);k*=k;return rr(p,mix(vec2(.15,.212),vec2(.198,.262),k),mix(.098,.13,k));}
   void main(){vec2 n2=vUv*2.-1.;vec4 T=textureLod(tB,vUv,0.);vec3 d0=uLr*normalize(vec3(n2*uTn,-1.));vec3 d=vec3(d0.z,d0.y,d0.x*uSd);/* aft, up, out */vec3 V=d;
    vec3 day=uAmb*.9+uSunC*.12,wall=vec3(0.);float lamp=(.004+uNt*.012)/max(uExI,.001);
    if(d.z<.02){gl_FragColor=vec4((day*.018+vec3(1.,.74,.48)*lamp)*vec3(.6,.58,.55),0.);return;}
    float t0=-uEy.z/d.z;vec2 P=(uEy+d*t0).xy;float ci=floor(P.x/PT+.5),cx=ci*PT;float hit=-1.,ps=0.,po=0.;vec2 hp=P;
    for(int j=0;j<=10;j++){float o=D0*float(j)/10.;vec2 p=(uEy+d*((o-uEy.z)/d.z)).xy-vec2(cx,0.);float s=hole(p,o);if(s>0.){float f=j==0?0.:clamp(-ps/max(s-ps,1e-5),0.,1.);hit=mix(po,o,f);hp=(uEy+d*((hit-uEy.z)/d.z)).xy-vec2(cx,0.);break;}ps=s;po=o;}
    vec2 q=(uEy+d*((D0-uEy.z)/d.z)).xy-vec2(cx,0.);
    vec3 c;
    if(hit>=0.){
      vec3 al=vec3(.74,.725,.69),n;float e=.002;
      if(hit<.0005){/* the lining between the windows */vec2 p=P-vec2(cx,0.);float s=hole(p,0.);n=vec3(0.,0.,-1.);vec2 g=vec2(hole(p+vec2(e,0.),0.)-s,hole(p+vec2(0.,e),0.)-s)/e;float lip=exp(-pow((s-.012)/.006,2.));n=normalize(vec3(g*(lip*.9*sign(.012-s)-exp(-s*60.)*.55),-1.));float sm=abs(abs(p.x)-PT*.5);float seam=smoothstep(.0028,.0008,sm);al*=1.-.55*seam;al*=.97+.03*VN(p*vec2(420.,420.));float wl=exp(-max(s,0.)*9.);
        c=al*(day*(.062+.05*wl*max(0.,.4-n.z*.4))+vec3(1.,.78,.55)*lamp*(1.7+.9*n.y));c+=day*.03*pow(max(dot(reflect(vec3(V),n),vec3(0.,.35,.93)),0.),12.);}
      else{/* the reveal, lit by the sky outside */float s0=hole(hp,hit);vec2 g=vec2(hole(hp+vec2(e,0.),hit)-s0,hole(hp+vec2(0.,e),hit)-s0)/e;float gz=(hole(hp,hit+e)-s0)/e;n=-normalize(vec3(g,gz));float k=hit/D0;float up=.62+.38*(-n.y);
        c=al*day*(.085+.34*k*k*up)*(.75+.25*n.z+.15);c+=al*vec3(1.,.74,.48)*lamp*.6*(1.-k);
        /* the sun through the pane */vec3 L=uJw*uSun;L=vec3(L.z,L.y,L.x*uSd);if(L.z>.02&&uSunC.y>1e-5){vec2 sp=hp+L.xy*((D0-hit)/L.z);float in1=smoothstep(.003,-.003,hole(sp,D0));c+=al*uSunC*.32*in1*max(dot(n,L),0.);}
        float gk=smoothstep(D0*.9,D0*.985,hit);c=mix(c,vec3(.012)*day*2.,gk);}
      c*=1.-.5*uFlh*0.;c+=al*vec3(.75,.85,1.)*uFlh*.05*(hit<.0005?.15:hit/D0);
    }else{
      /* outside of the pane: beads, runs that the wind drives aft, drops that burst */
      vec3 w=vec3(0.);if(uAm>0.){vec2 fd=normalize(mix(vec2(.12,-1.),vec2(1.,-.16),smoothstep(.06,.36,uV)));w=water(q+vec2(ci*.7,0.),fd,uAm,3.+ci);}
      vec3 ax=uVw*vec3(0.,0.,1.),ay=uVw*vec3(0.,1.,0.);vec2 of=-(ax.xy*w.x+ay.xy*w.y)*(.03+.16*w.z*w.z)*w.z;float bl=.0016*step(.001,uAm)+.0045*step(.01,w.z);vec3 s=vec3(0.);
      if(bl>0.){for(int k=0;k<6;k++){float a=float(k)*1.0472;s+=textureLod(tB,clamp(vUv+of+vec2(cos(a),sin(a))*bl,.002,.998),0.).rgb;}s/=6.;}else s=T.rgb;
      float ed=w.z>.01?smoothstep(1.06,.78,length(w.xy)):1.;s*=mix(.42,1.05,ed);/* a glint of the bright sky in the lower half */s+=day*.10*w.z*w.z*smoothstep(.45,.0,length(w.xy-vec2(-.25,.5)));s+=vec3(.75,.85,1.)*uFlh*w.z*.05;
      /* the pane itself: a breath of haze towards the edge, hairline scratches, the lit cabin faintly mirrored, and the small bleed hole */
      float sd2=hole(q,D0);float hz=smoothstep(-.05,0.,sd2);s=mix(s,day*.16,hz*.10+.012+uFr*(.1+.5*hz));vec2 hq=q-vec2(0.,-.150);float hl=length(hq);s*=1.-.75*smoothstep(.0019,.0011,hl);s+=day*.05*smoothstep(.0009,.0,abs(hl-.0022));
      float sc=0.;for(int k=0;k<3;k++){float a=float(k)*1.9+1.;vec2 u=mat2(cos(a),sin(a),-sin(a),cos(a))*q*vec2(9.,260.)+float(k)*17.;sc+=smoothstep(.985,1.,VN(u))*smoothstep(.4,.9,VN(q*22.+float(k)*5.));}s+=day*.03*sc;
      s+=vec3(1.,.74,.48)*lamp*.05*smoothstep(.12,.0,abs(q.y-.09-.2*q.x));
      float gk=smoothstep(-.0075,-.003,sd2);c=mix(s,vec3(.012)*day*2.,gk);
    }
    gl_FragColor=vec4(c,T.a);}`,
      {
        tB: { value: null },
        uLr: { value: new THREE.Matrix3() },
        uVw: { value: new THREE.Matrix3() },
        uJw: { value: new THREE.Matrix3() },
        uEy: { value: V3() },
        uTn: { value: new THREE.Vector2() },
        uT: G.u.uT,
        uAm: { value: 0 },
        uV: { value: 0 },
        uSd: { value: 1 },
        uFlh: { value: 0 },
        uIn: { value: 0 },
        uFr: { value: 0 },
        uExI: { value: 1 },
        uAmb: G.u.uAmb,
        uSunC: G.u.uSunC,
        uSun: G.u.uSun,
        uNt: G.u.uNt,
      },
    );
    const U = gl.uniforms;
    for (const P of Pit.pn) {
      const p = P.map((a) => V3(...a)),
        x = p[1].clone().sub(p[0]).normalize(),
        n = x.clone().cross(p[3].clone().sub(p[0])).normalize(),
        y = n.clone().cross(x),
        q = p.map((a) => {
          const d = a.clone().sub(p[0]);
          return [d.dot(x), d.dot(y)];
        });
      U.uP0.value.push(p[0]);
      U.uAx.value.push(x);
      U.uAy.value.push(y);
      U.uNn.value.push(n);
      U.uQa.value.push(V4(...q[1], ...q[2]));
      U.uQb.value.push(V4(...q[3], 0, 0));
    }
    /* pivots, in the metres of the front panes, and the blades themselves */
    Pit.wip = [];
    for (const [k, i, sg] of [
      [0, 0, -1],
      [1, 3, 1],
    ]) {
      const W = U.uQa.value[i].x,
        w = V4(sg > 0 ? W * 0.13 : W * 0.87, 0.012, 0, 0);
      U.uWp.value[k] = w;
      const g = new THREE.Group(),
        x = U.uAx.value[i],
        y = U.uAy.value[i],
        n = U.uNn.value[i],
        out = n.dot(v0.copy(U.uP0.value[i]).sub(V3(0, 0, 0))) > 0 ? 1 : -1;
      g.matrixAutoUpdate = !1;
      const m = new THREE.MeshStandardMaterial({ color: '#121315', roughness: 0.6, metalness: 0.3 });
      const b = (l, h, d, px, py, pz) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, d), m);
        o.position.set(px, py, pz);
        g.add(o);
      };
      b(0.36, 0.014, 0.01, 0.17, 0, 0.022);
      b(0.46, 0.008, 0.02, 0.32, 0, 0.012);
      b(0.045, 0.045, 0.03, 0, 0, 0.015);
      g.userData = {
        o: U.uP0.value[i].clone().addScaledVector(x, w.x).addScaledVector(y, w.y),
        x,
        y,
        n: n.clone().multiplyScalar(out),
        sg,
      };
      Pit.root.add(g);
      Pit.wip.push(g);
    }
  };
  /* the light of the preset, so a flash can be added and taken away again */
  Rn.sky = () => {
    Rn.on = G.skyP.rain || 0;
    base = { a: G.u.uAmb.value.clone(), s: G.u.uSide.value.clone() };
    G.u.uWet.value = Rn.on ? 1 : 0;
    Rn.fl = 0;
    fq.length = 0;
    nT = 4 + Math.random() * 7;
    if (st) st.visible = Rn.on > 0;
    if (umb) umb.visible = Rn.on > 0;
    Str.umb = () => umb?.visible;
    if (bolt) bolt.visible = !1;
    /* the lid may be there without rain (snow, ash) */
    if (st && Rn.on <= 0) Rn.wx = Rn.wz = 0;
  };
  /* while the sky changes (wild.js) */
  Rn.fade = (k) => {
    Rn.on = k;
    if (st) st.visible = k > 0;
    if (umb) umb.visible = k > 0;
  };
  const seg = (a, b, w, i, o) => {
    o.push([a.x, a.y, a.z, b.x, b.y, b.z, w, i]);
  };
  const arc = (a, b, w, I, o, dep) => {
    let P = [a.clone(), b.clone()],
      r = a.distanceTo(b) * 0.17;
    for (let k = 0; k < (dep ? 4 : 6); k++) {
      const Q = [P[0]];
      for (let i = 1; i < P.length; i++) {
        const m = P[i - 1]
          .clone()
          .add(P[i])
          .multiplyScalar(0.5)
          .add(V3(rn() * r, rn() * r * 0.35, rn() * r));
        Q.push(m, P[i]);
      }
      P = Q;
      r *= 0.53;
    }
    for (let i = 1; i < P.length; i++) {
      seg(P[i - 1], P[i], w, I, o);
      if (dep < 2 && o.length < 360 && Math.random() < (dep ? 0.05 : 0.1) && i < P.length * 0.8) {
        const l = a.distanceTo(b) * (0.12 + 0.2 * Math.random()),
          e = P[i].clone().add(V3(rn() * l * 1.6, -l * (0.5 + Math.random() * 0.5), rn() * l * 1.6));
        arc(P[i], e, w * 0.55, I * 0.5, o, dep + 1);
      }
    }
  };
  Rn.strike = (near, at) => {
    const c = G.cam.position,
      A = Math.random() * TAU,
      D = near ? 260 + Math.random() * 700 : 1400 + Math.random() * 4200;
    let x = c.x + Math.cos(A) * D,
      z = c.z + Math.sin(A) * D;
    if (!at) {
      /* it favours whatever stands highest */ let h = 0,
        bx = x,
        bz = z;
      for (let i = 0; i < 14; i++) {
        const u = x + rn() * 500,
          w = z + rn() * 500,
          t = City.top(u, w);
        if (t > h) {
          h = t;
          bx = u;
          bz = w;
        }
      }
      x = bx;
      z = bz;
    } else {
      x = at.x;
      z = at.z;
    }
    const y = at ? at.y : Math.max(0, City.top(x, z)),
      o = [];
    arc(V3(x + rn() * 500, 1420, z + rn() * 500), V3(x, y, z), 0.55, 1, o, 0);
    if (at) arc(at, V3(x + rn() * 200, Math.max(0, City.top(x, z)), z + rn() * 200), 0.45, 0.8, o, 0);
    const g = bolt.geometry,
      P = g.attributes.position.array,
      B = g.attributes.aD.array,
      I = g.attributes.aI.array,
      n = Math.min(420, o.length);
    for (let i = 0; i < n; i++) {
      const s = o[i],
        dx = s[3] - s[0],
        dy = s[4] - s[1],
        dz = s[5] - s[2],
        l = Math.hypot(dx, dy, dz) || 1;
      for (let k = 0; k < 4; k++) {
        const q = (i * 4 + k) * 3,
          e = k > 1 ? 3 : 0;
        P[q] = s[e];
        P[q + 1] = s[e + 1];
        P[q + 2] = s[e + 2];
        B[q] = dx / l;
        B[q + 1] = dy / l;
        B[q + 2] = dz / l;
        I[q] = k === 0 || k === 3 ? -1 : 1;
        I[q + 1] = s[6];
        I[q + 2] = s[7];
      }
    }
    for (const k of ['position', 'aD', 'aI']) g.attributes[k].needsUpdate = !0;
    g.setDrawRange(0, n * 6);
    sp0.set(x, 0, z);
    /* two or three strokes through the same channel */ Rn.fl = 1;
    fq = [0.09 + Math.random() * 0.06];
    if (Math.random() < 0.7) fq.push(0.2 + Math.random() * 0.12);
    const d = Math.hypot(x - c.x, z - c.z);
    Rn.k = clamp(900 / (d + 500), 0.25, 1.3);
    const t = Math.min(d / 343, 7);
    if (d < 900) Snd.play('impact', 0.7, 1.7, t * 0.6);
    Snd.play('boom', clamp(1400 / (d + 900), 0.15, 1), 0.42, t, clamp(5200 - d, 240, 5200));
    Snd.play('rubble', clamp(1500 / (d + 1100), 0.15, 0.9), 0.4, t + 0.25, clamp(2600 - d * 0.4, 200, 2600));
    Snd.play('boom', clamp(900 / (d + 900), 0.1, 0.6), 0.3, t + 0.7, 300);
    return V3(x, y, z);
  };
  /* drops burst on the skin of the aircraft: thousands of tiny crowns, each torn aft at once. Points are drawn by lot from the real skin, more of them where it faces the wind or the sky */
  let mst = null,
    mU = null;
  const PN = ['fusF', 'fusM', 'fusA', 'wiL', 'woL', 'stL', 'wiR', 'woR', 'stR', 'fin', 'e1', 'e2', 'e3', 'e4'];
  const mkMist = () => {
    const T3 = [],
      a = V3(),
      b = V3(),
      c = V3(),
      n = V3(),
      m = new THREE.Matrix4(),
      inv = new THREE.Matrix4();
    let sum = 0;
    Jet.root.updateMatrixWorld(true);
    inv.copy(Jet.root.matrixWorld).invert();
    PN.forEach((k, pi) => {
      Jet.parts[k]?.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry.attributes.aDm) return;
        const P = o.geometry.attributes.position,
          I = o.geometry.index;
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < (I ? I.count : P.count); i += 3) {
          const g = (q) => (I ? I.getX(i + q) : i + q);
          a.fromBufferAttribute(P, g(0)).applyMatrix4(m);
          b.fromBufferAttribute(P, g(1)).applyMatrix4(m);
          c.fromBufferAttribute(P, g(2)).applyMatrix4(m);
          n.copy(b).sub(a).cross(v1.copy(c).sub(a));
          const A = n.length() / 2;
          if (A < 1e-5) continue;
          n.divideScalar(A * 2);
          const w = A * (Math.max(0, -n.z) * 2.6 + Math.max(0, n.y) * 0.8 + (Math.abs(n.x) > 0.5 ? 0.12 : 0));
          if (w <= 0) continue;
          sum += w;
          T3.push([sum, a.toArray(), b.toArray(), c.toArray(), n.toArray(), pi]);
        }
      });
    });
    if (!T3.length) return null;
    const rnd = RNG(1747),
      N = 16000,
      A = new Float32Array(N * 4),
      B = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const u = rnd() * sum;
      let lo = 0,
        hi = T3.length - 1;
      while (lo < hi) {
        const k = (lo + hi) >> 1;
        if (T3[k][0] < u) lo = k + 1;
        else hi = k;
      }
      const t = T3[lo];
      let p = rnd(),
        q = rnd();
      if (p + q > 1) {
        p = 1 - p;
        q = 1 - q;
      }
      for (let k = 0; k < 3; k++) {
        A[i * 4 + k] = t[1][k] + (t[2][k] - t[1][k]) * p + (t[3][k] - t[1][k]) * q;
        B[i * 4 + k] = t[4][k];
      }
      A[i * 4 + 3] = rnd();
      B[i * 4 + 3] = t[5];
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
    g.instanceCount = N;
    mU = {
      uJ: { value: new THREE.Matrix4() },
      uOn: { value: new Float32Array(PN.length) },
      uMs: { value: new THREE.Vector4() },
      uPxR: City.pix,
      tZ: Fx.U.tZ,
      uNF: Fx.U.uNF,
    };
    const M = G.mat(
      `attribute vec4 aA,aB;uniform mat4 uJ;uniform float uOn[${PN.length}];uniform vec4 uMs;uniform float uPxR;varying vec2 vU;varying float vA;varying vec4 vS;varying vec3 vP;
    void main(){float t=uMs.x*(4.5+4.*fract(aA.w*37.1))+aA.w*19.,cy=floor(t),a=fract(t),h=fract(sin(cy*12.9898+aA.w*78.233)*43758.5453);
     vec3 p=aA.xyz;p.y+=uMs.w*pow(max(abs(p.x)-3.2,0.)/29.,2.);float V=uMs.y;p+=aB.xyz*(.02+(.16+.3*h)*a)+vec3(0.,.12*a,1.)*V*(.012+.03*h)*a;
     vec3 w=(uJ*vec4(p,1.)).xyz,d=normalize(mat3(uJ)*vec3(0.,.06,1.)),e=w-uCam;float D=length(e);vec3 s=normalize(cross(d,e/D)+1e-5),r=normalize(mix(cross(s,e/D),d,min(1.,V*.02)));
     float wd=(.011+.032*a)*(.6+.9*h),q=max(wd,D*uPxR*.6),L=wd*1.2+V*.0034*(.35+a)*(.5+h);
     vA=uOn[int(aB.w+.5)]*step(h,uMs.z)*min(1.,wd/q*1.5)*(1.-a)*(.35+.65*fract(h*57.))*smoothstep(0.,.08,a)*smoothstep(210.,40.,D);
     vU=position.xy;vP=w+s*position.x*q+r*position.y*max(L,q);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);vS=gl_Position;if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
      `varying vec2 vU;varying float vA;varying vec4 vS;varying vec3 vP;uniform sampler2D tZ;uniform vec2 uNF;void main(){vec2 u=vS.xy/vS.w*.5+.5;float z=textureLod(tZ,u,0.).r,l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));if(l<vS.w-.22)discard;float a=vA*exp(-vU.x*vU.x*2.6)*smoothstep(1.,.2,abs(vU.y))*.6;if(a<.004)discard;vec3 c=skyL(vec3(0.,1.,0.))*1.5+dynL(vP,vec3(0.,1.,0.))*.3+vec3(1.,.74,.46)*.035*uNt*uNt;gl_FragColor=vec4(c*a,a*.55);}`,
      { tr: !0, dw: !1, side: THREE.DoubleSide, u: mU },
    );
    M.depthTest = !1;
    M.blending = THREE.CustomBlending;
    M.blendSrc = THREE.OneFactor;
    M.blendDst = THREE.OneMinusSrcAlphaFactor;
    M.blendSrcAlpha = THREE.ZeroFactor;
    M.blendDstAlpha = THREE.OneFactor;
    M.blendEquation = THREE.AddEquation;
    const o = new THREE.Mesh(g, M);
    o.frustumCulled = !1;
    o.renderOrder = 5;
    Fx.pScene.add(o);
    (Fx.extra ??= []).push(M);
    return o;
  };
  /* made while loading, not in the first picture of the first rain */
  Rn.prep = () => {
    if (mst || !Fx.pScene) return;
    mst = mkMist();
    if (mst) mst.visible = false;
  };
  const mist = (k, dt) => {
    /* made for the airliner: not where it only is the place of the fighter or of Zero */
    const on = k > 0 && S.alive && !Fj.on && !Ar.in && G.cam.position.distanceTo(S.pos) < 230;
    if (!on) {
      if (mst) mst.visible = false;
      return;
    }
    if (!mst) mst = mkMist();
    if (!mst) return;
    mst.visible = true;
    mU.uJ.value.compose(S.pos, S.q, v1.set(1, 1, 1));
    PN.forEach((p, i) => (mU.uOn.value[i] = Jet.parts[p] && Jet.parts[p].visible && Jet.parts[p].userData.on !== !1 ? 1 : 0));
    const m = mU.uMs.value;
    m.set((m.x + dt) % 500, S.V, clamp(0.25 + 0.4 * k, 0, 1), S.fx || 0);
  };
  /* behind wings and engines hangs a trail of fine spray */
  let hb = 0;
  const hull = (dt, k, c) => {
    const D = c.distanceTo(S.pos);
    if (D > 260) return;
    const near = clamp(1.3 - D / 220, 0.25, 1),
      V = S.V,
      put = (x, y, z, ny, s, gs, life, a, up, lag) => {
        v0.set(x, y, z).applyQuaternion(S.q).add(S.pos);
        v1.set(rn() * 3, ny * up, rn() * 3).applyQuaternion(S.q);
        Fx.emit({
          p: v0,
          v: { x: S.vel.x * lag + v1.x, y: S.vel.y * lag + v1.y, z: S.vel.z * lag + v1.z },
          s,
          gs,
          type: 0,
          life,
          a,
          c: G.u.uNt.value > 0.5 ? [4.2, 4.1, 4] : [1.25, 1.3, 1.4],
          drag: 3,
          buoy: -3,
          du: 2,
        });
      };
    if (V > 40) {
      hb += dt * 70 * near;
      while (hb > 1) {
        hb--;
        const u = Math.random(),
          e = Math.random() < 0.5 ? -1 : 1,
          x = u < 0.4 ? 30.5 : u < 0.75 ? (Math.random() < 0.5 ? 11.7 : 21) : 4 + Math.random() * 25;
        put(
          e * x,
          (u >= 0.4 && u < 0.75 ? -3 : -1.2) + S.fx * Math.pow((x - 3.2) / 29, 2),
          3 + x * 0.42 + Math.random() * 5,
          0,
          0.35,
          5 + V * 0.02,
          0.35 + Math.random() * 0.45,
          0.13,
          0,
          0.55,
        );
      }
    }
  };
  /* every frame, before the picture is drawn */
  Rn.step = (dt, rdt) => {
    const k = Rn.on;
    Rn.a += ((k ? 1 : 0) - Rn.a) * Math.min(1, rdt * 2);
    Dm.U.uWt.value = Rn.a > 0.01 ? Rn.a : 0;
    Dm.U.uTw.value = (Dm.U.uTw.value + dt * (0.35 + S.V / 45)) % 1000;
    mist(k, dt);
    if (!k) {
      if (fl) fl.visible = !1;
      G.u.uBolt.value.z = 0;
      return;
    }
    const c = G.cam.position,
      U = st.material.uniforms,
      wx = -3.4 + Math.sin(G.t * 0.31) * 1.2 + (Rn.wx || 0),
      wz = -2.2 + (Rn.wz || 0),
      fall = -(8.6 + k * 0.8);
    U.uOf.value.x = (U.uOf.value.x + wx * dt) % BOX.x;
    U.uOf.value.y = (U.uOf.value.y + fall * dt) % BOX.y;
    U.uOf.value.z = (U.uOf.value.z + wz * dt) % BOX.z;
    const ts = dt > 0 && rdt > 0 ? clamp(dt / rdt, 0.03, 1) : 0.03;
    if (rdt > 0) {
      if (Rn.lc && Rn.lc.distanceTo(c) < 40) v0.copy(c).sub(Rn.lc).divideScalar(Math.max(rdt, 0.004));
      else v0.set(0, 0, 0);
      if (v0.length() > 400) v0.set(0, 0, 0);
      /* swinging the view round the aircraft is not flying: only the way of the aircraft itself counts */
      if (S.alive && c.distanceTo(S.pos) < 420) v0.copy(S.vel).multiplyScalar(ts);
      else if (v0.length() > 60) v0.setLength(60);
      (Rn.cv ??= V3()).lerp(v0, 0.3);
      (Rn.lc ??= V3()).copy(c);
    }
    U.uRv.value
      .set(wx, fall, wz)
      .multiplyScalar(ts)
      .sub(Rn.cv || v0.set(0, 0, 0));
    U.uEx.value = 0.0135;
    st.geometry.instanceCount = (NS * clamp(0.3 + k * 0.36, 0.5, 1)) | 0;
    U.uK.value = k * (Ar.in ? 1 : 1.25);
    U.uJk.value = S.alive && !Fj.on ? (S.V < 22 ? 2 : 1) : 0;
    {
      /* slow or on foot: drops that fall. In flight: the tubes */
      const v = U.uRv.value.length(),
        g = ss(16, 34, v),
        q = fl.material.uniforms;
      q.uK.value = clamp(k * (Ar.in ? 0.6 : 0.85), 0, 1.6) * g;
      q.uAd.value = (q.uAd.value + v * rdt) % 30000;
      fl.visible = g > 0.02;
      U.uK.value *= 1 - g;
    }
    if (S.alive) {
      U.uJp.value.copy(S.pos);
      U.uJm.value.setFromMatrix4(m4.makeRotationFromQuaternion(q0.copy(S.q).invert()));
    }
    /* sheet lightning: somewhere in the clouds it flickers all the time, near and far */
    if (k > 1.2) {
      sh.n -= dt;
      if (sh.n < 0) {
        sh.n = 0.5 + Math.random() * Math.random() * 6;
        const a = Math.random() * TAU,
          d = 900 + Math.random() * 13000;
        sh.x = c.x + Math.cos(a) * d;
        sh.z = c.z + Math.sin(a) * d;
        sh.r = 1300 + Math.random() * 2600;
        sh.q = [0, 0.05 + Math.random() * 0.07, 0.16 + Math.random() * 0.1, 0.3 + Math.random() * 0.25].slice(
          0,
          2 + ((Math.random() * 3) | 0),
        );
        sh.a = 0.35 + Math.random() * 0.8;
        if (d < 9000) {
          const t = Math.min(9, d / 343);
          Snd.play(
            'boom',
            clamp(1500 / (d + 1800), 0.06, 0.55),
            0.3 + Math.random() * 0.12,
            t,
            clamp(1500 - d * 0.12, 130, 1500),
          );
          Snd.play('rubble', clamp(1200 / (d + 2200), 0.05, 0.45), 0.34, t + 0.3, clamp(900 - d * 0.07, 110, 900));
        }
      }
      sh.f *= Math.exp(-dt * 9);
      for (let i = sh.q.length - 1; i >= 0; i--)
        if ((sh.q[i] -= dt) <= 0) {
          sh.q.splice(i, 1);
          sh.f = sh.a * (0.6 + Math.random() * 0.5);
        }
    } else sh.f = 0;
    {
      const B = G.u.uBolt.value,
        me = Rn.fl * 1.5 > sh.f;
      if (me) B.set(sp0.x, sp0.z, Rn.fl * 1.5, 2600);
      else B.set(sh.x, sh.z, sh.f, sh.r);
      B.z = B.z < 0.01 ? 0 : (B.z * 0.55) / G.expo;
    }
    /* the storm */ nT -= dt;
    if (nT < 0) {
      nT = 4 + (Math.random() * 11) / k;
      Rn.strike(Math.random() < 0.34);
    }
    if (Rn.fl > 0.001 || fq.length) {
      Rn.fl *= Math.exp(-rdt * 13);
      for (let i = fq.length - 1; i >= 0; i--) {
        fq[i] -= rdt;
        if (fq[i] <= 0) {
          fq.splice(i, 1);
          Rn.fl = 0.75 + Math.random() * 0.4;
        }
      }
      const f = Rn.fl * (Rn.k || 1),
        q = (0.2 * Math.min(1, f)) / G.expo;
      G.u.uAmb.value.copy(base.a).add(v1.set(0.78 * q, 0.88 * q, 1.12 * q));
      G.u.uSide.value.copy(base.s).add(v1.set(0.4 * q, 0.46 * q, 0.6 * q));
      bolt.visible = Rn.fl > 0.02;
      bolt.material.uniforms.uF.value = (Rn.fl * 15) / G.expo;
      if (Rn.fl < 0.004 && !fq.length) {
        Rn.fl = 0;
        G.u.uAmb.value.copy(base.a);
        G.u.uSide.value.copy(base.s);
        bolt.visible = !1;
      }
    }
    if (umb && Str.folk) {
      umb.geometry.instanceCount = Str.folk.geometry.instanceCount;
    }
    if (S.alive && !Fj.on && dt > 0 && !Ar.in) hull(dt, k, c);
    /* wheels throw up what lies on the runway */ if (S.alive && S.gnd && S.V > 22) {
      const n = Math.min(7, S.V * dt * 1.1);
      for (let i = 0; i < n; i++) {
        const x = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 4.6);
        v0.set(x, -5.4, 2 + Math.random() * 5)
          .applyQuaternion(S.q)
          .add(S.pos);
        Fx.emit({
          p: v0,
          v: V3(
            S.vel.x * (0.45 + Math.random() * 0.3) + rn() * 9,
            3 + Math.random() * S.V * 0.075,
            S.vel.z * (0.45 + Math.random() * 0.3) + rn() * 9,
          ),
          s: 0.8,
          gs: 7 + S.V * 0.05,
          type: 0,
          life: 0.9 + Math.random() * 0.9,
          a: 0.3,
          c: [0.82, 0.86, 0.9],
          drag: 1.7,
          buoy: -5,
        });
      }
    }
  };
  /* the picture seen through the wet glass. Called between the outside world and the cockpit */
  Rn.glass = (src, cam) => {
    if (!Rn.on || !gl) return src;
    if (!G2 || G2.width !== src.width || G2.height !== src.height) {
      G2?.dispose();
      G2 = Fx.rt(src.width, src.height);
    }
    const U = gl.uniforms;
    U.tB.value = src.texture;
    q0.copy(Pit.q || S.q)
      .invert()
      .multiply(Pit.cam.quaternion);
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q0);
    U.uLr.value.setFromMatrix4(m);
    U.uVw.value.copy(U.uLr.value).transpose();
    U.uEy.value.copy(Pit.cam.position).applyQuaternion(q0.copy(Pit.q || S.q).invert());
    const t = Math.tan((Pit.cam.fov * DEG) / 2);
    U.uTn.value.set(t * Pit.cam.aspect, t);
    U.uV.value = clamp(S.V / 200, 0, 1);
    U.uAm.value = Math.min(1, 0.62 + 0.3 * Rn.on);
    U.uFlh.value = Rn.fl / G.expo;
    U.uWs.value = wp;
    Fx.run(gl, G2);
    const o = src;
    src = G2;
    G2 = o;
    return src;
  };
  const swap = (src) => {
    if (!G2 || G2.width !== src.width || G2.height !== src.height) {
      G2?.dispose();
      G2 = Fx.rt(src.width, src.height);
    }
  };
  /* where the eye is behind the window: distance to the lining, aft and up from the middle of the pane */
  Rn.eye = { d: 0.3, a: -0.085, b: 0.0 };
  Rn.window = (src, cam, s) => {
    if (!wn) return src;
    swap(src);
    const U = wn.uniforms;
    U.tB.value = src.texture;
    q0.copy(S.q).invert().multiply(cam.quaternion);
    m4.makeRotationFromQuaternion(q0);
    U.uLr.value.setFromMatrix4(m4);
    U.uVw.value.copy(U.uLr.value).transpose();
    U.uJw.value.setFromMatrix4(m4.makeRotationFromQuaternion(q0.copy(S.q).invert()));
    U.uEy.value.set(Rn.eye.a, Rn.eye.b, -Rn.eye.d);
    const t = Math.tan((cam.fov * DEG) / 2);
    U.uTn.value.set(t * cam.aspect, t);
    U.uSd.value = s;
    U.uV.value = clamp(S.V / 200, 0, 1);
    U.uAm.value = Rn.on ? Math.min(1, 0.7 + 0.3 * Rn.on) : 0;
    U.uFlh.value = Rn.fl / G.expo;
    U.uExI.value = G.expo;
    U.uFr.value = clamp((S.pos.y - 2500) / 4000, 0, 0.35);
    Fx.run(wn, G2);
    const o = src;
    src = G2;
    G2 = o;
    return src;
  };
  Rn.wipe = (dt) => {
    if (!Pit.wip) return;
    const T = 1.18;
    if (Rn.on) {
      const b = wp;
      wp = (wp + dt) % T;
      const h = (x) => x < T / 2;
      if (h(b) !== h(wp)) {
        Snd.play('thud', 0.07, 2.1, 0, 900);
        Snd.wipe?.(wk & 1);
        wk++;
      }
    } else if (wp > 0) {
      wp += dt;
      if (wp >= T) wp = 0;
    }
    const x = 0.5 - 0.5 * Math.cos((wp / T) * TAU),
      an = 0.12 + 1.5 * x;
    for (const g of Pit.wip) {
      const u = g.userData,
        c = Math.cos(an),
        s = Math.sin(an);
      v0.copy(u.x)
        .multiplyScalar(c * u.sg)
        .addScaledVector(u.y, s);
      v1.copy(u.n);
      v2.crossVectors(v1, v0);
      g.matrix.makeBasis(v0, v2, v1).setPosition(u.o);
      g.matrixWorldNeedsUpdate = !0;
    }
  };
}
