/* The airports. This file is the machine: one ground shader, the taxiways, the buildings' parts, vehicles, people, lamps and the
   traffic. What stands where is in the plans: hnd.js, lax.js, yyz.js (how to write one: Ax.plan at the end of this file, and
   AIRPORT_API in the project notes). An airport has axes of its own: a metres along its heading, b metres to the right of it.
   Ax.all holds them all; Ax itself shows the ACTIVE one, the nearest: Ax.P, Ax.stand, Ax.hold ... are always his. */
const Ax = { all: [], i: -1, cur: null, ao: V4(1e6, 1e6, 1, 0), az: [V4(), V4(), V4(), V4()] };
{
  const NRW = 6 /* runways an airport may have */,
    P2 = Math.PI / 2,
    /* kinds of what is painted on the ground */
    K = { tx: 0, ap: 1, ln: 2, rd: 3, hd: 4, tt: 5, st: 6, pk: 7, ht: 8, lp: 9, pt: 10 },
    CL = 32,
    HW = 15,
    UAO = { value: Ax.ao },
    UAZ = { value: Ax.az };
  Ax.uni = { uAo: UAO, uFz: UAZ };
  const inRing = (r, x, z) => {
    let c = !1;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    return c;
  };
  Ax.inRing = inRing;
  /* where the floodlights shine, the same words in every shader: q in the airport's axes */
  Ax.glow = `uniform vec4 uAo,uFz[4];float glowA(vec3 p){vec2 o=p.xz-uAo.xy,z=vec2(dot(o,uAo.zw),dot(o,vec2(-uAo.w,uAo.z)));float r=0.;for(int i=uZ;i<4;i++){vec4 f=uFz[i];if(f.y>f.x)r=max(r,smoothstep(-60.,90.,z.x-f.x)*smoothstep(-60.,90.,f.y-z.x)*smoothstep(-60.,60.,z.y-f.z)*smoothstep(-60.,60.,f.w-z.y));}return r;}`;
  /* every word that is painted or lit anywhere, one sheet for all airports */
  const WORDSET = new Set();
  /* ================= the ground ================= */
  let ATL = null;
  /* words painted on the pavement: one row of cells for each height, red channel only. The numbers of the runways are drawn after the pattern of the real ones */
  const DG = {
    0: 'M5 1.3Q8.7 1.3 8.7 6V24Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V6Q1.3 1.3 5 1.3Z',
    1: 'M1.8 7.6L5.8 2V30',
    2: 'M1.3 9.5V6Q1.3 1.3 5 1.3Q8.7 1.3 8.7 6V10.5Q8.7 13.5 1.9 28.7H10',
    3: 'M1.3 8.5V6Q1.3 1.3 5 1.3Q8.7 1.3 8.7 6V10Q8.7 14.4 3.6 14.4Q8.7 14.4 8.7 19V24Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V21.5',
    4: 'M7 30V2.4L1.6 20.2H10',
    5: 'M9.4 1.3H1.6V13.4Q3 11.6 5.2 11.6Q8.7 11.6 8.7 16.5V23.5Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V22',
    7: 'M0.6 1.3H8.6L4.2 30',
    8: 'M5 1.3Q8.7 1.3 8.7 5.5V9.6Q8.7 13.6 5 13.6Q1.3 13.6 1.3 9.6V5.5Q1.3 1.3 5 1.3ZM5 13.6Q8.7 13.6 8.7 18V24Q8.7 28.7 5 28.7Q1.3 28.7 1.3 24V18Q1.3 13.6 5 13.6Z',
    9: 'M1.4 22V24Q1.4 28.7 5 28.7Q8.7 28.7 8.7 24V6Q8.7 1.3 5 1.3Q1.3 1.3 1.3 6V12Q1.3 16.6 5 16.6Q8.7 16.6 8.7 12',
    C: 'M8.7 8.5V6Q8.7 1.3 5 1.3Q1.3 1.3 1.3 6V24Q1.3 28.7 5 28.7Q8.7 28.7 8.7 24V21.5',
    6: 'M8.6 8V6Q8.6 1.3 5 1.3Q1.3 1.3 1.3 6V24Q1.3 28.7 5 28.7Q8.7 28.7 8.7 24V18Q8.7 13.4 5 13.4Q1.3 13.4 1.3 18',
    L: 'M1.3 0V28.7H9.8',
    R: 'M1.3 30V1.3H5Q8.7 1.3 8.7 5.5V10.5Q8.7 14.7 5 14.7H1.3M5 14.7L8.8 30',
  };
  const atlas = () => {
    const c = document.createElement('canvas'),
      n = (c.width = c.height = 2048),
      g = c.getContext('2d', { willReadFrequently: !0 }),
      at = {};
    g.fillStyle = '#000';
    g.fillRect(0, 0, n, n);
    g.strokeStyle = g.fillStyle = '#fff';
    let x = 6,
      y = 6;
    Object.keys(DG).forEach((k) => {
      g.save();
      g.translate(x, y);
      g.scale(12, 12);
      g.lineWidth = 2.6;
      g.stroke(new Path2D(DG[k]));
      g.restore();
      at['#' + k] = [x / n, y / n, (x + 120) / n, (y + 360) / n, 120 / 360];
      x += 140;
    });
    x = 6;
    y = 380;
    g.font = '700 48px Arial, sans-serif';
    g.textBaseline = 'alphabetic';
    for (const t of WORDSET) {
      if (!t) continue;
      const w = Math.ceil(g.measureText(t).width) + 12;
      if (x + w > n - 6) {
        x = 6;
        y += 50;
      }
      g.fillText(t, x + 6, y + 41);
      at[t] = [x / n, y / n, (x + w) / n, (y + 46) / n, w / 46];
      x += w + 6;
    }
    ATL = at;
    const d = g.getImageData(0, 0, n, n).data,
      r = new Uint8Array(n * n);
    for (let i = 0; i < r.length; i++) r[i] = d[i * 4];
    const t = new THREE.DataTexture(r, n, n, THREE.RedFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = !0;
    t.anisotropy = 16;
    t.needsUpdate = !0;
    return t;
  };
  /* one ground shader for all of them; each brings its lines, its cells and its runways */
  const gfs = () =>
    City.shaders.VCOM +
    Surfaces.glsl +
    `uniform sampler2D tGd,tAt;uniform highp sampler2D tAx,tAc;uniform vec4 uAo,uAc,uR[${NRW}],uRd[${NRW}];uniform int uRn;uniform float uPix,uSno;
vec2 Jx,Jy;
/* how much snow lies here: thin patches on the grass, a bank thrown up along the pavement. e metres from it */
float snow(float s0,float mid,float n1,float e){return uSno*max(smoothstep(.5,.59,s0*.62+n1*.38),smoothstep(1.,4.,e+(n1-.5)*3.)*smoothstep(13.,7.,e+(n1-.5)*6.)*smoothstep(.3,.42,mid*.6+n1*.4));}
/* width of a pixel measured along n */
float fw(vec2 n){return max(length(vec2(dot(Jx,n),dot(Jy,n))),1e-3);}
float sq(float x){return x*x;}
float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
float pul(float x,float w,float a){a=max(a,1e-4);float l=x-.5*a,h=x+.5*a;return clamp((floor(h)*w+min(fract(h),w)-floor(l)*w-min(fract(l),w))/a,0.,1.);}
/* l metres on out of every p */
float ds(float s,float p,float l,float w){return pul(s/p,l/p,w/p);}
float N2(vec2 u,vec2 a,vec2 b){return textureGrad(tN2,u*.0078125,a*.0078125,b*.0078125).r;}
#ifdef TK_SURFACE
vec4 sm(sampler2D t,vec2 u,vec2 a,vec2 b,float span,float px){float f=1.-smoothstep(.2,1.8,px);if(f<=0.)return vec4(1.,0.,0.,.85);vec4 m=textureGrad(t,u/span,a/span,b/span);return vec4(1.+(m.r*(255./128.)-1.)*f,(m.gb-vec2(128./255.))*2.*f,mix(.85,m.a,f));}
#endif
void main(){
 vec2 p=vP.xz;float dst=0.;if(uGd.w>.5){vec2 gq=(p-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.){vec4 gk=textureLod(tGd,gq,0.);if(max(gk.r,gk.g)>GDT)discard;dst=gk.b;}}
 vec3 V=vP-uCam,up=vec3(0.,1.,0.),em=vec3(0.);float D=length(V);V/=D;
 /* the pixel on the ground is an ellipse: long away from the eye, narrow across */
 vec2 vd=normalize(V.xz+1e-5);float fp=D*uPix,gr=max(-V.y,.012);vec2 Wx=vec2(-vd.y,vd.x)*fp,Wy=vd*fp/gr;float px=fp/sqrt(gr);gL=log2(px);
 vec2 ax=uAo.zw,ay=vec2(-ax.y,ax.x),o=p-uAo.xy,q=vec2(dot(o,ax),dot(o,ay));Jx=vec2(dot(Wx,ax),dot(Wx,ay));Jy=vec2(dot(Wy,ax),dot(Wy,ay));
 float wa=fw(vec2(1.,0.)),wb=fw(vec2(0.,1.)),near=1.-smoothstep(.05,.5,px);
 float dU=1e3,wU=px,asf=0.,cl=0.,cr=0.,cb=0.,wl=0.,rl=0.,rk=0.,dk=1.,wear=0.,occ=1.,shd=1.,grass=0.;vec2 sc=q,sw=vec2(wa,wb);vec3 ro=vec3(0.),nl=vec3(0.);vec4 tx=vec4(0.),fl=vec4(0.);float txr=0.;
 float mid=FB(p,.03),big=FB(p,.004),n1=FB(p,.31),n2=VN(p,2.1);
 vec2 so=vec2(dot(uSun.xz,ax),dot(uSun.xz,ay))/max(uSun.y,.17);
 vec2 ce=(q-uAc.xy)/${CL}.;int c0=0,cn=0;if(ce.x>0.&&ce.y>0.&&ce.x<uAc.z&&ce.y<uAc.w){vec2 cd=texelFetch(tAc,ivec2(ce),0).rg;c0=int(cd.x);cn=int(cd.y);}
 for(int k=uZ;k<cn;k++){
  int i=(c0+k)*3;ivec2 u=ivec2(i%1536,i/1536);vec4 A=texelFetch(tAx,u,0),B=texelFetch(tAx,u+ivec2(1,0),0),C=texelFetch(tAx,u+ivec2(2,0),0);
  float kd=B.z,s,t;vec2 r=q-A.xy,e=A.zw;bool cv=kd>49.;
  if(cv){kd-=50.;float l=length(r),g=sign(B.w),R=abs(B.w);vec2 h=r/max(l,.01);s=g*R*atan(e.x*h.y-e.y*h.x,dot(e,h))+B.x*.5;t=(R-l)*g;e=vec2(-h.y,h.x)*g;}
  else{s=dot(r,e);t=dot(r,vec2(-e.y,e.x));}
  float ws=fw(e),wt=fw(vec2(-e.y,e.x)),ex=max(-s,s-B.x),ey=abs(t)-B.y,sd=ex>0.&&ey>0.?length(vec2(ex,ey)):max(ex,ey),w=ex>ey?ws:wt,in1=clamp(.5-sd/w,0.,1.),on=clamp(.5-ex/ws,0.,1.);
  if(kd<.5){/* taxiway */
   if(sd<dU){dU=sd;wU=w;asf=C.y;if(cv){sc=q;sw=vec2(wa,wb);}else{sc=vec2(s,t);sw=vec2(ws,wt);}}
   if(C.w<.5&&ey<0.){float y=bx(t,.15,wt)*on;cl=max(cl,y);if(C.x>.5)cr=max(cr,y);cb=max(cb,bx(t,.34,wt)*on);}
   wear=max(wear,on*(exp(-t*t/5.)*.7+exp(-sq((abs(t)-5.4)/1.6))));
  }else if(kd<1.5){if(sd<dU){dU=sd;wU=w;sc=q;sw=vec2(wa,wb);asf=C.x;}}
  else if(kd<2.5){float y=bx(t,B.y,wt)*on*(C.y>0.?ds(s,C.y,C.z,ws):1.);if(C.x<.5){cl=max(cl,y);cb=max(cb,bx(t,B.y+.19,wt)*on);}else if(C.x<1.5)wl=max(wl,y);else rl=max(rl,y);}
  else if(kd<3.5){/* road. x: 0 staff road, 1 avenue, 2 one way, 3 only painted on the apron, 4 along the fence; y: lanes a side, z: half the median */
   float at=abs(t),h=B.y;
   if(C.x>2.5&&C.x<3.5){wl=max(wl,on*(bx(at-h+.35,.1,wt)*ds(s,1.2,.6,ws)+bx(at-h+.12,.1,wt)*ds(s+.6,1.2,.6,ws)+bx(t,.07,wt)*ds(s,7.,3.,ws)));}
   else if(sd<1.5){vec3 c=vec3(.074,.075,.078)*(.8+.42*n1);float m=0.,y=0.;
    c*=1.-.16*exp(-sq((abs(fract((at-C.z)/3.55)-.5)-.25)*9.))*step(C.x,2.5);
    if(C.x<.5){m=bx(at-h+.3,.07,wt);y=bx(t,.08,wt)*ds(s,9.,4.5,ws);}
    else if(C.x<1.5){for(int j=uZ;j<4;j++)if(float(j)+1.<C.y)m=max(m,bx(at-C.z-.5-3.5*float(j+1),.075,wt)*ds(s,12.,3.6,ws));m=max(m,bx(at-h+.45,.075,wt));y=bx(at-C.z-.3,.075,wt);}
    else if(C.x<2.5){for(int j=uZ;j<5;j++)if(float(j)<C.y)m=max(m,bx(t+h-.5-3.6*float(j),.075,wt)*(j==0?1.:ds(s,12.,3.6,ws)));}
    c=mix(c,vec3(.6),m*.85);c=mix(c,vec3(.56,.4,.05),y*.85);
    if(C.x>.5&&C.x<1.5){float md=clamp(.5-(at-C.z)/wt,0.,1.);c=mix(c,mix(vec3(.42,.41,.385),mix(vec3(.06,.1,.028),vec3(.12,.165,.045),n1)*(.7+.6*n2),clamp((C.z-.35-at)/wt+.5,0.,1.)),md);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;
    /* kerb */if(C.x<2.5){float kb=bx(sd-.2,.2,w)*on*(C.x<.5?0.:1.);ro=mix(ro,vec3(.46,.45,.425),kb);rk+=(1.-rk)*kb;}}}
  else if(kd<4.5){/* holding point: two solid lines, two broken ones, and the dashes beside the centre line that announce them */
   float x=s-48.,si=clamp(.5-ey/wt,0.,1.);float y=bx(x,.15,ws)+bx(x-.6,.15,ws)+(bx(x-1.2,.15,ws)+bx(x-1.8,.15,ws))*ds(t,1.8,.9,wt);cl=max(cl,min(y,1.)*si);cb=max(cb,bx(x-.9,1.25,ws)*si);
   float z=bx(abs(t)-.42,.075,wt)*ds(s,3.65,2.74,ws)*step(1.,s)*step(s,46.5);cl=max(cl,z);cb=max(cb,bx(t,.66,wt)*step(1.,s)*step(s,46.5));}
  else if(kd<5.5){if(abs(t)<B.x+.7&&abs(s)<B.y+.5){vec2 pe=vec2(-e.y,e.x),k2=vec2((C.z-C.x)/(2.*B.x),(C.w-C.y)/(2.*B.y)),uv=vec2(mix(C.x,C.z,t/B.x*.5+.5),mix(C.y,C.w,s/B.y*.5+.5)),gx=vec2(dot(Jx,pe),dot(Jx,e))*k2,gy=vec2(dot(Jy,pe),dot(Jy,e))*k2;
    float g=abs(t)<B.x&&abs(s)<B.y?textureGrad(tAt,uv,gx,gy).r:0.,tf=max(length(gx),length(gy))*2048.;g=mix(smoothstep(.34,.66,g),g,clamp(tf,0.,1.));
    float m=mod(B.w,10.),bg=m>2.5?bx(t,B.x+.5,wt)*bx(s,B.y+.3,ws):0.;vec3 bc=m>3.5?vec3(.018):vec3(.4,.022,.02),fc=m<.5||(m>2.5&&m<3.5)?vec3(.68):vec3(.68,.47,.045);
    vec4 c=m>2.5?vec4(mix(bc,fc,g),max(bg,g)):vec4(fc,g);tx=vec4(mix(tx.rgb,c.rgb,c.a),tx.a+(1.-tx.a)*c.a);if(B.w>9.5)txr=1.;}}
  else if(kd<6.5){/* stand. x 1: wide body, z: length of the aircraft */
   float x=s-B.x+7.,L=C.z,at=abs(t),h=B.y;float y=bx(t,.15,wt)*clamp(.5-x/ws,0.,1.)*on;for(int j=uZ;j<4;j++)y=max(y,bx(x+2.3*float(j),.11,ws)*bx(t,1.25,wt));cl=max(cl,y);cb=max(cb,bx(t,.34,wt)*step(x,.3)*on);
   float in2=step(-L-3.,x)*step(x,5.6);rl=max(rl,bx(at-h+1.,.1,wt)*in2);rl=max(rl,bx(x-5.5,.1,ws)*step(at,h-1.));
   wl=max(wl,max(bx(at-h*.52,.07,wt),bx(at-h+2.4,.07,wt))*step(-15.,x)*step(x,4.));wl=max(wl,(bx(x+15.,.07,ws)+bx(x-4.,.07,ws)+bx(x+5.5,.07,ws))*step(h*.52,at)*step(at,h-2.4));
   rl=max(rl,ds(x+t,2.6,.22,max(ws,wt))*step(-h*.46,t)*step(t,-3.4)*step(-9.,x)*step(x,4.8)*.9);
   vec2 g=vec2(x+L*.43,at-L*.155);float ho=length(g);dk*=1.-.55*smoothstep(.75,.6,ho)*near;
   dk*=1.-.5*clamp(exp(-dot(g,g)/30.)*smoothstep(.42,.75,n1)+exp(-(x+L*.08)*(x+L*.08)/8.-t*t/3.)*.5*smoothstep(.35,.7,n2)+exp(-sq(x+L*.46)/26.-t*t/40.)*smoothstep(.45,.75,n1),0.,1.);
   wear=max(wear,exp(-t*t/3.)*.5*step(x,0.));}
  else if(kd<7.5){/* car park */if(sd<w){float v=t+B.y,f=fract(v/17.)*17.,row=f<5.2?0.:f>11.8?1.:2.,ii=floor(s/2.7),fs=(fract(s/2.7)-.5)*2.7;vec3 c=vec3(.095,.096,.1)*(.76+.5*n1);
    float m=row<1.5?bx(abs(fs)-1.35,.055,ws):0.;c=mix(c,vec3(.55),m*.85);c*=1.-.4*smoothstep(.6,.8,FB(p+31.,.6))*step(row,1.5);
    float id=ii+floor(v/17.)*61.+row*17.,h=h1(vec2(id,C.x*97.));if(row<1.5&&h<.78&&px>.14){float cv2=bx(fs,.9,ws)*bx(row<.5?f-2.7:f-14.3,2.2,wt),k3=h1(vec2(id,3.7));vec3 cc=k3<.34?vec3(.6):k3<.58?vec3(.035):k3<.78?vec3(.26):k3<.88?vec3(.3,.03,.03):vec3(.05,.1,.27);cc=mix(cc,vec3(.03),bx(row<.5?f-2.5:f-14.1,1.2,wt)*bx(fs,.72,ws)*.6);c=mix(c,cc,cv2);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;}}
  else if(kd<8.5){float m=C.x<.5?ds(t,1.2,.6,wt):ds(s+t,3.,.35,max(ws,wt));m*=in1;if(C.x<1.5)wl=max(wl,m);else rl=max(rl,m);}
  else if(kd<9.5){float d2=dot(r,r)/(B.y*B.y);if(d2<1.){d2=1.-d2;nl+=C.xyz*d2*d2*d2;}}
  else if(kd<10.5&&C.x>4.5){/* what the de-icers spilt: 5 orange, 6 green, 7 old snow */float d2=length(r)/(B.y*.58)+(n1-.5)*1.1+(n2-.5)*.45,g=smoothstep(1.,.35,d2)*(C.x>6.5?.95:.78*smoothstep(.25,.6,FB(p+17.,.4)));vec3 c=C.x<5.5?vec3(.42,.125,.018):C.x<6.5?vec3(.11,.3,.07):vec3(.56,.58,.61)*(.8+.3*n1);fl=vec4(mix(fl.rgb,c,g/max(g+fl.a*(1.-g),1e-3)),fl.a+(1.-fl.a)*g);}
  else if(kd<10.5){if(C.y>.5)in1=clamp(.5-(length(r)-B.y)/px,0.,1.);if(in1>0.){vec3 c;
    if(C.x<.5)c=vec3(.078,.079,.082)*(.8+.42*n1);else if(C.x<1.5)c=vec3(.36,.352,.33)*(.86+.3*n1);
    else if(C.x<2.5){vec2 g=s*vec2(1.,0.)+t*vec2(0.,1.);c=vec3(.25,.243,.228)*(.8+.4*n1);c*=1.-.3*max(bx(fract(g.x/3.)*3.-1.5,.02,ws),bx(fract(g.y/3.)*3.-1.5,.02,wt));}
    else if(C.x<3.5){c=mix(vec3(.05,.088,.022),vec3(.105,.155,.042),n1)*(.62+.8*n2);}
    else{float g=max(bx(abs(s-1.6)-1.45,.16,ws),bx(abs(t)-1.45,.16,wt));c=mix(vec3(.03)+.1*pul(t/.12,.45,wt/.12),vec3(.38,.37,.35),g);}
    ro=mix(ro,c,in1);rk+=(1.-rk)*in1;}}
 }
 /* ---- runways: 34L over its cross runway ---- */
 float ra=0.,dR=1e3,gloss=0.;vec3 rc=vec3(0.);
 for(int i=uZ;i<uRn;i++){int j=uRn-1-i;vec2 u=uR[j].zw,k=p-uR[j].xy,n=vec2(-u.y,u.x);float s=dot(k,u),t=dot(k,n),L=uRd[j].x,H=uRd[j].y,as=abs(s),at=abs(t);dR=min(dR,max(at-H-10.5,as-L-92.));if(as>L+100.||at>H+14.)continue;
  vec2 Sx=vec2(dot(Wx,u),dot(Wx,n)),Sy=vec2(dot(Wy,u),dot(Wy,n));float ws=max(length(vec2(Sx.x,Sy.x)),1e-3),wt=max(length(vec2(Sx.y,Sy.y)),1e-3),fr=L-as,co=uRd[j].z;
  float full=clamp(.5-(at-H)/wt,0.,1.),in1=clamp(.5-(at-H-10.5)/wt,0.,1.)*clamp(.5-(as-L-92.)/ws,0.,1.),body=full*clamp(.5+fr/ws,0.,1.);
  /* shoulder and overrun */vec3 r=vec3(.07,.069,.067)*(.8+.4*n1);
  vec2 g=vec2(s,t)/7.5,id=floor(g);float h=h1(id+uRd[j].w),fd=smoothstep(5.,1.5,px);
  vec3 rs=mix(vec3(.088,.088,.09)*(.84+.3*mid)*(1.+.1*fd*(h1(vec2(floor(t/6.),floor(s/180.)))-.5)),vec3(.262,.255,.238)*(.86+.26*mid)*(1.+fd*(.2*(h-.5)-.22*step(.965,h)+.16*step(h,.03))),co);
  float jn=max(bx((fract(g.x)-.5)*7.5,.011,ws)*co,bx((fract(g.y)-.5)*7.5,.011,wt));jn=max(bx(abs(fract(g.x+.5)-.5)*7.5,.02,ws)*co,bx(abs(fract(g.y+.5)-.5)*7.5,.02,wt));rs*=1.-.45*jn;
  rs*=1.-.12*pul(s/.038,.3,ws/.038)*smoothstep(.03,.008,ws);
  /* rubber: a broad black smear where they touch, single streaks, and a worn path all along */
  float e2=s<0.?1.:.55,z=(fr-470.)/330.,q1=N2(vec2(s*.05,t*5.),vec2(Sx.x*.05,Sx.y*5.),vec2(Sy.x*.05,Sy.y*5.)),q2=N2(vec2(s*.011+3.7,t*2.1),vec2(Sx.x*.011,Sx.y*2.1),vec2(Sy.x*.011,Sy.y*2.1)),q3=N2(vec2(s*.021+9.,t*11.),vec2(Sx.x*.021,Sx.y*11.),vec2(Sy.x*.021,Sy.y*11.));
  float la=exp(-sq((at-5.4)/3.5)),rb=exp(-z*z)*la*e2*(.45+.95*q1)+.55*exp(-sq((fr-620.)/520.))*exp(-sq((at-5.)/6.))*e2*smoothstep(.55,.86,q2);
  rb+=.6*smoothstep(.72,.9,q3)*exp(-sq((fr-560.)/420.))*exp(-at*at/90.)*near;rb+=.13*exp(-sq((at-5.4)/2.2))+.1*exp(-t*t/3.);rb*=.8+.4*q2;
  /* now and then it is washed off */rb*=1.-.3*step(.5,h1(vec2(floor(fr/70.),j)))*step(200.,fr)*step(fr,700.)*co;
  rs=mix(rs,vec3(.02,.02,.021),clamp(rb,0.,.86)*body);
  float m=0.,b=0.;
#define MK(d1,h_,d2,k2) {m=max(m,bx(d1,h_,ws)*bx(d2,k2,wt));b=max(b,bx(d1,h_+.22,ws)*bx(d2,k2+.22,wt));}
  if(fr>-1.){
   MK(0.,1e4,at-H+.75,.45)
   if(at<1.2){float d=ds(fr-120.,50.,30.,ws)*step(118.,fr);m=max(m,bx(t,.45,wt)*d);b=max(b,bx(t,.67,wt)*d);}
   if(fr>4.&&fr<54.&&at<29.8){float f=(fract((at-1.75)/3.5)-.25)*3.5;if(at>1.6)MK(fr-29.,22.8,f,.875)}
   if(fr>120.&&fr<1100.){MK(fr-430.,30.,at-13.5,4.5)
    for(int k=uZ;k<7;k++){if(k==2)continue;float o1=150.*float(k+1)+11.,nb=k<2?3.:k<5?2.:1.;if(abs(fr-o1)<13.)for(int v=uZ;v<3;v++)if(float(v)<nb)MK(fr-o1,11.4,at-11.9-3.3*float(v),.9)}}}
  float wr=(.6+.4*smoothstep(.25,.6,FB(p,.5)))*(1.-.6*clamp(rb,0.,1.));
  rs=mix(rs,vec3(.03),b*co*.8*(1.-m));rs=mix(rs,vec3(.66,.655,.63),m*wr);
  r=mix(r,rs,full*step(-.5,fr));
  /* the overrun may not be used: yellow arrowheads */if(fr<0.){r=mix(vec3(.066,.066,.067)*(.82+.36*n1),r,1.-full);r=mix(r,vec3(.56,.4,.04),full*bx((abs(fract((-fr-at)/30.)-.5)-.5)*30.,.45,length(vec2(ws,wt)))*step(-90.,fr)*(.6+.4*n1)*.9);r=mix(r,vec3(.6),full*bx(fr+.8,.6,ws));}
  if(fr>-1.&&fr<112.&&at<H-1.4)cr=0.;rc=mix(rc,r,in1);ra+=(1.-ra)*in1;gloss=max(gloss,rb*body);}
 /* ---- put together, from the grass up ---- */
 float e=min(dU-12.,dR);vec3 a;float pav=clamp(.5-e/max(wU,px*.7),0.,1.);
#ifdef TK_SURFACE
 vec2 mp=vec2(p.x,-p.y),ga=vec2(Wx.x,-Wx.y),gb=vec2(Wy.x,-Wy.y);vec4 tar=sm(tAsphalt,mp,ga,gb,6.,px),slab=sm(tConcrete,mp,ga,gb,7.5,px),mi=vec4(1.,0.,0.,.85);
#endif
 if(pav<1.){/* grass: tufts, straw where it is dry, the bands of the mower, bare earth along the edge */
  float dry=FB(p+vec2(310.,90.),.0075)*.7+FB(p,.05)*.3,g3=VN(p.yx+13.,6.3),g4=VN(p+vec2(5.,71.),17.),tf=n1*.42+n2*.26+g3*.2+g4*.12;
  a=mix(vec3(.084,.108,.036),vec3(.158,.17,.064),mid);a=mix(a,vec3(.285,.238,.132),smoothstep(.43,.66,dry+(n1-.5)*.2)*.75);
  a*=1.+.07*(pul(q.y/13.,.5,wb/13.)-.5)*(1.-smoothstep(.5,2.2,px));a*=.93+.14*big;
  a=mix(a,mix(vec3(.05,.07,.02),vec3(.23,.215,.105),smoothstep(.25,.78,tf)),.3*near);a*=mix(1.,.55+.9*tf,.35+.65*near);
  float de=e+(n1-.5)*2.4+(n2-.5)*.9;a=mix(a,mix(vec3(.17,.135,.092),vec3(.29,.24,.17),n2)*(.75+.5*g3),smoothstep(1.7,.2,de)*.9);
  a=mix(a,vec3(.2,.165,.115)*(.7+.6*n1),smoothstep(.69,.76,FB(p+77.,.021)+(n1-.5)*.1)*.8);
#ifdef TK_SURFACE
  a*=.35+.65*sm(tTurf,mp,ga,gb,8.,px).r;a*=.45+.55*sm(tTurf,mp*mat2(.8,.6,-.6,.8),ga,gb,2.7,px*1.4).r;
#endif
  if(uSno>0.){float sn=snow(FB(p+vec2(40.,7.),.012),mid,n1,e);a=mix(a,vec3(.6,.625,.665)*(.78+.3*n1+.12*n2),sn);}
  grass=tf;}
 {/* asphalt shoulder, with sealed cracks */vec3 c=vec3(.073,.073,.075)*(.78+.45*n1);c*=1.-.5*smoothstep(.009,.003,abs(FB(p+9.,.075)+(n2-.5)*.05-.5))*(1.-smoothstep(.1,.5,px));
#ifdef TK_SURFACE
  c*=.45+.55*tar.r;mi=mix(mi,tar,pav);
#endif
  a=mix(a,c,pav);}
 float hard=clamp(.5-dU/wU,0.,1.);
 if(hard>0.){vec2 g=sc/7.5,id=floor(g);float h=h1(id+3.),fd=smoothstep(5.,1.5,px);vec3 c=vec3(.318,.309,.288)*(.84+.32*mid)*(1.+fd*(.17*(h-.5)+.2*step(.972,h)-.2*step(h,.028)));
  float jn=max(bx(abs(fract(g.x+.5)-.5)*7.5,.02,sw.x),bx(abs(fract(g.y+.5)-.5)*7.5,.02,sw.y));c*=1.-.5*jn;c*=1.-.35*smoothstep(.007,.002,abs(FB(p+31.,.11)+(n2-.5)*.06-.5))*step(.82,h)*(1.-smoothstep(.08,.3,px));
  c*=1.-.2*smoothstep(.56,.8,FB(p+800.,.06));vec3 as=vec3(.084,.084,.087)*(.8+.4*n1);
#ifdef TK_SURFACE
  c*=.45+.55*slab.r;as*=.45+.55*tar.r;mi=mix(mi,mix(slab,tar,asf),hard);
#endif
  c=mix(c,as,asf);c*=dk*(1.-.17*clamp(wear,0.,1.)*(.6+.8*N2(q*vec2(.4,1.7),Jx*vec2(.4,1.7),Jy*vec2(.4,1.7))));a=mix(a,c,hard);
  cl=max(cl,max(bx(dU+.5,.08,wU),bx(dU+.95,.08,wU)));cb=max(cb,bx(dU+.72,.42,wU));}
#ifdef TK_SURFACE
 ro*=.5+.5*tar.r;mi=mix(mi,tar,rk);
#endif
 a=mix(a,ro,rk);a=mix(a,fl.rgb,fl.a);cl*=1.-rk*step(dR,1e6);cb*=1.-rk;
#ifdef TK_SURFACE
 rc*=mix(1.,.42+.58*mix(tar.r,slab.r,step(.17,rc.g)),1.-clamp(gloss,0.,.7));mi=mix(mi,mix(tar,slab,step(.17,rc.g)),ra);
#endif
 a=mix(a,rc,ra);cl=max(cl*(1.-ra),cr);cb=max(cb*(1.-ra),0.);
 float wr=.62+.38*smoothstep(.22,.6,FB(p+40.,.45)),con=smoothstep(.16,.22,a.g);
 a=mix(a,vec3(.022),cb*(1.-clamp(cl,0.,1.))*.75*con);a=mix(a,vec3(.62,.43,.035),clamp(cl,0.,1.)*wr);a=mix(a,vec3(.64,.635,.61),clamp(wl,0.,1.)*wr*(1.-ra));a=mix(a,vec3(.46,.035,.03),clamp(rl,0.,1.)*wr*(1.-ra));
 a=mix(a,tx.rgb,tx.a*max(1.-ra,txr)*(.72+.28*wr));
 float paved=max(max(pav,hard),max(rk,ra));
 /* earth thrown out of craters, soot */
 if(dst>0.){float m3=VN(p,3.3);a=mix(a,mix(vec3(.09,.066,.045),vec3(.24,.19,.135),m3),smoothstep(.95,.35,n1+.55-dst)*.85);}
 float bk=burnt(vP);a=mix(a,vec3(.03,.028,.026)*(.7+.6*fb(p*1.7)),bk*.88);
 float ao=skyAO(vP,up)*occ,rough=.85;vec3 bump=up;
#ifdef TK_SURFACE
 vec2 sl=mi.gb*mix(.31,.095,uWet)*paved;bump=normalize(vec3(sl.x,1.,-sl.y));rough=mi.a;
#endif
 if(paved<1.&&near>0.){float g=VN(p+vec2(.06,0.),6.3)-VN(p-vec2(.06,0.),6.3),h=VN(p+vec2(0.,.06),6.3)-VN(p-vec2(0.,.06),6.3);bump=normalize(bump+vec3(-g,0.,-h)*.9*(1.-paved)*near);}
 if(uWet>0.){float pv=paved*(1.-.5*rk*0.),pu=smoothstep(.48,.62,FB(p,.05)+(VN(p,.6)-.5)*.1+.13*(.8-rough))*pv;a*=mix(1.,mix(.69,.39,max(pu,pv*.35)),uWet);bump=normalize(mix(bump,up,pu*.8));vec3 R=reflect(V,bump);em+=skyL(vec3(R.x,max(.01,R.y),R.z))*(.023+.977*pow(1.-clamp(dot(-V,bump),0.,1.),5.))*mix(.09,1.,max(pu,pv*.46))*uWet*occ;}
 float vis=sunVis(vP,up)*shd;vec3 c=litv(a,vP,bump,ao,vis);
 /* the sun on dry stone: a broad sheen, brighter on rubber and paint */
 if(paved>0.&&vis>0.){vec3 h=uSun-V;float nh=max(dot(bump,h)*inversesqrt(max(dot(h,h),1e-5)),0.),gl=1.-clamp(rough*(1.-.66*uWet)-.2*gloss,0.,1.),po=12.+gl*gl*190.,ri=1.-clamp(dot(bump,-V),0.,1.);c+=uSunC*vis*paved*(1.-bk)*(.015+.055*ri*ri)*(.3+.7*gl)*max(dot(bump,uSun),0.)*pow(min(nh,1.),po)*(po+2.)/(8.*PI);}
 em+=a*nl*uNt*uNt*occ*(1.-.6*bk);
 gl_FragColor=vec4(aerial(c+em,uCam,vP),1.);
}`;
  /* blades of grass that stand up from the ground near the camera: the card places the clumps itself, on a grid that goes along, wherever nothing is paved */
  const tufts = () => {
    const n = 76,
      P = [],
      A = [],
      R = RNG(8),
      m = 20;
    for (let i = 0; i < m; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 1.15,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        t = R() * TAU,
        h = 0.5 + R() * 0.5,
        l = 0.1 + R() * 0.24,
        w = 0.6 + R() * 0.8;
      /* foot left, foot right, tip: the card makes them wider the farther they are, so that they never flicker */
      P.push(x, 0, z, x, 0, z, x + Math.sin(t) * l, h, z - Math.cos(t) * l);
      A.push(-Math.cos(t) * w, -Math.sin(t) * w, Math.cos(t) * w, Math.sin(t) * w, 0, 0);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 2));
    g.instanceCount = n * n;
    const V = City.shaders.VCOM,
      o2 = new THREE.Mesh(
        g,
        G.mat(
          V +
            `attribute vec2 aS;uniform float uPix;uniform sampler2D tN2,tGd;uniform highp sampler2D tAx,tAc;uniform vec4 uAo,uAc,uR[${NRW}],uRd[${NRW}],uGd;uniform int uRn;uniform int uZ;uniform float uSno;varying vec3 vC;
void main(){int id=gl_InstanceID;vec2 c=floor(uCam.xz/1.5)+vec2(float(id%${n}),float(id/${n}))-${n / 2}.,j=h2(c+.37);vec2 p=(c+j)*1.5;float d=distance(p,uCam.xz),k=1.-smoothstep(36.,55.,d);
 vec2 o=p-uAo.xy,q=vec2(dot(o,uAo.zw),dot(o,vec2(-uAo.w,uAo.z)));float e=99.;
 for(int i=uZ;i<uRn;i++){vec2 r=p-uR[i].xy;float s=abs(dot(r,uR[i].zw)),t=abs(dot(r,vec2(-uR[i].w,uR[i].z)));e=min(e,max(t-uRd[i].y-10.5,s-uRd[i].x-92.));}
 vec2 ce=(q-uAc.xy)/${CL}.;if(k>0.&&ce.x>0.&&ce.y>0.&&ce.x<uAc.z&&ce.y<uAc.w){vec2 cd=texelFetch(tAc,ivec2(ce),0).rg;int c0=int(cd.x),cn=int(cd.y);
  for(int w=uZ;w<cn;w++){int i=(c0+w)*3;ivec2 u=ivec2(i%1536,i/1536);vec4 A=texelFetch(tAx,u,0),B=texelFetch(tAx,u+ivec2(1,0),0),C=texelFetch(tAx,u+ivec2(2,0),0);float kd=B.z,s,t;vec2 r=q-A.xy;
   if(kd>49.){kd-=50.;float l=length(r),R=abs(B.w);vec2 h=r/max(l,.01);s=abs(R*atan(A.z*h.y-A.w*h.x,dot(A.zw,h)))-B.x*.5;t=abs(l-R)-B.y;}else{s=dot(r,A.zw);s=max(-s,s-B.x);t=abs(dot(r,vec2(-A.w,A.z)))-B.y;}
   float sd=s>0.&&t>0.?length(vec2(s,t)):max(s,t);if(kd<1.5)e=min(e,sd-12.);else if(kd>2.5&&kd<3.5||kd>6.5&&kd<7.5||kd>9.5&&kd<10.5&&abs(C.x-3.)>.5&&C.x<4.5){if(kd>9.&&C.y>.5)sd=length(r)-B.y;e=min(e,sd);}}}else e=-1.;
 if(uSno>0.){float n1=textureLod(tN2,p*.31*.015625,0.).b,md=textureLod(tN2,p*.03*.015625,0.).b,s0=textureLod(tN2,(p+vec2(40.,7.))*.012*.015625,0.).b;k*=1.-.85*max(smoothstep(.5,.59,s0*.62+n1*.38),smoothstep(1.,4.,e+(n1-.5)*3.)*smoothstep(13.,7.,e+(n1-.5)*6.)*smoothstep(.3,.42,md*.6+n1*.4));}
 k*=smoothstep(.1,1.4,e+j.x*.6);if(uGd.w>.5){vec2 gq=(p-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.&&max(textureLod(tGd,gq,0.).r,textureLod(tGd,gq,0.).g)>.004)k=0.;}
 if(k<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
 float mid=textureLod(tN2,p*.03*.015625,0.).b,dry=textureLod(tN2,(p+vec2(310.,90.))*.0075*.015625,0.).b*.7+textureLod(tN2,p*.05*.015625,0.).b*.3,n1=textureLod(tN2,p*.31*.015625,0.).b;
 float an=j.y*6.283,ca=cos(an),sa=sin(an),h=(.1+.2*n1+.12*j.x)*k*(.7+.6*smoothstep(.35,.7,mid));vec2 f=position.xz+aS*max(.011,distance(vec3(p.x,4.,p.y),uCam)*uPix*.62);vec3 l=vec3(ca*f.x-sa*f.y,position.y*h,sa*f.x+ca*f.y);
 l.x+=position.y*position.y*.05*sin(uT*2.3+p.x*.35+p.y*.2);
 vec3 a=mix(vec3(.084,.108,.036),vec3(.158,.17,.064),mid);a=mix(a,vec3(.285,.238,.132),smoothstep(.43,.66,dry+(n1-.5)*.2)*.75);vC=a*(.55+.95*position.y)*(.85+.4*j.y);
 vP=vec3(p.x+l.x,4.06+l.y,p.y+l.z);vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
          V +
            `varying vec3 vC;void main(){vec3 n=vec3(0.,1.,0.);float bk=burnt(vP);gl_FragColor=vec4(aerial(lit(vC*(1.-.9*bk)*(1.-.35*uWet),vP,n,.9),uCam,vP),1.);}`,
          {
            side: THREE.DoubleSide,
            u: Object.fromEntries(
              ['uPix', 'tAx', 'tAc', 'uAo', 'uAc', 'uR', 'uRd', 'uRn', 'uSno'].map((k) => [k, { value: null }]),
            ),
          },
        ),
      );
    o2.frustumCulled = !1;
    City.group.add(o2);
    Ax.tuft = o2;
    /* it stands on the ground of whichever airport is active */
    Ax.swap = (A) => {
      for (const k of ['uPix', 'tAx', 'tAc', 'uAo', 'uAc', 'uR', 'uRd', 'uRn', 'uSno'])
        o2.material.uniforms[k].value = A.gm.material.uniforms[k].value;
    };
  };
  /* ================= palms, columns of light, lit signs: shapes and looks ================= */
  let palmG = null,
    palmM = null;
  const palmGeo = () => {
    if (palmG) return palmG;
    /* a tall thin trunk with a round head of fans, dead ones hanging under it */
    const P = [],
      N = [],
      C = [],
      S = [],
      tri = (a, b, c, k, w = 0) => {
        const u = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          v = V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
          n = u.cross(v).normalize();
        for (const [i, q] of [a, b, c].entries()) {
          P.push(...q);
          N.push(n.x, n.y, n.z);
          const e = k[i] || k[0];
          C.push(...e);
          S.push(w);
        }
      },
      R = RNG(12),
      bark = COL('#8a7a66').toArray(),
      bark2 = COL('#a39380').toArray();
    const seg2 = 4,
      cx = (t) => 0.55 * t * t;
    for (let j = 0; j < seg2; j++)
      for (let i = 0; i < 6; i++) {
        const t0 = j / seg2,
          t1 = (j + 1) / seg2,
          r0 = mix(0.36, 0.2, Math.pow(t0, 0.5)),
          r1 = mix(0.36, 0.2, Math.pow(t1, 0.5)),
          a0 = (i * TAU) / 6,
          a1 = ((i + 1) * TAU) / 6,
          p = (t, r, a) => [cx(t) + Math.cos(a) * r, t * 18, Math.sin(a) * r],
          k = j % 2 ? bark : bark2;
        tri(p(t0, r0, a0), p(t1, r1, a0), p(t1, r1, a1), [k], 0);
        tri(p(t0, r0, a0), p(t1, r1, a1), p(t0, r0, a1), [k], 0);
      }
    for (let i = 0; i < 40; i++) {
      const dead = i >= 28,
        az = i * 2.39996 + R() * 0.4,
        el = dead ? -1.15 - R() * 0.25 : mix(-0.62, 1.35, Math.pow((i + 0.5) / 28, 0.8)),
        l = dead ? 1.5 : 1.25 + R() * 0.3,
        f = dead ? 0.8 : 1.35,
        d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)],
        s = [-Math.sin(az), 0, Math.cos(az)],
        o0 = [cx(1), 18 + (dead ? -0.2 : 0.1), 0],
        at = (t, w, dr) => [o0[0] + d[0] * t + s[0] * w, o0[1] + d[1] * t - dr, o0[2] + d[2] * t + s[2] * w],
        b = at(l * 0.55, 0, 0),
        c0 = dead ? COL('#7d6a4a').toArray() : COL(['#4c6b2a', '#587a30', '#41602a'][i % 3]).toArray(),
        c1 = dead ? COL('#a28d63').toArray() : COL(['#7f9c45', '#8aa650', '#6d8c3c'][i % 3]).toArray();
      tri(at(0, 0.035, 0), at(0, -0.035, 0), b, [c0], 1);
      for (let q = 0; q < 6; q++) {
        const e = (u) =>
            at(l * 0.55 + Math.cos(u) * f, Math.sin(u) * f, 0.12 + 0.35 * Math.abs(Math.sin(u)) + (q % 2) * 0.05),
          u0 = -1.5 + q * 0.5;
        tri(b, e(u0), e(u0 + 0.46), [c0, c1, c1], 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(S, 1));
    return (palmG = g);
  };
  const palmMat = () => {
    const V = City.shaders.VCOM;
    return (palmM ??= G.mat(
      V +
        `attribute float aW;varying vec3 vC;varying float vH;void main(){vC=color*instanceColor;vec3 q=position;float s=length(instanceMatrix[1].xyz);vec3 o=instanceMatrix[3].xyz;vH=q.y/18.;
 /* the head sways with the wind, its fans tremble */float t=uT*1.1+o.x*.03+o.z*.02;float k=vH*vH;q.x+=k*(.22*sin(t)+.1*sin(t*2.7+1.));q.z+=k*.16*sin(t*.83+2.);q.y+=aW*.05*sin(uT*5.+position.x*4.+o.x);
 if(uWv.z>0.){float gu=.7+.3*sin(uT*2.1+o.x*.02+o.z*.015);vec2 w=(transpose(mat3(instanceMatrix))*vec3(uWv.x,0.,uWv.y)).xz/(s*s);q.xz+=w*uWv.z*k*5.2*gu*s+w*uWv.z*aW*s*(1.1+.5*sin(uT*17.+position.x*5.));q.y-=uWv.z*k*1.5*gu;}
 vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
      V +
        `varying vec3 vC;varying float vH;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=vC;if(vH<.96)a*=.75+.45*vn(vec2(vP.y*2.6,vP.x+vP.z));a*=1.-.9*burnt(vP);float sv=sunVis(vP,vec3(0.));
 vec3 c=litv(a,vP,n,mix(1.,.55,smoothstep(.95,.8,vH)*smoothstep(.0,.1,vH)*0.),sv);c+=a*uSunC*sv*max(dot(-n,uSun),0.)*.16*step(.96,vH);c+=a*vec3(1.,.8,.5)*uNt*uNt*(.06+.4*exp(-max(vP.y-4.,0.)/7.));gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, vc: !0 },
    ));
  };
  /* palms anywhere else: a list of [x, z] */
  Ax.palms = (L) => {
    if (!L.length) return null;
    const o = new THREE.InstancedMesh(palmGeo(), palmMat(), L.length),
      M = new THREE.Matrix4(),
      E = new THREE.Euler(),
      q = new THREE.Quaternion(),
      v = V3(),
      s = V3(),
      c = new THREE.Color();
    L.forEach(([x, z], i) => {
      const h = 0.62 + 0.4 * hashI(i, 5, 9),
        w = 0.95 + 0.25 * hashI(i, 6, 9);
      E.set((hashI(i, 1, 9) - 0.5) * 0.05, hashI(i, 2, 9) * TAU, (hashI(i, 3, 9) - 0.5) * 0.05);
      o.setMatrixAt(i, M.compose(v.set(x, GY, z), q.setFromEuler(E), s.set(w, h, w)));
      o.setColorAt(i, c.setScalar(0.85 + 0.3 * hashI(i, 4, 9)));
    });
    o.frustumCulled = !1;
    City.group.add(o);
    return o;
  };
  /* a maple: a stem that forks, and its crown of single leaves with five points, thin enough to see the sky through */
  let mapleG = null,
    mapleM = null;
  const mapleGeo = () => {
    if (mapleG) return mapleG;
    const P = [],
      N = [],
      C = [],
      S = [],
      R = RNG(31),
      bark = COL('#5a4c40').toArray(),
      tri = (a, b, c, n, k, w) => {
        for (const q of [a, b, c]) {
          P.push(...q);
          N.push(...n);
          C.push(...k);
          S.push(w);
        }
      },
      limb = (a, b, r0, r1, n = 5) => {
        const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
          u = V3(0.3, 0.1, 1).cross(d).normalize(),
          v = d.clone().cross(u);
        for (let i = 0; i < n; i++) {
          const f = (t) => [
              u.x * Math.cos(t) + v.x * Math.sin(t),
              u.y * Math.cos(t) + v.y * Math.sin(t),
              u.z * Math.cos(t) + v.z * Math.sin(t),
            ],
            t0 = (i * TAU) / n,
            t1 = ((i + 1) * TAU) / n,
            p = f(t0),
            q = f(t1),
            at = (o, r, e) => [o[0] + e[0] * r, o[1] + e[1] * r, o[2] + e[2] * r],
            m = f((t0 + t1) / 2);
          tri(at(a, r0, p), at(b, r1, p), at(b, r1, q), m, bark, 0);
          tri(at(a, r0, p), at(b, r1, q), at(a, r0, q), m, bark, 0);
        }
      };
    limb([0, 0, 0], [0.05, 2.6, 0], 0.24, 0.17, 7);
    limb([0.05, 2.6, 0], [0.1, 6.4, 0.1], 0.17, 0.05);
    const tips = [[0.1, 6.6, 0.1]];
    for (let i = 0; i < 9; i++) {
      const t = i * 2.4 + R() * 0.5,
        y = 2.3 + i * 0.36,
        l = 2.5 - i * 0.13,
        e = [Math.cos(t) * l, y + 1.5 + R(), Math.sin(t) * l];
      limb([0.05, y, 0], e, 0.09, 0.025, 4);
      tips.push(e, [e[0] * 0.6, e[1] - 0.2, e[2] * 0.6]);
    }
    /* leaves in tufts round the ends of the twigs; each stands for a handful */
    for (let i = 0; i < 330; i++) {
      const o = tips[(R() * tips.length) | 0],
        a = R() * TAU,
        e = Math.acos(2 * R() - 1),
        r = 1.25 * Math.cbrt(R()),
        c = [o[0] + Math.cos(a) * Math.sin(e) * r, o[1] + Math.cos(e) * r * 0.8, o[2] + Math.sin(a) * Math.sin(e) * r],
        g = 0.26 + R() * 0.2,
        n = V3(R() - 0.5, 0.35 + R() * 0.6, R() - 0.5).normalize(),
        u = V3(R() - 0.5, R() - 0.5, R() - 0.5)
          .cross(n)
          .normalize(),
        v = n.clone().cross(u),
        out = V3(c[0], (c[1] - 4.4) * 1.1, c[2])
          .normalize()
          .lerp(n, 0.45)
          .normalize()
          .toArray(),
        /* deeper in the crown it is darker */
        dk = mix(0.5, 1.12, ss(0.8, 3.2, Math.hypot(c[0], (c[1] - 4.4) * 0.9, c[2]))) * (0.8 + 0.4 * R()),
        k = [dk, dk, dk],
        at = (x, y) => [c[0] + (u.x * x + v.x * y) * g, c[1] + (u.y * x + v.y * y) * g, c[2] + (u.z * x + v.z * y) * g],
        w = 1 + R();
      for (const [x, y] of [
        [0, 1.5],
        [1.35, 0.7],
        [-1.35, 0.7],
        [0.95, -0.75],
        [-0.95, -0.75],
      ]) {
        const l = Math.hypot(x, y);
        tri(at((-y / l) * 0.42, (x / l) * 0.42), at(x, y), at((y / l) * 0.42, (-x / l) * 0.42), out, k, w);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(S, 1));
    return (mapleG = g);
  };
  const mapleMat = () => {
    const V = City.shaders.VCOM;
    return (mapleM ??= G.mat(
      V +
        `attribute float aW;varying vec3 vC;varying float vL;void main(){vL=min(aW,1.);vC=color*mix(vec3(1.),instanceColor,vL);vec3 q=position,o=instanceMatrix[3].xyz;float k=smoothstep(2.,7.,q.y),t=uT*1.3+o.x*.05+o.z*.03;
 q.x+=k*.1*sin(t)+vL*.045*sin(uT*4.+aW*40.+o.x);q.z+=k*.08*sin(t*.8+2.);q.y+=vL*.04*sin(uT*5.3+aW*70.);vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
      V +
        `varying vec3 vC;varying float vL;void main(){vec3 n=normalize(vN),a=vC*(1.-.9*burnt(vP));float sv=sunVis(vP,vec3(0.));vec3 c=litv(a,vP,n,.85,sv);
 /* the sun shines through the leaves */c+=vL*a*uSunC*sv*(.12+.2*max(dot(normalize(vP-uCam),uSun),0.));c+=a*vec3(1.,.8,.5)*uNt*uNt*(.05+.25*exp(-max(vP.y-4.,0.)/7.));gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, vc: !0 },
    ));
  };
  let pylonM = null;
  const pylonMat = () => {
    const V = City.shaders.VCOM;
    return (pylonM ??= G.mat(
      V +
        `varying vec3 vO;flat varying vec4 vI;void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*(normal/vec3(3.2,900.,3.2)));vO=vec3(uv.x,position.y*length(instanceMatrix[1].xyz),normal.y);vI=vec4(instanceColor.x,length(instanceMatrix[1].xyz),instanceMatrix[3].xz);gl_Position=projectionMatrix*viewMatrix*p;}`,
      V +
        `varying vec3 vO;flat varying vec4 vI;
/* the whole avenue changes colour together, slowly, each column a little later than the last */
vec3 hue(float t){vec3 k=.5+.5*cos(6.28318*(t+vec3(0.,.33,.67)));return mix(k,vec3(1.),.12);}
void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);float px=max(length(fwidth(vP))*.5,1e-3),y=vO.y;vec3 L=hue(uT*.021+vI.x*.55+y*.004);float ring=1.-smoothstep(.05,.05+px,abs(fract(y/2.5)-.5)*2.5);float rib=1.-smoothstep(.035,.035+px*.3,abs(fract(vO.x*10.)-.5)*.6);
 vec3 a=mix(vec3(.46,.53,.54),vec3(.36,.37,.38),max(ring,rib)*smoothstep(1.2,.2,px));float f=max(dot(n,-V),0.);float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,.9,sv);vec3 R=reflect(V,n);c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z)),.12+.6*pow(1.-f,4.));
 c+=L*(uNt*uNt*(.55+1.1*f)*(1.-.6*max(ring,rib))*(.75+.5*exp(-y/7.))+.03*f);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
    ));
  };
  let signM = null;
  const signMat = () => {
    const V = City.shaders.VCOM;
    return (signM ??= G.mat(
      V +
        `attribute vec2 aK;varying vec2 vU;flat varying vec2 vK;void main(){vP=position;vN=normal;vU=uv;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      V +
        `varying vec2 vU;flat varying vec2 vK;uniform sampler2D tAt;void main(){float k=floor(vK.x+.5);vec3 n=normalize(vN),a=vec3(.03),e=vec3(0.);vec2 gx=dFdx(vU),gy=dFdy(vU);float g=textureGrad(tAt,vU,gx,gy).r,tf=max(length(gx),length(gy))*2048.;g=mix(smoothstep(.34,.66,g),g,clamp(tf,0.,1.));
 float c=k>39.?0.:mod(k,20.);bool face=k<20.;if(c==0.){a=k>40.5?vec3(.75,.32,.04):vec3(.12);}
 else{vec3 bg=c==3.?vec3(.62,.03,.025):c==5.?vec3(.82,.56,.03):c==6.?vec3(.02,.09,.3):vec3(.018),fg=c==4.?vec3(.95,.66,.06):c==5.?vec3(.01):vec3(.92);
  if(c>7.5){if(!face||g<.4)discard;a=c<8.5?vec3(.86):vec3(.035,.05,.1);e=vec3(1.,.95,.86)*uNt*uNt*1.1;}else{a=face?mix(bg,fg,g):bg;e=a*uNt*uNt*(c==5.?.62:.8);a*=.8;}}
 if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(aerial(lit(a,vP,n,.9)+e*(1.-burnt(vP)),uCam,vP),1.);}`,
      { side: THREE.DoubleSide, u: { tAt: { value: Ax.tAt } } },
    ));
  };
  /* ================= houses of the facade shader: they break like the city's ================= */
  /* the hash that picks a facade's colours, done in single precision like the card does; small seeds keep it exact */
  const fr = Math.fround,
    hh = (x, y) => {
      const a = fr(fr(x * fr(0.1031)) % 1),
        b = fr(fr(y * fr(0.1031)) % 1),
        d = fr(fr(a * fr(b + 33.33)) + fr(b * fr(a + 33.33)) + fr(a * fr(a + 33.33)));
      return fr(fr(fr(a + d) + fr(b + d)) * fr(a + d)) % 1;
    },
    took = new Set();
  /* a seed not used yet whose colours fall in the wanted ranges: r1 wall and roof, r2 glass, r3, r4 details */
  const seed = (...R) => {
    if (took.size > 560) took.clear();
    for (let i = 3; i < 620; i++) {
      if (took.has(i)) continue;
      const s = fr(i * 1.1e-4),
        v = fr(s * 977);
      if (R.every((q, k) => !q || ((h) => h >= q[0] && h < q[1])(hh(v, k + 1)))) {
        took.add(i);
        return s;
      }
    }
    return 0.02;
  };
  let paneM = null;
  const paneMat = () => {
    const V = City.shaders.VCOM;
    return (paneM ??= G.mat(
      V + 'void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
      V +
        'void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 R=reflect(V,n);float F=.05+.95*pow(1.-max(dot(-V,n),0.),5.);vec3 c=skyL(vec3(R.x,max(R.y,.01),R.z))*F+uSunC*pow(max(dot(R,uSun),0.),900.)*(dot(vN,uCam-vP)>0.?2.:0.);gl_FragColor=vec4(aerial(c,uCam,vP)*1.,.16+.6*F);}',
      { tr: !0, dw: !1, side: THREE.DoubleSide },
    ));
  };
  /* ================= everything of steel, sheet and concrete: boxes with a surface each. They break with struct.js ================= */
  /* surfaces: 0 paint, 1 ribbed sheet, 2 concrete, 3 glass with frames, 4 lamp, 5 rubber and grille, 6 roof skin, 7 wall with a row of windows,
     8 screen, 9 roller door, 10 black and yellow, 11 lit letter, 12 car park */
  const SM = [];
  const smat = (model) => (SM[model ? 1 : 0] ??= smat0(model));
  const smat0 = (model) => {
    const vs = model
        ? City.shaders.VCOM +
          `attribute float aM;attribute vec4 aU;varying vec3 vC;varying vec4 vU;flat varying float vM;
void main(){vM=aM>49.?aM-50.:aM;vC=aM>49.?color*instanceColor:color;vU=aU;vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`
        : City.shaders.VCOM +
          `attribute float aM;varying vec3 vC,vL,vH;flat varying float vM;flat varying vec3 vF;
void main(){vC=instanceColor;vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz,c=instanceMatrix[2].xyz;vec3 s=vec3(length(a),length(b),length(c));vH=s*.5;vL=position*s;vM=aM;vF=normal;
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(a/max(dot(a,a),1e-6)*normal.x+b/max(dot(b,b),1e-6)*normal.y+c/max(dot(c,c),1e-6)*normal.z);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fs =
        City.shaders.VCOM +
        (model
          ? 'varying vec4 vU;varying vec3 vC;flat varying float vM;\n#define MODEL\n'
          : 'varying vec3 vC,vL,vH;flat varying float vM;flat varying vec3 vF;') +
        Ax.glow +
        `uniform float uPix;
float bx(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}
float pul(float x,float w,float a){a=max(a,1e-4);float l=x-.5*a,h=x+.5*a;return clamp((floor(h)*w+min(fract(h),w)-floor(l)*w-min(fract(l),w))/a,0.,1.);}
void main(){vec3 n=normalize(vN),a=vC,V=vP-uCam,em=vec3(0.);float D=length(V);V/=D;if(!gl_FrontFacing)n=-n;float px=max(D*uPix/max(abs(dot(V,n)),.18),1e-3),m=floor(vM+.5),gl=.03;gL=log2(px);
 /* u along the face, v up it */
#ifdef MODEL
 vec2 q=vU.xy,h=vU.zw,e=h-abs(q);
#else
 vec3 f=abs(vF);vec2 q=f.y>.5?vL.xz:f.x>.5?vL.zy:vL.xy,h=f.y>.5?vH.xz:f.x>.5?vH.zy:vH.xy,e=h-abs(q);
#endif
 float side=1.-step(.5,abs(n.y)),n1=FB(vP.xz*.9+vP.y*.7,.6),w=0.;
 float ao=skyAO(vP,n);ao*=mix(1.,.55+.45*smoothstep(0.,1.6,vP.y-4.),side);
 if(m<.5){a*=1.-.22*bx(fract(q.x/2.4)*2.4-1.2,.014,px)*step(2.5,h.x);a*=.93+.12*n1;gl=.06;}
 else if(m<1.5){/* ribs: light on one flank, shade on the other */float ph=q.x/.32*6.2832,k=smoothstep(.55,.1,px/.32);n=normalize(n+(normalize(vec3(-n.z,.001,n.x))*(1.-abs(n.y))+vec3(1.,0.,0.)*step(.7,abs(n.y)))*clamp(cos(ph)*1.8,-1.,1.)*.42*k);a*=.93+.1*clamp(sin(ph)*2.,-1.,1.)*k;a*=.86+.26*n1;a*=1.-.25*bx(fract(q.y/3.)*3.-1.5,.02,px);}
 else if(m<2.5){a*=.74+.44*n1;a*=1.-.2*max(bx(fract(q.x/3.6)*3.6-1.8,.015,px)*step(2.,h.x),bx(fract(q.y/2.4)*2.4-1.2,.015,px)*step(1.3,h.y));a*=1.-.28*side*smoothstep(.5,.85,VN(vec2(q.x*1.3+vP.z*.0,q.y*.09),1.))*smoothstep(-.4,1.,q.y/h.y);}
 else if(m<3.5||m>6.5&&m<7.5){float s=1.5,t=m<3.5?h.y*2./max(1.,floor(h.y*2./2.2+.5)):h.y*2.;float fr=max(bx(fract(q.x/s+.5)*s-s*.5,.045,px),m<3.5?bx(fract((q.y+h.y)/t+.5)*t-t*.5,.05,px):0.);
  if(m>6.5){a*=.84+.24*pul(q.x/.4,.5,px/.4);w=side*bx(q.y-.25*h.y,.32*h.y,px)*pul(q.x/s-.2,.6,px/s)*step(.7,h.x);}else w=(1.-fr)*step(.02,min(e.x,e.y)+.02);
  float id=h1(floor(vec2(q.x/s+.5,q.y/t))+floor(vP.xz*.02));vec3 R=reflect(V,normalize(n+(vec3(id,h1(vec2(id,2.)),h1(vec2(id,5.)))-.5)*.012));float F=.09+.91*pow(1.-max(dot(-V,n),0.),5.);
  vec3 g=mix(vec3(.02,.024,.026)*(uSide+uAmb),skyL(vec3(R.x,max(R.y,.01),R.z)),F*(R.y<0.?.35:1.))+vec3(1.,.86,.66)*uNt*uNt*(.1+.14*id)*(m>6.5?1.:.8);em+=g*w;}
 else if(m<4.5){em+=a*(uNt*uNt*7.+.05)*step(.0,1.);a*=.8;}
 else if(m<5.5){a*=.7+.4*n1;a*=.75+.35*pul(q.y/.12,.6,px/.12);}
 else if(m<6.5){a*=.82+.3*n1;a*=1.-.16*max(bx(fract(q.x/2.)*2.-1.,.02,px),bx(fract(q.y/9.)*9.-4.5,.03,px));gl=.05;}
 else if(m<8.5){vec2 g=(q/h)*.5+.5,c=floor(g*vec2(9.,6.));float t=step(.34,h1(c+floor(vP.xz)));vec3 k=h1(floor(vP.xz*2.)+c.yy)<.6?vec3(.1,.75,.4):vec3(.9,.6,.15);em+=(vec3(.012,.03,.045)+k*.12*t*step(.2,fract(g.y*6.))*step(.12,fract(g.x*9.)))*(.25+uNt*1.1);a=vec3(.02);}
 else if(m<9.5){a*=.72+.4*pul(q.y/.28,.6,px/.28);a*=.9+.18*n1;}
 else if(m<10.5){a=mix(vec3(.55,.4,.03),vec3(.03),pul((q.x+q.y)/1.2,.5,px*1.5/1.2));}
 else if(m<11.5){em+=a*(uNt*uNt*.75+.0);a*=.95+.08*n1;gl=.05;}
 else{/* deck of a car park: bays, arrows' lanes, tyre marks */a*=.66+.4*n1;if(n.y>.5){float v=q.y+h.y,f=min(v,2.*h.y-v);float r=v<5.6?v:abs(v-22.2)<5.6?abs(v-22.2):abs(v-46.)<4.6?abs(v-46.):9.;a=mix(a,vec3(.62),bx(fract(q.x/2.75)*2.75-1.37,.05,px)*step(r,5.6)*.8);a*=1.-.25*step(5.6,r)*smoothstep(.4,.8,FB(vP.xz*vec2(1.),.2));a*=1.-.25*smoothstep(.6,.85,FB(vP.xz+7.,.7));}}
 float bk=burnt(vP);a*=1.-.94*bk;if(uWet>0.)a*=1.-.35*uWet*max(n.y,0.);float sv=sunVis(vP,n);vec3 c=litv(a,vP,n,mix(1.,ao,.7),sv);
 if(w<.5&&m!=2.){vec3 R=reflect(V,n);float F=gl*(.3+3.*pow(1.-max(dot(-V,n),0.),5.));c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z)),clamp(F,0.,.5));c+=uSunC*sv*gl*1.6*pow(max(dot(R,uSun),0.),60.);}
 c=mix(c,vec3(0.),w)+em*(1.-.95*bk);
 /* the floodlights of the aprons fall on everything that stands there */
 if(uNt>.2&&m!=4.){float r=glowA(vP);c+=a*vec3(1.,.9,.74)*uNt*uNt*r*(.07+.11*max(n.y,0.)+.08*side)*exp(-max(vP.y-22.,0.)/9.)*(1.-w);}
 gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;
    return G.mat(vs, fs, {
      vc: !!model,
      side: model ? THREE.DoubleSide : THREE.FrontSide,
      u: { uPix: City.pix, uAo: UAO, uFz: UAZ },
    });
  };
  let deckM = null;
  const deckMat = () =>
    (deckM ??= G.mat(
      City.shaders.VCOM +
        `attribute vec4 aR;varying vec4 vRd;varying float vS2;attribute float aS;void main(){vP=position;vN=normal;vRd=aR;vS2=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      '#define WAY\n' +
        City.shaders.VCOM +
        Surfaces.glsl +
        City.shaders.GCAR +
        `varying vec4 vRd;varying float vS2;
float sq(float x){return x*x;}
void main(){vec3 n=normalize(vN),a=vec3(.4,.392,.37),em=vec3(0.);float s=vS2,t=vRd.x,W=vRd.y,px=max(length(fwidth(vP.xz))*.7,1e-3);gL=log2(px);
 /* driven one way round, the halls always on the right: v from the inner parapet, five lanes, then the pavement */
 if(n.y>.6){a=vec3(.07,.071,.074)*(.75+.5*FB(vP.xz,.3));float v=W+t,mk=0.;for(int k=uZ;k<5;k++)mk=max(mk,bx(v-1.-3.6*float(k),.075,px)*(k==0?1.:bx(fract(s/12.)*12.-2.,2.,px)));a=mix(a,vec3(.66),mk*.9);
  float side=clamp((v-19.2)/px+.5,0.,1.);vec3 pv=vec3(.37,.36,.335)*(.82+.32*FB(vP.xz,.7));pv*=1.-.25*max(bx(fract(s/1.5)*1.5-.75,.02,px),bx(fract(v/1.5)*1.5-.75,.02,px));pv=mix(pv,vec3(.52,.4,.04),bx(v-19.55,.3,px)*.8);a=mix(a,pv,side);
  vec2 dir=normalize(vRd.zw);if(px<9.&&v>1.&&v<19.){float li=floor((v-1.)/3.6);lane(s,fract((v-1.)/3.6)*3.6-1.8,li+7.,li>3.5?.8:.34,li>3.5?.0:7.,px,dir,a,em);}
  em+=a*vec3(1.,.84,.62)*uNt*uNt*(.16+.5*exp(-sq(fract(s/24.)*24.-12.)/50.)*smoothstep(6.,22.,v));
 }else{a*=.8+.35*FB(vec2(s,vP.y*2.),.4);a*=1.-.3*bx(fract(s/12.)*12.-6.,.03,px);if(n.y<-.6)em+=vec3(1.,.86,.62)*uNt*uNt*(.05+1.4*bx(abs(t)-6.,.14,px)*bx(fract(s/6.)*6.-3.,1.1,px));}
 a*=1.-.94*burnt(vP);if(uWet>0.)a*=1.-.4*uWet*max(n.y,0.);
 gl_FragColor=vec4(aerial(lit(a,vP,n,mix(1.,skyAO(vP,n),.6))+em,uCam,vP),1.);}`,
      { side: THREE.DoubleSide },
    ));
  /* ================= everything on wheels: small models of boxes that taper and lean, one mesh for each kind ================= */
  /* x ahead, y up, z to the right; wheels stand on y = 0 */
  const model = (f, far) => {
    const P = [],
      N = [],
      C = [],
      M = [],
      U = [],
      I = [],
      face = (v, c, m) => {
        const o2 = P.length / 3,
          a = V3(...v[1]).sub(V3(...v[0])),
          b = V3(...v[3]).sub(V3(...v[0])),
          n = a.clone().cross(b).normalize(),
          /* u level, v up the face */ u = Math.abs(n.y) > 0.75 ? V3(1, 0, 0) : V3(-n.z, 0, n.x).normalize(),
          w = n.clone().cross(u).normalize(),
          mid = v.reduce((s, p) => s.add(V3(...p)), V3()).multiplyScalar(1 / v.length),
          q = v.map((p) => [
            V3(...p)
              .sub(mid)
              .dot(u),
            V3(...p)
              .sub(mid)
              .dot(w),
          ]),
          hu = Math.max(...q.map((p) => Math.abs(p[0]))),
          hv = Math.max(...q.map((p) => Math.abs(p[1])));
        if (w.y < 0) for (const p of q) p[1] = -p[1];
        v.forEach((p, i) => {
          P.push(...p);
          N.push(n.x, n.y, n.z);
          C.push(c.r, c.g, c.b);
          M.push(m);
          U.push(q[i][0], q[i][1], hu, hv);
        });
        for (let i = 2; i < v.length; i++) I.push(o2, o2 + i - 1, o2 + i);
      };
    /* tx, tz: size of the top against the foot; rk: how far the top leans back */
    const b = (x, y, z, l, h, w, c, m = 0, { tx = 1, tz = 1, rk = 0, side = m, ends = m } = {}) => {
      if (far && l * h < 0.5 && w * h < 0.5 && l * w < 0.9) return;
      c = COL(c);
      const v = (i, j, k) => [
        x + ((i * l) / 2) * (j ? tx : 1) - (j ? rk : 0),
        y + j * h,
        z + ((k * w) / 2) * (j ? tz : 1),
      ];
      face([v(-1, 0, 1), v(1, 0, 1), v(1, 1, 1), v(-1, 1, 1)], c, side);
      face([v(1, 0, -1), v(-1, 0, -1), v(-1, 1, -1), v(1, 1, -1)], c, side);
      face([v(1, 0, 1), v(1, 0, -1), v(1, 1, -1), v(1, 1, 1)], c, ends);
      face([v(-1, 0, -1), v(-1, 0, 1), v(-1, 1, 1), v(-1, 1, -1)], c, ends);
      face([v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], c, m);
    };
    /* a drum lying across, or along when way is x */
    const d = (x, y, z, r, w, c, m = 5, n = 12, way = 'z') => {
      if (far) n = Math.min(n, 8);
      c = COL(c);
      const p = (i, s) => {
        const t = (i * TAU) / n;
        return way === 'z'
          ? [x + Math.cos(t) * r, y + Math.sin(t) * r, z + (s * w) / 2]
          : [x + (s * w) / 2, y + Math.sin(t) * r, z + Math.cos(t) * r];
      };
      const A = [],
        B = [];
      for (let i = 0; i < n; i++) {
        face(
          way === 'z' ? [p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1)] : [p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)],
          c,
          m,
        );
        A.push(p(i, 1));
        B.unshift(p(i, -1));
      }
      face(A, c, m);
      face(B, c, m);
    };
    const wh = (x, z, r = 0.45, w = 0.32) => {
      if (far) return;
      d(x, r, z, r, w, '#15171a', 5, r < 0.35 ? 8 : 11);
      if (r > 0.31) d(x, r, z + Math.sign(z) * (w / 2 + 0.005), r * 0.55, 0.03, '#8d9498', 0, 6);
    };
    /* a driver's cab: panes all round between body and roof */
    const cab = (x, y, l, h, w, c, m = 50) => {
      b(x, y, 0, l, h * 0.46, w, c, m);
      b(x, y + h * 0.46, 0, l * 0.97, h * 0.42, w * 0.96, '#1a2228', 3, { tx: 0.84, tz: 0.9, rk: -l * 0.02 });
      b(x, y + h * 0.88, 0, l * 0.84, h * 0.12, w * 0.88, c, m);
    };
    f({ b, d, wh, cab, face });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 1));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4));
    g.setIndex(I);
    return g;
  };
  const W1 = '#ffffff',
    KIND = {
      /* tractor that pushes aircraft: long, low, a cab at the front */
      tug: [
        9,
        3.6,
        1.7,
        ({ b, wh, cab }) => {
          b(0, 0.45, 0, 8.6, 0.85, 3.3, W1, 50, { tx: 0.96, tz: 0.95 });
          b(-1.4, 1.3, 0, 4.6, 0.35, 3, '#c7ccce', 0);
          cab(3, 1.1, 1.9, 1.35, 2.7, W1);
          for (const x of [-2.9, 2.6]) for (const z of [-1.35, 1.35]) wh(x, z, 0.62, 0.5);
          b(-4.4, 0.35, 0, 0.5, 0.6, 2.2, '#2a2f33', 5);
          b(3, 2.46, 0, 0.3, 0.16, 0.9, '#ff9a1e', 4);
          for (const z of [-1.4, 1.4]) b(4.31, 0.75, z, 0.04, 0.2, 0.4, '#fff4da', 4);
          for (const z of [-1.67, 1.67]) b(0, 0.6, z, 7.8, 0.22, 0.02, '#d9a52a', 10);
        },
      ],
      /* baggage tractor with three carts */
      bags: [
        15,
        1.7,
        1.9,
        ({ b, wh }) => {
          b(5.6, 0.4, 0, 3, 0.7, 1.5, W1, 50, { tx: 0.96 });
          b(5.1, 1.1, 0, 1.2, 0.85, 1.35, '#1a2228', 3, { tx: 0.8 });
          b(5.1, 1.95, 0, 1.3, 0.08, 1.45, W1, 50);
          for (const x of [4.7, 6.6]) for (const z of [-0.65, 0.65]) wh(x, z, 0.36, 0.26);
          b(5.1, 2.03, 0, 0.2, 0.14, 0.2, '#ff9a1e', 4);
          for (let k = 0; k < 3; k++) {
            const x = 2.2 - k * 3.7;
            b(x, 0.45, 0, 3, 0.16, 1.55, '#5c666c', 0);
            for (const u of [-1.4, 1.4])
              for (const z of [-0.72, 0.72]) b(x + u, 0.6, z, 0.06, 1.25, 0.06, '#8d9498', 0);
            b(x, 1.85, 0, 3.1, 0.08, 1.65, '#c9d0d3', 0);
            for (const u of [-1.05, 1.05]) for (const z of [-0.6, 0.6]) wh(x + u, z, 0.24, 0.16);
            const cs = ['#29343d', '#5a2a2a', '#2b4a63', '#6d6552', '#1c1f22', '#7a5a34'];
            for (let i = 0; i < 7; i++)
              b(
                x - 1.05 + (i % 4) * 0.7,
                0.61 + (i > 3 ? 0.5 : 0),
                (i % 2 ? 0.3 : -0.32) * (i > 3 ? 0.6 : 1),
                0.62,
                0.48,
                0.66,
                cs[(i * 5 + k * 2) % 6],
                0,
              );
            b(x + 1.85, 0.5, 0, 0.8, 0.06, 0.08, '#2a2f33', 0);
          }
        },
      ],
      /* belt loader reaching up to the hold */
      belt: [
        8,
        2.2,
        3.4,
        ({ b, wh, face, cab }) => {
          b(-0.4, 0.45, 0, 6.4, 0.5, 1.9, W1, 50, { tx: 0.97 });
          cab(-2.4, 0.9, 1.4, 1.35, 0.9, W1);
          for (const x of [-2.6, 1.9]) for (const z of [-0.85, 0.85]) wh(x, z, 0.42, 0.3);
          const c = COL('#1c1f22'),
            e = COL('#d9a52a'),
            p = (x, z, dy = 0) => [x, 0.95 + (x + 4) * 0.27 + dy, z];
          face([p(-4, 1.05), p(4.4, 1.05), p(4.4, 0.35), p(-4, 0.35)], c, 5);
          face([p(-4, 0.35), p(4.4, 0.35), p(4.4, -0.0), p(-4, 0)], c, 5);
          for (const z of [1.08, 0]) face([p(-4, z, -0.25), p(4.4, z, -0.25), p(4.4, z, 0.12), p(-4, z, 0.12)], e, 0);
          face([p(4.4, 1.05, -0.25), p(4.4, 0, -0.25), p(4.4, 0, 0.1), p(4.4, 1.05, 0.1)], c, 5);
          for (const x of [-1, 1.6]) b(x, 0.9, 0.5, 0.18, 0.75 + (x + 1) * 0.3, 0.6, '#8d9498', 0);
        },
      ],
      /* tanker */
      fuel: [
        11.5,
        2.6,
        3.4,
        ({ b, d, wh, cab }) => {
          cab(4.7, 0.75, 2, 2.2, 2.45, W1);
          b(-0.6, 0.65, 0, 9.6, 0.35, 1.1, '#2a2f33', 0);
          d(-1.2, 2.05, 0, 1.18, 7.6, '#e6e9ea', 0, 16, 'x');
          b(-1.2, 1.6, 0, 7.2, 0.42, 2.41, W1, 50);
          b(-1.2, 3.16, 0, 6.6, 0.12, 0.7, '#9aa1a4', 5);
          for (const x of [4.6, -2.6, -3.9]) for (const z of [-1.05, 1.05]) wh(x, z, 0.5, 0.36);
          b(1.2, 0.8, 1.1, 1.6, 0.8, 0.3, '#c0392b', 0);
          b(4.4, 2.95, 0, 0.3, 0.16, 1, '#ff9a1e', 4);
        },
      ],
      /* catering: the body lifted up to the door on crossed legs */
      cater: [
        8.6,
        2.5,
        5.4,
        ({ b, wh, cab, face }) => {
          cab(3.3, 0.7, 1.9, 2, 2.3, W1);
          b(-0.4, 0.62, 0, 7.4, 0.3, 1.2, '#2a2f33', 0);
          b(-0.9, 2.85, 0, 6, 2.35, 2.45, '#eceeed', 1);
          b(-0.9, 3.2, 0, 5.4, 1, 2.47, W1, 50);
          b(2.6, 2.85, 0, 1, 0.1, 2.2, '#8d9498', 5);
          const c = COL('#70797d');
          for (const z of [-0.8, 0.8])
            for (const s of [-1, 1])
              face(
                [
                  [-3 * s - 0.9, 0.95, z],
                  [-3 * s - 0.65, 0.95, z],
                  [3 * s - 0.65, 2.85, z],
                  [3 * s - 0.9, 2.85, z],
                ],
                c,
                0,
              );
          for (const x of [3.2, -2.6]) for (const z of [-1, 1]) wh(x, z, 0.48, 0.36);
        },
      ],
      /* loader for containers: two platforms, one up at the hold */
      load: [
        9.4,
        3.9,
        3.3,
        ({ b, wh, face }) => {
          b(0, 0.4, 0, 8.8, 0.4, 3.2, W1, 50);
          b(-1.6, 0.8, 0, 5.4, 0.25, 3, '#5c666c', 5);
          b(3, 2.7, 0, 3, 0.3, 3.5, W1, 50);
          const c = COL('#8d9498');
          for (const z of [-1.4, 1.4])
            for (const s of [-1, 1])
              face(
                [
                  [3 - 1.3 * s, 0.8, z],
                  [3.2 - 1.3 * s, 0.8, z],
                  [3.2 + 1.3 * s, 2.7, z],
                  [3 + 1.3 * s, 2.7, z],
                ],
                c,
                0,
              );
          b(4.2, 3, -1.55, 0.7, 1.3, 0.5, '#1a2228', 3);
          for (const z of [-1.7, 1.7]) for (let i = 0; i < 4; i++) b(1.7 + i * 0.85, 3, z, 0.05, 1, 0.05, '#d9a52a', 0);
          b(-1.9, 1.05, 0, 3, 1.62, 2.3, '#cfd5d7', 1);
          for (const x of [-3.4, 3.2]) for (const z of [-1.4, 1.4]) wh(x, z, 0.4, 0.4);
        },
      ],
      /* ground power, air starter: a box on wheels */
      gpu: [
        3.8,
        1.8,
        1.8,
        ({ b, wh }) => {
          b(0, 0.5, 0, 3.2, 1.25, 1.6, W1, 50, { tx: 0.97 });
          b(0.2, 0.75, 0, 1.6, 0.7, 1.63, '#2a2f33', 5);
          for (const x of [-1, 1]) for (const z of [-0.72, 0.72]) wh(x, z, 0.3, 0.2);
          b(2, 0.5, 0, 1, 0.07, 0.1, '#2a2f33', 0);
        },
      ],
      /* container on a dolly */
      dolly: [
        3.9,
        2.4,
        2.1,
        ({ b, wh }) => {
          b(0, 0.4, 0, 3.4, 0.16, 2.4, '#5c666c', 0);
          b(0, 0.56, 0, 3.05, 1.55, 2.25, W1, 51);
          for (const x of [-1.2, 1.2]) for (const z of [-0.95, 0.95]) wh(x, z, 0.24, 0.18);
          b(2, 0.45, 0, 0.7, 0.06, 0.08, '#2a2f33', 0);
        },
      ],
      /* apron bus */
      bus: [
        13.4,
        3,
        3.1,
        ({ b, wh }) => {
          b(0, 0.32, 0, 13.2, 0.85, 2.95, W1, 50, { tx: 0.99 });
          b(0, 1.17, 0, 13.05, 1.35, 2.9, '#1a2228', 3, { tx: 0.985, tz: 0.97 });
          b(0, 2.52, 0, 12.85, 0.45, 2.82, W1, 50, { tx: 0.985, tz: 0.94 });
          b(-1, 2.95, 0, 5, 0.22, 1.8, '#dfe3e3', 5);
          for (const x of [-4, 4.2]) for (const z of [-1.3, 1.3]) wh(x, z, 0.5, 0.36);
          for (const z of [-1.1, 1.1]) b(6.6, 0.6, z, 0.04, 0.2, 0.42, '#fff4da', 4);
        },
      ],
      /* follow-me car */
      follow: [
        5.2,
        2,
        2.2,
        ({ b, wh }) => {
          b(0, 0.45, 0, 5, 0.55, 1.9, '#e6b11e', 10, { tx: 0.98 });
          b(0.4, 1, 0, 2.2, 0.6, 1.8, '#1a2228', 3, { tx: 0.72, tz: 0.86 });
          b(0.4, 1.6, 0, 1.5, 0.07, 1.5, '#e6b11e', 0);
          b(-1.5, 1, 0, 1.8, 0.3, 1.8, '#e6b11e', 0);
          b(-1.3, 1.65, 0, 0.12, 0.55, 1.7, '#ffcf3a', 4);
          b(0.4, 1.67, 0, 0.3, 0.15, 1.1, '#ff9a1e', 4);
          for (const x of [-1.5, 1.6]) for (const z of [-0.85, 0.85]) wh(x, z, 0.38, 0.26);
        },
      ],
      /* van of the ground services */
      van: [
        5.4,
        2,
        2.3,
        ({ b, wh }) => {
          b(-0.3, 0.42, 0, 4.7, 0.75, 1.95, W1, 50);
          b(-0.75, 1.17, 0, 3.8, 1.05, 1.9, W1, 50, { tx: 0.95, tz: 0.9, rk: 0.05 });
          b(1.55, 1.17, 0, 1.1, 0.75, 1.85, '#1a2228', 3, { tx: 0.45, tz: 0.88, rk: 0.35 });
          b(2.25, 0.42, 0, 0.8, 0.62, 1.9, W1, 50, { tx: 0.8, rk: 0.1 });
          b(-0.4, 1.4, 0, 2.2, 0.5, 1.93, '#1a2228', 3, { tz: 0.95 });
          b(0.6, 2.22, 0, 0.25, 0.15, 0.8, '#ff9a1e', 4);
          for (const x of [-1.6, 1.7]) for (const z of [-0.88, 0.88]) wh(x, z, 0.36, 0.24);
          for (const z of [-0.75, 0.75]) b(2.66, 0.65, z, 0.03, 0.16, 0.34, '#fff4da', 4);
        },
      ],
      /* passenger car, for the lots, the car parks and the roads */
      car: [
        4.6,
        1.82,
        1.46,
        ({ b, wh }) => {
          b(0, 0.32, 0, 4.5, 0.5, 1.78, W1, 50, { tx: 0.97, tz: 0.97 });
          b(-0.15, 0.82, 0, 2.7, 0.56, 1.68, '#1a2228', 3, { tx: 0.62, tz: 0.82, rk: 0.12 });
          b(-0.27, 1.38, 0, 1.68, 0.05, 1.38, W1, 50);
          for (const x of [-1.38, 1.4]) for (const z of [-0.78, 0.78]) wh(x, z, 0.33, 0.22);
          for (const z of [-0.62, 0.62]) {
            b(2.24, 0.56, z, 0.04, 0.13, 0.34, '#fff4da', 4);
            b(-2.24, 0.6, z, 0.04, 0.12, 0.32, '#d01a10', 4);
          }
        },
      ],
      /* engine of the airfield's fire brigade */
      fire: [
        11.6,
        3,
        3.7,
        ({ b, wh, cab }) => {
          cab(4.2, 0.95, 2.6, 2.35, 2.95, '#c8d420', 0);
          b(-1.4, 0.95, 0, 8, 2.3, 2.95, '#c8d420', 0, { tx: 0.98, tz: 0.96 });
          b(-1.4, 1.5, 0, 7.4, 0.35, 2.98, '#e9ecec', 0);
          b(3.2, 3.32, 0, 1.6, 0.3, 0.5, '#2a2f33', 0);
          b(4.1, 3.3, 0, 0.35, 0.2, 2.2, '#2a6cff', 4);
          for (const x of [3.9, 0.4, -2.2, -4]) for (const z of [-1.25, 1.25]) wh(x, z, 0.66, 0.46);
        },
      ],
      cone: [
        0.5,
        0.5,
        0.75,
        ({ b }) => {
          b(0, 0, 0, 0.42, 0.05, 0.42, '#1c1f22', 0);
          b(0, 0.05, 0, 0.3, 0.68, 0.3, '#ef5a1c', 0, { tx: 0.16, tz: 0.16 });
        },
      ],
    };
  const LIVERY = ['#e8eaea', '#f0c02a', '#e8eaea', '#d8dcdc', '#e2622a', '#e8eaea', '#2f6fa8'],
    PAINT = [
      '#d9dcdc',
      '#1b1d20',
      '#8a9094',
      '#c4c9cb',
      '#7d1c1c',
      '#1e3a63',
      '#e9e9e4',
      '#33383c',
      '#5c6166',
      '#9a2a1f',
      '#26463a',
      '#b9b2a2',
    ];
  /* ================= the other aircraft ================= */
  /* Models, liveries, lamps, shadows and how they break are those of fleet.js. Here: which type stands where. */
  /* metres that matter on the ground: nose: from the origin ahead to the nose wheel, wb: from there to the main wheels, up: height of the
     origin over the ground, k: size against a wide body */
  Ax.jet = (T) =>
    (T.gd ??= {
      nose: -T.gear[0].z,
      wb: T.gear.slice(1).reduce((a, g) => a + g.z, 0) / (T.gear.length - 1) - T.gear[0].z,
      up: -T.gy,
      k: T.span / 65,
    });
  const GEO = {},
    geoOf = (k) => (GEO[k] ??= [model(KIND[k][3]), model(KIND[k][3], 1)]);
  /* the type for a stand: chosen by where it is, the same every time */
  const typeOf = (s) => {
    const [wide, narrow, jumbo, biz, prop, , quad, tri] = Ft.T,
      h = hashI(s.a | 0, s.b | 0, 9);
    if (s.kind) return { wide, narrow, jumbo, biz, prop }[s.kind];
    return s.w ? (s.cargo ? (h < 0.4 ? jumbo : h < 0.75 ? tri : wide) : h < 0.18 ? jumbo : h < 0.38 ? quad : h < 0.56 ? tri : wide) : s.pier ? narrow : h < 0.5 ? biz : prop;
  };
  const jM = new THREE.Matrix4(),
    jQ = new THREE.Quaternion(),
    jE = new THREE.Euler(0, 0, 0, 'YXZ'),
    jP = V3(),
    jS = V3(),
    jC = new THREE.Color(),
    jUp = V3(0, 1, 0);
  /* people of the ground crew: vests, ear defenders, some with wands. Small figures whose arms the card moves */
  const UNEAR = { value: 0 };
  let crewG = null,
    crewM = null;
  const crewGeo = () => {
    if (crewG) return crewG;
    const g = model(({ b, d }) => {
      const vest = '#ff6a14',
        nav = '#222a3a',
        skin = '#b98a68';
      for (const z of [-1, 1]) {
        b(0, 0.02, z * 0.1, 0.27, 0.09, 0.1, '#191b1e', 0);
        b(-0.02, 0.09, z * 0.1, 0.15, 0.44, 0.15, nav, 0, { tx: 1.1, tz: 1.1 });
        b(-0.02, 0.52, z * 0.095, 0.17, 0.42, 0.17, nav, 0, { tx: 1.12, tz: 1.05 });
      }
      b(0, 0.92, 0, 0.21, 0.3, 0.33, vest, 0, { tx: 1.08, tz: 1.12 });
      b(0, 1.22, 0, 0.23, 0.26, 0.38, vest, 0, { tx: 0.86, tz: 1.02 });
      b(0, 1.06, 0, 0.245, 0.055, 0.375, '#f2f4e2', 4);
      b(0, 1.3, 0, 0.245, 0.05, 0.4, '#f2f4e2', 4);
      d(0.01, 1.57, 0, 0.055, 0.12, skin, 0, 8);
      b(0.01, 1.55, 0, 0.17, 0.2, 0.15, skin, 0, { tx: 0.9, tz: 0.95 });
      b(-0.005, 1.69, 0, 0.22, 0.1, 0.185, '#e8e9e6', 0, { tx: 0.7, tz: 0.7 });
      b(0, 1.6, 0, 0.09, 0.1, 0.215, '#c22318', 0);
      /* arms: |z| over 0.2 marks them for the shader */
      for (const z of [-1, 1]) {
        b(0, 0.78, z * 0.265, 0.1, 0.68, 0.1, vest, 0, { tx: 1.15 });
        b(0, 0.7, z * 0.265, 0.09, 0.09, 0.08, skin, 0);
        b(0.02, 0.36, z * 0.265, 0.045, 0.36, 0.045, '#ff4a16', 8 - 4);
      }
    });
    return (crewG = g);
  };
  const crewMat = () => {
    const V = City.shaders.VCOM;
    return (crewM ??= G.mat(
      V +
        `attribute float aM;varying vec3 vC;flat varying float vM;uniform float uNear;
void main(){vC=color;vM=aM;vec3 q=position,n=normal;float w=instanceColor.x*4.,r=instanceColor.y*6.283,arm=step(.2,abs(q.z)),z=sign(q.z);
 /* 0 stands, 1 bends to his work, 2 waves the wands, 3 walks */
 float up=w>1.5&&w<2.5?2.25+.55*sin(uT*3.1+r):w>.5&&w<1.5?.75+.35*sin(uT*1.7+r*3.+z):w>2.5?.45*sin(uT*5.2+r)*z:.06*sin(uT*.9+r);
 float out_=w>1.5&&w<2.5?.35+.3*sin(uT*3.1+r):.07;vec2 cs=vec2(cos(up),sin(up));
 if(arm>.5){if(q.y<.72&&w<1.5||q.y<.72&&w>2.5){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 s=vec3(0.,1.44,z*.265);q-=s;q=vec3(q.x*cs.x-q.y*cs.y,q.x*cs.y+q.y*cs.x,q.z);float o=out_*z;q=vec3(q.x,q.y*cos(o)-0.*q.z,q.z-q.y*sin(o));q+=s;}
 else if(q.y<.94&&w>2.5){float a=.5*sin(uT*5.2+r)*sign(q.z);float h=.94-q.y;q.x+=h*sin(a);}
 if(w>.5&&w<1.5){float a=.22+.18*sin(uT*.8+r*2.);float h=max(q.y-.95,0.);q.x+=h*sin(a);q.y-=h*(1.-cos(a));}
 if(vM>3.5&&vM<4.5&&arm>.5&&w<1.5)gl_Position=vec4(2.);
 vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;float D=distance(p.xyz,uCam);if(D>900.||D<uNear)gl_Position=vec4(2.,2.,2.,1.);}`,
      V +
        `varying vec3 vC;flat varying float vM;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;vec3 a=vC;float sv=sunVis(vP,vec3(0.));vec3 c=litv(a,vP,n,.8,sv);c+=a*vec3(1.,.9,.74)*uNt*uNt*(.09+.1*max(n.y,0.));if(vM>3.5)c+=vC*uNt*uNt*(vC.g<.5?3.:.25);gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`,
      { side: THREE.DoubleSide, vc: !0, u: { uNear: UNEAR } },
    ));
  };
  /* the aerial of the radar: a curved lattice on a turning head, with the bar of the second radar on top */
  let dishG = null;
  const dishGeo = () => {
    if (dishG) return dishG;
    const g = model(({ b, face }) => {
      const c = COL('#e2571e'),
        w = COL('#d9dddd');
      b(0, 0, 0, 1.2, 1.1, 1.2, '#cfd4d5', 0);
      for (let i = -6; i < 6; i++) {
        const f = (z) => 1.1 - z * z * 0.05;
        for (let j = 0; j < 4; j++) {
          const y0 = 1 + j * 0.85,
            y1 = y0 + 0.7,
            q = (y) => (y - 2.7) * (y - 2.7) * -0.06;
          face(
            [
              [f(i) + q(y0), y0, i],
              [f(i + 0.9) + q(y0), y0, i + 0.9],
              [f(i + 0.9) + q(y1), y1, i + 0.9],
              [f(i) + q(y1), y1, i],
            ],
            j % 2 ? w : c,
            5,
          );
        }
      }
      b(0.9, 4.6, 0, 0.35, 0.5, 9, '#e6e9ea', 0);
      b(3, 1.2, 0, 2.6, 0.16, 0.2, '#cfd4d5', 0);
      b(4.2, 1, 0, 0.5, 0.7, 1, '#cfd4d5', 0);
    });
    return (dishG = g);
  };
  let dyed = 0;
  const dye = (F) => {
    if (!dyed) {
      dyed = 1;
      const L = F.L.slice();
      L[0] = ['#f0560e', '#f0560e', '#c8d61e'].map((c) => COL(c));
      L[1] = ['#1d2433', '#2a2e36'].map((c) => COL(c));
      Fk.CH[15] = { ...F, L };
      Fk.M[15] = Fk.M[12];
      const who = Fk.who;
      Fk.who = (sd) => (sd >= 6 ? 15 : who(sd));
      UNEAR.value = 120;
    }
  };
  /* ================= the terminals, made of pieces (break.js): one bay is a kit that every airport may use ================= */
  /* Local metres: x along the building, y up from the apron, z across it (-z the front). k: kind of break.js, 'glass' is clear */
  const rgbs = new Map(),
    rgb = (c) => {
      let v = rgbs.get(c);
      if (!v) {
        const q = COL(c);
        rgbs.set(c, (v = [q.r, q.g, q.b]));
      }
      return v;
    };
  const bench = () => {
    const L = [];
    /* boxes put into the same list become one piece */
    const face = (m, a, b, c, d, n, q) => {
      for (const v of [a, b, c, a, c, d]) {
        m.p.push(v[0], v[1], v[2]);
        m.n.push(n[0], n[1], n[2]);
        m.c.push(q[0], q[1], q[2]);
      }
    };
    const obox = (m, o, x, y, z, q) => {
      const P = (i, j, k) => [
          o[0] + x[0] * i + y[0] * j + z[0] * k,
          o[1] + x[1] * i + y[1] * j + z[1] * k,
          o[2] + x[2] * i + y[2] * j + z[2] * k,
        ],
        u = (v, s) => {
          const l = Math.hypot(...v) || 1;
          return [(v[0] / l) * s, (v[1] / l) * s, (v[2] / l) * s];
        };
      /* x, y, z are half axes of a right-handed box */
      face(m, P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), u(x, 1), q);
      face(m, P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), u(x, -1), q);
      face(m, P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), u(y, 1), q);
      face(m, P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), u(y, -1), q);
      face(m, P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), u(z, 1), q);
      face(m, P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), u(z, -1), q);
    };
    let cur = null;
    const one = (k, f, fix) => {
      const m = (cur = { p: [], n: [], c: [], kind: k, fix: fix ? 1 : 0 });
      f();
      cur = null;
      if (m.p.length) L.push(m);
      return m;
    };
    const B = {
      L,
      one,
      /* x, y, z: middle of its foot; w along x, h up, d along z */
      box(k, x, y, z, w, h, d, c, fix) {
        const q = rgb(c),
          f = () => obox(cur, [x, y + h / 2, z], [w / 2, 0, 0], [0, h / 2, 0], [0, 0, d / 2], q);
        cur ? f() : one(k, f, fix);
      },
      bar(k, a, b, w, t, c) {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = Math.hypot(...d) || 1,
          u = d.map((v) => v / l),
          e = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0],
          r0 = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]],
          rl = Math.hypot(...r0),
          r = r0.map((v) => v / rl),
          s = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]],
          q = rgb(c),
          f = () =>
            obox(
              cur,
              [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
              r.map((v) => (v * w) / 2),
              s.map((v) => (v * t) / 2),
              u.map((v) => (-v * l) / 2),
              q,
            );
        cur ? f() : one(k, f);
      },
    };
    return B;
  };
  /* a crash-test dummy: round yellow limbs, dark joints, the quartered marks on its head. st 0 stands, 1 sits. Seven pieces: he comes
     apart at the joints */
  const doll = (B, x, y, z, t, st, i = 0) => {
    const c = Math.cos(t),
      s = Math.sin(t),
      yel = rgb(['#e0a315', '#e6b32c', '#d69c1a'][i % 3]),
      blk = rgb('#17181a'),
      at = (p) => [x + c * p[0] - s * p[2], y + p[1], z + s * p[0] + c * p[2]],
      hip = st ? 0.5 : 0.92;
    /* rings along a limb: [x, y, z, radius]; col: one colour for each stretch between two rings */
    const tube = (m, L, col, n = 6) => {
      const R = L.map((p, k) => {
        const a = L[Math.max(0, k - 1)],
          b = L[Math.min(L.length - 1, k + 1)],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = Math.hypot(...d) || 1,
          u = d.map((v) => v / l),
          e = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1],
          f0 = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]],
          fl = Math.hypot(...f0),
          f = f0.map((v) => v / fl),
          g = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
        return Array.from({ length: n }, (_, j) => {
          const w = ((j + (p[4] ? 0.5 : 0)) * TAU) / n,
            q = f.map((v, h) => v * Math.cos(w) * (p[5] ?? 1) + g[h] * Math.sin(w));
          return [
            at([p[0] + q[0] * p[3], p[1] + q[1] * p[3], p[2] + q[2] * p[3]]),
            [c * q[0] - s * q[2], q[1], s * q[0] + c * q[2]],
          ];
        });
      });
      const tri = (a, b, d, q) => {
        for (const v of [a, b, d]) {
          m.p.push(...v[0]);
          m.n.push(...v[1]);
          m.c.push(...q);
        }
      };
      for (let k = 0; k < L.length - 1; k++)
        for (let j = 0; j < n; j++) {
          const h = (j + 1) % n,
            q = typeof col === 'function' ? col(k, j) : (col[k] ?? col[0]);
          tri(R[k][j], R[k][h], R[k + 1][h], q);
          tri(R[k][j], R[k + 1][h], R[k + 1][j], q);
        }
    };
    const one = (f) => {
      const m = { p: [], n: [], c: [], kind: 'rubber', fix: 0 };
      f(m);
      B.L.push(m);
    };
    one((m) =>
      tube(
        m,
        [
          [0, hip - 0.07, 0, 0.12, 0, 0.8],
          [0, hip + 0.1, 0, 0.165, 0, 0.7],
          [0, hip + 0.18, 0, 0.13, 0, 0.7],
          [0, hip + 0.4, 0, 0.185, 0, 0.68],
          [0, hip + 0.54, 0, 0.16, 0, 0.62],
          [0, hip + 0.6, 0, 0.05],
        ],
        [blk, blk, yel, yel, yel],
        8,
      ),
    );
    /* head: four fields, yellow and black by turns, at the temples */
    one((m) =>
      tube(
        m,
        [
          [0, hip + 0.57, 0, 0.052],
          [0.01, hip + 0.66, 0, 0.054],
          [0.02, hip + 0.7, 0, 0.082],
          [0.025, hip + 0.79, 0, 0.1],
          [0.02, hip + 0.88, 0, 0.083],
          [0.015, hip + 0.925, 0, 0.02],
        ],
        (k, j) => (k < 1 ? blk : (k === 2 || k === 3) && (j + k) % 4 === 1 ? blk : yel),
        8,
      ),
    );
    for (const e of [-1, 1]) {
      one((m) =>
        st
          ? tube(
              m,
              [
                [0, hip + 0.5, e * 0.2, 0.05],
                [0.03, hip + 0.22, e * 0.24, 0.042],
                [0.05, hip + 0.18, e * 0.24, 0.045],
                [0.27, hip + 0.16, e * 0.17, 0.034],
                [0.34, hip + 0.15, e * 0.16, 0.036],
              ],
              [yel, blk, yel, blk],
              6,
            )
          : tube(
              m,
              [
                [0, hip + 0.5, e * 0.2, 0.05],
                [0, hip + 0.24, e * 0.25, 0.042],
                [0.01, hip + 0.19, e * 0.25, 0.045],
                [0.06, hip - 0.03, e * 0.25, 0.033],
                [0.08, hip - 0.12, e * 0.25, 0.036],
              ],
              [yel, blk, yel, blk],
              6,
            ),
      );
      one((m) =>
        st
          ? tube(
              m,
              [
                [0.02, hip, e * 0.1, 0.085],
                [0.38, hip + 0.02, e * 0.11, 0.066],
                [0.46, hip - 0.03, e * 0.11, 0.064],
                [0.47, 0.12, e * 0.11, 0.045],
                [0.48, 0.04, e * 0.11, 0.045],
                [0.64, 0.03, e * 0.12, 0.035],
              ],
              [yel, blk, yel, blk, blk],
              6,
            )
          : tube(
              m,
              [
                [0, hip - 0.02, e * 0.09, 0.09],
                [0, 0.55, e * 0.1, 0.066],
                [0, 0.47, e * 0.1, 0.064],
                [0, 0.12, e * 0.1, 0.044],
                [0.02, 0.04, e * 0.1, 0.045],
                [0.18, 0.03, e * 0.12, 0.034],
              ],
              [yel, blk, yel, blk, blk],
              6,
            ),
      );
    }
  };
  /* four seats on a beam, the row runs along x, looks to s * z */
  const seats = (B, x, y, z, s, col, n = 4) => {
    for (let k = 0; k < n; k += 2)
      B.one('metal', () => {
        const x0 = x + (k - (n - 2) / 2) * 0.62;
        B.box('', x0, y + 0.3, z, 1.24, 0.07, 0.1, '#5b6165');
        B.box('', x0, y, z, 0.07, 0.3, 0.5, '#5b6165');
        for (const e of [-0.31, 0.31]) {
          B.box('', x0 + e, y + 0.37, z + s * 0.05, 0.54, 0.09, 0.52, col);
          B.box('', x0 + e, y + 0.46, z - s * 0.21, 0.54, 0.5, 0.07, col);
        }
        B.box('', x0 + 0.62, y + 0.37, z, 0.05, 0.27, 0.42, '#2c3033');
      });
  };
  const ROOF = {
    /* height of the roof's skin at x (-1..1 along), z (-1..1 across), over its springing */
    flat: () => 0.4,
    vault: (x, z) => 3.6 * (1 - z * z),
    wave: (x, z) => 2.4 + 2.2 * Math.cos(z * 3.4 + 0.5),
    wing: (x, z) => 3.4 - 3.2 * z,
    saw: (x) => (x + 1 - Math.floor(x + 1)) * 2.6,
    fan: (x, z) => 1.2 + 1.7 * z * z,
    /* one long arch from the kerb to the back, lower there */
    arc: (x, z) => 9.3 - 0.85 * z - 8.15 * z * z,
  };
  /* one bay of a hall. o: w length, d depth, H height of the wall, f level of the main floor, roof, wall / frame / tint / seat colours,
     kind 'hall' (check-in), 'pier' (gates on both sides), 'walk' (a narrow bridge of glass) */
  const bayPieces = (o) => {
    const B = bench(),
      { w = 30, d = 48, H = 17, f = 5.6, kind = 'hall' } = o,
      R = RNG(o.seed ?? 5),
      wall = o.wall ?? '#cfd3d2',
      frame = o.frame ?? '#eceeed',
      skin = o.skin ?? '#d9dddd',
      tint = o.tint ?? '#7f959c',
      soffit = o.soffit ?? '#e9e7e1',
      seat = o.seat ?? '#2b3947',
      shape = ROOF[o.roof ?? 'flat'],
      rf = (x, z) => H + shape((2 * x) / w, (2 * z) / d),
      hw = w / 2,
      hd = d / 2,
      nz = Math.max(2, Math.round(d / 6)),
      dz = d / nz,
      nx = Math.round(w / 3),
      dx = w / nx,
      glass = [];
    /* ---- the ground floor: closed, doors for bags and lorries ---- */
    for (const s of [-1, 1])
      for (let i = 0; i < nx; i++) {
        const x = -hw + (i + 0.5) * dx,
          door = s > 0 ? i % 4 === 1 || i % 4 === 2 : i % 5 === 2;
        if (door) {
          B.box('metal', x, 0, s * (hd - 0.55), dx, 3.9, 0.14, s > 0 ? '#8b9599' : '#4b555b');
          B.box('stone', x, 3.9, s * (hd - 0.45), dx, f - 0.5 - 3.9, 0.3, wall);
        } else B.box('stone', x, 0, s * (hd - 0.45), dx, f - 0.5, 0.3, wall, 1);
      }
    /* ---- columns, in lengths ---- */
    const cz = d > 30 ? [-hd + 3.4, -hd / 3, hd / 3, hd - 3.4] : [-hd + 2.6, hd - 2.6];
    for (const x of [-hw / 2, hw / 2])
      for (const z of cz) {
        B.box('stone', x, 0, z, 0.9, f - 0.5, 0.9, '#b5b1a8', 1);
        const t = rf(x, z) - 1.5,
          m = f + (t - f) * 0.5;
        B.box('white', x, f, z, 0.62, m - f, 0.62, frame);
        B.box('white', x, m, z, 0.62, t - m, 0.62, frame);
      }
    /* ---- the floor in plates, what lies on it ---- */
    const fl = kind === 'hall' ? ['#b9b4a8', '#aeaaa0', '#c2bdb1'] : ['#4d5c68', '#46545f', '#55646f'];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < nz; j++)
        B.box(
          'stone',
          -hw + (i + 0.5) * (w / 5),
          f - 0.5,
          -hd + (j + 0.5) * dz,
          w / 5,
          0.5,
          dz,
          fl[(i * 3 + j * 5) % 3],
        );
    /* ---- glass on both sides: panes between posts and rails ---- */
    const rows = Math.max(2, Math.round((H - f - 0.8) / 3.1)),
      rh = (H - f - 0.8) / rows,
      lean = o.lean ?? 0;
    for (const s of [-1, 1]) {
      const zz = (y) => s * (hd - 0.35 + (lean * (y - f)) / (H - f));
      for (let i = 0; i <= nx; i++) {
        const x = -hw + i * dx,
          top = H;
        if (i < nx)
          for (let j = 0; j < rows; j++) {
            const y = f + j * rh,
              m = { p: [], n: [], c: [], kind: 'glass', fix: 0 },
              k = 0.93 + 0.14 * R(),
              q = rgb(tint).map((v) => v * k);
            const a = [x, y, zz(y)],
              b = [x + dx, y, zz(y)],
              c = [x + dx, y + rh, zz(y + rh)],
              e = [x, y + rh, zz(y + rh)],
              g = [0, 0, s],
              g2 = [0, 0, -s];
            for (const [v, n] of [
              ...(s > 0 ? [a, b, c, a, c, e] : [a, c, b, a, e, c]).map((v) => [v, g]),
              ...(s > 0 ? [a, c, b, a, e, c] : [a, b, c, a, c, e]).map((v) => [[v[0], v[1], v[2] - s * 0.05], g2]),
            ]) {
              m.p.push(...v);
              m.n.push(...n);
              m.c.push(...q);
            }
            glass.push(m);
            /* rails, every second bay as one */
            if (i % 2 === 0)
              B.bar('white', [x, y, zz(y) - s * 0.08], [x + 2 * dx, y, zz(y) - s * 0.08], 0.12, 0.1, frame);
          }
        if (i < nx || o.end) {
          B.bar('white', [x, f, zz(f) - s * 0.12], [x, (f + top) / 2, zz((f + top) / 2) - s * 0.12], 0.1, 0.24, frame);
          B.bar(
            'white',
            [x, (f + top) / 2, zz((f + top) / 2) - s * 0.12],
            [x, top - 0.6, zz(top - 0.6) - s * 0.12],
            0.1,
            0.24,
            frame,
          );
        }
      }
      /* the beam over the glass, a sill below it */
      for (let i = 0; i < 5; i++) B.box('metal', -hw + (i + 0.5) * (w / 5), H - 0.8, zz(H), w / 5, 0.8, 0.7, skin);
      for (let i = 0; i < 5; i++)
        B.box('metal', -hw + (i + 0.5) * (w / 5), f - 0.55, s * (hd - 0.1), w / 5, 0.7, 0.5, skin);
    }
    /* where the roof stands high over the wall: a second row of glass between them */
    for (const s of [-1, 1])
      for (let i = 0; i < nx; i++) {
        const x0 = -hw + i * dx,
          x1 = x0 + dx,
          z = s * (hd - 0.35 + lean),
          y0 = rf(x0 + 0.01, z) - 0.24,
          y1 = rf(x1 - 0.01, z) - 0.24;
        if (Math.max(y0, y1) < H + 0.5) continue;
        const m = { p: [], n: [], c: [], kind: 'glass', fix: 0 },
          q = rgb(tint),
          L = [
            [x0, H, z],
            [x1, H, z],
            [x1, Math.max(H + 0.02, y1), z],
            [x0, Math.max(H + 0.02, y0), z],
          ];
        for (const [k, g] of [
          [1, s],
          [0, -s],
        ])
          for (const j of g > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
            m.p.push(L[j][0], L[j][1], L[j][2] - (k ? 0 : s * 0.05));
            m.n.push(0, 0, g);
            m.c.push(...q);
          }
        glass.push(m);
        B.bar('white', [x0, H, z - s * 0.1], [x0, Math.max(H + 0.1, y0), z - s * 0.1], 0.1, 0.16, frame);
      }
    /* ---- the roof: trusses across, purlins along, sheets, windows in it ---- */
    const over = o.over ?? 1.6,
      nr = Math.max(4, Math.round((d + 2 * over) / 5)),
      rz = (j) => -hd - over + ((d + 2 * over) * j) / nr;
    for (const x of o.arch ? [-hw / 2, 0, hw / 2] : [-hw / 2, hw / 2]) {
      for (let j = 0; j < nr; j++) {
        const z0 = clamp(rz(j), -hd, hd),
          z1 = clamp(rz(j + 1), -hd, hd),
          y0 = rf(x, z0) - 0.45,
          y1 = rf(x, z1) - 0.45;
        if (o.arch) {
          /* a deep arch in lengths: web and lower flange */
          B.bar('white', [x, y0 - 0.55, z0], [x, y1 - 0.55, z1], 0.2, 1.4, frame);
          B.bar('white', [x, y0 - 1.28, z0], [x, y1 - 1.28, z1], 0.62, 0.1, frame);
          continue;
        }
        B.bar('white', [x, y0, z0], [x, y1, z1], 0.24, 0.24, frame);
        B.bar('white', [x, y0 - 1.15, z0], [x, y1 - 1.15, z1], 0.2, 0.2, frame);
        B.bar(
          'white',
          j & 1 ? [x, y0, z0] : [x, y0 - 1.15, z0],
          j & 1 ? [x, y1 - 1.15, z1] : [x, y1, z1],
          0.12,
          0.12,
          frame,
        );
      }
      /* struts that open like a branch above every column */
      for (const z of x ? cz : [])
        for (const e of [-1, 1])
          B.bar('white', [x, rf(x, z) - 4.2, z], [x + e * 4.6, rf(x + e * 4.6, z) - 0.4, z], 0.16, 0.16, frame);
    }
    for (let j = 1; j < nr; j++)
      for (let i = 0; i < 2; i++)
        B.bar(
          'white',
          [-hw + i * hw, rf(-hw + i * hw, rz(j)) - 0.26, rz(j)],
          [i * hw, rf(i * hw, rz(j)) - 0.26, rz(j)],
          0.12,
          0.2,
          frame,
        );
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < nr; j++) {
        const x0 = -hw + (i * w) / 5,
          x1 = x0 + w / 5,
          z0 = rz(j),
          z1 = rz(j + 1),
          Y = (x, z) => rf(clamp(x, -hw + 0.001, hw - 0.001), clamp(z, -hd * 1.1, hd * 1.1)),
          up = i === 2 && (o.sky === 2 || j % 2 === 0) && o.sky !== 0,
          m = { p: [], n: [], c: [], kind: up ? 'glass' : 'skin', fix: 0 },
          put = (a, b, c, n, q) => {
            for (const v of [a, b, c]) {
              m.p.push(...v);
              m.n.push(...n);
              m.c.push(...q);
            }
          },
          a = [x0, Y(x0, z0), z0],
          b = [x1, Y(x1 - 0.002, z0), z0],
          c = [x1, Y(x1 - 0.002, z1), z1],
          e = [x0, Y(x0, z1), z1],
          u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]],
          n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]],
          l = Math.hypot(...n),
          N = n.map((q) => q / l),
          N2 = N.map((q) => -q),
          dn = (q) => [q[0], q[1] - 0.22, q[2]],
          c0 = rgb(up ? tint : skin),
          c1 = rgb(up ? tint : soffit);
        put(a, e, c, N, c0);
        put(a, c, b, N, c0);
        put(dn(a), dn(c), dn(e), N2, c1);
        put(dn(a), dn(b), dn(c), N2, c1);
        if (j === 0 || j === nr - 1) {
          const [p, q] = j ? [e, c] : [b, a];
          for (const t of [
            [p, dn(p), dn(q)],
            [p, dn(q), q],
          ])
            put(...t, [0, 0, j ? 1 : -1], c0);
        }
        (up ? glass : B.L).push(m);
        /* light in the ceiling: a long thin tray under every second sheet */
        if (!up && (i === 1 || i === 3) && j > 0 && j < nr - 1)
          B.box(
            'glow',
            (x0 + x1) / 2,
            rf((x0 + x1) / 2, (z0 + z1) / 2) - 0.62,
            (z0 + z1) / 2,
            3.6,
            0.09,
            0.34,
            '#fff2dc',
          );
      }
    if (kind === 'hall') {
      /* ---- check-in: two islands of desks with belts behind them, screens above ---- */
      const L = Math.min(18, d * 0.42);
      for (const ix of [-7.4, 7.4]) {
        for (let k = 0; k < 7; k++) {
          const z = -L / 2 + (k + 0.5) * (L / 7) - 1;
          for (const s of [-1, 1]) {
            B.one('wood', () => {
              B.box('', ix + s * 1.7, f, z, 0.55, 1.05, L / 7 - 0.5, '#d9d4c8');
              B.box('', ix + s * 1.95, f + 1.05, z, 0.75, 0.06, L / 7 - 0.45, '#5a4632');
            });
            B.one('metal', () => {
              B.box('', ix + s * 1.6, f + 1.12, z - 0.3, 0.07, 0.34, 0.5, '#15181a');
              B.box('', ix + s * 1.6, f + 1.05, z - 0.3, 0.2, 0.05, 0.2, '#2c3033');
            });
            B.box('screen', ix + s * 1.72, f + 2.75, z, 0.1, 0.55, L / 7 - 0.7, k % 3 ? '#123d66' : '#0f4a3b');
            if (k % 2 === 0) doll(B, ix + s * 1.05, f, z, s > 0 ? 0 : Math.PI, 0, k);
            if ((k + (s > 0 ? 1 : 0)) % 3 === 0) {
              doll(B, ix + s * (2.8 + R()), f, z, s > 0 ? Math.PI : 0, 0, k + 1);
              B.box(
                'cloth',
                ix + s * 3.3,
                f,
                z + 0.7,
                0.34,
                0.62,
                0.5,
                ['#7d2424', '#26405e', '#3a3d40', '#4d5a3a'][(k * 3 + (s > 0 ? 1 : 0)) % 4],
              );
            }
          }
          B.box('rubber', ix, f, z, 1.1, 0.5, L / 7, '#26292b');
        }
        for (const z of [-L / 2 - 1, L / 2 - 1]) B.box('white', ix, f, z, 0.18, 3.6, 0.18, '#8b9296');
        B.box('metal', ix, f + 3.35, -1, 3.6, 0.25, L + 0.4, frame);
        B.box('screen', ix, f + 3.6, -L / 2 - 1.1, 3.4, 1.1, 0.14, '#d49a12');
      }
      /* ---- the board with the flights, over the way in; shops on a gallery at the back ---- */
      B.box('screen', 0, f + 5, -hd + 9, 7.5, 2.6, 0.24, '#0d2d4a');
      for (const e of [-3.2, 3.2])
        B.bar('cable', [e, f + 7.6, -hd + 9], [e, rf(e, -hd + 9) - 0.5, -hd + 9], 0.06, 0.06, '#5b6165');
      const gy = f + 4.6;
      for (let i = 0; i < 5; i++) {
        const x = -hw + (i + 0.5) * (w / 5);
        B.box('stone', x, gy - 0.4, hd - 5.2, w / 5, 0.4, 8.2, '#b2ada2');
        B.box(
          'metal',
          x,
          f,
          hd - 5.4,
          w / 5 - 0.3,
          3.4,
          0.16,
          ['#7b2f2a', '#2f4b46', '#3a3f5e', '#6d5a2f', '#444a4f'][i],
        );
        B.box(
          'screen',
          x,
          f + 3.4,
          hd - 5.5,
          w / 5 - 0.8,
          0.7,
          0.2,
          ['#e8d9b0', '#cfe6e2', '#dfe2f4', '#f0dfa8', '#e4e8ea'][i],
        );
        glass.push(B.one('glass', () => B.box('', x, gy, hd - 9.2, w / 5 - 0.1, 1.05, 0.06, tint)) && B.L.pop());
        if (i % 2) doll(B, x + 1, gy, hd - 8.2, -P2, 0, i);
      }
      for (const x of [-9, -3, 3, 9]) {
        seats(B, x, f, -hd + 5.2, 1, seat);
        if (R() < 0.7) doll(B, x - 0.9, f, -hd + 5.2, P2, 1, x | 0);
      }
      for (let i = 0; i < 6; i++) {
        const x = (R() - 0.5) * w * 0.8,
          z = -hd + 7 + R() * 4;
        doll(B, x, f, z, R() < 0.5 ? 0 : P2, 0, i);
        B.box('cloth', x + 0.5, f, z, 0.3, 0.6, 0.45, ['#2b2e31', '#6d2a30', '#24485c'][i % 3]);
      }
    } else {
      /* ---- gates: seats in rows on both sides, a desk with a screen, moving walks down the middle ---- */
      for (const s of [-1, 1]) {
        for (let q = 0; q < 3; q++)
          for (let k = 0; k < 4; k++) {
            const x = -hw + 4 + k * ((w - 8) / 3),
              z = s * (hd - 2.6 - q * 2.1);
            if (kind === 'walk' && q) continue;
            if (k === 1 && q === 2) continue;
            seats(B, x, f, z, q & 1 ? s : -s, seat);
            const n = R();
            if (n < 0.75) doll(B, x - 0.93 + 0.62 * ((n * 40) & 3), f, z, (q & 1 ? s : -s) * P2, 1, k + q);
            if (n < 0.3) doll(B, x + 0.31, f, z, (q & 1 ? s : -s) * P2, 1, k);
          }
        B.one('wood', () => {
          B.box('', -hw + 11.4, f, s * (hd - 7.1), 2.6, 1.1, 0.7, '#6b5238');
          B.box('', -hw + 11.4, f + 1.1, s * (hd - 7.1), 2.8, 0.06, 0.9, '#d9d4c8');
        });
        B.box('screen', -hw + 11.4, f + 2.7, s * (hd - 7.5), 3.4, 0.9, 0.14, '#123d66');
        for (const e of [-1.6, 1.6]) B.box('white', -hw + 11.4 + e, f, s * (hd - 7.5), 0.1, 3.6, 0.1, '#8b9296');
        doll(B, -hw + 11.2, f, s * (hd - 7.9), s * P2, 0, 2);
      }
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const x = -hw + 2 + (k + 0.5) * ((w - 4) / 4);
          B.box('dark', x, f, s * 1.5, (w - 4) / 4, 0.12, 1.3, '#2b2e30');
          for (const e of [-0.72, 0.72]) B.box('rubber', x, f, s * 1.5 + e, (w - 4) / 4, 1, 0.09, '#1d2022');
          if (R() < 0.6) doll(B, x, f + 0.12, s * 1.5, s > 0 ? 0 : Math.PI, 0, k);
        }
      B.box('screen', hw - 5, f + 3, 0, 0.16, 0.8, 5.4, '#d49a12');
      for (const e of [-2, 2])
        B.bar('cable', [hw - 5, f + 3.8, e], [hw - 5, rf(hw - 5, e) - 0.4, e], 0.05, 0.05, '#5b6165');
    }
    /* ---- on the roof: air plant in its casings ---- */
    if (o.plant !== 0)
      for (let i = 0; i < 4; i++) {
        const x = (i < 2 ? -1 : 1) * hw * 0.62,
          z = (i & 1 ? 1 : -1) * hd * 0.42,
          y = rf(x, z) - 0.05;
        B.box('metal', x, y, z, 3.4 + R() * 2, 1.7, 2.6 + R() * 2, '#b8bdbe');
        B.box('dark', x, y + 1.7, z, 1.6, 0.35, 1.6, '#4a5054');
      }
    /* ---- the end of a building: glass across it ---- */
    for (const e of o.end === 2 ? [-1, 1] : o.end ? [o.end] : []) {
      const n = Math.round(d / 3),
        s = d / n;
      for (let j = 0; j < n; j++) {
        const z = -hd + (j + 0.5) * s;
        B.box('stone', e * (hw - 0.25), 0, z, 0.3, f - 0.5, s, wall, 1);
        for (let k = 0; k < rows; k++) {
          B.one('glass', () => B.box('', e * (hw - 0.2), f + k * rh, z, 0.06, rh, s, tint));
          glass.push(B.L.pop());
          B.box('white', e * (hw - 0.3), f + k * rh, z, 0.12, 0.12, s, frame);
        }
        B.box('white', e * (hw - 0.3), f, z - s / 2, 0.24, H - f, 0.1, frame);
        B.box('metal', e * (hw - 0.2), H - 0.8, z, 0.5, Math.max(0.9, rf(e * hw * 0.98, z) - H + 0.7), s, skin);
      }
    }
    /* clear panes come last: they are drawn after everything else */
    return { pieces: B.L.concat(glass), clear: B.L.length };
  };
  const BAYS = (Ax.BAYS = {});
  /* name -> how it is built; several airports may share one */
  Ax.bay = (name, o) =>
    (BAYS[name] ??= { o: { w: 30, d: 48, H: 17, f: 5.6, kind: 'hall', roof: 'flat', ...o }, K: null, n: 0 });
  /* a bay bent round a centre r metres in front of its middle: a row of them makes a crescent or a ring without gaps */
  const bent = (m, r) => {
    for (let i = 0; i < m.p.length; i += 3) {
      const t = m.p[i] / r,
        q = r + m.p[i + 2],
        c = Math.cos(t),
        s = Math.sin(t),
        n0 = m.n[i],
        n2 = m.n[i + 2];
      m.p[i] = q * s;
      m.p[i + 2] = q * c - r;
      m.n[i] = n0 * c + n2 * s;
      m.n[i + 2] = n2 * c - n0 * s;
    }
  };
  /* in slices */
  /* its pieces, and what is asked of break.js */
  const bayPrep = function* (b) {
    const { pieces, clear } = bayPieces(b.o);
    yield;
    const P = [];
    for (const m of pieces) {
      m.kind0 = m.kind;
      /* how much of the open sky a corner sees: little inside, where the lamps shine instead */
      const n = m.p.length / 3,
        ao = new Float32Array(n),
        q = b.o,
        sh2 = ROOF[q.roof ?? 'flat'];
      let y1 = -1e9;
      for (let i = 0; i < n; i++) y1 = Math.max(y1, m.p[i * 3 + 1]);
      for (let i = 0; i < n; i++) {
        const x = m.p[i * 3],
          y = m.p[i * 3 + 1],
          z = m.p[i * 3 + 2],
          top = q.H + sh2(clamp((2 * x) / q.w, -0.999, 0.999), (2 * z) / q.d),
          ins =
            y1 > q.f - 0.06 &&
            Math.abs(z) < q.d / 2 - 0.3 &&
            y < top - 0.1 &&
            !(y1 <= q.f + 0.2 && m.n[i * 3 + 1] < -0.5);
        ao[i] = m.kind === 'glass' || !ins ? 1 : 0.5;
      }
      if (q.bend) bent(m, q.bend);
      P.push({
        ao,
        p: Float32Array.from(m.p),
        n: m.n,
        c: m.c,
        kind: KIND2[m.kind] ?? m.kind,
        k: LIT[m.kind] ? new Uint8Array(m.p.length / 3).fill(LIT[m.kind]) : null,
        fix: m.fix,
      });
      if (!(P.length & 63)) yield;
    }
    const o = b.o,
      F = bench(),
      top = o.H + (o.roof === 'flat' ? 0.4 : 2.2),
      g = o.tint ?? '#7f959c';
    /* from afar: walls, a band of glass, the roof in five folds */
    F.box('', 0, 0, 0, o.w, o.f, o.d - 0.6, o.wall ?? '#cfd3d2');
    F.box('', 0, o.f, 0, o.w, o.H - 0.8 - o.f, o.d - 0.7, g);
    F.box('', 0, o.H - 0.8, 0, o.w, 0.8, o.d + 0.4, o.skin ?? '#d9dddd');
    const sh = ROOF[o.roof ?? 'flat'],
      n = o.roof === 'flat' ? 1 : 6;
    for (let i = 0; i < n; i++) {
      const z0 = -1 + (2 * i) / n,
        z1 = z0 + 2 / n,
        zm = (z0 + z1) / 2,
        y0 = o.H + sh(0.5, z0),
        y1 = o.H + sh(0.5, z1);
      F.bar(
        '',
        [-o.w / 2, (y0 + y1) / 2 - 0.3, (zm * o.d) / 2],
        [o.w / 2, (y0 + y1) / 2 - 0.3, (zm * o.d) / 2],
        (o.d / n) * 1.12,
        0.6 + Math.abs(y1 - y0) * 0.7,
        o.skin ?? '#d9dddd',
      );
      /* the long window in the roof */
      if (o.sky === 2)
        F.bar(
          '',
          [-o.w / 10, (y0 + y1) / 2 - 0.12, (zm * o.d) / 2],
          [o.w / 10, (y0 + y1) / 2 - 0.12, (zm * o.d) / 2],
          (o.d / n) * 1.12,
          0.62 + Math.abs(y1 - y0) * 0.7,
          '#4f6e79',
        );
    }
    void top;
    const far = { p: [], n: [], c: [], a: [] };
    for (const m of F.L) {
      if (o.bend) bent(m, o.bend);
      for (let i = 0; i < m.p.length / 3; i++) far.a.push(m === F.L[1] ? 0.5 : 1);
      far.p.push(...m.p);
      far.n.push(...m.n);
      far.c.push(...m.c);
    }
    return {
      P,
      clear,
      o: {
        far: { p: Float32Array.from(far.p), n: far.n, c: far.c, a: far.a },
        farKind: 'metal',
        name: 'bay',
        lod: o.lod ?? (G.level > 1 ? 520 : 380),
        ao: 0,
        clear,
      },
    };
  };
  const bayKit = function* (b) {
    if (b.K) return b.K;
    const { P, o, clear } = b.prep ?? (yield* bayPrep(b)),
      got = b.got;
    b.prep = b.got = null;
    if (got) {
      b.K = Br.unship(got, o);
      b.K.clearFrom = clear;
      return b.K;
    }
    const j = Br.kitJob(P, o);
    for (;;) {
      const r = j.next();
      if (r.done) {
        b.K = r.value;
        break;
      }
      yield;
    }
    b.K.clearFrom = clear;
    return b.K;
  };
  /* kinds only the airports have: glowing trays and screens; for breaking they are metal and glass */
  const KIND2 = { glow: 'metal', screen: 'metal', white: 'steel' },
    LIT = { glow: 20, screen: 21, white: 22 };
  /* while the city is read, the kits are worked out on other cores (sights.js). What does not come back is made in Ax.ready as before */
  Ax.bays = () => Object.keys(BAYS).length;
  Ax.early = () => {
    Ax.kits = [];
    for (const k in BAYS) {
      if (!Vs.hand) break;
      const b = BAYS[k];
      if (b.K) continue;
      const j = bayPrep(b);
      let r;
      while (!(r = j.next()).done);
      b.prep = r.value;
      Ax.kits.push(Vs.hand('bay ' + k, r.value.P, r.value.o.far, { ...r.value.o, far: null }).then((K) => (b.got = K)));
    }
  };
  /* for tests: the kit of a bay at once */
  Ax.bayT = (n) => {
    for (const _ of bayKit(BAYS[n])) void _;
    return BAYS[n].K;
  };
  /* ================= one airport ================= */
  const make = (P) => {
    const A = {
      plan: P,
      code: P.code,
      name: P.name,
      word: P.word ?? P.code,
      stand: [],
      hold: {},
      exits: [],
      ents: [],
      taxi: {},
      names: {},
      P: [],
      planes: [],
      stat: {},
      ms: {},
      rings: [],
      on: 0 /* 0 nothing fine, 1 being built, 2 all there */,
    };
    const hd0 = P.h * DEG,
      ux = Math.sin(hd0),
      uz = -Math.cos(hd0),
      rx = -uz,
      rz = ux,
      [OX, OZ] = P.o,
      ANG = Math.atan2(uz, ux),
      HD = P.hd ?? 90 /* the holding points are this far from the middle of a runway */,
      KT = {}; /* what a plan gets to work with */
    const W = (A.W = (a, b) => [OX + ux * a + rx * b, OZ + uz * a + rz * b]),
      LC = (A.L = (x, z) => [(x - OX) * ux + (z - OZ) * uz, (x - OX) * rx + (z - OZ) * rz]);
    A.ang = ANG;
    A.o = P.o;
    A.ao = V4(OX, OZ, ux, uz);
    const RW = (A.RW = P.runways.map((r) => {
        const a = r.w ? r.a : W(...r.a),
          b = r.w ? r.b : W(...r.b),
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          L = Math.hypot(dx, dz);
        const q = {
          n: r.n,
          m: r.m,
          a,
          b,
          L,
          W: r.W ?? 60,
          ux: dx / L,
          uz: dz / L,
          cx: (a[0] + b[0]) / 2,
          cz: (a[1] + b[1]) / 2,
          h: (Math.atan2(dx, -dz) / DEG + 360) % 360,
        };
        q.con = r.con ? 1 : 0;
        q.long = r.long ?? 1;
        q.app = r.app ?? [16, 16];
        q.wet = r.wet;
        q.la = LC(...a);
        q.lb = LC(...b);
        q.da = (q.lb[0] - q.la[0]) / L;
        q.db = (q.lb[1] - q.la[1]) / L;
        return q;
      })),
      /* a point s metres along runway r from its first end, t to the right of it */
      rp = (r, s, t = 0) => [RW[r].la[0] + RW[r].da * s - RW[r].db * t, RW[r].la[1] + RW[r].db * s + RW[r].da * t],
      /* the way back: how far along, how far to the right */
      rq = (r, a, b) => {
        const R = RW[r],
          x = a - R.la[0],
          y = b - R.la[1];
        return [x * R.da + y * R.db, -x * R.db + y * R.da];
      };
    /* ================= the drawing: everything paved or painted, twelve numbers each, sorted into cells for the shader ================= */
    const Q = [];
    const seg = (k, a0, b0, a1, b1, hw, c = [], s0 = 0) => {
      const l = Math.hypot(a1 - a0, b1 - b0) || 1;
      Q.push([a0, b0, (a1 - a0) / l, (b1 - b0) / l, l, hw, K[k], s0, c[0] || 0, c[1] || 0, c[2] || 0, c[3] || 0]);
      return Q.length - 1;
    };
    /* sg 1: turns right. am: direction from the centre to the middle of the arc */
    const arc = (k, ca, cb, R, am, L, sg, hw, c = []) => {
      Q.push([
        ca,
        cb,
        Math.cos(am),
        Math.sin(am),
        L,
        hw,
        K[k] + 50,
        sg * R,
        c[0] || 0,
        c[1] || 0,
        c[2] || 0,
        c[3] || 0,
      ]);
      return Q.length - 1;
    };
    /* a line through corner points, its corners rounded: straight pieces and arcs. R: one radius or one for each corner */
    const lane = (A.lane = (p, R = 50) => {
      const o = [];
      let q = p[0];
      for (let i = 1; i < p.length; i++) {
        let e = p[i],
          nx = null;
        if (i < p.length - 1) {
          const r = Array.isArray(R) ? R[i - 1] : R,
            l0 = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]),
            l1 = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]),
            d0 = [(p[i][0] - p[i - 1][0]) / l0, (p[i][1] - p[i - 1][1]) / l0],
            d1 = [(p[i + 1][0] - p[i][0]) / l1, (p[i + 1][1] - p[i][1]) / l1],
            cr = d0[0] * d1[1] - d0[1] * d1[0],
            an = Math.atan2(cr, d0[0] * d1[0] + d0[1] * d1[1]);
          if (Math.abs(an) > 0.01) {
            const t = Math.min(r * Math.tan(Math.abs(an) / 2), l0 * 0.98, l1 * 0.98),
              rr = t / Math.tan(Math.abs(an) / 2),
              sg = Math.sign(an);
            e = [p[i][0] - d0[0] * t, p[i][1] - d0[1] * t];
            const ca = e[0] - d0[1] * rr * sg,
              cb = e[1] + d0[0] * rr * sg,
              a0 = Math.atan2(e[1] - cb, e[0] - ca);
            nx = { arc: 1, ca, cb, R: rr, am: a0 + an / 2, a0, L: Math.abs(an) * rr, sg };
            const n1 = [p[i][0] + d1[0] * t, p[i][1] + d1[1] * t];
            nx.e = n1;
          }
        }
        const L = Math.hypot(e[0] - q[0], e[1] - q[1]);
        if (L > 0.05) o.push({ a0: q[0], b0: q[1], a1: e[0], b1: e[1], L });
        if (nx) o.push(nx);
        q = nx ? nx.e : e;
      }
      return o;
    });
    const draw = (k, L, hw, c) => {
      for (const g of L)
        if (g.arc) arc(k, g.ca, g.cb, g.R, g.am, g.L, g.sg, hw, c);
        else seg(k, g.a0, g.b0, g.a1, g.b1, hw, c);
    };
    /* the same line as points every few metres: x, z, heading, distance so far */
    const walk = (A.walk = (p, R = 50, step = 5) => {
      const o = [];
      let s = 0;
      const put = (a, b) => {
        const n = o.length;
        if (n) {
          const d = Math.hypot(a - o[n - 1][0], b - o[n - 1][1]);
          if (d < 0.05) return;
          s += d;
        }
        o.push([a, b, s]);
      };
      for (const g of lane(p, R)) {
        const n = Math.max(1, Math.ceil(g.L / (g.arc ? step : step * 4)));
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          if (g.arc) {
            const q = g.a0 + (g.sg * g.L * t) / g.R;
            put(g.ca + Math.cos(q) * g.R, g.cb + Math.sin(q) * g.R);
          } else put(mix(g.a0, g.a1, t), mix(g.b0, g.b1, t));
        }
      }
      const X = new Float32Array(o.length * 3);
      o.forEach((q, i) => {
        const w = W(q[0], q[1]);
        X[i * 3] = w[0];
        X[i * 3 + 1] = w[1];
        X[i * 3 + 2] = q[2];
      });
      return { X, n: o.length, L: s, ab: o };
    });
    /* ================= taxiways: lines that also know where they lead ================= */
    const NET = [],
      ways = (A.ways = {}),
      HOLDS = (A.holds = []),
      text = [];
    /* n name, p corners. R radius of the corners, dir 1 or -1: the way it is used, dn: no fillets */
    const tw = (n, p, o = {}) => {
      draw('tx', lane(p, o.R ?? 50), o.hw ?? HW, [0, o.asph ? 1 : 0]);
      NET.push({ n, p, k: 'tw', dir: o.dir || 0, R: o.R ?? 50, dn: o.dn });
      (ways[n] ??= []).push({ p, R: o.R ?? 50 });
    };
    /* a taxilane: a yellow line over an apron. One aircraft at a time */
    const tl = (n, p, o = {}) => {
      draw('ln', lane(p, o.R ?? 45), 0.15);
      NET.push({ n, p, k: 'tl', dir: o.dir || 0, R: o.R ?? 45 });
    };
    const txt = (s, a, b, da, db, h, col, big = 0, wk = 1) => {
      text.push({ s, a, b, da, db, h, col, big, wk });
      if (!big) WORDSET.add(s);
    };
    /* a holding point: the stopping line across a taxiway, the enhanced centre line that announces it, the red runway name and the
       letter of the taxiway beside it. (a, b) the line, (da, db) the way to the runway */
    const hold = (n, a, b, da, db, r) => {
      const R = RW[r],
        rw = R.n + '-' + R.m;
      seg('hd', a - da * 48, b - db * 48, a + da * 4, b + db * 4, HW);
      txt(rw, a - da * 6.2 + db * 7.9, b - db * 6.2 - da * 7.9, da, db, 2.9, 3);
      txt(n, a - da * 6.5 - db * 7.6, b - db * 6.5 + da * 7.6, da, db, 3.7, 4);
      HOLDS.push({ n, a, b, da, db, rw, r });
    };
    /* a way onto runway r: from the middle of the runway, s metres from its first end, to the line t metres to the right (or left: -t).
       end 0 or 1: those at an end are where aircraft line up */
    const ent = (n, r, s, t, end) => {
      const p = [rp(r, s, 0), rp(r, s, t)];
      tw(n, p);
      if (end !== undefined) {
        const f = end ? -1 : 1,
          g = Math.sign(t);
        draw('tx', lane([rp(r, s, g * 71), rp(r, s, 0), rp(r, s + f * 71, 0)], 70), 13.5, [1]);
        A.ents.push({ n, r, e: end, a: p[0][0], b: p[0][1], s });
      }
    };
    /* an exit at speed: leaves runway r at s metres, going f (1 or -1), by thirty degrees, to the taxiway t metres to the right */
    const ret = (n, r, s, f, t) => {
      const c30 = Math.abs(t) / Math.tan(30 * DEG),
        p = [rp(r, s - f * 161), rp(r, s), rp(r, s + f * c30, t), rp(r, s + f * (c30 + 81), t)],
        R = [600, Math.min(300, Math.abs(t) * 1.6)];
      draw('tx', lane(p, R), HW, [1]);
      (ways[n] ??= []).push({ p, R });
      const g = Math.sign(t),
        h = rp(r, s + (f * HD) / Math.tan(30 * DEG), g * HD),
        q = rp(r, s + (f * (HD - 10)) / Math.tan(30 * DEG), g * (HD - 10)),
        l = Math.hypot(q[0] - h[0], q[1] - h[1]);
      hold(n, h[0], h[1], (q[0] - h[0]) / l, (q[1] - h[1]) / l, r);
      A.exits.push({ n, r, f, s, t, a: p[1][0], b: p[1][1], p, R });
      MARK.push(p[3]);
    };
    /* points that have to be corners of the net */
    const MARK = [];
    /* where lines meet: rounded corners between them, stopping lines before the runways, and the net the traffic finds its way in */
    let NODE = null;
    const weld = () => {
      const S = [];
      for (const w of NET)
        for (let i = 0; i < w.p.length - 1; i++) S.push({ w, i, a: w.p[i], b: w.p[i + 1], cut: [0, 1] });
      for (const s of S) {
        s.dx = s.b[0] - s.a[0];
        s.dy = s.b[1] - s.a[1];
        s.L = Math.hypot(s.dx, s.dy);
        s.dx /= s.L;
        s.dy /= s.L;
      }
      const foot = (s, q) => {
        const t = (q[0] - s.a[0]) * s.dx + (q[1] - s.a[1]) * s.dy,
          d = Math.abs(-(q[0] - s.a[0]) * s.dy + (q[1] - s.a[1]) * s.dx);
        return d < 1.6 && t > -1.6 && t < s.L + 1.6 ? clamp(t / s.L, 0, 1) : -1;
      };
      for (const q of MARK)
        for (const s of S) {
          const t = foot(s, q);
          if (t >= 0) s.cut.push(t);
        }
      for (let i = 0; i < S.length; i++)
        for (let j = i + 1; j < S.length; j++) {
          const p = S[i],
            q = S[j],
            cr = p.dx * q.dy - p.dy * q.dx;
          if (Math.abs(cr) < 0.02) {
            /* one goes on where the other ends */
            for (const e of [q.a, q.b]) {
              const t = foot(p, e);
              if (t >= 0) p.cut.push(t);
            }
            for (const e of [p.a, p.b]) {
              const t = foot(q, e);
              if (t >= 0) q.cut.push(t);
            }
            continue;
          }
          const x = q.a[0] - p.a[0],
            y = q.a[1] - p.a[1],
            t = (x * q.dy - y * q.dx) / cr,
            u = (x * p.dy - y * p.dx) / cr;
          if (t < -1.6 || t > p.L + 1.6 || u < -1.6 || u > q.L + 1.6) continue;
          p.cut.push(clamp(t / p.L, 0, 1));
          q.cut.push(clamp(u / q.L, 0, 1));
          if (p.w === q.w && Math.abs(p.i - q.i) === 1) continue;
          if (p.w.dn || q.w.dn) continue;
          const X = [p.a[0] + p.dx * t, p.a[1] + p.dy * t],
            tx = p.w.k === 'tw' && q.w.k === 'tw';
          for (const f of [-1, 1])
            for (const g of [-1, 1]) {
              const l0 = f > 0 ? p.L - t : t,
                l1 = g > 0 ? q.L - u : u;
              if (l0 < 22 || l1 < 22) continue;
              /* he comes along the first arm and leaves along the second: the angle he turns by */
              const an = Math.PI - Math.acos(clamp(f * g * (p.dx * q.dx + p.dy * q.dy), -1, 1));
              if (an > 2.2 || an < 0.3) continue;
              const R = Math.min(tx ? 50 : 48, (Math.min(l0, l1) - 1) / Math.tan(an / 2)),
                k = R * Math.tan(an / 2) + 0.5;
              draw(
                tx ? 'tx' : 'ln',
                lane([[X[0] + p.dx * f * k, X[1] + p.dy * f * k], X, [X[0] + q.dx * g * k, X[1] + q.dy * g * k]], R),
                tx ? 13.5 : 0.15,
              );
            }
        }
      /* the stopping lines */
      for (const s of S) {
        if (s.w.k !== 'tw') continue;
        for (let r = 0; r < RW.length; r++) {
          const [s0, t0] = rq(r, ...s.a),
            [s1, t1] = rq(r, ...s.b);
          for (const g of [-1, 1]) {
            /* crosses the line HD to this side of the runway? */
            const u0 = t0 * g - HD,
              u1 = t1 * g - HD;
            if (u0 * u1 >= 0) continue;
            const k = u0 / (u0 - u1),
              al = s0 + (s1 - s0) * k;
            if (al < -40 || al > RW[r].L + 40) continue;
            /* does it go on to the runway? */
            const e = u0 < 0 ? t0 : t1;
            if (Math.abs(e) > 40 && Math.sign(e) === g) continue;
            const f = u0 > 0 ? 1 : -1;
            hold(s.w.n, s.a[0] + s.dx * s.L * k, s.a[1] + s.dy * s.L * k, s.dx * f, s.dy * f, r);
          }
        }
      }
      /* the net */
      const N = (NODE = []),
        ix = new Map(),
        at = (a, b) => {
          const i = Math.round(a / 2),
            j = Math.round(b / 2);
          for (let u = -1; u < 2; u++)
            for (let v = -1; v < 2; v++) {
              const q = ix.get((i + u) * 65536 + j + v);
              if (q !== undefined && Math.hypot(N[q].a - a, N[q].b - b) < 2.1) return q;
            }
          N.push({ a, b, e: [] });
          ix.set(i * 65536 + j, N.length - 1);
          return N.length - 1;
        };
      A.nodeAt = at;
      for (const s of S) {
        const c = s.cut.sort((x, y) => x - y);
        let q = at(...s.a);
        for (const t of c) {
          const n = at(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t);
          if (n === q) continue;
          const l = Math.hypot(N[n].a - N[q].a, N[n].b - N[q].b),
            da = (N[n].a - N[q].a) / l,
            db = (N[n].b - N[q].b) / l;
          let x = 0;
          for (let r = 0; r < RW.length; r++) {
            const [s0, t0] = rq(r, N[q].a, N[q].b),
              [, t1] = rq(r, N[n].a, N[n].b);
            if (t0 * t1 < -1 && s0 > -30 && s0 < RW[r].L + 30) x = 1;
          }
          N[q].e.push({ to: n, l, da, db, w: s.w, x, back: s.w.dir < 0 });
          N[n].e.push({ to: q, l, da: -da, db: -db, w: s.w, x, back: s.w.dir > 0 });
          q = n;
        }
      }
      A.net = N;
    };
    /* the shortest way for something that can only roll ahead and turns no sharper than 120 degrees. from, to: points of the net;
       d: the way it looks at first, or null. Corners, their radii, names; null if there is none */
    const route = (A.route = (from, to, d, lane0) => {
      const s = A.nodeAt(...from),
        e = A.nodeAt(...to),
        N = NODE,
        best = new Map(),
        H = [];
      const push = (c, n, da, db, pr, ed) => H.push({ c, n, da, db, pr, ed });
      push(0, s, d ? d[0] : 0, d ? d[1] : 0, null, null);
      while (H.length) {
        let k = 0;
        for (let i = 1; i < H.length; i++) if (H[i].c < H[k].c) k = i;
        const q = H[k];
        H[k] = H.at(-1);
        H.pop();
        const key = q.n * 64 + Math.round(((Math.atan2(q.db, q.da) / TAU + 1) % 1) * 32);
        if (best.has(key)) continue;
        best.set(key, 1);
        if (q.n === e) {
          const pts = [],
            R = [],
            via = [];
          for (let p = q; p; p = p.pr) {
            pts.unshift([N[p.n].a, N[p.n].b]);
            if (p.ed && via[0] !== p.ed.w.n) via.unshift(p.ed.w.n);
          }
          /* leave out points on a straight line */
          for (let i = pts.length - 2; i > 0; i--) {
            const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]],
              cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
            if (Math.abs(cr) < 0.01 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]))
              pts.splice(i, 1);
          }
          for (let i = 1; i < pts.length - 1; i++) R.push(48);
          return { pts, R, via, c: q.c };
        }
        for (const g of N[q.n].e) {
          const dt = q.da || q.db ? q.da * g.da + q.db * g.db : 1;
          if (dt < -0.45) continue;
          push(
            q.c +
              g.l * (g.back ? 8 : 1) * (g.w.k === 'tl' && g.w.n !== lane0 ? 2.6 : 1) +
              Math.acos(clamp(dt, -1, 1)) * 60 +
              (g.x ? 500 : 0),
            g.to,
            g.da,
            g.db,
            q,
            g,
          );
        }
      }
      return null;
    });
    /* ================= aprons, stands ================= */
    const ap = (a0, a1, b0, b1, c) => seg('ap', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, Math.abs(b1 - b0) / 2, c);
    const ln = (p, R, c) => draw('ln', lane(p, R), 0.15, c);
    /* a, b where the nose wheel stops, (da, db) the way the nose points, w 1 for a wide body, o.lane the taxilane behind it,
       o.pier the building it belongs to, o.gap metres from the nose wheel to the wall */
    const STD = (A.stands = []);
    const stand = (n, a, b, da, db, w, o = {}) => {
      const L = w ? 65 : 34,
        hw = o.hw ?? (w ? 36 : 21),
        i = STD.length;
      seg('st', a - da * (L + 6), b - db * (L + 6), a + da * 7, b + db * 7, hw, [w, i * 0.37, L]);
      let J = null,
        jd = null,
        m = 1e9,
        jl = null;
      for (const q of NET)
        if (o.lane ? q.n === o.lane : 0)
          for (let k = 0; k < q.p.length - 1; k++) {
            const [p, r] = [q.p[k], q.p[k + 1]],
              l = Math.hypot(r[0] - p[0], r[1] - p[1]),
              x = (r[0] - p[0]) / l,
              y = (r[1] - p[1]) / l,
              cr = -da * y + db * x;
            if (Math.abs(cr) < 0.2) continue;
            const t = ((p[0] - a) * y - (p[1] - b) * x) / cr,
              u = ((p[1] - b) * da - (p[0] - a) * db) / cr;
            if (t > 10 && t < m && u > -1 && u < l + 1) {
              m = t;
              J = [a - da * t, b - db * t];
              jd = [x, y];
              /* how far the lane goes on to both sides */
              jl = [u, l - u];
            }
          }
      if (J) {
        MARK.push(J);
        const f = jl[1] > jl[0] ? 1 : -1,
          R = Math.min(w ? 45 : 34, m - 1, Math.max(...jl) - 1);
        ln([[J[0] + jd[0] * f * (R + 2), J[1] + jd[1] * f * (R + 2)], J, [a, b]], R);
      } else if (o.from) ln(o.from, o.R ?? 34);
      txt(n, a - da * (L - 4) - db * 4.2, b - db * (L - 4) + da * 4.2, da, db, w ? 3 : 2.4, 4);
      const [x, z] = W(a, b),
        s = {
          n,
          a,
          b,
          da,
          db,
          w,
          L,
          hw,
          x,
          z,
          h: (Math.atan2(ux * da + rx * db, -(uz * da + rz * db)) / DEG + 360) % 360,
          used: 0,
          J,
          jd,
          jl,
          ...o,
        };
      STD.push(s);
      return s;
    };
    /* the player's own stand, kept free */
    const mineAt = (n) => {
      const s = STD.find((q) => q.n === n),
        /* the nose wheel is 25.2 m ahead of the aircraft's origin */
        [x, z] = W(s.a - s.da * 25.2, s.b - s.db * 25.2);
      s.mine = 1;
      A.stand.push({ n: s.n, x, z, h: s.h, a: s.a, b: s.b });
      A.gate = s.n;
    };
    /* ================= roads and lots ================= */
    const rd = (p, R, hw, c) => draw('rd', lane(p, R), hw, c),
      pt = (a0, a1, b0, b1, c, s0 = 0) => seg('pt', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, Math.abs(b1 - b0) / 2, c, s0),
      disc = (a, b, r, t) => seg('pt', a, b, a + 1, b, r, [t, 1]),
      LOTS = (A.LOTS = []),
      lot = (a0, a1, b0, b1) => {
        pt(a0 - 9, a1 + 9, b0 - 9, b1 + 9, [3]);
        seg('pk', a0, (b0 + b1) / 2, a1, (b0 + b1) / 2, (b1 - b0) / 2, [a0 * 0.01]);
        for (let a = a0 + 40; a < a1; a += 78)
          for (const b of [mix(b0, b1, 0.27), mix(b0, b1, 0.75)]) pool(a, b, 52, 0.5);
        LOTS.push([a0, a1, b0, b1]);
      };
    /* ================= floodlights: where the masts stand and where their light falls ================= */
    /* a, b, foot, height, and the way the lamps look */
    const FLOOD = (A.FLOOD = []),
      mast = (a, b, y, h, da, db, r = 96, k = 1) => {
        FLOOD.push([a, b, y, h, da, db]);
        const l = Math.hypot(da, db) || 1;
        seg('lp', a + (da / l) * 26, b + (db / l) * 26, a + (da / l) * 26 + 1, b + (db / l) * 26, r, [
          0.42 * k,
          0.385 * k,
          0.325 * k,
        ]);
      },
      pool = (a, b, r = 34, k = 0.55) => seg('lp', a, b, a + 1, b, r, [0.78 * k, 0.58 * k, 0.37 * k]);
    /* patches where slabs were renewed along a line, and the grates of the drains beside a runway */
    const wearOf = (list, n = 90) => {
      const R = RNG(77);
      for (let i = 0; i < n; i++) {
        const [p, q] = list[(R() * list.length) | 0],
          t = R(),
          k = 1 + ((R() * 3) | 0),
          a0 = Math.round(mix(p[0], q[0], t) / 7.5) * 7.5,
          b0 = mix(p[1], q[1], t) + (((R() * 4) | 0) - 2) * 7.5;
        pt(a0, a0 + 7.5 * k, b0, b0 + 7.5, [R() < 0.6 ? 1 : 0]);
      }
      RW.forEach((r, i) => {
        for (let s = 60; s < r.L - 60; s += 95)
          for (const t of [-86, 86]) {
            const [a, b] = rp(i, s, t);
            pt(a - 1.6, a + 1.6, b - 1.6, b + 1.6, [4]);
          }
      });
    };
    let CELL = [],
      CA = 0,
      CB = 0,
      NA = 1,
      NB = 1;
    const table = () => {
      /* the cells reach as far as anything that is drawn */
      let a0 = 1e9,
        a1 = -1e9,
        b0 = 1e9,
        b1 = -1e9;
      for (const q of Q) {
        const r = q[6] > 49 ? Math.abs(q[7]) : q[4],
          e = r + q[5] + 20;
        a0 = Math.min(a0, q[0] - e);
        a1 = Math.max(a1, q[0] + e);
        b0 = Math.min(b0, q[1] - e);
        b1 = Math.max(b1, q[1] + e);
      }
      for (const r of RW)
        for (const p of [r.la, r.lb]) {
          a0 = Math.min(a0, p[0] - 200);
          a1 = Math.max(a1, p[0] + 200);
          b0 = Math.min(b0, p[1] - 200);
          b1 = Math.max(b1, p[1] + 200);
        }
      CA = Math.floor(a0 / CL) * CL;
      CB = Math.floor(b0 / CL) * CL;
      NA = Math.ceil((a1 - CA) / CL);
      NB = Math.ceil((b1 - CB) / CL);
      for (const t of text) {
        const r = ATL[t.big ? '#' + t.s : t.s],
          h = t.h / 2,
          w = h * r[4] * t.wk;
        /* v runs down the sheet, the word upward from its foot */
        Q.push([t.a, t.b, t.da, t.db, w, h, K.tt, t.col, r[0], r[3], r[2], r[1]]);
      }
      const cell = Array.from({ length: NA * NB }, () => []),
        half = CL * 0.7072;
      Q.forEach((q, i) => {
        const [a, b, da, db, L, hw, kk] = q,
          ar = kk > 49,
          k = ar ? kk - 50 : kk,
          rc =
            k === K.tx
              ? hw + 15
              : k === K.ap
                ? hw + 15
                : k === K.lp
                  ? hw
                  : k === K.tt
                    ? Math.hypot(L, hw)
                    : k === K.rd
                      ? hw + 2.5
                      : hw + 0.8;
        const P = [];
        if (ar) {
          const R = Math.abs(q[7]),
            n = Math.max(1, Math.ceil(L / 24)),
            m = Math.atan2(db, da);
          for (let j = 0; j <= n; j++) {
            const t = m + ((j / n - 0.5) * L) / R;
            P.push([a + Math.cos(t) * R, b + Math.sin(t) * R]);
          }
        } else if (k === K.lp || k === K.tt || (k === K.pt && q[9])) P.push([a, b], [a, b]);
        else P.push([a, b], [a + da * L, b + db * L]);
        const seen = new Set(),
          ends = k === K.tx || k === K.ap ? 15 : 1;
        for (let j = 0; j < P.length - 1; j++) {
          const [p, r] = [P[j], P[j + 1]],
            l = Math.hypot(r[0] - p[0], r[1] - p[1]),
            ex = l > 0.01 ? [(r[0] - p[0]) / l, (r[1] - p[1]) / l] : [1, 0],
            i0 = Math.floor((Math.min(p[0], r[0]) - rc - CA) / CL),
            i1 = Math.floor((Math.max(p[0], r[0]) + rc - CA) / CL),
            j0 = Math.floor((Math.min(p[1], r[1]) - rc - CB) / CL),
            j1 = Math.floor((Math.max(p[1], r[1]) + rc - CB) / CL);
          for (let v = Math.max(0, j0); v <= Math.min(NB - 1, j1); v++)
            for (let u = Math.max(0, i0); u <= Math.min(NA - 1, i1); u++) {
              const key = v * NA + u;
              if (seen.has(key)) continue;
              const x = CA + (u + 0.5) * CL - p[0],
                z = CB + (v + 0.5) * CL - p[1],
                s = x * ex[0] + z * ex[1],
                t = -x * ex[1] + z * ex[0],
                round = k === K.lp || k === K.tt || (k === K.pt && q[9] > 0);
              const h = CL * 0.5 * (Math.abs(ex[0]) + Math.abs(ex[1]));
              if (round ? Math.hypot(x, z) > rc + half : s < -ends - h || s > l + ends + h || Math.abs(t) > rc + h)
                continue;
              seen.add(key);
              cell[key].push(i);
            }
        }
      });
      CELL = cell;
      const n = cell.reduce((s, c) => s + c.length, 0),
        TW = 1536,
        TH = Math.ceil((n * 3) / TW),
        D = new Float32Array(TW * TH * 4),
        C = new Float32Array(NA * NB * 2);
      let o = 0,
        mx = 0;
      cell.forEach((c, k) => {
        C[k * 2] = o;
        C[k * 2 + 1] = c.length;
        mx = Math.max(mx, c.length);
        for (const i of c) {
          D.set(Q[i], o * 12);
          o++;
        }
      });
      const tx = (d, w, h, f) => {
        const t = new THREE.DataTexture(d, w, h, f, THREE.FloatType);
        t.needsUpdate = !0;
        return t;
      };
      Object.assign(A.stat, { prims: Q.length, entries: n, most: mx });
      return {
        tAt: { value: Ax.tAt },
        uAc: { value: V4(CA, CB, NA, NB) },
        tAx: { value: tx(D, TW, TH, THREE.RGBAFormat) },
        tAc: { value: tx(C, NA, NB, THREE.RGFormat) },
      };
    };
    /* ================= the shore: stone slopes under a low wall, a road and a fence behind it ================= */
    const shore = () => {
      const D = City.data,
        wet = (x, z) => City.cls(x, z) === 0,
        own = (x, z) => City.cls(x, z) === 3,
        P = [],
        N = [],
        U = [],
        I = [],
        runs = [];
      for (const g of D.land.concat(A.piers || []))
        for (const f of g) {
          let run = null;
          const n = f.length / 2;
          let s = 0;
          for (let i = 0; i < n; i++) {
            const x0 = f[i * 2],
              z0 = f[i * 2 + 1],
              j = (i + 1) % n,
              dx = f[j * 2] - x0,
              dz = f[j * 2 + 1] - z0,
              l = Math.hypot(dx, dz);
            if (l < 0.3 || Math.abs(x0 - OX) > 6000 || Math.abs(z0 - OZ) > 6000) {
              run = null;
              continue;
            }
            const m = Math.max(1, Math.round(l / 5)),
              nx = dz / l,
              nz = -dx / l;
            for (let k = 0; k < m; k++) {
              const x = x0 + (dx * k) / m,
                z = z0 + (dz * k) / m;
              let sg = 0;
              for (const q of [1, -1])
                if (wet(x + nx * 14 * q, z + nz * 14 * q) && own(x - nx * 14 * q, z - nz * 14 * q)) sg = q;
              if (!sg) {
                run = null;
                continue;
              }
              if (!run || run.sg !== sg) runs.push((run = { sg, p: [] }));
              run.p.push([x, z, nx * sg, nz * sg, s]);
              s += l / m;
            }
          }
        }
      /* out, up: the wall, its top, and the slope of blocks */
      const S = [
        [-0.9, GY],
        [-0.9, GY + 1.1],
        [-0.3, GY + 1.1],
        [-0.3, GY + 0.1],
        [1.6, GY - 0.5],
        [3.6, GY - 1.6],
        [5.6, GY - 2.7],
        [7.6, GY - 3.8],
        [9.8, GY - 5.2],
      ];
      for (const r of runs) {
        if (r.p.length < 2) continue;
        const base = P.length / 3,
          n = r.p.length;
        r.p.forEach((q, i) => {
          const a = r.p[Math.max(0, i - 1)],
            b = r.p[Math.min(n - 1, i + 1)];
          let nx = a[2] + q[2] + b[2],
            nz = a[3] + q[3] + b[3];
          const l = Math.hypot(nx, nz) || 1;
          nx /= l;
          nz /= l;
          q[2] = nx;
          q[3] = nz;
          S.forEach((o, k) => {
            const j = k > 3 ? 1 : 0;
            P.push(
              q[0] + nx * (o[0] + j * (hashI(q[4], k, 3) - 0.5)),
              o[1] + j * (hashI(q[4], k, 1) - 0.5) * 0.7,
              q[1] + nz * (o[0] + j * (hashI(q[4], k, 7) - 0.5)),
            );
            const f = k < 2 ? -1 : k > 3 ? 0.48 : 0.2;
            N.push(nx * f, k < 2 ? 0.3 : 0.87, nz * f);
            U.push(q[4] * r.sg, o[0] + (k > 3 ? 2 : 0));
          });
          if (i)
            for (let k = 0; k < S.length - 1; k++) {
              const o = base + (i - 1) * S.length + k;
              I.push(o, o + S.length, o + 1, o + 1, o + S.length, o + S.length + 1);
            }
        });
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      const V = City.shaders.VCOM,
        m = new THREE.Mesh(
          g,
          G.mat(
            V +
              `varying vec2 vU;void main(){vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
            V +
              `varying vec2 vU;
  /* blocks: nearest and second nearest corner of a scattered grid */
  vec4 vor(vec2 p){vec2 i=floor(p),f=fract(p),b=vec2(0.);float a=9.,c=9.;for(int q=uZ;q<9;q++){vec2 g=vec2(float(q%3)-1.,float(q/3)-1.),o=h2(i+g+.5);float d=length((g+o-f)*vec2(1.,1.1));if(d<a){c=a;a=d;b=i+g;}else if(d<c)c=d;}return vec4(c-a,a,b);}
  void main(){vec3 n=normalize(vN);float px=max(length(fwidth(vU))*.7,1e-3);gL=log2(px);vec3 a;float ao=skyAO(vP,vec3(0.,1.,0.));
   if(vU.y<.15){a=vec3(.36,.35,.325)*(.76+.42*FB(vP.xz+vP.y,.3));a*=1.-.5*smoothstep(1.2*px+.02,.01,abs(fract(vU.x/6.)-.5)*6.)*step(px,.4);a*=.85+.15*VN(vec2(vU.x,vP.y*3.),1.3);}
   else{vec2 p=vec2(vU.x,vU.y*1.15);vec4 v=vor(p*.78),w=vor(p*1.9+7.);float r=h1(v.zw),e=smoothstep(.03,.26,v.x),fd=smoothstep(1.6,.3,px);
    a=mix(vec3(.21,.2,.185),vec3(.4,.385,.35),r)*(.72+.5*FB(p,1.1));a*=mix(1.,(.22+.78*e)*(.8+.2*smoothstep(.0,.2,w.x)),fd);
    vec3 k=vec3(r-.5,.35,h1(v.zw+9.)-.5);n=normalize(n+k*1.25*fd);ao*=mix(.8,.4+.6*e,fd);
    float y=vP.y+(FB(p,.6)-.5)*.6;a=mix(a,mix(vec3(.05,.052,.04),vec3(.075,.09,.035),r),smoothstep(1.5,.7,y)*.85);a=mix(a,vec3(.42,.41,.38),smoothstep(.4,.0,abs(y-1.75))*.18);}
   a*=1.-.4*uWet;a*=1.-.9*burnt(vP);gl_FragColor=vec4(aerial(lit(a,vP,n,ao),uCam,vP),1.);}`,
            { side: THREE.DoubleSide },
          ),
        );
      m.frustumCulled = !1;
      City.group.add(m);
      A.runs = runs;
      return runs;
    };
    /* the numbers of the runways, one character at a time */
    const numbers = () => {
      for (const r of RW)
        for (const [t, p, s] of [
          [r.n, r.la, 1],
          [r.m, r.lb, -1],
        ]) {
          const da = r.da * s,
            db = r.db * s,
            put = (c, f, v) => txt(c, p[0] + da * f - db * v, p[1] + db * f + da * v, da, db, 18.3, 10, 1),
            g = t.replace(/\D/g, ''),
            l = t.replace(/\d/g, ''),
            f = l ? 98 : 73;
          if (g.length > 1) {
            put(g[0], f, -5.4);
            put(g[1], f, 5.4);
          } else put(g, f, 0);
          if (l) put(l, 73, 0);
        }
    };
    const pad = (l) => {
      while (l.length < NRW) l.push(V4(1e7, 1e7, 1, 0));
      return l;
    };
    const field = () => {
      const P = [],
        I = [];
      for (const rg of A.rings) {
        const V = rg.map((r) => City.unp(r).map((p) => new THREE.Vector2(...p))),
          b = P.length / 3;
        if (THREE.ShapeUtils.isClockWise(V[0])) V[0].reverse();
        const tr = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1));
        for (const r of V) for (const v of r) P.push(v.x, GY + 0.06, v.y);
        for (const f of tr) I.push(b + f[0], b + f[2], b + f[1]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);

      const m = new THREE.Mesh(
        g,
        G.mat(City.shaders.gvs, gfs(), {
          po: -2,
          side: THREE.DoubleSide,
          u: {
            ...table(),
            uAo: { value: V4(OX, OZ, ux, uz) },
            uR: { value: pad(RW.map((r) => V4(r.cx, r.cz, r.ux, r.uz))) },
            uRd: { value: pad(RW.map((r, i) => V4(r.L / 2, r.W / 2, r.con, i * 7 + 1))) },
            uRn: { value: RW.length },
            uSno: { value: A.plan.snow ?? 0 },

            uPix: City.pix,
          },
        }),
      );
      m.frustumCulled = !1;
      m.renderOrder = 1;
      City.group.add(m);
      A.gm = m;
    };
    /* ================= palms, columns of light, signs, the fence ================= */
    const PALM = (A.PALM = []),
      palm = (a, b, s = 1) => PALM.push([a, b, s]);
    /* maples: a, b, size, colour of the leaves */
    const MAPLE = (A.MAPLE = []),
      maple = (a, b, s = 1, c = '#a8331c') => MAPLE.push([a, b, s, c]);
    const maples = () => {
      if (!MAPLE.length) return;
      A.mapleM = new THREE.InstancedMesh(mapleGeo(), mapleMat(), MAPLE.length);
      const M = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        v = V3(),
        s = V3();
      MAPLE.forEach(([a, b, k, c], i) => {
        const p = W(a, b),
          h = k * (0.8 + 0.4 * hashI(i, 5)),
          w = k * (0.85 + 0.3 * hashI(i, 6));
        A.mapleM.setMatrixAt(
          i,
          M.compose(v.set(p[0], GY, p[1]), q.setFromAxisAngle(jUp, hashI(i, 2) * TAU), s.set(w, h, w)),
        );
        A.mapleM.setColorAt(
          i,
          COL(c)
            .clone()
            .multiplyScalar(0.8 + 0.4 * hashI(i, 4)),
        );
      });
      A.mapleM.frustumCulled = !1;
      put(A.mapleM);
    };
    const palms = () => {
      if (!PALM.length) return;
      A.palm = new THREE.InstancedMesh(palmGeo(), palmMat(), PALM.length);
      const M = new THREE.Matrix4(),
        E = new THREE.Euler(),
        q = new THREE.Quaternion(),
        v = V3(),
        s = V3(),
        col = new THREE.Color();
      PALM.forEach(([a, b, k], i) => {
        const p = W(a, b),
          h = 0.62 + 0.55 * hashI(i, 5),
          w = 0.95 + 0.25 * hashI(i, 6);
        E.set((hashI(i, 1) - 0.5) * 0.05, hashI(i, 2) * TAU, (hashI(i, 3) - 0.5) * 0.05);
        A.palm.setMatrixAt(
          i,
          M.compose(v.set(p[0], GY, p[1]), q.setFromEuler(E), s.set(w * Math.sqrt(k), h * k, w * Math.sqrt(k))),
        );
        A.palm.setColorAt(i, col.setScalar(0.82 + 0.34 * hashI(i, 4)));
      });
      A.palm.frustumCulled = !1;
      put(A.palm);
    };
    /* glass columns lit from within: a ring where the avenue meets the horseshoe, a row climbing towards it */
    const PYLON = [] /* a, b, height, place in the colours */,
      pylon = (a, b, h, k) => PYLON.push([a, b, h, k]);
    const pylons = () => {
      const L = PYLON;
      if (!L.length) return;
      const g = new THREE.CylinderGeometry(1, 1, 1, 20, 1, !1);
      g.translate(0, 0.5, 0);
      const m = new THREE.InstancedMesh(g, pylonMat(), L.length);
      const M = new THREE.Matrix4(),
        c = new THREE.Color();
      A.PYL = [];
      L.forEach(([a, b, h, k], i) => {
        const p = W(a, b);
        M.makeScale(1.55, h, 1.55).setPosition(p[0], GY, p[1]);
        m.setMatrixAt(i, M);
        m.setColorAt(i, c.setRGB(k, 0, 0));
        A.PYL.push([p[0], p[1], h]);
      });
      m.frustumCulled = !1;
      keep(m);
      A.pyl = m;
    };
    /* lit signs beside the taxiways: words from the sheet of painted letters, one mesh.
       col: 3 white on red, 4 yellow on black, 5 black on yellow, 6 white on blue, 7 white on dark, 8 and 9 single letters on a wall, light and dark by day */
    const SIGN = [],
      WORDS = [];
    const sign = (s, a, b, da, db, h, col, y = 0.5) => {
      WORDSET.add(s);
      SIGN.push({ s, a, b, da, db, h, col, y });
    };
    const signs = () => {
      if (!SIGN.length) return;
      WORDS.length = 0;
      const P = [],
        N = [],
        U = [],
        AK = [],
        I = [];
      for (const s of SIGN) {
        const v0 = P.length / 3,
          r = ATL[s.s] || ATL['A'],
          h = s.h / 2,
          w = h * r[4],
          fr2 = s.col >= 8,
          pad = fr2 ? 0 : 0.14 * s.h,
          c = W(s.a, s.b),
          /* the face looks along (da, db); seen from there its right hand is */
          n = [ux * s.da + rx * s.db, uz * s.da + rz * s.db],
          t = [n[1], -n[0]],
          quad = (d, u0, v0, u1, v1, hw, hh2, k, back) => {
            const o2 = P.length / 3,
              g = back ? -1 : 1;
            for (const [i, j] of [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ]) {
              P.push(
                c[0] + t[0] * hw * i * g + n[0] * d,
                GY + s.y + pad + h + j * hh2,
                c[1] + t[1] * hw * i * g + n[1] * d,
              );
              N.push(n[0] * g, 0, n[1] * g);
              U.push(i < 0 ? u0 : u1, j < 0 ? v1 : v0);
              AK.push(k, fr2 ? 0 : 1);
            }
            I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
          };
        quad(0.09, r[0], r[1], r[2], r[3], w, h, s.col);
        if (fr2) {
          /* letters on a wall: they go with it */
          WORDS.push({
            v: v0,
            x: c[0] - n[0] * 3,
            z: c[1] - n[1] * 3,
            y: GY + s.y,
            k: P.slice(v0 * 3, v0 * 3 + 12),
            gone: 0,
          });
          continue;
        }
        /* frame, back and legs: a dark box */
        const k = 20,
          hw = w + pad,
          hy = h + pad;
        quad(0.07, 0, 0, 0, 0, hw, hy, k + s.col);
        quad(-0.12, 0, 0, 0, 0, hw, hy, 40, 1);
        for (const e of [-1, 1]) {
          const o2 = P.length / 3,
            x = e * hw;
          for (const [d, y] of [
            [0.07, -hy],
            [-0.12, -hy],
            [-0.12, hy],
            [0.07, hy],
          ]) {
            P.push(c[0] + t[0] * x + n[0] * d, GY + s.y + pad + h + y, c[1] + t[1] * x + n[1] * d);
            N.push(t[0] * e, 0, t[1] * e);
            U.push(0, 0);
            AK.push(40, 1);
          }
          I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
          const o3 = P.length / 3,
            lx = e * hw * 0.7;
          for (const [q, y] of [
            [-0.07, 0],
            [0.07, 0],
            [0.07, s.y + 0.1],
            [-0.07, s.y + 0.1],
          ]) {
            P.push(c[0] + t[0] * (lx + q), GY + y, c[1] + t[1] * (lx + q));
            N.push(n[0], 0, n[1]);
            U.push(0, 0);
            AK.push(41, 1);
          }
          I.push(o3, o3 + 1, o3 + 2, o3, o3 + 2, o3 + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(AK, 2));
      g.setIndex(I);
      const m = new THREE.Mesh(g, signMat());
      m.frustumCulled = !1;
      put(m);
      A.signM = m;
      A.stat.signs = SIGN.length;
    };
    /* chain link on posts, with the wire on top; where the field meets the town and along the shore. A road for the patrol inside it */
    const fence = () => {
      const P = [],
        U = [],
        I = [],
        own = (x, z) => City.cls(x, z) === 3;
      const line = (q, off) => {
        /* q: points with the way out; drop those that hardly bend */
        const o2 = [];
        for (let i = 0; i < q.length; i += i + 6 < q.length ? 6 : Math.max(1, q.length - 1 - i)) {
          o2.push([q[i][0] - q[i][2] * off, q[i][1] - q[i][3] * off]);
          if (i === q.length - 1) break;
        }
        return o2;
      };
      const strip = (l) => {
        let s = 0;
        for (let i = 0; i < l.length - 1; i++) {
          const [a, b] = [l[i], l[i + 1]],
            d = Math.hypot(b[0] - a[0], b[1] - a[1]),
            o2 = P.length / 3;
          P.push(a[0], GY, a[1], b[0], GY, b[1], b[0], GY + 2.9, b[1], a[0], GY + 2.9, a[1]);
          U.push(s, 0, s + d, 0, s + d, 2.9, s, 2.9);
          I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
          s += d;
        }
      };
      const road = (l) => {
        for (let i = 0; i < l.length - 1; i++) {
          const a = LC(...l[i]),
            b = LC(...l[i + 1]);
          seg('rd', a[0], a[1], b[0], b[1], 3.4, [4]);
        }
      };
      for (const r of A.runs) {
        if (r.p.length < 24) continue;
        strip(line(r.p, 5));
        road(line(r.p, 13));
      }
      /* the side towards the town */
      for (const rg of A.rings)
        for (const f of rg) {
          let run = [];
          const n = f.length / 2,
            end = () => {
              if (run.length > 12) {
                strip(line(run, 6));
                road(line(run, 14));
              }
              run = [];
            };
          for (let i = 0; i < n; i++) {
            const x0 = f[i * 2],
              z0 = f[i * 2 + 1],
              j = (i + 1) % n,
              dx = f[j * 2] - x0,
              dz = f[j * 2 + 1] - z0,
              l = Math.hypot(dx, dz) || 1,
              m = Math.max(1, Math.round(l / 6));
            for (let k = 0; k < m; k++) {
              const x = x0 + (dx * k) / m,
                z = z0 + (dz * k) / m;
              let ok = 0;
              for (const s of [1, -1]) {
                const c = City.cls(x + (dz / l) * 16 * s, z - (dx / l) * 16 * s);
                if (c !== 3 && c > 0 && own(x - (dz / l) * 16 * s, z + (dx / l) * 16 * s)) ok = s;
              }
              if (ok) run.push([x, z, (dz / l) * ok, (-dx / l) * ok]);
              else end();
            }
          }
          end();
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      const V = City.shaders.VCOM,
        m = new THREE.Mesh(
          g,
          G.mat(
            V +
              `varying vec2 vU;void main(){vP=position;vN=vec3(0.,1.,0.);vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
            V +
              `varying vec2 vU;float ln(float d,float h,float w){return clamp((h+w*.5-abs(d))/w,0.,1.)*min(1.,2.*h/w);}void main(){float D=length(vP-uCam);if(D>1500.)discard;vec2 w=max(fwidth(vU),vec2(1e-3));float y=vU.y,p=ln(fract(vU.x/3.)*3.-1.5,.035,w.x)*step(y,2.6);p=max(p,ln(y-2.35,.03,w.y));
   vec2 g=vec2(vU.x+y,vU.x-y)/.075;float q=max(w.x,w.y)/.075;float mesh=y<2.35?mix(max(step(.86,fract(g.x)),step(.86,fract(g.y))),.26,smoothstep(.25,.8,q)):0.;for(int k=uZ;k<3;k++)mesh=max(mesh,ln(y-2.5-.15*float(k),.012,w.y));float a=max(p,mesh*.85);
   vec2 j=gl_FragCoord.xy;if(a<.06+.8*fract(52.98*fract(dot(floor(j),vec2(.0671,.00584)))))discard;gl_FragColor=vec4(aerial(lit(vec3(.36,.37,.37),vP,vec3(0.,1.,0.),1.),uCam,vP),1.);}`,
            { side: THREE.DoubleSide },
          ),
        );
      m.frustumCulled = !1;
      keep(m);
      A.fence = m;
    };
    /* la along a, lb along b; y above the ground. rot turns it by quarters, so that the long side is the one with doors */
    const add = (a, b, la, lb, h, sd, st, y = 0, rot = 0) => {
      const p = W(a, b);
      rot
        ? City.add(p[0], p[1], lb, la, h, ANG + P2, sd, st, GY + y)
        : City.add(p[0], p[1], la, lb, h, ANG, sd, st, GY + y);
    };
    /* eight sides, inner radius r */
    const oct = (a, b, r, h, sd, st, y) => {
      const p = W(a, b);
      for (let k = 0; k < 4; k++)
        City.add(p[0], p[1], r * 2, r * 0.828, h + k * 0.05, ANG + (k * Math.PI) / 4, sd, st, GY + y);
    };
    /* ================= steel, sheet, concrete: boxes with a surface each, in batches. They break with struct.js ================= */
    /* The plan's build is run twice. The first time, while the game loads, only its lamps, its shadow boxes and its largest boxes are
       kept: that is what is seen from afar. The second time, in slices, when somebody comes near: everything */
    let DRY = 1,
      LTF = null,
      o = null,
      MT = [],
      fo = null,
      FM = [],
      cur = { near: 7000 },
      T0 = [0, 0, 1, 0, 0],
      nopt = {};
    const PARTS = [],
      WAYM = [],
      BAYQ = [],
      G2 = (A.G2 = new Map()),
      MESH = []; /* all that goes when he is far away */
    const put = (m) => {
        City.group.add(m);
        MESH.push(m);
        return m;
      },
      keep = (m) => City.group.add(m);
    /* a frame of its own: fn draws as if a, b were the origin and rot turned everything */
    const tp = (a, b) => [T0[0] + T0[2] * a - T0[3] * b, T0[1] + T0[3] * a + T0[2] * b],
      LCt = (a, b) => tp(a, b),
      spin = (a, b, rot, fn) => {
        const k = T0,
          q = tp(a, b),
          t = k[4] + rot;
        T0 = [q[0], q[1], Math.cos(t), Math.sin(t), t];
        fn();
        T0 = k;
      };
    const grp = (k) => (DRY ? 0 : o.grp(k));
    const box = (a, b, la, lb, h, c, y = 0, m = 0, r = 0) => {
        const p = W(...tp(a, b));
        if (DRY) {
          const s = [la, lb, h].sort((x, z) => z - x);
          if (s[0] < 9 || s[1] < 2.4 || cur.fine) return;
          fo.box(p[0], GY + y + h / 2, p[1], la, h, lb, ANG + T0[4] + r, c);
          FM.push(m);
          return;
        }
        o.box(p[0], GY + y + h / 2, p[1], la, h, lb, ANG + T0[4] + r, c);
        MT.push(m);
      },
      bar = (a0, b0, y0, a1, b1, y1, t, c, m = 0, t2) => {
        const p = W(...tp(a0, b0)),
          q = W(...tp(a1, b1));
        if (DRY) {
          const l = Math.hypot(p[0] - q[0], p[1] - q[1], y1 - y0),
            s = [l, t, t2 ?? t].sort((x, z) => z - x);
          if (s[0] < 9 || s[1] < 2.4 || cur.fine) return;
        }
        (DRY ? fo : o).beam(V3(p[0], GY + y0, p[1]), V3(q[0], GY + y1, q[1]), t, c, t2);
        (DRY ? FM : MT).push(m);
      },
      /* only its height counts, for shade and reflections; its parts are hit one by one */
      soft = (a, b, la, lb, h, y = 0, r = 0) => {
        if (!DRY) return;
        const p = W(...tp(a, b));
        City.soft(p[0], p[1], la, lb, h, ANG + T0[4] + r, GY + y);
      },
      /* a lamp: height, colour, how bright, how large, kind and phase as in places.js */
      lt = (a, b, y, c, i, z, k = 0, ph = 0) => {
        if (!DRY) return;
        const p = W(...tp(a, b));
        LTF(p[0], GY + y, p[1], c, i, z, k, ph);
      };
    const cols = new Map(),
      colOf = (c) => {
        let v = cols.get(c);
        if (!v) cols.set(c, (v = COL(c)));
        return v;
      };
    const mesh = (s, mt) => {
      const g = new THREE.BoxGeometry(1, 1, 1),
        n = s.m.length,
        m = new THREE.InstancedMesh(g, smat(), n);
      s.m.forEach((q, i) => {
        m.setMatrixAt(i, q);
        m.setColorAt(i, colOf(s.c[i]));
      });
      g.setAttribute('aM', new THREE.InstancedBufferAttribute(Float32Array.from(mt), 1));
      m.userData.g = s.g;
      m.computeBoundingSphere();
      return m;
    };
    /* what was drawn since the last call becomes one mesh; o2.near: seen up to so many metres, o2.fine: nothing of it from afar */
    const part = (o2 = {}) => {
      if (!DRY && o && o.m.length) {
        const m = put(mesh(o, MT));
        PARTS.push({ m, near: cur.near ?? 7000, c: m.boundingSphere.center.clone(), r: m.boundingSphere.radius });
        /* pieces may fly far */
        m.boundingSphere.radius += 150;
        St.reg(m, (g) =>
          g[0] === 'q' ? { kind: 'pier', W: A.way } : { kind: g[0] === 'h' ? 'shed' : g[0] === 'c' ? 'box' : 'steel' },
        ).forEach((v, k) => G2.set(k, v));
      }
      o = new City.Solid();
      MT = [];
      cur = o2;
    };
    /* one bay of a terminal (Ax.bay) with its middle at a, b, turned by rot; up: metres above the ground */
    const bay = (name, a, b, rot = 0, up = 0) => {
      const q = tp(a, b),
        t = rot + T0[4];
      if (!DRY) return void BAYQ.push([name, q[0], q[1], t, up]);
      const s = BAYS[name].o,
        c = Math.cos(t),
        n = Math.sin(t),
        F = (la, lb, h, col, y, m) => {
          const p = W(q[0], q[1]);
          fo.box(p[0], GY + up + y + h / 2, p[1], la, h, lb, ANG + t, col);
          FM.push(m);
        };
      void c;
      void n;
      F(s.w, s.d - 0.6, s.f, s.wall ?? '#cfd3d2', 0, 7);
      F(s.w, s.d - 0.7, s.H - s.f - 0.8, s.tint ?? '#7f959c', s.f, 3);
      F(s.w, s.d + 1, s.roof === 'flat' ? 1.2 : 3.2, s.skin ?? '#d9dddd', s.H - 0.8, 6);
      const p = W(q[0], q[1]);
      City.soft(p[0], p[1], s.w, s.d, s.H + (s.roof === 'flat' ? 0.6 : 2.4), ANG + t, GY + up);
      A.stat.bays = (A.stat.bays || 0) + 1;
    };
    const WHT = '#dfe3e3',
      CON = '#a8a39a',
      STL = '#8d9599',
      DRK = '#2a2f33',
      ROOFM = [];
    /* ---------- a boarding bridge: from the wall w metres ahead of the nose wheel to the door; k 0 the front door, 1 the second */
    const bridge = (s, w, k) => {
      const fa = s.da,
        fb = s.db,
        la = s.db,
        lb = -s.da,
        P = (x, y) => [s.a + fa * x + la * y, s.b + fb * x + lb * y],
        an = Math.atan2(fb, fa),
        yr = s.w ? 22 + k * 7 : 13.5,
        f0 = 5.1,
        f1 = s.w ? 5 : 3.5,
        R = P(w - 3.4, yr),
        /* where the door is: it lies behind the nose, the wheel somewhere below */
        dx = s.T ? s.T.L / 2 - s.T.door[k] - Ax.jet(s.T).nose : s.w ? -12.2 * k - 0.4 : 0,
        E = s.used ? P(dx, s.w ? 5.6 : 4.4) : P(3.6, s.w ? 13 + k * 4 : 8.5),
        l = Math.hypot(E[0] - R[0], E[1] - R[1]),
        ua = (E[0] - R[0]) / l,
        ub = (E[1] - R[1]) / l,
        at = (t) => [R[0] + ua * t, R[1] + ub * t],
        yy = (t) => mix(f0, f1, t / l),
        T1 = Math.atan2(ub, ua);
      const X = P(w - 0.6, yr);
      box(X[0], X[1], 5.4, 3, 3.1, '#d5dadb', f0 - 0.2, 7, an);
      for (const r of [0, 0.785]) box(R[0], R[1], 3.7, 3.7, 3.5, '#c4cacc', f0 - 0.35, r ? 0 : 1, T1 + r);
      box(R[0], R[1], 1.1, 1.1, f0 - 0.3, STL, 0, 0, T1);
      const m = l * 0.56,
        c = (t0, t1, wd, ht, q, y) => {
          const A = at(t0),
            B = at(t1);
          bar(A[0], A[1], yy(t0) + y, B[0], B[1], yy(t1) + y, wd, q, 7, ht);
        };
      c(1.6, m + 1, 2.7, 2.75, '#dde2e3', 1.45);
      c(m, l - 1.2, 3.1, 3.1, '#d3d9da', 1.5);
      /* cab with its bellows */
      const Ca = at(l - 0.4),
        Cb = E;
      box(Ca[0], Ca[1], 3.9, 3.9, 3.5, '#c9cfd1', f1 - 0.2, 0, an);
      const by = P(dx, s.w ? 3.5 : 2.5);
      if (s.used) box((Cb[0] + by[0]) / 2 - la * 0.2, (Cb[1] + by[1]) / 2 - lb * 0.2, 3.5, 2, 3, DRK, f1, 5, an);
      /* the lift under the outer tunnel: two posts, an axle, twin wheels */
      const g = at(l - 5.4);
      for (const v of [-1, 1]) {
        box(g[0] - ub * v * 1.75, g[1] + ua * v * 1.75, 0.34, 0.34, yy(l - 5.4) + 0.4, '#c9a227', 0.5, 0, T1);
        box(g[0] - ub * v * 1.1, g[1] + ua * v * 1.1, 1.1, 0.5, 1.1, '#17191b', 0, 5, T1);
      }
      box(g[0], g[1], 0.6, 3.9, 0.5, STL, 0.7, 0, T1);
      /* stairs down to the apron, and the air unit slung below */
      const t = at(l - 2.6),
        b = at(l - 9);
      bar(t[0] - ub * 2.3, t[1] + ua * 2.3, yy(l - 2.6), b[0] - ub * 2.3, b[1] + ua * 2.3, 0.2, 1, STL, 5, 0.22);
      const u = at(m * 0.6);
      box(u[0], u[1], 2.6, 1.7, 1.2, '#b9c0c3', yy(m * 0.6) - 1.4, 5, T1);
    };
    const deck = (pts, R, o2 = {}) => {
      /* an upper road: it climbs from the ground at its beginning, stays up, and comes down at the end */
      const half = o2.half ?? 13.5,
        top = o2.top ?? 6.2,
        w = walk(pts, R, 5),
        p = [],
        s = [],
        y = [],
        q = w.ab,
        L = w.L,
        /* an even slope, eased at the top */
        ease = (t) => (t < 0 ? 0 : t < 0.75 ? t / 0.875 : t < 1 ? 1 - ((1 - t) * (1 - t)) / 0.4375 : 1),
        up = (v) => GY + 0.1 + top * ease(Math.min(v, L - v) / (o2.ramp ?? 165));
      for (let i = 0; i < q.length; i++) {
        const n = i ? Math.max(1, Math.ceil((q[i][2] - q[i - 1][2]) / 12)) : 1;
        for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
          const t = i ? k / n : 0,
            A = q[Math.max(0, i - 1)],
            B = q[i],
            v = mix(A[2], B[2], t);
          p.push(W(mix(A[0], B[0], t), mix(A[1], B[1], t)));
          s.push(v);
          y.push(up(v));
        }
      }
      if (DRY) {
        A.wayP = { p, y };
        return;
      }
      let i = 0;
      const g = City.ribbon(p, half, () => y[i++], 1.25),
        m = new THREE.Mesh(g, deckMat());
      m.frustumCulled = !1;
      put(m);
      const cut = [0];
      for (let k = 1; k < p.length - 1; k++) if (s[k] - s[cut.at(-1)] > 34) cut.push(k);
      cut.push(p.length - 1);
      A.way = St.way(m, p, s, y, half, cut, {});
      WAYM.push(m);
      /* columns under it: a frame at every joint, which carries the spans on both sides, and one in between */
      const frame = (k, g) => {
        const c = LC(...p[k]),
          d = LC(...p[Math.max(0, k - 1)]),
          e = LC(...p[Math.min(p.length - 1, k + 1)]),
          l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1,
          ua = (e[0] - d[0]) / l,
          ub = (e[1] - d[1]) / l,
          h = y[k] - GY - 1.2;
        if (h < 2.2) return;
        grp(g + k);
        for (const t of [-half + 1.9, half - 1.9])
          box(c[0] - ub * t, c[1] + ua * t, 1.3, 1.3, h, '#aaa69c', 0, 2, Math.atan2(ub, ua));
        box(c[0], c[1], 1.5, half * 2 - 1.5, 0.9, '#a5a198', h - 0.6, 2, Math.atan2(ub, ua));
      };
      cut.forEach((k, i) => {
        if (!i || i === cut.length - 1) return;
        frame(k, 'q');
        if (i < cut.length - 2) frame((k + cut[i + 1]) >> 1, 'Q');
      });
    };
    const hangar = (h, wd, o2 = {}) => {
      /* its door looks along -a, the middle of the door is the origin */
      const a0 = 0,
        b = 0,
        dp = o2.dp ?? 118,
        ht = o2.ht ?? 31,
        n = 10,
        m = 9,
        roof = (u) => ht + 8.5 * (1 - u * u);
      grp('h' + h);
      for (let i = 0; i < n; i++) {
        const x = a0 + (dp * (i + 0.5)) / n;
        for (const s of [-1, 1])
          for (const y of [0, 1])
            box(x, b + (s * wd) / 2, dp / n, 0.45, ht / 2, y ? '#d3d8d9' : (o2.wall ?? '#9aa6ad'), (y * ht) / 2, 1);
      }
      for (let j = 0; j < m; j++) {
        const v0 = b - wd / 2 + (wd * j) / m,
          v1 = v0 + wd / m,
          v = (v0 + v1) / 2,
          r0 = roof((j / m) * 2 - 1),
          r1 = roof(((j + 1) / m) * 2 - 1),
          lo2 = Math.min(r0, r1);
        for (const y of [0, 1])
          box(
            a0 + dp,
            v,
            0.45,
            wd / m,
            y ? (r0 + r1) / 2 - ht / 2 : ht / 2,
            y ? '#d3d8d9' : '#9aa6ad',
            (y * ht) / 2,
            1,
          );
        /* doors in leaves of eighteen metres, three of them pushed aside */
        const open = h ? j > 2 && j < 6 : j > 3 && j < 7,
          d = open ? (j < 5 ? (h ? 2 : 3) : h ? 6 : 7) : j;
        box(
          a0 - 0.8 - (open ? 0.9 + (j % 2) : 0) * 0.9,
          b - wd / 2 + (wd * (d + 0.5)) / m,
          0.5,
          wd / m,
          ht - 4,
          j % 2 ? '#dde1e1' : '#d2d8d9',
          0,
          9,
        );
        /* the front above them, cut to the curve */
        box(a0, v, 1.2, wd / m, lo2 - ht + 4, '#eceeed', ht - 4, 0);
        bar(a0, v0, r0 - 0.9, a0, v1, r1 - 0.9, 1.2, '#eceeed', 0, 2.4);
        for (let i = 0; i < 8; i++)
          bar(
            a0 + (dp * (i + 0.5)) / 8,
            v0,
            r0,
            a0 + (dp * (i + 0.5)) / 8,
            v1,
            r1,
            dp / 8,
            j % 3 === 1 && i % 2 ? '#a9c0c9' : '#c5cbcd',
            j % 3 === 1 && i % 2 ? 3 : 6,
            0.4,
          );
        for (let i = 0; i <= 4; i++)
          bar(
            a0 + 2 + ((dp - 4) * i) / 4,
            v0,
            r0 - 1.1,
            a0 + 2 + ((dp - 4) * i) / 4,
            v1,
            r1 - 1.1,
            0.9,
            '#7b8589',
            0,
            1.7,
          );
      }
      for (let i = 0; i <= 4; i++)
        for (const s of [-1, 1]) box(a0 + 2 + ((dp - 4) * i) / 4, b + s * (wd / 2 - 1), 1, 1, ht - 0.6, '#7b8589', 0);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++)
          box(
            a0 + 2 + ((dp - 4) * (i + 1)) / 4,
            b - 55 + j * 36,
            2,
            2,
            0.3,
            '#fff2dc',
            roof((-55 + j * 36) / (wd / 2)) - 2.2,
            4,
          );
      for (let i = 0; i < 14; i++)
        box(
          a0 + 14 + ((i * 37) % 95),
          b + (i % 2 ? 1 : -1) * (60 + (i % 5) * 3),
          3 + (i % 3) * 2,
          2.4,
          1.6 + (i % 4) * 0.5,
          ['#c9a227', '#3f6d9a', '#c9cdce', '#9a4636'][i % 4],
          0,
        );
      box(a0 - 1.4, b, 0.3, 62, 6, o2.band ?? '#16305c', ht - 2.8, 0);
      soft(a0 + dp / 2, b, dp, wd, ht + 5);
    };
    const tank = (i, a, b, r = 21, ht = 15) => {
      const n = 24;
      grp('t' + i);
      for (let k = 0; k < n; k++) {
        const t = (k * TAU) / n,
          l = 2 * r * Math.tan(Math.PI / n) * 1.03;
        for (const y of [0, 1])
          box(a + Math.cos(t) * r, b + Math.sin(t) * r, 0.35, l, ht / 2, y ? '#eef0ef' : '#e6e9e8', (y * ht) / 2, 0, t);
        if (k < 9)
          bar(
            a + Math.cos(t) * (r + 0.7),
            b + Math.sin(t) * (r + 0.7),
            k * 1.7,
            a + Math.cos(t + TAU / n) * (r + 0.7),
            b + Math.sin(t + TAU / n) * (r + 0.7),
            (k + 1) * 1.7,
            0.8,
            '#8b9296',
            5,
            0.15,
          );
      }
      for (let k = 0; k < 6; k++)
        box(a, b, r * 2.02, r * 0.54, 0.4 + k * 0.03, '#e9ecea', ht + 0.02 * k, 0, (k * Math.PI) / 6);
      for (const [u, v, x, z] of [
        [0, 1, r * 3 - 1, 0.4],
        [0, -1, r * 3 - 1, 0.4],
        [1, 0, 0.4, r * 3.1],
        [-1, 0, 0.4, r * 3.1],
      ])
        box(a + u * r * 1.48, b + v * r * 1.57, x, z, 1.7, '#a9a59b', 0, 2);
      soft(a, b, r * 1.8, r * 1.8, ht);
    };
    const radar = (a, b) => {
      A.radar = [a, b];
      const v0 = LCt(a, b);
      A.radar = v0;
      grp('radar');
      for (let i = 0; i < 4; i++)
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const y0 = i * 5.5,
            k0 = mix(3.4, 2.2, i / 4),
            k1 = mix(3.4, 2.2, (i + 1) / 4);
          bar(a + u * k0, b + v * k0, y0, a + u * k1, b + v * k1, y0 + 5.5, 0.34, '#d8431c');
          bar(a + u * k0, b + v * k0, y0, a - v * k1, b + u * k1, y0 + 5.5, 0.16, '#efece4');
          bar(a + u * k1, b + v * k1, y0 + 5.5, a - v * k1, b + u * k1, y0 + 5.5, 0.18, '#efece4');
        }
      box(a, b, 6, 6, 0.5, '#cfd4d5', 22);
      box(a, b, 1.6, 1.6, 2, '#cfd4d5', 22.5);
      box(a + 9, b, 9, 6, 4, '#e2dfd6', 0, 1);
      lt(a, b, 27.5, '#ff2a14', 4, 1.6, 1);
    };
    /* long waves of white sheet over a hall, higher at a = 0: hs their crests, w the width of one, dp their length */
    const waves = (key, hs, w = 34.5, dp = 152, lo = 23.5) => {
      const n = 14;
      hs.forEach((H, k) => {
        const b = (k - (hs.length - 1) / 2) * w,
          e = w / 2 - 1.65;
        grp(key + k);
        const wave = (t) =>
          lo + (H - lo) * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.18 + 0.02) * Math.PI * 0.86), 1.25);
        let q = null;
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            a = mix(0, dp, t),
            y = wave(t);
          if (q) {
            bar(q[0], b, q[1], a, b, y, w - 1.5, i % 2 ? '#e9ecec' : '#e2e6e7', 6, 0.7);
            for (const v of [-e, e]) bar(q[0], b + v, q[1] - 0.9, a, b + v, y - 0.9, 0.7, '#c4cacc', 0, 1.3);
          }
          q = [a, y];
        }
        for (const a of [16, dp - 12])
          for (const v of [-e, e]) box(a, b + v, 0.9, 0.9, wave(a / dp) - 0.4, '#cfd4d5', 0, 0);
      });
    };
    const parking = (i, a0, a1, cb, lb = 100) => {
      const la = a1 - a0,
        n = 4,
        c = ['#b9b2a3', '#aeb0ad', '#c2b8a6', '#a9aaa6'][i % 4],
        k0 = DRY || (A.PARK ??= []).push([a0, a1, cb, lb, 'p' + i]);
      void k0;
      grp('p' + i);
      for (let l = 1; l <= 5; l++) {
        const y = l * 3.3;
        for (let u = 0; u < n; u++)
          for (const v of [-0.25, 0.25])
            box(a0 + (la * (u + 0.5)) / n, cb + v * lb, la / n, lb / 2, 0.45, c, y - 0.45, l === 5 ? 12 : 2);
        for (const v of [-1, 1]) {
          for (let u = 0; u < n; u++)
            box(a0 + (la * (u + 0.5)) / n, cb + (v * lb) / 2, la / n, 0.3, 1.45, c, y - 0.45, 2);
          for (let u = 0; u < 3; u++) box(v < 0 ? a0 : a1, cb + (u - 1) * (lb / 3), 0.3, lb / 3, 1.45, c, y - 0.45, 2);
        }
      }
      for (let u = 0; u <= 12; u++)
        for (const v of [-0.49, -0.17, 0.17, 0.49])
          box(a0 + 0.6 + ((la - 1.2) * u) / 12, cb + v * lb, 0.8, 0.8, 16.4, c, 0, 2);
      for (const [u, v] of [
        [0.02, -0.52],
        [0.98, 0.52],
      ]) {
        box(a0 + la * u, cb + v * lb, 7, 6, 21, '#d8d4c9', 0, 2);
        box(a0 + la * u, cb + v * lb + Math.sign(v) * 3.05, 4, 0.2, 18, '#7f98a4', 1.5, 3);
      }
      for (let u = 0; u < 5; u++) {
        const a = a0 + la * (0.1 + 0.2 * u);
        box(a, cb, 0.3, 0.3, 7, STL, 16.5);
        box(a, cb, 0.5, 2.4, 0.2, '#fff0d8', 23.4, 4);
        lt(a, cb, 23.3, '#ffe6c0', 9, 1.2);
      }
      soft(a0 + la / 2, cb, la, lb, 17.6);
    };
    /* the restaurant on crossed arches */
    const arches = () => {
      const ca = 0,
        cb = 0,
        n = 22;
      grp('arch');
      for (let k = 0; k < 3; k++) {
        const t = (k * Math.PI) / 3 + 0.26,
          S = 50,
          H = 41 - k * 1.7;
        let q = null;
        for (let i = 0; i <= n; i++) {
          const x = (i / n) * 2 - 1,
            y = H * (1 - Math.pow(Math.abs(x), 2.35)),
            r = S * x,
            P = [ca + Math.cos(t) * r, cb + Math.sin(t) * r, y];
          if (q)
            bar(
              q[0],
              q[1],
              q[2],
              P[0],
              P[1],
              P[2],
              mix(2.1, 3.4, Math.abs(x)),
              '#eef0ee',
              0,
              mix(1.7, 2.6, Math.abs(x)),
            );
          q = P;
        }
      }
      box(ca, cb, 7, 7, 17, '#e2e2dc', 0, 2);
      box(ca, cb, 7, 7, 17, '#e2e2dc', 0, 2, P2 / 2);
      const ring = (r, y, h, c, m, w, k = 24) => {
        for (let i = 0; i < k; i++) {
          const t = (i * TAU) / k,
            l = 2 * r * Math.tan(Math.PI / k) * 1.02;
          box(ca + Math.cos(t) * (r - w / 2), cb + Math.sin(t) * (r - w / 2), w, l, h, c, y, m, t);
        }
      };
      ring(8, 13.5, 1.2, '#d6d8d4', 0, 6);
      ring(14, 14.7, 1.2, '#dfe1dd', 0, 9);
      ring(18.5, 15.9, 0.9, '#eceeea', 0, 14);
      ring(18, 16.8, 3.6, '#9fb7c2', 3, 0.3);
      ring(19.2, 20.4, 1.1, '#eceeea', 0, 14);
      ring(12, 21.5, 1.2, '#dfe1dd', 6, 12);
      /* a pierced screen wall round the garden */
      for (let i = 0; i < 48; i++) {
        const t = (i * TAU) / 48;
        if (i % 12 < 2) continue;
        box(ca + Math.cos(t) * 40, cb + Math.sin(t) * 40, 0.5, 4.6, 3.4, '#ddd8cc', 0, 7, t);
      }
      soft(ca, cb, 38, 38, 22.5, 0);
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3 + 0.26;
        lt(ca + Math.cos(t) * 44, cb + Math.sin(t) * 44, 1, ['#7a5cff', '#3f8cff', '#ff5cc8'][i % 3], 26, 1.6);
      }
      lt(ca, cb, 42.5, '#ff2a14', 4, 1.7, 1);
    };
    /* a hollow shaft of eight sides: panels storey by storey, floors with a stair between them. r half its width, H its height */
    const shell = (r, H, c0, c1, m = 2, y0 = 0) => {
      const n = Math.round(H / 3.6),
        h = H / n,
        l = 2 * r * Math.tan(Math.PI / 8) * 1.02;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 8; k++) {
          const t = (k * Math.PI) / 4;
          box(Math.cos(t) * (r - 0.18), Math.sin(t) * (r - 0.18), 0.36, l, h, (i + k) & 1 ? c0 : c1, y0 + i * h, m, t);
        }
        box(0, 0, r * 1.75, r * 1.75, 0.22, '#a9a69d', y0 + i * h, 2);
        bar(-r * 0.5, -r * 0.4, y0 + i * h + 0.2, r * 0.5, -r * 0.4, y0 + (i + 1) * h, 1, '#8b8f90', 5, 0.18);
      }
    };
    /* a slim shaft between four white blades that open like a flower under the cab */
    const flower = () => {
      const ta = 0,
        tb = 0,
        /* half width of the blades at height t 0..1 */ bl = (t) =>
          mix(9.5, 5.6, Math.sin(Math.min(1, t * 1.25) * P2)) + 6.6 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2);
      grp('tower');
      shell(4.1, 75.2, '#d6d3c9', '#cbc8be', 2);
      for (let k = 0; k < 4; k++) {
        const t = k * P2 + P2 / 2,
          c = Math.cos(t),
          s = Math.sin(t);
        let q = null;
        for (let i = 0; i <= 14; i++) {
          const v = i / 14,
            r = bl(v),
            P = [ta + c * r, tb + s * r, v * 77];
          if (q) bar(q[0], q[1], q[2], P[0], P[1], P[2], 0.9, '#eff1f0', 0, 3.2);
          q = P;
          if (i % 2 === 0 && i && i < 13)
            bar(ta + c * 3.8, tb + s * 3.8, v * 77, P[0], P[1], v * 77, 0.5, '#d9dcdb', 0, 0.8);
        }
        /* glass strips of the lifts between the blades */
        const u = k * P2;
        for (let i = 0; i < 6; i++)
          box(ta + Math.cos(u) * 4.3, tb + Math.sin(u) * 4.3, 0.4, 3.4, 12, '#6f8a98', 1 + i * 12.2, 3, u);
      }
      cabin(81.5);
    };
    /* rooms, gallery and the cab of a control tower: its floor at H metres */
    const cabin = (H) => {
      const ta = 0,
        tb = 0,
        r0t = T0[4];
      const ring = (r, y, h, c, m, w, tilt = 0) => {
        for (let i = 0; i < 12; i++) {
          const t = (i * TAU) / 12,
            l = 2 * (r + Math.max(0, tilt)) * Math.tan(Math.PI / 12) * 1.01,
            cs = Math.cos(t),
            sn = Math.sin(t);
          if (tilt) bar(ta + cs * r, tb + sn * r, y, ta + cs * (r + tilt), tb + sn * (r + tilt), y + h, l, c, m, w);
          else box(ta + cs * (r - w / 2), tb + sn * (r - w / 2), w, l, h, c, y, m, t);
        }
      };
      /* rooms under the cab, the gallery, the cab itself: floor at H + 0.5 m */
      ring(7.4, H - 9, 0.7, '#e6e8e6', 0, 6);
      ring(7.2, H - 8.3, 3.4, '#7f98a4', 3, 0.3);
      ring(8.8, H - 4.9, 0.8, '#e6e8e6', 0, 8);
      ring(8.4, H - 4.1, 3.5, '#7f98a4', 3, 0.3);
      ring(11.4, H - 0.6, 0.6, '#eceeec', 0, 11);
      for (let i = 0; i < 24; i++) {
        const t = (i * TAU) / 24;
        box(ta + Math.cos(t) * 11.1, tb + Math.sin(t) * 11.1, 0.08, 0.08, 1.1, '#d8dcdc', H);
        bar(
          ta + Math.cos(t) * 11.1,
          tb + Math.sin(t) * 11.1,
          H + 1.1,
          ta + Math.cos(t + TAU / 24) * 11.1,
          tb + Math.sin(t + TAU / 24) * 11.1,
          H + 1.1,
          0.09,
          '#d8dcdc',
        );
      }
      ring(8.1, H, 1.25, '#dfe2e1', 0, 0.35);
      /* the frames between the leaning panes, the roof, what stands on it */
      for (let i = 0; i < 12; i++) {
        const t = ((i + 0.5) * TAU) / 12,
          c = Math.cos(t),
          s = Math.sin(t);
        bar(ta + c * 8.3, tb + s * 8.3, H + 1.2, ta + c * 9.5, tb + s * 9.5, H + 5.1, 0.16, '#30373b', 0, 0.22);
      }
      ring(10.4, H + 5.1, 0.5, '#eceeec', 0, 10.4);
      ring(9.6, H + 5.6, 0.7, '#dfe2e1', 0, 9.6);
      ring(5, H + 6.3, 1.6, '#cfd3d2', 1, 5);
      box(ta, tb, 0.35, 0.35, 11, '#d8dcdc', H + 7.9);
      box(ta + 3, tb - 2, 0.15, 0.15, 6, '#d8dcdc', H + 6.3);
      box(ta - 3, tb + 2.4, 0.15, 0.15, 5, '#d8dcdc', H + 6.3);
      for (let i = 0; i < 3; i++)
        box(ta, tb, 2.8 - i * 0.7, 2.8 - i * 0.7, 0.9, '#f2f4f3', H + 7.9 + i * 0.85, 0, i * 0.5);
      /* desks with screens all round, chairs, a stair head in the middle */
      for (let i = 0; i < 12; i++) {
        if (i % 6 === 5) continue;
        const t = (i * TAU) / 12,
          c = Math.cos(t),
          s = Math.sin(t);
        box(ta + c * 7, tb + s * 7, 1.1, 3.2, 0.82, '#4a5157', H, 0, t);
        for (const v of [-0.85, 0.05, 0.95])
          bar(
            ta + c * 7.25 - s * v,
            tb + s * 7.25 + c * v,
            H + 0.84,
            ta + c * 7.42 - s * v,
            tb + s * 7.42 + c * v,
            H + 1.36,
            0.8,
            '#0c1013',
            8,
            0.05,
          );
        if (i % 2 === 0) {
          box(ta + c * 5.7, tb + s * 5.7, 0.55, 0.55, 0.12, '#1c2023', H + 0.5, 0, t);
          bar(ta + c * 5.45, tb + s * 5.45, H + 0.6, ta + c * 5.36, tb + s * 5.36, H + 1.25, 0.5, '#1c2023', 0, 0.08);
          box(ta + c * 5.7, tb + s * 5.7, 0.09, 0.09, 0.5, '#6b7276', H);
        }
      }
      box(ta, tb, 2.6, 2.6, 1.15, '#8f979a', H, 0);
      box(ta, tb, 13.5, 13.5, 0.06, '#3a4046', H, 5);
      soft(ta, tb, 17, 17, H + 5.5, 0);
      soft(ta, tb, 24, 24, 12, H - 6);
      const [x, z] = W(...tp(ta + 3.6, tb + 3.2)),
        [a, b] = tp(ta, tb);
      A.tower = { x, y: GY + H + 1.85, z, a, b, H, r: r0t };
      lt(ta, tb, H + 19.5, '#ff2a14', 6, 2, 1);
      for (let i = 0; i < 4; i++)
        lt(ta + Math.cos(i * P2) * 10.6, tb + Math.sin(i * P2) * 10.6, H - 0.9, '#fff0d8', 7, 1);
    };
    /* letters ten metres high, in a row along +b, facing -a */
    const letters = (w = A.word, o2 = {}) => {
      const la = 0,
        H = o2.H ?? 10,
        T = 2,
        D = 2.4,
        c = '#f4f5f3',
        /* strokes in a unit box: from across, up to across, up */
        ST5 = {
          L: [
            [0, 0, 0, 1],
            [0, 0, 1, 0],
          ],
          A: [
            [0, 0, 0.42, 1],
            [1, 0, 0.58, 1],
            [0.2, 0.34, 0.8, 0.34],
          ],
          X: [
            [0, 0, 1, 1],
            [1, 0, 0, 1],
          ],
          H: [
            [0, 0, 0, 1],
            [1, 0, 1, 1],
            [0, 0.5, 1, 0.5],
          ],
          N: [
            [0, 0, 0, 1],
            [1, 0, 1, 1],
            [0, 1, 1, 0],
          ],
          D: [
            [0, 0, 0, 1],
            [0, 0, 0.6, 0],
            [0, 1, 0.6, 1],
            [0.6, 0, 1, 0.3],
            [1, 0.3, 1, 0.7],
            [1, 0.7, 0.6, 1],
          ],
          O: [
            [0, 0, 0, 1],
            [1, 0, 1, 1],
            [0, 0, 1, 0],
            [0, 1, 1, 1],
          ],
          T: [
            [0, 1, 1, 1],
            [0.5, 0, 0.5, 1],
          ],
          C: [
            [0, 0, 0, 1],
            [0, 0, 1, 0],
            [0, 1, 1, 1],
          ],
          Z: [
            [0, 0, 1, 0],
            [0, 1, 1, 1],
            [0, 0, 1, 1],
          ],
          E: [
            [0, 0, 0, 1],
            [0, 0, 1, 0],
            [0, 1, 1, 1],
            [0, 0.5, 0.8, 0.5],
          ],
          R: [
            [0, 0, 0, 1],
            [0, 1, 1, 1],
            [0, 0.5, 1, 0.5],
            [1, 0.5, 1, 1],
            [0.45, 0.5, 1, 0],
          ],
          Y: [
            [0, 1, 0.5, 0.45],
            [1, 1, 0.5, 0.45],
            [0.5, 0, 0.5, 0.45],
          ],
        },
        n = w.length;
      grp('word');
      box(la, (n * 10 - 4) / 2, 5, n * 10 + 4, 1, '#b7b2a6', 0, 2);
      [...w].forEach((k, i) => {
        const at = (x) => i * 10 + x * 6,
          up = (y) => 1 + T / 2 + y * (H - T);
        for (const [x0, y0, x1, y1] of ST5[k] || []) {
          if (x0 === x1) box(la, at(x0), D, T, (y1 - y0) * (H - T) + T, c, up(y0) - T / 2, 11);
          else if (y0 === y1)
            box(la, (at(x0) + at(x1)) / 2, D - 0.02, 6 * Math.abs(x1 - x0) + T, T, c, up(y0) - T / 2, 11);
          else {
            const l = Math.hypot((x1 - x0) * 6, (y1 - y0) * (H - T)),
              e = T / 2 / l;
            bar(
              la,
              at(x0 - (x1 - x0) * e),
              up(y0 - (y1 - y0) * e),
              la,
              at(x1 + (x1 - x0) * e),
              up(y1 + (y1 - y0) * e),
              D + 0.02,
              c,
              11,
              T,
            );
          }
        }
      });
      for (let i = 0; i < n * 2; i++) lt(la - 5, i * 5, 0.6, '#fff4e0', 10, 0.8);
    };
    /* what stands about at a cargo shed between a0 and a1 whose back wall is at 0 and whose apron side lies at b = 58 + ... */
    const goods = (i, a0, a1) => {
      const R = RNG(55 + i),
        b1 = 0;
      for (let k = 0; k < 16; k++) {
        const a = a0 + 8 + ((a1 - a0 - 16) * k) / 15;
        if (R() < 0.3) continue;
        grp('c' + i + '_' + k);
        const c = ['#dfe1e0', '#c9cdce', '#b5432e', '#2f5d8c', '#d9b13a'][(R() * 5) | 0];
        box(a, b1 - 8, 2.5, 13, 2.8, c, 1.2, 1);
        box(a, b1 - 6, 2.2, 9, 0.9, '#22262a', 0.2, 5);
        if (R() < 0.6) {
          box(a, b1 - 16.8, 2.4, 2.6, 2.7, ['#e8e8e6', '#2b4f7c', '#a3261e'][(R() * 3) | 0], 0.6);
          box(a, b1 - 18.2, 2.1, 0.2, 1.1, '#161c20', 2, 3);
        }
      }
      for (let k = 0; k < 26; k++) {
        grp('d' + i + '_' + k);
        const a = mix(a0 + 6, a1 - 6, R()),
          b = b1 + 64 + R() * 5;
        box(a, b, 3.1, 2.3, 1.6, ['#c7cdd0', '#aeb7bb', '#d8dbd9', '#8fa0a8'][(R() * 4) | 0], 0.55, 1);
        box(a, b, 3.3, 2.5, 0.3, '#3a4045', 0.25, 5);
      }
    };
    const loc = (r, s, k) => {
      const at = (d, v) => LC(r.a[0] + r.ux * d - r.uz * v, r.a[1] + r.uz * d + r.ux * v);
      grp('i' + k);
      for (let i = -9; i <= 9; i++) {
        const p = at(s, i * 2.3),
          q = at(s - Math.sign(s) * 1.5, i * 2.3);
        box(p[0], p[1], 0.12, 0.12, 2.6, '#e2571e', 0);
        bar(p[0], p[1], 2.6, q[0], q[1], 2.6, 0.1, '#e8e4dc');
        box(p[0], p[1], 0.9, 1.5, 0.08, '#e2571e', 2.6);
      }
      const h = at(s, 32);
      box(h[0], h[1], 5, 3.4, 2.8, '#e8e4dc', 0, 1);
    };
    /* nothing that stands up may stand on or beside another runway */
    const offRw = (r, d, v, m) => {
      const x = r.a[0] + r.ux * d - r.uz * v,
        z = r.a[1] + r.uz * d + r.ux * v;
      return RW.every((q) => {
        if (q === r) return true;
        const X = x - q.a[0],
          Z = z - q.a[1],
          u = X * q.ux + Z * q.uz;
        return u < -m * 2 || u > q.L + m * 2 || Math.abs(Z * q.ux - X * q.uz) > q.W / 2 + m;
      });
    };
    const slope = (r, end, sd0, k) => {
      const d = end ? r.L - 330 : 330,
        sd = [sd0, -sd0, sd0 * 1.3, -sd0 * 1.3].find((v) => offRw(r, d, v, 62));
      if (!sd) return;
      const p = LC(r.a[0] + r.ux * d - r.uz * sd, r.a[1] + r.uz * d + r.ux * sd);
      grp('s' + k);
      for (let i = 0; i < 6; i++) box(p[0], p[1], 0.55, 0.55, 2.9, i % 2 ? '#efece4' : '#d8431c', i * 2.9);
      for (const y of [4.6, 9.2, 13.8]) box(p[0] + (end ? 0.5 : -0.5), p[1], 0.4, 3, 0.5, '#efece4', y);
      box(p[0] + 4, p[1] + 3, 4, 3, 2.8, '#e8e4dc', 0, 1);
      lt(p[0], p[1], 17.8, '#ff2a14', 3, 1.3, 1);
    };
    const wall = (r, d, wd, k) => {
      const at = (e, v) => LC(r.a[0] + r.ux * e - r.uz * v, r.a[1] + r.uz * e + r.ux * v);
      grp('b' + k);
      const m = Math.round(wd / 4);
      for (let i = 0; i < m; i++) {
        const v = -wd / 2 + (i + 0.5) * 4,
          p = at(d, v),
          q = at(d + Math.sign(d) * 1.9, v);
        bar(q[0], q[1], 0, p[0], p[1], 0.1, 0.12, STL);
        for (let j = 0; j < 4; j++) {
          const e = at(d + Math.sign(d) * (0.35 * j), v),
            f = at(d + Math.sign(d) * (0.35 * j + 0.75), v);
          bar(e[0], e[1], 0.35 + j * 0.85, f[0], f[1], 1 + j * 0.85, 3.96, j % 2 ? '#e4e6e4' : '#d5532a', 0, 0.08);
        }
      }
    };

    /* everything the plan need not think of: bridges at the stands, aerials, masts, lamps, approach lights, wind socks */
    const steelAuto = function* () {
      let k = 0;
      for (const s of STD) {
        if (s.nobridge || !s.gap) continue;
        grp('j' + s.n);
        bridge(s, s.gap, 0);
        if (s.w && s.gap > 12) {
          grp('J' + s.n);
          bridge(s, s.gap, 1);
        }
        /* the display that guides the captain in */
        grp('y' + s.n);
        box(s.a + s.da * (s.gap - 0.5), s.b + s.db * (s.gap - 0.5), 0.3, 1.5, 1.9, DRK, 6.4, 8, Math.atan2(s.db, s.da));
        if (++k % 14 === 0) {
          part({ near: 5000 });
          yield;
        }
      }
      part({ near: 6500 });
      yield;
      RW.forEach((r, i) => {
        loc(r, r.L + 168, i * 2);
        loc(r, -165, i * 2 + 1);
        for (const e of [0, 1]) {
          slope(r, e, r.gs ?? 128, i * 2 + e);
          if (r.wall !== 0) wall(r, e ? r.L + 118 : -118, 76, i * 2 + e);
        }
      });
      part({ near: 6500 });
      yield;
      FLOODS();
      part({ near: 4500 });
      yield;
      let n = 0;
      for (const [a, b, h, t, two] of LAMP) {
        grp('l' + n++);
        box(a, b, 0.2, 0.2, h, '#868d90', 0);
        for (const s of two ? [-1, 1] : [1]) {
          const x = Math.cos(t) * s,
            z = Math.sin(t) * s;
          bar(a, b, h, a + x * 2.4, b + z * 2.4, h + 0.5, 0.12, '#868d90');
          box(a + x * 2.7, b + z * 2.7, 1, 0.4, 0.14, '#ffe2b4', h + 0.42, 4, t);
          lt(a + x * 2.7, b + z * 2.7, h + 0.3, '#ffd9a4', 11, 1.1);
        }
      }
      part({ near: 9000 });
      yield;
      for (const r of RW)
        for (const e of [0, 1]) {
          const c = e ? [r.b, 1] : [r.a, -1],
            N = r.app[e];
          for (let i = 4; i <= N; i++) {
            const d = i * 30 * c[1],
              x = c[0][0] + r.ux * d,
              z = c[0][1] + r.uz * d,
              wet = City.cls(x, z) === 0 || r.wet,
              p = LC(x, z),
              t = Math.atan2(r.ux * rx + r.uz * rz, r.ux * ux + r.uz * uz),
              w = i === 10 ? 32 : 4.6;
            if (!offRw(r, e ? r.L + i * 30 : -i * 30, 0, 8)) continue;
            grp('a' + r.n + e + i);
            for (const v of i === 10 ? [-12, 0, 12] : [0])
              box(
                p[0] - Math.sin(t) * v,
                p[1] + Math.cos(t) * v,
                wet ? 0.8 : 0.16,
                wet ? 0.8 : 0.16,
                wet ? 9 : 1.1,
                wet ? '#8f8c86' : '#d9762c',
                wet ? -8 : 0,
                wet ? 2 : 0,
                t,
              );
            if (wet) box(p[0] - Math.cos(t) * 15, p[1] - Math.sin(t) * 15, 30, 1.4, 0.25, '#9a978f', 0.7, 2, t);
            box(p[0], p[1], 0.14, w, 0.14, '#d9762c', 1.1, 0, t);
          }
        }
      A.sock = [];
      for (const r of RW)
        for (const e of [0, 1]) {
          const d = e ? r.L - 330 : 330,
            v = [e ? 78 : -78, e ? -78 : 78].find((v) => offRw(r, d, v, 46));
          if (!v) continue;
          const p = LC(r.a[0] + r.ux * d - r.uz * v, r.a[1] + r.uz * d + r.ux * v);
          grp('n' + r.n + e);
          box(p[0], p[1], 0.18, 0.18, 6.4, '#e8e8e4', 0);
          for (let i = 0; i < 5; i++)
            bar(
              p[0] + i * 0.72,
              p[1] + i * 0.55,
              6.1 - i * 0.13,
              p[0] + (i + 1) * 0.72,
              p[1] + (i + 1) * 0.55,
              5.97 - i * 0.13,
              1 - i * 0.13,
              i % 2 ? '#f4f1ea' : '#e4501e',
              0,
              1 - i * 0.13,
            );
        }

      part();
    };
    const FLOODS = () => {
      FLOOD.forEach(([a, b, y, h, da, db], i) => {
        grp('f' + i);
        const t = Math.atan2(db, da),
          l = Math.hypot(da, db),
          ca = da / l,
          cb = db / l;
        box(a, b, y ? 0.35 : 0.55, y ? 0.35 : 0.55, h, '#9aa1a4', y, 0, t);
        box(a + ca * 0.3, b + cb * 0.3, 0.3, 4.6, 0.3, '#7d8589', y + h, 0, t);
        for (const v of [-1.7, -0.6, 0.6, 1.7])
          box(a + ca * 0.6 - cb * v, b + cb * 0.6 + ca * v, 0.5, 0.9, 0.6, '#fff4e2', y + h - 0.5, 4, t);
        lt(a + ca * 0.9, b + cb * 0.9, y + h - 0.2, '#fff1da', 42, 1.7);
      });
    };
    /* street lamps: a, b, height, the way the arm points, two: both ways */
    const LAMP = [],
      lamp = (a, b, h = 11, t = P2, two = 1) => {
        LAMP.push([a, b, h, t, two]);
        pool(a, b, h > 9 ? 36 : 24);
      };
    /* panes of the cab: clear, with a little sky in them */
    const panes = () => {
      if (!A.tower) return;
      const P = [],
        N = [],
        I = [],
        r0 = 8.25,
        r1 = 9.45,
        { a, b, H, r } = A.tower;
      for (let i = 0; i < 12; i++) {
        const o2 = P.length / 3,
          t0 = ((i - 0.5) * TAU) / 12 + r,
          t1 = ((i + 0.5) * TAU) / 12 + r,
          tm = (i * TAU) / 12 + r;
        for (const [t, r, y] of [
          [t0, r0, H + 1.25],
          [t1, r0, H + 1.25],
          [t1, r1, H + 5.1],
          [t0, r1, H + 5.1],
        ]) {
          const p = W(a + (Math.cos(t) * r) / Math.cos(Math.PI / 12), b + (Math.sin(t) * r) / Math.cos(Math.PI / 12));
          P.push(p[0], GY + y, p[1]);
          const n = [ux * Math.cos(tm) + rx * Math.sin(tm), uz * Math.cos(tm) + rz * Math.sin(tm)];
          N.push(n[0] * 0.955, -0.296, n[1] * 0.955);
        }
        I.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setIndex(I);
      const m = new THREE.Mesh(g, paneMat());
      m.renderOrder = 6;
      m.frustumCulled = !1;
      put(m);
      A.pane = m;
    };
    let PK = [];
    const parkPlan = () => {
      const L = (PK = STD.filter((s) => s.used));
      const ex = P.guests || [];
      for (const q of ex) L.push({ ...q, used: 1, L: 65, hw: 36, n: 'H', ...q });
      A.nPark = L.length;
      for (const s of L) s.T = typeOf(s);
    };
    const parked = () => {
      A.planes.length = 0;
      for (const s of PK) {
        const J = Ax.jet(s.T),
          p = W(s.a - s.da * J.nose, s.b - s.db * J.nose),
          h = Math.atan2(ux * s.da + rx * s.db, -(uz * s.da + rz * s.db)),
          x = p[0],
          z = p[1],
          /* two sheds in three belong to the freight line */
          lv = s.cargo && hashI(s.a | 0, 5) < 0.7 ? 3 : [0, 1, 2, 3, 4, 5, 12, 13, 14, 16, 17][((s.liv ?? 0) + (hashI(s.b | 0, 6) < 0.5 ? 6 : 0)) % 11];
        A.planes.push({
          ax: 1,
          T: s.T,
          lv: lv === 3 && !s.cargo ? 0 : lv,
          sd: hashI(s.a | 0, s.b | 0, 4),
          x,
          z,
          y: GY + J.up,
          h,
          q: new THREE.Quaternion().setFromEuler(jE.set(0, -h, 0)),
          vx: 0,
          vy: 0,
          vz: 0,
          pi: 0,
          fl: 0,
          ge: 1,
          on: 1,
          o: null,
          st: s,
        });
      }
    };
    const PUTS = [],
      FOLK = [],
      /* one vehicle of a kind, standing: t the way it looks (from a towards b), c colour, y height */
      thing = (k, a, b, t = 0, c, y = 0) => PUTS.push([k, a, b, t, c, y]),
      FLEET = (A.FLEET = {}) /* kind -> { m mesh, n used, list of { x, z, h, y, ... } } */,
      want = {}; /* kind -> [[a, b, heading in the field's axes, colour, height]] */
    const place = (k, a, b, t, c, y = 0) => (want[k] ??= []).push([a, b, t, c, y]);
    const CREW = (A.CREW = []); /* a, b, way, what they do: 0 stand, 1 work, 2 wave the wands, 3 walk */
    const equip = () => {
      const R = RNG(61),
        lv = () => LIVERY[(R() * LIVERY.length) | 0],
        pick = (c) => c[(R() * c.length) | 0];
      for (const s of STD) {
        const t = Math.atan2(s.db, s.da),
          /* x ahead of the nose wheel, y to the left of the aircraft */
          P = (x, y) => [s.a + s.da * x + s.db * y, s.b + s.db * x - s.da * y],
          put = (k, x, y, r, c = lv(), h = 0) => {
            const p = P(x, y);
            place(k, p[0], p[1], t + r, c, h);
          },
          man = (x, y, r, w) => {
            const p = P(x, y);
            CREW.push([p[0], p[1], t + r, w, hashI(p[0] * 7, p[1] * 7)]);
          };
        if (s.mine) {
          /* what the captain sees: a man with wands ahead, the tractor at the nose, a power unit */
          put('tug', 10.4, 0, Math.PI, '#e8eaea');
          want.tug.mine = want.tug.length - 1;
          put('gpu', 3, 6.5, 0.3, '#f0c02a');
          man(9.5, -5, Math.PI, 0);
          CREW.mine = CREW.length - 1;
          man(-3, 11, 2.2, 1);
          put('van', 2, -22, 1.5);
          for (const v of [-34, 34]) put('cone', -38, v, 0);
          continue;
        }
        if (s.home) continue;
        if (!s.used) {
          /* an empty stand still has its things in the boxes beside it */
          const e = s.hw * 0.76;
          if (R() < 0.7) put('belt', -6, e * pick([-1, 1]), 0.1);
          if (R() < 0.8)
            for (let i = 0, n = 2 + ((R() * 4) | 0); i < n; i++)
              put('dolly', 2 - i * 4.1, s.w ? e : -e, 0, pick(['#c9d0d3', '#e2e5e5', '#9fb0b8']));
          if (R() < 0.5) put('gpu', 1, -e, 0.2);
          if (R() < 0.35) put('van', -11, -e, 0);
          continue;
        }
        const W0 = s.w,
          q = W0 ? 1 : 0.62;
        /* right side: caterer, loaders, baggage; under the wing the tanker; left: power, a van */
        if (R() < 0.72) put('cater', W0 ? -1.6 : 0.6, -(3 * q + 4.9), Math.PI * 0.5, '#e8eaea');
        if (W0) {
          if (R() < 0.85) put('load', -13.5, -8.4, -P2, lv());
          if (R() < 0.75) put('load', -39, -8.2, -P2, lv());
          for (let i = 0, n = 3 + ((R() * 3) | 0); i < n; i++)
            put('dolly', -11.5 - (i % 2) * 1, -15.5 - i * 4.1, P2, pick(['#c9d0d3', '#e2e5e5', '#9fb0b8']));
          if (R() < 0.7) put('dolly', -39, -15.8, P2, '#d9dcdc');
        } else {
          put('belt', -6.6, -6.4, -P2, lv());
          if (R() < 0.8) put('belt', -24, -6.2, -P2, lv());
        }
        if (R() < 0.8) put('bags', W0 ? -44 : -22.5, W0 ? -19 : -13.5, W0 ? P2 : 0.12, lv());
        if (R() < 0.55) put('fuel', -23 * q + 1, -16 * q - (W0 ? 0 : 2), Math.PI, lv());
        if (R() < 0.7) put('gpu', 3.4, 4.2, 0.2 + R() * 0.4, lv());
        if (R() < 0.55) put('tug', W0 ? 9.6 : 7.4, 0, Math.PI, '#e8eaea');
        if (R() < 0.5) put('van', -4, 13 * q + 5, 0.4 * R(), '#e8eaea');
        for (const v of [-1, 1]) {
          put('cone', -22 * q - 15 * q, v * 32.5 * q, 0);
          if (W0) put('cone', -18, v * 9.6, 0);
        }
        man(W0 ? -10 : -8, -(W0 ? 11.4 : 9.6), R() * 6, 1);
        man(W0 ? -14 : -5, -(W0 ? 12 : 10.2), R() * 6, 1);
        if (R() < 0.6) man(4.4, 2.6, 2.6, 0);
        if (R() < 0.5) man(-23 * q + 5, -(13 * q + 1.4), 1.4, 1);
        if (R() < 0.4) man(-30 * q, -13, 0.4, 3);
      }
      /* cars on top of the car parks, and whatever the plan has put somewhere */
      const col = () => PAINT[(R() * PAINT.length) | 0];
      for (const [a0, a1, cb, lb, , y = 16.5] of A.PARK || [])
        for (let r = 0; r < 6; r++)
          for (let a = a0 + 6; a < a1 - 5; a += 2.75) {
            if (
              R() < 0.3 ||
              Math.abs(((a - a0) / (a1 - a0)) * 5 - Math.round(((a - a0) / (a1 - a0)) * 5 - 0.5) - 0.5) < 0.02
            )
              continue;
            place('car', a, cb + [-46.4, -30.6, -25, 25, 30.6, 46.4][r] * (lb / 100), P2 * (r % 2 ? 1 : -1), col(), y);
          }
      for (const q of FOLK) CREW.push(q);
      for (const q of PUTS) place(q[0], q[1], q[2], q[3], q[4] ?? (q[0] === 'car' ? col() : lv()), q[5] || 0);
    };
    const machines = () => {
      for (const k of Object.keys(KIND)) {
        const g = geoOf(k)[0],
          L = want[k] || [],
          extra = A.roll?.[k] || 0,
          n = L.length + extra;
        if (!n) continue;
        const m = new THREE.InstancedMesh(g, smat(1), n),
          f = (FLEET[k] = {
            m,
            near: g,
            far: geoOf(k)[1],
            k,
            n: L.length,
            len: KIND[k][0],
            w: KIND[k][1],
            h: KIND[k][2],
            L: [],
          });
        L.forEach(([a, b, t, c, y], i) => {
          const p = W(a, b),
            h = t + ANG; /* turn of local x in the world, from x towards z */
          f.L.push({ x: p[0], z: p[1], y: GY + y, t: h, i, k, on: 1 });
          m.setMatrixAt(i, jM.makeRotationY(-h).setPosition(p[0], GY + y, p[1]));
          m.setColorAt(i, COL(c || '#fff'));
        });
        if (!L.length) m.setColorAt(0, COL('#fff'));
        m.count = L.length;
        m.frustumCulled = !1;
        put(m);
      }
    };
    /* people of the ground crew: vests, ear defenders, some with wands. Small figures whose arms the card moves */
    const crew = () => {
      const n = CREW.length;
      if (!n) return;
      const m = new THREE.InstancedMesh(crewGeo(), crewMat(), n);
      const c = new THREE.Color();
      CREW.forEach(([a, b, t, w, r], i) => {
        const p = W(a, b);
        m.setMatrixAt(i, jM.makeRotationY(-(t + ANG)).setPosition(p[0], GY, p[1]));
        m.setColorAt(i, c.setRGB(w / 4, r, 0));
      });
      m.frustumCulled = !1;
      put(m);
      A.crewM = m;
    };
    const dish = () => {
      if (!A.radar) return;
      const m = (A.dish = put(new THREE.InstancedMesh(dishGeo(), smat(1), 1)));
      m.setColorAt(0, COL('#fff'));
      m.userData.p = W(...A.radar);
      m.frustumCulled = !1;
    };
    /* near the camera they are the real people of folk.js: its fire crew, their coats dyed orange or yellow */
    let wav = -1;
    A.crewNear = () => {
      const F = Fk.CH?.[12];
      if (!Fk.on || !F) return;
      if (!A.crewM?.visible) return;
      dye(F);
      const cam = G.cam.position;
      let n = 0;
      for (const c of CREW) {
        const r = c.run && c.q,
          p = (c.p ??= W(c[0], c[1])),
          x = r ? r.x : p[0],
          z = r ? r.z : p[1],
          dx = x - cam.x,
          dy = GY - cam.y,
          dz = z - cam.z,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > 120 || n > 40) continue;
        n++;
        const t = c[2] + ANG,
          ux2 = r ? r.ux : Math.cos(t),
          uz2 = r ? r.uz : Math.sin(t),
          w = c === CREW[CREW.mine] && wav > 0 ? 2 : c[3],
          sd = 6 + c[4],
          on2 = r && c.run < 11;
        jQ.setFromAxisAngle(jUp, Math.atan2(ux2, uz2));
        Fk.put(
          x,
          GY,
          z,
          jQ,
          sd,
          on2 ? c.run * 1.5 : 0,
          on2 ? 2 : 0,
          w === 2 ? 'wave' : w === 1 ? 'talk' : 0,
          w === 2 ? 1 : w === 1 ? 0.7 : 0,
          w === 1 && c[4] > 0.6 ? 0.35 : 0,
          0,
          w === 1 ? -0.2 : 0,
          0,
          null,
          0,
          d,
          G.t,
        );
      }
    };
    /* ================= aircraft that come and go ================= */
    /* Each has a stand of its own. Its life is a circle of legs, every leg a line on the ground with a highest speed for each of its points:
       in (approach, landing, taxi to the stand), gate, push (tail first), out (taxi, holding point, take-off), away. */
    const TR = A.P,
      own = RW.map(() => null) /* who has the runway */,
      alley = new Map() /* taxilane -> who is in it */,
      TD0 = 400 /* they touch down this far behind the threshold */,
      free = (p, but) => {
        for (let i = 0; i < own.length; i++) if (own[i] === p && i !== but) own[i] = null;
      };
    A.T = TR;
    /* highest speed at every point: gentle in bends, and early enough down for what comes next */
    const pace = (P, o) => {
      const n = P.n,
        X = P.X,
        v = (P.v = new Float32Array(n)),
        ab = P.ab;
      for (let i = 0; i < n; i++) {
        let c = 13.5;
        if (i && i < n - 1) {
          const a = ab[i - 1],
            b = ab[i],
            d = ab[i + 1],
            t0 = Math.atan2(b[1] - a[1], b[0] - a[0]);
          let dt = Math.atan2(d[1] - b[1], d[0] - b[0]) - t0;
          dt -= Math.round(dt / TAU) * TAU;
          const l = (d[2] - a[2]) / 2;
          if (Math.abs(dt) > 0.004) c = Math.min(c, Math.max(3.6, Math.sqrt((0.75 * l) / Math.abs(dt))));
          if (o.fast && X[i * 3 + 2] < o.fast) c = Math.sqrt((1.1 * l) / Math.max(1e-3, Math.abs(dt)));
        }
        if (o.fast && X[i * 3 + 2] < o.fast) c = Math.min(c, 74);
        v[i] = c;
      }
      if (o.stop) v[n - 1] = 0.25;
      for (let i = n - 2; i >= 0; i--) {
        const l = X[i * 3 + 5] - X[i * 3 + 2],
          a = o.fast && X[i * 3 + 2] < o.fast ? 1.9 : 0.42;
        v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * a * l));
      }
      return P;
    };
    const sAt = (P, f) => {
      for (const q of P.ab) if (f(q[0], q[1], q[2])) return q[2];
      return P.L;
    };
    /* no corners on a straight line */
    const simp = (pts, R) => {
      const p = [pts[0]],
        r = [];
      for (let i = 1; i < pts.length - 1; i++) {
        const a = p.at(-1),
          b = pts[i],
          c = pts[i + 1],
          l0 = Math.hypot(b[0] - a[0], b[1] - a[1]),
          l1 = Math.hypot(c[0] - b[0], c[1] - b[1]);
        if (
          l0 < 1 ||
          l1 < 1 ||
          Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.01 * l0 * l1
        )
          continue;
        p.push(b);
        r.push(R[i - 1]);
      }
      p.push(pts.at(-1));
      return [p, r];
    };
    /* where a way crosses runways: [begins, ends, which], in order */
    const crossings = (w, s0, s1, not) => {
      const o = [];
      for (let r = 0; r < RW.length; r++) {
        let q = null;
        for (const [a, b, s] of w.ab) {
          if (s < s0 || s > s1) continue;
          const [u, t] = rq(r, a, b),
            ins = Math.abs(t) < HD + 2 && u > -60 && u < RW[r].L + 60;
          if (ins && !q) o.push((q = [s - 6, s, r]));
          else if (ins) q[1] = s;
          else q = null;
        }
      }
      /* he only runs beside it: no matter */
      return o
        .filter(
          (q) => q[2] !== not && w.ab.some(([a, b, s]) => s >= q[0] && s <= q[1] && Math.abs(rq(q[2], a, b)[1]) < 30),
        )
        .sort((x, y) => x[0] - y[0]);
    };
    const legs = (s, ra, rd2) => {
      if (!s.J) return null;
      const nose = [s.a, s.b],
        tl0 = s.w ? 78 : 52,
        Rj = s.w ? 45 : 34;
      let out = null,
        inn = null,
        X = null;
      for (const e of A.ents) {
        if (e.r !== rd2 || e.e) continue;
        const q = route(s.J, [e.a, e.b], null, s.lane);
        if (q && (!out || q.c < out.c)) ((out = q), (out.e = e));
      }
      if (!out || out.pts.length < 2) return ((A.why = 'out'), null);
      const d0 = [out.pts[1][0] - s.J[0], out.pts[1][1] - s.J[1]],
        l0 = Math.hypot(...d0);
      d0[0] /= l0;
      d0[1] /= l0;
      /* is there room behind him to be pushed back into? */
      if (s.jl) {
        const f = d0[0] * s.jd[0] + d0[1] * s.jd[1];
        if (Math.abs(f) > 0.9 && (f > 0 ? s.jl[0] : s.jl[1]) < tl0 - 26) return ((A.why = 'tail'), null);
      }
      for (const x of A.exits) {
        if (x.r !== ra || x.f < 0 || x.s < (s.w ? 1450 : 1200)) continue;
        const p = x.p[3],
          l = Math.hypot(p[0] - x.p[2][0], p[1] - x.p[2][1]),
          q = route(p, s.J, [(p[0] - x.p[2][0]) / l, (p[1] - x.p[2][1]) / l], s.lane);
        if (!q) continue;
        q.c += Math.abs(x.s - 1700) * 0.6;
        if (!inn || q.c < inn.c) ((inn = q), (X = x));
      }
      if (!inn) return ((A.why = 'in'), null);
      const tail = [s.J[0] - d0[0] * tl0, s.J[1] - d0[1] * tl0],
        Ri = RW[ra],
        [ip, ir] = simp([rp(ra, -15500), X.p[1], X.p[2], ...inn.pts, nose], [600, X.R[1], 48, ...inn.R, Rj]),
        IN = pace(walk(ip, ir), { fast: 15500 + X.s + 420, stop: 1 }),
        PU = walk([nose, s.J, tail], Rj, 4),
        Ro = RW[rd2],
        [op, or] = simp([tail, ...out.pts.slice(1), rp(rd2, out.e.s + 22000)], [...out.R, 66]),
        OUT = pace(walk(op, or), {});
      void Ri;
      void Ro;
      IN.off = sAt(IN, (a, b, q) => q > 15500 + 200 && Math.abs(rq(ra, a, b)[1]) > 62);
      const inLane = (a, b) => {
        for (const w of NET)
          if (w.n === s.lane)
            for (let i = 0; i < w.p.length - 1; i++) {
              const [p, q] = [w.p[i], w.p[i + 1]],
                l = Math.hypot(q[0] - p[0], q[1] - p[1]),
                x = ((a - p[0]) * (q[0] - p[0]) + (b - p[1]) * (q[1] - p[1])) / l,
                y = Math.abs(-(a - p[0]) * (q[1] - p[1]) + (b - p[1]) * (q[0] - p[0])) / l;
              if (x > -40 && x < l + 40 && y < 40) return !0;
            }
        return !1;
      };
      IN.lock = sAt(IN, (a, b, q) => q > IN.off + 20 && inLane(a, b));
      OUT.free = sAt(OUT, (a, b, q) => q > 60 && !inLane(a, b));
      OUT.line = sAt(
        OUT,
        (a, b, q) => q > 60 && Math.abs(rq(rd2, a, b)[1]) < 0.5 && Math.abs(rq(rd2, a, b)[0] - out.e.s) < 90,
      );
      let h = OUT.line;
      for (const [a, b, q] of OUT.ab) if (q < OUT.line) h = Math.abs(rq(rd2, a, b)[1]) < HD + 2 ? h : q + 12;
      OUT.hold = Math.min(h, OUT.line - 60);
      IN.X2 = crossings(IN, IN.off, 1e9, ra);
      OUT.X2 = crossings(OUT, 0, OUT.hold - 5, -1);
      PU.X2 = [];
      return { s, ra, rd: rd2, r: ra, IN, PU, OUT, key: s.lane, w: s.w };
    };
    /* whose stands: some of each kind, not many on one lane */
    const HOME = [];
    const crewOf = function* () {
      if (HOME.length || !P.use) return;
      const R = RNG(P.seed ?? 77),
        l = STD.filter((s) => !s.mine && !s.cargo && !s.nohome && s.J && s.lane),
        n = {},
        want = P.flights ?? 10;
      l.forEach((s) => (s.ord = R()));
      l.sort((x, y) => x.ord - y.ord);
      for (const s of l) {
        if (HOME.length >= want) break;
        const w = l.length < want * 3 ? 3 : 2;
        if ((n[s.lane] || 0) >= w || (s.w && HOME.filter((q) => q.w).length > want * 0.6)) continue;
        /* the pair of runways nearest to him, as long as not everybody wants the same */
        const pr = P.use.arr
          .map((r, i) => [r, P.use.dep[i % P.use.dep.length], Math.abs(rq(r, s.a, s.b)[1])])
          .filter((q) => HOME.filter((h) => h.g.ra === q[0]).length < want / P.use.arr.length);
        pr.sort((x, y) => x[2] - y[2]);
        const g = pr.length ? legs(s, pr[0][0], pr[0][1]) : null;
        yield;
        if (!g) continue;
        n[s.lane] = (n[s.lane] || 0) + 1;
        s.home = 1;
        s.used = 0;
        s.g = g;
        HOME.push(s);
      }
      A.stat.homes = HOME.length;
    };
    const traffic = () => {
      TR.length = 0;
      HOME.forEach((s, i) => {
        s.T = typeOf(s);
        const g = s.g,
          J = Ax.jet(s.T);
        TR.push({
          ax: 1,
          i,
          g,
          r: g.ra,
          T: s.T,
          lv: 0,
          sd: 0,
          k: J.k,
          up: J.up,
          nz: J.nose,
          wb: J.wb,
          x: 0,
          y: 0,
          z: 0,
          a: 0,
          h: 0,
          pi: 0,
          ro: 0,
          q: new THREE.Quaternion(),
          v: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          w: 0,
          fl: 0,
          ge: 1,
          on: !0,
          o: null,
          i0: 0,
          i1: 0,
          ga: 0,
          bl: 0,
          b0: null,
          f: null,
          hit: 0,
          stk: 0,
        });
      });
    };
    /* everybody somewhere in his circle: some wait at the holding points, some roll, some are on their way in */
    const spread = () => {
      own.fill(null);
      alley.clear();
      const no = {},
        ni = {};
      TR.forEach((p, i) => {
        const g = p.g;
        let st = 'gate',
          s = 0;
        if (i % 5 !== 4) {
          if (i % 2 === 0) {
            const k = (no[g.rd] = (no[g.rd] ?? -1) + 1),
              q = g.OUT.hold - 6 - k * 125;
            if (q > g.OUT.free + 60) ((st = 'out'), (s = q));
          } else {
            const k = (ni[g.ra] = (ni[g.ra] ?? -1) + 1);
            if (k === 0) ((st = 'in'), (s = 15500 - 5200));
            else if (k === 1 && g.IN.off + 260 < g.IN.lock - 60) ((st = 'in'), (s = g.IN.off + 260));
          }
        }
        p.ga = p.hit = 0;
        p.o = null;
        p.lv = [0, 12, 1, 13, 2, 14, 4, 16, 5, 17][(p.i * 3 + 1) % 10];
        p.sd = (p.i * 0.37 + 0.2) % 1;
        go(p, st, s);
        p.v = st === 'in' ? (p.s < 15500 ? 72 : 9) : 0;
        if (st === 'gate') p.t = 30 - i * 9;
        p.ge = 1;
        p.fl = st === 'in' && p.s < 15500 ? 1 : st === 'out' ? 0.45 : 0;
      });
    };
    const tmpA = [0, 0],
      tmpB = [0, 0];
    /* point of a line at distance s; the pointer in o moves along with it */
    const on = (P, s, o, key, out) => {
      let i = o[key] | 0;
      const X = P.X,
        n = P.n;
      if (i > n - 2) i = 0;
      while (i > 0 && X[i * 3 + 2] > s) i--;
      while (i < n - 2 && X[i * 3 + 5] < s) i++;
      o[key] = i;
      const j = i * 3,
        t = (s - X[j + 2]) / (X[j + 5] - X[j + 2]);
      out[0] = X[j] + (X[j + 3] - X[j]) * t;
      out[1] = X[j + 1] + (X[j + 4] - X[j + 1]) * t;
      return i;
    };
    /* does the player need runway r: he stands on it, or is lined up with it */
    const mine = (r) => {
      /* the crash laboratory stands on the first runway */
      if (typeof Ct !== 'undefined' && Ct.on) return r === 0;
      if (!S.alive) return !1;
      const R = RW[r],
        dx = S.pos.x - R.cx,
        dz = S.pos.z - R.cz,
        s = dx * R.ux + dz * R.uz,
        t = Math.abs(-dx * R.uz + dz * R.ux),
        h = S.pos.y - GY;
      if (h < 60 && t < 110 && Math.abs(s) < R.L / 2 + 250) return !0;
      if (h > 1100) return !1;
      const f = S.F.x * R.ux + S.F.z * R.uz,
        al = -Math.sign(f) * s - R.L / 2;
      return (
        Math.abs(f) > 0.93 &&
        al > -R.L &&
        al < 13000 &&
        t < 190 + Math.max(0, al) * 0.07 &&
        h < Math.max(0, al) * 0.11 + 320
      );
    };
    A.mine = mine;
    /* the player is set down on a runway: whoever stands, rolls or lands there, or crosses it, is gone before the picture is drawn */
    A.clear = () => {
      if (!S.alive || S.pos.y > GY + 60) return 0;
      let n = 0;
      for (let r = 0; r < RW.length; r++) {
        if (!mine(r)) continue;
        const R = RW[r];
        for (const p of TR) {
          if (!p.on || p.hit || p.st === 'gate' || p.st === 'push' || p.st === 'away' || p.y > GY + 150) continue;
          const dx = p.x - R.cx,
            dz = p.z - R.cz;
          if (Math.abs(-dx * R.uz + dz * R.ux) > 62 || Math.abs(dx * R.ux + dz * R.uz) > R.L / 2 + 700) continue;
          free(p, -1);
          alley.forEach((q, k) => q === p && alley.delete(k));
          p.w8 = 20 + n++ * 15;
          go(p, 'away');
        }
        own[r] = null;
      }
      return n;
    };
    /* is another aircraft on runway r, or about to land on it */
    A.busy = (r) => {
      if (own[r]) return !0;
      for (const p of TR) if (p.r === r && p.st === 'in' && p.s > 15500 - 3600 && p.s < p.g.IN.off) return !0;
      return !1;
    };
    const go = (p, st, s = 0) => {
      p.st = st;
      p.s = s;
      p.stk = 0;
      p.r = st === 'push' || st === 'out' ? p.g.rd : st === 'away' || st === 'in' ? p.g.ra : p.r;
      p.i0 = p.i1 = 0;
      p.on = st !== 'away';
      p.t = p.bl = 0;
      p.f = null;
    };
    /* one from fleet.js has come down the line far enough: from here on it is ours. What little it was off fades away */
    A.take = (p, f) => {
      const keep = [f.x, f.y, f.z, f.h, f.pi, f.ro];
      Object.assign(p, { lv: f.lv, sd: f.sd, fl: f.fl, ge: f.ge, ga: 0 });
      go(p, 'in', 15500 + f.s);
      p.v = f.v;
      set(p, 0);
      p.b0 = [keep[0] - p.x, keep[1] - p.y, keep[2] - p.z, keep[3] - p.a, keep[4] - p.pi, keep[5]];
      p.b0[3] -= Math.round(p.b0[3] / TAU) * TAU;
      p.bl = 1;
      set(p, 0);
    };
    /* it was struck: out of the circle, and nobody uses its runway before the wreck is gone */
    A.out = (p) => {
      if (p.st && p.g) {
        p.hit = 1;
        alley.forEach((o2, k) => o2 === p && alley.delete(k));
        free(p, p.y > GY + 60 ? -1 : p.r);
      } else p.on = 0;
      if (p.y > GY + 30) return;
      sweep(p.x, p.z, 24, 0, 0, 13, 1);
      flee(p.x, p.z, 90);
    };
    A.back = (p) => {
      if (!p.g) return void (p.on = 1);
      free(p, -1);
      p.hit = 0;
      p.w8 = 8;
      go(p, 'away');
    };
    /* before a moment is played again: all of them whole */
    A.mend = (but) => {
      for (const p of A.planes) if (p.o) ((p.o = null), (p.on = 1));
      for (const p of TR) if (p.o || p.hit) ((p.o = null), p === but ? (p.hit = 0) : A.back(p));
    };
    const seenBy = (x, y, z, r) => {
      const c = G.cam.position,
        dx = x - c.x,
        dy = y - c.y,
        dz = z - c.z,
        d = Math.hypot(dx, dy, dz);
      return d < r && dx * jD.x + dy * jD.y + dz * jD.z > d * 0.35;
    };
    /* nobody rolls where he will be pushed back to */
    const clearOf = (p) => {
      const [x, z] = W(...p.g.s.J);
      for (const q of TR)
        if (
          q !== p &&
          q.on &&
          q.y < GY + 12 &&
          q.st !== 'gate' &&
          (q.x - x) ** 2 + (q.z - z) ** 2 < (q.v > 1 ? 210 : 120) ** 2
        )
          return !1;
      return !0;
    };
    const stepT = (p, dt) => {
      const g = p.g,
        k = p.k,
        len = p.wb;
      p.t += dt;
      if (p.hit) return;
      if (p.st === 'away') {
        if (p.t > p.w8) {
          /* the next one for this stand is called; it comes in from far away and is handed over on the final */
          if (p.f && (p.f.to !== p || p.f.o || p.f.w > 0)) {
            p.f = null;
            p.w8 = p.t + 10;
          } else if (!p.f) {
            p.f = Ft.call(p);
            if (!p.f) p.w8 = p.t + 2;
          }
        }
        return;
      }
      if (p.st === 'gate') {
        p.v = 0;
        if (p.t > 20 + ((p.i * 37) % 30) && !alley.has(g.key) && clearOf(p)) {
          alley.set(g.key, p);
          go(p, 'push');
        }
        return;
      }
      if (p.st === 'push') {
        const L = g.PU.L - len;
        p.v += clamp((p.s > L - 6 ? 0.4 : 1.5) - p.v, -0.5 * dt, 0.25 * dt);
        p.s += p.v * dt;
        if (p.s >= L) {
          p.s = L;
          p.v = 0;
          if (p.t > L / 1.4 + 22) go(p, 'out', len);
          else p.done = 1;
        }
        return;
      }
      const P = p.st === 'in' ? g.IN : g.OUT;
      let v = 99,
        acc = 0.55,
        dec = 1;
      if (p.st === 'in') {
        const d = 15500 - p.s; /* metres to the threshold */
        if (p.ga) {
          v = 88;
          acc = 1.5;
          p.gy = (p.gy || 0) + dt * 9;
        } else {
          /* the player wants this runway, or something stands on it: go round */
          if (d > 900 && d < 5000 && (mine(p.r) || (own[p.r] && own[p.r] !== p && d < 1500))) {
            p.ga = 1;
            p.gy = Math.max(0, d + TD0) * 0.0524;
            p.gs = p.s;
            if (own[p.r] === p) own[p.r] = null;
            if (Ft.take(p)) {
              free(p, -1);
              p.w8 = 25;
              return go(p, 'away');
            }
          }
          if (d < 3600 && d > 0 && !own[p.r]) own[p.r] = p;
          v = d > -TD0 ? 72 : P.v[p.i0];
          dec = d > -TD0 ? 1 : 2.3;
          if (p.s > P.off && own[p.r] === p) own[p.r] = null;
          /* the taxilane to the stand is let to one at a time */
          if (p.s < P.lock && p.s > P.lock - 160) {
            const o2 = alley.get(g.key);
            if (o2 && o2 !== p) v = Math.min(v, Math.max(0, (P.lock - p.s - 14) * 0.12));
          } else if (p.s >= P.lock) alley.set(g.key, p);
        }
      } else {
        if (p.s < P.hold) {
          v = P.v[p.i0];
          /* at the holding point: wait for the runway */
          const d = P.hold - p.s;
          if (d < 220) {
            let ok = !own[p.r] && !mine(p.r);
            if (ok)
              for (const q of TR)
                if (q !== p && q.r === p.r && q.st === 'in' && !q.ga && q.s > 15500 - 6200 && q.s < q.g.IN.off) ok = !1;
            if (ok && d < 12) {
              own[p.r] = p;
              p.t = 0;
            }
            if (own[p.r] !== p) v = Math.min(v, Math.max(0, d - 3) * 0.14);
          }
        } else if (p.s < P.line + 30) {
          v = Math.min(7, P.v[p.i0]);
          p.t = 0;
        } else {
          /* a moment on the line, then full power */
          v = p.t < 5 ? 0 : 128;
          acc = p.v < 12 ? 1.1 : 2.3;
          dec = 1.5;
          if (own[p.r] === p && p.s > P.line + 2900) own[p.r] = null;
        }
        if (p.s > P.free && alley.get(g.key) === p) alley.delete(g.key);
      }
      /* another runway in the way: across it only when nobody uses it */
      for (const c of P.X2) {
        if (p.s > c[1] + 34) {
          if (p.s < c[1] + 90 && own[c[2]] === p && !(p.st === 'out' && c[2] === p.r && p.s > P.hold - 30))
            own[c[2]] = null;
          continue;
        }
        const d = c[0] - p.s;
        if (d < 0) break;
        if (d < 200) {
          if (own[c[2]] !== p) {
            let ok = !own[c[2]] && !mine(c[2]);
            if (ok)
              for (const q of TR)
                if (q !== p && q.r === c[2] && q.st === 'in' && !q.ga && q.s > 15500 - 4200 && q.s < q.g.IN.off)
                  ok = !1;
            if (ok && d < 24) own[c[2]] = p;
            else v = Math.min(v, Math.max(0, d - 4) * 0.14);
          }
        }
        break;
      }
      /* on the ground: keep clear of whoever is ahead */
      const roll = p.st === 'out' && p.s > P.line + 30;
      /* two that stand nose to nose for long: one of them goes when nobody looks */
      if (p.v < 0.1 && !roll && p.st !== 'gate') p.stk += dt;
      else p.stk = 0;
      if (p.stk > 150 && !seenBy(p.x, p.y, p.z, 2500)) {
        free(p, -1);
        alley.forEach((q, k) => q === p && alley.delete(k));
        p.w8 = 5;
        return go(p, 'away');
      }
      /* do their ways meet further on? Whoever is there first goes first */
      p.wf = null;
      if (!roll && !p.ga && p.stk < 110 && p.y < GY + 12 && (p.st === 'out' || p.s > P.off - 60)) {
        for (const q of TR) {
          if (q === p || !q.on || q.y > GY + 12 || q.st === 'away' || (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > 270 * 270)
            continue;
          const Pq = q.st === 'in' ? q.g.IN : q.st === 'out' ? q.g.OUT : q.g.PU,
            R = 29 * (k + q.k) + 5;
          let hit = 0,
            dq = 0;
          for (let e = 0; e < 5 && !(e && (q.st === 'gate' || q.v < 0.05)); e++) {
            on(Pq, Math.min(Pq.L, q.s + e * 25), q, 'j1', tmpA);
            for (let d = 12; d < 150; d += 14) {
              if (hit && d >= hit) break;
              on(P, Math.min(P.L, p.s + d), p, 'j0', tmpB);
              if ((tmpA[0] - tmpB[0]) ** 2 + (tmpA[1] - tmpB[1]) ** 2 < R * R) {
                hit = d;
                dq = e * 25;
                break;
              }
            }
          }
          /* already side by side: no use in stopping */
          if (!hit || (q.wf === p && q.v < 0.3) || hit < dq - 8 || (Math.abs(hit - dq) <= 8 && p.i < q.i)) continue;
          p.wf = q;
          v = Math.min(v, Math.max(0, hit - 26) * 0.12);
        }
      }
      if (!roll && !p.ga && p.stk < 110 && (p.st === 'out' || p.s > P.off - 260)) {
        const c = Math.sin(p.a),
          s = -Math.cos(p.a);
        const look = (x, z, a2, first, half) => {
          const dx = x - p.x,
            dz = z - p.z,
            f = dx * c + dz * s,
            l = Math.abs(-dx * s + dz * c);
          if (f < 5 || f > 190 || l > 24 + half * 0.4 + f * 0.05) return;
          /* both see each other: the elder goes first */
          if (
            !first &&
            -dx * Math.sin(a2) + dz * Math.cos(a2) > 5 &&
            Math.abs(dx * Math.cos(a2) + dz * Math.sin(a2)) < 40
          )
            return;
          v = Math.min(v, Math.max(0, f - 52 * k - half - 14) * 0.16);
        };
        for (const q of TR) if (q !== p && q.on && q.y < GY + 12) look(q.x, q.z, q.a, q.i < p.i, 32 * q.k);
        if (S.alive && S.pos.y < GY + 14) look(S.pos.x, S.pos.z, 0, !0, 40);
      }
      p.v += clamp(v - p.v, -dec * 1.6 * dt, acc * dt);
      if (p.v < 0) p.v = 0;
      p.s += p.v * dt;
      if (p.st === 'in') {
        if (p.ga ? p.s > p.gs + 16000 : 0) {
          p.w8 = 8 + Math.random() * 16;
          go(p, 'away');
        } else if (p.s >= P.L - 0.3) {
          go(p, 'gate');
          alley.delete(g.key);
        }
      } else if (p.y > GY + 330 && Ft.take(p)) {
        /* high enough: it turns away and is fleet.js's again */
        p.w8 = 5 + Math.random() * 14;
        go(p, 'away');
      } else if (p.s > P.line + 11500) {
        p.w8 = 5 + Math.random() * 14;
        go(p, 'away');
      }
    };
    /* where it is: the nose wheel and the main wheels both run on the line */
    const set = (p, dt) => {
      const g = p.g,
        len = p.wb,
        x0 = p.x,
        z0 = p.z,
        y0 = p.y;
      let P, a, b;
      if (p.st === 'gate' || p.st === 'push') {
        P = g.PU;
        a = p.st === 'gate' ? 0 : p.s;
        b = a + len;
      } else {
        P = p.st === 'in' ? g.IN : g.OUT;
        a = p.s;
        b = a - len;
      }
      if (p.ga) {
        const R = RW[p.r],
          s = p.s - 15500;
        p.x = R.a[0] + R.ux * s;
        p.z = R.a[1] + R.uz * s;
        p.a = Math.atan2(R.ux, -R.uz);
        p.y = GY + p.up + p.gy;
        p.pi = 0.16;
      } else {
        on(P, a, p, 'i0', tmpA);
        on(P, Math.max(0, b), p, 'i1', tmpB);
        let dx = tmpA[0] - tmpB[0],
          dz = tmpA[1] - tmpB[1];
        const l = Math.hypot(dx, dz) || 1;
        dx /= l;
        dz /= l;
        p.a = Math.atan2(dx, -dz);
        const back = p.nz;
        p.x = tmpA[0] - dx * back;
        p.z = tmpA[1] - dz * back;
        let y = 0;
        p.pi = 0;
        if (p.st === 'in' && p.s < 15500 + TD0 + 500) {
          const d = 15500 + TD0 - p.s;
          if (p.d0 > 0 && d <= 0) Ft.puff(p);
          p.d0 = d;
          y = d > 0 ? d * 0.0524 * ss(-60, 420, d) + 0.6 * ss(0, 60, d) : 0;
          p.pi = d > 0 ? mix(0.045, 0.085, ss(500, 60, d)) : 0.08 * ss(-420, -40, d);
        } else if (p.st === 'out' && p.s > P.line) {
          const d = p.s - P.line - 1750,
            e = Math.max(0, d - 130);
          p.pi = 0.21 * ss(-40, 260, d) * (1 - 0.4 * ss(3000, 9000, d));
          y = e * 0.13 * ss(0, 700, e) + 0.3 * ss(0, 40, e) + p.pi * 1.2;
        }
        p.y = GY + p.up + y;
      }
      p.ro = 0;
      if (p.bl > 0) {
        /* the last of what it brought along from the open sky */
        p.bl = Math.max(0, p.bl - dt / 9);
        const b = p.b0,
          e = p.bl * p.bl * (3 - 2 * p.bl);
        p.x += b[0] * e;
        p.y += b[1] * e;
        p.z += b[2] * e;
        p.a += b[3] * e;
        p.pi += b[4] * e;
        p.ro = b[5] * e;
      }
      p.h = p.a;
      p.q.setFromEuler(jE.set(p.pi, -p.a, -p.ro));
      p.air = p.y > GY + 40;
      {
        /* wheels and flaps go with the way that is left or the height that is gained */
        const D = 15500 + TD0 - p.s,
          alt = p.y - GY - p.up,
          f =
            p.st === 'in' && !p.ga
              ? D > 6500
                ? 0.45
                : p.s > g.IN.off + 60
                  ? 0
                  : 1
              : p.st === 'out' || p.ga
                ? alt < 380
                  ? 0.45
                  : 0
                : 0,
          w = p.st === 'in' && !p.ga ? (D < 8500 ? 1 : 0) : alt < 35 ? 1 : 0;
        p.fl += clamp(f - p.fl, -0.05 * dt, 0.05 * dt);
        p.ge += clamp(w - p.ge, -0.13 * dt, 0.13 * dt);
        /* lamps: 0 none at the gate, 1 rolling, 2 on the runway or in the air */
        p.li =
          p.air || (p.st === 'out' && p.s > g.OUT.hold) || (p.st === 'in' && p.s < g.IN.off)
            ? 2
            : p.st === 'gate'
              ? 0
              : 1;
      }
      if (dt > 1e-4) {
        p.vx = (p.x - x0) / dt;
        p.vz = (p.z - z0) / dt;
        p.vy = (p.y - y0) / dt;
      }
    };
    /* ================= what rolls on fixed ways ================= */
    const WAYS = [],
      SVC = [];
    /* p corners of a closed way, R radii, v speed, list: kinds to choose from, n how many. town: painted like private cars */
    const svc = (p, R, v, kinds, n, town) => SVC.push({ p, R, v, kinds, n, town }),
      /* there and back along a line, two metres to each side of it */
      svcLine = (a0, b0, a1, b1, v, kinds, n) => {
        const l = Math.hypot(a1 - a0, b1 - b0),
          x = ((b1 - b0) / l) * 2,
          y = (-(a1 - a0) / l) * 2;
        svc(
          [
            [a0 + x, b0 + y],
            [a1 + x, b1 + y],
            [a1 - x, b1 - y],
            [a0 - x, b0 - y],
            [a0 + x * 0.95, b0 + y * 0.95],
          ],
          1.9,
          v,
          kinds,
          n,
        );
      },
      APRON = ['bags', 'bags', 'van', 'bus', 'dolly', 'tug', 'belt', 'fuel', 'cater'],
      wayPlan = () => {
        A.roll = { tug: 4 };
        WAYS.length = 0;
        const R = RNG(303);
        for (const q of SVC) {
          const w = walk(q.p, q.R, 6),
            pal = q.town ? PAINT : LIVERY;
          w.i = WAYS.length;
          w.v = q.v;
          w.go = 1;
          w.cars = Array.from({ length: q.n }, (_, i) => ({
            k: q.kinds[(R() * q.kinds.length) | 0],
            q: (i + 0.15 + 0.6 * R()) / q.n,
            c: pal[(R() * pal.length) | 0],
            o: 0,
            p: 0,
          }));
          WAYS.push(w);
          for (const c of w.cars) A.roll[c.k] = (A.roll[c.k] || 0) + 1;
        }
      };
    /* gives every one of them a place in the mesh of its kind */
    const wayFit = () => {
      const n = {};
      for (const w of WAYS)
        for (const c of w.cars) {
          const f = FLEET[c.k],
            i = f.n + (n[c.k] = (n[c.k] || 0) + 1) - 1;
          c.i = i;
          c.f = f;
          f.m.setColorAt(i, COL(c.c));
          f.m.count = i + 1;
          f.roll = 1;
        }
      /* the last places of the tractors are for those that push */
      const f = FLEET.tug;
      f.push = f.n + (n.tug || 0);
      f.mine = want.tug?.mine;
      for (let i = 0; i < 4; i++) f.m.setColorAt(f.push + i, COL('#e8eaea'));
      f.m.count = f.push + 4;
    };
    const drive = (dt, cam) => {
      for (const w of WAYS) {
        let near = 1e9;
        for (const c of w.cars) {
          const s = (c.q * w.L + (w.t = w.t || 0)) % w.L;
          on(w, s, c, 'p', tmpA);
          on(w, Math.min(w.L, s + 2.6), c, 'p2', tmpB);
          const dx = tmpB[0] - tmpA[0],
            dz = tmpB[1] - tmpA[1],
            l = Math.hypot(dx, dz) || 1;
          c.x = tmpA[0];
          c.z = tmpA[1];
          c.ux = dx / l;
          c.uz = dz / l;
          near = Math.min(near, Math.abs(c.x - cam.x) + Math.abs(c.z - cam.z));
          if (c.gone) continue;
          const e = c.f.m.instanceMatrix.array,
            o2 = c.i * 16;
          e[o2] = c.ux;
          e[o2 + 1] = 0;
          e[o2 + 2] = c.uz;
          e[o2 + 3] = 0;
          e[o2 + 4] = 0;
          e[o2 + 5] = 1;
          e[o2 + 6] = 0;
          e[o2 + 7] = 0;
          e[o2 + 8] = -c.uz;
          e[o2 + 9] = 0;
          e[o2 + 10] = c.ux;
          e[o2 + 11] = 0;
          e[o2 + 12] = c.x;
          e[o2 + 13] = GY;
          e[o2 + 14] = c.z;
          e[o2 + 15] = 1;
        }
        /* give way to aircraft */
        let stop = 0;
        for (const c of w.cars) {
          for (const p of TR)
            if (p.on && p.y < GY + 9) {
              const dx = p.x - c.x,
                dz = p.z - c.z,
                f = dx * c.ux + dz * c.uz;
              if (f > -8 && dx * dx + dz * dz < 68 ** 2 && p.st !== 'gate') stop = 1;
            }
          if (S.alive && S.pos.y < GY + 9 && S.V > 0.5) {
            const dx = S.pos.x - c.x,
              dz = S.pos.z - c.z;
            if (dx * c.ux + dz * c.uz > -8 && dx * dx + dz * dz < 72 ** 2) stop = 1;
          }
        }
        w.go += clamp((stop ? 0 : 1) - w.go, -dt * 0.7, dt * 0.35);
        w.t = (w.t + w.v * w.go * dt) % w.L;
      }
      for (const k in FLEET) if (FLEET[k].roll) FLEET[k].m.instanceMatrix.needsUpdate = !0;
    };
    /* ================= what happens to them when something hits them ================= */
    const FLY = []; /* thrown vehicles */
    const e1 = new THREE.Euler();
    const toss = (f, i, x, y, z, vx, vy, vz) => {
      if (FLY.length > 160) return;
      FLY.push({
        f,
        i,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        a: Math.random() * TAU,
        b: 0,
        c: 0,
        wa: (Math.random() - 0.5) * 5,
        wb: (Math.random() - 0.5) * 7,
        wc: (Math.random() - 0.5) * 6,
        t: 0,
        h: f.h * 0.35,
      });
    };
    const tumble = (dt) => {
      for (let k = FLY.length; k--;) {
        const q = FLY[k];
        q.t += dt;
        q.vy -= 9.81 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.a += q.wa * dt;
        q.b += q.wb * dt;
        q.c += q.wc * dt;
        const g = GY + q.h;
        if (q.y < g) {
          q.y = g;
          if (q.vy < -2.5) {
            Sh.bits?.('cbit', V3(q.x, q.y, q.z), V3(q.vx * 0.3, 3, q.vz * 0.3), 5, 6, { r: 1.5 });
            q.vy *= -0.28;
          } else q.vy = 0;
          const d = Math.exp(-dt * 2.4);
          q.vx *= d;
          q.vz *= d;
          q.wa *= d;
          q.wb *= Math.exp(-dt * 4);
          q.wc *= Math.exp(-dt * 4);
        }
        q.f.m.setMatrixAt(
          q.i,
          jM.compose(
            jP.set(q.x, q.y - q.h * Math.cos(q.b) * Math.cos(q.c), q.z),
            jQ.setFromEuler(e1.set(q.c, q.a, q.b, 'YXZ')),
            jS.set(1, 1, 1),
          ),
        );
        q.f.m.instanceMatrix.needsUpdate = !0;
        if (q.t > 9 || (q.t > 2 && Math.abs(q.vx) + Math.abs(q.vz) + Math.abs(q.wa) < 0.4 && q.y <= g + 0.01))
          FLY.splice(k, 1);
      }
    };
    /* vehicles within r of p fly off with v; pw how hard */
    const sweep = (x, z, r, vx, vz, pw, away) => {
      for (const k in FLEET) {
        const f = FLEET[k];
        for (const c of f.L) {
          if (!c.on) continue;
          const dx = c.x - x,
            dz = c.z - z,
            d2 = dx * dx + dz * dz,
            R2 = r + f.len * 0.4;
          if (d2 > R2 * R2 || c.y > GY + 3) continue;
          c.on = 0;
          const d = Math.sqrt(d2) || 1,
            q = pw * (0.5 + 0.7 * Math.random());
          toss(
            f,
            c.i,
            c.x,
            c.y + f.h * 0.4,
            c.z,
            (away ? (dx / d) * q : vx * 0.55 + (dx / d) * q * 0.4) + (Math.random() - 0.5) * 3,
            2 + q * 0.28,
            (away ? (dz / d) * q : vz * 0.55 + (dz / d) * q * 0.4) + (Math.random() - 0.5) * 3,
          );
          if (k !== 'cone') hitN++;
        }
      }
      for (const w of WAYS)
        for (const c of w.cars) {
          if (c.gone || c.x === undefined) continue;
          const dx = c.x - x,
            dz = c.z - z,
            d = Math.hypot(dx, dz) || 1;
          if (d > r + c.f.len * 0.4) continue;
          c.gone = 1;
          hitN++;
          const q = pw * (0.5 + 0.7 * Math.random());
          toss(
            c.f,
            c.i,
            c.x,
            GY + 1,
            c.z,
            (away ? 0 : vx * 0.55) + (dx / d) * q * 0.7,
            2 + q * 0.28,
            (away ? 0 : vz * 0.55) + (dz / d) * q * 0.7,
          );
        }
    };
    let hitN = 0;
    /* people run from what comes at them, out of its way */
    const RUN = [];
    const flee = (x, z, r) => {
      CREW.forEach((c, i) => {
        if (c.run) return;
        const p = (c.p ??= W(c[0], c[1])),
          dx = p[0] - x,
          dz = p[1] - z,
          d = Math.hypot(dx, dz) || 1;
        if (d > r) return;
        c.run = 0.01;
        RUN.push((c.q = { c, i, x: p[0], z: p[1], ux: dx / d, uz: dz / d, v: 4 + Math.random() * 1.6 }));
        A.crewM.setColorAt(i, jC.setRGB(0.75, c[4], 0));
        A.crewM.instanceColor.needsUpdate = !0;
      });
    };
    const running = (dt) => {
      for (let k = RUN.length; k--;) {
        const q = RUN[k];
        q.c.run += dt;
        q.x += q.ux * q.v * dt;
        q.z += q.uz * q.v * dt;
        A.crewM.setMatrixAt(q.i, jM.makeRotationY(-Math.atan2(q.uz, q.ux)).setPosition(q.x, GY, q.z));
        A.crewM.instanceMatrix.needsUpdate = !0;
        if (q.c.run > 11) {
          A.crewM.setColorAt(q.i, jC.setRGB(0, q.c[4], 0));
          A.crewM.instanceColor.needsUpdate = !0;
          RUN.splice(k, 1);
        }
      }
    };
    /* an aircraft on the ground is destroyed: p what struck it or went off, v how fast, big: how hard */
    const wreckJet = (q, p, v, big) => {
      if (!q.on || q.hit || q.o) return;
      const k = q.T.D * 0.4,
        l = Math.hypot(p.x - q.x, p.z - q.z) || 1,
        /* not further from its axis than the skin */ at = V3(p.x, clamp(p.y, GY + 1.5, q.y + k), p.z);
      if (v === V00)
        at.set(
          q.x + ((p.x - q.x) / l) * k + Math.sin(q.h) * (Math.random() - 0.5) * q.T.L * 0.7,
          q.y,
          q.z + ((p.z - q.z) / l) * k - Math.cos(q.h) * (Math.random() - 0.5) * q.T.L * 0.7,
        );
      const w = v === V00 ? V3((q.x - p.x) / l, 0.45, (q.z - p.z) / l).multiplyScalar(48) : V3(v.x, v.y, v.z);
      Ft.smash(q, q.T, at, w, 'hull', v === V00 ? 1.1 : clamp((w.length() / 75) * (big ? 1.5 : 1), 0.6, 2.4));
      Bl.boom?.(at, big ? 12 : 8, { v: w.multiplyScalar(0.2) });
    };
    const v5 = V3();
    /* the player's aircraft against what stands about; other aircraft: Ft.plane */
    const crash = () => {
      if (!S.alive || S.wreck || S.pos.y > GY + 45) return;
      const v = S.vel,
        fast = Math.hypot(v.x, v.z);
      /* palms and pylons reach higher than the wheels */
      if (S.pos.y >= GY + 8 && S.pos.y < GY + 26 && fast > 20)
        for (const [f, l, r] of HITS)
          fell(S.pos.x + S.F.x * f - S.F.z * l, S.pos.z + S.F.z * f + S.F.x * l, r + 1, v.x, v.z);
      /* what the wheels, the engines and the hull run over */
      if (S.pos.y < GY + 8 && fast > 1.5) {
        const c = S.F.x,
          s = S.F.z,
          h = Math.hypot(c, s) || 1;
        hitN = 0;
        for (const [f, l, r] of HITS)
          sweep(
            S.pos.x + (c / h) * f - (s / h) * l,
            S.pos.z + (s / h) * f + (c / h) * l,
            r,
            v.x,
            v.z,
            Math.min(26, fast * 0.5),
          );
        if (S.pos.y < GY + 20)
          for (const [f, l, r] of HITS)
            fell(S.pos.x + (c / h) * f - (s / h) * l, S.pos.z + (s / h) * f + (c / h) * l, r + 1.5, v.x, v.z);
        if (hitN) {
          S.shake = Math.min(1, 0.3 + hitN * 0.2);
          S.vel.multiplyScalar(1 - Math.min(0.2, 0.03 * hitN));
          Snd.at?.('crunch', S.pos, G.cam.position, 1.1, 1.1);
          if (fast > 26 && Math.random() < 0.5 * hitN)
            S.lose?.(
              Math.random() < 0.5 ? 'e2' : 'e3',
              v5
                .copy(S.pos)
                .setY(GY + 2)
                .clone(),
              V3(0, 1, 0),
              v.clone(),
            );
        }
        if (fast > 5) flee(S.pos.x + (c / h) * 30, S.pos.z + (s / h) * 30, 46);
      }
    };
    const HITS = [
      [26, 0, 3.4],
      [4, 0, 5],
      [-10, 0, 5],
      [6, 11.9, 2.6],
      [6, -11.9, 2.6],
      [-1, 21, 2.4],
      [-1, -21, 2.4],
    ];
    /* something went off, or a heavy piece came down */
    A.blast = (p, r, pw = 1) => {
      if (p.y > GY + 40 || r < 4) return;
      const [a, b] = LC(p.x, p.z);
      if (a < CA - 300 || b < CB - 300 || a > CA + NA * CL + 300 || b > CB + NB * CL + 300) return;
      sweep(p.x, p.z, r * 0.8, 0, 0, clamp(r * 0.7, 6, 24), 1);
      fell(p.x, p.z, r * 0.6, 0, 0);
      flee(p.x, p.z, r * 2 + 50);
      for (const q of A.planes)
        if (q.on && Math.hypot(q.x - p.x, q.z - p.z) < r * 0.85 + 9)
          LATE.push([q, 0.12 + Math.random() * 0.5, V3(p.x, p.y, p.z)]);
      for (const q of TR)
        if (q.on && !q.hit && q.y < GY + 30 && Math.hypot(q.x - p.x, q.z - p.z) < r * 0.85 + 9)
          LATE.push([q, 0.12 + Math.random() * 0.5, V3(p.x, p.y, p.z)]);
      void pw;
    };
    A.thud = (p, v, m, r) => {
      if (p.y > GY + 14 || m < 2500 || !(v.x * v.x + v.z * v.z + v.y * v.y > 260)) return;
      sweep(p.x, p.z, r + 1, v.x, v.z, 9);
      fell(p.x, p.z, r + 1, v.x, v.z);
      for (const l of [A.planes, TR])
        for (const q of l) {
          if (q.o) {
            /* what is left of it is struck once more */
            if (G.t - (q.ht ?? -9) < 0.12 || Math.hypot(p.x - q.x, p.z - q.z) > (34 * q.T.span) / 65) continue;
            q.ht = G.t;
            Br.hit(q.o, V3(p.x, p.y, p.z), clamp(r * 0.8, 0.8, 3), v, 0.5);
            continue;
          }
          if (!q.on || q.hit || q.y > GY + 12) continue;
          /* within the outline of the hull or a wing */
          const k = q.T.span / 65,
            h = q.g ? q.a : q.h,
            dx = p.x - q.x,
            dz = p.z - q.z,
            f = Math.abs(dx * Math.sin(h) - dz * Math.cos(h)),
            t = Math.abs(dx * Math.cos(h) + dz * Math.sin(h));
          if (f < 30 * k + r && t < 31 * k + r && (t < 3.2 * k + r || f < 9 * k + r)) wreckJet(q, p, v, m > 2e4);
        }
    };
    /* cars on the upper road and on top of the car parks: each knows the slab it stands on */
    const UP = [];
    const upper = () => {
      const f = FLEET.car;
      UP.length = 0;
      if (!f) return;
      for (const c of f.L) {
        if (c.y < GY + 3) continue;
        const [a, b] = LC(c.x, c.z);
        if (c.y > GY + 12) {
          const q = A.PARK.find((q) => a > q[0] - 1 && a < q[1] + 1 && Math.abs(b - q[2]) < q[3] / 2 + 1);
          if (q && G2.get(q[4])) UP.push({ c, s: G2.get(q[4]), m: null });
        } else {
          let q = null,
            m = 1e9;
          if (!A.way) continue;
          for (const w of A.way.sp) {
            const d = Math.hypot((w.a.x + w.b.x) / 2 - c.x, (w.a.z + w.b.z) / 2 - c.z);
            if (d < m) {
              m = d;
              q = w;
            }
          }
          UP.push({ c, q });
        }
      }
    };
    const slabOf = (u) => {
      for (const m of u.s.mem) {
        if (m.H[1] > 0.4 || m.c.y < GY + 15) continue;
        const dx = u.c.x - m.c.x,
          dz = u.c.z - m.c.z;
        if (
          Math.abs(dx * m.E[0].x + dz * m.E[0].z) <= m.H[0] + 0.2 &&
          Math.abs(dx * m.E[2].x + dz * m.E[2].z) <= m.H[2] + 0.2
        )
          return m;
      }
      return { st: 0 };
    };
    /* palms and pylons */
    const FELL = [];
    const fell = (x, z, r, vx, vz) => {
      for (const [T, m] of [
        [PALM, A.palm],
        [MAPLE, A.mapleM],
      ])
        if (m)
          T.forEach((q, i) => {
            if (q.dn) return;
            const p = (q.p ??= W(q[0], q[1])),
              dx = p[0] - x,
              dz = p[1] - z;
            if (dx * dx + dz * dz > r * r) return;
            q.dn = 1;
            q.m = new THREE.Matrix4();
            m.getMatrixAt(i, q.m);
            const l = Math.hypot(vx, vz);
            FELL.push({ q, i, m, t: 0, a: l > 1 ? Math.atan2(vz, vx) : Math.atan2(dz, dx), v: 0.5 + l * 0.02, k: 0 });
            Sh.bits?.('soil', V3(p[0], GY + 0.5, p[1]), V3(vx * 0.2, 4, vz * 0.2), 6, 5, { r: 1 });
          });
      A.PYL?.forEach((q, i) => {
        if (q.dn || Math.hypot(q[0] - x, q[1] - z) > r + 1.5) return;
        q.dn = 1;
        q.m = new THREE.Matrix4();
        A.pyl.getMatrixAt(i, q.m);
        jM.copy(q.m).elements[5] *= 0.07;
        A.pyl.setMatrixAt(i, jM);
        A.pyl.instanceMatrix.needsUpdate = !0;
        for (let k = 0; k < 4; k++)
          Sh.bits?.('glass', V3(q[0], GY + 3 + (k * q[2]) / 4, q[1]), V3(vx * 0.4, 2, vz * 0.4), 14, 12, { r: 2 });
        Snd.at?.('crunch', V3(q[0], GY + 8, q[1]), G.cam.position, 1, 1.2);
        hitN++;
      });
    };
    const felling = (dt) => {
      for (let k = FELL.length; k--;) {
        const f = FELL[k];
        f.v += dt * 1.4;
        f.k = Math.min(1.5, f.k + f.v * dt);
        jV.set(-Math.sin(f.a), 0, Math.cos(f.a));
        jM.makeRotationAxis(jV, -f.k);
        const e = f.q.m.elements;
        jN.copy(f.q.m).setPosition(0, 0, 0).premultiply(jM).setPosition(e[12], e[13], e[14]);
        f.m.setMatrixAt(f.i, jN);
        f.m.instanceMatrix.needsUpdate = !0;
        if (f.k >= 1.5) FELL.splice(k, 1);
      }
    };
    const jV = V3(),
      jN = new THREE.Matrix4();
    /* what stood on a roof or hung on a wall that is no longer there */
    let chk = 0;
    const fallen = (dt) => {
      if ((chk -= dt) > 0) return;
      chk = 0.35;
      if (St.used)
        for (const u of UP) {
          if (!u.c.on) continue;
          if (u.q ? u.q.st : u.s && u.s.mem && (u.m ??= slabOf(u)).st) {
            u.c.on = 0;
            toss(
              FLEET.car,
              u.c.i,
              u.c.x,
              u.c.y + 0.5,
              u.c.z,
              (Math.random() - 0.5) * 2,
              -0.5,
              (Math.random() - 0.5) * 2,
            );
          }
        }
      /* the panes of the cab and the turning aerial go with what carries them */
      if (St.used) {
        if (A.pane?.visible && lost('tower', A.tower.H - 1.5)) {
          A.pane.visible = !1;
          const t = A.tower;
          Sh.bits?.('glass', v5.set(t.x, t.y, t.z), V00, 40, 12, { r: 8 });
        }
        if (A.dish?.visible && lost('radar', 21)) A.dish.visible = !1;
      }
      /* letters on the front of a terminal fall with the pieces they hang on */
      for (const w of WORDS) {
        if (w.gone) continue;
        const l = (w.on ??= hung(w));
        if (!l.length) continue;
        let n = 0;
        for (const [q, i] of l) if (q.st[i]) n++;
        if (n > l.length * 0.45) {
          w.gone = 1;
          words(w, 0);
        }
      }
      if (!Bd.L.length) return;
      for (const r of ROOFM)
        if (!r.gone && City.top(r.p.x, r.p.z) < r.p.y - 1.4) {
          r.gone = 1;
          if (r.s && !r.s.off) St.hit(r.s, r.p, 1.4, v5.set(0, -2, 0));
        }
      for (const w of WORDS)
        if (!w.gone && City.top(w.x, w.z) < w.y) {
          w.gone = 1;
          words(w, 0);
        }
    };
    /* the pieces of the bays behind a word: [bay, number] */
    const hung = (w) => {
      const l = [],
        y = w.y - GY + 1.5;
      for (const q of BR) {
        if (Math.hypot(q.x - w.x, q.z - w.z) > 45) continue;
        const { c, n } = q.K,
          t = 2 * Math.atan2(q.qy, q.qw),
          cs = Math.cos(t),
          sn = Math.sin(t),
          dx = w.x - q.x,
          dz = w.z - q.z,
          X = cs * dx - sn * dz,
          Z = sn * dx + cs * dz;
        for (let i = 0; i < n; i++)
          if (Math.hypot(c[i * 3] - X, c[i * 3 + 2] - Z) < 5.5 && Math.abs(c[i * 3 + 1] - y) < 4) l.push([q, i]);
      }
      return l;
    };
    /* has structure g lost a member higher than h metres */
    const lost = (g, h) => {
      const L = A.G2.get(g)?.mem;
      if (L) for (const m of L) if (m.st && m.c.y > GY + h) return !0;
      return !1;
    };
    const words = (w, on2) => {
      const a = A.signM.geometry.attributes.position;
      for (let i = 0; i < 12; i++) a.array[w.v * 3 + i] = on2 || i % 3 !== 1 ? w.k[i] : -99;
      a.needsUpdate = !0;
    };
    /* tractors that push: one for each aircraft on its way out of a stand, backing off when it is done */
    const TUGS = [null, null, null, null];
    const tugs = (dt) => {
      const f = FLEET.tug;
      if (!f) return;
      for (const p of TR)
        if (p.st === 'push' && p.on && !p.hit && !TUGS.some((t) => t && t.p === p)) {
          const i = TUGS.indexOf(null);
          if (i >= 0) TUGS[i] = { p, d: 0 };
        }
      for (let i = 0; i < TUGS.length; i++) {
        const t = TUGS[i],
          j = f.push + i;
        if (!t) {
          f.m.setMatrixAt(j, JZ);
          continue;
        }
        const p = t.p,
          c = Math.sin(p.a),
          s = -Math.cos(p.a);
        if (p.st === 'push' && !p.hit) {
          const e = p.nz + 5;
          t.x = p.x + c * e;
          t.z = p.z + s * e;
          t.c = c;
          t.s = s;
        } else {
          /* unhooked: away to the side of the way it came */
          t.d += dt * Math.min(5, 0.5 + t.d * 0.6);
          if (t.d > 70 || p.hit) {
            TUGS[i] = null;
            continue;
          }
        }
        const q = t.d * 0.02,
          x = t.x + t.c * t.d * 0.25 - t.s * t.d * 0.95 * t0(p),
          z = t.z + t.s * t.d * 0.25 + t.c * t.d * 0.95 * t0(p);
        f.m.setMatrixAt(
          j,
          jM.makeRotationY(-(Math.atan2(t.s, t.c) + Math.PI + Math.min(1.3, q * 3) * t0(p) * -1)).setPosition(x, GY, z),
        );
      }
      f.m.instanceMatrix.needsUpdate = !0;
    };
    const t0 = (p) => (p.g.s.b > 0 ? 1 : -1);
    /* the player's own tractor, for the main program: where its middle is, and where it looks, in degrees */
    A.tug = (x, z, h) => {
      const f = FLEET.tug,
        c = f?.L?.[f.mine];
      if (!c || !c.on) return !1;
      c.x = x;
      c.z = z;
      c.t = (h - 90) * DEG;
      f.m.setMatrixAt(c.i, jM.makeRotationY(-c.t).setPosition(x, GY, z));
      f.m.instanceMatrix.needsUpdate = !0;
      return !0;
    };
    /* the man at the player's gate lifts his wands when the aircraft comes in */

    const marshal = () => {
      const c = CREW[CREW.mine],
        st = A.stand[0];
      if (!c || c.run || !st || !A.crewM) return;
      const w =
        S.alive && S.pos.y < GY + 9 && S.V > 0.3 && S.V < 16 && Math.hypot(S.pos.x - st.x, S.pos.z - st.z) < 170
          ? 2
          : 0;
      if (w === wav) return;
      wav = w;
      A.crewM.setColorAt(CREW.mine, jC.setRGB(w / 4, c[4], 0));
      A.crewM.instanceColor.needsUpdate = !0;
    };
    A.reset = () => {
      if (!A.on) return;
      LATE.length = FLY.length = 0;
      for (const q of A.planes) ((q.on = 1), (q.o = null));
      for (const k in FLEET)
        for (const c of FLEET[k].L)
          if (!c.on) {
            c.on = 1;
            FLEET[k].m.setMatrixAt(c.i, jM.makeRotationY(-c.t).setPosition(c.x, c.y, c.z));
            FLEET[k].m.instanceMatrix.needsUpdate = !0;
          }
      for (const w of WAYS) for (const c of w.cars) c.gone = 0;
      for (const r of ROOFM) r.gone = 0;
      for (const u of UP) u.m = null;
      for (const m of [A.pane, A.dish]) if (m) m.visible = !0;
      FELL.length = 0;
      for (const [l, m] of [
        [PALM, A.palm],
        [MAPLE, A.mapleM],
        [A.PYL, A.pyl],
      ])
        l?.forEach((q, i) => {
          if (!q.dn) return;
          q.dn = 0;
          m.setMatrixAt(i, q.m);
          m.instanceMatrix.needsUpdate = !0;
        });
      for (const w of WORDS)
        if (w.gone) {
          w.gone = 0;
          words(w, 1);
        }
      TUGS.fill(null);
      CREW.forEach((c, i) => {
        if (!c.run) return;
        c.run = 0;
        const p = W(c[0], c[1]);
        A.crewM.setMatrixAt(i, jM.makeRotationY(-(c[2] + ANG)).setPosition(p[0], GY, p[1]));
        A.crewM.setColorAt(i, jC.setRGB(c[3] / 4, c[4], 0));
        A.crewM.instanceMatrix.needsUpdate = A.crewM.instanceColor.needsUpdate = !0;
      });
      RUN.length = 0;
      spread();
      for (const p of TR) if (p.on) set(p, 0);
    };
    /* which stands are taken */
    const take = () => {
      const R = RNG(2024),
        my = STD.find((s) => s.mine),
        occ = P.occ || {};
      for (const s of STD) {
        if (s.mine) continue;
        const near = my && s.pier === my.pier && Math.hypot(s.a - my.a, s.b - my.b) < 80;
        s.used = near || R() < (occ[s.pier] ?? P.busy ?? 0.42) ? 1 : 0;
        s.liv = (R() * 12) | 0;
      }
      A.stat.used = STD.filter((s) => s.used).length;
      A.stat.stands = STD.length;
    };
    const signPlan = () => {
      /* at the holding points: the runway on red, the taxiway on black, both sides */
      for (const h of HOLDS)
        for (const v of [-1, 1]) {
          const e = HW + 14,
            x = h.a - h.da * 1.5 - h.db * v * e,
            z = h.b - h.db * 1.5 + h.da * v * e;
          sign(h.rw, x, z, -h.da, -h.db, 1.15, 3);
          sign(h.n, x - h.db * v * 3.6, z + h.da * v * 3.6, -h.da, -h.db, 1.15, 4);
        }
      /* exits, seen from the runway */
      for (const x of A.exits) {
        const R = RW[x.r],
          g = Math.sign(x.t),
          p = rp(x.r, x.s - x.f * 190, g * 43);
        sign(x.n + (g * x.f > 0 ? ' \u2197' : ' \u2196'), p[0], p[1], -x.f * R.da, -x.f * R.db, 1.5, 5);
      }
      /* distance to go, in thousands of feet */
      RW.forEach((r, i) => {
        for (let k = 1; k * 304.8 < r.L - 100; k++) {
          const p = rp(i, r.L - k * 304.8, 46);
          sign('' + k, p[0], p[1], -r.da, -r.db, 1.3, 7);
        }
      });
      /* names along the taxiways, where others leave them */
      for (const w of NET) {
        if (w.k !== 'tw' || w.p.length > 2) continue;
        const [p, q] = w.p,
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          x = (q[0] - p[0]) / l,
          y = (q[1] - p[1]) / l;
        for (let s = 260; s < l - 120; s += 640)
          for (const g of [-1, 1]) {
            const a = p[0] + x * s - y * g * (HW + 13),
              b = p[1] + y * s + x * g * (HW + 13);
            if (paved(a, b) > 3 && !onRunway(a, b, 26)) sign(w.n, a, b, -x * g, -y * g, 1.1, 4);
          }
      }
    };
    const onRunway = (a, b, e) => {
      for (let r = 0; r < RW.length; r++) {
        const [s, t] = rq(r, a, b);
        if (s > -80 && s < RW[r].L + 80 && Math.abs(t) < RW[r].W / 2 + e) return !0;
      }
      return !1;
    };
    /* ================= lights of the field ================= */
    /* Kinds of places.js: 0 steady, 1 blink, 2 strobe, 3 glide path, 4 rabbit; with a direction (an angle in the world, ph):
       5 this colour seen from there, red from behind; 6 and warm white from behind; 7 and white from behind; 8 seen from there only */
    const paved = (a, b) => {
      /* metres outside of all taxiways and aprons, negative on them */
      const u = Math.floor((a - CA) / CL),
        v = Math.floor((b - CB) / CL);
      let m = 99;
      const all = !CELL.length;
      if (!all && (u < 0 || v < 0 || u >= NA || v >= NB)) return m;
      for (const i of all ? Q.keys() : CELL[v * NA + u]) {
        const [x, z, da, db, L, hw, kk, sr] = Q[i],
          ar = kk > 49,
          k = ar ? kk - 50 : kk;
        if (k !== K.tx && k !== K.ap) continue;
        const p = a - x,
          q = b - z;
        let s, t;
        if (ar) {
          const l = Math.hypot(p, q),
            R = Math.abs(sr);
          s = R * Math.atan2(da * q - db * p, da * p + db * q);
          s = Math.abs(s) - L / 2;
          t = Math.abs(l - R) - hw;
        } else {
          s = p * da + q * db;
          s = Math.max(-s, s - L);
          t = Math.abs(-p * db + q * da) - hw;
        }
        m = Math.min(m, s > 0 && t > 0 ? Math.hypot(s, t) : Math.max(s, t));
      }
      return m;
    };
    const lights = (LT) => {
      const warm = '#fff0cf',
        onRw = (x, z, e) => {
          for (const r of RW) {
            const dx = x - r.cx,
              dz = z - r.cz;
            if (Math.abs(dx * r.ux + dz * r.uz) < r.L / 2 + 4 && Math.abs(-dx * r.uz + dz * r.ux) < r.W / 2 + e)
              return !0;
          }
          return !1;
        };
      let n = 0;
      RW.forEach((r, j) => {
        const L = r.L,
          long = r.long,
          fw2 = Math.atan2(r.uz, r.ux),
          bk = Math.atan2(-r.uz, -r.ux),
          lo = (s, t, c, i, z, k = 0, ph = 0, y = 0.4) => {
            LT(r.a[0] + r.ux * s - r.uz * t, GY + y, r.a[1] + r.uz * s + r.ux * t, c, i, z, k, ph);
            n++;
          };
        /* edges: the last 600 m are yellow for whoever runs towards them */
        for (let s = 0; s <= L; s += 60)
          for (const t of [-31.5, 31.5])
            if (s > L - 600) lo(s, t, '#ffbe3c', 3.4, 0.42, 6, bk);
            else if (s < 600) lo(s, t, '#ffbe3c', 3.4, 0.42, 6, fw2);
            else lo(s, t, warm, 3.4, 0.42);
        /* centre line: white, red and white, red */
        for (let s = 15, i = 0; s < L; s += long ? 15 : 30, i++) {
          const f = L - s,
            red = (d) => d < 300 || (d < 900 && i % 2);
          if (f < 900) lo(s, 0.6, red(f) ? '#ff3020' : '#ffffff', 1.8, 0.3, 7, bk, 0.12);
          else if (s < 900) lo(s, 0.6, red(s) ? '#ff3020' : '#ffffff', 1.8, 0.3, 7, fw2, 0.12);
          else lo(s, 0.6, '#ffffff', 1.8, 0.3, 0, 0, 0.12);
        }
        for (const e of [0, 1]) {
          const out = e ? fw2 : bk /* the way to an aircraft on its approach */,
            S2 = (v) => (e ? L + v : -v);
          for (let t = -30; t <= 30; t += 3) lo(S2(2.5), t, '#30ff80', 3.4, 0.42, 5, out);
          for (const q of [-1, 1])
            for (let i = 0; i < 5; i++) lo(S2(2.5), q * (33.5 + i * 3), '#30ff80', 3.4, 0.42, 8, out);
          /* touchdown zone */
          if (long)
            for (let i = 1; i <= 30; i++)
              for (const t of [-11.6, -10.1, -8.6, 8.6, 10.1, 11.6])
                lo(S2(-i * 30), t, '#ffffff', 2, 0.3, 8, out, 0.12);
          const N = r.app[e];
          for (let k = 1; k <= N; k++) {
            const s = S2(k * 30),
              y = k < 4 ? 0.25 : 1.35;
            for (const t of [-1.8, -0.9, 0, 0.9, 1.8]) lo(s, t, '#ffffff', 4, 0.5, 8, out, y);
            if (k === 10)
              for (let t = 4.5; t <= 15; t += 1.5) for (const q of [-1, 1]) lo(s, t * q, '#ffffff', 4, 0.5, 8, out, y);
            if (k >= 10) lo(s, 0, '#ffffff', 30, 0.75, 4, k / N, y + 0.3);
            if (k < 10 && long)
              for (const q of [-1, 1]) for (const t of [8.2, 9.7, 11.2]) lo(s, t * q, '#ff3a28', 3, 0.45, 8, out, y);
            if (k < 10)
              for (const q of [-1, 1])
                if (k === 5) for (const t of [5, 6.2, 12.6]) lo(s, t * q, '#ffffff', 3.4, 0.45, 8, out, y);
          }
          for (let k = 0; k < 4; k++)
            lo(
              e ? L - 410 : 410,
              (e ? 1 : -1) * (46 + k * 9),
              '#ffffff',
              18,
              0.8,
              3,
              [2.5, 2.83, 3.17, 3.5][3 - k],
              0.9,
            );
        }
      });
      /* taxiways: green along the middle, closer in bends; blue at the edges */
      const at = (a, b, y, c, i, z, k = 0, ph = 0) => {
        const p = W(a, b);
        LT(p[0], GY + y, p[1], c, i, z, k, ph);
        n++;
      };
      for (const q of Q) {
        const kk = q[6],
          ar = kk > 49,
          k = ar ? kk - 50 : kk;
        if (k !== K.tx) continue;
        const L = q[4],
          R = Math.abs(q[7]),
          m0 = Math.atan2(q[3], q[2]),
          pos = (s, t) => {
            if (ar) {
              const g = m0 + (s - L / 2) / R;
              return [q[0] + Math.cos(g) * (R + t), q[1] + Math.sin(g) * (R + t)];
            }
            return [q[0] + q[2] * s - q[3] * t, q[1] + q[3] * s + q[2] * t];
          },
          st = ar && R < 400 ? 12 : 30,
          lead = q[8] > 0;
        let i = 0;
        for (let s = st / 2; s < L; s += st, i++) {
          const p = pos(s, 0.5),
            w = W(...p);
          if (onRw(w[0], w[1], 2) && !lead) continue;
          at(p[0], p[1], 0.12, lead && i % 2 ? '#ffd23c' : '#28e878', 1.7, 0.27);
        }
        const e = ar ? (R < 400 ? 14 : 30) : 58;
        for (let s = e / 2; s < L; s += e)
          for (const t of [-(q[5] + 1.3), q[5] + 1.3]) {
            const p = pos(s, t),
              w = W(...p);
            if (paved(p[0], p[1]) > 0.7 && !onRw(w[0], w[1], 9)) at(p[0], p[1], 0.4, '#3a62ff', 2.2, 0.32);
          }
      }
      for (const q of Q) {
        if (q[6] !== K.ap) continue;
        for (const [a0, b0, a1, b1] of [
          [q[0], q[1] - q[5] - 1.3, q[0] + q[4], q[1] - q[5] - 1.3],
          [q[0], q[1] + q[5] + 1.3, q[0] + q[4], q[1] + q[5] + 1.3],
          [q[0] - 1.3, q[1] - q[5], q[0] - 1.3, q[1] + q[5]],
          [q[0] + q[4] + 1.3, q[1] - q[5], q[0] + q[4] + 1.3, q[1] + q[5]],
        ]) {
          const l = Math.hypot(a1 - a0, b1 - b0);
          for (let s = 20; s < l; s += 58) {
            const a = mix(a0, a1, s / l),
              b = mix(b0, b1, s / l);
            if (paved(a, b) > 0.7 && !(P.dark && P.dark(a, b))) at(a, b, 0.4, '#3a62ff', 2.2, 0.32);
          }
        }
      }
      /* holding points: a red bar in the pavement, yellow lamps winking on both sides */
      for (const h of HOLDS) {
        for (let t = -13.5; t <= 13.5; t += 3)
          at(h.a - h.da - h.db * t, h.b - h.db + h.da * t, 0.12, '#ff2a18', 2.2, 0.3);
        for (const v of [-1, 1])
          for (const u of [0, 0.5])
            at(h.a - h.db * v * (HW + 9 + u * 1.2), h.b + h.da * v * (HW + 9 + u * 1.2), 0.9, '#ffc02a', 9, 0.6, 1, u);
      }
      A.stat.lights = n;
    };
    /* ================= for the main program: ways between the player's gate and the runways ================= */
    /* A way is { X: x, z, metres so far of every point, v: highest speed there, n, L, via: names of the taxiways in order }. Ax.at(way, s) gives
       x, z and the heading in degrees at s metres.
       Ax.taxi.push[runway]: tail first out of the stand, for the nose wheel's line (the main wheels are ahead on it, 28.3 m);
       Ax.taxi.out[runway]: from there to the holding point; Ax.taxi.in[exit]: from the runway's centre line to the stand. */
    const plot = function* () {
      const st = A.stand[0],
        s = STD.find((q) => q.mine),
        T = A.taxi,
        head = (da, db) => (Math.atan2(ux * da + rx * db, -(uz * da + rz * db)) / DEG + 360) % 360;
      if (T.push || !st || !s?.J) return;
      T.push = {};
      T.out = {};
      T.in = {};
      for (const e of A.ents) {
        const R = RW[e.r],
          n = e.e ? R.m : R.n,
          q = route(s.J, [e.a, e.b], null, s.lane);
        yield;
        if (!q || (T.out[n] && T.out[n].L < q.c)) continue;
        const l = Math.hypot(q.pts[1][0] - s.J[0], q.pts[1][1] - s.J[1]),
          d = [(q.pts[1][0] - s.J[0]) / l, (q.pts[1][1] - s.J[1]) / l],
          tail = [s.J[0] - d[0] * 84, s.J[1] - d[1] * 84],
          [p, r] = simp([tail, ...q.pts.slice(1)], q.R),
          a = p.at(-2),
          b = p.at(-1),
          lb = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u = [(b[0] - a[0]) / lb, (b[1] - a[1]) / lb],
          k = HD + 1.5;
        p[p.length - 1] = [b[0] - u[0] * k, b[1] - u[1] * k];
        T.push[n] = walk([[s.a, s.b], s.J, tail], 45, 4);
        T.push[n].h = head(...d);
        T.out[n] = Object.assign(pace(walk(p, r), { stop: 1 }), { via: q.via, pts: p });
        const [x, z] = W(...p.at(-1));
        A.hold[n] = { n: e.n, x, z, h: head(...u), r: e.r, line: W(e.a, e.b) };
      }
      for (const x of A.exits) {
        const p = x.p[3],
          l = Math.hypot(p[0] - x.p[2][0], p[1] - x.p[2][1]),
          q = route(p, s.J, [(p[0] - x.p[2][0]) / l, (p[1] - x.p[2][1]) / l], s.lane);
        yield;
        if (!q) continue;
        const [pp, r] = simp([x.p[0], x.p[1], x.p[2], ...q.pts, [s.a, s.b]], [600, x.R[1], 48, ...q.R, 45]);
        x.way = T.in[x.n] = Object.assign(pace(walk(pp, r), { fast: 480, stop: 1 }), { via: [x.n, ...q.via], pts: pp });
      }
    };
    const plot0 = () => {
      for (const x of A.exits) {
        const p0 = W(...x.p[0]),
          R = RW[x.r];
        Object.assign(x, {
          x: p0[0],
          z: p0[1],
          s0: x.s,
          s: x.f > 0 ? x.s - 161 : R.L - x.s - 161,
          rw: x.f > 0 ? R.n : R.m,
          v: 25,
        });
        x.s1 = x.s;
        x.s = x.s0;
      }
      A.exits.sort((a, b) => a.r - b.r || b.f - a.f || a.f * (a.s - b.s));
      A.names = Object.fromEntries(Object.entries(ways).map(([k, l]) => [k, l.map((q) => walk(q.p, q.R))]));
      for (const e of A.ents) {
        const R = RW[e.r],
          n = e.e ? R.m : R.n,
          h = HOLDS.filter((q) => q.r === e.r && Math.hypot(q.a - e.a, q.b - e.b) < HD + 6)[0];
        if (!h || A.hold[n]) continue;
        const [x, z] = W(h.a, h.b);
        A.hold[n] = {
          n: e.n,
          x,
          z,
          h: (Math.atan2(ux * h.da + rx * h.db, -(uz * h.da + rz * h.db)) / DEG + 360) % 360,
          r: e.r,
          line: W(e.a, e.b),
        };
      }
    };
    const aO = { p: 0 };
    A.at = (w, s, o2 = {}) => {
      s = clamp(s, 0, w.L);
      on(w, s, aO, 'p', tmpA);
      on(w, Math.max(0, s - 2), aO, 'p', tmpB);
      if (s < 2) on(w, 2, aO, 'p', tmpB);
      const f = s < 2 ? -1 : 1;
      o2.x = tmpA[0];
      o2.z = tmpA[1];
      o2.h = (Math.atan2((tmpA[0] - tmpB[0]) * f, -(tmpA[1] - tmpB[1]) * f) / DEG + 360) % 360;
      o2.v = w.v ? w.v[Math.min(w.n - 1, aO.p + 1)] : 1.5;
      return o2;
    };
    /* ================= every frame ================= */
    const LATE = [],
      V00 = V3(),
      jD = V3(),
      BR = [];
    let far = null,
      lv0 = -1;
    A.fly = (dt, live = !0) => {
      if (A.dish?.visible) {
        const p = A.dish.userData.p;
        A.dish.setMatrixAt(0, jM.makeRotationY(-G.t * 1.26).setPosition(p[0], GY + 24.4, p[1]));
        A.dish.instanceMatrix.needsUpdate = !0;
      }
      const c = G.cam.position,
        d = distA(c.x, c.z);
      G.cam.getWorldDirection(jD);
      if (dt > 0) {
        for (const p of TR) {
          if (Ft.re && Ft.re.b === p) continue; /* flown by the replay */
          stepT(p, dt);
          if (p.on && !p.hit) set(p, dt);
        }
        for (let i = LATE.length; i--;)
          if ((LATE[i][1] -= dt) < 0) {
            const [q, , p] = LATE.splice(i, 1)[0];
            wreckJet(q, p, V00, 0);
          }
        if (A.on > 1) {
          if (live && !Rd.on) crash();
          /* pieces of the player's aircraft tear through what stands about */
          if (S.wreck && d < 3000)
            for (const b of Wr.B)
              if (b.on && !b.rest && b.p.y < GY + 9 && b.v.x * b.v.x + b.v.z * b.v.z > 120)
                A.thud(b.p, b.v, b.hull ? 3e4 : 4e3, b.hull ? 3.2 : 1.4);
          fallen(dt);
          tugs(dt);
          marshal();
          if (FLY.length) tumble(dt);
          if (RUN.length) running(dt);
          if (FELL.length) felling(dt);
        }
      }
      for (const p of TR) p.w = p.on && !p.hit ? 0 : 1;
      if (A.on > 1 && (d < 5000 || dt === 0)) drive(dt, c);
      P.step?.(KT, dt, d);
      level(d);
    };
    const JZ = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -999, 0);
    /* metres from the terminals; vehicles have a plain far shape, small things are only drawn from near */
    const core = P.core ?? [-1500, 1500, -700, 700];
    const distA = (A.dist = (x, z) => {
      const [a, b] = LC(x, z);
      return Math.hypot(Math.max(0, core[0] - a, a - core[1]), Math.max(0, core[2] - b, b - core[3]));
    });
    const level = (d) => {
      const c = G.cam.position;
      if (Ax.tuft) Ax.tuft.visible = d < 9000 && c.y < GY + 42 && G.level > 0 && !Ax.sandy(c.x, c.z);
      if (A.on < 2) return;
      const h = Math.max(d, (c.y - GY) * 0.9),
        l = h < 650 ? 0 : h < 2600 ? 1 : h < 9000 ? 2 : 3;
      /* near: all of it. Far: its largest boxes in one mesh */
      far.visible = l > 2;
      for (const q of BR) q.vis = l < 3 ? 1 : 0;
      for (const q of PARTS) q.m.visible = l < 3 && Math.hypot(q.c.x - c.x, q.c.y - c.y, q.c.z - c.z) - q.r < q.near;
      if (l === lv0) return;
      lv0 = l;
      for (const m of WAYM) m.visible = l < 3;
      for (const k in FLEET) {
        const f = FLEET[k];
        f.m.geometry = l ? f.far : f.near;
        f.m.visible = l < 2 || (l < 3 && f.len > 4 && k !== 'dolly');
      }
      if (A.crewM) A.crewM.visible = l < 2;
      for (const m of [A.palm, A.mapleM, A.signM]) if (m) m.visible = l < 3;
    };
    /* ================= life of an airport ================= */
    /* while the game loads: everything that is there for good */
    A.prep = () => {
      weld();
      plot0();
      take();
      numbers();
      shore();
      fence();
      signPlan();
    };
    A.base = (LT) => {
      const t0 = performance.now();
      field();
      LTF = LT;
      fo = new City.Solid();
      FM = [];
      DRY = 1;
      part();
      for (const _ of P.build(KT)) void _;
      part();
      for (const _ of steelAuto()) void _;
      far = A.far = keepM(mesh(fo, FM));
      A.stat.far = FM.length;
      fo = null;
      lights(LT);
      pylons();
      P.base?.(KT, LT);
      A.ms.base = Math.round(performance.now() - t0);
    };
    const keepM = (m) => {
      keep(m);
      return m;
    };
    /* in slices: everything one sees from near */
    A.fine = function* () {
      const t0 = performance.now();
      A.on = 1;
      DRY = 0;
      yield* crewOf();
      yield* plot();
      signs();
      yield;
      palms();
      maples();
      yield;
      o = null;
      A.PARK = [];
      part();
      for (const _ of P.build(KT)) yield _;
      part();
      yield* steelAuto();
      yield;
      panes();
      parkPlan();
      parked();
      yield;
      for (const k in want) delete want[k];
      CREW.length = 0;
      for (const k in FLEET) delete FLEET[k];
      equip();
      yield;
      wayPlan();
      yield;
      machines();
      yield;
      wayFit();
      upper();
      yield;
      crew();
      dish();
      {
        const j = P.fine?.(KT);
        if (j?.next) yield* j;
      }
      yield;
      /* the terminals: first every kind of bay, then all that are built of them */
      for (const n of new Set(BAYQ.map((q) => q[0]))) yield* bayKit(BAYS[n]);
      for (const [n, a, b, t, up] of BAYQ) {
        const p = W(a, b);
        BR.push(
          Br.add(BAYS[n].K, {
            x: p[0],
            y: GY + up,
            z: p[1],
            a: ANG + t,
            id: A.code + BR.length,
            flood: { r: 1.15, g: 0.98, b: 0.78 },
          }),
        );
        yield;
      }
      traffic();
      A.on = 2;
      lv0 = -1;
      A.reset();
      A.stat.boxes = PARTS.reduce((s, q) => s + q.m.count, 0);
      A.ms.fine = Math.round(performance.now() - t0);
    };
    A.free = () => {
      /* out of sight at once, out of memory a few at a time */
      for (const q of BR) {
        q.vis = 0;
        TRASH.push(() => Br.drop(q));
      }
      BR.length = BAYQ.length = 0;
      St.drop(...PARTS.map((q) => q.m), ...WAYM);
      const own = new Set([palmG, mapleG, crewG, dishG, ...Object.values(GEO).flat()]);
      for (const m of MESH) {
        City.group.remove(m);
        TRASH.push(() => {
          if (!own.has(m.geometry)) m.geometry.dispose();
          m.dispose?.();
        });
      }
      PARTS.length = WAYM.length = MESH.length = ROOFM.length = 0;
      G2.clear();
      for (const k in FLEET) delete FLEET[k];
      UP.length = FLY.length = RUN.length = FELL.length = LATE.length = CREW.length = WAYS.length = 0;
      A.planes.length = 0;
      A.crewM = A.palm = A.mapleM = A.signM = A.pane = A.dish = A.way = null;
      TUGS.fill(null);
      TR.length = 0;
      if (far) far.visible = !0;
      o = null;
      A.on = 0;
    };
    Object.assign(KT, {
      A,
      P,
      W,
      L: LC,
      RW,
      rp,
      rq,
      ux,
      uz,
      rx,
      rz,
      ang: ANG,
      HW,
      P2,
      seg,
      arc,
      lane,
      draw,
      walk,
      tw,
      tl,
      ent,
      ret,
      ap,
      ln,
      stand,
      mineAt,
      stands: STD,
      rd,
      pt,
      disc,
      lot,
      mast,
      pool,
      lamp,
      wearOf,
      txt,
      sign,
      palm,
      maple,
      pylon,
      add,
      oct,
      seed,
      box,
      bar,
      lt,
      soft,
      grp,
      part,
      spin,
      bay,
      hangar,
      tank,
      radar,
      waves,
      parking,
      arches,
      shell,
      flower,
      cabin,
      letters,
      deck,
      goods,
      thing,
      svc,
      svcLine,
      APRON,
      keep: keepM,
      put,
      at: tp,
      plan: P,
      boxMat: () => smat(),
      thingMat: () => smat(1),
      model,
      hold,
      /* has group g lost a piece above h metres */
      dry: () => DRY,
      lost: (g, h = -9) => A.on > 1 && lost(g, h),
      man: (a, b, t, w) => FOLK.push([a, b, t, w, hashI(a * 7, b * 7)]),
    });
    P.draw(KT);
    A.weldT = weld;
    A.legsT = legs;
    A.baseT = (LT) => {
      ATL ??= new Proxy({}, { get: () => [0, 0, 1, 1, 1] });
      LTF = LT;
      fo = new City.Solid();
      DRY = 1;
      part();
      for (const _ of P.build(KT)) void _;
      part();
      far = mesh(fo, FM);
    };
    /* for tests without a picture: only the traffic */
    A.simT = () => {
      for (const _ of crewOf()) void _;
      traffic();
      spread();
      for (const p of TR) if (p.on) set(p, 0);
    };
    A.before = () => P.halls?.(KT);
    A.land = (d, m, N) => P.land?.(KT, d, m, N);
    return A;
  };
  /* ================= all of them ================= */
  const fillRing = (r, m, N, v) => {
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (let i = 0; i < r.length; i += 2) {
      x0 = Math.min(x0, r[i]);
      x1 = Math.max(x1, r[i]);
      z0 = Math.min(z0, r[i + 1]);
      z1 = Math.max(z1, r[i + 1]);
    }
    const k = HS / N,
      f = (q) => clamp(Math.floor((q - HX) / k), 0, N - 1);
    for (let j = f(z0); j <= f(z1); j++)
      for (let i = f(x0); i <= f(x1); i++) if (inRing(r, HX + (i + 0.5) * k, HX + (j + 0.5) * k)) m[j * N + i] = v;
  };
  Ax.fill = fillRing;
  const face = () => {
    for (const A of Ax.all)
      for (const k of Object.keys(A))
        if (!(k in Ax)) Object.defineProperty(Ax, k, { get: () => Ax.cur?.[k], configurable: !0, enumerable: !0 });
  };
  /* a plan file calls this */
  Ax.plan = (P) => {
    const A = make(P);
    A.i = Ax.all.length;
    Ax.all.push(A);
    /* the runways of all of them, for maps */
    Ax.rws = Ax.all.flatMap((q) => q.RW);
    face();
    if (!Ax.cur) Ax.use(0);
    return A;
  };
  let job = null;
  const TRASH = [];
  /* makes number i the active one: Pl.RW are his runways from now on */
  Ax.use = (i) => {
    if (i === Ax.i || !Ax.all[i]) return;
    if (Ax.cur) {
      job = null;
      if (Ax.cur.on) Ax.cur.free();
    }
    const A = (Ax.cur = Ax.all[i]);
    Ax.i = i;
    /* the traffic, the towers and his own way home stay with the last civil one */
    if (!A.plan.mil) {
      Pl.RW = A.RW;
      Ax.civ = A;
    }
    Ax.ao.copy(A.ao);
    for (let k = 0; k < 4; k++) {
      const g = (A.plan.glow || [])[k];
      g ? Ax.az[k].set(...g) : Ax.az[k].set(0, 0, 0, 0);
    }
    Ax.swap?.(A);
    if (typeof Ft !== 'undefined' && !A.plan.mil) Ft.swap?.();
  };
  /* the runway with this name, wherever it is; its airport becomes the active one */
  Ax.rw = (n) => {
    for (const A of [Ax.cur, ...Ax.all]) for (const r of A.RW) if (r.n === n || r.m === n) return (Ax.use(A.i), r);
    return null;
  };
  /* how high a building may be at a place, above the sea: low under the last miles before every runway */
  let CAP = null;
  Ax.cap = (x, z) => {
    CAP ??= Ax.all.filter((A) => !A.plan.mil).flatMap((A) =>
      A.RW.flatMap((r) => [
        [r.a[0], r.a[1], -r.ux, -r.uz],
        [r.b[0], r.b[1], r.ux, r.uz],
      ]),
    );
    let c = 1e9;
    for (const [a, b, ux, uz] of CAP) {
      const dx = x - a,
        dz = z - b,
        s = dx * ux + dz * uz;
      if (s < 40 || s > 9000) continue;
      const t = Math.abs(-dx * uz + dz * ux);
      if (t < 170 + s * 0.09) c = Math.min(c, GY + 10 + s * 0.028 + Math.max(0, t - 90) * 0.12);
    }
    return c;
  };
  Ax.sand = (x, z) => {
    for (const A of Ax.all) {
      const h = A.plan.ground?.(x, z);
      if (h !== undefined) return h;
    }
  };
  Ax.sandy = (x, z) => Ax.all.some((A) => A.plan.sandy?.(x, z));
  const NEAR = 14000;
  let owe = 0;
  /* which one is nearest, and is it time to build it or to let it go? */
  Ax.tend = (x, z, all) => {
    /* the base counts only for who is really there */
    let b = Ax.i,
      m = Math.hypot(x - Ax.cur.o[0], z - Ax.cur.o[1]) * 0.82 + (Ax.cur.plan.mil ? 1500 : 0);
    Ax.all.forEach((A, i) => {
      const d = Math.hypot(x - A.o[0], z - A.o[1]) + (A.plan.mil ? 1500 : 0);
      if (d < m) ((m = d), (b = i));
    });
    Ax.use(b);
    for (let i = 0; i < 8 && TRASH.length; i++) TRASH.pop()();
    const A = Ax.cur,
      d = Math.hypot(x - A.o[0], z - A.o[1]);
    if (!A.on && !job && d < NEAR) job = A.fine();
    else if (A.on && d > NEAR + 2500) {
      job = null;
      A.free();
    }
    if (!job) return;
    /* a few milliseconds of every frame, more when he is already close */
    /* while a house comes down it gets less, and a step that took longer than its share is paid back in the next pictures */
    const lim = all ? 1e9 : S.wreck || G.phys > 5 ? (d < 3500 ? 2 : 0.6) : d < 3500 ? 9 : 3;
    if (!all && owe > 0) {
      owe -= lim;
      return;
    }
    const t = performance.now();
    let u = 0;
    do {
      if (job.next().done) {
        job = null;
        break;
      }
      u = performance.now() - t;
    } while (u < lim);
    owe = all ? 0 : u - lim;
  };
  Ax.land = (d, m, N) => {
    for (const A of Ax.all) A.land(d, m, N);
  };
  Ax.before = () => {
    for (const A of Ax.all) A.before();
  };
  /* everything, once the city stands: LT adds a point of light */
  Ax.build = (LT) => {
    const t0 = performance.now();
    /* sharper at the low angles one sees a runway from */
    for (const k of ['tAsphalt', 'tConcrete', 'tTurf']) if (G.u[k]?.value) G.u[k].value.anisotropy = 8;
    for (const A of Ax.all) A.prep();
    Ax.tAt = atlas();
    for (const A of Ax.all) A.base(LT);
    tufts();
    if (typeof Fk !== 'undefined') {
      const end = Fk.end;
      Fk.end = () => {
        Ax.cur.crewNear();
        end();
      };
    }
    Ax.swap(Ax.cur);
    face();
    Ax.msLoad = Math.round(performance.now() - t0);
  };
  /* called once behind the loading picture, when everything that breaks is ready: the bays of the terminals are worked out for all airports
     (later that would be felt), the first airport is built, and every look exists that another one may want */
  Ax.ready = () => {
    for (const k in BAYS) for (const _ of bayKit(BAYS[k])) void _;
    const A = Ax.cur;
    for (const _ of A.fine()) void _;
    const m = (Ax.spare = new THREE.InstancedMesh(palmGeo(), palmMat(), 1));
    m.setMatrixAt(0, new THREE.Matrix4().makeScale(0.001, 0.001, 0.001).setPosition(0, -900, 0));
    m.setColorAt(0, COL('#fff'));
    m.frustumCulled = !1;
    if (Ax.all.some((q) => q.MAPLE.length)) {
      const t = new THREE.InstancedMesh(mapleGeo(), mapleMat(), 1);
      t.setMatrixAt(0, new THREE.Matrix4().makeScale(0.001, 0.001, 0.001).setPosition(0, -900, 0));
      t.setColorAt(0, COL('#fff'));
      t.frustumCulled = !1;
      m.add(t);
    }
    City.group.add(m);
  };
  Ax.fly = (dt, live = !0) => {
    const p = live && S.alive ? S.pos : G.cam.position;
    if (Ax.tuft) {
      if (Ax.spare?.visible && G.t > 1) Ax.spare.visible = !1;
      Ax.tend(p.x, p.z);
    }
    Ax.cur.fly(dt, live);
  };
  Pl.stands = [];
}
