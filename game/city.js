/* Tokyo: land, blocks, buildings, roads, rail, trees. Generated from real coastline, park, rail and road lines. */
const City = { chunks: [], flow: [], group: new THREE.Group(), prox: [], bridges: [] };
const SC = 900,
  SN = 58,
  SX = -25600,
  CH = 1024,
  CN = 48;
{
  const GCAR = `
float bx(float d,float h,float px){return clamp((h+px*.5-abs(d))/px,0.,1.)*min(1.,2.*h/px);}
/* one lane of traffic: s metres along the driving direction, l metres off the lane centre */
/* from high up the cars run together into streams: white where they come, red where they go, thick and thin, slow and fast */
vec3 stream(float s,float id,float px,vec2 dir,float busy){if(uNt<.05)return vec3(0.);float v=mix(8.,17.,h1(vec2(id,5.))),x=s-uTT*v,c=floor(x/27.),r=h1(vec2(c,id+3.)),d=(fract(x/27.)-.5)*27.,jam=smoothstep(.35,.75,vn(vec2(s*.004+uTT*.01,id)));
 float on=step(r,busy*(.55+.7*jam)*uOp.x),w=2.2+px*.8,g=exp(-d*d/(w*w)),av=busy*.17*uOp.x;float k=mix(on*g,av,smoothstep(9.,26.,px));vec2 vd=normalize(uCam.xz-vP.xz);float f=dot(vd,dir);
 return mix(vec3(1.,.035,.012)*.75,vec3(1.,.9,.72)*1.15,smoothstep(-.22,.22,f))*k*uNt*uNt*PWR;}
void lane(float s,float l,float id,float dens,float sp,float px,vec2 dir,inout vec3 alb,inout vec3 em){
  float v=sp*mix(.85,1.15,h1(vec2(id,3.))),x=s-uTT*v,P=21.,c=floor(x/P),r=h1(vec2(c,id));if(r>dens*uOp.x)return;
  float dx=(fract(x/P)-.5)*P-(h1(vec2(c,id+7.))-.5)*9.,q=h1(vec2(c,id+13.));
  /* close to the camera, and around a crash, the cars are real */
  vec2 cc=vP.xz-dir*dx;if(distance(cc,uNr.xy)<uNr.z)return;
#ifndef WAY
  for(int i=uZ;i<12;i++){if(uCr[i].z<0.)break;if(distance(cc+dir*(uCr[i].w-uTT)*v,uCr[i].xy)<uCr[i].z)return;}
#endif
  float b=bx(dx,2.2,px)*bx(l,.88,px);vec3 k=q<.36?vec3(.62):q<.6?vec3(.03):q<.82?vec3(.3):q<.9?vec3(.32,.03,.03):q<.96?vec3(.03,.08,.25):vec3(.5,.35,.05);
  float gl=bx(dx+.2,1.1,px)*bx(l,.72,px);alb=mix(alb,mix(k,vec3(.03),gl*.7),b);
  vec2 vd=normalize(uCam.xz-vec2(0.)-vP.xz);float f=dot(vd,dir);
  if(uNt>.05){float w=smoothstep(-.35,.5,f),t=smoothstep(.35,-.5,f);
   em+=(vec3(1.,.9,.72)*(bx(dx-2.1,.35,px)*bx(abs(l)-.62,.2,px)*9.*w+.05*exp(-abs(dx-7.)*.28)*exp(-l*l*.6)*step(2.,dx))+vec3(1.,.05,.02)*bx(dx+2.1,.3,px)*bx(abs(l)-.62,.2,px)*5.*t)*uNt*.55;}
}`;
  const VCOM = 'varying vec3 vP,vN;';
  /* ---------------- buildings ---------------- */
  const bvs =
    VCOM +
    `invariant gl_Position;
uniform vec4 uNk,uNk2;uniform vec4 uNkB[4];vec4 nkP(vec2 p){if(uNkB[0].w<.5)return uNk;float a=distance(p,uNk.xy),m=uNk2.y*1.15;vec4 r=uNk;for(int i=0;i<4;i++){if(uNkB[i].w<.5)break;float b=distance(p,uNkB[i].xy);if(b<m){m=b;r=uNkB[i];}}return uNk.w>.5&&uNk.z-a>560.&&a<m?uNk:r;}attribute vec4 iA,iB;attribute float iY;attribute vec2 aK;varying vec4 vL;varying vec2 vR;flat varying vec3 vS;flat varying float vF;
#ifdef NKV
flat varying vec3 vNk;
#endif
/* aK.x: 1 on the ridge line, aK.y: which part (0 wall, 1 roof slope, 2 gable end, 3 yard) */
void main(){float c=cos(iB.y),s=sin(iB.y);vec2 z=iA.zw;float cy=1e5;
#ifndef HP
 cy=seeY(iA.xy,length(z)*.5,12.);if(iY>=cy-.5){gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
 float hB=min(iB.x,cy-iY);vec3 p=position,l,n=normal;vS=vec3(iB.z,iB.w,iB.y);float sd=iB.z*977.;
 float r3=h1(vec2(sd,3.)),r5=h1(vec2(sd,5.));bool al=z.x>=z.y;float rh=0.,hip=0.;
 if(iB.w<.5&&r3<.74){rh=min(z.x,z.y)*(.2+.13*r5);hip=r5<.45?min(z.x,z.y)*.5/max(z.x,z.y):0.;}
 vF=aK.y<.5?(n.x>.5?2.:n.x<-.5?3.:n.z>.5?0.:1.):aK.y<1.5?4.:aK.y<2.5?(hip>0.?4.:5.):6.;
 if(aK.y>2.5){if(iY>4.5){gl_Position=vec4(2.,2.,2.,1.);return;}l=vec3(p.x*(z.x+2.8),4.22,p.z*(z.y+2.8));vS.z=99.;}
 else{vec2 q=p.xz;if(aK.y>.5){/* the roof is modelled with its ridge along local x; swap when the house is deeper than wide */
   if(aK.x>.5)q.x*=1.-2.*hip;vec2 o=q*(rh>0.?1.+vec2(.7)/z:vec2(1.));if(!al&&rh>0.){o=vec2(-o.y,o.x);n=vec3(-n.z,n.y,n.x);}q=o;}
  l=vec3(q.x*z.x,min(iY+p.y*iB.x+(aK.x>.5?rh:0.)-(aK.y>.5&&aK.x<.5&&rh>0.?.15:0.),cy),q.y*z.y);
  if(aK.y>.5){float h=(al?z.y:z.x)*.5;vec2 t=rh>0.?normalize(vec2(rh,h)):vec2(0.,1.);if(aK.y<1.5){vec2 dir=al?vec2(0.,sign(normal.z)):vec2(-sign(normal.z),0.);n=rh>0.?vec3(dir.x*t.x,t.y,dir.y*t.x):vec3(0.,1.,0.);}
   else{if(rh<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 dir=al?vec2(sign(normal.x),0.):vec2(0.,sign(normal.x));vec2 k=hip>0.?t:vec2(1.,0.);n=vec3(dir.x*k.x,k.y,dir.y*k.x);}}}
 vR=l.xz;vL=abs(normal.x)>.5?vec4(p.z*z.y,p.y*hB,z.y,iB.x):vec4(p.x*z.x,p.y*hB,z.x,iB.x);if(aK.y>.5)vL=vec4(l.xz,z);
 vP=vec3(iA.x+c*l.x-s*l.z,l.y,iA.y+s*l.x+c*l.z);vN=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
#ifdef NKV
 vNk=vec3(0.);
#endif
 /* the wave of the bomb has gone over it: what cannot stand leans away from it, breaks down and is a heap within seconds (nuke.js counts the same) */
 vec4 uNk=nkP(iA.xy);if(uNk.w>.5&&aK.y<2.5){vec2 o=iA.xy-uNk.xy;float D=length(o),t=(uNk.z-D)/uNk2.z;if(t>0.&&D<uNk2.y){float q=fract(iB.z*97.31),k=1.-smoothstep(uNk2.x,uNk2.y,D);if(q<k){float T=1.3+2.6*fract(q*7.7),e=clamp(t/T,0.,1.);e*=e;float lo=.035+.17*fract(q*13.3)*fract(q*13.3),m=mix(1.,lo,e),h=vP.y-4.;
   float j=h1(vP.xz*.37+q);vP.y=4.+h*m+(aK.y>.5||p.y>.5?1.:0.)*e*(j-.35)*min(9.,2.+iB.x*.05);/* a heap, not a slab: wide at the foot, drawn in and torn at the top */vP.xz=iA.xy+(vP.xz-iA.xy)*mix(1.,p.y>.5||aK.y>.5?.3+.5*j:1.08+.16*j,e);vP.xz+=o/max(D,1.)*(h*.42*sin(e*2.2)*(1.-.75*e)+e*(3.+h*m*.8))+(vec2(h1(vP.zx*.7),j)-.5)*e*min(iA.z,iA.w)*.35;
#ifdef NKV
   vNk=vec3(e,q,D);
#endif
  }else{
#ifdef NKV
   vNk=vec3(0.,1.,D);
#endif
  }}}
#ifdef HP
 vec2 u=(vP.xz+25076.)/49152.;gl_Position=vec4(u*2.-1.,1.-2.*(vP.y+20.)/1500.,1.);
#else
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
#endif
}`;
  /* every quarter was built in its own time: clay tiles here, slate there, white terraces, painted steel. A quarter is about 1.5 km across */
  const QTR = `float qid(vec2 p){p+=(vec2(vn(p/640.),vn(p/640.+37.))-.5)*900.;return h1(floor(p/1500.)+5.);}
vec3 qtr(vec2 p,float r,vec3 a,float fl){float q=qid(p);
 if(q<.24)return mix(vec3(.46,.185,.095),vec3(.4,.25,.15),r)*(fl>.5?vec3(.95,1.25,1.5):vec3(1.));
 if(q<.42)return mix(vec3(.1,.115,.14),vec3(.2,.19,.185),r)*(fl>.5?1.35:1.);
 if(q<.6)return mix(vec3(.55,.54,.51),vec3(.62,.6,.55),r);
 if(q<.7)return mix(vec3(.13,.2,.31),vec3(.26,.34,.41),r);
 return a;}
#define QC (vP.xz-vec2(cos(vS.z)*vR.x-sin(vS.z)*vR.y,sin(vS.z)*vR.x+cos(vS.z)*vR.y))
`;
  const bfs =
    VCOM +
    '\n#ifdef NKV\nflat varying vec3 vNk;\n#endif\n' +
    QTR +
    Surfaces.glsl +
    Surfaces.mat +
    Sg.glsl +
    `
` +
    Rm.shat +
    `
#ifndef HOUSE
` +
    Rm.glsl +
    `
#endif
varying vec4 vL;varying vec2 vR;flat varying vec3 vS;flat varying float vF;uniform vec4 uNeon[8];
#ifdef PIECE
varying vec3 vH;varying vec3 vQ;flat varying vec4 vJ;flat varying float vCut;
#endif
float pul(float x,float w,float a){a=max(a,1e-4);float l=x-.5*a,h=x+.5*a;return clamp((floor(h)*w+min(fract(h),w)-floor(l)*w-min(fract(l),w))/a,0.,1.);}
float bar(float d,float h,float p){return clamp((h+p*.5-abs(d))/p,0.,1.)*min(1.,2.*h/p);}
/* the colours of shop signs: mostly white and warm white, then red, green, blue, amber */vec3 vivid(float a){return a<.34?vec3(1.,.93,.82):a<.5?vec3(1.,.78,.5):a<.66?vec3(1.,.13,.07):a<.77?vec3(.1,.75,.3):a<.88?vec3(.13,.42,1.):a<.96?vec3(1.,.55,.08):vec3(.1,.8,.85);}
/* the sky as a window mirrors it, clouds and all */
vec3 skyG(vec3 R,vec3 p){vec3 c=skyL(R);if(R.y<=.01)return c;vec2 q=R.xz/(R.y+.14);float a=T3(vec3(q*.085+p.xz*4e-5,.37)).r,b=T3(vec3(q*.31+p.xz*9e-5,.4)).r,n=smoothstep(.02,.24,a*.8+b*.34-(1.13-uCov*.55));
 return mix(c,uSunC*(.075+.05*pow(max(dot(R,uSun),0.),6.))+uAmb*.26,n*smoothstep(.01,.16,R.y)*.85);}
/* light caught by the cracks: a greenish sheet edge, sparks where the sun hits */
vec3 crackL(vec4 g,vec3 E,float sv,float rs){return E*(vec3(.72,1.,.93)*g.y*.62+vec3(.42,1.02,.8)*g.z*1.15+vec3(.8,.95,.92)*g.w*.3)+uSunC*sv*(vec3(.8,1.,.95)*(g.y*g.y*.1+g.z*.12+g.w*.035)+(g.y+g.z)*pow(rs,30.)*.5);}
void main(){
 float sd=vS.x*977.,st=vS.y,D=length(vP-uCam);vec3 n=normalize(vN),V=(vP-uCam)/D,em=vec3(0.),a=vec3(.4);vec3 dpx=dFdx(vP),dpy=dFdy(vP);float dux=dFdx(vL.x);
 float r1=h1(vec2(sd,1.)),r2=h1(vec2(sd,2.)),r3=h1(vec2(sd,3.)),r4=h1(vec2(sd,4.));vec2 pxy=max(fwidth(vL.xy),vec2(1e-3));gL=log2(max(length(dpx)+length(dpy),1e-3)*.6);
 float ao=skyAO(vP,n),soot=burnt(vP),w=0.,sv=sunVis(vP,n);vec3 gc=vec3(0.),lp=vec3(0.);float aom=1.;
#ifndef HOUSE
 /* the room behind the pane: where one looks in (rU, rD, rX), its light (rA, rL, rP), and how much of it shows (rK through the glass, rB where the glass is gone) */
 float rk=0.,rB=0.;vec2 rX=vec2(0.);vec3 rD=vec3(0.),rA=vec3(0.),rL=vec3(0.),rP=vec3(0.),rK=vec3(0.);vec4 rU=vec4(0.);
#endif
#ifdef PIECE
#include_piece
#endif
#define YARD a=r1<.3?mix(vec3(.08,.12,.045),vec3(.15,.18,.075),FB(vP.xz,.4)):mix(vec3(.17),vec3(.33,.32,.3),r2)*(.82+.34*FB(vP.xz,.7));if(r1>.3&&st>.5){float k=bar(fract(vL.x/2.5)*2.5-1.25,.06,pxy.x)*step(vL.w*.32,abs(vL.y));a=mix(a,vec3(.6),k*.6);}n=vec3(0,1,0);
#ifdef HOUSE
 if(vF>5.5){YARD}
 else if(vF>3.5&&vF<4.5){ /* roof */
  float px=pxy.x+pxy.y;
  a=r1<.24?vec3(.15,.165,.195):r1<.42?vec3(.25,.17,.125):r1<.62?vec3(.085,.16,.31):r1<.8?vec3(.43,.165,.085):r1<.92?vec3(.4,.41,.41):vec3(.13,.25,.17);if(r2<.78)a=qtr(QC,r1,a,0.);bool al=vL.z>vL.w;{/* on the hips the roof falls the other way */vec2 cn=vec2(cos(vS.z),sin(vS.z));if(n.y<.995)al=abs(dot(n.xz,vec2(-cn.y,cn.x)))>abs(dot(n.xz,cn));}float q=al?vL.y:vL.x,ru=al?vL.x:vL.y;
  if(n.y<.995){
#ifdef TK_MAT
   /* real tiles, lying the way the roof falls */
   {float wm=smoothstep(a.b*1.35,a.b*1.7,a.r),pt=1.-wm>.5?step(a.r*1.25,max(a.b,a.g)):0.,k=wm>.5?(r3<.5?0.:2.):pt>.5?3.:1.;vec3 kc;vec3 kn=scan(k,vec2(ru+r3*31.,abs(q)/n.y+r2*17.),k<.5?4.2:k<1.5?3.6:k<2.5?3.4:3.,px*.6,kc);float kl=dot(kc,vec3(.27,.6,.13)),La=dot(a,vec3(.27,.6,.13));
    vec3 ka=a*mix(1.,kl,.92);if(wm>.5)ka=mix(ka,La*1.2*kc,.62);a=mix(ka,ka*(.8+.4*fb(vR*.35+sd)),1.);float cs=cos(vS.z),sn=sin(vS.z);vec3 Tn=al?vec3(cs,0.,sn):vec3(-sn,0.,cs),Dn=normalize(vec3(n.xz*n.y,-dot(n.xz,n.xz)).xzy);n=normalize(n+(Tn*kn.x-Dn*kn.y)*1.1*smoothstep(1.2,.1,px));}
#else
   a*=.8+.36*pul(q/.34,.62,px/.34);a*=.86+.22*pul(ru/.42,.7,px/.42)*smoothstep(1.,.2,px);
#endif
   a=mix(a,a*1.7+.03,1.-smoothstep(.16,.16+px,abs(q)));
   if(r4>.84&&n.z>0.&&abs(ru)<(al?vL.z:vL.w)*.36){float m=abs(abs(q)-(al?vL.w:vL.z)*.24);if(m<(al?vL.w:vL.z)*.17){a=mix(vec3(.018,.026,.055),vec3(.32),max(bar(fract(ru/1.05)*1.05-.52,.025,px),bar(fract(q/1.6)*1.6-.8,.025,px)));vec3 R=reflect(V,n);em+=skyL(vec3(R.x,max(R.y,.01),R.z))*.22;}}}
  else{ /* a flat roof on a house or a small works: felt or painted sheet, joints, machines, panels, a hatch */
   vec2 e=vL.zw*.5-abs(vL.xy);float ed=min(e.x,e.y);a=r1<.4?vec3(.4,.4,.385):r1<.6?vec3(.27,.285,.29):r1<.8?vec3(.52,.51,.48):r1<.92?vec3(.36,.3,.25):vec3(.2,.31,.25);if(r2<.7)a=qtr(QC,r1,a,1.);a*=.74+.46*FB(vR+sd*3.,.22)+.12*VN(vR,1.7);
   float fd=smoothstep(2.4,.5,px);vec2 jq=abs(fract(vL.xy/vec2(3.6,5.4)+.5)-.5)*vec2(3.6,5.4);a*=1.-.2*fd*(1.-smoothstep(.03,.03+px,min(jq.x,jq.y)));a*=1.-.3*smoothstep(.55,.75,fb(vR*.13+sd*5.));
   if(r4>.52&&min(vL.z,vL.w)>11.){vec2 h=vL.zw*.5-2.6;vec2 o=vL.xy-vec2(0.,(r2-.5)*vL.w*.2);float in1=step(abs(o.x),h.x*.72)*step(abs(o.y),h.y*.55);float ro=fract(o.y/2.6);float pn=step(ro,.66)*in1;vec3 pc=mix(vec3(.016,.026,.06),vec3(.3),max(bar(fract(o.x/1.05)*1.05-.52,.03,px),bar(ro*2.6-.86,.03,px))*fd);vec3 R=reflect(V,normalize(vec3(.1,1.,-.25)));a=mix(a*(1.-.45*in1*step(.66,ro)*step(ro,.86)),pc,pn);em+=skyL(vec3(R.x,max(R.y,.01),R.z))*.16*pn;}
   else if(ed>1.2){vec2 g=vR/3.3+sd,c=floor(g),f=(fract(g)-.5)*3.3;float k=h1(c+sd);if(k<.3*smoothstep(.42,.62,VN(c*.19+sd*7.,1.))){vec2 b=vec2(.5+.7*h1(c+3.),.4+.6*h1(c+5.));float sh=bar(f.x-.5,b.x,px)*bar(f.y+.45,b.y,px),bo=bar(f.x,b.x,px)*bar(f.y,b.y,px),t=h1(c+9.);vec3 u=t<.6?vec3(.52,.53,.54):t<.8?vec3(.34,.37,.39):vec3(.6,.58,.52);float fan=smoothstep(.36,.32,length(vec2(fract(f.x/b.x*.5+.5)-.5,f.y/b.y*.5)));a*=1.-.55*sh*fd;a=mix(a,mix(u,vec3(.06),fan*step(t,.6)*.85),bo*fd);}float du=bar(vL.y-vL.w*(r2-.5)*.5,.3,px)*step(abs(vL.x),vL.z*.34)*step(.4,r3);a=mix(a,vec3(.5,.51,.5),du*fd);}
   a=mix(a,vec3(.44,.43,.41),1.-smoothstep(.24,.24+px,ed));a*=1.-.3*smoothstep(1.4,.0,ed-.24)*step(.24,ed);}
  a*=.78+.44*FB(vR+sd,.9);
 }else{ /* walls */
  float side=vF>1.5?1.:0.,u=vL.x+vL.z*.5,v=vL.y,fh=2.9,bw=2.4+r2*1.5,gf=step(v,2.9)*(1.-side),ww=mix(.5+.18*r2,.3+.14*r4,side),wh=mix(.4+.12*r4,.68,gf);
  if(vF>4.5){u=dot(vL.xy,abs(vL.x)>abs(vL.y)*vL.z/vL.w?vec2(0.,1.):vec2(1.,0.))+20.;v=99.;}
  a=r1<.26?vec3(.76,.71,.61):r1<.4?vec3(.7,.56,.4):r1<.5?vec3(.66,.67,.65):r1<.6?vec3(.42,.24,.15):r1<.74?vec3(.82,.81,.78):r1<.82?vec3(.4,.53,.63):r1<.89?vec3(.76,.57,.28):r1<.95?vec3(.62,.32,.22):vec3(.5,.61,.42);
  vec2 q=vec2(u/bw,v/fh),px=pxy/vec2(bw,fh),c=floor(q);float nr=smoothstep(1.1,.35,max(px.x,px.y)),dt=smoothstep(.42,.1,max(px.x,px.y)),inb=step(.6,u)*step(u,vL.z-.6)*step(v,vL.w-1.1)*step(vF,4.5),keep=step(h1(c+sd+77.),side>.5?.45:.78);
  float off=mix((1.-wh)*.62,.07,gf);
  /* two-tone cladding, a plinth, gutters and downpipes */if(r4>.52&&v<fh*1.02)a=mix(a,r3<.3?vec3(.3,.2,.13):r3<.6?vec3(.36,.36,.35):vec3(.5,.42,.32),.85);a*=1.-.1*pul(v/.42,.09,pxy.y/.42);a=mix(a,vec3(.25,.25,.24),1.-smoothstep(.38,.38+pxy.y,v));{float dp=bar(u-.28,.05,pxy.x)*step(vF,4.5);a=mix(a,vec3(.2,.17,.15),dp*.8);}
  w=pul(q.x+ww*.5-.5,ww,px.x)*pul(q.y-off,wh,px.y)*inb*mix(mix(1.,.5,side),keep,nr);
  vec2 fm=(vec2(fract(q.x+ww*.5-.5)-ww*.5,fract(q.y-off)-wh*.5))*vec2(bw,fh),hf=vec2(ww*bw,wh*fh)*.5;
  a*=.84+.26*fb(vec2(u*.35+sd,v*.09));float fr=0.;if(dt>0.){vec2 d=hf-abs(fm);fr=1.-smoothstep(.05,.05+pxy.x,min(d.x,d.y));fr*=dt*step(0.,min(d.x,d.y));}
  float sil=dt*bar(fm.y+hf.y+.07,.06,pxy.y)*step(abs(fm.x),hf.x+.1)*inb*keep;a=mix(a,a*1.25+.03,sil);a*=1.-.35*dt*smoothstep(.5,.0,-(fm.y+hf.y+.13))*step(fm.y,-hf.y-.13)*step(abs(fm.x),hf.x)*inb*keep;
  a=mix(a,vec3(.5),fr*w);w*=1.-fr;
  if(vF<4.5&&dt>.01){float hh=h1(c+sd*1.3),lx=(q.x-c.x-.5)*bw,ly=v-c.y*fh;float dr=step(abs(c.x-floor(r3*4.+1.)),.1)*gf*(1.-step(.5,vF));
   /* front door with a lamp and a step */{float d=bar(lx,.48,pxy.x)*bar(ly-1.18,1.08,pxy.y)*dr;w*=1.-dr*step(abs(lx),.95);a=mix(a,r2<.4?vec3(.17,.09,.05):r2<.7?vec3(.08,.1,.12):vec3(.4,.38,.34),d*dt);a=mix(a,vec3(.7),bar(lx-.34,.03,pxy.x)*bar(ly-1.1,.16,pxy.y)*dr*dt);em+=vec3(1.,.75,.45)*bar(lx+.75,.09,pxy.x)*bar(ly-1.95,.12,pxy.y)*dr*(.03+uNt*1.4)*(1.-soot);}
   /* balcony upstairs, washing on the pole */float bl=step(.45,h1(vec2(floor(c.x*.5),sd+3.)))*step(.5,c.y)*(1.-side)*inb;{float b=pul(ly/1.05,1.,pxy.y/1.05)*step(ly,1.05)*bl;vec3 bc=mix(a*.5,a*1.15,pul(lx/.12,.42,pxy.x/.12));bc=mix(bc,vec3(.35,.37,.38),bar(ly-1.02,.05,pxy.y));a=mix(a,bc,b*dt);w*=1.-b*dt;
    float it=floor(u/.52),hi=h1(vec2(it,c.y+sd));float cl=step(.42,h1(vec2(floor(c.x*.5),sd+9.)))*step(.3,hi)*bar(fract(u/.52)*.52-.26,.13+.09*h1(vec2(it,sd)),pxy.x)*step(1.95-.35-.75*h1(vec2(it,sd+5.)),ly)*step(ly,1.95)*bl;vec3 cc=hi<.55?vec3(.66,.66,.64):hi<.7?vec3(.16,.24,.42):hi<.8?vec3(.5,.16,.14):hi<.9?vec3(.55,.45,.2):vec3(.2,.2,.22);a=mix(a,cc*(.8+.2*sin(u*40.)),cl*dt);w*=1.-cl*dt;a=mix(a,vec3(.6),bar(ly-1.97,.02,pxy.y)*bl*dt*.8);}
   /* air conditioner outside */float ac=step(.62,hh)*step(vF,4.5)*(1.-dr)*(1.-bl)*inb;{vec2 k=vec2(lx-bw*.5+.62,ly-(c.y<.5?.34:.42));float b=bar(k.x,.4,pxy.x)*bar(k.y,.29,pxy.y)*ac;vec3 ab=mix(vec3(.62,.61,.57),vec3(.1),smoothstep(.23,.2,length(k+vec2(.09,0.)))*(.6+.4*step(.5,fract(length(k+vec2(.09,0.))*24.))));a=mix(a,ab,b*dt);w*=1.-b*dt;a*=1.-.35*dt*ac*bar(k.x,.4,pxy.x)*step(k.y,-.29)*step(-.5,k.y);}
   /* shutter box over the wide windows */{float b=bar(fm.y-hf.y-.13,.12,pxy.y)*step(abs(fm.x),hf.x+.06)*inb*keep*(1.-side)*step(.5,r2);a=mix(a,vec3(.47,.46,.43),b*dt);}
  }
  /* has something burst nearby? the wave takes a moment to arrive, and each pane a moment to give */
  vec4 pg=vec4(0.);vec2 ptl=vec2(0.);float bk=0.,bel=0.;
#ifdef PIECE
  bk=vJ.x;bel=uT-vTm;
#endif
  if(w>.002){vec3 PT=normalize(cross(vec3(0,1,0),n));if(dot(dpx,PT)*dux<0.)PT=-PT;vec3 pc=vP-PT*fm.x-vec3(0.,fm.y,0.);float hb=h1(c+sd+61.);vec2 bc=(h2(c+sd+3.1)-.5)*hf*1.1;
   for(int i=uZ;i<uImpN;i++){float d=length(pc-uImp[i].xyz),b=1.-d/(uImp[i].w*3.4),te=uT-uImT[i]-d*.0072-.05*hb;if(b>0.&&te>0.&&hb<b*b*1.9){if(b>bk){bk=b;if(d<uImp[i].w*.8)bc=mix(bc,clamp(vec2(dot(uImp[i].xyz-pc,PT),uImp[i].y-pc.y),-hf*.7,hf*.7),.75);}bel=max(bel,te);}}
   if(bk>0.&&bk<1.5&&hb<bk*bk*1.9)pg=pane(fm,hf,bc,h1(c+sd+71.)*97.,clamp(bk*.95,.05,1.),bel,max(pxy.x,pxy.y),ptl);}
  if(w>.002){float cr=h1(c+sd*.71);vec3 N2=normalize(n+vec3(ptl,ptl.x)+(vec3(h2(c+sd),cr)-.5)*.02);vec3 R=reflect(V,N2);float F=mix(.06,1.,pow(1.-max(dot(-V,n),0.),5.));vec3 env=mix(vec3(.12)/PI*(uSide*1.3+uSunC*.12),skyL(vec3(R.x,max(R.y,.01),R.z)),R.y<0.?.2:clamp(ao*1.25,0.,1.));env+=uSunC*sv*pow(max(dot(R,uSun),0.),2600.)*90.;
   vec3 inn=mix(vec3(.03,.032,.034)*(uSide+uAmb)*.35*(.5+cr),vec3(.33,.32,.3)/PI*(uSide*1.3+uSunC*max(dot(n,uSun),0.)*sv*.5)*.6,step(.5,h1(c+sd+31.))*.8*step(abs(fract(q.x*2.)-.5),.2+.3*cr));
   float p=clamp(.5*min(.4+1.5*r2*r3,1.15),0.,.9),li=mix(p*.85,step(1.-p,cr),nr)*uNt*.2*mix(1.,.55+.9*h1(c+sd+17.),nr);gc=env*F+inn*(1.-F)+mix(vec3(1.,.66,.36),vec3(1.,.88,.7),mix(.5,h1(c+sd+5.),nr))*li;gc=mix(gc,inn*.6+uSide*.012,pg.x)+crackL(pg,uSide*1.3/PI,sv,max(dot(R,uSun),0.));gc*=1.-soot;}
 }
#else
 if(vF>5.5){YARD}
 else if(vF>3.5&&vF<4.5){ /* flat roofs */
  vec2 e=vL.zw*.5-abs(vL.xy);float ed=min(e.x,e.y),px=pxy.x+pxy.y;
    a=r1<.32?vec3(.4,.4,.385):r1<.44?vec3(.25,.265,.27):r1<.64?vec3(.55,.545,.52):r1<.76?vec3(.17,.34,.235):r1<.86?vec3(.43,.29,.215):vec3(.25,.35,.44);if(r2<.6&&vP.y<60.)a=qtr(QC,r1,a,1.);a*=.72+.5*FB(vR+sd*3.,.22)+.12*VN(vR,1.7);
    if(st>5.5&&st<6.5){a=r1<.26?vec3(.36,.375,.39):r1<.46?vec3(.12,.23,.4):r1<.62?vec3(.17,.33,.24):r1<.8?vec3(.5,.49,.46):vec3(.4,.2,.13);bool al=vL.z>vL.w;float ln=al?vL.x:vL.y,cr=al?vL.y:vL.x;a*=.84+.32*mix(.5,pul(ln/.75,.5,px/.75),smoothstep(1.2,.3,px));a*=.62+.66*fb(vR*(al?vec2(.45,.05):vec2(.05,.45))+sd);a=mix(a,vec3(.44,.48,.5),bar(fract(ln/12.)*12.-6.,.8,px)*step(.8,abs(cr))*step(abs(cr),(al?vL.w:vL.z)*.42)*.75);a=mix(a,vec3(.5),bar(cr,.35,px)*.6);a=mix(a,a*vec3(1.3,.8,.55),smoothstep(.6,.8,fb(vR*.11+sd*3.))*.6);}
    float par=1.-smoothstep(.32,.32+px,ed);a=mix(a,vec3(.44,.43,.41),par);vec2 sL=uSun.xz/max(uSun.y,.3);float ps=smoothstep(1.2,.0,ed-.32)*(1.-par);a*=1.-.45*ps;
    float fa=smoothstep(2.2,.55,px)*smoothstep(-20.,10.,distance(vP.xz,uRf.xy)-uRf.z);if(fa>0.&&ed>1.3&&st<5.5){ /* plant: air handlers, ducts, tanks with their shadows */
     vec2 g=vR/3.1+sd,c=floor(g),f=(fract(g)-.5)*3.1;float k=h1(c+sd),wd=(st>1.5?.3:.2)*smoothstep(.42,.62,VN(c*.19+sd*7.,1.));vec2 b=vec2(.5+.75*h1(c+3.),.45+.7*h1(c+5.));vec2 Ld=vec2(dot(sL,vec2(cos(vS.z),sin(vS.z))),dot(sL,vec2(-sin(vS.z),cos(vS.z))))*.9;float shd=0.;
     for(int i=uZ;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.),cc=c+o;if(h1(cc+sd)>=wd)continue;vec2 bb=vec2(.5+.75*h1(cc+3.),.45+.7*h1(cc+5.)),qq=f-o*3.1+Ld*.5;shd=max(shd,step(abs(qq.x),bb.x+abs(Ld.x)*.5)*step(abs(qq.y),bb.y+abs(Ld.y)*.5));}a*=1.-.6*shd*fa;
     if(k<wd){float bo=bar(f.x,b.x,px)*bar(f.y,b.y,px);float t=h1(c+9.);vec3 u=t<.6?vec3(.5,.51,.52):t<.8?vec3(.33,.36,.38):vec3(.58,.56,.5);float fan=smoothstep(.36,.32,length(vec2(fract(f.x/b.x*.5+.5)-.5,f.y/b.y*.5)));u=mix(u,vec3(.06),fan*step(t,.6)*.85);a=mix(a,u,bo*fa);}
     float du=bar(vR.y-vL.w*(r2-.5)*.5,.35,px)*step(abs(vR.x),vL.z*.36)*step(.45,r3);a=mix(a,vec3(.5,.51,.5),du*fa);}
    if(r4<.1&&st<5.5&&ed>2.){vec3 gg=mix(vec3(.06,.1,.035),vec3(.13,.17,.06),FB(vR,1.3));a=mix(a,gg,smoothstep(2.,2.4,ed)*smoothstep(.35,.5,fb(vR*.2+sd)));}
    if(min(vL.z,vL.w)>27.&&vP.y>95.&&r2<.6){float d=length(vL.xy);a=mix(a,vec3(.13,.27,.19),step(d,11.));a=mix(a,vec3(.75),clamp(bar(d-10.,.3,px)+(bar(abs(vL.x)-2.6,.42,px)*step(abs(vL.y),4.)+bar(vL.y,.42,px)*step(abs(vL.x),2.6)),0.,1.));}
 }else if(st>8.5){ /* roof-top billboard */
  float u=vL.x/vL.z+.5,v=vL.y/vL.w;a=vec3(.2);float f=vF<1.5?1.:0.;vec2 g=vec2(u*vL.z/vL.w,v);float t=floor(uT*.18+sd*3.);float k=step(.86,r1);vec3 c1=vivid(h1(vec2(sd,k*t+11.))),c2=vivid(h1(vec2(sd,k*t+12.)));float sh=r2<.33?smoothstep(.02,.0,length(g-vec2(vL.z/vL.w*.28,.5))-.3):r2<.66?step(.5,fract(g.x*.9+g.y*.6)):step(g.y,.32);vec3 ad=mix(c1,c2,sh);float hh=vL.w*.5,ww=hh*4.;float fs=vF>.5&&vF<2.5?-1.:1.;vec2 q=vec2(fs*(vL.x)/min(ww,vL.z*.92)+.5,.5-(vL.y-vL.w*.5)/(min(ww,vL.z*.92)*.25));vec2 dq=vec2(fs/min(ww,vL.z*.92),4./min(ww,vL.z*.92));vec2 tx=sgg(32.+floor(h1(vec2(sd,k*t+21.))*31.99),q,dFdx(vL.xy)*vec2(dq.x,-dq.y),dFdy(vL.xy)*vec2(dq.x,-dq.y));ad=mix(ad,vec3(1.)-step(.6,dot(ad,vec3(.33)))*.95,max(tx.r,tx.g));ad*=step(.03,min(min(u,1.-u)*vL.z/vL.w,min(v,1.-v)));ad=mix(vec3(dot(ad,vec3(.33))),ad,.45+.55*uNt);a=mix(a,ad*.5,f);
  em+=ad*f*(1.-soot)*(uNt*1.5+k*.1/max(uSunC.g*.02+.1,.1)*.12);
 }else{ /* walls */
  float side=vF>1.5?1.:0.,fs=vF>.5&&vF<2.5?-1.:1.;/* which way words run on this side */float u=vL.x+vL.z*.5,v=vL.y,fh=3.,bw=2.6,ww=.42,wh=.42,gl=0.;vec3 tint=vec3(.9,1.,1.05);
  if(st<1.5){bw=6.+r2;ww=.985;wh=.56;a=r1<.26?vec3(.78,.73,.63):r1<.38?vec3(.62,.4,.27):r1<.54?vec3(.76,.755,.73):r1<.65?vec3(.5,.255,.17):r1<.76?vec3(.74,.55,.34):r1<.85?vec3(.4,.53,.6):r1<.93?vec3(.8,.62,.5):vec3(.53,.6,.41);}
  else if(st<2.5){fh=3.7;bw=2.2+r2*1.5;ww=.55+.2*r3;wh=.48+.12*r4;a=r1<.28?vec3(.74,.7,.61):r1<.42?vec3(.6,.6,.585):r1<.56?vec3(.68,.53,.38):r1<.69?vec3(.5,.215,.145):r1<.77?vec3(.36,.37,.39):r1<.88?vec3(.6,.38,.26):vec3(.35,.5,.56);}
  else if(st<3.5){fh=3.8;bw=1.5+r2*.6;ww=.95;wh=.46+.1*r3;a=r1<.45?vec3(.78,.785,.775):r1<.68?vec3(.57,.58,.6):r1<.84?vec3(.5,.4,.32):vec3(.3,.38,.48);gl=.35;}
  else if(st<4.5){fh=4.1;bw=r4<.5?1.5:1.8;ww=.965;wh=r3<.4?.965:.9;a=r1<.4?vec3(.2,.22,.24):r1<.7?vec3(.46,.48,.5):vec3(.09,.1,.11);gl=1.;tint=r2<.34?vec3(.5,.76,1.):r2<.52?vec3(.55,.9,.84):r2<.72?vec3(.92,.95,1.):r2<.84?vec3(1.,.8,.56):vec3(.42,.46,.52);}
  else if(st<5.5){fh=4.1;bw=3.1;ww=.66;wh=.94;a=r1<.6?vec3(.77,.775,.76):vec3(.36,.38,.41);gl=.8;tint=vec3(.75,.88,.97);}
  else if(st<6.5){fh=6.;bw=9.;ww=.3;wh=.16;a=r1<.4?vec3(.64,.66,.68):r1<.6?vec3(.26,.42,.58):vec3(.68,.63,.52);a*=.8+.36*pul(u/.6,.5,pxy.x/.6);if(v<5.5&&side<.5){float d=pul(u/9.,.55,pxy.x/9.);a=mix(a,vec3(.33,.35,.36)*(.8+.3*pul(v/.5,.5,pxy.y/.5)),d);}}
  else{fh=99.;ww=0.;a=r1<.5?vec3(.45,.45,.44):vec3(.34,.35,.36);a*=mix(1.,.62+.6*pul(v/.32,.5,pxy.y/.32),step(.42,r2)*step(.5,fract(u/3.6+r3))*smoothstep(.5,.15,pxy.y));}
  vec2 q=vec2(u/bw,v/fh),px=pxy/vec2(bw,fh);vec2 c=floor(q);float nr=smoothstep(1.1,.35,max(px.x,px.y)),dt=smoothstep(.42,.1,max(px.x,px.y));
  float inb=step(.6,u)*step(u,vL.z-.6)*step(v,vL.w-1.1);
  float keep=1.;if(side>.5&&st<3.5)keep=step(h1(vec2(c.x,sd+2.)),st<1.5?.16:.34);
  float off=(1.-wh)*.62;w=ww<.01?0.:pul(q.x+ww*.5-.5,ww,px.x)*pul(q.y-off,wh,px.y)*inb*mix(mix(1.,.5,side*step(st,3.5)),keep,nr);
  float fl=st<1.5&&side<.5?1.:0.;vec2 fm=(vec2(fract(q.x+ww*.5-.5)-ww*.5,fract(q.y-off)-wh*.5))*vec2(bw,fh),hf=vec2(ww*bw,wh*fh)*.5;
  a*=.84+.26*fb(vec2(u*.35+sd,v*.09))-.1*smoothstep(.5,.75,vn(vec2(u*1.1+sd,v*.05)));
  if(st<3.5){a=mix(vec3(dot(a,vec3(.3,.55,.15))),a,.8);float ta=smoothstep(.1,.025,max(pxy.x,pxy.y));if(ta>0.&&r3<.68){float rw=floor(v/.078);vec2 tq=vec2(u/.235+.5*mod(rw,2.),v/.078);float jt=pul(tq.x+.03,.06,pxy.x/.235)+pul(tq.y+.07,.14,pxy.y/.078);a*=1.+ta*((h1(vec2(floor(tq.x),rw)+sd)-.5)*.2-.3*min(jt,1.)*smoothstep(.05,.015,max(pxy.x,pxy.y)));}
   /* rain streaks below the parapet, dirt near the ground */float sk=smoothstep(.45,.9,VN(vec2(u*2.1+sd,v*.05),1.))*smoothstep(16.,0.,vL.w-v);a*=1.-.3*sk;a*=1.-.22*smoothstep(3.2,.2,vP.y-4.)*(.6+.8*VN(vec2(u+sd,v),1.1));}
  if(st>1.5&&st<3.5)a*=1.+.12*pul(u/(bw*3.)+.04,.08,pxy.x/(bw*3.));
  a*=1.-.18*pul(q.y,.045,px.y)*step(1.5,st);
  if(fl>.5){ /* balconies */
   float ty=floor(r3*3.);float bal=pul(q.y,.36,px.y)*inb;vec3 bc=ty<1.?a*1.16:ty<2.?a*vec3(.55,.62,.68):mix(a*.45,a*1.1,pul(u/.14,.45,pxy.x/.14));float un=floor(u/(bw)),rr=h1(vec2(un,c.y)+sd);
   if(dt>0.){float fx=(fract(u/bw)-.5)*bw;float fu=step(.7,rr)*bar(fx-(rr-.85)*8.,.55+.5*h1(vec2(rr,1.)),pxy.x)*step(.09,fract(q.y))*step(fract(q.y),.385);bc=mix(bc,mix(vec3(.62),vivid(rr*7.3)*.5+.08,.45),fu*dt*(1.-uNt));}
   a=mix(a,bc,bal);w*=.9;float slab=pul(q.y+.055,.055,px.y)*inb;a=mix(a,a*1.25+.05,slab);
   float pt=bar(fract(u/bw)*bw-.06,.06,pxy.x)*inb*(1.-bal);a=mix(a,vec3(.62,.62,.6),pt);w*=1.-pt;}
  float gr=step(v,4.3)*step(st,5.5)*step(vP.y-v,6.);float us=u/5.2,uc=floor(us),ur=h1(vec2(uc,sd+4.));if(gr>.5){w=pul(us,.86,pxy.x/5.2)*step(.25,v)*step(v,3.05)*mix(1.,.4,side);float bd=bar(v-3.55,.38,pxy.y)*pul(us+.02,.9,pxy.x/5.2)*step(ur,st<1.5?.35:.72)*(1.-side*.6);vec3 sg=vivid(h1(vec2(uc,sd+8.)));{vec2 q=vec2((fract(us+.02)-.45)*fs*5.2/2.72+.5,.5-(v-3.55)/.68);vec2 dq=vec2(.3676*fs,1.47);vec2 tx=sgg(32.+floor(h1(vec2(uc,sd+14.))*31.99),q,vec2(dFdx(u)*dq.x,-dFdx(v)*dq.y),vec2(dFdy(u)*dq.x,-dFdy(v)*dq.y));vec3 ink=dot(sg,vec3(.3,.6,.1))>.5?vec3(.05,.045,.06):vec3(1.,.98,.92);sg=mix(sg*(.86+.14*step(.5,fract(ur*7.))),ink,max(tx.r,tx.g*.75));}sg=mix(vec3(dot(sg,vec3(.33))),sg,.55+.45*uNt);a=mix(a,sg*.45+.05,bd);em+=sg*bd*uNt*.42*step(ur,.6);}
  if(r4<.3&&st<3.5&&vL.w<60.&&side<.5){float hh=min(vL.w-3.,5.+floor(r2*7.)*1.5);float bl=bar(u-1.05,.52,pxy.x)*step(5.,v)*step(v,hh);float bi=floor(v/1.5);vec3 k=vivid(h1(vec2(bi,sd+5.)));float bk=h1(vec2(bi,sd+15.));vec2 q=vec2((u-1.05)*fs/1.+.5,.5-(fract(v/1.5)-.5)*1.5/.3);vec2 dq=vec2(fs,3.33);vec2 tx=sgg(32.+floor(fract(bk*17.3)*31.99),q,vec2(dFdx(u)*dq.x,-dFdx(v)*dq.y),vec2(dFdy(u)*dq.x,-dFdy(v)*dq.y));vec3 ink=dot(k,vec3(.3,.6,.1))>.5?vec3(.05):vec3(1.,.98,.92);k=mix(k,ink,max(tx.r,tx.g*.7));k*=1.-.5*bar(fract(v/1.5)*1.5,.04,pxy.y);k=mix(vec3(dot(k,vec3(.33))),k,.6+.4*uNt);a=mix(a,k*.5+.04,bl);w*=1.-bl;em+=k*bl*uNt*.5;}
  float fr=0.;if(dt>0.&&w>.0&&gr<.5&&gl<.9){vec2 d=hf-abs(fm);fr=1.-smoothstep(.05,.05+pxy.x,min(d.x,d.y));fr=max(fr,bar(fm.x,.03,pxy.x)*step(ww*bw,2.6)*step(1.1,ww*bw));fr*=dt;}
  float sil=dt*bar(fm.y+hf.y+.07,.06,pxy.y)*step(abs(fm.x),hf.x+.1)*inb*step(st,2.5)*(1.-fl)*keep;a=mix(a,a*1.25+.03,sil);a*=1.-.35*dt*smoothstep(.5,.0,-(fm.y+hf.y+.13))*step(fm.y,-hf.y-.13)*step(abs(fm.x),hf.x)*inb*step(st,2.5)*(1.-fl)*keep;
  aom=fl>.5?1.-.55*w:1.;a=mix(a,st<1.5?vec3(.5):vec3(.2,.21,.22),fr*w);w*=1.-fr;
  float cr=h1(c+sd*.71),cf=h1(vec2(c.y,sd));
  /* plant floors every fifteen or so storeys, corner piers, and depth: windows sit behind the wall */
  float jam=0.;if(st>1.5&&st<5.5&&vP.y>30.){float nn=13.+floor(r3*8.),lv=step(nn-1.5,mod(floor((vP.y-4.)/fh),nn));vec3 lc2=mix(a*.55,vec3(.2,.21,.22),.5)*(.7+.55*pul(v/.28,.5,pxy.y/.28));a=mix(a,lc2,lv);w*=1.-lv;float cp=(1.-smoothstep(1.,1.+pxy.x,min(u,vL.z-u)));a=mix(a,a*.8+.1,cp*.6);w*=1.-cp*step(st,3.5);if(st>3.5&&st<4.5){float k=h1(vec2(sd,7.));if(k<.3){float fi=bar(fract(u/(bw*2.))*bw*2.-bw,.13,pxy.x);a=mix(a,vec3(.6,.62,.64),fi);w*=1.-fi;}else if(k<.5){float fi=bar(fract(v/fh)*fh-.16,.17,pxy.y);a=mix(a,vec3(.55,.57,.6),fi);w*=1.-fi;}else if(k<.55&&vL.z>20.){float e=fh*8.,s=abs(fract(u/e+v/e)-.5),t=abs(fract(u/e-v/e)-.5),q=(.5-max(s,t))*e*.707,pp=pxy.x+pxy.y;float fi=1.-smoothstep(.3,.3+pp,q);fi=max(fi,bar(fract(v/e+.5)*e-e*.5,.25,pxy.y));a=mix(a,vec3(.27,.285,.3),fi);w*=1.-fi;}}if(st>4.5){float rb=bar(fract(u/bw)*bw-.1,.22,pxy.x);a=mix(a,a*1.15+.04,rb);}}
  if(dt>.05&&w>.01&&gr<.5&&D<900.){vec3 T=normalize(cross(vec3(0,1,0),n));float s1=dot(dpx,T)*dux<0.?-1.:1.;vec2 pv=vec2(dot(V,T)*s1,V.y)/max(-dot(V,n),.2)*(gl>.9?.16:.34);vec2 f2=abs(fm+pv)-hf;jam=step(0.,max(f2.x,f2.y))*dt*smoothstep(900.,500.,D);a=mix(a,a*.62,jam*w);w*=1.-jam;}
  /* has something burst nearby? the wave takes a moment to arrive, and each pane a moment to give */
  vec4 pg=vec4(0.);vec2 ptl=vec2(0.);float bk=0.,bel=0.;
#ifdef PIECE
  bk=vJ.x;bel=uT-vTm;
#endif
  if(w>.002){vec3 PT=normalize(cross(vec3(0,1,0),n));if(dot(dpx,PT)*dux<0.)PT=-PT;vec3 pc=vP-PT*fm.x-vec3(0.,fm.y,0.);float hb=h1(c+sd+61.);vec2 bc=(h2(c+sd+3.1)-.5)*hf*1.1;
   for(int i=uZ;i<uImpN;i++){float d=length(pc-uImp[i].xyz),b=1.-d/(uImp[i].w*3.4),te=uT-uImT[i]-d*.0072-.05*hb;if(b>0.&&te>0.&&hb<b*b*1.9){if(b>bk){bk=b;if(d<uImp[i].w*.8)bc=mix(bc,clamp(vec2(dot(uImp[i].xyz-pc,PT),uImp[i].y-pc.y),-hf*.7,hf*.7),.75);}bel=max(bel,te);}}
   if(bk>0.&&bk<1.5&&hb<bk*bk*1.9)pg=pane(fm,hf,bc,h1(c+sd+71.)*97.,clamp(bk*.95,.05,1.),bel,max(pxy.x,pxy.y),ptl);}
  if(w>.002){
   vec3 N2=normalize(n+(vec3(h2(c+sd),cr)-.5)*.03*nr+(vec3(vn(vP.xz*.35+vP.y*.2),vn(vP.yx*.3),.5)-.5)*.014*gl+(normalize(cross(vec3(0,1,0),n))*fm.x/hf.x+vec3(0.,fm.y/hf.y,0.))*(.003+.009*cr)*gl*nr);/* each pane hangs a hair off true and bulges a little */if(ptl.x!=0.)N2=normalize(N2+normalize(cross(vec3(0,1,0),n))*ptl.x+vec3(0.,ptl.y,0.));vec3 R=reflect(V,N2);
   rk=vF>3.5?0.:(1.-smoothstep(430.,680.,D))*smoothstep(1.,.4,max(px.x,px.y));float rn=1.-smoothstep(60.,300.,D);float ndv=max(dot(-V,N2),0.),F=mix(mix(mix(.06,r2>.52&&r2<.72?.62:.42,gl),mix(.06,mix(r2>.52&&r2<.72?.56:.44,r2>.52&&r2<.72?.36:.24,rn),gl),rk),1.,pow(1.-ndv,5.)),ht=-1.;
   vec3 env,Rs=vec3(R.x,max(R.y,.01),R.z);
#ifdef TRACE
   
#ifdef PIECE
 /* a torn wall mirrors the sky, not the whole town */if(D<380.&&vDs<.4&&gl>.3&&nr>.2)
#else
 if(D<1500.&&gl>.3&&nr>.2)
#endif
 ht=traceCity(vP+n*7.,R,900.,TRACE);
#endif
   float sm=R.y<0.?smoothstep(-.12,0.,R.y)*.4:mix(clamp(ao*1.25,0.,1.),1.,smoothstep(.05,.5,R.y));env=mix(mix(vec3(.3),a,.4)/PI*(uSide*1.3+uSunC*.12),skyG(Rs,vP),sm);if(ht>0.)env=mix(env,mix(cityHit(vP+R*ht,R)*1.25,skyL(normalize(vec3(R.x,.02,R.z))),.08+.4*smoothstep(80.,900.,ht)),smoothstep(1500.,950.,D)*smoothstep(.2,.5,nr));
   float rs=max(dot(R,uSun),0.);env+=uSunC*sv*(pow(rs,2600.)*90.+pow(rs,180.)*2.2*gl);
   vec3 inn=vec3(.03,.032,.034)*(uSide+uAmb)*.35*(.5+cr);
   vec3 Ein=(uSide*1.3+uAmb*.35+uSunC*(.05+.1*max(dot(n,uSun),0.)*sv))/PI;float cur=step(mix(.5,.74,rk),h1(c+sd+31.))*step(st,2.6);float cw=st<1.5?step(abs(fract(q.x*2.)-.5),.2+.3*cr):1.;inn=mix(inn,mix(vec3(.36,.34,.3),vec3(.3,.33,.36),h1(c+sd+3.))/PI*(uSide*1.3+uSunC*max(dot(n,uSun),0.)*sv*.5)*.6,cur*.8*cw);
   inn*=1.-.6*dt*smoothstep(hf.y-.45,hf.y,fm.y)*(1.-gl);
   float bh=0.;if(st>1.5){bh=h1(c+sd+29.)*step(mix(.42,.72,rk),h1(c+sd+23.))*mix(1.,.6,rk);inn=mix(inn,mix(vec3(.46,.44,.4),vec3(.36,.38,.4),r4)/PI*(uSide*1.3+uSunC*max(dot(n,uSun),0.)*sv*.5)*(.72+.28*pul(fm.y/.09,.6,pxy.y/.09)),.7*dt*step(hf.y*(1.-1.7*bh),fm.y));}
   /* lights on: per room in homes, per floor in offices, with a ray-cast room behind near windows */
   float oc=min(.25+1.8*r2*r3,1.15);float p=clamp((st<1.5?.5:mix(.74,.2,step(.46,cf)))*oc,0.,.86),nr2=smoothstep(.95,.3,max(px.x/5.,px.y/3.)),gh=h1(floor(c/vec2(5.,3.))+sd*1.7),on=mix(p*.8*mix(1.,gh*gh*2.7,nr2),step(1.-p,st<1.5?cr:mix(cr,cf,.62)),nr);
   /* homes: warm lamps of every kind, here and there the blue of a television */float tv=st<1.5?step(.955,h1(c+sd+71.))*nr:0.;vec3 lc=st<1.5?mix(mix(vec3(1.,.57,.27),vec3(1.,.83,.6),mix(.4,pow(h1(c+sd+5.),1.5),nr)),vec3(.42,.6,1.)*(.62+.38*sin(uT*(5.+3.*r2)+sin(uT*2.3)*3.+r1*40.)),tv):mix(mix(vec3(1.,.7,.4),vec3(1.,.83,.6),r3),vec3(.8,.91,1.),step(.6,r4));float li=on*uNt*(st<1.5?.17:.22)*mix(1.,.55+.9*h1(c+sd+17.),nr);
   if(D<900.&&li>0.&&gr<.5&&rk<.99){vec3 T=normalize(cross(vec3(0,1,0),n));vec3 d=vec3(dot(V,T),V.y,max(-dot(V,n),.02));if(dot(dpx,T)*dux<0.)d.x=-d.x;vec3 P0=vec3(fract(q.x*.5)*bw*2.,fract(q.y)*fh,0.),S=vec3(bw*2.,fh,5.5);vec3 t3=vec3(((d.x>0.?S.x:0.)-P0.x)/d.x,((d.y>0.?S.y:0.)-P0.y)/d.y,S.z/d.z);float t=min(t3.x,min(t3.y,t3.z));vec3 hp=P0+d*t;
     float sh=t==t3.y?(d.y>0.?.9+2.4*step(abs(fract(hp.x/2.4)-.5),.09):.34):t==t3.z?.75-.3*step(hp.y,1.1)*step(.4,h1(floor(hp.xx*1.3)+c)):.5;li*=mix(sh,1.,smoothstep(500.,900.,D))/(1.+t*.05);}
   if(gr>.5){li=uNt*.24*step(.45,ur);lc=mix(vec3(1.,.8,.55),vec3(.95,.97,1.),h1(vec2(uc,sd+6.)));}
   vec3 raw=inn;
   if(rk>0.){vec3 T=normalize(cross(vec3(0,1,0),n));if(dot(dpx,T)*dux<0.)T=-T;rD=vec3(dot(V,T),V.y,max(-dot(V,n),.02));
#ifdef PIECE
    {vec3 e=normalize(vH-vE);rD=vF>1.5?vec3(e.z,e.y,vF<2.5?-e.x:e.x):vec3(e.x,e.y,vF<.5?-e.z:e.z);}
#endif
    float H=gr>.5?4.3:fh,W=st<1.5?bw*2.:gr>.5?10.4:st<2.5?max(bw*2.,5.):9.+floor(h1(vec2(c.y,sd+41.))*3.)*3.,rh=h1(vec2(c.y+floor(u/W)*7.,sd+43.)),ty=gr>.5?(st<1.5&&ur>.5?4.:5.):st<1.5?4.:rh<.62?0.:rh<.75?1.:rh<.9?2.:3.;
    float o2=step(1.-p,h1(vec2(c.y*3.1+floor(u/W)*7.3,sd+51.)));rP=lc*(uNt*.42*(gr>.5?1.:st<1.5?on:mix(on,o2,.9))*(.6+.8*h1(c.yy+sd+17.))+.085*dot(Ein,vec3(.34)));
    rU=vec4(u,gr>.5?v:v-c.y*fh,H,W);rX=vec2(h1(vec2(c.y,sd+47.))*61.,ty);rA=Ein;rL=vec3(dot(uSun,T),uSun.y,-dot(uSun,n));
    /* blinds and curtains hang in front of it */float cv=max(cur*.8*cw*step(st,2.6),st>1.5?.8*dt*step(hf.y*(1.-1.7*bh),fm.y)*step(.01,bh):0.)*(1.-step(.5,gr));cv=(1.-cv)*rk;rK=mix(vec3(1.),tint,.45*gl)*cv*(1.-soot*.6);inn*=1.-cv;li*=1.-rk;}
#ifdef TK_SURFACE
   // Slight panel-to-panel variation without adding any new ray marches.
   F=clamp(F*(1.+(cr-.5)*.16*nr*gl),0.,1.);
   env*=mix(vec3(1.),vec3(.86,.96,1.04),gl*.55*(1.-uNt));
#endif
   rK*=1.-F;gc=mix(env*tint*F+inn*(1.-F),vec3(.012),soot*.6)+lc*li*(1.-soot*.8);
   /* the rubber that holds it, and the lip of the frame above it */if(gl>.3&&gr<.5&&dt>0.){vec2 e=hf-abs(fm);float g=1.-smoothstep(.018,.018+pxy.x,min(e.x,e.y));g=1.-.75*g*dt;gc*=g;rK*=g;gc+=Ein*.5*dt*bar(e.x-.026,.004,pxy.x)*step(0.,e.y);}
   /* blown-out windows around an impact */
   if(bk>0.){vec3 op=lc*li*.5;if(rk>0.){rK*=1.-pg.x;rB=pg.x*(1.-soot*.45);}else op+=max(raw*1.25,Ein*.07)*(1.-soot*.45);gc=mix(gc,op,pg.x);gc+=crackL(pg,Ein,sv,rs)*(1.-soot);}
  }
  /* towers with a lit crown: a line under the edge, light washing down, now and then the corners as well */
  if(uNt>.3&&vP.y>92.&&vL.w>12.&&st<5.5){float q0=h1(vec2(floor(sd*911.),71.));if(q0<.44){float tp=vL.w-v;vec3 k=q0<.2?vec3(1.,.83,.6):q0<.29?vec3(.4,.65,1.):q0<.38?vec3(.88,.95,1.):q0<.41?vec3(1.,.4,.18):vec3(.62,.42,1.);
   float ln=bar(tp-.8,.2,pxy.y)+.45*bar(tp-8.6,.12,pxy.y)+step(q0,.1)*.8*bar(abs(u)-vL.z*.5+.4,.16,pxy.x);em+=k*uNt*(1.25*min(ln,1.4)+.06*exp(-tp/8.)*(.4+.6*(1.-w)))*(1.-soot);}}
  /* works and warehouses: lamps under the eaves that wash down the wall, one in four is out */
  if(uNt>.05&&st>5.5&&st<6.5&&vF<3.5){float lu=floor(u/16.);vec2 q=vec2(fract(u/16.)*16.-8.,v-min(5.4,vL.w*.78));float lo1=step(.27,h1(vec2(lu,sd*31.+vF)));em+=mix(vec3(1.,.64,.33),vec3(.95,.95,.9),step(.72,h1(vec2(lu,sd+77.))))*(a*1.5*exp(-q.x*q.x/(3.+q.y*q.y*.7))*smoothstep(.25,-.3,q.y)*exp(q.y*.24)+2.6*exp(-dot(q,q)*22.))*uNt*lo1*(1.-soot);}
  /* neon districts */
  if(st<5.5&&v<46.&&vP.y<64.){float nz=0.;for(int i=uZ;i<8;i++)nz=max(nz,uNeon[i].w*(1.-length(vP.xz-uNeon[i].xy)/uNeon[i].z));if(nz>0.){vec2 g=vec2(u/5.2,v/7.),k=floor(g);if(h1(k+sd*.3+3.)<nz*step(3.,v)*(v<14.?.42:.2)){vec2 f=fract(g);float b=step(.08,f.x)*step(f.x,.92)*step(.12,f.y)*step(f.y,.9);float ka=h1(k+sd+8.);vec3 nc=vivid(ka);nc=mix(vec3(dot(nc,vec3(.33)))*.8,nc,.12+.88*uNt);vec2 q=vec2((f.x-.5)*fs*5.2/4.1+.5,.5-(f.y-.51)*7./1.03);vec2 dq=vec2(.2439*fs,.9709);vec2 tx=sgg(32.+floor(h1(k+sd+21.)*31.99),q,vec2(dFdx(u)*dq.x,-dFdx(v)*dq.y),vec2(dFdy(u)*dq.x,-dFdy(v)*dq.y));float lt=max(tx.r,tx.g*.8);vec3 ink=dot(nc,vec3(.3,.6,.1))>.45?vec3(.03):vec3(1.);b*=step(vL.w,75.);vec3 bc=mix(nc,ink,lt);/* half of them are dark boards with lit letters and a tube round the edge */float dk=step(.45,h1(k+sd+33.));{vec2 ef=min(f-vec2(.08,.12),vec2(.92,.9)-f)*vec2(5.2,7.);float tb=smoothstep(.22,.1,min(ef.x,ef.y))*step(0.,min(ef.x,ef.y));bc=mix(bc,mix(vec3(.012),nc*2.2,max(lt,tb*.8)),dk);}a=mix(a,bc*.45,b);w*=1.-b;em=mix(em,bc*uNt*.62*mix(.3,.62,smoothstep(.2,.7,max(nc.r,max(nc.g,nc.b))-min(nc.r,min(nc.g,nc.b)))),b*(1.-soot));}
    /* a blade of characters down the corner, lit from inside */
    if(nz>.12&&vL.w>14.&&v>5.&&v<vL.w-1.5&&r3<.72){float rgt=step(.5,r4),bu=mix(u-1.15,vL.z-1.15-u,rgt),b2=bar(bu,.95,pxy.x);float ci=floor(v/2.1);vec3 kb=vivid(fract(r1*7.7));vec2 q=vec2((u-mix(1.15,vL.z-1.15,rgt))*fs/1.9+.5,.5-(fract(v/2.1)-.5)*1.05),dq=vec2(.526*fs,.5);vec2 tx=sgg(32.+floor(h1(vec2(ci,sd+17.))*31.99),q,vec2(dFdx(u)*dq.x,-dFdx(v)*dq.y),vec2(dFdy(u)*dq.x,-dFdy(v)*dq.y));float lt=max(tx.r,tx.g*.8)*step(q.x,.3);vec3 bc=mix(kb,dot(kb,vec3(.3,.6,.1))>.45?vec3(.04):vec3(1.),lt);a=mix(a,bc*.5,b2);w*=1.-b2;em=mix(em,bc*uNt*.42,b2*(1.-soot));}
    /* one house in three carries a screen as high as five floors */
    if(nz>.2&&r2<.2&&vL.z>13.&&vL.w>20.&&vF<2.5){vec2 q=vec2((u-vL.z*.5)/(vL.z*.37),(v-vL.w*.64)/(vL.w*.25));if(max(abs(q.x),abs(q.y))<1.){float tt=floor(uT/7.+r3*9.),m=h1(vec2(tt,sd)),ph=uT*.7+r1*20.;vec3 k1=vivid(h1(vec2(tt,sd+1.))),k2=mix(vec3(.05,.1,.35),vivid(h1(vec2(tt,sd+2.))),.6),bc;
      float w1=sin(q.x*2.3+q.y*1.7+ph+1.6*sin(q.y*2.1-ph*.6));bc=m<.4?mix(k1,k2,smoothstep(-.5,.5,w1)):m<.7?mix(k2*.35,k1,exp(-6.*abs(length(q*vec2(1.,.8))-fract(ph*.25)*1.6))):mix(k1,k2,step(.0,sin((q.x+q.y)*4.+ph*2.)));
      vec2 tq=vec2(q.x*.5+.5,.5-q.y*1.1),dq=vec2(.5/(vL.z*.37),1.1/(vL.w*.25));tq.x=mix(1.-tq.x,tq.x,step(0.,fs));vec2 tx=sgg(32.+floor(h1(vec2(tt,sd+5.))*31.99),tq,vec2(dFdx(u)*dq.x*fs,-dFdx(v)*dq.y),vec2(dFdy(u)*dq.x*fs,-dFdy(v)*dq.y));bc=mix(bc,vec3(1.),max(tx.r,tx.g*.6)*.9);
      bc*=.8+.2*smoothstep(.0,.25,pxy.x)+.2*step(.5,fract(u/.12));a=mix(a,bc*.4,.9);w=0.;em=bc*mix(.35,.4,uNt)*(1.-soot);}
      else if(max(abs(q.x)-.6/(vL.z*.37),abs(q.y)-.6/(vL.w*.25))<1.){a=vec3(.05);w=0.;}}
    /* all of it falls on the houses opposite */
    em+=a*nz*uNt*uNt*exp(-v/15.)*.11*mix(mix(vec3(1.,.2,.12),vec3(.15,.4,1.),smoothstep(.3,.7,vn(vP.xz/21.))),vec3(1.,.72,.42),.45)*(1.-w)*(1.-soot);
  }}
 }
#endif
#ifdef PIECE
 }
#endif
 if(vF<3.5||vF>4.5){em*=1.-soot;}
#ifdef PIECE
 /* an opened storey is not a black hole: daylight falls in and the lamps burn on */
 if(vCut>.5){float il=(vCut<1.5?aom:1.)*(.24+.12*vn(vP.xz*.21+vP.y*.4));em+=a*il*(uSide*1.3+uAmb*.45+uSunC*.09)/PI*(1.-.55*soot);}
#endif
#ifdef TK_SURFACE
 // Local facade coordinates stay attached to the wall when it breaks.
 float footprint=max(pxy.x,pxy.y);
 if(footprint<1.4 && st<8.5 && vF<5.5){
   bool roof=vF>3.5 && vF<4.5;
   vec4 stone=surfaceMap(tConcrete,vL.xy+vec2(r1,r3)*20.,roof?10.:6.,footprint);
   bool metal=!roof&&st>3.5&&st<4.5;/* glass towers are framed in aluminium, not stone */
   float weight=roof?.42:metal?.04:mix(.13,.34,step(.78,r4));
#if defined(HOUSE)&&defined(TK_MAT)
   if(!roof){vec3 kc,kn=scan(7.,vL.xy+vec2(r1,r3)*20.,3.4,footprint,kc);a*=mix(1.,dot(kc,vec3(.27,.6,.13)),.55);}
#endif
   if(metal){vec3 R=reflect(V,n);float F=.1+.9*pow(1.-max(dot(-V,n),0.),5.);a*=.8;em+=skyL(vec3(R.x,max(R.y,.02),R.z))*F*(1.-w)*ao*(1.-soot);}
   a*=1.+(stone.r-1.)*weight;
   if(roof){
     vec2 rim=vL.zw*.5-abs(vL.xy);
     float edge=min(rim.x,rim.y);
     float occl=(1.-smoothstep(.32,1.8,edge))*smoothstep(.24,.42,edge);
     a*=1.-.22*occl;
     vec2 slope=stone.gb*.28;
     vec2 dir=vec2(cos(vS.z),sin(vS.z));
     n=normalize(n+vec3(dir.x*slope.x-dir.y*slope.y,0.,dir.y*slope.x+dir.x*slope.y));
     float gloss=clamp(1.-stone.a+.3*uWet,0.,1.);
     float sunDot=clamp(dot(reflect(V,n),uSun),0.,1.);
     float glint=pow(sunDot,16.+gloss*70.)*(.002+.023*gloss);
     em+=uSunC*(glint*sv*ao*(1.-soot)*(1.-smoothstep(.5,1.4,footprint)));
   }else if(vF<3.5){
     // Contact shadow under the coping and along the foot of a facade.
     float sill=1.-smoothstep(.05,.68,vL.w-vL.y);
     aom*=1.-.17*sill-.23*(1.-smoothstep(0.,2.4,vL.y));
   }
 }
#endif
 a=mix(a,vec3(.06,.055,.05)*(.6+.9*fb(vP.xz*1.1+vP.y*.8)),soot*.78);
 if(uWet>0.&&n.y>.6){float pu=smoothstep(.5,.62,FB(vP.xz,.09));a*=mix(.62,.4,pu);vec3 R=reflect(V,n);em+=skyL(vec3(R.x,max(R.y,.02),R.z))*(.02+.98*pow(1.-max(dot(-V,n),0.),5.))*mix(.35,.95,pu)*uWet*ao;}
#ifdef NKV
 if(vNk.z>0.){/* what the wave left: heaps of broken stone where houses stood, embers in them; walls that still stand are black on the side that saw the light, their windows gone */
  float q1=vn(vP.xz*.9+vP.y*1.3),q2=vn(vP.xz*3.1+vP.y*2.7),q3=vn(vP.zx*.21+9.);
  if(vNk.x>.02){float e=smoothstep(.0,.55,vNk.x);vec3 rb=mix(vec3(.30,.27,.235),vec3(.47,.43,.375),q2)*(.55+.75*q1);rb=mix(rb,vec3(.34,.17,.11),step(.78,q2)*.6);rb=mix(rb,vec3(.03),smoothstep(.62,.9,q3)*.8);a=mix(a,rb,e);w*=1.-e;em*=1.-e;n=normalize(n+vec3(q1-.5,.35,q2-.5)*1.5*e);
   float ck=abs(vn(vP.xz*1.7+vP.y*1.1)-.5)*2.,fl=(1.-smoothstep(.0,.13,ck))*smoothstep(.5,.75,q3*.7+vn(vP.xz*.31)*.45)*e;em+=vec3(1.,.2,.03)*fl*(.35+.65*vn(vP.xz*.9+uT*.35))*(.9+9.*uSunC.g*.02);}
  else{float s=smoothstep(6500.,uNk2.x,vNk.z),f=max(dot(n.xz,normalize(nkP(vP.xz).xy-vP.xz)),0.);a*=mix(1.,.16+.2*q2,s*(.3+.7*f)*smoothstep(.25,.6,q1*.6+q3*.4+s*.3));f=w*step(vn(floor(vL.xy/vec2(2.9,3.4))+vS.x*77.),s*1.3);gc=mix(gc,vec3(.004),f);
#ifndef HOUSE
   rK*=1.-f;rB*=1.-f;
#endif
  }
 }
#endif
#ifdef PIECE
 if(vDs>0.){float dn=vn(vP.xz*2.1+vP.y*1.7)*.6+vn(vP.xz*.5+vP.y*.4)*.5;a=mix(a,vec3(.47,.45,.41),(1.-w)*vDs*(.1+.34*smoothstep(.4,.9,dn)));}
#endif
 /* the room is looked at last and outside every branch: deep inside them the compiler of the graphics card carried forty variables through it and took three times as long */
#ifndef HOUSE
 if(rk>0.&&w>.002){vec3 r=room(rU.xy,rD,rU.z,rU.w,rX.x,rX.y,rA,uSunC*sv/PI,rL,rP)*(1.-soot*.5);gc+=r*rK+max(r*1.25,rA*.07)*rB;}
#endif
 vec3 col=mix(litv(a,vP,n,ao*aom,sv),gc,w)+em;
 gl_FragColor=vec4(aerial(col,uCam,vP),1.);
}`;
  /* ---------------- ground ---------------- */
  const gvs =
    VCOM +
    `void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=vec3(0,1,0);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const SEED = `vec4 seedAt(ivec2 c){return texelFetch(tSeed,clamp(c,ivec2(0),ivec2(57)),0);}
void cellOf(vec2 p,out vec4 s,out float e,out vec2 nb){ivec2 c=ivec2(floor((p+25600.)/900.));float b=1e18;s=vec4(0.);for(int q=uZ;q<9;q++){vec4 k=seedAt(c+ivec2(q%3-1,q/3-1));float d=dot(p-k.xy,p-k.xy);if(d<b){b=d;s=k;}}e=1e9;nb=vec2(1,0);for(int q=uZ;q<25;q++){vec4 k=seedAt(c+ivec2(q%5-2,q/5-2));vec2 v=k.xy-s.xy;float L=length(v);if(L<1.)continue;float d=(dot(p-k.xy,p-k.xy)-b)/(2.*L);if(d<e){e=d;nb=v/L;}}}`;
  const gfs =
    VCOM +
    QTR +
    'uniform vec4 uNeon[8];' +
    Surfaces.glsl +
    GCAR +
    SEED +
    `uniform sampler2D tGd;
#define NF 40
uniform vec4 uFa[NF],uFb;uniform int uFn;
/* the ground splits (wild.js): distance to the nearest crack, less its half width. uFa: two points of a length, uFb: middle and reach of them all, half width */
float rift(vec2 p){float d=99.;vec2 q=p+(vec2(vn(p*.11),vn(p.yx*.11+9.))-.5)*7.+(vec2(vn(p*.47),vn(p.yx*.47+5.))-.5)*2.2;for(int i=uZ;i<uFn;i++){vec2 a=uFa[i].xy,b=uFa[i].zw-a,e=q-a;float l=length(b),t=clamp(dot(e,b)/(l*l),0.,1.);d=min(d,length(e-b*t));}return d;}
/* what a wet street mirrors: sky, house fronts, lit windows, signs */
vec3 wref(vec3 p,vec3 R){vec3 c=skyL(R);float h=traceCity(p+vec3(0.,.3,0.),R,700.,WTR);if(h>0.){vec3 q=p+R*h,k=cityHit(q,R);float y=q.y-4.;if(y<30.){vec2 g=floor(vec2((q.x+q.z)/6.,y/3.2));float e=h1(g+floor(q.xz/26.)*3.);vec3 col=e<.5?vec3(1.,.8,.55):e<.8?vec3(1.,.62,.3):e<.9?vec3(.95,.95,1.):e<.96?vec3(1.,.2,.1):vec3(.2,.55,1.);k+=col*step(.5,h1(g+7.))*exp(-y/10.)*.26*uNt*uNt;}c=k;}return c;}
void main(){
 vec2 p=vP.xz;float dst=0.;if(uGd.w>.5){vec2 gq=(p-uGd.xy)*uGd.z;if(gq.x>0.&&gq.y>0.&&gq.x<1.&&gq.y<1.){vec4 gk=textureLod(tGd,gq,0.);if(max(gk.r,gk.g)>GDT)discard;dst=gk.b;}}float D=length(vP-uCam),px=max(length(fwidth(p))*.7,1e-3);vec3 up=vec3(0,1,0),em=vec3(0.),a;gL=log2(px);
 vec2 jp=p+(vec2(VN(p,.21),vn(p*.21+50.))-.5)*9.;vec2 mu=huv(jp);float cl=mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.?floor(TMK(mu).r*255.+.5):1.;/* sand down to the water line */if(cl<1.5&&p.x>7600.&&p.x<10600.&&p.y>1500.&&p.y<4800.&&beachK(p)>.25&&bank(p).x<106.)cl=3.;
 if(cl>5.5||(cl<.5&&isl4(p).r>-90.))discard;
 float rf0=99.,trk=0.;if(uFn>0&&distance(p,uFb.xy)<uFb.z){rf0=rift(p)-uFb.w;if(rf0<0.)discard;}
 float big=FB(p,.0021),mid=FB(p,.035);
#ifdef TK_SURFACE
 float tarmac=0.;
#endif
 if(cl>1.5&&cl<2.5){vec2 pr=vec2(p.x*.829-p.y*.559,p.x*.559+p.y*.829);float g1=FB(pr,.42),g2=VN(pr*1.7+p.yx*.31,2.3),tuft=smoothstep(.45,.8,FB(p.yx,.16));a=mix(vec3(.066,.1,.036),vec3(.13,.165,.064),mid);a=mix(a,vec3(.185,.19,.095),smoothstep(.5,.75,FB(pr,.018))*.55);a*=.62+.5*g1+.26*g2;a*=mix(1.,.72,tuft*.6);
  /* worn paths and bare patches with soft, trodden edges */ float bare=FB(p+9./.012,.012)+(g1-.5)*.05;a=mix(a,mix(vec3(.21,.175,.12),vec3(.31,.27,.2),g1)*(.85+.3*g2),smoothstep(.612,.664,bare));{float w1=abs(FB(pr+700.,.0052)-.5);float pth=1.-smoothstep(.0045,.0075,w1+(g1-.5)*.0022);a=mix(a,mix(vec3(.25,.21,.155),vec3(.34,.3,.235),g1)*(.88+.24*g2),pth);}
  /* river-bank ball fields */ {vec2 c=floor(p/135.);float h=h1(c+5.);if(h<.34&&p.x>-20000.){vec2 f=(fract(p/135.)-.5)*135.;float an=floor(h*40.)*1.5708;f=vec2(cos(an)*f.x-sin(an)*f.y,sin(an)*f.x+cos(an)*f.y)+vec2(28.);float R=length(f);if(f.x>-6.&&f.y>-6.&&R<78.){a=mix(vec3(.12,.16,.055),vec3(.16,.2,.07),step(.5,fract((f.x+f.y)/9.)));if(R<40.)a=vec3(.36,.27,.17);vec2 dm=f-vec2(14.);if(max(abs(dm.x),abs(dm.y))<12.)a=vec3(.13,.17,.06);a=mix(a,vec3(.6),(bx(f.x,.08,px)*step(0.,f.y)+bx(f.y,.08,px)*step(0.,f.x))*.8);}}}}
 else if(cl>2.5&&cl<3.5){a=mix(vec3(.12,.14,.05),vec3(.2,.2,.09),mid);float bc=beachK(p);if(bc>.02){/* the city beach: raked and trodden sand, tyre marks, a path for bicycles, a walk under palms */float s=bank(p).x,n1=FB(p,.31),n2=VN(p,2.1),n3=VN(p,5.7);s+=(FB(p,.013)-.5)*13.*smoothstep(30.,60.,s);
   vec3 sa=mix(vec3(.47,.395,.275),vec3(.6,.52,.385),n1*.6+mid*.4)*(.86+.18*n2+.1*n3);sa*=1.-.16*smoothstep(.1,.02,abs(fract(s/9.+FB(p,.02)*1.4)-.5)-.44)*smoothstep(1.6,.3,px);sa=mix(sa,sa*vec3(.78,.76,.74),smoothstep(14.,2.,s+(n1-.5)*8.)*.5);
   float pt=bx(s-86.,2.3,px);sa=mix(sa,vec3(.36,.355,.345)*(.9+.2*n1),pt);sa=mix(sa,vec3(.6,.45,.08),bx(s-86.,.07,px)*step(.45,fract((p.x+p.y)/4.)));
   float wk=smoothstep(100.-px,100.+px,s);vec2 t=p/vec2(1.4,.7);vec3 pv=mix(vec3(.42,.36,.31),vec3(.5,.45,.39),n1)*(1.+smoothstep(.5,.12,px)*(h1(floor(t))-.5)*.2);sa=mix(sa,pv,wk);a=mix(a,sa,bc);
   if(uNt>.05){vec2 g=floor(p/24.);vec3 le=vec3(0.);for(int k=uZ;k<9;k++){vec2 c=g+vec2(float(k%3)-1.,float(k/3)-1.),q=(c+.5+(h2(c)-.5)*.5)*24.;float d=bank(q).x;if(d<84.||d>108.)continue;vec2 v=p-q;float r2=dot(v,v);le+=vec3(1.,.76,.48)*(1.2*exp(-r2/36.)+.22*exp(-r2/300.))+vec3(3.)*exp(-r2/max(.3,px*px))*min(1.,.5/px);}em+=a*(le+vec3(.02,.016,.012))*uNt*uNt*bc;}}}
 else{
  vec4 s;float e;vec2 nb;cellOf(p,s,e,nb);float fl0=floor(s.z/12.566371+.5),lv0=floor(fl0*.5),nos=fl0-2.*lv0,r=s.w,bw=84.+58.*fract(r*7.13),bd=60.+32.*fract(r*13.7);float c=cos(s.z),q=sin(s.z);vec2 d=p-s.xy,l=vec2(c*d.x+q*d.y,-q*d.x+c*d.y);l+=vec2(10.*sin(l.y/88.+r*20.),8.*sin(l.x/112.+r*31.))*smoothstep(70.,210.,length(l));
  vec2 g=vec2(l.x/bw,l.y/bd),f=(fract(g)-.5)*vec2(bw,bd);vec2 rd=vec2(bw,bd)*.5-abs(f);float lr=min(rd.x,rd.y);
  float lo=smoothstep(5.,14.,px);
  a=cl>4.5?mix(vec3(.31,.3,.285),vec3(.2,.2,.2),mid):vec3(.27,.265,.24);
  if(cl<1.5||cl>4.5){ /* what lies between the houses: car parks, paving, gravel, small gardens, plain concrete */
   /* every block has one kind of ground: a lawn with a winding path, a paved square with beds, or a car park */
   vec2 cs=vec2(23.,17.),gc=floor(l/cs),gf=(fract(l/cs)-.5)*cs;float gh=h1(gc+r*91.),n1=FB(p,.31),n2=VN(p,2.1);vec3 k;vec2 b0=floor(vec2(l.x/bw,l.y/bd));float bh=h1(b0+floor(r*613.)),bl=h1(b0*1.7+floor(r*419.));
   if(gh<.32&&bh<.3){k=vec3(.125,.127,.132)*(.75+.5*n1);float ro=abs(abs(gf.y)-5.7);k=mix(k,vec3(.5),bx(fract(gf.x/2.6)*2.6-1.3,.06,px)*step(ro,2.5)*.8);k=mix(k,vec3(.5),bx(ro-2.5,.05,px)*step(5.7,abs(gf.y))*.7);k*=1.-.45*smoothstep(.62,.8,FB(p+31.,.6))*step(ro,2.5);k=mix(k,vec3(.42,.41,.39),bx(ro-1.75,.09,px)*step(5.7,abs(gf.y))*bx(fract(gf.x/2.6+.5)*2.6-1.3,.85,px));}
   else{
    /* grass as in the parks, a gravel or stone path that wanders through it, planting beds in soft shapes */
    vec3 gr=mix(vec3(.066,.098,.036),vec3(.128,.158,.066),mid)*(.62+.5*n1+.26*n2);gr=mix(gr,vec3(.18,.19,.075),smoothstep(.55,.78,FB(p,.021))*.45);
    /* laid out per block: a loop with a round place in the middle, a curved diagonal, or a cross of walks */
    vec2 hb=vec2(bw,bd)*.5-13.;float wv=1e3;if(bl<.4){float q1=length(f/hb),q2=(q1-1.)*q1/max(length(f/(hb*hb)),1e-4);wv=min(abs(q2),min(abs(abs(length(f)-7.5)),abs(f.y)+step(length(f),7.5)*9.));}
    else if(bl<.72){wv=abs(f.y-bd*.34*sin(f.x/bw*3.14159*(bl<.56?1.:-1.)))*.8;wv=min(wv,abs(f.x+bw*.2*sin(f.y/bd*3.14159*2.))+step(f.y,0.)*9.);}
    else wv=min(min(abs(f.x),abs(f.y))+step(length(f),9.)*9.,abs(length(f)-9.));
    float pw=1.-smoothstep(1.5,1.5+max(.12,px),wv+(n1-.5)*.25);vec3 pc=bl<.5?mix(vec3(.36,.31,.235),vec3(.45,.4,.31),n1):mix(vec3(.4,.39,.36),vec3(.47,.455,.42),n1)*(1.-.22*max(bx(abs(fract(p.x/1.2)-.5)*1.2-.6,.02,px),bx(abs(fract(p.y/1.2)-.5)*1.2-.6,.02,px)));
    float bd2=smoothstep(.6,.625,FB(p+57.,.032));vec3 bed=mix(vec3(.04,.075,.02),vec3(.095,.15,.04),n2);bed=mix(bed,(bl<.48?vec3(.36,.05,.06):bl<.6?vec3(.42,.31,.05):bl<.74?vec3(.4,.38,.36):bl<.87?vec3(.25,.11,.27):vec3(.42,.17,.21))*(.7+.6*n2),smoothstep(.56,.7,VN(p,1.7))*.55*step(.35,bl));gr=mix(gr,bed,bd2*(1.-pw));
    vec3 lw=mix(gr,pc,pw);
    /* paved squares: large light slabs in bands, with round beds of grass */
    vec2 t=l/vec2(1.8,.9);float row=floor(t.y);t.x+=.5*mod(row,2.);float h=h1(vec2(floor(t.x),row)),fd=smoothstep(.5,.12,px);vec3 pv=mix(mix(vec3(.43,.41,.375),vec3(.37,.375,.38),step(.5,bl)),vec3(.3,.285,.265),smoothstep(.4,.42,abs(fract(l.x/13.+.25)-.5))*.55);pv*=(.86+.26*n1)*(1.+fd*((h-.5)*.16-.3*max(bx(abs(fract(t.x)-.5)*1.8-.9,.012,px),bx(abs(fract(t.y)-.5)*.9-.45,.012,px))));
    float rb=length((fract(l/vec2(26.,22.))-.5)*vec2(26.,22.))-5.2;pv=mix(pv,vec3(.5,.49,.46),smoothstep(.5+px,.5,abs(rb)));pv=mix(pv,gr,smoothstep(.1,-.1-px,rb));
    /* three kinds of squares: bands with round beds, setts with long planters, dark slabs with rings of light stone */
    float g3=fract(sin(dot(floor(l/.9),vec2(12.99,78.23)))*437.5),fd2=smoothstep(.7,.2,px);
    if(bl>=.74){float R=length(f),rg=bx(fract(R/9.)*9.-4.5,.55,px);pv=mix(vec3(.17,.17,.175),vec3(.225,.215,.2),n1)*(1.+fd2*(g3-.5)*.22);pv=mix(pv,vec3(.42,.4,.36)*(.85+.3*n1),max(rg,bx(abs(f.x)-abs(f.y),.5,px))*.8);}
    else if(bl>=.4){pv=mix(vec3(.27,.25,.225),vec3(.33,.32,.3),n1)*(1.+fd2*(g3-.5)*.26);float dg=bx(fract((l.x+l.y)/13.)*13.-6.5,.35,px);pv=mix(pv,vec3(.15,.15,.155),dg*.7);float pv1=abs((fract(l.y/19.)-.5)*19.),pu=step(fract(l.x/34.),.68);float pb=(1.-smoothstep(1.5,1.5+px,pv1))*pu;pv=mix(pv,vec3(.4,.385,.35),(1.-smoothstep(1.9,1.9+px,pv1))*pu);pv=mix(pv,mix(gr,bed,.6),pb);}
    else pv*=.74;
    if(cl>4.5){/* works and warehouses stand on concrete yards, not on lawns */float jt=max(bx(fract(l.x/7.5)*7.5-3.75,.05,px),bx(fract(l.y/7.5)*7.5-3.75,.05,px)),ol=smoothstep(.58,.78,FB(p+91.,.06));lw=mix(vec3(.2,.198,.192),vec3(.32,.312,.295),n1*.6+mid*.4)*(.85+.25*n2);lw*=1.-.3*jt;lw=mix(lw,vec3(.115,.112,.108),ol*.6);if(bl<.3)lw=mix(lw,vec3(.125,.127,.13)*(.8+.4*n1),.85);lw=mix(lw,vec3(.5,.42,.08),bx(fract(l.x/26.)*26.-13.,.09,px)*step(.5,bl)*.7);lw=mix(lw,gr,smoothstep(.66,.72,FB(p+3.,.03))*.8);pv=lw;}
    float top=lv0<.5?.66:lv0<1.5?.5:lv0<2.5?.4:.34;k=mix(lw,pv,max(step(top,bh),step(bh,.3)*step(.5,lv0)));
   }
   a=mix(k,a,lo*.4);}
  float road=1.-smoothstep(4.1,4.1+px,lr);vec3 ra=vec3(.13,.13,.132)*(.85+.3*mid);if(px<1.2){float ln=rd.x<rd.y?l.y:l.x;ra=mix(ra,vec3(.5),bx(lr-3.65,.06,px)*.55);ra=mix(ra,vec3(.4,.4,.38),step(abs(max(rd.x,rd.y)-4.6),1.1)*step(.5,fract(ln*0.+lr*1.1))*.5*smoothstep(1.2,.4,px));}
  vec2 bi=floor(g);
  if(r>.3&&nos<.5&&cl<1.5&&abs(l.x)<bw&&abs(l.y)<bd){ /* school: sandy sports ground with a painted track, and a pool */
   vec2 q2=l/vec2(bw,bd);a=mix(vec3(.42,.35,.25),vec3(.36,.3,.21),FB(p,.05))*(.9+.2*VN(p,.8));vec2 k=l-vec2(0.,bd*.12);vec2 ab=vec2(bw*.62,bd*.5);float R=min(ab.x,ab.y);float td=length(max(abs(k)-(ab-R),0.))-R;for(int i=0;i<4;i++)a=mix(a,vec3(.68),bx(td+1.2*float(i),.05,px)*.7);
   a=mix(a,vec3(.3,.29,.27),smoothstep(.42,.4,abs(q2.y+.86)));vec2 po=l-vec2(bw*.74,-bd*.46);if(abs(po.x)<12.5&&abs(po.y)<6.){a=vec3(.05,.27,.36);a=mix(a,vec3(.6),bx(fract(po.y/2.)*2.-1.,.1,px)*.6);}else if(abs(po.x)<15.&&abs(po.y)<8.5)a=vec3(.5,.52,.5);
   road*=step(.93,max(abs(q2.x),abs(q2.y)));}
  if(cl<1.5&&bi.x==2.&&bi.y==floor(r*3.)-2.&&r<.8){a=mix(vec3(.08,.115,.035),vec3(.15,.17,.07),mid);a=mix(a,vec3(.36,.3,.21),smoothstep(.58,.62,FB(p,.045)));}
  a=mix(a,ra,road);
  if(cl<4.5||cl>4.5){float wA=11.;float ar=1.-smoothstep(wA,wA+px,e);
   a=mix(a,vec3(.3,.29,.28),1.-smoothstep(14.4,14.4+px,e));
   if(ar>0.){vec3 as=vec3(.105,.105,.108)*(.8+.45*FB(p,.09));vec2 dir=vec2(nb.y,-nb.x);float al=dot(p,dir);
    float mk=bx(e-.2,.12,px)+bx(e-10.6,.1,px);for(int k=1;k<3;k++)mk+=bx(e-3.5*float(k),.08,px)*clamp((bx(fract(al/10.)*10.-2.5,2.5,px)),0.,1.);
    float xm=fract(al/190.)*190.;mk+=bx(xm-95.,2.,px)*step(px,.9)*step(.5,fract(e/.9));mk+=bx(xm-91.5,.25,px);
    as=mix(as,vec3(.55),clamp(mk,0.,1.)*.8);vec3 ae=vec3(0.);
    if(px<9.){float li=floor(e/3.5);if(li<3.)lane(al,fract(e/3.5)*3.5-1.75,li+r*97.,li<.5?.42:.6,11.,px,dir,as,ae);}
    /* and seen from the air */if(px>1.4){float li=min(floor(e/3.5),2.);ae=mix(ae,stream(al,li+r*97.,px,dir,li<.5?.6:.85)*(1.-smoothstep(10.,10.6+px,e)),smoothstep(1.4,3.2,px))*min(1.,24./px);}
    a=mix(a,as,ar);em+=ae*ar;{float lx=e-floor(e/3.5)*3.5-1.75;trk=ar*step(e,10.5)*(1.-smoothstep(.2,.42+px,abs(abs(lx)-.82)));}
    vec2 sl=vec2(fract(al/32.)*32.-16.,e-12.);float lk=h1(floor(s.xy)+r);vec3 lc=lk<.5?vec3(1.,.62,.3):lk<.82?vec3(1.,.8,.55):vec3(.8,.92,1.);float gn=1.-.72*smoothstep(.0,.05,a.g-max(a.r,a.b));em+=a*gn*lc*uNt*uNt*(mix(1.05*exp(-dot(sl,sl)/40.),.24,smoothstep(5.,16.,px))+.17*exp(-dot(sl,sl)/260.)+.012)*(1.+1.5*smoothstep(4.,16.,px))*min(1.,30./px)+lc*.9*uNt*uNt*exp(-dot(sl,sl)/max(.3,px*px))*min(1.,.5/px);
   }else{vec2 w=vec2(fract((rd.x<rd.y?l.y:l.x)/38.)*38.-19.,lr);float gn=1.-.72*smoothstep(.0,.05,a.g-max(a.r,a.b));float sa=rd.x<rd.y?l.y:l.x,lh=h1(vec2(floor(sa/38.),r*91.)+bi);em+=a*gn*mix(vec3(1.,.68,.38),vec3(1.,.85,.64),step(.7,lh))*uNt*uNt*((.62*exp(-dot(w,w)/17.)+.1*exp(-dot(w,w)/120.))*(1.-lo)*step(.16,lh)+.012*lo+.0065);}
  }
  /* the shore: turf that runs down to the bank, a walk along the water with lamps on it, all of it bent as the coast is */
  if(cl<1.5||cl>4.5){vec2 bk=bank(p);if(bk.y>.08&&bk.x<40.){float n1=FB(p,.31),n2=VN(p,2.1),ds=bk.x+(FB(p,.05)-.5)*7.,on=smoothstep(.08,.3,bk.y);vec3 gr=mix(vec3(.06,.09,.032),vec3(.13,.155,.062),n1)*(.7+.5*n2);gr=mix(gr,mix(vec3(.2,.16,.11),vec3(.33,.28,.2),n2),smoothstep(.56,.68,FB(p+17.,.06))*.7);
   float in1=1.-smoothstep(20.,20.+max(1.5,px),ds);a=mix(a,gr,in1*on);road*=1.-in1*on;float wk=smoothstep(10.5-px,10.5+px*.3,ds)*(1.-smoothstep(14.8-px*.3,14.8+px,ds));vec2 tl=p/vec2(1.2,.6);vec3 pv=mix(vec3(.34,.32,.29),vec3(.42,.4,.36),n1)*(1.+smoothstep(.5,.12,px)*(h1(floor(tl))-.5)*.16);a=mix(a,pv,wk*on);
   a*=1.-.35*on*(1.-smoothstep(.0,.9+px,min(abs(ds-10.3),abs(ds-15.))))*smoothstep(1.2,.3,px);
   if(uNt>.05){vec3 le=vec3(0.);vec2 g=floor(p/25.);for(int k=uZ;k<9;k++){vec2 c=g+vec2(float(k%3)-1.,float(k/3)-1.);vec2 q=(c+.5+(h2(c)-.5)*.5)*25.;float s=bank(q).x;if(s<6.||s>21.)continue;vec2 v=p-q;float r2=dot(v,v);le+=vec3(1.,.74,.46)*(1.1*exp(-r2/34.)+.2*exp(-r2/240.))+vec3(3.)*exp(-r2/max(.3,px*px))*min(1.,.5/px);}em=mix(em,a*le*uNt*uNt,in1*on);}}}
  if(cl>3.5&&cl<4.5){float g1=FB(p,.33),g2=VN(p,2.7),wd=smoothstep(.5,.66,FB(p+41.,.055)+(g1-.5)*.25);a=mix(vec3(.14,.128,.115),vec3(.235,.22,.205),g1)*(.68+.62*g2)*(.75+.5*mid);a=mix(a,mix(vec3(.07,.1,.035),vec3(.2,.19,.09),g2)*(.7+.6*g1),wd*.85);}
#ifdef TK_SURFACE
  if(cl<3.5||cl>4.5)tarmac=max(road,1.-smoothstep(11.,11.+px,e));
#endif
  /* far away, stand in for the roofs that are no longer drawn */
  float far=smoothstep(9000.,17000.,D);vec2 hc=floor(p/23.);float h=h1(hc);float hh=h1(hc+31.);vec3 mo=mix(vec3(.17,.18,.19),hh<.5?vec3(.56,.54,.49):hh<.68?vec3(.45,.26,.19):hh<.84?vec3(.26,.36,.47):vec3(.6,.6,.58),h*h);if(far>0.)mo=mix(mo,qtr(p,hh,mo,1.),.6);mo*=.7+.6*big;mo=mix(mo,vec3(.09,.14,.045),step(.8,h1(hc+53.))*.8);a=mix(a,mo,far*.85);em+=far*uNt*uNt*vec3(1.,.7,.42)*mix(.03*step(.86,h1(hc+4.)),.0016,smoothstep(8.,24.,px));
 }
#ifdef TK_SURFACE
 vec4 soil=vec4(1.,0.,0.,.85);
 if(px<1.4){
   vec2 mp=vec2(p.x,-p.y);
   if(tarmac>.5)soil=surfaceMap(tAsphalt,mp,5.,px);
   else if((cl>1.5 && cl<3.5) || a.g>1.12*a.r)soil=surfaceMap(tTurf,mp,7.,px);
   else soil=surfaceMap(tConcrete,mp,6.,px);
   a*=1.+(soil.r-1.)*mix(.39,.53,tarmac);
 }
#endif
 if(rf0<9.){/* broken edge: plates of asphalt, crushed stone, cracks that run out */float n1=FB(p,.5),n2=VN(p,2.1);a=mix(a,mix(vec3(.12,.1,.08),vec3(.3,.26,.21),n2),smoothstep(1.6,.1,rf0+n1*1.2-.5));float ck=abs(FB(p+9.,.21)-.5),c2=abs(FB(p+31.,.47)-.5);a*=1.-.85*smoothstep(.014,.002,ck)*smoothstep(9.,1.,rf0)-.6*smoothstep(.012,.0,c2)*smoothstep(4.,.5,rf0);}
 if(dst>0.){float n1=FB(p,.5),n2=VN(p,3.3);a=mix(a,mix(vec3(.09,.066,.045),vec3(.24,.19,.135),n2),smoothstep(.95,.35,n1+.55-dst)*.85);float ck=abs(FB(p+9.,.34)-.5);a*=1.-.75*smoothstep(.012,.0,ck)*smoothstep(.05,.4,dst)*step(px,.35);}
 {float k=burnt(vP);if(k>0.){a=mix(a,vec3(.03,.028,.026)*(.7+.6*fb(p*1.7)),k*.88);}}
 float ao=skyAO(vP,up);
#ifdef TK_SURFACE
 if(uWx.x>0.){/* traffic keeps its tracks open and turns the rest to slush */SNK=1.-.42*tarmac-.5*trk;float sl=tarmac*uWx.x*smoothstep(.35,.7,FB(p,.31)+.2);a=mix(a,vec3(.42,.43,.44)*(.6+.5*VN(p,1.9)),sl*.55*(1.-.6*trk));}
#endif
 if(uWet>0.){vec3 V=normalize(vP-uCam);float pu=smoothstep(.52,.6,FB(p,.11)+(VN(p,.7)-.5)*.08)*step(cl,1.5)+.5*step(4.5,cl);a*=mix(1.,mix(.6,.38,pu),uWet);vec3 R=vec3(V.x,-V.y,V.z);if(px<.09&&uWet>.5){R.xz+=rip(p)*.34*pu*smoothstep(.09,.02,px);R=normalize(R);}{vec2 j=h2(gl_FragCoord.xy+fract(uT*3.1)*37.);float w=mix(1.,.16,pu)*.45;R.y*=1.+(j.x-.35)*.9*w;R.xz+=(j.yx-.5)*.05*w+(vec2(VN(p,1.3),VN(p+31.,1.7))-.5)*.035;R=normalize(R);}vec3 rf=px<.6?wref(vP,R):skyL(R);em+=rf*(.02+.98*pow(1.-max(-V.y,0.),4.))*mix(.42,.95,pu)*uWet*mix(ao,1.,.5)*(1.-.9*smoothstep(.0,.03,a.g-max(a.r,a.b)));}
#ifdef TK_SURFACE
 vec3 bump=normalize(vec3(soil.g*.24,1.,-soil.b*.24));
 if(uWx.w>0.){/* long waves run through the ground: seen by the light on them */float s=dot(p,uQk.xy)/70.-uQk.z*4.6;bump=normalize(bump+vec3(uQk.x,0.,uQk.y)*(cos(s)+.5*cos(s*2.3+p.x*.01))*.3*uWx.w);}
 vec3 surf=paveLight(a,vP,bump,normalize(uCam-vP),ao,soil.a,tarmac*(1.-smoothstep(.5,1.4,px)));
 gl_FragColor=vec4(aerial(surf+em,uCam,vP),1.);
#else
 if(uNt>.05){float nz=0.;for(int i=uZ;i<4;i++)nz=max(nz,uNeon[i].w*(1.-length(p-uNeon[i].xy)/uNeon[i].z));if(nz>0.)em+=a*nz*uNt*uNt*.85*mix(mix(vec3(1.,.2,.12),vec3(.15,.4,1.),smoothstep(.3,.7,vn(p/19.))),vec3(1.,.72,.42),.4+.4*vn(p/11.+7.));}
 gl_FragColor=vec4(aerial(lit(a,vP,up,ao)+em,uCam,vP),1.);
#endif
}`;
  City.crack = {
    uFa: { value: Array.from({ length: 40 }, () => V4()) },
    uFb: { value: V4(0, 0, 0, 0) },
    uFn: { value: 0 },
  };
  /* ---------------- plain coloured solids (towers, bridges, trains, ships) ---------------- */
  const svs =
    VCOM +
    `
#ifdef SIGN
attribute float aT;flat varying float vT;
#endif
varying vec3 vC;varying vec2 vU;uniform float uPix;
#ifdef DECK
varying vec3 vD,vA1,vA3,vM;flat varying vec4 vZ;
#endif
void main(){vec3 c=vec3(1.);
#ifdef USE_COLOR
 c*=color;
#endif
#ifdef USE_INSTANCING_COLOR
 c*=instanceColor;
#endif
 vC=c;vU=uv;vec4 p;vec3 n;
#ifdef SIGN
 vT=aT;
#endif
#ifdef USE_INSTANCING
 vec4 ax=modelMatrix*instanceMatrix*vec4(0.,position.y,0.,1.);float th=max(length(instanceMatrix[0].xyz),1e-3);float k=max(1.,length(ax.xyz-uCam)*uPix*.75/th);
 p=ax+modelMatrix*vec4((instanceMatrix*vec4(position.x*k,0.,position.z*k,0.)).xyz,0.);mat3 m=mat3(instanceMatrix);n=mat3(modelMatrix)*(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
#else
 p=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;
#endif
 vP=p.xyz;vN=normalize(n);gl_Position=projectionMatrix*viewMatrix*p;
#ifdef DECK
 {mat3 q=mat3(instanceMatrix);vZ=vec4(length(q[0]),length(q[1]),length(q[2]),fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.311+instanceMatrix[3].y*.73));vD=position*vZ.xyz;vA1=q[0]/vZ.x;vA3=q[2]/vZ.z;vM=normal;}
#endif
#ifdef USE_INSTANCING
 {vec3 o0=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;if(o0.y>9.&&o0.y-2.>seeY(o0.xz,42.,12.))gl_Position=vec4(2.,2.,2.,1.);}
#endif
}`;
  const sfs =
    VCOM +
    `
#ifdef SIGN
flat varying float vT;` +
    Sg.glsl +
    `
#endif
varying vec3 vC;varying vec2 vU;uniform vec3 uEm;uniform float uGl;
#ifdef DECK
varying vec3 vD,vA1,vA3,vM;flat varying vec4 vZ;
float lb(float x,float w,float p){return 1.-smoothstep(w,w+p,abs(x));}
#endif
void main(){vec3 n=normalize(vN),a=vC,V=normalize(vP-uCam);if(!gl_FrontFacing)n=-n;vec3 e=uEm*vC*uNt*uNt*(.32+1.25*pow(.5+.5*sin(vP.y*.105+1.2),3.))*(.7+.6*vn(vP.xz*.045));
#ifdef COCOON
 vec2 g=vec2(vU.x*18.,vU.y*22.);float w=max(fwidth(g.x),fwidth(g.y));float x=min(abs(fract(g.x+g.y*.5)-.5),abs(fract(g.x-g.y*.5)-.5));float ln=1.-smoothstep(.08,.08+w,x);a=mix(vec3(.03,.045,.06),vec3(.6),ln);float gl=1.-ln;{vec2 cc=floor(vec2(vU.x*70.,vU.y*52.));e=vec3(1.,.8,.55)*.05*uNt*gl*step(.62,h1(cc))*(.5+h1(cc+9.));}
#else
 float gl=uGl;
#endif
#ifdef DECK
 {float px=max(length(fwidth(vD)),1e-3),fd=smoothstep(.5,.06,px),gr=fb(vD.xz*.35+vD.y*.2+vZ.w*40.);vec3 s=vZ.xyz*.5-abs(vD);bool ex=abs(vM.x)>.6,ez=abs(vM.z)>.6,ey=abs(vM.y)>.6;
#if DECK>1
 /* the ship's side: plates, seams, rust below every opening, marks at the bow, a name */
 float seam=max(lb(fract(vD.x/9.)*9.-4.5,.03,px),lb(fract(vD.y/2.5)*2.5-1.25,.03,px))*fd;a*=1.-.3*seam;float ru=smoothstep(.56,.8,fb(vec2(vD.x*.9,vD.y*.07)+vZ.w*30.))*smoothstep(-.6,.5,vD.y/vZ.y);a=mix(a,vec3(.2,.085,.035),ru*.55);a*=.8+.4*gr;
 if(vM.y<.5&&vM.y>-.5){float u=vD.x/vZ.x,t=vD.x-vZ.x*.36,y=vD.y-vZ.y*.2,ch=floor(t/1.25);float on=step(0.,ch)*step(ch,8.)*step(.12,fract(ch*.37+vZ.w))*lb(y,.62,px);vec2 g=vec2(fract(t/1.25)*1.25-.6,y);float hh=h1(vec2(ch,floor(vZ.w*99.)));float gl1=max(lb(g.x+.36,.1,px),max(lb(g.x-.3,.1,px)*step(.3,hh),max(lb(g.y-.5,.1,px),max(lb(g.y,.09,px)*step(.35,fract(hh*7.)),lb(g.y+.5,.1,px)*step(.5,fract(hh*13.))))*step(abs(g.x),.42)));a=mix(a,vec3(.72,.71,.67),on*gl1*(1.-.4*ru));
  for(int i=uZ;i<2;i++){float q0=(i==0?.44:-.42)*vZ.x;a=mix(a,vec3(.7),lb(vD.x-q0,.22,px)*step(vD.y,vZ.y*.1)*step(.5,fract(vD.y*2.2)));}
  float port=lb(length(vec2(fract(vD.x/7.)*7.-3.5,vD.y-vZ.y*.33)),.16,px)*step(vD.x,-vZ.x*.2);a=mix(a,vec3(.03),port);}
#else
 bool cont=abs(vZ.x-12.19)<.02&&abs(vZ.z-2.44)<.02;float lum=dot(a,vec3(.3,.6,.1));
 if(cont){ /* a container: pressed ribs, corner posts, doors with their bars, faded paint, rust */
  float ed=ez?min(s.x,s.y):ex?min(s.z,s.y):min(s.x,s.z);a*=.72+.5*fb(vec2(vD.x*.3+vZ.w*50.,vD.y*.3));
  if(ez||ey){float q=fract(vD.x/.28),sl=(smoothstep(.12,.22,q)-smoothstep(.3,.4,q))-(smoothstep(.62,.72,q)-smoothstep(.8,.9,q));float on=step(.13,ed);n=normalize(n+vA1*sl*.75*on*fd);a*=1.-.16*on*fd*step(.4,q)*step(q,.62);}
  else{float dr=max(lb(vD.z,.02,px),max(lb(abs(vD.z)-.36,.035,px),lb(abs(vD.z)-.86,.035,px)));a=mix(a,vec3(.42,.42,.41),dr*.8*fd);a=mix(a,vec3(.05),lb(vD.y+.35,.05,px)*step(abs(abs(vD.z)-.6),.2)*fd);}
  a*=1.-.34*(1.-smoothstep(.09,.12+px,ed));
  if(ez&&vZ.w>.4){float t=vD.x+3.4,ch=floor(t/.95),y=vD.y-.15,hh=h1(vec2(ch,floor(vZ.w*97.)));vec2 g=vec2(fract(t/.95)*.95-.46,y);float on=step(0.,ch)*step(ch,3.+floor(vZ.w*5.));float gl1=max(lb(g.x+.25,.08,px),max(lb(g.x-.22,.08,px)*step(.35,hh),max(lb(g.y-.42,.08,px),max(lb(g.y,.07,px)*step(.3,fract(hh*7.)),lb(g.y+.42,.08,px)*step(.45,fract(hh*13.))))*step(abs(g.x),.3)))*step(abs(y),.5);a=mix(a,lum>.4?vec3(.08,.12,.3):vec3(.74,.73,.7),on*gl1*.85);}
  float ru=smoothstep(.58,.82,fb(vec2(vD.x*1.7+vZ.w*70.,vD.y*.35)));a=mix(a,vec3(.2,.085,.035),ru*.6);
 }else if(lum<.09&&a.b>a.r*1.12&&vZ.y>.55&&max(vZ.x,vZ.z)>3.){ /* windows of the bridge and the cabins */
  float al=ez?vD.x:vD.z,c1=floor(al/1.7),g=abs(fract(al/1.7)-.5)*1.7;float fr=max(1.-smoothstep(.0,.05+px,.85-g),1.-smoothstep(.0,.08+px,s.y));if(!ey){a=mix(vec3(.02,.03,.038),vec3(.66,.65,.62),max(step(.72,g),fr)*fd);gl=.7*(1.-fr*fd);e=vec3(1.,.78,.5)*.5*uNt*uNt*step(.45,h1(vec2(c1,floor(vP.y/2.9))+vZ.w*31.))*step(g,.7);}
 }else if(lum>.55&&vZ.y>1.6&&max(vZ.x,vZ.z)>4.){ /* white steel: plates, doors, streaks of rust under every edge */
  float al=ez?vD.x:vD.z;a*=.86+.2*gr;a*=1.-.2*fd*lb(fract(al/3.)*3.-1.5,.02,px);
  if(!ey){float d0=fract(al/7.3+vZ.w)*7.3-3.65,dy=vD.y+vZ.y*.5;float dw=lb(d0,.46,px)*step(dy,1.95);a=mix(a,vec3(.3,.36,.38),dw*.55*fd);float ru=smoothstep(.55,.85,fb(vec2(al*1.9+vZ.w*20.,vP.y*.1)))*smoothstep(1.,-.1,s.y/vZ.y);a=mix(a,vec3(.36,.19,.09),ru*.4);}
 }else a*=.8+.38*gr;
#endif
 }
#endif
#ifdef SIGN
 if(vU.x>-.5){vec2 tx=sgn(vT,vU);vec3 ink=dot(a,vec3(.3,.6,.1))>.33?vec3(.03,.028,.035):vec3(.95,.93,.86);a=mix(a,ink,max(tx.r,tx.g*.75));e=uEm*a*uNt*uNt;}
#endif
 a*=1.-.94*burnt(vP);float sv=sunVis(vP,n),ao=skyAO(vP,n);if(uWet>0.)a*=1.-.35*uWet*max(n.y,0.);
 vec3 c=litv(a,vP,n,mix(1.,ao,.6),sv);
 if(gl>0.){vec3 R=reflect(V,n);float F=gl*(.12+.88*pow(1.-max(dot(-V,n),0.),5.));c=mix(c,skyL(vec3(R.x,max(R.y,.01),R.z))+uSunC*pow(max(dot(R,uSun),0.),300.)*8.*sv,F);}
 gl_FragColor=vec4(aerial(c+e,uCam,vP),1.);}`;
  /* ---------------- elevated roads ---------------- */
  const rvs =
    VCOM +
    `attribute vec4 aR;varying vec4 vRd;varying float vS2;attribute float aS;void main(){vP=position;vN=normal;vRd=aR;vS2=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
  const rfs =
    '#define WAY\n' +
    VCOM +
    Surfaces.glsl +
    GCAR +
    `varying vec4 vRd;varying float vS2;
void main(){vec3 n=normalize(vN),a=vec3(.36,.36,.35),em=vec3(0.);float s=vS2,t=vRd.x,W=vRd.y,px=max(length(fwidth(vP.xz))*.7,1e-3);
 if(n.y>.6){float e=abs(t);if(e<W-.7){a=vec3(.075,.076,.08)*(.85+.3*fb(vP.xz*.15))*(1.-.4*uWet);float mk=bx(e-.55,.09,px)+bx(e-W+1.2,.09,px)+bx(e-4.15,.08,px)*bx(fract(s/14.)*14.-3.,3.,px);a=mix(a,vec3(.6),clamp(mk,0.,1.)*.8);if(e<.4)a=vec3(.33);
  vec2 dir=normalize(vRd.zw)*(t>0.?-1.:1.);float al=t>0.?-s:s;if(px<9.&&e>.6){float li=floor((e-.6)/3.55);if(li<2.)lane(al,fract((e-.6)/3.55)*3.55-1.77,li+(t>0.?40.:11.),.55,19.,px,dir,a,em);}if(px>1.4&&e>.6)em+=stream(al,(t>0.?40.:11.)+floor(min(e,6.)/3.55),px,dir,.9)*smoothstep(1.4,3.2,px)*min(1.,24./px);
  vec2 sl=vec2(fract(s/36.)*36.-18.,e-W+1.);em+=a*vec3(1.,.72,.42)*uNt*uNt*(3.6*exp(-dot(sl,sl)/64.)+.14)+vec3(1.,.8,.55)*1.1*uNt*uNt*exp(-dot(sl,sl)/max(.2,px*px))*min(1.,.4/px);}}
 else a*=.8+.25*step(.1,fract(s/20.));
#ifdef TK_SURFACE
 if(n.y>.6 && abs(t)<W-.7)a*=.5+.5*surfaceMap(tAsphalt,vP.xz,5.,px).r;
#endif
 gl_FragColor=vec4(aerial(lit(a,vP,n,skyAO(vP,n))+em,uCam,vP),1.);}`;
  /* rail viaducts: ballast, sleepers and rails above; brick arches with small shops under them */
  const lfs =
    VCOM +
    `varying vec4 vRd;varying float vS2;float bx(float d,float h,float px){return clamp((h+px*.5-abs(d))/px,0.,1.)*min(1.,2.*h/px);}
void main(){vec3 n=normalize(vN),a=vec3(.33,.32,.3),em=vec3(0.);float s=vS2,t=vRd.x,W=vRd.y,px=max(length(fwidth(vP))*.7,1e-3);float seg=h1(vec2(floor(s/260.),W));
 if(n.y>.6){float e=abs(t);if(W>2.){float tc=W>5.?2.6:1.9,d=abs(e-tc);vec3 ba=mix(vec3(.2,.175,.15),vec3(.3,.27,.235),VN(vP.xz,3.1))*(.8+.35*FB(vP.xz,.09));a=mix(ba,vec3(.3,.295,.28),smoothstep(W-1.5,W-1.4,e));
   float sl=bx(fract(s/.65)*.65-.325,.12,px)*step(d,1.15);a=mix(a,vec3(.36,.34,.31),sl*.8);a*=1.-.35*exp(-d*d*2.)*VN(vP.xz,.7);a=mix(a,vec3(.12,.075,.05),bx(d-.533,.1,px)*.7);a=mix(a,vec3(.55,.56,.58),bx(d-.533,.035,px));a=mix(a,vec3(.2),bx(e,.18,px)*.6);}}
 else if(W>5.&&abs(n.y)<.5){float y=vP.y-4.,x=fract(s/9.)*9.-4.5,id=floor(s/9.),q=h1(vec2(id,sign(t)*7.+W)),far=smoothstep(.25,1.,px);vec3 br=mix(vec3(.25,.115,.075),vec3(.35,.33,.3),step(.55,seg));float cr=1.-(1.-far)*.4*max(bx(fract(y/.24)*.24-.12,.012,px),bx(fract(s/.5+floor(y/.24)*.5)*.5-.25,.012,px))*step(seg,.55);a=br*cr*(.8+.35*FB(vec2(s,y),.35));
   float ar=2.3+sqrt(max(0.,9.6-x*x))*.62-y,in1=smoothstep(-px,px,ar)*step(abs(x),3.1)*step(0.,y);a=mix(a,vec3(.42,.4,.36),bx(ar-.05,.2,px)*step(abs(x),3.3));a=mix(a,vec3(.44,.42,.39),step(5.2,y));
   vec3 f=vec3(.03,.028,.026);if(q>.3){vec3 sg=q>.85?vec3(.55,.08,.05):q>.7?vec3(.7,.45,.05):q>.55?vec3(.05,.22,.3):vec3(.6,.56,.48);float gl=step(.35,y)*step(y,2.5)*step(abs(x),2.8);f=mix(vec3(.16,.14,.12),q>.45?vec3(.05,.055,.06):vec3(.36,.37,.37)*(.8+.2*step(.5,fract(y*7.))),gl);f=mix(f,sg,step(2.6,y)*step(y,3.4));f=mix(f,vec3(.12),bx(fract(x/1.4)*1.4-.7,.05,px)*gl);em+=in1*(sg*step(2.6,y)*step(y,3.4)*.5+vec3(1.,.72,.42)*gl*step(.45,q)*.55)*uNt;}
   a=mix(a,f,in1);}
 else if(n.y<-.5)a*=.5;
 gl_FragColor=vec4(aerial(lit(a,vP,n,skyAO(vP,n))+em,uCam,vP),1.);}`;
  /* ---------------- trees ---------------- */
  /* a crown is eight lobes round a trunk; leaves break up the outline */
  const tvs =
    VCOM +
    `attribute vec4 iA;attribute float iS;varying vec3 vC;varying vec2 vH;uniform vec4 uTr,uNk,uNk2;uniform vec4 uNkB[4];vec4 nkP(vec2 p){if(uNkB[0].w<.5)return uNk;float a=distance(p,uNk.xy),m=uNk2.y*1.15;vec4 r=uNk;for(int i=0;i<4;i++){if(uNkB[i].w<.5)break;float b=distance(p,uNkB[i].xy);if(b<m){m=b;r=uNkB[i];}}return uNk.w>.5&&uNk.z-a>560.&&a<m?uNk:r;}
void main(){vec4 uNk=nkP(iA.xy);if(iA.z<=0.||distance(iA.xy,uTr.xy)<uTr.z||uNk.w>.5&&uNk.z>distance(iA.xy,uNk.xy)&&distance(iA.xy,uNk.xy)<uNk2.y*1.05){gl_Position=vec4(2.,2.,2.,1.);return;}float a=iS*6.28,c=cos(a),s=sin(a),gy=max(isl4(iA.xy).r,4.)-4.;vec3 p,n;float r=h1(vec2(iS*91.,3.));
 vC=iS>1.5?mix(vec3(.62,.36,.43),vec3(.78,.6,.64),r):r<.55?vec3(.082,.122,.032):r<.8?vec3(.118,.145,.042):r<.93?vec3(.05,.088,.038):vec3(.3,.15,.032);
 if(position.y>4.){p=vec3(position.x*iA.z*.024,4.+(position.y-5.)*iA.z*.42,position.z*iA.z*.024);n=normal;vC=vec3(.12,.095,.07);vH=vec2(-1.,.6);}
 else{vec3 d=normalize(position),L0=vec3(0.,1.,0.);float q=.56;for(int i=0;i<8;i++){vec2 h=h2(vec2(float(i)*3.7+iS*57.,iS*131.+float(i)));float y=clamp(1.08-1.7*(float(i)+.35)/8.,-1.,1.),t=float(i)*2.4+h.x*1.7,m=sqrt(max(0.,1.-y*y));vec3 L=vec3(m*cos(t),y,m*sin(t));float b=mix(.5,.8+.36*h.y,smoothstep(.5,.97,dot(d,L)));if(b>q){q=b;L0=L;}}
  p=d*q;n=normalize(p-L0*.4);vH=vec2(clamp(p.y*.5+.5,0.,1.),smoothstep(.54,.95,q));p.y=.5+p.y*(p.y<0.?.36:.5);p*=vec3(iA.w*1.04,iA.z,iA.w*1.04);p.y+=4.+iA.z*.12;}
 vec2 bend=vec2(sin(uT*1.1+iA.x*.3),cos(uT*.9+iA.y*.3))*max(p.y-4.,0.)*.016*(.65+.55*sin(uT*.37+iA.x*.017+iA.y*.011));if(uWv.z>0.){float h=max(p.y-4.,0.),gu=.62+.3*sin(uT*1.9+iA.x*.021+iA.y*.013)+.16*sin(uT*7.3+iA.x);bend=uWv.xy*uWv.z*h*h/(iA.z+4.)*.62*gu+bend+vec2(sin(uT*11.+p.y*2.+iS*9.),cos(uT*9.+p.x*2.))*uWv.z*h*.022;}
 vP=vec3(c*p.x-s*p.z+iA.x+bend.x,p.y+gy-length(bend)*.28,s*p.x+c*p.z+iA.y+bend.y);vN=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const tfs =
    VCOM +
    `varying vec3 vC;varying vec2 vH;void main(){vec3 n=normalize(vN),V=normalize(vP-uCam),a;float ao,tr=0.,px=length(fwidth(vP));
 if(vH.x<0.){a=vC*(.7+.6*vn(vP.xy*3.+vP.z));ao=.5;}
 else{float k1=clamp(T3(vP*.017).b*2.2-.6,0.,1.),k2=clamp(T3(vP*.072).g*2.6-.9,0.,1.),k3=clamp(T3(vP*.23+.37).g*2.6-.9,0.,1.),fd=smoothstep(1.6,.4,px);
  if(dot(-V,n)+(k2*.6+k3*.6-.62)*.95<.1*fd-1.*(1.-fd))discard;
  n=normalize(n+(vec3(k1,k2,k3)-.5)*mix(.9,2.1,fd));a=vC*(.5+.65*k1+.55*k3*fd+.27*(1.-fd));ao=(.3+.7*vH.x)*(.42+.58*vH.y)*mix(1.,.45+.9*k2,fd*.8);tr=1.;}
 a*=1.-.9*burnt(vP);float sv=sunVis(vP,vec3(0.,1.,0.));vec3 c=litv(a,vP,n,ao*skyAO(vP,vec3(0.,1.,0.)),sv*(tr>.5?.55+.45*vH.y:1.));c+=tr*a*vec3(1.1,1.2,.45)*uSunC*sv*(.12+.3*pow(max(dot(V,uSun),0.),3.))*.35*vH.y;gl_FragColor=vec4(aerial(c,uCam,vP),1.);}`;

  /* shadow of a tree on the ground: a ragged ellipse with sun flecks, and the trunk */
  const tss = `flat varying vec4 vE;varying vec2 vW;varying vec3 vP;uniform vec3 uSunV;
void quadAt(vec3 b,vec3 c,float r,float hv){vec2 o=-uSunV.xz/max(uSunV.y,.2);float ct=length(o);vec2 d=o/max(ct,1e-3),e=c.xz+o*max(c.y-4.,0.)-b.xz;float L=length(e);if(L>.3)d=e/L;float A=sqrt(r*r+hv*hv*min(ct*ct,9.));vec2 q=vec2(position.x>0.?L+A*1.15:-A*1.15,position.z*r*1.15);vE=vec4(L,A,r,fract(b.x*.37+b.z*.53));vW=q;vec2 w=b.xz+d*q.x+vec2(-d.y,d.x)*q.y;vP=vec3(w.x,4.1,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const tsv =
    tss +
    `attribute vec4 iA;attribute float iS;uniform vec4 uTr,uNk,uNk2;uniform vec4 uNkB[4];vec4 nkP(vec2 p){if(uNkB[0].w<.5)return uNk;float a=distance(p,uNk.xy),m=uNk2.y*1.15;vec4 r=uNk;for(int i=0;i<4;i++){if(uNkB[i].w<.5)break;float b=distance(p,uNkB[i].xy);if(b<m){m=b;r=uNkB[i];}}return uNk.w>.5&&uNk.z-a>560.&&a<m?uNk:r;}void main(){vec4 uNk=nkP(iA.xy);if(iA.z<=0.||distance(iA.xy,uTr.xy)<uTr.z||uNk.w>.5&&uNk.z>distance(iA.xy,uNk.xy)&&distance(iA.xy,uNk.xy)<uNk2.y*1.05||isl4(iA.xy).r>4.3){gl_Position=vec4(2.,2.,2.,1.);return;}quadAt(vec3(iA.x,4.,iA.y),vec3(iA.x,4.+iA.z*.66,iA.y),iA.w*.92,iA.z*.4);}`;
  const tsn =
    tss +
    `attribute vec4 iP,iQ,iC;vec3 rq(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){if(iP.y>4.6){gl_Position=vec4(2.,2.,2.,1.);return;}quadAt(iP.xyz,iP.xyz+rq(vec3(0.,iP.w*.58,0.),iQ),iC.x*.86*(1.-iC.w*.4),iP.w*.34);}`;
  const tsf = `uniform sampler2D tGd;flat varying vec4 vE;varying vec2 vW;varying vec3 vP;void main(){DUG(vP.xz)float D=length(vP-uCam),k=vn(vP.xz*.8+vE.w*40.),m=vn(vP.xz*2.7)*.6+vn(vP.xz*6.1)*.4;float l=length(vec2((vW.x-vE.x)/vE.y,vW.y/vE.z))+(k-.5)*.42+(m-.5)*.2;float a=(1.-smoothstep(.78,.98,l))*(.72+.28*smoothstep(.2,.5,m+.35*(1.-l)));a=max(a,(1.-smoothstep(.14,.3,abs(vW.y)))*step(0.,vW.x)*step(vW.x,vE.x));float sv=sunVis(vP,vec3(0.,1.,0.));a*=mix(.24,.76,sv)*(1.-smoothstep(1100.,1500.,D));if(a<.01)discard;gl_FragColor=vec4(vec3(0.),a*airT(uCam,vP).g);}`;
  const quadG = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    return g;
  };
  /* shadows of the detailed trees near the camera share that mesh's own instance data */
  City.treeShade = (t) => {
    const g = quadG();
    for (const k of ['iP', 'iQ', 'iC']) g.setAttribute(k, t.geometry.attributes[k]);
    g.instanceCount = 0;
    const m = new THREE.Mesh(
      g,
      G.mat(tsn, tsf, { tr: !0, dw: !1, po: -9, side: THREE.DoubleSide, u: { uSunV: G.u.uSun } }),
    );
    m.frustumCulled = !1;
    m.renderOrder = 5;
    G.scene.add(m);
    return m;
  };

  /* ================= solids batch ================= */
  const pixU = { value: 0.0005 };
  City.pix = pixU;
  class Solid {
    constructor() {
      this.m = [];
      this.c = [];
      this.g = [];
      this.k = null;
    }
    /* everything added from now on belongs to structure k */ grp(k) {
      this.k = k;
      return this;
    }
    box(x, y, z, w, h, d, a = 0, c = '#888') {
      const s = Math.sin(a),
        k = Math.cos(a);
      this.m.push(new THREE.Matrix4().set(k * w, 0, -s * d, x, 0, h, 0, y, s * w, 0, k * d, z, 0, 0, 0, 1));
      this.c.push(c);
      this.g.push(this.k);
    }
    beam(a, b, t, c, t2) {
      const d = V3().subVectors(b, a),
        l = d.length();
      /* A coincident endpoint pair cannot form a beam. Do not store a
         nonfinite transform or a zero-scale member in the instance batch. */
      if (l === 0) return;
      d.divideScalar(l);
      const r = Math.abs(d.y) > 0.98 ? V3(1, 0, 0) : V3(0, 1, 0).cross(d).normalize(),
        f = V3().crossVectors(r, d);
      const m = new THREE.Matrix4().makeBasis(r.multiplyScalar(t), d.multiplyScalar(l), f.multiplyScalar(t2 || t));
      m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      this.m.push(m);
      this.c.push(c);
      this.g.push(this.k);
    }
    build(em = '#000', gl = 0, k = 1, d) {
      const g = new THREE.BoxGeometry(1, 1, 1),
        o = new THREE.InstancedMesh(
          g,
          G.mat(svs, sfs, { d, u: { uEm: { value: COL(em).multiplyScalar(k) }, uGl: { value: gl }, uPix: pixU } }),
          this.m.length,
        );
      /* Repeated static material colours occur throughout each batch.
         setColorAt copies the components, so the parsed Color can be shared. */
      const palette = new Map();
      this.m.forEach((m, i) => {
        o.setMatrixAt(i, m);
        const key = this.c[i];
        let color = palette.get(key);
        if (!color) {
          color = COL(key);
          if (typeof key === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(key)) palette.set(key, color);
        }
        o.setColorAt(i, color);
      });
      o.frustumCulled = !1;
      o.userData.g = this.g;
      City.group.add(o);
      return o;
    }
  }
  City.Solid = Solid;
  City.solidMesh = (g, c, o = {}) => {
    const n = g.attributes.position.count,
      k = COL(c);
    if (!g.attributes.color) {
      const a = new Float32Array(n * 3);
      for (let i = 0; i < a.length; i += 3) {
        a[i] = k.r;
        a[i + 1] = k.g;
        a[i + 2] = k.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    const m = new THREE.Mesh(
      g,
      G.mat(svs, sfs, {
        vc: !0,
        side: o.side,
        d: o.d,
        u: { uEm: { value: COL(o.em || '#000').multiplyScalar(o.k || 1) }, uGl: { value: o.gl || 0 }, uPix: pixU },
      }),
    );
    City.group.add(m);
    return m;
  };

  /* many copies of one shaped mesh */
  City.copies = (g, M, cols, { em = '#000', gl = 0, k = 1, d } = {}) => {
    if (!g.attributes.uv)
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const o = new THREE.InstancedMesh(
      g,
      G.mat(svs, sfs, {
        side: THREE.DoubleSide,
        d,
        u: { uEm: { value: COL(em).multiplyScalar(k) }, uGl: { value: gl }, uPix: { value: 0 } },
      }),
      M.length,
    );
    // Large batches with a repeating palette benefit from reusing parsed
    // colors; varied-color or small batches retain the original path.
    let palette;
    if (M.length >= 64) {
      const seen = new Set();
      let repeats = 0;
      for (let i = 0; i < 32; i++) {
        const key = cols[i];
        if (typeof key !== 'string' || !/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(key)) continue;
        if (seen.has(key)) repeats++;
        else seen.add(key);
      }
      if (repeats >= 8) palette = new Map();
    }
    if (palette) {
      M.forEach((m, i) => {
        o.setMatrixAt(i, m);
        const key = cols[i];
        let color = palette.get(key);
        if (!color) {
          color = COL(key);
          if (palette.size < 32 && typeof key === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(key)) palette.set(key, color);
        }
        o.setColorAt(i, color);
      });
    } else {
      M.forEach((m, i) => {
        o.setMatrixAt(i, m);
        o.setColorAt(i, COL(cols[i]));
      });
    }
    o.frustumCulled = !1;
    City.group.add(o);
    return o;
  };

  /* ================= generation ================= */
  /* lon, lat, radius, height: where the towers stand */
  const fr1 = (x) => x - Math.floor(x);
  City.HUBS = [
    [139.6925, 35.6905, 480, 205],
    [139.765, 35.6835, 560, 165],
    [139.772, 35.6815, 620, 95],
    [139.765, 35.6715, 520, 54],
    [139.7475, 35.6655, 470, 185],
    [139.731, 35.6625, 400, 115],
    [139.737, 35.672, 420, 115],
    [139.761, 35.663, 340, 190],
    [139.7505, 35.644, 480, 115],
    [139.7425, 35.6285, 420, 150],
    [139.741, 35.6355, 260, 150],
    [139.729, 35.62, 420, 110],
    [139.702, 35.659, 360, 140],
    [139.7135, 35.6425, 260, 110],
    [139.717, 35.729, 420, 125],
    [139.778, 35.659, 480, 150],
    [139.782, 35.653, 420, 135],
    [139.795, 35.653, 480, 140],
    [139.795, 35.6375, 560, 85],
    [139.7755, 35.6265, 380, 78],
    [139.773, 35.698, 460, 72],
    [139.753, 35.707, 320, 85],
    [139.777, 35.711, 420, 46],
    [139.795, 35.712, 420, 42],
    [139.814, 35.696, 360, 80],
    [139.665, 35.707, 260, 85],
    [139.66, 35.576, 360, 155],
    [139.697, 35.531, 420, 95],
    [139.716, 35.562, 430, 42],
    [139.631, 35.455, 520, 185],
    [139.627, 35.612, 220, 100],
    [139.7, 35.69, 260, 70],
    [139.812, 35.7105, 300, 60],
    [139.72, 35.705, 400, 55],
  ].map((a) => [...LL(a[0], a[1]), a[2], a[3]]);
  /* the skyscraper districts: x, z, radius, height */
  City.MEGA = [
    [-1900, -2450, 640, 330],
    [-1350, -3150, 560, 430],
    [-2750, -2050, 540, 290],
    [-2600, -3150, 540, 380],
    [-3450, -2650, 540, 260],
    [-1500, -4500, 540, 320],
    [-2300, -5300, 500, 250],
    [-3900, -4200, 500, 270],
    [-4400, -3050, 500, 230],
    [-3300, -1300, 500, 250],
    [-2350, -1000, 440, 230],
    [-4250, -1900, 480, 210],
    [-5250, -2700, 500, 200],
    [-5250, -4300, 500, 220],
    [-3350, -250, 440, 190],
    [-600, -5250, 500, 330],
    [250, -4750, 480, 220],
    [1050, -4250, 440, 200],
    [-4650, 250, 440, 170],
    [-6150, -1700, 460, 190],
    [-6100, -5600, 520, 240],
    [-1250, -6500, 500, 230],
    [600, -6300, 460, 190],
    [-2900, -6900, 480, 200],
    [2350, -3300, 420, 200],
    [-7300, -3400, 460, 180],
  ];
  /* round the bay, along the rivers and out in the west: more places where towers stand together */
  City.MEGA.push(
    [-8900, -5600, 480, 210],
    [-9300, -900, 520, 240],
    [-7600, 1700, 460, 200],
    [-10400, -7900, 460, 180],
    [-3600, -8700, 520, 230],
    [2900, -8300, 480, 190],
    [4700, -5400, 520, 240],
    [6300, -2900, 480, 200],
    [-5200, 3300, 440, 190],
    [-11800, -3300, 460, 190],
    [7900, -7300, 480, 190],
    [-6900, -10400, 460, 180],
    [600, -10800, 460, 180],
  );
  /* 26 more of them (24.45), on free land between the others, away from landmarks and runways */
  City.MEGA.push(
    [-3600, 6000, 560, 340],
    [-2800, 2800, 560, 300],
    [-2800, -12000, 500, 280],
    [-10800, 1600, 500, 260],
    [5600, -9200, 560, 360],
    [8800, -4400, 560, 320],
    [-1200, -9200, 500, 290],
    [-6400, 7200, 500, 250],
    [-10000, 5600, 500, 240],
    [-5200, -13600, 560, 300],
    [-10000, -10800, 500, 270],
    [-7600, -7600, 560, 330],
    [-400, -14400, 500, 260],
    [-4000, 8800, 500, 230],
    [-13200, -6000, 500, 250],
    [6400, -12000, 560, 310],
    [800, -8400, 500, 280],
    [2400, -12800, 500, 240],
    [-12400, 4000, 500, 220],
    [11600, -3200, 500, 270],
    [-9200, 8400, 500, 230],
    [-12800, -9600, 500, 240],
    [4800, -14400, 500, 250],
    [-3200, -16000, 500, 230],
    [-5600, -7600, 560, 300],
    [-12000, -800, 500, 260],
  );
  City.HUBS.push(...City.MEGA);
  const NEON = (City.NEON = [
    [139.7012, 35.6595, 330, 0.62],
    [139.7016, 35.6946, 330, 0.68],
    [139.7712, 35.6995, 300, 0.55],
    [139.7125, 35.7305, 280, 0.42],
    [139.764, 35.672, 330, 0.34],
    [139.7735, 35.7085, 260, 0.34],
    [139.7585, 35.666, 240, 0.3],
    [139.73, 35.6627, 220, 0.3],
  ].map((a, i) => V4(...LL(a[0], a[1]), a[2] * (i < 4 ? 1.35 : 1), i < 4 ? 0.95 : a[3] * 0.62)));
  /* the quarters that never sleep: how deep inside one of them a place lies, 0 to 1 */
  const funAt = (City.fun = (x, z) => {
    let f = 0;
    for (let i = 0; i < 4; i++) f = Math.max(f, 1.12 - Math.hypot(x - NEON[i].x, z - NEON[i].y) / NEON[i].z);
    return clamp(f, 0, 1);
  });
  const seeds = new Float32Array(SN * SN * 4);
  for (let j = 0; j < SN; j++)
    for (let i = 0; i < SN; i++) {
      const o = (j * SN + i) * 4;
      /* counted from the old corner, so that the districts stay where they were when the world grew */
      const a = i - 9,
        b = j - 9;
      seeds[o] = SX + (i + 0.14 + 0.72 * hashI(a, b, 1)) * SC;
      seeds[o + 1] = SX + (j + 0.14 + 0.72 * hashI(a, b, 2)) * SC;
      seeds[o + 2] = (hashI(a, b, 3) - 0.5) * 1.5;
      seeds[o + 3] = hashI(a, b, 4);
    }
  City.seeds = seeds;
  const seedTex = new THREE.DataTexture(seeds, SN, SN, THREE.RGBAFormat, THREE.FloatType);
  seedTex.needsUpdate = !0;
  G.u.tSeed.value = City.seedTex = seedTex;
  /* the street grid of one district, for everything that wants to stand or walk in it */
  City.plan = (si, sj) => {
    const o = (sj * SN + si) * 4,
      X = seeds[o],
      Z = seeds[o + 1],
      fl = Math.floor(seeds[o + 2] / (4 * Math.PI) + 0.5),
      A = seeds[o + 2] - fl * 4 * Math.PI,
      r = seeds[o + 3],
      fr = (v) => v - Math.floor(v),
      bw = 84 + 58 * fr(r * 7.13),
      bd = 60 + 32 * fr(r * 13.7),
      c = Math.cos(A),
      s = Math.sin(A),
      nb = [];
    if (City.cls(X, Z) < 1) return null;
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        if (!i && !j) continue;
        const a = si + i,
          b = sj + j;
        if (a < 0 || b < 0 || a >= SN || b >= SN) continue;
        const k = (b * SN + a) * 4,
          vx = seeds[k] - X,
          vz = seeds[k + 1] - Z,
          L = Math.hypot(vx, vz);
        nb.push([vx / L, vz / L, L / 2]);
      }
    const f1 = r * 20,
      f2 = r * 31,
      wp = [0, 0, 0],
      warp = (U, V) => {
        let u = U,
          v = V;
        // Each iteration moves at most 10 m on either axis, so outside
        // this conservative bound the original smoothstep stays exactly 1.
        const far = Number.isFinite(U) && Number.isFinite(V) && (Math.abs(U) > 224 || Math.abs(V) > 224);
        for (let i = 0; i < 5; i++) {
          const k = far ? 1 : ss(70, 210, Math.hypot(u, v));
          const a = U - 10 * Math.sin(v / 88 + f1) * k,
            b = V - 8 * Math.sin(u / 112 + f2) * k;
          u = a;
          v = b;
        }
        const k = far ? 1 : ss(70, 210, Math.hypot(u, v));
        wp[0] = c * u - s * v;
        wp[1] = s * u + c * v;
        wp[2] = ((10 / 88) * Math.cos(v / 88 + f1) - (8 / 112) * Math.cos(u / 112 + f2)) * 0.5 * k;
        return wp;
      };
    return {
      X,
      Z,
      A,
      r,
      bw,
      bd,
      nb,
      ns: fl & 1,
      lvl: fl >> 1,
      warp,
      edge: (x, z) => {
        let e = 1e9;
        for (const q of nb) {
          const t = q[2] - (x * q[0] + z * q[1]);
          if (t < e) e = t;
        }
        return e;
      },
      /* Threshold-only callers don't need the smallest value when a plane
         already fails the same strict comparison. */
      edgeLess: (x, z, limit) => {
        if (1e9 < limit) return true;
        for (const q of nb) if (q[2] - (x * q[0] + z * q[1]) < limit) return true;
        return false;
      },
      edgeGreater: (x, z, limit) => {
        if (!(1e9 > limit)) return false;
        for (const q of nb) if (q[2] - (x * q[0] + z * q[1]) <= limit) return false;
        return true;
      },
    };
  };
  let mask, MN;
  City.cls = (x, z) => {
    const i = (((x - HX) / HS) * MN) | 0,
      j = (((z - HX) / HS) * MN) | 0;
    return i < 0 || j < 0 || i >= MN || j >= MN ? -1 : mask[j * MN + i];
  };
  City.ground = (x, z) => {
    const c = City.cls(x, z);
    /* the sand of the ocean beach slopes */
    if (c === 3 && x < -21860) return Ax.sand(x, z) ?? GY;
    return c === 0 ? 0 : c < 0 ? 0 : c === 6 ? Vs.h(x, z) : GY;
  };
  const bins = [];
  City.add = (x, z, w, d, h, a, sd, st, y = GY) => {
    const i = ((x - HX) / CH) | 0,
      j = ((z - HX) / CH) | 0;
    if (i < 0 || j < 0 || i >= CN || j >= CN) return;
    /* the site of the mall is cleared here, so that nothing else in the city moves */
    if (!City.own && City.bare?.(x, z, Math.min(w, d) * 0.4)) return;
    /* nothing tall under the aircraft that come in or climb out */
    const top = City.mask && Ax.cap ? Ax.cap(x, z) : 1e9;
    if (y + h > top) {
      if (y > top - 4) return;
      h = top - y;
    }
    const q = (bins[j * CN + i] ??= []);
    /* read back from last time they are plain rows of numbers */
    (q.push ? q : (bins[j * CN + i] = Array.from(q))).push(x, z, w, d, h, a, sd, st, y);
  };
  City.proxy = (x, z, w, d, h, a = 0, y = GY) => City.prox.push([x, z, w, d, h, a, 0.5, 8, y]);
  /* only its height counts: the thing itself is made of members that break (struct.js) */ City.soft = (
    x,
    z,
    w,
    d,
    h,
    a = 0,
    y = GY,
  ) => City.prox.push([x, z, w, d, h, a, 0.5, 8.4, y]);
  City.keep = []; /* circles kept clear for landmarks */
  const loadImg = (u) =>
    new Promise((r, j) => {
      const i = new Image();
      i.onload = () => r(i);
      i.onerror = j;
      i.src = u;
    });
  const breathe = () => new Promise((r) => setTimeout(r));
  /* The 6144-square land canvas needs a single byte per pixel; reading the
     whole RGBA image in one go transiently allocates another ~144 MiB.
     Read complete rows in small strips and retain exactly the red channel. */
  const readMask = (ctx, n) => {
    const out = new Uint8Array(n * n);
    for (let y = 0; y < n; y += 256) {
      const h = Math.min(256, n - y),
        px = ctx.getImageData(0, y, n, h).data,
        o = y * n;
      for (let i = 0; i < n * h; i++) out[o + i] = px[i * 4];
    }
    return out;
  };
  City.early = () => (City.kept ??= Kp.get('town'));
  City.load = async (say) => {
    let im;
    const [d, im0] = await Promise.all([
      G.get('tokyo.json').then((r) => r.json()),
      G.get('mask.png')
        .then((r) => r.blob())
        .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })),
    ]);
    im = im0;
    City.data = d;
    /* the detailed mask covers the middle; round it the outlines of the land are filled in */
    MN = HS / 8;
    let c;
    try {
      c = document.createElement('canvas');
      c.width = c.height = MN;
      const g = c.getContext('2d', { willReadFrequently: !0 });
      g.fillStyle = '#000';
      g.fillRect(0, 0, MN, MN);
      g.fillStyle = 'rgb(1,1,1)';
      for (const rg of d.land) {
        g.beginPath();
        for (const r of rg) {
          for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo']((r[i] - HX) / 8, (r[i + 1] - HX) / 8);
          g.closePath();
        }
        g.fill('evenodd');
      }
      g.drawImage(im, (-16884 - HX) / 8, (-16884 - HX) / 8);
      const bitmap = im;
      im = null;
      bitmap.close();
      mask = readMask(g, MN);
    } finally {
      // Also release both resources if a canvas operation throws.
      im?.close();
      if (c) c.width = c.height = 0;
    }
    /* hairlines of water where two outlines meet at 20 km */
    for (const L of [-20000, 20000]) {
      const q = Math.round((L - HX) / 8);
      for (let e = q - 3; e <= q + 3; e++)
        for (let i = 0; i < MN; i++) {
          if (!mask[i * MN + e] && mask[i * MN + q - 5] && mask[i * MN + q + 5]) mask[i * MN + e] = 1;
          if (!mask[e * MN + i] && mask[(q - 5) * MN + i] && mask[(q + 5) * MN + i]) mask[e * MN + i] = 1;
        }
    }
    City.mask = mask;
    City.MN = MN;
    Ax.land(d, mask, MN);
    const t = new THREE.DataTexture(mask, MN, MN, THREE.RedFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = !0;
    G.u.tMask.value = t;
    Vs.land(d, mask, MN);
    Vs.isle(mask, MN);
    Kn.ring(d);
    G.coast = await So.load(d, mask, MN);
    Kn.plan(d, mask, MN);
    Kn.lay(d);
    t.needsUpdate = !0;
    Pl.quay();
    const unp = (a) => {
      const r = [];
      for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]);
      return r;
    };
    City.unp = unp;
    /* land with sea walls */
    const P = [],
      I = [],
      WP = [],
      WI = [],
      WN = [];
    const banks = [];
    for (const rg of d.land) {
      const V = rg.map((r) => unp(r).map((p) => new THREE.Vector2(...p)));
      if (THREE.ShapeUtils.isClockWise(V[0])) V[0].reverse();
      for (let k = 1; k < V.length; k++) if (!THREE.ShapeUtils.isClockWise(V[k])) V[k].reverse();
      const tr = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)),
        b = P.length / 3;
      for (const r of V) for (const v of r) P.push(v.x, GY, v.y);
      banks.push(...V.filter((r) => r.some((p) => So.w(p.x, p.y) > 0.3)));
      for (const f of tr) I.push(b + f[0], b + f[2], b + f[1]);
      for (const r of V)
        for (let k = 0; k < r.length; k++) {
          const a = r[k],
            c = r[(k + 1) % r.length],
            l = a.distanceTo(c);
          if (
            l < 0.5 ||
            (Math.abs(a.x) > 19990 && Math.abs(a.x - c.x) < 1) ||
            (Math.abs(a.y) > 19990 && Math.abs(a.y - c.y) < 1) ||
            Math.abs(a.x) > 40000 ||
            Math.abs(a.y) > 40000
          )
            continue;
          /* no wall where a beach runs down into the water */
          if (Ax.sandy?.(a.x, a.y) && Ax.sandy(c.x, c.y)) continue;
          /* nor where a bank does (shore.js) */
          if (So.w(a.x, a.y) > 0.3 && So.w(c.x, c.y) > 0.3) continue;
          const n = [(c.y - a.y) / l, 0, -(c.x - a.x) / l],
            o = WP.length / 3;
          WP.push(a.x, GY, a.y, c.x, GY, c.y, c.x, -3, c.y, a.x, -3, a.y);
          for (let q = 0; q < 4; q++) WN.push(...n);
          WI.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
    }
    So.bank(banks);
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setIndex(I);
    const land = new THREE.Mesh(
      geo,
      G.mat(gvs, gfs, { d: { WTR: G.level > 1 ? 36 : G.level ? 22 : 14 }, side: THREE.DoubleSide, u: { ...City.crack, uNeon: { value: NEON } } }),
    );
    land.frustumCulled = !1;
    City.group.add(land);
    City.land = land;
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(WN, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((WP.length / 3) * 2), 2));
    geo.setIndex(WI);
    const sw = City.solidMesh(geo, '#6d6a64', { side: THREE.DoubleSide });
    sw.frustumCulled = !1;
    say(0.12);
    await breathe();
    /* where every house and every tree stands: the same each time, and six seconds of work. Read back if nothing that goes in has changed */
    const tk = await Kp.key(...['base', 'city', 'sights', 'places', 'knot', 'beach', 'shore', 'green', 'apt', 'mall'].map(Kp.src), G.level, mask, City.seeds, City.keep, City.data.land, bins.length ? Gn.list(bins, CN) : 0),
      kt = await City.early();
    City.kept = null;
    if (tk && kt?.key === tk) {
      const { v } = kt,
        lay = (o, to) => {
          for (let k = 0; k < o.at.length - 1; k++) if (o.at[k + 1] > o.at[k]) to[k] = o.v.subarray(o.at[k], o.at[k + 1]);
          return to;
        };
      lay(v.bins, bins);
      City.gard = Array.from({ length: v.gard.length / 5 }, (_, i) => Array.from(v.gard.subarray(i * 5, i * 5 + 5)));
      City.wl = v.wl;
      City.count = v.n;
      City.gn = lay(v.gn, []);
      Gn.nb = v.nb;
      Gn.n = v.gt;
      Gn.ready = Promise.resolve();
      seeds.set(v.seeds);
      City.seedTex.needsUpdate = !0;
      G.town = 1;
      say(0.66);
      return v.trees;
    }
    /* lots */
    City.gard = [];
    const trees = [],
      rad = G.q.rad,
      cx0 = -1500,
      cz0 = -1000,
      HB = City.HUBS,
      keep = City.keep;
    /* the circles that can reach into this square of 256 m: every lot was held against all of them, one after the other */
    let kN = -1,
      kT = null;
    const kept = (x, z) => {
      const M = HS / 256;
      if (keep.length !== kN) {
        kN = keep.length;
        kT = Array.from({ length: M * M }, () => []);
        for (const q of keep) {
          const r = Math.abs(q[2]) + 13,
            f = (v) => Math.floor((v - HX) / 256);
          for (let j = Math.max(0, f(q[1] - r)); j <= Math.min(M - 1, f(q[1] + r)); j++)
            for (let i = Math.max(0, f(q[0] - r)); i <= Math.min(M - 1, f(q[0] + r)); i++) kT[j * M + i].push(q);
        }
      }
      const i = Math.floor((x - HX) / 256),
        j = Math.floor((z - HX) / 256);
      return i < 0 || j < 0 || i >= M || j >= M ? keep : kT[j * M + i];
    };
    /* one skyscraper made of several stacked or neighbouring boxes; the same seed marks them as one structure */
    /* an aerial: three lengths, each thinner than the last */ const mast = (f, u, v, y, H, a = 0) => {
      const w = clamp(H * 0.022, 0.5, 1.25);
      f(u, v, w * 2.1, w * 2.1, Math.min(2.6, H * 0.1), y, a, 7);
      f(u, v, w, w, H * 0.42, y, a, 7);
      f(u, v, w * 0.62, w * 0.62, H * 0.34, y + H * 0.42, a, 7);
      f(u, v, w * 0.3, w * 0.3, H * 0.24, y + H * 0.76, a, 7);
    };
    const tower = (x, z, w, d, h, A, sd, R) => {
      const c = Math.cos(A),
        s = Math.sin(A),
        st = [4, 4, 4, 4, 4, 5, 4, 3, 4][(R() * 9) | 0],
        fh = st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1,
        F = (v) => Math.max(1, Math.round(v / fh)) * fh,
        T = (u, v, ww, dd, hh, y, a = 0, q = st) =>
          City.add(x + c * u - s * v, z + s * u + c * v, ww, dd, hh, A + a, sd, q, GY + y);
      const pod = R() < 0.75 ? F(10 + R() * 14) : 0;
      if (pod) T(0, 0, w, d, pod, 0, 0, R() < 0.5 ? 3 : 4);
      const k = R(),
        W = w * (pod ? 0.8 + 0.08 * R() : 0.94),
        D = d * (pod ? 0.82 + 0.08 * R() : 0.94),
        H2 = h - pod;
      let y = pod,
        tw = W,
        td = D,
        ax = 0,
        az = 0,
        ta = 0;
      const cap = (u, v, ww, dd, yy, a) => {
        const m = 4 + R() * 5;
        T(u, v, ww * (0.45 + 0.25 * R()), dd * (0.45 + 0.25 * R()), m, yy, a, 7);
        if (R() < 0.55) T(u + ww * 0.3, v - dd * 0.3, 3.2, 3.2, 3.4, yy, a, 7);
        if (R() < 0.55) T(u - ww * 0.32, v + dd * 0.28, 4.4, 2.6, 2.8, yy, a, 7);
        if (h > 170 && R() < 0.45) mast(T, u, v, yy + m, 14 + R() * h * 0.08, a);
      };
      if (k < 0.2) {
        /* steps back as it rises */ const n = 3 + ((R() * 3) | 0);
        let f = [0.46, 0.24, 0.16, 0.1, 0.07].slice(0, n);
        const q = f.reduce((a, b) => a + b, 0);
        for (let i = 0; i < n; i++) {
          const hh = F((H2 * f[i]) / q);
          T(0, 0, tw, td, hh, y);
          y += hh;
          if (i < n - 1) {
            tw *= 0.78 + 0.08 * R();
            td *= 0.78 + 0.08 * R();
          }
        }
        cap(0, 0, tw, td, y, 0);
        if (h > 150 && R() < 0.5) mast(T, 0, 0, y + 4, h * 0.13);
      } else if (k < 0.33) {
        /* turns a little with every section */ const n = 7 + ((R() * 5) | 0),
          da = (R() < 0.5 ? -1 : 1) * (0.035 + R() * 0.045),
          m = Math.min(tw, td);
        tw = mix(tw, m, 0.6) * 0.94;
        td = mix(td, m, 0.6) * 0.94;
        for (let i = 0; i < n; i++) {
          const hh = F(H2 / n);
          T(0, 0, tw, td, hh, y, ta);
          y += hh;
          ta += da;
          tw *= 0.985;
          td *= 0.985;
        }
        cap(0, 0, tw, td, y, ta);
      } else if (k < 0.48) {
        /* a cross of bays around a taller core */ const hh = F(H2),
          b1 = F(H2 * (0.72 + 0.2 * R())),
          b2 = F(H2 * (0.6 + 0.25 * R())),
          bw = W * 0.16,
          bd = D * 0.16;
        T(0, 0, W * 0.68, D * 0.68, hh, y);
        T(W * 0.34 + bw / 2, 0, bw, D * 0.46, b1, y);
        T(-W * 0.34 - bw / 2, 0, bw, D * 0.46, b2, y);
        T(0, D * 0.34 + bd / 2, W * 0.46, bd, b2, y);
        T(0, -D * 0.34 - bd / 2, W * 0.46, bd, b1, y);
        cap(0, 0, W * 0.68, D * 0.68, y + hh, 0);
      } else if (k < 0.6) {
        /* tapers */ const n = 6 + ((R() * 4) | 0);
        for (let i = 0; i < n; i++) {
          const hh = F(H2 / n);
          T(0, 0, tw, td, hh, y);
          y += hh;
          tw = W * (1 - (0.42 * (i + 1)) / n);
          td = D * (1 - (0.42 * (i + 1)) / n);
        }
        T(0, 0, tw * 0.7, td * 0.7, 7, y, 0, 7);
        if (h > 140) mast(T, 0, 0, y + 7, h * 0.12);
      } else if (k < 0.74 && W > 30) {
        /* three slabs, the middle one tallest */ const hh = F(H2),
          a = W * 0.3,
          b = F(H2 * (0.8 + 0.12 * R())),
          e = F(H2 * (0.66 + 0.2 * R()));
        T(0, 0, W * 0.4, D, hh, y);
        T(-W * 0.2 - a / 2, D * 0.06, a, D * 0.84, b, y);
        T(W * 0.2 + a / 2, -D * 0.06, a, D * 0.84, e, y);
        cap(0, 0, W * 0.4, D, y + hh, 0);
      } else if (k < 0.86) {
        /* shifted boxes */ const n = 3 + ((R() * 3) | 0);
        for (let i = 0; i < n; i++) {
          const hh = F(H2 / n);
          T(ax, az, tw * 0.86, td * 0.86, hh, y);
          y += hh;
          ax = (R() - 0.5) * W * 0.13;
          az = (R() - 0.5) * D * 0.13;
        }
        cap(ax, az, tw * 0.8, td * 0.8, y, 0);
      } else {
        /* straight shaft with a screen round the roof */ const hh = F(H2),
          t = 0.7,
          e = 5 + R() * 7;
        T(0, 0, W, D, hh, y);
        y += hh;
        for (const q of [-1, 1]) {
          T(0, q * (D / 2 - t / 2), W, t, e, y, 0, 7);
          T(q * (W / 2 - t / 2), 0, t, D - t * 2, e, y, 0, 7);
        }
        cap(0, 0, W * 0.8, D * 0.8, y, 0);
      }
    };
    /* ---- towers in the manner of cities all over the world. Every one is a stack of boxes, so every one can be entered, torn open and brought down */
    const fract = (v) => v - Math.floor(v),
      hh1 = (x, y) => {
        const a = fract(x * 0.1031),
          b = fract(y * 0.1031),
          d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
        return fract((a + d + b + d) * (a + d));
      };
    /* a seed whose facade hash falls where the wanted colours are */ const pickSd = (R, lo, hi, g2, g3) => {
      let q = R();
      for (let i = 0; i < 400; i++) {
        q = R();
        const v = q * 977,
          a = hh1(v, 1),
          b = hh1(v, 2),
          c = hh1(v, 7);
        if (a >= lo && a < hi && (!g2 || (b >= g2[0] && b < g2[1])) && (!g3 || (c >= g3[0] && c < g3[1]))) break;
      }
      return q;
    };
    const world = (x, z, w, d, h, A, R, kind) => {
      const c = Math.cos(A),
        s = Math.sin(A);
      let sd = R(),
        st = 4,
        n0 = n;
      const add = (u, v, ww, dd, hh, y, a = 0, q = st) => {
          if (hh < 0.4 || ww < 0.4 || dd < 0.4) return;
          City.add(x + c * u - s * v, z + s * u + c * v, ww, dd, hh, A + a, sd, q, GY + y);
          n++;
        },
        fh = () => (st === 1 ? 3 : st === 2 ? 3.7 : st === 3 ? 3.8 : 4.1),
        F = (v) => Math.max(1, Math.round(v / fh())) * fh();
      /* a regular polygon with 2k sides, made of k crossed bars that share their corners */ const poly = (
        k,
        r,
        hh,
        y,
        a = 0,
        u = 0,
        v = 0,
        q = st,
      ) => {
        const t = Math.PI / 2 / k;
        for (let i = 0; i < k; i++)
          add(u, v, 2 * r * Math.sin(t), 2 * r * Math.cos(t), hh, y, a + (i * Math.PI) / k, q);
      };
      const m = Math.min(w, d);
      let y = 0;
      if (kind === 0) {
        /* New York between the wars: stone piers, wide shoulders, a crown and a needle */ st = 5;
        sd = pickSd(R, 0, 0.59);
        const H = h * 0.84,
          W = m * 1.02;
        add(0, 0, W * 1.15, d * 1.05, F(H * 0.1), 0);
        y = F(H * 0.1);
        let a = F(H * 0.2);
        add(0, 0, W, m * 0.86, a, y);
        add(0, 0, m * 0.7, W, a * 0.82, y);
        y += a;
        a = F(H * 0.44);
        add(0, 0, W * 0.76, m * 0.62, a, y);
        add(0, 0, m * 0.5, W * 0.76, F(a * 0.9), y);
        y += a;
        let q = 0.6;
        for (let i = 0; i < 4; i++) {
          a = F(H * (0.075 - 0.008 * i));
          add(0, 0, W * q, m * q * 0.86, a, y);
          y += a;
          q *= 0.79;
        }
        add(0, 0, W * 0.17, W * 0.17, h * 0.05, y, 0, 7);
        y += h * 0.05;
        mast(add, 0, 0, y, h * 0.15);
      } else if (kind === 1) {
        /* steel sunburst crown, narrowing in arcs */ st = 2;
        sd = pickSd(R, 0, 0.36);
        const H = h * 0.62,
          W = m * 0.92;
        add(0, 0, W * 1.2, W * 1.1, F(h * 0.1), 0);
        y = F(h * 0.1);
        let a = F(H * 0.3);
        add(0, 0, W, W, a, y);
        y += a;
        a = F(H * 0.62);
        add(0, 0, W * 0.74, W * 0.74, a, y);
        add(0, 0, W * 0.86, W * 0.4, a, y);
        add(0, 0, W * 0.4, W * 0.86, a, y);
        y += a;
        const N = 9,
          hc = h * 0.19;
        for (let i = 0; i < N; i++) {
          const t = i / N,
            r = W * 0.72 * Math.pow(1 - t * t, 0.62);
          add(0, 0, Math.max(1.4, r), Math.max(1.4, r), hc / N + 0.3, y, 0, i % 3 === 2 ? 4 : 7);
          y += hc / N;
        }
        mast(add, 0, 0, y - 1, h * 0.17);
      } else if (kind === 2) {
        /* a glass shaft that winds itself up a quarter turn */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0, 0.72], [0.55, 1]);
        const N = Math.round(clamp(h / 8.2, 16, 34)),
          hh = 8.2,
          k = ((R() < 0.5 ? -1 : 1) * (1.35 + R() * 0.7)) / N;
        let r = m * 0.86;
        add(0, 0, w, d, F(9), 0);
        y = F(9);
        for (let i = 0; i < N; i++) {
          add(0, 0, r, r * 0.92, hh, y, i * k);
          y += hh;
          r *= 1 - 0.22 / N;
        }
        add(0, 0, r * 0.55, r * 0.55, 6, y, N * k, 7);
      } else if (kind === 3) {
        /* bamboo: eight flaring buds of eight storeys */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0.34, 0.52], [0.3, 0.5]);
        const W = m * 0.92;
        add(0, 0, W * 1.1, W * 1.1, F(h * 0.07), 0);
        y = F(h * 0.07);
        for (let i = 0; i < 3; i++) {
          const a = F(h * 0.045);
          add(0, 0, W * (0.94 - 0.1 * i), W * (0.94 - 0.1 * i), a, y);
          y += a;
        }
        const N = 8,
          b = F((h * 0.68) / N / 3);
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < 3; j++) {
            const q = W * (0.62 + 0.075 * j);
            add(0, 0, q, q, b, y);
            add(0, 0, q * 1.06, q * 0.66, b * 0.98, y);
            add(0, 0, q * 0.66, q * 1.06, b * 0.98, y);
            y += b;
          }
          add(0, 0, W * 0.88, W * 0.88, 0.7, y, 0, 7);
          y += 0.7;
        }
        add(0, 0, W * 0.4, W * 0.4, F(h * 0.05), y);
        y += F(h * 0.05);
        add(0, 0, W * 0.24, W * 0.24, F(h * 0.04), y);
        y += F(h * 0.04);
        mast(add, 0, 0, y, h * 0.1);
      } else if (kind === 4) {
        /* a round bullet of glass */ st = 4;
        sd = pickSd(R, 0, 0.4, [0, 0.52], [0.55, 1]);
        const H = Math.min(h, 215),
          N = 13,
          hh = F(H / N),
          R0 = m * 0.52;
        for (let i = 0; i < N; i++) {
          const t = (i + 0.5) / N,
            r =
              R0 *
              (t < 0.36
                ? 0.84 + 0.16 * Math.sin(((t / 0.36) * Math.PI) / 2)
                : Math.sqrt(Math.max(0.02, 1 - Math.pow((t - 0.36) / 0.655, 2.25))));
          poly(i < 9 ? 6 : 5, Math.max(2.4, r), hh, y, i * 0.045);
          y += hh;
        }
      } else if (kind === 5) {
        /* a splinter: tall leaning planes that never quite meet */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0.52, 0.72], [0.55, 1]);
        const N = 18,
          W = m * 1.06,
          hh = F((h * 0.88) / N);
        for (let i = 0; i < N; i++) {
          const q = 1 - (i / N) * 0.9;
          add(0, 0, W * q, W * q * 0.9, hh, y);
          y += hh;
        }
        add(W * 0.03, 0, 0.6, W * 0.12, h * 0.12, y);
        add(-W * 0.035, W * 0.02, W * 0.09, 0.6, h * 0.09, y);
        add(0, -W * 0.03, W * 0.05, 0.6, h * 0.14, y);
      } else if (kind === 6) {
        /* a sail on the water front */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0.52, 0.72], [0.3, 0.5]);
        const N = 17,
          H = Math.min(h, 270),
          hh = F((H * 0.86) / N),
          W = w * 1.02,
          D = d * 0.5;
        for (let i = 0; i < N; i++) {
          const t = i / N,
            ww = W * Math.cos(t * Math.PI * 0.46) * 0.93 + W * 0.07,
            off = (W - ww) * 0.5;
          add(-off, 0, ww, D, hh, y);
          if (i % 4 === 0) add(-W * 0.5 - 1.6, 0, 1.6, D * 1.5, 1, y + hh * 0.5, 0, 7);
          y += hh;
        }
        add(-W * 0.5 - 1.2, 0, 2.4, 2.4, H * 1.02, 0, 0, 7);
        mast(add, -W * 0.46, 0, H * 1.02, H * 0.13);
        add(W * 0.1, 0, W * 0.42, D * 2.1, F(14), 0, 0, 3);
      } else if (kind === 7) {
        /* the tower with a window at the top */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0, 0.34], [0.55, 1]);
        const N = 11,
          hh = F((h * 0.72) / N),
          W = m * 1.02;
        for (let i = 0; i < N; i++) {
          const t = i / N;
          add(0, 0, W, W * (1 - 0.62 * t), hh, y);
          y += hh;
        }
        const D = W * 0.36,
          hb = F(h * 0.15),
          p = W * 0.2;
        for (const q of [-1, 1]) add(q * (W / 2 - p / 2), 0, p, D, hb, y);
        y += hb;
        add(0, 0, W, D * 0.96, F(h * 0.055), y);
        y += F(h * 0.055);
        add(0, 0, W * 0.7, D * 0.6, 3, y, 0, 7);
      } else if (kind === 8) {
        /* corn cobs: round flats with balconies over a round car park */ st = 1;
        sd = pickSd(R, 0.75, 1);
        const H = Math.min(h, 175),
          r = m * 0.44,
          pk = H * 0.27;
        for (let i = 0; i < Math.round(pk / 3.3); i++) {
          poly(6, r * 0.97, 0.7, i * 3.3, 0, 0, 0, 7);
        }
        poly(4, r * 0.42, pk, 0, 0, 0, 0, 7);
        y = Math.round(pk / 3.3) * 3.3;
        const a = Math.round((H - pk) / 30) * 15;
        poly(8, r, a, y);
        y += a;
        poly(8, r, a, y);
        y += a;
        poly(5, r * 0.42, 9, y, 0, 0, 0, 7);
        mast(add, 0, 0, y + 9, H * 0.1);
      } else if (kind === 9) {
        /* a wedge between two streets, bay windows and a heavy cornice */ st = 2;
        sd = pickSd(R, 0.54, 0.72);
        const H = clamp(h * 0.45, 58, 96),
          N = 8,
          L = Math.max(w, d) * 1.12,
          W = Math.min(w, d) * 0.9;
        for (let i = 0; i < N; i++) {
          const t = (i + 0.5) / N;
          add((t - 0.5) * L, (-0.5 + 0.5 * t) * W * 0.5 + W * 0.12, L / N, W * (0.16 + 0.84 * t), F(H), 0);
        }
        y = F(H);
        for (let i = 0; i < N; i++) {
          const t = (i + 0.5) / N;
          add((t - 0.5) * L, (-0.5 + 0.5 * t) * W * 0.5 + W * 0.12, L / N, W * (0.16 + 0.84 * t) + 1.6, 1.3, y, 0, 7);
        }
        add(L * 0.2, 0, 9, 7, 4, y + 1.3, 0, 7);
      } else if (kind === 10) {
        /* the great cube with a doorway */ st = 4;
        sd = pickSd(R, 0, 0.7, [0.52, 0.72], [0.55, 1]);
        const H = clamp(h * 0.55, 84, 128),
          W = Math.max(w, 72),
          D = d * 0.96,
          p = W * 0.19;
        const a = F(H * 0.82);
        for (const q of [-1, 1]) add(q * (W / 2 - p / 2), 0, p, D, a, 0);
        y = a;
        add(0, 0, W, D, F(H * 0.18), y);
        add(0, 0, W * 0.5, D * 0.5, 3, y + F(H * 0.18), 0, 7);
        add(0, 0, W * 0.62, D * 1.1, 2.2, 0, 0, 7);
      } else if (kind === 11) {
        /* boxes pushed in and out like a stack of drawers */ st = 4;
        sd = pickSd(R, 0.4, 1, null, [0.3, 0.5]);
        const N = Math.round(clamp(h / 12.3, 9, 24));
        let W = m * 0.8;
        add(0, 0, w, d, F(12), 0);
        y = F(12);
        for (let i = 0; i < N; i++) {
          const e = i / N,
            j = 0.05 + 0.17 * e * e;
          add(
            (R() - 0.5) * W * j * 2,
            (R() - 0.5) * W * j * 2,
            W * (1 - 0.2 * R() * e),
            W * (1 - 0.2 * R() * e),
            12.3,
            y,
            0,
          );
          y += 12.3;
        }
      } else if (kind === 12) {
        /* nine black tubes, each ending where it likes */ st = 4;
        sd = pickSd(R, 0.7, 1, [0.84, 1], [0.55, 1]);
        const W = m * 1.02,
          q = W / 3,
          H = [0.5, 0.66, 0.5, 0.9, 1, 0.9, 0.66, 0.66, 0.5];
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) add((i - 1) * q, (j - 1) * q, q, q, F(h * 0.86 * H[i * 3 + j]), 0);
        for (const e of [-1, 1]) mast(add, e * q * 0.24, 0, F(h * 0.86), h * 0.13);
      } else if (kind === 13) {
        /* a glass dome for matches and concerts */ st = 4;
        sd = pickSd(R, 0.4, 0.7, [0.52, 0.72], [0.3, 0.5]);
        const r = Math.min(w, d) * 0.62,
          N = 8;
        poly(8, r * 1.03, 6.2, 0, 0, 0, 0, 3);
        y = 6.2;
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * 1.4,
            b = r * 0.62 * (Math.sin(((i + 1) / N) * 1.4) - Math.sin((i / N) * 1.4));
          poly(8, r * Math.cos(a), b, y, 0, 0, 0, i % 2 ? 4 : 7);
          y += b;
        }
      } else if (kind === 14) {
        /* a slender white pyramid with ears */ st = 5;
        sd = pickSd(R, 0, 0.59);
        const N = 15,
          W = m * 1.02,
          hh = F((h * 0.8) / N);
        for (let i = 0; i < N; i++) {
          const q = 1 - (i / N) * 0.94;
          add(0, 0, W * q, W * q, hh, y);
          y += hh;
        }
        mast(add, 0, 0, y, h * 0.14);
        const a = hh * 8;
        for (const q of [-1, 1]) add(q * W * 0.25, 0, W * 0.12, W * 0.24, hh * 4, a, 0, 7);
      } else if (kind === 15) {
        /* rings round a core: an office like a gear wheel */ st = 4;
        sd = pickSd(R, 0, 0.7, [0.34, 1]);
        const N = Math.round(clamp(h / 16.4, 5, 14)),
          r = m * 0.5;
        for (let i = 0; i < N; i++) {
          poly(i % 2 ? 5 : 6, r * (i % 2 ? 0.82 : 1), 16.4, y, i * 0.26);
          y += 16.4;
        }
        poly(4, r * 0.4, 7, y, 0, 0, 0, 7);
      } else {
        /* eight pointed star, tier on tier, with a bulb and a needle */ st = 5;
        sd = pickSd(R, 0.6, 1);
        const W = m * 0.72,
          f = [0.42, 0.2, 0.15, 0.1, 0.06];
        let q = 1;
        for (const t of f) {
          const a = F(h * 0.86 * t);
          add(0, 0, W * q, W * q, a, y);
          add(0, 0, W * q, W * q, a, y, Math.PI / 4);
          y += a;
          q *= 0.8;
        }
        poly(5, W * 0.11, 5, y, 0, 0, 0, 7);
        mast(add, 0, 0, y + 4, h * 0.12);
      }
      City.wl.push([x, z, h, kind, A]);
      return n - n0;
    };
    City.wl = [];
    /* a tree, but never in the water, on a road or a runway */ const plant = (x, z) => {
      const k = City.cls(x, z);
      if (k === 1 || k === 2) trees.push(x, z);
    };
    const field = (x, z) => {
      let t = 0,
        h = 0;
      for (const q of HB) {
        const dx = x - q[0],
          dz = z - q[1],
          r2 = (dx * dx + dz * dz) / (q[2] * q[2]);
        if (r2 > 7) continue;
        const w = Math.exp(-r2);
        t += w;
        h = Math.max(h, q[3] * Math.exp(-r2 * 0.42));
      }
      return [Math.min(t, 1), h];
    };
    const R = RNG(77);
    let n = 0;
    const recent = [];
    const vn = (x, z, k) => {
      const i = Math.floor(x),
        j = Math.floor(z),
        u = x - i,
        v = z - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return mix(mix(hashI(i, j, k), hashI(i + 1, j, k), a), mix(hashI(i, j + 1, k), hashI(i + 1, j + 1, k), a), b);
    };
    const wav = (x, z) => clamp((vn(x / 1150, z / 1150, 61) * 0.68 + vn(x / 420, z / 420, 62) * 0.32 - 0.34) * 2.2, 0, 1);
    /* round a landmark the town keeps low, so that it stands out from far away */
    const TALL = Object.keys(Vs.P0).map((k) => Vs.P0[k]).filter((q) => q[4] > 50).concat([[Pl.TOWER[0], Pl.TOWER[1], 0, 0, 200], [Pl.TREE[0], Pl.TREE[1], 0, 0, 140]]);
    const shy = (x, z) => {
      let h = 1e9;
      for (const q of TALL) {
        const d = Math.hypot(x - q[0], z - q[1]) - q[4];
        if (d < 520) h = Math.min(h, 26 + Math.max(0, d) * 0.12);
        else if (d < 700) h = Math.min(h, 88 + (d - 520) * 0.6);
      }
      return h;
    };
    /* one block with one, two or three real high buildings and a garden round them */
    const estate = (X, Z, lx, lz, iw, id, A, warp, edge, up, wv, t) => {
      const v = R(),
        /* most of the town stays between six and fifteen floors; where a wave crests, real towers stand together */
        peak = ss(0.4, 0.86, wv) * (0.45 + 0.55 * up),
        halo = shy(X + lx * Math.cos(A) - lz * Math.sin(A), Z + lx * Math.sin(A) + lz * Math.cos(A)),
        top = Math.min(halo, 27 + 26 * wv + peak * (90 + 240 * R() * (0.6 + 0.4 * R()))),
        L = [];
      if (v < 0.16 + 0.44 * peak) {
        /* one tower, or a pair, on a low base */
        const m = iw > 98 ? 2 : 1;
        for (let i = 0; i < m; i++) L.push([(i - (m - 1) / 2) * iw * 0.5, (i % 2 ? 1 : -1) * id * 0.05 * (m - 1), 25 + R() * 10, 24 + R() * 8, top * (0.78 + 0.4 * R()), 1]);
      } else if (v < 0.16 + 0.44 * peak + 0.24) {
        /* two long slabs that face each other over the garden */
        const h = Math.min(20 + top * 0.36, 68);
        L.push([-iw * 0.05, -id * 0.33, iw * (0.62 + 0.22 * R()), 13.5, h * (0.8 + 0.4 * R()), 0]);
        if (id > 54) L.push([iw * 0.07, id * 0.33, iw * (0.5 + 0.26 * R()), 13.5, h * (0.7 + 0.5 * R()), 0]);
      } else {
        /* office houses of different height, wall to wall at the street */
        const m = iw > 92 ? 3 : 2,
          W = iw / m;
        for (let i = 0; i < m; i++)
          L.push([(i - (m - 1) / 2) * W, (R() - 0.5) * id * 0.12, W * (0.74 + 0.14 * R()), id * (0.56 + 0.22 * R()), 15 + top * (0.14 + 0.6 * R() * R()), 2]);
      }
      let q = 0;
      for (const [u, w0, w, d, h, kind] of L) {
        const W1 = warp(lx + u, lz + w0),
          x = X + W1[0],
          z = Z + W1[1],
          a = A + W1[2],
          c = Math.cos(a),
          s = Math.sin(a);
        if (edge(W1[0], W1[1]) < 15 + Math.max(w, d) * 0.42) continue;
        if (![[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every((k) => City.cls(x + (c * k[0] * w - s * k[1] * d) * 0.52, z + (s * k[0] * w + c * k[1] * d) * 0.52) === 1)) continue;
        if (kept(x, z).some((k) => (x - k[0]) ** 2 + (z - k[1]) ** 2 < (k[2] + 12) ** 2)) continue;
        const sd = R(),
          g = R();
        if (kind === 1 && h > 84 && (up > 0.3 || h > 130)) {
          if (g < 0.4) world(x, z, w + 6, d + 6, h, a, R, h > 170 ? [2, 14, 12, 16, 5, 7][(R() * 6) | 0] : [4, 6, 11, 15, 16, 2][(R() * 6) | 0]);
          else tower(x, z, w + 5, d + 5, h, a, sd, R);
          q += 5;
          continue;
        }
        const st = kind === 0 ? 1 : kind === 1 ? (g < 0.6 ? 1 : g < 0.8 ? 4 : 5) : [2, 3, 4, 5, 2, 3][(g * 6) | 0];
        City.add(x, z, w, d, h, a, sd, st);
        const pw = w * (0.22 + 0.2 * R()),
          o = (w - pw) * (R() - 0.5) * 0.6;
        City.add(x + c * o, z + s * o, pw, d * 0.5, 3 + R() * 2.4, a, sd, 7, GY + h);
        q += 2;
        if (kind === 2 && h > 34 && R() < 0.5) {
          City.add(x, z, Math.min(iw / L.length - 1.5, w * 1.16), Math.min(id - 1, d * 1.2), 7 + R() * 6, a, sd, 3);
          q++;
        }
      }
      if (!q) return 0;
      for (let i = 0; i < 9; i++) {
        const p = warp(lx + (R() - 0.5) * iw * 0.92, lz + (i % 2 ? 1 : -1) * id * (L[0][5] === 0 ? 0.08 + 0.06 * R() : 0.46));
        plant(X + p[0], Z + p[1]);
      }
      return q;
    };
    for (let sj = 0; sj < SN; sj++) {
      for (let si = 0; si < SN; si++) {
        const o = (sj * SN + si) * 4,
          X = seeds[o],
          Z = seeds[o + 1],
          A = seeds[o + 2],
          r = seeds[o + 3];
        /* houses reach as far as the middle's own circle, and stand round every airport out there */
        let dc = Math.hypot(X - cx0, Z - cz0);
        for (const A of Ax.all || [])
          if (!A.plan.mil) dc = Math.min(dc, Math.hypot(X - A.o[0], Z - A.o[1]) + rad - (G.level ? 6200 : 3500));
        if (dc > rad + 900) continue;
        const nb = [];
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            if (!i && !j) continue;
            const a = si + i,
              b = sj + j;
            if (a < 0 || b < 0 || a >= SN || b >= SN) continue;
            const k = (b * SN + a) * 4,
              vx = seeds[k] - X,
              vz = seeds[k + 1] - Z,
              L = Math.hypot(vx, vz);
            nb.push([vx / L, vz / L, L / 2]);
          }
        const fr = (v) => v - Math.floor(v),
          bw = 84 + 58 * fr(r * 7.13),
          bd = 60 + 32 * fr(r * 13.7),
          c = Math.cos(A),
          s = Math.sin(A);
        /* the streets bend: find where a grid position really lies, and which way the street runs there */
        const f1 = r * 20,
          f2 = r * 31,
          wp = [0, 0, 0],
          warp = (U, V) => {
            let u = U,
              v = V;
            for (let i = 0; i < 5; i++) {
              const k = ss(70, 210, Math.hypot(u, v));
              const a = U - 10 * Math.sin(v / 88 + f1) * k,
                b = V - 8 * Math.sin(u / 112 + f2) * k;
              u = a;
              v = b;
            }
            const k = ss(70, 210, Math.hypot(u, v));
            wp[0] = c * u - s * v;
            wp[1] = s * u + c * v;
            wp[2] = ((10 / 88) * Math.cos(v / 88 + f1) - (8 / 112) * Math.cos(u / 112 + f2)) * 0.5 * k;
            return wp;
          };
        const edge = (x, z) => {
          let e = 1e9;
          for (const q of nb) {
            const t = q[2] - (x * q[0] + z * q[1]);
            if (t < e) e = t;
          }
          return e;
        };
        const far = ss(5500, 12500, dc) * (G.level < 2 ? 1 : 0.85);
        const Mu = Math.ceil(1000 / bw),
          Mv = Math.ceil(1000 / bd);
        const cc = City.cls(X, Z),
          [tc] = field(X, Z);
        /* how much of a town centre it is, 0 to 3; written into the seeds, in whole turns of the angle, for the ground shader and green.js */
        const lvl = tc > 0.5 || funAt(X, Z) > 0.1 ? 3 : tc > 0.25 ? 2 : tc > 0.09 ? 1 : 0;
        const school =
            tc < 0.3 &&
            funAt(X, Z) < 0.02 &&
            r > 0.3 &&
            cc === 1 &&
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].every((k) => City.cls(X + c * k[0] * bw - s * k[1] * bd, Z + s * k[0] * bw + c * k[1] * bd) === 1),
          danchi = !school && r < 0.27 && r > 0.21 && tc < 0.12 && dc > 8200;
        seeds[o + 2] = A + 4 * Math.PI * ((school ? 0 : 1) + lvl * 2);
        if (school && dc < rad) {
          const pt = (u, v) => [X + c * u - s * v, Z + s * u + c * v],
            h = 13 + R() * 3;
          let q = pt(-bw * 0.12, -bd * 0.84);
          City.add(q[0], q[1], bw * 1.25, 11, h, A, r, 3);
          q = pt(-bw * 0.74, -bd * 0.5);
          City.add(q[0], q[1], 11, bd * 0.6, h - 1, A, r, 3);
          q = pt(bw * 0.74, -bd * 0.05 + bd * 0.1);
          City.add(q[0], q[1], 24, 18, 10, A, 0.93, 6);
          for (let i = 0; i < 14; i++) {
            const e = i % 2 ? 1 : -1,
              p = i < 8 ? pt(-bw * 0.9 + i * bw * 0.24, bd * 0.93) : pt(e * bw * 0.95, -bd * 0.2 + (i - 8) * bd * 0.17);
            trees.push(p[0], p[1]);
          }
          n += 3;
          q = pt(0, bd * 0.16);
          Tw.school(q[0], q[1], A, r);
        }
        for (let bv = -Mv; bv < Mv; bv++)
          for (let bu = -Mu; bu < Mu; bu++) {
            const lx = (bu + 0.5) * bw,
              lz = (bv + 0.5) * bd,
              W0 = warp(lx, lz),
              bx = W0[0],
              bz = W0[1],
              e0 = edge(bx, bz);
            if (e0 < -20) continue;
            if (school && bu >= -1 && bu < 1 && bv >= -1 && bv < 1) continue;
            const wx = X + bx,
              wz = Z + bz;
            const k0 = City.cls(wx, wz);
            if (
              ((bu === 2 && bv === Math.floor(r * 3) - 2 && r < 0.8) ||
                hashI(bu + 90, bv + 90, (r * 991) | 0) < 0.035) &&
              k0 === 1 &&
              e0 > 30 &&
              !funAt(wx, wz)
            ) {
              for (let i = 0; i < 9; i++) {
                const u = lx + (R() - 0.5) * bw * 0.8,
                  v = lz + (R() - 0.5) * bd * 0.7,
                  q = warp(u, v);
                plant(X + q[0], Z + q[1]);
              }
              continue;
            }
            const [t, H] = field(wx, wz),
              cen = Math.exp(-(((wx + 900) / 5200) ** 2 + ((wz + 4200) / 5200) ** 2)),
              ind = k0 === 5,
              fun = ind ? 0 : funAt(wx, wz),
              iw = bw - 10,
              id = bd - 10;
            if (danchi && !fun && k0 === 1 && e0 > 34) {
              if (R() < 0.52) {
                const tall = R() < 0.18,
                  w = tall ? 18 + R() * 6 : bw * (0.62 + 0.35 * R()),
                  d0 = tall ? 17 : 10.5 + R() * 2.5,
                  h = tall ? 40 + R() * 30 : [12, 15, 15, 18, 33][(R() * 5) | 0] + R() * 2,
                  a0 = (R() - 0.5) * 0.16 + (R() < 0.12 ? Math.PI / 2 : 0),
                  q = warp(lx + (R() - 0.5) * bw * 0.22, lz + (R() - 0.5) * bd * 0.3),
                  qx = X + q[0],
                  qz = Z + q[1],
                  a = A + q[2] + a0,
                  ca = Math.cos(a),
                  sa = Math.sin(a),
                  l = a0 > 1 ? Math.min(w, bd * 0.8) : w,
                  sd = R();
                if (
                  [
                    [-0.5, 0],
                    [0.5, 0],
                    [0, 0],
                  ].every((k) => City.cls(qx + ca * k[0] * l, qz + sa * k[0] * l) === 1)
                ) {
                  City.add(qx, qz, l, d0, h, a, sd, 1);
                  City.add(qx + ca * l * 0.3, qz + sa * l * 0.3, 6, 6, 3 + R() * 2, a, sd, 7, GY + h);
                  if (R() < 0.4) City.add(qx - ca * l * 0.32, qz - sa * l * 0.32, 3, 3, 3.4, a, sd, 7, GY + h);
                  n += 2;
                }
                for (let i = 0; i < 4; i++) {
                  const q = warp(lx + (R() - 0.5) * bw * 0.9, lz + bd * (R() < 0.5 ? 0.4 : -0.4));
                  trees.push(X + q[0], Z + q[1]);
                }
                continue;
              }
              if (R() < 0.45) {
                for (let i = 0; i < 7; i++) {
                  const q = warp(lx + (R() - 0.5) * bw * 0.85, lz + (R() - 0.5) * bd * 0.8);
                  trees.push(X + q[0], Z + q[1]);
                }
                continue;
              }
            }
            /* whole blocks left open among the towers: a park, a square under trees */ if (
              !ind &&
              k0 === 1 &&
              t > 0.16 &&
              e0 > 18 &&
              !fun
            ) {
              const bk = hashI(Math.floor((lx + 4000) / 118), Math.floor((lz + 4000) / 104), (r * 997) | 0);
              if (bk < 0.13) {
                const m = bk < 0.09 ? 9 : 5;
                for (let i = 0; i < m; i++) {
                  const q = warp(lx + (R() - 0.5) * bw * 0.96, lz + (R() - 0.5) * bd * 0.96);
                  plant(X + q[0], Z + q[1]);
                }
                if (R() < 0.1) {
                  const q = warp(lx, lz);
                  City.add(X + q[0], Z + q[1], 9 + R() * 7, 6 + R() * 4, 3.6 + R() * 1.5, A + q[2], R(), 4);
                  n++;
                }
                continue;
              }
            }
            let nx, nz;
            const big = ind || (!fun && t > 0.24 && R() < 0.68 + t * 0.4);
            /* how high the town reaches here, far from the centres too: broad waves, so that there are hills and valleys in the skyline */
            const upT = 1 - ss(8500, 17500, dc),
              wave = wav(wx, wz);
            if (!big && !ind && !fun && k0 === 1 && e0 > 34 && R() < 0.12 + 0.5 * upT * (0.45 + wave)) {
              const m = estate(X, Z, lx, lz, iw, id, A, warp, edge, upT, wave, t);
              if (m) {
                n += m;
                continue;
              }
            }
            /* a petrol station, a park, a market, real apartment houses ... instead of another row of low houses */
            if (!big && !ind && !fun && k0 === 1 && e0 > 31 && dc < rad) {
              const m = Tw.cell(wx, wz, A + W0[2], iw, id, R, dc, keep);
              if (m) {
                n += m;
                continue;
              }
            }
            const lots = [],
              cuts = (len, m) => {
                const o = [];
                let p = 0;
                while (p < len - 0.5) {
                  let q = m * (0.55 + R() * 1.05);
                  if (len - p - q < m * 0.55) q = len - p;
                  o.push([p - len / 2 + q / 2, q]);
                  p += q;
                }
                return o;
              };
            if (ind) {
              nx = iw > 60 && R() < 0.5 ? 2 : 1;
              for (let a = 0; a < nx; a++) lots.push([-iw / 2 + ((a + 0.5) * iw) / nx, 0, iw / nx, id]);
            } else if (fun) {
              /* house against house, narrow fronts, an alley here and there */
              nx = 1;
              const m = Math.max(2, Math.round(id / 25));
              for (let q = 0; q < m; q++)
                for (const [a, w] of cuts(iw, 21)) if (R() > 0.05) lots.push([a, ((q + 0.5) / m - 0.5) * id, w, id / m]);
            } else if (big) {
              nx = iw > 108 && R() < 0.45 ? 2 : 1;
              if (nx > 1) {
                const q = iw * (0.38 + 0.24 * R());
                lots.push([-iw / 2 + q / 2, 0, q, id], [iw / 2 - (iw - q) / 2, 0, iw - q, id]);
              } else lots.push([0, 0, iw, id]);
            } else {
              nx = 1;
              const v = R();
              if (far < 0.5 && k0 === 1 && v < 0.05) {
                /* somebody's field, a car park or a little shrine under trees */ const g = R();
                if (g < 0.6)
                  for (let i = 0; i < (g < 0.3 ? 8 : 3); i++) {
                    const q = warp(lx + (R() - 0.5) * iw * 0.9, lz + (R() - 0.5) * id * 0.9);
                    trees.push(X + q[0], Z + q[1]);
                  }
                if (g < 0.35) lots.push([0, 0, 16, 14, 't']);
                else if (g > 0.6) lots.push([iw * 0.36, id * 0.28, 9, 7, 's']);
              } else if (v < 0.12 && cen < 0.6) lots.push([0, 0, iw, id, 'l']);
              else {
                const lw = mix(mix(19, 27, upT) + cen * 9 + t * 12, 40, far),
                  m = Math.max(1, Math.round(id / mix(mix(27, 34, upT), 40, far)));
                for (let q = 0; q < m; q++) {
                  const b = ((q + 0.5) / m - 0.5) * id,
                    l = id / m;
                  for (const [a, w] of cuts(iw, lw * (0.8 + 0.45 * R())))
                    if (R() > 0.24 + 0.17 * far) lots.push([a, b, w, l]);
                    else if (k0 === 1 && R() < 0.55)
                      for (let i = 0; i < 2; i++) {
                        const q = warp(lx + a + (R() - 0.5) * w * 0.7, lz + b + (R() - 0.5) * l * 0.7);
                        plant(X + q[0], Z + q[1]);
                      }
                }
              }
            }
            for (const [u0, v0, lw, ld, tag] of lots) {
              const px = lx + u0,
                pz = lz + v0,
                W1 = warp(px, pz),
                qx = W1[0],
                qz = W1[1],
                aw = W1[2],
                A2 = A + aw + (big || ind ? 0 : (R() - 0.5) * 0.11),
                x = X + qx,
                z = Z + qz,
                e = edge(qx, qz),
                hs = Math.max(lw, ld) * 0.5,
                nz = 1;
              if (tag === 't' && e > 26) {
                City.add(x, z, 13, 10, 5.6, A2, pickSd(R, 0.7, 0.82), 0);
                City.add(x + s * 9, z - c * 9, 5, 4, 4, A2, pickSd(R, 0.7, 0.82), 0);
                n += 2;
                continue;
              }
              if (tag === 's' && e > 24) {
                City.add(x, z, 7, 5, 3.4, A2, R(), 7);
                n++;
                continue;
              }
              if (e < 14.6 + hs * 0.75) {
                if (e > 16 && R() < 0.45) {
                  const k = City.cls(x, z);
                  if (k === 1 || k === 2) trees.push(x, z);
                }
                continue;
              }
              const k = City.cls(x, z);
              if (k !== 1 && k !== 5) continue;
              const ex = c * lw * 0.45 - s * ld * 0.45,
                ez = s * lw * 0.45 + c * ld * 0.45,
                fx = c * lw * 0.45 + s * ld * 0.45,
                fz = s * lw * 0.45 - c * ld * 0.45,
                ok = (v) => v === 1 || v === 5;
              if (
                !ok(City.cls(x + ex, z + ez)) ||
                !ok(City.cls(x - ex, z - ez)) ||
                !ok(City.cls(x + fx, z + fz)) ||
                !ok(City.cls(x - fx, z - fz))
              )
                continue;
              let skip = !1;
              for (const q of kept(x, z))
                if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < q[2] * q[2]) {
                  skip = !0;
                  break;
                }
              if (skip) continue;
              const v = R(),
                sd = R();
              let h,
                st,
                w = lw - 1.6 - R() * 1.6,
                dd = ld - 1.6 - R() * 1.6;
              if (ind) {
                if (v < 0.36) {
                  /* a yard full of containers, in rows, up to three high */
                  const m = 3 + ((R() * 5) | 0),
                    ca = Math.cos(A2),
                    sa = Math.sin(A2);
                  for (let i = 0; i < m; i++) {
                    const cw = 12.4 * (1 + ((R() * 3) | 0)),
                      cd = 2.7 * (2 + ((R() * 3) | 0)),
                      u = (R() - 0.5) * Math.max(0, lw - cw - 8),
                      q = ((i + 0.5) / m - 0.5) * Math.max(0, ld - 14);
                    City.add(x + ca * u - sa * q, z + sa * u + ca * q, cw, cd, 2.65 * (1 + ((R() * 3) | 0)), A2, R(), 6);
                    n++;
                  }
                  continue;
                }
                h = 7 + R() * 11;
                st = 6;
                w *= 0.7 + 0.28 * R();
                dd *= 0.75 + 0.23 * R();
              } else {
                const art = e < 62 + hs ? 1 : 0;
                if (big) {
                  /* a forecourt with trees instead of another tower */ if (R() < 0.2) {
                    for (let i = 0; i < 6; i++) {
                      const q = warp(px + (R() - 0.5) * lw * 0.9, pz + (R() - 0.5) * ld * 0.9);
                      plant(X + q[0], Z + q[1]);
                    }
                    continue;
                  }
                  h = R() < 0.4 ? 15 + R() * R() * 42 : H * (0.34 + 0.66 * Math.pow(R(), 1.15)) * (0.55 + 0.45 * t);
                  if (h < 14) h = 14 + R() * 22;
                  st =
                    h > 85
                      ? v < 0.52
                        ? 4
                        : v < 0.72
                          ? 5
                          : v < 0.86
                            ? 3
                            : H < 152 && v < 0.93
                              ? 1
                              : 2
                      : v < 0.35
                        ? 3
                        : v < 0.6
                          ? 2
                          : v < 0.85
                            ? 4
                            : 5;
                  if (H > 130 && H < 152 && h > 60 && v < 0.6) st = 1;
                  w *= 0.56 + 0.2 * R();
                  dd *= 0.6 + 0.2 * R();
                  h *= 1.12;
                  if (h > 75) {
                    const m = clamp(Math.min(w, dd) * 1.6, 34, 78);
                    w = Math.min(w, m);
                    dd = Math.min(dd, m);
                  }
                } else if (fun) {
                  h = 15 + R() * 13 + R() * R() * 30 * (0.4 + fun);
                  st = v < 0.3 ? 1 : v < 0.62 ? 2 : v < 0.86 ? 3 : 4;
                  w = lw - 0.8;
                  dd = ld - 1.4;
                } else if ((art && v < 0.8) || (cen > 0.45 && v < cen * 0.95)) {
                  h = 14 + R() * R() * (24 + cen * 22) + cen * 9;
                  st = v < 0.34 ? 1 : v < 0.6 ? 2 : v < 0.8 ? 3 : 1;
                  w *= 0.9;
                } else if (tag === 'l') {
                  h = R() < 0.35 ? 6 + R() * 5 : 9 + R() * 22;
                  st = h < 11 ? (R() < 0.5 ? 3 : 2) : 1 + ((R() * 2.4) | 0);
                  w *= 0.62 + 0.3 * R();
                  dd *= 0.62 + 0.3 * R();
                } else if (v < 0.16 + cen * 0.2 + 0.72 * upT) {
                  /* narrow town houses of four to ten floors, not cottages */
                  h = 11 + R() * 13 + R() * R() * 26 * (upT * 0.6 + wave);
                  st = [1, 2, 1, 3, 4, 1][(R() * 6) | 0];
                  w *= 0.86 + 0.12 * R();
                  dd *= 0.72 + 0.22 * R();
                } else {
                  h = 6.4 + R() * 5.4;
                  st = 0;
                  w *= 0.7 + 0.27 * R();
                  dd *= 0.66 + 0.3 * R();
                  if (lw > 17 && R() < 0.3) {
                    w = lw - 3;
                    dd = ld * 0.45;
                  }
                }
              }
              if (t > 0.2 && h < 40 && R() < 0.05) continue;
              if (h > 26) {
                const l = shy(x, z) * (0.8 + 0.4 * sd) * (big ? 1.5 : 1);
                if (h > l) h = l;
              }
              if (!ind && !big && dc < 8500 && dc > 900 && lw > 19 && ld > 15 && wz < 1800 && R() < 0.011 && shy(x, z) > 200) {
                h = 85 + R() * 115;
                w = Math.min(lw - 1.5, 34);
                dd = Math.min(ld - 1.5, 30);
                if (R() < 0.35 && Math.min(w, dd) > 18)
                  world(x, z, w, dd, h, A2, R, [2, 4, 11, 15, 6, 16][(R() * 6) | 0]);
                else tower(x, z, w, dd, h, A2, sd, R);
                n += 4;
                continue;
              }
              if (big && !ind && h > 84) {
                if (R() < 0.46) {
                  const ww = Math.min(iw - 1.5, Math.max(30, lw - 1.5)),
                    dd3 = Math.min(id - 1, ld - 1),
                    m9 = Math.min(ww, dd3);
                  const pool =
                    h > 230
                      ? [0, 1, 2, 3, 5, 7, 14, 12, 16, 2, 3]
                      : h > 140
                        ? [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 14, 15, 16]
                        : [4, 6, 8, 9, 10, 11, 13, 15, 8, 2];
                  let kd = pool[(R() * pool.length) | 0];
                  for (let q = 0; q < 6 && recent.includes(kd); q++) kd = pool[(R() * pool.length) | 0];
                  if (kd === 10 && iw < 66) kd = 11;
                  if (m9 > 24) {
                    recent.push(kd);
                    if (recent.length > 5) recent.shift();
                    world(x, z, Math.min(ww, kd === 13 || kd === 10 || kd === 9 ? 80 : 64), dd3, h, A2, R, kd);
                    continue;
                  }
                }
                w = Math.min(lw - 1.5, clamp(h * 0.24, 34, 62));
                dd = Math.min(id - 1, clamp(h * 0.24, 30, 58));
                tower(x, z, w, dd, h, A2, sd, R);
                n += 6;
                continue;
              }
              if (!ind && st > 0 && st < 4 && h > 15 && h < 62 && !big && R() < 0.42) {
                /* top floors step back, as the sunlight rules demand */
                const k = 1 + ((R() * 2.6) | 0),
                  f3 = (st === 1 ? 3 : 3.75) * k,
                  sl = R() < 0.5 ? 1 : -1,
                  dd2 = dd * (0.52 + 0.22 * R()),
                  oz = (dd - dd2) * 0.5 * sl;
                City.add(x, z, w, dd, h - f3, A2, sd, st);
                City.add(x - s * oz, z + c * oz, w * (R() < 0.5 ? 1 : 0.8), dd2, f3, A2, sd, st, GY + h - f3);
                n += 2;
              } else if (st === 0 && far < 0.5) {
                const ca = Math.cos(A2),
                  sa = Math.sin(A2),
                  ou = (lw - w - 1) * (R() - 0.5) * 0.8,
                  ov = (ld - dd - 1) * (R() - 0.5) * 0.8,
                  X2 = x + ca * ou - sa * ov,
                  Z2 = z + sa * ou + ca * ov,
                  g = R();
                City.add(X2, Z2, w, dd, h, A2, sd, 0);
                n++;
                if (dc < 9000) {
                  const q = hashI(x | 0, z | 0, 21),
                    q2 = hashI(x | 0, z | 0, 22);
                  for (let i = 0; i < (q < 0.34 ? 1 : q < 0.52 ? 2 : q < 0.6 ? 3 : 0); i++) {
                    const a = hashI(x | 0, z | 0, 23 + i),
                      b = hashI(x | 0, z | 0, 33 + i),
                      side = a < 0.5 ? -1 : 1,
                      u = b < 0.5 ? side * (w * 0.5 + 1.1) : (a - 0.5) * w,
                      v3 = b < 0.5 ? (q2 - 0.5) * dd : side * (dd * 0.5 + 1.15),
                      gx = X2 + ca * u - sa * v3,
                      gz = Z2 + sa * u + ca * v3;
                    if (City.cls(gx, gz) === 1)
                      City.gard.push([gx, gz, 2.2 + 3.6 * a * b + 1.2 * q2, 0.75 + 1.25 * b, fr1(a * 7.3 + q2)]);
                  }
                }
                if (g < 0.3 && w > 8 && dd > 6) {
                  const w2 = w * (0.38 + 0.2 * R()),
                    d2 = dd * (0.4 + 0.25 * R()),
                    e1 = R() < 0.5 ? -1 : 1,
                    e2 = R() < 0.5 ? -1 : 1,
                    u = e1 * (w * 0.5 - w2 * 0.4),
                    v2 = e2 * (dd * 0.5 + d2 * 0.22);
                  City.add(X2 + ca * u - sa * v2, Z2 + sa * u + ca * v2, w2, d2, h * (0.5 + 0.25 * R()), A2, sd, 0);
                  n++;
                } else if (g < 0.42) {
                  const u = (w * 0.5 + 1.5) * (R() < 0.5 ? -1 : 1);
                  if (lw - w > 4) (City.add(X2 + ca * u, Z2 + sa * u, 2.8, 5, 2.5, A2, R(), 7), n++);
                }
              } else {
                City.add(x, z, w, dd, h, A2, sd, st);
                n++;
              }
              if (h > 16 && h < 52 && !ind && st < 4) {
                let nn = 0;
                for (const q of NEON) nn = Math.max(nn, q.w * (1 - Math.hypot(x - q.x, z - q.y) / (q.z * 1.25)));
                if (R() < nn * 0.55) {
                  const bw2 = Math.min(w * 0.9, 7 + R() * 9),
                    bh = 3.4 + R() * 4;
                  City.add(x - s * (dd * 0.5 - 0.8), z + c * (dd * 0.5 - 0.8), bw2, 0.9, bh, A2, R(), 9, GY + h + 0.8);
                  n++;
                }
              }
              if (h > 62 && !ind && R() < 0.5 && lw > 34) {
                City.add(
                  x,
                  z,
                  Math.min(lw - 2, w * 1.45),
                  Math.min(ld - 2, dd * 1.35),
                  10 + R() * 14,
                  A2,
                  sd,
                  st === 1 ? 2 : st,
                );
              }
              if (h > 16 && w > 11 && R() < 0.82) {
                const ph = h > 90 ? 5 + R() * 7 : 2.6 + R() * 2.6,
                  pw = w * (0.25 + 0.3 * R()),
                  pd = dd * (0.3 + 0.3 * R()),
                  ox = (w - pw) * (R() - 0.5) * 0.6,
                  oz = (dd - pd) * (R() - 0.5) * 0.6;
                City.add(x + c * ox - s * oz, z + s * ox + c * oz, pw, pd, ph, A2, sd, 7, GY + h);
              }
            }
          }
      }
      if (sj % 4 === 3) {
        say(0.12 + (0.5 * sj) / SN);
        await breathe();
      }
    }
    City.count = n;
    /* park trees */
    const stp = G.level < 1 ? 26 : 15;
    for (let z = HX; z < HX + HS; z += stp)
      for (let x = HX; x < HX + HS; x += stp) {
        if (City.cls(x, z) !== 2) continue;
        const a = x + (R() - 0.5) * stp,
          b = z + (R() - 0.5) * stp;
        if (City.cls(a, b) !== 2 || Vs.clear(a, b) || Kn.near(a, b)) continue;
        const f = hashI((x / 70) | 0, (z / 70) | 0, 9);
        if (R() < (f < 0.25 ? 0.12 : 0.9)) trees.push(a, b);
      }
    say(0.66);
    await breathe();
    City.seedTex.needsUpdate = !0;
    /* rows along the avenues, gardens, squares */
    City.gn = [];
    await Gn.make(
      bins,
      (x, z, h, r, sd) => (City.gn[(((z - HX) / CH) | 0) * CN + (((x - HX) / CH) | 0)] ??= []).push(x, z, h, r, sd),
      breathe,
      (k, a) => {
        const t = (City.gn[k] ??= []);
        for (const v of a) t.push(v);
      },
    );
    G.town = 0;
    if (tk)
      Gn.ready = Gn.ready.then(() => {
        const l = (b) => {
          const q = Gn.list(b, CN);
          return { v: q.houses, at: q.at };
        };
        void Kp.put('town', tk, { seeds: seeds.slice(), bins: l(bins), gn: l(City.gn), gard: Float64Array.from(City.gard.flat()), wl: City.wl, trees: Float64Array.from(trees), n, nb: Gn.nb, gt: Gn.n });
      });
    return trees;
  };
  /* ================= meshes ================= */
  const boxG = () => {
    const p = [],
      n = [],
      k = [],
      I = [];
    const q = (v, m, t, rd) => {
      const o = p.length / 3;
      v.forEach((x, i) => {
        p.push(...x);
        n.push(...m);
        k.push(rd ? rd[i] : 0, t);
      });
      I.push(o, o + 1, o + 2);
      if (v.length > 3) I.push(o, o + 2, o + 3);
    };
    const h = 0.5;
    q(
      [
        [h, 0, h],
        [h, 0, -h],
        [h, 1, -h],
        [h, 1, h],
      ],
      [1, 0, 0],
      0,
    );
    q(
      [
        [-h, 0, -h],
        [-h, 0, h],
        [-h, 1, h],
        [-h, 1, -h],
      ],
      [-1, 0, 0],
      0,
    );
    q(
      [
        [-h, 0, h],
        [h, 0, h],
        [h, 1, h],
        [-h, 1, h],
      ],
      [0, 0, 1],
      0,
    );
    q(
      [
        [h, 0, -h],
        [-h, 0, -h],
        [-h, 1, -h],
        [h, 1, -h],
      ],
      [0, 0, -1],
      0,
    );
    q(
      [
        [-h, 1, h],
        [h, 1, h],
        [h, 1, 0],
        [-h, 1, 0],
      ],
      [0, 1, 1],
      1,
      [0, 0, 1, 1],
    );
    q(
      [
        [h, 1, -h],
        [-h, 1, -h],
        [-h, 1, 0],
        [h, 1, 0],
      ],
      [0, 1, -1],
      1,
      [0, 0, 1, 1],
    );
    q(
      [
        [h, 1, h],
        [h, 1, -h],
        [h, 1, 0],
      ],
      [1, 0, 0],
      2,
      [0, 0, 1],
    );
    q(
      [
        [-h, 1, -h],
        [-h, 1, h],
        [-h, 1, 0],
      ],
      [-1, 0, 0],
      2,
      [0, 0, 1],
    );
    q(
      [
        [-h, -1, h],
        [h, -1, h],
        [h, -1, -h],
        [-h, -1, -h],
      ],
      [0, 1, 0],
      3,
    );
    return {
      p: new THREE.Float32BufferAttribute(p, 3),
      n: new THREE.Float32BufferAttribute(n, 3),
      k: new THREE.Float32BufferAttribute(k, 2),
      i: new THREE.Uint16BufferAttribute(I, 1),
    };
  };
  const inst = (base, a, offsets) => {
    const n = offsets ? offsets.length : a.length / 9,
      A = new Float32Array(n * 4),
      B = new Float32Array(n * 4),
      Y = new Float32Array(n),
      top = new Float64Array(n),
      id = new Array(n);
    for (let i = 0; i < n; i++) {
      const o = offsets ? offsets[i] : i * 9;
      top[i] = a[o + 4] + a[o + 8];
      id[i] = i;
    }
    id.sort((p, q) => top[q] - top[p]);
    let mx = 0;
    for (let i = 0; i < n; i++) {
      const k = id[i],
        o = offsets ? offsets[k] : k * 9,
        y = i * 4;
      A[y] = a[o];
      A[y + 1] = a[o + 1];
      A[y + 2] = a[o + 2];
      A[y + 3] = a[o + 3];
      B[y] = a[o + 4];
      B[y + 1] = a[o + 5];
      B[y + 2] = a[o + 6];
      B[y + 3] = a[o + 7];
      Y[i] = a[o + 8];
      mx = Math.max(mx, top[k]);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', base.p);
    g.setAttribute('normal', base.n);
    g.setAttribute('aK', base.k);
    g.setIndex(base.i);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4));
    g.setAttribute('iY', new THREE.InstancedBufferAttribute(Y, 1));
    g.instanceCount = n;
    return { g, A, B, Y, n, mx };
  };
  City.build = (trees) => {
    const base = boxG(),
      mats = [
        G.mat(bvs, bfs, { u: { uNeon: { value: NEON } }, d: { HOUSE: 1, NKV: 1 } }),
        G.mat(bvs, bfs, { u: { uNeon: { value: NEON } }, d: { NKV: 1, ...(G.level ? { TRACE: G.level > 1 ? 15 : 10 } : {}) } }),
      ],
      hm = G.mat(
        bvs,
        'varying vec3 vP,vN;varying vec4 vL;varying vec2 vR;flat varying vec3 vS;flat varying float vF;void main(){gl_FragColor=vec4(vP.y,0.,0.,1.);}',
        { d: { HP: 1 }, side: THREE.DoubleSide },
      );
    const zm = G.mat(bvs, 'void main(){gl_FragColor=vec4(0.);}', { po: 1.5 });
    zm.colorWrite = !1;
    zm.name = 'z';
    const hs = (City.hScene = new THREE.Scene());
    City.grid = [];
    bins.forEach((a, k) => {
      const cx = HX + ((k % CN) + 0.5) * CH,
        cz = HX + (((k / CN) | 0) + 0.5) * CH,
        sp = [[], []];
      // Keep only source offsets for each type; inst writes the same sorted buffers.
      for (let i = 0; i < a.length; i += 9)
        sp[a[i + 7] < 0.5 ? 0 : 1].push(i);
      City.grid[k] = [];
      sp.forEach((b, t) => {
        if (!b.length) return;
        const r = inst(base, a, b);
        r.g.boundingSphere = new THREE.Sphere(V3(cx, r.mx / 2, cz), Math.hypot(CH * 0.75, r.mx / 2) + 40);
        City.chunks.push({ t, n: r.n, cx, cz, r, s: r.g.boundingSphere, d: 0 });
        City.grid[k].push(r);
        const q = new THREE.Mesh(r.g, hm);
        q.frustumCulled = !1;
        hs.add(q);
      });
    });
    /* what stands in sight is put together, nearest first, into one long list: the whole town is drawn in three calls instead of a thousand */
    /* a list that is made anew in every sharp turn. Seven megabytes in one go held the picture up for 7 to 12 ms, six times a second (measured on the 4080). So there are two of each on
       the card: one is drawn while the other is filled, a megabyte per picture, and only when it is full they change places. at: where the new one is put together */
    const pair = (n, at, mk) => {
      const P = { n, at, on: 0, b: null, gs: [mk(), mk()] };
      P.open = () => {
        const gl = Fx.R.getContext();
        P.gl = gl;
        P.b = [0, 1].map((i) => {
          const o = {};
          for (const k in at) {
            const b = gl.createBuffer(),
              z = at[k].length / n,
              a = new THREE.GLBufferAttribute(b, gl.FLOAT, z, 4, n);
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.bufferData(gl.ARRAY_BUFFER, at[k].byteLength, gl.DYNAMIC_DRAW);
            a.isInstancedBufferAttribute = !0;
            a.meshPerAttribute = 1;
            a.normalized = !1;
            for (const g of P.gs[i]) g.setAttribute(k, a);
            o[k] = b;
          }
          return o;
        });
      };
      /* a stretch of the lists (a to e, in pieces) to list i */
      P.put = (i, a, e) => {
        const gl = P.gl;
        for (const k in at) {
          const z = at[k].length / n;
          gl.bindBuffer(gl.ARRAY_BUFFER, P.b[i][k]);
          gl.bufferSubData(gl.ARRAY_BUFFER, a * z * 4, at[k], a * z, (e - a) * z);
        }
      };
      return P;
    };
    [0, 1].forEach((t) => {
      const L = City.chunks.filter((c) => c.t === t),
        n = L.reduce((a, c) => a + c.n, 0),
        geo = () => {
          const g = new THREE.InstancedBufferGeometry();
          g.setAttribute('position', base.p);
          g.setAttribute('normal', base.n);
          g.setAttribute('aK', base.k);
          g.setIndex(base.i);
          g.instanceCount = 0;
          return g;
        },
        P = pair(n, { iA: new Float32Array(n * 4), iB: new Float32Array(n * 4), iY: new Float32Array(n) }, () => (t ? [geo(), geo()] : [geo()])),
        mk = (g, mat, ro) => {
          const m = new THREE.Mesh(g, mat);
          m.frustumCulled = !1;
          m.matrixAutoUpdate = !1;
          m.renderOrder = ro;
          City.group.add(m);
          return m;
        };
      for (const c of L) (c.r.o = [-1, -1]), (c.r.k = [0, 0]), (c.r.ft = t);
      City.flow.push({ L, V: [], W: [], P, m: mk(P.gs[0][0], mats[t], -2e5 + t), mz: t ? mk(P.gs[0][1], zm, -4e5) : null, g: P.gs[0][0], z: t ? P.gs[0][1] : null });
    });
    City.finish = () => {
      const r = inst(base, City.prox.flat()),
        q = new THREE.Mesh(r.g, hm);
      q.frustumCulled = !1;
      hs.add(q);
      City.px = r;
      City.fresh();
      City.bins();
    };
    /* trees by chunk */
    const tb = [];
    const R = RNG(5);
    for (let i = 0; i < trees.length; i += 2) {
      const x = trees[i],
        z = trees[i + 1],
        a = ((x - HX) / CH) | 0,
        b = ((z - HX) / CH) | 0,
        bare = City.bare?.(x, z, 4);
      const park = City.cls(x, z) === 2,
        /* cherry trees: rows along the water, groves in the parks */ wet =
          park &&
          (City.cls(x + 34, z) === 0 ||
            City.cls(x - 34, z) === 0 ||
            City.cls(x, z + 34) === 0 ||
            City.cls(x, z - 34) === 0),
        gr = hashI(Math.floor(x / 95), Math.floor(z / 95), 61),
        sa = R() < (wet || Vs.clear(x, z, 70) ? 0.8 : park ? (gr < 0.3 ? 0.85 : 0.06) : 0.07);
      (bare ? [] : (tb[b * CN + a] ??= [])).push(
        x,
        z,
        sa ? 6 + R() * 3.5 : park ? 8 + R() * 9 : 5 + R() * 4,
        sa ? 3.6 + R() * 2.4 : park ? 4.2 + R() * 4.2 : 2.3 + R() * 2,
        (sa ? 2 : 0) + R(),
      );
    }
    const crown = (k) => {
      const g = new THREE.IcosahedronGeometry(1, k),
        P = [...g.attributes.position.array],
        N = [...g.attributes.normal.array],
        m = 5;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * TAU,
          b = ((i + 1) / m) * TAU,
          q = [
            [a, 0],
            [b, 0],
            [b, 1],
            [a, 0],
            [b, 1],
            [a, 1],
          ];
        for (const [t, y] of q) {
          P.push(Math.cos(t) * (1.1 - 0.35 * y), 5 + y, -Math.sin(t) * (1.1 - 0.35 * y));
          N.push(Math.cos(t), 0, -Math.sin(t));
        }
      }
      return [new THREE.Float32BufferAttribute(P, 3), new THREE.Float32BufferAttribute(N, 3)];
    };
    const cr = [crown(G.level > 1 ? 3 : 2), crown(1)],
      tm = G.mat(tvs, tfs),
      tq = G.mat(tsv, tsf, { tr: !0, dw: !1, po: -9, side: THREE.DoubleSide, u: { uSunV: G.u.uSun } });
    City.trees = [];
    let nt = 0;
    Vs.grove(City.gard);
    Vs.gardens(City.gard);
    for (const [x, z, h, r, sd] of City.gard) {
      const a = ((x - HX) / CH) | 0,
        b = ((z - HX) / CH) | 0;
      (tb[b * CN + a] ??= []).push(x, z, h, r, sd);
    }
    City.gard.length = 0;
    City.gn?.forEach((a, k) => {
      const t = (tb[k] ??= []);
      for (const v of a) t.push(v);
    });
    City.gn = null;
    const fm = Gn.far(),
      fq0 = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3);
    City.farTrees = fm.uniforms;
    tb.forEach((a, k) => {
      const n = a.length / 5;
      /* in no order, so that any share of them is spread over the whole chunk */
      for (let i = n - 1; i > 0; i--) {
        const j = (R() * (i + 1)) | 0;
        if (i === j) continue;
        for (let q = 0; q < 5; q++) {
          const t = a[i * 5 + q];
          a[i * 5 + q] = a[j * 5 + q];
          a[j * 5 + q] = t;
        }
      }
      const A = new Float32Array(n * 4),
        S = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const j = i * 5,
          k = i * 4;
        A[k] = a[j];
        A[k + 1] = a[j + 1];
        A[k + 2] = a[j + 2];
        A[k + 3] = a[j + 3];
        S[i] = a[j + 4];
      }
      nt += n;
      const iA = new THREE.InstancedBufferAttribute(A, 4),
        iS = new THREE.InstancedBufferAttribute(S, 1);
      const mk = (c) => {
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', c[0]);
        g.setAttribute('normal', c[1]);
        g.setAttribute('iA', iA);
        g.setAttribute('iS', iS);
        g.instanceCount = n;
        return g;
      };
      const g = mk(cr[0]),
        g1 = mk(cr[1]);
      const cx = HX + ((k % CN) + 0.5) * CH,
        cz = HX + (((k / CN) | 0) + 0.5) * CH;
      /* on the island they climb several hundred metres */
      const up = [Vs.I, Vs.J].some((q) => Math.max(Math.abs(cx - q.x), Math.abs(cz - q.z)) < q.R + CH) ? 300 : 0;
      g.boundingSphere = g1.boundingSphere = new THREE.Sphere(V3(cx, 10 + up, cz), CH * 0.78 + up);
      const m = new THREE.Mesh(g, tm);
      City.group.add(m);
      const q = quadG();
      q.setAttribute('iA', iA);
      q.setAttribute('iS', iS);
      q.instanceCount = n;
      q.boundingSphere = g.boundingSphere;
      const sh = new THREE.Mesh(q, tq);
      sh.renderOrder = 5;
      City.group.add(sh);
      City.trees.push({ m, g, g1, sh, cx, cz, n, s: g.boundingSphere, d: 0, iA, iS });
    });
    {
      /* the far ones of the whole town in one call */
      const P = pair(Math.max(1, nt), { iA: new Float32Array(Math.max(1, nt) * 4), iS: new Float32Array(Math.max(1, nt)) }, () => {
        const fg = new THREE.InstancedBufferGeometry();
        fg.setAttribute('position', fq0);
        fg.setIndex([0, 1, 2, 0, 2, 3]);
        fg.instanceCount = 0;
        return [fg];
      });
      const f = new THREE.Mesh(P.gs[0][0], fm);
      f.frustumCulled = !1;
      f.matrixAutoUpdate = !1;
      City.group.add(f);
      City.wood = { g: P.gs[0][0], P, m: f, V: [], W: [] };
    }
    City.ntrees = nt;
    bins.length = 0;
  };
  /* things that never move: a ball round each, so that what is out of sight is not sent to the card at all */
  City.still = () => {
    const s = new THREE.Sphere(),
      m = new THREE.Matrix4(),
      point = V3();
    let n = 0;
    for (const o of City.group.children) {
      const g = o.geometry;
      /* pools of street things: an empty one is not sent at all */
      if (o.isInstancedMesh && !o.frustumCulled && o.instanceMatrix.usage === THREE.DynamicDrawUsage) {
        City.pools.push(o);
        continue;
      }
      /* roads and lines lie where their corners are */
      const rib = !o.isInstancedMesh && g?.attributes.aR && g.attributes.aS;
      if (!o.isMesh || o.frustumCulled || (o.material.vertexShader !== City.svsV && !rib) || g.isInstancedBufferGeometry || !g.attributes.position?.array?.length) continue;
      g.computeBoundingSphere();
      if (!(g.boundingSphere.radius > 0)) continue;
      if (o.isInstancedMesh) {
        const B = new THREE.Box3();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          s.copy(g.boundingSphere).applyMatrix4(m);
          if (!isFinite(s.radius) || s.radius < 1e-6) continue;
          B.expandByPoint(point.set(s.center.x - s.radius, s.center.y - s.radius, s.center.z - s.radius));
          B.expandByPoint(point.set(s.center.x + s.radius, s.center.y + s.radius, s.center.z + s.radius));
        }
        if (B.isEmpty()) continue;
        o.boundingSphere = B.getBoundingSphere(new THREE.Sphere());
        o.boundingSphere.radius += 40;
      } else g.boundingSphere.radius += 40;
      o.frustumCulled = !0;
      n++;
    }
    bond();
    return (City.stillN = n);
  };
  /* all roads on stilts are one piece for the card, and all rails: a hundred orders in every picture became two. Each still has its own mesh, which is what breaks (struct.js
     empties a stretch of its index): from that moment it is drawn by itself again, and its place in the great one is empty */
  const BND = [];
  const bond = () => {
    if (BND.length) return;
    const Q = new Map();
    for (const o of City.group.children) {
      const g = o.geometry;
      if (o.isInstancedMesh || !g?.attributes.aR || !g.attributes.aS || !g.index || !o.visible || o.castShadow) continue;
      Q.has(o.material) ? Q.get(o.material).push(o) : Q.set(o.material, [o]);
    }
    for (const [mt, L] of Q) {
      if (L.length < 4) continue;
      const q = new THREE.BufferGeometry(),
        n = L.reduce((a, o) => a + o.geometry.attributes.position.count, 0),
        I = new THREE.BufferAttribute(new Uint32Array(L.reduce((a, o) => a + o.geometry.index.count, 0)), 1),
        B = { I, L: [] };
      for (const [k, z] of [['position', 3], ['normal', 3], ['aR', 4], ['aS', 1], ['uv', 2]]) {
        const d = new Float32Array(n * z);
        let w = 0;
        for (const o of L) d.set(o.geometry.attributes[k].array, w), (w += o.geometry.attributes[k].array.length);
        q.setAttribute(k, new THREE.BufferAttribute(d, z));
      }
      let v = 0,
        w = 0;
      for (const o of L) {
        const x = o.geometry.index;
        for (let j = 0; j < x.count; j++) I.array[w + j] = x.array[j] + v;
        B.L.push({ o, x, v: x.version, a: w, n: x.count, out: 0 });
        o.layers.mask = 0;
        w += x.count;
        v += o.geometry.attributes.position.count;
      }
      q.setIndex(I);
      const m = new THREE.Mesh(q, mt);
      m.frustumCulled = m.matrixAutoUpdate = !1;
      m.renderOrder = L[0].renderOrder;
      City.group.add(m);
      BND.push(B);
    }
  };
  const unbond = () => {
    for (const B of BND)
      for (const e of B.L) {
        if (e.out || (e.x.version === e.v && e.o.visible && e.o.parent)) continue;
        e.out = 1;
        e.o.layers.mask = 1;
        B.I.array.fill(0, e.a, e.a + e.n);
        B.I.addUpdateRange(e.a, e.n);
        B.I.needsUpdate = !0;
      }
  };
  /* house k of chunk r has gone (or come back): the same place in the long list */
  City.mark = (r, k) => {
    r.g.attributes.iA.needsUpdate = !0;
    if (!r.o) return;
    const P = City.flow[r.ft].P;
    if (!P.b) return;
    /* in the list that is drawn, and in the one that is being filled as far as it has got (what comes later is copied from here anyway) */
    for (let i = 0; i < 2; i++) {
      const o = r.o[i];
      if (o < 0 || k >= r.k[i] || (i !== P.on && o + k >= P.w)) continue;
      const gl = P.gl;
      if (i !== P.on) for (let q = 0; q < 4; q++) P.at.iA[(o + k) * 4 + q] = r.A[k * 4 + q];
      gl.bindBuffer(gl.ARRAY_BUFFER, P.b[i].iA);
      gl.bufferSubData(gl.ARRAY_BUFFER, (o + k) * 16, r.A, k * 4, 4);
    }
  };
  const wide = new THREE.PerspectiveCamera(),
    fru = new THREE.Frustum(),
    fM = new THREE.Matrix4(),
    /* what the list was made for: the houses, and the trees. Seven megabytes each, so not both in the same picture if it can be helped */
    SEEN = [0, 1].map(() => ({ p: V3(1e9, 0, 0), q: new THREE.Quaternion(), f: 0, a: 0, l: 0, t: 0.12, g: 70, at: 0 })),
    now = { p: V3(), q: new THREE.Quaternion(), w: 0, v: 0, on: 0 };
  let GOES = 70 /* m the camera may go, */,
    TURNS = 0.12; /* and the angle it may turn, before the list is made anew */
  /* two hundred thousand houses and more trees than that, fourteen megabytes, sorted and sent anew: in a fight, with the camera flying round, that was done in every single picture
     (285 times in 30 s). The faster it turns or flies, the wider the list is made, so that it lasts for about a seventh of a second; when it has come to rest it is made narrow again */
  const axis = V3(),
    dq = new THREE.Quaternion(),
    go = V3();
  const pace = (cam, c) => {
    const dt = clamp(G.rdt || 0.016, 0.004, 0.1);
    if (now.on) {
      const w = (2 * Math.acos(Math.min(1, Math.abs(now.q.dot(c.quaternion))))) / dt,
        v = now.p.distanceTo(cam) / dt,
        jump = w > 40 || v > 4000;
      now.w = Math.max(w > 40 ? 0 : w, now.w * Math.exp(-dt * 4));
      now.v = Math.max(v > 4000 ? 0 : v, now.v * Math.exp(-dt * 4));
      /* which way it is turning and flying: the next list is made for where it will be when that is ready */
      dq.copy(now.q).invert().premultiply(c.quaternion);
      const k = jump ? 0 : ((dq.w < 0 ? -2 : 2) * w) / Math.max(1e-6, 2 * Math.hypot(dq.x, dq.y, dq.z));
      axis.lerp(go.set(dq.x * k, dq.y * k, dq.z * k), jump ? 1 : 0.35);
      now.s ??= V3();
      jump ? now.s.set(0, 0, 0) : now.s.lerp(go.copy(cam).sub(now.p).divideScalar(dt), 0.35);
    }
    now.on = 1;
    now.q.copy(c.quaternion);
    now.p.copy(cam);
    TURNS = clamp(now.w * 0.16, 0.12, 0.46);
    GOES = clamp(now.v * 0.16, 70, 240);
  };
  /* how much of what list n was made for is used up: 1 all of it, 9 it is no good at all */
  const used = (n, cam, c) => {
    const e = SEEN[n];
    if (c.fov > e.f * 1.03 || Math.abs(c.aspect - e.a) > 0.01 || e.l !== G.q.lod) return 9;
    return Math.max(
      e.p.distanceTo(cam) / e.g,
      (2 * Math.acos(Math.min(1, Math.abs(e.q.dot(c.quaternion))))) / e.t,
      /* it has come to rest: a narrow one again, when there is time */
      e.t > TURNS * 1.6 && TURNS < 0.2 && Math.abs(G.t - e.at) > 0.6 + n * 0.1 ? 0.5 : 0,
    );
  };
  /* what is being filled now */
  const JOB = { on: 0, part: 0, F: 0, i: 0, n: 0, all: 0, done: 0, u0: 0 };
  /* what the list that is still drawn was made for: SEEN speaks of the new one from the moment that is begun */
  const OLD = { p: V3(), q: new THREE.Quaternion(), f: 0, a: 0, l: 0, t: 1, g: 1, at: 0 };
  JOB.keep = (n) => {
    const e = SEEN[n];
    OLD.p.copy(e.p);
    OLD.q.copy(e.q);
    for (const k of ['f', 'a', 'l', 't', 'g', 'at']) OLD[k] = e[k];
  };
  JOB.back = (n) => {
    const e = SEEN[n];
    e.p.copy(OLD.p);
    e.q.copy(OLD.q);
    for (const k of ['f', 'a', 'l', 't', 'g', 'at']) e[k] = OLD[k];
  };
  JOB.use = (cam, c) => {
    const n = JOB.part,
      e = SEEN[n];
    SEEN[n] = OLD;
    const u = used(n, cam, c);
    SEEN[n] = e;
    return u;
  };
  City.job = JOB;
  /* which parts of the town go into the list, nearest first */
  const pick = (cam, part, ahead) => {
    const seen = SEEN[part],
      L = G.q.lod,
      p = seen.p.copy(cam.position),
      h0 = (cam.fov * DEG) / 2,
      w0 = Math.atan(Math.tan(h0) * cam.aspect),
      /* not so wide that it would become the whole town */
      T = Math.min(TURNS, Math.max(0.12, 1.37 - Math.max(w0, h0))),
      h = h0 + T + 0.02,
      w = w0 + T + 0.02;
    seen.q.copy(cam.quaternion);
    if (ahead) {
      const a = axis.length(),
        k = Math.min(a * 0.06, T * 0.55);
      if (a > 1e-4) seen.q.premultiply(dq.setFromAxisAngle(go.copy(axis).divideScalar(a), k));
      const v = now.s ? now.s.length() : 0;
      if (v > 1) p.addScaledVector(now.s, Math.min(0.06, (GOES * 0.55) / v));
    }
    seen.f = cam.fov;
    seen.a = cam.aspect;
    seen.l = L;
    seen.t = T;
    seen.g = GOES;
    seen.at = G.t;
    const all = h > 1.4 || w > 1.4;
    if (!all) {
      wide.fov = (h * 2) / DEG;
      wide.aspect = Math.tan(w) / Math.tan(h);
      wide.near = 1;
      wide.far = cam.far;
      wide.updateProjectionMatrix();
      wide.position.copy(p);
      wide.quaternion.copy(seen.q);
      wide.updateMatrixWorld();
      fru.setFromProjectionMatrix(fM.multiplyMatrices(wide.projectionMatrix, wide.matrixWorldInverse));
    }
    const inside = (c) => {
      if (all) return !0;
      const s = c.s.radius;
      c.s.radius = s + GOES;
      const i = fru.intersectsSphere(c.s);
      c.s.radius = s;
      return i;
    };
    JOB.all = JOB.done = 0;
    if (!part) for (const F of City.flow) {
      const W = F.W,
        b = 1 - F.P.on;
      W.length = 0;
      for (const c of F.L) {
        c.r.o[b] = -1;
        c.e = Math.hypot(c.cx - p.x, c.cz - p.z);
        if (inside(c)) W.push(c);
      }
      W.sort((a, b) => a.e - b.e);
      let n = 0;
      F.zn = 0;
      for (const c of W) {
        const k = c.e < L ? c.n : Math.ceil(c.n * mix(1, 0.28, ss(L, L + 7000, c.e)));
        c.r.o[b] = n;
        c.r.k[b] = k;
        n += k;
        if (c.e < 4200) F.zn = n;
      }
      F.P.w = 0;
      F.n = n;
      JOB.all += n * 9;
    }
    else {
      const F = City.wood,
        W = F.W;
      W.length = 0;
      for (const t of City.trees) {
        t.e = Math.hypot(t.cx - p.x, t.cz - p.z, p.y * 0.6) - 500;
        if (t.e < G.q.trees - GOES || t.e > G.q.ftree + GOES) continue;
        if (inside(t)) W.push(t);
      }
      W.sort((a, b) => a.e - b.e);
      let n = 0;
      for (const t of W) n += t.n;
      F.P.w = 0;
      F.n = n;
      JOB.all += n * 5;
    }
    JOB.on = 1;
    JOB.part = part;
    JOB.F = JOB.i = 0;
  };
  /* so many numbers of it to the card (four bytes each) */
  const pour = (room) => {
    const part = JOB.part,
      FS = part ? [City.wood] : City.flow,
      z = part ? 5 : 9;
    for (; JOB.F < FS.length && room > 0; JOB.F++, JOB.i = 0) {
      const F = FS[JOB.F],
        P = F.P,
        W = F.W,
        b = 1 - P.on,
        from = P.w;
      if (!P.b) P.open();
      for (; JOB.i < W.length && room > 0; JOB.i++) {
        const c = W[JOB.i],
          n = P.w;
        if (part) {
          P.at.iA.set(c.iA.array, n * 4);
          P.at.iS.set(c.iS.array, n);
          P.w += c.n;
          room -= c.n * z;
        } else {
          const r = c.r,
            k = r.k[b],
            e = k === c.n;
          P.at.iA.set(e ? r.A : r.A.subarray(0, k * 4), n * 4);
          P.at.iB.set(e ? r.B : r.B.subarray(0, k * 4), n * 4);
          P.at.iY.set(e ? r.Y : r.Y.subarray(0, k), n);
          P.w += k;
          room -= k * z;
        }
      }
      if (P.w > from) P.put(b, from, P.w), (JOB.done += (P.w - from) * z);
      if (JOB.i < W.length) return;
    }
    if (JOB.F < FS.length) return;
    /* full: now it is the one that is drawn */
    JOB.on = 0;
    for (const F of FS) {
      const P = F.P,
        b = (P.on = 1 - P.on),
        g = P.gs[b];
      [F.V, F.W] = [F.W, F.V];
      F.g = F.m.geometry = g[0];
      F.g.instanceCount = F.n;
      if (F.mz) (F.z = F.mz.geometry = g[1]), (F.z.instanceCount = F.zn);
    }
  };
  const gather = (cam, part) => {
    pick(cam, part);
    pour(1e12);
  };
  /* only what stands in the ball p, R is drawn, till City.open: the lists are sorted from near to far, so they are simply cut off after the last part that reaches into it */
  const CUT = [];
  City.shut = (p, R) => {
    const cut = (g, n) => {
      if (n >= g.instanceCount) return;
      CUT.push(g, g.instanceCount);
      g.instanceCount = n;
    };
    for (const F of City.flow) {
      let e = 0;
      for (const c of F.V) if (Math.hypot(c.cx - p.x, c.cz - p.z) - c.s.radius < R) e = Math.max(e, c.r.o[F.P.on] + c.r.k[F.P.on]);
      cut(F.g, e);
      if (F.z) cut(F.z, e);
    }
    let n = 0,
      e = 0;
    for (const t of City.wood.V) {
      n += t.n;
      if (Math.hypot(t.cx - p.x, t.cz - p.z) - t.s.radius < R) e = n;
    }
    cut(City.wood.g, e);
  };
  City.open = () => {
    for (let i = 0; i < CUT.length; i += 2) CUT[i].instanceCount = CUT[i + 1];
    CUT.length = 0;
  };
  City.pools = [];
  const wood0 = V3(1e9, 0, 0);
  let woodN = -1,
    woodI = 0;
  City.lod = (cam, c) => {
    unbond();
    for (const o of City.pools) o.visible = o.count > 0;
    City.farTrees.uNr0.value = G.q.trees;
    City.farTrees.uFr0.value = G.q.ftree + 900;
    pace(cam, c);
    {
      const a = used(0, cam, c),
        b = used(1, cam, c),
        /* what is being filled was made for later: is it good for now, or no longer? The other one goes on being drawn, so that is asked of what was before (JOB.p) */
        J = JOB;
      let hot = 0;
      if (J.on) {
        const o = J.part ? b : a;
        /* it has run past even the new one: once more, and at once */
        if (o > 1.6) gather(c, J.part);
        else {
          const u = J.use(cam, c);
          if (u >= 1 && !J.part) hot = 1;
          /* the old one is used up: the rest in one go. Otherwise as much as keeps pace, and never less than half a megabyte */
          pour(u >= 1 ? 1e12 : Math.max(131072, J.all * clamp((u - J.u0) / Math.max(0.08, 0.85 - J.u0), 0, 1) - J.done));
        }
      }
      if (!J.on) {
        const h = used(0, cam, c),
          w = used(1, cam, c),
          k = h >= w ? 0 : 1,
          u = Math.max(h, w);
        /* both used up: the houses now, the woods in the next picture. For one picture nobody misses a far wood, but seventeen megabytes at once one feels */
        if (h >= 1) gather(c, 0);
        else if (hot);
        else if (u >= 1) gather(c, k);
        else if (u > 0.4) {
          J.keep(k);
          J.u0 = u;
          pick(c, k, 1);
          pour(Math.max(131072, 0));
        }
      } else if ((J.part ? used(0, cam, c) : used(1, cam, c)) >= 1) {
        if (J.part) {
          /* the houses are used up while the woods are being filled: the houses at once, the woods keep their old list and begin again */
          J.back(1);
          J.on = 0;
          gather(c, 0);
        }
      }
    }
    /* A tree well beyond every threshold is already at the saturated LOD.
       Its exact distance cannot affect any property set below. */
    const saturated = Math.max(G.q.trees, 1100) + 500 + 1e-7,
      dy = cam.y * 0.6,
      finiteCam = Number.isFinite(cam.x) && Number.isFinite(cam.y) && Number.isFinite(cam.z);
    /* a quarter of the woods in each picture: a few metres on the way to a border four kilometres off. All of them after a jump, and until the first round is done */
    const TR = City.trees,
      leap = wood0.distanceToSquared(cam) > 14400 || woodN !== TR.length;
    if (leap || (woodI & 3) === 3) wood0.copy(cam);
    woodN = TR.length;
    woodI++;
    for (let ti = leap ? 0 : woodI & 3, step = leap ? 1 : 4; ti < TR.length; ti += step) {
      const t = TR[ti];
      const dx = t.cx - cam.x, dz = t.cz - cam.z,
        d = finiteCam && (Math.abs(dx) > saturated || Math.abs(dz) > saturated || Math.abs(dy) > saturated)
          ? saturated
          : Math.hypot(dx, dz, dy) - 500;
      t.m.visible = d < G.q.trees;
      t.sh.visible = d < 1100 && cam.y < 900;
      t.m.geometry = d < 900 ? t.g : t.g1;
      t.m.geometry.instanceCount = Math.ceil(t.n * (1 - 0.6 * ss(G.q.trees * 0.4, G.q.trees, d)));
    }
  };
  /* buildings touching a point: returns [x,z,w,d,h,ang,y0] of the box that contains it */
  const CS = 64,
    NC = HS / 64,
    NONE = [],
    cells = new Array(NC * NC).fill(null);
  let held = 0;
  City.forget = (x, z, rad) => {
    /* only the squares within reach, not all of them */
    const i0 = Math.max(0, Math.floor((x - rad - HX) / CS) - 2),
      i1 = Math.min(NC - 1, Math.ceil((x + rad - HX) / CS) + 2),
      j0 = Math.max(0, Math.floor((z - rad - HX) / CS) - 2),
      j1 = Math.min(NC - 1, Math.ceil((z + rad - HX) / CS) + 2);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) cells[j * NC + i] = null;
  };
  /* every house of the city by the square of 64 m its middle stands in (the middles never move; widths change when pieces take over, so they are read afresh).
     One list for all, made once: so asking what stands near a place costs the same everywhere, also the first time */
  let BR = null,
    BO,
    BK,
    BS;
  const allBins = () => {
    const G0 = City.grid,
      cell = (r, k) => {
        const i = Math.floor((r.A[k * 4] - HX) / CS),
          j = Math.floor((r.A[k * 4 + 1] - HX) / CS);
        return i < 0 || j < 0 || i >= NC || j >= NC ? -1 : j * NC + i;
      };
    BR = [];
    for (let k = 0; k < CN * CN; k++) if (G0[k]) for (const r of G0[k]) BR.push(r);
    BS = new Uint32Array(NC * NC + 1);
    for (const r of BR) for (let k = 0; k < r.n; k++) {
      const c = cell(r, k);
      if (c >= 0) BS[c + 1]++;
    }
    for (let c = 0; c < NC * NC; c++) BS[c + 1] += BS[c];
    const at = BS.slice(0, NC * NC);
    BO = new Uint16Array(BS[NC * NC]);
    BK = new Uint32Array(BS[NC * NC]);
    BR.forEach((r, q) => {
      for (let k = 0; k < r.n; k++) {
        const c = cell(r, k);
        if (c < 0) continue;
        BO[at[c]] = q;
        BK[at[c]++] = k;
      }
    });
  };
  City.bins = allBins;
  /* the same for the plain boxes of City.px: their middles never move either. -1: those outside the squares */
  let PF = null;
  const PB = new Map();
  const pxBins = () => {
    PF = City.px;
    PB.clear();
    for (let k = 0; k < PF.n; k++) {
      const i = Math.floor((PF.A[k * 4] - HX) / CS),
        j = Math.floor((PF.A[k * 4 + 1] - HX) / CS),
        c = i < 0 || j < 0 || i >= NC || j >= NC ? -1 : j * NC + i;
      const e = PB.get(c);
      e ? e.push(k) : PB.set(c, [k]);
    }
  };
  const near0 = (i, j) => {
    if (!BR) allBins();
    const l = [],
      X = HX + (i + 0.5) * CS,
      Z = HX + (j + 0.5) * CS,
      take = (r, k) => {
        const A = r.A,
          B = r.B,
          o = k * 4,
          dx = A[o] - X,
          dz = A[o + 1] - Z,
          w = A[o + 2],
          d = A[o + 3];
        if (!(w > 0.1) || !(Math.abs(dx) < CS / 2 + 70) || !(Math.abs(dz) < CS / 2 + 70)) return;
        const q = Math.hypot(w, d) / 2;
        if (!(Math.hypot(dx, dz) < CS * 0.71 + q)) return;
        const y = r.Y[k];
        l.push([
          A[o],
          A[o + 1],
          w,
          d,
          City.sunk ? City.sunk(A[o], A[o + 1], B[o + 2], B[o] + y) : B[o] + y,
          B[o + 1],
          y > GY + 0.5 ? (City.sunk ? City.sunk(A[o], A[o + 1], B[o + 2], y) : y) - 0.5 : -9,
          r,
          k,
          Math.cos(B[o + 1]),
          Math.sin(B[o + 1]),
          q,
          r === City.px && B[o + 3] > 8.2,
        ]);
      };
    const c = [];
    for (let b = Math.max(0, j - 2); b <= Math.min(NC - 1, j + 2); b++)
      for (let a = Math.max(0, i - 2); a <= Math.min(NC - 1, i + 2); a++)
        for (let q = BS[b * NC + a]; q < BS[b * NC + a + 1]; q++) {
          /* most of the squares around are too far away: out before they are put in order */
          const A = BR[BO[q]].A,
            o = BK[q] * 4,
            dx = A[o] - X,
            dz = A[o + 1] - Z;
          if (dx < CS / 2 + 70 && dx > -CS / 2 - 70 && dz < CS / 2 + 70 && dz > -CS / 2 - 70) {
            const r = CS * 0.71 + (Math.abs(A[o + 2]) + Math.abs(A[o + 3])) / 2;
            if (dx * dx + dz * dz < r * r + 1) c.push(BO[q] * 65536 + BK[q]);
          }
        }
    /* the first house that fits is the one that counts: the same order as in the city's own lists */
    if (c.length > 1) c.sort((p, q) => p - q);
    for (const q of c) take(BR[Math.floor(q / 65536)], q % 65536);
    if (City.px) {
      if (PF !== City.px) pxBins();
      c.length = 0;
      for (let b = Math.max(0, j - 2); b <= Math.min(NC - 1, j + 2); b++)
        for (let a = Math.max(0, i - 2); a <= Math.min(NC - 1, i + 2); a++) {
          const e = PB.get(b * NC + a);
          if (e) for (const k of e) c.push(k);
        }
      for (const k of PB.get(-1) || NONE) c.push(k);
      if (c.length > 1) c.sort((p, q) => p - q);
      for (const k of c) take(City.px, k);
    }
    return l;
  };
  City.near = (x, z) => {
    const i = Math.floor((x - HX) / CS),
      j = Math.floor((z - HX) / CS);
    if (i >= 0 && j >= 0 && i < NC && j < NC) {
      const c = j * NC + i,
        l = cells[c];
      if (l) return l;
      if (++held > 20000) City.fresh();
      return (cells[c] = near0(i, j));
    }
    return NONE;
  };
  /* the squares round the aircraft are looked up a few at a time while it flies, so that the picture of the hit doesn't have to do hundreds of them */
  City.warm = (x, z) => {
    const i0 = Math.floor((x - HX) / CS),
      j0 = Math.floor((z - HX) / CS);
    let n = 0;
    for (let r = 0; r < 9 && n < 10; r++)
      for (let j = j0 - r; j <= j0 + r && n < 10; j++) {
        if (j < 0 || j >= NC) continue;
        for (let i = i0 - r; i <= i0 + r; i += Math.abs(j - j0) === r ? 1 : 2 * r || 1) {
          if (i < 0 || i >= NC || cells[j * NC + i]) continue;
          held++;
          cells[j * NC + i] = near0(i, j);
          n++;
        }
      }
  };
  City.fresh = () => {
    cells.fill(null);
    held = 0;
  };
  City.hit = (x, y, z) => {
    if (y > 1250) return null;
    for (const b of City.near(x, z)) {
      if (y > b[4] || y < b[6] || b[12]) continue;
      const dx = x - b[0],
        dz = z - b[1],
        q = b[11];
      if (dx > q || dx < -q || dz > q || dz < -q) continue;
      const c = b[9],
        s = b[10],
        u = c * dx + s * dz,
        v = -s * dx + c * dz;
      if (Math.abs(u) < b[2] / 2 && Math.abs(v) < b[3] / 2) return { b, u, v, c, s };
    }
    return null;
  };
  City.top = (x, z) => {
    let h = Math.max(City.ground(x, z), Bd.top(x, z));
    for (const b of City.near(x, z)) {
      if (b[4] <= h || (b[12] && City.sk)) continue;
      const dx = x - b[0],
        dz = z - b[1],
        q = b[11];
      if (dx > q || dx < -q || dz > q || dz < -q) continue;
      const c = b[9],
        s = b[10];
      if (Math.abs(c * dx + s * dz) < b[2] / 2 && Math.abs(-s * dx + c * dz) < b[3] / 2) h = b[4];
    }
    return h;
  };

  /* ================= ribbons: expressways and rail viaducts ================= */
  City.ribbon = (pts, wd, yf, th, kind) => {
    // Every point emits eight vertices. Pack the final attributes directly.
    const n = pts.length,
      P = new Float32Array(n * 24),
      N = new Float32Array(n * 24),
      Rr = new Float32Array(n * 32),
      S = new Float32Array(n * 8),
      I = [];
    let s = 0, o = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)],
        p = pts[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1,
        ux = dx / l,
        uz = dz / l,
        rx = -uz,
        rz = ux;
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const y = yf(p[0], p[1], s, i),
        half = wd.call ? wd(i) : wd;
      const v = (t, yy, nx, ny, nz) => {
        const j = o * 3, k = o * 4;
        P[j] = p[0] + rx * t;
        P[j + 1] = yy;
        P[j + 2] = p[1] + rz * t;
        N[j] = nx;
        N[j + 1] = ny;
        N[j + 2] = nz;
        Rr[k] = t;
        Rr[k + 1] = half;
        Rr[k + 2] = ux;
        Rr[k + 3] = uz;
        S[o++] = s;
      };
      v(-half, y, 0, 1, 0);
      v(half, y, 0, 1, 0);
      v(half, y + 1, rx, 0, rz);
      v(half, y - th, rx, 0, rz);
      v(-half, y + 1, -rx, 0, -rz);
      v(-half, y - th, -rx, 0, -rz);
      v(-half, y - th, 0, -1, 0);
      v(half, y - th, 0, -1, 0);
      if (i) {
        const o = (i - 1) * 8;
        for (const [a, b] of [
          [0, 1],
          [2, 3],
          [5, 4],
          [7, 6],
        ])
          I.push(o + a, o + a + 8, o + b, o + b, o + a + 8, o + b + 8);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('aR', new THREE.BufferAttribute(Rr, 4));
    g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(S.length * 2), 2));
    g.setIndex(I);
    return g;
  };
  let rm;
  City.roadMesh = (g) => {
    rm ??= G.mat(rvs, rfs, { side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, rm);
    m.frustumCulled = !1;
    City.group.add(m);
    return m;
  };
  let lm;
  City.railMesh = (g) => {
    lm ??= G.mat(rvs, lfs, { side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, lm);
    m.frustumCulled = !1;
    City.group.add(m);
    return m;
  };
  City.dens = (p, st) => {
    const r = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.ceil(l / st));
      for (let k = 0; k < n; k++) r.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
    }
    r.push(p.at(-1));
    return r;
  };
  City.shaders = { VCOM, GCAR, gvs, bfs, svs, sfs };
  City.svsV = G.mat(svs, sfs).vertexShader;
  City.NEONu = { value: NEON };
}
