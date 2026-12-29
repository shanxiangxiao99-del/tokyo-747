/* What is behind the windows: every floor of every building is furnished, by ray casting inside the pane. Desks, screens, plants, sofas,
   meeting tables, and test dummies in office clothes who type, talk, phone and walk about. Also how a pane breaks. */
const Rm = {};
Rm.glsl = `
vec3 clo(float h){return h<.16?vec3(.6,.62,.64):h<.32?vec3(.09,.12,.21):h<.46?vec3(.36,.46,.6):h<.56?vec3(.07):h<.68?vec3(.45,.13,.12):h<.8?vec3(.58,.5,.36):h<.9?vec3(.13,.3,.26):vec3(.62,.6,.55);}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
/* p: metres from where it stands; m: 0 sits and types, 1 stands and talks, 2 walks, 3 phones, 4 sits back */
vec4 figure(vec2 p,float m,float s){
 if(abs(p.x)>.5||p.y>1.86||p.y<0.)return vec4(0.);
 float t=uT*(.8+.5*fract(s*7.3))+s*40.;bool sit=m<.5||m>3.5,wk=m>1.5&&m<2.5;float hy=sit?1.2:1.64;vec3 cl=clo(fract(s*3.7)),tr=fract(s*9.1)<.62?vec3(.045,.05,.065):vec3(.2,.17,.13);p.x-=.012*sin(t*.9);
 float al=0.;vec3 c=tr;float sw=wk?.2*sin(t*5.):.025;
 float lg=sit?min(cap(p,vec2(-.1,.5),vec2(-.13,.07),.082),cap(p,vec2(.1,.5),vec2(.13,.07),.082)):min(cap(p,vec2(-.075,.92),vec2(-.09-sw,.07),.078),cap(p,vec2(.075,.92),vec2(.09+sw,.07),.078));if(lg<0.){al=1.;c=p.y<.09?vec3(.02):tr;}
 float y0=sit?.56:1.;if(cap(p,vec2(0.,y0),vec2(0.,hy-.33),.158)<0.){al=1.;c=cl*(.78+.34*smoothstep(.17,-.17,p.x));if(p.y>hy-.52){float o=.06*smoothstep(hy-.5,hy-.2,p.y);if(abs(p.x)<o)c=vec3(.66);if(abs(p.x)<.013)c=clo(fract(s*5.1)).bgr*.8;}}
 vec2 S=vec2(.185,hy-.29),L=vec2(.2,hy-.55),Q=vec2(.21,hy-.78),L2=vec2(-.2,hy-.55),Q2=vec2(-.21,hy-.78);
 if(m<.5){L=vec2(.21,hy-.44);Q=vec2(.12,hy-.42+.018*sin(t*11.));L2=vec2(-.21,hy-.44);Q2=vec2(-.12,hy-.42+.018*sin(t*13.+1.));}
 else if(m<1.5){float g=.5+.5*sin(t*1.7);L=vec2(.26,hy-.46);Q=mix(vec2(.2,hy-.6),vec2(.36,hy-.26),g);L2=vec2(-.24,hy-.5);Q2=vec2(-.08,hy-.52);}
 else if(wk){L.x+=sw*.35;Q.x+=sw*.8;L2.x-=sw*.35;Q2.x-=sw*.8;}
 else if(m<3.5){L=vec2(.3,hy-.36);Q=vec2(.12,hy-.03);}
 float ar=min(min(cap(p,S,L,.052),cap(p,L,Q,.044)),min(cap(p,S*vec2(-1.,1.),L2,.052),cap(p,L2,Q2,.044)));if(ar<0.){al=1.;c=min(length(p-Q),length(p-Q2))<.06?vec3(.74,.48,.13):cl*.8;}
 vec2 h=p-vec2(.02*sin(t*.6),hy);if(length(h*vec2(1.18,.92))<.108||cap(p,vec2(0.,hy-.2),vec2(0.,hy),.045)<0.){al=1.;c=vec3(.76,.5,.14)*(.76+.36*smoothstep(.1,-.1,h.x));vec2 g=h-vec2(0.,.022);if(length(g)<.05)c=g.x*g.y>0.?vec3(.025):vec3(.86,.68,.06);}
 return vec4(c,al);}
/* a leafy plant in a pot, k metres tall */
vec4 plant(vec2 p,float k,float s){if(abs(p.x)>.5*k||p.y>k||p.y<0.)return vec4(0.);if(p.y<.24*k&&abs(p.x)<.13*k+.05*p.y)return vec4(fract(s*5.)<.5?vec3(.62,.6,.56):vec3(.08),1.);vec2 q=(p-vec2(0.,.62*k))/k;float a=atan(q.x,q.y),r=length(q*vec2(1.15,1.));float n=.21+.17*abs(sin(a*5.5+s*9.))*(.7+.3*sin(a*13.+s*5.));if(r<n||abs(p.x)<.012&&p.y<.7*k)return vec4(mix(vec3(.035,.12,.03),vec3(.12,.3,.07),clamp(r*3.+.3*sin(a*11.),0.,1.)),1.);return vec4(0.);}
/* P: metres along the wall and up the storey, d: view direction (along, up, in), z of everything counted from the glass.
   A: light coming in from outside, sn: sun and its direction (along, up, in), lamp: light of the ceiling lamps. ty: 0 office, 1 meeting, 2 lounge, 3 the boss, 4 home, 5 shop */
vec3 room(vec2 P,vec3 d,float fh,float W,float s,float ty,vec3 A,vec3 sn,vec3 L,vec3 lamp){
 float ce=fh-(ty>3.5?.3:.62),Z=ty>4.5?9.:ty>3.5?4.6:6.7;d.z=max(d.z,.03);
 float cw=ty<.5?2.05:ty<1.5?1.02:ty<2.5?2.5:ty<3.5?W:ty<4.5?1.9:1.6;
 float x0=floor(P.x/W)*W;vec3 t3=vec3(((d.x>0.?x0+W:x0)-P.x)/(abs(d.x)<1e-4?1e-4:d.x),((d.y>0.?ce:.0)-P.y)/(abs(d.y)<1e-4?1e-4:d.y),Z/d.z);if(P.y>ce)t3.y=d.y>0.?0.:t3.y;
 float t=min(t3.x,min(t3.y,t3.z));vec3 a,n,em=vec3(0.),h=vec3(P,0.)+d*t;float rs=h1(vec2(floor(P.x/W),s+3.));
 vec3 wood=mix(vec3(.3,.17,.08),vec3(.46,.31,.17),fract(rs*7.)),pale=mix(vec3(.62,.6,.55),vec3(.5,.55,.58),fract(rs*3.));
 if(t==t3.y){n=vec3(0.,-sign(d.y),0.);if(d.y<0.){/* floor */a=ty<.5?mix(vec3(.13,.15,.18),vec3(.2,.2,.19),fract(rs*5.)):ty<1.5?vec3(.16,.15,.16):ty<3.5||rs<.5?wood*(.8+.35*step(.5,fract(h.z/.18*.5))):vec3(.4,.39,.36);if(ty<.5)a*=.92+.14*step(.5,fract(floor(h.x/.6)*.5+floor(h.z/.6)*.5));}
  else{/* ceiling with panels of light */a=vec3(.62);vec2 g=vec2(mod(h.x,ty<.5?2.4:3.),mod(h.z+.4,2.2));float lt=ty>3.5?smoothstep(.3,.24,length(vec2(mod(h.x,cw*2.)-cw,h.z-2.))):step(abs(g.x-1.2),.62)*step(abs(g.y-1.1),.16);if(ty>.5&&ty<3.5)lt=smoothstep(.1,.07,length(vec2(mod(h.x,1.2)-.6,mod(h.z,1.4)-.7)));a*=.9+.1*step(.02,min(mod(h.x,.6),mod(h.z,.6)));em=lamp*lt*3.4;}}
 else if(t==t3.x){n=vec3(-sign(d.x),0.,0.);a=ty>1.5&&ty<3.5?wood:pale;/* pictures on the side wall */if(abs(h.y-1.6)<.42&&abs(mod(h.z,2.6)-1.3)<.55){float e=h1(vec2(floor(h.z/2.6),s+rs*9.));a=mix(vec3(.05),clo(e)*(1.2+.6*sin(h.y*9.+h.z*7.)),step(abs(h.y-1.6),.38)*step(abs(mod(h.z,2.6)-1.3),.51));}}
 else{n=vec3(0.,0.,-1.);float k=floor(h.x/3.2),f=mod(h.x,3.2)-1.6,e=h1(vec2(k,s+5.));a=ty>1.5&&ty<3.5?wood*(.85+.3*step(.03,mod(h.x,.4))):pale;
  if(ty>3.5&&ty<4.5){if(abs(h.y-1.55)<.35&&abs(f)<.5)a=clo(e)*1.3;}
  else if(ty>4.5){/* shelves full of goods */if(h.y<2.2){float sy=floor(h.y/.44);a=mix(vec3(.5),clo(h1(vec2(floor(h.x/.16),sy+s)))*1.4,step(.05,mod(h.y,.44))*step(mod(h.y,.44),.36)*step(.02,mod(h.x,.16)));}}
  else if(ty>.5&&ty<1.5){/* the big screen */vec2 q=vec2(mod(h.x-x0,W)-W*.5,h.y-1.55);if(abs(q.x)<1.25&&abs(q.y)<.72){a=vec3(.02);if(abs(q.x)<1.2&&abs(q.y)<.67){float b=step(q.y+.5,.9*h1(vec2(floor(q.x*5.),s)))*step(.25,fract(q.x*5.))*step(q.x,.3);em=(mix(vec3(.75,.82,.9),vec3(.1,.35,.75),b))*.16*(A+lamp*5.);}}}
  else if(e<.3){/* door */if(abs(f)<.46&&h.y<2.15)a=wood*.6;if(abs(f)<.5&&abs(h.y-2.17)<.03)a=vec3(.2);}
  else if(e<.62){/* shelf */if(abs(f)<1.1&&h.y<2.){float sy=floor(h.y/.4);a=mix(wood*.7,clo(h1(vec2(floor(h.x/.055),sy+s))),step(.045,mod(h.y,.4))*step(mod(h.y,.4),.24+.09*h1(vec2(floor(h.x/.055),sy+s+2.)))*step(.25,h1(vec2(floor(h.x/.5),sy+s+4.))));}}
  else if(e<.8){/* whiteboard */if(abs(f)<.95&&abs(h.y-1.5)<.55){a=vec3(.74);a=mix(a,clo(h1(vec2(floor(h.y*7.),s)))*.7,step(.8,fract(h.y*7.))*step(abs(f+.2),.3+.4*h1(vec2(floor(h.y*7.),e))));}}
  else{if(abs(f)<.7&&abs(h.y-1.55)<.42){float q=length(vec2(f*.8,h.y-1.5));a=mix(clo(fract(e*9.)),clo(fract(e*17.)),step(.24,q))*1.2;if(abs(f)>.66||abs(h.y-1.55)>.39)a=vec3(.05);}}}
 float hz=h.z;
 /* tops of desks and tables, seen from above */
 if(d.y<0.&&ty<4.5){float tp=ty<.5||ty>2.5&&ty<3.5?.74:ty<1.5?.75:.42;float q=(tp-P.y)/d.y;if(q>0.&&q<t){vec3 g=vec3(P,0.)+d*q;bool on=ty<.5?(g.z>1.2&&g.z<1.95||g.z>3.35&&g.z<4.1)&&abs(mod(g.x,cw)-cw*.5)<.84&&h1(vec2(floor(g.x/cw)+(g.z>2.6?40.:0.),s))<.88:ty<1.5?g.z>2.5&&g.z<3.8&&abs(mod(g.x-x0,W)-W*.5)<W*.5-1.1:ty<2.5?g.z>1.6&&g.z<2.3&&abs(mod(g.x,cw)-cw*.5)<.42:ty<3.5?g.z>3.&&g.z<3.95&&abs(mod(g.x-x0,W)-W*.5)<1.2:g.z>1.9&&g.z<2.5&&abs(mod(g.x-x0,W)-W*.5)<.55;if(on){t=q;h=g;hz=g.z;n=vec3(0.,1.,0.);em=vec3(0.);a=ty<.5?(fract(rs*11.)<.5?vec3(.58,.57,.54):wood*1.25):wood*1.15;if(ty<1.5){vec2 c=vec2(mod(g.x,.51),mod(g.z,.42));float e=h1(floor(vec2(g.x/.51,g.z/.42))+s);if(e<.42&&all(lessThan(abs(c-vec2(.25,.2)),e<.2?vec2(.1,.14):vec2(.2,.06))))a=e<.2?vec3(.75):vec3(.03);}}}}
 /* cards at growing depth: whatever is hit first. The people and the plants are only noted down in the branches and drawn in one place at the end (fk, pk >= 0):
    the compiler of the graphics card copies a function into every place that calls it, and with fourteen copies of figure() a program took 70 to 110 seconds. Whoever stands there stands before the rest */
 for(int i=uZ;i<6;i++){float z=i==0?.62:i==1?1.55:i==2?2.2:i==3?3.6:i==4?4.35:5.5;if(ty>3.5&&i>3)break;float q=z/d.z;if(q>t)break;vec2 p=P+d.xy*q;if(p.y<0.||p.y>ce)continue;
  float k=floor(p.x/cw),f=p.x-(k+.5)*cw,e=h1(vec2(k+float(i)*31.,s+1.)),xr=mod(p.x-x0,W);vec4 c=vec4(0.);vec3 e1=vec3(0.);vec2 fp=vec2(0.),pp=vec2(0.);float fk=-1.,fs=0.,pk=-1.,ps0=0.;if(xr<.35||xr>W-.35)continue;
  if(i==0){/* right behind the glass: plants, someone looking out */float k2=floor(p.x/1.7),f2=p.x-(k2+.5)*1.7,e2=h1(vec2(k2,s+9.));if(e2<(ty>1.5?.34:.14)){pp=vec2(f2,p.y);pk=e2<.06?1.7:.75+e2;ps0=e2*31.;}else if(e2>.93&&ty<4.5){fp=vec2(f2,p.y);fk=e2>.97?3.:1.;fs=e2*57.+s;}}
  else if(ty<.5){ /* desks in rows */
   if(i==1||i==3){if(e<.88){if(p.y<.74){if(abs(f)<.84&&(p.y>.70||abs(f)>.76||p.y>.32&&abs(f)<.76)){c=vec4(p.y>.7?wood*1.2:mix(vec3(.55,.55,.53),clo(fract(e*7.))*.8,.3),1.);if(p.y<.7&&abs(f)<.76)c.rgb*=.8;}}
     else{float mx=f+(.42-.84*step(.0,f)),nm=e<.5?1.:step(0.,f);if(abs(mx)<.285&&p.y>.86&&p.y<1.2&&(e<.5||f<0.)){c=vec4(vec3(.018),1.);if(i==3||fract(e*13.)<.4){vec2 g=vec2(mx,p.y-1.03);if(abs(g.x)<.265&&abs(g.y)<.15){e1=mix(vec3(.5,.62,.78),vec3(.85,.88,.9),step(.35,h1(vec2(floor(g.y*24.),floor(g.x*7.)+k))))*(.13*A+lamp*1.3);c.rgb=vec3(0.);}}}else if(abs(mx)<.03&&p.y<.9)c=vec4(vec3(.03),1.);else if(fract(e*29.)<.3){pp=vec2(f-.6,p.y-.74);pk=.42;ps0=e*9.;}else if(p.y<.86&&abs(f+.62)<.13)c=vec4(vec3(.7),1.);}}}
   else if(i==2||i==4){float e3=h1(vec2(k+float(i)*31.-31.,s+1.));if(e3<.88){float ps=fract(e3*41.);if(ps<.62){fp=vec2(f-.12*sin(e3*50.),p.y);fk=ps<.5?0.:3.;fs=e3*61.+s;}if(p.y<1.05&&p.y>.42&&abs(f)<.25&&(p.y>.62||p.y<.5))c=vec4(clo(fract(e3*17.))*.35,1.);}else if(e3>.94){fp=vec2(f,p.y);fk=1.;fs=e3*61.+s;}}
   else{/* the aisle: people on the way */float dr=h1(vec2(floor(p.x/9.),s+13.))<.5?-1.:1.,x=p.x+dr*uT*1.15,kk=floor(x/5.5);float ee=h1(vec2(kk,s+15.));if(ee<.5){fp=vec2((x-(kk+.5)*5.5)*dr,p.y);fk=2.;fs=ee*71.+s;}if(e<.14){pp=vec2(f,p.y);pk=1.7;ps0=e*31.;}}
  }else if(ty<1.5){ /* round a long table */bool in1=abs(xr-W*.5)<W*.5-1.2;
   if(i==3&&in1&&p.y<.75&&(p.y>.69||abs(mod(p.x,2.2)-1.1)<.05))c=vec4(wood,1.);else if((i==2||i==4)&&in1){if(e<.72){fp=vec2(f,p.y);fk=e<.4?4.:0.;fs=e*61.+s;}if(abs(f)<.24&&p.y<1.08&&p.y>.44&&(p.y>.6||p.y<.5))c=vec4(vec3(.03),1.);if(i==4&&c.a<.5&&fract(e*9.)<.5&&abs(f)<.16&&p.y>.76&&p.y<.98)c=vec4(vec3(.3),1.);}
   else if(i==5){float o=xr-W*.5-1.55;fp=vec2(o,p.y);fk=1.;fs=rs*61.+s;}
  }else if(ty<2.5){ /* sofas, low tables, coffee in hand */
   if(i==1||i==3){if(e<.7){float ww=.95;if(abs(f)<ww&&p.y<.82&&p.y>.09&&(p.y<.46||p.y<.82-.1*smoothstep(ww-.25,ww,abs(f))))c=vec4(clo(fract(e*13.))*(p.y<.46?1.:.8)*(.85+.2*step(.03,abs(mod(f,.62)-.31))),1.);if(p.y>.4&&e<.45){fp=vec2(f-.35*sin(e*90.),p.y);fk=4.;fs=e*61.+s;}}}
   else if(i==2){if(e<.5&&abs(f)<.42&&p.y<.42&&(p.y>.37||abs(f)<.04))c=vec4(wood,1.);else if(e>.8){fp=vec2(f,p.y);fk=1.;fs=e*61.+s;}}
   else if(i==4){if(e<.4){fp=vec2(f,p.y);fk=e<.2?1.:3.;fs=e*61.+s;}if(e>.7&&abs(f)<.3&&p.y<1.05&&(p.y>1.01||abs(f)<.03))c=vec4(vec3(.7),1.);}
   else if(e<.45){pp=vec2(f,p.y);pk=1.95;ps0=e*31.;}
  }else if(ty<3.5){ /* one big desk, art, deep chairs */float o=xr-W*.5;
   if(i==1){float o2=abs(o)-1.3;if(abs(o2)<.42&&p.y<.85&&p.y>.08&&(p.y<.44||abs(o2)<.4))c=vec4(vec3(.1,.055,.03)*(p.y<.44?1.2:1.),1.);}
   else if(i==3){if(abs(o)<1.2&&p.y<.74)c=vec4(wood*(p.y>.68?1.2:.75),1.);else if(abs(o-.5)<.3&&p.y>.84&&p.y<1.2)c=vec4(vec3(.02),1.);else if(abs(o+.8)<.13&&p.y>1.02&&p.y<1.2){c=vec4(vec3(.7,.6,.4),1.);e1=lamp*3.+A*.05;}else if(abs(o+.8)<.015&&p.y<1.05)c=vec4(vec3(.5,.4,.2),1.);}
   else if(i==4){fp=vec2(o,p.y);fk=fract(rs*7.)<.5?0.:3.;fs=rs*61.+s;if(abs(o)<.33&&p.y>.45&&p.y<1.35)c=vec4(vec3(.07,.04,.025),1.);}
   else if(i==5&&abs(abs(o)-W*.36)<.5){pp=vec2(abs(o)-W*.36,p.y);pk=1.9;ps0=rs*13.;}
  }else if(ty<4.5){ /* a living room */
   if(i==1){if(e<.3){fp=vec2(f,p.y);fk=e<.12?2.:1.;fs=e*61.+s;}}
   else if(i==2){float o=xr-W*.5;if(abs(o)<1.&&p.y<.8&&p.y>.08&&(p.y<.44||abs(o)<.98))c=vec4(clo(fract(rs*13.))*(p.y<.44?1.:.8),1.);if(p.y>.4&&rs<.6){fp=vec2(o-.4,p.y);fk=4.;fs=rs*61.+s;}}
   else if(i==3){float o=xr-W*.82;if(length(vec2(o,(p.y-1.5)*1.3))<.2){c=vec4(vec3(.8,.7,.5),1.);e1=lamp*7.+A*.06;}else if(abs(o)<.015&&p.y<1.5)c=vec4(vec3(.05),1.);else if(e<.3){pp=vec2(f,p.y);pk=1.3;ps0=e*31.;}}
  }else{ /* a shop: racks, customers, the till */
   if(i==1||i==3){if(e<.62&&abs(f)<.68&&p.y<1.45){float sy=floor(p.y/.36);c=vec4(mix(vec3(.5),clo(h1(vec2(floor(p.x/.12),sy+s+float(i))))*1.5,step(.05,mod(p.y,.36))*step(mod(p.y,.36),.3)*step(.02,mod(p.x,.12))),1.);}else if(e>.8){fp=vec2(f,p.y);fk=1.;fs=e*61.+s;}}
   else if(i==2){if(e<.4){fp=vec2(f,p.y);fk=e<.25?1.:3.;fs=e*61.+s;}}else if(i==4){float x=p.x+uT*.6,kk=floor(x/4.);float ee=h1(vec2(kk,s+15.));if(ee<.6){fp=vec2(x-(kk+.5)*4.,p.y);fk=2.;fs=ee*71.+s;}}
  }
  if(pk>=0.)c=plant(pp,pk,ps0);
  if(fk>=0.){vec4 g=figure(fp,fk,fs);if(g.a>.5)c=g;}
  if(c.a>.5){t=q;h=vec3(p,z);hz=z;a=c.rgb;n=vec3(0.,.35,-.94);em=e1;break;}}
 /* light: from the window, from the lamps, and where the sun gets in */
 vec3 li=A*(.66*exp(-hz*.24)*(.55+.45*max(-n.z,abs(n.y)*.8))+.17)+lamp*(1.+.5*n.y);
 if(sn.g>1e-5&&L.z<-.02){float q=hz/-L.z,yc=h.y+L.y*q,xc=h.x+L.x*q;float s1=smoothstep(.0,.08,ce-yc)*step(.1,abs(fract(xc/1.5)-.5)*2.);li+=sn*.5*s1*max(dot(n,L),.12);}
 return a*li+em;}
`;
Rm.shat = `
/* A pane that has been hit. p: metres from its middle, hf: half its size, c: where it was struck, s: its number, k: how badly,
   el: seconds since. Cracks run out from the blow, straight ones tie them together, then the pieces drop, the middle first;
   what is rooted in the frame stays as spikes. x: gone, y: crack, z: bright broken edge, w: frosted. tl: how far this piece leans */
float ringR(float j,float i,float n,float s,float g){return .05*pow(g,j+.62*(h1(vec2(j+17.,mod(i,n)+s))-.5));}
vec4 pane(vec2 p,vec2 hf,vec2 c,float s,float k,float el,float px,out vec2 tl){
 tl=vec2(0.);float ki=h1(vec2(s,11.3)),mh=max(hf.x,hf.y);bool fine=ki<.3,tmp=ki<.16;/* some panes are toughened and turn to grit, some laminated and only craze */
 vec2 q=p-c;float r=length(q)+1e-4,g=fine?1.24:1.58,n=fine?30.+floor(h1(vec2(s,5.3))*14.):9.+floor(h1(vec2(s,5.3))*8.),a0=atan(q.y,q.x),an=a0+.16*sin(a0*2.+s)+.08*sin(a0*3.+s*1.7)+(.028*sin(r*2.6+s)+.006*sin(r*9.+s*3.))*(fine?.5:1.),st=1.+.32*cos(a0*2.+s)+.24*cos(a0*3.+s*1.7);
 float e=fract(an/6.2831853+.5)*n,i=floor(e),f=e-i,dl=6.2831853/n,rw=r/st,hi=h1(vec2(i,s+.7));
 if(!tmp)k*=fine?.32:1.;
 /* a crack forks on its way out */float rs=.22+.6*h1(vec2(i,s+2.9)),sp=step(rs,r),m=.32+.36*h1(vec2(i,s+7.1)),i2=sp*step(m,f),ds=sp>.5?abs(f-m)*dl*rw:9.,dr=min(min(f,1.-f)*dl*rw,ds);
 float j=max(floor(log(r/.05)/log(g)),0.),sa=sin(dl),s0=sin(f*dl),s1=sin((1.-f)*dl);
#define CH(J) (ringR(J,i,n,s,g)*ringR(J,i+1.,n,s,g)*sa/(ringR(J,i,n,s,g)*s0+ringR(J,i+1.,n,s,g)*s1))
 float b0=j<.5?0.:CH(j),b1=CH(j+1.);if(r<b0){j-=1.;b1=b0;b0=j<.5?0.:CH(j);}else if(r>b1){j+=1.;b0=b1;b1=CH(j+1.);}
 float t=(r-b0)/max(b1-b0,1e-3),dg=h1(vec2(i+i2*.5,j+s+3.))<.5?t-f:t+f-1.,up=dg>0.?1.:0.;if(fine)up=0.;
 float dd=fine?9.:abs(dg)*min(b1-b0,dl*r*.9)*.75,dc=min(r-b0,b1-r);vec2 id=vec2(i*3.+i2+s*.37,j*2.+up+s*1.3);float hc=h1(id);
 float front=max(el,0.)*(fine?26.:19.)*(.55+.9*hi),rc=.05*pow(g,j+.3+.45*up);
 float on=smoothstep(front,front*.8,r);tl=(h2(id+4.)-.5)*(fine?.05:.035)*on;
 /* what falls and when */
 vec2 am=c+q/r*rc;float fr=min(hf.x-abs(p.x),hf.y-abs(p.y)),R=mh*k*(.3+1.7*hi*hi+.25*(hc-.5))*(q.y>0.?1.15:.8);
 float tf=.05+rc/19.+.1+rc/mh*.55+hc*hc*.9;if(tmp){R=step(.3,k)*9.;tf=.16+rc*.35+hc*.35;}
 bool far=rc<R*1.4&&hc<.34;if(far&&rc>=R)tf=1.2+hc*22.;
 bool go=rc<R||far;if(tmp&&fr<.02+.05*h1(id+9.))go=false;
 float gone=go?step(tf,el):0.;
 /* a piece about to let go leans out first */if(go)tl+=(h2(id+8.)-.5)*.5*smoothstep(tf-.13,tf,el);
 float w=.0009+px*.5,wk=min(1.,.0028/w+.12),vis=h1(vec2(i+i2*.5,j+s+5.))<.62?1.:.35;
 float ln=max(smoothstep(w*2.,w*.3,dr),max(smoothstep(w*2.,w*.3,dc)*vis,smoothstep(w*2.,w*.3,dd)*(h1(id+2.)<.5?1.:.25)*step(.12,rc)))*wk*on*(.25+.6*hc+.9*smoothstep(.35,.8,vn(p*7.+s)));
 float ed=smoothstep(R*2.+.2,R*1.2,rc)*step(rc*.03+.4,el)*step(.02,R)*smoothstep(.006+px,.001,min(dr,min(dc,dd)))*min(1.,.006/(px+.003))*(.3+1.1*vn(p*11.+s*2.));
 float fz=(fine?.55:.12*smoothstep(.35,.0,r))*on*(.6+.8*hc)+.5*smoothstep(.03+px,.0,r-.03)*on;
 return vec4(gone,ln*(1.-gone),ed*(1.-gone),fz*(1.-gone));}
`;
